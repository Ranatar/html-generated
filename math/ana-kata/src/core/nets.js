// Развёртки: остовное дерево графа смежности ячеек → ячейки, развёрнутые в пространство корневой ячейки.
// Перечисление всех деревьев, проверка перекрытий, классы по симметрии (11 у куба, 261 у тессеракта)
// и складывание: каждый шарнир поворачивается в своей плоскости объемлющего пространства.
import { polytope } from './polytope.js';
import { buildManifold, gluePoint } from './manifold.js';
import { dot, sub, add, scale, normalize, matVec, crossN, identity, centroid, norm, inverse } from './vecn.js';

// Остовные деревья графа (вершины 0…n−1, рёбра adj) — перебором с отсечением (для 8 вершин — десятки тысяч).
export function spanningTrees(n, edges) {
  const out = [];
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  const chosen = [];
  function rec(i, count) {
    if (count === n - 1) { out.push(chosen.slice()); return; }
    if (i >= edges.length || edges.length - i < n - 1 - count) return;
    const [a, b] = edges[i];
    const ra = find(a), rb = find(b);
    if (ra !== rb) {
      const saved = parent.slice();
      parent[ra] = rb; chosen.push(i);
      rec(i + 1, count + 1);
      chosen.pop(); for (let k = 0; k < n; k++) parent[k] = saved[k];
    }
    rec(i + 1, count);
  }
  rec(0, 0);
  return out;
}

// Многообразие и граф смежности ячеек политопа.
export function netWorld(name) {
  const P = polytope(name);
  const M = buildManifold(P, { size: 1 });
  const edges = P.ridges.map((r) => r.cells.slice());
  return { P, M, edges };
}

// Развернуть дерево: для каждой ячейки — отображение её локальных координат в координаты корня (A·x + b).
export function unfold(Wd, treeEdgeIdx, root = 0) {
  const { M, edges } = Wd;
  const n = M.cells.length;
  const adj = Array.from({ length: n }, () => []);
  for (const ei of treeEdgeIdx) { const [a, b] = edges[ei]; adj[a].push(b); adj[b].push(a); }
  const place = new Array(n).fill(null), par = new Array(n).fill(-1), order = [root];
  place[root] = { A: identity(M.d), b: new Array(M.d).fill(0) };
  for (let qi = 0; qi < order.length; qi++) {
    const c = order[qi];
    for (const d of adj[c]) {
      if (place[d]) continue;
      // склейка d → c: грань ячейки d, ведущая в c
      const f = M.cells[d].faces.find((q) => q.nb === c);
      const pc = place[c];
      // x_d ↦ x_c = f.A x + f.b ↦ корень: pc.A x_c + pc.b
      const A = pc.A.map((row) => f.A[0].map((_, j) => row.reduce((s, x, k) => s + x * f.A[k][j], 0)));
      const b = add(matVec(pc.A, f.b), pc.b);
      place[d] = { A, b }; par[d] = c; order.push(d);
    }
  }
  return { place, parent: par, order, root };
}
export const placedCenter = (U, ci) => U.place[ci].b; // центр ячейки — начало её локальных координат

// Симметрии решётки ℤᵈ: все перестановки осей со знаками (48 для d = 3, 8 для d = 2).
function latticeSyms(d) {
  const perms = (a) => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
  const out = [];
  for (const p of perms([...Array(d).keys()])) for (let s = 0; s < 1 << d; s++) out.push({ p, s: p.map((_, i) => (s >> i & 1 ? -1 : 1)) });
  return out;
}
// Каноническая запись формы: центры ячеек (целые, в единицах ребра), минимальная по всем симметриям и сдвигам.
export function canonicalShape(centers) {
  const d = centers[0].length;
  let best = null;
  for (const { p, s } of latticeSyms(d)) {
    const pts = centers.map((c) => p.map((ax, i) => s[i] * c[ax]));
    const mn = pts[0].map((_, i) => Math.min(...pts.map((q) => q[i])));
    const key = pts.map((q) => q.map((x, i) => x - mn[i]).join(',')).sort().join(';');
    if (best === null || key < best) best = key;
  }
  return best;
}

// Перечисление развёрток: [{tree, centers, key}] по классам; плюс статистика.
export function enumerateNets(name) {
  const Wd = netWorld(name);
  const trees = spanningTrees(Wd.M.cells.length, Wd.edges);
  const classes = new Map();
  let overlaps = 0;
  for (const t of trees) {
    const U = unfold(Wd, t, 0);
    const centers = U.place.map((pl) => pl.b.map((x) => Math.round(x)));
    const keys = new Set(centers.map((c) => c.join(',')));
    if (keys.size !== centers.length) { overlaps++; continue; }
    const key = canonicalShape(centers);
    if (!classes.has(key)) classes.set(key, { tree: t, centers, key, count: 0 });
    classes.get(key).count++;
  }
  return { trees: trees.length, overlaps, nets: [...classes.values()], Wd };
}

// Складывание: размещение каждой ячейки в объемлющем пространстве корня (n-мерном: d координат корня + нормаль)
// при доле t ∈ [0, 1]. Возвращает для ячейки отображение локальных координат → ℝⁿ: {M (n×d), o (n)}.
export function foldPlacement(Wd, treeEdgeIdx, t, root = 0, sign = foldSign(Wd)) {
  const { M } = Wd;
  const U = unfold(Wd, treeEdgeIdx, root);
  const n = M.n, d = M.d;
  const embed = (A, b) => ({ M: Array.from({ length: n }, (_, i) => (i < d ? A[i].slice() : new Array(d).fill(0))), o: [...b, ...new Array(n - d).fill(0)] });
  const out = new Array(M.cells.length).fill(null);
  out[root] = embed(identity(d), new Array(d).fill(0));
  for (const c of U.order) {
    if (c === root) continue;
    const pc = U.parent[c];
    const P = out[pc];
    const f = M.cells[c].faces.find((q) => q.nb === pc);
    // плоское размещение c относительно текущего размещения родителя
    const Mflat = P.M.map((row) => f.A[0].map((_, j) => row.reduce((s, x, k) => s + x * f.A[k][j], 0)));
    const oflat = add(matVec(P.M, f.b), P.o);
    // шарнир: грань родителя, ведущая в c; ось — нормаль грани внутри родителя и нормаль родителя
    const fp = M.cells[pc].faces.find((q) => q.nb === c);
    const mvec = normalize(matVec(P.M, fp.m));
    const cols = Array.from({ length: d }, (_, j) => P.M.map((r) => r[j]));
    const nu = normalize(crossN(cols));
    const angFinal = Math.acos(Math.max(-1, Math.min(1, dot(M.cells[pc].normal, M.cells[c].normal))));
    const phi = sign * angFinal * t;
    const pivot = add(matVec(P.M, fp.center), P.o);
    const cs = Math.cos(phi), sn = Math.sin(phi);
    const rot = (v) => { const a = dot(v, mvec), b = dot(v, nu); return add(v, add(scale(mvec, a * (cs - 1) - b * sn), scale(nu, a * sn + b * (cs - 1)))); };
    const Mc = Array.from({ length: n }, (_, i) => new Array(d).fill(0));
    for (let j = 0; j < d; j++) { const col = rot(Mflat.map((r) => r[j])); for (let i = 0; i < n; i++) Mc[i][j] = col[i]; }
    const oc = add(pivot, rot(sub(oflat, pivot)));
    out[c] = { M: Mc, o: oc };
  }
  return out;
}

// Знак складывания (в какую сторону от гиперплоскости корня уходят ячейки), при котором в конце получается сам политоп.
const signCache = new Map();
export function foldSign(Wd) {
  const key = Wd.P.name;
  if (signCache.has(key)) return signCache.get(key);
  const trees = [bfsTree(Wd)];                     // одно дерево — без перебора (у 600-ячейника деревьев астрономически много)
  let best = 1, bestErr = Infinity;
  for (const s of [1, -1]) {
    const err = foldError(Wd, trees[0], s);
    if (err < bestErr) { bestErr = err; best = s; }
  }
  signCache.set(key, best);
  return best;
}
// Ошибка складывания: расстояние между сложенными вершинами ячеек и вершинами настоящего политопа в рамке корня.
export function foldError(Wd, tree, sign = foldSign(Wd), root = 0) {
  const { M } = Wd;
  const pl = foldPlacement(Wd, tree, 1, root, sign);
  const r = M.cells[root];
  const frame = [...r.B, r.normal]; // строки: координаты корня и нормаль
  let err = 0;
  M.cells.forEach((c, ci) => {
    c.verts.forEach((x, k) => {
      const X = add(matVec(pl[ci].M, x), pl[ci].o);
      const real = matVec(frame, sub(M.V[c.vertIds[k]], r.o));
      // знак нормали рамки корня может не совпасть с направлением складывания: сравниваем по модулю последней координаты
      const diff = X.map((v, i) => (i === X.length - 1 ? Math.abs(v) - Math.abs(real[i]) : v - real[i]));
      err = Math.max(err, Math.sqrt(dot(diff, diff)));
      if (Math.sign(X[X.length - 1]) * Math.sign(real[real.length - 1]) < 0 && Math.abs(real[real.length - 1]) > 1e-9) err = Math.max(err, 1);
    });
  });
  return err;
}

// Новые двери после складывания: пары смежных ячеек, не связанные деревом.
export function newDoors(Wd, tree) {
  const inTree = new Set(tree);
  return Wd.edges.map((e, i) => (inTree.has(i) ? null : e)).filter(Boolean);
}

// Вершины ячейки в размещении: локальные вершины → ℝⁿ.
export const placedVerts = (Wd, pl, ci) => Wd.M.cells[ci].verts.map((x) => add(matVec(pl[ci].M, x), pl[ci].o));
export { centroid, norm };

// ── обобщение на любые политопы ──

// Дерево обхода в ширину от ячейки 0 (индексы рёбер графа смежности).
export function bfsTree(Wd) {
  const n = Wd.M.cells.length, seen = new Array(n).fill(false), out = [], q = [0];
  const inc = Array.from({ length: n }, () => []);
  Wd.edges.forEach(([a, b], i) => { inc[a].push([b, i]); inc[b].push([a, i]); });
  seen[0] = true;
  for (let k = 0; k < q.length; k++) for (const [b, i] of inc[q[k]]) if (!seen[b]) { seen[b] = true; out.push(i); q.push(b); }
  return out;
}

// Случайное остовное дерево, равновероятное среди всех (алгоритм Уилсона: случайные блуждания со стиранием петель).
// seed — целое; одно и то же seed даёт одну и ту же развёртку.
export function randomTree(Wd, seed) {
  let s = seed >>> 0 || 1;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const n = Wd.M.cells.length;
  const inc = Array.from({ length: n }, () => []);
  Wd.edges.forEach(([a, b], i) => { inc[a].push([b, i]); inc[b].push([a, i]); });
  const inTree = new Array(n).fill(false), next = new Array(n).fill(-1), via = new Array(n).fill(-1);
  inTree[Math.floor(rnd() * n)] = true;
  for (let i = 0; i < n; i++) {
    let u = i;
    while (!inTree[u]) { const [v, e] = inc[u][Math.floor(rnd() * inc[u].length)]; next[u] = v; via[u] = e; u = v; }
    u = i;
    while (!inTree[u]) { inTree[u] = true; u = next[u]; }
  }
  const out = [];
  for (let i = 0; i < n; i++) if (via[i] >= 0 && inTree[i]) { /* via задан у всех, кроме корня */ }
  // рёбра дерева: последнее выбранное для каждой вершины, кроме корня (у него next = −1)
  for (let i = 0; i < n; i++) if (next[i] >= 0) out.push(via[i]);
  return out.sort((a, b) => a - b);
}

// Симметрии политопа как перестановки ячеек и граней (гребней): ортогональные отображения, переводящие
// вершины в вершины. Ищутся по образам четырёх независимых вершин с теми же попарными скалярными произведениями.
const symCache = new Map();
export function polySymmetries(P) {
  if (symCache.has(P.name)) return symCache.get(P.name);
  const V = P.verts, d = V[0].length, n = V.length;
  const key = (p) => p.map((x) => Math.round(x * 1e6)).join(',');
  const index = new Map(V.map((v, i) => [key(v), i]));
  // базис: вершина 0 и соседи, пока не наберётся d независимых
  const basis = [0];
  const indep = (ids) => { const M = ids.map((i) => V[i]); let r = 0; const A = M.map((row) => row.slice()); for (let c = 0; c < d && r < A.length; c++) { let p = r; while (p < A.length && Math.abs(A[p][c]) < 1e-9) p++; if (p === A.length) continue; [A[r], A[p]] = [A[p], A[r]]; for (let q = 0; q < A.length; q++) if (q !== r) { const k = A[q][c] / A[r][c]; for (let j = c; j < d; j++) A[q][j] -= k * A[r][j]; } r++; } return r === ids.length; };
  for (let i = 1; i < n && basis.length < d; i++) if (indep([...basis, i])) basis.push(i);
  const G = basis.map((a) => basis.map((b) => dot(V[a], V[b])));
  const Binv = inverse(basis.map((i) => V[i]).map((r) => r.slice()));   // строки — вершины базиса
  const out = [];
  const rec = (imgs) => {
    const k = imgs.length;
    if (k === d) {
      // T: V[basis] → V[imgs], T = Wᵀ (Bᵀ)⁻¹ ⇒ T v = Wᵀ (B⁻ᵀ v)
      const W = imgs.map((i) => V[i]);
      const map = (v) => { const c = matVec(transpose(Binv), v); return W[0].map((_, j) => W.reduce((s, w, m) => s + c[m] * w[j], 0)); };
      const perm = new Array(n);
      for (let i = 0; i < n; i++) { const j = index.get(key(map(V[i]))); if (j === undefined) return; perm[i] = j; }
      out.push(perm);
      return;
    }
    for (let j = 0; j < n; j++) {
      if (Math.abs(dot(V[j], V[j]) - G[k][k]) > 1e-6) continue;
      let ok = true;
      for (let m = 0; m < k && ok; m++) if (Math.abs(dot(V[j], V[imgs[m]]) - G[k][m]) > 1e-6) ok = false;
      if (ok) rec([...imgs, j]);
    }
  };
  rec([]);
  // перестановки ячеек и гребней по наборам вершин
  const setKey = (ids) => ids.slice().sort((a, b) => a - b).join(',');
  const cellIdx = new Map(P.cells.map((c, i) => [setKey(c.verts), i]));
  const ridgeIdx = new Map(P.ridges.map((r, i) => [setKey(r.verts), i]));
  const res = out.map((vp) => ({
    cells: P.cells.map((c) => cellIdx.get(setKey(c.verts.map((v) => vp[v])))),
    ridges: P.ridges.map((r) => ridgeIdx.get(setKey(r.verts.map((v) => vp[v])))),
  }));
  symCache.set(P.name, res);
  return res;
}
const transpose = (M) => M[0].map((_, j) => M.map((r) => r[j]));

// Каноническая запись дерева (набора гребней) по симметриям политопа: наименьшая отсортированная запись образа.
export function canonicalTree(tree, syms) {
  let best = null;
  for (const s of syms) {
    const img = tree.map((r) => s.ridges[r]).sort((a, b) => a - b).join(',');
    if (best === null || img < best) best = img;
  }
  return best;
}

// Перечисление классов для малых политопов (деревьев немного): [{tree, trees (размер класса)}].
export function enumerateByGroup(name) {
  const Wd = netWorld(name);
  const syms = polySymmetries(Wd.P);
  const trees = spanningTrees(Wd.M.cells.length, Wd.edges);
  const classes = new Map();
  for (const t of trees) {
    const key = canonicalTree(t, syms);
    if (!classes.has(key)) classes.set(key, { tree: t, trees: 0 });
    classes.get(key).trees++;
  }
  return { trees: trees.length, nets: [...classes.values()], group: syms.length, Wd };
}

// Геометрия развёрнутой ячейки для проверки перекрытий: вершины, центр, радиус, нормали граней, направления рёбер.
function placedCell(Wd, ci, pl) {
  const c = Wd.M.cells[ci], d = Wd.M.d;
  const V = c.verts.map((x) => add(matVec(pl.A, x), pl.b));
  const ctr = pl.b;
  let R = 0; for (const v of V) R = Math.max(R, norm(sub(v, ctr)));
  const normals = c.faces.map((f) => normalize(matVec(pl.A, f.m)));
  const edges = [];
  if (d === 3) {
    let el = Infinity;
    for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) el = Math.min(el, norm(sub(c.verts[i], c.verts[j])));
    for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) if (Math.abs(norm(sub(c.verts[i], c.verts[j])) - el) < 1e-6) edges.push(normalize(sub(V[j], V[i])));
  }
  return { V, ctr, R, normals, edges, d };
}
// Пересекаются ли внутренности двух выпуклых ячеек: теорема о разделяющей оси (нормали граней обеих
// и, в трёхмерии, попарные векторные произведения рёбер). Касание гранью, ребром или вершиной — не пересечение.
function cellsOverlap(A, B) {
  const eps = 1e-6 * Math.max(1, A.R);
  if (norm(sub(A.ctr, B.ctr)) >= A.R + B.R - eps) return false;
  const sep = (ax) => {
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const v of A.V) { const x = dot(v, ax); if (x < a0) a0 = x; if (x > a1) a1 = x; }
    for (const v of B.V) { const x = dot(v, ax); if (x < b0) b0 = x; if (x > b1) b1 = x; }
    return a1 <= b0 + eps || b1 <= a0 + eps;
  };
  for (const ax of A.normals) if (sep(ax)) return false;
  for (const ax of B.normals) if (sep(ax)) return false;
  if (A.d === 3) for (const e1 of A.edges) for (const e2 of B.edges) {
    const c = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const l = norm(c); if (l < 1e-9) continue;
    if (sep(scale(c, 1 / l))) return false;
  }
  return true;
}

// Перекрытия развёртки (при t = 0): пары ячеек, чьи внутренности пересекаются.
export function netOverlaps(Wd, tree, limit = 1e9) {
  const U = unfold(Wd, tree, 0);
  const cells = Wd.M.cells.map((_, ci) => placedCell(Wd, ci, U.place[ci]));
  const pairs = [];
  for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) {
    if (cellsOverlap(cells[i], cells[j])) { pairs.push([i, j]); if (pairs.length >= limit) return pairs; }
  }
  return pairs;
}

// Развёртка без перекрытий, выращенная по ячейке: к уже разложенным случайно присоединяется соседняя
// ячейка, если она не задевает ни одной разложенной; иначе этот шарнир отбрасывается. Не вышло — новая попытка.
// Возвращает {tree, tries} или null.
export function growNet(Wd, seed, maxTries = 40, mode = 'near') {
  const { M, edges } = Wd, n = M.cells.length;
  const inc = Array.from({ length: n }, () => []);
  edges.forEach(([a, b], i) => { inc[a].push([b, i]); inc[b].push([a, i]); });
  let s = seed >>> 0 || 1;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  for (let tries = 1; tries <= maxTries; tries++) {
    const place = new Array(n).fill(null), geo = [], tree = [];
    const root = Math.floor(rnd() * n);
    place[root] = { A: identity(M.d), b: new Array(M.d).fill(0) };
    geo.push(placedCell(Wd, root, place[root]));
    let frontier = inc[root].map(([b, e]) => [root, b, e]);
    let placed = 1;
    // «near»: сначала ячейки, ближайшие к корню по прямой в развёртке (развёртка растёт кругами, как пятно);
    // «random»: любой шарнир фронта
    const score = (fr) => { const pc = place[fr[0]], f = M.cells[fr[1]].faces.find((q) => q.nb === fr[0]); return norm(add(matVec(pc.A, f.b), pc.b)) + rnd() * 0.3; };
    while (frontier.length && placed < n) {
      let k = Math.floor(rnd() * frontier.length);
      if (mode === 'near') { let best = Infinity; for (let q = 0; q < frontier.length; q++) { if (place[frontier[q][1]]) continue; const sc = score(frontier[q]); if (sc < best) { best = sc; k = q; } } }
      const [c, d, e] = frontier[k];
      frontier[k] = frontier[frontier.length - 1]; frontier.pop();
      if (place[d]) continue;
      const f = M.cells[d].faces.find((q) => q.nb === c), pc = place[c];
      const pl = { A: pc.A.map((row) => f.A[0].map((_, j) => row.reduce((acc, x, q) => acc + x * f.A[q][j], 0))), b: add(matVec(pc.A, f.b), pc.b) };
      const G = placedCell(Wd, d, pl);
      if (geo.some((H) => cellsOverlap(G, H))) continue;
      place[d] = pl; geo.push(G); tree.push(e); placed++;
      for (const [b2, e2] of inc[d]) if (!place[b2]) frontier.push([d, b2, e2]);
    }
    if (placed === n) return { tree: tree.sort((a, b) => a - b), tries };
  }
  return null;
}

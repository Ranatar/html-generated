// Развёртки: остовное дерево графа смежности ячеек → ячейки, развёрнутые в пространство корневой ячейки.
// Перечисление всех деревьев, проверка перекрытий, классы по симметрии (11 у куба, 261 у тессеракта)
// и складывание: каждый шарнир поворачивается в своей плоскости объемлющего пространства.
import { polytope } from './polytope.js';
import { buildManifold, gluePoint } from './manifold.js';
import { dot, sub, add, scale, normalize, matVec, crossN, identity, centroid, norm } from './vecn.js';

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
  const trees = spanningTrees(Wd.M.cells.length, Wd.edges).slice(0, 1);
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

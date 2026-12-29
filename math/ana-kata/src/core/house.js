// Дома из правильных многогранников и их Архитектор.
//
// Дом — поверхность многогранника, повёрнутого так, что выбранный элемент (вершина, ячейка, гребень) смотрит
// вверх (+y); тяготение по умолчанию — вдоль −y. Архитектура вычисляется из геометрии и этого тяготения:
//   • опорная грань каждой комнаты (пол), уклон, скользкость при угле трения по умолчанию;
//   • роли граней: порог (арка от общего ребра двух полов), люк в полу, жёлоб скользкой комнаты, окно;
//   • граф переходов (пешком, вниз сквозь пол, по жёлобу, полётом, по лестнице) и лестницы, которые делают
//     его сильно связным: из любой комнаты можно попасть в любую и вернуться;
//   • обстановка: ограждения люков, поручни невесомых комнат, лестницы; лампы; имена и цвета.
// Всё детерминировано и считается за доли секунды, поэтому дом строится прямо в браузере при выборе.
import { polytope } from './polytope.js';
import { buildManifold, toGlobal } from './manifold.js';
import { dot, sub, add, scale, norm, normalize, axpy, matVec, cross3 } from './vecn.js';
import { DOWN, support, FRICTION_DEG as MU_DEFAULT_DEG } from './gravity.js';
import { disc, arch, passOpenings } from './openings.js';

// Каталог домов. edge — ребро, м; orient — что смотрит вверх.
export const HOUSES = {
  '5-cell': { poly: '5-cell', title: '5-ячейник', edge: 6, variants: { main: { orient: 'vertex' } } },
  '24-cell': { poly: '24-cell', title: '24-ячейник', edge: 4.5, variants: { main: { orient: 'cell' } } },
  '16-cell': { poly: '16-cell', title: '16-ячейник', edge: 6, variants: { main: { orient: 'vertex' } } },
  '120-cell': { poly: '120-cell', title: '120-ячейник', edge: 2.4, variants: { globe: { orient: 'cell', title: 'глобус' }, flat: { orient: 'ridge', title: 'все стоят' } } },
  '600-cell': { poly: '600-cell', title: '600-ячейник', edge: 6, variants: { flight: { orient: 'vertex', title: 'полётный', gScale: 0 }, slippery: { orient: 'vertex', title: 'скользкий', gScale: 1 } } },
};
export const HOUSE_ORDER = ['tesseract', '5-cell', '24-cell', '16-cell', '120-cell', '600-cell'];

const EPS = 1e-9;
const projOut = (v, n) => axpy(v, -dot(v, n), n);

// ── ориентация ──
// Поворот, переводящий единичный вектор d в +y (в плоскости d, e_y).
function rotToUp(d) {
  const u = normalize(d), ey = [0, 1, 0, 0];
  const c = dot(u, ey);
  if (c > 1 - 1e-12) return [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
  if (c < -1 + 1e-12) return [[-1, 0, 0, 0], [0, -1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
  const v = normalize(projOut(ey, u)), s = Math.sqrt(1 - c * c);
  // R = I + (c−1)(uuᵀ + vvᵀ) + s(v uᵀ − u vᵀ): u ↦ c u + s v = e_y
  return [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => (i === j ? 1 : 0) + (c - 1) * (u[i] * u[j] + v[i] * v[j]) + s * (v[i] * u[j] - u[i] * v[j])));
}
// Копия многогранника, повёрнутая так, что элемент orient смотрит вверх.
export function orientedPolytope(name, orient) {
  const P0 = polytope(name);
  let d;
  if (orient === 'vertex') d = P0.verts[0];
  else if (orient === 'cell') d = P0.cells[0].normal;
  else if (orient === 'ridge') d = P0.ridges[0].center;
  else if (orient === 'edge') d = scale(add(P0.verts[P0.edges[0][0]], P0.verts[P0.edges[0][1]]), 0.5);
  else throw new Error('ориентация ' + orient);
  const R = rotToUp(d);
  const rot = (v) => matVec(R, v);
  return {
    ...P0,
    verts: P0.verts.map(rot),
    cells: P0.cells.map((c) => ({ ...c, normal: rot(c.normal), center: rot(c.center) })),
    ridges: P0.ridges.map((r) => ({ ...r, center: rot(r.center) })),
    orient, R,
  };
}

// ── плоская геометрия грани (в ℝ⁴: двумерная плоскость гребня) ──
function faceFrame(M, ci, fi) {
  const f = M.cells[ci].faces[fi];
  const C = f.centerG;
  const P = f.vertIds.map((i) => M.V[i]);
  const a = normalize(sub(P[0], C));
  let b = null;
  for (const q of P) { const w = projOut(sub(q, C), a); if (norm(w) > 1e-6) { b = normalize(w); break; } }
  const to2 = (X) => [dot(sub(X, C), a), dot(sub(X, C), b)];
  // выпуклая оболочка (вершины грани и так выпуклы — упорядочим по углу)
  const pts = P.map(to2).map((p, i) => ({ p, id: f.vertIds[i] })).sort((u, v) => Math.atan2(u.p[1], u.p[0]) - Math.atan2(v.p[1], v.p[0]));
  const inr = Math.min(...pts.map((q, i) => { const r = pts[(i + 1) % pts.length]; return segLineDist([0, 0], q.p, r.p); }));
  return { C, a, b, to2, poly: pts.map((q) => q.p), ids: pts.map((q) => q.id), inradius: inr };
}
function segLineDist(p, a, b) {
  const ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey);
  return Math.abs((p[0] - a[0]) * ey - (p[1] - a[1]) * ex) / l;
}
// точка внутри выпуклого многоугольника с запасом
function inPoly(poly, p, margin = 0) {
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey);
    const cr = (ex * (p[1] - a[1]) - ey * (p[0] - a[0])) / l; // положительно внутри (обход против часовой)
    if (cr < margin) return false;
  }
  return true;
}

// Арка от ребра (ids — две вершины ребра) в грани, подобранная по форме: ширина ≤ w0, высота ≤ h0.
function fitArch(M, ci, fi, ids, w0, h0, wMin, hMin, lean = null) {
  const F = faceFrame(M, ci, fi);
  const E0 = M.V[ids[0]], E1 = M.V[ids[1]];
  const Mid = scale(add(E0, E1), 0.5), e = normalize(sub(E1, E0));
  const u = normalize(projOut(sub(F.C, Mid), e));
  // наклон косяков: вдоль «верха» (lean, ℝ⁴), спроектированного в плоскость грани
  let k = 0;
  if (lean) { const lu = dot(lean, u), le = dot(lean, e); if (lu > 0.3) k = le / lu; }
  const edgeHalf = norm(sub(E1, E0)) / 2;
  for (let h = h0; h >= hMin - 1e-9; h -= 0.1) for (let w = Math.min(w0, edgeHalf - 0.15); w >= wMin - 1e-9; w -= 0.05) {
    const corners = [[-w, 0.12], [w, 0.12], [-w + k * h, h], [w + k * h, h]].map(([s, t]) => F.to2(axpy(axpy(Mid, s, e), t, u)));
    if (corners.every((p) => inPoly(F.poly, p, 0.08))) return arch(Mid, e, u, w, h, k, h > 1.5 ? Math.min(0.4, w * 0.6) : 0);
  }
  return null;
}

// ── имена и цвета ──
const ORD = ['Первая', 'Вторая', 'Третья', 'Четвёртая', 'Пятая', 'Шестая', 'Седьмая', 'Восьмая'];
function hsl(h, s, l) {
  const f = (n) => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return '#' + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
}

// ── Архитектор ──
// spec: элемент HOUSES; variant: ключ варианта. Возвращает дом в том же виде, что tesseractHouse(): {M, rooms, g, …}.
export function buildHouse(id, variantKey) {
  const spec = HOUSES[id];
  const vk = variantKey && spec.variants[variantKey] ? variantKey : Object.keys(spec.variants)[0];
  const variant = spec.variants[vk];
  const P = orientedPolytope(spec.poly, variant.orient);
  const M = buildManifold(P, { size: spec.edge, gravity: DOWN });
  const nC = M.cells.length;
  const frictionDeg = MU_DEFAULT_DEG, mu = Math.tan((frictionDeg * Math.PI) / 180);
  const S = M.cells.map((c, ci) => support(M, ci, DOWN));
  const slippery = S.map((s) => !s.weightless && Math.tan(s.slope) > mu + 1e-12);
  const stand = S.map((s, i) => !s.weightless && !slippery[i]);

  // слои по высоте центра (широта) и долгота — для имён и цветов; у 600-ячейника — по уклону пола
  // (десять классов по 60 комнат: высотных слоёв там пятнадцать, а уклон говорит о комнате больше)
  const bySlope = id === '600-cell';
  const hts = M.cells.map((c, ci) => (bySlope ? -S[ci].slope : dot(normalize(c.o), [0, 1, 0, 0])));
  const levels = [];
  for (const x of [...hts].sort((a, b) => b - a)) if (!levels.length || Math.abs(levels[levels.length - 1] - x) > 1e-4) levels.push(x);
  const layerOf = hts.map((x) => levels.findIndex((l) => Math.abs(l - x) < 1e-3));
  const lon = M.cells.map((c) => Math.atan2(c.o[2], c.o[0]) + 1e-3 * Math.atan2(c.o[3], Math.hypot(c.o[0], c.o[2])));
  const order = M.cells.map((_, i) => i).sort((a, b) => layerOf[a] - layerOf[b] || lon[a] - lon[b]);
  const numInLayer = new Array(nC);
  { const cnt = {}; for (const i of order) { cnt[layerOf[i]] = (cnt[layerOf[i]] || 0) + 1; numInLayer[i] = cnt[layerOf[i]]; } }
  const layerSize = levels.map((_, L) => layerOf.filter((x) => x === L).length);

  const rooms = M.cells.map((c, ci) => {
    const L = layerOf[ci], k = numInLayer[ci], top = levels[L];
    let name;
    if (bySlope) name = 'уклон ' + Math.round(-levels[L] * 180 / Math.PI) + '° · ' + k;
    else if (layerSize[L] === 1) name = top > 0 ? (id === '120-cell' ? 'Северный полюс' : 'Купол') : (id === '120-cell' ? 'Южный полюс' : 'Подпол');
    else if (id === '5-cell') name = ORD[k - 1] + ' комната';
    else name = beltName(id, vk, L, levels, layerSize) + ' · ' + k;
    const t = levels.length > 1 ? L / (levels.length - 1) : 0;
    const light = 0.42 + 0.14 * ((k - 1) % 3) / 2;
    const color = nC <= 24 ? hsl((360 * order.indexOf(ci)) / nC + 20, 0.42, 0.5) : hsl(38 + 190 * t, 0.42, light);
    return { key: 'r' + ci, name, to: name, color, layer: L, lon: k, node: S[ci].weightless, slippery: slippery[ci], stand: stand[ci], floor: S[ci].weightless ? -1 : S[ci].face, ladders: [], floorHatch: null, chute: null };
  });

  // роли граней (одна на грань, по приоритету), проёмы в ℝ⁴
  const done = new Set();
  const key = (a, b) => (a < b ? a + ':' + b : b + ':' + a);
  const faceOf = (a, b) => M.cells[a].faces.findIndex((f) => f.nb === b);
  const setBoth = (a, fi, kind, openings) => {
    const f = M.cells[a].faces[fi], b = f.nb, bi = faceOf(b, a);
    for (const [cc, ff] of [[a, fi], [b, bi]]) { const q = M.cells[cc].faces[ff]; q.kind = kind; q.openings = openings; }
  };
  for (let a = 0; a < nC; a++) M.cells[a].faces.forEach((f, fi) => {
    const b = f.nb, k = key(a, b);
    if (done.has(k)) return;
    done.add(k);
    const bi = faceOf(b, a);
    const F = faceFrame(M, a, fi);
    const isFloorA = S[a].face === fi && !S[a].weightless, isFloorB = S[b].face === bi && !S[b].weightless;
    // 1–2. пол стоячей комнаты — круглый люк по центру; пол скользкой — жёлоб у нижнего края
    if ((isFloorA && stand[a]) || (isFloorB && stand[b])) {
      setBoth(a, fi, 'hatch', [disc(F.C, Math.min(0.6, 0.5 * F.inradius))]);
      return;
    }
    if (isFloorA || isFloorB) {
      const [c, cf] = isFloorA ? [a, fi] : [b, bi];
      const dh = matTVec3(M.cells[c].B, S[c].downhill || [0, 0, 0]);
      // нижнее ребро пола: середина, наиболее продвинутая под гору
      const Fc = faceFrame(M, c, cf);
      let best = null;
      for (let i = 0; i < Fc.ids.length; i++) {
        const ids = [Fc.ids[i], Fc.ids[(i + 1) % Fc.ids.length]];
        const mid = scale(add(M.V[ids[0]], M.V[ids[1]]), 0.5);
        const sc = dot(sub(mid, Fc.C), dh);
        if (!best || sc > best.sc) best = { ids, sc };
      }
      const op = fitArch(M, c, cf, best.ids, 99, 1.0, 0.4, 0.6);
      setBoth(a, fi, 'chute', op ? [op] : [disc(F.C, 0.55 * F.inradius)]);
      return;
    }
    // 3. порог: полы двух стоячих соседей и общая грань сходятся на одном ребре
    if (stand[a] && stand[b]) {
      const ra = M.cells[a].faces[S[a].face].vertIds, rb = M.cells[b].faces[S[b].face].vertIds;
      const common = f.vertIds.filter((v) => ra.includes(v) && rb.includes(v));
      if (common.length >= 2) {
        // косяки — вдоль средней вертикали двух соседей (на скатных полах она не перпендикулярна порогу)
        const upA = matTVec3(M.cells[a].B, S[a].up), upB = matTVec3(M.cells[b].B, S[b].up);
        const op = fitArch(M, a, fi, common.slice(0, 2), 0.7, 2.3, 0.5, 1.95, normalize(add(upA, upB)));
        // и голова проходящего с каждой стороны остаётся в проёме: на высоте глаза с запасом тела
        const fits = (up) => { const lu = dot(up, op.u); if (lu < 0.3) return false; const t = 1.9, s = t * (dot(up, op.e) / lu - op.k); return Math.abs(s) < op.w - 0.3 && t / lu * lu < op.h; };
        // грань-проём должна быть стеной для обоих: не круче 50° к их вертикали (иначе это второй «пол», в который не войти)
        const wallish = dot(f.m, S[a].up) > -0.64 && dot(M.cells[b].faces[bi].m, S[b].up) > -0.64; // в локальных координатах каждого
        if (op && wallish && fits(upA) && fits(upB)) { setBoth(a, fi, 'door', [op]); return; }
      }
    }
    // 4. окно — круг по центру грани
    setBoth(a, fi, 'window', [disc(F.C, 0.55 * F.inradius)]);
  });
  for (const c of M.cells) for (const f of c.faces) if (!f.openings) { f.kind = 'window'; f.openings = []; }

  // люк пола и жёлоб — в локальных координатах комнаты
  rooms.forEach((r, ci) => {
    if (r.floor < 0) return;
    const f = M.cells[ci].faces[r.floor];
    if (f.kind === 'hatch') { const o = f.openings[0]; r.floorHatch = { face: r.floor, c: localOf(M, ci, o.C), r: o.r }; }
    if (f.kind === 'chute') r.chute = { face: r.floor };
  });

  // лампы
  rooms.forEach((r, ci) => {
    const c = M.cells[ci];
    if (r.floor < 0) { r.lamp = [0, 0, 0]; return; }
    const f = c.faces[r.floor];
    const up = [0, 1, 0];
    // высота комнаты над центром пола вдоль верха
    let hmax = Infinity;
    for (const q of c.faces) { const k = dot(q.m, up); if (k > 1e-6) hmax = Math.min(hmax, (q.h - dot(q.m, f.center)) / k); }
    r.lamp = axpy(f.center, Math.max(0.5 * hmax, Math.min(2.6, hmax - 0.6)), up); // 2,6 м над полом, но не ближе 0,6 м к потолку
    r.height = hmax;
  });

  const H = { id, variant: vk, title: spec.title, variantTitle: variant.title || '', M, rooms, g: scale(DOWN, variant.gScale ?? 1), gScaleDefault: variant.gScale ?? 1, frictionDeg, byKey: Object.fromEntries(rooms.map((r, i) => [r.key, i])), edge: spec.edge, P };
  H.yRange = [Math.min(...M.V.map((v) => v[1])), Math.max(...M.V.map((v) => v[1]))];
  placeLadders(H);
  placeLaddersDown(H);
  H.fixtures = buildFixtures(H);
  H.report = houseReport(H);
  // точка дома → координаты многогранника «Снаружи» (без поворота ориентации и масштаба ребра)
  { const k = norm(P.verts[0]) / norm(M.V[0]), Rt = P.R; H.toPoly = (X) => scale([0, 1, 2, 3].map((j) => Rt[0][j] * X[0] + Rt[1][j] * X[1] + Rt[2][j] * X[2] + Rt[3][j] * X[3]), k); }
  return H;
}

function beltName(id, vk, L, levels, layerSize) {
  const n = levels.length, mid = (n - 1) / 2;
  if (id === '24-cell' || (id === '120-cell' && vk === 'globe')) {
    if (Math.abs(L - mid) < 1e-9) return 'экватор';
    const k = L < mid ? L : n - 1 - L; // от полюса
    if (id === '24-cell') return L < mid ? 'верхний пояс' : 'нижний пояс';
    return 'пояс ' + (L < mid ? '' : '−') + ['', 'I', 'II', 'III', 'IV'][k];
  }
  if (id === '16-cell') return levels[L] > 0 ? 'верхняя' : 'горка';
  return 'слой ' + (L + 1);
}

function localOf(M, ci, X) { const c = M.cells[ci]; return matVec(c.B, sub(X, c.o)); }
function matTVec3(B, v) { return [0, 1, 2, 3].map((k) => B[0][k] * v[0] + B[1][k] * v[1] + B[2][k] * v[2]); }

// ── граф переходов ──
// Рёбра: пешком через порог (в обе стороны), вниз сквозь люк пола или по жёлобу, полётом из невесомой комнаты
// через любой проём, по лестнице (поставленной Архитектором). gS — множитель тяготения (0 — полёт везде).
export function transitions(H, opts = {}) {
  const M = H.M, nC = M.cells.length;
  const g = opts.g || H.g, mu = Math.tan(((opts.frictionDeg ?? H.frictionDeg) * Math.PI) / 180);
  const S = M.cells.map((c, ci) => support(M, ci, g));
  const standNow = S.map((s) => !s.weightless && Math.tan(s.slope) <= mu + 1e-12);
  const adj = Array.from({ length: nC }, () => new Set());
  const kind = opts.kinds ? new Map() : null;               // «a>b» → 'fly' | 'fall' | 'walk' | 'ladder'
  const put = (a, b, k) => { adj[a].add(b); if (kind && (!kind.has(a + '>' + b) || k !== 'fall')) kind.set(a + '>' + b, k); };
  for (let a = 0; a < nC; a++) {
    const s = S[a];
    M.cells[a].faces.forEach((f, fi) => {
      if (!f.openings || !f.openings.length) return;
      const b = f.nb;
      if (s.weightless) { put(a, b, 'fly'); return; }                  // полёт
      if (fi === s.face) { put(a, b, 'fall'); return; }                 // вниз: люк, жёлоб, проём под ногами
      if (f.kind === 'door' && standNow[a] && H.rooms[a].floor === s.face) put(a, b, 'walk'); // пешком (если порог у пола)
    });
    if (!s.weightless && H.rooms[a].floor === s.face) for (const L of H.rooms[a].ladders) if (standNow[a] || L.pit) put(a, M.cells[a].faces[L.face].nb, 'ladder');
    if (!s.weightless && standNow[a] && H.rooms[a].floor === s.face) for (const D of H.rooms[a].laddersDown || []) put(a, D.to, 'ladder'); // вниз по лестнице
  }
  if (kind) adj.kinds = kind;
  return adj;
}
// Компоненты сильной связности (Тарьян, без рекурсии).
export function scc(adj) {
  const n = adj.length, idx = new Array(n).fill(-1), low = new Array(n).fill(0), on = new Array(n).fill(false), comp = new Array(n).fill(-1);
  const st = []; let t = 0, nc = 0;
  for (let s = 0; s < n; s++) {
    if (idx[s] >= 0) continue;
    const work = [[s, [...adj[s]], 0]];
    idx[s] = low[s] = t++; st.push(s); on[s] = true;
    while (work.length) {
      const top = work[work.length - 1], [v, nb] = top;
      if (top[2] < nb.length) {
        const w = nb[top[2]++];
        if (idx[w] < 0) { idx[w] = low[w] = t++; st.push(w); on[w] = true; work.push([w, [...adj[w]], 0]); }
        else if (on[w]) low[v] = Math.min(low[v], idx[w]);
      } else {
        work.pop();
        if (work.length) { const u = work[work.length - 1][0]; low[u] = Math.min(low[u], low[v]); }
        if (low[v] === idx[v]) { let w; do { w = st.pop(); on[w] = false; comp[w] = nc; } while (w !== v); nc++; }
      }
    }
  }
  return { comp, count: nc };
}

// Лестница из стоячей комнаты A вверх к проёму-кругу в грани f — вертикально (вдоль локальной y). Стопа — под центром
// круга или, если там люк пола или стена близко, сдвинута в сторону; верх — там, где вертикаль упирается в грань,
// не дальше 0,45 м от края круга (подъём заканчивается в его центре).
function ladderCandidate(H, a, fi, anchor = null) {
  const M = H.M, r = H.rooms[a], c = M.cells[a];
  if (r.floor < 0 || fi === r.floor || (!r.stand && !anchor)) return null;
  const f = c.faces[fi];
  if (!f.openings.length || f.openings[0].type !== 1 || f.kind === 'door') return null;
  const disc0 = localOf(M, a, f.openings[0].C), rd = f.openings[0].r, fl = c.faces[r.floor];
  const Y = [0, 1, 0], ky = dot(fl.m, Y), kf = dot(f.m, Y);
  if (ky > -1e-6 || kf < 0.05) return null;                       // пол снизу, грань — сверху (потолок или верхняя стена)
  const onFloor = (p) => axpy(p, -(dot(fl.m, p) - fl.h) / ky, Y);  // вертикальная проекция на пол
  const base = onFloor(anchor || disc0);
  const dirs = [[0, 0, 0]];
  for (let k = 0; k < 24; k++) { const t = (k * Math.PI) / 12; dirs.push([Math.cos(t), 0, Math.sin(t)]); }
  let best = null;
  for (const dv of dirs) for (const sh of dv[0] || dv[2] ? [0.4, 0.55, 0.7, 0.85, 1.0, 1.15, 1.3] : [0]) {
    const foot = onFloor(axpy(base, sh, dv));
    let ok = true;
    for (let i = 0; i < c.faces.length && ok; i++) { if (i === r.floor || i === fi) continue; if (dot(c.faces[i].m, foot) - c.faces[i].h > -0.38) ok = false; }
    if (!ok) continue;
    const gap = r.floorHatch ? norm(sub(foot, r.floorHatch.c)) - r.floorHatch.r : 9;
    if (gap < 0.38) continue;                                      // от края люка: лучше ≥ 0,65 м, можно ≥ 0,38
    const pen = gap < 0.65 ? 1 : 0;
    const lam = (f.h - dot(f.m, foot)) / kf;                      // до грани по вертикали
    if (!(lam > 1.2 && lam < 7.5)) continue;
    const top = axpy(foot, lam, Y);
    if (norm(sub(top, disc0)) > rd + 0.45) continue;
    if (anchor && norm(sub(foot, anchor)) > 1.0) continue;
    let inside = true;
    for (let k = 1; k < 10 && inside; k++) { const p = axpy(foot, (lam * k) / 10, Y); for (let i = 0; i < c.faces.length; i++) if (i !== fi && i !== r.floor && dot(c.faces[i].m, p) - c.faces[i].h > -0.14) { inside = false; break; } }
    if (!inside) continue;
    if (!best || pen < best.pen || (pen === best.pen && sh < best.sh)) best = { face: fi, foot, top, disc: disc0, len: lam, sh, pen };
  }
  return best;
}

// Место, где скатившийся по скользкому полу останавливается: у нижней вершины пола, 0,6 м внутрь по биссектрисе.
function restSpot(H, a) {
  const M = H.M, c = M.cells[a], r = H.rooms[a], f = c.faces[r.floor];
  const S = support(M, a, DOWN), dh = S.downhill;
  if (!dh) return { p: f.center, edge: null };
  const vs = f.verts.slice().sort((u, v) => dot(v, dh) - dot(u, dh));
  // нижний край горизонтален (две нижние вершины на одной высоте) — скатываешься к ребру, а куда вдоль него — как въехал
  if (dot(vs[0], dh) - dot(vs[1], dh) < 1e-6) {
    const mid = scale(add(vs[0], vs[1]), 0.5);
    return { p: axpy(mid, 0.6, normalize(sub(f.center, mid))), edge: [vs[0], vs[1]] };
  }
  return { p: axpy(vs[0], 0.6, normalize(sub(f.center, vs[0]))), edge: null };
}

function placeLadders(H) {
  const M = H.M, nC = M.cells.length;
  // ямы: скользкая комната с лестницей там, где скатишься, — пол глухой, выход только вверх по лестнице
  H.rooms.forEach((r, a) => {
    if (!r.slippery) return;
    const RS = restSpot(H, a), R = RS.p;
    let best = null;
    M.cells[a].faces.forEach((_, fi) => { const L = ladderCandidate(H, a, fi, R); if (L && (!best || L.len < best.len)) best = L; });
    if (!best) return;
    best.pit = true; if (RS.edge) best.pitEdge = RS.edge;
    r.ladders.push(best); r.pit = true; r.rest = R;
    const f = M.cells[a].faces[r.floor];
    if (f.kind === 'chute') {
      const b = f.nb, bi = M.cells[b].faces.findIndex((q) => q.nb === a);
      r.closedChute = { b, fi: r.floor, bi, ops: f.openings };          // можно будет открыть снова, если без него дом распадётся
      for (const q of [f, M.cells[b].faces[bi]]) { q.kind = 'wall'; q.openings = []; }
      r.chute = null;
    }
  });
  const cands = [];
  for (let a = 0; a < nC; a++) M.cells[a].faces.forEach((_, fi) => { const L = ladderCandidate(H, a, fi); if (L) cands.push({ a, L }); });
  H.ladderCandidates = cands.length;
  for (let guard = 0; guard < 400; guard++) {
    const adj = transitions(H), { comp, count } = scc(adj);
    if (count <= 1) break;
    // стоки конденсации: компоненты без выхода
    const out = new Array(count).fill(false), inn = new Array(count).fill(false);
    adj.forEach((s, a) => s.forEach((b) => { if (comp[a] !== comp[b]) { out[comp[a]] = true; inn[comp[b]] = true; } }));
    const size = new Array(count).fill(0); comp.forEach((k) => size[k]++);
    let best = null;
    for (const cd of cands) {
      const ka = comp[cd.a], kb = comp[M.cells[cd.a].faces[cd.L.face].nb];
      if (ka === kb) continue;
      // сначала выход из стока, лучше — в исток; среди равных — короче лестница и больше компоненты
      const score = (out[ka] ? 0 : 1000) + (inn[kb] ? 100 : 0) - Math.min(size[ka] + size[kb], 99) + cd.L.len;
      if (!best || score < best.score) best = { ...cd, score };
    }
    // запасной ход: открыть заново жёлоб ямы, ведущий из стока наружу (яма перестаёт быть ямой — съезжаешь дальше)
    if (!best || best.score >= 1000) H.rooms.forEach((r, a) => {
      if (!r.closedChute || out[comp[a]]) return;                      // только из стока, и только если лестницей из него не выйти
      const ka = comp[a], kb = comp[r.closedChute.b];
      if (ka === kb) return;
      const score = (out[ka] ? 0 : 1000) + (inn[kb] ? 100 : 0) + 400 - Math.min(size[ka] + size[kb], 99);
      if (!best || score < best.score) best = { reopen: a, score };
    });
    if (!best) break;
    if (best.reopen !== undefined) {
      const r = H.rooms[best.reopen], cc = r.closedChute, f = M.cells[best.reopen].faces[cc.fi], fb = M.cells[cc.b].faces[cc.bi];
      for (const q of [f, fb]) { q.kind = 'chute'; q.openings = cc.ops; }
      r.chute = { face: cc.fi }; r.pit = false; r.rest = null; r.closedChute = null;
      r.ladders = r.ladders.filter((L) => !L.pit);
      continue;
    }
    H.rooms[best.a].ladders.push(best.L);
    cands.splice(cands.indexOf(cands.find((c) => c.a === best.a && c.L.face === best.L.face)), 1);
  }
}

// Спуск по лестнице сверху: у верхней комнаты окно, к которому снизу подходит лестница, если оно не выше 2,5 м
// над её полом и под ним можно встать. (Если окно — пол верхней комнаты, спуск — это сам люк.)
function placeLaddersDown(H) {
  const M = H.M;
  for (const r of H.rooms) r.laddersDown = [];
  H.rooms.forEach((r, a) => r.ladders.forEach((L) => {
    const f = M.cells[a].faces[L.face], b = f.nb, rb = H.rooms[b];
    if (!rb.stand || rb.floor < 0 || rb.floor === f.back) return;
    const P = add(matVec(f.A, L.disc || L.top), f.b), fl = M.cells[b].faces[rb.floor], ky = dot(fl.m, [0, 1, 0]);
    if (ky > -1e-6) return;
    const hgt = (dot(fl.m, P) - fl.h) / ky;
    if (hgt > 2.5 || hgt < 0.3) return;
    // встать под окном: ближайшая к нему точка пола, не ближе 0,4 м к стенам (стены могут расходиться наружу)
    let stand = axpy(P, -hgt, [0, 1, 0]);
    for (let it = 0; it < 6; it++) for (const [k, q] of M.cells[b].faces.entries()) {
      if (k === rb.floor) continue;
      const ex = dot(q.m, stand) - (q.h - 0.4);
      if (ex <= 0) continue;
      const dir = normalize(projOut(scale(q.m, -1), fl.m)), kk = -dot(q.m, dir);
      if (kk > 1e-6) stand = axpy(stand, ex / kk, dir);
    }
    if (!M.cells[b].faces.every((q, k) => k === rb.floor || dot(q.m, stand) <= q.h - 0.35)) return;
    if (Math.hypot(stand[0] - P[0], stand[2] - P[2]) > 1.5) return;                       // дотянуться до подоконника
    if (rb.floorHatch && norm(sub(stand, rb.floorHatch.c)) < rb.floorHatch.r + 0.5) return; // не над люком
    rb.laddersDown.push({ face: f.back, at: P, stand, to: a, foot: L.foot, len: L.len });
  }));
}

// Обстановка: ограждение люка в полу, поручни у проёмов невесомых комнат, лестницы.
function buildFixtures(H) {
  const M = H.M, caps = [];
  const ring = (ci, center, nrm, r, n, col, inst, lift = 0) => {
    const u = normalize(projOut(Math.abs(nrm[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1], nrm)), v = cross3(nrm, u);
    const pt = (t) => add(axpy(center, lift, nrm), add(scale(u, r * Math.cos(t)), scale(v, r * Math.sin(t))));
    for (let k = 0; k < n; k++) caps.push({ cell: ci, a: pt((2 * Math.PI * k) / n), b: pt((2 * Math.PI * (k + 1)) / n), r: 0.025, color: col, inst });
    return pt;
  };
  H.rooms.forEach((r, ci) => {
    const c = M.cells[ci];
    if (r.floorHatch && r.stand) {
      const up = [0, 1, 0], fl = c.faces[r.floor];
      const ctr = r.floorHatch.c, rr = r.floorHatch.r + 0.06;
      // кольцо на высоте 0,95 м над полом (вдоль верха) и стойки
      const n = 16, ky = -dot(fl.m, up);
      const pt = ring(ci, ctr, scale(fl.m, -1), rr, n, '#8a7f70', 'rail', 0.95 * ky);
      for (let k = 0; k < n; k += 4) { const p = pt((2 * Math.PI * k) / n); caps.push({ cell: ci, a: axpy(p, -0.95 * ky, scale(fl.m, -1)), b: p, r: 0.02, color: '#8a7f70', inst: 'rail' }); }
    }
    if (r.node) for (const f of c.faces) {
      const o = f.openings && f.openings[0];
      if (!o || o.type !== 1) continue;
      ring(ci, localOf(M, ci, o.C), f.m, o.r + 0.08, 14, '#a7a093', 'rail', -0.12);
    }
    for (const L of r.ladders) {
      const toCtr = normalize(projOut(scale(L.foot, -1), [0, 1, 0]));
      const side = norm(toCtr) > 0.1 ? normalize(cross3([0, 1, 0], toCtr)) : [1, 0, 0];
      const top = axpy(L.top, -0.05, [0, 1, 0]);
      const r1 = axpy(L.foot, -0.25, side), r2 = axpy(L.foot, 0.25, side);
      caps.push({ cell: ci, a: r1, b: axpy(r1, L.len - 0.05, [0, 1, 0]), r: 0.022, color: '#a08a6a', inst: 'ladder' });
      caps.push({ cell: ci, a: r2, b: axpy(r2, L.len - 0.05, [0, 1, 0]), r: 0.022, color: '#a08a6a', inst: 'ladder' });
      for (let y = 0.3; y < L.len - 0.15; y += 0.3) caps.push({ cell: ci, a: axpy(r1, y, [0, 1, 0]), b: axpy(r2, y, [0, 1, 0]), r: 0.015, color: '#a08a6a', inst: 'ladder' });
      void top;
    }
  });
  return caps;
}

// Сводка Архитектора и живой пересчёт связности.
// Сколько комнат достижимо только падением (все входы — вниз сквозь пол) и пути между комнатами в переходах
// (поиск в ширину по главной части дома).
function pathStats(adj, comp, big) {
  const n = adj.length, onlyFall = new Array(n).fill(true), hasIn = new Array(n).fill(false);
  adj.forEach((s, a) => s.forEach((b) => { hasIn[b] = true; if (adj.kinds.get(a + '>' + b) !== 'fall') onlyFall[b] = false; }));
  const main = [...Array(n).keys()].filter((i) => comp[i] === big);
  let sum = 0, cnt = 0, max = 0;
  const src = main.length > 120 ? main.filter((_, i) => i % Math.ceil(main.length / 120) === 0) : main;   // у 600-ячейника — выборка истоков
  for (const s of src) {
    const d = new Map([[s, 0]]), q = [s];
    for (let i = 0; i < q.length; i++) for (const b of adj[q[i]]) if (!d.has(b) && comp[b] === big) { d.set(b, d.get(q[i]) + 1); q.push(b); }
    for (const [, v] of d) { if (v) { sum += v; cnt++; max = Math.max(max, v); } }
  }
  return { onlyFromAbove: main.filter((i) => hasIn[i] && onlyFall[i]).length, meanPath: cnt ? sum / cnt : 0, maxPath: max };
}

export function houseReport(H, opts = {}) {
  const adj = transitions(H, { ...opts, kinds: true }), { comp, count } = scc(adj);
  const size = new Array(count).fill(0); comp.forEach((k) => size[k]++);
  const big = size.indexOf(Math.max(...size));
  const g = opts.g || H.g, mu = Math.tan(((opts.frictionDeg ?? H.frictionDeg) * Math.PI) / 180);
  const S = H.M.cells.map((c, ci) => support(H.M, ci, g));
  const kinds = {}; for (const c of H.M.cells) for (const f of c.faces) kinds[f.kind] = (kinds[f.kind] || 0) + 0.5;
  const pits = H.rooms.filter((r) => r.pit).length;
  return {
    rooms: H.rooms.length,
    weightless: S.filter((s) => s.weightless).length,
    stand: S.filter((s) => !s.weightless && Math.tan(s.slope) <= mu + 1e-12).length,
    slippery: S.filter((s) => !s.weightless && Math.tan(s.slope) > mu + 1e-12).length,
    doors: kinds.door || 0, hatches: kinds.hatch || 0, chutes: kinds.chute || 0, windows: kinds.window || 0,
    ladders: H.rooms.reduce((s, r) => s + r.ladders.length, 0), pits,
    components: count, connected: count === 1, outside: H.rooms.length - size[big],
    ...pathStats(adj, comp, big),
  };
}

export { passOpenings, toGlobal };

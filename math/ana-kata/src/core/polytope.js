// Правильные многогранники: пять тел (n = 3, для двойников «ступенью ниже») и шесть правильных политопов 4D.
// Ячейки (грани коразмерности 1) находятся по нормалям — вершинам двойственного политопа.
// Дальше всё общее: рёбра, двумерные грани (для n = 4 — гребни, где сходятся две ячейки), ячейки у ребра.
import { dot, dist, centroid, normalize, sub, scale, gramSchmidt } from './vecn.js';

const PHI = (1 + Math.sqrt(5)) / 2;

function signs(v) {
  // все расстановки знаков у ненулевых координат
  let out = [[]];
  for (const x of v) out = out.flatMap((p) => (x === 0 ? [[...p, 0]] : [[...p, x], [...p, -x]]));
  return out;
}
function perms(v) {
  if (v.length <= 1) return [v.slice()];
  const out = [];
  v.forEach((x, i) => perms([...v.slice(0, i), ...v.slice(i + 1)]).forEach((p) => out.push([x, ...p])));
  return out;
}
function evenPerms(v) {
  // чётные перестановки четырёх позиций
  const idx = perms([0, 1, 2, 3]).filter((p) => {
    let inv = 0;
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (p[i] > p[j]) inv++;
    return inv % 2 === 0;
  });
  return idx.map((p) => p.map((k) => v[k]));
}
function uniq(pts, eps = 1e-9) {
  const out = [];
  for (const p of pts) if (!out.some((q) => dist(p, q) < eps)) out.push(p);
  return out;
}
const simplexVerts = () => {
  const a = (1 - Math.sqrt(5)) / 4;
  const v = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1], [a, a, a, a]];
  const c = centroid(v);
  return v.map((p) => normalize(sub(p, c)));
};
const v600 = () => uniq([
  ...signs([0.5, 0.5, 0.5, 0.5]),
  ...perms([1, 0, 0, 0]).flatMap(signs),
  ...evenPerms([PHI / 2, 0.5, 1 / (2 * PHI), 0]).flatMap(signs),
]);

// Тетраэдры 600-ячейника — четвёрки попарно соседних вершин.
function cliques4(verts) {
  const n = verts.length;
  const d0 = Math.min(...verts.slice(1).map((v) => dist(v, verts[0])));
  const adj = verts.map((v) => verts.map((u, j) => j).filter((j) => Math.abs(dist(v, verts[j]) - d0) < 1e-6));
  const set = adj.map((a) => new Set(a));
  const out = [];
  for (let a = 0; a < n; a++) for (const b of adj[a]) if (b > a) for (const c of adj[b]) if (c > b && set[a].has(c))
    for (const d of adj[c]) if (d > c && set[a].has(d) && set[b].has(d)) out.push([a, b, c, d]);
  return out;
}

const cyc3 = (v) => [[v[0], v[1], v[2]], [v[1], v[2], v[0]], [v[2], v[0], v[1]]];
const icoV = () => uniq(cyc3([0, 1, PHI]).flatMap(signs));
const dodV = () => uniq([...signs([1, 1, 1]), ...cyc3([0, 1 / PHI, PHI]).flatMap(signs)]);

export const POLYTOPES = {
  cube: { dim: 3, title: 'куб', verts: () => signs([1, 1, 1]), duals: () => uniq(perms([1, 0, 0]).flatMap(signs)) },
  tetrahedron: { dim: 3, title: 'тетраэдр', verts: () => [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], duals: () => [[-1, -1, -1], [-1, 1, 1], [1, -1, 1], [1, 1, -1]] },
  octahedron: { dim: 3, title: 'октаэдр', verts: () => uniq(perms([1, 0, 0]).flatMap(signs)), duals: () => signs([1, 1, 1]) },
  dodecahedron: { dim: 3, title: 'додекаэдр', verts: dodV, duals: () => uniq(cyc3([0, PHI, 1]).flatMap(signs)) },
  // не правильные, но родственные 24-ячейнику: ромбододекаэдр — ячейка Вороного решётки D₃ (24-ячейник — D₄),
  // кубооктаэдр — корни D₃ (24-ячейник — корни D₄)
  'rhombic-dodecahedron': { dim: 3, title: 'ромбододекаэдр', verts: () => uniq([...signs([1, 1, 1]), ...perms([2, 0, 0]).flatMap(signs)]), duals: () => uniq(perms([1, 1, 0]).flatMap(signs)) },
  cuboctahedron: { dim: 3, title: 'кубооктаэдр', verts: () => uniq(perms([1, 1, 0]).flatMap(signs)), duals: () => uniq([...perms([1, 0, 0]).flatMap(signs), ...signs([1, 1, 1])]) },
  icosahedron: { dim: 3, title: 'икосаэдр', verts: icoV, duals: () => uniq([...signs([1, 1, 1]), ...cyc3([0, PHI, 1 / PHI]).flatMap(signs)]) },
  '5-cell': { dim: 4, title: '5-ячейник', verts: simplexVerts, duals: () => simplexVerts().map((v) => scale(v, -1)) },
  tesseract: { dim: 4, title: 'тессеракт', verts: () => signs([1, 1, 1, 1]), duals: () => uniq(perms([1, 0, 0, 0]).flatMap(signs)) },
  '16-cell': { dim: 4, title: '16-ячейник', verts: () => uniq(perms([1, 0, 0, 0]).flatMap(signs)), duals: () => signs([1, 1, 1, 1]) },
  '24-cell': {
    dim: 4, title: '24-ячейник',
    verts: () => uniq(perms([1, 1, 0, 0]).flatMap(signs)),
    duals: () => uniq([...perms([1, 0, 0, 0]).flatMap(signs), ...signs([0.5, 0.5, 0.5, 0.5])]),
  },
  '600-cell': { dim: 4, title: '600-ячейник', verts: v600, duals: () => { const v = v600(); return cliques4(v).map((q) => centroid(q.map((i) => v[i]))); } },
  '120-cell': { dim: 4, title: '120-ячейник', verts: () => { const v = v600(); return cliques4(v).map((q) => centroid(q.map((i) => v[i]))); }, duals: v600 },
};
export const POLY_ORDER = ['5-cell', 'tesseract', '16-cell', '24-cell', '120-cell', '600-cell'];

const cache = new Map();
// Политоп: вершины (нормированы на радиус 1, кроме куба и тессеракта — у них ±1), рёбра, ячейки, гребни, пики.
export function polytope(name) {
  if (cache.has(name)) return cache.get(name);
  const spec = POLYTOPES[name];
  const n = spec.dim;
  let verts = spec.verts();
  const R = Math.hypot(...verts[0]);
  if (name !== 'cube' && name !== 'tesseract') verts = verts.map((v) => scale(v, 1 / R));
  const V = verts.length;
  // рёбра — пары на наименьшем расстоянии
  let dmin = Infinity;
  for (let i = 1; i < V; i++) dmin = Math.min(dmin, dist(verts[0], verts[i]));
  const edges = [];
  for (let i = 0; i < V; i++) for (let j = i + 1; j < V; j++) if (Math.abs(dist(verts[i], verts[j]) - dmin) < 1e-6) edges.push([i, j]);
  // ячейки — по нормалям
  const cells = spec.duals().map((u) => {
    const nrm = normalize(u);
    const ds = verts.map((v) => dot(v, nrm));
    const m = Math.max(...ds);
    const vs = ds.map((d, i) => (d > m - 1e-7 ? i : -1)).filter((i) => i >= 0);
    return { verts: vs, normal: nrm, center: centroid(vs.map((i) => verts[i])) };
  });
  // гребни: пересечения двух ячеек размерности n−2 (не меньше n−1 вершин, аффинно n−2)
  const ridges = [];
  const sets = cells.map((c) => new Set(c.verts));
  for (let a = 0; a < cells.length; a++) for (let b = a + 1; b < cells.length; b++) {
    const common = cells[a].verts.filter((i) => sets[b].has(i));
    if (common.length < n - 1) continue;
    const p0 = verts[common[0]];
    const span = gramSchmidt(common.slice(1).map((i) => sub(verts[i], p0)), 1e-7);
    if (span.length !== n - 2) continue;
    ridges.push({ verts: common, cells: [a, b], center: centroid(common.map((i) => verts[i])) });
  }
  cells.forEach((c, ci) => { c.ridges = ridges.map((r, ri) => (r.cells.includes(ci) ? ri : -1)).filter((x) => x >= 0); });
  // пики: грани размерности n−3 (рёбра в 4D, вершины в 3D) и ячейки вокруг них
  const peakVerts = n === 4 ? edges.map((e) => e.slice()) : verts.map((_, i) => [i]);
  const peaks = peakVerts.map((pv) => ({ verts: pv, cells: cells.map((c, ci) => (pv.every((i) => sets[ci].has(i)) ? ci : -1)).filter((x) => x >= 0) }));
  // двумерные грани (для эйлеровой характеристики в 4D): у куба грани — сами ячейки
  const faces2 = n === 4 ? ridges.length : cells.length;
  const P = { name, title: spec.title, dim: n, verts, edges, cells, ridges, peaks, edgeLength: dmin, counts: { V, E: edges.length, F: faces2, C: cells.length } };
  cache.set(name, P);
  return P;
}

// Двугранный угол между соседними ячейками внутри одной ячейки (угол грани-многогранника при ребре в 3D)
// не нужен; нужен угол самой ячейки при пике: для правильных ячеек считается по центрам.
export function cellAngleAtPeak(P, cellIdx, peakIdx) {
  // угол между двумя гребнями ячейки, содержащими пик, внутри ячейки
  const c = P.cells[cellIdx], pk = P.peaks[peakIdx];
  const rs = c.ridges.filter((ri) => pk.verts.every((v) => P.ridges[ri].verts.includes(v)));
  if (rs.length !== 2) return NaN;
  const pc = centroid(pk.verts.map((i) => P.verts[i]));
  // направления от пика к центрам гребней, ортогонализованные к направлению пика
  const pdir = pk.verts.length > 1 ? [normalize(sub(P.verts[pk.verts[1]], P.verts[pk.verts[0]]))] : [];
  const proj = (v) => { let x = v; for (const u of pdir) x = sub(x, scale(u, dot(x, u))); return normalize(x); };
  const a = proj(sub(P.ridges[rs[0]].center, pc)), b = proj(sub(P.ridges[rs[1]].center, pc));
  return Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
}

// Точка зрения диаграммы Шлегеля на нормали ячейки: за её гиперплоскостью, но перед гиперплоскостями
// всех остальных ячеек (иначе внутренние вершины вылезают за внешнюю оболочку). Возвращает расстояние
// от центра многогранника; frac ∈ (0,1) — где в допустимом промежутке (d, d/max n·m) встать.
export function schlegelDistance(P, cell, frac = 0.85) {
  const n = cell.normal, d = Math.hypot(...cell.center);
  let mx = 0;
  for (const c of P.cells) if (c !== cell) mx = Math.max(mx, c.normal.reduce((s, x, i) => s + x * n[i], 0));
  const Dmax = mx > 1e-9 ? d / mx : 3 * d;
  return d + frac * (Dmax - d);
}

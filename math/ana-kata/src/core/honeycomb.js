// Сотовые дома «Сечения»: комнаты — ячейки правильных сот четырёхмерного пространства, из 16-ячейников
// {3,3,4,3} или из 24-ячейников {3,4,3,3}. Каждая комната стоит на горизонтальной грани (у 16-ячейника — тетраэдр,
// у 24-ячейника — октаэдр), тяготение вдоль −y. Соседи через вертикальные грани — на том же уровне, через наклонные
// (60°) — на полэтажа ниже или выше: дом получается разноуровневым. Соты строятся отражениями ячейки в её гранях.
import { polytope } from './polytope.js';
import { dot, sub, add, scale, normalize, centroid, norm } from './vecn.js';
import { glome, duocylinder, spherocylinder, cubinder, cliffordTorus, solidPolytope, tesseractFrame } from './tetmesh.js';
import { rot4FromAngles } from './rot4.js';
import { BODIES4, bound } from './house4.js';

export const HONEY = { height: 8, eye: 1.6, body: 1.75, radius: 0.3, wall: 0.12, doorHalf: 0.75 };
const EPS = 1e-7;

// Грань ячейки: внешняя нормаль n и сдвиг h (n·X ≤ h внутри).
function facetOf(P, verts, j) {
  const fv = P.cells[j].verts.map((i) => verts[i]);
  const c = centroid(verts), fc = centroid(fv);
  const n = normalize(sub(fc, c));
  return { n, h: dot(n, fv[0]), c: fc };
}
const reflect = (X, n, h) => sub(X, scale(n, 2 * (dot(n, X) - h)));
const mat = (M, v) => M.map((row) => dot(row, v));

// Поворот, переводящий нормаль f в −y; затем в горизонтальном (x, z, w) — так, чтобы первая наклонная нормаль
// смотрела в угол куба (1, 1, 1)/√3: тогда план дома ложится на оси.
function orientation(f, tilted) {
  const target = [0, -1, 0, 0];
  const v = sub(f, target), vl = dot(v, v);
  const Hh = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => (i === j ? 1 : 0) - (vl < EPS ? 0 : 2 * v[i] * v[j] / vl)));
  if (!tilted) return Hh;
  const hz = (n) => { const m = mat(Hh, n); return normalize([m[0], m[2], m[3]]); };
  const a = hz(tilted[0]);
  let b = hz(tilted[1]); b = normalize(sub(b, scale(a, dot(a, b))));
  const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // целевой репер: a → (1,1,1)/√3, b → в плоскости с (1,−1,−1)
  const A = normalize([1, 1, 1]);
  let B = normalize([1, -1, -1]); B = normalize(sub(B, scale(A, dot(A, B))));
  const C = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]];
  // R3 = [A B C]·[a b c]ᵀ
  const R3 = [0, 1, 2].map((i) => [0, 1, 2].map((j) => A[i] * a[j] + B[i] * b[j] + C[i] * c[j]));
  const R4 = [[R3[0][0], 0, R3[0][1], R3[0][2]], [0, 1, 0, 0], [R3[1][0], 0, R3[1][1], R3[1][2]], [R3[2][0], 0, R3[2][1], R3[2][2]]];
  return R4.map((row) => [0, 1, 2, 3].map((j) => row.reduce((s, x, k) => s + x * Hh[k][j], 0)));
}

// Ячейки сот вокруг начальной (её пол — на высоте 0), не дальше rMax от начала по горизонтали и в пределах уровней.
export function honeycombCells(kind, { rMax = 14, levels = [-2, 1] } = {}) {
  const P = polytope(kind);
  const nat = P.cells.map((_, j) => facetOf(P, P.verts, j));
  const j0 = nat.findIndex((f) => Math.abs(f.n[1] + 1) < 1e-9) >= 0 ? nat.findIndex((f) => Math.abs(f.n[1] + 1) < 1e-9) : 0;
  const f0 = nat[j0].n;
  const tilted = nat.filter((f) => Math.abs(dot(f.n, f0) - 0.5) < 1e-6).map((f) => f.n);
  const Q = orientation(f0, kind === '16-cell' ? tilted : null);
  const inr = nat[0].h, k = HONEY.height / (2 * inr), half = HONEY.height / 2;
  const seed = P.verts.map((v) => add(scale(mat(Q, v), k), [0, half, 0, 0]));
  const key = (c) => c.map((x) => Math.round(x * 1000)).join(',');
  const cells = [], byKey = new Map();
  const addCell = (verts) => {
    const c = centroid(verts), kk = key(c);
    if (byKey.has(kk)) return byKey.get(kk);
    const lvl = Math.round((c[1] - half) / half);
    if (Math.hypot(c[0], c[2], c[3]) > rMax || lvl < levels[0] || lvl > levels[1]) return -1;
    const facets = P.cells.map((_, j) => facetOf(P, verts, j));
    cells.push({ verts, c, facets, level: lvl, nb: new Array(facets.length).fill(-1) });
    byKey.set(kk, cells.length - 1);
    return cells.length - 1;
  };
  addCell(seed);
  for (let i = 0; i < cells.length; i++) {
    const C = cells[i];
    C.facets.forEach((f, j) => {
      const nv = C.verts.map((X) => reflect(X, f.n, f.h));
      const id = addCell(nv);
      C.nb[j] = id;
    });
  }
  // соседство в обе стороны (отражённая ячейка нашла бы нас той же гранью)
  return { P, cells, k, half };
}

// Классы граней комнаты по нормали: пол, потолок, наклонная нижняя, вертикальная, наклонная верхняя.
export function facetKind(n) {
  if (n[1] < -1 + 1e-6) return 'floor';
  if (n[1] > 1 - 1e-6) return 'ceil';
  if (n[1] < -1e-6) return 'low';
  if (n[1] > 1e-6) return 'high';
  return 'vert';
}

// ── выпуклое тело по полупространствам → граница из тетраэдров (для среза) ──
function solve4(A, b) {
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < 4; c++) {
    let p = c; for (let r = c + 1; r < 4; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-10) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < 4; r++) if (r !== c) { const k = M[r][c] / M[c][c]; for (let j = c; j < 5; j++) M[r][j] -= k * M[c][j]; }
  }
  return M.map((r, i) => r[4] / r[i]);
}
// cons: [{n, h}] — n·X ≤ h. Вершины — перебором четвёрок; грани — многогранники вершин на каждой плоскости.
export function hpolyVerts(cons) {
  const V = [], m = cons.length;
  const tol = 1e-6;
  for (let a = 0; a < m; a++) for (let b = a + 1; b < m; b++) for (let c = b + 1; c < m; c++) for (let d = c + 1; d < m; d++) {
    const X = solve4([cons[a].n, cons[b].n, cons[c].n, cons[d].n], [cons[a].h, cons[b].h, cons[c].h, cons[d].h]);
    if (!X || !cons.every((q) => dot(q.n, X) <= q.h + tol)) continue;
    if (!V.some((Y) => norm(sub(X, Y)) < 1e-5)) V.push(X);
  }
  return V;
}
export function hpolyBody(cons, rgb, meta = {}) {
  const V = hpolyVerts(cons);
  if (V.length < 5) return null;
  const tol = 1e-6;
  // для каждой вершины — номера плоскостей, на которых она лежит
  const tight = V.map((X) => cons.map((q, i) => (Math.abs(q.n[0] * X[0] + q.n[1] * X[1] + q.n[2] * X[2] + q.n[3] * X[3] - q.h) < tol ? i : -1)).filter((i) => i >= 0));
  const tets = [], nrms = [];
  cons.forEach((q, qi) => {
    const F = V.map((_, i) => i).filter((i) => tight[i].includes(qi));
    if (F.length < 4) return;
    // трёхмерная грань — веером из одной её вершины по двумерным граням, этой вершины не содержащим
    const apex = F[0];
    cons.forEach((q2, qj) => {
      if (qj === qi) return;
      const Ei = F.filter((i) => tight[i].includes(qj));
      if (Ei.length < 3 || Ei.includes(apex)) return;
      const E = Ei.map((i) => V[i]);
      const ec = centroid(E);
      const u = normalize(sub(E[0], ec));
      let w = null;
      for (const X of E) { const d = sub(X, ec); const r = sub(d, scale(u, dot(d, u))); if (norm(r) > 1e-6) { w = normalize(r); break; } }
      if (!w) return;
      const ord = E.map((X) => ({ X, a: Math.atan2(dot(sub(X, ec), w), dot(sub(X, ec), u)) })).sort((x, y) => x.a - y.a).map((o) => o.X);
      for (let i = 1; i < ord.length - 1; i++) { tets.push(V[apex], ord[0], ord[i], ord[i + 1]); nrms.push(q.n); }
    });
  });
  const n = nrms.length;
  if (!n) return null;
  const T = new Float64Array(n * 16), N = new Float64Array(n * 4);
  for (let i = 0; i < n * 4; i++) { const X = tets[i]; T[i * 4] = X[0]; T[i * 4 + 1] = X[1]; T[i * 4 + 2] = X[2]; T[i * 4 + 3] = X[3]; }
  for (let i = 0; i < n; i++) { const m = nrms[i]; N[i * 4] = m[0]; N[i * 4 + 1] = m[1]; N[i * 4 + 2] = m[2]; N[i * 4 + 3] = m[3]; }
  return { tets: T, normals: N, count: n, color: null, kind: 'hpoly', cons, rgb, ...meta };
}

// ── дом ──
const DIRS = { 'x+': 'восток', 'x-': 'запад', 'z+': 'север', 'z-': 'юг', 'w+': 'ана', 'w-': 'ката' };
const hsl = (hh, s, l) => { const f = (n) => { const k = (n + hh / 30) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
const hexOf = (c) => '#' + c.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
const horiz = (v) => [v[0], v[2], v[3]];
function nameOf(c, prefix) {
  const hz = horiz(c), big = hz.map((x) => Math.abs(x) > 1e-3);
  if (!big.some(Boolean)) return prefix + ' · середина';
  const parts = hz.map((x, i) => (Math.abs(x) > 1e-3 ? DIRS['xzw'[i] + (x > 0 ? '+' : '-')] : null)).filter(Boolean);
  return prefix + ' · ' + parts.join('-');
}

let HCACHE = {};
// Выбор комнат: середина и шесть соседей по осям на уровне 0; у 24-ячейника — восемь комнат полуэтажом ниже,
// у 16-ячейника — четыре «воронки» (ячейки, стоящие на вершине) с площадкой на высоте пола.
export function honeyHouse(kind) {
  if (HCACHE[kind]) return HCACHE[kind];
  const { cells } = honeycombCells(kind, { rMax: 12, levels: [-2, 1] });
  const half = HONEY.height / 2, eps = 1e-4;
  const hzLen = (c) => Math.hypot(c[0], c[2], c[3]);
  const isAxis = (c) => { const hz = horiz(c).map(Math.abs).sort((a, b) => b - a); return hz[1] < eps && Math.abs(hz[0] - 0) < eps || (hz[1] < eps && Math.abs(hz[0] - 2 * half) < eps); };
  const pick = cells.map((C, i) => ({ C, i })).filter(({ C }) => {
    if (C.level === 0) return isAxis(C.c);
    if (C.level === -1) return hzLen(C.c) < half * Math.sqrt(3) + eps;
    return false;
  });
  const idx = new Map(pick.map(({ i }, k) => [i, k]));
  const rooms = pick.map(({ C, i }, k) => {
    const yMin = Math.min(...C.verts.map((v) => v[1]));
    const hasFloor = C.facets.some((f) => facetKind(f.n) === 'floor');
    const floorY = hasFloor ? yMin : 0;   // воронка: площадка на высоте пола соседей
    const funnel = !hasFloor;
    const lower = C.level === -1 && !funnel;
    const hue = (k * 137.5 + (C.level === 0 ? 20 : 200)) % 360;
    const rgb = hsl(hue, funnel ? 0.42 : 0.5, C.level === 0 ? 0.55 : 0.45);
    const prefix = funnel ? 'воронка' : lower ? 'полуэтаж' : kind === '16-cell' ? 'тетразал' : 'октазал';
    return { id: k, cell: i, c: C.c, verts: C.verts, facets: C.facets, level: C.level, floorY, funnel, lower, color: hexOf(rgb), rgb, name: nameOf(C.c, prefix) };
  });
  // двери: наклонные грани между комнатами дома
  const dw = HONEY.doorHalf;
  for (const R of rooms) {
    R.doors = [];
    R.facets.forEach((f, j) => {
      const to = idx.get(cells[R.cell].nb[j]);
      const fk = facetKind(f.n);
      f.kind = fk; f.to = to === undefined ? -1 : to;
      if (to === undefined || (fk !== 'low' && fk !== 'high')) return;
      const S = rooms[to];
      // базис грани: t — вверх по скату, u1, u2 — горизонтальны
      const up = [0, 1, 0, 0];
      const t = normalize(sub(up, scale(f.n, dot(up, f.n))));
      let u1 = normalize(sub([1, 0, 0, 0], scale(f.n, dot([1, 0, 0, 0], f.n))));
      u1 = normalize(sub(u1, scale(t, dot(u1, t))));
      if (!isFinite(u1[0]) || norm(u1) < 0.5) u1 = normalize(sub(sub([0, 0, 1, 0], scale(f.n, dot([0, 0, 1, 0], f.n))), scale(t, dot([0, 0, 1, 0], t))));
      const u2 = normalize(sub(sub(sub([0, 0, 0, 1], scale(f.n, dot([0, 0, 0, 1], f.n))), scale(t, dot([0, 0, 0, 1], t))), scale(u1, dot([0, 0, 0, 1], u1))));
      const lowFloor = Math.min(R.floorY, S.floorY), hiFloor = Math.max(R.floorY, S.floorY);
      const same = Math.abs(R.floorY - S.floorY) < 1e-6;
      R.doors.push({ facet: j, to, n: f.n, h: f.h, D: f.c, u1, u2, dw, sill: hiFloor - 0.01, lintel: same ? hiFloor + 2.4 : hiFloor + half + 0.01, kind: same ? 'same' : S.floorY < R.floorY ? 'down' : 'up', lowFloor });
    });
  }
  // посадочные точки: ближайшие к двери места, где можно стоять (у обеих комнат)
  for (const R of rooms) for (const d of R.doors) {
    const S = rooms[d.to];
    d.here = walkProject(R, horiz(d.D), { ignoreDoors: true });
    const there = walkProject(S, horiz(d.D), { ignoreDoors: true });
    // чуть вглубь комнаты, чтобы не скатиться обратно
    const nh = normalize(horiz(d.n));
    d.there = walkProject(S, there.map((x, i) => x + nh[i] * 0.45), { ignoreDoors: true });
  }
  // стены, полы, потолки — по одной на грань; двери — проёмы
  const wallRGB = [0.62, 0.6, 0.58], walls = [], floors = [], T = HONEY.wall;
  const done = new Set();
  for (const R of rooms) R.facets.forEach((f, j) => {
    const key = f.c.map((x) => Math.round(x * 1000)).join(',');
    if (done.has(key)) return; done.add(key);
    if (R.funnel && f.kind === 'low') return;           // под площадкой воронки — яма, её стенки не видны
    const S = f.to >= 0 ? rooms[f.to] : null;
    // боковые стороны плиты — только соседние грани ячейки (общий гребень); остальные лишь замедлили бы перебор вершин
    const fv = new Set(cellFacetVerts(R, j));
    const own = R.facets.filter((g, k) => k !== j && cellFacetVerts(R, k).filter((v) => fv.has(v)).length >= 3).map((g) => ({ n: g.n, h: g.h + T }));
    const slab = [{ n: f.n, h: f.h + T }, { n: scale(f.n, -1), h: -f.h + T }, ...own];
    const floorLike = f.kind === 'floor' || f.kind === 'ceil';
    // стены по наклону: нижние наклонные — тёплые, верхние — холодные, вертикальные — нейтральные
    const WALL = { low: [0.7, 0.6, 0.5], high: [0.52, 0.58, 0.68], vert: wallRGB };
    const rgb = f.kind === 'floor' ? R.rgb.map((x) => x * 0.8) : floorLike ? [0.5, 0.5, 0.55] : WALL[f.kind] || wallRGB;
    const door = R.doors.find((d) => d.facet === j);
    const pieces = [];
    if (!door) pieces.push(slab);
    else {
      const U1 = dot(door.u1, door.D), U2 = dot(door.u2, door.D);
      const neg = (u, c) => ({ n: scale(u, -1), h: -c });
      pieces.push([...slab, { n: door.u1, h: U1 - door.dw }]);
      pieces.push([...slab, neg(door.u1, U1 + door.dw)]);
      pieces.push([...slab, neg(door.u1, U1 - door.dw), { n: door.u1, h: U1 + door.dw }, { n: door.u2, h: U2 - door.dw }]);
      pieces.push([...slab, neg(door.u1, U1 - door.dw), { n: door.u1, h: U1 + door.dw }, neg(door.u2, U2 + door.dw)]);
      // над проёмом (перемычка) и под ним (порог)
      const box = [neg(door.u1, U1 - door.dw), { n: door.u1, h: U1 + door.dw }, neg(door.u2, U2 - door.dw), { n: door.u2, h: U2 + door.dw }];
      pieces.push([...slab, ...box, neg([0, 1, 0, 0], door.lintel)]);
      pieces.push([...slab, ...box, { n: [0, 1, 0, 0], h: door.sill }]);
    }
    for (const cons of pieces) { const b = hpolyBody(cons, rgb, { room: R.id, facet: j }); if (b) (f.kind === 'floor' ? floors : walls).push(b); }
    if (S && !door && f.kind === 'ceil') { /* потолок нижней — пол верхней: один раз */ }
  });
  // площадки воронок
  for (const R of rooms) if (R.funnel) {
    const cons = [...R.facets.map((g) => ({ n: g.n, h: g.h })), { n: [0, 1, 0, 0], h: R.floorY }, { n: [0, -1, 0, 0], h: -(R.floorY - 0.2) }];
    const b = hpolyBody(cons, R.rgb.map((x) => x * 0.8), { room: R.id, platform: true });
    if (b) floors.push(b);
  }
  // тела: восемь тел — в комнатах полуэтажа / воронках и в боковых залах
  const mk = [
    (c) => glome(c, 0.9, null, [10, 22, 22]), (c) => duocylinder(c, 0.75, null, 14), (c) => spherocylinder(c, 0.8, 0.6, null, [12, 20]),
    (c) => cubinder(c, 0.8, 0.55, null, 22), (c) => tesseractFrame(c, 0.65, 0.04, null), (c) => cliffordTorus(c, 1.0, 0.16, null, [20, 20, 6]),
    (c) => solidPolytope('24-cell', c, 0.95, null, rot4FromAngles([0.3, 0.2, 0, 0.1, 0, 0])), (c) => solidPolytope('5-cell', c, 1.0, null, rot4FromAngles([0.2, 0, 0.3, 0, 0.4, 0])),
  ];
  const bodyColors = ['#ffd27a', '#ff9a7a', '#e88ad8', '#9f8bff', '#8fe0ff', '#9fffc0', '#fff0a0', '#ffb0c0'];
  const hostOrder = [...rooms.filter((R) => R.level === -1), ...rooms.filter((R) => R.level === 0 && hzLen(R.c) > eps)];
  const bodies = [];
  const hex = (s) => [parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255];
  hostOrder.slice(0, 8).forEach((R, i) => {
    const hc = horiz(R.funnel ? R.c : centroid(R.verts.filter((v) => Math.abs(v[1] - R.floorY) < 1e-6)));
    const center = [hc[0], R.floorY + 1.25, hc[1], hc[2]];
    const b = mk[i](center); b.rgb = hex(bodyColors[i]); b.room = R.id; b.info = BODIES4[i]; b.center = center; R.body = b;
    bodies.push(b);
  });
  for (const b of [...walls, ...floors, ...bodies]) bound(b);
  const start = rooms.findIndex((R) => R.level === 0 && hzLen(R.c) < eps);
  const H = { kind, rooms, walls, floors, bodies, all: [...walls, ...floors, ...bodies], start, half };
  HCACHE[kind] = H;
  return H;
}

function cellFacetVerts(R, j) {
  if (!R.fverts) R.fverts = R.facets.map((f) => R.verts.map((v, i) => (Math.abs(dot(f.n, v) - f.h) < 1e-6 ? i : -1)).filter((i) => i >= 0));
  return R.fverts[j];
}
// ── где можно стоять: горизонтальная область комнаты для тела (шар радиуса ρ от ступней до макушки) ──
function walkCons(R) {
  if (R.walk) return R.walk;
  const feet = R.floorY, head = R.floorY + HONEY.body, rho = HONEY.radius;
  R.walk = R.facets.map((f, j) => {
    const a = horiz(f.n), L = Math.hypot(...a);
    if (L < 1e-9) return null;
    return { j, a, b: f.h - rho * L - Math.max(f.n[1] * feet, f.n[1] * head), L };
  }).filter(Boolean);
  return R.walk;
}
// Проекция точки (x, z, w) на область комнаты; двери (если не ignoreDoors) пропускают тело в своём квадрате.
export function walkProject(R, p, { ignoreDoors = false } = {}) {
  const C = walkCons(R), rho = HONEY.radius;
  let q = p.slice();
  for (let it = 0; it < 12; it++) {
    let moved = false;
    for (const c of C) {
      const door = !ignoreDoors && R.doors.find((d) => d.facet === c.j);
      if (door) {
        const uu1 = horiz(door.u1), uu2 = horiz(door.u2), D = horiz(door.D), r = sub(q, D);
        const s1 = dot(uu1, r), s2 = dot(uu2, r), lim = door.dw - rho;
        if (Math.abs(s1) <= lim + 1e-9 && Math.abs(s2) <= lim + 1e-9) continue;     // в проёме: стена не держит
        // у стены, но мимо проёма — если уже за плоскостью стены, держит косяк
        const v = dot(c.a, q) - c.b;
        if (v > 0 && Math.abs(s1) < door.dw + rho && Math.abs(s2) < door.dw + rho && v < 2 * rho) {
          if (Math.abs(s1) > lim) { q = q.map((x, i) => x - uu1[i] * (s1 - Math.sign(s1) * lim)); moved = true; }
          if (Math.abs(s2) > lim) { q = q.map((x, i) => x - uu2[i] * (s2 - Math.sign(s2) * lim)); moved = true; }
          continue;
        }
      }
      const v = dot(c.a, q) - c.b;
      if (v > 1e-9) { q = q.map((x, i) => x - c.a[i] * v / (c.L * c.L)); moved = true; }
    }
    if (!moved) break;
  }
  return q;
}
// Шаг посетителя в сотовом доме: B.room — комната, B.anim — спуск или подъём по скату.
export function stepHoney(B, input, dt, HH, E) {
  const R = HH.rooms[B.room];
  if (B.anim) {
    const A = B.anim;
    A.t = Math.min(1, A.t + dt / A.dur);
    const k = A.t * A.t * (3 - 2 * A.t);
    B.P = A.from.map((x, i) => x + (A.to[i] - x) * k);
    if (A.t >= 1) { B.room = A.room; B.anim = null; }
    return;
  }
  const sp = (input.run ? 4.2 : 2.2) * dt;
  let move = [0, 0, 0, 0];
  const add4 = (v, kk) => { move = move.map((x, i) => x + v[i] * kk); };
  add4(E[2], (input.fx || 0) * sp); add4(E[0], (input.sx || 0) * sp); add4(E[3], (input.ana || 0) * sp * 0.8);
  const mh = [move[0], move[2], move[3]];
  const n = Math.max(1, Math.ceil(Math.hypot(...mh) / 0.06));
  let p = horiz(B.P);
  for (let i = 0; i < n; i++) {
    const room = HH.rooms[B.room];
    p = walkProject(room, p.map((x, k) => x + mh[k] / n));
    // переход через проём: центр тела миновал плоскость стены на середине роста
    const yMid = room.floorY + HONEY.body / 2;
    for (const d of room.doors) {
      const s = d.n[0] * p[0] + d.n[1] * yMid + d.n[2] * p[1] + d.n[3] * p[2] - d.h;
      if (s <= 0) continue;
      const r = sub(p, horiz(d.D));
      if (Math.abs(dot(horiz(d.u1), r)) > d.dw || Math.abs(dot(horiz(d.u2), r)) > d.dw) continue;
      const S = HH.rooms[d.to];
      if (d.kind === 'same') { B.room = d.to; break; }
      if (d.kind === 'down') { B.P = [p[0], room.floorY + HONEY.eye, p[1], p[2]]; startChute(B, S, d.there, d.to); return; }
    }
  }
  B.P = [p[0], HH.rooms[B.room].floorY + HONEY.eye, p[1], p[2]];
  void R;
}
function startChute(B, S, target, to) {
  const from = B.P.slice(), dest = [target[0], S.floorY + HONEY.eye, target[1], target[2]];
  const dist = norm(sub(dest, from));
  B.anim = { from, to: dest, t: 0, dur: Math.max(0.7, dist / 2.4), room: to };
}
// Подъём (dir = 1) или спуск (dir = −1) по ближайшему скату: возвращает дверь или null.
export function chuteNear(B, HH, dir) {
  const R = HH.rooms[B.room], p = horiz(B.P);
  let best = null;
  for (const d of R.doors) {
    if ((dir > 0 && d.kind !== 'up') || (dir < 0 && d.kind !== 'down')) continue;
    const dd = norm(sub(p, d.here));
    if (dd < 2 && (!best || dd < best.dd)) best = { d, dd };
  }
  return best && best.d;
}
export function doChute(B, HH, dir) {
  const d = chuteNear(B, HH, dir);
  if (!d || B.anim) return null;
  startChute(B, HH.rooms[d.to], d.there, d.to);
  return d;
}
export function roomOfHoney(HH, B) { return HH.rooms[B.room]; }
export { norm };

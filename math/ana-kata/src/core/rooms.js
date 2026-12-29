// Дом первой версии — поверхность тессеракта с ребром 4 м. Восемь пустых комнат: шесть с обычным тяготением,
// две (Подпол и Купол) — в невесомости. Проёмы и люки задаются в координатах ℝ⁴, поэтому с обеих сторон
// общей грани это одно и то же отверстие.
import { polytope } from './polytope.js';
import { buildManifold, toGlobal } from './manifold.js';
import { dot, sub, scale, norm, axpy, matVec } from './vecn.js';

export const ROOM = 4;           // ребро комнаты, м
export const HALF = ROOM / 2;
export const G0 = 9.81;
export const DOOR_HALF_W = 1.6;  // полуширина проёма-арки: у рёбер остаются простенки по 0,4 м
export const DOOR_H = 2.9;       // высота проёма от пола
export const HATCH_C = 1.0;      // люк — круг: центр (1; 1) по двум горизонтальным осям грани
export const HATCH_R = 0.6;      // и радиус 0,6 м

// Имена по направлению нормали ячейки: ось и знак.
const NAMES = {
  'x+': { key: 'E', name: 'Восток', color: '#c8963e' },
  'x-': { key: 'W', name: 'Запад', color: '#4a5aa8' },
  'z+': { key: 'N', name: 'Север', color: '#7f9a84' },
  'z-': { key: 'S', name: 'Юг', color: '#b8613f' },
  'w+': { key: 'A', name: 'Ана', color: '#d9b25a' },
  'w-': { key: 'K', name: 'Ката', color: '#a9b0bf' },
  'y-': { key: 'P', name: 'Подпол', color: '#5a524c' },
  'y+': { key: 'D', name: 'Купол', color: '#bcd8e2' },
};
export const AXES = ['x', 'y', 'z', 'w'];

function cellAxis(c) {
  const i = c.normal.findIndex((x) => Math.abs(x) > 0.5);
  return { axis: i, sign: Math.sign(c.normal[i]) };
}

let HOUSE = null;
// Дом: многообразие тессеракта, имена, цвета, тип каждой грани (проём или люк).
export function tesseractHouse(gravity = [0, -G0, 0, 0]) {
  if (HOUSE && HOUSE.g.join() === gravity.join()) return HOUSE;
  const P = polytope('tesseract');
  const M = buildManifold(P, { size: ROOM, gravity });
  const rooms = M.cells.map((c) => {
    const { axis, sign } = cellAxis(c);
    const meta = NAMES[AXES[axis] + (sign > 0 ? '+' : '-')];
    return { ...meta, axis, sign, weightless: axis === 1 };
  });
  // грани: тип и параметры проёма (в координатах ℝ⁴)
  for (const c of M.cells) {
    const ra = rooms[c.id];
    for (const f of c.faces) {
      const rb = rooms[f.nb];
      const fixed = [ra.axis, rb.axis];
      const free = [0, 1, 2, 3].filter((i) => !fixed.includes(i));
      if (ra.axis !== 1 && rb.axis !== 1) {
        // стена между боковыми комнатами: свободны y и третья горизонтальная ось
        f.kind = 'door';
        f.doorAxis = free.find((i) => i !== 1);
      } else {
        f.kind = 'hatch';
        f.hatchAxes = free; // две горизонтальные оси, обе не y
      }
    }
  }
  HOUSE = { M, rooms, g: gravity.slice(), byKey: Object.fromEntries(rooms.map((r, i) => [r.key, i])) };
  return HOUSE;
}

// Проходима ли грань fi ячейки ci в точке p (локальные координаты на грани).
export function passable(H, ci, fi, p, shrink = 0) {
  const f = H.M.cells[ci].faces[fi];
  const X = toGlobal(H.M, ci, p);
  if (f.kind === 'door') return Math.abs(X[f.doorAxis]) < DOOR_HALF_W - shrink && X[1] < -HALF + DOOR_H - shrink;
  return Math.hypot(X[f.hatchAxes[0]] - HATCH_C, X[f.hatchAxes[1]] - HATCH_C) < HATCH_R - shrink;
}

// Касательное тяготение в ячейке (локальные координаты): g − (g·n)n.
export function localGravity(H, ci, g = H.g) {
  const c = H.M.cells[ci];
  const gt = axpy(g, -dot(g, c.normal), c.normal);
  return matVec(c.B, gt);
}

// Люк в полу/потолке боковой комнаты: круг в локальных координатах (x, z) и грань.
export function hatchOf(H, ci, up) {
  const c = H.M.cells[ci];
  const fi = c.faces.findIndex((f) => f.kind === 'hatch' && Math.sign(dot(f.m, [0, 1, 0])) === (up ? 1 : -1));
  if (fi < 0) return null;
  const f = c.faces[fi];
  const X = scale(c.normal, HALF);
  X[1] = up ? HALF : -HALF;
  X[f.hatchAxes[0]] = HATCH_C; X[f.hatchAxes[1]] = HATCH_C;
  const q = matVec(c.B, sub(X, c.o));
  return { face: fi, cx: q[0], cz: q[2], r: HATCH_R, y: up ? HALF : -HALF };
}
// Середины люков на всех гранях-люках ячейки (локально) — для поручней невесомых комнат.
export function hatchCenters(H, ci) {
  const c = H.M.cells[ci];
  return c.faces.map((f, fi) => {
    if (f.kind !== 'hatch') return null;
    const nb = H.M.cells[f.nb];
    const X = scale(c.normal, HALF);
    for (let k = 0; k < 4; k++) if (Math.abs(nb.normal[k]) > 0.5) X[k] = Math.sign(nb.normal[k]) * HALF;
    X[f.hatchAxes[0]] = HATCH_C; X[f.hatchAxes[1]] = HATCH_C;
    return { face: fi, c: matVec(c.B, sub(X, c.o)), m: f.m };
  }).filter(Boolean);
}

export const roomOfKey = (H, k) => H.byKey[k];
export { norm };

// Дом первой версии — поверхность тессеракта с ребром 4 м. Восемь пустых комнат: шесть с обычным тяготением,
// две (Подпол и Купол) — в невесомости. Проёмы и люки задаются в координатах ℝ⁴, поэтому с обеих сторон
// общей грани это одно и то же отверстие.
import { polytope } from './polytope.js';
import { buildManifold, toGlobal } from './manifold.js';
import { dot, sub, scale, norm, matVec } from './vecn.js';
import { DOWN, G0, localGravity as gLocal, isWeightless as gWeightless } from './gravity.js';
import { disc, arch, passOpenings } from './openings.js';

export const ROOM = 4;           // ребро комнаты, м
export const HALF = ROOM / 2;
export { G0 };
export const DOOR_HALF_W = 1.6;  // полуширина проёма-арки: у рёбер остаются простенки по 0,4 м
export const DOOR_H = 2.9;       // высота проёма от пола
export const HATCH_C = 1.0;      // люк — круг: центр (1; 1) по двум горизонтальным осям грани
export const HATCH_R = 0.6;      // и радиус 0,6 м

// Имена по направлению нормали ячейки: ось и знак.
const NAMES = {
  'x+': { key: 'E', name: 'Восток', to: 'Востоку', color: '#c8963e' },
  'x-': { key: 'W', name: 'Запад', to: 'Западу', color: '#4a5aa8' },
  'z+': { key: 'N', name: 'Север', to: 'Северу', color: '#7f9a84' },
  'z-': { key: 'S', name: 'Юг', to: 'Югу', color: '#b8613f' },
  'w+': { key: 'A', name: 'Ана', to: 'Ане', color: '#d9b25a' },
  'w-': { key: 'K', name: 'Ката', to: 'Кате', color: '#a9b0bf' },
  'y-': { key: 'P', name: 'Подпол', to: 'Подполу', color: '#5a524c' },
  'y+': { key: 'D', name: 'Купол', to: 'Куполу', color: '#bcd8e2' },
};
export const AXES = ['x', 'y', 'z', 'w'];

function cellAxis(c) {
  const i = c.normal.findIndex((x) => Math.abs(x) > 0.5);
  return { axis: i, sign: Math.sign(c.normal[i]) };
}

let HOUSE = null;
// Дом: многообразие тессеракта, имена, цвета, тип каждой грани (проём или люк). Архитектура одна на все случаи:
// реперы комнат построены по «архитектурному верху» (+y), а тяготение H.g меняется отдельно (setGravity).
// node — узловая комната (Подпол, Купол): все шесть её граней — люки; при тяготении вдоль −y она невесома.
export function tesseractHouse() {
  if (HOUSE) return HOUSE;
  const P = polytope('tesseract');
  const M = buildManifold(P, { size: ROOM, gravity: DOWN });
  const rooms = M.cells.map((c) => {
    const { axis, sign } = cellAxis(c);
    const meta = NAMES[AXES[axis] + (sign > 0 ? '+' : '-')];
    return { ...meta, axis, sign, node: axis === 1, floor: -1, ladders: [], floorHatch: null, stand: axis !== 1 };
  });
  // грани: тип и параметры проёма (в координатах ℝ⁴)
  for (const c of M.cells) {
    const ra = rooms[c.id];
    for (const f of c.faces) {
      const rb = rooms[f.nb];
      const fixed = [ra.axis, rb.axis];
      const free = [0, 1, 2, 3].filter((i) => !fixed.includes(i));
      // точка грани в ℝ⁴: координаты по осям двух комнат зафиксированы
      const P0 = [0, 0, 0, 0];
      P0[ra.axis] = ra.sign * HALF; P0[rb.axis] = rb.sign * HALF;
      const E = (i) => [0, 1, 2, 3].map((k) => (k === i ? 1 : 0));
      if (ra.axis !== 1 && rb.axis !== 1) {
        // стена между боковыми комнатами: арка от порога — ребра у пола, по третьей горизонтальной оси
        f.kind = 'door';
        f.doorAxis = free.find((i) => i !== 1);
        const M0 = P0.slice(); M0[1] = -HALF;
        f.openings = [arch(M0, E(f.doorAxis), E(1), DOOR_HALF_W, DOOR_H)];
      } else {
        // пол или потолок боковой комнаты (грань узловой): круглый люк вокруг (1; 1) по двум горизонтальным осям
        f.kind = 'hatch';
        f.hatchAxes = free;
        const C = P0.slice(); C[free[0]] = HATCH_C; C[free[1]] = HATCH_C;
        f.openings = [disc(C, HATCH_R)];
      }
    }
  }
  HOUSE = { M, rooms, g: DOWN.slice(), byKey: Object.fromEntries(rooms.map((r, i) => [r.key, i])) };
  return HOUSE;
}

// Проходима ли грань fi ячейки ci в точке p (локальные координаты на грани).
export function passable(H, ci, fi, p, shrink = 0) {
  return passOpenings(H.M.cells[ci].faces[fi].openings, toGlobal(H.M, ci, p), shrink);
}

// Тяготение дома: задать, прочитать касательную часть в комнате, проверить невесомость.
export function setGravity(H, g) { H.g = g.slice(); return H; }
export const localGravity = (H, ci, g = H.g) => gLocal(H.M, ci, g);
export const isWeightless = (H, ci, g = H.g) => gWeightless(H.M, ci, g);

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

// Дом из восьми гиперкомнат (2×2×2 по осям x, z, w; один этаж по y). Стены — трёхмерные плиты толщиной 0,2 м,
// двери — проёмы в них. Мебели нет: в каждой гиперкомнате стоит одно четырёхмерное тело.
import { hyperbox, glome, duocylinder, spherocylinder, cubinder, cliffordTorus, solidPolytope, tesseractFrame } from './tetmesh.js';
import { rot4FromAngles } from './rot4.js';

export const H4 = { room: 4, height: 3.2, wall: 0.2, doorW: 1.4, doorH: 2.4, eye: 1.6 };
const A = H4.room, T = H4.wall / 2;

// Гиперкомнаты: октант (sx, sz, sw) → имя-рифма и цвет пола.
export const ROOMS4 = [
  { s: [1, 1, 1], name: 'Восток', color: '#c8963e' }, { s: [-1, 1, 1], name: 'Север', color: '#7f9a84' },
  { s: [-1, -1, 1], name: 'Ана', color: '#d9b25a' }, { s: [1, -1, 1], name: 'Купол', color: '#bcd8e2' },
  { s: [1, 1, -1], name: 'Юг', color: '#b8613f' }, { s: [-1, 1, -1], name: 'Запад', color: '#4a5aa8' },
  { s: [-1, -1, -1], name: 'Ката', color: '#a9b0bf' }, { s: [1, -1, -1], name: 'Подпол', color: '#5a524c' },
];
// Тела комнат и формулы их срезов (для паспорта).
export const BODIES4 = [
  { key: 'glome', title: 'Трёхмерная сфера (глом)', formula: 'r(w) = \\sqrt{R^2 - w^2}', note: 'Срез — шар; рождается из точки и тает в точку.' },
  { key: 'duo', title: 'Дуоцилиндр', formula: 'D^2_R \\times D^2_R', note: 'Срез по w — цилиндр с изменяющейся высотой: у края — круг, в середине — полный цилиндр.' },
  { key: 'sph', title: 'Сфероцилиндр', formula: 'B^3_R \\times [-h, h]', note: 'Пока срез внутри отрезка — один и тот же шар; за краем — ничего, без перехода.' },
  { key: 'cub', title: 'Кубоцилиндр', formula: 'D^2_R \\times [-a, a]^2', note: 'Срез — квадратная плита, ширина которой меняется как √(R² − w²).' },
  { key: 'frame', title: 'Каркас тессеракта', formula: '32\\ \\text{ребра}', note: 'Срез — восемь точек-брусков на уровне w, когда гиперплоскость между гранями.' },
  { key: 'clif', title: 'Клиффордов тор', formula: '\\tfrac{R}{\\sqrt2}(\\cos\\theta, \\sin\\theta, \\cos\\varphi, \\sin\\varphi)', note: 'Срез — пара колец или одно, в зависимости от w: тор не лежит ни в какой трёхмерной гиперплоскости.' },
  { key: 'c24', title: '24-ячейник', formula: '24\\ \\text{октаэдра}', note: 'Срез — многогранник; при наклоне гиперплоскости — то кубооктаэдр, то октаэдр.' },
  { key: 'simp', title: 'Симплекс (5-ячейник)', formula: '5\\ \\text{тетраэдров}', note: 'Срез — тетраэдр или треугольная призма: как у тетраэдра в 3D срез — треугольник или четырёхугольник.' },
];

let CACHE = null;
export function house4() {
  if (CACHE) return CACHE;
  const wallColor = [0.62, 0.6, 0.58], walls = [], floors = [], bodies = [];
  const box = (lo, hi, rgb, list = walls) => { const b = hyperbox(lo, hi, null); b.rgb = rgb; list.push(b); return b; };
  const ext = A + T;
  // наружные стены по x, z, w
  for (const ax of [0, 2, 3]) for (const s of [-1, 1]) {
    const lo = [-ext, 0, -ext, -ext], hi = [ext, H4.height, ext, ext];
    lo[ax] = s * A - T; hi[ax] = s * A + T;
    box(lo, hi, wallColor);
  }
  // внутренние стены x = 0, z = 0, w = 0 с проёмами в каждой четверти
  for (const ax of [0, 2, 3]) {
    const others = [0, 2, 3].filter((k) => k !== ax);
    for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) {
      const q0 = [s1 > 0 ? 0 : -A, s1 > 0 ? A : 0], q1 = [s2 > 0 ? 0 : -A, s2 > 0 ? A : 0];
      const c0 = s1 * A / 2, c1 = s2 * A / 2, d = H4.doorW / 2;
      const mk = (y0, y1, a0, a1, b0, b1) => {
        const lo = [0, y0, 0, 0], hi = [0, y1, 0, 0];
        lo[ax] = -T; hi[ax] = T;
        lo[others[0]] = a0; hi[others[0]] = a1; lo[others[1]] = b0; hi[others[1]] = b1;
        if (hi[others[0]] - lo[others[0]] > 1e-9 && hi[others[1]] - lo[others[1]] > 1e-9) box(lo, hi, wallColor);
      };
      mk(H4.doorH, H4.height, q0[0], q0[1], q1[0], q1[1]);
      mk(0, H4.doorH, q0[0], c0 - d, q1[0], q1[1]);
      mk(0, H4.doorH, c0 + d, q0[1], q1[0], q1[1]);
      mk(0, H4.doorH, c0 - d, c0 + d, q1[0], c1 - d);
      mk(0, H4.doorH, c0 - d, c0 + d, c1 + d, q1[1]);
    }
  }
  // полы комнат: плиты цвета комнаты
  const hex = (s) => [parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255];
  ROOMS4.forEach((r) => {
    const [sx, sz, sw] = r.s;
    const lo = [Math.min(0, sx * A), -0.2, Math.min(0, sz * A), Math.min(0, sw * A)], hi = [Math.max(0, sx * A), 0, Math.max(0, sz * A), Math.max(0, sw * A)];
    box(lo, hi, hex(r.color).map((x) => x * 0.8), floors);
  });
  // тела
  const ctr = (r) => [r.s[0] * A / 2, 1.25, r.s[1] * A / 2, r.s[2] * A / 2];
  const mkBody = [
    (c) => glome(c, 0.9, null, [10, 22, 22]),
    (c) => duocylinder(c, 0.75, null, 14),
    (c) => spherocylinder(c, 0.8, 0.6, null, [12, 20]),
    (c) => cubinder(c, 0.8, 0.55, null, 22),
    (c) => tesseractFrame(c, 0.65, 0.04, null),
    (c) => cliffordTorus(c, 1.0, 0.16, null, [20, 20, 6]),
    (c) => solidPolytope('24-cell', c, 0.95, null, rot4FromAngles([0.3, 0.2, 0, 0.1, 0, 0])),
    (c) => solidPolytope('5-cell', c, 1.0, null, rot4FromAngles([0.2, 0, 0.3, 0, 0.4, 0])),
  ];
  const bodyColors = ['#ffd27a', '#ff9a7a', '#e88ad8', '#9f8bff', '#8fe0ff', '#9fffc0', '#fff0a0', '#ffb0c0'];
  ROOMS4.forEach((r, i) => { const b = mkBody[i](ctr(r)); b.rgb = hex(bodyColors[i]); b.room = i; b.info = BODIES4[i]; b.center = ctr(r); bodies.push(b); });
  // ограничивающие шары (для отбора: режем только тела рядом с гиперплоскостью)
  for (const b of [...walls, ...floors, ...bodies]) bound(b);
  // ящики для столкновений (в xzw): стены
  const colliders = walls.map((b) => ({ lo: b.lo, hi: b.hi }));
  CACHE = { walls, floors, bodies, colliders, all: [...walls, ...floors, ...bodies] };
  return CACHE;
}
export function bound(b) {
  const c = [0, 0, 0, 0];
  for (let i = 0; i < b.tets.length; i += 4) for (let k = 0; k < 4; k++) c[k] += b.tets[i + k];
  const n = b.tets.length / 4;
  for (let k = 0; k < 4; k++) c[k] /= n;
  let r = 0;
  for (let i = 0; i < b.tets.length; i += 4) r = Math.max(r, Math.hypot(b.tets[i] - c[0], b.tets[i + 1] - c[1], b.tets[i + 2] - c[2], b.tets[i + 3] - c[3]));
  b.bc = c; b.br = r;
  return b;
}
// Тела рядом с гиперплоскостью (P, ana).
export function nearBodies(list, P, ana, extra = 0) {
  return list.filter((b) => Math.abs((b.bc[0] - P[0]) * ana[0] + (b.bc[1] - P[1]) * ana[1] + (b.bc[2] - P[2]) * ana[2] + (b.bc[3] - P[3]) * ana[3]) <= b.br + extra);
}
// Комната, в которой точка (по знакам x, z, w).
export function room4Of(X) {
  return ROOMS4.findIndex((r) => r.s[0] === (X[0] >= 0 ? 1 : -1) && r.s[1] === (X[2] >= 0 ? 1 : -1) && r.s[2] === (X[3] >= 0 ? 1 : -1));
}

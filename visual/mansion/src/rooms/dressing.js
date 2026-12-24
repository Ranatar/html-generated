// Гардеробная: открытые шкафы, комод-остров, большое зеркало и портновский манекен.
import { chandelier, framed, curtains } from '../build/parts.js';
import { seeded } from '../build/mesher.js';
import { soft, front } from './bedroom.js';
import { slab } from './dining.js';
import landing from './landing.js';
import { recolor } from './cases.js';
const T = Math.PI / 2,
  UP = 3.6,
  IV = 'bedPaint';
const windowsOf = [[-9.9, -8.925, 0], [-5.9, -8.925, 0], [-12.05, -2.6, T], [-12.05, -6.4, T]];
/** Каркас шкафа лицом в +z: стойки, задник, цоколь, карниз. Возвращает края отсеков. */
function frame(M, { w, h, d }, n) {
  const t = 0.04,
    bw = (w - t * (n + 1)) / n;
  M.mat(IV).box(w - 0.04, 0.09, d - 0.05, 0, 0, -0.01, 'lrf');
  M.box(w, 0.03, d - 0.02, 0, 0.09, -0.01);
  M.box(w, h - 0.24, 0.012, 0, 0.12, -d / 2 + 0.006, 'f');
  for (let i = 0; i <= n; i++) M.box(t, h - 0.24, d, -w / 2 + t / 2 + i * (bw + t), 0.12, 0, 'lrf');
  M.box(w, 0.03, d - 0.02, 0, h - 0.15, -0.01, 'bf');
  M.molding(
    [[0, 0], [0.012, 0], [0.012, 0.03], [0.055, 0.08], [0.055, 0.12], [0, 0.12]],
    [[-w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2]],
    h - 0.12, false, 0.8
  );
  M.box(w, 0.002, d, 0, h - 0.002, 0, 't');
  return Array.from({ length: n }, (_, i) => [-w / 2 + t + i * (bw + t), bw]);
}
// Места вещей хранителей (src/story/belongings.js): в шкафу на этих местах зазор, вещь висит или лежит отдельно,
// не запечённая — её можно снять. Координаты местные, шкаф — по item; bay/row/q — для обуви и стопок белья.
const G0 = -1.41,
  G1 = -0.4567,
  G2 = 0.4967;
export const SLOTS = {
  'irena-dress': { item: 'dressing-ward-1', rail: [G0 + 0.2, 2.3] },
  'irena-coat': { item: 'dressing-ward-1', rail: [G0 + 0.6, 2.3] },
  'nina-coat': { item: 'dressing-ward-1', rail: [G1 + 0.22, 2.3] },
  'nina-dress': { item: 'dressing-ward-1', rail: [G1 + 0.62, 2.3] },
  'lin-down': { item: 'dressing-ward-1', rail: [G2 + 0.16, 2.3] },
  'lin-vest': { item: 'dressing-ward-1', rail: [G2 + 0.47, 2.3] },
  'visitor-coat': { item: 'dressing-ward-1', rail: [G2 + 0.79, 2.3] },
  'aureli-frock': { item: 'dressing-ward-2', rail: [G0 + 0.16, 2.3] },
  'aureli-waistcoat': { item: 'dressing-ward-2', rail: [G0 + 0.42, 2.3] },
  'aureli-child': { item: 'dressing-ward-2', rail: [G0 + 0.3, 1.22] },
  'colonel-greatcoat': { item: 'dressing-ward-2', rail: [G0 + 0.78, 2.3], also: 1.22 },
  'hartley-tweed': { item: 'dressing-ward-2', rail: [G2 + 0.16, 2.3] },
  'hartley-mac': { item: 'dressing-ward-2', rail: [G2 + 0.45, 2.3], also: 1.22 },
  'javier-work': { item: 'dressing-ward-2', rail: [G2 + 0.76, 2.3] },
  'javier-wind': { item: 'dressing-ward-2', rail: [G2 + 0.76, 1.22] },
  'irena-shoes': { item: 'dressing-shoes', shoe: [0, 3, 0] },
  'lin-sneakers': { item: 'dressing-shoes', shoe: [2, 2, 1] },
  'hartley-boots': { item: 'dressing-shoes', floor: [-0.62, 0.36] },
  'javier-boot': { item: 'dressing-shoes', floor: [0.55, 0.34] },
  'irena-cardigan': { item: 'dressing-linen', fold: [0, 1, 0] },
  'nina-cardigan': { item: 'dressing-linen', fold: [1, 1, 1] },
};
/** Местная точка места: для штанги — крючок плечиков, для полки и пола — середина основания вещи. */
export function slotLocal(q, it) {
  const bay = (w, n, i) => {
    const t = 0.04,
      bw = (w - t * (n + 1)) / n;
    return [-w / 2 + t + i * (bw + t), bw];
  };
  if (q.rail) return [q.rail[0], q.rail[1], 0];
  if (q.shoe) {
    const [x, bw] = bay(it.w, 3, q.shoe[0]);
    return [x + bw * (0.2 + 0.3 * q.shoe[2]), 0.13 + 0.24 * q.shoe[1], 0.02];
  }
  if (q.fold) {
    const [x, bw] = bay(it.w, 2, q.fold[0]);
    return [x + bw * (q.fold[2] ? 0.73 : 0.27), 0.95 + q.fold[1] * 0.32, 0.02];
  }
  return [q.floor[0], 0, q.floor[1]];
}
const holesOf = (item, y) =>
  Object.values(SLOTS)
    .filter(q => q.item === item && q.rail && (q.rail[1] === y || q.also === y))
    .map(q => [q.rail[0] - 0.08, q.rail[0] + 0.08]);
const skipOf = (item, key) =>
  new Set(
    Object.values(SLOTS)
      .filter(q => q.item === item && q[key])
      .map(q => q[key].join(':'))
  );
/** Штанга с одеждой: плечики поперёк, вещи видны с торца. holes — зазоры под вещи хранителей. */
function hang(M, x0, w, y, len, seed, holes = []) {
  const r = seeded(seed);
  M.mat('gold').tube([[x0, y, 0], [x0 + w / 2, y, 0], [x0 + w, y, 0]], 0.012, 7);
  for (let x = x0 + 0.07; x < x0 + w - 0.05;) {
    const th = 0.04 + r() * 0.03,
      L = len * (0.72 + 0.28 * r()),
      W = 0.4 + 0.05 * r(),
      hole = holes.find(([a, b]) => x + th / 2 > a && x - th / 2 < b);
    if (hole) {
      x = hole[1] + th / 2 + 0.004;
      continue;
    }
    M.mat('gold').tube([[x, y + 0.012, 0], [x, y - 0.03, 0], [x, y - 0.06, 0]], 0.003, 4);
    M.mat('cloth' + 'ABCDE'[Math.floor(r() * 5)]);
    const f = r() * 6;
    M.surface(
      (s, t) => {
        const a = s * 2 * Math.PI,
          top = Math.min(1, (1 - t) / 0.12),
          k = t > 0.88 ? Math.sqrt(Math.max(0, top)) : 1,
          e = 1 + 0.12 * (1 - t);
        return [
          x + ((Math.sin(a) * th) / 2) * (0.6 + 0.4 * k) * (1 + 0.25 * Math.sin(t * 5 + f)),
          y - 0.05 - L * (1 - t),
          ((Math.cos(a) * W) / 2) * k * e + 0.012 * Math.sin(t * 9 + f),
        ];
      },
      10,
      6,
      0.9,
      L
    );
    x += th + 0.012 + r() * 0.02;
  }
}
function fold(M, x, y, z, w, n, seed) {
  const r = seeded(seed);
  for (let i = 0; i < n; i++)
    soft(
      M.mat('cloth' + 'ABCDE'[Math.floor(r() * 5)]),
      w * (0.94 + 0.06 * r()),
      0.045,
      0.3,
      0.018,
      x,
      y + i * 0.046,
      z
    );
}
function shoes(M, x, y, z, m) {
  for (const s of [-1, 1])
    M.at(x + s * 0.052, y, z, 0, () => {
      M.mat(m);
      M.surface(
        (a, t) => {
          const q = a * 2 * Math.PI,
            u = 0.036 * (1 - 0.35 * Math.abs(t - 0.35)),
            h = 0.03 + 0.045 * (t < 0.42 ? 1 : Math.max(0.25, 1 - (t - 0.42) * 1.7));
          return [Math.cos(q) * u * (t > 0.96 ? 0.4 : 1), h / 2 + (Math.sin(q) * h) / 2, -0.125 + t * 0.25];
        },
        7,
        5
      );
    });
}
function hatbox(M, x, y, z, r, h, m) {
  M.mat(m).lathe([[0, 0], [r, 0], [r, h * 0.72]], 20, x, y, z);
  M.mat('bedRose').lathe([[r + 0.006, h * 0.72], [r + 0.006, h], [0, h]], 20, x, y, z);
}
export default {
  zone: 'dressing',
  eye: 1.45,
  text: 'Открытые шкафы по двум стенам, посередине комод-остров с перчатками и духами. Большое зеркало стоит между западными окнами.',
  items: [
    {
      id: 'dressing-ward-1',
      title: 'Платья',
      type: 'gowns',
      x: -10.5,
      z: -0.42,
      ry: Math.PI,
      w: 2.9,
      d: 0.62,
      h: 2.75,
      seed: 21,
    },
    {
      id: 'dressing-ward-2',
      title: 'Костюмы',
      type: 'suits',
      x: -7.55,
      z: -0.42,
      ry: Math.PI,
      w: 2.9,
      d: 0.62,
      h: 2.75,
      seed: 22,
    },
    {
      id: 'dressing-shoes',
      title: 'Обувь и шляпы',
      type: 'shoewall',
      x: -3.92,
      z: -2.25,
      ry: -T,
      w: 2.6,
      d: 0.42,
      h: 2.75,
    },
    {
      id: 'dressing-linen',
      title: 'Полки с бельём',
      type: 'linenwall',
      x: -3.92,
      z: -4.68,
      ry: -T,
      w: 2.0,
      d: 0.42,
      h: 2.75,
    },
    { id: 'dressing-rug', type: 'rug', x: -7.9, z: -4.3, w: 4.6, d: 3.1, h: 0.012, solid: false },
    { id: 'dressing-island', title: 'Комод-остров', type: 'island', x: -7.7, z: -4.3, w: 1.9, d: 0.95, h: 0.92 },
    {
      id: 'dressing-mirror',
      title: 'Большое зеркало',
      type: 'mirror',
      x: -11.93,
      z: -4.5,
      ry: T,
      w: 1.3,
      d: 0.2,
      h: 2.3,
    },
    { id: 'dressing-pouf', title: 'Пуф', type: 'pouf', x: -10.4, z: -4.5, w: 0.8, d: 0.8, h: 0.46, round: true },
    {
      id: 'dressing-form',
      title: 'Портновский манекен',
      type: 'form',
      x: -10.95,
      z: -7.65,
      ry: 0.9,
      w: 0.5,
      d: 0.5,
      h: 1.6,
      round: true,
    },
    { id: 'dressing-settee', title: 'Канапе', type: 'settee', x: -7.9, z: -8.2, w: 1.7, d: 0.7, h: 0.73 },
    { id: 'dressing-art', title: 'Марина', type: 'art', x: -7.9, z: -8.89, y: 1.25, w: 1.3, d: 0.07, h: 0.95 },
    {
      id: 'dressing-chandelier',
      title: 'Люстра',
      type: 'chandelier',
      x: -7.7,
      z: -4.3,
      y: 2.05,
      w: 1,
      d: 1,
      h: 1.25,
      solid: false,
    },
    { id: 'dressing-curtains', type: 'curtains', x: 0, z: 0, w: 8, d: 9, h: 2.98, solid: false },
  ],
  build: {
    gowns(M, it) {
      const b = frame(M, it, 3);
      b.forEach(([x, w], i) => {
        hang(M, x, w, 2.3, 1.62, it.seed + i * 7, holesOf(it.id, 2.3));
        M.mat(IV).box(w, 0.02, 0.56, x + w / 2, 2.38, -0.01, 'tbf');
        shoes(M, x + w * 0.3, 0.12, 0.08, 'clothB');
        shoes(M, x + w * 0.7, 0.12, 0.08, 'clothE');
      });
    },
    suits(M, it) {
      const b = frame(M, it, 3);
      b.forEach(([x, w], i) => {
        if (i === 1) {
          for (let k = 0; k < 4; k++)
            front(M, IV, x + w / 2, 0.14 + k * 0.22, it.d / 2 - 0.03, w - 0.02, 0.2, [-0.2, 0.2]);
          M.mat(IV).box(w, 0.025, 0.56, x + w / 2, 1.03, -0.01, 'tbf');
          for (const [y, n] of [[1.06, 4], [1.5, 5], [1.94, 3]]) {
            M.mat(IV).box(w, 0.022, 0.52, x + w / 2, y - 0.022, -0.02, 'tbf');
            fold(M, x + w * 0.27, y, 0.05, 0.34, n, (y * 100) | 0);
            fold(M, x + w * 0.73, y, 0.05, 0.34, n - 1, (y * 77) | 0);
          }
        } else {
          hang(M, x, w, 2.3, 0.92, it.seed + i * 5, holesOf(it.id, 2.3));
          hang(M, x, w, 1.22, 0.92, it.seed + i * 9 + 1, holesOf(it.id, 1.22));
        }
        M.mat(IV).box(w, 0.02, 0.56, x + w / 2, 2.38, -0.01, 'tbf');
      });
    },
    shoewall(M, it) {
      const b = frame(M, it, 3),
        c = ['clothA', 'clothB', 'leather', 'ebony', 'clothC', 'clothE'],
        skip = skipOf(it.id, 'shoe');
      b.forEach(([x, w], i) => {
        for (let k = 0; k < 7; k++) {
          const y = 0.13 + k * 0.24;
          if (k) M.mat(IV).box(w, 0.02, 0.38, x + w / 2, y - 0.02, 0, 'tbf');
          for (let q = 0; q < 3; q++)
            if (!skip.has(`${i}:${k}:${q}`)) shoes(M, x + w * (0.2 + 0.3 * q), y, 0.02, c[(i * 2 + k + q * 3) % 6]);
        }
        M.mat(IV).box(w, 0.02, 0.38, x + w / 2, 1.81, 0, 'tbf');
        hatbox(M, x + w * 0.3, 1.83, 0, 0.16, 0.2, i % 2 ? 'bedSmoke' : 'clothE');
        hatbox(M, x + w * 0.3, 2.03, 0, 0.13, 0.16, 'bedQuilt');
        hatbox(M, x + w * 0.76, 1.83, 0.02, 0.13, 0.26, i % 2 ? 'clothC' : 'bedSmoke');
      });
    },
    linenwall(M, it) {
      const b = frame(M, it, 2),
        skip = skipOf(it.id, 'fold');
      b.forEach(([x, w], i) => {
        for (let k = 0; k < 3; k++) front(M, IV, x + w / 2, 0.14 + k * 0.26, it.d / 2 - 0.03, w - 0.02, 0.24, [0]);
        for (let k = 0; k < 5; k++) {
          const y = 0.95 + k * 0.32;
          M.mat(IV).box(w, 0.022, 0.38, x + w / 2, y - 0.022, 0, 'tbf');
          if ((i + k) % 4 === 3) hatbox(M, x + w / 2, y, 0, 0.14, 0.22, 'bedSmoke');
          else {
            if (!skip.has(`${i}:${k}:0`)) fold(M, x + w * 0.27, y, 0.02, 0.34, 2 + ((i * 3 + k) % 4), i * 10 + k);
            if (!skip.has(`${i}:${k}:1`)) fold(M, x + w * 0.73, y, 0.02, 0.34, 2 + ((i + k * 3) % 4), i * 13 + k + 5);
          }
        }
      });
    },
    rug(M, it) {
      const k = M.mat('rugBedroom').batch(),
        a = k.uv.length;
      M.box(it.w, 0.012, it.d, 0, 0, 0, 'lrtkf');
      for (let i = a; i < k.uv.length; i += 2) {
        k.uv[i] /= it.w;
        k.uv[i + 1] /= it.d;
      }
    },
    island(M, it) {
      const { w, d } = it;
      M.mat(IV).box(w - 0.08, 0.09, d - 0.08, 0, 0, 0, 'lrkf');
      M.box(w - 0.02, 0.79, d - 0.02, 0, 0.09, 0, 'lrkf');
      M.mat('marble');
      slab(M, w + 0.04, d + 0.04, 0.92, 0.04);
      for (const s of [0, Math.PI])
        M.at(0, 0, 0, s, () => {
          for (const x of [-0.62, 0, 0.62])
            for (let k = 0; k < 3; k++) front(M, IV, x, 0.12 + k * 0.25, d / 2 - 0.01, 0.6, 0.23, [-0.13, 0.13]);
        });
      M.at(-0.5, 0.92, 0.05, 0.1, () => {
        M.mat('gold').box(0.44, 0.012, 0.28);
        for (const [x, z, m, h] of [
          [-0.14, 0, 'crystal', 0.12],
          [-0.05, 0.06, 'porcelain', 0.09],
          [0.04, -0.04, 'crystal', 0.15],
          [0.14, 0.03, 'cobalt', 0.1],
        ]) {
          M.mat(m).lathe([[0, 0], [0.03, 0], [0.033, h * 0.6], [0.012, h * 0.72], [0.012, h * 0.8]], 12, x, 0.012, z);
          M.mat('gold').ball(0.014, 9, x, 0.012 + h * 0.86, z);
        }
      });
      M.at(0.35, 0.92, 0, -0.2, () => {
        for (const s of [-1, 1]) soft(M.mat('leather'), 0.09, 0.02, 0.25, 0.008, s * 0.055, 0, 0);
        hatbox(M, 0.35, 0, -0.05, 0.12, 0.13, 'bedSmoke');
      });
    },
    mirror(M) {
      M.mat('woodDark').box(1.3, 0.08, 0.2);
      M.at(0, 1.2, 0.0, 0, () => framed(M, 1.1, 2.02, 'mirror', 'gold', 0.1));
      M.mat('woodDark').box(1.3, 2.2, 0.02, 0, 0.08, -0.012, 'lrtk');
    },
    pouf(M) {
      M.mat('bedRose').lathe(
        [[0, 0.05], [0.37, 0.05], [0.4, 0.09], [0.4, 0.36], [0.36, 0.43], [0.2, 0.46], [0, 0.45]],
        28
      );
      M.mat('gold').lathe([[0.36, 0], [0.38, 0.05]], 28);
      M.ball(0.018, 9, 0, 0.455, 0);
    },
    form(M) {
      M.mat('woodDark');
      for (let i = 0; i < 3; i++)
        M.at(0, 0, 0, i * 2.094, () =>
          M.tube([[0, 0.2, 0.02], [0, 0.1, 0.12], [0, 0.015, 0.24]], 0.014, 7)
        );
      M.cyl(0.016, 0.016, 0.75, 9, 0, 0.18, 0);
      M.mat('clothC');
      M.surface(
        (s, t) => {
          const a = s * 2 * Math.PI,
            w = [0.15, 0.175, 0.13, 0.115, 0.15, 0.17, 0.165, 0.075, 0.052],
            u = t * 8,
            i = Math.max(0, Math.min(7, Math.floor(u))),
            f = u - i,
            k = f * f * (3 - 2 * f),
            r = w[i] * (1 - k) + w[i + 1] * k;
          return [Math.cos(a) * r, 0.82 + t * 0.68, Math.sin(a) * -r * (0.68 + 0.1 * Math.sin(t * 9))];
        },
        26,
        20
      );
      M.mat('woodDark').lathe([[0.055, 1.5], [0.05, 1.515], [0.015, 1.54], [0.02, 1.57], [0, 1.6]], 14);
      M.mat('bedRose').tube(
        Array.from({ length: 13 }, (_, i) => {
          const a = -0.4 + (i / 12) * 3.9;
          return [Math.cos(a) * 0.17, 1.33 - 0.004 * i, Math.sin(a) * 0.125];
        }),
        0.012,
        6
      );
    },
    settee(M, it) {
      recolor(M, { velvetBlue: 'bedRose' }, () => landing.build.settee(M, it));
    },
    art(M, it) {
      M.at(0, it.h / 2, -0.03, 0, () => framed(M, it.w - 0.18, it.h - 0.18, 'artSea'));
    },
    chandelier(M) {
      M.at(0, 1.25, 0, 0, () => chandelier(M, 0.45, 6, 0.6));
    },
    curtains(M) {
      for (const [x, z, ry] of windowsOf) M.at(x, 0, z, ry, () => curtains(M, 1.3, 2.94, 0.19, 'bedSilk'));
    },
  },
  lamps: [{ id: 'dressing-chandelier', pos: [-7.7, UP + 2.72, -4.3], color: [1, 0.78, 0.52], power: 6.5, r: 0.38 }],
  views: [
    { id: 'dressing', title: 'Гардеробная', at: [-4.75, -6.3], look: [-9.4, UP + 1.1, -2.6], sees: 'dressing-island' },
    {
      id: 'dressing-mirror',
      title: 'Перед зеркалом',
      at: [-9.55, -5.35],
      look: [-12, UP + 1.25, -4.4],
      sees: 'dressing-mirror',
    },
  ],
  loci: [
    { id: 'dressing-1', title: 'Комод с духами', at: [-7.7, UP + 1.45, -4.3], view: 'dressing' },
    { id: 'dressing-2', title: 'Шкаф с костюмами', at: [-7.6, UP + 1.75, -0.95], view: 'dressing' },
    { id: 'dressing-3', title: 'Портновский манекен', at: [-10.9, UP + 1.95, -7.5], view: 'dressing' },
    { id: 'dressing-4', title: 'Большое зеркало', at: [-11.6, UP + 1.45, -4.5], view: 'dressing-mirror' },
  ],
};

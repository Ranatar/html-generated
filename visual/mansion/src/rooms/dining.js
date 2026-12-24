// Столовая: стол на 8 мест на оси люстры и горки с посудой. Стулья и сервировка рождаются из одного списка мест.
import { part } from '../build/parts-moving.js';
import { seeded } from '../build/mesher.js';
import { chandelier, framed, curtains, panelFrame } from '../build/parts.js';
import { crown } from './living.js';
const T = Math.PI / 2,
  CX = 7.875,
  CZ = 4.5,
  TW = 3.0,
  TD = 1.2,
  TOP = 0.76;
const windowsOf = [[5.9, 8.925, Math.PI], [9.9, 8.925, Math.PI], [12.05, 1.9, -T], [12.05, 7.1, -T]];

// Места: точка на кромке стола и поворот «лицом к столу» (местная ось +z смотрит на стол).
const SEATS = [
  ...[-0.94, 0, 0.94].flatMap(x => [[x, -TD / 2, 0], [x, TD / 2, Math.PI]]),
  [-TW / 2, 0, T],
  [TW / 2, 0, -T],
];
const CHAIR = { w: 0.5, d: 0.56, h: 1.0, tuck: 0.15 };
const chairs = SEATS.map(([x, z, ry], i) => {
  const k = CHAIR.d / 2 - CHAIR.tuck;
  return {
    id: 'dining-chair-' + (i + 1),
    title: 'Стул',
    type: 'chair',
    x: CX + x - Math.sin(ry) * k,
    z: CZ + z - Math.cos(ry) * k,
    ry,
    w: CHAIR.w,
    d: CHAIR.d,
    h: CHAIR.h,
  };
});

/** Контур прямоугольника со скруглёнными углами; обход такой, что вынос профиля смотрит наружу. */
export function roundRect(w, d, r, seg = 4, step = 0.3) {
  const out = [],
    c = [[1, 1, T], [1, -1, 0], [-1, -1, -T], [-1, 1, -2 * T]];
  for (let k = 0; k < 4; k++) {
    const [sx, sz, a0] = c[k];
    for (let i = 0; i <= seg; i++) {
      const a = a0 - (T * i) / seg;
      out.push([sx * (w / 2 - r) + Math.cos(a) * r, sz * (d / 2 - r) + Math.sin(a) * r]);
    }
    const p = out[out.length - 1],
      L = k % 2 ? w - 2 * r : d - 2 * r,
      n = Math.ceil(L / step),
      e = [[0, -1], [-1, 0], [0, 1], [1, 0]][k];
    for (let i = 1; i < n; i++) out.push([p[0] + (e[0] * L * i) / n, p[1] + (e[1] * L * i) / n]);
  }
  return out;
}
export const circle = (r, n) =>
  Array.from({ length: n }, (_, i) => {
    const a = (-i / n) * 2 * Math.PI;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
/** Плоская крышка по выпуклому контуру вокруг начала: кольцами — для ровного запечённого света; UV в метрах. */
export function lid(M, path, y, rings = 3, up = 1) {
  const b = M.batch(),
    n = path.length,
    at = (k, i) => M.v(b, [path[i][0] * k, y, path[i][1] * k], [0, up, 0], path[i][0] * k, path[i][1] * k),
    c = M.v(b, [0, y, 0], [0, up, 0], 0, 0),
    rows = [];
  for (let j = 1; j <= rings; j++) rows.push(path.map((_, i) => at(j / rings, i)));
  const t = (p, q, r) => (up > 0 ? b.idx.push(p, q, r) : b.idx.push(p, r, q));
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    t(c, rows[0][i], rows[0][k]);
    for (let j = 1; j < rings; j++) {
      t(rows[j - 1][i], rows[j][i], rows[j][k]);
      t(rows[j - 1][i], rows[j][k], rows[j - 1][k]);
    }
  }
}
/** Столешница: крышка, фаска, кромка и исподняя сторона. */
export function tabletop(M, path, y0, y1, rings = 3) {
  const t = y1 - y0,
    inner = path.map(([x, z]) => {
      const l = Math.hypot(x, z);
      return [x * (1 - 0.008 / l), z * (1 - 0.008 / l)];
    });
  lid(M, inner, y1, rings);
  M.molding([[-0.012, 0], [0, t * 0.5], [-0.008, t]], path, y0, true, 1);
  lid(
    M,
    path.map(([x, z]) => {
      const l = Math.hypot(x, z);
      return [x * (1 - 0.012 / l), z * (1 - 0.012 / l)];
    }),
    y0,
    1,
    -1
  );
}
/** Доска вдоль стены: верх, исподняя сторона и профилированная кромка с трёх сторон; начало — низ, середина. */
export function slab(M, w, d, y1, t = 0.035, x = 0, z = 0) {
  const X = w / 2 - 0.006,
    zb = z - d / 2,
    zf = z + d / 2 - 0.006;
  M.box(2 * X, t, d - 0.006, x, y1 - t, z - 0.003, 'tb', 0.32);
  M.molding(
    [[0, 0], [0.006, 0.006], [0.006, t - 0.006], [0, t]],
    [[x - X, zb], [x - X, zf], [x + X, zf], [x + X, zb]],
    y1 - t, false, 0.7
  );
}
/** Полотно w × h с картиной ровно на весь лист. */
export function sheet(M, mat, w, h, z = 0) {
  M.mat(mat);
  const B = M.batch(),
    k = B.uv.length;
  M.grid([-w / 2, 0, z], [1, 0, 0], [0, 1, 0], M.cuts(0, w), M.cuts(0, h));
  for (let i = k; i < B.uv.length; i += 2) {
    B.uv[i] /= w;
    B.uv[i + 1] /= h;
  }
}
/** Тарелка: полая, с бортом. */
export function plate(M, r, x = 0, y = 0, z = 0, seg = 18, mat = 'porcelain') {
  M.mat(mat).lathe([[r * 0.55, 0], [r, 0.022], [r * 0.7, 0.01], [0, 0.007]], seg, x, y, z);
}
/** Стопка тарелок: зубчатый край одной фигурой вращения. */
export function stack(M, r, n, x, y, z, seg = 14, mat = 'porcelain') {
  const p = [[r * 0.6, 0]];
  for (let i = 0; i < n; i++) p.push([r, 0.018 + i * 0.012], [r * 0.96, 0.021 + i * 0.012]);
  p.push([r * 0.7, 0.01 + (n - 1) * 0.012], [0, 0.007 + (n - 1) * 0.012]);
  M.mat(mat).lathe(p, seg, x, y, z);
}
/** Тарелка на ребре: прислонена к задней стенке. */
function plateUp(M, r, x, y, z, rim = 'porcelain') {
  M.at(x, y + r * 0.99, z, 0, () =>
    M.tilt(0, T - 0.2, () => {
      M.mat('porcelain').lathe([[r * 0.8, 0.013], [0, 0.008]], 13);
      M.mat(rim).lathe([[r, 0.022], [r * 0.8, 0.013]], 13);
    })
  );
}
export function goblet(M, x, y, z, h = 0.2, r = 0.036, seg = 10) {
  M.mat('wineglass').lathe(
    [[r * 0.9, 0.001], [0.004, 0.01], [0.004, h * 0.45], [r * 0.8, h * 0.57], [r, h * 0.74], [r * 0.86, h]],
    seg, x, y, z
  );
}
function lampVase(M, x, y, z, mat) {
  M.at(x, y, z, 0, () => {
    M.mat('gold').cyl(0.075, 0.07, 0.02, 16);
    M.mat(mat).lathe(
      [[0.05, 0.02], [0.085, 0.1], [0.09, 0.16], [0.076, 0.215], [0.05, 0.255], [0.024, 0.29], [0, 0.31]],
      13
    );
    M.mat('gold').cyl(0.007, 0.007, 0.14, 6, 0, 0.31, 0);
    M.mat('shade').lathe([[0.18, 0.4], [0.115, 0.63]], 18);
    M.mat('bulb').ball(0.028, 8, 0, 0.48, 0);
  });
}

/** Панель до пояса на участке [a, b] стены; под окном — низкая. */
function dado(M, a, b, h = 0.9) {
  const w = b - a,
    c = (a + b) / 2;
  if (w < 0.12) return;
  M.mat('trim').box(w, h - 0.02, 0.012, c, 0, 0.006, 'lrtf', 0.45);
  if (h > 0.8) {
    M.box(w, 0.045, 0.045, c, h - 0.02, 0.0225, 'lrbtf', 0.5);
    M.box(w, 0.03, 0.028, c, h - 0.05, 0.014, 'bf', 0.5);
  }
  const n = Math.max(1, Math.round(w / 0.98)),
    q = w / n;
  if (q > 0.3)
    for (let i = 0; i < n; i++)
      panelFrame(M, a + i * q + 0.08, 0.24, a + (i + 1) * q - 0.08, h - 0.11, 0.012, 0.035, 0.014);
}
const flat = 'lrtkf';

export default {
  zone: 'dining',
  text: 'Стол накрыт на восемь мест под люстрой, за ним между окнами — открытая горка с посудой. Северную стену занимает панорама с озером и храмом, рядом дверь на кухню.',
  items: [
    { id: 'dining-rug', title: 'Ковёр', type: 'rug', x: CX, z: CZ, w: 5.2, d: 3.7, h: 0.012, solid: false },
    { id: 'dining-table', title: 'Обеденный стол', type: 'table', x: CX, z: CZ, w: TW, d: TD, h: 1.2, solid: false },
    { id: 'dining-table-core', x: CX, z: CZ, w: TW - 0.34, d: TD - 0.34, h: TOP }, // стулья задвинуты под край, поэтому тело стола меньше столешницы
    ...chairs,
    { id: 'dining-china', title: 'Горка с посудой', type: 'china', x: 11.77, z: CZ, ry: -T, w: 2.5, d: 0.46, h: 2.62 },
    { id: 'dining-sideboard', title: 'Буфет', type: 'sideboard', x: 9.0, z: 0.42, w: 2.3, d: 0.5, h: 0.92 },
    {
      id: 'dining-scenic',
      title: 'Панорама с озером',
      type: 'scenic',
      x: 9.0,
      z: 0.1,
      y: 0.93,
      w: 5.6,
      d: 0.05,
      h: 2.11,
      solid: false,
    },
    { id: 'dining-clock', title: 'Напольные часы', type: 'clock', x: 3.93, z: 1.95, ry: T, w: 0.56, d: 0.34, h: 2.35 },
    {
      id: 'dining-cart',
      title: 'Столик с графинами',
      type: 'cart',
      x: 7.9,
      z: 8.58,
      ry: Math.PI,
      w: 0.95,
      d: 0.46,
      h: 0.82,
    },
    {
      id: 'dining-still-life',
      title: 'Натюрморт',
      type: 'art',
      x: 7.9,
      z: 8.89,
      y: 1.28,
      ry: Math.PI,
      w: 1.3,
      d: 0.07,
      h: 1.02,
      solid: false,
    },
    { id: 'dining-tea', title: 'Чайный столик', type: 'tea', x: 10.42, z: 7.42, w: 0.8, d: 0.8, h: 0.72, round: true },
    {
      id: 'dining-bergere-w',
      title: 'Кресло у окна',
      type: 'bergere',
      x: 9.38,
      z: 7.62,
      ry: 1.75,
      w: 0.7,
      d: 0.7,
      h: 0.84,
    },
    {
      id: 'dining-bergere-e',
      title: 'Кресло у окна',
      type: 'bergere',
      x: 11.02,
      z: 6.52,
      ry: -0.6,
      w: 0.7,
      d: 0.7,
      h: 0.84,
    },
    {
      id: 'dining-lemon',
      title: 'Лимон в кадке',
      type: 'lemontree',
      x: 4.35,
      z: 8.25,
      w: 0.8,
      d: 0.8,
      h: 2.05,
      round: true,
    },
    {
      id: 'dining-chandelier',
      title: 'Люстра',
      type: 'chandelier',
      x: CX,
      z: CZ,
      y: 1.95,
      w: 1.3,
      d: 1.3,
      h: 1.35,
      solid: false,
    },
    { id: 'dining-curtains', type: 'curtains', x: 0, z: 0, w: 8, d: 9, h: 2.98, solid: false },
    { id: 'dining-panels', type: 'panels', x: 0, z: 0, w: 8, d: 9, h: 0.92, solid: false },
  ],
  build: {
    rug(M, it) {
      const k = M.mat('rugDining').batch(),
        a = k.uv.length;
      M.box(it.w, 0.012, it.d, 0, 0, 0, flat);
      for (let i = a; i < k.uv.length; i += 2) {
        k.uv[i] /= it.w;
        k.uv[i + 1] /= it.d;
      }
    },
    // Две точёные опоры вместо ножек по углам: коленям и стульям ничто не мешает.
    table(M) {
      M.mat('mahogany');
      tabletop(M, roundRect(TW, TD, 0.22, 5), TOP - 0.038, TOP, 4);
      M.box(TW - 0.36, 0.07, TD - 0.42, 0, TOP - 0.108, 0, 'lrbkf');
      for (const s of [-1, 1])
        M.at(s * 0.86, 0, 0, 0, () => {
          M.mat('mahogany').lathe(
            [
              [0.03, 0.16], [0.09, 0.19], [0.1, 0.24], [0.06, 0.29], [0.055, 0.32], [0.1, 0.43], [0.05, 0.54],
              [0.12, 0.655],
            ],
            14
          );
          for (let i = 0; i < 4; i++)
            M.at(0, 0, 0, T / 2 + i * T, () => {
              M.mat('mahogany').tube(
                [[0, 0.25, 0.05], [0, 0.26, 0.16], [0, 0.17, 0.3], [0, 0.06, 0.4], [0, 0.045, 0.43]],
                [0.036, 0.036, 0.03, 0.024, 0.02],
                7
              );
              M.mat('gold').lathe([[0.022, 0], [0.027, 0.03], [0.024, 0.06], [0, 0.066]], 8, 0, 0.004, 0.43);
            });
        });
      M.at(0, TOP, 0, 0, () => {
        M.mat('linen').box(2.02, 0.003, 0.34, 0, 0, 0, flat);
        for (const [x, z, ry] of SEATS) M.at(x, 0, z, ry, () => setting(M));
        // середина: низкая ваза с цветами и два подсвечника
        M.mat('porcelain').lathe(
          [
            [0, 0.003], [0.07, 0.003], [0.075, 0.015], [0.03, 0.035], [0.03, 0.05], [0.11, 0.08], [0.15, 0.13],
            [0.144, 0.13], [0.1, 0.09], [0, 0.085],
          ],
          22
        );
        crown(M, 'herb', [0, 0.16, 0], [0.17, 0.09, 0.15], 24, 0.13, 12);
        const r = seeded(21);
        for (let i = 0; i < 11; i++) {
          const a = i * 2.4,
            q = 0.04 * Math.sqrt(i) * 1.05,
            k = 0.03 + r() * 0.012;
          M.mat(['petalB', 'petalB', 'petalA'][i % 3]).ball(
            k,
            6,
            Math.cos(a) * q,
            0.245 - q * 0.6 + r() * 0.02,
            Math.sin(a) * q,
            0.8
          );
        }
        for (const s of [-1, 1])
          M.at(s * 0.55, 0.003, 0, 0, () => {
            M.mat('silver').lathe(
              [
                [0, 0], [0.06, 0], [0.062, 0.012], [0.03, 0.03], [0.012, 0.05], [0.02, 0.09], [0.01, 0.13],
                [0.026, 0.25], [0, 0.25],
              ],
              11
            );
            M.tube(
              [
                [-0.13, 0.25, 0], [-0.1, 0.19, 0], [-0.03, 0.2, 0], [0, 0.215, 0], [0.03, 0.2, 0], [0.1, 0.19, 0],
                [0.13, 0.25, 0],
              ],
              0.006,
              6
            );
            for (const [x, y] of [[-0.13, 0.25], [0, 0.25], [0.13, 0.25]]) {
              M.mat('silver').lathe([[0, 0], [0.024, 0.008], [0.014, 0.012], [0.014, 0.028]], 8, x, y, 0);
              M.mat('paper').cyl(0.0095, 0.009, 0.15, 6, x, y + 0.026, 0);
              M.mat('bulb').lathe([[0, 0], [0.007, 0.01], [0, 0.034]], 6, x, y + 0.178, 0);
            }
          });
      });
    },
    // Стул с овальной спинкой (Людовик XVI); сиденье обращено к +z.
    chair(M) {
      M.mat('mahogany');
      for (const x of [-0.195, 0.195]) {
        M.lathe([[0.011, 0], [0.024, 0.33], [0.032, 0.35], [0.03, 0.4]], 7, x, 0, 0.235);
        M.tube(
          [[x * 0.9, 0, -0.26], [x * 0.9, 0.2, -0.22], [x * 0.9, 0.42, -0.2], [x * 0.7, 0.56, -0.215]],
          [0.013, 0.019, 0.021, 0.014],
          6
        );
      }
      M.box(0.46, 0.055, 0.46, 0, 0.385, 0.015, 'lrbkf');
      M.mat('chairRust').rbox(0.47, 0.075, 0.47, 0.03, 0, 0.432, 0.018, 0.02, 1);
      M.at(0, 0.76, -0.235, 0, () =>
        M.tilt(0, -0.15, () => {
          const e = (r, a) => [Math.cos(a) * 0.205 * r, Math.sin(a) * 0.225 * r];
          M.mat('mahogany').tube(
            Array.from({ length: 20 }, (_, i) => [...e(1, (i / 20) * 2 * Math.PI), 0]),
            0.017,
            6,
            true
          );
          for (const s of [1, -1])
            M.mat('chairRust').surface(
              (a, t) => {
                const r = 1 - 0.995 * t,
                  p = e(r * 0.97, s * a * 2 * Math.PI);
                return [p[0], p[1], s * (0.006 + 0.026 * Math.sqrt(1 - 0.92 * r * r))];
              },
              16,
              3,
              1.2,
              0.2
            );
        })
      );
    },
    // Горка: внизу шкаф с филёнками, вверху настоящие полки с посудой.
    china(M, it) {
      const w = it.w,
        d = it.d,
        h = it.h,
        zb = -d / 2,
        ud = 0.33,
        t = 0.04,
        n = 3,
        bw = (w - 0.08 - t * (n + 1)) / n,
        r = seeded(63);
      M.mat('trim').box(w - 0.06, 0.09, d - 0.05, 0, 0, -0.01, 'lrkf');
      M.box(w - 0.04, 0.78, d - 0.03, 0, 0.09, -0.01, 'lrkf');
      for (let i = 0; i < 4; i++) {
        const q = (w - 0.08) / 4,
          x0 = -w / 2 + 0.04 + i * q;
        M.mat('trim').box(q - 0.012, 0.7, 0.018, x0 + q / 2, 0.13, d / 2 - 0.016, 'lrtbf');
        panelFrame(M, x0 + 0.065, 0.19, x0 + q - 0.065, 0.77, d / 2 - 0.007, 0.03, 0.01);
        M.mat('gold').ball(0.013, 6, x0 + (i % 2 ? 0.035 : q - 0.035), 0.5, d / 2 + 0.008);
      }
      M.mat('mahogany');
      slab(M, w, d, 0.905);
      const y0 = 0.905,
        y1 = h - 0.13,
        zc = zb + ud / 2;
      M.mat('chinaBack').box(w - 0.1, y1 - y0, 0.01, 0, y0, zb + 0.008, 'f');
      M.mat('trim');
      for (let i = 0; i <= n; i++)
        M.box(
          t,
          y1 - y0,
          i % n ? ud - 0.02 : ud,
          -w / 2 + 0.04 + t / 2 + i * (bw + t),
          y0,
          zc - (i % n ? 0.01 : 0),
          'lrkf'
        );
      const shelves = [y0, 1.33, 1.73, 2.1];
      for (const y of shelves.slice(1)) M.box(w - 0.12, 0.026, ud - 0.03, 0, y, zc - 0.012, 'btf');
      M.box(w - 0.08, 0.09, 0.02, 0, y1 - 0.09, zb + ud - 0.01, 'bf');
      M.box(w - 0.08, 0.02, ud, 0, y1, zc, 'b');
      M.molding(
        [[0, 0], [0.012, 0], [0.012, 0.03], [0.045, 0.07], [0.045, 0.09], [0.065, 0.11], [0.065, 0.13], [0, 0.13]],
        [[-w / 2 + 0.04, zb], [-w / 2 + 0.04, zb + ud], [w / 2 - 0.04, zb + ud], [w / 2 - 0.04, zb]],
        h - 0.13, false, 0.6
      );
      M.box(w - 0.08, 0.002, ud, 0, h - 0.002, zc, 't');
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 4; k++) {
          const c = -w / 2 + 0.04 + t + bw / 2 + i * (bw + t),
            y = shelves[k] + (k ? 0.026 : 0),
            zp = zb + 0.05,
            zf = zb + ud - 0.1;
          if (k === 0 && i === 1) {
            tureen(M, c, y, zc, 1.15);
            continue;
          }
          if (k === 0) {
            for (const s of [-1, 1]) stack(M, 0.12, 4, c + s * 0.18, y, zc, 12);
            jug(M, c, y, zc + 0.02, 0.27, 'cobalt');
            continue;
          }
          if (k === 3) {
            if (i === 1) {
              for (const x of [-0.24, 0, 0.24]) plateUp(M, 0.13, c + x, y, zp, 'cobalt');
            } else {
              M.mat('porcelain').lathe(
                [[0, 0], [0.05, 0], [0.1, 0.05], [0.13, 0.12], [0.125, 0.12], [0, 0.04]],
                16, c - 0.14, y, zc
              );
              jug(M, c + 0.16, y, zc, 0.22, 'porcelain');
            }
            continue;
          }
          const m = 3;
          for (let j = 0; j < m; j++)
            plateUp(M, 0.128, c + (j - 1) * 0.235, y, zp, (i + k) % 2 ? 'cobalt' : 'porcelain');
          if ((i + k) % 2)
            for (let j = 0; j < 3; j++) {
              const x = c + (j - 1) * 0.235;
              M.mat('porcelain').lathe([[0.024, 0], [0.042, 0.03], [0.045, 0.058], [0, 0.035]], 8, x, y, zf);
            }
          else for (let j = 0; j < 4; j++) goblet(M, c + (j - 1.5) * 0.17 + (r() - 0.5) * 0.02, y, zf, 0.17, 0.032, 7);
        }
    },
    sideboard(M, it) {
      const w = it.w,
        d = it.d;
      M.mat('mahogany');
      slab(M, w, d, it.h);
      M.box(w - 0.08, 0.36, d - 0.06, 0, it.h - 0.395, 0, 'lrbkf');
      for (const x of [-w / 2 + 0.08, -0.42, 0.42, w / 2 - 0.08])
        for (const z of [-d / 2 + 0.07, d / 2 - 0.07])
          M.lathe([[0.013, 0], [0.03, 0.48], [0.034, 0.5], [0.034, 0.53]], 7, x, 0, z);
      const fz = d / 2 - 0.03;
      for (const [x, q, a, b] of [
        [-0.75, 0.6, 0.55, 0.86], [0, 0.78, 0.72, 0.86], [0, 0.78, 0.55, 0.7], [0.75, 0.6, 0.55, 0.86],
      ]) {
        M.mat('mahogany').box(q, b - a, 0.012, x, a, fz + 0.006, 'lrtbf');
        M.mat('gold');
        panelFrame(M, x - q / 2 + 0.03, a + 0.025, x + q / 2 - 0.03, b - 0.025, fz + 0.012, 0.008, 0.004);
        if (q > 0.7)
          for (const s of [-0.22, 0.22])
            M.tube(
              [
                [x + s - 0.035, (a + b) / 2, fz + 0.014],
                [x + s - 0.028, (a + b) / 2 - 0.014, fz + 0.03],
                [x + s + 0.028, (a + b) / 2 - 0.014, fz + 0.03],
                [x + s + 0.035, (a + b) / 2, fz + 0.014],
              ],
              0.004,
              5
            );
        else M.ball(0.012, 6, x + (x < 0 ? 0.24 : -0.24), (a + b) / 2, fz + 0.022);
      }
      for (const s of [-1, 1]) lampVase(M, s * 0.88, it.h, -0.02, 'porcelain');
      M.at(0, it.h, 0, 0, () => {
        M.mat('silver').lathe([[0, 0], [0.24, 0], [0.25, 0.012], [0.21, 0.006], [0, 0.006]], 24);
        M.at(-0.07, 0.008, -0.02, 0, () => decanter(M, 0.26));
        M.at(0.08, 0.008, -0.06, 0, () => decanter(M, 0.22));
        for (let i = 0; i < 2; i++) goblet(M, 0.0 + i * 0.08, 0.008, 0.09, 0.13, 0.03, 8);
      });
      stack(M, 0.125, 5, 0.46, it.h, 0.02, 18);
      M.mat('linen').box(0.2, 0.05, 0.26, -0.48, it.h, 0.02, flat);
    },
    // Обойная панорама в тонкой раме: занимает всю стену между дверью и углом.
    scenic(M, it) {
      const w = it.w - 0.12,
        h = it.h - 0.12;
      M.at(0, 0.06, 0, 0, () => sheet(M, 'scenic', w, h, 0.006));
      M.mat('trim');
      panelFrame(M, -it.w / 2, 0, it.w / 2, it.h, 0.001, 0.07, 0.024);
      M.mat('gold');
      panelFrame(M, -it.w / 2 + 0.062, 0.062, it.w / 2 - 0.062, it.h - 0.062, 0.002, 0.02, 0.012);
    },
    clock(M, it) {
      const w = it.w,
        d = it.d;
      M.mat('mahogany').box(w - 0.02, 0.1, d - 0.02, 0, 0, 0, 'lrkf');
      M.box(w - 0.06, 0.4, d - 0.05, 0, 0.1, 0, 'lrtkf');
      panelFrame(M, -0.19, 0.16, 0.19, 0.44, d / 2 - 0.025, 0.03, 0.01);
      M.box(0.38, 1.04, d - 0.1, 0, 0.5, -0.02, 'lrkf');
      const fz = d / 2 - 0.07;
      panelFrame(M, -0.15, 0.6, 0.15, 1.46, fz, 0.035, 0.014);
      M.mat('ebony').box(0.23, 0.8, 0.002, 0, 0.63, fz + 0.001, 'f', 1);
      M.mat('gold').box(0.008, 0.5, 0.004, 0, 0.86, fz + 0.005, 'lrf', 1);
      M.at(0, 0.84, fz + 0.006, 0, () =>
        M.tilt(0, T, () =>
          M.lathe([[0.062, 0], [0.05, 0.007], [0, 0.009]], 18)
        )
      );
      for (const s of [-1, 1]) M.cyl(0.018, 0.018, 0.15, 8, s * 0.066, 1.1, fz + 0.019);
      M.mat('mahogany').molding(
        [[0, 0], [0.05, 0.04], [0.05, 0.06], [0, 0.06]],
        [[-0.19, -d / 2], [-0.19, fz], [0.19, fz], [0.19, -d / 2]],
        1.52
      );
      M.box(w - 0.07, 0.52, d - 0.04, 0, 1.58, 0, 'lrbkf');
      const hz = d / 2 - 0.02,
        cy = 1.84;
      M.at(0, cy, hz, 0, () => {
        M.tilt(0, T, () => {
          M.mat('gold').lathe([[0.205, 0], [0.205, 0.014], [0.185, 0.018], [0.18, 0.006]], 32);
          M.mat('paper').lathe([[0.182, 0.006], [0, 0.006]], 32);
        });
        M.mat('ebony');
        for (let i = 0; i < 12; i++)
          M.tilt(2, (i * Math.PI) / 6, () =>
            M.box(i % 3 ? 0.007 : 0.014, i % 3 ? 0.026 : 0.034, 0.002, 0, 0.13, 0.0075, 'f', 1)
          );
        const hand = (id, f) =>
          part(M, { id, zone: 'dining', kind: 'hand', pivot: [it.x, cy, it.z], axis: [1, 0, 0] }, f);
        hand('clock-hour', () => M.box(0.011, 0.1, 0.003, 0, -0.015, 0.0095, 'f', 1));
        hand('clock-minute', () => M.box(0.007, 0.15, 0.003, 0, -0.02, 0.0115, 'f', 1));
        M.mat('gold').at(0, 0, 0.012, 0, () => M.tilt(0, T, () => M.cyl(0.01, 0.008, 0.004, 10)));
      });
      M.mat('mahogany').molding(
        [[0, 0], [0.015, 0], [0.045, 0.05], [0.045, 0.075], [0, 0.075]],
        [[-w / 2 + 0.035, -d / 2], [-w / 2 + 0.035, hz], [w / 2 - 0.035, hz], [w / 2 - 0.035, -d / 2]],
        2.1
      );
      M.box(w - 0.07, 0.002, d - 0.04, 0, 2.173, 0, 't');
      const arc = i => [-0.2 + (0.4 * i) / 10, 2.175 + 0.11 * Math.sin((Math.PI * i) / 10)];
      for (let i = 0; i < 10; i++) {
        const a = arc(i),
          b = arc(i + 1),
          z0 = -d / 2 + 0.03,
          z1 = hz - 0.02;
        M.quad([a[0], 2.174, z1], [b[0], 2.174, z1], [b[0], b[1], z1], [a[0], a[1], z1], 1);
        M.quad([a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0], [a[0], a[1], z0], 1);
      }
      M.mat('gold').ball(0.028, 10, 0, 2.312, 0.06);
    },
    cart(M, it) {
      const w = it.w,
        d = it.d;
      M.mat('gold');
      for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) {
        for (const z of [-d / 2 + 0.03, d / 2 - 0.03]) {
          M.cyl(0.011, 0.011, 0.72, 7, x, 0.08, z, false);
          M.at(x, 0.04, z, 0, () =>
            M.tilt(2, T, () =>
              M.lathe([[0, -0.012], [0.04, -0.012], [0.04, 0.012], [0, 0.012]], 10)
            )
          );
        }
        M.tube([[x, 0.8, -d / 2 + 0.03], [x, 0.8, d / 2 - 0.03]], 0.011, 7);
      }
      for (const y of [0.24, 0.68]) {
        M.mat('mahogany').box(w - 0.07, 0.018, d - 0.07, 0, y, 0);
        M.mat('gold');
        for (const z of [-d / 2 + 0.03, d / 2 - 0.03])
          M.tube([[-w / 2 + 0.03, y + 0.055, z], [0, y + 0.055, z], [w / 2 - 0.03, y + 0.055, z]], 0.006, 6);
      }
      M.at(-0.26, 0.698, -0.04, 0, () => decanter(M, 0.27));
      M.at(-0.1, 0.698, -0.08, 0, () => decanter(M, 0.23));
      M.at(0.27, 0.698, -0.04, 0, () => {
        M.mat('silver').lathe(
          [[0, 0], [0.07, 0], [0.075, 0.01], [0.106, 0.19], [0.094, 0.18], [0.066, 0.02], [0, 0.02]],
          16
        );
        M.at(0.02, 0.05, 0, 0.4, () => M.tilt(2, -0.3, () => bottle(M, 0.3)));
      });
      for (let i = 0; i < 3; i++) goblet(M, -0.03 + i * 0.08, 0.698, 0.1, 0.15, 0.032, 8);
      for (let i = 0; i < 3; i++)
        M.at(-0.3 + i * 0.13, 0.258, -0.03 + 0.03 * (i % 2), 0, () => bottle(M, 0.29 + 0.015 * (i % 3)));
    },
    art(M, it) {
      M.at(0, it.h / 2, -0.03, 0, () => framed(M, it.w - 0.18, it.h - 0.18, 'stillLife'));
    },
    tea(M, it) {
      M.mat('mahogany');
      tabletop(M, circle(0.4, 32), it.h - 0.03, it.h, 2);
      M.lathe([[0.03, 0.14], [0.05, 0.18], [0.03, 0.26], [0.045, 0.38], [0.024, 0.5], [0.05, 0.64], [0.13, 0.69]], 14);
      for (let i = 0; i < 3; i++)
        M.at(0, 0, 0, i * 2.094, () =>
          M.tube(
            [[0, 0.2, 0.02], [0, 0.18, 0.12], [0, 0.06, 0.24], [0, 0.016, 0.31]],
            [0.024, 0.022, 0.017, 0.016],
            7
          )
        );
      M.at(0, it.h, 0, 0, () => {
        M.at(0.03, 0, -0.08, -0.6, () => {
          M.mat('porcelain').lathe(
            [
              [0, 0], [0.045, 0], [0.05, 0.01], [0.085, 0.05], [0.085, 0.085], [0.045, 0.125], [0.012, 0.145],
              [0.014, 0.16], [0, 0.165],
            ],
            14
          );
          M.tube(
            [[0.075, 0.05, 0], [0.12, 0.075, 0], [0.145, 0.125, 0]],
            [0.016, 0.011, 0.008],
            7
          );
          M.tube([[-0.07, 0.1, 0], [-0.125, 0.105, 0], [-0.13, 0.06, 0], [-0.08, 0.035, 0]], 0.006, 6);
        });
        for (const [x, z] of [[-0.24, 0.05], [0.16, 0.2]]) {
          plate(M, 0.07, x, 0, z, 16);
          M.mat('porcelain').lathe(
            [[0.02, 0.008], [0.026, 0.016], [0.042, 0.04], [0.045, 0.066], [0.041, 0.066], [0.036, 0.04], [0, 0.022]],
            14, x, 0, z
          );
        }
      });
    },
    bergere(M) {
      M.mat('mahogany');
      for (const x of [-0.27, 0.27])
        for (const z of [-0.25, 0.27])
          M.lathe([[0.013, 0], [0.024, 0.14], [0.03, 0.2]], 8, x, 0, z);
      M.mat('linen').rbox(0.64, 0.12, 0.62, 0.04, 0, 0.18, 0.01, 0, 1);
      M.rbox(0.5, 0.15, 0.54, 0.055, 0, 0.29, 0.06, 0.03, 2);
      // спинка-корытце: дуга в плане, верх спускается к подлокотникам
      const wall = (r, s) =>
        M.surface(
          (a, t) => {
            const q = Math.PI * (s > 0 ? 1 - a : a) * 1.24 - Math.PI * 0.12,
              k = Math.max(0, Math.sin(q)) ** 1.4,
              top = 0.6 + 0.23 * k;
            return [Math.cos(q) * (r + 0.02 * t), 0.24 + (top - 0.24) * t, -Math.sin(q) * (r + 0.02 * t) * 0.98 + 0.03];
          },
          20,
          3,
          1.6,
          0.5
        );
      wall(0.335, -1);
      wall(0.255, 1);
      M.tube(
        Array.from({ length: 19 }, (_, i) => {
          const q = ((Math.PI * i) / 18) * 1.24 - Math.PI * 0.12,
            k = Math.max(0, Math.sin(q)) ** 1.4;
          return [Math.cos(q) * 0.315, 0.605 + 0.23 * k, -Math.sin(q) * 0.31 + 0.03];
        }),
        0.042,
        6
      );
      for (const s of [0, 1]) {
        const q = s ? Math.PI * 1.12 : -Math.PI * 0.12;
        M.rbox(0.095, 0.42, 0.07, 0.03, Math.cos(q) * 0.303, 0.2, -Math.sin(q) * 0.3 + 0.035, 0, 1);
      }
    },
    lemontree(M) {
      M.mat('terracotta').lathe(
        [
          [0, 0], [0.2, 0], [0.215, 0.03], [0.27, 0.4], [0.31, 0.42], [0.31, 0.49], [0.27, 0.49], [0.26, 0.45],
          [0, 0.44],
        ],
        24
      );
      M.mat('soil').lathe([[0.265, 0.45], [0, 0.46]], 16);
      M.mat('bark').tube(
        [[0, 0.44, 0], [-0.02, 0.8, 0.02], [0.02, 1.12, 0], [0, 1.4, 0]],
        [0.028, 0.024, 0.02, 0.012],
        7
      );
      for (let i = 0; i < 4; i++)
        M.at(0, 1.05 + 0.05 * i, 0, i * 1.7, () =>
          M.tube(
            [[0, 0, 0], [0, 0.14, 0.12], [0, 0.32, 0.24]],
            [0.012, 0.009, 0.005],
            5
          )
        );
      crown(M, 'herb', [0, 1.55, 0], [0.42, 0.42, 0.42], 125, 0.22, 31);
      const r = seeded(9);
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4,
          y = -0.75 + (1.4 * (i + 0.5)) / 11,
          s = Math.sqrt(1 - y * y);
        M.mat('lemon').ball(
          0.034,
          6,
          Math.cos(a) * s * 0.41,
          1.55 + y * 0.4 - r() * 0.03,
          Math.sin(a) * s * 0.41,
          1.25
        );
      }
    },
    chandelier(M, it) {
      M.at(0, it.h, 0, 0, () => chandelier(M, 0.6, 8, 0.78));
    },
    curtains(M) {
      for (const [x, z, ry] of windowsOf) M.at(x, 0, z, ry, () => curtains(M, 1.3, 2.94, 0.19));
    },
    panels(M) {
      const c = 0.65 + 0.17,
        side = (x, z, ry, from, to, wins) =>
          M.at(x, 0, z, ry, () => {
            let a = from;
            for (const w of wins) {
              dado(M, a, w - c);
              dado(M, w - c, w + c, 0.537);
              a = w + c;
            }
            dado(M, a, to);
          });
      side(0, 8.925, Math.PI, -12.038, -3.712, [-9.9, -5.9]);
      side(12.05, 0, -T, 0.112, 8.913, [1.9, 7.1]);
      side(0, 0.1, 0, 5.85, 12.038, []);
      side(0, 0.1, 0, 3.712, 4.55, []);
      side(3.7, 0, T, -4.45, -0.112, []);
      side(3.7, 0, T, -8.913, -6.35, []);
    },
  },
  lamps: [
    { id: 'dining-chandelier', pos: [CX, 2.62, CZ], color: [1, 0.76, 0.48], power: 6.5, r: 0.45 },
    { id: 'dining-lamp-w', pos: [8.12, 1.4, 0.4], color: [1, 0.7, 0.4], power: 1.1, r: 0.06 },
    { id: 'dining-lamp-e', pos: [9.88, 1.4, 0.4], color: [1, 0.7, 0.4], power: 1.1, r: 0.06 },
  ],
  views: [
    { id: 'dining', title: 'Столовая', at: [4.45, 6.35], look: [9.6, 1.1, 3.2], sees: 'dining-china' },
    { id: 'dining-table', title: 'У накрытого стола', at: [6.1, 6.6], look: [8.9, 0.9, 3.0], sees: 'dining-sideboard' },
    {
      id: 'dining-window',
      title: 'От окна к двери на кухню',
      at: [10.9, 5.75],
      look: [4.9, 1.1, 1.9],
      sees: 'dining-clock',
    },
  ],
  loci: [
    { id: 'dining-1', title: 'Часы у двери', at: [4.12, 1.84, 1.95], view: 'dining-window' },
    { id: 'dining-2', title: 'Буфет под панорамой', at: [9.0, 1.4, 0.5], view: 'dining' },
    { id: 'dining-3', title: 'Букет на столе', at: [CX, 1.18, CZ], view: 'dining' },
    { id: 'dining-4', title: 'Горка с посудой', at: [11.45, 1.62, CZ], view: 'dining' },
    { id: 'dining-5', title: 'Чайный столик у окна', at: [10.42, 1.08, 7.42], view: 'dining' },
  ],
};

// Прибор одного места: начало — кромка стола, +z — к середине, левая рука — +x.
function setting(M) {
  M.mat('porcelain').lathe([[0.08, 0], [0.142, 0.021], [0.1, 0.01]], 24, 0, 0, 0.18);
  M.lathe([[0.097, 0.0275], [0.07, 0.019], [0, 0.017]], 18, 0, 0, 0.18);
  M.mat('blueRim').lathe([[0.068, 0.012], [0.105, 0.03], [0.097, 0.0275]], 18, 0, 0, 0.18);
  M.mat('napkin').at(0, 0.024, 0.18, 0.08, () => {
    M.box(0.085, 0.007, 0.16, 0, 0, 0, flat, 1);
    M.box(0.085, 0.007, 0.1, 0.004, 0.007, -0.025, flat, 1);
  });
  M.mat('silver');
  const b = (w, l, x, z) => M.box(w, 0.004, l, x, 0.001, z, 'lrt', 1);
  b(0.009, 0.12, 0.178, 0.13);
  b(0.022, 0.03, 0.178, 0.205);
  for (const q of [-0.0085, 0, 0.0085]) b(0.004, 0.035, 0.178 + q, 0.237); // вилка
  b(0.012, 0.09, -0.175, 0.115);
  b(0.018, 0.13, -0.175, 0.225); // нож
  b(0.008, 0.13, -0.207, 0.135);
  M.lathe([[0.017, 0.003], [0, 0.006]], 6, -0.207, 0, 0.215); // ложка
  goblet(M, -0.15, 0, 0.36, 0.21, 0.04);
  goblet(M, -0.235, 0, 0.325, 0.15, 0.034, 8);
}
export function jug(M, x, y, z, h, mat) {
  M.at(x, y, z, 0.7, () => {
    M.mat(mat).lathe(
      [
        [h * 0.22, 0], [h * 0.36, h * 0.25], [h * 0.34, h * 0.48], [h * 0.18, h * 0.76], [h * 0.23, h],
        [h * 0.14, h * 0.78],
      ],
      14
    );
    M.tube(
      [[h * 0.2, h * 0.92, 0], [h * 0.42, h * 0.9, 0], [h * 0.48, h * 0.62, 0], [h * 0.34, h * 0.4, 0]],
      h * 0.032, 5
    );
  });
}
function tureen(M, x, y, z, k) {
  M.at(
    x,
    y,
    z,
    0,
    () => {
      M.mat('porcelain').lathe([[0, 0], [0.07, 0], [0.04, 0.035], [0.12, 0.08], [0.14, 0.13], [0.145, 0.135]], 18);
      M.mat('cobalt').lathe([[0.146, 0.135], [0.146, 0.148]], 18);
      M.mat('porcelain').lathe(
        [[0.143, 0.148], [0.12, 0.18], [0.05, 0.21], [0.016, 0.215], [0.022, 0.235], [0, 0.25]],
        18
      );
      for (const s of [-1, 1])
        M.tube(
          [
            [s * 0.135, 0.125, 0], [s * 0.165, 0.134, 0], [s * 0.186, 0.113, 0], [s * 0.168, 0.09, 0],
            [s * 0.125, 0.082, 0],
          ],
          0.007,
          5
        );
    },
    k
  );
}
function decanter(M, h) {
  M.mat('liquor').lathe([[0, 0.004], [h * 0.2, 0.004], [h * 0.25, h * 0.12], [h * 0.22, h * 0.32], [0, h * 0.32]], 11);
  M.mat('wineglass').lathe(
    [[h * 0.22, 0], [h * 0.27, h * 0.12], [h * 0.23, h * 0.4], [h * 0.07, h * 0.62], [h * 0.09, h * 0.82]],
    11
  );
  M.mat('crystal').ball(h * 0.09, 6, 0, h * 0.91, 0);
}
export function bottle(M, h) {
  M.mat('bottle').lathe([[0.036, 0], [0.037, h * 0.6], [0.014, h * 0.75], [0.014, h]], 9);
  M.mat('paper').lathe([[0.0376, h * 0.2], [0.0376, h * 0.46]], 9);
}

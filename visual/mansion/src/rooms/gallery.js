// Садовая галерея: комната-проход между фойе и террасой. Котто, трельяж, плетёные кресла у окон; середина и все двери свободны.
import { framed } from '../build/parts.js';
import { seeded } from '../build/mesher.js';
import { pot, shell, coarse } from './garden.js';
import { wickerSeat } from './terrace.js';
const PI = Math.PI;

export default {
  zone: 'gallery',
  text: 'Переход из дома в сад: глазурованные вставки в полу, пальмы у окон и мраморная голова на консоли. Отсюда же двери в библиотеку и кухню.',
  items: [
    { id: 'gallery-console', title: 'Консоль', type: 'console', x: 0, z: -4.84, ry: PI, w: 1.5, d: 0.42, h: 0.84 },
    {
      id: 'gallery-head',
      title: 'Мраморная голова',
      type: 'head',
      x: 0,
      z: -4.86,
      y: 0.84,
      ry: PI,
      w: 0.3,
      d: 0.26,
      h: 0.56,
    },
    {
      id: 'gallery-mirror',
      title: 'Зеркало',
      type: 'mirror',
      x: 0,
      z: -4.64,
      y: 1.28,
      ry: PI,
      w: 1.26,
      d: 0.08,
      h: 1.5,
      solid: false,
    },
    ...[-1, 1].map(s => ({
      id: 'gallery-vase-' + (s < 0 ? 'w' : 'e'),
      title: 'Напольная ваза',
      type: 'vase',
      x: s * 1.13,
      z: -4.84,
      w: 0.36,
      d: 0.36,
      h: 1.5,
      round: true,
      seed: 950 + s * 7,
    })),
    ...[-1, 1].map(s => ({
      id: 'gallery-chair-' + (s < 0 ? 'w' : 'e'),
      title: 'Плетёное кресло',
      type: 'chair',
      x: s * 2.42,
      z: -7.97,
      ry: -s * 0.5,
      w: 0.74,
      d: 0.72,
      h: 0.86,
    })),
    ...[-1, 1].map(s => ({
      id: 'gallery-palm-' + (s < 0 ? 'w' : 'e'),
      title: 'Кентия',
      type: 'palm',
      x: s * 3.17,
      z: -8.6,
      w: 0.44,
      d: 0.44,
      h: 2.3,
      round: true,
      seed: 960 + s * 7,
    })),
    {
      id: 'gallery-stand',
      title: 'Столик с орхидеей',
      type: 'stand',
      x: 1.6,
      z: -8.62,
      w: 0.36,
      d: 0.36,
      h: 1.05,
      round: true,
    },
    {
      id: 'gallery-lantern',
      title: 'Фонарь галереи',
      type: 'lantern',
      x: 0,
      z: -6.75,
      y: 2.05,
      w: 0.6,
      d: 0.6,
      h: 1.25,
      solid: false,
    },
    { id: 'gallery-trellis', type: 'trellis', x: 0, z: 0, w: 7, d: 4.3, h: 2.9, solid: false },
    { id: 'gallery-medallion', type: 'medallion', x: 0, z: -6.75, w: 1.9, d: 1.9, h: 0.006, solid: false },
  ],
  build: {
    console(M) {
      coarse(M, () => {
        M.mat('marble').rbox(1.5, 0.035, 0.42, 0.012, 0, 0.805, 0);
        M.mat('ironWhite').box(1.38, 0.07, 0.34, 0, 0.735, 0);
        for (const x of [-0.6, 0.6])
          for (const s of [-1, 1])
            M.tube(
              [[x, 0.735, s * 0.13], [x * 1.04, 0.5, s * 0.17], [x * 0.94, 0.2, s * 0.07], [x, 0.0, s * 0.14]],
              [0.022, 0.018, 0.015, 0.02],
              8
            );
        M.tube([[-0.58, 0.24, 0], [0, 0.18, 0], [0.58, 0.24, 0]], 0.012, 6);
        for (const x of [-0.58, 0.58])
          M.tube([[x, 0.24, -0.09], [x, 0.24, 0], [x, 0.24, 0.09]], 0.012, 6);
        M.mat('book2').box(0.27, 0.035, 0.2, -0.46, 0.84, 0);
        M.mat('book5').at(-0.45, 0.875, 0, 0.3, () => M.box(0.22, 0.03, 0.16));
        M.mat('porcelain').lathe(
          [[0, 0], [0.05, 0], [0.11, 0.03], [0.13, 0.055], [0.125, 0.055], [0, 0.018]],
          20, 0.47, 0.84, 0
        );
        M.mat('orange');
        for (let i = 0; i < 3; i++)
          M.ball(0.034, 8, 0.47 + Math.cos(i * 2.1) * 0.042, 0.895, Math.sin(i * 2.1) * 0.042);
      });
    },
    // Обобщённая голова: яйцо с гребнем носа на тонкой шее.
    head(M) {
      M.mat('marbleBand').box(0.2, 0.1, 0.18);
      M.mat('marble');
      M.surface(
        (s, t) => {
          const a = -s * 2 * PI,
            y = t,
            q = 0.045 + 0.012 * Math.cos(2 * PI * (y - 0.1));
          return [Math.sin(-a) * q, 0.1 + 0.13 * y, Math.cos(a) * q - 0.012 * y];
        },
        18,
        5,
        0.3,
        0.13
      );
      M.at(0, 0.36, 0.0, 0, () =>
        M.tilt(0, 0.1, () =>
          M.surface(
            (s, t) => {
              const a = s * 2 * PI,
                v = -PI / 2 + Math.min(1, Math.max(0, t)) * PI,
                c = Math.max(0.0001, Math.cos(v)),
                y = Math.sin(v),
                w = 0.105 * (1 - 0.16 * Math.max(0, -y)),
                nose =
                  0.026 *
                  Math.exp(-((Math.atan2(Math.sin(a), Math.cos(a)) / 0.2) ** 2)) *
                  Math.exp(-(((y + 0.12) / 0.36) ** 2));
              return [Math.sin(a) * c * w * 0.86, y * 0.165, Math.cos(a) * c * (w * 1.02) + nose];
            },
            32,
            17,
            0.6,
            0.5
          )
        )
      );
    },
    mirror(M, it) {
      M.at(0, it.h / 2, -0.03, 0, () => framed(M, it.w - 0.18, it.h - 0.18, 'mirror', 'trim'));
    },
    vase(M, it) {
      M.mat('cobalt').lathe(
        [
          [0, 0], [0.1, 0], [0.105, 0.025], [0.09, 0.05], [0.15, 0.22], [0.172, 0.38], [0.15, 0.54], [0.075, 0.66],
          [0.065, 0.72], [0.09, 0.76], [0.08, 0.76], [0.055, 0.7],
        ],
        20
      );
      const r = seeded(it.seed);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + r(),
          q = 0.1 + 0.16 * r(),
          h = 1.12 + 0.3 * r(),
          e = [Math.cos(a) * q, h, Math.sin(a) * q * 0.7 + 0.03];
        M.mat('bark').tube([[0, 0.7, 0], [e[0] * 0.4, 0.95, e[2] * 0.4], e], 0.004, 4);
        shell(M, 'leafOlive', [e[0] * 0.85, h - 0.1, e[2] * 0.85], [0.08, 0.2, 0.08], 9, 0.13, it.seed + 20 + i, -0.9);
      }
    },
    chair(M, it) {
      wickerSeat(M, it.w, 'canvas', [it.x < 0 ? 'canvasStripe' : 'canvasCoral'], it.d);
    },
    // Пальма в горшке (кентия): вайи — черешок дугой; листочки — узкие ленты со сгибом по средней жилке,
    // свисающие к концу и заострённые, гуще к середине вайи; три оттенка зелени.
    palm(M, it) {
      const y = pot(M, 0.22, 0.4),
        r = seeded(it.seed),
        s = it.x < 0 ? 1 : -1; // вайи гнутся от стен
      const mats = ['frond', 'frondB', 'frondC'];
      for (let i = 0; i < 13; i++) {
        const a = r() * 6.283,
          ex = Math.cos(a) * 0.3 + s * 0.24,
          ez = Math.sin(a) * 0.34 + 0.16,
          m = Math.max(1, 0.3 / Math.hypot(ex, ez)),
          dx = ex * m,
          dz = ez * m,
          H = 1.3 + 0.7 * r(),
          P = t => [
            dx * t * t * 1.25,
            y + ((H - y + 0.25) * Math.sin(t * 1.9)) / Math.sin(1.9) - 0.25 * t ** 3,
            dz * t * t * 1.25,
          ];
        M.mat('frondStem').tube(
          [0, 0.25, 0.45, 0.6, 0.72, 0.82, 0.91, 1].map(P),
          [0.009, 0.007, 0.006, 0.005, 0.004, 0.0035, 0.003, 0.002],
          4
        );
        const l = Math.hypot(dx, dz),
          px = -dz / l,
          pz = dx / l,
          mat = mats[i % 3];
        M.mat(mat);
        const n = 22;
        for (let k = 0; k < n; k++) {
          const t = 0.36 + (0.63 * k) / (n - 1),
            p = P(t),
            q = P(Math.min(1, t + 0.02)),
            tg = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
            tl = Math.hypot(...tg) || 1,
            L = 0.3 * Math.sin(PI * (0.14 + (0.78 * k) / (n - 1))) * (0.85 + 0.3 * r()),
            W = 0.017 + 0.008 * Math.sin((PI * k) / (n - 1));
          for (const e of [-1, 1]) {
            // лента листочка: 5 отрезков, ширина — веретено, сгиб по жилке вниз (V), конец свисает
            const droop = 0.15 + 0.12 * r(),
              fwd = 0.35 + 0.15 * r(),
              pt = u => {
                const out = [px * e, 0, pz * e],
                  along = [tg[0] / tl, tg[1] / tl, tg[2] / tl];
                return [
                  p[0] + (out[0] * (1 - fwd) + along[0] * fwd) * L * u,
                  p[1] - L * (droop * u * u + 0.08 * u),
                  p[2] + (out[2] * (1 - fwd) + along[2] * fwd) * L * u,
                ];
              },
              side = [(-dz / l) * 0 + tg[0] / tl, 0, tg[2] / tl];
            void side;
            for (let j = 0; j < 5; j++) {
              const u0 = j / 5,
                u1 = (j + 1) / 5,
                a0 = pt(u0),
                a1 = pt(u1),
                w0 = W * Math.sin(PI * Math.min(1, 0.15 + u0 * 0.95)) * (j === 0 ? 0.5 : 1),
                w1 = W * Math.sin(PI * Math.min(1, 0.15 + u1 * 0.95)) * (j === 4 ? 0.02 : 1),
                // поперёк листочка — вдоль черешка; края чуть ниже жилки
                c0 = [tg[0] / tl, tg[1] / tl, tg[2] / tl],
                L0 = [a0[0] + c0[0] * w0, a0[1] - w0 * 0.45, a0[2] + c0[2] * w0],
                R0 = [a0[0] - c0[0] * w0, a0[1] - w0 * 0.45, a0[2] - c0[2] * w0],
                L1 = [a1[0] + c0[0] * w1, a1[1] - w1 * 0.45, a1[2] + c0[2] * w1],
                R1 = [a1[0] - c0[0] * w1, a1[1] - w1 * 0.45, a1[2] - c0[2] * w1];
              if (j === 4) {
                // кончик — один треугольник на сторону, без вырожденных
                if (e > 0) {
                  M.tri(a0, L0, a1);
                  M.tri(a0, a1, R0);
                } else {
                  M.tri(a0, a1, L0);
                  M.tri(a0, R0, a1);
                }
              } else if (e > 0) {
                M.tri(a0, L0, L1);
                M.tri(a0, L1, a1);
                M.tri(a0, a1, R1);
                M.tri(a0, R1, R0);
              } else {
                M.tri(a0, L1, L0);
                M.tri(a0, a1, L1);
                M.tri(a0, R1, a1);
                M.tri(a0, R0, R1);
              }
            }
          }
        }
      }
    },
    stand(M) {
      M.mat('ironWhite').cyl(0.17, 0.17, 0.02, 22, 0, 0.58, 0);
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094;
        M.tube(
          [
            [Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16],
            [Math.cos(a) * 0.05, 0.3, Math.sin(a) * 0.05],
            [Math.cos(a) * 0.13, 0.58, Math.sin(a) * 0.13],
          ],
          0.009,
          6
        );
      }
      M.mat('porcelain').lathe([[0, 0.6], [0.05, 0.6], [0.075, 0.7], [0.08, 0.72], [0.07, 0.72], [0, 0.7]], 16);
      M.mat('frond');
      for (let i = 0; i < 5; i++)
        M.at(0, 0.71, 0, i * 1.26, () =>
          M.surface(
            (a, t) => [(a - 0.5) * 0.06 * Math.sin(PI * (0.12 + 0.88 * t)), 0.09 * Math.sin(t * 2.4), 0.02 + 0.17 * t],
            2,
            6
          )
        );
      for (const s of [-1, 1]) {
        M.mat('frond').tube(
          [[0, 0.7, 0], [s * 0.03, 0.9, 0.01], [s * 0.1, 1.02, 0.03], [s * 0.17, 1.0, 0.05]],
          0.004, 4
        );
        for (let i = 0; i < 4; i++) {
          const t = i / 3;
          shell(
            M,
            'bloomRose',
            [s * (0.05 + 0.12 * t), 0.96 + 0.05 * Math.sin(t * 2.6), 0.02 + 0.03 * t],
            [0.018, 0.018, 0.018],
            4,
            0.075,
            980 + i + s * 10,
            -0.6
          );
        }
      }
    },
    lantern(M) {
      const h = 1.25,
        v = (r, i, y) => {
          const a = ((i + 0.5) * PI) / 3;
          return [Math.sin(a) * r, y, Math.cos(a) * r];
        };
      M.mat('iron').cyl(0.06, 0.045, 0.03, 14, 0, h - 0.03, 0);
      M.tube([[0, h - 0.02, 0], [0, 0.95, 0], [0, 0.72, 0]], 0.009, 6);
      for (let i = 0; i < 6; i++) {
        M.tube([v(0.17, i, 0.03), v(0.22, i, 0.3), v(0.25, i, 0.52)], 0.009, 5);
        M.tube([v(0.25, i, 0.52), v(0.14, i, 0.64), v(0.02, i, 0.73)], 0.008, 4);
        M.tube(
          [v(0.25, i, 0.52), v(0.25, i + 0.5, 0.52).map((q, k) => (k === 1 ? q : q * 0.866)), v(0.25, i + 1, 0.52)],
          0.01,
          4
        );
        M.tube(
          [v(0.17, i, 0.03), v(0.17, i + 0.5, 0.03).map((q, k) => (k === 1 ? q : q * 0.866)), v(0.17, i + 1, 0.03)],
          0.01,
          4
        );
      }
      M.mat('glass');
      for (let i = 0; i < 6; i++)
        M.quad(v(0.17, i, 0.04), v(0.17, i + 1, 0.04), v(0.25, i + 1, 0.51), v(0.25, i, 0.51), 1);
      M.mat('gold').lathe([[0, -0.02], [0.03, 0], [0.018, 0.03], [0.018, 0.12], [0.05, 0.14], [0, 0.15]], 12);
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094,
          x = Math.cos(a) * 0.065,
          z = Math.sin(a) * 0.065;
        M.mat('gold').tube([[0, 0.13, 0], [x * 0.7, 0.11, z * 0.7], [x, 0.15, z]], 0.006, 5);
        M.mat('porcelain').cyl(0.011, 0.011, 0.09, 8, x, 0.15, z);
        M.mat('bulb').lathe([[0, 0], [0.014, 0.014], [0.016, 0.03], [0.006, 0.055], [0, 0.066]], 8, x, 0.24, z);
      }
    },
    // Трельяж: рамка и решётка в простенках боковых стен и по сторонам зеркала.
    trellis(M) {
      const lat = (x0, x1, y0 = 0.32, y1 = 2.85) => {
        const w = x1 - x0,
          n = Math.max(2, Math.round(w / 0.2)),
          k = Math.round((y1 - y0) / 0.2);
        M.mat('lath');
        for (let i = 0; i <= n; i++)
          M.box(i && i < n ? 0.018 : 0.04, y1 - y0, 0.02, x0 + (w * i) / n, y0, 0.018, 'lrf', 1.3);
        for (let i = 0; i <= k; i++)
          M.box(w, i && i < k ? 0.018 : 0.04, 0.012, (x0 + x1) / 2, y0 + ((y1 - y0) * i) / k - 0.01, 0.026, 'tf', 0.7);
      };
      for (const s of [-1, 1])
        M.at(s * 3.5, 0, 0, (-s * PI) / 2, () => {
          const L = z => (s < 0 ? -z : z);
          for (const [a, b] of [[-6.02, -4.85], [-8.7, -7.58]])
            lat(Math.min(L(a), L(b)), Math.max(L(a), L(b)));
        });
      M.at(0, 0, -4.6, PI, () => {
        for (const s of [-1, 1]) lat(s < 0 ? -1.4 : 0.72, s < 0 ? -0.72 : 1.4);
      });
    },
    medallion(M) {
      M.mat('marble').lathe([[0.95, 0.004], [0.86, 0.004]], 44);
      M.mat('marbleBand').lathe([[0.86, 0.004], [0.74, 0.004]], 44);
      M.mat('marble').lathe([[0.74, 0.004], [0, 0.004]], 40);
      M.mat('marbleBand');
      for (let i = 0; i < 16; i++) {
        const a = (i * PI) / 8,
          q = i & 1 ? 0.42 : 0.68,
          p = (r, d) => [Math.sin(a + d) * r, 0.006, Math.cos(a + d) * r];
        M.tri([0, 0.006, 0], p(0.2, -PI / 16), p(q, 0));
      }
    },
  },
  lamps: [{ id: 'gallery-lantern', pos: [0, 2.32, -6.75], color: [1, 0.78, 0.5], power: 2.8, r: 0.14 }],
  views: [
    { id: 'gallery', title: 'Садовая галерея', at: [-1.9, -5.15], look: [1.0, 1.25, -9.0], sees: 'door-terrace' },
    {
      id: 'gallery-console',
      title: 'Зеркало и консоль',
      at: [-0.55, -8.0],
      look: [0.25, 1.2, -4.8],
      sees: 'gallery-console',
    },
  ],
  loci: [
    { id: 'gallery-1', title: 'Мраморная голова', at: [0, 1.25, -5.12], view: 'gallery-console' },
    { id: 'gallery-2', title: 'Кресло у кухни', at: [2.35, 0.75, -7.95], view: 'gallery' },
    { id: 'gallery-3', title: 'Пальма у западного окна', at: [-3.0, 1.15, -8.4], view: 'gallery' },
  ],
};

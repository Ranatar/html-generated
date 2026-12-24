// Терраса: завтрак под стеной слева, плетёный диван справа; середина свободна от двери до ступеней. y — от плиты.
// Фасад днём в тени, поэтому мебель и цветы светлые.
import { pot, shell, urnPlanter, lantern, card, coarse } from './garden.js';
import { crown } from './living.js';
import { seeded } from '../build/mesher.js';
const PI = Math.PI,
  W = -9.375,
  TX = -5.75,
  TZ = -11.0;
const seat = [0, 1, 2, 3].map(i => {
  const a = PI / 4 + (i * PI) / 2;
  return {
    id: 'terrace-chair-' + i,
    title: 'Садовый стул',
    type: 'chair',
    x: TX + Math.sin(a) * 1.07,
    z: TZ + Math.cos(a) * 1.07,
    ry: a + PI,
    w: 0.44,
    d: 0.48,
    h: 0.88,
  };
});

/** Плетёное кресло или диван шириной w: лицо в +z. Корпус со скруглённой спинкой-подковой. */
export function wickerSeat(M, w, cushion = 'canvas', pillows = ['canvasStripe'], d = 0.8) {
  const a = w / 2,
    b = d / 2,
    r = 0.2,
    path = [
      [-a, b], [-a, -b + r], [-a + r * 0.3, -b + r * 0.3], [-a + r, -b], [a - r, -b], [a - r * 0.3, -b + r * 0.3],
      [a, -b + r], [a, b],
    ],
    L = [0];
  for (let i = 1; i < path.length; i++)
    L.push(L[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const T = L[L.length - 1],
    at = t => {
      const q = Math.min(1, Math.max(0, t)) * T;
      let i = 0;
      while (i < L.length - 2 && L[i + 1] < q) i++;
      const k = (q - L[i]) / (L[i + 1] - L[i]);
      return [path[i][0] + (path[i + 1][0] - path[i][0]) * k, path[i][1] + (path[i + 1][1] - path[i][1]) * k];
    };
  const top = t => {
      const z = at(t)[1],
        k = Math.min(1, Math.max(0, (b - z) / (d * 0.95)));
      return 0.56 + 0.22 * k * k * (3 - 2 * k);
    },
    n = Math.round(T / 0.16);
  M.mat('wickerPale');
  M.surface(
    (s, t) => {
      const [x, z] = at(1 - s);
      return [x, 0.06 + (top(1 - s) - 0.06) * t, z];
    },
    n,
    3,
    T,
    0.8
  );
  M.surface(
    (s, t) => {
      const [x, z] = at(s),
        k = 0.94;
      return [x * k, 0.3 + (top(s) - 0.3) * t, z * k + 0.01];
    },
    n,
    2,
    T,
    0.8
  );
  M.tube(
    Array.from({ length: n + 1 }, (_, i) => {
      const [x, z] = at(i / n);
      return [x * 0.97, top(i / n), z * 0.97];
    }),
    0.028,
    5
  );
  for (const s of [-1, 1]) {
    M.tube([[s * a * 0.97, 0, b - 0.01], [s * a * 0.97, 0.3, b - 0.01], [s * a * 0.97, 0.57, b - 0.01]], 0.024, 5);
    M.ball(0.03, 8, s * a * 0.97, 0.565, b - 0.01);
  }
  M.box(w - 0.08, 0.2, 0.03, 0, 0.1, b - 0.05, 'fk');
  M.box(w - 0.08, 0.03, d - 0.08, 0, 0.29, 0, 't');
  const m = Math.max(1, Math.round((w - 0.14) / 0.68)),
    cw = (w - 0.14) / m;
  for (let i = 0; i < m; i++) {
    const x = -(w - 0.14) / 2 + cw * (i + 0.5);
    M.mat(cushion).rbox(cw - 0.015, 0.13, d - 0.12, 0.045, x, 0.31, 0.03, 0.025, 2);
    M.at(x, 0.42, -b + 0.13, 0, () => M.tilt(0, -0.2, () => M.rbox(cw - 0.04, 0.4, 0.13, 0.055, 0, 0, 0, 0, 2)));
  }
  pillows.forEach((p, i) =>
    M.mat(p).at(pillows.length > 1 ? (i ? 1 : -1) * (a - 0.33) : 0.08, 0.45, -b + 0.27, i ? -0.25 : 0.2, () =>
      M.tilt(0, -0.32, () => M.rbox(0.38, 0.36, 0.12, 0.055, 0, 0, 0, 0, 2))
    )
  );
}
/** Шпалера на стене с плетистой розой: низ y, лицо в +z. */
export function climber(M, w, h, seed, bloom = 'bloomRose', nl = 190, nb = 170) {
  M.mat('lath');
  const n = Math.round(w / 0.3),
    k = Math.round(h / 0.34);
  for (let i = 0; i <= n; i++) M.box(0.025, h, 0.02, -w / 2 + (w * i) / n, 0, 0.035, 'lrf', 1.4);
  for (let i = 0; i <= k; i++) M.box(w + 0.06, 0.025, 0.018, 0, 0.12 + ((h - 0.2) * i) / k, 0.054, 'tf', 1);
  const r = seeded(seed);
  M.mat('bark');
  for (const s of [-1, 0, 1])
    M.tube(
      [
        [s * 0.06, 0, 0.09], [s * w * 0.16, h * 0.3, 0.075], [s * w * 0.3 + 0.05, h * 0.62, 0.07],
        [s * w * 0.36, h * 0.92, 0.07],
      ],
      [0.02, 0.014, 0.01, 0.005],
      5
    );
  const put = (mat, m, size, z) => {
    M.mat(mat);
    for (let i = 0; i < m; i++) {
      const v = r() ** 0.72,
        x = (r() - 0.5) * w * (0.35 + 0.75 * v),
        y = 0.15 + v * (h - 0.1) + 0.06 * r(),
        s = size * (0.35 + 0.3 * r()),
        a = r() * 6.283,
        e = (r() - 0.5) * 0.9,
        U = [Math.cos(a), Math.sin(a), e * 0.5],
        V = [-Math.sin(a), Math.cos(a), e];
      card(M, [x, y, z + 0.1 * r()], U, V, s, [0, 0.35, 1]);
    }
  };
  put('leafRose', nl, 0.24, 0.08);
  put(bloom, nb, 0.115, 0.12);
}

export default {
  zone: 'terrace',
  text: 'Каменная терраса продолжает садовую галерею: слева накрыт стол, справа плетёный диван. Со ступеней видна вся ось сада.',
  items: [
    {
      id: 'terrace-table',
      title: 'Накрытый стол',
      type: 'table',
      x: TX,
      z: TZ,
      w: 1.16,
      d: 1.16,
      h: 0.74,
      round: true,
    },
    ...seat,
    { id: 'terrace-sofa', title: 'Плетёный диван', type: 'sofa', x: 5.9, z: -10.27, ry: PI, w: 1.95, d: 0.84, h: 0.86 },
    {
      id: 'terrace-armchair-w',
      title: 'Плетёное кресло',
      type: 'armchair',
      x: 4.15,
      z: -11.45,
      ry: PI / 2 + 0.12,
      w: 0.8,
      d: 0.8,
      h: 0.86,
    },
    {
      id: 'terrace-armchair-e',
      title: 'Плетёное кресло',
      type: 'armchair',
      x: 7.38,
      z: -11.2,
      ry: -PI / 2,
      w: 0.8,
      d: 0.8,
      h: 0.86,
    },
    { id: 'terrace-low', title: 'Низкий столик', type: 'low', x: 5.85, z: -11.45, w: 1.05, d: 0.56, h: 0.4 },
    ...[-1, 1].map(s => ({
      id: 'terrace-ball-' + (s < 0 ? 'w' : 'e'),
      title: 'Самшит в кадке',
      type: 'ball',
      x: s * 1.375,
      z: -9.8,
      w: 0.52,
      d: 0.52,
      h: 1.12,
      round: true,
    })),
    ...[-1, 1].map(s => ({
      id: 'terrace-olive-' + (s < 0 ? 'w' : 'e'),
      title: 'Олива',
      type: 'olive',
      x: s * 8.18,
      z: -11.85,
      w: 0.66,
      d: 0.66,
      h: 2.2,
      round: true,
      seed: 700 + s,
    })),
    ...[-2.4, 2.4, -8.8, 8.8].map((x, i) => ({
      id: 'terrace-urn-' + i,
      title: 'Ваза с пеларгонией',
      type: 'urn',
      x,
      z: -12.5,
      y: 0.96,
      w: 0.5,
      d: 0.5,
      h: 0.62,
      solid: false,
      seed: 710 + i * 5,
    })),
    ...[
      [-4.15, 1.4, 'bloomRose'],
      [4.15, 1.4, 'bloomRose'],
      [-7.9, 1.7, 'bloomWhite'],
      [7.9, 1.7, 'bloomWhite'],
    ].map(([x, w, bloom], i) => ({
      id: 'terrace-roses-' + i,
      title: 'Плетистая роза',
      type: 'climber',
      x,
      z: W - 0.08,
      ry: PI,
      w,
      d: 0.14,
      h: 2.9,
      bloom,
      seed: 740 + i * 3,
    })),
    ...[-1, 1].map(s => ({
      id: 'terrace-lantern-' + (s < 0 ? 'w' : 'e'),
      title: 'Фонарь у двери',
      type: 'sconce',
      x: s * 1.375,
      z: W,
      y: 1.95,
      ry: PI,
      w: 0.3,
      d: 0.3,
      h: 0.6,
      solid: false,
    })),
  ],
  build: {
    table(M) {
      M.mat('marble').lathe([[0.56, 0.705], [0.58, 0.715], [0.58, 0.73], [0.565, 0.74], [0, 0.74]], 36);
      M.lathe([[0, 0.705], [0.56, 0.705]], 36);
      M.mat('ironWhite').lathe([[0.05, 0.06], [0.03, 0.2], [0.045, 0.34], [0.028, 0.5], [0.06, 0.66], [0.2, 0.7]], 14);
      for (let i = 0; i < 4; i++)
        M.at(0, 0, 0, (i * PI) / 2, () =>
          M.tube(
            [[0, 0.3, 0.03], [0, 0.2, 0.14], [0, 0.07, 0.24], [0, 0.02, 0.34]],
            [0.02, 0.018, 0.016, 0.02],
            6
          )
        );
      for (let i = 0; i < 4; i++)
        M.at(0, 0.74, 0, PI / 4 + (i * PI) / 2, () => {
          M.mat('canvasStripe').box(0.36, 0.003, 0.27, 0, 0, 0.37, 'lrtkf');
          M.mat('porcelain').lathe(
            [[0, 0.004], [0.06, 0.004], [0.1, 0.018], [0.098, 0.021], [0.06, 0.009], [0, 0.009]],
            14, 0, 0, 0.36
          );
          M.lathe([[0, 0], [0.022, 0], [0.036, 0.05], [0.034, 0.05], [0.02, 0.006], [0, 0.006]], 9, 0.02, 0.012, 0.36);
          M.mat('gold').box(0.012, 0.003, 0.16, 0.125, 0.004, 0.36, 'lrtkf');
          M.mat('crystal').lathe([[0, 0], [0.025, 0], [0.03, 0.09]], 8, -0.13, 0.003, 0.27);
        });
      M.mat('porcelain').lathe(
        [[0, 0.74], [0.05, 0.74], [0.055, 0.755], [0.12, 0.79], [0.14, 0.82], [0.135, 0.82], [0.11, 0.79], [0, 0.765]],
        22
      );
      M.mat('orange');
      for (let i = 0; i < 6; i++) {
        const a = i * 1.257,
          q = i < 5 ? 0.066 : 0;
        M.ball(0.036, 8, Math.cos(a) * q, i < 5 ? 0.81 : 0.855, Math.sin(a) * q);
      }
    },
    // Кованый стул с круглой спинкой.
    chair(M) {
      M.mat('ironWhite');
      for (const x of [-1, 1]) {
        M.tube([[x * 0.17, 0, 0.2], [x * 0.15, 0.22, 0.16], [x * 0.17, 0.44, 0.15]], 0.011, 5);
        M.tube(
          [
            [x * 0.19, 0, -0.22], [x * 0.16, 0.24, -0.17], [x * 0.17, 0.45, -0.17], [x * 0.185, 0.66, -0.2],
            [x * 0.13, 0.83, -0.22], [0, 0.88, -0.225],
          ],
          0.011,
          5
        );
      }
      M.tube(
        Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * 2 * PI;
          return [Math.sin(a) * 0.105, 0.68 + Math.cos(a) * 0.105, -0.205];
        }),
        0.008,
        4,
        true
      );
      for (const s of [-1, 1])
        M.tube([[s * 0.1, 0.45, -0.17], [s * 0.05, 0.52, -0.19], [s * 0.075, 0.6, -0.2]], 0.008, 5);
      M.lathe([[0, 0.43], [0.2, 0.43], [0.21, 0.44], [0.2, 0.452], [0, 0.452]], 14);
      M.mat('canvas').lathe([[0.19, 0.452], [0.205, 0.475], [0.185, 0.5], [0.1, 0.508], [0, 0.51]], 14);
    },
    sofa(M, it) {
      wickerSeat(M, it.w, 'canvas', ['canvasStripe', 'canvasCoral'], it.d);
    },
    armchair(M, it) {
      wickerSeat(M, it.w, 'canvas', [it.x < 5 ? 'canvasStripe' : 'canvasCoral'], it.d);
    },
    low(M) {
      coarse(M, () => {
        M.mat('teak').rbox(1.05, 0.035, 0.56, 0.012, 0, 0.365, 0);
        for (const x of [-0.46, 0.46]) for (const z of [-0.22, 0.22]) M.box(0.05, 0.365, 0.05, x, 0, z, 'lrkf');
        M.box(0.9, 0.02, 0.42, 0, 0.12, 0);
        M.at(0.28, 0.4, 0, 0.4, () => lantern(M, 0.75));
        M.mat('book3').box(0.24, 0.03, 0.17, -0.3, 0.4, 0.05);
        M.mat('book5').at(-0.3, 0.43, 0.05, 0.3, () => M.box(0.21, 0.022, 0.15));
        M.mat('porcelain').lathe(
          [[0, 0], [0.05, 0], [0.09, 0.03], [0.1, 0.06], [0.094, 0.06], [0, 0.02]],
          18, 0.02, 0.4, -0.08
        );
        M.mat('leafOlive');
        shell(M, 'bloomWhite', [0.02, 0.47, -0.08], [0.09, 0.07, 0.09], 16, 0.08, 731);
      });
    },
    ball(M) {
      M.mat('limestone').box(0.5, 0.05, 0.5);
      M.box(0.44, 0.44, 0.44, 0, 0.05, 0, 'lrkf');
      M.box(0.5, 0.06, 0.5, 0, 0.47, 0);
      M.mat('boxwood').ball(0.3, 16, 0, 0.81, 0);
    },
    olive(M, it) {
      const y = pot(M, 0.32, 0.52);
      M.mat('bark').tube(
        [[0, y - 0.03, 0], [0.04, 0.85, 0.02], [-0.03, 1.2, 0], [0.02, 1.5, 0.02]],
        [0.036, 0.03, 0.024, 0.014],
        7
      );
      crown(M, 'leafOlive', [0, 1.68, 0], [0.48, 0.48, 0.48], 170, 0.22, it.seed);
    },
    urn(M, it) {
      urnPlanter(M, it.seed, ['bloomCoral', 'bloomCoral'], 0.76);
    },
    climber(M, it) {
      M.mat('terracottaPot').box(it.w * 0.7, 0.34, 0.24, 0, 0, 0.08);
      M.at(0, 0.3, -0.07, 0, () => climber(M, it.w, 2.6, it.seed, it.bloom));
    },
    sconce(M) {
      M.mat('iron').box(0.09, 0.2, 0.02, 0, 0.3, 0.01);
      M.tube([[0, 0.42, 0.02], [0, 0.54, 0.08], [0, 0.54, 0.16], [0, 0.42, 0.17]], 0.009, 6);
      M.at(0, 0, 0.17, 0, () => lantern(M, 1.05));
    },
  },
  lamps: [
    ...[-1, 1].map(s => ({
      id: 'terrace-lantern-' + (s < 0 ? 'w' : 'e'),
      pos: [s * 1.375, 2.08, W - 0.17],
      color: [1, 0.74, 0.44],
      power: 1.0,
      r: 0.05,
    })),
    {
      id: 'terrace-candle',
      group: 'terrace-candle',
      pos: [6.13, 0.5, -11.45],
      color: [1, 0.68, 0.36],
      power: 0.25,
      r: 0.03,
    },
  ],
  views: [
    { id: 'terrace', title: 'Терраса', at: [0, -9.9], look: [0, 0.35, -24], sees: 'steps-garden' },
    {
      id: 'terrace-table',
      title: 'У накрытого стола',
      at: [-2.5, -11.55],
      look: [-6.5, 0.7, -10.6],
      sees: 'terrace-table',
    },
  ],
  loci: [
    { id: 'terrace-1', title: 'Накрытый стол', at: [TX, 1.0, TZ], view: 'terrace-table' },
    { id: 'terrace-2', title: 'Ваза на балюстраде', at: [2.4, 1.68, -12.5], view: 'terrace' },
  ],
};

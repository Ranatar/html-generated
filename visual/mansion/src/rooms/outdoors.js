// Парадный двор, портик и временная основа сада. Сад, террасу и боковую дорожку заполняет фаза Б.
import { seeded } from '../build/mesher.js';
import { crown } from './living.js';
import { DIM, FOUNTAIN, SITE, PLATFORMS, STEPS, PITS } from '../core/house.js';
const G = DIM.ground,
  F = FOUNTAIN;
/** Ветви внутри кроны: летом их закрывает листва, зимой дерево стоит голым, но не пустым. */
function twigs(M, r, seed) {
  const rnd = seeded(seed + 900),
    c = [0, 3.2 + r * 0.72, 0];
  M.mat('bark');
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.283 + rnd() * 0.6,
      up = 0.35 + rnd() * 0.5,
      y0 = 2.6 + rnd() * 1.4,
      L = r * (0.75 + rnd() * 0.25),
      d = [Math.cos(a), up, Math.sin(a)];
    const p0 = [0.05 * d[0], y0, 0.05 * d[2]],
      p1 = [d[0] * L * 0.45, y0 + up * L * 0.55, d[2] * L * 0.45],
      p2 = [d[0] * L * 0.95, Math.min(c[1] + r * 0.7, y0 + up * L * 1.1 + 0.3), d[2] * L * 0.95];
    M.tube([p0, p1, p2], [0.1, 0.06, 0.025], 6);
    for (let k = 0; k < 4; k++) {
      const t = 0.35 + k * 0.17,
        b = [0, 1, 2].map(j => p1[j] + ((p2[j] - p1[j]) * (t - 0.35)) / 0.65),
        q = a + (rnd() - 0.5) * 1.8,
        l = r * (0.25 + rnd() * 0.25),
        e = [b[0] + Math.cos(q) * l, b[1] + l * (0.3 + rnd() * 0.6), b[2] + Math.sin(q) * l];
      M.tube([b, [(b[0] + e[0]) / 2, (b[1] + e[1]) / 2 + 0.08, (b[2] + e[2]) / 2], e], [0.03, 0.02, 0.008], 4);
    }
  }
}
const TREES = [
  [-17, 18, 3.4, 11], [17.5, 17.5, 3.1, 12], [-19, 31, 3.6, 13], [19, 32, 3.8, 14], [-22.8, -17, 3.2, 15],
  [22, -20.5, 3.2, 16], [-22, -36.4, 3.0, 17], [21, -35.6, 3.4, 18],
];
const CYPRESS = [];
for (const s of [-1, 1]) for (const z of [35.5, 38.5, 41.5]) CYPRESS.push([s * 4.6, z, 6.2 + (z % 2)]);
for (const s of [-1, 1]) for (const z of [11.2, -12]) CYPRESS.push([s * 14.6, z, 8.4]);
for (const s of [-1, 1]) for (const z of [-34.3, -37.6]) CYPRESS.push([s * 5.3, z, 6.6 + (z < -36 ? 0.8 : 0)]); // кулисы обелиска

const items = [
  { id: 'fountain', title: 'Фонтан', type: 'fountain', x: F.x, z: F.z, w: 2 * F.r, d: 2 * F.r, h: 2.6, round: true },
  ...TREES.map(([x, z, r], i) => ({
    id: 'tree-' + i,
    type: 'tree',
    x,
    z,
    w: 0.7,
    d: 0.7,
    h: 8,
    r,
    seed: TREES[i][3],
    round: true,
  })),
  ...CYPRESS.map(([x, z, h], i) => ({
    id: 'cypress-' + i,
    type: 'cypress',
    x,
    z,
    w: 1.9,
    d: 1.9,
    h,
    seed: 40 + i,
    round: true,
  })),
  ...[-1, 1].flatMap(s => [
    {
      id: `urn-${s}`,
      title: 'Ваза у ступеней',
      type: 'urn',
      x: s * 4.12,
      z: 13.6,
      y: 0.8,
      w: 0.7,
      d: 0.7,
      h: 1.1,
      round: true,
    },
    { id: `bed-${s}`, type: 'bed', x: s * 8.6, z: 11.6, w: 6.4, d: 1.8, h: 0.7 },
  ]),
  { id: 'gate', title: 'Ворота', type: 'gate', x: 0, z: SITE.z1 - 0.4, w: 54, d: 0.8, h: 3, solid: false },
];
export const court = {
  zone: 'court',
  text: 'Подъезд огибает фонтан и выходит к ступеням. Ось «фонтан — дверь — лестница» собрана на одной линии.',
  items,
  build: {
    fountain(M) {
      M.tess = 0.35;
      M.mat('limestone').lathe(
        [
          [2.72, 0], [2.72, 0.1], [2.62, 0.14], [2.58, 0.4], [2.7, 0.46], [2.72, 0.52], [2.72, 0.58], [2.4, 0.58],
          [2.38, 0.52], [2.38, 0.1], [0, 0.1],
        ],
        56
      );
      M.mat('water').lathe(
        [[0, 0.44], [2.38, 0.44]]
          .reverse()
          .map(([r, y]) => [r, y]),
        48
      );
      M.mat('limestone').lathe(
        [
          [0.55, 0.1], [0.5, 0.45], [0.36, 0.55], [0.22, 0.75], [0.2, 0.95], [0.28, 1.15], [0.6, 1.25], [1.1, 1.42],
          [1.2, 1.5], [1.2, 1.55], [1.1, 1.55], [0.9, 1.45], [0.2, 1.4],
        ],
        40
      );
      M.mat('water').lathe([[1.1, 1.51], [0, 1.51]], 36);
      M.mat('limestone').lathe(
        [
          [0.2, 1.4], [0.13, 1.6], [0.1, 1.85], [0.18, 1.95], [0.42, 2.08], [0.46, 2.14], [0.4, 2.14], [0.1, 2.06],
          [0.06, 2.2], [0.1, 2.28], [0.05, 2.38], [0, 2.4],
        ],
        28
      );
      M.tess = 0.28;
    },
    tree(M, it) {
      const r = it.r;
      M.mat('bark').tube(
        [[0, -0.1, 0], [0.12, 1.3, 0.05], [0.02, 2.6, 0], [0.1, 3.9, 0.05]],
        [0.3, 0.2, 0.17, 0.1],
        9
      );
      for (const [x, z] of [[1.1, 0.5], [-1, 0.7], [0.2, -1.2]])
        M.tube(
          [[0.05, 2.5, 0], [x * 0.6, 3.5, z * 0.6], [x * 1.3, 4.4, z * 1.3]],
          [0.12, 0.08, 0.04],
          6
        );
      twigs(M, r, it.seed);
      crown(M, 'leaf', [0, 3.2 + r * 0.72, 0], [r, r * 0.78, r], 1150, 0.62, it.seed);
    },
    cypress(M, it) {
      M.mat('bark').cyl(0.12, 0.09, 0.6, 7, 0, 0, 0, false);
      M.mat('cypress');
      const b = M.batch(),
        rnd = seeded(it.seed),
        n = 620;
      for (let i = 0; i < n; i++) {
        const t = rnd() ** 1.25,
          y = 0.3 + t * (it.h - 0.4),
          rad =
            0.72 *
            Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84) ** 0.8) ** 0.8 *
            (1 - t * 0.45) *
            (0.75 + 0.3 * rnd()),
          a = rnd() * 6.283,
          c = Math.cos(a),
          s = Math.sin(a),
          w = 0.2 + 0.16 * rnd(),
          q = a + 1.57 + (rnd() - 0.5),
          N = [c, 0.25, s],
          base = [];
        for (const [x, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
          base.push(
            M.v(
              b,
              [c * rad + Math.cos(q) * x * w, y + v * w * 1.6, s * rad + Math.sin(q) * x * w],
              N,
              (x + 1) / 2,
              (v + 1) / 2
            )
          );
        b.idx.push(base[0], base[1], base[2], base[0], base[2], base[3]);
      }
    },
    urn(M) {
      M.mat('limestone').lathe(
        [
          [0, 0], [0.18, 0], [0.18, 0.06], [0.08, 0.12], [0.09, 0.18], [0.24, 0.3], [0.29, 0.45], [0.27, 0.55],
          [0.33, 0.58], [0.33, 0.62], [0.27, 0.62], [0.25, 0.56], [0, 0.56],
        ],
        24
      );
      M.mat('hedge').ball(0.36, 20, 0, 0.82, 0);
    },
    bed(M, it) {
      const r = seeded(Math.round(it.x * 10) + 200);
      M.mat('soil').box(it.w - 0.4, 0.06, it.d - 0.4, 0, 0, 0, 'lrtkf');
      for (const s of [-1, 1]) {
        bumpyHedge(M, it.w, 0.42, 0.36, 0, s * (it.d / 2 - 0.18));
        bumpyHedge(M, 0.36, 0.42, it.d - 0.72, s * (it.w / 2 - 0.18), 0);
      }
      for (const x of [-it.w / 2 + 0.2, it.w / 2 - 0.2])
        for (const z of [-0.7, 0.7]) M.mat('hedge').ball(0.32, 16, x, 0.45, z);
      for (let i = 0; i < 150; i++) {
        const x = (r() - 0.5) * (it.w - 1),
          z = (r() - 0.5) * (it.d - 0.95),
          h = 0.16 + r() * 0.16;
        M.mat('leaf').quad(
          [x - 0.09, 0.04, z],
          [x + 0.09, 0.04, z],
          [x + 0.09, 0.04 + h, z],
          [x - 0.09, 0.04 + h, z],
          9
        );
        M.mat(['petalA', 'petalB', 'petalC'][Math.floor(r() * 3)]).ball(0.045, 5, x, 0.06 + h, z, 0.7);
      }
    },
    gate(M) {
      const L = SITE.x1,
        g = SITE.gate;
      for (const s of [-1, 1]) {
        M.at(s * (g + 0.45), 0, 0, 0, () => {
          M.mat('stucco').box(0.8, 2.3, 0.8);
          M.mat('limestone').box(0.92, 0.25, 0.92);
          M.box(1.0, 0.14, 1.0, 0, 2.3, 0);
          M.box(0.86, 0.08, 0.86, 0, 2.44, 0);
          M.lathe([[0, 0], [0.12, 0], [0.09, 0.08], [0.24, 0.26], [0.24, 0.34], [0.1, 0.5], [0, 0.52]], 18, 0, 2.52, 0);
        });
        const w = L - g - 0.9;
        M.mat('stucco').box(w, 1.1, 0.4, s * (g + 0.9 + w / 2), 0, 0, 'lrtkf', 1.2);
        M.mat('limestone').box(w, 0.1, 0.52, s * (g + 0.9 + w / 2), 1.1, 0, 'lrbtkf', 2);
        M.at(s * g, 0, -0.1, s > 0 ? 1.9 : Math.PI - 1.9, () => {
          M.mat('iron').box(2.2, 0.05, 0.04, 1.1, 0.12, 0);
          M.box(2.2, 0.05, 0.04, 1.1, 1.6, 0);
          for (let i = 0; i <= 14; i++)
            M.lathe(
              [
                [0.012, 0.08],
                [0.012, 1.95 + 0.2 * Math.sin((i / 14) * Math.PI)],
                [0.026, 2.0 + 0.2 * Math.sin((i / 14) * Math.PI)],
                [0, 2.12 + 0.2 * Math.sin((i / 14) * Math.PI)],
              ],
              5,
              (i * 2.2) / 14,
              0,
              0
            );
        });
      }
    },
  },
  lamps: [],
  views: [
    { id: 'court', title: 'Двор у фонтана', at: [5.1, 31.2], look: [0.2, 3.2, 9.4], sees: 'fountain' },
    { id: 'court-axis', title: 'Перед ступенями', at: [0, 18.6], look: [0, 3.0, 9.4], sees: 'door-main' },
  ],
  loci: [
    { id: 'court-1', title: 'Край чаши фонтана', at: [1.98, 0.7, 28.63], view: 'court' },
    { id: 'court-2', title: 'Левая ваза у ступеней', at: [-4.12, 1.75, 13.6], view: 'court-axis' },
    { id: 'court-3', title: 'Нижняя ступень', at: [0, 0.2, 13.9], view: 'court-axis' },
  ],
};
export const portico = {
  zone: 'portico',
  text: 'Четыре тосканские колонны несут фронтон. Дверь открывается, когда вы подходите.',
  items: [],
  build: {},
  lamps: [{ id: 'portico-lamp', pos: [0, 4.6, 10.7], color: [1, 0.76, 0.48], power: 1.7, r: 0.15 }],
  views: [{ id: 'portico', title: 'Портик', at: [0, 12.0], look: [0, 1.9, 9.2], sees: 'door-main' }],
  loci: [
    { id: 'portico-1', title: 'Левая колонна', at: [-1.35, 2.35, 12.25], view: 'court-axis' },
    { id: 'portico-2', title: 'Фрамуга над дверью', at: [0, 2.72, 9.75], view: 'portico' },
  ],
};
function bumpyHedge(M, w, h, d, x, z) {
  M.mat('hedge').rbox(w, h, d, 0.06, x, 0, z, 0, 2);
}

/** Рельеф участка: газон, дорожки, ограда, холмы на горизонте. */
export function buildSite(M) {
  M.in('court', 'ground', () => {
    const P = PLATFORMS,
      hx = DIM.halfX,
      hz = DIM.halfZ;
    const inside = (x, z) =>
      (Math.abs(x) < hx && Math.abs(z) < hz) ||
      PITS.some(p => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) ||
      P.some(p => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1);
    const xs = M.cuts(-34, 34, [-hx, hx, ...[...P, ...PITS].flatMap(p => [p.x0, p.x1])], 0.8),
      zs = M.cuts(-44, 50, [-hz, hz, ...[...P, ...PITS].flatMap(p => [p.z0, p.z1])], 0.8);
    M.mat('grass').grid([0, G, 0], [1, 0, 0], [0, 0, -1], xs, zs.map(q => -q).reverse(), (u, v) => inside(u, -v));
    const far = 260;
    for (const [a, b, c, d] of [[-far, -far, far, -44], [-far, 50, far, far], [-far, -44, -34, 50], [34, -44, far, 50]])
      M.grid([a, G, d], [1, 0, 0], [0, 0, -1], M.cuts(0, c - a, [], 26), M.cuts(0, d - b, [], 26));
    // дорожки: подход к ступеням, кольцо, аллея к воротам, обход дома с востока, подход к саду
    const y = G + 0.02;
    M.mat('gravel');
    M.at(0, y, F.z, 0, () =>
      M.surface(
        (s, t) => {
          const a = s * 2 * Math.PI,
            r = 2.6 + (F.ring - 2.6) * (1 - t);
          return [Math.sin(a) * r, 0, Math.cos(a) * r];
        },
        72,
        6,
        2 * Math.PI * 4.5,
        3.8
      )
    );
    const strip = (x0, z0, x1, z1, h = y) =>
      M.grid([x0, h, z1], [1, 0, 0], [0, 0, -1], M.cuts(0, x1 - x0, [], 0.7), M.cuts(0, z1 - z0, [], 0.7));
    strip(-2.3, 13.7, 2.3, 21.2);
    strip(-2.3, 32.8, 2.3, 47);
    strip(2.3, 15.2, 17.4, 16.8, y - 0.004);
    strip(15.8, -17.6, 17.4, 15.2, y - 0.004);
    // сад: ось к обелиску, поперечная дорожка к боковой, спуски к бассейну и беседке, круг солнечных часов
    strip(-1.2, -34, 1.2, -14, y);
    strip(-13.3, -17.6, -1.2, -16, y - 0.004);
    strip(1.2, -17.6, 15.8, -16, y - 0.004);
    strip(-13.3, -25, -11.7, -17.6, y - 0.004);
    strip(11.7, -25.4, 13.3, -17.6, y - 0.004);
    strip(-5.5, -29.3, -1.2, -27.7, y - 0.004);
    strip(1.2, -29.3, 9.5, -27.7, y - 0.004);
    const disc = (z, r) =>
      M.at(0, y + 0.004, z, 0, () =>
        M.surface(
          (s, t) => {
            const a = s * 2 * Math.PI,
              q = r * Math.max(0.001, 1 - t);
            return [Math.sin(a) * q, 0, Math.cos(a) * q];
          },
          48,
          6,
          2 * Math.PI * r * 0.6,
          r
        )
      );
    disc(-28.5, 3.5);
    disc(-35.4, 3.4);
    M.mat('limestone');
    const kerb = (x, z, w, d) => M.box(w, 0.07, d, x, G, z, 'lrtkf', 0.8);
    for (const s of [-1, 1]) {
      kerb(s * 2.36, 14.45, 0.12, 1.5);
      kerb(s * 2.36, 18.95, 0.12, s > 0 ? 4.2 : 4.2);
      kerb(s * 2.36, 40, 0.12, 14);
    }
    // бортики садовых дорожек: общие для обеих половин, затем боковая дорожка
    const kx = (x0, x1, z) => kerb((x0 + x1) / 2, z, x1 - x0, 0.12),
      kz = (x, z0, z1) => kerb(x, (z0 + z1) / 2, 0.12, z1 - z0);
    for (const s of [-1, 1]) {
      const h = (a, b, z) => kx(Math.min(s * a, s * b), Math.max(s * a, s * b), z);
      kz(s * 1.26, -25.1, -17.6);
      kz(s * 1.26, -16, -14.5);
      h(1.32, 13.3, -15.94);
      h(1.32, 11.58, -17.66);
      kz(s * 11.64, -24.9, -17.6);
      kz(s * 13.36, -24.9, s < 0 ? -15.88 : -17.6);
      h(3.6, s < 0 ? 5.3 : 9.2, -27.64);
      h(3.6, s < 0 ? 5.3 : 9.2, -29.36);
    }
    kx(13.3, 15.8, -15.94);
    kx(13.42, 17.52, -17.66);
    kz(15.74, -15.88, 15.14);
    kz(17.46, -17.6, 16.8);
    void STEPS;
    // живая изгородь по границе
    for (const s of [-1, 1]) M.at(s * 26.6, G, 2.4, 0, () => M.mat('hedge').rbox(0.9, 1.7, 84, 0.12, 0, 0, 0, 0, 2));
    M.at(0, G, -39.6, 0, () => M.mat('hedge').rbox(54, 1.7, 0.9, 0.12, 0, 0, 0, 0, 2));
    // холмы
    M.mat('hills');
    for (const [r, h, p, q] of [[190, 13, 0.3, 5], [236, 24, 2.1, 3]])
      M.surface(
        (s, t) => {
          const a = -s * 2 * Math.PI,
            e =
              0.55 +
              0.25 * Math.sin(a * q + p) +
              0.14 * Math.sin(a * (2 * q + 1) + 2 * p) +
              0.06 * Math.sin(a * 23 + p);
          return [Math.sin(a) * (r + 30 * t), G - 2 + h * e * t, Math.cos(a) * (r + 30 * t)];
        },
        160,
        3,
        40,
        3
      );
  });
}

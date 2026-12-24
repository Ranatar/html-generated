// Боковая дорожка: под стеной тенистый цветник и шпалеры с грушами, над дорожкой пергола с глицинией, на газоне птичья купальня. y — от земли.
import { seeded } from '../build/mesher.js';
import { CELLAR, DIM } from '../core/house.js';
import { crown } from './living.js';
import { hedgeRun, shrub, flowers, lampPost, lantern, card, coarse } from './garden.js';
const PI = Math.PI,
  PXC = 16.6,
  POSTS = [-9.4, -6.7, -4.0, -1.3],
  HX = 1.42;
const posts = POSTS.flatMap((z, i) =>
  [-1, 1].map(s => ({
    id: `pergola-col-${i}${s < 0 ? 'w' : 'e'}`,
    x: PXC + s * HX,
    z,
    w: 0.36,
    d: 0.36,
    h: 2.6,
    round: true,
  }))
);

export default {
  zone: 'side',
  text: 'Дорожка вдоль восточной стены связывает двор и сад. Середина пути — под глицинией, в тени дома.',
  items: [
    {
      id: 'pergola',
      title: 'Пергола',
      type: 'pergola',
      x: PXC,
      z: (POSTS[0] + POSTS[3]) / 2,
      w: 3.6,
      d: 9.3,
      h: 3.0,
      solid: false,
    },
    ...posts,
    {
      id: 'side-bench',
      title: 'Скамья под глицинией',
      type: 'bench',
      x: 17.86,
      z: -5.35,
      ry: -PI / 2,
      w: 1.55,
      d: 0.56,
      h: 0.92,
    },
    // у южной половины стены — приямок со спуском в подвал (CELLAR в house.js), у северной — цветник и шпалера
    {
      id: 'side-bed-1',
      title: 'Тенистый цветник',
      type: 'bed',
      x: 13.3,
      z: 4.5,
      ry: PI / 2,
      w: 7.4,
      d: 1.25,
      h: 0.85,
      seed: 840,
    },
    {
      id: 'espalier-1',
      title: 'Шпалерная груша',
      type: 'espalier',
      x: 12.56,
      z: 4.5,
      ry: PI / 2,
      y: 0.1,
      w: 2.3,
      d: 0.16,
      h: 2.5,
      solid: false,
      seed: 887,
    },
    { id: 'cellar-area', title: 'Приямок', type: 'area', x: 0, z: 0, w: 0.1, d: 0.1, h: 0.1, solid: false },
    // велосипед Хавьера: прислонён к столбу перголы, на нём он одиннадцать раз уезжал по дороге за ворота
    { id: 'side-bicycle', title: 'Велосипед', type: 'bicycle', x: PXC + HX + 0.3, z: -0.25, w: 0.5, d: 1.75, h: 1.05 },
    { id: 'bird-bath', title: 'Птичья купальня', type: 'bath', x: 20.6, z: 4.4, w: 0.9, d: 0.9, h: 1.0, round: true },
    { id: 'bath-ring', type: 'ringbed', x: 20.6, z: 4.4, w: 3.4, d: 3.4, h: 0.4, solid: false },
    {
      id: 'side-border',
      title: 'Кустарники у изгороди',
      type: 'border',
      x: 25.3,
      z: 0.5,
      ry: -PI / 2,
      w: 17,
      d: 1.3,
      h: 1.4,
      seed: 900,
    },
    ...[
      [15.35, 0.3], [15.35, -13.2],
    ].map(([x, z], i) => ({ id: 'side-lamp-' + i, title: 'Фонарь', type: 'post', x, z, w: 0.3, d: 0.3, h: 2.4 })),
  ],
  build: {
    pergola(M, it) {
      const z0 = POSTS[0] - it.z,
        z1 = POSTS[3] - it.z;
      M.mat('limestone');
      for (const z of POSTS)
        for (const s of [-1, 1])
          M.at(s * HX, 0, z - it.z, 0, () => {
            M.box(0.38, 0.12, 0.38);
            M.lathe(
              [
                [0.165, 0.12], [0.175, 0.16], [0.14, 0.2], [0.135, 0.9], [0.115, 2.3], [0.13, 2.32], [0.115, 2.36],
                [0.16, 2.44],
              ],
              11
            );
            M.box(0.34, 0.08, 0.34, 0, 2.44, 0);
          });
      M.mat('lime');
      const keep = M.tess;
      M.tess = 1.2;
      for (const s of [-1, 1]) M.box(0.12, 0.17, z1 - z0 + 0.7, s * HX, 2.52, 0);
      const n = 16;
      for (let i = 0; i <= n; i++) {
        const z = z0 - 0.2 + ((z1 - z0 + 0.4) * i) / n;
        M.box(3.55, 0.13, 0.06, 0, 2.67, z);
      }
      M.tess = keep;
      const r = seeded(860),
        vine = M.mat('bark');
      for (const [i, s] of [[0, 1], [1, -1], [2, 1], [3, -1]]) {
        const z = POSTS[i] - it.z,
          d = i < 2 ? 1 : -1;
        vine.mat('bark').tube(
          Array.from({ length: 22 }, (_, k) => [
            s * HX + Math.cos(k * 0.6) * 0.165,
            k * 0.125,
            z + Math.sin(k * 0.6) * 0.165,
          ]).concat([[s * 1.22, 2.84, z + d * 0.1], [s * 0.9, 2.9, z + d * 0.5], [s * 0.2, 2.88, z + d * 1.3]]),
          Array.from({ length: 25 }, (_, k) => 0.042 - k * 0.0013),
          5
        );
      }
      for (let i = 0; i < 9; i++)
        crown(
          M,
          'leafRose',
          [(r() - 0.5) * 2.2, 2.92, z0 + ((z1 - z0) * (i + 0.5)) / 9],
          [1.25, 0.22, 0.85],
          62,
          0.34,
          861 + i
        );
      // кисти глицинии: столбик карточек, сужающийся книзу
      for (let i = 0; i < 84; i++) {
        const x = (r() - 0.5) * 3.2,
          z = z0 - 0.3 + (z1 - z0 + 0.6) * r(),
          L = 0.3 + 0.26 * r();
        M.mat(i % 5 ? 'bloomLilac' : 'bloomWhite');
        for (let k = 0; k < 9; k++) {
          const t = k / 9,
            a = r() * 6.283,
            w = 0.085 * (1 - t * 0.8);
          card(
            M,
            [x + Math.cos(a) * w, 2.66 - L * t, z + Math.sin(a) * w],
            [Math.sin(a), 0, -Math.cos(a)],
            [0.5 * Math.cos(a), 0.85, 0.5 * Math.sin(a)],
            0.062 - 0.03 * t,
            [Math.cos(a), 0.6, Math.sin(a)]
          );
        }
      }
      M.mat('iron').tube([[0, 2.68, 0], [0, 2.6, 0], [0, 2.52, 0]], 0.007, 5);
      M.at(0, 2.12, 0, 0, () => lantern(M, 1.05));
    },
    // Приямок: марш из известняка, подпорные стены с парапетом и решёткой, фундамент дома с дверью внизу. y — от земли.
    area(M) {
      const c = CELLAR,
        G = DIM.ground,
        y0 = c.yBot - G,
        n = c.risers,
        t = (c.zTop - c.zBot) / n,
        rise = (c.yTop - c.yBot) / n,
        w = c.wall,
        xm = (c.x0 + c.x1) / 2,
        W = c.x1 - c.x0,
        HX = DIM.halfX,
        d = c.door;
      M.mat('limestone');
      for (let i = 0; i < n; i++) {
        const top = -(i + 1) * rise,
          z1 = c.zTop - i * t;
        M.box(W, top - y0 + 0.1, t, xm, y0 - 0.1, z1 - t / 2, 'tk');
        M.box(W, 0.035, 0.03, xm, top - 0.035, z1 - t + 0.015, 'tk');
      }
      M.mat('cellarFloor').box(W, 0.1, c.zBot - c.landing, xm, y0 - 0.1, (c.zBot + c.landing) / 2, 't');
      // подпорные стены: внутренние грани, верх и наружная кромка над землёй
      M.mat('plinth');
      M.quad([c.x1, y0, c.landing], [c.x1, y0, c.zTop], [c.x1, 0.12, c.zTop], [c.x1, 0.12, c.landing], 0.4);
      M.quad(
        [c.x1 + w, 0, c.zTop],
        [c.x1 + w, 0, c.landing - w],
        [c.x1 + w, 0.12, c.landing - w],
        [c.x1 + w, 0.12, c.zTop],
        0.4
      );
      M.quad([HX, y0, c.landing], [c.x1, y0, c.landing], [c.x1, 0.12, c.landing], [HX, 0.12, c.landing], 0.4);
      M.quad(
        [c.x1 + w, 0, c.landing - w],
        [HX, 0, c.landing - w],
        [HX, 0.12, c.landing - w],
        [c.x1 + w, 0.12, c.landing - w],
        0.4
      );
      M.quad([c.x1, 0, c.zTop], [c.x1 + w, 0, c.zTop], [c.x1 + w, 0.12, c.zTop], [c.x1, 0.12, c.zTop]);
      M.quad([c.x1, -rise - 0.02, c.zTop], [HX, -rise - 0.02, c.zTop], [HX, 0, c.zTop], [c.x1, 0, c.zTop]);
      M.mat('limestone').box(
        w + 0.1,
        0.07,
        c.zTop - c.landing + w + 0.05,
        c.x1 + w / 2,
        0.12,
        (c.zTop + c.landing - w) / 2
      );
      M.box(c.x1 + w - HX + 0.05, 0.07, w + 0.1, (HX + c.x1 + w) / 2, 0.12, c.landing - w / 2);
      // фундамент дома над приямком: грань с дверным проёмом и каменный наличник
      M.mat('plinth');
      M.at(HX, 0, 0, -PI / 2, () =>
        M.at(0, 0, 0, PI, () => {
          const us = M.cuts(-c.zTop, -c.landing, [-(d.z + d.w / 2), -(d.z - d.w / 2)], 0.4),
            vs = M.cuts(y0, 0, [y0 + d.h], 0.4);
          M.grid([0, 0, 0], [1, 0, 0], [0, 1, 0], us, vs, (u, v) => Math.abs(-u - d.z) < d.w / 2 && v < y0 + d.h);
        })
      );
      M.mat('limestone');
      for (const s of [-1, 1]) M.box(0.06, d.h + 0.14, 0.16, HX + 0.03, y0, d.z + s * (d.w / 2 + 0.08));
      M.box(0.08, 0.16, d.w + 0.48, HX + 0.04, y0 + d.h, d.z);
      // решётка над стеной и поручень вдоль марша
      M.mat('iron');
      const z0 = c.zTop - 0.1,
        z1 = c.landing - w / 2;
      for (let k = 0; k <= 22; k++) {
        const z = z0 + ((z1 - z0) * k) / 22;
        M.box(0.018, 0.82, 0.018, c.x1 + w / 2, 0.19, z, 'lrkf');
      }
      M.box(0.04, 0.03, z0 - z1 + 0.04, c.x1 + w / 2, 1.0, (z0 + z1) / 2);
      M.box(0.03, 0.02, z0 - z1, c.x1 + w / 2, 0.3, (z0 + z1) / 2);
      for (let k = 0; k <= 6; k++) {
        const x = HX + 0.15 + ((c.x1 + w / 2 - HX - 0.15) * k) / 6;
        M.box(0.018, 0.82, 0.018, x, 0.19, c.landing - w / 2, 'lrkf');
      }
      M.box(c.x1 + w / 2 - HX - 0.1, 0.03, 0.04, (HX + 0.1 + c.x1 + w / 2) / 2, 1.0, c.landing - w / 2);
      M.tube(
        [
          [c.x1 - 0.06, 0.92, c.zTop + 0.05], [c.x1 - 0.06, y0 + 0.92, c.zBot],
          [c.x1 - 0.06, y0 + 0.92, c.landing + 0.12],
        ],
        0.022,
        6
      );
      for (const z of [c.zTop - 0.6, (c.zTop + c.zBot) / 2, c.zBot + 0.4]) {
        const yy = 0.92 + (y0 * (c.zTop - z)) / (c.zTop - c.zBot);
        M.box(0.06, 0.02, 0.02, c.x1 - 0.03, yy - 0.01, z);
      }
      M.mat('iron').box(0.4, 0.015, 0.25, xm, y0 + 0.002, c.landing + 0.3, 't'); // решётка стока
    },
    bicycle(M) {
      M.at(0, 0, 0, 0, () =>
        M.tilt(2, 0.13, () => {
          const R = 0.34,
            wheel = z => {
              const c = Array.from({ length: 33 }, (_, i) => {
                const a = (i / 32) * 2 * PI;
                return [0, R + Math.sin(a) * (R - 0.02), z + Math.cos(a) * (R - 0.02)];
              });
              M.mat('ebony').tube(c, 0.02, 6);
              M.mat('steel').tube(
                c.map(([x, y, q]) => [x, R + (y - R) * 0.9, z + (q - z) * 0.9]),
                0.008,
                4
              );
              for (let i = 0; i < 12; i++) {
                const a = (i / 12) * 2 * PI;
                M.tube(
                  [
                    [i % 2 ? 0.02 : -0.02, R, z],
                    [0, R + Math.sin(a) * 0.3, z + Math.cos(a) * 0.3],
                  ],
                  0.0018,
                  3
                );
              }
              M.cyl(0.025, 0.025, 0.1, 8, 0, R - 0.05, z);
            };
          wheel(-0.54);
          wheel(0.54);
          const bb = [0, 0.32, -0.04],
            seat = [0, 0.9, -0.2],
            head = [0, 0.86, 0.36];
          M.mat('enamelDark');
          for (const [a, b] of [
            [bb, seat],
            [seat, head],
            [bb, [0, 0.72, 0.39]],
            [bb, [0, R, -0.54]],
            [[0, 0.84, -0.19], [0, R, -0.54]],
          ])
            M.tube([a, b], 0.016, 7);
          M.tube([[0, 0.95, 0.35], [0, 0.72, 0.4], [0, 0.5, 0.48], [0, R, 0.54]], 0.014, 7);
          M.mat('steel').tube([[0, 0.95, 0.35], [0, 1.02, 0.33]], 0.012, 6);
          M.tube(
            [[-0.25, 1.0, 0.24], [-0.2, 1.03, 0.31], [0, 1.03, 0.34], [0.2, 1.03, 0.31], [0.25, 1.0, 0.24]],
            0.011, 6
          );
          M.mat('leather');
          for (const s of [-1, 1])
            M.tube([[s * 0.25, 1.0, 0.24], [s * 0.27, 0.99, 0.19]], 0.016, 6);
          M.rbox(0.13, 0.05, 0.25, 0.02, 0, 0.93, -0.22, 0, 1);
          M.mat('steel').tube([[0, 0.9, -0.2], [0, 0.93, -0.2]], 0.012, 5);
          M.cyl(0.09, 0.09, 0.012, 16, 0.04, 0.32, -0.04);
          M.mat('ebony').tube([[0.08, 0.32, -0.04], [0.08, 0.2, 0.05], [0.12, 0.2, 0.05]], 0.009, 5);
          M.mat('steel').ball(0.035, 8, 0.05, 0.98, 0.31);
        })
      );
    },
    bench(M) {
      coarse(M, () => {
        M.mat('teak');
        for (const x of [-0.72, 0.72]) {
          M.box(0.06, 0.62, 0.06, x, 0, 0.22);
          M.at(x, 0, -0.22, 0, () => {
            M.box(0.06, 0.42, 0.06);
            M.at(0, 0.42, 0, 0, () => M.tilt(0, -0.14, () => M.box(0.06, 0.5, 0.05)));
          });
          M.box(0.07, 0.035, 0.56, x, 0.62, 0);
          M.box(0.05, 0.06, 0.4, x, 0.34, 0);
        }
        for (let i = 0; i < 5; i++) M.box(1.42, 0.028, 0.08, 0, 0.4, 0.21 - i * 0.098);
        M.at(0, 0.44, -0.23, 0, () =>
          M.tilt(0, -0.14, () => {
            M.box(1.42, 0.07, 0.035, 0, 0.4, 0);
            M.box(1.42, 0.05, 0.03, 0, 0.06, 0);
            for (let i = 0; i < 13; i++) M.box(0.045, 0.29, 0.02, -0.63 + i * 0.105, 0.11, 0, 'lrkf');
          })
        );
        M.mat('canvasStripe').at(-0.42, 0.44, -0.06, 0.2, () => M.tilt(0, -0.3, () => M.rbox(0.38, 0.36, 0.12, 0.055)));
      });
    },
    // Цветник: лицо в +z (к дорожке).
    bed(M, it) {
      const r = seeded(it.seed);
      M.mat('soil').box(it.w, 0.05, it.d, 0, 0, 0, 'lrtkf');
      hedgeRun(M, [[-it.w / 2 + 0.12, it.d / 2 - 0.13], [it.w / 2 - 0.12, it.d / 2 - 0.13]], 0.24, 0.3);
      const n = Math.round(it.w / 0.85);
      for (let i = 0; i < n; i++)
        shrub(
          M,
          -it.w / 2 + (it.w * (i + 0.5)) / n,
          -0.2 + 0.1 * r(),
          0.46,
          0.66 + 0.2 * r(),
          'leafRose',
          ['bloomWhite', 'bloomBlue', 'bloomWhite', 'bloomRose'][i % 4],
          it.seed + 3 + i * 3,
          44,
          30
        );
      flowers(
        M,
        q => [(q() - 0.5) * (it.w - 0.5), 0.27 + 0.1 * q()],
        60,
        0.26,
        ['bloomWhite', 'bloomLilac'],
        it.seed + 1,
        0.13
      );
    },
    espalier(M, it) {
      M.mat('bark').tube(
        [[0, 0, 0.1], [0, 1.2, 0.08], [0, 2.35, 0.08]],
        [0.03, 0.022, 0.012],
        7
      );
      const r = seeded(it.seed);
      for (const y of [0.85, 1.35, 1.85, 2.3])
        for (const s of [-1, 1]) {
          M.mat('bark').tube(
            [
              [0, y - 0.12, 0.08],
              [s * 0.3, y, 0.08],
              [(s * it.w) / 2, y + 0.02, 0.08],
            ],
            [0.016, 0.013, 0.007],
            5
          );
          crown(
            M,
            'leafCitrus',
            [s * 0.6, y + 0.05, 0.11],
            [0.56, 0.13, 0.07],
            30,
            0.17,
            it.seed + 20 + Math.round(y * 10) + s
          );
          M.mat('orange');
          for (let i = 0; i < 2; i++) M.ball(0.035, 6, s * (0.3 + 0.75 * r()), y - 0.03, 0.15, 1.2);
        }
    },
    bath(M) {
      M.mat('limestone').lathe(
        [
          [0.3, 0], [0.3, 0.07], [0.22, 0.1], [0.12, 0.18], [0.09, 0.45], [0.12, 0.7], [0.2, 0.78], [0.38, 0.86],
          [0.45, 0.93], [0.45, 0.97], [0.41, 0.97], [0.3, 0.9], [0, 0.88],
        ],
        30
      );
      M.mat('poolWater').lathe([[0.385, 0.945], [0, 0.945]], 24);
    },
    ringbed(M) {
      const p = r =>
        Array.from({ length: 22 }, (_, i) => [Math.sin((i / 22) * 2 * PI) * r, Math.cos((i / 22) * 2 * PI) * r]);
      hedgeRun(M, p(1.6), 0.24, 0.28, 0, true);
      M.mat('soil').lathe([[1.5, 0.03], [0.6, 0.03]], 30);
      M.mat('gravelPale').lathe([[0.62, 0.032], [0.28, 0.032]], 24);
      flowers(
        M,
        r => {
          const a = r() * 6.283,
            q = 0.75 + 0.68 * r();
          return [Math.sin(a) * q, Math.cos(a) * q];
        },
        130,
        0.34,
        ['bloomLilac', 'bloomWhite', 'bloomRose'],
        890,
        0.15
      );
    },
    border(M, it) {
      const n = 15,
        r = seeded(it.seed);
      for (let i = 0; i < n; i++) {
        const h = 0.8 + 0.5 * r();
        shrub(
          M,
          -it.w / 2 + (it.w * (i + 0.5)) / n,
          0.1 - 0.25 * (i & 1),
          0.62,
          h,
          i % 3 ? 'leafRose' : 'leafCitrus',
          [null, 'bloomRose', 'bloomWhite', 'bloomCoral', 'bloomWhite'][i % 5],
          it.seed + 5 + i * 3,
          46,
          26
        );
      }
    },
    post(M) {
      lampPost(M);
    },
  },
  lamps: [
    { id: 'pergola-lantern', pos: [PXC, 1.5, (POSTS[0] + POSTS[3]) / 2], color: [1, 0.76, 0.48], power: 1.0, r: 0.05 },
    ...[
      [15.35, 0.3], [15.35, -13.2],
    ].map(([x, z], i) => ({ id: 'side-lamp-' + i, pos: [x, 1.33, z], color: [1, 0.74, 0.44], power: 0.9, r: 0.05 })),
  ],
  views: [
    { id: 'side', title: 'Боковая дорожка', at: [16.6, 8.2], look: [16.1, 0.9, -8], sees: 'pergola' },
    { id: 'side-pergola', title: 'Под перголой', at: [16.35, -9.0], look: [17.2, 0.7, -2.0], sees: 'side-bench' },
    { id: 'side-area', title: 'Приямок', at: [13.18, 0.4], look: [13.18, -2.9, -6.2] },
  ],
  loci: [
    { id: 'side-1', title: 'Скамья под глицинией', at: [17.7, 0.25, -5.35], view: 'side-pergola' },
    { id: 'side-2', title: 'Птичья купальня', at: [20.6, 0.55, 4.4], view: 'side' },
  ],
};

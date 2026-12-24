// Подвал под кухней: два кирпичных свода на арочном ряду, у двери — полки с вареньем, яблоки, бочки.
// К западу пол доложен хранителями, каждый отметил мелом, докуда он дошёл; за последним краем — пустота.
// Координаты — мировые x, z; высота — от пола подвала. Вход — из приямка на боковой дорожке (src/rooms/side.js).
import { CELLAR, zoneById, FLOORS, DIM } from '../core/house.js';
import { part } from '../build/parts-moving.js';
import { Mesher } from '../build/mesher.js';
const PI = Math.PI,
  [X0r, ZS, X1, ZN] = zoneById.cellar.rect,
  X0 = CELLAR.edge,
  FY = FLOORS[3].y,
  H = FLOORS[3].ceiling - FY,
  D = CELLAR.door;
const ZC = (ZN + ZS) / 2,
  AR = 0.25,
  SPR = 2.5,
  IMP = 1.6; // ось арочного ряда, полутолщина ряда, пята сводов, импост арок
const PIERS = [4.25, 6.0, 8.0, 10.0],
  PW = 0.25; // столбы ряда (полуширина)
const MARKS = [10.3, 8.9, 7.3, 5.9, 4.75]; // мел хранителей: докуда был пол
const OPEN = 1.5; // дверь распахивается внутрь
void X0r;
void DIM;

/** Сегментный свод над пролётом [za, zb]: стрела RISE, пята SPR. Нормаль — внутрь, вниз. */
function vault(M, za, zb, x0, x1) {
  const half = (zb - za) / 2,
    rise = H - SPR,
    R = (half * half + rise * rise) / (2 * rise),
    zc = (za + zb) / 2,
    yc = H - R,
    a = Math.asin(half / R),
    arc = 2 * a * R;
  M.surface(
    (s, t) => {
      const q = -a + 2 * a * t;
      return [x0 + (x1 - x0) * s, yc + R * Math.cos(q), zc + R * Math.sin(q)];
    },
    Math.ceil((x1 - x0) / 0.3),
    Math.ceil(arc / 0.28),
    x1 - x0,
    arc
  );
  return { R, yc, zc, a };
}
/** Высота свода над точкой z пролёта (для люнетов торцевой стены). */
const vaultY = (v, z) => v.yc + Math.sqrt(Math.max(0, v.R * v.R - (z - v.zc) ** 2));

export default {
  zone: 'cellar',
  hidden: true,
  eye: 1.55,
  text: 'Подвал под кухней: два кирпичных свода, у двери — полки с вареньем и ящики яблок. Дальше пол голый, на нём меловые черты с инициалами и годами. За последней — край.',
  items: [
    { id: 'cellar-vaults', type: 'vaults', x: 0, z: 0, w: 0.1, d: 0.1, h: 0.1, solid: false },
    { id: 'cellar-void', type: 'void', x: 0, z: 0, w: 0.1, d: 0.1, h: 0.1, solid: false },
    { id: 'cellar-door', type: 'door', x: 0, z: 0, w: 0.1, d: 0.1, h: 0.1, solid: false },
    ...PIERS.map((x, i) => ({ id: 'cellar-pier-' + i, x, z: ZC, w: 0.5, d: 0.5, h: SPR })),
    {
      id: 'cellar-shelves',
      title: 'Полки с вареньем',
      type: 'shelves',
      x: 11.0,
      z: ZN - 0.22,
      ry: PI,
      w: 1.7,
      d: 0.42,
      h: 2.05,
    },
    {
      id: 'cellar-apples',
      title: 'Ящики с яблоками',
      type: 'apples',
      x: 11.45,
      z: -5.85,
      ry: -PI / 2,
      w: 1.25,
      d: 0.55,
      h: 0.62,
    },
    { id: 'cellar-barrels', title: 'Бочки', type: 'barrels', x: 10.55, z: ZS + 0.45, w: 1.9, d: 0.75, h: 1.0 },
    { id: 'cellar-chair', title: 'Стул у края', type: 'chair', x: 4.75, z: -3.1, ry: -PI / 2, w: 0.5, d: 0.5, h: 0.95 },
    { id: 'cellar-lantern', title: 'Фонарь', type: 'lantern', x: 4.85, z: -2.45, w: 0.24, d: 0.24, h: 0.42 },
    {
      id: 'cellar-hang',
      title: 'Фонарь под сводом',
      type: 'hang',
      x: 8.9,
      z: -2.86,
      w: 0.2,
      d: 0.2,
      h: 0.1,
      solid: false,
    },
    { id: 'cellar-rope', title: 'Бухта верёвки', type: 'rope', x: 4.6, z: -3.85, w: 0.6, d: 0.6, h: 0.2, solid: false },
    ...MARKS.map((mx, k) => ({
      id: 'cellar-mark-' + k,
      type: 'mark',
      k,
      mx,
      x: 0,
      z: 0,
      w: 0.1,
      d: 0.1,
      h: 0.01,
      solid: false,
    })), // координаты мировые: предмет стоит в нуле
  ],
  build: {
    vaults(M) {
      M.in('cellar', 'shell', () => {
        // пол: от края до восточной стены; к западу — кромка кладки над пустотой
        M.mat('cellarFloor').grid(
          [X0, 0, ZN],
          [1, 0, 0],
          [0, 0, -1],
          M.cuts(0, X1 - X0, [], 0.32),
          M.cuts(0, ZN - ZS, [], 0.32),
          null,
          [-X0, 0]
        );
        M.mat('rubble').quad([X0, -0.7, ZS], [X0, -0.7, ZN], [X0, 0, ZN], [X0, 0, ZS]);
        const r = (k => () => {
          k = (k * 16807) % 2147483647;
          return k / 2147483647;
        })(7301);
        for (let i = 0; i < 22; i++) {
          const z = ZS + 0.2 + (ZN - ZS - 0.4) * r(),
            w = 0.12 + 0.25 * r();
          M.mat(i % 3 ? 'cellarFloor' : 'rubble').box(
            0.08 + 0.18 * r(),
            0.06 + 0.12 * r(),
            w,
            X0 - 0.05 - 0.08 * r(),
            -0.12 - 0.3 * r(),
            z
          );
        }
        // стены: север и юг до пяты, восток — с дверью и люнетами
        M.mat('cellarBrick');
        M.quad([X1, 0, ZN], [X0, 0, ZN], [X0, SPR, ZN], [X1, SPR, ZN], 0.3);
        M.quad([X0, 0, ZS], [X1, 0, ZS], [X1, SPR, ZS], [X0, SPR, ZS], 0.3);
        M.at(X1, 0, 0, -PI / 2, () => {
          // местная x = z мира, нормаль −x
          const us = M.cuts(ZS, ZN, [D.z - D.w / 2, D.z + D.w / 2], 0.3),
            vs = M.cuts(0, SPR, [D.h], 0.3);
          M.grid([0, 0, 0], [1, 0, 0], [0, 1, 0], us, vs, (u, v) => Math.abs(u - D.z) < D.w / 2 && v < D.h);
        });
        const vN = vault(M.mat('cellarBrick'), ZC + AR, ZN, X0, X1),
          vS = vault(M, ZS, ZC - AR, X0, X1);
        // люнеты на восточной стене: под кривой свода
        for (const v of [vN, vS]) {
          const za = v.zc - v.R * Math.sin(v.a),
            zb = v.zc + v.R * Math.sin(v.a),
            n = 14;
          for (let i = 0; i < n; i++) {
            const z0 = za + ((zb - za) * i) / n,
              z1 = za + ((zb - za) * (i + 1)) / n;
            M.quad([X1, SPR, z0], [X1, SPR, z1], [X1, vaultY(v, z1), z1], [X1, vaultY(v, z0), z0], 0.5);
          }
        }
        // торец сводов и стен над пустотой: срез кладки толщиной в кирпич с половиной
        const T = 0.38;
        M.mat('rubble');
        for (const v of [vN, vS])
          M.surface(
            (s, t) => {
              const q = -v.a + 2 * v.a * s,
                rr = v.R + T * t;
              return [X0, v.yc + rr * Math.cos(q), v.zc + rr * Math.sin(q)];
            },
            12,
            2,
            1,
            1
          );
        M.quad([X0, 0, ZN + T], [X0, 0, ZN], [X0, SPR, ZN], [X0, SPR, ZN + T]);
        M.quad([X0, 0, ZS], [X0, 0, ZS - T], [X0, SPR, ZS - T], [X0, SPR, ZS]);
        // арочный ряд: столбы, импосты, арки, пазухи до пяты
        const bays = [
          [PIERS[0] + PW, PIERS[1] - PW],
          [PIERS[1] + PW, PIERS[2] - PW],
          [PIERS[2] + PW, PIERS[3] - PW],
          [PIERS[3] + PW, X1 - 0.35],
        ];
        for (const x of PIERS) {
          M.mat('cellarBrick').box(2 * PW, IMP, 2 * AR, x, 0, ZC, 'lrkf');
          M.mat('limestone').box(2 * PW + 0.12, 0.1, 2 * AR + 0.12, x, IMP, ZC, 'lrkfb');
        }
        M.mat('cellarBrick').box(0.35, IMP, 2 * AR, X1 - 0.175, 0, ZC, 'lkf');
        M.mat('limestone').box(0.41, 0.1, 2 * AR + 0.12, X1 - 0.205, IMP, ZC, 'lkfb');
        M.mat('cellarBrick').box(0.35, SPR - IMP - 0.1, 2 * AR, X1 - 0.175, IMP + 0.1, ZC, 'lkf');
        M.mat('cellarBrick').box(2 * PW, SPR - IMP - 0.1, 2 * AR, PIERS[0], IMP + 0.1, ZC, 'lkf');
        for (const [a, b] of bays) {
          const c = (a + b) / 2,
            rr = (b - a) / 2,
            y0 = IMP + 0.1,
            ay = x => y0 + Math.sqrt(Math.max(0, rr * rr - (x - c) ** 2));
          for (const [sz, side] of [[ZC + AR, 1], [ZC - AR, -1]])
            M.surface(
              (s, t) => {
                const x = side > 0 ? a + (b - a) * s : b - (b - a) * s,
                  yA = Math.min(ay(x), SPR);
                return [x, yA + (SPR - yA) * t, sz];
              },
              12,
              3,
              b - a,
              1
            );
          M.surface(
            (s, t) => {
              const q = PI * s,
                x = c + rr * Math.cos(q);
              return [x, Math.min(SPR, y0 + rr * Math.sin(q)), ZC + AR - 2 * AR * t];
            },
            14,
            2,
            PI * rr,
            2 * AR
          );
        }
        // откосы двери в фундаменте и перемычка
        M.mat('plinth');
        const za = D.z - D.w / 2,
          zb = D.z + D.w / 2,
          xo = DIM.halfX;
        M.quad([xo, 0, zb], [X1, 0, zb], [X1, D.h, zb], [xo, D.h, zb]);
        M.quad([X1, 0, za], [xo, 0, za], [xo, D.h, za], [X1, D.h, za]);
        M.quad([X1, D.h, zb], [X1, D.h, za], [xo, D.h, za], [xo, D.h, zb]);
        M.mat('cellarFloor').quad([X1, 0.001, zb], [xo, 0.001, zb], [xo, 0.001, za], [X1, 0.001, za]);
        // кованая скоба с фонарём у двери
        M.mat('iron').box(0.04, 0.04, 0.22, X1 - 0.11, 2.05, D.z + 0.78);
        M.tube([[X1 - 0.02, 2.0, D.z + 0.78], [X1 - 0.22, 2.04, D.z + 0.78]], 0.012, 5);
        lanternBody(M, X1 - 0.22, 1.78, D.z + 0.78, 0.2);
      });
    },
    // за краем: ящик без восточной грани, изнутри — почти чёрная даль с редкими точками
    void(M) {
      M.in('cellar', 'void', () => {
        const a = -11.5,
          b = X0 - 0.002,
          y0 = -26 - FY,
          y1 = -0.46 - FY,
          z0 = -9.2,
          z1 = 9.2;
        M.mat('void');
        M.quad([a, y0, z1], [a, y0, z0], [a, y1, z0], [a, y1, z1], 2);
        M.quad([b, y0, z1], [a, y0, z1], [a, y1, z1], [b, y1, z1], 2);
        M.quad([a, y0, z0], [b, y0, z0], [b, y1, z0], [a, y1, z0], 2);
        M.quad([a, y0, z1], [b, y0, z1], [b, y0, z0], [a, y0, z0], 2);
        M.quad([a, y1, z0], [b, y1, z0], [b, y1, z1], [a, y1, z1], 2);
      });
    },
    door(M) {
      const hz = D.z + D.w / 2 - 0.02,
        hx = X1 + 0.06;
      part(
        M,
        {
          id: 'cellar-door:0',
          zone: 'cellar',
          kind: 'door',
          door: 'cellar-door',
          pivot: [hx, FY, hz],
          axis: [0, 1, 0],
          closed: -OPEN,
        },
        () =>
          M.at(hx, 0, hz, OPEN, () => {
            const w = D.w - 0.04,
              h = D.h - 0.02;
            M.mat('woodDark');
            for (let i = 0; i < 6; i++) M.box(0.045, h, w / 6 - 0.004, 0, 0, -w / 12 - (i * w) / 6);
            for (const y of [0.3, h - 0.35]) M.box(0.06, 0.12, w - 0.04, -0.045, y, -w / 2);
            M.tube([[-0.06, 0.45, -0.05], [-0.06, h - 0.5, -w + 0.08]], 0.02, 5);
            M.mat('iron');
            for (const y of [0.25, h - 0.3]) M.box(0.012, 0.04, 0.42, 0.03, y, -0.21);
            M.cyl(0.03, 0.03, 0.02, 10, 0.04, 1.05, -w + 0.1);
            M.tube([[0.05, 1.08, -w + 0.1], [0.12, 1.0, -w + 0.1], [0.05, 0.92, -w + 0.1]], 0.008, 5);
          })
      );
    },
    shelves(M, it) {
      const w = it.w,
        d = it.d;
      M.mat('oak');
      for (const s of [-1, 1]) M.box(0.04, it.h, d, s * (w / 2 - 0.02), 0, 0);
      const ys = [0.12, 0.6, 1.08, 1.56, 2.0],
        r = (k => () => {
          k = (k * 48271) % 2147483647;
          return k / 2147483647;
        })(919);
      for (const y of ys) M.box(w - 0.08, 0.03, d, 0, y, 0);
      const fills = ['velvetRed', 'lemon', 'bread', 'leafRose', 'velvetRed', 'clothB'];
      for (let row = 0; row < 4; row++)
        for (let i = 0; i < 9; i++) {
          if (r() < 0.12) continue;
          const x = -w / 2 + 0.14 + (i * (w - 0.28)) / 8,
            z = (r() - 0.5) * 0.12,
            y = ys[row] + 0.03,
            hh = 0.16 + 0.06 * (row % 2),
            f = fills[Math.floor(r() * fills.length)];
          M.mat(f).cyl(0.048, 0.048, hh * 0.82, 10, x, y + 0.004, z);
          M.mat('glass').cyl(0.055, 0.055, hh, 12, x, y, z);
          M.mat(r() < 0.5 ? 'linen' : 'paper').cyl(0.062, 0.062, 0.03, 12, x, y + hh, z);
        }
    },
    apples(M) {
      const r = (k => () => {
        k = (k * 16807) % 2147483647;
        return k / 2147483647;
      })(311);
      for (const [x, y] of [[-0.32, 0], [0.32, 0], [0, 0.31]])
        M.at(x, y, 0, 0, () => {
          M.mat('oak');
          M.box(0.6, 0.02, 0.5, 0, 0, 0);
          for (const s of [-1, 1]) {
            M.box(0.02, 0.3, 0.5, s * 0.29, 0, 0);
            for (const yy of [0.04, 0.17]) M.box(0.58, 0.08, 0.02, 0, yy, s * 0.24);
          }
          for (let i = 0; i < 26; i++)
            M.mat(r() < 0.7 ? 'velvetRed' : 'lemon').ball(
              0.04,
              8,
              (r() - 0.5) * 0.48,
              0.24 + r() * 0.05,
              (r() - 0.5) * 0.38
            );
        });
    },
    barrels(M) {
      for (const x of [-0.5, 0.5])
        M.at(x, 0, 0, 0, () => {
          M.mat('woodDark');
          M.box(0.08, 0.16, 0.7, -0.28, 0, 0);
          M.box(0.08, 0.16, 0.7, 0.28, 0, 0);
          M.at(0, 0.48, 0, 0, () =>
            M.tilt(0, PI / 2, () => {
              M.mat('oak').lathe(
                [[0, -0.42], [0.27, -0.42], [0.31, -0.2], [0.33, 0], [0.31, 0.2], [0.27, 0.42], [0, 0.42]],
                18
              );
              M.mat('iron');
              for (const y of [-0.34, -0.1, 0.1, 0.34])
                M.cyl(
                  0.31 + 0.02 * (1 - Math.abs(y) * 2),
                  0.31 + 0.02 * (1 - Math.abs(y) * 2),
                  0.03,
                  18,
                  0,
                  y - 0.015,
                  0
                );
            })
          );
        });
    },
    chair(M) {
      M.mat('oak');
      for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]])
        M.box(0.035, 0.45, 0.035, x, 0, z);
      M.box(0.46, 0.035, 0.44, 0, 0.45, 0);
      for (const x of [-0.2, 0.2]) M.box(0.035, 0.48, 0.035, x, 0.48, -0.2);
      for (const y of [0.62, 0.78, 0.92]) M.box(0.42, 0.05, 0.022, 0, y, -0.2);
      M.box(0.42, 0.025, 0.025, 0, 0.14, 0.2);
      M.box(0.42, 0.025, 0.025, 0, 0.14, -0.2);
    },
    lantern(M) {
      lanternBody(M, 0, 0, 0, 0.32);
    },
    hang(M) {
      M.mat('iron');
      for (let i = 0; i < 9; i++)
        M.at(0, 2.42 + i * 0.1, 0, i % 2 ? PI / 2 : 0, () => {
          M.box(0.036, 0.1, 0.008, 0, 0, 0, 'lrkf');
        });
      lanternBody(M, 0, 2.06, 0, 0.36);
    },
    rope(M) {
      M.mat('rope');
      for (let i = 0; i < 6; i++)
        M.tube(
          Array.from({ length: 24 }, (_, k) => {
            const a = (k / 24) * 2 * PI,
              rr = 0.17 + 0.012 * i + 0.01 * Math.sin(a * 3);
            return [Math.cos(a) * rr, 0.018 + 0.026 * (i % 3) + 0.004 * Math.sin(a * 2 + i), Math.sin(a) * rr];
          }),
          0.014,
          5,
          true
        );
      M.tube([[0.2, 0.03, 0], [0.32, 0.02, 0.08], [0.45, 0.015, 0.05], [0.55, 0.015, 0.12]], 0.014, 5);
      M.mat('linen').ball(0.016, 6, 0.55, 0.016, 0.12);
    },
    mark(M, it) {
      M.in('cellar', 'shell', () => {
        const x = it.mx,
          w = 0.42,
          h = 0.004;
        M.mat('chalk' + it.k).quadUV(
          [x - w / 2, h, ZN - 0.1],
          [x + w / 2, h, ZN - 0.1],
          [x + w / 2, h, ZC + AR + 0.15],
          [x - w / 2, h, ZC + AR + 0.15],
          [[0, 1], [0, 0], [1, 0], [1, 1]]
        );
      });
    },
  },
  lamps: [
    { id: 'cellar-lamp', pos: [4.85, FY + 0.12, -2.45], color: [1, 0.72, 0.42], power: 3.4, r: 0.06 },
    { id: 'cellar-lamp-mid', pos: [8.9, FY + 2.17, -2.86], color: [1, 0.72, 0.42], power: 4.2, r: 0.07 },
    { id: 'cellar-lamp-door', pos: [X1 - 0.22, FY + 1.9, D.z + 0.78], color: [1, 0.72, 0.42], power: 4.6, r: 0.07 },
  ],
  views: [
    { id: 'cellar', title: 'Подвал', at: [10.5, -7.4], look: [4.2, FY + 1.0, -3.4] },
    { id: 'cellar-edge', title: 'Край', at: [5.6, -3.3], look: [-2, FY - 1.2, -3.4] },
  ],
  loci: [],
};
/** Фонарь: железная рамка, стёкла, огонёк. y — низ. */
export function lanternBody(M, x, y, z, h) {
  const w = h * 0.42;
  M.at(x, y, z, 0, () => {
    M.mat('iron').box(w + 0.02, 0.02, w + 0.02, 0, 0, 0);
    M.box(w + 0.02, 0.02, w + 0.02, 0, h * 0.74, 0);
    M.cyl(w * 0.5, 0.01, h * 0.18, 4, 0, h * 0.76, 0);
    M.tube([[0, h * 0.94, 0], [0, h * 1.02, 0]], 0.006, 4);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
      M.box(0.012, h * 0.74, 0.012, (a * w) / 2, 0, (b * w) / 2, 'lrkf');
    M.mat('glass').box(w, h * 0.72, w, 0, 0.02, 0, 'lrkf');
    M.mat('bulb').ball(h * 0.06, 8, 0, h * 0.3, 0, 1.6);
    M.mat('ivory').cyl(h * 0.06, h * 0.06, h * 0.22, 10, 0, 0.02, 0);
  });
}

/** Ряды, которыми пол подвала прирастает от полностью вспомненных дворцов (src/ui/main.js): плиты, стены, своды и пята арочного ряда,
 * у нового края — срез кладки и обломки. Мировые x, z; y — от пола подвала. Свет копируется движком с последнего запечённого ряда. */
export const ROW = 0.6,
  MAX_ROWS = 8;
/** Столбы арочного ряда в выросших рядах (для препятствий ходьбы): x центров, полуширина, ось ряда. */
export const grownPiers = n =>
  [PIERS[0] - 2, PIERS[0] - 4]
    .filter(x => x + PW > X0 - ROW * n)
    .map(x => ({ x0: Math.max(X0 - ROW * n, x - PW), x1: x + PW, z: ZC, hz: AR }));
export function cellarRows(n) {
  const M = new Mesher(),
    a = X0 - ROW * n,
    b = X0 + 0.001;
  if (n <= 0) return [];
  M.in('cellar', 'grown', () => {
    M.mat('cellarFloor').grid(
      [a, 0, ZN],
      [1, 0, 0],
      [0, 0, -1],
      M.cuts(0, b - a, [], 0.32),
      M.cuts(0, ZN - ZS, [], 0.32),
      null,
      [-a, 0]
    );
    M.mat('cellarBrick');
    M.quad([b, 0, ZN], [a, 0, ZN], [a, SPR, ZN], [b, SPR, ZN], 0.3);
    M.quad([a, 0, ZS], [b, 0, ZS], [b, SPR, ZS], [a, SPR, ZS], 0.3);
    const vN = vault(M, ZC + AR, ZN, a, b),
      vS = vault(M, ZS, ZC - AR, a, b);
    // арочный ряд продолжается: столбы через два метра, арки между ними; у края арка и столб срезаны
    const E = a,
      piers = [PIERS[0], PIERS[0] - 2, PIERS[0] - 4],
      y0 = IMP + 0.1;
    for (const x of piers.slice(1)) {
      const l = Math.max(E, x - PW),
        r = x + PW;
      if (r <= E) continue;
      M.mat('cellarBrick').box(r - l, IMP, 2 * AR, (l + r) / 2, 0, ZC, 'lrkf');
      M.mat('limestone').box(
        r - l + (l > x - PW ? 0.06 : 0.12),
        0.1,
        2 * AR + 0.12,
        (l + r) / 2 + (l > x - PW ? 0.03 : 0),
        IMP,
        ZC,
        'lrkfb'
      );
      if (l > x - PW) {
        M.mat('cellarBrick').box(r - l, SPR - y0, 2 * AR, (l + r) / 2, y0, ZC, 'kf');
        M.mat('rubble').quad([l, 0, ZC - AR], [l, 0, ZC + AR], [l, SPR, ZC + AR], [l, SPR, ZC - AR]);
      }
    }
    for (let k = 0; k < piers.length - 1; k++) {
      const pa = piers[k + 1] + PW,
        pb = piers[k] - PW;
      if (pb <= E) continue;
      const c = (pa + pb) / 2,
        rr = (pb - pa) / 2,
        xa = Math.max(E, pa),
        ay = x => y0 + Math.sqrt(Math.max(0, rr * rr - (x - c) ** 2));
      M.mat('cellarBrick');
      for (const [sz, side] of [[ZC + AR, 1], [ZC - AR, -1]])
        M.surface(
          (s2, t) => {
            const x = side > 0 ? xa + (pb - xa) * s2 : pb - (pb - xa) * s2,
              yA = Math.min(ay(x), SPR);
            return [x, yA + (SPR - yA) * t, sz];
          },
          12,
          3,
          pb - xa,
          1
        );
      const qm = Math.acos(Math.max(-1, Math.min(1, (xa - c) / rr)));
      M.surface(
        (s2, t) => {
          const q = qm * s2,
            x = c + rr * Math.cos(q);
          return [x, Math.min(SPR, y0 + rr * Math.sin(q)), ZC + AR - 2 * AR * t];
        },
        14,
        2,
        qm * rr,
        2 * AR
      );
      if (xa > pa) {
        const yc = Math.min(SPR, ay(xa));
        M.mat('rubble').quad([xa, yc, ZC - AR], [xa, yc, ZC + AR], [xa, SPR, ZC + AR], [xa, SPR, ZC - AR]);
      } // срез пазухи у края
    }
    // новый край: срез пола, сводов и стен, обломки
    M.mat('rubble').quad([a, -0.7, ZS], [a, -0.7, ZN], [a, 0, ZN], [a, 0, ZS]);
    const T = 0.38;
    for (const v of [vN, vS])
      M.surface(
        (s2, t) => {
          const q = -v.a + 2 * v.a * s2,
            rr = v.R + T * t;
          return [a, v.yc + rr * Math.cos(q), v.zc + rr * Math.sin(q)];
        },
        12,
        2,
        1,
        1
      );
    M.quad([a, 0, ZN + T], [a, 0, ZN], [a, SPR, ZN], [a, SPR, ZN + T]);
    M.quad([a, 0, ZS], [a, 0, ZS - T], [a, SPR, ZS - T], [a, SPR, ZS]);
    const r = (k => () => {
      k = (k * 16807) % 2147483647;
      return k / 2147483647;
    })(7301 + n);
    for (let i = 0; i < 16; i++) {
      const z = ZS + 0.2 + (ZN - ZS - 0.4) * r();
      M.mat(i % 3 ? 'cellarFloor' : 'rubble').box(
        0.08 + 0.18 * r(),
        0.06 + 0.12 * r(),
        0.12 + 0.25 * r(),
        a - 0.05 - 0.08 * r(),
        -0.12 - 0.3 * r(),
        z
      );
    }
  });
  return M.finish().batches;
}
/** Где черта k-го выросшего ряда: середина ряда, поперёк северного пролёта. */
export const rowMark = k => ({ x: X0 - ROW * (k + 0.5), z0: ZC + AR + 0.15, z1: ZN - 0.1, y: FY + 0.004 });

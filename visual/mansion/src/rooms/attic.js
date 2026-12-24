// Чердак: под стропилами — телескоп в нише, граммофон, кресло-качалка, сундуки, конь на полозьях и макет самой виллы.
import { borrow, bookWall, recolor } from './cases.js';
import { chandelier, framed } from '../build/parts.js';
import { part } from '../build/parts-moving.js';
import { soft, cloth, book } from './bedroom.js';
import { slab } from './dining.js';
import { horse } from './decor.js';
import study from './study.js';
const PI = Math.PI,
  T = PI / 2,
  UP = 7.2;
void cloth;
void framed;
export default {
  zone: 'attic',
  eye: 1.3,
  text: 'Стропила, сундуки и вещи, с которыми не решились расстаться. В нише правого слухового окна стоит телескоп, у левого можно читать. Граммофон ещё играет.',
  items: [
    {
      id: 'attic-telescope',
      title: 'Телескоп',
      type: 'telescope',
      x: 5.9,
      z: 6.55,
      ry: 0,
      w: 0.8,
      d: 0.9,
      h: 1.65,
      round: true,
    },
    {
      id: 'attic-armchair',
      title: 'Кресло у слухового окна',
      type: 'armchair',
      x: -5.9,
      z: 6.55,
      ry: PI,
      w: 0.84,
      d: 0.86,
      h: 1.02,
    },
    { id: 'attic-rug', type: 'rug', x: -1.6, z: 0.9, w: 3.9, d: 2.9, h: 0.012, solid: false },
    { id: 'attic-rocker', title: 'Кресло-качалка', type: 'rocker', x: -2.7, z: 1.5, ry: 2.1, w: 0.62, d: 0.95, h: 1.1 },
    {
      id: 'attic-gramophone',
      title: 'Граммофон',
      type: 'gramophone',
      x: -0.9,
      z: 2.35,
      ry: PI + 0.5,
      w: 0.62,
      d: 0.62,
      h: 1.5,
      round: true,
    },
    { id: 'attic-books', title: 'Старые книги', type: 'case', x: 0.2, z: -5.28, w: 2.8, d: 0.38, h: 1.72, seed: 77 },
    {
      id: 'attic-trunk-a',
      title: 'Большой сундук',
      type: 'trunk',
      x: -6.85,
      z: -2.6,
      ry: T,
      w: 1.15,
      d: 0.62,
      h: 0.62,
    },
    {
      id: 'attic-trunk-b',
      title: 'Дорожные чемоданы',
      type: 'cases',
      x: -6.9,
      z: -4.35,
      ry: T,
      w: 0.95,
      d: 0.6,
      h: 0.85,
    },
    {
      id: 'attic-horse',
      title: 'Конь на полозьях',
      type: 'rockhorse',
      x: -3.9,
      z: -3.6,
      ry: -0.5,
      w: 1.25,
      d: 0.44,
      h: 1.25,
    },
    { id: 'attic-model', title: 'Макет виллы', type: 'model', x: 1.9, z: -2.3, ry: 0, w: 1.5, d: 1.15, h: 1.45 },
    {
      id: 'attic-ghost',
      title: 'Кресло под чехлом',
      type: 'covered',
      x: 6.3,
      z: -4.2,
      ry: -0.6,
      w: 0.95,
      d: 0.95,
      h: 1.05,
    },
    { id: 'attic-frames', title: 'Картины у стены', type: 'frames', x: 3.3, z: -5.25, w: 1.4, d: 0.4, h: 1.1 },
    { id: 'attic-easel', title: 'Мольберт', type: 'easel', x: -4.3, z: 4.35, ry: PI - 0.5, w: 0.75, d: 0.7, h: 1.72 },
    { id: 'attic-crates', title: 'Ящики', type: 'crates', x: 6.75, z: -1.5, ry: -T, w: 1.5, d: 0.75, h: 1.12 },
    { id: 'attic-rolls', title: 'Свёрнутые ковры', type: 'rolls', x: -2.6, z: -5.1, w: 1.9, d: 0.6, h: 0.55 },
    {
      id: 'attic-cage',
      title: 'Птичья клетка на столике',
      type: 'cage',
      x: -6.95,
      z: 0.6,
      w: 0.56,
      d: 0.56,
      h: 1.45,
      round: true,
    },
    { id: 'attic-screen', title: 'Ширма', type: 'screen', x: -6.2, z: 3.9, ry: 1.1, w: 1.5, d: 0.4, h: 1.65 },
    {
      id: 'attic-lantern-w',
      title: 'Фонарь у кресла',
      type: 'lantern',
      x: -5.2,
      z: 2.4,
      y: 1.2,
      w: 0.6,
      d: 0.6,
      h: 1.1,
      solid: false,
    },
    {
      id: 'attic-lantern',
      title: 'Фонарь',
      type: 'lantern',
      x: -1.0,
      z: 0,
      y: 1.5,
      w: 0.6,
      d: 0.6,
      h: 1.75,
      solid: false,
    },
    {
      id: 'attic-lantern-e',
      title: 'Фонарь у телескопа',
      type: 'lantern',
      x: 3.12,
      z: 3.6,
      y: 1.35,
      w: 0.6,
      d: 0.6,
      h: 1.1,
      solid: false,
    },
  ],
  build: {
    telescope: study.build.telescope,
    armchair: borrow('armchair', { velvetBlue: 'clothB' }),
    rug: study.build.rug,
    case(M, it) {
      bookWall(M, it, it.seed, 'wood');
    },
    rocker(M) {
      M.mat('oak');
      for (const s of [-1, 1]) {
        const x = s * 0.25;
        M.tube(
          Array.from({ length: 9 }, (_, i) => {
            const t = (i / 8) * 2 - 1;
            return [x, 0.02 + 0.09 * t * t, 0.03 + t * 0.44];
          }),
          0.017,
          6
        );
        for (const [z, y] of [[0.22, 0.4], [-0.2, 0.4]])
          M.tube([[x, 0.05, z * 1.1], [x, y, z]], 0.016, 6);
        M.tube(
          [[x, 0.42, -0.2], [x * 0.96, 0.8, -0.33], [x * 0.9, 1.08, -0.42]],
          [0.018, 0.016, 0.014],
          6
        );
        M.tube(
          [[x * 0.98, 0.64, -0.27], [x * 1.1, 0.65, 0], [x * 1.1, 0.63, 0.2]],
          [0.014, 0.02, 0.022],
          6
        );
        M.tube([[x * 1.08, 0.63, 0.15], [x, 0.42, 0.2]], 0.012, 6);
      }
      M.mat('wickerPale').box(0.5, 0.03, 0.46, 0, 0.4, 0);
      M.at(0, 0.45, -0.22, 0, () => M.tilt(0, -0.32, () => M.box(0.45, 0.6, 0.02)));
      M.mat('oak').tube([[-0.24, 1.08, -0.42], [0, 1.11, -0.43], [0.24, 1.08, -0.42]], 0.02, 6);
      recolor(M, {}, () => soft(M.mat('clothB'), 0.44, 0.06, 0.4, 0.025, 0, 0.43, 0.02, 0.015));
    },
    // Ящик с пластинкой и рупором; диск — подвижная деталь.
    gramophone(M, it) {
      M.mat('woodDark').lathe([[0, 0], [0.2, 0], [0.18, 0.03], [0.035, 0.07], [0.03, 0.55], [0.06, 0.62]], 14);
      slab(M, 0.6, 0.6, 0.66, 0.03);
      M.box(0.42, 0.15, 0.42, 0, 0.66, 0);
      M.box(0.45, 0.02, 0.45, 0, 0.81, 0);
      M.mat('gold').tube([[0.21, 0.74, 0], [0.27, 0.74, 0], [0.27, 0.8, 0], [0.31, 0.8, 0]], 0.007, 6);
      part(
        M,
        { id: 'gramophone-disc', zone: 'attic', kind: 'disc', pivot: [it.x, UP + 0.84, it.z], axis: [0, 1, 0] },
        () => {
          M.mat('ebony').lathe(
            [[0.02, 0.012], [0.15, 0.012], [0.15, 0.006], [0, 0.006]].reverse(),
            30,
            0,
            0.83,
            0
          );
          M.mat('velvetRed').lathe([[0.05, 0.0135], [0, 0.0135]], 18, 0, 0.83, 0);
          M.mat('paper').box(0.03, 0.0008, 0.006, 0.03, 0.8438, 0, 't', 1);
        }
      );
      M.mat('gold');
      M.tube([[0.12, 0.9, 0.1], [0.15, 0.9, -0.05], [0.1, 0.92, -0.16], [0, 0.95, -0.19]], 0.011, 7);
      M.cyl(0.026, 0.026, 0.02, 12, 0.11, 0.85, 0.11);
      M.at(0, 0.94, -0.19, 0, () =>
        M.tilt(0, 0.62, () =>
          M.surface(
            (s, t) => {
              const a = s * 2 * PI,
                r = 0.02 + 0.27 * Math.max(0, t) ** 2.4 * (1 + 0.05 * Math.cos(a * 8) * t),
                y = 0.52 * t;
              return [Math.sin(a) * r, y, -Math.cos(a) * r];
            },
            40,
            12
          )
        )
      );
      M.mat('goldIn').at(0, 0.94, -0.19, 0, () =>
        M.tilt(0, 0.62, () =>
          M.surface(
            (s, t) => {
              const a = s * 2 * PI,
                r = 0.017 + 0.27 * Math.max(0, t) ** 2.4 * (1 + 0.05 * Math.cos(a * 8) * t),
                y = 0.52 * t;
              return [Math.sin(a) * r, y, Math.cos(a) * r];
            },
            40,
            12
          )
        )
      );
    },
    trunk(M, { w, d }) {
      M.mat('leather').box(w, 0.4, d, 0, 0.03, 0);
      M.surface(
        (s, t) => {
          const a = PI * t;
          return [(s - 0.5) * w, 0.43 + 0.19 * Math.sin(a), (d / 2) * Math.cos(a)];
        },
        4,
        10,
        w,
        1
      );
      for (const s of [-1, 1])
        M.surface(
          (a, t) => {
            const q = PI * (s > 0 ? 1 - a : a);
            return [(s * w) / 2, 0.43 + 0.19 * Math.sin(q) * t, (-d / 2) * Math.cos(q) * t];
          },
          12,
          2
        );
      M.mat('wood');
      for (const x of [-0.36, 0, 0.36]) {
        M.box(0.05, 0.4, 0.012, x * w, 0.03, d / 2 + 0.005, 'lrf');
        M.surface(
          (s, t) => {
            const a = PI * t;
            return [x * w + (s - 0.5) * 0.05, 0.43 + 0.202 * Math.sin(a), (d / 2 + 0.012) * Math.cos(a)];
          },
          1,
          10
        );
      }
      M.mat('gold').box(0.09, 0.1, 0.02, 0, 0.36, d / 2 + 0.012);
      for (const s of [-1, 1])
        M.tube(
          [
            [s * (w / 2 + 0.005), 0.3, -0.08],
            [s * (w / 2 + 0.04), 0.25, 0],
            [s * (w / 2 + 0.005), 0.3, 0.08],
          ],
          0.009,
          5
        );
    },
    cases(M) {
      for (const [w, h, d, y, r, m] of [
        [0.9, 0.24, 0.55, 0, 0.03, 'clothD'],
        [0.8, 0.2, 0.48, 0.24, -0.08, 'leather'],
        [0.62, 0.17, 0.4, 0.44, 0.12, 'clothA'],
      ])
        M.at(0, y, 0, r, () => {
          soft(M.mat(m), w, h - 0.01, d, 0.02);
          M.mat('woodDark');
          for (const x of [-0.28, 0.28]) M.box(0.035, h - 0.004, 0.006, x * w, 0, d / 2, 'lrf', 1);
          M.mat('gold');
          for (const x of [-0.28, 0.28]) M.box(0.045, 0.03, 0.01, x * w, h * 0.5, d / 2 + 0.003);
          M.tube([[-0.07, h * 0.62, d / 2], [0, h * 0.55, d / 2 + 0.03], [0.07, h * 0.62, d / 2]], 0.007, 5);
        });
      M.at(0.02, 0.61, 0, -0.2, () => {
        M.mat('clothC').lathe([[0.17, 0], [0.18, 0.01], [0.17, 0.02], [0.1, 0.022]], 24);
        M.lathe([[0.1, 0.02], [0.095, 0.12], [0.06, 0.13], [0, 0.125]], 20);
        M.mat('clothA').lathe([[0.102, 0.022], [0.1, 0.05]], 20);
      });
    },
    rockhorse(M, it) {
      part(
        M,
        {
          id: 'rockhorse',
          zone: 'attic',
          kind: 'rock',
          pivot: [it.x, UP + 0.9, it.z],
          axis: [-Math.sin(-it.ry), 0, Math.cos(it.ry)],
        },
        () => {
          horse(M, 'oak', 0.92, 0, 0.14, 0);
          M.mat('velvetRed');
          M.surface(
            (s, t) => {
              const a = -1.5 + 3 * t;
              return [(s - 0.5) * 0.26 - 0.02, 0.69 + 0.155 * Math.cos(a), 0.155 * Math.sin(a)];
            },
            4,
            12
          );
          M.mat('clothE');
          for (let i = 0; i < 9; i++) {
            const t = i / 8;
            M.tube(
              [
                [0.24 + 0.2 * t, 0.86 + 0.26 * t, 0],
                [0.18 + 0.19 * t, 0.86 + 0.24 * t, 0.05 * (i % 2 ? 1 : -1)],
                [0.16 + 0.19 * t, 0.77 + 0.24 * t, 0.07 * (i % 2 ? 1 : -1)],
              ],
              [0.03, 0.026, 0.008],
              5
            );
          }
          M.mat('woodDark');
          for (const s of [-1, 1]) {
            M.tube(
              Array.from({ length: 11 }, (_, i) => {
                const t = (i / 10) * 2 - 1;
                return [t * 0.6, 0.025 + 0.13 * t * t, s * 0.13];
              }),
              0.022,
              6
            );
          }
          for (const x of [-0.33, 0.28]) M.box(0.05, 0.03, 0.3, x, 0.09, 0);
        }
      );
    },
    // Макет: 1 : 24, та же раскладка окон, фронтон и вальма.
    model(M) {
      M.mat('oak');
      slab(M, 1.5, 1.15, 0.72, 0.04);
      for (const x of [-0.66, 0.66]) for (const z of [-0.48, 0.48]) M.box(0.06, 0.68, 0.06, x, 0, z, 'lrkf');
      M.mat('felt').box(1.42, 0.004, 1.07, 0, 0.72, 0, 't');
      M.at(0, 0.755, 0, 0, () => {
        M.mat('stucco').box(1.04, 0.3, 0.78);
        M.mat('limestone').box(1.06, 0.03, 0.8, 0, -0.03, 0);
        M.box(1.08, 0.02, 0.82, 0, 0.298, 0);
        M.mat('roof');
        const X = 0.545,
          Z = 0.415,
          y = 0.318,
          r = 0.15,
          q = X - Z;
        M.quad([-X, y, Z], [X, y, Z], [q, y + r, 0], [-q, y + r, 0]);
        M.quad([X, y, -Z], [-X, y, -Z], [-q, y + r, 0], [q, y + r, 0]);
        M.tri([X, y, Z], [X, y, -Z], [q, y + r, 0]);
        M.tri([-X, y, -Z], [-X, y, Z], [-q, y + r, 0]);
        M.mat('ebony');
        for (const f of [0, 1])
          for (const x of [-9.9, -5.9, -2.4, 2.4, 5.9, 9.9])
            for (const s of [-1, 1])
              M.box(0.052, 0.085, 0.003, x / 24, 0.035 + f * 0.145, s * 0.391, s > 0 ? 'f' : 'k', 1);
        for (const f of [0, 1])
          for (const z of [-6.4, -2.6, 1.9, 7.1])
            for (const s of [-1, 1])
              M.box(0.003, 0.085, 0.052, s * 0.521, 0.035 + f * 0.145, z / 24, s > 0 ? 'r' : 'l', 1);
        M.mat('woodDark').box(0.08, 0.1, 0.004, 0, 0.0, 0.391, 'f', 1);
        M.mat('limestone');
        for (const x of [-3.7, -1.35, 1.35, 3.7]) M.cyl(0.014, 0.012, 0.273, 9, x / 24, 0, 0.49);
        M.box(0.36, 0.045, 0.12, 0, 0.273, 0.45);
        M.box(0.39, 0.02, 0.15, 0, -0.03, 0.46);
        M.mat('stucco').tri([-0.18, 0.318, 0.505], [0.18, 0.318, 0.505], [0, 0.382, 0.505]);
        M.mat('roof');
        M.quad([0.19, 0.316, 0.515], [0.19, 0.316, 0.36], [0, 0.388, 0.25], [0, 0.388, 0.515], 1);
        M.quad([-0.19, 0.316, 0.36], [-0.19, 0.316, 0.515], [0, 0.388, 0.515], [0, 0.388, 0.25], 1);
      });
    },
    easel(M) {
      M.mat('oak');
      for (const s of [-1, 1])
        M.tube([[s * 0.34, 0, 0.18], [s * 0.2, 0.9, 0.02], [s * 0.07, 1.7, -0.1]], 0.016, 6);
      M.tube([[0, 0, -0.33], [0, 0.85, -0.2], [0, 1.62, -0.1]], 0.015, 6);
      M.box(0.66, 0.03, 0.06, 0, 0.72, 0.08);
      M.at(0, 0.75, 0.075, 0, () =>
        M.tilt(0, -0.15, () => {
          M.mat('paintingE');
          const B = M.batch(),
            k = B.uv.length;
          M.grid([-0.36, 0, 0.012], [1, 0, 0], [0, 1, 0], M.cuts(0, 0.72), M.cuts(0, 0.51));
          for (let i = k; i < B.uv.length; i += 2) {
            B.uv[i] /= 0.72;
            B.uv[i + 1] /= 0.51;
          }
          M.mat('linen').box(0.72, 0.51, 0.02, 0, 0, 0, 'lrtbk');
        })
      );
    },
    crates(M) {
      const crate = (w, h, d) => {
        M.mat('oak').box(w - 0.02, h - 0.02, d - 0.02, 0, 0.01, 0);
        for (const x of [-1, 1])
          for (const s of [-1, 1])
            M.box(0.06, h, 0.012, x * (w / 2 - 0.03), 0, s * (d / 2 - 0.004), s > 0 ? 'lrtf' : 'lrtk', 1);
        for (const y of [0, h - 0.06])
          for (const s of [-1, 1]) M.box(w - 0.12, 0.06, 0.012, 0, y, s * (d / 2 - 0.004), s > 0 ? 'tbf' : 'tbk', 1);
      };
      M.at(-0.36, 0, 0, 0.05, () => crate(0.7, 0.56, 0.6));
      M.at(0.38, 0, 0.02, -0.06, () => crate(0.66, 0.46, 0.58));
      M.at(-0.3, 0.56, 0, -0.12, () => crate(0.56, 0.42, 0.5));
      M.mat('clothE');
      M.at(0.38, 0.46, 0.02, 0.2, () => {
        soft(M, 0.44, 0.09, 0.36, 0.03);
        soft(M.mat('clothB'), 0.4, 0.07, 0.34, 0.03, 0.01, 0.09, 0);
      });
      M.at(-0.3, 0.98, 0, 0.5, () => {
        M.mat('gold').lathe(
          [[0, 0], [0.06, 0], [0.055, 0.015], [0.015, 0.03], [0.013, 0.11], [0.03, 0.13], [0, 0.13]],
          14
        );
      });
    },
    rolls(M) {
      for (const [m, r, y, z, L] of [
        ['clothB', 0.14, 0.14, -0.13, 1.8],
        ['clothD', 0.13, 0.13, 0.15, 1.65],
        ['clothC', 0.12, 0.35, 0.0, 1.5],
      ]) {
        M.mat(m).at(-L / 2, y, z, 0, () =>
          M.tilt(2, -T, () =>
            M.lathe([[0, 0], [r * 0.3, 0.001], [r, 0], [r, L], [r * 0.3, L - 0.001], [0, L]], 18)
          )
        );
        M.mat('oak');
        for (const s of [-0.3, 0.3])
          M.tube(
            Array.from({ length: 13 }, (_, i) => {
              const a = (i / 12) * 2 * PI;
              return [s * L, y + Math.cos(a) * (r + 0.004), z + Math.sin(a) * (r + 0.004)];
            }),
            0.006,
            4
          );
      }
    },
    cage(M) {
      M.mat('woodDark').lathe(
        [[0, 0], [0.17, 0], [0.15, 0.03], [0.03, 0.07], [0.028, 0.6], [0.26, 0.66], [0.26, 0.69], [0, 0.69]],
        20
      );
      M.mat('gold').lathe([[0, 0.7], [0.22, 0.7], [0.22, 0.75], [0.21, 0.75], [0.21, 0.715], [0, 0.715]], 24);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * 2 * PI,
          c = Math.sin(a),
          s = Math.cos(a);
        M.tube(
          [
            [c * 0.215, 0.74, s * 0.215], [c * 0.215, 1.12, s * 0.215], [c * 0.17, 1.27, s * 0.17],
            [c * 0.07, 1.36, s * 0.07], [0, 1.38, 0],
          ],
          0.0028,
          4
        );
      }
      for (const y of [0.92, 1.12])
        M.tube(
          Array.from({ length: 19 }, (_, i) => {
            const a = (i / 18) * 2 * PI;
            return [Math.sin(a) * 0.216, y, Math.cos(a) * 0.216];
          }),
          0.004,
          4
        );
      M.tube([[-0.21, 0.98, 0], [0, 0.96, 0], [0.21, 0.98, 0]], 0.005, 5);
      M.ball(0.018, 8, 0, 1.395, 0);
      M.tube(
        Array.from({ length: 11 }, (_, i) => {
          const a = (i / 10) * 2 * PI;
          return [Math.sin(a) * 0.028, 1.44 + Math.cos(a) * 0.028, 0];
        }),
        0.0035,
        4
      );
    },
    screen(M) {
      for (let i = 0; i < 3; i++)
        M.at(-0.47 + i * 0.47, 0, 0, i % 2 ? 0.5 : -0.5, () => {
          M.mat('woodDark');
          for (const s of [-1, 1]) M.box(0.03, 1.63, 0.03, s * 0.235, 0, 0, 'lrtkf');
          for (const y of [0.1, 0.78, 1.56]) M.box(0.44, 0.04, 0.026, 0, y, 0);
          M.mat('canvasStripe').box(0.44, 0.64, 0.008, 0, 0.14, 0, 'kf');
          M.box(0.44, 0.74, 0.008, 0, 0.82, 0, 'kf');
        });
    },
    covered(M) {
      M.mat('bedSheet').surface(
        (s, t) => {
          const a = s * 2 * PI,
            q = 1 - t,
            back = Math.max(0, -Math.cos(a)) ** 0.7,
            H = 0.62 + 0.4 * back,
            r0 = 0.42 * Math.min(1, q * 1.9),
            drop = Math.max(0, q - 0.52) / 0.48,
            f = 1 + 0.07 * drop * Math.sin(a * 11 + 1) + 0.05 * drop * Math.sin(a * 5);
          return [
            Math.sin(a) * Math.max(0.0005, r0 + 0.045 * drop) * f,
            0.015 + (H + 0.02 * Math.sin(a * 3)) * (1 - drop) * (q < 0.52 ? 1 - 0.12 * (1 - q / 0.52) * back : 1),
            Math.cos(a) * Math.max(0.0005, r0 + 0.045 * drop) * f,
          ];
        },
        60,
        22,
        1.4,
        1.2
      );
    },
    frames(M) {
      for (const [w, h, z, x, m, r] of [
        [0.9, 0.66, -0.06, -0.12, 'paintingB', 0.16],
        [0.6, 0.78, 0.06, 0.32, 'painting', 0.2],
      ])
        M.at(x, 0.0, z, 0, () =>
          M.tilt(0, -r, () => {
            M.at(0, h / 2 + 0.09, 0, 0, () => framed(M, w, h, m, 'wood', 0.07));
          })
        );
      M.at(-0.45, 0, 0.12, 0.3, () => {
        for (let i = 0; i < 4; i++)
          M.at(0, i * 0.045, 0, i * 0.4 - 0.5, () => book(M, 'book' + (1 + i), 0.24, 0.043, 0.17));
      });
    },
    lantern(M, it) {
      M.at(0, it.h, 0, 0, () => chandelier(M, 0.26, 4, it.h - 0.62));
    },
  },
  lamps: [
    { id: 'attic-lamp', pos: [-1.0, UP + 2.02, 0], color: [1, 0.74, 0.46], power: 6.5, r: 0.25 },
    { id: 'attic-lamp-e', pos: [3.12, UP + 1.88, 3.6], color: [1, 0.74, 0.46], power: 5, r: 0.2 },
    { id: 'attic-lamp-w', pos: [-5.2, UP + 1.72, 2.4], color: [1, 0.74, 0.46], power: 4, r: 0.2 },
  ],
  views: [
    { id: 'attic', title: 'Чердак', at: [3.2, 1.0], look: [-3.6, UP + 1.0, -0.6], sees: 'attic-gramophone' },
    { id: 'attic-window', title: 'Телескоп', at: [5.75, 4.1], look: [5.95, UP + 1.45, 7.4], sees: 'attic-telescope' },
    { id: 'attic-west', title: 'Сундуки и конь', at: [-3.4, 0.0], look: [-5.9, UP + 0.6, -4.2], sees: 'attic-trunk-a' },
  ],
  loci: [
    { id: 'attic-1', title: 'Макет виллы', at: [1.9, UP + 1.55, -2.3], view: 'attic' },
    { id: 'attic-2', title: 'Телескоп', at: [5.9, UP + 1.85, 6.2], view: 'attic-window' },
    { id: 'attic-3', title: 'Граммофон', at: [-0.9, UP + 1.65, 2.2], view: 'attic' },
    { id: 'attic-4', title: 'Конь на полозьях', at: [-3.9, UP + 1.45, -3.5], view: 'attic-west' },
    { id: 'attic-5', title: 'Большой сундук', at: [-6.7, UP + 0.95, -2.6], view: 'attic-west' },
  ],
};

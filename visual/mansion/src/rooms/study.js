// Кабинет: письменный стол лицом к двери, карта за спиной, машинка у южных окон, винтовая лестница на чердак.
// Фигуры на доске и лист в машинке ставит движок: ими играют и на ней печатают.
import { chandelier, framed, curtains } from '../build/parts.js';
import { bookWall, borrow, recolor } from './cases.js';
import { book, dado, lampShade, soft } from './bedroom.js';
import { slab } from './dining.js';
import { openBook } from './library.js';
const T = Math.PI / 2,
  UP = 3.6,
  windowsOf = [[9.9, 8.925, Math.PI], [5.9, 8.925, Math.PI], [12.05, 1.9, -T], [12.05, 7.1, -T]];
/** Колпачок клавиши: диск с буквой из атласа typeKeys (10 × 4, ряд 0 — ближний). */
function keyCap(M, x, y, z, R, col, row) {
  const b = M.mat('typeKeys').batch(),
    n = [0, 1, 0],
    cu = (col + 0.5) / 10,
    cv = 1 - (row + 0.5) / 4,
    c = M.v(b, [x, y, z], n, cu, cv),
    ring = [];
  for (let k = 0; k <= 12; k++) {
    const a = (k / 12) * 2 * Math.PI;
    ring.push(
      M.v(
        b,
        [x + Math.cos(a) * R, y, z - Math.sin(a) * R],
        n,
        cu + (Math.cos(a) * 0.48) / 10,
        cv + (Math.sin(a) * 0.48) / 4
      )
    );
  }
  for (let k = 0; k < 12; k++) b.idx.push(c, ring[k], ring[k + 1]);
}
export default {
  zone: 'study',
  eye: 1.4,
  text: 'Стол стоит лицом к двери, за спиной хозяина — старая карта. У южных окон чертят и печатают на машинке, у восточного играют в шахматы, а винтовая лестница ведёт на чердак.',
  items: [
    { id: 'study-case-1', title: 'Книжный шкаф', type: 'case', x: 6.75, z: 0.31, w: 2.7, d: 0.4, h: 2.9, seed: 31 },
    { id: 'study-case-2', title: 'Книжный шкаф', type: 'case', x: 9.5, z: 0.31, w: 2.7, d: 0.4, h: 2.9, seed: 32 },
    { id: 'study-rug', type: 'rug', x: 8.3, z: 4.5, w: 4.4, d: 3.2, h: 0.012, solid: false },
    { id: 'study-desk', title: 'Письменный стол', type: 'desk', x: 8.7, z: 4.5, ry: T, w: 1.9, d: 0.95, h: 0.78 },
    { id: 'study-seat', title: 'Рабочее кресло', type: 'seat', x: 9.75, z: 4.5, ry: -T, w: 0.84, d: 0.86, h: 1.02 },
    ...[3.75, 5.25].map((z, i) => ({
      id: 'study-guest-' + i,
      title: 'Стул посетителя',
      type: 'chair',
      x: 7.55,
      z,
      ry: T,
      w: 0.46,
      d: 0.5,
      h: 0.94,
    })),
    {
      id: 'study-map',
      title: 'Карта полушария',
      type: 'map',
      x: 12.01,
      z: 4.5,
      y: 1.15,
      ry: -T,
      w: 2.0,
      d: 0.07,
      h: 1.35,
    },
    {
      id: 'study-sofa',
      title: 'Кожаный диван',
      type: 'sofa',
      x: 4.32,
      z: 7.2,
      ry: T,
      w: 2.2,
      d: 0.95,
      h: 0.86,
      tuft: true,
    },
    { id: 'study-lamp', title: 'Лампа', type: 'lamp', x: 4.12, z: 8.6, w: 0.5, d: 0.5, h: 1.3 },
    { id: 'study-chess', title: 'Шахматный столик', type: 'chess', x: 10.75, z: 2.0, w: 0.62, d: 0.62, h: 0.72 },
    { id: 'study-chess-n', title: 'Стул', type: 'chair', x: 10.75, z: 1.28, w: 0.46, d: 0.5, h: 0.94 },
    { id: 'study-chess-s', title: 'Стул', type: 'chair', x: 10.75, z: 2.72, ry: Math.PI, w: 0.46, d: 0.5, h: 0.94 },
    {
      id: 'study-draft',
      title: 'Чертёжный стол',
      type: 'draft',
      x: 9.9,
      z: 7.75,
      ry: Math.PI,
      w: 1.4,
      d: 0.8,
      h: 1.12,
    },
    {
      id: 'study-typist',
      title: 'Столик с машинкой',
      type: 'typewriter',
      x: 7.9,
      z: 8.55,
      ry: Math.PI,
      w: 1.0,
      d: 0.55,
      h: 0.95,
    },
    { id: 'study-typist-chair', title: 'Стул', type: 'chair', x: 7.9, z: 7.95, ry: 0, w: 0.46, d: 0.5, h: 0.94 },
    {
      id: 'study-chandelier',
      title: 'Люстра',
      type: 'chandelier',
      x: 8.3,
      z: 4.5,
      y: 2.05,
      w: 1,
      d: 1,
      h: 1.25,
      solid: false,
    },
    { id: 'study-curtains', type: 'curtains', x: 0, z: 0, w: 8, d: 9, h: 2.98, solid: false },
    { id: 'study-dado', type: 'panels', x: 0, z: 0, w: 8, d: 9, h: 0.9, solid: false },
  ],
  build: {
    case(M, it) {
      bookWall(M, it, it.seed, 'woodDark');
    },
    chair: borrow('chair', { velvetRed: 'leather' }),
    seat: borrow('armchair', { velvetBlue: 'leather' }),
    sofa: borrow('sofa', { linen: 'leather', velvetBlue: 'clothD', velvetRed: 'clothC' }),
    lamp: borrow('lamptable', { cobalt: 'leather' }),
    rug(M, it) {
      const k = M.mat('rugDining').batch(),
        a = k.uv.length;
      M.box(it.w, 0.012, it.d, 0, 0, 0, 'lrtkf');
      for (let i = a; i < k.uv.length; i += 2) {
        k.uv[i] /= it.w;
        k.uv[i + 1] /= it.d;
      }
    },
    // Тумбовый стол; лицо хозяина — со стороны +z.
    desk(M, it) {
      const { w, d } = it;
      M.mat('woodDark');
      slab(M, w, d, 0.78, 0.04);
      M.mat('felt').box(w - 0.3, 0.001, d - 0.3, 0, 0.7805, 0, 't');
      for (const s of [-1, 1]) {
        M.mat('wood').box(0.5, 0.67, d - 0.12, s * (w / 2 - 0.29), 0.07, 0, 'lrkf');
        M.mat('woodDark').box(0.54, 0.07, d - 0.08, s * (w / 2 - 0.29));
        for (let k = 0; k < 3; k++) {
          M.mat('woodDark').box(0.44, 0.19, 0.012, s * (w / 2 - 0.29), 0.1 + k * 0.21, d / 2 - 0.054, 'lrtbf', 1);
          M.mat('gold').ball(0.014, 8, s * (w / 2 - 0.29), 0.195 + k * 0.21, d / 2 - 0.036);
        }
      }
      M.mat('wood').box(w - 1.1, 0.5, 0.02, 0, 0.2, -d / 2 + 0.12, 'kf');
      M.box(w - 1.1, 0.09, 0.02, 0, 0.65, d / 2 - 0.07, 'f');
      M.at(-0.62, 0.781, -0.2, 0, () => {
        M.mat('gold').lathe([[0, 0], [0.1, 0], [0.095, 0.015], [0.018, 0.035], [0.013, 0.32], [0, 0.32]], 18);
        lampShade(M, 0.29, 0.18, 0.11, 0.15);
      });
      M.at(0.02, 0.782, 0.14, 0.05, () => {
        M.mat('paper').box(0.32, 0.004, 0.23);
        M.at(0.03, 0.004, 0.01, 0.12, () => M.box(0.21, 0.002, 0.29));
      });
      M.at(0.6, 0.782, -0.18, 0.3, () => {
        book(M, 'book3', 0.28, 0.05, 0.2);
        M.at(0, 0.05, 0, -0.2, () => book(M, 'book1', 0.26, 0.04, 0.19));
      });
      M.at(0.36, 0.782, 0.2, -0.2, () => openBook(M, 0.34, 0.24));
      M.mat('ebony').lathe([[0, 0], [0.035, 0], [0.035, 0.035], [0.012, 0.045], [0, 0.04]], 14, -0.22, 0.782, -0.24);
      M.mat('gold').tube([[-0.22, 0.82, -0.24], [-0.2, 0.9, -0.23], [-0.17, 0.99, -0.21]], 0.003, 5);
    },
    map(M, it) {
      M.at(0, it.h / 2, -0.03, 0, () => framed(M, it.w - 0.18, it.h - 0.18, 'globe', 'woodDark'));
    },
    chess(M) {
      M.mat('woodDark').lathe(
        [[0, 0], [0.22, 0], [0.2, 0.03], [0.05, 0.08], [0.035, 0.3], [0.06, 0.5], [0.04, 0.66]],
        14
      );
      slab(M, 0.62, 0.62, 0.72, 0.035);
      const c = 0.058,
        at = (f, r) => [(f - 3.5) * c, (r - 3.5) * c];
      for (const p of [0, 1]) {
        M.mat(p ? 'oak' : 'ebony');
        for (let f = 0; f < 8; f++)
          for (let r = 0; r < 8; r++)
            if (((f + r) & 1) !== p) M.box(c, 0.001, c, at(f, r)[0], 0.7205, at(f, r)[1], 't', 1);
      }
    },
    draft(M) {
      M.mat('oak');
      for (const s of [-1, 1]) {
        M.box(0.05, 0.05, 0.7, s * 0.6, 0, 0);
        M.box(0.05, 0.86, 0.05, s * 0.6, 0.05, 0);
      }
      M.box(1.2, 0.05, 0.03, 0, 0.3, 0);
      M.at(0, 0.9, 0, 0, () =>
        M.tilt(0, 0.42, () => {
          M.box(1.4, 0.03, 0.82);
          M.mat('paper').box(1.0, 0.002, 0.64, 0.02, 0.03, -0.02, 't');
          M.mat('clothA');
          const L = (a, b, c, d) =>
            M.box(Math.max(0.003, c - a), 0.0008, Math.max(0.003, d - b), (a + c) / 2, 0.0325, (b + d) / 2, 't', 1);
          for (const [a, b, c, d] of [
            [-0.36, 0.1, 0.36, 0.1], [-0.36, -0.12, 0.36, -0.12], [-0.36, -0.12, -0.36, 0.1], [0.36, -0.12, 0.36, 0.1],
            [-0.11, -0.12, -0.11, 0.1], [0.11, -0.12, 0.11, 0.1], [-0.4, -0.12, 0.4, -0.12], [-0.12, 0.13, 0.12, 0.13],
          ])
            L(a, b, c, d);
          for (const s of [-1, 1])
            for (let i = 0; i < 6; i++)
              M.at(s * (0.4 - ((i + 0.5) * 0.4) / 6), 0, -0.12 - ((i + 0.5) * 0.1) / 6, s * 0.245, () =>
                M.box(0.07, 0.0008, 0.003, 0, 0.0325, 0, 't', 1)
              );
          M.mat('wood').box(1.05, 0.006, 0.05, 0, 0.033, 0.24);
          M.box(0.05, 0.007, 0.5, -0.5, 0.034, 0.02);
          M.mat('oak').box(1.3, 0.025, 0.02, 0, 0.03, 0.4);
        })
      );
    },
    typewriter(M) {
      M.mat('oak');
      slab(M, 1.0, 0.55, 0.7, 0.03);
      for (const x of [-0.44, 0.44])
        for (const z of [-0.2, 0.2])
          M.lathe([[0.012, 0], [0.018, 0.04], [0.025, 0.67]], 8, x, 0, z);
      M.box(0.9, 0.08, 0.46, 0, 0.59, 0, 'lrkf');
      M.at(0, 0.7, 0, 0, () => {
        soft(M.mat('ebony'), 0.32, 0.05, 0.32, 0.015, 0, 0, 0.0);
        soft(M, 0.3, 0.1, 0.17, 0.02, 0, 0.04, -0.07);
        for (let r = 0; r < 4; r++)
          for (let i = 0; i < 10; i++) {
            const x = -0.126 + i * 0.027 + r * 0.004,
              z = 0.135 - r * 0.032,
              y = 0.052 + r * 0.013;
            M.mat('gold').cyl(0.0095, 0.0095, 0.004, 8, x, y, z);
            keyCap(M, x, y + 0.005, z, 0.0082, i, r);
          }
        M.mat('gold').box(0.13, 0.008, 0.016, 0, 0.05, 0.158);
        M.mat('ebony').tube([[-0.19, 0.165, -0.08], [0, 0.165, -0.08], [0.19, 0.165, -0.08]], 0.022, 12);
        for (const s of [-1, 1]) M.ball(0.024, 10, s * 0.2, 0.165, -0.08);
        M.mat('gold').tube([[-0.18, 0.18, -0.06], [-0.22, 0.2, -0.02], [-0.23, 0.2, 0.03]], 0.004, 5);
      });
      M.at(-0.37, 0.7, -0.07, 0, () => {
        M.mat('gold').lathe([[0, 0], [0.07, 0], [0.066, 0.012], [0.012, 0.028], [0.009, 0.26], [0, 0.26]], 14);
        lampShade(M, 0.24, 0.12, 0.07, 0.12);
      });
      M.at(0.36, 0.7, 0.02, 0.1, () => {
        M.mat('paper').box(0.21, 0.035, 0.29);
      });
    },
    telescope(M) {
      M.mat('woodDark');
      for (let i = 0; i < 3; i++)
        M.at(0, 0, 0, i * 2.094 + 0.5, () =>
          M.tube(
            [[0, 1.12, 0.03], [0, 0.6, 0.19], [0, 0.0, 0.38]],
            [0.017, 0.016, 0.012],
            7
          )
        );
      M.mat('gold').lathe([[0, 1.1], [0.05, 1.1], [0.05, 1.15], [0.02, 1.17], [0.02, 1.24], [0, 1.24]], 14);
      M.at(0, 1.28, 0, 0, () =>
        M.tilt(0, T - 0.42, () => {
          M.mat('woodDark').lathe([[0.046, -0.32], [0.046, 0.22]], 18);
          M.mat('gold').lathe(
            [
              [0, -0.52], [0.018, -0.52], [0.018, -0.46], [0.028, -0.46], [0.028, -0.33], [0.049, -0.33],
              [0.049, -0.29],
            ],
            16
          );
          M.lathe([[0.049, 0.18], [0.05, 0.24], [0.055, 0.24], [0.055, 0.42], [0.048, 0.42]], 18);
          M.mat('glass').lathe([[0.048, 0.4], [0, 0.405]], 16);
        })
      );
    },
    chandelier(M) {
      M.at(0, 1.25, 0, 0, () => chandelier(M, 0.45, 6, 0.6));
    },
    curtains(M) {
      for (const [x, z, ry] of windowsOf)
        M.at(x, 0, z, ry, () => recolor(M, { curtain: 'clothD' }, () => curtains(M, 1.3, 2.94, 0.19)));
    },
    panels(M) {
      const o = { mat: 'wood', cap: 'woodDark' };
      M.at(12.05, 0, 0, -T, () => dado(M, 0.15, 8.9, [1.9, 7.1], o));
      M.at(0, 0, 8.925, Math.PI, () => dado(M, -12.0, -3.75, [-9.9, -5.9], o));
      M.at(3.7, 0, 0, T, () => {
        dado(M, -8.9, -5.15, [], o);
        dado(M, -3.85, -0.15, [], o);
      });
    },
  },
  lamps: [
    { id: 'study-chandelier', pos: [8.3, UP + 2.72, 4.5], color: [1, 0.76, 0.48], power: 7, r: 0.38 },
    { id: 'study-typist-lamp', pos: [8.27, UP + 1.08, 8.62], color: [1, 0.7, 0.4], power: 1.1, r: 0.06 },
    { id: 'study-desk-lamp', pos: [8.5, UP + 1.16, 5.12], color: [1, 0.7, 0.4], power: 1.2, r: 0.06 },
    { id: 'study-side-lamp', pos: [4.12, UP + 1.12, 8.6], color: [1, 0.7, 0.4], power: 1.2, r: 0.07 },
  ],
  views: [
    { id: 'study', title: 'Кабинет', at: [4.6, 4.45], look: [10.2, UP + 1.15, 4.7], sees: 'study-desk' },
    { id: 'study-window', title: 'Южные окна', at: [6.9, 6.35], look: [8.5, UP + 1.0, 8.9], sees: 'study-typist' },
    { id: 'study-chess', title: 'Партия у окна', at: [9.0, 2.5], look: [11.3, UP + 0.75, 1.9], sees: 'study-chess' },
    {
      id: 'study-sofa',
      title: 'Диван и винтовая лестница',
      at: [7.0, 6.5],
      look: [4.6, UP + 1.3, 3.4],
      sees: 'stair-attic',
    },
  ],
  loci: [
    { id: 'study-1', title: 'Письменный стол', at: [8.7, UP + 1.45, 4.5], view: 'study' },
    { id: 'study-2', title: 'Карта полушария', at: [11.8, UP + 1.75, 4.5], view: 'study' },
    { id: 'study-3', title: 'Кожаный диван', at: [4.45, UP + 1.25, 7.2], view: 'study-sofa' },
    { id: 'study-4', title: 'Шахматная партия', at: [10.75, UP + 1.15, 2.0], view: 'study-chess' },
    { id: 'study-5', title: 'Пишущая машинка', at: [7.9, UP + 1.4, 8.5], view: 'study-window' },
  ],
};

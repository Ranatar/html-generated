// Библиотека: книжные стены от пола до карниза, большой стол под лампами, чтение у северного окна.
import { chandelier, curtains } from '../build/parts.js';
import { part } from '../build/parts-moving.js';
import { bookWall, borrow, recolor } from './cases.js';
import { book, lampShade } from './bedroom.js';
import { slab } from './dining.js';
const windowsOf = [[-9.9, -8.925, 0], [-5.9, -8.925, 0], [-12.05, -2.6, Math.PI / 2], [-12.05, -6.4, Math.PI / 2]];
const T = Math.PI / 2,
  wall = (id, x, z, ry, w, seed) => ({
    id: 'library-case-' + id,
    title: 'Книжная стена',
    type: 'case',
    x,
    z,
    ry,
    w,
    d: 0.4,
    h: 3.02,
    seed,
  });
export default {
  zone: 'library',
  eye: 1.45,
  text: 'Книжные стены от пола до карниза и длинный стол под лампами. У окна сидят с одной книгой, у стола — с десятью.',
  items: [
    wall('s1', -10.55, -0.31, Math.PI, 2.9, 11),
    wall('s2', -7.6, -0.31, Math.PI, 2.9, 12),
    wall('e1', -3.91, -2.35, -T, 2.55, 13),
    wall('e2', -3.91, -4.95, -T, 2.55, 14),
    wall('n', -7.9, -8.71, 0, 2.3, 15),
    wall('w', -11.84, -4.5, T, 2.1, 16),
    { id: 'library-rug', type: 'rug', x: -7.9, z: -4.0, w: 4.4, d: 3.0, h: 0.012, solid: false },
    {
      id: 'library-table',
      title: 'Стол для чтения',
      type: 'table',
      x: -7.9,
      z: -4.0,
      w: 2.8,
      d: 1.15,
      h: 0.78,
      solid: false,
    },
    { id: 'library-table-core', x: -7.9, z: -4.0, w: 2.5, d: 0.75, h: 0.78 },
    ...[[-8.7, -4.75, 0], [-7.1, -4.75, 0], [-8.7, -3.25, Math.PI], [-7.1, -3.25, Math.PI]].map(([x, z, ry], i) => ({
      id: 'library-chair-' + (i + 1),
      title: 'Стул',
      type: 'chair',
      x,
      z,
      ry,
      w: 0.46,
      d: 0.5,
      h: 0.94,
    })),
    {
      id: 'library-wing-w',
      title: 'Кожаное кресло',
      type: 'wing',
      x: -10.95,
      z: -7.0,
      ry: T - 0.25,
      w: 0.84,
      d: 0.86,
      h: 1.02,
    },
    {
      id: 'library-wing-e',
      title: 'Кожаное кресло',
      type: 'wing',
      x: -9.45,
      z: -7.55,
      ry: -T + 0.5,
      w: 0.84,
      d: 0.86,
      h: 1.02,
    },
    { id: 'library-lamp', title: 'Столик с лампой', type: 'lamp', x: -10.15, z: -6.35, w: 0.5, d: 0.5, h: 1.3 },
    {
      id: 'library-sphere',
      title: 'Армиллярная сфера',
      type: 'sphere',
      x: -5.75,
      z: -7.55,
      w: 0.72,
      d: 0.72,
      h: 1.55,
      round: true,
    },
    {
      id: 'library-steps',
      title: 'Стремянка',
      type: 'steps',
      x: -10.7,
      z: -1.0,
      ry: Math.PI,
      w: 0.5,
      d: 0.72,
      h: 1.35,
    },
    {
      id: 'library-lectern',
      title: 'Пюпитр с фолиантом',
      type: 'lectern',
      x: -5.55,
      z: -5.0,
      ry: -T,
      w: 0.6,
      d: 0.5,
      h: 1.2,
    },
    {
      id: 'library-chandelier',
      title: 'Люстра',
      type: 'chandelier',
      x: -7.9,
      z: -4.0,
      y: 2.05,
      w: 1.2,
      d: 1.2,
      h: 1.25,
      solid: false,
    },
    { id: 'library-curtains', type: 'curtains', x: 0, z: 0, w: 8, d: 9, h: 2.98, solid: false },
  ],
  build: {
    case(M, it) {
      bookWall(M, it, it.seed);
    },
    rug: borrow('rug'),
    chair: borrow('chair', { velvetRed: 'felt' }),
    wing: borrow('armchair', { velvetBlue: 'leather' }),
    lamp: borrow('lamptable', { cobalt: 'gold' }),
    table(M) {
      M.mat('woodDark');
      slab(M, 2.8, 1.15, 0.78, 0.04);
      M.mat('felt').box(2.44, 0.001, 0.82, 0, 0.7805, 0, 't');
      M.mat('woodDark').box(2.6, 0.09, 0.95, 0, 0.65, 0, 'lrkf');
      for (const x of [-1.2, 1.2]) {
        M.box(0.12, 0.05, 0.9, x, 0, 0);
        for (const z of [-0.3, 0.3])
          M.lathe(
            [[0.045, 0.05], [0.055, 0.1], [0.035, 0.16], [0.06, 0.36], [0.035, 0.56], [0.055, 0.65]],
            12, x, 0, z
          );
      }
      M.box(2.3, 0.05, 0.07, 0, 0.12, 0);
      for (const x of [-0.85, 0.85])
        M.at(x, 0.781, 0, 0, () => {
          M.mat('gold').lathe([[0, 0], [0.09, 0], [0.085, 0.015], [0.018, 0.035], [0.013, 0.3], [0, 0.3]], 18);
          lampShade(M, 0.27, 0.17, 0.1, 0.14);
        });
      M.at(-0.05, 0.781, 0.18, 0.08, () => openBook(M, 0.52, 0.36));
      M.at(0.35, 0.781, -0.24, 0.5, () => {
        book(M, 'book1', 0.27, 0.045, 0.2);
        M.at(0.01, 0.045, 0, -0.3, () => book(M, 'book3', 0.25, 0.035, 0.18));
        M.at(0, 0.08, 0, 0.15, () => book(M, 'book5', 0.22, 0.03, 0.16));
      });
      M.at(-0.45, 0.781, -0.25, -0.35, () => openBook(M, 0.36, 0.25));
      M.mat('paper').at(1.05, 0.781, 0.28, 0.3, () => M.box(0.21, 0.002, 0.3));
      M.mat('gold').tube([[1.1, 0.786, 0.2], [1.12, 0.787, 0.28], [1.14, 0.786, 0.36]], 0.004, 5);
    },
    lectern(M) {
      M.mat('woodDark').lathe(
        [[0, 0], [0.2, 0], [0.19, 0.03], [0.05, 0.08], [0.035, 0.3], [0.05, 0.55], [0.03, 0.85], [0.045, 1.0]],
        16
      );
      M.at(0, 1.02, 0, 0, () =>
        M.tilt(0, 0.42, () => {
          M.box(0.6, 0.025, 0.44);
          M.box(0.6, 0.03, 0.02, 0, 0.025, 0.21);
          M.at(0, 0.026, -0.01, 0, () => openBook(M, 0.52, 0.36, true));
        })
      );
    },
    // Кольца на постаменте; внутренняя часть вращается по нажатию.
    sphere(M, it) {
      const cy = 1.13,
        R = 0.34,
        ring = (r, n = 36) =>
          Array.from({ length: n }, (_, i) => {
            const a = (i / n) * 2 * Math.PI;
            return [Math.cos(a) * r, Math.sin(a) * r, 0];
          }),
        flat = (r, n = 36) => ring(r, n).map(p => [p[0], 0, p[1]]);
      M.mat('woodDark').lathe(
        [
          [0, 0], [0.24, 0], [0.235, 0.03], [0.06, 0.09], [0.04, 0.3], [0.06, 0.45], [0.035, 0.6], [0.06, 0.72],
          [0, 0.73],
        ],
        18
      );
      M.mat('gold').lathe([[0.02, 0.72], [0.012, 0.78], [0, 0.78]], 10);
      M.at(0, cy, 0, 0, () => {
        M.tube(flat(R + 0.025), 0.011, 6, true);
        M.tube(ring(R + 0.005), 0.008, 6, true);
        for (const a of [0.5, 2.6, 4.7])
          M.tube(
            [
              [Math.cos(a) * (R + 0.02), 0, Math.sin(a) * (R + 0.02)],
              [Math.cos(a) * 0.22, -0.26, Math.sin(a) * 0.22],
              [0, -0.36, 0],
            ],
            0.008,
            6
          );
      });
      part(
        M,
        {
          id: 'library-sphere',
          zone: 'library',
          kind: 'spin',
          pivot: [it.x, cy, it.z],
          axis: [Math.sin(0.41), Math.cos(0.41), 0],
          title: 'Повернуть небесную сферу',
        },
        () =>
          M.at(0, cy, 0, 0, () =>
            M.tilt(2, -0.41, () => {
              M.mat('gold');
              for (const a of [0, 1.05, 2.09]) M.at(0, 0, 0, a, () => M.tube(ring(R - 0.03), 0.005, 5, true));
              M.tube(flat(R - 0.03), 0.007, 5, true);
              for (const s of [-1, 1]) M.at(0, s * 0.125, 0, 0, () => M.tube(flat(0.284), 0.005, 5, true));
              M.tilt(0, 0.41, () => M.tube(flat(R - 0.022), 0.012, 5, true));
              M.tube([[0, -R, 0], [0, 0, 0], [0, R, 0]], 0.005, 6);
              M.mat('globe').ball(0.062, 18);
            })
          )
      );
    },
    steps(M) {
      M.mat('wood');
      for (let i = 0; i < 4; i++) M.box(0.46, 0.03, 0.17, 0, 0.24 + i * 0.24, 0.24 - i * 0.16);
      for (const s of [-1, 1]) {
        M.tube(
          [[s * 0.24, 0, 0.36], [s * 0.24, 0.5, 0.08], [s * 0.24, 1.32, -0.36]].map(p => p),
          0.018,
          7
        );
        M.tube([[s * 0.24, 0, -0.34], [s * 0.24, 0.6, -0.335], [s * 0.24, 1.32, -0.33]], 0.016, 7);
      }
      M.tube([[-0.24, 1.32, -0.33], [0, 1.32, -0.33], [0.24, 1.32, -0.33]], 0.014, 7);
    },
    curtains(M) {
      for (const [x, z, ry] of windowsOf)
        M.at(x, 0, z, ry, () => recolor(M, { curtain: 'clothC' }, () => curtains(M, 1.3, 2.94, 0.19)));
    },
    chandelier(M) {
      M.at(0, 1.25, 0, 0, () => chandelier(M, 0.55, 8, 0.6));
    },
  },
  lamps: [
    { id: 'library-chandelier', pos: [-7.9, 2.72, -4.0], color: [1, 0.76, 0.48], power: 6, r: 0.44 },
    ...[-8.75, -7.05].map((x, i) => ({
      id: 'library-lamp-' + i,
      pos: [x, 1.14, -4.0],
      color: [1, 0.7, 0.4],
      power: 1.1,
      r: 0.06,
    })),
    { id: 'library-reading', pos: [-10.15, 1.12, -6.35], color: [1, 0.7, 0.4], power: 1.3, r: 0.07 },
  ],
  views: [
    { id: 'library', title: 'Библиотека', at: [-4.9, -1.35], look: [-9.6, 1.15, -5.6], sees: 'library-table' },
    {
      id: 'library-window',
      title: 'Чтение у окна',
      at: [-8.0, -5.9],
      look: [-11.0, 1.0, -7.2],
      sees: 'library-wing-w',
    },
    {
      id: 'library-sphere',
      title: 'Армиллярная сфера',
      at: [-6.6, -6.3],
      look: [-5.5, 1.2, -7.8],
      sees: 'library-sphere',
    },
  ],
  loci: [
    { id: 'library-1', title: 'Раскрытая книга на столе', at: [-7.9, 1.3, -3.85], view: 'library' },
    { id: 'library-2', title: 'Стремянка у книжной стены', at: [-10.6, 1.75, -1.15], view: 'library' },
    { id: 'library-3', title: 'Кожаное кресло у окна', at: [-10.8, 1.3, -6.95], view: 'library-window' },
    { id: 'library-4', title: 'Армиллярная сфера', at: [-5.75, 1.78, -7.5], view: 'library-sphere' },
  ],
};
/** Раскрытая книга шириной w, глубиной d. */
export const pageY = u => 0.008 + 0.028 * Math.sin(Math.PI * Math.min(1, u * 1.05 + 0.04)) * (1 - 0.35 * u);
export function openBook(M, w, d, text = false) {
  M.mat('book1').box(w + 0.02, 0.006, d + 0.02);
  M.mat(text ? 'folio' : 'paper');
  for (const s of [-1, 1]) {
    const B = M.batch(),
      k = B.uv.length;
    M.surface(
      (a, t) => {
        const u = s > 0 ? a : 1 - a;
        return [(s * u * w) / 2, pageY(u), d / 2 - t * d];
      },
      text ? 16 : 8,
      text ? 4 : 2
    );
    if (text) for (let i = k; i < B.uv.length; i += 2) B.uv[i] = s > 0 ? 0.5 + B.uv[i] * 0.5 : B.uv[i] * 0.5;
  }
  if (text) return;
  M.mat('soot');
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++)
      M.box(w * 0.34, 0.0006, 0.004, s * w * 0.27, 0.0345 - Math.abs(0), -d * 0.38 + i * d * 0.09, 't', 1);
}

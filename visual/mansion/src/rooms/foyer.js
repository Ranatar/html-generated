// Фойе: шахматный мрамор с каймой, консоль с зеркалом, скамья, люстра в двусветном пространстве.
import { chandelier, framed, panelFrame } from '../build/parts.js';
import { palm } from './decor.js';
export default {
  zone: 'foyer',
  text: 'Двусветный вестибюль. Марш ведёт на верхнюю галерею, по сторонам — гостиная и столовая, за аркой — выход к саду.',
  items: [
    {
      id: 'foyer-console',
      title: 'Консоль',
      type: 'console',
      x: 3.24,
      z: 2.6,
      ry: -Math.PI / 2,
      w: 1.5,
      d: 0.44,
      h: 0.86,
    },
    {
      id: 'foyer-mirror',
      title: 'Зеркало',
      type: 'mirror',
      x: 3.46,
      z: 2.6,
      y: 1.12,
      ry: -Math.PI / 2,
      w: 1.1,
      d: 0.08,
      h: 1.55,
    },
    {
      id: 'foyer-vase',
      title: 'Синяя ваза',
      type: 'vase',
      x: 3.24,
      z: 2.6,
      y: 0.86,
      ry: -Math.PI / 2,
      w: 0.3,
      d: 0.3,
      h: 0.75,
    },
    { id: 'foyer-bench', title: 'Скамья', type: 'bench', x: -3.22, z: 2.6, ry: Math.PI / 2, w: 1.4, d: 0.44, h: 0.48 },
    {
      id: 'foyer-art',
      title: 'Пейзаж с кипарисами',
      type: 'art',
      x: -3.46,
      z: 2.6,
      y: 1.25,
      ry: Math.PI / 2,
      w: 1.5,
      d: 0.07,
      h: 1.1,
    },
    {
      id: 'foyer-art-n',
      title: 'Гавань с колоннадой',
      type: 'art',
      mat: 'paintingD',
      x: -3.46,
      z: -2.85,
      y: 1.3,
      ry: Math.PI / 2,
      w: 1.5,
      d: 0.07,
      h: 1.1,
    },
    {
      id: 'foyer-art-e',
      title: 'Вечерние холмы',
      type: 'art',
      mat: 'paintingB',
      x: 3.46,
      z: -2.85,
      y: 1.3,
      ry: -Math.PI / 2,
      w: 1.5,
      d: 0.07,
      h: 1.1,
    },
    ...[-1, 1].map(s => ({
      id: 'foyer-palm-' + (s < 0 ? 'w' : 'e'),
      title: 'Кентия',
      type: 'palm',
      x: s * 3.17,
      z: 7.85,
      w: 0.44,
      d: 0.44,
      h: 2.3,
      round: true,
      seed: 1010 + s * 7,
    })),
    {
      id: 'foyer-chandelier',
      title: 'Большая люстра',
      type: 'chandelier',
      x: 0,
      z: 5.1,
      y: 4.05,
      w: 1.7,
      d: 1.7,
      h: 2.85,
      solid: false,
    },
    { id: 'foyer-band', type: 'band', x: 0, z: 0, w: 7, d: 13.3, h: 0.004, solid: false },
    { id: 'foyer-panels', type: 'panels', x: 0, z: 0, w: 7, d: 13.3, h: 0.02, solid: false },
  ],
  build: {
    console(M) {
      M.mat('marble').rbox(1.5, 0.035, 0.44, 0.012, 0, 0.825, 0);
      M.mat('gold').box(1.4, 0.09, 0.38, 0, 0.735, 0);
      for (const s of [-1, 1])
        M.at(s * 0.6, 0, 0, 0, () => {
          M.surface(
            (a, t) => {
              const w = 0.05 + 0.03 * Math.sin(t * Math.PI),
                z = 0.13 * Math.sin(t * Math.PI * 1.5) - 0.02,
                q = a * 2 * Math.PI;
              return [Math.cos(q) * w * 0.7, 0.735 * t, z + Math.sin(q) * -w];
            },
            10,
            14
          );
          M.box(0.14, 0.05, 0.2, 0, 0, 0.0);
        });
      M.box(1.1, 0.03, 0.05, 0, 0.12, -0.02);
    },
    mirror(M, it) {
      M.at(0, it.h / 2, -0.03, 0, () => framed(M, it.w - 0.18, it.h - 0.18, 'mirror'));
    },
    art(M, it) {
      M.at(0, it.h / 2, -0.03, 0, () => framed(M, it.w - 0.18, it.h - 0.18, it.mat || 'painting'));
    },
    palm,
    vase(M) {
      M.mat('cobalt').lathe(
        [
          [0, 0], [0.07, 0], [0.075, 0.02], [0.06, 0.04], [0.12, 0.14], [0.135, 0.22], [0.11, 0.31], [0.05, 0.37],
          [0.045, 0.41], [0.065, 0.43], [0.055, 0.43], [0.035, 0.4],
        ],
        24
      );
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          r = 0.05 + 0.016 * i;
        const e = [Math.cos(a) * r, 0.6 + (i % 3) * 0.05, Math.sin(a) * r];
        M.mat('hedge');
        M.tube([[0, 0.4, 0], [e[0] * 0.4, 0.5, e[2] * 0.4], e], 0.004, 4);
        M.mat(['petalA', 'petalB', 'petalC'][i % 3]).ball(0.036, 8, e[0], e[1], e[2], 0.8);
      }
    },
    bench(M) {
      M.mat('woodDark');
      for (const x of [-0.6, 0.6])
        for (const z of [-0.15, 0.15])
          M.lathe([[0.02, 0], [0.028, 0.06], [0.018, 0.1], [0.032, 0.32]], 8, x, 0, z);
      M.box(1.36, 0.07, 0.4, 0, 0.31, 0);
      M.mat('velvetRed').rbox(1.36, 0.11, 0.42, 0.04, 0, 0.37, 0, 0.02);
    },
    chandelier(M) {
      M.at(0, 2.85, 0, 0, () => chandelier(M, 0.78, 10, 1.75));
    },
    band(M) {
      // тёмная кайма вдоль стен
      M.mat('marbleBand');
      const y = 0.004,
        q = [[-3.5, 8.925], [3.5, 8.925], [3.5, -4.4], [-3.5, -4.4]],
        o = 0.28,
        w = 0.14;
      M.box(7 - 2 * o, 0, w, 0, y, 8.925 - o - w / 2, 't');
      M.box(7 - 2 * o, 0, w, 0, y, -4.4 + o + w / 2, 't');
      for (const s of [-1, 1]) M.box(w, 0, 13.325 - 2 * o - 2 * w, s * (3.5 - o - w / 2), y, 2.2625, 't');
      void q;
    },
    panels(M) {
      // филёнки на стенах
      M.mat('trim');
      for (const s of [-1, 1])
        M.at(s * 3.5, 0, 0, (-s * Math.PI) / 2, () => {
          const L = z => (s < 0 ? -z : z);
          for (const [a, b] of [[7.0, 8.6], [0.9, 4.2], [-1.3, 0.6], [-4.1, -1.6]]) {
            const x0 = Math.min(L(a), L(b)),
              x1 = Math.max(L(a), L(b));
            panelFrame(M, x0, 0.28, x1, 0.92, 0.001);
            panelFrame(M, x0, 1.04, x1, 2.95, 0.001);
          }
        });
    },
  },
  lamps: [
    { id: 'foyer-chandelier', pos: [0, 5.0, 5.1], color: [1, 0.76, 0.48], power: 13, r: 0.7 },
    { id: 'foyer-back', pos: [0, 5.9, -5.6], color: [1, 0.76, 0.48], power: 4, r: 0.2 },
  ],
  views: [
    { id: 'foyer', title: 'Фойе', at: [0, 7.7], look: [0, 2.0, 0], sees: 'stair-main' },
    { id: 'foyer-west', title: 'Перед гостиной', at: [-1.9, 5.4], look: [-6.5, 1.35, 5.0], sees: 'door-living' },
    { id: 'foyer-east', title: 'Перед столовой', at: [1.9, 5.4], look: [6.5, 1.35, 5.0], sees: 'door-dining' },
    {
      id: 'foyer-stairfoot',
      title: 'У подножия лестницы',
      at: [1.9, 4.3],
      look: [3.4, 1.55, 2.5],
      sees: 'foyer-mirror',
    },
  ],
  loci: [
    { id: 'foyer-1', title: 'Скамья слева', at: [-2.7, 1.15, 2.75], view: 'foyer' },
    { id: 'foyer-2', title: 'Тумба лестницы', at: [-1.13, 1.75, 3.62], view: 'foyer' },
    { id: 'foyer-3', title: 'Под люстрой', at: [0, 3.35, 5.1], view: 'foyer' },
    { id: 'foyer-4', title: 'Консоль с зеркалом', at: [3.05, 1.75, 2.6], view: 'foyer' },
  ],
};

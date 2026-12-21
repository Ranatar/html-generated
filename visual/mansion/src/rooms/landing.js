// Верхняя галерея обходит проём кольцом: от марша к садовым окнам и к окну над входом.
import { chandelier, panelFrame, framed } from '../build/parts.js';
export default {
  zone: 'landing',
  text: 'Кольцо галереи вокруг проёма. Отсюда фойе видно сверху, а двери ведут в спальню и ванную.',
  items: [
    { id: 'landing-settee', title: 'Канапе', type: 'settee', x: 0, z: -8.35, w: 1.7, d: 0.7, h: 0.73 },
    { id: 'landing-art', title: 'Вечерние холмы', type: 'art', x: -3.46, z: 0.8, y: 1.25, ry: Math.PI / 2, w: 1.5, d: 0.07, h: 1.1 },
    { id: 'landing-lantern', title: 'Фонарь', type: 'lantern', x: 0, z: -5.9, y: 1.9, w: 0.5, d: 0.5, h: 1.4, solid: false },
    { id: 'landing-panels', type: 'panels', x: 0, z: 0, w: 7, d: 17.8, h: 0.02, solid: false },
  ],
  build: {
    settee(M) {
      M.mat('woodDark'); for (const x of [-0.75, 0.75]) for (const z of [-0.24, 0.24]) M.lathe([[0.018, 0], [0.03, 0.2], [0.03, 0.24]], 8, x, 0, z);
      M.box(1.66, 0.06, 0.62, 0, 0.24, 0); M.mat('velvetBlue').rbox(1.56, 0.17, 0.62, 0.06, 0, 0.29, 0.03, 0.02); M.at(0, 0.4, -0.25, 0, () => M.tilt(0, -0.16, () => M.rbox(1.56, 0.3, 0.12, 0.05)));
      for (const s of [-1, 1]) M.rbox(0.1, 0.24, 0.6, 0.045, s * 0.79, 0.34, 0.02);
    },
    art(M, it) { M.at(0, it.h / 2, -0.03, 0, () => framed(M, it.w - 0.18, it.h - 0.18, 'paintingB')); },
    lantern(M) { M.at(0, 1.4, 0, 0, () => chandelier(M, 0.3, 4, 0.7)); },
    panels(M) {
      M.mat('trim');
      for (const s of [-1, 1]) M.at(s * 3.5, 0, 0, -s * Math.PI / 2, () => {
        const L = z => s < 0 ? -z : z;
        for (const [a, b] of [[5.3, 8.6], [2.2, 3.7], [-0.6, 1.95], [-3.2, -0.9], [-5.6, -3.5], [-8.6, -7.2]]) { const x0 = Math.min(L(a), L(b)), x1 = Math.max(L(a), L(b)); panelFrame(M, x0, 0.28, x1, 0.92, 0.001); panelFrame(M, x0, 1.04, x1, 2.95, 0.001); }
      });
    },
  },
  lamps: [],
  views: [
    { id: 'landing', title: 'Верхняя галерея', at: [-0.3, -4.7], look: [0, 3.1, 5.5], sees: 'stair-main' },
    { id: 'landing-front', title: 'Над входом', at: [0, 7.9], look: [0, 3.4, -2.5], sees: 'foyer-chandelier' },
    { id: 'landing-garden', title: 'Садовые окна', at: [0, -5.1], look: [0.4, 4.6, -9.1], sees: 'landing-settee' },
  ],
  loci: [
    { id: 'landing-1', title: 'Канапе у садовых окон', at: [0, 4.75, -8.2], view: 'landing-garden' },
    { id: 'landing-2', title: 'Дверь спальни', at: [-3.2, 5.2, 4.5], view: 'landing-front' },
    { id: 'landing-3', title: 'Перила над фойе', at: [1.25, 4.95, 6.95], view: 'landing' },
  ],
};

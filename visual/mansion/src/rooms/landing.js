// Верхняя галерея обходит проём кольцом: от марша к садовым окнам и к окну над входом.
import { chandelier, panelFrame, framed } from '../build/parts.js';
import { figure, pedestal, tapestry, vitrine, palm } from './decor.js';
const T = Math.PI / 2;
export default {
  zone: 'landing',
  text: 'Кольцо галереи вокруг проёма. Отсюда фойе видно сверху. По стенам — шпалеры, витрины и две статуи; стеклянные двери выходят на балконы.',
  items: [
    { id: 'landing-settee', title: 'Канапе', type: 'settee', x: -2.35, z: -8.5, w: 1.6, d: 0.7, h: 0.73 },
    {
      id: 'landing-art',
      title: 'Вечерние холмы',
      type: 'art',
      mat: 'paintingB',
      x: -3.46,
      z: 2.95,
      y: 1.3,
      ry: T,
      w: 1.3,
      d: 0.07,
      h: 0.98,
    },
    {
      id: 'landing-art-e',
      title: 'Руины при луне',
      type: 'art',
      mat: 'paintingC',
      x: 3.46,
      z: 2.95,
      y: 1.3,
      ry: -T,
      w: 1.3,
      d: 0.07,
      h: 0.98,
    },
    {
      id: 'landing-tapestry-w',
      title: 'Шпалера «Древо»',
      type: 'tapestry',
      mat: 'tapestryA',
      x: -3.46,
      z: 0.68,
      y: 0.98,
      ry: T,
      w: 2.2,
      d: 0.08,
      h: 1.95,
    },
    {
      id: 'landing-tapestry-e',
      title: 'Шпалера «Единорог в саду»',
      type: 'tapestry',
      mat: 'tapestryB',
      x: 3.46,
      z: 0.68,
      y: 0.98,
      ry: -T,
      w: 2.2,
      d: 0.08,
      h: 1.95,
    },
    {
      id: 'landing-vitrine-w',
      title: 'Витрина с вазами',
      type: 'vitrine',
      set: 'vases',
      x: -3.3,
      z: -2.05,
      ry: T,
      w: 1.2,
      d: 0.36,
      h: 1.95,
    },
    {
      id: 'landing-vitrine-e',
      title: 'Витрина со статуэтками',
      type: 'vitrine',
      set: 'figures',
      x: 3.3,
      z: -2.05,
      ry: -T,
      w: 1.2,
      d: 0.36,
      h: 1.95,
    },
    {
      id: 'landing-statue-w',
      title: 'Статуя с венком',
      type: 'statue',
      side: 1,
      x: -3.2,
      z: -4.6,
      ry: T,
      w: 0.5,
      d: 0.5,
      h: 2.15,
    },
    {
      id: 'landing-statue-e',
      title: 'Статуя в плаще',
      type: 'statue',
      side: -1,
      x: 3.2,
      z: -4.6,
      ry: -T,
      w: 0.5,
      d: 0.5,
      h: 2.15,
    },
    ...[-1, 1].map(s => ({
      id: 'landing-palm-' + (s < 0 ? 'w' : 'e'),
      title: 'Кентия',
      type: 'palm',
      x: s * 3.2,
      z: 7.9,
      w: 0.44,
      d: 0.44,
      h: 2.3,
      round: true,
      seed: 970 + s * 7,
    })),
    {
      id: 'landing-palm-n',
      title: 'Кентия',
      type: 'palm',
      x: 3.2,
      z: -8.55,
      w: 0.44,
      d: 0.44,
      h: 2.3,
      round: true,
      seed: 991,
    },
    {
      id: 'landing-lantern',
      title: 'Фонарь',
      type: 'lantern',
      x: 0,
      z: -5.9,
      y: 1.9,
      w: 0.5,
      d: 0.5,
      h: 1.4,
      solid: false,
    },
    { id: 'landing-panels', type: 'panels', x: 0, z: 0, w: 7, d: 17.8, h: 0.02, solid: false },
  ],
  build: {
    settee(M) {
      M.mat('woodDark');
      for (const x of [-0.75, 0.75])
        for (const z of [-0.24, 0.24])
          M.lathe([[0.018, 0], [0.03, 0.2], [0.03, 0.24]], 8, x, 0, z);
      M.box(1.66, 0.06, 0.62, 0, 0.24, 0);
      M.mat('velvetBlue').rbox(1.56, 0.17, 0.62, 0.06, 0, 0.29, 0.03, 0.02);
      M.at(0, 0.4, -0.25, 0, () => M.tilt(0, -0.16, () => M.rbox(1.56, 0.3, 0.12, 0.05)));
      for (const s of [-1, 1]) M.rbox(0.1, 0.24, 0.6, 0.045, s * 0.79, 0.34, 0.02);
    },
    art(M, it) {
      M.at(0, it.h / 2, -0.03, 0, () => framed(M, it.w - 0.18, it.h - 0.18, it.mat));
    },
    tapestry(M, it) {
      M.at(0, 0, -0.04, 0, () => tapestry(M, it.w, it.h, it.mat));
    },
    vitrine(M, it) {
      vitrine(M, it, it.set);
    },
    palm,
    statue(M, it) {
      pedestal(M, 0.5, 0.75, 'marbleBand');
      M.at(0, 0.78, 0, 0, () => figure(M, 1.36, 'marble', it.side * 0.4, it.side));
    },
    lantern(M) {
      M.at(0, 1.4, 0, 0, () => chandelier(M, 0.3, 4, 0.7));
    },
    panels(M) {
      M.mat('trim');
      for (const s of [-1, 1])
        M.at(s * 3.5, 0, 0, (-s * Math.PI) / 2, () => {
          const L = z => (s < 0 ? -z : z);
          for (const [a, b] of [[5.3, 8.6], [2.2, 3.7], [-0.6, 1.95], [-3.2, -0.9], [-5.6, -3.5], [-8.6, -7.2]]) {
            const x0 = Math.min(L(a), L(b)),
              x1 = Math.max(L(a), L(b));
            panelFrame(M, x0, 0.28, x1, 0.92, 0.001);
            panelFrame(M, x0, 1.04, x1, 2.95, 0.001);
          }
        });
    },
  },
  lamps: [],
  views: [
    { id: 'landing', title: 'Верхняя галерея', at: [-0.3, -4.7], look: [0, 3.1, 5.5], sees: 'stair-main' },
    { id: 'landing-front', title: 'Над входом', at: [0, 7.9], look: [0, 3.4, -2.5], sees: 'foyer-chandelier' },
    { id: 'landing-garden', title: 'Садовые окна', at: [0, -5.1], look: [0.4, 4.6, -9.1], sees: 'door-balcony-garden' },
    {
      id: 'landing-west',
      title: 'Шпалера и витрина',
      at: [-2.6, 3.4],
      look: [-3.35, 4.95, -1.2],
      sees: 'landing-tapestry-w',
    },
    { id: 'landing-east', title: 'Статуэтки', at: [2.6, -0.4], look: [3.35, 4.9, -3.2], sees: 'landing-vitrine-e' },
  ],
  loci: [
    { id: 'landing-1', title: 'Канапе у садовых окон', at: [-2.35, 4.6, -8.35], view: 'landing-garden' },
    { id: 'landing-2', title: 'Дверь спальни', at: [-3.2, 5.2, 4.5], view: 'landing-front' },
    { id: 'landing-3', title: 'Перила над фойе', at: [1.25, 4.95, 6.95], view: 'landing' },
    { id: 'landing-4', title: 'Витрина с вазами', at: [-3.15, 5.75, -2.05], view: 'landing-west' },
    { id: 'landing-5', title: 'Статуя в плаще', at: [3.0, 6.0, -4.6], view: 'landing-east' },
  ],
};

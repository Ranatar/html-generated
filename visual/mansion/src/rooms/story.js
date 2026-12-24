// Вещи хранителей: почтовый ящик, карта усадьбы, записки, письма, книга хранителей, журнал наблюдений, портреты.
// Каждая вещь — точка в мире (at, поворот ry) и сборка в местных осях. Тексты лежат в src/story/texts.js.
import { SITE, DIM, FLOORS } from '../core/house.js';
const UP = FLOORS[1].y,
  ATT = FLOORS[2].y;
/** Лист бумаги на столе: тонкая коробка с лёгким изгибом края. */
function sheet(M, w, d, mat = 'paper') {
  M.mat(mat).box(w, 0.002, d, 0, 0, 0, 'lrbtkf', 1);
}
/** Конверт: лист и клапан. */
function envelope(M, w = 0.2, d = 0.11) {
  sheet(M, w, d);
  M.mat('paper').tri([-w / 2, 0.0022, -d / 2], [0, 0.0022, d * 0.1], [w / 2, 0.0022, -d / 2]);
}
const BUILD = {
  mailbox(M) {
    M.mat('iron').box(0.34, 0.42, 0.2, 0, 0, 0);
    M.box(0.38, 0.04, 0.24, 0, 0.42, 0);
    M.mat('gold').box(0.22, 0.018, 0.01, 0, 0.31, 0.105);
    M.box(0.03, 0.05, 0.01, 0, 0.16, 0.105);
  },
  estateMap(M) {
    M.mat('estateMap').box(0.84, 0.002, 0.6, 0, 0, 0, 'lrbtkf', 1);
    M.mat('book3').box(0.05, 0.03, 0.62, -0.42, 0, 0);
  },
  note(M) {
    sheet(M, 0.15, 0.2);
    M.mat('ivory').cyl(0.03, 0.035, 0.09, 12, 0.13, 0, -0.04);
  },
  card(M) {
    M.tilt(0, Math.PI / 2, () => sheet(M, 0.12, 0.17));
    M.mat('gold').cyl(0.006, 0.006, 0.012, 6, 0, 0.07, 0.003);
  },
  letter(M) {
    envelope(M);
    M.at(0.03, 0.003, 0.02, 0.25, () => envelope(M, 0.19, 0.1));
  },
  bundle(M) {
    for (let i = 0; i < 7; i++) M.at(0, i * 0.004, 0, i % 2 ? 0.04 : -0.03, () => envelope(M));
    M.mat('velvetRed').box(0.012, 0.034, 0.122, 0, -0.002, 0);
    M.box(0.212, 0.034, 0.012, 0, -0.002, 0);
  },
  keepersBook(M) {
    M.mat('leather').box(0.36, 0.08, 0.27, 0, 0, 0);
    M.mat('paper').box(0.34, 0.07, 0.255, 0.008, 0.005, 0, 'rtkf');
    M.mat('gold').box(0.1, 0.002, 0.06, 0, 0.08, 0);
  },
  journal(M) {
    M.mat('woodDark').cyl(0.17, 0.17, 0.03, 18, 0, 0.42, 0);
    for (const a of [0, 2.1, 4.2])
      M.tube(
        [
          [Math.cos(a) * 0.12, 0.42, Math.sin(a) * 0.12],
          [Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17],
        ],
        0.015,
        5
      );
    M.mat('book2').box(0.16, 0.02, 0.22, 0, 0.45, 0);
    M.mat('paper').box(0.15, 0.018, 0.21, 0.004, 0.451, 0, 'rkf');
  },
  portrait(M, it) {
    const a = 0.27,
      b = 0.36,
      n = 40,
      bt = (M.mat('portrait' + it.k), M.batch()),
      c = M.v(bt, [0, 0, 0.012], [0, 0, 1], 0.5, 0.5),
      ring = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      ring.push(
        M.v(bt, [Math.cos(t) * a, Math.sin(t) * b, 0.012], [0, 0, 1], 0.5 + Math.cos(t) * 0.5, 0.5 + Math.sin(t) * 0.5)
      );
    }
    for (let i = 0; i < n; i++) bt.idx.push(c, ring[i], ring[(i + 1) % n]);
    M.mat('gold').tube(
      Array.from({ length: n }, (_, i) => {
        const t = (i / n) * Math.PI * 2;
        return [Math.cos(t) * (a + 0.03), Math.sin(t) * (b + 0.03), 0.03];
      }),
      0.032,
      7,
      true
    );
    M.mat('woodDark').box(2 * a + 0.04, 0.01, 0.02, 0, -b - 0.07, 0.01);
    M.mat('gold').box(0.2, 0.045, 0.008, 0, -b - 0.12, 0.012);
  },
};
const g = SITE.gate,
  Z = SITE.z1 - 0.4;
/** Вещи по местам. ry — поворот вокруг вертикали (местная +Z после поворота смотрит в мир как в rooms/actions.js). */
export const STORY_ITEMS = [
  {
    id: 'mailbox',
    zone: 'court',
    at: [g + 0.45, DIM.ground + 1.05, Z - 0.52],
    ry: Math.PI,
    build: 'mailbox',
    title: 'Почтовый ящик у ворот',
  },
  { id: 'estate-map', zone: 'library', at: [-7.25, 0.782, -4.1], ry: 0.12, build: 'estateMap', title: 'Карта усадьбы' },
  {
    id: 'kitchen-note',
    zone: 'kitchen',
    at: [8.72, 0.762, -2.92],
    ry: 0.5,
    build: 'note',
    title: 'Записка на кухонном столе',
  },
  {
    id: 'portico-note',
    zone: 'portico',
    at: [1.32, 1.42, DIM.halfZ + 0.004],
    ry: 0,
    build: 'card',
    title: 'Карточка у двери',
  },
  {
    id: 'bed-letter',
    zone: 'bedroom',
    at: [-11.5, UP + 0.622, 3.08],
    ry: 1.3,
    build: 'letter',
    title: 'Письмо на тумбочке',
  },
  {
    id: 'desk-letters',
    zone: 'study',
    at: [8.55, UP + 0.782, 4.05],
    ry: 1.1,
    build: 'bundle',
    title: 'Пачка писем на столе',
  },
  {
    id: 'keepers-book',
    zone: 'attic',
    at: [-6.85, ATT + 0.622, -2.55],
    ry: 1.75,
    build: 'keepersBook',
    title: 'Книга хранителей',
  },
  { id: 'scope-journal', zone: 'attic', at: [6.75, ATT, 6.05], ry: 0.4, build: 'journal', title: 'Журнал наблюдений' },
  {
    id: 'cellar-note',
    zone: 'cellar',
    at: [4.78, FLOORS[3].y + 0.487, -3.08],
    ry: -1.2,
    build: 'note',
    title: 'Листы на стуле',
  },
  ...[
    [-3.47, -5.45, Math.PI / 2], [-3.47, -7.85, Math.PI / 2], [3.47, -5.45, -Math.PI / 2], [3.47, -7.85, -Math.PI / 2],
    [1.32, -8.9, 0],
  ].map(([x, z, ry], k) => ({
    id: 'portrait-' + k,
    zone: 'gallery',
    at: [x, 1.78, z],
    ry,
    build: 'portrait',
    k,
    title: 'Портрет',
  })),
];
export function buildStory(M) {
  for (const s of STORY_ITEMS)
    M.in(s.zone, 'items', () => M.at(s.at[0], s.at[1], s.at[2], s.ry, () => BUILD[s.build](M, s)));
}

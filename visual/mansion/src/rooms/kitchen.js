// Кухня: плита под вытяжкой между северными окнами, мойка между восточными, остров посередине, у южной стены — высокие шкафы.
import { seeded } from '../build/mesher.js';
import { panelFrame } from '../build/parts.js';
import { part } from '../build/parts-moving.js';
import { crown } from './living.js';
import { tabletop, circle, slab, plate, stack, jug } from './dining.js';
const T = Math.PI / 2,
  CH = 0.92,
  flat = 'lrtkf';
const BT = [8.95, -3.1]; // обеденный столик
const stools = [0.5, 2.07, 3.64, 5.21].map((a, i) => ({
  id: 'kitchen-chair-' + (i + 1),
  title: 'Стул',
  type: 'chair',
  x: BT[0] - Math.sin(a) * 0.8,
  z: BT[1] - Math.cos(a) * 0.8,
  ry: a,
  w: 0.44,
  d: 0.46,
  h: 0.9,
}));

/** Филёнчатый фасад прямоугольником в плоскости z; pull: 'l' | 'r' — кнопка с этой стороны, 'c' — скоба по центру. */
function front(M, mat, x0, y0, x1, y1, z, pull, hy = null) {
  const g = 0.002,
    w = x1 - x0 - 2 * g,
    h = y1 - y0 - 2 * g,
    cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2,
    f = Math.min(0.055, h * 0.22);
  M.mat(mat).box(w, h, 0.02, cx, y0 + g, z + 0.01, 'lrtbf');
  panelFrame(M, x0 + f, y0 + f, x1 - f, y1 - f, z + 0.02, 0.022, 0.009);
  if (!pull) return;
  M.mat('gold');
  if (pull === 'c')
    M.tube(
      [[cx - 0.055, cy, z + 0.02], [cx - 0.05, cy, z + 0.045], [cx + 0.05, cy, z + 0.045], [cx + 0.055, cy, z + 0.02]],
      0.005, 4
    );
  else {
    const y = hy ?? cy;
    M.at(pull === 'l' ? x0 + 0.035 : x1 - 0.035, y, z + 0.02, 0, () =>
      M.tilt(0, T, () =>
        M.lathe([[0.005, 0], [0.006, 0.012], [0.015, 0.018], [0, 0.03]], 7)
      )
    );
  }
}
/** Медный чайник со свистком: «свистит громко — не пугайся». */
function kettle(M) {
  M.mat('copper').lathe([[0, 0], [0.1, 0], [0.115, 0.05], [0.11, 0.12], [0.07, 0.17], [0.03, 0.19], [0, 0.19]], 18);
  M.tube(
    [[0.1, 0.05, 0], [0.16, 0.12, 0], [0.2, 0.17, 0]],
    [0.022, 0.016, 0.01],
    7
  );
  M.mat('ebony').tube([[-0.06, 0.18, 0], [-0.05, 0.27, 0], [0.05, 0.27, 0], [0.06, 0.18, 0]], 0.012, 6);
  M.mat('gold').ball(0.014, 8, 0, 0.2, 0);
}
/** Поручень-скоба: прямой пруток a → b на вылете z1 и две стойки от плоскости z0. */
function grip(M, a, b, z0, z1, r, seg = 6) {
  M.tube([[...a, z1], [...b, z1]], r, seg);
  for (const p of [a, b])
    M.tube([[...p, z0], [...p, z1]], r * 0.8, seg - 1);
}
/** Корпус тумбы: цоколь с отступом, тело, фасады по списку колонок [ширина, 'door' | 'drawers' | 'mix' | 'panel']. */
function base(M, mat, x0, d, cols, h = CH - 0.04) {
  let x = x0;
  const w = cols.reduce((s, c) => s + c[0], 0),
    cx = x0 + w / 2,
    fz = d / 2 - 0.03;
  M.mat('iron').box(w - 0.02, 0.1, d - 0.12, cx, 0, -0.03, 'lrf');
  M.mat(mat).box(w, h - 0.1, d - 0.03, cx, 0.1, -0.015, 'lrbkf');
  for (const [cw, kind] of cols) {
    const a = x + 0.004,
      b = x + cw - 0.004,
      y0 = 0.105,
      y1 = h - 0.008;
    if (kind === 'drawers') {
      const q = [y0, 0.4, 0.66, y1];
      for (let i = 0; i < 3; i++) front(M, mat, a, q[i], b, q[i + 1], fz, 'c');
    } else {
      const top = kind === 'mix' ? 0.68 : y1;
      if (kind === 'mix') front(M, mat, a, 0.68, b, y1, fz, 'c');
      if (cw > 0.62) {
        const m = (a + b) / 2;
        front(M, mat, a, y0, m, top, fz, 'r', top - 0.12);
        front(M, mat, m, y0, b, top, fz, 'l', top - 0.12);
      } else front(M, mat, a, y0, b, top, fz, x - x0 < w / 2 ? 'r' : 'l', top - 0.12);
    }
    x += cw;
  }
}
function top(M, w, d, y = CH, mat = 'marble', x = 0, z = 0) {
  M.mat(mat);
  slab(M, w, d, y, 0.04, x, z);
}
function jar(M, x, y, z, h, r, fill) {
  M.mat(fill).lathe([[r * 0.9, 0.004], [r * 0.9, h * 0.62], [0, h * 0.62]], 7, x, y, z);
  M.mat('wineglass').lathe([[r, 0], [r, h * 0.8], [r * 0.8, h * 0.88]], 8, x, y, z);
  M.mat('oak').lathe([[r * 0.82, h * 0.86], [r * 0.82, h], [0, h]], 8, x, y, z);
}
function cup(M, x, y, z, r, h, seg = 8) {
  M.mat('porcelain').lathe([[r * 0.65, 0], [r * 0.92, h * 0.35], [r, h], [0, h * 0.6]], seg, x, y, z);
}
function pot(M, x, y, z, r, h, mat = 'copper') {
  M.at(x, y, z, 0, () => {
    M.mat(mat).lathe([[r * 0.96, 0], [r, 0.012], [r, h], [r * 1.05, h + 0.006], [0, h + 0.034]], 13);
    M.mat('gold').lathe([[0.008, h + 0.034], [0.018, h + 0.056], [0, h + 0.066]], 7);
    for (const s of [-1, 1])
      M.tube(
        [
          [s * r * 0.98, h * 0.72, -0.035],
          [s * (r + 0.035), h * 0.76, -0.03],
          [s * (r + 0.035), h * 0.76, 0.03],
          [s * r * 0.98, h * 0.72, 0.035],
        ],
        0.006,
        5
      );
  });
}
/** Сковорода на крючке: дно к стене, ручка вверх. */
function hungPan(M, x, y, z, r) {
  M.at(x, y, z, 0, () => {
    M.mat('iron').tube(
      [[0, 0, 0.012], [0, -0.09, 0.016], [0, -0.2, 0.03]],
      [0.007, 0.008, 0.01],
      6
    );
    M.at(0, -0.2 - r, 0.008, 0, () =>
      M.tilt(0, T, () =>
        M.mat('copper').lathe([[r * 0.98, 0.03], [r, 0.045], [r * 0.86, 0.006], [0, 0.006]], 20)
      )
    );
  });
}
function herbPot(M, x, y, z, seed, k = 1) {
  M.at(
    x,
    y,
    z,
    0,
    () => {
      M.mat('terracotta').lathe([[0.045, 0], [0.06, 0.085], [0.068, 0.087], [0.068, 0.11], [0, 0.1]], 11);
      crown(M, 'herb', [0, 0.17, 0], [0.075, 0.08, 0.075], 20, 0.09, seed);
    },
    k
  );
}
function basket(M, w, h, d, x, y, z) {
  M.mat('wicker').box(w, h, d, x, y, z, 'lrkf');
  M.box(w - 0.05, 0.004, d - 0.05, x, y + h - 0.05, z, 't');
  M.tube(
    [
      [x - w / 2, y + h, z - d / 2], [x + w / 2, y + h, z - d / 2], [x + w / 2, y + h, z + d / 2],
      [x - w / 2, y + h, z + d / 2],
    ],
    0.014,
    5,
    true
  );
}
/** Матовый шар-абажур на штанге: начало — потолок. */
function pendant(M, drop, r) {
  M.mat('gold').cyl(0.055, 0.045, 0.025, 16, 0, -0.025, 0);
  M.cyl(0.007, 0.007, drop - 0.12, 6, 0, -drop + 0.1, 0, false);
  M.lathe([[0.05, 0], [0.055, 0.04], [0.02, 0.1], [0, 0.11]], 14, 0, -drop, 0);
  M.mat('shade').lathe(
    [
      [r * 0.35, -r * 1.36], [r * 0.7, -r * 1.24], [r * 0.93, -r * 1.0], [r, -r * 0.72], [r * 0.93, -r * 0.42],
      [r * 0.7, -r * 0.16], [0.055, 0.012],
    ],
    18,
    0,
    -drop,
    0
  );
  M.mat('bulb').ball(0.032, 6, 0, -drop - r * 0.7, 0);
}

export default {
  zone: 'kitchen',
  text: 'Плита под белёной вытяжкой, мойка между восточными окнами и остров образуют рабочий треугольник. Дверь у южной стены ведёт прямо в столовую, западная — в садовую галерею.',
  items: [
    { id: 'kitchen-range', title: 'Плита', type: 'range', x: 7.9, z: -8.575, w: 1.1, d: 0.7, h: 0.94 },
    {
      id: 'kitchen-base-l',
      title: 'Рабочий стол слева от плиты',
      type: 'baseL',
      x: 7.015,
      z: -8.6,
      w: 0.65,
      d: 0.65,
      h: CH,
    },
    {
      id: 'kitchen-base-r',
      title: 'Рабочий стол справа от плиты',
      type: 'baseR',
      x: 8.785,
      z: -8.6,
      w: 0.65,
      d: 0.65,
      h: CH,
    },
    {
      id: 'kitchen-splash',
      title: 'Фартук',
      type: 'splash',
      x: 7.9,
      z: -8.925,
      y: 0.9,
      w: 2.42,
      d: 0.02,
      h: 0.92,
      solid: false,
    },
    { id: 'kitchen-hood', title: 'Вытяжка', type: 'hood', x: 7.9, z: -8.625, y: 1.72, w: 1.36, d: 0.6, h: 1.58 },
    { id: 'kitchen-shelf-l', type: 'spiceshelf', x: 6.97, z: -8.835, y: 1.42, w: 0.5, d: 0.18, h: 0.5, solid: false },
    { id: 'kitchen-shelf-r', type: 'panrail', x: 8.86, z: -8.87, y: 1.12, w: 0.5, d: 0.1, h: 0.75, solid: false },
    { id: 'kitchen-fridge', title: 'Холодильный шкаф', type: 'fridge', x: 11.36, z: -8.565, w: 1.34, d: 0.72, h: 2.3 },
    { id: 'kitchen-sink', title: 'Мойка', type: 'sink', x: 11.725, z: -4.5, ry: -T, w: 2.24, d: 0.65, h: CH },
    {
      id: 'kitchen-sink-splash',
      type: 'sinksplash',
      x: 12.05,
      z: -4.5,
      y: 0.9,
      ry: -T,
      w: 2.24,
      d: 0.02,
      h: 0.62,
      solid: false,
    },
    {
      id: 'kitchen-rack',
      title: 'Полка для посуды',
      type: 'platerack',
      x: 11.93,
      z: -4.5,
      y: 1.56,
      ry: -T,
      w: 2.0,
      d: 0.24,
      h: 0.66,
    },
    { id: 'kitchen-island', title: 'Остров', type: 'island', x: 7.9, z: -6.1, w: 3.0, d: 1.15, h: CH },
    {
      id: 'kitchen-island-things',
      type: 'islandthings',
      x: 7.9,
      z: -6.1,
      y: CH,
      w: 2.8,
      d: 0.9,
      h: 0.45,
      solid: false,
    },
    {
      id: 'kitchen-table',
      title: 'Дубовый столик',
      type: 'table',
      x: BT[0],
      z: BT[1],
      w: 1.4,
      d: 1.4,
      h: 0.76,
      round: true,
      solid: false,
    },
    { id: 'kitchen-table-core', x: BT[0], z: BT[1], w: 0.6, d: 0.6, h: 0.76, round: true },
    ...stools,
    {
      id: 'kitchen-pantry',
      title: 'Кладовой шкаф',
      type: 'tallL',
      x: 7.38,
      z: -0.42,
      ry: Math.PI,
      w: 1.14,
      d: 0.64,
      h: 2.5,
    },
    {
      id: 'kitchen-coffee',
      title: 'Стойка для кофе',
      type: 'coffee',
      x: 9.4,
      z: -0.42,
      ry: Math.PI,
      w: 2.88,
      d: 0.64,
      h: CH,
    },
    {
      id: 'kitchen-uppers',
      title: 'Стеклянные шкафчики',
      type: 'uppers',
      x: 9.4,
      z: -0.28,
      y: 1.5,
      ry: Math.PI,
      w: 2.88,
      d: 0.36,
      h: 1.0,
    },
    {
      id: 'kitchen-ovens',
      title: 'Духовые шкафы',
      type: 'tallR',
      x: 11.42,
      z: -0.42,
      ry: Math.PI,
      w: 1.14,
      d: 0.64,
      h: 2.5,
    },
    {
      id: 'kitchen-dresser',
      title: 'Полки с припасами',
      type: 'dresser',
      x: 3.93,
      z: -2.75,
      ry: T,
      w: 2.5,
      d: 0.44,
      h: 2.3,
    },
    { id: 'kitchen-wine', title: 'Винная стойка', type: 'wine', x: 4.42, z: -8.72, w: 1.0, d: 0.36, h: 1.0 },
    {
      id: 'kitchen-herbs-w',
      title: 'Травы на подоконнике',
      type: 'herbs',
      x: 5.9,
      z: -9.05,
      y: 0.65,
      w: 1.2,
      d: 0.2,
      h: 0.32,
      solid: false,
    },
    { id: 'kitchen-herbs-e', type: 'herbs', x: 9.9, z: -9.05, y: 0.65, w: 1.2, d: 0.2, h: 0.32, solid: false },
    { id: 'kitchen-radiator-w', type: 'radiator', x: 5.9, z: -8.83, w: 1.1, d: 0.16, h: 0.52 },
    { id: 'kitchen-radiator-e', type: 'radiator', x: 9.9, z: -8.83, w: 1.1, d: 0.16, h: 0.52 },
    ...[[5.9, -8.925, 0], [9.9, -8.925, 0], [12.05, -2.6, -T], [12.05, -6.4, -T]].map(([x, z, ry], i) => ({
      id: 'kitchen-blind-' + (i + 1),
      type: 'blind',
      x,
      z,
      ry,
      y: 2.32,
      w: 1.44,
      d: 0.1,
      h: 0.6,
      solid: false,
    })),
    ...[6.9, 7.9, 8.9].map((x, i) => ({
      id: 'kitchen-pendant-' + (i + 1),
      title: 'Подвес',
      type: 'pendant',
      x,
      z: -6.1,
      y: 1.95,
      w: 0.32,
      d: 0.32,
      h: 1.35,
      solid: false,
    })),
    {
      id: 'kitchen-pendant-table',
      title: 'Лампа над столиком',
      type: 'pendantBig',
      x: BT[0],
      z: BT[1],
      y: 1.75,
      w: 0.5,
      d: 0.5,
      h: 1.55,
      solid: false,
    },
  ],
  build: {
    baseL(M, it) {
      base(M, 'cabinet', -it.w / 2, it.d, [[it.w, 'drawers']]);
      top(M, it.w, it.d);
      M.at(-0.05, CH, -0.12, 0, () => {
        M.mat('porcelain').lathe(
          [[0, 0], [0.055, 0], [0.065, 0.02], [0.06, 0.15], [0.066, 0.16], [0.056, 0.15], [0.052, 0.05]],
          14
        );
        M.mat('oak');
        for (const [a, l] of [[0.2, 0.3], [2.3, 0.28], [4.2, 0.32]])
          M.at(Math.cos(a) * 0.02, 0.03, Math.sin(a) * 0.02, a, () =>
            M.tilt(2, -0.14, () => {
              M.cyl(0.006, 0.006, l - 0.06, 5, 0, 0, 0, false);
              M.lathe([[0, 0], [0.02, 0.02], [0.022, 0.045], [0, 0.07]], 6, 0, l - 0.07, 0);
            })
          );
      });
      bottle0(M, 0.16, -0.16, 0.27, 'liquor');
    },
    baseR(M, it) {
      base(M, 'cabinet', -it.w / 2, it.d, [[it.w, 'mix']]);
      top(M, it.w, it.d);
      M.at(0.02, CH, -0.14, 0, () => {
        M.mat('butcher');
        M.tilt(0, -0.2, () => M.rbox(0.36, 0.44, 0.025, 0.012, 0.0, 0.0, -0.03, 0, 1));
      });
      M.mat('porcelain').lathe(
        [[0, 0], [0.05, 0], [0.1, 0.06], [0.115, 0.1], [0.09, 0.06], [0, 0.02]],
        16, -0.14, CH, 0.02
      );
      for (let i = 0; i < 4; i++)
        M.mat('paper').ball(
          0.026,
          7,
          -0.14 + 0.045 * Math.cos(i * 1.6),
          CH + 0.065,
          0.02 + 0.045 * Math.sin(i * 1.6),
          1.2
        );
    },
    splash(M, it) {
      M.mat('glazeTile').box(it.w, 0.68, 0.014, 0, 0, 0.007, 'lrtf', 0.18);
      M.box(1.2, 0.86, 0.016, 0, 0, 0.008, 'f', 0.18);
      M.mat('trim').box((it.w - 1.36) / 2, 0.03, 0.03, -0.945, 0.68, 0.015);
      M.box((it.w - 1.36) / 2, 0.03, 0.03, 0.945, 0.68, 0.015);
    },
    // Плита: две духовки, шесть ручек, чугунные решётки с настоящими горелками под ними.
    range(M, it) {
      const w = it.w - 0.012,
        d = it.d,
        fz = d / 2 - 0.05;
      M.mat('iron').box(w - 0.06, 0.1, d - 0.16, 0, 0, -0.03, 'lrf');
      M.mat('enamelDark').box(w, 0.78, d - 0.05, 0, 0.1, -0.025, 'lrbkf');
      M.box(w, 0.035, d - 0.02, 0, 0.88, -0.01, 'lrbkf');
      M.mat('steel').box(w - 0.03, 0.002, d - 0.05, 0, 0.913, -0.012, 't');
      for (const [x, q] of [[-0.2, 0.66], [0.345, 0.38]]) {
        M.mat('enamelDark').rbox(q, 0.46, 0.035, 0.01, x, 0.23, fz + 0.012, 0, 1);
        M.mat('ovenGlass').box(q - 0.17, 0.2, 0.004, x, 0.32, fz + 0.031, 'f', 1);
        M.mat('gold');
        panelFrame(M, x - q / 2 + 0.075, 0.31, x + q / 2 - 0.075, 0.53, fz + 0.03, 0.012, 0.006);
        M.tube(
          [
            [x - q / 2 + 0.05, 0.63, fz + 0.03], [x - q / 2 + 0.05, 0.63, fz + 0.075],
            [x + q / 2 - 0.05, 0.63, fz + 0.075], [x + q / 2 - 0.05, 0.63, fz + 0.03],
          ],
          0.01,
          8
        );
      }
      M.mat('enamelDark').box(w - 0.04, 0.07, 0.02, 0, 0.135, fz + 0.01, 'lrtbf');
      M.mat('gold').box(w - 0.02, 0.012, 0.012, 0, 0.71, fz + 0.006, 'lrtbf');
      for (let i = 0; i < 6; i++)
        M.at(-0.42 + i * 0.168, 0.8, fz, 0, () =>
          M.tilt(0, T, () => {
            M.mat('gold').lathe([[0.033, 0], [0, 0.007]], 12);
            M.mat('ebony').lathe([[0.022, 0.004], [0.019, 0.036], [0, 0.038]], 9);
          })
        );
      M.mat('gold');
      grip(M, [-w / 2 + 0.03, 0.85], [w / 2 - 0.03, 0.85], fz, d / 2 - 0.012, 0.009);
      for (const x of [-0.36, 0, 0.36])
        for (const z of [-0.17, 0.13]) {
          M.mat('iron').lathe([[0.05, 0], [0.05, 0.01], [0, 0.016]], 12, x, 0.914, z);
          for (const s of [-1, 1]) {
            M.box(0.31, 0.02, 0.01, x, 0.928, z + s * 0.135, 'tf', 1);
            M.box(0.01, 0.02, 0.27, x + s * 0.15, 0.928, z, 'lrt', 1);
            M.box(0.1, 0.012, 0.01, x + s * 0.1, 0.936, z, 'tf', 1);
            M.box(0.01, 0.012, 0.09, x, 0.936, z + s * 0.09, 'lrt', 1);
          }
        }
      pot(M, -0.36, 0.948, -0.15, 0.115, 0.15);
      M.at(0, 0.948, 0.13, 0.6, () => kettle(M));
      pot(M, 0.36, 0.948, 0.1, 0.1, 0.09, 'enamel');
    },
    // Вытяжка: белёный колпак своим объёмом до потолка; снизу открытая полость с фильтром и светом.
    hood(M, it) {
      const w = it.w,
        d = it.d,
        H = it.h,
        zb = -d / 2,
        h0 = 0.2;
      M.mat('plaster');
      const lvl = Array.from({ length: 9 }, (_, i) => {
        const t = i / 8,
          k = (1 - t) ** 2.2;
        return [h0 + (0.86 - h0) * t, 0.4 + (w / 2 - 0.05 - 0.4) * k, zb + 0.34 + (d - 0.05 - 0.34) * k];
      });
      lvl.push([H, 0.4, zb + 0.34]);
      for (let i = 0; i + 1 < lvl.length; i++) {
        const [y0, x0, z0] = lvl[i],
          [y1, x1, z1] = lvl[i + 1];
        M.quad([-x0, y0, z0], [x0, y0, z0], [x1, y1, z1], [-x1, y1, z1]);
        M.quad([x0, y0, z0], [x0, y0, zb], [x1, y1, zb], [x1, y1, z1]);
        M.quad([-x0, y0, zb], [-x0, y0, z0], [-x1, y1, z1], [-x1, y1, zb]);
      }
      M.mat('trim');
      for (const s of [-1, 1]) M.box(0.03, h0, d - 0.03, s * (w / 2 - 0.045), 0, -0.015, 'lrtbf');
      M.box(w - 0.06, h0, 0.03, 0, 0, d / 2 - 0.045, 'tbkf');
      const P = [[-w / 2 + 0.03, zb], [-w / 2 + 0.03, d / 2 - 0.03], [w / 2 - 0.03, d / 2 - 0.03], [w / 2 - 0.03, zb]];
      M.molding([[0, 0], [0.02, 0], [0.02, 0.025], [0, 0.035]], P, 0);
      M.molding([[0, 0.13], [0.012, 0.14], [0.03, 0.175], [0.03, 0.2], [0, 0.2]], P, 0);
      M.molding(
        [[0, 0], [0.02, 0], [0.05, 0.05], [0.05, 0.07], [0, 0.07]],
        [[-0.4, zb], [-0.4, zb + 0.34], [0.4, zb + 0.34], [0.4, zb]],
        0.86
      );
      M.mat('steel').box(w - 0.1, 0.01, d - 0.06, 0, 0.1, -0.02, 'b');
      M.mat('iron');
      for (let i = 0; i < 9; i++) M.box(0.9, 0.006, 0.012, 0, 0.094, -0.2 + i * 0.045, 'lrbkf', 1);
      M.mat('bulb');
      for (const s of [-1, 1])
        M.lathe([[0, 0], [0.04, 0.004], [0.04, 0.012]], 14, s * 0.54, 0.088, 0.02);
    },
    spiceshelf(M, it) {
      M.mat('oak');
      for (const y of [0.02, 0.26]) M.box(it.w, 0.022, it.d, 0, y, 0);
      for (const s of [-1, 1])
        M.mat('gold').tube([[s * 0.2, 0.02, 0.05], [s * 0.2, -0.09, -0.085]], 0.005, 5);
      const f = ['spice', 'grain', 'lemon', 'bark', 'grain', 'spice', 'herbDry', 'grain'];
      for (let i = 0; i < 8; i++)
        jar(
          M,
          -0.18 + (i % 4) * 0.12,
          i < 4 ? 0.042 : 0.282,
          0.0,
          0.13 + 0.02 * ((i * 5) % 3),
          0.042,
          f[i] === 'herbDry' ? 'wicker' : f[i]
        );
    },
    panrail(M) {
      M.mat('gold').tube([[-0.24, 0.7, 0.03], [0, 0.7, 0.03], [0.24, 0.7, 0.03]], 0.008, 7);
      for (const s of [-1, 1])
        M.tube([[s * 0.22, 0.7, -0.05], [s * 0.22, 0.7, 0.03]], 0.007, 6);
      for (const [x, r] of [[-0.14, 0.088], [0.1, 0.115]])
        hungPan(M, x, 0.69, 0.0, r);
    },
    fridge(M, it) {
      // «ледник»: эмалевые дверцы на латунных петлях; верх — шкаф с молоком, низ — выдвижной ящик с хлебом
      const w = it.w,
        d = it.d,
        h = it.h,
        fz = d / 2 - 0.05,
        bk = -d / 2 + 0.03,
        L = -w / 2 + 0.02,
        R = L + 0.92,
        m = (L + R) / 2,
        OPEN = 1.5,
        PULL = 0.55;
      M.mat('iron').box(w - 0.04, 0.09, d - 0.1, 0, 0, -0.03, 'lrf');
      M.mat('cabinet').box(w, h - 0.18, d - 0.06, 0, 0.09, -0.03, 'lrk');
      M.molding(
        [[0, 0], [0.015, 0], [0.05, 0.05], [0.05, 0.07], [0, 0.09]],
        [[-w / 2, -d / 2], [-w / 2, fz], [w / 2, fz], [w / 2, -d / 2]],
        h - 0.09, false, 0.5
      );
      M.box(w, 0.002, d - 0.05, 0, h - 0.002, -0.025, 't');
      // лицевая рама вокруг проёмов и правый узкий шкаф
      M.mat('cabinet').box(0.02, h - 0.18, 0.02, -w / 2 + 0.01, 0.09, fz, 'f');
      M.box(R - L, 0.03, 0.02, m, 0.09, fz, 'f');
      M.box(R - L, 0.02, 0.02, m, 0.725, fz, 'f');
      M.box(R - L, h - 0.18 - 2.18 + 0.09, 0.02, m, 2.18, fz, 'f');
      M.box(w / 2 - R - 0.02, h - 0.18, 0.02, (R + 0.02 + w / 2) / 2, 0.09, fz, 'f');
      // шкаф внутри: белая эмаль, полки, молоко в бутылках, масло, сыр
      {
        const H = 2.17 - 0.75,
          D = fz - bk,
          zc = (fz + bk) / 2;
        M.mat('enamel')
          .box(R - L, H, 0.01, m, 0.75, bk, 'f')
          .box(0.01, H, D, L, 0.75, zc, 'r')
          .box(0.01, H, D, R, 0.75, zc, 'l')
          .box(R - L, 0.01, D, m, 0.74, zc, 't')
          .box(R - L, 0.01, D, m, 2.17, zc, 'b');
      }
      for (const y of [1.12, 1.5, 1.86])
        M.mat('glass').box(R - L - 0.04, 0.008, fz - bk - 0.04, m, y, (fz + bk) / 2 - 0.01);
      for (let k = 0; k < 3; k++)
        M.at(L + 0.16 + k * 0.12, 1.128, bk + 0.12 + (k % 2) * 0.06, 0, () => {
          M.mat('milk').lathe(
            [[0, 0], [0.036, 0], [0.038, 0.13], [0.024, 0.19], [0.017, 0.215], [0.017, 0.24], [0, 0.24]],
            14
          );
          M.mat('gold').cyl(0.019, 0.019, 0.012, 10, 0, 0.236, 0);
        });
      M.mat('bread').ball(0.07, 10, m + 0.22, 1.56, bk + 0.18, 1, 0.55, 1);
      M.mat('porcelain').box(0.16, 0.05, 0.1, m + 0.2, 1.888, bk + 0.16);
      M.mat('lemon').box(0.12, 0.04, 0.07, m + 0.2, 1.938, bk + 0.16);
      M.mat('ivory').box(0.12, 0.06, 0.08, m - 0.05, 1.508, bk + 0.14);
      M.mat('copper').lathe(
        [[0, 0], [0.06, 0], [0.065, 0.11], [0.05, 0.13], [0, 0.13]],
        14, m - 0.25, 1.868, bk + 0.13
      );
      // две верхние дверцы: запечены открытыми, закрываются поворотом
      const leaf = (q, x0, x1) =>
        part(
          M,
          {
            id: 'fridge:' + q,
            zone: 'kitchen',
            kind: 'door',
            door: 'fridge',
            pivot: [it.x + (q ? x1 : x0), 0, it.z + fz + 0.022],
            axis: [0, 1, 0],
            closed: q ? -OPEN : OPEN,
          },
          () =>
            M.at(q ? x1 : x0, 0, fz + 0.022, q ? OPEN : -OPEN, () => {
              const W = x1 - x0,
                cx = q ? -W / 2 : W / 2;
              M.mat('enamel').rbox(W, 2.18 - 0.74, 0.05, 0.016, cx, 0.74, 0, 0, 1);
              M.mat('gold');
              grip(
                M,
                [cx + (q ? -1 : 1) * (W / 2 - 0.05), 1.2],
                [cx + (q ? -1 : 1) * (W / 2 - 0.05), 1.66],
                0.023,
                0.058,
                0.01
              );
              for (const y of [0.9, 2.02]) M.cyl(0.008, 0.008, 0.1, 7, 0, y - 0.05, 0.008);
            })
        );
      leaf(0, L, m - 0.004);
      leaf(1, m + 0.004, R);
      // нижний ящик: запечён выдвинутым, внутри — каравай и батоны под льняной салфеткой
      part(
        M,
        {
          id: 'fridge:drawer',
          zone: 'kitchen',
          kind: 'drawer',
          door: 'fridge-drawer',
          dir: [0, 0, 1],
          closed: -PULL,
          pivot: [0, 0, 0],
          axis: [0, 1, 0],
        },
        () =>
          M.at(0, 0, PULL, 0, () => {
            M.mat('enamel').rbox(R - L, 0.6, 0.05, 0.016, m, 0.12, fz + 0.022, 0, 1);
            M.mat('gold');
            grip(M, [m - 0.22, 0.62], [m + 0.22, 0.62], fz + 0.045, fz + 0.08, 0.01);
            {
              const W = R - L - 0.06,
                D = fz - bk - 0.08,
                zc = (fz + bk) / 2 - 0.02;
              M.mat('oak')
                .box(W, 0.37, 0.015, m, 0.32, zc - D / 2, 'fkt')
                .box(0.015, 0.37, D, m - W / 2, 0.32, zc, 'lrt')
                .box(0.015, 0.37, D, m + W / 2, 0.32, zc, 'lrt')
                .box(W, 0.01, D, m, 0.32, zc, 'tb');
            }
            M.mat('linen').box(R - L - 0.1, 0.004, fz - bk - 0.12, m, 0.33, (fz + bk) / 2 - 0.02, 't');
            M.mat('bread').lathe(
              [[0, 0], [0.12, 0], [0.135, 0.03], [0.13, 0.07], [0.105, 0.12], [0.055, 0.15], [0, 0.155]],
              20, m - 0.17, 0.334, -0.04
            );
            for (const [x, z] of [[0.1, -0.1], [0.22, -0.02], [0.28, -0.14]])
              M.mat('bread').lathe(
                [[0, 0], [0.028, 0.006], [0.04, 0.04], [0.041, 0.3], [0.03, 0.34], [0, 0.35]],
                12, m + x, 0.334, z
              );
          })
      );
    },
    // Мойка: в мраморе вырез, под ним керамическая чаша с видимым дном и сливом.
    sink(M, it) {
      const w = it.w,
        d = it.d,
        bw = 0.78,
        bz0 = -d / 2 + 0.13,
        bz1 = d / 2 + 0.005,
        dep = 0.23,
        y1 = CH - 0.012;
      base(M, 'cabinet', -w / 2, d, [[(w - 0.84) / 2, 'mix']]);
      base(M, 'cabinet', 0.42, d, [[(w - 0.84) / 2, 'drawers']]);
      M.mat('iron').box(0.84, 0.1, d - 0.12, 0, 0, -0.03, 'f');
      M.mat('cabinet').box(0.84, 0.54, d - 0.03, 0, 0.1, -0.015, 'f');
      front(M, 'cabinet', -0.416, 0.105, 0, 0.635, d / 2 - 0.03, 'r', 0.55);
      front(M, 'cabinet', 0, 0.105, 0.416, 0.635, d / 2 - 0.03, 'l', 0.55);
      const sw = (w - bw) / 2;
      for (const s of [-1, 1]) top(M, sw, d, CH, 'marble', s * (w / 2 - sw / 2));
      top(M, bw, bz0 + d / 2, CH, 'marble', 0, -d / 2 + (bz0 + d / 2) / 2);
      const e = 0.03,
        X = bw / 2,
        x = X - e,
        z0 = bz0 + e,
        z1 = bz1 - 0.045,
        yb = y1 - dep;
      M.mat('porcelain');
      M.box(bw, dep + 0.03, 0.001, 0, yb - 0.03, bz1, 'f');
      M.box(0.001, dep + 0.03, bz1 - bz0, X, yb - 0.03, (bz0 + bz1) / 2, 'r');
      M.box(0.001, dep + 0.03, bz1 - bz0, -X, yb - 0.03, (bz0 + bz1) / 2, 'l');
      M.box(bw, 0.001, bz1 - z1, 0, y1 - 0.001, (z1 + bz1) / 2, 't');
      M.box(bw, 0.001, e, 0, y1 - 0.001, bz0 + e / 2, 't');
      for (const s of [-1, 1]) M.box(e, 0.001, z1 - z0, s * (X - e / 2), y1 - 0.001, (z0 + z1) / 2, 't');
      const q = 0.03,
        st = 0.1;
      M.quad([-x, y1, z0], [-x + q, yb, z0 + q], [x - q, yb, z0 + q], [x, y1, z0], st);
      M.quad([x, y1, z1], [x - q, yb, z1 - q], [-x + q, yb, z1 - q], [-x, y1, z1], st);
      M.quad([-x, y1, z1], [-x + q, yb, z1 - q], [-x + q, yb, z0 + q], [-x, y1, z0], st);
      M.quad([x, y1, z0], [x - q, yb, z0 + q], [x - q, yb, z1 - q], [x, y1, z1], st);
      M.quad([-x + q, yb, z1 - q], [x - q, yb, z1 - q], [x - q, yb, z0 + q], [-x + q, yb, z0 + q], st);
      M.mat('gold').lathe(
        [[0.042, 0], [0.042, 0.004], [0.03, 0.002], [0, 0.002]],
        18,
        0,
        yb,
        (z0 + z1) / 2
      );
      // смеситель-мост
      const fz = -d / 2 + 0.07;
      for (const s of [-1, 1]) {
        M.lathe(
          [[0.026, 0], [0.026, 0.008], [0.013, 0.014], [0.013, 0.1], [0.018, 0.105], [0.018, 0.12], [0, 0.125]],
          12, s * 0.1, CH, fz
        );
        M.tube(
          [[s * 0.1, CH + 0.135, fz - 0.035], [s * 0.1, CH + 0.135, fz], [s * 0.1, CH + 0.135, fz + 0.035]],
          0.007, 6
        );
        M.mat('porcelain').ball(0.011, 8, s * 0.1, CH + 0.135, fz + 0.04);
        M.mat('gold');
      }
      M.tube([[-0.1, CH + 0.08, fz], [0, CH + 0.08, fz], [0.1, CH + 0.08, fz]], 0.011, 8);
      M.tube(
        Array.from({ length: 13 }, (_, i) => {
          const t = i / 12;
          if (t < 0.4) return [0, CH + 0.08 + (0.2 * t) / 0.4, fz];
          const a = ((t - 0.4) / 0.6) * Math.PI * 1.05;
          return [0, CH + 0.28 + 0.095 * Math.sin(a), fz + 0.095 * (1 - Math.cos(a))];
        }),
        0.011,
        9
      );
      M.at(-0.75, CH, -0.05, 0, () => {
        M.mat('butcher').rbox(0.4, 0.025, 0.3, 0.008, 0, 0, 0, 0, 1);
        for (const [x, z, r] of [[-0.08, 0, 0.042], [0.02, 0.04, 0.045], [0.07, -0.05, 0.04]])
          M.mat('tomato').ball(r, 9, x, 0.025 + r * 0.85, z, 0.86);
      });
      M.at(0.62, CH, -0.14, 0.4, () => {
        M.mat('bottle').lathe([[0, 0], [0.036, 0], [0.036, 0.13], [0.014, 0.16], [0.014, 0.18], [0, 0.18]], 12);
        M.mat('gold').tube([[0, 0.18, 0], [0, 0.215, 0], [0.045, 0.21, 0]], 0.005, 5);
      });
      M.mat('linen').rbox(0.24, 0.045, 0.16, 0.015, 0.86, CH, -0.02, 0, 1);
      M.mat('wicker').lathe([[0, 0], [0.03, 0], [0.035, 0.04], [0, 0.05]], 10, 0.62, CH, 0.02);
    },
    sinksplash(M, it) {
      M.mat('glazeTile').box(it.w, it.h - 0.03, 0.014, 0, 0, 0.007, 'lrtf', 0.18);
      M.mat('trim').box(it.w, 0.03, 0.03, 0, it.h - 0.03, 0.015);
    },
    platerack(M, it) {
      const w = it.w,
        d = it.d;
      M.mat('oak');
      for (const y of [0, 0.3]) M.box(w, 0.025, d, 0, y, 0);
      for (const x of [-w / 2 + 0.012, -0.36, 0.36, w / 2 - 0.012]) M.box(0.024, 0.58, d, x, 0, 0);
      M.box(w, 0.024, d, 0, 0.58, 0);
      M.molding(
        [[0, 0], [0.03, 0.04], [0.03, 0.055], [0, 0.055]],
        [[-w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2]],
        0.6, false, 0.5
      );
      M.box(w, 0.002, d, 0, 0.652, 0, 't');
      for (let i = 0; i < 9; i++) {
        const x = -0.29 + i * 0.073;
        M.mat('oak').cyl(0.005, 0.005, 0.275, 5, x - 0.036, 0.025, 0.08, false);
        M.at(x, 0.15, -0.01, 0, () =>
          M.tilt(2, -T + 0.12, () =>
            M.mat(i % 4 === 2 ? 'cobalt' : 'porcelain').lathe([[0.07, 0], [0.12, 0.016], [0, 0.008]], 12)
          )
        );
      }
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const x = s * 0.68 + (i - 1) * 0.17;
          cup(M, x, 0.025, 0.02, 0.04, 0.08);
          M.tube(
            [[x + 0.034, 0.065, 0.02], [x + 0.062, 0.06, 0.02], [x + 0.058, 0.03, 0.02], [x + 0.032, 0.026, 0.02]],
            0.005, 4
          );
        }
      for (let i = 0; i < 3; i++)
        M.mat('porcelain').lathe([[0.045, 0], [0.1, 0.06], [0.09, 0.055], [0, 0.02]], 14, -0.68, 0.325 + i * 0.026, 0);
      jug(M, 0.6, 0.325, 0, 0.21, 'cobalt');
      jug(M, 0.82, 0.325, 0, 0.17, 'porcelain');
      pot(M, 0, 0.325, 0, 0.1, 0.11);
    },
    // Остров: по бокам тумбы, посередине сквозная для взгляда ниша с корзинами.
    island(M, it) {
      const d = it.d,
        mat = 'cabinetBlue',
        bd = d - 0.1;
      top(M, it.w, d, CH, 'butcher');
      for (const s of [-1, 1])
        for (const [ry, kind] of [
          [0, 'mix'],
          [Math.PI, 'drawers'],
        ])
          M.at(s * 0.98, 0, 0, ry, () => M.at(0, 0, bd / 4, 0, () => base(M, mat, -0.44, bd / 2, [[0.88, kind]])));
      for (const s of [-1, 1])
        M.at(s * 1.42, 0, 0, s * T, () => {
          for (const x of [-0.26, 0.26]) {
            M.mat(mat);
            panelFrame(M, x - 0.2, 0.18, x + 0.2, CH - 0.12, 0.001, 0.03, 0.012);
          }
        });
      M.mat('iron').box(1.08, 0.1, bd - 0.14, 0, 0, 0, 'kf');
      M.mat(mat).box(1.08, 0.03, bd - 0.04, 0, 0.1, 0, 'tkf');
      M.box(1.08, 0.78, 0.02, 0, 0.1, 0, 'kf');
      M.mat('oak').box(1.08, 0.025, bd - 0.06, 0, 0.48, 0, 'tbkf');
      M.mat(mat);
      for (const s of [-1, 1]) M.box(1.08, 0.05, 0.02, 0, CH - 0.09, s * (bd / 2 - 0.02), 'bkf');
      for (const q of [-1, 1])
        M.at(0, 0, 0, q > 0 ? 0 : Math.PI, () => {
          basket(M, 0.44, 0.24, 0.32, -0.27, 0.13, 0.27);
          basket(M, 0.44, 0.24, 0.32, 0.27, 0.13, 0.27);
          pot(M, -0.32, 0.505, 0.26, 0.13, 0.13);
          if (q > 0) pot(M, 0.03, 0.505, 0.26, 0.11, 0.1, 'enamel');
          for (let i = 0; i < 3; i++)
            M.mat('porcelain').lathe(
              [[0.06, 0], [0.13, 0.07], [0.12, 0.062], [0, 0.012]],
              14, 0.35, 0.505 + i * 0.03, 0.26
            );
        });
    },
    islandthings(M) {
      M.at(-0.95, 0, 0.12, 0.15, () => {
        M.mat('oak').rbox(0.52, 0.028, 0.32, 0.01, 0, 0, 0, 0, 1);
        M.at(-0.05, 0.028, 0, 0.35, () => {
          M.mat('bread').surface(
            (a, t) => {
              const u = 0.985 * (2 * t - 1),
                k = Math.sqrt(1 - u * u) ** 0.7,
                q = a * 2 * Math.PI;
              return [u * 0.17, Math.max(0, 0.03 + 0.055 * k * Math.sin(q)), -0.06 * k * Math.cos(q)];
            },
            14,
            9,
            0.3,
            0.3
          );
          M.mat('grain');
          for (const x of [-0.08, -0.03, 0.02, 0.07])
            M.tube([[x - 0.012, 0.076, -0.032], [x, 0.086, 0], [x + 0.012, 0.076, 0.032]], 0.005, 5);
        });
        M.at(0.18, 0.028, 0.03, -0.1, () => {
          M.mat('steel').box(0.028, 0.003, 0.19, 0, 0.002, -0.04, flat, 1);
          M.mat('ebony').box(0.024, 0.014, 0.11, 0, 0, 0.11, flat, 1);
        });
      });
      M.at(0.02, 0, -0.05, 0, () => {
        M.mat('enamel').lathe(
          [[0, 0], [0.07, 0], [0.15, 0.06], [0.185, 0.115], [0.176, 0.112], [0.14, 0.065], [0, 0.03]],
          22
        );
        for (let i = 0; i < 7; i++) {
          const a = i * 1.257,
            q = i < 5 ? 0.08 : 0.03;
          M.mat('lemon').ball(0.036, 7, Math.cos(a) * q, i < 5 ? 0.09 : 0.135, Math.sin(a) * q, 0.9);
        }
      });
      herbPot(M, 1.16, 0, -0.18, 41, 1.45);
      herbPot(M, 0.98, 0, -0.26, 42, 1.25);
      M.at(0.75, 0, 0.12, 0, () => {
        M.mat('marble').lathe(
          [[0, 0], [0.05, 0], [0.05, 0.02], [0.075, 0.09], [0.066, 0.09], [0.045, 0.03], [0, 0.026]],
          18
        );
        M.tilt(2, -0.5, () =>
          M.lathe([[0, 0.03], [0.016, 0.035], [0.01, 0.07], [0.012, 0.15], [0, 0.16]], 10)
        );
      });
    },
    table(M, it) {
      M.mat('oak');
      tabletop(M, circle(0.7, 36), it.h - 0.035, it.h, 3);
      M.lathe(
        [[0.05, 0.14], [0.085, 0.18], [0.085, 0.24], [0.045, 0.32], [0.07, 0.48], [0.04, 0.58], [0.2, 0.725]],
        13
      );
      for (let i = 0; i < 4; i++)
        M.at(0, 0, 0, i * T, () =>
          M.tube(
            [[0, 0.2, 0.04], [0, 0.17, 0.16], [0, 0.07, 0.3], [0, 0.026, 0.38]],
            [0.036, 0.034, 0.028, 0.026],
            8
          )
        );
      M.at(0, it.h, 0, 0, () => {
        jug(M, 0.03, 0, -0.02, 0.2, 'cobalt');
        crown(M, 'herb', [0.03, 0.29, -0.02], [0.13, 0.11, 0.13], 24, 0.12, 55);
        const r = seeded(8);
        for (let i = 0; i < 8; i++) {
          const a = i * 2.4;
          M.mat(i % 2 ? 'petalB' : 'petalC').ball(
            0.02 + r() * 0.008,
            7,
            0.03 + Math.cos(a) * 0.09,
            0.3 + r() * 0.09,
            -0.02 + Math.sin(a) * 0.09
          );
        }
        for (const a of [0.5, 3.64])
          M.at(-Math.sin(a) * 0.48, 0, -Math.cos(a) * 0.48, a, () => {
            plate(M, 0.11, 0, 0, 0, 18);
            M.mat('porcelain').lathe(
              [[0, 0], [0.026, 0], [0.042, 0.03], [0.045, 0.07], [0.041, 0.07], [0.036, 0.03], [0, 0.014]],
              14, -0.19, 0, 0.05
            );
          });
      });
    },
    // Дубовый стул с решётчатой спинкой; лицо — к +z.
    chair(M) {
      M.mat('oak');
      for (const x of [-0.17, 0.17]) {
        M.lathe([[0.013, 0], [0.019, 0.12], [0.016, 0.24], [0.02, 0.43]], 6, x, 0, 0.17);
        M.tube(
          [[x, 0, -0.21], [x, 0.44, -0.17], [x, 0.66, -0.185], [x * 0.96, 0.89, -0.22]],
          [0.014, 0.018, 0.016, 0.012],
          6
        );
        M.tube([[x, 0.2, 0.17], [x, 0.2, -0.19]], 0.009, 5);
      }
      M.tube([[-0.17, 0.2, 0], [0.17, 0.2, 0]], 0.009, 5);
      M.rbox(0.42, 0.035, 0.4, 0.014, 0, 0.43, 0.005, 0, 1);
      M.mat('wicker').box(0.32, 0.002, 0.3, 0, 0.4645, 0.01, 't');
      M.mat('oak');
      const rail = (y, h) => {
        for (const q of [1, -1])
          M.surface(
            (a, t) => {
              const u = q > 0 ? a : 1 - a;
              return [
                (u - 0.5) * 0.33,
                y + h * t,
                -0.19 - (y - 0.6) * 0.12 - 0.028 * Math.sin(Math.PI * u) + q * 0.007 - h * t * 0.12,
              ];
            },
            8,
            1,
            0.33,
            h
          );
      };
      rail(0.8, 0.075);
      rail(0.56, 0.045);
      for (const x of [-0.09, -0.03, 0.03, 0.09])
        M.tube([[x, 0.6, -0.215], [x, 0.7, -0.225], [x, 0.81, -0.24]], 0.007, 4);
    },
    tallL(M, it) {
      tall(M, it);
      const w = it.w,
        z = it.d / 2 - 0.03;
      for (const s of [-1, 1]) {
        const a = s < 0 ? -w / 2 + 0.01 : 0,
          b = a + w / 2 - 0.01;
        front(M, 'cabinet', a, 0.11, b, 0.9, z, s < 0 ? 'r' : 'l', 0.8);
        front(M, 'cabinet', a, 0.91, b, 2.36, z, s < 0 ? 'r' : 'l', 1.06);
      }
    },
    tallR(M, it) {
      tall(M, it);
      const w = it.w,
        z = it.d / 2 - 0.03;
      front(M, 'cabinet', -w / 2 + 0.01, 0.11, 0, 0.6, z, 'r', 0.5);
      front(M, 'cabinet', 0, 0.11, w / 2 - 0.01, 0.6, z, 'l', 0.5);
      for (const s of [-1, 1])
        front(
          M,
          'cabinet',
          s < 0 ? -w / 2 + 0.01 : 0,
          1.84,
          s < 0 ? 0 : w / 2 - 0.01,
          2.36,
          z,
          s < 0 ? 'r' : 'l',
          1.94
        );
      for (const s of [-1, 1]) M.mat('cabinet').box(0.2, 1.22, 0.02, s * (w / 2 - 0.11), 0.61, z + 0.01, 'lrtbf');
      for (const [y0, h] of [[0.62, 0.62], [1.26, 0.56]]) {
        M.mat('steel').box(0.7, h - 0.02, 0.024, 0, y0, z + 0.012, 'lrtbf');
        M.mat('ovenGlass').box(0.6, h - 0.24, 0.004, 0, y0 + 0.05, z + 0.025, 'lrtf', 1);
        M.box(0.66, 0.09, 0.004, 0, y0 + h - 0.125, z + 0.025, 'f', 1);
        M.mat('gold').tube(
          [
            [-0.27, y0 + h - 0.16, z + 0.026], [-0.27, y0 + h - 0.16, z + 0.07], [0.27, y0 + h - 0.16, z + 0.07],
            [0.27, y0 + h - 0.16, z + 0.026],
          ],
          0.009,
          7
        );
        for (const x of [-0.2, 0.2])
          M.at(x, y0 + h - 0.08, z + 0.028, 0, () =>
            M.tilt(0, T, () =>
              M.lathe([[0.022, 0], [0.019, 0.022], [0, 0.024]], 12)
            )
          );
      }
    },
    coffee(M, it) {
      const w = it.w;
      base(M, 'cabinet', -w / 2, it.d, [
        [0.72, 'mix'],
        [0.48, 'drawers'],
        [0.48, 'drawers'],
        [0.48, 'drawers'],
        [0.72, 'mix'],
      ]);
      top(M, w, it.d);
      M.mat('glazeTile').box(w, 0.58, 0.014, 0, CH, -it.d / 2 + 0.007, 'f', 0.18);
      M.at(-0.1, CH, -0.06, 0, () => {
        // рычажная кофемашина
        M.mat('steel').rbox(0.52, 0.05, 0.36, 0.015, 0, 0.02, 0, 0, 1);
        M.mat('gold').rbox(0.56, 0.16, 0.24, 0.05, 0, 0.27, -0.04, 0, 2);
        M.mat('steel').box(0.46, 0.21, 0.12, 0, 0.065, -0.1, 'lrf');
        M.mat('gold').box(0.5, 0.012, 0.22, 0, 0.44, -0.04);
        for (const s of [-1, 1]) {
          M.mat('steel').cyl(0.036, 0.036, 0.09, 14, s * 0.13, 0.2, 0.07);
          M.tube(
            [[s * 0.13, 0.215, 0.1], [s * 0.13, 0.205, 0.2]],
            [0.01, 0.014],
            7
          );
          M.mat('ebony').tube(
            [[s * 0.13, 0.29, 0.08], [s * 0.13, 0.4, 0.13], [s * 0.13, 0.48, 0.14]],
            [0.008, 0.009, 0.014],
            7
          );
          cup(M, s * 0.13, 0.071, 0.09, 0.034, 0.05);
          cup(M, s * 0.06, 0.452, -0.03, 0.034, 0.05);
        }
      });
      M.at(0.5, CH, -0.1, 0, () => {
        M.mat('iron').lathe([[0, 0], [0.06, 0], [0.055, 0.17], [0.04, 0.2], [0, 0.2]], 16);
        M.mat('wineglass').lathe([[0.04, 0.2], [0.07, 0.34]], 16);
        M.mat('bark').lathe([[0.038, 0.205], [0.058, 0.29], [0, 0.295]], 14);
      });
      M.at(-0.95, CH, -0.06, 0, () => {
        M.mat('oak').rbox(0.42, 0.21, 0.25, 0.03, 0, 0, 0, 0, 1);
        M.mat('oak').box(0.36, 0.14, 0.008, 0, 0.03, 0.127, 'lrtbf');
        M.mat('gold').ball(0.012, 8, 0, 0.13, 0.138);
      });
      for (const [i, x] of [0.84, 0.97, 1.1, 1.23].entries())
        jar(M, x, CH, -0.12, 0.26 - i * 0.035, 0.056, ['grain', 'spice', 'grain', 'bark'][i]);
    },
    // Навесные шкафчики: рамы без глухих филёнок, за стеклом настоящие полки.
    uppers(M, it) {
      const w = it.w,
        d = it.d,
        h = it.h,
        n = 4,
        q = w / n,
        zb = -d / 2;
      M.mat('cabinet').box(w, 0.02, d, 0, 0, 0, 'btf');
      M.box(w, 0.02, d, 0, h - 0.1, 0, 'btf');
      M.box(w, h - 0.1, 0.01, 0, 0, zb + 0.005, 'f');
      for (let i = 0; i <= n; i++)
        M.box(0.02, h - 0.1, d - 0.02, -w / 2 + 0.01 + (i * (w - 0.02)) / n, 0, -0.01, 'lrf');
      M.box(w - 0.02, 0.018, d - 0.06, 0, 0.42, -0.02, 'btf');
      M.molding(
        [[0, 0], [0.015, 0], [0.045, 0.055], [0.045, 0.08], [0, 0.1]],
        [[-w / 2, d / 2], [w / 2, d / 2]].reverse(),
        h - 0.1,
        false,
        0.5
      );
      for (let i = 0; i < n; i++) {
        const a = -w / 2 + i * q + 0.003,
          b = a + q - 0.006,
          z = d / 2 + 0.008,
          f = 0.055,
          m = (a + b) / 2;
        M.mat('cabinet');
        for (const x of [a + f / 2, b - f / 2]) M.box(f, h - 0.11, 0.02, x, 0.005, z, 'lrkf');
        for (const y of [0.005, h - 0.105 - f]) M.box(q - 2 * f, f, 0.02, m, y, z, 'btkf');
        M.box(0.018, h - 0.22, 0.014, m, 0.06, z, 'lrf');
        M.box(q - 2 * f, 0.018, 0.014, m, 0.42, z, 'btf');
        M.mat('glass').box(q - 2 * f, h - 0.22, 0.003, m, 0.06, z, 'f', 1);
        M.mat('gold').ball(0.012, 6, i % 2 ? a + 0.028 : b - 0.028, 0.13, z + 0.022);
        for (const y of [0.02, 0.438]) {
          const k = (i + (y > 0.1 ? 1 : 0)) % 3;
          if (k === 0) for (const s of [-1, 1]) stack(M, 0.11, 2, m + s * 0.15, y, -0.02, 11);
          else if (k === 1)
            for (let j = 0; j < 4; j++) cup(M, m - 0.23 + j * 0.15, y, j % 2 ? 0.05 : -0.04, 0.045, 0.09, 8);
          else {
            M.mat('porcelain').lathe([[0.06, 0], [0.13, 0.09], [0.12, 0.085], [0, 0.02]], 14, m - 0.12, y, 0);
            jug(M, m + 0.15, y, 0, 0.23, i % 2 ? 'cobalt' : 'porcelain');
          }
        }
      }
    },
    dresser(M, it) {
      const w = it.w,
        d = it.d,
        h = it.h,
        r = seeded(88),
        t = 0.035,
        n = 3,
        bw = (w - t * (n + 1)) / n,
        zb = -d / 2;
      base(
        M,
        'cabinet',
        -w / 2,
        d,
        [
          [w / 3, 'mix'],
          [w / 3, 'mix'],
          [w / 3, 'mix'],
        ],
        0.8
      );
      M.mat('oak');
      slab(M, w, d, 0.835);
      const ud = 0.3,
        zc = zb + ud / 2;
      M.mat('oak');
      M.box(w - 0.02, h - 0.9, 0.012, 0, 0.835, zb + 0.006, 'f');
      for (let i = 0; i <= n; i++) M.box(t, h - 0.835 - 0.07, ud, -w / 2 + t / 2 + i * (bw + t), 0.835, zc, 'lrkf');
      const S = [0.835, 1.25, 1.6, 1.93];
      for (const y of S.slice(1)) M.box(w - 2 * t, 0.025, ud - 0.02, 0, y, zc - 0.005, 'btf');
      M.box(w, 0.02, ud, 0, h - 0.07, zc, 'btf');
      M.molding(
        [[0, 0], [0.035, 0.04], [0.035, 0.05], [0, 0.05]],
        [[-w / 2, zb], [-w / 2, zb + ud], [w / 2, zb + ud], [w / 2, zb]],
        h - 0.05, false, 0.6
      );
      M.box(w, 0.002, ud, 0, h - 0.002, zc, 't');
      const fills = ['grain', 'spice', 'bark', 'lemon', 'grain'];
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 4; k++) {
          const c = -w / 2 + t + bw / 2 + i * (bw + t),
            y = S[k] + (k ? 0.025 : 0),
            kind = (i * 2 + k) % 4;
          if (kind === 0) {
            for (let j = 0; j < 4; j++)
              jar(
                M,
                c - 0.27 + j * 0.18,
                y,
                zc - 0.01,
                0.2 + 0.045 * ((j * 2 + i) % 3) * (k ? 0.6 : 1),
                0.056,
                fills[(j + i + k) % 5]
              );
          } else if (kind === 1) {
            basket(M, 0.32, 0.19, 0.22, c - 0.19, y, zc);
            basket(M, 0.32, 0.19, 0.22, c + 0.19, y, zc);
          } else if (kind === 2) {
            let x = c - bw / 2 + 0.03;
            while (x < c + 0.06) {
              const th = 0.022 + r() * 0.025;
              M.mat('book' + (1 + Math.floor(r() * 5))).box(
                th * 0.94,
                0.2 + r() * 0.05,
                0.18,
                x + th / 2,
                y,
                zc - 0.03,
                'lrtf',
                0.5
              );
              x += th;
            }
            pot(M, c + 0.23, y, zc, 0.095, 0.1);
          } else {
            for (let j = 0; j < 2; j++)
              M.mat('enamel').lathe(
                [[0.06, 0], [0.12, 0.07], [0.11, 0.065], [0, 0.02]],
                13, c - 0.2, y + j * 0.026, zc
              );
            for (const x of [0.17]) {
              M.mat('copper').lathe([[0.07, 0], [0.085, 0.02], [0.05, 0.14], [0, 0.15]], 13, c + x, y, zc);
            }
          }
        }
    },
    wine(M, it) {
      const w = it.w,
        d = it.d,
        h = it.h;
      M.mat('oak').box(w, 0.06, d - 0.03, 0, 0, 0, 'lrkf');
      for (const s of [-1, 1]) M.box(0.03, h - 0.06, d, s * (w / 2 - 0.015), 0.06, 0, 'lrkf');
      slab(M, w, d, h);
      M.box(w - 0.04, h - 0.1, 0.01, 0, 0.06, -d / 2 + 0.01, 'f');
      const nx = 6,
        ny = 6,
        cw = (w - 0.06) / nx,
        ch = (h - 0.1) / ny;
      for (let j = 0; j < ny; j++) M.box(w - 0.06, 0.014, d - 0.02, 0, 0.06 + j * ch, 0, 'tf', 0.6);
      for (let i = 1; i < nx; i++) M.box(0.012, h - 0.1, d - 0.03, -w / 2 + 0.03 + i * cw, 0.06, -0.01, 'lrf', 0.6);
      const r = seeded(17);
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          if (r() < 0.38) continue;
          const x = -w / 2 + 0.03 + (i + 0.5) * cw,
            y = 0.076 + j * ch + 0.04;
          M.at(x, y, 0.024, 0, () =>
            M.tilt(0, T, () => {
              M.mat('bottle').lathe([[0.039, 0.04], [0.015, 0.09]], 6);
              M.mat(r() < 0.5 ? 'gold' : 'velvetRed').lathe([[0.0155, 0.085], [0.0155, 0.15], [0, 0.152]], 5);
            })
          );
        }
    },
    herbs(M) {
      for (const [i, x] of [-0.34, 0, 0.34].entries()) herbPot(M, x, 0, 0.0, 60 + i, 1.1 + 0.15 * (i % 2));
    },
    radiator(M, it) {
      const n = 11;
      M.mat('trim');
      for (let i = 0; i < n; i++) {
        const x = -it.w / 2 + 0.05 + (i * (it.w - 0.1)) / (n - 1);
        for (const z of [-0.035, 0.035])
          M.lathe([[0.025, 0.06], [0.025, it.h - 0.05]], 6, x, 0, z);
      }
      M.rbox(it.w - 0.02, 0.07, 0.13, 0.03, 0, it.h - 0.08, 0, 0, 1);
      M.rbox(it.w - 0.02, 0.06, 0.13, 0.025, 0, 0.06, 0, 0, 1);
      for (const s of [-1, 1]) M.box(0.03, 0.07, 0.1, s * (it.w / 2 - 0.12), 0, 0);
      M.mat('gold').lathe([[0, 0], [0.02, 0], [0.02, 0.04], [0, 0.05]], 10, it.w / 2 - 0.01, 0.12, 0);
    },
    // Римская штора, поднятая складками под карниз.
    blind(M, it) {
      const w = it.w,
        h = it.h;
      M.mat('trim').box(w + 0.04, 0.04, 0.07, 0, h - 0.04, 0.065);
      M.mat('linen').surface(
        (a, t) => [
          (a - 0.5) * w,
          (h - 0.04) * t + 0.012 * Math.sin(Math.PI * a) * (t - 1),
          0.06 + 0.045 * (1 - t * 0.6) * Math.abs(Math.sin(t * Math.PI * 4)),
        ],
        3,
        18,
        w,
        h * 1.4
      );
    },
    pendant(M, it) {
      M.at(0, it.h, 0, 0, () => pendant(M, it.h - 0.21, 0.155));
    },
    pendantBig(M, it) {
      M.at(0, it.h, 0, 0, () => pendant(M, it.h - 0.33, 0.24));
    },
  },
  lamps: [
    ...[6.9, 7.9, 8.9].map((x, i) => ({
      id: 'kitchen-pendant-' + (i + 1),
      pos: [x, 2.05, -6.1],
      color: [1, 0.78, 0.52],
      power: 1.7,
      r: 0.1,
    })),
    { id: 'kitchen-pendant-table', pos: [BT[0], 1.9, BT[1]], color: [1, 0.78, 0.52], power: 2.2, r: 0.14 },
    { id: 'kitchen-hood-light', pos: [7.9, 1.74, -8.6], color: [1, 0.82, 0.6], power: 0.9, r: 0.05 },
    { id: 'kitchen-counter-light', pos: [9.4, 1.46, -0.36], color: [1, 0.82, 0.6], power: 0.8, r: 0.05 },
  ],
  views: [
    { id: 'kitchen', title: 'Кухня', at: [5.0, -1.45], look: [9.2, 1.12, -6.3], sees: 'kitchen-island' },
    { id: 'kitchen-stove', title: 'У плиты', at: [9.95, -4.75], look: [7.7, 1.25, -8.6], sees: 'kitchen-hood' },
    {
      id: 'kitchen-table',
      title: 'От сада к столовой',
      at: [5.7, -7.3],
      look: [9.7, 1.05, -2.0],
      sees: 'kitchen-coffee',
    },
  ],
  loci: [
    { id: 'kitchen-1', title: 'Полки с припасами', at: [4.3, 1.45, -3.3], view: 'kitchen-table' },
    { id: 'kitchen-2', title: 'Плита под вытяжкой', at: [7.9, 1.35, -8.3], view: 'kitchen' },
    { id: 'kitchen-3', title: 'Чаша с лимонами на острове', at: [7.92, 1.22, -6.15], view: 'kitchen' },
    { id: 'kitchen-4', title: 'Мойка между окнами', at: [11.55, 1.42, -4.5], view: 'kitchen' },
    { id: 'kitchen-5', title: 'Столик у окна', at: [BT[0], 1.3, BT[1]], view: 'kitchen' },
  ],
};
function bottle0(M, x, z, h, mat) {
  M.mat(mat).lathe(
    [[0, 0], [0.032, 0], [0.033, h * 0.62], [0.012, h * 0.78], [0.012, h * 0.94], [0, h * 0.94]],
    12, x, CH, z
  );
  M.mat('oak').cyl(0.009, 0.011, h * 0.07, 8, x, CH + h * 0.94, z);
}
/** Корпус высокого шкафа с цоколем и карнизом. */
function tall(M, it) {
  const w = it.w,
    d = it.d,
    h = it.h,
    z = d / 2 - 0.03;
  M.mat('iron').box(w - 0.02, 0.1, d - 0.12, 0, 0, -0.03, 'lrf');
  M.mat('cabinet').box(w, h - 0.2, d - 0.03, 0, 0.1, -0.015, 'lrkf');
  M.molding(
    [[0, 0], [0.015, 0], [0.045, 0.055], [0.045, 0.08], [0, 0.1]],
    [[-w / 2, -d / 2], [-w / 2, z], [w / 2, z], [w / 2, -d / 2]],
    h - 0.1, false, 0.5
  );
  M.box(w, 0.002, d - 0.03, 0, h - 0.002, -0.015, 't');
}

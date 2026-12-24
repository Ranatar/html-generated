// Сад: терраса → партер → круг с солнечными часами, от него на запад бассейн, на восток беседка; в конце оси обелиск в зелёной экседре.
// Всё собрано на двух осях: x = 0 (дом — обелиск) и z = −28,5 (бассейн — беседка). y предметов — от земли.
import { seeded } from '../build/mesher.js';
import { crown } from './living.js';
import { PITS } from '../core/house.js';
const PI = Math.PI,
  CZ = -28.5,
  GX = 12.5,
  OB = -35.4,
  G = -0.75;
const POOL = PITS.find(p => p.id === 'pool'),
  PW = POOL.x1 - POOL.x0,
  PD = POOL.z1 - POOL.z0,
  PX = (POOL.x0 + POOL.x1) / 2,
  DEEP = -1.45,
  WATER = -0.1;
const DECK = { x0: -19.3, x1: -5.4, z0: -34.3, z1: -24.9 };
// подводные светильники: [x, z, поворот от стенки внутрь]
const POOL_LIGHTS = [[POOL.x0, CZ, PI / 2], [PX - 2, POOL.z0, 0], [PX + 2, POOL.z0, 0]];
const COL_R = 2.45,
  polar = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];

// ── общие приёмы зелени и утвари: ими пользуются терраса, боковая дорожка и галерея
/** Живая изгородь вдоль ломаной: стриженый профиль w × h. */
export function hedgeRun(M, path, w, h, y = 0, closed = false, mat = 'boxwood') {
  const a = w / 2,
    k = Math.min(0.07, w * 0.22);
  M.mat(mat).molding(
    [[a, 0], [a + 0.01, h * 0.5], [a, h - k], [a - k, h], [k - a, h], [-a, h - k], [-a - 0.01, h * 0.5], [-a, 0]],
    path, y, closed, 0.5
  );
  if (!closed)
    for (const [p, q] of [
      [path[0], path[1]],
      [path[path.length - 1], path[path.length - 2]],
    ]) {
      const d = [p[0] - q[0], p[1] - q[1]],
        l = Math.hypot(...d),
        s = [(-d[1] / l) * a, (d[0] / l) * a];
      M.quad(
        [p[0] - s[0], y, p[1] - s[1]],
        [p[0] - s[0], y + h - k * 0.5, p[1] - s[1]],
        [p[0] + s[0], y + h - k * 0.5, p[1] + s[1]],
        [p[0] + s[0], y, p[1] + s[1]]
      );
    }
}
/** Построение с крупным шагом деления: мелким рейкам частые вершины не нужны. */
export function coarse(M, fn, step = 0.8) {
  const t = M.tess;
  M.tess = step;
  fn();
  M.tess = t;
}
/** Карточка c ± U·s ± V·s: листва — квадрат с вырезом, соцветие (материалы bloom…) — чашечка из пяти лепестков. */
export function card(M, c, U, V, s, N) {
  const b = M.batch(),
    at = (x, y, n = N) =>
      M.v(
        b,
        c.map((v, j) => v + (U[j] * x + V[j] * y) * s),
        n,
        (x + 1) / 2,
        (y + 1) / 2
      );
  if (!M.matId.startsWith('bloom')) {
    const i = at(-1, -1),
      j = at(1, -1),
      k = at(1, 1),
      l = at(-1, 1);
    b.idx.push(i, j, k, i, k, l);
    return;
  }
  const o = at(0, 0),
    rim = [0, 1, 2, 3, 4].map(i => {
      const x = Math.sin(i * 1.2566),
        y = Math.cos(i * 1.2566);
      return at(
        x * 0.6,
        y * 0.6,
        N.map((v, j) => v * 0.5 + (U[j] * x + V[j] * y) * 1.2)
      );
    });
  const up =
    N[0] * (U[1] * V[2] - U[2] * V[1]) + N[1] * (U[2] * V[0] - U[0] * V[2]) + N[2] * (U[0] * V[1] - U[1] * V[0]) > 0
      ? 1
      : 0; // лицо — в сторону N
  for (let i = 0; i < 5; i++) b.idx.push(o, rim[(i + up) % 5], rim[(i + 1 - up) % 5]);
}
/** Карточки по верхней полусфере куста: листва и цвет. */
export function shell(M, mat, c, r, n, size, seed, low = -0.15) {
  const rnd = seeded(seed);
  M.mat(mat);
  if (mat.startsWith('bloom')) n = Math.round(n * 1.25);
  for (let i = 0; i < n; i++) {
    const u = low + (1 - low) * rnd(),
      a = rnd() * 6.283,
      s = Math.sqrt(1 - u * u),
      k = 0.82 + 0.2 * rnd(),
      d = [s * Math.cos(a), u, s * Math.sin(a)],
      p = d.map((v, j) => c[j] + v * r[j] * k),
      h = (size * (0.7 + 0.6 * rnd())) / 2;
    const q = rnd() * 6.283,
      e = rnd() * 1.2 - 0.6,
      U = [Math.cos(q), 0, Math.sin(q)],
      V = [-Math.sin(q) * Math.sin(e), Math.cos(e), Math.cos(q) * Math.sin(e)],
      N = [d[0] / r[0], d[1] / r[1] + 0.4, d[2] / r[2]];
    card(M, p, U, V, h, N);
  }
}
export function shrub(M, x, z, r, h, leaf, bloom, seed, nl = 70, nb = 34, y = 0) {
  shell(M, leaf, [x, y + h * 0.42, z], [r, h * 0.5, r], nl, 0.26, seed, -0.7);
  if (bloom) shell(M, bloom, [x, y + h * 0.44, z], [r * 1.04, h * 0.53, r * 1.04], nb, 0.15, seed + 1, -0.2);
}
/** Полоса цветов: низкая листва и соцветия над ней. at(rnd) → [x, z]. */
export function flowers(M, at, n, h, blooms, seed, size = 0.17, leaf = 'leafRose') {
  const rnd = seeded(seed);
  for (let i = 0; i < n; i++) {
    const [x, z] = at(rnd),
      q = rnd() * 6.283,
      k = h * (0.75 + 0.5 * rnd()),
      c = Math.cos(q),
      t = Math.sin(q);
    M.mat(leaf);
    card(M, [x, k * 0.42, z], [c, 0, t], [0, 1, 0], k * 0.42, [0.35 * t, 1, 0.35 * c]);
    M.mat(blooms[Math.floor(rnd() * blooms.length)]);
    for (let j = 0; j < 2; j++) {
      const w = rnd() * 6.283,
        e = rnd() * 0.9 - 0.45;
      card(
        M,
        [x + (rnd() - 0.5) * 0.14, k * (0.85 + 0.2 * rnd()), z + (rnd() - 0.5) * 0.14],
        [Math.cos(w), e, Math.sin(w)],
        [-Math.sin(w) * 0.8, 0.6, Math.cos(w) * 0.8],
        size * (0.3 + 0.2 * rnd()),
        [0, 1, 0]
      );
    }
  }
}
/** Терракотовый горшок с валиком и ободом; возвращает высоту земли. */
export function pot(M, r, h, mat = 'terracottaPot') {
  M.mat(mat).lathe(
    [
      [0, 0], [r * 0.66, 0], [r * 0.7, 0.03], [r * 0.7, 0.05], [r * 0.64, 0.06], [r * 0.86, h * 0.68],
      [r * 0.93, h * 0.7], [r * 0.93, h * 0.75], [r * 0.88, h * 0.77], [r * 0.9, h - 0.06], [r, h - 0.05], [r, h],
      [r * 0.86, h], [r * 0.84, h - 0.05],
    ],
    16
  );
  M.mat('soil').lathe([[r * 0.85, h - 0.05], [0, h - 0.035]], 14);
  return h - 0.05;
}
/** Цитрус в кадке: штамб, плотная крона, плоды. */
export function citrus(M, seed, H = 1.95, r = 0.3, fruit = 'orange') {
  const y = pot(M, r, 0.5),
    c = H - 0.46,
    R = 0.43;
  M.mat('bark').tube(
    [
      [0, y - 0.02, 0],
      [0.02, (y + c) / 2, 0.01],
      [0, c - 0.1, 0],
    ],
    [0.028, 0.024, 0.018],
    7
  );
  crown(M, 'leafCitrus', [0, c, 0], [R * 0.86, R * 0.86, R * 0.86], 130, 0.2, seed);
  const q = seeded(seed + 5);
  M.mat(fruit);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + q(),
      v = -0.5 + 1.2 * q(),
      s = Math.sqrt(1 - v * v) * R * 0.98;
    M.ball(0.036, 6, Math.cos(a) * s, c + v * R * 0.95, Math.sin(a) * s);
  }
}
/** Фонарь-столбик: h — до низа фонаря. */
export function lampPost(M, h = 1.95) {
  M.mat('limestone').box(0.3, 0.12, 0.3);
  M.mat('iron').lathe(
    [
      [0.09, 0.12], [0.08, 0.2], [0.045, 0.26], [0.055, 0.42], [0.034, 0.5], [0.026, h - 0.22], [0.05, h - 0.16],
      [0.03, h - 0.1], [0.075, h], [0, h],
    ],
    12
  );
  M.at(0, h, 0, 0, () => lantern(M));
}
/** Шестигранный фонарь: низ в начале координат, высота 0,42. */
export function lantern(M, k = 1) {
  const v = (r, i, y) => {
    const a = (i * PI) / 3;
    return [Math.sin(a) * r * k, y * k, Math.cos(a) * r * k];
  };
  M.mat('iron');
  for (let i = 0; i < 6; i++) {
    M.tube([v(0.078, i, 0.01), v(0.095, i, 0.14), v(0.112, i, 0.27)], 0.006 * k, 4);
    M.quad(v(0.13, i, 0.27), v(0.13, i + 1, 0.27), v(0.03, i + 1, 0.36), v(0.03, i, 0.36));
    M.quad(v(0.13, i + 1, 0.27), v(0.13, i, 0.27), v(0, i, 0.27), v(0, i + 1, 0.2701));
  }
  M.cyl(0.085 * k, 0.085 * k, 0.015 * k, 6, 0, 0, 0);
  M.ball(0.022 * k, 8, 0, 0.385 * k, 0);
  M.mat('bulb').lathe(
    [[0, 0.03], [0.026, 0.07], [0.03, 0.13], [0.012, 0.2], [0, 0.22]].map(p => p.map(q => q * k)),
    10
  );
}
/** Каменная скамья без спинки. */
export function stoneBench(M, w = 1.5) {
  M.mat('limestone').rbox(w, 0.08, 0.44, 0.02, 0, 0.38, 0);
  for (const s of [-1, 1]) {
    M.at(s * (w / 2 - 0.24), 0, 0, 0, () => {
      M.box(0.16, 0.07, 0.4);
      M.box(0.12, 0.24, 0.3, 0, 0.07, 0, 'lrkf');
      M.box(0.15, 0.07, 0.38, 0, 0.31, 0);
    });
  }
}
/** Ваза на тумбе с цветами. */
export function urnPlanter(M, seed, blooms = ['bloomRose', 'bloomWhite'], k = 1) {
  M.mat('limestone').lathe(
    [
      [0, 0], [0.17, 0], [0.17, 0.05], [0.08, 0.1], [0.075, 0.16], [0.13, 0.19], [0.23, 0.26], [0.27, 0.36],
      [0.255, 0.44], [0.32, 0.47], [0.33, 0.5], [0.28, 0.5], [0.25, 0.45], [0, 0.45],
    ].map(p => p.map(q => q * k)),
    16
  );
  shell(M, 'leafRose', [0, 0.52 * k, 0], [0.27 * k, 0.2 * k, 0.27 * k], 46, 0.17 * k, seed, -0.35);
  blooms.forEach((b, i) =>
    shell(M, b, [0, 0.55 * k, 0], [0.3 * k, 0.24 * k, 0.3 * k], 22, 0.12 * k, seed + 1 + i, -0.25)
  );
}

// ── тела: колонны и скамьи беседки, экседра
const columns = Array.from({ length: 8 }, (_, i) => {
  const [x, z] = polar(COL_R, ((i + 0.5) * PI) / 4);
  return { id: 'gazebo-col-' + i, x: GX + x, z: CZ + z, w: 0.4, d: 0.4, h: 3.2, round: true };
});
const seats = [0, 1, 2].map(i => {
  const a = ((90 + 45 * i) * PI) / 180,
    [x, z] = polar(1.88, a);
  return { id: 'gazebo-seat-' + i, x: GX + x, z: CZ + z, ry: a, w: 1.36, d: 0.46, h: 0.56 };
});
const exedra = Array.from({ length: 9 }, (_, i) => {
  const a = PI + (i - 4) * 0.4,
    [x, z] = polar(3.75, a);
  return { id: 'exedra-' + i, x, z: OB + z, ry: a, w: 1.32, d: 0.6, h: 2.2 };
});
const PARTERRE = { w: 6.6, d: 5.4, x: 5.35, z: -21.6 };

export default {
  zone: 'garden',
  text: 'Ось от террасы идёт через партер к солнечным часам и обелиску. На запад от часов — бассейн, на восток — беседка под медным куполом.',
  items: [
    // партер
    ...[-1, 1].map(s => ({
      id: 'parterre-' + (s < 0 ? 'w' : 'e'),
      title: 'Партер',
      type: 'parterre',
      x: s * PARTERRE.x,
      z: PARTERRE.z,
      w: PARTERRE.w,
      d: PARTERRE.d,
      h: 0.5,
      side: s,
    })),
    ...[-1, 1].map(s => ({
      id: 'garden-urn-' + (s < 0 ? 'w' : 'e'),
      title: 'Ваза на тумбе',
      type: 'pedestal',
      x: s * 1.72,
      z: -18.25,
      w: 0.62,
      d: 0.62,
      h: 1.65,
      seed: 300 + s * 9,
    })),
    // круг
    { id: 'sundial', title: 'Солнечные часы', type: 'sundial', x: 0, z: CZ, w: 2.1, d: 2.1, h: 1.2, round: true },
    ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b], i) => ({
      id: 'garden-citrus-' + i,
      title: 'Апельсин в кадке',
      type: 'citrus',
      x: a * 2.35,
      z: CZ + b * 2.35,
      w: 0.62,
      d: 0.62,
      h: 1.95,
      round: true,
      seed: 320 + i,
    })),
    // бассейн
    { id: 'pool', title: 'Бассейн', type: 'pool', x: PX, z: CZ, w: PW, d: PD, h: 0.08, solid: false },
    {
      id: 'pool-deck',
      type: 'deck',
      x: (DECK.x0 + DECK.x1) / 2,
      z: (DECK.z0 + DECK.z1) / 2,
      w: DECK.x1 - DECK.x0,
      d: DECK.z1 - DECK.z0,
      h: 0.04,
      solid: false,
    },
    ...[-1, 1].map(s => ({
      id: 'lounger-' + (s < 0 ? 'w' : 'e'),
      title: 'Шезлонг',
      type: 'lounger',
      x: PX + s * 1.35,
      z: -32.75,
      w: 0.74,
      d: 2.0,
      h: 0.95,
      y: 0.04,
    })),
    { id: 'parasol', title: 'Зонт', type: 'parasol', x: PX, z: -33.35, y: 0.04, w: 0.5, d: 0.5, h: 2.75, round: true },
    {
      id: 'pool-table',
      title: 'Столик у бассейна',
      type: 'pooltable',
      x: PX,
      z: -32.45,
      y: 0.04,
      w: 0.5,
      d: 0.5,
      h: 0.7,
      round: true,
    },
    { id: 'pool-ring', title: 'Каменное кольцо', type: 'ring', x: -20.4, z: CZ, ry: PI / 2, w: 1.5, d: 0.6, h: 2.35 },
    { id: 'pool-hedge-w', type: 'screen', x: -21.7, z: CZ, ry: PI / 2, w: 9.4, d: 0.7, h: 1.9 },
    { id: 'pool-hedge-n', type: 'screen', x: PX - 0.6, z: -35.2, w: 12.2, d: 0.6, h: 1.15 },
    // беседка
    { id: 'gazebo', title: 'Беседка', type: 'gazebo', x: GX, z: CZ, w: 6.4, d: 6.4, h: 6.0, solid: false },
    ...columns,
    ...seats,
    { id: 'gazebo-beds', type: 'gazebobeds', x: GX, z: CZ, w: 9, d: 9, h: 1, solid: false },
    // конец оси
    { id: 'obelisk', title: 'Обелиск', type: 'obelisk', x: 0, z: OB, w: 1.15, d: 1.15, h: 4.9 },
    { id: 'exedra', type: 'exedra', x: 0, z: OB, w: 8, d: 8, h: 2.2, solid: false },
    ...exedra,
    ...[-1, 1].map(s => ({
      id: 'garden-bench-' + (s < 0 ? 'w' : 'e'),
      title: 'Скамья у обелиска',
      type: 'bench',
      x: s * 2.35,
      z: OB - 1.35,
      ry: -s * 1.05,
      w: 1.5,
      d: 0.46,
      h: 0.47,
    })),
    // фонари и цветники у дома
    ...[
      [-1.85, -25.2], [1.85, -25.2], [-6.0, -31.9], [9.3, -30.2], [-14.1, -18.3], [14.1, -18.3],
    ].map(([x, z], i) => ({ id: 'garden-lamp-' + i, title: 'Фонарь', type: 'post', x, z, w: 0.3, d: 0.3, h: 2.4 })),
    ...[-1, 1].map(s => ({
      id: 'house-bed-' + (s < 0 ? 'w' : 'e'),
      title: 'Гортензии',
      type: 'housebed',
      x: s * 10.75,
      z: -10.25,
      w: 3.2,
      d: 1.2,
      h: 1.1,
      seed: 360 + s * 10,
    })),
    ...[-1, 1].map(s => ({
      id: 'rose-bed-' + (s < 0 ? 'w' : 'e'),
      title: 'Розы у террасы',
      type: 'rosebed',
      x: s * 5.7,
      z: -13.4,
      w: 6.2,
      d: 0.95,
      h: 0.9,
      seed: 380 + s * 10,
    })),
  ],
  build: {
    // Квадрат в самшитовой раме: четыре треугольника цветов вокруг стриженого конуса.
    parterre(M, it) {
      const a = it.w / 2,
        b = it.d / 2,
        i0 = a - 0.18,
        k0 = b - 0.18,
        R = 1.02,
        s = it.side;
      M.tess = 0.6;
      M.mat('gravelPale').box(it.w, 0.03, it.d, 0, 0, 0, 't');
      M.tess = 0.28;
      hedgeRun(M, [[-i0, -k0], [i0, -k0], [i0, k0], [-i0, k0]], 0.34, 0.4, 0, true);
      hedgeRun(
        M,
        Array.from({ length: 20 }, (_, i) => polar(R, (i / 20) * 2 * PI)),
        0.3,
        0.36,
        0,
        true
      );
      for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const l = Math.hypot(i0, k0),
          r = (R + 0.12) / l;
        hedgeRun(
          M,
          [
            [x * i0 * r, z * k0 * r],
            [x * (i0 - 0.12), z * (k0 - 0.1)],
          ],
          0.28,
          0.34
        );
        M.mat('boxwood').ball(0.34, 16, x * i0, 0.52, z * k0);
      }
      M.mat('boxwood').lathe([[0.62, 0.06], [0.66, 0.16], [0.5, 0.75], [0.2, 1.62], [0.1, 1.74]], 18);
      M.ball(0.23, 14, 0, 1.92, 0);
      for (const [q, blooms] of [
        [0, ['bloomRose', 'bloomRose', 'bloomWhite']],
        [1, ['bloomWhite', 'bloomLilac']],
        [2, ['bloomRose', 'bloomWhite', 'bloomWhite']],
        [3, ['bloomLilac', 'bloomWhite']],
      ])
        flowers(
          M,
          r => {
            for (;;) {
              const x = (r() * 2 - 1) * (i0 - 0.34),
                z = (r() * 2 - 1) * (k0 - 0.34),
                u = x / i0,
                v = z / k0,
                side = Math.abs(u) > Math.abs(v) ? (u > 0 ? 0 : 2) : v > 0 ? 1 : 3;
              if (side === q && Math.hypot(x, z) > R + 0.32 && Math.abs(Math.abs(u) - Math.abs(v)) > 0.13)
                return [x, z];
            }
          },
          95,
          0.42,
          blooms,
          400 + q * 7 + s * 40
        );
    },
    pedestal(M, it) {
      M.mat('limestone').box(0.6, 0.12, 0.6);
      M.box(0.52, 0.05, 0.52, 0, 0.12, 0, 'lrtkf');
      M.box(0.44, 0.66, 0.44, 0, 0.17, 0, 'lrkf');
      M.box(0.5, 0.05, 0.5, 0, 0.83, 0);
      M.box(0.58, 0.07, 0.58, 0, 0.88, 0);
      M.at(0, 0.95, 0, 0, () => urnPlanter(M, it.seed, ['bloomCoral', 'bloomWhite']));
    },
    sundial(M) {
      M.mat('limestone').lathe([[1.05, 0], [1.05, 0.14], [0.99, 0.16], [0.86, 0.16], [0.86, 0.08]], 40);
      M.mat('soil').lathe([[0.86, 0.09], [0.3, 0.09]], 24);
      flowers(M, r => polar(0.4 + 0.42 * r(), r() * 6.283), 120, 0.34, ['bloomLilac'], 440, 0.13, 'leafOlive');
      M.mat('limestone').lathe(
        [
          [0.3, 0.08], [0.3, 0.2], [0.24, 0.23], [0.15, 0.3], [0.12, 0.42], [0.17, 0.62], [0.16, 0.7], [0.1, 0.82],
          [0.11, 0.88], [0.2, 0.92], [0.24, 0.96], [0.24, 1.02], [0, 1.02],
        ],
        24
      );
      M.at(0, 1.02, 0, 0, () => {
        M.mat('bronze').lathe([[0.2, 0], [0.2, 0.012], [0.17, 0.016], [0, 0.016]], 30);
        for (let i = 0; i < 12; i++)
          M.at(0, 0.016, 0, (i * PI) / 6, () => M.box(0.006, 0.004, 0.035, 0, 0, 0.15, 'lrtkf'));
        for (const s of [-1, 1]) {
          const p = [[s * 0.004, 0.016, 0.12], [s * 0.004, 0.016, -0.12], [s * 0.004, 0.17, -0.12]];
          s < 0 ? M.tri(p[1], p[0], p[2]) : M.tri(...p);
        }
        M.tube([[0, 0.016, 0.12], [0, 0.093, 0], [0, 0.17, -0.12]], 0.006, 5);
      });
    },
    citrus(M, it) {
      citrus(M, it.seed);
    },
    // Чаша: дно и стенки смальтой, римские ступени с востока, бортик, вода на 16 см ниже бортика.
    pool(M) {
      const a = PW / 2,
        b = PD / 2,
        t = 0.55,
        X = M.cuts(-a, a, [], t),
        Z = M.cuts(-b, b, [], t),
        low = -0.32;
      M.tess = t;
      const wall = (p, q) => {
        M.mat('poolTile').quad([p[0], DEEP, p[1]], [q[0], DEEP, q[1]], [q[0], low, q[1]], [p[0], low, p[1]]);
        M.mat('poolBand').quad([p[0], low, p[1]], [q[0], low, q[1]], [q[0], 0.02, q[1]], [p[0], 0.02, p[1]]);
      };
      wall([-a, -b], [a, -b]);
      wall([a, -b], [a, b]);
      wall([a, b], [-a, b]);
      wall([-a, b], [-a, -b]);
      M.mat('poolTile').grid([0, DEEP, 0], [1, 0, 0], [0, 0, -1], X, Z);
      M.mat('poolBand');
      const e = 0.6,
        f = 0.12;
      for (const s of [-1, 1]) {
        M.box(2 * (a - e), 0.004, f, 0, DEEP, s * (b - e), 't');
        M.box(f, 0.004, 2 * (b - e) - f, s * (a - e), DEEP, 0, 't');
      }
      for (let i = 0; i < 4; i++) {
        const w = 0.32 * (4 - i),
          y = -0.36 - 0.27 * (3 - i),
          d = 2.6 + 0.5 * (3 - i);
        M.mat('poolTile').box(w, y - DEEP, d, a - w / 2, DEEP, 0, 'lkft');
        M.mat('poolBand').box(0.05, 0.004, d, a - w + 0.03, y, 0, 't');
      }
      M.mat('limestone');
      const c = 0.36,
        o = 0.05,
        h = 0.06,
        y = 0.02;
      for (const s of [-1, 1]) {
        M.box(PW + 2 * (c - o), h, c, 0, y, s * (b + c / 2 - o));
        M.box(c, h, PD - 2 * o, s * (a + c / 2 - o), y, 0, 'lrbt');
      }
      M.mat('bronze');
      for (const s of [-1, 1])
        M.tube(
          [
            [a + 0.22, 0.06, s * 0.95], [a + 0.2, 0.5, s * 0.95], [a + 0.12, 0.62, s * 0.95],
            [a - 0.04, 0.66, s * 0.95], [a - 0.24, 0.58, s * 0.95], [a - 1.0, 0.1, s * 0.95],
            [a - 1.12, -0.12, s * 0.95], [a - 1.12, -1.2, s * 0.95],
          ],
          0.016,
          8
        );
      for (const [x, z, q] of POOL_LIGHTS)
        M.at(x - PX, -0.62, z - CZ, q, () =>
          M.tilt(0, PI / 2, () => {
            M.mat('bronze').lathe([[0.13, 0], [0.13, 0.02], [0.095, 0.03]], 18);
            M.mat('bulb').lathe([[0.095, 0.022], [0.05, 0.034], [0, 0.036]], 16);
          })
        );
      M.mat('poolWater').grid([0, WATER, 0], [1, 0, 0], [0, 0, -1], X, Z);
      M.tess = 0.28;
    },
    deck(M, it) {
      const x0 = it.x - it.w / 2,
        z1 = it.z + it.d / 2,
        y = 0.035;
      const us = M.cuts(0, it.w, [POOL.x0 - x0, POOL.x1 - x0], 0.7),
        vs = M.cuts(0, it.d, [z1 - POOL.z1, z1 - POOL.z0], 0.7);
      M.mat('travertine').grid([-it.w / 2, y, it.d / 2], [1, 0, 0], [0, 0, -1], us, vs, (u, v) => {
        const x = x0 + u,
          z = z1 - v;
        return x > POOL.x0 && x < POOL.x1 && z > POOL.z0 && z < POOL.z1;
      });
      M.mat('limestone').molding(
        [[0, 0], [0, 0.05], [-0.14, 0.05], [-0.14, 0.03]],
        [[it.w / 2, it.d / 2], [it.w / 2, -it.d / 2], [-it.w / 2, -it.d / 2], [-it.w / 2, it.d / 2]].reverse(),
        0,
        true,
        0.8
      );
    },
    lounger(M) {
      M.mat('teak');
      for (const s of [-1, 1]) {
        M.box(0.06, 0.07, 1.96, s * 0.33, 0.24, 0);
        for (const z of [-0.8, 0.8]) M.box(0.055, 0.24, 0.055, s * 0.33, 0, z);
      }
      for (let i = 0; i < 9; i++) M.box(0.6, 0.025, 0.085, 0, 0.275, 0.92 - i * 0.145, 'lrtkf');
      M.mat('canvas').rbox(0.62, 0.09, 1.3, 0.035, 0, 0.3, 0.32, 0.01, 2);
      M.at(0, 0.32, -0.3, 0, () =>
        M.tilt(0, -0.98, () => {
          M.mat('teak').box(0.62, 0.74, 0.03, 0, 0, -0.06);
          M.mat('canvas').rbox(0.62, 0.76, 0.09, 0.035, 0, 0, 0, 0, 2);
          M.mat('canvasStripe').rbox(0.46, 0.2, 0.1, 0.045, 0, 0.5, 0.07, 0, 2);
        })
      );
      M.mat('teak').tube([[0, 0.26, -0.72], [0, 0.45, -0.74], [0, 0.62, -0.76]], 0.02, 6);
      M.mat('canvasStripe').rbox(0.63, 0.03, 0.42, 0.012, 0, 0.385, 0.7);
    },
    parasol(M) {
      M.mat('limestone').lathe([[0.25, 0], [0.25, 0.06], [0.1, 0.1], [0.05, 0.16], [0, 0.16]], 20);
      M.mat('teak').cyl(0.024, 0.02, 2.6, 10, 0, 0.1, 0);
      M.ball(0.035, 10, 0, 2.72, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4;
        M.mat(i & 1 ? 'parasolB' : 'parasol').lathe(
          [[1.5, 2.0], [1.52, 2.14], [0.8, 2.44], [0.05, 2.68]],
          3, 0, 0, 0, a, a + PI / 4
        );
        M.mat('teak');
        const [x, z] = polar(1, a);
        M.tube([[x * 0.03, 2.62, z * 0.03], [x * 0.8, 2.41, z * 0.8], [x * 1.48, 2.12, z * 1.48]], 0.008, 4);
      }
    },
    pooltable(M) {
      M.mat('teak').cyl(0.25, 0.25, 0.03, 22, 0, 0.42, 0);
      for (let i = 0; i < 3; i++) {
        const [x, z] = polar(1, i * 2.094);
        M.tube([[x * 0.2, 0, z * 0.2], [x * 0.09, 0.22, z * 0.09], [x * 0.17, 0.42, z * 0.17]], 0.013, 6);
      }
      M.mat('crystal').lathe([[0, 0], [0.045, 0], [0.05, 0.12], [0.03, 0.17], [0.034, 0.21]], 14, -0.07, 0.45, 0.03);
      for (const [x, z] of [[0.08, 0.1], [0.12, -0.05]])
        M.lathe([[0, 0], [0.026, 0], [0.032, 0.1]], 10, x, 0.45, z);
      M.mat('canvasCoral').box(0.17, 0.025, 0.12, -0.02, 0.45, -0.14);
    },
    // Кольцо из тёсаного камня: сквозь него с дорожки виден кусок изгороди.
    ring(M) {
      M.mat('limestone').box(1.0, 0.5, 0.56);
      M.box(1.12, 0.08, 0.62, 0, 0.5, 0);
      M.box(0.5, 0.1, 0.34, 0, 0.58, 0);
      M.mat('marble').tube(
        Array.from({ length: 36 }, (_, i) => {
          const a = (i / 36) * 2 * PI;
          return [Math.sin(a) * 0.62, 1.48 + Math.cos(a) * 0.62 + 0.0, 0.05 * Math.sin(2 * a)];
        }),
        Array.from({ length: 36 }, (_, i) => 0.15 + 0.045 * Math.cos((i / 36) * 2 * PI + PI)),
        14,
        true
      );
    },
    screen(M, it) {
      hedgeRun(
        M,
        [[-it.w / 2 + 0.05, 0], [it.w / 2 - 0.05, 0]],
        it.d - 0.06,
        it.h,
        0,
        false,
        'hedge'
      );
    },
    // Ротонда: восемь тосканских колонн, антаблемент и медный купол, сходящийся к шишке.
    gazebo(M) {
      const H = 2.75,
        y0 = 0.1,
        yt = y0 + H;
      M.mat('limestone').lathe([[3.2, 0], [3.2, 0.05], [2.95, 0.05], [2.95, y0], [2.2, y0]], 48);
      M.mat('marbleBand').lathe([[2.2, y0], [2.06, y0]], 48);
      M.mat('travertine').lathe([[2.06, y0], [1.4, y0], [0.72, y0]], 40);
      M.mat('marbleBand').lathe([[0.72, y0], [0.62, y0]], 36);
      M.mat('marble').lathe([[0.62, y0], [0, y0]], 32);
      M.mat('limestone');
      for (const c of columns)
        M.at(c.x - GX, y0, c.z - CZ, Math.atan2(c.x - GX, c.z - CZ), () => {
          M.box(0.46, 0.08, 0.46);
          M.lathe(
            [
              [0.215, 0.08], [0.225, 0.12], [0.2, 0.16], [0.175, 0.19], [0.17, 0.95], [0.145, H - 0.26],
              [0.16, H - 0.24], [0.145, H - 0.2], [0.145, H - 0.15], [0.2, H - 0.08],
            ],
            18
          );
          M.box(0.44, 0.08, 0.44, 0, H - 0.08, 0);
        });
      M.lathe(
        [
          [2.2, yt + 0.62], [2.2, yt], [2.7, yt], [2.7, yt + 0.16], [2.73, yt + 0.18], [2.73, yt + 0.38],
          [2.8, yt + 0.42], [2.96, yt + 0.48], [2.96, yt + 0.55], [3.02, yt + 0.62], [2.72, yt + 0.66],
          [2.72, yt + 0.76], [2.6, yt + 0.76],
        ],
        56
      );
      const yd = yt + 0.74,
        D = t => [2.62 * Math.cos((t * PI) / 2) ** 0.92, yd + 1.85 * Math.sin((t * PI) / 2)];
      M.mat('patina').lathe([...Array.from({ length: 12 }, (_, i) => D(i / 12)), [0.2, yd + 1.85]], 48);
      for (let i = 0; i < 16; i++) {
        const [x, z] = polar(1, (i * PI) / 8);
        M.tube(
          [0, 0.2, 0.4, 0.6, 0.8, 0.94].map(t => {
            const [r, y] = D(t);
            return [x * (r + 0.01), y + 0.01, z * (r + 0.01)];
          }),
          0.026,
          5
        );
      }
      M.mat('limestone').lathe(
        [
          [0.27, yd + 1.79], [0.29, yd + 1.87], [0.14, yd + 1.91], [0.1, yd + 1.99], [0.17, yd + 2.09],
          [0.16, yd + 2.21], [0.05, yd + 2.35], [0, yd + 2.37],
        ],
        18
      );
      M.mat('domeSky').lathe(
        [
          ...Array.from({ length: 9 }, (_, i) => [
            2.2 * Math.sin(((i / 8) * PI) / 2),
            yt + 0.5 + 1.25 * Math.cos(((i / 8) * PI) / 2),
          ]),
        ],
        40
      );
      M.mat('gold').lathe(
        [[0.3, yt + 1.71], [0.24, yt + 1.68], [0, yt + 1.66]].reverse(),
        20
      );
      M.mat('iron').tube([[0, yt + 1.7, 0], [0, yt + 0.9, 0], [0, yt + 0.02, 0]], 0.008, 5);
      M.at(0, yt - 0.42, 0, 0, () => lantern(M, 1.1));
      // скамья-дуга
      const a0 = (68 * PI) / 180,
        a1 = (202 * PI) / 180;
      M.mat('limestone').lathe(
        [
          [1.68, 0.46], [2.08, 0.46], [2.1, 0.48], [2.1, 0.52], [2.08, 0.54], [1.66, 0.54], [1.64, 0.52], [1.64, 0.48],
          [1.68, 0.46],
        ],
        28,
        0,
        0,
        0,
        a0,
        a1
      );
      for (let i = 0; i < 7; i++) {
        const a = a0 + 0.06 + ((a1 - a0 - 0.12) * i) / 6,
          [x, z] = polar(1.87, a);
        M.at(x, y0, z, a, () => M.box(0.14, 0.38, 0.34, 0, 0, 0, 'lrkf'));
      }
      for (const a of [a0, a1]) {
        const [x, z] = polar(1.87, a);
        M.at(x, 0.462, z, a, () => M.box(0.03, 0.08, 0.44));
      }
      M.at(...[polar(1.86, 1.9)].map(([x, z]) => [x, 0.54, z])[0], 1.9 + PI, () => cushions(M));
      M.at(...[polar(1.86, 2.9)].map(([x, z]) => [x, 0.54, z])[0], 2.9 + PI, () => cushions(M, 'canvasCoral'));
    },
    gazebobeds(M) {
      // кольцо лаванды и кустов вокруг стилобата, разрывы у входов с запада и со стороны дома
      let k = 0;
      for (const [a, b] of [[24, 243], [297, 336]]) {
        const A = (a * PI) / 180,
          B = (b * PI) / 180,
          n = Math.round(((B - A) * 3.95) / 0.95),
          p = Array.from({ length: Math.round((B - A) * 8) + 1 }, (_, i, q) =>
            polar(4.45, A + ((B - A) * i) / Math.round((B - A) * 8))
          );
        void n;
        hedgeRun(M, p, 0.26, 0.32);
        M.mat('soil').lathe(
          [[4.36, 0.03], [3.3, 0.03]],
          Math.round((B - A) * 10),
          0,
          0,
          0,
          A,
          B
        );
        for (let i = 0; i < n; i++) {
          const t = A + ((B - A) * (i + 0.5)) / n,
            [x, z] = polar(3.88, t);
          shrub(
            M,
            x,
            z,
            0.46,
            i % 3 ? 0.72 : 0.95,
            'leafRose',
            ['bloomWhite', 'bloomRose', 'bloomWhite', 'bloomLilac'][k++ % 4],
            500 + k * 3,
            34,
            22
          );
        }
      }
      for (const i of [0, 5]) {
        const [x, z] = polar(COL_R, ((i + 0.5) * PI) / 4),
          r = seeded(560 + i);
        for (let j = 0; j < 7; j++)
          shell(
            M,
            'leafRose',
            [x + Math.cos(j * 1.9) * 0.16, 0.5 + j * 0.42, z + Math.sin(j * 1.9) * 0.16],
            [0.22, 0.28, 0.22],
            16,
            0.2,
            570 + i * 10 + j,
            -0.9
          );
        for (let j = 0; j < 7; j++)
          shell(
            M,
            'bloomRose',
            [x + Math.cos(j * 1.9) * 0.17, 0.55 + j * 0.42 + r() * 0.1, z + Math.sin(j * 1.9) * 0.17],
            [0.25, 0.28, 0.25],
            9,
            0.13,
            640 + i * 10 + j,
            -0.9
          );
      }
    },
    obelisk(M) {
      M.mat('limestone').box(1.15, 0.16, 1.15);
      M.box(1.0, 0.08, 1.0, 0, 0.16, 0, 'lrtkf');
      M.box(0.82, 0.82, 0.82, 0, 0.24, 0, 'lrkf');
      M.box(0.92, 0.06, 0.92, 0, 1.06, 0);
      M.box(1.02, 0.07, 1.02, 0, 1.12, 0);
      M.mat('bronze');
      for (const x of [-1, 1]) for (const z of [-1, 1]) M.ball(0.07, 12, x * 0.24, 1.25, z * 0.24, 0.85);
      M.mat('limestone');
      const v = (r, y, i) => {
        const a = (i * PI) / 2 + PI / 4;
        return [Math.sin(a) * r * 1.4142, y, Math.cos(a) * r * 1.4142];
      };
      M.box(0.66, 0.06, 0.66, 0, 1.31, 0);
      for (let i = 0; i < 4; i++) {
        M.quad(v(0.29, 1.37, i - 1), v(0.29, 1.37, i), v(0.19, 4.5, i), v(0.19, 4.5, i - 1));
        M.quad(v(0.19, 4.5, i - 1), v(0.19, 4.5, i), v(0.002, 4.86, i), v(0.002, 4.86, i - 1));
      }
      M.mat('bronze').at(0, 0.62, 0.41, 0, () =>
        M.tilt(0, PI / 2, () =>
          M.lathe([[0.24, 0], [0.24, 0.02], [0.19, 0.03], [0.17, 0.015], [0.05, 0.015], [0, 0.04]], 28)
        )
      );
    },
    exedra(M) {
      hedgeRun(
        M,
        Array.from({ length: 29 }, (_, i) => polar(3.75, PI + (i / 14 - 1) * 1.78)),
        0.62,
        2.2,
        0,
        false,
        'hedge'
      );
      for (const s of [-1, 1]) {
        const [x, z] = polar(3.75, PI + s * 1.86);
        M.mat('boxwood').ball(0.5, 18, x, 2.45, z * 1);
        M.mat('hedge').box(0.8, 2.1, 0.8, x, 0, z, 'lrtkf');
      }
    },
    bench(M) {
      stoneBench(M);
    },
    post(M) {
      lampPost(M);
    },
    housebed(M, it) {
      const r = seeded(it.seed);
      M.mat('soil').box(it.w, 0.05, it.d, 0, 0, 0, 'lrtkf');
      for (let i = 0; i < 4; i++)
        shrub(
          M,
          -1.2 + i * 0.8,
          0.12 * (r() - 0.5),
          0.5,
          0.9 + 0.15 * r(),
          'leafRose',
          i % 2 ? 'bloomWhite' : 'bloomBlue',
          it.seed + i * 3,
          60,
          34
        );
      hedgeRun(M, [[-it.w / 2 + 0.1, -it.d / 2 + 0.1], [it.w / 2 - 0.1, -it.d / 2 + 0.1]], 0.2, 0.26);
    },
    rosebed(M, it) {
      M.mat('soil').box(it.w, 0.05, it.d, 0, 0, 0, 'lrtkf');
      hedgeRun(M, [[-it.w / 2 + 0.1, -it.d / 2 + 0.12], [it.w / 2 - 0.1, -it.d / 2 + 0.12]], 0.22, 0.28);
      for (let i = 0; i < 8; i++)
        shrub(
          M,
          -2.7 + i * 0.77,
          0.12,
          0.4,
          i % 2 ? 0.62 : 0.8,
          'leafRose',
          ['bloomWhite', 'bloomRose'][i % 2],
          it.seed + i * 3,
          38,
          26
        );
    },
  },
  lamps: [
    ...[[-1.85, -25.2], [1.85, -25.2], [-6.0, -31.9], [9.3, -30.2], [-14.1, -18.3], [14.1, -18.3]].map(([x, z], i) => ({
      id: 'garden-lamp-' + i,
      pos: [x, G + 2.08, z],
      color: [1, 0.74, 0.44],
      power: 1.1,
      r: 0.05,
    })),
    ...POOL_LIGHTS.map(([x, z, q], i) => ({
      id: 'pool-light-' + i,
      pos: [x + Math.sin(q) * 0.2, G - 0.62, z + Math.cos(q) * 0.2],
      color: [1, 0.86, 0.66],
      power: 1.0,
      r: 0.07,
    })),
    { id: 'gazebo-lantern', pos: [GX, G + 2.6, CZ], color: [1, 0.76, 0.48], power: 1.2, r: 0.06 },
  ],
  views: [
    { id: 'garden', title: 'Сад', at: [0, -34.1], look: [0, 1.5, -12], sees: 'sundial' },
    { id: 'garden-pool', title: 'У бассейна', at: [-6.4, -24.75], look: [-13.3, -0.75, -30.4], sees: 'pool' },
    { id: 'garden-gazebo', title: 'Перед беседкой', at: [5.0, -26.2], look: [12.4, 1.5, -28.7], sees: 'gazebo' },
  ],
  loci: [
    { id: 'garden-1', title: 'Солнечные часы', at: [0, 0.65, CZ], view: 'garden' },
    { id: 'garden-2', title: 'Ступени бассейна', at: [-8.0, 0.35, CZ], view: 'garden-pool' },
    { id: 'garden-3', title: 'Шезлонг под зонтом', at: [PX + 1.35, 0.45, -32.6], view: 'garden-pool' },
    { id: 'garden-4', title: 'Каменное кольцо', at: [-20.35, 0.75, CZ], view: 'garden-pool' },
    { id: 'garden-5', title: 'Скамья в беседке', at: [14.1, 0.3, -29.3], view: 'garden-gazebo' },
  ],
};
function cushions(M, mat = 'canvasStripe') {
  M.mat(mat).rbox(0.5, 0.07, 0.38, 0.03, 0, 0, 0, 0.01);
}

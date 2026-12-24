// Книжный шкаф от пола до карниза — общий для библиотеки и кабинета.
import { seeded } from '../build/mesher.js';
import { SPINE, spineBase } from '../render/textures/books.js';
import { book } from './bedroom.js';
import living from './living.js';

/** Взять мебель гостиной в другой обивке: map — замена материалов. */
export function recolor(M, map, fn) {
  const was = M.mat;
  M.mat = function (id) {
    return was.call(this, map[id] || id);
  };
  try {
    fn();
  } finally {
    M.mat = was;
  }
}
export const borrow =
  (type, map = {}) =>
  (M, it) =>
    recolor(M, map, () => living.build[type](M, it));

/** Шкаф w × h × d лицом в +z: цоколь с дверцами, полки, книги, карниз. */
export function bookWall(M, { w, h, d }, seed, wood = 'wood') {
  const t = 0.045,
    n = Math.max(2, Math.round(w / 0.95)),
    bw = (w - t * (n + 1)) / n,
    r = seeded(seed),
    base = 0.72,
    zb = -d / 2;
  M.mat(wood).box(w - 0.04, 0.09, d - 0.04, 0, 0, -0.01, 'lrf');
  M.box(w, base - 0.13, d, 0, 0.09, 0, 'lrf');
  M.box(w + 0.04, 0.04, d + 0.03, 0, base - 0.04, 0.005);
  M.box(w, h - base - 0.12, 0.012, 0, base, zb + 0.006, 'f');
  for (let i = 0; i <= n; i++) M.box(t, h - base - 0.12, d - 0.05, -w / 2 + t / 2 + i * (bw + t), base, -0.025, 'lrf');
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + t + i * (bw + t) + bw / 2;
    for (const s of [-1, 1]) {
      const u = x + (s * bw) / 4;
      M.mat(wood);
      frameFlat(M, u - bw / 4 + 0.03, 0.14, u + bw / 4 - 0.03, base - 0.09, d / 2 + 0.001);
      M.mat('gold').ball(0.012, 7, x + s * 0.035, 0.42, d / 2 + 0.012);
    }
  }
  M.mat(wood).molding(
    [[0, 0], [0.012, 0], [0.012, 0.03], [0.055, 0.085], [0.055, 0.11], [0.075, 0.13], [0, 0.13]],
    [[-w / 2, zb], [-w / 2, d / 2 - 0.05], [w / 2, d / 2 - 0.05], [w / 2, zb]],
    h - 0.13, false, 0.8
  );
  M.box(w, 0.002, d - 0.05, 0, h - 0.002, -0.025, 't');
  const k = Math.max(4, Math.round((h - base - 0.16) / 0.34)),
    gap = (h - base - 0.16) / k;
  for (let j = 0; j <= k; j++)
    M.mat(wood).box(w - 2 * t, 0.026, d - 0.06, 0, base + j * gap - (j ? 0.026 : 0.02), -0.03, 'tbf');
  let last = -1;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) {
      const x0 = -w / 2 + t + i * (bw + t),
        y = base + j * gap + 0.004,
        room = gap - 0.036;
      let x = x0 + 0.012;
      const gapEnd = r() < 0.22,
        end = x0 + bw * (gapEnd ? 0.66 : 0.985),
        set = r() < 0.3 ? 1 + Math.floor(r() * 5) : 0;
      let hh = room * (0.74 + 0.2 * r());
      const group = set ? (set + i * 3 + j) % SPINE.sets : 0;
      let vol = 0;
      while (x < end) {
        const th = set ? 0.036 : 0.02 + r() * 0.032;
        if (!set) hh = room * (0.66 + r() * 0.31);
        if (x + th > x0 + bw) break;
        const dp = 0.15 + r() * 0.06,
          back = r() < 0.4 ? 0.003 + r() * 0.014 : 0;
        let cell = set ? SPINE.singles + group * SPINE.vols + (vol++ % SPINE.vols) : Math.floor(r() * SPINE.singles);
        if (cell === last) cell = (cell + 7) % SPINE.singles;
        last = cell;
        spineBook(M, x + th / 2, y, d / 2 - 0.09 - back, th * 0.95, hh, dp, cell, back > 0);
        x += th;
      }
      // в конце ряда, где осталось место, книга прислонена наискосок к соседке
      const left = x0 + bw - 0.006 - x;
      if (!gapEnd && left > 0.045 && r() < 0.7) {
        const th = Math.min(0.03, left * 0.45),
          hh2 = room * (0.7 + 0.22 * r()),
          a = Math.max(0.1, Math.min(0.42, Math.asin(Math.min(1, (left - th - 0.004) / hh2))));
        let cell = Math.floor(r() * SPINE.singles);
        if (cell === last) cell = (cell + 5) % SPINE.singles;
        M.at(x + hh2 * Math.sin(a), y, 0, 0, () =>
          M.tilt(2, a, () => spineBook(M, th / 2, 0, d / 2 - 0.09, th * 0.95, hh2, 0.16 + r() * 0.04, cell, true))
        );
      }
      if (gapEnd) {
        const c = x0 + bw * 0.83;
        if ((i + j) % 2)
          M.at(c, y, 0.02, 0.1, () => {
            book(M, 'book4', 0.19, 0.04, 0.16);
            M.at(0.005, 0.04, 0, 0.2, () => book(M, 'book2', 0.17, 0.035, 0.15));
          });
        else
          M.mat((i + j) % 4 ? 'cobalt' : 'limestone').lathe(
            [[0, 0], [0.045, 0], [0.03, 0.02], [0.07, 0.09], [0.035, 0.18], [0.045, 0.2], [0, 0.19]],
            12, c, y, 0.03
          );
      }
    }
}
/** Книга корешком к зрителю: передний торец z, корешок из атласа SPINE, сверху обрез страниц. */
export function spineBook(M, x, y, z, w, h, d, cell, sides) {
  const c = cell % SPINE.cols,
    r = Math.floor(cell / SPINE.cols),
    u0 = (c + 0.05) / SPINE.cols,
    u1 = (c + 0.95) / SPINE.cols,
    v0 = 1 - (r + 1) / SPINE.rows + 0.004,
    v1 = 1 - r / SPINE.rows - 0.004,
    x0 = x - w / 2,
    x1 = x + w / 2;
  // корешок — полукругом вперёд (у толстых книг заметнее), три полосы по ширине
  const bulge = Math.min(0.006, w * 0.14),
    X = k => x0 + (x1 - x0) * k,
    Z = k => z + bulge * Math.sin(Math.PI * k),
    U = k => u0 + (u1 - u0) * k;
  for (const [a, b] of [[0, 0.3], [0.3, 0.7], [0.7, 1]])
    M.mat('spines').quadUV(
      [X(a), y, Z(a)],
      [X(b), y, Z(b)],
      [X(b), y + h, Z(b)],
      [X(a), y + h, Z(a)],
      [
        [U(a), v0],
        [U(b), v0],
        [U(b), v1],
        [U(a), v1],
      ]
    );
  M.mat('pages').box(w - 0.004, 0.001, d - 0.006, x, y + h - 0.001, z - d / 2 - 0.003, 't', 1);
  M.mat('book' + (1 + spineBase(cell))).box(w, 0.002, 0.006, x, y + h - 0.002, z - 0.003, 't', 1);
  if (sides) M.box(w, h, d, x, y, z - d / 2, 'lr', 1);
}
function frameFlat(M, x0, y0, x1, y1, z) {
  const w = 0.018,
    t = 0.006;
  M.box(x1 - x0, w, t, (x0 + x1) / 2, y0, z + t / 2, 'tbf', 1);
  M.box(x1 - x0, w, t, (x0 + x1) / 2, y1 - w, z + t / 2, 'tbf', 1);
  for (const x of [x0 + w / 2, x1 - w / 2]) M.box(w, y1 - y0 - 2 * w, t, x, y0 + w, z + t / 2, 'lrf', 1);
}

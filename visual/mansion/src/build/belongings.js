// Вещи хранителей: одежда на плечиках, обувь, книги, банки, багаж, мелочи из ящиков, а также три подставки,
// на которых они лежат (вешалка в прихожей, полка в кухне, выдвинутый ящик стола). Висящая вещь: начало координат —
// крючок плечиков, вещь свисает вниз лицом к +z, ширина по x. Остальные стоят основанием на y = 0, лицом к +z.
import { Mesher } from './mesher.js';
const PI = Math.PI,
  T = 2 * PI;
const flatRing = (r, n, y = 0, z = 0) =>
  Array.from({ length: n }, (_, i) => [Math.cos((i / n) * T) * r, y + Math.sin((i / n) * T) * r, z]);
const lerp = (a, b, t) => a + (b - a) * t;
/** Ширина по высоте: опорные точки [t, ширина], t от плеч (0) к подолу (1). */
const along = (pts, t) => {
  for (let i = 1; i < pts.length; i++)
    if (t <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
  return pts[pts.length - 1][1];
};

/** Плечики и крючок. */
function hanger(M, w = 0.42, mat = 'woodDark') {
  M.mat('gold').tube([[0, 0.01, 0], [0, 0.03, 0], [0.025, 0.035, 0], [0.03, 0.01, 0]], 0.003, 5);
  M.mat(mat).tube(
    [[-w / 2, -0.09, 0], [-w / 4, -0.06, 0], [0, -0.045, 0], [w / 4, -0.06, 0], [w / 2, -0.09, 0]],
    0.009, 6
  );
  M.mat('gold').tube([[0, 0.01, 0], [0, -0.045, 0]], 0.003, 4);
}
/**
 * Одежда на плечиках. o: mat, L (длина), widths ([t, w]…), depth, sleeves (доля длины, 0 — без), collar (mat), buttons (n),
 * double (два ряда), belt (mat), bands (стёганые пояса), hood, lapel (mat отворотов), pocket (нагрудный), chain (часовая цепочка), trim (mat кромки).
 */
function garment(M, o) {
  const L = o.L,
    W = t => along(o.widths, t),
    D = t => (o.depth || 0.1) * (1 - 0.35 * t) * (o.bands ? 1 + 0.18 * Math.abs(Math.sin(t * PI * o.bands)) : 1),
    y0 = -0.07;
  hanger(M, Math.min(0.46, W(0) + 0.02));
  M.mat(o.mat).surface(
    (s, t) => {
      const a = s * T,
        sh = t < 0.06 ? Math.sqrt(Math.max(0, t) / 0.06) * 0.35 + 0.65 : 1;
      return [
        (Math.cos(a) * W(t) * sh) / 2,
        y0 - 0.02 - t * L + 0.012 * Math.sin(a * 3 + t * 7) * t,
        (Math.sin(a) * D(t)) / 2,
      ];
    },
    24,
    16,
    1,
    L
  );
  // плечи: крышка поверх
  M.surface(
    (s, t) => [
      lerp(-W(0) / 2, W(0) / 2, s) * 0.98,
      y0 - 0.015 - 0.02 * Math.abs(s - 0.5) * 2 - 0.0,
      (t - 0.5) * D(0) * 0.92,
    ],
    8,
    2,
    1,
    1
  );
  if (o.sleeves) {
    const sl = o.sleeves * L;
    for (const sx of [-1, 1])
      M.tube(
        [
          [sx * (W(0) / 2 - 0.01), y0 - 0.04, 0],
          [sx * (W(0.1) / 2 + 0.035), y0 - sl * 0.45, 0.01],
          [sx * (W(0.25) / 2 + 0.03), y0 - sl, 0.025],
        ],
        [0.06, 0.055, 0.048],
        10
      );
    if (o.cuff) M.mat(o.cuff);
  }
  if (o.collar)
    M.mat(o.collar).tube(
      [
        [-0.07, y0 - 0.005, -0.01], [0, y0 + 0.012, -0.045], [0.07, y0 - 0.005, -0.01], [0.05, y0 - 0.04, 0.045],
        [-0.05, y0 - 0.04, 0.045], [-0.07, y0 - 0.005, -0.01],
      ],
      0.022,
      8
    );
  if (o.lapel)
    for (const sx of [-1, 1])
      M.mat(o.lapel).tri(
        [sx * 0.01, y0 - 0.22, D(0.2) / 2 + 0.004],
        [sx * 0.09, y0 - 0.03, D(0) / 2 + 0.004],
        [sx * 0.035, y0 - 0.03, D(0) / 2 + 0.006]
      );
  const fz = t => D(t) / 2 + 0.004;
  if (o.buttons) {
    const cols = o.double ? [-0.06, 0.06] : [0];
    for (const x of cols)
      for (let i = 0; i < o.buttons; i++) {
        const t = 0.18 + (i / Math.max(1, o.buttons - 1)) * (o.btnTo || 0.42);
        M.mat(o.btn || 'gold').ball(0.009, 6, x, y0 - t * L, fz(t));
      }
  }
  if (o.belt)
    M.mat(o.belt).surface(
      (s, t) => {
        const a = s * T,
          tt = o.beltAt || 0.4;
        return [
          (Math.cos(a) * (W(tt) + 0.012)) / 2,
          y0 - tt * L + (t - 0.5) * 0.04,
          (Math.sin(a) * (D(tt) + 0.012)) / 2,
        ];
      },
      20,
      1,
      1,
      1
    );
  if (o.pocket) M.mat(o.pocket).box(0.09, 0.1, 0.006, 0.09, y0 - 0.32 * L, fz(0.27));
  if (o.chain)
    M.mat('gold').tube(
      [
        [-0.07, y0 - 0.33 * L, fz(0.33)],
        [-0.02, y0 - 0.38 * L, fz(0.38) + 0.004],
        [0.04, y0 - 0.36 * L, fz(0.36)],
      ],
      0.003,
      4
    );
  if (o.trim)
    M.mat(o.trim).surface(
      (s, t) => {
        const a = s * T,
          tt = 0.985 + t * 0.015;
        return [(Math.cos(a) * (W(tt) + 0.008)) / 2, y0 - 0.02 - tt * L, (Math.sin(a) * (D(tt) + 0.008)) / 2];
      },
      24,
      1,
      1,
      1
    );
  if (o.hood)
    M.mat(o.hood).lathe(
      [[0.01, 0], [0.09, 0.02], [0.11, 0.07], [0.08, 0.12], [0, 0.13]],
      12,
      0,
      y0 - 0.06,
      -D(0) / 2 - 0.02
    );
  if (o.ribbon) M.mat(o.ribbon).box(0.03, 0.005, 0.002, -0.05, y0 - 0.36 * L, -D(0.36) / 2 - 0.002);
}
/** Сложенная вязаная вещь на полке. */
function folded(M, mat, w = 0.34, d = 0.3, layers = 3) {
  for (let i = 0; i < layers; i++) M.mat(mat).rbox(w - i * 0.01, 0.028, d - i * 0.008, 0.012, 0, i * 0.026, 0, 0.004);
  for (let i = 0; i < 4; i++)
    M.mat('ivory').cyl(0.007, 0.007, 0.004, 8, -0.06 + i * 0.04, layers * 0.026 + 0.002, d / 2 - 0.05);
}
/** Пара туфель / ботинок: k — вид. */
function shoe(M, mat, len, h, heel = 0, sx = 0) {
  M.at(sx, 0, 0, 0, () => {
    M.mat(mat).surface(
      (a, t) => {
        const q = a * T,
          u = (0.038 + 0.008 * Math.sin(t * PI)) * (1 - 0.3 * Math.abs(t - 0.4)),
          hh = h * (t < 0.45 ? 0.55 + 0.45 * (t / 0.45) : Math.max(0.35, 1 - (t - 0.45) * 1.3));
        return [
          Math.cos(q) * u * (t > 0.95 ? 0.4 : 1),
          heel * (1 - t) * 0.9 + hh / 2 + (Math.sin(q) * hh) / 2,
          -len / 2 + t * len,
        ];
      },
      10,
      8
    );
    if (heel) M.mat(mat).box(0.022, heel, 0.03, 0, 0, -len / 2 + 0.03);
  });
}
function boots(M, mat, hgt, pair = true) {
  for (const sx of pair ? [-0.06, 0.06] : [0])
    M.at(sx, 0, 0, 0, () => {
      M.mat(mat).surface(
        (a, t) => {
          const q = a * T,
            u = 0.04 + 0.004 * Math.sin(t * 9),
            y = t * hgt;
          return [Math.cos(q) * u, y, Math.sin(q) * u * (t < 0.25 ? 1.0 : 1.1) - (t < 0.25 ? 0 : 0.01)];
        },
        12,
        6
      );
      M.surface(
        (a, t) => {
          const q = a * T,
            u = 0.04 * (1 - 0.2 * t);
          return [Math.cos(q) * u, 0.02 + Math.sin(q) * 0.02 * (1 - t), 0.0 + t * 0.15];
        },
        10,
        4
      );
      M.mat(mat).cyl(0.042, 0.042, 0.012, 12, 0, 0, 0.0);
    });
}
const B = {
  // ── одежда
  frock: M =>
    garment(M, {
      mat: 'frockBlack',
      L: 0.98,
      widths: [[0, 0.44], [0.32, 0.36], [0.5, 0.42], [1, 0.52]],
      depth: 0.11,
      sleeves: 0.62,
      collar: 'frockBlack',
      lapel: 'velvetBlue',
      buttons: 3,
      btnTo: 0.18,
    }),
  waistcoat: M =>
    garment(M, {
      mat: 'clothD',
      L: 0.58,
      widths: [[0, 0.38], [0.6, 0.34], [1, 0.36]],
      depth: 0.1,
      buttons: 6,
      btnTo: 0.6,
      chain: true,
    }),
  childCoat: M =>
    garment(M, {
      mat: 'childBlue',
      L: 0.56,
      widths: [[0, 0.28], [0.4, 0.3], [1, 0.38]],
      depth: 0.08,
      sleeves: 0.62,
      collar: 'velvetRed',
      buttons: 4,
      double: true,
      btn: 'ivory',
    }),
  greatcoat: M =>
    garment(M, {
      mat: 'khaki',
      L: 1.3,
      widths: [[0, 0.48], [0.35, 0.42], [1, 0.58]],
      depth: 0.13,
      sleeves: 0.5,
      collar: 'khaki',
      buttons: 5,
      double: true,
      btnTo: 0.38,
      belt: 'leather',
      beltAt: 0.36,
    }),
  gown: M =>
    garment(M, {
      mat: 'velvetNavy',
      L: 1.38,
      widths: [[0, 0.34], [0.22, 0.27], [0.32, 0.3], [1, 0.66]],
      depth: 0.1,
      sleeves: 0.16,
      ribbon: 'linen',
    }),
  astrakhanCoat: M =>
    garment(M, {
      mat: 'clothA',
      L: 1.12,
      widths: [[0, 0.42], [0.3, 0.37], [1, 0.52]],
      depth: 0.12,
      sleeves: 0.55,
      collar: 'astrakhan',
      buttons: 3,
      btn: 'ebony',
      trim: 'astrakhan',
    }),
  tweed: M =>
    garment(M, {
      mat: 'tweed',
      L: 0.78,
      widths: [[0, 0.46], [0.5, 0.42], [1, 0.44]],
      depth: 0.11,
      sleeves: 0.78,
      lapel: 'tweed',
      buttons: 2,
      btnTo: 0.15,
      btn: 'leather',
      pocket: 'tweed',
    }),
  mac: M =>
    garment(M, {
      mat: 'macTan',
      L: 1.16,
      widths: [[0, 0.46], [0.4, 0.42], [1, 0.56]],
      depth: 0.12,
      sleeves: 0.55,
      collar: 'macTan',
      buttons: 4,
      double: true,
      btnTo: 0.3,
      btn: 'leather',
      belt: 'macTan',
      beltAt: 0.38,
    }),
  ninaCoat: M =>
    garment(M, {
      mat: 'coatGrey',
      L: 1.02,
      widths: [[0, 0.4], [0.35, 0.36], [1, 0.48]],
      depth: 0.1,
      sleeves: 0.58,
      collar: 'coatGrey',
      buttons: 3,
      btn: 'ebony',
    }),
  chintz: M =>
    garment(M, {
      mat: 'chintz',
      L: 1.08,
      widths: [[0, 0.34], [0.25, 0.28], [0.33, 0.32], [1, 0.54]],
      depth: 0.09,
      sleeves: 0.14,
      belt: 'chintz',
      beltAt: 0.27,
    }),
  workJacket: M =>
    garment(M, {
      mat: 'workBlue',
      L: 0.74,
      widths: [[0, 0.5], [0.5, 0.48], [1, 0.48]],
      depth: 0.12,
      sleeves: 0.8,
      collar: 'workBlue',
      buttons: 5,
      btnTo: 0.65,
      btn: 'tin',
      pocket: 'workBlue',
    }),
  windbreaker: M =>
    garment(M, {
      mat: 'nylonTeal',
      L: 0.7,
      widths: [[0, 0.5], [0.6, 0.5], [1, 0.46]],
      depth: 0.13,
      sleeves: 0.82,
      collar: 'velvetRed',
      trim: 'clothA',
      hood: 'nylonTeal',
    }),
  puffer: M =>
    garment(M, {
      mat: 'downNavy',
      L: 0.92,
      widths: [[0, 0.46], [0.5, 0.46], [1, 0.48]],
      depth: 0.16,
      sleeves: 0.66,
      bands: 7,
      collar: 'downNavy',
      hood: 'downNavy',
    }),
  quiltVest: M =>
    garment(M, {
      mat: 'quilt',
      L: 0.6,
      widths: [[0, 0.4], [1, 0.42]],
      depth: 0.12,
      bands: 5,
      buttons: 4,
      btnTo: 0.6,
      btn: 'ebony',
      trim: 'linen',
    }),
  visitorCoat: M =>
    garment(M, {
      mat: 'clothA',
      L: 1.0,
      widths: [[0, 0.46], [0.4, 0.42], [1, 0.5]],
      depth: 0.12,
      sleeves: 0.6,
      collar: 'clothA',
      buttons: 3,
      btn: 'ebony',
    }),
  cardigan: M => folded(M, 'knitOat'),
  ninaKnit: M => folded(M, 'knitMoss'),
  pumps: M => {
    shoe(M, 'ebony', 0.23, 0.06, 0.05, -0.05);
    shoe(M, 'ebony', 0.23, 0.06, 0.05, 0.05);
  },
  sneakers: M => {
    for (const sx of [-0.055, 0.055]) {
      shoe(M, 'canvasCoral', 0.26, 0.075, 0, sx);
      M.mat('ivory').box(0.08, 0.015, 0.27, sx, 0, 0);
    }
  },
  wellies: M => boots(M, 'rubberBlack', 0.36),
  workBoot: M => {
    boots(M, 'leather', 0.22, false);
    M.mat('rubble').box(0.07, 0.05, 0.002, 0.0, 0.12, 0.045);
  },
  scarfHook: M => {
    M.mat('iron').box(0.04, 0.05, 0.01, 0, 0, 0);
    M.tube([[0, 0.0, 0.005], [0, 0.0, 0.04], [0, 0.02, 0.05]], 0.005, 6);
    M.mat('scarfMaroon').tube(
      [
        [-0.05, -0.62, 0.03], [-0.04, -0.2, 0.04], [-0.02, 0.0, 0.045], [0.02, 0.0, 0.045], [0.05, -0.2, 0.04],
        [0.06, -0.55, 0.03],
      ],
      0.03,
      8
    );
    for (const x of [-0.05, 0.06]) M.mat('ivory').box(0.07, 0.03, 0.02, x, x < 0 ? -0.64 : -0.57, 0.03);
  },
  // ── книги: корешок к +z, стоит на нижнем обрезе
  book: (M, o = {}) => {
    const w = o.w || 0.04,
      h = o.h || 0.24,
      d = o.d || 0.17;
    M.mat(o.cover || 'book1').box(w, h, d, 0, 0, 0);
    M.mat('pages').box(w - 0.006, h - 0.008, d - 0.004, 0, 0.004, -0.003);
    M.mat('gold').box(w + 0.001, 0.006, 0.002, 0, h * 0.82, d / 2 + 0.001);
    M.box(w + 0.001, 0.006, 0.002, 0, h * 0.18, d / 2 + 0.001);
    if (o.mark) M.mat(o.mark).box(0.008, 0.05, 0.002, 0, h - 0.01, -0.02);
    if (o.leaf) M.mat('leaf').box(0.03, 0.025, 0.001, 0.0, h - 0.005, 0.02);
  },
  // ── банки: основание на полке
  jar: (M, o = {}) => {
    const r = o.r || 0.045,
      h = o.h || 0.13;
    M.mat('glass').lathe([[0, 0], [r, 0], [r + 0.003, h * 0.85], [r * 0.75, h], [0, h]], 18);
    M.mat(o.fill || 'orange').cyl(r - 0.003, r - 0.003, h * (o.level || 0.8), 16, 0, 0.003, 0);
    M.mat('paper').cyl(r + 0.004, r + 0.004, h * 0.32, 18, 0, h * 0.28, 0, false);
    M.mat(o.lid || 'linen').lathe([[0, h + 0.012], [r * 0.95, h + 0.006], [r * 0.85, h - 0.012]], 16);
  },
  bottle: (M, o = {}) => {
    M.mat('bottle').lathe([[0, 0], [0.035, 0], [0.036, 0.16], [0.012, 0.21], [0.011, 0.25], [0, 0.25]], 14);
    M.mat('paper').cyl(0.038, 0.038, 0.06, 14, 0, 0.06, 0, false);
    M.mat('woodDark').cyl(0.011, 0.011, 0.025, 8, 0, 0.245, 0);
  },
  // ── багаж
  satchel: M => {
    M.mat('leather').rbox(0.42, 0.24, 0.2, 0.04, 0, 0, 0, 0.004);
    M.mat('gold').box(0.4, 0.02, 0.06, 0, 0.23, 0);
    M.mat('leather').tube([[-0.08, 0.25, 0], [-0.06, 0.33, 0], [0.06, 0.33, 0], [0.08, 0.25, 0]], 0.01, 6);
    M.mat('paper').box(0.06, 0.035, 0.002, 0.13, 0.15, 0.101);
  },
  folio: M => {
    M.mat('velvetRed').rbox(0.38, 0.05, 0.3, 0.01, 0, 0, 0);
    M.mat('linen').box(0.012, 0.052, 0.31, 0.04, 0, 0);
    M.mat('paper').box(0.06, 0.002, 0.035, 0.12, 0.051, 0.1);
  },
  suitcase: M => {
    M.mat('wood').rbox(0.62, 0.2, 0.4, 0.015, 0, 0, 0);
    M.mat('tin').box(0.64, 0.012, 0.41, 0, 0.1, 0);
    M.mat('leather').tube([[-0.07, 0.2, 0.0], [-0.05, 0.25, 0], [0.05, 0.25, 0], [0.07, 0.2, 0]], 0.01, 6);
    M.mat('paper').box(0.12, 0.002, 0.08, -0.16, 0.201, 0.08);
    M.mat('canvasCoral').box(0.09, 0.002, 0.06, 0.18, 0.201, -0.1);
  },
  toolbox: M => {
    M.mat('velvetRed').box(0.46, 0.16, 0.2, 0, 0, 0);
    M.mat('velvetRed').box(0.46, 0.05, 0.2, 0, 0.165, 0);
    M.mat('tin').tube([[-0.12, 0.215, 0], [-0.1, 0.27, 0], [0.1, 0.27, 0], [0.12, 0.215, 0]], 0.008, 6);
    M.mat('paper').box(0.06, 0.035, 0.002, 0.15, 0.09, 0.101);
  },
  rucksack: M => {
    M.mat('canvasStripe').rbox(0.3, 0.42, 0.18, 0.08, 0, 0, 0, 0.01);
    M.mat('canvasStripe').rbox(0.22, 0.14, 0.05, 0.03, 0, 0.08, 0.1);
    M.mat('ebony').tube([[-0.08, 0.36, -0.09], [-0.1, 0.2, -0.12], [-0.08, 0.04, -0.09]], 0.012, 5);
    M.tube([[0.08, 0.36, -0.09], [0.1, 0.2, -0.12], [0.08, 0.04, -0.09]], 0.012, 5);
    M.mat('paper').box(0.05, 0.03, 0.002, 0.1, 0.3, 0.092);
  },
  chest: M => {
    M.mat('mahogany').box(0.5, 0.26, 0.32, 0, 0, 0);
    M.surface((s, t) => [lerp(-0.25, 0.25, t), 0.26 + Math.sin(s * PI) * 0.08, -0.16 + s * 0.32], 8, 2, 1, 1);
    M.mat('gold').box(0.04, 0.05, 0.004, 0, 0.2, 0.162);
    M.mat('paper').box(0.07, 0.04, 0.002, 0.16, 0.12, 0.161);
  },
  // ── прихожая
  cane: M => {
    M.mat('ebony').cyl(0.011, 0.012, 0.86, 8, 0, 0, 0);
    M.tube([[0, 0.86, 0], [0, 0.9, 0], [0.04, 0.93, 0], [0.08, 0.91, 0], [0.09, 0.87, 0]], 0.012, 8);
    M.mat('silver').cyl(0.013, 0.013, 0.03, 8, 0, 0.84, 0);
  },
  brolly: M => {
    M.mat('clothA').lathe([[0, 0.12], [0.03, 0.18], [0.045, 0.6], [0.006, 0.78], [0, 0.78]], 8);
    M.mat('woodDark').cyl(0.007, 0.007, 0.9, 8, 0, 0.02, 0);
    M.tube([[0, 0.9, 0], [0, 0.96, 0], [0.04, 0.98, 0], [0.06, 0.95, 0]], 0.011, 6);
    M.mat('tin').cyl(0.004, 0.002, 0.04, 6, 0, 0, 0);
  },
  beret: M => {
    M.mat('clothB').lathe([[0, 0], [0.12, 0.005], [0.135, 0.03], [0.11, 0.055], [0, 0.065]], 20);
    M.mat('clothB').cyl(0.004, 0.004, 0.015, 6, 0, 0.064, 0);
  },
  hardhat: M => {
    M.mat('canvasCoral').lathe(
      [[0, 0.15], [0.07, 0.145], [0.11, 0.11], [0.125, 0.04], [0.15, 0.02], [0.15, 0.005], [0.12, 0.012], [0, 0.0]],
      20
    );
    M.mat('paper').box(0.05, 0.02, 0.002, 0, 0.08, 0.122);
  },
  linScarf: M => {
    M.mat('bedRose').tube(
      [
        [-0.06, -0.5, 0.02], [-0.05, -0.15, 0.03], [-0.02, 0, 0.035], [0.02, 0, 0.035], [0.05, -0.15, 0.03],
        [0.06, -0.45, 0.02],
      ],
      0.025,
      8
    );
  },
  // ── ящик стола
  ribbons: M => {
    for (const x of [-0.05, 0.05]) {
      M.mat('tin').cyl(0.035, 0.035, 0.018, 18, x, 0, 0);
      M.mat('velvetRed').cyl(0.03, 0.03, 0.019, 18, x, 0.0005, 0, false);
    }
  },
  tsquare: M => {
    M.mat('oak').box(0.6, 0.006, 0.04, 0, 0, 0);
    M.box(0.04, 0.014, 0.14, -0.3, 0, 0.0);
  },
  letters: M => {
    for (let i = 0; i < 6; i++)
      M.mat(i % 2 ? 'pages' : 'paper').at(0, i * 0.004, 0, (((i * 37) % 9) - 4) * 0.02, () =>
        M.box(0.16, 0.004, 0.11, 0, 0, 0)
      );
    M.mat('rope').box(0.005, 0.028, 0.114, 0, -0.001, 0);
  },
  slideRule: M => {
    M.mat('ivory').box(0.3, 0.008, 0.04, 0, 0, 0);
    M.mat('glass').box(0.03, 0.012, 0.045, 0.06, 0, 0);
    M.mat('ebony').box(0.002, 0.013, 0.045, 0.06, 0, 0);
  },
  phone: M => {
    M.mat('rubberBlack').rbox(0.048, 0.016, 0.11, 0.008, 0, 0, 0);
    M.mat('glass').box(0.036, 0.002, 0.035, 0, 0.016, 0.022);
    M.mat('tin').box(0.036, 0.002, 0.04, 0, 0.016, -0.025);
  },
  emptyNote: M => {
    M.mat('paper').box(0.1, 0.002, 0.07, 0, 0, 0);
  },
  key: M => {
    M.mat('bronze').tube(
      flatRing(0.012, 14, 0.004, 0).map(([x, y]) => [x, 0.004, y]),
      0.003,
      5,
      true
    );
    M.tube([[0.012, 0.004, 0], [0.06, 0.004, 0]], 0.004, 6);
  },
};
/** Подставки (не берутся): вешалка в прихожей, полка для банок, выдвинутый ящик стола. */
const FIXTURES = {
  coatStand: M => {
    M.mat('woodDark').lathe(
      [[0, 0], [0.2, 0], [0.19, 0.03], [0.04, 0.06], [0.03, 1.7], [0.045, 1.75], [0.02, 1.82], [0, 1.83]],
      14
    );
    for (let i = 0; i < 6; i++)
      M.at(0, 0, 0, (i / 6) * T, () =>
        M.tube(
          [
            [0.03, 1.66 - (i % 2) * 0.12, 0],
            [0.09, 1.7 - (i % 2) * 0.12, 0],
            [0.13, 1.76 - (i % 2) * 0.12, 0],
          ],
          0.012,
          6
        )
      );
  },
  jarShelf: M => {
    M.mat('oak').box(1.6, 0.03, 0.22, 0, 0, 0);
    for (const x of [-0.6, 0.6])
      M.mat('iron').tube([[x, -0.005, -0.1], [x, -0.12, -0.1], [x, -0.005, 0.06]], 0.008, 5);
    M.mat('oak').box(1.6, 0.03, 0.22, 0, 0.4, 0);
    for (const x of [-0.6, 0.6])
      M.mat('iron').tube([[x, 0.395, -0.1], [x, 0.28, -0.1], [x, 0.395, 0.06]], 0.008, 5);
  },
  deskDrawer: M => {
    const w = 0.5,
      d = 0.42,
      h = 0.1;
    M.mat('oak').box(w, 0.012, d, 0, 0.0, d / 2);
    for (const x of [-w / 2 + 0.006, w / 2 - 0.006]) M.box(0.012, h, d, x, 0, d / 2);
    M.mat('mahogany').box(w + 0.03, h + 0.03, 0.018, 0, -0.01, d);
    M.mat('gold').tube(
      [[-0.05, 0.05, d + 0.012], [-0.04, 0.05, d + 0.03], [0.04, 0.05, d + 0.03], [0.05, 0.05, d + 0.012]],
      0.004, 6
    );
  },
};
export const BELONGING_KINDS = Object.keys(B);
/** Пачки вещи по виду (o — параметры, например обложка книги или наполнение банки). */
export function belongingMesh(kind, o = {}) {
  const M = new Mesher();
  M.tess = 1;
  M.in('belongings', kind, () => (B[kind] || FIXTURES[kind])(M, o));
  return M.finish().batches;
}
export const FIXTURE_KINDS = Object.keys(FIXTURES);

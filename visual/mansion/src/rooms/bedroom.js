// Спальня: кровать стоит на оси двери у выступа дымохода, у южных окон — туалетный столик и уголок с кушеткой.
import { seeded } from '../build/mesher.js';
import { chandelier, framed, curtains, panelFrame } from '../build/parts.js';
import { crown } from './living.js';
const T = Math.PI / 2,
  UP = 3.6;
const windowsOf = [[-9.9, 8.925, Math.PI], [-5.9, 8.925, Math.PI], [-12.05, 1.9, T], [-12.05, 7.1, T]];
const sm = t => {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, t) => a + (b - a) * t;

/** Мягкий короб с фаской в два шага — вдвое легче обычного. */
export const soft = (M, w, h, d, r, x = 0, y = 0, z = 0, puff = 0, seg = Math.min(w, h, d) < 0.07 ? 1 : 2) =>
  M.rbox(w, h, d, r, x, y, z, puff, seg);
/** Ткань поверх ложа: hx × hz — полуразмеры верха, drop — свес; у изголовья (−z) не свисает. */
export function cloth(
  M,
  hx,
  z0,
  z1,
  top,
  drop,
  { nu = 60, nv = 50, foot = true, amp = 1, wave = 0.006, seed = 0 } = {}
) {
  const R = 0.055;
  M.surface(
    (s, t) => {
      const u = (0.5 - s) * 2 * (hx + drop),
        v = z0 + t * (z1 - z0 + (foot ? drop : 0)),
        qx = Math.max(-hx, Math.min(hx, u)),
        qz = Math.min(z1, v),
        dx = u - qx,
        dz = v - qz,
        d = Math.hypot(dx, dz);
      if (d < 1e-6) return [u, top + wave * (Math.sin(u * 5 + v * 3 + seed) + Math.sin(v * 9 - u * 4 + seed * 2)), v];
      const a = Math.min(d / R, T),
        k = sm(d / drop),
        p = qx * Math.sign(dz || 1) + qz * Math.sign(dx || 1) + Math.atan2(dz, Math.abs(dx)) * 0.16,
        o = R * Math.sin(a) + amp * k * (0.022 + 0.02 * Math.sin(p * 21 + seed) + 0.012 * Math.sin(p * 38 + 1 + seed));
      return [
        qx + (dx / d) * o,
        Math.max(
          0.03,
          top +
            wave * (Math.sin(qx * 5 + qz * 3 + seed) + Math.sin(qz * 9 - qx * 4 + seed * 2)) * (1 - k) -
            R * (1 - Math.cos(a)) -
            Math.max(0, d - R * T)
        ),
        qz + (dz / d) * o,
      ];
    },
    nu,
    nv,
    2 * (hx + drop),
    z1 - z0 + drop
  );
}
/** Подушка w × h с вытянутыми уголками; лежит в плоскости xy, низ на y = 0. */
export function pillow(M, mat, w, h, th, n = 9) {
  M.mat(mat);
  for (const q of [1, -1])
    M.surface(
      (s, t) => {
        const X = (s * 2 - 1) * q,
          Y = t * 2 - 1,
          k = Math.max(0, (1 - X * X) * (1 - Y * Y));
        return [
          ((X * w) / 2) * (1 - 0.07 * (1 - Y * Y)),
          h / 2 + ((Y * h) / 2) * (1 - 0.07 * (1 - X * X)),
          ((q * th) / 2) * k ** 0.42,
        ];
      },
      n,
      n,
      w,
      h
    );
}
/** Мягкая спинка вдоль линии path(s) → [x, z] с высотой height(s): снаружи вверх, валиком, внутрь вниз. */
export function rail(M, path, height, th, y0, nu) {
  M.surface(
    (s, t) => {
      const e = 1e-3,
        p = path(s),
        a = path(s - e),
        b = path(s + e),
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
        H = height(s),
        r = th / 2;
      let o, y;
      if (t < 0.35) {
        o = r;
        y = mix(y0, H - r, t / 0.35);
      } else if (t < 0.65) {
        const q = ((t - 0.35) / 0.3) * Math.PI;
        o = r * Math.cos(q);
        y = H - r + r * Math.sin(q);
      } else {
        o = -r;
        y = mix(H - r, y0, (t - 0.65) / 0.35);
      }
      return [p[0] + n[0] * o, y, p[1] + n[1] * o];
    },
    nu,
    16,
    1.4,
    1.2
  );
}
const legs = (M, xs, zs, h, r = 0.024, mat = 'woodDark') => {
  M.mat(mat);
  for (const x of xs)
    for (const z of zs)
      M.lathe([[r * 0.55, 0], [r * 0.75, h * 0.12], [r, h * 0.85], [r * 1.25, h * 0.9], [r * 1.25, h]], 8, x, 0, z);
};
/** Книга: переплёт и блок страниц. */
export function book(M, mat, w, h, d) {
  M.mat(mat).box(w, 0.004, d);
  M.box(w, 0.004, d, 0, h - 0.004, 0);
  M.box(0.005, h, d, -w / 2 + 0.0025, 0, 0);
  M.mat('paper').box(w - 0.012, h - 0.008, d - 0.01, 0.002, 0.004, 0, 'rkf');
}
/** Лицо ящика или дверцы на плоскости z: накладка, рамка, ручка. */
export function front(M, mat, x, y, z, w, h, knobs = [0], ky = 0.5) {
  M.mat(mat).box(w, h, 0.016, x, y, z + 0.008, 'lrtbf', 0.6);
  const m = Math.min(0.045, h * 0.2);
  panelFrame(M, x - w / 2 + m, y + m, x + w / 2 - m, y + h - m, z + 0.016, 0.022, 0.008);
  M.mat('gold');
  for (const k of knobs)
    M.at(x + k, y + h * ky, z + 0.016, 0, () =>
      M.tilt(0, T, () =>
        M.lathe([[0.006, 0], [0.006, 0.012], [0.014, 0.02], [0.012, 0.03], [0, 0.034]], 9)
      )
    );
}
/** Панель под поясом: вдоль стены от a до b; под окнами она ниже. */
export function dado(M, a, b, wins, { mat = 'trim', cap = 'trim', h = 0.9, low = 0.622, frames = true } = {}) {
  const part = (u, v, H, full) => {
    if (v - u < 0.04) return;
    const w = v - u,
      c = (u + v) / 2;
    M.mat(mat).box(w, H - 0.02, 0.012, c, 0, 0.006, 'lrtf', 0.42);
    M.mat(cap);
    if (full) {
      M.box(w, 0.045, 0.045, c, H - 0.02, 0.0225, 'lrtbf', 0.42);
      M.box(w, 0.02, 0.028, c, H - 0.04, 0.014, 'lrbf', 0.42);
    }
    M.box(w, 0.16, 0.028, c, 0, 0.014, 'lrtf', 0.42);
    if (frames && w > 0.3) {
      const n = Math.max(1, Math.round(w / 1.15)),
        q = w / n;
      for (let i = 0; i < n; i++)
        panelFrame(M, u + i * q + 0.07, 0.23, u + (i + 1) * q - 0.07, H - 0.1, 0.012, 0.035, 0.014);
    }
  };
  let c = a;
  for (const x of [...wins].sort((p, q) => p - q)) {
    part(c, x - 0.83, h, true);
    part(x - 0.83, x + 0.83, low, false);
    c = x + 0.83;
  }
  part(c, b, h, true);
}
/** Тканевый абажур с лампой внутри: мягкие складки, канты по краям, светлая изнанка, «паук» и навершие. */
export function lampShade(M, y, r0, r1, h) {
  const n = 18,
    R = (t, a) => lerp(r0, r1, t) * (1 + 0.025 * Math.cos(a * n)),
    lerp = (a, b, t) => a + (b - a) * t;
  M.mat('shade');
  // снаружи: обход по возрастанию угла при t вверх — лицом наружу
  M.surface(
    (s, t) => {
      const a = s * 2 * Math.PI;
      return [Math.sin(a) * R(t, a), y + t * h, Math.cos(a) * R(t, a)];
    },
    72,
    3,
    2 * Math.PI * r0,
    h
  );
  M.mat('shadeIn').surface(
    (s, t) => {
      const a = (1 - s) * 2 * Math.PI;
      return [Math.sin(a) * R(t, a) * 0.985, y + t * h, Math.cos(a) * R(t, a) * 0.985];
    },
    36,
    2
  );
  M.mat('shadeTrim');
  for (const [t, r] of [[0, r0], [1, r1]])
    M.tube(
      Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * 2 * Math.PI;
        return [Math.sin(a) * R(t, a) * 1.01, y + t * h, Math.cos(a) * R(t, a) * 1.01];
      }),
      Math.max(0.003, r * 0.025),
      4,
      true
    );
  M.mat('gold');
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 2 * Math.PI;
    M.tube(
      [
        [0, y + h * 0.62, 0],
        [Math.sin(a) * r1 * 0.98, y + h * 0.98, Math.cos(a) * r1 * 0.98],
      ],
      0.0018,
      3
    );
  }
  M.lathe([[0, y + h * 0.62], [0.008, y + h * 0.62], [0.006, y + h * 0.7], [0.01, y + h * 0.76], [0, y + h * 0.8]], 8);
  M.mat('bulb').ball(0.026, 10, 0, y + h * 0.35, 0);
}

export default {
  zone: 'bedroom',
  text: 'Кровать под лёгким балдахином стоит на оси двери: проснувшись, видишь всю комнату. Утро проводят у туалетного столика, вечер — на кушетке у южного окна.',
  items: [
    {
      id: 'bedroom-breast',
      title: 'Выступ дымохода',
      type: 'breast',
      x: -11.825,
      z: 4.5,
      ry: T,
      w: 2.0,
      d: 0.45,
      h: 3.3,
    },
    {
      id: 'bedroom-canopy',
      title: 'Балдахин',
      type: 'canopy',
      x: -11.6,
      z: 4.5,
      ry: T,
      w: 2.2,
      d: 0.9,
      h: 2.8,
      solid: false,
    },
    { id: 'bed', title: 'Кровать', type: 'bed', x: -10.49, z: 4.5, ry: T, w: 1.92, d: 2.2, h: 1.36 },
    { id: 'nightstand-n', title: 'Тумба', type: 'nightstand', x: -11.53, z: 3.17, ry: T, w: 0.48, d: 0.42, h: 0.62 },
    { id: 'nightstand-s', title: 'Тумба', type: 'nightstand', x: -11.53, z: 5.83, ry: T, w: 0.48, d: 0.42, h: 0.62 },
    { id: 'bed-bench', title: 'Банкетка', type: 'bench', x: -9.02, z: 4.5, ry: T, w: 1.4, d: 0.46, h: 0.5 },
    { id: 'bedroom-rug', title: 'Ковёр', type: 'rug', x: -9.6, z: 4.5, ry: T, w: 4.2, d: 3.6, h: 0.012, solid: false },
    { id: 'wardrobe', title: 'Платяной шкаф', type: 'wardrobe', x: -8.5, z: 0.43, w: 2.5, d: 0.62, h: 2.6 },
    { id: 'dresser', title: 'Комод', type: 'dresser', x: -4.0, z: 1.75, ry: -T, w: 1.5, d: 0.52, h: 0.9 },
    {
      id: 'dresser-mirror',
      title: 'Зеркало над комодом',
      type: 'mirror',
      x: -3.74,
      z: 1.75,
      y: 1.12,
      ry: -T,
      w: 1.1,
      d: 0.07,
      h: 1.4,
    },
    { id: 'vanity', title: 'Туалетный столик', type: 'vanity', x: -7.9, z: 8.6, ry: Math.PI, w: 1.2, d: 0.52, h: 1.62 },
    {
      id: 'vanity-stool',
      title: 'Пуф у столика',
      type: 'stool',
      x: -7.9,
      z: 7.95,
      w: 0.5,
      d: 0.5,
      h: 0.46,
      round: true,
    },
    { id: 'chaise', title: 'Кушетка', type: 'chaise', x: -5.75, z: 7.85, ry: Math.PI, w: 1.8, d: 0.8, h: 0.86 },
    {
      id: 'bedroom-chair',
      title: 'Кресло',
      type: 'chair',
      x: -4.6,
      z: 6.25,
      ry: -2.0,
      w: 0.84,
      d: 0.84,
      h: 0.84,
      round: true,
    },
    {
      id: 'bedroom-table',
      title: 'Столик',
      type: 'sidetable',
      x: -5.85,
      z: 6.72,
      w: 0.5,
      d: 0.5,
      h: 0.56,
      round: true,
    },
    { id: 'bedroom-lamp', title: 'Торшер', type: 'floorlamp', x: -4.25, z: 8.35, w: 0.4, d: 0.4, h: 1.65, round: true },
    { id: 'bedroom-rug-small', type: 'ruground', x: -5.6, z: 7.0, w: 2.7, d: 2.7, h: 0.012, solid: false },
    { id: 'bedroom-urn', title: 'Ваза на колонне', type: 'urn', x: -11.45, z: 8.4, w: 0.42, d: 0.42, h: 1.9 },
    { id: 'bedroom-plant', title: 'Олива', type: 'plant', x: -11.45, z: 0.72, w: 0.6, d: 0.6, h: 2.1, round: true },
    {
      id: 'bedroom-art',
      title: 'Море после дождя',
      type: 'sea',
      x: -3.735,
      z: 6.75,
      y: 1.2,
      ry: -T,
      w: 1.6,
      d: 0.07,
      h: 1.15,
    },
    { id: 'bedroom-print', title: 'Папоротник', type: 'fern', x: -6.5, z: 0.135, y: 1.25, w: 0.62, d: 0.06, h: 0.82 },
    {
      id: 'bedroom-chandelier',
      title: 'Люстра',
      type: 'chandelier',
      x: -7.6,
      z: 4.5,
      y: 2.05,
      w: 0.95,
      d: 0.95,
      h: 1.25,
      solid: false,
    },
    { id: 'bedroom-curtains', type: 'curtains', x: 0, z: 0, w: 8, d: 9, h: 2.98, solid: false },
    { id: 'bedroom-panels', type: 'panels', x: 0, z: 0, w: 8, d: 9, h: 0.9, solid: false },
  ],
  build: {
    // Дымоход гостиной проходит за изголовьем: короб с карнизом, плинтусом и рамкой молдинга.
    breast(M, it) {
      const w = it.w,
        d = it.d,
        H = it.h;
      M.mat('wallBedroom').box(w, H, d, 0, 0, 0, 'lrf');
      const path = [[-w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2]];
      M.mat('trim').molding(
        [
          [0, -0.2], [0.018, -0.2], [0.018, -0.165], [0.045, -0.14], [0.06, -0.09], [0.1, -0.055], [0.13, -0.045],
          [0.13, -0.015], [0.15, -0.015], [0.15, 0],
        ],
        path,
        H,
        false,
        0.5
      );
      M.molding([[0.022, 0], [0.022, 0.13], [0.012, 0.15], [0.012, 0.165], [0, 0.175]], path, 0, false, 0.6);
    },
    // Полукруглая корона и полотнища, подхваченные у изголовья.
    canopy(M) {
      const y = 2.66,
        r = 0.4,
        edge = Y => mix(0.9, 0.35, Math.max(0, (Y - 1.5) / (y - 1.5)) ** 1.2);
      M.mat('gold').lathe(
        [
          [0, 0.012], [r - 0.05, 0.012], [r - 0.05, 0], [r - 0.02, 0], [r, 0.02], [r - 0.012, 0.045],
          [r - 0.012, 0.095], [r + 0.02, 0.115], [r + 0.035, 0.14], [r + 0.035, 0.155], [0, 0.165],
        ],
        20,
        0,
        y,
        0.005,
        -T,
        T
      );
      for (let i = 0; i < 7; i++) {
        const a = -1.35 + i * 0.45;
        M.at(Math.sin(a) * (r + 0.02), y + 0.15, Math.cos(a) * (r + 0.02), a, () =>
          M.lathe([[0, 0], [0.018, 0.006], [0.026, 0.03], [0.012, 0.065], [0, 0.085]], 6)
        );
      }
      M.mat('bedSilk');
      M.surface(
        (a, t) => {
          const x = (a - 0.5) * 2,
            Y = 1.15 + t * (y - 1.14);
          return [x * edge(Y), Y, 0.024 + 0.014 * Math.sin(a * 60)];
        },
        50,
        7,
        1.4,
        1.5
      );
      for (const s of [-1, 1]) {
        M.mat('bedSilk').surface(
          (a, t) => {
            const u = s > 0 ? a : 1 - a,
              Y = 0.02 + t * (y - 0.01),
              tie = 1.5,
              up = sm((Y - tie) / (y - tie)),
              lo = sm((tie - Y) / 0.9),
              ph = mix(0.5, 1.5, u),
              top = [Math.sin(ph) * (r - 0.055), Math.cos(ph) * (r - 0.055)],
              g = [mix(0.78, 0.98, u), 0.1 - 0.03 * u],
              bot = [mix(0.94, 1.08, u), 0.12 - 0.05 * u];
            const sag = 0.1 * Math.sin(Math.PI * up) * (1 - u * 0.5),
              f = 0.02 * Math.sin(u * 4.5 * 2 * Math.PI) * (0.5 + 0.7 * up + 0.4 * lo),
              b =
                Y > tie
                  ? [mix(g[0], top[0], up ** 1.2), mix(g[1], top[1], up)]
                  : [mix(g[0], bot[0], lo), mix(g[1], bot[1], lo)];
            return [s * (b[0] + f * 0.35), Y - sag * 0.4 * Math.sin(Math.PI * u), b[1] + f + sag * 0.35];
          },
          28,
          14,
          0.8,
          y
        );
        M.mat('gold').at(s * 0.93, 1.5, 0.075, 0, () => {
          M.tube(
            Array.from({ length: 14 }, (_, i) => {
              const a = (i / 14) * 2 * Math.PI;
              return [Math.cos(a) * 0.075, 0.012 * Math.cos(a), Math.sin(a) * 0.05];
            }),
            0.011,
            6,
            true
          );
          M.at(s * 0.03, 0, 0.055, 0, () =>
            M.tilt(0, T, () =>
              M.lathe([[0.012, -0.02], [0.034, 0], [0.028, 0.012], [0, 0.02]], 14)
            )
          );
        });
      }
    },
    // Кровать 1,8 × 2,1: рама, матрас, простёганное покрывало, плед, подушки в три ряда.
    bed(M, it) {
      const zb = -it.d / 2,
        zf = it.d / 2 - 0.05,
        hx = 0.88;
      void zf;
      M.mat('woodDark').box(1.72, 0.2, 2.02, 0, 0.12, 0.04);
      for (const x of [-0.82, 0.82])
        for (const z of [-0.9, 1.0])
          M.lathe([[0.022, 0], [0.036, 0.05], [0.03, 0.12]], 10, x, 0, z);
      // изголовье: мягкая стёжка с пуговицами в деревянной раме с пологой дугой
      const W = 1.84,
        top = x => 1.16 + 0.18 * Math.cos(Math.min(1, Math.abs(x) / 0.86) * T) ** 0.8,
        zh = zb + 0.05;
      M.mat('bedSmoke').surface(
        (s, t) => {
          const x = (s - 0.5) * (W - 0.12),
            H = top(x) - 0.05,
            y = 0.28 + t * (H - 0.28),
            e = Math.min(1, Math.min(0.5 - Math.abs(s - 0.5), (1 - t) * 0.5) * 14),
            gx = x / 0.23,
            gy = (y - 0.42) / 0.2,
            a = Math.abs(Math.sin((gx + gy) * T)),
            b = Math.abs(Math.sin((gx - gy) * T));
          return [x, y, zh + 0.01 + 0.055 * Math.sqrt(Math.max(0, e)) * (0.45 + 0.55 * Math.sqrt(Math.min(a, b)))];
        },
        56,
        22,
        W,
        1
      );
      M.mat('bedSmoke').box(W - 0.04, 0.9, 0.05, 0, 0.2, zh - 0.02, 'lrk');
      M.mat('gold').tube(
        [
          [-W / 2 + 0.03, 0.2, zh + 0.012],
          [-W / 2 + 0.03, 0.7, zh + 0.012],
          ...Array.from({ length: 19 }, (_, i) => {
            const x = -W / 2 + 0.03 + ((W - 0.06) * i) / 18;
            return [x, top(x), zh + 0.012];
          }),
          [W / 2 - 0.03, 0.7, zh + 0.012],
          [W / 2 - 0.03, 0.2, zh + 0.012],
        ],
        0.022,
        6
      );
      M.mat('bedSmoke').surface(
        (s, t) => {
          const x = (0.5 - s) * (W - 0.08);
          return [x, 0.2 + t * (top(x) - 0.2), zh - 0.012];
        },
        18,
        4,
        W,
        1
      );
      const z0 = zb + 0.16;
      soft(M.mat('bedSheet'), 1.78, 0.28, 2.02, 0.07, 0, 0.31, z0 + 1.0, 0.012);
      M.mat('bedQuilt');
      cloth(M, hx + 0.015, z0 + 0.62, z0 + 1.96, 0.615, 0.4, { nu: 50, nv: 34, seed: 1 });
      M.mat('bedSheet');
      cloth(M, hx + 0.03, z0 + 0.52, z0 + 0.8, 0.632, 0.3, { nu: 44, nv: 5, foot: false, amp: 0.8, seed: 1 });
      soft(M.mat('bedSheet'), 1.76, 0.05, 0.1, 0.024, 0, 0.594, z0 + 0.54);
      M.mat('bedRose');
      cloth(M, hx + 0.04, z0 + 1.28, z0 + 1.72, 0.636, 0.33, { nu: 46, nv: 7, foot: false, amp: 1.1, seed: 1 });
      const P = (mat, x, z, y, w, h, th, lean, ry = 0) =>
        M.at(x, y, z, ry, () => M.tilt(0, lean, () => pillow(M, mat, w, h, th)));
      for (const s of [-1, 1]) {
        P('bedQuilt', s * 0.43, z0 + 0.13, 0.59, 0.76, 0.62, 0.2, -0.2, 0);
        P('bedSheet', s * 0.42, z0 + 0.32, 0.585, 0.7, 0.44, 0.19, -0.5, s * -0.04);
        P('bedRose', s * 0.3, z0 + 0.5, 0.6, 0.42, 0.4, 0.15, -0.5, s * -0.14);
      }
      P('bedSmoke', 0, z0 + 0.64, 0.61, 0.5, 0.28, 0.14, -0.45);
    },
    nightstand(M, it) {
      const w = it.w,
        d = it.d;
      legs(M, [-0.2, 0.2], [-0.17, 0.17], 0.16, 0.02, 'gold');
      M.mat('wood').box(w - 0.03, 0.03, d - 0.03, 0, 0.16, 0);
      M.box(0.025, 0.4, d - 0.04, -w / 2 + 0.03, 0.18, 0);
      M.box(0.025, 0.4, d - 0.04, w / 2 - 0.03, 0.18, 0);
      M.box(w - 0.06, 0.4, 0.012, 0, 0.18, -d / 2 + 0.03);
      M.box(w - 0.06, 0.17, d - 0.05, 0, 0.41, -0.005, 'bf');
      front(M, 'wood', 0, 0.42, d / 2 - 0.028, w - 0.09, 0.15);
      soft(M.mat('marble'), w, 0.026, d, 0.01, 0, 0.594, 0);
      const n = it.id.endsWith('-n');
      M.at(-0.02, 0.19, 0, 0.1, () => {
        book(M, 'book3', 0.24, 0.035, 0.3);
        M.at(0, 0.035, 0, 0.12, () => book(M, 'book5', 0.22, 0.03, 0.27));
      });
      M.at(n ? -0.06 : 0.06, 0.62, -0.06, 0, () => {
        M.mat('porcelain').lathe(
          [
            [0, 0], [0.055, 0], [0.055, 0.012], [0.03, 0.03], [0.07, 0.1], [0.075, 0.15], [0.03, 0.22], [0.018, 0.25],
            [0, 0.25],
          ],
          18
        );
        M.mat('gold').cyl(0.007, 0.007, 0.14, 6, 0, 0.25, 0);
        lampShade(M, 0.32, 0.165, 0.11, 0.21);
      });
      if (n) M.at(0.13, 0.62, 0.09, 0.4, () => book(M, 'book1', 0.13, 0.025, 0.19));
      else {
        M.mat('crystal').lathe(
          [[0, 0.004], [0.03, 0.004], [0.034, 0.1], [0.031, 0.1], [0.028, 0.012], [0, 0.012]],
          14, -0.13, 0.62, 0.08
        );
        M.mat('gold').lathe([[0, 0], [0.045, 0], [0.05, 0.006], [0, 0.006]], 16, -0.13, 0.616, 0.08);
      }
    },
    bench(M) {
      M.mat('woodDark');
      for (const x of [-0.6, 0.6])
        for (const z of [-1, 1])
          M.tube(
            [[x, 0, z * 0.2], [x, 0.14, z * 0.1], [x, 0.24, 0], [x, 0.36, -z * 0.17]],
            [0.015, 0.019, 0.022, 0.018],
            8
          );
      for (const x of [-0.6, 0.6]) {
        M.at(x, 0.24, 0, T, () =>
          M.tilt(0, T, () =>
            M.mat('gold').lathe([[0, -0.026], [0.024, -0.024], [0.024, 0.024], [0, 0.026]], 12)
          )
        );
      }
      M.mat('woodDark').tube([[-0.6, 0.24, 0], [0, 0.24, 0], [0.6, 0.24, 0]], 0.012, 8);
      M.box(1.34, 0.035, 0.42, 0, 0.35, 0);
      soft(M.mat('bedRose'), 1.38, 0.12, 0.45, 0.045, 0, 0.375, 0, 0.015);
      M.mat('bedSheet').at(0.38, 0, 0, 0, () =>
        M.surface(
          (s, t) => {
            const q = (0.5 - t) * 2,
              a = Math.abs(q),
              z = 0.238 * Math.min(1, a * 1.7) * Math.sign(q),
              y = 0.516 - Math.max(0, a - 0.59) * 0.75 + 0.006 * Math.sin(s * 9);
            return [(s - 0.5) * 0.36, y, z];
          },
          8,
          24,
          0.36,
          0.9
        )
      );
    },
    rug(M, it) {
      const k = M.mat('rugBedroom').batch(),
        a = k.uv.length;
      M.box(it.w, 0.012, it.d, 0, 0, 0, 'lrtkf');
      for (let i = a; i < k.uv.length; i += 2) {
        k.uv[i] /= it.w;
        k.uv[i + 1] /= it.d;
      }
    },
    ruground(M, it) {
      const r = it.w / 2,
        k = M.mat('rugRound').batch(),
        p0 = k.pos.length;
      for (let i = 0; i < 5; i++)
        M.lathe(
          [
            [(r * (i + 1)) / 5, 0.011],
            [(r * i) / 5, 0.0111],
          ],
          34
        );
      M.lathe([[r, 0], [r, 0.011]], 34);
      const n = (k.pos.length - p0) / 3,
        b = p0 / 3;
      for (let i = 0; i < n; i++) {
        k.uv[(b + i) * 2] = 0.5 + (k.pos[p0 + i * 3] - it.x) / it.w;
        k.uv[(b + i) * 2 + 1] = 0.5 + (k.pos[p0 + i * 3 + 2] - it.z) / it.w;
      }
    },
    wardrobe(M, it) {
      const w = it.w,
        h = it.h,
        d = it.d,
        f = d / 2 - 0.05;
      M.mat('bedPaint').box(w - 0.06, 0.12, d - 0.07, 0, 0, -0.01, 'lrf');
      M.box(w - 0.02, h - 0.3, d - 0.05, 0, 0.12, -0.025, 'lrf');
      const prof = [
        [-0.02, 0], [0.012, 0], [0.012, 0.05], [0.03, 0.07], [0.055, 0.12], [0.055, 0.15], [0.075, 0.165],
        [0.075, 0.18],
      ];
      M.molding(
        prof,
        [
          [-w / 2 + 0.075, -d / 2], [-w / 2 + 0.075, d / 2 - 0.075], [w / 2 - 0.075, d / 2 - 0.075],
          [w / 2 - 0.075, -d / 2],
        ],
        h - 0.18,
        false,
        0.5
      );
      M.box(w, 0.002, d, 0, h - 0.002, 0, 't');
      const q = (w - 0.1) / 4;
      for (let i = 0; i < 4; i++) {
        const x = -w / 2 + 0.05 + q * (i + 0.5),
          k = i % 2 ? -1 : 1;
        M.mat('bedPaint').box(q - 0.012, h - 0.72, 0.02, x, 0.5, f + 0.01, 'lrtbf');
        for (const [a, b] of [[0.54, 1.02], [1.08, h - 0.28]])
          panelFrame(M, x - q / 2 + 0.06, a, x + q / 2 - 0.06, b, f + 0.02, 0.03, 0.012);
        M.mat('gold').tube(
          [
            [x + k * (q / 2 - 0.035), 1.0, f + 0.02],
            [x + k * (q / 2 - 0.035), 1.01, f + 0.045],
            [x + k * (q / 2 - 0.035), 1.11, f + 0.045],
            [x + k * (q / 2 - 0.035), 1.12, f + 0.02],
          ],
          0.006,
          6
        );
      }
      for (const s of [-1, 1]) front(M, 'bedPaint', s * (w / 4 - 0.025), 0.16, f, w / 2 - 0.07, 0.31, [-0.28, 0.28]);
      M.mat('wickerBath').at(-0.55, h, -0.02, 0, () => {
        soft(M, 0.62, 0.22, 0.4, 0.03);
        soft(M, 0.64, 0.05, 0.42, 0.02, 0, 0.21, 0);
      });
      M.at(0.62, h, -0.02, 0, () => {
        M.mat('bedSmoke').cyl(0.19, 0.19, 0.2, 18);
        M.cyl(0.2, 0.2, 0.05, 18, 0, 0.17, 0);
      });
    },
    // Комод с выпуклым фасадом из трёх рядов ящиков.
    dresser(M, it) {
      const w = it.w,
        d = it.d,
        f = d / 2 - 0.04;
      legs(M, [-0.68, 0.68], [-0.2, 0.19], 0.14, 0.03, 'bedPaint');
      M.mat('bedPaint').box(w - 0.04, 0.73, d - 0.04, 0, 0.14, -0.02, 'lrkfb');
      M.box(w, 0.03, d - 0.01, 0, 0.13, -0.005);
      soft(M.mat('marble'), w, 0.032, d, 0.012, 0, 0.868, 0);
      for (const [y, h] of [[0.18, 0.25], [0.445, 0.22], [0.68, 0.165]]) {
        if (h < 0.17) for (const s of [-1, 1]) front(M, 'bedPaint', s * 0.355, y, f, 0.69, h, [0]);
        else front(M, 'bedPaint', 0, y, f, 1.4, h, [-0.42, 0.42]);
      }
      M.at(-0.52, 0.9, 0, 0, () => {
        M.mat('cobalt').lathe(
          [
            [0, 0], [0.05, 0], [0.045, 0.015], [0.085, 0.09], [0.09, 0.15], [0.05, 0.22], [0.045, 0.25], [0.06, 0.27],
            [0.052, 0.27], [0, 0.24],
          ],
          18
        );
        const r = seeded(91);
        for (let i = 0; i < 11; i++) {
          const a = i * 2.4,
            q = 0.035 + 0.11 * Math.sqrt(i / 11),
            y = 0.42 - q * 0.7 + r() * 0.05;
          M.mat('hedge').tube(
            [
              [Math.cos(a) * 0.02, 0.22, Math.sin(a) * 0.02],
              [Math.cos(a) * q * 0.6, 0.33, Math.sin(a) * q * 0.6],
              [Math.cos(a) * q, y, Math.sin(a) * q],
            ],
            0.0035,
            4
          );
          M.mat(i % 3 ? 'petalB' : 'bedRose').ball(
            0.036 + r() * 0.012,
            6,
            Math.cos(a) * q,
            y + 0.015,
            Math.sin(a) * q,
            0.8
          );
        }
      });
      M.at(0.34, 0.9, 0.04, 0.25, () => {
        soft(M.mat('wood'), 0.28, 0.12, 0.19, 0.012, 0, 0, 0);
        M.mat('gold').box(0.03, 0.035, 0.006, 0, 0.055, 0.096);
        M.mat('gold').tube([[-0.05, 0.121, 0], [-0.03, 0.142, 0], [0.03, 0.142, 0], [0.05, 0.121, 0]], 0.005, 6);
      });
      M.at(-0.12, 0.9, 0.1, 0.1, () => {
        soft(M.mat('gold'), 0.3, 0.012, 0.18, 0.005, 0, 0, 0);
        M.mat('crystal').lathe(
          [[0, 0], [0.028, 0], [0.034, 0.03], [0.026, 0.065], [0.009, 0.075], [0.009, 0.09], [0, 0.09]],
          12, -0.07, 0.013, -0.01
        );
        M.mat('gold').ball(0.014, 8, -0.07, 0.112, -0.01);
        soft(M.mat('crystal'), 0.045, 0.075, 0.03, 0.006, 0.03, 0.013, 0.02);
        M.mat('gold').cyl(0.009, 0.009, 0.02, 8, 0.03, 0.088, 0.02);
      });
    },
    mirror(M, it) {
      M.at(0, it.h / 2, -0.033, 0, () => framed(M, it.w - 0.18, it.h - 0.18, 'mirror'));
    },
    sea(M, it) {
      M.at(0, it.h / 2, -0.033, 0, () => framed(M, it.w - 0.18, it.h - 0.18, 'artSea'));
    },
    fern(M, it) {
      M.at(0, it.h / 2, -0.03, 0, () => framed(M, it.w - 0.1, it.h - 0.1, 'artFern', 'woodDark', 0.05));
    },
    vanity(M, it) {
      const w = it.w,
        d = it.d;
      legs(M, [-w / 2 + 0.05, w / 2 - 0.05], [-d / 2 + 0.05, d / 2 - 0.05], 0.6, 0.026, 'bedPaint');
      M.mat('bedPaint').box(w - 0.05, 0.13, d - 0.05, 0, 0.6, 0, 'lrkfb');
      soft(M, w, 0.026, d, 0.01, 0, 0.73, 0);
      for (const x of [-0.39, 0.39]) front(M, 'bedPaint', x, 0.612, d / 2 - 0.025, 0.32, 0.105);
      front(M, 'bedPaint', 0, 0.612, d / 2 - 0.025, 0.42, 0.105, []);
      M.at(0, 1.2, -d / 2 + 0.075, 0, () => {
        // овальное зеркало на стойках
        const E = (n, a, b, z) =>
          Array.from({ length: n }, (_, i) => {
            const t = (i / n) * 2 * Math.PI;
            return [Math.sin(t) * a, Math.cos(t) * b, z];
          });
        M.mat('gold').tube(E(28, 0.27, 0.36, 0), 0.017, 7, true);
        M.mat('mirror');
        const b = M.batch(),
          c = M.v(b, [0, 0, 0.004], [0, 0, 1], 0.5, 0.5),
          n = 40,
          ids = E(n, 0.262, 0.352, 0.004).map(p => M.v(b, p, [0, 0, 1], 0.5 + p[0], 0.5 + p[1]));
        for (let i = 0; i < n; i++) b.idx.push(c, ids[(i + 1) % n], ids[i]);
        M.mat('bedPaint').surface(
          (s, t) => {
            const a = s * 2 * Math.PI;
            return [-Math.sin(a) * 0.27 * t, Math.cos(a) * 0.36 * t, -0.012];
          },
          32,
          1
        );
        M.mat('gold');
        for (const s of [-1, 1]) {
          M.tube(
            [[s * 0.32, -0.44, 0], [s * 0.315, -0.2, 0], [s * 0.305, 0.02, 0]],
            [0.014, 0.01, 0.009],
            8
          );
          M.ball(0.017, 10, s * 0.305, 0.03, 0);
          M.tube([[s * 0.305, 0, 0], [s * 0.28, 0, 0], [s * 0.265, 0, 0]], 0.006, 6);
          M.lathe([[0, 0], [0.05, 0], [0.045, 0.012], [0.015, 0.02]], 14, s * 0.32, -0.444, 0);
        }
        M.lathe([[0, 0], [0.02, 0.012], [0.028, 0.04], [0.01, 0.07], [0, 0.085]], 10, 0, 0.37, 0);
      });
      M.at(-0.43, 0.756, 0, 0, () => {
        M.mat('crystal').lathe([[0, 0], [0.03, 0], [0.038, 0.035], [0.02, 0.075], [0.009, 0.085], [0, 0.085]], 12);
        M.mat('gold').ball(0.014, 8, 0, 0.097, 0);
        soft(M.mat('bedRose'), 0.05, 0.05, 0.05, 0.008, 0.1, 0, 0.06);
        soft(M.mat('gold'), 0.054, 0.016, 0.054, 0.005, 0.1, 0.05, 0.06);
      });
      M.at(0.42, 0.756, 0.06, 0.5, () => {
        M.mat('gold').lathe([[0, 0.004], [0.034, 0.004], [0.036, 0.012], [0, 0.018]], 14);
        M.tube(
          [[0, 0.01, 0.03], [0, 0.012, 0.08], [0, 0.01, 0.15]],
          [0.006, 0.008, 0.006],
          6
        );
        M.mat('porcelain').lathe([[0, 0], [0.035, 0], [0.04, 0.03], [0.03, 0.05], [0, 0.056]], 14, 0.02, 0, -0.14);
      });
    },
    stool(M) {
      M.mat('woodDark');
      for (let i = 0; i < 4; i++)
        M.at(0, 0, 0, i * T + 0.785, () =>
          M.lathe([[0.012, 0], [0.017, 0.05], [0.022, 0.32]], 8, 0, 0, 0.17)
        );
      M.mat('gold').lathe([[0.2, 0.3], [0.222, 0.3], [0.222, 0.335], [0.2, 0.335]], 28);
      M.mat('bedRose').lathe(
        [[0.215, 0.33], [0.235, 0.35], [0.24, 0.385], [0.225, 0.42], [0.17, 0.445], [0.08, 0.458], [0, 0.46]],
        28
      );
      M.mat('gold').ball(0.012, 8, 0, 0.46, 0);
    },
    // Кушетка: длинное сиденье, пологая спинка сходит на нет к ногам.
    chaise(M) {
      legs(M, [-0.78, 0.78], [-0.29, 0.29], 0.17, 0.024);
      soft(M.mat('bedRose'), 1.76, 0.17, 0.74, 0.05, 0, 0.16, 0);
      soft(M, 1.6, 0.15, 0.64, 0.06, 0.06, 0.31, 0.04, 0.03);
      const path = s =>
        s < 0.3
          ? [-0.8 + 0.12 * Math.max(0, 1 - s / 0.18) ** 2 * 0, mix(0.34, -0.2, s / 0.3)]
          : s < 0.42
            ? [-0.8 + 0.12 * (1 - Math.cos(((s - 0.3) / 0.12) * T)), -0.2 - 0.12 * Math.sin(((s - 0.3) / 0.12) * T)]
            : [mix(-0.68, 0.72, (s - 0.42) / 0.58), -0.32];
      rail(
        M,
        path,
        s => (s < 0.42 ? 0.86 - 0.16 * sm((0.12 - s) / 0.12) : mix(0.86, 0.46, sm((s - 0.42) / 0.55))),
        0.13,
        0.2,
        34
      );
      for (const [x, z, h] of [[-0.8, 0.34, 0.7], [0.72, -0.32, 0.46]]) {
        M.cyl(0.064, 0.064, h - 0.264, 14, x, 0.2, z, false);
        M.ball(0.064, 14, x, h - 0.066, z);
      }
      M.at(-0.6, 0.44, 0.02, T, () => M.tilt(0, -0.35, () => pillow(M, 'bedQuilt', 0.5, 0.46, 0.17)));
      M.at(-0.44, 0.45, 0.08, T - 0.15, () => M.tilt(0, -0.45, () => pillow(M, 'bedSmoke', 0.4, 0.32, 0.13)));
      M.mat('bedSheet').surface(
        (s, t) => {
          const q = t * 1.05,
            z = Math.min(0.37, -0.24 + q * 0.72),
            over = Math.max(0, q - 0.85);
          return [
            0.38 + (0.5 - s) * 0.5 + 0.02 * Math.sin(t * 7),
            0.502 - 0.045 * sm((q - 0.7) / 0.16) - over * 1.25 + 0.008 * Math.sin(s * 14 + t * 4),
            z + (over ? 0.02 + 0.012 * Math.sin(s * 22) : 0),
          ];
        },
        22,
        18,
        0.5,
        1
      );
    },
    chair(M) {
      legs(M, [-0.24, 0.24], [-0.22, 0.24], 0.17, 0.022);
      M.mat('bedSmoke').lathe([[0, 0.16], [0.34, 0.16], [0.37, 0.19], [0.37, 0.32], [0, 0.32]], 28);
      M.lathe([[0.27, 0.31], [0.305, 0.34], [0.31, 0.4], [0.29, 0.44], [0.2, 0.465], [0, 0.475]], 28, 0, 0, 0.02);
      const a0 = 0.85;
      rail(
        M,
        s => {
          const a = a0 + s * 2 * (Math.PI - a0);
          return [Math.sin(a) * 0.355, Math.cos(a) * 0.355];
        },
        s => 0.6 + 0.24 * sm(1 - Math.abs(s - 0.5) * 2.5),
        0.11,
        0.18,
        30
      );
      for (const s of [-1, 1]) {
        const x = s * Math.sin(a0) * 0.355,
          z = Math.cos(a0) * 0.355;
        M.cyl(0.055, 0.055, 0.365, 12, x, 0.18, z, false);
        M.ball(0.055, 12, x, 0.545, z);
      }
      M.at(0.02, 0.45, -0.12, 0.1, () => M.tilt(0, -0.3, () => pillow(M, 'bedQuilt', 0.42, 0.36, 0.14)));
    },
    sidetable(M) {
      M.mat('marble').lathe([[0, 0.53], [0.235, 0.53], [0.25, 0.54], [0.25, 0.552], [0.24, 0.56], [0, 0.56]], 26);
      M.mat('gold').lathe(
        [[0, 0], [0.15, 0], [0.145, 0.015], [0.03, 0.035], [0.016, 0.08], [0.02, 0.26], [0.014, 0.45], [0.06, 0.53]],
        18
      );
      M.at(-0.06, 0.56, 0.03, 0.5, () => {
        book(M, 'book2', 0.2, 0.03, 0.15);
        M.at(0.01, 0.03, 0, 0.4, () => book(M, 'book4', 0.18, 0.022, 0.13));
      });
      M.at(0.13, 0.56, -0.04, 0, () => {
        M.mat('porcelain').lathe(
          [
            [0, 0], [0.06, 0.006], [0.065, 0.012], [0.03, 0.01], [0.022, 0.012], [0.04, 0.045], [0.042, 0.065],
            [0.038, 0.065], [0.02, 0.02], [0, 0.018],
          ],
          18
        );
      });
    },
    floorlamp(M) {
      M.mat('gold').lathe(
        [
          [0, 0], [0.15, 0], [0.145, 0.018], [0.03, 0.035], [0.012, 0.06], [0.01, 0.7], [0.02, 0.72], [0.01, 0.75],
          [0.009, 1.38],
        ],
        16
      );
      lampShade(M, 1.32, 0.2, 0.13, 0.3);
      M.mat('gold').lathe([[0.004, 1.38], [0.004, 1.63], [0.012, 1.64], [0, 1.655]], 8);
    },
    urn(M) {
      M.mat('marble').box(0.4, 0.07, 0.4);
      M.lathe(
        [
          [0.19, 0.07], [0.19, 0.1], [0.155, 0.12], [0.145, 0.15], [0.13, 0.85], [0.15, 0.87], [0.165, 0.9],
          [0.165, 0.92],
        ],
        18
      );
      M.box(0.36, 0.05, 0.36, 0, 0.92, 0);
      M.at(0, 0.97, 0, 0, () => {
        M.mat('porcelain').lathe(
          [
            [0, 0], [0.075, 0], [0.07, 0.02], [0.03, 0.04], [0.035, 0.07], [0.12, 0.16], [0.14, 0.24], [0.11, 0.31],
            [0.13, 0.34], [0.115, 0.34], [0.09, 0.3], [0, 0.29],
          ],
          16
        );
        const r = seeded(23);
        for (let i = 0; i < 10; i++) {
          const a = i * 2.4,
            q = 0.26 * Math.sqrt((i + 0.5) / 10),
            y = 0.86 - q * 0.95 + r() * 0.08,
            c = Math.cos(a),
            s = Math.sin(a);
          M.mat('hedge').tube(
            [
              [c * 0.03, 0.29, s * 0.03],
              [c * q * 0.55, 0.3 + (y - 0.3) * 0.6, s * q * 0.55],
              [c * q, y, s * q],
            ],
            0.004,
            4
          );
          M.mat(['bedRose', 'petalB', 'petalB'][i % 3]).lathe(
            [[0, -0.03], [0.03, -0.022], [0.05, 0.012], [0.044, 0.028], [0.028, 0.03], [0.02, 0.012], [0, 0.01]],
            6, c * q, y, s * q
          );
        }
        for (let i = 0; i < 9; i++) {
          const a = i * 1.7,
            q = 0.1 + r() * 0.12,
            y = 0.42 + r() * 0.24,
            c = Math.cos(a),
            s = Math.sin(a),
            l = 0.09;
          M.mat('hedge');
          const A = [c * q, y, s * q],
            D = [c * (q + l), y + 0.05, s * (q + l)],
            B = [c * (q + l * 0.5) - s * 0.028, y + 0.045, s * (q + l * 0.5) + c * 0.028],
            C = [c * (q + l * 0.5) + s * 0.028, y + 0.045, s * (q + l * 0.5) - c * 0.028];
          M.tri(A, B, D);
          M.tri(A, D, C);
          M.tri(A, D, B);
          M.tri(A, C, D);
        }
      });
    },
    plant(M) {
      M.mat('porcelain').lathe(
        [[0, 0], [0.16, 0], [0.19, 0.03], [0.24, 0.32], [0.26, 0.35], [0.26, 0.38], [0.225, 0.38], [0.22, 0.34]],
        20
      );
      M.mat('soil').lathe([[0.222, 0.35], [0, 0.352]], 14);
      M.mat('bark').tube(
        [[0, 0.34, 0], [-0.03, 0.75, 0.02], [0.03, 1.1, 0], [0, 1.55, 0.02]],
        [0.026, 0.022, 0.016, 0.009],
        6
      );
      crown(M, 'leafOlive', [0, 1.55, 0], [0.4, 0.5, 0.4], 170, 0.2, 27);
    },
    chandelier(M) {
      M.at(0, 1.25, 0, 0, () => chandelier(M, 0.42, 6, 0.6));
    },
    // Занавеси из общего построителя, но своей ткани: материал подменяется на входе.
    curtains(M) {
      const P = Object.create(M);
      P.mat = id => {
        P.matId = id === 'curtain' ? 'bedSilk' : id;
        return P;
      };
      for (const [x, z, ry] of windowsOf) P.at(x, 0, z, ry, () => curtains(P, 1.3, 2.94));
    },
    panels(M) {
      M.at(0, 0, 0.1, 0, () => {
        dado(M, -12.05, -5.83, []);
        dado(M, -4.57, -3.7, []);
      });
      M.at(0, 0, 8.925, Math.PI, () => dado(M, 3.7, 12.05, [5.9, 9.9]));
      M.at(-12.05, 0, 0, T, () => {
        dado(M, -8.925, -5.5, [-7.1]);
        dado(M, -3.5, -0.1, [-1.9]);
      });
      M.at(-3.7, 0, 0, -T, () => {
        dado(M, 0.1, 3.87, []);
        dado(M, 5.13, 8.925, []);
      });
    },
  },
  lamps: [
    { id: 'bedroom-chandelier', pos: [-7.6, UP + 2.78, 4.5], color: [1, 0.76, 0.48], power: 5.2, r: 0.38 },
    { id: 'bedroom-lamp-n', pos: [-11.59, UP + 1.03, 3.23], color: [1, 0.7, 0.4], power: 1.2, r: 0.06 },
    { id: 'bedroom-lamp-s', pos: [-11.59, UP + 1.03, 5.77], color: [1, 0.7, 0.4], power: 1.2, r: 0.06 },
    { id: 'bedroom-floorlamp', pos: [-4.25, UP + 1.46, 8.35], color: [1, 0.7, 0.4], power: 1.4, r: 0.07 },
  ],
  views: [
    { id: 'bedroom', title: 'Спальня', at: [-5.1, 3.3], look: [-10.6, UP + 1.0, 5.4], sees: 'bed' },
    { id: 'bedroom-window', title: 'Уголок у окна', at: [-8.6, 6.0], look: [-5.0, UP + 0.95, 7.4], sees: 'chaise' },
    {
      id: 'bedroom-bed',
      title: 'От изголовья к двери',
      at: [-11.2, 1.6],
      look: [-5.6, UP + 1.0, 3.7],
      sees: 'dresser',
    },
  ],
  loci: [
    { id: 'bedroom-1', title: 'Комод с зеркалом', at: [-4.1, UP + 1.3, 1.75], view: 'bedroom-bed' },
    { id: 'bedroom-2', title: 'Платяной шкаф', at: [-8.5, UP + 1.5, 0.95], view: 'bedroom' },
    { id: 'bedroom-3', title: 'Изголовье кровати', at: [-11.1, UP + 1.6, 4.5], view: 'bedroom' },
    { id: 'bedroom-4', title: 'Туалетный столик', at: [-7.9, UP + 1.25, 8.2], view: 'bedroom-window' },
    { id: 'bedroom-5', title: 'Кушетка у окна', at: [-5.7, UP + 1.0, 7.6], view: 'bedroom-window' },
  ],
};

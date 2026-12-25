// Вещи хранителей: одежда на плечиках, обувь, книги, банки, багаж, мелочи из ящиков, а также три подставки,
// на которых они лежат (вешалка в прихожей, полка в кухне, выдвинутый ящик стола). Висящая вещь: начало координат —
// крючок плечиков, вещь свисает вниз лицом к +z, ширина по x. Остальные стоят основанием на y = 0, лицом к +z.
//
// Поверхности строятся через Mesher.surface: нормаль — по разностям, лицо — по ∂s × ∂t. Угол сечения a отсчитывается
// от середины переда (+z) к +x; чтобы лицо смотрело наружу при t вниз, угол идёт по убыванию s (см. ring()).
import { Mesher, seeded } from './mesher.js';
const PI = Math.PI,
  T = 2 * PI;
const lerp = (a, b, t) => a + (b - a) * t,
  clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  smooth = t => t * t * (3 - 2 * t),
  spow = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
/** Ширина по высоте: опорные точки [t, значение]. */
const along = (pts, t) => {
  for (let i = 1; i < pts.length; i++)
    if (t <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
  return pts[pts.length - 1][1];
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = a => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
/** Диск (пуговица, заклёпка), лицом по нормали n. */
export function disc(M, p, n, r, h, seg = 10, dome = 0.4) {
  const ry = Math.atan2(n[0], n[2]),
    rx = -Math.asin(clamp(n[1], -1, 1));
  M.at(p[0], p[1], p[2], ry, () =>
    M.tilt(0, PI / 2 + rx, () =>
      M.lathe([[0, -h / 2], [r, -h / 2], [r, h / 2 - h * dome], [r * 0.6, h / 2], [0, h / 2]], seg)
    )
  );
}
/** Плоская накладка (клапан кармана, ярлык) по нормали n: w × h, толщина d, наклон крышки tilt. */
function patch(M, p, n, w, h, d, r = 0.006) {
  const ry = Math.atan2(n[0], n[2]);
  M.at(p[0], p[1], p[2], ry, () => M.rbox(w, h, d, r, 0, -h / 2, 0, 0.002, 2));
}

// ─────────────────────────────────────────────── плечики
function hanger(M, w = 0.42, mat = 'woodDark') {
  M.mat('gold').tube([[0, -0.03, 0], [0, 0.02, 0], [0.012, 0.042, 0], [0.034, 0.04, 0], [0.04, 0.018, 0]], 0.0028, 6);
  M.mat(mat);
  // плечики — плоская доска с изгибом, к концам толще (держат плечо)
  M.surface(
    (s, t) => {
      const x = (s - 0.5) * w,
        q = Math.abs(x) / (w / 2),
        y = -0.045 - 0.045 * q * q,
        a = t * T,
        th = 0.008 + 0.01 * q * q,
        hz = 0.006 + 0.016 * Math.pow(q, 3);
      return [x, y + Math.cos(a) * th, Math.sin(a) * hz];
    },
    20,
    8
  );
  M.mat('gold').ball(0.008, 8, 0, -0.04, 0);
}

// ─────────────────────────────────────────────── одежда
/**
 * Одежда на плечиках. o:
 *  mat, L — длина, widths [[t, ширина]…], depth — толщина на груди, flare — расширение подола вглубь (платья),
 *  drape — сила складок, folds — их число, open — раствор выреза спереди (рад) до tOpen, neck — радиус горловины,
 *  sleeves — доля длины (0 — без), sleeveR — толщина, cuff — материал манжет, collar (mat) — отложной воротник,
 *  stand — стойка, lapel (mat), notch — вырез на лацкане, buttons n / double / btn / btnFrom / btnTo,
 *  pockets (mat клапанов), breast — нагрудный кармашек, belt (mat) / beltAt, bands — стёжка (пуховик), hood (mat),
 *  trim (mat) — кромка подола и манжет, chain — часовая цепочка, ribbon (mat) — бант на талии, waist — шов талии,
 *  lining (mat), seed.
 */
function garment(M, o) {
  const r = seeded(o.seed || 7),
    L = o.L,
    W0 = along(o.widths, 0),
    W = t => along(o.widths, t),
    D0 = o.depth || 0.1,
    D = t => D0 * (1 - 0.45 * smooth(clamp(t * 1.4))) + (o.flare || 0) * t * t,
    tOpen = o.tOpen || 0.36,
    g = t => (o.open ? o.open * Math.max(0, 1 - t / tOpen) : 0),
    p = o.p || 0.62,
    nF = o.folds || 7,
    drape = o.drape == null ? 0.16 : o.drape,
    ph = [r() * T, r() * T, r() * T],
    shY = x => -0.034 - 0.05 * Math.pow(Math.min(1, Math.abs(x) / (W0 / 2)), 1.6),
    hemY = a => -L - 0.012 * Math.sin(2 * a + ph[0]) * drape * 4 - 0.006 * Math.sin(5 * a + ph[1]),
    bands = o.bands || 0;
  /** Точка тела: t сверху вниз, a от переда, off — отступ по нормали (лацканы, пуговицы). */
  const raw = (t0, a) => {
    const t = clamp(t0, 0, 1),
      sx = spow(Math.sin(a), p),
      sz = spow(Math.cos(a), p),
      A = drape * (0.06 + Math.pow(t, 1.4)),
      f = A * (Math.sin(nF * a + ph[2] + t * 2.2) * 0.6 + Math.sin(nF * 1.7 * a + ph[0] - t * 3) * 0.4),
      b = bands ? 0.16 * (Math.pow(Math.abs(Math.sin(PI * bands * t)), 0.6) - 0.55) : 0,
      w = (W(t) / 2) * (1 + f * 0.25 + b * 0.25),
      d = (D(t) / 2) * (1 + f + b),
      x = sx * w,
      top = shY(spow(Math.sin(a), p) * (W0 / 2));
    return [x, lerp(top, hemY(a), t), sz * d];
  };
  const nrm = (t, a) => {
    const e = 1e-3,
      n = unit(cross(sub(raw(t, a - e), raw(t, a + e)), sub(raw(t + e, a), raw(t - e, a))));
    return n;
  };
  const P = (t, a, off = 0) => {
    const q = raw(t, a);
    if (!off) return q;
    const n = nrm(t, a);
    return [q[0] + n[0] * off, q[1] + n[1] * off, q[2] + n[2] * off];
  };
  /** Кольцо по углу: s ∈ [0, 1] → a по убыванию (лицо наружу). */
  const ring = (s, a0, a1) => a1 - s * (a1 - a0);

  hanger(M, Math.min(0.46, W0 + 0.01));
  // подкладка: видна в горловине и в вырезе; лицом внутрь
  M.mat(o.lining || 'lining').surface(
    (s, t) => {
      const tt = t * Math.max(0.45, tOpen + 0.1),
        a = s * T,
        q = raw(tt, a);
      return [q[0] * 0.94, q[1] - 0.004, q[2] * 0.9];
    },
    28,
    10,
    1,
    1
  );
  // тело
  M.mat(o.mat).surface(
    (s, t) => {
      const a = ring(s, g(t), T - g(t));
      return raw(t, a);
    },
    44,
    36,
    W0 * 1.6,
    L
  );
  // плечи с горловиной
  const neck = o.neck || 0.068,
    g0 = g(0),
    neckY = shY(0) + 0.006;
  M.surface(
    (s, u) => {
      const a = ring(s, g0, T - g0),
        q = raw(0, a),
        nx = Math.sin(a) * neck,
        nz = Math.cos(a) * neck * 0.82 - 0.012,
        x = lerp(nx, q[0], u),
        z = lerp(nz, q[2], u),
        y = lerp(neckY, q[1], u) + 0.006 * Math.sin(u * PI);
      return [x, y, z];
    },
    44,
    5,
    W0,
    0.2
  );
  // воротник: отложной (collar) или стойка (stand) — вокруг горловины сзади и до выреза спереди
  if (o.collar || o.stand) {
    const back0 = o.open ? g0 * 0.85 : 0.35,
      prof = o.stand
        ? [[0, 0], [0.002, 0.03], [0.004, 0.035]]
        : [[0, 0], [0.003, 0.028], [0.014, 0.04], [0.036, 0.022], [0.05, -0.012]];
    M.mat(o.collar || o.stand);
    M.surface(
      (s, u) => {
        const a = T - back0 - s * (T - 2 * back0),
          k = clamp(u) * (prof.length - 1),
          i = Math.min(prof.length - 2, Math.floor(k)),
          f = k - i,
          dr = lerp(prof[i][0], prof[i + 1][0], f),
          dy = lerp(prof[i][1], prof[i + 1][1], f),
          rr = neck + 0.004 + dr * (neck / 0.068),
          end = Math.min(1, Math.min(s, 1 - s) / 0.08);
        return [Math.sin(a) * rr, neckY + dy * (neck / 0.068) * (0.5 + 0.5 * end), Math.cos(a) * rr * 0.82 - 0.012];
      },
      36,
      prof.length * 2
    );
  }
  // лацканы: лежат на теле от горловины до точки излома, с вырезом (notch)
  if (o.open && o.lapel !== false) {
    M.mat(o.lapel || o.mat);
    for (const side of [1, -1])
      M.surface(
        (s, u) => {
          const t = s * tOpen,
            wid = (o.lapelW || 0.42) * Math.sin(PI * Math.min(1, s * 1.15 + 0.12)),
            notch = o.notch !== false && s < 0.16 ? 0.45 + 0.55 * smooth(clamp((s - 0.1) / 0.06)) : 1,
            gi = Math.max(g(t), 0.02),
            a = gi + u * wid * notch * (1 - s * 0.85),
            aa = side > 0 ? a : T - a;
          return P(t, aa, 0.005 + 0.004 * (1 - u));
        },
        14,
        5
      );
  }
  // планка застёжки: от точки излома до подола
  if (o.open || o.placket) {
    M.mat(o.mat);
    const t0 = o.open ? tOpen * 0.98 : 0.05;
    M.surface(
      (s, u) => {
        const t = lerp(t0, 0.995, s),
          a = 0.03 + u * 0.07;
        return P(t, a, 0.004 * Math.sin(u * PI) + 0.002);
      },
      24,
      3
    );
  }
  // рукава
  if (o.sleeves) {
    const sl = o.sleeves * L,
      R = o.sleeveR || 0.062;
    for (const sx of [1, -1]) {
      const x0 = sx * (W0 / 2 - 0.016),
        y0 = shY(W0 / 2) + 0.004,
        tEnd = Math.min(1, (sl + 0.05) / L),
        c = t => {
          const xe = sx * (W(tEnd * 0.9) / 2 + R * 0.55),
            k = smooth(clamp(t * 2.5));
          return [
            lerp(x0, xe, k) + sx * 0.008 * Math.sin(t * PI),
            y0 - t * sl,
            0.012 + 0.03 * Math.sin(t * PI * 0.9) * (o.sleeveFwd == null ? 1 : o.sleeveFwd),
          ];
        };
      M.mat(o.mat).surface(
        (s, t) => {
          const a = ring(s, 0, T),
            cap = t < 0.1 ? Math.sqrt(Math.max(0.004, t / 0.1)) : 1,
            wr =
              1 +
              0.05 * Math.sin(t * 23 + ph[1]) * t +
              (bands ? 0.12 * (Math.abs(Math.sin(t * PI * bands * 1.4)) - 0.5) : 0),
            rx = R * (1 - 0.3 * t) * cap * wr,
            rz = R * 1.12 * (1 - 0.28 * t) * cap * wr,
            q = c(t);
          return [q[0] + Math.sin(a) * rx * 0.85, q[1] + (t < 0.1 ? (1 - cap) * R * 0.5 : 0), q[2] + Math.cos(a) * rz];
        },
        16,
        18,
        R * 6,
        sl
      );
      // манжета и внутренность рукава
      const e = c(1),
        rx = R * 0.7 * 0.85 * 1.06,
        rz = R * 1.12 * 0.72 * 1.06;
      M.mat(o.cuff || o.trim || o.mat).surface(
        (s, t) => {
          const a = ring(s, 0, T);
          return [e[0] + Math.sin(a) * rx, e[1] + 0.035 - t * 0.04, e[2] + Math.cos(a) * rz];
        },
        16,
        2
      );
      M.mat(o.lining || 'lining').surface(
        (s, t) => {
          const a = ring(s, 0, T);
          return [e[0] + Math.sin(a) * rx * (1 - t), e[1] - 0.005 + t * 0.03, e[2] + Math.cos(a) * rz * (1 - t)];
        },
        16,
        2
      );
      if (o.cuffBtn) disc(M, [e[0] + sx * rx * 0.9, e[1] + 0.03, e[2] + rz * 0.3], [sx, 0, 0.3], 0.006, 0.003);
    }
  }
  // пуговицы
  const btnAt = (t, a) => {
    const n = nrm(t, a);
    disc(M.mat(o.btn || 'horn'), P(t, a, 0.003), n, o.btnR || 0.0105, 0.005, 12);
  };
  if (o.buttons) {
    const cols = o.double ? [0.2, -0.2] : [o.open ? 0.07 : 0.035],
      t0 = o.btnFrom != null ? o.btnFrom : o.open ? tOpen : 0.1,
      t1 = o.btnTo != null ? o.btnTo : 0.62;
    for (const a of cols)
      for (let i = 0; i < o.buttons; i++)
        btnAt(lerp(t0, t1, o.buttons > 1 ? i / (o.buttons - 1) : 0), a < 0 ? T + a : a);
  }
  // карманы с клапанами и нагрудный
  if (o.pockets) {
    const tp = o.pocketAt || 0.62;
    for (const a of [0.62, T - 0.62]) {
      const n = nrm(tp, a);
      M.mat(o.pockets);
      patch(M, P(tp, a, 0.004), n, o.pocketW || 0.15, 0.055, 0.007);
    }
  }
  if (o.breast) {
    const a = T - 0.48,
      n = nrm(0.3, a);
    M.mat(o.breast);
    patch(M, P(0.3, a, 0.003), n, 0.1, 0.022, 0.005, 0.003);
  }
  // пояс с пряжкой
  if (o.belt) {
    const tb = o.beltAt || 0.4;
    M.mat(o.belt).surface(
      (s, u) => {
        const a = ring(s, 0, T),
          t = tb + (u - 0.5) * 0.045;
        return P(t, a, 0.007 + 0.002 * Math.sin(u * PI));
      },
      40,
      3
    );
    const q = P(tb, 0, 0.012),
      n = nrm(tb, 0);
    M.mat(o.buckle || 'gold').at(q[0], q[1], q[2], Math.atan2(n[0], n[2]), () =>
      M.tube([[-0.025, -0.022, 0], [0.025, -0.022, 0], [0.025, 0.022, 0], [-0.025, 0.022, 0]], 0.004, 5, true)
    );
  }
  // шов талии (платья)
  if (o.waist) {
    M.mat(o.waistMat || o.mat).surface(
      (s, u) => {
        const a = ring(s, 0, T);
        return P(o.waist + (u - 0.5) * 0.012, a, 0.003 * Math.sin(u * PI) + 0.001);
      },
      40,
      2
    );
  }
  // кромка подола
  if (o.trim) {
    M.mat(o.trim).surface(
      (s, u) => {
        const a = ring(s, g(1), T - g(1)),
          t = 0.93 + u * 0.07;
        return P(t, a, 0.008 + 0.005 * Math.sin(u * PI));
      },
      44,
      4
    );
  }
  // капюшон — лежит на спине
  if (o.hood) {
    M.mat(o.hood).surface(
      (s, t) => {
        const x = (s - 0.5) * 0.3 * Math.sin(PI * (0.25 + 0.75 * t)),
          q = raw(t * 0.32, PI),
          bulge = 0.055 * Math.sin(PI * t) * (1 - Math.pow(2 * s - 1, 2));
        return [x, neckY + 0.02 - t * 0.36 * L * 0.85, q[2] - 0.006 - bulge];
      },
      12,
      10
    );
    M.mat(o.hoodLining || o.lining || 'lining').surface(
      (s, t) => {
        const x = (0.5 - s) * 0.3 * Math.sin(PI * (0.25 + 0.75 * t)),
          q = raw(t * 0.32, PI);
        return [x, neckY + 0.02 - t * 0.36 * L * 0.85, q[2] - 0.004];
      },
      12,
      6
    );
  }
  // часовая цепочка
  if (o.chain) {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const k = i / 10,
        a = lerp(0.62, 0.06, k),
        t = lerp(0.42, 0.44, k) + 0.07 * Math.sin(k * PI);
      pts.push(P(t, a, 0.005));
    }
    M.mat('gold').tube(pts, 0.0022, 4);
    const q = P(0.42, 0.62, 0.008);
    M.ball(0.004, 6, q[0], q[1], q[2]);
  }
  if (o.ribbon) {
    const q = P(o.waist || 0.3, 0, 0.01),
      n = nrm(o.waist || 0.3, 0);
    M.mat(o.ribbon).at(q[0], q[1], q[2], Math.atan2(n[0], n[2]), () => {
      M.ball(0.012, 8, 0, 0, 0, 0.7);
      for (const sx of [-1, 1]) {
        M.tube([[0, 0, 0], [sx * 0.03, 0.018, 0.004], [sx * 0.045, 0.002, 0.002], [0, 0, 0]], 0.006, 6);
        M.tube([[0, 0, 0], [sx * 0.012, -0.05, 0.004], [sx * 0.02, -0.1, 0.0]], 0.005, 5);
      }
    });
  }
}

// ─────────────────────────────────────────────── вязаное, сложенное
function folded(M, mat, w = 0.34, d = 0.3, layers = 3, seed = 3) {
  const r = seeded(seed),
    h = 0.03;
  for (let i = 0; i < layers; i++) {
    const ww = w - i * 0.012 - r() * 0.006,
      dd = d - i * 0.01;
    M.mat(mat).rbox(ww, h, dd, 0.014, (r() - 0.5) * 0.006, i * (h - 0.004), (r() - 0.5) * 0.004, 0.006, 3);
  }
  const top = layers * (h - 0.004) + 0.002;
  // сложенные рукава крест-накрест и горловина в резинку
  M.mat(mat).tube([[-w * 0.4, top, d * 0.35], [0, top + 0.006, 0.02], [w * 0.38, top, -d * 0.36]], 0.013, 8);
  M.tube([[w * 0.4, top - 0.002, d * 0.32], [0, top + 0.004, 0.0], [-w * 0.36, top - 0.002, -d * 0.35]], 0.012, 8);
  M.tube(
    Array.from({ length: 13 }, (_, i) => {
      const a = PI * (i / 12);
      return [Math.cos(a) * 0.07, top + 0.004, -d / 2 + 0.03 + Math.sin(a) * 0.05];
    }),
    0.008,
    6
  );
  // резинка внизу переда
  M.rbox(w - 0.02, h * 0.7, 0.03, 0.01, 0, top - h * 1.2, d / 2 - 0.012, 0.004, 2);
  M.mat('horn');
  for (let i = 0; i < 4; i++) disc(M, [-0.075 + i * 0.05, top - h * 0.35, d / 2 + 0.002], [0, 0, 1], 0.007, 0.004);
}

// ─────────────────────────────────────────────── обувь
/**
 * Туфля по колодке: сечения вдоль длины t (0 — пятка, 1 — носок), угол φ по сечению от внутреннего края подошвы через верх
 * к внешнему. o: len, w — ширина в пучках, H(t) — высота колодки, top(t) — высота линии выреза (до tv), tv — начало
 * закрытого носка, heel — подъём пятки (каблук), sole — толщина подошвы, solem / insole / toe / tongue / laces.
 */
function shoe(M, mat, o, sx = 0, mirror = 1) {
  const len = o.len,
    w = o.w || 0.088,
    heel = o.heel || 0,
    sole = o.sole || 0.01,
    tv = o.vamp || 0.5,
    H = o.H || (t => 0.07 * (1 - 0.55 * Math.pow(Math.max(0, t - 0.45) / 0.55, 1.3))),
    top = o.top || (t => H(t) * 0.6),
    tip = t => (t > 0.88 ? Math.sqrt(Math.max(0.0004, 1 - Math.pow((t - 0.88) / 0.12, 2))) : 1),
    back = t => (t < 0.07 ? Math.sqrt(Math.max(0.0004, 1 - Math.pow((0.07 - t) / 0.07, 2))) : 1),
    b = t => {
      const q = clamp(t);
      // пятка круглая, к пучкам шире, носок — овал, сходится в точку
      return (
        (w / 2) *
        tip(q) *
        back(q) *
        (q < 0.65 ? 0.8 + 0.2 * smooth(q / 0.65) : 1 - 0.2 * Math.pow((q - 0.65) / 0.35, 2))
      );
    },
    Hk = t => H(clamp(t)) * Math.pow(tip(clamp(t)), 0.7),
    P = o.P || (() => 0.75),
    sway = t => mirror * 0.01 * Math.sin(PI * clamp(t)) * clamp((t - 0.3) * 2),
    lift = t => heel * (1 - smooth(clamp((t - 0.1) / 0.55))),
    z = t => -len / 2 + clamp(t) * len,
    sec = (t, f, k = 1) => {
      const bb = b(t) * k,
        hh = Hk(t) * k,
        sn = Math.max(0, Math.sin(f));
      return [sway(t) - Math.cos(f) * bb * (1 - 0.1 * sn), lift(t) + Math.pow(sn, P(t)) * hh, z(t)];
    },
    fmax = t => {
      if (t >= tv) return PI / 2;
      // линия выреза плавно поднимается к своду носка — без ступеньки
      const r = lerp(clamp(top(t) / H(t), 0.02, 0.999), 0.999, smooth(clamp((t - (tv - 0.16)) / 0.16)));
      return Math.asin(Math.pow(r, 1 / P(t)));
    };
  M.at(sx, 0, 0, 0, () => {
    // подошва: бортик, низ; каблук
    const rim = (t, sd) => [sway(t) + sd * b(t) * 1.07, lift(t), z(t)];
    M.mat(o.solem || 'leatherBlack');
    for (const sd of [-1, 1])
      M.surface(
        (u, v) => {
          const t = 0.002 + u * 0.996,
            p = rim(t, sd);
          return [p[0], p[1] - v * sole, p[2]];
        },
        28,
        1
      );
    for (const t of [0.002, 0.998])
      M.surface(
        (u, v) => {
          const p = rim(t, u * 2 - 1);
          return [p[0], p[1] - v * sole, p[2]];
        },
        4,
        1
      );
    M.surface(
      (u, v) => {
        const t = 0.002 + v * 0.996,
          p = rim(t, u * 2 - 1);
        return [p[0], p[1] - sole, p[2]];
      },
      6,
      28
    );
    if (heel) {
      const hz = z(0.1),
        y0 = lift(0.1) - sole;
      M.mat(o.heelMat || o.solem || 'leatherBlack').surface(
        (u, v) => {
          const a = u * T,
            sc = o.stiletto ? lerp(1, 0.25, smooth(v)) : lerp(1, 0.8, v);
          return [
            sway(0.1) + Math.sin(a) * b(0.1) * 0.7 * sc,
            lerp(y0, 0.004, v),
            hz - (o.stiletto ? 0.012 * v : 0) + Math.cos(a) * 0.03 * sc,
          ];
        },
        16,
        5
      );
      M.mat('leatherBlack').cyl(
        o.stiletto ? 0.007 : 0.024,
        o.stiletto ? 0.007 : 0.024,
        0.005,
        10,
        sway(0.1),
        0,
        hz - (o.stiletto ? 0.012 : 0)
      );
    }
    // стелька
    M.mat(o.insole || 'leather').surface(
      (u, v) => {
        const t = 0.01 + v * 0.95,
          p = rim(t, (u * 2 - 1) * 0.9);
        return [p[0], p[1] + 0.003, p[2]];
      },
      6,
      20
    );
    // верх: в открытой части — две боковины до линии выреза, дальше — свод
    M.mat(mat);
    for (const sd of [0, 1])
      M.surface(
        (u, v) => {
          const t = v * tv,
            f = u * fmax(t);
          return sec(t, sd ? PI - f : f);
        },
        6,
        20,
        0.1,
        0.2
      );
    M.surface(
      (u, v) => {
        const t = tv + v * (0.999 - tv);
        return sec(t, u * PI);
      },
      14,
      14,
      0.2,
      0.2
    );
    // кант по линии выреза и подкладка изнутри
    M.mat(o.edge || mat);
    for (const sd of [0, 1])
      M.tube(
        Array.from({ length: 13 }, (_, i) => {
          const t = (i / 12) * tv,
            f = fmax(t);
          return sec(t, sd ? PI - f : f);
        }),
        0.0025,
        4
      );
    M.mat(o.lining || 'leather');
    for (const sd of [0, 1])
      M.surface(
        (u, v) => {
          const t = v * tv * 0.99,
            f = u * fmax(t) * 0.98;
          return sec(t, sd ? PI - f : f, 0.93);
        },
        4,
        12
      );
    if (o.toe)
      M.mat(o.toe).surface(
        (u, v) => {
          const t = 0.86 + v * 0.138;
          return sec(t, u * PI, 1.035);
        },
        12,
        5
      );
    if (o.tongue) {
      M.mat(o.tongueMat || mat).surface(
        (u, v) => {
          const t = lerp(tv + 0.03, tv * 0.35, v),
            p = sec(t, PI / 2),
            x = (u - 0.5) * b(t) * 1.1;
          return [
            p[0] + x,
            lift(t) + Math.max(H(t) * 0.95, top(t) + 0.012) + v * 0.012 - Math.pow((u - 0.5) * 2, 2) * 0.008,
            p[2],
          ];
        },
        6,
        8
      );
    }
    if (o.laces) {
      for (let i = 0; i < o.lacesN; i++) {
        const t = tv - 0.01 - i * ((tv * 0.55) / o.lacesN),
          f = fmax(t) * 0.97,
          a = sec(t, f),
          c = sec(t, PI - f),
          y = Math.max(a[1], c[1]) + 0.006;
        M.mat(o.laces).tube([a, [(a[0] + c[0]) / 2, y + 0.004, a[2] - 0.004], c], 0.0024, 4);
        M.mat('tin');
        for (const p of [a, c]) M.ball(0.004, 6, p[0], p[1], p[2], 0.6);
      }
    }
  });
}
/** Голенище (сапоги, ботинки): над пяткой, из колодки вверх. */
function shaft(M, mat, len, hgt, rx = 0.043, rz = 0.055, sx = 0, rim = null, y0 = 0.05) {
  M.at(sx, 0, 0, 0, () => {
    const cz = -len / 2 + len * 0.2;
    M.mat(mat).surface(
      (u, v) => {
        const a = u * T,
          y = y0 + v * hgt,
          k = 1 + 0.1 * v + 0.025 * Math.sin(v * 11) * v;
        return [Math.sin(a) * rx * k, y, cz + Math.cos(a) * rz * k - 0.012 * v];
      },
      20,
      10,
      0.35,
      hgt
    );
    M.mat(rim || 'lining').surface(
      (u, v) => {
        const a = u * T,
          k = (1.1 + 0.01) * (1 - 0.05 * v);
        return [Math.sin(a) * rx * k, y0 + hgt - v * 0.05, cz + Math.cos(a) * rz * k - 0.012];
      },
      20,
      2
    );
  });
}

// ─────────────────────────────────────────────── книга
/** Книга стоит на нижнем обрезе, корешок к +z, толщина по x. */
function book(M, o = {}) {
  const w = o.w || 0.04,
    h = o.h || 0.24,
    d = o.d || 0.17,
    bt = 0.0035,
    over = 0.003,
    cover = (o.cover || 'book1').replace(/^book(\d)$/, 'cover$1'),
    old = o.bands !== false && (o.old || cover === 'cover1' || cover === 'leather');
  // блок страниц
  M.mat('pages').surface(
    (s, t) => {
      const x = (s - 0.5) * (w - 2 * bt),
        z = d / 2 - bt - 0.004 - (d - 2 * bt - over) * t - 0.004 * Math.pow((s - 0.5) * 2, 2) * (1 - t);
      return [x, over, z];
    },
    6,
    6
  );
  M.box(w - 2 * bt - 0.001, h - 2 * over, d - bt - over - 0.004, 0, over, -over / 2 + 0.002 - bt / 2);
  M.mat(cover);
  // крышки
  for (const sx of [-1, 1]) M.rbox(bt, h, d - 0.002, 0.0012, sx * (w / 2 - bt / 2), 0, -0.001, 0, 2);
  // корешок — полукруглый
  M.surface(
    (s, t) => {
      const a = PI / 2 - s * PI,
        y = t * h;
      return [Math.sin(a) * (w / 2), y, d / 2 - 0.006 + Math.cos(a) * 0.009];
    },
    10,
    old ? 24 : 2,
    w * 1.6,
    h
  );
  for (const y of [0, h])
    M.surface(
      (s, t) => {
        const a = PI / 2 - s * PI;
        return [Math.sin(a) * (w / 2) * (1 - t), y, d / 2 - 0.006 + Math.cos(a) * 0.009 * (1 - t)];
      },
      8,
      1
    );
  // бинты на старых корешках, золото, ярлык
  if (old)
    for (const k of [0.16, 0.36, 0.56, 0.76])
      M.mat(cover).tube(
        Array.from({ length: 9 }, (_, i) => {
          const a = PI / 2 - (i / 8) * PI;
          return [Math.sin(a) * (w / 2 + 0.001), h * k, d / 2 - 0.006 + Math.cos(a) * 0.0105];
        }),
        0.0022,
        4
      );
  M.mat(o.label || 'gold');
  for (const k of old ? [0.43, 0.49] : [0.8, 0.86, 0.12])
    M.surface(
      (s, t) => {
        const a = PI / 2 - (0.12 + s * 0.76) * PI;
        return [
          Math.sin(a) * (w / 2 + 0.0006),
          h * k + t * (old ? 0.022 : 0.006),
          d / 2 - 0.006 + Math.cos(a) * 0.0097,
        ];
      },
      6,
      1
    );
  if (o.mark) M.mat(o.mark).box(0.006, 0.07, 0.0015, (w / 2) * 0.2, h - 0.035, -d / 2 + 0.03);
  if (o.leaf) M.mat('leafOlive').box(0.026, 0.03, 0.001, 0.0, h - 0.004, 0.0);
}

// ─────────────────────────────────────────────── банка
function jar(M, o = {}) {
  const r = o.r || 0.045,
    h = o.h || 0.13,
    lvl = o.level || 0.8,
    rd = seeded(o.seed || Math.round(r * 1e4 + h * 1e3));
  const prof = [
    [0, 0.002], [r * 0.9, 0], [r, 0.008], [r, h * 0.78], [r * 0.94, h * 0.86], [r * 0.74, h * 0.9], [r * 0.74, h],
    [0, h],
  ];
  // содержимое: жидкость/масса и плавающие ягоды, кусочки
  const fh = h * lvl * 0.86;
  M.mat(o.fill || 'orange').lathe(
    [[0, 0.004], [r * 0.93, 0.006], [r * 0.95, fh - 0.004], [r * 0.9, fh], [0, fh + 0.002]],
    20
  );
  if (o.bits)
    for (let i = 0; i < 26; i++) {
      const a = rd() * T,
        rr = (r - 0.012) * Math.sqrt(0.55 + 0.45 * rd()),
        y = 0.012 + rd() * (fh - 0.02);
      M.mat(o.bits).ball(o.bitR || 0.009, 7, Math.cos(a) * rr, y, Math.sin(a) * rr);
    }
  M.mat('glass').lathe(prof, 22);
  // резьба горлышка
  M.mat('glass');
  for (let i = 0; i < 3; i++) M.cyl(r * 0.77, r * 0.77, 0.002, 22, 0, h * 0.93 + i * 0.006, 0, false);
  // крышка: жесть с рёбрами или ткань под шпагатом
  if (o.cloth) {
    M.mat(o.cloth).surface(
      (s, t) => {
        const a = T - s * T,
          wav = 0.006 * Math.sin(a * 7 + rd() * 0.01),
          rr = t < 0.5 ? r * 0.85 * (t * 2) : lerp(r * 0.85, r * 0.98 + wav, (t - 0.5) * 2),
          y = t < 0.5 ? h + 0.008 - t * 0.008 : h + 0.004 - (t - 0.5) * 2 * (0.035 + wav * 2);
        return [Math.cos(a) * rr, y, Math.sin(a) * rr];
      },
      28,
      8
    );
    M.mat('rope').tube(
      Array.from({ length: 25 }, (_, i) => {
        const a = (i / 24) * T;
        return [Math.cos(a) * r * 0.8, h * 0.95, Math.sin(a) * r * 0.8];
      }),
      0.0022,
      4
    );
  } else {
    M.mat(o.lid || 'tin').lathe(
      [[r * 0.8, h * 0.92], [r * 0.82, h * 0.93], [r * 0.82, h + 0.012], [r * 0.7, h + 0.016], [0, h + 0.017]],
      22
    );
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * T;
      M.box(0.002, 0.016, 0.002, Math.cos(a) * r * 0.83, h * 0.935, Math.sin(a) * r * 0.83);
    }
  }
  // ярлык — бумажная полоса по выпуклости, с подписью
  M.mat(o.labelMat || 'paper').surface(
    (s, t) => {
      const a = -0.9 + s * 1.8,
        aa = PI / 2 - a;
      return [Math.cos(aa) * (r + 0.0012), h * 0.3 + t * h * 0.28, Math.sin(aa) * (r + 0.0012)];
    },
    10,
    1
  );
  M.mat('ink');
  for (let i = 0; i < 2; i++)
    M.surface(
      (s, t) => {
        const a = -0.55 + s * (1.1 - i * 0.4),
          aa = PI / 2 - a;
        return [Math.cos(aa) * (r + 0.0016), h * (0.42 - i * 0.07) + t * 0.006, Math.sin(aa) * (r + 0.0016)];
      },
      6,
      1
    );
}

// ─────────────────────────────────────────────── ремни, пряжки
function strap(M, mat, pts, w = 0.02, th = 0.004) {
  // ремень — лента вдоль ломаной в плоскости, повёрнутой к +z
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i],
      b = pts[i + 1],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      l = Math.hypot(dx, dy, dz);
    M.mat(mat).at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(dx, dz) + PI / 2, () =>
      M.tilt(2, Math.atan2(dy, Math.hypot(dx, dz)), () => M.box(l + 0.002, th, w, 0, -th / 2, 0))
    );
  }
}
function buckle(M, p, ry = 0, w = 0.024, mat = 'gold') {
  M.mat(mat).at(p[0], p[1], p[2], ry, () =>
    M.tube([[-w / 2, -w * 0.6, 0], [w / 2, -w * 0.6, 0], [w / 2, w * 0.6, 0], [-w / 2, w * 0.6, 0]], 0.0025, 5, true)
  );
}

const B = {
  // ── одежда (у каждой своя «ткань», двусторонняя — изнанка видна в вырезах)
  frock: M =>
    garment(M, {
      seed: 11,
      mat: 'frockBlack',
      L: 0.98,
      widths: [[0, 0.44], [0.3, 0.37], [0.42, 0.4], [1, 0.48]],
      depth: 0.11,
      open: 0.55,
      tOpen: 0.3,
      sleeves: 0.62,
      collar: 'frockBlack',
      lapel: 'silkBlack',
      lapelW: 0.5,
      buttons: 3,
      btnFrom: 0.31,
      btnTo: 0.44,
      btn: 'silkBlack',
      lining: 'liningRed',
      pockets: false,
      breast: 'frockBlack',
      drape: 0.12,
      cuffBtn: true,
    }),
  waistcoat: M =>
    garment(M, {
      seed: 12,
      mat: 'waistcoatGreen',
      L: 0.58,
      widths: [[0, 0.37], [0.6, 0.34], [1, 0.36]],
      depth: 0.1,
      open: 0.5,
      tOpen: 0.3,
      lapel: false,
      buttons: 6,
      btnFrom: 0.31,
      btnTo: 0.88,
      btnR: 0.008,
      btn: 'gold',
      chain: true,
      lining: 'liningRed',
      drape: 0.05,
      pockets: 'waistcoatGreen',
      pocketAt: 0.7,
      pocketW: 0.1,
    }),
  childCoat: M =>
    garment(M, {
      seed: 13,
      mat: 'childBlue',
      L: 0.56,
      widths: [[0, 0.28], [0.4, 0.3], [1, 0.38]],
      depth: 0.08,
      sleeves: 0.62,
      sleeveR: 0.048,
      neck: 0.05,
      collar: 'velvetRed',
      buttons: 4,
      double: true,
      btnFrom: 0.12,
      btnTo: 0.6,
      btn: 'ivory',
      placket: true,
      pockets: 'childBlue',
      pocketW: 0.09,
      drape: 0.1,
    }),
  greatcoat: M =>
    garment(M, {
      seed: 14,
      mat: 'khaki',
      L: 1.3,
      widths: [[0, 0.48], [0.33, 0.42], [1, 0.6]],
      depth: 0.13,
      flare: 0.06,
      sleeves: 0.5,
      sleeveR: 0.068,
      collar: 'khaki',
      buttons: 5,
      double: true,
      btnFrom: 0.1,
      btnTo: 0.38,
      btn: 'brassBtn',
      btnR: 0.012,
      belt: 'leather',
      beltAt: 0.36,
      pockets: 'khaki',
      pocketAt: 0.5,
      placket: true,
      drape: 0.2,
      folds: 6,
    }),
  gown: M =>
    garment(M, {
      seed: 15,
      mat: 'velvetNavy',
      L: 1.38,
      widths: [[0, 0.34], [0.22, 0.26], [0.3, 0.3], [1, 0.7]],
      depth: 0.09,
      flare: 0.22,
      neck: 0.085,
      sleeves: 0.14,
      sleeveR: 0.07,
      ribbon: 'silkIvory',
      waist: 0.25,
      drape: 0.26,
      folds: 9,
      lining: 'liningNavy',
    }),
  astrakhanCoat: M =>
    garment(M, {
      seed: 16,
      mat: 'coatPlum',
      L: 1.12,
      widths: [[0, 0.42], [0.3, 0.36], [1, 0.54]],
      depth: 0.12,
      flare: 0.04,
      sleeves: 0.55,
      collar: 'astrakhan',
      cuff: 'astrakhan',
      buttons: 3,
      btnFrom: 0.12,
      btnTo: 0.42,
      btn: 'horn',
      btnR: 0.014,
      trim: 'astrakhan',
      placket: true,
      drape: 0.18,
    }),
  tweed: M =>
    garment(M, {
      seed: 17,
      mat: 'tweed',
      L: 0.78,
      widths: [[0, 0.46], [0.45, 0.41], [1, 0.45]],
      depth: 0.11,
      open: 0.5,
      tOpen: 0.42,
      sleeves: 0.78,
      collar: 'tweed',
      lapel: 'tweed',
      buttons: 2,
      btnFrom: 0.44,
      btnTo: 0.56,
      btn: 'leatherBtn',
      pockets: 'tweed',
      breast: 'tweed',
      cuffBtn: true,
      lining: 'liningGold',
      drape: 0.1,
    }),
  mac: M =>
    garment(M, {
      seed: 18,
      mat: 'macTan',
      L: 1.16,
      widths: [[0, 0.47], [0.38, 0.42], [1, 0.58]],
      depth: 0.12,
      flare: 0.05,
      open: 0.42,
      tOpen: 0.2,
      sleeves: 0.55,
      collar: 'macTan',
      lapel: 'macTan',
      lapelW: 0.62,
      notch: false,
      buttons: 4,
      double: true,
      btnFrom: 0.22,
      btnTo: 0.42,
      btn: 'horn',
      belt: 'macTan',
      buckle: 'leatherBtn',
      beltAt: 0.38,
      pockets: 'macTan',
      lining: 'liningCheck',
      drape: 0.2,
    }),
  ninaCoat: M =>
    garment(M, {
      seed: 19,
      mat: 'coatGrey',
      L: 1.02,
      widths: [[0, 0.4], [0.34, 0.35], [1, 0.5]],
      depth: 0.1,
      flare: 0.04,
      sleeves: 0.58,
      sleeveR: 0.056,
      collar: 'coatGrey',
      buttons: 3,
      btnFrom: 0.1,
      btnTo: 0.4,
      btn: 'ebonyBtn',
      btnR: 0.013,
      placket: true,
      pockets: 'coatGrey',
      drape: 0.16,
    }),
  chintz: M =>
    garment(M, {
      seed: 20,
      mat: 'chintz',
      L: 1.08,
      widths: [[0, 0.34], [0.24, 0.27], [0.31, 0.3], [1, 0.58]],
      depth: 0.08,
      flare: 0.14,
      neck: 0.075,
      sleeves: 0.14,
      sleeveR: 0.06,
      belt: 'chintz',
      buckle: 'chintz',
      beltAt: 0.27,
      buttons: 5,
      btnFrom: 0.06,
      btnTo: 0.24,
      btnR: 0.007,
      btn: 'ivory',
      collar: 'linen',
      drape: 0.24,
      folds: 9,
      lining: 'linen',
    }),
  workJacket: M =>
    garment(M, {
      seed: 21,
      mat: 'workBlue',
      L: 0.74,
      widths: [[0, 0.5], [0.5, 0.48], [1, 0.48]],
      depth: 0.12,
      sleeves: 0.8,
      sleeveR: 0.066,
      collar: 'workBlue',
      buttons: 5,
      btnFrom: 0.08,
      btnTo: 0.8,
      btn: 'tin',
      placket: true,
      pockets: 'workBlue',
      pocketAt: 0.32,
      pocketW: 0.12,
      trim: 'workBlue',
      drape: 0.1,
    }),
  windbreaker: M =>
    garment(M, {
      seed: 22,
      mat: 'nylonTeal',
      L: 0.7,
      widths: [[0, 0.5], [0.6, 0.5], [1, 0.46]],
      depth: 0.13,
      sleeves: 0.82,
      sleeveR: 0.07,
      stand: 'nylonTeal',
      trim: 'ribGrey',
      cuff: 'ribGrey',
      hood: 'nylonTeal',
      placket: true,
      pockets: 'nylonTeal',
      pocketAt: 0.66,
      lining: 'liningGrey',
      drape: 0.14,
      zip: true,
    }),
  puffer: M =>
    garment(M, {
      seed: 23,
      mat: 'downNavy',
      L: 0.92,
      widths: [[0, 0.46], [0.5, 0.47], [1, 0.48]],
      depth: 0.16,
      sleeves: 0.66,
      sleeveR: 0.074,
      bands: 7,
      stand: 'downNavy',
      hood: 'downNavy',
      placket: true,
      lining: 'liningGrey',
      drape: 0.06,
    }),
  quiltVest: M =>
    garment(M, {
      seed: 24,
      mat: 'quilt',
      L: 0.6,
      widths: [[0, 0.4], [1, 0.42]],
      depth: 0.12,
      stand: 'quiltCord',
      buttons: 5,
      btnFrom: 0.08,
      btnTo: 0.82,
      btn: 'tin',
      placket: true,
      trim: 'quiltCord',
      pockets: 'quilt',
      pocketAt: 0.7,
      lining: 'liningCheck',
      drape: 0.05,
    }),
  visitorCoat: M =>
    garment(M, {
      seed: 25,
      mat: 'visitorWool',
      L: 1.0,
      widths: [[0, 0.46], [0.4, 0.42], [1, 0.5]],
      depth: 0.12,
      open: 0.46,
      tOpen: 0.3,
      sleeves: 0.6,
      collar: 'visitorWool',
      lapel: 'visitorWool',
      buttons: 3,
      btnFrom: 0.32,
      btnTo: 0.6,
      btn: 'horn',
      btnR: 0.013,
      pockets: 'visitorWool',
      breast: 'visitorWool',
      lining: 'liningGrey',
      drape: 0.16,
    }),
  cardigan: M => folded(M, 'knitOat', 0.34, 0.3, 3, 5),
  ninaKnit: M => folded(M, 'knitMoss', 0.32, 0.28, 3, 9),
  // ── обувь: пара, левая и правая
  pumps: M => {
    const o = {
      len: 0.235,
      w: 0.074,
      heel: 0.07,
      sole: 0.005,
      vamp: 0.66,
      stiletto: true,
      solem: 'leatherBlack',
      insole: 'leather',
      lining: 'leather',
      H: t => 0.058 * (1 - 0.68 * Math.pow(Math.max(0, t - 0.42) / 0.58, 1.1)),
      top: t => 0.058 * (t < 0.12 ? 0.82 : lerp(0.82, 0.3, smooth(clamp((t - 0.12) / 0.3)))),
    };
    shoe(M, 'patentBlack', o, -0.05, -1);
    M.at(0.05, 0, 0.014, -0.1, () => shoe(M, 'patentBlack', o, 0, 1));
  },
  sneakers: M => {
    const o = {
      len: 0.27,
      w: 0.1,
      sole: 0.024,
      vamp: 0.62,
      solem: 'rubberWhite',
      toe: 'rubberWhite',
      edge: 'rubberWhite',
      tongue: true,
      laces: 'cotton',
      lacesN: 5,
      lining: 'cotton',
      insole: 'cotton',
      H: t => 0.082 * (1 - 0.5 * Math.pow(Math.max(0, t - 0.45) / 0.55, 1.2)),
      top: t => 0.082 * (t < 0.15 ? 0.95 : lerp(0.95, 0.72, smooth(clamp((t - 0.15) / 0.25)))),
    };
    shoe(M, 'canvasCoral', o, -0.06, -1);
    M.at(0.062, 0, -0.012, 0.07, () => shoe(M, 'canvasCoral', o, 0, 1));
  },
  wellies: M => {
    const o = {
      len: 0.29,
      w: 0.104,
      sole: 0.02,
      vamp: 0.32,
      solem: 'rubberBlack',
      insole: 'rubberBlack',
      lining: 'rubberBlack',
      H: t => 0.09 * (1 - 0.45 * Math.pow(Math.max(0, t - 0.45) / 0.55, 1.2)),
      top: t => 0.085,
    };
    for (const [sx, m] of [[-0.066, -1], [0.066, 1]]) {
      shoe(M, 'rubberGreen', o, sx, m);
      shaft(M, 'rubberGreen', 0.29, 0.31, 0.048, 0.06, sx, 'rubberBlack', 0.04);
    }
  },
  workBoot: M => {
    // рабочий ботинок: колодка у пятки высокая — сама образует голенище до щиколотки; шнуровка по подъёму
    const H = t =>
        lerp(0.165, 0.092, smooth(clamp((t - 0.22) / 0.3))) * (1 - 0.45 * Math.pow(Math.max(0, t - 0.55) / 0.45, 1.2)),
      o = {
        len: 0.29,
        w: 0.108,
        sole: 0.03,
        vamp: 0.6,
        solem: 'rubberBlack',
        toe: 'leatherDark',
        edge: 'leatherDark',
        tongue: true,
        tongueMat: 'leatherDark',
        laces: 'rope',
        lacesN: 6,
        lining: 'leatherDark',
        H,
        P: t => lerp(0.28, 0.7, smooth(clamp((t - 0.2) / 0.35))),
        top: t => (t < 0.2 ? H(t) * 0.97 : H(t) - 0.014),
      };
    shoe(M, 'leatherBoot', o, 0, 1);
    M.mat('soil').ball(0.02, 7, 0.025, 0.04, 0.11, 0.45);
  },
  scarfHook: M => {
    M.mat('iron').rbox(0.03, 0.05, 0.008, 0.003, 0, -0.025, 0);
    M.tube([[0, 0.0, 0.004], [0, -0.004, 0.035], [0, 0.014, 0.05]], 0.0045, 6);
    // вязаный шарф: две ленты с бахромой
    M.mat('scarfMaroon');
    for (const [x0, y1, sgn] of [[-0.03, -0.66, -1], [0.035, -0.58, 1]]) {
      M.surface(
        (s, t) => {
          const y = lerp(0.004, y1, t),
            x = x0 + sgn * 0.02 * t + (s - 0.5) * 0.11 * (1 - 0.1 * t),
            z = 0.04 + 0.01 * Math.sin(t * 5 + s * 2) + (s - 0.5) * 0.012 * sgn;
          return [x, y, z];
        },
        6,
        16,
        0.11,
        0.6
      );
      for (let i = 0; i < 9; i++)
        M.tube(
          [
            [x0 + sgn * 0.02 + (i / 8 - 0.5) * 0.1, y1, 0.04],
            [x0 + sgn * 0.02 + (i / 8 - 0.5) * 0.1 + 0.002, y1 - 0.05, 0.042],
          ],
          0.0022,
          3
        );
    }
    M.tube([[-0.07, 0.0, 0.04], [0, 0.012, 0.052], [0.075, 0.0, 0.04]], 0.016, 8);
  },
  // ── книги
  book: (M, o = {}) => book(M, o),
  // ── банки
  jar: (M, o = {}) => jar(M, o),
  bottle: M => {
    M.mat('bottle').lathe(
      [
        [0, 0.006], [0.02, 0.012], [0.03, 0], [0.036, 0.004], [0.036, 0.15], [0.03, 0.185], [0.013, 0.205],
        [0.012, 0.25], [0.014, 0.252], [0.014, 0.258], [0, 0.258],
      ],
      18
    );
    M.mat('cassis').lathe([[0, 0.012], [0.032, 0.012], [0.032, 0.145], [0, 0.146]], 16);
    M.mat('paper').surface(
      (s, t) => {
        const a = PI / 2 - (-1 + s * 2);
        return [Math.cos(a) * 0.0372, 0.06 + t * 0.06, Math.sin(a) * 0.0372];
      },
      10,
      1
    );
    M.mat('ink').surface(
      (s, t) => {
        const a = PI / 2 - (-0.6 + s * 1.2);
        return [Math.cos(a) * 0.0376, 0.085 + t * 0.01, Math.sin(a) * 0.0376];
      },
      6,
      1
    );
    M.mat('cork').cyl(0.0105, 0.0105, 0.03, 10, 0, 0.245, 0);
    M.mat('waxRed').lathe([[0.016, 0.24], [0.017, 0.262], [0.012, 0.272], [0, 0.274]], 12);
  },
  // ── багаж
  satchel: M => {
    // докторский саквояж: рамка, кожа, ручка, замок
    M.mat('leather').surface(
      (s, t) => {
        const a = T - s * T,
          x = Math.cos(a) * 0.21,
          k = Math.sin(a),
          y = t * 0.25,
          zz = (0.1 - 0.035 * t * t) * Math.sign(k) * Math.pow(Math.abs(k), 0.5);
        return [x * (1 - 0.06 * t), y, zz];
      },
      40,
      8,
      0.8,
      0.3
    );
    M.mat('leather').surface(
      (s, u) => {
        const a = s * T,
          k = Math.sin(a);
        return [Math.cos(a) * 0.209 * u, 0.001, 0.099 * Math.sign(k) * Math.pow(Math.abs(k), 0.5) * u];
      },
      40,
      2
    );
    M.mat('gold').tube([[-0.2, 0.25, 0], [0.2, 0.25, 0]], 0.006, 6);
    M.mat('leatherDark').surface(
      (s, t) => {
        const a = PI * t;
        return [
          lerp(-0.2, 0.2, s),
          0.25 + Math.sin(a) * 0.012,
          Math.cos(a) * 0.065 * (1 - 0.6 * Math.pow(2 * s - 1, 8)),
        ];
      },
      20,
      6
    );
    M.mat('leatherDark').tube([[-0.07, 0.262, 0], [-0.06, 0.32, 0], [0.06, 0.32, 0], [0.07, 0.262, 0]], 0.009, 8);
    M.mat('gold');
    for (const x of [-0.07, 0.07]) M.rbox(0.02, 0.012, 0.016, 0.003, x, 0.256, 0);
    M.rbox(0.04, 0.03, 0.006, 0.004, 0, 0.215, 0.093);
    for (const x of [-0.19, 0.19]) for (const z of [-0.085, 0.085]) M.ball(0.006, 6, x, 0.004, z, 0.6);
    M.mat('paper').at(0.13, 0.15, 0.09, 0.12, () => M.box(0.06, 0.035, 0.002, 0, 0, 0));
    M.mat('rope').tube([[0.13, 0.168, 0.092], [0.12, 0.2, 0.093], [0.08, 0.245, 0.07]], 0.0012, 3);
  },
  folio: M => {
    M.mat('velvetRed').rbox(0.38, 0.045, 0.3, 0.008, 0, 0, 0, 0.004, 2);
    M.mat('marbled').box(0.3, 0.002, 0.29, 0.035, 0.045, 0);
    M.mat('linen').box(0.035, 0.047, 0.305, -0.175, 0, 0);
    for (const sx of [-1, 1])
      for (const z of [-0.13, 0.13])
        M.mat('leather').at(sx * 0.17, 0.0225, z, 0, () => M.box(0.04, 0.047, 0.04, 0, -0.0235, 0));
    M.mat('silkIvory');
    M.tube([[0.19, 0.022, 0], [0.22, 0.02, 0.01], [0.25, 0.005, 0.02], [0.27, -0.01, -0.01]], 0.0035, 4);
    M.tube([[0.19, 0.022, 0], [0.22, 0.018, -0.02], [0.24, 0.0, -0.05]], 0.0035, 4);
    M.mat('paper').box(0.07, 0.002, 0.04, 0.1, 0.0475, 0.1);
  },
  suitcase: M => {
    // фибровый чемодан с кожаными углами и ремнями
    M.mat('fibre').rbox(0.62, 0.19, 0.4, 0.02, 0, 0, 0, 0.004, 3);
    M.mat('leatherDark').box(0.63, 0.012, 0.41, 0, 0.13, 0);
    for (const x of [-0.3, 0.3])
      for (const z of [-0.19, 0.19])
        M.mat('leatherDark').rbox(0.05, 0.195, 0.05, 0.015, x * 0.97, 0, z * 0.97, 0.002, 2);
    for (const x of [-0.18, 0.18]) {
      strap(
        M,
        'leather',
        [[x, 0.0, 0.205], [x, 0.196, 0.205], [x, 0.198, 0.1], [x, 0.198, -0.205], [x, 0.0, -0.205]],
        0.026,
        0.004
      );
      buckle(M, [x, 0.15, 0.209], 0, 0.03);
    }
    M.mat('tin');
    for (const x of [-0.1, 0.1]) M.rbox(0.03, 0.04, 0.008, 0.004, x, 0.1, 0.204);
    M.mat('leatherDark').tube(
      [[-0.06, 0.15, 0.205], [-0.055, 0.175, 0.225], [0.055, 0.175, 0.225], [0.06, 0.15, 0.205]],
      0.009, 8
    );
    M.mat('paper').box(0.12, 0.002, 0.08, -0.06, 0.1935, 0.08);
    M.mat('canvasCoral').at(0.06, 0.1935, -0.06, 0.4, () => M.box(0.09, 0.002, 0.06, 0, 0, 0));
    M.mat('ink').at(0.06, 0.1945, -0.06, 0.4, () => M.box(0.06, 0.001, 0.01, 0, 0, 0));
  },
  toolbox: M => {
    // жестяной ящик Хавьера: короб, крышка домиком, ручка, защёлки
    M.mat('toolRed').rbox(0.46, 0.15, 0.2, 0.006, 0, 0, 0, 0, 2);
    M.surface(
      (s, t) => {
        const x = lerp(-0.23, 0.23, t),
          z = (s - 0.5) * 0.2,
          y = 0.152 + 0.045 * (1 - Math.abs(2 * s - 1));
        return [x, y, z];
      },
      2,
      2
    );
    for (const x of [-0.23, 0.23])
      M.surface((s, t) => [x, 0.152 + 0.045 * (1 - Math.abs(2 * s - 1)) * t, (s - 0.5) * 0.2 * (x > 0 ? -1 : 1)], 2, 1);
    M.mat('iron').box(0.462, 0.006, 0.202, 0, 0.15, 0);
    M.mat('tin').tube([[-0.11, 0.197, 0], [-0.11, 0.24, 0], [0.11, 0.24, 0], [0.11, 0.197, 0]], 0.0065, 6);
    M.mat('rubberBlack').tilt(2, PI / 2, () => M.cyl(0.012, 0.012, 0.16, 10, 0.24, 0.08, 0));
    M.mat('tin');
    for (const x of [-0.17, 0.17]) M.rbox(0.025, 0.04, 0.01, 0.003, x, 0.12, 0.104);
    M.mat('paper').box(0.06, 0.035, 0.002, 0.05, 0.06, 0.101);
    M.mat('soil');
    for (let i = 0; i < 6; i++) M.ball(0.006, 5, -0.2 + i * 0.07, 0.004, 0.101, 0.5);
  },
  rucksack: M => {
    // туристский рюкзак: мешок, клапан, боковые карманы, лямки
    M.mat('canvasStripe').surface(
      (s, t) => {
        const a = T - s * T,
          y = t * 0.42,
          k = 1 - 0.18 * Math.pow(t, 3) + 0.05 * Math.sin(t * PI);
        return [Math.sin(a) * 0.15 * k, y, Math.cos(a) * 0.09 * k];
      },
      24,
      10,
      0.8,
      0.42
    );
    M.surface((s, t) => [Math.sin(T - s * T) * 0.15 * (1 - t), 0.0, Math.cos(T - s * T) * 0.09 * (1 - t)], 24, 1);
    // верх стянут шнуром
    M.surface(
      (s, t) => {
        const a = s * T,
          k = (1 - 0.18 + 0.05 * Math.sin(PI)) * (1 - t * 0.85);
        return [Math.sin(a) * 0.15 * k, 0.42 + 0.03 * Math.sin(PI * t), Math.cos(a) * 0.09 * k];
      },
      24,
      3
    );
    M.mat('rope').tube(
      Array.from({ length: 17 }, (_, i) => [Math.sin((i / 16) * T) * 0.124, 0.425, Math.cos((i / 16) * T) * 0.074]),
      0.003,
      4
    );
    M.mat('canvasDark').surface(
      (s, t) => {
        const x = (s - 0.5) * 0.3,
          a = t * PI * 0.75,
          w = 1 - 0.3 * Math.pow(2 * s - 1, 6);
        return [
          x * w,
          0.42 + Math.sin(a) * 0.03 - t * t * 0.17,
          (0.09 * Math.cos(a) * 1.08 - 0.04 + 0.04 * t) * (t < 0.1 ? 1 : 1) + 0.02,
        ];
      },
      12,
      8
    );
    for (const x of [-0.05, 0.05]) {
      strap(
        M,
        'leather',
        [[x, 0.42, 0.118], [x, 0.31, 0.118], [x, 0.24, 0.117]],
        0.018,
        0.004
      );
      buckle(M, [x, 0.275, 0.122], 0, 0.022);
    }
    M.mat('canvasDark');
    for (const sx of [-1, 1]) M.rbox(0.05, 0.16, 0.12, 0.02, sx * 0.165, 0.04, 0, 0.004, 2);
    M.mat('canvasDark').rbox(0.18, 0.12, 0.04, 0.02, 0, 0.05, 0.085, 0.004, 2);
    M.mat('leather');
    for (const x of [-0.08, 0.08])
      M.tube([[x, 0.4, -0.09], [x * 1.3, 0.3, -0.135], [x * 1.4, 0.12, -0.12], [x, 0.03, -0.09]], 0.012, 6);
    M.mat('paper').box(0.05, 0.03, 0.002, 0.03, 0.1, 0.107);
  },
  chest: M => {
    // сундук: короб, выпуклая крышка, железные полосы, углы, замок, ручки по бокам
    M.mat('mahogany').rbox(0.5, 0.26, 0.32, 0.006, 0, 0, 0, 0, 2);
    M.surface((s, t) => [lerp(-0.25, 0.25, t), 0.26 + Math.sin(s * PI) * 0.075, 0.16 - s * 0.32], 10, 2, 0.5, 0.5);
    for (const x of [-0.25, 0.25])
      M.surface((s, t) => [x, 0.26 + Math.sin(s * PI) * 0.075 * t, (0.16 - s * 0.32) * (x > 0 ? 1 : -1)], 10, 1);
    M.mat('iron');
    for (const x of [-0.16, 0, 0.16])
      M.tube(
        [
          [x, 0.0, 0.163],
          [x, 0.26, 0.163],
          ...Array.from({ length: 9 }, (_, i) => [
            x,
            0.262 + Math.sin(((i + 1) / 10) * PI) * 0.077,
            0.162 - ((i + 1) / 10) * 0.324,
          ]),
          [x, 0.26, -0.163],
          [x, 0, -0.163],
        ],
        0.006,
        4
      );
    M.box(0.506, 0.016, 0.326, 0, 0.245, 0);
    for (const x of [-0.24, 0.24])
      for (const z of [-0.155, 0.155]) for (const y of [0, 0.22]) M.rbox(0.035, 0.04, 0.035, 0.004, x, y, z, 0, 2);
    M.mat('gold').rbox(0.05, 0.06, 0.008, 0.008, 0, 0.19, 0.163);
    M.mat('ebony').box(0.008, 0.016, 0.002, 0, 0.21, 0.168);
    M.mat('iron');
    for (const sx of [-1, 1])
      M.tube(
        [[sx * 0.252, 0.16, -0.05], [sx * 0.275, 0.15, -0.04], [sx * 0.275, 0.15, 0.04], [sx * 0.252, 0.16, 0.05]],
        0.005, 5
      );
    M.mat('paper').box(0.07, 0.04, 0.002, 0.15, 0.12, 0.166);
  },
  // ── прихожая
  cane: M => {
    M.mat('ebony').cyl(0.0105, 0.0125, 0.84, 10, 0, 0.03, 0);
    M.mat('tin').cyl(0.0105, 0.0095, 0.032, 10, 0, 0, 0);
    M.mat('silver').lathe([[0.0125, 0.86], [0.015, 0.865], [0.015, 0.89], [0.0125, 0.9]], 12);
    M.mat('ebony').tube(
      [
        [0, 0.87, 0], [0, 0.93, 0], [0.012, 0.965, 0], [0.045, 0.975, 0], [0.075, 0.955, 0], [0.085, 0.925, 0],
        [0.083, 0.9, 0],
      ],
      0.0125,
      10
    );
  },
  brolly: M => {
    // сложенный зонт: восемь складок вокруг стержня, хлястик, загнутая ручка
    M.mat('umbrellaCloth').surface(
      (s, t) => {
        const a = T - s * T,
          y = lerp(0.12, 0.8, t),
          env = Math.sin(PI * Math.pow(clamp(t), 0.75)) * 0.05 + 0.004,
          k = 0.55 + 0.45 * Math.pow(Math.abs(Math.cos(a * 4)), 0.7);
        return [Math.sin(a) * env * k, y, Math.cos(a) * env * k];
      },
      48,
      14
    );
    M.mat('umbrellaCloth').surface(
      (s, t) => {
        const a = s * T;
        return [Math.sin(a) * 0.022 * (1 - t), 0.12 + 0.004 * t, Math.cos(a) * 0.022 * (1 - t)];
      },
      16,
      1
    );
    M.mat('woodDark').cyl(0.006, 0.006, 0.12, 8, 0, 0.8, 0);
    M.mat('tin').cyl(0.004, 0.0015, 0.12, 6, 0, 0, 0);
    M.mat('umbrellaCloth').cyl(0.03, 0.03, 0.025, 14, 0, 0.47, 0);
    M.mat('horn').ball(0.006, 6, 0.03, 0.482, 0, 1);
    M.mat('woodDark').tube(
      [[0, 0.9, 0], [0, 0.96, 0], [0.012, 0.99, 0], [0.04, 1.0, 0], [0.065, 0.985, 0], [0.072, 0.955, 0]],
      0.012, 8
    );
    M.mat('gold').cyl(0.009, 0.009, 0.015, 10, 0, 0.9, 0);
  },
  beret: M => {
    M.mat('beretWool').lathe(
      [
        [0, 0.002], [0.08, 0.004], [0.1, 0.0], [0.108, 0.004], [0.11, 0.014], [0.14, 0.03], [0.145, 0.045],
        [0.13, 0.06], [0.07, 0.072], [0, 0.074],
      ],
      28
    );
    M.mat('beretWool').cyl(0.003, 0.002, 0.016, 6, 0, 0.072, 0);
    M.mat('leatherDark').cyl(0.109, 0.109, 0.01, 28, 0, 0.002, 0, false);
  },
  hardhat: M => {
    // каска: купол с рёбрами, козырёк спереди, внутренний оголовник
    M.mat('hardhatOrange').surface(
      (s, t) => {
        const a = T - s * T,
          ph = t * PI * 0.5,
          rib = 1 + 0.025 * Math.exp(-Math.pow(Math.sin(a) * 6, 2)) * (1 - t),
          rx = 0.11 * Math.cos(ph) * rib,
          rz = 0.13 * Math.cos(ph) * rib;
        return [Math.sin(a) * rx, 0.03 + 0.12 * Math.sin(ph), Math.cos(a) * rz + 0.004];
      },
      36,
      12
    );
    M.surface(
      (s, t) => {
        const a = T - s * T,
          ext = 0.012 + 0.05 * Math.pow(Math.max(0, Math.cos(a)), 3),
          r = 1 + t * ext * 9;
        return [
          Math.sin(a) * 0.11 * r,
          0.03 - t * 0.012 - t * Math.max(0, Math.cos(a)) * 0.006,
          Math.cos(a) * 0.13 * r + 0.004,
        ];
      },
      36,
      2
    );
    M.mat('hardhatOrange').surface(
      (s, t) => {
        const a = s * T,
          ext = 0.012 + 0.05 * Math.pow(Math.max(0, Math.cos(a)), 3),
          r = 1 + ext * 9;
        return [
          Math.sin(a) * 0.11 * r * (1 - t * 0.1),
          0.018 - 0.004 * t,
          Math.cos(a) * 0.13 * r * (1 - t * 0.1) + 0.004,
        ];
      },
      36,
      1
    );
    M.mat('rubberBlack').cyl(0.095, 0.095, 0.018, 20, 0, 0.012, 0.004, false);
    M.mat('paper').surface(
      (s, t) => {
        const a = -0.35 + s * 0.7;
        return [Math.sin(a) * 0.1113, 0.075 + t * 0.022, Math.cos(a) * 0.1313 + 0.004];
      },
      6,
      1
    );
  },
  linScarf: M => {
    // лёгкий шарф Лин: лента, перекинутая через крючок
    M.mat('linScarf');
    for (const [y1, sgn] of [[-0.52, -1], [-0.44, 1]])
      M.surface(
        (s, t) => {
          const y = lerp(0.005, y1, t),
            x = sgn * (0.01 + 0.03 * t) + (s - 0.5) * 0.09,
            z = 0.03 + 0.012 * Math.sin(t * 7 + s * 3) * t + sgn * 0.004;
          return [x, y, z];
        },
        5,
        16
      );
    M.tube([[-0.05, 0.0, 0.03], [0, 0.01, 0.038], [0.05, 0.0, 0.03]], 0.012, 8);
  },
  // ── ящик стола
  ribbons: M => {
    for (const x of [-0.05, 0.05]) {
      M.mat('tin').cyl(0.036, 0.036, 0.0025, 20, x, 0, 0);
      M.cyl(0.036, 0.036, 0.0025, 20, x, 0.0165, 0);
      M.mat(x < 0 ? 'inkRibbon' : 'velvetRed').cyl(0.028, 0.028, 0.0145, 20, x, 0.0025, 0);
      M.mat('ivory').cyl(0.008, 0.008, 0.02, 10, x, -0.001, 0);
      M.mat('tin');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * T;
        M.box(0.003, 0.0026, 0.012, x + Math.cos(a) * 0.017, 0.0175, Math.sin(a) * 0.017);
      }
    }
    M.mat('velvetRed').box(0.06, 0.0002 + 0.012, 0.0004 + 0.0, 0, 0.003, 0.028);
  },
  tsquare: M => {
    M.mat('oak').rbox(0.6, 0.006, 0.042, 0.002, 0.03, 0, 0, 0, 2);
    M.mat('ebony').rbox(0.04, 0.016, 0.16, 0.003, -0.29, 0, 0, 0, 2);
    M.mat('ink');
    for (let i = 0; i < 50; i++)
      M.box(0.0008, 0.0004, i % 10 ? 0.006 : 0.012, -0.24 + i * 0.01, 0.006, 0.017 - (i % 10 ? 0 : 0.003));
    M.mat('gold');
    for (const z of [-0.02, 0.02]) M.cyl(0.004, 0.004, 0.018, 8, -0.29, 0, z);
  },
  letters: M => {
    const r = seeded(31);
    for (let i = 0; i < 7; i++)
      M.mat(i % 3 ? 'paper' : 'pages').at(
        (r() - 0.5) * 0.006,
        i * 0.0045,
        (r() - 0.5) * 0.006,
        (r() - 0.5) * 0.12,
        () => {
          M.box(0.16, 0.003, 0.11, 0, 0, 0);
          if (i % 2) M.mat('stamp').box(0.022, 0.0035, 0.026, 0.06, 0, 0.035);
        }
      );
    const top = 7 * 0.0045 + 0.002;
    M.mat('rope');
    M.tube([[-0.0, -0.002, -0.058], [0, top, -0.05], [0, top + 0.001, 0.05], [0, -0.002, 0.058]], 0.0016, 4);
    M.tube([[-0.084, -0.002, 0], [-0.075, top, 0], [0.075, top + 0.001, 0], [0.084, -0.002, 0]], 0.0016, 4);
    M.ball(0.005, 6, 0, top + 0.003, 0, 0.6);
    M.tube([[0, top + 0.003, 0], [0.02, top + 0.002, 0.03], [0.025, top, 0.06]], 0.0014, 3);
    M.mat('ink').box(0.07, 0.0002, 0.005, -0.03, top - 0.001, 0.02);
  },
  slideRule: M => {
    M.mat('ivory').rbox(0.3, 0.008, 0.012, 0.001, 0, 0, -0.016, 0, 1);
    M.rbox(0.3, 0.008, 0.012, 0.001, 0, 0, 0.016, 0, 1);
    M.mat('boxwood').box(0.3, 0.007, 0.019, 0.012, 0.0, 0);
    M.mat('ink');
    for (let i = 0; i <= 60; i++) {
      const x = -0.14 + Math.log10(1 + (i / 60) * 9) * 0.28,
        l = i % 6 ? 0.003 : 0.006;
      M.box(0.0005, 0.0003, l, x, 0.008, -0.0105 + l / 2);
      M.box(0.0005, 0.0003, l, x + 0.012, 0.0072, 0.0095 - l / 2);
    }
    M.mat('glass').box(0.026, 0.002, 0.046, 0.05, 0.0095, 0);
    M.mat('inkRed').box(0.0006, 0.0003, 0.044, 0.05, 0.0106, 0);
    M.mat('tin');
    for (const z of [-0.023, 0.023]) M.box(0.026, 0.012, 0.003, 0.05, 0.002, z);
  },
  phone: M => {
    // кнопочный телефон: корпус, экран, кнопки
    M.mat('phoneGrey').rbox(0.046, 0.017, 0.108, 0.008, 0, 0, 0, 0.002, 3);
    M.mat('rubberBlack').rbox(0.038, 0.002, 0.038, 0.003, 0, 0.0165, 0.025, 0, 2);
    M.mat('screenGreen').box(0.028, 0.0006, 0.024, 0, 0.0186, 0.026);
    M.mat('rubberBlack');
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        M.rbox(0.01, 0.0025, 0.0065, 0.002, -0.012 + j * 0.012, 0.0165, -0.006 - i * 0.0095, 0, 1);
    M.rbox(0.03, 0.0025, 0.009, 0.003, 0, 0.0165, 0.0035, 0, 1);
    M.mat('tin').box(0.012, 0.001, 0.002, 0, 0.0175, 0.048);
  },
  emptyNote: M => {
    M.mat('paper').at(0, 0, 0, 0.08, () => {
      M.surface((s, t) => [(s - 0.5) * 0.1, 0.0015 + 0.003 * Math.pow(t, 3), (t - 0.5) * 0.07], 2, 6);
    });
  },
  key: M => {
    // ключ от часов: кольцо с трилистником, стержень, бородка
    M.mat('bronze');
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * T + PI / 2,
        cx = -0.012 + Math.cos(a) * 0.008,
        cz = Math.sin(a) * 0.008;
      M.tube(
        Array.from({ length: 13 }, (_, i) => [
          cx + Math.cos((i / 12) * T) * 0.007,
          0.004,
          cz + Math.sin((i / 12) * T) * 0.007,
        ]),
        0.0022,
        5,
        true
      );
    }
    M.tube([[0.0, 0.004, 0], [0.065, 0.004, 0]], 0.0032, 8);
    M.cyl(0.005, 0.005, 0.004, 10, 0.004, 0.002, 0);
    M.box(0.01, 0.003, 0.014, 0.056, 0.0025, 0.008);
    M.box(0.004, 0.003, 0.006, 0.05, 0.0025, 0.016);
  },
};
/** Подставки (не берутся): вешалка в прихожей, полка для банок, выдвинутый ящик стола. */
const FIXTURES = {
  coatStand: M => {
    M.mat('woodDark').lathe(
      [
        [0, 0], [0.2, 0], [0.205, 0.01], [0.19, 0.03], [0.06, 0.05], [0.045, 0.08], [0.035, 0.12], [0.03, 1.66],
        [0.042, 1.7], [0.05, 1.74], [0.03, 1.78], [0.018, 1.82], [0, 1.84],
      ],
      16
    );
    for (const y of [0.12, 1.0])
      M.lathe([[0.036, y - 0.01], [0.044, y], [0.036, y + 0.01]], 14);
    for (let i = 0; i < 6; i++)
      M.at(0, 0, 0, (i / 6) * T, () =>
        M.tube(
          [
            [0.028, 1.62 - (i % 2) * 0.12, 0],
            [0.08, 1.66 - (i % 2) * 0.12, 0],
            [0.12, 1.72 - (i % 2) * 0.12, 0],
            [0.135, 1.76 - (i % 2) * 0.12, 0],
          ],
          0.011,
          8
        ).ball(0.016, 8, 0.137, 1.765 - (i % 2) * 0.12, 0)
      );
    for (let i = 0; i < 3; i++)
      M.at(0, 0, 0, (i / 3) * T + 0.5, () =>
        M.tube([[0.04, 0.08, 0], [0.22, 0.02, 0], [0.28, 0.0, 0]], 0.018, 8)
      );
  },
  jarShelf: M => {
    for (const y of [0, 0.4]) {
      M.mat('oak').rbox(1.6, 0.03, 0.22, 0.004, 0, y, 0, 0, 2);
      M.mat('oak').box(1.6, 0.012, 0.004, 0, y + 0.03, 0.108);
      for (const x of [-0.6, 0.6])
        M.mat('iron').tube([[x, y - 0.004, -0.106], [x, y - 0.12, -0.106], [x, y - 0.004, 0.06]], 0.007, 6);
    }
    M.mat('linen').box(1.56, 0.002, 0.2, 0, 0.031, 0);
  },
  deskDrawer: M => {
    const w = 0.5,
      d = 0.42,
      h = 0.1;
    M.mat('oak').box(w, 0.012, d, 0, 0.0, d / 2);
    for (const x of [-w / 2 + 0.006, w / 2 - 0.006]) M.box(0.012, h, d, x, 0, d / 2);
    M.box(w, h, 0.012, 0, 0, 0.006);
    M.mat('mahogany').rbox(w + 0.03, h + 0.03, 0.02, 0.004, 0, -0.01, d, 0, 2);
    M.mat('gold').tube(
      [[-0.05, 0.05, d + 0.012], [-0.04, 0.05, d + 0.03], [0.04, 0.05, d + 0.03], [0.05, 0.05, d + 0.012]],
      0.004, 6
    );
    M.mat('gold').rbox(0.03, 0.02, 0.004, 0.003, 0, 0.075, d + 0.012);
  },
};
export const BELONGING_KINDS = Object.keys(B);
/** Построители вещей — их берут и вещи дворца памяти (саквояж, зонт, ключ, книга, банка, письма). */
export const BELONGING_BUILDERS = B;
/** Пачки вещи по виду (o — параметры, например обложка книги или наполнение банки). */
/**
 * Поверхности вещей строятся с разными направлениями параметров; чтобы не следить за этим в каждой, лицо
 * поворачивается наружу само: по выборке точек — от центра; у почти плоских листов — вверх (а у отвесных — к +z).
 */
export function orient(M) {
  const base = M.surface.bind(M);
  M.surface = (f, nu, nv, uw = 1, uh = 1) => {
    const e = 1e-3,
      pts = [],
      ns = [];
    for (let j = 0; j <= 6; j++)
      for (let i = 0; i <= 6; i++) {
        const s = 0.02 + (i / 6) * 0.96,
          t = 0.02 + (j / 6) * 0.96;
        pts.push(f(s, t));
        ns.push(cross(sub(f(s + e, t), f(s - e, t)), sub(f(s, t + e), f(s, t - e))));
      }
    const c = [0, 1, 2].map(k => pts.reduce((a, p) => a + p[k], 0) / pts.length);
    let out = 0,
      mag = 0,
      up = 0,
      fz = 0;
    for (let i = 0; i < pts.length; i++) {
      const n = unit(ns[i]),
        d = sub(pts[i], c),
        l = Math.hypot(d[0], d[1], d[2]) || 1;
      out += (n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) / l;
      mag += 1;
      up += n[1];
      fz += n[2];
    }
    const k = out / mag,
      flip = Math.abs(k) > 0.12 ? k < 0 : Math.abs(up) > Math.abs(fz) * 0.5 ? up < 0 : fz < 0;
    return base(flip ? (s, t) => f(1 - s, t) : f, nu, nv, uw, uh);
  };
  return M;
}
export function belongingMesh(kind, o = {}) {
  const M = orient(new Mesher());
  M.tess = 1;
  M.in('belongings', kind, () => (B[kind] || FIXTURES[kind])(M, o));
  return M.finish().batches;
}
export const FIXTURE_KINDS = Object.keys(FIXTURES);

// Процедурные текстуры: ни одного стороннего файла. Каждая функция рисует цвет (sRGB, 0…1) и высоту h в точке (u, v) ∈ [0, 1)².
// Шум периодический — плитка бесшовная.
import { spines, folio, typeKeys } from './textures/books.js';
import { ruins, harbour, millefleurs, easelFoyer, EASEL } from './textures/canvases.js';
import { portrait, estateMap, chalk, voidSky, visitorChalk } from './textures/story.js';
import { seeded } from '../build/mesher.js';
import dining, { SIZE as S1 } from './textures/dining-kitchen.js';
import bedroom, { SIZE as S2 } from './textures/bedroom-bath.js';
import garden, { SIZE as S3 } from './textures/garden.js';
const PERM = (() => {
  const r = seeded(20261221),
    p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  return Uint8Array.from([...p, ...p]);
})();
const hash = (i, j) => PERM[PERM[i & 255] + (j & 255)] / 255;
const smooth = t => t * t * (3 - 2 * t),
  mix = (a, b, t) => a + (b - a) * t,
  clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
/** Периодический шум значений: p × q клеток на плитку. */
function noise(u, v, p, q = p, s = 0) {
  const x = u * p,
    y = v * q,
    i = Math.floor(x),
    j = Math.floor(y),
    a = smooth(x - i),
    b = smooth(y - j),
    m = (k, n) => ((k % n) + n) % n,
    i0 = m(i, p) + s * 17,
    i1 = m(i + 1, p) + s * 17,
    j0 = m(j, q) + s * 31,
    j1 = m(j + 1, q) + s * 31;
  return mix(mix(hash(i0, j0), hash(i1, j0), a), mix(hash(i0, j1), hash(i1, j1), a), b);
}
function fbm(u, v, p, oct = 4, s = 0, q = p) {
  let f = 0,
    a = 0.5,
    t = 0;
  for (let k = 0; k < oct; k++) {
    f += a * noise(u, v, p << k, q << k, s + k);
    t += a;
    a *= 0.5;
  }
  return f / t;
}
const shade = (c, k) => [clamp(c[0] * k), clamp(c[1] * k), clamp(c[2] * k)],
  blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const vein = (u, v, p, s, w) => {
  const d = fbm(u, v, p, 5, s) - 0.5;
  return Math.exp(-(d * d) / (w * w));
};
function marble(u, v, base, veinC, s) {
  const a = vein(u, v, 3, s, 0.014) * 0.55 * smooth(noise(u, v, 4, 4, s + 9)) + vein(u, v, 5, s + 4, 0.008) * 0.3;
  return blend(shade(base, 0.94 + 0.12 * fbm(u, v, 4, 3, s + 2)), veinC, clamp(a));
}
/** Кладка: ряды rows, камней cols, шов j; возвращает [внутри шва 0…1, номер]. */
function courses(u, v, cols, rows, j, shift = 0.5) {
  const y = v * rows,
    r = Math.floor(y),
    x = u * cols + (r & 1) * shift,
    c = Math.floor(x),
    fx = x - c,
    fy = y - r,
    d = Math.min(Math.min(fx, 1 - fx) / cols, Math.min(fy, 1 - fy) / rows);
  return [smooth(clamp(d / j)), hash((((c % cols) + cols) % cols) + r * 13, r * 7 + 3), fx, fy];
}

const T = {
  stucco: (u, v, c) => {
    const n = fbm(u, v, 8, 5),
      g = fbm(u, v, 3, 3, 7);
    return [...shade(c, 0.95 + 0.06 * n + 0.05 * (g - 0.5)), n];
  },
  limestone: (u, v, c) => {
    const n = fbm(u, v, 6, 5, 2),
      p = noise(u, v, 60, 60, 4) > 0.86 ? 0.93 : 1;
    return [...blend(shade(c, (0.9 + 0.18 * n) * p), [0.72, 0.66, 0.55], 0.16 * fbm(u, v, 3, 2, 5)), n * p];
  },
  ashlar: (u, v, c) => {
    const [m, id] = courses(u, v, 2, 3, 0.012),
      n = fbm(u, v, 10, 4, 3);
    return [...shade(c, (0.82 + 0.2 * n + 0.12 * (id - 0.5)) * mix(0.6, 1, m)), m * (0.75 + 0.25 * n)];
  },
  brick: (u, v, c) => {
    const [m, id] = courses(u, v, 4, 12, 0.007),
      n = fbm(u, v, 16, 3, 1);
    return [
      ...blend([c[0] * 1.1, c[0] * 1.02, c[0] * 0.95], shade(c, 0.72 + 0.5 * id + 0.25 * (n - 0.5)), m),
      m * (0.8 + 0.2 * n),
    ];
  },
  rooftile: (u, v, c) => {
    const cols = 5,
      rows = 3,
      y = v * rows,
      r = Math.floor(y),
      fy = y - r,
      x = u * cols,
      k = Math.floor(x),
      fx = x - k,
      id = hash(k + 5 * r, r + 11),
      arc = Math.sqrt(Math.max(0, 1 - (2 * fx - 1) ** 2)),
      n = fbm(u, v, 12, 3, 2);
    const h = arc * 0.75 + 0.25 * (1 - fy);
    return [
      ...shade(blend(c, [0.72, 0.52, 0.38], 0.5 * id), (0.55 + 0.45 * arc) * (0.75 + 0.3 * n) * (fy > 0.93 ? 0.6 : 1)),
      h,
    ];
  },
  checker: (u, v) => {
    // плитка 0,7 м, ромбом не положена; узкий шов
    const i = Math.floor(u * 2),
      j = Math.floor(v * 2),
      d = Math.min(Math.min(u * 2 - i, 1 - (u * 2 - i)), Math.min(v * 2 - j, 1 - (v * 2 - j))),
      dark = (i + j) & 1,
      m = clamp(d / 0.006),
      s = i * 3 + j * 5;
    const c = dark
      ? marble(u, v, [0.2, 0.19, 0.19], [0.66, 0.6, 0.52], s + 1)
      : marble(u, v, [0.93, 0.9, 0.85], [0.58, 0.53, 0.47], s + 2);
    return [...blend([0.45, 0.42, 0.38], c, m), m];
  },
  marble: (u, v, c) => [...marble(u, v, c, [0.6, 0.56, 0.5], 3), 1],
  marbleDark: (u, v, c) => [...marble(u, v, c, [0.8, 0.7, 0.55], 6), 1],
  parquet: (u, v, c) => {
    // английская ёлочка: планки 4 × 1
    const N = 16,
      x = u * N,
      y = v * N,
      i = Math.floor(x),
      j = Math.floor(y),
      k = (((i - j) % 8) + 8) % 8,
      horiz = k < 4;
    let a, b, id;
    if (horiz) {
      a = (k + x - i) / 4;
      b = y - j;
      id = hash((((i - k) % N) + N) % N, j);
    } else {
      const q = (((j - i) % 8) + 8) % 8;
      a = (q - 1 + y - j) / 4;
      b = x - i;
      id = hash(((((j - (q - 1)) % N) + N) % N) + 40, i + 9);
    }
    const e = Math.min(Math.min(a, 1 - a) * 4, Math.min(b, 1 - b)),
      m = smooth(clamp(e / 0.045)),
      g = horiz ? fbm(u, v, 4, 4, 2, 64) : fbm(u, v, 64, 4, 2, 4);
    return [
      ...shade(blend(c, [0.72, 0.5, 0.3], 0.35 * id), (0.72 + 0.36 * id + 0.35 * (g - 0.5)) * mix(0.55, 1, m)),
      m * 0.8 + 0.2 * g,
    ];
  },
  boards: (u, v, c) => {
    const N = 10,
      y = u * N,
      r = Math.floor(y),
      f = y - r,
      sh = hash(r, 3),
      a = (v + sh) % 1,
      e = Math.min(Math.min(f, 1 - f), Math.min(a, 1 - a) * 12),
      m = smooth(clamp(e / 0.05)),
      g = fbm(u, v, 80, 3, r % 5, 4),
      id = hash(r, 8);
    return [
      ...shade(blend(c, [0.76, 0.58, 0.38], 0.4 * id), (0.78 + 0.25 * id + 0.35 * (g - 0.5)) * mix(0.5, 1, m)),
      m * 0.8 + 0.2 * g,
    ];
  },
  tile: (u, v, c) => {
    const [m, id] = courses(u, v, 4, 4, 0.004, 0),
      n = fbm(u, v, 8, 4, 3);
    return [...blend([0.55, 0.52, 0.47], shade(c, 0.93 + 0.06 * id + 0.08 * (n - 0.5)), m), m];
  },
  wood: (u, v, c) => {
    const w = fbm(u, v, 2, 3, 4),
      g = fbm(u + 0.02 * w, v, 3, 4, 2, 48),
      r = 0.5 + 0.5 * Math.sin((v * 9 + w * 2.2) * 2 * Math.PI);
    return [...shade(c, 0.72 + 0.34 * g + 0.22 * r), g];
  },
  damask: (u, v, c) => {
    // бархатистый узор: пальметты в шахматном порядке
    const f = (a, b) => {
      a = (((a % 1) + 1) % 1) - 0.5;
      b = (((b % 1) + 1) % 1) - 0.5;
      const r = Math.hypot(a * 1.55, b),
        t = Math.atan2(b + 0.08, Math.abs(a) * 1.5),
        p = 0.19 + 0.13 * Math.abs(Math.sin(t * 3 + 0.6)) * (0.55 + 0.6 * Math.max(0, Math.sin(t))),
        q = Math.abs(r - 0.43 - 0.03 * Math.cos(t * 4));
      return Math.max(
        smooth(clamp((p - r) * 40)) * (1 - 0.85 * smooth(clamp((p * 0.55 - r) * 40))),
        smooth(clamp((0.011 - q) * 110)) * 0.8
      );
    };
    const m = Math.max(
        f(u, v),
        f(u + 0.5, v + 0.5) * (Math.hypot(((u + 0.5) % 1) - 0.5, ((v + 0.5) % 1) - 0.5) < 0.36 ? 1 : 0)
      ),
      n = fbm(u, v, 32, 3, 3);
    return [...blend(shade(c, 0.97 + 0.05 * n), shade(c, 1.14), m * 0.5), m];
  },
  weave: (u, v, c) => {
    const N = 40,
      a = Math.sin(u * N * 2 * Math.PI),
      b = Math.sin(v * N * 2 * Math.PI),
      h = 0.5 + 0.25 * (a * b + Math.abs(a) - Math.abs(b)),
      n = fbm(u, v, 6, 3, 2);
    return [...shade(c, 0.86 + 0.16 * h + 0.16 * (n - 0.5)), h];
  },
  // ткани вещей хранителей
  herring: (u, v, c) => {
    // ёлочка: полосы по 1/8 плитки, в соседних — диагональ в другую сторону; нити двух тонов
    const N = 8,
      col = Math.floor(u * N),
      x = u * N - col,
      dir = col & 1 ? 1 : -1,
      d = (v * 24 + dir * x * 3 + 10) % 1,
      tw = Math.sin(d * 2 * Math.PI),
      fleck = noise(u, v, 96, 96, 4),
      n = fbm(u, v, 8, 3, 5),
      h = 0.5 + 0.35 * tw * (Math.min(x, 1 - x) > 0.05 ? 1 : 0.2);
    let q = shade(c, 0.78 + 0.3 * h + 0.18 * (n - 0.5));
    if (fleck > 0.86) q = blend(q, [0.62, 0.32, 0.22], 0.5);
    else if (fleck < 0.1) q = blend(q, [0.75, 0.72, 0.55], 0.4);
    return [...q, h];
  },
  knit: (u, v, c) => {
    // лицевая гладь: столбики «ёлочек» — V-петли
    const C = 16,
      R = 22,
      x = u * C,
      y = v * R,
      fx = x - Math.floor(x),
      fy = y - Math.floor(y),
      half = fx < 0.5 ? fx * 2 : (1 - fx) * 2,
      loop = Math.sin(Math.PI * clamp((fy + half * 0.55) % 1)),
      gap = Math.pow(Math.sin(Math.PI * fx), 0.6),
      h = clamp(loop * gap),
      n = fbm(u, v, 8, 3, 7);
    return [...shade(c, 0.66 + 0.42 * h + 0.12 * (n - 0.5)), h];
  },
  quiltTex: (u, v, c) => {
    // стёжка ромбами: швы — тёмные впадины, подушки между ними — светлее
    const a = (u + v) * 6,
      b = (u - v + 1) * 6,
      da = Math.abs(a - Math.round(a)),
      db = Math.abs(b - Math.round(b)),
      e = Math.min(da, db),
      h = clamp(e * 6) * (0.8 + 0.2 * Math.sin(Math.PI * clamp(e * 2))),
      n = fbm(u, v, 16, 3, 8),
      w = 0.5 + 0.5 * Math.sin(u * 160 * Math.PI) * Math.sin(v * 160 * Math.PI);
    return [...shade(c, 0.62 + 0.45 * h + 0.06 * w + 0.08 * (n - 0.5)), h];
  },
  floral: (u, v, c) => {
    // ситец: мелкие розочки с листиками по светлому полю в шахматном сдвиге
    const N = 6,
      y = v * N,
      r = Math.floor(y),
      x = u * N + (r & 1) * 0.5,
      cx = x - Math.floor(x) - 0.5,
      cy = y - r - 0.5,
      d = Math.hypot(cx, cy),
      ang = Math.atan2(cy, cx),
      petal = 0.18 + 0.05 * Math.cos(ang * 5),
      n = fbm(u, v, 12, 3, 9),
      wv = 0.5 + 0.25 * Math.sin(u * 240 * Math.PI) * Math.sin(v * 240 * Math.PI);
    let q = shade([0.93, 0.88, 0.78], 0.95 + 0.06 * wv + 0.05 * n),
      h = 0.3;
    if (d < petal) {
      q = blend(c, shade(c, 0.6), clamp(1 - d / petal) * 0.6 * (0.5 + 0.5 * Math.cos(ang * 5 + d * 30)));
      h = 0.6;
    } else {
      const lx = cx - 0.24 * Math.cos(0.8 + (r & 1)),
        ly = cy - 0.24 * Math.sin(0.8 + (r & 1)),
        leaf = Math.hypot(lx * 1.8, ly * 0.9);
      if (leaf < 0.09) q = [0.42, 0.5, 0.33];
      else if (d < 0.36 && Math.abs(d - 0.3 - 0.02 * Math.sin(ang * 3)) < 0.008) q = [0.55, 0.6, 0.45];
    }
    return [...q, h];
  },
  check: (u, v, c) => {
    // клетка подкладки: светлое поле, тёмные и красные полосы
    const f = (t, w) => (Math.abs(((t * 4) % 1) - 0.5) < w ? 1 : 0),
      a = f(u, 0.08) + f(v, 0.08),
      b = f(u + 0.125, 0.015) + f(v + 0.125, 0.015),
      n = fbm(u, v, 16, 2, 10);
    let q = shade(c, 0.95 + 0.06 * n);
    if (a) q = blend(q, [0.18, 0.16, 0.14], 0.45 * a);
    if (b) q = blend(q, [0.66, 0.16, 0.14], 0.8);
    return [...q, 0.5];
  },
  gingham: (u, v, c) => {
    const a = (u * 10) % 1 < 0.5 ? 1 : 0,
      b = (v * 10) % 1 < 0.5 ? 1 : 0,
      k = (a + b) / 2;
    return [...blend([0.95, 0.93, 0.88], c, k), 0.4 + 0.2 * k];
  },
  marbledPaper: (u, v, c) => {
    const w = fbm(u, v, 3, 5, 11),
      s = Math.sin((u * 6 + w * 5) * Math.PI * 2),
      q = s > 0.6 ? [0.75, 0.25, 0.2] : s > 0 ? c : s > -0.5 ? [0.85, 0.78, 0.6] : [0.2, 0.3, 0.45];
    return [...q, 0.5];
  },
  runner: (u, v, c) => {
    const w = Math.abs(((u * 1.5 - 0.72 + 10) % 1.5) - 0.0),
      x = u * 1.5 - 0.72,
      e = Math.abs(x);
    void w;
    const n = noise(u, v, 200, 200, 1),
      band = e > 0.56 && e < 0.62,
      line = e > 0.65 && e < 0.665;
    let q = shade(c, 0.88 + 0.22 * n);
    if (band || line) q = shade([0.78, 0.6, 0.32], 0.85 + 0.2 * n);
    return [...q, n];
  },
  rug: (u, v) => {
    // бордюр, поле с медальоном; u — вдоль длинной стороны
    const n = noise(u, v, 256, 256, 2),
      W = 4.4,
      H = 3.4,
      x = u * W,
      y = v * H,
      e = Math.min(Math.min(x, W - x), Math.min(y, H - y)),
      red = [0.5, 0.17, 0.14],
      navy = [0.13, 0.16, 0.27],
      sand = [0.83, 0.72, 0.52],
      och = [0.72, 0.5, 0.24];
    const X = Math.abs(x - W / 2),
      Y = Math.abs(y - H / 2);
    let c;
    const ros = (a, b, k) => {
      a = ((((a / k) % 1) + 1) % 1) - 0.5;
      b = ((((b / k) % 1) + 1) % 1) - 0.5;
      const r = Math.hypot(a, b),
        t = Math.atan2(b, a);
      return r < 0.2 + 0.14 * Math.abs(Math.cos(4 * t)) ? (r < 0.09 ? 2 : 1) : 0;
    };
    if (e < 0.07) c = navy;
    else if (e < 0.1) c = sand;
    else if (e < 0.44) {
      const q = ros(x, y, 0.34);
      c = q === 2 ? och : q ? sand : navy;
    } else if (e < 0.47) c = sand;
    else if (e < 0.55) c = (Math.floor(x / 0.08) + Math.floor(y / 0.08)) & 1 ? red : och;
    else if (e < 0.57) c = sand;
    else {
      const m = X / 1.15 + Y / 0.82 + 0.05 * Math.cos(Math.atan2(Y, X) * 16);
      if (m < 1) {
        const k = Math.floor(m * 7);
        c = [och, navy, sand, red, navy, och, sand][clamp(k, 0, 6)];
        if (k > 1 && ros(X + 0.07, Y + 0.07, 0.14)) c = shade(c, 1.25);
      } else {
        const q = ros(x + 0.1, y + 0.1, 0.27);
        c = q === 2 ? sand : q ? och : red;
      }
    }
    return [...shade(c, 0.82 + 0.28 * n), n];
  },
  spine: (u, v, c) => {
    const b = (v * 0.3 * 100) % 6,
      l = b > 4.6 && b < 5.2;
    return [...(l ? [0.76, 0.6, 0.33] : shade(c, 0.85 + 0.25 * noise(u, v, 30, 30, 5))), 0.5];
  },
  cobalt: (u, v, c) => {
    const a = Math.sin(u * 2 * Math.PI * 6) * Math.sin(v * 2 * Math.PI * 5),
      l = Math.abs(a) < 0.09;
    return [...(l ? [0.85, 0.78, 0.6] : shade(c, 0.95 + 0.15 * a)), 0.5];
  },
  globe: (u, v) => {
    // старинный глобус: условные материки, градусная сетка
    const n = fbm(u, v, 4, 5, 11, 3),
      pole = Math.abs(v - 0.5) * 2,
      land = n - 0.06 * pole > 0.52,
      g = Math.min(Math.abs(((u * 24) % 1) - 0.5), Math.abs(((v * 12) % 1) - 0.5)) > 0.485,
      coast = Math.abs(n - 0.06 * pole - 0.52) < 0.007;
    let c = land ? blend([0.74, 0.6, 0.36], [0.55, 0.52, 0.3], clamp((n - 0.52) * 7)) : [0.42, 0.53, 0.5];
    if (pole > 0.86) c = [0.86, 0.82, 0.7];
    if (coast) c = [0.3, 0.22, 0.14];
    else if (g) c = shade(c, 0.82);
    return [...shade(c, 0.93 + 0.12 * noise(u, v, 60, 60, 2)), 0.5];
  },
  grass: (u, v, c) => {
    const n = fbm(u, v, 24, 4, 1),
      f = noise(u, v, 170, 170, 3),
      g = noise(u, v, 90, 90, 5),
      l = fbm(u, v, 3, 3, 6);
    return [
      ...blend(shade(c, 0.52 + 0.34 * n + 0.5 * f * g + 0.22 * l), [0.62, 0.57, 0.33], 0.32 * g),
      0.3 * n + 0.7 * f,
    ];
  },
  gravel: (u, v, c) => {
    const N = 46;
    let d1 = 9,
      id = 0;
    const x = u * N,
      y = v * N,
      i = Math.floor(x),
      j = Math.floor(y);
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const p = (((i + a) % N) + N) % N,
          q = (((j + b) % N) + N) % N,
          dx = i + a + 0.2 + 0.6 * hash(p, q) - x,
          dy = j + b + 0.2 + 0.6 * hash(p + 71, q + 13) - y,
          d = dx * dx + dy * dy;
        if (d < d1) {
          d1 = d;
          id = hash(p + 9, q + 40);
        }
      }
    const h = 1 - Math.sqrt(d1);
    return [...shade(blend(c, [0.62, 0.56, 0.48], id * 0.6), 0.6 + 0.5 * h), h];
  },
  paving: (u, v, c) => {
    const [m, id] = courses(u, v, 3, 4, 0.007),
      n = fbm(u, v, 9, 5, 4);
    return [...shade(c, (0.84 + 0.16 * id + 0.22 * (n - 0.5)) * mix(0.55, 1, m)), m * (0.85 + 0.15 * n)];
  },
  bark: (u, v, c) => {
    const n = fbm(u, v, 14, 4, 2, 4);
    return [...shade(c, 0.5 + 0.95 * n), n];
  },
  hedge: (u, v, c) => {
    const a = noise(u, v, 26, 26, 1),
      b = noise(u, v, 57, 57, 2),
      h = Math.max(a, b * 0.95);
    return [...shade(blend(c, [0.5, 0.58, 0.25], 0.4 * b), 0.35 + 0.9 * h), h];
  },
};
const H = { noise, fbm, courses, marble, shade, blend, smooth, clamp, mix, hash };
Object.assign(T, dining(H), bedroom(H), garden(H));
/** Масляный пейзаж: слоистые холмы, кипарисы, солнце. */
function landscape(ctx, W, H, dusk) {
  const r = seeded(dusk ? 91 : 17),
    sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  (dusk ? ['#33415f', '#8c6a72', '#e2a35e'] : ['#7fa3bd', '#c4d0c8', '#efdcae']).forEach((c, i) =>
    sky.addColorStop(i / 2, c)
  );
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = dusk ? '#f6d28a' : '#fbf0cd';
  ctx.beginPath();
  ctx.arc(W * (dusk ? 0.68 : 0.27), H * (dusk ? 0.5 : 0.24), H * 0.05, 0, 7);
  ctx.fill();
  ctx.globalAlpha = 1;
  const pal = dusk
    ? ['#75606f', '#5a5162', '#474a4c', '#343c33', '#232a20']
    : ['#9fb0a6', '#8a9f7e', '#79894f', '#6d7434', '#4d5426'];
  pal.forEach((c, k) => {
    const y0 = H * (0.5 + 0.1 * k),
      a = r() * 6,
      f = 1.2 + k * 0.5;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(0, H);
    const Y = x => y0 + H * 0.055 * (Math.sin((x / W) * f * 5 + a) + 0.5 * Math.sin((x / W) * f * 11 + a * 2));
    for (let x = 0; x <= W; x += 4) ctx.lineTo(x, Y(x));
    ctx.lineTo(W, H);
    ctx.fill();
    if (k > 0)
      for (let i = 0; i < 3 + k * 2; i++) {
        const x = r() * W,
          h = H * (0.035 + 0.045 * k) * (0.7 + 0.6 * r()),
          w = h * 0.17;
        ctx.fillStyle = dusk ? '#1d2420' : ['#4c5c3c', '#3f5130', '#354526', '#2a381c', '#22301a'][k];
        ctx.beginPath();
        ctx.ellipse(x, Y(x) - h * 0.45, w, h * 0.55, 0, 0, 7);
        ctx.fill();
      }
  });
  for (let i = 0; i < 2600; i++) {
    const x = r() * W,
      y = r() * H,
      d = ctx.getImageData ? 0 : 0;
    void d;
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = r() < 0.5 ? '#fff3d0' : '#2a2018';
    ctx.fillRect(x, y, 3 + r() * 14, 1 + r() * 2.4);
  }
  ctx.globalAlpha = 1;
}
function leafCard(ctx, S) {
  ctx.clearRect(0, 0, S, S);
  const r = seeded(5);
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.283,
      d = Math.sqrt(r()) * S * 0.38,
      x = S / 2 + Math.cos(a) * d,
      y = S / 2 + Math.sin(a) * d,
      k = 0.7 + r() * 0.5,
      t = 150 + r() * 80;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(r() * 6.283);
    ctx.fillStyle = `rgb(${(t * k) | 0},${((t + 12) * k) | 0},${(t * 0.82 * k) | 0})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, S * 0.085, S * 0.036, 0, 0, 7);
    ctx.fill();
    ctx.restore();
  }
}
const SIZE = {
  ...S1,
  ...S2,
  ...S3,
  parquet: 1024,
  checker: 1024,
  rug: 1024,
  rooftile: 512,
  runner: 512,
  damask: 512,
  gravel: 512,
  grass: 512,
  ashlar: 512,
  paving: 512,
  brick: 512,
  marble: 512,
  marbleDark: 512,
  hedge: 256,
  weave: 256,
  herring: 512,
  knit: 512,
  quiltTex: 256,
  floral: 512,
  check: 256,
  gingham: 128,
  marbledPaper: 256,
  spine: 128,
  cobalt: 256,
  globe: 512,
  bark: 256,
};
/** Возвращает { color, height, S, W } — массивы RGBA; для рисованных — canvas. */
export { EASEL };
export function paint(name, color, scale = 1) {
  if (name === 'painting' || name === 'paintingB') {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 540;
    landscape(c.getContext('2d'), 768, 540, name === 'paintingB');
    return { canvas: c };
  }
  const art = {
    paintingC: ruins,
    paintingD: harbour,
    paintingE: easelFoyer,
    paintingTapA: c => millefleurs(c, false),
    paintingTapB: c => millefleurs(c, true),
    spines,
    folio: c => folio(c, 0),
    typeKeys,
    estateMap,
    portrait0: c => portrait(c, 0),
    portrait1: c => portrait(c, 1),
    portrait2: c => portrait(c, 2),
    portrait3: c => portrait(c, 3),
    portrait4: c => portrait(c, 4),
    ...Object.fromEntries(Array.from({ length: 8 }, (_, k) => ['chalkV' + k, c => visitorChalk(c, k)])),
    chalk0: c => chalk(c, 0),
    chalk1: c => chalk(c, 1),
    chalk2: c => chalk(c, 2),
    chalk3: c => chalk(c, 3),
    chalk4: c => chalk(c, 4),
    void: voidSky,
  }[name];
  if (art) return { canvas: art(document.createElement('canvas')) };
  if (name === 'leaf') {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    leafCard(c.getContext('2d'), 128);
    return { canvas: c, cut: true };
  }
  const f = T[name],
    S = Math.max(64, ((SIZE[name] || 384) * scale) | 0),
    rgb = [16, 8, 0].map(s => ((color >> s) & 255) / 255),
    out = new Uint8Array(S * S * 4),
    h = new Uint8Array(S * S * 4);
  for (let j = 0, k = 0; j < S; j++)
    for (let i = 0; i < S; i++, k += 4) {
      const p = f(i / S, j / S, rgb);
      out[k] = p[0] * 255;
      out[k + 1] = p[1] * 255;
      out[k + 2] = p[2] * 255;
      out[k + 3] = 255;
      h[k] = h[k + 1] = h[k + 2] = clamp(p[3]) * 255;
      h[k + 3] = 255;
    }
  return { data: out, height: h, S };
}

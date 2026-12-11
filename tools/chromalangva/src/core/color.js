// Цветовая математика Хромалангвы 2.0: OKLab / OKLCH (Ottosson 2020), sRGB,
// предел хромы в охвате, ΔE_OK, отображение в охват (CSS Color 4), дихроматия (Machado 2009).
// Без DOM: работает в браузере и в Node.

export const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
export const linearToSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

export function linRgbToOklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

export function oklabToLinRgb([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

export const oklchToOklab = ([L, C, h]) => [L, C * Math.cos((h * Math.PI) / 180), C * Math.sin((h * Math.PI) / 180)];
export function oklabToOklch([L, a, b]) {
  const C = Math.hypot(a, b);
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return [L, C, h];
}

export const srgbToOklab = (rgb) => linRgbToOklab(rgb.map(srgbToLinear));
export const hexToSrgb = (hex) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
};
export const hexToOklch = (hex) => oklabToOklch(srgbToOklab(hexToSrgb(hex)));

const EPS = 1e-6;
export const inGamutLin = (rgb) => rgb.every((v) => v >= -EPS && v <= 1 + EPS);

export function deltaE([L1, a1, b1], [L2, a2, b2]) {
  return Math.hypot(L1 - L2, a1 - a2, b1 - b2);
}

// Наибольшая хрома, при которой (L, C, h) ещё в охвате sRGB.
const cmaxCache = new Map();
export function maxChroma(L, h) {
  const key = Math.round(L * 1000) + ':' + Math.round(h * 10);
  if (cmaxCache.has(key)) return cmaxCache.get(key);
  let lo = 0, hi = 0.5;
  if (L <= 0 || L >= 1) return 0;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (inGamutLin(oklabToLinRgb(oklchToOklab([L, mid, h])))) lo = mid;
    else hi = mid;
  }
  cmaxCache.set(key, lo);
  return lo;
}

// Отображение в охват по CSS Color 4: снижаем хрому, пока обрезанный цвет не станет
// неотличим (ΔE_OK < JND) от необрезанного.
export const JND = 0.02;
export function toGamutOklch([L, C, h]) {
  if (L >= 1) return [1, 0, h];
  if (L <= 0) return [0, 0, h];
  const clip = (lch) => linRgbToOklab(oklabToLinRgb(oklchToOklab(lch)).map((v) => Math.min(1, Math.max(0, v))));
  if (inGamutLin(oklabToLinRgb(oklchToOklab([L, C, h])))) return [L, C, h];
  let lo = 0, hi = C;
  while (hi - lo > 1e-4) {
    const mid = (lo + hi) / 2;
    const lab = oklchToOklab([L, mid, h]);
    if (inGamutLin(oklabToLinRgb(lab))) { lo = mid; continue; }
    if (deltaE(clip([L, mid, h]), lab) < JND) lo = mid; else hi = mid;
  }
  return [L, lo, h];
}

export function oklchToHex(lch) {
  const lin = oklabToLinRgb(oklchToOklab(toGamutOklch(lch)));
  return '#' + lin.map((v) => Math.round(Math.min(1, Math.max(0, linearToSrgb(Math.min(1, Math.max(0, v))))) * 255)
    .toString(16).padStart(2, '0')).join('');
}

// Дихроматия: матрицы Machado, Oliveira, Fernandes (2009), полная выраженность, в линейном RGB.
export const CVD = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
// Тританопия (2.4): Brettel, Viénot, Mollon (1997), две полуплоскости; константы — эталонная
// реализация DaltonLens (libDaltonLens), sRGB, конусы Смита — Покорни
const TRITAN_A = [[1.01277, 0.13548, -0.14826], [-0.01243, 0.86812, 0.14431], [0.07589, 0.80500, 0.11911]];
const TRITAN_B = [[0.93678, 0.18979, -0.12657], [0.06154, 0.81526, 0.12320], [-0.37562, 1.12767, 0.24796]];
const TRITAN_SEP = [0.03901, -0.02788, -0.01113];
export function simulateOklab(lab, kind) {
  if (!kind) return lab;
  const rgb = oklabToLinRgb(lab).map((v) => Math.min(1, Math.max(0, v)));
  const m = kind === 'tritan' ? (rgb[0] * TRITAN_SEP[0] + rgb[1] * TRITAN_SEP[1] + rgb[2] * TRITAN_SEP[2] >= 0 ? TRITAN_A : TRITAN_B) : CVD[kind];
  const out = m.map((row) => Math.min(1, Math.max(0, row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2])));
  return linRgbToOklab(out);
}

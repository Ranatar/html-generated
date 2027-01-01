// Расширение пространства (§7.1–7.2). Хранится логарифм масштаба s = ln a: большие числа e-кратных расширений
// не переполняют его. Закон с формулой даёт s по времени мира; модель с долями вещества интегрируется по такту.

const TAU = 2 * Math.PI, RAD = Math.PI / 180;
export const EXPANSIONS = {
  static: { label: 'не меняется', text: 'a = 1' },
  power: { label: 'степенное: a = (t/t₀)^p', text: 'Начало — горячее плотное состояние в момент t₀ > 0, а не точка.' },
  exponential: { label: 'экспоненциальное: a = exp(Ht)', text: 'Темп расширения постоянен.' },
  cyclic: { label: 'циклическое', text: 'a = 1 + B·sin(2πt/P + φ). Расстояния возвращаются через период, история мира — нет.' },
  inflation: { label: 'инфляция, затем горячее расширение', text: 'N e-кратных расширений с темпом Hᵢ, один выход и степенной закон с p = 1/2.' },
  lcdm: { label: 'по долям вещества и Λ', text: 'H² = H₀²(Ωᵣa⁻⁴ + Ωₘa⁻³ + ΩΛ), плоское пространство.' },
};

/** Доля Λ: остаток до единицы. */
export const lambdaShare = (p) => 1 - p.omegaM - p.omegaR;
const hubbleOf = (s, p) => p.hubble * Math.sqrt(p.omegaR * Math.exp(-4 * s) + p.omegaM * Math.exp(-3 * s) + Math.max(0, lambdaShare(p)));
/** Длительность инфляции. */
export const inflationEnd = (p) => p.inflN / p.inflH;

/** ln a в момент t для законов с формулой; null — закон задан уравнением. */
export function logScale(t, p) {
  switch (p.expansion) {
    case 'power': return p.expP * Math.log1p(t / p.t0) + 0;
    case 'exponential': return p.hubble * t;
    case 'cyclic': return Math.log1p(p.cycB * Math.sin(TAU * (t % p.cycP) / p.cycP + p.cycPhase * RAD)) + 0;
    case 'inflation': { const end = inflationEnd(p); return t <= end ? p.inflH * t : p.inflN + 0.5 * Math.log1p(2 * p.inflH * (t - end)); } // темп на выходе непрерывен
    case 'lcdm': return null;
    default: return 0;
  }
}
/** Темп расширения H = ȧ/a. */
export function hubble(t, s, p) {
  switch (p.expansion) {
    case 'power': return p.expP / (p.t0 + t);
    case 'exponential': return p.hubble;
    case 'cyclic': { const w = TAU / p.cycP, f = w * (t % p.cycP) + p.cycPhase * RAD; return p.cycB * w * Math.cos(f) / (1 + p.cycB * Math.sin(f)); }
    case 'inflation': { const end = inflationEnd(p); return t <= end ? p.inflH : p.inflH / (1 + 2 * p.inflH * (t - end)); }
    case 'lcdm': return hubbleOf(s, p);
    default: return 0;
  }
}
/** Следующее значение s. shift — сдвиг, накопленный при смене закона посреди истории. */
export function advanceScale(s, t, h, p, shift) {
  const f = logScale(t + h, p);
  if (f !== null) return f + shift;
  // ds/dt = H(s): Рунге — Кутта четвёртого порядка, не реже 20 шагов на время 1/H
  const n = Math.min(4096, Math.max(1, Math.ceil(h * hubbleOf(s, p) * 20))), k = h / n;
  for (let i = 0; i < n; i++) { const a = hubbleOf(s, p), b = hubbleOf(s + k * a / 2, p), c = hubbleOf(s + k * b / 2, p), d = hubbleOf(s + k * c, p); s += k * (a + 2 * b + 2 * c + d) / 6; }
  return s;
}
/** Сдвиг, при котором новый закон продолжает масштаб без скачка. */
export const shiftFor = (s, t, p) => { const f = logScale(t, p); return f === null ? 0 : s - f; };

export const PHASES = { static: 'покой', expansion: 'расширение', contraction: 'сжатие', inflation: 'инфляция', hot: 'горячее расширение', accelerated: 'ускоренное расширение' };
/** Фаза — по знаку производной и по закону; ускорение определяется знаком ä. */
export function phaseOf(t, s, p) {
  const H = hubble(t, s, p);
  if (p.expansion === 'inflation') return t < inflationEnd(p) ? 'inflation' : 'hot';
  if (H === 0) return 'static';
  if (H < 0) return 'contraction';
  if (p.expansion === 'exponential' || (p.expansion === 'power' && p.expP > 1)) return 'accelerated';
  if (p.expansion === 'lcdm') return lambdaShare(p) > 0.5 * p.omegaM * Math.exp(-3 * s) + p.omegaR * Math.exp(-4 * s) ? 'accelerated' : 'expansion';
  return 'expansion';
}
/** График на будущее без мира: [[t, ln a]] — для прогноза в конструкторе. */
export function forecast(p, until, n = 200) {
  const out = []; let s = logScale(0, p) ?? 0;
  for (let i = 0; i <= n; i++) { const t = until * i / n; if (i) s = advanceScale(s, until * (i - 1) / n, until / n, p, 0); out.push([t, s]); }
  return out;
}

/** Путь света за такт в сопутствующих координатах: ∫ c dt / a, правило Симпсона. */
export function lightPath(t, s0, s1, h, p, shift) {
  const f = logScale(t + h / 2, p), mid = f === null ? (s0 + s1) / 2 : f + shift;
  return p.c * h * (Math.exp(-s0) + 4 * Math.exp(-mid) + Math.exp(-s1)) / 6;
}

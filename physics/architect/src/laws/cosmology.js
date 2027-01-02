// Расширение пространства (§7.1–7.2). Хранится логарифм масштаба s = ln a: большие числа e-кратных расширений
// не переполняют его. Закон с формулой даёт s по времени мира; модель с долями вещества интегрируется по такту.

const TAU = 2 * Math.PI,
  RAD = Math.PI / 180;
export const EXPANSIONS = {
  static: { label: 'не меняется', text: 'a = 1' },
  power: { label: 'степенное: a = (t/t₀)^p', text: 'Начало — горячее плотное состояние в момент t₀ > 0, а не точка.' },
  exponential: { label: 'экспоненциальное: a = exp(Ht)', text: 'Темп расширения постоянен.' },
  cyclic: {
    label: 'циклическое',
    text: 'a = 1 + B·sin(2πt/P + φ). Расстояния возвращаются через период, история мира — нет.',
  },
  inflation: {
    label: 'инфляция, затем горячее расширение',
    text: 'N e-кратных расширений с темпом Hᵢ, один выход и горячая фаза: чистое излучение с p = 1/2 либо вещество, излучение и Λ — тогда позже начнётся новое ускорение.',
  },
  lcdm: { label: 'по долям вещества и Λ', text: 'H² = H₀²(Ωᵣa⁻⁴ + Ωₘa⁻³ + ΩΛ), плоское пространство.' },
};

/** Доля Λ: остаток до единицы. */
export const lambdaShare = p => 1 - p.omegaM - p.omegaR;
const hubbleOf = (s, p) =>
  p.hubble * Math.sqrt(p.omegaR * Math.exp(-4 * s) + p.omegaM * Math.exp(-3 * s) + Math.max(0, lambdaShare(p)));
/** Длительность инфляции. */
export const inflationEnd = p => p.inflN / p.inflH;

/** После инфляции идёт закон с долями вещества, излучения и Λ. */
export const sharesAfter = p => p.expansion === 'inflation' && p.inflExit === 'shares';
/** Подходят ли доли к выходу из инфляции: темп на выходе должен быть выше того, к которому ведёт одна Λ. */
export const exitFits = p =>
  !sharesAfter(p) ||
  (p.omegaM + p.omegaR > 0 && p.inflH > p.hubble * Math.sqrt(Math.max(0, lambdaShare(p))) * (1 + 1e-9) && p.hubble > 0);
/** ln a модели с долями, при котором её темп равен темпу инфляции: оттуда она и продолжается, поэтому темп на выходе непрерывен. */
function joinOf(p) {
  let lo = -400,
    hi = 400;
  for (let i = 0; i < 200; i++) {
    const m = (lo + hi) / 2;
    if (m === lo || m === hi) break;
    if (hubbleOf(m, p) > p.inflH) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}
/** ds/dt = H(s): Рунге — Кутта четвёртого порядка, не реже 20 шагов на время 1/H. */
function integrate(s, h, p) {
  const n = Math.min(4096, Math.max(1, Math.ceil(h * hubbleOf(s, p) * 20))),
    k = h / n;
  for (let i = 0; i < n; i++) {
    const a = hubbleOf(s, p),
      b = hubbleOf(s + (k * a) / 2, p),
      c = hubbleOf(s + (k * b) / 2, p),
      d = hubbleOf(s + k * c, p);
    s += (k * (a + 2 * b + 2 * c + d)) / 6;
  }
  return s;
}
/** ln a в момент t для законов с формулой; null — закон задан уравнением. */
export function logScale(t, p) {
  switch (p.expansion) {
    case 'power':
      return p.expP * Math.log1p(t / p.t0) + 0;
    case 'exponential':
      return p.hubble * t;
    case 'cyclic':
      return Math.log1p(p.cycB * Math.sin((TAU * (t % p.cycP)) / p.cycP + p.cycPhase * RAD)) + 0;
    case 'inflation': {
      const end = inflationEnd(p);
      return t <= end ? p.inflH * t : sharesAfter(p) ? null : p.inflN + 0.5 * Math.log1p(2 * p.inflH * (t - end));
    } // темп на выходе непрерывен
    case 'lcdm':
      return null;
    default:
      return 0;
  }
}
/** Темп расширения H = ȧ/a. shift — сдвиг масштаба, накопленный при смене закона. */
export function hubble(t, s, p, shift = 0) {
  switch (p.expansion) {
    case 'power':
      return p.expP / (p.t0 + t);
    case 'exponential':
      return p.hubble;
    case 'cyclic': {
      const w = TAU / p.cycP,
        f = w * (t % p.cycP) + p.cycPhase * RAD;
      return (p.cycB * w * Math.cos(f)) / (1 + p.cycB * Math.sin(f));
    }
    case 'inflation': {
      const end = inflationEnd(p);
      return t <= end
        ? p.inflH
        : sharesAfter(p)
          ? hubbleOf(s - shift - p.inflN + joinOf(p), p)
          : p.inflH / (1 + 2 * p.inflH * (t - end));
    }
    case 'lcdm':
      return hubbleOf(s, p);
    default:
      return 0;
  }
}
/** Следующее значение s. shift — сдвиг, накопленный при смене закона посреди истории. */
export function advanceScale(s, t, h, p, shift) {
  const f = logScale(t + h, p);
  if (f !== null) return f + shift;
  if (p.expansion !== 'inflation') return integrate(s, h, p);
  // выход внутри такта: сначала остаток инфляции, затем закон с долями
  const end = inflationEnd(p),
    from = shift + p.inflN - joinOf(p);
  return t < end ? integrate(joinOf(p), t + h - end, p) + from : integrate(s - from, h, p) + from;
}
/** Сдвиг, при котором новый закон продолжает масштаб без скачка. */
export const shiftFor = (s, t, p) => {
  const f = logScale(t, p);
  if (f !== null) return s - f;
  if (!sharesAfter(p)) return 0;
  const join = joinOf(p);
  return s - (integrate(join, t - inflationEnd(p), p) + p.inflN - join);
};

export const PHASES = {
  static: 'покой',
  expansion: 'расширение',
  contraction: 'сжатие',
  inflation: 'инфляция',
  hot: 'горячее расширение',
  accelerated: 'ускоренное расширение',
};
/** Фаза — по знаку производной и по закону; ускорение определяется знаком ä. */
const speeds = (s, p) => lambdaShare(p) > 0.5 * p.omegaM * Math.exp(-3 * s) + p.omegaR * Math.exp(-4 * s);
export function phaseOf(t, s, p, shift = 0) {
  const H = hubble(t, s, p, shift);
  if (p.expansion === 'inflation')
    return t < inflationEnd(p)
      ? 'inflation'
      : sharesAfter(p) && speeds(s - shift - p.inflN + joinOf(p), p)
        ? 'accelerated'
        : 'hot';
  if (H === 0) return 'static';
  if (H < 0) return 'contraction';
  if (p.expansion === 'exponential' || (p.expansion === 'power' && p.expP > 1)) return 'accelerated';
  if (p.expansion === 'lcdm') return speeds(s, p) ? 'accelerated' : 'expansion';
  return 'expansion';
}
/** Доли вещества, излучения и Λ в общей плотности сейчас; null — у закона их нет. */
export function sharesAt(t, s, p, shift = 0) {
  const x = p.expansion === 'lcdm' ? s : sharesAfter(p) && t > inflationEnd(p) ? s - shift - p.inflN + joinOf(p) : null;
  if (x === null) return null;
  const m = p.omegaM * Math.exp(-3 * x),
    r = p.omegaR * Math.exp(-4 * x),
    l = Math.max(0, lambdaShare(p)),
    all = m + r + l;
  return all > 0 ? { shareM: m / all, shareR: r / all, shareL: l / all } : null;
}
/** График на будущее без мира: [[t, ln a]] — для прогноза в конструкторе. */
export function forecast(p, until, n = 200) {
  const out = [];
  let s = logScale(0, p) ?? 0;
  for (let i = 0; i <= n; i++) {
    const t = (until * i) / n;
    if (i) s = advanceScale(s, (until * (i - 1)) / n, until / n, p, 0);
    out.push([t, s]);
  }
  return out;
}

/** Последовательность фаз закона: [{phase, from, to, a}] — время начала и конца, ln a в начале. Для конструктора: до запуска видно, что за чем наступит. */
export function timeline(p, until, n = 2400) {
  const out = [];
  let s = logScale(0, p) ?? 0;
  for (let i = 0; i <= n; i++) {
    const t = (until * i) / n;
    if (i) s = advanceScale(s, (until * (i - 1)) / n, until / n, p, 0);
    const phase = phaseOf(t, s, p, 0),
      last = out[out.length - 1];
    if (!last || last.phase !== phase) {
      if (last) last.to = t;
      out.push({ phase, from: t, to: until, lnScale: s });
    }
  }
  return out;
}
/** Путь света за такт в сопутствующих координатах: ∫ c dt / a, правило Симпсона. */
export function lightPath(t, s0, s1, h, p, shift) {
  const f = logScale(t + h / 2, p),
    mid = f === null ? (s0 + s1) / 2 : f + shift;
  return (p.c * h * (Math.exp(-s0) + 4 * Math.exp(-mid) + Math.exp(-s1))) / 6;
}

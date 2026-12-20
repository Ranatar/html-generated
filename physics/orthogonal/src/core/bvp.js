// Поле с условиями в прошлом и будущем. Волновое уравнение ортогонального мира (одно измерение пространства):
//   ∂²ₜψ + ∂²ₓψ + ω²ₘψ = 0 — эллиптическое. Для гармоники e^{ikx}: ψ̈ = (k² − ω²ₘ)ψ.
// Задача Коши (ψ и ψ̇ в начале) некорректна: гармоники k > ω_m растут как e^{κt}. Зато задача с условиями
// на обоих концах, ψ(0) и ψ(T), корректна: такие гармоники затухают от концов внутрь; конечное число
// колеблющихся гармоник (k < ω_m) решается, если sin(νT) ≠ 0.
// У нас (уравнение Клейна — Гордона ∂²ₜψ − ∂²ₓψ + ω²ₘψ = 0) все гармоники колеблются с ν = √(k² + ω²ₘ),
// и делители sin(νT) сколь угодно малы при больших k — условия в двух моментах противоречат друг другу.
import { fft1 } from './waves.js';

// Множитель и решение для одной гармоники: ψ_k(t) = ψ₀·f(T − t) + ψ_T·f(t), где f(s) = sin(νs)/sin(νT) или sh(κs)/sh(κT).
export function modeLaw(sigma, k, T) {
  const q = sigma > 0 ? 1 - k * k : -(k * k + 1); // ν² (если > 0 — колебание), иначе −κ²
  if (q > 1e-12) { const nu = Math.sqrt(q), d = Math.sin(nu * T); return { kind: 'osc', nu, div: d, f: (s) => Math.sin(nu * s) / d, amp: 1 / Math.abs(d) }; }
  if (q < -1e-12) { const ka = Math.sqrt(-q), d = Math.sinh(ka * T); return { kind: 'exp', nu: ka, div: d, f: (s) => (ka * T > 700 ? Math.exp(ka * (s - T)) : Math.sinh(ka * s) / d), amp: 1 }; }
  return { kind: 'lin', nu: 0, div: T, f: (s) => s / T, amp: 1 };
}
// Для нашего мира q = −(k² + 1) < 0 означало бы рост — но у нас знак другой: ψ̈ = −(k² + 1)ψ, колебание с ν² = k² + 1.
export function modeLawOurs(k, T) {
  const nu = Math.sqrt(k * k + 1), d = Math.sin(nu * T);
  return { kind: 'osc', nu, div: d, f: (s) => Math.sin(nu * s) / d, amp: 1 / Math.abs(d) };
}
const law = (sigma, k, T) => (sigma > 0 ? modeLaw(1, k, T) : modeLawOurs(k, T));

// Решение на сетке N×nt: x ∈ [0, L) (период), t ∈ [0, T]. a0, aT — данные (длины N). Возвращает строки поля и множители.
export function solve(sigma, a0, aT, L, T, nt) {
  const N = a0.length;
  const r0 = Float64Array.from(a0), i0 = new Float64Array(N), rT = Float64Array.from(aT), iT = new Float64Array(N);
  fft1(r0, i0, false); fft1(rT, iT, false);
  const laws = [];
  for (let j = 0; j < N; j++) { const n = j < N / 2 ? j : j - N; laws.push(law(sigma, 2 * Math.PI * n / L, T)); }
  const rows = [], re = new Float64Array(N), im = new Float64Array(N);
  for (let it = 0; it <= nt; it++) {
    const t = T * it / nt;
    for (let j = 0; j < N; j++) { const a = laws[j].f(T - t), b = laws[j].f(t); re[j] = r0[j] * a + rT[j] * b; im[j] = i0[j] * a + iT[j] * b; }
    fft1(re, im, true);
    rows.push(Float64Array.from(re));
  }
  let ampMax = 0; for (const l of laws) ampMax = Math.max(ampMax, l.amp);
  return { rows, laws, ampMax };
}

// Данные: импульс (гауссов волновой пакет с несущей k₀ < ω_m) в точке x₀ или шум.
export function packet(N, L, x0, w, k0, amp = 1) {
  const out = new Float64Array(N);
  for (let i = 0; i < N; i++) { let d = i * L / N - x0; d -= L * Math.round(d / L); out[i] = amp * Math.exp(-d * d / (2 * w * w)) * Math.cos(k0 * d); }
  return out;
}
export function noise(N, R, amp = 1) { const out = new Float64Array(N); for (let i = 0; i < N; i++) out[i] = amp * (2 * R() - 1); return out; }

// Наибольшее усиление 1/|делитель| среди N гармоник на круге длины L — для оценки корректности.
export function maxAmp(sigma, N, L, T) {
  let m = 0;
  for (let j = 0; j <= N / 2; j++) { const k = 2 * Math.PI * j / L; m = Math.max(m, (sigma > 0 ? modeLaw(1, k, T) : modeLawOurs(k, T)).amp); }
  return m;
}

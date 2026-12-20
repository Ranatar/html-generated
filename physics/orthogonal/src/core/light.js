// Свет ортогонального мира.
// Волновое уравнение ∂²ₓA + ∂²ᵧA + ∂²_zA + ∂²ₜA + ω²ₘA = 0 даёт для плоской волны |k|² + ω² = ω²ₘ:
// точка (κ, ν) лежит на окружности. Единицы: ν_max = 1 (а ω_m = 2π), скорость синего света = 1.
// Удобный параметр — угол φ на окружности: κ = sin φ, ν = cos φ, скорость пакета v = κ/ν = tg φ.
// То есть скорость света — тангенс того же угла, что и у мировой линии: свет идёт вдоль своего волнового вектора.
//   φ → 0°: v → 0, длина волны → ∞ (инфракрасный предел), временна́я частота максимальна;
//   φ → 90°: v → ∞, длина волны минимальна λ_min = 1/ν_max (фиолетовый предел), временна́я частота → 0.
import { HALF_PI } from './metric.js';

export const DEG = Math.PI / 180;
export const BLUE_PHI = Math.PI / 4; // синий: v = 1

// Видимая полоса: φ от 45° − w до 45° + w (по умолчанию w = 10°: красный v ≈ 0,70, фиолетовый v ≈ 1,43).
export const DEFAULT_HALF_WIDTH = 10 * DEG;
export function band(halfWidth = DEFAULT_HALF_WIDTH) {
  const w = Math.max(0.5 * DEG, Math.min(44 * DEG, halfWidth));
  return { red: BLUE_PHI - w, violet: BLUE_PHI + w, w };
}

// Всё о луче с углом φ (0 < φ < 90°).
export function ray(phi) {
  const k = Math.sin(phi), nu = Math.cos(phi);
  return {
    phi,
    kappa: k, nu,
    v: nu < 1e-12 ? Infinity : k / nu,
    lambda: k < 1e-12 ? Infinity : 1 / k,   // длина волны в единицах 1/ν_max
    period: nu < 1e-12 ? Infinity : 1 / nu,
    E: nu,   // энергия ∝ временно́й частоте (в долях массы фотона)
    p: k,    // импульс ∝ пространственной
  };
}
export const phiFromV = (v) => (v === Infinity ? HALF_PI : Math.atan(Math.abs(v)));
export const vOfPhi = (phi) => ray(phi).v;

// Нормированное положение в видимой полосе: 0 — красный край, 1 — фиолетовый; вне полосы — <0 или >1.
export function bandPos(phi, b) { return (phi - b.red) / (b.violet - b.red); }
export function isVisible(phi, b) { const u = bandPos(phi, b); return u >= 0 && u <= 1; }
// Условное соответствие нашей шкале нанометров: красный край 700 нм, фиолетовый 400 нм.
export function nmOfPhi(phi, b) { return 700 - 300 * bandPos(phi, b); }
export function phiOfNm(nm, b) { return b.red + (700 - nm) / 300 * (b.violet - b.red); }

// Луч, увиденный наблюдателем, движущимся вдоль x с углом a (поворот волнового вектора на −a).
// ψ — угол луча в отсчёте наблюдателя в (−180°, 180°]: знак sin ψ — направление по x,
// cos ψ < 0 — луч идёт назад по времени наблюдателя (испускание и поглощение меняются ролями).
export function dopplerRay(psi, a) {
  let q = psi - a;
  while (q > Math.PI) q -= 2 * Math.PI;
  while (q <= -Math.PI) q += 2 * Math.PI;
  const c = Math.cos(q);
  const kind = Math.abs(c) < 1e-9 ? 'infinite' : c < 0 ? 'reversed' : 'normal';
  // «Видимый» угол на окружности: для обращённого луча — отражённый в первую четверть.
  const phiEff = Math.min(Math.abs(q), Math.PI - Math.abs(q));
  return { psi: q, dir: Math.sign(Math.sin(q)) || 0, kind, phi: phiEff, v: kind === 'infinite' ? Infinity : Math.abs(Math.tan(q)) };
}

// Модель спектра излучения (не вывод из теории): гладкий горб внутри [0°, 90°] с максимумом у синего.
// Нужна только для яркостей неба и состава «белого» импульса; на странице помечена как модель.
export function emissionWeight(phi) {
  if (phi <= 0 || phi >= HALF_PI) return 0;
  const s = Math.sin(2 * phi);
  return s * s;
}

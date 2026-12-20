// Метрика с параметром знака σ: ds² = dt² + σ·|dx|².
//   σ = +1 — ортогональный мир (евклидово пространство-время, отсчёты — повороты);
//   σ = −1 — наш мир (Минковский, отсчёты — бусты);
//   σ =  0 — вырожденный галилеев случай (только для вводного слайдера).
// Вся кинематика пишется одним кодом через «обобщённые» косинус и синус C_σ, S_σ.

export const ORTHO = 1;
export const OURS = -1;
export const HALF_PI = Math.PI / 2;

// Обобщённые cos/sin: при σ > 0 — cos/sin угла √σ·a (делённые как надо), при σ < 0 — ch/sh, при σ = 0 — 1 и a.
// Для σ = ±1 это просто cos/sin и ch/sh; промежуточные σ нужны лишь вводному режиму.
export function C(sigma, a) {
  if (sigma > 0) return Math.cos(Math.sqrt(sigma) * a);
  if (sigma < 0) return Math.cosh(Math.sqrt(-sigma) * a);
  return 1;
}
export function S(sigma, a) {
  if (sigma > 0) { const r = Math.sqrt(sigma); return Math.sin(r * a) / r; }
  if (sigma < 0) { const r = Math.sqrt(-sigma); return Math.sinh(r * a) / r; }
  return a;
}

// Квадрат интервала и собственное время отрезка.
export function interval2(sigma, dt, dx, dy = 0, dz = 0) { return dt * dt + sigma * (dx * dx + dy * dy + dz * dz); }
export function properTime(sigma, dt, dx, dy = 0, dz = 0) {
  const q = interval2(sigma, dt, dx, dy, dz);
  return q >= 0 ? Math.sqrt(q) : NaN; // NaN — пространственноподобный отрезок (только у нас)
}

// Угол (быстрота) мировой линии по скорости и обратно.
// В ортогональном мире скорость — тангенс угла с осью времени: v = tg θ; ∞ при θ = 90°, дальше — обращённое движение.
export function angleFromV(sigma, v) {
  if (sigma > 0) {
    if (v === Infinity) return HALF_PI;
    if (v === -Infinity) return -HALF_PI;
    return Math.atan(v * Math.sqrt(sigma)) / Math.sqrt(sigma);
  }
  if (sigma < 0) {
    const r = Math.sqrt(-sigma);
    const u = Math.max(-0.999999999, Math.min(0.999999999, v * r));
    return Math.atanh(u) / r;
  }
  return v;
}
export function vFromAngle(sigma, a) {
  const c = C(sigma, a);
  if (sigma > 0 && Math.abs(c) < 1e-12) return a > 0 ? Infinity : -Infinity;
  return S(sigma, a) / c;
}

// Переход в отсчёт тела с углом a: события (t, x) → (t′, x′).
//   ортогональный: t′ = t cos a + x sin a,  x′ = −t sin a + x cos a  (поворот на −a)
//   наш:           t′ = t ch a − x sh a,    x′ = −t sh a + x ch a   (буст)
// Единая запись: t′ = C·t + σ·S·x,  x′ = −S·t + C·x.
export function toFrame(sigma, a, t, x) {
  const c = C(sigma, a), s = S(sigma, a);
  return [c * t + sigma * s * x, -s * t + c * x];
}
export function fromFrame(sigma, a, tp, xp) { return toFrame(sigma, -a, tp, xp); }

// Сложение скоростей: v = (v₁ + v₂)/(1 − σ v₁ v₂). В ортогональном мире v₁v₂ = 1 даёт бесконечность.
export function addVelocities(sigma, v1, v2) {
  if (sigma > 0) return vFromAngle(sigma, angleFromV(sigma, v1) + angleFromV(sigma, v2));
  return (v1 + v2) / (1 - sigma * v1 * v2);
}

// Направление линии одновременности для тела с углом a (перпендикуляр в метрике): (t, x) = (−σS, C).
export function simultaneityDir(sigma, a) { return [-sigma * S(sigma, a), C(sigma, a)]; }

// Длина движущегося стержня собственной длины L (сечение мировой полосы нашей линией одновременности).
export function movingLength(sigma, L, a) { return L / C(sigma, a); }
// Сколько координатного времени проходит за единицу собственного у движущихся часов.
export function coordPerProper(sigma, a) { return C(sigma, a); }

// Калибровочная кривая «единица собственного времени»: t² + σ x² = R². Возвращает t ≥ 0 или NaN.
export function calibrationT(sigma, x, R = 1) {
  const q = R * R - sigma * x * x;
  return q >= 0 ? Math.sqrt(q) : NaN;
}

// Состояние скорости для подписи: обычная, бесконечная, обращённая.
export function motionKind(sigma, a) {
  if (sigma <= 0) return 'normal';
  const d = Math.abs(a) - HALF_PI;
  if (Math.abs(d) < 1e-9) return 'infinite';
  return d > 0 ? 'reversed' : 'normal';
}

// ── четырёхмерная геометрия (евклидова в ортогональном мире) ──
// Векторы — массивы [t, x, y, z].
export const dot4 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
export const norm4 = (a) => Math.sqrt(dot4(a, a));
// Поворот в плоскости (t, n), где n — единичный пространственный вектор: переход к наблюдателю,
// движущемуся вдоль n с углом a. Возвращает функцию преобразования 4-векторов.
export function rotationTN(a, n) {
  const c = Math.cos(a), s = Math.sin(a);
  return (v) => {
    const xn = v[1] * n[0] + v[2] * n[1] + v[3] * n[2];
    const t2 = c * v[0] + s * xn;
    const xn2 = -s * v[0] + c * xn;
    const d = xn2 - xn;
    return [t2, v[1] + d * n[0], v[2] + d * n[1], v[3] + d * n[2]];
  };
}

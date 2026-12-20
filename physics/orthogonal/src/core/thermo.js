// Термодинамика ортогонального мира (по заметкам Игана «Riemannian Thermodynamics»).
// Частица массы m: m² = E² + p², энергия E = m cos θ падает с ростом скорости.
// Объём фазового пространства оболочки энергии: Ω ∝ E·√(m² − E²) (у нас ∝ E·√(E² − m²)).
// Температура T = Ω/(dΩ/dE): у них она меняет знак при E = m/√2 (скорость 1), где Ω максимален.
// Единицы: m = 1, ħ = k = 1, ω_m = 1 (масса фотона).

// Одна частица: температура как функция энергии (у нас — монотонно растёт с энергией).
export function particleT(sigma, E, m = 1) {
  if (sigma > 0) return E * (m * m - E * E) / (m * m - 2 * E * E);
  return E * (E * E - m * m) / (2 * E * E - m * m);
}
export function phaseVolume(sigma, E, m = 1) {
  const q = sigma > 0 ? m * m - E * E : E * E - m * m;
  return q > 0 ? E * Math.sqrt(q) : 0;
}

// Идеальный газ (разреженный): средняя энергия на частицу при обратной температуре β (β > 0 — T > 0).
// Статсумма одной частицы ∝ ∫₀¹ exp(−βm√(1 − s²))·s² ds, s = p/m; ⟨E⟩ = m·⟨√(1 − s²)⟩ с этим весом.
// Пределы: β → +∞ (T → 0⁺) — ⟨E⟩ → 0 (все бесконечно быстры); β = 0 — ⟨E⟩ = 3π/16·m ≈ 0,589m;
// β → −∞ (T → 0⁻) — ⟨E⟩ → m (все покоятся). Обычное медленное вещество — при малой ОТРИЦАТЕЛЬНОЙ температуре.
const NQ = 400;
export function gasMeanEnergy(beta, m = 1) {
  // интегрирование по s ∈ [0, 1] с подстановкой s = sin u (гладкая сетка у края)
  let num = 0, den = 0, mx = -Infinity;
  const vals = [];
  for (let i = 0; i < NQ; i++) {
    const u = (i + 0.5) / NQ * Math.PI / 2, s = Math.sin(u), c = Math.cos(u);
    const lw = -beta * m * c; vals.push([s, c, lw]); if (lw > mx) mx = lw;
  }
  for (const [s, c, lw] of vals) { const w = s * s * c * Math.exp(lw - mx); num += w * c; den += w; } // ds = cos u du
  return m * num / den;
}
// Обратная задача: β по средней энергии на частицу (⟨E⟩ монотонно растёт при убывании β).
export function betaOfEnergy(e, m = 1) {
  const x = e / m;
  if (x <= 0) return Infinity;
  if (x >= 1) return -Infinity;
  let lo = -2000, hi = 2000;
  for (let k = 0; k < 200; k++) { const mid = (lo + hi) / 2; if (gasMeanEnergy(mid, m) > e) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
export const ZERO_BETA_ENERGY = 3 * Math.PI / 16;

// Излучение абсолютно чёрного тела (полость), по Игану: частоты ω ∈ [0, ω_m].
//   плотность энергии u(ω) ∝ ω²·√(ω²_m − ω²)/(e^{ω/T} − 1),
//   испускаемая мощность I(ω) ∝ ω·(ω²_m − ω²)/(e^{ω/T} − 1); классический предел — перевёрнутая парабола с пиком в ω = 0.
// Связь с углом на окружности дисперсии: ω = ω_m·cos φ (ω → 0 — бесконечно быстрый свет).
export function planckU(omega, T, wm = 1) {
  if (omega <= 0 || omega >= wm || T <= 0) return 0;
  return omega * omega * Math.sqrt(wm * wm - omega * omega) / Math.expm1(omega / T);
}
export function planckI(omega, T, wm = 1) {
  if (omega <= 0 || omega >= wm || T <= 0) return 0;
  return omega * (wm * wm - omega * omega) / Math.expm1(omega / T);
}
export function classicalI(omega, T, wm = 1) { return omega >= wm || T <= 0 ? 0 : T * (wm * wm - omega * omega); }

// ── газ из частиц: столкновения в евклидовом пространстве-времени ──
// Частица — единичный 4-вектор скорости u = (cos θ, sin θ·n) (масса 1). Упругое столкновение пары:
// суммарный вектор P = u₁ + u₂ сохраняется, полуразность D = (u₁ − u₂)/2 ⊥ P поворачивается
// случайно в трёхмерном подпространстве, перпендикулярном P; так массы сохраняются, а выбор
// равномерен — газ идёт к максимуму фазового объёма. Повороты, дающие E ≤ 0 (обращение), отбрасываются.
export function gaussRand(R) {
  let u = 0, v = 0; while (u === 0) u = R(); while (v === 0) v = R();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
export function makeGas(n, speed, R, spread = 0.15) {
  const g = new Float64Array(n * 4);
  for (let i = 0; i < n; i++) {
    const v = Math.max(0, speed * (1 + spread * gaussRand(R)));
    const th = Math.atan(v);
    let x = gaussRand(R), y = gaussRand(R), z = gaussRand(R); const l = Math.hypot(x, y, z) || 1;
    g[4 * i] = Math.cos(th); g[4 * i + 1] = Math.sin(th) * x / l; g[4 * i + 2] = Math.sin(th) * y / l; g[4 * i + 3] = Math.sin(th) * z / l;
  }
  return g;
}
export function collide(a, i, b, j, R) {
  if (a === b && i === j) return false;
  const P = [a[4 * i] + b[4 * j], a[4 * i + 1] + b[4 * j + 1], a[4 * i + 2] + b[4 * j + 2], a[4 * i + 3] + b[4 * j + 3]];
  const D = [(a[4 * i] - b[4 * j]) / 2, (a[4 * i + 1] - b[4 * j + 1]) / 2, (a[4 * i + 2] - b[4 * j + 2]) / 2, (a[4 * i + 3] - b[4 * j + 3]) / 2];
  const dl = Math.hypot(...D);
  const pl = Math.hypot(...P);
  if (pl < 1e-12 || dl < 1e-15) return false;
  const ph = P.map((x) => x / pl);
  for (let tries = 0; tries < 6; tries++) {
    const w = [gaussRand(R), gaussRand(R), gaussRand(R), gaussRand(R)];
    const d = w[0] * ph[0] + w[1] * ph[1] + w[2] * ph[2] + w[3] * ph[3];
    for (let k = 0; k < 4; k++) w[k] -= d * ph[k];
    const wl = Math.hypot(...w); if (wl < 1e-12) continue;
    const Dn = w.map((x) => x / wl * dl);
    const e1 = P[0] / 2 + Dn[0], e2 = P[0] / 2 - Dn[0];
    if (e1 <= 0 || e2 <= 0) continue;
    for (let k = 0; k < 4; k++) { a[4 * i + k] = P[k] / 2 + Dn[k]; b[4 * j + k] = P[k] / 2 - Dn[k]; }
    return true;
  }
  return false;
}
export function meanEnergy(g) { let s = 0; const n = g.length / 4; for (let i = 0; i < n; i++) s += g[4 * i]; return s / n; }
// Перемешивание: nIn столкновений внутри каждого газа и nX — между газами.
export function stepGases(A, B, R, nIn, nX) {
  const na = A.length / 4, nb = B.length / 4;
  for (let k = 0; k < nIn; k++) {
    collide(A, Math.floor(R() * na), A, Math.floor(R() * na), R);
    collide(B, Math.floor(R() * nb), B, Math.floor(R() * nb), R);
  }
  for (let k = 0; k < nX; k++) collide(A, Math.floor(R() * na), B, Math.floor(R() * nb), R);
}

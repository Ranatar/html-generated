// Частицы и античастицы, спин. Иган, «Riemannian Quantum Mechanics [Extra]».
// Квант поля задаётся четырёхвектором k с |k| = m. Энергия всегда положительна: E = |k_t|; знак k_t относительно
// оси времени наблюдателя решает, частица это или античастица (с противоположным зарядом). В римановом мире
// смена отсчёта — поворот, и знак k_t меняется непрерывным поворотом: разделение на частицы и античастицы
// зависит от наблюдателя. У нас знак временной составляющей времениподобного вектора бустом не меняется.

// Вершина «линия заряженной частицы + фотон»: k + p_in = p_out (стрелка заряда — от p_in к p_out).
// |p_in| = |p_out| = m, |k| = M. Евклидов треугольник со сторонами m, m, M: нужно M ≤ 2m.
// Вершина в плоскости (t, x); orient — угол биссектрисы p_in и p_out от оси t.
export function vertex(m, M, orient) {
  if (M > 2 * m) return null;
  const half = Math.asin(M / (2 * m));
  const pin = [m * Math.cos(orient - half), m * Math.sin(orient - half)];
  const pout = [m * Math.cos(orient + half), m * Math.sin(orient + half)];
  const k = [pout[0] - pin[0], pout[1] - pin[1]];
  return { pin, pout, k, opening: 2 * half };
}
// Вектор в отсчёте наблюдателя с осью времени под углом a к оси t: (t′, x′).
export const inFrame = (v, a) => [v[0] * Math.cos(a) + v[1] * Math.sin(a), -v[0] * Math.sin(a) + v[1] * Math.cos(a)];

// Рассказ наблюдателя: кто входит в вершину и кто выходит.
// Линия заряда: вход p_in — частица, если t′ > 0, иначе выходящая античастица с импульсом −p_in;
// выход p_out — частица, если t′ > 0, иначе входящая античастица с −p_out. Фотон k: входит, если t′ > 0, иначе выходит с −k.
export function story(vx, a) {
  const tin = inFrame(vx.pin, a)[0], tout = inFrame(vx.pout, a)[0], tk = inFrame(vx.k, a)[0];
  const before = [], after = [];
  (tin >= 0 ? before : after).push(tin >= 0 ? 'частица' : 'античастица');
  (tout >= 0 ? after : before).push(tout >= 0 ? 'частица' : 'античастица');
  (tk >= 0 ? before : after).push('фотон');
  let name;
  const nb = before.length, hasAnti = before.includes('античастица') || after.includes('античастица');
  if (before.length === 1 && before[0] === 'фотон') name = 'рождение пары';
  else if (after.length === 1 && after[0] === 'фотон') name = 'аннигиляция';
  else if (before.includes('фотон')) name = hasAnti ? 'античастица поглощает фотон' : 'частица поглощает фотон';
  else name = hasAnti ? 'античастица испускает фотон' : 'частица испускает фотон';
  return { before, after, name, t: { pin: tin, pout: tout, k: tk }, n: nb };
}

// Спин. SO(4) = (SU(2) × SU(2))/Z₂: поворот четырёхвектора x ↦ q_L·x·q̄_R (x — кватернион t + xi + yj + zk).
// Поворот на α в плоскости (t, x) и на β в плоскости (y, z): q_L = e^{iθ_L}, q_R = e^{iθ_R}, θ_L = (α + β)/2, θ_R = (β − α)/2.
// Левый спинор (½, 0) умножается на q_L, правый (0, ½) — на q_R.
export function isoclinic(alpha, beta) { return { thL: (alpha + beta) / 2, thR: (beta - alpha) / 2 }; }
const qmul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
export function rotateByQuaternions(thL, thR, v) {
  const qL = [Math.cos(thL), Math.sin(thL), 0, 0], qRc = [Math.cos(thR), -Math.sin(thR), 0, 0];
  return qmul(qmul(qL, v), qRc);
}
export function rotate4(alpha, beta, v) {
  const [t, x, y, z] = v, ca = Math.cos(alpha), sa = Math.sin(alpha), cb = Math.cos(beta), sb = Math.sin(beta);
  return [ca * t - sa * x, sa * t + ca * x, cb * y - sb * z, sb * y + cb * z];
}

// ── Распад фотона в пару на древесном уровне ──
// Вершина e·ψ†γ^μψ·A_μ (Иган). Евклидовы γ эрмитовы, {γ^μ, γ^ν} = 2δ^{μν}; сумма по спинам Σuu† = γ·p + m.
// След: Σ|M|² ∝ e²·Tr[(γ·p′ + m)γ·ε(γ·p + m)γ·ε], сумма по трём поляризациям Σεε = δ − kk/M².
// При k = p′ − p, |p| = |p′| = m, |k| = M: Σ_pol Σ_spin |M|² = 4e²(2m² + M²) (знак при p·p′ — евклидов).
// Полная формула (нормировка состояний ⟨p|p′⟩ = 2E(2π)³δ³ — та же, что у нас):
//   Γ = (1/2M)·(1/3)Σ|M|²·Φ₂,  Φ₂ = ∫ d³p₁/((2π)³2E₁) d³p₂/((2π)³2E₂) (2π)⁴δ⁴(k − p₁ − p₂).
// В «покое» фотона у них E = √(m² − q²) = M/2, q = √(m² − M²/4), |d(E₁+E₂)/dq| = 2q/E ⇒ Φ₂ = q/(4πM)
// (у нас E = √(m² + q²), |d(E₁+E₂)/dq| = 2q/E, q = √(M²/4 − m²) — то же выражение q/(4πM)).
// С e² = 4πα: Γ = (2α/3)(2m² + M²)·q/M², то есть
//   у них Γ = (α/3)·M·(1 + 2m²/M²)·√(4m²/M² − 1),  M ≤ 2m;
//   у нас Γ = (α/3)·M·(1 + 2m²/M²)·√(1 − 4m²/M²),  M ≥ 2m (известная формула для массивного фотона).
// Числовая проверка — phaseSpace(): интеграл с δ-функцией, снятой численно.
export function traceSum(m, M) { return 4 * (2 * m * m + M * M); } // одинаково по виду в обоих мирах (у нас — с минковскими знаками)
export function pairRate(sigma, m, M, alpha = 1) {
  const r = 4 * m * m / (M * M), f = (1 + 2 * m * m / (M * M)) * alpha * M / 3;
  if (sigma > 0) return r >= 1 ? f * Math.sqrt(r - 1) : 0;
  return r <= 1 ? f * Math.sqrt(1 - r) : 0;
}
// Проверка следа по компонентам: Tr[γ^aγ^bγ^cγ^d] = 4(δ^{ab}δ^{cd} − δ^{ac}δ^{bd} + δ^{ad}δ^{bc}), сумма по поляризациям ⊥ k.
export function traceCheck(m, M, orient = 0.3) {
  // γ-матрицы 4×4 комплексные: γ⁰ = [[0, I],[I, 0]], γ^j = [[0, −iσ_j],[iσ_j, 0]] — эрмитовы, {γ^μ,γ^ν} = 2δ.
  const v = vertex(m, M, orient); if (!v) return null;
  const p = [v.pin[0], v.pin[1], 0, 0], pp = [v.pout[0], v.pout[1], 0, 0], k = [v.k[0], v.k[1], 0, 0];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  // Σ_pol: ε по базису, ортогональному k (три вектора)
  const kk = dot(k, k); let sum = 0;
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
    const P = (a === b ? 1 : 0) - k[a] * k[b] / kk;
    // Tr[(p̸′+m)γ_a(p̸+m)γ_b] = 4[p′_a p_b + p′_b p_a − δ_ab p′·p] + 4m²δ_ab
    const T = 4 * (pp[a] * p[b] + pp[b] * p[a] - (a === b ? dot(pp, p) : 0)) + 4 * m * m * (a === b ? 1 : 0);
    sum += P * T;
  }
  return sum;
}

// Двухчастичный фазовый объём численно: Φ₂ = (1/(4π²))∫ d³q/(4E(q)²) δ(M − 2E(q)), δ снимается по корню.
export function phaseSpace(sigma, m, M) {
  const E = (q) => (sigma > 0 ? Math.sqrt(Math.max(0, m * m - q * q)) : Math.sqrt(m * m + q * q));
  // корень 2E(q) = M бисекцией
  let lo = 0, hi = sigma > 0 ? m : 10 * (M + m), f = (q) => 2 * E(q) - M;
  if (f(lo) * f(hi) > 0) return 0;
  for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (f(lo) * f(mid) <= 0) hi = mid; else lo = mid; }
  const q = (lo + hi) / 2, h = 1e-7 * Math.max(1, q), dfdq = Math.abs(f(q + h) - f(q - h)) / (2 * h);
  return (1 / (4 * Math.PI * Math.PI)) * 4 * Math.PI * q * q / (4 * E(q) * E(q)) / dfdq;
}
// Темп из определения: Γ = (1/2M)·(1/3)·e²·4(2m² + M²)·Φ₂, e² = 4πα.
export function pairRateFromDefinition(sigma, m, M, alpha = 1) {
  return (1 / (2 * M)) * (1 / 3) * 4 * Math.PI * alpha * traceSum(m, M) * phaseSpace(sigma, m, M);
}

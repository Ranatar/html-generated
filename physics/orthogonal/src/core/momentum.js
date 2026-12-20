// Энергия-импульс и законы сохранения.
// Вектор энергии-импульса P = m·u, |P| = m. В ортогональном мире длина евклидова: m² = E² + p²,
// E = m cos θ, p = m sin θ; у нас m² = E² − p², E = m ch η, p = m sh η.
// Сохранение — замыкание многоугольника векторов. Отсюда в ортогональном мире:
//   распад M → m₁ + m₂ возможен, только если m₁ + m₂ ≥ M (неравенство треугольника), у нас — наоборот, M ≥ m₁ + m₂;
//   испускание света разгоняет излучателя (его энергия падает, а энергия падает с ростом скорости).

// Двухчастичный распад покоящейся частицы массы M в отсчёте её покоя (одно измерение пространства).
// Энергии продуктов в обоих мирах одни и те же: E₁ = (M² + m₁² − m₂²)/(2M); различается импульс:
//   ортогональный p² = m₁² − E₁², наш p² = E₁² − m₁².
export function decay(sigma, M, m1, m2) {
  const E1 = (M * M + m1 * m1 - m2 * m2) / (2 * M);
  const E2 = M - E1;
  const p2 = sigma > 0 ? m1 * m1 - E1 * E1 : E1 * E1 - m1 * m1;
  let reason = null;
  if (sigma > 0) {
    if (m1 + m2 < M - 1e-12) reason = 'sum'; // продукты в сумме легче целого — треугольник не замыкается
    else if (Math.abs(m1 - m2) > M + 1e-12) reason = 'diff';
    else if (E1 <= 0 || E2 <= 0) reason = 'reversed'; // продукт ушёл бы назад во времени
  } else if (M < m1 + m2 - 1e-12) reason = 'sum';
  const possible = !reason && p2 >= -1e-12;
  const p = possible ? Math.sqrt(Math.max(0, p2)) : NaN;
  const v1 = possible ? p / E1 : NaN, v2 = possible ? p / E2 : NaN;
  return { possible, reason, E1, E2, p, v1, v2,
    P1: possible ? [p, E1] : null, P2: possible ? [-p, E2] : null };
}

// Испускание света: частица массы M (возбуждённая или связанная) покоится и испускает фотон массы μ,
// оставаясь частицей массы m. Цвет фотона задан кинематикой: cos φ = E_γ/μ.
export function emission(sigma, M, m, mu) {
  const d = decay(sigma, M, m, mu);
  if (!d.possible) return { ...d };
  const phiGamma = sigma > 0 ? Math.acos(Math.max(-1, Math.min(1, d.E2 / mu))) : NaN;
  const K = sigma > 0 ? m - d.E1 : d.E1 - m; // кинетическая энергия излучателя после испускания (K = m − E у них)
  return { ...d, phiGamma, emitterSpeed: d.v1, emitterK: K };
}

// Распад на три тела с фотоном: M → m₁ + m₂ + γ. Фотон с углом φ_γ уходит влево (−x);
// остаток массы M′ = |P − P_γ| распадается на m₁ + m₂ симметрично в своём отсчёте покоя.
export function decayWithPhoton(M, m1, m2, mu, phiG) {
  const Pg = [-mu * Math.sin(phiG), mu * Math.cos(phiG)];
  const Rv = [0 - Pg[0], M - Pg[1]];
  const Mr = Math.hypot(Rv[0], Rv[1]);
  if (Rv[1] <= 0) return { possible: false, reason: 'reversed', Pg, Mr };
  const d = decay(1, Mr, m1, m2);
  if (!d.possible) return { possible: false, reason: d.reason, Pg, Mr };
  // поворот из отсчёта остатка в исходный: ось времени остатка — по направлению Rv
  const ang = Math.atan2(Rv[0], Rv[1]);
  const rot = ([p, E]) => [p * Math.cos(ang) + E * Math.sin(ang), -p * Math.sin(ang) + E * Math.cos(ang)];
  return { possible: true, Pg, Mr, P1: rot(d.P1), P2: rot(d.P2) };
}

// Рассеяние фотона (масса μ, угол φ, летит по +x) на покоящейся частице массы m в ортогональном мире.
// Пространство — плоскость; χ — угол отклонения фотона. Векторы (E, pₓ, p_y) евклидовы.
// Условие |P_tot − P′_γ| = m сводится к A cos φ′ + B sin φ′ = K:
//   A = μ(μ cos φ + m), B = μ² sin φ cos χ, K = μ(μ + m cos φ).
export function scatter(mu, m, phi, chi) {
  const A = mu * (mu * Math.cos(phi) + m), B = mu * mu * Math.sin(phi) * Math.cos(chi), K = mu * (mu + m * Math.cos(phi));
  const R = Math.hypot(A, B), del = Math.atan2(B, A);
  const sols = [];
  if (Math.abs(K) <= R) {
    const c = Math.acos(Math.max(-1, Math.min(1, K / R)));
    for (const ph of [del + c, del - c]) {
      if (ph <= 1e-9 || ph >= Math.PI / 2 - 1e-9) continue; // фотон вперёд во времени, конечной скорости
      const Pg = [mu * Math.cos(ph), mu * Math.sin(ph) * Math.cos(chi), mu * Math.sin(ph) * Math.sin(chi)];
      const Pm = [mu * Math.cos(phi) + m - Pg[0], mu * Math.sin(phi) - Pg[1], -Pg[2]];
      if (Pm[0] <= 0) continue;
      if (sols.some((s) => Math.abs(s.phi - ph) < 1e-9)) continue;
      sols.push({ phi: ph, Pg, Pm, vm: Math.hypot(Pm[1], Pm[2]) / Pm[0] });
    }
  }
  return sols;
}

// Модель неустойчивости (классическая, не вывод из теории): частица в яме V = −V₀·exp(−x²/2w²)
// с «радиационным» членом ±γ·ẋ: у нас излучение тормозит (−), в ортогональном мире разгоняет (+).
export function wellTrajectory(sigma, { V0 = 1, w = 1, gamma = 0.1, x0 = 0.3, v0 = 0, T = 60, dt = 0.01 } = {}) {
  const acc = (x, v) => -(V0 * x / (w * w)) * Math.exp(-x * x / (2 * w * w)) + (sigma > 0 ? 1 : -1) * gamma * v;
  const xs = [], vs = [], ts = [];
  let x = x0, v = v0;
  let escaped = -1;
  for (let i = 0, n = Math.round(T / dt); i <= n; i++) {
    ts.push(i * dt); xs.push(x); vs.push(v);
    const E = 0.5 * v * v - V0 * Math.exp(-x * x / (2 * w * w));
    if (escaped < 0 && E > 0) escaped = i * dt;
    // RK4
    const k1x = v, k1v = acc(x, v);
    const k2x = v + k1v * dt / 2, k2v = acc(x + k1x * dt / 2, v + k1v * dt / 2);
    const k3x = v + k2v * dt / 2, k3v = acc(x + k2x * dt / 2, v + k2v * dt / 2);
    const k4x = v + k3v * dt, k4v = acc(x + k3x * dt, v + k3v * dt);
    x += dt * (k1x + 2 * k2x + 2 * k3x + k4x) / 6;
    v += dt * (k1v + 2 * k2v + 2 * k3v + k4v) / 6;
    if (Math.abs(x) > 50) break;
  }
  return { ts, xs, vs, escaped };
}

// Вектор энергии-импульса тела массы m, движущегося с углом a (1 измерение): [p, E].
export function pvec(sigma, m, a) {
  return sigma > 0 ? [m * Math.sin(a), m * Math.cos(a)] : [m * Math.sinh(a), m * Math.cosh(a)];
}
export function kinetic(sigma, m, a) { return sigma > 0 ? m * (1 - Math.cos(a)) : m * (Math.cosh(a) - 1); }

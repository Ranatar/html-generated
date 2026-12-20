// Тяготение: геодезические вокруг сферической массы M (Λ = 0), единицы G = 1.
// Ортогональный мир (риманова «шварцшильдова» метрика, по Игану):
//   g = f dt² + dr²/f + r²dΩ²,  f = 1 + 2M/r;
//   сохраняются E = f·ṫ и L = r²·φ̇ (точка — производная по собственному времени τ);
//   ṙ² = (1 − L²/r²)·f − E²,   r̈ = L²(r + 3M)/r⁴ − M/r².
// Наш мир (Шварцшильд): f = 1 − 2M/r, ṙ² = E² − (1 + L²/r²)·f, r̈ = L²/r³ − 3ML²/r⁴ − M/r².
// Отличие одним знаком: член 3ML²/r⁴ у них отталкивает (близкий пролёт отбрасывает прочь),
// у нас притягивает (близкий пролёт уходит под горизонт).

export const f = (sigma, M, r) => (sigma > 0 ? 1 + 2 * M / r : 1 - 2 * M / r);

export function accelR(sigma, M, L, r) {
  if (sigma > 0) return L * L * (r + 3 * M) / (r ** 4) - M / (r * r);
  return L * L / (r ** 3) - 3 * M * L * L / (r ** 4) - M / (r * r);
}

// Начальные данные от неподвижного наблюдателя на радиусе r: местная скорость v (у них — tg угла,
// у нас — th быстроты) и угол α направления движения от радиуса наружу.
export function initial(sigma, M, r, v, alpha) {
  const F = f(sigma, M, r);
  if (sigma > 0) {
    const th = Math.atan(v), c = Math.cos(th), s = Math.sin(th);
    return { r, phi: 0, t: 0, rd: Math.sqrt(F) * s * Math.cos(alpha), E: Math.sqrt(F) * c, L: r * s * Math.sin(alpha) };
  }
  const eta = Math.atanh(Math.min(0.999999, v)), c = Math.cosh(eta), s = Math.sinh(eta);
  return { r, phi: 0, t: 0, rd: Math.sqrt(Math.max(F, 0)) * s * Math.cos(alpha), E: Math.sqrt(Math.max(F, 0)) * c, L: r * s * Math.sin(alpha) };
}

// Интегрирование (RK4 по τ) с адаптивным шагом; останов на горизонте (у нас), уходе далеко или по числу шагов.
export function orbit(sigma, M, st0, opts = {}) {
  const maxTau = opts.maxTau || 400, rMax = opts.rMax || 200, maxSteps = opts.maxSteps || 60000;
  let { r, phi, t, rd } = st0;
  const { E, L } = st0;
  const pts = [{ r, phi, t, tau: 0 }];
  let tau = 0, end = 'time', minR = r, steps = 0;
  const deriv = (r_, rd_) => ({ dr: rd_, drd: accelR(sigma, M, L, r_), dphi: L / (r_ * r_), dt: E / f(sigma, M, r_) });
  while (tau < maxTau && steps < maxSteps) {
    const h = Math.min(opts.step || 0.05, 0.02 * r * r / (Math.abs(L) + 1e-9 + r * Math.abs(rd) + r), 0.05 * r);
    const k1 = deriv(r, rd);
    const k2 = deriv(r + k1.dr * h / 2, rd + k1.drd * h / 2);
    const k3 = deriv(r + k2.dr * h / 2, rd + k2.drd * h / 2);
    const k4 = deriv(r + k3.dr * h, rd + k3.drd * h);
    r += h * (k1.dr + 2 * k2.dr + 2 * k3.dr + k4.dr) / 6;
    rd += h * (k1.drd + 2 * k2.drd + 2 * k3.drd + k4.drd) / 6;
    phi += h * (k1.dphi + 2 * k2.dphi + 2 * k3.dphi + k4.dphi) / 6;
    t += h * (k1.dt + 2 * k2.dt + 2 * k3.dt + k4.dt) / 6;
    tau += h; steps++;
    minR = Math.min(minR, r);
    if (sigma < 0 && r <= 2 * M * 1.0005) { end = 'horizon'; pts.push({ r: 2 * M, phi, t, tau }); break; }
    if (r > rMax) { end = 'escape'; pts.push({ r, phi, t, tau }); break; }
    if (r < 1e-3) { end = 'center'; break; }
    if (steps % (opts.every || 4) === 0) pts.push({ r, phi, t, tau });
  }
  return { pts, end, minR, tau, t, E, L };
}

// Скорость круговой орбиты радиуса R (местная, у неподвижного наблюдателя).
//   у них: v² = M/(R + 2M) — не больше 1/√2 при R → 0; у нас: v² = M/(R − 2M) (до фотонной сферы R = 3M).
export function circularSpeed(sigma, M, R) {
  if (sigma > 0) return Math.sqrt(M / (R + 2 * M));
  return R > 3 * M ? Math.sqrt(M / (R - 2 * M)) : NaN;
}
// Скорость убегания (местная): v² = 2M/r в обоих мирах, но у нас она должна быть меньше 1 — отсюда горизонт r = 2M.
export const escapeSpeed = (M, r) => Math.sqrt(2 * M / r);

// Ход неподвижных часов на радиусе r относительно часов на бесконечности: dτ/dt = √f.
// У них √(1 + 2M/r) > 1 — у массы времени больше; у нас √(1 − 2M/r) < 1.
export const clockRate = (sigma, M, r) => Math.sqrt(Math.max(0, f(sigma, M, r)));

// Пролёт с бесконечности: скорость на бесконечности v∞ (у света — его цвет), прицельный параметр b.
// На бесконечности f = 1, поэтому E = cos θ∞, L = b·sin θ∞ (у них). Старт — на радиусе r0 слева.
export function flyby(sigma, M, vInf, b, r0 = 120) {
  let E, L;
  if (sigma > 0) { const th = Math.atan(vInf); E = Math.cos(th); L = b * Math.sin(th); }
  else { const eta = Math.atanh(Math.min(0.999999, vInf)); E = Math.cosh(eta); L = b * Math.sinh(eta); }
  // радиальная скорость на r0 из закона сохранения
  const F = f(sigma, M, r0);
  const q = sigma > 0 ? (1 - L * L / (r0 * r0)) * F - E * E : E * E - (1 + L * L / (r0 * r0)) * F;
  const rd = -Math.sqrt(Math.max(0, q));
  // начальная точка: слева от массы на расстоянии r0, ниже оси на b, движение по +x (тогда L > 0 — против часовой)
  const phi0 = Math.PI + Math.asin(Math.min(1, b / r0));
  const res = orbit(sigma, M, { r: r0, phi: phi0, t: 0, rd, E, L }, { maxTau: 4000, rMax: r0 * 1.05, every: 2, step: 0.2 });
  // угол отклонения: направление движения в конце относительно начального (+x)
  const n = res.pts.length;
  let defl = NaN;
  if (res.end === 'escape' && n > 2) {
    const a = res.pts[n - 2], z = res.pts[n - 1];
    const dx = z.r * Math.cos(z.phi) - a.r * Math.cos(a.phi), dy = z.r * Math.sin(z.phi) - a.r * Math.sin(a.phi);
    defl = Math.atan2(dy, dx); // 0 — без отклонения; > 0 — к массе (вверх), < 0 — от массы
  }
  return { ...res, deflection: defl, E, L };
}

// Ньютоново отклонение для сравнения на больших b: δ ≈ 2M/(b·v²) (к массе).
export const newtonDeflection = (M, b, v) => 2 * M / (b * v * v);

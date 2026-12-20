// Космология: однородный изотропный мир ds² = dτ² + a(τ)²·dΣ²_k.
// Уравнение Фридмана у Игана («Riemannian General Relativity [Extra]»):
//   3a′²/a² − 3k/a² + Λ = 8πρ   ⇒   a′² = k + (8π/3)ρa² − (Λ/3)a².
// У нас знаки при k и Λ обратные: ȧ² = −k + (8π/3)ρa² + (Λ/3)a².
// Вещество двух сортов:
//   — «выстроенное» (пыль, все мировые линии в одну сторону): ρ = ρ₀/a³, μ = (4π/3)ρ₀;
//   — «изотропное» (высокая энтропия, мировые линии во все стороны): ρ_h = const, действует как −Λ.
// Параметры: k ∈ {1, 0, −1}, mu ≥ 0, lam = Λ/3, rh = (8π/3)ρ_h.

// F(a) = a′² как функция a.
export function rhs(sigma, p, a) {
  const k = p.k, mu = p.mu || 0, L = (p.lam || 0), rh = p.rh || 0;
  if (sigma > 0) return k + 2 * mu / a + (rh - L) * a * a;
  return -k + 2 * mu / a + (rh + L) * a * a;
}
const dF = (sigma, p, a) => { const h = 1e-6 * Math.max(1e-3, a); return (rhs(sigma, p, a + h) - rhs(sigma, p, a - h)) / (2 * h); };

// Кривизна четырёхмерного мира без пыли: K² = (8πρ_h − Λ)/3 → знак решает, что это:
// 'S4' (четырёхсфера), 'R4' (плоское), 'H4' (гиперболическое).
export function vacuumShape(p) {
  const s = (p.rh || 0) - (p.lam || 0);
  if (Math.abs(s) < 1e-9) return 'R4';
  return s < 0 ? 'S4' : 'H4';
}

// Ход a(τ). Старт: a = 0 (если пыли нет и k = 1 — регулярно, a′ = 1; если пыль есть — особенность a ∝ τ^{2/3}).
// Интегрируем a″ = F′(a)/2 (из a′² = F) методом РК4; поворот через a′ = 0 проходится гладко.
// Конец: a вернулось к нулю ('crunch'), ушло за aMax ('open'), кончилось время ('time'), F < 0 у старта ('none').
export function history(sigma, p, opts = {}) {
  const tauMax = opts.tauMax || 12, aCap = opts.aCap || 8, maxSteps = opts.maxSteps || 20000;
  let a = opts.a0 || ((p.mu || 0) > 0 ? 1e-4 : 1e-6);
  let F0 = rhs(sigma, p, a), v, tau, pts, bounce = false;
  if (F0 > 0) {
    v = Math.sqrt(F0); tau = (p.mu || 0) > 0 ? Math.pow(a, 1.5) / (1.5 * Math.sqrt(2 * p.mu)) : a;
    pts = [[0, 0], [tau, a]];
  } else {
    // у нуля a′² < 0: мир не начинается с точки. Ищем наименьший размер, где F > 0 (отскок), и идём оттуда.
    let x = a; while (x < aCap && rhs(sigma, p, x) <= 0) x *= 1.02;
    if (x >= aCap) return { pts: [[0, a]], end: 'none' };
    let lo = x / 1.02; for (let i = 0; i < 80; i++) { const m = (lo + x) / 2; if (rhs(sigma, p, m) > 0) x = m; else lo = m; }
    a = x; v = 1e-9; tau = 0; pts = [[0, a]]; bounce = true;
  }
  let end = 'time', apex = null;
  const acc = (x) => dF(sigma, p, x) / 2;
  for (let i = 0; i < maxSteps && tau < tauMax; i++) {
    const dt = Math.min(0.01, 0.02 * a / (Math.abs(v) + 1e-9));
    // РК4 для (a, v)
    const k1a = v, k1v = acc(a);
    const k2a = v + 0.5 * dt * k1v, k2v = acc(Math.max(1e-9, a + 0.5 * dt * k1a));
    const k3a = v + 0.5 * dt * k2v, k3v = acc(Math.max(1e-9, a + 0.5 * dt * k2a));
    const k4a = v + dt * k3v, k4v = acc(Math.max(1e-9, a + dt * k3a));
    const an = a + dt / 6 * (k1a + 2 * k2a + 2 * k3a + k4a), vn = v + dt / 6 * (k1v + 2 * k2v + 2 * k3v + k4v);
    if (v > 0 && vn <= 0 && !apex) apex = [tau + dt, an];
    tau += dt; a = an; v = vn;
    // поправка на интеграл движения: |a′| = √F, знак тот же
    const F = rhs(sigma, p, Math.max(a, 1e-9));
    if (F > 0 && Math.abs(v) > 1e-3) v = Math.sign(v) * Math.sqrt(F);
    if ((v < 0 && a <= 1e-4) || !isFinite(a)) { pts.push([tau, 0]); end = 'crunch'; break; }
    pts.push([tau, a]);
    if (a > aCap) { end = 'open'; break; }
  }
  return { pts, end, apex, bounce };
}

// Наибольший размер: корень F(a) = 0 правее старта (бисекция), иначе Infinity.
export function aMax(sigma, p) {
  let lo = (p.mu || 0) > 0 ? 1e-6 : 1e-9, hi = lo;
  if (!(rhs(sigma, p, lo) > 0)) return 0;
  for (let i = 0; i < 200; i++) { hi *= 1.5; if (hi > 1e7) return Infinity; if (rhs(sigma, p, hi) <= 0) break; }
  if (rhs(sigma, p, hi) > 0) return Infinity;
  for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (rhs(sigma, p, m) > 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

// Время жизни мира от a = 0 до a = 0: 2∫₀^{aMax} da/√F (подстановка a = aMax·sin²u снимает корни на концах).
export function lifetime(sigma, p) {
  const A = aMax(sigma, p);
  if (!isFinite(A) || A <= 0) return Infinity;
  const n = 4000; let s = 0;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n * Math.PI / 2, a = A * Math.sin(u) ** 2, da = A * 2 * Math.sin(u) * Math.cos(u) * (Math.PI / 2 / n);
    const F = rhs(sigma, p, a); if (F > 0) s += da / Math.sqrt(F);
  }
  return 2 * s;
}

// Пустая четырёхсфера: a(τ) = R·sin(τ/R), R = 1/√(λ − r_h).
export function sphereRadius(p) { const s = (p.lam || 0) - (p.rh || 0); return s > 0 ? 1 / Math.sqrt(s) : Infinity; }

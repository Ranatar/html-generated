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

// ── Неоднородности ──
// Рост малого контраста плотности пыли δ = δρ/ρ на фоне a(τ). Иган: в медленном пределе тяготение у них
// ньютоново (притягивает), поэтому для сферического комка радиуса R: R″ = −μ(1+δᵢ)/R² − λR (у нас +λR),
// а фон: a″ = −μ/a² ∓ λa. Линеаризация даёт одно и то же уравнение в обоих мирах:
//   δ″ + 2(a′/a)δ′ − (3μ/a³)δ = 0  (3μ/a³ = 4πρ),
// различаются только фоны. Старт — растущая мода у a → 0: δ ∝ a.
export function growth(sigma, p, opts = {}) {
  const tauMax = opts.tauMax || 14, aCap = opts.aCap || 6, mu = p.mu || 0;
  const acc = (a) => dF(sigma, p, a) / 2;
  let a = 1e-3, v = Math.sqrt(rhs(sigma, p, a)), tau = Math.pow(a, 1.5) / (1.5 * Math.sqrt(2 * mu));
  let d = a, dv = v; // δ = a, δ′ = a′
  const pts = [[tau, a, d]];
  const f = (y) => { const [A, V, Dd, DV] = y; return [V, acc(A), DV, -2 * V / A * DV + 3 * mu / (A * A * A) * Dd]; };
  let end = 'time';
  for (let i = 0; i < 40000 && tau < tauMax; i++) {
    const dt = Math.min(0.005, 0.01 * a / (Math.abs(v) + 1e-9));
    const y = [a, v, d, dv];
    const k1 = f(y), k2 = f(y.map((q, j) => q + 0.5 * dt * k1[j])), k3 = f(y.map((q, j) => q + 0.5 * dt * k2[j])), k4 = f(y.map((q, j) => q + dt * k3[j]));
    [a, v, d, dv] = y.map((q, j) => q + dt / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
    tau += dt;
    if (!(a > 2e-3) && v < 0) { end = 'crunch'; break; }
    if (a > aCap) { end = 'open'; break; }
    pts.push([tau, a, d]);
  }
  return { pts, end };
}

// Сферический комок с начальным контрастом δᵢ при a = aᵢ (растущая мода, та же скорость расширения, что у фона):
// свой «мир» с μ_loc = μ(1+δᵢ) и k_loc, подобранным так, чтобы R′(aᵢ) = a′(aᵢ). Возвращает время схлопывания комка
// и время жизни фона (у фона — Infinity, если он не сжимается).
export function topHat(sigma, p, deltaI, aI = 0.02) {
  const mu = p.mu || 0, muL = mu * (1 + deltaI);
  const v2 = rhs(sigma, p, aI);
  // у них: R′² = k + 2μ/R − λR²; у нас: −k + 2μ/R + λR² — k_loc подбираем по знаку мира
  const kL = sigma > 0 ? v2 - 2 * muL / aI + (p.lam || 0) * aI * aI : -(v2 - 2 * muL / aI - (p.lam || 0) * aI * aI);
  const pl = { k: kL, mu: muL, lam: p.lam || 0, rh: 0 };
  const lump = history(sigma, pl, { tauMax: 60, aCap: 60 });
  const bg = history(sigma, { ...p, rh: 0 }, { tauMax: 60, aCap: 60 });
  const tEnd = (h) => (h.end === 'crunch' ? h.pts[h.pts.length - 1][0] : Infinity);
  return { lump: lump.pts, bg: bg.pts, tLump: tEnd(lump), tBg: tEnd(bg), kL };
}

// Приливы: секционные кривизны однородного мира в момент, где размер a, скорость a′ (σ = +1):
//   K_вр = −a″/a — плоскость «время – пространство» (для частиц, покоящихся относительно пыли);
//   K_пр = (k − a′²)/a² — чисто пространственная плоскость (для бесконечно быстрых частиц).
// Для частицы, летящей под углом θ к пыли, сближение соседей по направлению поперёк: J″ = −K(θ)J,
//   K(θ) = cos²θ·K_вр + sin²θ·K_пр. K > 0 — сжимает (фокусирует), K < 0 — растягивает.
export function tides(p, a) {
  const F = rhs(1, p, a), app = dF(1, p, a) / 2;
  return { Kt: -app / a, Ks: (p.k - F) / (a * a) };
}
export const tideAt = (t, theta) => Math.cos(theta) ** 2 * t.Kt + Math.sin(theta) ** 2 * t.Ks;

// ── Нелинейные комки: одномерная модель листов ──
// В медленном пределе механика ортогонального мира ньютонова (Иган), поэтому плоские слои пыли («листы»)
// в сопутствующих координатах движутся по точному одномерному закону:
//   x″ + 2(a′/a)x′ = (3μ/a³)·(x − x_ранг),
// где x_ранг — место листа в равномерной раскладке по его порядковому номеру (пересечения листов учтены точно).
// В линейном пределе смещение ψ = x − q растёт как δ (уравнение growth). Ящик — отрезок [0, 1) с периодом.
export function sheets(sigma, p, opts = {}) {
  const n = opts.n || 1000, amp = opts.amp || 0.5, seed = opts.seed || 1, aI = 0.02, snaps = opts.snaps || 60;
  const mu = p.mu || 0, acc = (a) => dF(sigma, p, a) / 2;
  let rs = seed >>> 0; const rnd = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; };
  // начальное поле: несколько гармоник со случайными фазами, растущая мода ψ ∝ a
  const modes = []; for (let k = 1; k <= 6; k++) modes.push({ k, A: amp / (k * 2 * Math.PI) / Math.sqrt(k), ph: 2 * Math.PI * rnd() });
  let a = aI, va = Math.sqrt(rhs(sigma, p, a)), tau = Math.pow(a, 1.5) / (1.5 * Math.sqrt(2 * mu));
  const x = new Float64Array(n), v = new Float64Array(n), idx = new Int32Array(n);
  for (let i = 0; i < n; i++) idx[i] = i;
  for (let i = 0; i < n; i++) {
    const q = (i + 0.5) / n; let psi = 0; for (const md of modes) psi += md.A * Math.sin(2 * Math.PI * md.k * q + md.ph);
    x[i] = q + psi * aI; v[i] = psi * va;   // ψ(a) = ψ₀·a, ψ′ = ψ₀·a′
  }
  const out = []; let apex = false, step = 0;
  const tauMax = opts.tauMax || 14, every = opts.every || 40;
  while (tau < tauMax && step < 40000) {
    const H = va / a, dt = Math.min(0.004, 0.01 * a / Math.abs(va || 1e-9));
    // сортировка по положению (листы на прямой, ящик периодический — средний сдвиг вычитаем). Порядок за шаг
    // меняется мало, поэтому прошлый порядок досортировывается вставками — почти линейно, а не n·log n.
    const xs = idx;
    for (let r = 1; r < n; r++) { const i = xs[r], xi = x[i]; let q = r - 1; while (q >= 0 && x[xs[q]] > xi) { xs[q + 1] = xs[q]; q--; } xs[q + 1] = i; }
    let mean = 0; for (let i = 0; i < n; i++) mean += x[i]; mean /= n;
    const g = 3 * mu / (a * a * a), c = mean - 0.5;
    for (let r = 0; r < n; r++) { const i = xs[r]; const f = g * (x[i] - (c + (r + 0.5) / n)); v[i] += dt * (f - 2 * H * v[i]); }
    for (let i = 0; i < n; i++) x[i] += dt * v[i];
    // фон: РК2
    const am = a + 0.5 * dt * va, vm = va + 0.5 * dt * acc(a);
    a += dt * vm; va += dt * acc(am); tau += dt; step++;
    if (va < 0) apex = true;
    if ((apex && a < 0.08) || a > (opts.aCap || 6)) break;
    if (step % every === 0) out.push({ tau, a, x: Float64Array.from(x, (q) => q - Math.floor(q)), v: Float64Array.from(v) });
    if (out.length > snaps * 20) break;
  }
  return out;
}

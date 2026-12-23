// Жизнь в ортогональном мире: лист, который кормится собственным свечением.
// Модель наша, не Игана (у него есть только сам факт: растения делают пищу, излучая свет в тёмное ночное небо).
//
// Лист — множество одинаковых «насосов» с двумя состояниями: пусто (L) и запасено (F), разница — ε (в m_ph).
// Насос связан со светом частоты ω = ε (окраска φ: ε = cos φ) через коэффициенты Эйнштейна:
//   у них испускание поднимает L → F (рождение света прибавляет энергии), темп A·(n + 1); поглощение F → L — A·n;
//   у нас наоборот: поглощение поднимает (фотосинтез), испускание опускает.
// n — заселённость световых мод неба на этой частоте: n = 1/(e^{ε/T} − 1), небо — фотонный газ при T > 0.
// Пищу лист тратит с темпом γ (F → L, энергия уходит в жизнь); полезная мощность на насос — γ·f·ε.
// Темп A пропорционален плотности световых мод: у них g(ε) ∝ ε·√(1 − ε²) (частоты не выше m_ph, § 22 эссе),
// у нас g(ε) ∝ ε² без потолка. Обе нормированы на максимум 1 в окне 0 < ε ≤ 1.

export const SQRT_HALF = Math.SQRT1_2;
export function modeDensity(sigma, eps) {
  if (!(eps > 0)) return 0;
  if (sigma > 0) return eps >= 1 ? 0 : 2 * eps * Math.sqrt(1 - eps * eps); // максимум 1 при ε = 1/√2
  return eps * eps;
}
export function occupation(eps, T) {
  if (!(T > 0)) return 0;
  const x = eps / T;
  return x > 700 ? 0 : 1 / Math.expm1(x);
}
// Темп изменения доли запасённых насосов f.
export function dfdt(sigma, f, eps, n, A0 = 1, gamma = 0) {
  const A = A0 * modeDensity(sigma, eps);
  const up = sigma > 0 ? A * (n + 1) : A * n, down = sigma > 0 ? A * n : A * (n + 1);
  return up * (1 - f) - down * f - gamma * f;
}
// Установившаяся доля при постоянном небе: f* = up/(up + down + γ).
export function steady(sigma, eps, n, A0 = 1, gamma = 0) {
  const A = A0 * modeDensity(sigma, eps);
  const up = sigma > 0 ? A * (n + 1) : A * n, down = sigma > 0 ? A * n : A * (n + 1);
  const s = up + down + gamma;
  return s > 0 ? up / s : 0;
}
// Небо суток: день длиной dayFrac·P при температуре Tday, ночь — при Tnight; переходы сглажены.
export function skyT(t, o) {
  const P = o.P || 10, ph = ((t % P) + P) % P / P, d = o.dayFrac ?? 0.5, w = 0.04;
  const s = (x) => 1 / (1 + Math.exp(-x / w));
  const day = s(ph) * s(d - ph) + s(ph - 1); // 1 днём, 0 ночью
  return { T: o.Tnight + (o.Tday - o.Tnight) * day, day };
}
// История за несколько суток (RK4 по f, шаг dt): {ts, f, food (накоплено γ·f·ε), day}.
export function leafHistory(sigma, o) {
  const days = o.days || 4, P = o.P || 10, dt = o.dt || 0.02, n = Math.round(days * P / dt);
  const ts = new Float64Array(n + 1), fs = new Float64Array(n + 1), food = new Float64Array(n + 1), dayA = new Float64Array(n + 1);
  let f = o.f0 ?? 0, acc = 0;
  const rhs = (t, x) => dfdt(sigma, x, o.eps, occupation(o.eps, skyT(t, o).T), o.A0 ?? 1, o.gamma ?? 0);
  for (let i = 0; i <= n; i++) {
    const t = i * dt;
    ts[i] = t; fs[i] = f; food[i] = acc; dayA[i] = skyT(t, o).day;
    if (i === n) break;
    const k1 = rhs(t, f), k2 = rhs(t + dt / 2, f + dt / 2 * k1), k3 = rhs(t + dt / 2, f + dt / 2 * k2), k4 = rhs(t + dt, f + dt * k3);
    const f2 = Math.min(1, Math.max(0, f + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)));
    acc += (o.gamma ?? 0) * 0.5 * (f + f2) * o.eps * dt;
    f = f2;
  }
  return { ts, f: fs, food, day: dayA };
}
// Пища за последние сутки (установившийся режим) на насос.
export function dailyFood(sigma, o) {
  const h = leafHistory(sigma, { ...o, days: o.days || 5 });
  const P = o.P || 10, n = h.ts.length - 1, dt = h.ts[1] - h.ts[0], k = Math.round(P / dt);
  return h.food[n] - h.food[n - k];
}
// Лучшая окраска: ε, при которой суточная пища наибольшая (перебор с уточнением).
export function bestEps(sigma, o) {
  let best = 0, be = 0.5;
  for (let i = 1; i < 40; i++) { const e = i / 40; const v = dailyFood(sigma, { ...o, eps: e, days: 3 }); if (v > best) { best = v; be = e; } }
  let lo = Math.max(0.01, be - 0.03), hi = Math.min(0.999, be + 0.03);
  for (let it = 0; it < 30; it++) {
    const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
    if (dailyFood(sigma, { ...o, eps: m1, days: 3 }) < dailyFood(sigma, { ...o, eps: m2, days: 3 })) lo = m1; else hi = m2;
  }
  return 0.5 * (lo + hi);
}

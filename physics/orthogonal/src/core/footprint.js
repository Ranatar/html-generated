// Отпечаток события: где в истории остаётся след малого вмешательства. Модель наша.
// Решётка из L связанных стандартных отображений (обратимых, сохраняющих объём, хаотичных):
//   p'_i = p_i + (K/2π)·sin 2πq_i + (c/2π)·[sin 2π(q_{i+1} − q_i) + sin 2π(q_{i−1} − q_i)],   q'_i = q_i + p'_i (mod 1).
// Обратный шаг: q_i = q'_i − p'_i, затем p_i = p'_i − F(q). Динамика одна и та же в обе стороны;
// стрелу задаёт только граничное условие — порядок (все узлы рядом, малые импульсы) в начале истории (мир A)
// или в конце (мир B). История B получается счётом назад от упорядоченного конца.
// Вмешательство: в момент t₀ на узле x₀ импульс сдвигается на δ. История пересчитывается от того конца,
// где задан порядок; разность с невозмущённой историей и есть отпечаток. У A он растёт к будущему
// (после t₀), у B — к прошлому (до t₀ по нашим часам): след события всегда лежит в сторону роста энтропии
// своего мира — туда, где у этого мира «потом» и откуда событие можно вспомнить.
import { rng } from './sky.js';

const TAU = 2 * Math.PI;
const wrap = (x) => x - Math.floor(x);
function force(q, i, L, K, c) {
  const a = q[(i + 1) % L], b = q[(i - 1 + L) % L], x = q[i];
  return (K * Math.sin(TAU * x) + c * (Math.sin(TAU * (a - x)) + Math.sin(TAU * (b - x)))) / TAU;
}
export function stepFwd(q, p, K, c) {
  const L = q.length, F = new Float64Array(L);
  for (let i = 0; i < L; i++) F[i] = force(q, i, L, K, c);
  for (let i = 0; i < L; i++) { p[i] += F[i]; q[i] = wrap(q[i] + p[i]); }
}
export function stepBack(q, p, K, c) {
  const L = q.length;
  for (let i = 0; i < L; i++) q[i] = wrap(q[i] - p[i]);
  const F = new Float64Array(L);
  for (let i = 0; i < L; i++) F[i] = force(q, i, L, K, c);
  for (let i = 0; i < L; i++) p[i] -= F[i];
}
// Упорядоченное состояние: узлы у неустойчивой точки q = 0 с разбросом s, импульсы малы.
export function ordered(L, s, seed) {
  const R = rng(seed), q = new Float64Array(L), p = new Float64Array(L);
  for (let i = 0; i < L; i++) { q[i] = wrap(s * (R() - 0.5)); p[i] = s * 0.2 * (R() - 0.5); }
  return { q, p };
}
// Грубая энтропия: распределение (q, p mod 1) по сетке 8×8 ячеек, −Σ P ln P / ln 64 (0 — порядок, 1 — равномерно).
export function coarseEntropy(q, p) {
  const H = new Float64Array(64), L = q.length;
  for (let i = 0; i < L; i++) H[Math.floor(q[i] * 8) * 8 + Math.floor(wrap(p[i]) * 8)]++;
  let s = 0; for (const h of H) if (h > 0) { const P = h / L; s -= P * Math.log(P); }
  return s / Math.log(64);
}
// История мира: arrow = +1 (порядок в начале, A) или −1 (порядок в конце, B). Возвращает q,p по всем моментам 0..T.
export function history(arrow, o, kick) {
  const { L, T, K, c, s, seed } = o;
  const Q = Array.from({ length: T + 1 }), P = Array.from({ length: T + 1 });
  const st = ordered(L, s, seed);
  if (arrow > 0) {
    for (let t = 0; t <= T; t++) {
      if (kick && t === kick.t) st.p[kick.x] += kick.d;
      Q[t] = Float64Array.from(st.q); P[t] = Float64Array.from(st.p);
      if (t < T) stepFwd(st.q, st.p, K, c);
    }
  } else {
    for (let t = T; t >= 0; t--) {
      if (kick && t === kick.t) st.p[kick.x] += kick.d;
      Q[t] = Float64Array.from(st.q); P[t] = Float64Array.from(st.p);
      if (t > 0) stepBack(st.q, st.p, K, c);
    }
  }
  return { Q, P };
}
// Отпечаток: log10 |Δq| (с учётом периодичности) по (t, x) и энтропия по t для невозмущённой истории.
export function footprint(arrow, o) {
  const base = history(arrow, o), kicked = history(arrow, o, { t: o.t0, x: o.x0, d: o.delta });
  const map = new Float32Array((o.T + 1) * o.L), S = new Float64Array(o.T + 1);
  for (let t = 0; t <= o.T; t++) {
    S[t] = coarseEntropy(base.Q[t], base.P[t]);
    for (let i = 0; i < o.L; i++) {
      let d = Math.abs(base.Q[t][i] - kicked.Q[t][i]); d = Math.min(d, 1 - d);
      const dp = Math.abs(base.P[t][i] - kicked.P[t][i]);
      const v = Math.max(d, dp);
      map[t * o.L + i] = v > 0 ? Math.log10(v) : -20;
    }
  }
  return { map, S };
}
// Где лежит след: доля «заметного» следа (|Δ| > порога) до и после t₀.
export function sides(fp, o, thr = -6) {
  let before = 0, after = 0;
  for (let t = 0; t <= o.T; t++) for (let i = 0; i < o.L; i++) if (fp.map[t * o.L + i] > thr) { if (t < o.t0) before++; else if (t > o.t0) after++; }
  return { before, after };
}

// Световая координатная сетка: прямые, на которых две из четырёх координат ℝ⁴ — целые (шаг s).
// Комната лежит в трёхмерной гиперплоскости, поэтому условие на две координаты даёт в ней прямую.
// Семейство (i, j) вырождено, если одна из координат в комнате постоянна (у тессеракта — ось комнаты)
// или их градиенты параллельны. Здесь — то же, что делает шейдер, чтобы его можно было проверить.
//
// В локальных координатах комнаты X_k(q) = o_k + G_k·q, где G_k = (B₀[k], B₁[k], B₂[k]) — градиент.
// Расстояние от точки до прямой {X_i = a, X_j = b}: δ = (X_i − a, X_j − b), d² = δᵀ Q δ, Q = (G Gᵀ)⁻¹,
// G — матрица 2×3 из G_i, G_j.
const PAIRS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
export { PAIRS };

// Семейства комнаты: [{i, j, Gi, Gj, Q, dir}] для невырожденных пар.
export function gridFamilies(cell, eps = 1e-6) {
  const G = [0, 1, 2, 3].map((k) => [cell.B[0][k], cell.B[1][k], cell.B[2][k]]);
  const out = [];
  for (const [i, j] of PAIRS) {
    const a = G[i], b = G[j];
    const aa = a[0] * a[0] + a[1] * a[1] + a[2] * a[2], bb = b[0] * b[0] + b[1] * b[1] + b[2] * b[2], ab = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const det = aa * bb - ab * ab;
    if (aa < eps || bb < eps || det < eps) continue;
    const dir = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    out.push({ i, j, Gi: a, Gj: b, Q: [bb / det, -ab / det, aa / det], dir });
  }
  return out;
}

const qd = (Q, x, y) => Q[0] * x * x + 2 * Q[1] * x * y + Q[2] * y * y;

// Ближайшая прямая семейства к отрезку q(t) = ro + rd·t, t ∈ [0, L]: {d, t}.
// Кандидаты — как в шейдере: по целым значениям «главной» координаты на отрезке и ближайшему целому второй.
export function nearestLine(cell, fam, ro, rd, L, s = 1) {
  const X0i = (cell.o[fam.i] + dot3(fam.Gi, ro)) / s, X0j = (cell.o[fam.j] + dot3(fam.Gj, ro)) / s;
  const vi = dot3(fam.Gi, rd) / s, vj = dot3(fam.Gj, rd) / s;
  const Q = fam.Q.map((x) => x * s * s);
  const swap = Math.abs(vj) > Math.abs(vi);
  const [p0, q0, vp, vq] = swap ? [X0j, X0i, vj, vi] : [X0i, X0j, vi, vj];
  const lo = Math.min(p0, p0 + vp * L), hi = Math.max(p0, p0 + vp * L);
  let best = { d: Infinity, t: 0 };
  const test = (a, b) => {
    // точка решётки (a, b) в порядке (главная, вторая) → (i, j)
    const [ai, bj] = swap ? [b, a] : [a, b];
    const dx = X0i - ai, dy = X0j - bj;
    const vQv = qd(Q, vi, vj);
    let t = vQv > 1e-12 ? -(Q[0] * dx * vi + Q[1] * (dx * vj + dy * vi) + Q[2] * dy * vj) / vQv : 0;
    t = Math.max(0, Math.min(L, t));
    const d = Math.sqrt(Math.max(0, qd(Q, dx + vi * t, dy + vj * t)));
    if (d < best.d) best = { d, t };
  };
  for (let a = Math.ceil(lo - 0.05); a <= Math.floor(hi + 0.05); a++) {
    const t = Math.abs(vp) > 1e-9 ? Math.max(0, Math.min(L, (a - p0) / vp)) : 0;
    const b = Math.round(q0 + vq * t);
    test(a, b); test(a, b + 1); test(a, b - 1);
  }
  if (!Number.isFinite(best.d)) { test(Math.round(p0), Math.round(q0)); }
  return { d: best.d * s, t: best.t };
}
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Полный перебор (для проверки приближения).
export function nearestLineBrute(cell, fam, ro, rd, L, s = 1, n = 4000) {
  let best = { d: Infinity, t: 0 };
  for (let k = 0; k <= n; k++) {
    const t = (L * k) / n, q = [ro[0] + rd[0] * t, ro[1] + rd[1] * t, ro[2] + rd[2] * t];
    const Xi = (cell.o[fam.i] + dot3(fam.Gi, q)) / s, Xj = (cell.o[fam.j] + dot3(fam.Gj, q)) / s;
    for (const a of [Math.floor(Xi), Math.ceil(Xi)]) for (const b of [Math.floor(Xj), Math.ceil(Xj)]) {
      const d = Math.sqrt(qd(fam.Q, (Xi - a) * s, (Xj - b) * s));
      if (d < best.d) best = { d, t };
    }
  }
  return best;
}

// Повороты в ℝⁿ: поворот в координатной плоскости, SO(4) через пару единичных кватернионов, переортогонализация.
import { identity, matMul, gramSchmidt, det } from './vecn.js';

// Шесть плоскостей вращения в 4D; оси: x=0, y=1, z=2, w=3.
export const PLANES4 = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
export const PLANE_NAMES = ['xy', 'xz', 'xw', 'yz', 'yw', 'zw'];
export const AXIS_NAMES = ['x', 'y', 'z', 'w'];

// Поворот на угол a в плоскости осей (i, j): ось i переходит в сторону оси j.
export function planeRot(n, i, j, a) {
  const R = identity(n), c = Math.cos(a), s = Math.sin(a);
  R[i][i] = c; R[j][j] = c; R[j][i] = s; R[i][j] = -s;
  return R;
}
// Композиция поворотов в шести плоскостях (углы в порядке PLANES4).
export function rot4FromAngles(angles) {
  let R = identity(4);
  PLANES4.forEach(([i, j], k) => { if (angles[k]) R = matMul(planeRot(4, i, j, angles[k]), R); });
  return R;
}

// Кватернионы [w, x, y, z].
export const qmul = (a, b) => [
  a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
  a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
  a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
  a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
];
export const qnorm = (q) => { const n = Math.hypot(...q); return q.map((x) => x / n); };
export function qslerp(a, b, t) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  let bb = b;
  if (d < 0) { d = -d; bb = b.map((x) => -x); }
  if (d > 0.9995) return qnorm(a.map((x, i) => x + (bb[i] - x) * t));
  const th = Math.acos(d), s = Math.sin(th);
  return a.map((x, i) => (Math.sin((1 - t) * th) * x + Math.sin(t * th) * bb[i]) / s);
}
export const qaxis = (axis, ang) => { const s = Math.sin(ang / 2); return [Math.cos(ang / 2), axis[0] * s, axis[1] * s, axis[2] * s]; };

// Пара единичных кватернионов (l, r) задаёт поворот X ↦ l·X·r̄ пространства ℝ⁴ = ℍ.
// Здесь точка (x, y, z, w) отождествлена с кватернионом w + x·i + y·j + z·k.
export function rot4FromQuats(l, r) {
  const rc = [r[0], -r[1], -r[2], -r[3]];
  const toQ = (v) => [v[3], v[0], v[1], v[2]], fromQ = (q) => [q[1], q[2], q[3], q[0]];
  const cols = [0, 1, 2, 3].map((k) => fromQ(qmul(qmul(l, toQ([0, 1, 2, 3].map((i) => (i === k ? 1 : 0)))), rc)));
  return [0, 1, 2, 3].map((i) => cols.map((c) => c[i]));
}

// Переортогонализация строк (от накопленных ошибок округления), с сохранением знака определителя.
export function reortho(R) {
  const Q = gramSchmidt(R, 0);
  if (det(Q) * det(R) < 0) Q[Q.length - 1] = Q[Q.length - 1].map((x) => -x);
  return Q;
}

// Поворот, переводящий единичный вектор n в e_w (в плоскости n, e_w) — для диаграммы Шлегеля.
export function alignToW(n) {
  const c = n[3];
  if (c > 1 - 1e-12) return identity(4);
  const len = Math.hypot(...n), u = n.map((x) => x / len);
  const v0 = [0, 0, 0, 1].map((x, i) => x - c * u[i]), vl = Math.hypot(...v0), v = v0.map((x) => x / vl);
  const s = Math.sqrt(Math.max(0, 1 - c * c));
  return [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => (i === j ? 1 : 0) + (c - 1) * (u[i] * u[j] + v[i] * v[j]) + s * (v[i] * u[j] - u[i] * v[j])));
}

// Векторы и матрицы любой размерности (на деле 2…4). Вектор — массив чисел, матрица — массив строк.
// Без DOM: модуль работает и в Node (тесты), и в браузере.

export const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
export const add = (a, b) => a.map((x, i) => x + b[i]);
export const sub = (a, b) => a.map((x, i) => x - b[i]);
export const scale = (a, k) => a.map((x) => x * k);
export const axpy = (a, k, b) => a.map((x, i) => x + k * b[i]); // a + k·b
export const norm = (a) => Math.sqrt(dot(a, a));
export const dist = (a, b) => norm(sub(a, b));
export const normalize = (a) => { const n = norm(a); return n > 0 ? scale(a, 1 / n) : a.slice(); };
export const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
export const zeros = (n) => new Array(n).fill(0);
export const unit = (n, i) => { const v = zeros(n); v[i] = 1; return v; };
export const centroid = (pts) => scale(pts.reduce((s, p) => add(s, p), zeros(pts[0].length)), 1 / pts.length);

export const identity = (n) => Array.from({ length: n }, (_, i) => unit(n, i));
export const transpose = (M) => M[0].map((_, j) => M.map((r) => r[j]));
export const matVec = (M, v) => M.map((r) => dot(r, v));
export const matMul = (A, B) => { const Bt = transpose(B); return A.map((r) => Bt.map((c) => dot(r, c))); };
// Транспонированная матрица на вектор: Mᵀ·v (строки M — базис, результат — вектор в объемлющем пространстве).
export const matTVec = (M, v) => { const out = zeros(M[0].length); M.forEach((r, i) => { for (let j = 0; j < r.length; j++) out[j] += r[j] * v[i]; }); return out; };

// Определитель (Гаусс с выбором главного элемента).
export function det(M0) {
  const n = M0.length, M = M0.map((r) => r.slice());
  let d = 1;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-15) return 0;
    if (p !== c) { [M[p], M[c]] = [M[c], M[p]]; d = -d; }
    d *= M[c][c];
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c];
      for (let k = c; k < n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return d;
}

// Обратная матрица (Гаусс–Жордан).
export function inverse(M0) {
  const n = M0.length, M = M0.map((r, i) => [...r, ...unit(n, i)]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[p], M[c]] = [M[c], M[p]];
    const pv = M[c][c];
    for (let k = 0; k < 2 * n; k++) M[c][k] /= pv;
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c]; for (let k = 0; k < 2 * n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r) => r.slice(n));
}

// Грам–Шмидт: ортонормирует строки по порядку, выбрасывая зависимые.
export function gramSchmidt(rows, eps = 1e-9) {
  const out = [];
  for (const r of rows) {
    let v = r.slice();
    for (const u of out) v = axpy(v, -dot(v, u), u);
    const n = norm(v);
    if (n > eps) out.push(scale(v, 1 / n));
  }
  return out;
}

// Обобщённое векторное произведение n−1 векторов в ℝⁿ: вектор, ортогональный всем, со знаком,
// при котором det[v₁, …, vₙ₋₁, результат] > 0. Длина — объём параллелепипеда.
export function crossN(vs) {
  const n = vs.length + 1, out = zeros(n);
  for (let i = 0; i < n; i++) {
    const minor = vs.map((v) => v.filter((_, j) => j !== i));
    out[i] = ((n - 1 + i) % 2 ? -1 : 1) * det(minor);
  }
  return out;
}
export const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Угол поворота ортогональной матрицы 2×2 или 3×3 (для 3×3 — угол вокруг оси, 0…π).
export function rotationAngle(R) {
  if (R.length === 2) return Math.atan2(R[1][0], R[0][0]);
  const tr = R[0][0] + R[1][1] + R[2][2];
  return Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2)));
}
// Ось поворота 3×3 (единичная; для угла 0 — любая).
export function rotationAxis(R) {
  const a = [R[2][1] - R[1][2], R[0][2] - R[2][0], R[1][0] - R[0][1]];
  const n = norm(a);
  if (n > 1e-9) return scale(a, 1 / n);
  // угол π: ось — столбец (R+I) с наибольшей нормой
  const S = R.map((r, i) => r.map((x, j) => x + (i === j ? 1 : 0)));
  const cols = transpose(S).sort((p, q) => norm(q) - norm(p));
  return normalize(cols[0]);
}

export const maxAbsDiff = (A, B) => {
  let m = 0;
  const fa = A.flat(), fb = B.flat();
  for (let i = 0; i < fa.length; i++) m = Math.max(m, Math.abs(fa[i] - fb[i]));
  return m;
};

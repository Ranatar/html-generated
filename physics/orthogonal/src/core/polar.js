// Три поляризации света. Иган, «Riemannian Electromagnetism»: свет — векторная волна A = A₀·sin(k·x),
// |k| = ω_m, A₀ ⊥ k в четырёхмерии. Для k в плоскости (t, x) три независимых A₀: вдоль y, вдоль z
// и в плоскости (t, x) под прямым углом к k. Спроецированные в пространство, первые два поперечны,
// третий — продольный. В четырёхмерии все три равноправны.
// Координаты векторов: [t, x, y, z]. ω_m = 1, k = (cos φ, sin φ, 0, 0): ν = cos φ, κ = sin φ, v = tg φ.

export const kOf = (phi) => [Math.cos(phi), Math.sin(phi), 0, 0];
export const MODES = ['y', 'z', 'L'];
export function polVec(mode, phi) {
  if (mode === 'y') return [0, 0, 1, 0];
  if (mode === 'z') return [0, 0, 0, 1];
  return [-Math.sin(phi), Math.cos(phi), 0, 0];
}
// Поле F = k ∧ A₀ (амплитуды): E_i = F_ti = k_t·A_i − k_i·A_t, B = (F_yz, F_zx, F_xy).
export function fields(k, A) {
  const F = (a, b) => k[a] * A[b] - k[b] * A[a];
  return { E: [F(0, 1), F(0, 2), F(0, 3)], B: [F(2, 3), F(3, 1), F(1, 2)], At: A[0], As: [A[1], A[2], A[3]] };
}
export const norm3 = (v) => Math.hypot(v[0], v[1], v[2]);
export function modeFields(mode, phi) { return fields(kOf(phi), polVec(mode, phi)); }

// Смена отсчёта — поворот в плоскости (t, x) на угол a: φ → φ − a. Вид моды сохраняется.
export function rotateTX(v, a) { const c = Math.cos(a), s = Math.sin(a); return [c * v[0] + s * v[1], -s * v[0] + c * v[1], v[2], v[3]]; }

// Поляроид — сетка проволок вдоль единичного направления w (в пространстве): гасит составляющую E вдоль w.
// Свет описывается матрицей плотности ρ в трёхмерном пространстве направлений E (у нас — в двумерном поперечном).
// Неполяризованный свет: у них ρ = I/3 по трём модам (их электрические поля — x̂, ŷ, ẑ), у нас ρ = (ŷŷ + ẑẑ)/2.
// Модель: доля прошедших фотонов = Tr(P…ρ…P), P = I − ww.
export function dirOf(theta, psi) { return [Math.cos(theta), Math.sin(theta) * Math.cos(psi), Math.sin(theta) * Math.sin(psi)]; } // θ — от луча (x), ψ — азимут от y
const proj = (w) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? 1 : 0) - w[i] * w[j]));
const mul = (A, B) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j]));
const tr = (A) => A[0][0] + A[1][1] + A[2][2];
export function rhoUnpolarized(sigma) {
  return sigma > 0 ? [[1 / 3, 0, 0], [0, 1 / 3, 0], [0, 0, 1 / 3]] : [[0, 0, 0], [0, 0.5, 0], [0, 0, 0.5]];
}
export function rhoPure(e) { const n = norm3(e) || 1, u = e.map((x) => x / n); return [0, 1, 2].map((i) => [0, 1, 2].map((j) => u[i] * u[j])); }
// Проход через цепочку поляроидов; возвращает доли после каждого.
export function through(rho, wires) {
  let r = rho; const out = [];
  for (const w of wires) { const P = proj(w); r = mul(mul(P, r), P); out.push(tr(r)); }
  return { fractions: out, rho: r };
}
// Электрическое поле моды в пространстве (единичное направление) — для показа и для ρ поляризованного света.
export function eDir(mode) { return mode === 'y' ? [0, 1, 0] : mode === 'z' ? [0, 0, 1] : [1, 0, 0]; }

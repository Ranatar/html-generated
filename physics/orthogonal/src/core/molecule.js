// Макромолекулы: колебания молекулы как целого (по мотивам раздела «Macromolecules» у Игана, модель наша).
// У Игана — качественно: устойчивой молекуле нужны зазоры в уровнях не только у отдельных частиц, но и у
// коллективных колебаний; спектр не должен быть «чащей» близких уровней; лучшие шансы — у больших
// полимероподобных и, может быть, листовых молекул.
//
// Наша модель: частицы на узлах цепи, кольца или квадратного листа, связи — одинаковые пружины, смещения
// скалярные (одна поляризация). Нормальные частоты — корни собственных чисел M^{-1/2}·K·M^{-1/2}, где K —
// лапласиан графа с жёсткостью ω_b² (ω_b — частота одной связи в единицах m_ph), M — массы (единица ± разброс).
// Нулевая мода (сдвиг молекулы целиком) — не колебание, она отбрасывается.
// Квант колебания — ħω_k. Испускание поднимает молекулу на ε ∈ (0, m_ph] (§ 24 эссе):
//   · основное состояние устойчиво, если все ħω_k > m_ph — иначе свет раскачивает самую мягкую моду;
//   · возбуждённая молекула может перекачивать энергию между модами со светом, если 0 < ω_i − ω_j ≤ m_ph:
//     число таких пар — «каналы перетекания», мера «чащи».
import { rng } from './sky.js';

// Симметричная задача на собственные числа методом Якоби (n до ~150).
export function eigSym(Ain, n) {
  const A = Float64Array.from(Ain), V = new Float64Array(n * n);
  for (let i = 0; i < n; i++) V[i * n + i] = 1;
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p * n + q] ** 2;
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      const apq = A[p * n + q]; if (Math.abs(apq) < 1e-300) continue;
      const th = (A[q * n + q] - A[p * n + p]) / (2 * apq), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
      const c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) {
        const akp = A[k * n + p], akq = A[k * n + q];
        A[k * n + p] = c * akp - s * akq; A[k * n + q] = s * akp + c * akq;
      }
      for (let k = 0; k < n; k++) {
        const apk = A[p * n + k], aqk = A[q * n + k];
        A[p * n + k] = c * apk - s * aqk; A[q * n + k] = s * apk + c * aqk;
      }
      for (let k = 0; k < n; k++) {
        const vkp = V[k * n + p], vkq = V[k * n + q];
        V[k * n + p] = c * vkp - s * vkq; V[k * n + q] = s * vkp + c * vkq;
      }
    }
  }
  const vals = Array.from({ length: n }, (_, i) => A[i * n + i]);
  const order = vals.map((_, i) => i).sort((a, b) => vals[a] - vals[b]);
  return { vals: order.map((i) => vals[i]), vecs: order.map((i) => Float64Array.from({ length: n }, (_, k) => V[k * n + i])) };
}

// Узлы и связи. Для листа size — сторона квадрата.
export function graph(kind, size) {
  const nodes = [], bonds = [];
  if (kind === 'sheet') {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) nodes.push([x / Math.max(1, size - 1), y / Math.max(1, size - 1)]);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = y * size + x; if (x + 1 < size) bonds.push([i, i + 1]); if (y + 1 < size) bonds.push([i, i + size]); }
  } else {
    for (let i = 0; i < size; i++) nodes.push(kind === 'ring' ? [0.5 + 0.5 * Math.cos(2 * Math.PI * i / size), 0.5 + 0.5 * Math.sin(2 * Math.PI * i / size)] : [i / Math.max(1, size - 1), 0.5]);
    for (let i = 0; i + 1 < size; i++) bonds.push([i, i + 1]);
    if (kind === 'ring' && size > 2) bonds.push([size - 1, 0]);
  }
  return { nodes, bonds };
}

// Нормальные моды: { omega (по возрастанию, без нулевой), modes (векторы смещений), n, nodes, bonds }.
export function normalModes(kind, size, wb, disorder = 0, seed = 1) {
  const { nodes, bonds } = graph(kind, size), n = nodes.length, R = rng(seed);
  const mass = Float64Array.from({ length: n }, () => 1 + disorder * (2 * R() - 1));
  const K = new Float64Array(n * n);
  for (const [a, b] of bonds) { K[a * n + a] += 1; K[b * n + b] += 1; K[a * n + b] -= 1; K[b * n + a] -= 1; }
  const D = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) D[i * n + j] = wb * wb * K[i * n + j] / Math.sqrt(mass[i] * mass[j]);
  const { vals, vecs } = eigSym(D, n);
  const omega = [], modes = [];
  vals.forEach((v, i) => { if (v > 1e-9 * wb * wb) { omega.push(Math.sqrt(v)); modes.push(vecs[i].map((x, k) => x / Math.sqrt(mass[k]))); } });
  return { omega, modes, n, nodes, bonds, mass };
}

// Оценка молекулы: самая мягкая мода, устойчивость основного состояния, каналы перетекания.
export function assess(m, tol = 1e-6) {
  const w = m.omega, soft = w.length ? w[0] : Infinity;
  let channels = 0, minGap = Infinity;
  const distinct = [];
  for (const x of w) if (!distinct.length || x - distinct[distinct.length - 1] > tol) distinct.push(x);
  for (let i = 0; i < distinct.length; i++) for (let j = 0; j < i; j++) { const d = distinct[i] - distinct[j]; if (d <= 1) channels++; }
  for (let i = 1; i < distinct.length; i++) minGap = Math.min(minGap, distinct[i] - distinct[i - 1]);
  return { soft, groundStable: soft > 1, channels, distinct: distinct.length, minGap, modes: w.length };
}

// Предельный размер при жёсткости ω_b (основное состояние устойчиво, пока самая мягкая мода > m_ph):
//   цепь из N: ω_min = 2ω_b·sin(π/(2N));  кольцо: 2ω_b·sin(π/N);  лист n×n: как цепь стороны n.
export function maxSize(kind, wb) {
  if (wb <= 0.5) return 1;
  const a = Math.asin(Math.min(1, 1 / (2 * wb)));
  if (kind === 'ring') return Math.floor(Math.PI / a - 1e-9);
  return Math.floor(Math.PI / (2 * a) - 1e-9); // сторона листа или длина цепи
}
export function atomsAtMax(kind, wb) { const s = maxSize(kind, wb); return kind === 'sheet' ? s * s : s; }

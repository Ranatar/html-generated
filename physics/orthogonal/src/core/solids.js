// Вещество: риманов потенциал заряда, кристалл-кластер, квантовая лестница в яме.
// Иган, «Riemannian Electromagnetism [Extra]» и «Riemannian Quantum Mechanics».
// Единицы: λ_min = 2π/ω_m = 1 (длина), m_ph = ħω_m = 1 (энергия), ħ = 1.
// Потенциал точечного заряда q: φ(r) = −q·cos(ω_m r)/(4πr); у нас q/(4πr).
// Энергия двух одноимённых зарядов: U = −(q²/4π)·cos(ω_m r)/r — вблизи притягиваются.
// В единицах α·m_ph: q²/(4πλ) = α·m_ph/(2π).

export const TWO_PI = 2 * Math.PI;
export const BEST_SPACING = Math.sqrt(1.5); // d = √(3/2)·λ_min (Иган): резонанс |G| = ω_m решётки A3

// Энергия пары одноимённых зарядов на расстоянии r (в α·m_ph).
export function pairU(sigma, r) { return sigma > 0 ? -Math.cos(TWO_PI * r) / r / TWO_PI : 1 / r / TWO_PI; }

// Узлы решётки A3 (гранецентрированной кубической) с ближайшим расстоянием d внутри шара радиуса R, без центра: расстояния.
// Край кластера мягкий: вес узла 1/(1 + e^{(r − R)/EDGE}) — так конечный кластер не даёт дребезга от того, какие узлы попали в шар.
export const EDGE = 0.35;
export function fccRadii(d, R) {
  const a = d * Math.SQRT2, half = a / 2, n = Math.ceil(R / half) + 1, out = [];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) {
    if (((i + j + k) & 1) !== 0) continue;
    if (!i && !j && !k) continue;
    const r = half * Math.sqrt(i * i + j * j + k * k);
    if (r <= R + 8 * EDGE) out.push(r);
  }
  return out;
}
// Глубина ямы в центре кластера радиуса R (в α·m_ph): D = −Σ U(r_j). Положительная — яма.
export function clusterDepth(d, R, sigma = 1) {
  let s = 0;
  for (const r of fccRadii(d, R)) s += pairU(sigma, r) / (1 + Math.exp((r - R) / EDGE));
  return -s;
}
// Скан по расстоянию: [[d, D], …].
export function scanSpacing(R, d0 = 0.7, d1 = 2, n = 120) {
  const out = [];
  for (let i = 0; i <= n; i++) { const d = d0 + (d1 - d0) * i / n; out.push([d, clusterDepth(d, R)]); }
  return out;
}

// ── Квантовая лестница ──
// Яма U(r) = −D·sin(x)/x, x = ω_m r — так её приближает Иган (U ≈ D[x²/6 − 1] у дна); за первым гребнем
// (x ≈ 4,493, U = +0,217D) держим U на высоте гребня. Нерелятивистское уравнение Шрёдингера в «соглашении Игана»
// (кинетическая энергия положительна, знак потенциала согласован с ней):
//   −(1/2m)(u″ − l(l+1)u/r²) + U(r)u = E u,  ħ = ω_m = 1.
// Гармоническая частота у дна ħω = m_ph·√(D/(3m)).
// Риманово правило: испускание фотона с энергией ε ∈ (0, m_ph] сопровождает переход ВВЕРХ на ε (дипольный: l → l ± 1).
export const CREST_X = 4.493409;
export const WELL_TOP = -Math.sin(CREST_X) / CREST_X; // ≈ 0,2172 — высота гребня в долях D
export const omegaOsc = (D, m) => Math.sqrt(D / (3 * m));
export const wellU = (D, r) => (r < CREST_X ? (r < 1e-9 ? -D : -D * Math.sin(r) / r) : WELL_TOP * D);

// Радиальная задача конечными разностями: трёхдиагональная матрица, собственные числа — бисекцией по Штурму.
function radial(D, m, l, n, rmax) {
  const h = rmax / (n + 1), d = new Float64Array(n), off = -1 / (2 * m * h * h);
  for (let i = 0; i < n; i++) { const r = (i + 1) * h; d[i] = 1 / (m * h * h) + l * (l + 1) / (2 * m * r * r) + wellU(D, r); }
  return { d, off2: off * off };
}
function countBelow(T, x) {
  let c = 0, q = T.d[0] - x; if (q < 0) c++;
  for (let i = 1; i < T.d.length; i++) { q = T.d[i] - x - T.off2 / (Math.abs(q) < 1e-300 ? 1e-300 : q); if (q < 0) c++; }
  return c;
}
function kth(T, k, lo, hi) { for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (countBelow(T, m) > k) hi = m; else lo = m; } return (lo + hi) / 2; }
const RMAX = (D, m) => CREST_X + 8 / Math.sqrt(Math.max(1e-3, 2 * m * 0.05 * D));

// Уровни под гребнем для данного l (по возрастанию).
export function levelsL(D, m, l, n = 360) {
  const T = radial(D, m, l, n, RMAX(D, m)), top = WELL_TOP * D;
  const c = countBelow(T, top), out = [];
  for (let k = 0; k < c; k++) out.push(kth(T, k, -D - 1, top));
  return out;
}
// Весь спектр: [{n, l, E}] (n — номер уровня при данном l, с нуля), до lMax.
export function spectrum(D, m, lMax = 80) {
  const out = [];
  for (let l = 0; l <= lMax; l++) { const L = levelsL(D, m, l); if (!L.length) break; L.forEach((E, n) => out.push({ n, l, E })); }
  return out.sort((a, b) => a.E - b.E);
}
// Разрешённые переходы вверх из состояния s: к l ± 1 с зазором 0 < ε ≤ 1; и вылет в сплошной спектр, если до гребня ≤ 1.
export function upward(spec, s, D) {
  const out = [];
  for (const t of spec) if ((t.l === s.l + 1 || t.l === s.l - 1) && t.E > s.E && t.E - s.E <= 1) out.push({ ...t, gap: t.E - s.E });
  return { to: out, free: WELL_TOP * D - s.E <= 1 };
}
// Подъём испусканием из k-го снизу состояния. Конец: 'stuck' — дальше испускать нечем (устойчиво),
// 'free' — частица выброшена за гребень, 'unbound' — связанных уровней нет.
export function climb(spec, D, R, start = 0, maxSteps = 4000) {
  if (!spec.length) return { path: [], end: 'unbound', photons: [] };
  let s = spec[Math.min(start, spec.length - 1)];
  const path = [s], photons = [];
  for (let i = 0; i < maxSteps; i++) {
    const u = upward(spec, s, D);
    const nOpt = u.to.length + (u.free ? 1 : 0);
    if (!nOpt) return { path, end: 'stuck', photons };
    const j = Math.floor(R() * nOpt);
    if (j >= u.to.length) { photons.push(WELL_TOP * D - s.E); return { path, end: 'free', photons }; }
    s = u.to[j]; photons.push(s.gap); path.push(s);
  }
  return { path, end: 'stuck', photons };
}
// Наименьшее число ступеней возбуждения, начиная с которого состояние может излучать (запас устойчивости):
// индекс первого (снизу) состояния, у которого есть переход вверх или вылет. spec.length — если таких нет.
export function firstLeaky(spec, D) {
  for (let i = 0; i < spec.length; i++) { const u = upward(spec, spec[i], D); if (u.to.length || u.free) return i; }
  return spec.length;
}
// Быстрая классификация точки (m, D) для карты: 0 — нет связанного уровня, 1 — основное состояние излучает,
// 2 — основное устойчиво. Считает только l = 0 (основное) и l = 1 (куда ведёт дипольный переход).
export function classify(D, m, n = 160) {
  const rmax = RMAX(D, m), top = WELL_TOP * D;
  const T0 = radial(D, m, 0, n, rmax);
  if (countBelow(T0, top) === 0) return 0;
  const E0 = kth(T0, 0, -D - 1, top);
  if (top - E0 <= 1) return 1;
  const T1 = radial(D, m, 1, n, rmax);
  const c = countBelow(T1, Math.min(top, E0 + 1)) - countBelow(T1, E0);
  return c > 0 ? 1 : 2;
}

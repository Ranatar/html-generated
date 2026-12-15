// Тетрахромат (2.7): модель различения шумом рецепторов (Vorobyev–Osorio 1998, RNL)
// для трихромата L·M·S и тетрахромата L·M′·M·S. Колбочки — номограмма Говардовского (A1, 2000),
// экран — три гауссовых первичных. Без DOM.
import { oklchToOklab, oklabToLinRgb, toGamutOklch } from './color.js';
import { ROOT_IDS, ROWS, MOD, bodyLch } from '../data/phonology.js';

export const PEAKS = { S: 420, M: 530, Mp: 545, L: 559 };
// экран: пики и ширины первичных (σ, нм) — усреднённый ЖК/OLED
export const PRIMARIES = { B: [452, 10], G: [545, 20], R: [612, 12] };
// доли колбочек: у трихромата L:M:S = 10:5:1; у тетрахромата часть L — сдвинутые M′
export const RATIOS = { tri: { L: 10, M: 5, S: 1 }, tetra: { L: 6, Mp: 4, M: 5, S: 1 } };
const WEBER_L = 0.02; // доля Вебера для L трихромата; ν общий для всех каналов

const LAMBDA = []; for (let l = 380; l <= 720; l += 2) LAMBDA.push(l);

// Номограмма Говардовского и др. (2000), пигмент A1: α- и β-полосы
export function govardovskii(lmax, l) {
  const x = lmax / l;
  const a = 0.8795 + 0.0459 * Math.exp(-((lmax - 300) ** 2) / 11940);
  const alpha = 1 / (Math.exp(69.7 * (a - x)) + Math.exp(28 * (0.922 - x)) + Math.exp(-14.9 * (1.104 - x)) + 0.674);
  const lmb = 189 + 0.315 * lmax, bb = -40.5 + 0.195 * lmax;
  return alpha + 0.26 * Math.exp(-(((l - lmb) / bb) ** 2));
}

const gauss = (mu, s) => (l) => Math.exp(-0.5 * ((l - mu) / s) ** 2);
const PRIM = ['R', 'G', 'B'].map((k) => gauss(...PRIMARIES[k]));

// отклик каждой колбочки на каждый первичный: матрица cones × 3
function coneMatrix(names) {
  return names.map((n) => PRIM.map((p) => LAMBDA.reduce((s, l) => s + p(l) * govardovskii(PEAKS[n], l), 0)));
}
const SETS = { tri: ['L', 'M', 'S'], tetra: ['L', 'Mp', 'M', 'S'] };
const MAT = Object.fromEntries(Object.entries(SETS).map(([k, n]) => [k, coneMatrix(n)]));
// адаптация фон Криса к белому экрана
const WHITE = Object.fromEntries(Object.entries(MAT).map(([k, m]) => [k, m.map((r) => r[0] + r[1] + r[2])]));

const BLACK = 0.002; // уровень чёрного экрана: ни одна колбочка не получает ровно ноль
export function catches(lch, eye) {
  const rgb = oklabToLinRgb(oklchToOklab(toGamutOklch(lch))).map((v) => Math.min(1, Math.max(0, v)) + BLACK);
  return MAT[eye].map((r, i) => (r[0] * rgb[0] + r[1] * rgb[1] + r[2] * rgb[2]) / WHITE[eye][i]);
}

function omegas(eye) {
  const R = RATIOS[eye], names = SETS[eye];
  const tot = Object.values(R).reduce((a, b) => a + b, 0);
  const nu = WEBER_L * Math.sqrt(RATIOS.tri.L / 16); // ν при общей мозаике в 16 долей
  return names.map((n) => nu / Math.sqrt(R[n] / tot));
}

// матрица (n−1)×n, строки ортогональны единичному вектору (яркостный канал исключён)
function helmert(n) {
  const P = [];
  for (let k = 1; k < n; k++) { const row = Array(n).fill(0); for (let j = 0; j < k; j++) row[j] = 1; row[k] = -k; const s = Math.hypot(...row); P.push(row.map((v) => v / s)); }
  return P;
}
function inv(A) {
  const n = A.length, M = A.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => +(i === j))]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c]; for (let j = 0; j < 2 * n; j++) M[c][j] /= d;
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c]; for (let j = 0; j < 2 * n; j++) M[r][j] -= f * M[c][j]; }
  }
  return M.map((r) => r.slice(n));
}
const FORM = Object.fromEntries(Object.keys(SETS).map((eye) => {
  const w = omegas(eye), n = w.length, P = helmert(n);
  const S = P.map((a) => P.map((b) => a.reduce((s, v, j) => s + v * b[j] * w[j] * w[j], 0)));
  return [eye, { P, Si: inv(S) }];
}));

// хроматическое ΔS в единицах порога (1 — едва различимо)
export function deltaS(lch1, lch2, eye) {
  const q1 = catches(lch1, eye), q2 = catches(lch2, eye);
  const df = q1.map((v, i) => Math.log(v) - Math.log(q2[i]));
  const { P, Si } = FORM[eye];
  const x = P.map((r) => r.reduce((s, v, j) => s + v * df[j], 0));
  return Math.sqrt(x.reduce((s, xi, i) => s + xi * Si[i].reduce((t, v, j) => t + v * x[j], 0), 0));
}

const NAME = { red: 'красный', orn: 'оранжевый', yel: 'жёлтый', grn: 'зелёный', cyn: 'бирюзовый', blu: 'синий', vio: 'фиолетовый', mag: 'пурпурный' };
const ROW_NAME = { abs: 'отвлечённая', neu: 'средняя', con: 'вещественная' };

// Ближайшие пары тел в каждой строке и лесенка модальности: трихромат против тетрахромата
export function tetraTable() {
  const rows = [];
  for (const row of Object.keys(ROWS)) {
    const pairs = [];
    for (let i = 0; i < ROOT_IDS.length; i++) for (let j = i + 1; j < ROOT_IDS.length; j++) {
      const a = bodyLch(ROOT_IDS[i], 1, row, 're'), b = bodyLch(ROOT_IDS[j], 1, row, 're');
      pairs.push({ row, a: ROOT_IDS[i], b: ROOT_IDS[j], tri: deltaS(a, b, 'tri'), tetra: deltaS(a, b, 'tetra') });
    }
    pairs.sort((x, y) => x.tri - y.tri);
    rows.push(...pairs.slice(0, 3));
  }
  return rows.map((p) => ({ ...p, text: `${ROW_NAME[p.row]} строка: ${NAME[p.a]} — ${NAME[p.b]}`, gain: p.tetra / p.tri }));
}
export function tetraModality(root = 'yel', row = 'neu') {
  const ks = Object.keys(MOD), out = [];
  for (let i = 0; i + 1 < ks.length; i++) {
    const a = bodyLch(root, 1, row, ks[i]), b = bodyLch(root, 1, row, ks[i + 1]);
    out.push({ a: ks[i], b: ks[i + 1], tri: deltaS(a, b, 'tri'), tetra: deltaS(a, b, 'tetra') });
  }
  return out;
}
// Сводка по листу: пары тел разных категорий, где тетрахромат различает заметно лучше
export function tetraReport(R) {
  const fs = R.fields.filter((f) => f.body && f.word);
  const seen = new Set(), out = [];
  for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) {
    const a = fs[i], b = fs[j];
    if (a.category === b.category) continue;
    const key = [a.category, b.category].sort().join('|') + a.row + b.row;
    if (seen.has(key)) continue; seen.add(key);
    out.push({ a, b, tri: deltaS(a.body, b.body, 'tri'), tetra: deltaS(a.body, b.body, 'tetra') });
  }
  return out.sort((x, y) => x.tri - y.tri);
}

// Метамер экрана: монохроматический свет λ (разбавленный белым экрана, чтобы войти в охват)
// и его точная трихроматическая копия на экране. Трихромат их не различает (ΔS = 0), тетрахромат — может.
function dsCatches(q1, q2, eye) {
  const df = q1.map((v, i) => Math.log(v) - Math.log(q2[i]));
  const { P, Si } = FORM[eye];
  const x = P.map((r) => r.reduce((s, v, j) => s + v * df[j], 0));
  return Math.sqrt(x.reduce((s, xi, i) => s + xi * Si[i].reduce((t, v, j) => t + v * x[j], 0), 0));
}
const monoCatch = (eye, l) => SETS[eye].map((n, i) => govardovskii(PEAKS[n], l) / WHITE[eye][i]);
export function screenMetamer(l) {
  const Mi = inv(MAT.tri);
  const mono = monoCatch('tri', l), monoT = monoCatch('tetra', l);
  const scale = 1 / Math.max(...mono); // яркость монохромата ~ белому
  for (let w = 0; w <= 4; w += 0.01) {
    // цель: монохромат + w·белый экрана; в долях колбочек трихромата
    const target = mono.map((v, i) => v * scale * WHITE.tri[i] + w * WHITE.tri[i]);
    const rgb = Mi.map((r) => r.reduce((s, v, j) => s + v * target[j], 0));
    if (rgb.every((v) => v >= -1e-9)) {
      const realT = monoT.map((v, i) => v * scale * WHITE.tetra[i] + w * WHITE.tetra[i]);
      const scrT = MAT.tetra.map((r) => r[0] * rgb[0] + r[1] * rgb[1] + r[2] * rgb[2]);
      const realTri = target, scrTri = MAT.tri.map((r) => r[0] * rgb[0] + r[1] * rgb[1] + r[2] * rgb[2]);
      return { l, white: w, tri: dsCatches(realTri, scrTri, 'tri'), tetra: dsCatches(realT, scrT, 'tetra') };
    }
  }
  return null;
}

// Числа Хромалангвы (2.3): клетка 0–99 — пробоины, сложенные фигурным числом;
// от 100 — разряды по основанию 100 (как у Нового Ифкуиля), клетки слева направо.
// Без DOM: возвращает координаты пробоин в единичной клетке [-1, 1].

// Семейства в порядке предпочтения (по удобству чтения)
export const FAMILIES = [
  { id: 'square', name: 'квадратное', of: (k) => k * k, min: 2 },
  { id: 'chex', name: 'центрированное шестиугольное', of: (k) => 3 * k * (k - 1) + 1, min: 2 },
  { id: 'tri', name: 'треугольное', of: (k) => (k * (k + 1)) / 2, min: 2 },
  { id: 'csq', name: 'центрированное квадратное', of: (k) => k * k + (k - 1) * (k - 1), min: 2 },
  { id: 'cube', name: 'кубическое', of: (k) => k * k * k, min: 2, max: 3 },
  { id: 'line', name: 'линейное', of: (k) => k, min: 1, max: 2 },
];
// Прямоугольники a × b не вытянутее 4 : 5 — одна фигура лучше двух (продолговатые n(n+1) — фигурные)
const RATIO = 1.25;
function rectOf(n) {
  for (let a = Math.floor(Math.sqrt(n)); a >= 2; a--) {
    if (n % a) continue;
    const b = n / a;
    if (b > a && b / a <= RATIO) return { family: b === a + 1 ? 'oblong' : 'rect', k: a, b };
  }
  return null;
}

// Все фигурные представления числа n (точные)
export function exactFigures(n) {
  const out = [];
  for (const f of FAMILIES) {
    for (let k = f.min; k <= (f.max || 20); k++) {
      const v = f.of(k);
      if (v === n) out.push({ family: f.id, k });
      if (v >= n) break;
    }
  }
  return out;
}

// Разложение клетки: фигура плюс остаток (остаток — снова фигурой), не глубже трёх фигур
export function decompose(n) {
  if (n < 0 || n > 99 || !Number.isInteger(n)) throw new Error('клетка числа — целое от 0 до 99: ' + n);
  if (n === 0) return [];
  if (n === 1) return [{ family: 'line', k: 1, value: 1 }];
  const ex = exactFigures(n);
  if (ex.length) return [{ ...ex[0], value: n }];
  const rc = rectOf(n);
  if (rc) return [{ ...rc, value: n }];
  // наибольшая фигура не больше n с наименьшим остатком; при равенстве — по порядку семейств
  let best = null;
  FAMILIES.forEach((f, fi) => {
    if (f.id === 'line') return;
    for (let k = f.min; k <= (f.max || 20); k++) {
      const v = f.of(k);
      if (v > n) break;
      const rest = n - v;
      if (!best || rest < best.rest || (rest === best.rest && fi < best.fi)) best = { family: f.id, k, value: v, rest, fi };
    }
  });
  const head = { family: best.family, k: best.k, value: best.value };
  const tail = decompose(best.rest);
  const parts = [head, ...tail];
  if (parts.length > 3) {
    // слишком мелкий остаток после двух фигур: последнее рисуем линией точек
    const tailSum = parts.slice(2).reduce((a, p) => a + p.value, 0);
    return [parts[0], parts[1], { family: 'line', k: tailSum, value: tailSum }];
  }
  return parts;
}

// Цифры по основанию 100
export function digits100(n) {
  if (!Number.isInteger(n) || n < 0) throw new Error('число — целое неотрицательное: ' + n);
  if (n === 0) return [0];
  const out = [];
  while (n > 0) { out.unshift(n % 100); n = Math.floor(n / 100); }
  return out;
}

// Точки фигуры в собственных координатах (шаг 1), затем нормируются
function figurePoints(fig) {
  const { family, k } = fig;
  const pts = [];
  switch (family) {
    case 'square':
      for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) pts.push([j - (k - 1) / 2, i - (k - 1) / 2]);
      break;
    case 'tri': // ряды 1..k, вершина вверху (тетрактида при k = 4)
      for (let r = 0; r < k; r++) for (let j = 0; j <= r; j++) pts.push([j - r / 2, (r - (k - 1) / 2) * 0.866]);
      break;
    case 'csq': // ромб: кольца вокруг центра
      for (let x = -(k - 1); x <= k - 1; x++) for (let y = -(k - 1); y <= k - 1; y++) if (Math.abs(x) + Math.abs(y) <= k - 1) pts.push([x * 0.72, y * 0.72]);
      break;
    case 'chex': { // шестиугольные кольца
      pts.push([0, 0]);
      const dirs = [[1, 0], [0.5, 0.866], [-0.5, 0.866], [-1, 0], [-0.5, -0.866], [0.5, -0.866]];
      for (let ring = 1; ring < k; ring++) {
        let x = ring, y = 0;
        for (let side = 0; side < 6; side++) {
          const [dx, dy] = dirs[(side + 2) % 6];
          for (let s = 0; s < ring; s++) { pts.push([x, y]); x += dx; y += dy; }
        }
      }
      break;
    }
    case 'cube': // k слоёв k×k, сдвинутых по диагонали
      for (let z = 0; z < k; z++) for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) pts.push([j - (k - 1) / 2 + z * 0.45, i - (k - 1) / 2 - z * 0.45]);
      break;
    case 'oblong': case 'rect':
      for (let i = 0; i < k; i++) for (let j = 0; j < fig.b; j++) pts.push([j - (fig.b - 1) / 2, i - (k - 1) / 2]);
      break;
    case 'line':
      for (let j = 0; j < k; j++) pts.push([j - (k - 1) / 2, 0]);
      break;
  }
  return pts;
}

// Раскладка клетки: главная фигура слева, остаток — фигурами правее, всё вписано в [-1, 1]
export function cellLayout(n) {
  const parts = decompose(n);
  if (!parts.length) return { parts, points: [], empty: true };
  const groups = parts.map(figurePoints);
  let x0 = 0;
  const placed = [];
  groups.forEach((g, gi) => {
    const xs = g.map((p) => p[0]);
    const w = Math.max(...xs) - Math.min(...xs);
    const shift = x0 - Math.min(...xs);
    for (const [x, y] of g) placed.push({ x: x + shift, y, group: gi });
    x0 += w + 1.6;
  });
  const xs = placed.map((p) => p.x), ys = placed.map((p) => p.y);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1);
  const scale = 1.5 / span;
  return {
    parts,
    pitch: scale,
    points: placed.map((p) => ({ x: (p.x - cx) * scale, y: (p.y - cy) * scale, group: p.group })),
    empty: false,
  };
}

const FAMILY_NAME = Object.fromEntries(FAMILIES.map((f) => [f.id, f.name]));
const WORD = { 1: 'одна', 2: 'две', 3: 'три', 4: 'четыре' };
const pipWord = (v) => `${v} ${v % 10 === 1 && v % 100 !== 11 ? 'пробоина' : [2, 3, 4].includes(v % 10) && ![12, 13, 14].includes(v % 100) ? 'пробоины' : 'пробоин'}`;
const figureShape = { oblong: 'прямоугольником', rect: 'прямоугольником', square: 'квадратом', chex: 'шестиугольником с центром', tri: 'треугольником', csq: 'ромбом с центром', cube: 'кубом', line: 'в ряд' };

// Словесное описание клетки для описи
export function describeCell(n) {
  const parts = decompose(n);
  if (!parts.length) return 'пустая клетка (ноль)';
  return parts.map((p) => (p.family === 'line' && p.k === 1 ? 'одна пробоина' : `${pipWord(p.value)} ${figureShape[p.family]}${p.b ? ` ${p.k} × ${p.b}` : ''}`)).join(' и ');
}
export const familyName = (id) => FAMILY_NAME[id];
export { WORD };

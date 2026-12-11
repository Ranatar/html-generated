// Фонология Хромалангвы 2.1 (спецификация §1): корни, ступени, строки, модальность, ахроматика.
// Единственные числа цвета в языке — прототипы корней (h), строки светлоты и доли модальности.
// Всё остальное вычисляется из них.
import { maxChroma, oklchToOklab } from '../core/color.js';

export const ROOTS = [
  { id: 'red', name: 'красный', cat: 'процесс', h: 27 },
  { id: 'orn', name: 'оранжевый', cat: 'отношение', h: 58 },
  { id: 'yel', name: 'жёлтый', cat: 'качество', h: 100 },
  { id: 'grn', name: 'зелёный', cat: 'место', h: 148 },
  { id: 'cyn', name: 'бирюзовый', cat: 'коммуникация', h: 200 },
  { id: 'blu', name: 'синий', cat: 'сущность', h: 262 },
  { id: 'vio', name: 'фиолетовый', cat: 'время', h: 300 },
  { id: 'mag', name: 'пурпурный', cat: 'аффект', h: 340 },
];
export const ROOT_IDS = ROOTS.map((r) => r.id);

// Строки светлоты тела — абстрактность (§1.6)
export const ROWS = { abs: 0.80, neu: 0.62, con: 0.44 };
export const ROW_NAMES = { abs: 'отвлечённая', neu: 'средняя', con: 'вещественная' };
export const SHEET_L = 0.28;

// Модальность — доля предела хромы строки (§1.6)
export const MOD = { re: 1, pot: 0.72, opt: 0.5, dub: 0.32, irr: 0.16 };

// Пороги различимости ΔE_OK (§1.7)
// identify (2.4): опознание поодиночке, без соседа для сравнения
export const THRESHOLDS = { neutralized: 0.02, sure: 0.04, identify: 0.10 };

// Ахроматические операторы: три корня по три ступени на одной оси светлоты (§1.5)
export const ACHRO = [
  { id: 'wht', step: 1, code: 'W1', L: 0.98, name: 'белый', sense: 'необходимость, несомненность' },
  { id: 'wht', step: 2, code: 'W2', L: 0.91, name: 'жемчужный', sense: 'высокая вероятность' },
  { id: 'wht', step: 3, code: 'W3', L: 0.84, name: 'молочный', sense: 'возможность' },
  { id: 'gry', step: 2, code: 'G2', L: 0.72, name: 'светло-серый', sense: 'слабая уверенность' },
  { id: 'gry', step: 1, code: 'G1', L: 0.60, name: 'серый', sense: 'нейтральность модуса' },
  { id: 'gry', step: 3, code: 'G3', L: 0.48, name: 'тёмно-серый', sense: 'неизвестность' },
  { id: 'blk', step: 3, code: 'B3', L: 0.36, name: 'графитовый', sense: 'скорее нет' },
  { id: 'blk', step: 2, code: 'B2', L: 0.20, name: 'антрацитовый', sense: 'частичное отрицание' },
  { id: 'blk', step: 1, code: 'B1', L: 0.07, name: 'чёрный', sense: 'отрицание высказывания' },
];

const indexOf = (id) => {
  const i = ROOT_IDS.indexOf(id);
  if (i < 0) throw new Error('нет корня ' + id);
  return i;
};

// Тон соседнего прототипа, развёрнутый так, чтобы разность с h(i) была кратчайшей в нужную сторону
function neighbourHue(i, dir) {
  const j = (i + dir + 8) % 8;
  let h = ROOTS[j].h;
  if (dir > 0 && h < ROOTS[i].h) h += 360;
  if (dir < 0 && h > ROOTS[i].h) h -= 360;
  return h;
}
const wrap = (h) => ((h % 360) + 360) % 360;

// Ступень корня (§1.4): 1 — прототип, 2 — на треть к предыдущему, 3 — на треть к следующему
export function stemHue(id, step = 1) {
  const i = indexOf(id);
  const h = ROOTS[i].h;
  if (step === 1) return h;
  const target = neighbourHue(i, step === 2 ? -1 : 1);
  return wrap(h + (target - h) / 3);
}

// Сектор корня: от середины до предыдущего прототипа до середины до следующего
export function sectorBounds(id) {
  const i = indexOf(id);
  const h = ROOTS[i].h;
  return [wrap(h + (neighbourHue(i, -1) - h) / 2), wrap(h + (neighbourHue(i, 1) - h) / 2)];
}

// Предел хромы тела в строке: общий для всех трёх ступеней корня (ступень не меняет насыщенности)
export const rowCmax = (id, L) => Math.min(...[1, 2, 3].map((s) => maxChroma(L, stemHue(id, s))));

// Собственная светлота слоя (§1.8): где у корня хрома наибольшая
const layerCache = new Map();
export function layerLC(id) {
  if (layerCache.has(id)) return layerCache.get(id);
  let best = 0;
  let bestL = 0.5;
  for (let L = 0.3; L <= 0.92; L += 0.005) {
    const c = rowCmax(id, L);
    if (c > best) { best = c; bestL = L; }
  }
  const out = { L: +bestL.toFixed(3), C: +best.toFixed(3) };
  layerCache.set(id, out);
  return out;
}

// Цвет тела: корень, ступень, строка (абстрактность), модальность
export function bodyLch(id, step, row, mod) {
  const L = ROWS[row];
  return [L, rowCmax(id, L) * MOD[mod], stemHue(id, step)];
}
export const bodyLab = (id, step, row, mod) => oklchToOklab(bodyLch(id, step, row, mod));

// Цвет слоя: своя светлота, полная хрома, тон ступени
export function layerLch(id, step = 1) {
  const { L } = layerLC(id);
  return [L, rowCmax(id, L), stemHue(id, step)];
}
export const layerLab = (id, step = 1) => oklchToOklab(layerLch(id, step));

export const achroByCode = (code) => ACHRO.find((a) => a.code === code);

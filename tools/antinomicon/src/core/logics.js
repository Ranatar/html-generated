// Встроенные логики. Табличные — данные для makeMatrix; остальные (LPm, C1, D2) — свои движки.
import { makeMatrix } from './matrix.js';

const range = (k) => Array.from({ length: k }, (_, i) => i);
const table = (k, fn) => range(k).map((a) => range(k).map((b) => fn(a, b)));

// Трёхзначные по Клини: 0 = ложь, 1 = третье (½), 2 = истина.
const kleene3 = {
  values: ['0', '½', '1'],
  not: [2, 1, 0],
  and: table(3, Math.min),
  or: table(3, Math.max),
  top: 2, bot: 0,
};

// FDE: f = 0, n = 1, b = 2, t = 3. Порядок истинности: f < n, b < t; n и b несравнимы.
const FDE_LE = (a, b) => a === b || a === 0 || b === 3;
function fdeMeet(a, b) { if (FDE_LE(a, b)) return a; if (FDE_LE(b, a)) return b; return 0; }
function fdeJoin(a, b) { if (FDE_LE(a, b)) return b; if (FDE_LE(b, a)) return a; return 3; }
const fde = {
  values: ['f', 'n', 'b', 't'],
  glyph: ['f', 'n', 'b', 't'],
  not: [3, 1, 2, 0],
  and: table(4, fdeMeet),
  or: table(4, fdeJoin),
  top: 3, bot: 0,
};

export const SPECS = {
  CL: {
    id: 'CL', name: 'Классическая логика', short: 'CL',
    values: ['0', '1'], glyph: ['f', 't'], designated: [1],
    not: [1, 0], and: table(2, Math.min), or: table(2, Math.max), top: 1, bot: 0,
    note: 'Эталон. Из противоречия здесь следует всё.',
  },
  K3: {
    id: 'K3', name: 'K3 Клини', short: 'K3', ...kleene3, glyph: ['f', 'n', 't'], designated: [2],
    note: 'Третье значение — лакуна: ни истинно, ни ложно. Взрыв остаётся, пропадает исключённое третье.',
    source: 'Priest 2008, 7.3',
  },
  LP: {
    id: 'LP', name: 'LP Приста', short: 'LP', ...kleene3, glyph: ['f', 'b', 't'], designated: [1, 2],
    note: 'Те же таблицы, что у K3, но третье значение — пресыщение: и истинно, и ложно. Взрыва нет.',
    source: 'Priest 1979; 2008, 7.4',
  },
  FDE: {
    id: 'FDE', name: 'FDE Белнапа–Данна', short: 'FDE', ...fde, designated: [2, 3],
    note: 'Четыре значения: только истинно, только ложно, и то и другое, ни то ни другое. Тавтологий нет.',
    source: 'Belnap 1977; Priest 2008, гл. 8; предикаты статуса — Priest 2010, §3.2',
  },
  RM3: {
    id: 'RM3', name: 'RM3', short: 'RM3', ...kleene3, glyph: ['f', 'b', 't'], designated: [1, 2],
    oimp: [[2, 2, 2], [0, 1, 2], [0, 0, 2]],
    ownImpName: 'импликация RM3',
    note: 'LP со своей импликацией →, для которой modus ponens верен.',
    source: 'Priest 2008, 7.4.6',
  },
  L3: {
    id: 'L3', name: 'Ł3 Лукасевича', short: 'Ł3', ...kleene3, glyph: ['f', 'n', 't'], designated: [2],
    oimp: [[2, 2, 2], [1, 2, 2], [0, 1, 2]],
    ownImpName: 'импликация Лукасевича',
    note: 'Контраст: «третье» здесь не «оба», и противоречие по-прежнему взрывает.',
    source: 'Priest 2008, 7.3.8',
  },
  LFI1: {
    id: 'LFI1', name: 'LFI1', short: 'LFI1', ...kleene3, glyph: ['f', 'b', 't'], designated: [1, 2],
    oimp: [[2, 2, 2], [0, 1, 2], [0, 1, 2]],
    cons: [2, 0, 2],
    ownImpName: 'импликация LFI1',
    note: 'Логика формальной противоречивости с табличным ∘: ∘A истинно, когда A не пресыщено. Из A, ¬A, ∘A следует всё.',
    source: 'Carnielli, Marcos, de Amo 2000, §2–3 (∘ = ¬•)',
  },
  FDEe: {
    id: 'FDEe', name: 'Катушкоти: FDE с пустотой', short: 'FDEφ',
    values: ['f', 'n', 'b', 't', 'e'], glyph: ['f', 'n', 'b', 't', 'e'], designated: [2, 3],
    not: [3, 1, 2, 0, 4],
    and: table(5, (a, b) => (a === 4 || b === 4) ? 4 : fdeMeet(a, b)),
    or: table(5, (a, b) => (a === 4 || b === 4) ? 4 : fdeJoin(a, b)),
    top: 3, bot: 0,
    note: 'Пятое значение e — «ни один из четырёх углов» (пустота): входит e — выходит e. Углы выражаются предикатами статуса T⟨A⟩, F⟨A⟩, B⟨A⟩, N⟨A⟩, E⟨A⟩.',
    source: 'Priest 2010, 4.2',
  },
};

export const MATRIX = {};
for (const id in SPECS) MATRIX[id] = makeMatrix(SPECS[id]);

// Порядок столбцов на странице.
export const LOGIC_ORDER = ['CL', 'K3', 'LP', 'FDE', 'RM3', 'L3', 'LPm', 'LFI1', 'C1', 'D2', 'FDEe'];

export const EXTRA = {
  LPm: {
    id: 'LPm', name: 'LPm — минимально противоречивое LP', short: 'LPm', kind: 'lpm',
    note: 'Берутся только модели LP с наименьшим (по включению) набором пресыщенных атомов: противоречие держится в карантине, вне его — классика.',
    source: 'Priest 1991', values: ['0', '½', '1'], glyph: ['f', 'b', 't'],
  },
  C1: {
    id: 'C1', name: 'C1 да Косты', short: 'C1', kind: 'c1',
    note: 'Двузначные оценки с особыми условиями для ¬: ¬A может быть истинно вместе с A. ∘A — сокращение ¬(A ∧ ¬A); при ∘A противоречие взрывает.',
    source: 'da Costa 1974; семантика и квазиматрицы — da Costa & Alves 1977', values: ['0', '1', '1, ¬1'], glyph: ['f', 't', 'b'],
    ownImpName: 'импликация C1 (классическая позитивная)',
  },
  D2: {
    id: 'D2', name: 'D2 Яськовского', short: 'D2', kind: 'd2',
    note: 'Дискуссивная логика: тезис принят, если его держится хотя бы один участник. Своя импликация — дискуссивная: «если кто-то утверждает A, то B».',
    source: 'Jaśkowski 1948', values: ['0', '1'], glyph: ['f', 't'],
    ownImpName: 'дискуссивная импликация Cd',
  },
};

export function logicInfo(id) { return MATRIX[id] || EXTRA[id] || null; }

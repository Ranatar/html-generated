// Квантовая космология (§7.2): спекулятивная дискретная модель. Геометрия мира — одно из конечных состояний; раз в
// промежуток она переходит по строке нормированной матрицы вероятностей. Это стохастическая аналогия, а не квантовая гравитация.
import { uniform2 } from '../core/philox.js';
import { diag } from '../laws/params.js';

export const GEOMETRY_LIMITS = { states: 8 };
const DEFAULT = {
  states: ['замкнутая', 'плоская', 'открытая'],
  matrix: [[0.6, 0.4, 0], [0.2, 0.6, 0.2], [0, 0.4, 0.6]],
  start: 1,
};
export const makeGeometry = (q = {}, p) => {
  const states = q.states ?? DEFAULT.states,
    start = q.start ?? (q.states ? 0 : DEFAULT.start);
  return {
    states: [...states],
    matrix: (q.matrix ?? DEFAULT.matrix).map(r => r.map(x => x + 0)),
    now: start,
    start,
    acc: 0,
    steps: 0,
    jumps: 0,
    copies: new Array(p.quantumCopies).fill(start),
    expect: states.map((_, i) => (i === start ? 1 : 0)),
  };
};
export function checkMatrix(states, matrix, path) {
  if (
    !Array.isArray(states) ||
    states.length < 2 ||
    states.length > GEOMETRY_LIMITS.states ||
    !states.every(x => typeof x === 'string' && x.trim() && x.length <= 60) ||
    new Set(states).size !== states.length
  )
    return [
      diag('quantum.states', `${path}.states`, `Состояний — от 2 до ${GEOMETRY_LIMITS.states}, с разными названиями.`),
    ];
  if (!Array.isArray(matrix) || matrix.length !== states.length)
    return [diag('quantum.matrix', `${path}.matrix`, 'В матрице столько строк, сколько состояний.')];
  return matrix.flatMap((r, i) =>
    !Array.isArray(r) || r.length !== states.length || !r.every(x => Number.isFinite(x) && x >= 0 && x <= 1)
      ? [diag('quantum.row', `${path}.matrix[${i}]`, 'Вероятности — числа от 0 до 1, по одной на состояние.')]
      : Math.abs(r.reduce((a, x) => a + x, 0) - 1) > 1e-9
        ? [
            diag(
              'quantum.norm',
              `${path}.matrix[${i}]`,
              `Сумма вероятностей перехода из состояния «${states[i]}» равна ${Number(r.reduce((a, x) => a + x, 0).toPrecision(6))}, а должна быть 1.`,
              'Поправьте строку или нормируйте её.'
            ),
          ]
        : []
  );
}
export function checkGeometry(q, path) {
  if (q === undefined) return [];
  if (!q || typeof q !== 'object' || Object.keys(q).some(k => !['states', 'matrix', 'start'].includes(k)))
    return [diag('quantum.shape', path, 'Геометрия описывается полями states, matrix и start.')];
  const states = q.states ?? DEFAULT.states,
    ds = checkMatrix(states, q.matrix ?? (q.states ? null : DEFAULT.matrix), path);
  if (q.start !== undefined && !(Number.isInteger(q.start) && q.start >= 0 && q.start < states.length))
    ds.push(diag('quantum.start', `${path}.start`, 'Начальное состояние — номер из списка.'));
  return ds;
}
const pick = (row, u) => {
  let s = 0;
  for (let i = 0; i < row.length; i++) {
    s += row[i];
    if (u < s) return i;
  }
  return row.reduce((k, x, i) => (x > 0 ? i : k), 0);
};
/** @returns {{geometry, events}} */
export function runGeometry(g0, p, h, seed) {
  let g = { ...g0, acc: g0.acc + h };
  const events = [];
  // если копий стало больше или меньше, ансамбль собирается заново из нынешнего распределения только по числу
  if (g.copies.length !== p.quantumCopies)
    g = { ...g, copies: Array.from({ length: p.quantumCopies }, (_, i) => g.copies[i] ?? g.start) };
  while (g.acc >= p.quantumTime - 1e-9 * h) {
    const at = (i, k) => uniform2({ seed, system: 'geometry', lineage: k, kind: 'jump', tick: g.steps, sample: i })[0],
      now = pick(g.matrix[g.now], at(0, 'мир'));
    if (now !== g.now)
      events.push({
        kind: 'quantum.jump',
        participants: [],
        ruleId: 'quantum.chain',
        facts: { from: g.states[g.now], to: g.states[now], chance: g.matrix[g.now][now] },
      });
    g = {
      ...g,
      acc: Math.max(0, g.acc - p.quantumTime),
      steps: g.steps + 1,
      jumps: g.jumps + Number(now !== g.now),
      now,
      copies: g.copies.map((s, i) => pick(g.matrix[s], at(i, 'копия'))),
      expect: g.states.map((_, j) => g.expect.reduce((s, x, i) => s + x * g.matrix[i][j], 0)),
    };
  }
  return { geometry: g, events };
}
/** Доли ансамбля по состояниям — рядом с ними ожидание из матрицы. */
export const shareOf = g => g.states.map((_, i) => g.copies.filter(s => s === i).length / g.copies.length);
/** Разбегание ансамбля: 0 — все копии одинаковы, 1 — все состояния равновероятны. */
export const spreadOf = g =>
  -shareOf(g).reduce((s, x) => (x ? s + x * Math.log(x) : s), 0) / Math.log(g.states.length) + 0;
export const validGeometry = g => {
  const idx = x => Number.isInteger(x) && x >= 0 && x < g.states.length,
    nat = x => Number.isSafeInteger(x) && x >= 0;
  return (
    !!g &&
    Object.keys(g).sort().join() === 'acc,copies,expect,jumps,matrix,now,start,states,steps' &&
    !checkMatrix(g.states, g.matrix, 'x').length &&
    idx(g.now) &&
    idx(g.start) &&
    Number.isFinite(g.acc) &&
    g.acc >= 0 &&
    nat(g.steps) &&
    nat(g.jumps) &&
    Array.isArray(g.copies) &&
    g.copies.length > 0 &&
    g.copies.length <= 2000 &&
    g.copies.every(idx) &&
    Array.isArray(g.expect) &&
    g.expect.length === g.states.length &&
    g.expect.every(x => x >= 0 && x <= 1 + 1e-9)
  );
};

// Сравнение ветвей по модельному времени: первое расхождение сверх допуска.
import { METRICS, valueOf } from './recorder.js';

/** Первое расхождение измеримой величины; сравниваются только общие такты обоих рядов. */
export function firstDivergence(a, b, metric, tolerance = 1e-9, body = null) {
  const other = new Map(b.map((s) => [s.tick, s]));
  let common = 0, last = null;
  for (const s of a) {
    const o = other.get(s.tick);
    if (!o) continue;
    common++; last = s.tick;
    const x = valueOf(s, metric, body), y = valueOf(o, metric, body);
    if (x === null && y === null) continue;
    if (x === null || y === null || Math.abs(x - y) > tolerance) return { metric, tolerance, tick: s.tick, t: s.t, a: x, b: y, common };
  }
  return { metric, tolerance, tick: null, common, last };
}
export const isMetric = (m) => Object.hasOwn(METRICS, m);

/** Чем ветвь отличается от родителя: список правок, сделанных в ней самой. */
export function describeChange(branch) {
  return branch.log.filter((l) => !l.command.kind.startsWith('task.')).length;
}

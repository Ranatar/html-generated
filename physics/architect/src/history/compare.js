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

/** Команда внутрь области — это та команда, которую она несёт. */
export const innerCommand = (c) => (c.kind === 'domain.command' ? { ...c, kind: String(c.payload?.command?.kind), payload: c.payload?.command?.payload } : c);
/**
 * Сколько условий изменено командами журнала между двумя тактами. Одно условие — одно поле: пакет, который
 * меняет скорости обоих тел пары, — одна правка, а масса и скорость вместе — две. Задания, приборы и имена не в счёт.
 */
export function countEdits(log, from = 0, to = Infinity) {
  let n = 0;
  for (const { command } of log) {
    const c = innerCommand(command);
    if (c.tick < from || c.tick > to) continue;
    const fields = new Set();
    for (const k of c.kind === 'batch' ? c.payload.commands : [c]) {
      if (k.kind.startsWith('task.') || k.kind.startsWith('instrument.')) continue;
      if (k.kind !== 'body.edit') { n++; continue; }
      for (const [f, v] of Object.entries(k.payload.set)) if (f !== 'name') (v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).map((s) => `${f}.${s}`) : [f]).forEach((s) => fields.add(s));
    }
    n += fields.size;
  }
  return n;
}
/** Чем ветвь отличается от родителя: число условий, изменённых в ней самой. */
export const describeChange = (branch) => countEdits(branch.log);

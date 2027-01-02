// Сравнение ветвей по модельному времени: первое расхождение сверх допуска.
import { METRICS, valueOf } from './recorder.js';

/** Первое расхождение измеримой величины; сравниваются только общие такты обоих рядов. */
export function firstDivergence(a, b, metric, tolerance = 1e-9, body = null, shift = 0) {
  const has = list => list.some(s => valueOf(s, metric, body) !== null);
  // величины, которой в одном из миров нет вовсе, не сравнивают: это не расхождение
  if (has(a) !== has(b)) return { metric, tolerance, tick: null, common: 0, last: null, missing: has(a) ? 'b' : 'a' };
  const other = shift ? shifted(b, metric, body, shift) : new Map(b.map(s => [s.tick, s]));
  let common = 0,
    last = null;
  for (const s of a) {
    const o = shift
      ? s.tick + shift >= b[0]?.tick && s.tick + shift <= b[b.length - 1]?.tick
        ? other
        : null
      : other.get(s.tick);
    if (!o) continue;
    common++;
    last = s.tick;
    const x = valueOf(s, metric, body),
      y = shift ? o(s.tick) : valueOf(o, metric, body);
    if (x === null && y === null) continue;
    if (x === null || y === null || Math.abs(x - y) > tolerance)
      return { metric, tolerance, tick: s.tick, t: s.t, a: x, b: y, common };
  }
  return { metric, tolerance, tick: null, common, last };
}
/** Ряд b, сдвинутый на shift тактов: между отсчётами — по прямой. */
function shifted(b, metric, body, shift) {
  return tick => {
    const t = tick + shift;
    let i = b.findIndex(s => s.tick >= t);
    if (i <= 0) i = 1;
    const p = b[i - 1],
      q = b[i] ?? p,
      x = valueOf(p, metric, body),
      y = valueOf(q, metric, body);
    return x === null || y === null || q.tick === p.tick ? x : x + ((y - x) * (t - p.tick)) / (q.tick - p.tick);
  };
}
/** Сдвиг, при котором первое событие вида kind приходится в обеих ветвях на один такт; null — в одной из них его не было. */
export function shiftTo(a, b, kind) {
  const x = a.find(e => e.kind === kind),
    y = b.find(e => e.kind === kind);
  return x && y ? y.tick - x.tick : null;
}
export const isMetric = m => Object.hasOwn(METRICS, m);

/** Команда внутрь области — это та команда, которую она несёт. */
export const innerCommand = c =>
  c.kind === 'domain.command'
    ? { ...c, kind: String(c.payload?.command?.kind), payload: c.payload?.command?.payload }
    : c;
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
      if (k.kind !== 'body.edit') {
        n++;
        continue;
      }
      for (const [f, v] of Object.entries(k.payload.set))
        if (f !== 'name')
          (v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).map(s => `${f}.${s}`) : [f]).forEach(s =>
            fields.add(s)
          );
    }
    n += fields.size;
  }
  return n;
}
/** Сами условия, изменённые в ветви: [{what, id?, value?}], не больше limit; слова к ним подбирает экран. */
export function nameEdits(branch, limit = 6) {
  const out = [];
  for (const { command } of branch.log) {
    const c = innerCommand(command);
    for (const k of c.kind === 'batch' ? c.payload.commands : [c]) {
      if (out.length >= limit) return out;
      if (k.kind.startsWith('task.') || k.kind.startsWith('instrument.')) continue;
      if (k.kind === 'param.set') out.push({ what: 'param', id: k.payload.name, value: k.payload.value });
      else if (k.kind === 'body.edit') {
        const fields = Object.keys(k.payload.set).filter(f => f !== 'name');
        if (fields.length) out.push({ what: 'body', id: k.payload.id, fields });
      } else out.push({ what: 'command', id: k.kind });
    }
  }
  return out;
}
/** Чем ветвь отличается от родителя: число условий, изменённых в ней самой. */
export const describeChange = branch => countEdits(branch.log);

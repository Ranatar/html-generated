// Тексты хроники строятся из событий, а не хранятся в них.
import { num } from './dom.js';
const FIELD = { name: 'имя', kind: 'вид', m: 'масса', r: 'радиус', x: 'положение', v: 'скорость' };
const val = (v) => (Array.isArray(v) ? `(${v.map((c) => num(c, 4)).join('; ')})` : typeof v === 'number' ? num(v, 5) : `«${v}»`);
const PARAM = { G: 'G', epsilon: 'ε', noiseSigma: 'σ толчков', contact: 'правило столкновения' };
const T = {
  'body.added': (e) => `Добавлено тело «${e.facts.after.name}», масса ${num(e.facts.after.m)}`,
  'body.removed': (e) => `Удалено тело «${e.facts.before.name}»`,
  'body.edited': (e, name) => `«${name(e.participants[0])}»: ` + Object.keys(e.facts.after).map((k) => `${FIELD[k]} ${val(e.facts.before[k])} → ${val(e.facts.after[k])}`).join(', '),
  'body.merged': (e) => `Столкновение: «${e.facts.parents[0].name}» и «${e.facts.parents[1].name}» слились, масса ${num(e.facts.mass)}, в тепло ушло ${num(e.facts.heat, 3)}`,
  'param.changed': (e) => `${PARAM[e.facts.name] ?? e.facts.name}: ${val(e.facts.before)} → ${val(e.facts.after)}`,
  'task.started': () => 'Начата попытка: стабильная круговая орбита',
  'task.done': (e) => `Задание выполнено. ${e.facts.reason}`,
  'task.failed': (e) => `Задание не выполнено. ${e.facts.reason}`,
  'task.cancelled': (e) => `Задание отменено. ${e.facts.reason ?? ''}`,
};
export const describe = (e, name) => (T[e.kind] ?? (() => e.kind))(e, name);
export const ORIGIN = { law: 'закон', author: 'правка' };

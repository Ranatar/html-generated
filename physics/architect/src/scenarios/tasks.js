// Задания — автоматы, которые продвигает только такт мира. Пауза, кадры и таймеры на них не влияют.
// У любого задания может быть срок args.deadline — в единицах времени мира от начала попытки.
import { timeOf } from '../core/world.js';
import { circular, bound, ORBIT } from './tasks/orbit.js';
import { genesis, lastLight, warning, question, split, ship } from './tasks/living.js';
import { starless } from './tasks/space.js';
import { supernova, encounter } from './tasks/cosmic.js';
import { nestedHistory } from './tasks/nested.js';
import { custom } from './tasks/custom.js';
import { explainSky, modelHidden, rescue } from './tasks/party.js';

export { ORBIT };
export const TASKS = {
  'orbit.circular': circular,
  'pair.bound': bound,
  'star.supernova': supernova,
  'galaxy.encounter': encounter,
  'cosmos.starless': starless,
  'life.genesis': genesis,
  'society.lastlight': lastLight,
  'society.warning': warning,
  'society.question': question,
  'scenario.goal': custom,
  'nest.history': nestedHistory,
  'inner.explain': explainSky,
  'study.solve': modelHidden,
  'trace.rescue': rescue,
  'mind.split': split,
  'mind.ship': ship,
};

/** Ручная правка: попытка начинается заново, а если условия задания больше не выполнены — отменяется. */
export function touchTasks(w, ids) {
  const events = [];
  const tasks = w.tasks.map(t => {
    if (t.status !== 'active') return t;
    const def = TASKS[t.kind],
      args = t.progress.now ? { ...t.args, star: t.progress.now } : t.args,
      bad = def.check(w, args);
    if (bad.length) {
      const reason = ['task.pair', 'task.star', 'task.galaxies', 'task.planet', 'task.groups', 'task.minds'].includes(
        bad[0].code
      )
        ? /groups|minds/.test(bad[0].code)
          ? 'Того, кто выбран для задания, больше нет.'
          : 'Тело, выбранное для задания, удалено или изменило вид.'
        : bad[0].message;
      events.push({
        kind: 'task.cancelled',
        ruleId: 'task.' + t.kind,
        facts: { attempt: t.attempt, task: t.kind, reason },
      });
      return { ...t, status: 'cancelled', reason, endTick: w.tick };
    }
    if (def.steady || (ids && !def.involves(t, ids))) return t;
    return { ...t, startTick: w.tick, progress: { ...def.begin(w, args), note: 'Отсчёт начат заново после правки.' } };
  });
  return { tasks, events };
}

export function runTasks(w, merges, happened = []) {
  const events = [];
  const gone = new Set(merges.filter(m => !m.dust).flatMap(m => [m.a, m.b]));
  const tasks = w.tasks.map(t => {
    if (t.status !== 'active') return t;
    const def = TASKS[t.kind];
    let r =
      gone.size && !def.follows && def.involves(t, gone)
        ? { status: 'failed', reason: 'Тело, выбранное для задания, столкнулось с другим.' }
        : def.advance(w, t, happened);
    if (!r.status && t.args.deadline > 0 && timeOf(w) - timeOf(w, t.startTick) >= t.args.deadline)
      r = def.open
        ? { ...r, status: 'open', reason: 'Вопрос остался открытым: срок вышел, а данных не хватило.' }
        : { ...r, status: 'failed', reason: 'Время вышло.' };
    if (!r.status) return { ...t, progress: r.progress };
    events.push({
      kind: r.status === 'done' ? 'task.done' : r.status === 'open' ? 'task.open' : 'task.failed',
      ruleId: 'task.' + t.kind,
      facts: { attempt: t.attempt, task: t.kind, reason: r.reason },
    });
    return { ...t, progress: r.progress ?? t.progress, status: r.status, reason: r.reason, endTick: w.tick };
  });
  return { tasks, events };
}

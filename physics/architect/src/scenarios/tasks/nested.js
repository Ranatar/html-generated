// Задание «Мир в мире» (§9.4, §11.4): судит по истории дочернего мира и по ответу, дошедшему до хоста.
import { diag } from '../../laws/params.js';

const say = x => String(Number(x.toPrecision(3))).replace('.', ','),
  num = (...xs) => xs.every(Number.isFinite);
/** Собственное время дочернего мира: у остановленного — то, что успело пройти. */
const mine = (w, host) => (w.nested?.sims ?? []).filter(q => q.host === host);
/** args: {group, history — сколько времени должен прожить потомок, people — доля людей хоста, deadline} */
export const nestedHistory = {
  label: 'Мир в мире',
  goal: 'Потомок должен прожить объявленный срок и ответить на сообщение, а хост — не погубить себя ради этого.',
  hints: [
    'Энергия хоста одна на всех: её тратят и наблюдения, и счёт дочернего мира. Посмотрите, на что она уходит.',
    'Темп потомка задаёт, сколько шагов заказано, а запас хоста — сколько будет оплачено. Сравните заказанное время с прошедшим.',
    'Попросите хозяев ничего не делать, поднимите темп вдвое и отправьте сообщение: у жителей есть радио.',
  ],
  check(w, { group, history }) {
    if (!w.society?.groups.some(g => g.id === group))
      return [diag('task.groups', 'payload.args.group', 'Группы-хоста нет.')];
    if (w.params.nesting !== 'on' || w.params.society !== 'on')
      return [diag('task.nested', 'params.nesting', 'Вложенные миры выключены.')];
    return Number.isFinite(history) && history > 0
      ? []
      : [diag('task.window', 'payload.args.history', 'Срок — положительное число.')];
  },
  begin: (w, { group }) => ({
    start: w.society.groups.find(g => g.id === group).people,
    was: Object.fromEntries(mine(w, group).map(q => [q.id, [q.ticks, q.heard]])),
    h: {},
    time: 0,
    answered: false,
    people: 1,
  }),
  advance(w, t) {
    const g = w.society?.groups.find(x => x.id === t.args.group),
      p = t.progress;
    if (!g) return { status: 'failed', reason: 'Хост погиб, и потомок вместе с ним.' };
    const h = { ...p.h };
    let time = 0,
      answered = false;
    for (const q of mine(w, g.id)) {
      if (q.world) h[q.id] = q.world.step.num / q.world.step.den;
      const [ticks, heard] = p.was[q.id] ?? [q.parent === null ? 0 : (q.log[0]?.tick ?? 0), 0],
        own = (q.ticks - ticks) * (h[q.id] ?? 0),
        word = q.heard > heard;
      if (own >= time) {
        time = own;
        answered = word;
      }
    }
    const people = g.people / p.start,
      next = { ...p, h, time, answered, people };
    if (people < (t.args.people ?? 0.5))
      return {
        progress: next,
        status: 'failed',
        reason: `У хоста осталось ${Math.round(people * 100)} % людей: потомок стоил слишком дорого.`,
      };
    return time >= t.args.history - 1e-9 && answered
      ? {
          progress: next,
          status: 'done',
          reason: `Потомок прожил ${say(time)} и ответил; у хоста осталось ${say(g.energy)} энергии.`,
        }
      : { progress: next };
  },
  involves: (t, ids) => ids.has(t.args.group),
  fraction: t =>
    t.status === 'done'
      ? 1
      : Math.min(0.99, 0.8 * Math.min(1, t.progress.time / t.args.history) + (t.progress.answered ? 0.2 : 0)),
  status: t =>
    `Потомок прожил ${say(t.progress.time)} из ${say(t.args.history)}. ${t.progress.answered ? 'Ответ получен.' : 'Ответа ещё нет.'}`,
  valid: p =>
    num(p.start, p.time, p.people) &&
    typeof p.answered === 'boolean' &&
    [p.was, p.h].every(o => o && typeof o === 'object' && !Array.isArray(o)) &&
    Object.values(p.was).every(x => Array.isArray(x) && x.length === 2 && num(...x)) &&
    Object.values(p.h).every(x => num(x)),
};

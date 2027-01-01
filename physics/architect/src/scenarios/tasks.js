// Задания — автоматы, которые продвигает только такт мира. Пауза, кадры и таймеры на них не влияют.
import { diag } from '../laws/params.js';
import { bodyOf, stepLength } from '../core/world.js';
import { elements } from '../systems/orbit.js';
import { cross, dot, norm } from '../core/vec.js';

const TAU = 2 * Math.PI;
export const ORBIT = { turns: 2, maxE: 0.02, maxSpread: 0.05, maxAngle: Math.PI / 4 };

const fresh = (r, normal, note) => ({ r, normal, angle: 0, rMin: norm(r), rMax: norm(r), rSum: 0, samples: 0, e: null, note });

export const TASKS = {
  'orbit.circular': {
    label: 'Стабильная круговая орбита',
    goal: 'Два полных оборота в одну сторону при эксцентриситете не больше 0,02 и разбросе расстояния не больше 5 %.',
    check(w, { primary, secondary }) {
      const a = bodyOf(w, primary), b = bodyOf(w, secondary);
      if (!a || !b || a === b) return [diag('task.pair', 'payload.args', 'Выберите два разных тела.')];
      if (a.m + b.m <= 0) return [diag('task.mass', 'payload.args', 'Хотя бы у одного тела должна быть масса.')];
      if (w.params.epsilon > 0) return [diag('task.softening', 'params.epsilon', 'Критерий выведен для ε = 0.', 'Уберите смягчение.')];
      if (w.entities.some((o) => o !== a && o !== b && o.m > 0)) return [diag('task.twoBody', 'entities', 'Задание рассчитано на два тела; третье массивное тело возмущает орбиту.', 'Уберите лишние тела.')];
      return [];
    },
    begin(w, { primary, secondary }) {
      const el = elements(bodyOf(w, primary), bodyOf(w, secondary), w.params.G);
      return fresh(el.r, el.normal, null);
    },
    advance(w, t) {
      const a = bodyOf(w, t.args.primary), b = bodyOf(w, t.args.secondary);
      if (!a || !b) return { status: 'failed', reason: 'Одно из тел пары исчезло.' };
      const el = elements(a, b, w.params.G), p = t.progress;
      const restart = (note) => ({ progress: { ...fresh(el.r, el.normal, note), e: Number.isFinite(el.e) ? el.e : null } });
      if (!el.bound) return restart('Орбита не замкнута: энергия не отрицательна.');
      if (!(norm(el.j) > 0)) return restart('Движение по прямой: момента импульса нет.');
      if (el.e > ORBIT.maxE) return restart('Орбита вытянута: эксцентриситет больше 0,02.');
      const turn = Math.atan2(dot(p.normal, cross(p.r, el.r)), dot(p.r, el.r));
      // сам угол мог «завернуться» через полный оборот, поэтому проверяется и угловая скорость
      if (Math.abs(turn) > ORBIT.maxAngle || norm(el.j) / (el.distance * el.distance) * stepLength(w) > ORBIT.maxAngle) return { status: 'failed', reason: 'За один такт тело проходит слишком большой угол; уменьшите шаг.' };
      if (turn * p.angle < 0) return restart('Направление обращения сменилось.');
      const d = el.distance;
      const q = { ...p, r: el.r, angle: p.angle + turn, rMin: Math.min(p.rMin, d), rMax: Math.max(p.rMax, d), rSum: p.rSum + d, samples: p.samples + 1, e: el.e, note: null };
      if ((q.rMax - q.rMin) / (q.rSum / q.samples) > ORBIT.maxSpread) return restart('Расстояние меняется больше чем на 5 %.');
      if (Math.abs(q.angle) >= ORBIT.turns * TAU) return { progress: q, status: 'done', reason: 'Два оборота пройдены.' };
      return { progress: q };
    },
    involves: (t, ids) => ids.has(t.args.primary) || ids.has(t.args.secondary),
    fraction: (t) => Math.min(1, Math.abs(t.progress.angle) / (ORBIT.turns * TAU)),
  },
};

/** Ручная правка: попытка начинается заново, а если условия задания больше не выполнены — отменяется. */
export function touchTasks(w, ids) {
  const events = [];
  const tasks = w.tasks.map((t) => {
    if (t.status !== 'active') return t;
    const def = TASKS[t.kind], bad = def.check(w, t.args);
    if (bad.length) {
      const reason = bad[0].code === 'task.pair' ? 'Тело пары удалено.' : bad[0].message;
      events.push({ kind: 'task.cancelled', ruleId: 'task.' + t.kind, facts: { attempt: t.attempt, reason } });
      return { ...t, status: 'cancelled', reason, endTick: w.tick };
    }
    if (ids && !def.involves(t, ids)) return t;
    return { ...t, startTick: w.tick, progress: { ...def.begin(w, t.args), note: 'Отсчёт начат заново после правки.' } };
  });
  return { tasks, events };
}

export function runTasks(w, merges) {
  const events = [];
  const gone = new Set(merges.flatMap((m) => [m.a, m.b]));
  const tasks = w.tasks.map((t) => {
    if (t.status !== 'active') return t;
    const def = TASKS[t.kind];
    const r = def.involves(t, gone) ? { status: 'failed', reason: 'Тело пары столкнулось с другим.' } : def.advance(w, t);
    if (!r.status) return { ...t, progress: r.progress };
    events.push({ kind: r.status === 'done' ? 'task.done' : 'task.failed', ruleId: 'task.' + t.kind, facts: { attempt: t.attempt, task: t.kind, reason: r.reason } });
    return { ...t, progress: r.progress ?? t.progress, status: r.status, reason: r.reason, endTick: w.tick };
  });
  return { tasks, events };
}

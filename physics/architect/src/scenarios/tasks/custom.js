// Задание из описания (§11.4): условия по событиям, интервалам, агрегатам и ролям. Кода в описании нет — только
// вид условия и числа, поэтому чужой сценарий не может ничего исполнить.
import { diag } from '../../laws/params.js';
import { timeOf } from '../../core/world.js';
import { detect } from '../../roles/detect.js';
import { METRICS, measure, valueOf } from '../../history/recorder.js';

export const CONDITIONS = {
  event: 'произошло событие',
  interval: 'величина держится',
  aggregate: 'величина за время',
  role: 'действия игрока',
};
export const OPS = { '>=': 'не меньше', '<=': 'не больше' };
export const FNS = { mean: 'среднее', max: 'наибольшее', min: 'наименьшее', range: 'размах' };
export const DEEDS_OF = { commands: 'число вмешательств', spent: 'потрачено запаса', trace: 'заметность следа, σ' };
const PARTS = 64;
const ok = (op, a, b) => a !== null && Number.isFinite(a) && (op === '>=' ? a >= b : a <= b);
const KEYS = {
  event: ['type', 'kind', 'count', 'who'],
  interval: ['type', 'metric', 'body', 'op', 'value', 'hold'],
  aggregate: ['type', 'metric', 'body', 'fn', 'over', 'op', 'value'],
  role: ['type', 'what', 'op', 'value'],
};

/** Проверка условия: путь до негодного поля. w — мир, в котором оно будет действовать. */
export function checkCondition(c, w, path) {
  const bad = (k, m, fix) => [diag('goal.' + k, `${path}.${k}`, m, fix)];
  if (!c || !Object.hasOwn(KEYS, String(c.type)))
    return bad('type', 'Вид условия неизвестен.', `Есть: ${Object.keys(KEYS).join(', ')}.`);
  const odd = Object.keys(c).find(k => !KEYS[c.type].includes(k));
  if (odd) return bad(odd, `Поля «${odd}» у этого условия нет.`);
  if (c.type === 'event') {
    if (typeof c.kind !== 'string' || !/^[a-z]+\.[A-Za-z]+$/.test(c.kind))
      return bad('kind', 'Вид события — например, star.born.');
    if (c.count !== undefined && !(Number.isInteger(c.count) && c.count >= 1 && c.count <= 1e6))
      return bad('count', 'Сколько раз — целое от 1.');
    return c.who === undefined || c.who === null || (typeof c.who === 'string' && c.who.length <= 40)
      ? []
      : bad('who', 'Участник — ID.');
  }
  if (!Object.hasOwn(OPS, String(c.op))) return bad('op', 'Сравнение: >= или <=.');
  if (!Number.isFinite(c.value)) return bad('value', 'Порог — конечное число.');
  if (c.type === 'role')
    return Object.hasOwn(DEEDS_OF, String(c.what)) ? [] : bad('what', `Есть: ${Object.keys(DEEDS_OF).join(', ')}.`);
  const M = Object.hasOwn(METRICS, String(c.metric)) ? METRICS[c.metric] : null;
  if (!M) return bad('metric', 'Такой величины нет.');
  if (M.own && !w.entities.some(b => b.id === c.body)) return bad('body', 'Величине нужно тело из этого мира.');
  if (c.type === 'interval')
    return Number.isFinite(c.hold) && c.hold >= 0 && c.hold <= 1e6
      ? []
      : bad('hold', 'Сколько держаться — неотрицательное время.');
  return !Object.hasOwn(FNS, String(c.fn))
    ? bad('fn', `Есть: ${Object.keys(FNS).join(', ')}.`)
    : Number.isFinite(c.over) && c.over > 0 && c.over <= 1e6
      ? []
      : bad('over', 'За какое время — положительное число.');
}
export function checkGoal(g, w, path = 'goal') {
  const ds = [];
  if (!g || typeof g !== 'object') return [diag('goal.shape', path, 'Нужна цель.')];
  if (typeof g.label !== 'string' || !g.label.trim() || g.label.length > 200)
    ds.push(diag('goal.label', `${path}.label`, 'Цель — строка до 200 знаков.'));
  if (!['all', 'any'].includes(g.combine ?? 'all'))
    ds.push(diag('goal.combine', `${path}.combine`, 'Условия соединяются: all или any.'));
  for (const k of ['done', 'fail']) {
    const list = g[k] ?? [];
    if (!Array.isArray(list) || list.length > 8 || (k === 'done' && !list.length)) {
      ds.push(
        diag(
          'goal.' + k,
          `${path}.${k}`,
          k === 'done' ? 'Условий успеха — от одного до восьми.' : 'Условий провала — не больше восьми.'
        )
      );
      continue;
    }
    list.forEach((c, i) => ds.push(...checkCondition(c, w, `${path}.${k}[${i}]`)));
  }
  if (
    g.deadline !== undefined &&
    g.deadline !== null &&
    !(Number.isFinite(g.deadline) && g.deadline > 0 && g.deadline <= 1e6)
  )
    ds.push(diag('goal.deadline', `${path}.deadline`, 'Срок — положительное время.'));
  if (
    !Array.isArray(g.hints ?? []) ||
    (g.hints ?? []).length > 3 ||
    !(g.hints ?? []).every(x => typeof x === 'string' && x.length <= 400)
  )
    ds.push(diag('goal.hints', `${path}.hints`, 'Подсказок не больше трёх, каждая до 400 знаков.'));
  return ds;
}

const fresh = list =>
  list.map(c =>
    c.type === 'event'
      ? { n: 0 }
      : c.type === 'interval'
        ? { since: null }
        : c.type === 'aggregate'
          ? { from: null, parts: [], value: null }
          : { value: 0 }
  );
/** Обновить состояние условия. Возвращает [состояние, выполнено ли]. */
function look(c, s, w, events, m, t) {
  if (c.type === 'event') {
    const n =
      s.n +
      events.filter(e => e.kind === c.kind && e.origin !== 'author' && (!c.who || e.participants.includes(c.who)))
        .length;
    return [n === s.n ? s : { n }, n >= (c.count ?? 1)];
  }
  if (c.type === 'role') {
    const value =
      c.what === 'commands' ? (w.party.acts ?? 0) : c.what === 'spent' ? (w.party.spent ?? 0) : detect(w.society).sigma;
    return [{ value }, ok(c.op, value, c.value)];
  }
  if (!m) return [s, s.met ?? false];
  const v = valueOf(m, c.metric, c.body);
  if (c.type === 'interval') {
    const good = ok(c.op, v, c.value),
      since = good ? (s.since ?? t) : null,
      met = good && t - since >= c.hold - 1e-9;
    return [{ since, met }, met];
  }
  // окно скользит: оно хранится частями по 1/64 длины, старые части выбывают
  if (v === null) return [s, false];
  const cut = c.over / PARTS,
    from = s.from ?? t,
    k = Math.floor((t - from) / cut + 1e-9),
    last = s.parts[s.parts.length - 1],
    one =
      last?.k === k
        ? { k, n: last.n + 1, sum: last.sum + v, max: Math.max(last.max, v), min: Math.min(last.min, v) }
        : { k, n: 1, sum: v, max: v, min: v };
  const parts = [...(last?.k === k ? s.parts.slice(0, -1) : s.parts), one].filter(q => q.k >= k - PARTS),
    base = { from, parts };
  if (t - from < c.over - 1e-9) return [{ ...base, value: null }, false];
  const max = Math.max(...parts.map(q => q.max)),
    min = Math.min(...parts.map(q => q.min)),
    value =
      c.fn === 'mean'
        ? parts.reduce((a, q) => a + q.sum, 0) / parts.reduce((a, q) => a + q.n, 0)
        : c.fn === 'max'
          ? max
          : c.fn === 'min'
            ? min
            : max - min,
    met = ok(c.op, value, c.value);
  return [{ ...base, value, met }, met];
}
const num = x =>
  String(Number(Number(x).toPrecision(4)))
    .replace('.', ',')
    .replace('-', '−');
export function conditionText(c) {
  if (c.type === 'event')
    return `событие ${c.kind}${(c.count ?? 1) > 1 ? ` × ${c.count}` : ''}${c.who ? ` с участием ${c.who}` : ''}`;
  if (c.type === 'role') return `${DEEDS_OF[c.what]} ${OPS[c.op]} ${num(c.value)}`;
  const name = METRICS[c.metric]?.label ?? c.metric;
  return c.type === 'interval'
    ? `«${name}» ${OPS[c.op]} ${num(c.value)}${c.hold ? ` в течение ${num(c.hold)}` : ''}`
    : `${FNS[c.fn]} «${name}» за ${num(c.over)} ${OPS[c.op]} ${num(c.value)}`;
}
/** Условия «держать не больше» проверяются в конце: срок вышел, а граница не нарушена. */
const passive = c => c.type === 'role' && c.op === '<=';

export const custom = {
  label: 'Задание сценария',
  goal: 'Условия заданы автором сценария.',
  hints: [],
  describe: t => ({
    label: t.args.label,
    goal: `${t.args.done.map(conditionText).join(t.args.combine === 'any' ? '; или ' : '; ')}.${t.args.fail?.length ? ` Провал: ${t.args.fail.map(conditionText).join('; ')}.` : ''}`,
    hints: t.args.hints ?? [],
  }),
  check: (w, args) => checkGoal(args, w, 'payload.args'),
  begin: (w, args) => ({ done: fresh(args.done), fail: fresh(args.fail ?? []), met: args.done.map(() => false) }),
  follows: true,
  steady: true, // правки разрешает или запрещает сам сценарий: попытка из-за них не начинается заново
  involves: () => false,
  advance(w, t, events) {
    const { args } = t,
      now = timeOf(w),
      heavy = [...args.done, ...(args.fail ?? [])].some(c => c.metric) && w.tick % 4 === 0 ? measure(w) : null;
    const run = (list, state) => list.map((c, i) => look(c, state[i], w, events, heavy, now)),
      done = run(args.done, t.progress.done),
      fail = run(args.fail ?? [], t.progress.fail),
      met = done.map(x => x[1]),
      progress = { done: done.map(x => x[0]), fail: fail.map(x => x[0]), met };
    const broken = fail.findIndex(x => x[1]);
    if (broken >= 0)
      return { progress, status: 'failed', reason: `Выполнено условие провала: ${conditionText(args.fail[broken])}.` };
    const live = args.done.map((c, i) => [c, met[i]]),
      goal = live.filter(([c]) => !passive(c)),
      won =
        args.combine === 'any'
          ? live.some(([c, x]) => x && !passive(c))
          : goal.every(([, x]) => x) && live.every(([, x]) => x);
    // одни лишь ограничения выполняются к сроку, а не в первый же такт
    if (won && (goal.length || now - timeOf(w, t.startTick) >= (args.deadline ?? Infinity) - 1e-9))
      return { progress, status: 'done', reason: 'Все условия выполнены.' };
    return { progress };
  },
  fraction: t => t.progress.met.filter(Boolean).length / Math.max(1, t.progress.met.length),
  valid: p =>
    ['done', 'fail', 'met'].every(k => Array.isArray(p[k])) &&
    p.met.every(x => typeof x === 'boolean') &&
    p.done.length === p.met.length &&
    [...p.done, ...p.fail].every(x => x && typeof x === 'object'),
  status: t => t.args.done.map((c, i) => `${t.progress.met[i] ? '✓' : '·'} ${conditionText(c)}`).join('\n'),
};

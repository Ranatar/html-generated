// Серия опытов (§12.3): один исходный мир, сетка значений до трёх параметров, набор зёрен и общий горизонт. Порядок строк
// задан планом: он не зависит ни от скорости счёта, ни от числа потоков. Сбой одного опыта остальных не отменяет.
import { fromNested } from '../core/ids.js';
import { reseed } from './reseed.js';
import { apply } from '../core/commands.js';
import { step } from '../core/step.js';
import { physicalHash, timeOf } from '../core/world.js';
import { checkParam, diag, isActive, PARAMS } from '../laws/params.js';
import { METRICS, measure, valueOf } from './recorder.js';
import { summarize } from './stats.js';

export { summarize, wilson } from './stats.js';
export const SERIES_LIMITS = { runs: 240, values: 12, axes: 3, seeds: 100, ticks: 1e6, threads: 16 };
/** Исходы, по которым удобно судить о серии: вид события → подпись. */
export const OUTCOMES = {
  'life.origin': 'возникла жизнь',
  'life.extinct': 'жизнь вымерла',
  'life.line': 'появилась новая линия',
  'group.arose': 'возникло общество',
  'group.vanished': 'погибла группа',
  'society.ended': 'цивилизация исчезла',
  'claim.confirmed': 'подтверждена гипотеза',
  'claim.refuted': 'опровергнута гипотеза',
  'mind.parted': 'субъект распался',
  'mind.merged': 'субъекты слились',
  'body.merged': 'столкновение',
  'star.born': 'родилась звезда',
  'star.supernova': 'сверхновая',
  'galaxy.merged': 'галактики слились',
  'structure.halo': 'возникло гало',
  'structure.star': 'родились звёзды в гало',
  'climate.left': 'климат вышел из диапазона',
  'task.done': 'задание выполнено',
  'brane.touched': 'слои коснулись',
  'quantum.jump': 'сменилась геометрия',
  'gate.left': 'груз вышел из червоточины',
  'common.settled': 'появилась общая вещь',
  'common.conflict': 'записи противоречат',
  'packet.delivered': 'сообщение доставлено',
  'packet.dropped': 'сообщение потеряно',
  'group.noticed': 'распознан коллектив',
  'holo.blurred': 'состояния стали неразличимы',
  'agent.arrived': 'агент у цели',
  'agent.stuck': 'агент застрял',
  'chain.renewed': 'все части заменены',
  'nest.slowed': 'вложенный мир замедлился',
  'nest.exhausted': 'вложенный мир исчерпал квоту',
  'nest.ended': 'вложенный мир прекращён',
  'nest.answered': 'жители вложенного мира ответили',
  'nest.restored': 'вложенный мир продолжен из копии',
  'form.lost': 'погибла форма на другом носителе',
  'form.copied': 'форма на другом носителе скопировалась',
};
/** Когда заканчивать опыт и всю серию. Правила читают строки по порядку плана, поэтому итог один при любом числе потоков. */
export const STOP_RULES = { event: 'опыт кончается на событии', horizon: 'опыт идёт до срока' };

/** Оси плана: прежняя запись name + values — это одна ось. */
const axesOf = q =>
  q.axes !== undefined ? q.axes : q.name === undefined || q.name === null ? [] : [{ name: q.name, values: q.values }];

/**
 * План: {world — исходный мир, axes: [{name, values}] или name и values, seeds: число или список, horizon — сколько времени мира считать,
 *        event — исход, noise: 'common' — одни и те же зёрна для всех значений, 'separate' — у каждого сочетания свои, metric?, body?,
 *        until: 'event' | 'horizon', maxErrors: после скольких сбоев остановить серию, seconds: предел времени устройства, memory: МиБ}
 */
export function checkPlan(q) {
  const ds = [],
    bad = (k, m, fix) => ds.push(diag('series.' + k, k, m, fix)),
    w = q?.world;
  if (!w || w.format !== 'architect.world') {
    bad('world', 'Нет исходного мира.');
    return ds;
  }
  const axes = axesOf(q),
    seeds = typeof q.seeds === 'number' ? q.seeds : q.seeds?.length,
    single = q.axes === undefined,
    at = (i, k) => (single ? k : `axes[${i}].${k}`);
  if (!Array.isArray(axes) || axes.length > SERIES_LIMITS.axes) {
    bad('axes', `Менять можно не больше ${SERIES_LIMITS.axes} параметров сразу.`);
    return ds;
  }
  axes.forEach((a, i) => {
    const before = ds.length;
    if (!Array.isArray(a?.values) || !a.values.length || a.values.length > SERIES_LIMITS.values) {
      ds.push(diag('series.values', at(i, 'values'), `Значений параметра — от 1 до ${SERIES_LIMITS.values}.`));
      return;
    }
    if (PARAMS[a.name]?.fixed) {
      ds.push(diag('series.name', at(i, 'name'), `«${PARAMS[a.name].label}» не меняется в идущем мире.`));
      return;
    }
    a.values.forEach((v, k) => {
      const d = checkParam(w.profile, a.name, v);
      if (d) ds.push({ ...d, path: at(i, `values[${k}]`) });
    });
    if (ds.length === before && new Set(a.values).size !== a.values.length)
      ds.push(diag('series.values', at(i, 'values'), 'Значения повторяются.'));
  });
  // параметр должен действовать хотя бы при одном сочетании плана
  if (!ds.length)
    axes.forEach((a, i) => {
      const combos = axes
        .filter(x => x !== a)
        .reduce((list, x) => list.flatMap(c => x.values.map(v => ({ ...c, [x.name]: v }))), [{ ...w.params }]);
      if (!combos.some(c => isActive(PARAMS[a.name], { ...c, [a.name]: a.values[0] })))
        ds.push(
          diag(
            'series.idle',
            at(i, 'name'),
            `«${PARAMS[a.name].label}» в этом мире не действует: все строки вышли бы одинаковыми.`,
            'Включите закон, который его читает.'
          )
        );
    });
  if (new Set(axes.map(a => a?.name)).size !== axes.length) bad('axes', 'Один параметр указан дважды.');
  const cells = axes.reduce((n, a) => n * (a?.values?.length ?? 1), 1);
  if (
    !Number.isInteger(seeds) ||
    seeds < 1 ||
    seeds > SERIES_LIMITS.seeds ||
    (Array.isArray(q.seeds) && (!q.seeds.every(s => typeof s === 'string' && s) || new Set(q.seeds).size !== seeds))
  )
    bad('seeds', `Зёрен — от 1 до ${SERIES_LIMITS.seeds}, без повторов.`);
  else if (cells * seeds > SERIES_LIMITS.runs)
    bad('runs', `Опытов больше ${SERIES_LIMITS.runs}: ${cells} × ${seeds}.`, 'Уменьшите число зёрен или значений.');
  const ticks = w.step && (q.horizon * w.step.den) / w.step.num;
  if (!(Number.isFinite(q.horizon) && q.horizon > 0 && ticks >= 1 && ticks <= SERIES_LIMITS.ticks))
    bad('horizon', `Горизонт — от одного такта до ${SERIES_LIMITS.ticks} тактов.`);
  if (!Object.hasOwn(OUTCOMES, String(q.event))) bad('event', 'Неизвестный исход.');
  if (q.noise !== undefined && !['common', 'separate'].includes(q.noise))
    bad('noise', 'Политика шума: common или separate.');
  if (q.metric && !Object.hasOwn(METRICS, q.metric)) bad('metric', 'Неизвестная величина.');
  if (q.metric && METRICS[q.metric]?.own && !w.entities.some(b => b.id === q.body))
    bad('body', 'Величине нужно тело из этого мира.');
  if (q.until !== undefined && !Object.hasOwn(STOP_RULES, String(q.until)))
    bad('until', 'Правило конца опыта: event или horizon.');
  for (const [k, lo, hi, m] of [
    ['maxErrors', 1, SERIES_LIMITS.runs, 'Предел сбоев — целое число от 1.'],
    ['seconds', 1, 86400, 'Предел времени — от секунды до суток.'],
    ['memory', 1, 4096, 'Предел памяти — от 1 до 4096 МиБ.'],
  ])
    if (q[k] !== undefined && q[k] !== null && !(Number.isInteger(q[k]) && q[k] >= lo && q[k] <= hi)) bad(k, m);
  if (q.memory && !ds.length && estimate(q).memory > q.memory)
    bad(
      'memory',
      `По оценке нужно ${estimate(q).memory} МиБ — больше предела.`,
      'Уменьшите число потоков или поднимите предел.'
    );
  return ds;
}
/** Оценка до запуска: число опытов, тактов, место для строк и память потоков. threads — сколько потоков будет считать. */
export function estimate(q) {
  const axes = axesOf(q),
    runs = axes.reduce((n, a) => n * a.values.length, 1) * (typeof q.seeds === 'number' ? q.seeds : q.seeds.length),
    ticks = Math.round((q.horizon * q.world.step.den) / q.world.step.num),
    size = JSON.stringify(q.world).length;
  return {
    runs,
    ticks: runs * ticks,
    storage: Math.ceil((runs * 420 + size) / 1024),
    memory: Math.max(
      1,
      Math.ceil((size * 24 * Math.max(1, q.threads ?? 1)) / 1048576) + 8 * Math.max(1, q.threads ?? 1)
    ),
  };
}

/** Все опыты плана по порядку: [{index, cell, values, seed}]. Последняя ось меняется быстрее, зёрна — быстрее всех. */
export function jobsOf(q) {
  const axes = axesOf(q),
    count = typeof q.seeds === 'number' ? q.seeds : q.seeds.length,
    label = i => (Array.isArray(q.seeds) ? q.seeds[i] : `${q.world.seed}/${i + 1}`);
  const cells = axes.reduce((list, a) => list.flatMap(c => a.values.map(v => [...c, v])), [[]]);
  return cells
    .flatMap((values, cell) =>
      Array.from({ length: count }, (_, i) => ({
        cell,
        values,
        pair: i,
        seed: q.noise === 'separate' && axes.length ? `${label(i)}/${cell + 1}` : label(i),
      }))
    )
    .map((j, index) => ({ index, ...j }));
}

/** Один опыт серии. work(stop) считает порцию; row появляется, когда опыт закончен. */
export function startRun(q, job) {
  const axes = axesOf(q),
    ticks = Math.round((q.horizon * q.world.step.den) / q.world.step.num),
    { event, metric = null, body = null } = q,
    until = q.until ?? 'event';
  let w = reseed(q.world, job.seed),
    left = ticks,
    hit = null,
    row = null,
    spent = 0;
  const finish = (outcome, x, more = {}) => {
    row = {
      run: job.index + 1,
      value: axes.length ? job.values[0] : null,
      ...(axes.length > 1 ? { values: job.values } : {}),
      seed: job.seed,
      outcome,
      t: null,
      ...more,
      end: x ? timeOf(x) : null,
      metric: x && metric ? valueOf(measure(x), metric, body) : null,
      hash: x ? physicalHash(x) : null,
    };
  };
  try {
    const edits = axes.flatMap((a, i) =>
      w.params[a.name] === job.values[i] ? [] : [{ kind: 'param.set', payload: { name: a.name, value: job.values[i] } }]
    );
    if (edits.length) {
      const r = apply({ ...w, party: { role: 'sandbox', scenario: null } }, [
        {
          id: 'series',
          tick: w.tick,
          seq: w.applied.length + w.pending.length + 1,
          ...(edits.length > 1 ? { kind: 'batch', payload: { commands: edits } } : edits[0]),
        },
      ]);
      if (!r.accepted.length) throw new Error(r.diagnostics[0]?.message ?? 'параметр не принят');
      w = { ...r.world, party: w.party };
    }
  } catch (err) {
    finish('error', null, { error: err.message });
  }
  return {
    get row() {
      return row;
    },
    get left() {
      return left;
    },
    get spent() {
      return spent;
    },
    work(stop = () => false) {
      try {
        while (!row) {
          if (left <= 0) {
            finish(hit ? 'event' : 'none', w, hit ?? {});
            break;
          }
          const r = step(w);
          spent++;
          w = r.world;
          left--;
          if (!r.ok) {
            finish('error', w, { error: r.diagnostics[0].message });
            break;
          }
          const e = hit ? null : r.events.find(x => x.kind === event && !fromNested(x));
          if (e) {
            hit = { t: Math.max(0, (e.at?.t ?? e.time) - timeOf(q.world)) };
            if (until === 'event') {
              finish('event', w, hit);
              break;
            }
          }
          if (stop()) return row;
        }
      } catch (err) {
        finish('error', null, { error: err.message });
      }
      return row;
    },
  };
}

/**
 * Серия со строками. Считать можно здесь (work) или раздавать опыты потокам: take → startRun в потоке → put.
 * @param given готовые строки — продолжение прерванной серии
 */
export function createSeries(plan, given = []) {
  const diagnostics = checkPlan(plan);
  if (diagnostics.length) return { series: null, diagnostics };
  const axes = axesOf(plan),
    jobs = jobsOf(plan),
    ticks = Math.round((plan.horizon * plan.world.step.den) / plan.world.step.num),
    rows = jobs.map(j => given[j.index] ?? null),
    busy = new Set();
  let now = null,
    spent = 0,
    closed = null;
  const skip = (job, why) => ({
    run: job.index + 1,
    value: axes.length ? job.values[0] : null,
    ...(axes.length > 1 ? { values: job.values } : {}),
    seed: job.seed,
    outcome: 'stopped',
    t: null,
    end: null,
    metric: null,
    hash: null,
    error: why,
  });
  /** Предел сбоев проверяется по строкам в порядке плана: до первого пробела. Лишние строки после остановки не показываются. */
  function rule() {
    if (closed || !plan.maxErrors) return;
    let n = 0;
    for (let i = 0; i < rows.length && rows[i]; i++)
      if (rows[i].outcome === 'error' && ++n >= plan.maxErrors) {
        closed = `Сбоев ${n}: серия остановлена по правилу.`;
        for (let k = i + 1; k < rows.length; k++) rows[k] = skip(jobs[k], closed);
        busy.clear();
        now = null;
        return;
      }
  }
  const api = {
    plan: {
      name: axes[0]?.name ?? null,
      values: axes.length ? axes[0].values : [null],
      axes,
      cells: jobs.filter(j => j.pair === 0).map(j => j.values),
      seeds: typeof plan.seeds === 'number' ? plan.seeds : plan.seeds.length,
      horizon: plan.horizon,
      event: plan.event,
      noise: plan.noise ?? 'common',
      metric: plan.metric ?? null,
      body: plan.body ?? null,
      until: plan.until ?? 'event',
      maxErrors: plan.maxErrors ?? null,
      seconds: plan.seconds ?? null,
      memory: plan.memory ?? null,
      total: jobs.length,
      ticks,
    },
    source: plan,
    rows,
    jobs,
    diagnostics: [],
    get done() {
      return rows.reduce((n, r) => n + (r ? 1 : 0), 0);
    },
    get finished() {
      return rows.every(Boolean);
    },
    get closed() {
      return closed;
    },
    get spent() {
      return spent;
    } /** Сколько тактов осталось, если ни один опыт не закончится раньше срока. */,
    get left() {
      return (rows.length - api.done) * ticks - (now ? ticks - now.run.left : 0);
    },
    /** Следующий свободный опыт либо null. */
    take() {
      const i = rows.findIndex((r, k) => !r && !busy.has(k) && k !== now?.index);
      if (i < 0) return null;
      busy.add(i);
      return jobs[i];
    },
    /** Вернуть взятые, но не посчитанные опыты: потоки остановлены. */
    release(list = [...busy]) {
      for (const i of list) busy.delete(i);
    },
    /** Принять строку. Повторная или чужая не принимается: строк ровно столько, сколько опытов. */
    put(index, row, ran = 0) {
      const job = jobs[index];
      busy.delete(index);
      if (!job || rows[index] || row?.run !== index + 1 || row.seed !== job.seed) return false;
      rows[index] = row;
      spent += ran;
      rule();
      return true;
    },
    /** Остановить серию: недосчитанные опыты помечаются отдельно и в доли не входят. */
    close(why) {
      if (api.finished) return;
      closed = why;
      rows.forEach((r, i) => {
        if (!r) rows[i] = skip(jobs[i], why);
      });
      busy.clear();
      now = null;
    },
    /** Считать здесь же, пока не скажут хватит: stop() спрашивается после каждого такта. */
    work(stop = () => false) {
      for (;;) {
        if (!now) {
          const job = api.take();
          if (!job) return api;
          busy.delete(job.index);
          now = { index: job.index, run: startRun(plan, job) };
        }
        const { run, index } = now,
          was = run.spent;
        let halted = false;
        run.work(() => (halted = stop()));
        spent += run.spent - was;
        if (run.row) {
          now = null;
          api.put(index, run.row);
        }
        if (halted || stop()) return api;
      }
    },
    summary: () => summarize(api.plan, rows),
  };
  return { series: api, diagnostics };
}

export const SERIES_COLUMNS = [
  'run',
  'parameter',
  'value',
  'settings',
  'seed',
  'outcome',
  'event_kind',
  'event_time',
  'end_time',
  'metric',
  'metric_value',
  'hash',
  'error',
];
export const seriesRows = (plan, rows) =>
  rows
    .filter(Boolean)
    .map(r => [
      r.run,
      plan.name ?? '',
      r.value ?? '',
      (plan.axes ?? []).map((a, i) => `${a.name}=${(r.values ?? [r.value])[i]}`).join(';'),
      r.seed,
      r.outcome,
      plan.event,
      r.t,
      r.end,
      plan.metric ?? '',
      r.metric,
      r.hash ?? '',
      r.error ?? '',
    ]);
export const paramLabel = name => (name === null ? 'без изменений' : PARAMS[name].label);
/** Подпись сочетания значений. */
export const cellLabel = (plan, values, show = String) =>
  (plan.axes ?? []).length
    ? plan.axes
        .map((a, i) => `${PARAMS[a.name].label}: ${PARAMS[a.name].values?.[values[i]] ?? show(values[i])}`)
        .join(', ')
    : 'без изменений';

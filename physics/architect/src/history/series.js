// Серия опытов (§12.3): один исходный мир, значения одного параметра, набор зёрен и общий горизонт.
// Порядок строк задан планом и не зависит от скорости счёта; сбой одного опыта остальных не отменяет.
import { apply } from '../core/commands.js';
import { step } from '../core/step.js';
import { physicalHash, timeOf } from '../core/world.js';
import { checkParam, diag, PARAMS } from '../laws/params.js';
import { METRICS, measure, valueOf } from './recorder.js';

export const SERIES_LIMITS = { runs: 240, values: 12, seeds: 100, ticks: 1e6 };
/** Исходы, по которым удобно судить о серии: вид события → подпись. */
export const OUTCOMES = {
  'life.origin': 'возникла жизнь', 'life.extinct': 'жизнь вымерла', 'life.line': 'появилась новая линия', 'group.arose': 'возникло общество', 'group.vanished': 'погибла группа', 'society.ended': 'цивилизация исчезла', 'claim.confirmed': 'подтверждена гипотеза', 'claim.refuted': 'опровергнута гипотеза',
  'mind.parted': 'субъект распался', 'mind.merged': 'субъекты слились', 'body.merged': 'столкновение', 'star.born': 'родилась звезда', 'star.supernova': 'сверхновая', 'galaxy.merged': 'галактики слились', 'structure.halo': 'возникло гало', 'climate.left': 'климат вышел из диапазона', 'task.done': 'задание выполнено',
};

const reseed = (w, seed) => ({ ...w, seed, ...(w.cosmos ? { cosmos: { ...w.cosmos, domains: w.cosmos.domains.map((d) => ({ ...d, world: reseed(d.world, `${seed}:${d.id}`) })) } } : {}) });
/** 95-процентный интервал Уилсона для доли k из n: честен и при нуле, и при малых n. */
export function wilson(k, n, z = 1.959964) { if (!n) return [0, 1]; const p = k / n, q = z * z / n, c = (p + q / 2) / (1 + q), d = z * Math.sqrt(p * (1 - p) / n + q / (4 * n)) / (1 + q); return [Math.max(0, c - d), Math.min(1, c + d)]; }

/**
 * План: {world — исходный мир, name?: параметр, values: [], seeds: число или список, horizon — сколько времени мира считать,
 *        event — исход, noise: 'common' — одни и те же зёрна для всех значений, 'separate' — у каждого значения свои, metric?, body?}
 */
export function checkPlan(q) {
  const ds = [], bad = (k, m, fix) => ds.push(diag('series.' + k, k, m, fix)), w = q?.world;
  if (!w || w.format !== 'architect.world') { bad('world', 'Нет исходного мира.'); return ds; }
  const values = q.name === undefined || q.name === null ? [null] : q.values, seeds = typeof q.seeds === 'number' ? q.seeds : q.seeds?.length;
  if (!Array.isArray(values) || !values.length || values.length > SERIES_LIMITS.values) bad('values', `Значений параметра — от 1 до ${SERIES_LIMITS.values}.`);
  else if (values[0] !== null) { values.forEach((v, i) => { const d = checkParam(w.profile, q.name, v); if (d) ds.push({ ...d, path: `values[${i}]` }); }); if (new Set(values).size !== values.length) bad('values', 'Значения повторяются.'); }
  if (!Number.isInteger(seeds) || seeds < 1 || seeds > SERIES_LIMITS.seeds || (Array.isArray(q.seeds) && (!q.seeds.every((s) => typeof s === 'string' && s) || new Set(q.seeds).size !== seeds))) bad('seeds', `Зёрен — от 1 до ${SERIES_LIMITS.seeds}, без повторов.`);
  else if (Array.isArray(values) && values.length * seeds > SERIES_LIMITS.runs) bad('runs', `Опытов больше ${SERIES_LIMITS.runs}.`, 'Уменьшите число зёрен или значений.');
  const ticks = w.step && q.horizon * w.step.den / w.step.num; if (!(Number.isFinite(q.horizon) && q.horizon > 0 && ticks >= 1 && ticks <= SERIES_LIMITS.ticks)) bad('horizon', `Горизонт — от одного такта до ${SERIES_LIMITS.ticks} тактов.`);
  if (!Object.hasOwn(OUTCOMES, String(q.event))) bad('event', 'Неизвестный исход.'); if (q.noise !== undefined && !['common', 'separate'].includes(q.noise)) bad('noise', 'Политика шума: common или separate.'); if (q.metric && !Object.hasOwn(METRICS, q.metric)) bad('metric', 'Неизвестная величина.');
  if (q.metric && METRICS[q.metric]?.own && !w.entities.some((b) => b.id === q.body)) bad('body', 'Величине нужно тело из этого мира.');
  return ds;
}

export function createSeries(plan) {
  const diagnostics = checkPlan(plan); if (diagnostics.length) return { series: null, diagnostics };
  const { world, name = null, horizon, event, noise = 'common', metric = null, body = null } = plan, values = name === null ? [null] : plan.values, count = typeof plan.seeds === 'number' ? plan.seeds : plan.seeds.length;
  const label = (i) => (Array.isArray(plan.seeds) ? plan.seeds[i] : `${world.seed}/${i + 1}`), ticks = Math.round(horizon * world.step.den / world.step.num), jobs = values.flatMap((value, v) => Array.from({ length: count }, (_, i) => ({ value, seed: noise === 'separate' && name !== null ? `${label(i)}/${v + 1}` : label(i) })));
  const rows = jobs.map(() => null); let at = 0, now = null, spent = 0;
  function begin(job) {
    let w = reseed(world, job.seed);
    if (name !== null && w.params[name] !== job.value) { const r = apply(w, [{ id: 'series', tick: w.tick, seq: w.applied.length + w.pending.length + 1, kind: 'param.set', payload: { name, value: job.value } }]); if (!r.accepted.length) throw new Error(r.diagnostics[0]?.message ?? 'параметр не принят'); w = r.world; }
    return { w, left: ticks };
  }
  const finish = (job, outcome, w, more = {}) => { rows[at] = { run: at + 1, value: job.value, seed: job.seed, outcome, t: null, ...more, end: w ? timeOf(w) : null, metric: w && metric ? valueOf(measure(w), metric, body) : null, hash: w ? physicalHash(w) : null }; at++; now = null; };
  const api = {
    plan: { name, values, seeds: count, horizon, event, noise, metric, body, total: jobs.length, ticks }, rows, diagnostics: [],
    get done() { return at; }, get finished() { return at >= jobs.length; }, get spent() { return spent; },
    /** Сколько тактов осталось, если ни один опыт не закончится раньше срока. */
    get left() { return (jobs.length - at) * ticks - (now ? ticks - now.left : 0); },
    /** Считать, пока не скажут хватит: stop() спрашивается после каждого такта. */
    work(stop = () => false) {
      while (at < jobs.length) {
        const job = jobs[at];
        try {
          now ??= begin(job);
          while (now.left > 0) { const r = step(now.w); spent++; now.w = r.world; now.left--; if (!r.ok) { finish(job, 'error', r.world, { error: r.diagnostics[0].message }); break; } const e = r.events.find((x) => x.kind === event); if (e) { finish(job, 'event', r.world, { t: e.time - timeOf(world) }); break; } if (stop()) return api; }
          if (now && now.left <= 0) finish(job, 'none', now.w);
        } catch (err) { finish(job, 'error', null, { error: err.message }); }
        if (stop()) return api;
      }
      return api;
    },
    summary: () => summarize(api.plan, rows),
  };
  return { series: api, diagnostics };
}

/** Итог по каждому значению. Сорвавшиеся опыты в долю не входят и показаны отдельно. */
export function summarize(plan, rows) {
  return plan.values.map((value) => {
    const own = rows.filter((r) => r && r.value === value), good = own.filter((r) => r.outcome !== 'error'), hits = good.filter((r) => r.outcome === 'event'), times = hits.map((r) => r.t).sort((a, b) => a - b), ends = good.map((r) => r.metric).filter((x) => x !== null), n = good.length;
    // половина опытов может не дождаться исхода: тогда медиана — «позже срока», а не среднее из удачных
    const middle = times.length * 2 > n ? (n % 2 ? times[(n - 1) / 2] : times[n / 2] === undefined ? null : (times[n / 2 - 1] + times[n / 2]) / 2) : null;
    return { value, runs: own.length, n, hits: hits.length, errors: own.length - n, share: n ? hits.length / n : null, interval: wilson(hits.length, n), median: middle, late: n > 0 && middle === null, mean: ends.length ? ends.reduce((a, b) => a + b, 0) / ends.length : null, text: !n ? 'нет данных' : hits.length ? null : `не наблюдалось до ${plan.horizon}` };
  });
}
export const SERIES_COLUMNS = ['run', 'parameter', 'value', 'seed', 'outcome', 'event_kind', 'event_time', 'end_time', 'metric', 'metric_value', 'hash', 'error'];
export const seriesRows = (plan, rows) => rows.filter(Boolean).map((r) => [r.run, plan.name ?? '', r.value ?? '', r.seed, r.outcome, plan.event, r.t, r.end, plan.metric ?? '', r.metric, r.hash ?? '', r.error ?? '']);
export const paramLabel = (name) => (name === null ? 'без изменений' : PARAMS[name].label);

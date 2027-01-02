// Файл серии (§12.3, 14.1): план вместе с исходным миром и готовые строки. Незаконченную серию можно продолжить.
import { hashOf } from '../core/canon.js';
import { diag, ENGINE_VERSION } from '../laws/params.js';
import { createSeries } from '../history/series.js';
import { checkWorld } from './files.js';

export const SERIES_FORMAT = 'architect.series',
  SERIES_SCHEMA = '1.0';
const ROW = ['run', 'value', 'values', 'seed', 'outcome', 't', 'end', 'metric', 'hash', 'error'];
const clean = x => JSON.parse(JSON.stringify(x));
export const seriesFile = (series, now = new Date().toISOString()) => {
  const body = clean({
    format: SERIES_FORMAT,
    schemaVersion: SERIES_SCHEMA,
    engineVersion: ENGINE_VERSION,
    plan: series.source,
    rows: series.rows,
  });
  return { ...body, contentHash: hashOf(body), createdAt: now };
};
export function readSeries(d) {
  const no = (code, m) => ({ series: null, diagnostics: [diag(code, '', m)] });
  if (d?.format !== SERIES_FORMAT) return no('file.format', 'Это не файл серии.');
  if (d.schemaVersion !== SERIES_SCHEMA)
    return no('file.version', `Версия файла ${d.schemaVersion}; эта сборка читает ${SERIES_SCHEMA}.`);
  const { contentHash, createdAt, ...body } = d;
  let same = false;
  try {
    same = hashOf(body) === contentHash;
  } catch {
    /* недопустимые числа */
  }
  if (!same) return no('file.hash', 'Контрольная сумма не сходится: файл изменён или повреждён.');
  if (d.engineVersion !== ENGINE_VERSION)
    return no(
      'series.engine',
      `Серия считалась сборкой ${d.engineVersion}: строки двух сборок в одной таблице смешивать нельзя.`
    );
  if (
    !d.plan ||
    typeof d.plan !== 'object' ||
    Array.isArray(d.plan) ||
    !d.plan.world ||
    typeof d.plan.world !== 'object'
  )
    return no('series.plan', 'В файле нет плана серии.');
  if (!Array.isArray(d.rows)) return no('series.rows', 'В файле нет строк серии.');
  const ds = checkWorld(d.plan.world);
  if (ds.length) return { series: null, diagnostics: ds };
  const r = createSeries(d.plan, []);
  if (!r.series) return r;
  const { jobs, plan } = r.series,
    fin = Number.isFinite;
  const good = (q, j) =>
    q &&
    typeof q === 'object' &&
    Object.keys(q).every(k => ROW.includes(k)) &&
    q.run === j.index + 1 &&
    q.seed === j.seed &&
    q.value === (j.values[0] ?? null) &&
    (plan.axes.length > 1 ? JSON.stringify(q.values) === JSON.stringify(j.values) : q.values === undefined) &&
    ['event', 'none', 'error', 'stopped'].includes(q.outcome) &&
    (q.outcome === 'event' ? fin(q.t) && q.t >= 0 && q.t <= plan.horizon * (1 + 1e-9) : q.t === null) &&
    (q.end === null || fin(q.end)) &&
    (q.metric === null || (plan.metric !== null && fin(q.metric))) &&
    (q.hash === null || (typeof q.hash === 'string' && /^[0-9a-f]{64}$/.test(q.hash))) &&
    (['event', 'none'].includes(q.outcome)
      ? q.hash !== null && q.end !== null && q.error === undefined
      : typeof q.error === 'string');
  if (d.rows.length !== jobs.length || !d.rows.every((q, i) => q === null || good(q, jobs[i])))
    return no('series.rows', 'Строки серии не соответствуют плану.');
  const full = createSeries(d.plan, d.rows);
  return { series: full.series, diagnostics: full.diagnostics };
}

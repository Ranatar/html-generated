// Файл серии (§12.3, 14.1): план вместе с исходным миром и готовые строки. Незаконченную серию можно продолжить.
import { hashOf } from '../core/canon.js';
import { diag, ENGINE_VERSION } from '../laws/params.js';
import { createSeries } from '../history/series.js';
import { checkWorld } from './files.js';

export const SERIES_FORMAT = 'architect.series', SERIES_SCHEMA = '1.0';
const clean = (x) => JSON.parse(JSON.stringify(x));
export const seriesFile = (series, now = new Date().toISOString()) => { const body = clean({ format: SERIES_FORMAT, schemaVersion: SERIES_SCHEMA, engineVersion: ENGINE_VERSION, plan: series.source, rows: series.rows }); return { ...body, contentHash: hashOf(body), createdAt: now }; };
export function readSeries(d) {
  const no = (code, m) => ({ series: null, diagnostics: [diag(code, '', m)] }); if (d?.format !== SERIES_FORMAT) return no('file.format', 'Это не файл серии.'); if (d.schemaVersion !== SERIES_SCHEMA) return no('file.version', `Версия файла ${d.schemaVersion}; эта сборка читает ${SERIES_SCHEMA}.`);
  const { contentHash, createdAt, ...body } = d; let same = false; try { same = hashOf(body) === contentHash; } catch { /* недопустимые числа */ } if (!same) return no('file.hash', 'Контрольная сумма не сходится: файл изменён или повреждён.'); // eslint-disable-line no-unused-vars
  if (d.engineVersion !== ENGINE_VERSION) return no('series.engine', `Серия считалась сборкой ${d.engineVersion}: строки двух сборок в одной таблице смешивать нельзя.`);
  const ds = checkWorld(d.plan?.world); if (ds.length) return { series: null, diagnostics: ds }; const r = createSeries(d.plan, Array.isArray(d.rows) ? d.rows : []); if (!r.series) return r;
  const ok = d.rows.length === r.series.jobs.length && d.rows.every((q, i) => q === null || q.run === i + 1 && q.seed === r.series.jobs[i].seed && ['event', 'none', 'error', 'stopped'].includes(q.outcome) && (q.t === null || Number.isFinite(q.t))); return ok ? { series: r.series, diagnostics: [] } : no('series.rows', 'Строки серии не соответствуют плану.');
}

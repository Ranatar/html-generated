// Архив опыта *.experiment.zip (§14.1): манифест с суммами, опыт с ветвями и командами, журнал, наблюдения, таблицы, отчёт, графики.
import { sha256 } from '../core/sha256.js';
import { ENGINE_VERSION, diag } from '../laws/params.js';
import { unzip, zip, ZipError } from './zip.js';

export const ARCHIVE_SCHEMA = '1.0',
  ARCHIVE_FORMAT = 'architect.experiment.archive';
/** Что лежит в архиве и зачем. */
export const PARTS = {
  'experiment.json': 'опыт: начальные состояния, ветви, команды, хеши',
  'log.json': 'журнал событий показанной ветви',
  'metrics.csv': 'величины по ветвям',
  'observations.csv': 'показания приборов',
  'report.md': 'отчёт',
  'series.json': 'серия: план и исходные строки',
  'series.csv': 'серия таблицей',
  'thesis.json': 'досье тезисов',
  'theses.md': 'опыты над тезисами словами',
};
const bytesOf = data => (typeof data === 'string' ? new TextEncoder().encode(data) : data);
/** @param files [{name, data}] @returns Promise<Uint8Array> */
export async function packArchive(files, { title = 'Опыт', note = '', now = new Date(), squeeze = true } = {}) {
  const list = files.map(f => {
      const b = bytesOf(f.data);
      return {
        name: f.name,
        bytes: b.length,
        sha256: sha256(b),
        about: PARTS[f.name] ?? (f.name.endsWith('.gauge.csv') ? 'журнал прибора из файла' : 'график'),
      };
    }),
    manifest = {
      format: ARCHIVE_FORMAT,
      schemaVersion: ARCHIVE_SCHEMA,
      engineVersion: ENGINE_VERSION,
      title,
      note,
      createdAt: now.toISOString(),
      files: list,
    };
  return zip([{ name: 'manifest.json', data: JSON.stringify(manifest, null, 1) }, ...files], now, squeeze);
}
/** Прогноз размера до сжатия, байт. */
export const forecast = files => files.reduce((s, f) => s + bytesOf(f.data).length, 0);
/** @returns Promise<{ok, experiment: строка, series: строка|null, manifest, diagnostics}> */
export async function readArchive(bytes) {
  const no = (code, m, fix) => ({ ok: false, diagnostics: [diag(code, '', m, fix)] });
  let files;
  try {
    files = await unzip(bytes);
  } catch (err) {
    if (!(err instanceof ZipError)) throw err;
    return no(err.code, err.message);
  }
  const text = k => (files.has(k) ? new TextDecoder().decode(files.get(k)) : null);
  let m;
  try {
    m = JSON.parse(text('manifest.json'));
  } catch {
    m = null;
  }
  if (m?.format !== ARCHIVE_FORMAT || !Array.isArray(m.files))
    return no(
      'archive.manifest',
      'В архиве нет манифеста опыта.',
      'Нужен файл *.experiment.zip, сохранённый этой программой.'
    );
  if (m.schemaVersion !== ARCHIVE_SCHEMA)
    return no('file.version', `Версия архива ${m.schemaVersion}; эта сборка читает ${ARCHIVE_SCHEMA}.`);
  for (const f of m.files) {
    if (!files.has(f?.name)) return no('archive.missing', `В архиве нет файла «${f?.name}», названного в манифесте.`);
    if (sha256(files.get(f.name)) !== f.sha256)
      return no('archive.sum', `Файл «${f.name}» изменён: его сумма не совпадает с манифестом.`);
    if (files.get(f.name).length !== f.bytes)
      return no('archive.size', `Размер файла «${f.name}» не такой, как в манифесте.`);
  }
  const extra = [...files.keys()].find(k => k !== 'manifest.json' && !m.files.some(f => f.name === k));
  if (extra) return no('archive.extra', `В архиве есть файл «${extra}», которого нет в манифесте.`);
  if (!files.has('experiment.json')) return no('archive.missing', 'В архиве нет самого опыта.');
  return { ok: true, experiment: text('experiment.json'), series: text('series.json'), manifest: m, diagnostics: [] };
}

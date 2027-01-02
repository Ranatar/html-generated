// Сохранение и выгрузка: файл по команде, автосохранение в хранилище браузера, таблицы, отчёт, картинки.
// Об успехе сообщаем только после проверки записи.
import { app, ask, say, refresh, pull, units, unitFor, namesIn } from './app.js';
import { num, $ } from './dom.js';
import { createStorage, indexedBackend } from '../io/storage.js';
import { metricsCsv, observationsCsv, report } from '../io/tables.js';
import { packArchive } from '../io/archive.js';
import { survivalSpec } from './dialogs-series.js';
import { describe } from './journal.js';
import { paintChart, svgContext } from '../view/chart.js';
import { paintDiagram, DIAGRAMS } from '../view/diagrams.js';
import { ENGINE_VERSION } from '../laws/params.js';
import { chartSpec } from './dock.js';

let storage = null;
export function openStorage() {
  try { storage = createStorage(indexedBackend()); } catch (err) { app.storageError = err.message; }
}
export async function slots() {
  if (!storage) return [];
  try { return await storage.list(); } catch (err) { app.storageError = `Хранилище браузера недоступно: ${err?.message ?? err}`; return []; }
}
export const loadSlot = (s) => storage.load(s);

export function download(name, data, type = 'application/json') {
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
const slug = () => (app.title || 'opyt').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 40) || 'opyt';

/** Закрытая партия: полный файл выдал бы скрытое, поэтому до раскрытия сохраняется протокол. */
async function saveProtocol() { const r = await ask('party.export'); if (!r.ok) return; download(`${slug()}.protocol.json`, r.text); say('Сохранён протокол: что вы видели и делали. Скрытого в нём нет, поэтому продолжить мир из него нельзя; полный файл — после раскрытия.'); }
export async function saveExperiment() {
  if (app.frame.sealed) { await saveProtocol(); return; }
  const r = await ask('export', { what: 'experiment', title: app.title, note: app.prediction });
  if (!r.ok) return;
  download(`${slug()}.experiment.json`, r.text);
  await ask('saved'); app.guide.saved = true;
  say('Опыт сохранён в файл: ветви, команды и контрольные хеши.');
}

export const EXPORTS = {
  experiment: ['Опыт целиком', 'Все ветви, правки и хеши. Этот файл можно открыть и повторить.', saveExperiment],
  archive: ['Архив опыта, ZIP', 'Опыт, хроника, таблицы, отчёт, серия и графики одним файлом с контрольными суммами.', saveArchive],
  protocol: ['Протокол партии', 'Что вы видели и делали — без скрытого.', saveProtocol],
  universe: ['Снимок мира', 'Один мир в показанный момент, без истории.', async () => { const r = await ask('export', { what: 'universe' }); if (r.ok) { download(`${slug()}.universe.json`, r.text); say('Снимок мира сохранён в файл.'); } }],
  metrics: ['Таблица величин, CSV', 'Ряды всех ветвей: орбита, дрейф, температура, масса и прочее.', async () => { await pull(true); download(`${slug()}.metrics.csv`, metricsCsv(app.frame, app.raw), 'text/csv'); say('Таблица величин сохранена.'); }],
  observations: ['Показания приборов, CSV', 'Что и когда приняли приборы показанной ветви.', async () => { if (!app.frame.instruments.some((i) => i.log.length)) { say('Приборы пока ничего не приняли.'); return; } download(`${slug()}.observations.csv`, observationsCsv(app.frame), 'text/csv'); say('Показания сохранены.'); }],
  thesis: ['Досье тезисов', 'Тезисы, формализации, правила и опыты со ссылками на концепцию.', async () => { const r = await ask('thesis.file'); if (r.ok) { download(`${slug()}.thesis.json`, r.text); say('Досье сохранено.'); } }],
  report: ['Отчёт, Markdown', 'Условия, предсказание, ветви, события и границы вывода.', async () => { download(`${slug()}.report.md`, await reportText(), 'text/markdown'); say('Отчёт сохранён.'); }],
  scene: ['Картинка сцены, PNG', 'То, что сейчас видно на сцене.', async () => { app.paint?.(); const b = await new Promise((ok) => $('#view').toBlob(ok, 'image/png')); download(`${slug()}.scene.png`, b, 'image/png'); say('Картинка сохранена.'); }],
  chartPng: ['График, PNG', 'Открытый график или диаграмма.', async () => { const c = document.createElement('canvas'); c.width = 1800; c.height = 900; const g = c.getContext('2d'); g.scale(2, 2); g.fillStyle = '#111a2b'; g.fillRect(0, 0, 900, 450); paintOpen(g); const b = await new Promise((ok) => c.toBlob(ok, 'image/png')); download(`${slug()}.chart.png`, b, 'image/png'); say('График сохранён.'); }],
  chartSvg: ['График, SVG', 'То же векторно.', async () => { const s = svgContext(900, 450); paintOpen(s.g); download(`${slug()}.chart.svg`, s.text(), 'image/svg+xml'); say('График сохранён.'); }],
};
async function reportText() { await pull(true); const { hash } = await ask('hash'); return report({ title: app.title, prediction: app.prediction, frame: app.frame, series: app.raw, hash, engine: ENGINE_VERSION, units: units(), num, describe: (e) => describe(e, namesIn(e)) }); }
/** Всё об опыте одним архивом (§14.1). */
async function saveArchive() {
  const r = await ask('export', { what: 'experiment', title: app.title, note: app.prediction }); if (!r.ok) return; const s = svgContext(900, 450); paintOpen(s.g);
  const files = [{ name: 'experiment.json', data: r.text }, { name: 'log.json', data: JSON.stringify(app.frame.events) }, { name: 'report.md', data: await reportText() }, { name: 'metrics.csv', data: metricsCsv(app.frame, app.raw) }, { name: 'observations.csv', data: observationsCsv(app.frame) }, { name: 'chart.svg', data: s.text() }], b = app.frame.batch;
  if (b?.done) { const [file, table] = await Promise.all([ask('batch.file'), ask('batch.csv')]); files.push({ name: 'series.json', data: file.text }, { name: 'series.csv', data: table.text }); const c = svgContext(900, 450); paintChart(c.g, 900, 450, survivalSpec(b)); files.push({ name: 'series.svg', data: c.text() }); }
  if (app.frame.thesis) { const [file, words] = await Promise.all([ask('thesis.file'), ask('thesis.report')]); files.push({ name: 'thesis.json', data: file.text }, { name: 'theses.md', data: words.text }); }
  for (const g of app.frame.gauges) files.push({ name: `${g.id}.gauge.csv`, data: gaugeCsv(g) });
  download(`${slug()}.experiment.zip`, new Blob([await packArchive(files, { title: app.title, note: app.prediction })], { type: 'application/zip' })); await ask('saved'); app.guide.saved = true; say('Архив опыта сохранён.');
}
/** Журнал прибора из файла таблицей. */
export const gaugeCsv = (g) => '\uFEFF' + ['event,received,value,error', ...g.log.map((q) => [q.event, q.received, q.value ?? '', q.error].join(','))].join('\r\n') + '\r\n';
/** Кривые серии картинкой. */
export async function pictureOf(batch, kind) {
  if (kind === 'svg') { const s = svgContext(900, 450); paintChart(s.g, 900, 450, survivalSpec(batch)); download('seriya.svg', s.text(), 'image/svg+xml'); return; }
  const c = document.createElement('canvas'); c.width = 1800; c.height = 900; const g = c.getContext('2d'); g.scale(2, 2); g.fillStyle = '#111a2b'; g.fillRect(0, 0, 900, 450); paintChart(g, 900, 450, survivalSpec(batch)); download('seriya.png', await new Promise((ok) => c.toBlob(ok, 'image/png')), 'image/png');
}
function paintOpen(g) {
  if (app.dockTab === 'diagram' && DIAGRAMS[app.diagram]) paintDiagram(app.diagram, g, 900, 450, { frame: app.frame, selected: app.selected, observer: app.observer });
  else paintChart(g, 900, 450, { ...chartSpec(), hover: null, unit: unitFor(chartSpec().rawUnit) });
}

let busy = false;
export async function autosave(reason) {
  const f = app.frame;
  if (!storage || busy || !f || f.empty || !f.dirty) return;
  busy = true;
  const r = await ask(f.sealed ? 'keep' : 'export', { what: 'experiment', title: app.title, note: app.prediction });
  if (r.ok) {
    const s = await storage.save(r.text, { title: app.title, t: f.headTime, tick: f.headTick, unit: units().T, version: ENGINE_VERSION, branches: f.branches.length, at: new Date().toISOString(), reason });
    if (s.ok) { app.saved = new Date(); app.storageError = null; await app.client.ask('saved'); } else app.storageError = s.message;
  }
  busy = false; refresh(true);
}
export function bindAutosave() {
  setInterval(() => autosave('timer'), 60000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (app.frame?.running) ask('play', { on: false }); autosave('hidden'); } });
}

// Сохранение и выгрузка: файл по команде, автосохранение в хранилище браузера, таблицы, отчёт, картинки.
// Об успехе сообщаем только после проверки записи.
import { app, ask, say, refresh, pull, units, unitFor, nameOf } from './app.js';
import { num, $ } from './dom.js';
import { createStorage, indexedBackend } from '../io/storage.js';
import { metricsCsv, observationsCsv, report } from '../io/tables.js';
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

export async function saveExperiment() {
  const r = await ask('export', { what: 'experiment', title: app.title, note: app.prediction });
  if (!r.ok) return;
  download(`${slug()}.experiment.json`, r.text);
  await ask('saved'); app.guide.saved = true;
  say('Опыт сохранён в файл: ветви, команды и контрольные хеши.');
}

export const EXPORTS = {
  experiment: ['Опыт целиком', 'Все ветви, правки и хеши. Этот файл можно открыть и повторить.', saveExperiment],
  universe: ['Снимок мира', 'Один мир в показанный момент, без истории.', async () => { const r = await ask('export', { what: 'universe' }); if (r.ok) { download(`${slug()}.universe.json`, r.text); say('Снимок мира сохранён в файл.'); } }],
  metrics: ['Таблица величин, CSV', 'Ряды всех ветвей: орбита, дрейф, температура, масса и прочее.', async () => { await pull(true); download(`${slug()}.metrics.csv`, metricsCsv(app.frame, app.series), 'text/csv'); say('Таблица величин сохранена.'); }],
  observations: ['Показания приборов, CSV', 'Что и когда приняли приборы показанной ветви.', async () => { if (!app.frame.instruments.some((i) => i.log.length)) { say('Приборы пока ничего не приняли.'); return; } download(`${slug()}.observations.csv`, observationsCsv(app.frame), 'text/csv'); say('Показания сохранены.'); }],
  report: ['Отчёт, Markdown', 'Условия, предсказание, ветви, события и границы вывода.', async () => { await pull(true); const hashes = (await ask('hash')).hash; download(`${slug()}.report.md`, report({ title: app.title, prediction: app.prediction, frame: app.frame, series: app.series, hash: hashes, engine: ENGINE_VERSION, units: units(), num, describe: (e) => describe(e, nameOf) }), 'text/markdown'); say('Отчёт сохранён.'); }],
  scene: ['Картинка сцены, PNG', 'То, что сейчас видно на сцене.', async () => { app.paint?.(); const b = await new Promise((ok) => $('#view').toBlob(ok, 'image/png')); download(`${slug()}.scene.png`, b, 'image/png'); say('Картинка сохранена.'); }],
  chartPng: ['График, PNG', 'Открытый график или диаграмма.', async () => { const c = document.createElement('canvas'); c.width = 1800; c.height = 900; const g = c.getContext('2d'); g.scale(2, 2); g.fillStyle = '#111a2b'; g.fillRect(0, 0, 900, 450); paintOpen(g); const b = await new Promise((ok) => c.toBlob(ok, 'image/png')); download(`${slug()}.chart.png`, b, 'image/png'); say('График сохранён.'); }],
  chartSvg: ['График, SVG', 'То же векторно.', async () => { const s = svgContext(900, 450); paintOpen(s.g); download(`${slug()}.chart.svg`, s.text(), 'image/svg+xml'); say('График сохранён.'); }],
};
function paintOpen(g) {
  if (app.dockTab === 'diagram' && DIAGRAMS[app.diagram]) paintDiagram(app.diagram, g, 900, 450, { frame: app.frame, selected: app.selected, observer: app.observer });
  else paintChart(g, 900, 450, { ...chartSpec(), hover: null, unit: unitFor(chartSpec().rawUnit) });
}

let busy = false;
export async function autosave(reason) {
  const f = app.frame;
  if (!storage || busy || !f || f.empty || !f.dirty) return;
  busy = true;
  const r = await ask('export', { what: 'experiment', title: app.title, note: app.prediction });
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

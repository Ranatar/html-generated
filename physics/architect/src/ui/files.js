// Сохранение: файл по команде, автосохранение в хранилище браузера. Об успехе сообщаем только после проверки записи.
import { app, ask, say, refresh } from './app.js';
import { createStorage, indexedBackend } from '../io/storage.js';

let storage = null;
export function openStorage() {
  try { storage = createStorage(indexedBackend()); } catch (err) { app.storageError = err.message; }
}
export async function slots() {
  if (!storage) return [];
  try { return await storage.list(); } catch (err) { app.storageError = `Хранилище браузера недоступно: ${err?.message ?? err}`; return []; }
}
export const loadSlot = (s) => storage.load(s);

export function download(name, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
const slug = (s) => (s || 'opyt').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 40) || 'opyt';

export async function saveExperiment() {
  const r = await ask('export', { what: 'experiment', title: app.title, note: app.prediction });
  if (!r.ok) return;
  download(`${slug(app.title)}.experiment.json`, r.text);
  await ask('saved'); app.guide.saved = true;
  say('Опыт сохранён в файл: ветви, команды и контрольные хеши.');
}
export async function saveWorld() {
  const r = await ask('export', { what: 'universe' });
  if (r.ok) { download(`${slug(app.title)}.universe.json`, r.text); say('Снимок мира сохранён в файл.'); }
}

let busy = false;
export async function autosave(reason) {
  const f = app.frame;
  if (!storage || busy || !f || f.empty || !f.dirty) return;
  busy = true;
  const r = await ask('export', { what: 'experiment', title: app.title, note: app.prediction });
  if (r.ok) {
    const s = await storage.save(r.text, { title: app.title, t: f.headTime, branches: f.branches.length, at: new Date().toISOString(), reason });
    if (s.ok) { app.saved = new Date(); app.storageError = null; await app.client.ask('saved'); } else app.storageError = s.message;
  }
  busy = false; refresh(true);
}
export function bindAutosave() {
  setInterval(() => autosave('timer'), 60000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (app.frame?.running) ask('play', { on: false }); autosave('hidden'); } });
}

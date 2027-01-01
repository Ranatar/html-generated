// Состояние интерфейса и связь с исполнителем. Мир живёт там; здесь — только последний кадр и ряды для рисования.
import { createClient } from '../runtime/client.js';
import { createCamera } from '../view/camera.js';
import { BRANCH_COLORS } from './dom.js';

/* global __WORKER_SRC__ */
export const app = {
  frame: null, series: new Map(), selected: null, mode: 'worker', speed: 1, metric: 'e', dockTab: 'chart', panel: null,
  layers: { trails: true, forecast: true, vectors: true, grid: true, labels: true, ghosts: true }, trueScale: false, calm: false,
  draft: null, time: null, hoverTime: null, guide: {}, prediction: '', title: '', saved: null, storageError: null,
  listeners: new Set(), camera: createCamera(), client: null,
};
/** Перерисовать панели: не чаще восьми раз в секунду, если не просят сразу. */
let pending = 0;
export function refresh(now = false) {
  if (now) { clearTimeout(pending); pending = 0; app.listeners.forEach((f) => f()); return; }
  if (!pending) pending = setTimeout(() => { pending = 0; app.listeners.forEach((f) => f()); }, 120);
}
export const colorOf = (branchId) => BRANCH_COLORS[(branchId === 'main' ? 0 : Number(branchId.slice(1))) % BRANCH_COLORS.length];

let lastKey = '';
export function start() {
  app.client = createClient(__WORKER_SRC__, {
    onMode(mode, why) { app.mode = mode; app.modeWhy = why; refresh(); },
    onFrame(f) {
      const first = !app.frame || app.frame.gen !== f.gen;
      if (first) { app.series.clear(); app.hoverTime = null; }
      app.frame = f;
      const key = [f.gen, f.branch, f.running, f.past, f.revision, f.eventCount, f.branches?.length, f.notice?.level].join();
      refresh(key !== lastKey); lastKey = key;
    },
  });
  setInterval(pull, 200);
}

let pulling = false, pulledKey = '';
/** Догрузить ряды: только то, чего ещё нет. */
export async function pull(force = false) {
  const f = app.frame;
  if (!f || f.empty || pulling) return;
  const key = `${f.gen}|${f.revision}|${f.branches.map((b) => b.id + b.tick).join()}`;
  if (!force && key === pulledKey) return;
  pulling = true;
  const have = Object.fromEntries([...app.series].map(([id, s]) => [id, { stride: s.stride, tick: s.list[s.list.length - 1]?.tick ?? -1 }]));
  const r = await app.client.ask('series', { have });
  pulling = false;
  if (!r.ok || app.frame.gen !== r.gen) return;
  pulledKey = key;
  for (const id of [...app.series.keys()]) if (!r.series[id]) app.series.delete(id);
  for (const [id, s] of Object.entries(r.series)) {
    const old = app.series.get(id);
    if (s.full || !old) { app.series.set(id, { stride: s.stride, list: s.list, tail: s.tail }); continue; }
    const from = have[id].tick;
    old.list = old.list.filter((x) => x.tick < from).concat(s.list);
    old.tail = old.tail.filter((x) => x.tick < from).concat(s.tail).slice(-1500);
  }
  refresh();
}

/** Запрос с показом отказа. */
export async function ask(type, data) {
  const r = await app.client.ask(type, data);
  const bad = r.diagnostics?.find((d) => d.severity === 'error');
  if (!r.ok && bad) say(`${bad.message}${bad.fix ? ' ' + bad.fix : ''}`, 'error');
  return r;
}
let sayTimer = 0;
export function say(message, level = 'info') {
  app.toast = { message, level };
  clearTimeout(sayTimer);
  sayTimer = setTimeout(() => { app.toast = null; refresh(true); }, level === 'error' ? 8000 : 3500);
  refresh(true);
}
export const body = (id) => app.frame?.bodies?.find((b) => b.id === id) ?? null;

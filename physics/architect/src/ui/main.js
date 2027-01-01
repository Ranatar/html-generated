// Сборка страницы: верхняя строка, сцена, цикл рисования.
import { h, $, text, show } from './dom.js';
import { app, start, refresh, colorOf, body, ask } from './app.js';
import { act, bindKeys } from './actions.js';
import { home, draftBody } from './dialogs.js';
import { saveExperiment, saveWorld, openStorage, bindAutosave } from './files.js';
import { buildLeft, buildRight } from './panels.js';
import { buildDock } from './dock.js';
import { createStage, conic } from '../view/stage.js';
import { placesAt } from '../view/chart.js';
import { describe } from './journal.js';
import { elements } from '../systems/orbit.js';
import { add, scale } from '../core/vec.js';

const canvas = $('#view'), cam = app.camera, stage = createStage(canvas, cam);

function buildTop() {
  const title = h('span', { class: 'title' }), state = h('span', { class: 'state', role: 'status' });
  const menu = h('div', { class: 'tools' }, h('button', { onclick: saveExperiment, id: 'save' }, 'Сохранить опыт'), h('button', { onclick: saveWorld, class: 'wide-only' }, 'Снимок мира'), h('button', { onclick: () => act('open'), id: 'open' }, 'Открыть'), h('button', { onclick: () => act('help'), 'aria-label': 'Справка' }, '?'));
  $('#top').append(h('button', { class: 'brand', onclick: home }, 'Архитектор Вселенной'), title, state, menu);
  app.listeners.add(() => {
    const f = app.frame, on = f && !f.empty && $('#home').hidden;
    show($('#top'), !!on);
    if (!on) return;
    text(title, app.title);
    text(state, app.storageError ? 'Автосохранение не работает — сохраняйте в файл' : f.dirty ? 'Есть несохранённое' : app.saved ? `Сохранено в ${app.saved.toLocaleTimeString('ru-RU', { timeStyle: 'short' })}` : '');
    state.className = 'state' + (app.storageError ? ' warn' : '');
  });
}

function buildStageTools() {
  const LAYERS = [['trails', 'Следы'], ['forecast', 'Прогноз'], ['vectors', 'Скорости'], ['grid', 'Сетка'], ['ghosts', 'Другие ветви']];
  const buttons = LAYERS.map(([k, l]) => h('button', { 'data-layer': k, onclick: () => { app.layers[k] = !app.layers[k]; refresh(true); } }, l));
  const size = h('button', { onclick: () => { app.trueScale = !app.trueScale; refresh(true); } }, 'Размеры 1 : 1');
  $('#viewtools').append(...buttons, size, h('button', { onclick: () => act('reset') }, 'Показать всё'), h('button', { onclick: () => act('top') }, 'Сверху'));
  const legend = $('#legend'), notice = $('#notice');
  let noticeKey = '';
  app.listeners.add(() => {
    const f = app.frame;
    if (!f || f.empty) return;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(app.layers[b.dataset.layer])));
    size.setAttribute('aria-pressed', String(app.trueScale));
    text(legend, app.enlarged && !app.trueScale ? 'Тела увеличены' : '');
    const n = app.toast ? { key: app.toast.message, text: app.toast.message, level: app.toast.level } : f.halted ? { key: f.halted.code, text: `Мир остановлен. ${f.halted.message}`, level: 'error' }
      : f.notice?.level === 'event' && !f.running ? { key: f.notice.event.id + f.branch, text: describe(f.notice.event, (id) => body(id)?.name ?? id), level: f.notice.event.kind === 'task.done' ? 'good' : 'event' } : f.notice?.level === 'error' ? { key: f.notice.code, text: f.notice.message, level: 'error' } : null;
    if ((n?.key ?? '') !== noticeKey) { noticeKey = n?.key ?? ''; notice.className = n ? n.level : ''; notice.textContent = n?.text ?? ''; }
  });
}

function buildTabs() {
  const items = [['left', 'Опыт'], ['right', 'Свойства'], ['dock', 'История']];
  const bs = items.map(([k, l]) => h('button', { onclick: () => { app.panel = app.panel === k ? null : k; refresh(true); } }, l));
  $('#tabs').append(h('button', { class: 'primary', onclick: () => act('play') }, 'Пуск'), ...bs);
  app.listeners.add(() => { document.body.dataset.panel = app.panel ?? ''; bs.forEach((b, i) => b.setAttribute('aria-pressed', String(app.panel === items[i][0]))); if (app.frame) text($('#tabs').firstChild, app.frame.running ? 'Пауза' : 'Пуск'); });
}

// ---------- рисование ----------
const TRAIL_T = 12;
function paths(list, t, color, alpha, width, bodies) {
  const from = t - TRAIL_T, part = list.filter((s) => s.t >= from && s.t <= t + 1e-9), out = [];
  for (const b of bodies) { const pts = part.map((s) => s.at[b.id]).filter(Boolean); if (pts.length > 1) out.push({ points: pts, color, width, alpha }); }
  return out;
}
function paint() {
  requestAnimationFrame(paint);
  const f = app.frame;
  if (!f || f.empty || $('#work').hidden) return;
  const c = cam.state;
  if (c.follow) { const b = body(c.follow); if (b) cam.lookAt(b.x); else { const heir = f.bodies.find((x) => x.parents.includes(c.follow)); c.follow = heir?.id ?? null; if (heir) app.selected = heir.id; } }
  const own = app.series.get(f.branch), trails = [], ghosts = [], color = colorOf(f.branch);
  if (app.layers.ghosts) for (const b of f.branches) {
    if (b.id === f.branch) continue;
    const s = app.series.get(b.id);
    if (!s) continue;
    const fine = s.tail[0]?.t <= f.t - TRAIL_T || s.tail[0]?.tick === s.list[0]?.tick ? s.tail : s.list;
    trails.push(...paths(fine, f.t, colorOf(b.id), 0.5, 1.2, f.bodies));
    const at = placesAt(fine, f.t);
    if (at) ghosts.push({ color: colorOf(b.id), bodies: f.bodies.filter((x) => at[x.id]).map((x) => ({ ...x, x: at[x.id] })) });
  }
  if (own) { const fine = own.tail[0]?.t <= f.t - TRAIL_T || own.tail[0]?.tick === own.list[0]?.tick ? own.tail : own.list; trails.push(...paths(fine, f.t, color, 0.95, 2, f.bodies)); }
  // прогноз: только для изолированной пары — в остальных случаях формула неверна
  const forecast = [], o = f.orbit, pair = f.pair?.map(body);
  if (app.layers.forecast && o?.eVec && pair?.every(Boolean) && f.bodies.filter((b) => !b.tracer).length === 2 && f.params.epsilon === 0 && f.params.noiseSigma === 0) {
    const M = pair[0].m + pair[1].m, rel = conic(o);
    for (const k of [-pair[1].m / M, pair[0].m / M]) if (Math.abs(k) > 0.01) forecast.push(rel.map((p) => add(f.balance.center, scale(p, k))));
  }
  const vmax = Math.max(1e-12, ...f.bodies.map((b) => Math.hypot(...b.v))), unit = c.distance * 0.16 / vmax;
  const arrows = f.bodies.map((b) => ({ from: b.x, vec: scale(b.v, unit), color: b.id === app.selected ? '#e8ebf2' : color, label: '' }));
  let draft = null;
  if (app.draft) {
    const b = draftBody(), a = body(app.draft.anchor), v = Math.hypot(...b.v);
    draft = { ...b, arrow: scale(b.v, v > 0 ? c.distance * 0.16 / Math.max(v, vmax) : 0) };
    if (a && f.params.G > 0 && f.params.epsilon === 0 && a.m + b.m > 0) { const el = elements(a, b, f.params.G); if (Number.isFinite(el.e)) draft.path = conic(el).map((p) => add(a.x, p)); }
  }
  app.enlarged = stage.draw({ bodies: f.bodies, trails, ghosts, forecast, arrows, selected: app.selected, center: f.balance.center, draft, layers: app.layers, trueScale: app.trueScale }).enlarged;
}

// ---------- указатель ----------
function bindPointer() {
  const points = new Map();
  let moved = 0, pinch = 0;
  const local = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); points.set(e.pointerId, [e.clientX, e.clientY]); if (points.size === 1) moved = 0; pinch = 0; });
  canvas.addEventListener('pointermove', (e) => {
    const p = points.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    moved += Math.hypot(dx, dy); points.set(e.pointerId, [e.clientX, e.clientY]);
    if (points.size === 2) {
      const [a, b] = [...points.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) cam.zoom(pinch / d);
      pinch = d; cam.pan(dx / 2, dy / 2); moved += 10;
    } else if (moved > 6) { if (e.shiftKey || e.buttons & 6) cam.pan(dx, dy); else cam.rotate(dx, dy); }
  });
  const up = (e) => {
    const was = points.delete(e.pointerId);
    pinch = 0;
    if (!was || e.type === 'pointercancel' || points.size || moved > 6 || e.button > 0) return;
    const [x, y] = local(e);
    if (app.draft) { const p = cam.unproject(x, y, app.draft.x[2]); if (p) { const round = (c) => Number(c.toPrecision(4)) + 0; app.draft.x = [Math.abs(p[0]) < 1e-9 ? 0 : round(p[0]), Math.abs(p[1]) < 1e-9 ? 0 : round(p[1]), app.draft.x[2]]; refresh(true); } return; }
    const found = stage.pick(x, y, e.pointerType === 'touch' ? 18 : 8);
    // повторный щелчок перебирает тела, стоящие друг за другом
    app.selected = found.length ? found[(found.indexOf(app.selected) + 1) % found.length] : null;
    if (app.selected && app.panel) app.panel = 'right';
    refresh(true);
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); cam.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * 0.0022)); }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

openStorage();
buildTop(); buildStageTools(); buildLeft(); buildRight(); buildDock(); buildTabs(); bindPointer(); bindKeys(); bindAutosave();
new ResizeObserver(() => { if (!$('#work').hidden) stage.resize(); }).observe($('#stage'));
start(); home(); refresh(true); paint();
window.architect = { app, ask }; // для проверок из консоли

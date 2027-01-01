// Окна: справка, файл, новое тело, подтверждение; главный экран.
import { h, $, num, fixed, parseNum, plural } from './dom.js';
import { app, ask, refresh, say, body } from './app.js';
import { ACTIONS, frameAll } from './actions.js';
import { slots, loadSlot, autosave } from './files.js';
import { SCENARIOS } from '../scenarios/catalog.js';
import { circularVelocity } from '../systems/orbit.js';
import { add } from '../core/vec.js';

/** Показать окно; при закрытии фокус возвращается туда, где был. */
export function openDialog(dialog) {
  const back = document.activeElement;
  $('#dialogs').append(dialog);
  dialog.addEventListener('close', () => { dialog.remove(); if (back instanceof HTMLElement) back.focus(); });
  dialog.showModal();
  return dialog;
}
const frameOf = (title, ...kids) => {
  const id = 'd' + Math.round(performance.now());
  const d = h('dialog', { 'aria-labelledby': id }, h('div', { class: 'dialog-head' }, h('h2', { id }, title), h('button', { class: 'icon', 'aria-label': 'Закрыть', onclick: () => d.close() }, '×')), ...kids);
  return d;
};
export function confirmDialog(title, message, yes) {
  return new Promise((ok) => {
    let answer = false;
    const d = frameOf(title, h('p', {}, message), h('div', { class: 'row end' }, h('button', { onclick: () => d.close() }, 'Оставить'), h('button', { class: 'primary', onclick: () => { answer = true; d.close(); } }, yes)));
    openDialog(d).addEventListener('close', () => ok(answer));
  });
}

export function helpDialog() {
  return frameOf('Справка',
    h('p', {}, 'Мир здесь — точный расчёт. Один и тот же файл на той же сборке даёт один и тот же мир до последнего знака, поэтому две ветви отличаются только тем, что вы в них изменили.'),
    h('h3', {}, 'Клавиши'),
    h('table', { class: 'keys' }, h('tbody', {}, Object.values(ACTIONS).filter((a) => a.show).map((a) => h('tr', {}, h('td', {}, h('kbd', {}, a.show)), h('td', {}, a.label))))),
    h('h3', {}, 'Мышь и касание'),
    h('p', {}, 'Тяните сцену — вид поворачивается; с Shift или правой кнопкой — сдвигается. Колесо или щипок меняет масштаб. Касание тела выбирает его. Дорожки ветвей внизу — это время: потяните по ним, чтобы посмотреть прошлое.'),
    h('h3', {}, 'Что считается, а что нарисовано'),
    h('ul', {}, h('li', {}, 'Расчётная модель: положения, скорости, тяготение всех пар, слияние тел, энергия и момент.'), h('li', {}, 'Оформление: свечение, звёзды фона и размер тел. Тела показаны крупнее настоящих, если не включён масштаб 1 : 1.'), h('li', {}, 'Единицы условные: L — длина, M — масса, T — время. Это не метры и не годы.')),
    h('h3', {}, 'Возможности прототипа'),
    h('p', {}, 'Эволюция звёзд, климат и галактики появятся в следующем выпуске, космологии и онтологии — после него. Прежняя версия открывается отдельно: ', h('a', { href: 'cosmological-game-ext__.html' }, 'прототип 2025 года'), '. Большинство её настроек меняли только вид, поэтому сюда они перейдут лишь вместе с настоящими законами.'));
}

const diagList = (ds) => ds.length ? h('ul', { class: 'diags' }, ds.slice(0, 12).map((d) => h('li', { class: d.severity }, d.message, d.fix ? ' ' + d.fix : '')), ds.length > 12 ? h('li', {}, `…и ещё ${ds.length - 12}`) : null) : null;

export function openFileDialog() {
  const input = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: () => { const f = input.files[0]; input.remove(); if (f) review(f); } });
  document.body.append(input);
  input.click();
}
export async function review(file) {
  if (file.size > 32 * 1024 * 1024) { say('Файл больше 32 МиБ.', 'error'); return; }
  await inspectText(await file.text(), file.name);
}
/** Разбор → отчёт → и только по подтверждению замена мира. */
export async function inspectText(text, name, quiet = false) {
  const r = await app.client.ask('inspect', { text });
  const good = r.ok && (!r.report || r.report.every((b) => b.match));
  const enter = async () => {
    await autosave('replace');
    await ask('commit');
    app.title = r.info?.title || (r.kind === 'legacy' ? 'Реконструкция прототипа' : 'Мир из файла'); app.prediction = r.info?.note ?? '';
    app.guide = r.kind === 'experiment' ? { saved: true, verified: good, compared: r.report.length > 1 } : {};
    enterWork();
    if (r.report) say(good ? `Повтор сошёлся: ${r.report.length} ${plural(r.report.length, 'ветвь', 'ветви', 'ветвей')}, хеши равны.` : 'Повтор не подтверждён: показаны сохранённые снимки.', good ? 'info' : 'error');
  };
  if (quiet && good) { await enter(); return; }
  const d = frameOf(r.ok ? 'Файл прочитан' : 'Файл не открыт', h('p', { class: 'dim' }, name),
    r.kind === 'universe' ? h('p', {}, `Снимок мира: ${r.info.bodies} ${plural(r.info.bodies, 'тело', 'тела', 'тел')}, время ${num(r.info.t)} T.`) : null,
    r.report ? [h('p', {}, good ? 'Опыт повторён с самого начала, все контрольные хеши совпали.' : r.report.every((b) => b.match !== false) ? 'Опыт слишком длинный, чтобы пересчитать его при открытии. Непроверенные ветви откроются из снимков, без своего прошлого.' : 'Повтор дал другой результат. Возможно, файл сделан другой сборкой. Ветви откроются из сохранённых снимков.'),
      h('div', { class: 'scroll' }, h('table', { class: 'data' }, h('thead', {}, h('tr', {}, ['Ветвь', 'Тактов', 'Хеш', 'Повтор'].map((x) => h('th', {}, x)))), h('tbody', {}, r.report.map((b) => h('tr', {}, h('td', {}, b.name), h('td', {}, String(b.ticks)), h('td', {}, h('code', {}, b.expected.slice(0, 12))), h('td', { class: b.match ? 'good' : 'bad' }, b.match ? 'совпал' : b.match === null ? 'не проверен' : 'разошёлся'))))))] : null,
    r.legacy ? [h('p', {}, `Сохранение прототипа: записей ${r.legacy.source}, перенесено ${r.legacy.moved}. Это реконструкция тел, а не продолжение старого мира.`), h('ul', {}, Object.values(r.legacy.byType).map((t) => h('li', {}, `${t.label}: ${t.count}, общая масса ${num(t.mass)}`)), r.legacy.lost.map((x) => h('li', { class: 'dim' }, 'Не переносится: ' + x)))] : null,
    r.summary ? h('p', { class: 'dim' }, `Формат ${r.summary.format}, версия ${r.summary.schemaVersion}${r.summary.title ? `, «${r.summary.title}»` : ''}.`) : null,
    diagList(r.diagnostics ?? []), r.ok ? null : h('p', {}, 'Открытый мир не изменён.'),
    h('div', { class: 'row end' }, h('button', { onclick: () => d.close() }, r.ok ? 'Отмена' : 'Понятно'), r.ok ? h('button', { class: 'primary', onclick: () => { d.close(); enter(); } }, r.kind === 'legacy' ? 'Создать реконструкцию' : 'Открыть') : null));
  openDialog(d);
}

/** Новое тело: сначала силуэт и прогноз, мир меняется только по кнопке. */
export function addBodyDialog() {
  const f = app.frame, anchorId = app.selected ?? f.bodies.filter((b) => !b.tracer).sort((a, b) => b.m - a.m)[0]?.id ?? '';
  app.draft = { anchor: anchorId, x: null, kind: 'planet', name: '', m: 0.001, r: 0.004, motion: 'circular', v: [0, 0, 0], level: 0 };
  const a = body(anchorId), R = Math.max(0, ...f.bodies.map((b) => (a ? Math.hypot(b.x[0] - a.x[0], b.x[1] - a.x[1]) : 0)));
  app.draft.x = add(a?.x ?? [0, 0, 0], [(R || 0.6) * 1.6, 0, 0]);
  app.panel = 'right';
  refresh(true);
}
/** Полная заготовка тела с учётом выбранного движения. */
export function draftBody() {
  const d = app.draft, a = body(d.anchor), p = app.frame.params;
  const src = { kind: d.kind, name: d.name || { star: 'Звезда', planet: 'Планета', body: 'Тело' }[d.kind] + ' ' + (app.frame.bodies.length + 1), m: d.m, r: d.r, x: d.x, tracer: d.m === 0 };
  const same = a && a.x.every((c, i) => c === d.x[i]);
  const v = d.motion === 'custom' ? d.v : d.motion === 'rest' || !a || same || p.G === 0 ? [0, 0, 0] : circularVelocity(a, src, p.G, p.epsilon);
  return { ...src, v };
}

export async function startScenario(key) {
  await autosave('replace');
  const s = SCENARIOS[key];
  app.title = s.title; app.prediction = ''; app.guide = {}; app.selected = null; app.draft = null;
  const r = await ask('new', { config: s.config(), task: s.task });
  if (r.ok) { await ask('speed', { value: app.speed }); enterWork(); }
}
export function enterWork() {
  $('#home').hidden = true; $('#work').hidden = false; app.selected = null; app.draft = null;
  window.dispatchEvent(new Event('resize'));
  frameAll(); refresh(true); $('#view').focus({ preventScroll: true });
}

export async function home() {
  const root = $('#home'), saved = await slots();
  if (app.frame?.running) ask('play', { on: false });
  const open = app.frame && !app.frame.empty;
  root.replaceChildren(h('div', { class: 'home' },
    h('div', { class: 'home-head' }, emblem(), h('div', {}, h('h1', {}, 'Архитектор Вселенной'), h('p', { class: 'lead' }, 'Постройте мир, измените в копии одно условие и найдите, где они разошлись.'))),
    open ? h('p', {}, h('button', { class: 'primary', onclick: () => { root.hidden = true; $('#work').hidden = false; window.dispatchEvent(new Event('resize')); refresh(true); } }, `Вернуться: ${app.title}`)) : null,
    h('h2', {}, 'Начать'),
    h('div', { class: 'cards' }, Object.entries(SCENARIOS).map(([k, s], i) => h('button', { class: 'card' + (i === 0 ? ' first' : ''), 'data-scenario': k, onclick: () => startScenario(k) }, h('strong', {}, s.title), h('span', {}, s.text)))),
    saved.length ? [h('h2', {}, 'Продолжить'), h('div', { class: 'slots' }, saved.map((s) => h('button', { onclick: async () => { const t = await loadSlot(s); if (t) inspectText(t, 'Автосохранение', true); else say('Эта запись повреждена.', 'error'); } }, h('strong', {}, s.title || 'Опыт'), h('span', {}, `${new Date(s.at).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}, время мира ${fixed(s.t, 1)} T, ветвей: ${s.branches}`))))] : null,
    h('div', { class: 'row' }, h('button', { onclick: openFileDialog }, 'Открыть файл'), h('button', { onclick: () => openDialog(helpDialog()) }, 'Справка')),
    app.storageError ? h('p', { class: 'warn' }, app.storageError + '. Сохраняйте опыты в файл.') : null,
    h('p', { class: 'dim' }, 'Всё считается на вашем устройстве, сеть не нужна. ', h('a', { href: 'cosmological-game-ext__.html' }, 'Прототип 2025 года'))));
  root.hidden = false; $('#work').hidden = true; refresh(true);
}
export function emblem() {
  const t = document.createElement('template');
  t.innerHTML = '<svg class="emblem" viewBox="-50 -32 100 64" aria-hidden="true"><ellipse cx="10" rx="36" ry="24" fill="none" stroke="#66b7dd" stroke-width="1.2" stroke-dasharray="3 3"/><circle cx="-12" r="24" fill="none" stroke="#e0ad4f" stroke-width="1.4"/><path d="M12 0C12 -14 22 -26 44 -30" fill="none" stroke="#e57a62" stroke-width="1.2" stroke-dasharray="3 3"/><circle cx="-12" r="5" fill="#f6c765"/><circle cx="12" r="2.6" fill="#e8ebf2"/></svg>';
  return t.content.firstChild;
}

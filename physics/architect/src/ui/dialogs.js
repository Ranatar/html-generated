// Окна: справка, файл, выгрузка, задание, прибор, подтверждение; главный экран.
import { h, $, num, fixed, plural } from './dom.js';
import { app, ask, command, nameOf, refresh, say, body, remember, units } from './app.js';
import { ACTIONS, frameAll } from './actions.js';
import { slots, loadSlot, autosave, EXPORTS } from './files.js';
import { SCENARIOS } from '../scenarios/catalog.js';
import { TASKS } from '../scenarios/tasks.js';
import { INSTRUMENTS } from '../observation/signals.js';
import { PLANETS } from '../scenarios/solar.js';
import { LEVELS } from '../view/quality.js';
import { field, choice } from './forms.js';
import { anchorOf } from './draft.js';
import { add } from '../core/vec.js';
import { constructorDialog } from './constructor.js';
import { openLab, showLab } from './lab-view.js';

/** Показать окно; при закрытии фокус возвращается туда, где был. */
export function openDialog(dialog) {
  const back = document.activeElement;
  $('#dialogs').append(dialog);
  dialog.addEventListener('close', () => { dialog.remove(); if (back instanceof HTMLElement) back.focus(); });
  dialog.showModal();
  return dialog;
}
export const frameOf = (title, ...kids) => {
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
    h('p', {}, 'Мир здесь — расчёт. Один и тот же файл на той же сборке даёт один и тот же мир до последнего знака, поэтому две ветви отличаются только тем, что вы в них изменили.'),
    h('h3', {}, 'Клавиши'),
    h('table', { class: 'keys' }, h('tbody', {}, Object.values(ACTIONS).filter((a) => a.show).map((a) => h('tr', {}, h('td', {}, h('kbd', {}, a.show)), h('td', {}, a.label))))),
    h('h3', {}, 'Мышь и касание'),
    h('p', {}, 'Тяните сцену — вид поворачивается; с Shift или правой кнопкой — сдвигается. Колесо или щипок меняет масштаб. Касание тела выбирает его; если под курсором несколько тел, появится список. Дорожки ветвей внизу — это время: потяните по ним, чтобы посмотреть прошлое.'),
    h('h3', {}, 'Что считается, а что нарисовано'),
    h('ul', {}, h('li', {}, 'Расчётная модель: положения, скорости, тяготение, слияния, энергия и момент.'), h('li', {}, 'Игровая модель с настоящим учётом: вещество и энергия живого, численности, архивы групп, связи субъектов. Числа условные, но ничего не берётся из воздуха, и каждое исчезновение имеет причину.'), h('li', {}, 'Игровое приближение: сроки и остатки звёзд, климат планет, газ и слияние галактик. Числа в них условные, связи между ними — настоящие.'), h('li', {}, 'Оформление: свечение, лучи, звёзды фона и размер тел. Тела показаны крупнее настоящих, если не включён масштаб 1 : 1.')),
    h('h3', {}, 'Жизнь, группы, субъекты'),
    h('p', {}, 'Выберите планету — справа появятся её среда, линии жизни и группы. Жизнь возникает случайно и может вымереть; в «Учебной лестнице» стадии, напротив, заданы заранее. Группа знает только то, что записано в её архиве: чужая вспышка видна ей не раньше, чем дойдёт свет. Вы можете попросить группу о чём-нибудь, но выполнит она это, если сумеет.'),
    h('p', {}, 'Субъект — носители, связанные достаточно крепко и достаточно долго. Степени разумности модель не измеряет: она показывает, кто с кем одно целое, чья это память и что ответит каждый критерий тождества.'),
    h('p', {}, '«Серия опытов» слева повторяет показанный мир с разными зёрнами и значениями одного параметра. Она отвечает на вопрос «как часто», на который один опыт ответить не может.'),
    h('h3', {}, 'Солнечная система: принятые величины'),
    h('p', { class: 'dim' }, 'Средние элементы орбит на 2000 год, округлённые. Это не эфемерида: сегодняшние положения планет по ней не узнать.'),
    h('div', { class: 'scroll' }, h('table', { class: 'data' }, h('thead', {}, h('tr', {}, ['Планета', 'a, а. е.', 'e', 'Наклон, °', 'Масса, M☉', 'T, K', 'Альбедо', 'Ось, °'].map((x) => h('th', {}, x)))), h('tbody', {}, PLANETS.map((p) => h('tr', {}, [p.name, num(p.a), num(p.e), num(p.i), num(p.m, 4), num(p.T), num(p.A), num(p.tilt)].map((x) => h('td', {}, x))))))),
    h('h3', {}, 'Возможности прототипа'),
    h('p', {}, 'Расширение, горячее начало, циклический и стационарный миры, инфляция, тёмная энергия и несколько областей уже есть — в группе «Космос». Материализм, дуализм и информационная онтология — в опыте «Двойники». Браны, квантовая космология, остальные парадигмы, червоточины и струны появятся в следующих выпусках вместе с настоящими законами. Корабли и зарождение жизни — в группах «Жизнь» и «Общества». Прежняя версия открывается отдельно: ', h('a', { href: 'cosmological-game-ext__.html' }, 'прототип 2025 года'), '. Большинство её настроек меняли только вид.'));
}

export function exportDialog() {
  const d = frameOf('Сохранить и выгрузить', h('div', { class: 'choices' }, Object.entries(EXPORTS).map(([k, [title, text, run]]) => h('button', { 'data-export': k, onclick: async () => { d.close(); await run(); } }, h('strong', {}, title), h('span', {}, text)))));
  openDialog(d);
}

export function viewDialog() {
  const q = app.quality, level = choice([['auto', 'Подбирать самой'], ...Object.entries(LEVELS).map(([k, v]) => [k, v.label])], (v) => q.choose(v));
  level.value = q.auto ? 'auto' : q.level;
  const calm = h('input', { type: 'checkbox', checked: app.calm, onchange: () => { app.calm = calm.checked; remember(); refresh(true); } });
  const wave = h('input', { type: 'checkbox', checked: app.extensions.enabled('wavefronts'), onchange: () => { app.extensions.enable('wavefronts', wave.checked); if (!wave.checked) app.waves = []; } });
  openDialog(frameOf('Вид', field('Качество картинки', '', level), h('p', { class: 'dim' }, `Сейчас «${LEVELS[q.level].label.toLowerCase()}», кадр рисуется ${num(q.cost, 2)} мс. На расчёт мира качество не влияет.`),
    q.log.length ? h('details', {}, h('summary', {}, 'Журнал смены качества'), h('ul', { class: 'log' }, [...q.log].reverse().map((x) => h('li', {}, `${new Date(x.at).toLocaleTimeString('ru-RU')}: ${LEVELS[x.from].label.toLowerCase()} → ${LEVELS[x.to].label.toLowerCase()}, ${x.why}`)))) : null,
    h('label', { class: 'check' }, calm, 'Спокойный режим: без ярких вспышек'), h('label', { class: 'check' }, wave, 'Рисовать фронты волн (приборы работают и без них)')));
}

/** Выбор задания. Тела подставляются по смыслу: сначала выбранное, затем самые тяжёлые. */
export function taskDialog() {
  const f = app.frame, heavy = f.bodies.filter((b) => b.m > 0).sort((a, b) => b.m - a.m), sel = body(app.selected), space = !!f.cosmos && !f.domain, one = (ok) => (sel && ok(sel) ? sel : heavy.find(ok)), opts = (ok, none) => [...(none ? [['', none]] : []), ...f.bodies.filter(ok).slice(0, 100).map((b) => [b.id, b.name])];
  const forms = {
    'orbit.circular': () => [['primary', 'Центральное тело', opts((b) => b.m > 0), heavy[0]?.id], ['secondary', 'Второе тело', opts(() => true), f.pair?.[1] ?? heavy[1]?.id]],
    'pair.bound': () => [['primary', 'Первое тело', opts((b) => b.m > 0), heavy[0]?.id], ['secondary', 'Второе тело', opts((b) => b.m > 0), heavy[1]?.id], ['planet', 'Планета', opts((b) => b.climate, 'без планеты'), one((b) => b.climate && b.id !== heavy[1]?.id)?.id ?? ''], ['turns', 'Число оборотов', null, '10']],
    'star.supernova': () => [['star', 'Звезда', opts((b) => b.star), one((b) => b.star)?.id]],
    'galaxy.encounter': () => [['a', 'Первая галактика', opts((b) => b.galaxy), heavy.filter((b) => b.galaxy)[0]?.id], ['b', 'Вторая галактика', opts((b) => b.galaxy), heavy.filter((b) => b.galaxy)[1]?.id]],
  };
  const planets = () => opts((b) => b.climate), own = (b) => b.climate && !f.life?.find((h) => h.body === b.id)?.lines.length, groups = (f.society?.groups ?? []).map((g) => [g.id, g.name]), carriers = (f.minds?.carriers ?? []).map((c) => [c.id, c.name]);
  forms['life.genesis'] = () => [['body', 'Планета', planets(), one(own)?.id], ['window', 'Сколько продержаться', null, '10'], ['generations', 'Поколений', null, '3']];
  forms['society.lastlight'] = () => [['star', 'Звезда', opts((b) => b.star), one((b) => b.star)?.id], ['after', 'Считать через столько после угасания', null, '5'], ['people', 'Доля выживших', null, '0,5'], ['records', 'Доля архивов', null, '0,5']];
  forms['society.warning'] = () => [['near', 'Ближняя группа', groups, groups[0]?.[0]], ['far', 'Дальняя группа', groups, groups[1]?.[0]]];
  forms['society.question'] = () => [['group', 'Группа', groups, groups[0]?.[0]]];
  forms['mind.split'] = () => [['a', 'Носитель из одной половины', carriers, carriers[0]?.[0]], ['b', 'Носитель из другой', carriers, carriers[carriers.length - 1]?.[0]]];
  forms['mind.ship'] = () => [['subject', 'Субъект', (f.minds?.subjects ?? []).map((s) => [s.id, nameOf(s.id)]), f.minds?.subjects[0]?.id]];
  const fits = { 'life.genesis': () => f.params.life === 'on', 'society.lastlight': () => groups.length > 0, 'society.warning': () => groups.length > 1, 'society.question': () => groups.length > 0, 'mind.split': () => carriers.length > 1, 'mind.ship': () => carriers.length > 0 }, NUMBERS = new Set(['turns', 'epoch', 'window', 'generations', 'after', 'people', 'records']);
  forms['cosmos.starless'] = () => [['epoch', 'Сколько держаться', null, '8']];
  let get = () => ({});
  const rows = h('div'), goal = h('p', { class: 'dim' }), deadline = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'без срока' });
  const show = (k) => {
    goal.textContent = TASKS[k].goal;
    const els = forms[k]().map(([id, label, options, value]) => { const el = options ? choice(options, () => {}) : h('input', { type: 'text', inputmode: 'decimal' }); if (value !== undefined) el.value = value; return [id, label, el]; });
    rows.replaceChildren(...els.map(([, l, el]) => field(l, '', el)));
    get = () => Object.fromEntries(els.map(([id, , el]) => [id, NUMBERS.has(id) ? Number(el.value.replace(',', '.')) : el.value]).filter(([, v]) => v !== ''));
  };
  const kind = choice(Object.entries(TASKS).filter(([k]) => k.startsWith('cosmos.') === space && (fits[k]?.() ?? true)).map(([k, t]) => [k, t.label]), show), first = space ? 'cosmos.starless' : f.bodies.some((b) => b.galaxy) ? 'galaxy.encounter' : f.params.evolution === 'on' ? 'star.supernova' : heavy.length > 2 ? 'pair.bound' : 'orbit.circular';
  kind.value = first; show(first);
  const d = frameOf('Задание', field('Цель', '', kind), goal, rows, field('Срок', units().T, deadline), h('div', { class: 'row end' }, h('button', { onclick: () => d.close() }, 'Отмена'), h('button', { class: 'primary', onclick: async () => { const t = Number(deadline.value.replace(',', '.')); const r = await command('task.start', { kind: kind.value, args: { ...get(), ...(t > 0 ? { deadline: t } : {}) } }); if (r.ok) d.close(); } }, 'Начать')));
  openDialog(d);
}

export function instrumentDialog() {
  const f = app.frame, kind = choice(Object.entries(INSTRUMENTS).map(([k, v]) => [k, v.label]), (k) => { note.textContent = INSTRUMENTS[k].note; }), note = h('p', { class: 'dim' }, INSTRUMENTS.gravity.note);
  const where = choice([...f.bodies.filter((b) => !b.tracer).slice(0, 100).map((b) => [b.id, `на теле «${b.name}»`]), ['point', 'в точке пространства']], (v) => { point.hidden = v !== 'point'; }); if (app.selected && body(app.selected)) where.value = app.selected;
  const xs = [0, 1, 2].map((i) => h('input', { type: 'text', inputmode: 'decimal', value: i === 0 ? '10' : '0', 'aria-label': 'xyz'[i] })), point = h('div', { class: 'vec', hidden: where.value !== 'point' }, h('span', {}, 'Точка', h('i', {}, units().L)), xs), name = h('input', { type: 'text', maxlength: 60, placeholder: 'Можно не указывать' });
  const d = frameOf('Поставить прибор', field('Что слышит', '', kind), note, field('Где стоит', '', where), point, field('Имя', '', name), h('p', { class: 'dim' }, `Сигнал идёт со скоростью c = ${num(f.params.c)} ${(units().L + '/' + units().T).replace(/\.$/, '')}. Прибор услышит и то событие, которое уже произошло, если его фронт сюда ещё не дошёл.`),
    h('div', { class: 'row end' }, h('button', { onclick: () => d.close() }, 'Отмена'), h('button', { class: 'primary', onclick: async () => { const r = await command('instrument.add', { kind: kind.value, ...(name.value.trim() ? { name: name.value.trim() } : {}), ...(where.value === 'point' ? { x: xs.map((x) => Number(x.value.replace(',', '.').replace('−', '-'))) } : { body: where.value }) }); if (r.ok) d.close(); } }, 'Поставить')));
  openDialog(d);
}

/** Несколько тел под курсором: выбор с расстоянием от камеры. */
export function candidates(list, x, y) {
  $('#picker')?.remove();
  const box = h('div', { id: 'picker', role: 'menu', style: `left:${x}px;top:${y}px` }, list.slice(0, 8).map((c) => h('button', { role: 'menuitem', onclick: () => { app.selected = c.id; box.remove(); refresh(true); } }, h('b', {}, body(c.id)?.name ?? c.id), h('span', {}, `${num(c.distance, 3)} ${units().L} от камеры`))));
  $('#stage').append(box); box.firstChild.focus();
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { box.remove(); $('#view').focus(); e.stopPropagation(); } });
  setTimeout(() => document.addEventListener('pointerdown', (e) => { if (!box.contains(e.target)) box.remove(); }, { once: true }), 0);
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
/** Ждать сверку длинного опыта: видно ход, можно прервать. */
function waitCheck() {
  return new Promise((ok) => {
    const bar = h('i'), note = h('p', { class: 'dim' });
    let over = false;
    const end = (r) => { if (!over) { over = true; if (d.open) d.close(); ok(r); } };
    const d = frameOf('Сверка повтором', h('p', {}, 'Опыт пересчитывается с самого начала, чтобы сравнить хеши.'), h('div', { class: 'bar' }, bar), note, h('div', { class: 'row end' }, h('button', { onclick: async () => end((await app.client.ask('stopInspection')).report) }, 'Прервать и открыть со снимков')));
    openDialog(d).addEventListener('close', async () => { if (!over) end((await app.client.ask('stopInspection')).report); });
    const tick = async () => { if (over) return; const r = await app.client.ask('inspection'); if (!r.ok) { end(null); return; } if (!r.pending) { end(r.report); return; } const k = r.progress.total > 0 ? r.progress.done / r.progress.total : 0; bar.style.width = k * 100 + '%'; note.textContent = `${num(100 * k, 3)} %, тактов: ${r.progress.done} из ${r.progress.total}`; setTimeout(tick, 200); };
    tick();
  });
}
/** Разбор → сверка → отчёт → и только по подтверждению замена мира. */
export async function inspectText(text, name, quiet = false) {
  const r = await app.client.ask('inspect', { text });
  if (r.ok && r.kind === 'lab') { const c = await ask('commit'); showLab(c.lab); return; }
  if (r.ok && r.pending) r.report = await waitCheck();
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
  const d = frameOf(r.ok ? 'Файл прочитан' : 'Файл не открыт', h('p', { class: 'dim' }, name), r.moved ? h('p', { class: 'warn' }, r.moved) : null,
    r.kind === 'universe' ? h('p', {}, `Снимок мира: ${r.info.bodies} ${plural(r.info.bodies, 'тело', 'тела', 'тел')}, время ${num(r.info.t)}.`) : null,
    r.report ? [h('p', {}, good ? 'Опыт повторён с самого начала, все контрольные хеши совпали.' : r.report.every((b) => b.match !== false) ? 'Сверка не закончена. Непроверенные ветви откроются из снимков, без своего прошлого.' : 'Повтор дал другой результат. Возможно, файл сделан другой сборкой. Ветви откроются из сохранённых снимков.'),
      h('div', { class: 'scroll' }, h('table', { class: 'data' }, h('thead', {}, h('tr', {}, ['Ветвь', 'Тактов', 'Хеш', 'Повтор'].map((x) => h('th', {}, x)))), h('tbody', {}, r.report.map((b) => h('tr', {}, h('td', {}, b.name), h('td', {}, String(b.ticks)), h('td', {}, h('code', {}, b.expected.slice(0, 12))), h('td', { class: b.match ? 'good' : 'bad' }, b.match ? 'совпал' : b.match === null ? 'не проверен' : 'разошёлся'))))))] : null,
    r.legacy ? [h('p', {}, `Сохранение прототипа: записей ${r.legacy.source}, перенесено ${r.legacy.moved}. Это реконструкция тел, а не продолжение старого мира.`), h('ul', {}, Object.values(r.legacy.byType).map((t) => h('li', {}, `${t.label}: ${t.count}, общая масса ${num(t.mass)}`)), r.legacy.lost.map((x) => h('li', { class: 'dim' }, 'Не переносится: ' + x)))] : null,
    r.summary ? h('p', { class: 'dim' }, `Формат ${r.summary.format}, версия ${r.summary.schemaVersion}${r.summary.title ? `, «${r.summary.title}»` : ''}.`) : null,
    diagList(r.diagnostics ?? []), r.ok ? null : h('p', {}, 'Открытый мир не изменён.'),
    h('div', { class: 'row end' }, h('button', { onclick: () => { ask('discard'); d.close(); } }, r.ok ? 'Отмена' : 'Понятно'), r.ok ? h('button', { class: 'primary', onclick: () => { d.close(); enter(); } }, r.kind === 'legacy' ? 'Создать реконструкцию' : 'Открыть') : null));
  openDialog(d);
}

/** Новое тело: сначала силуэт и прогноз, мир меняется только по кнопке. */
export function addBodyDialog() {
  const f = app.frame, solar = f.profile === 'planetary.v1', galactic = f.profile === 'galactic.v1';
  const anchor = app.selected && !body(app.selected)?.tracer ? app.selected : f.bodies.filter((b) => b.m > 0).sort((a, b) => b.m - a.m)[0]?.id ?? 'center';
  app.draft = { anchor, x: [0, 0, 0], kind: galactic ? 'galaxy' : 'planet', name: '', m: galactic ? 6.35 : 1e-5, r: galactic ? 0 : solar ? 4.3e-5 : 0.005, motion: 'circular', v: [0, 0, 0], tilt: 0, back: false, parts: {} };
  const a = anchorOf(), R = Math.max(0, ...f.bodies.filter((b) => !b.tracer).map((b) => Math.hypot(b.x[0] - a.x[0], b.x[1] - a.x[1])));
  app.draft.x = add(a.x, [(R || 0.6) * (solar ? 1.2 : 1.6), 0, 0]);
  app.panel = 'right';
  refresh(true);
}

export const startScenario = (key) => { const s = SCENARIOS[key]; return launch({ config: s.config(), task: s.task, title: s.title, view: s.view }); };
/** Создать мир и перейти к нему: из каталога или из конструктора. */
export async function launch({ config, task, title, view: v = {} }) {
  await autosave('replace');
  Object.assign(app, { title, prediction: '', guide: {}, selected: null, draft: null, speed: v.speed ?? 1, metric: v.metric ?? 'e', dockTab: v.tab ?? 'chart', diagram: v.diagram ?? 'hr', origin: 'inertial' });
  const r = await ask('new', { config, task });
  if (r.ok) { await ask('speed', { value: app.speed }); enterWork(v); }
}
export function enterWork(view = {}) {
  $('#home').hidden = true; $('#work').hidden = false; app.selected = view.select ?? null; app.draft = null; app.card = null;
  window.dispatchEvent(new Event('resize'));
  frameAll(view.radius); refresh(true); $('#view').focus({ preventScroll: true });
}

export async function home() {
  const root = $('#home'), saved = await slots();
  if (app.frame?.running) ask('play', { on: false });
  const open = app.frame && !app.frame.empty, groups = [...new Set(Object.values(SCENARIOS).map((s) => s.group))];
  root.replaceChildren(h('div', { class: 'home' },
    h('div', { class: 'home-head' }, emblem(), h('div', {}, h('h1', {}, 'Архитектор Вселенной'), h('p', { class: 'lead' }, 'Постройте мир, измените в копии одно условие и найдите, где они разошлись.'))),
    open ? h('p', {}, h('button', { class: 'primary', onclick: () => { root.hidden = true; $('#work').hidden = false; window.dispatchEvent(new Event('resize')); refresh(true); } }, `Вернуться: ${app.title}`)) : null,
    saved.length ? [h('h2', {}, 'Продолжить'), h('div', { class: 'slots' }, saved.map((s) => h('button', { onclick: async () => { const t = await loadSlot(s); if (t) inspectText(t, 'Автосохранение', true); else say('Эта запись повреждена.', 'error'); } }, h('strong', {}, s.title || 'Опыт'), h('span', {}, `${new Date(s.at).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}, время мира ${fixed(s.t, 1)} ${s.unit ?? 'T'}${s.tick !== undefined ? `, такт ${s.tick}` : ''}, ветвей: ${s.branches}, сборка ${s.version ?? 'R1, будет перенесён'}`))))] : null,
    h('div', { class: 'row lead-row' }, h('button', { id: 'construct', onclick: constructorDialog }, 'Собрать свой мир')),
    groups.map((g) => [h('h2', {}, g), h('div', { class: 'cards' }, Object.entries(SCENARIOS).filter(([, s]) => s.group === g).map(([k, s]) => h('button', { class: 'card' + (k === 'orbit' ? ' first' : ''), 'data-scenario': k, onclick: () => startScenario(k) }, h('strong', {}, s.title), h('span', {}, s.text))))]),
    h('h2', {}, 'Конечные миры'), h('div', { class: 'cards' }, h('button', { class: 'card', id: 'twins', onclick: () => openLab() }, h('strong', {}, 'Двойники'), h('span', {}, 'Два мира ведут себя одинаково. Одинаковы ли они? Подберите воздействия и решите, можно ли это установить.'))),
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

// Бумаги хранителей: подойти к вещи, взять лист, прочесть; найденное — в записной книжке.
// Ночные события: рояль, машинка, шахматы, телескоп, кран и зеркало — по одному за ночь, когда посетитель рядом.
// Финал: прочитан последний лист дневника строителя — в кабинете сам зажигается свет и на столе появляется новая страница.
import { DOCS, HANDS, fill } from '../story/texts.js';
import { STORY_ITEMS } from '../rooms/story.js';
import { PIANO, world, itemById } from '../rooms/actions.js';
import { zoneById } from '../core/house.js';
import { floorOf } from '../build/index.js';
import { noteOn, click, PRELUDE } from './sound.js';
const byItem = {}; for (const d of DOCS) (byItem[d.item] = byItem[d.item] || []).push(d);
const WALL = new Set(['portrait', 'card', 'mailbox']);
const PORTRAITS = ['aureli', 'irena', 'hartley', 'nina', 'javier'];
/** Бумаги на вещах, которые уже есть в доме: где лежат (местная точка вещи), как назвать действие, висит ли на стене. */
const EXTRA = { 'kitchen-pantry': [[0, 1.3, 0.34], 'Прочитать журнал починок', true], 'attic-gramophone': [[0.25, 0.85, 0], 'Посмотреть конверт пластинки'], 'dining-clock': [[0, 1.85, 0.2], 'Рассмотреть циферблат', true], sundial: [[0, 1.0, 0.25], 'Прочитать надпись'],
  'study-typist': [[0.32, 0.85, 0.05], 'Взять рукопись'], 'library-lectern': [[0, 1.12, 0.1], 'Прочитать пометки на полях'], 'study-chess': [[0.2, 0.74, 0.25], 'Взять карточку из-под доски'], 'bath-mirror': [[0, 0, 0.15], 'Посмотреть в зеркало', true], 'attic-easel': [[0, 1.2, 0.3], 'Рассмотреть картину', true], 'study-desk': [[0, 0.8, 0], 'Прочитать новую страницу'] };
const TITLES = { 'kitchen-pantry': 'журнал починок на кладовой', 'attic-gramophone': 'конверт пластинки у граммофона', 'dining-clock': 'циферблат часов', sundial: 'солнечные часы', 'study-typist': 'рукопись у машинки', 'library-lectern': 'поля фолианта', 'study-chess': 'карточка под шахматной доской', 'bath-mirror': 'зеркало', 'attic-easel': 'картина на мольберте', 'study-desk': 'стол в кабинете', piano: 'пюпитр рояля' };
/** Действия «прочесть» у вещей с бумагами и «рассмотреть» у портретов. */
export const STORY_ACTS = [
  ...STORY_ITEMS.filter(s => byItem[s.id] || s.build === 'portrait').map(s => { const wall = WALL.has(s.build), n = [Math.sin(s.ry), 0, Math.cos(s.ry)], up = s.build === 'journal' ? 0.48 : 0.06;
    return { id: 'doc:' + s.id, kind: 'doc', item: s.id, zone: s.zone, at: wall ? s.at.map((v, i) => v + n[i] * 0.1) : [s.at[0], s.at[1] + up, s.at[2]], r: wall ? 0.45 : 0.35, on: s.build === 'portrait' ? 'Рассмотреть портрет' : s.build === 'mailbox' ? 'Открыть почтовый ящик' : 'Прочитать', wall, normal: n, portrait: s.build === 'portrait' ? PORTRAITS[s.k] : null }; }),
  { id: 'doc:piano', kind: 'doc', item: 'piano', zone: 'living', at: [PIANO.look[0], PIANO.look[1] + 0.4, PIANO.look[2]], r: 0.3, on: 'Взять листок с пюпитра', wall: false, normal: [0, 0, 1] },
  ...Object.entries(EXTRA).map(([id, [p, on, wall]]) => { const it = itemById(id), ry = it.ry || 0; return { id: 'doc:' + id, kind: 'doc', item: id, zone: it.zone, at: world(id, p), r: 0.35, on, wall: !!wall, normal: [Math.sin(ry), 0, Math.cos(ry)], finale: id === 'study-desk' || undefined }; }),
];
/** Ночные события: где происходят; зеркало — утром после любого из них. */
const EVENTS = [{ id: 'piano', zone: 'living' }, { id: 'typewriter', zone: 'study' }, { id: 'chess', zone: 'study' }, { id: 'scope', zone: 'attic' }, { id: 'tap', zone: 'kitchen' }, { id: 'mirror', zone: 'bath', morning: true }];
const where = item => { const s = STORY_ITEMS.find(q => q.id === item), z = s ? s.zone : (itemById(item) || { zone: 'living' }).zone; return `${zoneById[z].title.toLowerCase()}, ${s ? s.title.toLowerCase() : TITLES[item] || item}`; };
export function mountStory({ S, rig, $, el, store, games, sheet, engine, toast }) {
  const load = (k, d) => { try { return JSON.parse(store.get(k) || d); } catch { return JSON.parse(d); } };
  const came = Date.now(), found = new Set(load('found', '[]')), events = new Set(load('events', '[]')), visits = load('visits', '[]'), dreamt = load('dreamt', '[]'), nights = load('nights', '{}'); let done = load('finale', 'null'), cur = null;
  { const today = new Date().toDateString(); if (visits[visits.length - 1] !== today) { visits.push(today); store.set('visits', JSON.stringify(visits.slice(-60))); } }
  const save = () => store.set('found', JSON.stringify([...found]));
  const night = () => S.hour >= 20.5 || S.hour < 5.5;
  /** Можно ли сейчас прочесть бумагу. */
  const open = d => (d.after || []).every(a => found.has(a)) && (!d.need || found.size >= d.need) && (!d.visit || visits.length >= d.visit) && (!d.event || events.has(d.event)) && (!d.night || night()) && (!d.finale || !!done);
  function addDream(d) { if (!dreamt.some(q => q.id === d.id)) { dreamt.push({ id: d.id, lines: d.lines }); store.set('dreamt', JSON.stringify(dreamt)); renderList(); } }
  function show(d, list = null) {
    const h = HANDS[d.hand], p = $('paper'), body = fill(d.text, came, done).split(/\n\n+/);
    p.style.setProperty('--paper', h.paper); p.style.setProperty('--ink', h.ink); p.style.setProperty('--hand', h.font); p.style.setProperty('--size', h.size + 'px'); p.classList.toggle('typed', !!h.typed);
    $('paper-text').replaceChildren(...body.map(t => el('p', { textContent: t }))); $('paper-title').textContent = d.title; $('paper-who').textContent = `${h.name}${h.years ? ', ' + h.years : ''}`;
    const nav = $('paper-nav'); nav.replaceChildren(); if (list && list.length > 1) { const i = list.indexOf(d); nav.append(el('button', { textContent: '←', disabled: i <= 0, onclick: () => show(list[i - 1], list) }), el('span', { textContent: `${i + 1} из ${list.length}` }), el('button', { textContent: '→', disabled: i >= list.length - 1, onclick: () => show(list[i + 1], list) })); }
    p.hidden = false; p.scrollTop = 0; p.tabIndex = -1; p.focus({ preventScroll: true });
    if (!found.has(d.id)) { found.add(d.id); save(); store.set('lastNew', String(visits.length)); if (d.id === 'aureli-19' && !done) finale(); }
    cur = d; renderList();
  }
  /** Взять вещь: подойти, посмотреть и открыть лист. */
  function read(a) {
    const docs = byItem[a.item] || [];
    if (a.portrait) { const h = HANDS[a.portrait]; return note(`Овальный портрет в золочёной раме. Лицо в тени, как будто художник писал по памяти. На табличке: «${h.name}». Годы в доме: ${h.years}.`, a); }
    const avail = docs.filter(open), next = avail.find(d => !found.has(d.id)) || avail[avail.length - 1];
    if (!next) { const d = docs.find(q => q.night && !q.event); return note(d && !night() ? 'Журнал раскрыт на странице с пометкой «читать при звёздах». Сейчас слишком светло, чтобы читать то, что тут записано про небо.' : a.item === 'mailbox' ? 'Ящик пуст. Загляните завтра.' : 'Здесь пока ничего нет.', a); }
    approach(a); show(next, avail);
  }
  function approach(a) { const fy = floorOf(a.zone), at = a.at; let eye; if (a.wall) eye = [at[0] + a.normal[0] * 0.95, Math.max(at[1], fy + 1.45), at[2] + a.normal[2] * 0.95]; else { const d = [rig.pos[0] - at[0], rig.pos[2] - at[2]], l = Math.hypot(...d) || 1; eye = [at[0] + d[0] / l * 0.55, at[1] + 0.62, at[2] + d[1] / l * 0.55]; } games.enter('paper', { eye, look: at }, { fov: 50 }); }
  function note(t, a) { approach(a); $('paper-title').textContent = ''; $('paper-who').textContent = ''; $('paper-nav').replaceChildren(); $('paper-text').replaceChildren(el('p', { textContent: t })); const p = $('paper'); p.style.setProperty('--paper', '#2a221c'); p.style.setProperty('--ink', '#f3ead9'); p.style.setProperty('--hand', 'Cormorant, Georgia, serif'); p.style.setProperty('--size', '21px'); p.classList.remove('typed'); p.hidden = false; cur = null; }
  function close() { $('paper').hidden = true; cur = null; if (S.play === 'paper') games.leave(); }
  /** Финал: свет в кабинете, новая страница на столе, строка в книге хранителей. */
  function finale() { done = Date.now(); store.set('finale', String(done)); S.keepOn = new Set(['study']); engine().setLamp('study', true); toast('Где-то наверху щёлкнул выключатель. В кабинете зажёгся свет.'); renderList(); }
  /** Записная книжка: найденное по порядку, сны, подсказка через два дня без находок. */
  function renderList() {
    const box = $('found').querySelector('.body'), list = DOCS.filter(d => found.has(d.id)); $('b-found').textContent = `Найдено ${list.length}`; $('b-found').dataset.n = `✉ ${list.length}`; if ($('help-found')) $('help-found').textContent = `Записная книжка: найдено ${list.length}`;
    const stale = visits.length - +(store.get('lastNew') || 1) >= 2, hint = stale && DOCS.find(d => !found.has(d.id) && open(d) && d.item !== 'cellar-note');   // подвал не подсказывается: о нём говорит карта
    box.replaceChildren(el('p', { className: 'fine', textContent: `${list.length} из ${DOCS.length}. Бумаги хранителей лежат по всему дому; часть появляется не сразу — ночью, на другой день или после того, как прочитано прежнее.` }),
      el('ol', { className: 'docs' }, ...list.map(d => el('li', {}, el('button', { onclick: () => { sheet(null); show(d, list); }, textContent: d.title }), el('small', { textContent: HANDS[d.hand].name })))),
      ...(dreamt.length ? [el('h3', { textContent: 'Сны' }), el('ol', { className: 'docs' }, ...dreamt.map(q => el('li', {}, el('p', { className: 'fine', textContent: q.lines.join(' ') }))))] : []),
      ...(hint ? [el('p', { className: 'fine', textContent: `Подсказка: ${where(hint.item)}.` })] : []));
  }
  /** Ночное событие: одно за полсуток, когда посетитель провёл в комнате полминуты. */
  let stay = { zone: null, t: 0 };
  function tick(t) {
    const z = S.mode === 'visit' && !S.play ? S.zone : null; if (z !== stay.zone) stay = { zone: z, t }; if (!z || t - stay.t < 30000) return;
    const key = `${S.day}|${S.hour < 12 ? 'a' : 'b'}`, morning = S.hour >= 6 && S.hour < 9.5; if (nights[key]) return;
    const ev = EVENTS.find(q => q.zone === z && !events.has(q.id) && (q.morning ? morning && events.size > 0 : night())); if (!ev) return;
    nights[key] = ev.id; store.set('nights', JSON.stringify(nights)); events.add(ev.id); store.set('events', JSON.stringify([...events])); stay.t = t; play(ev.id); renderList();
  }
  function play(id) {
    if (id === 'piano') PRELUDE.slice(0, 2).flat().forEach((m, i) => setTimeout(() => { const n = noteOn(m, 0.45); if (n) setTimeout(() => n.stop(0.6), 900); }, i * 260));
    if (id === 'typewriter' || id === 'chess') for (let i = 0; i < (id === 'chess' ? 1 : 14); i++) setTimeout(() => click(1.1, 0.25), 400 + i * (110 + Math.random() * 90));
    if (id === 'tap') for (let i = 0; i < 6; i++) setTimeout(() => click(0.45, 0.2), i * 1700);
    if (id === 'scope') click(0.3, 0.15);
    if (id === 'mirror') toast('Зеркало в ванной запотело, хотя воду никто не включал.');
  }
  function mount() { if (done) S.keepOn = new Set(['study']); $('paper-close').onclick = close; $('paper-book').onclick = () => { close(); sheet('found'); }; renderList(); }
  return { read, close, mount, renderList, addDream, tick, play, get open() { return !!cur || !$('paper').hidden; }, found, events, get done() { return done; } };
}

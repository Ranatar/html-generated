// Бумаги хранителей: подойти к вещи, взять лист, прочесть; найденное — в записной книжке.
import { DOCS, HANDS, fill } from '../story/texts.js';
import { STORY_ITEMS } from '../rooms/story.js';
import { PIANO } from '../rooms/actions.js';
import { zoneById } from '../core/house.js';
import { floorOf } from '../build/index.js';
const byItem = {}; for (const d of DOCS) (byItem[d.item] = byItem[d.item] || []).push(d);
const WALL = new Set(['portrait', 'card', 'mailbox']);
const PORTRAITS = ['aureli', 'irena', 'hartley', 'nina', 'javier'];
/** Действия «прочесть» у вещей с бумагами и «рассмотреть» у портретов. */
export const STORY_ACTS = [
  ...STORY_ITEMS.filter(s => byItem[s.id] || s.build === 'portrait').map(s => { const wall = WALL.has(s.build), n = [Math.sin(s.ry), 0, Math.cos(s.ry)], up = s.build === 'journal' ? 0.48 : 0.06;
    return { id: 'doc:' + s.id, kind: 'doc', item: s.id, zone: s.zone, at: wall ? s.at.map((v, i) => v + n[i] * 0.1) : [s.at[0], s.at[1] + up, s.at[2]], r: wall ? 0.45 : 0.35, on: s.build === 'portrait' ? 'Рассмотреть портрет' : s.build === 'mailbox' ? 'Открыть почтовый ящик' : 'Прочитать', wall, normal: n, portrait: s.build === 'portrait' ? PORTRAITS[s.k] : null }; }),
  { id: 'doc:piano', kind: 'doc', item: 'piano', zone: 'living', at: [PIANO.look[0], PIANO.look[1] + 0.4, PIANO.look[2]], r: 0.3, on: 'Взять листок с пюпитра', wall: false, normal: [0, 0, 1] },
];
export function mountStory({ S, rig, $, el, store, now, games, refresh, sheet }) {
  const came = Date.now(), found = new Set((() => { try { return JSON.parse(store.get('found') || '[]'); } catch { return []; } })());
  const save = () => store.set('found', JSON.stringify([...found])); let cur = null;
  const visits = (() => { try { return JSON.parse(store.get('visits') || '[]'); } catch { return []; } })(); { const today = new Date().toDateString(); if (visits[visits.length - 1] !== today) { visits.push(today); store.set('visits', JSON.stringify(visits.slice(-60))); } }
  const night = () => S.hour >= 20.5 || S.hour < 5.5;
  /** Можно ли сейчас прочесть бумагу: прочитаны ли нужные прежде и подходит ли час. */
  const open = d => (d.after || []).every(a => found.has(a)) && (!d.night || night());
  function show(d) {
    const h = HANDS[d.hand], p = $('paper'), body = fill(d.text, came).split(/\n\n+/);
    p.style.setProperty('--paper', h.paper); p.style.setProperty('--ink', h.ink); p.style.setProperty('--hand', h.font); p.style.setProperty('--size', h.size + 'px'); p.classList.toggle('typed', !!h.typed);
    $('paper-text').replaceChildren(...body.map(t => el('p', { textContent: t }))); $('paper-title').textContent = d.title; $('paper-who').textContent = `${h.name}${h.years ? ', ' + h.years : ''}`;
    p.hidden = false; p.scrollTop = 0; p.tabIndex = -1; p.focus({ preventScroll: true }); if (!found.has(d.id)) { found.add(d.id); save(); store.set('lastNew', String(visits.length)); } cur = d; renderList();
  }
  /** Взять вещь: подойти, посмотреть и открыть лист. */
  function read(a) {
    const docs = byItem[a.item] || [];
    if (a.portrait) { const h = HANDS[a.portrait]; return note(`Овальный портрет в золочёной раме. На табличке: «${h.name}». ${h.years ? 'Годы в доме: ' + h.years + '.' : ''}`, a); }
    const avail = docs.filter(open), next = avail.find(d => !found.has(d.id)) || avail[avail.length - 1];
    if (!next) { const d = docs.find(q => q.night); return note(d ? 'Журнал раскрыт на странице с пометкой «только при звёздах». Сейчас слишком светло, чтобы читать то, что тут записано про небо.' : 'Здесь пока ничего нет.', a); }
    approach(a); show(next);
  }
  function approach(a) { const fy = floorOf(a.zone), at = a.at; let eye, look = at; if (a.wall) eye = [at[0] + a.normal[0] * 0.95, Math.max(at[1], fy + 1.45), at[2] + a.normal[2] * 0.95]; else { const d = [rig.pos[0] - at[0], rig.pos[2] - at[2]], l = Math.hypot(...d) || 1; eye = [at[0] + d[0] / l * 0.55, at[1] + 0.62, at[2] + d[1] / l * 0.55]; } games.enter('paper', { eye, look }, { fov: 50 }); }
  function note(t, a) { approach(a); $('paper-title').textContent = ''; $('paper-who').textContent = ''; $('paper-text').replaceChildren(el('p', { textContent: t })); const p = $('paper'); p.style.setProperty('--paper', '#2a221c'); p.style.setProperty('--ink', '#f3ead9'); p.style.setProperty('--hand', 'Cormorant, Georgia, serif'); p.style.setProperty('--size', '21px'); p.classList.remove('typed'); p.hidden = false; cur = null; }
  function close() { $('paper').hidden = true; cur = null; if (S.play === 'paper') games.leave(); }
  /** Записная книжка: найденное по порядку, со счётом и подсказкой. */
  function renderList() {
    const box = $('found').querySelector('.body'), list = DOCS.filter(d => found.has(d.id)); $('b-found').textContent = `Найдено ${list.length}`; $('b-found').dataset.n = `✉ ${list.length}`; if ($('help-found')) $('help-found').textContent = `Записная книжка: найдено ${list.length}`;
    const stale = visits.length - +(store.get('lastNew') || 1) >= 2, hint = stale && DOCS.find(d => !found.has(d.id) && (d.after || []).every(x => found.has(x))), where = hint && STORY_ITEMS.find(s => s.id === hint.item);
    box.replaceChildren(el('p', { className: 'fine', textContent: `${list.length} из ${DOCS.length}. Бумаги хранителей лежат по всему дому. Найденное остаётся здесь — его можно перечитать.` }),
      el('ol', { className: 'docs' }, ...list.map(d => el('li', {}, el('button', { onclick: () => { show(d); }, textContent: d.title }), el('small', { textContent: HANDS[d.hand].name })))),
      ...(hint && where ? [el('p', { className: 'fine', textContent: `Подсказка: загляните — ${zoneById[where.zone].title.toLowerCase()}, ${where.title.toLowerCase()}.` })] : []));
  }
  function mount() { $('paper-close').onclick = close; $('paper-book').onclick = () => { close(); sheet('found'); }; renderList(); }
  return { read, close, mount, renderList, get open() { return !!cur || !$('paper').hidden; }, found };
}

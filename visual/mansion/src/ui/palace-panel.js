// Панель дворца памяти: ввод списка, обход, проверка на обратном пути.
import { Palace, parseList } from '../core/palace.js';
import { zoneById } from '../core/house.js';
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
export function mountPalace({ box, loci, viewById, goTo, engine, rig, store, view }) {
  const P = new Palace(loci); let editing = false, extra = [];
  const draw = () => { engine.setPalace(P.items.map((it, i) => { const show = P.visible(i); return { at: it.locus.at, emblem: it.emblem[0], hue: it.hue, shown: show, current: i === P.index, label: show ? it.text : '?' }; })); rig.dirty = true; };
  const visit = () => { const c = P.current; if (!c) return; if (P.phase === 'placed') c.seen = true; const v = viewById[c.locus.view]; draw(); const s = view(); if (s.view === v.id && !s.target && s.mode === 'visit') rig.turn(c.locus.at, performance.now()); else goTo(v.id, c.locus.at); render(); };
  /** Пойти к месту номер i — из списка или нажатием на знак в доме. */
  const pick = i => { if (i < 0 || i >= P.items.length) return; P.index = i; visit(); };
  const place = texts => { extra = P.place(texts); editing = false; store.set('palace', P.save()); draw(); render(); };
  const where = i => `${zoneById[i.locus.zone].title}, ${i.locus.title.toLowerCase()}`;
  const list = () => { const o = el('ol', { className: 'loci' }); P.items.forEach((it, i) => { const show = P.visible(i), li = el('li', { className: (i === P.index ? 'now ' : '') + (P.phase === 'recall' ? it.state : '') }, el('button', { onclick: () => pick(i), title: 'Пойти к этому месту' }, el('span', { textContent: i + 1 }), el('div', {}, el('b', { textContent: show ? it.text : '…' }), el('small', { textContent: where(it) + (show && P.phase === 'placed' ? ` — ${it.emblem[1]}` : '') })))); o.append(li); }); return o; };
  const acts = (...b) => el('div', { className: 'acts' }, ...b.filter(Boolean)), btn = (t, f, c = '') => el('button', { textContent: t, onclick: f, className: c });
  function render() { paint(); box.scrollTop = 0; }
  function paint() {
    box.replaceChildren();
    if (P.phase === 'empty' || editing) {
      const t = el('textarea', { value: P.items.map(i => i.text).join('\n'), placeholder: 'Например:\nпозвонить в архив\nхлеб\nписьмо Марку\nбилеты на четверг' }); t.setAttribute('aria-label', 'Список, по одному пункту на строку');
      const ol = el('ol', { className: 'steps' }); for (const q of ['Впишите, что хотите запомнить: дела, покупки, тезисы доклада, имена.', `Дом разложит пункты по местам в порядке прогулки, всего мест ${P.capacity}.`, 'Обойдите места. У каждого свяжите пункт с предметом рядом в одну нелепую картину: ёлка торчит из фонтана.', 'Пройдите обратно и вспомните. Места напомнят картины, а картины — список.']) ol.append(el('li', { textContent: q }));
      box.append(el('p', { textContent: 'Старый приём ораторов: легче запомнить путь по дому, чем список.' }), ol, t, acts(btn('Разложить по дому', () => { const l = parseList(t.value); if (l.length) { place(l); visit(); } }, 'primary'), P.items.length ? btn('Отмена', () => { editing = false; render(); }) : btn('Подставить пример', () => { t.value = 'позвонить в архив\nхлеб\nписьмо Марку\nбилеты на четверг\nлампочка в прихожую\nдочитать Спинозу'; t.focus(); })));
      return;
    }
    const c = P.current;
    if (P.phase === 'placed') {
      box.append(el('p', { innerHTML: '' }, el('b', { textContent: c.text }), ` — ${where(c)}. Знак места: ${c.emblem[1]}. Свяжите их в одну яркую, пусть нелепую картину и идите дальше.`), el('p', { className: 'fine', textContent: 'Нажмите любой пункт ниже или знак в доме, чтобы пойти к нему.' }));
      if (extra.length) box.append(el('p', { className: 'fine', textContent: `Не поместилось: ${extra.join(', ')}. Мест прибавится, когда будут обставлены остальные комнаты.` }));
      box.append(acts(btn('Назад', () => { if (P.step(-1)) visit(); }), P.index < P.items.length - 1 ? btn('Следующее место', () => { if (P.step(1)) visit(); }, 'primary') : null, btn('Проверить себя', () => { P.recall(-1); visit(); }, P.index === P.items.length - 1 ? 'primary' : ''), btn('Изменить список', () => { editing = true; render(); }), btn('Убрать всё', () => { place([]); })), list());
      return;
    }
    if (P.finished) { box.append(el('p', {}, el('b', { textContent: `Вспомнено ${P.score} из ${P.items.length}.` }), P.score === P.items.length ? ' Дом держит весь список.' : ' Вернитесь к местам, которые промолчали, и сделайте их картины резче.'), acts(btn('Пройти места заново', () => { P.phase = 'placed'; P.index = 0; visit(); }, 'primary'), btn('Проверить в прямом порядке', () => { P.recall(1); visit(); })), list()); return; }
    if (c.state === 'hidden') {
      const i = el('input', { type: 'text', autocomplete: 'off' }); i.setAttribute('aria-label', 'Что лежало на этом месте'); const go = () => { if (!i.value.trim()) return; P.answer(i.value); draw(); render(); };
      i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } }; box.append(el('p', { textContent: `${where(c)}. Что здесь лежало?` }), i, acts(btn('Ответить', go, 'primary'), btn('Показать', () => { P.reveal(); draw(); render(); })), list());
    } else box.append(el('p', {}, c.state === 'right' ? 'Верно: ' : 'Здесь было: ', el('b', { textContent: c.text })), acts(btn('Дальше', () => { if (P.step(1)) visit(); }, 'primary')), list());
  }
  const saved = Palace.texts(store.get('palace')); if (saved.length) place(saved); else render();
  return { P, pick, fill: t => { const l = parseList(t); if (l.length) { place(l); visit(); } }, place: t => place(parseList(t)), visit, render, draw };
}

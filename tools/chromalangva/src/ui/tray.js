// Лоток: слова по категориям (корням), каждое — живой образчик; местоимения, числа, особые поля.
// Щелчок — заменить выбранное поле или добавить; перетаскивание — на лист.
import { ALL } from '../core/lexicon.js';
import { ROOTS } from '../data/phonology.js';
import { lemma } from '../core/gloss.js';
import { swatch } from './swatch.js';

const PRON = [['i', 'я'], ['you', 'ты'], ['we', 'мы (с тобой)'], ['wex', 'мы (без тебя)']];

export function createTray(host, hooks) {
  host.innerHTML = '';
  const search = document.createElement('input');
  search.type = 'search'; search.placeholder = 'найти слово или смысл…'; search.id = 'traySearch'; search.autocomplete = 'off';
  const list = document.createElement('div');
  list.className = 'tray-list';
  host.append(search, list);

  const chip = (item, label, title, swText) => {
    const b = document.createElement('div');
    b.className = 'chip'; b.draggable = true; b.title = title || '';
    b.dataset.item = JSON.stringify(item);
    b.append(swatch(swText || item.id, 22));
    const s = document.createElement('span'); s.textContent = label; b.append(s);
    b.addEventListener('click', () => hooks.pick(item));
    b.addEventListener('dragstart', (ev) => { hooks.dragStart(item); ev.dataTransfer.setData('text/plain', item.id || ''); ev.dataTransfer.effectAllowed = 'copy'; });
    b.addEventListener('dragend', () => hooks.dragEnd());
    return b;
  };
  const group = (title, chips, cls) => {
    const g = document.createElement('div'); g.className = 'tray-group ' + (cls || '');
    const h = document.createElement('h4'); h.textContent = title; g.append(h);
    const c = document.createElement('div'); c.className = 'chips'; c.append(...chips); g.append(c);
    return g;
  };

  function render(q) {
    list.innerHTML = '';
    const ql = (q || '').trim().toLowerCase();
    const hit = (w) => !ql || w.id.includes(ql) || w.ru.toLowerCase().includes(ql);
    for (const r of ROOTS) {
      const ws = ALL.filter((w) => w.body.root === r.id && !w.derived && hit(w));
      if (!ws.length) continue;
      list.append(group(`${r.name} — ${r.cat}`, ws.map((w) => chip({ id: w.id }, lemma(w).replace(/\./g, ' '), `${w.id} · ${w.f}\n${w.why || ''}`))));
    }
    const der = ALL.filter((w) => w.derived && hit(w));
    if (der.length) list.append(group('производные', der.map((w) => chip({ id: w.id }, lemma(w).replace(/\./g, ' '), `${w.id} = ${w.f}`))));
    if (!ql || 'я ты мы местоимение'.includes(ql)) list.append(group('местоимения', PRON.map(([id, ru]) => chip({ id }, ru, id))));
    if (!ql) {
      const num = document.createElement('div'); num.className = 'chips special';
      const inp = document.createElement('input'); inp.type = 'number'; inp.min = 0; inp.value = 3; inp.className = 'num'; inp.title = 'число';
      const nchip = () => chip({ id: String(Math.max(0, Math.floor(+inp.value || 0))) }, 'число', 'число: пробоины фигурным числом', String(Math.max(0, Math.floor(+inp.value || 0))));
      let nc = nchip();
      inp.addEventListener('input', () => { const n2 = nchip(); nc.replaceWith(n2); nc = n2; });
      num.append(inp, nc, chip({ id: '_' }, 'пустое — что?', 'содержательный вопрос: спрашиваемое место'));
      const car = document.createElement('input'); car.type = 'text'; car.value = 'Вена'; car.className = 'car'; car.title = 'надпись носителя';
      const lab = document.createElement('select'); lab.className = 'car-l';
      for (const [v, t] of [['place', 'место'], ['being', 'лицо'], ['thing', 'вещь']]) { const o = document.createElement('option'); o.value = v; o.textContent = t; lab.append(o); }
      const cchip = () => chip({ id: `"${car.value.replace(/"/g, '')}"@${lab.value}` }, 'носитель', 'имя собственное: надпись в белой рамке', `"${car.value.replace(/"/g, '') || '…'}"@${lab.value}`);
      let cc = cchip();
      const upd = () => { const c2 = cchip(); cc.replaceWith(c2); cc = c2; };
      car.addEventListener('input', upd); lab.addEventListener('change', upd);
      num.append(car, lab, cc);
      const sw = ROOTS.map((r) => chip({ id: '=' + r.id }, '', `образчик цвета: ${r.name}`, '=' + r.id));
      list.append(group('число, вопрос, имя, образчик', [num, ...sw]));
    }
  }
  search.addEventListener('input', () => render(search.value));
  render('');
  return { render };
}

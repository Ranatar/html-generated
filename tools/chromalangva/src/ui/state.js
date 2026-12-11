// Состояние холста: запись (единственное хранение), выбор, история, настройки вида.
// Запись уходит в адрес страницы (#t=…): ссылка и есть сохранение.
import { parse, serialize } from '../core/index.js';

export const state = {
  text: '_',
  sel: null,            // адрес выбранного поля или { seam: i }
  past: [], future: [],
  schema: true,         // подписи схемы поверх листа
  motion: true,         // подвижные формы
  theme: 'night',       // письмо: night (цвет), engraving (гравюра), ink, pencil (скоропись)
  view: 'sheet',        // вид: sheet (лист), h (лента строками), v (лента столбцами-бустрофедоном)
  listeners: [],
};

const MAX = 300;
export function onChange(fn) { state.listeners.push(fn); }
function emit(why) { for (const fn of state.listeners) fn(why); }

// Новая запись: в историю, в адрес, всем слушателям
export function commit(text, opt = {}) {
  if (text === state.text && opt.sel === undefined) return;
  if (text !== state.text && !opt.noHistory) {
    state.past.push({ text: state.text, sel: state.sel });
    if (state.past.length > MAX) state.past.shift();
    state.future.length = 0;
  }
  state.text = text;
  if (opt.sel !== undefined) state.sel = opt.sel;
  if (!opt.noHash) writeHash();
  emit(opt.why || 'edit');
}

// Правка дерева: функция получает свежее дерево, меняет его и может вернуть новый выбор
export function edit(fn) {
  const tree = parse(state.text);
  const sel = fn(tree);
  commit(serialize(tree), { sel: sel === undefined ? state.sel : sel });
}

export function select(sel) { state.sel = sel; emit('select'); }
export function undo() {
  if (!state.past.length) return;
  state.future.push({ text: state.text, sel: state.sel });
  const p = state.past.pop();
  state.text = p.text; state.sel = p.sel;
  writeHash(); emit('undo');
}
export function redo() {
  if (!state.future.length) return;
  state.past.push({ text: state.text, sel: state.sel });
  const p = state.future.pop();
  state.text = p.text; state.sel = p.sel;
  writeHash(); emit('redo');
}
export function setView(key, val) { state[key] = val; emit('view'); }

// ── адрес страницы ──
let timer = null;
function writeHash() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    const h = '#t=' + encodeURIComponent(state.text);
    if (location.hash !== h) history.replaceState(null, '', h);
  }, 120);
}
export function readHash() {
  const m = /^#t=(.*)$/s.exec(location.hash);
  if (!m) return null;
  try { return decodeURIComponent(m[1]); } catch (e) { return null; }
}

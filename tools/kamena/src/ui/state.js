// Состояние верстака: текущее дерево, выбор, история правок, свет и тема.
// Каноническая форма изделия — его нотация; она же уходит в адрес страницы.

import { parse, serialize } from '../core/index.js';

export const state = {
  ast: null,
  selected: null,
  light: 'day',
  theme: 'night',
  trans: {},            // свои переводы по редакциям: каноническая нотация → текст
  trPrev: null,          // перевод прежней редакции, если у новой своего нет
  note: null,            // пояснение к загруженному образцу (например, черновик герба)
  past: [], future: [],
  listeners: [],
};

const MAX_HISTORY = 200;

export function onChange(fn) { state.listeners.push(fn); }
function emit(reason) { for (const fn of state.listeners) fn(reason); }

export function commit(ast, opts = {}) {
  if (!ast) return;
  // перевод привязан к редакции изделия: при правке он не «прилипает» к новому смыслу
  if (state.ast) {
    const oldKey = serialize(state.ast), newKey = serialize(ast);
    if (oldKey !== newKey) {
      if (state.trans[oldKey] && !state.trans[newKey]) state.trPrev = state.trans[oldKey];
      else if (state.trans[newKey]) state.trPrev = null;
    }
  }
  if (state.ast && !opts.noHistory) {
    state.past.push(serialize(state.ast));
    if (state.past.length > MAX_HISTORY) state.past.shift();
    state.future.length = 0;
  }
  state.ast = ast;
  if (opts.select !== undefined) state.selected = opts.select;
  if (opts.note !== undefined) state.note = opts.note;
  writeHash();
  emit(opts.reason || 'edit');
}

export function loadText(text, opts = {}) {
  const r = parse(text);
  if (!r.ast) return r.errors;
  commit(r.ast, Object.assign({ select: null }, opts));
  return null;
}

export function undo() {
  if (!state.past.length) return;
  state.future.push(serialize(state.ast));
  state.ast = parse(state.past.pop()).ast;
  state.selected = null;
  writeHash(); emit('undo');
}
export function redo() {
  if (!state.future.length) return;
  state.past.push(serialize(state.ast));
  state.ast = parse(state.future.pop()).ast;
  state.selected = null;
  writeHash(); emit('redo');
}

export function select(id) { state.selected = id; emit('select'); }
export function setLight(l) { state.light = l; savePref('light', l); emit('light'); }
export function setTheme(t) { state.theme = t; savePref('theme', t); emit('theme'); }
export function currentTr() { return state.ast ? (state.trans[serialize(state.ast)] || '') : ''; }
export function setUserTr(t, ast = state.ast) {
  if (!ast) return;
  const k = serialize(ast);
  if (t) state.trans[k] = t; else delete state.trans[k];
  if (t) state.trPrev = null;
  writeHash();
}

// ── адрес страницы ──
let hashTimer = null;
function writeHash() {
  clearTimeout(hashTimer);
  hashTimer = setTimeout(() => {
    if (!state.ast) return;
    let h = 'n=' + encodeURIComponent(serialize(state.ast));
    const tr = state.trans[serialize(state.ast)];
    if (tr) h += '&tr=' + encodeURIComponent(tr);
    try { history.replaceState(null, '', '#' + h); } catch (e) { location.hash = h; }
  }, 250);
}

export function readHash() {
  const h = decodeURIComponent((location.hash || '').slice(1).replace(/\+/g, '%20'));
  if (!h) return null;
  const out = { text: null, tr: '' };
  if (h.startsWith('n=') || h.includes('&tr=')) {
    const raw = (location.hash || '').slice(1);
    for (const part of raw.split('&')) {
      const [k, ...v] = part.split('=');
      const val = decodeURIComponent(v.join('='));
      if (k === 'n') out.text = val;
      if (k === 'tr') out.tr = val;
    }
  } else out.text = h;
  return out;
}

// ── настройки браузера (только удобство) ──
export function loadPref(k, d) { try { const v = localStorage.getItem('kamena.' + k); return v == null ? d : v; } catch (e) { return d; } }
function savePref(k, v) { try { localStorage.setItem('kamena.' + k, v); } catch (e) { /* хранилище недоступно — не страшно */ } }

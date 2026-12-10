// Состояние страницы: досье, выбор, свои логики; адрес страницы — сохранение.
import { parseDossier, serializeDossier, newId } from '../core/dossier.js';
import { parseFormula, show, FormulaError } from '../core/formula.js';
import { CASES } from '../data/cases.js';
import { DEFAULT_LOGICS } from '../core/analyze.js';
import { enc64, dec64 } from './dom.js';

export const S = {
  d: null,
  sel: { query: null, logic: 'LP' },
  view: 'lattice',
  modelIdx: 0,
  latticeSource: 'models', // models | counter
  logics: DEFAULT_LOGICS.slice(),
  userSpecs: [],
  analysis: null,
  theme: 'night',
  past: [], future: [],
  tab: 'dossier',
  restoring: false, // фокус возвращается после перерисовки — это не новая правка
};

const listeners = new Set();
export function onChange(fn) { listeners.add(fn); }
export function emit(kind = 'all') { for (const fn of listeners) fn(kind); }

export function loadText(text, opts = {}) {
  const d = parseDossier(text);
  if (!opts.keepHistory && S.d) pushHistory();
  S.d = d;
  S.logics = (d.logics && d.logics.length ? d.logics : DEFAULT_LOGICS).slice();
  for (const u of S.userSpecs) if (!S.logics.includes(u.id) && opts.keepUser) S.logics.push(u.id);
  S.sel.query = d.queries.length ? d.queries[0].id : null;
  if (!S.logics.includes(S.sel.logic)) S.sel.logic = S.logics.includes('LP') ? 'LP' : S.logics[0];
  if (d.mode === 'chunks') S.sel.logic = 'CP';
  else if (d.mode === 'witnesses') S.sel.logic = 'BEL';
  else if (S.sel.logic === 'CP' || S.sel.logic === 'DISC' || S.sel.logic === 'BEL') S.sel.logic = S.logics.includes('LP') ? 'LP' : S.logics[0];
  S.modelIdx = 0;
  S.latticeSource = 'models';
  if (d.mode === 'chunks') S.view = 'chunks';
  else if (d.mode === 'witnesses') S.view = 'witness';
  else if (S.view === 'chunks' || S.view === 'witness') S.view = 'lattice';
  return d;
}

export function currentText() {
  const d = { ...S.d, logics: sameAsDefault(S.logics) ? null : S.logics };
  return serializeDossier(d);
}
function sameAsDefault(list) { return list.length === DEFAULT_LOGICS.length && list.every((x, i) => x === DEFAULT_LOGICS[i]); }

export function pushHistory() {
  if (!S.d || S.restoring) return;
  const t = currentText();
  if (S.past[S.past.length - 1] !== t) S.past.push(t);
  if (S.past.length > 80) S.past.shift();
  S.future = [];
}
export function undo() {
  if (!S.past.length) return false;
  S.future.push(currentText());
  const t = S.past.pop();
  loadText(t, { keepHistory: true });
  return true;
}
export function redo() {
  if (!S.future.length) return false;
  S.past.push(currentText());
  loadText(S.future.pop(), { keepHistory: true });
  return true;
}

// ── правка ──
export function setSrc(item, src) {
  item.src = src;
  try { item.formula = parseFormula(src); item.err = null; } catch (e) {
    if (e instanceof FormulaError) { item.formula = null; item.err = { msg: e.message, pos: e.pos }; } else throw e;
  }
}
export function addStatement(src, extra = {}) {
  pushHistory();
  const st = { id: newId(), src: '', formula: null, text: '', role: 'axiom', ...extra };
  setSrc(st, src);
  S.d.statements.push(st);
  return st;
}
export function addQuery(src) {
  pushHistory();
  const q = { id: newId(), src: '', formula: null, text: '' };
  setSrc(q, src);
  S.d.queries.push(q);
  S.sel.query = q.id;
  return q;
}

// ── адрес ──
export function saveHash() {
  const parts = ['d=' + enc64(currentText())];
  if (S.userSpecs.length) parts.push('u=' + enc64(JSON.stringify(S.userSpecs)));
  const h = '#' + parts.join('&');
  if (location.hash !== h) history.replaceState(null, '', h);
}
export function loadHash() {
  const m = /[#&]u=([^&]+)/.exec(location.hash);
  if (m) { try { S.userSpecs = JSON.parse(dec64(m[1])); } catch (e) { S.userSpecs = []; } }
  const d = /[#&]d=([^&]+)/.exec(location.hash);
  if (d) { try { loadText(dec64(d[1]), { keepHistory: true, keepUser: true }); return true; } catch (e) { /* испорчен */ } }
  const c = /[#&]case=([^&]+)/.exec(location.hash);
  if (c) { const cs = CASES.find((x) => x.id === c[1]); if (cs) { loadText(cs.text, { keepHistory: true }); return true; } }
  return false;
}

export function shareLink() {
  saveHash();
  return location.href;
}

export { show };

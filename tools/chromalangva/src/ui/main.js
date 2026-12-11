// «Хромалангва — холст»: сборка страницы. Три колонки — лоток и инспектор, лист, паспорт.
import { processText, parse, serialize } from '../core/index.js';
import * as E from '../core/edit.js';
import { lookup } from '../core/lexicon.js';
import { state, onChange, commit, edit, select, undo, redo, setView, readHash } from './state.js';
import { createSheetView } from './sheet-view.js';
import { createTray } from './tray.js';
import { renderInspector } from './inspector.js';
import { createPassport } from './passport.js';
import { SAMPLES } from '../data/texts.js';
import { renderDict, renderDeriv, renderSamples, renderNeutral, renderEyes } from './modes.js';
import { renderDialects, renderRiddles } from './modes2.js';
import { renderGrammar } from './grammar.js';
import { renderIntro } from './intro.js';
import { SPEC_URL } from '../data/intro.js';
import { exportPng, schemaSvg, exportWebm } from './export.js';
import { solvesDraw } from '../core/riddles.js';
import { isLight } from '../render/canvas/field.js';

const $ = (id) => document.getElementById(id);
let P = null;              // обработанная запись
let dragItem = null;       // что тащат из лотка

// ── правки ──
const act = {
  gram: (addr, cat, val) => edit((t) => { E.setGram(t, addr, cat, val); return addr; }),
  deriv: (addr, d) => edit((t) => { E.toggleDeriv(t, addr, d); return addr; }),
  dep: (addr, patch) => edit((t) => { E.setDep(t, addr, patch); return addr; }),
  wrap: (addr) => edit((t) => E.wrapClause(t, addr)),
  unwrap: (addr) => edit((t) => E.unwrapClause(t, addr)),
  ops: (addr, ops) => edit((t) => { E.setOps(t, addr, ops); return addr; }),
  expr: (line, mag) => edit((t) => { E.setExpr(t, line, mag); }),
  seam: (i, c) => edit((t) => { E.setSeam(t, i, c); return { seam: i }; }),
  frame: (patch) => edit((t) => { E.setFrame(t, patch); }),
  remove: (addr) => edit((t) => { E.remove(t, addr); return null; }),
  contact: (addr, target) => edit((t) => E.makeContact(t, addr, target)),
  coordinate: (line) => edit((t) => E.addCoordinate(t, line, E.newField({ kind: 'gap' }))),
  newline: () => edit((t) => E.addLine(t, E.newField({ kind: 'gap' }))),
};

// Поле из записи одного поля (слово, формула, производное, с признаками)
function fieldFrom(item) {
  if (!item.text) return E.fieldOf(item.id);
  const h = parse(item.text).lines[0].clauses[0].head;
  h.deps = [];
  return h;
}

// Слово из лотка: на поле — заменить; рядом с головой — зависимым по стороне; на шов — союз; в пустоту — новая строка
function place(item, tg) {
  const w = lookup(item.id);
  const root = w ? w.body.root : null;
  edit((t) => {
    if (tg.kind === 'onto') {
      const e = E.find(t, tg.addr);
      // отношение на зависимое поле садится на его связку
      if (root === 'orn' && e && e.dep) { E.setDep(t, tg.addr, { rel: item.id }); return tg.addr; }
      if (item.text) { const f = fieldFrom(item); E.setLex(t, tg.addr, f.lex); e.node.deriv = f.deriv; Object.assign(e.node.gram, f.gram); return tg.addr; }
      E.setLex(t, tg.addr, E.lexOf(item.id));
      return tg.addr;
    }
    if (tg.kind === 'seam') { if (root === 'orn') E.setSeam(t, tg.index, item.id); return { seam: tg.index }; }
    if (tg.kind === 'dep') {
      // процесс в определительное — придаточное; на пустом ядре — заменить
      const clause = tg.role === 'rel' || (root === 'red' && tg.role === 'caus');
      const head = E.find(t, tg.addr);
      if (head && head.node.lex.kind === 'gap' && head.core && !head.node.deps.length && !clause) { E.setLex(t, tg.addr, fieldFrom(item).lex); return tg.addr; }
      return E.addDep(t, tg.addr, tg.role, fieldFrom(item), { clause });
    }
    // новая строка (или первое слово)
    const w0 = E.walk(t);
    if (w0.length === 1 && w0[0].node.lex.kind === 'gap') { const f = fieldFrom(item); t.lines[0].clauses[0].head = f; return '0.0'; }
    return E.addLine(t, fieldFrom(item));
  });
}

// Щелчок в лотке: заменить выбранное поле; без выбора — пустое ядро или зависимый по умолчанию
function pick(item) {
  const sel = state.sel;
  if (typeof sel === 'string') return place(item, { kind: 'onto', addr: sel });
  if (sel && sel.seam != null) return place(item, { kind: 'seam', index: sel.seam });
  const t = parse(state.text);
  const w0 = E.walk(t);
  const gap = w0.find((e) => e.node.lex.kind === 'gap');
  if (gap) return place(item, { kind: 'onto', addr: gap.addr });
  const w = item.text ? null : lookup(item.id);
  const core = w0.find((e) => e.core && !e.embedded);
  const root = w ? w.body.root : 'blu';
  const role = { blu: core.node.deps.some((d) => d.role === 'ag') ? 'pt' : 'ag', yel: 'mod', grn: 'circ', vio: 'circ', cyn: 'pt', mag: 'mod', orn: 'circ', red: 'pt' }[root] || 'pt';
  place(item, { kind: 'dep', addr: core.addr, role, core: true });
}

// Перенос поля мышью: в чужой сектор — новая роль; к другой голове — переподчинение
function moveField(addr, tg) {
  if (tg.kind !== 'dep') return;
  const sheet = window.__chroma.sheet;
  edit((t) => {
    const d = E.depEntry(t, addr);
    if (!d) return addr;
    if (d.ownerAddr === tg.addr) {
      if (d.dep.role === tg.role) {
        // внутри сектора: порядок в веере — по углу (по часовой стрелке)
        const sibs = d.owner.deps.map((x, k) => ({ x, k })).filter((o) => o.x.role === tg.role && o.k !== d.index);
        if (!sibs.length || tg.angle == null) return addr;
        const { L: Lt, R: Rt } = sheet.layoutInfo();
        const head = Lt.fields[Rt.fields.find((f) => E.addrOfNode(t, f.node) === tg.addr)?.id];
        if (!head) return addr;
        const angOf = (o) => { const f = Rt.fields.find((ff) => ff.node === (o.x.item.type === 'clause' ? o.x.item.head : o.x.item)); const q = f && Lt.fields[f.id]; return q ? Math.atan2(q.y - head.y, q.x - head.x) : 0; };
        const rel = (a) => Math.atan2(Math.sin(a - tg.axis), Math.cos(a - tg.axis));
        const before = sibs.filter((o) => rel(angOf(o)) < rel(tg.angle)).length;
        const firstIdx = Math.min(...sibs.map((o) => o.k), d.index);
        return E.moveDep(t, addr, firstIdx + before);
      }
      if (tg.role === 'rel' && d.dep.item.type !== 'clause') { E.setDep(t, addr, { role: 'rel' }); return E.wrapClause(t, addr); }
      E.setDep(t, addr, { role: tg.role });
      return addr;
    }
    return E.reparent(t, addr, tg.addr, tg.role);
  });
}

// Щелчок по связке: растяжка ↔ мостик; у вложения — по кругу регистров
function cycleLink(addr) {
  if (!addr) return;
  edit((t) => {
    const d = E.depEntry(t, addr);
    if (!d) return addr;
    if (d.dep.item.type === 'clause') {
      const R = [null, 'say', 'think', 'aside', 'eg'];
      E.setDep(t, addr, { register: R[(R.indexOf(d.dep.register || null) + 1) % R.length] });
    } else E.setDep(t, addr, { link: d.dep.link === 'bridge' ? 'stretch' : 'bridge' });
    return addr;
  });
}

// ── страница ──
function boot() {
  const sheet = createSheetView($('board'), {
    motion: () => state.motion, schema: () => state.schema, selected: () => state.sel, theme: () => state.theme, view: () => state.view,
    select: (a) => select(a), dragging: () => dragItem,
    drop: (item, tg) => place(item, tg), moveField, cycleLink,
  });
  createTray($('tray'), { pick, dragStart: (it) => { dragItem = it; }, dragEnd: () => { dragItem = null; } });
  const passport = createPassport($('passport'), {
    typed: (txt) => {
      const r = processText(txt);
      if (r.errors.length) { passport.error(r.errors.join('; ')); return; }
      commit(r.canonical, { sel: null, why: 'typed' });
    },
    undo, redo,
    png: () => exportPng(P.realized, { theme: state.theme, layout: sheet.layoutInfo().opt }),
    svg: () => schemaSvg(P.realized, { theme: state.theme, layout: sheet.layoutInfo().opt }),
    webm: () => exportWebm(P.realized, { theme: state.theme, layout: sheet.layoutInfo().opt }).catch((e) => passport.error(e.message)),
    layout: () => sheet.layoutInfo().L,
    focusField: (id) => { const f = P.realized.fields.find((x) => x.id === id); const e = f && E.walk(P.tree).find((x) => x.node === f.node); if (e) select(e.addr); },
  });

  // образцы и вид
  const ss = $('samples');
  for (const s of SAMPLES) { const o = document.createElement('option'); o.value = s.id; o.textContent = (s.title || s.id); ss.append(o); }
  ss.onchange = () => { const s = SAMPLES.find((x) => x.id === ss.value); if (s) commit(processText(s.text).canonical, { sel: null, why: 'load' }); ss.value = ''; };
  $('clearBtn').onclick = () => commit('_', { sel: '0.0', why: 'load' });
  const tog = (id, key) => { const b = $(id); b.setAttribute('aria-pressed', String(state[key])); b.onclick = () => { setView(key, !state[key]); b.setAttribute('aria-pressed', String(state[key])); }; };
  tog('schemaBtn', 'schema'); tog('motionBtn', 'motion');
  $('specLink').href = SPEC_URL;
  $('helpBtn').onclick = () => $('help').toggleAttribute('hidden');
  const THEMES = ['night', 'engraving', 'ink', 'pencil'];
  const applyTheme = () => {
    // светлая страница — у гравюры и скорописи
    document.body.classList.toggle('theme-engraving', isLight(state.theme));
    document.body.classList.toggle('theme-night', !isLight(state.theme));
    document.body.dataset.theme = state.theme;
    $('themeSel').value = state.theme;
    try { localStorage.setItem('chromalangva.theme', state.theme); } catch (e) { /* без памяти */ }
  };
  try { const t = localStorage.getItem('chromalangva.theme'); if (THEMES.includes(t)) state.theme = t; } catch (e) { /* без памяти */ }
  try { const v = localStorage.getItem('chromalangva.view'); if (['sheet', 'h', 'v'].includes(v)) state.view = v; } catch (e) { /* без памяти */ }
  applyTheme();
  $('themeSel').onchange = () => { state.theme = $('themeSel').value; applyTheme(); createTray($('tray'), { pick, dragStart: (it) => { dragItem = it; }, dragEnd: () => { dragItem = null; } }); setView('theme', state.theme); if (mode !== 'canvas') setMode(mode); };
  $('viewSel').value = state.view;
  $('viewSel').onchange = () => { try { localStorage.setItem('chromalangva.view', $('viewSel').value); } catch (e) { /* без памяти */ } setView('view', $('viewSel').value); };

  // ── режимы ──
  let mode = 'canvas';
  const MODE_EL = { about: 'about', canvas: 'canvas', grammar: 'grammar', dict: 'dict', deriv: 'deriv', samples: 'samplesMode', neutral: 'neutral', eyes: 'eyes', dialects: 'dialects', riddles: 'riddles' };
  let riddle = null;
  const mctx = (extra = {}) => ({
    text: state.text, ...extra,
    toCanvas: (x, isText) => { setMode('canvas'); if (isText) commit(processText(x).canonical, { sel: null, why: 'load' }); else pick(/^[a-z_]+$/.test(x) ? { id: x } : { id: x, text: x }); },
    toDeriv: (id) => setMode('deriv', { word: id }),
    toDict: (ids) => setMode('dict', { only: ids }),
    toEyes: (text) => { commit(processText(text).canonical, { sel: null, why: 'load' }); setMode('eyes'); },
    setMode: (m) => setMode(m),
    startDraw: (r) => { riddle = r; setMode('canvas'); commit('_', { sel: '0.0', why: 'load' }); },
  });
  function setMode(m, extra) {
    mode = m;
    for (const b of document.querySelectorAll('.tabs button')) b.setAttribute('aria-selected', String(b.dataset.mode === m));
    for (const [k, id] of Object.entries(MODE_EL)) $(id).hidden = k !== m;
    const c = mctx(extra);
    if (m === 'about') renderIntro($('about'), c);
    if (m === 'grammar') { renderGrammar($('grammar'), c); if (extra && extra.section) { const t = document.getElementById('g-' + extra.section); if (t) t.scrollIntoView(); } }
    if (m === 'dict') renderDict($('dict'), c);
    if (m === 'deriv') renderDeriv($('deriv'), c);
    if (m === 'samples') renderSamples($('samplesMode'), c);
    if (m === 'neutral') renderNeutral($('neutral'), c);
    if (m === 'eyes') renderEyes($('eyes'), c);
    if (m === 'dialects') renderDialects($('dialects'), c);
    if (m === 'riddles') renderRiddles($('riddles'), c);
    if (m === 'canvas') { sheet.refit(); sheet.draw(); }
  }
  for (const b of document.querySelectorAll('.tabs button')) b.onclick = () => setMode(b.dataset.mode);

  function refresh(why) {
    P = processText(state.text);
    if (P.errors.length) { passport.error(P.errors.join('; ')); return; }
    if (why !== 'select' && why !== 'view') sheet.update(P);
    else sheet.draw();
    if (why === 'view') renderInspector($('inspector'), { text: state.text, sel: state.sel, act });
    passport.show(P, state.text, { keepRecord: why === 'typed' });
    renderInspector($('inspector'), { text: state.text, sel: state.sel, act });
    if (mode === 'eyes' && why !== 'select' && why !== 'view') renderEyes($('eyes'), mctx());
    // загадка «нарисуйте»: проверка чтением
    const rb = $('riddleBar');
    if (riddle) {
      const ok = solvesDraw(riddle, state.text);
      rb.hidden = false; rb.className = 'riddle-bar' + (ok ? ' solved' : '');
      rb.innerHTML = '';
      const t = document.createElement('span'); t.textContent = (ok ? '✓ Верно! Лист читается: ' : 'Нарисуйте: ') + riddle.target.trim().replace(/\n\s*/g, ' · ');
      const x = document.createElement('button'); x.className = 'mini'; x.textContent = ok ? 'закрыть' : 'сдаться'; x.onclick = () => { if (!ok) commit(processText(riddle.example).canonical, { sel: null, why: 'load' }); riddle = null; rb.hidden = true; };
      rb.append(t, x);
    } else rb.hidden = true;
  }
  onChange(refresh);

  document.addEventListener('keydown', (ev) => {
    const typing = ['TEXTAREA', 'INPUT', 'SELECT'].includes(document.activeElement && document.activeElement.tagName);
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z' && !typing) { ev.preventDefault(); ev.shiftKey ? redo() : undo(); }
    else if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'y' && !typing) { ev.preventDefault(); redo(); }
    else if ((ev.key === 'Delete' || ev.key === 'Backspace') && !typing && typeof state.sel === 'string') { ev.preventDefault(); act.remove(state.sel); }
    else if (ev.key === 'Escape') select(null);
  });
  // адрес: #t=… — лист; #about — введение; #grammar/<раздел> — грамматика
  const route = () => { const m = /^#(about|grammar)(?:\/([\w-]+))?$/.exec(location.hash); return m ? { mode: m[1], section: m[2] } : null; };
  window.addEventListener('hashchange', () => {
    const r0 = route(); if (r0) { setMode(r0.mode, { section: r0.section }); return; }
    const h = readHash(); if (h != null && h !== state.text) { const r = processText(h); if (!r.errors.length) commit(r.canonical, { sel: null, why: 'load', noHistory: true }); }
  });

  // старт: из адреса или с образца; без адреса страница открывается введением
  const h = readHash(), r0 = route();
  const start = h != null && !processText(h).errors.length ? processText(h).canonical : processText(SAMPLES.find((s) => s.id === 'ex3').text).canonical;
  commit(start, { sel: null, why: 'load', noHistory: true, noHash: h == null });
  refresh('load');
  if (r0) setMode(r0.mode, { section: r0.section });
  else if (h == null) setMode('about');

  // для проверок
  window.__chroma = { state, sheet, act, place, pick, moveField, cycleLink, serialize, setMode: (m, x) => setMode(m, x), exportPng, schemaSvg, exportWebm, P: () => P };
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

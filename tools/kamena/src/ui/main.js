// Наборщик Камены: сборка страницы и обработка событий.

import { processAst, parse, serialize } from '../core/index.js';
import * as E from '../core/edit.js';
import { LEX } from '../data/lexicon.js';
import { SAMPLES, IDIOMS, APOPHATIC } from '../data/texts.js';
import { renderPiece } from '../render/svg/piece.js';
import { state, onChange, commit, loadText, undo, redo, select, setLight, setTheme, setUserTr, currentTr, readHash, loadPref } from './state.js';
import * as P from './panels.js';
import { dictHTML, samplesHTML, apoHTML } from './modes.js';
import { newRiddle, riddlesHTML, checkBuild } from './riddles.js';
import { exportSVG, exportPNG, exportSTL } from './export.js';
import { openVitrine, closeVitrine, vitrineUpdate } from '../render/gl/vitrine.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

const DEFAULT = SAMPLES[0].text;
let mode = 'bench';
let result = null;           // последний результат processAst
let stepCur = -1;
let trayGroup = 'field';
let trayQuery = '';
const idiomMode = {};
const apoOpened = {};
let riddle = null;
const score = { ok: 0, all: 0 };
let buildRiddle = null;   // загадка «соберите», решаемая на верстаке

function opts() { return { theme: state.theme, light: state.light }; }

// ── перерисовка ──
function renderAll(reason) {
  document.body.className = 'theme-' + state.theme;
  $('#themeBtn').textContent = state.theme === 'night' ? '☾' : '✎';
  $$('[data-light]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.light === state.light)));
  if (reason !== 'select') {
    result = processAst(state.ast, { light: state.light });
    // изделие изменилось — пошаговый разбор начинается заново
    if (reason !== 'tr' && stepCur >= 0) { stepCur = -1; $('#stepBtn').textContent = 'по шагам ▸'; }
  }
  renderBench(reason);
  if (mode !== 'bench') renderMode();
  if (!$('#vitrine').hidden) vitrineUpdate(state.ast, result, { light: state.light, selected: state.selected });
}

function renderBench(reason) {
  const u = state.ast;
  const p = renderPiece(u, { theme: state.theme, light: state.light, selectedId: state.selected, issues: result.issues, info: result.info });
  $('#piece').innerHTML = p.svg;
  fitPiece(p.width, p.height);
  $('#frameBar').innerHTML = P.frameBarHTML(u);
  $('#inspector').innerHTML = P.inspectorHTML(u, state.selected, opts(), result.issues);
  $('#structBar').innerHTML = P.structBarHTML(u, state.selected);
  $('#tree').innerHTML = P.treeHTML(u, state.selected);
  const ta = $('#notation');
  if (document.activeElement !== ta || reason !== 'text') ta.value = result.canonical;
  $('#parseError').hidden = true;
  $('#describe').textContent = result.description;
  $('#gloss').innerHTML = P.glossHTML(result.reading);
  $('#translate').textContent = result.translation;
  if (document.activeElement !== $('#userTr')) $('#userTr').value = currentTr();
  const prev = !currentTr() && state.trPrev;
  $('#trPrev').hidden = !prev;
  if (prev) $('#trPrev').innerHTML = `Перевод прежней редакции: «${P.esc(state.trPrev)}». Изделие изменилось — перевод мог перестать ему соответствовать. <button class="mini" id="trKeep">перенести сюда</button>`;
  $('#prag').innerHTML = P.pragHTML(result.reading.pragmatics);
  $('#issues').innerHTML = P.issuesHTML(result.issues);
  $('#steps').innerHTML = P.stepsHTML(result.reading.steps, stepCur);
  let idiom = '';
  if (result.reading.idiom) {
    idiom = `<div class="idiom"><b>Идиома:</b> ${P.esc(result.reading.idiom.meaning)}` + (result.reading.cadence ? ` — с каденционным знаком: «${P.esc(result.reading.cadence.owner)}»` : '') + '</div>';
  }
  if (state.note) idiom += `<div class="draftnote">${P.esc(state.note)}</div>`;
  $('#idiomBox').innerHTML = idiom;
  renderRiddleBar();
  $('#undoBtn').disabled = !state.past.length;
  $('#redoBtn').disabled = !state.future.length;
}

function renderRiddleBar() {
  const bar = $('#riddleBar');
  if (!buildRiddle) { bar.hidden = true; return; }
  bar.hidden = false;
  const solved = checkBuild(buildRiddle, result.translation);
  bar.className = 'riddle-bar' + (solved ? ' solved' : '');
  bar.innerHTML = `<b>Загадка:</b> соберите изделие, которое скажет «${P.esc(buildRiddle.ps[buildRiddle.answer].translation)}» ` +
    (solved ? '<span class="ok">— получилось!</span> <button class="mini" data-rdone="1">к загадкам</button>' : '<button class="mini" data-rdone="0">сдаться</button>');
  if (solved && !buildRiddle.counted) { buildRiddle.counted = true; score.ok++; score.all++; }
}

function renderMode() {
  const m = $('#' + mode);
  if (mode === 'dict') m.innerHTML = dictHTML(opts());
  if (mode === 'samples') m.innerHTML = samplesHTML(opts(), idiomMode);
  if (mode === 'apo') m.innerHTML = apoHTML(opts(), apoOpened);
  if (mode === 'riddles') { if (!riddle) riddle = newRiddle(); m.innerHTML = riddlesHTML(riddle, score, opts()); }
}

function setMode(m) {
  // Витрина показывает изделие верстака: при переходе в другой режим она закрывается
  if (m !== mode && !$('#vitrine').hidden) closeV();
  mode = m;
  $$('.tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === m)));
  ['bench', 'dict', 'samples', 'apo', 'riddles'].forEach(id => { $('#' + id).hidden = id !== m; });
  if (m !== 'bench') renderMode();
}

function renderTray() { $('#tray').innerHTML = P.trayHTML(trayGroup, trayQuery, opts()); }

// ── правка ──
const edit = (fn, sel) => { const v = fn(state.ast); commit(v, sel !== undefined ? { select: sel } : {}); };

function putMaterial(mat, targetId) {
  const id = targetId || state.selected;
  const h = id ? E.find(state.ast, id) : null;
  if (h && h.node.type === 'stone') return edit(u => E.setMaterial(u, id, mat), id);
  if (h && h.node.type === 'gap') return edit(u => E.fillGap(u, id, mat));
  const st = E.makeStone(mat);
  edit(u => E.insertAfter(u, null, st), st.id);
}

// Какие камни станут недопустимыми, если положить на них данный вид (подсветка при перетаскивании).
function badTargets(mat) {
  const bad = new Set();
  for (const rec of result.info.stones) {
    const v = E.setMaterial(state.ast, rec.stone.id, mat);
    const r = processAst(v, { light: state.light });
    if (r.issues.some(i => (i.level === 'assemble' || i.level === 'apophatic' || i.level === 'grammar') && i.ids.includes(rec.stone.id))) bad.add(rec.stone.id);
  }
  return bad;
}

// ── события ──
function wire() {
  // вкладки
  $$('.tabs button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  // вкладки с клавиатуры: ← → по вкладкам, как в любом списке вкладок
  $('.tabs').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const tabs = $$('.tabs button'), i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault(); e.stopPropagation();
    const nb = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    nb.focus(); setMode(nb.dataset.mode);
  });
  $$('[data-light]').forEach(b => b.addEventListener('click', () => setLight(b.dataset.light)));
  $('#themeBtn').addEventListener('click', () => { setTheme(state.theme === 'night' ? 'engraving' : 'night'); renderTray(); });
  $('#helpBtn').addEventListener('click', () => { $('#abbr').innerHTML = P.abbrHTML(); $('#help').hidden = false; });
  $('#helpClose').addEventListener('click', () => { $('#help').hidden = true; });
  $('#help').addEventListener('click', (e) => { if (e.target.id === 'help') $('#help').hidden = true; });

  // лоток
  $('#traySearch').addEventListener('input', (e) => { trayQuery = e.target.value; renderTray(); });
  $$('[data-group]').forEach(b => b.addEventListener('click', () => {
    trayGroup = b.dataset.group;
    $$('[data-group]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    renderTray();
  }));
  $('#tray').addEventListener('click', (e) => { const c = e.target.closest('.chip'); if (c) putMaterial(c.dataset.mat); });
  $('#tray').addEventListener('dragstart', (e) => {
    const c = e.target.closest('.chip'); if (!c) return;
    e.dataTransfer.setData('text/plain', 'kamena:' + c.dataset.mat);
    e.dataTransfer.effectAllowed = 'copy';
    const bad = badTargets(c.dataset.mat);
    $$('#piece .kn-stone').forEach(g => g.classList.toggle('dim', bad.has(g.dataset.id)));
  });
  $('#tray').addEventListener('dragend', () => { $$('#piece .kn-stone').forEach(g => g.classList.remove('dim')); $('#board').classList.remove('drop'); });
  const board = $('#board');
  board.addEventListener('dragover', (e) => { e.preventDefault(); board.classList.add('drop'); });
  board.addEventListener('dragleave', () => board.classList.remove('drop'));
  board.addEventListener('drop', (e) => {
    e.preventDefault(); board.classList.remove('drop');
    const d = e.dataTransfer.getData('text/plain');
    if (!d.startsWith('kamena:')) return;
    const mat = d.slice(7);
    const t = e.target.closest('.kn-stone, .kn-gap');
    putMaterial(mat, t ? t.dataset.id : '__none__');
  });

  // верстак
  $('#piece').addEventListener('click', (e) => {
    const s = e.target.closest('.kn-stone');
    if (s) { select(s.dataset.id === state.selected ? null : s.dataset.id); return; }
    const g = e.target.closest('.kn-gap');
    if (g) { select(g.dataset.id); return; }
    const j = e.target.closest('.kn-join');
    if (j) { cycleJoin(j.dataset.seq, +j.dataset.k); return; }
    select(null);
  });
  $('#piece').addEventListener('mouseover', (e) => { const s = e.target.closest('.kn-stone'); hlGloss(s ? s.dataset.id : null); });

  // рамка
  $('#frameBar').addEventListener('change', (e) => {
    const k = e.target.dataset.frame; if (!k) return;
    const v = k === 'motto' ? (e.target.value.replace(/"/g, '\'').trim() || null) : (e.target.value || null);
    if (k === 'anchor') edit(u => E.setAnchor(u, v));
    else if (k === 'terminator') edit(u => E.setTerminator(u, v));
    else if (k === 'ground') edit(u => E.setFrame(u, v === 'enamel' ? { ground: v, groundColor: u.frame.groundColor || 'blu' } : { ground: v, groundColor: null }));
    else edit(u => E.setFrame(u, { [k]: v }));
  });

  // инспектор
  $('#inspector').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const id = state.selected; if (!id) return;
    const d = b.dataset;
    if (d.cut) edit(u => E.setStone(u, id, { cut: d.cut }));
    else if (d.setting) edit(u => E.setStone(u, id, { setting: d.setting }));
    else if (d.color) edit(u => E.setStone(u, id, { color: d.color }));
    else if (d.flip) edit(u => E.setStone(u, id, { orient: { flip: d.flip } }));
    else if (d.tremble) edit(u => E.setStone(u, id, { orient: { tremble: d.tremble === '1' } }));
    else if (d.axis !== undefined) edit(u => E.setStone(u, id, { orient: { axis: d.axis || null } }));
    else if (d.wrap) edit(u => E.wrap(u, idForWrap(id), d.wrap), id);
    else if (d.act) act(d.act);
  });
  $('#inspector').addEventListener('change', (e) => {
    const id = state.selected; if (!id) return;
    if (e.target.matches('[data-mat]')) edit(u => E.setMaterial(u, id, e.target.value), id);
    if (e.target.matches('[data-rank]')) edit(u => E.setStone(u, id, { rank: e.target.value === '' ? null : +e.target.value }));
  });

  // строка конструкции
  $('#structBar').addEventListener('change', (e) => {
    const t = e.target, d = t.dataset;
    if (d.geo) edit(u => E.setGeo(u, d.geo, t.value));
    if (d.gset !== undefined) edit(u => E.setNode(u, d.gset, { setting: t.value || null }));
    if (d.grank !== undefined) edit(u => E.setNode(u, d.grank, { rank: t.value === '' ? null : +t.value }));
    if (d.ringopen) edit(u => E.setNode(u, d.ringopen, { open: t.value === '1' }));
    if (d.pave) edit(u => E.setPaveCount(u, d.pave, +t.value));
    if (d.counter) edit(u => E.setNode(u, d.counter, { counter: t.checked }));
  });
  $('#structBar').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.addgap) edit(u => E.addGap(u, b.dataset.addgap));
    if (b.dataset.addray) {
      const st = E.makeStone('CRY', { rank: 2, setting: 'pra' });
      edit(u => { const v = E.clone(u); const h = E.find(v, b.dataset.addray); h.node.rays.push(st); return v; }, st.id);
    }
    if (b.dataset.act === 'add') act('add');
    if (b.dataset.marshal !== undefined) edit(u => (b.dataset.marshal ? E.marshal(u, b.dataset.marshal) : E.unmarshal(u)), null);
  });

  // дерево
  $('#tree').addEventListener('click', (e) => { const n = e.target.closest('.tnode'); if (n) select(n.dataset.id); });

  // паспорт
  let tTimer = null;
  $('#notation').addEventListener('input', (e) => {
    clearTimeout(tTimer);
    const text = e.target.value;
    tTimer = setTimeout(() => {
      const r = parse(text);
      if (!r.ast) {
        const er = r.errors[0];
        const pe = $('#parseError');
        pe.hidden = false;
        pe.innerHTML = `${P.esc(er.msg)} — позиция ${er.at + 1}: <code>${P.esc(text.slice(Math.max(0, er.at - 12), er.at))}<u>${P.esc(text.slice(er.at, Math.max(er.end, er.at + 1)) || '␣')}</u>${P.esc(text.slice(Math.max(er.end, er.at + 1), er.at + 14))}</code>`;
        return;
      }
      commit(r.ast, { select: null, reason: 'text', note: null });
    }, 450);
  });
  $('#userTr').addEventListener('input', (e) => { setUserTr(e.target.value); $('#trPrev').hidden = true; });
  $('#trPrev').addEventListener('click', (e) => { if (e.target.id === 'trKeep') { setUserTr(state.trPrev); renderBench('tr'); } });
  $('#undoBtn').addEventListener('click', undo);
  $('#redoBtn').addEventListener('click', redo);
  $('#linkBtn').addEventListener('click', async () => {
    const url = location.href;
    try { await navigator.clipboard.writeText(url); flash('#linkBtn', 'скопировано'); } catch (e) { prompt('Ссылка на изделие:', url); }
  });
  $('#svgBtn').addEventListener('click', () => exportSVG(state.ast, result, opts()));
  $('#pngBtn').addEventListener('click', () => exportPNG(state.ast, result, opts()));
  $('#stlBtn').addEventListener('click', () => exportSTL(state.ast, result));
  $('#issues').addEventListener('click', (e) => {
    const li = e.target.closest('[data-issue]'); if (!li) return;
    const is = result.issues[+li.dataset.issue];
    if (is && is.ids[0]) select(is.ids[0]);
  });
  $('#gloss').addEventListener('mouseover', (e) => { const td = e.target.closest('.gcol[data-id]'); hlStone(td ? td.dataset.id : null); });
  $('#gloss').addEventListener('mouseleave', () => hlStone(null));
  $('#stepBtn').addEventListener('click', () => {
    stepCur = (stepCur + 1) % (result.reading.steps.length + 1);
    if (stepCur === result.reading.steps.length) stepCur = -1;
    $('#steps').innerHTML = P.stepsHTML(result.reading.steps, stepCur);
    const s = result.reading.steps[stepCur];
    hlStones(s ? s.ids : []);
    $('#stepBtn').textContent = stepCur < 0 ? 'по шагам ▸' : `шаг ${stepCur + 1} из 8 ▸`;
  });

  // режимы
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-load]');
    if (b) {
      const id = b.dataset.load;
      const item = SAMPLES.find(s => s.id === id) || IDIOMS.find(s => s.id === id) || APOPHATIC.find(s => s.id === id);
      if (item) {
        buildRiddle = null;   // загрузка другого изделия снимает загадку «соберите»
        const r0 = parse(item.text || item.start);
        if (r0.ast && item.translation) setUserTr(item.translation, r0.ast);
        loadText(item.text || item.start, { note: item.note || (item.aim ? `Опыт апофатики: ${item.aim} ${item.hint}` : null) });
        setMode('bench');
      }
      return;
    }
    const rk = e.target.closest('[data-rkind]');
    if (rk) { riddle = newRiddle(rk.dataset.rkind); renderMode(); return; }
    const ra = e.target.closest('[data-rans]');
    if (ra && riddle && riddle.chosen == null) { riddle.chosen = +ra.dataset.rans; score.all++; if (riddle.chosen === riddle.answer) score.ok++; renderMode(); return; }
    if (e.target.closest('[data-rnext]')) { riddle = newRiddle(riddle && riddle.kind); renderMode(); return; }
    if (e.target.closest('[data-rshow]')) { riddle.shown = true; renderMode(); return; }
    if (e.target.closest('[data-rbuild]')) {
      buildRiddle = riddle;
      loadText('⟦GROUND: nacre; METAL: Au⟧ CRY.fac{bez}', { note: null });
      setMode('bench'); return;
    }
    const rdn = e.target.closest('[data-rdone]');
    if (rdn) {
      if (rdn.dataset.rdone === '0' && !buildRiddle.counted) { score.all++; buildRiddle.counted = true; }
      buildRiddle = null; riddle = newRiddle('build'); renderBench(); setMode('riddles'); return;
    }
    const o = e.target.closest('[data-open]');
    if (o) { apoOpened[o.dataset.open] = true; renderMode(); return; }
    const i = e.target.closest('[data-idiom]');
    if (i) { idiomMode[i.dataset.idiom] = i.dataset.way; renderMode(); return; }
    const c = e.target.closest('#dict [data-mat]');
    if (c) {
      e.preventDefault();
      const mat = c.dataset.mat, color = c.dataset.color;
      const st = E.makeStone(mat, color ? { color } : {});
      setMode('bench');
      if (state.selected) { putMaterial(mat); if (color) edit(u => E.setStone(u, state.selected, { color })); }
      else edit(u => E.insertAfter(u, null, st), st.id);
    }
  });

  // клавиши
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('textarea, input, select') || e.target.closest('.tabs')) return;
    // пока открыта Витрина, правка верстака с клавиатуры не идёт: изделие не видно
    if (!$('#vitrine').hidden) { if (e.key === 'Escape') closeV(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
    else if (mode === 'bench' && state.selected && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); act('remove'); }
    else if (mode === 'bench' && state.selected && e.key === 'ArrowLeft') act('left');
    else if (mode === 'bench' && state.selected && e.key === 'ArrowRight') act('right');
    else if (e.key === 'Escape') { if (!$('#vitrine').hidden) closeV(); else if (!$('#help').hidden) $('#help').hidden = true; else select(null); }
  });

  // витрина
  $('#vitrineBtn').addEventListener('click', () => {
    if (!$('#vitrine').hidden) { closeV(); return; }   // кнопка — переключатель
    if (mode !== 'bench') setMode('bench');
    placeVitrine();
    $('#vitrine').hidden = false;
    $('#vitrineBtn').setAttribute('aria-pressed', 'true');
    const ok = openVitrine($('#vitCanvas'), state.ast, result, { light: state.light, selected: state.selected, info: $('#vitInfo') });
    if (!ok) { $('#vitInfo').textContent = 'WebGL недоступен в этом браузере — Витрина не может показать изделие. Наборщик работает и без неё.'; }
  });
  $('#vitClose').addEventListener('click', closeV);
  $$('[data-vview]').forEach(b => b.addEventListener('click', () => {
    $$('[data-vview]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    vitrineUpdate(state.ast, result, { light: state.light, selected: state.selected, view: b.dataset.vview });
  }));
}

function closeV() { $('#vitrine').hidden = true; $('#vitrineBtn').setAttribute('aria-pressed', 'false'); closeVitrine(); }
// Витрина ложится под шапку; на узком экране шапка выше — в две строки
function placeVitrine() { $('#vitrine').style.top = $('header.top').offsetHeight + 'px'; }
window.addEventListener('resize', () => { if (!$('#vitrine').hidden) placeVitrine(); });

function idForWrap(id) {
  // обёртывать паве, а не камень внутри него
  const h = E.find(state.ast, id);
  return h && h.key === 'stone' ? h.parent.id : id;
}

function act(a) {
  const id = state.selected;
  switch (a) {
    case 'remove': if (id) edit(u => E.remove(u, idForWrap(id)), null); break;
    case 'left': if (id) edit(u => E.move(u, idForWrap(id), -1), id); break;
    case 'right': if (id) edit(u => E.move(u, idForWrap(id), 1), id); break;
    case 'dup': if (id) edit(u => E.duplicate(u, idForWrap(id))); break;
    case 'cadence': if (id) edit(u => E.addCadence(u, id, 'RUB')); break;
    case 'inlay': if (id) { const before = state.ast; edit(u => E.addInlay(u, id, 'CRY')); const h = E.find(state.ast, id); if (h && h.node.inlays && state.ast !== before) select(h.node.inlays[h.node.inlays.length - 1].id); } break;
    case 'add': {
      const st = E.makeStone('CRY');
      edit(u => E.insertAfter(u, id ? idForWrap(id) : null, st), st.id);
      break;
    }
  }
}

const JOIN_CYCLE = [{ kind: 'geo' }, { kind: 'join', join: '=' }, { kind: 'join', join: '~' }, { kind: 'join', join: '-' }, { kind: 'join', join: '⋈' }, { kind: 'join', join: '=med', via: 'CRY' }];
function cycleJoin(seqId, k) {
  const h = E.find(state.ast, seqId);
  const q = h && (h.node.type === 'seq' ? h.node : h.node.type === 'ring' ? h.node.seq : null);
  if (!q) return;
  const cur = q.ops[k];
  const idx = JOIN_CYCLE.findIndex(o => o.kind === cur.kind && (o.kind === 'geo' || o.join === cur.join));
  const next = Object.assign({}, JOIN_CYCLE[(idx + 1) % JOIN_CYCLE.length]);
  if (next.kind === 'geo') next.geo = q.geo;
  edit(u => E.setOp(u, seqId, k, next));
}

// Изделие вписывается в верстак, но не раздувается больше чем в 2,6 раза.
function fitPiece(W, H) {
  const svg = $('#piece svg'); if (!svg) return;
  const box = $('#board');
  const aw = Math.max(200, box.clientWidth - 40), ah = Math.max(200, Math.min(box.clientHeight, window.innerHeight - 220) - 40);
  const k = Math.min(2.6, aw / W, ah / H);
  svg.setAttribute('width', Math.round(W * k)); svg.setAttribute('height', Math.round(H * k));
}
window.addEventListener('resize', () => { const s = $('#piece svg'); if (s && result) { const vb = s.viewBox.baseVal; fitPiece(vb.width, vb.height); } });

function hlStone(id) { $$('#piece .kn-stone').forEach(g => g.classList.toggle('hl', g.dataset.id === id)); }
function hlStones(ids) { const s = new Set(ids); $$('#piece .kn-stone').forEach(g => g.classList.toggle('hl', s.has(g.dataset.id))); }
function hlGloss(id) { $$('#gloss .gcol[data-id]').forEach(td => td.classList.toggle('hl', td.dataset.id === id)); }
function flash(sel, text) { const b = $(sel), t = b.textContent; b.textContent = text; setTimeout(() => { b.textContent = t; }, 1200); }

// ── запуск ──
function start() {
  state.theme = loadPref('theme', 'night');
  state.light = loadPref('light', 'day');
  $('#ver').textContent = 'Camena 1.4';
  wire();
  renderTray();
  onChange(renderAll);
  const h = readHash();
  let ok = false;
  if (h && h.text) { const r0 = parse(h.text); if (r0.ast && h.tr) setUserTr(h.tr, r0.ast); ok = !loadText(h.text, { noHistory: true }); }
  if (!ok) { setUserTr(SAMPLES[0].translation, parse(DEFAULT).ast); loadText(DEFAULT, { noHistory: true }); }
  // свои переводы прежних сеансов (только удобство; главное хранилище — ссылка)
  try { const saved = JSON.parse(localStorage.getItem('kamena.trans') || '{}'); for (const k of Object.keys(saved)) if (!state.trans[k]) state.trans[k] = saved[k]; renderBench('tr'); } catch (e) { /* нет хранилища */ }
  window.addEventListener('beforeunload', () => { try { localStorage.setItem('kamena.trans', JSON.stringify(state.trans)); } catch (e) { /* нет хранилища */ } });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

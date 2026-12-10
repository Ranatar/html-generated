// Левая колонка: досье — название, режим, атомы, утверждения (по свидетелям или отсекам), текст.
import { h, clear } from './dom.js';
import { S, emit, setSrc, addStatement, pushHistory, currentText, loadText } from './state.js';
import { dossierAtoms } from '../core/dossier.js';
import { atomsOfAll, show, parseFormula } from '../core/formula.js';
import { glyphEl } from './glyph.js';

let lastFx = null;
const PALETTE = [['¬', '¬'], ['∧', ' ∧ '], ['∨', ' ∨ '], ['⊃', ' ⊃ '], ['≡', ' ≡ '], ['→', ' → '], ['↔', ' ↔ '], ['∘', '∘'], ['(', '('], [')', ')'], ['⊤', '⊤'], ['⊥', '⊥'],
  ['Tr⟨', 'Tr⟨'], ['T⟨', 'T⟨'], ['F⟨', 'F⟨'], ['B⟨', 'B⟨'], ['N⟨', 'N⟨'], ['E⟨', 'E⟨'], ['⟩', '⟩']];
const PAL_TITLE = { '¬': 'не (~)', '∧': 'и (&)', '∨': 'или (|)', '⊃': 'материальная импликация ¬A ∨ B (->)', '≡': 'материальная эквиваленция (<->)', '→': 'своя импликация логики (=>)', '↔': 'своя эквиваленция (<=>)', '∘': 'A непротиворечиво (@) — LFI1, C1', '⊤': 'истина', '⊥': 'ложь', 'Tr⟨': 'Tr⟨A⟩ — «A истинно» (FDE, FDEφ)', 'T⟨': 'T⟨A⟩ — угол «только истинно»', 'F⟨': 'F⟨A⟩ — угол «только ложно»', 'B⟨': 'B⟨A⟩ — угол «и то и другое»', 'N⟨': 'N⟨A⟩ — угол «ни то ни другое»', 'E⟨': 'E⟨A⟩ — «пусто» (FDEφ)', '⟩': 'закрыть предикат статуса' };

function insertAtCursor(text) {
  const el = lastFx;
  if (!el || !document.body.contains(el)) return;
  const a = el.selectionStart ?? el.value.length, b = el.selectionEnd ?? el.value.length;
  el.value = el.value.slice(0, a) + text + el.value.slice(b);
  el.focus();
  el.selectionStart = el.selectionEnd = a + text.length;
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

export function palette() {
  return h('div', { class: 'palette', role: 'group', 'aria-label': 'Связки' },
    PALETTE.map(([lab, ins]) => h('button', { type: 'button', title: PAL_TITLE[lab] || lab, onmousedown: (e) => { e.preventDefault(); insertAtCursor(ins); } }, lab)),
    h('small', null, 'вставить в поле'));
}

function atomChips(f) {
  if (!f) return null;
  const named = new Map(S.d.atoms.map((a) => [a.n, a.text]));
  const atoms = atomsOfAll([f]).filter((a) => named.get(a));
  if (!atoms.length) return null;
  return h('div', { class: 'chips' }, atoms.map((a) => h('span', { class: 'chip', title: named.get(a) }, h('b', null, a), named.get(a))));
}

export function fxInput(item, onCommit, placeholder) {
  const inp = h('input', { class: 'fx' + (item.err ? ' bad' : ''), value: item.src || '', spellcheck: 'false', placeholder: placeholder || 'формула, напр. p & ~q', 'aria-label': 'формула', 'data-key': 'fx-' + item.id });
  inp.addEventListener('focus', () => { lastFx = inp; pushHistory(); });
  inp.addEventListener('input', () => {
    setSrc(item, inp.value);
    inp.classList.toggle('bad', !!item.err);
    onCommit && onCommit(item);
    emit('compute');
  });
  return inp;
}

function statementRow(st) {
  const row = h('div', { class: 'st' + (st.role === 'hidden' ? ' hidden-st' : '') });
  const tog = h('input', { type: 'checkbox', class: 'tog', title: 'учитывать в расчёте', 'aria-label': 'учитывать' });
  tog.checked = st.role !== 'hidden';
  tog.addEventListener('change', () => { pushHistory(); st.role = tog.checked ? 'axiom' : 'hidden'; row.classList.toggle('hidden-st', !tog.checked); emit('compute'); });
  const err = h('div', { class: 'ferr' });
  const chipsBox = h('div', { class: 'chips-box', style: { gridColumn: '2' } });
  const refresh = () => {
    err.textContent = st.err ? st.err.msg + (st.err.pos !== undefined ? ' (знак ' + (st.err.pos + 1) + ')' : '') : '';
    clear(chipsBox);
    const c = atomChips(st.formula);
    if (c) chipsBox.append(c);
  };
  const inp = fxInput(st, refresh);
  const del = h('button', { class: 'x', title: 'убрать утверждение', 'aria-label': 'убрать', onclick: () => { pushHistory(); S.d.statements = S.d.statements.filter((x) => x !== st); emit('all'); } }, '×');
  const cm = h('input', { class: 'cm', value: st.text || '', placeholder: 'комментарий', 'aria-label': 'комментарий' });
  cm.addEventListener('focus', pushHistory);
  cm.addEventListener('input', () => { st.text = cm.value; emit('save'); });
  row.append(tog, inp, del, h('span'), err, h('span'), h('span'), chipsBox, h('span'), h('span'), cm);
  refresh();
  return row;
}

function addRow(extra, placeholder) {
  const inp = h('input', { class: 'fx', placeholder: placeholder || 'новое утверждение…', spellcheck: 'false' });
  inp.addEventListener('focus', () => { lastFx = inp; });
  const go = () => {
    const v = inp.value.trim();
    if (!v) return;
    try { parseFormula(v); } catch (e) { inp.classList.add('bad'); inp.title = e.message; return; }
    addStatement(v, extra);
    emit('all');
  };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  return h('div', { class: 'add-row' }, inp, h('button', { class: 'btn small', onclick: go }, '+'));
}

function atomsSection() {
  const atoms = dossierAtoms(S.d);
  const grid = h('div', { class: 'atoms' });
  for (const a of atoms) {
    const inp = h('input', { value: a.text, placeholder: 'что значит ' + a.n + '?', 'aria-label': 'смысл атома ' + a.n });
    inp.addEventListener('focus', pushHistory);
    inp.addEventListener('input', () => {
      const ex = S.d.atoms.find((x) => x.n === a.n);
      if (ex) ex.text = inp.value; else S.d.atoms.push({ n: a.n, text: inp.value });
      emit('save-soft');
    });
    inp.addEventListener('change', () => emit('all'));
    grid.append(h('span', { class: 'an' + (a.used ? '' : ' unused') }, a.n), inp,
      h('button', { class: 'x', title: a.used ? 'атом используется' : 'убрать атом', disabled: a.used, onclick: () => { pushHistory(); S.d.atoms = S.d.atoms.filter((x) => x.n !== a.n); emit('all'); } }, a.used ? '' : '×'));
  }
  const nameIn = h('input', { class: 'fx', placeholder: 'имя', style: { width: '70px' } });
  const textIn = h('input', { class: 'fx', placeholder: 'смысл по-русски', style: { flex: '1' } });
  const add = () => {
    const n = nameIn.value.trim();
    if (!/^[a-z][a-z0-9_]*$/.test(n)) { nameIn.classList.add('bad'); nameIn.title = 'строчные латинские буквы и цифры'; return; }
    pushHistory();
    S.d.atoms = S.d.atoms.filter((x) => x.n !== n);
    S.d.atoms.push({ n, text: textIn.value.trim() });
    emit('all');
  };
  textIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
  return h('section', null,
    h('h3', null, 'Атомы'),
    grid,
    h('div', { class: 'add-row' }, nameIn, textIn, h('button', { class: 'btn small', onclick: add }, '+')));
}

function theorySection() {
  const list = S.d.statements.filter((s) => !s.chunk);
  return h('section', null,
    h('h3', null, 'Утверждения теории'),
    list.map(statementRow),
    addRow({}));
}

const CYCLE = { none: 'yes', yes: 'no', no: 'none' };
function witnessesSection() {
  const atoms = dossierAtoms(S.d).map((a) => a.n);
  const ws = S.d.witnesses;
  const says = (w, a) => {
    const yes = S.d.statements.find((s) => s.witness === w && s.formula && s.formula.t === 'atom' && s.formula.n === a);
    const no = S.d.statements.find((s) => s.witness === w && s.formula && s.formula.t === 'not' && s.formula.a.t === 'atom' && s.formula.a.n === a);
    return { yes, no, state: yes && no ? 'both' : yes ? 'yes' : no ? 'no' : 'none' };
  };
  const bv = S.analysis && S.analysis.belnap;
  const table = h('table', { class: 'tell' },
    h('thead', null, h('tr', null, h('th', { class: 'atom' }, 'утверждение'), ws.map((w) => h('th', { title: w.name }, w.id)), h('th', { title: 'значение FDE по Белнапу' }, 'итог'))),
    h('tbody', null, atoms.map((a) => {
      const text = (S.d.atoms.find((x) => x.n === a) || {}).text || '';
      return h('tr', null,
        h('th', { class: 'atom', title: text }, h('b', null, a), text.length > 26 ? text.slice(0, 25) + '…' : text),
        ws.map((w) => {
          const st = says(w.id, a);
          const label = { yes: 'да', no: 'нет', none: '·', both: 'да+нет' }[st.state];
          const btn = h('button', { class: st.state, title: 'щелчок: да → нет → молчит', onclick: () => {
            pushHistory();
            const next = st.state === 'both' ? 'none' : CYCLE[st.state];
            S.d.statements = S.d.statements.filter((s) => s !== st.yes && s !== st.no);
            if (next === 'yes') S.d.statements.push(mkSt(a, w.id, false));
            if (next === 'no') S.d.statements.push(mkSt(a, w.id, true));
            emit('all');
          } }, label);
          return h('td', null, btn);
        }),
        h('td', { class: 'agg' }, bv && bv[a] ? glyphEl(['f', 'n', 'b', 't'][bv[a].value], 15) : ''));
    })));
  const groups = ws.map((w) => {
    const compound = S.d.statements.filter((s) => s.witness === w.id && !(s.formula && (s.formula.t === 'atom' || (s.formula.t === 'not' && s.formula.a.t === 'atom'))));
    const name = h('input', { value: w.name, 'aria-label': 'имя свидетеля' });
    name.addEventListener('focus', pushHistory);
    name.addEventListener('input', () => { w.name = name.value; emit('save'); });
    const pw = S.analysis && S.analysis.perWitness ? S.analysis.perWitness.find((x) => x.id === w.id) : null;
    return h('div', { class: 'group' },
      h('div', { class: 'group-h' }, h('span', { class: 'gid' }, w.id), name,
        pw && pw.consistent === false ? h('span', { class: 'trivial', title: 'по Яськовскому дискуссия с таким участником «сверхполна»' }, 'сам себе противоречит') : null,
        h('button', { class: 'x', title: 'убрать свидетеля', onclick: () => { pushHistory(); S.d.witnesses = S.d.witnesses.filter((x) => x !== w); S.d.statements = S.d.statements.filter((s) => s.witness !== w.id); emit('all'); } }, '×')),
      compound.map(statementRow),
      addRow({ witness: w.id }, 'составное утверждение ' + w.id + '…'));
  });
  const wid = h('input', { class: 'fx', placeholder: 'знак', style: { width: '60px' } });
  const wname = h('input', { class: 'fx', placeholder: 'кто это', style: { flex: '1' } });
  const addW = () => {
    const id = wid.value.trim() || 'w' + (ws.length + 1);
    if (ws.some((x) => x.id === id)) { wid.classList.add('bad'); return; }
    pushHistory();
    S.d.witnesses.push({ id, name: wname.value.trim() || id });
    emit('all');
  };
  const loose = S.d.statements.filter((s) => !s.witness && !s.chunk);
  return h('section', null,
    h('h3', null, 'Что сказали свидетели'),
    h('p', { class: 'lede' }, 'Щелчок по клетке: да → нет → молчит. Справа — значение по Белнапу.'),
    atoms.length ? table : h('p', { class: 'lede' }, 'Сначала заведите атомы.'),
    h('h3', null, 'Свидетели и их составные утверждения'),
    groups,
    h('div', { class: 'add-row' }, wid, wname, h('button', { class: 'btn small', onclick: addW }, '+ свидетель')),
    loose.length ? h('div', null, h('h3', null, 'Утверждения без свидетеля'), loose.map(statementRow)) : null);
}
function mkSt(a, w, neg) {
  const st = { id: 's' + Math.random().toString(36).slice(2, 8), src: '', formula: null, text: '', role: 'axiom', witness: w };
  setSrc(st, neg ? '¬' + a : a);
  return st;
}

function chunksSection() {
  const groups = S.d.chunks.map((c) => {
    const name = h('input', { value: c.name, 'aria-label': 'название отсека' });
    name.addEventListener('focus', pushHistory);
    name.addEventListener('input', () => { c.name = name.value; emit('save'); });
    const st = S.analysis && S.analysis.chunks ? S.analysis.chunks.state.find((x) => x.id === c.id) : null;
    return h('div', { class: 'group' },
      h('div', { class: 'group-h' }, h('span', { class: 'gid' }, c.id), name,
        st && st.initiallyBroken ? h('span', { class: 'trivial', title: 'отсек должен быть классически непротиворечив' }, 'противоречив сам') : st && st.broken ? h('span', { class: 'trivial' }, 'прорван') : null,
        h('label', { title: 'выходной отсек — здесь читается ответ', style: { fontSize: '12px', color: 'var(--dim)' } },
          h('input', { type: 'radio', name: 'outChunk', checked: S.d.output === c.id, onchange: () => { pushHistory(); S.d.output = c.id; emit('all'); } }), ' выход'),
        h('button', { class: 'x', title: 'убрать отсек', onclick: () => { pushHistory(); S.d.chunks = S.d.chunks.filter((x) => x !== c); S.d.statements = S.d.statements.filter((s) => s.chunk !== c.id); S.d.channels = S.d.channels.filter((ch) => ch.from !== c.id && ch.to !== c.id); if (S.d.output === c.id) S.d.output = S.d.chunks.length ? S.d.chunks[0].id : null; emit('all'); } }, '×')),
      S.d.statements.filter((s) => s.chunk === c.id).map(statementRow),
      addRow({ chunk: c.id }, 'в отсек ' + c.id + '…'));
  });
  const cid = h('input', { class: 'fx', placeholder: 'знак', style: { width: '60px' } });
  const cname = h('input', { class: 'fx', placeholder: 'название', style: { flex: '1' } });
  const addC = () => {
    const id = cid.value.trim() || 'c' + (S.d.chunks.length + 1);
    if (S.d.chunks.some((x) => x.id === id) || !/^[A-Za-z0-9_]+$/.test(id)) { cid.classList.add('bad'); return; }
    pushHistory();
    S.d.chunks.push({ id, name: cname.value.trim() || id });
    if (!S.d.output) S.d.output = id;
    emit('all');
  };
  const chans = S.d.channels.map((ch) => channelRow(ch));
  const ids = S.d.chunks.map((c) => c.id);
  const addCh = () => {
    if (ids.length < 2) return;
    pushHistory();
    S.d.channels.push({ from: ids[0], to: ids[1], filter: { kind: 'literals' } });
    emit('all');
  };
  return h('section', null,
    h('h3', null, 'Отсеки'),
    h('p', { class: 'lede' }, 'Каждый отсек сам по себе непротиворечив; внутри — классическая логика.'),
    groups,
    h('div', { class: 'add-row' }, cid, cname, h('button', { class: 'btn small', onclick: addC }, '+ отсек')),
    h('h3', null, 'Каналы'),
    h('p', { class: 'lede' }, 'Канал пропускает из отсека в отсек только то, что задано фильтром.'),
    chans,
    h('button', { class: 'btn small', onclick: addCh, disabled: ids.length < 2 }, '+ канал'));
}

function channelRow(ch) {
  const ids = S.d.chunks.map((c) => c.id);
  const sel = (val, on) => { const e = h('select', null, ids.map((id) => h('option', { value: id, selected: id === val }, id))); e.addEventListener('change', () => { pushHistory(); on(e.value); emit('all'); }); return e; };
  const kind = h('select', null, [['literals', 'литералы'], ['positive', 'атомы'], ['atoms', 'литералы атомов…'], ['list', 'формулы…'], ['all', 'всё']].map(([k, l]) => h('option', { value: k, selected: ch.filter.kind === k }, l)));
  const param = h('input', { spellcheck: 'false', placeholder: ch.filter.kind === 'list' ? 'A; B' : 'p, q', value: ch.filter.kind === 'atoms' ? ch.filter.atoms.join(', ') : ch.filter.kind === 'list' ? ch.filter.formulas.map((f) => show(f)).join('; ') : '' });
  param.hidden = !(ch.filter.kind === 'atoms' || ch.filter.kind === 'list');
  kind.addEventListener('change', () => {
    pushHistory();
    ch.filter = kind.value === 'atoms' ? { kind: 'atoms', atoms: [] } : kind.value === 'list' ? { kind: 'list', formulas: [] } : { kind: kind.value };
    emit('all');
  });
  param.addEventListener('focus', () => { lastFx = param; pushHistory(); });
  param.addEventListener('change', () => {
    if (ch.filter.kind === 'atoms') ch.filter.atoms = param.value.split(/[\s,]+/).filter((x) => /^[a-z][a-z0-9_]*$/.test(x));
    else {
      try { ch.filter.formulas = param.value.split(';').filter((x) => x.trim()).map((x) => parseFormula(x)); param.classList.remove('bad'); } catch (e) { param.classList.add('bad'); param.title = e.message; return; }
    }
    emit('all');
  });
  return h('div', { class: 'channel' }, sel(ch.from, (v) => { ch.from = v; }), '→', sel(ch.to, (v) => { ch.to = v; }), kind, param,
    h('button', { class: 'x', title: 'убрать канал', onclick: () => { pushHistory(); S.d.channels = S.d.channels.filter((x) => x !== ch); emit('all'); } }, '×'));
}

function rawSection() {
  const ta = h('textarea', { class: 'text', spellcheck: 'false', 'aria-label': 'текст досье' });
  ta.value = currentText();
  const err = h('div', { class: 'perr' });
  const apply = () => {
    const keepLogics = S.logics.slice();
    const d = loadText(ta.value);
    if (!d.logics) S.logics = keepLogics.filter((x) => x);
    err.textContent = d.errors.map((e) => 'строка ' + e.line + ': ' + e.msg).join('\n');
    emit('all');
  };
  const det = h('details', { class: 'raw' }, h('summary', null, 'Текст досье'),
    h('p', { class: 'lede' }, 'Всё досье одним текстом: его можно скопировать, поправить и применить.'),
    ta, h('div', { class: 'add-row' }, h('button', { class: 'btn small', onclick: apply }, 'применить'), h('button', { class: 'btn small', onclick: () => { ta.value = currentText(); } }, 'обновить из досье')), err);
  det.addEventListener('toggle', () => { if (det.open) ta.value = currentText(); });
  return det;
}

export function renderLeft(root) {
  const open = root.querySelector('details.raw') ? root.querySelector('details.raw').open : false;
  const scroll = root.scrollTop;
  clear(root);
  const d = S.d;
  const title = h('input', { class: 'title-in', value: d.title, placeholder: 'название досье', 'aria-label': 'название досье' });
  title.addEventListener('focus', pushHistory);
  title.addEventListener('input', () => { d.title = title.value; emit('save'); });
  const modeSeg = h('div', { class: 'seg mode-seg', role: 'group', 'aria-label': 'Откуда противоречие' },
    [['theory', 'теория', 'противоречие утверждает сама теория'], ['witnesses', 'свидетели', 'источники говорят разное'], ['chunks', 'отсеки', 'теория собрана из непротиворечивых частей']].map(([m, l, t]) =>
      h('button', { 'aria-pressed': d.mode === m ? 'true' : 'false', title: t, onclick: () => {
        if (d.mode === m) return;
        pushHistory();
        d.mode = m;
        if (m === 'chunks' && !d.chunks.length) { d.chunks.push({ id: 's', name: 'Источник' }, { id: 't', name: 'Цель' }); d.output = 't'; }
        if (m === 'witnesses' && !d.witnesses.length) d.witnesses.push({ id: 'a', name: 'первый' }, { id: 'b', name: 'второй' });
        S.view = m === 'chunks' ? 'chunks' : m === 'witnesses' ? 'witness' : 'lattice';
        emit('all');
      } }, l)));
  root.append(
    h('div', { class: 'panel-h' }, h('h2', null, 'Досье')),
    title,
    d.intro ? h('p', { class: 'intro' }, d.intro) : null,
    h('h3', null, 'Откуда противоречие'),
    modeSeg,
    atomsSection(),
    palette(),
    d.mode === 'theory' ? theorySection() : d.mode === 'witnesses' ? witnessesSection() : chunksSection(),
    rawSection());
  if (open) root.querySelector('details.raw').open = true;
  root.scrollTop = scroll;
}

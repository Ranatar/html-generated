// «Своя логика»: редактор матрицы. Логику можно составить с нуля или из готовой и сразу проверить.
import { h, clear } from './dom.js';
import { S, emit } from './state.js';
import { SPECS } from '../core/logics.js';
import { checkMatrix, makeMatrix } from '../core/matrix.js';
import { atlas, profile } from '../core/engine.js';
import { explain } from '../core/explain.js';
import { show } from '../core/formula.js';
import { glyphEl } from './glyph.js';

const GL = ['t', 'f', 'b', 'n', 'e'];
let draft = null;
let report = null;

function linear(k) {
  const r = (n) => Array.from({ length: n }, (_, i) => i);
  return {
    id: 'U' + (S.userSpecs.length + 1), name: 'Своя логика ' + (S.userSpecs.length + 1),
    values: r(k).map((i) => k === 2 ? ['0', '1'][i] : String(i)),
    glyph: r(k).map((i) => i === 0 ? 'f' : i === k - 1 ? 't' : k === 3 ? 'b' : i % 2 ? 'b' : 'n'),
    designated: [k - 1],
    not: r(k).map((i) => k - 1 - i),
    and: r(k).map((a) => r(k).map((b) => Math.min(a, b))),
    or: r(k).map((a) => r(k).map((b) => Math.max(a, b))),
    oimp: null, cons: null, top: k - 1, bot: 0,
  };
}

function clone(spec) { return JSON.parse(JSON.stringify(spec)); }

function resize(k) {
  const old = draft;
  const nd = linear(k);
  nd.id = old.id; nd.name = old.name;
  const keep = (t, fn) => t ? fn() : null;
  for (let i = 0; i < Math.min(k, old.values.length); i++) {
    nd.values[i] = old.values[i]; nd.glyph[i] = old.glyph[i];
    if (old.not[i] < k) nd.not[i] = old.not[i];
    for (let j = 0; j < Math.min(k, old.values.length); j++) {
      if (old.and[i][j] < k) nd.and[i][j] = old.and[i][j];
      if (old.or[i][j] < k) nd.or[i][j] = old.or[i][j];
    }
  }
  nd.designated = old.designated.filter((x) => x < k);
  if (!nd.designated.length) nd.designated = [k - 1];
  nd.oimp = keep(old.oimp, () => nd.and.map((row, a) => row.map((_, b) => (old.oimp[a] && old.oimp[a][b] < k) ? old.oimp[a][b] : k - 1)));
  nd.cons = keep(old.cons, () => nd.values.map((_, i) => (old.cons[i] !== undefined && old.cons[i] < k) ? old.cons[i] : k - 1));
  draft = nd;
}

function cellBtn(get, set, k) {
  return h('button', { title: 'щелчок — следующее значение, Shift+щелчок — предыдущее', onclick: (e) => { const v = get(); set(e.shiftKey ? (v - 1 + k) % k : (v + 1) % k); report = null; renderMatrix(document.getElementById('matrix')); } }, draft.values[get()]);
}

function unaryTable(name, arr) {
  const k = draft.values.length;
  return h('table', null, h('caption', null, name),
    h('thead', null, h('tr', null, h('th', null, 'A'), h('th', null, name + 'A'))),
    h('tbody', null, draft.values.map((v, i) => h('tr', null, h('th', null, v), h('td', null, cellBtn(() => arr[i], (x) => { arr[i] = x; }, k))))));
}
function binTable(name, t) {
  const k = draft.values.length;
  return h('table', null, h('caption', null, 'A ' + name + ' B'),
    h('thead', null, h('tr', null, h('th', null, 'A \\ B'), draft.values.map((v) => h('th', null, v)))),
    h('tbody', null, draft.values.map((v, a) => h('tr', null, h('th', null, v), draft.values.map((_, b) => h('td', null, cellBtn(() => t[a][b], (x) => { t[a][b] = x; }, k)))))));
}

export function renderMatrix(root) {
  if (!draft) draft = linear(3);
  clear(root);
  const k = draft.values.length;
  const preset = h('select', null, h('option', { value: '' }, 'начать с готовой…'), Object.values(SPECS).map((sp) => h('option', { value: sp.id }, sp.name)));
  preset.addEventListener('change', () => {
    if (!preset.value) return;
    const sp = clone(SPECS[preset.value]);
    draft = { id: 'U' + (S.userSpecs.length + 1), name: sp.name + ' (правка)', values: sp.values, glyph: sp.glyph, designated: sp.designated, not: sp.not, and: sp.and, or: sp.or, oimp: sp.oimp || null, cons: sp.cons || null, top: sp.top, bot: sp.bot };
    report = null;
    renderMatrix(root);
  });
  const kSel = h('select', null, [2, 3, 4, 5, 6].map((n) => h('option', { value: n, selected: n === k }, n)));
  kSel.addEventListener('change', () => { resize(+kSel.value); report = null; renderMatrix(root); });
  const name = h('input', { type: 'text', value: draft.name, style: { width: '260px' } });
  name.addEventListener('input', () => { draft.name = name.value; });
  const vals = h('div', { class: 'mx-vals' }, h('b', null, 'значение'), h('b', null, 'облик'), h('b', null, 'обозначено'), h('b', null, ''),
    draft.values.map((v, i) => {
      const inp = h('input', { type: 'text', value: v, 'aria-label': 'имя значения' });
      inp.addEventListener('change', () => { draft.values[i] = inp.value.trim() || String(i); renderMatrix(root); });
      const gs = h('select', { 'aria-label': 'облик значения' }, GL.map((g) => h('option', { value: g, selected: draft.glyph[i] === g }, g)));
      gs.addEventListener('change', () => { draft.glyph[i] = gs.value; renderMatrix(root); });
      const cb = h('input', { type: 'checkbox', checked: draft.designated.includes(i) });
      cb.addEventListener('change', () => { draft.designated = cb.checked ? [...new Set(draft.designated.concat([i]))].sort() : draft.designated.filter((x) => x !== i); report = null; renderMatrix(root); });
      return [inp, h('span', null, gs, ' ', glyphEl(draft.glyph[i], 14)), cb, h('span')];
    }));
  const ownCb = h('input', { type: 'checkbox', checked: !!draft.oimp });
  ownCb.addEventListener('change', () => { draft.oimp = ownCb.checked ? draft.and.map((row, a) => row.map((_, b) => draft.or[draft.not[a]][b])) : null; renderMatrix(root); });
  const consCb = h('input', { type: 'checkbox', checked: !!draft.cons });
  consCb.addEventListener('change', () => { draft.cons = consCb.checked ? draft.values.map(() => k - 1) : null; renderMatrix(root); });
  const errs = checkMatrix(draft);
  const check = () => {
    const e = checkMatrix(draft);
    if (e.length) { report = { errs: e }; renderMatrix(root); return; }
    const m = makeMatrix(draft);
    const ul = { [draft.id]: m };
    report = { profile: profile(draft.id, ul), rows: atlas([draft.id], ul), ul };
    renderMatrix(root);
  };
  const save = () => {
    const e = checkMatrix(draft);
    if (e.length) { report = { errs: e }; renderMatrix(root); return; }
    S.userSpecs = S.userSpecs.filter((u) => u.id !== draft.id).concat([clone(draft)]);
    if (!S.logics.includes(draft.id)) S.logics.push(draft.id);
    emit('all');
    report = { saved: true };
    renderMatrix(root);
  };
  root.append(
    h('h2', null, 'Своя логика'),
    h('p', { class: 'lede' }, 'Задайте значения, какие из них обозначены, и таблицы связок. Машина скажет, взрывается ли логика, держит ли исключённое третье, modus ponens и остальные схемы атласа. Сохранённая логика становится столбцом в досье. Материальные ⊃ и ≡ выводятся из ¬ и ∨ сами.'),
    h('div', { class: 'mx-row' }, preset, h('span', null, 'значений:'), kSel, h('span', null, 'название:'), name),
    vals,
    h('div', { class: 'mx-row' }, h('label', null, ownCb, ' своя импликация →'), h('label', null, consCb, ' связка ∘')),
    h('div', { class: 'mx' }, unaryTable('¬', draft.not), binTable('∧', draft.and), binTable('∨', draft.or), draft.oimp ? binTable('→', draft.oimp) : null, draft.cons ? unaryTable('∘', draft.cons) : null),
    errs.length ? h('p', { class: 'errs' }, errs.join('. ') + '.') : null,
    h('div', { class: 'mx-row' }, h('button', { class: 'btn', onclick: check }, 'что эта логика умеет'), h('button', { class: 'btn primary', onclick: save }, 'добавить в столбцы досье'), h('button', { class: 'btn', onclick: () => { draft = linear(k); report = null; renderMatrix(root); } }, 'сбросить')),
    report ? reportBox() : null,
    S.userSpecs.length ? h('div', null, h('h2', { style: { marginTop: '20px' } }, 'Сохранённые'),
      S.userSpecs.map((u) => h('div', { class: 'mx-row' }, h('b', null, u.id), u.name, h('button', { class: 'btn small', onclick: () => { draft = clone(u); report = null; renderMatrix(root); } }, 'править'),
        h('button', { class: 'btn small', onclick: () => { S.userSpecs = S.userSpecs.filter((x) => x !== u); S.logics = S.logics.filter((x) => x !== u.id); emit('all'); renderMatrix(root); } }, 'удалить')))) : null);
}

function reportBox() {
  if (report.errs) return h('p', { class: 'errs' }, report.errs.join('. ') + '.');
  if (report.saved) return h('p', { class: 'lede' }, 'Логика добавлена в столбцы досье и в атлас.');
  const p = report.profile;
  const say = (v, yes, no) => v === null ? '' : v ? yes : no;
  return h('div', { class: 'pop' },
    h('p', null, [say(p.paraconsistent, 'Параконсистентна: из p, ¬p не следует q.', 'Взрывается: из p, ¬p следует q.'), say(p.lem, 'Исключённое третье выполняется.', 'Исключённого третьего нет.'), say(p.mp, 'Modus ponens для ⊃ выполняется.', 'Modus ponens для ⊃ не выполняется.'), say(p.omp, 'Для своей → — выполняется.', 'Для своей → — нет.')].filter(Boolean).join(' ')),
    h('table', { class: 'atlas' }, h('tbody', null, report.rows.map((row) => {
      const r = row.cells[draft.id];
      return h('tr', null, h('td', { class: 'r' }, row.rule.name, h('span', { class: 'f' }, row.prem.map((f) => show(f)).join(', ') + ' ⊨ ' + show(row.concl))),
        h('td', { class: 'c ' + (r.na ? 'na' : r.valid ? 'yes' : 'no'), title: r.na ? r.na : explain(draft.id, row.prem, row.concl, r, { userLogics: report.ul }).join(' ') }, r.na ? '—' : r.valid ? '✓' : '✗'));
    }))));
}

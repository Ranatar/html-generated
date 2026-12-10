// Правая колонка: вопросы и вердикты по логикам, объяснение, выбор логик.
import { h, clear } from './dom.js';
import { S, emit, addQuery, pushHistory } from './state.js';
import { fxInput } from './left.js';
import { logicInfo, LOGIC_ORDER } from '../core/logics.js';
import { glyphEl } from './glyph.js';
import { parseFormula, show } from '../core/formula.js';
import { userLogicsFrom } from '../core/analyze.js';

export function logicName(id) {
  const L = logicInfo(id) || S.userSpecs.find((u) => u.id === id);
  return L ? (L.short || L.id) : id;
}

function cell(id, r, q, extra = {}) {
  const cls = ['v'];
  let mark = '—', title = logicName(id) + ': ';
  if (!r || r.na) { cls.push('na'); title += r ? r.na : 'нет данных'; }
  else if (r.valid) { cls.push('yes'); mark = '✓'; title += S.analysis.trivial && S.analysis.trivial[id] ? 'следует (теория тривиальна)' : 'следует'; }
  else if (r.accepted === true) { cls.push('yes'); mark = '✓'; title += 'принято'; }
  else if (r.accepted === false) { cls.push('no'); mark = '✗'; title += 'не принято'; }
  else { cls.push('no'); mark = '✗'; title += 'не следует'; }
  if (extra.diff) cls.push('diff');
  if (extra.cp) cls.push('cp');
  if (S.sel.query === q.id && S.sel.logic === id) cls.push('on');
  const triv = S.analysis.trivial && S.analysis.trivial[id];
  return h('button', { class: cls.join(' '), title, onclick: (e) => { e.stopPropagation(); S.sel.query = q.id; S.sel.logic = id; S.latticeSource = r && r.valid === false && !r.na ? 'counter' : 'models'; S.modelIdx = 0; emit('select'); } },
    h('b', null, mark), extra.label || logicName(id) + (triv ? '·' : ''));
}

const ANS = { 3: 'да', 0: 'нет', 2: 'да и нет', 1: 'не знаю' };
const GL = ['f', 'n', 'b', 't'];
function belnapCell(r, q) {
  const cls = ['v', 'cp'];
  if (S.sel.query === q.id && S.sel.logic === 'BEL') cls.push('on');
  const title = r.na ? 'Белнап: ' + r.na : 'Белнап: компьютеру сказано — «' + ANS[r.value] + '»';
  return h('button', { class: cls.join(' '), title, onclick: (e) => { e.stopPropagation(); S.sel.query = q.id; S.sel.logic = 'BEL'; emit('select'); } },
    r.na ? h('b', null, '—') : h('b', null, glyphEl(GL[r.value], 13)), 'Белнап');
}

function queryCard(q) {
  const a = S.analysis;
  const res = a.queries.find((x) => x.id === q.id);
  const sel = S.sel.query === q.id;
  const card = h('div', { class: 'q' + (sel ? ' sel' : ''), onclick: () => { if (S.sel.query !== q.id) { S.sel.query = q.id; S.latticeSource = 'models'; emit('select'); } } });
  const inp = fxInput(q, null, 'вопрос: что следует?');
  inp.addEventListener('click', (e) => e.stopPropagation());
  const del = h('button', { class: 'x', title: 'убрать вопрос', onclick: (e) => { e.stopPropagation(); pushHistory(); S.d.queries = S.d.queries.filter((x) => x !== q); if (S.sel.query === q.id) S.sel.query = S.d.queries.length ? S.d.queries[0].id : null; emit('all'); } }, '×');
  card.append(h('div', { class: 'q-head' }, inp, del));
  if (q.text) card.append(h('div', { class: 'q-c' }, q.text));
  if (q.err) card.append(h('div', { class: 'ferr' }, q.err.msg));
  if (res) {
    const row = h('div', { class: 'vrow' });
    const cl = res.verdicts.CL;
    if (a.mode === 'chunks') row.append(cell('CP', res.verdicts.CP, q, { cp: true, label: 'отсеки' }));
    if (a.mode === 'witnesses') {
      row.append(belnapCell(a.belnapQ[a.queries.indexOf(res)], q));
      const disc = a.discussion[a.queries.indexOf(res)];
      row.append(cell('DISC', disc, q, { cp: true, label: 'дискуссия' }));
    }
    for (const id of S.logics) {
      const r = res.verdicts[id];
      const diff = cl && !cl.na && r && !r.na && r.valid !== cl.valid;
      row.append(cell(id, r, q, { diff }));
    }
    card.append(row);
  }
  return card;
}

function detail() {
  const a = S.analysis;
  const q = S.d.queries.find((x) => x.id === S.sel.query);
  if (!q || !q.formula) return null;
  const res = a.queries.find((x) => x.id === q.id);
  if (!res) return null;
  const id = S.sel.logic;
  const box = h('div', { class: 'verdict-detail' });
  if (id === 'CP') {
    const r = res.verdicts.CP;
    const out = S.d.chunks.find((c) => c.id === S.d.output);
    box.append(h('h3', null, 'Порция и просачивание'));
    if (r.na) box.append(h('p', null, r.na));
    else {
      box.append(h('p', null, (r.valid ? 'Следует' : 'Не следует') + ' в выходном отсеке «' + (out ? out.name : S.d.output) + '» после всех просачиваний.'));
      if (r.broken) box.append(h('p', { class: 'trivial' }, 'Выходной отсек прорван: в него просочилось противоречие, и он тривиален. Сузьте фильтры каналов.'));
      const cl = res.verdicts.CL;
      if (cl && cl.valid && !r.broken) box.append(h('p', { class: 'lede' }, 'Классическая логика на всей теории сразу тоже «выводит» это — но вместе с чем угодно: теория в целом противоречива.'));
    }
    return box;
  }
  if (id === 'BEL') {
    const r = a.belnapQ[a.queries.indexOf(res)];
    box.append(h('h3', null, 'Как должен думать компьютер (Белнап)'));
    if (r.na) { box.append(h('p', null, r.na)); return box; }
    box.append(h('p', null, glyphEl(GL[r.value], 15), ' Ответ: «' + ANS[r.value] + '». ' + {
      3: 'Из сказанного следует «' + show(q.formula) + '», а его отрицание — нет.',
      0: 'Из сказанного следует отрицание «' + show(q.formula) + '», а оно само — нет.',
      2: 'Из сказанного следует и «' + show(q.formula) + '», и его отрицание. Машина сообщает о противоречии, но не выводит из него ничего лишнего.',
      1: 'Из сказанного не следует ни «' + show(q.formula) + '», ни его отрицание: об этом машине ничего не сказали.',
    }[r.value]));
    if (r.value === 2 && r.sets && r.sets.length) box.append(h('p', null, 'Противоречие уходит, если не слушать ' + r.sets.map((set) => set.join(' и ')).join(', или ') + '.'));
    if (r.value === 2 && r.sets === null) box.append(h('p', { class: 'lede' }, 'Источников больше десяти — наборы виноватых не перебираются.'));
    box.append(h('p', { class: 'lede' }, 'Ответ — нижняя грань по информации во всех установках, совместимых со сказанным: «да» — если вопрос сказан истинным во всех, «нет» — если ложным, оба — если и то и другое. Сводится к двум проверкам FDE: следует ли вопрос и следует ли его отрицание.'));
    const disc = a.discussion[a.queries.indexOf(res)];
    if (disc && !disc.na && r.value === 2 && disc.accepted === false) box.append(h('p', { class: 'lede' }, 'Сравните с дискуссией Яськовского: там этот вопрос не принят — никто из свидетелей не держится его целиком.'));
    return box;
  }
  if (id === 'DISC') {
    const disc = a.discussion[a.queries.indexOf(res)];
    box.append(h('h3', null, 'Дискуссия по Яськовскому'));
    if (disc.na) box.append(h('p', null, disc.na));
    else if (disc.accepted) box.append(h('p', null, 'Принято: при любом доопределении молчания хотя бы один свидетель держится «' + show(q.formula) + '».'));
    else {
      const ws = S.d.witnesses.filter((w) => S.d.statements.some((s) => s.witness === w.id));
      box.append(h('p', null, 'Не принято. Пример доопределения: ' + disc.worlds.map((w, i) => (ws[i] ? ws[i].id : '?') + ' — ' + Object.keys(w).sort().map((x) => (w[x] ? '' : '¬') + x).join(' ')).join('; ') + '. Никто здесь не держится вывода.'));
    }
    box.append(h('p', { class: 'lede' }, 'Тезис дискуссии принимается, если его держится кто-то из участников (Pos). Противоречащие друг другу участники не делают дискуссию тривиальной; тривиальна она, только если кто-то противоречит сам себе.'));
    return box;
  }
  const L = logicInfo(id) || S.userSpecs.find((u) => u.id === id);
  box.append(h('h3', null, (L ? L.name : id)));
  for (const line of res.explain[id] || []) {
    const m = /правило «([^»]+)»/.exec(line);
    box.append(h('p', null, line, m ? h('button', { class: 'btn small', style: { marginLeft: '6px' }, onclick: () => { S.atlasFocus = m[1]; S.tab = 'atlas'; emit('tab'); } }, 'в атлас') : null));
  }
  const r = res.verdicts[id];
  const tools = h('div', { class: 'tools' });
  if (r && r.valid === false && r.counter) tools.append(h('button', { class: 'btn small', onclick: () => { S.view = 'lattice'; S.latticeSource = 'counter'; emit('view'); } }, 'контрпример на решётке'));
  if (['FDE', 'K3', 'LP'].includes(id)) tools.append(h('button', { class: 'btn small', onclick: () => { S.view = 'tableau'; S.tabLogic = id; emit('view'); } }, 'дерево таблиц'));
  if (r && r.worlds) tools.append(h('button', { class: 'btn small', onclick: () => { S.view = 'lattice'; S.latticeSource = 'counter'; emit('view'); } }, 'миры на поле'));
  if (tools.childNodes.length) box.append(tools);
  if (L && L.note) box.append(h('p', { class: 'lede' }, L.note));
  return box;
}

function logicPicker() {
  const all = LOGIC_ORDER.concat(S.userSpecs.map((u) => u.id));
  return h('details', { class: 'raw' }, h('summary', null, 'Какие логики сравнивать'),
    h('div', { class: 'logic-pick' }, all.map((id) => {
      const cb = h('input', { type: 'checkbox', checked: S.logics.includes(id) });
      cb.addEventListener('change', () => {
        if (cb.checked && !S.logics.includes(id)) S.logics = all.filter((x) => x === id || S.logics.includes(x));
        if (!cb.checked) S.logics = S.logics.filter((x) => x !== id);
        if (!S.logics.length) S.logics = ['LP'];
        emit('all');
      });
      const L = logicInfo(id) || S.userSpecs.find((u) => u.id === id);
      return h('label', { title: L ? L.name : id }, cb, logicName(id));
    })));
}

export function renderRight(root) {
  const scroll = root.scrollTop;
  clear(root);
  const a = S.analysis;
  root.append(h('div', { class: 'panel-h' }, h('h2', null, 'Паспорт вопроса')));
  if (!a) return;
  const triv = Object.entries(a.trivial || {}).filter(([id, v]) => v && S.logics.includes(id)).map(([id]) => logicName(id));
  root.append(h('p', { class: 'lede' }, 'Столбики — логики. ✓ следует, ✗ не следует, — не определено. Рамка — расходится с классикой. Щелчок — объяснение.'));
  if (triv.length && a.mode !== 'chunks') root.append(h('p', { class: 'trivial' }, 'Теория тривиальна (нет моделей) в: ' + triv.join(', ') + ' — там следует всё. Помечено точкой.'));
  for (const q of S.d.queries) root.append(queryCard(q));
  const add = h('input', { class: 'fx', placeholder: 'новый вопрос…', spellcheck: 'false' });
  const go = () => {
    const v = add.value.trim();
    if (!v) return;
    try { parseFormula(v); } catch (e) { add.classList.add('bad'); add.title = e.message; return; }
    addQuery(v);
    emit('all');
  };
  add.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  root.append(h('div', { class: 'add-row' }, add, h('button', { class: 'btn small', onclick: go }, '+')));
  const det = detail();
  if (det) root.append(det);
  root.append(logicPicker());
  root.append(h('div', { class: 'legend' },
    ['t', 'f', 'b', 'n', 'e'].map((g) => h('span', null, glyphEl(g, 14), { t: 'истинно', f: 'ложно', b: 'пресыщение', n: 'лакуна', e: 'пустота' }[g]))));
  root.scrollTop = scroll;
}

export { userLogicsFrom };

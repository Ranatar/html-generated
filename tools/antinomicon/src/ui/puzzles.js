// Загадки: проверка вычислением — годится любое верное решение.
import { h, clear } from './dom.js';
import { PUZZLES } from '../data/puzzles.js';
import { RULES } from '../data/rules.js';
import { parseFormula, show, atomsOfAll } from '../core/formula.js';
import { entails } from '../core/engine.js';
import { MATRIX, logicInfo } from '../core/logics.js';
import { evalM } from '../core/matrix.js';
import { glyphEl } from './glyph.js';
import { logicName } from './right.js';

const KIND = { counter: 'Найдите контрмодель', which: 'Какая это логика?', defuse: 'Обезвредьте взрыв', prove: 'Докажите' };
let idx = 0;
const solved = new Set();
const local = {};

export function renderPuzzles(root) {
  clear(root);
  const z = PUZZLES[idx];
  root.append(
    h('h2', null, 'Загадки'),
    h('p', { class: 'lede' }, 'Ответ проверяется вычислением, а не сравнением с заготовкой: верно любое решение, которое делает то, что просят.'),
    h('div', { class: 'pz-nav' },
      h('button', { class: 'btn', onclick: () => { idx = (idx - 1 + PUZZLES.length) % PUZZLES.length; renderPuzzles(root); } }, '◀'),
      h('span', { class: 'score' }, (idx + 1) + ' из ' + PUZZLES.length + ' · решено ' + solved.size),
      h('button', { class: 'btn', onclick: () => { idx = (idx + 1) % PUZZLES.length; renderPuzzles(root); } }, '▶'),
      Object.entries(KIND).map(([k, l]) => h('button', { class: 'btn small', onclick: () => { idx = PUZZLES.findIndex((p) => p.kind === k); renderPuzzles(root); } }, l))),
    h('div', { class: 'pz' }, h('h3', null, KIND[z.kind] + (solved.has(z.id) ? ' ✓' : '')), body(z, root)));
}

function body(z, root) {
  const st = local[z.id] = local[z.id] || {};
  const res = h('div', { class: 'res' });
  const ok = (msg) => { res.className = 'res ok'; res.textContent = msg; solved.add(z.id); };
  const bad = (msg) => { res.className = 'res bad'; res.textContent = msg; };
  if (z.kind === 'counter') {
    const m = MATRIX[z.logic];
    const prem = z.prem.map(parseFormula), concl = parseFormula(z.concl);
    const atoms = atomsOfAll(prem.concat([concl]));
    st.val = st.val || Object.fromEntries(atoms.map((a) => [a, m.k - 1]));
    const box = h('div', { class: 'vals' }, atoms.map((a) => h('button', { onclick: () => { st.val[a] = (st.val[a] + 1) % m.k; renderPuzzles(root); } }, h('b', { class: 'f' }, a), glyphEl(m.glyph[st.val[a]], 14), m.values[st.val[a]])));
    const check = () => {
      const pd = prem.map((f) => m.isD[evalM(m, f, st.val)]);
      const cd = m.isD[evalM(m, concl, st.val)];
      if (pd.every(Boolean) && !cd) ok('Верно: посылки обозначены, а вывод — нет. Значит, в ' + z.logic + ' это не следует.');
      else if (!pd.every(Boolean)) bad('Не все посылки обозначены: ' + prem.filter((_, i) => !pd[i]).map((f) => show(f)).join(', ') + '.');
      else bad('Вывод тоже обозначен. Попробуйте другие значения.');
    };
    return h('div', null,
      h('p', null, 'Логика ', h('b', null, logicInfo(z.logic).name), '. Расставьте значения атомов так, чтобы посылки были обозначены, а вывод — нет.'),
      h('p', { class: 'f' }, (prem.length ? prem.map((f) => show(f)).join(', ') : '∅') + '  ⊭  ' + show(concl)),
      h('p', { class: 'lede' }, 'Обозначены: ' + m.designated.map((i) => m.values[i]).join(', ') + '. Щелчок по атому меняет значение.'),
      box, h('button', { class: 'btn primary', onclick: check }, 'проверить'), h('button', { class: 'btn', onclick: () => { res.className = 'res'; res.textContent = 'Подсказка: ' + z.hint; } }, 'подсказка'), res);
  }
  if (z.kind === 'which') {
    const rows = z.rules.map((rid) => RULES.find((r) => r.id === rid));
    const truth = rows.map((r) => entails(z.answer, r.prem.map(parseFormula), parseFormula(r.concl)).valid);
    return h('div', null,
      h('p', null, 'Вот как неизвестная логика ведёт себя на четырёх схемах. Что это за логика?'),
      h('table', { class: 'atlas' }, h('tbody', null, rows.map((r, i) => h('tr', null, h('td', { class: 'r' }, r.name, h('span', { class: 'f' }, (r.prem.length ? r.prem.join(', ') : '') + ' ⊨ ' + r.concl)), h('td', { class: 'c ' + (truth[i] ? 'yes' : 'no') }, truth[i] ? '✓' : '✗'))))),
      h('div', { class: 'pz-nav' }, z.options.map((o) => h('button', { class: 'btn', onclick: () => {
        const prof = rows.map((r) => entails(o, r.prem.map(parseFormula), parseFormula(r.concl)).valid);
        if (prof.every((v, i) => v === truth[i])) ok('Да, это ' + logicInfo(o).name + '.');
        else bad(logicName(o) + ' ведёт себя иначе: ' + rows.map((r, i) => r.name + ' ' + (prof[i] ? '✓' : '✗')).join(', ') + '.');
      } }, logicName(o)))), res);
  }
  if (z.kind === 'defuse') {
    const prem = z.prem.map(parseFormula), concl = parseFormula(z.concl);
    st.off = st.off || new Set();
    const min = minimalCut(z.logic, prem, concl);
    const list = h('div', { class: 'stl' }, prem.map((f, i) => {
      const cb = h('input', { type: 'checkbox', checked: !st.off.has(i) });
      cb.addEventListener('change', () => { if (cb.checked) st.off.delete(i); else st.off.add(i); });
      return h('label', null, cb, show(f));
    }));
    const check = () => {
      const kept = prem.filter((_, i) => !st.off.has(i));
      const r = entails(z.logic, kept, concl);
      if (r.valid) bad('«' + show(concl) + '» всё ещё следует: противоречие осталось.');
      else if (st.off.size > min) bad('Взрыв обезврежен, но убрано ' + st.off.size + '. Можно обойтись ' + min + '.');
      else ok('Обезврежено минимальным вмешательством: убрано ' + st.off.size + '.');
    };
    return h('div', null, h('p', null, 'В классике из этих утверждений следует «' + show(concl) + '» — как и всё остальное. Снимите как можно меньше утверждений, чтобы это прекратилось. ' + (z.note || '')), list,
      h('button', { class: 'btn primary', onclick: check }, 'проверить'), res);
  }
  if (z.kind === 'prove') {
    const prem = z.prem.map(parseFormula), concl = parseFormula(z.concl);
    const inp = h('input', { class: 'fx', placeholder: 'ещё одна посылка', value: st.ans || '', style: { maxWidth: '320px' } });
    inp.addEventListener('input', () => { st.ans = inp.value; });
    const check = () => {
      let f;
      try { f = parseFormula(inp.value); } catch (e) { bad(e.message); return; }
      const r = entails(z.logic, prem.concat([f]), concl);
      if (r.na) { bad(r.na); return; }
      if (!r.valid) { bad('Не следует и с ней. ' + (r.counter ? 'Контрпример: ' + Object.entries(r.counter).filter(([k]) => !k.startsWith('__')).map(([a, v]) => a + ' = ' + (logicInfo(z.logic).glyph || [])[v]).join(', ') + '.' : '')); return; }
      if (entails(z.logic, [f], concl).valid) { bad('Эта посылка одна уже даёт вывод — старые посылки не понадобились. Нужна такая, что работает вместе с ними.'); return; }
      ok('Да: с «' + show(f) + '» вывод следует в ' + z.logic + ', а сама по себе она его не даёт.');
    };
    return h('div', null, h('p', null, 'Логика ', h('b', null, logicInfo(z.logic).name), '. Добавьте одну посылку, чтобы «' + show(concl) + '» стало следовать. ' + (z.note || '')),
      h('p', { class: 'f' }, prem.map((f) => show(f)).join(', ') + ', ?  ⊨  ' + show(concl)), inp, ' ', h('button', { class: 'btn primary', onclick: check }, 'проверить'), res);
  }
  return h('p', null, '?');
}

function minimalCut(logic, prem, concl) {
  const n = prem.length;
  for (let size = 0; size <= n; size++) {
    const rec = (start, chosen) => {
      if (chosen.length === size) return !entails(logic, prem.filter((_, i) => !chosen.includes(i)), concl).valid;
      for (let i = start; i < n; i++) if (rec(i + 1, chosen.concat([i]))) return true;
      return false;
    };
    if (rec(0, [])) return size;
  }
  return n;
}

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFormula as P, show, key, atomsOfAll } from '../src/core/formula.js';
import { MATRIX } from '../src/core/logics.js';
import { entails } from '../src/core/engine.js';
import { buildTableau } from '../src/core/tableau.js';
import { entailsC1 } from '../src/core/c1.js';
import { entailsD2, discussionAccepts } from '../src/core/d2.js';
import { permeate, chunkEntails } from '../src/core/chunks.js';
import { belnapValues } from '../src/core/witnesses.js';
import { entailsM, satisfiable } from '../src/core/entail.js';
import { parseDossier, serializeDossier } from '../src/core/dossier.js';
import { CASES } from '../src/data/cases.js';

const E = (id, prem, concl) => entails(id, prem.map(P), concl === null ? null : P(concl));
const yes = (id, prem, concl) => assert.equal(E(id, prem, concl).valid, true, id + ': ' + prem.join(', ') + ' ⊨ ' + concl);
const no = (id, prem, concl) => assert.equal(E(id, prem, concl).valid, false, id + ': ' + prem.join(', ') + ' ⊭ ' + concl);

// случайные формулы
function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function randFormula(r, atoms, depth, ops = ['not', 'and', 'or', 'imp']) {
  if (depth <= 0 || r() < 0.3) return { t: 'atom', n: atoms[Math.floor(r() * atoms.length)] };
  const op = ops[Math.floor(r() * ops.length)];
  if (op === 'not' || op === 'cons') return { t: op, a: randFormula(r, atoms, depth - 1, ops) };
  return { t: op, a: randFormula(r, atoms, depth - 1, ops), b: randFormula(r, atoms, depth - 1, ops) };
}

test('разбор и запись: круговой тест', () => {
  const r = rnd(7);
  for (let i = 0; i < 500; i++) {
    const f = randFormula(r, ['p', 'q', 'r'], 4, ['not', 'and', 'or', 'imp', 'oimp', 'iff', 'oiff', 'cons']);
    const s = show(f);
    assert.equal(key(P(s)), key(f), s);
    assert.equal(key(P(show(f, 'ascii'))), key(f));
  }
  assert.throws(() => P('p & '), /оборвалась/);
  assert.throws(() => P('(p'), /скобки/);
  assert.throws(() => P('P'), /строчными/);
});

test('учебные факты (Priest 2008, гл. 7–8)', () => {
  no('LP', ['p', '~p'], 'q'); yes('K3', ['p', '~p'], 'q'); yes('CL', ['p', '~p'], 'q');
  no('LP', ['p', '~p | q'], 'q');
  yes('LP', [], 'p | ~p'); no('K3', [], 'p | ~p'); no('FDE', [], 'p | ~p');
  no('LP', ['p', 'p -> q'], 'q'); yes('RM3', ['p', 'p => q'], 'q');
  no('FDE', ['p & ~p'], 'q | ~q'); // 8.10 (i)
  yes('FDE', ['p & (q | r)'], '(p & q) | (p & r)');
  no('FDE', ['p', '~(p & ~q)'], 'q'); // (k)
  yes('K3', ['p & ~p'], 'q'); no('FDE', ['p & ~p'], 'q');
  no('K3', [], 'p -> p'); yes('L3', [], 'p => p');
  // 7.4.4 и 7.4.5
  no('LP', ['p & ~p'], 'q');
  // 8.10 (h): p ∧ ¬p ⊨ p ∨ ¬p верно и в FDE (p = b), а (i) p ∧ ¬p ⊨ q ∨ ¬q — нет
  yes('FDE', ['p & ~p'], 'p | ~p');
  yes('LP', ['p & ~p'], 'p | ~p'); yes('K3', ['p & ~p'], 'p | ~p');
});

test('таблица 7.5.2 Приста: условные в K3, Ł3, LP, RM3 (⊃ = своя импликация)', () => {
  const rows = [
    [['q'], 'p => q', [1, 1, 1, 0]],
    [['~p'], 'p => q', [1, 1, 1, 0]],
    [['(p & q) => r'], '(p => r) | (q => r)', [1, 1, 1, 1]],
    [['(p => q) & (r => s)'], '(p => s) | (r => q)', [1, 1, 1, 1]],
    [['~(p => q)'], 'p', [1, 1, 1, 1]],
    [['p => r'], '(p & q) => r', [1, 1, 1, 1]],
    [['p => q', 'q => r'], 'p => r', [1, 1, 0, 1]],
    [['p => q'], '~q => ~p', [1, 1, 1, 1]],
    [[], 'p => (q | ~q)', [0, 0, 1, 0]],
    [[], '(p & ~p) => q', [0, 0, 1, 0]],
  ];
  ['K3', 'L3', 'LP', 'RM3'].forEach((id, j) => {
    for (const [pr, c, ticks] of rows) assert.equal(E(id, pr, c).valid, !!ticks[j], id + ': ' + pr.join(', ') + ' ⊨ ' + c);
  });
});

test('таблицы Приста совпадают с перебором (FDE, K3, LP; 5000 случайных вопросов)', () => {
  const r = rnd(11);
  for (let i = 0; i < 5000; i++) {
    const n = 1 + Math.floor(r() * 3);
    const prem = Array.from({ length: n }, () => randFormula(r, ['p', 'q', 'r'], 3));
    const concl = randFormula(r, ['p', 'q', 'r'], 3);
    for (const id of ['FDE', 'K3', 'LP']) {
      const brute = entailsM(MATRIX[id], prem, concl).valid;
      const tab = buildTableau(id, prem, concl);
      assert.equal(tab.valid, brute, id + ' ' + prem.map((f) => show(f)).join(', ') + ' ⊨ ' + show(concl));
    }
  }
});

test('LPm (Priest 1991): классика на непротиворечивом, карантин на противоречивом', () => {
  yes('LPm', ['p | q', '~p'], 'q');
  yes('LPm', ['p | q', '~p', 'r', '~r'], 'q');
  no('LPm', ['p', '~p'], 'q');
  no('LPm', ['p | q', '~p', 'p'], 'q');
  // на выполнимых классически посылках LPm совпадает с CL
  const r = rnd(5);
  let checked = 0;
  for (let i = 0; i < 1500; i++) {
    const prem = Array.from({ length: 2 }, () => randFormula(r, ['p', 'q', 'r'], 3));
    if (!satisfiable(MATRIX.CL, prem)) continue;
    const c = randFormula(r, ['p', 'q', 'r'], 3);
    assert.equal(entails('LPm', prem, c).valid, entails('CL', prem, c).valid, prem.map((f) => show(f)).join(', ') + ' ⊨ ' + show(c));
    checked++;
  }
  assert.ok(checked > 500);
});

test('C1: аксиомы da Costa 1974 общезначимы', () => {
  const ax = ['A => (B => A)', '(A => B) => ((A => (B => C)) => (A => C))', 'A & B => A', 'A & B => B', 'A => (B => A & B)',
    'A => A | B', 'B => A | B', '(A => C) => ((B => C) => (A | B => C))', 'A | ~A', '~~A => A',
    '@B => ((A => B) => ((A => ~B) => ~A))', '@A & @B => @(A & B)', '@A & @B => @(A | B)', '@A & @B => @(A => B)'];
  const inst = [['p', 'q', 'r'], ['~p', 'p & q', 'q'], ['p => q', '~~q', 'p | r'], ['@p', '~q', 'p']];
  for (const s of ax) for (const [a, b, c] of inst) {
    const f = P(s.replace(/A/g, '(' + a + ')').replace(/B/g, '(' + b + ')').replace(/C/g, '(' + c + ')'));
    assert.equal(entailsC1([], f).valid, true, 'C1 ⊨ ' + show(f));
  }
  // modus ponens
  yes('C1', ['p', 'p => q'], 'q');
});

test('C1: схемы, не общезначимые по Теореме 2 da Costa', () => {
  const bad = ['~p => (p => q)', '~p => (p => ~q)', 'p => (~p => q)', 'p => (~p => ~q)', 'p & ~p => q', 'p & ~p => ~q',
    '(p => q) => ((p => ~q) => ~p)', 'p => ~~p', '(p <=> ~p) => q', '(p <=> ~p) => ~q', '~(p & ~p)', '(p | q) & ~p => q',
    'p | q => (~p => q)', '(p => q) => (~q => ~p)', 'p <=> ~~p'];
  for (const s of bad) assert.equal(entailsC1([], P(s)).valid, false, 'C1 ⊭ ' + s);
});

test('C1: квазиматрицы da Costa & Alves 1977 — примеры и свойства из статьи', () => {
  assert.equal(entailsC1([], P('~(p | q) => ~p & ~q')).valid, false); // пример 1: не общезначима
  assert.equal(entailsC1([], P('~(p & q) => ~p | ~q')).valid, true); // пример 2: общезначима
  assert.equal(entailsC1([], P('@(p & ~p)')).valid, true); // §4: (A ∧ ¬A)° общезначима в C1
  assert.equal(entailsC1([], P('@(~p & p)')).valid, true);
  assert.equal(entailsC1([], P('((p => q) => p) => p')).valid, true); // закон Пирса (позитивная классика)
  // сильное отрицание ¬*A = ¬A ∧ A° ведёт себя классически
  const sn = (a) => '(~(' + a + ') & @(' + a + '))';
  assert.equal(entailsC1([], P('(p => q) => ((p => ' + sn('q') + ') => ' + sn('p') + ')')).valid, true);
  assert.equal(entailsC1([], P(sn('p') + ' => (p => q)')).valid, true);
  assert.equal(entailsC1([], P('p | ' + sn('p'))).valid, true);
  // Лемма 4: v(A°) = 0 ⇔ v(A) = v(¬A) = 1
  assert.equal(entailsC1([P('~@p')], P('p & ~p')).valid, true);
  assert.equal(entailsC1([P('p & ~p')], P('~@p')).valid, true);
});

test('C1: Теорема 3 и 5 da Costa (выводимые схемы)', () => {
  yes('C1', [], '(p => ~p) => ~p');
  yes('C1', [], '(~p => p) => p');
  yes('C1', [], '@p => @~p');
  yes('C1', ['@q', 'p => q', 'p => ~q'], '~p');
  yes('C1', ['p', '~p', '@p'], 'q');
});

test('C1: Теорема 4 — с ∘ при атомах C1 совпадает с классикой (случайные вопросы)', () => {
  const r = rnd(3);
  for (let i = 0; i < 600; i++) {
    const prem = Array.from({ length: 1 + Math.floor(r() * 2) }, () => randFormula(r, ['p', 'q'], 3, ['not', 'and', 'or', 'oimp']));
    const c = randFormula(r, ['p', 'q'], 3, ['not', 'and', 'or', 'oimp']);
    const atoms = atomsOfAll(prem.concat([c]));
    const cl = entailsM(MATRIX.CL, prem, c).valid;
    const c1 = entailsC1(prem, c).valid;
    if (c1) assert.equal(cl, true, 'C1 ⊆ CL: ' + prem.map((f) => show(f)).join(', ') + ' ⊨ ' + show(c));
    const withCirc = prem.concat(atoms.map((a) => ({ t: 'cons', a: { t: 'atom', n: a } })));
    assert.equal(entailsC1(withCirc, c).valid, cl, 'Т.4: ' + withCirc.map((f) => show(f)).join(', ') + ' ⊨ ' + show(c));
  }
});

test('D2 Яськовского', () => {
  no('D2', ['p', '~p'], 'q');
  yes('D2', ['p & ~p'], 'q');
  no('D2', ['p', '~p'], 'p & ~p');
  yes('D2', ['p', 'p => q'], 'q');
  yes('D2', [], '(p & ~p) => q'); // D25
  yes('D2', [], '~(p & ~p)'); // D24
  yes('D2', [], 'p => p'); // D21: Cd pp — тезис D2 (хотя в M2 — только Pos Cd pp)
  // Методологическая теорема 1: классические тезисы в C, E, A после замены C→Cd, E→Ed — тезисы D2
  const r = rnd(9);
  let n = 0;
  for (let i = 0; i < 2000 && n < 150; i++) {
    const f = randFormula(r, ['p', 'q', 'r'], 3, ['imp', 'iff', 'or']);
    if (!entailsM(MATRIX.CL, [], f).valid) continue;
    const swap = (g) => g.t === 'atom' ? g : { t: g.t === 'imp' ? 'oimp' : g.t === 'iff' ? 'oiff' : g.t, a: swap(g.a), b: g.b && swap(g.b) };
    assert.equal(entailsD2([], swap(f)).valid, true, 'D2 ⊨ ' + show(swap(f)));
    n++;
  }
  assert.ok(n > 20);
});

test('Свидетели: Белнап и дискуссия', () => {
  const bv = belnapValues(['p', 'q', 'r'], [
    { witness: 'a', atom: 'p', say: 'yes' }, { witness: 'b', atom: 'p', say: 'no' }, { witness: 'a', atom: 'q', say: 'yes' },
  ]);
  assert.deepEqual([bv.p.value, bv.q.value, bv.r.value], [2, 3, 1]);
  const acc = discussionAccepts([[P('p'), P('q')], [P('~p')]], P('p & q'));
  assert.equal(acc.accepted, true);
  assert.equal(discussionAccepts([[P('p')], [P('~p')]], P('p & ~p')).accepted, false);
  assert.equal(discussionAccepts([[P('p')], [P('~p')]], P('p')).accepted, true);
});

test('Порция и просачивание: бесконечно малые в миниатюре', () => {
  // S: e ≠ 0 (n), деление (n -> d), d -> res1 ; T: e = 0 (~n), res1 & ~n -> res
  const S = { id: 'S', name: 'источник', formulas: [P('n'), P('n -> d'), P('d -> h')] };
  const T = { id: 'T', name: 'цель', formulas: [P('~n'), P('h & ~n -> g')] };
  const res = permeate([S, T], [{ from: 'S', to: 'T', filter: { kind: 'atoms', atoms: ['h'] } }]);
  assert.equal(chunkEntails(res, 'T', P('g')).valid, true);
  assert.equal(chunkEntails(res, 'T', P('n')).valid, false);
  assert.equal(res.state.every((s) => !s.broken), true);
  const leak = permeate([S, T], [{ from: 'S', to: 'T', filter: { kind: 'all' } }]);
  assert.equal(leak.state.find((s) => s.id === 'T').broken, true);
});

test('Катушкоти: пустота заразна, добавление не проходит', () => {
  no('FDEe', ['p'], 'p | q');
  yes('FDEe', ['p & q'], 'p');
  no('FDEe', ['p', '~p'], 'q');
});

test('LFI1: взрыв только при ∘', () => {
  no('LFI1', ['p', '~p'], 'q');
  yes('LFI1', ['p', '~p', '@p'], 'q');
  yes('LFI1', ['p', 'p => q'], 'q');
});

test('досье: круговой тест и казусы', () => {
  for (const c of CASES) {
    const d = parseDossier(c.text);
    assert.deepEqual(d.errors, [], c.id + ': ' + JSON.stringify(d.errors));
    const again = parseDossier(serializeDossier(d));
    assert.equal(serializeDossier(again), serializeDossier(d), c.id);
  }
});

test('казусы дают записанные вердикты', () => {
  for (const c of CASES) {
    if (!c.expect) continue;
    const d = parseDossier(c.text);
    const prem = d.statements.filter((s) => s.role === 'axiom').map((s) => s.formula);
    for (const [q, logic, val] of c.expect) {
      const r = entails(logic, prem, P(q));
      assert.equal(r.valid, val, c.id + ': ' + logic + ' ' + q);
    }
  }
});

import { PUZZLES } from '../src/data/puzzles.js';
import { RULES } from '../src/data/rules.js';
test('загадки решаемы и честны', () => {
  for (const z of PUZZLES) {
    if (z.kind === 'counter') assert.equal(E(z.logic, z.prem, z.concl).valid, false, z.id);
    if (z.kind === 'which') {
      const prof = (id) => z.rules.map((rid) => { const r = RULES.find((x) => x.id === rid); return E(id, r.prem, r.concl).valid; }).join();
      const ans = prof(z.answer);
      for (const o of z.options) if (o !== z.answer) assert.notEqual(prof(o), ans, z.id + ': ' + o + ' неотличима от ' + z.answer);
    }
    if (z.kind === 'defuse') assert.equal(E(z.logic, z.prem, z.concl).valid, true, z.id);
    if (z.kind === 'prove') {
      assert.equal(E(z.logic, z.prem, z.concl).valid, false, z.id + ' уже следует');
      assert.equal(E(z.logic, z.prem.concat([z.ref]), z.concl).valid, true, z.id + ' ref');
      assert.equal(E(z.logic, [z.ref], z.concl).valid, false, z.id + ' ref один');
    }
  }
});

test('LFI1 сверена с Carnielli, Marcos, de Amo 2000 (§2–3)', () => {
  const m = MATRIX.LFI1;
  // матрицы §3 (значения 0, ½, 1 → индексы 0, 1, 2); • A = 1 − |2v(A) − 1|, ∘ := ¬•
  const inc = [0, 2, 0];
  for (let a = 0; a < 3; a++) {
    assert.equal(m.not[a], 2 - a);
    assert.equal(m.cons[a], m.not[inc[a]]);
    for (let b = 0; b < 3; b++) {
      assert.equal(m.and[a][b], Math.min(a, b));
      assert.equal(m.or[a][b], Math.max(a, b));
      assert.equal(m.oimp[a][b], a === 0 ? 2 : b);
    }
  }
  assert.deepEqual(m.designated, [1, 2]);
  no('LFI1', ['p & ~p'], 'q'); // Замечание 2.4: (A ∧ ¬A) → B не выполняется
  yes('LFI1', ['p & ~p & @p'], 'q'); // а (A ∧ ¬A ∧ ¬•A) → B — выполняется
  yes('LFI1', [], '~(p & ~p)'); // ¬(A ∧ ¬A) — тавтология
  no('LFI1', [], '@p'); // ¬•A — нет
  yes('LFI1', ['@~p'], '@p'); yes('LFI1', ['@p'], '@~p'); // Факт 2.2: •¬A ⇔ •A
  yes('LFI1', ['p', '~p & @p'], 'q'); // ∼A = ¬A ∧ ¬•A — сильное отрицание
  yes('LFI1', ['~(p => q)'], 'p & ~q'); yes('LFI1', ['p & ~q'], '~(p => q)'); // (1.6)
  yes('LFI1', ['~(p & q)'], '~p | ~q'); yes('LFI1', ['~(p | q)'], '~p & ~q'); // (1.4), (1.5)
});

test('Катушкоти: предикаты статуса (Priest 2010, §3.2, §4.2)', () => {
  yes('FDE', [], 'T<p> | F<p> | B<p> | N<p>'); // C1 в FDES
  no('FDEe', [], 'T<p> | F<p> | B<p> | N<p>'); // в FDEφS четыре угла могут не исчерпать
  yes('FDEe', [], 'T<p> | F<p> | B<p> | N<p> | E<p>'); // E1
  const S = ['T', 'F', 'B', 'N', 'E'];
  for (const a of S) for (const b of S) if (a < b) yes('FDEe', [], '~(' + a + '<p> & ' + b + '<p>)'); // E2: углы попарно исключают друг друга
  for (const a of ['T', 'F', 'B', 'N']) for (const b of ['T', 'F', 'B', 'N']) if (a < b) yes('FDE', [], '~(' + a + '<p> & ' + b + '<p>)'); // C2
  yes('FDE', ['p'], 'Tr<p>'); yes('FDE', ['Tr<p>'], 'p'); // T-схема как взаимное следование
  no('FDE', ['~p'], '~Tr<p>'); // но не контрапозиция (A = b, Tr⟨A⟩ = t)
  yes('FDE', [], 'Tr<p> | ~Tr<p>'); yes('FDEe', [], 'E<p> | ~E<p>'); // правила T и E
  assert.equal(entails('LP', [], P('Tr<p>')).na !== undefined, true); // вне FDE и FDEφ — не определены
  assert.equal(entails('C1', [], P('Tr<p>')).na !== undefined, true);
});

import { belnapAnswer, silencingSets } from '../src/core/witnesses.js';
test('Белнап: четырёхзначный ответ и составные сообщения', () => {
  const told = ['p | q', '~p', 'p & r'].map(P);
  assert.equal(belnapAnswer(told, P('p')).value, 2); // да и нет
  assert.equal(belnapAnswer(told, P('p | q')).value, 3); // да
  assert.equal(belnapAnswer(told, P('q')).value, 1); // не знаю: из p ∨ q при противоречивом p q не следует
  assert.equal(belnapAnswer(told, P('~r')).value, 0); // нет
  // ответ по литералам совпадает с прежними значениями Белнапа
  assert.equal(belnapAnswer([P('d'), P('~d'), P('g')], P('d')).value, 2);
  assert.equal(belnapAnswer([P('d'), P('~d'), P('g')], P('g')).value, 3);
  assert.equal(belnapAnswer([P('d')], P('w')).value, 1);
  // кто вносит противоречие: наименьшие наборы источников
  const src = [{ id: 'a', formulas: [P('p | q')] }, { id: 'b', formulas: [P('~p')] }, { id: 'c', formulas: [P('p & r')] }];
  assert.deepEqual(silencingSets(src, P('p')), [['b'], ['c']]);
  // протокол: h ∧ c у Белнапа «да и нет», а в дискуссии Яськовского не принят
  const prot = ['h', 'l', '~h', 'c', 'l', '~c'].map(P);
  assert.equal(belnapAnswer(prot, P('h & c')).value, 2);
});

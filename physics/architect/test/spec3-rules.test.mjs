// Независимая проверка R3: компоновка законов (§8.4, T24) и язык конечных миров.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compose, PHASES } from '../src/laws/compose.js';
import { MODULES, lawsOf } from '../src/laws/modules.js';
import { compile } from '../src/observation/rules.js';
import { createWorld } from '../src/core/world.js';
import { makeWorld } from './spec-kit.mjs';

const mod = (id, o = {}) => ({ id, label: `Закон ${id}`, phase: 'dynamics', reads: {}, writes: {}, ...o });
const now = unit => ({ unit, from: 'now' });
const codes = r => r.diagnostics.filter(d => d.severity === 'error').map(d => d.code);
const explained = (r, code, ...mentions) => {
  assert.equal(r.ok, false, `${code}: принято`);
  const d = r.diagnostics.find(q => q.code === code);
  assert.ok(d, `нет ${code}: ${JSON.stringify(r.diagnostics)}`);
  assert.ok(d.path, `${code}: нет пути`);
  assert.ok(d.fix, `${code}: нет способа исправить`);
  for (const m of mentions)
    assert.ok(`${d.path} ${d.message}`.includes(m), `${code}: не назван «${m}»: ${d.path} ${d.message}`);
};
let state = 2024;
const rnd = n => {
  state = (state * 1103515245 + 12345) % 2147483648;
  return Math.floor((state / 2147483648) * n);
};

test('T24 два писателя одного поля — ошибка с путём и способом; с объявленным объединением принимается', () => {
  const two = [mod('a', { writes: { поле: 'L' } }), mod('b', { writes: { поле: 'L' } })];
  explained(compose(two), 'module.writers', 'a', 'b', 'поле');
  const ok = compose(two, { merges: { поле: 'складываются' } });
  assert.equal(ok.ok, true, JSON.stringify(ok.diagnostics));
  const far = [
    mod('a', { writes: { поле: 'L' }, phase: 'space' }),
    mod('b', { writes: { поле: 'L' }, phase: 'rules' }),
  ];
  explained(compose(far), 'module.writers', 'поле');
  explained(compose([...two, mod('c', { writes: { поле: 'L' } })]), 'module.writers', 'поле');
});

test('T24 цикл без задержки — ошибка; через следующий такт разрешён', () => {
  const ring = (n, last) =>
    Array.from({ length: n }, (_, i) =>
      mod(`m${i}`, {
        writes: { [`f${i}`]: 'L' },
        reads: { [`f${(i + n - 1) % n}`]: i === 0 && last ? { unit: 'L', from: 'last' } : now('L') },
      })
    );
  for (const n of [1, 2, 3, 7]) {
    explained(compose(ring(n, false)), 'module.cycle', 'm0');
    const ok = compose(ring(n, true));
    assert.equal(ok.ok, true, `${n}: ${JSON.stringify(ok.diagnostics)}`);
    assert.deepEqual(
      ok.order,
      ring(n).map(m => m.id)
    );
  }
});

test('T24 несовместимые размерности — ошибка и у писателя с читателем, и у двух писателей', () => {
  explained(
    compose([mod('a', { writes: { x: 'L' } }), mod('b', { reads: { x: now('M') } })]),
    'module.units',
    'L',
    'M',
    'x'
  );
  explained(compose([mod('a', { writes: { x: 'L' } }), mod('b', { reads: { x: 'M' } })]), 'module.units', 'L', 'M');
  explained(
    compose([mod('a', { writes: { x: 'L' } }), mod('b', { writes: { x: 'M' } })], { merges: { x: 'сумма' } }),
    'module.units',
    'x'
  );
  // писатель стоит после читателя в списке
  explained(compose([mod('b', { reads: { x: 'M' } }), mod('a', { writes: { x: 'L' } })]), 'module.units');
});

test('§8.4 требования, несовместимость, повтор, фаза, чтение из поздней фазы, чтение ниоткуда', () => {
  explained(compose([mod('a', { requires: ['метрика'] })]), 'module.requires', 'метрика');
  assert.equal(compose([mod('a', { requires: ['метрика'] }), mod('b', { provides: ['метрика'] })]).ok, true);
  explained(compose([mod('a', { conflicts: ['b'] }), mod('b')]), 'module.conflict', 'a', 'b');
  explained(compose([mod('b'), mod('a', { conflicts: ['b'] })]), 'module.conflict', 'a', 'b');
  explained(compose([mod('a'), mod('a')]), 'module.duplicate', 'a');
  explained(compose([mod('a', { phase: 'никогда' })]), 'module.phase', 'a');
  explained(
    compose([mod('a', { phase: 'space', reads: { x: now('L') } }), mod('b', { phase: 'rules', writes: { x: 'L' } })]),
    'module.late',
    'x'
  );
  explained(compose([mod('a', { reads: { x: now('L') } })]), 'module.source', 'x');
});

test('§8.4 несколько ошибок сразу видны все, путь начинается с заданного', () => {
  const r = compose([mod('a', { writes: { x: 'L' }, requires: ['нет'] }), mod('b', { writes: { x: 'M' } }), mod('a')], {
    path: 'laws',
  });
  for (const c of ['module.writers', 'module.requires', 'module.duplicate'])
    assert.ok(codes(r).includes(c), `${c}: ${codes(r)}`);
  for (const d of r.diagnostics) assert.ok(d.path.startsWith('laws'), d.path);
});

test('§8.4 случайные наборы: решение совпадает со своим поиском циклов, порядок верен', () => {
  for (let k = 0; k < 400; k++) {
    const n = 2 + rnd(6),
      list = Array.from({ length: n }, (_, i) => mod(`m${i}`, { phase: PHASES[rnd(3)], writes: { [`f${i}`]: 'L' } }));
    for (const m of list)
      for (let j = 0; j < n; j++) if (rnd(4) === 0) m.reads[`f${j}`] = rnd(3) ? now('L') : { unit: 'L', from: 'last' };
    const phase = m => PHASES.indexOf(m.phase),
      edges = [];
    list.forEach((m, i) =>
      list.forEach((q, j) => {
        if (m.reads[`f${j}`]?.from === 'now') edges.push([j, i]);
      })
    );
    const late = edges.some(([a, b]) => phase(list[a]) > phase(list[b]));
    const reach = list.map(() => new Set());
    for (const [a, b] of edges) reach[a].add(b);
    for (let p = 0; p < n; p++)
      for (let a = 0; a < n; a++) for (const b of [...reach[a]]) for (const c of reach[b]) reach[a].add(c);
    const cyclic = reach.some((s, i) => s.has(i)),
      r = compose(list);
    assert.equal(r.ok, !late && !cyclic, `${JSON.stringify(list)} → ${codes(r)}`);
    if (!r.ok) continue;
    assert.deepEqual([...r.order].sort(), list.map(m => m.id).sort());
    const at = id => r.order.indexOf(id);
    for (const [a, b] of edges) assert.ok(at(`m${a}`) < at(`m${b}`), 'писатель раньше читателя');
    r.order
      .slice(1)
      .forEach((id, i) =>
        assert.ok(phase(list.find(m => m.id === id)) >= phase(list.find(m => m.id === r.order[i])), 'порядок фаз')
      );
  }
});

test('§8.4 порядок объявления модулей на решение не влияет', () => {
  const list = [
    mod('a', { writes: { x: 'L' }, reads: { y: now('L') } }),
    mod('b', { writes: { y: 'L' } }),
    mod('c', { reads: { x: now('L') } }),
  ];
  for (const p of [[0, 1, 2], [2, 1, 0], [1, 2, 0], [2, 0, 1]]) {
    const r = compose(p.map(i => list[i]));
    assert.equal(r.ok, true);
    assert.deepEqual(r.order, ['b', 'a', 'c']);
  }
});

test('§8.4 собственные модули игры: паспорт полон, состав любого профиля без конфликтов', () => {
  for (const m of MODULES) {
    for (const k of ['id', 'label', 'phase', 'parameters', 'observables', 'tests'])
      assert.ok(m[k] !== undefined, `${m.id}: нет ${k}`);
    assert.ok(m.tests.length, `${m.id}: нет проверок`);
  }
  const grid = { n: 4, size: 4 };
  for (const world of [
    makeWorld([]),
    makeWorld([], { evolution: 'on', climate: 'on', noiseSigma: 1 }),
    createWorld({ profile: 'cosmic.v1', seed: 's', params: { structure: 'on', expansion: 'power' }, cosmos: { grid } })
      .world,
    createWorld({ profile: 'galactic.v1', seed: 's', params: {}, bodies: [] }).world,
  ]) {
    const r = lawsOf(world);
    assert.equal(r.ok, true, JSON.stringify(r.diagnostics));
  }
});

test('§8.4 враждебные описания модулей не роняют компоновку', () => {
  for (const list of [
    [],
    [mod('a', { reads: null })],
    [mod('a', { writes: null })],
    [mod('__proto__', { writes: { __proto__: 'L', constructor: 'L' } })],
    [mod('a', { writes: { constructor: 'L' } })],
    [mod('a', { requires: ['toString'] })],
  ]) {
    let r;
    assert.doesNotThrow(() => {
      r = compose(list);
    }, JSON.stringify(list));
    assert.equal(typeof r.ok, 'boolean');
  }
  explained(compose([mod('a', { reads: { toString: now('L') } })]), 'module.source', 'toString');
  explained(compose([mod('a', { requires: ['constructor'] })]), 'module.requires', 'constructor');
});

// ——— язык законов ———
const v = (id, size = 2, init = 0, open = true) => ({ id, label: id, size, init, open });
const def = (vars, rules, o = {}) => ({
  label: 'т',
  vars,
  inputs: ['u'],
  actions: [
    { label: '0', set: {} },
    { label: '1', set: { u: 1 } },
  ],
  rules,
  ...o,
});
const good = d => {
  const r = compile(d);
  assert.ok(r.world, JSON.stringify(r.diagnostics));
  return r.world;
};
const bad = (d, what) => {
  let r;
  assert.doesNotThrow(() => {
    r = compile(d);
  }, what);
  assert.equal(r.world, null, `принято: ${what}`);
  assert.ok(r.diagnostics[0].path && r.diagnostics[0].message, what);
  return r.diagnostics;
};

// Своё дерево выражений: вид 'b' — бит, 'n' — счёт; сила связи по замеру поведения
const POWER = { '?': 0, '∨': 1, '⊕': 2, '∧': 3, '=': 4, '≠': 4, '+': 5, '¬': 6, atom: 7 };
function grow(kind, depth) {
  if (depth === 0) {
    const list = kind === 'b' ? ['a', 'b', 'c', 'u', '0', '1'] : ['p', 'q', '2', '3'];
    return { op: 'atom', t: list[rnd(list.length)] };
  }
  const k = rnd(kind === 'b' ? 8 : 3),
    g = (t = kind) => grow(t, rnd(depth));
  if (kind === 'n') return k === 2 ? { op: '?', c: g('b'), l: g(), r: g() } : k ? { op: '+', l: g(), r: g() } : g();
  if (k < 6) {
    const op = ['⊕', '∧', '∨', '⊕', '∧', '∨'][k];
    return { op, l: g(), r: g() };
  }
  return k === 6
    ? rnd(2)
      ? { op: '¬', l: g() }
      : { op: '?', c: g(), l: g(), r: g() }
    : { op: rnd(2) ? '=' : '≠', l: g('n'), r: g('n') };
}
const value = (e, s) =>
  e.op === 'atom'
    ? e.t in s
      ? s[e.t]
      : Number(e.t)
    : e.op === '?'
      ? value(e.c, s)
        ? value(e.l, s)
        : value(e.r, s)
      : e.op === '¬'
        ? 1 - value(e.l, s)
        : (([x, y]) => ({ '⊕': x ^ y, '∧': x & y, '∨': x | y, '=': +(x === y), '≠': +(x !== y), '+': x + y })[e.op])([
            value(e.l, s),
            value(e.r, s),
          ]);
const ASCII = { '⊕': '^', '∧': '&', '∨': '|', '¬': '!' };
function text(e, full, ascii) {
  if (e.op === 'atom') return e.t;
  const o = (ascii && ASCII[e.op]) || e.op,
    t = (q, min) => {
      const s = text(q, full, ascii);
      return q.op !== 'atom' && (full || POWER[q.op] < min) ? `(${s})` : s;
    };
  if (e.op === '¬') return o + t(e.l, 6);
  if (e.op === '?') return `${t(e.c, 1)} ? ${t(e.l, 1)} : ${t(e.r, 0)}`;
  return `${t(e.l, POWER[e.op])} ${o} ${t(e.r, POWER[e.op] + 1)}`;
}
// «+» по модулю размера приёмника: сравнения сумм внутри формулы контрактом не определены, их не порождаем
const sums = (e, inside = false) =>
  e.op !== 'atom' &&
  ((e.op === '+' && inside) || [e.c, e.l, e.r].some(q => q && sums(q, inside || e.op === '=' || e.op === '≠')));
function check(full, ascii) {
  for (let k = 0; k < 250; k++) {
    let bit, num;
    do {
      bit = grow('b', 4);
    } while (sums(bit) || text(bit, full).length > 180);
    do {
      num = grow('n', 3);
    } while (sums(num) || text(num, full).length > 180);
    const s = { a: rnd(2), b: rnd(2), c: rnd(2), p: rnd(5), q: rnd(5), x: 0, y: 0 },
      size = 3 + rnd(6);
    const w = good(
      def(
        [v('a', 2, s.a), v('b', 2, s.b), v('c', 2, s.c), v('p', 5, s.p), v('q', 5, s.q), v('x'), v('y', size)],
        [`x' = ${text(bit, full, ascii)}`, `y' = ${text(num, full, ascii)}`]
      )
    );
    for (const u of [0, 1]) {
      const n = w.next(w.init, u);
      assert.equal(n.x, value(bit, { ...s, u }), `${text(bit, full, ascii)} при ${JSON.stringify({ ...s, u })}`);
      assert.equal(
        n.y,
        value(num, { ...s, u }) % size,
        `${text(num, full, ascii)} mod ${size} при ${JSON.stringify({ ...s, u })}`
      );
    }
  }
}
test('§8.4 язык законов: случайные формулы со скобками считаются как своим вычислителем', () => {
  check(true, false);
  check(true, true);
});
test('§8.4 язык законов: без лишних скобок, приоритеты ¬ > + > = ≠ > ∧ > ⊕ > ∨ > ?: (по замеру, в контракте нет)', () =>
  check(false, false));

test('§8.4 справа старые значения, со штрихом — новые, порядок строк не важен', () => {
  const vars = [v('x', 2, 1), v('m', 2, 0), v('k', 2, 0)];
  const w = good(def(vars, ["x' = m", "m' = x", "k' = x' ∨ m'"])),
    n = w.next(w.init, 0);
  assert.deepEqual(n, { x: 0, m: 1, k: 1 });
  const rules = ["k' = m'", "m' = ¬x'", "x' = x ⊕ u"];
  for (const order of [[0, 1, 2], [2, 1, 0], [1, 2, 0]]) {
    const q = good(
      def(
        vars,
        order.map(i => rules[i])
      )
    );
    assert.deepEqual(q.next(q.init, 1), { x: 0, m: 1, k: 1 });
  }
  const still = good(def(vars, ["x' = ¬x"]));
  assert.deepEqual(still.next(still.init, 0), { x: 0, m: 0, k: 0 }, 'переменная без закона хранит значение');
  assert.deepEqual(w.init, { x: 1, m: 0, k: 0 }, 'начало не изменено');
});

test('T24 язык законов: два писателя, цикл новых значений, несовместимые размеры — отказ с путём и способом', () => {
  const vars = [v('x'), v('m'), v('n', 8)];
  for (const [rules, what] of [
    [["x' = u", "x' = m"], 'два закона одной переменной'],
    [["x' = m'", "m' = x'"], 'цикл'],
    [["x' = x'"], 'петля'],
    [["x' = n"], 'счёт в бит'],
    [["n' = x = m"], 'бит в счёт'],
    [["x' = n ∧ m"], 'логика над счётом'],
    [["x' = n ? 1 : 0"], 'условие-счёт'],
  ]) {
    const d = bad(def(vars, rules), what);
    assert.ok(
      d.some(q => q.fix),
      `${what}: нет способа исправить — ${d[0].message}`
    );
  }
});

test('§8.4 язык законов: мусор отклоняется без исключений', () => {
  const vars = [v('x')],
    failed = [],
    bad = (d, what) => {
      try {
        const r = compile(d);
        if (r.world) failed.push(`принято: ${what}`);
        else if (!r.diagnostics[0]?.message) failed.push(`без сообщения: ${what}`);
      } catch (e) {
        failed.push(`исключение: ${what}: ${e.message}`);
      }
    };
  for (const r of [
    '',
    ' ',
    "x'",
    "x' =",
    "x' = ",
    'x = 1',
    "x' = y",
    "x' = x x",
    "x' = (x",
    "x' = x)",
    "x' = x ?",
    "x' = x ? 1",
    "x' = ⊕",
    "x' = ¬",
    "y' = x",
    "u' = x",
    "x' = process.exit()",
    "x' = x; x' = 1",
    "x' = 1e9",
    "x' = 0x1",
    "x' = -1",
    "x' = toString",
    "__proto__' = 1",
    "x' = " + '('.repeat(5000),
    "x' = " + '¬'.repeat(5000) + 'x',
    null,
    5,
    {},
    [],
  ])
    bad(def(vars, [r]), String(r).slice(0, 40));
  for (const q of [
    v('x', 1),
    v('x', 65),
    v('x', 2, 2),
    v('x', 2, -1),
    v('x', 2, 0.5),
    v('x', NaN),
    v('', 2),
    v('x y', 2),
    v('1', 2),
    v("x'", 2),
    v('u', 2),
    null,
    5,
  ])
    bad(def([q], []), `переменная ${JSON.stringify(q)}`);
  bad(def([v('x'), v('x')], []), 'повтор имени');
  bad(def([v('x', 2, 0, false)], []), 'нет ни одной видимой переменной');
  for (const d of [
    null,
    undefined,
    5,
    {},
    { vars: [] },
    def(null, []),
    def(vars, [], { actions: [] }),
    def(vars, [], { actions: [{ label: 'x', set: { нет: 1 } }] }),
    def(vars, [], { inputs: ['x'] }),
  ])
    bad(d, JSON.stringify(d)?.slice(0, 80));
  assert.deepEqual(failed, []);
});

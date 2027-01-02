// §15.3: законы и приборы из файла — проверка описаний, действие, пределы, версии, просмотр без модуля.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run, step } from '../src/core/step.js';
import { compile, parseUnit, unitText } from '../src/laws/expr.js';
import { checkRule } from '../src/systems/declared.js';
import { exampleGauge, exampleLaw } from '../dev/examples6.mjs';
import { createTimeline, fork, issue, advance } from '../src/history/timeline.js';
import { drift } from '../src/history/recorder.js';
import { experimentFile, readFile, restoreExperiment, worldFile } from '../src/io/files.js';
import { hashOf } from '../src/core/canon.js';
import { lawsOf } from '../src/laws/modules.js';

const law = (value, more = {}) => ({
  format: 'architect.extension',
  schemaVersion: '1.0',
  class: 'law',
  id: 'probe',
  version: 1,
  title: 'Проба',
  writes: [{ to: 'acceleration', value }],
  ...more,
});
const pair = (more = {}) => ({
  profile: 'orbital.dimensionless.v1',
  seed: 'd',
  bodies: [
    { kind: 'star', name: 'А', m: 1, r: 0.02, x: [0, 0, 0], v: [0, 0, 0] },
    { name: 'Б', m: 1e-3, r: 0.001, x: [1, 0, 0], v: [0, 1, 0] },
  ],
  ...more,
});
const make = c => {
    const r = createWorld(c);
    assert.ok(r.world, JSON.stringify(r.diagnostics));
    return r.world;
  },
  code = d => checkRule(d)[0]?.code;

test('§15.3 единицы: разбор и запись; размерности складываются', () => {
  for (const [a, b] of [
    ['L/T²', 'L/T^2'],
    ['M·L²/T²', 'M*L^2/T^2'],
    ['L³/(M·T²)', 'L^3/M/T^2'],
    ['1/T', 'T^-1'],
    ['', 'доля'],
  ])
    assert.deepEqual(parseUnit(a), parseUnit(b));
  for (const u of ['L/T²', 'M·L²/T²', 'L³/(M·T²)', '1/T', 'K']) assert.equal(unitText(parseUnit(u)), u);
  for (const bad of ['м/с', 'L//T', '(L', 'L)']) assert.throws(() => parseUnit(bad));
});
test('§15.3 описание: тип, единицы, имена, операции, аргументы — отказ по существу', () => {
  for (const [value, want] of [
    ['v', 'rule.unit'],
    ['m', 'rule.type'],
    [['add', 'x', 'v'], 'rule.unit'],
    [['mul', 'x', 'v'], 'rule.type'],
    ['y', 'rule.name'],
    [['fetch', 'x'], 'rule.op'],
    [['div', 'x'], 'rule.type'],
    ['$k', 'rule.name'],
    ['other.x', 'rule.name'],
    [['sum', ['sum', 'other.x']], 'rule.type'],
    [{ value: 1, unit: 'м' }, 'rule.unit'],
    [null, 'rule.type'],
    [['if', 'm', 'v', 'v'], 'rule.type'],
    [['exp', 'm'], 'rule.type'],
  ])
    assert.equal(code(law(value)), want, JSON.stringify(value));
  assert.equal(code({ ...law('v'), code: 'alert(1)' }), 'rule.code');
  assert.equal(code({ ...law('v'), class: 'view' }), 'rule.code');
  assert.equal(code({ ...exampleLaw, eval: '1' }), 'rule.field');
  assert.equal(code({ ...exampleGauge, delay: undefined }), 'rule.delay');
  assert.deepEqual(checkRule(exampleLaw), []);
  assert.deepEqual(checkRule(exampleGauge), []);
});
test('§15.3 пределы: узлы, глубина, цена такта', () => {
  let deep = 'v';
  for (let i = 0; i < 17; i++) deep = ['neg', deep];
  assert.equal(code(law(deep)), 'rule.depth');
  const wide = ['add', ...Array.from({ length: 16 }, () => ['add', ...Array.from({ length: 16 }, () => 'v')])];
  assert.equal(code(law(wide)), 'rule.nodes');
  const pull = ['sum', ['mul', { value: 1e-9, unit: '1/T²' }, ['sub', 'other.x', 'x']]],
    many = n => ({
      ...pair(),
      params: { method: 'tree' },
      bodies: Array.from({ length: n }, (_, i) => ({ m: 1e-9, r: 0, x: [i, 0, 0], v: [0, 0, 0] })),
    });
  assert.equal(createWorld({ ...many(900), laws: [law(pull)] }).diagnostics[0].code, 'law.budget');
  assert.ok(createWorld({ ...many(50), laws: [law(pull)] }).world);
});
test('§15.3 закон действует: постоянное ускорение, сопротивление, собственное тяготение — и вклад учтён', () => {
  const free = { ...pair(), params: { G: 0 } },
    w = run(
      make({
        ...free,
        laws: [law(['vec', { value: 0, unit: 'L/T²' }, { value: 0, unit: 'L/T²' }, { value: 2, unit: 'L/T²' }])],
      }),
      240
    ).world;
  assert.ok(Math.abs(w.entities[1].v[2] - 2) < 1e-9);
  assert.ok(Math.abs(drift(w).energyError) < 1e-9, 'энергия закона — внешний вклад');
  const d = run(make({ ...free, laws: [exampleLaw] }), 2400).world,
    v = Math.hypot(...d.entities[1].v);
  assert.ok(Math.abs(v - 1 / (1 + 0.02 * 10)) < 1e-4, `решение уравнения v' = −k·v²: ${v}`);
  const gravity = law([
    'sum',
    ['div', ['mul', 'G', 'other.m', ['sub', 'other.x', 'x']], ['pow', ['len', ['sub', 'other.x', 'x']], 3]],
  ]);
  gravity.writes[0].value = [
    'sum',
    ['div', ['mul', '$g', 'other.m', ['sub', 'other.x', 'x']], ['pow', ['len', ['sub', 'other.x', 'x']], 3]],
  ];
  gravity.params = { g: { value: 1, unit: 'L³/(M·T²)' } };
  const a = run(make({ ...free, laws: [gravity] }), 240).world,
    b = run(make(pair()), 240).world;
  assert.ok(Math.hypot(...a.entities[1].x.map((q, i) => q - b.entities[1].x[i])) < 0.02, 'первый порядок по такту');
});
test('§15.3 нагрев идёт отдельной строкой внешнего счёта; не число и деление на ноль останавливают мир', () => {
  const heat = law(null, {
      writes: [{ to: 'heating', value: ['mul', 'm', ['dot', 'v', 'v'], { value: 1, unit: '1/T' }] }],
    }),
    w = run(make({ ...pair(), laws: [heat] }), 240).world;
  assert.ok(Math.abs(w.ledger.external.heat - w.entities.reduce((s, b) => s + b.heat, 0)) < 1e-12);
  assert.ok(Math.abs(w.ledger.external.heat - 1e-3) < 1e-5);
  assert.ok(Math.abs(drift(w).energyError) < 1e-6);
  const r = step(make({ ...pair(), laws: [law(['div', ['mul', 'x', { value: 1, unit: 'L/T²' }], ['len', 'x']])] }));
  assert.equal(r.ok, false);
  assert.equal(r.world.halted.code, 'law.value');
});
test('§15.3 закон ставится до старта или в начале новой ветви; версия заменяется явно', () => {
  const tl = createTimeline(make(pair())),
    put = def =>
      issue(tl, {
        id: 'c' + Math.random(),
        tick: tl.branches.get(tl.active).head.tick,
        seq: 1e3 * Math.random(),
        kind: 'law.install',
        payload: { def },
      });
  assert.equal(put(exampleLaw).accepted.length, 1);
  advance(tl, 10);
  assert.equal(put({ ...exampleLaw, version: 2 }).diagnostics[0].code, 'law.branch');
  fork(tl, { tick: 10, name: 'другой закон' });
  assert.equal(put(exampleLaw).diagnostics[0].code, 'law.same');
  const r = put({ ...exampleLaw, version: 2, params: { k: { value: 1, unit: '1/L' } } });
  assert.equal(r.accepted.length, 1);
  assert.equal(r.events[0].facts.was, 1);
  advance(tl, 50);
  const [a, b] = [...tl.branches.values()].map(q => q.head.laws[0].def.version);
  assert.deepEqual([a, b], [1, 2]);
  const file = readFile(JSON.stringify(experimentFile(tl)));
  assert.deepEqual(file.diagnostics, []);
  assert.ok(restoreExperiment(file.data).report.every(q => q.match));
});
test('§15.3 прибор: объявленные погрешность и задержка, число измерений, расчёта не касается', () => {
  const g = { ...exampleGauge, error: 0 },
    w = run(make({ ...pair(), gauges: [g] }), 480).world,
    log = w.gauges[0].log;
  assert.equal(log.length, 8);
  for (const q of log) assert.ok(Math.abs(q.received - q.event - 0.1) < 0.01);
  assert.ok(Math.abs(log[0].value - 5e-4) < 1e-6);
  const noisy = run(make({ ...pair(), gauges: [{ ...g, error: 0.1 }] }), 24000).world.gauges[0].log.map(
      q => q.value / 5e-4 - 1
    ),
    sd = Math.sqrt(noisy.reduce((s, x) => s + x * x, 0) / noisy.length);
  assert.ok(sd > 0.07 && sd < 0.13, String(sd));
  const bare = run(make(pair()), 480).world;
  assert.deepEqual(w.entities, bare.entities);
  const one = { ...g, over: 'body', id: 'speed', value: ['len', 'v'] };
  assert.equal(createWorld({ ...pair(), gauges: [one] }).diagnostics[0].code, 'gauge.body');
  assert.ok(createWorld({ ...pair(), gauges: [{ def: one, body: 'b0002' }] }).world);
});
test('§15.3 название и пояснение на мир не влияют, а смысл правила — влияет', () => {
  const h = d => physicalHash(make({ ...pair(), laws: [d] }));
  assert.equal(h(exampleLaw), h({ ...exampleLaw, title: 'Иначе', note: '' }));
  assert.notEqual(h(exampleLaw), h({ ...exampleLaw, params: { k: { value: 0.03, unit: '1/L' } } }));
  const l = lawsOf(make({ ...pair(), laws: [exampleLaw] }));
  assert.ok(l.ok);
  assert.ok(l.list.some(m => m.declared && m.version === 1 && m.hash));
});
test('§15.3 нет модуля — только просмотр: ни замены, ни продолжения', () => {
  const seal = f => {
      const { contentHash, createdAt, ...b } = f;
      return JSON.stringify({ ...b, contentHash: hashOf(b), createdAt });
    },
    w = make({ ...pair(), laws: [exampleLaw] });
  for (const spoil of [
    x => {
      x.laws[0].def.writes[0].value = ['warp', 'v'];
    },
    x => {
      x.laws[0].def.schemaVersion = '2.0';
    },
    x => {
      x.rules = { ...x.rules, 'dark.energy': 1 };
    },
    x => {
      x.rules = { ...x.rules, 'gravity.pairs': 99 };
    },
  ]) {
    const x = structuredClone(w);
    spoil(x);
    const f = worldFile(x),
      r = readFile(seal(f));
    assert.equal(r.kind, 'snapshot', JSON.stringify(r.diagnostics));
    assert.ok(r.missing.length);
    assert.equal(r.world.entities.length, 2);
  }
  const broken = structuredClone(w);
  broken.laws[0].def.writes[0].value = ['warp', 'v'];
  broken.entities[0].m = -1;
  assert.equal(readFile(seal(worldFile(broken))).kind, null, 'повреждение остаётся повреждением');
});
test('§15.3 случайные деревья: проверка не падает, принятое правило даёт числа или останавливает мир', () => {
  let s = 7;
  const rnd = n => {
      s = (s * 1103515245 + 12345) % 2147483648;
      return s % n;
    },
    leaf = () =>
      ['m', 'x', 'v', 'r', 't', 'G', 'c', 2, -1, 0, { value: 3, unit: 'L/T²' }, 'other.x', 'нет', null, {}, []][
        rnd(16)
      ],
    ops = [
      'add',
      'sub',
      'mul',
      'div',
      'dot',
      'cross',
      'len',
      'neg',
      'sqrt',
      'pow',
      'exp',
      'if',
      'lt',
      'sum',
      'vec',
      'min',
      'constructor',
      '__proto__',
    ],
    tree = d =>
      d === 0 || rnd(4) === 0
        ? leaf()
        : [ops[rnd(ops.length)], ...Array.from({ length: 1 + rnd(3) }, () => tree(d - 1))];
  let good = 0;
  for (let i = 0; i < 20000; i++) {
    const t = tree(3),
      accel = ['mul', { value: 1e-3, unit: 'L/T²' }, ['div', 'v', ['len', 'v']]];
    for (const v of [t, accel]) {
      const ds = checkRule(law(v));
      if (ds.length) {
        assert.ok(ds[0].message);
        continue;
      }
      if (v === t || i % 2000 === 0) {
        good++;
        const r = run(
          make({ ...pair(), bodies: pair().bodies.map(b => ({ ...b, v: [0.1, 1, 0] })), laws: [law(v)] }),
          5
        ).world;
        assert.ok(r.halted || r.entities.every(b => b.v.every(Number.isFinite)));
      }
    }
  }
  assert.ok(good >= 10);
  assert.throws(() => compile(['constructor', 1]));
});

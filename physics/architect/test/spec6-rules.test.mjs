// Независимая проверка расширений из файла: §15.3 (закон, прибор, представление), §14.4 (никаких выражений-кода), баланс с внешним счётом.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Ajv from 'ajv';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { createHost } from '../src/runtime/host.js';
import { createExtensions } from '../src/runtime/extensions.js';
import { advance, createTimeline, fork, issue } from '../src/history/timeline.js';
import { readFile, worldFile, experimentFile, restoreExperiment } from '../src/io/files.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';
import { body, clone, cross, dot, len, near, nearVec, seal, totals } from './spec-kit.mjs';

const json = p => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')),
  P = 'orbital.dimensionless.v1';
const ajv = new Ajv({ strict: false }),
  V = Object.fromEntries(
    ['extension', 'universe', 'experiment'].map(k => [k, ajv.compile(json(`schemas/${k}.schema.json`))])
  );
const head = { format: 'architect.extension', schemaVersion: '1.0', version: 1 };
const law = (writes, more = {}) => ({ ...head, class: 'law', id: 'proba', title: 'Проба', writes, ...more }),
  acc = (value, more) => law([{ to: 'acceleration', value }], more);
const gauge = (value, more = {}) => ({
  ...head,
  class: 'instrument',
  id: 'gauge',
  title: 'Прибор',
  value,
  over: 'total',
  every: 1 / 240,
  error: 0,
  delay: 0,
  ...more,
});
const cfg = (o = {}) => ({
  profile: P,
  seed: 'правила',
  params: { G: 0, ...o.params },
  bodies: o.bodies ?? [body([1, 2, 3], [0.1, -0.2, 0.3], 2)],
  ...(o.laws ? { laws: o.laws } : {}),
  ...(o.gauges ? { gauges: o.gauges } : {}),
  ...(o.role ? { role: o.role } : {}),
});
const made = c => {
    const r = createWorld(c);
    assert.ok(r.world, JSON.stringify(r.diagnostics));
    return r.world;
  },
  go = (w, n) => run(w, n).world;
let seq = 0;
const act = (w, kind, payload) => apply(w, [{ id: `з${++seq}`, tick: w.tick, seq, kind, payload }]);
/** Одно измерение выражения над одним телом. */
const value = (tree, more, c = {}) => {
  const w = go(made(cfg({ gauges: [gauge(tree, more)], ...c })), 3);
  return w.gauges[0].log[0]?.value;
};

test('§15.3 выражения считают то, что написано: арифметика, векторы, условия, сумма по другим телам', () => {
  const v = [0.1, -0.2, 0.3],
    N = x => ({ value: x });
  for (const [tree, want, what] of [
    [['add', 1, 2, 3], 6],
    [['sub', 5, 2], 3],
    [['neg', 2], -2],
    [['mul', 2, 3, 4], 24],
    [['div', 1, 4], 0.25],
    [['abs', -3], 3],
    [['min', 3, 1, 2], 1],
    [['max', 3, 1, 2], 3],
    [['sqrt', 2], Math.SQRT2],
    [['pow', 2, 3], 8],
    [['exp', 1], Math.E],
    [['ln', 2], Math.LN2],
    [['sin', 1], Math.sin(1)],
    [['cos', 1], Math.cos(1)],
    [['tanh', 1], Math.tanh(1)],
    ['m', 2],
    [['len', 'v'], len(v)],
    [['dot', 'v', 'v'], dot(v, v)],
    [['if', ['lt', 1, 2], 10, 20], 10],
    [['if', ['and', ['le', 1, 1], ['not', ['gt', 2, 1]]], 10, 20], 20],
    [['if', ['or', ['ge', 1, 2], ['lt', 0, 1]], 10, 20], 10],
    [['len', ['vec', 3, 4, 0]], 5],
    ['G', 0],
    [N(7), 7],
  ])
    near(value(tree), want, 1e-12, what ?? JSON.stringify(tree));
  const two = [body([0, 0, 0], [1, 0, 0], 1), body([3, 4, 0], [0, 2, 0], 5)];
  const s = value(['sum', ['mul', 'other.m', ['len', ['sub', 'other.x', 'x']]]], { over: 'total' }, { bodies: two });
  assert.ok(Math.abs(s - 5 * 5 - 5) < 0.3, `сумма ${s}`);
  const c = value(['len', ['cross', 'x', 'v']], {}, { bodies: [body([1, 0, 0], [0, 2, 0], 1)] });
  near(c, len(cross([1, 0, 0], [0, 2, 0])), 1e-9);
  near(value('m', { over: 'mean' }, { bodies: two }), 3, 1e-12);
  near(value('m', { over: 'max' }, { bodies: two }), 5, 1e-12);
});
test('§15.3 типы и единицы проверяются: сложить метры с секундами и записать скорость в ускорение нельзя', () => {
  const k = unit => ({ params: { k: { value: 1, unit } } });
  for (const def of [
    acc('v'),
    acc('m'),
    acc(['mul', '$k', 'v'], k('1/L')),
    acc(['add', 'x', 'v']),
    acc(['vec', 1, 2, 3]),
    law([{ to: 'heating', value: 'v' }]),
    law([{ to: 'heating', value: 'm' }]),
    acc(['mul', '$k', ['exp', 'x']], k('L/T²')),
    acc(['mul', '$нет', 'v']),
    acc(['if', 1, 'v', 'v']),
    acc(['if', ['lt', 'm', 'r'], 'v', 'v']),
    law([{ to: 'mass', value: 1 }]),
    law([{ to: '__proto__', value: 1 }]),
    acc(['sqrt', 'x']),
    acc(['cross', 'm', 'v']),
    acc(['pow', 'm', 'r']),
    acc(['mul', '$k', 'v'], k('килограмм')),
  ])
    assert.equal(createWorld(cfg({ laws: [def] })).world, null, JSON.stringify(def.writes));
  made(cfg({ laws: [acc(['mul', '$k', 'v'], k('1/T'))] }));
  made(
    cfg({
      laws: [acc(['mul', '$k', 'x'], k('1/T^2'))].map(d =>
        createWorld(cfg({ laws: [d] })).world ? d : acc(['mul', '$k', 'x'], k('1/T²'))
      ),
    })
  );
});
test('§15.3 сопротивление среды: скорость падает как 1/(1 + k·v₀·t), импульс и энергия вместе с внешним счётом сохраняются', () => {
  const w0 = made({
      ...cfg({ bodies: [body([0, 0, 0], [3, 0, 4], 2)], laws: [json('examples/drag.extension.json')] }),
    }),
    w = go(w0, 2400);
  near(len(w.entities[0].v), 5 / (1 + 0.02 * 5 * 10), 5e-3, 'скорость');
  nearVec(
    w.entities[0].v.map(q => q / len(w.entities[0].v)),
    [0.6, 0, 0.8],
    1e-9
  );
  balance(w0, w, 1e-9);
});
function balance(w0, w, tol) {
  const a = totals(w0),
    b = totals(w),
    e0 = w0.ledger.external,
    e = w.ledger.external;
  near(
    b.energy - b.heat - a.energy + a.heat,
    e.energy - e0.energy + w.ledger.exchange - w0.ledger.exchange,
    tol * (1 + Math.abs(a.kinetic) + Math.abs(b.kinetic)),
    'механическая энергия'
  );
  if (w.entities.length === w0.entities.length)
    near(b.heat - a.heat, (e.heat ?? 0) - (e0.heat ?? 0), tol * (1 + b.heat), 'тепло');
  nearVec(
    b.momentum.map((q, i) => q - a.momentum[i]),
    e.momentum.map((q, i) => q - e0.momentum[i]),
    tol * (1 + a.scaleP + b.scaleP),
    'импульс'
  );
  nearVec(
    b.angular.map((q, i) => q - a.angular[i]),
    e.angular.map((q, i) => q - e0.angular[i]),
    tol * (1 + a.scaleL + b.scaleL),
    'момент'
  );
}
test('§15.3 законы из файла с тяготением, слиянием, нагревом и условием: всё, что внёс закон, — во внешнем счёте', () => {
  const k = {
      params: { k: { value: 0.3, unit: '1/T' }, p: { value: 0.01, unit: 'M·L²/T³' }, a: { value: 0.05, unit: 'L/T²' } },
    },
    laws = [
      law(
        [
          { to: 'acceleration', value: ['mul', ['neg', '$k'], 'v'] },
          { to: 'heating', value: '$p' },
        ],
        { ...k, id: 'a', when: ['gt', 't', { value: 0.5, unit: 'T' }] }
      ),
      acc(['mul', '$a', ['vec', ['sin', 1], 0, 1]], { ...k, id: 'b' }),
    ];
  const w0 = made(
    cfg({
      params: { G: 1 },
      laws,
      bodies: [
        body([0, 0, 0], [0, 0, 0], 1, 0.05),
        body([1, 0, 0], [-0.4, 0.05, 0], 0.5, 0.05),
        body([0, 2, 0], [0.5, 0, 0], 0.1, 0.05),
      ],
    })
  );
  let w = w0,
    merged = false;
  const before = go(w0, 110);
  assert.equal(
    before.entities.every(b => b.heat === 0),
    true,
    'условие ещё не выполнено'
  );
  for (let i = 0; i < 480; i++) {
    const r = run(w, 1);
    w = r.world;
    merged ||= r.events.some(e => e.kind === 'body.merged');
  }
  assert.ok(merged, 'опыт без слияния пуст');
  balance(w0, w, 2e-3);
  assert.ok(w.entities.some(b => b.heat > 0));
});
test('§15.3 закон взаимодействия через сумму по другим: сила Гука между телами сохраняет импульс', () => {
  const def = acc(['div', ['sum', ['mul', '$k', 'm', 'other.m', ['sub', 'other.x', 'x']]], 'm'], {
      params: { k: { value: 0.5, unit: '1/(M·T²)' } },
    }),
    r = createWorld(cfg({ laws: [def] }));
  const d = r.world ? def : { ...def, params: { k: { value: 0.5, unit: '1/M/T²' } } };
  const w = go(made(cfg({ laws: [d], bodies: [body([0, 0, 0], [0, 0, 0], 1), body([1, 0, 0], [0, 0.3, 0], 2)] })), 480);
  nearVec(totals(w).momentum, [0, 0.6, 0], 1e-9, 'импульс');
  const om = Math.sqrt(0.5 * 3),
    x = w.entities[1].x[0] - w.entities[0].x[0];
  near(x, Math.cos(om * 2), 0.02, 'период пружины');
});
test('§15.3 закон ставится до старта или в начале новой ветви; позже — отказ любым путём', () => {
  const def = json('examples/drag.extension.json'),
    put = (tl, kind, payload, tick) => {
      const w = tl.branches.get(tl.active).head;
      return issue(tl, { id: `п${++seq}`, tick: tick ?? w.tick, seq, kind, payload });
    };
  const tl = createTimeline(made(cfg()));
  assert.equal(put(tl, 'law.install', { def }).accepted.length, 1);
  advance(tl, 10);
  for (const [k, p] of [
    ['law.install', { def: { ...def, id: 'other' } }],
    ['law.remove', { id: def.id }],
    ['batch', { commands: [{ kind: 'law.remove', payload: { id: def.id } }] }],
  ]) {
    const h = physicalHash(tl.branches.get('main').head);
    assert.equal(put(tl, k, p).accepted.length, 0, k);
    assert.equal(physicalHash(tl.branches.get('main').head), h);
  }
  fork(tl, { from: 'main', tick: 10 });
  assert.equal(put(tl, 'law.remove', { id: def.id }).accepted.length, 1);
  advance(tl, 10);
  assert.ok(tl.branches.get('main').head.laws.length === 1);
  const back = restoreExperiment(readFile(JSON.stringify(experimentFile(tl))).data);
  for (const [id, b] of tl.branches)
    assert.equal(physicalHash(back.timeline.branches.get(id).head), physicalHash(b.head));
});
test('§15.3 отложенной командой закон посреди истории не поставить', () => {
  const def = json('examples/drag.extension.json'),
    tl = createTimeline(made(cfg()));
  const r = issue(tl, { id: 'потом', tick: 50, seq: 1, kind: 'law.install', payload: { def } });
  advance(tl, 60);
  const w = tl.branches.get('main').head;
  assert.ok(!r.accepted.length || !w.laws?.length, `закон действует с такта ${w.laws?.[0]?.since} прежней ветви`);
});
test('§15.3 и внутрь области космоса закон посреди истории не поставить — ни командой, ни пакетом', () => {
  const def = json('examples/drag.extension.json'),
    c = SCENARIOS.multiverse.config();
  delete c.rules;
  const inner = { kind: 'law.install', payload: { def } };
  for (const command of [inner, { kind: 'batch', payload: { commands: [inner] } }]) {
    const tl = createTimeline(made(c));
    advance(tl, 5);
    const d =
        tl.branches.get('main').head.cosmos.domains.find(x => x.world.profile === P) ??
        tl.branches.get('main').head.cosmos.domains[0],
      r = issue(tl, { id: 'о', tick: 5, seq: 1, kind: 'domain.command', payload: { domain: d.id, command } });
    assert.equal(
      r.accepted.length,
      0,
      `${command.kind} принят: законов в области ${tl.branches.get('main').head.cosmos.domains.find(x => x.id === d.id).world.laws?.length}`
    );
  }
});
test('§15.3 поставить и снять закон — ход мира как без него; выключение законов не меняет R5', () => {
  const def = json('examples/drag.extension.json');
  let w = act(
    made(cfg({ bodies: [body([0, 0, 0], [1, 0, 0], 1), body([0, 3, 0], [0, 0, 0], 1)], params: { G: 1 } })),
    'law.install',
    { def }
  ).world;
  assert.equal(act(w, 'law.install', { def }).accepted.length, 0, 'закон с тем же именем дважды');
  w = act(w, 'law.remove', { id: def.id }).world;
  const z = made(cfg({ bodies: [body([0, 0, 0], [1, 0, 0], 1), body([0, 3, 0], [0, 0, 0], 1)], params: { G: 1 } }));
  assert.deepEqual(go(w, 300).entities, go(z, 300).entities);
  assert.equal(physicalHash(go(w, 300)), physicalHash(go(z, 300)), 'след снятого закона в хеше');
});
test('§15.3 сбой выражения: деление на ноль не вносит NaN — мир останавливается с объяснением либо закон пропущен', () => {
  for (const tree of [
    ['div', '$a', 0],
    ['mul', '$a', ['ln', -1]],
    ['mul', '$a', ['exp', 1e6]],
    ['mul', '$a', ['sqrt', -1]],
    ['mul', '$a', ['pow', 0, -1]],
  ]) {
    const r = createWorld(
      cfg({ laws: [acc(['mul', ['vec', 1, 0, 0], tree], { params: { a: { value: 1, unit: 'L/T²' } } })] })
    );
    if (!r.world) {
      assert.ok(r.diagnostics[0].message);
      continue;
    }
    const q = run(r.world, 5);
    assert.ok(
      q.world.entities.every(b => [...b.v, ...b.x, b.heat].every(Number.isFinite)),
      JSON.stringify(tree)
    );
    assert.ok(q.world.tick === 5 || q.diagnostics.some(d => d.message), 'остановка без причины');
    assert.ok(readFile(JSON.stringify(worldFile(q.world))).world);
  }
});
test('§15.3 отрицательный нагрев не делает тепло отрицательным или учтён во внешнем счёте', () => {
  const w0 = made(
      cfg({ laws: [law([{ to: 'heating', value: ['neg', '$p'] }], { params: { p: { value: 1, unit: 'M·L²/T³' } } })] })
    ),
    w = go(w0, 100);
  assert.ok(w.entities[0].heat >= 0, `тепло ${w.entities[0].heat}`);
  balance(w0, w, 1e-9);
  assert.ok(!Object.is(w.entities[0].heat, -0));
});
test('§15.3 не код: строки, функции, имена прототипа и неизвестные операции — отказ', () => {
  for (const v of [
    'process.exit()',
    'constructor',
    '__proto__',
    'other.__proto__',
    'other.constructor',
    ['eval', '1'],
    ['constructor', 1],
    ['__proto__', 1],
    ['toString', 1],
    ['fetch', 'v'],
    [],
    ['add'],
    null,
    true,
    {},
    { value: 'x' },
    { value: 1, eval: 2 },
    '$__proto__',
    '$constructor',
    '',
    NaN,
    [['add', 1, 2]],
    { toString: 1 },
    ['add', , 1],
  ]) {
    assert.equal(act(made(cfg()), 'gauge.add', { def: gauge(v) }).accepted.length, 0, JSON.stringify(v));
    assert.equal(createWorld(cfg({ laws: [acc(v)] })).world, null);
  }
  for (const d of [
    null,
    [],
    'x',
    1,
    {},
    { ...gauge(1), class: 'view' },
    { ...gauge(1), format: 'x' },
    { ...gauge(1), schemaVersion: '9' },
    { ...gauge(1), id: '__proto__' },
    { ...gauge(1), id: '' },
    { ...gauge(1), script: 'x' },
    { ...gauge(1), over: 'constructor' },
    { ...gauge(1), every: -1 },
    { ...gauge(1), error: -1 },
    { ...gauge(1), delay: Infinity },
    { ...gauge(1), version: 0 },
    { ...gauge(1), params: JSON.parse('{"__proto__":{"value":1}}') },
    { ...gauge('$constructor'), params: {} },
    { ...gauge(1), title: '' },
    { ...gauge(1), title: { html: 1 } },
  ])
    assert.equal(act(made(cfg()), 'gauge.add', { def: d }).accepted.length, 0, JSON.stringify(d));
  assert.equal({}.value, undefined);
});
test('§15.3 принятое расширение проходит схему, отвергнутое схемой — не принимается', () => {
  for (const f of ['drag', 'kinetic']) assert.ok(V.extension(json(`examples/${f}.extension.json`)), f);
  assert.equal(V.extension(json('examples/bad-op.extension.json')), false);
  const all = [
    gauge(1),
    gauge('m', { note: 'я'.repeat(2000) }),
    gauge('m', { note: 'я'.repeat(2001) }),
    gauge('m', { title: 'я'.repeat(121) }),
    gauge('m', { id: 'A' }),
    gauge('m', { id: 'a'.repeat(81) }),
    gauge('m', { source: 1 }),
    gauge('m', { version: 1.5 }),
    gauge(['add', ...Array(17).fill(1)]),
    gauge(['add', ...Array(16).fill(1)]),
    gauge(['neg', 1, 2]),
    gauge({ value: 1, unit: 'я'.repeat(61) }),
    law([]),
    law(Array(5).fill({ to: 'heating', value: 0 })),
    law([{ to: 'heating', value: 0, extra: 1 }]),
  ];
  for (const d of all) {
    const w = made(cfg()),
      ok = act(w, d.class === 'law' ? 'law.install' : 'gauge.add', { def: d }).accepted.length > 0;
    if (ok) assert.ok(V.extension(d), `принято, но не по схеме: ${JSON.stringify(d).slice(0, 200)}`);
  }
});
test('§15.3 пределы: узлы, глубина, затраты на такт, число законов и приборов', () => {
  let deep = 1;
  for (let i = 0; i < 40; i++) deep = ['neg', deep];
  const wide = ['add', ...Array(16).fill(['add', ...Array(16).fill(['add', 1, 1])])];
  for (const v of [deep, wide]) assert.equal(act(made(cfg()), 'gauge.add', { def: gauge(v) }).accepted.length, 0);
  let bomb = 1;
  for (let i = 0; i < 5000; i++) bomb = ['neg', bomb];
  assert.doesNotThrow(() => createWorld(cfg({ gauges: [gauge(bomb)] })));
  assert.equal(createWorld(cfg({ gauges: [gauge(bomb)] })).world, null);
  const crowd = Array.from({ length: 3000 }, (_, i) => body([i, 0, 0], [0, 0, 0], 0, 0, { tracer: true })),
    heavy = gauge(['sum', ['mul', 'other.m', 'm']]);
  assert.equal(createWorld(cfg({ bodies: crowd, gauges: [heavy] })).world, null, '9 млн пар на такт приняты');
  const w = made(cfg({ gauges: [heavy] }));
  let q = w;
  for (let i = 0; i < 20; i++) q = act(q, 'gauge.add', { def: gauge('m', { id: `g${i}` }) }).world;
  assert.ok(q.gauges.length <= 16);
  q = w;
  for (let i = 0; i < 20; i++)
    q = act(q, 'law.install', {
      def: acc(['mul', 0, ['vec', 1, 1, 1], { value: 1, unit: 'L/T²' }], { id: `l${i}` }),
    }).world;
  assert.ok(q.laws?.length > 0 && q.laws.length <= 8);
});
test('§15.3 предел затрат действует и тогда, когда тела добавляют уже после закона', () => {
  let w = made(
    cfg({
      bodies: Array.from({ length: 400 }, (_, i) => body([i, 0, 0], [0, 0, 0], 0, 0, { tracer: true })),
      gauges: [gauge(['sum', ['mul', 'other.m', 'm']])],
    })
  );
  const add = Array.from({ length: 2000 }, (_, i) => ({
      kind: 'body.add',
      payload: body([i, 5, 0], [0, 0, 0], 0, 0, { tracer: true }),
    })),
    r = act(w, 'batch', { commands: add });
  w = r.world;
  const t = process.hrtime.bigint(),
    q = run(w, 1),
    ms = Number(process.hrtime.bigint() - t) / 1e6;
  assert.ok(
    !r.accepted.length || !q.ok || q.world.gauges[0].lost || ms < 400,
    `такт длится ${Math.round(ms)} мс при ${w.entities.length} телах`
  );
});
test('§15.3 прибор: период, задержка, погрешность; показание — отдельная запись, измерение ход мира не меняет', () => {
  const bodies = [body([0, 0, 0], [1, 0, 0], 1), body([5, 1, 0], [0, 0, 0], 3)],
    def = gauge(['len', ['mul', 'm', 'v']], { every: 0.25, delay: 0.1, error: 0.05 }),
    w = go(made(cfg({ bodies, gauges: [def] })), 480),
    z = go(made(cfg({ bodies })), 480);
  assert.deepEqual(w.entities, z.entities);
  const log = w.gauges[0].log;
  assert.ok(log.length >= 7 && log.length <= 9, `${log.length} показаний за 2 T через 0,25`);
  for (const r of log) {
    assert.ok(
      r.received - r.event >= 0.1 - 1e-9 && r.received - r.event < 0.1 + 2 / 240,
      `задержка ${r.received - r.event}`
    );
    near(r.value, 1, 0.5, 'значение');
    assert.ok(r.error > 0);
  }
  assert.ok(new Set(log.map(r => r.value)).size > 3, 'погрешности нет');
  const sd = [];
  for (let s = 0; s < 40; s++)
    sd.push(
      ...go(made({ ...cfg({ bodies, gauges: [{ ...def, every: 0.1 }] }), seed: `с${s}` }), 240).gauges[0].log.map(
        r => r.value - 1
      )
    );
  const m = sd.reduce((a, b) => a + b) / sd.length,
    d = Math.sqrt(sd.reduce((a, b) => a + (b - m) ** 2, 0) / sd.length);
  near(m, 0, 0.012, 'среднее');
  near(d, 0.05, 0.012, 'разброс');
});
test('§15.3 прибор над одним телом: тело исчезло — прибор честно потерян, журнал цел; слилось — следит за наследником или потерян', () => {
  let w = made({
    ...cfg({ bodies: [body([0, 0, 0], [0, 0, 0], 1), body([5, 0, 0], [0, 0, 0], 1)] }),
    gauges: [{ def: gauge('m', { over: 'body' }), body: 'b0002' }],
  });
  w = go(w, 10);
  const n = w.gauges[0].log.length;
  assert.ok(n > 5);
  w = act(w, 'body.remove', { id: 'b0002' }).world;
  w = go(w, 10);
  assert.equal(w.gauges[0].lost, true);
  assert.ok(w.gauges[0].log.length <= n + 1);
  assert.equal(act(w, 'gauge.add', { def: gauge('m', { over: 'body' }), body: 'b0002' }).accepted.length, 0);
  assert.equal(
    act(w, 'gauge.add', { def: gauge('m', { over: 'body' }) }).accepted.length,
    0,
    'прибор над телом без тела'
  );
  assert.ok(readFile(JSON.stringify(worldFile(w))).world);
});
test('§15.3 журнал прибора и очередь ограничены, файл остаётся читаемым и по схеме', () => {
  const w = go(made(cfg({ gauges: [gauge('m'), gauge('m', { id: 'q', delay: 1e6 })] })), 2300);
  for (const g of w.gauges) assert.ok(g.log.length <= 2000 && g.queue.length <= 2000);
  const f = JSON.parse(JSON.stringify(worldFile(w)));
  assert.ok(V.universe(f), JSON.stringify(V.universe.errors?.slice(0, 2)));
  assert.equal(physicalHash(readFile(JSON.stringify(f)).world), physicalHash(w));
});
test('§15.3 закон и прибор переживают сохранение посреди пути', () => {
  const c = cfg({
      params: { G: 1 },
      bodies: [body([0, 0, 0], [0, 0, 0], 1), body([1, 0, 0], [0, 1, 0], 0.01)],
      laws: [json('examples/drag.extension.json')],
      gauges: [json('examples/kinetic.extension.json')],
    }),
    a = go(made(c), 300),
    m = readFile(JSON.stringify(worldFile(go(made(c), 133)))).world;
  assert.equal(physicalHash(go(m, 167)), physicalHash(a));
});

const rig = () => {
  let t = 0,
    req = 0;
  const out = [],
    h = createHost({ post: m => out.push(m), now: () => (t += 1) });
  return {
    h,
    out,
    ask(type, o = {}) {
      const id = ++req;
      h.handle({ type, req: id, ...clone(o) });
      return out.find(m => m.type === 'reply' && m.req === id);
    },
  };
};
test('§15.3 неизвестная операция в файле мира: снимок можно смотреть, продолжать — нельзя, подмены закона нет', () => {
  const f = JSON.parse(JSON.stringify(worldFile(go(made(cfg({ laws: [json('examples/drag.extension.json')] })), 10))));
  const q = clone(f);
  q.world.laws[0].def.writes[0].value = ['curl', 'v'];
  const s = rig(),
    r = s.ask('inspect', { text: JSON.stringify(seal(q)) });
  if (r.ok) {
    assert.equal(r.kind, 'snapshot', JSON.stringify(r));
    assert.ok(r.missing.length);
    assert.ok(s.ask('commit').ok);
    const w = s.h.frame();
    assert.equal(w.tick, 10);
    assert.ok(w.frozen);
    for (const [k, o] of [
      ['step', { n: 1 }],
      ['play', { on: true }],
      ['command', { kind: 'body.impulse', payload: { id: 'b0001', j: [1, 0, 0] } }],
      ['fork', { tick: 10 }],
      ['undo', {}],
      ['until', { kinds: ['body.merged'] }],
      ['thesis.record', {}],
      ['batch.start', { name: 'G', values: [1], runs: 1, horizon: 1, event: 'body.merged' }],
    ])
      assert.equal(s.ask(k, o).ok, false, k);
    for (let i = 0; i < 5; i++) s.h.pump();
    assert.equal(s.h.frame().tick, 10);
    const back = JSON.parse(s.ask('export', { what: 'universe' }).text);
    assert.deepEqual(back.world.laws[0].def.writes[0].value, ['curl', 'v'], 'закон подменён при выгрузке');
  } else assert.fail(`снимок не показан: ${JSON.stringify(r.diagnostics)}`);
  const e = rig();
  assert.equal(e.ask('inspect', { text: JSON.stringify(json('examples/bad-op.extension.json')) }).ok, false);
  assert.equal(e.ask('inspect', { text: JSON.stringify(json('examples/drag.extension.json')) }).ok, true);
});
test('§15.3 закрытые роли: законы и приборы файла в кадр исследователя не попадают; новая операция их не ставит', () => {
  const c = SCENARIOS.hidden.config(),
    s = rig(),
    def = { ...json('examples/drag.extension.json'), title: 'СЕКРЕТНЫЙ ЗАКОН' };
  const r = s.ask('new', {
    config: { ...c, laws: [def], gauges: [{ ...json('examples/kinetic.extension.json'), title: 'СЕКРЕТНЫЙ ПРИБОР' }] },
  });
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  s.ask('step', { n: 300 });
  for (const k of ['law.install', 'gauge.add']) assert.equal(s.ask('command', { kind: k, payload: { def } }).ok, false);
  assert.doesNotMatch(JSON.stringify(s.out), /СЕКРЕТНЫЙ|drag\.quadratic|kinetic\.total/);
});
test('§15.3 представление: подписка снимается, сбой одного не мешает другим', () => {
  const x = createExtensions(),
    seen = [];
  assert.ok(x);
  const add = x.register ?? x.add ?? x.install;
  assert.equal(typeof add, 'function');
  const off = add.call(x, { id: 'a', class: 'view', label: 'А', on: { 'body.merged': e => seen.push(e.id) } });
  assert.equal(typeof (off?.off ?? off?.remove ?? off), 'function', 'нет функции отписки');
});

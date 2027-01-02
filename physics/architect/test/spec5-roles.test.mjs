// Роли через исполнителя (R5): T32, §10.1, §11.1. Утечки ищутся двумя способами: по следам скрытого в ответах
// и сравнением двух миров, которые различаются только скрытым.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHost } from '../src/runtime/host.js';
import { createWorld } from '../src/core/world.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';
import { body, clone, near } from './spec-kit.mjs';

const open = (config, task) => {
  let t = 0,
    req = 0;
  const out = [],
    h = createHost({ post: m => out.push(clone(m)), now: () => (t += 1) });
  const s = {
    out,
    pump(n) {
      for (let i = 0; i < n; i++) h.pump();
    },
    ask(type, o = {}, n = 8) {
      const id = ++req;
      h.handle({ type, req: id, ...clone(o) });
      s.pump(n);
      const r = out.find(m => m.type === 'reply' && m.req === id);
      assert.ok(r, `${type}: нет ответа`);
      return r;
    },
    frame: () => out.findLast(m => m.type === 'frame'),
    step: n => {
      s.ask('step', { n }, 40);
      return s;
    },
    cmd: (kind, payload) => s.ask('command', { kind, payload }),
    left: () => s.frame().party.left,
    quote: (kind, payload) => s.ask('quote', { kind, payload }).quote,
    hash: () => s.ask('hash').hash,
  };
  const r = s.ask('new', { config, task });
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  s.ask('stops', { on: false });
  return s;
};
const named = key => open(SCENARIOS[key].config(), SCENARIOS[key].task);
const flat = (role, extra = {}) => ({
  profile: 'orbital.dimensionless.v1',
  seed: 'роль',
  role,
  params: { G: 0 },
  bodies: [body([0, 0, 0], [0, 0, 0], 1), body([3, 0, 0], [0, 0, 0], 0.5)],
  ...extra,
});
const add = (m, x, extra) => body(x, [0, 0, 0], m, 0.001, extra),
  push = (j, id = 'b0002') => ['body.impulse', { id, j }],
  ZONE = { x: [9, 9, 9], r: 1, drag: 1 };

test('T32 §11.1 Демиург: бюджет 10; импульс — за начатую единицу, тело — 2 + ⌈m⌉, местный закон — 5; цена заранее равна списанной', () => {
  const s = open(flat('demiurge'));
  assert.equal(s.left(), 10);
  let left = 10;
  for (const [kind, payload, cost] of [
    [...push([0.6, 0.8, 0]), 1],
    [...push([0, 0, 1.0001]), 2],
    ['body.add', add(0.1, [5, 5, 5]), 3],
    ['body.add', add(1, [6, 5, 5]), 3],
  ]) {
    const q = s.quote(kind, payload);
    assert.equal(q.cost, cost, `${kind} ${JSON.stringify(payload)}`);
    assert.equal(q.ok, true);
    assert.ok(s.cmd(kind, payload).ok);
    left -= cost;
    assert.equal(s.left(), left);
  }
  assert.equal(left, 1);
  const z = open(flat('demiurge'));
  assert.equal(z.quote('zone.add', ZONE).cost, 5);
  assert.ok(z.cmd('zone.add', ZONE).ok);
  assert.ok(z.cmd('zone.add', { ...ZONE, x: [-9, 0, 0] }).ok);
  assert.equal(z.left(), 0);
  z.step(50);
  assert.equal(z.left(), 0, 'наблюдение бесплатно');
  assert.equal(z.cmd(...push([0.01, 0, 0])).ok, false);
  assert.equal(z.left(), 0);
});
test('T32 Демиург: превышение бюджета и чужие инструменты — отказ без следа в мире и без списания, в том числе пакетом, вложением и в будущее', () => {
  const s = open(flat('demiurge')),
    h = s.hash(),
    n = s.frame().events.length,
    B = (...c) => ['batch', { commands: c.map(([kind, payload]) => ({ kind, payload })) }],
    G = ['param.set', { name: 'G', value: 3 }];
  for (const [kind, payload] of [
    push([10.01, 0, 0]),
    push([1e300, 1e300, 0]),
    ['body.add', add(8.5, [5, 5, 5])],
    ['body.add', add(-50, [5, 5, 5])],
    ['body.add', add(50, [5, 5, 5], { tracer: true })],
    G,
    B(push([6, 0, 0]), push([6, 0, 0])),
    B(push([1, 0, 0]), G),
    B(B(G)),
    B(B(push([1, 0, 0]))),
    ['domain.command', { domain: 'd1', command: { kind: 'param.set', payload: G[1] } }],
    ['body.edit', { id: 'b0002', set: { m: 9 } }],
    ['body.remove', { id: 'b0002' }],
    ['gate.add', { a: { x: [1, 0, 0], n: [1, 0, 0], r: 1 }, b: { x: [-5, 0, 0], n: [1, 0, 0], r: 1 } }],
    ['string.add', { a: [0, 0, -1], b: [0, 0, 1], tension: 1 }],
    ['instrument.remove', { id: 'i0001' }],
    ['нет.такой', {}],
    ['__proto__', {}],
    ['constructor', {}],
    ['batch', { commands: null }],
    ['batch', null],
  ]) {
    const r = s.cmd(kind, payload);
    assert.equal(r.ok, false, `${kind} ${JSON.stringify(payload)} принято`);
    assert.ok(r.diagnostics[0].message);
    assert.equal(s.left(), 10);
  }
  assert.equal(s.hash(), h);
  assert.equal(s.frame().events.length, n);
  const f = s.ask('command', { ...{ kind: G[0], payload: G[1] }, tick: 500 });
  assert.equal(f.ok, false);
  s.step(5);
  assert.equal(s.frame().params.G, 0);
});
test('T32 Демиург: тело без массы (галактика из частей) оценено по настоящей массе; правка местного закона — тоже закон', () => {
  const s = open({
    profile: 'galactic.v1',
    seed: 'г',
    role: 'demiurge',
    params: {},
    bodies: [body([0, 0, 0], [0, 0, 0], 1)],
  });
  for (const m of [undefined, 1])
    assert.equal(
      s.cmd('body.add', {
        kind: 'galaxy',
        name: 'Г',
        x: [9, 0, 0],
        v: [0, 0, 0],
        ...(m ? { m } : {}),
        galaxy: { stars: 100, gas: 30, halo: 500, core: 5 },
      }).ok,
      false
    );
  assert.equal(s.left(), 10);
  const z = open(flat('demiurge'));
  z.cmd('zone.add', ZONE);
  assert.ok(z.cmd('body.add', add(1, [5, 5, 5])).ok);
  assert.equal(z.cmd('zone.edit', { id: 'z001', set: { drag: 99, r: 50 } }).ok, false);
  assert.equal(z.left(), 2);
});
test('T32 Демиург: копии, отмена и правка прошлого не дают потратить на одной истории больше 10', () => {
  const s = open(flat('demiurge'));
  s.step(10);
  assert.ok(s.cmd(...push([7, 0, 0])).ok);
  s.step(10);
  for (const o of [
    { from: 'main', tick: 15, commands: [{ kind: 'body.impulse', payload: push([4, 0, 0])[1] }] },
    { from: 'main', tick: 5, commands: [{ kind: 'param.set', payload: { name: 'G', value: 2 } }] },
    {
      from: 'main',
      tick: 5,
      commands: [
        { kind: 'body.impulse', payload: push([6, 0, 0])[1] },
        { kind: 'body.impulse', payload: push([6, 0, 0])[1] },
      ],
    },
  ]) {
    const r = s.ask('fork', o);
    if (r.ok) {
      assert.ok(s.left() >= 0);
      assert.ok(s.frame().party.spent <= 10);
      assert.fail(`развилка с лишней правкой принята: ${JSON.stringify(o)}`);
    }
  }
  assert.equal(s.left(), 3);
  assert.ok(s.ask('fork', { from: 'main', tick: 15, name: 'к' }).ok);
  assert.equal(s.left(), 3, 'остаток копии — как у родителя в точке развилки');
  assert.equal(s.cmd(...push([4, 0, 0])).ok, false);
  s.ask('seek', { tick: 12 });
  assert.equal(s.cmd(...push([4, 0, 0])).ok, false);
  s.ask('seek', { tick: null });
  assert.equal(s.ask('pairSpeed', { factor: 2, inCopy: true }).ok, false);
  assert.equal(s.ask('pairSpeed', { factor: 2, inCopy: false }).ok, false);
});
test('§11.1 Демиург: затронутые тела показаны заранее; автор виден обитателям только по последствиям', () => {
  const s = open(flat('demiurge'));
  assert.deepEqual(
    s.quote(...push([1, 0, 0])).touched.map(t => t.id),
    ['b0002']
  );
  assert.deepEqual(
    s.quote('zone.add', { x: [3, 0, 0], r: 1, drag: 1 }).touched.map(t => t.id),
    ['b0002']
  );
  const t = named('trace');
  t.step(300);
  assert.ok(t.cmd('body.impulse', { id: 'b0003', j: [1e-6, 0, 0] }).ok);
  t.step(60);
  const g = JSON.stringify(t.frame().society.groups);
  assert.doesNotMatch(g, /author|демиург|вмешат/i);
  assert.equal(
    t.frame().trace.clues.some(c => /author|команд/i.test(JSON.stringify(c))),
    false
  );
});
const cosmic = role => ({
  profile: 'cosmic.v1',
  seed: 'к',
  role,
  params: {},
  cosmos: {
    domains: [
      {
        name: 'A',
        x: [0, 0, 0],
        config: { profile: 'orbital.dimensionless.v1', seed: '1', params: {}, bodies: [body([0, 0, 0], [0, 0, 0], 1)] },
      },
    ],
  },
});
test('§11.1 Демиург: цена правки внутри области, показанная заранее, совпадает со списанной', () => {
  const s = open(cosmic('demiurge')),
    p = { domain: 'd1', command: { kind: 'param.set', payload: { name: 'G', value: 3 } } },
    q = s.quote('domain.command', p),
    r = s.cmd('domain.command', p);
  assert.equal(10 - s.left(), r.ok ? 5 : 0);
  assert.equal(q.ok, r.ok, `предпросмотр: «${q.reason}», а команда ${r.ok ? 'исполнена' : 'отклонена'}`);
  assert.equal(q.cost, 10 - s.left());
});
test('§11.1 ограничения сценария действуют при любой роли: виды, число правок (пакет — по числу), предпросмотр согласован', () => {
  const s = open(flat('sandbox', { rules: { allow: ['param.set'], max: 2 } })),
    p = value => ({ kind: 'param.set', payload: { name: 'G', value } }),
    three = { commands: [p(1), p(2), p(3)] };
  assert.equal(s.cmd('body.remove', { id: 'b0002' }).ok, false);
  assert.equal(s.cmd('batch', three).ok, false);
  assert.equal(s.cmd('batch', { commands: [p(1), { kind: 'body.remove', payload: { id: 'b0002' } }] }).ok, false);
  assert.ok(s.cmd('batch', { commands: [p(1), p(2)] }).ok);
  assert.equal(s.cmd('param.set', p(3).payload).ok, false);
  assert.equal(
    s.ask('fork', { from: 'main', tick: 0, commands: [{ kind: 'body.remove', payload: { id: 'b0002' } }] }).ok,
    false
  );
});
test('§11.1 предпросмотр пакета сверх разрешённого числа правок — отказ, как и сама команда', () => {
  const s = open(flat('sandbox', { rules: { allow: null, max: 2 } })),
    b = { commands: [1, 2, 3].map(value => ({ kind: 'param.set', payload: { name: 'G', value } })) };
  assert.equal(s.quote('batch', b).ok, s.cmd('batch', b).ok);
});
test('T32 Архитектор: до старта правит, после — правка открывает другую ветвь с нуля, исходная нетронута', () => {
  const s = open(flat('architect'));
  assert.ok(s.cmd('param.set', { name: 'G', value: 2 }).ok);
  assert.equal(s.frame().branches.length, 1);
  s.step(20);
  const h = s.hash();
  const r = s.cmd('param.set', { name: 'G', value: 5 });
  if (r.ok) {
    assert.equal(s.frame().branches.length, 2);
    assert.equal(s.frame().tick, 0);
  }
  s.ask('select', { branch: 'main' });
  assert.equal(s.frame().tick, 20);
  assert.equal(s.hash(), h);
  assert.equal(
    s.ask('fork', { from: 'main', tick: 5, commands: [{ kind: 'param.set', payload: { name: 'G', value: 3 } }] }).ok,
    false
  );
});

// --- закрытые роли
const MODEL = {
    bodies: [
      { m: 1, x: [0, 0, 0], v: [0, 0, 0] },
      { m: 0.1, x: [2, 0, 0], v: [0, 0.5, 0] },
    ],
  },
  AX = { axes: [{ name: 'G', values: [0, 1] }], seeds: 2, horizon: 0.1, event: 'body.merged', noise: 'common' };
const PROBE = { x: [3, 3, 3], v: [0, 0, 0] };
const QUERIES = [
  ['hash'],
  ['bodiesOf', {}],
  ['bodiesOf', { branch: 'main', tick: 5 }],
  ...['universe', 'experiment', 'csv', 'metrics', 'observations', 'report'].map(kind => [
    'export',
    { kind, what: kind, format: kind },
  ]),
  ['compare', { a: 'main', b: 'main', metric: 'energy' }],
  ['series', { have: {} }],
  ['explain', { event: 'e000001' }],
  ['explain', { event: 'n1' }],
  ['until', { kinds: ['body.merged'], limit: 20 }],
  ['saved'],
  ['archive', {}],
  ...['self', 'group1', 'g0002', 'g0009'].map(group => ['archive', { group }]),
  ['party.export'],
  ['perturbation', {}],
  ['spectrum'],
  ['consequences'],
  ['reform', { paradigm: 'agent' }],
  ['pairSpeed', { factor: 1, inCopy: true }],
  ['pairSpeed', { factor: 1, inCopy: false }],
  ['select', { body: 'b0002' }],
  ['select', { id: 'b0003' }],
  ['select', { branch: 'main' }],
  ['enter', { id: 'd1' }],
  ...[
    ['body.remove', { id: 'b0002' }],
    ['body.remove', { id: 'b0003' }],
    ['body.edit', { id: 'b0003', set: { m: 1 } }],
    push([1, 0, 0]),
    ['instrument.add', { kind: 'gravity', body: 'b0003' }],
    ['param.set', { name: 'G', value: 2 }],
    ['batch', { commands: [{ kind: 'body.remove', payload: { id: 'b0003' } }] }],
    ['group.order', { id: 'g0001', deed: 'rest' }],
    ['group.order', { id: 'g0002', deed: 'rest' }],
    ['group.order', { id: 'self', deed: 'observe' }],
    ['group.order', { id: 'self', deed: 'trade', args: { to: 'g0002' } }],
    ['group.order', { id: 'self', deed: 'trade', args: { to: 'group1' } }],
    ['group.order', { id: 'self', deed: 'trade', args: { to: 'нет' } }],
    ['mind.add', { body: 'b0003' }],
    ['zone.add', ZONE],
    ['domain.command', { domain: 'd1', command: { kind: 'body.remove', payload: { id: 'b0003' } } }],
    ['study.model', { model: MODEL }],
    ['study.probe', { x: ['а', 0, 0], v: [0, 0, 0] }],
  ].flatMap(([kind, payload]) => [
    ['quote', { kind, payload }],
    ['validate', { kind, payload }],
    ['command', { kind, payload }],
  ]),
  ['batch.start', { ...AX, threads: 0 }],
  ['batch.estimate', AX],
  ['batch.plan'],
  ['batch.rows'],
  ['batch.file'],
  ['batch.csv'],
  ['batch.take', { id: 1 }],
  ['batch.paired', { a: [0], b: [1], what: 'metric' }],
  ['scenario.capture', { title: 'х' }],
  ['scenario.verify', {}],
  ['scenario.trial', {}],
  ['study.fit', { model: MODEL, search: false }],
  ['fork', { from: 'main', tick: 10, name: 'к' }],
  ['fork', { from: 'main', tick: 10, commands: [{ kind: 'body.remove', payload: { id: 'b0003' } }] }],
  ['seek', { tick: 5 }],
  ['seek', { tick: null }],
  ['undo'],
  ['rename', { id: 'main', name: 'я' }],
  ['remove', { id: 'main' }],
  ['inspection'],
  ['нет такого'],
];
const walk = (config, task, { probe = false, steps = 3 } = {}) => {
  const s = open(config, task);
  for (let i = 0; i < steps; i++) s.step(60);
  if (probe) {
    s.cmd('study.probe', PROBE);
    s.step(60);
  }
  for (const [type, o] of QUERIES) s.ask(type, o ?? {}, 3);
  if (probe) s.cmd('study.test', {});
  for (let i = 0; i < 3; i++) s.step(80);
  s.ask('party.export');
  return s.out;
};
const same = (a, b, tag) => {
  assert.equal(a.length, b.length, `${tag}: разное число ответов`);
  a.forEach((m, i) =>
    assert.ok(
      JSON.stringify(m) === JSON.stringify(b[i]),
      `${tag}: ответ ${i} (${m.type}) выдаёт скрытое:\n${JSON.stringify(m).slice(0, 300)}\n${JSON.stringify(b[i]).slice(0, 300)}`
    )
  );
};
const dark = (name, x, m, extra = {}) => ({ kind: 'body', name, m, r: 0.02, x, v: [0, 0, 0], ...extra });
const hiddenWorld = list => {
  const c = clone(SCENARIOS.hidden.config());
  c.params = { ...c.params, G: 0 };
  c.bodies = [c.bodies[0], ...list];
  c.study.hidden = list.map((_, i) => `b${String(i + 2).padStart(4, '0')}`);
  return c;
};
test('§10.1 Исследователь: миры, различающиеся только скрытым (масса, имя, вид, число), дают слово в слово одни ответы и кадры', () => {
  const t = SCENARIOS.hidden.task,
    base = walk(hiddenWorld([dark('Тьма', [40, 0, 0], 0.3)]), t, { probe: true });
  same(base, walk(hiddenWorld([dark('Иное', [40, 1, 0], 7)]), t, { probe: true }), 'масса, имя, место');
  same(base, walk(hiddenWorld([dark('Тьма', [40, 0, 0], 0.3, { kind: 'planet' })]), t, { probe: true }), 'вид');
  same(
    walk(hiddenWorld([dark('Тьма', [40, 0, 0], 0.3)]), t),
    walk(hiddenWorld([dark('Тьма', [40, 0, 0], 0.3), dark('Ещё', [60, 0, 0], 2), dark('И ещё', [-60, 0, 0], 2)]), t),
    'число скрытых тел'
  );
});
test('§10.1 Внутренний наблюдатель: имена, ID и далёкие тела, которых группа не видит, ни на что в ответах не влияют', () => {
  const t = SCENARIOS.inner.task,
    c = f => {
      const q = clone(SCENARIOS.inner.config());
      q.params.G = 0;
      f(q);
      return q;
    },
    base = walk(
      c(() => {}),
      t,
      { steps: 8 }
    );
  same(
    base,
    walk(
      c(q => {
        q.bodies.forEach((b, i) => {
          b.name = `Т${i}`;
        });
        q.society.groups[1].name = 'Чужие';
      }),
      t,
      { steps: 8 }
    ),
    'имена'
  );
  same(
    base,
    walk(
      c(q => {
        q.bodies.push(dark('Тьма', [400, 0, 0], 0.3));
      }),
      t,
      { steps: 8 }
    ),
    'лишнее тело'
  );
});
const SECRET = config => {
  const w = createWorld(config).world;
  return [w.seed, ...w.entities.map(b => b.id), ...(w.society?.groups ?? []).map(g => g.id)];
};
test('§10.1 в ответах и кадрах закрытых ролей нет ID, зерна, хешей, скрытых имён; время и ошибки — без внутренностей', () => {
  for (const key of ['hidden', 'inner']) {
    const c = SCENARIOS[key].config(),
      ids = SECRET(c),
      names =
        key === 'hidden'
          ? ['Тёмное тело']
          : c.bodies
              .map(b => b.name)
              .concat(c.society.groups.slice(1).map(g => g.name))
              .filter(n => n !== 'Солнце');
    for (const m of walk(c, SCENARIOS[key].task, { probe: key === 'hidden', steps: 8 })) {
      const s = JSON.stringify(m).replace(/\\?"projectionHash\\?":\\?"[0-9a-f]{64}\\?"/g, '');
      for (const q of [...ids, ...names])
        assert.ok(!s.includes(q), `${key}: «${q}» в ${s.slice(Math.max(0, s.indexOf(q) - 200), s.indexOf(q) + 60)}`);
      assert.doesNotMatch(s, /[0-9a-f]{64}/, `${key}: хеш мира`);
      assert.doesNotMatch(s, /Cannot read|undefined \(|is not a/, `${key}: внутренняя ошибка`);
    }
  }
});
test('§10.1 поглощение скрытого тела, остановка мира и гибель пробы не называют скрытое', () => {
  const c = contact => {
    const q = hiddenWorld([dark('Тайна', [0.5, 0, 0], 0.3)]);
    q.params.contact = contact;
    q.bodies[0] = { ...q.bodies[0], x: [0, 0, 0], v: [2, 0, 0] };
    return q;
  };
  for (const contact of ['merge', 'halt']) {
    const s = open(c(contact), SCENARIOS.hidden.task);
    s.step(40);
    s.cmd('study.probe', PROBE);
    s.step(120);
    s.ask('party.export');
    for (const m of s.out) {
      const q = JSON.stringify(m);
      assert.ok(!q.includes('Тайна') && !/b000\d/.test(q), `${contact}: ${q.slice(0, 400)}`);
    }
  }
  const s = open(hiddenWorld([dark('Тайна', [3.2, 3, 3], 0.3, { r: 0.1 })]), SCENARIOS.hidden.task);
  s.step(5);
  s.cmd('study.probe', { x: [3, 3, 3], v: [1, 0, 0] });
  s.step(200);
  for (const m of s.out) assert.ok(!JSON.stringify(m).includes('Тайна'));
});
test('§10.1 Исследователь не может нащупать скрытые тела посторонним заданием (task.start по настоящему ID)', () => {
  const t = (kind, args) => {
    const s = named('hidden');
    s.step(20);
    const r = s.cmd('task.start', { kind, args });
    return [r.ok, r.diagnostics.map(d => d.message)];
  };
  for (const kind of ['pair.bound', 'orbit.circular'])
    assert.deepEqual(
      t(kind, { primary: 'b0001', secondary: 'b0002' }),
      t(kind, { primary: 'b0001', secondary: 'b0003' }),
      `${kind}: существующее скрытое тело отличимо от несуществующего`
    );
});
test('§10.1 Внутренний наблюдатель не узнаёт вид и число чужих тел и групп через task.start', () => {
  const t = (kind, args) => {
    const s = named('inner');
    s.step(20);
    const r = s.cmd('task.start', { kind, args });
    return [r.ok, r.diagnostics.map(d => d.message)];
  };
  assert.deepEqual(t('star.supernova', { star: 'b0001' }), t('star.supernova', { star: 'b0009' }));
  assert.deepEqual(t('society.question', { group: 'g0002' }), t('society.question', { group: 'g0009' }));
});
test('§10.1 Подсказки ограниченной роли не сообщают число скрытых тел', () => {
  const f = named('hidden').frame();
  assert.doesNotMatch(
    JSON.stringify(f.tasks),
    /второе тело|двумя телами|двух тел|невидимого тела/,
    'подсказки всех ступеней лежат в кадре с самого начала'
  );
});

const truth = () => ({
    bodies: createWorld(SCENARIOS.hidden.config()).world.entities.map(b => ({ m: b.m, x: b.x, v: b.v })),
  }),
  WRONG = { bodies: [{ m: 1, x: [0, 0, 0], v: [0, 0, 0] }] };
const attempt = (s, model) => {
  s.cmd('study.model', { model });
  return s.cmd('study.test', {});
};
test('§11.1 Исследователь: верная модель проходит отложенный опыт, неверная нет; после успеха мир раскрыт', () => {
  const s = named('hidden').step(50);
  assert.equal(s.cmd('study.test', {}).ok, false, 'без модели');
  attempt(s, WRONG);
  assert.equal(s.frame().study.tests[0].right, false);
  assert.equal(s.frame().sealed, true);
  attempt(s, truth());
  s.step(5);
  const f = s.frame();
  assert.ok(!f.sealed);
  assert.equal(f.party.disclosed, true);
  assert.equal(f.tasks.at(-1).status, 'done');
  assert.ok(f.bodies.some(b => b.name === 'Тёмное тело'));
});
test('T32 Исследователь: число проверок ограничено — копии ветвей не дают новых попыток', () => {
  const s = named('hidden').step(50);
  let made = 0;
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 2; k++) if (s.frame().sealed && attempt(s, WRONG).ok) made++;
    s.ask('fork', { from: 'main', tick: 49 - i, name: `к${i}` });
  }
  assert.ok(made <= 3, `проведено ${made} проверок при разрешённых 3, мир ещё закрыт: ${s.frame().sealed}`);
});
test('T32 Исследователь: после раскрытия мира задание не засчитывается', () => {
  const s = named('hidden').step(50);
  assert.ok(s.ask('disclose').ok);
  assert.ok(s.frame().bodies.some(b => b.name === 'Тёмное тело'));
  attempt(s, truth());
  s.step(5);
  assert.notEqual(s.frame().tasks.at(-1).status, 'done', 'награда за ответ, который мир сам показал');
});
test('§10.1 раскрытие записано, необратимо, видно в каждой ветви, переживает сохранение', () => {
  const s = named('hidden').step(50);
  s.ask('fork', { from: 'main', tick: 10, name: 'к' });
  s.ask('disclose');
  s.ask('select', { branch: 'main' });
  assert.equal(s.frame().party.disclosed, true);
  s.ask('undo');
  s.ask('seek', { tick: 3 });
  assert.equal(s.frame().party.disclosed, true);
  s.ask('seek', { tick: null });
  const text = s.ask('keep').text,
    z = open(SCENARIOS.orbit.config());
  assert.ok(z.ask('inspect', { text }, 400).ok);
  assert.ok(z.ask('commit', {}, 100).ok);
  assert.equal(z.frame().party.disclosed, true);
  const a = named('hidden').step(50),
    y = open(SCENARIOS.orbit.config());
  y.ask('inspect', { text: a.ask('keep').text }, 400);
  y.ask('commit', {}, 100);
  assert.equal(y.frame().sealed, true, 'нераскрытая партия остаётся закрытой после чтения');
  assert.ok(!JSON.stringify(y.frame()).includes('Тёмное тело'));
});
test('T32 Внутренний наблюдатель: распоряжается только своей группой; чужая и настоящий ID — отказ', () => {
  const s = named('inner').step(20);
  for (const [kind, payload] of [
    ['group.order', { id: 'g0002', deed: 'rest' }],
    ['group.order', { id: 'group1', deed: 'rest' }],
    ['group.edit', { id: 'self', set: { energy: 1e9 } }],
    ['archive.lose', { id: 'self' }],
    ['group.add', { body: 'b0002' }],
    [
      'batch',
      {
        commands: [
          { kind: 'group.order', payload: { id: 'self', deed: 'rest' } },
          { kind: 'group.edit', payload: { id: 'self', set: { energy: 9 } } },
        ],
      },
    ],
  ])
    assert.equal(s.cmd(kind, payload).ok, false, `${kind} ${JSON.stringify(payload)}`);
  assert.ok(s.cmd('group.order', { id: 'self', deed: 'observe' }).ok);
});
test('§11.1 Внутренний наблюдатель: настоящий ID своей группы не подтверждается — только self', () => {
  const s = named('inner').step(20);
  assert.equal(s.cmd('group.order', { id: 'g0001', deed: 'rest' }).ok, false, 'g0001 принят вместо self');
});
test('T32 новая партия не получает событий и ответов прежней', () => {
  const s = named('hidden').step(30),
    g = s.frame().gen;
  s.ask('play', { on: true });
  s.ask('new', { config: SCENARIOS.orbit.config() });
  const from = s.out.length;
  s.step(5);
  for (const m of s.out.slice(from)) {
    assert.ok(m.gen > g);
    assert.doesNotMatch(JSON.stringify(m), /study\.solve|светило/);
  }
  assert.equal(s.frame().role, 'sandbox');
  near(s.frame().tick, 5, 400, 'такт');
});

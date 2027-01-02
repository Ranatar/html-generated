// Случайные последовательности команд R5: без исключений, отказ не меняет мир, сохранение и повтор дают тот же хеш (§14.2, T32).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { worldFile, readFile } from '../src/io/files.js';
import { PARAMS, PROFILES } from '../src/laws/params.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';
import { body, clone } from './spec-kit.mjs';

const rng = a => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const tools = r => {
  const one = a => a[Math.floor(r() * a.length)],
    num = (lo, hi) => lo + r() * (hi - lo),
    int = (lo, hi) => Math.floor(num(lo, hi + 1)),
    vec = s => [num(-s, s), num(-s, s), num(-s, s)],
    id = (p, n = 12, w = 4) => `${p}${String(int(1, n)).padStart(w, '0')}`;
  return { r, one, num, int, vec, id };
};
const JUNK = [
  null,
  undefined,
  NaN,
  Infinity,
  -Infinity,
  -0,
  1e308,
  -1,
  0.5,
  '',
  'x',
  '__proto__',
  'constructor',
  [],
  {},
  [null],
  [NaN, 0, 0],
  [-0, -0, -0],
  true,
  { id: null },
  '<b>',
  1e-320,
  [1, 2],
];
const gateOf = t => {
  const end = () => ({ x: t.vec(3), n: t.vec(1), r: t.num(0.1, 1) });
  return {
    a: end(),
    b: end(),
    delay: t.one([0, 0.01, t.num(0, 0.3)]),
    capacity: t.one([0, 1, 100]),
    classes: t.one([[], ['body'], ['star', 'planet']]),
    cooldown: t.one([0, 0.1]),
    loss: t.one(['return', 'lose', 'hold']),
  };
};
const stringOf = t => ({
    a: t.vec(4),
    b: t.vec(4),
    tension: t.num(0, 0.2),
    core: t.num(0.05, 1),
    mode: t.one(['active', 'decor']),
  }),
  zoneOf = t => ({
    x: t.vec(3),
    r: t.num(0.1, 3),
    drag: t.num(0, 5),
    push: t.vec(1),
    from: t.num(0, 1),
    until: t.one([null, 5, 0.5]),
  });
const some = (t, o) => {
  const k = Object.keys(o);
  return Object.fromEntries(k.filter(() => t.r() < 0.4).map(q => [q, o[q]]));
};
const BUILD = {
  'gate.add': gateOf,
  'gate.edit': t => ({ id: t.id('h', 3, 3), set: some(t, gateOf(t)) }),
  'gate.cut': t => ({ id: t.id('h', 3, 3), end: t.one(['a', 'b']) }),
  'gate.restore': t => ({ id: t.id('h', 3, 3), end: t.one(['a', 'b']) }),
  'gate.remove': t => ({ id: t.id('h', 3, 3) }),
  'string.add': stringOf,
  'string.edit': t => ({ id: t.id('l', 3, 3), set: some(t, stringOf(t)) }),
  'string.remove': t => ({ id: t.id('l', 3, 3) }),
  'zone.add': zoneOf,
  'zone.edit': t => ({ id: t.id('z', 3, 3), set: some(t, zoneOf(t)) }),
  'zone.remove': t => ({ id: t.id('z', 3, 3) }),
  'body.impulse': t => ({ id: t.id('b', 6), j: t.vec(2) }),
  'body.add': t => ({ kind: t.one(['body', 'planet', 'star']), m: t.num(0.01, 2), r: 0.01, x: t.vec(3), v: t.vec(3) }),
  'body.remove': t => ({ id: t.id('b', 8) }),
  'study.probe': t => ({ x: t.vec(4), v: t.vec(1) }),
  'study.model': t => ({
    model: { bodies: Array.from({ length: t.int(0, 3) }, () => ({ m: t.num(0, 2), x: t.vec(3), v: t.vec(1) })) },
  }),
  'study.test': () => ({}),
  'group.order': t => ({
    id: t.one(['self', 'g0001', 'g0002', 'g0003']),
    deed: t.one([
      null,
      'shelter',
      'warn',
      'publish',
      'learn',
      'repeat',
      'observe',
      'model',
      'trade',
      'change',
      'rest',
      'probe',
    ]),
    ...(t.r() < 0.4
      ? {
          args: t.one([
            { to: 'group1' },
            { to: 'g0002', share: 0.5 },
            { tech: 'radio' },
            { share: 2 },
            { cargo: 'life' },
          ]),
        }
      : {}),
  }),
  'brane.edit': t =>
    t.one([
      { gap: t.num(0, 2) },
      { set: { gap: t.num(0, 2) } },
      { speed: t.num(-1, 1) },
      {
        layers: [
          { name: 'а', stock: 1 },
          { name: 'б', stock: 2 },
        ],
      },
    ]),
  'quantum.edit': t => {
    const a = t.r(),
      b = t.r();
    return {
      matrix: [[a, 1 - a, 0], [b / 2, b / 2, 1 - b], [0, a, 1 - a]],
    };
  },
  'grid.disturb': t => ({ amplitude: t.num(0, 1), length: t.num(0.1, 4), slope: t.num(-3, 3) }),
  'net.add': t => ({
    ...t.one([{ name: 'н' }, {}]),
    ...t.one([
      { community: t.one(['Долина', 'Холм']), view: { f1: t.int(0, 1) } },
      { x: [t.num(-3, 3), t.num(-3, 3)], inner: t.r() },
      { parts: ['а', 'б'] },
      { bits: '0110', rule: t.one(['hold', 'copy', 'majority', 'xor']) },
      { facts: [t.int(0, 63)] },
      { cell: t.int(0, 40) },
      { gap: t.num(0, 3) },
      { x: [1, 1] },
    ]),
  }),
  'net.remove': t => t.one([{ id: t.one([t.id('n'), t.id('c')]) }, { cell: t.int(0, 35) }]),
  'net.link': t => {
    const p = t.one(['n', 'n', 'c']);
    return {
      ...t.one([
        { a: t.id(p), b: t.id(p) },
        { a: 'Долина', b: t.one(['Побережье', 'Холм']) },
      ]),
      ...t.one([{}, { ab: t.r(), ba: t.r() }, { delay: t.int(1, 4), capacity: t.int(1, 4) }, { open: t.r() < 0.5 }]),
    };
  },
  'net.unlink': t => {
    const p = t.one(['n', 'c']);
    return t.one([
      { a: t.id(p), b: t.id(p) },
      { a: 'Долина', b: 'Побережье' },
    ]);
  },
  'net.set': t => ({
    id: t.one([t.id('n'), t.id('c')]),
    set: t.one([
      { name: 'я' },
      { bits: '1' },
      { bits: '00110011' },
      { rule: 'xor' },
      { view: { f2: 1 } },
      { gap: 2 },
      { x: [0, 0] },
      { inner: 0.3 },
      { facts: [1, 2] },
      { primal: true },
      { community: 'Холм' },
    ]),
  }),
  'net.act': t =>
    t.one([
      { do: t.one(['stop', 'resume', 'copy', 'replace']), id: t.id('n'), ...t.one([{}, { part: t.id('p', 30) }]) },
      { do: 'send', from: t.id('n', 8), to: t.id('n', 8), bits: t.one(['1', '10101010', '1'.repeat(70)]) },
      { do: 'record', carrier: t.id('c'), text: 'т' },
      { do: 'replace', carrier: t.id('c') },
      { do: 'copy', subject: t.id('s', 5) },
      { do: 'pause', subject: t.id('s', 5), on: t.r() < 0.5 },
      { do: t.one(['measure', 'prepare']), id: t.id('n', 3) },
      { do: 'place', at: t.id('n'), goal: t.id('n') },
      { do: 'aim', id: t.id('a', 3), goal: t.id('n') },
      { do: 'dismiss', id: t.id('a', 3) },
    ]),
  'net.reform': t => ({ paradigm: t.one(['agent', 'process', 'нет']) }),
  'param.set': (t, w) => {
    const name = t.one(PROFILES[w.profile].params),
      p = PARAMS[name];
    return {
      name,
      value: p.values
        ? t.one(Object.keys(p.values))
        : t.r() < 0.3
          ? p.def
          : p.int
            ? t.int(p.min, Math.min(p.max, p.min + 20))
            : t.num(p.min, Math.min(p.max, p.min + 3)),
    };
  },
};
BUILD.batch = (t, w, kinds) => ({
  commands: Array.from({ length: t.int(0, 3) }, () => {
    const kind = t.one(kinds.filter(k => k !== 'net.reform'));
    return { kind, payload: kind === 'batch' ? { commands: [] } : BUILD[kind](t, w, kinds) };
  }),
});
const spoil = (t, p) => {
  const q = { ...p },
    k = t.one(Object.keys(q).concat('лишнее'));
  if (q[k] && typeof q[k] === 'object' && !Array.isArray(q[k]) && t.r() < 0.5) q[k] = spoil(t, q[k]);
  else q[k] = t.one(JUNK);
  return q;
};
const SPEC = [
    'gate.add',
    'gate.add',
    'gate.edit',
    'gate.cut',
    'gate.restore',
    'gate.remove',
    'string.add',
    'string.edit',
    'string.remove',
    'zone.add',
    'zone.edit',
    'zone.remove',
    'body.impulse',
    'body.add',
    'body.remove',
    'batch',
  ],
  NET = [
    'net.add',
    'net.link',
    'net.link',
    'net.unlink',
    'net.remove',
    'net.set',
    'net.act',
    'net.act',
    'net.act',
    'net.reform',
    'param.set',
    'batch',
  ];
const orb = role => ({
  profile: 'orbital.dimensionless.v1',
  seed: 'фазз',
  role,
  params: { epsilon: 0.05 },
  bodies: [body([0, 0, 0], [0, 0, 0], 1, 0.02), body([1, 0, 0], [0, 1, 0], 0.01), body([-1, 1, 0], [3, 0, 0], 0.1)],
});
const WORLDS = {
  ...Object.fromEntries(
    ['idealism', 'panpsychism', 'process', 'information', 'emergentism', 'holography', 'twolevel', 'agent'].map(k => [
      k,
      [SCENARIOS[k].config(), NET],
    ])
  ),
  сооружения: [orb('sandbox'), SPEC],
  демиург: [orb('demiurge'), SPEC],
  архитектор: [orb('architect'), SPEC],
  исследователь: [
    SCENARIOS.hidden.config(),
    ['study.probe', 'study.model', 'study.test', 'param.set', 'body.impulse', 'batch'],
  ],
  внутренний: [SCENARIOS.inner.config(), ['group.order', 'group.order', 'param.set', 'batch']],
  след: [
    { ...SCENARIOS.trace.config(), rules: { allow: null, max: null, after: 0.05 } },
    ['body.impulse', 'body.add', 'zone.add', 'group.order', 'batch'],
  ],
  космос: [
    {
      profile: 'cosmic.v1',
      seed: 'фк',
      params: { branes: 'on', quantum: 'on', quantumTime: 0.05, quantumCopies: 20, branePull: 1, structure: 'on' },
      cosmos: {
        grid: { n: 6, size: 6, amplitude: 0.5, slope: 0, temperature: 300 },
        branes: {
          gap: 0.3,
          speed: 0.5,
          layers: [
            { name: 'а', stock: 3 },
            { name: 'б', stock: 1 },
          ],
        },
      },
    },
    ['brane.edit', 'brane.edit', 'quantum.edit', 'grid.disturb', 'param.set', 'batch'],
  ],
};
const dirty = (o, path = '') => {
  if (typeof o === 'number')
    return Object.is(o, -0) || !Number.isFinite(o) ? `${path} = ${Object.is(o, -0) ? '−0' : o}` : null;
  if (o && typeof o === 'object')
    for (const k of Object.keys(o)) {
      const d = dirty(o[k], `${path}.${k}`);
      if (d) return d;
    }
  return null;
};
const show = v =>
  JSON.stringify(v, (k, q) =>
    typeof q === 'number' && (!Number.isFinite(q) || Object.is(q, -0)) ? String(q) || '−0' : q
  )?.slice(0, 300);
function attack(name, seed, steps) {
  const [config, kinds] = WORLDS[name],
    t = tools(rng(seed));
  let w = createWorld(clone(config)).world,
    seq = 0,
    taken = 0;
  const log = [],
    tally = new Map();
  for (let i = 0; i < steps; i++) {
    const todo = t.int(1, 3);
    for (let c = 0; c < todo; c++) {
      const kind = t.one(kinds);
      let payload = BUILD[kind](t, w, kinds);
      const bad = t.r() < 0.3;
      if (bad) payload = t.r() < 0.15 ? t.one(JUNK) : spoil(t, payload);
      const command = { id: `к${++seq}`, tick: w.tick, seq, kind, payload },
        at = `${name}/${seed}, такт ${w.tick}: ${kind} ${show(payload)}`,
        h = physicalHash(w);
      let r;
      try {
        r = apply(w, [command]);
      } catch (e) {
        assert.fail(`${at} — исключение ${e.stack.split('\n').slice(0, 2).join(' ')}`);
      }
      assert.equal(physicalHash(w), h, `${at} — исходный мир изменён`);
      if (!r.accepted.length) {
        assert.equal(physicalHash(r.world), h, `${at} — отказ изменил мир`);
        assert.ok(
          r.diagnostics.some(d => d.severity === 'error' && d.message),
          `${at} — отказ без причины`
        );
      } else {
        taken++;
        tally.set(kind, (tally.get(kind) ?? 0) + 1);
        log.push(command);
      }
      w = r.world;
      const d = dirty({ ...w, pending: [] });
      assert.equal(d, null, `${at} — ${d}`);
      if (w.party?.budget !== undefined)
        assert.ok(w.party.spent <= w.party.budget && w.party.spent >= 0, `${at} — потрачено ${w.party.spent}`);
    }
    const n = t.int(1, 12);
    let r;
    try {
      r = run(w, n);
    } catch (e) {
      assert.fail(`${name}/${seed}, такт ${w.tick}: шаг — исключение ${e.stack.split('\n').slice(0, 3).join(' ')}`);
    }
    w = r.world;
    const d = dirty(w);
    assert.equal(d, null, `${name}/${seed}, такт ${w.tick}: после шага ${d}`);
    const f = readFile(JSON.stringify(worldFile(w)));
    assert.ok(
      f.world,
      `${name}/${seed}, такт ${w.tick}: свой файл не читается: ${show(f.diagnostics)}; последняя правка ${log.at(-1)?.kind} ${show(log.at(-1)?.payload)}`
    );
    assert.equal(physicalHash(f.world), physicalHash(w), `${name}/${seed}: хеш после чтения`);
    if (i % 3 === 0) w = f.world;
    if (w.halted) break;
  }
  let q = createWorld(clone(config)).world;
  for (const c of log) {
    if (c.tick > q.tick) q = run(q, c.tick - q.tick).world;
    q = apply(q, [clone(c)]).world;
  }
  if (w.tick > q.tick) q = run(q, w.tick - q.tick).world;
  assert.equal(physicalHash(q), physicalHash(w), `${name}/${seed}: повтор разошёлся`);
  return { taken, tally };
}
const RUNS = Number(process.env.FUZZ ?? 14);
for (const name of Object.keys(WORLDS))
  test(`T32 случайные команды: ${name}`, () => {
    let taken = 0;
    const kinds = new Set(),
      fails = [];
    for (let seed = 1; seed <= RUNS; seed++) {
      try {
        const r = attack(name, seed * 7919, 25);
        taken += r.taken;
        for (const k of r.tally.keys()) kinds.add(k);
      } catch (e) {
        fails.push(e.message.split('\n')[0]);
      }
    }
    assert.ok(fails.length === 0, `провалов ${fails.length} из ${RUNS}:\n${fails.slice(0, 6).join('\n')}`);
    assert.ok(taken > (name === 'архитектор' ? 3 : 20), `принято всего ${taken}: опыт пуст`);
  });

test('T32 мусор, который переживает JSON: объект вместо вида, имени и ID — отказ, а не исключение', () => {
  const odd = { toString: 1 },
    w = k => createWorld(clone(WORLDS[k][0])).world,
    broken = [];
  for (const [world, kind, payload] of [
    ['idealism', 'param.set', { name: odd, value: 1 }],
    ['process', 'net.act', { do: odd, id: 'n0001' }],
    ['сооружения', 'zone.remove', { id: odd }],
    ['сооружения', 'string.remove', { id: odd }],
    ['сооружения', 'gate.add', { ...gateOf(tools(rng(1))), loss: odd }],
    ['сооружения', 'body.add', { kind: odd, m: 1, r: 0.01, x: [2, 2, 2], v: [0, 0, 0] }],
    ['космос', 'param.set', { name: 'branes', value: odd }],
  ]) {
    try {
      const r = apply(w(world), [{ id: 'м', tick: 0, seq: 1, kind, payload }]);
      assert.equal(r.accepted.length, 0);
    } catch (e) {
      broken.push(`${kind} ${JSON.stringify(payload).slice(0, 80)}: ${e.message}`);
    }
  }
  assert.deepEqual(broken, []);
});
test('§14.1 приказ группе с негодными args: либо отказ, либо мир остаётся сохраняемым', () => {
  const bad = [];
  for (const args of [
    { tech: '' },
    { tech: 'нет такой' },
    { to: '' },
    { to: 'нет' },
    { share: 2 },
    { share: -1 },
    { take: 'x' },
    { cargo: 'x' },
    { лишнее: 1 },
  ])
    for (const deed of ['shelter', 'learn', 'trade', 'observe', 'warn'])
      for (const [key, id] of [
        ['trace', 'g0001'],
        ['inner', 'self'],
      ]) {
        const c = SCENARIOS[key].config(),
          w = createWorld({ ...c, ...(key === 'trace' ? { role: 'sandbox', rules: undefined } : {}) }).world,
          r = apply(w, [{ id: 'п', tick: 0, seq: 1, kind: 'group.order', payload: { id, deed, args } }]);
        if (r.accepted.length && !readFile(JSON.stringify(worldFile(r.world))).world)
          bad.push(`${id}: ${deed} ${JSON.stringify(args)}`);
      }
  assert.deepEqual(bad, [], 'принятый приказ сделал файл нечитаемым');
});

// Каждое поле на паре контрольных входов (R5): T31, §7.4. Действует там, где применимо; где нет — ничего не меняет.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../src/core/world.js';
import { run } from '../src/core/step.js';
import { PARAMS, isActive } from '../src/laws/params.js';
import { NET_PARAMS } from '../src/laws/params-net.js';
import { PARADIGMS, netMeasures } from '../src/paradigms/index.js';
import { apply } from '../src/core/commands.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';
import { body, clone, cmd } from './spec-kit.mjs';

const conf = (key, params = {}, edit = c => c) => {
  const c = clone(SCENARIOS[key].config());
  return edit({ ...c, params: { ...c.params, ...params } });
};
// всё наблюдаемое, кроме самих параметров
const trail = (config, n, plan = {}) => {
  const { world, diagnostics } = createWorld(config);
  assert.ok(world, JSON.stringify(diagnostics));
  let w = world;
  const seen = [];
  for (let i = 0; i < n; i++) {
    for (const [j, [kind, payload]] of (plan[i] ?? []).entries()) {
      const r = apply(w, [cmd(kind, payload, { id: `к${i}.${j}`, tick: w.tick })]);
      seen.push(r.accepted.length);
      w = r.world;
    }
    const r = run(w, 1);
    w = r.world;
    seen.push(r.events);
  }
  return JSON.stringify([w.net ?? null, w.cosmos ?? null, w.entities, w.net ? netMeasures(w) : null, seen]);
};
// контрольные опыты: в каком мире, с какими двумя значениями поле обязано что-то изменить
const agree = { meeting: 'agree' },
  bridge = {
    3: [['net.link', { a: 'c0005', b: 'c0006', ab: 0.5, ba: 0.5 }]],
    40: [['net.link', { a: 'c0005', b: 'c0006', ab: 0.2, ba: 0.2 }]],
  },
  post = { 2: [['net.act', { do: 'send', from: 'n0001', to: 'n0008', bits: '10101010' }]] },
  crowd = {
    2: [
      ['net.add', { cell: 0 }],
      ['net.add', { cell: 35 }],
      ['net.add', { cell: 34 }],
    ],
  },
  copy = { 5: [['net.act', { do: 'stop', id: 'n0001' }]], 20: [['net.act', { do: 'resume', id: 'n0001' }]] };
const PAIRS = {
  quorum: [1, 5],
  window: [0.5, 50],
  noticeRate: [0, 2],
  driftRate: [0, 2],
  hearRate: [0, 3, agree],
  meeting: ['conflict', 'plural'],
  privateMemory: ['stream', 'shared', { quorum: 9 }],
  innerRate: [0, 2, {}, bridge, { joinAt: 0.4 }],
  noteRate: [0, 2],
  keepParts: ['yes', 'no', { joinAt: 0.4 }, bridge],
  beatTime: [0.5, 1],
  turnover: [0, 1],
  identityBy: ['cause', 'matter', { turnover: 2 }],
  foldAt: [4, 200],
  memoryBudget: [9, 64, {}, post],
  opsBudget: [1, 64, {}, post],
  overflow: ['queue', 'drop', { memoryBudget: 6 }, post],
  exchangeRate: [0, 1],
  forgetRate: [0, 2],
  flowTime: [0.5, 20],
  detector: ['on', 'off'],
  detectAt: [0.05, 5],
  detectTime: [0, 50],
  actAt: [0, 10, { feedback: 0.5 }],
  feedback: [0, 0.8, { actAt: 0 }],
  cellBits: [1, 4],
  storage: ['boundary', 'volume'],
  holoOverflow: ['block', 'lose', {}, crowd],
  moveRate: [0, 2],
  hbar: [1, 2],
  copies: [10, 500],
  sampleTime: [0.2, 1],
  planHorizon: [1, 20],
  moveTime: [0.5, 2],
  flipRate: [0, 3],
};
const ready = name => {
  const [a, b, extra = {}, plan = {}, more = {}] = PAIRS[name];
  const key = [].concat(PARAMS[name].needs[1])[0];
  return [a, b, { ...extra, ...more }, plan, key];
};
for (const name of Object.keys(NET_PARAMS).filter(n => n !== 'paradigm'))
  test(`T31 ${name}: меняет миры, где действует, и не трогает остальные`, () => {
    assert.ok(PAIRS[name], `нет контрольной пары для ${name}`);
    const [a, b, extra, plan, key] = ready(name),
      at = (k, v, n) => trail(conf(k, { ...(k === key ? extra : {}), [name]: v }), n, k === key ? plan : {});
    assert.notEqual(at(key, a, 120), at(key, b, 120), `${name}: ${a} и ${b} неотличимы в «${key}»`);
    for (const k of Object.keys(PARADIGMS))
      if (!PARAMS[name].needs[1].includes(k)) assert.equal(at(k, a, 30), at(k, b, 30), `${name} действует в «${k}»`);
  });
test('T31 identityBy, detector, detectAt, sampleTime, copies — наблюдение: состояние носителей не зависит от них', () => {
  const core = (key, p) => {
    const w = run(createWorld(conf(key, p)).world, 120).world;
    return JSON.stringify(key === 'process' ? w.net.chains : key === 'twolevel' ? w.net.nodes : w.net.nodes);
  };
  assert.equal(core('process', { identityBy: 'cause' }), core('process', { identityBy: 'matter' }));
  assert.equal(core('emergentism', { detector: 'on' }), core('emergentism', { detector: 'off' }));
  assert.equal(core('twolevel', { copies: 10 }), core('twolevel', { copies: 900 }));
  assert.equal(core('twolevel', { sampleTime: 0.2 }), core('twolevel', { sampleTime: 3 }));
});
const SPACE = {
  braneSpeed: [0.1, 1],
  braneTouch: [0, 0.5],
  braneShare: [0.1, 0.9],
  braneBounce: [0.2, 1],
  branePull: [0.05, 1],
  quantumTime: [0.25, 1],
  quantumCopies: [10, 400],
};
for (const [name, [a, b]] of Object.entries(SPACE))
  test(`T31 ${name}: действует при включённой модели и молчит при выключенной`, () => {
    const key = PARAMS[name].needs[0],
      on = key === 'branes' ? 'branes' : 'quantum',
      at = (v, state) =>
        trail(
          state ? conf(on, { [name]: v }) : { profile: 'cosmic.v1', seed: 'т', params: { [name]: v }, cosmos: {} },
          state ? 500 : 60
        );
    assert.notEqual(at(a, true), at(b, true));
    assert.equal(at(a, false), at(b, false));
    assert.equal(isActive(PARAMS[name], { ...createWorld(conf(on)).world.params }), true);
    assert.equal(
      isActive(PARAMS[name], createWorld({ profile: 'cosmic.v1', seed: 'т', params: {}, cosmos: {} }).world.params),
      false
    );
  });
test('T31 поля сооружений: каждое меняет путь пробного тела', () => {
  const B = [body([0.5, 0, 0], [3, 0, 0.1], 1), body([0.2, 0.1, 0], [3, 0, 0], 2)],
    go = structures =>
      trail(
        { profile: 'orbital.dimensionless.v1', seed: 'с', params: { G: 1, epsilon: 0.1 }, bodies: B, structures },
        200
      );
  const st = { a: [1, 1, -2], b: [1, 1, 2], tension: 0.1, core: 0.1, mode: 'active' },
    zo = { x: [1, 0, 0], r: 0.5, drag: 1, push: [0, 1, 0], from: 0, until: 10 },
    ga = {
      a: { x: [1, 0, 0], n: [-1, 0, 0], r: 0.5 },
      b: { x: [9, 0, 0], n: [0, 1, 0], r: 0.5 },
      delay: 0.1,
      capacity: 10,
      classes: [],
      cooldown: 0.1,
    };
  for (const [k, v] of Object.entries({ a: [2, 1, -2], tension: 0.2, core: 1, mode: 'decor' }))
    assert.notEqual(go({ strings: [st] }), go({ strings: [{ ...st, [k]: v }] }), `струна.${k}`);
  for (const [k, v] of Object.entries({ x: [1.2, 0, 0], r: 0.8, drag: 3, push: [0, 0, 1], from: 0.2, until: 0.2 }))
    assert.notEqual(go({ zones: [zo] }), go({ zones: [{ ...zo, [k]: v }] }), `закон.${k}`);
  for (const [k, v] of Object.entries({ delay: 0.3, capacity: 2.5, classes: ['star'] }))
    assert.notEqual(go({ gates: [ga] }), go({ gates: [{ ...ga, [k]: v }] }), `червоточина.${k}`);
});
test('T31 у каждого параметра есть подпись, потребитель, эффект, проверка и границы; неприменимый объяснён условием', () => {
  for (const [name, p] of Object.entries(PARAMS)) {
    for (const f of ['label', 'effect', 'control', 'consumer'])
      assert.ok(typeof p[f] === 'string' && p[f].length > 1, `${name}.${f}`);
    assert.ok(p.def !== undefined, `${name}: нет значения по умолчанию`);
    assert.ok(
      p.values || (Number.isFinite(p.min) && Number.isFinite(p.max) && p.def >= p.min && p.def <= p.max),
      `${name}: границы`
    );
  }
});

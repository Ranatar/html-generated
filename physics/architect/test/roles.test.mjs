// Роли, проекции и след вмешательства (§11.1, 10.1, 11.4; T32).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { leftOf, quote } from '../src/roles/roles.js';
import { fit, holdout, misfit, explain } from '../src/roles/study.js';
import { readFile, worldFile } from '../src/io/files.js';
import { genesisConfig, pairConfig } from '../src/scenarios/catalog.js';

let n = 0;
const cmd = (w, kind, payload, tick = w.tick) => apply(w, [{ id: 'c' + ++n, tick, seq: n, kind, payload }]);
const god = (more = {}) => createWorld({ ...pairConfig(), role: 'demiurge', ...more }).world;

test('§11.1 цены демиурга: импульс 1 за начатую единицу, тело 2+⌈m⌉, закон 5; отказ ничего не списывает', () => {
  let w = god({ budget: 20 });
  const spend = (k, p, cost) => {
    const q = quote(w, { kind: k, payload: p }),
      r = cmd(w, k, p),
      was = leftOf(w);
    assert.deepEqual(r.diagnostics, []);
    assert.equal(q.cost, cost);
    assert.equal(was - leftOf(r.world), cost);
    assert.equal(r.events[0].facts.cost, cost);
    w = r.world;
  };
  spend('body.impulse', { id: 'b0001', j: [0.3, 0, 0] }, 1);
  spend('body.impulse', { id: 'b0001', j: [0, 1, 0] }, 1);
  spend('body.impulse', { id: 'b0001', j: [0, 1.01, 0] }, 2);
  spend('body.add', { m: 0.5, x: [9, 0, 0] }, 3);
  spend('body.add', { m: 2, x: [-9, 0, 0] }, 4);
  spend('zone.add', { x: [0, 0, 0], r: 1, drag: 0.1 }, 5);
  assert.equal(leftOf(w), 4);
  const r = cmd(w, 'zone.add', { x: [0, 0, 0], r: 1, drag: 0.1 });
  assert.equal(r.diagnostics[0].code, 'role.budget');
  assert.equal(r.world, w);
  const two = cmd(w, 'batch', {
    commands: [
      { kind: 'body.impulse', payload: { id: 'b0001', j: [3, 0, 0] } },
      { kind: 'body.impulse', payload: { id: 'b0001', j: [2, 0, 0] } },
    ],
  });
  assert.equal(two.diagnostics[0].code, 'role.budget');
  assert.equal(leftOf(two.world), 4);
  for (const [k, p] of [
    ['body.edit', { id: 'b0001', set: { m: 5 } }],
    ['param.set', { name: 'G', value: 2 }],
    ['body.remove', { id: 'b0001' }],
    ['gate.add', {}],
  ])
    assert.equal(cmd(w, k, p).diagnostics[0].code, 'command.role');
});
test('T32 отложенная команда и команда в область тоже платят', () => {
  const w = god({ budget: 1 }),
    a = cmd(w, 'body.impulse', { id: 'b0001', j: [1, 0, 0] }, 5).world,
    b = cmd(a, 'body.impulse', { id: 'b0001', j: [0, 1, 0] }, 6).world,
    r = run(b, 10);
  assert.equal(leftOf(r.world), 0);
  assert.equal(r.events.filter(e => e.kind === 'body.pushed').length, 1);
  assert.equal(r.diagnostics[0].code, 'role.budget');
  const c = createWorld({
      profile: 'cosmic.v1',
      seed: 'd',
      role: 'demiurge',
      cosmos: { domains: [{ name: 'A', config: pairConfig() }] },
    }).world,
    law = { domain: 'd1', command: { kind: 'param.set', payload: { name: 'G', value: 1.1 } } };
  const one = cmd(c, 'domain.command', law);
  assert.equal(leftOf(one.world), 5);
  const two = cmd(one.world, 'domain.command', {
    ...law,
    command: { ...law.command, payload: { name: 'G', value: 1.2 } },
  });
  assert.equal(leftOf(two.world), 0);
  assert.equal(cmd(two.world, 'domain.command', law).diagnostics[0].code, 'role.budget');
  assert.equal(cmd(c, 'param.set', { name: 'hubble', value: 1 }).diagnostics[0].code, 'command.role');
  const all = {
    domain: 'd1',
    command: {
      kind: 'batch',
      payload: { commands: [1.1, 1.2, 1.3].map(value => ({ kind: 'param.set', payload: { name: 'G', value } })) },
    },
  };
  assert.equal(cmd(c, 'domain.command', all).diagnostics[0].code, 'role.budget');
});
test('роли: архитектор после старта, неизвестная роль, файл с перерасходом', () => {
  const a = createWorld({ ...pairConfig(), role: 'architect' }).world;
  assert.deepEqual(cmd(a, 'param.set', { name: 'G', value: 2 }).diagnostics, []);
  assert.equal(cmd(run(a, 1).world, 'param.set', { name: 'G', value: 2 }).diagnostics[0].code, 'command.role');
  assert.equal(createWorld({ ...pairConfig(), role: 'бог' }).diagnostics[0].code, 'config.role');
  const w = god(),
    bad = { ...w, party: { ...w.party, spent: 99 } };
  assert.ok(readFile(JSON.stringify(worldFile(bad))).diagnostics.length);
  assert.deepEqual(readFile(JSON.stringify(worldFile(w))).diagnostics, []);
});
const hidden = () =>
  createWorld({
    profile: 'orbital.dimensionless.v1',
    seed: 'study-1',
    role: 'researcher',
    bodies: [
      { kind: 'star', name: 'Светило', m: 1, r: 0.03, x: [-0.3, 0, 0], v: [0, -0.1, 0] },
      { kind: 'body', name: 'Тайна', m: 0.3, r: 0.02, x: [2.7, 0, 0], v: [0, 0.55, 0] },
    ],
    study: { hidden: ['b0002'], noise: 0.005, probes: 4, span: 3 },
  });
test('исследователь: верная модель проходит отложенный опыт, неверная — нет; после проверки мир раскрыт', () => {
  const c = hidden();
  assert.deepEqual(c.diagnostics, []);
  let w = c.world;
  for (const q of [
    { x: [1, 0, 0], v: [0, 1, 0] },
    { x: [0, -1.5, 0], v: [0.8, 0, 0] },
    { x: [-1.6, 0, 0], v: [0, -0.8, 0] },
  ])
    w = cmd(w, 'study.probe', q).world;
  assert.equal(w.study.launched.length, 3);
  w = run(w, 720).world;
  assert.ok(w.study.log.length > 200);
  assert.ok(!w.study.log.some(r => r.body === 'b0002'));
  const truth = {
      bodies: [
        { m: 1, x: [-0.3, 0, 0], v: [0, -0.1, 0] },
        { m: 0.3, x: [2.7, 0, 0], v: [0, 0.55, 0] },
      ],
    },
    plain = { bodies: [truth.bodies[0]] };
  assert.ok(
    explain(w.study, truth).every(q => q.per < 1.6),
    JSON.stringify(explain(w.study, truth))
  );
  assert.ok(explain(w.study, plain).some(q => q.per > 5));
  const good = cmd(cmd(w, 'study.model', { model: truth }).world, 'study.test', {}),
    no = cmd(cmd(w, 'study.model', { model: plain }).world, 'study.test', {});
  assert.equal(
    good.world.study.tests[0].right,
    true,
    String(good.world.study.tests[0].chi2 / good.world.study.tests[0].n)
  );
  assert.equal(good.world.party.disclosed, true);
  assert.equal(no.world.study.tests[0].right, false);
  assert.ok(!no.world.party.disclosed);
  const near = fit(w.study, {
    bodies: [
      { m: 1.1, x: [-0.25, 0, 0], v: [0, -0.08, 0] },
      { m: 0.2, x: [2.5, 0.2, 0], v: [0.05, 0.5, 0] },
    ],
  });
  assert.ok(Math.abs(near.bodies[1].m - 0.3) < 0.08, JSON.stringify(near));
  assert.ok(holdout(w, 0).x.every(Number.isFinite) && misfit);
  assert.deepEqual(readFile(JSON.stringify(worldFile(good.world))).diagnostics, []);
  assert.equal(cmd(w, 'body.edit', { id: 'b0001', set: { m: 2 } }).diagnostics[0].code, 'command.role');
});
test('местный закон: энергия и импульс во внешнем счёте', () => {
  const w = createWorld({
    ...genesisConfig(),
    params: {},
    bodies: [{ m: 1, r: 0, x: [0, 0, 0], v: [1, 0, 0] }],
    structures: { zones: [{ x: [0, 0, 0], r: 0.5, drag: 1, push: [0, 0.5, 0], until: 0.25 }] },
  });
  assert.deepEqual(w.diagnostics, []);
  const r = run(w.world, 240).world,
    e = r.ledger.external,
    b = r.entities[0];
  assert.ok(Math.abs(0.5 * (b.v[0] ** 2 + b.v[1] ** 2) - 0.5 - e.energy) < 1e-12);
  assert.ok(Math.abs(b.v[0] - Math.exp(-0.25)) < 1e-9);
  assert.ok(Math.abs(e.momentum[1] - b.v[1]) < 1e-12);
});

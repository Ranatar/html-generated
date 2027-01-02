// Червоточины и струны (§6.3, 13.2; D17).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash, quantities } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run, step } from '../src/core/step.js';
import { drift } from '../src/history/recorder.js';
import { readFile, worldFile } from '../src/io/files.js';
import { norm } from '../src/core/vec.js';

const P = 'orbital.dimensionless.v1';
const shot = (gate = {}, params = {}, body = {}) =>
  createWorld({
    profile: P,
    seed: 'g',
    params: { G: 0, ...params },
    bodies: [{ name: 'Камень', m: 1, r: 0.01, x: [-1, 0.05, 0], v: [500, 0, 0], ...body }],
    structures: {
      gates: [
        {
          a: { x: [0, 0, 0], n: [-1, 0, 0], r: 0.2 },
          b: { x: [100, 0, 0], n: [0, 1, 0], r: 0.2 },
          delay: 0.1,
          ...gate,
        },
      ],
    },
  });
const cmd = (w, kind, payload, n = 1) => apply(w, [{ id: 'c' + n, tick: w.tick, seq: n, kind, payload }]);
const mass = w => quantities(w).mass;

test('§13.2 быстрый груз не проскакивает портал и выходит с повёрнутой скоростью', () => {
  const w = shot().world,
    r = step(w);
  assert.equal(r.events[0].kind, 'gate.entered');
  assert.equal(r.world.entities.length, 0);
  assert.equal(r.world.structures.transit.length, 1);
  assert.equal(mass(r.world), 1);
  const q = run(r.world, 60, x => x.events.some(e => e.kind === 'gate.left'));
  const b = q.world.entities[0];
  assert.equal(b.id, 'b0001');
  assert.ok(Math.abs(b.v[1] - 500) < 1e-9 && Math.abs(norm(b.v) - 500) < 1e-9);
  assert.ok(b.x[1] > 0 && Math.abs(b.x[0] - 100) < 0.2);
  assert.equal(mass(q.world), 1);
  assert.ok(Math.abs(q.world.tick / 240 - 0.1) < 0.02);
});
test('сохранить в пути: файл читается, и продолжение то же', () => {
  const a = step(shot().world).world,
    r = readFile(JSON.stringify(worldFile(a)));
  assert.deepEqual(r.diagnostics, []);
  assert.equal(physicalHash(run(a, 50).world), physicalHash(run(r.world, 50).world));
});
for (const [loss, kind, there, here] of [
  ['return', 'gate.returned', 1, 1],
  ['lose', 'gate.lost', 0, 0],
  ['hold', 'gate.held', 0, 1],
])
  test(`удалить выход: политика ${loss}`, () => {
    const a = step(shot({ loss }).world).world,
      r = cmd(a, 'gate.cut', { id: 'h001', end: 'b' });
    assert.deepEqual(r.diagnostics, []);
    assert.ok(r.events.some(e => e.kind === kind));
    assert.equal(r.world.entities.length, there);
    assert.equal(mass(r.world), here);
    assert.ok(Math.abs(mass(r.world) - r.world.ledger.external.mass - 1) < 1e-12);
    const end = run(r.world, 100).world;
    assert.equal(mass(end), here);
    if (loss === 'hold') {
      assert.equal(end.entities.length, 0);
      const back = run(cmd(end, 'gate.restore', { id: 'h001', end: 'b' }, 2).world, 3).world;
      assert.equal(back.entities.length, 1);
    }
  });
test('пропускная способность, вид груза и запрет повторного входа', () => {
  assert.equal(step(shot({ capacity: 0.5 }).world).events[0].facts.why, 'capacity');
  assert.equal(step(shot({ classes: ['star'] }).world).events[0].facts.why, 'class');
  // выход смотрит прямо на вход: груз сразу возвращается к нему
  const w = shot({ b: { x: [-3, 0, 0], n: [1, 0, 0], r: 0.2 }, delay: 0, cooldown: 1 }).world,
    seen = [];
  run(w, 20, r => {
    seen.push(...r.events);
    return false;
  });
  assert.equal(seen.filter(e => e.kind === 'gate.entered').length, 1);
  assert.ok(seen.some(e => e.kind === 'gate.refused' && e.facts.why === 'cooldown'));
});
test('захват и столкновение раньше портала', () => {
  const w = createWorld({
      profile: P,
      seed: 'g',
      params: { G: 0 },
      bodies: [
        { m: 1, r: 0.05, x: [-0.5, 0, 0], v: [240, 0, 0] },
        { m: 1, r: 0.05, x: [0.1, 0, 0] },
      ],
      structures: { gates: [{ a: { x: [0, 0, 0], n: [-1, 0, 0], r: 1 }, b: { x: [9, 0, 0], r: 1 } }] },
    }).world,
    r = step(w);
  assert.ok(r.events.some(e => e.kind === 'body.merged'));
  assert.ok(!r.events.some(e => e.kind === 'gate.entered'));
});
test('вход с оборотной стороны не работает; совпадающие входы запрещены', () => {
  assert.equal(run(shot({}, {}, { x: [1, 0, 0], v: [-500, 0, 0] }).world, 2).events.length, 0);
  assert.equal(shot({ b: { x: [0.1, 0, 0], r: 0.2 } }).diagnostics[0].code, 'gate.same');
});
test('обитаемая планета проходит портал вместе с жителями', () => {
  const w = createWorld({
    profile: P,
    seed: 'g',
    params: { G: 0, climate: 'on', life: 'on', society: 'on', lambda0: 0 },
    bodies: [{ kind: 'planet', m: 1e-5, r: 0.005, x: [-0.1, 0, 0], v: [5, 0, 0], climate: { north: 288, south: 288 } }],
    life: [{ body: 'b0001', lines: [{ n: 40, traits: {} }] }],
    society: { groups: [{ body: 'b0001', people: 50, energy: 50 }] },
    minds: { carriers: [{ body: 'b0001' }] },
    structures: { gates: [{ a: { x: [0, 0, 0], n: [-1, 0, 0], r: 0.2 }, b: { x: [20, 0, 0], r: 0.2 }, delay: 0.3 }] },
  }).world;
  const mid = run(w, 30).world;
  assert.equal(mid.entities.length, 0);
  assert.equal(mid.society.groups.length, 1);
  assert.equal(mid.minds.carriers.length, 1);
  assert.deepEqual(readFile(JSON.stringify(worldFile(mid))).diagnostics, []);
  const end = run(mid, 100);
  assert.ok(end.ok);
  assert.equal(end.world.entities.length, 1);
  assert.equal(end.world.society.groups[0].body, 'b0001');
});
test('§6.3 струна: энергия с её полем сохраняется, импульс уходит во внешний счёт; украшение не действует', () => {
  const make = mode =>
    createWorld({
      profile: P,
      seed: 's',
      bodies: [
        { m: 1, r: 0.01, x: [0, 0, 0], v: [0, 0, 0] },
        { m: 0.1, r: 0.01, x: [1, 0, 0], v: [0, 1, 0] },
        { tracer: true, m: 0, x: [0, 2, 0], v: [0.5, 0, 0] },
      ],
      structures: { strings: [{ a: [2, -3, 0], b: [2, 3, 0.5], tension: 0.1, mode }] },
    }).world;
  const end = run(make('active'), 1200),
    d = drift(end.world);
  assert.ok(end.ok);
  assert.ok(Math.abs(d.energyError) < 1e-4, String(d.energyError));
  assert.ok(d.momentumError < 1e-9, String(d.momentumError));
  assert.ok(d.angularError < 1e-9, String(d.angularError));
  const plain = createWorld({
    profile: P,
    seed: 's',
    bodies: [
      { m: 1, r: 0.01, x: [0, 0, 0], v: [0, 0, 0] },
      { m: 0.1, r: 0.01, x: [1, 0, 0], v: [0, 1, 0] },
      { tracer: true, m: 0, x: [0, 2, 0], v: [0.5, 0, 0] },
    ],
  }).world;
  const x = w => run(w, 300).world.entities.map(b => b.x);
  assert.deepEqual(x(make('decor')), x(plain));
  assert.notDeepEqual(x(make('active')), x(plain));
});

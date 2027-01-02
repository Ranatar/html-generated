// Браны, квантовая космология, флуктуации и файлы 0.4 (§7.2, 6.3, 14.3).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { readFile, worldFile } from '../src/io/files.js';
import { makeGrid, spectrum } from '../src/systems/structure.js';
import { shareOf } from '../src/systems/geometry.js';

const cosmic = (params, cosmos) => createWorld({ profile: 'cosmic.v1', seed: 'c5', params, cosmos });
const cmd = (w, kind, payload, n = 1) => apply(w, [{ id: 'c' + n, tick: w.tick, seq: n, kind, payload }]);

test('T28 браны: без касания обмена нет, при касании сумма запасов прежняя', () => {
  const w = cosmic(
    { branes: 'on', braneSpeed: 0.5, braneTouch: 0.1 },
    {
      branes: {
        gap: 1,
        layers: [
          { name: 'A', stock: 10 },
          { name: 'B', stock: 2 },
        ],
      },
    }
  ).world;
  const before = run(w, 100),
    b0 = before.world.cosmos.branes;
  assert.deepEqual(
    b0.layers.map(x => x.stock),
    [10, 2]
  );
  assert.equal(b0.touches, 0);
  assert.ok(Math.abs(b0.gap - (1 - (0.5 * 100) / 60)) < 1e-12);
  const at = run(before.world, 200),
    e = at.events.find(x => x.kind === 'brane.touched'),
    b = at.world.cosmos.branes;
  assert.ok(Math.abs(e.time - 1.8) < 1e-9, String(e.time));
  assert.deepEqual(
    b.layers.map(x => x.stock),
    [8, 4]
  );
  assert.equal(b.touches, 1);
  assert.ok(b.speed < 0);
});
test('браны: притяжение возвращает слои, отскок 0 оставляет их вместе', () => {
  const go = p => run(cosmic({ branes: 'on', braneSpeed: 0, ...p }).world, 60 * 40).world.cosmos.branes;
  const many = go({ branePull: 1 });
  assert.ok(many.touches >= 10);
  assert.ok(Math.abs(many.layers[0].stock + many.layers[1].stock - 1) < 1e-12);
  assert.ok(many.gap >= 0.05 - 1e-9 && many.gap <= 1 + 1e-6);
  const one = go({ branePull: 1, braneBounce: 0 });
  assert.equal(one.touches, 1);
  assert.equal(one.gap, 0.05);
  assert.equal(go({ braneSpeed: -1 }).touches, 0);
});
test('T28 квантовая космология: ансамбль следует матрице, запрещённых переходов нет', () => {
  const w = cosmic({ quantum: 'on', quantumTime: 1, quantumCopies: 2000 }).world,
    r = run(w, 60 * 3),
    g = r.world.cosmos.quantum;
  assert.equal(g.steps, 3);
  const M = g.matrix;
  let p = [0, 1, 0];
  for (let i = 0; i < 3; i++) p = p.map((_, j) => p.reduce((s, x, k) => s + x * M[k][j], 0));
  p.forEach((x, i) => {
    assert.ok(Math.abs(x - g.expect[i]) < 1e-12);
    assert.ok(Math.abs(shareOf(g)[i] - x) < 4 * Math.sqrt((x * (1 - x)) / 2000) + 1e-9);
  });
  for (const e of run(w, 60 * 60).events)
    assert.ok(
      !(e.facts.from === 'замкнутая' && e.facts.to === 'открытая') &&
        !(e.facts.from === 'открытая' && e.facts.to === 'замкнутая')
    );
  assert.equal(
    cosmic(
      { quantum: 'on' },
      {
        quantum: {
          states: ['а', 'б'],
          matrix: [[0.5, 0.4], [0, 1]],
        },
      }
    ).diagnostics[0].code,
    'quantum.norm'
  );
  assert.equal(
    cmd(w, 'quantum.edit', {
      matrix: [[1, 0, 0], [0, 1, 0], [0.5, 0.6, 0]],
    }).diagnostics[0].code,
    'quantum.norm'
  );
  const frozen = cmd(w, 'quantum.edit', {
    matrix: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  }).world;
  assert.equal(run(frozen, 600).world.cosmos.quantum.jumps, 0);
});
test('§6.3 флуктуация: корреляционная длина гасит мелкие волны, масса прежняя', () => {
  const small = g => {
    const s = spectrum(g),
      all = s.reduce((a, x) => a + x.power * x.k, 0);
    return s.filter(x => x.k >= 5).reduce((a, x) => a + x.power * x.k, 0) / all;
  };
  assert.ok(
    small(makeGrid({ n: 24, amplitude: 0.1, slope: 0, length: 0 }, 's')) >
      10 * small(makeGrid({ n: 24, amplitude: 0.1, slope: 0, length: 1.5 }, 's'))
  );
  const w = cosmic({ structure: 'on' }, { grid: { n: 16 } }).world,
    r = cmd(w, 'grid.disturb', { amplitude: 0.5, length: 1 }),
    sum = x => x.cosmos.grid.gas.reduce((a, v) => a + v, 0);
  assert.ok(Math.abs(sum(r.world) - sum(w)) < 1e-9 * sum(w));
  assert.notDeepEqual(r.world.cosmos.grid.gas, w.cosmos.grid.gas);
  const flat = cmd(r.world, 'grid.disturb', { amplitude: 0 }, 2).world.cosmos.grid.gas;
  assert.ok(flat.every(x => x === flat[0]));
});
test('браны и геометрия переживают файл; повреждение отвергается', () => {
  const w = run(cosmic({ branes: 'on', quantum: 'on' }).world, 90).world,
    r = readFile(JSON.stringify(worldFile(w)));
  assert.deepEqual(r.diagnostics, []);
  assert.equal(physicalHash(run(r.world, 90).world), physicalHash(run(w, 90).world));
  const bad = structuredClone(w);
  bad.cosmos.quantum.now = 7;
  assert.ok(readFile(JSON.stringify(worldFile(bad))).diagnostics.length);
});
for (const f of readdirSync(new URL('fixtures/', import.meta.url)).filter(x => /^r[45]-/.test(x)))
  test(`§14.3 файл 0.${f[1]} открывается: ${f}`, () => {
    const r = readFile(readFileSync(new URL('fixtures/' + f, import.meta.url), 'utf8'));
    assert.deepEqual(r.diagnostics, []);
    assert.ok(r.kind);
  });

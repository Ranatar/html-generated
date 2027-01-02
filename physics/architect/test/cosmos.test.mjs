// Внутренние проверки R3: масштаб, вещество, сетка, области и каналы.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash } from '../src/core/world.js';
import { run, step } from '../src/core/step.js';
import { apply } from '../src/core/commands.js';
import { measures } from '../src/core/cosmos.js';
import { gridMass } from '../src/systems/structure.js';
import { worldFile, readFile, experimentFile, restoreExperiment } from '../src/io/files.js';
import { createTimeline, advance, issue } from '../src/history/timeline.js';
import { pairConfig } from '../src/scenarios/catalog.js';

const make = (params = {}, cosmos = {}) => {
  const r = createWorld({ profile: 'cosmic.v1', seed: 'cosmos-test', params, cosmos });
  assert.ok(r.world, JSON.stringify(r.diagnostics));
  return r.world;
};
const near = (a, b, eps, m) =>
  assert.ok(Math.abs(a - b) <= eps * Math.max(1e-300, Math.abs(b)), `${m ?? ''} ${a} ≠ ${b}`);
const go = (w, n) => {
  const r = run(w, n);
  assert.ok(r.ok, r.diagnostics[0]?.message);
  return r;
};

test('T20 цикл: расстояния меток растут и убывают, через период возвращаются', () => {
  const w = make(
    { expansion: 'cyclic', cycB: 0.5, cycP: 10, G: 0 },
    {
      markers: [[0, 0, 0], [3, 4, 0]],
    }
  );
  const d = [measures(w).separation];
  let x = w;
  const kinds = [];
  for (let i = 0; i < 600; i++) {
    const r = step(x);
    x = r.world;
    d.push(measures(x).separation);
    kinds.push(...r.events.map(e => [e.facts.after, e.time]));
  }
  near(d[600], d[0], 1e-9);
  near(Math.max(...d), 7.5, 1e-3);
  near(Math.min(...d), 2.5, 1e-3);
  assert.deepEqual(
    kinds.map(k => k[0]),
    ['contraction', 'expansion']
  );
  near(kinds[0][1], 2.5, 1e-6);
  near(kinds[1][1], 7.5, 1e-6);
  assert.deepEqual(x.cosmos.markers, w.cosmos.markers);
});
test('законы масштаба: горячее начало ρ ~ a⁻³ и T ~ a⁻¹, вещество сохраняется', () => {
  const w = make({ expansion: 'power', expP: 0.5, t0: 1, temp0: 3000 }),
    q = measures(go(w, 180).world);
  near(q.scale, 2, 1e-12);
  near(q.density, 1 / 8, 1e-12);
  near(q.background, 1500, 1e-12);
  near(q.comoving, 1, 1e-12);
});
test('стационарный мир: плотность и источник', () => {
  const on = go(make({ expansion: 'exponential', hubble: 0.2, source: 'on' }), 600).world,
    off = go(make({ expansion: 'exponential', hubble: 0.2 }), 600).world;
  near(measures(on).density, 1, 1e-9);
  near(on.ledger.external.mass, Math.exp(6) - 1, 1e-9);
  near(measures(off).density, Math.exp(-6), 1e-9);
  assert.equal(off.ledger.external.mass, 0);
});
test('инфляция: отношение exp(N), один выход', () => {
  const r = go(make({ expansion: 'inflation', inflH: 5, inflN: 12 }), 600),
    exits = r.events.filter(e => e.kind === 'space.exit');
  assert.equal(exits.length, 1);
  near(exits[0].time, 2.4, 1e-9);
  near(r.world.cosmos.s, 12 + 0.5 * Math.log(1 + 10 * 7.6), 1e-12);
  const e = go(make({ expansion: 'inflation', inflH: 5, inflN: 12 }), 144).world;
  near(e.cosmos.s, 12, 1e-12);
  const before = go(make({ expansion: 'inflation', inflN: 200, inflH: 50 }), 240).world;
  assert.ok(Number.isFinite(measures(before).scale));
});
test('Λ и вещество: экспонента и степень', () => {
  const lam = go(make({ expansion: 'lcdm', hubble: 0.3, omegaM: 0 }), 300).world;
  near(lam.cosmos.s, 1.5, 1e-9);
  const mat = go(make({ expansion: 'lcdm', hubble: 0.3, omegaM: 1 }), 300).world;
  near(Math.exp(mat.cosmos.s), (1 + 1.5 * 0.3 * 5) ** (2 / 3), 1e-7);
  const rad = go(make({ expansion: 'lcdm', hubble: 0.3, omegaM: 0, omegaR: 1 }), 300).world;
  near(Math.exp(rad.cosmos.s), (1 + 2 * 0.3 * 5) ** 0.5, 1e-7);
  assert.match(
    createWorld({ profile: 'cosmic.v1', seed: 'a', params: { expansion: 'lcdm', omegaM: 0.7, omegaR: 0.6 } })
      .diagnostics[0].code,
    /shares/
  );
});
test('смена закона посреди истории не рвёт масштаб', () => {
  const w = go(make({ expansion: 'exponential', hubble: 0.3 }), 300).world,
    r = apply(w, [{ id: 'c1', tick: 300, seq: 1, kind: 'param.set', payload: { name: 'expansion', value: 'cyclic' } }]);
  assert.ok(r.accepted.length);
  assert.equal(r.world.cosmos.s, w.cosmos.s);
  assert.ok(Math.abs(step(r.world).world.cosmos.s - w.cosmos.s) < 0.01);
});
const grid = (g, p = {}, n = 300) => go(make({ structure: 'on', ...p }, { grid: g }), n);
test('однородное поле сохраняет симметрию точно', () => {
  const g = grid({}).world.cosmos.grid;
  assert.ok(g.gas.every(x => x === g.gas[0]));
  assert.equal(g.halos.length, 0);
});
test('одно сгущение порождает гало; вещество и тяжёлые элементы учтены', () => {
  const r = grid({ lump: 3 }),
    g = r.world.cosmos.grid,
    first = r.events.find(e => e.kind === 'structure.halo');
  assert.ok(first && first.facts.cells.length === 5);
  near(gridMass(g), 100, 1e-12);
  assert.ok(g.gas.every(x => x >= 0));
  assert.equal(physicalHash(grid({ lump: 3 }).world), physicalHash(r.world));
});
test('без охлаждения звёзд нет', () =>
  assert.equal(grid({ lump: 3 }, { coolRate: 0 }, 700).world.cosmos.grid.halos.length, 0));
test('планеты требуют тяжёлых элементов; выброс обогащает газ', () => {
  const r = grid({ lump: 3 }, {}, 600),
    first = k => r.events.find(e => e.kind === k);
  assert.ok(first('structure.barren').time < first('structure.died').time + 1);
  assert.ok(first('structure.planets').time > first('structure.died').time);
  assert.equal(first('structure.star').facts.metal, 0);
  assert.equal(r.events.filter(e => e.kind === 'structure.planets' && !(e.facts.metal > 0)).length, 0);
  near(gridMass(r.world.cosmos.grid), 100, 1e-12);
});
test('расширение мешает сгущению', () => {
  const when = p => grid({ amplitude: 0.5 }, p, 600).events.find(e => e.kind === 'structure.halo')?.time ?? Infinity;
  assert.ok(when({}) < when({ expansion: 'power', expP: 0.5, t0: 2 }));
  assert.equal(when({ expansion: 'exponential', hubble: 1 }), Infinity);
});

const two = (channels = [], more = {}) =>
  make(
    { c: 5 },
    {
      domains: [
        { name: 'A', x: [0, 0, 0], config: pairConfig() },
        { name: 'B', x: [10, 0, 0], config: pairConfig({ seed: 'b' }), ...more },
      ],
      channels,
    }
  );
const say = (w, kind, payload, n = 1) => {
  const r = apply(w, [{ id: 'c' + kind + n, tick: w.tick, seq: n, kind, payload }]);
  assert.ok(r.accepted.length, JSON.stringify(r.diagnostics));
  return r.world;
};
const B = w => physicalHash(w.cosmos.domains[1].world);
test('T21 импульс в первой области не виден во второй; посылка списывается один раз и приходит с задержкой', () => {
  const calm = two([{ from: 'd1', to: 'd2', kind: 'mass' }]);
  const hit = say(calm, 'domain.command', {
    domain: 'd1',
    command: { kind: 'body.edit', payload: { id: 'b0002', set: { v: [0, 2, 0] } } },
  });
  let a = calm,
    b = say(hit, 'channel.send', { channel: 'k1', amount: 0.1 }, 2);
  const m1 = b.cosmos.domains[0].world.entities[0].m;
  near(m1, 0.9, 1e-12);
  const got = [];
  for (let i = 0; i < 180; i++) {
    if (i < 119) assert.equal(B(a), B(b), 'такт ' + i);
    const r = step(b);
    b = r.world;
    a = step(a).world;
    got.push(...r.events.filter(e => e.kind.startsWith('channel.')));
  }
  assert.equal(got.length, 1);
  near(got[0].time, 2, 1e-9);
  near(got[0].facts.delay, 2, 1e-9);
  assert.notEqual(B(a), B(b));
  near(b.cosmos.domains[1].world.entities[0].m, 1.1, 1e-12);
  near(b.cosmos.domains[0].world.entities[0].m, 0.9, 1e-12);
  near(b.cosmos.domains[1].world.ledger.external.mass, 0.1, 1e-12);
  assert.equal(b.cosmos.parcels.length, 0);
});
test('расширение удлиняет путь света; часы области идут своим ходом', () => {
  const w = make(
    { c: 5, expansion: 'exponential', hubble: 0.2 },
    {
      domains: [
        { x: [0, 0, 0], config: pairConfig() },
        { x: [10, 0, 0], config: pairConfig(), per: { num: 4, den: 1 } },
      ],
      channels: [{ from: 'd1', to: 'd2', kind: 'signal' }],
    }
  );
  const r = go(say(w, 'channel.send', { channel: 'k1' }), 400),
    e = r.events.find(x => x.kind === 'channel.delivered');
  near(e.time, -Math.log(1 - (10 * 0.2) / 5) / 0.2, 1e-6);
  assert.deepEqual(
    r.world.cosmos.domains.map(d => d.world.tick),
    [400, 1600]
  );
});
test('каналы: разные единицы без перевода, нехватка вещества, погибший получатель', () => {
  const r = createWorld({
    profile: 'cosmic.v1',
    seed: 'a',
    cosmos: {
      domains: [{ config: pairConfig() }, { config: { ...pairConfig(), profile: 'planetary.v1', params: {} } }],
      channels: [{ from: 'd1', to: 'd2', kind: 'mass' }],
    },
  });
  assert.equal(r.world, null);
  assert.equal(r.diagnostics[0].code, 'channel.units');
  const w = two([{ from: 'd1', to: 'd2', kind: 'mass' }]),
    no = apply(w, [{ id: 'x', tick: 0, seq: 1, kind: 'channel.send', payload: { channel: 'k1', amount: 5 } }]);
  assert.equal(no.world, w);
  assert.equal(no.diagnostics[0].code, 'channel.stock');
  let q = say(w, 'channel.send', { channel: 'k1', amount: 0.1 });
  q = say(q, 'domain.remove', { id: 'd2' }, 2);
  const lost = go(q, 200);
  assert.ok(lost.events.some(e => e.kind === 'channel.lost'));
  near(lost.world.cosmos.lost, 0.1, 1e-12);
});
test('файл и опыт с областями: чтение, продолжение, повтор', () => {
  let w = say(two([{ from: 'd1', to: 'd2', kind: 'mass' }]), 'channel.send', { channel: 'k1', amount: 0.1 });
  w = go(w, 60).world;
  const r = readFile(JSON.stringify(worldFile(w)));
  assert.equal(r.kind, 'universe', JSON.stringify(r.diagnostics));
  assert.equal(physicalHash(go(r.world, 100).world), physicalHash(go(w, 100).world));
  const tl = createTimeline(
    make({ structure: 'on' }, { grid: { lump: 3, n: 12 }, domains: [{ config: pairConfig() }] })
  );
  advance(tl, 100);
  issue(tl, { id: 'c1', tick: 100, seq: 1, kind: 'param.set', payload: { name: 'coolRate', value: 3 } });
  advance(tl, 100);
  const f = readFile(JSON.stringify(experimentFile(tl)));
  assert.equal(f.kind, 'experiment', JSON.stringify(f.diagnostics));
  assert.deepEqual(
    restoreExperiment(f.data).report.map(x => x.match),
    [true]
  );
});

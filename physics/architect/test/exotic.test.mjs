// §9.4: формы на других носителях — носитель, устойчивость, обмен, копирование, среда, гибель.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { FORMS } from '../src/laws/forms.js';
import { readFile, worldFile } from '../src/io/files.js';
import { carriersConfig } from '../src/scenarios/catalog.js';

const H = 1 / 240,
  star = (more = {}) => ({ kind: 'star', name: 'С', m: 1, r: 0.03, x: [0, 0, 0], v: [0, 0, 0], ...more }),
  rock = (x, y = 0, z = 0) => ({ name: 'к', m: 1e-9, r: 1e-4, x: [x, y, z], v: [0, 0, 0] });
const still = (bodies, forms, params = {}) => {
  const r = createWorld({
    profile: 'orbital.dimensionless.v1',
    seed: 'f',
    params: { G: 0, exotic: 'on', c: 10, ...params },
    bodies,
    exotic: { forms },
  });
  assert.ok(r.world, JSON.stringify(r.diagnostics));
  return r.world;
};
const act = (w, kind, payload) => apply(w, [{ id: 'q' + w.applied.length, tick: w.tick, seq: 1, kind, payload }]),
  form = (w, k = 0) => w.exotic.list[k],
  ids = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => 'b' + String(a + i).padStart(4, '0'));

test('§9.4: формы — у каждой объявлены шесть правил, а без правил форма не считается', () => {
  for (const f of Object.values(FORMS))
    for (const k of ['carrier', 'stability', 'exchange', 'copying', 'environment', 'death'])
      assert.ok(f[k].length > 10);
  const w = still([star()], []),
    r = act(w, 'form.add', { kind: 'ghost', nodes: ['b0001'] });
  assert.equal(r.diagnostics[0].code, 'form.kind');
  assert.match(r.diagnostics[0].message, /нарисовать/);
});
test('§9.4: формы — порядок растёт по закону релаксации, запас — на разность прихода и расхода', () => {
  const w = run(still([star()], [{ kind: 'plasma', nodes: ['b0001'], order: 0.5, charge: 0.2 }]), 240).world,
    f = form(w);
  assert.ok(Math.abs(f.order - (1 - 0.5 * Math.exp(-1))) < 1e-12);
  assert.ok(Math.abs(f.charge - (0.2 + 0.3 - 0.1)) < 1e-9);
});
test('§9.4: плазма — среда от 5000 K: холодное облако губит узел за время упорядочения', () => {
  const cloud = T => ({
      kind: 'cloud',
      name: 'о',
      m: 1,
      r: 0,
      x: [0, 0, 0],
      v: [0, 0, 0],
      cloud: { temperature: T, scale: 5 },
    }),
    p = { gasCooling: 1e12 };
  const hot = run(still([cloud(8000)], [{ kind: 'plasma', nodes: ['b0001'] }], p), 900).world;
  assert.ok(hot.exotic.list.length >= 1);
  const r = run(still([cloud(100)], [{ kind: 'plasma', nodes: ['b0001'], order: 1 }], p), 900),
    dead = r.events.find(e => e.kind === 'form.lost');
  assert.match(dead.facts.why, /остыла/);
  assert.ok(Math.abs(dead.time - Math.log(20)) < 2 * H, 'порядок падает до 5 % за ln 20 времён упорядочения');
});
test('§9.4: плазма — деление делит запас пополам, мест в звезде восемь; остаток звезды не носитель', () => {
  const one = run(still([star()], [{ kind: 'plasma', nodes: ['b0001'], order: 1, charge: 2 }]), 1).world;
  assert.equal(one.exotic.list.length, 2);
  assert.ok(Math.abs(form(one).charge - form(one, 1).charge) < 1e-12);
  assert.ok(form(one).charge + form(one, 1).charge <= 2 + 0.3 * H);
  assert.equal(form(one, 1).parent, 'x0001');
  const many = run(one, 9600).world;
  assert.equal(many.exotic.list.length, 8);
  const gone = run(act(many, 'body.edit', { id: 'b0001', set: { kind: 'whitedwarf' } }).world, 1);
  assert.equal(gone.world.exotic.list.length, 0);
  assert.equal(gone.events.filter(e => e.kind === 'form.lost').length, 8);
});
test('§9.4: сеть — держится на связности: остаётся больший кусок, меньше трёх узлов — гибель; обмен — длина пути на c', () => {
  const line = [star(), ...[1, 2, 3, 4, 5, 6].map(x => rock(x))],
    w = run(still(line, [{ kind: 'network', nodes: ids(2, 7) }], { networkReach: 1.5 }), 1).world;
  assert.ok(Math.abs(form(w).sync - 5 / 10) < 1e-9);
  const cut = run(act(w, 'form.link', { id: 'x0001', a: 'b0003', b: 'b0004', on: false }).world, 1).world;
  assert.deepEqual(form(cut).nodes, ids(4, 7));
  const end = run(act(cut, 'form.link', { id: 'x0001', a: 'b0005', b: 'b0006', on: false }).world, 1);
  assert.equal(end.world.exotic.list.length, 0);
  assert.match(end.events.find(e => e.kind === 'form.lost').facts.why, /мало/);
});
test('§9.4: сеть — копия занимает только свободные тела в пределах дальности', () => {
  const near = [star(), rock(1), rock(1.2), rock(1.4), rock(1.6), rock(1.8), rock(2)],
    far = [...near.slice(0, 4), rock(50), rock(51), rock(52)],
    go = b =>
      run(still(b, [{ kind: 'network', nodes: ids(2, 4), order: 1, charge: 20 }], { networkReach: 0.5 }), 2).world
        .exotic.list;
  const a = go(near);
  assert.equal(a.length, 2);
  assert.deepEqual(a[1].nodes, ids(5, 7));
  assert.equal(go(far).length, 1);
});
test('§9.4: рой един, пока обмен быстрее памяти, и делится поперёк длинной оси', () => {
  const swarm = k => [star(), ...Array.from({ length: 16 }, (_, i) => rock(3 + k * 0.1 * i, 0.01 * (i % 3)))],
    tight = run(
      still(swarm(1), [{ kind: 'swarm', nodes: ids(2, 17), order: 1, charge: 40 }], { swarmMemory: 0.5 }),
      1
    ).world;
  assert.equal(tight.exotic.list.length, 2);
  assert.deepEqual(form(tight).nodes, ids(2, 9));
  assert.deepEqual(form(tight, 1).nodes, ids(10, 17));
  const loose = run(
    still(swarm(4), [{ kind: 'swarm', nodes: ids(2, 17), order: 1, charge: 40 }], { swarmMemory: 0.5 }),
    1200
  );
  assert.ok(loose.events.some(e => e.kind === 'form.strained'));
  assert.equal(loose.world.exotic.list.length, 0);
  assert.match(loose.events.find(e => e.kind === 'form.lost').facts.why, /обменяться/);
});
test('§9.4: без света форма гаснет, а на движение тел формы не влияют', () => {
  const c = carriersConfig(),
    dark = structuredClone(c);
  dark.bodies[0].kind = 'body';
  dark.exotic.forms = dark.exotic.forms.slice(1);
  const r = run(createWorld(dark).world, 3600);
  assert.ok(r.events.some(e => e.kind === 'form.lost' && /запас/.test(e.facts.why)));
  const on = run(createWorld(c).world, 600).world,
    off = run(createWorld({ ...c, exotic: undefined, params: { ...c.params, exotic: 'off' } }).world, 600).world;
  assert.deepEqual(
    on.entities.map(b => [b.x, b.v]),
    off.entities.map(b => [b.x, b.v])
  );
});
test('§9.4: файл с формами продолжает тот же мир; повреждённый отвергается', () => {
  const w = run(createWorld(carriersConfig()).world, 700).world,
    r = readFile(JSON.stringify(worldFile(w)));
  assert.deepEqual(r.diagnostics, []);
  assert.equal(physicalHash(run(r.world, 700).world), physicalHash(run(w, 700).world));
  for (const spoil of [
    x => {
      x.exotic.list[0].kind = 'ghost';
    },
    x => {
      x.exotic.list[0].order = 2;
    },
    x => {
      x.exotic.list[1].links[0] = ['b0002', 'b9999'];
    },
    x => {
      x.exotic.counters.form = 0;
    },
  ]) {
    const c = structuredClone(w);
    spoil(c);
    assert.equal(readFile(JSON.stringify(worldFile(c))).kind, null);
  }
});
test('§9.4: слились две звезды с восемью узлами каждая — переходят узлы только большей, предел на тело не превышен', () => {
  const plasma = (node, n, order) =>
    Array.from({ length: n }, (_, i) => ({ kind: 'plasma', nodes: [node], order: order + i / 100, charge: 0.1 }));
  const w0 = still(
    [star(), star({ x: [0.3, 0, 0], v: [-3, 0, 0] })],
    [...plasma('b0001', 8, 0.5), ...plasma('b0002', 8, 0.7)]
  );
  let w = w0,
    lost = [];
  for (let i = 0; i < 60; i++) {
    const r = run(w, 1);
    w = r.world;
    lost.push(...r.events.filter(e => e.kind === 'form.lost'));
  }
  assert.equal(w.entities.length, 1);
  assert.equal(lost.length, 8);
  assert.equal(w.exotic.list.length, 8);
  assert.deepEqual(
    w.exotic.list.map(f => f.id),
    w0.exotic.list.slice(0, 8).map(f => f.id)
  );
  assert.deepEqual(readFile(JSON.stringify(worldFile(w))).diagnostics, []);
});

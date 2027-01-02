// §6.1: перевод профиля — новая конфигурация с таблицей; движение то же в новых единицах.
import test from 'node:test';
import assert from 'node:assert/strict';
import { targetsOf, timePower, translateWorld } from '../src/laws/translate.js';
import { createWorld as raw, physicalHash } from '../src/core/world.js';
import { beginWorld as createWorld, startOf } from '../src/scenarios/begin.js';
import { checkWorld, readFile, worldFile } from '../src/io/files.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { step } from '../src/core/step.js';
import { elements } from '../src/systems/orbit.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';
const make = c => {
  const r = createWorld(c);
  assert.ok(r.world, JSON.stringify(r.diagnostics));
  return r.world;
};
test('§6.1 степень времени читается из записи единицы', () => {
  for (const [u, n] of [
    ['L³/(M·T²)', -2],
    ['1/T', -1],
    ['L/T^(3/2)', -1.5],
    ['T', 1],
    ['L', 0],
    ['L/M', 0],
    ['L³/(M·T)', -1],
    ['сырья на энергию', 0],
  ])
    assert.equal(timePower(u), n, u);
});
test('§6.1 орбита переведена в планетный профиль: размеры те же, период в годах, исходный мир цел', () => {
  const w = make(SCENARIOS.orbit.config()),
    before = physicalHash(w),
    r = translateWorld(w, 'planetary.v1');
  assert.ok(r.config);
  const q = make(r.config);
  assert.equal(physicalHash(w), before);
  const a = elements(...w.entities.slice(0, 2), w.params.G),
    b = elements(...q.entities.slice(0, 2), q.params.G),
    k = r.table.find(x => x.what === 'Время').to;
  assert.ok(Math.abs(k - 1 / (2 * Math.PI)) < 1e-12);
  assert.ok(Math.abs(b.period - a.period * k) < 1e-9);
  assert.ok(Math.abs(b.periapsis - a.periapsis) < 1e-9);
  assert.ok(Math.abs(q.params.c - w.params.c * 2 * Math.PI) < 1e-9);
  let s = q;
  for (let i = 0; i < 50; i++) {
    const z = step(s);
    assert.ok(z.ok);
    s = z.world;
  }
});
test('§6.1 туда и обратно — тот же мир до последних знаков', () => {
  const w = make(SCENARIOS.solar.config()),
    there = make(translateWorld(w, 'orbital.dimensionless.v1').config),
    back = translateWorld(there, 'planetary.v1').config.start;
  back.entities.forEach((b, i) =>
    b.v.forEach((c, j) => assert.ok(Math.abs(c - w.entities[i].v[j]) <= 1e-12 * Math.max(1, Math.abs(c)), `${i}`))
  );
});
const close = (a, b, path = '') => {
  if (typeof a === 'number' && typeof b === 'number') {
    assert.ok(Math.abs(a - b) <= 1e-8 * Math.max(1, Math.abs(a), Math.abs(b)), `${path}: ${a} и ${b}`);
    return;
  }
  if (!a || typeof a !== 'object') {
    assert.equal(b, a, path);
    return;
  }
  assert.deepEqual(Object.keys(b).sort(), Object.keys(a).sort(), path);
  for (const k of Object.keys(a)) close(a[k], b[k], `${path}.${k}`);
};
/** Время нового мира округлено до такта вверх: сдвиг вычитается, чтобы сравнивать сами состояния. */
const ORBITAL = 'orbital.dimensionless.v1',
  PLANETARY = 'planetary.v1';
test('§6.1 переводится всё живое: общества, архивы, приборы, вложенные миры, сооружения — и мир идёт дальше', () => {
  for (const [key, ticks] of [
    ['lastlight', 400],
    ['observatories', 300],
    ['genesis', 900],
    ['splitmind', 120],
    ['nested', 60],
    ['carriers', 60],
    ['wormhole', 200],
    ['string', 60],
    ['question', 300],
    ['theseus', 60],
    ['merger', 700],
    ['waste', 200],
    ['ladder', 200],
  ]) {
    const w = run(make(SCENARIOS[key].config()), ticks).world,
      to = targetsOf(w.profile).find(p => p !== 'galactic.v1'),
      r = translateWorld(w, to);
    assert.ok(r.config, `${key}: ${JSON.stringify(r.ds)}`);
    const q = make(r.config);
    assert.deepEqual(checkWorld(q), [], key);
    assert.deepEqual(
      r.lost.filter(x => /групп|линии|носител|миры|приборы/.test(x)),
      [],
      key
    );
    for (const f of ['life', 'society', 'minds', 'exotic', 'nested', 'structures'])
      assert.equal(!!q[f], !!w[f], `${key}: ${f}`);
    assert.equal(
      q.instruments.reduce((s, i) => s + i.log.length, 0),
      w.instruments.reduce((s, i) => s + i.log.length, 0)
    );
    if (w.society)
      assert.deepEqual(
        q.society.groups.map(g => [g.id, g.people, g.archive.length, g.tech]),
        w.society.groups.map(g => [g.id, g.people, g.archive.length, g.tech]),
        key
      );
    assert.equal(readFile(JSON.stringify(worldFile(q))).kind, 'universe', key);
    const n = run(q, 60);
    assert.ok(n.ok, `${key}: ${n.world.halted?.message}`);
    assert.deepEqual(checkWorld(n.world), [], key);
  }
});
test('§6.1 туда и обратно — те же архивы, приборы и субъекты; моменты сдвинуты на одно число', () => {
  for (const key of ['lastlight', 'splitmind', 'wormhole']) {
    const w = run(make(SCENARIOS[key].config()), 200).world,
      other = w.profile === ORBITAL ? PLANETARY : ORBITAL,
      there = make(translateWorld(w, other).config),
      back = make(translateWorld(there, w.profile).config),
      h = w.step.num / w.step.den,
      shift = (back.tick - w.tick) * h;
    assert.ok(shift >= -1e-9 && shift < 1, `${key}: сдвиг ${shift}`);
    close(
      w.entities.map(({ v, x, m, spin, heat }) => ({ v, x, m, spin, heat })),
      back.entities.map(({ v, x, m, spin, heat }) => ({ v, x, m, spin, heat })),
      key
    );
    close(w.params, back.params, key);
    if (w.minds)
      close(
        w.minds.subjects.map(s => s.memory.map(m => m.t + shift)),
        back.minds.subjects.map(s => s.memory.map(m => m.t)),
        key
      );
    if (w.society)
      close(
        w.society.groups.map(g =>
          g.archive.map(a => [a.value + (a.topic === 'end' ? shift : 0), a.event + shift, a.received + shift])
        ),
        back.society.groups.map(g => g.archive.map(a => [a.value, a.event, a.received])),
        key
      );
  }
});
test('§6.1 сигнал в пути приходит к прибору в тот же момент движения', () => {
  const c = SCENARIOS.merger.config();
  let w = make(c),
    hit = null;
  for (let i = 0; i < 4000 && !w.signals.length; i++) w = step(w).world;
  assert.ok(w.signals.length);
  const q = make(translateWorld(w, 'galactic.v1').config ?? translateWorld(w, PLANETARY).config),
    k = Math.sqrt(w.params.G / q.params.G);
  const wait = a => {
    let n = a;
    const t0 = (a.tick * a.step.num) / a.step.den;
    for (let i = 0; i < 20000; i++) {
      const r = step(n);
      hit = r.events.find(e => e.kind === 'signal.received');
      n = r.world;
      if (hit) return hit.time - t0;
      if (!r.ok) break;
    }
    return null;
  };
  const a = wait(w),
    b = wait(q);
  assert.ok(a !== null && b !== null);
  assert.ok(Math.abs(b - a * k) < 2 * (q.step.num / q.step.den + (k * w.step.num) / w.step.den), `${b} и ${a * k}`);
});
test('§6.1 закон и прибор из файла, задание и роль демиурга переходят вместе с миром', () => {
  const law = {
      format: 'architect.extension',
      schemaVersion: '1.0',
      class: 'law',
      id: 'drag',
      version: 1,
      title: 'Трение',
      params: { k: { value: 0.1, unit: '1/T' } },
      writes: [{ to: 'acceleration', value: ['mul', -1, '$k', 'v'] }],
    },
    c = { ...SCENARIOS.orbit.config(), role: 'demiurge', laws: [law] };
  let w = make(c);
  w = apply(w, [
    {
      id: 'a',
      tick: 0,
      seq: 1,
      kind: 'task.start',
      payload: { kind: 'pair.bound', args: { primary: 'b0001', secondary: 'b0002', deadline: 10 } },
    },
  ]).world;
  w = run(w, 240).world;
  const r = translateWorld(w, PLANETARY),
    q = make(r.config),
    k = r.table.find(x => x.what === 'Время').to;
  assert.equal(q.party.role, 'demiurge');
  assert.ok(Math.abs(q.laws[0].def.params.k.value - 0.1 / k) < 1e-9);
  assert.ok(Math.abs(q.tasks[0].args.deadline - 10 * k) < 1e-9);
  assert.equal(q.tasks[0].status, 'active');
  const a = run(w, 240).world,
    b = run(q, Math.round(k * 2000)).world;
  a.entities[1].x.forEach((x, i) => assert.ok(Math.abs(x - b.entities[1].x[i]) < 3e-3, `${x} и ${b.entities[1].x[i]}`));
});
test('§11.4 сценарий из готового состояния: мир не с нулевого такта играется и проверяется', () => {
  const w = run(make(SCENARIOS.solar.config()), 50).world,
    s = startOf(w),
    q = make(s);
  assert.equal(q.party.start, 50);
  assert.equal(physicalHash({ ...q }), physicalHash(w));
  assert.equal(createWorld({ ...s, seed: 'x' }).world, null);
  assert.equal(createWorld({ start: { ...w, tick: -1 } }).world, null);
  assert.ok(raw(SCENARIOS.solar.config()).world);
});
test('§6.1 чего нельзя перенести — названо; нет отображения — отказ с предложением нового мира', () => {
  const r = translateWorld(make(SCENARIOS.lastlight.config()), 'galactic.v1');
  assert.ok(r.lost.some(x => /группы/.test(x)));
  assert.ok(make(r.config));
  assert.equal(make(r.config).society, undefined);
  const c = translateWorld(make(SCENARIOS.bigbang.config()), 'planetary.v1');
  assert.equal(c.config, null);
  assert.match(c.ds[0].fix, /новый мир/);
  assert.deepEqual(targetsOf('cosmic.v1'), []);
});

// T19, D18: галактики, сигналы, приборы, расширения — §6.3, §15.3
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { arrival } from '../src/observation/signals.js';
import { createExtensions } from '../src/runtime/extensions.js';
import { createHost } from '../src/runtime/host.js';
import { galaxiesConfig, mergerConfig, SCENARIOS } from '../src/scenarios/catalog.js';
import { invariants } from '../src/systems/gravity.js';
import { worldFile, readFile } from '../src/io/files.js';
import { drift } from '../src/history/recorder.js';
import { body, makeWorld, cmd, near, nearVec, totals, hasError } from './spec-kit.mjs';

const of = (r, ...kinds) => r.events.filter(e => kinds.includes(e.kind));
const build = c => {
  const { world, diagnostics } = createWorld(c);
  assert.ok(world, JSON.stringify(diagnostics));
  return world;
};
const act = (w, kind, payload) => {
  const r = apply(w, [cmd(kind, payload, { tick: w.tick })]);
  assert.ok(!hasError(r.diagnostics), JSON.stringify(r.diagnostics));
  return r.world;
};
const pair = (speed, impact = 1.5, gas = 0.3, params = {}) => {
  const c = galaxiesConfig({ speed, impact, gas, count: 0 });
  return build({ ...c, params: { ...c.params, ...params } });
};
const gasOf = w => w.entities.reduce((a, e) => a + (e.galaxy?.gas ?? 0) + (e.cloud ? e.m : 0), 0);
function balance(w0, w1, what) {
  const a = totals(w0),
    b = totals(w1),
    t = ((w1.tick - w0.tick) * w0.step.num) / w0.step.den;
  near(b.mass, a.mass, 1e-10 * a.mass, `${what}: масса`);
  nearVec(b.momentum, a.momentum, 1e-10 * Math.max(1, a.scaleP), `${what}: импульс`);
  nearVec(b.angular, a.angular, 1e-9 * Math.max(1, a.scaleL), `${what}: момент`);
  nearVec(
    b.center,
    a.center.map((q, i) => q + (a.momentum[i] / a.mass) * t),
    1e-9,
    `${what}: центр масс`
  );
  const d = drift(w1);
  assert.ok(d.energyError < 1e-2, `${what}: энергия с учётом exchange ${d.energyError}`);
}

// --- галактики ---
test('T19 два пресета: слияние и пролёт различаются событием, заданием и числом тел', () => {
  const seen = {};
  for (const [key, want] of [
    ['galaxies', 'galaxy.merged'],
    ['flyby', 'galaxy.flyby'],
  ]) {
    const s = SCENARIOS[key],
      r = run(act(build(s.config()), 'task.start', s.task), 900);
    assert.ok(r.ok);
    assert.deepEqual(
      of(r, 'galaxy.merged', 'galaxy.flyby').map(e => e.kind),
      [want],
      key
    );
    assert.equal(of(r, 'galaxy.encounter').length, 1);
    assert.equal(r.world.entities.filter(e => e.kind === 'galaxy').length, want === 'galaxy.merged' ? 1 : 2);
    seen[key] = r.world.tasks[0].status;
    const e = of(r, want)[0];
    assert.ok(e.facts.gasLost > 0 && e.facts.gasLost < e.facts.gasBefore);
    near(gasOf(r.world), 0.6, 1e-10, 'газ: галактики + сдутое облако');
    near(
      e.facts.gasBefore - e.facts.gasLost,
      r.world.entities.reduce((a, q) => a + (q.galaxy?.gas ?? 0), 0),
      1e-9,
      'потеря газа по событию'
    );
  }
  assert.ok(seen.galaxies === 'done', `задание при слиянии: ${seen.galaxies}`);
  assert.notEqual(seen.flyby, 'active');
});

test('T19 масса, импульс, момент и центр масс при слиянии и пролёте, в том числе для движущейся несимметричной пары', () => {
  for (const speed of [0.6, 3]) {
    const c = galaxiesConfig({ speed, impact: 1.5, gas: 0.3, count: 0 });
    const g = c.bodies.map((b, i) => ({
      ...b,
      x: b.x.map((q, k) => q + [3, -2, 1][k]),
      v: b.v.map((q, k) => q + [0.2, 0.1, -0.3][k]),
      galaxy: { ...b.galaxy, stars: 1 + i },
    }));
    const w = build({ ...c, bodies: g });
    near(w.entities[1].m - w.entities[0].m, 1, 1e-12, 'm — сумма частей');
    const r = run(w, 1500);
    balance(w, r.world, `скорость ${speed}`);
    for (const e of r.world.entities.filter(q => q.galaxy))
      near(e.m, e.galaxy.stars + e.galaxy.gas + e.galaxy.halo + e.galaxy.core, 1e-9, 'масса = сумма частей');
  }
});

test('T19 сила между галактиками — градиент энергии протяжённой пары', () => {
  const w = pair(0.6),
    f = w.entities,
    h = 1e-5;
  for (const x of [3, 1, 0.3, 0.05]) {
    const at = q => [
        { ...f[0], x: [0, 0, 0], v: [0, 0, 0] },
        { ...f[1], x: [q, 0, 0], v: [0, 0, 0] },
      ],
      U = q => invariants(at(q), 1, 0).potential;
    const stepped = run(
      build({
        ...galaxiesConfig({ speed: 0, impact: 0, gas: 0.3, count: 0 }),
        params: { ...w.params, galaxyDrag: 0, galaxyStrip: 0 },
        bodies: at(x).map(({ kind, name, galaxy, x, v }) => ({ kind, name, galaxy, x, v })),
      }),
      1
    ).world.entities;
    const slope = -(U(x + h) - U(x - h)) / (2 * h);
    near(stepped[1].v[0] * 120 * f[1].m, slope, 0.02 * Math.abs(slope), `сила на ${x}`);
  }
});

test('T19 трассеры не влияют на галактики', () => {
  for (const speed of [0.6, 3]) {
    const heavy = n =>
      run(build(galaxiesConfig({ speed, impact: 1.5, gas: 0.3, count: n })), 700)
        .world.entities.filter(e => !e.tracer)
        .map(e => [e.kind, e.m, e.x, e.v, e.spin, e.heat]);
    assert.deepEqual(heavy(40), heavy(0), `скорость ${speed}`);
  }
});

test('T19 пересечение центров само по себе не слияние: лобовой быстрый пролёт', () => {
  const w = pair(6, 0),
    r = run(w, 900),
    e = of(r, 'galaxy.merged', 'galaxy.flyby');
  assert.deepEqual(
    e.map(q => q.kind),
    ['galaxy.flyby']
  );
  assert.ok(e[0].facts.closest < 0.05, `центры прошли на ${e[0].facts.closest}`);
  balance(w, r.world, 'лобовой');
  // в момент пересечения центров обе галактики на месте
  assert.equal(run(w, 101).world.entities.filter(q => q.galaxy).length, 2);
});

test('T19 без трения о газ относительная энергия не теряется, несвязанная пара не сливается', () => {
  for (const params of [{ galaxyDrag: 0, galaxyTide: 0, galaxyStrip: 0 }, { galaxyTide: 0 }]) {
    const w = pair(3, 0.5, params.galaxyDrag === 0 ? 0.3 : 0, params),
      r = run(w, 1200);
    assert.deepEqual(
      of(r, 'galaxy.merged', 'galaxy.flyby').map(q => q.kind),
      ['galaxy.flyby'],
      JSON.stringify(params)
    );
    const a = invariants(w.entities, 1, 0),
      b = invariants(r.world.entities, 1, 0);
    near(b.kinetic + b.potential, a.kinetic + a.potential, 1e-3 * a.kinetic, 'орбитальная энергия');
    near(of(r, 'galaxy.flyby')[0].facts.gasLost, 0, 1e-12, 'газ не потерян');
  }
});

test('T19 слиянию нужна заявленная длительность перекрытия', () => {
  for (const mergeTime of [0.3, 1, 2]) {
    const r = run(pair(0.6, 1.5, 0.3, { mergeTime }), 2400),
      m = of(r, 'galaxy.merged')[0];
    assert.ok(m, `mergeTime ${mergeTime}`);
    assert.ok(
      m.time - of(r, 'galaxy.encounter')[0].time >= mergeTime - 1 / 60,
      `слились через ${m.time - of(r, 'galaxy.encounter')[0].time}`
    );
  }
});

test('T19 тройка галактик: при любых сближениях суммы целы и мир не падает', () => {
  const c = galaxiesConfig({ speed: 0.5, impact: 1, gas: 0.3, count: 0 });
  c.bodies.push({ ...c.bodies[0], name: 'третья', x: [0, 4, 0.5], v: [0, -0.7, 0] });
  const w = build(c),
    r = run(w, 3000);
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  balance(w, r.world, 'тройка');
  near(gasOf(r.world), 0.9, 1e-9);
});

// --- сигналы ---
const quiet = (list, params = {}, extra = {}) => makeWorld(list, { G: 0, c: 10, ...params }, extra);
const ns = (x, v, m = 1.4) => ({ kind: 'neutronstar', name: 'н', m, r: 0.03, x, v });
const crash = [ns([-0.5, 0, 0], [5, 0, 0]), ns([0.5, 0, 0], [-5, 0, 0])]; // удар в начале координат
const T0 = (1 - 0.06) / 10;

test('T19 компактное слияние даёт один сигнал каждому прибору с задержкой d/c и откликом 1/d', () => {
  const instruments = [10, 30].map(d => ({ kind: 'gravity', name: `д${d}`, x: [0, d, 0] })),
    r = run(quiet(crash, {}, { instruments }), 2400);
  assert.equal(of(r, 'compact.merged').length, 1);
  const got = of(r, 'signal.received');
  assert.equal(got.length, 2);
  for (const [i, d] of [10, 30].entries()) {
    near(got[i].facts.received, T0 + d / 10, 1e-9, `момент на ${d}`);
    near(got[i].facts.delay, d / 10, 1e-9);
    near(got[i].facts.distance, d, 1e-9);
    near(got[i].facts.emitted, T0, 1e-9);
    assert.equal(r.world.instruments[i].log.length, 1);
    assert.equal(got[i].tick, Math.ceil((T0 + d / 10) * 240 - 1e-9), 'такт доставки');
  }
  near(got[0].facts.value / got[1].facts.value, 3, 1e-9);
  assert.equal(r.world.signals.length, 0, 'прошедший все приборы сигнал не копится');
});

test('T19 сигнал слияния только у компактных тел', () => {
  const inst = { instruments: [{ kind: 'gravity', x: [0, 1, 0] }] },
    pairOf = (a, b) => [
      { ...crash[0], kind: a },
      { ...crash[1], kind: b },
    ];
  for (const [a, b, n] of [
    ['neutronstar', 'blackhole', 1],
    ['blackhole', 'blackhole', 1],
    ['star', 'star', 0],
    ['body', 'neutronstar', 0],
    ['planet', 'blackhole', 0],
  ])
    assert.equal(of(run(quiet(pairOf(a, b), {}, inst), 240), 'compact.merged').length, n, `${a} + ${b}`);
});

test('T19 движущийся приёмник, уходящий и догоняющий; «приёмник быстрее сигнала» не принимает', () => {
  for (const v of [[0, 2, 0], [0, -2, 0], [3, 0, 0]]) {
    const w = quiet(
        [...crash, body([0, 20, 0], v, 1e-6)],
        {},
        { instruments: [{ kind: 'gravity', name: 'п', body: 'b0003' }] }
      ),
      r = run(w, 2400),
      got = of(r, 'signal.received');
    assert.equal(got.length, 1);
    // |x(t)| = c·(t − T0) для x(t) = (vx·t, 20 + vy·t)
    const a = v[0] ** 2 + v[1] ** 2 - 100,
      b = 40 * v[1] + 200 * T0,
      c = 400 - 100 * T0 ** 2,
      want = (-b - Math.sqrt(b * b - 4 * a * c)) / (2 * a);
    near(got[0].facts.received, want, 1e-7, `скорость ${v}`);
  }
  const fast = run(
    quiet([...crash, body([0, 20, 0], [0, 15, 0], 1e-6)], {}, { instruments: [{ kind: 'gravity', body: 'b0003' }] }),
    1200
  );
  assert.ok(fast.ok);
  assert.equal(of(fast, 'signal.received').length, 0);
});

test('T19 уже посланный сигнал доходит после уничтожения источника', () => {
  const w = quiet(crash, {}, { instruments: [{ kind: 'gravity', x: [0, 10, 0] }] }),
    a = run(w, 60).world;
  assert.equal(a.entities.length, 1);
  const r = run(act(a, 'body.remove', { id: a.entities[0].id }), 300);
  assert.equal(of(r, 'signal.received').length, 1);
  near(of(r, 'signal.received')[0].facts.received, T0 + 1, 1e-9);
});

test('T19 прибор, поставленный после события: до прихода фронта слышит, после — нет', () => {
  const w = quiet(crash, {}, { instruments: [{ kind: 'gravity', x: [0, 100, 0] }] }),
    a = run(w, 120).world; // фронт прошёл 4,06
  const put = d =>
    of(run(act(a, 'instrument.add', { kind: 'gravity', name: 'новый', x: [0, 0, d] }), 1200), 'signal.received').filter(
      e => e.facts.name === 'новый'
    );
  assert.equal(put(5).length, 1);
  near(put(5)[0].facts.received, T0 + 0.5, 1e-9);
  assert.equal(put(4).length, 0, 'фронт уже прошёл');
});

test('T19 удаление прибора и тела с прибором: мир идёт, чужих измерений нет', () => {
  const w = quiet(
      [...crash, body([0, 20, 0], [0, 0, 0], 1e-6)],
      {},
      {
        instruments: [
          { kind: 'gravity', x: [0, 10, 0] },
          { kind: 'gravity', body: 'b0003' },
        ],
      }
    ),
    a = run(w, 60).world;
  const r = run(act(act(a, 'instrument.remove', { id: 'i001' }), 'body.remove', { id: 'b0003' }), 800);
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  assert.equal(of(r, 'signal.received').length, 0);
  const back = readFile(JSON.stringify(worldFile(r.world)));
  assert.equal(back.kind, 'universe', JSON.stringify(back.diagnostics));
  assert.equal(physicalHash(run(back.world, 50).world), physicalHash(run(r.world, 50).world));
});

test('T19 §4.2 время события signal.received — момент приёма, а не конец такта', () => {
  const e = of(run(quiet(crash, {}, { instruments: [{ kind: 'gravity', x: [0, 10, 0] }] }), 400), 'signal.received')[0];
  near(e.time, T0 + 1, 1e-9); // контракт: time точнее такта, учитывает долю такта
});

test('T19 прибор на теле, которое слилось: мир идёт, файл читается', () => {
  const r = run(quiet(crash, {}, { instruments: [{ kind: 'gravity', body: 'b0001' }] }), 240);
  assert.ok(r.ok);
  assert.equal(readFile(JSON.stringify(worldFile(r.world))).kind, 'universe');
});

test('T19 порог прибора: слабый сигнал не записан', () => {
  const inst = threshold => ({ instruments: [{ kind: 'gravity', x: [0, 10, 0], threshold }] }),
    value = of(run(quiet(crash, {}, inst(0)), 400), 'signal.received')[0].facts.value;
  assert.equal(of(run(quiet(crash, {}, inst(value * 0.999)), 400), 'signal.received').length, 1);
  assert.equal(of(run(quiet(crash, {}, inst(value * 1.001)), 400), 'signal.received').length, 0);
});

test('T19 arrival: доля такта из |p(s) − x| = c·(t − tₛ)', () => {
  const sig = { id: 'g0001', event: 'e1', kind: 'gravity', strength: 1, x: [0, 0, 0], t: 1 };
  near(arrival(sig, [5, 0, 0], [5, 0, 0], 1.4, 0.2, 10), 0.5, 1e-12);
  near(arrival(sig, [5, 0, 0], [5.5, 0, 0], 1.4, 0.2, 10), 1 / 1.5, 1e-9); // 5 + 0,5s = 4 + 2s
  assert.equal(arrival(sig, [5, 0, 0], [5, 0, 0], 1, 0.2, 10), null, 'ещё не дошёл');
});

test('T19 вспышка сверхновой: оптический прибор, свет за d/c; тихий коллапс не виден', () => {
  for (const [collapse, n] of [
    ['bright', 1],
    ['quiet', 0],
  ]) {
    const w = makeWorld(
      [{ kind: 'star', name: 'з', m: 25, r: 0.1, x: [0, 0, 0], v: [0, 0, 0], star: { fuel: 1 } }],
      { evolution: 'on', tau0: 1000, c: 20, collapse },
      { instruments: [{ kind: 'optical', x: [0, 30, 0] }] }
    );
    const r = run(w, 1500);
    const got = of(r, 'signal.received');
    assert.equal(got.length, n, collapse);
    if (n) near(got[0].facts.received, of(r, 'star.supernova')[0].time + 1.5, 1e-9);
  }
});

// --- расширения ---
const E = (id, kind = 'compact.merged') => ({ id, kind });
test('T19 расширения: одно событие — одна доставка, сброс мира, отписка', () => {
  const x = createExtensions(),
    got = [];
  x.attach('w1');
  const off = x.register({
    id: 'кольцо',
    class: 'view',
    on: { 'compact.merged': (e, p) => got.push([e.id, p.world]) },
  });
  const unsub = x.subscribe('star.supernova', e => got.push(['sn', e.id]));
  x.publish('w1', [E('e1')], { world: 1 });
  x.publish('w1', [E('e1'), E('e2'), E('e3', 'star.supernova')], { world: 1 });
  assert.deepEqual(got.splice(0), [
    ['e1', 1],
    ['e2', 1],
    ['sn', 'e3'],
  ]);
  x.attach('w2');
  x.publish('w1', [E('e9')], { world: 1 });
  assert.deepEqual(got.splice(0), [], 'события старого мира не доходят');
  x.publish('w2', [E('e1')], { world: 2 });
  assert.deepEqual(got.splice(0), [['e1', 2]], 'ID старого мира не глушат новый');
  x.enable('кольцо', false);
  x.publish('w2', [E('e4')], { world: 2 });
  assert.deepEqual(got, []);
  x.enable('кольцо', true);
  x.publish('w2', [E('e4'), E('e5')], { world: 2 });
  assert.deepEqual(got.splice(0), [['e5', 2]], 'пропущенное при отключении не проигрывается задним числом');
  off();
  unsub();
  x.publish('w2', [E('e6'), E('e7', 'star.supernova')], { world: 2 });
  assert.deepEqual(got, []);
  assert.equal(x.count(), 0);
  assert.ok(!x.list().some(q => q.id === 'кольцо'));
  off();
});

test('T19 сбой одного представления не лишает событий остальные', () => {
  const x = createExtensions(),
    got = [];
  x.attach('w');
  x.register({
    id: 'а',
    class: 'view',
    on: {
      'compact.merged': () => {
        throw new Error('сбой');
      },
    },
  });
  x.register({ id: 'б', class: 'view', on: { 'compact.merged': e => got.push(e.id) } });
  try {
    x.publish('w', [E('e1')], {});
  } catch {
    /* сообщить об ошибке можно и исключением, но после доставки */
  }
  assert.deepEqual(got, ['e1']);
});

test('T19 отключённое представление не меняет число измерений приборов', () => {
  const logs = [true, false].map(on => {
    const x = createExtensions();
    let rings = 0,
      w = build(mergerConfig());
    x.attach(w.worldId);
    x.register({
      id: 'кольцо',
      class: 'view',
      on: {
        'compact.merged': () => {
          rings += 1;
        },
      },
    });
    x.enable('кольцо', on);
    for (let i = 0; i < 30; i++) {
      const r = run(w, 50);
      w = r.world;
      x.publish(w.worldId, r.events, { tick: w.tick });
    }
    assert.equal(rings, on ? 1 : 0);
    return [w.instruments.map(i => i.log), physicalHash(w)];
  });
  assert.deepEqual(logs[0], logs[1]);
  assert.ok(logs[0][0].every(l => l.length === 1));
});

test('T19 сброс мира перед самым слиянием: в новом мире один сигнал', () => {
  const posts = [];
  let time = 0,
    req = 0;
  const host = createHost({ post: m => posts.push(m), now: () => time });
  const ask = (type, extra = {}) => {
    req += 1;
    host.handle({ type, req, ...extra });
    return posts.find(p => p.type === 'reply' && p.req === req);
  };
  const at = of(run(build(mergerConfig()), 600), 'compact.merged')[0].tick;
  const count = () => host.frame().events.filter(e => e.kind === 'compact.merged').length;
  assert.ok(ask('new', { config: mergerConfig() }).ok);
  ask('stops', { on: false });
  ask('step', { n: at - 1 });
  assert.equal(count(), 0);
  const gen = host.frame().gen;
  ask('new', { config: mergerConfig() });
  ask('stops', { on: false });
  assert.ok(host.frame().gen > gen);
  assert.equal(host.frame().tick, 0);
  ask('step', { n: at - 1 });
  assert.equal(count(), 0);
  ask('step', { n: 800 });
  assert.equal(count(), 1);
  assert.deepEqual(
    JSON.parse(ask('export', { kind: 'experiment' }).text).branches[0].head.world.instruments.map(i => i.log.length),
    [1, 1]
  );
});

// Сквозные проверки R2: сценарии, повтор из файла, причины (§12.1), R1 → R2, враждебные значения
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash, progressHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run, step } from '../src/core/step.js';
import { createTimeline, advance, issue, fork, activeBranch } from '../src/history/timeline.js';
import { ancestry, counterparts } from '../src/history/causes.js';
import { worldFile, experimentFile, readFile, restoreExperiment, createRestore } from '../src/io/files.js';
import { createHost } from '../src/runtime/host.js';
import { SCENARIOS, dyingConfig, galaxiesConfig } from '../src/scenarios/catalog.js';
import { body, makeWorld, cmd, near, totals, clone, seal, deepFreeze, hasError } from './spec-kit.mjs';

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
const opens = (w, what) => {
  const r = readFile(JSON.stringify(worldFile(w)));
  assert.equal(r.kind, 'universe', `${what}: ${r.diagnostics.map(d => d.message)}`);
  return r.world;
};
const both = w => [physicalHash(w), progressHash(w)];
const LENGTH = {
  orbit: 400,
  sandbox: 50,
  solar: 300,
  binary: 400,
  nova: 700,
  collapse: 500,
  cloud: 2200,
  merger: 1300,
  galaxies: 620,
  flyby: 300,
  rotation: 60,
  cluster: 60,
};
const EXPECT = {
  nova: 'star.supernova',
  collapse: 'star.collapsed',
  cloud: 'star.born',
  merger: 'compact.merged',
  galaxies: 'galaxy.merged',
  flyby: 'galaxy.flyby',
};
// Галактические сценарии без большей части трассеров: физика та же, счёт быстрее
const light = key => {
  const c = SCENARIOS[key].config();
  let left = key === 'carriers' ? 24 : 12;
  return { ...c, bodies: (c.bodies ?? []).filter(b => !b.tracer || left-- > 0) };
};

for (const key of Object.keys(SCENARIOS))
  test(`§11.4 сценарий «${key}»: не падает, входной мир заморожен, ссылки событий целы, повтор из файла сходится`, () => {
    const s = SCENARIOS[key],
      n = LENGTH[key] ?? 200;
    assert.ok(run(build(s.config()), 20).ok, 'полный состав');
    const w = deepFreeze(build(light(key))),
      tl = createTimeline(w);
    if (s.task) issue(tl, cmd('task.start', s.task));
    advance(tl, Math.floor(n / 3));
    const first = activeBranch(tl).head.entities[0];
    issue(
      tl,
      cmd(
        ...(first ? ['body.edit', { id: first.id, set: { name: 'правка' } }] : ['param.set', { name: 'c', value: 7 }]),
        { tick: activeBranch(tl).head.tick }
      )
    );
    advance(tl, n - Math.floor(n / 3));
    const b = activeBranch(tl);
    assert.equal(b.head.tick, n);
    assert.equal(b.head.halted, null);
    if (EXPECT[key])
      assert.ok(
        b.events.some(e => e.kind === EXPECT[key]),
        `нет ${EXPECT[key]}`
      );
    const ids = new Set();
    for (const e of b.events) {
      assert.ok(!ids.has(e.id), 'ID событий не повторяются');
      for (const c of e.causes) assert.ok(ids.has(c), `${e.kind}: причина ${c} не раньше события`);
      ids.add(e.id);
      assert.ok(Number.isFinite(e.time));
    }
    for (const [id, e] of Object.entries(b.head.trace)) {
      assert.ok(ids.has(e));
      assert.ok(
        [
          ...b.head.entities,
          ...(b.head.cosmos?.domains ?? []),
          ...(b.head.cosmos?.grid?.halos ?? []),
          ...(b.head.society?.groups ?? []),
          ...(b.head.minds?.subjects ?? []),
          ...(b.head.nested?.sims ?? []),
          ...(b.head.nested?.copies ?? []),
          ...(b.head.exotic?.list ?? []),
        ].some(q => q.id === id),
        `trace помнит исчезнувшее тело ${id}`
      );
    }
    for (const e of b.head.entities) for (const p of e.parents) assert.match(p, /^b\d+$/);
    const r = readFile(JSON.stringify(experimentFile(tl, { title: key })));
    assert.equal(r.kind, 'experiment', JSON.stringify(r.diagnostics));
    const z = restoreExperiment(r.data);
    assert.ok(z.report.length && z.report.every(q => q.match === true), JSON.stringify(z.report));
    assert.deepEqual(both(activeBranch(z.timeline).head), both(b.head));
    assert.deepEqual(
      activeBranch(z.timeline).events.map(e => [e.id, e.kind, e.time]),
      b.events.map(e => [e.id, e.kind, e.time])
    );
  });

test('§14 снимок мира читается на каждом такте, где что-то случилось, во всех сценариях', () => {
  const broken = [];
  for (const key of Object.keys(SCENARIOS)) {
    let w = build({
      ...light(key),
      bodies: light(key)
        .bodies.filter(b => !b.tracer || key === 'carriers')
        .slice(0, key === 'carriers' ? 40 : 20),
    });
    for (const e of run(w, LENGTH[key] ?? 100).events) {
      const at = run(w, e.tick).world,
        r = readFile(JSON.stringify(worldFile(at)));
      if (r.kind !== 'universe') broken.push(`${key}, такт ${e.tick}, ${e.kind}: ${r.diagnostics.map(d => d.message)}`);
    }
  }
  assert.deepEqual(broken, []);
});

test('§5.2 порядок тел во входных данных не влияет на ход сценариев', () => {
  for (const key of ['binary', 'solar', 'nova', 'collapse', 'merger', 'cloud']) {
    const c = light(key),
      n = { nova: 320, collapse: 150, cloud: 2100, merger: 480 }[key] ?? 300,
      go = bodies => {
        const r = run(build({ ...c, instruments: [], bodies }), n);
        return {
          kinds: r.events.map(e => e.kind),
          by: Object.fromEntries(r.world.entities.map(e => [`${e.kind} ${e.m.toPrecision(8)}`, e.x])),
        };
      };
    const a = go(c.bodies),
      b = go([...c.bodies].reverse());
    assert.deepEqual(b.kinds, a.kinds, key);
    assert.deepEqual(Object.keys(b.by).sort(), Object.keys(a.by).sort(), key);
    for (const k of Object.keys(a.by))
      a.by[k].forEach((q, i) => near(b.by[k][i], q, 1e-6 * Math.max(1, Math.abs(q)), `${key}, ${k}`));
  }
});

function rig() {
  const posts = [];
  let time = 0,
    req = 0;
  const host = createHost({ post: m => posts.push(m), now: () => time });
  return {
    host,
    tick: ms => {
      time += ms;
    },
    ask(type, extra = {}) {
      req += 1;
      posts.length = 0;
      host.handle({ type, req, ...extra });
      const r = posts.find(p => p.type === 'reply' && p.req === req);
      assert.ok(r, `нет ответа на ${type}`);
      return r;
    },
  };
}
for (const key of ['nova', 'merger', 'cloud'])
  test(`D02 «${key}»: события, измерения и хеш не зависят от числа кадров`, () => {
    const total = LENGTH[key],
      go = fps => {
        const r = rig(),
          c = light(key);
        assert.ok(r.ask('new', { config: c, task: SCENARIOS[key].task }).ok);
        r.ask('stops', { on: false });
        let at = 0;
        if (fps) {
          r.ask('speed', { value: 1 });
          r.ask('play', { on: true });
          for (let i = 0; i < 1e5 && at < total * 0.8; i++) {
            r.tick(1000 / fps);
            r.host.pump();
            if (i % 3) at = r.host.frame().headTick;
          }
          r.ask('play', { on: false });
          at = r.ask('hash').tick;
          assert.ok(at <= total, `${at}`);
        }
        r.ask('step', { n: total - at });
        const f = JSON.parse(r.ask('export').text).branches[0];
        assert.equal(f.head.tick, total);
        return [r.ask('hash').hash, r.host.frame().eventCount, f.head.world.instruments, f.head.world.tasks];
      };
    const base = go(0);
    for (const fps of [30, 120]) assert.deepEqual(go(fps), base, `${fps} кадров/с`);
  });

// --- порционная сверка ---
function longExperiment() {
  const tl = createTimeline(build(dyingConfig({ m: 10, collapse: 'quiet', fuelTime: 1 })));
  advance(tl, 1500);
  fork(tl, { from: 'main', tick: 100, name: 'копия' });
  const id = fork(tl, { from: 'main', tick: 50, name: 'ещё' }).id;
  tl.active = id;
  advance(tl, 3000);
  return readFile(JSON.stringify(experimentFile(tl, { title: 'т' }))).data;
}
test('§14 порционная сверка даёт тот же отчёт и те же миры, что обычная; прерывается', () => {
  const data = longExperiment(),
    whole = restoreExperiment(data),
    p = createRestore(data);
  let n = 0;
  for (const s of p.steps) {
    n += 1;
    assert.notEqual(s, null);
  }
  const done = p.partial();
  assert.deepEqual(done.report, whole.report);
  assert.ok(whole.report.every(q => q.match));
  assert.deepEqual(both(activeBranch(done.timeline).head), both(activeBranch(whole.timeline).head));
  assert.ok(n >= 2, `порций ${n}`);
  const cut = createRestore(data);
  cut.steps.next();
  const part = cut.partial();
  assert.equal(part.report.length, whole.report.length);
  assert.ok(
    part.report.some(q => q.match === null),
    'непроверенное не выдаётся за проверенное'
  );
  assert.ok(part.report.every(q => q.match !== false));
  assert.deepEqual(
    both(activeBranch(part.timeline).head),
    both(activeBranch(whole.timeline).head),
    'недоверенная ветвь открыта по снимку'
  );
});

test('§14 порционная сверка замечает подделанный снимок', () => {
  const tl = createTimeline(build(dyingConfig({ m: 10, collapse: 'quiet', fuelTime: 1 })));
  advance(tl, 400);
  const f = clone(experimentFile(tl, { title: 'т' }));
  f.branches[0].head.world.entities[0].x[0] += 0.01;
  f.branches[0].head.hash = physicalHash(f.branches[0].head.world);
  const r = readFile(JSON.stringify(seal(f)));
  assert.equal(r.kind, 'experiment', JSON.stringify(r.diagnostics));
  const p = createRestore(r.data);
  for (const s of p.steps) void s;
  assert.equal(p.partial().report[0].match, false);
  assert.equal(restoreExperiment(r.data).report[0].match, false);
});

// --- §12.1 причины ---
const sun = (x, m = 1) => ({ kind: 'star', name: 'звезда', m, r: 0.05, x, v: [0, 0, 0] }),
  earth = (x, climate = {}) => ({
    kind: 'planet',
    name: 'планета',
    m: 1e-5,
    r: 0.01,
    x,
    v: [0, 0, 0],
    climate: { north: 290, south: 290, ...climate },
  });
const chain = (events, kind) => {
  const e = events.filter(q => q.kind === kind).at(-1);
  assert.ok(e, `нет события ${kind}`);
  return ancestry(events, e.id).map(q => q.kind);
};
test('§12.1 остывание после удаления звезды: в предыстории есть удаление', () => {
  const tl = createTimeline(makeWorld([sun([1, 0, 0]), earth([0, 0, 0])], { G: 0, climate: 'on' }));
  advance(tl, 50);
  issue(tl, cmd('body.remove', { id: 'b0001' }, { tick: 50 }));
  advance(tl, 400);
  assert.ok(
    chain(activeBranch(tl).events, 'climate.left').includes('body.removed'),
    `предыстория: ${chain(activeBranch(tl).events, 'climate.left')}`
  );
});
test('§12.1 остывание после гибели звезды (сверхновая, поглощение): предыстория ведёт к ней', () => {
  const dying = createTimeline(
    makeWorld([{ ...sun([20, 0, 0], 10), star: { fuel: 0.5 } }, earth([0, 0, 0])], {
      G: 0,
      climate: 'on',
      evolution: 'on',
      tau0: 1000,
    })
  );
  advance(dying, 1500);
  const lost = [];
  if (!chain(activeBranch(dying).events, 'climate.left').includes('star.supernova')) lost.push('сверхновая');
  const eaten = createTimeline(
    makeWorld(
      [
        sun([1, 0, 0]),
        earth([0, 0, 0]),
        { kind: 'blackhole', name: 'дыра', m: 5, r: 0.1, x: [1, 3, 0], v: [0, -10, 0] },
      ],
      { G: 0, climate: 'on' }
    )
  );
  advance(eaten, 600);
  if (!chain(activeBranch(eaten).events, 'climate.left').includes('body.merged')) lost.push('поглощение');
  assert.deepEqual(lost, []);
});
test('§12.1 предыстория сигнала — слияние; сверхновой — расширение, правка массы и столкновение', () => {
  const m = run(build(SCENARIOS.merger.config()), 1300).events;
  assert.deepEqual(chain(m, 'signal.received').slice(0, 1), ['compact.merged']);
  const tl = createTimeline(build(dyingConfig({ m: 10, collapse: 'quiet', fuelTime: 0.5 })));
  issue(tl, cmd('body.edit', { id: 'b0001', set: { m: 12 } }));
  advance(tl, 600);
  const c = chain(activeBranch(tl).events, 'star.supernova');
  assert.ok(c.includes('star.giant') && c.includes('body.edited'), `${c}`);
  for (const e of activeBranch(tl).events)
    assert.ok(!ancestry(activeBranch(tl).events, e.id).some(q => q.tick > e.tick || q.id === e.id));
  assert.deepEqual(ancestry(m, 'нет'), []);
});

function experiment(...edits) {
  // главная ветвь доживает до сверхновой, в соседней — правки на такте 20
  const tl = createTimeline(build(dyingConfig({ m: 10, collapse: 'quiet', fuelTime: 0.5 })));
  advance(tl, 500);
  const event = activeBranch(tl).events.find(e => e.kind === 'star.supernova');
  assert.ok(event);
  const b = fork(tl, { from: 'main', tick: 20, name: 'опыт' });
  tl.active = b.id;
  for (const [kind, payload, at = 20] of edits) {
    if (activeBranch(tl).head.tick < at) advance(tl, at - activeBranch(tl).head.tick);
    issue(tl, cmd(kind, payload, { tick: at }));
  }
  return { tl, event, b };
}
const verdict = ({ tl, event }, n = 500) => {
  const left = n - activeBranch(tl).head.tick;
  if (left > 0) advance(tl, left);
  return counterparts(tl, 'main', event).map(q => q.verdict);
};
test('§12.1 парный опыт: одна правка отменила событие — cause, не повлияла — same', () => {
  assert.deepEqual(verdict(experiment(['body.edit', { id: 'b0001', set: { m: 5 } }])), ['cause']);
  assert.deepEqual(verdict(experiment(['body.remove', { id: 'b0001' }])), ['cause']);
  assert.deepEqual(verdict(experiment(['body.edit', { id: 'b0003', set: { name: 'другая' } }])), ['same']);
  assert.deepEqual(verdict(experiment(['body.remove', { id: 'b0003' }])), ['same'], 'сверхновая осталась');
});
test('§12.1 парный опыт: нет вывода, если правок две, ветвь не досчитана', () => {
  const five = ['body.edit', { id: 'b0001', set: { m: 5 } }],
    drop = ['body.remove', { id: 'b0003' }];
  assert.deepEqual(verdict(experiment(five, drop)), ['unclear'], 'две правки');
  assert.deepEqual(verdict(experiment(five, [...drop, 60])), ['unclear'], 'две правки на разных тактах');
  assert.deepEqual(verdict(experiment(five), 100), ['unclear'], 'не досчитана');
});
test('§12.1 парный опыт: пакет из двух правок — это две правки', () => {
  const commands = [
    { kind: 'body.edit', payload: { id: 'b0001', set: { m: 5 } } },
    { kind: 'body.remove', payload: { id: 'b0003' } },
  ];
  assert.deepEqual(verdict(experiment(['batch', { commands }])), ['unclear']);
});
test('§12.1 парный опыт: правка в родительской ветви после развилки тоже считается', () => {
  const e = experiment(['body.edit', { id: 'b0001', set: { m: 5 } }]),
    { tl } = e;
  advance(tl, 480);
  tl.active = 'main';
  issue(tl, cmd('body.remove', { id: 'b0003' }, { tick: 500 })); // после события: на вывод не влияет
  assert.deepEqual(
    counterparts(tl, 'main', e.event).map(q => q.verdict),
    ['cause']
  );
  const t2 = createTimeline(build(dyingConfig({ m: 10, collapse: 'quiet', fuelTime: 0.5 })));
  advance(t2, 30);
  issue(t2, cmd('body.remove', { id: 'b0003' }, { tick: 30 }));
  advance(t2, 470);
  const event = activeBranch(t2).events.find(q => q.kind === 'star.supernova');
  const b = fork(t2, { from: 'main', tick: 20, name: 'в' });
  t2.active = b.id;
  issue(t2, cmd('body.edit', { id: 'b0001', set: { m: 5 } }, { tick: 20 }));
  advance(t2, 480);
  assert.deepEqual(
    counterparts(t2, 'main', event).map(q => q.verdict),
    ['unclear'],
    'ветви различаются двумя правками: удаление в главной, масса в соседней'
  );
});
test('§12.1 парный опыт: две соседние ветви с разными правками и копия без правок', () => {
  const e = experiment(['body.remove', { id: 'b0003' }]),
    { tl } = e;
  advance(tl, 480);
  const event = activeBranch(tl).events.find(q => q.kind === 'star.supernova'),
    from = tl.active;
  const b = fork(tl, { from: 'main', tick: 20, name: 'другая' });
  tl.active = b.id;
  issue(tl, cmd('body.edit', { id: 'b0001', set: { m: 5 } }, { tick: 20 }));
  advance(tl, 480);
  const copy = fork(tl, { from: 'main', tick: 20, name: 'копия' });
  tl.active = copy.id;
  advance(tl, 480);
  const got = Object.fromEntries(counterparts(tl, from, event).map(q => [q.branch, q.verdict]));
  assert.equal(got.main, 'same');
  assert.equal(got[b.id], 'unclear', 'между ветвями две правки');
  assert.notEqual(got[copy.id], 'cause');
});
test('§12.1 парный опыт: событие с другим телом не принимается за то же', () => {
  const two = {
    profile: 'orbital.dimensionless.v1',
    seed: 's',
    params: { G: 0, evolution: 'on', tau0: 1000 },
    bodies: [
      { ...sun([0, 0, 0], 10), star: { fuel: 0.1 } },
      { ...sun([900, 0, 0], 10), star: { fuel: 0.1 } },
    ],
  };
  const tl = createTimeline(build(two));
  advance(tl, 500);
  const event = activeBranch(tl).events.find(q => q.kind === 'star.supernova' && q.participants[0] === 'b0001');
  const b = fork(tl, { from: 'main', tick: 5, name: 'в' });
  tl.active = b.id;
  issue(tl, cmd('body.remove', { id: 'b0001' }, { tick: 5 }));
  advance(tl, 495);
  assert.deepEqual(
    counterparts(tl, 'main', event).map(q => q.verdict),
    ['cause']
  );
});

// --- R1 → R2 ---
const R1_RULES = { 'gravity.pairs': 1, 'integrator.verlet-substeps': 1, 'contact.merge': 1, 'kicks.philox': 1 };
function toR1(w) {
  const o = clone(w);
  o.engine = '0.1.0';
  o.rules = { ...R1_RULES };
  o.params = Object.fromEntries(['G', 'epsilon', 'noiseSigma', 'contact'].map(k => [k, o.params[k]]));
  for (const k of ['encounters', 'signals', 'instruments', 'trace']) delete o[k];
  delete o.ledger.exchange;
  delete o.reference.exchange;
  delete o.reference.scale;
  delete o.counters.signal;
  delete o.counters.instrument;
  for (const b of o.entities) for (const k of ['star', 'climate']) delete b[k];
  return o;
}
const wrapR1 = (w, sample) => {
  const f = { ...clone(worldFile(sample)), engineVersion: '0.1.0', world: w };
  delete f.worldHash;
  return JSON.stringify(seal(f));
};
test('§14 мир R1 открывается в R2 и движется так же', () => {
  const now = makeWorld(
    [
      { kind: 'star', name: 'з', m: 1, r: 0.05, x: [-0.5, 0, 0], v: [0, -0.3, 0] },
      { kind: 'planet', name: 'п', m: 0.4, r: 0.02, x: [0.7, 0, 0], v: [0, 0.9, 0] },
      body([0, 4, 0], [-0.6, 0, 0.1], 0.1, 0.02),
      body([0, 0, 7], [0.5, 0, 0], 0, 0, { tracer: true }),
      body([0.3, 0, 0], [0, -0.3, 0], 0.01),
    ],
    { noiseSigma: 0.05 }
  );
  for (const at of [0, 77]) {
    const w = run(now, at).world,
      r = readFile(wrapR1(toR1(w), now));
    assert.equal(r.kind, 'universe', JSON.stringify(r.diagnostics));
    assert.ok(r.moved, 'о переносе сказано');
    const a = run(w, 1500),
      b = run(r.world, 1500);
    assert.ok(a.ok && b.ok);
    const pick = q => q.world.entities.map(e => [e.id, e.kind, e.m, e.r, e.x, e.v, e.spin, e.heat, e.parents]);
    assert.deepEqual(pick(b), pick(a));
    assert.deepEqual(
      b.events.map(e => [e.kind, e.time]),
      a.events.map(e => [e.kind, e.time])
    );
    opens(b.world, 'после продолжения');
  }
});
test('§14 правила R1 с чужим или неполным набором отклоняются', () => {
  const now = makeWorld([body([0, 0, 0], [0, 0, 0]), body([1, 0, 0], [0, 1, 0], 0.1)]);
  assert.equal(readFile(wrapR1(toR1(now), now)).kind, 'universe');
  for (const rules of [{ ...R1_RULES, 'gravity.pairs': 2 }, { ...R1_RULES, чужое: 1 }, { 'gravity.pairs': 1 }, {}])
    assert.equal(readFile(wrapR1({ ...toR1(now), rules }, now)).kind, null, JSON.stringify(rules));
});
// Опыт, записанный настоящим ядром R1 (движок 0.1.0): звезда и планета сталкиваются, 40 тактов
const R1_FILE =
  '{"format":"architect.experiment","schemaVersion":"2.0","engineVersion":"0.1.0","title":"R1","note":"","active":"main","counter":0,"branches":[{"id":"main","name":"Исходная","parent":null,"forkTick":0,"forkRevision":0,"forkHash":"c8b90c8bf99420b68ff9ece895bb44733cc32a768116981f09f0098f0fcebc29","change":null,"log":[],"head":{"tick":40,"revision":0,"hash":"0ef017dde783d804d37263d8b9d7588f6ac4136d9e0ebf9b71b390a099412e83","world":{"format":"architect.world","schema":"2.0","engine":"0.1.0","rules":{"gravity.pairs":1,"integrator.verlet-substeps":1,"contact.merge":1,"kicks.philox":1},"worldId":"w39dfd3160d76","branchId":"main","profile":"orbital.dimensionless.v1","seed":"r1","step":{"num":1,"den":240},"params":{"G":1,"epsilon":0,"noiseSigma":0,"contact":"merge"},"tick":40,"revision":0,"halted":null,"entities":[{"id":"b0003","line":"b0003","kind":"star","name":"А","m":1.5,"r":0.06299605249474366,"x":[0.04444444444444435,0.0033333333333333327,0],"v":[0.6666666666666661,0,0],"spin":[0,0,0.013333333333333326],"heat":6.439723539946333,"parents":["b0001","b0002"],"tracer":false}],"pending":[],"applied":[],"counters":{"body":3,"event":1,"attempt":0},"ledger":{"external":{"energy":0,"momentum":[0,0,0],"angular":[0,0,0],"mass":0}},"reference":{"tick":16,"energy":0.3333333333333327,"momentum":[0.9999999999999991,0,0],"angular":[0,0,0.009999999999999995],"center":[-0.022222222222222247,0.0033333333333333327,0],"external":{"energy":0,"momentum":[0,0,0],"angular":[0,0,0],"mass":0}},"tasks":[],"party":{"role":"sandbox","scenario":null}}},"root":{"format":"architect.world","schema":"2.0","engine":"0.1.0","rules":{"gravity.pairs":1,"integrator.verlet-substeps":1,"contact.merge":1,"kicks.philox":1},"worldId":"w39dfd3160d76","branchId":"main","profile":"orbital.dimensionless.v1","seed":"r1","step":{"num":1,"den":240},"params":{"G":1,"epsilon":0,"noiseSigma":0,"contact":"merge"},"tick":0,"revision":0,"halted":null,"entities":[{"id":"b0001","line":"b0001","kind":"star","name":"А","m":1,"r":0.05,"x":[-0.2,0,0],"v":[2,0,0],"spin":[0,0,0],"heat":0,"parents":[],"tracer":false},{"id":"b0002","line":"b0002","kind":"planet","name":"Б","m":0.5,"r":0.05,"x":[0.2,0.01,0],"v":[-2,0,0],"spin":[0,0,0],"heat":0,"parents":[],"tracer":false}],"pending":[],"applied":[],"counters":{"body":2,"event":0,"attempt":0},"ledger":{"external":{"energy":0,"momentum":[0,0,0],"angular":[0,0,0],"mass":0}},"reference":{"tick":0,"energy":1.7503904419898466,"momentum":[1,0,0],"angular":[0,0,0.01],"center":[-0.06666666666666667,0.003333333333333333,0],"external":{"energy":0,"momentum":[0,0,0],"angular":[0,0,0],"mass":0}},"tasks":[],"party":{"role":"sandbox","scenario":null}}}],"contentHash":"d035229d08cb57f4974d646184c29ef10c4b72111175d3caa1f2e1f17fff07b4","createdAt":"2027-01-01T18:57:50.345Z"}';
test('§14 опыт R1 со столкновением внутри после переноса сходится при повторе', () => {
  const r = readFile(R1_FILE);
  assert.equal(r.kind, 'experiment', JSON.stringify(r.diagnostics));
  assert.ok(r.moved);
  const z = restoreExperiment(r.data),
    saved = JSON.parse(R1_FILE).branches[0].head.world;
  const redo = run(r.data.branches[0].root, 40).world.entities;
  assert.deepEqual(
    redo.map(e => [e.id, e.m, e.x, e.v, e.spin, e.heat]),
    saved.entities.map(e => [e.id, e.m, e.x, e.v, e.spin, e.heat]),
    'движение то же до бита'
  );
  assert.deepEqual(
    z.report.map(q => q.match),
    [true],
    'а отчёт говорит, что повтор не сошёлся'
  );
});

// --- враждебные значения ---
const zoo = () =>
  makeWorld(
    [
      sun([0, 0, 0]),
      earth([3, 0, 0]),
      { kind: 'neutronstar', name: 'н', m: 1.4, r: 0.03, x: [9, 0, 0], v: [0, 0, 0] },
      { kind: 'quasar', name: 'к', m: 10, r: 0.1, x: [30, 0, 0], v: [0, 0, 0] },
      { kind: 'galaxy', name: 'г', x: [90, 0, 0], v: [0, 0, 0] },
      { kind: 'cloud', name: 'о', m: 3, x: [60, 0, 0], v: [0, 0, 0] },
      { kind: 'whitedwarf', name: 'к', m: 0.6, r: 0.01, x: [12, 0, 0], v: [0, 0, 0] },
      { kind: 'halo', name: 'х', m: 3, x: [0, 60, 0], v: [0, 0, 0] },
    ],
    { climate: 'on', evolution: 'on', eclipses: 'on' }
  );
const PARTS = {
  star: 'star',
  planet: 'climate',
  neutronstar: 'pulsar',
  quasar: 'quasar',
  galaxy: 'galaxy',
  cloud: 'cloud',
  whitedwarf: 'dwarf',
  halo: 'halo',
};
const finite = v =>
  typeof v === 'number' ? Number.isFinite(v) : v && typeof v === 'object' ? Object.values(v).every(finite) : true;
test('§4.2 компоненты: негодные значения отклоняются, принятые не ломают мир и файл', () => {
  const w = zoo();
  for (const e of w.entities)
    for (const field of Object.keys(e[PARTS[e.kind]]))
      for (const value of [NaN, Infinity, -1, 1e300, 1e12, 1e-300, 0, '1', null, [1], {}, '__proto__']) {
        const r = apply(w, [cmd('body.edit', { id: e.id, set: { [PARTS[e.kind]]: { [field]: value } } })]),
          what = `${e.kind}.${field} = ${JSON.stringify(value)}`;
        if (hasError(r.diagnostics)) {
          assert.equal(r.world, w, what);
          continue;
        }
        assert.equal(typeof value, 'number', `принято ${what}`);
        const z = run(r.world, 40);
        assert.ok(z.ok, `${what}: ${JSON.stringify(z.world.halted)}`);
        assert.ok(finite(z.world.entities), what);
        opens(z.world, what);
      }
});
test('§4.2 неизвестные поля и чужие компоненты отклоняются при создании и правке', () => {
  const w = zoo();
  for (const e of w.entities)
    for (const p of new Set(Object.values(PARTS))) {
      const same = PARTS[e.kind] === p,
        set = { [p]: same ? { lie: 1 } : {} };
      assert.ok(hasError(apply(w, [cmd('body.edit', { id: e.id, set })]).diagnostics), `${e.kind} ${p}`);
    }
  for (const extra of [
    { pulsar: {} },
    { star: 5 },
    { star: [] },
    { star: null },
    { zzz: 1 },
    { star: { phase: 'сверхгигант' } },
  ]) {
    const r = apply(w, [cmd('body.add', { ...sun([0, 9, 0]), ...extra })]);
    assert.ok(hasError(r.diagnostics), JSON.stringify(extra));
  }
});
test('§4.2 −0 не попадает в мир через поля компонентов', () => {
  const w = zoo(),
    bad = [];
  for (const [id, part, field] of [
    ['b0002', 'climate', 'node'],
    ['b0003', 'pulsar', 'tilt'],
    ['b0005', 'galaxy', 'gas'],
    ['b0007', 'dwarf', 'age'],
  ]) {
    const r = apply(w, [cmd('body.edit', { id, set: { [part]: { [field]: -0 } } })]);
    if (!hasError(r.diagnostics) && Object.is(r.world.entities.find(e => e.id === id)[part][field], -0))
      bad.push(`${part}.${field}`);
  }
  assert.deepEqual(bad, []);
});
test('§16.2 испорченные компоненты в файле: отказ, а не исключение и не частичный мир', () => {
  const w = zoo(),
    base = clone(worldFile(w)),
    accepted = [];
  const file = change => {
    const f = clone(base);
    change(f.world);
    try {
      f.worldHash = physicalHash(f.world);
    } catch {
      /* хеш негодного мира может не считаться */
    }
    return JSON.stringify(seal(f));
  };
  assert.equal(readFile(file(() => {})).kind, 'universe');
  const put = (i, part, field, v) => q => {
      q.entities[i][part][field] = v;
    },
    cases = {
      'нет компонента': q => {
        delete q.entities[1].climate;
      },
      'компонент — строка': q => {
        q.entities[0].star = 'x';
      },
      'компонент — null': q => {
        q.entities[4].galaxy = null;
      },
      'чужой компонент': q => {
        q.entities[0].climate = clone(q.entities[1].climate);
      },
      'лишнее поле': put(0, 'star', 'lie', 1),
      'нет поля': q => {
        delete q.entities[2].pulsar.period;
      },
      'период 0': put(2, 'pulsar', 'period', 0),
      'теплоёмкость 0': put(1, 'climate', 'capacity', 0),
      'температура строкой': put(1, 'climate', 'north', '300'),
      'топливо отрицательно': put(0, 'star', 'fuel', -1),
      'газ больше массы': put(3, 'quasar', 'gas', 11),
      'масса галактики ≠ сумме': q => {
        q.entities[4].m = 100;
      },
      'phase неизвестна': put(0, 'star', 'phase', 'x'),
      'encounters — объект': q => {
        q.encounters = {};
      },
      'encounters с чужим телом': q => {
        q.encounters = [{ a: 'b0001', b: 'b0099', since: 0, held: 0, cloud: null, gas: 0, closest: 1 }];
      },
      'instruments: вид': q => {
        q.instruments = [
          { id: 'i001', kind: 'ухо', name: 'x', body: null, x: [0, 0, 0], threshold: 0, log: [], passed: [] },
        ];
      },
      'instruments: точка': q => {
        q.instruments = [
          { id: 'i001', kind: 'gravity', name: 'x', body: null, x: [0, 'a', 0], threshold: 0, log: [], passed: [] },
        ];
      },
      'signals: null': q => {
        q.signals = [null];
      },
      'trace — массив': q => {
        q.trace = [];
      },
      'params: лишний': q => {
        q.params.lie = 1;
      },
      'params: нет theta': q => {
        delete q.params.theta;
      },
      'params: method': q => {
        q.params.method = 'магия';
      },
    };
  for (const [why, change] of Object.entries(cases)) {
    const r = readFile(file(change));
    if (r.kind !== null) {
      let fate = 'принят';
      try {
        fate += `, прогон ${run(r.world, 50).ok ? 'идёт' : 'остановлен'}`;
      } catch (e) {
        fate += `, прогон падает: ${e.message}`;
      }
      accepted.push(`${why}: ${fate}`);
    }
  }
  assert.deepEqual(accepted, []);
});
test('§4.2 удаление участников посреди встречи галактик и правка галактики в ноль', () => {
  let w = build(galaxiesConfig({ speed: 3, impact: 1, gas: 0.3, count: 0 }));
  while (!w.encounters.length && w.tick < 900) w = run(w, 10).world;
  w = run(w, 50).world;
  assert.equal(w.encounters.length, 1, 'встреча идёт');
  const cloud = w.entities.find(e => e.kind === 'cloud');
  assert.ok(cloud, 'сдутый газ уже есть');
  for (const [kind, payload] of [
    ['body.remove', { id: cloud.id }],
    ['body.remove', { id: 'b0001' }],
    ['body.edit', { id: 'b0001', set: { galaxy: { gas: 0 } } }],
    ['body.edit', { id: 'b0001', set: { kind: 'blackhole' } }],
    ['body.edit', { id: cloud.id, set: { kind: 'body', r: 0 } }],
    ['body.edit', { id: 'b0001', set: { x: [500, 0, 0] } }],
  ]) {
    const a = act(w, kind, payload),
      m = totals(a).mass,
      r = run(a, 900),
      what = JSON.stringify(payload);
    assert.ok(r.ok, `${what}: ${JSON.stringify(r.world.halted)}`);
    near(totals(r.world).mass, m, 1e-9, what);
    opens(r.world, what);
    assert.equal(r.world.encounters.length, 0, what);
  }
  for (const set of [{ galaxy: { stars: 0, gas: 0, halo: 0, core: 0 } }, { m: 0 }])
    assert.ok(hasError(apply(w, [cmd('body.edit', { id: 'b0001', set }, { tick: w.tick })]).diagnostics));
});
test('§7.4 огромные и крошечные параметры: отказ при вводе, исправный счёт или остановка с причиной, но не исключение', () => {
  for (const key of ['nova', 'cloud', 'merger', 'binary', 'flyby', 'cluster']) {
    const w = build({ ...light(key), bodies: light(key).bodies.slice(0, 10) });
    for (const name of Object.keys(w.params))
      for (const value of [NaN, null, '1', -1, 0, 1e-12, 1e6, 1e12, 1e300]) {
        const r = apply(w, [cmd('param.set', { name, value })]);
        if (hasError(r.diagnostics)) continue;
        assert.equal(typeof value, typeof w.params[name], `${name} = ${value}`);
        const z = run(r.world, 30);
        if (!z.ok) assert.ok(z.world.halted.code && z.world.halted.message);
        else {
          assert.ok(finite(z.world.entities), `${key} ${name} = ${value}`);
          opens(z.world, `${key} ${name} = ${value}`);
        }
      }
  }
});
test('§4.2 смена вида тела туда и обратно: компоненты не тянутся, масса та же', () => {
  let w = makeWorld([sun([0, 0, 0], 2), body([5, 0, 0], [0, 0, 0], 0.1)]);
  for (const kind of [
    'planet',
    'moon',
    'whitedwarf',
    'neutronstar',
    'blackhole',
    'quasar',
    'cloud',
    'halo',
    'galaxy',
    'body',
    'star',
  ]) {
    const r = apply(w, [cmd('body.edit', { id: 'b0001', set: { kind } })]);
    assert.ok(!hasError(r.diagnostics), `${kind}: ${JSON.stringify(r.diagnostics)}`);
    w = r.world;
    const e = w.entities[0];
    assert.equal(e.kind, kind);
    if (kind !== 'galaxy') near(e.m - 2, w.ledger.external.mass, 1e-12, `масса ${kind}`);
    else near(w.ledger.external.mass, totals(w).mass - 2.1, 1e-12, 'масса частей по умолчанию записана как внесённая');
    assert.deepEqual(
      Object.keys(e).filter(k => Object.values(PARTS).includes(k)),
      PARTS[kind === 'moon' ? 'planet' : kind] ? [PARTS[kind === 'moon' ? 'planet' : kind]] : []
    );
    assert.ok(run(w, 5).ok);
    opens(w, kind);
  }
});
test('§6.2 заморозка каждого промежуточного мира при всех включённых законах', () => {
  let w = deepFreeze(zoo());
  w = deepFreeze(act(w, 'instrument.add', { kind: 'optical', body: 'b0002' }));
  for (let i = 0; i < 30; i++) {
    const r = step(w);
    assert.ok(r.ok);
    w = deepFreeze(r.world);
  }
});
test('§4.2 вид и массу галактики можно сменить одной правкой', () => {
  const w = zoo(),
    r = apply(w, [cmd('body.edit', { id: 'b0005', set: { kind: 'body', m: 1 } })]);
  assert.ok(!hasError(r.diagnostics), JSON.stringify(r.diagnostics));
  assert.equal(r.world.entities[4].m, 1);
});

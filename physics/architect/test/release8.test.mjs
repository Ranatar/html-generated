// Новое в 0.8: приливный обмен, погоня, коллективы поверх других моделей, закон от состояния, камеры.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash, quantities } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { step, run } from '../src/core/step.js';
import { galaxiesConfig, SCENARIOS } from '../src/scenarios/catalog.js';
import { huntConfig } from '../dev/controls.mjs';
import { elements } from '../src/systems/orbit.js';
import { checkWorld, readFile, worldFile, experimentFile } from '../src/io/files.js';
import { createTimeline } from '../src/history/timeline.js';
import { AXES, MODELS, checkAxes, nearest } from '../src/observation/axes.js';
import { createCamera } from '../src/view/camera.js';
import { runTrial } from '../src/scenarios/editor.js';
import { startOf } from '../src/scenarios/begin.js';
import { hashOf } from '../src/core/canon.js';

const make = c => {
  const r = createWorld(c);
  assert.ok(r.world, JSON.stringify(r.diagnostics));
  return r.world;
};
const near = (a, b, eps, why) => assert.ok(Math.abs(a - b) <= eps, `${why}: ${a} и ${b}`);
const meet = (params, more = {}) => {
  const c = galaxiesConfig({ speed: 3, impact: 1.5, count: 0, ...more });
  return make({ ...c, params: { ...c.params, ...params } });
};

test('§6.3 прилив при пролёте: галактики расходятся, обменявшись звёздами и газом; масса, импульс, момент целы', () => {
  const big = w => {
    const c = galaxiesConfig({ speed: 3, impact: 1.5, count: 0 });
    return make({
      ...c,
      params: { ...c.params, ...w },
      bodies: c.bodies.map((b, i) => ({ ...b, galaxy: { ...b.galaxy, stars: 1 + 2 * i } })),
    });
  };
  const w = big({ galaxyTide: 0.3 }),
    still = big({ galaxyTide: 0 }),
    a = run(w, 1500),
    b = run(still, 1500),
    e = a.events.find(x => x.kind === 'galaxy.flyby'),
    q0 = quantities(w),
    q1 = quantities(a.world);
  assert.ok(e, 'пролёт');
  assert.ok(e.facts.tide[0] > 0 && e.facts.tide[1] > 0);
  const stars = x => x.entities.filter(g => g.galaxy).map(g => g.galaxy.stars),
    s0 = stars(w),
    s1 = stars(a.world);
  near(s1[0] + s1[1], s0[0] + s0[1], 1e-12, 'звёзды');
  assert.ok(Math.abs(s1[0] - s0[0]) > 1e-4);
  assert.deepEqual(stars(b.world), s0);
  assert.equal(b.events.find(x => x.kind === 'galaxy.flyby').facts.tide, undefined);
  near(q1.mass, q0.mass, 1e-10, 'масса');
  q0.momentum.forEach((c, i) => near(q1.momentum[i], c, 1e-9, 'импульс'));
  q0.angular.forEach((c, i) => near(q1.angular[i], c, 1e-8, 'момент'));
  assert.deepEqual(checkWorld(a.world), []);
});
test('§6.3 прилив: порядок галактик в паре не важен, равные меняются поровну', () => {
  const e = run(meet({ galaxyTide: 0.3 }), 1500).events.find(x => x.kind === 'galaxy.flyby');
  near(e.facts.tide[0], e.facts.tide[1], 1e-9, 'поровну');
});
test('§14 файл до 0.8: галактики без обмена идут по-старому', () => {
  const w = run(meet({ galaxyTide: 0 }), 50).world,
    { galaxyTide, ...params } = w.params,
    old = { ...w, engine: '0.7.0', params },
    { contentHash, createdAt, ...file } = worldFile(old);
  assert.equal(galaxyTide, 0);
  const r = readFile(JSON.stringify({ ...file, contentHash: hashOf(file) }));
  assert.equal(r.kind, 'universe', JSON.stringify(r.diagnostics));
  assert.ok(r.moved);
  assert.equal(r.world.params.galaxyTide, 0);
});

const say = (w, kind, payload) => {
  const r = apply(w, [{ id: kind + w.applied.length, tick: w.tick, seq: w.applied.length + 1, kind, payload }]);
  assert.equal(r.accepted.length, 1, JSON.stringify(r.diagnostics));
  return r.world;
};
function hunt(params, delay = 70) {
  let w = say(step(make(huntConfig(params))).world, 'group.order', {
    id: 'g0001',
    deed: 'migrate',
    args: { to: 'b0004', share: 0.5 },
  });
  w = run(w, delay - w.tick).world;
  w = say(w, 'probe.intercept', { id: 'q0001', by: 'g0002' });
  const r = run(w, 1200);
  return r.events.filter(e => /^probe/.test(e.kind) && (e.facts.probe === 'q0001' || e.facts.prey === 'q0001'));
}
test('§6.3 погоня: быстрый догоняет, медленный опаздывает, без запаса хода возвращается', () => {
  const fast = hunt({ chaseSpeed: 2 }),
    slow = hunt({ chaseSpeed: 1 }),
    dry = hunt({ chaseSpeed: 1.2, probeRange: 24 });
  assert.deepEqual(
    fast.map(e => e.kind),
    ['probe.caught', 'probe.arrived']
  );
  assert.equal(fast[1].facts.body, 'b0003');
  assert.equal(fast[1].facts.joined, 'g0002');
  assert.deepEqual(slow.map(e => e.kind).sort(), ['probe.arrived', 'probe.missed']);
  assert.equal(slow.find(e => e.kind === 'probe.arrived').facts.body, 'b0004');
  assert.ok(dry.length);
  const time = v => hunt({ chaseSpeed: v }).find(e => e.kind === 'probe.caught').facts.took;
  assert.ok(time(3) < time(2));
});

test('§8.4 материализм и слабая эмерджентность: распознавание групп ничего не меняет в мире', () => {
  const c = SCENARIOS.observatories.config(),
    on = run(make({ ...c, params: { ...c.params, groupWatch: 'on', watchAt: 0.05, watchTime: 0.5 } }), 1000),
    off = run(make(c), 1000);
  assert.ok(on.events.some(e => e.kind === 'group.noticed'));
  assert.deepEqual(on.world.watch.groups[0].members, ['g0001', 'g0002']);
  assert.equal(physicalHash({ ...on.world, params: {} }), physicalHash({ ...off.world, params: {} }));
  assert.deepEqual(checkWorld(on.world), []);
  assert.ok(
    checkWorld({
      ...on.world,
      watch: { ...on.world.watch, groups: [{ id: 'k0009', members: ['g0001'], born: 0, memory: 1 }] },
    }).length
  );
});
test('§8.3 детектор поверх информационной и процессуальной сети: коллективы названы, сами сети те же', () => {
  const net = {
    information: {
      nodes: Array.from({ length: 6 }, (_, i) => ({ bits: i % 2 ? '01' : '10', rule: 'copy' })),
      links: [[1, 2], [3, 4], [5, 6]].map(([a, b]) => ({ a: `n000${a}`, b: `n000${b}` })),
    },
    process: {
      nodes: [{}, {}, {}, {}],
      links: [
        { a: 'n0001', b: 'n0002' },
        { a: 'n0002', b: 'n0003' },
      ],
    },
  };
  for (const [paradigm, q] of Object.entries(net)) {
    const go = detector =>
        run(make({ profile: 'event.network.v1', seed: 'd', params: { paradigm, detector }, net: q }), 200),
      on = go('on'),
      off = go('off');
    assert.ok(
      on.events.some(e => e.kind === 'group.noticed'),
      paradigm
    );
    assert.equal(off.world.net.watch, undefined);
    assert.equal(physicalHash({ ...on.world, params: {} }), physicalHash({ ...off.world, params: {} }), paradigm);
    assert.ok(
      on.world.net.watch.groups.every(g => g.members.length === (paradigm === 'information' ? 2 : 3)),
      paradigm
    );
    assert.equal(readFile(JSON.stringify(worldFile(on.world))).kind, 'universe');
    const later = run(readFile(JSON.stringify(worldFile(on.world))).world, 40).world;
    assert.deepEqual(later.net.watch, run(on.world, 40).world.net.watch);
  }
});

test('§8.2 каждое значение осей времени, законов, взаимодействия и пространства есть хотя бы у одной рабочей модели, и мир у неё открывается', () => {
  for (const k of ['time', 'laws', 'solver', 'space', 'causation', 'cosmology'])
    for (const o of Object.keys(AXES[k].options))
      assert.ok(
        Object.values(MODELS).some(m => m.axes[k] === o),
        `${k}: ${o}`
      );
  for (const [k, m] of Object.entries(MODELS)) {
    assert.deepEqual(
      checkAxes(m.axes).filter(d => d.severity === 'error'),
      [],
      k
    );
    if (m.open === 'world') assert.ok(createWorld(SCENARIOS[m.scenario].config()).world, k);
  }
  assert.equal(nearest(MODELS.domains.axes)[0].key, 'domains');
  const w = run(make(SCENARIOS.multiverse.config()), 60).world;
  assert.ok(
    new Set(w.cosmos.domains.map(d => (d.world.tick * d.world.step.num) / d.world.step.den)).size > 1,
    'часы областей идут по-разному'
  );
});
test('§8.2 закон от состояния: холодная комета летит свободно, тёплая теряет энергию', () => {
  const { laws, ...free } = SCENARIOS.comet.config(),
    w = make({ ...free, laws }),
    a = x => elements(x.entities[0], x.entities[1], 1).energy,
    e0 = a(w);
  let x = w,
    cold = true;
  while (x.tick < 3000) {
    const before = a(x),
      T = x.entities[1].climate,
      hot = (T.north + T.south) / 2 > 290;
    x = step(x).world;
    if (!hot) near(a(x), before, 1e-7, 'холодная');
    else {
      cold = false;
      assert.ok(a(x) < before);
    }
  }
  assert.ok(!cold && a(x) < e0);
});

test('§13.3 три камеры: орбитальная вращает вокруг цели, свободная — осматривается на месте и летит', () => {
  const cam = createCamera();
  cam.size(800, 600);
  cam.reset(1);
  const eye = () => {
      const s = cam.state,
        k = Math.sin(s.phi);
      return [
        s.target[0] + s.distance * k * Math.cos(s.theta),
        s.target[1] + s.distance * k * Math.sin(s.theta),
        s.target[2] + s.distance * Math.cos(s.phi),
      ];
    },
    same = (a, b) => a.every((c, i) => Math.abs(c - b[i]) < 1e-9);
  const t0 = [...cam.state.target],
    e0 = eye();
  cam.rotate(50, 20);
  assert.deepEqual(cam.state.target, t0);
  assert.ok(!same(eye(), e0));
  cam.fly(true);
  const e1 = eye();
  cam.rotate(80, -30);
  assert.ok(same(eye(), e1), 'глаз на месте');
  assert.ok(!same(cam.state.target, t0));
  const p = cam.project(cam.state.target);
  near(p.x, 400, 1e-6, 'цель в середине');
  const d = cam.state.distance;
  cam.zoom(0.5);
  assert.equal(cam.state.distance, d);
  assert.ok(!same(eye(), e1));
  cam.reset(1);
  assert.equal(cam.state.fly, false);
});
test('§11.4 сценарий из мира, открытого с такта 300: проба играется с него же', () => {
  const w = run(make(SCENARIOS.orbit.config()), 300).world,
    goal = {
      label: 'Подождать',
      combine: 'all',
      done: [{ type: 'interval', metric: 'distance', op: '>=', value: 0, hold: 0.5 }],
      fail: [],
      hints: [],
    },
    s = { title: 'Из файла', text: '', config: startOf(w), goal, trials: { success: { ticks: 600, steps: [] } } },
    r = runTrial(s, 'success');
  assert.equal(r.status, 'done', JSON.stringify(r));
  assert.ok(r.tick > 300);
  const tl = createTimeline(createWorld(SCENARIOS.orbit.config()).world);
  assert.ok(experimentFile(tl));
});
test('§14 файл до 0.8 с вложенным миром: новых параметров нет и внутри, оба мира открываются', () => {
  const w = run(make(SCENARIOS.nested.config()), 60).world,
    NEW = ['galaxyTide', 'chaseSpeed', 'groupWatch', 'watchAt', 'watchTime', 'watchFlow'],
    past = v =>
      Array.isArray(v)
        ? v.map(past)
        : v && typeof v === 'object'
          ? Object.fromEntries(
              Object.entries(v).map(([k, x]) => [
                k,
                k === 'params' ? Object.fromEntries(Object.entries(x).filter(([n]) => !NEW.includes(n))) : past(x),
              ])
            )
          : v;
  const r = readFile(JSON.stringify(worldFile(past(w))));
  assert.equal(r.kind, 'universe', JSON.stringify(r.diagnostics));
  assert.ok(r.world.nested.sims[0].world.params.chaseSpeed > 0);
  assert.ok(run(r.world, 20).ok);
});

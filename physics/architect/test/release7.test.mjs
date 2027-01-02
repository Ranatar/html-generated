// Новое в 0.7: перехват, настройка приборов, цели субъектов, вторая сцена, точки, перенос стадий, возмущения.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHost } from '../src/runtime/host.js';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { step } from '../src/core/step.js';
import { SCENARIOS, pairConfig } from '../src/scenarios/catalog.js';
import { MIND_GOALS, goalHolds } from '../src/systems/minds.js';
import { createStorage } from '../src/io/storage.js';
import { readLegacy } from '../src/io/legacy1.js';
import { readFile, worldFile } from '../src/io/files.js';
import { hostOrbit } from '../src/systems/orbit.js';
import { timeline } from '../src/laws/cosmology.js';
import { defaultsOf } from '../src/laws/params.js';

const make = c => {
  const r = createWorld(c);
  assert.ok(r.world, JSON.stringify(r.diagnostics));
  return r.world;
};
let n = 0;
const cmd = (w, kind, payload) => apply(w, [{ id: 'k' + ++n, tick: w.tick, seq: 1, kind, payload }]),
  done = (w, kind, payload) => {
    const r = cmd(w, kind, payload);
    assert.equal(r.diagnostics.length, 0, JSON.stringify(r.diagnostics));
    return r.world;
  };
const go = (w, k) => {
  const events = [];
  for (let i = 0; i < k; i++) {
    const r = step(w);
    assert.ok(r.ok, JSON.stringify(r.diagnostics));
    w = r.world;
    events.push(...r.events);
  }
  return { w, events };
};
const sane = w => {
  const r = readFile(JSON.stringify(worldFile(w)));
  assert.equal(r.kind, 'universe', JSON.stringify(r.diagnostics));
  assert.equal(physicalHash(r.world), physicalHash(w));
};
function start(config) {
  const out = [],
    h = createHost({ post: m => out.push(structuredClone(m)), now: () => performance.now() });
  let k = 0;
  const ask = (type, q = {}) => {
    const req = ++k;
    h.handle({ type, req, ...q });
    return out.find(m => m.type === 'reply' && m.req === req);
  };
  if (config) assert.ok(ask('new', { config }).ok);
  return { ask, frame: () => h.frame() };
}

const KNOW = ['writing', 'power', 'optics', 'physics', 'flight'];
test('§6.3 зонд: перехват — ловец догоняет, груз достаётся перехватившей группе, запуск оплачен', () => {
  const c = SCENARIOS.lastlight.config();
  delete c.rules;
  let w = make(c);
  const planets = w.entities.filter(b => b.climate).map(b => b.id);
  assert.ok(planets.length >= 2);
  for (const g of [...w.society.groups]) w = done(w, 'group.remove', { id: g.id });
  w = done(w, 'group.add', { body: planets[0], name: 'Отправитель', people: 100, energy: 100, tech: KNOW });
  w = done(w, 'group.add', { body: planets[0], name: 'Ловец', people: 100, energy: 100, tech: KNOW });
  const [a, b] = w.society.groups.slice(-2).map(g => g.id);
  w = done(w, 'group.order', { id: a, deed: 'migrate', args: { to: planets[1], share: 0.5 } });
  let t = 0;
  while (!w.society.probes.length && t++ < 200) w = go(w, 1).w;
  const q = w.society.probes[0];
  assert.ok(q, 'корабль вышел');
  w = go(w, 5).w;
  const energy = w.society.groups.find(g => g.id === b).energy;
  w = done(w, 'probe.intercept', { id: q.id, by: b });
  assert.equal(w.society.groups.find(g => g.id === b).energy, energy - 5);
  sane(w);
  assert.equal(cmd(w, 'probe.intercept', { id: q.id, by: b }).diagnostics[0].code, 'probe.chased');
  const ship = w.society.probes.find(x => x.cargo.kind === 'catch');
  assert.equal(ship.target, q.id);
  assert.equal(w.society.probes[0].target, planets[1], 'до встречи корабль летит куда летел');
  const r = go(w, 400),
    caught = r.events.find(e => e.kind === 'probe.caught'),
    got = r.events.find(e => e.kind === 'probe.arrived');
  assert.ok(caught && caught.time < got.time);
  assert.equal(caught.facts.was, planets[1]);
  assert.ok(got);
  assert.equal(got.facts.joined, b);
  assert.equal(got.facts.people, q.cargo.people);
  assert.equal(cmd(w, 'probe.intercept', { id: 'q9999', by: b }).diagnostics[0].code, 'probe.missing');
  assert.equal(done(w, 'probe.remove', { id: q.id }).society.probes.length, w.society.probes.length - 1);
});
test('§10.1 прибор: калибровка умножает показание, дальность отсекает далёкое, неисправный молчит и помнит срок', () => {
  const run = sets => {
    let w = make(SCENARIOS.merger.config());
    for (const [id, set] of sets) w = done(w, 'instrument.edit', { id, set });
    for (let i = 0; i < 6000 && !w.instruments.every(q => q.passed.length || q.log.length); i++) w = go(w, 1).w;
    return w;
  };
  const plain = run([]),
    id = plain.instruments[0].id,
    heard = plain.instruments[0].log[0];
  assert.ok(heard);
  const gain = run([[id, { gain: 2 }]]);
  assert.ok(Math.abs(gain.instruments[0].log[0].value - 2 * heard.value) < 1e-12);
  assert.equal(gain.instruments[0].log[0].gain, 2);
  sane(gain);
  assert.equal(run([[id, { range: heard.distance / 2 }]]).instruments[0].log.length, 0);
  const dead = run([[id, { broken: true }]]);
  assert.equal(dead.instruments[0].log.length, 0);
  assert.deepEqual(dead.instruments[0].downs, [[0, null]]);
  const back = done(dead, 'instrument.edit', { id, set: { broken: false } });
  assert.ok(back.instruments[0].downs[0][1] > 0);
  sane(back);
  for (const set of [{}, { gain: 0 }, { range: -1 }, { broken: 'да' }, { x: 1 }, null])
    assert.ok(cmd(plain, 'instrument.edit', { id, set }).diagnostics.length, JSON.stringify(set));
});
test('§9.3 цель субъекта проверяется по составу и памяти, переживает файл и распад', () => {
  let w = make(SCENARIOS.splitmind.config());
  const s = w.minds.subjects[0];
  for (const goal of Object.keys(MIND_GOALS)) {
    w = done(w, 'mind.goal', { subject: s.id, goal });
    assert.equal(goalHolds(w.minds.subjects[0]), goal !== 'grow');
    sane(w);
  }
  w = done(w, 'mind.goal', { subject: s.id, goal: 'whole' });
  for (const q of w.minds.links) w = done(w, 'mind.link', { a: q.a, b: q.b, strength: 0 });
  w = go(w, 400).w;
  const heirs = w.minds.subjects.filter(x => x.parents.includes(s.id));
  assert.ok(heirs.length > 1);
  assert.ok(heirs.every(x => x.goal?.kind === 'whole' && !goalHolds(x)));
  sane(w);
  assert.ok(
    done(w, 'mind.goal', { subject: heirs[0].id, goal: null }).minds.subjects.every(
      x => x.id !== heirs[0].id || x.goal === undefined
    )
  );
  assert.ok(cmd(w, 'mind.goal', { subject: w.minds.subjects[0].id, goal: 'слава' }).diagnostics.length);
});
test('§13.1 вторая сцена: другая ветвь в тот же момент; открытая ветвь не меняется; закрытой роли отказано', () => {
  const s = start(pairConfig());
  s.ask('step', { n: 100 });
  s.ask('fork', { tick: 0, name: 'Копия', commands: [{ kind: 'param.set', payload: { name: 'G', value: 2 } }] });
  s.ask('step', { n: 60 });
  const now = s.frame(),
    r = s.ask('peek', { branch: 'main', tick: 60 });
  assert.ok(r.ok);
  assert.equal(r.frame.tick, 60);
  assert.equal(r.frame.branch, 'main');
  assert.equal(r.frame.params.G, 1);
  assert.equal(s.frame().branch, now.branch);
  assert.equal(s.frame().tick, now.tick);
  assert.equal(r.frame.events, undefined);
  assert.deepEqual(now.branches[1].edits, [{ what: 'param', id: 'G', value: 2 }]);
  assert.equal(s.ask('peek', { branch: 'нет', tick: 1 }).ok, false);
  const h = start(SCENARIOS.hidden.config());
  for (const q of ['peek', 'translate', 'events'])
    assert.ok(!h.ask(q, { branch: 'main', tick: 0, to: 'planetary.v1' }).ok, q);
});
test('§14.4 две вкладки: чужая запись не затирается, копия ложится рядом; ручные точки живут отдельно', async () => {
  const m = new Map(),
    backend = {
      get: async k => m.get(k),
      set: async (k, v) => {
        m.set(k, v);
      },
      del: async k => {
        m.delete(k);
      },
    },
    a = createStorage(backend),
    b = createStorage(backend);
  await a.list();
  await b.list();
  assert.ok((await a.save('мир А', { title: 'А' })).ok);
  await b.list();
  const no = await b.save('мир Б', { title: 'Б' });
  assert.equal(no.reason, 'conflict', 'просмотр списка вопроса не снимает');
  assert.ok((await b.save('мир Б', { title: 'Б' }, { beside: true })).ok);
  assert.deepEqual(
    (await a.list()).map(s => s.title),
    ['Б', 'А']
  );
  assert.ok((await a.keep('точка', { title: 'Т' })).ok);
  for (let i = 0; i < 5; i++) await b.save('ещё ' + i, { title: String(i) });
  const [p] = await a.points();
  assert.equal(await a.load(p), 'точка');
  await a.drop(p.key);
  assert.deepEqual(await a.points(), []);
  m.set('points', 'мусор');
  assert.deepEqual(await a.points(), []);
});
test('§14.3 п. 5: неизвестная стадия названа, и её сопоставляет игрок', () => {
  const data = {
      version: '1.0',
      objects: [{ type: 'star', position: [0, 0, 0], mass: 2, evolutionStage: 'nova-ish', fuelRemaining: 0.1 }],
    },
    r = readLegacy(data);
  assert.deepEqual(r.report.stages, ['nova-ish']);
  assert.equal(r.config.bodies[0].star.phase, undefined);
  const g = readLegacy(data, { stages: { 'nova-ish': 'giant' } });
  assert.deepEqual(g.report.stages, []);
  assert.equal(g.config.bodies[0].star.phase, 'giant');
  assert.equal(readLegacy(data, { stages: { toString: 'giant' } }).report.stages.length, 1);
});
test('§14.3 п. 7: мир только для просмотра не меняется и не идёт', () => {
  const s = start(pairConfig());
  const t = JSON.stringify(worldFile(make(pairConfig())));
  assert.ok(s.ask('inspect', { text: t }).ok);
  assert.ok(s.ask('commit', { readonly: true }).ok);
  for (const [k, q] of [
    ['step', { n: 1 }],
    ['play', { on: true }],
    ['command', { kind: 'param.set', payload: { name: 'G', value: 2 } }],
  ])
    assert.equal(s.ask(k, q).diagnostics[0].code, 'world.readonly', k);
  assert.equal(s.frame().tick, 0);
});
test('§11.4 возмущения планет: у одинокой пары полуось постоянна, рядом с Юпитером — гуляет', () => {
  const swing = (w, id) => {
      let lo = Infinity,
        hi = 0;
      for (let i = 0; i < 40; i++) {
        w = go(w, 25).w;
        const a = hostOrbit(
          w.entities,
          w.entities.find(b => b.id === id),
          w.params.G
        ).axis;
        lo = Math.min(lo, a);
        hi = Math.max(hi, a);
      }
      return (hi - lo) / lo;
    },
    c = SCENARIOS.solar.config(),
    all = swing(make(c), 'b0005'),
    alone = swing(make({ ...c, bodies: [c.bodies[0], c.bodies[4]] }), 'b0002');
  assert.ok(alone < 1e-5, String(alone));
  assert.ok(all > 10 * alone, `${all} против ${alone}`);
});
test('§7.1 последовательность фаз: инфляция, горячая фаза, ускорение — в таком порядке и без пропусков', () => {
  const list = timeline(
    {
      ...defaultsOf('cosmic.v1'),
      expansion: 'inflation',
      inflExit: 'shares',
      inflN: 2,
      inflH: 6,
      hubble: 0.5,
      omegaM: 0.3,
      omegaR: 0.1,
    },
    12
  );
  assert.deepEqual(
    list.map(q => q.phase),
    ['inflation', 'hot', 'accelerated']
  );
  assert.equal(list[0].from, 0);
  assert.equal(list[2].to, 12);
  assert.equal(list[0].to, list[1].from);
});

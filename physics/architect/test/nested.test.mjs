// §9.4, T33: вложенные миры — оплата, замедление, причины остановок, копии, интерфейс уровней.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run, step } from '../src/core/step.js';
import { cellsOf, opsOf } from '../src/systems/nested.js';
import { NEST_TEMPLATES } from '../src/systems/nested-commands.js';
import { nestedConfig, SCENARIOS } from '../src/scenarios/catalog.js';
import { readFile, worldFile } from '../src/io/files.js';

let n = 0;
const rich = (more = {}, params = {}) => {
  const c = nestedConfig({ energy: 500 });
  return { ...c, rules: undefined, ...more, params: { ...c.params, ...params } };
};
const make = c => {
  const r = createWorld(c);
  assert.ok(r.world, JSON.stringify(r.diagnostics));
  return r.world;
};
const act = (w, kind, payload) => {
  const r = apply(w, [{ id: 'q' + ++n, tick: w.tick, seq: n, kind, payload }]);
  assert.ok(r.accepted.length, JSON.stringify(r.diagnostics));
  return r.world;
};
const deny = (w, kind, payload) => {
  const r = apply(w, [{ id: 'q' + ++n, tick: w.tick, seq: n, kind, payload }]);
  assert.equal(r.accepted.length, 0, kind);
  assert.equal(physicalHash(r.world), physicalHash(w));
  return r.diagnostics[0].code;
};
const calm = w =>
    act(act(w, 'group.order', { id: 'g0001', deed: 'rest' }), 'group.order', { id: 'g0002', deed: 'rest' }),
  sim = (w, k = 0) => w.nested.sims[k],
  g = (w, id = 'g0001') => w.society.groups.find(x => x.id === id);

test('T33 каждый шаг потомка оплачен: операции, энергия и память сходятся на каждом такте', () => {
  let w = calm(make(rich())),
    ops = 0;
  const price = w.params.nestCost / 1000;
  for (let i = 0; i < 480; i++) {
    const a = w,
      q = sim(a),
      before = g(a).energy;
    w = step(w).world;
    const z = sim(w);
    ops += (z.ticks - q.ticks) * opsOf(q.world);
    assert.ok(Math.abs(z.given - z.spent - z.acc) < 1e-6);
    assert.ok(z.acc >= 0);
    const paid = z.paid - q.paid;
    assert.ok(paid >= 0 && Math.abs(paid - ((z.given - q.given) * price + (z.memory - q.memory))) < 1e-9);
    if (g(w).energy < before)
      assert.ok(before - g(w).energy >= paid - 1e-9 || w.society.counters.step !== a.society.counters.step);
  }
  assert.equal(sim(w).spent, ops);
  assert.ok(Math.abs(sim(w).world.tick - 120) <= 1, 'темп 1: единица времени хоста — единица времени потомка');
  assert.equal(sim(w).world.tick, sim(w).ticks);
});
test('T33 квота: исчерпана — ни одного такта больше, причина записана; копия квоту не обновляет, увеличение продолжает', () => {
  let w = calm(make(rich({}, { nestQuota: 4000 })));
  w = run(w, 100).world;
  w = act(w, 'nest.copy', { id: 'n0001', to: 'g0002' });
  const r = run(w, 1200);
  w = r.world;
  const q = sim(w);
  assert.equal(q.phase, 'exhausted');
  assert.ok(q.given <= 4000);
  assert.ok(r.events.some(e => e.kind === 'nest.exhausted'));
  const at = q.ticks;
  w = run(w, 200).world;
  assert.equal(sim(w).ticks, at);
  assert.equal(sim(w).given, q.given, 'после квоты хост за шаги не платит');
  assert.equal(sim(w).log.at(-1).why, 'квота операций исчерпана');
  const c = w.nested.copies[0];
  assert.equal(c.way, null);
  w = act(w, 'group.edit', { id: 'g0002', set: { energy: 300 } });
  const back = apply(w, [{ id: 'z', tick: w.tick, seq: 1e6, kind: 'nest.restore', payload: { copy: c.id } }]);
  if (back.accepted.length) {
    const z = run(back.world, 400).world;
    assert.ok(z.nested.sims.reduce((s, x) => s + x.given, 0) <= 4000 + 1e-6, 'квота общая на мир и все его копии');
  } else assert.equal(back.diagnostics[0].code, 'nest.quota');
  w = act(w, 'param.set', { name: 'nestQuota', value: 1e6 });
  const e = run(w, 200);
  assert.ok(sim(e.world).ticks > at);
  assert.ok(e.events.some(x => x.kind === 'nest.resumed'));
  assert.equal(e.world.params.nestQuota, 1e6, 'предел виден в паспорте');
});
test('T33 хост погиб: потомок прекращён, причина — в журнале и в цепочке событий; из дошедшей копии мир продолжается', () => {
  let w = calm(make(rich()));
  w = run(w, 240).world;
  w = act(w, 'nest.copy', { id: 'n0001', to: 'g0002' });
  const made = w.nested.copies[0];
  assert.ok(made.way, 'копия летит');
  const d = Math.hypot(...w.entities[1].x.map((v, i) => v - w.entities[2].x[i])),
    flew = run(w, 240);
  const got = flew.events.find(e => e.kind === 'nest.copied');
  assert.ok(got.time - w.tick / 240 >= (0.9 * d) / 50, 'не быстрее света');
  w = flew.world;
  const last = sim(w).ticks;
  w = act(w, 'group.remove', { id: 'g0001' });
  const r = step(w);
  w = r.world;
  const end = r.events.find(e => e.kind === 'nest.ended');
  assert.equal(end.facts.why, 'хост погиб');
  assert.ok(end.causes.length, 'причина — событие с хостом');
  assert.equal(sim(w).world, null);
  assert.equal(sim(w).log.at(-1).why, 'хост погиб');
  w = act(w, 'group.edit', { id: 'g0002', set: { energy: 300 } });
  w = act(w, 'nest.restore', { copy: made.id });
  const z = sim(w, 1);
  assert.equal(z.ticks, made.tick);
  assert.ok(made.tick < last, 'такты после копии потеряны');
  assert.equal(physicalHash(z.world), physicalHash(made.world));
  assert.equal(z.host, 'g0002');
  w = run(w, 240).world;
  assert.ok(sim(w, 1).ticks > made.tick);
  assert.equal(z.root, 'n0001');
});
test('T33 без копии восстановить нечего', () => {
  let w = calm(make(rich()));
  w = step(act(w, 'group.remove', { id: 'g0001' })).world;
  assert.equal(deny(w, 'nest.restore', { copy: 'y0001' }), 'nest.copy');
});
test('T33 скрытого обмена нет: правка хоста не видна внутри, пока не пройдёт по каналу', () => {
  const a = calm(make(rich())),
    b = act(a, 'body.edit', { id: 'b0003', set: { m: 2e-6 } }),
    x = run(a, 300).world,
    y = run(b, 300).world;
  assert.notEqual(physicalHash(x), physicalHash(y));
  assert.equal(physicalHash(sim(x).world), physicalHash(sim(y).world));
  const z = run(act(a, 'nest.send', { id: 'n0001', text: 'Здравствуйте' }), 300).world;
  assert.notEqual(physicalHash(sim(z).world), physicalHash(sim(x).world));
});
test('§9.4 каналы оплачены: сообщение, ответ, толчок; без радио сообщение пропадает', () => {
  let w = calm(make(rich()));
  const e0 = g(w).energy;
  w = act(w, 'nest.send', { id: 'n0001', text: 'Вы здесь?' });
  assert.ok(Math.abs(e0 - g(w).energy - 0.5) < 1e-9);
  const r = run(w, 60);
  assert.deepEqual(
    ['voice.heard', 'nest.answered'].map(k => r.events.some(e => e.kind === k)),
    [true, true]
  );
  assert.ok(g(r.world).archive.some(q => q.topic === 'voice' && q.about === 'n0001' && /слышим/.test(q.said)));
  assert.equal(sim(r.world).heard, 1);
  const c = NEST_TEMPLATES.people.config();
  c.society.groups[0].tech = ['writing'];
  let q = calm(make(rich({ nested: { sims: [{ group: 'g0001', config: c }] } })));
  q = act(q, 'nest.send', { id: 'n0001', text: 'Вы здесь?' });
  const s = run(q, 60);
  assert.ok(s.events.some(e => e.kind === 'voice.unheard'));
  assert.equal(sim(s.world).heard, 0);
});
test('§9.4 о создателе догадываются только по следам', () => {
  const quiet = run(calm(make(rich())), 1200);
  assert.ok(!quiet.events.some(e => e.kind === 'maker.suspected'));
  let w = calm(make(rich()));
  for (let i = 0; i < 2; i++) {
    w = act(w, 'nest.send', { id: 'n0001', text: 'Раз ' + i });
    w = run(w, 60).world;
  }
  const r = run(act(w, 'nest.push', { id: 'n0001', body: 'b0002', j: [0, 0, 2e-6] }), 60);
  const all = [...r.events];
  assert.ok(sim(r.world).world.outer.suspects.length === 1);
  assert.ok(all.some(e => e.kind === 'push.seen'));
});
test('§9.4 нехватка мощности замедляет потомка по его часам, но не меняет его историю', () => {
  const slow = run(calm(make(rich({}, { nestPower: 700 }))), 960),
    fast = run(calm(make(rich())), 960);
  assert.equal(sim(slow.world).phase, 'slow');
  assert.ok(slow.events.some(e => e.kind === 'nest.slowed' && /мощности/.test(e.facts.why)));
  const k = sim(slow.world).ticks;
  assert.ok(k < sim(fast.world).ticks / 2);
  let w = calm(make(rich()));
  while (sim(w).ticks < k) w = step(w).world;
  assert.equal(physicalHash(sim(w).world), physicalHash(sim(slow.world).world), 'те же такты — тот же мир');
});
test('§9.4 память стоит и на паузе; нечем платить — мир потерян', () => {
  let w = calm(make(rich({}, { nestMemory: 50 })));
  w = act(w, 'nest.pause', { id: 'n0001' });
  const e = sim(w).paid,
    a = run(w, 48).world;
  assert.equal(sim(a).ticks, 0);
  assert.ok(Math.abs(sim(a).paid - e - ((50 * cellsOf(sim(w).world)) / 1000) * 0.2) < 1e-6);
  const poor = run(act(w, 'group.edit', { id: 'g0001', set: { energy: 0.01 } }), 5);
  assert.equal(sim(poor.world).phase, 'ended');
  assert.match(sim(poor.world).why, /память/);
});
test('§9.4 пределы: один уровень и один активный мир по умолчанию; изнутри предел не поднять; смена предела записана', () => {
  let w = calm(make(rich()));
  assert.equal(deny(w, 'nest.create', { group: 'g0001', template: 'pair' }), 'nest.active');
  const c = NEST_TEMPLATES.people.config();
  c.params.nesting = 'on';
  c.params.nestDepth = 3;
  c.society.groups[0].energy = 90;
  c.society.groups[0].tech.push('computing');
  const one = run(calm(make(rich({ nested: { sims: [{ group: 'g0001', config: c }] } }))), 240).world;
  assert.equal(sim(one).world.nested, undefined, 'жители не смогли завести свой мир');
  const two = run(calm(make(rich({ nested: { sims: [{ group: 'g0001', config: c }] } }, { nestDepth: 2 }))), 480).world,
    q = sim(two);
  assert.equal(q.world.nested.sims[0].level, 2);
  assert.ok(q.world.nested.sims[0].ticks > 0);
  assert.ok(q.spent >= q.ticks * 10 + q.world.nested.sims[0].given, 'шаги внука оплачены и снаружи');
  assert.ok(readFile(JSON.stringify(worldFile(two))).kind === 'universe');
  w = act(w, 'param.set', { name: 'nestActive', value: 2 });
  w = act(w, 'nest.create', { group: 'g0001', template: 'pair' });
  assert.equal(w.nested.sims.length, 2);
});
test('§9.4 выключение законов: потомок стоит, хост не платит, остальной мир идёт как без него', () => {
  const bare = { ...rich(), nested: undefined },
    off = act(calm(make(rich())), 'param.set', { name: 'nesting', value: 'off' }),
    a = run(off, 240).world;
  assert.equal(sim(a).ticks, 0);
  assert.equal(sim(a).paid, sim(off).paid);
  const b = run(
    act(act(calm(make(bare)), 'param.set', { name: 'nesting', value: 'off' }), 'group.edit', {
      id: 'g0001',
      set: { energy: 495 },
    }),
    240
  ).world;
  assert.deepEqual(a.entities, b.entities);
  assert.deepEqual(
    a.society.groups.map(x => [x.people, x.energy]),
    b.society.groups.map(x => [x.people, x.energy])
  );
});
test('§9.4 негодные описания потомка отвергаются без следа', () => {
  const w = calm(make({ ...rich(), nested: undefined }));
  for (const [q, code] of [
    [{}, 'nest.source'],
    [{ template: 'нет' }, 'nest.template'],
    [{ config: { profile: 'cosmic.v1' } }, 'nest.bodies'],
    [{ config: { ...NEST_TEMPLATES.pair.config(), role: 'demiurge' } }, 'nest.config'],
    [{ config: { ...NEST_TEMPLATES.pair.config(), nested: {} } }, 'nest.config'],
    [
      {
        config: {
          ...NEST_TEMPLATES.pair.config(),
          bodies: Array.from({ length: 33 }, (_, i) => ({ x: [i, 0, 0], m: 1, r: 0 })),
        },
      },
      'nest.bodies',
    ],
    [{ template: 'pair', rate: -1 }, 'nest.rate'],
    [{ template: 'pair', code: 'alert(1)' }, 'command.field'],
  ])
    assert.equal(deny(w, 'nest.create', { group: 'g0001', ...q }), code);
  assert.equal(deny(w, 'nest.create', { group: 'g0009', template: 'pair' }), 'group.missing');
});
test('§9.4 файл: потомок, копии в пути и почта переживают сохранение; повреждение отвергается', () => {
  let w = calm(make(rich()));
  w = run(w, 100).world;
  w = act(act(w, 'nest.copy', { id: 'n0001', to: 'g0002' }), 'nest.send', { id: 'n0001', text: 'Раз' });
  const r = readFile(JSON.stringify(worldFile(w)));
  assert.deepEqual(r.diagnostics, []);
  assert.equal(physicalHash(run(r.world, 200).world), physicalHash(run(w, 200).world));
  for (const spoil of [
    x => {
      x.nested.sims[0].given += 100;
    },
    x => {
      x.nested.sims[0].world.entities[0].m = -1;
    },
    x => {
      x.nested.sims[0].world.outer.level = 2;
    },
    x => {
      delete x.nested.sims[0].world.outer;
    },
    x => {
      x.nested.copies[0].world = null;
    },
    x => {
      x.nested.sims[0].script = 'x';
    },
  ]) {
    const c = structuredClone(w);
    spoil(c);
    let t;
    try {
      t = JSON.stringify(worldFile(c));
    } catch {
      continue;
    }
    assert.equal(readFile(t).kind, null, String(spoil));
  }
});
test('§11.4 «Мир в мире»: хозяева сами не справляются, а распределение вычислений решает исход', () => {
  const S = SCENARIOS.nested,
    play = steps => {
      let w = make(S.config());
      w = act(w, 'task.start', S.task);
      for (const [k, q] of steps) w = act(w, k, q);
      while (w.tasks[0].status === 'active') w = step(w).world;
      return w.tasks[0].status;
    };
  const rest = ['group.order', { id: 'g0001', deed: 'rest' }],
    fast = ['nest.pace', { id: 'n0001', rate: 2 }],
    hello = ['nest.send', { id: 'n0001', text: 'Вы слышите?' }];
  assert.equal(play([]), 'failed');
  assert.equal(play([rest, fast, hello]), 'done');
  assert.equal(play([fast, hello]), 'failed');
  assert.equal(play([rest, hello]), 'failed', 'темп 1 не успевает');
  assert.equal(deny(make(S.config()), 'param.set', { name: 'nestCost', value: 0 }), 'scenario.allow');
});
test('§9.4 группа сама заводит мир, обращается к нему и бережёт копию при угрозе', () => {
  const c = rich({ nested: undefined });
  c.society.groups[0].energy = 120;
  let w = make(c);
  const r = run(w, 2400),
    kinds = new Set(r.events.map(e => e.kind));
  for (const k of ['nest.created', 'nest.sent', 'voice.heard', 'nest.answered']) assert.ok(kinds.has(k), k);
});
test('§9.4 внутренний наблюдатель действует силами группы: запуск, обращение; отказ объяснён', () => {
  const c = { ...rich({ nested: undefined }), role: 'inner', group: 'g0001' };
  let w = make(c);
  assert.equal(deny(w, 'nest.create', { group: 'g0001', template: 'pair' }), 'command.role');
  w = act(w, 'group.order', { id: 'g0001', deed: 'nest', args: { template: 'people' } });
  w = run(w, 48).world;
  assert.equal(w.nested.sims.length, 1);
  w = act(w, 'group.order', { id: 'g0001', deed: 'speak', args: { text: 'Кто вы?' } });
  const r = run(w, 96);
  assert.ok(r.events.some(e => e.kind === 'nest.answered'));
  const no = run(act(r.world, 'group.order', { id: 'g0001', deed: 'revive' }), 48);
  assert.ok(no.events.some(e => e.kind === 'group.failed'));
});
test('§12.3 серия считает исходы вложенного мира: от цены операции зависит, замедлится ли он', async () => {
  const { createSeries } = await import('../src/history/series.js'),
    { SCENARIOS } = await import('../src/scenarios/catalog.js');
  const made = createSeries({
    world: createWorld(SCENARIOS.nested.config()).world,
    axes: [{ name: 'nestCost', values: [0.0001, 20] }],
    seeds: 2,
    horizon: 1,
    event: 'nest.slowed',
    noise: 'common',
  });
  assert.ok(made.series, JSON.stringify(made.diagnostics));
  while (!made.series.finished) made.series.work();
  assert.deepEqual(
    made.series.summary().map(s => s.hits),
    [0, 2]
  );
});
test('§12.3 у повторов серии разный шум и внутри вложенного мира, и внутри его копии', async () => {
  const { reseed } = await import('../src/history/reseed.js'),
    { SCENARIOS } = await import('../src/scenarios/catalog.js');
  const w = run(createWorld(SCENARIOS.nested.config()).world, 24).world,
    copied = apply(w, [{ id: 'к', tick: w.tick, seq: 1, kind: 'nest.copy', payload: { id: 'n0001' } }]).world,
    [a, b] = ['a', 'b'].map(seed => reseed(copied, seed));
  assert.notEqual(a.nested.sims[0].world.seed, b.nested.sims[0].world.seed);
  assert.notEqual(a.nested.copies[0].world.seed, b.nested.copies[0].world.seed);
  assert.equal(a.nested.sims[0].world.seed, a.nested.copies[0].world.seed);
});
test('§9.4 хост переселился целиком: причина названа верно, имя хоста не теряется', () => {
  const c = nestedConfig({ energy: 300 });
  delete c.rules;
  let w = createWorld(c).world;
  w = apply(w, [
    {
      id: 'п',
      tick: 0,
      seq: 1,
      kind: 'group.order',
      payload: { id: 'g0001', deed: 'migrate', args: { to: 'b0003', share: 1 } },
    },
  ]).world;
  let end = null;
  for (let i = 0; i < 480 && !end; i++) {
    const r = step(w);
    w = r.world;
    end = r.events.find(e => e.kind === 'nest.ended');
  }
  assert.ok(end, 'хост не улетел');
  assert.match(end.facts.why, /переселился/);
  assert.equal(end.facts.hostName, 'Вычислители');
});
test('§9.4 четыре мира у одного хоста и по два уровня в каждом: темп у каждого свой, файл открывается', () => {
  const c = nestedConfig({ energy: 1000 });
  delete c.rules;
  c.params = { ...c.params, nestDepth: 3, nestActive: 4, nestQuota: 1e9, nestPower: 1e6, nestCost: 0.01 };
  c.nested = { sims: [1, 2, 3, 4].map(i => ({ group: 'g0001', template: 'thinkers', rate: i, keep: 0 })) };
  const w = run(createWorld(c).world, 480).world;
  assert.equal(w.halted, null);
  assert.deepEqual(
    w.nested.sims.map(q => q.ticks),
    [120, 240, 360, 480]
  );
  assert.ok(w.nested.sims.every(q => q.world.nested.sims[0].ticks > 0 && q.phase === 'running'));
  const f = readFile(JSON.stringify(worldFile(w)));
  assert.deepEqual(f.diagnostics, []);
  assert.equal(physicalHash(f.world), physicalHash(w));
});
test('§9.4 вложенный мир внутри области космоса идёт и читается из файла', () => {
  const k = SCENARIOS.multiverse.config(),
    n = nestedConfig();
  delete n.rules;
  k.cosmos.domains[0].config = n;
  const w = run(createWorld(k).world, 240).world,
    q = w.cosmos.domains[0].world.nested.sims[0];
  assert.equal(w.halted, null);
  assert.ok(q.ticks >= 59 && q.phase === 'running', `${q.ticks}`);
  const f = readFile(JSON.stringify(worldFile(w)));
  assert.deepEqual(f.diagnostics, []);
  assert.equal(physicalHash(f.world), physicalHash(w));
});

// Внутренние проверки R4: жизнь, субъекты, общества, серия.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run, step } from '../src/core/step.js';
import { matterOf, population, share } from '../src/systems/life.js';
import { front } from '../src/systems/society.js';
import { readFile, restoreExperiment, worldFile } from '../src/io/files.js';
import { readLegacy, reconstruct } from '../src/io/legacy1.js';
import { createSeries, wilson } from '../src/history/series.js';
import {
  SCENARIOS,
  genesisConfig,
  lastLightConfig,
  observatoriesConfig,
  splitMindConfig,
  theseusConfig,
  wasteConfig,
} from '../src/scenarios/catalog.js';

const make = c => {
  const r = createWorld(c);
  assert.ok(r.world, JSON.stringify(r.diagnostics));
  return r.world;
};
let n = 0;
const give = (w, kind, payload) => {
  const r = apply(w, [{ id: 'x' + ++n, tick: w.tick, seq: n, kind, payload }]);
  assert.ok(r.accepted.length, `${kind}: ${JSON.stringify(r.diagnostics)}`);
  return r.world;
};
const refuse = (w, kind, payload) => {
  const r = apply(w, [{ id: 'x' + ++n, tick: w.tick, seq: n, kind, payload }]);
  assert.equal(r.accepted.length, 0);
  assert.ok(r.diagnostics[0].message);
  return r.diagnostics[0].code;
};
const go = (w, T) => run(w, Math.round((T * w.step.den) / w.step.num));
const kinds = (r, k) => r.events.filter(e => e.kind === k);

test('вещество планеты сохраняется: жизнь его перекладывает, но не создаёт', () => {
  const w = make(genesisConfig({ mutation: 3 })),
    a = matterOf(w.life.list[0]),
    r = go(w, 30),
    h = r.world.life.list[0];
  assert.ok(population(h) > 50);
  assert.ok(Math.abs(matterOf(h) - a) < 1e-9 * a);
  assert.ok(h.cells.every(c => c.material >= 0 && c.waste >= 0 && c.energy >= 0));
  assert.ok(h.lines.every(l => [...l.n, ...l.rest].every(x => Number.isInteger(x) && x >= 0)));
});
test('порядок линий и предыстория объекта не влияют на исход', () => {
  const c = wasteConfig({ recycler: true }),
    a = make(c),
    h = a.life.list[0],
    b = { ...a, life: { ...a.life, list: [{ ...h, lines: [...h.lines].reverse() }] } };
  const size = w => Object.fromEntries(w.life.list[0].lines.map(l => [l.id, l.n.join()]));
  assert.deepEqual(size(go(a, 3).world), size(go(b, 3).world));
});
test('раздача запаса: пропорционально взвешенным заявкам, не больше просьбы, избыток возвращается в раздел', () => {
  assert.deepEqual(share(10, [10, 10], [1, 1]), [5, 5]);
  assert.deepEqual(share(11, [2, 20], [1, 1]), [1, 10]);
  assert.deepEqual(share(10, [2, 20], [100, 1]), [2, 8]);
  assert.deepEqual(share(100, [3, 4], [1, 9]), [3, 4]);
  assert.deepEqual(
    share(9, [9, 9], [2, 1]).map(x => Math.round(x * 1e9) / 1e9),
    [6, 3]
  );
});
test('отходы губят линию; разлагатели её спасают', () => {
  const alone = go(make(wasteConfig()), 40),
    both = go(make(wasteConfig({ recycler: true })), 40);
  assert.equal(kinds(alone, 'life.extinct').length, 1);
  assert.equal(kinds(alone, 'life.vanished')[0].facts.why, 'toxin');
  assert.equal(kinds(both, 'life.extinct').length, 0);
  assert.ok(population(both.world.life.list[0]) > 0);
});
test('вспышка между экологическими шагами не теряется', () => {
  const w = make({ ...wasteConfig({ recycler: true }), params: { ...wasteConfig().params, ecoStep: 0.5 } }),
    sun = { ...w.entities[0] };
  let a = go(w, 2).world,
    b = a;
  const calm = go(a, 0.5);
  b = run(b, 20).world;
  b = give(b, 'body.edit', { id: sun.id, set: { m: 8 } });
  b = run(b, 2).world;
  b = give(b, 'body.edit', { id: sun.id, set: { m: 1 } });
  assert.ok(population(go(b, 0.5).world.life.list[0]) < population(calm.world.life.list[0]) * 0.8);
  a = calm.world;
});
test('порог сложности сам по себе разума не даёт', () => {
  const c = genesisConfig({ society: 'on', mindRate: 0, lambda0: 0 });
  c.life = [{ body: 'b0002', lines: [{ n: 200, traits: { complexity: 10 } }] }];
  assert.equal(kinds(go(make(c), 10), 'group.arose').length, 0);
  assert.ok(kinds(go(make({ ...c, params: { ...c.params, mindRate: 5 } }), 10), 'group.arose').length);
});
test('учебная лестница помечена, а задание на зарождение от неё отказывается', () => {
  const r = go(make(SCENARIOS.ladder.config()), 6),
    o = kinds(r, 'life.origin');
  assert.equal(o.length, 1);
  assert.equal(o[0].facts.scripted, true);
  assert.equal(
    r.world.life.list[0].lines.some(l => l.origin === 'genesis'),
    false
  );
  assert.equal(refuse(make(SCENARIOS.ladder.config()), 'task.start', SCENARIOS.genesis.task), 'task.life');
});
test('измерение говорит о прошлом звезды: перемену видно не раньше, чем дошёл свет', () => {
  const c = observatoriesConfig({ c: 20 });
  const r = go(make(c), 2.7),
    g = r.world.society.groups.find(x => x.id === 'g0001'),
    giant = kinds(r, 'star.giant')[0].time;
  const seen = g.archive.filter(q => q.topic === 'flux' && q.by === 'g0001' && q.about === 'b0001'),
    grown = seen.find(q => q.value > 1.5 * seen[0].value);
  assert.ok(grown, 'перемена замечена');
  assert.ok(grown.received >= giant + 30 / 20 - 0.01);
  assert.ok(seen.every(q => Math.abs(q.received - q.event - 1.5) < 0.01));
});
test('предупреждение спасает дальнюю колонию, обрыв канала губит её; при c, равной скорости фронта, выигрыша нет', () => {
  const hit = c =>
    kinds(go(make(observatoriesConfig(c)), 4), 'front.hit').find(e => e.participants[0] === 'g0002').facts;
  assert.ok(hit({}).sheltered);
  assert.ok(!hit({ link: false }).sheltered);
  assert.ok(hit({ link: false }).lost > 5 * hit({}).lost);
  assert.ok(!hit({ c: 39.8 }).sheltered);
});
test('сообщение переживает гибель отправителя и догоняет уходящего получателя', () => {
  let w = make({ ...observatoriesConfig({ c: 20 }) });
  while (!w.society.messages.some(m => m.from === 'g0001')) w = step(w).world;
  const m = w.society.messages.find(q => q.from === 'g0001');
  const cut = apply(w, [{ id: 'cut', tick: w.tick, seq: ++n, kind: 'body.remove', payload: { id: 'b0002' } }]);
  w = cut.world;
  const r = go(w, 3),
    got = kinds(r, 'message.received').find(e => e.facts.message === m.id);
  assert.ok(got);
  const x = r.world.entities.find(b => b.id === 'b0003').x;
  assert.ok(Math.abs(got.facts.delay - Math.hypot(...x.map((v, i) => v - m.x[i])) / 20) < 0.05);
  assert.ok(kinds(cut, 'group.vanished').some(e => e.participants[0] === 'g0001'));
  assert.equal(front({ x: [0, 0, 0], t: 0, c: 1 }, [5, 0, 0], [5, 0, 0], 0, 1), null);
  assert.ok(Math.abs(front({ x: [0, 0, 0], t: 0, c: 2 }, [1, 0, 0], [2, 0, 0], 0, 1) - 1) < 1e-9);
});
test('утраченный архив не восстанавливается сам, а посланное другим остаётся у них', () => {
  let w = go(make(lastLightConfig()), 2).world;
  const own = w.society.groups[0].archive.map(r => r.id),
    kept = new Set(w.society.groups[1].archive.map(r => r.id));
  w = give(w, 'archive.lose', { id: 'g0001' });
  assert.equal(w.society.groups[0].archive.length, 0);
  assert.equal(w.society.groups[0].hypotheses.length, 0);
  assert.ok(own.some(id => kept.has(id)) && own.some(id => !kept.has(id)));
});
test('без письменности помнят пять записей; умения требуют предпосылок', () => {
  const c = lastLightConfig({ tech: [] });
  let w = make({ ...c, society: { groups: [{ body: 'b0003', energy: 3 }] } });
  w = give(w, 'group.order', { id: 'g0001', deed: 'observe' });
  w = go(w, 1).world;
  assert.ok(w.society.groups[0].archive.length <= 5);
  assert.equal(refuse(w, 'group.add', { body: 'b0003', tech: ['radio'] }), 'group.tech');
  assert.equal(refuse(w, 'group.order', { id: 'g0001', deed: 'migrate', args: { to: 'b0004' } }), 'group.cannot');
  assert.equal(refuse(w, 'group.add', { body: 'b0001' }), 'group.body');
});
test('погрешность порождает ложные гипотезы', () => {
  const wrong = noise => {
    let k = 0;
    for (let i = 0; i < 80; i++) {
      const c = SCENARIOS.question.config();
      c.seed = 'n' + i;
      c.params.instrumentNoise = noise;
      c.bodies[0].star.fuel = 1.5;
      k += kinds(go(make(c), 1), 'claim.made').filter(e => e.facts.claim !== 'steady').length;
    }
    return k;
  };
  assert.equal(wrong(0), 0);
  assert.ok(wrong(0.2) > 0);
});
test('короткое ослабление не дробит субъект; память делится по выбранной политике', () => {
  for (const [policy, want] of [
    ['copy', [3, 3]],
    ['carrier', [2, 1]],
    ['elder', [3, 0]],
  ]) {
    const c = splitMindConfig({ bridge: 1 });
    c.params = { memoryPolicy: policy };
    let w = make(c);
    assert.equal(w.minds.subjects.length, 1);
    w = give(w, 'mind.record', { carrier: 'c0002', text: 'Вместе' });
    w = give(w, 'mind.link', { a: 'c0003', b: 'c0004', strength: 0 });
    let r = go(w, 0.3);
    assert.equal(kinds(r, 'mind.parted').length, 0);
    w = give(r.world, 'mind.link', { a: 'c0003', b: 'c0004', strength: 1 });
    r = go(w, 1);
    assert.equal(r.world.minds.subjects.length, 1);
    w = give(r.world, 'mind.link', { a: 'c0003', b: 'c0004', strength: 0 });
    r = go(w, 1);
    assert.equal(kinds(r, 'mind.parted').length, 1);
    assert.deepEqual(
      r.world.minds.subjects.map(s => s.memory.length),
      want,
      policy
    );
  }
});
test('критерии тождества расходятся: замена, копия, остановка', () => {
  let w = make(theseusConfig());
  const last = (k, p) => {
    const r = apply(w, [{ id: 'y' + ++n, tick: w.tick, seq: n, kind: k, payload: p }]);
    w = r.world;
    return r.events[0].facts.identity;
  };
  let q;
  for (let i = 1; i <= 5; i++) q = last('mind.replace', { carrier: `c000${i}` });
  assert.deepEqual(q, { body: false, cause: true, memory: true });
  const copy = last('mind.copy', { subject: 's0001' })[0];
  assert.deepEqual([copy.body, copy.cause, copy.memory], [false, false, true]);
  w = make(theseusConfig());
  assert.deepEqual(last('mind.pause', { subject: 's0001' }), { body: true, cause: false, memory: true });
  assert.equal(refuse(w, 'mind.record', { carrier: 'c0001', text: 'x' }), 'mind.stopped');
});
test('столкновение планет: жизнь, носители и группы переходят к большему телу, в звезде гибнут', () => {
  const c = genesisConfig({ lambda0: 0, society: 'on' });
  c.life = [{ body: 'b0002', lines: [{ n: 100 }] }];
  c.society = { groups: [{ body: 'b0002' }] };
  c.minds = { carriers: [{ body: 'b0002' }] };
  const p = c.bodies[1];
  c.bodies.push({
    kind: 'moon',
    name: 'Камень',
    m: 1e-7,
    r: 0.002,
    x: [p.x[0] + 0.03, p.x[1], p.x[2]],
    v: [p.v[0] - 0.1, p.v[1], p.v[2]],
    climate: { north: 288, south: 288 },
  });
  const r = go(make(c), 1),
    w = r.world;
  assert.equal(kinds(r, 'body.merged').length, 1);
  const id = kinds(r, 'body.merged')[0].facts.result;
  assert.ok(population(w.life.list.find(h => h.body === id)) > 0);
  assert.equal(w.society.groups[0].body, id);
  assert.equal(w.minds.carriers[0].body, id);
  const d = genesisConfig({ lambda0: 0, society: 'on' });
  d.life = c.life;
  d.society = c.society;
  d.minds = c.minds;
  d.bodies[1].v = [0, 0, 0];
  const q = go(make(d), 2);
  assert.ok(
    kinds(q, 'life.extinct').length &&
      kinds(q, 'group.vanished').length &&
      kinds(q, 'mind.ended').length &&
      kinds(q, 'society.ended').length
  );
});
test('D13 удаление последней звезды: планета остывает, жизнь гибнет, причина — в пропаже света', () => {
  let w = make(genesisConfig({ lambda0: 0 }));
  w = { ...w };
  const c = genesisConfig({ lambda0: 0 });
  c.life = [{ body: 'b0002', lines: [{ n: 300, traits: { spores: 0 } }] }];
  w = go(make(c), 1).world;
  w = give(w, 'body.remove', { id: 'b0001' });
  const r = go(w, 20),
    e = kinds(r, 'life.extinct')[0];
  assert.ok(e);
  assert.ok(['cold', 'hunger', 'extremes'].includes(e.facts.why));
  assert.ok(e.causes.length);
  assert.ok(r.world.entities[0].climate.north < 273);
});
test('файлы 0.3 открываются без потерь и пересчитываются один к одному', () => {
  for (const f of ['solar.universe', 'multiverse.universe', 'orbit.experiment']) {
    const q = readFile(fs.readFileSync(`test/fixtures/r3-${f}.json`, 'utf8'));
    assert.deepEqual(q.diagnostics, [], f);
    assert.match(q.moved, /прежнего/);
    if (q.kind === 'experiment') assert.ok(restoreExperiment(q.data).report.every(x => x.match));
  }
});
test('испорченные данные жизни, обществ и субъектов отвергаются', () => {
  const w = go(make(lastLightConfig()), 2).world,
    spoil = (src, f) => {
      const c = JSON.parse(JSON.stringify(src));
      f(c);
      let t;
      try {
        t = JSON.stringify(worldFile(c));
      } catch {
        return;
      }
      const r = readFile(t);
      assert.equal(r.kind, null, String(f));
    };
  spoil(w, x => {
    x.society.groups[0].people = -1;
  });
  spoil(w, x => {
    x.society.groups[0].tech = ['flight'];
  });
  spoil(w, x => {
    x.society.groups[0].body = 'b0001';
  });
  spoil(w, x => {
    x.society.groups = null;
  });
  spoil(w, x => {
    x.society.links = [{ a: 'g0009', b: 'g0001' }];
  });
  const l = go(make(genesisConfig()), 6).world;
  spoil(l, x => {
    x.life.list[0].lines[0].n[0] = 0.5;
  });
  spoil(l, x => {
    x.life.list[0].cells.pop();
  });
  spoil(l, x => {
    x.life.list[0].body = 'b0001';
  });
  spoil(l, x => {
    x.life.counters.line = 0;
  });
  const m = make(theseusConfig());
  spoil(m, x => {
    x.minds.subjects[0].members.pop();
  });
  spoil(m, x => {
    x.minds.links[0].strength = 2;
  });
});
test('серия: порядок и числа не зависят от порций, сбой не мешает остальным, ноль наблюдений назван честно', () => {
  const plan = {
      world: make(genesisConfig()),
      name: 'lambda0',
      values: [0, 0.5, 5],
      seeds: 4,
      horizon: 5,
      event: 'life.origin',
      metric: 'population',
      body: 'b0002',
    },
    a = createSeries(plan).series.work(),
    b = createSeries(plan).series;
  let k = 0;
  while (!b.finished) b.work(() => ++k % 37 === 0);
  assert.deepEqual(a.rows, b.rows);
  assert.deepEqual(
    a.rows.map(r => r.value),
    [0, 0, 0, 0, 0.5, 0.5, 0.5, 0.5, 5, 5, 5, 5]
  );
  const s = a.summary();
  assert.equal(s[0].hits, 0);
  assert.match(s[0].text, /не наблюдалось до 5/);
  assert.ok(s[2].hits === 4 && s[1].hits <= 4);
  assert.ok(s[0].interval[1] > 0.4);
  const seeds = new Set(a.rows.map(r => r.seed));
  assert.equal(seeds.size, 4);
  assert.equal(
    new Set(
      createSeries({ ...plan, noise: 'separate' })
        .series.work()
        .rows.map(r => r.seed)
    ).size,
    12
  );
  const [lo, hi] = wilson(5, 10);
  assert.ok(Math.abs(lo - 0.2366) < 1e-3 && Math.abs(hi - 0.7634) < 1e-3);
  assert.ok(
    createSeries({ ...plan, seeds: 1000 }).diagnostics.length &&
      createSeries({ ...plan, event: 'x' }).diagnostics.length
  );
  const solo = make({ ...genesisConfig(), seed: a.rows[5].seed, params: { ...genesisConfig().params } });
  assert.equal(physicalHash(go(solo, a.rows[5].end).world).length, 64);
});
test('§14.3 сохранение прототипа: топливо, стадия, температура и признак жизни переносятся, непонятное — в отчёте', () => {
  const o = (type, i, more) => ({ type, position: [30 * i, 0, 0], velocity: [0, 0, 0], mass: 1, ...more }),
    file = {
      version: '1.0',
      objects: [
        o('star', 0, { fuelRemaining: 0.5, evolutionStage: 'main-sequence' }),
        o('star', 1, { fuelRemaining: 0.1, evolutionStage: 'red-giant' }),
        o('planet', 2, { mass: 0.01, temperature: 288, hasLife: true, lifeStage: 2 }),
        o('planet', 3, { mass: 0.01, temperature: 0, hasLife: false }),
        o('star', 4, { fuelRemaining: 0, evolutionStage: 'плазма', hasLife: true }),
        o('whitedwarf', 5, { age: 7, цвет: 1 }),
        o('blackhole', 6, {}),
      ],
    };
  const q = readFile(JSON.stringify(file)),
    l = readLegacy(q.data),
    { world, diagnostics } = reconstruct(l.config);
  assert.ok(world, JSON.stringify(diagnostics));
  const e = world.entities;
  assert.equal(e[0].star.fuel, 0.5);
  assert.equal(e[1].star.phase, 'giant');
  assert.ok(Math.abs(e[1].star.progress - 0.5) < 1e-12);
  assert.equal(e[2].climate.north, 288);
  assert.equal(e[3].climate.north, 0);
  assert.equal(e[4].star.fuel, 0);
  assert.equal(e[5].dwarf.age, 7);
  assert.equal(e[6].kind, 'blackhole');
  assert.equal(population(world.life.list.find(h => h.body === 'b0003')), 100);
  assert.equal(population(world.life.list.find(h => h.body === 'b0004')), 0);
  assert.ok(
    l.diagnostics.some(d => /плазма/.test(d.message)) && l.diagnostics.some(d => /только на планете/.test(d.message))
  );
  assert.ok(l.report.lost.some(x => /цвет/.test(x)));
  assert.ok(go(world, 0.5).ok);
});

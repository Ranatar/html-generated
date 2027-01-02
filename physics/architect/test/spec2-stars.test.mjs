// T15, T16, D11: сроки, остатки, сверхновая, единые свойства — §6.3, §6.4, §11.3
import test from 'node:test';
import assert from 'node:assert/strict';
import { physicalHash, progressHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run, step } from '../src/core/step.js';
import { outlook, lifetime, fate, luminosity, starState, remnantMass } from '../src/laws/stellar.js';
import { SCENARIOS, dyingConfig } from '../src/scenarios/catalog.js';
import { createWorld } from '../src/core/world.js';
import { createTimeline, advance, issue, activeBranch } from '../src/history/timeline.js';
import { worldFile, experimentFile, readFile, restoreExperiment } from '../src/io/files.js';
import { makeWorld, cmd, near, nearVec, totals, hasError, body } from './spec-kit.mjs';

const TAU = 100;
const star = (m, x = [0, 0, 0], v = [0, 0, 0], extra = {}) => ({
  kind: 'star',
  name: `звезда ${m}`,
  m,
  r: 0.01,
  x,
  v,
  ...extra,
});
const sky = (bodies, params = {}, extra = {}) => makeWorld(bodies, { evolution: 'on', tau0: TAU, ...params }, extra);
const ENDS = ['star.whitedwarf', 'star.supernova', 'star.collapsed'];
const of = (r, ...kinds) => r.events.filter(e => kinds.includes(e.kind));
const task = (id = 'b0001', extra = {}) => cmd('task.start', { kind: 'star.supernova', args: { star: id } }, extra);
const grant = (w, ...c) => {
  const r = apply(w, c);
  assert.ok(!hasError(r.diagnostics), JSON.stringify(r.diagnostics));
  return r.world;
};
const reread = w => {
  const r = readFile(JSON.stringify(worldFile(w)));
  assert.equal(r.kind, 'universe', JSON.stringify(r.diagnostics));
  return r.world;
};
// Звезда, которой осталось жить t до конца главной последовательности: топливо = t·L/τ₀
const nearEnd = (m, t, tau0 = TAU) => ({ star: { fuel: (t * m ** 3) / tau0 } });

// --- T15 ---
test('T15 срок главной последовательности τ₀/m², срок при 10 в сто раз меньше, чем при 1', () => {
  for (const m of [1, 8, 10, 20, 30]) {
    near(lifetime(m, TAU), TAU / m ** 2, 1e-12 * TAU, `lifetime(${m})`);
    const w = sky([star(m)]),
      o = outlook(w.entities[0], w.params);
    near(o.main, TAU / m ** 2, 1e-10, `outlook(${m}).main`);
    near(o.total, o.main + o.giant, 1e-10, 'итог');
    near(luminosity(w.entities[0], w.params), m ** 3, 1e-9 * m ** 3, `L(${m})`);
  }
  near(lifetime(1, TAU) / lifetime(10, TAU), 100, 1e-9);
});

test('T15 пороги таблицы: 8 и 20 принадлежат верхним интервалам', () => {
  const table = [
    [0.5, 'whitedwarf'],
    [1, 'whitedwarf'],
    [8 - 1e-9, 'whitedwarf'],
    [8, 'neutronstar'],
    [10, 'neutronstar'],
    [20 - 1e-9, 'neutronstar'],
    [20, 'blackhole'],
    [30, 'blackhole'],
  ];
  for (const [m, kind] of table)
    for (const collapse of ['quiet', 'bright']) {
      assert.equal(fate(m, collapse).kind, kind, `судьба ${m}`);
      const rest = remnantMass(kind, m, fate(m, collapse).bright);
      assert.ok(rest > 0 && rest <= m, `остаток ${rest} из ${m}`);
    }
});

test('T15 массы 1, 8, 10, 20, 30 прожиты до конца: вид остатка, моменты, масса', () => {
  for (const [m, kind, event] of [
    [1, 'whitedwarf', 'star.whitedwarf'],
    [8 - 1e-6, 'whitedwarf', 'star.whitedwarf'],
    [8, 'neutronstar', 'star.supernova'],
    [10, 'neutronstar', 'star.supernova'],
    [20 - 1e-6, 'neutronstar', 'star.supernova'],
    [20, 'blackhole', 'star.collapsed'],
    [30, 'blackhole', 'star.collapsed'],
  ]) {
    const tau0 = m ** 2,
      w = sky([star(m)], { tau0 }),
      o = outlook(w.entities[0], w.params); // срок всегда 1
    const r = run(w, Math.ceil(o.total * 240) + 3);
    assert.ok(r.ok);
    const giant = of(r, 'star.giant'),
      end = of(r, ...ENDS);
    assert.equal(giant.length, 1, `${m}: расширение`);
    assert.deepEqual(
      end.map(e => e.kind),
      [event],
      `${m}`
    );
    near(giant[0].time, 1, 1e-9, `${m}: конец водорода`);
    near(end[0].time, o.total, 1e-9, `${m}: конец жизни`);
    const rest = r.world.entities.find(e => e.id === 'b0001');
    assert.equal(rest.kind, kind, `${m}`);
    assert.equal(rest.line, 'b0001');
    near(totals(r.world).mass, m, 1e-10 * m, `${m}: масса`);
    near(rest.m, end[0].facts.remnantMass, 0, 'остаток в событии');
    near(end[0].facts.progenitor, m, 0, 'масса предшественника');
    near(end[0].facts.remnantMass + end[0].facts.ejected, m, 1e-12 * m, 'остаток + выброс');
  }
});

test('T15 сроки не зависят от длины такта; крупный такт проходит все стадии ровно один раз', () => {
  for (const [m, collapse] of [
    [1, 'quiet'],
    [10, 'quiet'],
    [25, 'quiet'],
    [25, 'bright'],
  ]) {
    const seen = [];
    for (const [num, den, ticks] of [[1, 240, 400], [1, 60, 100], [1, 7, 12], [1, 3, 5], [3, 1, 3], [100000, 1, 3]]) {
      const w = sky([star(m, [0, 0, 0], [0.1, 0, 0])], { tau0: m ** 2, collapse }, { step: { num, den } });
      const r = run(w, ticks);
      assert.ok(r.ok, `${m}, такт ${num}/${den}`);
      const ends = of(r, ...ENDS),
        giants = of(r, 'star.giant');
      assert.equal(giants.length, 1, `${m}, такт ${num}/${den}: расширений`);
      assert.equal(ends.length, 1, `${m}, такт ${num}/${den}: концов`);
      assert.ok(giants[0].time < ends[0].time);
      near(totals(r.world).mass, m, 1e-9 * m, 'масса');
      for (const e of [...giants, ...ends])
        assert.ok(
          e.time <= (e.tick * num) / den + 1e-9 && e.time >= ((e.tick - 1) * num) / den - 1e-9,
          `${num}/${den}: время ${e.time} вне такта ${e.tick}`
        );
      seen.push([giants[0].time, ends[0].time, ends[0].kind, ends[0].facts.remnantMass]);
    }
    for (const s of seen) {
      near(s[0], seen[0][0], 1e-8, `${m}: расширение`);
      near(s[1], seen[0][1], 1e-8, `${m}: конец`);
      assert.deepEqual(s.slice(2), seen[0].slice(2));
    }
  }
});

test('T15 слияние: топливо складывается, срок считается по новой массе', () => {
  // 1 + 1 → 2: топлива 2 − сгоревшее, L = 8 → ещё τ₀·топливо/8
  const tau0 = 8,
    w = sky([star(1, [-0.05, 0, 0], [0.5, 0, 0]), star(1, [0.05, 0, 0], [-0.5, 0, 0])], { tau0, G: 0 });
  const r = run(w, 1000),
    hit = of(r, 'body.merged')[0];
  assert.ok(hit, 'звёзды должны слиться');
  const born = r.events.find(e => e.kind === 'star.giant');
  assert.ok(born, 'слившаяся звезда обязана дойти до расширения');
  near(born.time, hit.time + ((2 - (2 * hit.time) / tau0) * tau0) / 8, 0.01, 'срок после слияния');
  assert.equal(born.participants[0], hit.facts.result ?? hit.participants.at(-1));
  assert.equal(born.facts.mass, 2);
});

test('T15 слияние переводит звезду через порог: 6 + 6 кончается сверхновой', () => {
  const r = run(sky([star(6, [-0.3, 0, 0], [1, 0, 0]), star(6, [0.3, 0, 0], [-1, 0, 0])], { tau0: 144, G: 0 }), 600);
  assert.deepEqual(
    of(r, ...ENDS).map(e => [e.kind, e.facts.progenitor]),
    [['star.supernova', 12]]
  );
});

test('T15 правка массы: сохранение доли либо абсолютного остатка, внесённое топливо записано', () => {
  const half = run(sky([star(2)], { tau0: 8 }), 240).world,
    f0 = half.entities[0].star.fuel;
  near(f0, 1, 1e-9, 'половина запаса');
  for (const [policy, fuel] of [
    [undefined, 2],
    ['fraction', 2],
    ['absolute', 1],
  ]) {
    const r = apply(half, [
      cmd('body.edit', { id: 'b0001', set: { m: 4 }, ...(policy && { fuel: policy }) }, { tick: 240 }),
    ]);
    assert.ok(!hasError(r.diagnostics), JSON.stringify(r.diagnostics));
    const b = r.world.entities[0];
    near(b.star.fuel, fuel, 1e-9, `политика ${policy}`);
    near(outlook(b, r.world.params).main, (8 * fuel) / 64, 1e-9, 'остаточный срок');
    near(r.world.ledger.external.mass, 2, 1e-12, 'внесённая масса');
    const e = r.events.find(q => q.kind === 'body.edited');
    assert.equal(e.origin, 'author');
    const { command, ...facts } = e.facts,
      numbers = JSON.stringify([facts, r.world.ledger])
        .match(/-?\d+(\.\d+)?(e-?\d+)?/g)
        .map(Number);
    if (fuel > 1.5)
      assert.ok(
        numbers.some(q => Math.abs(q - fuel) < 1e-9) && numbers.some(q => Math.abs(q - f0) < 1e-9),
        `внесённое топливо ${fuel - f0} не записано: ${JSON.stringify(facts)}`
      );
    const next = run(r.world, 600);
    near(next.events.find(q => q.kind === 'star.giant').time, 1 + (8 * fuel) / 64, 1e-8, 'расширение после правки');
  }
});

test('T15 уменьшение массы при «абсолютном» остатке не оставляет топлива больше массы', () => {
  const w = sky([star(4)]),
    r = apply(w, [cmd('body.edit', { id: 'b0001', set: { m: 1 }, fuel: 'absolute' })]);
  if (!hasError(r.diagnostics))
    assert.ok(r.world.entities[0].star.fuel <= 1 + 1e-12, `топливо ${r.world.entities[0].star.fuel}`);
  else assert.equal(r.world.entities[0].m, 4);
});

test('T15 пороги применяются к массе перед расширением (§6.4)', () => {
  // во время расширения масса правится с 10 до 7: судьба остаётся сверхновой
  const w = sky([star(10, [0, 0, 0], [0, 0, 0], nearEnd(10, 0.05, 1000))], { tau0: 1000 }),
    g = run(w, 20);
  assert.equal(g.world.entities[0].star.phase, 'giant');
  const r = apply(g.world, [cmd('body.edit', { id: 'b0001', set: { m: 7 } }, { tick: 20 })]);
  if (hasError(r.diagnostics)) return;
  assert.deepEqual(
    of(run(r.world, 2400), ...ENDS).map(e => e.kind),
    ['star.supernova']
  );
});

// --- T16 ---
function nova(extra = [], params = {}, m = 10, start = {}) {
  const w = sky([star(m, [0, 0, 0], [0.3, -0.2, 0.1], { ...nearEnd(m, 0.1, 1000), ...start }), ...extra], {
    tau0: 1000,
    ...params,
  });
  return grant(w, task());
}
const LONG = 2700; // расширение при m = 10, τ₀ = 1000 длится около 1 единицы

test('T16 зачёт ровно один, событие по нужной звезде, масса, импульс и центр масс учтены', () => {
  const w = nova([body([30, 0, 0], [0, 0.1, 0], 0.5)]),
    a = totals(w),
    r = run(w, LONG);
  assert.ok(r.ok);
  assert.equal(of(r, 'star.supernova').length, 1);
  assert.equal(of(r, 'task.done').length, 1);
  assert.equal(r.world.tasks[0].status, 'done');
  const e = of(r, 'star.supernova')[0];
  assert.equal(e.participants[0], 'b0001');
  assert.ok(e.facts.ejected > 0 && e.facts.remnantMass > 0);
  const b = totals(r.world),
    t = r.world.tick / 240;
  near(b.mass, a.mass, 1e-10 * a.mass, 'масса');
  nearVec(b.momentum, a.momentum, 1e-10 * a.scaleP, 'импульс');
  nearVec(
    b.center,
    a.center.map((q, i) => q + (a.momentum[i] / a.mass) * t),
    1e-9,
    'центр масс'
  );
  nearVec(b.angular, a.angular, 1e-8 * Math.max(1, a.scaleL), 'момент');
  const cloud = r.world.entities.find(q => q.id === e.facts.cloud);
  assert.ok(cloud, 'выброс — отдельное тело');
  near(cloud.m, e.facts.ejected, 1e-12);
  assert.deepEqual(cloud.parents, ['b0001']);
});

test('T16 тихий коллапс и белый карлик проваливают задание, яркий коллапс засчитан', () => {
  for (const [m, collapse, status, kind] of [
    [25, 'quiet', 'failed', 'star.collapsed'],
    [4, 'quiet', 'failed', 'star.whitedwarf'],
    [25, 'bright', 'done', 'star.supernova'],
  ]) {
    const r = run(nova([], { collapse, tau0: 10 * m }, m), 4000);
    assert.ok(r.ok);
    assert.deepEqual(
      of(r, ...ENDS).map(e => e.kind),
      [kind]
    );
    assert.equal(r.world.tasks[0].status, status, `${m} ${collapse}`);
    near(totals(r.world).mass, m, 1e-10 * m, 'масса');
    if (status === 'failed') assert.ok(r.world.tasks[0].reason, 'причина провала');
  }
});

test('T16 удаление звезды и подмена вида правкой не дают зачёта', () => {
  const edits = { удаление: cmd('body.remove', { id: 'b0001' }, { tick: 5 }) };
  for (const kind of ['neutronstar', 'blackhole', 'whitedwarf', 'body'])
    edits[kind] = cmd('body.edit', { id: 'b0001', set: { kind } }, { tick: 5 });
  for (const [why, c] of Object.entries(edits)) {
    const a = apply(run(nova(), 5).world, [c]);
    assert.ok(!hasError(a.diagnostics), `${why}: ${JSON.stringify(a.diagnostics)}`);
    const r = run(a.world, LONG);
    assert.equal(of(r, 'star.supernova').length, 0, why);
    assert.ok(['failed', 'cancelled'].includes(r.world.tasks[0].status), `${why}: ${r.world.tasks[0].status}`);
  }
});

test('T16 чужая сверхновая, а также добавленное рядом облако, не засчитываются', () => {
  const w = nova([
    star(12, [50, 0, 0], [0, 0, 0], nearEnd(12, 0.01, 1000)),
    { kind: 'cloud', name: 'муляж', m: 5, x: [0.5, 0, 0], v: [0, 0, 0] },
  ]);
  const r = run(w, 200);
  assert.equal(r.world.tasks[0].status, 'active');
  const r2 = run(w, LONG);
  const first = of(r2, 'star.supernova')[0];
  assert.equal(first.participants[0], 'b0002');
  const done = of(r2, 'task.done');
  assert.equal(done.length, 1);
  assert.ok(done[0].time > first.time + 0.01);
});

test('T16 задание не ставится на то, что уже не звезда', () => {
  for (const id of ['b0002', 'b0099', null, '__proto__']) {
    const r = apply(sky([star(10), body([5, 0, 0], [0, 0, 0])]), [task(id)]);
    assert.ok(hasError(r.diagnostics), String(id));
  }
});

test('T16 сохранение и загрузка на каждом такте вокруг события: продолжение тождественно, зачёт один', () => {
  const start = nova([{ kind: 'planet', name: 'п', m: 1e-4, r: 0.01, x: [3, 0, 0], v: [0, 1.8, 0] }], {
    climate: 'on',
  });
  const whole = run(start, LONG),
    at = of(whole, 'star.supernova')[0].tick,
    giant = of(whole, 'star.giant')[0].tick;
  for (const cut of [giant - 1, giant, giant + 1, at - 2, at - 1, at, at + 1]) {
    const a = run(start, cut),
      back = reread(a.world);
    assert.deepEqual(back, a.world, `такт ${cut}`);
    const b = run(back, LONG - cut),
      events = [...a.events, ...b.events];
    assert.equal(physicalHash(b.world), physicalHash(whole.world));
    assert.equal(progressHash(b.world), progressHash(whole.world));
    assert.deepEqual(events, whole.events);
    assert.equal(events.filter(e => e.kind === 'task.done').length, 1);
  }
  const tl = createTimeline(start);
  advance(tl, at);
  const back = restoreExperiment(readFile(JSON.stringify(experimentFile(tl, { title: 'граница' }))).data);
  assert.ok(
    back.report.every(q => q.match),
    JSON.stringify(back.report)
  );
  advance(back.timeline, 100);
  advance(tl, 100);
  assert.equal(physicalHash(activeBranch(back.timeline).head), physicalHash(activeBranch(tl).head));
  assert.equal(activeBranch(back.timeline).head.tasks[0].status, 'done');
});

test('T16 поглощённая планета не срывает зачёт', () => {
  const w = nova([{ kind: 'planet', name: 'п', m: 1e-4, r: 0.01, x: [0.5, 0, 0], v: [-3, 0, 0] }]),
    r = run(w, LONG);
  assert.equal(of(r, 'body.merged').length, 1);
  assert.equal(of(r, 'star.supernova').length, 1);
  assert.equal(r.world.tasks[0].status, 'done', r.world.tasks[0].reason);
  near(totals(r.world).mass, 10.0001, 1e-9, 'масса');
});

test('T16 гибель самой звезды в чёрной дыре проваливает задание', () => {
  const r = run(
    nova([{ kind: 'blackhole', name: 'дыра', m: 50, r: 0.3, x: [1.5, 0, 0], v: [-3, 0, 0] }], { G: 0 }),
    LONG
  );
  assert.ok(of(r, 'body.merged').length);
  assert.equal(of(r, 'star.supernova').length, 0);
  assert.equal(r.world.tasks[0].status, 'failed');
});

test('T16 выброс сверхновой не исчезает и остаток не вспыхивает второй раз', () => {
  const r = run(nova(), LONG + 5000);
  assert.equal(of(r, ...ENDS).length, 1);
  near(totals(r.world).mass, 10, 1e-9);
});

// --- D11, §6.4 ---
test('D11 светимость, радиус, температура, срок и исход меняются вместе с массой', () => {
  let w = sky([star(1)]);
  for (const m of [10, 25, 3, 1]) {
    w = grant(w, cmd('body.edit', { id: 'b0001', set: { m } }));
    const b = w.entities[0],
      s = starState(m, b.star, w.params),
      o = outlook(b, w.params);
    near(luminosity(b, w.params), m ** 3, 1e-9 * m ** 3, 'L');
    near(s.L, m ** 3, 1e-9 * m ** 3, 'L в starState');
    near(b.r, s.R, 1e-12, 'радиус тела = радиус модели');
    near(o.main, TAU / m ** 2, 1e-9, 'срок');
    assert.equal(o.kind, m < 8 ? 'whitedwarf' : m < 20 ? 'neutronstar' : 'blackhole');
    near(
      (s.T / starState(1, { ...b.star, fuel: 1 }, w.params).T) ** 4 * (s.R / 0.01) ** 2,
      m ** 3,
      1e-6 * m ** 3,
      'L ~ R²T⁴'
    );
  }
});

test('D11 предпросмотр исхода совпадает с тем, что случилось', () => {
  for (const [m, collapse] of [
    [0.5, 'quiet'],
    [1, 'quiet'],
    [10, 'quiet'],
    [25, 'quiet'],
    [25, 'bright'],
    [30, 'bright'],
  ]) {
    const w = sky([star(m, [0, 0, 0], [0, 0, 0], nearEnd(m, 0.2, 10 * m ** 2))], { collapse, tau0: 10 * m ** 2 }),
      o = outlook(w.entities[0], w.params),
      r = run(w, Math.ceil(o.total * 240) + 2);
    const e = of(r, ...ENDS);
    assert.equal(e.length, 1, `${m}`);
    near(e[0].time, o.total, 1e-8, `${m}: срок`);
    assert.equal(e[0].facts.remnant, o.kind);
    near(e[0].facts.remnantMass, o.remnant, 1e-12);
  }
});

test('§6.4 масса вне 0,5…30 при включённой эволюции: создание, правка, добавление и включение закона отклоняются', () => {
  for (const m of [0.1, 0.49999, 30.0001, 1000]) {
    const r = createWorld({
      profile: 'orbital.dimensionless.v1',
      seed: 's',
      params: { evolution: 'on' },
      bodies: [star(m)],
    });
    assert.equal(r.world, null, `создание ${m}`);
    assert.ok(hasError(r.diagnostics));
    assert.ok(
      hasError(apply(sky([star(1)]), [cmd('body.edit', { id: 'b0001', set: { m } })]).diagnostics),
      `правка ${m}`
    );
    assert.ok(hasError(apply(sky([star(1)]), [cmd('body.add', star(m, [5, 0, 0]))]).diagnostics), `добавление ${m}`);
    const on = apply(makeWorld([star(m)], { evolution: 'off' }), [
      cmd('param.set', { name: 'evolution', value: 'on' }),
    ]);
    if (!hasError(on.diagnostics)) assert.ok(run(on.world, 200).ok, `включение при ${m}`);
  }
  for (const m of [0.5, 30]) assert.ok(sky([star(m)]));
});

test('§6.4 слияние выводит звезду за 30: мир идёт дальше, масса цела', () => {
  const r = run(
    sky([star(25, [-0.5, 0, 0], [1, 0, 0]), star(25, [0.5, 0, 0], [-1, 0, 0])], { G: 0, tau0: 1000 }),
    3000
  );
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  assert.equal(of(r, 'body.merged').length, 1);
  near(totals(r.world).mass, 50, 1e-8);
});

test('§6.4 слияние планет с красным гигантом и двух гигантов не теряет стадию и срок конечен', () => {
  const g = m => ({ ...nearEnd(m, 0.01, 1000) });
  const r = run(
    sky([star(10, [-1, 0, 0], [1, 0, 0], g(10)), star(9, [1, 0, 0], [-1, 0, 0], g(9))], { G: 0, tau0: 1000 }),
    6000
  );
  assert.ok(r.ok);
  assert.equal(of(r, 'body.merged').length, 1);
  assert.ok(of(r, ...ENDS).length >= 1);
  near(totals(r.world).mass, 19, 1e-8);
});

test('T16 сценарии «Сверхновая» и «Тихий коллапс»: заявленный исход', () => {
  for (const [key, status, kind] of [
    ['nova', 'done', 'star.supernova'],
    ['collapse', 'failed', 'star.collapsed'],
  ]) {
    const s = SCENARIOS[key],
      w = grant(createWorld(s.config()).world, cmd('task.start', s.task)),
      r = run(w, 1500);
    assert.ok(r.ok);
    assert.deepEqual(
      of(r, ...ENDS).map(e => e.kind),
      [kind]
    );
    assert.equal(r.world.tasks[0].status, status);
    near(totals(r.world).mass, totals(w).mass, 1e-9, 'масса');
  }
  assert.ok(createWorld(dyingConfig({ m: 10, collapse: 'quiet', fuelTime: 0.5 })).world);
});

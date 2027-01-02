// Жизнь (R4): T25, §9.2, D13, D07. Ожидания — из плана и контракта, не из поведения модуля.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Ajv from 'ajv';
import { createWorld, physicalHash, progressHash, timeOf } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run, step } from '../src/core/step.js';
import { createTimeline, advance, issue, fork, worldAt, activeBranch } from '../src/history/timeline.js';
import { worldFile, readFile, experimentFile, restoreExperiment } from '../src/io/files.js';
import {
  makeHabitat,
  liveStep,
  sense,
  population,
  aliveIn,
  matterOf,
  share,
  fitness,
  liquid,
  cull,
  TRAITS,
} from '../src/systems/life.js';
import { fluxAt } from '../src/systems/climate.js';
import { genesisConfig, wasteConfig, ladderConfig } from '../src/scenarios/living.js';
import { cmd, clone, seal, near, deepFreeze } from './spec-kit.mjs';

const schema = new Ajv({ strict: false }).compile(
  JSON.parse(fs.readFileSync(new URL('../schemas/universe.schema.json', import.meta.url), 'utf8'))
);
const make = c => {
  const { world, diagnostics } = createWorld(c);
  assert.ok(world, JSON.stringify(diagnostics));
  return world;
};
const planetOf = (north = 288, south = north) => {
  const w = make(genesisConfig());
  const p = w.entities[1];
  return { ...p, climate: { ...p.climate, north, south } };
};
const params = (more = {}) => ({ ...make(genesisConfig()).params, ...more });
const sunny = { total: 1, north: 1, south: 1 };
// Прогон одной среды без планетной механики: свет и температуры заданы снаружи
function drive({ h, planet = planetOf(), p, seed = 's', steps, light = () => sunny, planetAt, on }) {
  const dt = p.ecoStep,
    events = [];
  let n = 100;
  for (let i = 1; i <= steps; i++) {
    const pl = planetAt ? planetAt(i) : planet;
    const r = liveStep(sense(h, pl, dt, light(i)), {
      seed,
      step: i,
      p,
      planet: pl,
      t: i * dt,
      newLine: () => `l${String(++n).padStart(4, '0')}`,
    });
    h = r.habitat;
    events.push(...r.events.map(e => ({ ...e, at: i * dt })));
    if (on && on(h, r, i) === false) break;
  }
  return { h, events };
}
const habitat = (opt = {}, planet = planetOf()) => {
  const h = makeHabitat(planet, { water: 1, ...opt });
  return { ...h, body: planet.id ?? h.body };
};
// Мир с готовыми линиями; возвращает среду
const withLines = (lines, more = {}, opt = {}) => {
  const c = genesisConfig({ lambda0: 0, ...more });
  return make({ ...c, life: [{ body: 'b0002', water: 1, ...opt, lines }] });
};
const kinds = (es, k) => es.filter(e => e.kind === k);
const ids = es => new Set(es.map(e => e.id));

test('T25 ноль любого фактора или λ0 исключает зарождение, при всех остальных наибольших', () => {
  const p = params({ lambda0: 1000, originTime: 0 });
  const cases = {
    'λ0 = 0': { p: { ...p, lambda0: 0 } },
    'нет света': { light: () => ({ total: 0, north: 0, south: 0 }) },
    'нет сырья': { opt: { material: 0 } },
    лёд: { planet: planetOf(200) },
    пар: { planet: planetOf(500) },
    'резкие перепады': { planetAt: i => planetOf(i % 2 ? 200 : 450) },
  };
  for (const originMode of ['random', 'threshold'])
    for (const [name, c] of Object.entries(cases)) {
      for (let s = 0; s < 5; s++) {
        const r = drive({
          h: habitat(c.opt),
          p: { ...(c.p ?? p), originMode },
          steps: 100,
          seed: `z${s}`,
          ...c,
          ...(c.p ? { p: { ...c.p, originMode } } : { p: { ...p, originMode } }),
        });
        assert.equal(kinds(r.events, 'life.origin').length, 0, `${name}, ${originMode}`);
        assert.equal(population(r.h), 0, name);
      }
    }
  for (const originMode of ['random', 'threshold']) {
    const ok = drive({ h: habitat(), p: { ...p, originMode }, steps: 5 });
    assert.ok(kinds(ok.events, 'life.origin').length > 0, 'эталон обязан удаваться');
  }
});

test('T25 полный мир: при λ0 = 0 жизни нет, при λ0 > 0 событие содержит все факторы, λ — их произведение', () => {
  assert.equal(kinds(run(make(genesisConfig({ lambda0: 0 })), 2400).events, 'life.origin').length, 0);
  const r = run(make(genesisConfig({ lambda0: 3 })), 2400),
    e = kinds(r.events, 'life.origin')[0];
  assert.ok(e);
  const f = e.facts;
  for (const k of ['energy', 'material', 'stability', 'medium']) assert.ok(f[k] > 0 && f[k] <= 1, k);
  near(f.rate, 3 * f.energy * f.material * f.stability * f.medium, 1e-9, 'λ');
  assert.ok(f.waited >= 1 - 1e-9 && e.time >= 1 - 1e-9);
  const line = [...r.world.life.list[0].lines, ...r.world.life.list[0].past].find(l => l.id === f.line);
  assert.equal(line.origin, 'genesis');
  assert.equal(line.parent, null);
});

test('T25 зарождение списывает ресурсы: сырьё переходит в тела, сумма постоянна', () => {
  const p = params({ lambda0: 1e6, originTime: 0 }),
    h0 = habitat();
  let before = h0;
  drive({
    h: h0,
    p,
    steps: 3,
    on: (h, r) => {
      if (!r.events.some(e => e.kind === 'life.origin')) return;
      near(matterOf(h), matterOf(h0), 1e-9, 'вещество');
      assert.ok(population(h) > 0);
      assert.ok(h.cells.reduce((s, c) => s + c.material, 0) < before.cells.reduce((s, c) => s + c.material, 0));
      before = h;
    },
  });
});

test('T25 время ожидания при известной λ: экспоненциальное, в одной пригодной ячейке', () => {
  const lam = 1,
    p = params({ lambda0: lam, originTime: 0 }),
    planet = planetOf(288, 150),
    N = 400,
    waits = []; // юг заморожен
  for (let s = 0; s < N; s++) {
    const r = drive({
      h: habitat(),
      planet,
      p,
      seed: `w${s}`,
      steps: 240,
      on: (h, q) => !q.events.some(e => e.kind === 'life.origin'),
    });
    const e = kinds(r.events, 'life.origin')[0];
    waits.push(e ? e.at : Infinity);
  }
  // Дискретный шаг 0,05: P(T > t) = e^{-λt} точно в узлах. Границы — 4σ биномиального.
  for (const t of [0.5, 1, 2]) {
    const q = Math.exp(-lam * t),
      got = waits.filter(x => x > t + 1e-9).length / N;
    near(got, q, 4 * Math.sqrt((q * (1 - q)) / N), `выживание к ${t}`);
  }
});

test('T25 выдержка непрерывная: прерывание условий обнуляет ожидание', () => {
  for (const originMode of ['random', 'threshold']) {
    const p = params({ lambda0: 1000, originTime: 1, originMode });
    // 0,8 времени хорошо, 0,1 — мороз
    const broken = drive({ h: habitat(), p, steps: 360, planetAt: i => planetOf(i % 18 < 16 ? 288 : 180) });
    assert.equal(kinds(broken.events, 'life.origin').length, 0, originMode);
    const whole = drive({ h: habitat(), p, steps: 60 }),
      e = kinds(whole.events, 'life.origin')[0];
    assert.ok(e && e.at >= 1 - 1e-9 && e.at <= 1.1 + 1e-9, `${originMode}: ${e?.at}`);
  }
});

test('T25 режим threshold: без случайности, срок ∫λ dt = 1, зависит только от λ', () => {
  const at = (seed, lambda0) =>
    kinds(run(make(genesisConfig({ seed, lambda0, originMode: 'threshold' })), 1500).events, 'life.origin')[0]?.time;
  const base = at('a', 0.5);
  near(base, 2, 0.11, 'λ = 0,5 → срок 2');
  for (const s of ['b', 'c', 'd']) assert.equal(at(s, 0.5), base);
  near(at('a', 0.25), 4, 0.11, 'λ = 0,25 → срок 4');
});

test('T25 длительная потеря энергии ведёт к вымиранию, короткая — нет; причина восходит к удалению звезды', () => {
  const live = run(withLines([{ n: 60, traits: { spores: 0 } }], { mutation: 0 }), 480).world;
  assert.ok(population(live.life.list[0]) > 0);
  const gone = apply(live, [cmd('body.remove', { id: 'b0001' }, { tick: live.tick })]);
  assert.ok(gone.accepted.length, JSON.stringify(gone.diagnostics));
  const r = run(gone.world, 12000),
    ext = kinds(r.events, 'life.extinct')[0];
  assert.ok(ext, 'без звезды жизнь обязана вымереть');
  assert.equal(population(r.world.life.list[0]), 0);
  assert.ok(ext.time > timeOf(live) + 0.5, 'гибель не мгновенная');
  assert.ok(
    r.world.life.list[0].past.every(l => ['cold', 'hunger', 'age', 'extremes'].includes(l.why)),
    JSON.stringify(r.world.life.list[0].past.map(l => l.why))
  );
  const all = [...gone.events, ...r.events],
    by = new Map(all.map(e => [e.id, e])),
    seen = new Set(),
    stack = [ext];
  while (stack.length) {
    const e = stack.pop();
    if (!e || seen.has(e.id)) continue;
    seen.add(e.id);
    stack.push(...e.causes.map(c => by.get(c)));
  }
  assert.ok(
    [...seen].some(id => by.get(id).kind === 'body.removed'),
    'в предыстории вымирания должно быть удаление звезды'
  );
  assert.equal(kinds(r.events, 'life.origin').length, 0);
  // покой расходует меньше, но не вечен
  const z = apply(run(withLines([{ n: 60 }], { mutation: 0 }), 480).world, [
      cmd('body.remove', { id: 'b0001' }, { tick: 480 }),
    ]).world,
    z1 = run(z, 2400).world,
    z2 = run(z1, 9600).world;
  assert.ok(
    population(z1.life.list[0]) > 0 && z1.life.list[0].lines.every(l => l.n.every(n => n === 0)),
    'в холоде активных нет, покоящиеся ещё есть'
  );
  assert.ok(population(z2.life.list[0]) < population(z1.life.list[0]));
  // короткое затмение 0,15 времени
  const p = params({ lambda0: 0, mutation: 0 }),
    dark = drive({
      h: live.life.list[0],
      p,
      steps: 200,
      light: i => (i > 20 && i < 24 ? { total: 0, north: 0, south: 0 } : sunny),
    });
  assert.ok(population(dark.h) > 0);
});

test('T25 занос извне отличим от зарождения: событие, origin линии, задание', () => {
  let w = make(genesisConfig({ lambda0: 0 }));
  w = apply(w, [cmd('task.start', { kind: 'life.genesis', args: { body: 'b0002', window: 2 } })]).world;
  assert.equal(w.tasks.at(-1).status, 'active');
  const a = apply(w, [cmd('life.implant', { body: 'b0002', n: 50 })]);
  assert.ok(a.accepted.length, JSON.stringify(a.diagnostics));
  const e = kinds(a.events, 'life.implanted');
  assert.equal(e.length, 1);
  assert.equal(e[0].origin, 'author');
  assert.equal(a.world.life.list[0].lines[0].origin, 'implant');
  const r = run(a.world, 3600);
  assert.equal(kinds([...a.events, ...r.events], 'life.origin').length, 0);
  assert.notEqual(r.world.tasks.at(-1).status, 'done', 'занос не засчитывается');
});

test('§11.3 life.genesis: зарождение засчитывается, готовая жизнь до старта не принимается', () => {
  const start = w => apply(w, [cmd('task.start', { kind: 'life.genesis', args: { body: 'b0002', window: 2 } })]);
  const ok = run(start(make(genesisConfig({ lambda0: 3 }))).world, 4800);
  assert.equal(ok.world.tasks.at(-1).status, 'done', JSON.stringify(ok.world.tasks.at(-1)));
  const o = kinds(ok.events, 'life.origin')[0],
    d = kinds(ok.events, 'task.done')[0];
  assert.ok(d.time >= o.time + 2 - 0.01, 'окно выживания должно пройти');
  const alive = start(withLines([{ n: 50 }]));
  const t = alive.world.tasks.at(-1);
  assert.ok(!t || t.status !== 'active', 'область до старта должна быть безжизненной');
  assert.ok(alive.diagnostics.some(q => q.severity === 'error'));
});

test('§9.2 распределение дефицита: пропорционально взвешенным заявкам, не больше заявки, остаток отдаётся другим', () => {
  share(10, [5, 20], [1, 1]).forEach((x, i) => near(x, [2, 8][i], 1e-12));
  share(30, [10, 40], [3, 1]).reduce((s, x) => s + x, 0);
  assert.deepEqual(share(100, [5, 20], [1, 9]), [5, 20]);
  assert.deepEqual(share(0, [5, 20], [1, 1]), [0, 0]);
  let u = 7;
  const rnd = () => (u = (u * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 500; k++) {
    const n = 1 + Math.floor(rnd() * 6),
      asks = Array.from({ length: n }, () => (rnd() < 0.2 ? 0 : rnd() * 20)),
      w = Array.from({ length: n }, () => 0.01 + rnd() * 10),
      pool = rnd() * 40,
      got = share(pool, asks, w),
      sum = got.reduce((s, x) => s + x, 0),
      need = asks.reduce((s, x) => s + x, 0);
    got.forEach((x, i) => assert.ok(x >= 0 && x <= asks[i] + 1e-9, `выдано ${x} на заявку ${asks[i]}`));
    near(sum, Math.min(pool, need), 1e-6, 'раздаётся всё, что есть, и не больше');
    const perm = asks.map((_, i) => i).reverse(),
      back = share(
        pool,
        perm.map(i => asks[i]),
        perm.map(i => w[i])
      );
    perm.forEach((i, j) => near(back[j], got[i], 1e-9, 'порядок заявок'));
  }
});

test('§9.2 исход экологического шага не зависит от порядка линий', () => {
  const w = withLines(
    [
      { n: 200 },
      { n: 150, traits: { eff: 1.5, tOpt: 285 } },
      { n: 60, traits: { guild: 'decomposer' } },
      { n: 40, traits: { guild: 'consumer' } },
      { n: 40, traits: { guild: 'parasite' } },
      { n: 90, cell: 2 },
    ],
    {},
    { material: 150 }
  );
  const h = run(w, 240).world.life.list[0],
    p = params({ lambda0: 0, mutation: 0 });
  assert.ok(h.lines.length >= 4);
  const pl = planetOf(),
    view = q => ({
      cells: q.cells,
      lines: [...q.lines].sort((a, b) => (a.id < b.id ? -1 : 1)),
      past: [...q.past].sort((a, b) => (a.id < b.id ? -1 : 1)),
    });
  let a = h;
  const diff = [],
    round = o => JSON.parse(JSON.stringify(o, (k, v) => (typeof v === 'number' ? Number(v.toFixed(6)) : v)));
  for (let i = 1; i <= 60; i++) {
    const next = q =>
        liveStep(sense(q, pl, 0.05, sunny), { seed: 'o', step: i, p, planet: pl, t: i * 0.05, newLine: () => 'l9999' })
          .habitat,
      x = next(a),
      y = next({ ...a, lines: [...a.lines].reverse() });
    for (const l of round(view(x)).lines) {
      const q = round(view(y)).lines.find(o => o.id === l.id);
      if (JSON.stringify(l) !== JSON.stringify(q)) diff.push(`шаг ${i}, ${l.id}: рождений ${l.births} и ${q?.births}`);
    }
    a = x;
  }
  assert.deepEqual(diff, []);
});

test('§9.2 вещество постоянно на всём пути, запасы не отрицательны, численности целые, без света энергия не растёт', () => {
  for (const c of [
    genesisConfig({ lambda0: 3, mutation: 20 }),
    wasteConfig(),
    wasteConfig({ recycler: true }),
    ladderConfig(),
  ]) {
    let w = make(c);
    const m0 = matterOf(w.life.list[0]);
    for (let i = 0; i < 50; i++) {
      w = run(w, 60).world;
      const h = w.life.list[0];
      near(matterOf(h), m0, 1e-6 * m0, `вещество на ${w.tick}`);
      for (const l of h.lines)
        assert.ok([...l.n, ...l.rest].every(n => Number.isInteger(n) && n >= 0) && aliveIn(l) > 0);
    }
  }
  const h = run(withLines([{ n: 200 }, { n: 30, traits: { guild: 'consumer' } }], { mutation: 0 }), 240).world.life
    .list[0];
  let last = Infinity;
  drive({
    h,
    p: params({ lambda0: 0, mutation: 0 }),
    steps: 100,
    light: () => ({ total: 0, north: 0, south: 0 }),
    on: q => {
      const e = q.cells.reduce((s, c) => s + c.energy, 0);
      assert.ok(e <= last + 1e-9, 'энергия из ничего');
      last = e;
    },
  });
});

test('§9.2 запасы не уходят ниже нуля ни на одном такте, мир читается из файла в любой момент', () => {
  const bad = [];
  for (const [name, c] of Object.entries({ genesis: genesisConfig(), waste: wasteConfig(), ladder: ladderConfig() })) {
    let w = make(c);
    for (let i = 0; i < 2000; i++) {
      w = step(w).world;
      const q = w.life.list[0].cells.find(x => x.energy < 0 || x.material < 0 || x.waste < 0);
      if (q) {
        bad.push([
          name,
          w.tick,
          q.energy,
          q.material,
          q.waste,
          readFile(JSON.stringify(worldFile(w))).diagnostics[0]?.message,
        ]);
        break;
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('§9.2 рождения ограничены сырьём, ёмкостью и энергией; каждое рождение оплачено', () => {
  const p = params({ lambda0: 0, mutation: 0, wasteRate: 0 });
  const none = drive({
    h: run(withLines([{ n: 50 }], { mutation: 0, wasteRate: 0 }, { material: 0 }), 12).world.life.list[0],
    p,
    steps: 1,
  });
  assert.equal(none.h.births, 0, 'без сырья рождений нет');
  const r = drive({
    h: withLines([{ n: 50, traits: { copyM: 2, rate: 100 } }], { mutation: 0 }, { material: 100 }).life.list[0],
    p,
    steps: 100,
  });
  assert.ok(r.h.births > 0);
  for (const q of r.h.cells) assert.ok(q.material >= 0);
  const full = drive({
    h: withLines([{ n: 50, traits: { rate: 100, upkeep: 0.01 } }], { mutation: 0, wasteRate: 0 }, { material: 1e6 })
      .life.list[0],
    p: { ...p, lifeCapacity: 300 },
    steps: 300,
    on: h => assert.ok(population(h) <= 300 * 1.01, `ёмкость превышена: ${population(h)}`),
  });
  assert.ok(population(full.h) > 50);
});

test('§9.2 вымершая линия не возрождается, ID не повторяются, дерево происхождения связно', () => {
  for (const seed of ['r1', 'r2', 'r3']) {
    let w = make(genesisConfig({ lambda0: 3, mutation: 30, seed }));
    const dead = new Set(),
      known = new Set();
    for (let i = 0; i < 200; i++) {
      w = run(w, 12).world;
      const h = w.life.list[0];
      for (const l of h.past) dead.add(l.id);
      for (const l of h.lines) {
        assert.ok(!dead.has(l.id), `линия ${l.id} вернулась`);
        known.add(l.id);
        if (l.origin === 'mutation') assert.ok(l.parent, 'у мутанта есть предок');
        else if (l.origin === 'genesis') assert.equal(l.parent, null);
      }
    }
    assert.ok(known.size > 3);
  }
  const w = apply(run(withLines([{ n: 30 }], { mutation: 0 }), 120).world, []).world;
  const empty = { ...w.life.list[0], lines: [] };
  assert.equal(population(drive({ h: empty, p: params({ lambda0: 0 }), steps: 200 }).h), 0);
});

test('§9.2 вспышка внутри шага не усредняется: при равном среднем свете гибнет больше', () => {
  const w = withLines([{ n: 400, traits: { spores: 0 } }], { mutation: 0 }),
    p = params({ lambda0: 0, mutation: 0 }),
    pl = planetOf();
  const grow = drive({ h: w.life.list[0], p, steps: 60 }).h;
  const go = peaky => {
    let h = grow;
    for (let i = 0; i < 50; i++) {
      const q = peaky ? (i === 7 ? 50 : 0) : 1;
      h = sense(h, pl, p.ecoStep / 50, { total: q, north: q, south: q });
    }
    return liveStep(h, { seed: 'f', step: 999, p, planet: pl, t: 9, newLine: () => 'l9999' });
  };
  const calm = go(false),
    flash = go(true);
  assert.ok(
    population(flash.habitat) < 0.9 * population(calm.habitat),
    `${population(flash.habitat)} против ${population(calm.habitat)}`
  );
  let h = grow;
  for (let i = 0; i < 50; i++) {
    const q = i === 7 ? 5000 : 1;
    h = sense(h, pl, p.ecoStep / 50, { total: q, north: q, south: q });
  }
  const end = liveStep(h, { seed: 'f', step: 999, p, planet: pl, t: 9, newLine: () => 'l9999' });
  assert.ok(
    end.events.some(e => e.kind === 'life.struck' && e.facts.by === 'flash' && e.facts.share === 1),
    'сильная вспышка губит всех, кто её пережить не мог; остаются родившиеся на этом шаге'
  );
});

test('§9.2 отходы: вымирание от собственных отходов, разлагатели его отменяют; воздух меняется', () => {
  const alone = run(make(wasteConfig()), 6000),
    both = run(make(wasteConfig({ recycler: true })), 6000);
  const h = alone.world.life.list[0];
  assert.equal(population(h), 0);
  assert.equal(h.past[0].why, 'toxin');
  assert.ok(kinds(alone.events, 'life.extinct').length === 1);
  assert.ok(population(both.world.life.list[0]) > 0);
  assert.ok(
    h.cells.some(c => c.waste / (1000 * c.area) > 0.3),
    'порог ядовитости превышен'
  );
  const T = airFeedback => {
      const c = wasteConfig();
      return run(make({ ...c, params: { ...c.params, airFeedback } }), 4000).world;
    },
    t = [-0.3, 0, 0.3].map(T);
  assert.ok(
    t[0].entities[1].climate.north < t[1].entities[1].climate.north &&
      t[1].entities[1].climate.north < t[2].entities[1].climate.north,
    'отходы охлаждают или греют по знаку'
  );
  assert.equal(t[1].life.list[0].air, 0);
});

test('§9.2 порог сложности сам разума не даёт: при mindRate = 0 общества нет, при темпе — только случайно', () => {
  const c = (mindRate, seed) => {
    const g = genesisConfig({ lambda0: 0, mutation: 0, mindRate, seed, society: 'on' });
    return make({ ...g, life: [{ body: 'b0002', water: 1, lines: [{ n: 300, traits: { complexity: 20 } }] }] });
  };
  const zero = run(c(0, 'q'), 3600);
  assert.equal(kinds(zero.events, 'group.arose').length, 0);
  assert.ok(zero.world.life.list[0].lines.some(l => l.complexity >= 3));
  assert.equal(zero.world.society?.groups.length ?? 0, 0);
  const times = ['a', 'b', 'c', 'd', 'e', 'f'].map(
    s => kinds(run(c(1, s), 3600).events, 'group.arose')[0]?.time ?? Infinity
  );
  assert.ok(times.some(Number.isFinite), 'возможность открыта');
  assert.ok(new Set(times).size > 1, 'момент не должен быть предопределён');
  assert.ok(
    times.every(t => t > 0.06),
    'переход не мгновенный'
  );
  const low = (() => {
    const g = genesisConfig({ lambda0: 0, mutation: 0, mindRate: 1000, society: 'on' });
    return run(
      make({ ...g, life: [{ body: 'b0002', water: 1, lines: [{ n: 300, traits: { complexity: 2 } }] }] }),
      2400
    );
  })();
  assert.equal(kinds(low.events, 'group.arose').length, 0, 'ниже порога — никогда');
});

test('§9.2 усложнение требует разделения функций', () => {
  const top = divisionTime =>
    Math.max(
      ...['a', 'b', 'c'].map(seed => {
        const g = genesisConfig({ lambda0: 0, mutation: 10, divisionTime, seed });
        let m = 0,
          w = make({
            ...g,
            life: [
              {
                body: 'b0002',
                water: 0.7,
                lines: [
                  { n: 200, traits: { mut: 0.02 } },
                  { n: 60, traits: { guild: 'decomposer', mut: 0.02 } },
                ],
              },
            ],
          });
        for (let i = 0; i < 40; i++) {
          w = run(w, 60).world;
          for (const l of w.life.list[0].lines) m = Math.max(m, l.complexity);
        }
        return m;
      })
    );
  assert.equal(top(1e9), 0);
  assert.ok(top(0) > 0);
});

test('§9.2 учебная лестница помечена: стадии не выдаются за зарождение', () => {
  const r = run(make(ladderConfig()), 2400),
    e = kinds(r.events, 'life.origin');
  for (const q of e) assert.equal(q.facts.scripted, true);
  assert.ok(r.world.life.list[0].past.concat(r.world.life.list[0].lines).some(l => l.origin === 'script'));
  const other = run(make(ladderConfig({ seed: 'другое' })), 2400);
  assert.equal(kinds(other.events, 'life.origin')[0].time, e[0].time, 'расписание не зависит от зерна');
});

test('§9.2 пригодность в [0,1], наибольшая при tOpt, в чужой среде ниже', () => {
  const l = { tOpt: 290, tWidth: 25, medium: 'sea' };
  near(fitness(l, 290, 'sea'), 1, 1e-12);
  assert.ok(fitness(l, 290, 'land') < 1);
  assert.equal(fitness(l, 1000, 'sea'), 0);
  for (let T = 0; T < 600; T += 7) {
    assert.ok(fitness(l, T, 'sea') >= 0 && fitness(l, T, 'sea') <= 1);
    assert.ok(liquid(T) >= 0 && liquid(T) <= 1);
  }
  near(fitness(l, 280, 'sea'), fitness(l, 300, 'sea'), 1e-12);
  assert.equal(liquid(200), 0);
  assert.equal(liquid(290), 1);
  assert.equal(liquid(450), 0);
});

test('§9.2 cull забирает долю, тела остаются в веществе', () => {
  const h = withLines([{ n: 300 }]).life.list[0],
    r = cull(h, 2 / 3),
    q = r.habitat ?? r,
    left = population(q);
  near(left, 100, 25, 'осталась треть');
  near(matterOf(q), matterOf(h), 1e-9, 'вещество');
  assert.equal(population(h), 300, 'вход не изменён');
});

test('D13 поток суммируется по всем звёздам, климат инерционен, удаление последней звезды — стресс и вымирание', () => {
  const star = (x, m) => ({ kind: 'star', name: 'звезда', m, r: 0.01, x, v: [0, 0, 0] });
  const two = make({ ...genesisConfig(), bodies: [star([0, 0, 0], 1), star([3, 0, 0], 2), genesisConfig().bodies[1]] }),
    one = i =>
      make({ ...genesisConfig(), bodies: [[star([0, 0, 0], 1), star([3, 0, 0], 2)][i], genesisConfig().bodies[1]] });
  const settled = w => step(w).world.entities.find(b => b.kind === 'planet').climate.flux,
    f = settled(two);
  near(f, settled(one(0)) + settled(one(1)), 0.01 * f, 'сумма потоков');
  assert.ok(f > 1.5 * Math.max(settled(one(0)), settled(one(1))) * 0.6);
  let w = run(withLines([{ n: 80, traits: { spores: 0 } }], { mutation: 0 }), 240).world;
  const T0 = w.entities.find(b => b.id === 'b0002').climate.north;
  w = apply(w, [cmd('body.remove', { id: 'b0001' }, { tick: w.tick })]).world;
  let last = T0;
  const s1 = step(w).world.entities[0].climate.north;
  assert.ok(T0 - s1 < 0.05 * T0, 'не мгновенно');
  const es = [];
  for (let i = 0; i < 100; i++) {
    const r = run(w, 120);
    w = r.world;
    es.push(...r.events);
    const T = w.entities[0].climate.north;
    assert.ok(T <= last + 1e-9, 'остывание монотонно');
    last = T;
  }
  assert.ok(last < 200);
  assert.equal(w.entities[0].climate.flux, 0);
  assert.ok(kinds(es, 'climate.left').length);
  assert.ok(kinds(es, 'life.extinct').length);
  assert.ok(kinds(es, 'climate.left')[0].time <= kinds(es, 'life.extinct')[0].time);
});

test('D07 смена задания не оставляет проверок: одно активное, прежнее отменено и больше не меняется', () => {
  let w = apply(make(genesisConfig({ lambda0: 3 })), [
    cmd('task.start', { kind: 'life.genesis', args: { body: 'b0002', window: 1 } }),
  ]).world;
  w = run(w, 100).world;
  const a = apply(w, [
    cmd('task.start', { kind: 'orbit.circular', args: { primary: 'b0001', secondary: 'b0002' } }, { tick: w.tick }),
  ]);
  assert.ok(a.accepted.length);
  const first = a.world.tasks[0];
  assert.equal(first.status, 'cancelled');
  const r = run(a.world, 6000);
  assert.deepEqual(r.world.tasks[0], first);
  assert.equal(r.world.tasks.length, 2);
  assert.notEqual(r.world.tasks[1].attempt, first.attempt);
  assert.ok(
    kinds(r.events, 'task.done').every(
      e => e.facts.attempt === undefined || e.facts.attempt === r.world.tasks[1].attempt
    )
  );
});

test('T25 детерминизм: повтор, файл посреди опыта, ветвь, входной мир не меняется', () => {
  const c = () => make(genesisConfig({ lambda0: 3, mutation: 10 })),
    a = run(c(), 3000),
    b = run(c(), 3000);
  assert.equal(physicalHash(a.world), physicalHash(b.world));
  assert.deepEqual(a.events, b.events);
  for (const cuts of [[1, 2, 599], [605, 1201], [287, 288, 289]]) {
    let w = c();
    const es = [];
    for (const t of [...cuts, 3000]) {
      const r = run(w, t - w.tick);
      es.push(...r.events);
      const f = worldFile(r.world);
      assert.ok(schema(clone(f)), JSON.stringify(schema.errors?.slice(0, 2)));
      const q = readFile(JSON.stringify(f));
      assert.ok(q.world, JSON.stringify(q.diagnostics));
      w = q.world;
    }
    assert.equal(physicalHash(w), physicalHash(a.world), `разрезы ${cuts}`);
    assert.deepEqual(es, a.events);
  }
  const w = deepFreeze(run(c(), 700).world);
  run(w, 100);
  const tl = createTimeline(c());
  advance(tl, 2000);
  const copy = fork(tl, { from: 'main', tick: 1000, name: 'ветвь' });
  tl.active = copy.id;
  advance(tl, 1000);
  assert.equal(physicalHash(activeBranch(tl).head), physicalHash(run(c(), 2000).world));
  tl.active = copy.id;
  issue(tl, cmd('life.implant', { body: 'b0002', n: 5 }, { tick: 2000, seq: 1e6 }));
  advance(tl, 400);
  assert.notEqual(physicalHash(activeBranch(tl).head), physicalHash(worldAt(tl, 'main', 2000)));
  const back = restoreExperiment(readFile(JSON.stringify(experimentFile(tl, { title: 'жизнь' }))).data);
  assert.ok(
    back.report.every(q => q.match === true),
    JSON.stringify(back.report)
  );
});

test('§9.2 жизнь внутри области космоса идёт так же, как в отдельном мире', () => {
  const g = genesisConfig({ lambda0: 3 }),
    { scenario, ...config } = g;
  const w = make({
    profile: 'cosmic.v1',
    seed: 'k',
    cosmos: {
      domains: [
        { name: 'мир', x: [0, 0, 0], per: { num: 4, den: 1 }, config },
        { name: 'пусто', x: [5, 0, 0], per: { num: 1, den: 1 }, config: { ...config, seed: 'другой' } },
      ],
    },
  });
  const r = run(w, 400),
    alone = run(make(config), 1600);
  assert.ok(r.ok);
  assert.equal(r.world.cosmos.domains[0].world.tick, 1600);
  assert.equal(physicalHash(r.world.cosmos.domains[0].world), physicalHash(alone.world));
  const e = r.events.find(q => q.kind === 'life.origin' && q.domain === 'd1');
  assert.ok(e && e.id.startsWith('d1:'));
  assert.equal(r.world.life, undefined);
  const f = worldFile(r.world);
  assert.ok(schema(clone(f)), JSON.stringify(schema.errors?.slice(0, 2)));
  assert.equal(physicalHash(readFile(JSON.stringify(f)).world), physicalHash(r.world));
});

test('§9.2 команды жизни: негодный payload — отказ с path, мир прежний', () => {
  const w = withLines([{ n: 40 }]);
  const bad = {
    'life.implant': [
      null,
      'x',
      5,
      [],
      {},
      { body: null },
      { body: 'b0001' },
      { body: 'b0099' },
      { body: 'b0002', n: NaN },
      { body: 'b0002', n: -5 },
      { body: 'b0002', n: 1.5 },
      { body: 'b0002', n: '5' },
      { body: 'b0002', n: 0 },
      { body: 'b0002', n: 1e300 },
      { body: 'b0002', cell: 9 },
      { body: 'b0002', cell: -1 },
      { body: 'b0002', cell: 'x' },
      { body: 'b0002', cell: 1 },
      { body: 'b0002', traits: 'x' },
      { body: 'b0002', traits: null, n: null, cell: {} },
      { body: 'b0002', traits: { tOpt: NaN } },
      { body: 'b0002', traits: { guild: 'бог' } },
      { body: 'b0002', traits: { wings: 2 } },
      { body: 'b0002', traits: { __proto__: null, constructor: 1 } },
      { body: 'b0002', чужое: 1 },
    ],
    'habitat.set': [
      null,
      'x',
      {},
      { body: 'b0002' },
      { body: 'b0002', set: null },
      { body: 'b0002', set: 'x' },
      { body: 'b0002', set: { material: NaN } },
      { body: 'b0002', set: { material: -1 } },
      { body: 'b0002', set: { material: '5' } },
      { body: 'b0002', set: { waste: Infinity } },
      { body: 'b0002', set: { made: 9 } },
      { body: 'b0002', set: { water: 1 } },
      { body: 'b0001', set: { material: 5 } },
      { body: 'b0002', set: { material: 5 }, extra: 1 },
    ],
  };
  const miss = [];
  for (const [k, list] of Object.entries(bad))
    for (const p of list) {
      const r = apply(w, [cmd(k, p)]);
      const e = r.diagnostics.filter(d => d.severity === 'error');
      if (
        !e.length ||
        !e.every(d => typeof d.path === 'string' && d.path) ||
        r.accepted.length ||
        physicalHash(r.world) !== physicalHash(w)
      )
        miss.push([k, JSON.stringify(p), e.length]);
    }
  assert.deepEqual(miss, []);
  const off = make(genesisConfig({ life: 'off' }));
  assert.ok(apply(off, [cmd('life.implant', { body: 'b0002', n: 5 })]).diagnostics.some(d => d.severity === 'error'));
});

// Все скалярные пути поддерева; значения портятся по очереди
export function spoils(root, limit = 1e9) {
  const out = [];
  const walk = (v, path) => {
    if (out.length > limit) return;
    out.push(path);
    if (Array.isArray(v)) v.slice(0, 2).forEach((x, i) => walk(x, [...path, i]));
    else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], [...path, k]);
  };
  walk(root, []);
  return out;
}
test('§14.2 испорченные поля life: чтение не бросает, принятый мир живёт и подходит под схему', () => {
  const w = run(withLines([{ n: 100 }, { n: 30, traits: { guild: 'decomposer' } }], { mutation: 20 }), 600).world,
    base = clone(worldFile(w)),
    bad = [],
    soft = new Set();
  for (const path of spoils(base.world.life))
    for (const v of [null, 'x', -1, 1e308, 0.5, [], {}, true, undefined]) {
      const f = clone(base);
      let o = f.world,
        k = 'life';
      for (const s of path) {
        o = o[k];
        k = s;
      }
      const was = JSON.stringify(o[k]);
      if (v === undefined) delete o[k];
      else o[k] = v;
      if (JSON.stringify(o[k]) === was) continue;
      f.worldHash = undefined;
      const g = clone(base);
      {
        let o2 = g.world,
          k2 = 'life';
        for (const s of path) {
          o2 = o2[k2];
          k2 = s;
        }
        if (v === undefined) delete o2[k2];
        else o2[k2] = v;
      }
      let r;
      try {
        try {
          g.worldHash = physicalHash(g.world);
        } catch {
          /* такой мир и хешу не поддаётся */
        }
        r = readFile(JSON.stringify(seal(g)));
      } catch (e) {
        bad.push([path.join('.'), v, 'чтение: ' + e.message]);
        continue;
      }
      if (!r.world) {
        if (!r.diagnostics.length) bad.push([path.join('.'), v, 'отказ без причины']);
        continue;
      }
      try {
        const q = run(r.world, 30);
        if (
          /null|NaN/.test(q.world.life ? JSON.stringify(q.world.life.list.map(h => [h.cells, h.air, matterOf(h)])) : '')
        )
          bad.push([path.join('.'), v, 'принят, в мире NaN или бесконечность']);
      } catch (e) {
        bad.push([path.join('.'), v, 'ход: ' + e.message]);
        continue;
      }
      if (!schema(clone(g))) soft.add(path.join('.').replace(/\d+/g, '*'));
    }
  assert.deepEqual({ bad, 'чтение приняло, схема — нет': [...soft] }, { bad: [], 'чтение приняло, схема — нет': [] });
});

test('§9.2 случайные миры: нет исключений, NaN, −0, потерь вещества и ссылок на несуществующие причины', () => {
  let u = 12345;
  const rnd = () => (u = (u * 48271) % 2147483647) / 2147483647,
    pick = a => a[Math.floor(rnd() * a.length)],
    bad = [],
    until = Date.now() + 14000;
  let n = 0;
  const scan = (v, path, out) => {
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) out.push(path + ': ' + v);
      else if (Object.is(v, -0)) out.push(path + ': −0');
    } else if (v && typeof v === 'object') for (const k of Object.keys(v)) scan(v[k], `${path}.${k}`, out);
  };
  while (n < 120 && Date.now() < until) {
    n++;
    const seed = `fuzz${n}`,
      prm = {
        lambda0: pick([0, 0.5, 50]),
        originMode: pick(['random', 'threshold']),
        originTime: pick([0, 1]),
        ecoStep: pick([0.001, 0.05, 0.3, 2]),
        lifeCapacity: pick([10, 1000, 1e7]),
        mutation: pick([0, 1, 100]),
        wasteRate: pick([0, 0.15, 10]),
        wasteLimit: pick([0.001, 0.6, 1000]),
        recycle: pick([0, 0.05, 100]),
        airFeedback: pick([-1, 0, 0.02, 1]),
        flashLimit: pick([1, 5]),
        divisionTime: pick([0, 3]),
        mindRate: pick([0, 1000]),
        mindLevel: pick([1, 3]),
        society: pick(['on', 'off']),
        life: pick(['on', 'on', 'script']),
        eclipses: pick(['on', 'off']),
      };
    const lines = Array.from({ length: Math.floor(rnd() * 5) }, () => ({
      n: pick([1, 10, 500]),
      cell: pick([0, 2]),
      traits: Object.fromEntries(
        Object.entries(TRAITS)
          .filter(() => rnd() < 0.4)
          .map(([k, t]) => [k, rnd() < 0.3 ? pick([t[2], t[3]]) : t[2] + (t[3] - t[2]) * rnd()])
          .concat([['guild', pick(['producer', 'decomposer', 'consumer', 'parasite'])]])
      ),
    }));
    const { world, diagnostics } = createWorld({
      ...genesisConfig({ seed, ...prm }),
      life: [{ body: 'b0002', water: pick([0.3, 0.7, 1]), material: pick([0, 800, 1e5]), lines }],
    });
    if (!world) {
      bad.push([seed, diagnostics[0]?.message]);
      continue;
    }
    let w = world,
      m = matterOf(w.life.list[0]);
    const known = new Set();
    try {
      for (let k = 0; k < 8; k++) {
        const c = pick([
          null,
          ['life.implant', { body: 'b0002', n: pick([1, 50]) }],
          ['habitat.set', { body: 'b0002', set: { [pick(['material', 'waste'])]: pick([0, 500]) } }],
          ['param.set', { name: 'wasteRate', value: pick([0, 5]) }],
          ['body.edit', { id: 'b0001', set: { m: pick([0.5, 5]) } }],
          ['param.set', { name: 'life', value: pick(['on', 'off', 'script']) }],
        ]);
        if (c) {
          const r = apply(w, [cmd(...c, { tick: w.tick })]);
          w = r.world;
          r.events.forEach(e => known.add(e.id));
          m = w.life?.list[0] ? matterOf(w.life.list[0]) : null;
        }
        const r = run(w, pick([7, 60, 300]));
        for (const e of r.events) {
          for (const q of e.causes) if (!known.has(q)) bad.push([seed, e.kind, 'причина ' + q]);
          known.add(e.id);
        }
        w = r.world;
        if (!r.ok) {
          bad.push([seed, 'остановка', w.halted?.code]);
          break;
        }
        const out = [];
        scan(w, 'w', out);
        scan(r.events, 'e', out);
        if (out.length) {
          bad.push([seed, out.slice(0, 3)]);
          break;
        }
        const h = w.life?.list[0];
        if (h) {
          if (m !== null && Math.abs(matterOf(h) - m) > 1e-6 * Math.max(1, m)) {
            bad.push([seed, 'вещество', m, matterOf(h)]);
            break;
          }
          if (h.cells.some(q => q.energy < -1e-9 || q.material < -1e-9 || q.waste < -1e-9)) {
            bad.push([seed, 'отрицательный запас']);
            break;
          }
        }
      }
      const back = readFile(JSON.stringify(worldFile(w)));
      if (!back.world || physicalHash(back.world) !== physicalHash(w))
        bad.push([seed, 'файл', back.diagnostics[0]?.message, back.diagnostics[0]?.path]);
      else if (!schema(clone(worldFile(w))))
        bad.push([seed, 'схема', schema.errors[0]?.instancePath, schema.errors[0]?.message]);
    } catch (e) {
      bad.push([seed, e.stack.split('\n').slice(0, 2).join(' ')]);
    }
  }
  assert.ok(n > 20);
  assert.deepEqual(bad.slice(0, 12), []);
});

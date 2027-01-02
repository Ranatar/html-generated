// Независимая проверка R3: законы масштаба, вещество и фон (§7.1–7.2, T20).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash } from '../src/core/world.js';
import { run, step } from '../src/core/step.js';
import { apply } from '../src/core/commands.js';
import { measures } from '../src/core/cosmos.js';
import { logScale, hubble, forecast } from '../src/laws/cosmology.js';
import { cmd, near } from './spec-kit.mjs';

const H = 1 / 60;
const space = (params = {}, cosmos = {}) => {
  const { world, diagnostics } = createWorld({ profile: 'cosmic.v1', seed: 'spec3', params, cosmos });
  assert.ok(world, JSON.stringify(diagnostics));
  return world;
};
const go = (w, n) => {
  const r = run(w, n);
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  assert.equal(r.world.tick, w.tick + n);
  return r;
};
const edit = (w, ...list) => {
  const r = apply(
    w,
    list.map(([name, value]) => cmd('param.set', { name, value }, { tick: w.tick }))
  );
  assert.deepEqual(r.diagnostics, []);
  return r.world;
};
const rel = (a, b, tol, what) => near(a, b, tol * Math.max(1, Math.abs(b)), what);

// Свой интегратор: dτ = dt, y = ln a, RK4 с мелким шагом
function integrate(rate, t0, t1, y0, n = 20000) {
  const h = (t1 - t0) / n;
  let y = y0,
    t = t0;
  for (let i = 0; i < n; i++) {
    const a = rate(y, t),
      b = rate(y + (h * a) / 2, t + h / 2),
      c = rate(y + (h * b) / 2, t + h / 2),
      d = rate(y + h * c, t + h);
    y += (h * (a + 2 * b + 2 * c + d)) / 6;
    t += h;
  }
  return y;
}
const friedmann = (H0, m, r) => y => H0 * Math.sqrt(r * Math.exp(-4 * y) + m * Math.exp(-3 * y) + 1 - m - r);

test('T20 цикл: через P расстояния возвращаются с ошибкой < 1e-9, есть расширение и сжатие', () => {
  for (const [B, phase] of [[0.5, 0], [0.95, 0], [0.5, 90], [0.9, 200], [0.01, 359]]) {
    const markers = [[0, 0, 0], [1, 2, 3], [-4, 0.5, 7]];
    const w = space({ expansion: 'cyclic', cycB: B, cycP: 2, cycPhase: phase, G: 0 }, { markers });
    const dist = u =>
      markers.map(
        (q, i) =>
          measures(u).scale * Math.hypot(...u.cosmos.markers[i].map((v, k) => v - u.cosmos.markers[(i + 1) % 3][k]))
      );
    const d0 = dist(w);
    let u = w,
      prev = measures(w).scale,
      up = 0,
      down = 0;
    for (let i = 0; i < 120; i++) {
      u = go(u, 1).world;
      const a = measures(u).scale;
      if (a > prev) up++;
      if (a < prev) down++;
      prev = a;
    }
    assert.ok(up > 10 && down > 10, `вверх ${up}, вниз ${down}`);
    dist(u).forEach((d, i) => assert.ok(Math.abs(d - d0[i]) / d0[i] < 1e-9, `B=${B} φ=${phase}: ${d} и ${d0[i]}`));
    const far = go(u, 120 * 20).world;
    dist(far).forEach((d, i) => assert.ok(Math.abs(d - d0[i]) / d0[i] < 1e-9, 'двадцать первый период'));
    assert.deepEqual(u.cosmos.markers, markers);
    assert.equal(far.tick, 120 * 21); // возраст не сбрасывается
  }
});

test('T20 смена фаз цикла: знак производной, моменты четвертей, по одному событию на поворот', () => {
  const r = go(space({ expansion: 'cyclic', cycP: 3.7, cycPhase: 30 }), 60 * 15);
  const ev = r.events.filter(e => e.kind === 'space.phase');
  const expected = [];
  for (let k = 0; ; k++) {
    const t = 3.7 * ((90 + 180 * k - 30) / 360);
    if (t > 15) break;
    expected.push(t);
  }
  assert.equal(ev.length, expected.length);
  ev.forEach((e, i) => {
    assert.equal(e.facts.after, i % 2 ? 'expansion' : 'contraction');
    near(e.time, expected[i], H, 'момент поворота');
  });
});

test('§7.2 законы масштаба совпадают с точными формулами, H — с производной', () => {
  const cases = [
    [{ expansion: 'static' }, () => 0],
    [{ expansion: 'power', expP: 0.5, t0: 1 }, t => 0.5 * Math.log1p(t)],
    [{ expansion: 'power', expP: 2 / 3, t0: 0.01 }, t => (2 / 3) * Math.log1p(t / 0.01)],
    [{ expansion: 'power', expP: 10, t0: 1e-6 }, t => 10 * Math.log1p(t / 1e-6)],
    [{ expansion: 'power', expP: 3, t0: 1e6 }, t => 3 * Math.log1p(t / 1e6)],
    [{ expansion: 'exponential', hubble: 0.7 }, t => 0.7 * t],
    [{ expansion: 'exponential', hubble: 0 }, () => 0],
    [
      { expansion: 'cyclic', cycB: 0.95, cycP: 1.3, cycPhase: 77 },
      t => Math.log(1 + 0.95 * Math.sin((2 * Math.PI * t) / 1.3 + (77 * Math.PI) / 180)),
    ],
  ];
  for (const [params, f] of cases) {
    let w = space(params);
    for (const n of [0, 1, 59, 240]) {
      w = go(w, n).world;
      const t = w.tick * H,
        m = measures(w);
      rel(m.lnScale, f(t), 1e-10, `${JSON.stringify(params)} t=${t}`);
      rel(logScale(t, w.params), f(t), 1e-10, 'logScale');
      if (t > 0) {
        const e = 1e-6 * Math.min(1, t);
        rel(m.hubble, (f(t + e) - f(t - e)) / 2 / e, 1e-4, `H ${JSON.stringify(params)}`);
      }
    }
  }
});

test('§7.2 lcdm совпадает со своим интегрированием, с излучением и при быстром темпе', () => {
  for (const [hub, m, r] of [
    [0.1, 0.3, 0], [1, 0.3, 0.1], [1, 0, 0], [1, 1, 0], [1, 0, 1], [5, 0.5, 0.5], [2, 0.01, 0.9], [20, 0.3, 0.3],
  ]) {
    const w = go(space({ expansion: 'lcdm', hubble: hub, omegaM: m, omegaR: r }), 120).world;
    const y = integrate(friedmann(hub, m, r), 0, 2, 0);
    rel(measures(w).lnScale, y, 1e-6, `H₀=${hub} Ωₘ=${m} Ωᵣ=${r}`);
    rel(measures(w).hubble, friedmann(hub, m, r)(y), 1e-6, 'H');
  }
});

test('§7.2 lcdm: одна Λ — экспонента, одно вещество — степень 2/3, одно излучение — 1/2', () => {
  const at = (m, r) => measures(go(space({ expansion: 'lcdm', hubble: 100, omegaM: m, omegaR: r }), 180).world).lnScale;
  rel(at(0, 0), 300, 1e-9, 'Λ');
  rel(at(1, 0), (2 / 3) * Math.log(1 + 1.5 * 300), 1e-6, 'вещество');
  rel(at(0, 1), 0.5 * Math.log(1 + 2 * 300), 1e-6, 'излучение');
});

test('§7.2 доли больше единицы не принимаются ни при создании, ни правкой', () => {
  const r = createWorld({
    profile: 'cosmic.v1',
    seed: 's',
    params: { expansion: 'lcdm', omegaM: 0.8, omegaR: 0.7 },
    cosmos: {},
  });
  assert.equal(r.world, null);
  assert.ok(r.diagnostics.length);
  const w = space({ expansion: 'lcdm', omegaM: 0.8 });
  const e = apply(w, [cmd('param.set', { name: 'omegaR', value: 0.7 })]);
  assert.equal(e.world.params.omegaR, 0);
  assert.ok(e.diagnostics.some(d => d.severity === 'error'));
});

test('§7.2 инфляция: отношение exp(N), a и H непрерывны, ровно один выход', () => {
  for (const [Hi, N] of [[5, 10], [7, 3.3], [1000, 200], [1000, 0.1], [60, 1], [60, 60], [100, 200], [0.5, 0.1]]) {
    const tExit = N / Hi,
      n = Math.ceil(tExit * 60) + 120;
    const f = t => (t <= tExit ? Hi * t : N + 0.5 * Math.log1p(2 * Hi * (t - tExit)));
    let w = space({ expansion: 'inflation', inflH: Hi, inflN: N });
    const ev = [];
    const rates = [];
    for (let i = 0; i < n; i++) {
      const r = go(w, 1);
      w = r.world;
      ev.push(...r.events);
      rel(measures(w).lnScale, f(w.tick * H), 1e-9, `H=${Hi} N=${N} t=${w.tick * H}`);
      rates.push(measures(w).hubble);
    }
    rates.slice(1).forEach((q, i) => assert.ok(q <= rates[i] * (1 + 1e-12), 'темп не растёт'));
    const exits = ev.filter(e => e.kind === 'space.exit');
    assert.equal(exits.length, 1, `выходов ${exits.length} при H=${Hi}, N=${N}`);
    near(exits[0].time, tExit, 1e-6, 'момент выхода');
    for (const e of [1e-7, 1e-9])
      rel(hubble(tExit + e, f(tExit + e), w.params), Hi, 2.1 * Hi * e + 1e-9, 'H за выходом');
  }
});

test('§7.2 событие выхода из инфляции показывает масштаб в момент выхода: ln a = N', () => {
  const r = go(space({ expansion: 'inflation', inflH: 7, inflN: 3.3 }), 60),
    e = r.events.find(q => q.kind === 'space.exit');
  near(e.time, 3.3 / 7, 1e-6, 'момент');
  near(e.facts.lnA, 3.3, 1e-9, 'масштаб на выходе');
});

test('§7.2 большой масштаб: ни бесконечности, ни нуля; на пределе мир останавливается с причиной', () => {
  let w = space(
    { expansion: 'exponential', hubble: 100 },
    {
      markers: [[0, 0, 0], [1, 0, 0]],
    }
  );
  let r;
  for (let i = 0; i < 1200; i++) {
    r = step(w);
    w = r.world;
    if (!r.ok) break;
    for (const [k, v] of Object.entries(measures(w)))
      assert.ok(v === null || Number.isFinite(v), `${k}=${v} на такте ${w.tick}`);
    assert.ok(measures(w).scale > 0);
  }
  assert.ok(!r.ok && w.halted?.code, 'ожидалась остановка');
});

test('§7.2 плотность падает как a⁻³, фон как a⁻¹, сопутствующая масса постоянна', () => {
  for (const p of [
    { expansion: 'power' },
    { expansion: 'exponential', hubble: 2 },
    { expansion: 'lcdm', hubble: 1, omegaR: 0.2 },
    { expansion: 'cyclic', cycP: 2 },
    { expansion: 'inflation', inflN: 60, inflH: 50 },
  ]) {
    let w = space({ ...p, rho0: 3, temp0: 1e6 }, { volume: 8 });
    for (let i = 0; i < 20; i++) {
      w = go(w, 13).world;
      const m = measures(w);
      near(m.comoving, 24, 1e-9, 'масса');
      near(Math.log(m.density / 3) + 3 * m.lnScale, 0, 1e-9 * (1 + Math.abs(m.lnScale)), 'ρa³');
      near(Math.log(m.background / 1e6) + m.lnScale, 0, 1e-9 * (1 + Math.abs(m.lnScale)), 'Ta');
    }
  }
});

test('§7.2 цикл с ненулевой фазой начинается с заданных ρ₀ и T₀', () => {
  const m = measures(space({ expansion: 'cyclic', cycPhase: 90, cycB: 0.5, rho0: 2, temp0: 40 }));
  near(m.density, 2, 1e-9, 'плотность в начале');
  near(m.background, 40, 1e-9, 'фон в начале');
});

test('§7.2 стационарный мир: плотность держится, приращение ρ₀(V₂−V₁) записано во внешний счёт', () => {
  for (const volume of [1, 5]) {
    let w = space({ expansion: 'exponential', hubble: 0.5, source: 'on', rho0: 2 }, { volume });
    for (let i = 0; i < 6; i++) {
      w = go(w, 50).world;
      const V = volume * Math.exp(3 * 0.5 * w.tick * H);
      rel(measures(w).density, 2, 1e-9, 'плотность');
      rel(w.cosmos.made, 2 * (V - volume), 1e-9, 'создано');
      rel(w.ledger.external.mass, w.cosmos.made, 1e-12, 'внешний счёт');
      rel(w.cosmos.mass, 2 * V, 1e-9, 'масса');
    }
    const a0 = measures(w).lnScale,
      made = w.cosmos.made;
    w = go(edit(w, ['source', 'off']), 60).world;
    rel(measures(w).density, 2 * Math.exp(-3 * (measures(w).lnScale - a0)), 1e-9, 'без источника падает');
    assert.equal(w.cosmos.made, made);
    const before = measures(w).density,
      ln = measures(w).lnScale,
      mass = w.cosmos.mass;
    w = go(edit(w, ['source', 'on']), 30).world; // ρ₀ на каждую единицу нового объёма
    const V1 = volume * Math.exp(3 * ln),
      V2 = volume * Math.exp(3 * measures(w).lnScale);
    rel(w.cosmos.mass - mass, 2 * (V2 - V1), 1e-9, 'включён снова');
    assert.ok(measures(w).density > before && measures(w).density < 2);
  }
});

test('§7.2 источник при сжатии не уничтожает вещество и не создаёт отрицательного', () => {
  let w = space({ expansion: 'cyclic', cycP: 2, source: 'on' });
  let made = 0;
  for (let i = 0; i < 240; i++) {
    w = go(w, 1).world;
    assert.ok(w.cosmos.mass > 0);
    assert.ok(w.cosmos.made >= made - 1e-12, `создано убыло: ${made} → ${w.cosmos.made}`);
    made = w.cosmos.made;
  }
});

test('§7.2 смена закона посреди истории: масштаб без скачка, дальше новый закон', () => {
  const laws = {
    static: [{}, (s, t) => 0],
    power: [{ expP: 2, t0: 0.5 }, null],
    exponential: [{ hubble: 0.4 }, () => 0.4],
    cyclic: [{ cycB: 0.6, cycP: 3 }, null],
    inflation: [{ inflH: 2, inflN: 1.5 }, null],
    lcdm: [{ hubble: 0.4, omegaM: 0.5, omegaR: 0.2 }, null],
  };
  const all = {
    expP: 2,
    t0: 0.5,
    hubble: 0.4,
    cycB: 0.6,
    cycP: 3,
    inflH: 2,
    inflN: 1.5,
    omegaM: 0.5,
    omegaR: 0.2,
    source: 'off',
  };
  for (const a of Object.keys(laws))
    for (const b of Object.keys(laws)) {
      if (a === b) continue;
      const w = go(space({ ...all, expansion: a }), 77).world,
        e = edit(w, ['expansion', b]);
      near(measures(e).lnScale, measures(w).lnScale, 1e-12, `${a} → ${b} сразу`);
      const u = go(e, 60).world;
      for (const v of Object.values(measures(u))) assert.ok(v === null || Number.isFinite(v));
      if (b === 'static') near(measures(u).lnScale, measures(w).lnScale, 1e-12, 'стоит');
      if (b === 'exponential') near(measures(u).lnScale - measures(w).lnScale, 0.4, 1e-9, 'новый темп');
      if (b === 'lcdm')
        near(measures(u).lnScale, integrate(friedmann(0.4, 0.5, 0.2), 0, 1, measures(w).lnScale), 1e-6, `${a} → lcdm`);
      near(
        Math.log(measures(u).density) + 3 * measures(u).lnScale,
        Math.log(measures(w).density) + 3 * measures(w).lnScale,
        1e-9,
        `${a} → ${b} масса`
      );
    }
});

test('§7.2 инфляция, включённая посреди истории: один выход, N e-кратных', () => {
  const w = go(space({ expansion: 'power', inflH: 3, inflN: 2 }), 100).world;
  const e = edit(w, ['expansion', 'inflation']),
    r = go(e, 300);
  const exits = r.events.filter(q => q.kind === 'space.exit');
  assert.equal(exits.length, 1, `выходов ${exits.length}, фаза сразу после правки ${e.cosmos.phase}`);
  const t = 300 / 60 - 2 / 3;
  rel(measures(r.world).lnScale - measures(w).lnScale, 2 + 0.5 * Math.log1p(2 * 3 * t), 1e-9, 'N от места включения');
});

test('§7.2 прогноз масштаба совпадает со счётом', () => {
  for (const expansion of ['static', 'power', 'exponential', 'cyclic', 'inflation', 'lcdm']) {
    let w = space({ expansion, hubble: 0.5, omegaR: 0.1, inflN: 4 });
    const list = forecast(w.params, 4, 8);
    near(list.at(-1)[0], 4, 1e-12, 'край');
    for (const [t, s] of list) {
      const n = Math.round(t * 60);
      if (Math.abs(n / 60 - t) < 1e-9) {
        w = go(w, n - w.tick).world;
        rel(measures(w).lnScale, s, 1e-6, `${expansion} t=${t}`);
      }
    }
  }
});

test('§7.1 расширение не растягивает связанную систему внутри области', () => {
  const pair = {
    profile: 'orbital.dimensionless.v1',
    seed: 'p',
    params: {},
    bodies: [
      { kind: 'body', name: 'а', m: 1, r: 0.01, x: [0, 0, 0], v: [0, 0, 0] },
      { kind: 'body', name: 'б', m: 0.001, r: 0.01, x: [1, 0, 0], v: [0, 1, 0] },
    ],
  };
  const domains = [0, 1].map(i => ({ name: `о${i}`, x: [i * 3, 0, 0], per: { num: 4, den: 1 }, config: pair }));
  const a = go(space({ expansion: 'exponential', hubble: 2 }, { domains }), 120).world,
    b = go(space({}, { domains }), 120).world;
  assert.equal(physicalHash(a.cosmos.domains[0].world), physicalHash(b.cosmos.domains[0].world));
  near(measures(a).separation, 3 * Math.exp(4), 1e-7, 'расстояние между областями');
  near(measures(b).separation, 3, 1e-12, 'покой');
});

// Паспорта восьми космологий (R5): T28, §7.2, §7.4. Ожидания выведены из таблицы §7.2, а не из кода.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { measures } from '../src/core/cosmos.js';
import { worldFile, readFile } from '../src/io/files.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';
import { cmd, clone, near } from './spec-kit.mjs';

const H = 60; // тактов в единице времени профиля cosmic.v1
const conf = (key, params = {}, cosmos = {}) => {
  const c = clone(SCENARIOS[key].config());
  return { ...c, params: { ...c.params, ...params }, cosmos: { ...c.cosmos, ...cosmos } };
};
const make = c => {
  const { world, diagnostics } = createWorld(c);
  assert.ok(world, JSON.stringify(diagnostics));
  return world;
};
const refused = (c, what) => {
  const { world, diagnostics } = createWorld(c);
  assert.equal(world, null, `${what}: принято`);
  assert.ok(
    diagnostics.some(d => d.severity === 'error' && d.message),
    what
  );
};
const go = (w, n) => {
  const r = run(w, n);
  assert.ok(r.ok, JSON.stringify(r.world.halted));
  return r;
};
const rel = (a, b, tol, what) =>
  assert.ok(Math.abs(a - b) <= tol * Math.max(1e-300, Math.abs(b)), `${what}: ${a} вместо ${b}`);
const send = (w, kind, payload) => {
  const r = apply(w, [cmd(kind, payload, { tick: w.tick })]);
  assert.ok(r.accepted.length, `${kind}: ${JSON.stringify(r.diagnostics)}`);
  return r.world;
};
const deny = (w, kind, payload) => {
  const r = apply(w, [cmd(kind, payload, { tick: w.tick })]);
  assert.equal(r.accepted.length, 0, `${kind} ${JSON.stringify(payload)} принято`);
  assert.equal(physicalHash(r.world), physicalHash(w));
};
const finite = m => {
  for (const [k, v] of Object.entries(m)) assert.ok(v === null || Number.isFinite(v), `${k} = ${v}`);
};

test('T28 Большой взрыв: a = (1 + t/t₀)^p, ρ ~ a⁻³, T ~ a⁻¹, масса в сопутствующем объёме постоянна; крайние p и t₀', () => {
  for (const [expP, t0] of [[0.5, 2], [2 / 3, 1], [0.01, 1e-6], [10, 1], [10, 1e6], [0.01, 1e6], [2, 0.1]]) {
    let w = make(conf('bigbang', { expP, t0, structure: 'off' }));
    const m0 = measures(w);
    rel(m0.scale, 1, 1e-12, 'a(0)');
    for (const t of [1 / 60, 1, 3]) {
      w = go(w, Math.round(t * H) - w.tick).world;
      const m = measures(w),
        ln = expP * Math.log1p(t / t0);
      near(m.lnScale, ln, 1e-9 * Math.max(1, ln), `ln a, p=${expP}, t₀=${t0}`);
      rel(m.density, m0.density * Math.exp(-3 * ln), 1e-8, 'ρ');
      rel(m.background, m0.background * Math.exp(-ln), 1e-8, 'T');
      rel(m.comoving, m0.comoving, 1e-12, 'масса');
      rel(m.hubble, expP / (t0 + t), 1e-8, 'H');
      finite(m);
    }
  }
  refused(conf('bigbang', { t0: 0 }), 't₀ = 0');
  refused(conf('bigbang', { expP: 0 }), 'p = 0');
  refused(conf('bigbang', { t0: -1 }), 't₀ < 0');
});

test('T28 Большой взрыв: до охлаждения готовых планет нет, порядок гало → звезда → планеты, масса постоянна', () => {
  const w0 = make(conf('bigbang'));
  assert.equal(measures(w0).planetMass, 0);
  assert.equal(measures(w0).starsBorn, 0);
  assert.equal(measures(w0).haloes, 0);
  const hot = go(make(conf('bigbang', { coolRate: 0 })), 480);
  assert.equal(
    hot.events.filter(e => /^structure\.(halo|star|planets)$/.test(e.kind)).length,
    0,
    'без охлаждения сгустков нет'
  );
  const r = go(w0, 900),
    first = k => r.events.find(e => e.kind === k)?.time ?? null;
  assert.notEqual(first('structure.halo'), null, 'с охлаждением сгустки есть');
  assert.ok(first('structure.halo') > 0);
  if (first('structure.planets') !== null) {
    assert.ok(first('structure.star') !== null && first('structure.star') <= first('structure.planets'));
  }
  if (first('structure.star') !== null) assert.ok(first('structure.halo') <= first('structure.star'));
  rel(measures(r.world).comoving, measures(w0).comoving, 1e-9, 'масса в сопутствующем объёме');
});

test('T28 Стационарная: a = exp(Ht), плотность постоянна, прирост ρ₀(V₂−V₁) из записанного источника; без источника падает', () => {
  for (const [hubble, rho0] of [[0.15, 1], [0, 1], [3, 2.5], [1, 0], [0.01, 1e6]]) {
    const a = go(make(conf('steady', { hubble, rho0 })), 2 * H).world,
      b = go(make(conf('steady', { hubble, rho0, source: 'off' })), 2 * H).world,
      ln = 2 * hubble,
      V = make(conf('steady')).cosmos.volume;
    near(measures(a).lnScale, ln, 1e-9 * Math.max(1, ln), 'ln a');
    rel(measures(a).density, rho0, 1e-9, 'ρ с источником');
    rel(measures(b).density, rho0 * Math.exp(-3 * ln), 1e-9, 'ρ без источника');
    const grown = rho0 * V * Math.expm1(3 * ln);
    rel(a.cosmos.made, grown, 1e-8, 'создано');
    rel(a.ledger.external.mass, grown, 1e-8, 'внешний счёт');
    assert.equal(b.cosmos.made, 0);
    assert.equal(b.ledger.external.mass, 0);
  }
});

test('T28 Стационарная: источник, отключённый на ходу, — плотность с этого места падает как a⁻³, созданное остаётся', () => {
  let w = go(make(conf('steady')), H).world;
  const made = w.cosmos.made,
    d = measures(w).density,
    s = measures(w).lnScale;
  w = send(w, 'param.set', { name: 'source', value: 'off' });
  w = go(w, H).world;
  rel(measures(w).density, d * Math.exp(-3 * (measures(w).lnScale - s)), 1e-9, 'ρ');
  rel(w.cosmos.made, made, 1e-12, 'создано');
});

test('T28 Циклическая: a ∝ 1 + B sin(2πt/P + φ), расстояния трассеров возвращаются через P, фаза — по знаку производной', () => {
  for (const [cycB, cycP, cycPhase] of [
    [0.5, 10, 0], [0.95, 4, 0], [0.01, 2, 90], [0.95, 3, 270], [0.7, 5, 200], [0.5, 1, 360],
  ]) {
    let w = make(conf('cyclic', { cycB, cycP, cycPhase }));
    const f = t => 1 + cycB * Math.sin((2 * Math.PI * t) / cycP + (cycPhase * Math.PI) / 180),
      m0 = measures(w),
      rule = { ...w.cosmos }.markers.length;
    for (let k = 1; k <= 2 * cycP * H; k++) {
      w = go(w, 1).world;
      if (k % 7) continue;
      const t = k / H,
        m = measures(w);
      rel(m.scale / m0.scale, f(t) / f(0), 1e-8, `a, B=${cycB}, φ=${cycPhase}, t=${t}`);
      assert.ok(m.scale > 0);
      rel(m.separation, (m0.separation * m.scale) / m0.scale, 1e-9, 'расстояния');
      const d = Math.cos((2 * Math.PI * t) / cycP + (cycPhase * Math.PI) / 180);
      if (Math.abs(d) > 0.05)
        assert.equal(w.cosmos.phase, d > 0 ? 'expansion' : 'contraction', `фаза, t=${t}, φ=${cycPhase}`);
      if (k % (cycP * H) === 0) rel(m.separation, m0.separation, 1e-8, 'возврат');
    }
    assert.equal(w.cosmos.markers.length, rule);
    assert.equal(w.tick, 2 * cycP * H, 'возраст не сбрасывается');
  }
  for (const cycB of [0, 1, 1.5, -0.1]) refused(conf('cyclic', { cycB }), `B = ${cycB}`);
  refused(conf('cyclic', { cycP: 0 }), 'P = 0');
});

test('T28 Мультивселенная: изменение массы в A не влияет на B до первого разрешённого сигнала', () => {
  const w = make(conf('multiverse')),
    ha = (q, i) => physicalHash(q.cosmos.domains[i].world),
    a = w.cosmos.domains[0].world.entities[0];
  let p = w,
    q = send(w, 'domain.command', {
      domain: 'd1',
      command: { kind: 'body.edit', payload: { id: a.id, set: { m: a.m * 2 } } },
    });
  for (let i = 0; i < 6; i++) {
    p = go(p, 30).world;
    q = go(q, 30).world;
    assert.notEqual(ha(p, 0), ha(q, 0));
    assert.equal(ha(p, 1), ha(q, 1));
    assert.equal(ha(p, 2), ha(q, 2));
  }
  const before = q.cosmos.domains.map(d => d.world.entities.reduce((s, b) => s + b.m, 0));
  q = send(q, 'channel.send', { channel: 'k1', amount: 0.1 });
  const r = [];
  let got = null;
  for (let i = 0; i < 1200 && !got; i++) {
    assert.equal(ha(go(p, i).world, 1) === ha(q, 1) || i > 40, true);
    const s = go(q, 1);
    q = s.world;
    got = s.events.find(e => e.kind === 'channel.delivered');
    r.push(1);
    if (i > 40 && !got) continue;
  }
  assert.ok(got, 'посылка не доставлена');
  const after = q.cosmos.domains.map(d => d.world.entities.reduce((s, b) => s + b.m, 0)),
    k = q.cosmos.channels[0];
  near(after[0], before[0] - 0.1, 1e-12, 'списано у отправителя');
  near(after[1], before[1] + 0.1 * k.factor, 1e-12, 'получено с переводом единиц');
});

test('T28 Мультивселенная: канал между разными единицами без отображения запрещён', () => {
  const w = make({
    profile: 'cosmic.v1',
    seed: 'ед',
    params: {},
    cosmos: {
      domains: [
        {
          name: 'A',
          x: [0, 0, 0],
          config: {
            profile: 'orbital.dimensionless.v1',
            seed: '1',
            bodies: [{ kind: 'body', name: 'т', m: 1, r: 0.01, x: [0, 0, 0], v: [0, 0, 0] }],
          },
        },
        {
          name: 'Б',
          x: [1, 0, 0],
          config: {
            profile: 'planetary.v1',
            seed: '2',
            bodies: [{ kind: 'body', name: 'т', m: 1, r: 0.01, x: [0, 0, 0], v: [0, 0, 0] }],
          },
        },
      ],
    },
  });
  deny(w, 'channel.add', { from: 'd1', to: 'd2', kind: 'mass', mode: 'fixed', delay: 1, name: 'к' });
  send(w, 'channel.add', { from: 'd1', to: 'd2', kind: 'mass', mode: 'fixed', delay: 1, factor: 0.5, name: 'к' });
});

test('T28 Инфляция: отношение масштабов exp(N), непрерывность a, ровно один выход; крайние Hᵢ и N', () => {
  for (const [inflH, inflN] of [[6, 6], [5, 200], [1000, 200], [1000, 0.1], [1, 0.1], [0.5, 2], [997, 60]]) {
    let w = make(conf('inflation', { inflH, inflN })),
      exits = [],
      last = 0;
    const end = inflN / inflH,
      ticks = Math.ceil(end * H) + 120;
    for (let k = 1; k <= ticks; k++) {
      const r = go(w, 1);
      w = r.world;
      exits.push(...r.events.filter(e => e.kind === 'space.exit'));
      const m = measures(w),
        t = k / H;
      finite(m);
      assert.ok(m.lnScale >= last - 1e-12, 'масштаб не убывает');
      assert.ok(m.lnScale - last <= (inflH / H) * (1 + 1e-9), 'скачок масштаба');
      if (t < end) near(m.lnScale, inflH * t, 1e-9 * Math.max(1, inflN), 'ln a в быстрой фазе');
      else assert.ok(m.lnScale >= inflN - 1e-9 * inflN, `после выхода ln a = ${m.lnScale} ≥ N`);
      last = m.lnScale;
    }
    assert.equal(exits.length, 1, `выходов ${exits.length}, H=${inflH}, N=${inflN}`);
    near(exits[0].time, end, 1e-9 + end * 1e-9, 'время выхода');
    assert.equal(w.cosmos.phase, 'hot');
  }
});

// независимое решение уравнения для H: Рунге — Кутта по ln a с мелким шагом
const friedmann = (H0, M, R, t) => {
  let s = 0;
  const f = q => H0 * Math.sqrt(R * Math.exp(-4 * q) + M * Math.exp(-3 * q) + (1 - M - R)),
    n = Math.ceil(t * 4000),
    h = t / n;
  for (let i = 0; i < n; i++) {
    const a = f(s),
      b = f(s + (h * a) / 2),
      c = f(s + (h * b) / 2),
      d = f(s + h * c);
    s += (h * (a + 2 * b + 2 * c + d)) / 6;
  }
  return s;
};
test('T28 Тёмная энергия: H² = H₀²(Ωᵣa⁻⁴ + Ωₘa⁻³ + ΩΛ); одна Λ — экспонента, одно вещество — степень 2/3', () => {
  for (const [hubble, omegaM, omegaR] of [
    [0.3, 0.3, 0], [0.3, 0, 0], [0.3, 1, 0], [0.3, 0, 1], [0.5, 0.3, 0.2], [5, 0.3, 0.1], [0, 0.3, 0],
  ]) {
    const w = go(make(conf('lambda', { hubble, omegaM, omegaR })), 3 * H).world,
      m = measures(w);
    near(m.lnScale, friedmann(hubble, omegaM, omegaR, 3), 1e-5, `ln a, H₀=${hubble}, Ωₘ=${omegaM}, Ωᵣ=${omegaR}`);
    const e = Math.exp(m.lnScale);
    rel(
      m.hubble ** 2 + 1e-9,
      hubble ** 2 * (omegaR * e ** -4 + omegaM * e ** -3 + 1 - omegaM - omegaR) + 1e-9,
      1e-6,
      'H²'
    );
  }
  near(
    measures(go(make(conf('lambda', { hubble: 0.3, omegaM: 1 })), 3 * H).world).lnScale,
    (2 / 3) * Math.log(1 + 1.5 * 0.3 * 3),
    1e-6,
    'степень'
  );
  refused(conf('lambda', { omegaM: 0.7, omegaR: 0.5 }), 'сумма долей больше 1');
});

test('T28 Тёмная энергия: при одной Λ расширение ускорено, при одном веществе замедлено', () => {
  const rates = omegaM => {
    let w = make(conf('lambda', { omegaM }));
    const q = [1];
    for (let i = 0; i < 4; i++) {
      w = go(w, 30).world;
      q.push(measures(w).scale);
    }
    return q.slice(1).map((x, i) => x - q[i]);
  };
  const L = rates(0),
    M = rates(1);
  for (let i = 1; i < L.length; i++) {
    assert.ok(L[i] > L[i - 1]);
    assert.ok(M[i] < M[i - 1]);
  }
});

const stocks = w => w.cosmos.branes.layers.map(l => l.stock);
test('T28 Браны: без касания обмен нулевой; при касании каждый слой отдаёт свою долю, сумма прежняя', () => {
  const far = go(make(conf('branes', { braneSpeed: -0.2, branePull: 0 })), 600);
  assert.deepEqual(stocks(far.world), [10, 2]);
  assert.equal(far.events.filter(e => e.kind === 'brane.touched').length, 0);
  for (const braneShare of [0, 0.3, 0.5, 1])
    for (const braneBounce of [0, 0.5, 1])
      for (const braneTouch of [0, 0.05, 0.9])
        for (const braneSpeed of [0.2, 40]) {
          const r = go(make(conf('branes', { braneShare, braneBounce, braneTouch, braneSpeed })), 900),
            hits = r.events.filter(e => e.kind === 'brane.touched'),
            tag = JSON.stringify({ braneShare, braneBounce, braneTouch, braneSpeed });
          let [a, b] = [10, 2];
          assert.ok(hits.length >= 1, `касания нет ${tag}`);
          for (const h of hits) {
            const toB = a * braneShare,
              toA = b * braneShare;
            near(h.facts.toB, toB, 1e-9, `отдано ${tag}`);
            near(h.facts.toA, toA, 1e-9, `получено ${tag}`);
            a += toA - toB;
            b += toB - toA;
          }
          near(stocks(r.world)[0], a, 1e-9, tag);
          near(stocks(r.world)[0] + stocks(r.world)[1], 12, 1e-9, `баланс ${tag}`);
          assert.ok(stocks(r.world).every(s => s >= 0));
          assert.ok(r.world.cosmos.branes.gap >= 0, `слои разошлись насквозь: ${r.world.cosmos.branes.gap} ${tag}`);
        }
});

test('T28 Браны: время первого касания — (d − порог)/v без притяжения; при нём — из d − vt − gt²/2', () => {
  for (const [gap, braneSpeed, braneTouch, branePull] of [
    [1, 0.2, 0.05, 0], [1, 0.5, 0.3, 0], [1, 0.2, 0.05, 0.05], [2, 0, 0.1, 1], [0.5, 100, 0, 0], [1, -0.2, 0.05, 0.3],
  ]) {
    const r = go(
        make(
          conf(
            'branes',
            { braneSpeed, braneTouch, branePull },
            {
              branes: {
                gap,
                layers: [
                  { name: 'А', stock: 1 },
                  { name: 'Б', stock: 0 },
                ],
              },
            }
          )
        ),
        600
      ),
      e = r.events.find(q => q.kind === 'brane.touched'),
      d = gap - braneTouch,
      t = branePull ? (-braneSpeed + Math.sqrt(braneSpeed ** 2 + 2 * branePull * d)) / branePull : d / braneSpeed;
    assert.ok(e, `касания нет: ${[gap, braneSpeed, braneTouch, branePull]}`);
    near(e.time, t, 1 / H, `время касания ${[gap, braneSpeed, braneTouch, branePull]}`);
  }
});

const mul = (v, M) => M[0].map((_, j) => v.reduce((s, q, i) => s + q * M[i][j], 0));
test('T28 Квантовая космология: ансамбль следует степеням матрицы, переходы только допустимые, зерно воспроизводимо', () => {
  const states = ['а', 'б', 'в'],
    matrix = [[0.5, 0.5, 0], [0, 0.5, 0.5], [1, 0, 0]],
    c = seed => ({
      ...conf('quantum', { quantumTime: 0.5, quantumCopies: 2000 }, { quantum: { states, matrix, start: 0 } }),
      seed,
    });
  let w = make(c('k1')),
    v = [1, 0, 0],
    now = w.cosmos.quantum.now;
  assert.equal(now, 0);
  const same = make(c('k1')),
    other = make(c('k2'));
  let prev = [...w.cosmos.quantum.copies];
  for (let k = 0; k < 20; k++) {
    w = go(w, 30).world;
    v = mul(v, matrix);
    const q = w.cosmos.quantum,
      share = [0, 1, 2].map(i => q.copies.filter(s => s === i).length / 2000);
    near(
      share.reduce((a, b) => a + b),
      1,
      1e-12,
      'сумма'
    );
    share.forEach((s, i) => near(s, v[i], 5 * Math.sqrt(0.25 / 2000), `доля ${i}, шаг ${k}`));
    q.expect.forEach((s, i) => near(s, v[i], 1e-9, 'ожидание'));
    assert.ok(matrix[now][q.now] > 0, 'недопустимый переход');
    now = q.now;
    q.copies.forEach((s, i) => assert.ok(matrix[prev[i]][s] > 0, 'недопустимый переход копии'));
    prev = [...q.copies];
  }
  assert.equal(physicalHash(go(same, 600).world), physicalHash(w));
  assert.notDeepEqual(go(other, 600).world.cosmos.quantum.copies, w.cosmos.quantum.copies);
  for (const bad of [
    [[0.5, 0.4, 0], [0, 0.5, 0.5], [1, 0, 0]],
    [[1.5, -0.5, 0], [0, 0.5, 0.5], [1, 0, 0]],
    [[1, 0], [0, 1]],
    [[1, 0, 0], [0, 1, 0]],
    [[NaN, 1, 0], [0, 0.5, 0.5], [1, 0, 0]],
    [],
  ]) {
    refused(conf('quantum', {}, { quantum: { states, matrix: bad, start: 0 } }), `матрица ${JSON.stringify(bad)}`);
    deny(make(c('k1')), 'quantum.edit', { matrix: bad });
  }
});

test('T28 Все восемь космологий: сохранение посередине и продолжение дают тот же хеш', () => {
  for (const k of ['bigbang', 'steady', 'cyclic', 'multiverse', 'inflation', 'lambda', 'branes', 'quantum']) {
    const a = go(make(SCENARIOS[k].config()), 97).world,
      f = readFile(JSON.stringify(worldFile(a)));
    assert.ok(f.world, `${k}: ${JSON.stringify(f.diagnostics)}`);
    assert.equal(physicalHash(go(f.world, 90).world), physicalHash(go(a, 90).world), k);
  }
});

test('§6.3 Флуктуация: амплитуда и корреляционная длина меняют спектр, масса газа прежняя', async () => {
  const { spectrum, gridMass } = await import('../src/systems/structure.js'),
    w = make(conf('bigbang', {}, { grid: { n: 32, size: 20, amplitude: 0, slope: 0, temperature: 300 } })),
    d = (amplitude, length) => send(w, 'grid.disturb', { amplitude, length, slope: 0 }).cosmos.grid;
  const spread = g => {
      const m = gridMass(g) / g.gas.length;
      return Math.sqrt(g.gas.reduce((q, x) => q + (x / m - 1) ** 2, 0) / g.gas.length);
    },
    c = [0.05, 0.1, 0.2].map(a => spread(d(a, 2)));
  rel(c[1] / c[0], 2, 0.05, 'рост с амплитудой');
  rel(c[2] / c[1], 2, 0.05, 'рост с амплитудой');
  for (const g of [d(0.1, 1), d(0.1, 5)]) rel(gridMass(g), gridMass(w.cosmos.grid), 1e-9, 'масса');
  const centre = g => {
    const s = spectrum(g),
      rows = Array.isArray(s) ? s : Object.values(s)[0];
    let n = 0,
      q = 0;
    for (const r of rows) {
      const k = r.k,
        p = r.power ?? r.p;
      n += k * p;
      q += p;
    }
    return n / q;
  };
  assert.ok(centre(d(0.1, 1)) > centre(d(0.1, 6)), 'короткая длина — мельче волны');
  deny(w, 'grid.disturb', { amplitude: 0.1, length: -1, slope: 0 });
  deny(w, 'grid.disturb', { amplitude: NaN, length: 1, slope: 0 });
});

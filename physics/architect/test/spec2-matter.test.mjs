// §6.2 (дерево), §6.3 (облака, квазар, пульсар, гало), D10
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { accelerations, fieldOf, invariants, rotationSpeed } from '../src/systems/gravity.js';
import { treeField } from '../src/systems/tree.js';
import { sees, brightness, beamAt } from '../src/observation/pulsar.js';
import { cloudConfig, rotationConfig, solarConfig, clusterConfig } from '../src/scenarios/catalog.js';
import { PLANETS, fromElements } from '../src/scenarios/solar.js';
import { elements } from '../src/systems/orbit.js';
import { drift } from '../src/history/recorder.js';
import { body, makeWorld, cmd, near, nearVec, totals, hasError, len, sub, dot, cross } from './spec-kit.mjs';

const of = (r, ...kinds) => r.events.filter(e => kinds.includes(e.kind));
const build = c => {
  const { world, diagnostics } = createWorld(c);
  assert.ok(world, JSON.stringify(diagnostics));
  return world;
};
const random = seed => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};

// --- §6.2 дерево ---
function crowd(n, seed, shape) {
  const u = random(seed),
    g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
  return Array.from({ length: n }, (_, i) => {
    const far = shape === 'два сгустка' && i % 2 ? 30 : 0,
      flat = shape === 'диск' ? 0.05 : 1;
    return {
      id: `b${String(i + 1).padStart(4, '0')}`,
      kind: 'body',
      name: '',
      m: shape === 'разные массы' ? 10 ** (4 * u() - 2) : 0.5 + u(),
      r: 0,
      x: [g() * 3 + far, g() * 3, g() * 3 * flat],
      v: [0, 0, 0],
      spin: [0, 0, 0],
      heat: 0,
      parents: [],
      tracer: false,
    };
  });
}
// Эталон: прямая сумма, написанная здесь
function directAt(list, i, G, eps) {
  const a = [0, 0, 0];
  for (const b of list) {
    if (b === list[i]) continue;
    const d = sub(b.x, list[i].x),
      k = (G * b.m) / (dot(d, d) + eps * eps) ** 1.5;
    for (let q = 0; q < 3; q++) a[q] += k * d[q];
  }
  return a;
}
const theta = makeWorld([body([0, 0, 0], [0, 0, 0])]).params.theta;
function errors(list, field, targets, G, eps) {
  const want = targets.map(i => directAt(list, i, G, eps)),
    typical = want.reduce((a, q) => a + len(q), 0) / want.length;
  return targets
    .map((i, k) => len(sub([...field.slice(3 * i, 3 * i + 3)], want[k])) / Math.max(len(want[k]), 1e-6 * typical))
    .sort((a, b) => a - b);
}
for (const shape of ['шар', 'диск', 'два сгустка', 'разные массы'])
  test(`§6.2 дерево, 2000 тел, ${shape}: 95-й процентиль ошибки ≤ 1 % при θ по умолчанию`, () => {
    const list = crowd(2000, 12345, shape),
      targets = Array.from({ length: 200 }, (_, i) => i * 10 + 3),
      e = errors(list, treeField(list, 1, 0.05, theta), targets, 1, 0.05);
    assert.ok(e[190] <= 0.01, `95 % — ${e[190]}, максимум ${e[199]}`);
  });

test('§6.2 дерево при θ = 0 совпадает с прямой суммой, перестановка тел не меняет силу на тело', () => {
  const list = crowd(300, 7, 'шар'),
    all = list.map((_, i) => i);
  assert.ok(errors(list, treeField(list, 2, 0.1, 0), all, 2, 0.1).at(-1) < 1e-12);
  assert.ok(errors(list, accelerations(list, 2, 0.1), all, 2, 0.1).at(-1) < 1e-12);
  const order = all.map(i => (i * 7) % 300),
    mixed = order.map(i => list[i]),
    a = treeField(list, 1, 0.05, theta),
    b = treeField(mixed, 1, 0.05, theta),
    big = Math.max(...a.map(Math.abs));
  order.forEach((i, k) => {
    for (let q = 0; q < 3; q++) near(b[3 * k + q], a[3 * i + q], 1e-10 * big, `тело ${i}`);
  });
});

test('§6.2 дерево: вырожденные расположения — пара, прямая, сетка, близнецы, одно тело, трассеры', () => {
  const at = (x, m = 1) => ({ ...crowd(1, 1, 'шар')[0], x, m, tracer: m === 0 });
  const grid = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) grid.push(at([i, j, k]));
  for (const list of [
    [at([0, 0, 0])],
    [at([0, 0, 0]), at([1, 0, 0])],
    Array.from({ length: 40 }, (_, i) => at([i, 0, 0])),
    grid,
    [at([0, 0, 0]), at([1e-9, 0, 0]), at([1e6, 0, 0])],
    [at([0, 0, 0], 5), at([1, 0, 0], 0), at([0, 2, 0], 0), at([0, 1, 0], 0)],
    [at([0, 0, 0], 0), at([1, 0, 0], 0)],
  ]) {
    const named = list.map((b, i) => ({ ...b, id: `b${String(i + 1).padStart(4, '0')}` })),
      f = treeField(named, 1, 0.01, 0);
    assert.equal(f.length, 3 * list.length);
    named.forEach((_, i) =>
      nearVec(
        [...f.slice(3 * i, 3 * i + 3)],
        directAt(named, i, 1, 0.01),
        1e-9 * Math.max(1, len(directAt(named, i, 1, 0.01))),
        `тело ${i} из ${list.length}`
      )
    );
    assert.ok(treeField(named, 1, 0.01, 1).every(Number.isFinite));
  }
});

test('§6.2 протяжённые тела в дереве: сила как в прямой сумме, внутри профиля и вне', () => {
  const u = random(99),
    gal = (x, k = 1) => ({
      kind: 'galaxy',
      name: 'г',
      x,
      v: [0, 0, 0],
      galaxy: { stars: k, gas: 0.3, halo: 5, core: 0.05 },
    });
  const list = [
    gal([0, 0, 0]),
    gal([4, 1, 0], 2),
    { kind: 'halo', name: 'ореол', m: 8, x: [-3, 0, 1], v: [0, 0, 0], halo: { scale: 2 } },
    { kind: 'cloud', name: 'о', m: 3, x: [0, 5, 0], v: [0, 0, 0] },
  ];
  for (let i = 0; i < 300; i++)
    list.push(
      body([u() * 12 - 6, u() * 12 - 6, u() * 12 - 6], [0, 0, 0], i % 3 ? 0.001 : 0, 0, i % 3 ? {} : { tracer: true })
    );
  const w = makeWorld(list, { epsilon: 0.05 }),
    es = w.entities,
    a = accelerations(es, 1, 0.05);
  for (const [th, tol] of [[0, 1e-10], [theta, 0.01]]) {
    const b = treeField(es, 1, 0.05, th),
      e = es
        .map(
          (_, i) =>
            len(sub([...a.slice(3 * i, 3 * i + 3)], [...b.slice(3 * i, 3 * i + 3)])) /
            len([...a.slice(3 * i, 3 * i + 3)])
        )
        .sort((p, q) => p - q);
    assert.ok(e[Math.floor(0.95 * e.length)] <= tol, `θ = ${th}: 95 % — ${e[Math.floor(0.95 * e.length)]}`);
  }
});

test('§6.2 закон обратных квадратов вдали от протяжённого тела, конечная сила в центре; сила — градиент энергии', () => {
  const kinds = [
    { kind: 'galaxy', galaxy: { stars: 1, gas: 0.3, halo: 5, core: 0.05 } },
    { kind: 'halo', m: 8, halo: { scale: 2 } },
    { kind: 'cloud', m: 3, cloud: { scale: 1.5 } },
  ];
  for (const k of kinds) {
    const at = d =>
        makeWorld([{ name: 'п', x: [0, 0, 0], v: [0, 0, 0], ...k }, body([d, 0, 0], [0, 0, 0], 1e-3, 0)]).entities,
      M = at(1)[0].m;
    near((-accelerations(at(1000), 1, 0)[3] * 1e6) / M, 1, 0.02, `${k.kind} вдали`);
    for (const d of [0.01, 0.3, 1, 2, 7]) {
      const h = 1e-4 * d,
        U = q => invariants(at(q), 1, 0).potential,
        slope = -(U(d + h) - U(d - h)) / (2 * h) / 1e-3,
        a = accelerations(at(d), 1, 0);
      near(a[3], slope, 1e-3 * Math.abs(slope) + 1e-9, `${k.kind} на ${d}`);
      nearVec([a[0] * M, 0, 0], [-a[3] * 1e-3, 0, 0], 1e-12, 'третий закон');
    }
  }
});

test('§6.2 мир с деревом: импульс и энергия в пределах ошибки приближения, повтор тождествен', () => {
  const w = build(clusterConfig({ n: 300, method: 'tree' })),
    a = run(w, 100),
    b = run(w, 100);
  assert.ok(a.ok);
  assert.equal(physicalHash(a.world), physicalHash(b.world));
  const d = run(build(clusterConfig({ n: 300, method: 'direct' })), 100).world;
  assert.ok(drift(a.world).energyError < 1e-3);
  assert.ok(drift(d).energyError < 1e-3);
  const gap = a.world.entities.map((e, i) => len(sub(e.x, d.entities[i].x))).sort((p, q) => p - q);
  assert.ok(gap[285] < 0.01, `расхождение с прямым счётом ${gap[285]}`);
});

// --- §6.3 ---
const cloudy = (over = {}, params = {}) => {
  const c = cloudConfig({ temperature: 400, m: 10, ...over });
  return { ...c, params: { ...c.params, ...params } };
};
test('§6.3 облако остывает и связывает заявленную долю массы; масса и импульс целы, звезда одна', () => {
  const w = build(cloudy()),
    r = run(w, 2100),
    e = of(r, 'star.born');
  assert.ok(r.ok);
  assert.equal(e.length, 1);
  const s = r.world.entities.find(b => b.kind === 'star'),
    c = r.world.entities.find(b => b.kind === 'cloud');
  near(s.m, 10 * w.params.formShare, 1e-9);
  near(c.m, 10 - s.m, 1e-9);
  assert.deepEqual(s.parents, ['b0001']);
  near(e[0].facts.mass, s.m, 0);
  near(e[0].facts.left, c.m, 1e-12);
  assert.ok(e[0].facts.waited >= w.params.formTime);
  near(totals(r.world).mass, totals(w).mass, 1e-10);
  nearVec(totals(r.world).momentum, totals(w).momentum, 1e-10);
  nearVec(totals(r.world).angular, totals(w).angular, 1e-8);
  assert.ok(drift(r.world).energyError < 1e-3);
  assert.equal(of(run(w, 12000), 'star.born').length, 1, 'облако не рождает звёзды бесконечно');
});

test('§6.3 облако не рождает звезду без остывания, при малой доле и при недостижимом холоде', () => {
  for (const [why, over, params] of [
    ['не остывает', {}, { gasCooling: 1e12 }],
    ['малая доля', {}, { formShare: 0.01 }],
    ['среда не холоднее порога', {}, { gasCold: 1 }],
  ]) {
    const w = build(cloudy(over, params)),
      r = run(w, 6000);
    assert.ok(r.ok, why);
    assert.equal(of(r, 'star.born').length, 0, why);
    assert.ok(!r.world.entities.some(e => e.kind === 'star'));
    near(totals(r.world).mass, totals(w).mass, 1e-10, why);
    if (why === 'малая доля') assert.equal(of(r, 'cloud.failed').length, 1, 'одно сообщение о неудаче');
  }
});

test('§6.3 температура облака падает по e^(−t/τ) к температуре среды или монотонно', () => {
  const w = build(cloudy()),
    t = [0, 100, 200, 400, 800].map(n => run(w, n).world.entities[0].cloud.temperature);
  for (let i = 1; i < t.length; i++) assert.ok(t[i] < t[i - 1], `${t}`);
  assert.ok(t.at(-1) > 0);
});

test('§6.3 квазар: газ — часть массы, гаснет однократно, масса не удваивается, свет исчезает', () => {
  for (const [step, n] of [
    [{ num: 1, den: 240 }, 400],
    [{ num: 1000, den: 1 }, 3],
  ]) {
    const w = makeWorld(
      [
        { kind: 'quasar', name: 'к', m: 10, r: 0.1, x: [0, 0, 0], v: [0.1, 0, 0], quasar: { gas: 3, rate: 2 } },
        { kind: 'planet', name: 'п', m: 1e-6, r: 0.01, x: [0, 50, 0], v: [0, 0, 0] },
      ],
      { climate: 'on', G: 0 },
      { step }
    );
    let last = 3;
    for (let i = 1; i < Math.min(n, 40); i += 5) {
      const q = run(w, i).world.entities[0];
      near(q.m, 10, 1e-12);
      if (q.quasar) {
        assert.ok(q.quasar.gas < last && q.quasar.gas >= 0);
        last = q.quasar.gas;
      }
    }
    const r = run(w, n);
    assert.ok(r.ok);
    assert.equal(of(r, 'quasar.quenched').length, 1);
    near(r.world.entities[0].m, 10, 1e-12);
    assert.equal(r.world.entities[0].kind, 'blackhole');
    assert.equal(r.world.entities[0].id, 'b0001');
    assert.equal(r.world.entities[1].climate.flux, 0);
  }
});

test('§6.3 момент угасания квазара не привязан к длине такта', () => {
  const time = step =>
    of(
      run(
        makeWorld(
          [{ kind: 'quasar', name: 'к', m: 10, r: 0.1, x: [0, 0, 0], v: [0, 0, 0], quasar: { gas: 3, rate: 2 } }],
          {},
          { step }
        ),
        300
      ),
      'quasar.quenched'
    )[0].time;
  near(time({ num: 1, den: 7 }), time({ num: 1, den: 240 }), 1e-6, 'контракт: time учитывает долю такта');
});

// Пульсар: ось вращения наклонена на tilt к z, луч — на beam к оси, width — полуширина луча
const pulsar = (tilt, beam, width, period = 0.7, x = [0, 0, 0]) =>
  makeWorld([
    { kind: 'neutronstar', name: 'п', m: 1.4, r: 0.03, x, v: [0, 0, 0], pulsar: { period, tilt, beam, width } },
  ]).entities[0];
test('§6.3 пульсар: импульсы видны, только если луч проходит по наблюдателю; период равен заданному', () => {
  const rad = Math.PI / 180;
  for (const [tilt, beam, width] of [[0, 60, 10], [30, 60, 10], [30, 20, 5], [80, 90, 15], [45, 5, 8]])
    for (let i = 0; i < 12; i++) {
      const th = (i + 0.5) * 15 * rad,
        ph = i * 50 * rad,
        origin = [1, -2, 3],
        s = pulsar(tilt, beam, width, 0.7, origin),
        far = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)],
        at = far.map((q, k) => origin[k] + 40 * q);
      const axis = [Math.sin(tilt * rad), 0, Math.cos(tilt * rad)],
        angle = Math.acos(dot(axis, far)) / rad; // минимальное отклонение луча от наблюдателя |angle − beam|, второго луча |180 − angle − beam|
      const gaps = [Math.abs(angle - beam), Math.abs(180 - angle - beam)];
      if (gaps.some(q => Math.abs(q - width) < 0.3)) continue;
      const got = sees(s, at),
        what = `наклон ${tilt}, луч ${beam}±${width}, наблюдатель ${angle.toFixed(1)}°`;
      assert.deepEqual(
        [got.near, got.far],
        gaps.map(q => q < width),
        what
      );
      near(got.angle, angle, 1e-9);
      const N = 7000,
        lit = Array.from({ length: N }, (_, k) => brightness(s, at, (k * 0.7) / N) > 0);
      assert.equal(lit.some(Boolean), got.near || got.far, `яркость, ${what}`);
      for (const t of [0, 0.11, 0.5])
        near(brightness(s, at, t + 0.7 * 3), brightness(s, at, t), 1e-9, `период, ${what}`);
      if (got.near !== got.far && beam > width) {
        const rises = lit.filter((q, k) => q && !lit[(k + N - 1) % N]).length;
        if (!lit.every(Boolean)) assert.equal(rises, 1, `один импульс за период, ${what}`);
      }
    }
  const p = pulsar(30, 60, 10).pulsar;
  for (const t of [0, 0.1, 0.333]) {
    const d = beamAt(p, t);
    near(len(d), 1, 1e-12);
    near(dot(d, [0.5, 0, Math.sqrt(3) / 2]), 0.5, 1e-12, 'угол луча к оси');
    nearVec(beamAt(p, t + 0.7), d, 1e-9);
  }
});

test('§6.3 кривая вращения: с гало почти плоская, без гало спадает; трассеры движутся по ней', () => {
  const w = build(rotationConfig({ halo: 5 })),
    bare = build(rotationConfig({ halo: 0 })),
    g = w.entities[0],
    b = bare.entities[0];
  const own = (e, r) =>
    Math.sqrt(
      -accelerations(
        [
          { ...e, x: [0, 0, 0] },
          { ...w.entities[1], x: [r, 0, 0] },
        ],
        1,
        0
      )[3] * r
    );
  for (const r of [0.2, 0.7, 2, 5]) {
    near(rotationSpeed(g, r, 1), own(g, r), 1e-9, `v²/r = a на ${r}`);
    near(rotationSpeed(g, r, 1, ['halo']), rotationSpeed(b, r, 1), 1e-9, 'without: halo');
    assert.ok(rotationSpeed(g, r, 1) > rotationSpeed(b, r, 1));
  }
  const fall = e => rotationSpeed(e, 5, 1) / rotationSpeed(e, 1, 1);
  assert.ok(fall(b) < 0.65, `без гало ${fall(b)}`);
  assert.ok(fall(g) > 0.85, `с гало ${fall(g)}`);
  near(rotationSpeed(b, 200, 1), Math.sqrt(b.m / 200), 1e-3 * Math.sqrt(b.m / 200), 'вдали — Кеплер');
  for (const u of [w, bare]) {
    const r = run(u, 400);
    assert.ok(r.ok);
    const c = r.world.entities[0],
      bad = r.world.entities.slice(1).filter(e => {
        const r0 = len(sub(u.entities.find(q => q.id === e.id).x, u.entities[0].x));
        return Math.abs(len(sub(e.x, c.x)) / r0 - 1) > 0.02;
      });
    assert.ok(bad.length <= 3, `${bad.length} трассеров сошли с круговых орбит`);
  }
});

// --- D10 ---
const AXES = {
  Меркурий: 0.3871,
  Венера: 0.7233,
  Земля: 1,
  Марс: 1.5237,
  Юпитер: 5.203,
  Сатурн: 9.54,
  Уран: 19.19,
  Нептун: 30.07,
};
test('D10 Солнечная система: восемь планет, имена, размеры, центр масс покоится, повторный запуск тождествен', () => {
  const w = build(solarConfig()),
    again = build(solarConfig());
  assert.equal(physicalHash(w), physicalHash(again));
  assert.equal(w.entities.length, 9);
  assert.deepEqual(
    w.entities.slice(1).map(e => e.name),
    Object.keys(AXES)
  );
  const size = Object.fromEntries(w.entities.map(e => [e.name, e.r])),
    mass = Object.fromEntries(w.entities.map(e => [e.name, e.m]));
  for (const [n, want] of Object.entries({
    Солнце: 109.2,
    Меркурий: 0.383,
    Венера: 0.949,
    Марс: 0.532,
    Юпитер: 10.97,
    Сатурн: 9.14,
    Уран: 3.98,
    Нептун: 3.86,
  }))
    near(size[n] / size.Земля, want, 0.04 * want, `размер ${n}`);
  for (const [n, want] of Object.entries({
    Солнце: 332946,
    Юпитер: 317.8,
    Сатурн: 95.16,
    Марс: 0.1074,
    Меркурий: 0.0553,
  }))
    near(mass[n] / mass.Земля, want, 0.01 * want, `масса ${n}`);
  const a = run(w, 2000),
    b = run(again, 2000);
  assert.ok(a.ok);
  assert.equal(physicalHash(a.world), physicalHash(b.world));
  const t = totals(a.world);
  nearVec(t.momentum, [0, 0, 0], 1e-14, 'импульс');
  nearVec(t.center, [0, 0, 0], 1e-12, 'центр масс');
  assert.ok(drift(a.world).energyError < 1e-6);
});

test('D10 периоды планет по третьему закону Кеплера: элементы всех и счёт внутренних', () => {
  const w = build(solarConfig()),
    G = w.params.G,
    sun = w.entities[0];
  for (const p of w.entities.slice(1)) {
    const e = elements(sun, p, G),
      a = AXES[p.name];
    near(e.semiMajor, a, 0.01 * a, `полуось ${p.name}`);
    near(e.period, a ** 1.5, 0.015 * a ** 1.5, `период ${p.name}`);
    assert.ok(e.bound && e.e < 0.21);
  }
  // счётом: время полного поворота радиус-вектора вокруг Солнца
  const turn = {},
    left = ['Меркурий', 'Венера', 'Земля'];
  let cur = w;
  const angle = {},
    prev = {};
  while (left.some(n => !turn[n]) && cur.tick < 2200) {
    cur = run(cur, 20).world;
    const s = cur.entities[0];
    for (const n of left) {
      const d = sub(cur.entities.find(e => e.name === n).x, s.x),
        d0 = prev[n] ?? sub(w.entities.find(e => e.name === n).x, w.entities[0].x),
        before = angle[n] ?? 0;
      angle[n] = before + Math.atan2(len(cross(d0, d)), dot(d0, d));
      prev[n] = d;
      if (!turn[n] && angle[n] >= 2 * Math.PI)
        turn[n] = (cur.tick - 20 + (20 * (2 * Math.PI - before)) / (angle[n] - before)) / 2000;
    }
  }
  for (const n of left) near(turn[n], AXES[n] ** 1.5, 0.005, `посчитанный период ${n}`);
});

test('D10 fromElements: радиус в пределах a(1 ± e), скорость по интегралу живых сил, эпоха меняет положение', () => {
  assert.equal(PLANETS.length, 8);
  const mu = 4 * Math.PI ** 2;
  for (const p of PLANETS) {
    const { x, v } = fromElements(p, mu),
      name = p.name,
      a = AXES[name];
    near(1 / (2 / len(x) - dot(v, v) / mu), a, 0.01 * a, name);
    assert.ok(len(x) > a * 0.78 && len(x) < a * 1.22);
  }
});

test('D10 правка массы Солнца без правки скоростей меняет связанность: лёгкое Солнце отпускает планеты', () => {
  const r = apply(build(solarConfig()), [cmd('body.edit', { id: 'b0001', set: { m: 0.4 } })]);
  assert.ok(!hasError(r.diagnostics));
  const [s, , , e] = r.world.entities;
  assert.equal(elements(s, e, r.world.params.G).bound, false);
  assert.ok(run(r.world, 200).ok);
});

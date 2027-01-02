// Независимая проверка A: §5, 6, 7, 15.2. Эталоны посчитаны здесь же — квадратурой, численной производной или другой схемой, — а не взяты из кода.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createWorld, physicalHash, LIMITS } from '../src/core/world.js';
import { step, run } from '../src/core/step.js';
import { apply } from '../src/core/commands.js';
import { uniform2, normal2, hazard } from '../src/core/philox.js';
import { PARAMS, PROFILES } from '../src/laws/params.js';
import { accelerations, massParts, potentialEnergy, rotationSpeed } from '../src/systems/gravity.js';
import { treeField } from '../src/systems/tree.js';
import { stringField } from '../src/systems/strings.js';
import { fluctuation, runGrid, makeGrid } from '../src/systems/structure.js';
import { heatStep, equilibrium, covered, coolingOf, zone } from '../src/laws/climate.js';
import { fluxAt } from '../src/systems/climate.js';
import { runQuasars } from '../src/systems/quasars.js';
import { quasarLight } from '../src/laws/stellar.js';
import { runClouds } from '../src/systems/clouds.js';
import { runGalaxies } from '../src/systems/galaxies.js';
import { advanceScale, hubble, logScale, phaseOf } from '../src/laws/cosmology.js';
import { measures } from '../src/core/cosmos.js';
import { runGeometry, makeGeometry } from '../src/systems/geometry.js';
import { runBranes } from '../src/systems/branes.js';
import { exchangeChance, emergentism } from '../src/paradigms/emergentism.js';
import { upChance } from '../src/paradigms/twolevel.js';
import { brightness, sees } from '../src/observation/pulsar.js';
import { KIND_INFO } from '../src/laws/components.js';
import { createHost } from '../src/runtime/host.js';
import { createTimeline, advance, issue } from '../src/history/timeline.js';
import { experimentFile, readFile, restoreExperiment, worldFile } from '../src/io/files.js';
import { createQuality } from '../src/view/quality.js';
import { pairConfig, SCENARIOS } from '../src/scenarios/catalog.js';

const ORB = 'orbital.dimensionless.v1',
  H = 1 / 240;
const make = c => {
  const r = createWorld({ profile: ORB, seed: 'sweep-A', ...c });
  assert.ok(r.world, JSON.stringify(r.diagnostics));
  return r.world;
};
const cosmic = (params = {}, cosmos = {}) => make({ profile: 'cosmic.v1', params, cosmos });
const near = (a, b, e, m = '') =>
  assert.ok(Math.abs(a - b) <= e * Math.max(1e-300, Math.abs(b)), `${m} получено ${a}, ждали ${b}`);
const body = (name, m, r, x, v, more = {}) => ({ kind: 'body', name, m, r, x, v, ...more });
/** Путь за один такт при G = 0: из from в to. */
const fly = (name, from, to, more = {}) =>
  body(
    name,
    more.m ?? 1,
    more.r ?? 0.01,
    from,
    to.map((c, i) => (c - from[i]) / H),
    {}
  );

// ---------- §5 ----------
test('§5.1 неудавшееся и нулевое значение скорости просмотра не стирает последнюю; такт мира от скорости не зависит', () => {
  let t = 0;
  const host = createHost({ post: () => {}, now: () => (t += 5) });
  host.handle({ type: 'new', config: pairConfig() });
  host.handle({ type: 'speed', value: 3 });
  host.handle({ type: 'speed', value: 0 });
  host.handle({ type: 'play', on: true });
  host.handle({ type: 'play', on: false });
  host.handle({ type: 'play', on: true });
  const f = host.frame();
  assert.equal(f.speed, 3);
  assert.deepEqual(f.step, { num: 1, den: 240 });
});
test('§5.1 очередь тактов ограничена: после долгого простоя исполнитель не догоняет часы устройства', () => {
  let t = 0;
  const host = createHost({ post: () => {}, now: () => t });
  host.handle({ type: 'new', config: pairConfig() });
  host.handle({ type: 'play', on: true });
  host.pump();
  t += 60000;
  host.pump();
  assert.ok(host.frame().tick <= 60, `за минуту простоя сделано тактов: ${host.frame().tick}`);
});
test('§15.2, 5.1: порция расчёта прерывается по времени, а не только каждые 32 такта', () => {
  let t = 0;
  const host = createHost({ post: () => {}, now: () => (t += 50) });
  host.handle({ type: 'new', config: pairConfig() });
  host.handle({ type: 'speed', value: 1 });
  host.handle({ type: 'play', on: true });
  host.pump();
  t += 2000;
  const a = host.frame().tick;
  host.pump(); // каждый взгляд на часы показывает, что отведённые 10 мс уже вышли
  assert.ok(
    host.frame().tick - a <= 4,
    `сделано тактов подряд: ${host.frame().tick - a}; при 2000 телах (42 мс на такт) это больше секунды без ответа на команды`
  );
});
test('§5.2 п. 3: после слияния контакты пересматриваются только на оставшейся части такта', () => {
  // A и B встретятся в начале координат при u ≈ 0,89; C прошло через эту точку при u = 0,1 и к моменту удара уже далеко
  const w = make({
      params: { G: 0 },
      bodies: [
        fly('A', [-0.9, 0, 0], [0.1, 0, 0]),
        fly('B', [0.9, 0, 0], [-0.1, 0, 0]),
        fly('C', [0, -0.1, 0], [0, 0.9, 0]),
      ],
    }),
    r = step(w);
  assert.ok(r.ok);
  assert.deepEqual(
    r.events.filter(e => e.kind === 'body.merged').map(e => e.participants.slice(0, 2)),
    [['b0001', 'b0002']]
  );
  assert.ok(
    r.world.entities.some(b => b.name === 'C'),
    'C поглощено слившимся телом, хотя в момент слияния было на расстоянии 0,79 при сумме радиусов 0,03'
  );
});
test('§5.2 п. 3: событие, случившееся в такте раньше, исполняется раньше: портал при u = 0,2, стена за ним при u = 0,8', () => {
  const go = gates =>
    step(
      make({
        params: { G: 0 },
        bodies: [fly('Гость', [0, 0, 0], [0.1, 0, 0], { r: 0.005 }), body('Стена', 1, 0.005, [0.09, 0, 0], [0, 0, 0])],
        ...(gates
          ? {
              structures: {
                gates: [
                  {
                    a: { x: [0.02, 0, 0], n: [-1, 0, 0], r: 0.05 },
                    b: { x: [50, 0, 0], n: [1, 0, 0], r: 0.05 },
                    delay: 1,
                  },
                ],
              },
            }
          : {}),
      })
    );
  assert.ok(
    go(false).events.some(e => e.kind === 'body.merged'),
    'без портала удар есть'
  );
  assert.deepEqual(
    go(true).events.map(e => e.kind),
    ['gate.entered'],
    'тело вошло в портал до стены'
  );
});
test('§5.2 п. 3: при равенстве времени порядок захват → столкновение', () => {
  const w = make({
    params: { G: 0, horizon: 0.01 },
    bodies: [
      body('Камень', 1, 0.01, [-0.5, 0, 0], [0, 0, 0]),
      fly('Гость', [0, -0.5, 0], [0, 0.5, 0]),
      { kind: 'blackhole', name: 'Дыра', m: 1, r: 0.01, x: [0.5, 0, 0], v: [-0.5 / H, 0, 0] },
    ],
  });
  const r = step({ ...w, entities: w.entities.map(b => (b.name === 'Камень' ? { ...b, v: [0.5 / H, 0, 0] } : b)) }),
    e = r.events.filter(x => x.kind === 'body.merged');
  assert.equal(e[0].facts.capture, true);
});
test('§5.2: остановка на столкновении называет место конфликта, а не конец пути тела', () => {
  const r = step(
      make({
        params: { G: 0, contact: 'halt' },
        bodies: [fly('A', [-0.2, 0, 0], [0.8, 0, 0]), fly('B', [0.2, 0, 0], [-0.8, 0, 0])],
      })
    ),
    at = r.world.halted.facts.at;
  assert.ok(Math.hypot(...at) < 0.03, `удар в начале координат, а названо ${JSON.stringify(at)}`);
});
test('§5.2: предел контактов достижим и при превышении такт делится пополам, а не обрывается', () => {
  const src = fs.readFileSync(new URL('../src/systems/contacts.js', import.meta.url), 'utf8'),
    limit = Number(/MAX_EVENTS = (\d+)/.exec(src)?.[1] ?? 0);
  assert.ok(
    limit < LIMITS.bodies - 1,
    `предел ${limit} больше числа возможных слияний ${LIMITS.bodies - 1}: до него не дойти, деления такта по контактам нет`
  );
});
test('§5.2: velocity Verlet обратим — назад по своим следам, без смещения', () => {
  const w = make({
    params: { G: 1 },
    bodies: [
      body('a', 1, 0, [0, 0, 0], [0, 0, 0]),
      body('b', 0.3, 0, [1, 0, 0], [0, 1, 0]),
      body('c', 0.2, 0, [-2, 0, 0.3], [0, -0.7, 0]),
    ],
  });
  let x = run(w, 800).world;
  x = make({
    params: { G: 1 },
    bodies: x.entities.map(b =>
      body(
        b.name,
        b.m,
        0,
        b.x,
        b.v.map(c => -c)
      )
    ),
  });
  x = run(x, 800).world;
  x.entities.forEach((b, i) =>
    b.x.forEach((c, k) => assert.ok(Math.abs(c - w.entities[i].x[k]) < 1e-10, `${b.name}: ${c}`))
  );
});
test('§5.3 равномерные и нормальные величины: среднее, дисперсия, независимость пары и соседних адресов', () => {
  const n = 40000,
    at = (i, k = 'a') => ({ seed: 's', system: 't', lineage: k, kind: 'x', tick: i });
  let m = 0,
    v = 0,
    c = 0,
    l = 0,
    z = 0,
    z2 = 0;
  for (let i = 0; i < n; i++) {
    const [a, b] = uniform2(at(i)),
      [p] = uniform2(at(i, 'b')),
      [q, r] = normal2(at(i));
    m += a;
    v += (a - 0.5) ** 2;
    c += (a - 0.5) * (b - 0.5);
    l += (a - 0.5) * (p - 0.5);
    z += q;
    z2 += q * q + r * r;
  }
  near(m / n, 0.5, 0.01);
  near(v / n, 1 / 12, 0.02);
  assert.ok(Math.abs(c / n) < 0.002 && Math.abs(l / n) < 0.002);
  assert.ok(Math.abs(z / n) < 0.02);
  near(z2 / n, 2, 0.02);
});
test('§5.3 вероятность события за такт — 1 − exp(−λΔt): обмен и забывание у эмерджентизма', () => {
  const h = 0.1;
  for (const rate of [0.5, 5, 10])
    near(
      exchangeChance({ exchangeRate: rate, feedback: 0 }, h, 0),
      1 - Math.exp(-rate * h),
      1e-9,
      `обмен, λ = ${rate}:`
    );
});
test('§5.3 забывание с λ = 5 за такт 0,1 теряет 39 % знаний, а не 50 %', () => {
  const p = {
    ...Object.fromEntries(PROFILES['event.network.v1'].params.map(k => [k, PARAMS[k].def])),
    paradigm: 'emergentism',
    forgetRate: 5,
    exchangeRate: 0,
  };
  let lost = 0,
    all = 0;
  for (let s = 0; s < 30; s++) {
    const nodes = Array.from({ length: 100 }, (_, i) => ({
        id: 'n' + String(i + 1).padStart(4, '0'),
        name: 'x',
        facts: [1, 2],
      })),
      net = emergentism.step(
        { counters: { node: 100, group: 0 }, nodes, edges: [], groups: [] },
        { p, t: 0, h: 0.1, tick: s, seed: 'f', emit: () => {} }
      );
    for (const q of net.nodes) {
      all++;
      if (q.facts.length < 2) lost++;
    }
  }
  near(hazard(5, 0.1), 0.3934693, 1e-6);
  assert.ok(Math.abs(lost / all - 0.3935) < 0.03, `доля забывших ${lost / all}`);
});
test('§5.3 при расхождении пересчёта отчёт называет первый несовпавший снимок', () => {
  const tl = createTimeline(createWorld(pairConfig()).world);
  advance(tl, 100);
  issue(tl, { id: 'c1', tick: 100, seq: 1, kind: 'body.edit', payload: { id: 'b0002', set: { v: [0, 0.9, 0] } } });
  advance(tl, 6000);
  const d = JSON.parse(JSON.stringify(experimentFile(tl, { title: 'x' })));
  d.branches[0].log[0].command.payload.set.v[1] = 0.8; // чужая арифметика: правка даёт другое движение
  const row = restoreExperiment(d).report[0];
  assert.equal(row.match, false);
  const at = Object.entries(row)
    .filter(([k]) => !['ticks'].includes(k))
    .find(([, v]) => typeof v === 'number' || (v && typeof v === 'object'));
  assert.ok(at, `в отчёте только итог: ${Object.keys(row).join(', ')}`);
});
test('§5.3 в файле опыта записано, какой математикой он посчитан', () => {
  const f = JSON.stringify(experimentFile(createTimeline(createWorld(pairConfig()).world), { title: 'x' }));
  assert.match(
    f,
    /"(math|runtime|platform|environment|arithmetic|mathVersion|rng|rngVersion)"/i,
    'нет ни версии математических функций, ни среды: при расхождении причину не назвать'
  );
});

// ---------- §6.1–6.2 ----------
test('§6.1 планетный профиль: G = 4π², c, 2G/c² и радиус Солнца по независимым постоянным', () => {
  const d = PROFILES['planetary.v1'].defaults,
    au = 1.495978707e11,
    yr = 365.25 * 86400;
  near(d.G, 4 * Math.PI ** 2, 1e-12);
  near(d.c, (299792458 * yr) / au, 1e-6);
  near(d.horizon, (2 * d.G) / d.c ** 2, 1e-3);
  near(d.starRadius, 6.957e8 / au, 1e-4);
});
const grad = (f, x, h = 1e-5) =>
  x.map((_, k) => {
    const a = [...x],
      b = [...x];
    a[k] += h;
    b[k] -= h;
    return (f(a) - f(b)) / (2 * h);
  });
test('§6.2 сила равна минус градиенту энергии: точки, смягчение, галактики с гало и ядром', () => {
  const G = 1.7,
    eps = 0.2,
    gal = { stars: 1, gas: 0.3, halo: 5, core: 0.05, starScale: 0.5, gasScale: 0.7, haloScale: 2 },
    list = [
      { id: 'b0001', m: 2, x: [0, 0, 0] },
      { id: 'b0002', m: 6.35, x: [1, 0.4, -0.3], galaxy: gal },
      { id: 'b0003', m: 3, x: [-0.5, 1, 0.2], halo: { scale: 0.8 } },
      { id: 'b0004', m: 1, x: [0.3, -0.8, 0.5] },
    ];
  const a = accelerations(list, G, eps);
  list.forEach((b, i) => {
    const g = grad(
      x =>
        potentialEnergy(
          list.map(o => (o === b ? { ...b, x } : o)),
          G,
          eps
        ),
      b.x
    );
    g.forEach((c, k) => near(a[i * 3 + k] * b.m, -c, 1e-6, b.id));
  });
});
test('§6.2 дерево: поправка вторых моментов верна по знаку и величине — остаток падает как третья степень расстояния', () => {
  const far = Array.from({ length: 40 }, (_, i) => ({
      id: 'b' + String(i + 2).padStart(4, '0'),
      m: 1 + (i % 3),
      x: [Math.cos(i * 2.4) * (1 + i / 60), 0.5 * Math.sin(i * 1.7), 0.2 * Math.sin(i * 3.1)],
    })),
    M = far.reduce((s, b) => s + b.m, 0),
    C = [0, 1, 2].map(k => far.reduce((s, b) => s + b.m * b.x[k], 0) / M);
  const err = D => {
    const list = [{ id: 'b0001', m: 0, x: [6 * D, 2 * D, D] }, ...far],
      t = treeField(list, 1, 0, 0.6),
      e = accelerations(list, 1, 0),
      r = C.map((c, k) => c - list[0].x[k]),
      q = M / Math.hypot(...r) ** 3,
      E = Math.hypot(e[0], e[1], e[2]);
    return [
      Math.hypot(t[0] - e[0], t[1] - e[1], t[2] - e[2]) / E,
      Math.hypot(r[0] * q - e[0], r[1] * q - e[1], r[2] * q - e[2]) / E,
    ];
  };
  const [a, mono] = err(4),
    [b] = err(8);
  assert.ok(a < mono / 10, `с поправкой ${a}, без неё ${mono}`);
  assert.ok(a / b > 6, `при удвоении расстояния ошибка упала в ${a / b}`);
});
test('§6.3 кривая вращения: v² = r·|a| поля агрегата, без гало ниже', () => {
  const g = {
    kind: 'galaxy',
    id: 'b0001',
    m: 6.35,
    x: [0, 0, 0],
    galaxy: { stars: 1, gas: 0.3, halo: 5, core: 0.05, starScale: 0.5, gasScale: 0.7, haloScale: 2 },
  };
  for (const r of [0.3, 1, 4]) {
    const a = accelerations([g, { id: 'b0002', m: 0, x: [r, 0, 0] }], 1, 0);
    near(rotationSpeed(g, r, 1) ** 2, r * Math.abs(a[3]), 1e-12);
    assert.ok(rotationSpeed(g, r, 1, ['halo']) < rotationSpeed(g, r, 1));
  }
  assert.equal(massParts({ m: 1 }), null);
});
test('§6.3 струна: поле и потенциал отрезка равны сумме двадцати тысяч точек', () => {
  const s = { a: [3, -4, 0], b: [3, 4, 1], tension: 0.07, core: 0.1 },
    G = 1.3,
    p = [0.5, 1, 0.3],
    n = 20000,
    L = Math.hypot(0, 8, 1);
  let a = [0, 0, 0],
    u = 0;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      d = [0, 1, 2].map(k => s.a[k] + (s.b[k] - s.a[k]) * t - p[k]),
      r2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 + s.core ** 2,
      m = (s.tension * L) / n;
    u -= (G * m) / Math.sqrt(r2);
    a = a.map((c, k) => c + (G * m * d[k]) / r2 ** 1.5);
  }
  const f = stringField([s], G, p);
  near(f.u, u, 1e-7);
  f.a.forEach((c, k) => near(c, a[k], 1e-6));
});
test('§6.3 облако: сжатие da/dt = −√(Gm/a) и остывание против мелкого численного шага', () => {
  const p = {
    gasCooling: 2,
    gasCold: 30,
    gasDense: 1e9,
    formTime: 1,
    formShare: 0.3,
    G: 1,
    tau0: 1000,
    starRadius: 0.01,
  };
  let b = {
    id: 'b0001',
    kind: 'cloud',
    name: 'x',
    m: 4,
    x: [0, 0, 0],
    v: [0, 0, 0],
    spin: [0, 0, 0],
    heat: 0,
    cloud: { scale: 3, temperature: 30, speed: 0, metal: 0, glow: 0, dense: 0, settled: false },
  };
  for (let i = 0; i < 100; i++) b = runClouds([b], p, 0.01, () => 'x').bodies[0];
  let a = 3;
  for (let i = 0; i < 1e5; i++) {
    const k = a - Math.sqrt(4 / a) * 0.5e-5;
    a -= Math.sqrt(4 / k) * 1e-5;
  }
  near(b.cloud.scale, a, 1e-6);
  near(b.cloud.temperature, 30 * Math.exp(-0.5), 1e-12);
});
test('§6.3 квазар: газ и рост дыры против численного шага; яркость следует темпу падения', () => {
  let b = { id: 'b0001', kind: 'quasar', name: 'q', m: 2, quasar: { gas: 1.5, rate: 0.4 } };
  for (let i = 0; i < 100; i++) b = runQuasars([b], 0.01).bodies[0];
  let g = 1.5;
  for (let i = 0; i < 1e5; i++) {
    const k = g - 0.4 * (2 - g) * 0.5e-5;
    g -= 0.4 * (2 - k) * 1e-5;
  }
  near(b.quasar.gas, g, 1e-8);
  assert.equal(b.m, 2);
  // одинаковый темп на единицу массы, но дыры 0,1 и 1,9: падает в 19 раз больше — и светить должно во столько же раз ярче
  near(
    quasarLight({ gas: 0.1, rate: 0.4 }, 2) / quasarLight({ gas: 1.9, rate: 0.4 }, 2),
    19,
    1e-9,
    'отношение яркостей:'
  );
});
test('§6.3 галактики: торможение сохраняет импульс, момент и «движение + тепло»', () => {
  const g = { stars: 1, gas: 0.5, halo: 2, core: 0, starScale: 0.5, gasScale: 0.8, haloScale: 1 },
    mk = (id, x, v, k) => ({
      id,
      kind: 'galaxy',
      name: id,
      m: 3.5 * k,
      x,
      v,
      spin: [0, 0, 0],
      heat: 0,
      r: 0,
      galaxy: { ...g, stars: k, gas: 0.5 * k, halo: 2 * k },
    }),
    list = [mk('b0001', [0, 0, 0], [0, 0, 0], 1), mk('b0002', [1, 0.6, 0], [-1, 0.2, 0.1], 2)];
  const sum = l => {
    const q = [0, 0, 0, 0, 0, 0, 0, 0];
    for (const b of l) {
      const [x, y, z] = b.x,
        [u, v, w] = b.v;
      q[0] += b.m;
      q[1] += b.m * u;
      q[2] += b.m * v;
      q[3] += b.m * w;
      q[4] += b.m * (y * w - z * v) + b.spin[0];
      q[5] += b.m * (z * u - x * w) + b.spin[1];
      q[6] += b.m * (x * v - y * u) + b.spin[2];
      q[7] += (b.m * (u * u + v * v + w * w)) / 2 + b.heat;
    }
    return q;
  };
  const a = sum(list),
    drag = runGalaxies(
      list,
      [],
      { G: 1, epsilon: 0, galaxyDrag: 4, galaxyStrip: 0, mergeTime: 9 },
      0.01,
      1,
      () => 'b0003'
    ),
    b = sum(drag.bodies);
  a.forEach((c, i) => assert.ok(Math.abs(c - b[i]) < 1e-12 * 50, `${i}: ${c} → ${b[i]}`));
  assert.ok(drag.bodies[0].heat > 0);
  const c = runGalaxies(
      list,
      [],
      { G: 1, epsilon: 0, galaxyDrag: 4, galaxyStrip: 3, mergeTime: 9 },
      0.01,
      1,
      () => 'b0003'
    ),
    d = sum([...c.bodies, ...c.born]);
  for (let i = 0; i < 7; i++) assert.ok(Math.abs(a[i] - d[i]) < 1e-12 * 50, `со сдуванием, ${i}`);
});
test('§6.3 импульсы: период, который видит наблюдатель, зависит от ориентации — два луча дают вдвое чаще', () => {
  const star = { x: [0, 0, 0], pulsar: { period: 1, tilt: 0, beam: 90, width: 10 } },
    at = [5, 0, 0],
    s = sees(star, at);
  assert.ok(s.near && s.far);
  let n = 0,
    was = 0;
  for (let i = 0; i <= 1000; i++) {
    const b = brightness(star, at, 0.25 + i / 1000);
    if (b > 0.5 && was <= 0.5) n++;
    was = b;
  }
  assert.equal(n, 2);
});
test('§6.3 диаграмма импульсов подписывает наблюдаемый период', async () => {
  globalThis.document ??= {
    createElement: () => ({ append() {}, setAttribute() {} }),
    getElementById: () => null,
    querySelector: () => null,
  };
  const { paintDiagram } = await import('../src/view/diagrams.js'),
    said = [],
    g = new Proxy(
      {},
      { get: (_, k) => (k === 'fillText' ? s => said.push(String(s)) : () => ({ width: 0 })), set: () => true }
    ),
    star = {
      id: 'b0001',
      name: 'П',
      x: [0, 0, 0],
      v: [0, 0, 0],
      m: 1,
      pulsar: { period: 1, tilt: 0, beam: 90, width: 10 },
    };
  paintDiagram('pulses', g, 600, 200, {
    frame: { bodies: [star], t: 10, units: { length: 'L', time: 'T' }, params: {} },
    selected: 'b0001',
  });
  const line = said.find(s => /^период/.test(s));
  assert.match(line, /0,5/, `видны оба луча, импульсы идут через 0,5 T, а подписано «${line}»`);
});
test('§6.3 зонд: у него есть запас хода, и недостижимая цель кончается потерей', () => {
  const src = fs.readFileSync(new URL('../src/systems/society.js', import.meta.url), 'utf8'),
    made = /const q = \{\s*id: nid\('q'[^}]*\}/.exec(src)[0];
  assert.match(made, /range|fuel|reach|until|left/, `поля зонда: ${made}`);
});

// ---------- §6.4 ----------
const air = {
  albedo: 0.3,
  greenhouse: 0.395,
  transmission: 1,
  capacity: 1.9e-4,
  internal: 0,
  exchange: 2e-4,
  north: 255,
  south: 255,
};
test('§6.4 тепловой шаг: сходится к равновесию, совпадает с мелким явным счётом, порядок первый', () => {
  const F = 0.08;
  let c = { ...air, north: 200, south: 300 },
    x = 200,
    y = 300;
  const k = coolingOf(air),
    q = (0.7 * F) / 4,
    T = 0.05;
  for (let i = 0; i < 1e5; i++) {
    const a = x,
      b = y,
      d = T / 1e5 / air.capacity;
    x = a + d * (q - k * a ** 4 - air.exchange * (a - b));
    y = b + d * (q - k * b ** 4 - air.exchange * (b - a));
  }
  const go = n => {
      let p = c;
      for (let i = 0; i < n; i++) {
        const r = heatStep(p, F, F, T / n);
        p = { ...p, north: r.north, south: r.south };
      }
      return p;
    },
    e1 = Math.abs(go(200).north - x),
    e2 = Math.abs(go(400).north - x);
  near(go(4000).north, x, 1e-3);
  assert.ok(e1 / e2 > 1.8 && e1 / e2 < 2.2, `отношение ошибок ${e1 / e2}`);
  const end = heatStep(c, F, F, 1e9);
  near(end.north, equilibrium(F, air), 1e-9);
});
test('§6.4 тепловой шаг устойчив и при малой теплоёмкости: холодная планета под сильным светом не перегревается', () => {
  const c = { ...air, capacity: 1e-12, north: 1, south: 1 },
    F = (4 * coolingOf(air) * 3000 ** 4) / 0.7,
    r = heatStep(c, F, F, 1);
  near(r.north, 3000, 1e-6, `невязка ${r.residual};`);
});
test('§6.4 невязка неявного шага проверяется в мире: несошедшийся шаг не проходит молча', () => {
  const w = make({
      params: { climate: 'on', evolution: 'on', G: 0 },
      bodies: [
        { kind: 'star', name: 'З', m: 30, x: [0, 0, 0], v: [0, 0, 0] },
        {
          kind: 'planet',
          name: 'П',
          m: 1e-5,
          r: 0.001,
          x: [1.5, 0, 0],
          v: [0, 0, 0],
          climate: { north: 1, south: 1, capacity: 1e-12 },
        },
      ],
    }),
    r = step(w),
    c = r.world.entities[1].climate;
  assert.ok(
    !r.ok || Math.abs(c.north / equilibrium(c.flux, c) - 1) < 1e-3,
    `температура ${c.north} K при равновесной ${equilibrium(c.flux, c)} K, мир идёт дальше`
  );
});
test('§6.4 закрытая доля диска равна площади на мелкой сетке; зона — это расстояния с нужной температурой', () => {
  for (const [a, b, d] of [[1, 0.5, 0.8], [1, 2, 1.7], [1, 1, 0.3], [1, 0.2, 0.1], [0.3, 1, 0.5]]) {
    let n = 0,
      all = 0;
    for (let i = 0; i < 1000; i++)
      for (let j = 0; j < 1000; j++) {
        const x = a * (i / 499.5 - 1),
          y = a * (j / 499.5 - 1);
        if (x * x + y * y <= a * a) {
          all++;
          if ((x - d) ** 2 + y * y <= b * b) n++;
        }
      }
    assert.ok(Math.abs(covered(a, b, d) - n / all) < 2e-3, `${a} ${b} ${d}`);
  }
  const z = zone(8, air, [273, 323]);
  near(equilibrium(8 / (4 * Math.PI * z.outer ** 2), air), 273, 1e-12);
  near(equilibrium(8 / (4 * Math.PI * z.inner ** 2), air), 323, 1e-12);
});
test('§6.4 поток: два источника складываются как L/(4πr²), полушария делят его по наклону', () => {
  const pl = { id: 'p', x: [0, 0, 0], r: 0.01, climate: { ...air, tilt: 30, node: 0 } },
    s = (L, x) => ({ b: { id: 's' + x[0], x, r: 0.01 }, L }),
    f = fluxAt(pl, [s(2, [2, 0, 0]), s(5, [0, 3, 0])], [], { eclipses: 'off' });
  near(f.total, 2 / (16 * Math.PI) + 5 / (36 * Math.PI), 1e-12);
  near((f.north + f.south) / 2, f.total, 1e-12);
  near(f.north - f.south, (2 * 0.5 * 2) / (16 * Math.PI), 1e-12);
});

test('§6.3 каждый вид тела: создание, проверка, правка, файл туда и обратно, удаление, происхождение в хронике', () => {
  for (const kind of Object.keys(KIND_INFO)) {
    const w0 = make({ bodies: [] }),
      say = (w, k, payload) => {
        const r = apply(w, [{ id: k + kind, tick: w.tick, seq: 1, kind: k, payload }]);
        assert.ok(r.accepted.length, `${kind} ${k}: ${JSON.stringify(r.diagnostics)}`);
        return r;
      };
    const a = say(w0, 'body.add', {
      kind,
      name: 'Проба',
      m: kind === 'galaxy' ? 6.35 : 2,
      r: 0.01,
      x: [1, 0, 0],
      v: [0, 1, 0],
    });
    assert.equal(a.events[0].kind, 'body.added');
    assert.equal(a.events[0].origin, 'author');
    assert.equal(
      apply(w0, [{ id: 'x', tick: 0, seq: 1, kind: 'body.add', payload: { kind, m: 1, r: 1, x: [0, 0] } }]).world,
      w0
    );
    const e = say(a.world, 'body.edit', { id: 'b0001', set: { x: [2, 0, 0] } }).world,
      back = readFile(JSON.stringify(worldFile(e)));
    assert.equal(physicalHash(back.world), physicalHash(e), kind);
    assert.ok(run(back.world, 3).ok);
    assert.equal(say(e, 'body.remove', { id: 'b0001' }).world.entities.length, 0);
  }
});
test('§6.1 коэффициенты законов входят в паспорт мира: пороги 8 и 20, доля и яркость гиганта', () => {
  const f = JSON.parse(
      JSON.stringify(
        worldFile(
          make({ params: { evolution: 'on' }, bodies: [{ kind: 'star', name: 's', m: 1, x: [0, 0, 0], v: [0, 0, 0] }] })
        )
      )
    ),
    nums = new Set(),
    walk = v => {
      if (typeof v === 'number') nums.add(v);
      else if (v && typeof v === 'object') Object.values(v).forEach(walk);
    };
  walk(f);
  assert.ok(
    nums.has(8) && nums.has(20),
    'в файле только номер правила «star.table»: 1, сами пороги таблицы не записаны'
  );
});

// ---------- §7 ----------
const P = over => ({
  expP: 0.6,
  t0: 1.3,
  hubble: 0.4,
  cycB: 0.6,
  cycP: 7,
  cycPhase: 40,
  inflH: 3,
  inflN: 4,
  omegaM: 0.3,
  omegaR: 0.1,
  c: 1,
  ...over,
});
test('§7.2 темп H — производная ln a у каждого закона; ускорение — знак второй производной a', () => {
  for (const expansion of ['power', 'exponential', 'cyclic', 'inflation']) {
    const p = P({ expansion });
    for (const t of [0.4, 1.9, 5.2])
      near(hubble(t, 0, p), (logScale(t + 1e-5, p) - logScale(t - 1e-5, p)) / 2e-5, 1e-6, expansion);
  }
  const p = P({ expansion: 'lcdm', omegaM: 0.6, omegaR: 0.1 });
  let s = 0,
    a0 = null,
    turn = null,
    t = 0;
  const h = 0.005,
    A = [1];
  for (let i = 0; i < 1500; i++) {
    s = advanceScale(s, t, h, p, 0);
    t += h;
    A.push(Math.exp(s));
    if (phaseOf(t, s, p) === 'accelerated' && turn === null) turn = i + 1;
  }
  for (let i = 1; i < A.length - 1 && a0 === null; i++) if (A[i + 1] - 2 * A[i] + A[i - 1] > 0) a0 = i;
  assert.ok(Math.abs(a0 - turn) <= 2, `ä меняет знак на ${a0}, фаза — на ${turn}`);
});
test('§7.2 доли вещества, излучения и Λ: время до масштаба a равно интегралу da/(aH)', () => {
  const p = P({ expansion: 'lcdm' });
  let s = 0;
  for (let i = 0; i < 300; i++) s = advanceScale(s, i / 60, 1 / 60, p, 0);
  const a1 = Math.exp(s),
    n = 20000;
  let T = 0;
  for (let i = 0; i < n; i++) {
    const a = 1 + ((a1 - 1) * (i + 0.5)) / n;
    T += (a1 - 1) / n / (a * 0.4 * Math.sqrt(0.1 * a ** -4 + 0.3 * a ** -3 + 0.6));
  }
  near(T, 5, 1e-7);
});
test('§7.1 горячее начало, инфляция и последующее ускорение сочетаются в одной конфигурации', () => {
  const r = run(
      cosmic({ expansion: 'inflation', inflExit: 'shares', inflH: 6, inflN: 2, hubble: 0.5, omegaM: 0.3, omegaR: 0.1 }),
      2400
    ),
    seen = ['inflation', ...r.events.filter(e => e.kind.startsWith('space.')).map(e => e.facts.after)];
  assert.deepEqual(
    seen,
    ['inflation', 'hot', 'accelerated'],
    `фазы: ${seen.join(' → ')}; после выхода масштаб растёт как √t без Λ`
  );
});
test('§7.2 после инфляции наступает горячая фаза: фон горячее, чем в её конце', () => {
  const c = SCENARIOS.inflation.config(),
    w = make(c),
    r = run(w, 70),
    T0 = measures(w).background,
    T = measures(r.world).background;
  assert.equal(r.world.cosmos.phase, 'hot');
  assert.ok(
    T > T0 * Math.exp(-c.params.inflN) * 10,
    `фаза названа горячей, а фон остыл с ${T0} до ${T} K: тепла при выходе не выделилось`
  );
});
test('§7.2 тёмная энергия: в сценарии видно, как торможение сменяется ускорением', () => {
  const r = run(make(SCENARIOS.lambda.config()), 1200),
    p = r.world.params;
  assert.ok(
    r.events.some(e => e.kind === 'space.phase' && e.facts.after === 'accelerated'),
    `при a = 1 уже ΩΛ = ${1 - p.omegaM} > Ωₘ/2 = ${p.omegaM / 2}: мир ускоряется с нулевого такта, и ответа на вопрос сценария «когда одно сменяет другое?» в нём нет`
  );
});
test('§7.2 готовых планет до охлаждения нет: в «Горячем начале» первое гало, звезда и планеты идут по порядку и холоднее порога', () => {
  const r = run(make(SCENARIOS.bigbang.config()), 480),
    t = k => r.events.find(e => e.kind === k)?.time ?? Infinity;
  assert.equal(measures(make(SCENARIOS.bigbang.config())).planetMass, 0);
  assert.ok(t('structure.halo') > 0 && t('structure.halo') < t('structure.star'));
  assert.ok(t('structure.star') < t('structure.planets'));
  near(measures(r.world).comoving, 400, 1e-9);
});
test('§7.2 браны: движение с притяжением и отскоком против мелкого шага', () => {
  const p = { braneTouch: 0.05, braneShare: 0.25, braneBounce: 0.8, branePull: 0.3 };
  let b = {
    gap: 1,
    speed: 0.2,
    layers: [
      { name: 'a', stock: 3 },
      { name: 'b', stock: 1 },
    ],
    touches: 0,
    given: [0, 0],
  };
  for (let i = 0; i < 300; i++) b = runBranes(b, p, 1 / 60).branes;
  let d = 1,
    u = 0.2,
    n = 0;
  const h = 1e-6;
  for (let i = 0; i < 5e6; i++) {
    u += 0.3 * h;
    d -= u * h;
    if (d <= 0.05 && u > 0) {
      d = 0.05;
      u = -u * 0.8;
      n++;
    }
  }
  assert.equal(b.touches, n);
  assert.ok(Math.abs(b.gap - d) < 1e-3, `${b.gap} ${d}`);
  near(b.layers[0].stock + b.layers[1].stock, 4, 1e-12);
});
test('§7.2 квантовая геометрия: ансамбль из 2000 копий укладывается в 4σ ожидания на каждом шаге', () => {
  const p = { quantumTime: 0.5, quantumCopies: 2000 },
    M = [[0.7, 0.3, 0], [0, 0.5, 0.5], [0.2, 0, 0.8]];
  let g = makeGeometry({ states: ['a', 'b', 'c'], matrix: M, start: 0 }, p),
    e = [1, 0, 0];
  for (let i = 0; i < 12; i++) {
    g = runGeometry(g, p, 0.5, 'q').geometry;
    e = [0, 1, 2].map(j => e.reduce((s, x, k) => s + x * M[k][j], 0));
    e.forEach((x, j) => {
      near(g.expect[j] || 1e-300, x || 1e-300, 1e-9);
      assert.ok(
        Math.abs(g.copies.filter(c => c === j).length / 2000 - x) <= 4 * Math.sqrt((x * (1 - x)) / 2000) + 1e-12
      );
    });
  }
});
test('§7.3 тяготение на сетке: одна волна плотности даёт ускорение 4πGδρ·a/k, знак — к сгущению', () => {
  const n = 24,
    size = 10,
    a = 1.5,
    G = 0.7,
    g = makeGrid({ n, size, mass: 100, temperature: 0 }, 's'),
    k = (2 * Math.PI) / size,
    d = 0.01;
  g.gas = g.gas.map((x, i) => x * (1 + d * Math.cos((k * Math.floor(i / n) * size) / n)));
  const h = 1e-6,
    r = runGrid(
      g,
      { G, coolRate: 0, haloDense: 1e6, haloCold: 0, haloTime: 9, haloShare: 0.5 },
      { a0: a, a1: a, H: 0, h, t: h, floor: 0 }
    ).grid,
    rho = 100 / (size * size * a ** 3); // слой толщины a
  for (const i of [3, 6, 15])
    near(
      r.px[i * n] / r.gas[i * n] / h,
      ((-4 * Math.PI * G * rho * d * a) / k) * Math.sin((k * i * size) / n),
      2e-2,
      `ячейка ${i}:`
    );
});
test('§7.3 потоки: вещество и состав сетки сохраняются, запас не уходит ниже нуля', () => {
  let g = makeGrid({ n: 16, size: 8, mass: 64, amplitude: 1.5, slope: -1, temperature: 500, metal: 0.1 }, 's');
  g.metal = g.metal.map((x, i) => (i % 7 ? x : 0.4));
  const z = q => q.gas.reduce((s, x, i) => s + x * q.metal[i], 0),
    m = q => q.gas.reduce((s, x) => s + x, 0),
    m0 = m(g),
    z0 = z(g);
  for (let i = 0; i < 200; i++)
    g = runGrid(
      g,
      { G: 1, coolRate: 1, haloDense: 1e6, haloCold: 0, haloTime: 9, haloShare: 0.5 },
      { a0: 1, a1: 1, H: 0, h: 1 / 60, t: i / 60, floor: 10 }
    ).grid;
  near(m(g), m0, 1e-12);
  near(z(g), z0, 1e-11);
  assert.ok(Math.min(...g.gas) >= 0);
});
test('§7.3 импульс газа: без внешних сил сумма по сетке и гало не меняется', () => {
  const g = run(make(SCENARIOS.starless.config()), 240).world.cosmos.grid,
    sum = k => g[k].reduce((s, x) => s + x, 0) + g.halos.reduce((s, q) => s + (q[k] ?? 0), 0),
    all = g.px.reduce((s, x) => s + Math.abs(x), 0);
  assert.ok(g.halos.length > 0);
  for (const k of ['px', 'py'])
    assert.ok(
      Math.abs(sum(k)) < 1e-6 * all,
      `${k}: ${sum(k)} при сумме модулей ${all}; импульс связанного газа исчез вместе с ним`
    );
});
test('§7.3 спектр начального поля: наклон P(k) ~ k^slope, среднее 0, размах равен заданному', () => {
  const n = 32,
    size = 10,
    pw = new Map();
  for (let s = 0; s < 40; s++) {
    const f = fluctuation({ n, size, amplitude: 0.1, slope: -2 }, 'z' + s);
    near(Math.sqrt(f.reduce((a, x) => a + x * x, 0) / f.length), 0.1, 1e-9);
    assert.ok(Math.abs(f.reduce((a, x) => a + x, 0)) < 1e-9);
    for (const k of [2, 8]) {
      let re = 0,
        im = 0;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const q = (2 * Math.PI * k * i) / n;
          re += f[i * n + j] * Math.cos(q);
          im += f[i * n + j] * Math.sin(q);
        }
      pw.set(k, (pw.get(k) ?? 0) + re * re + im * im);
    }
  }
  const slope = Math.log(pw.get(8) / pw.get(2)) / Math.log(4);
  assert.ok(Math.abs(slope + 2) < 0.5, `наклон ${slope}`);
});
test('§7.4 двухуровневая система: формула и отказ при ℏ ≤ 0', () => {
  near(upChance(1.3, 2.1, 0.7), Math.sin((1.3 * 2.1) / 1.4) ** 2, 1e-14);
  for (const hbar of [0, -1])
    assert.equal(
      createWorld({ profile: 'event.network.v1', seed: 'a', params: { paradigm: 'twolevel', hbar }, net: {} }).world,
      null
    );
});
test('§7.4 при G = 0 круговой скорости нет: её установка отклоняется, а не останавливает тела', () => {
  const out = [];
  let t = 0;
  const host = createHost({ post: m => out.push(m), now: () => (t += 1) }),
    c = pairConfig();
  host.handle({ type: 'new', config: { ...c, params: { ...c.params, G: 0 } } });
  host.handle({ type: 'pairSpeed', req: 7, factor: 1 });
  const r = out.find(m => m.type === 'reply' && m.req === 7),
    v = host.frame().bodies.map(b => Math.hypot(...b.v));
  assert.equal(r.ok, false, `принято; скорости тел теперь ${v.join(' и ')}`);
});
test('§7.4 определение параметра хранит шаг ввода', () => {
  const bad = Object.entries(PARAMS)
    .filter(([, p]) => !p.values && !Object.keys(p).some(k => /^(step|inc|tick|by)$/.test(k)))
    .map(([k]) => k);
  assert.deepEqual(bad, [], `без шага: ${bad.length} из ${Object.keys(PARAMS).length}`);
});
test('§7.4 определение параметра хранит влияние на старые миры', () => {
  const bad = Object.entries(PARAMS)
    .filter(([, p]) => !Object.keys(p).some(k => /since|legacy|old|added|compat/i.test(k)))
    .map(([k]) => k);
  assert.deepEqual(bad.length, 0, `без пометки: ${bad.length}`);
});
test('§7.4 эталонная проверка, названная у параметра, существует среди тестов', () => {
  const dir = new URL('./', import.meta.url),
    all = fs
      .readdirSync(dir)
      .filter(f => f.endsWith('.mjs') && !f.startsWith('audit'))
      .map(f => fs.readFileSync(new URL(f, dir), 'utf8'))
      .join('\n'),
    lost = Object.entries(PARAMS).flatMap(([k, p]) =>
      [...p.control.matchAll(/«([^»]+)»/g)].filter(m => !all.includes(m[1])).map(m => `${k}: «${m[1]}»`)
    );
  assert.deepEqual(lost, []);
});

// ---------- §15.2 ----------
test('§15.2 автонастройка: вниз после двух тяжёлых окон, вверх после шести лёгких, ручной выбор держится', () => {
  const q = createQuality({ onChange: () => {} });
  let t = 0;
  const win = (ms, n = 1) => {
    for (let i = 0; i < 90 * n; i++) q.frame(ms, (t += 16));
  };
  win(40);
  assert.equal(q.level, 'high');
  win(40);
  assert.equal(q.level, 'medium');
  win(15, 20);
  assert.equal(q.level, 'medium', 'между порогами не меняется');
  win(2, 5);
  assert.equal(q.level, 'medium');
  win(2);
  assert.equal(q.level, 'high');
  q.choose('low');
  win(1, 20);
  assert.equal(q.level, 'low');
});
test('§15.2 для сцен таблицы записаны кадры, p95 и отклик, а также устройство и разрешение', () => {
  const t = fs.readFileSync(new URL('../docs/bench.md', import.meta.url), 'utf8');
  for (const [re, what] of [
    [/FPS|кадров в секунду/i, 'кадры в секунду'],
    [/p95 времени кадра|p95.*кадр/i, 'p95 времени кадра'],
    [/отклик/i, 'отклик управления'],
    [/разрешение|\d{3,4}\s*×\s*\d{3,4} (px|пикс)/i, 'разрешение экрана'],
    [/память/i, 'память'],
  ])
    assert.match(t, re, `в docs/bench.md нет: ${what}`);
});

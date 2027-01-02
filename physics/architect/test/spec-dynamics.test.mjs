// T02, T08, T09, T10, T12, T13 и контакты (§6.2, §16.2)
import test from 'node:test';
import assert from 'node:assert/strict';
import { physicalHash, progressHash, createWorld } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { step, run } from '../src/core/step.js';
import { accelerations, invariants } from '../src/systems/gravity.js';
import { elements, circularSpeed, barycentric } from '../src/systems/orbit.js';
import { drift } from '../src/history/recorder.js';
import {
  body,
  makeWorld,
  pairWorld,
  cmd,
  startTask,
  deepFreeze,
  totals,
  near,
  nearVec,
  kepler,
  len,
  sub,
  dot,
  hasError,
  PROFILE,
} from './spec-kit.mjs';

const H = 1 / 240;
const okStep = w => {
  const r = step(w);
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  return r;
};
const okRun = (w, n) => {
  const r = run(w, n);
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  return r.world;
};

// --- T02 ---
test('T02 без тактов и команд не меняется ни хеш, ни сам мир', () => {
  const w = deepFreeze(apply(pairWorld(0.8, { noiseSigma: 0.1 }), [startTask()]).world);
  const before = JSON.stringify(w),
    h = physicalHash(w),
    p = progressHash(w);
  for (let i = 0; i < 600; i++) {
    apply(w, []);
    drift(w);
    invariants(w.entities, 1, 0);
  }
  assert.equal(JSON.stringify(w), before);
  assert.equal(physicalHash(w), h);
  assert.equal(progressHash(w), p);
  assert.equal(run(w, 0).world.tick, 0);
  assert.equal(physicalHash(run(w, 0).world), h);
});

test('T02 правка на паузе растит ревизию, но не время', () => {
  const w = pairWorld();
  const r = apply(w, [cmd('body.edit', { id: 'b0002', set: { m: 0.002 } })]);
  assert.equal(r.world.tick, 0);
  assert.equal(r.world.revision, w.revision + 1);
  assert.notEqual(physicalHash(r.world), physicalHash(w));
});

// --- T08 ---
const OCTANTS = [
  [0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [1e-9, 2, 3], [-1e-9, 2, -3],
  [2, 1e-9, -3], [-3, -2, 1e-9], [50, -40, 30],
].map((x, i) => ({
  id: `b${String(i + 1).padStart(4, '0')}`,
  m: [1, 0.5, 2, 1e-3, 3, 1, 0.1, 7, 0.01, 1, 5, 100][i],
  r: 1e-3,
  x,
  v: [0, 0, 0],
}));

function directForce(bodies, i, G, eps) {
  const a = [0, 0, 0];
  bodies.forEach((b, j) => {
    if (i === j) return;
    const d = sub(b.x, bodies[i].x),
      q = (dot(d, d) + eps * eps) ** 1.5;
    for (let k = 0; k < 3; k++) a[k] += (G * b.m * d[k]) / q;
  });
  return a;
}

for (const eps of [0, 0.3]) {
  test(`T08 12 тел на границах октантов, ε=${eps}: прямая сумма, невязка, перестановка`, () => {
    const acc = accelerations(OCTANTS, 1, eps);
    assert.equal(acc.length, 36);
    const net = [0, 0, 0];
    let scale = 0;
    OCTANTS.forEach((b, i) => {
      const a = [acc[3 * i], acc[3 * i + 1], acc[3 * i + 2]],
        want = directForce(OCTANTS, i, 1, eps);
      nearVec(a, want, 1e-12 * Math.max(1, len(want)), b.id);
      a.forEach((q, k) => {
        net[k] += b.m * q;
      });
      scale += b.m * len(a);
    });
    assert.ok(len(net) / scale <= 1e-12, `невязка ${len(net) / scale}`);
    const order = [7, 3, 11, 0, 5, 9, 1, 10, 2, 8, 6, 4];
    const mixed = accelerations(
      order.map(i => OCTANTS[i]),
      1,
      eps
    );
    order.forEach((i, pos) => {
      for (let k = 0; k < 3; k++)
        near(
          mixed[3 * pos + k],
          acc[3 * i + k],
          1e-12 * Math.max(1, Math.abs(acc[3 * i + k])),
          `перестановка ${i}.${k}`
        );
    });
  });
}

test('T08 симметричная конфигурация: в центре сила ноль, по вершинам равные силы к центру', () => {
  const p = (1 + Math.sqrt(5)) / 2,
    v = [];
  for (const a of [1, -1]) for (const b of [p, -p]) v.push([0, a, b], [a, b, 0], [b, 0, a]);
  const acc = accelerations(
    v.map((x, i) => ({ id: `b${i}`, m: 1, x })),
    1,
    0
  );
  const mods = v.map((x, i) => {
    const a = [acc[3 * i], acc[3 * i + 1], acc[3 * i + 2]];
    near(dot(a, x) / len(a) / len(x), -1, 1e-13, 'направление к центру');
    return len(a);
  });
  for (const q of mods) near(q / mods[0], 1, 1e-13, 'равенство модулей');
  const withCenter = accelerations([...v.map(x => ({ m: 1, x })), { m: 1, x: [0, 0, 0] }], 1, 0);
  assert.ok(len([...withCenter.slice(36)]) < 1e-14);
});

test('T08 порядок записи тел в конфигурации не меняет движения', () => {
  const list = OCTANTS.map(b => body(b.x, [(0.1 * b.m) % 1, -0.2, 0.05], b.m, 1e-6));
  const order = [7, 3, 11, 0, 5, 9, 1, 10, 2, 8, 6, 4];
  const a = okRun(makeWorld(list), 20),
    b = okRun(makeWorld(order.map(i => list[i])), 20);
  order.forEach((i, pos) => {
    nearVec(b.entities[pos].x, a.entities[i].x, 1e-10 * Math.max(1, len(a.entities[i].x)), `x ${i}`);
    nearVec(b.entities[pos].v, a.entities[i].v, 1e-9 * Math.max(1, len(a.entities[i].v)), `v ${i}`);
  });
});

test('T08 трассеры с m=0 движутся в поле, но не влияют ни на что; нулевое G — прямолинейно', () => {
  const star = body([0, 0, 0], [0, 0, 0], 2, 0.01),
    tr = body([1, 0, 0], [0, 1, 0], 0, 0, { tracer: true });
  const w = okRun(makeWorld([star, tr, body([1, 0.001, 0], [0, 1, 0], 0, 0, { tracer: true })]), 100);
  assert.deepEqual(w.entities[0].x, [0, 0, 0]);
  assert.ok(len(sub(w.entities[1].x, [1, 100 * H, 0])) > 0.05, 'поле должно искривить путь');
  const two = okRun(makeWorld([star, tr]), 100);
  assert.deepEqual(two.entities[1].x, w.entities[1].x, 'трассеры не взаимодействуют');
  const free = okRun(makeWorld([star, tr], { G: 0 }), 240);
  nearVec(free.entities[1].x, [1, 1, 0], 1e-13, 'G=0');
});

test('T08 наложенные трассеры (r=0, одна точка) не дают NaN и не останавливают мир', () => {
  const { world } = createWorld({
    profile: PROFILE,
    seed: 's',
    params: { G: 1, epsilon: 0, noiseSigma: 0 },
    bodies: [
      body([3, 0, 0], [-1, 0, 0], 0, 0, { tracer: true }),
      body([1, 0, 0], [1, 0, 0], 0, 0, { tracer: true }),
      body([0, 50, 0], [0, 0, 0], 1),
    ],
  });
  const r = run(world, 480);
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  for (const e of r.world.entities) assert.ok([...e.x, ...e.v].every(Number.isFinite));
});

// --- T09 ---
test('T09 круговая орбита, 100 периодов: энергия ≤1e-9, момент <1e-8, барицентр <1e-8', () => {
  let w = pairWorld(1);
  const t0 = totals(w),
    ticks = Math.ceil(((100 * 2 * Math.PI) / Math.sqrt(1.001)) * 240);
  let worstE = 0,
    worstL = 0,
    worstC = 0,
    worstR = 0;
  for (let done = 0; done < ticks;) {
    const n = Math.min(37, ticks - done);
    w = okRun(w, n);
    done += n;
    const t = totals(w);
    worstE = Math.max(worstE, Math.abs((t.energy - t0.energy) / t0.energy));
    worstL = Math.max(
      worstL,
      Math.abs((t.angular[2] - t0.angular[2]) / t0.angular[2]),
      Math.abs(t.angular[0]),
      Math.abs(t.angular[1])
    );
    worstC = Math.max(worstC, len(sub(t.center, t0.center)));
    worstR = Math.max(worstR, Math.abs(len(sub(w.entities[1].x, w.entities[0].x)) - 1));
  }
  assert.ok(worstE <= 1e-9, `энергия ${worstE}`);
  assert.ok(worstL < 1e-8, `момент ${worstL}`);
  assert.ok(worstC < 1e-8, `барицентр ${worstC}`);
  assert.ok(worstR < 1e-4, `радиус ${worstR}`);
  const d = drift(w),
    t = totals(w);
  near(d.energy, t.energy, 1e-15, 'drift.energy');
  near(Math.abs(d.energyError), Math.abs((t.energy - t0.energy) / t0.energy), 1e-12, 'drift.energyError');
});

// --- T10 ---
const MU = 1.001,
  PERIOD = (2 * Math.PI) / Math.sqrt(MU);
const begin = w => {
  const r = apply(w, [startTask({ tick: w.tick })]);
  assert.ok(!hasError(r.diagnostics), JSON.stringify(r.diagnostics));
  return r.world;
};
const last = w => w.tasks.at(-1);

test('T10 опорные числа §11.2: круговая скорость, период, эксцентриситеты', () => {
  near(circularSpeed(1, 1.001, 1), Math.sqrt(1.001), 1e-15, 'v_c');
  near(PERIOD, 6.28005, 5e-6, 'P');
  const pick = f => {
    const [a, b] = pairWorld(f).entities;
    return elements(a, b, 1);
  };
  const circle = pick(1),
    ellipse = pick(0.8),
    escape = pick(1.5);
  assert.ok(circle.e < 1e-12);
  near(circle.period, PERIOD, 1e-10, 'период');
  near(ellipse.e, 0.36, 1e-3, 'e');
  near(ellipse.periapsis, 0.47059, 1e-5, 'перицентр');
  assert.equal(ellipse.bound, true);
  near(ellipse.apoapsis, 1, 1e-12, 'апоцентр');
  assert.ok(escape.energy > 0);
  assert.equal(escape.bound, false);
  near(escape.e, 1.25, 1e-12, 'e разлёта');
});

test('T10 барицентр: импульс и центр масс пары нулевые', () => {
  const [a, b] = barycentric(3, 2, [1, 2, 3], [-1, 0.5, 2]);
  nearVec(
    a.x.map((q, i) => 3 * q + 2 * b.x[i]),
    [0, 0, 0],
    1e-14,
    'центр'
  );
  nearVec(
    a.v.map((q, i) => 3 * q + 2 * b.v[i]),
    [0, 0, 0],
    1e-14,
    'импульс'
  );
  nearVec(sub(b.x, a.x), [1, 2, 3], 1e-14, 'x отн.');
  nearVec(sub(b.v, a.v), [-1, 0.5, 2], 1e-14, 'v отн.');
});

test('T10 круг выполняет задание ровно после двух оборотов', () => {
  const need = 2 * PERIOD * 240; // 3014,4 такта
  const early = okRun(begin(pairWorld(1)), Math.floor(need) - 1);
  assert.equal(last(early).status, 'active');
  const r = run(early, 5);
  assert.equal(last(r.world).status, 'done');
  near(last(r.world).endTick, need, 2, 'такт завершения');
  assert.equal(r.events.filter(e => e.kind === 'task.done').length, 1);
});

test('T10 обратное направление обхода тоже засчитывается', () => {
  const w = pairWorld(1);
  const back = makeWorld(
    w.entities.map(e =>
      body(
        e.x,
        e.v.map(q => -q),
        e.m,
        e.r
      )
    )
  );
  assert.equal(last(okRun(begin(back), 3020)).status, 'done');
});

for (const [name, f] of [
  ['эллипс 0,8', 0.8],
  ['разлёт 1,5', 1.5],
]) {
  test(`T10 ${name}: задание не выполняется за 10 000 тактов`, () => {
    const r = run(begin(pairWorld(f)), 10000);
    assert.ok(r.ok);
    assert.notEqual(last(r.world).status, 'done');
    assert.ok(!r.events.some(e => e.kind === 'task.done'));
  });
}

test('T10 порог эксцентриситета 0,02: чуть ниже засчитано, чуть выше нет', () => {
  const at = e => last(okRun(begin(pairWorld(Math.sqrt(1 + e))), 3600)).status;
  assert.equal(at(0.019), 'done');
  assert.equal(at(-0.019), 'done');
  assert.notEqual(at(0.0215), 'done');
  assert.notEqual(at(-0.0215), 'done');
});

test('T10 покой: пара без движения (G=0) и 101 повтор без шага не выполняют задание', () => {
  const still = begin(makeWorld([body([0, 0, 0], [0, 0, 0]), body([1, 0, 0], [0, 0, 0])], { G: 0 }));
  const end = okRun(still, 4000);
  assert.notEqual(last(end).status, 'done');
  let w = begin(pairWorld(1));
  const p = progressHash(w);
  for (let i = 0; i < 101; i++) {
    w = apply(w, []).world;
    w = run(w, 0).world;
  }
  assert.equal(last(w).status, 'active');
  assert.equal(progressHash(w), p);
});

test('T10 равномерное движение мимо при G=0 не орбита', () => {
  const w = okRun(begin(makeWorld([body([0, 0, 0], [0, 0, 0]), body([1, 0, 0], [0, 1, 0])], { G: 0 })), 4000);
  assert.notEqual(last(w).status, 'done');
});

test('T10 радиальное падение: слияние, задание провалено или отменено, не выполнено', () => {
  const r = run(begin(pairWorld(0)), 2000);
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  const merged = r.events.filter(e => e.kind === 'body.merged');
  assert.equal(merged.length, 1);
  // время падения до касания: почти π/(2√2)·√(r³/μ) ≈ 1,1102
  near(merged[0].time, Math.PI / (2 * Math.SQRT2) / Math.sqrt(MU), 0.01, 'время падения');
  assert.ok(['failed', 'cancelled'].includes(last(r.world).status), last(r.world).status);
  assert.ok(last(r.world).reason);
});

test('T10 радиальный разлёт и падение трассера точно в центр точечной массы: нет NaN в мире', () => {
  const w = makeWorld([body([0, 0, 0], [0, 0, 0], 1, 0), body([1, 0, 0], [0, 0, 0], 0, 0, { tracer: true })]);
  const r = run(w, 1000); // либо столкновение, либо честная остановка
  for (const e of r.world.entities) assert.ok([...e.x, ...e.v].every(Number.isFinite));
  if (!r.ok) assert.ok(r.world.halted && r.diagnostics.length);
});

test('T10 ручная правка обнуляет накопленное', () => {
  let w = okRun(begin(pairWorld(1)), 2900);
  const r = apply(w, [
    cmd('body.edit', { id: 'b0002', set: { v: w.entities[1].v.map(q => q * 1.0001) } }, { tick: w.tick }),
  ]);
  assert.ok(!hasError(r.diagnostics));
  w = okRun(r.world, 200);
  assert.notEqual(last(w).status, 'done');
});

test('T10 правка имени трассера не выдаёт задание раньше времени', () => {
  let w = begin(
    makeWorld([
      ...pairWorld(1).entities.map(e => body(e.x, e.v, e.m, e.r)),
      body([1000, 0, 0], [0, 0, 0], 0, 0, { tracer: true }),
    ])
  );
  w = okRun(w, 1000);
  w = apply(w, [cmd('body.edit', { id: 'b0003', set: { name: 'x' } }, { tick: w.tick })]).world;
  w = okRun(w, 1900);
  assert.notEqual(last(w).status, 'done');
});

test('T10 перезапуск: новый ID попытки, прошлая закрыта, прогресс с нуля', () => {
  const w = okRun(begin(pairWorld(1)), 2000),
    again = begin(w);
  assert.equal(again.tasks.length, 2);
  assert.notEqual(again.tasks[0].attempt, again.tasks[1].attempt);
  assert.equal(again.tasks[0].status, 'cancelled');
  assert.equal(last(okRun(again, 1100)).status, 'active');
  assert.equal(last(okRun(again, 3020)).status, 'done');
});

test('T10 неоднозначный угловой шаг (больше пол-оборота за такт) не даёт «выполнено»', () => {
  // r=0,02: период 0,0178 T, шаг 1/60 T почти равен целому обороту
  const r0 = 0.02,
    { world } = createWorld({
      profile: PROFILE,
      seed: 's',
      step: { num: 1, den: 60 },
      params: { G: 1, epsilon: 0, noiseSigma: 0 },
      bodies: [body([0, 0, 0], [0, 0, 0], 1, 1e-4), body([r0, 0, 0], [0, 1 / Math.sqrt(r0), 0], 1e-9, 1e-5)],
    });
  assert.notEqual(last(run(begin(world), 500).world)?.status, 'done');
});

// --- T12 ---
test('T12 удаление и создание на одном такте: выжившие проходят ровно один такт', () => {
  const v = [[1, 0, 0], [0, 2, 0], [0, 0, 3], [-1, 1, 0]];
  const w0 = makeWorld(
    v.map((q, i) => body([10 * i, 0, 0], q, 1, 0.01)),
    { G: 0 }
  );
  let w = apply(w0, [
    cmd('body.remove', { id: 'b0001' }, { tick: 5 }),
    cmd('body.add', body([-10, 0, 0], [0, 7, 0]), { tick: 5 }),
    cmd('body.remove', { id: 'b0003' }, { tick: 5 }),
  ]).world;
  w = okRun(w, 5);
  // §4.2: команды такта 5 исполняются в начале перехода 5→6
  w = okStep(w).world;
  assert.deepEqual(
    w.entities.map(e => e.id),
    ['b0002', 'b0004', 'b0005']
  );
  const at = id => w.entities.find(e => e.id === id);
  nearVec(at('b0002').x, [10, 2 * 6 * H, 0], 1e-13, 'b0002');
  nearVec(at('b0004').x, [30 - 6 * H, 6 * H, 0], 1e-13, 'b0004');
  const born = at('b0005').x[1];
  assert.ok(Math.abs(born) < 1e-13 || Math.abs(born - 7 * H) < 1e-13, `новое тело прошло ${born / 7 / H} такта`);
});

test('T12 добавленное на паузе тело стоит, где поставлено, затем проходит по одному такту', () => {
  const w = okRun(makeWorld([body([0, 0, 0], [0, 0, 0])], { G: 0 }), 3);
  const a = apply(w, [cmd('body.add', body([5, 0, 0], [0, 2.4, 0]), { tick: 3 })]).world;
  assert.deepEqual(a.entities[1].x, [5, 0, 0]);
  nearVec(okStep(a).world.entities[1].x, [5, 0.01, 0], 1e-14, 'после такта');
});

test('T12 удалённый ID не переиспользуется', () => {
  let w = makeWorld([body([0, 0, 0], [0, 0, 0]), body([5, 0, 0], [0, 0, 0])]);
  w = apply(w, [cmd('body.remove', { id: 'b0002' }), cmd('body.add', body([7, 0, 0], [0, 0, 0]))]).world;
  assert.deepEqual(
    w.entities.map(e => e.id),
    ['b0001', 'b0003']
  );
});

test('T12 слияние не даёт остальным лишнего шага', () => {
  const w = okStep(
    makeWorld(
      [
        body([-0.1, 0, 0], [60, 0, 0]),
        body([0, 50, 0], [0, 2.4, 0]),
        body([0.1, 0, 0], [-60, 0, 0]),
        body([0, -50, 0], [2.4, 0, 0]),
      ],
      { G: 0 }
    )
  ).world;
  assert.deepEqual(
    w.entities.map(e => e.id),
    ['b0002', 'b0004', 'b0005']
  );
  nearVec(w.entities[0].x, [0, 50.01, 0], 1e-13, 'b0002');
  nearVec(w.entities[1].x, [0.01, -50, 0], 1e-13, 'b0004');
});

// --- T13 ---
for (const f of [0.8, 1.2]) {
  test(`T13 второй порядок на орбите ${f}·v_c против уравнения Кеплера`, () => {
    const t = 1.25,
      exact = kepler(1, f * Math.sqrt(MU), MU, t);
    const error = den => {
      const w = okRun(pairWorld(f, {}, { step: { num: 1, den } }), t * den);
      const [a, b] = w.entities;
      return len(sub(sub(b.x, a.x), exact.x));
    };
    const e = [120, 240, 480, 960].map(error);
    assert.ok(e[1] < 1e-3, `ошибка ${e[1]}`);
    for (let i = 0; i < 3; i++) {
      const q = e[i] / e[i + 1];
      assert.ok(q > 3 && q < 5, `отношение ${q}, ошибки ${e}`);
    }
  });
}

test('T13 смягчённая сила согласована с потенциалом: энергия сходится со вторым порядком', () => {
  const error = den => {
    let w = pairWorld(0.6, { epsilon: 0.2 }, { step: { num: 1, den } });
    const e0 = totals(w).energy;
    w = okRun(w, den);
    return Math.abs(totals(w).energy - e0);
  };
  const q = error(120) / error(240);
  assert.ok(q > 3 && q < 5, `отношение ${q}`);
});

// --- контакты ---
const conserve = (a, b, what) => {
  const A = totals(a),
    B = totals(b);
  near(B.mass, A.mass, 1e-10 * Math.max(1, A.mass), `${what}: масса`);
  nearVec(B.momentum, A.momentum, 1e-10 * Math.max(1, A.scaleP), `${what}: импульс`);
  nearVec(B.angular, A.angular, 1e-10 * Math.max(1, A.scaleL), `${what}: момент`);
};

test('§16.2 слияние: масса, импульс, момент с вращением до 1e-10; тепло — разность кинетических', () => {
  const pairs = [
    [body([-0.1, 0.03, 0.01], [50, 3, 1], 2, 0.05), body([0.1, -0.02, 0], [-40, 1, -7], 0.3, 0.04)],
    [body([1000.1, 0.03, 0], [-70, 0, 2], 5, 0.05), body([999.9, 0, 0], [20, 0, 1], 5, 0.05)],
    [body([-0.1, 0, 0], [60, 0, 0], 1e6, 0.05), body([0.1, 0.05, 0], [0, 0, 0], 1e-6, 0.04)],
  ];
  for (const G of [0, 1])
    for (const [i, p] of pairs.entries()) {
      const w = makeWorld(p, { G }),
        r = okStep(w);
      assert.equal(r.world.entities.length, 1, `пара ${i}`);
      conserve(w, r.world, `пара ${i}, G=${G}`);
      const e = r.world.entities[0];
      assert.deepEqual([...e.parents].sort(), ['b0001', 'b0002']);
      assert.equal(e.id, 'b0003');
      if (G === 0) {
        const dv = sub(p[0].v, p[1].v),
          mu = (p[0].m * p[1].m) / (p[0].m + p[1].m);
        near(e.heat, (mu * dot(dv, dv)) / 2, 1e-9 * Math.max(1, totals(w).kinetic), 'тепло');
        nearVec(
          totals(r.world).center,
          totals(w).center.map((q, k) => q + (totals(w).momentum[k] / totals(w).mass) * H),
          1e-9,
          'центр масс'
        );
      }
    }
});

test('§16.2 цепочка слияний: вращение и тепло родителей не теряются', () => {
  const w = makeWorld(
    [
      body([-0.1, 0.03, 0], [60, 0, 0], 1, 0.05),
      body([0.1, -0.03, 0], [-60, 0, 0], 1, 0.05),
      body([0.03, 3, 0.01], [0, -60, 0], 2, 0.05),
    ],
    { G: 0 }
  );
  const mid = okStep(w).world;
  assert.equal(mid.entities.length, 2);
  const one = mid.entities.find(e => e.parents.length);
  assert.ok(len(one.spin) > 1, 'внецентренный удар обязан раскрутить');
  const end = okRun(mid, 20);
  assert.equal(end.entities.length, 1);
  conserve(w, end, 'цепочка');
  near(totals(end).kinetic + totals(end).heat, totals(w).kinetic, 1e-9 * totals(w).kinetic, 'кинетическая + тепло');
});

test('§6.2 быстрый пролёт: касание внутри такта замечено, промах не замечен', () => {
  const shot = (y, v = 1000) =>
    run(makeWorld([body([-1, y, 0], [v, 0, 0], 1, 0.01), body([0, 0, 0], [0, 0, 0], 1, 0.01)], { G: 0 }), 1).world
      .entities.length;
  assert.equal(shot(0), 1);
  assert.equal(shot(0.0199), 1);
  assert.equal(shot(0.0201), 2);
  assert.equal(shot(0, -1000), 2, 'удаляются');
  assert.equal(shot(0, 1e6), 1, 'очень быстро');
  assert.equal(shot(0.0199, 1e6), 1);
  assert.equal(shot(0.0201, 1e6), 2);
});

test('§6.2 быстрый пролёт: трассер сквозь звезду за один такт', () => {
  const r = run(
    makeWorld([body([-1, 0, 0], [1000, 0, 0], 0, 0, { tracer: true }), body([0, 0, 0], [0, 0, 0], 1, 0.1)], { G: 0 }),
    1
  );
  assert.ok(r.ok);
  near(totals(r.world).mass, 1, 0, 'масса');
  nearVec(totals(r.world).momentum, [0, 0, 0], 1e-15, 'импульс');
});

test('§6.2 наложенные тела не сливаются повторно, одно касание — одно событие', () => {
  const r = run(
    makeWorld([
      body([-0.1, 0, 0], [60, 0, 0], 1, 0.05),
      body([0.1, 0, 0], [-60, 0, 0], 1, 0.05),
      body([9, 0, 0], [0, 0, 0], 1),
    ]),
    50
  );
  assert.equal(r.events.filter(e => e.kind === 'body.merged').length, 1);
});

const results = es => es.map(e => [e.m, e.r, ...e.x, ...e.v, ...e.spin, e.heat]);
test('§5.2 тройной контакт за такт не зависит от порядка тел', () => {
  const list = [
    body([-0.3, 0.01, 0], [300, 0, 0], 1, 0.02),
    body([0.35, 0, 0.005], [-280, 0, 10], 2, 0.03),
    body([0, 0, 0], [0, 5, 0], 3, 0.04),
  ];
  const out = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(o => {
    const w = makeWorld(
        o.map(i => list[i]),
        { G: 1 }
      ),
      r = okStep(w);
    conserve(w, r.world, `порядок ${o}`);
    return results(r.world.entities);
  });
  assert.equal(out[0].length, 1, 'все три тела встречаются за такт');
  for (const o of out)
    o[0].forEach((q, k) => near(q, out[0][0][k], 1e-9 * Math.max(1, Math.abs(out[0][0][k])), `поле ${k}`));
});

test('§5.2 одновременный симметричный тройной контакт: одно тело в центре, порядок не важен', () => {
  const list = [
    body([-0.5, 0, 0], [480, 0, 0], 1, 0.05),
    body([0, 0, 0], [0, 0, 0], 1, 0.05),
    body([0.5, 0, 0], [-480, 0, 0], 1, 0.05),
  ];
  for (const o of [[0, 1, 2], [1, 0, 2], [2, 1, 0], [2, 0, 1]]) {
    const r = okStep(
      makeWorld(
        o.map(i => list[i]),
        { G: 0 }
      )
    );
    assert.equal(r.world.entities.length, 1, `порядок ${o}`);
    nearVec(r.world.entities[0].x, [0, 0, 0], 1e-12, 'x');
    nearVec(r.world.entities[0].v, [0, 0, 0], 1e-10, 'v');
    near(r.world.entities[0].heat, 480 * 480, 1e-6, 'тепло');
  }
});

test('§5.2 выросшее при слиянии тело, накрывшее соседа: мир цел, масса и импульс сохранены', () => {
  const w = makeWorld(
    [
      body([-0.2, 0, 0], [60, 0, 0], 1, 0.1),
      body([0.2, 0, 0], [-60, 0, 0], 1, 0.1),
      body([0, 0.215, 0], [0, 0, 0], 1, 0.1),
    ],
    { G: 0 }
  );
  const r = run(w, 10);
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  conserve(w, r.world, 'накрытие');
  const es = r.world.entities;
  for (let i = 0; i < es.length; i++)
    for (let j = i + 1; j < es.length; j++)
      assert.ok(len(sub(es[i].x, es[j].x)) >= (es[i].r + es[j].r) * (1 - 1e-9), 'тела остались наложенными');
});

test('§5.2 контакт «остановиться»: весь такт откатывается, повторный шаг ничего не меняет', () => {
  const w = makeWorld([body([-1, 0, 0], [1000, 0, 0], 1, 0.01), body([0, 0, 0], [0, 0, 0], 1, 0.01)], {
    G: 0,
    contact: 'halt',
  });
  const r = step(w);
  assert.equal(r.ok, false);
  assert.ok(r.world.halted);
  assert.equal(r.world.tick, 0);
  assert.deepEqual(r.world.entities, w.entities);
  assert.deepEqual(r.events, []);
  const again = step(r.world);
  assert.equal(again.ok, false);
  assert.equal(again.world.tick, 0);
});

test('§5.2 остановленный мир продолжается после исправления условий', () => {
  const w = step(
    makeWorld([body([-1, 0, 0], [1000, 0, 0], 1, 0.01), body([0, 0, 0], [0, 0, 0], 1, 0.01)], { G: 0, contact: 'halt' })
  ).world;
  const r = apply(w, [cmd('param.set', { name: 'contact', value: 'merge' })]);
  assert.ok(!hasError(r.diagnostics), JSON.stringify(r.diagnostics));
  const s = step(r.world);
  assert.ok(s.ok, JSON.stringify(s.diagnostics));
  assert.equal(s.world.entities.length, 1);
});

test('§5.2 переполнение чисел: такт откачен, мир остановлен, NaN нет', () => {
  const w = makeWorld([body([0, 0, 0], [0, 0, 0], 1e12, 0), body([1e-150, 0, 0], [0, 0, 0], 1e12, 0)], { G: 10 });
  const r = run(w, 5);
  for (const e of r.world.entities)
    assert.ok([e.m, e.heat, ...e.x, ...e.v, ...e.spin].every(Number.isFinite), JSON.stringify(e));
  if (!r.ok) assert.ok(r.world.halted);
});

test('§5 неизменяемость: шаг, команды и столкновения работают на глубоко замороженном мире', () => {
  let w = deepFreeze(
    makeWorld(
      [
        body([-0.3, 0.01, 0], [60, 0, 0], 1, 0.05),
        body([0.3, 0, 0], [-60, 0, 0], 1, 0.05),
        body([5, 0, 0], [0, 0.4, 0], 0.1),
      ],
      { noiseSigma: 0.1 }
    )
  );
  const text = JSON.stringify(w);
  const list = deepFreeze([
    startTask(),
    cmd('batch', {
      commands: [
        { kind: 'param.set', payload: { name: 'epsilon', value: 0.1 } },
        { kind: 'body.add', payload: body([9, 0, 0], [0, 0, 0]) },
      ],
    }),
    cmd('body.edit', { id: 'b0003', set: { v: [0, 0.5, 0] } }),
    cmd('body.remove', { id: 'b0004' }, { tick: 3 }),
  ]);
  let x = deepFreeze(apply(w, list).world);
  assert.equal(JSON.stringify(w), text);
  for (let i = 0; i < 10; i++) {
    const s = JSON.stringify(x),
      r = step(x);
    assert.ok(r.ok, JSON.stringify(r.diagnostics));
    assert.equal(JSON.stringify(x), s);
    x = deepFreeze(r.world);
  }
  assert.ok(!x.entities.some(e => e.id === 'b0004'));
});

test('§5 созданный мир не держит ссылок на конфигурацию и команду', () => {
  const x = [1, 0, 0],
    config = { profile: PROFILE, seed: 's', params: { G: 1, epsilon: 0, noiseSigma: 0 }, bodies: [body(x, [0, 0, 0])] };
  const { world } = createWorld(config);
  x[0] = 77;
  config.params.G = 9;
  assert.equal(world.entities[0].x[0], 1);
  assert.equal(world.params.G, 1);
});

test('§5 мир с отложенной командой не меняется при изменении объекта команды снаружи', () => {
  const c = cmd('body.add', body([5, 0, 0], [0, 0, 0]), { tick: 2 }),
    p = apply(makeWorld([body([1, 0, 0], [0, 0, 0])]), [c]).world,
    h = physicalHash(p);
  c.payload.x[0] = 99;
  assert.equal(physicalHash(p), h, 'отложенная команда изменилась снаружи');
});

test('§5 минус ноль не появляется в мире (решение 6)', () => {
  let w = makeWorld([body([-0, 0, 0], [-0, -0, 0]), body([1, 0, 0], [0, -1, 0]), body([-1, 0, 0], [0, 1, 0])]);
  w = apply(w, [cmd('body.edit', { id: 'b0001', set: { x: [-0, -0, -0] } })]).world;
  const walk = (o, p) => {
    if (Object.is(o, -0)) assert.fail(`−0 в ${p}`);
    if (o && typeof o === 'object') for (const k in o) walk(o[k], `${p}.${k}`);
  };
  for (let i = 0; i < 50; i++) {
    walk(w, 'world');
    w = okStep(w).world;
  }
});

test('§5.2 п. 6 тесное сближение точечных масс: нарушенный баланс энергии не проходит молча', () => {
  const w = makeWorld([body([0, 0, 0], [0, 0, 0], 1, 0), body([1, 0, 0], [0, 0.001, 0], 1e-3, 0)]),
    e0 = totals(w).energy;
  const r = run(w, 1000),
    e = totals(r.world).energy;
  assert.ok(
    !r.ok || r.diagnostics.length || Math.abs(e / e0 - 1) < 0.01,
    `энергия ${e0} → ${e}, мир не остановлен, диагностики нет`
  );
});

// T17, D13: поток, тепло, полушария, затмения, стресс — §6.4
import test from 'node:test';
import assert from 'node:assert/strict';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { fluxAt, lightSources, visibleShare } from '../src/systems/climate.js';
import { equilibrium, zone, heatStep, covered, RADIATION } from '../src/laws/climate.js';
import { makeWorld, cmd, near, hasError, sub, len, dot, deepFreeze } from './spec-kit.mjs';

const FIX = { G: 0, climate: 'on' }; // без тяготения тела стоят, геометрия известна точно
const star = (x, m = 1, extra = {}) => ({ kind: 'star', name: 'звезда', m, r: 0.05, x, v: [0, 0, 0], ...extra });
const planet = (x, climate = {}, extra = {}) => ({
  kind: 'planet',
  name: 'планета',
  m: 1e-5,
  r: 0.01,
  x,
  v: [0, 0, 0],
  climate,
  ...extra,
});
const ball = (x, r, kind = 'body') => ({ kind, name: 'тело', m: 1e-6, r, x, v: [0, 0, 0] });
const flux = (w, id) =>
  fluxAt(
    w.entities.find(e => e.id === id),
    lightSources(w.entities, w.params),
    w.entities,
    w.params
  );
const act = (w, kind, payload) => {
  const r = apply(w, [cmd(kind, payload, { tick: w.tick })]);
  assert.ok(!hasError(r.diagnostics), JSON.stringify(r.diagnostics));
  return r.world;
};
const mean = b => (b.climate.north + b.climate.south) / 2;
const S1 = 1 / (4 * Math.PI); // поток звезды массы 1 с расстояния 1

test('T17 две звезды на равном расстоянии: 2 : 1 : 0, температура непрерывна', () => {
  let w = makeWorld([star([-1, 0, 0]), star([1, 0, 0]), planet([0, 0, 0], { north: 300, south: 300 })], FIX);
  const seen = [];
  for (const gone of ['b0001', 'b0002', null]) {
    near(flux(w, 'b0003').total, S1 * (2 - seen.length), 1e-15, 'мгновенный поток');
    let prev = mean(w.entities.at(-1)),
      biggest = 0;
    for (let i = 0; i < 240; i++) {
      const r = run(w, 1);
      assert.ok(r.ok);
      w = r.world;
      const t = mean(w.entities.at(-1));
      biggest = Math.max(biggest, Math.abs(t - prev));
      // за такт температура не может измениться больше, чем на (нагрев + охлаждение)·dt/C
      const c = w.entities.at(-1).climate,
        k = RADIATION * (1 - c.greenhouse),
        cap = ((S1 * 2 * (1 - c.albedo)) / 4 + k * 400 ** 4) / 240 / c.capacity;
      assert.ok(Math.abs(t - prev) <= cap, `скачок ${t - prev} за такт`);
      prev = t;
    }
    seen.push(w.entities.at(-1).climate.flux);
    assert.ok(biggest > 0);
    if (gone) {
      const before = mean(w.entities.at(-1));
      w = act(w, 'body.remove', { id: gone });
      assert.equal(mean(w.entities.at(-1)), before, 'удаление звезды само по себе температуру не меняет');
    }
  }
  near(seen[0] / seen[1], 2, 1e-12);
  assert.equal(seen[2], 0);
});

test('T17 сумма потоков L/(4πr²) с любым числом звёзд, пропускание множителем', () => {
  const list = [star([2, 0, 0], 1.5), star([0, -3, 1], 2), star([-1, 1, 1], 0.7), star([0, 0, 9], 30)];
  for (const transmission of [1, 0.4]) {
    const w = makeWorld([planet([0.1, 0.2, 0.3], { transmission }), ...list], FIX);
    const want = list.reduce((a, s) => a + s.m ** 3 / (4 * Math.PI * len(sub(s.x, [0.1, 0.2, 0.3])) ** 2), 0);
    near(run(w, 1).world.entities[0].climate.flux, want, 1e-12 * want, 'поток у планеты');
    const c = w.entities[0].climate,
      k = RADIATION * (1 - c.greenhouse); // пропускание учитывает уже тепловой закон
    near(
      equilibrium(want, c),
      (((1 - c.albedo) * want * transmission) / 4 / k) ** 0.25,
      1e-6,
      `пропускание ${transmission}`
    );
  }
});

test('T17 равновесие: приход равен расходу, мир приходит к нему и зона обитаемости с ним согласована', () => {
  for (const climate of [
    {},
    { albedo: 0.8, greenhouse: 0 },
    { greenhouse: 0.9, internal: 0.01 },
    { transmission: 0.5 },
  ]) {
    const w = makeWorld(
        [star([1, 0, 0]), planet([0, 0, 0], { ...climate, capacity: 1e-5, north: 50, south: 50 })],
        FIX
      ),
      c = w.entities[1].climate;
    const k = RADIATION * (1 - c.greenhouse),
      T = ((((1 - c.albedo) * S1 * c.transmission) / 4 + c.internal) / k) ** 0.25;
    near(equilibrium(S1, c), T, 1e-6 * T, 'формула');
    near(mean(run(w, 2400).world.entities[1]), T, 0.01, `установившаяся ${JSON.stringify(climate)}`);
  }
  const c = makeWorld([planet([0, 0, 0])], FIX).entities[0].climate;
  for (const L of [1, 8, 0.1]) {
    const z = zone(L, c, [273, 323]);
    near(equilibrium(L / (4 * Math.PI * z.inner ** 2), c), 323, 1e-6);
    near(equilibrium(L / (4 * Math.PI * z.outer ** 2), c), 273, 1e-6);
  }
});

test('T17 неявный шаг удовлетворяет уравнению при любом такте, температура положительна и не перелетает равновесие', () => {
  const base = makeWorld([planet([0, 0, 0], { tilt: 20 })], FIX).entities[0].climate;
  for (const north of [1, 255, 5000])
    for (const [fn, fs] of [[0.08, 0.08], [0.12, 0.03], [0, 0]])
      for (const dt of [1e-6, 1 / 240, 1, 1e3, 1e9])
        for (const exchange of [0, 2e-4]) {
          const c = { ...base, north, south: 200, exchange },
            s = heatStep(c, fn, fs, dt),
            k = RADIATION * (1 - c.greenhouse),
            what = `T ${north}, поток ${fn}/${fs}, dt ${dt}`;
          assert.ok(s.north > 0 && s.south > 0 && Number.isFinite(s.north + s.south), what);
          // независимая подстановка: обмен теплом между полушариями в сумме исчезает
          const gain = ((1 - c.albedo) * (fn + fs)) / 4 + 2 * c.internal,
            loss = k * (s.north ** 4 + s.south ** 4),
            store = (c.capacity * (s.north + s.south - north - 200)) / dt;
          const scale = gain + loss + Math.abs((c.capacity * (north + 200)) / dt);
          near(store, gain - loss, 1e-6 * scale, `баланс, ${what}`);
          if (!exchange && fn === fs) {
            const T = equilibrium(fn, c);
            assert.ok(
              north > T ? s.north >= T - 1e-3 && s.north <= north : s.north <= T + 1e-3 && s.north >= north,
              `перелёт ${what}: ${s.north} при равновесии ${T}`
            );
          }
        }
});

test('T17 такт в миллион единиц: мир не сбивается, температура равна равновесию', () => {
  const w = makeWorld([star([1, 0, 0]), planet([0, 0, 0], { north: 1000, south: 10 })], FIX, {
      step: { num: 1000000, den: 1 },
    }),
    r = run(w, 3);
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  near(mean(r.world.entities[1]), equilibrium(S1, w.entities[1].climate), 0.01);
});

test('T17 без звёзд: F = 0 и остывание по точному решению dT/dt = −kT⁴/C', () => {
  const w = makeWorld([planet([0, 0, 0], { north: 300, south: 300 })], FIX, { step: { num: 1, den: 4800 } }),
    c = w.entities[0].climate,
    k = RADIATION * (1 - c.greenhouse);
  const r = run(w, 4800);
  assert.equal(r.world.entities[0].climate.flux, 0);
  near(mean(r.world.entities[0]), (300 ** -3 + (3 * k) / c.capacity) ** (-1 / 3), 0.1);
  const cold = makeWorld([planet([0, 0, 0], { north: 0, south: 0 })], FIX);
  const q = run(cold, 10);
  assert.ok(q.ok);
  assert.ok(q.world.entities[0].climate.north >= 0);
});

test('T17 погасшая звезда (чёрная дыра, нейтронная) не греет, белый карлик остывает', () => {
  const at = kind => {
    const w = makeWorld([{ kind, name: 'x', m: 1, r: 0.05, x: [1, 0, 0], v: [0, 0, 0] }, planet([0, 0, 0])], {
      ...FIX,
      evolution: 'on',
      tau0: 10,
    });
    return [flux(run(w, 1).world, 'b0002').total, flux(run(w, 4800).world, 'b0002').total];
  };
  assert.deepEqual(at('blackhole'), [0, 0]);
  const [a, b] = at('whitedwarf');
  assert.ok(a > b && b > 0 && a < S1, `карлик ${a} → ${b}`);
});

// Доля мощности, приходящая на полушарие с полюсом p от направления s: (1 + p·s)/2 (площадь проекции освещённой половины)
test('T17 полушария и времена года: наклон 0 даёт формулу плана, сумма полушарий равна потоку', () => {
  for (const tilt of [0, 23.4, 60, 90, 177])
    for (const node of [0, 90, 200])
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4,
          w = makeWorld([star([0, 0, 0]), planet([Math.cos(a), Math.sin(a), 0], { tilt, node })], FIX),
          f = flux(w, 'b0002');
        near((f.north + f.south) / 2, f.total, 1e-14, 'среднее полушарий');
        near(f.total, S1, 1e-14);
        if (!tilt) {
          near(f.north, S1, 1e-14);
          near(f.south, S1, 1e-14);
        }
        const tl = (tilt * Math.PI) / 180,
          amplitude = Math.abs(f.north / S1 - 1);
        assert.ok(amplitude <= Math.sin(tl) + 1e-12, 'не больше sin наклона');
        const back = flux(
          makeWorld([star([0, 0, 0]), planet([-Math.cos(a), -Math.sin(a), 0], { tilt, node })], FIX),
          'b0002'
        );
        near(back.north, f.south, 1e-14, 'через полгода полушария меняются местами');
      }
  const peak = Math.max(
    ...Array.from(
      { length: 720 },
      (_, i) =>
        flux(
          makeWorld(
            [
              star([0, 0, 0]),
              planet([Math.cos((i * Math.PI) / 360), Math.sin((i * Math.PI) / 360), 0], { tilt: 23.4, node: 37 }),
            ],
            FIX
          ),
          'b0002'
        ).north
    )
  );
  near(peak / S1 - 1, Math.sin((23.4 * Math.PI) / 180), 1e-4, 'амплитуда сезонов');
});

test('T17 на круговой орбите с наклоном полушария чередуют лето, без наклона — равны', () => {
  for (const tilt of [0, 30]) {
    let w = makeWorld([star([0, 0, 0]), planet([1, 0, 0], { tilt, capacity: 1e-5, exchange: 0 }, { v: [0, 1, 0] })], {
        climate: 'on',
      }),
      sign = [];
    for (let i = 0; i < 16; i++) {
      w = run(w, 94).world;
      const c = w.entities[1].climate;
      sign.push(Math.sign(Math.round((c.north - c.south) * 1e6)));
    }
    if (!tilt) assert.ok(sign.every(s => s === 0));
    else assert.ok(sign.includes(1) && sign.includes(-1));
  }
});

// Доля видимого диска: лучи из центра планеты в точки видимого диска звезды, независимо от covered()
function raysShare(p, s, balls) {
  const axis = sub(s.x, p),
    D = len(axis),
    n = axis.map(q => q / D),
    half = Math.asin(Math.min(1, s.r / D));
  const u0 = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0],
    u = u0.map((q, i) => q - dot(u0, n) * n[i]).map((q, _, a) => q / len(a)),
    v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  let all = 0,
    open = 0;
  const N = 300;
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const a = ((i + 0.5) / N) * 2 - 1,
        b = ((j + 0.5) / N) * 2 - 1,
        q = Math.hypot(a, b);
      if (q > 1) continue;
      all += 1;
      const th = half * q,
        k = q ? Math.sin(th) / q : 0,
        ray = n.map((c, m) => c * Math.cos(th) + k * (a * u[m] + b * v[m]));
      const hit = balls.some(o => {
        const c = sub(o.x, p),
          t = dot(c, ray);
        return t > 0 && len(c) < D && dot(c, c) - t * t < o.r ** 2;
      });
      if (!hit) open += 1;
    }
  return open / all;
}

test('T17 затмения: доля видимого диска совпадает с прямой трассировкой лучей', () => {
  const s = star([1, 0, 0], 1, { r: 0.05 });
  for (const balls of [
    [ball([0.5, 0, 0], 0.01)],
    [ball([0.5, 0, 0], 0.1)],
    [ball([0.5, 0.02, 0], 0.02)],
    [ball([0.5, 0.03, 0.02], 0.02)],
    [ball([0.9, 0.05, 0], 0.03)],
    [ball([0.1, 0.004, 0], 0.003)],
    [ball([0.5, 0.2, 0], 0.02)],
    [ball([-0.5, 0, 0], 0.1)],
    [ball([1.5, 0, 0], 0.2)],
  ]) {
    const w = makeWorld([s, planet([0, 0, 0]), ...balls], { ...FIX, eclipses: 'on' }),
      want = raysShare([0, 0, 0], s, balls),
      what = JSON.stringify(balls.map(b => [b.x, b.r]));
    near(visibleShare(w.entities[1], w.entities[0], w.entities), want, 0.015, what);
    near(flux(w, 'b0002').total, S1 * want, 0.015 * S1, `поток ${what}`);
    near(
      flux(makeWorld([s, planet([0, 0, 0]), ...balls], { ...FIX, eclipses: 'off' }), 'b0002').total,
      S1,
      1e-14,
      'выключенные затмения'
    );
  }
});

test('T17 затмения: два тела в разных местах диска закрывают сумму площадей', () => {
  const s = star([1, 0, 0], 1, { r: 0.05 }),
    balls = [ball([0.5, 0.015, 0], 0.008), ball([0.4, -0.012, 0], 0.005)];
  const w = makeWorld([s, planet([0, 0, 0]), ...balls], { ...FIX, eclipses: 'on' });
  near(visibleShare(w.entities[1], w.entities[0], w.entities), raysShare([0, 0, 0], s, balls), 0.015); // 1 − (0,016² + 0,0125²)/0,05²
});

test('T17 covered: предельные случаи и площадь пересечения кругов', () => {
  near(covered(1, 1, 0), 1, 1e-12);
  near(covered(1, 2, 0.5), 1, 1e-12);
  near(covered(1, 0.5, 0.2), 0.25, 1e-12);
  assert.equal(covered(1, 1, 2), 0);
  assert.equal(covered(1, 1, 5), 0);
  near(covered(1, 1, 1), ((2 * Math.PI) / 3 - Math.sqrt(3) / 2) / Math.PI, 1e-12);
  for (const [a, b] of [[1, 0.7], [0.3, 1]]) {
    let prev = Infinity;
    for (let d = 0; d <= a + b + 0.1; d += 0.01) {
      const c = covered(a, b, d);
      assert.ok(c >= 0 && c <= 1 + 1e-9 && c <= prev + 1e-9, `${a} ${b} ${d}: ${c}`);
      prev = c;
    }
  }
});

test('T17 одна звезда двойной затмевает другую; протяжённое облако и трассер не заслоняют', () => {
  const a = star([1, 0, 0], 1, { r: 0.05 }),
    b = star([2, 0, 0], 1, { r: 0.05 });
  const w = makeWorld(
    [
      a,
      b,
      planet([0, 0, 0]),
      { kind: 'cloud', name: 'о', m: 0.1, x: [0.5, 0, 0], v: [0, 0, 0] },
      { kind: 'body', name: 'т', m: 0, r: 0, x: [0.4, 0, 0], v: [0, 0, 0], tracer: true },
    ],
    { ...FIX, eclipses: 'on' }
  );
  near(flux(w, 'b0003').total, S1, 1e-12, 'дальняя звезда закрыта целиком, ближняя видна');
});

test('T17 стресс растёт вне диапазона со скоростью модельного времени, внутри — ноль; события входа и выхода', () => {
  const w = makeWorld(
    [star([1, 0, 0]), planet([0, 0, 0], { north: 200, south: 200, cold: 250, hot: 280, capacity: 5e-5 })],
    FIX
  );
  let cur = w,
    outside = 0;
  const events = [];
  for (let i = 0; i < 1200; i++) {
    const r = run(cur, 1);
    cur = r.world;
    events.push(...r.events);
    const c = cur.entities[1].climate,
      T = mean(cur.entities[1]),
      inside = T >= 250 && T <= 280;
    assert.equal(c.inside, inside, `такт ${cur.tick}, T = ${T}`);
    outside = inside ? 0 : outside + 1 / 240;
    near(c.stress, outside, 1e-9, `стресс, такт ${cur.tick}`);
  }
  const kinds = events.map(e => e.kind);
  assert.deepEqual(kinds, ['climate.entered', 'climate.left'], 'вход на 250 и выход за 280 K');
  for (const e of events) assert.equal(e.participants[0], 'b0002');
});

test('D13 удаление последней звезды приводит к остыванию и выходу из диапазона', () => {
  const warm = run(makeWorld([star([1, 0, 0]), planet([0, 0, 0], { north: 290, south: 290 })], FIX), 100).world;
  assert.equal(warm.entities[1].climate.inside, true);
  const r = run(act(warm, 'body.remove', { id: 'b0001' }), 4800),
    left = r.events.filter(e => e.kind === 'climate.left');
  assert.equal(left.length, 1);
  const c = r.world.entities[0].climate;
  assert.ok(c.north < 273 && c.stress > 0 && !c.inside);
  assert.equal(c.flux, 0);
});

test('D13 планета вплотную к звезде: поток и температура конечны', () => {
  const w = makeWorld([star([0.02, 0, 0], 1, { r: 0.01 }), planet([0, 0, 0], {}, { r: 0.001 })], FIX),
    r = run(w, 5);
  assert.ok(r.ok);
  for (const e of r.world.entities.filter(q => q.climate))
    assert.ok(Number.isFinite(e.climate.north) && e.climate.north > 0);
});

test('§6.4 негодные коэффициенты климата отклоняются, климат не меняет входной мир', () => {
  for (const bad of [
    { capacity: 0 },
    { capacity: -1 },
    { albedo: 1.5 },
    { albedo: -0.1 },
    { greenhouse: 1 },
    { internal: -1 },
    { transmission: -1 },
    { north: -5 },
    { north: NaN },
    { cold: 300, hot: 200 },
    { tilt: '5' },
    { inside: 5 },
  ]) {
    const w = makeWorld([planet([0, 0, 0])], FIX);
    assert.ok(
      hasError(apply(w, [cmd('body.edit', { id: 'b0001', set: { climate: bad } })]).diagnostics),
      JSON.stringify(bad)
    );
  }
  const w = deepFreeze(makeWorld([star([1, 0, 0]), planet([0, 0, 0])], { climate: 'on', eclipses: 'on' })),
    text = JSON.stringify(w);
  assert.ok(run(w, 50).ok);
  assert.equal(JSON.stringify(w), text);
});

// Червоточины, струны, местный закон, толчок (R5): T29, §6.3, §13.2, D17. Баланс считается здесь, независимо от кода.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { drift } from '../src/history/recorder.js';
import { worldFile, readFile } from '../src/io/files.js';
import { perturbation } from '../src/systems/strings.js';
import { createTimeline, advance, issue, activeBranch } from '../src/history/timeline.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';
import { body, cmd, dot, cross, len, near, nearVec, sub, totals } from './spec-kit.mjs';

const DT = 1 / 240,
  ORB = 'orbital.dimensionless.v1';
const gate = (o = {}) => ({
  name: 'Т',
  a: { x: [0, 0, 0], n: [-1, 0, 0], r: 0.5 },
  b: { x: [10, 0, 0], n: [0, 1, 0], r: 0.5 },
  delay: 0.5,
  capacity: 100,
  classes: [],
  cooldown: 0.5,
  loss: 'return',
  ...o,
});
const make = (bodies, structures, params = {}, profile = ORB) => {
  const { world, diagnostics } = createWorld({
    profile,
    seed: 'врата',
    params: { G: 0, ...params },
    bodies,
    structures,
  });
  assert.ok(world, JSON.stringify(diagnostics));
  return world;
};
const mass = w =>
  w.entities.reduce((s, b) => s + b.m, 0) + (w.structures?.transit ?? []).reduce((s, t) => s + t.body.m, 0);
// мир + груз в пути − внешний счёт: масса; импульс и момент груза в пути отданы во внешний счёт до выхода
const sums = w => {
  const t = totals(w),
    x = w.ledger.external;
  return { mass: mass(w) - x.mass, p: sub(t.momentum, x.momentum), l: sub(t.angular, x.angular) };
};
const session = w => {
  const s = {
    w,
    events: [],
    zero: sums(w),
    check() {
      const q = sums(s.w),
        k = 1e-9 * (1 + totals(s.w).scaleP + len(s.w.ledger.external.momentum));
      near(q.mass, s.zero.mass, 1e-10 * (1 + s.zero.mass), `масса, такт ${s.w.tick}`);
      nearVec(q.p, s.zero.p, k, `импульс, такт ${s.w.tick}`);
      nearVec(
        q.l,
        s.zero.l,
        1e-9 * (1 + totals(s.w).scaleL + len(s.w.ledger.external.angular)),
        `момент, такт ${s.w.tick}`
      );
      return s;
    },
    go(n) {
      for (let i = 0; i < n; i++) {
        const r = run(s.w, 1);
        assert.ok(r.ok, JSON.stringify(r.world.halted));
        s.w = r.world;
        s.events.push(...r.events);
        s.check();
      }
      return s;
    },
    do(kind, payload) {
      const r = apply(s.w, [cmd(kind, payload, { tick: s.w.tick })]);
      assert.ok(r.accepted.length, `${kind}: ${JSON.stringify(r.diagnostics)}`);
      s.w = r.world;
      s.events.push(...r.events);
      return s.check();
    },
    deny(kind, payload) {
      const h = physicalHash(s.w),
        r = apply(s.w, [cmd(kind, payload, { tick: s.w.tick })]);
      assert.equal(r.accepted.length, 0, `${kind} ${JSON.stringify(payload)} принято`);
      assert.ok(r.diagnostics[0].message);
      assert.equal(physicalHash(r.world), h);
      return s;
    },
    k: kind => s.events.filter(e => e.kind === kind),
  };
  return s;
};
const reload = w => {
  const r = readFile(JSON.stringify(worldFile(w)));
  assert.ok(r.world, JSON.stringify(r.diagnostics));
  return r.world;
};
const one = (v = 10, o = {}) => body([-0.2, 0.1, 0.2], [v, 0, 0], 1, 0.01, o);

test('T29 портал проходится за один шаг: путь пересёк диск, груз учтён один раз, скорость повёрнута вместе с входом', () => {
  for (const v of [3, 10, 100, 3000]) {
    const s = session(make([one(v)], { gates: [gate()] }));
    while (!s.k('gate.entered').length) s.go(1);
    const e = s.k('gate.entered')[0];
    near(e.time, 0.2 / v, 1e-9, 'момент пересечения');
    assert.equal(s.w.entities.length, 0);
    assert.equal(s.w.structures.transit.length, 1);
    assert.equal(mass(s.w), 1);
    while (!s.k('gate.left').length) s.go(1);
    const q = s.k('gate.left')[0],
      b = s.w.entities[0];
    near(q.time, e.time + 0.5, DT + 1e-9, 'выход через задержку');
    assert.ok(q.time >= e.time + 0.5 - 1e-9, 'выход раньше срока');
    nearVec(b.v, [0, v, 0], 1e-9 * v, 'скорость');
    assert.equal(b.id, 'b0001');
    assert.equal(s.w.structures.transit.length, 0);
    near(len([b.x[0] - 10, b.x[2]]), Math.hypot(0.1, 0.2), 1e-9, 'место в диске');
    assert.ok(q.causes.includes(e.id));
    s.go(20);
    assert.equal(s.k('gate.entered').length, 1);
  }
});

test('T29 вход только с лицевой стороны и только сквозь диск', () => {
  const quiet = (b, g = gate()) => {
    const s = session(make([b], { gates: [g] })).go(60);
    assert.equal(s.k('gate.entered').length, 0);
  };
  quiet(body([0.2, 0.1, 0], [-10, 0, 0]));
  quiet(body([-0.2, 0.51, 0], [10, 0, 0]));
  quiet(body([-0.2, 0.36, 0.36], [10, 0, 0]));
  quiet(body([-0.2, 0, 0], [0, 10, 0]));
  const s = session(make([body([-0.2, 0.3, 0.3], [10, 0, 0])], { gates: [gate()] })).go(60);
  assert.equal(s.k('gate.entered').length, 1);
  const t = session(make([body([10, 0.2, 0], [0, -10, 0])], { gates: [gate()] })).go(240);
  assert.equal(t.k('gate.entered')[0].facts.end, 'b');
  nearVec(t.w.entities[0].v, [-10, 0, 0], 1e-9, 'обратно — из входа наружу');
});

test('T29 поворот сохраняет длину скорости и момент вращения при произвольных ориентациях', () => {
  for (const [na, nb] of [
    [[1, 2, 3], [-2, 0, 1]],
    [[0, 0, 1], [0, 0, 1]],
    [[0, 0, 1], [0, 0, -1]],
    [[1, 1, 0], [-1, -1, 0]],
    [[1, 0, 0], [1, 0, 1e-9]],
  ]) {
    const un = n => n.map(q => q / len(n)),
      a = un(na),
      b = un(nb),
      v = a.map(q => -q * 5).map((q, i) => q + [0.3, -0.2, 0.1][i]),
      s = session(
        make(
          [
            body(
              a.map(q => q * 0.1),
              v,
              2,
              0.01
            ),
          ],
          { gates: [gate({ a: { x: [0, 0, 0], n: na, r: 1 }, b: { x: [7, 7, 7], n: nb, r: 1 } })] }
        )
      ).go(200),
      q = s.w.entities[0];
    assert.equal(s.k('gate.left').length, 1);
    near(len(q.v), len(v), 1e-9, 'скорость');
    near(dot(q.v, b), -dot(v, a), 1e-9, 'наружу');
  }
});

test('T29 вращение тела поворачивается вместе со скоростью', () => {
  const s = session(
    make([body([-1.5, 0.008, 0], [10, 0, 1], 1), body([-1.3, -0.004, 0.005], [6, 0, 1], 1)], { gates: [gate()] })
  );
  for (let i = 0; i < 40 && !s.k('body.merged').length; i++) s.go(1);
  const a = s.w.entities[0];
  assert.ok(len(a.spin) > 0);
  s.go(300);
  assert.equal(s.k('gate.left').length, 1);
  const b = s.w.entities[0];
  near(len(b.spin), len(a.spin), 1e-12, 'вращение');
  near(dot(b.v, b.spin), dot(a.v, a.spin), 1e-9, 'взаимный наклон');
  assert.equal(b.heat, a.heat);
});

test('T29 сохранение с грузом в пути: масса в файле одна, продолжение даёт тот же хеш; правка груза в файле отвергается', () => {
  const s = session(make([one(), body([3, 3, 3], [0, 0, 0], 2)], { gates: [gate()] }, { G: 1 })).go(60);
  assert.equal(s.w.structures.transit.length, 1);
  const w = reload(s.w);
  assert.equal(physicalHash(w), physicalHash(s.w));
  assert.equal(mass(w), 3);
  const a = run(w, 200),
    b = run(s.w, 200);
  assert.equal(physicalHash(a.world), physicalHash(b.world));
  assert.deepEqual(a.events, b.events);
  assert.ok(a.events.some(e => e.kind === 'gate.left'));
  const f = JSON.parse(JSON.stringify(worldFile(s.w)));
  f.world.structures.transit[0].body.m = 50;
  assert.equal(readFile(JSON.stringify(f)).world ?? null, null);
  const g = JSON.parse(JSON.stringify(worldFile(s.w)));
  g.world.structures.transit = [];
  assert.equal(readFile(JSON.stringify(g)).world ?? null, null, 'груз исчез из файла');
});

test('T29 груз в пути входит в физический хеш, ветвь с отменой возвращает его', () => {
  const tl = createTimeline(make([one()], { gates: [gate()] }));
  advance(tl, 60);
  const h = physicalHash(activeBranch(tl).head),
    t = JSON.parse(JSON.stringify(activeBranch(tl).head));
  t.structures.transit[0].due += 0.1;
  assert.notEqual(physicalHash(t), h);
  const r = issue(tl, cmd('gate.cut', { id: 'h001', end: 'b' }, { tick: 60 }));
  assert.ok(r.accepted.length, JSON.stringify(r.diagnostics));
  assert.equal(activeBranch(tl).head.entities.length, 1);
  assert.equal(activeBranch(tl).head.structures.transit.length, 0);
});

test('T29 потеря выхода: возврат', () => {
  for (const how of ['cut', 'remove']) {
    const s = session(make([one()], { gates: [gate({ loss: 'return' })] })).go(30);
    how === 'cut' ? s.do('gate.cut', { id: 'h001', end: 'b' }) : s.do('gate.remove', { id: 'h001' });
    assert.equal(s.k('gate.returned').length, 1);
    const b = s.w.entities[0];
    assert.equal(b.id, 'b0001');
    nearVec(b.v, [-10, 0, 0], 1e-9, 'вышел обратно');
    near(len(sub(b.x, [0, 0.1, 0.2])), 0, 0.05, 'у своего входа');
    s.go(300);
    assert.equal(s.w.entities.length, 1);
    assert.equal(s.k('gate.left').length, 0);
    near(mass(s.w), 1, 0, 'масса');
  }
});
test('T29 потеря выхода: пропажа записана во внешний счёт и событие, ровно один раз', () => {
  for (const how of ['cut', 'remove']) {
    const s = session(make([one()], { gates: [gate({ loss: 'lose' })] })).go(30);
    how === 'cut' ? s.do('gate.cut', { id: 'h001', end: 'b' }) : s.do('gate.remove', { id: 'h001' });
    s.go(300);
    assert.equal(s.k('gate.lost').length, 1);
    assert.equal(s.k('gate.lost')[0].participants[0], 'b0001');
    assert.equal(mass(s.w), 0);
    near(s.w.ledger.external.mass, -1, 1e-12, 'внешний счёт');
    near(drift(s.w).energyError, 0, 1e-9, 'энергия');
  }
});
test('T29 потеря выхода: удержание до восстановления, груз цел и после сохранения', () => {
  const s = session(make([one()], { gates: [gate({ loss: 'hold' })] }))
    .go(30)
    .do('gate.cut', { id: 'h001', end: 'b' })
    .go(300);
  assert.equal(s.w.entities.length, 0);
  assert.equal(mass(s.w), 1);
  s.w = reload(s.w);
  s.do('gate.restore', { id: 'h001', end: 'b' }).go(2);
  assert.equal(s.k('gate.left').length, 1);
  nearVec(s.w.entities[0].v, [0, 10, 0], 1e-9, 'скорость');
  const q = session(make([one()], { gates: [gate({ loss: 'hold' })] })).go(30);
  const r = apply(q.w, [cmd('gate.remove', { id: 'h001' }, { tick: q.w.tick })]);
  q.w = r.world;
  q.go(200);
  assert.equal(mass(q.w), 1, 'удаление при удержании не теряет груз');
});
test('T29 потеря входа, через который вошли, выходу не мешает; перерезаны оба — груз на счету', () => {
  const s = session(make([one()], { gates: [gate({ loss: 'lose' })] }))
    .go(30)
    .do('gate.cut', { id: 'h001', end: 'a' })
    .go(200);
  assert.equal(s.k('gate.left').length, 1);
  assert.equal(s.w.entities.length, 1);
  for (const loss of ['return', 'lose', 'hold'])
    session(make([one()], { gates: [gate({ loss })] }))
      .go(20)
      .do('gate.cut', { id: 'h001', end: 'a' })
      .go(5)
      .do('gate.cut', { id: 'h001', end: 'b' })
      .go(150)
      .do('gate.restore', { id: 'h001', end: 'a' })
      .do('gate.restore', { id: 'h001', end: 'b' })
      .go(50);
});
test('T29 политика, смененная при удержанном грузе, исполняется: «потеря» не оставляет груз в пути навсегда', () => {
  const s = session(make([one()], { gates: [gate({ loss: 'hold' })] }))
    .go(30)
    .do('gate.cut', { id: 'h001', end: 'b' })
    .do('gate.edit', { id: 'h001', set: { loss: 'lose' } })
    .go(300);
  assert.equal(s.w.structures.transit.length, 0, 'груз остался внутри');
  assert.equal(s.k('gate.lost').length, 1);
});

test('T29 закрытый вход не принимает, восстановленный принимает', () => {
  const s = session(make([one()], { gates: [gate()] }))
    .do('gate.cut', { id: 'h001', end: 'a' })
    .go(30);
  assert.equal(s.k('gate.entered').length, 0);
  assert.ok(s.w.entities[0].x[0] > 0);
  const t = session(make([one()], { gates: [gate()] }))
    .do('gate.cut', { id: 'h001', end: 'a' })
    .do('gate.restore', { id: 'h001', end: 'a' })
    .go(30);
  assert.equal(t.k('gate.entered').length, 1);
  const u = session(make([one()], { gates: [gate()] }))
    .do('gate.cut', { id: 'h001', end: 'b' })
    .go(30);
  assert.ok(u.k('gate.entered').length === 0 || u.w.structures.transit.length + u.w.entities.length === 1);
});

test('T29 пропускная способность: сумма масс в пути не выше предела; освободилось — снова пускает', () => {
  const late = body([-2.2, 0, 0], [3, 0, 0], 3),
    s = session(
      make(
        [
          body([-0.2, 0.1, 0], [10, 0, 0], 3),
          body([-0.25, -0.1, 0], [10, 0, 0], 3),
          body([-0.3, 0.3, 0], [10, 0, 0], 2),
          late,
        ],
        { gates: [gate({ capacity: 5, cooldown: 0 })] }
      )
    );
  let peak = 0;
  for (let i = 0; i < 300; i++) {
    s.go(1);
    peak = Math.max(
      peak,
      s.w.structures.transit.reduce((q, t) => q + t.body.m, 0)
    );
  }
  assert.equal(peak, 5);
  assert.deepEqual(
    s.k('gate.entered').map(e => e.participants[0]),
    ['b0001', 'b0003', 'b0004']
  );
  assert.deepEqual(
    s.k('gate.refused').map(e => [e.participants[0], e.facts.why]),
    [['b0002', 'capacity']]
  );
  assert.ok(s.w.entities.find(b => b.id === 'b0002').v[0] === 10, 'не пущенный летит дальше');
});
test('T29 разрешённые виды: чужой вид летит мимо', () => {
  const s = session(
    make([one(), { ...one(), kind: 'planet', x: [-0.4, 0, 0] }], { gates: [gate({ classes: ['planet'] })] })
  ).go(40);
  assert.deepEqual(
    s.k('gate.entered').map(e => e.participants[0]),
    ['b0002']
  );
  assert.equal(s.k('gate.refused')[0].facts.why, 'class');
});
test('T29 запрет повторного входа действует свой срок и переживает сохранение', () => {
  const loop = cooldown => gate({ b: { x: [-1, 0, 0], n: [1, 0, 0], r: 0.5 }, delay: 0.05, cooldown }); // от выхода до входа 0,1 T
  const a = session(make([body([-0.2, 0, 0], [10, 0, 0])], { gates: [loop(0.5)] })).go(20);
  a.w = reload(a.w);
  a.go(100);
  assert.equal(a.k('gate.entered').length, 1);
  assert.equal(a.k('gate.refused')[0].facts.why, 'cooldown');
  const b = session(make([body([-0.2, 0, 0], [10, 0, 0])], { gates: [loop(0.05)] })).go(120);
  assert.ok(b.k('gate.entered').length >= 3);
});

test('T29 масса, импульс и момент с внешним счётом при тяготении, двух червоточинах и многих телах; энергия сходится', () => {
  const bodies = [body([0, 3, 0], [0, 0, 0], 5, 0.05)];
  for (let i = 0; i < 8; i++)
    bodies.push(
      body([-0.3 - 0.4 * i, 0.3 * Math.sin(i * 2), 0.3 * Math.cos(i * 3)], [6 + i * 0.1, 0, 0], 0.1 + i * 0.05, 0.001)
    );
  const s = session(
    make(
      bodies,
      {
        gates: [
          gate({ delay: 0.3, loss: 'return', cooldown: 0.1 }),
          gate({
            name: 'В',
            a: { x: [10, 1, 0], n: [0, -1, 0], r: 0.6 },
            b: { x: [-6, 2, 1], n: [1, 0, 0], r: 0.6 },
            delay: 0.2,
            loss: 'lose',
          }),
        ],
      },
      { G: 1, epsilon: 0.05 }
    )
  );
  s.go(150);
  s.do('gate.cut', { id: 'h001', end: 'b' }).go(50);
  s.do('gate.restore', { id: 'h001', end: 'b' }).go(200);
  assert.ok(s.k('gate.entered').length >= 8, `входов ${s.k('gate.entered').length}`);
  const two = s.k('gate.entered').filter(e => e.facts.gate === 'h002').length;
  assert.ok(two >= 1, 'вторая червоточина не использована');
  near(drift(s.w).energyError, 0, 1e-4, 'энергия');
  assert.equal(
    new Set([...s.w.entities.map(b => b.id), ...s.w.structures.transit.map(t => t.body.id)]).size,
    s.w.entities.length + s.w.structures.transit.length,
    'тело в двух местах'
  );
});

test('T29 одновременно столкновение и портал: одно тело, масса одна', () => {
  const s = session(
    make([body([-0.2, 0, 0], [100, 0, 0], 1), body([-0.05, 0, 0], [0, 0, 0], 5, 0.02)], { gates: [gate()] })
  ).go(2);
  assert.equal(s.k('body.merged').length, 1);
  assert.equal(s.w.entities.length + s.w.structures.transit.length, 1);
  assert.equal(mass(s.w), 6);
  s.go(200);
  assert.equal(s.w.entities.length, 1);
  const q = session(
    make([body([-0.2, 0.01, 0], [10, 0, 0], 1), body([-0.2, -0.01, 0], [10, 0, 0], 1, 0.005)], { gates: [gate()] })
  ).go(250);
  assert.equal(mass(q.w), 2);
  assert.equal(q.k('gate.left').length, 2, 'два тела рядом вошли в один такт и вышли');
});

test('T29 выход занят: тела не накладываются, груз ждёт и выходит, когда место свободно', () => {
  const s = session(
    make([body([-0.2, 0, 0], [100, 0, 0]), body([10, 0, 0], [0, 0, 0], 5, 0.02)], { gates: [gate({ delay: 0.02 })] })
  ).go(60);
  assert.equal(mass(s.w), 6);
  assert.equal(s.k('gate.waiting').length, 1, 'сообщается один раз');
  s.do('body.edit', { id: 'b0002', set: { x: [10, 5, 5] } }).go(2);
  assert.equal(s.k('gate.left').length, 1);
});

test('T29 трассеры, галактики и облака проходят целиком, компоненты те же', () => {
  const big = { a: { x: [0, 0, 0], n: [-1, 0, 0], r: 5 }, b: { x: [100, 0, 0], n: [0, 1, 0], r: 5 } },
    galaxy = { stars: 1, gas: 0.3, halo: 5, core: 0.05, starScale: 0.5, gasScale: 0.7, haloScale: 2 };
  const t = session(make([body([-0.2, 0, 0], [10, 0, 0], 0, 0, { tracer: true })], { gates: [gate()] })).go(200);
  assert.equal(t.k('gate.left').length, 1);
  assert.equal(t.w.entities[0].tracer, true);
  assert.equal(mass(t.w), 0);
  const g = session(
    make(
      [{ kind: 'galaxy', name: 'Г', x: [-0.2, 0, 0], v: [10, 0, 0], galaxy }],
      { gates: [gate(big)] },
      {},
      'galactic.v1'
    )
  ).go(100);
  assert.equal(g.k('gate.left').length, 1);
  near(mass(g.w), 6.35, 1e-12, 'масса галактики');
  assert.deepEqual(g.w.entities[0].galaxy, galaxy);
  const c = session(
    make([{ kind: 'cloud', name: 'О', m: 2, x: [-0.2, 0, 0], v: [10, 0, 0], cloud: { scale: 1, temperature: 100 } }], {
      gates: [gate(big)],
    })
  ).go(200);
  assert.equal(c.k('gate.left').length, 1);
  near(mass(c.w), 2, 1e-12, 'масса облака');
});

test('T29 негодные червоточины: совпавшие входы, нулевой радиус и направление, чужая политика и вид, не числа', () => {
  const s = session(make([one()], { gates: [gate()] })),
    g = gate();
  for (const bad of [
    { a: { ...g.a, n: [0, 0, 0] } },
    { a: { ...g.a, r: 0 } },
    { delay: -1 },
    { delay: NaN },
    { delay: Infinity },
    { capacity: -1 },
    { capacity: NaN },
    { cooldown: -1 },
    { loss: 'x' },
    { classes: ['нло'] },
    { classes: 'star' },
    { лишнее: 1 },
    { a: null },
    { a: { ...g.a, x: [0, 0] } },
  ])
    s.deny('gate.add', { ...g, a: { ...g.a, x: [0, 9, 0] }, b: { ...g.b, x: [0, 20, 0] }, ...bad });
  s.deny('gate.cut', { id: 'h009', end: 'b' })
    .deny('gate.cut', { id: 'h001', end: 'c' })
    .deny('gate.edit', { id: 'h001', set: { b: g.a } })
    .deny('gate.remove', {});
});

test('T29 пример каталога «Червоточина»: путешественница проходит, файл в пути продолжается тем же хешем', () => {
  let w = createWorld(SCENARIOS.wormhole.config()).world,
    seen = null;
  for (let i = 0; i < 2000 && !seen; i++) {
    const r = run(w, 1);
    w = r.world;
    seen = r.events.find(e => e.kind === 'gate.entered');
  }
  assert.ok(seen);
  assert.equal(w.entities.length, 2);
  const a = run(reload(w), 400),
    b = run(w, 400);
  assert.equal(physicalHash(a.world), physicalHash(b.world));
  assert.ok(a.events.some(e => e.kind === 'gate.left'));
});

const line = (o = {}) => ({ name: 'С', a: [0, 0, -50], b: [0, 0, 50], tension: 0.05, core: 0.1, mode: 'active', ...o });
const fall = (s, n = 1, b = [body([1, 0, 0], [0, 0, 0], 2)]) =>
  run(make(b, s ? { strings: [s] } : undefined, { G: 1 }), n).world;
test('§6.3 Струна: действующая возмущает, украшение не действует и не входит в хеш, нулевое натяжение — как без неё', () => {
  const none = fall(null, 50),
    act = fall(line(), 50),
    dec = fall(line({ mode: 'decor' }), 50),
    zero = fall(line({ tension: 0 }), 50);
  nearVec(none.entities[0].v, [0, 0, 0], 0, 'без струны');
  assert.ok(len(act.entities[0].v) > 0);
  nearVec(dec.entities[0].v, [0, 0, 0], 0, 'украшение');
  nearVec(zero.entities[0].v, [0, 0, 0], 0, 'без натяжения');
  const m = s => physicalHash(make([one()], { strings: [s] }));
  assert.equal(m(line({ mode: 'decor' })), m(line({ mode: 'decor', tension: 3, a: [1, 1, 1] })), 'украшение в хеше');
  assert.notEqual(m(line()), m(line({ tension: 0.06 })));
});
test('§6.3 Струна-украшение: мир с ней и мир без неё — один и тот же физический мир (хеш)', () => {
  const s = session(make([one()])),
    h = physicalHash(s.w);
  s.do('string.add', line({ mode: 'decor' }));
  assert.equal(physicalHash(s.w), h, 'украшение изменило физический хеш');
});
test('§6.3 Струна: сила пропорциональна натяжению, не зависит от массы, у середины длинной нити направлена поперёк неё', () => {
  const v = (s, b) => fall(s, 1, b && [b]).entities[0].v,
    a = v(line()),
    c = v(line({ tension: 0.1 }));
  near(len(c) / len(a), 2, 1e-3, 'натяжение');
  nearVec(v(line(), body([1, 0, 0], [0, 0, 0], 7)), a, 1e-9, 'масса');
  near(a[1], 0, 1e-12, 'y');
  near(a[2], 0, 1e-12, 'z');
  nearVec(v(line(), body([0, 1, 0], [0, 0, 0])), [0, a[0], 0], 1e-9, 'осевая симметрия');
  nearVec(v(line(), body([-1, 0, 0], [0, 0, 0])), [-a[0], 0, 0], 1e-9, 'обратная сторона');
  assert.ok(len(v(line(), body([3, 0, 0], [0, 0, 0]))) < len(a), 'слабеет с расстоянием');
});
test('§6.3 Струна: импульс уходит во внешний счёт, энергия с полем струны сохраняется', () => {
  const s = session(
    make(
      [body([1, 0, 0], [0, 0.3, 0.1], 2), body([-2, 0.5, 0], [0, -0.2, 0], 1)],
      { strings: [line({ a: [0, 0, -3], b: [0.5, 0, 3] })] },
      { G: 1, epsilon: 0.05 }
    )
  );
  let worst = 0;
  for (let i = 0; i < 480; i++) {
    s.go(1);
    worst = Math.max(worst, Math.abs(drift(s.w).energyError));
  }
  assert.ok(worst < 1e-3, `энергия ушла на ${worst}`);
  assert.ok(len(s.w.ledger.external.momentum) > 0, 'импульс не записан');
  const d = s.w;
  s.do('string.remove', { id: 'l001' }).go(10);
  near(drift(s.w).energyError, 0, 2e-3, 'снятие струны учтено');
  assert.ok(d);
});
test('§6.3 Струна: карта возмущения показывает действующую и пуста для украшения', () => {
  const map = mode =>
    perturbation(make([one()], { strings: [line({ mode })] }, { G: 1 }), { center: [0, 0, 0], half: 2, n: 8 });
  assert.ok(map('active').cells.some(c => len([].concat(c.string)) > 0));
  assert.ok(map('decor').cells.every(c => len([].concat(c.string)) === 0));
  for (const c of map('active').cells) assert.ok(c.share === null || (c.share >= 0 && c.share <= 1), `доля ${c.share}`);
});
test('§6.3 Струна: негодные описания', () => {
  const s = session(make([one()]));
  for (const bad of [
    { b: [0, 0, -50] },
    { core: 0 },
    { tension: -1 },
    { tension: Infinity },
    { mode: 'x' },
    { лишнее: 1 },
    { a: [0, 0, NaN] },
  ])
    s.deny('string.add', line(bad));
});

const zone = (o = {}) => ({ name: 'З', x: [0, 0, 0], r: 1, drag: 0, push: [0, 0, 0], from: 0, until: null, ...o });
test('§11.1 Местный закон: торможение и ускорение действуют только внутри шара и своего срока, изменение импульса — во внешнем счёте', () => {
  const at = (z, n = 240, b = body([0, 0, 0], [0.5, 0, 0], 2)) => session(make([b], { zones: [z] })).go(n);
  near(at(zone({ drag: 0.8 })).w.entities[0].v[0], 0.5 * Math.exp(-0.8), 2e-3, 'торможение');
  nearVec(at(zone({ push: [0, 0.3, 0] })).w.entities[0].v, [0.5, 0.3, 0], 1e-9, 'ускорение');
  nearVec(
    at(zone({ drag: 5, push: [1, 1, 1] }), 240, body([3, 0, 0], [0.5, 0, 0])).w.entities[0].v,
    [0.5, 0, 0],
    0,
    'снаружи'
  );
  nearVec(
    at(zone({ push: [0, 0.3, 0], from: 0.25, until: 0.75 })).w.entities[0].v,
    [0.5, 0.15, 0],
    0.3 * DT + 1e-9,
    'срок'
  );
  const s = at(zone({ drag: 0.8, push: [0, 0.3, 0] }));
  nearVec(s.w.ledger.external.momentum, sub(totals(s.w).momentum, [1, 0, 0]), 1e-9, 'внешний счёт');
  near(drift(s.w).energyError, 0, 1e-9, 'энергия');
  const big = at(zone({ drag: 1e6 }));
  assert.ok(len(big.w.entities[0].v) <= 0.5, 'сильное торможение не разгоняет');
});
test('§11.1 Толчок: Δv = j/m, импульс и энергия во внешнем счёте', () => {
  const s = session(make([body([1, 2, 0], [0.5, 0, 0], 2)])).do('body.impulse', { id: 'b0001', j: [0, 3, 1] }),
    x = s.w.ledger.external;
  nearVec(s.w.entities[0].v, [0.5, 1.5, 0.5], 1e-12, 'v');
  nearVec(x.momentum, [0, 3, 1], 1e-12, 'импульс');
  near(x.energy, 10 / 4, 1e-12, 'энергия');
  nearVec(x.angular, cross([1, 2, 0], [0, 3, 1]), 1e-12, 'момент');
  for (const j of [[0, 0], [NaN, 0, 0], null, 'x']) s.deny('body.impulse', { id: 'b0001', j });
  s.deny('body.impulse', { id: 'b0009', j: [1, 0, 0] });
});

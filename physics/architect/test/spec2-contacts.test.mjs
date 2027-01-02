// T18, D12: столкновения, захват, выброс — §5.2, §6.2
import test from 'node:test';
import assert from 'node:assert/strict';
import { apply } from '../src/core/commands.js';
import { run, step } from '../src/core/step.js';
import { physicalHash } from '../src/core/world.js';
import { drift } from '../src/history/recorder.js';
import { worldFile, readFile } from '../src/io/files.js';
import { body, makeWorld, cmd, near, nearVec, totals, hasError } from './spec-kit.mjs';

const of = (r, kind) => r.events.filter(e => e.kind === kind);
const hole = (x, v, m, r) => ({ kind: 'blackhole', name: 'дыра', m, r, x, v });
const named = (b, name) => ({ ...b, name });
const permutations = a =>
  a.length < 2 ? [a] : a.flatMap((q, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [q, ...p]));
// Проверка всех сумм через смену состава: масса, импульс, полный момент, равномерный ход центра масс, энергия с учётом отданной веществу
function balance(w0, w1, what, tolE = 1e-3) {
  const a = totals(w0),
    b = totals(w1),
    t = ((w1.tick - w0.tick) * w0.step.num) / w0.step.den;
  near(b.mass, a.mass, 1e-10 * Math.max(1, a.mass), `${what}: масса`);
  nearVec(b.momentum, a.momentum, 1e-10 * Math.max(1, a.scaleP), `${what}: импульс`);
  nearVec(b.angular, a.angular, 1e-9 * Math.max(1, a.scaleL), `${what}: момент`);
  nearVec(
    b.center,
    a.center.map((q, i) => q + (a.momentum[i] / a.mass) * t),
    1e-9 * Math.max(1, a.scaleP),
    `${what}: центр масс`
  );
  const d = drift(w1);
  assert.ok(d.energyError < tolE, `${what}: энергия с учётом exchange, невязка ${d.energyError}`);
}

test('T18 касательный пролёт: промах на волос мимо и задевание на волос внутрь, при любой скорости', () => {
  for (const v of [0.3, 20, 700])
    for (const [b, hit] of [
      [0.03 * (1 + 1e-6), false],
      [0.03 * (1 - 1e-6), true],
      [0.02, true],
      [0, true],
      [0.031, false],
    ])
      for (const shift of [0, 0.123]) {
        const T = 1 / v,
          w = makeWorld(
            [body([-0.5 - (shift * v) / 240, b, 0], [v, 0, 0], 2, 0.01), body([0, 0, 0], [0, 0, 0], 1, 0.02)],
            { G: 0 }
          );
        const r = run(w, Math.ceil(T * 240) + 3),
          m = of(r, 'body.merged');
        assert.ok(r.ok);
        assert.equal(m.length, hit ? 1 : 0, `v = ${v}, прицельное ${b}`);
        if (hit) {
          near(
            m[0].time,
            (0.5 + (shift * v) / 240 - Math.sqrt(0.03 ** 2 - b * b)) / v,
            1e-9,
            `момент касания, v = ${v}`
          );
          near(m[0].facts.heat, ((2 / 3) * v * v) / 2, 1e-9 * v * v, 'тепло = μv²/2');
          balance(w, r.world, `v = ${v}`);
        }
      }
});

test('T18 быстрый контакт двух движущихся тел за один такт', () => {
  const w = makeWorld([body([-1, 0, 0.001], [1000, 50, 0], 1, 0.01), body([1, 0, 0], [-1000, 50, 0], 3, 0.01)], {
      G: 0,
    }),
    r = run(w, 1);
  assert.equal(of(r, 'body.merged').length, 1);
  near(of(r, 'body.merged')[0].time, (2 - Math.sqrt(0.0004 - 1e-6)) / 2000, 1e-9);
  balance(w, r.world, 'лоб в лоб');
});

test('T18 захват чёрной дырой: граница — радиус захвата, масса переходит один раз', () => {
  for (const contact of ['merge', 'eject']) {
    const w = makeWorld(
      [hole([0, 0, 0], [0, 0, 0], 5, 0.1), named(body([1, 0.02, 0], [-60, 0, 0], 0.5, 0.01), 'жертва')],
      { G: 0, contact }
    );
    const r = run(w, 500),
      m = of(r, 'body.merged');
    assert.equal(m.length, 1);
    assert.equal(m[0].facts.capture, true);
    assert.ok(!m[0].facts.cloud, 'захват без выброса');
    assert.equal(r.world.entities.length, 1);
    const b = r.world.entities[0];
    assert.equal(b.kind, 'blackhole');
    near(b.m, 5.5, 1e-12);
    assert.deepEqual(b.parents, ['b0001', 'b0002']);
    balance(w, r.world, `захват ${contact}`);
  }
});

test('D12 радиус захвата по умолчанию horizon·m и не связан со «скоростью света»', () => {
  for (const c of [1, 50, 3e5]) {
    const w = makeWorld([{ kind: 'blackhole', name: 'д', m: 7, x: [0, 0, 0], v: [0, 0, 0] }], { c, horizon: 0.02 });
    near(w.entities[0].r, 0.14, 1e-12);
  }
});

test('T18 пойманный трассер исчезает, дыра сохраняет ID и массу, соседи не замечают', () => {
  const list = [hole([0, 0, 0], [0.1, 0, 0], 5, 0.1), body([3, 0, 0], [0, 1.2, 0], 0.5)];
  const tr = [[1, 0, 0], [0, 2, 0], [0.5, 0.5, 0], [0, 0, 1]].map(x =>
    body(
      x,
      x.map(q => -20 * q),
      0,
      0,
      { tracer: true }
    )
  );
  const a = run(makeWorld(list), 400),
    r = run(makeWorld([...list, ...tr]), 400);
  assert.equal(of(r, 'tracer.captured').length, 4);
  assert.equal(of(r, 'body.merged').length, 0);
  assert.deepEqual(
    r.world.entities.map(e => [e.id, e.m, e.x, e.v]),
    a.world.entities.map(e => [e.id, e.m, e.x, e.v])
  );
});

test('T18 тройной контакт: одновременный удар не зависит от порядка тел', () => {
  const s = Math.sqrt(3) / 2,
    three = [
      [1, 0, 1], [-0.5, s, 2], [-0.5, -s, 3],
    ].map(([x, y, m], i) => named(body([x, y, 0], [-30 * x, -30 * y, 0], m, 0.05), `т${i}`));
  for (const contact of ['merge', 'eject'])
    for (const G of [0, 1]) {
      const ends = permutations(three).map(p => {
        const w = makeWorld(p, { G, contact }),
          r = run(w, 30);
        assert.ok(r.ok);
        balance(w, r.world, 'тройной');
        assert.equal(of(r, 'body.merged').length, 2);
        const main = r.world.entities.find(e => e.kind === 'body');
        return [
          main.m,
          r.world.entities.length,
          ...main.x,
          ...main.v,
          ...main.spin,
          ...(contact === 'merge' ? [main.heat] : []),
        ]; // при выбросе делёж тепла законно зависит от пары ID
      });
      const spread = ends[0].map((_, i) => Math.max(...ends.map(e => e[i])) - Math.min(...ends.map(e => e[i])));
      assert.ok(
        spread.every(q => q < 1e-9 * 1e4),
        `${contact}, G = ${G}: итог зависит от порядка, разброс ${spread.map(q => q.toPrecision(2))}`
      );
    }
});

test('T18 неодновременный тройной контакт: перестановка входных тел даёт тот же ход событий', () => {
  const three = [
    named(body([0, 0, 0], [0, 0, 0], 1, 0.05), 'центр'),
    named(body([1, 0.01, 0], [-100, 0, 0], 2, 0.05), 'правый'),
    named(body([-1.1, 0, 0.01], [100, 0, 0], 3, 0.05), 'левый'),
  ];
  const seen = permutations(three).map(p => {
    const r = run(makeWorld(p), 20);
    return of(r, 'body.merged').map(e => [
      e.time.toFixed(10),
      e.facts.parents
        .map(q => q.m)
        .sort()
        .join(),
    ]);
  });
  for (const s of seen) assert.deepEqual(s, seen[0]);
  assert.equal(seen[0].length, 2);
});

test('T18 при равном времени захват раньше столкновения (§5.2), при любом порядке тел', () => {
  const three = [
    named(body([0, 0, 0], [0, 48, 0], 1, 0.05), 'снаряд'),
    named(body([0.1, 1, 0], [0, 0, 0], 1, 0.05), 'камень'),
    { ...hole([-0.1, 1, 0], [0, 0, 0], 1, 0.05), name: 'дыра' },
  ];
  for (const p of permutations(three)) {
    const r = run(makeWorld(p, { G: 0 }), 6),
      m = of(r, 'body.merged');
    assert.ok(m.length >= 1);
    assert.equal(m[0].facts.capture, true, `порядок ${p.map(b => b.name)}: первым прошло столкновение`);
    assert.deepEqual(m[0].facts.parents.map(q => q.name).sort(), ['дыра', 'снаряд']);
  }
});

test('T18 выброс: масса, импульс, момент, центр масс, энергия; доля из параметра, повторного слияния нет', () => {
  for (const ejectFraction of [0.05, 0.3])
    for (const G of [0, 1]) {
      const w = makeWorld(
          [body([-0.5, 0.01, 0], [20, 0.1, 0], 2, 0.02), body([0.5, 0, 0.005], [-20, 0, 0.2], 1, 0.02)],
          { G, contact: 'eject', ejectFraction }
        ),
        r = run(w, 480);
      const m = of(r, 'body.merged');
      assert.equal(m.length, 1, 'выброс не сливается обратно');
      assert.equal(r.world.entities.length, 2);
      const cloud = r.world.entities.find(e => e.kind === 'cloud');
      assert.ok(cloud);
      near(m[0].facts.ejected, cloud.m, 1e-12);
      near(cloud.m, 3 * ejectFraction, 1e-9, 'доля выброса');
      balance(w, r.world, `выброс ${ejectFraction}, G = ${G}`);
      assert.deepEqual(cloud.parents, [m[0].facts.result]);
    }
});

test('T18 сохранённый файл открывается сразу после выброса', () => {
  const w = run(
    makeWorld([body([-0.5, 0, 0], [20, 0, 0], 2, 0.02), body([0.5, 0, 0], [-20, 0, 0], 1, 0.02)], { contact: 'eject' }),
    20
  ).world;
  assert.equal(w.entities.length, 2);
  const r = readFile(JSON.stringify(worldFile(w)));
  assert.equal(r.kind, 'universe', JSON.stringify(r.diagnostics));
});

test('T18 halt: мир остаётся на такте до удара, без событий, с местом конфликта; дальше не идёт', () => {
  const w = makeWorld([body([-0.5, 0, 0], [20, 0, 0], 2, 0.02), body([0.5, 0, 0], [-20, 0, 0], 1, 0.02)], {
      G: 0,
      contact: 'halt',
    }),
    r = run(w, 20);
  assert.equal(r.ok, false);
  assert.equal(r.world.halted.code, 'contact.halt');
  assert.equal(r.world.tick, Math.ceil((0.96 / 40) * 240) - 1);
  assert.equal(r.events.length, 0);
  assert.equal(r.world.entities.length, 2);
  assert.ok(r.world.halted.facts.at);
  const again = step(r.world);
  assert.equal(again.ok, false);
  assert.equal(physicalHash(again.world), physicalHash(r.world));
  assert.equal(totals(r.world).mass, 3);
});

test('T18 halt останавливает мир и при захвате чёрной дырой', () => {
  const r = run(
    makeWorld([hole([0, 0, 0], [0, 0, 0], 5, 0.1), body([1, 0, 0], [-20, 0, 0], 1, 0.01)], { contact: 'halt' }),
    60
  );
  assert.equal(r.ok, false);
  assert.equal(r.world.halted.code, 'contact.halt');
  assert.equal(r.world.entities.length, 2);
});

test('T18 серия из многих ударов в одном такте: все суммы целы, итог один', () => {
  const list = Array.from({ length: 12 }, (_, i) => body([i * 0.1, 0.0005 * i, 0], [-300 * i, 0, 0], 1 + i / 10, 0.01));
  const w = makeWorld(list, { G: 0 }),
    r = run(w, 10);
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  assert.equal(of(r, 'body.merged').length, 11);
  assert.equal(r.world.entities.length, 1);
  balance(w, r.world, 'серия');
});

test('T18 сближающаяся тяготением пара касается на сумме радиусов, а не на пролёте центров', () => {
  // падение из покоя: v² = 2GM(1/r − 1/r₀) в момент касания r = R, тепло = μv²/2
  const w = makeWorld([body([-0.5, 0, 0], [0, 0, 0], 1, 0.05), body([0.5, 0, 0], [0, 0, 0], 1, 0.05)]),
    r = run(w, 400),
    m = of(r, 'body.merged');
  assert.equal(m.length, 1);
  near(m[0].facts.heat, (1 / 0.1 - 1) * 1, 0.09, 'тепло удара');
  near(m[0].time, Math.sqrt(1 / 4) * (Math.sqrt(0.1 * 0.9) + Math.acos(Math.sqrt(0.1))), 2e-3, 'время падения');
  balance(w, r.world, 'падение', 1e-2);
});

test('T18 правка, создающая перекрытие, отклоняется и мир не меняется', () => {
  const w = makeWorld([body([0, 0, 0], [0, 0, 0], 1, 0.1), body([1, 0, 0], [0, 0, 0], 1, 0.1)]);
  for (const set of [{ x: [0.15, 0, 0] }, { r: 0.95 }, { x: [0, 0, 0] }]) {
    const r = apply(w, [cmd('body.edit', { id: 'b0002', set })]);
    assert.ok(hasError(r.diagnostics));
    assert.equal(physicalHash(r.world), physicalHash(w));
  }
});

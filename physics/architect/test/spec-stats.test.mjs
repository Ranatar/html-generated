// Случайность: §5.3 и §16.2
import test from 'node:test';
import assert from 'node:assert/strict';
import { philox, uniform2, normal2, hazard, occurs } from '../src/core/philox.js';
import { step, run } from '../src/core/step.js';
import { apply } from '../src/core/commands.js';
import { drift } from '../src/history/recorder.js';
import { body, makeWorld, pairWorld, cmd, near, totals } from './spec-kit.mjs';

const addr = (i, extra = {}) => ({ seed: 'spec', system: 'test', lineage: `b${i}`, kind: 'try', tick: 1, ...extra });

test('§5.3 Philox4x32-10: опубликованные векторы Random123', () => {
  const hex = a => [...a].map(q => (q >>> 0).toString(16).padStart(8, '0')).join(' ');
  assert.equal(hex(philox(0, 0, 0, 0, 0, 0)), '6627e8d5 e169c58d bc57ac4c 9b00dbd8');
  const f = 0xffffffff;
  assert.equal(hex(philox(f, f, f, f, f, f)), '408f276d 41c83b0e a20bc7c6 6d5451fd');
  assert.equal(
    hex(philox(0x243f6a88, 0x85a308d3, 0x13198a2e, 0x03707344, 0xa4093822, 0x299f31d0)),
    'd16cfe09 94fdcceb 5001e420 24126ea1'
  );
});

test('§16.2 λ=0,2, Δt=1: 10 000 испытаний, доля 0,18127±0,02; два полуинтервала согласованы', () => {
  const N = 10000,
    want = 1 - Math.exp(-0.2);
  near(hazard(0.2, 1), want, 1e-15, 'вероятность');
  let one = 0,
    two = 0;
  for (let i = 0; i < N; i++) {
    if (occurs(addr(i), 0.2, 1)) one++;
    if (occurs(addr(i, { tick: 2 }), 0.2, 0.5) || occurs(addr(i, { tick: 3 }), 0.2, 0.5)) two++;
  }
  near(one / N, want, 0.02, 'целый шаг');
  near(two / N, want, 0.02, 'полуинтервалы');
  let byTick = 0; // одна линия, разные такты
  for (let i = 0; i < N; i++) if (occurs(addr(0, { tick: i }), 0.2, 1)) byTick++;
  near(byTick / N, want, 0.02, 'по тактам');
});

test('§5.3 нулевая интенсивность невозможна, огромная — достоверна, малая не теряется', () => {
  for (let i = 0; i < 2000; i++) {
    assert.equal(occurs(addr(i), 0, 1), false);
    assert.equal(occurs(addr(i), 0.2, 0), false);
    assert.equal(occurs(addr(i), 1e9, 1), true);
  }
  near(hazard(1e-18, 1) / 1e-18, 1, 1e-12, 'малая интенсивность');
});

test('§5.3 адрес: каждая часть влияет, повтор равен', () => {
  const base = addr(1),
    u = a => JSON.stringify(uniform2(a));
  assert.equal(u(base), u({ ...base }));
  for (const d of [
    { seed: 'x' },
    { system: 'x' },
    { lineage: 'x' },
    { kind: 'x' },
    { tick: 2 },
    { sample: 1 },
    { tick: 1 + 2 ** 32 },
  ])
    assert.notEqual(u(base), u({ ...base, ...d }), JSON.stringify(d));
  assert.notEqual(
    u({ ...base, system: 'ab', lineage: 'c' }),
    u({ ...base, system: 'a', lineage: 'bc' }),
    'склейка полей адреса'
  );
});

test('§16.2 нормальные числа: среднее, дисперсия, хвост', () => {
  let n = 0,
    s = 0,
    q = 0,
    t = 0;
  for (let i = 0; i < 20000; i++)
    for (const z of normal2(addr(i))) {
      assert.ok(Number.isFinite(z));
      n++;
      s += z;
      q += z * z;
      if (Math.abs(z) > 1.959964) t++;
    }
  near(s / n, 0, 5 / Math.sqrt(n), 'среднее');
  near(q / n, 1, 5 * Math.sqrt(2 / n), 'дисперсия');
  near(t / n, 0.05, 0.006, 'хвост');
});

const cloud = (sigma, den = 240) =>
  makeWorld(
    Array.from({ length: 300 }, (_, i) => body([10 * i, 0, 0], [0, 0, 0], 1 + (i % 3), 1e-6)),
    { G: 0, noiseSigma: sigma },
    { step: { num: 1, den } }
  );

for (const den of [240, 60]) {
  test(`§5.3 толчки скорости: среднее 0, дисперсия σ²Δt, шаг 1/${den}`, () => {
    const sigma = 0.3;
    let w = cloud(sigma, den),
      n = 0,
      s = 0,
      q = 0,
      cross = 0,
      serial = 0,
      prev = null;
    for (let k = 0; k < 30; k++) {
      const next = step(w).world;
      const d = next.entities.map((e, i) => e.v.map((z, j) => z - w.entities[i].v[j]));
      d.forEach((a, i) => {
        for (const z of a) {
          n++;
          s += z;
          q += z * z;
        }
        cross += a[0] * a[1];
        if (prev) serial += a[0] * prev[i][0];
      });
      prev = d;
      w = next;
    }
    const want = (sigma * sigma) / den;
    near(s / n / Math.sqrt(want), 0, 5 / Math.sqrt(n), 'среднее');
    near(q / n / want, 1, 5 * Math.sqrt(2 / n), 'дисперсия');
    near(cross / (n / 3) / want, 0, 5 / Math.sqrt(n / 3), 'связь осей');
    near(serial / (n / 3) / want, 0, 5 / Math.sqrt(n / 3), 'связь тактов');
  });
}

test('§5.3 σ=0 — ровно без толчков; толчок тела не зависит от соседей и их удаления', () => {
  assert.ok(run(cloud(0), 5).world.entities.every(e => e.v.every(q => q === 0)));
  const w = makeWorld([body([0, 0, 0], [0, 0, 0]), body([50, 0, 0], [0, 0, 0]), body([90, 0, 0], [0, 0, 0])], {
    G: 0,
    noiseSigma: 0.5,
  });
  const a = run(w, 20).world;
  const b = run(
    apply(w, [cmd('body.remove', { id: 'b0001' }), cmd('body.add', body([-70, 0, 0], [0, 0, 0]))]).world,
    20
  ).world;
  for (const id of ['b0002', 'b0003'])
    assert.deepEqual(a.entities.find(e => e.id === id).v, b.entities.find(e => e.id === id).v);
});

test('§6.2 работа толчков и правок учтена отдельно: дрейф энергии остаётся малым', () => {
  let w = pairWorld(1, { noiseSigma: 0.05 });
  const e0 = totals(w).energy;
  w = run(w, 1000).world;
  assert.ok(Math.abs(totals(w).energy / e0 - 1) > 1e-6, 'толчки обязаны менять энергию');
  w = apply(w, [cmd('body.add', body([20, 0, 0], [0, 0, 0], 0.5), { tick: 1000 })]).world;
  w = run(w, 500).world;
  const d = drift(w);
  assert.ok(Math.abs(d.energyError) < 1e-4, `энергия ${d.energyError}`);
  assert.ok(Math.abs(d.momentumError) < 1e-10, `импульс ${d.momentumError}`);
  assert.ok(Math.abs(d.angularError) < 1e-10, `момент ${d.angularError}`);
});

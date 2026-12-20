// Тесты версии 2: тяготение, термодинамика, обращённые источники.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/core/gravity.js';
import * as Th from '../src/core/thermo.js';
import { emissionEvents } from '../src/core/optics.js';
import { makeSky, traceSky, samples, rng } from '../src/core/sky.js';

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} ≉ ${b}`);

test('тяготение: круговая орбита остаётся круговой; скорость не выше 1/√2', () => {
  for (const sg of [1, -1]) {
    const R = 10, v = G.circularSpeed(sg, 1, R);
    const o = G.orbit(sg, 1, G.initial(sg, 1, R, v, Math.PI / 2), { maxTau: 300 });
    for (const p of o.pts) near(p.r, R, 1e-5);
  }
  assert.ok(G.circularSpeed(1, 1, 0.01) < Math.SQRT1_2 && G.circularSpeed(1, 1, 0.01) > 0.70);
});

test('тяготение: интеграл движения ṙ² = (1 − L²/r²)f − E² держится вдоль орбиты', () => {
  const s = G.initial(1, 1, 8, 0.4, 1.1);
  const o = G.orbit(1, 1, s, { maxTau: 150, every: 1 });
  // по соседним точкам: ṙ ≈ Δr/Δτ
  let worst = 0;
  for (let i = 1; i + 1 < o.pts.length; i += 7) {
    const a = o.pts[i - 1], b = o.pts[i + 1], p = o.pts[i];
    const rd = (b.r - a.r) / (b.tau - a.tau);
    const rhs = (1 - o.L * o.L / (p.r * p.r)) * G.f(1, 1, p.r) - o.E * o.E;
    worst = Math.max(worst, Math.abs(rd * rd - rhs));
  }
  assert.ok(worst < 1e-3, 'невязка ' + worst);
});

test('тяготение: у них близкий пролёт отбрасывает, у нас — под горизонт', () => {
  const a = G.flyby(1, 1, 1, 3), b = G.flyby(-1, 1, 0.9, 3);
  assert.equal(a.end, 'escape'); assert.ok(a.deflection < 0);
  assert.equal(b.end, 'horizon');
});

test('тяготение: в слабом поле медленное отклоняется к массе, быстрее синего — от массы', () => {
  const slow = G.flyby(1, 1, 0.5, 40), fast = G.flyby(1, 1, 1.4, 40);
  assert.ok(slow.deflection > 0 && fast.deflection < 0);
  // приближённо δ ≈ 2M(1 − v²)/(b v²)
  const approx = 2 * (1 - 0.25) / (40 * 0.25);
  assert.ok(Math.abs(slow.deflection - approx) / approx < 0.2);
});

test('тяготение: часы у массы спешат у них и отстают у нас; связанная частица у них имеет E > 1', () => {
  assert.ok(G.clockRate(1, 1, 3) > 1 && G.clockRate(-1, 1, 3) < 1);
  const s = G.initial(1, 1, 10, G.circularSpeed(1, 1, 10), Math.PI / 2);
  assert.ok(s.E > 1);
  near(G.escapeSpeed(1, 8), 0.5);
});

test('термодинамика: средняя энергия газа и её пределы', () => {
  near(Th.gasMeanEnergy(0), 3 * Math.PI / 16, 1e-4);
  assert.ok(Th.gasMeanEnergy(200) < 0.02 && Th.gasMeanEnergy(-200) > 0.98);
  for (const b of [-20, -1, 0.5, 7]) near(Th.betaOfEnergy(Th.gasMeanEnergy(b)), b, 1e-6);
});

test('термодинамика: температура одной частицы меняет знак на скорости 1', () => {
  const E = (v) => 1 / Math.sqrt(1 + v * v);
  assert.ok(Th.particleT(1, E(0.2)) < 0 && Th.particleT(1, E(2)) > 0);
  assert.ok(Math.abs(Th.particleT(1, E(0.999))) > 50);
  assert.ok(Th.particleT(-1, 1.5) > 0);
});

test('термодинамика: медленный газ (T < 0) отдаёт энергию быстрому (T > 0) и сам разгоняется', () => {
  const R = rng(5);
  const A = Th.makeGas(300, 0.15, R), B = Th.makeGas(300, 2.5, R);
  const a0 = Th.meanEnergy(A), b0 = Th.meanEnergy(B), tot = a0 + b0;
  for (let i = 0; i < 6; i++) Th.stepGases(A, B, R, 1500, 250);
  assert.ok(Th.meanEnergy(A) < a0 - 0.1, 'энергия медленного газа падает — его частицы быстрее');
  assert.ok(Th.meanEnergy(B) > b0 + 0.1);
  near(Th.meanEnergy(A) + Th.meanEnergy(B), tot, 1e-9);
  // массы сохраняются
  for (let i = 0; i < 300; i++) near(Math.hypot(A[4 * i], A[4 * i + 1], A[4 * i + 2], A[4 * i + 3]), 1, 1e-9);
});

test('излучение: спектры обращаются в ноль на краях; плотность энергии — с горбом, мощность — с пиком у ω = 0', () => {
  assert.equal(Th.planckU(1, 0.3), 0); assert.equal(Th.planckI(0, 0.3), 0);
  assert.ok(Th.classicalI(0, 1) > Th.classicalI(0.5, 1));
  let best = 0, at = 0; for (let w = 0.01; w < 1; w += 0.01) { const v = Th.planckU(w, 0.2); if (v > best) { best = v; at = w; } }
  assert.ok(at > 0.05 && at < 0.95);
  assert.ok(Th.planckI(0.01, 0.2) > Th.planckI(0.3, 0.2), 'испускание сильнее всего у бесконечно быстрого света');
});

test('обращённые источники: изображения в нашем будущем, след направлен вперёд по движению', () => {
  const r = 30, vt = 0.1, th = Math.atan(vt);
  const U = [-Math.cos(th), -Math.sin(th), 0, 0]; // идёт в наше прошлое; в нашем времени смещается по +x
  const ev = emissionEvents([0, 0, 0, r], U, 1, true);
  assert.equal(ev.length, 1); assert.ok(ev[0].t > 0);
  const red = emissionEvents([0, 0, 0, r], U, 0.7, true)[0], vio = emissionEvents([0, 0, 0, r], U, 1.43, true)[0];
  assert.ok(red.t > vio.t, 'красный — из более далёкого будущего');
  assert.ok(red.x > vio.x && vio.x > 0, 'изображения впереди по движению');
  const sky = makeSky({ stars: 20, rMin: 5, rMax: 40, vSpread: 0.1, bodies: 0, reversed: 15, seed: 3 });
  const th2 = traceSky(sky, samples(10 * Math.PI / 180, 16)).filter((t) => t.src.kind === 'rev');
  assert.ok(th2.length >= 15 && th2.every((t) => t.pts.every((p) => p.e.t > 0)));
});

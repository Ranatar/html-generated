import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/core/metric.js';
import { tracePath, polylineProperTime, presetJourneys } from '../src/core/kinematics.js';
import * as Lt from '../src/core/light.js';
import { displayRgbOfNm } from '../src/core/color.js';
import { emissionEvents, emissionEventsBrute, orthogonalBodyImages, transverseSpeedFromTrail } from '../src/core/optics.js';
import { makeSky, boostSources, samples, traceSky, rng } from '../src/core/sky.js';
import * as W from '../src/core/waves.js';
import { decay, emission, scatter, decayWithPhoton, wellTrajectory } from '../src/core/momentum.js';

const near = (a, b, eps = 1e-9, msg) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), msg || `${a} ≉ ${b}`);

test('метрика: переходы сохраняют интервал в обоих мирах', () => {
  const R = rng(3);
  for (const sigma of [1, -1, 0.3, -0.6]) for (let i = 0; i < 200; i++) {
    const a = (R() - 0.5) * 3, t = (R() - 0.5) * 10, x = (R() - 0.5) * 10;
    const [tp, xp] = M.toFrame(sigma, a, t, x);
    near(M.interval2(sigma, tp, xp), M.interval2(sigma, t, x), 1e-9);
    const [t2, x2] = M.fromFrame(sigma, a, tp, xp);
    near(t2, t, 1e-9); near(x2, x, 1e-9);
  }
});

test('метрика: тело в своём отсчёте покоится', () => {
  for (const sigma of [1, -1]) for (const v of [0.1, 0.6, 0.95, 3]) {
    if (sigma < 0 && v >= 1) continue;
    const a = M.angleFromV(sigma, v);
    const [tp, xp] = M.toFrame(sigma, a, M.C(sigma, a), M.S(sigma, a));
    near(xp, 0, 1e-12); near(tp, 1, 1e-12);
  }
});

test('сложение скоростей: у нас — формула СТО, у них tg 45° ⊕ tg 45° = ∞', () => {
  near(M.addVelocities(-1, 0.5, 0.5), 0.8);
  near(M.addVelocities(-1, 0.9, 0.9), 1.8 / 1.81);
  assert.equal(M.addVelocities(1, 1, 1), Infinity);
  near(M.addVelocities(1, 0.5, 0.5), 1 / 0.75);
  // ассоциативность
  const s = 1, a = 0.3, b = 0.7, c = 1.9;
  near(M.addVelocities(s, M.addVelocities(s, a, b), c), M.addVelocities(s, a, M.addVelocities(s, b, c)), 1e-9);
});

test('длины и часы: у них движущееся длиннее и спешит, у нас короче и отстаёт', () => {
  const a1 = M.angleFromV(1, 0.75), a2 = M.angleFromV(-1, 0.6);
  near(M.movingLength(1, 1, a1), Math.sqrt(1 + 0.75 ** 2));
  near(M.movingLength(-1, 1, a2), Math.sqrt(1 - 0.36));
  near(M.coordPerProper(1, a1), 1 / Math.sqrt(1 + 0.5625));
  near(M.coordPerProper(-1, a2), 1 / Math.sqrt(1 - 0.36));
  assert.equal(M.motionKind(1, Math.PI / 2), 'infinite');
  assert.equal(M.motionKind(1, 2), 'reversed');
});

test('маршруты: пять световых лет за четыре года — 6,4 года на борту', () => {
  const j = presetJourneys(1).five;
  const r = tracePath(1, j.legs);
  near(r.end.t, 4, 1e-9); near(r.end.x, 5, 1e-9); near(r.end.tau, Math.hypot(4, 5), 1e-9);
});

test('маршруты: собственное время — длина линии; путешественник у них старше, у нас моложе', () => {
  for (const sigma of [1, -1]) {
    const r = tracePath(sigma, presetJourneys(sigma).twins.legs);
    near(polylineProperTime(sigma, r.pts), r.end.tau, 1e-6);
    near(r.end.x, 0, 1e-9);
    if (sigma > 0) assert.ok(r.end.tau > r.end.t); else assert.ok(r.end.tau < r.end.t);
  }
  const e = tracePath(1, presetJourneys(1).eternity.legs);
  near(polylineProperTime(1, e.pts), e.end.tau, 1e-3);
  assert.ok(e.end.tau > 3 * e.end.t, 'на ракете вечности времени проходит много больше, чем дома');
  const b = tracePath(1, presetJourneys(1).beyond.legs);
  assert.ok(b.pts.some((p, i) => i > 0 && p.t < b.pts[i - 1].t - 1e-9), 'за 90° линия идёт назад по времени дома');
});

test('свет: окружность дисперсии, синий = 1, пределы, монотонность', () => {
  for (let d = 1; d < 90; d++) {
    const r = Lt.ray(d * Lt.DEG);
    near(r.kappa ** 2 + r.nu ** 2, 1);
    near(r.v, r.kappa / r.nu);
  }
  near(Lt.ray(Lt.BLUE_PHI).v, 1);
  const b = Lt.band();
  assert.ok(Lt.vOfPhi(b.red) < 1 && Lt.vOfPhi(b.violet) > 1, 'красный медленнее синего, фиолетовый быстрее');
  near(Lt.vOfPhi(b.red), Math.tan(35 * Lt.DEG));
  assert.ok(Lt.ray(1e-6).v < 1e-5 && Lt.ray(Math.PI / 2 - 1e-7).v > 1e6);
  near(Lt.nmOfPhi(b.red, b), 700); near(Lt.nmOfPhi(b.violet, b), 400);
});

test('доплер — поворот по окружности: можно дойти до бесконечной скорости и обращения', () => {
  const p = 40 * Lt.DEG;
  near(Lt.dopplerRay(p, 0).phi, p);
  assert.equal(Lt.dopplerRay(p, p - Math.PI / 2).kind, 'infinite');
  assert.equal(Lt.dopplerRay(p, -60 * Lt.DEG).kind, 'reversed');
  // наблюдатель догоняет свет — свет медленнее и краснее; идёт навстречу — быстрее и синее
  assert.ok(Lt.dopplerRay(p, 10 * Lt.DEG).v < Lt.ray(p).v);
  assert.ok(Lt.dopplerRay(-p, 10 * Lt.DEG).v > Lt.ray(p).v);
});

test('цвет: красный край краснее, фиолетовый синее', () => {
  const r = displayRgbOfNm(700), v = displayRgbOfNm(410);
  assert.ok(r[0] > r[2] && v[2] > v[1]);
});

test('оптика: квадратное уравнение совпадает с перебором', () => {
  const R = rng(11);
  let compared = 0;
  for (let i = 0; i < 300; i++) {
    const th = (R() - 0.2) * 2.2;
    const n = [R() - 0.5, R() - 0.5, R() - 0.5]; const l = Math.hypot(...n); n.forEach((_, k) => (n[k] /= l));
    const U = [Math.cos(th), Math.sin(th) * n[0], Math.sin(th) * n[1], Math.sin(th) * n[2]];
    const X0 = [(R() - 0.7) * 6, (R() - 0.5) * 8, (R() - 0.5) * 8, (R() - 0.5) * 8];
    const v = 0.3 + 2 * R();
    const fast = emissionEvents(X0, U, v).map((e) => e.s);
    const slow = emissionEventsBrute(X0, U, v);
    assert.equal(fast.length, slow.length, `число корней, случай ${i}`);
    fast.forEach((s, k) => near(s, slow[k], 1e-5));
    compared += fast.length;
  }
  assert.ok(compared > 100);
});

test('оптика: якобиан неподвижного источника равен 1, приближающийся ярче удаляющегося', () => {
  near(emissionEvents([0, 0, 0, 10], [1, 0, 0, 0], 1.2)[0].j, 1, 1e-9);
  const th = 0.3;
  const toward = emissionEvents([0, 0, 0, 10], [Math.cos(th), 0, 0, -Math.sin(th)], 1)[0].j;
  const away = emissionEvents([0, 0, 0, 10], [Math.cos(th), 0, 0, Math.sin(th)], 1)[0].j;
  assert.ok(toward > 1 && away < 1);
});

test('оптика: ортогональное тело — зеркальная полоса с тёмным центром радиуса d/|t₀|', () => {
  const t0 = -3, d = 1;
  const X0 = [t0, 0, d, 0], U = [0, 1, 0, 0];
  for (const v of [0.2, 0.34, 0.4, 1, 1.5]) {
    const ev = emissionEvents(X0, U, v);
    const an = orthogonalBodyImages(t0, d, v);
    assert.equal(ev.length, an.length, `v=${v}`);
    if (ev.length === 2) { near(ev[0].x, -ev[1].x, 1e-9); near(ev[1].x, an[1], 1e-9); }
  }
  assert.equal(emissionEvents(X0, U, d / Math.abs(t0) * 0.99).length, 0);
});

test('небо: скорость по длине следа восстанавливается с точностью 1 %', () => {
  const r = 40, vt = 0.05, th = Math.atan(vt);
  const X0 = [0, 0, 0, r], U = [Math.cos(th), Math.sin(th), 0, 0];
  const b = Lt.band();
  const vr = Lt.vOfPhi(b.red), vv = Lt.vOfPhi(b.violet);
  const er = emissionEvents(X0, U, vr)[0], evv = emissionEvents(X0, U, vv)[0];
  const ang = Math.acos(er.dir[0] * evv.dir[0] + er.dir[1] * evv.dir[1] + er.dir[2] * evv.dir[2]);
  near(transverseSpeedFromTrail(ang, vr, vv), vt, 0.01);
});

test('небо: поворот наблюдателя на 0 ничего не меняет; на угол — сохраняет интервалы', () => {
  const sky = makeSky({ stars: 50, rMin: 5, rMax: 50, vSpread: 0.05, bodies: 2, parallel: true, seed: 5 });
  assert.deepEqual(boostSources(sky, 0), sky);
  const b = boostSources(sky, 0.7, [0, 0, 1]);
  for (let i = 0; i < sky.length; i++) near(M.norm4(b[i].X0), M.norm4(sky[i].X0), 1e-9);
  const th = traceSky(sky, samples(Lt.DEFAULT_HALF_WIDTH, 24));
  assert.ok(th.length >= 50);
});

test('волна: БПФ обратимо, энергия сохраняется, без отсечки — рост с показателем √(k² − ω²ₘ)', () => {
  const N = 32, re = new Float64Array(N * N), im = new Float64Array(N * N);
  const R = rng(2); for (let i = 0; i < re.length; i++) re[i] = R();
  const copy = re.slice();
  W.fft2(re, im, N, false); W.fft2(re, im, N, true);
  for (let i = 0; i < re.length; i++) near(re[i], copy[i], 1e-9);

  const pool = W.makePool(32, 32, 1.2);
  W.kick(pool, 16, 16, 1, () => 1);
  const e0 = W.energy(pool);
  for (let i = 0; i < 10000; i++) W.step(pool, 0.37);
  near(W.energy(pool), e0, 1e-9);

  const p2 = W.makePool(32, 32, 1.2); p2.cutoff = false;
  // одна растущая гармоника
  const idx = 5; // kx = 2π·5/32 ≈ 0.98 < 1.2 — ещё свет; возьмём побольше
  const j = 12; assert.ok(p2.grow[j]);
  p2.aRe[j] = 1e-9;
  const g = p2.omega[j];
  for (let i = 0; i < 100; i++) W.step(p2, 0.05);
  near(p2.aRe[j], 1e-9 * Math.cosh(g * 5), 1e-6);
  assert.ok(!p2.grow[idx]);
});

test('удары: у них распад требует m₁ + m₂ ≥ M, у нас M ≥ m₁ + m₂', () => {
  assert.ok(decay(1, 1, 0.6, 0.6).possible);
  assert.ok(!decay(1, 1, 0.4, 0.4).possible);
  assert.ok(decay(-1, 1, 0.4, 0.4).possible);
  assert.ok(!decay(-1, 1, 0.6, 0.6).possible);
  const d = decay(1, 1, 0.6, 0.7);
  near(d.P1[0] + d.P2[0], 0); near(d.P1[1] + d.P2[1], 1);
  near(Math.hypot(...d.P1), 0.6); near(Math.hypot(...d.P2), 0.7);
});

test('удары: испускание света разгоняет излучателя (у них), невозможно из покоя (у нас)', () => {
  const e = emission(1, 1, 1, 0.8);
  assert.ok(e.possible && e.emitterSpeed > 0 && e.emitterK > 0);
  near(Math.cos(e.phiGamma), 0.8 / 2);
  assert.ok(!emission(-1, 1, 1, 0.8).possible);
});

test('удары: рассеяние сохраняет энергию-импульс; распад с фотоном замыкает многоугольник', () => {
  const mu = 1, m = 0.6, phi = 50 * Lt.DEG;
  let any = 0;
  for (let c = 5; c < 180; c += 10) for (const s of scatter(mu, m, phi, c * Lt.DEG)) {
    any++;
    near(Math.hypot(...s.Pg), mu, 1e-9); near(Math.hypot(...s.Pm), m, 1e-9);
  }
  assert.ok(any > 0);
  const t = decayWithPhoton(1.1, 0.5, 0.5, 0.6, 40 * Lt.DEG);
  if (t.possible) {
    near(t.Pg[0] + t.P1[0] + t.P2[0], 0, 1e-9); near(t.Pg[1] + t.P1[1] + t.P2[1], 1.1, 1e-9);
  }
});

test('модель ямы: у них излучающая частица вылетает, у нас оседает', () => {
  const a = wellTrajectory(1), b = wellTrajectory(-1);
  assert.ok(a.escaped > 0);
  assert.ok(b.escaped < 0 && Math.abs(b.xs[b.xs.length - 1]) < 0.05);
});

// Тесты версии 3: космология, вещество, поляризации, две стрелы.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core/cosmos.js';
import * as S from '../src/core/solids.js';
import * as P from '../src/core/polar.js';
import * as K from '../src/core/arrows.js';
import { rng } from '../src/core/sky.js';

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} ≉ ${b}`);

test('космос: форма пустого мира по знаку 8πρ_h/3 − λ; четырёхсфера живёт πR', () => {
  assert.equal(C.vacuumShape({ lam: 0.25, rh: 0 }), 'S4');
  assert.equal(C.vacuumShape({ lam: 0.25, rh: 0.25 }), 'R4');
  assert.equal(C.vacuumShape({ lam: 0, rh: 0.2 }), 'H4');
  const p = { k: 1, mu: 0, lam: 0.25, rh: 0 };
  near(C.sphereRadius(p), 2, 1e-12);
  near(C.lifetime(1, p), 2 * Math.PI, 1e-3);
  // численная история совпадает с a = R·sin(τ/R)
  const h = C.history(1, p, { tauMax: 7 });
  assert.equal(h.end, 'crunch');
  for (const [t, a] of h.pts) if (t > 0.05 && t < 6.2) near(a, 2 * Math.sin(t / 2), 2e-3);
});

test('космос: пыль даёт особенность и (при λ > 0, k = 1) конечную жизнь; знаки у нас обратные', () => {
  const p = { k: 1, mu: 0.3, lam: 0.25 };
  const A = C.aMax(1, p);
  near(C.rhs(1, p, A), 0, 1e-9);           // корень 1 + 2μ/a − λa² = 0
  near(1 + 0.6 / A - 0.25 * A * A, 0, 1e-9);
  assert.ok(isFinite(C.lifetime(1, p)));
  assert.equal(C.history(1, { k: 1, mu: 0.3, lam: 0 }, { tauMax: 30, aCap: 20 }).end, 'open');
  // у нас закрытый мир с пылью без λ сжимается, у них — нет
  assert.equal(C.history(-1, { k: 1, mu: 0.3, lam: 0 }, { tauMax: 30 }).end, 'crunch');
  // у нас пустой закрытый мир с λ > 0 — отскок (де Ситтер), а не точка
  assert.ok(C.history(-1, { k: 1, mu: 0, lam: 0.25 }, { tauMax: 5 }).bounce);
});

test('вещество: одноимённые заряды вблизи притягиваются; резонансный шаг решётки', () => {
  assert.ok(S.pairU(1, 0.05) < 0 && S.pairU(-1, 0.05) > 0);
  const sc = S.scanSpacing(10, 0.8, 1.8, 100), best = sc.reduce((a, c) => (c[1] > a[1] ? c : a));
  assert.ok(Math.abs(best[0] - S.BEST_SPACING) < 0.08, 'максимум глубины у √(3/2): ' + best[0]);
  assert.ok(S.clusterDepth(S.BEST_SPACING, 12) > 1.3 * S.clusterDepth(S.BEST_SPACING, 6), 'глубина растёт с радиусом');
});

test('вещество: уровни у дна — гармонические; глубокая яма заперта, мелкая — нет', () => {
  const sp = S.spectrum(100, 1);
  near(sp[0].E, -100 + 1.5 * S.omegaOsc(100, 1) - 15 / 160, 2e-3);   // поправка −⟨r⁴⟩/(40m) для основного
  assert.equal(S.classify(100, 1), 2);
  assert.equal(S.climb(sp, 100, rng(1)).end, 'stuck');
  const sp2 = S.spectrum(2, 1);
  assert.equal(S.classify(2, 1), 1);
  assert.equal(S.climb(sp2, 2, rng(1)).end, 'free');
  // высокие уровни глубокой ямы снова могут излучать
  assert.ok(S.firstLeaky(sp, 100) < sp.length);
  assert.equal(S.classify(0.5, 0.1), 0);
});

test('поляризации: три моды ⊥ k; поля продольной и поперечных', () => {
  for (const ph of [0.1, 0.7, 1.3]) {
    const k = P.kOf(ph);
    for (const m of P.MODES) { const A = P.polVec(m, ph); near(A[0] * k[0] + A[1] * k[1] + A[2] * k[2] + A[3] * k[3], 0, 1e-12); }
    const L = P.modeFields('L', ph), Y = P.modeFields('y', ph);
    near(L.E[0], 1, 1e-12); near(P.norm3(L.B), 0, 1e-12);
    near(P.norm3(Y.E), Math.cos(ph), 1e-12); near(P.norm3(Y.B), Math.sin(ph), 1e-12);
    // поворот отсчёта: продольный вектор остаётся продольным
    const Ar = P.rotateTX(P.polVec('L', ph), 0.3); const exp = P.polVec('L', ph - 0.3);
    for (let i = 0; i < 4; i++) near(Ar[i], exp[i], 1e-12);
  }
});

test('поляризации: Малюс в трёх измерениях', () => {
  const u = P.rhoUnpolarized(1), y = P.dirOf(Math.PI / 2, 0), z = P.dirOf(Math.PI / 2, Math.PI / 2), x = P.dirOf(0, 0);
  near(P.through(u, [y]).fractions[0], 2 / 3, 1e-12);
  near(P.through(u, [y, z]).fractions[1], 1 / 3, 1e-12);
  near(P.through(u, [y, z, x]).fractions[2], 0, 1e-12);
  near(P.through(P.rhoUnpolarized(-1), [y, z]).fractions[1], 0, 1e-12);
  near(P.through(P.rhoUnpolarized(-1), [x]).fractions[0], 1, 1e-12);
  for (const chi of [0.2, 0.9, 1.4]) near(P.through(u, [y, P.dirOf(Math.PI / 2, chi)]).fractions[1], (1 + Math.cos(chi) ** 2) / 3, 1e-12);
  near(P.through(P.rhoPure(P.eDir('L')), [y, z]).fractions[1], 1, 1e-12);
});

test('две стрелы: без связи обе выполнены, со связью — конфликты; динамика обратима', () => {
  const R = rng(3), rg = K.makeRings(200, 0.1, 0, R), tr = K.trajectories(rg, 50);
  const s = K.solve(tr, 200, 'AB', R), se = K.series(tr, s.c0, 200);
  assert.equal(s.conflicts, 0); near(se[0].A, 1, 1e-12); near(se[50].B, 1, 1e-12);
  assert.ok(se[25].HA > 0.9 && se[25].HB > 0.9);
  const R2 = rng(4), rg2 = K.makeRings(300, 0.1, 0.05, R2), tr2 = K.trajectories(rg2, 80);
  const s2 = K.solve(tr2, 300, 'AB', R2);
  assert.ok(s2.conflicts > 30, 'конфликтов ' + s2.conflicts);
  // перестановка: в каждый момент на каждой ячейке каждого кольца ровно один шар
  for (const t of [0, 17, 80]) { const seen = new Set(); for (let b = 0; b < 600; b++) seen.add(tr2.ring[t][b] * 1000 + tr2.site[t][b]); assert.equal(seen.size, 600); }
  // ожидание Каца
  let w = 0; const n = 40;
  for (let k = 0; k < n; k++) { const Rk = rng(100 + k), r = K.makeRings(300, 0.1, 0, Rk), tk = K.trajectories(r, 6); const sk = K.solve(tk, 300, 'A', Rk); w += K.series(tk, sk.c0, 300)[6].A; }
  near(w / n, K.kacWhite(0.1, 6), 0.03);
});

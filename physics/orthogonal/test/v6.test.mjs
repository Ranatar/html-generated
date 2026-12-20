// Тесты версии 6: абсолютная нормировка распада в пару, трёхмерная модель структур, смягчение приближений.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../src/core/particles.js';
import * as PM from '../src/core/pm3d.js';
import * as G from '../src/core/gasbvp.js';
import { rng } from '../src/core/sky.js';

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} ≉ ${b}`);

test('пары: темп из определения (фазовый объём численно) совпадает с формулой в обоих мирах', () => {
  for (const [s, m, M] of [[1, 0.7, 1], [1, 2, 1.3], [-1, 0.3, 1], [-1, 0.1, 2]]) near(P.pairRateFromDefinition(s, m, M), P.pairRate(s, m, M), 1e-6);
  near(P.phaseSpace(1, 0.7, 1), Math.sqrt(0.49 - 0.25) / (4 * Math.PI), 1e-6);
});

test('трёхмерная модель: в линейном режиме контраст растёт как a', () => {
  const s = []; for (const sn of PM.runPM(1, { k: 0, mu: 0.3, lam: 0 }, { N: 16, amp: 0.02, tauMax: 2, every: 1, dtMax: 0.02 })) s.push(sn);
  near(s[s.length - 1].rms / s[0].rms, s[s.length - 1].a / s[0].a, 0.03);
});

test('газ: смягчение приближений уменьшает невязку там, где прямой поиск ходит по кругу', () => {
  const a = G.solveTwoArrows({ eps: 1e-3, T: 3, R: rng(5), iters: 30 }), b = G.solveTwoArrows({ eps: 1e-3, T: 3, R: rng(5), iters: 30, relax: 0.3 });
  assert.ok(b.res[b.res.length - 1] < a.res[a.res.length - 1]);
  const cells = [...G.convergenceMap({ epsList: [1e-6, 1e-1], TList: [0.5, 6], n: 16, iters: 15, rngOf: (sd) => rng(sd) })];
  assert.equal(cells.length, 4); assert.ok(cells[0].converged); assert.ok(!cells[3].converged);
});

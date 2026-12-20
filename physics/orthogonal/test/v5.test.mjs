// Тесты версии 5: распад фотона в пару, нелинейные комки (листы), газ с двумя стрелами.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../src/core/particles.js';
import * as C from '../src/core/cosmos.js';
import * as G from '../src/core/gasbvp.js';
import { rng } from '../src/core/sky.js';

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} ≉ ${b}`);

test('пары: след по компонентам равен 4(2m² + M²); пороги у них и у нас обратные', () => {
  for (const [m, M, o] of [[0.7, 1, 0.3], [1.3, 1, -1.1], [2, 1.5, 2]]) near(P.traceCheck(m, M, o), P.traceSum(m, M), 1e-12);
  assert.equal(P.pairRate(1, 0.4, 1), 0); assert.ok(P.pairRate(1, 0.6, 1) > 0);
  assert.equal(P.pairRate(-1, 0.6, 1), 0); assert.ok(P.pairRate(-1, 0.4, 1) > 0);
  near(P.pairRate(1, 0.5, 1), 0, 1e-12); near(P.pairRate(-1, 0.5, 1), 0, 1e-12);
});

test('листы: в линейном режиме смещения растут как δ(a), сумма импульса сохраняется', () => {
  const p = { k: 0, mu: 0.3, lam: 0 };
  const sn = C.sheets(1, p, { n: 400, amp: 0.02, tauMax: 3, every: 10 });
  const g = C.growth(1, p, { tauMax: 3, aCap: 50 });
  const first = sn[0], last = sn[sn.length - 1];
  const rms = (s) => { let q = 0; for (let i = 0; i < s.x.length; i++) { let d = s.x[i] - (i + 0.5) / s.x.length; d -= Math.round(d); q += d * d; } return Math.sqrt(q / s.x.length); };
  const dAt = (tau) => { let best = g.pts[0]; for (const q of g.pts) if (Math.abs(q[0] - tau) < Math.abs(best[0] - tau)) best = q; return best[2]; };
  near(rms(last) / rms(first), dAt(last.tau) / dAt(first.tau), 0.03);
  let v = 0; for (const x of last.v) v += x; near(v / last.v.length, 0, 1e-6);
});

test('газ: при слабой связи и короткой истории согласованная история находится, при сильной и длинной — нет', () => {
  const a = G.solveTwoArrows({ eps: 1e-4, T: 3, R: rng(5) });
  assert.ok(a.converged); assert.ok(a.HA[0] < 0.2 && a.HA[a.nT] > 0.6); assert.ok(a.HB[a.nT] < 0.2 && a.HB[0] > 0.6);
  const b = G.solveTwoArrows({ eps: 1e-2, T: 4, R: rng(5), iters: 20 });
  assert.ok(!b.converged);
  assert.ok(G.solveTwoArrows({ eps: 0, T: 2, R: rng(1), iters: 3 }).converged);
});

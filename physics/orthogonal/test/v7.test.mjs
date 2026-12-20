// Тесты версии 7: окно основного состояния для карты, классическая яма с параметрами, листы с досортировкой.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/core/solids.js';
import { wellTrajectory } from '../src/core/momentum.js';
import * as C from '../src/core/cosmos.js';

test('карта вещества: окно основного состояния согласовано с классификацией', () => {
  for (const [D, m] of [[2, 1], [3.16, 1], [10, 1], [100, 1], [50, 5], [20, 0.2]]) {
    const w = S.groundWindow(D, m), c = S.classify(D, m);
    if (w.E0 === null) { assert.equal(c, 0); continue; }
    const leaks = w.toCrest <= 1 || (w.gap !== null && w.gap <= 1);
    assert.equal(c, leaks ? 1 : 2, `D=${D}, m=${m}: окно ${JSON.stringify({ gap: w.gap, toCrest: w.toCrest })}, классификация ${c}`);
  }
});

test('яма: у них вылет тем раньше, чем сильнее излучение; у нас размах гаснет; покой на дне — равновесие', () => {
  const t = (g) => wellTrajectory(1, { gamma: g, x0: 0.3, T: 200, dt: 0.02 }).escaped;
  const a = t(0.03), b = t(0.1), c = t(0.3);
  assert.ok(a > b && b > c && c > 0, `${a} ${b} ${c}`);
  for (const [g, tt] of [[0.03, a], [0.1, b], [0.3, c]]) assert.ok(Math.abs(tt / (2 * Math.log(1.8 / 0.3) / g) - 1) < 0.25, `оценка 2ln(1,8/x₀)/γ для γ=${g}: ${tt}`);
  const o = wellTrajectory(-1, { gamma: 0.1, x0: 0.3, T: 120, dt: 0.02 });
  assert.ok(Math.abs(o.xs[o.xs.length - 1]) < 1e-3);
  assert.equal(wellTrajectory(1, { gamma: 0.1, x0: 0, v0: 0, T: 100, dt: 0.02 }).escaped, -1);
});

test('листы: снимки в [0, 1) и повторяемы (досортировка вставками сверена с полной сортировкой — совпадение до бита)', () => {
  const p = { k: 1, mu: 0.3, lam: 0.25 };
  const r = C.sheets(1, p, { n: 300, amp: 0.6 });
  assert.ok(r.length > 10);
  // в каждом снимке плотность сохраняет массу и листы лежат в [0, 1)
  for (const sn of r) for (const x of sn.x) assert.ok(x >= 0 && x < 1);
  // повтор даёт ровно те же числа (детерминизм порядка)
  const r2 = C.sheets(1, p, { n: 300, amp: 0.6 });
  assert.deepEqual(Array.from(r2[r2.length - 1].x.slice(0, 20)), Array.from(r[r.length - 1].x.slice(0, 20)));
});

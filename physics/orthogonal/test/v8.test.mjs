// Тесты версии 8: лист, питающийся свечением; колебания макромолекул; отпечаток события и стрела времени.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as Lf from '../src/core/life.js';
import * as Mo from '../src/core/molecule.js';
import * as Fp from '../src/core/footprint.js';

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} ≉ ${b}`);

test('лист: равновесие с небом — f/(1−f) = e^{ε/T} у них и e^{−ε/T} у нас; тёмное небо кормит их и морит нас', () => {
  for (const [e, T] of [[0.3, 0.2], [0.7, 1.5], [0.9, 0.05]]) {
    const n = Lf.occupation(e, T), fo = Lf.steady(1, e, n), fu = Lf.steady(-1, e, n);
    near(fo / (1 - fo), Math.exp(e / T), 1e-9); near(fu / (1 - fu), Math.exp(-e / T), 1e-9);
  }
  assert.ok(Lf.steady(1, 0.7, 0) === 1 && Lf.steady(-1, 0.7, 0) === 0);
  const o = { eps: 0.7, Tday: 1.5, Tnight: 0.05, gamma: 0.2, P: 10, dayFrac: 0.5 };
  const h = Lf.leafHistory(1, { ...o, days: 4 }), u = Lf.leafHistory(-1, { ...o, days: 4 });
  const avg = (hh, day) => { let s = 0, c = 0; for (let i = hh.ts.length >> 1; i < hh.ts.length; i++) if ((hh.day[i] > 0.5) === day) { s += hh.f[i]; c++; } return s / c; };
  assert.ok(avg(h, false) > avg(h, true), 'у них ночью сытнее');
  assert.ok(avg(u, true) > avg(u, false), 'у нас днём сытнее');
});

test('лист: плотность мод нулевая на краях, лучший цвет между √(2/3) и 1, голодному листу яркое небо помогает', () => {
  assert.equal(Lf.modeDensity(1, 0), 0); assert.equal(Lf.modeDensity(1, 1), 0); near(Lf.modeDensity(1, Math.SQRT1_2), 1, 1e-12);
  for (const g of [0.2, 5]) { const b = Lf.bestEps(1, { Tday: 1.5, Tnight: 0.05, gamma: g, P: 10, dayFrac: 0.5 }); assert.ok(b > Math.sqrt(2 / 3) - 0.01 && b < 1, String(b)); }
  const f = (g, n) => Lf.steady(1, 0.7, n, 1, g);
  assert.ok(f(3, 5) > f(3, 0), 'γ > A·g: свет неба подкармливает'); assert.ok(f(0.1, 5) < f(0.1, 0), 'γ < A·g: мешает');
});

test('молекулы: частоты цепи и кольца по формулам, пределы длины, лист держит n² частиц', () => {
  const wb = 5;
  const c = Mo.normalModes('chain', 12, wb), r = Mo.normalModes('ring', 12, wb);
  c.omega.forEach((w, i) => near(w, 2 * wb * Math.sin((i + 1) * Math.PI / 24), 1e-8));
  near(r.omega[0], 2 * wb * Math.sin(Math.PI / 12), 1e-8);
  for (const kind of ['chain', 'ring', 'sheet']) {
    const N = Mo.maxSize(kind, wb);
    assert.ok(Mo.assess(Mo.normalModes(kind, N, wb)).groundStable, kind + ' на пределе устойчива');
    assert.ok(!Mo.assess(Mo.normalModes(kind, N + 1, wb)).groundStable, kind + ' за пределом излучает');
  }
  assert.equal(Mo.atomsAtMax('sheet', wb), Mo.maxSize('chain', wb) ** 2);
  const sym = Mo.assess(Mo.normalModes('ring', 30, 6, 0)), dis = Mo.assess(Mo.normalModes('ring', 30, 6, 0.3, 7));
  assert.ok(dis.channels > 2 * sym.channels, `разброс масс множит каналы: ${sym.channels} → ${dis.channels}`);
});

test('отпечаток: обратимость шага, след у A — после события, у B — до, энтропия растёт от упорядоченного конца', () => {
  const st = Fp.ordered(32, 0.3, 5), q = Float64Array.from(st.q), p = Float64Array.from(st.p);
  for (let i = 0; i < 20; i++) Fp.stepFwd(q, p, 1.2, 0.5);
  for (let i = 0; i < 20; i++) Fp.stepBack(q, p, 1.2, 0.5);
  for (let i = 0; i < 32; i++) { const d = Math.abs(q[i] - st.q[i]); assert.ok(Math.min(d, 1 - d) < 1e-9 && Math.abs(p[i] - st.p[i]) < 1e-9); }
  const o = { L: 64, T: 60, K: 1.2, c: 0.5, s: 0.02, seed: 2, t0: 30, x0: 32, delta: 1e-9 };
  const A = Fp.footprint(1, o), B = Fp.footprint(-1, o), sa = Fp.sides(A, o), sb = Fp.sides(B, o);
  assert.ok(sa.before === 0 && sa.after > 40, JSON.stringify(sa)); assert.ok(sb.after === 0 && sb.before > 40, JSON.stringify(sb));
  assert.ok(A.S[o.T] > A.S[0] + 0.3 && B.S[0] > B.S[o.T] + 0.3);
});

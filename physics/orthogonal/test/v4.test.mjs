// Тесты версии 4: вероятности переходов, неоднородная космология, частицы и спин, поле с условиями в двух моментах.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/core/solids.js';
import * as C from '../src/core/cosmos.js';
import * as P from '../src/core/particles.js';
import * as B from '../src/core/bvp.js';

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} ≉ ${b}`);

test('вещество: функции ортонормированы; вероятность вылета 0 у дна глубокой ямы и 1 в мелкой', () => {
  const f = S.spectrumFull(30, 1), R = S.transitionRates(f), e = S.escapeStats(f, R);
  const a = f.states[0], b = f.states.find((q) => q.l === 0 && q.n === 1);
  let aa = 0, ab = 0; for (let i = 0; i < a.u.length; i++) { aa += a.u[i] * a.u[i] * f.h; ab += a.u[i] * b.u[i] * f.h; }
  near(aa, 1, 1e-6); near(ab, 0, 1e-6);
  assert.equal(e.P[0], 0);
  const f2 = S.spectrumFull(2, 1), e2 = S.escapeStats(f2, S.transitionRates(f2));
  near(e2.P[0], 1, 1e-12);
  // переходы только вверх и не дальше m_ph; дипольные
  for (const [i, list] of R) for (const t of list) { assert.ok(t.eps > 0 && t.eps <= 1); assert.equal(Math.abs(f.states[t.j].l - f.states[i].l), 1); }
  // в глубокой яме выбраться можно лишь с верхних уровней
  const nb = f.states.filter((q) => !q.free).length; let first = -1;
  for (let i = 0; i < f.states.length; i++) if (!f.states[i].free && e.P[i] > 0) { first = i; break; }
  assert.ok(first > nb / 2, 'первый «текущий» уровень ' + first + ' из ' + nb);
});

test('вещество: множитель риманова фотона κ(2ε² + 1)/3 обращается в нуль у ε = m_ph', () => {
  near(S.photonFactor(1), 0, 1e-12); near(S.photonFactor(1e-9), 1 / 3, 1e-6); assert.equal(S.photonFactor(1.2), 0);
});

test('космос: рост комков — в плоском мире δ ∝ a у них и у нас; приливы', () => {
  for (const s of [1, -1]) { const g = C.growth(s, { k: 0, mu: 0.3, lam: 0 }, { tauMax: 4, aCap: 4 }); const q = g.pts[g.pts.length - 1]; near(q[2] / q[1], 1, 1e-3); }
  const th = C.topHat(1, { k: 1, mu: 0.3, lam: 0.25 }, 0.01);
  assert.ok(th.tLump < th.tBg, 'комок схлопывается раньше мира');
  const S4 = C.tides({ k: 1, mu: 0, lam: 0.25 }, 1.3); near(S4.Kt, 0.25, 1e-6); near(S4.Ks, 0.25, 1e-9);
  const d = C.tides({ k: 1, mu: 0.3, lam: 0.25 }, 1);   // пыль: K_вр = μ/a³ + λ, K_пр = λ − 2μ/a³
  near(d.Kt, 0.55, 1e-6); near(d.Ks, -0.35, 1e-9);
  near(C.tideAt(d, Math.atan(Math.sqrt(-d.Kt / d.Ks))), 0, 1e-9);
});

test('частицы: одна вершина — шесть рассказов у них; M > 2m — вершины нет', () => {
  assert.equal(P.vertex(0.4, 1, 0), null);
  const v = P.vertex(0.7, 1, 0.3); near(Math.hypot(v.k[0], v.k[1]), 1, 1e-12);
  const names = new Set(); for (let d = 0; d < 360; d++) names.add(P.story(v, d * Math.PI / 180).name);
  assert.equal(names.size, 6);
  for (const nm of ['рождение пары', 'аннигиляция', 'частица испускает фотон', 'частица поглощает фотон']) assert.ok(names.has(nm), nm);
});

test('спин: x ↦ q_L·x·q̄_R совпадает с поворотом; 360° дают −1, 720° — +1', () => {
  for (const [al, be] of [[0.4, 1.1], [2, -0.3], [-1.7, 2.9]]) {
    const q = P.isoclinic(al, be), x = [0.3, -0.5, 0.7, 0.2], a = P.rotate4(al, be, x), b = P.rotateByQuaternions(q.thL, q.thR, x);
    for (let i = 0; i < 4; i++) near(a[i], b[i], 1e-12);
  }
  const q1 = P.isoclinic(2 * Math.PI, 0); near(Math.cos(q1.thL), -1, 1e-12); near(Math.cos(q1.thR), -1, 1e-12);
  const q2 = P.isoclinic(4 * Math.PI, 0); near(Math.cos(q2.thL), 1, 1e-12);
});

test('поле: решение принимает данные на концах; у них усиление не растёт с разрешением, у нас растёт', () => {
  const N = 128, L = 64, T = 12, a0 = B.packet(N, L, 20, 1.6, 0.6), aT = B.packet(N, L, 44, 1.6, 0.6, -1);
  for (const s of [1, -1]) {
    const r = B.solve(s, a0, aT, L, T, 50);
    for (let i = 0; i < N; i++) { near(r.rows[0][i], a0[i], 1e-9); near(r.rows[50][i], aT[i], 1e-9); }
  }
  for (const k of [1.5, 3, 8]) { const l = B.modeLaw(1, k, T); assert.equal(l.kind, 'exp'); assert.ok(l.f(T / 2) < 1); }
  near(B.maxAmp(1, 256, L, T), B.maxAmp(1, 65536, L, T), 1e-12);
  assert.ok(B.maxAmp(-1, 65536, L, T) > 10 * B.maxAmp(-1, 256, L, T));
  // резонанс: νT = π у гармоники k = 2π·3/64
  const k = 2 * Math.PI * 3 / L, nu = Math.sqrt(1 - k * k);
  assert.ok(B.maxAmp(1, 256, L, Math.PI / nu * (1 + 1e-7)) > 1e5);
});

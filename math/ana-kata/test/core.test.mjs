// Ядро: политопы, склейки, голономия, прямые, тяготение, приборы, ходьба.
import test from 'node:test';
import assert from 'node:assert/strict';
import { polytope, POLY_ORDER, cellAngleAtPeak } from '../src/core/polytope.js';
import { buildManifold, geodesicEnd, gluePoint } from '../src/core/manifold.js';
import { det, matMul, transpose, identity, maxAbsDiff } from '../src/core/vecn.js';
import { tesseractHouse, localGravity, passable } from '../src/core/rooms.js';
import { buildInstruments, findPeak } from '../src/core/instruments.js';
import { createWalker, stepWalker, holonomy, resetFrame, angleToStand, climb, ladderNear } from '../src/core/walker.js';
import { rot4FromAngles, rot4FromQuats, qnorm } from '../src/core/rot4.js';

const DEG = 180 / Math.PI;
const EXPECT = {
  cube: { V: 8, E: 12, F: 6, C: 6, around: 3, angle: 90 },
  '5-cell': { V: 5, E: 10, F: 10, C: 5, around: 3, angle: 70.5288 },
  tesseract: { V: 16, E: 32, F: 24, C: 8, around: 3, angle: 90 },
  '16-cell': { V: 8, E: 24, F: 32, C: 16, around: 4, angle: 70.5288 },
  '24-cell': { V: 24, E: 96, F: 96, C: 24, around: 3, angle: 109.4712 },
  '120-cell': { V: 600, E: 1200, F: 720, C: 120, around: 3, angle: 116.5651 },
  '600-cell': { V: 120, E: 720, F: 1200, C: 600, around: 5, angle: 70.5288 },
};

test('числа граней и эйлерова характеристика', () => {
  for (const name of ['cube', ...POLY_ORDER]) {
    const P = polytope(name), e = EXPECT[name];
    assert.deepEqual(P.counts, { V: e.V, E: e.E, F: e.F, C: e.C }, name);
    const chi = P.dim === 4 ? e.V - e.E + e.F - e.C : e.V - e.E + e.F;
    assert.equal(chi, P.dim === 4 ? 0 : 2, name);
    for (const pk of P.peaks) assert.equal(pk.cells.length, e.around, name + ': ячеек у пика');
    assert.ok(Math.abs(cellAngleAtPeak(P, P.peaks[0].cells[0], 0) * DEG - e.angle) < 1e-3, name + ': двугранный угол');
  }
});

test('у тессеракта каждая ячейка граничит с шестью, кроме противоположной', () => {
  const P = polytope('tesseract');
  P.cells.forEach((c, i) => {
    const nb = c.ridges.map((r) => P.ridges[r].cells.find((x) => x !== i));
    assert.equal(nb.length, 6);
    const opp = P.cells.findIndex((d) => d.normal.every((x, k) => Math.abs(x + c.normal[k]) < 1e-9));
    assert.ok(!nb.includes(opp));
  });
});

test('склейки — изометрии, обратная склейка обращает прямую, голономия = недостаток', () => {
  for (const name of ['cube', ...POLY_ORDER]) {
    const P = polytope(name);
    const M = buildManifold(P, { size: 4, gravity: P.dim === 4 ? [0, -9.81, 0, 0] : [0, 0, -9.81] });
    for (const c of M.cells) for (const f of c.faces) {
      assert.ok(maxAbsDiff(matMul(f.A, transpose(f.A)), identity(M.d)) < 1e-12, name + ': ортогональность');
      assert.ok(Math.abs(det(f.A) - 1) < 1e-12, name + ': сохраняет ориентацию');
      const g = M.cells[f.nb].faces[f.back];
      const p = [0.3, -0.7, 0.2].slice(0, M.d), q = gluePoint(g, gluePoint(f, p));
      assert.ok(q.every((x, i) => Math.abs(x - p[i]) < 1e-12), name + ': обратимость');
      // общая грань переходит в себя
      const fc = gluePoint(f, f.center), back = M.cells[f.nb].faces[f.back].center;
      assert.ok(fc.every((x, i) => Math.abs(x - back[i]) < 1e-9), name + ': грань в грань');
    }
    const e = EXPECT[name];
    const deficit = 360 - e.around * e.angle;
    for (const cyc of M.peakCycles) assert.ok(Math.abs(Math.abs(cyc.angle * DEG) - deficit) < 1e-3, name + ': голономия ' + cyc.angle * DEG);
  }
});

test('тессеракт: голономия 90°, у 120-ячейника 10,3°; у куба ступенью ниже — 90°', () => {
  const ang = (n) => Math.abs(buildManifold(polytope(n), { size: 1 }).peakCycles[0].angle * DEG);
  assert.ok(Math.abs(ang('tesseract') - 90) < 1e-9);
  assert.ok(Math.abs(ang('120-cell') - 10.305) < 1e-3);
  assert.ok(Math.abs(ang('cube') - 90) < 1e-9);
});

test('горизонтальная прямая из Востока возвращается через 4 комнаты в ту же точку с тем же направлением', () => {
  const H = tesseractHouse();
  for (const dir of [[1, 0, 0], [0, 0, 1], [0, 1, 0], [-1, 0, 0]]) {
    const len = 16;
    const e = geodesicEnd(H.M, H.byKey.E, [0, -0.4, 0], dir, len);
    assert.equal(e.cell, H.byKey.E);
    assert.ok(Math.hypot(e.p[0], e.p[1] + 0.4, e.p[2]) < 1e-9, 'точка ' + e.p);
    assert.ok(e.v.every((x, i) => Math.abs(x - dir[i]) < 1e-9), 'направление');
  }
});

test('тяготение: в Подполе и Куполе ноль, в боковых комнатах |g| вниз', () => {
  const H = tesseractHouse();
  H.rooms.forEach((r, i) => {
    const g = localGravity(H, i);
    const n = Math.hypot(...g);
    if (r.weightless) assert.ok(n < 1e-12, r.name);
    else { assert.ok(Math.abs(n - 9.81) < 1e-12, r.name); assert.ok(Math.abs(g[1] + 9.81) < 1e-12, r.name + ': вниз по локальной y'); }
  });
  // наклонное тяготение (ядро готово к Э9): невесомых комнат нет
  const s = 1 / Math.sqrt(3);
  const H2 = tesseractHouse([-9.81 * s, -9.81 * s, 0, -9.81 * s]);
  H2.rooms.forEach((r, i) => assert.ok(Math.hypot(...localGravity(H2, i)) > 1, r.name));
  tesseractHouse(); // вернуть дом по умолчанию
});

test('приборы: числа', () => {
  const H = tesseractHouse(), I = buildInstruments(H), info = I.info;
  assert.ok(Math.abs(info.line.length - 16) < 1e-6, 'прямая 4 комнаты');
  assert.equal(info.line.rooms.length, 4);
  assert.ok(Math.abs(info.ring.length - 0.75 * 2 * Math.PI * info.ring.r) < 1e-9, 'окружность ¾·2πr');
  assert.ok(Math.abs(info.tri.sum * DEG - 270) < 1e-9, 'сумма углов 270°');
  info.tri.angles.forEach((a) => assert.ok(Math.abs(a * DEG - 90) < 1e-9));
  assert.ok(Math.abs(info.sphere.area - 2 * Math.PI * info.sphere.r ** 2) < 1e-9, 'площадь 2πr²');
  assert.equal(info.sphere.cells.length, 4);
  assert.equal(info.meridian.lens.length, 6);
  info.meridian.lens.forEach((l) => assert.ok(Math.abs(l.len - 8) < 1e-9 && l.endCell === H.byKey.P));
  assert.ok(info.meridian.meet, 'меридианы сходятся');
});

test('обход ребра через три комнаты поворачивает репер и стрелку на 90°', () => {
  const H = tesseractHouse(), I = buildInstruments(H);
  const s = Math.SQRT1_2, L = 2 * Math.SQRT2;
  const W = createWalker(H, I, { cell: H.byKey.S, p: [-2 + 0.3 * s, -0.4, -0.3 * s], fwd: [s, 0, -s] });
  resetFrame(W); W.arrow = { v: [1, 0, 0] };
  W.auto = [{ walk: L - 0.3 }, { turn: Math.PI / 2 }, { walk: L }, { turn: Math.PI / 2 }, { walk: L }, { turn: Math.PI / 2 }, { walk: 0.3 }];
  const seen = new Set([W.cell]);
  for (let i = 0; i < 3000 && W.auto; i++) { stepWalker(W, {}, 1 / 60); seen.add(W.cell); }
  assert.equal(W.cell, H.byKey.S);
  assert.equal(seen.size, 3);
  assert.ok(Math.abs(holonomy(W) * DEG - 90) < 1e-6);
  assert.ok(Math.abs(Math.abs(angleToStand(W) * DEG) - 90) < 1e-6);
  assert.ok(findPeak(H, ['W', 'S', 'K']) >= 0);
});

test('стены держат, проёмы пропускают, лестница ведёт в Подпол, полёт выводит в боковую комнату', () => {
  const H = tesseractHouse(), I = buildInstruments(H);
  // в стену вне проёма
  let W = createWalker(H, I, { cell: H.byKey.E, p: [0, -0.4, 1.85], fwd: [1, 0, 0] });
  for (let i = 0; i < 400; i++) stepWalker(W, { fx: 1 }, 1 / 60);
  assert.equal(W.cell, H.byKey.E, 'стена у края не пропускает');
  // через проём
  W = createWalker(H, I, { cell: H.byKey.E, p: [0, -0.4, 0], fwd: [1, 0, 0] });
  for (let i = 0; i < 80; i++) stepWalker(W, { fx: 1 }, 1 / 60);
  assert.equal(W.cell, H.byKey.N);
  // лестница вниз
  W = createWalker(H, I, { cell: H.byKey.E, p: [0, -0.4, 0], fwd: [1, 0, 0] });
  const hd = H.rooms[H.byKey.E].hatchDown; W.p = [hd.ladder.mid[0] - 0.5, -0.4, hd.ladder.mid[1] - 0.5];
  assert.ok(ladderNear(W));
  assert.ok(climb(W, false));
  for (let i = 0; i < 120; i++) stepWalker(W, {}, 1 / 60);
  assert.equal(W.cell, H.byKey.P); assert.equal(W.mode, 'float');
  for (let i = 0; i < 900 && W.mode === 'float'; i++) stepWalker(W, { fx: 1 }, 1 / 60);
  assert.equal(W.mode, 'walk');
  assert.ok(!H.rooms[W.cell].weightless);
  // проём на стыке: верх проёма
  assert.equal(passable(H, H.byKey.E, H.M.cells[H.byKey.E].faces.findIndex((f) => f.nb === H.byKey.N), [2, 1.2, 0]), false);
});

test('повороты в 4D: ортогональны; пара кватернионов даёт SO(4)', () => {
  const R = rot4FromAngles([0.3, -1.1, 0.7, 2.2, -0.4, 1.3]);
  assert.ok(maxAbsDiff(matMul(R, transpose(R)), identity(4)) < 1e-12);
  assert.ok(Math.abs(det(R) - 1) < 1e-12);
  const Q = rot4FromQuats(qnorm([1, 2, 3, 4]), qnorm([-2, 1, 0.5, 3]));
  assert.ok(maxAbsDiff(matMul(Q, transpose(Q)), identity(4)) < 1e-12);
  assert.ok(Math.abs(det(Q) - 1) < 1e-12);
});

// Ядро: политопы, склейки, голономия, прямые, тяготение, приборы, ходьба.
import test from 'node:test';
import assert from 'node:assert/strict';
import { polytope, POLY_ORDER, cellAngleAtPeak } from '../src/core/polytope.js';
import { buildManifold, geodesicEnd, gluePoint } from '../src/core/manifold.js';
import { det, matMul, transpose, identity, maxAbsDiff } from '../src/core/vecn.js';
import { tesseractHouse, localGravity, passable, setGravity, isWeightless } from '../src/core/rooms.js';
import { DOWN } from '../src/core/gravity.js';
import { buildInstruments, findPeak } from '../src/core/instruments.js';
import { createWalker, stepWalker, holonomy, resetFrame, angleToStand, climb, ladderNear } from '../src/core/walker.js';
import { schlegelDistance } from '../src/core/polytope.js';
import { rot4FromAngles, rot4FromQuats, qnorm, alignToW } from '../src/core/rot4.js';
import { toGlobal } from '../src/core/manifold.js';
import { matVec, dist } from '../src/core/vecn.js';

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
    if (r.node) { assert.ok(n < 1e-12, r.name); assert.ok(isWeightless(H, i)); }
    else { assert.ok(Math.abs(n - 9.81) < 1e-12, r.name); assert.ok(Math.abs(g[1] + 9.81) < 1e-12, r.name + ': вниз по локальной y'); }
  });
  // наклонное тяготение: невесомых комнат нет
  const s = 1 / Math.sqrt(3);
  setGravity(H, [-9.81 * s, -9.81 * s, 0, -9.81 * s]);
  H.rooms.forEach((r, i) => assert.ok(Math.hypot(...localGravity(H, i)) > 1, r.name));
  setGravity(H, DOWN);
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
  assert.ok(!H.rooms[W.cell].node);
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

test('обои непрерывны на всех 24 швах: точка грани в ℝ⁴ одна и та же с обеих сторон', () => {
  const H = tesseractHouse();
  let seams = 0, worst = 0;
  for (const c of H.M.cells) for (const f of c.faces) {
    seams++;
    for (let k = 0; k < 20; k++) {
      // случайная точка на грани: смесь её вершин
      const wts = f.verts.map(() => Math.random()), sw = wts.reduce((a, b) => a + b, 0);
      const p = f.verts[0].map((_, i) => f.verts.reduce((s, v, j) => s + v[i] * wts[j], 0) / sw);
      const X1 = toGlobal(H.M, c.id, p), X2 = toGlobal(H.M, f.nb, gluePoint(f, p));
      worst = Math.max(worst, dist(X1, X2));
    }
  }
  assert.equal(seams / 2, 24);
  assert.ok(worst < 1e-12, 'разрыв ' + worst);
});

test('снаружи: вращение сохраняет длины рёбер; диаграмма Шлегеля — внутренние вершины внутри внешней ячейки', () => {
  for (const name of POLY_ORDER) {
    const P = polytope(name);
    const R = rot4FromAngles([0.7, -0.3, 1.1, 0.2, -0.9, 0.5]);
    const RV = P.verts.map((v) => matVec(R, v));
    for (const [a, b] of P.edges) assert.ok(Math.abs(dist(RV[a], RV[b]) - P.edgeLength) < 1e-12, name);
    // Шлегель: ячейка с наибольшей n_w — на +e_w, точка зрения D = 1,15·d
    const best = P.cells.reduce((m, c) => (c.normal[3] > m.normal[3] ? c : m), P.cells[0]);
    const A = alignToW(best.normal);
    const V = P.verts.map((v) => matVec(A, v));
    const D = schlegelDistance(P, best);
    const pr = (X) => X.slice(0, 3).map((x) => (x * D) / (D - X[3]));
    const outer = new Set(best.verts);
    // точка внутри проекции внешней ячейки: по плоскостям её граней (гребней)
    const ov = best.verts.map((i) => pr(V[i]));
    const cen = ov.reduce((s, p) => s.map((x, k) => x + p[k] / ov.length), [0, 0, 0]);
    const planes = best.ridges.map((ri) => {
      const pts = P.ridges[ri].verts.map((i) => pr(V[i]));
      const u = pts[1].map((x, k) => x - pts[0][k]), w = pts[2].map((x, k) => x - pts[0][k]);
      let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const nl = Math.hypot(...n); n = n.map((x) => x / nl);
      let h = n.reduce((s, x, k) => s + x * pts[0][k], 0);
      if (n.reduce((s, x, k) => s + x * cen[k], 0) > h) { n = n.map((x) => -x); h = -h; }
      return { n, h };
    });
    let worst = -Infinity;
    V.forEach((X, i) => { if (outer.has(i)) return; const q = pr(X); for (const pl of planes) worst = Math.max(worst, pl.n.reduce((s, x, k) => s + x * q[k], 0) - pl.h); });
    assert.ok(worst < -1e-9, name + ': вершина вне внешней ячейки на ' + worst);
  }
});

test('перенос: шаг вперёд и назад возвращает в исходную точку; длина пройденного сохраняется', async () => {
  const { geodesic } = await import('../src/core/manifold.js');
  const H = tesseractHouse(), I = buildInstruments(H);
  const W = createWalker(H, I, { cell: H.byKey.E, p: [0.2, -0.4, -0.9], fwd: [1, 0, 0.05] });
  const p0 = W.p.slice(), c0 = W.cell;
  for (let i = 0; i < 80; i++) stepWalker(W, { fx: 1 }, 1 / 60);
  assert.notEqual(W.cell, c0, 'прошёл через проём');
  const d1 = W.distance;
  for (let i = 0; i < 80; i++) stepWalker(W, { fx: -1 }, 1 / 60);
  assert.equal(W.cell, c0);
  assert.ok(Math.hypot(...W.p.map((x, k) => x - p0[k])) < 1e-9, 'точка совпала');
  assert.ok(Math.abs(W.distance - 2 * d1) < 1e-9);
  // геодезическая: сумма длин кусков равна заданной, по всем ячейкам
  const segs = geodesic(H.M, H.byKey.D, [0.3, 0.1, -0.2], [0.4, -1, 0.7], 23.7);
  const L = segs.reduce((s, q) => s + Math.hypot(...q.b.map((x, k) => x - q.a[k])), 0);
  assert.ok(Math.abs(L - 23.7) < 1e-9, 'длина ' + L);
});

test('тяготение: «верх» при выходе из невесомости выравнивается плавно', () => {
  const H = tesseractHouse(), I = buildInstruments(H);
  const W = createWalker(H, I, { cell: H.byKey.E, p: [0, -0.4, 0], fwd: [1, 0, 0] });
  const hd = H.rooms[W.cell].hatchDown; W.p = [hd.ladder.mid[0] - 0.5, -0.4, hd.ladder.mid[1] - 0.5];
  climb(W, false);
  for (let i = 0; i < 120; i++) stepWalker(W, {}, 1 / 60);
  assert.equal(W.cell, H.byKey.P);
  let maxStep = 0, aligned = false, prev = null;
  for (let i = 0; i < 1200 && !aligned; i++) {
    stepWalker(W, { fx: 1 }, 1 / 60);
    if (W.anim && W.anim.kind === 'align') { if (prev) maxStep = Math.max(maxStep, Math.acos(Math.min(1, prev.reduce((s, x, k) => s + x * W.up[k], 0)))); prev = W.up.slice(); }
    else if (prev) aligned = true;
  }
  assert.ok(aligned, 'выравнивание было');
  assert.ok(maxStep * DEG < 8, 'шаг верха за кадр ' + (maxStep * DEG).toFixed(2) + '°');
  assert.ok(Math.abs(W.up[1] - 1) < 1e-9);
});

test('невесомость: в середине комнаты нет опоры и скорость сохраняется; у поручня можно оттолкнуться', async () => {
  const { gripNear } = await import('../src/core/walker.js');
  const H = tesseractHouse(), I = buildInstruments(H);
  // точка без опоры: ищем на сетке внутри Подпола
  let free = null;
  for (let x = -1.2; x <= 1.2 && !free; x += 0.2) for (let y = -1.2; y <= 1.2 && !free; y += 0.2) for (let z = -1.2; z <= 1.2 && !free; z += 0.2) {
    const T = createWalker(H, I, { cell: H.byKey.P, p: [x, y, z], fwd: [1, 0, 0] }); if (!gripNear(T)) free = [x, y, z];
  }
  assert.ok(free, 'в Подполе есть место, где не за что ухватиться');
  const W = createWalker(H, I, { cell: H.byKey.P, p: free, fwd: [1, 0, 0] });
  assert.equal(W.mode, 'float');
  W.vel = [0.3, 0, 0];
  stepWalker(W, { fx: 1 }, 1 / 60);
  assert.ok(Math.abs(W.vel[0] - 0.3) < 1e-12, 'тяга без опоры ничего не меняет');
  const W2 = createWalker(H, I, { cell: H.byKey.P, p: [1.6, 0, 0], fwd: [-1, 0, 0] });
  assert.ok(gripNear(W2));
  stepWalker(W2, { fx: 1 }, 1 / 60);
  assert.ok(W2.vel[0] < -0.03, 'оттолкнулся');
});

test('люки круглые: середина проходима, угол прежнего квадрата — нет', () => {
  const H = tesseractHouse();
  const ci = H.byKey.E, fi = H.M.cells[ci].faces.findIndex((f) => f.kind === 'hatch');
  const f = H.M.cells[ci].faces[fi], c = H.M.cells[ci];
  const at = (u, v) => { const X = c.normal.map((x) => x * 2); X[1] = Math.sign(f.m[1]) * 2; X[f.hatchAxes[0]] = u; X[f.hatchAxes[1]] = v; return matVec(c.B, X.map((x, k) => x - c.o[k])); };
  assert.equal(passable(H, ci, fi, at(1, 1)), true);
  assert.equal(passable(H, ci, fi, at(1.55, 1)), true);
  assert.equal(passable(H, ci, fi, at(0.45, 0.45)), false);
});

test('столбы Аны в точке пресета «У ребра»: два изображения вокруг ребра — по аналитическим направлениям', async () => {
  const { traceHouse } = await import('../src/core/trace.js');
  const H = tesseractHouse(), I = buildInstruments(H);
  const N = H.byKey.N, A = H.byKey.A, Wc = H.byKey.W;
  const eye = [-1.1, -2 + 1.6, 1.5];
  const glue = (from, to, p) => gluePoint(H.M.cells[from].faces.find((f) => f.nb === to), p);
  const ang = (q) => (Math.atan2(q[2] - eye[2], q[0] - eye[0]) * DEG + 360) % 360;
  let doubled = 0;
  I.caps.forEach((cp, id) => {
    if (cp.inst !== 'cols') return;
    const base = [cp.a[0], eye[1], cp.a[2]];
    // два пути вокруг ребра: Ана → Север напрямую и Ана → Запад → Север
    const want = [ang(glue(A, N, base)), ang(glue(Wc, N, glue(A, Wc, base)))];
    const only = { caps: H.M.cells.map(() => []), sph: H.M.cells.map(() => []) };
    only.caps[cp.cell].push({ ...cp, id });
    const n = 3600, hit = [];
    for (let k = 0; k < n; k++) { const a = (k / n) * 2 * Math.PI; const r = traceHouse(H, only, N, eye, [Math.cos(a), 0, Math.sin(a)], { maxCross: 3 }); hit.push(r && r.kind === 'cap' ? r : null); }
    let near = 0;
    for (let k = 0; k < n; k++) {
      if (!hit[k] || hit[(k + n - 1) % n] || hit[k].crossings > 2) continue;
      let e = k; while (hit[(e + 1) % n]) e++;
      const mid = ((k + e) / 2 / n) * 360, width = e - k + 1;
      const dmin = Math.min(...want.map((w) => Math.abs(((mid - w + 540) % 360) - 180)));
      // незаслонённое изображение — точно по расчёту; частично заслонённое простенком — смещено не больше полуширины столба
      const halfW = Math.asin(cp.r / 3.8) * DEG;
      assert.ok(width >= 20 ? dmin < 0.06 : dmin < halfW, 'столб ' + id + ': пучок ' + mid.toFixed(2) + '° не совпал с ' + want.map((w) => w.toFixed(2)).join(', '));
      near++;
    }
    if (near === 2) doubled++;
  });
  assert.equal(doubled, 4, 'двоятся ' + doubled + ' из 5');
});

test('посетитель не проходит сквозь столб и подставку стрелки', () => {
  const H = tesseractHouse(), I = buildInstruments(H);
  const col = I.caps.find((c) => c.inst === 'cols');
  const W = createWalker(H, I, { cell: col.cell, p: [col.a[0] - 1, -0.4, col.a[2]], fwd: [1, 0, 0] });
  let minD = Infinity;
  for (let i = 0; i < 120; i++) { stepWalker(W, { fx: 1 }, 1 / 60); if (W.cell === col.cell) minD = Math.min(minD, Math.hypot(W.p[0] - col.a[0], W.p[2] - col.a[2])); }
  assert.ok(minD >= col.r + 0.25 - 1e-6, 'расстояние до оси столба ' + minD);
});

test('тяготение: углы ↔ вектор; опорные грани и уклоны при наклоне', async () => {
  const Gm = await import('../src/core/gravity.js');
  const H = tesseractHouse();
  const D = Math.PI / 180;
  for (const a of [{ tilt: 0.3, az: -2, el: 0.4 }, { tilt: 2.5, az: 1, el: -1.2 }]) {
    const g = Gm.gravityFromAngles(a), b = Gm.anglesFromGravity(g);
    assert.ok(Math.abs(Math.hypot(...g) - Gm.G0) < 1e-12);
    assert.ok(Math.max(...Gm.gravityFromAngles(b).map((x, i) => Math.abs(x - g[i]))) < 1e-12);
  }
  // по умолчанию: шесть комнат стоят на полу без уклона, узловые невесомы
  let T = Gm.gravityTable(H, Gm.DOWN);
  for (const r of T) {
    if (H.rooms[H.byKey[r.key]].node) assert.ok(r.weightless, r.name);
    else { assert.equal(r.floor, 'пол'); assert.ok(r.slope < 1e-12); }
  }
  // 20° к +x: Восток и Запад без уклона, |g| = g·cos20°; остальные боковые — уклон 20°; узловые — |g| = g·sin20°
  const g20 = Gm.gravityFromAngles({ tilt: 20 * D, az: 0, el: 0 });
  T = Object.fromEntries(Gm.gravityTable(H, g20).map((r) => [r.key, r]));
  for (const k of ['E', 'W']) { assert.ok(T[k].slope < 1e-9); assert.ok(Math.abs(T[k].mag - Gm.G0 * Math.cos(20 * D)) < 1e-9); }
  for (const k of ['N', 'S', 'A', 'K']) assert.ok(Math.abs(T[k].slope - 20 * D) < 1e-9, k);
  for (const k of ['P', 'D']) { assert.ok(!T[k].weightless); assert.ok(Math.abs(T[k].mag - Gm.G0 * Math.sin(20 * D)) < 1e-9); assert.equal(T[k].floor, 'люк к Востоку'); }
  assert.equal(Gm.gravityTable(H, g20).filter((r) => r.weightless).length, 0);
  // вдоль −w: невесомы Ана и Ката, остальные стоят на стене к Кате
  T = Gm.gravityTable(H, [0, 0, 0, -Gm.G0]);
  for (const r of T) {
    if (r.key === 'A' || r.key === 'K') assert.ok(r.weightless, r.name);
    else { assert.equal(r.floor.endsWith('Кате'), true, r.name + ': ' + r.floor); assert.ok(r.slope < 1e-9); }
  }
});

test('тяготение и посетитель: скат держит до угла трения, круче — скользит и упирается; лестница — только на сухом полу', async () => {
  const Gm = await import('../src/core/gravity.js');
  const H = tesseractHouse(), I = buildInstruments(H), D = Math.PI / 180;
  // Восток (нормаль x): наклон к +z даёт пол с уклоном, равным наклону
  setGravity(H, Gm.gravityFromAngles({ tilt: 30 * D, az: 90 * D, el: 0 }));
  let W = createWalker(H, I, { cell: H.byKey.E, p: [-1, -0.4, -1], fwd: [1, 0, 0] });
  const p0 = W.p.slice();
  for (let i = 0; i < 60; i++) stepWalker(W, {}, 1 / 60);
  assert.equal(W.mode, 'walk'); assert.equal(W.state, 'стоит');
  assert.ok(Math.hypot(...W.p.map((x, k) => x - p0[k])) < 0.2, 'стоит на скате 30°');
  setGravity(H, Gm.gravityFromAngles({ tilt: 42 * D, az: 90 * D, el: 0 }));
  W = createWalker(H, I, { cell: H.byKey.E, p: [-1, -0.4, -1], fwd: [1, 0, 0] });
  const hd = H.rooms[H.byKey.E].hatchDown;
  assert.equal(climb(W, false), false, 'на скользком полу лестницы нет');
  const g0 = toGlobal(H.M, W.cell, W.p);
  let slid = false;
  for (let i = 0; i < 360; i++) { stepWalker(W, {}, 1 / 60); if (W.state === 'скользит') slid = true; }
  assert.ok(slid, 'скользил');
  assert.ok(Math.hypot(...toGlobal(H.M, W.cell, W.p).map((x, k) => x - g0[k])) > 0.5, 'съехал');
  assert.equal(W.mode, 'walk');
  assert.ok(Math.hypot(...W.slide) < 0.05, 'остановился: ' + W.state);
  void hd;
  setGravity(H, DOWN);
});

test('тяготение и посетитель: поворот g на ходу — верх выпрямляется плавно; вверх по y — падаешь на потолок; вдоль −w — проваливаешься в арку', async () => {
  const Gm = await import('../src/core/gravity.js');
  const H = tesseractHouse(), I = buildInstruments(H), D = Math.PI / 180;
  let W = createWalker(H, I, { cell: H.byKey.E, p: [-1, -0.4, -1], fwd: [1, 0, 0] });
  setGravity(H, Gm.gravityFromAngles({ tilt: 25 * D, az: 90 * D, el: 0 }));
  let maxStep = 0, prev = W.up.slice();
  for (let i = 0; i < 90; i++) { stepWalker(W, {}, 1 / 60); maxStep = Math.max(maxStep, Math.acos(Math.min(1, prev.reduce((s, x, k) => s + x * W.up[k], 0)))); prev = W.up.slice(); }
  const S = Gm.support(H.M, W.cell, H.g);
  assert.equal(W.mode, 'walk');
  assert.ok(Math.max(...W.up.map((x, k) => Math.abs(x - S.up[k]))) < 1e-9, 'верх — против тяготения');
  assert.ok(maxStep * 180 / Math.PI < 3, 'плавно');
  // вверх по y: падение на потолок
  setGravity(H, Gm.gravityFromAngles({ tilt: Math.PI }));
  W = createWalker(H, I, { cell: H.byKey.N, p: [-1, -0.4, -1], fwd: [1, 0, 0] });
  for (let i = 0; i < 180 && W.mode !== 'walk'; i++) stepWalker(W, {}, 1 / 60);
  assert.equal(W.mode, 'walk');
  assert.equal(Gm.faceName(H, H.M.cells[W.cell].faces[W.sup], W.cell), 'потолок');
  // вдоль −w: «пол» Севера — стена к Кате с аркой; стоящий над аркой проваливается в невесомую Кату
  setGravity(H, [0, 0, 0, -Gm.G0]);
  const N = H.byKey.N, c = H.M.cells[N], fi = c.faces.findIndex((f) => f.nb === H.byKey.K), f = c.faces[fi];
  const S2 = Gm.support(H.M, N, H.g);
  assert.equal(S2.face, fi);
  // точка на этой грани посреди арки, глаз — на 1,6 м против тяготения
  const X = c.normal.map((x) => x * 2); X[3] = -2; X[1] = -1.2;
  const q = matVec(c.B, X.map((x, k) => x - c.o[k]));
  W = createWalker(H, I, { cell: N, p: q.map((x, k) => x + 1.6 * S2.up[k]), fwd: S2.up.map((_, k) => (k === 1 ? 1 : 0)) });
  for (let i = 0; i < 240 && W.cell === N; i++) stepWalker(W, {}, 1 / 60);
  assert.equal(W.cell, H.byKey.K, 'провалился в Кату');
  assert.equal(W.mode, 'float');
  setGravity(H, DOWN);
});

test('проёмы в ℝ⁴: модель «круг/арка» даёт для тессеракта те же решения, что прежние формулы', async () => {
  const { DOOR_HALF_W, DOOR_H, HATCH_C, HATCH_R } = await import('../src/core/rooms.js');
  const H = tesseractHouse();
  let n = 0, diff = 0;
  for (const c of H.M.cells) c.faces.forEach((f, fi) => {
    for (let k = 0; k < 400; k++) {
      const w = f.verts.map(() => Math.random()), s = w.reduce((a, b) => a + b, 0);
      const p = f.verts[0].map((_, i) => f.verts.reduce((acc, v, j) => acc + v[i] * w[j], 0) / s);
      const X = toGlobal(H.M, c.id, p);
      for (const sh of [0, 0.15, 0.25]) {
        const old = f.kind === 'door' ? Math.abs(X[f.doorAxis]) < DOOR_HALF_W - sh && X[1] < -2 + DOOR_H - sh : Math.hypot(X[f.hatchAxes[0]] - HATCH_C, X[f.hatchAxes[1]] - HATCH_C) < HATCH_R - sh;
        n++; if (old !== passable(H, c.id, fi, p, sh)) diff++;
      }
    }
  });
  assert.equal(diff, 0, 'расхождений ' + diff + ' из ' + n);
});

test('световая сетка: семейства прямых (у тессеракта три, у наклонной комнаты шесть); приближение шейдера совпадает с перебором', async () => {
  const { gridFamilies, nearestLine, nearestLineBrute } = await import('../src/core/grid.js');
  const H = tesseractHouse();
  for (const c of H.M.cells) assert.equal(gridFamilies(c).length, 3, H.rooms[c.id].name);
  const P24 = polytope('24-cell'), M24 = (await import('../src/core/manifold.js')).buildManifold(P24, { size: 4.5 });
  // у 24-ячейника нормали — (±1, ±1, 0, 0)/√2 и т. п.: две координаты меняются согласованно, семейств пять
  // (пара этих двух координат вырождена: градиенты параллельны); у ячейки общего положения — шесть
  const counts24 = M24.cells.map((c) => gridFamilies(c).length);
  assert.ok(counts24.includes(6), 'семейства у ячеек 24-ячейника: ' + [...new Set(counts24)].join(', '));
  const Pg = polytope('120-cell'), Mg = (await import('../src/core/manifold.js')).buildManifold(Pg, { size: 2.4 });
  assert.ok(Mg.cells.some((c) => gridFamilies(c).length === 6), 'у 120-ячейника есть комнаты с шестью семействами');
  let worst = 0, n = 0;
  for (const c of [H.M.cells[0], M24.cells[counts24.indexOf(6)], Mg.cells[17]]) for (const fam of gridFamilies(c)) for (let k = 0; k < 60; k++) {
    const ro = [Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1];
    const rd = [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]; const l = Math.hypot(...rd); rd.forEach((x, i) => (rd[i] = x / l));
    const L = 0.5 + Math.random() * 5;
    const a = nearestLine(c, fam, ro, rd, L), b = nearestLineBrute(c, fam, ro, rd, L);
    // там, где прямая светится (ближе 5 см), приближение обязано найти её с той же точностью
    if (b.d < 0.05) { worst = Math.max(worst, a.d - b.d); n++; }
  }
  assert.ok(n > 20, 'случаев близкого прохода: ' + n);
  assert.ok(worst < 2e-3, 'приближение хуже перебора на ' + worst);
});

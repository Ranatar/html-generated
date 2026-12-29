// Дома Архитектора: связность, проёмы в своих гранях, лестницы на полу, и посетитель действительно проходит
// пороги, спускается в люки и поднимается по лестницам (выборка — чтобы тест шёл секунды).
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHouse, HOUSES, HOUSE_ORDER, houseReport } from '../src/core/house.js';
import { createWalker, stepWalker, climb, EYE } from '../src/core/walker.js';
import { toLocal, toGlobal } from '../src/core/manifold.js';
import { support } from '../src/core/gravity.js';
import { inOpening } from '../src/core/openings.js';
import * as V from '../src/core/vecn.js';

const VARIANTS = HOUSE_ORDER.slice(1).flatMap((id) => Object.keys(HOUSES[id].variants).map((v) => [id, v]));
const built = new Map();
const house = (id, v) => { const k = id + ':' + v; if (!built.has(k)) built.set(k, buildHouse(id, v)); return built.get(k); };
const instOf = (H) => ({ caps: H.fixtures, spheres: [], labels: [], info: {} });
// детерминированная выборка не больше n элементов
const sample = (arr, n) => (arr.length <= n ? arr : arr.filter((_, i) => i % Math.ceil(arr.length / n) === 0));
const FULL = (H) => (H.rooms.length <= 24 ? Infinity : 0); // малые дома — все переходы целиком

test('Архитектор: связность домов', () => {
  for (const [id, v] of VARIANTS) {
    const R = houseReport(house(id, v));
    if (id === '600-cell' && v === 'slippery') {
      // скользкий 600-ячейник честно не связен: отчёт это говорит, а главная часть — самая большая
      assert.equal(R.connected, false);
      assert.ok(R.components > 1);
      continue;
    }
    assert.equal(R.connected, true, `${id}:${v} — ${R.components} частей`);
  }
});

test('Архитектор: проёмы лежат в своих гранях, не больше двух на грань', () => {
  for (const [id, v] of VARIANTS) {
    const H = house(id, v);
    H.M.cells.forEach((c, ci) => c.faces.forEach((f) => {
      assert.ok(f.openings.length <= 2);
      for (const o of f.openings) {
        const P = o.type === 1 ? o.C : o.M;
        const p = toLocal(H.M, ci, P);
        assert.ok(Math.abs(V.dot(f.m, p) - f.h) < 1e-6, `${id}: проём вне плоскости грани`);
        // центр проёма (у арки — точка над порогом) внутри многоугольника грани
        const q = o.type === 1 ? p : toLocal(H.M, ci, V.axpy(o.M, 0.5, o.u));
        for (const g of c.faces) if (g !== f) assert.ok(V.dot(g.m, q) - g.h < 1e-6, `${id}: проём выходит за грань`);
        if (o.type === 2) assert.ok(inOpening(o, V.axpy(o.M, 0.5, o.u)));
      }
    }));
  }
});

test('Архитектор: лестницы стоят на полу стоячей комнаты или в яме, верх — в проёме', () => {
  for (const [id, v] of VARIANTS) {
    const H = house(id, v);
    H.rooms.forEach((r, ci) => {
      for (const L of r.ladders) {
        assert.ok(r.stand || L.pit, `${id}: лестница в скользкой комнате не в яме`);
        const fl = H.M.cells[ci].faces[r.floor];
        assert.ok(Math.abs(V.dot(fl.m, L.foot) - fl.h) < 1e-6, `${id}: подножие не на полу`);
        const f = H.M.cells[ci].faces[L.face];
        assert.ok(f.openings.some((o) => inOpening(o, toGlobal(H.M, ci, L.disc || L.top), 0.1)), `${id}: верх лестницы не в проёме`);
      }
    });
  }
});

test('посетитель: проходит пороги, спускается в люки, поднимается по лестницам', () => {
  for (const [id, v] of VARIANTS) {
    if (v === 'flight') continue;
    const H = house(id, v), I = instOf(H);
    // пороги
    const doors = [];
    H.rooms.forEach((r, a) => { if (r.stand) H.M.cells[a].faces.forEach((f) => { if (f.kind === 'door') doors.push([a, f]); }); });
    for (const [a, f] of sample(doors, FULL(H) || 24)) {
      const r = H.rooms[a], o = f.openings[0], S = support(H.M, a, H.g), fl = H.M.cells[a].faces[r.floor];
      const into = V.normalize(V.axpy(f.m, -V.dot(f.m, fl.m), fl.m));
      const Mp = toLocal(H.M, a, o.M), goal = V.axpy(Mp, 0.6, into);
      const W = createWalker(H, I, { cell: a, p: V.axpy(V.axpy(Mp, -0.5, into), EYE, S.up), fwd: into });
      for (let i = 0; i < 20; i++) stepWalker(W, {}, 1 / 60);
      let crossed = false, jerk = 0;
      for (let i = 0; i < 150 && !crossed; i++) {
        if (W.cell === a && W.mode === 'walk') { let d = V.sub(goal, W.p); d = V.axpy(d, -V.dot(d, W.up), W.up); if (V.norm(d) > 1e-3) W.fwd = V.normalize(d); }
        stepWalker(W, { fx: 1 }, 1 / 60);
        crossed = W.cell === f.nb;
      }
      assert.ok(crossed, `${id}:${v}: порог ${r.name} → ${H.rooms[f.nb].name} не пройден`);
      // за порогом пол наклонён иначе (излом 38,9° или 53,1°): верх выравнивается плавно, не больше 8° за кадр
      let up0 = W.up.slice();
      for (let i = 0; i < 60; i++) { stepWalker(W, { fx: 0.3 }, 1 / 60); jerk = Math.max(jerk, Math.acos(Math.min(1, V.dot(up0, W.up)))); up0 = W.up.slice(); }
      assert.ok(jerk < (8 * Math.PI) / 180, `${id}:${v}: верх дёрнулся на ${(jerk * 180 / Math.PI).toFixed(1)}° за кадр`);
    }
    // люки
    const hatches = H.rooms.map((r, a) => [r, a]).filter(([r]) => r.floorHatch && r.stand);
    for (const [r, a] of sample(hatches, FULL(H) || 16)) {
      const f = H.M.cells[a].faces[r.floor];
      let dir = V.sub(f.center, r.floorHatch.c);
      if (V.norm(dir) < 1e-6) dir = V.sub(f.verts[0], r.floorHatch.c);
      dir = V.normalize(V.axpy(dir, -V.dot(dir, f.m), f.m));
      const S = support(H.M, a, H.g), foot = V.axpy(r.floorHatch.c, r.floorHatch.r + 0.6, dir);
      const W = createWalker(H, I, { cell: a, p: V.axpy(foot, EYE, S.up), fwd: V.scale(dir, -1) });
      for (let i = 0; i < 30; i++) stepWalker(W, {}, 1 / 60);
      assert.ok(climb(W, false), `${id}:${v}: к люку ${r.name} не подойти`);
      for (let i = 0; i < 200; i++) stepWalker(W, {}, 1 / 60);
      assert.ok(W.crossings > 0, `${id}:${v}: в люк ${r.name} не спуститься`);
    }
    // лестницы
    const ladders = [];
    H.rooms.forEach((r, a) => r.ladders.forEach((L) => ladders.push([a, L])));
    for (const [a, L] of sample(ladders, FULL(H) || 16)) {
      const r = H.rooms[a], S = support(H.M, a, H.g), f0 = H.M.cells[a].faces[r.floor];
      let away = r.floorHatch ? V.sub(L.foot, r.floorHatch.c) : V.scale(L.foot, -1);
      away = V.normalize(V.axpy(away, -V.dot(away, f0.m), f0.m));
      const st = V.axpy(L.foot, 0.55, away);
      const W = createWalker(H, I, { cell: a, p: V.axpy(st, EYE, S.up), fwd: V.scale(away, -1) });
      for (let i = 0; i < 30; i++) stepWalker(W, {}, 1 / 60);
      assert.ok(climb(W, true), `${id}:${v}: за лестницу в ${r.name} не взяться (${W.state})`);
      for (let i = 0; i < 400; i++) stepWalker(W, {}, 1 / 60);
      assert.ok(W.crossings > 0, `${id}:${v}: по лестнице из ${r.name} не подняться`);
    }
  }
});

test('посетитель: спускается по лестнице сверху и выбирается из любой ямы', () => {
  for (const [id, v] of VARIANTS) {
    if (v === 'flight') continue;
    const H = house(id, v), I = instOf(H);
    const downs = [];
    H.rooms.forEach((r, b) => (r.laddersDown || []).forEach((D) => downs.push([b, D])));
    for (const [b, D] of sample(downs, FULL(H) || 16)) {
      const S = support(H.M, b, H.g);
      const W = createWalker(H, I, { cell: b, p: V.axpy(D.stand, EYE, S.up), fwd: [1, 0, 0] });
      for (let i = 0; i < 20; i++) stepWalker(W, {}, 1 / 60);
      assert.ok(climb(W, false), `${id}:${v}: к лестнице вниз в ${H.rooms[b].name} не подойти`);
      for (let i = 0; i < 300; i++) stepWalker(W, {}, 1 / 60);
      assert.ok(W.cell === D.to && W.mode === 'walk', `${id}:${v}: по лестнице из ${H.rooms[b].name} не слезть`);
    }
    // ямы: съезжаешь от середины пола, останавливаешься — и лестница рядом
    const pits = H.rooms.map((r, a) => [r, a]).filter(([r]) => r.pit);
    for (const [r, a] of sample(pits, FULL(H) || 30)) {
      const fl = H.M.cells[a].faces[r.floor], S = support(H.M, a, H.g);
      const W = createWalker(H, I, { cell: a, p: V.axpy(fl.center, EYE, S.up), fwd: [1, 0, 0] });
      for (let i = 0; i < 300; i++) stepWalker(W, {}, 1 / 60);
      assert.ok(W.cell === a && climb(W, true), `${id}:${v}: из ямы ${r.name} лестницы не достать (${W.state})`);
      for (let i = 0; i < 400; i++) stepWalker(W, {}, 1 / 60);
      assert.ok(W.crossings > 0, `${id}:${v}: из ямы ${r.name} не подняться`);
    }
  }
});

test('Архитектор быстр: каждый дом строится меньше чем за 2 с', () => {
  for (const [id, v] of VARIANTS) {
    const t0 = performance.now();
    buildHouse(id, v);
    assert.ok(performance.now() - t0 < 2000, `${id}:${v}`);
  }
});

test('замер ориентаций воспроизводит таблицу §2.1 плана (угол трения 35°)', async () => {
  const { survey } = await import('../dev/houses-survey.mjs');
  const T = [
    ['5-cell', 'vertex', 1, 4, 0, [4]], ['5-cell', 'cell', 1, 0, 4, []], ['tesseract', 'cell', 2, 6, 0, [6]],
    ['16-cell', 'vertex', 0, 8, 8, [8]], ['24-cell', 'cell', 2, 16, 6, [8, 1]], ['24-cell', 'ridge', 0, 18, 6, [4, 4, 2]],
    ['120-cell', 'cell', 2, 78, 40, [12, 3, 3]], ['120-cell', 'ridge', 0, 120, 0, [12, 6, 4]],
    ['600-cell', 'vertex', 0, 180, 420, [20, 5, 5]], ['600-cell', 'edge', 0, 210, 390, [5, 5, 5]],
  ];
  for (const [n, o, w, s, sl, walk] of T) {
    const r = survey(n, o);
    assert.deepEqual([r.weightless, r.stand, r.slippery], [w, s, sl], `${n} ${o}`);
    assert.deepEqual(r.walk.slice(0, walk.length), walk, `${n} ${o}: пешеходные компоненты`);
  }
});

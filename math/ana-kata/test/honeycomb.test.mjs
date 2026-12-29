// Сотовые дома «Сечения»: строение сот, двери и скаты, область, где можно стоять, переходы.
import test from 'node:test';
import assert from 'node:assert/strict';
import { honeycombCells, facetKind, honeyHouse, hpolyBody, walkProject, stepHoney, doChute, HONEY } from '../src/core/honeycomb.js';
import { frame4, createBody4 } from '../src/core/body4.js';
import { boundaryVolume } from '../src/core/tetmesh.js';
import { dot } from '../src/core/vecn.js';

test('выпуклое тело по полупространствам: гиперкуб [−1, 1]⁴ — объём границы 64', () => {
  const cons = []; for (let k = 0; k < 4; k++) for (const s of [1, -1]) { const n = [0, 0, 0, 0]; n[k] = s; cons.push({ n, h: 1 }); }
  assert.ok(Math.abs(boundaryVolume(hpolyBody(cons, [1, 1, 1])) - 64) < 1e-9);
});

test('соты 24-ячейников: у каждой ячейки пол, потолок, 8 + 6 + 8 стен; полы через полвысоты', () => {
  const { cells } = honeycombCells('24-cell', { rMax: 10 });
  for (const C of cells) {
    const k = C.facets.map((f) => facetKind(f.n));
    assert.deepEqual(['floor', 'ceil', 'low', 'vert', 'high'].map((x) => k.filter((y) => y === x).length), [1, 1, 8, 6, 8]);
    const yMin = Math.min(...C.verts.map((v) => v[1]));
    assert.ok(Math.abs(yMin / (HONEY.height / 2) - Math.round(yMin / (HONEY.height / 2))) < 1e-9);
  }
});

test('соты 16-ячейников: половина ячеек стоит на тетраэдре, половина — на вершине', () => {
  const { cells } = honeycombCells('16-cell', { rMax: 10 });
  const prof = cells.map((C) => C.facets.map((f) => facetKind(f.n)).filter((x) => x === 'floor').length);
  assert.ok(prof.some((x) => x === 1) && prof.some((x) => x === 0));
  for (const C of cells) {
    const k = C.facets.map((f) => facetKind(f.n));
    const counts = ['floor', 'ceil', 'low', 'vert', 'high'].map((x) => k.filter((y) => y === x).length).join('/');
    assert.ok(counts === '1/1/4/6/4' || counts === '0/0/8/0/8', counts);
  }
});

test('дома: 11 комнат из 16-ячейников на одном полу, 15 из 24-ячейников на двух уровнях', () => {
  const A = honeyHouse('16-cell'), B = honeyHouse('24-cell');
  assert.equal(A.rooms.length, 11); assert.equal(B.rooms.length, 15);
  assert.ok(A.rooms.every((R) => R.floorY === 0) && A.rooms.every((R) => R.doors.every((d) => d.kind === 'same')));
  assert.deepEqual([...new Set(B.rooms.map((R) => R.floorY))].sort((a, b) => a - b), [-HONEY.height / 2, 0]);
  assert.equal(B.rooms[B.start].doors.filter((d) => d.kind === 'down').length, 8);
  // двери взаимны
  for (const H of [A, B]) for (const R of H.rooms) for (const d of R.doors) assert.ok(H.rooms[d.to].doors.some((e) => e.to === R.id));
  assert.equal(A.bodies.length, 8); assert.equal(B.bodies.length, 8);
});

test('где можно стоять: проекция лежит внутри комнаты на высоте ступней и макушки', () => {
  const H = honeyHouse('24-cell'), R = H.rooms[H.start];
  const q = walkProject(R, [9, -4, 2], { ignoreDoors: true });
  for (const y of [R.floorY, R.floorY + HONEY.body]) for (const f of R.facets) if (facetKind(f.n) !== 'floor' && facetKind(f.n) !== 'ceil') {
    assert.ok(dot(f.n, [q[0], y, q[1], q[2]]) <= f.h - HONEY.radius * Math.hypot(f.n[0], f.n[2], f.n[3]) + 1e-6);
  }
});

function walkThrough(H, d) {
  const R = H.rooms[H.start], p0 = walkProject(R, [0, 0, 0]);
  const f = [d.n[0], d.n[2], d.n[3]], fl = Math.hypot(...f), fw = f.map((x) => x / fl);
  const tmp = Math.abs(fw[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], k = dot(tmp, fw);
  let r = tmp.map((x, i) => x - k * fw[i]); const rl = Math.hypot(...r); r = r.map((x) => x / rl);
  const a = [r[1] * fw[2] - r[2] * fw[1], r[2] * fw[0] - r[0] * fw[2], r[0] * fw[1] - r[1] * fw[0]];
  const B = createBody4({ P: [p0[0], R.floorY + HONEY.eye, p0[1], p0[2]], Hf: [r, fw, a] }); B.room = H.start; B.anim = null;
  const seen = new Set();
  for (let i = 0; i < 900; i++) { stepHoney(B, { fx: 1 }, 1 / 60, H, frame4(B)); seen.add(B.room); }
  return { B, seen };
}
test('из середины — в каждую соседнюю комнату прямо через проём', () => {
  for (const kind of ['16-cell', '24-cell']) {
    const H = honeyHouse(kind);
    for (const d of H.rooms[H.start].doors) assert.ok(walkThrough(H, d).seen.has(d.to), kind + ' → ' + d.to);
  }
});

test('24-ячейники: скат вниз опускает на полэтажа, PgUp у проёма поднимает обратно', () => {
  const H = honeyHouse('24-cell');
  const { B } = walkThrough(H, H.rooms[H.start].doors[0]);
  const low = H.rooms[B.room];
  assert.ok(low.lower && Math.abs(B.P[1] - (low.floorY + HONEY.eye)) < 1e-9);
  const up = low.doors.find((d) => d.to === H.start);
  B.P = [up.here[0], B.P[1], up.here[1], up.here[2]];
  assert.ok(doChute(B, H, 1));
  for (let i = 0; i < 600 && B.anim; i++) stepHoney(B, {}, 1 / 60, H, frame4(B));
  assert.equal(B.room, H.start);
  assert.ok(Math.abs(B.P[1] - HONEY.eye) < 1e-9);
});

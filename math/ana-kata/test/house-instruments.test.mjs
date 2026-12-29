// Приборы домов Архитектора: числа таблицы шести домов (§1.1 плана) из самого многообразия.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHouse, HOUSES } from '../src/core/house.js';
import { buildHouseInstruments } from '../src/core/house-instruments.js';
import { toGlobal, gluePoint } from '../src/core/manifold.js';
import { axpy, norm, sub, lerp } from '../src/core/vecn.js';

const TET = Math.acos(1 / 3), OCT = Math.acos(-1 / 3), DOD = Math.acos(-1 / Math.sqrt(5));
// дом: угол комнаты у ребра, комнат у ребра k, граней комнаты у вершины, комнат у вершины, длина замкнутой прямой в рёбрах
const SPEC = {
  '5-cell': { v: 'main', alpha: TET, k: 3, nf: 3, nv: 4, rooms: 5, line: 5 / Math.sqrt(10) },
  '16-cell': { v: 'main', alpha: TET, k: 4, nf: 3, nv: 8, rooms: 8, line: 8 / Math.sqrt(10) },
  '24-cell': { v: 'main', alpha: OCT, k: 3, nf: 4, nv: 6, rooms: 6, line: 12 / Math.sqrt(6) },
  '120-cell': { v: 'globe', alpha: DOD, k: 3, nf: 3, nv: 4, rooms: 10, line: 10 * Math.sqrt(2.5 + 1.1 * Math.sqrt(5)) },
  '600-cell': { v: 'flight', alpha: TET, k: 5, nf: 3, nv: 20, rooms: 30, line: 30 / Math.sqrt(10) },
};
const built = {};
const get = (id) => built[id] || (built[id] = (() => { const H = buildHouse(id, SPEC[id].v); return { H, I: buildHouseInstruments(H) }; })());

for (const [id, s] of Object.entries(SPEC)) {
  test(`приборы: ${id}`, () => {
    const { I } = get(id), f = I.info, a = HOUSES[id].edge, delta = 2 * Math.PI - s.k * s.alpha;
    assert.equal(f.line.roomsCount, s.rooms);
    assert.ok(Math.abs(f.line.length / a - s.line) < 1e-9, `прямая ${f.line.length / a} ≠ ${s.line}`);
    assert.ok(f.line.err < 1e-7);
    assert.equal(f.ring.k, s.k);
    assert.ok(Math.abs(f.ring.length / f.ring.flat - (s.k * s.alpha) / (2 * Math.PI)) < 1e-9);
    assert.ok(Math.abs(f.tri.sum - (Math.PI + delta)) < 1e-9, `треугольник ${f.tri.sum}`);
    assert.ok(Math.abs(f.gyro.expected - delta) < 1e-9, `гироскоп ${f.gyro.expected} ≠ ${delta}`);
    const omega = s.nf * s.alpha - (s.nf - 2) * Math.PI; // телесный угол комнаты у вершины
    assert.equal(f.sphere.cells.length, s.nv);
    assert.ok(Math.abs(f.sphere.fraction - (s.nv * omega) / (4 * Math.PI)) < 1e-9, `сфера ${f.sphere.fraction}`);
  });
}

test('меридианы: у 24- и 120-ячейника с полюсами все сходятся', () => {
  for (const id of ['24-cell', '120-cell']) { const m = get(id).I.info.meridian; assert.ok(m && m.meet && m.lens.length === get(id).H.M.cells[0].faces.length, id); }
  assert.equal(get('5-cell').I.info.meridian, undefined);
});

test('столбы: двойное изображение у 5-ячейника найдено; где нет — паспорт объясняет почему', () => {
  const d = get('5-cell').I.info.cols.double;
  assert.ok(d && d.count >= 2 && d.crossings.every((c) => c <= 4));
  for (const id of Object.keys(SPEC)) { const c = get(id).I.info.cols; assert.ok(c.double || c.tried >= 1, id); }
});

test('шов: точка любой грани — одна точка ℝ⁴ с обеих сторон (все дома, все грани)', () => {
  for (const id of Object.keys(SPEC)) {
    const { H } = get(id), M = H.M;
    let worst = 0;
    M.cells.forEach((c, ci) => c.faces.forEach((f) => {
      const q = lerp(lerp(f.verts[0], f.verts[1], 0.37), f.verts[2], 0.29);
      worst = Math.max(worst, norm(sub(toGlobal(M, ci, q), toGlobal(M, f.nb, gluePoint(f, q)))));
    }));
    assert.ok(worst < 1e-9, `${id}: ${worst}`);
  }
});

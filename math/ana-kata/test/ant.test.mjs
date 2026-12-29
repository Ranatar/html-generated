// Ступенью ниже: муравей на пяти правильных многогранниках. Обход вершины поворачивает его репер
// на недостаток у вершины — 180°, 90°, 120°, 36°, 60°.
import test from 'node:test';
import assert from 'node:assert/strict';
import { antWorld, createAnt, stepAnt, LOWER_OF } from '../src/render/flat.js';
import { peakLocal } from '../src/core/manifold.js';

const DEF = { tetrahedron: 180, cube: 90, octahedron: 120, dodecahedron: 36, icosahedron: 60 };

for (const [name, deg] of Object.entries(DEF)) {
  test(`муравей: ${name} — голономия у вершины ${deg}°`, () => {
    const W = antWorld(name), M = W.M;
    assert.ok(Math.abs((W.deficit * 180) / Math.PI - deg) < 1e-9);
    // вершина грани 0 и круг радиуса 0,8 м вокруг неё, по которому муравей идёт, всё время поворачивая налево
    const pi = M.P.peaks.findIndex((pk) => pk.cells.includes(0));
    const v = peakLocal(M, 0, pi)[0], c = [0, 0];
    const u0 = [c[0] - v[0], c[1] - v[1]], n = Math.hypot(...u0), u = [u0[0] / n, u0[1] / n], r = 0.8;
    const A = createAnt(0, name);
    A.p = [v[0] + r * u[0], v[1] + r * u[1]]; A.heading = [-u[1], u[0]];
    const seen = new Set([0]);
    let back = false;
    for (let i = 0; i < 20000 && !back; i++) {
      stepAnt(A, 1, 0, 0.02 / r * 1, 0.01);
      seen.add(A.face);
      if (A.face === 0 && seen.size === M.P.peaks[pi].cells.length && i > 50) back = true;
    }
    assert.ok(back, 'обход не замкнулся');
    const a = Math.abs((Math.atan2(A.T[0][1], A.T[0][0]) * 180) / Math.PI);
    assert.ok(Math.abs(a - deg) < 1e-6, `${a} ≠ ${deg}`);
  });
}

test('двойники домов', () => {
  assert.deepEqual(LOWER_OF, { tesseract: 'cube', '5-cell': 'tetrahedron', '16-cell': 'octahedron', '24-cell': 'rhombic-dodecahedron', '120-cell': 'dodecahedron', '600-cell': 'icosahedron' });
});

test('ромбододекаэдр: у трёхгранных вершин недостаток как у ребра 24-ячейника, у четырёхгранных — как у 16-ячейника', () => {
  const W = antWorld('rhombic-dodecahedron'), M = W.M;
  const OCT = Math.acos(-1 / 3), TET = Math.acos(1 / 3);
  assert.deepEqual(W.kinds.map((k) => [k.atVertex, k.count]), [[3, 8], [4, 6]]);
  assert.ok(Math.abs(W.kinds[0].deficit - (2 * Math.PI - 3 * OCT)) < 1e-9);
  assert.ok(Math.abs(W.kinds[1].deficit - (2 * Math.PI - 4 * TET)) < 1e-9);
  // и муравей это чувствует: обход трёхгранной вершины поворачивает его репер на 31,59°
  const pi = M.P.peaks.findIndex((pk) => pk.cells.length === 3 && pk.cells.includes(0));
  const v = peakLocal(M, 0, pi)[0], n = Math.hypot(...v), u = [-v[0] / n, -v[1] / n], r = 0.6;
  const A = createAnt(0, 'rhombic-dodecahedron');
  A.p = [v[0] + r * u[0], v[1] + r * u[1]]; A.heading = [-u[1], u[0]];
  const seen = new Set([0]); let back = false;
  for (let i = 0; i < 20000 && !back; i++) { stepAnt(A, 1, 0, 0.02 / r, 0.01); seen.add(A.face); if (A.face === 0 && seen.size === 3 && i > 50) back = true; }
  assert.ok(back);
  assert.ok(Math.abs(Math.abs(Math.atan2(A.T[0][1], A.T[0][0])) - W.kinds[0].deficit) < 1e-6);
});

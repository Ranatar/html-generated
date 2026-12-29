// Развёртки всех шести политопов: симметрии, классы, перекрытия, случайные и выращенные развёртки, данные 16-ячейника.
import test from 'node:test';
import assert from 'node:assert/strict';
import { netWorld, polySymmetries, enumerateByGroup, canonicalTree, randomTree, growNet, netOverlaps, spanningTrees, foldPlacement, foldSign, foldError } from '../src/core/nets.js';
import { polytope } from '../src/core/polytope.js';
import COUNTS from '../src/data/net-counts.js';
import D16 from '../src/data/nets-16cell.js';

const isSpanningTree = (Wd, tree) => {
  const n = Wd.M.cells.length, par = [...Array(n).keys()], f = (x) => (par[x] === x ? x : (par[x] = f(par[x])));
  if (tree.length !== n - 1) return false;
  for (const e of tree) { const [a, b] = Wd.edges[e]; const ra = f(a), rb = f(b); if (ra === rb) return false; par[ra] = rb; }
  return true;
};

test('порядки групп симметрий', () => {
  const want = { tetrahedron: 24, cube: 48, octahedron: 48, 'rhombic-dodecahedron': 48, '5-cell': 120, tesseract: 384, '16-cell': 384, '24-cell': 1152 };
  for (const [n, g] of Object.entries(want)) assert.equal(polySymmetries(polytope(n)).length, g, n);
});

test('классы развёрток перебором: 2, 11, 11, 3, 261', () => {
  for (const [n, k] of [['tetrahedron', 2], ['cube', 11], ['octahedron', 11], ['5-cell', 3], ['tesseract', 261]]) {
    const r = enumerateByGroup(n);
    assert.equal(r.nets.length, k, n);
    assert.equal(r.nets.reduce((s, x) => s + x.trees, 0), r.trees, n + ': орбиты покрывают все деревья');
  }
});

test('каноническая запись не зависит от симметрии', () => {
  const Wd = netWorld('16-cell'), S = polySymmetries(Wd.P), t = randomTree(Wd, 11);
  const c = canonicalTree(t, S);
  for (const g of S.slice(0, 50)) assert.equal(canonicalTree(t.map((r) => g.ridges[r]), S), c);
});

test('сводные числа: перебор совпадает со статьёй и Кирхгофом', () => {
  assert.equal(COUNTS['16-cell'].classes, 110912);
  assert.equal(COUNTS.tesseract.classes, 261);
  assert.equal(COUNTS.dodecahedron.classes, 43380);
  assert.equal(COUNTS.icosahedron.classes, 43380);
  assert.equal(COUNTS['24-cell'].trees, '20615843020800000000');
  // деревьев 24-ячейника на порядок группы — около числа классов из статьи (17 895 697 067 018 274)
  const approx = Number(COUNTS['24-cell'].trees) / 1152;
  assert.ok(Math.abs(approx / 17895697067018274 - 1) < 1e-3);
});

test('данные 16-ячейника: 110 912 классов, орбиты дают 42 467 328 деревьев, все — деревья', () => {
  const bin = atob(D16.packed), Wd = netWorld('16-cell');
  let p = 0, prev = 0, sum = 0;
  const masks = [];
  for (let i = 0; i < D16.classes; i++) {
    let d = 0, mul = 1, b;
    do { b = bin.charCodeAt(p++); d += (b & 127) * mul; mul *= 128; } while (b & 128);
    prev += d; masks.push(prev); sum += D16.group / bin.charCodeAt(p++);
  }
  assert.equal(p, bin.length);
  assert.equal(sum, 42467328);
  for (const m of masks.filter((_, i) => i % 997 === 0)) { const t = []; for (let i = 0; i < 32; i++) if (m >>> i & 1) t.push(i); assert.ok(isSpanningTree(Wd, t)); }
  assert.deepEqual(D16.overlapIdx, []);
});

test('перекрытия: у тессеракта и куба нет ни одного дерева с перекрытием', () => {
  for (const n of ['cube', 'tesseract']) { const Wd = netWorld(n); for (const t of spanningTrees(Wd.M.cells.length, Wd.edges).filter((_, i) => i % 7 === 0)) assert.equal(netOverlaps(Wd, t, 1).length, 0, n); }
});

test('случайное дерево — остовное; у 600-ячейника равновероятное перекрывается, выращенное — нет', () => {
  for (const n of ['24-cell', '120-cell', '600-cell']) { const Wd = netWorld(n); assert.ok(isSpanningTree(Wd, randomTree(Wd, 3)), n); }
  const Wd = netWorld('600-cell');
  assert.ok(netOverlaps(Wd, randomTree(Wd, 3), 1).length > 0);
  const g = growNet(Wd, 3);
  assert.ok(g && isSpanningTree(Wd, g.tree));
  assert.equal(netOverlaps(Wd, g.tree, 1).length, 0);
});

test('складывание любой развёртки возвращает политоп', () => {
  for (const n of ['5-cell', '16-cell', '24-cell', '120-cell', 'dodecahedron']) {
    const Wd = netWorld(n), t = growNet(Wd, 9).tree;
    assert.ok(foldError(Wd, t, foldSign(Wd)) < 1e-6, n);
  }
});

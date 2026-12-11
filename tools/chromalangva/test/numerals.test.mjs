import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decompose, digits100, cellLayout, exactFigures, describeCell } from '../src/core/numerals.js';
import { processText } from '../src/core/index.js';

const sum = (n) => decompose(n).reduce((a, p) => a + p.value, 0);

test('разложение клетки сохраняет число и не длиннее трёх фигур', () => {
  for (let n = 0; n <= 99; n++) {
    assert.equal(sum(n), n, 'сумма для ' + n);
    assert.ok(decompose(n).length <= 3, 'длина для ' + n);
    assert.equal(cellLayout(n).points.length, n, 'точек для ' + n);
  }
});

test('фигурные числа — своей фигурой, по порядку предпочтения', () => {
  const fam = (n) => decompose(n).map((p) => p.family).join('+');
  assert.equal(fam(3), 'tri'); assert.equal(fam(4), 'square'); assert.equal(fam(5), 'csq');
  assert.equal(fam(7), 'chex'); assert.equal(fam(8), 'cube'); assert.equal(fam(10), 'tri');
  assert.equal(fam(36), 'square'); assert.equal(fam(13), 'csq'); assert.equal(fam(19), 'chex');
  assert.equal(fam(11), 'tri+line');
  // одна фигура лучше двух: прямоугольники не вытянутее 4:5
  assert.equal(fam(20), 'oblong'); assert.equal(fam(90), 'oblong'); assert.equal(fam(80), 'rect'); assert.equal(fam(99), 'rect');
  assert.equal(fam(12), 'tri+line', '3×4 вытянутее 4:5'); assert.equal(fam(17), 'square+line', 'у простого своей фигуры нет');
  assert.ok(exactFigures(36).length >= 2);
});

test('точки вписаны в клетку и не слипаются', () => {
  for (let n = 1; n <= 99; n++) {
    const { points } = cellLayout(n);
    for (const p of points) assert.ok(Math.abs(p.x) <= 0.76 && Math.abs(p.y) <= 0.76, 'клетка ' + n);
    let min = Infinity;
    for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) min = Math.min(min, Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y));
    if (points.length > 1) assert.ok(min > 0.05, `клетка ${n}: ${min}`);
  }
});

test('основание 100', () => {
  assert.deepEqual(digits100(0), [0]);
  assert.deepEqual(digits100(99), [99]);
  assert.deepEqual(digits100(100), [1, 0]);
  assert.deepEqual(digits100(2026), [20, 26]);
  assert.deepEqual(digits100(1000000), [1, 0, 0, 0]);
  assert.equal(describeCell(0), 'пустая клетка (ноль)');
});

test('число в тексте: модификатор и ядро', () => {
  const r = processText('fly.ipf.now { ag: bird.pc { mod: 3 } }');
  assert.deepEqual(r.errors, []); assert.deepEqual(r.problems, []);
  assert.match(r.canonical, /mod: 3/);
  assert.match(r.description, /3 пробоины треугольником/);
  const r2 = processText('7');
  assert.deepEqual(r2.problems, []);
  assert.match(r2.description, /шестиугольником/);
  const r3 = processText('be.pst { ag: star.pl { mod: 2026 } }');
  assert.match(r3.description, /из 2 клеток/);
});

test('отношения 2.3 различимы и садятся на связки', () => {
  for (const rel of ['recip', 'benef', 'together', 'about', 'under', 'behind', 'near', 'between', 'through', 'along', 'during', 'after', 'until', 'since']) {
    const r = processText(`go.pf.pst { ag: i ; circ[${rel}]: tree }`);
    assert.deepEqual(r.problems, [], rel);
    assert.deepEqual(r.errors, [], rel);
  }
});

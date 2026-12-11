import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROOTS, ROWS, MOD, ACHRO, SHEET_L, stemHue, sectorBounds, rowCmax, layerLC, bodyLch } from '../src/data/phonology.js';
import { categoryDistance, stemInLayer, layerMinDistance, cvdBodies, verdict } from '../src/core/neutralize.js';

test('восемь корней, прототипы по кругу', () => {
  assert.equal(ROOTS.length, 8);
  for (let i = 1; i < 8; i++) assert.ok(ROOTS[i].h > ROOTS[i - 1].h);
});

test('ступени — на трети пути к соседям и внутри сектора', () => {
  for (const r of ROOTS) {
    const [a, b] = sectorBounds(r.id);
    for (const s of [2, 3]) {
      const h = stemHue(r.id, s);
      const inside = a < b ? h >= a && h <= b : h >= a || h <= b;
      assert.ok(inside, `${r.id}^${s}: ${h} вне ${a}–${b}`);
    }
  }
  assert.ok(Math.abs(stemHue('vio', 2) - (300 + (262 - 300) / 3)) < 1e-9);
});

test('строки, лист, ахроматика', () => {
  assert.ok(ROWS.abs > ROWS.neu && ROWS.neu > ROWS.con && ROWS.con > SHEET_L);
  assert.equal(ACHRO.length, 9);
  for (let i = 1; i < 9; i++) assert.ok(ACHRO[i].L < ACHRO[i - 1].L, 'ось светлоты убывает');
  assert.deepEqual(Object.keys(MOD), ['re', 'pot', 'opt', 'dub', 'irr']);
});

test('тело: доля предела строки', () => {
  const [L, C, h] = bodyLch('blu', 1, 'neu', 'opt');
  assert.equal(L, ROWS.neu); assert.equal(h, 262);
  assert.ok(Math.abs(C - rowCmax('blu', ROWS.neu) * 0.5) < 1e-12);
});

// Замеры, на которых стоят утверждения спецификации (Приложение A). Сломается — править текст.
test('замеры спецификации', () => {
  assert.ok(layerMinDistance() > 0.14, 'слои различимы ≥ 0,14');
  const vio = stemInLayer('vio');
  assert.ok(vio.d12 >= 0.04 && vio.d13 >= 0.04 && vio.d23 > 0.1, 'время в слое различимо');
  assert.ok(stemInLayer('orn').d12 < 0.04, 'ступень оранжевого слоя спорна');
  for (const r of ROOTS) assert.equal(verdict(categoryDistance(r.id, 'neu', 're')), 'distinct', 'категория в средней строке, реалис: ' + r.id);
  const irrNeutral = ROOTS.filter((r) => verdict(categoryDistance(r.id, 'neu', 'irr')) === 'neutralized').length;
  assert.ok(irrNeutral >= 5, 'ирреалис стирает категорию у большинства');
  const deut = cvdBodies('deutan').map((p) => p.a + p.b);
  assert.ok(deut.includes('redorn') && deut.includes('ornyel'), 'дейтераноп: процесс, отношение, качество');
  assert.ok(layerLC('vio').C > 0.25);
});

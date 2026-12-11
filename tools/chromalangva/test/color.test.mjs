import { test } from 'node:test';
import assert from 'node:assert/strict';
import { srgbToOklab, oklabToLinRgb, linRgbToOklab, oklchToOklab, oklabToOklch, maxChroma, toGamutOklch, inGamutLin, oklchToHex, simulateOklab, deltaE, hexToSrgb } from '../src/core/color.js';

const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) < eps, `${msg}: ${a} ≠ ${b}`);

test('OKLab: опорные значения Оттоссона', () => {
  const w = srgbToOklab([1, 1, 1]);
  near(w[0], 1, 1e-4, 'L белого'); near(w[1], 0, 1e-4, 'a белого'); near(w[2], 0, 1e-4, 'b белого');
  const r = srgbToOklab([1, 0, 0]);
  near(r[0], 0.62796, 1e-4, 'L красного'); near(r[1], 0.22486, 1e-4, 'a красного'); near(r[2], 0.12585, 1e-4, 'b красного');
  const b = srgbToOklab([0, 0, 1]);
  near(b[0], 0.45201, 1e-4, 'L синего'); near(b[1], -0.03246, 1e-4, 'a синего'); near(b[2], -0.31153, 1e-4, 'b синего');
});

test('OKLab ↔ линейный RGB туда и обратно', () => {
  for (const rgb of [[0.2, 0.5, 0.8], [1, 0.3, 0], [0.01, 0.9, 0.4]]) {
    const back = oklabToLinRgb(linRgbToOklab(rgb));
    rgb.forEach((v, i) => near(back[i], v, 1e-6, 'канал ' + i));
  }
  const lch = [0.6, 0.12, 250];
  const r = oklabToOklch(oklchToOklab(lch));
  r.forEach((v, i) => near(v, lch[i], 1e-9, 'lch ' + i));
});

test('предел хромы — граница охвата', () => {
  for (const [L, h] of [[0.5, 30], [0.8, 110], [0.62, 262], [0.44, 58]]) {
    const c = maxChroma(L, h);
    assert.ok(inGamutLin(oklabToLinRgb(oklchToOklab([L, c, h]))), 'внутри');
    assert.ok(!inGamutLin(oklabToLinRgb(oklchToOklab([L, c + 0.01, h]))), 'чуть дальше — вне');
  }
});

test('отображение в охват не трогает цвета внутри и снижает хрому снаружи', () => {
  assert.deepEqual(toGamutOklch([0.6, 0.05, 200]), [0.6, 0.05, 200]);
  const g = toGamutOklch([0.9, 0.3, 262]);
  assert.equal(g[0], 0.9); assert.equal(g[2], 262); assert.ok(g[1] < 0.3);
  assert.match(oklchToHex([0.9, 0.3, 262]), /^#[0-9a-f]{6}$/);
});

test('дихроматия: ахроматика остаётся ахроматикой', () => {
  for (const k of ['protan', 'deutan', 'tritan']) {
    for (const v of [0.2, 0.5, 0.9]) {
      const lab = srgbToOklab([v, v, v]);
      assert.ok(deltaE(simulateOklab(lab, k), lab) < 0.01, k + ' серый ' + v);
    }
  }
  const red = srgbToOklab(hexToSrgb('#ff0000')), green = srgbToOklab(hexToSrgb('#00a000'));
  assert.ok(deltaE(simulateOklab(red, 'deutan'), simulateOklab(green, 'deutan')) < deltaE(red, green) / 2, 'дейтераноп сближает красный и зелёный');
});

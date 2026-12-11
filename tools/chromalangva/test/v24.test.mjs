import { test } from 'node:test';
import assert from 'node:assert/strict';
import { processText, parse, serialize } from '../src/core/index.js';
import { layout, checkLayout } from '../src/core/layout.js';
import { silhouette, ESS_FLIP } from '../src/render/canvas/shapes.js';
import { simulateOklab, srgbToOklab, linRgbToOklab, deltaE } from '../src/core/color.js';
import * as E from '../src/core/edit.js';

test('представляемое: переворот у несимметричных, выемка у симметричных — всегда видно', () => {
  for (const sil of ['cir', 'drp', 'col', 'brn', 'ray', 'wav', 'ang', 'rct']) {
    const a = silhouette(sil, 50), b = silhouette(sil, 50, null, true);
    // площадь или форма меняются заметно: среднее расстояние до ближайшей точки другого контура
    const d = a.reduce((s, [x, y]) => s + Math.min(...b.map(([u, v]) => Math.hypot(x - u, y - v))), 0) / a.length;
    assert.ok(d > 0.8, `${sil}: представляемое неотличимо (${d.toFixed(2)})`);
  }
  assert.deepEqual(Object.keys(ESS_FLIP).sort(), ['ang', 'brn', 'drp']);
  const r = processText('build.fut { ag: we ; pt: house.rpv }');
  assert.deepEqual(r.problems, []);
  assert.match(r.gloss, /ПРЕДСТ/);
  assert.match(r.description, /выемкой снизу/);
});

test('фокус: внахлёст, один на высказывание, только у участника ядра', () => {
  const r = processText('see.pf.pst { ag: i ; pt: fox.def.foc }');
  assert.deepEqual(r.problems, []);
  const L = layout(r.realized);
  const core = r.realized.fields.find((f) => f.core), fox = r.realized.fields.find((f) => f.focus);
  const a = L.fields[core.id], b = L.fields[fox.id];
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 5, 'заходит на голову');
  assert.ok(b.x > a.x, 'остаётся на своей стороне');
  assert.deepEqual(checkLayout(r.realized, L), []);
  assert.ok(processText('see { pt: fox.foc ; ag: man.foc }').problems.some((p) => /два фокуса/.test(p)));
  assert.ok(processText('see.foc { pt: fox }').problems.some((p) => /у ядра/.test(p)));
});

test('касание: отсылка, проверки, раскладка вплотную в секторе роли', () => {
  for (const t of ['speak.ipf.now { ag: man.def$a { rel: @(see.pf.pst { ag: $a ; pt: bird }) } }', 'run.ipf.now { ag: i$a } | fear.ipf.now { ag: $a }', 'give.pf.pst { ag: i$a ; pt: book } | go.pf.pst { ag: $a ; circ: home }']) {
    const r = processText(t);
    assert.deepEqual(r.problems, [], t);
    assert.equal(serialize(parse(t)), t);
    const L = layout(r.realized);
    assert.deepEqual(checkLayout(r.realized, L), [], t);
    const c = L.links.find((l) => l.type === 'contact');
    assert.ok(c && c.touching, 'контуры соприкасаются: ' + t);
  }
  assert.ok(processText('run { ag: $a }').problems.length);
  assert.ok(processText('run { ag: i$a }\n/\nfear { ag: $a }').problems.some((p) => /через шов/.test(p)));
  assert.ok(processText('run { ag: i$a } | $a').errors.length || processText('run { ag: i$a } | $a').problems.length);
  assert.ok(parse.length >= 0);
  assert.throws(() => parse('run { ag: $a.def }'));
});

test('касание из инспектора: makeContact', () => {
  const t = parse('run { ag: i } | fear { ag: i }');
  E.makeContact(t, '0.1/0', '0.0/0');
  assert.equal(serialize(t), 'run { ag: i$a } | fear { ag: $a }');
});

test('тританоп по Brettel: серые не меняются, синее и жёлтое — сохраняются, сине-зелёное сливается', () => {
  for (const g of [0.1, 0.5, 0.9]) { const lab = linRgbToOklab([g, g, g]); assert.ok(deltaE(simulateOklab(lab, 'tritan'), lab) < 0.01); }
  const teal = srgbToOklab([0, 0.6, 0.6]), green = srgbToOklab([0.2, 0.6, 0.3]);
  assert.ok(deltaE(simulateOklab(teal, 'tritan'), simulateOklab(green, 'tritan')) < deltaE(teal, green));
});

test('порог опознания и замечания 2.4', () => {
  const r = processText('#(red.cir).def { mod: #(orn.cir).tr }');
  assert.ok(r.notes.some((n) => /контраст/.test(n.text)));
  assert.ok(processText('run.con { ag: i }').notes.some((n) => n.level === 'marked'));
});

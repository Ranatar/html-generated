import { test } from 'node:test';
import assert from 'node:assert/strict';
import { processText } from '../src/core/index.js';
import { layout, checkLayout, ROLE_ANGLE } from '../src/core/layout.js';
import { SAMPLES } from '../src/data/texts.js';
import { rng, randomText } from './random.mjs';

test('раскладка образцов: без наложений, каждый зависимый в секторе своей роли', () => {
  for (const s of SAMPLES) {
    const r = processText(s.text);
    const L = layout(r.realized);
    assert.deepEqual(checkLayout(r.realized, L), [], s.id);
    for (const f of r.realized.fields) assert.ok(L.fields[f.id], `${s.id}: нет места полю ${f.id}`);
  }
});

test('раскладка 500 случайных текстов', () => {
  const g = rng(7);
  for (let i = 0; i < 500; i++) {
    const src = randomText(g);
    const r = processText(src);
    if (r.errors.length) continue;
    const L = layout(r.realized);
    assert.deepEqual(checkLayout(r.realized, L), [], src);
    assert.ok(Number.isFinite(L.bbox.x0) && Number.isFinite(L.bbox.y1), src);
  }
});

test('стороны: агенс к западу, пациенс к востоку, модификатор к северу, обстоятельство к югу', () => {
  const r = processText('see.pf { ag: man ; pt: star ; mod: quick ; circ: forest }');
  const L = layout(r.realized);
  const core = r.realized.fields.find((f) => f.core);
  const at = (id) => { const f = r.realized.fields.find((x) => x.word && x.word.id === id); return L.fields[f.id]; };
  const c = L.fields[core.id];
  assert.ok(at('man').x < c.x && at('star').x > c.x && at('quick').y < c.y && at('forest').y > c.y);
  assert.equal(ROLE_ANGLE.mod, -Math.PI / 2);
});

test('операторы над ядром, рамка вложения охватывает своё высказывание', () => {
  const r = processText('?W2 speak.pf.pst { ag: man ; pt: @say(fly { ag: bird }) }');
  const L = layout(r.realized);
  const core = L.fields[r.realized.fields.find((f) => f.core && !f.frame).id];
  assert.equal(L.ops.length, 1);
  assert.ok(L.ops[0].y < core.y - core.r);
  const fr = L.frames[0];
  assert.equal(fr.register, 'say');
  for (const f of r.realized.fields.filter((x) => x.frame === fr.id)) {
    const p = L.fields[f.id];
    assert.ok(p.x - p.r >= fr.x0 && p.x + p.r <= fr.x1 && p.y - p.r >= fr.y0 && p.y + p.r <= fr.y1);
  }
  assert.ok(fr.tailTo, 'хвостик реплики — к говорящему');
});

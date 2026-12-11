import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dialectHue, literal10, DIALECTS } from '../src/core/dialects.js';
import { ROOTS, sectorBounds, stemHue } from '../src/data/phonology.js';
import { processText } from '../src/core/index.js';

const inSector = (h, [lo, hi]) => (lo < hi ? h >= lo && h <= hi : h >= lo || h <= hi);

test('диалект двигает тон только внутри сектора, на треть пути к краю', () => {
  for (const r of ROOTS) for (const step of [1, 2, 3]) {
    const h = stemHue(r.id, step);
    for (const d of Object.keys(DIALECTS)) {
      const h2 = dialectHue(h, d);
      assert.ok(inSector(h2, sectorBounds(r.id)), `${r.id}^${step} ${d}: ${h} → ${h2}`);
      const dist = (a, b) => { let x = Math.abs(a - b) % 360; return x > 180 ? 360 - x : x; };
      const toEdge = Math.max(...sectorBounds(r.id).map((b) => dist(h, b)));
      assert.ok(dist(h, h2) <= toEdge / 3 + 1e-9, `${r.id}^${step} ${d}: сдвиг ${dist(h, h2)}° при пути к краю ${toEdge}°`);
    }
    const n = dialectHue(h, 'north'), s = dialectHue(h, 'south');
    if (step === 1) assert.notEqual(Math.round(n), Math.round(s), r.id + ': север и юг расходятся');
  }
});

test('шапка листа: известные диалекты и регистры', () => {
  assert.deepEqual(processText('⟦dia: north⟧\nfly { ag: bird }').problems, []);
  assert.deepEqual(processText('⟦reg: poetic⟧\nfly { ag: bird }').problems, []);
  assert.ok(processText('⟦dia: west⟧\nfly').problems[0].startsWith('неизвестный диалект'));
});

test('правило 1.0 буквально переворачивает прочтения', () => {
  const r = literal10('run.ipf.now { ag: i } | fly.hab { ag: bird }', 'north');
  assert.equal(r.text, 'run.pf.now { ag: man.def.p1 } | fly.pf { ag: bird }');
  assert.notEqual(r.before, r.after);
  const f = literal10('fly.now { ag: bird.dub }', 'formal');
  assert.equal(f.text, 'fly.opt.now { ag: bird.dub }');
});

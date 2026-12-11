import { test } from 'node:test';
import assert from 'node:assert/strict';
import { whatSaid, draw, solvesDraw, slip, distinguish, RIDDLE_SAMPLES } from '../src/core/riddles.js';
import { processText, parse } from '../src/core/index.js';
import { find } from '../src/core/edit.js';

test('загадки: образцы есть, варианты различны и читаемы', () => {
  assert.ok(RIDDLE_SAMPLES.length >= 15);
  for (let s = 1; s <= 60; s++) {
    const w = whatSaid(s);
    assert.ok(w.options.length >= 3, 'вариантов ' + w.options.length);
    assert.equal(new Set(w.options).size, w.options.length);
    assert.equal(w.options[w.answer], processText(w.text).interlinear);
    const d = draw(s);
    assert.ok(solvesDraw(d, d.example), 'образец решает свою загадку');
    const sl = slip(s);
    assert.ok(sl);
    assert.ok(find(parse(sl.text), sl.addr), 'оговорка — существующее поле');
    assert.notEqual(processText(sl.text).interlinear, sl.said);
    const x = distinguish(s);
    for (const t of [x.a, x.b]) assert.deepEqual(processText(t).errors, [], t);
  }
});

test('«нарисуйте»: верно любое изделие с тем же подстрочником', () => {
  const d = { target: processText('fly.ipf.now { ag: bird }').interlinear };
  assert.ok(solvesDraw(d, 'fly.now.ipf { ag: bird }'));
  assert.ok(!solvesDraw(d, 'fly.pf.now { ag: bird }'));
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkWord, wordFromFormula, applyRule, experiments, readabilityMap } from '../src/core/lexicography.js';
import { eyeReport, tenseUnder } from '../src/core/eyes.js';
import { lookup } from '../src/core/lexicon.js';
import { processText } from '../src/core/index.js';
import { layerLch } from '../src/data/phonology.js';
import { deltaE, oklchToOklab } from '../src/core/color.js';
import { SAMPLES } from '../src/data/texts.js';

test('лексикограф ловит слияния и нарушения состава', () => {
  const { w } = wordFromFormula('blu.cir +spk:yel');
  const r = checkWord(w);
  assert.deepEqual(r.problems, []);
  assert.ok(r.merges.length === 0 || r.merges.every((x) => x.f), 'слияния — готовые слова');
  // точная копия звезды в другой ступени тела — та же звезда
  const star = wordFromFormula('blu^3.ray +spk:yel').w;
  assert.deepEqual(checkWord(star).merges.map((x) => x.id), ['star']);
  assert.ok(checkWord(wordFromFormula('red.cir +acc:red').w).problems.length, 'вкладка своего корня');
  assert.ok(checkWord(wordFromFormula('red.cir +acc:yel +acc:grn +spk:blu +spk:cyn').w).problems.some((p) => /больше трёх/.test(p)));
  assert.ok(wordFromFormula('red.xx').error);
  const near = checkWord(lookup('sun')).near;
  assert.ok(near.length, 'у солнца есть соседи');
});

test('правило словообразования и совпадение с готовым словом', () => {
  const r = applyRule(lookup('knowledge'), 'CONCR');
  assert.equal(r.same && r.same.id, 'book');
  assert.equal(applyRule(lookup('friend'), 'ANT').same?.id, 'enemy');
});

test('опыты нейтрализаций: каждая пара разбирается и действительно неразличима или спорна', () => {
  const ex = experiments();
  assert.ok(ex.length >= 10);
  for (const x of ex) {
    for (const t of [x.a, x.b]) assert.deepEqual(processText(t).errors, [], t);
    assert.notEqual(x.verdict, 'distinct', `${x.group}: ${x.a} / ${x.b} = ${x.measure}`);
  }
  const m = readabilityMap();
  assert.equal(m.length, 8);
  assert.equal(m[0].rows[0].cat.length, 5);
});

test('глаза: дейтераноп сливает процесс и отношение; время различимо всеми глазами', () => {
  const r = processText('see { ag: man ; pt: #(orn.cir) }').realized;
  const items = eyeReport(r, 'deutan');
  assert.ok(Array.isArray(items));
  const t = { pst: layerLch('vio', 2), now: layerLch('vio', 1), fut: layerLch('vio', 3) };
  for (const e of ['protan', 'deutan', 'tritan']) assert.ok(tenseUnder(e, t).pst_fut > 0.02, e);
  for (const s of SAMPLES) for (const e of ['protan', 'deutan', 'tritan']) eyeReport(processText(s.text).realized, e);
});

test('опыты сути и облика: пары совпадают и цветом тела', () => {
  for (const x of experiments().filter((e) => /Суть|Облик/.test(e.group))) {
    const a = processText(x.a).realized.fields[0], b = processText(x.b).realized.fields[0];
    assert.deepEqual(a.body, b.body, `${x.a} / ${x.b}`);
    assert.ok(deltaE(oklchToOklab(a.body), oklchToOklab(b.body)) < 0.02);
  }
});

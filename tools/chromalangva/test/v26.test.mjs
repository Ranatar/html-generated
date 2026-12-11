import { test } from 'node:test';
import assert from 'node:assert/strict';
import { processText } from '../src/core/index.js';
import { ALL, lookup, key, validate, SCALES } from '../src/core/lexicon.js';
import { SANCTION_RING } from '../src/render/canvas/sheet.js';
import { SANCTIONS } from '../src/core/parse.js';

test('мера: пары противоположностей качеств свёрнуты в шкалы, сокращения — та же величина на мере 3 и 7', () => {
  assert.deepEqual(validate(), []);
  for (const w of ALL) if (w.body.root === 'yel' && !w.derived) assert.ok(!w.layers.some((l) => l.kind === 'spk' && l.tone === 'blk'), 'антоним-качество в словаре: ' + w.id);
  for (const [a, b, base] of [['small', 'big', 'size'], ['slow', 'quick', 'speed'], ['cold', 'hot', 'heat'], ['new', 'old', 'age'], ['dark', 'bright', 'light']]) {
    assert.equal(lookup(a).scaleOf, base); assert.equal(lookup(b).scaleOf, base);
    assert.equal(lookup(a).measure, 3); assert.equal(lookup(b).measure, 7);
    assert.notEqual(key(lookup(a)), key(lookup(b)));
    assert.equal(SCALES[base].length, 9);
  }
  const P = processText('fly { ag: bird { mod: size.m9 } ; mod: big }');
  assert.deepEqual([P.errors, P.problems], [[], []]);
  const sz = P.realized.fields.find((f) => f.word.id === 'size'), bg = P.realized.fields.find((f) => f.word.id === 'big');
  assert.equal(sz.measure, 9); assert.equal(bg.measure, 7);
  assert.match(P.interlinear, /исполинский/);
  assert.match(P.description, /линейка меры на 9 из 9/);
  assert.deepEqual(processText('see { ag: bird.m3 }').problems, ['мера у не-качества: bird']);
  // мера в сращении — своя у части: лёд = вода & холод (теплота на мере 3)
  const ice = processText('ice').realized.fields[0];
  assert.equal(ice.fused[0].measure, 3);
});

test('встречные основы: OUT и IN — ступень тела и стрелка; различает стрелка', () => {
  for (const [id, dir, step] of [['leave', 'out', 3], ['come', 'in', 2], ['take', 'in', 2], ['sell', 'out', 3], ['buy', 'in', 2], ['learn', 'in', 2]]) {
    const w = lookup(id);
    assert.equal(w.dir, dir, id); assert.equal(w.body.step, step, id);
  }
  assert.notEqual(key(lookup('sell')), key(lookup('buy')));
  assert.notEqual(key(lookup('go')), key(lookup('come')));
  assert.equal(lookup('school').dir, undefined, 'место учения — без стрелки');
  const P = processText('give+in.pst { ag: i ; pt: book }');
  assert.deepEqual(P.problems, []);
  assert.equal(P.realized.fields[0].dir, 'in');
  assert.match(P.gloss, /давать-К-СЕБЕ/);
  assert.match(P.description, /стрелка влево \(к себе\)/);
});

test('санкция: запись, глосс, обводка; одна на высказывание', () => {
  assert.deepEqual(Object.keys(SANCTION_RING).sort(), [...SANCTIONS].sort());
  for (const [src, canon, gl] of [['W1:axm be { ag: law }', 'W1:axm be { ag: law }', 'НЕСОМН·АКСИОМ'], [':thr grow.fut { ag: tree }', ':thr grow.fut { ag: tree }', 'ТЕОР'], ['?W2:alg go.fut { ag: you }', '?W2:alg go.fut { ag: you }', 'ВОПР·ВЕРОЯТНО·МНЕНИЕ']]) {
    const P = processText(src);
    assert.deepEqual([P.errors, P.problems], [[], []], src);
    assert.equal(P.canonical, canon);
    assert.ok(P.gloss.startsWith(gl), P.gloss);
  }
  const P = processText(':reb be.neg.hab { ag: law ; mod: true }');
  assert.equal(P.realized.operators[0].sanction, 'reb');
  assert.match(P.description, /перечёркнутой обводке/);
  assert.match(P.interlinear, /напротив, по факту/);
  assert.match(processText(':alg:thr go { ag: bird }').errors[0], /санкция у высказывания одна/);
  assert.match(processText(':xyz go { ag: bird }').errors[0], /неизвестная санкция/);
});

test('введение и подробности грамматики: все записи разбираются чисто, якоря спецификации собраны', async () => {
  const { INTRO } = await import('../src/data/intro.js');
  const G = await import('../src/data/grammar.js');
  const { SPEC_ANCHORS } = await import('../src/data/spec-anchors.js');
  const clean = (t) => { const P = processText(t); assert.deepEqual([P.errors, P.problems], [[], []], t); };
  for (const s of INTRO) {
    if (s.example) clean(s.example.text);
    for (const c of s.cases || []) for (const [t] of c.variants) clean(t);
  }
  // записи в обратных кавычках внутри подробностей — те, что похожи на поле или высказывание
  for (const sec of [...G.FIELD_PART, ...G.SENTENCE_PART]) for (const p of [sec.text, ...(sec.more || [])]) {
    for (const m of p.matchAll(/`([^`]+)`/g)) {
      const t = m[1];
      if (/^[a-z][a-z_]*([.+&{][^`]*)?$/.test(t) && /[.+{&]/.test(t)) clean(t);
    }
  }
  for (const k of ['Введение', '3.17', '3.18', '4.5', '5.1', '11']) assert.ok(SPEC_ANCHORS[k], 'нет якоря ' + k);
  for (const sec of [...G.FIELD_PART, ...G.SENTENCE_PART]) for (const r of sec.spec.match(/§[\d.]+/g)) assert.ok(SPEC_ANCHORS[r.slice(1)], 'нет якоря для ' + r + ' (' + sec.id + ')');
});

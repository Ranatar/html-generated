import { test } from 'node:test';
import assert from 'node:assert/strict';
import { processText } from '../src/core/index.js';
import { lookup, key, ALL } from '../src/core/lexicon.js';
import { deltaS, screenMetamer, tetraTable } from '../src/core/tetra.js';
import { bodyLch } from '../src/data/phonology.js';

const ok = (t) => { const P = processText(t); assert.deepEqual([P.errors, P.problems], [[], []], t); return P; };
const bad = (t, re) => { const P = processText(t); assert.ok([...P.errors, ...P.problems].some((m) => re.test(String(m.msg || m))), t + ' → ' + JSON.stringify(P.problems)); };

test('принадлежность: метки только у множества, доходят до поля', () => {
  const P = ok('fly { ag: bird.pl.aso }');
  assert.equal(P.realized.fields.find((f) => f.word.id === 'bird').aff, 'aso');
  bad('fly { ag: bird.aso }', /принадлежность без множества/);
  assert.match(P.interlinear, /по общей цели/);
  assert.match(P.description, /штрихами одного направления/);
});

test('контекст: вещь без знака, функция, символ, целое', () => {
  const P = ok('see { ag: i ; pt: house.sym } | see { ag: i ; pt: house.gst } | see { ag: i ; pt: house.exs }');
  const hs = P.realized.fields.filter((f) => f.word.id === 'house').map((f) => f.ctx);
  assert.deepEqual(hs, ['sym', 'gst', null]);
});

test('валентность: на связке агенса; prl и cpl требуют нескольких; с залогом не совмещается', () => {
  const P = ok('sing.prl { ag: bird.pl }');
  const l = P.realized.links.find((x) => x.role === 'ag');
  assert.equal(l.val, 'prl');
  ok('sing.imi { ag: bird }');
  bad('sing.prl { ag: bird }', /без нескольких/);
  bad('sing.prl.pass { ag: bird.pl }', /валентность и залог/);
  bad('sing { ag: bird.prl }', /валентность не у ядра/);
});

test('владение: роль pos даёт связку-охват', () => {
  const P = ok('see { ag: i ; pt: house.def { pos: man.def } }');
  const l = P.realized.links.find((x) => x.role === 'pos');
  assert.equal(l.type, 'embrace');
  assert.match(P.interlinear, /чей: человек/);
});

test('обозначение и версия: FML и CPT — новые слова со своими знаками', () => {
  for (const [a, b] of [['observe', 'see'], ['find', 'search'], ['master', 'learn']]) assert.notEqual(key(lookup(a)), key(lookup(b)));
  const P = ok('find.pf.pst { ag: i } | see+fml { ag: i }');
  const fs = P.realized.fields;
  assert.ok(fs.find((f) => f.word.id === 'find').cpt);
  assert.ok(fs.find((f) => f.word.id === 'see').fml);
});

test('без связки: ядро-не-процесс читается «есть», be — только «иметь место»', () => {
  assert.match(ok('true { ag: law }').interlinear, /^есть истинный/);
  assert.match(ok('animal.now { ag: fox }').interlinear, /^есть животное/);
  assert.doesNotMatch(ok('be.now { ag: law }').interlinear, /^есть/);
  bad('animal.pf { ag: fox }', /вид у не-процесса/);
});

test('тонкие метки чувства: все пурпурные и различимы', () => {
  const mags = ALL.filter((w) => w.body.root === 'mag' && !w.derived);
  assert.ok(mags.length >= 19);
  assert.equal(new Set(mags.map(key)).size, mags.length);
  ok('go.pf.pst { ag: friend.def } ‹regret›');
});

test('тетрахромат: на экране не различает больше, метамеры экрана — различает', () => {
  const a = bodyLch('blu', 1, 'neu', 're'), b = bodyLch('vio', 1, 'neu', 're');
  const tri = deltaS(a, b, 'tri'), tetra = deltaS(a, b, 'tetra');
  assert.ok(Math.abs(tetra / tri - 1) < 0.15);
  assert.equal(deltaS(a, a, 'tetra'), 0);
  const m = screenMetamer(580);
  assert.ok(m.tri < 1e-6 && m.tetra > 1);
  assert.equal(tetraTable().length, 9);
});

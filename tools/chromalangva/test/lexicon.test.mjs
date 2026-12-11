import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL, lookup, validate, canon, specMerges, RULES, evalExpr } from '../src/core/lexicon.js';

test('словарь: 148 статей, проверка чиста', () => {
  assert.equal(ALL.length, 148);
  assert.deepEqual(validate(), []);
});

test('правила словообразования', () => {
  assert.equal(canon(lookup('teacher')), 'blu^3.col +acc:red +acc:cyn');
  assert.equal(canon(lookup('knife')), 'blu.ang +acc:orn +acc:red');
  assert.equal(canon(lookup('book')), 'blu.rct +acc:yel +acc:cyn +rim:drk');
  assert.equal(lookup('walking').row, 'abs');
  assert.equal(canon(lookup('enemy')), 'blu^3.col +acc:mag +spk:blk');
  assert.equal(canon(RULES.DIM(evalExpr('house'))), 'grn.rct +rim:lgt');
  assert.equal(canon(lookup('less')), 'orn^3.col +acc:yel +spk:blk');
  assert.equal(canon(lookup('never')), 'vio.cir +bnd:vio^2>vio^3 +spk:blk');
});

test('сращения', () => {
  const ice = lookup('ice');
  assert.equal(ice.fused.length, 1);
  assert.match(canon(ice), /&/);
});

test('ступень тела не различает, фиолетовая ступень слоя — различает', () => {
  assert.notEqual(canon(lookup('yesterday')), canon(lookup('tomorrow')));
  const keys = new Set(ALL.map((w) => canon(w).replace(/(blu|red|yel|grn|cyn|orn|mag)\^[23]/g, '$1')));
  assert.ok(keys.size > 100);
});

test('слияния спецификации: суть и облик', () => {
  const { cte, csv } = specMerges();
  const has = (groups, a, b) => groups.some((g) => g.some((w) => w.id === a) && g.some((w) => w.id === b));
  assert.ok(has(cte, 'think', 'see'), 'в сути думать = видеть');
  assert.ok(has(csv, 'go', 'fly'), 'в облике идти = лететь');
  assert.ok(!has(cte, 'think', 'speak'));
});

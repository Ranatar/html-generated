import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { processText, parse, serialize, check, lookup, gloss, describe, realize, interlinear } from '../src/core/index.js';
import { SAMPLES } from '../src/data/texts.js';
import { ALL } from '../src/core/lexicon.js';
import { TAGS, ROLES, GRADES } from '../src/core/parse.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

test('образцы §9 разбираются и проходят проверку', () => {
  assert.equal(SAMPLES.length, 37);
  for (const s of SAMPLES) {
    const r = processText(s.text);
    assert.deepEqual(r.errors, [], s.id);
    assert.deepEqual(r.problems, [], s.id);
  }
});

test('глоссы образцов', () => {
  const g = (id) => processText(SAMPLES.find((s) => s.id === id).text).gloss;
  assert.equal(g('ex1'), 'лететь-ИПФ-НАСТ {АГ: птица}');
  assert.equal(g('ex4'), 'думать-ИПФ-ПРОШ {АГ: я; ПАЦ: ты; ОБСТ: вчера}');
  assert.equal(g('ex6'), 'бежать-ИПФ-НАСТ {АГ: я} ‹потому.что› бояться-ИПФ-НАСТ {АГ: я}');
  assert.equal(g('ex17a'), 'ВОПР·ВЕРОЯТНО идти-БУД {АГ: ты}');
  assert.equal(g('ex17b'), 'ПОВЕЛ·ОТРИЦ бояться {АГ: ты}');
  assert.equal(g('ex20'), 'жить-ИПФ-ПРОШ {АГ: ‹Витгенштейн›ЛИЦО; ОБСТ[в]: ‹Вена›МЕСТО}');
  assert.equal(g('ex21'), 'строить-ПФ-ПРОШ {АГ: человек-ОПРЕД; ПАЦ: дом-здание&[из]камень-ОПРЕД}');
  assert.equal(g('ex22'), 'говорить-ПФ-ПРОШ {АГ: человек-ОПРЕД; ПАЦ: РЕЧЬ(лететь-ИПФ-НАСТ {АГ: птица})}');
  assert.equal(g('ex24a'), 'огонь-ИПФ-КОЛЕБ-ПРОШ {АГ: звезда-ОПРЕД}');
  assert.equal(g('ex25a'), 'большой-НАСТ {АГ: птица; ОБСТ[больше.чем]: рыба}');
  assert.equal(g('ex26b'), 'бежать-ХАБ-НАСТ {АГ: животное-МН-ОБОБЩ {ОПР: ПРИМЕР(лиса-МН)}}');
});

test('образцы спецификации согласованы с ядром', () => {
  execFileSync(process.execPath, [path.join(root, 'dev/spec/sync-examples.mjs'), '--check'], { stdio: 'pipe' });
});

test('отрицательные случаи отвергаются', () => {
  const bad = [
    'fly.ipf { ag: bird.ipf }', 'fly { ag: bird.pst }', 'big.p1', 'fly { xx: bird }', 'fly { ag: bird ',
    'see { circ[bird]: forest }', 'fly.ipf.ipf', 'see { pt: tree.apart }', 'fly.ipf.cte', 'love.rcp { ag: friend }',
    'fly { ag: bird } ‹big›', 'see { pt: house&[bird]stone }', 'W2 ? fly', 'live { ag: "X"@city }', 'flyy { ag: bird }',
    'fly { ag: bird.iter }', 'fly.punc.cte', 'speak { pt: @say fly }', 'speak { pt: @shout(fly) }', 'fly.iter.iter',
  ];
  for (const s of bad) {
    const r = processText(s);
    assert.ok(r.errors.length + r.problems.length > 0, 'пропущено: ' + s);
  }
});

test('реализация: цвета тела и слоёв, время, отрицание', () => {
  const r = realize(parse('see.now.neg { ag: i ; pt: star.pl }'));
  const core = r.fields[0];
  assert.equal(core.category, 'red');
  assert.equal(core.tense.step, 1);
  assert.equal(core.negHalo, true);
  assert.equal(core.body.length, 3);
  const star = r.fields.find((f) => f.word && f.word.id === 'star');
  assert.equal(star.num, 'pl'); assert.equal(star.sep, 'apart'); assert.equal(star.sim, 'same');
  assert.equal(r.links.length, 2);
});

test('замечания: ирреалис, суть, ненастроенный лист', () => {
  const ids = (s) => processText(s).notes.map((n) => n.level);
  assert.ok(ids('fly.irr { ag: bird }').includes('unreadable'));
  assert.ok(ids('hear { pt: song.csv }').includes('unreadable'));
  assert.ok(ids('see.cte { ag: man }').includes('unreadable'), 'в сути видеть = думать');
  assert.ok(ids('fly.opt { ag: bird }').includes('disputed'));
  assert.ok(!processText('⟦tune⟧ fly.opt { ag: bird }').notes.some((n) => /регистрово/.test(n.text)));
});

// ── Круговой тест: случайные тексты → запись → разбор → запись ──
import { rng, randomText } from './random.mjs';

test('круговой тест: 500 случайных текстов', () => {
  const r = rng(20261211);
  for (let i = 0; i < 500; i++) {
    const src = randomText(r);
    let t1;
    try { t1 = parse(src); } catch (e) { assert.fail(`не разобрано (${i}): ${src}\n${e.message}`); }
    const c1 = serialize(t1);
    const c2 = serialize(parse(c1));
    assert.equal(c2, c1, 'запись не устойчива: ' + src);
    const g = gloss(t1, lookup);
    const d = describe(realize(t1));
    const il = interlinear(t1, lookup);
    for (const [name, s] of [['глосс', g], ['опись', d], ['подстрочник', il]]) assert.ok(!/undefined|NaN|\?\?/.test(s), `${name} (${i}): ${s}`);
    check(t1, lookup);
  }
});

test('формула в записи: в скобках, теги после неё', () => {
  const r = processText('#(red.cir +acc:yel).pf.pst');
  assert.deepEqual(r.errors, []);
  assert.equal(r.canonical, '#(red.cir +acc:yel).pf.pst');
  assert.equal(r.realized.fields[0].aspect, 'pf');
  assert.ok(processText('#(red.xx)').errors[0].startsWith('формула'));
  assert.ok(processText('#red.cir').errors.length);
});

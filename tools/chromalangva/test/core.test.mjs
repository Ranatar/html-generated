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
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];

function randomText(r) {
  const words = ALL.filter((w) => !(w.fused && w.fused.length)).map((w) => w.id);
  const verbs = ALL.filter((w) => w.body.root === 'red').map((w) => w.id);
  const nouns = ALL.filter((w) => w.body.root === 'blu').map((w) => w.id);
  const rels = ALL.filter((w) => w.body.root === 'orn').map((w) => w.id);
  const mags = ALL.filter((w) => w.body.root === 'mag').map((w) => w.id);
  const tagsFor = (core) => {
    const cats = ['num', 'def', 'row', 'mod', 'evid', 'spec', 'ext'].concat(core ? ['aspect', 'phase', 'tense', 'neg'] : []);
    let s = '';
    const chosen = {};
    for (const c of cats) if (r() < 0.3) chosen[c] = pick(r, TAGS[c]);
    if (chosen.num && chosen.num !== 'sg') { if (r() < 0.5) chosen.sep = pick(r, TAGS.sep); if (r() < 0.5) chosen.sim = pick(r, TAGS.sim); }
    for (const c of ['num', 'sep', 'sim', 'def', 'person', 'row', 'spec', 'aspect', 'phase', 'ext', 'mod', 'tense', 'evid', 'neg', 'voice']) if (chosen[c]) s += '.' + chosen[c];
    return s;
  };
  const item = (depth) => {
    const k = r();
    if (k < 0.08) return `"Имя${Math.floor(r() * 9)}"@${pick(r, ['being', 'thing', 'place'])}`;
    if (k < 0.12) return '=' + pick(r, ['red', 'orn', 'yel', 'grn', 'cyn', 'blu', 'vio', 'mag']);
    if (k < 0.18) return pick(r, nouns) + '&' + (r() < 0.5 ? `[${pick(r, rels)}]` : '') + pick(r, nouns);
    if (k < 0.24 && depth < 2) return '@' + (r() < 0.4 ? pick(r, ['say', 'think', 'aside', 'eg']) : '') + '(' + clause(depth + 1) + ')';
    if (k < 0.28) return pick(r, ['i', 'you', 'we', 'wex']);
    if (k < 0.31) return String(Math.floor(r() * (r() < 0.7 ? 100 : 1000000)));
    return pick(r, words) + (r() < 0.1 ? '+' + pick(r, ['abstr', 'dim', 'ant']) : '') + tagsFor(false) + (depth < 2 && r() < 0.2 ? deps(depth + 1) : '');
  };
  const deps = (depth) => {
    const n = 1 + Math.floor(r() * 3);
    const list = [];
    for (let i = 0; i < n; i++) {
      const it = item(depth);
      const link = !it.startsWith('@') && r() < 0.1 ? '…' : '';
      list.push(pick(r, ROLES) + (r() < 0.2 ? `[${pick(r, rels)}]` : '') + ': ' + link + it);
    }
    return ' { ' + list.join(' ; ') + ' }';
  };
  const op = () => (r() < 0.5 ? pick(r, ['?', '!', '§', '!!']) + (r() < 0.5 ? pick(r, GRADES.filter((g) => g !== 'G1')) : '') : pick(r, GRADES));
  const clause = (depth) => (depth === 0 && r() < 0.2 ? op() + ' ' : '') + (r() < 0.1 ? `(${pick(r, verbs)} ~ ${pick(r, verbs)})` + tagsFor(true) : pick(r, verbs) + tagsFor(true)) + (r() < 0.8 ? deps(depth) : '');
  const line = () => clause(0) + (r() < 0.2 ? ' | ' + clause(0) : '') + (r() < 0.15 ? ` ‹${pick(r, mags)}›` : '');
  const n = 1 + Math.floor(r() * 3);
  let t = r() < 0.2 ? '⟦tune⟧\n' : '';
  for (let i = 0; i < n; i++) t += (i ? (r() < 0.5 ? '\n/\n' : `\n⟨${pick(r, rels)}⟩\n`) : '') + line();
  return t;
}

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

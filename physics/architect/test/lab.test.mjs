// Внутренние проверки R3: язык законов, состав, опыт «Двойники».
import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../src/observation/rules.js';
import { compose } from '../src/laws/compose.js';
import { lawsOf, MODULES } from '../src/laws/modules.js';
import { METRICS } from '../src/history/recorder.js';
import { PROFILES, PARAMS, defaultsOf } from '../src/laws/params.js';
import { WORLD_KEYS, worldDef } from '../src/observation/ontologies.js';
import { createLab, ACTIONS, projectLab, labFile, readLab, BLIND } from '../src/observation/lab.js';
import { TWINS } from '../src/observation/automata.js';

const lab = (a, b, more = {}) => {
  const r = createLab({ a, b, ...more });
  assert.ok(r.lab, JSON.stringify(r.diagnostics));
  return r.lab;
};
const doing = (l, ...list) =>
  list.reduce((x, k) => {
    const r = k === 'R' ? ACTIONS.restart(x) : ACTIONS.act(x, { action: k });
    assert.deepEqual(r.diagnostics, []);
    return r.lab;
  }, l);
test('все пресеты собираются; A, B и C из §10.2 совпадают с таблицей', () => {
  for (const k of WORLD_KEYS) assert.deepEqual(compile(worldDef(k)).diagnostics, [], k);
  for (const [k, t] of [
    ['materialism.plain', 'A'],
    ['dualism.epiphenomenal', 'B'],
    ['dualism.interactive', 'C'],
  ]) {
    const w = compile(worldDef(k)).world;
    let a = w.init,
      b = TWINS[t].init;
    for (const u of [1, 0, 1, 1, 0, 0, 1]) {
      a = w.next(a, u);
      b = TWINS[t].next(b, u);
      const { e, ...seen } = a;
      assert.deepEqual(seen, b, k);
    }
  } // e — внешний счёт, в таблице плана его нет
});
test('T24 два писателя, цикл без задержки, размерности: ошибка до старта с путём и способом исправления', () => {
  const vars = [
    { id: 'x', size: 2, init: 0, open: true },
    { id: 'm', size: 2, init: 0 },
    { id: 'n', size: 5, init: 0 },
  ];
  for (const [rules, code, path] of [
    [["x' = u", "x' = x"], 'module.writers', /rules\[1\].*x/],
    [["x' = m'", "m' = x'"], 'module.cycle', /rules\[\d\].*[xm]/],
    [["x' = x'"], 'module.cycle', /rules\[0\]/],
    [["x' = n"], 'module.units', /rules\[0\]/],
  ]) {
    const r = compile({ vars, rules });
    assert.equal(r.world, null);
    const d = r.diagnostics.find(q => q.code === code);
    assert.ok(d, `${rules}: ${JSON.stringify(r.diagnostics)}`);
    assert.match(d.path, path);
    assert.ok(d.fix);
  }
  assert.ok(compile({ vars, rules: ["x' = m'", "m' = x"] }).world);
  const r = compose([
    { id: 'a', writes: { f: 'L' } },
    { id: 'b', writes: { f: 'M' }, requires: ['нет'] },
    { id: 'c', reads: { f: 'K' }, conflicts: ['a'] },
  ]);
  assert.deepEqual(
    new Set(r.diagnostics.map(d => d.code)),
    new Set(['module.requires', 'module.conflict', 'module.writers', 'module.units'])
  );
});
test('законы всех профилей совместимы; у каждого параметра есть закон-владелец, у величин — метрика', () => {
  for (const p of Object.keys(PROFILES))
    for (const all of [false, true]) {
      const params = defaultsOf(p);
      if (all)
        for (const [k, v] of [
          ['evolution', 'on'],
          ['climate', 'on'],
          ['structure', 'on'],
          ['noiseSigma', 1],
        ])
          if (k in params) params[k] = v;
      assert.ok(lawsOf({ profile: p, params }).ok, p);
    }
  const owned = new Set(MODULES.flatMap(m => m.parameters)),
    flags = ['evolution', 'climate', 'structure', 'expansion'];
  assert.deepEqual(
    Object.keys(PARAMS).filter(k => !owned.has(k) && !flags.includes(k)),
    []
  );
  for (const m of MODULES) for (const o of m.observables) assert.ok(METRICS[o], `${m.id}: ${o}`);
});
test('T23 миры A и B: проекция исследователя совпадает при любом протоколе, в отказах и в выгрузке', () => {
  const pair = k => lab(k, 'materialism.plain');
  for (let code = 0; code < 64; code++) {
    const u = Array.from({ length: 6 }, (_, i) => (code >> i) & 1),
      view = k => {
        const l = doing(pair(k), ...u.slice(0, 3), 'R', ...u.slice(3));
        return JSON.stringify([
          projectLab(l),
          labFile(l, ''),
          ACTIONS.probe(l).diagnostics,
          ACTIONS.sensor(l).diagnostics,
          ACTIONS.claim(l, { claim: 'distinguished' }).diagnostics,
        ]);
      };
    assert.equal(view('materialism.plain'), view('dualism.epiphenomenal'));
  }
  const s = JSON.stringify(projectLab(doing(pair('dualism.epiphenomenal'), 1)));
  for (const word of ['переживание', 'Дуализм', '"m"', 'ontology', 'rules']) assert.ok(!s.includes(word), word);
});
test('выводы: контрпример, сертификат, слабый вывод и ошибка', () => {
  const ab = doing(lab('materialism.plain', 'dualism.epiphenomenal'), 1, 0, 1, 1),
    ac = doing(lab('materialism.plain', 'dualism.interactive'), 1);
  const say = (l, claim) => ACTIONS.claim(l, { claim }).lab.claim;
  assert.deepEqual([say(ab, 'equivalent').right, say(ab, 'equivalent').truth], [true, 'equivalent']);
  assert.equal(say(ab, 'same').right, true);
  assert.equal(say(ab, 'unknown').right, false);
  assert.equal(say(ac, 'distinguished').right, true);
  assert.deepEqual(say(ac, 'distinguished').shortest, [0]);
  assert.equal(say(ac, 'equivalent').right, false);
  assert.equal(say(ac, 'same').right, false);
  assert.equal(ACTIONS.claim(ab, { claim: 'distinguished' }).diagnostics[0].code, 'lab.noproof');
});
test('датчик — новая ветвь с другим законом, и по нему миры различимы', () => {
  const l = ACTIONS.claim(doing(lab('materialism.plain', 'dualism.epiphenomenal'), 1), { claim: 'equivalent' }).lab,
    s = ACTIONS.sensor(l).lab;
  assert.ok(s.sensor && s.runs.length === 1 && !s.claim);
  assert.ok(s.defs.every(d => d.rules.length > 1));
  assert.equal(projectLab(doing(s, 0)).runs[0].split, 1);
  const p = ACTIONS.probe(l).lab;
  assert.deepEqual(projectLab(p).runs[0].rows[0].hidden, [{}, { m: 1 }]);
  assert.match(p.log[0], /расширен/);
});
test('уничтожение носителя прекращает процесс, восстановление даёт потомка', () => {
  const w = compile(worldDef('materialism.record')).world,
    go = (...a) => a.reduce((s, k) => w.next(s, k), w.init);
  assert.deepEqual(go(1, 2, 3, 1, 4), { x: 1, alive: 1, k: 1, saved: 1, n: 2 });
  assert.equal(go(1, 3, 4).alive, 0);
  assert.equal(go(1, 2, 3, 4, 3, 4).n, 3);
});
test('слепой выбор воспроизводим и перебирает все пары; файл опыта читается, подделка вывода — нет', () => {
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    const l = createLab({ blind: true, seed: 's' + i }).lab;
    seen.add(
      l.defs
        .map(d => d.key)
        .sort()
        .join()
    );
  }
  assert.equal(seen.size, BLIND.length);
  const l = ACTIONS.claim(doing(lab('materialism.plain', 'dualism.interactive'), 1, 'R', 0), {
      claim: 'distinguished',
    }).lab,
    f = JSON.parse(JSON.stringify(labFile(l, 'x'))),
    r = readLab(f);
  assert.ok(r.lab, JSON.stringify(r.diagnostics));
  assert.deepEqual(projectLab(r.lab), projectLab(l));
  assert.equal(readLab({ ...f, lab: { ...f.lab, role: 'author' } }).diagnostics[0].code, 'file.hash');
});

// Независимая проверка R3: наблюдение и различимость (§10, T22, T23).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLab, projectLab, labFile, readLab, ACTIONS } from '../src/observation/lab.js';
import { compareWorlds, trace } from '../src/observation/automata.js';
import { compile } from '../src/observation/rules.js';
import { worldDef, WORLD_KEYS } from '../src/observation/ontologies.js';
import { createHost } from '../src/runtime/host.js';
import { seal, clone } from './spec-kit.mjs';

const A = 'materialism.plain',
  B = 'dualism.epiphenomenal',
  C = 'dualism.interactive',
  PAR = 'dualism.parallel';
const CHAIN = 'information.chain',
  HUB = 'information.hub',
  BUDGET = 'information.budget';
// Миры, записанные заново по §10.2 и текстам паспортов: [начало, шаг, что видно]
const OWN = {
  [A]: [[0], ([x], u) => [x ^ u]],
  [B]: [[0, 1], ([x, m], u) => [x ^ u, m ^ x]],
  [C]: [[0, 1], ([x, m], u) => [x ^ u ^ m, m ^ x]],
  [PAR]: [[0, 0], ([x, m], u) => [x ^ u, 1 - m]],
  [CHAIN]: [[0, 0, 0, 0], ([x, a, b, c], u) => [c, u, a, b]],
  [HUB]: [[0, 0], ([x, a], u) => [a, u]],
};
function shortest(ka, kb) {
  const [ia, fa] = OWN[ka],
    [ib, fb] = OWN[kb],
    seen = new Set(),
    queue = [[ia, ib, []]];
  while (queue.length) {
    const [a, b, path] = queue.shift(),
      key = `${a}|${b}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (a[0] !== b[0]) return { path, pairs: null };
    for (const u of [0, 1]) queue.push([fa(a, u), fb(b, u), [...path, u]]);
  }
  return { path: null, pairs: seen.size };
}
const lab = (a, b, o = {}) => {
  const r = createLab({ a, b, role: 'explorer', blind: false, seed: 's', ...o });
  assert.ok(r.lab, JSON.stringify(r.diagnostics));
  return r.lab;
};
const act = (l, list) =>
  list.reduce((q, action) => {
    const r = ACTIONS.act(q, { action });
    assert.deepEqual(r.diagnostics, []);
    return r.lab;
  }, l);
const world = key => compile(worldDef(key)).world;
const view = l => JSON.stringify(projectLab(l));
const file = l => JSON.stringify(labFile(l, 'дата'));

test('T22 таблица §10.2 через пресеты и через лабораторию', () => {
  const u = [1, 0, 1, 1],
    want = {
      [A]: [[0, 1, 1, 0, 1]],
      [B]: [[0, 1, 1, 0, 1], [1, 1, 0, 1, 1]],
      [C]: [[0, 0, 1, 1, 0], [1, 1, 1, 0, 1]],
    };
  for (const [key, [xs, ms]] of Object.entries(want)) {
    const w = world(key);
    let s = w.init;
    const seen = [s];
    for (const a of u) {
      s = w.next(s, a);
      seen.push(s);
    }
    assert.deepEqual(
      seen.map(q => q.x),
      xs,
      key
    );
    if (ms)
      assert.deepEqual(
        seen.map(q => q.m),
        ms,
        key
      );
    else assert.ok(!('m' in s));
  }
  const rows = projectLab(act(lab(A, C), u)).runs[0].rows;
  assert.deepEqual(
    rows.map(r => r.seen.map(s => s.x)),
    [[0, 0], [1, 0], [1, 1], [0, 1], [1, 0]]
  );
  assert.deepEqual(
    rows.map(r => r.action),
    [null, 1, 0, 1, 1]
  );
});

test('T22 обход пар: A/B — инвариант, A/C — действие длины 1, остальные — как у своего обхода', () => {
  for (const a of Object.keys(OWN))
    for (const b of Object.keys(OWN)) {
      const own = shortest(a, b),
        r = compareWorlds(world(a), world(b), { actions: [0, 1] });
      assert.equal(r.verdict, own.path ? 'distinguished' : 'equivalent', `${a} / ${b}`);
      if (own.path) assert.equal(r.actions.length, own.path.length, `${a} / ${b}: ${r.actions}`);
      const l = ACTIONS.claim(lab(a, b), { claim: 'equivalent' }).lab,
        c = projectLab(l).claim;
      assert.equal(c.truth, own.path ? 'distinguished' : 'equivalent');
      assert.equal(c.right, !own.path, `${a} / ${b}`);
      if (!own.path && a !== C && b !== C) assert.equal(c.pairs, own.pairs, `${a} / ${b}: число пар`);
    }
  assert.equal(shortest(A, C).path.length, 1);
  assert.equal(shortest(A, B).path, null);
});

test('T22 длинная случайная последовательность: A и B совпадают по x, C расходится', () => {
  const u = Array.from({ length: 200 }, (_, i) => ((i * i * 7 + i) % 5) % 2),
    pick = w => trace(w, u).map(r => JSON.stringify(r));
  assert.ok(pick(world(A)).length);
  const split = (a, b) => projectLab(act(lab(a, b), u)).runs[0].split;
  assert.equal(split(A, B), null);
  assert.equal(split(B, PAR), null);
  assert.equal(split(A, C), 1);
});

test('§10.3 правильность выводов: сверка со своим решением', () => {
  const claim = (a, b, list, c) => {
    const r = ACTIONS.claim(act(lab(a, b), list), { claim: c });
    return r.diagnostics.length ? 'отказ' : projectLab(r.lab).claim.right;
  };
  const table = [
    [A, C, [1], 'distinguished', true],
    [A, C, [1], 'equivalent', false],
    [A, C, [1], 'same', false],
    [A, B, [1, 0, 1, 1], 'equivalent', true],
    [A, B, [1, 0, 1, 1], 'same', true],
    [A, B, [1], 'distinguished', 'отказ'],
    [CHAIN, HUB, [1], 'same', true],
    [CHAIN, HUB, [1], 'equivalent', false],
    [CHAIN, HUB, [1], 'distinguished', 'отказ'],
    [CHAIN, HUB, [1, 0], 'distinguished', true],
    [CHAIN, CHAIN, [1, 1, 1, 1, 1], 'equivalent', true],
  ];
  for (const [a, b, list, c, want] of table) assert.equal(claim(a, b, list, c), want, `${a} / ${b} [${list}] «${c}»`);
});

test('§10.3 без единого опыта «недостаточно данных» — верный вывод', () => {
  for (const [a, b] of [[A, B], [A, C]]) {
    const c = projectLab(ACTIONS.claim(lab(a, b), { claim: 'unknown' }).lab).claim;
    assert.equal(c.right, true, `${a} / ${b}: при пустом протоколе «unknown» засчитан ошибкой`);
  }
});

test('T23 при одинаковых показаниях проекция и файл протокола совпадают побайтно', () => {
  const pairs = [[A, B], [A, PAR], [B, PAR], [B, B], [A, A], [PAR, A]];
  for (const list of [[], [0], [1, 0, 1, 1], [1, 1, 1, 0, 0, 1]]) {
    const labs = pairs.map(([a, b]) => {
      let l = act(lab(a, b), list);
      l = ACTIONS.restart(l).lab;
      return act(l, [1]);
    });
    for (const l of labs) {
      assert.equal(view(l), view(labs[0]));
      assert.equal(file(l), file(labs[0]));
    }
  }
});

test('T23 до вывода нет ни имён, ни текстов, ни значений скрытого — для всех пресетов', () => {
  for (const a of WORLD_KEYS)
    for (const b of WORLD_KEYS) {
      const made = createLab({ a, b, role: 'explorer', blind: false, seed: 's' });
      if (!made.lab) continue;
      let l = made.lab;
      const n = projectLab(l).actions.length;
      for (let i = 0; i < 6; i++) l = ACTIONS.act(l, { action: i % n }).lab;
      const defs = [worldDef(a), worldDef(b)];
      for (const s of [view(l), file(l)].map(q => q.replace(/"k":\d+,/g, ''))) {
        // «k» — номер такта в строке протокола
        for (const d of defs) {
          for (const t of [d.key, d.ontology, d.text, d.label, ...d.rules])
            assert.ok(!s.includes(JSON.stringify(t).slice(1, -1)), `${a} / ${b}: видно «${t}»`);
          for (const v of d.vars.filter(q => !q.open)) {
            assert.ok(!s.includes(`"${v.id}"`), `скрытая ${v.id}`);
            assert.ok(!s.includes(v.label), `скрытая ${v.label}`);
          }
        }
        assert.ok(!s.includes('seed') && !s.includes('pairs'));
      }
    }
});

test('T23 отказы одинаковы у миров с равными показаниями', () => {
  const tries = [
    l => ACTIONS.probe(l, {}),
    l => ACTIONS.sensor(l, {}),
    l => ACTIONS.act(l, { action: 9 }),
    l => ACTIONS.act(l, {}),
    l => ACTIONS.claim(l, { claim: 'distinguished' }),
    l => ACTIONS.claim(l, { claim: 'иное' }),
    l => ACTIONS.claim(l, {}),
  ];
  for (const list of [[], [1, 0, 1]])
    for (const [i, f] of tries.entries()) {
      const got = [
        [A, B], [A, PAR], [A, A], [B, B],
      ].map(([a, b]) => JSON.stringify(f(act(lab(a, b), list)).diagnostics));
      assert.ok(JSON.parse(got[0]).length, `попытка ${i} не отклонена`);
      for (const g of got) assert.equal(g, got[0], `попытка ${i}`);
    }
});

test('T23 слепой режим: при одинаковых показаниях проекция не выдаёт, какая пара выбрана', () => {
  const kinds = new Map();
  for (let i = 0; i < 80; i++) {
    const r = createLab({ blind: true, role: 'explorer', seed: `слепой ${i}` });
    assert.ok(r.lab);
    const key = r.lab.defs.map(d => d.key).join(' / ');
    for (const list of [[], [0, 0, 0]]) {
      const l = act(r.lab, list),
        rows = JSON.stringify(projectLab(l).runs.map(q => q.rows.map(s => s.seen)));
      for (const s of [view(l), JSON.stringify({ ...labFile(l, 'д'), contentHash: 0 })]) {
        const slot = `${list}|${s.startsWith('{"format') ? 'файл' : 'проекция'}|${rows}`;
        if (!kinds.has(slot)) kinds.set(slot, new Map());
        const m = kinds.get(slot);
        m.set(s, [...new Set([...(m.get(s) ?? []), key])]);
      }
    }
  }
  const leaks = [...kinds]
    .filter(([, m]) => m.size > 1)
    .map(
      ([slot, m]) =>
        `${slot.split('|').slice(0, 2)}: ${[...m.values()].map(v => v.length).join(' и ')} пар различимы без опыта`
    );
  assert.deepEqual(leaks, []);
});

test('T23 слепой режим: порядок миров случаен, то же зерно — та же пара', () => {
  const get = s =>
      createLab({ blind: true, role: 'explorer', seed: s })
        .lab.defs.map(d => d.key)
        .join(' / '),
    all = Array.from({ length: 120 }, (_, i) => get(`${i}`));
  assert.equal(get('7'), get('7'));
  assert.ok(new Set(all).size >= 10);
  assert.ok(all.some(k => k === `${A} / ${B}`) && all.some(k => k === `${B} / ${A}`));
});

test('T23 раскрытие и расширение протокола записываются, вывод закрывает опыт', () => {
  const d = ACTIONS.disclose(lab(A, B)).lab;
  assert.equal(projectLab(d).disclosed, true);
  assert.ok(projectLab(d).log.length);
  assert.ok(labFile(d, 'д'));
  const p = ACTIONS.probe(lab(A, B, { role: 'author' }), {}).lab,
    row = projectLab(act(p, [1, 0])).runs[0].rows;
  assert.deepEqual(
    row.map(r => r.hidden),
    [
      [{}, { m: 1 }],
      [{}, { m: 1 }],
      [{}, { m: 0 }],
    ]
  );
  assert.ok(projectLab(p).log.some(s => /расшир/i.test(s)));
  const c = ACTIONS.claim(act(lab(A, C), [1]), { claim: 'distinguished' }).lab;
  assert.ok(ACTIONS.act(c, { action: 1 }).diagnostics.length);
  assert.ok(ACTIONS.claim(c, { claim: 'same' }).diagnostics.length, 'вывод можно переписать');
});

test('§10.2 датчик — новая ветвь: прежний опыт не изменён, правило x прежнее, A и B становятся различимы', () => {
  const l = act(lab(A, B, { role: 'author' }), [1, 0]),
    before = JSON.stringify(l),
    s = ACTIONS.sensor(l, {}).lab;
  assert.equal(JSON.stringify(l), before);
  const q = projectLab(act(s, [1, 0, 1, 1]));
  assert.deepEqual(
    q.runs.at(-1).rows.map(r => r.seen.map(v => v.x)),
    [[0, 0], [1, 1], [1, 1], [0, 0], [1, 1]]
  );
  assert.notEqual(q.runs.at(-1).split, null);
  assert.ok(q.log.length);
});

test('§14 файл опыта: полный читается и продолжается, протокол без миров не продолжается, порча отклоняется', () => {
  const l = ACTIONS.disclose(act(lab(A, B), [1, 0, 1])).lab,
    f = clone(labFile(l, 'д')),
    r = readLab(f);
  assert.ok(r.lab, JSON.stringify(r.diagnostics));
  assert.equal(view(r.lab), view(l));
  assert.equal(view(act(r.lab, [1, 1])), view(act(l, [1, 1])));
  assert.equal(readLab(clone(labFile(lab(A, B), 'д'))).lab, null);
  const failed = [],
    junk = [null, 5, 'x', [], {}, -1, true, { a: 1 }, [[9]], [null]],
    skip = new Set(['createdAt', 'engineVersion']);
  const walk = (o, path = []) =>
    o && typeof o === 'object'
      ? Object.entries(o).flatMap(([k, v]) => [[...path, k], ...(path.length < 3 ? walk(v, [...path, k]) : [])])
      : [];
  for (const path of walk(f)) {
    if (skip.has(path[0]) || path[0] === 'contentHash') continue;
    for (const v of junk) {
      const g = clone(f);
      let o = g;
      for (const k of path.slice(0, -1)) o = o[k];
      o[path.at(-1)] = v;
      let q;
      try {
        q = readLab(seal(g));
        if (q.lab) {
          view(q.lab);
          ACTIONS.act(q.lab, { action: 1 });
          ACTIONS.claim(q.lab, { claim: 'same' });
          file(q.lab);
        }
      } catch (e) {
        failed.push(`${path.join('.')} = ${JSON.stringify(v)}: ${e.message}`);
      }
    }
  }
  for (const g of [null, 5, 'x', [], {}])
    try {
      assert.ok(!readLab(g).lab);
    } catch (e) {
      failed.push(`${JSON.stringify(g)}: ${e.message}`);
    }
  const t = clone(f);
  t.runs = [[0]];
  assert.equal(readLab(t).lab, null, 'сумма не сверена');
  assert.deepEqual(failed.slice(0, 15), [], `${failed.length} исключений`);
});

test('§10 createLab: враждебные настройки — отказ без исключений', () => {
  const failed = [];
  for (const c of [
    undefined,
    null,
    5,
    {},
    { a: A },
    { a: A, b: '__proto__' },
    { a: 'constructor.name', b: A },
    { a: A, b: B, role: 'бог' },
    { a: 5, b: {} },
    { a: A, b: B, role: 'explorer', seed: { x: 1 } },
    { a: '', b: '' },
  ]) {
    let r;
    try {
      r = createLab(c);
    } catch (e) {
      failed.push(`${JSON.stringify(c)}: ${e.message}`);
      continue;
    }
    if (r.lab) assert.ok(projectLab(r.lab));
    else assert.ok(r.diagnostics.length);
  }
  assert.deepEqual(failed, []);
});

test('T23 исполнитель: ответы, кадры и выгрузка при равных показаниях одинаковы', () => {
  const session = (a, b) => {
    let t = 0;
    const out = [],
      h = createHost({ post: m => out.push(clone(m)), now: () => (t += 1) });
    h.handle({
      type: 'new',
      req: 0,
      config: { profile: 'orbital.dimensionless.v1', seed: 's', params: {}, bodies: [] },
    });
    out.length = 0;
    h.handle({ type: 'lab.new', req: 1, config: { a, b, role: 'explorer', blind: false, seed: 's' } });
    for (const [i, m] of [
      { what: 'act', action: 1 },
      { what: 'act', action: 0 },
      { what: 'probe' },
      { what: 'sensor' },
      { what: 'act', action: 7 },
      { what: 'claim', claim: 'distinguished' },
      { what: 'restart' },
    ].entries())
      h.handle({ type: 'lab.do', req: 2 + i, ...m });
    h.handle({ type: 'lab.export', req: 20 });
    assert.ok(out.some(m => m.lab) && out.some(m => m.text));
    return JSON.stringify(out).replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, 'дата');
  };
  const first = session(A, B);
  for (const [a, b] of [[A, PAR], [B, B], [A, A]])
    assert.equal(session(a, b), first, `${a} / ${b}`);
  assert.ok(!/переживани|Дуализм|dualism/.test(first));
});

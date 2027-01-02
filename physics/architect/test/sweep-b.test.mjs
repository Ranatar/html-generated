// Проверка §8–10 на точное соответствие плану. Падающий тест — расхождение с планом; проходящий — то, чего раньше не проверяли.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { lawsOf } from '../src/laws/modules.js';
import { levelOf } from '../src/observation/axes.js';
import { identityOf } from '../src/paradigms/process.js';
import { PARADIGMS } from '../src/paradigms/index.js';
import { stored } from '../src/paradigms/holography.js';
import { ONTOLOGIES, PASSPORT, worldDef } from '../src/observation/ontologies.js';
import { createLab, ACTIONS } from '../src/observation/lab.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';
import { createHost } from '../src/runtime/host.js';
import { liveStep, makeHabitat, sense, settleLine } from '../src/systems/life.js';
import { clone } from './spec-kit.mjs';

const ORBITAL = 'orbital.dimensionless.v1';
const make = c => {
  const { world, diagnostics } = createWorld(c);
  assert.ok(world, JSON.stringify(diagnostics));
  return world;
};
const net = (paradigm, config, params = {}) =>
  make({ profile: 'event.network.v1', seed: 'аудит', params: { paradigm, ...params }, net: config });
let n = 0;
const edit = (w, kind, payload) => {
  const r = apply(w, [{ id: `a${++n}`, tick: w.tick, seq: 1e6 + n, kind, payload }]);
  assert.ok(r.accepted.length, `${kind}: ${JSON.stringify(r.diagnostics)}`);
  return r.world;
};
const go = (w, ticks) => {
  const r = run(w, ticks);
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  return r;
};
const errors = w =>
  lawsOf(w)
    .diagnostics.filter(d => d.severity === 'error')
    .map(d => d.message);
const star = (more = {}) => ({ kind: 'star', name: 'Солнце', m: 1, r: 0.01, x: [0, 0, 0], v: [0, 0, 0], ...more });
const planet = (d, more = {}) => ({
  kind: 'planet',
  name: `Планета ${d}`,
  m: 1e-6,
  r: 0.001,
  x: [d, 0, 0],
  v: [0, Math.sign(d) / Math.sqrt(Math.abs(d)), 0],
  climate: { north: 288, south: 288 },
  ...more,
});

// ---------- §8.4 состав законов ----------
test('§8.4 готовые миры игры проходят собственную проверку состава: два писателя ускорения имеют объявленное объединение', () => {
  for (const [key, s] of Object.entries(SCENARIOS)) assert.deepEqual(errors(make(s.config())), [], key);
});
test('§8.4 случайные импульсы и местный закон вместе: вклады во внешний счёт объявлены складывающимися', () => {
  assert.deepEqual(
    errors(
      make({
        profile: ORBITAL,
        seed: '1',
        params: { noiseSigma: 0.01 },
        bodies: [star(), planet(1)],
        structures: { gates: [], strings: [], zones: [{ x: [0, 0, 0], r: 0.5, drag: 0.1 }] },
      })
    ),
    []
  );
});

// ---------- §8.1 ----------
test('§8.1 паспорт онтологии называет доступные эксперименты', () => {
  const list = [...Object.entries(ONTOLOGIES), ...Object.entries(PARADIGMS)];
  const has = p =>
    Object.keys(p).some(k => /эксперимент|опыт/i.test(PASSPORT[k] ?? '') || /experiment|trial|watch/.test(k));
  assert.deepEqual(
    list.filter(([, o]) => !has(o.passport)).map(([k]) => k),
    []
  );
});
test('§8.1 уровень параметра назван верно: ёмкость ячейки при потерях меняет доступ, а не ход', () => {
  const course = cellBits =>
    go(net('holography', { marks: [0, 7, 14, 21, 28, 35] }, { cellBits, holoOverflow: 'lose' }), 200).world.net.marks;
  assert.deepEqual(course(0), course(8), 'ход меток от ёмкости не зависит');
  assert.equal(levelOf('cellBits'), 'access');
});

// ---------- §8.3 ----------
test('§8.3 информация: автомат узнаёт о перемене соседа не раньше задержки ребра', () => {
  for (const delay of [10, 100])
    for (const before of [2, 150]) {
      let w = go(
        net('information', {
          nodes: [
            { bits: '0', rule: 'hold' },
            { bits: '0', rule: 'copy' },
          ],
          links: [{ a: 'n0001', b: 'n0002', delay }],
        }),
        before
      ).world;
      w = edit(w, 'net.set', { id: 'n0001', set: { bits: '1' } });
      let k = 0;
      while (w.net.nodes[1].bits === '0' && k < 2 * delay) {
        w = go(w, 1).world;
        k++;
      }
      assert.ok(k >= delay, `задержка ${delay}, перемена на такте ${before}: узнал через ${k}`);
    }
});
test('§8.3 процесс: вывод о копии не меняется оттого, что оригинал удалили', () => {
  let w = go(net('process', { nodes: [{ name: 'Корабль' }] }, { identityBy: 'matter' }), 20).world;
  w = edit(w, 'net.act', { do: 'copy', id: 'n0001' });
  const was = identityOf(w.net, 'n0002', w.params);
  assert.equal(was.same, false);
  w = edit(w, 'net.remove', { id: 'n0001' });
  assert.deepEqual(identityOf(w.net, 'n0002', w.params), was);
});
test('§8.3 идеализм: мир, где опыт возникает сам (изменчивость > 0), не объявляется миром без записей', () => {
  const w = net('idealism', { nodes: [{}, {}, {}] }, { driftRate: 0.5 });
  assert.ok(go(w, 300).world.net.records.length > 0, 'записи появились');
  assert.deepEqual(
    lawsOf(w).diagnostics.filter(d => d.code === 'net.silent'),
    []
  );
});
test('§8.3 дуализм: влияние переживания на тело записывается во внешний счёт или оплачивается запасом', () => {
  const plain = new Set(['x', 'y', 'm', 'a', 'b', 'alive', 'tie']),
    free = [];
  for (const [k, w] of Object.entries(ONTOLOGIES.dualism.worlds))
    if (w.rules.some(r => /^[xy]' =.*\bm\b/.test(r)) && !w.vars.some(v => !plain.has(v.id))) free.push(k);
  assert.deepEqual(free, []);
});
test('§8.3 дуализм: при одном теле и разном переживании разница есть только там, где разрешена стрелка M→B', () => {
  for (const [k, want] of [
    ['epiphenomenal', 'equivalent'],
    ['parallel', 'equivalent'],
    ['interactive', 'distinguished'],
    ['paid', 'distinguished'],
  ]) {
    const a = clone(worldDef(`dualism.${k}`)),
      b = clone(a);
    b.vars.find(v => v.id === 'm').init ^= 1;
    const lab = ACTIONS.act(createLab({ a, b, role: 'author' }).lab, { action: 0 }).lab;
    assert.equal(ACTIONS.claim(lab, { claim: 'unknown' }).lab.claim.truth, want, k);
  }
});
test('§8.3 панпсихизм: замена носителя внутри целого не лишает составляющую возвращения — процесс и память продолжаются', () => {
  const back = swap => {
    let w = net(
      'panpsychism',
      {
        nodes: [{}, {}, {}, {}, {}, {}],
        links: [[1, 2], [2, 3], [4, 5], [5, 6]].map(([a, b]) => ({ a: `c000${a}`, b: `c000${b}`, ab: 0.9 })),
      },
      { noteRate: 0, keepParts: 'yes' }
    );
    w = go(edit(w, 'net.link', { a: 'c0003', b: 'c0004', ab: 0.9 }), 100).world;
    assert.equal(w.net.minds.subjects.length, 1);
    if (swap) w = edit(w, 'net.act', { do: 'replace', carrier: 'c0001' });
    const r = go(edit(w, 'net.link', { a: 'c0003', b: 'c0004', ab: 0 }), 100);
    return Object.values(r.events.find(e => e.kind === 'mind.parted').facts.returned).sort();
  };
  assert.deepEqual(back(false), ['s0001', 's0002']);
  assert.deepEqual(back(true), ['s0001', 's0002']);
});
test('§8.3 голография: число неразличимых состояний совпадает с прямым перебором словаря', () => {
  const width = 3,
    height = 3,
    N = 9,
    sets = [];
  for (let m = 0; m < 2 ** N; m++) sets.push(Array.from({ length: N }, (_, i) => i).filter(i => (m >> i) & 1));
  for (const cellBits of [0, 1])
    for (const marks of [[], [4], [0, 4, 8], [1, 2, 3, 5, 7]]) {
      const p = { cellBits, storage: 'boundary', holoOverflow: 'lose' },
        code = x => stored({ width, height, marks: x }, p),
        own = code(marks);
      const same = sets.filter(x => x.length <= marks.length && code(x).code === own.code);
      assert.equal(own.twins, String(same.length));
      for (const e of own.examples) assert.equal(code(e).code, own.code);
    }
});

// ---------- §9 ----------
const LIFE = {
  life: 'on',
  lifeCapacity: 1e5,
  originMode: 'threshold',
  lambda0: 0,
  originTime: 1,
  flashLimit: 5,
  wasteLimit: 0.5,
  wasteRate: 0,
  recycle: 0,
  mutation: 0,
  airFeedback: 0,
  divisionTime: 3,
  mindLevel: 3,
  mindRate: 0,
};
const HOME = { id: 'b0002', line: 'b0002', climate: { north: 290, south: 290, transmission: 1 } };
test('§9.2 вспышка: такая же по силе, но более долгая губит не меньше', () => {
  const dead = long => {
    let h = settleLine(makeHabitat('b0002', { water: 1, material: 1e5 }), {
      traits: {},
      n: 1000,
      cell: 0,
      origin: 'implant',
      id: 'l0001',
      t: 0,
    });
    for (let i = 0; i < 12; i++) {
      const F = i < long ? 80 : 0.08;
      h = sense(h, HOME, 0.05 / 12, { north: F, south: F });
    }
    return (
      liveStep(h, { seed: '1', step: 0, p: LIFE, planet: HOME, t: 0, newLine: () => 'l0999' }).events.find(
        e => e.kind === 'life.struck'
      )?.facts.dead ?? 0
    );
  };
  const row = [1, 2, 3, 6, 12].map(dead);
  assert.ok(row[0] > 0);
  for (let i = 1; i < row.length; i++)
    assert.ok(row[i] >= row[i - 1], `погибло при 1, 2, 3, 6, 12 тактах: ${row.join(', ')}`);
});
test('§9.2 свет сверхновой бьёт по жизни при любом экологическом шаге', () => {
  const hit = ecoStep =>
    go(
      make({
        profile: ORBITAL,
        seed: '1',
        params: { evolution: 'on', climate: 'on', life: 'on', lambda0: 0, ecoStep, tau0: 100, starRadius: 0.01 },
        bodies: [
          { ...star({ m: 10 }), r: undefined, star: { fuel: 10 } },
          planet(30, { v: [0, Math.sqrt(1 / 3), 0] }),
        ].map(({ r, ...b }) => (r === undefined ? b : { ...b, r })),
        life: [{ body: 'b0002', lines: [{ n: 300 }] }],
      }),
      700
    ).events.some(e => e.kind === 'life.struck' && e.facts.by === 'flash');
  assert.deepEqual([0.02, 0.05, 0.1, 0.5].map(hit), [true, true, true, true]);
});
test('§9.2 рождения не выводят население ячейки за её ёмкость, сколько бы линий ни делило место', () => {
  for (const originMode of ['threshold', 'random']) {
    let h = makeHabitat('b0002', { water: 1, material: 1e6 });
    for (let i = 1; i <= 4; i++)
      h = settleLine(h, {
        traits: { copyE: 0.1, rate: 60, upkeep: 0.01 },
        n: 1,
        cell: 0,
        origin: 'implant',
        id: `l000${i}`,
        t: 0,
      });
    for (let step = 0; step < 100; step++) {
      h = sense(h, HOME, 0.05, { north: 1, south: 1 });
      h = liveStep(h, {
        seed: '1',
        step,
        p: { ...LIFE, lifeCapacity: 12, originMode },
        planet: HOME,
        t: 0,
        newLine: () => 'l0999',
      }).habitat;
      const all = h.lines.reduce((s, l) => s + l.n[0], 0);
      assert.ok(all <= 6, `${originMode}: мест 6, особей ${all}`);
    }
  }
});
test('§9.3 группа не реагирует на чужую нужду, о которой ей ещё не могли сообщить', () => {
  const tech = ['writing', 'optics', 'power', 'radio', 'physics', 'flight'],
    w = make({
      profile: ORBITAL,
      seed: '1',
      params: { climate: 'on', society: 'on', c: 0.001 },
      bodies: [star(), planet(1), planet(-3)],
      society: {
        groups: [
          { body: 'b0002', energy: 500, tech, goal: 'survive' },
          { body: 'b0003', energy: 1 },
        ],
        links: [{ a: 'g0001', b: 'g0002' }],
      },
    });
  const r = go(w, 240);
  assert.equal(
    r.world.society.groups[0].archive.some(q => q.by === 'g0002'),
    false,
    'вестей не было'
  );
  assert.deepEqual(
    r.events.filter(e => e.kind === 'probe.sent' && e.facts.cargo === 'energy').map(e => e.time),
    []
  );
});
test('§9.4 просьбой группе доступен и готовый мир с собственными вычислителями', () => {
  const w = make(SCENARIOS.nested.config()),
    r = apply(w, [
      {
        id: 'q',
        tick: 0,
        seq: 1e6,
        kind: 'group.order',
        payload: { id: 'g0001', deed: 'nest', args: { template: 'thinkers' } },
      },
    ]);
  assert.deepEqual(r.diagnostics, []);
});

// ---------- §10 ----------
test('§10.1 погасшее светило: «света нет» записано, а не пропущено как отсутствие данных', () => {
  let w = go(
    make({
      profile: ORBITAL,
      seed: '1',
      params: { climate: 'on', society: 'on', c: 100 },
      bodies: [star(), planet(1, { climate: { north: 288, south: 288, capacity: 1000 } })],
      society: { groups: [{ body: 'b0002', people: 1000, energy: 500, tech: ['writing', 'optics'] }] },
    }),
    240
  ).world;
  w = edit(w, 'body.remove', { id: 'b0001' });
  const t = w.tick / 240;
  w = go(w, 480).world;
  const g = w.society.groups[0];
  assert.ok(g, 'группа жива');
  assert.ok(
    g.archive.some(r => r.received > t + 0.2),
    `последняя запись в ${g.archive.at(-1).received}, а сейчас ${w.tick / 240}`
  );
});
test('§10.1 внутренний наблюдатель без приёмника не узнаёт, что ему что-то передавали', () => {
  const c = clone(SCENARIOS.inner.config());
  c.society.groups[0].tech = ['writing'];
  c.society.groups[0].energy = 0;
  c.society.groups[1] = { ...c.society.groups[1], goal: 'know', energy: 200 };
  let t = 0;
  const out = [],
    h = createHost({ post: m => out.push(clone(m)), now: () => (t += 1) });
  h.handle({ type: 'new', req: 1, config: c });
  h.handle({ type: 'stops', req: 2, on: false });
  h.handle({ type: 'step', req: 3, n: 700 });
  const f = out.findLast(m => m.type === 'frame');
  assert.equal(f.sealed, true);
  assert.equal(f.inner.tech.includes('radio'), false);
  assert.deepEqual(
    f.events.filter(e => e.kind.startsWith('message.')).map(e => e.kind),
    []
  );
});
test('§10.3 обход, упёршийся в предел, ослабляет вывод: «эквивалентны» не подтверждается, «недостаточно данных» — да', () => {
  const def = () => ({
    label: 'Счётчики',
    vars: [
      { id: 'x', label: 'x', size: 2, init: 0, open: true },
      ...[64, 63, 61, 59].map((size, i) => ({ id: `n${i}`, label: '', size, init: 0 })),
    ],
    rules: ["x' = x ⊕ u", ...[0, 1, 2, 3].map(i => `n${i}' = n${i} + 1`)],
  });
  const lab = ACTIONS.act(createLab({ a: def(), b: def(), role: 'author' }).lab, { action: 1 }).lab,
    say = claim => ACTIONS.claim(lab, { claim }).lab.claim;
  const c = say('equivalent');
  assert.equal(c.truth, 'undecided');
  assert.equal(c.right, false);
  assert.equal(say('unknown').right, true);
});

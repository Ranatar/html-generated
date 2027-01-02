// Субъекты (R4): T26, §9.3, §11.4, D07. Ожидания — из плана и контракта.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Ajv from 'ajv';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { createTimeline, advance, issue, fork, activeBranch } from '../src/history/timeline.js';
import { worldFile, readFile, experimentFile, restoreExperiment } from '../src/io/files.js';
import { judge, sameAsBefore, POLICIES, CRITERIA } from '../src/systems/minds.js';
import { splitMindConfig, theseusConfig } from '../src/scenarios/living.js';
import { cmd, clone, seal, near } from './spec-kit.mjs';

const schema = new Ajv({ strict: false }).compile(
  JSON.parse(fs.readFileSync(new URL('../schemas/universe.schema.json', import.meta.url), 'utf8'))
);
const make = (c, params = {}) => {
  const { world, diagnostics } = createWorld({ ...c, params: { ...c.params, ...params } });
  assert.ok(world, JSON.stringify(diagnostics));
  return world;
};
const kinds = (es, k) => es.filter(e => e.kind === k),
  T = x => Math.round(x * 240);
// Сеанс: команды на текущем такте, ход, общий журнал
function session(w) {
  const s = {
    w,
    events: [],
    do(kind, payload) {
      const r = apply(s.w, [cmd(kind, payload, { tick: s.w.tick })]);
      assert.ok(r.accepted.length, `${kind}: ${JSON.stringify(r.diagnostics)}`);
      s.w = r.world;
      s.events.push(...r.events);
      return r;
    },
    go(t) {
      const r = run(s.w, T(t));
      assert.ok(r.ok);
      s.w = r.world;
      s.events.push(...r.events);
      return s;
    },
    get subjects() {
      return s.w.minds.subjects;
    },
    n: k => kinds(s.events, k).length,
  };
  return s;
}
const bridge = x => ({ a: 'c0003', b: 'c0004', strength: x });
const memo = s => s.memory.map(r => r.id).sort();
const joined = params => {
  const s = session(make(splitMindConfig({ bridge: 0.1 }), params));
  s.do('mind.link', bridge(1));
  s.go(1);
  assert.equal(s.subjects.length, 1);
  return s;
};

test('T26 на старте: сильные связи установились, слабая — нет, память у своих', () => {
  const s = session(make(splitMindConfig()));
  assert.deepEqual(
    s.subjects.map(q => q.members),
    [
      ['c0001', 'c0002', 'c0003'],
      ['c0004', 'c0005', 'c0006'],
    ]
  );
  assert.deepEqual(s.subjects.map(memo), [['r0001'], ['r0002']]);
  s.go(5);
  assert.equal(s.events.length, 0);
  assert.equal(s.subjects.length, 2);
  const one = session(make(splitMindConfig({ bridge: 0.6 })));
  assert.equal(one.subjects.length, 1, 'порог включительно: не слабее joinAt');
});

test('T26 объединение — только после выдержки; память складывается, предки названы', () => {
  const s = session(make(splitMindConfig(), { joinTime: 0.5 }));
  s.do('mind.link', bridge(1));
  s.go(0.48);
  assert.equal(s.n('mind.merged'), 0);
  assert.equal(s.subjects.length, 2);
  s.go(0.04);
  assert.equal(s.n('mind.merged'), 1);
  near(kinds(s.events, 'mind.merged')[0].time, 0.5, 0.005, 'срок');
  const q = s.subjects[0];
  assert.equal(q.members.length, 6);
  assert.deepEqual([...q.parents].sort(), ['s0001', 's0002']);
  assert.deepEqual(memo(q), ['r0001', 'r0002']);
  assert.ok(!['s0001', 's0002'].includes(q.id));
  assert.ok(s.w.minds.past.filter(p => p.why === 'объединение').length === 2);
  const e = kinds(s.events, 'mind.merged')[0];
  assert.ok(
    s.events.find(x => x.id === e.causes.find(c => s.events.find(y => y.id === c)?.kind === 'mind.linked')),
    'причина — усиление связи'
  );
});

test('T26 короткое усиление не объединяет, прерывание обнуляет выдержку', () => {
  const s = session(make(splitMindConfig()));
  for (let i = 0; i < 6; i++) {
    s.do('mind.link', bridge(1));
    s.go(0.3);
    s.do('mind.link', bridge(0.1));
    s.go(0.1);
  }
  assert.equal(s.n('mind.merged'), 0);
  assert.equal(s.subjects.length, 2);
});

test('T26 короткое ослабление не дробит субъект; многократное — тоже, пока каждое короче выдержки', () => {
  const s = joined(),
    id = s.subjects[0].id;
  for (let i = 0; i < 6; i++) {
    s.do('mind.link', bridge(0));
    s.go(0.4);
    s.do('mind.link', bridge(1));
    s.go(0.1);
  }
  assert.equal(s.n('mind.parted'), 0);
  assert.equal(s.subjects.length, 1);
  assert.equal(s.subjects[0].id, id);
});

test('T26 гистерезис: между порогами сохраняется прежнее — и единство, и раздельность', () => {
  const a = joined();
  a.do('mind.link', bridge(0.45));
  a.go(5);
  assert.equal(a.subjects.length, 1);
  assert.equal(a.n('mind.parted'), 0);
  const b = session(make(splitMindConfig()));
  b.do('mind.link', bridge(0.45));
  b.go(5);
  assert.equal(b.subjects.length, 2);
  const c = joined();
  c.do('mind.link', bridge(0.3));
  c.go(5);
  assert.equal(c.subjects.length, 1, 'ровно partAt — ещё не слабее');
  c.do('mind.link', bridge(0.29));
  c.go(1);
  assert.equal(c.subjects.length, 2);
});

test('T26 распад — после задержки: преемники, родитель и распределение памяти в журнале', () => {
  const s = joined(),
    t0 = s.w.tick / 240,
    id = s.subjects[0].id;
  s.do('mind.link', bridge(0));
  s.go(0.48);
  assert.equal(s.subjects.length, 1);
  s.go(0.04);
  const e = kinds(s.events, 'mind.parted');
  assert.equal(e.length, 1);
  near(e[0].time, t0 + 0.5, 0.005, 'срок');
  assert.equal(s.subjects.length, 2);
  for (const q of s.subjects) assert.ok(q.parents.includes(id));
  assert.deepEqual(new Set(s.subjects.flatMap(q => q.members)).size, 6);
  assert.equal(s.w.minds.past.at(-1).why, 'распад');
  for (const q of s.subjects) assert.ok(Object.keys(e[0].facts.memory).includes(q.id));
  assert.ok(
    e[0].facts.identity.length === 2 &&
      e[0].facts.identity.every(v => ['body', 'cause', 'memory'].every(k => typeof v[k] === 'boolean')),
    'каждый критерий назван отдельно'
  );
});

test('T26 три политики памяти дают объявленное распределение', () => {
  const out = Object.fromEntries(
    Object.keys(POLICIES).map(memoryPolicy => {
      const s = joined({ memoryPolicy });
      s.do('mind.record', { carrier: 'c0005', text: 'общий день' });
      s.do('mind.link', bridge(0));
      s.go(1);
      const find = c => memo(s.subjects.find(q => q.members.includes(c)));
      return [memoryPolicy, [find('c0001'), find('c0004')]];
    })
  );
  assert.deepEqual(out, {
    copy: [
      ['r0001', 'r0002', 'r0003'],
      ['r0001', 'r0002', 'r0003'],
    ],
    carrier: [['r0001'], ['r0002', 'r0003']],
    elder: [['r0001', 'r0002', 'r0003'], []],
  });
});

test('T26 повторное слияние после копирования памяти не удваивает записи', () => {
  const s = joined({ memoryPolicy: 'copy' });
  s.do('mind.link', bridge(0));
  s.go(1);
  s.do('mind.record', { carrier: 'c0001', text: 'врозь' });
  s.do('mind.link', bridge(1));
  s.go(1);
  assert.equal(s.subjects.length, 1);
  assert.deepEqual(memo(s.subjects[0]), ['r0001', 'r0002', 'r0003']);
});

test('T26 разрыв одной из связей кольца не дробит: субъект — связная часть сети', () => {
  const s = session(make(splitMindConfig()));
  s.do('mind.link', { a: 'c0001', b: 'c0002', strength: 0 });
  s.go(3);
  assert.equal(s.subjects.length, 2);
  s.do('mind.link', { a: 'c0001', b: 'c0003', strength: 0 });
  s.go(3);
  assert.equal(s.subjects.length, 3);
  assert.ok(s.subjects.some(q => q.members.length === 1 && q.members[0] === 'c0001'));
});

test('T26 новая запись остаётся у того, кто её сделал; не просачивается к другому субъекту', () => {
  const s = session(make(splitMindConfig()));
  s.do('mind.record', { carrier: 'c0002', text: 'только левым' });
  s.go(2);
  assert.deepEqual(
    s.subjects.map(q => q.memory.map(r => r.text)),
    [['Закат', 'только левым'], ['Рассвет']]
  );
});

test('§9.3 тождество: копия, пауза, замена носителей — критерии расходятся, как названы', () => {
  assert.deepEqual(Object.keys(CRITERIA).sort(), ['body', 'cause', 'memory']);
  // копия: те же воспоминания, другие носители, другой процесс
  const s = session(make(theseusConfig()));
  s.do('mind.copy', { subject: 's0001' });
  assert.equal(s.subjects.length, 2);
  const c = s.subjects.find(q => q.copyOf === 's0001'),
    o = s.subjects.find(q => q.id === 's0001');
  assert.ok(c);
  assert.ok(c.members.every(m => !o.members.includes(m)));
  assert.deepEqual(
    c.memory.map(r => r.text),
    o.memory.map(r => r.text)
  );
  assert.deepEqual(
    kinds(s.events, 'mind.copied')[0].facts.identity.map(({ body, cause, memory }) => [body, cause, memory]),
    [[false, false, true]]
  );
  s.do('mind.record', { carrier: o.members[0], text: 'после копии' });
  assert.ok(
    !s.subjects.find(q => q.id === c.id).memory.some(r => r.text === 'после копии'),
    'копия живёт своей жизнью'
  );
  assert.deepEqual(
    sameAsBefore(
      s.subjects.find(q => q.id === 's0001'),
      s.w.minds.past
    ),
    { body: true, cause: true, memory: true }
  );
  // пауза рвёт только непрерывность процесса
  const p = session(make(theseusConfig()));
  p.do('mind.pause', { subject: 's0001', on: true });
  p.go(1);
  assert.equal(p.subjects[0].running, false);
  p.do('mind.pause', { subject: 's0001', on: false });
  p.go(1);
  assert.equal(p.subjects[0].running, true);
  assert.ok(p.subjects[0].gap);
  near(p.subjects[0].gap.to - p.subjects[0].gap.from, 1, 0.01);
  assert.deepEqual(sameAsBefore(p.subjects[0], p.w.minds.past), { body: true, cause: false, memory: true });
  assert.equal(p.n('mind.paused'), 1);
  assert.equal(p.n('mind.resumed'), 1);
});

test('§11.4 Корабль Тесея: по одному носителю — процесс и память те же, носители нет; большинство решает', () => {
  const s = session(make(theseusConfig())),
    seen = [];
  for (let i = 0; i < 5; i++) {
    const old = s.subjects[0].core.find(c => s.subjects[0].members.includes(c));
    s.do('mind.replace', { carrier: old, name: `доска ${i}` });
    s.go(1);
    assert.equal(s.subjects.length, 1);
    assert.equal(s.subjects[0].id, 's0001');
    seen.push(sameAsBefore(s.subjects[0], s.w.minds.past));
  }
  assert.deepEqual(
    seen.map(q => q.body),
    [true, true, false, false, false],
    'из пяти носителей после третьей замены осталось меньшинство'
  );
  assert.ok(seen.every(q => q.cause && q.memory));
  assert.equal(s.subjects[0].memory.length, 5, 'память цела');
});

test('§9.3 judge: независимые от порядка ответы по трём критериям', () => {
  const s = joined({ memoryPolicy: 'elder' }),
    before = s.subjects[0];
  s.do('mind.link', bridge(0));
  s.go(1);
  const heirs = s.subjects,
    a = judge(before, heirs),
    b = judge(before, [...heirs].reverse());
  assert.deepEqual(
    [...a].sort((x, y) => (x.heir < y.heir ? -1 : 1)),
    [...b].sort((x, y) => (x.heir < y.heir ? -1 : 1))
  );
  assert.equal(a.filter(q => q.body).length, 0, 'поровну носителей: большинства нет ни у кого');
  const mem = a.find(q => q.heir === heirs.find(h => h.members.includes('c0001')).id),
    other = a.find(q => q !== mem);
  assert.equal(mem.memory, true);
  assert.equal(other.memory, false, 'оставшийся без записей памяти не продолжает');
});

test('T26 гибель носителя меняет состав, гибель всех прекращает субъекта', () => {
  const s = session(make(splitMindConfig()));
  const r = s.do('body.remove', { id: 'b0002' });
  s.go(0.1);
  assert.equal(s.subjects.length, 1);
  assert.deepEqual(s.subjects[0].id, 's0002');
  assert.equal(s.w.minds.carriers.length, 3);
  assert.ok(
    s.w.minds.links.every(l => l.a > 'c0003' && l.b > 'c0003'),
    'связи погибших убраны'
  );
  const p = s.w.minds.past.find(q => q.id === 's0001');
  assert.ok(p);
  const e = kinds(s.events, 'mind.ended')[0];
  assert.ok(e);
  assert.ok(e.causes.length);
  const q = session(make(theseusConfig()));
  q.do('mind.remove', { carrier: 'c0003' });
  q.go(0.1);
  assert.equal(q.n('mind.reduced'), 1);
  assert.equal(q.subjects[0].id, 's0001');
  assert.deepEqual(q.subjects[0].members, ['c0001', 'c0002', 'c0004', 'c0005']);
  for (const c of ['c0001', 'c0002', 'c0004', 'c0005']) q.do('mind.remove', { carrier: c });
  q.go(0.1);
  assert.equal(q.subjects.length, 0);
  assert.ok(q.n('mind.ended') >= 1);
});

test('T26 у связи выше partAt порог объединения не может оказаться ниже порога распада', () => {
  const w = make(splitMindConfig());
  const r = apply(w, [cmd('param.set', { name: 'partAt', value: 0.9 })]),
    c = createWorld({ ...splitMindConfig(), params: { joinAt: 0.2, partAt: 0.8 } });
  assert.ok(
    r.diagnostics.some(d => d.severity === 'error'),
    'param.set: partAt > joinAt'
  );
  assert.equal(c.world, null, 'createWorld: partAt > joinAt');
});

test('T26 задание mind.split: слияние и распад засчитываются, колебание — нет', () => {
  const start = s => s.do('task.start', { kind: 'mind.split', args: { a: 'c0001', b: 'c0004' } }),
    st = s => s.w.tasks.at(-1).status;
  const good = session(make(splitMindConfig()));
  start(good);
  good.do('mind.link', bridge(1));
  good.go(1);
  assert.equal(st(good), 'active');
  good.do('mind.record', { carrier: 'c0001', text: 'общее' });
  good.go(0.1);
  good.do('mind.link', bridge(0));
  good.go(2);
  assert.equal(st(good), 'done');
  const quick = session(make(splitMindConfig()));
  start(quick);
  for (let i = 0; i < 4; i++) {
    quick.do('mind.link', bridge(1));
    quick.go(0.3);
    quick.do('mind.link', bridge(0));
    quick.go(0.3);
  }
  assert.notEqual(st(quick), 'done');
});

test('D07 смена задания субъектов: прежняя попытка закрыта и не засчитывается', () => {
  const s = session(make(splitMindConfig()));
  s.do('task.start', { kind: 'mind.split', args: { a: 'c0001', b: 'c0004' } });
  s.do('mind.link', bridge(1));
  s.go(1);
  s.do('task.start', { kind: 'mind.ship', args: { subject: s.subjects[0].id } });
  const old = s.w.tasks[0];
  assert.equal(old.status, 'cancelled');
  s.do('mind.link', bridge(0));
  s.go(2);
  assert.deepEqual(s.w.tasks[0], old);
  assert.equal(kinds(s.events, 'task.done').filter(e => e.facts?.attempt === old.attempt).length, 0);
  assert.equal(s.w.tasks.length, 2);
});

test('T26 детерминизм: файл посреди выдержки, ветвь, область космоса', () => {
  const plan = [
      cmd('mind.link', bridge(1), { tick: 10 }),
      cmd('mind.record', { carrier: 'c0002', text: 'а' }, { tick: 150 }),
      cmd('mind.link', bridge(0), { tick: 300 }),
      cmd('mind.copy', { subject: 's0002' }, { tick: 5 }),
    ],
    w0 = () => apply(make(splitMindConfig()), plan).world,
    whole = run(w0(), 900);
  assert.equal(kinds(whole.events, 'mind.parted').length, 1);
  for (const cuts of [[11, 70, 129, 130], [301, 419, 421]]) {
    let w = w0();
    const es = [];
    for (const t of [...cuts, 900]) {
      const r = run(w, t - w.tick);
      es.push(...r.events);
      const f = worldFile(r.world);
      assert.ok(schema(clone(f)), JSON.stringify(schema.errors?.slice(0, 2)));
      const q = readFile(JSON.stringify(f));
      assert.ok(q.world, JSON.stringify(q.diagnostics));
      w = q.world;
    }
    assert.equal(physicalHash(w), physicalHash(whole.world));
    assert.deepEqual(es, whole.events);
  }
  const tl = createTimeline(make(splitMindConfig()));
  issue(tl, cmd('mind.link', bridge(1), { tick: 0 }));
  advance(tl, 60);
  const b = fork(tl, { from: 'main', tick: 60, name: 'слабая' });
  tl.active = 'main';
  advance(tl, 400);
  tl.active = b.id;
  issue(tl, cmd('mind.link', bridge(0), { tick: 60, seq: 1e6 }));
  advance(tl, 400);
  assert.equal(activeBranch(tl).head.minds.subjects.length, 2);
  assert.equal(tl.branches.get('main').head.minds.subjects.length, 1);
  assert.ok(
    restoreExperiment(readFile(JSON.stringify(experimentFile(tl, { title: 'x' }))).data).report.every(
      q => q.match === true
    )
  );
  const { scenario, ...config } = splitMindConfig({ bridge: 0.1 }),
    dom = make({
      profile: 'cosmic.v1',
      seed: 'k',
      cosmos: { domains: [{ name: 'а', x: [0, 0, 0], per: { num: 4, den: 1 }, config }] },
    }),
    r1 = apply(dom, [cmd('domain.command', { domain: 'd1', command: { kind: 'mind.link', payload: bridge(1) } })]);
  assert.ok(r1.accepted.length, JSON.stringify(r1.diagnostics));
  const r = run(r1.world, 100);
  assert.equal(r.world.cosmos.domains[0].world.minds.subjects.length, 1);
  assert.ok(r.events.some(e => e.kind === 'mind.merged' && e.domain === 'd1'));
});

test('§9.3 команды субъектов: негодный payload — отказ с path, мир прежний', () => {
  const w = make(splitMindConfig()),
    any = [null, 'x', 5, [], {}];
  const bad = {
    'mind.add': [null, 'x', 5, { body: 'b0099' }, { name: 5 }, { name: 'x'.repeat(1e5) }, { name: 'x', foo: 1 }],
    'mind.link': [
      ...any,
      { a: 'c0001', b: 'c0001', strength: 1 },
      { a: 'c0001', b: 'c0099', strength: 1 },
      { a: 'c0001', b: 'c0002' },
      ...[NaN, -0.1, 1.1, '1', null, Infinity].map(strength => ({ a: 'c0001', b: 'c0002', strength })),
      { a: 'c0001', b: 'c0002', strength: 1, foo: 1 },
    ],
    'mind.record': [
      ...any,
      { carrier: 'c0001' },
      { carrier: 'c0001', text: 5 },
      { carrier: 'c0001', text: '' },
      { carrier: 'c0099', text: 'x' },
      { carrier: 'c0001', text: 'x'.repeat(1e5) },
      { carrier: 'c0001', text: 'x', foo: 1 },
    ],
    'mind.replace': [
      ...any,
      { carrier: 'c0099' },
      { carrier: 'c0001', body: 'b0099' },
      { carrier: 'c0001', name: {} },
      { carrier: 'c0001', foo: 1 },
    ],
    'mind.copy': [...any, { subject: 's0099' }, { subject: NaN }, { subject: 's0001', foo: 1 }],
    'mind.pause': [
      ...any,
      { subject: 's0099', on: true },
      { subject: 's0001', on: 'yes' },
      { subject: 's0001', on: 1 },
      { subject: 's0001', on: true, foo: 1 },
    ],
    'mind.remove': [...any, { carrier: 'c0099' }, { carrier: 'c0001', foo: 1 }],
  };
  const miss = [],
    extra = [];
  for (const [k, list] of Object.entries(bad))
    for (const p of list) {
      const r = apply(w, [cmd(k, p)]),
        e = r.diagnostics.filter(d => d.severity === 'error');
      if (
        !e.length ||
        !e.every(d => typeof d.path === 'string' && d.path) ||
        r.accepted.length ||
        physicalHash(r.world) !== physicalHash(w)
      )
        (p && typeof p === 'object' && 'foo' in p ? extra : miss).push([
          k,
          JSON.stringify(p)?.slice(0, 80),
          Number.isNaN(p?.strength) ? 'NaN' : '',
          e.length,
        ]);
    }
  assert.deepEqual({ miss, 'чужое поле принято': extra.map(x => x[0]) }, { miss: [], 'чужое поле принято': [] });
  const big = createWorld({ ...splitMindConfig(), minds: { carriers: 'x' } });
  assert.equal(big.world, null);
  for (const minds of [
    'x',
    5,
    [],
    { carriers: [null] },
    { carriers: [{ name: 'а' }], links: [{ a: 'c0001', b: 'c0009', strength: 1 }] },
    { carriers: [{ name: 'а' }], records: [{ carrier: 'c0009', text: 'x' }] },
  ]) {
    const r = createWorld({ ...splitMindConfig(), minds });
    assert.equal(r.world, null, JSON.stringify(minds));
    assert.ok(r.diagnostics[0].path);
  }
});

test('§14.2 испорченные поля minds: чтение не бросает, принятое согласно со схемой и живёт', () => {
  const s = joined();
  s.do('mind.link', bridge(0));
  s.go(1);
  s.do('mind.copy', { subject: s.subjects[0].id });
  s.do('mind.pause', { subject: s.subjects[1].id, on: true });
  const base = clone(worldFile(s.w)),
    bad = [],
    soft = new Set();
  const paths = [];
  const walk = (v, p) => {
    paths.push(p);
    if (Array.isArray(v)) v.slice(0, 2).forEach((x, i) => walk(x, [...p, i]));
    else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], [...p, k]);
  };
  walk(base.world.minds, []);
  for (const path of paths)
    for (const v of [null, 'x', 'c0099', 's0099', -1, 1e308, 0.5, [], {}, true, undefined]) {
      const g = clone(base);
      let o = g.world,
        k = 'minds';
      for (const q of path) {
        o = o[k];
        k = q;
      }
      if (v === undefined) delete o[k];
      else o[k] = v;
      const at = path.join('.').replace(/\d+/g, '*');
      let r;
      try {
        try {
          g.worldHash = physicalHash(g.world);
        } catch {
          /* хеш невозможен */
        }
        r = readFile(JSON.stringify(seal(g)));
      } catch (e) {
        bad.push([at, v, 'чтение: ' + e.message]);
        continue;
      }
      if (!r.world) {
        if (!r.diagnostics.length) bad.push([at, v, 'отказ без причины']);
        continue;
      }
      try {
        let q = run(r.world, 200).world;
        for (const c of q.minds?.carriers ?? [])
          q = apply(q, [cmd('mind.record', { carrier: c.id, text: 'т' }, { tick: q.tick })]).world;
        for (const x of q.minds?.subjects ?? [])
          q = apply(q, [cmd('mind.copy', { subject: x.id }, { tick: q.tick })]).world;
        run(q, 200);
      } catch (e) {
        bad.push([at, v, 'ход: ' + e.message]);
        continue;
      }
      if (!schema(clone(g))) soft.add(at);
    }
  assert.deepEqual(
    { bad: bad.slice(0, 15), 'чтение приняло, схема — нет': [...soft] },
    { bad: [], 'чтение приняло, схема — нет': [] }
  );
});

test('§9.3 случайные правки субъектов: состав — разбиение носителей, причины существуют, файл читается', () => {
  let u = 99;
  const rnd = () => (u = (u * 48271) % 2147483647) / 2147483647,
    pick = a => a[Math.floor(rnd() * a.length)],
    bad = [];
  for (let n = 0; n < 60; n++) {
    let w = make(splitMindConfig({ bridge: rnd(), seed: 'm' + n }), {
      joinTime: pick([0, 0.1, 0.5]),
      partTime: pick([0, 0.1, 0.5]),
      memoryPolicy: pick(Object.keys(POLICIES)),
    });
    const known = new Set(),
      ever = new Set(w.minds.subjects.map(q => q.id));
    try {
      for (let k = 0; k < 40; k++) {
        const c = () => pick(w.minds.carriers)?.id ?? 'c0001',
          s = () => pick(w.minds.subjects)?.id ?? 's0001';
        const q = pick([
          ['mind.link', { a: c(), b: c(), strength: pick([0, 0.3, 0.45, 0.6, 1]) }],
          ['mind.link', { a: c(), b: c(), strength: rnd() }],
          ['mind.add', { name: 'н', body: pick(['b0002', 'b0003']) }],
          ['mind.record', { carrier: c(), text: 'з' + k }],
          ['mind.replace', { carrier: c() }],
          ['mind.copy', { subject: s() }],
          ['mind.pause', { subject: s(), on: rnd() < 0.5 }],
          ['mind.remove', { carrier: c() }],
          ...(k > 30 ? [['body.remove', { id: pick(['b0002', 'b0003']) }]] : []),
        ]);
        const a = apply(w, [cmd(...q, { tick: w.tick })]),
          r = run(a.world, pick([1, 20, 130]));
        w = r.world;
        for (const e of [...a.events, ...r.events]) {
          for (const x of e.causes) if (!known.has(x)) bad.push([n, e.kind, 'причина ' + x]);
          known.add(e.id);
        }
        const m = w.minds,
          all = m.subjects.flatMap(x => x.members);
        if (
          new Set(all).size !== all.length ||
          all.length !== m.carriers.length ||
          all.some(x => !m.carriers.find(y => y.id === x))
        )
          bad.push([n, k, q[0], 'состав не разбиение', all.length, m.carriers.length]);
        if (m.links.some(l => !all.includes(l.a) || !all.includes(l.b))) bad.push([n, k, 'связь с погибшим']);
        for (const x of m.subjects) if (new Set(memo(x)).size !== x.memory.length) bad.push([n, k, 'запись удвоена']);
        for (const x of m.past) if (m.subjects.some(y => y.id === x.id)) bad.push([n, k, 'прекратившийся жив']);
        if (bad.length > 8) break;
      }
      const f = worldFile(w),
        b = readFile(JSON.stringify(f));
      if (!b.world || physicalHash(b.world) !== physicalHash(w)) bad.push([n, 'файл', b.diagnostics[0]?.message]);
      else if (!schema(clone(f))) bad.push([n, 'схема', schema.errors[0].instancePath]);
    } catch (e) {
      bad.push([n, e.stack.split('\n').slice(0, 3).join(' ')]);
    }
  }
  assert.deepEqual(bad.slice(0, 10), []);
});

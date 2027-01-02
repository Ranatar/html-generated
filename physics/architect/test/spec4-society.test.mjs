// Общества и знания (R4): T27, §9.3, §10.1, §11.3, D07. Ожидания — из плана и контракта.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Ajv from 'ajv';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run, step } from '../src/core/step.js';
import { createTimeline, advance, issue, fork, activeBranch } from '../src/history/timeline.js';
import { worldFile, readFile, experimentFile, restoreExperiment } from '../src/io/files.js';
import { trend, front, DEEDS, GOALS } from '../src/systems/society.js';
import { TECHS, techClosed } from '../src/laws/techs.js';
import { population } from '../src/systems/life.js';
import { lastLightConfig, observatoriesConfig, questionConfig } from '../src/scenarios/living.js';
import { cmd, clone, seal, near, len, sub } from './spec-kit.mjs';

const schema = new Ajv({ strict: false }).compile(
  JSON.parse(fs.readFileSync(new URL('../schemas/universe.schema.json', import.meta.url), 'utf8'))
);
const ALL = Object.keys(TECHS),
  RADIO = ['writing', 'optics', 'power', 'radio'];
const make = c => {
  const { world, diagnostics } = createWorld(c);
  assert.ok(world, JSON.stringify(diagnostics));
  return world;
};
// Тяготение ничтожно: планеты идут по прямым, климат держится теплоёмкостью; запас энергии велик
const flat = (
  groups,
  {
    links = [[1, 2]],
    params = {},
    x = [[10, 0, 0], [40, 0, 0]],
    v = [],
    star = {},
    climate = {},
    seed = 'soc',
  } = {}
) => ({
  profile: 'orbital.dimensionless.v1',
  seed,
  params: { G: 1e-9, climate: 'on', society: 'on', c: 10, ...params },
  bodies: [
    { kind: 'star', name: 'Светило', m: 1, r: 0.01, x: [0, 0, 0], v: [0, 0, 0], ...star },
    ...x.map((q, i) => ({
      kind: 'planet',
      name: 'П' + (i + 1),
      m: 1e-5,
      r: 0.005,
      x: q,
      v: v[i] ?? [0, 0, 0],
      climate: { north: 288, south: 288, capacity: 1000, ...climate },
    })),
  ],
  society: {
    groups: groups.map((g, i) => ({ body: `b000${i + 2}`, people: 200, energy: 5000, tech: RADIO, ...g })),
    links: links.map(([a, b]) => ({ a: `g000${a}`, b: `g000${b}` })),
  },
});
const kinds = (es, k) => es.filter(e => e.kind === k);
const session = w => {
  const s = {
    w,
    events: [],
    try: (kind, payload) => apply(s.w, [cmd(kind, payload, { tick: s.w.tick })]),
    do(kind, payload) {
      const r = s.try(kind, payload);
      assert.ok(r.accepted.length, `${kind}: ${JSON.stringify(r.diagnostics)}`);
      s.w = r.world;
      s.events.push(...r.events);
      return s;
    },
    go(t) {
      return s.ticks(Math.round(t * 240));
    },
    ticks(n) {
      const r = run(s.w, n);
      assert.ok(r.ok, JSON.stringify(r.world.halted));
      s.w = r.world;
      s.events.push(...r.events);
      return s;
    },
    g: i => s.w.society.groups.find(q => q.id === `g000${i}`),
    k: k => kinds(s.events, k),
  };
  return s;
};
const foreign = (g, by) => g.archive.filter(r => r.by === by);

test('T27 знание появляется только с доставкой; время приёма — корень |x(t) − x0| = c(t − t0) для движущегося приёмника', () => {
  for (const [v, c] of [
    [[0, 0, 0], 10],
    [[3, 0, 0], 10],
    [[-4, 2, 1], 10],
    [[6, -3, 2], 9],
    [[0, 20, 0], 30],
  ]) {
    const V1 = [0, 1, 0],
      s = session(make(flat([{}, {}], { v: [V1, v], params: { c } })));
    let first = false;
    for (let i = 0; i < 2400; i++) {
      const known = foreign(s.g(2), 'g0001').length;
      s.ticks(1);
      if (foreign(s.g(2), 'g0001').length > known)
        assert.ok(
          s.events.some(e => e.kind === 'message.received' && e.tick === s.w.tick && e.participants[0] === 'g0002'),
          'запись без доставки'
        );
      if (!first && s.k('message.received').length) first = true;
    }
    assert.ok(first, `нет доставки при v = ${v}`);
    let n = 0;
    for (const e of s.k('message.received')) {
      const sent = s.k('message.sent').find(q => q.facts.message === e.facts.message),
        toSecond = e.participants[0] === 'g0002',
        at = (i, t) =>
          [[10, 0, 0], [40, 0, 0]][i].map((q, k) => q + [V1, v][i][k] * t),
        t0 = sent.time,
        x0 = at(toSecond ? 0 : 1, t0),
        i = toSecond ? 1 : 0,
        u = [V1, v][i],
        d = sub(at(i, t0), x0);
      const A = c * c - u.reduce((q, a) => q + a * a, 0),
        B = d.reduce((q, a, k) => q + a * u[k], 0),
        tau = (B + Math.sqrt(B * B + A * len(d) ** 2)) / A;
      near(e.time, t0 + tau, 1e-4, `v = ${v}, сообщение ${e.facts.message}`);
      near(e.facts.delay, tau, 1e-4, 'задержка');
      assert.ok(e.causes.includes(sent.id), 'причина — отправка');
      n++;
    }
    assert.ok(n >= 2);
  }
});

test('§10.1 front: доля такта, на которой фронт догоняет точку; прошёл — −1, впереди — null', () => {
  const h = 0.1;
  near(front({ x: [0, 0, 0], t: 0, c: 1 }, [1.05, 0, 0], [1.05, 0, 0], 1, h), 0.5, 1e-9);
  const q = front({ x: [0, 0, 0], t: 0, c: 1 }, [1.05, 0, 0], [1.1, 0, 0], 1, h);
  near(1.05 + 0.05 * q, 1 + h * q, 1e-9);
  assert.equal(front({ x: [0, 0, 0], t: 0, c: 1 }, [0.5, 0, 0], [0.5, 0, 0], 1, h), -1);
  assert.equal(front({ x: [0, 0, 0], t: 0, c: 1 }, [9, 0, 0], [9, 0, 0], 1, h), null);
});

test('T27 уничтожение передатчика и его планеты не отзывает посланное', () => {
  const mk = () => {
      const s = session(make(flat([{}, {}])));
      while (!s.k('message.sent').some(e => e.participants[0] === 'g0001')) s.ticks(1);
      return s;
    },
    a = mk(),
    b = mk();
  b.do('group.remove', { id: 'g0001' });
  b.do('body.remove', { id: 'b0002' });
  a.go(5);
  b.go(5);
  const get = s => s.k('message.received').find(e => e.participants[0] === 'g0002');
  assert.ok(get(b), 'сообщение пропало вместе с отправителем');
  assert.equal(get(b).time, get(a).time);
  assert.ok(foreign(b.g(2), 'g0001').length > 0);
  const t = get(b).time;
  assert.equal(
    b.k('message.received').filter(e => e.participants[0] === 'g0002' && e.time > t + 3).length,
    0,
    'погибший больше не шлёт'
  );
});

test('T27 нет канала — не узнает; снятый канал не отменяет посланного; нет радио у получателя — message.missed', () => {
  const none = session(make(flat([{}, { tech: RADIO }], { links: [] }))).go(8);
  assert.equal(none.k('message.sent').length, 0);
  assert.equal(foreign(none.g(2), 'g0001').length, 0);
  const deaf = session(make(flat([{}, { tech: ['writing'] }])))
    .do('group.order', { id: 'g0002', deed: 'rest' })
    .go(8);
  assert.ok(deaf.k('message.missed').length > 0);
  assert.equal(foreign(deaf.g(2), 'g0001').length, 0);
  assert.equal(deaf.k('message.missed')[0].participants[0], 'g0002');
  const mute = session(make(flat([{ tech: ['writing'], energy: 8 }, {}])));
  let early = 0;
  for (let i = 0; i < 80; i++) {
    const had = mute.g(1).tech.includes('radio'),
      n = mute.events.length;
    mute.go(0.1);
    if (!had && !mute.g(1).tech.includes('radio')) {
      early++;
      assert.ok(
        !kinds(mute.events.slice(n), 'message.sent').some(e => e.participants[0] === 'g0001'),
        'без радио не послать'
      );
    }
  }
  assert.ok(early > 3);
  const cut = session(make(flat([{}, {}])));
  while (!cut.k('message.sent').length) cut.ticks(1);
  cut.do('group.link', { a: 'g0001', b: 'g0002', on: false }).go(5);
  assert.ok(cut.k('message.received').length > 0);
  const last = Math.max(...cut.k('message.sent').map(e => e.time));
  assert.ok(last < 1, 'после снятия канала новых сообщений нет');
});

test('T27 потеря архива: пропадает недоставленное, доставленное другим живёт и не возвращается само', () => {
  const s = session(make(flat([{}, {}]))).go(5),
    shared = new Set(foreign(s.g(2), 'g0001').map(r => r.id)),
    own = s
      .g(1)
      .archive.filter(r => r.by === 'g0001')
      .map(r => r.id),
    flying = new Set(s.w.society.messages.flatMap(m => m.records.map(r => r.id))),
    lonely = own.filter(id => !shared.has(id) && !flying.has(id));
  assert.ok(shared.size > 0 && lonely.length > 0, `${shared.size}, ${lonely.length}`);
  s.do('group.link', { a: 'g0001', b: 'g0002', on: false }).do('archive.lose', { id: 'g0001' });
  assert.equal(s.g(1).archive.length, 0);
  assert.ok(s.g(1).hypotheses.length === 0, 'выводы без записей не держатся');
  s.go(5);
  const everyone = new Set(s.w.society.groups.flatMap(g => g.archive.map(r => r.id)));
  for (const id of lonely) assert.ok(!everyone.has(id), `${id} вернулась`);
  for (const id of shared) assert.ok(everyone.has(id));
  assert.ok(s.k('archive.lost')[0].facts.records >= own.length);
});

test('T27 зонд: записи становятся известны только по прибытии; срок — путь/скорость; уничтожение отправителя не мешает', () => {
  const s = session(make(flat([{ tech: ALL }, { tech: [], energy: 50 }], { links: [], params: { probeSpeed: 10 } })));
  s.go(1).do('group.order', { id: 'g0001', deed: 'probe', args: { to: 'b0003', cargo: 'records' } });
  while (!s.k('probe.sent').length) {
    s.ticks(1);
    assert.ok(s.w.tick < 2000);
  }
  const sent = s.k('probe.sent')[0];
  assert.ok(sent.facts.records > 0);
  s.do('group.remove', { id: 'g0001' }).do('body.remove', { id: 'b0002' });
  while (!s.k('probe.arrived').length) {
    assert.equal(foreign(s.g(2), 'g0001').length, 0, 'узнали до прилёта');
    s.ticks(1);
    assert.ok(s.w.tick < 3000, 'зонд не долетел');
  }
  const got = s.k('probe.arrived')[0];
  near(got.time - sent.time, 30 / 10, 0.01, 'время полёта');
  const r = foreign(s.g(2), 'g0001');
  assert.ok(r.length > 0 && r.length <= 5, 'без письменности — не больше пяти');
  for (const q of r) {
    assert.equal(q.via, 'probe');
    assert.ok(q.received >= got.time - 0.01);
  }
});

test('T27 зонд к исчезнувшему телу — probe.lost, знание не появляется', () => {
  const s = session(make(flat([{ tech: ALL }, {}], { links: [], params: { probeSpeed: 10 } })));
  s.go(1).do('group.order', { id: 'g0001', deed: 'probe', args: { to: 'b0003' } });
  while (!s.k('probe.sent').length) s.ticks(1);
  s.do('body.remove', { id: 'b0003' }).go(5);
  assert.equal(s.k('probe.lost').length, 1);
  assert.equal(s.k('probe.arrived').length, 0);
  assert.equal(s.w.society.probes.length, 0);
});

test('T25 миграция отличима от зарождения: life.arrived, origin migration, предок назван, λ0 = 0', () => {
  const c = flat([{ tech: ALL }], {
    links: [],
    params: { probeSpeed: 10, life: 'on', lambda0: 0, mutation: 0 },
    x: [[2, 0, 0], [6, 0, 0]],
  });
  c.life = [{ body: 'b0002', water: 0.7, lines: [{ n: 200 }] }];
  const s = session(make(c));
  s.do('group.order', { id: 'g0001', deed: 'probe', args: { to: 'b0003', cargo: 'life' } }).go(4);
  assert.equal(s.k('life.origin').length, 0);
  assert.equal(s.k('life.arrived').length, 1, JSON.stringify(s.k('probe.arrived').map(e => e.facts)));
  const there = s.w.life.list.find(h => h.body === 'b0003'),
    l = [...there.lines, ...there.past][0];
  assert.equal(l.origin, 'migration');
  assert.equal(l.parent, 'l0001');
  assert.ok(population(s.w.life.list.find(h => h.body === 'b0002')) > 0);
});

test('§10.1 наблюдение относится к прошлому: event = received − путь света, event < received', () => {
  const s = session(make(flat([{}], { links: [], x: [[20, 0, 0]] }))).go(4),
    own = s.g(1).archive.filter(r => r.topic === 'flux');
  assert.ok(own.length > 3);
  for (const r of own) {
    near(r.event, r.received - 2, 0.02, 'возраст света');
    assert.ok(r.span >= 0 && r.limit >= 0 && r.noise >= 0 && r.device);
  }
  const mean = own.reduce((q, r) => q + r.value, 0) / own.length;
  near(mean, 1 / (4 * Math.PI), 0.002, 'поток приведён к расстоянию');
  // звезда погасла (удалена): до прихода тьмы наблюдатель видит прежний свет
  s.do('body.remove', { id: 'b0001' });
  const t0 = s.w.tick / 240;
  s.go(1.8);
  const still = s.g(1).archive.filter(r => r.topic === 'flux' && r.received > t0 + 0.05);
  assert.ok(still.length > 0 && still.every(r => !r.missed && r.value > 0.05), 'свет, вышедший раньше, ещё идёт');
  s.go(2);
  const after = s.g(1).archive.filter(r => r.topic === 'flux' && r.received > t0 + 2.15);
  assert.ok(
    after.every(r => r.missed || r.value < 0.01),
    'потом — не зарегистрировано'
  );
});

test('§9.3 техника: предпосылки, закрытый набор, цена списывается', () => {
  for (const [k, t] of Object.entries(TECHS)) {
    assert.ok(t.cost > 0 && t.upkeep > 0 && t.effect, k);
    assert.ok(t.needs.every(n => TECHS[n]));
    if (t.needs.length) assert.equal(techClosed([k]), false);
  }
  assert.equal(techClosed(ALL), true);
  assert.equal(createWorld(flat([{ tech: ['radio'] }], { links: [] })).world, null);
  assert.equal(createWorld(flat([{ tech: ['телепортация'] }], { links: [] })).world, null);
  const s = session(make(flat([{ tech: [], energy: 300, goal: 'know' }], { links: [], x: [[2, 0, 0]] })));
  const had = new Set();
  for (let i = 0; i < 4800; i++) {
    const e0 = s.g(1).energy,
      n = s.events.length;
    s.ticks(1);
    for (const e of kinds(s.events.slice(n), 'tech.gained')) {
      const k = e.facts.tech;
      assert.ok(
        TECHS[k].needs.every(q => had.has(q)),
        `${k} без предпосылок`
      );
      if (k === 'physics') assert.ok(s.k('claim.confirmed').length > 0, 'физика без проверенной гипотезы');
      assert.ok(e0 - s.g(1).energy > TECHS[k].cost - 1.5, `${k}: списано ${e0 - s.g(1).energy}`);
      had.add(k);
    }
  }
  assert.ok(had.size >= 4, [...had].join());
});

test('§9.3 умение без средств на содержание теряется; зависящие от него — раньше него', () => {
  const s = session(make(flat([{ energy: 0.5, people: 300 }], { links: [], x: [[60, 0, 0]] })));
  for (let i = 0; i < 2400 && s.g(1); i++) {
    s.ticks(1);
    if (s.g(1)) assert.ok(techClosed(s.g(1).tech), s.g(1).tech.join());
  }
  assert.ok(s.k('tech.lost').length > 0);
});

test('§9.3 утрата письменности: в памяти остаются последние пять записей', () => {
  const s = session(make(flat([{ tech: ['writing'], energy: 30 }], { links: [], x: [[30, 0, 0]] })));
  while (!s.k('tech.lost').some(e => e.facts.tech === 'writing')) {
    s.ticks(1);
    assert.ok(s.w.tick < 5000);
  }
  s.go(0.5);
  assert.ok(s.g(1).archive.length <= 5, `через 0,5 времени после утраты записей ${s.g(1).archive.length}`);
});

test('§9.3 измеримый эффект каждого умения', () => {
  const alone = (tech, more = {}, opt = {}) =>
    session(make(flat([{ tech, ...more }], { links: [], x: [[2, 0, 0]], ...opt })));
  // письменность: архив длиннее пяти
  const mute = alone([], { energy: 1, goal: 'know' }, { x: [[30, 0, 0]] });
  for (let i = 0; i < 20; i++) {
    mute.go(0.1);
    assert.ok(!mute.g(1) || mute.g(1).tech.includes('writing') || mute.g(1).archive.length <= 5);
  }
  assert.ok(alone(['writing']).go(4).g(1).archive.length > 5);
  // оптика: погрешность вдесятеро меньше, и не только на словах
  const noise = tech => {
      const s = alone(tech, { energy: 1000 });
      for (let i = 0; i < 25; i++) {
        s.do('group.order', { id: 'g0001', deed: 'observe' });
        s.do('group.edit', { id: 'g0001', set: { tech } });
        s.go(0.1);
      }
      return s.g(1).archive.filter(r => r.topic === 'flux');
    },
    dull = noise(['writing']),
    sharp = noise(['writing', 'optics']);
  near(dull[0].noise / sharp[0].noise, 10, 0.01);
  const sd = a => {
    const m = a.reduce((q, r) => q + r.value, 0) / a.length;
    return Math.sqrt(a.reduce((q, r) => q + (r.value - m) ** 2, 0) / (a.length - 1)) / m;
  };
  assert.ok(dull.length > 12 && sharp.length > 12);
  assert.ok(sd(dull) / sd(sharp) > 4, `${sd(dull)} и ${sd(sharp)}`);
  // энергетика: приход вдвое больше. Покой, расход одинаков с точностью до содержания
  const gain = tech => {
      const s = alone(tech, { energy: 100, people: 200 }, { x: [[1, 0, 0]] });
      s.do('group.order', { id: 'g0001', deed: 'rest' }).go(0.5);
      return s.g(1).energy - 100 + 0.5 * tech.reduce((q, k) => q + TECHS[k].upkeep, 0);
    },
    dark = (() => {
      const s = alone(['writing'], { energy: 100, people: 200 }, { x: [[1, 0, 0]], star: { kind: 'body' } });
      s.do('group.order', { id: 'g0001', deed: 'rest' }).go(0.5);
      return s.g(1).energy - 100 + 0.5 * TECHS.writing.upkeep;
    })();
  near((gain(['writing', 'power']) - dark) / (gain(['writing']) - dark), 2, 0.1, 'отношение прихода');
  // физика: предсказание конца звезды; вычисления: модель уменьшает погрешность вдвое
  const dying = { params: { evolution: 'on', tau0: 400 }, star: { m: 2, star: { fuel: 0.1 } } },
    sees = (tech, model) => {
      const s = alone(tech, {}, dying);
      if (model) s.do('group.order', { id: 'g0001', deed: 'model' });
      s.go(2);
      return s;
    };
  const learner = sees(RADIO),
    learnt = learner.k('tech.gained').find(e => e.facts.tech === 'physics')?.time ?? Infinity;
  for (const e of learner.k('group.foresaw')) assert.ok(e.time >= learnt, 'предсказание без физики');
  const first = (tech, energy, wantModel) => {
    const q = session(make(flat([{ tech, energy, people: 50 }], { links: [], x: [[4, 0, 0]], ...dying })));
    q.go(2);
    const e = q.k('group.foresaw').find(z => (q.k('group.modelled')[0]?.time ?? Infinity) < z.time === wantModel);
    assert.ok(e, `нет предсказания, модель: ${wantModel}`);
    return e.facts.error;
  };
  near(first([...RADIO, 'physics'], 15, false) / first(ALL, 5000, true), 2, 0.1, 'отношение погрешностей');
  // полёты: без них зонда нет
  const no = alone(
    ALL.filter(k => k !== 'flight'),
    { energy: 20 },
    {
      x: [[30, 0, 0], [36, 0, 0]],
    }
  );
  const r = no.try('group.order', { id: 'g0001', deed: 'probe', args: { to: 'b0003' } });
  if (r.accepted.length) {
    no.w = r.world;
    no.go(1);
  }
  assert.equal(no.k('probe.sent').length, 0);
});

test('§9.3 гипотеза строится по трём записям, проверяется только позднейшими, каждая запись — один раз', () => {
  const s = session(make(flat([{ goal: 'know' }], { links: [], x: [[2, 0, 0]] })));
  let best = 0;
  for (let i = 0; i < 200; i++) {
    s.go(0.1);
    const g = s.g(1);
    for (const h of g.hypotheses) {
      const all = g.archive.filter(r => r.topic === 'flux' && r.about === h.about && !r.missed),
        later = all.filter(r => r.received > h.made - 1e-9 && !h.used.includes(r.id));
      best = Math.max(best, h.hits + h.misses);
      assert.ok(
        h.hits + h.misses <= s.k('group.observed').filter(e => e.time >= h.made - 1e-9).length,
        `на ${s.w.tick}: проверок ${h.hits + h.misses}, а измерений с ${h.made} — ${s.k('group.observed').filter(e => e.time >= h.made - 1e-9).length}, записей ${later.length}`
      );
    }
  }
  assert.ok(best > 0);
  const m = s.k('claim.made')[0];
  assert.ok(s.k('group.observed').filter(e => e.time <= m.time).length >= 3);
});

test('§9.3 проверок у гипотезы не больше, чем записей, и при обмене между группами', () => {
  const s = session(
      make(
        flat([{}, { body: 'b0002' }, {}], {
          links: [[1, 2], [1, 3], [2, 3]],
          x: [[2, 0, 0], [3, 0, 0], [4, 0, 0]],
        })
      )
    ),
    bad = [];
  for (let i = 0; i < 100 && !bad.length; i++) {
    s.go(0.1);
    const all = s.k('group.observed').length;
    for (const g of s.w.society.groups)
      for (const h of g.hypotheses)
        if (h.hits + h.misses > all)
          bad.push(`такт ${s.w.tick}, ${g.id}: проверок ${h.hits + h.misses}, всех измерений в мире ${all}`);
  }
  assert.deepEqual(bad, []);
});

test('§9.3 trend: знак наклона по записям; ошибочная гипотеза опровергается новыми данными', () => {
  const rec = (slope, i) => ({
    topic: 'flux',
    about: 'b0001',
    event: i * 0.1,
    received: i * 0.1 + 0.1,
    value: Math.exp(slope * i * 0.1),
    error: 1e-6,
    missed: false,
    id: 'r' + i,
    by: 'g0001',
    repeats: 1,
    span: 0,
  });
  const t = k => trend([0, 1, 2, 3, 4].map(i => rec(k, i)));
  assert.ok(t(0.5).slope > 0.2);
  assert.ok(t(-0.5).slope < -0.2);
  assert.ok(Math.abs(t(0).slope) < 1e-3);
  const r = run(make(questionConfig()), 4800),
    no = kinds(r.events, 'claim.refuted');
  assert.ok(no.length > 0, 'звезда изменилась, а вывод «не меняется» устоял');
  const giant = kinds(r.events, 'star.giant')[0];
  assert.ok(no[0].time > giant.time || kinds(r.events, 'claim.made')[0].facts.claim !== 'steady');
});

test('§9.3 независимое открытие и разногласие групп возможны; без обмена независимость указана', () => {
  const s = session(
      make(
        flat([{}, {}], {
          links: [],
          x: [[2, 0, 0], [3, 0, 0]],
        })
      )
    ).go(8),
    yes = s.k('claim.confirmed');
  assert.ok(new Set(yes.map(e => e.participants[0])).size === 2);
  assert.ok(
    yes.slice(1).some(e => e.facts.independent === true),
    'второй пришёл сам'
  );
  const chat = session(make(flat([{}, { energy: 5000, body: 'b0002' }], { x: [[2, 0, 0]] }))).go(8);
  assert.ok(chat.k('message.received').length > 0);
  for (const e of chat.k('claim.confirmed')) {
    const other = chat
      .k('message.received')
      .find(
        m =>
          m.participants[0] === e.participants[0] &&
          m.time <= chat.k('claim.made').find(q => q.participants[0] === e.participants[0]).time
      );
    if (other) assert.equal(e.facts.independent, false, 'обмен был до вывода');
  }
  const fights = ['a', 'b', 'c', 'd', 'e', 'f'].flatMap(seed =>
    kinds(run(make(lastLightConfig({ seed })), 4000).events, 'claim.disputed')
  );
  assert.ok(fights.length > 0);
  for (const e of fights) assert.notEqual(e.facts.mine, e.facts.theirs);
});

test('§9.3 цивилизация исчезает, а жизнь остаётся', () => {
  const c = flat([{ energy: 20 }], {
    links: [],
    x: [[1, 0, 0]],
    params: { life: 'on', lambda0: 0, mutation: 0 },
    climate: { north: 375, south: 375, hot: 323, cold: 273, capacity: 1000 },
  });
  c.life = [{ body: 'b0002', water: 1, lines: [{ n: 200, traits: { tOpt: 370, tWidth: 60, spores: 0.9 } }] }];
  const s = session(make(c)).go(20);
  assert.equal(s.w.society.groups.length, 0, JSON.stringify(s.g(1) && [s.g(1).people, s.g(1).energy]));
  const e = s.k('society.ended');
  assert.equal(e.length, 1);
  assert.ok(e[0].facts.life > 0);
  assert.ok(population(s.w.life.list[0]) > 0);
  assert.ok(e[0].causes.length);
});

test('§9.3 сюжет: медленный фронт — предупреждение спасает, без канала — нет', () => {
  const go = link => {
      const s = session(make(observatoriesConfig({ link }))).ticks(1400);
      return s;
    },
    yes = go(true),
    no = go(false),
    hit = (s, g) => s.k('front.hit').find(e => e.participants[0] === g);
  assert.ok(hit(yes, 'g0001').time < hit(yes, 'g0002').time);
  const warn = yes.k('message.received').find(e => e.participants[0] === 'g0002' && e.facts.warning);
  assert.ok(warn && warn.time < hit(yes, 'g0002').time);
  assert.equal(hit(yes, 'g0002').facts.sheltered, true);
  assert.equal(hit(no, 'g0002').facts.sheltered, false);
  assert.ok(hit(yes, 'g0002').facts.left > hit(no, 'g0002').facts.left);
  near(hit(yes, 'g0002').time, hit(no, 'g0002').time, 0.01, 'фронт от связи не зависит');
});

test('§9.3 сюжет: сигнал не быстрее фронта выигрыша не даёт', () => {
  // скорость фронта измеряется по двум попаданиям; «физика» убрана, чтобы не было предсказания заранее
  const cfg = (link, c) => {
      const q = observatoriesConfig({ link, c });
      q.society.groups[0].tech = RADIO;
      return q;
    },
    hits = s => ['g0001', 'g0002'].map(g => s.k('front.hit').find(e => e.participants[0] === g));
  const probe = session(make(cfg(false, 200))).ticks(1400),
    [a, b] = hits(probe),
    v = 30 / (b.time - a.time);
  assert.ok(v > 1 && v < 200, `фронт ${v}`);
  for (const c of [v, v / 2]) {
    const yes = session(make(cfg(true, c))).ticks(1400),
      no = session(make(cfg(false, c))).ticks(1400),
      [, y] = hits(yes),
      [, n] = hits(no);
    assert.ok(y && n);
    assert.ok(
      !yes.k('message.received').some(e => e.participants[0] === 'g0002' && e.facts.warning && e.time < y.time),
      'предупреждение обогнало фронт'
    );
    assert.equal(y.facts.sheltered, n.facts.sheltered);
    assert.equal(y.facts.left, n.facts.left, `c = ${c}`);
  }
});

test('T27 группа по свету узнаёт о вспышке не раньше, чем свет дошёл', () => {
  const s = session(make(observatoriesConfig())).ticks(500),
    nova = s.k('star.supernova')[0],
    saw = s.k('group.saw').find(e => e.participants[0] === 'g0001');
  near(saw.time, nova.time + 30 / 200, 0.005);
  assert.ok(saw.causes.includes(nova.id));
  assert.ok(
    !s.events.some(
      e =>
        e.kind === 'message.sent' &&
        e.time < saw.time &&
        e.facts.warning &&
        !s.k('group.foresaw').some(q => q.time <= e.time)
    )
  );
});

test('§9.3 обмен запасом по просьбе: исполняется один раз и не из ничего', () => {
  const s = session(
    make(
      flat(
        [
          { energy: 400, tech: ALL },
          { energy: 1, body: 'b0002', tech: ['writing'] },
        ],
        { x: [[2, 0, 0]] }
      )
    )
  );
  s.do('group.order', { id: 'g0001', deed: 'trade', args: { to: 'g0002', share: 0.5 } });
  const sum = () => s.w.society.groups.reduce((q, g) => q + g.energy, 0),
    e0 = sum();
  while (s.g(1).order) {
    s.ticks(1);
    assert.ok(s.w.tick < 480, 'просьба не исполнена');
  }
  assert.ok(s.g(2).energy > 50, `получил ${s.g(2).energy}`);
  assert.ok(sum() <= e0 + 20, `${sum()} из ${e0}`);
});

test('§9.3 приказ rest держится, пока не снят', () => {
  const q = session(make(flat([{}], { links: [], x: [[2, 0, 0]] })));
  q.do('group.order', { id: 'g0001', deed: 'rest' }).go(3);
  assert.equal(q.g(1).last, 'rest');
  assert.equal(q.g(1).archive.length, 0);
  q.do('group.order', { id: 'g0001', deed: null }).go(2);
  assert.ok(q.g(1).archive.length > 0);
});

test('§9.3 переселение: люди не удваиваются', () => {
  const s = session(
    make(
      flat([{ tech: ALL, people: 400 }], {
        links: [],
        x: [[2, 0, 0], [8, 0, 0]],
        params: { probeSpeed: 10 },
      })
    )
  );
  s.do('group.order', { id: 'g0001', deed: 'migrate', args: { to: 'b0003', share: 0.5 } });
  let before;
  while (!s.k('probe.sent').length) {
    before = s.g(1).people;
    s.ticks(1);
    assert.ok(s.w.tick < 480);
  }
  const n = s.k('probe.sent')[0].facts.people;
  near(before - n, s.g(1).people, 3);
  s.go(1);
  const g = s.w.society.groups.find(q => q.body === 'b0003');
  assert.ok(g);
  near(g.people, n, 0.1 * n);
  assert.deepEqual(g.parents, ['g0001']);
});

test('D07 смена задания обществ: прежнее закрыто, проверок не осталось; вопрос остаётся открытым по сроку', () => {
  const s = session(make(lastLightConfig()));
  s.do('task.start', { kind: 'society.lastlight', args: { star: 'b0001', after: 1 } })
    .go(1)
    .do('task.start', { kind: 'society.question', args: { group: 'g0001' }, deadline: 0.2 });
  const old = s.w.tasks[0];
  assert.equal(old.status, 'cancelled');
  s.go(20);
  assert.deepEqual(s.w.tasks[0], old);
  assert.equal(s.w.tasks.length, 2);
  assert.equal(s.k('task.done').filter(e => e.facts.attempt === old.attempt).length, 0);
  const q = session(make(questionConfig()));
  q.do('task.start', { kind: 'society.question', args: { group: 'g0001', deadline: 0.15 } }).go(3);
  assert.equal(q.w.tasks.at(-1).status, 'open', JSON.stringify(q.w.tasks.at(-1)));
});

test('T27 детерминизм: файл посреди опыта, ветвь, область космоса', () => {
  for (const [c, n, cuts] of [
    [lastLightConfig, 4000, [97, 241, 1027, 2000]],
    [observatoriesConfig, 1600, [100, 340, 372, 511, 700]],
  ]) {
    const whole = run(make(c()), n);
    let w = make(c());
    const es = [];
    for (const t of [...cuts, n]) {
      const r = run(w, t - w.tick);
      es.push(...r.events);
      const f = worldFile(r.world);
      assert.ok(schema(clone(f)), JSON.stringify(schema.errors?.slice(0, 2)));
      const q = readFile(JSON.stringify(f));
      assert.ok(q.world, `${t}: ${JSON.stringify(q.diagnostics)}`);
      w = q.world;
    }
    assert.equal(physicalHash(w), physicalHash(whole.world));
    assert.deepEqual(es, whole.events);
  }
  const tl = createTimeline(make(observatoriesConfig()));
  advance(tl, 200);
  const b = fork(tl, { from: 'main', tick: 200, name: 'без канала' });
  tl.active = b.id;
  issue(tl, cmd('group.link', { a: 'g0001', b: 'g0002', on: false }, { tick: 200, seq: 1e6 }));
  advance(tl, 1000);
  tl.active = 'main';
  advance(tl, 1000);
  const left = x => x.head.society.groups.find(g => g.id === 'g0002')?.people ?? 0;
  assert.ok(left(tl.branches.get('main')) > left(tl.branches.get(b.id)));
  assert.ok(
    restoreExperiment(readFile(JSON.stringify(experimentFile(tl, { title: 'x' }))).data).report.every(
      q => q.match === true
    )
  );
  const { scenario, ...config } = observatoriesConfig(),
    r = run(
      make({
        profile: 'cosmic.v1',
        seed: 'k',
        cosmos: { domains: [{ name: 'а', x: [0, 0, 0], per: { num: 4, den: 1 }, config }] },
      }),
      300
    );
  assert.equal(physicalHash(r.world.cosmos.domains[0].world), physicalHash(run(make(config), 1200).world));
  assert.ok(r.events.some(e => e.kind === 'group.saw' && e.domain === 'd1'));
});

test('§9.3 команды обществ: негодный payload — отказ с path, мир прежний', () => {
  const w = run(make(lastLightConfig()), 100).world,
    any = [null, 'x', 5, [], {}],
    G = { id: 'g0001' };
  const bad = {
    'group.add': [
      ...any,
      { body: 'b0099' },
      { body: 'b0003', people: NaN },
      { body: 'b0003', people: -1 },
      { body: 'b0003', people: 1.5 },
      { body: 'b0003', people: '5' },
      { body: 'b0003', energy: -1 },
      { body: 'b0003', energy: Infinity },
      { body: 'b0003', goal: 'рай' },
      { body: 'b0003', tech: 'writing' },
      { body: 'b0003', tech: ['radio'] },
      { body: 'b0003', tech: ['writing', 'writing'] },
      { body: 'b0003', tech: [null] },
      { body: 'b0003', name: 7 },
      { body: 'b0003', foo: 1 },
    ],
    'group.edit': [
      ...any,
      { ...G },
      { ...G, set: null },
      { ...G, set: 'x' },
      { ...G, set: { people: NaN } },
      { ...G, set: { people: -5 } },
      { ...G, set: { energy: '5' } },
      { ...G, set: { goal: 1 } },
      { ...G, set: { tech: ['flight'] } },
      { ...G, set: { archive: [] } },
      { ...G, set: { foo: 1 } },
      { id: 'g0099', set: { people: 5 } },
      { ...G, set: { people: 5 }, foo: 1 },
    ],
    'group.remove': [...any, { id: 'g0099' }, { ...G, foo: 1 }],
    'group.link': [
      ...any,
      { a: 'g0001', b: 'g0001' },
      { a: 'g0001', b: 'g0099' },
      { a: 'g0001', b: 'g0002', on: 'нет' },
      { a: 'g0001', b: 'g0002', on: false, foo: 1 },
    ],
    'group.order': [
      ...any,
      { ...G },
      { ...G, deed: 'летать' },
      { ...G, deed: 5 },
      { ...G, deed: 'constructor' },
      { ...G, deed: 'probe', args: 'x' },
      { ...G, deed: 'probe', args: { to: 'b0099' } },
      { ...G, deed: 'learn', args: { tech: 'магия' } },
      { ...G, deed: 'trade', args: { to: 'g0002', share: NaN } },
      { ...G, deed: 'trade', args: { to: 'g0002', share: -1 } },
      { ...G, deed: 'trade', args: { to: 'g0002', share: 2 } },
      { ...G, deed: 'probe', args: { to: 'b0004', cargo: 'золото' } },
      { ...G, deed: 'rest', foo: 1 },
    ],
    'archive.lose': [...any, { id: 'g0099' }, { ...G, foo: 1 }],
  };
  const miss = [],
    extra = [];
  for (const [k, list] of Object.entries(bad))
    for (const p of list) {
      let r;
      try {
        r = apply(w, [cmd(k, p, { tick: w.tick })]);
      } catch (e) {
        miss.push([k, JSON.stringify(p), 'бросает: ' + e.message]);
        continue;
      }
      const e = r.diagnostics.filter(d => d.severity === 'error');
      if (
        !e.length ||
        !e.every(d => typeof d.path === 'string' && d.path) ||
        r.accepted.length ||
        physicalHash(r.world) !== physicalHash(w)
      )
        (p && typeof p === 'object' && 'foo' in p ? extra : miss).push([k, JSON.stringify(p), e.length]);
    }
  assert.deepEqual({ miss, 'чужое поле принято': extra.map(x => x[0]) }, { miss: [], 'чужое поле принято': [] });
});

test('§14.2 испорченные поля society: чтение не бросает, принятое согласно со схемой и живёт', () => {
  let w = run(make(lastLightConfig()), 400).world;
  while (!w.society.messages.length || !w.society.probes.length) {
    w = step(w).world;
    assert.ok(w.tick < 2000);
  }
  w = apply(w, [cmd('group.order', { id: 'g0001', deed: 'rest' }, { tick: w.tick })]).world;
  const base = clone(worldFile(w));
  for (const g of base.world.society.groups) {
    g.archive = g.archive.slice(0, 200);
  }
  const bad = [],
    soft = new Set(),
    paths = [],
    seen = new Set();
  const walk = (v, p) => {
    const key = p.join('.').replace(/\d+/g, '*');
    if (!seen.has(key)) {
      seen.add(key);
      paths.push(p);
    }
    if (Array.isArray(v)) v.slice(0, 2).forEach((x, i) => walk(x, [...p, i]));
    else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], [...p, k]);
  };
  walk(base.world.society, []);
  const until = Date.now() + 25000;
  let n = 0;
  for (const path of paths)
    for (const v of [null, 'x', 'g0099', 'b0099', -1, 1e308, [], {}, true, undefined]) {
      if (Date.now() > until) break;
      n++;
      const g = clone(base);
      let o = g.world,
        k = 'society';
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
        const q = run(r.world, 120).world;
        if (q.society && /null|NaN/.test(JSON.stringify(q.society.groups.map(x => [x.people, x.energy, x.shelter]))))
          bad.push([at, v, 'NaN']);
      } catch (e) {
        bad.push([at, v, 'ход: ' + e.message]);
        continue;
      }
      if (!schema(clone(g))) soft.add(at);
    }
  assert.deepEqual(
    { bad: bad.slice(0, 25), 'чтение приняло, схема — нет': [...soft] },
    { bad: [], 'чтение приняло, схема — нет': [] }
  );
  assert.ok(n > 300, `успели ${n}`);
});

test('§14.2 мир сохраняется и читается сразу после удаления населённой планеты — и на паузе, и при выключенных законах', () => {
  const g = lastLightConfig(),
    life = { ...g, life: [{ body: 'b0003', lines: [{ n: 50 }] }], params: { ...g.params, life: 'on', lambda0: 0 } },
    minds = { ...g, minds: { carriers: [{ name: 'а', body: 'b0003' }] } },
    bad = [];
  for (const [name, c] of Object.entries({
    society: g,
    life: { ...life, society: undefined, params: { ...life.params, society: 'off' } },
    minds: { ...minds, society: undefined, params: { ...g.params, society: 'off' } },
  }))
    for (const off of [false, true]) {
      let w = run(make(c), 50).world;
      if (off && name !== 'minds') w = apply(w, [cmd('param.set', { name, value: 'off' }, { tick: w.tick })]).world;
      w = apply(w, [cmd('body.remove', { id: 'b0003' }, { tick: w.tick })]).world;
      for (const [when, x] of [
        ['на паузе', w],
        ['после хода', run(w, 30).world],
      ]) {
        const r = readFile(JSON.stringify(worldFile(x)));
        if (!r.world) bad.push(`${name}${off ? ', выключено' : ''}, ${when}: ${r.diagnostics[0].message}`);
      }
    }
  assert.deepEqual(bad, []);
});

test('§9.3 сверхновая или белый карлик при живой биосфере: фронт бьёт жизнь один раз, ход не обрывается', () => {
  for (const base of [observatoriesConfig(), questionConfig({ fuelTime: 1 })]) {
    const s = session(
      make({
        ...base,
        params: { ...base.params, life: 'on', lambda0: 0, mutation: 0, frontLimit: 1e-5 },
        life: [{ body: 'b0002', lines: [{ n: 200 }] }],
      })
    );
    s.ticks(base.scenario === 'question' ? 6000 : 1200);
    const hits = s.k('life.struck').filter(e => e.facts.by === 'front');
    assert.ok(hits.length <= 1);
    if (base.scenario !== 'question') assert.equal(hits.length, 1);
  }
});

test('§9.3 случайные общества: нет исключений, NaN, −0, отрицательных запасов, висячих причин', () => {
  let u = 4242;
  const rnd = () => (u = (u * 48271) % 2147483647) / 2147483647,
    pick = a => a[Math.floor(rnd() * a.length)],
    bad = [],
    until = Date.now() + 15000;
  let n = 0;
  const scan = (v, path, out) => {
      if (typeof v === 'number') {
        if (!Number.isFinite(v) || Object.is(v, -0)) out.push(`${path}: ${Object.is(v, -0) ? '−0' : v}`);
      } else if (v && typeof v === 'object') for (const k of Object.keys(v)) scan(v[k], `${path}.${k}`, out);
    },
    sets = [[], ['writing'], RADIO, ALL];
  while (n < 60 && Date.now() < until) {
    n++;
    const own = pick([
      observatoriesConfig({ seed: 's' + n, link: rnd() < 0.5, c: pick([5, 41, 200]) }),
      lastLightConfig({ seed: 's' + n, goal: pick(Object.keys(GOALS)) }),
      questionConfig({ seed: 's' + n, noise: pick([0, 0.05, 1]) }),
      flat(
        [
          { tech: pick(sets), energy: pick([0, 10, 1000]), people: pick([1, 200, 5000]) },
          { tech: pick(sets), energy: pick([0, 10, 1000]) },
        ],
        {
          seed: 's' + n,
          x: [[1, 0, 0], [3, 0, 0]],
          v: [[0, 1, 0], [0, 0.5, 0]],
        }
      ),
    ]);
    const { world, diagnostics } = createWorld({
      ...own,
      params: {
        ...own.params,
        life: pick(['on', 'off']),
        planStep: pick([0.01, 0.1, 1]),
        probeSpeed: pick([0.5, 2, 50]),
        shelterTime: pick([0.01, 0.5, 10]),
        frontLimit: pick([1e-9, 1e-3, 1]),
        groupCapacity: pick([10, 1000]),
        lambda0: 5,
        mindRate: 10,
        mindLevel: 1,
      },
    });
    if (!world) {
      bad.push([n, diagnostics[0]?.message]);
      continue;
    }
    let w = world;
    const known = new Set();
    try {
      for (let k = 0; k < 10; k++) {
        const g = () => pick(w.society?.groups ?? [])?.id ?? 'g0001',
          b = () => pick(w.entities)?.id ?? 'b0001';
        const q = pick([
          [
            'group.order',
            {
              id: g(),
              deed: pick(Object.keys(DEEDS)),
              args: pick([
                {},
                { to: b() },
                { to: g(), share: rnd() },
                { tech: pick(ALL) },
                { to: b(), cargo: pick(['records', 'life']) },
                { take: 1 },
              ]),
            },
          ],
          ['group.add', { body: b(), tech: pick(sets), people: pick([1, 100]) }],
          ['group.remove', { id: g() }],
          ['group.edit', { id: g(), set: { energy: pick([0, 500]), people: pick([1, 1000]) } }],
          ['group.link', { a: g(), b: g(), on: rnd() < 0.7 }],
          ['archive.lose', { id: g() }],
          ['body.remove', { id: b() }],
          ['param.set', { name: 'society', value: pick(['on', 'off']) }],
          ['param.set', { name: 'c', value: pick([1, 20, 1000]) }],
        ]);
        const a = apply(w, [cmd(...q, { tick: w.tick })]),
          r = run(a.world, pick([1, 100, 500]));
        w = r.world;
        for (const e of [...a.events, ...r.events]) {
          for (const x of e.causes) if (!known.has(x)) bad.push([n, e.kind, 'причина ' + x]);
          known.add(e.id);
        }
        const out = [];
        scan(w, 'w', out);
        scan(r.events, 'e', out);
        if (out.length) {
          bad.push([n, q[0], ...out.slice(0, 2)]);
          break;
        }
        if (!r.ok) {
          bad.push([n, 'остановка', w.halted?.code, w.halted?.message]);
          break;
        }
        for (const x of w.society?.groups ?? []) {
          if (
            x.energy < 0 ||
            x.people <= 0 ||
            !Number.isInteger(x.people) ||
            x.shelter < 0 ||
            x.shelter > 1 ||
            !techClosed(x.tech)
          )
            bad.push([n, q[0], x.id, x.energy, x.people, x.shelter, x.tech.join()]);
          if (w.params.society === 'on' && !w.entities.some(y => y.id === x.body)) bad.push([n, 'группа без планеты']);
          for (const r1 of x.archive)
            if (r1.event > r1.received + 1e-9 && r1.topic !== 'end') {
              bad.push([n, 'событие позже приёма', r1.topic, r1.event, r1.received]);
              break;
            }
        }
        if (bad.length > 10) break;
      }
      if (w.params.society !== 'off' && w.params.life !== 'off') {
        const f = worldFile(w),
          back = readFile(JSON.stringify(f));
        if (!back.world || physicalHash(back.world) !== physicalHash(w))
          bad.push([n, 'файл', back.diagnostics[0]?.message, back.diagnostics[0]?.path]);
        else if (!schema(clone(f))) bad.push([n, 'схема', schema.errors[0].instancePath, schema.errors[0].message]);
      }
    } catch (e) {
      bad.push([n, e.stack.split('\n').slice(0, 3).join(' ')]);
    }
  }
  assert.ok(n > 15, `миров ${n}`);
  const uniq = new Map(
    bad.map(x => [
      x
        .slice(1)
        .map(q => String(q).replace(/[\d.]+/g, '#'))
        .join(' '),
      x,
    ])
  );
  assert.deepEqual([...uniq.values()].slice(0, 14), []);
});

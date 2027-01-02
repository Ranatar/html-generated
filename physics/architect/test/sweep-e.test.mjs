// Проверка E: стыки механик разных выпусков и то, чего не доказывали тесты матрицы §16.1. Падающий тест — найденное расхождение.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run, step } from '../src/core/step.js';
import { PARAMS, PROFILES } from '../src/laws/params.js';
import { activeBranch, advance, createTimeline, fork, issue, worldAt } from '../src/history/timeline.js';
import { createSeries, startRun } from '../src/history/series.js';
import { experimentFile, readFile, restoreExperiment } from '../src/io/files.js';
import { readSeries, seriesFile } from '../src/io/series-file.js';
import { readLegacy, reconstruct } from '../src/io/legacy1.js';
import { packArchive, readArchive } from '../src/io/archive.js';
import { metricsCsv, report } from '../src/io/tables.js';
import { dossierFile, editDossier, equivalence, makeDossier, readDossier, runExperiment } from '../src/io/thesis.js';
import { readScenario, scenarioFile, verify } from '../src/scenarios/editor.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';
import {
  act,
  clone,
  cosmic,
  dirty,
  GAUGE,
  go,
  host,
  LAW,
  make,
  mixedCosmos,
  must,
  order,
  reload,
  rich,
  rng,
  sameFuture,
  SCHEMA,
} from './sweep-e-kit.mjs';
import { BUILD, command, tools } from './sweep-e-commands.mjs';

const of = (es, k) => es.filter(e => e.kind === k),
  count = Object.keys;
/** Ворота на пути тела: оно войдёт через несколько тактов. */
const trap = (w, id, more = {}) => {
  const b = w.entities.find(q => q.id === id),
    s = Math.hypot(...b.v);
  return must(w, 'gate.add', {
    a: { x: b.x.map((c, i) => c + b.v[i] * 0.03), n: b.v.map(c => -c / s), r: 0.2 },
    b: { x: [20, 5, 0], n: [0, 1, 0], r: 0.2 },
    delay: 0.5,
    ...more,
  });
};
const inside = w => {
  for (let i = 0; i < 20 && !w.structures.transit.length; i++) w = step(w).world;
  assert.equal(w.structures.transit.length, 1);
  return w;
};
const bare = o => rich({ structures: { gates: [], strings: [], zones: [] }, ...o });
const CRASH = {
  profile: 'orbital.dimensionless.v1',
  bodies: [
    { kind: 'body', name: 'Левый', m: 1, r: 0.1, x: [0, 0, 0], v: [0, 0, 0] },
    { kind: 'body', name: 'Правый', m: 1, r: 0.1, x: [0.5, 0, 0], v: [-3, 0, 0] },
  ],
};
const withCrash = () => ({ ...rich(), nested: { sims: [{ group: 'g0001', config: CRASH, rate: 2 }] } });

// ---------- найденные расхождения ----------
test('§7.2, §6.3 прибор в самом космосе и вспышка внутри области: мир не падает, а без канала прибор ничего не слышит', () => {
  for (const [key, kind] of [
    ['nova', 'optical'],
    ['merger', 'gravity'],
  ]) {
    const w = make(cosmic([{ name: 'А', x: [0, 0, 0], per: { num: 4, den: 1 }, config: SCENARIOS[key].config() }])),
      r = act(w, 'instrument.add', { kind, x: [1, 0, 0] });
    if (!r.accepted.length) continue;
    let z;
    try {
      z = run(r.world, 200);
    } catch (e) {
      assert.fail(`${key}: шаг — исключение «${e.message}»`);
    }
    assert.ok(z.ok);
    assert.equal(z.world.instruments[0].log.length, 0, `${key}: прибор космоса принял сигнал из изолированной области`);
  }
});
test('§12.3 время исхода в серии — по часам исходного мира, а не области или вложенного мира', () => {
  const nova = make(cosmic([{ name: 'А', x: [0, 0, 0], per: { num: 1, den: 4 }, config: SCENARIOS.nova.config() }])),
    direct = run(nova, 2400, r => of(r.events, 'star.supernova').length > 0),
    e = direct.events.at(-1);
  const s = createSeries({ world: nova, axes: [], seeds: 1, horizon: 30, event: 'star.supernova' }).series;
  s.work();
  const [row] = s.rows;
  assert.equal(row.outcome, 'event');
  assert.ok(
    Math.abs(row.t - e.at.t) <= 1 / 60 + 1e-9,
    `случилось при t = ${e.at.t}, в таблице ${row.t}, конец опыта ${row.end}`
  );
});
test('§12.3, §9.4 событие внутри вложенного мира не засчитано серией как исход мира хоста', () => {
  const s = createSeries({ world: make(withCrash()), axes: [], seeds: 1, horizon: 0.5, event: 'body.merged' }).series;
  s.work();
  assert.equal(
    s.rows[0].outcome,
    'none',
    `столкнулись тела потомка, а серия записала «столкновение» при t = ${s.rows[0].t} (конец опыта ${s.rows[0].end})`
  );
});
test('§9.4, §11.4 цель космоса не засчитывает события вложенного мира внутри области', () => {
  const goal = {
      label: 'Столкновение',
      combine: 'all',
      done: [{ type: 'event', kind: 'body.merged', count: 1 }],
      fail: [],
      hints: [],
    },
    hosted = must(make(withCrash()), 'task.start', { kind: 'scenario.goal', args: goal });
  assert.equal(go(hosted, 30).tasks[0].status, 'active', 'у мира с телами правило действует');
  const w = must(make(cosmic([{ name: 'А', x: [0, 0, 0], config: withCrash() }])), 'task.start', {
    kind: 'scenario.goal',
    args: goal,
  });
  assert.equal(go(w, 30).tasks[0].status, 'active', 'в космосе засчитано столкновение внутри потомка');
});
test('§12.1 хроника космоса называет тела вложенного мира их именами, а не именами тел области', () => {
  const e = of(run(make(cosmic([{ name: 'А', x: [0, 0, 0], config: withCrash() }])), 30).events, 'body.merged')[0];
  assert.match(e.id, /^d1:n0001:/);
  assert.equal(e.names.b0001, 'Левый');
  assert.equal(e.names.b0002, 'Правый');
});
test('T32, §10.1 внутренний наблюдатель: пакет не обходит местные имена — настоящий ID отвергнут, self принят', () => {
  const s = host();
  s.ask('new', { config: SCENARIOS.inner.config() });
  s.ask('stops', { on: false });
  s.ask('step', { n: 20 });
  const order = (id, more = {}) => ({
    kind: 'batch',
    payload: { commands: [{ kind: 'group.order', payload: { id, deed: 'observe', ...more } }] },
  });
  assert.equal(
    s.ask('command', { kind: 'group.order', payload: { id: 'g0001', deed: 'observe' } }).ok,
    false,
    'одиночная команда'
  );
  assert.equal(s.ask('command', order('g0001')).ok, false, 'настоящий ID принят в пакете');
  assert.equal(s.ask('command', order('self')).ok, true, 'местное имя в пакете отвергнуто');
});
test('T32, §10.1 внутренний наблюдатель: по ответу на пакет не узнать, сколько групп в мире', () => {
  const ask = to => {
    const s = host();
    s.ask('new', { config: SCENARIOS.inner.config() });
    return JSON.stringify(
      s.ask('command', {
        kind: 'batch',
        payload: { commands: [{ kind: 'group.order', payload: { id: 'g0001', deed: 'trade', args: { to } } }] },
      }).diagnostics
    );
  };
  assert.equal(ask('g0002'), ask('g0003'), 'существующая и несуществующая группы отвергаются по-разному');
});
test('T32, §11.1 исследователь не нащупывает скрытое тело бесплатными отказами: проба в него ведёт себя как проба в пустоту', () => {
  const c = SCENARIOS.hidden.config(),
    s = host();
  s.ask('new', { config: c });
  const at = x => s.ask('quote', { kind: 'study.probe', payload: { x, v: [0, 0, 0] } }).quote.ok;
  assert.equal(at([1, 1, 0]), true);
  assert.equal(at(c.bodies[1].x), true, 'предпросмотр выдаёт место скрытого тела и ничего не стоит');
});
test('§14.2, решение 6: −0 из правки не попадает в мир ни через одну механику', () => {
  const Z = -0,
    bad = [];
  for (const [kind, payload] of [
    ['zone.add', { x: [1, 0, 0], r: 1, drag: 1, from: Z }],
    ['zone.edit', { id: 'z001', set: { push: [Z, 0, 0.1] } }],
    ['string.add', { a: [1, 1, 1], b: [2, 1, 1], tension: Z }],
    ['string.edit', { id: 'l001', set: { a: [Z, 1, 1] } }],
    ['gate.edit', { id: 'h001', set: { delay: Z } }],
    ['group.add', { body: 'b0002', energy: Z }],
    ['group.edit', { id: 'g0001', set: { energy: Z } }],
    ['nest.pace', { id: 'n0001', rate: Z }],
    ['form.add', { kind: 'plasma', nodes: ['b0001'], charge: Z }],
    ['habitat.set', { body: 'b0002', set: { material: Z } }],
    ['life.implant', { body: 'b0002', n: 5, traits: { mut: Z } }],
    ['mind.link', { a: 'c0001', b: 'c0003', strength: Z }],
    ['instrument.add', { kind: 'gravity', x: [Z, 0, 0] }],
    ['body.edit', { id: 'b0002', set: { x: [Z, 3, 3] } }],
    ['param.set', { name: 'joinTime', value: Z }],
  ]) {
    const r = act(make(rich()), kind, payload),
      d = dirty({ ...r.world, pending: [] });
    if (d) bad.push(`${kind}: ${d}`);
  }
  assert.deepEqual(bad, []);
});
test('§14.1 файл космоса после возмущения газа проходит опубликованную схему', () => {
  reload(make(mixedCosmos()), true);
  reload(must(make(mixedCosmos()), 'grid.disturb', { amplitude: 0.5, length: 1 }), true);
});
test('§6.3, решение 65: общество внутри червоточины ждёт — без света не наблюдает и вестей не шлёт', () => {
  let w = inside(trap(go(make(bare()), 20), 'b0002', { delay: 2 }));
  w = go(w, 6);
  const r = run(w, 90),
    mine = r.events.filter(e => !e.domain && e.participants[0] === 'g0001').map(e => e.kind);
  assert.equal(r.world.structures.transit.length, 1);
  assert.deepEqual(
    [...new Set(mine)].filter(k => ['group.observed', 'message.sent', 'message.received', 'probe.sent'].includes(k)),
    []
  );
});
test('§14.1 отчёт перечисляет в условиях законы из файла: без них «модель с перечисленными законами» — другая модель', () => {
  const s = host();
  s.ask('new', { config: rich() });
  s.ask('stops', { on: false });
  s.ask('step', { n: 5 });
  const f = s.frame(),
    text = report({
      title: 'т',
      prediction: '',
      frame: f,
      series: new Map(),
      hash: 'x',
      engine: '0',
      units: f.units,
      num: String,
      describe: e => e.kind,
    });
  assert.ok(
    text.includes(LAW.title) || text.includes(LAW.id),
    'закон «Сопротивление среды» действует, а в отчёте его нет'
  );
});
test('T33 причина конца вложенного мира названа одинаково, убрали планету хоста на паузе или отложенной командой', () => {
  const w = go(make(rich()), 10),
    why = x => step(x).world.nested.sims[0].why,
    now = must(go(w, 5), 'body.remove', { id: 'b0002' }),
    later = go(must(w, 'body.remove', { id: 'b0002' }, 15), 5);
  assert.equal(why(now), why(later));
});

// ---------- матрица §16.1: чего не хватало ----------
test('T03 отмена импорта 1.0 сохраняет прежний мир, предупреждение названо', () => {
  const s = host();
  s.ask('new', { config: rich() });
  s.ask('step', { n: 5 });
  const h = s.ask('hash').hash,
    one = (type, x) => ({ type, position: [x, 0, 0], velocity: [0, 0, 0], mass: 1 }),
    r = s.ask('inspect', {
      text: JSON.stringify({ version: '1.0', objects: [one('star', 0), one('wormhole', 20), one('planet', 40)] }),
    });
  assert.ok(r.ok && r.kind === 'legacy' && r.diagnostics.some(d => d.severity === 'warning'));
  assert.equal(s.ask('hash').hash, h);
  s.ask('discard');
  assert.equal(s.ask('commit').ok, false);
  assert.equal(s.ask('hash').hash, h);
});
test('T04 нули файла 1.0 сохранены: топливо 0 остаётся нулём, а не полным запасом', () => {
  const r = readLegacy({
      version: '1.0',
      objects: [
        {
          type: 'star',
          position: [0, 0, 0],
          velocity: [0, 0, 0],
          mass: 10,
          fuelRemaining: 0,
          evolutionStage: 'main-sequence',
        },
      ],
    }),
    w = reconstruct(r.config).world;
  assert.ok(w);
  assert.equal(w.entities[0].star.fuel, 0, JSON.stringify(w.entities[0].star));
  assert.deepEqual(w.entities[0].v, [0, 0, 0]);
});
test('T07 полный мир R6: 30, 60, 120 кадров/с и без рендера — одни хеши, события и прогресс', () => {
  const play = fps => {
      const s = host();
      s.ask('new', { config: rich(), task: { kind: 'society.question', args: { group: 'g0002', deadline: 3 } } });
      s.ask('stops', { on: false });
      s.ask('speed', { value: 4 });
      if (fps) {
        s.ask('play', { on: true });
        for (let i = 0; i < 4000 && s.frame().headTick < 200; i++) s.tick(1000 / fps);
        s.ask('play', { on: false });
      }
      s.ask('step', { n: 260 - s.frame().headTick });
      const f = s.frame();
      return [f.tick, s.ask('hash').hash, f.tasks, f.eventCount, f.events];
    },
    base = play(0);
  assert.equal(base[0], 260);
  for (const fps of [30, 60, 120]) assert.deepEqual(play(fps), base, `${fps} кадров/с`);
});
test('T11, §12.2 ветвь, просмотр, отмена и файл опыта посреди всех механик, с отложенными командами', () => {
  for (const [cfg, seeds] of [[rich, 2], [mixedCosmos, 1]])
    for (let s = 1; s <= seeds; s++) {
      const t = tools(rng(s * 31)),
        tl = createTimeline(make(cfg())),
        seen = new Map();
      for (let i = 0; i < 12; i++) {
        const w = activeBranch(tl).head,
          c = command(t, w),
          r = issue(tl, order(w, c.kind, c.payload, w.tick + (t.yes() ? t.int(1, 9) : 0)));
        if (r.accepted.length) seen.delete(tl.active + w.tick);
        advance(tl, t.int(1, 6));
        const b = activeBranch(tl);
        seen.set(b.id + b.head.tick, [b.id, b.head.tick, physicalHash(b.head)]);
        const e = t.yes(0.25) && b.log.at(-1);
        if (e) assert.ok(fork(tl, { tick: e.tick, revision: e.revision }));
      }
      for (const [id, tick, h] of seen.values()) assert.equal(physicalHash(worldAt(tl, id, tick)), h, `${id}@${tick}`);
      const f = clone(experimentFile(tl));
      assert.ok(SCHEMA.experiment(f), JSON.stringify(SCHEMA.experiment.errors?.slice(0, 2)));
      const q = restoreExperiment(readFile(JSON.stringify(f)).data);
      assert.ok(
        q.report.every(b => b.match === true),
        JSON.stringify(q.report)
      );
    }
});
test('T15 порог — по массе перед расширением: правка гиганта с 10 до 7 принята и не отменяет сверхновую', () => {
  const w = go(
    make({
      profile: 'orbital.dimensionless.v1',
      seed: 'г',
      params: { evolution: 'on', tau0: 1000 },
      bodies: [{ kind: 'star', name: 'з', m: 10, x: [0, 0, 0], v: [0, 0, 0], star: { fuel: 0.05 } }],
    }),
    20
  );
  assert.equal(w.entities[0].star.phase, 'giant');
  const r = run(must(w, 'body.edit', { id: 'b0001', set: { m: 7 } }), 2600);
  assert.deepEqual(
    r.events.filter(e => /^star\.(super|white|coll)/.test(e.kind)).map(e => e.kind),
    ['star.supernova']
  );
});
test('T25 зарождение в полном мире случилось и списало сырьё: сумма вещества среды прежняя', () => {
  const w = make(SCENARIOS.genesis.config()),
    total = h => h.cells.reduce((s, c) => s + c.material + c.waste, 0),
    r = run(w, 4800, q => of(q.events, 'life.origin').length > 0),
    e = of(r.events, 'life.origin');
  assert.equal(e.length, 1, 'зарождения не было: сравнивать нечего');
  assert.ok(total(r.world.life.list[0]) < total(w.life.list[0]));
});
test('T30 прерванная серия над миром R6: файл посередине, другое число потоков — те же строки', () => {
  const world = act(go(make(rich()), 10), 'body.impulse', { id: 'b0002', j: [0, 1e-6, 0] }, 13).world,
    plan = {
      world,
      axes: [
        { name: 'nestCost', values: [0, 50] },
        { name: 'networkReach', values: [0.1, 5] },
      ],
      seeds: 3,
      horizon: 0.5,
      event: 'form.lost',
      metric: 'nestPaid',
      until: 'horizon',
    },
    want = createSeries(plan);
  assert.ok(want.series, JSON.stringify(want.diagnostics));
  want.series.work();
  assert.equal(new Set(want.series.rows.map(r => r.run)).size, 12);
  const half = createSeries(clone(plan)).series;
  for (let i = 0; i < 5; i++) {
    const j = half.take();
    if (i !== 2) half.put(j.index, clone(startRun(half.source, j).work()));
  }
  const f = clone(seriesFile(half));
  assert.ok(SCHEMA.series(f), JSON.stringify(SCHEMA.series.errors?.slice(0, 2)));
  const back = readSeries(f).series;
  assert.equal(back.done, 4);
  const jobs = [];
  for (let j; (j = back.take());) jobs.push(j);
  for (const j of jobs.reverse()) assert.ok(back.put(j.index, clone(startRun(back.source, j).work())));
  assert.deepEqual(clone(back.rows), clone(want.series.rows));
});
test('T34 две формализации с механиками R6: опыты, сравнение, файл — ссылки, ограничения и обе интерпретации целы', () => {
  let d = makeDossier({}, [{ id: 'Т-1', text: 'тезис', limits: ['граница'] }]);
  const edit = (k, q) => {
      const r = editDossier(d, k, q);
      assert.ok(r.dossier, `${k}: ${JSON.stringify(r.ds)}`);
      d = r.dossier;
    },
    plain = rich();
  delete plain.laws;
  for (const [i, config] of [
    [1, rich()],
    [2, plain],
  ]) {
    edit('rule.add', { id: 'r' + i, title: 'правило ' + i, config });
    edit('form.add', {
      thesis: 'Т-1',
      rule: 'r' + i,
      title: 'ф' + i,
      interpretation: 'толкование ' + i,
      limits: ['предел ' + i],
      expected: { metric: 'nestPaid', op: '>=', value: 0, at: 0.3 },
    });
    const r = runExperiment(d, 'Т-1', 'f' + i);
    assert.ok(r.dossier, JSON.stringify(r.ds));
    d = r.dossier;
  }
  const e = equivalence(d, {
    thesis: 'Т-1',
    a: 'f1',
    b: 'f2',
    metric: 'nestPaid',
    until: 0.3,
    tolerance: 1e-9,
    body: null,
  });
  assert.ok(e.dossier, JSON.stringify(e.ds));
  const f = clone(dossierFile(e.dossier));
  assert.ok(SCHEMA.thesis(f), JSON.stringify(SCHEMA.thesis.errors?.slice(0, 2)));
  const b = readDossier(f).dossier;
  assert.deepEqual(
    b.theses[0].forms.map(q => [q.rule, q.interpretation, q.limits[0]]),
    [
      ['r1', 'толкование 1', 'предел 1'],
      ['r2', 'толкование 2', 'предел 2'],
    ]
  );
  assert.equal(b.experiments.length, 2);
  assert.notEqual(b.experiments[0].worldHash, b.experiments[1].worldHash);
});

// ---------- роли × R6 ----------
const ID = /"[^"]*\b(?:[bgcsnyxq]0\d{3}|[hijlz]0\d\d)\b[^"]*"/g,
  SECRET = ['Хранители', 'Дальние', 'Солнце', 'Камень', 'Хранилище', LAW.title, GAUGE.title, 'пыль'];
const show = (config, asks) => {
  const s = host(),
    out = [];
  assert.ok(s.ask('new', { config }).ok);
  s.ask('stops', { on: false });
  for (const [type, q] of asks) {
    const { req, gen, ...r } = s.ask(type, q),
      { gen: g, rate, ...f } = clone(s.frame());
    out.push(JSON.stringify([r, f]));
  }
  return out;
};
const give = (id, deed, args) => ['command', { kind: 'group.order', payload: { id, deed, ...(args ? { args } : {}) } }],
  FOREIGN = [
    ['law.remove', { id: LAW.id }],
    ['gauge.add', { def: GAUGE }],
    ['nest.copy', { id: 'n0001' }],
    ['form.remove', { id: 'x0001' }],
    ['gate.cut', { id: 'h001', end: 'a' }],
    ['param.set', { name: 'nestQuota', value: 1e9 }],
  ];
test('§10.1, §11.1 внутренний наблюдатель в полном мире: ни ID, ни имён; приборы, формы, субъекты, имена и название закона на виде не сказываются', () => {
  const c = (f = () => {}) => {
      const q = { ...rich(), role: 'inner', group: 'g0001' };
      f(q);
      return q;
    },
    asks = [
      ['step', { n: 30 }],
      give('self', 'backup'),
      ['step', { n: 20 }],
      give('self', 'backup', { to: 'group1' }),
      ['step', { n: 20 }],
      give('self', 'speak', { text: 'эй' }),
      ['step', { n: 30 }],
      ['archive', { group: 'self' }],
      ['party.export', {}],
      ...FOREIGN.map(([kind, payload]) => ['command', { kind, payload }]),
      ['quote', { kind: 'nest.copy', payload: { id: 'n0001' } }],
      ['seek', { tick: 50 }],
      ['fork', { tick: 10 }],
      ['step', { n: 60 }],
    ],
    A = show(c(), asks),
    all = A.join('\n');
  assert.deepEqual([...new Set(all.match(ID) ?? [])], []);
  for (const w of SECRET) assert.ok(!all.includes(w), w);
  for (const [what, f] of Object.entries({
    'без приборов файла': q => {
      delete q.gauges;
    },
    'без форм': q => {
      delete q.exotic;
    },
    'без субъектов': q => {
      delete q.minds;
    },
    'другие имена': q => {
      q.bodies.forEach((b, i) => {
        b.name = 'и' + i;
      });
      q.laws[0].title = 'иной';
    },
  }))
    show(c(f), asks).forEach((x, i) => assert.equal(x, A[i], `${what}: запрос ${i}`));
});
test('§10.1, §11.1 исследователь в полном мире: ни ID, ни имён; вложенные миры, приборы и формы на виде не сказываются, чужие правки отвергнуты', () => {
  const c = (f = () => {}) => {
      const q = {
        ...rich(),
        role: 'researcher',
        study: {
          hidden: Array.from({ length: 10 }, (_, i) => `b${String(5 + i).padStart(4, '0')}`),
          noise: 0.005,
          every: 6,
          probes: 4,
          tries: 3,
          span: 0.5,
        },
      };
      f(q);
      return q;
    },
    M = { bodies: [{ m: 1, x: [0, 0, 0], v: [0, 0, 0] }] };
  const asks = [
      ['step', { n: 30 }],
      ['command', { kind: 'study.probe', payload: { x: [2, 2, 0], v: [0, 0.5, 0] } }],
      ['step', { n: 30 }],
      ['command', { kind: 'study.model', payload: { model: M } }],
      ['study.fit', { model: M }],
      ['enter', { id: 'n0001' }],
      ['archive', { group: 'g0001' }],
      ['batch.start', { seeds: 2, horizon: 1, event: 'body.merged' }],
      ['consequences', {}],
      ...FOREIGN.map(([kind, payload]) => ['command', { kind, payload }]),
      ['party.export', {}],
      ['seek', { tick: 20 }],
    ],
    A = show(c(), asks),
    all = A.join('\n');
  assert.deepEqual([...new Set(all.match(ID) ?? [])], []);
  for (const w of SECRET) assert.ok(!all.includes(w), w);
  A.slice(9, 15).forEach(x => assert.equal(JSON.parse(x)[0].ok, false));
  for (const [what, f] of Object.entries({
    'без вложенных': q => {
      delete q.nested;
    },
    'без приборов файла': q => {
      delete q.gauges;
    },
    'без форм': q => {
      delete q.exotic;
    },
  }))
    show(c(f), asks).forEach((x, i) => assert.equal(x, A[i], `${what}: запрос ${i}`));
});
test('§11.1, T32 демиург и архитектор × все виды правок R1–R6: цена заранее равна списанной, чужое — даром и без следа, после старта — другая ветвь', () => {
  const allowed = { demiurge: new Set(), architect: new Set() };
  for (const role of ['demiurge', 'architect'])
    for (const ticks of [0, 15]) {
      const t = tools(rng(7 + ticks)),
        cfg = { ...rich(), role },
        base = make(cfg),
        s = host();
      s.ask('new', { config: cfg });
      s.ask('stops', { on: false });
      if (ticks) s.ask('step', { n: ticks });
      const main = s.ask('hash').hash;
      for (const key of count(BUILD))
        for (let i = 0; i < 2; i++) {
          const p = BUILD[key](t, base),
            q = key === 'crash' ? p : { kind: key, payload: p },
            f0 = s.frame(),
            h0 = s.ask('hash').hash,
            cost = s.ask('quote', q).quote,
            r = s.ask('command', q),
            f1 = s.frame();
          if (r.ok) allowed[role].add(q.kind);
          const paid = (f1.party.spent ?? 0) - (f0.party.spent ?? 0);
          if (!r.ok) {
            assert.equal(s.ask('hash').hash, h0, `${role} ${q.kind}: отказ изменил мир`);
            assert.equal(paid, 0);
          }
          if (role === 'demiurge') {
            assert.equal(cost.ok, r.ok, `${q.kind}: предпросмотр`);
            if (r.ok) assert.equal(paid, cost.cost, q.kind);
          }
          if (role === 'architect' && ticks && r.ok && !q.kind.startsWith('task.')) {
            assert.equal(f1.tick, 0, q.kind);
            assert.notEqual(f1.branch, 'main');
            s.ask('select', { branch: 'main' });
            assert.equal(s.ask('hash').hash, main);
          }
        }
    }
  for (const k of allowed.demiurge) assert.match(k, /^(body\.(add|impulse)|zone\.|task\.|instrument\.)/);
  for (const k of [
    'nest.create',
    'nest.copy',
    'form.add',
    'law.install',
    'gauge.add',
    'gate.add',
    'mind.add',
    'group.edit',
    'life.implant',
  ])
    assert.ok(allowed.architect.has(k), `архитектору до старта недоступно ${k}`);
});

// ---------- правки: отложенные, пакетом, посреди хода ----------
test('§4.2 каждый вид правки: отложенная даёт тот же мир, что и своевременная; пакет из одной — то же; пакет с ошибкой — ничего', () => {
  const w0 = go(make(rich()), 30),
    w5 = go(w0, 5),
    t = tools(rng(11)),
    used = new Set(),
    bad = [];
  for (let n = 0; n < 3; n++)
    for (const key of count(BUILD)) {
      const p = BUILD[key](t, w5),
        c = { id: 'п', tick: 35, seq: 1, ...(key === 'crash' ? p : { kind: key, payload: p }) },
        now = apply(w5, [c]),
        later = reload(go(apply(w0, [c]).world, 5), false);
      if (now.accepted.length) used.add(c.kind);
      const one = apply(w5, [{ ...c, kind: 'batch', payload: { commands: [{ kind: c.kind, payload: c.payload }] } }]),
        two = apply(w5, [
          {
            ...c,
            kind: 'batch',
            payload: {
              commands: [
                { kind: c.kind, payload: c.payload },
                { kind: 'body.remove', payload: { id: 'b9999' } },
              ],
            },
          },
        ]);
      const soft = w =>
        physicalHash(
          w.nested ? { ...w, nested: { ...w.nested, sims: w.nested.sims.map(q => ({ ...q, why: null, log: [] })) } } : w
        ); // слова о причине сверяет отдельный тест T33
      if (soft(step(now.world).world) !== soft(step(later).world))
        bad.push(`отложенная ${c.kind} ${JSON.stringify(c.payload).slice(0, 90)}`);
      if (physicalHash(one.world) !== physicalHash(now.world)) bad.push(`пакет ${c.kind}`);
      if (two.accepted.length || physicalHash(two.world) !== physicalHash(w5)) bad.push(`пакет не целиком ${c.kind}`);
    }
  assert.deepEqual(bad, []);
  assert.ok(used.size > 35, `принято видов: ${used.size}`);
});
for (const [name, config, at] of [
  ['мир с телами', rich, 30],
  ['космос', mixedCosmos, 10],
])
  test(`§6.1 смена каждого параметра посреди хода, в том числе на края диапазона: ${name}`, () => {
    const w = go(make(config()), at),
      bad = [];
    let n = 0;
    for (const id of PROFILES[w.profile].params) {
      const q = PARAMS[id];
      for (const value of q.values ? count(q.values) : [q.min, q.max])
        try {
          const r = act(w, 'param.set', { name: id, value });
          if (!r.accepted.length) continue;
          n++;
          const z = run(r.world, 5),
            d = dirty(z.world);
          if (d) bad.push(`${id} = ${value}: ${d}`);
          reload(z.world, false);
        } catch (e) {
          bad.push(`${id} = ${value}: ${e.message}`);
        }
    }
    assert.deepEqual(bad, []);
    assert.ok(n > 50, String(n));
  });

// ---------- гибель, слияние и червоточина для тел с жителями ----------
const sound = (w, what) => {
  const at = new Set([...w.entities, ...w.structures.transit.map(q => q.body)].map(b => b.id)),
    refs = {
      группы: w.society.groups.map(g => g.body),
      носители: w.minds.carriers.map(c => c.body).filter(Boolean),
      среды: w.life.list.map(h => h.body),
      формы: w.exotic.list.flatMap(f => f.nodes),
      'приборы файла': w.gauges.filter(g => g.body && !g.lost).map(g => g.body),
      'хосты миров': w.nested.sims.filter(q => q.world).map(q => w.society.groups.find(g => g.id === q.host)?.body),
    };
  for (const [k, list] of Object.entries(refs))
    for (const id of list) assert.ok(at.has(id), `${what}: ${k} ссылаются на ${id}`);
};
test('§6.3, §9.4 червоточина с планетой, на которой группы, субъекты, формы, приборы и хост: путь, потеря выхода по трём политикам, файл в любой миг', () => {
  for (const loss of ['return', 'lose', 'hold'])
    for (const id of ['b0002', 'b0003', 'b0001']) {
      let w = go(make(bare()), 20);
      if (id === 'b0001') w = must(w, 'body.edit', { id, set: { v: [0.3, 0, 0] } });
      w = inside(trap(w, id, { loss }));
      const gate = w.structures.gates.at(-1).id,
        what = `${loss} ${id}`;
      sound(w, what);
      const out = sameFuture(w, 40, false);
      assert.equal(out.structures.transit.length, 0, `${what}: не вышло`);
      sound(out, what);
      const cut = must(go(w, 8), 'gate.cut', { id: gate, end: 'b' }),
        z = sameFuture(cut, 6, false);
      sound(z, `${what}, выход закрыт`);
      const here = z.entities.some(b => b.id === id),
        held = z.structures.transit.length === 1;
      assert.deepEqual([here, held], { return: [true, false], lose: [false, false], hold: [false, true] }[loss], what);
      if (loss === 'lose' && id === 'b0002') {
        assert.equal(z.nested.sims[0].phase, 'ended');
        assert.ok(!z.society.groups.some(g => g.body === id));
      }
      if (held) sound(sameFuture(must(z, 'gate.restore', { id: gate, end: 'b' }), 5, false), `${what}, восстановлен`);
    }
});
test('§5.2, §9.4 слияние населённых тел: большее передаёт жителей, приборы и хоста наследнику, меньшее — нет; ссылок на пустоту не остаётся', () => {
  for (const [a, b, heir] of [
    ['b0002', 'b0003', null],
    ['b0003', 'b0005', null],
    ['b0002', 'b0001', null],
    ['b0004', 'b0002', 'g0001'],
  ]) {
    let w = go(make(rich()), 20);
    const t = w.entities.find(q => q.id === b),
      m = w.entities.find(q => q.id === a);
    w = must(w, 'body.edit', {
      id: a,
      set: { x: [t.x[0] + t.r + m.r + 0.01, t.x[1], t.x[2]], v: [t.v[0] - 1, t.v[1], t.v[2]] },
    });
    const r = run(w, 3),
      e = of(r.events, 'body.merged').filter(q => !q.domain);
    assert.equal(e.length, 1, `${a}→${b}`);
    sameFuture(r.world, 8, false);
    const z = step(r.world).world;
    sound(z, `${a}→${b}`);
    if (heir) {
      const g = z.society.groups.find(q => q.id === heir);
      assert.equal(g.body, e[0].facts.result);
      assert.equal(z.nested.sims[0].phase, 'running');
    }
  }
});

// ---------- файлы опыта, архива и сценария ----------
test('§14.1, §11.4 сценарий, архив и таблицы из сыгранного мира R6: три пробы, схема, круговой обмен', async () => {
  for (const [config, wrap] of [
    [rich(), c => c],
    [mixedCosmos(), c => ({ kind: 'domain.command', payload: { domain: 'd1', command: c } })],
  ]) {
    const s = host();
    s.ask('new', { config });
    s.ask('stops', { on: false });
    s.ask('step', { n: 12 });
    assert.ok(s.ask('command', wrap({ kind: 'nest.pause', payload: { id: 'n0001', on: true } })).ok);
    s.ask('step', { n: 12 });
    const success = s.ask('scenario.capture').trial;
    assert.equal(success.steps.length, 1);
    const q = {
        title: 'С',
        text: '',
        config,
        rules: { allow: ['nest.pause'], max: 1 },
        goal: {
          label: 'Дождаться',
          combine: 'all',
          done: [{ type: 'role', what: 'commands', op: '>=', value: 1 }],
          fail: [],
          deadline: null,
          hints: [],
        },
        trials: {
          success,
          near: { ticks: 5, steps: [] },
          bypass: { ticks: 5, steps: [{ tick: 1, ...wrap({ kind: 'nest.stop', payload: { id: 'n0001' } }) }] },
        },
        view: {},
      },
      v = verify(q);
    assert.ok(v.ok, JSON.stringify(v));
    const f = clone(scenarioFile(q));
    assert.ok(SCHEMA.scenario(f), JSON.stringify(SCHEMA.scenario.errors?.slice(0, 2)));
    assert.ok(readScenario(f).scenario);
    const text = s.ask('export', { what: 'experiment' }).text;
    assert.ok(SCHEMA.experiment(JSON.parse(text)), JSON.stringify(SCHEMA.experiment.errors?.slice(0, 2)));
    const a = await readArchive(await packArchive([{ name: 'experiment.json', data: text }]));
    assert.ok(a.ok);
    assert.ok(restoreExperiment(readFile(a.experiment).data).report.every(b => b.match));
    const rows = new Map(Object.entries(s.ask('series').series));
    assert.ok(
      metricsCsv(s.frame(), new Map([...rows].map(([k, x]) => [k, { list: x.rows ?? x.list ?? x }]))).split('\n')
        .length > 20
    );
  }
});

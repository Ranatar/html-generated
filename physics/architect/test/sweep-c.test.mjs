// Независимая проверка C: §2 (D01–D25), §4, §12, §14, §15.1, 15.3, 15.4.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createWorld, physicalHash, timeOf } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run, step } from '../src/core/step.js';
import { createHost } from '../src/runtime/host.js';
import { createClient } from '../src/runtime/client.js';
import { createExtensions } from '../src/runtime/extensions.js';
import { SCENARIOS, pairConfig } from '../src/scenarios/catalog.js';
import { createTimeline, fork } from '../src/history/timeline.js';
import { firstDivergence } from '../src/history/compare.js';
import { createRecorder, METRICS } from '../src/history/recorder.js';
import { experimentFile, MAX_BYTES, readFile, worldFile } from '../src/io/files.js';
import { readLegacy, reconstruct } from '../src/io/legacy1.js';
import { report } from '../src/io/tables.js';
import { unzip, zip } from '../src/io/zip.js';
import { PARAMS, PROFILES } from '../src/laws/params.js';
import { luminosity, lifetime } from '../src/laws/stellar.js';
import { checkRule } from '../src/systems/declared.js';
import { body, makeWorld } from './spec-kit.mjs';

const root = new URL('../', import.meta.url),
  read = f => fs.readFileSync(new URL(f, root), 'utf8');
const made = c => {
  const r = createWorld(c);
  assert.ok(r.world, JSON.stringify(r.diagnostics));
  return r.world;
};
function rig() {
  let t = 0,
    n = 0;
  const out = [],
    h = createHost({ post: m => out.push(m), now: () => (t += 0.01) });
  return {
    h,
    skip: ms => {
      t += ms;
    },
    ask: (type, d = {}) => {
      const req = ++n;
      out.length = 0;
      h.handle({ ...d, type, req });
      return out.find(m => m.type === 'reply' && m.req === req);
    },
  };
}
const act = (w, kind, payload) => {
  const r = apply(w, [{ id: `q${w.applied.length + w.revision}`, tick: w.tick, seq: 1, kind, payload }]);
  assert.ok(r.accepted.length, JSON.stringify(r.diagnostics));
  return r.world;
};

// ---------- реестр дефектов: устранены ли по существу ----------
const pair10 = (p = {}) =>
  makeWorld(
    [
      body([0, 0, 0], [0, 0, 0], 10, 0.5, { kind: 'star', name: 'звезда' }),
      body([30, 0, 0], [0, 1, 0], 1, 0.2, { kind: 'planet', name: 'планета' }),
    ],
    p
  );
test('D01 контрольный случай плана: 600 опросов на паузе — топливо, возраст и место прежние', () => {
  const s = rig();
  s.ask('new', {
    config: {
      profile: 'orbital.dimensionless.v1',
      seed: 'd',
      params: { evolution: 'on' },
      bodies: [
        body([0, 0, 0], [0, 0, 0], 10, 0.5, { kind: 'star' }),
        body([30, 0, 0], [0, 1, 0], 1, 0.2, { kind: 'planet' }),
      ],
    },
  });
  const a = s.ask('hash').hash;
  for (let i = 0; i < 600; i++) {
    s.skip(16);
    s.h.pump();
  }
  assert.equal(s.ask('hash').hash, a);
  assert.equal(s.h.frame().bodies[1].x[1], 0);
});
test('D02, D03 перестановка тел движения не меняет, дальняя масса учтена', () => {
  const B = Array.from({ length: 12 }, (_, i) =>
      body([Math.cos(i) * (5 + i), Math.sin(i * 2) * 7, (i % 3) - 1], [0, 0, 0], 1 + i / 7, 0.001)
    ),
    one = run(makeWorld(B), 50).world,
    two = run(makeWorld([...B].reverse()), 50).world;
  one.entities.forEach((b, i) => b.x.forEach((c, k) => assert.ok(Math.abs(c - two.entities[11 - i].x[k]) < 1e-10)));
  const far = run(makeWorld([body([0, 0, 0], [0, 0, 0], 1e-3), body([1000, 0, 0], [0, 0, 0], 1e6)]), 1).world
    .entities[0];
  assert.ok(Math.abs(far.v[0] * 240 - 1) < 1e-6);
});
test('D04 гибель первого тела не сбивает шаг остальных', () => {
  const w = makeWorld(
      [
        body([0, 0, 0], [0, 0, 0], 1, 0.5),
        body([0.905, 0, 0], [-3, 0, 0], 1, 0.4),
        body([1e6, 0, 0], [0, 1, 0], 1e-9, 0.1),
      ],
      { G: 0 }
    ),
    r = run(w, 1).world,
    third = r.entities.find(b => b.id === 'b0003');
  assert.equal(r.entities.length, 2);
  assert.ok(Math.abs(third.x[1] - 1 / 240) < 1e-15);
});
test('D05, D06 звезда перед галактикой хранит массу, нули не теряются', () => {
  const r = readLegacy({
      version: '1.0',
      parameters: { gravityConstant: 0 },
      objects: [
        { type: 'star', position: [0, 0, 0], velocity: [0, 0, 0], mass: 10, fuelRemaining: 0.5 },
        { type: 'galaxy', position: [50, 0, 0], velocity: [0, 2, 0], mass: 1000 },
        { type: 'planet', position: [5, 0, 0], velocity: [0, 0, 0], mass: 1, temperature: 0 },
      ],
    }),
    w = reconstruct(r.config).world;
  assert.deepEqual(
    w.entities.map(b => b.m),
    [10, 1000, 1]
  );
  assert.equal(w.params.G, 0);
  assert.equal(w.entities[0].star.fuel, 5);
  assert.equal(w.entities[2].climate.north, 0);
  assert.deepEqual(w.entities[1].v, [0, 2, 0]);
});
test('D07 покой не засчитывается; 101 опрос без тактов ничего не даёт; смена задания закрывает прежнее', () => {
  const s = rig();
  s.ask('new', { config: pairConfig({ speedFactor: 0 }), task: SCENARIOS.orbit.task });
  for (let i = 0; i < 101; i++) s.h.pump();
  assert.equal(s.h.frame().tasks[0].status, 'active');
  s.ask('command', { kind: 'task.start', payload: SCENARIOS.orbit.task });
  assert.deepEqual(
    s.h.frame().tasks.map(t => t.status),
    ['cancelled', 'active']
  );
  s.ask('step', { n: 4000 });
  assert.notEqual(s.h.frame().tasks[1].status, 'done');
});
test('D08 после квантовой модели Большой взрыв совпадает с чистым стартом', () => {
  const a = rig(),
    c = rig();
  a.ask('new', { config: SCENARIOS.quantum.config() });
  a.ask('step', { n: 300 });
  for (const s of [a, c]) {
    s.ask('new', { config: SCENARIOS.bigbang.config() });
    s.ask('step', { n: 60 });
  }
  assert.equal(a.ask('hash').hash, c.ask('hash').hash);
});
test('D09 циклический масштаб возвращается через период', () => {
  const w = made({
    profile: 'cosmic.v1',
    seed: 'ц',
    params: { expansion: 'cyclic', cycP: 2, cycB: 0.4 },
    cosmos: {
      markers: [[1, 0, 0], [0, 0, 0]],
    },
  });
  const s = createRecorder(run(w, 120).world).list()[0];
  assert.ok(Math.abs(s.scale - 1) < 1e-9);
});
test('D10 у планет Солнечной системы свои имена, повторный запуск тот же, центр масс покоится', () => {
  const a = made(SCENARIOS.solar.config()),
    b = made(SCENARIOS.solar.config());
  assert.equal(physicalHash(a), physicalHash(b));
  assert.equal(new Set(a.entities.map(x => x.name)).size, a.entities.length);
  const p = [0, 1, 2].map(k => a.entities.reduce((s, x) => s + x.m * x.v[k], 0));
  assert.ok(Math.hypot(...p) < 1e-12);
});
test('D11 тяжёлая звезда живёт меньше, правка массы меняет светимость', () => {
  assert.ok(lifetime(10, 1000) < lifetime(1, 1000) / 50);
  const w = pair10({ evolution: 'on' }),
    next = act(w, 'body.edit', { id: 'b0001', set: { m: 5 } });
  assert.ok(luminosity(next.entities[0], next.params) < luminosity(w.entities[0], w.params) / 4);
});
test('D12 попадание в дыру — один перенос массы', () => {
  let w = makeWorld([body([0, 0, 0], [0, 0, 0], 10, 0.5, { kind: 'blackhole' }), body([2, 0, 0], [-4, 0, 0], 1, 0.01)]),
    hits = 0;
  for (let i = 0; i < 400; i++) {
    const r = step(w);
    w = r.world;
    hits += r.events.filter(e => e.kind === 'body.merged').length;
  }
  assert.equal(hits, 1);
  assert.equal(w.entities.length, 1);
  assert.equal(w.entities[0].m, 11);
});
test('D13 последняя звезда удалена: планета остывает постепенно, жизнь вымирает', () => {
  let w = made(SCENARIOS.ladder.config());
  w = run(w, 2400).world;
  assert.ok(w.life.list.some(h => h.lines.length));
  const T0 = w.entities.find(b => b.climate).climate.north;
  w = act(w, 'body.remove', { id: w.entities.find(b => b.star).id });
  const soon = run(w, 1).world;
  assert.ok(soon.entities.find(b => b.climate).climate.north > T0 * 0.9);
  const r = run(w, 84000);
  assert.ok(
    r.world.life.list.every(h => h.lines.length === 0),
    'жизнь без звезды не вымерла'
  );
  assert.ok(r.world.entities.find(b => b.climate).climate.north < T0 * 0.6);
});
test('D14 у каждого параметра есть границы, действующий потребитель и контроль', () => {
  const bad = [];
  for (const [k, p] of Object.entries(PARAMS)) {
    const f = new URL('src/' + p.consumer, root);
    if (
      !p.effect ||
      !p.control ||
      !fs.existsSync(f) ||
      !(p.values || (Number.isFinite(p.min) && Number.isFinite(p.max)))
    )
      bad.push(k);
  }
  assert.deepEqual(bad, []);
  for (const P of Object.values(PROFILES)) for (const k of P.params) assert.ok(PARAMS[k], k);
});
test('D15, D16 парадигмы и космологии различаются расчётом без всякой графики', () => {
  const keys = Object.keys(SCENARIOS).filter(k => /cosmic|event/.test(SCENARIOS[k].config().profile)),
    hashes = keys.map(k => physicalHash(run(made(SCENARIOS[k].config()), 30).world));
  assert.ok(keys.length >= 16);
  assert.equal(new Set(hashes).size, keys.length);
  for (const k of keys)
    assert.notEqual(
      physicalHash(run(made(SCENARIOS[k].config()), 30).world),
      physicalHash(made(SCENARIOS[k].config())),
      k
    );
});
test('D17 корабль проходит через пару входов и появляется у второго', () => {
  const s = rig();
  s.ask('new', { config: SCENARIOS.wormhole.config() });
  s.ask('step', { n: 6000 });
  const k = s.h.frame().events.map(e => e.kind);
  assert.ok(k.includes('gate.entered') && k.includes('gate.left'), [...new Set(k)].join());
});
test('D18 слияние компактных тел даёт один сигнал и после сброса; подписка снимается', () => {
  const x = createExtensions();
  let n = 0;
  const off = x.register({ id: 'волна', class: 'view', label: 'в', on: { 'compact.merged': () => n++ } });
  for (const gen of [1, 2]) {
    let w = made(SCENARIOS.merger.config()),
      all = [];
    for (let i = 0; i < 3600; i++) {
      const r = step(w);
      w = r.world;
      all.push(...r.events);
    }
    assert.equal(all.filter(e => e.kind === 'compact.merged').length, 1);
    x.attach(gen);
    n = 0;
    x.publish(gen, all, { branch: 'main' });
    x.publish(gen, all, { branch: 'main' });
    assert.equal(n, 1);
  }
  off();
  assert.equal(x.count(), 0);
});

// ---------- §4 ----------
test('§4.1 ядро, законы, системы, сценарии и история не читают DOM, часы устройства и Math.random', () => {
  const bad = [];
  for (const d of ['core', 'laws', 'systems', 'observation', 'history', 'scenarios', 'roles', 'paradigms'])
    for (const f of fs.readdirSync(new URL(`src/${d}/`, root), { recursive: true }))
      if (f.endsWith('.js'))
        for (const line of read(`src/${d}/${f}`).split('\n'))
          if (
            /\b(document|window|localStorage)\.|Math\.random|Date\.now|performance\.now|setTimeout|setInterval|from '[./]+(ui|view)\//.test(
              line
            ) ||
            (/new Date\(/.test(line) && f !== 'editor.js')
          )
            bad.push(`${d}/${f}: ${line.slice(0, 80)}`);
  assert.deepEqual(bad, []);
});
test('§4.2, 15.3 без рабочего потока кадр — не ссылка на мир: представление не может изменить расчёт', async () => {
  const keep = { setInterval: globalThis.setInterval, Worker: globalThis.Worker };
  let frame = null;
  globalThis.setInterval = () => 0;
  globalThis.Worker = class {
    constructor() {
      throw new Error('потоков нет');
    }
  };
  try {
    const c = createClient('', {
      onFrame: f => {
        frame = f;
      },
      onMode() {},
    });
    await c.ask('new', { config: pairConfig({}) });
    const a = (await c.ask('hash')).hash;
    await c.ask('batch.plan');
    frame.bodies[0].x[0] = 777;
    frame.params.G = 5;
    assert.equal((await c.ask('hash')).hash, a, 'запись в кадр изменила мир');
  } finally {
    Object.assign(globalThis, keep);
  }
});

// ---------- §12 ----------
test('§12.1 хроника отдаёт всю историю ветви, а не последние 400 событий', () => {
  const s = rig();
  s.ask('new', { config: pairConfig({}) });
  for (let i = 0; i < 450; i++)
    s.ask('command', { kind: 'body.edit', payload: { id: 'b0001', set: { name: 'имя ' + i } } });
  const f = s.h.frame();
  assert.equal(f.eventCount, 450);
  assert.ok(
    f.events.some(e => e.id === 'e000001') || s.ask('events', { from: 0 })?.ok,
    `на странице и в log.json архива только ${f.events.length} из ${f.eventCount}, без пометки`
  );
});
test('§12.2 ветвь хранит политику случайности', () => {
  const tl = createTimeline(made(pairConfig({})));
  fork(tl, { tick: 0 });
  const b = experimentFile(tl).branches[1];
  assert.ok(
    Object.keys(b).some(k => /noise|random|policy/i.test(k)),
    Object.keys(b).join(', ')
  );
});
test('§12.2 величина, которой у другой парадигмы нет, — «несравнимо», а не «разошлись»', () => {
  const s = rig();
  s.ask('new', { config: SCENARIOS.idealism.config() });
  s.ask('step', { n: 100 });
  const r = s.ask('reform', { paradigm: 'process' });
  assert.ok(r.ok);
  s.ask('step', { n: 20 });
  s.ask('select', { branch: 'main' });
  s.ask('step', { n: 20 });
  const q = s.ask('compare', { a: 'main', b: r.branch, metric: 'commonThings', tolerance: 1e-6 }).result;
  assert.equal(q.tick, null, JSON.stringify(q));
});
test('§12.2 опыт с 257 ветвями, записанный программой, читается ею же', () => {
  const tl = createTimeline(made(pairConfig({})));
  for (let i = 0; i < 255; i++) assert.ok(fork(tl, { from: 'main', tick: 0 }));
  assert.equal(fork(tl, { from: 'main', tick: 0 }), null, 'ветвь сверх предела не создаётся');
  const r = readFile(JSON.stringify(experimentFile(tl)));
  assert.equal(r.kind, 'experiment', r.diagnostics[0]?.message);
});
test('§12.3 предел времени серии действует и тогда, когда опыты считают потоки', () => {
  const s = rig();
  s.ask('new', { config: pairConfig({}) });
  assert.ok(
    s.ask('batch.start', {
      threads: 2,
      axes: [{ name: 'G', values: [1, 2] }],
      seeds: 3,
      horizon: 1,
      event: 'body.merged',
      seconds: 1,
    }).ok
  );
  assert.ok(s.ask('batch.take').ok);
  s.skip(600000);
  s.h.pump();
  assert.equal(s.ask('batch.take').ok, false, 'прошло 10 минут при пределе 1 с, а опыты раздаются');
});
test('§12.3 тот же предел без потоков действует', () => {
  const s = rig();
  s.ask('new', { config: pairConfig({}) });
  s.ask('batch.start', {
    threads: 0,
    axes: [{ name: 'G', values: [1, 2] }],
    seeds: 50,
    horizon: 1000,
    event: 'body.merged',
    seconds: 1,
  });
  s.skip(0);
  for (let i = 0; i < 400 && !s.h.frame().batch.closed; i++) s.h.pump();
  assert.match(s.h.frame().batch.closed, /время/);
});
const word = re => Object.values(METRICS).some(m => re.test(m.label));
test('§12.4 у метрики объявлены метод агрегации, период выборки и права доступа', () => {
  const keys = [...new Set(Object.values(METRICS).flatMap(Object.keys))];
  for (const re of [/agg|fold|method/i, /period|every|sample/i, /access|right|role/i])
    assert.ok(
      keys.some(k => re.test(k)),
      `${re}: есть только ${keys.join(', ')}`
    );
});
test('§12.4 численная устойчивость: дрейф импульса, подшаги и откаты — среди метрик', () => {
  assert.ok(word(/импульс/i), 'нет дрейфа импульса');
  assert.ok(word(/подшаг/i), 'нет подшагов');
  assert.ok(word(/откат/i), 'нет откатов');
});
test('§12.4 системы и космология: период орбиты, число остатков, доли компонент — среди метрик', () => {
  assert.ok(word(/период (орбиты|обращения|пары)/i), 'нет периода');
  assert.ok(word(/остатк/i), 'нет числа остатков');
  assert.ok(word(/Ω|доля (вещества|излучения|Λ)/i), 'нет долей компонент');
});
test('§12.4 величины всех начал конечны и все объявлены в словаре', () => {
  const bad = [];
  for (const [k, s] of Object.entries(SCENARIOS)) {
    const m = createRecorder(run(made(s.config()), 20).world).list()[0];
    for (const [id, v] of Object.entries(m))
      if (
        !['tick', 't', 'at', 'own', 'dom', 'scale'].includes(id) &&
        (!METRICS[id] || (v !== null && !Number.isFinite(v)))
      )
        bad.push(`${k}.${id}=${v}`);
  }
  assert.deepEqual(bad, []);
});

// ---------- §14 ----------
test('§14.1 каждому формату — схема или описание колонок, годный и отрицательный пример', () => {
  const has = (d, re) => fs.readdirSync(new URL(d + '/', root)).some(f => re.test(f)),
    need = {
      'архив zip: пример': ['examples', /(?<!bad.*)\.experiment\.zip$/],
      'архив zip: отрицательный': ['examples', /^bad.*\.zip$/],
      'протокол партии: схема': ['schemas', /protocol/],
      'журнал прибора CSV: колонки': ['schemas', /gauge/],
      'CSV: отрицательный пример': ['examples', /^bad.*\.csv$/],
    };
  assert.deepEqual(
    Object.keys(need).filter(k => !has(...need[k])),
    []
  );
});
test('§14.1 текст в отчёте остаётся текстом: зерно из файла не вносит разметку', () => {
  const s = rig();
  s.ask('new', { config: pairConfig({ seed: 'a` <img src=x onerror=1> `b' }) });
  const t = report({
    title: 'о',
    prediction: '',
    frame: s.h.frame(),
    series: new Map(),
    hash: 'h',
    engine: 'e',
    units: { T: 'T', L: 'L', M: 'M' },
    num: String,
    describe: () => '',
  });
  assert.ok(!/<img/.test(t.replace(/`[^`]*`/g, '')), 'кавычка в зерне закрывает код, дальше идёт разметка');
});
test('§14.2 хеш проекции наблюдателя считается отдельно', () => {
  const s = rig();
  s.ask('new', { config: SCENARIOS.hidden.config() });
  const f = JSON.parse(s.ask('party.export').text);
  assert.ok(
    Object.keys(f).some(k => /hash/i.test(k)),
    Object.keys(f).join(', ')
  );
});
test('§14.2 группа «Представление»: камера, слои, панели, локаль есть в файле опыта', () => {
  const f = experimentFile(createTimeline(made(pairConfig({}))));
  assert.ok(
    Object.keys(f).some(k => /view|camera|presentation|ui/i.test(k)),
    Object.keys(f).join(', ')
  );
});
test('§14.2 хеш не зависит от оформления и копии, зависит от будущих команд и версий правил', () => {
  const w = made(pairConfig({})),
    h = physicalHash(w);
  assert.equal(
    physicalHash({
      ...w,
      branchId: 'v07',
      revision: 9,
      worldId: 'иной',
      entities: w.entities.map(b => ({ ...b, name: 'х' })),
    }),
    h
  );
  assert.notEqual(physicalHash({ ...w, rules: { ...w.rules, 'contact.merge': 9 } }), h);
  const r = apply(w, [{ id: 'z', tick: 5, seq: 1, kind: 'param.set', payload: { name: 'G', value: 2 } }]);
  assert.notEqual(physicalHash(r.world), h);
});
test('§14.3 число объектов проверяется до разбора записей', () => {
  let seen = 0;
  const one = {
    get type() {
      seen++;
      return 'planet';
    },
    position: [0, 0, 0],
    velocity: [0, 0, 0],
    mass: 1,
  };
  readLegacy({ version: '1.0', objects: [one] });
  const per = seen;
  seen = 0;
  const objects = Array.from({ length: 6000 }, (_, i) => ({
    get type() {
      seen++;
      return 'planet';
    },
    position: [i, 0, 0],
    velocity: [0, 0, 0],
    mass: 1,
  }));
  readLegacy({ version: '1.0', objects });
  assert.ok(
    seen <= 4097 * per,
    `разобраны все 6000 записей (обращений ${seen}); разбор квадратичный, файл до 32 МиБ — это сотни тысяч записей`
  );
});
test('§14.3 недостающие поля помечены как восстановленные', () => {
  const r = readLegacy({
    version: '1.0',
    objects: [
      { type: 'star', position: [0, 0, 0], mass: 1 },
      { type: 'planet', position: [3, 0, 0], mass: 0.1 },
    ],
  });
  assert.match(JSON.stringify([r.report, r.diagnostics]), /восстановлен|реконструирован|по умолчанию|не указан/i);
});
test('§14.3 исходное время не теряется молча', () => {
  const r = readLegacy({
    version: '1.0',
    statistics: { totalTime: 13.37 },
    objects: [{ type: 'star', position: [0, 0, 0], velocity: [0, 0, 0], mass: 1 }],
  });
  assert.equal(r.report.totalTime, 13.37);
  assert.match(r.report.lost.join(), /врем/i, 'в списке потерь времени нет, и страница его не показывает');
});
test('§14.4 архив, который программа согласилась записать, она же и читает', async () => {
  const big = 'а'.repeat(17 * 1024 * 1024);
  let z;
  try {
    z = await zip([{ name: 'experiment.json', data: big }]);
  } catch (e) {
    assert.equal(e.code, 'zip.size');
    return;
  }
  const m = await unzip(z);
  assert.ok(m.has('experiment.json'));
});
test('§14.4 опыт больше 32 МиБ: при выгрузке предупреждение, а не молчаливое «сохранено»', () => {
  const s = rig(),
    bodies = [
      body([0, 0, 0], [0, 0, 0], 1),
      ...Array.from({ length: 4000 }, (_, i) => ({
        kind: 'body',
        name: 'частица '.repeat(12) + i,
        m: 0,
        tracer: true,
        r: 0,
        x: [1 + i / 7, i / 3, 0],
        v: [0.123456789, 0.1, 0],
      })),
    ];
  assert.ok(s.ask('new', { config: { profile: 'orbital.dimensionless.v1', seed: 'б', bodies } }).ok);
  for (let i = 0; i < 32; i++) s.ask('fork', { from: 'main', tick: 0 });
  const r = s.ask('export', { what: 'experiment', title: 'о' });
  if (r.ok && r.text.length > MAX_BYTES)
    assert.ok(
      r.diagnostics?.length || r.size,
      `выгружено ${Math.round(r.text.length / 1048576)} МиБ без предупреждения; обратно такой файл не открыть: ${readFile(r.text).diagnostics[0].message}`
    );
});
test('§14.4 файл серии читается независимо от пробелов и порядка ключей', () => {
  const s = rig(),
    d = JSON.parse(read('examples/geometry.series.json'));
  assert.ok(s.ask('inspect', { text: JSON.stringify(d) }).ok);
  const r = s.ask('inspect', { text: JSON.stringify(d, null, 1) });
  assert.ok(r.ok, r.diagnostics?.[0]?.message);
});
test('§14.4 вложенность: расширение, серия и мир глубиной 100 000 — отказ без исключения', () => {
  const deep = '['.repeat(1e5) + ']'.repeat(1e5),
    s = rig();
  for (const t of [
    `{"format":"architect.extension","schemaVersion":"1.0","class":"law","id":"a","version":1,"title":"a","writes":[{"to":"acceleration","value":${deep}}]}`,
    `{"format":"architect.series","schemaVersion":"1.0","plan":${deep}}`,
    `{"format":"architect.universe","world":${deep}}`,
    `{"format":"architect.thesis","schemaVersion":"1.0","dossier":${deep}}`,
  ]) {
    const r = s.ask('inspect', { text: t });
    assert.equal(r.ok, false);
    assert.notEqual(r.diagnostics[0].code, 'host.failure', t.slice(0, 40));
  }
});
const slow = js => {
  const r = spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `import { readPhilosynth, isPhilosynth } from ${JSON.stringify(new URL('src/io/philosynth.js', root).href)}; ${js}`,
    ],
    { timeout: 12000 }
  );
  return r.status === 0;
};
test('§14.4 враждебный HTML в 300 КБ не вешает расчёт (квадратичный разбор тегов)', () => {
  assert.ok(
    slow(`readPhilosynth('<script id="philosynth-state">{}</script>' + '<a '.repeat(100000));`),
    'разбор 300 КБ не закончился за 12 с; мир на экране в это время стоит'
  );
});
test('§14.4 любой файл со множеством «<script» не вешает опознание формата', () => {
  assert.ok(
    slow(`isPhilosynth('{"a":"' + '<script '.repeat(100000) + '"}');`),
    'опознание 800 КБ не закончилось за 12 с'
  );
});

// ---------- §15 ----------
test('§15.1 README: версии инструментов, команды для Windows и Linux, открытие по HTTP, диагностический отчёт', () => {
  const t = read('README.md');
  assert.deepEqual(
    [
      [/Node(\.js)?\s*(v|≥|>=)?\s*\d+/i, 'проверенная версия Node'],
      [/PowerShell|cmd|set CHROME|Windows[^.\n]*npm/i, 'команды для Windows'],
      [/localhost|http-server|http\.server|127\.0\.0\.1/i, 'открытие через локальный HTTP'],
      [/диагностическ/i, 'чтение диагностического отчёта'],
    ]
      .filter(([re]) => !re.test(t))
      .map(x => x[1]),
    []
  );
});
test('§15.1 для проверенной среды записаны режим открытия, графический режим и доступность хранилища', () => {
  const q = JSON.parse(read('docs/e2e.json'));
  assert.ok(q.browser);
  const keys = Object.keys(q).join();
  assert.ok(/mode|open/i.test(keys) && /graph|canvas|gl/i.test(keys) && /storage/i.test(keys), keys);
});
test('§15.3 ни eval, ни Function; программное представление из файла отвергнуто; подмены неизвестной операции нет', () => {
  for (const d of ['io', 'systems', 'laws', 'runtime', 'ui'])
    for (const f of fs.readdirSync(new URL(`src/${d}/`, root)))
      assert.ok(!/\beval\(|new Function\(/.test(read(`src/${d}/${f}`)), f);
  const base = JSON.parse(read('examples/drag.extension.json'));
  assert.ok(checkRule({ ...base, class: 'view' }).length);
  assert.ok(checkRule({ ...base, writes: [{ to: 'acceleration', value: ['похожее', 'v'] }] }).length);
});
test('§14.1 снимок самодостаточен: продолжение из файла равно непрерывному прогону для каждого профиля', () => {
  for (const k of ['solar', 'galaxies', 'multiverse', 'idealism', 'lastlight', 'nested']) {
    const w = run(made(SCENARIOS[k].config()), 30).world,
      r = readFile(JSON.stringify(worldFile(w)));
    assert.equal(r.kind, 'universe', k);
    assert.equal(physicalHash(run(r.world, 40).world), physicalHash(run(w, 40).world), k);
    assert.equal(timeOf(r.world), timeOf(w));
  }
});

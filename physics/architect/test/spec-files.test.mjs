// T03, T04, T05 и враждебные файлы: §14, §16.2
import test from 'node:test';
import assert from 'node:assert/strict';
import { physicalHash, createWorld } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { step, run } from '../src/core/step.js';
import { worldFile, experimentFile, readFile, restoreExperiment } from '../src/io/files.js';
import { readLegacy, reconstruct } from '../src/io/legacy1.js';
import { createStorage } from '../src/io/storage.js';
import { createTimeline, advance, issue, fork } from '../src/history/timeline.js';
import { body, makeWorld, pairWorld, cmd, startTask, clone, seal, hasError, deepFreeze } from './spec-kit.mjs';

const TYPES = [
  'star',
  'planet',
  'blackhole',
  'neutronstar',
  'whitedwarf',
  'galaxy',
  'quasar',
  'darkmatter',
  'spaceship',
];
const old = (type, i, extra = {}) => ({ type, position: [30 * i, 0, 0], velocity: [0, 0, 0], mass: 1 + i, ...extra });
const legacy = objects => JSON.stringify({ version: '1.0', objects });
const refused = (text, why) => {
  const r = readFile(text);
  assert.equal(r.kind, null, `${why}: принят как ${r.kind}`);
  assert.ok(hasError(r.diagnostics), why);
  assert.ok(!r.world && !r.data, `${why}: отдан частичный мир`);
  return r;
};

// --- T03, T04 ---
test('T03 звезда, неизвестный объект, планета: соседи целы, запись изолирована, есть предупреждение', () => {
  const alien = old('wormhole', 1, { mass: 777, age: 5 });
  const r = readFile(
    legacy([
      old('star', 0, { mass: 10, velocity: [0, 0.5, 0] }),
      alien,
      old('planet', 2, { mass: 0.25, velocity: [0, 1, 0] }),
    ])
  );
  assert.equal(r.kind, 'legacy');
  const { config, report, diagnostics } = readLegacy(deepFreeze(r.data));
  assert.ok(diagnostics.some(d => d.severity === 'warning' && d.path.includes('1')));
  assert.equal(report.source, 3);
  assert.equal(report.moved, 2);
  assert.deepEqual(report.isolated[0].source, alien);
  const { world } = reconstruct(config);
  assert.deepEqual(
    world.entities.map(e => [e.kind, e.m, e.x, e.v]),
    [
      ['star', 10, [0, 0, 0], [0, 0.5, 0]],
      ['planet', 0.25, [60, 0, 0], [0, 1, 0]],
    ]
  );
});

test('T04 все девять типов с нулями и скоростью чёрной дыры', () => {
  const list = TYPES.map((t, i) => old(t, i, { velocity: t === 'blackhole' ? [0.1, -0.2, 0.3] : [0, 0, 0] }));
  list[0].age = 0;
  list[0].fuel = 0;
  list[1].mass = 0;
  const { config, report } = readLegacy(readFile(legacy(list)).data);
  assert.equal(report.moved + report.isolated.length, 9);
  const { world, diagnostics } = reconstruct(config);
  assert.ok(world, JSON.stringify(diagnostics));
  for (const [i, t] of TYPES.entries()) {
    const e = world.entities.find(q => q.x[0] === 30 * i);
    if (!e) {
      assert.ok(
        report.isolated.some(q => q.index === i),
        `${t} пропал молча`
      );
      continue;
    }
    assert.equal(e.m, list[i].mass, `${t}: масса`);
    assert.deepEqual(e.v, list[i].velocity, `${t}: скорость`);
  }
  assert.ok(run(world, 10).ok);
});

test('T04 совпавшие и перекрывающиеся тела старого файла: не исключение, а мир либо диагностика', () => {
  for (const x of [[0, 0, 0], [0.01, 0, 0]]) {
    const { config, diagnostics, report } = readLegacy(
      readFile(legacy([old('star', 0), old('star', 0, { position: x })])).data
    );
    const r = reconstruct(config);
    if (!r.world) assert.ok(hasError([...diagnostics, ...r.diagnostics]));
    else assert.equal(r.world.entities.length + report.isolated.length, 2); // совпавший центр — изоляция с предупреждением, как в тесте ниже
  }
});

test('T05 импорт 1.0: негодные поля изолируются и не портят соседей', () => {
  const bad = [
    null,
    5,
    'star',
    [],
    {},
    old('star', 1, { mass: '5' }),
    old('star', 1, { mass: -1 }),
    old('star', 1, { position: [1, 2] }),
    old('star', 1, { position: [1, '2', 3] }),
    old('star', 1, { velocity: { 0: 1 } }),
    old('__proto__', 1),
    old('constructor', 1),
    old('toString', 1),
  ];
  for (const b of bad) {
    const { config, report } = readLegacy(readFile(legacy([old('planet', 5), b, old('star', 9)])).data);
    assert.equal(report.isolated.length, 1, JSON.stringify(b));
    assert.deepEqual(
      reconstruct(config).world.entities.map(e => e.m),
      [6, 10]
    );
  }
  for (const t of [
    '{"version":"1.0"}',
    '{"version":"1.0","objects":null}',
    '{"version":"1.0","objects":{"length":1}}',
    '{"version":"1.0","objects":"star"}',
  ])
    refused(t, t);
  assert.notEqual(
    readFile(JSON.stringify({ version: '9.0', objects: [old('star', 0)] })).kind,
    'legacy',
    'версия 9.0 принята за 1.0'
  );
});

test('T04 одна запись вне границ мира или совпавшая с другой не отменяет импорт остальных', () => {
  const lost = [];
  for (const [why, b] of Object.entries({
    'масса 1e300': old('star', 1, { mass: 1e300 }),
    'скорость 1e10': old('star', 1, { velocity: [1e10, 0, 0] }),
    'координата 1e13': old('star', 1, { position: [1e13, 0, 0] }),
    'та же точка': old('planet', 5),
  })) {
    const { config, report, diagnostics } = readLegacy(readFile(legacy([old('planet', 5), b, old('star', 9)])).data),
      r = reconstruct(config);
    if (!r.world || r.world.entities.length + report.isolated.length !== 3 || !diagnostics.length) lost.push(why);
  }
  assert.deepEqual(lost, []);
});

test('T05 импорт 1.0 детерминирован, имя с разметкой остаётся текстом', () => {
  const text = legacy([old('star', 0, { name: '<img src=x onerror=alert(1)>' }), old('planet', 2)]);
  const make = () => reconstruct(readLegacy(readFile(text).data).config).world;
  assert.equal(physicalHash(make()), physicalHash(make()));
  assert.equal(typeof make().entities[0].name, 'string');
});

// --- T05: формат 2.0 ---
const sample = () =>
  run(
    apply(pairWorld(0.9, { noiseSigma: 0.01 }), [startTask(), cmd('param.set', { name: 'G', value: 2 }, { tick: 90 })])
      .world,
    40
  ).world;

test('T05 повреждённый, обрезанный и чужой текст', () => {
  const text = JSON.stringify(worldFile(sample()));
  for (const n of [0, 1, 10, text.length >> 1, text.length - 1]) refused(text.slice(0, n), `обрезано до ${n}`);
  for (const t of [
    'null',
    '[]',
    '5',
    '"x"',
    '{}',
    'true',
    '<html></html>',
    '{"format":"architect.universe"}',
    '{"format":"__proto__","schemaVersion":"2.0"}',
    '\u0000',
  ])
    refused(t, t);
  assert.equal(readFile(text).kind, 'universe');
});

test('T05 изменённая цифра ловится контрольной суммой, дата в неё не входит', () => {
  const f = clone(worldFile(sample()));
  assert.equal(readFile(JSON.stringify({ ...f, createdAt: '1999-01-01' })).kind, 'universe');
  const g = clone(f);
  g.world.entities[0].m += 1e-12;
  refused(JSON.stringify(g), 'масса');
  const h = clone(f);
  delete h.contentHash;
  refused(JSON.stringify(h), 'без суммы');
});

test('T05 будущая версия: отказ и сводка', () => {
  for (const v of ['3.0', '2.1', '10.0', 2, null, { a: 1 }]) {
    const r = refused(JSON.stringify(seal({ ...clone(worldFile(sample())), schemaVersion: v })), `версия ${v}`);
    if (v === '3.0') assert.ok(r.summary);
  }
});

const evil = {
  'повтор ID': w => {
    w.entities[1].id = w.entities[0].id;
  },
  'масса строкой': w => {
    w.entities[0].m = '1';
  },
  'масса 1e999': w => {
    w.entities[0].m = 1e999;
  },
  'x из двух': w => {
    w.entities[0].x = [0, 0];
  },
  'v null': w => {
    w.entities[0].v = [0, null, 0];
  },
  'масса −1': w => {
    w.entities[0].m = -1;
  },
  'масса 0': w => {
    w.entities[0].m = 0;
  },
  'x 1e300': w => {
    w.entities[0].x = [1e300, 0, 0];
  },
  'G строкой': w => {
    w.params.G = '1';
  },
  'G 1e300': w => {
    w.params.G = 1e300;
  },
  'шаг 0': w => {
    w.step = { num: 0, den: 1 };
  },
  'шаг строкой': w => {
    w.step = { num: '1', den: 240 };
  },
  'такт −1': w => {
    w.tick = -1;
  },
  'такт 1e300': w => {
    w.tick = 1e300;
  },
  'такт строкой': w => {
    w.tick = '40';
  },
  'счётчик ID мал': w => {
    w.counters.body = 1;
  },
  'счётчик 1e300': w => {
    w.counters.body = 1e300;
  },
  'чужие правила': w => {
    w.rules = { 'gravity.pairs': 2 };
  },
  'pending не массив': w => {
    w.pending = {};
  },
  'pending мусор': w => {
    w.pending = [null];
  },
  'pending в прошлом': w => {
    w.pending[0].tick = 3;
  },
  'applied не массив': w => {
    w.applied = {};
  },
  'applied не строки': w => {
    w.applied = [5];
  },
  'задание мусор': w => {
    w.tasks = [{}];
  },
  'прогресс строкой': w => {
    w.tasks[0].progress.angle = '99';
  },
  'прогресс без r': w => {
    delete w.tasks[0].progress.r;
  },
  'статус чужой': w => {
    w.tasks[0].status = 'x';
  },
  'halted строка': w => {
    w.halted = 'x';
  },
  'учёт строкой': w => {
    w.ledger.external.energy = '0';
  },
  'точка отсчёта': w => {
    w.reference.momentum = [0];
  },
  'ID-разметка': w => {
    w.entities[0].id = '<b>';
  },
  'ID __proto__': w => {
    w.entities[0].id = '__proto__';
  },
  'имя объект': w => {
    w.entities[0].name = {};
  },
  'вид constructor': w => {
    w.entities[0].kind = 'constructor';
  },
  'роль null': w => {
    w.party = null;
  },
  вращение: w => {
    w.entities[0].spin = ['a', 0, 0];
  },
  'зерно число': w => {
    w.seed = 5;
  },
};
test('T05 файл с верной суммой, но негодным содержимым отклоняется целиком', () => {
  const missed = [];
  for (const [why, spoil] of Object.entries(evil)) {
    const f = clone(worldFile(sample()));
    spoil(f.world);
    try {
      f.worldHash = physicalHash(f.world);
    } catch {
      /* сумму мира посчитать нельзя — отказ и так обязателен */
    }
    const r = readFile(JSON.stringify(seal(f)));
    if (r.kind !== null || r.world || !hasError(r.diagnostics)) missed.push(why);
  }
  assert.deepEqual(missed, []);
});

test('T05 принятый файл с переставленными телами продолжает тот же мир (порядок по ID)', () => {
  const w = sample(),
    f = clone(worldFile(w));
  f.world.entities.reverse();
  const r = readFile(JSON.stringify(seal(f)));
  if (r.kind === null) return;
  assert.equal(physicalHash(run(r.world, 50).world), physicalHash(run(w, 50).world));
});

test('T05 __proto__ в файле не отравляет прототипы и не попадает в мир', () => {
  const text = JSON.stringify(worldFile(sample())).replace(
    '"world":{',
    '"world":{"__proto__":{"polluted":1,"halted":"x"},'
  );
  const r = readFile(text);
  assert.equal({}.polluted, undefined);
  if (r.world) {
    assert.equal(r.world.polluted, undefined);
    assert.equal(step(r.world).world.polluted, undefined);
  }
  const l = readFile(
    '{"version":"1.0","__proto__":{"polluted":2},"objects":[{"type":"star","__proto__":{"mass":5},"position":[0,0,0],"velocity":[0,0,0]}]}'
  );
  if (l.kind === 'legacy') {
    const { config } = readLegacy(l.data);
    assert.ok(config.bodies.length === 0 || config.bodies[0].m !== 5, 'масса взята из __proto__');
  }
  assert.equal({}.polluted, undefined);
});

test('T05 пределы: 32 МиБ, глубина 64, 4096 тел, вложенность 100 000', () => {
  refused(`"${'x'.repeat(33 * 1024 * 1024)}"`, 'больше 32 МиБ');
  const deep = n => '['.repeat(n) + ']'.repeat(n);
  refused(deep(100000), 'голая вложенность');
  refused(`{"format":"architect.universe","schemaVersion":"2.0","world":${deep(100000)}}`, 'вложенность в мире');
  refused(`{"version":"1.0","objects":[${deep(100000)}]}`, 'вложенность в старом файле');
  const w = clone(worldFile(sample()));
  w.world.note = JSON.parse(deep(70));
  refused(JSON.stringify(seal(w)), 'глубина 70');
  const many = clone(worldFile(sample())),
    e = many.world.entities[1];
  for (let i = 3; i <= 4200; i++)
    many.world.entities.push({
      ...e,
      id: `b${String(i).padStart(4, '0')}`,
      line: `b${String(i).padStart(4, '0')}`,
      x: [i, 0, 0],
    });
  many.world.counters.body = 4200;
  refused(JSON.stringify(seal(many)), '4200 тел');
  const crowdFile = readFile(legacy(Array.from({ length: 5000 }, (_, i) => old('star', i))));
  if (crowdFile.kind) {
    const r = reconstruct(readLegacy(crowdFile.data).config);
    assert.ok(!r.world && hasError(r.diagnostics), '5000 старых тел');
  }
});

test('T05 наложенные тела в файле: §6.2 — разрешить до деления или отклонить, но без NaN', () => {
  const f = clone(worldFile(pairWorld()));
  f.world.entities[1].x = f.world.entities[0].x;
  f.worldHash = physicalHash(f.world);
  const r = readFile(JSON.stringify(seal(f)));
  if (!r.world) return;
  const s = run(r.world, 3);
  for (const e of s.world.entities) assert.ok([...e.x, ...e.v, e.m].every(Number.isFinite));
});

const experiment = () => {
  const tl = createTimeline(pairWorld(1, { noiseSigma: 0.01 }));
  advance(tl, 20);
  issue(tl, cmd('param.set', { name: 'G', value: 1.1 }, { tick: 20 }));
  advance(tl, 20);
  fork(tl, { from: 'main', tick: 10, name: 'б' });
  advance(tl, 15);
  return clone(experimentFile(tl, { title: 't' }));
};
test('T05 испорченный опыт: отказ либо честное «не совпало», без исключений', () => {
  const must = {
    'цикл родителей': f => {
      f.branches[0].parent = 'v01';
    },
    'сам себе родитель': f => {
      f.branches[1].parent = 'v01';
    },
    'нет родителя': f => {
      f.branches[1].parent = 'zz';
    },
    'развилка в будущем родителя': f => {
      f.branches[1].forkTick = 1000;
    },
    'развилка −5': f => {
      f.branches[1].forkTick = -5;
    },
    'нет ветвей': f => {
      f.branches = [];
    },
    'повтор ветви': f => {
      f.branches[1].id = 'main';
    },
    'журнал null': f => {
      f.branches[0].log = null;
    },
    'активная __proto__': f => {
      f.active = '__proto__';
    },
    'голова null': f => {
      f.branches[0].head = null;
    },
  };
  for (const [why, spoil] of Object.entries(must)) {
    const f = experiment();
    spoil(f);
    refused(JSON.stringify(seal(f)), why);
  }
  const honest = {
    'команда негодна': f => {
      f.branches[0].log[0].command.payload.value = 'x';
    },
    'команда constructor': f => {
      f.branches[0].log[0].command.kind = 'constructor';
    },
    'команда после головы': f => {
      f.branches[0].log[0].tick = 1e6;
    },
    'чужой хеш': f => {
      f.branches[0].head.hash = '0';
    },
    'хеш развилки': f => {
      f.branches[1].forkHash = '0';
    },
  };
  for (const [why, spoil] of Object.entries(honest)) {
    const f = experiment();
    spoil(f);
    const r = readFile(JSON.stringify(seal(f)));
    if (r.kind === null) continue;
    assert.ok(
      restoreExperiment(r.data).report.some(q => !q.match),
      `${why}: отчёт утверждает полное совпадение`
    );
  }
});

// --- T05: хранилище ---
function backend() {
  const m = new Map(),
    s = { m, mode: 'ok' };
  s.api = {
    get: async k => m.get(k),
    del: async k => {
      m.delete(k);
    },
    set: async (k, v) => {
      if (s.mode === 'deny') throw new DOMException('нет доступа', 'SecurityError');
      if (s.mode === 'quota') throw new DOMException('нет места', 'QuotaExceededError');
      if (s.mode === 'drop') return;
      if (s.mode === 'cut') {
        m.set(k, String(v).slice(0, 2));
        return;
      }
      if (s.mode === 'pointer' && k === 'pointer') return; // указатель молча не записался
      if (typeof s.mode === 'number') {
        if (s.mode === 0) throw new DOMException('нет места', 'QuotaExceededError');
        s.mode--;
      }
      m.set(k, v);
    },
  };
  return s;
}
const contents = async st => Promise.all((await st.list()).map(q => st.load(q)));

test('T05 хранилище: отказ записи, квота, молчаливая потеря и обрыв не выдаются за успех, прежнее цело', async () => {
  for (const mode of ['deny', 'quota', 'drop', 'cut', 'pointer', 0, 1]) {
    const b = backend(),
      st = createStorage(b.api);
    for (const t of ['один', 'два', 'три', 'четыре']) assert.equal((await st.save(t, { title: t })).ok, true);
    assert.deepEqual(await contents(st), ['четыре', 'три', 'два'], 'три последних');
    b.mode = mode;
    const r = await st.save('пять', { title: 'пять' });
    assert.equal(r.ok, false, `режим ${mode}`);
    assert.ok(r.reason);
    b.mode = 'ok';
    assert.deepEqual(await contents(st), ['четыре', 'три', 'два'], `режим ${mode}`);
    assert.equal(
      (await st.save('шесть', { title: 'шесть' })).ok,
      true,
      `режим ${mode}: после сбоя запись снова возможна`
    );
    assert.equal((await contents(st))[0], 'шесть');
  }
});

test('T05 хранилище: испорченный слот не выдаётся, остальные читаются; чужая вкладка не затирается', async () => {
  const b = backend(),
    one = createStorage(b.api),
    two = createStorage(b.api);
  await one.save('а', { title: 'а' });
  await one.save('б', { title: 'б' });
  const slots = await one.list();
  b.m.set(slots[0].key, 'порча');
  assert.equal(await one.load(slots[0]), null);
  assert.equal(await one.load(slots[1]), 'а');
  await two.list();
  assert.equal((await two.save('из второй', { title: '2' })).ok, true);
  const r = await one.save('из первой', { title: '1' });
  assert.equal(r.ok, false);
  assert.equal((await contents(two))[0], 'из второй');
});

test('T05 хранилище: две записи одновременно не теряют подтверждённое', async () => {
  const b = backend(),
    st = createStorage(b.api);
  const r = await Promise.all([st.save('первая', { title: '1' }), st.save('вторая', { title: '2' })]);
  const have = await contents(st);
  ['первая', 'вторая'].forEach((t, i) => {
    if (r[i].ok) assert.ok(have.includes(t), `«${t}» подтверждена, но не читается`);
  });
});

test('T05 хранилище: испорченный указатель — список остаётся массивом', async () => {
  for (const junk of ['{bad', 5, null, {}, { revision: 1 }]) {
    const b = backend();
    b.m.set('pointer', junk);
    assert.ok(Array.isArray(await createStorage(b.api).list()), JSON.stringify(junk));
  }
});

test('§14.1 файл вселенной самодостаточен: createWorld → файл → тот же хеш', () => {
  const { world } = createWorld({
    profile: 'orbital.dimensionless.v1',
    seed: 'ü<script>\u2028',
    params: { G: 1, epsilon: 0, noiseSigma: 0 },
    bodies: [body([0, 0, 0], [0, 0, 0], 1, 0.1, { name: '</script>\u2028"\\' })],
  });
  const r = readFile(JSON.stringify(worldFile(world)));
  assert.deepEqual(r.world, world);
  assert.equal(physicalHash(r.world), physicalHash(world));
});

test('§14 файл, записанный самой программой, обязан читаться: мир у границ допустимых величин', () => {
  const unread = [];
  for (const [why, bodies, params] of [
    ['тело улетело за 1e12', [body([1e12, 0, 0], [1e9, 0, 0])], { G: 0 }],
    [
      'слияние масс 1e12+1e12',
      [body([-0.1, 0, 0], [60, 0, 0], 1e12, 0.05), body([0.1, 0, 0], [-60, 0, 0], 1e12, 0.05)],
      { G: 0 },
    ],
    [
      'скорость выше 1e9 от тяготения',
      [body([0, 0, 0], [0, 0, 0], 1e12, 0), body([1e-3, 0, 0], [0, 0, 0], 1e12, 0)],
      { G: 1 },
    ],
  ]) {
    const r = run(makeWorld(bodies, params), 2); // остановка мира — тоже верный ответ, но и он должен читаться
    const back = readFile(JSON.stringify(worldFile(r.world)));
    if (back.kind !== 'universe') unread.push(`${why}: ok=${r.ok}, ${back.diagnostics.map(d => d.code)}`);
  }
  assert.deepEqual(unread, []);
});

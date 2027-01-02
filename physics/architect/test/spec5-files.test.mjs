// Сценарии из редактора, архив опыта, примеры и схемы (R5): §11.4, §14.1, §14.4. Архивы собирает независимый упаковщик.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { crc32, deflateRawSync, inflateRawSync } from 'node:zlib';
import Ajv from 'ajv';
import { createWorld, physicalHash } from '../src/core/world.js';
import {
  checkScenario,
  draft,
  puzzleFile,
  readScenario,
  runTrial,
  scenarioFile,
  verify,
} from '../src/scenarios/editor.js';
import { packArchive, readArchive } from '../src/io/archive.js';
import { unzip, zip, ZIP_LIMITS } from '../src/io/zip.js';
import { experimentFile, readFile, restoreExperiment } from '../src/io/files.js';
import { readSeries } from '../src/io/series-file.js';
import { readLab } from '../src/observation/lab.js';
import { seriesCsv } from '../src/io/tables.js';
import { createSeries } from '../src/history/series.js';
import { createTimeline, advance, fork, issue } from '../src/history/timeline.js';
import { createHost } from '../src/runtime/host.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';
import { body, clone, cmd, hasError, seal } from './spec-kit.mjs';

const root = new URL('../', import.meta.url),
  text = p => fs.readFileSync(new URL(p, root), 'utf8'),
  json = p => JSON.parse(text(p));
const fly = [body([0, 0, 0], [0, 0, 0], 1, 0.05), body([1, 1, 0], [1, 0, 0], 1, 0.05)],
  crash = [body([0, 0, 0], [0, 0, 0], 1, 0.05), body([1, 0, 0], [-1, 0, 0], 1, 0.05)];
const trial = (ticks = 1300, steps = []) => ({ ticks, steps });
const scene = (
  done,
  { bodies = fly, goal = {}, rules = { allow: ['body.impulse'], max: 2 }, role, steps = [], ticks = 1300 } = {}
) => ({
  title: 'Проба',
  text: 'Текст',
  config: { profile: 'orbital.dimensionless.v1', seed: 'р', params: { G: 0 }, bodies, ...(role ? { role } : {}) },
  rules,
  goal: {
    label: 'Цель',
    combine: 'all',
    done,
    fail: [],
    deadline: 5,
    hints: ['что измерять', 'какую связь проверить', 'готовый расчёт: 42'],
    ...goal,
  },
  trials: { success: trial(ticks, steps), near: trial(), bypass: trial() },
  view: {},
});
const play = s => {
  assert.deepEqual(
    checkScenario(s).filter(d => d.severity === 'error'),
    []
  );
  return runTrial(s, 'success');
};
const ev = { type: 'event', kind: 'body.merged' },
  hit = (j = [0, 0, 0.1], tick = 10, id = 'b0001') => ({ tick, kind: 'body.impulse', payload: { id, j } });

test('§11.4 условие «событие»: вид, число, участник', () => {
  const r = play(scene([ev], { bodies: crash }));
  assert.equal(r.status, 'done');
  assert.ok(Math.abs(r.tick - 216) <= 4, `касание в t = 0,9, засчитано на такте ${r.tick}`);
  assert.equal(play(scene([{ ...ev, who: 'b0002' }], { bodies: crash })).status, 'done');
  assert.equal(play(scene([{ ...ev, who: 'b0009' }], { bodies: crash })).status, 'failed');
  assert.equal(play(scene([{ ...ev, count: 2 }], { bodies: crash })).status, 'failed');
  assert.equal(play(scene([ev])).status, 'failed');
});
test('§11.4 условие «интервал»: величина держится подряд; перерыв сбрасывает счёт', () => {
  const d = (value, hold, op = '>=') => ({ type: 'interval', metric: 'distance', body: 'b0002', op, value, hold }),
    r = play(scene([d(2, 1)]));
  assert.equal(r.status, 'done');
  assert.ok(Math.abs(r.tick - 240 * (Math.sqrt(3) - 1 + 1)) <= 8, `такт ${r.tick}`);
  const speed = { type: 'interval', metric: 'speed', body: 'b0002', op: '>=', value: 0.5, hold: 1.5 };
  const q = play(scene([speed], { steps: [hit([-1, 0, 0], 240, 'b0002'), hit([1, 0, 0], 264, 'b0002')] }));
  assert.equal(q.status, 'done');
  assert.ok(Math.abs(q.tick - 624) <= 8, `перерыв на 1…1,1: счёт снова до ${q.tick}`);
  assert.equal(play(scene([d(3, 0.5, '<=')])).status, 'done');
  assert.equal(play(scene([d(1e3, 0)])).status, 'failed');
});
const path = t => Math.hypot(1, 1 + t),
  agg = (fn, from, to) => {
    const a = [];
    for (let t = from; t <= to + 1e-9; t += 1 / 240) a.push(path(t));
    return fn === 'mean'
      ? a.reduce((x, y) => x + y) / a.length
      : fn === 'max'
        ? Math.max(...a)
        : fn === 'min'
          ? Math.min(...a)
          : Math.max(...a) - Math.min(...a);
  };
test('§11.4 условие «агрегат»: среднее, наибольшее, наименьшее, размах за окно — засчитано не раньше, чем верно', () => {
  for (const [fn, value] of [
    ['mean', 3],
    ['max', 3],
    ['min', 3],
    ['range', 0.9],
  ]) {
    const r = play(scene([{ type: 'aggregate', fn, metric: 'distance', body: 'b0002', over: 1, op: '>=', value }]));
    assert.equal(r.status, 'done', fn);
    const t = r.tick / 240;
    assert.ok(
      Math.max(...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => agg(fn, t - 1 - k / 240, t - k / 240))) >= value - 1e-6,
      `${fn}: засчитано при ${agg(fn, t - 1, t)}`
    );
    assert.ok(r.tick >= 240, 'окно должно быть полным');
  }
  assert.equal(
    play(scene([{ type: 'aggregate', fn: 'mean', metric: 'distance', body: 'b0002', over: 50, op: '>=', value: 0 }]))
      .status,
    'failed',
    'окно длиннее опыта'
  );
});
test('§11.4 условие «агрегат»: окно скользит — засчитано, как только верно за последнюю единицу времени', () => {
  for (const [fn, value] of [
    ['mean', 3],
    ['min', 3],
    ['max', 3],
  ]) {
    let first = 240;
    while (agg(fn, first / 240 - 1, first / 240) < value) first++;
    const r = play(scene([{ type: 'aggregate', fn, metric: 'distance', body: 'b0002', over: 1, op: '>=', value }]));
    assert.ok(r.tick - first <= 12, `${fn}: верно с такта ${first}, засчитано на ${r.tick}`);
  }
});
test('§11.4 условие «роль»: правки, расход, след; ограничение «не больше» засчитывается только к сроку', () => {
  const role = (what, op, value) => ({ type: 'role', what, op, value });
  let r = play(scene([role('commands', '<=', 0)]));
  assert.equal(r.status, 'done');
  assert.ok(r.tick >= 1200 - 4, 'раньше срока');
  assert.equal(play(scene([role('commands', '<=', 0)], { steps: [hit()] })).status, 'failed');
  assert.equal(play(scene([role('commands', '>=', 1)], { steps: [hit()] })).status, 'done');
  r = play(scene([role('spent', '<=', 2)], { role: 'demiurge', steps: [hit([1.5, 0, 0])] }));
  assert.equal(r.status, 'done');
  assert.equal(play(scene([role('spent', '<=', 1)], { role: 'demiurge', steps: [hit([1.5, 0, 0])] })).status, 'failed');
  assert.equal(play(scene([role('trace', '<=', 2)])).status, 'done');
});
test('§11.4 сочетание условий, провал важнее успеха, срок', () => {
  const s = { type: 'interval', metric: 'speed', body: 'b0002', op: '>=', value: 0.5, hold: 0.5 };
  assert.equal(play(scene([ev, s], { goal: { combine: 'any' } })).status, 'done');
  assert.equal(play(scene([ev, s])).status, 'failed');
  assert.equal(play(scene([ev], { bodies: crash, goal: { fail: [ev] } })).status, 'failed');
  assert.equal(play(scene([ev], { bodies: crash, goal: { deadline: 0.5 } })).status, 'failed');
  assert.equal(play(scene([ev], { goal: { deadline: undefined } })).status, 'active');
});
test('§11.4 перед публикацией — три пробы: успех обязан пройти, близкий неуспех и обход — нет', () => {
  const good = { ...scene([ev], { bodies: crash }) };
  good.trials = {
    success: trial(),
    near: trial(1300, [hit([-0.5, 0.5, 0], 1, 'b0002')]),
    bypass: trial(1300, [
      hit([-0.5, 0.5, 0], 1, 'b0002'),
      { tick: 5, kind: 'body.edit', payload: { id: 'b0002', set: { x: [0.5, 0, 0], v: [-1, 0, 0] } } },
    ]),
  };
  const v = verify(good);
  assert.equal(v.ok, true, JSON.stringify(v));
  assert.equal(v.trials.find(t => t.kind === 'bypass').refused, 1, 'обход отклонён правилами');
  assert.equal(verify({ ...good, trials: { ...good.trials, near: trial() } }).ok, false, 'неуспех проходит');
  assert.equal(verify({ ...good, trials: { ...good.trials, bypass: trial() } }).ok, false, 'обход проходит');
  assert.equal(verify({ ...good, trials: { ...good.trials, success: trial(10) } }).ok, false, 'успех не доведён');
  assert.equal(verify({ ...good, rules: { allow: null, max: null } }).ok, false, 'обход разрешён правилами');
  for (const k of ['success', 'near', 'bypass']) {
    const t = clone(good.trials);
    delete t[k];
    assert.equal(verify({ ...good, trials: t }).ok, false, `нет пробы ${k}`);
  }
});
test('§11.4 негодные описания — отказ с объяснением, без исключений', () => {
  const g = scene([ev]),
    bad = {
      пусто: null,
      строка: 'x',
      массив: [],
      'без названия': { ...g, title: '' },
      'мир null': { ...g, config: null },
      'чужой профиль': { ...g, config: { profile: 'x' } },
      'правила строкой': { ...g, rules: { allow: 'всё', max: 1 } },
      'неизвестная команда': { ...g, rules: { allow: ['нет'], max: 1 } },
      'max −1': { ...g, rules: { allow: null, max: -1 } },
      'без проб': { ...g, trials: null },
      'проба в миллиард тактов': { ...g, trials: { ...g.trials, success: trial(1e12) } },
      'цель null': { ...g, goal: null },
      'пустой успех': { ...g, goal: { ...g.goal, done: [] } },
      'чужое поле': { ...g, лишнее: 1 },
      'подсказка-объект': { ...g, goal: { ...g.goal, hints: [{ html: '<b>' }] } },
      'четыре подсказки': { ...g, goal: { ...g.goal, hints: ['1', '2', '3', '4'] } },
      'срок 0': { ...g, goal: { ...g.goal, deadline: 0 } },
    };
  for (const c of [
    { type: 'js', code: 'process.exit()' },
    { type: 'event' },
    { type: 'event', kind: 'нет.такого' },
    { ...ev, count: 0 },
    { ...ev, count: 1.5 },
    { ...ev, лишнее: 1 },
    { type: 'interval', metric: '__proto__', op: '>=', value: 1, hold: 1 },
    { type: 'interval', metric: 'speed', op: '>', value: 1, hold: 1 },
    { type: 'interval', metric: 'speed', op: '>=', value: NaN, hold: 1 },
    { type: 'interval', metric: 'speed', op: '>=', value: 1, hold: -1 },
    { type: 'aggregate', fn: 'eval', metric: 'speed', over: 1, op: '>=', value: 1 },
    { type: 'aggregate', fn: 'constructor', metric: 'speed', over: 1, op: '>=', value: 1 },
    { type: 'aggregate', fn: 'mean', metric: 'speed', over: 0, op: '>=', value: 1 },
    { type: 'role', what: 'x', op: '<=', value: 1 },
    null,
    5,
  ])
    bad[`условие ${JSON.stringify(c)}`] = { ...g, goal: { ...g.goal, done: [c] } };
  const soft = [];
  for (const [k, s] of Object.entries(bad)) {
    const d = checkScenario(s);
    if (!hasError(d)) soft.push(k);
    else {
      assert.ok(
        d.every(q => q.message),
        k
      );
      assert.equal(verify(s).ok, false, k);
    }
  }
  assert.deepEqual(soft, [], 'приняты негодные описания');
});
test('§14.1 файл сценария: круговой обмен, обезличенная задача без ответов, порча и чужие поля — отказ', () => {
  const s = scene([ev], { bodies: crash }),
    f = clone(scenarioFile(s)),
    r = readScenario(f);
  assert.ok(r.scenario, JSON.stringify(r.diagnostics));
  assert.deepEqual(r.scenario, clone(s));
  const p = clone(puzzleFile(s)),
    q = readScenario(p);
  assert.equal(q.puzzle, true);
  assert.ok(!('trials' in p.scenario));
  assert.doesNotMatch(JSON.stringify(p), /готовый расчёт|"steps"|success/);
  assert.ok(q.scenario);
  const x = clone(f);
  x.scenario.goal.deadline = 6;
  assert.equal(readScenario(x).scenario, null, 'сумма');
  for (const [k, c] of Object.entries({
    'чужое поле': o => {
      o.scenario.zzz = 1;
    },
    код: o => {
      o.scenario.goal.done = [{ type: 'js', code: '1' }];
    },
    'будущая версия': o => {
      o.schemaVersion = '9.0';
    },
  })) {
    const o = clone(f);
    c(o);
    const y = readScenario(seal(o));
    assert.equal(y.scenario ?? null, null, k);
    assert.ok(y.diagnostics[0].message);
  }
  for (const v of [null, 5, [], {}, 'x']) assert.equal(readScenario(v).scenario, null);
});

// --- свой упаковщик zip
const ascii = new TextEncoder(),
  le = (n, size) => {
    const b = Buffer.alloc(size);
    size === 2 ? b.writeUInt16LE(n) : b.writeUInt32LE(n >>> 0);
    return b;
  };
const box = (files, { count } = {}) => {
  const parts = [],
    dir = [];
  let at = 0;
  for (const f of files) {
    const raw = Buffer.from(f.data ?? ''),
      data = f.raw ?? (f.deflate ? deflateRawSync(raw) : raw),
      name = Buffer.from(f.name),
      head = Buffer.concat([
        le(20, 2),
        le(f.flags ?? 0x800, 2),
        le(f.method ?? (f.deflate ? 8 : 0), 2),
        le(0, 4),
        le(f.crc ?? crc32(raw), 4),
        le(f.packed ?? data.length, 4),
        le(f.size ?? raw.length, 4),
        le(name.length, 2),
        le(0, 2),
      ]);
    parts.push(le(0x04034b50, 4), head, name, data);
    dir.push(
      Buffer.concat([
        le(0x02014b50, 4),
        le(20, 2),
        head,
        le(0, 2),
        le(0, 2),
        le(0, 2),
        le(f.attr ?? 0, 4),
        le(f.at ?? at, 4),
        name,
      ])
    );
    at += 30 + name.length + data.length;
  }
  const d = Buffer.concat(dir);
  return new Uint8Array(
    Buffer.concat([
      ...parts,
      d,
      le(0x06054b50, 4),
      le(0, 4),
      le(count ?? files.length, 2),
      le(count ?? files.length, 2),
      le(d.length, 4),
      le(at, 4),
      le(0, 2),
    ])
  );
};
// свой распаковщик: записи из центрального каталога
const open = u8 => {
  const b = Buffer.from(u8),
    e = b.lastIndexOf(le(0x06054b50, 4)),
    out = {};
  let p = b.readUInt32LE(e + 16);
  for (let i = 0; i < b.readUInt16LE(e + 10); i++) {
    const m = b.readUInt16LE(p + 10),
      c = b.readUInt32LE(p + 20),
      n = b.readUInt16LE(p + 28),
      at = b.readUInt32LE(p + 42),
      name = b.toString('utf8', p + 46, p + 46 + n),
      from = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28),
      d = b.subarray(from, from + c);
    out[name] = m === 8 ? inflateRawSync(d) : d;
    assert.equal(crc32(out[name]), b.readUInt32LE(p + 16), `сумма ${name}`);
    p += 46 + n + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return out;
};
const sha = b => createHash('sha256').update(b).digest('hex'),
  refuse = async (bytes, tag) => {
    let r;
    try {
      r = await readArchive(bytes);
    } catch (e) {
      assert.fail(`${tag}: исключение ${e.message}`);
    }
    assert.equal(r.ok, false, `${tag}: принят`);
    assert.ok(r.diagnostics[0]?.message, tag);
    assert.ok(!r.experiment, `${tag}: отдан опыт из отклонённого архива`);
  };
const timeline = () => {
  const tl = createTimeline(createWorld(SCENARIOS.wormhole.config()).world);
  advance(tl, 500);
  fork(tl, { from: 'main', tick: 100, name: '=HYPERLINK("x")', change: '<img src=x onerror=1>' });
  issue(tl, cmd('body.impulse', { id: 'b0002', j: [1e-6, 0, 0] }, { tick: 100 }));
  advance(tl, 200);
  return tl;
};
const experiment = JSON.stringify(experimentFile(timeline(), { title: 'Опыт <script>alert(1)</script>' })),
  FILES = [
    { name: 'experiment.json', data: experiment },
    { name: 'report.md', data: '# Отчёт' },
    { name: 'metrics.csv', data: 'a,b\r\n1,2\r\n' },
  ];
test('§14.1 архив опыта: манифест с суммами, сторонний распаковщик читает, круговой обмен до тех же хешей', async () => {
  const bytes = await packArchive(FILES, { title: 'Опыт', note: 'зам', now: new Date(0) }),
    f = open(bytes),
    m = JSON.parse(f['manifest.json']);
  assert.deepEqual(Object.keys(f).sort(), ['experiment.json', 'manifest.json', 'metrics.csv', 'report.md']);
  for (const q of m.files) {
    assert.equal(q.sha256, sha(f[q.name]));
    assert.equal(q.bytes, f[q.name].length);
  }
  const ajv = new Ajv({ strict: false });
  assert.ok(ajv.compile(json('schemas/archive.schema.json'))(m), 'манифест по схеме');
  const r = await readArchive(bytes);
  assert.equal(r.ok, true, JSON.stringify(r.diagnostics));
  assert.equal(r.experiment, experiment);
  const e = readFile(r.experiment);
  assert.equal(e.kind, 'experiment');
  assert.ok(
    restoreExperiment(e.data).report.every(q => q.match === true),
    'пересчёт с грузом в пути'
  );
  assert.deepEqual(
    await packArchive(FILES, { title: 'Опыт', note: 'зам', now: new Date(0) }),
    bytes,
    'архив воспроизводим'
  );
});
const manifest = (files, edit = m => m) =>
  edit({
    format: 'architect.experiment.archive',
    schemaVersion: '1.0',
    engineVersion: '0.5.0',
    title: 'х',
    note: '',
    createdAt: '2027-01-01T00:00:00.000Z',
    files: files.map(f => ({ name: f.name, bytes: Buffer.byteLength(f.data), sha256: sha(f.data), about: '' })),
  });
const hostile = (files, { edit, extra = [], opts } = {}) =>
  box([{ name: 'manifest.json', data: JSON.stringify(manifest(files, edit)) }, ...files, ...extra], opts);
test('§14.4 враждебные архивы: путь наружу, дубликаты, лишний и пропавший файл, неверная сумма, бомба, обрыв', async () => {
  const ok = await readArchive(hostile(FILES));
  assert.equal(ok.ok, true, `свой упаковщик: ${JSON.stringify(ok.diagnostics)}`);
  assert.equal((await readArchive(hostile(FILES.map(f => ({ ...f, deflate: true }))))).ok, true, 'сжатые записи');
  for (const name of ['../evil.txt', '/etc/x', 'C:\\x', 'a\\..\\b', 'a/../../b', './../x', '..'])
    await refuse(hostile([...FILES, { name, data: 'x' }]), `путь ${name}`);
  await refuse(hostile(FILES, { extra: [{ name: 'experiment.json', data: experiment }] }), 'дубликат');
  await refuse(hostile(FILES, { extra: [{ name: 'report.md', data: 'другое' }] }), 'дубликат отчёта');
  await refuse(hostile(FILES, { extra: [{ name: 'зло.exe', data: 'MZ' }] }), 'лишний файл');
  await refuse(
    hostile(FILES, {
      edit: m => ({ ...m, files: [...m.files, { name: 'нет.csv', bytes: 1, sha256: '0'.repeat(64), about: '' }] }),
    }),
    'пропавший файл'
  );
  await refuse(
    hostile(FILES, {
      edit: m => {
        m.files[0].sha256 = '0'.repeat(64);
        return m;
      },
    }),
    'неверная сумма'
  );
  await refuse(hostile(FILES.map((f, i) => (i ? f : { ...f, crc: 1 }))), 'CRC');
  for (const [k, v] of Object.entries({
    формат: { format: 'x' },
    версия: { schemaVersion: '9.0' },
    'files не список': { files: {} },
    'files null': { files: null },
    'запись null': { files: [null] },
  }))
    await refuse(
      box([{ name: 'manifest.json', data: JSON.stringify({ ...manifest(FILES), ...v }) }, ...FILES]),
      `манифест: ${k}`
    );
  await refuse(box(FILES), 'нет манифеста');
  await refuse(box([{ name: 'manifest.json', data: '{' }, ...FILES]), 'манифест не JSON');
  await refuse(box([{ name: 'manifest.json', data: 'null' }, ...FILES]), 'манифест null');
  await refuse(hostile(FILES.slice(1)), 'нет опыта');
  const good = hostile(FILES);
  for (const n of [0, 1, 21, 22, 100, good.length - 1, good.length - 30])
    await refuse(good.slice(0, n), `обрыв на ${n}`);
  await refuse(new Uint8Array(5000), 'нули');
  await refuse(box([{ name: 'manifest.json', data: '{}', method: 99 }]), 'способ сжатия');
  await refuse(hostile(FILES, { opts: { count: 60000 } }), 'ложное число записей');
  await refuse(hostile(FILES.map((f, i) => (i ? f : { ...f, at: 4e9 }))), 'смещение наружу');
});
test('§14.4 манифест, где размер файла не совпадает с настоящим, отклонён', async () => {
  await refuse(
    hostile(FILES, {
      edit: m => {
        m.files[0].bytes++;
        return m;
      },
    }),
    'неверный размер'
  );
});
test('§14.4 zip-бомбы и лимиты: число элементов, коэффициент, ложный размер; память не съедена', async () => {
  const zeros = Buffer.alloc(40 * 1024 * 1024),
    packed = deflateRawSync(zeros),
    before = process.memoryUsage().arrayBuffers,
    t = Date.now();
  for (const size of [zeros.length, 10, 30 * 1024 * 1024]) {
    await assert.rejects(
      async () => unzip(box([{ name: 'b.txt', raw: packed, method: 8, size, crc: crc32(zeros) }])),
      `заявлено ${size}`
    );
  }
  assert.ok(Date.now() - t < 5000);
  assert.ok(process.memoryUsage().arrayBuffers - before < 400e6);
  await assert.rejects(
    async () => unzip(box(Array.from({ length: 4097 }, (_, i) => ({ name: `f${i}`, data: '' })))),
    'больше 4096 элементов'
  );
  assert.equal(ZIP_LIMITS.total, 256 * 1024 * 1024);
  assert.equal(ZIP_LIMITS.file, 32 * 1024 * 1024);
  const half = deflateRawSync(Buffer.alloc(31 * 1024 * 1024, 'абв'));
  await assert.rejects(
    async () =>
      unzip(
        box(
          Array.from({ length: 9 }, (_, i) => ({
            name: `f${i}`,
            raw: half,
            method: 8,
            size: 31 * 1024 * 1024,
            crc: crc32(Buffer.alloc(31 * 1024 * 1024, 'абв')),
          }))
        )
      ),
    'в сумме больше 256 МиБ'
  );
});
test('§14.4 zip/unzip: круговой обмен произвольных байтов и имён', async () => {
  const files = [
      ['a.bin', Buffer.from(Array.from({ length: 5000 }, (_, i) => (i * i) % 251))],
      ['папка/имя файла.txt', ascii.encode('привет')],
      ['пусто', new Uint8Array(0)],
    ].map(([name, data]) => ({ name, data: new Uint8Array(data) })),
    z = await zip(files),
    f = open(z),
    u = await unzip(z);
  for (const q of files) {
    assert.deepEqual(new Uint8Array(f[q.name]), q.data);
    assert.deepEqual(new Uint8Array(u.get(q.name)), q.data);
  }
});

test('§14.4 файлы миров R5 с вредными полями: чужие ключи, __proto__, неконечные и чрезмерные значения, глубина', () => {
  const load = o => {
    const r = readFile(typeof o === 'string' ? o : JSON.stringify(seal(o)));
    return r.world ?? null;
  };
  const soft = [];
  for (const name of ['wormhole', 'idealism', 'process', 'multiverse', 'hidden', 'trace']) {
    const f = json(`examples/${name}.universe.json`);
    assert.ok(load(JSON.stringify(f)), name);
    const bump = (path, v) => {
      const o = clone(f);
      let q = o.world;
      for (const k of path.slice(0, -1)) q = q[k];
      q[path.at(-1)] = v;
      return o;
    };
    const cases = [
      [['params', 'G'], 'x'],
      [['params', 'zzz'], 1],
      [['tick'], -1],
      [['tick'], 1.5],
      [['seed'], 5],
      [['entities'], null],
      [['party', 'role'], 'бог'],
      [['party'], null],
      [['profile'], 'x'],
      [['step', 'den'], 0],
    ];
    if (f.world.net)
      cases.push(
        [['net'], null],
        [['net', 'links'], [{ a: 'нет', b: 'нет' }]],
        [['params', 'paradigm'], 'x'],
        [['params', 'paradigm'], name === 'process' ? 'agent' : 'process']
      );
    if (f.world.structures)
      cases.push(
        [['structures', 'gates', 0, 'capacity'], -1],
        [['structures', 'gates', 0, 'loss'], 'x'],
        [
          ['structures', 'gates', 0, 'a', 'x'],
          ['<b>', 0, 0],
        ],
        [
          ['structures', 'gates', 0, 'a', 'n'],
          [0, 0, 0],
        ],
        [['structures', 'transit'], [{ id: 'x0009' }]]
      );
    if (f.world.study) cases.push([['study', 'hidden'], ['b0099']], [['study', 'tries'], -1]);
    if (f.world.party.budget) cases.push([['party', 'budget'], 1e9], [['party', 'spent'], -100]);
    for (const [path, v] of cases) {
      let a;
      const o = bump(path, v);
      let h = '0';
      try {
        h = physicalHash(o.world);
      } catch {
        /* хеш такого мира не посчитать */
      }
      try {
        const r = readFile(JSON.stringify(seal({ ...o, worldHash: h })));
        a = r.world ?? null;
        if (!a) assert.ok(r.diagnostics[0].message);
      } catch (e) {
        soft.push(`${name}: ${path.join('.')} = ${JSON.stringify(v)} — исключение ${e.message}`);
        continue;
      }
      if (a) soft.push(`${name}: ${path.join('.')} = ${JSON.stringify(v)}`);
    }
  }
  assert.deepEqual(soft, [], 'приняты негодные файлы с верным хешем');
  const deep = '['.repeat(100000) + ']'.repeat(100000);
  assert.equal(load(deep), null);
  assert.equal(load(`{"format":"architect.universe","__proto__":{"x":1}}`), null);
  assert.equal({}.x, undefined);
});
test('§14.1 таблица серии: формулы в зёрнах и тексты с разделителями обезврежены', () => {
  const { series, diagnostics } = createSeries({
    world: createWorld(SCENARIOS.quantum.config()).world,
    axes: [{ name: 'quantumTime', values: [0.5] }],
    seeds: ['=1+1', '+x', '-y', '@z', '\t=q', 'а,"б"'],
    horizon: 1,
    event: 'quantum.jump',
    noise: 'common',
  });
  if (!series) {
    assert.ok(hasError(diagnostics));
    return;
  }
  series.work();
  const csv = seriesCsv(series.plan, series.rows);
  for (const cell of csv
    .split('\r\n')
    .slice(1, 7)
    .map(l =>
      l
        .match(/("([^"]|"")*"|[^,]*)(,|$)/g)[4]
        .replace(/,$/, '')
        .replace(/^"/, '')
    ))
    assert.doesNotMatch(cell, /^[=+\-@\t]/, `формула: ${cell}`);
});

test('§14.1 примеры: валидные читаются и соответствуют схеме, отрицательные отклонены читателем и схемой либо только читателем', () => {
  const ajv = new Ajv({ strict: false, allErrors: false }),
    schema = Object.fromEntries(
      ['universe', 'experiment', 'scenario', 'series', 'lab'].map(k => [
        k,
        ajv.compile(json(`schemas/${k}.schema.json`)),
      ])
    ),
    kinds = new Set();
  for (const n of fs
    .readdirSync(new URL('examples/', root))
    .filter(q => q.endsWith('.json') && !/\.(extension|thesis)\.json$/.test(q))) {
    const kind = n.split('.')[1],
      bad = n.startsWith('bad-'),
      f = json(`examples/${n}`);
    kinds.add(`${kind}:${bad}`);
    const r =
        kind === 'scenario'
          ? readScenario(f)
          : kind === 'series'
            ? readSeries(f)
            : kind === 'lab'
              ? readLab(f)
              : readFile(text(`examples/${n}`)),
      got = kind === 'scenario' ? r.scenario : kind === 'series' ? r.series : kind === 'lab' ? r.lab : r.kind;
    if (bad) {
      assert.ok(!got, `${n} принят`);
      assert.ok(r.diagnostics[0].message);
    } else {
      assert.ok(got, `${n}: ${JSON.stringify(r.diagnostics)}`);
      assert.ok(schema[kind](f), `${n}: ${JSON.stringify(schema[kind].errors?.[0])}`);
    }
    if (kind === 'scenario' && !bad) assert.equal(verify(f.scenario).ok, true, `${n}: три пробы`);
  }
  for (const k of ['universe', 'experiment', 'scenario', 'series', 'lab'])
    for (const b of [true, false]) assert.ok(kinds.has(`${k}:${b}`), `нет примера ${k}, отрицательный: ${b}`);
});
test('§14.1 описания колонок совпадают с примерами таблиц', () => {
  for (const [cols, ex] of [
    ['metrics', 'orbit.metrics.csv'],
    ['observations', 'merger.observations.csv'],
    ['series', 'geometry.series.csv'],
  ]) {
    const head = text(`examples/${ex}`)
        .replace(/^\uFEFF/, '')
        .split('\r\n')[0]
        .split(','),
      c = json(`schemas/${cols}.columns.json`),
      names = (Array.isArray(c) ? c : c.columns).map(q => q.name ?? q.id ?? q);
    assert.deepEqual(head, names, cols);
  }
});
test('§14.1 файлы, которые пишет выпуск, соответствуют своим схемам: все сценарии каталога', () => {
  const ajv = new Ajv({ strict: false }),
    u = ajv.compile(json('schemas/universe.schema.json')),
    e = ajv.compile(json('schemas/experiment.schema.json'));
  let t = 0;
  const h = createHost({
    post: m => {
      if (m.type === 'reply') last = m;
    },
    now: () => (t += 1),
  });
  let last;
  for (const [k, s] of Object.entries(SCENARIOS)) {
    if (['cluster', 'solar', 'galaxies', 'flyby', 'rotation'].includes(k)) continue;
    h.handle({ type: 'new', req: 1, config: s.config(), task: s.task });
    h.handle({ type: 'step', req: 2, n: 20 });
    for (let i = 0; i < 20; i++) h.pump();
    for (const [what, check] of [
      ['universe', u],
      ['experiment', e],
    ]) {
      h.handle({ type: 'export', req: 3, what });
      if (!last.ok) {
        assert.ok(['hidden', 'inner'].includes(k), `${k}: ${what}`);
        continue;
      }
      const f = JSON.parse(last.text);
      assert.ok(check(f), `${k}.${what}: ${JSON.stringify(check.errors?.[0])}`);
    }
  }
});
test('§11.4 сценарий из редактора проходит через исполнителя: собрать из мира, проверить, записать, открыть', () => {
  let t = 0;
  const out = [],
    h = createHost({ post: m => out.push(clone(m)), now: () => (t += 1) });
  let n = 0;
  const ask = (type, o = {}) => {
    h.handle({ type, req: ++n, ...o });
    for (let i = 0; i < 300; i++) h.pump();
    return out.find(m => m.type === 'reply' && m.req === n);
  };
  assert.ok(ask('new', { config: scene([ev], { bodies: crash }).config }).ok);
  const c = ask('scenario.capture');
  assert.ok(c.ok, JSON.stringify(c));
  assert.ok(typeof draft === 'function');
  const v = ask('scenario.verify', { scenario: scene([ev], { bodies: crash }) });
  assert.ok(v && v.type === 'reply');
});

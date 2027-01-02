// §14.1: у каждого формата есть схема или описание колонок, годный пример, негодный пример и проверка чтения.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Ajv from 'ajv';
import { all, textOf } from '../dev/schemas.mjs';
import { readFile, restoreExperiment, worldFile } from '../src/io/files.js';
import { checkRule } from '../src/systems/declared.js';
import { readDossier } from '../src/io/thesis.js';
import { readLab } from '../src/observation/lab.js';
import { cell } from '../src/io/tables.js';
import { createWorld } from '../src/core/world.js';
import { run } from '../src/core/step.js';
import { readScenario, verify, puzzleFile } from '../src/scenarios/editor.js';
import { readSeries } from '../src/io/series-file.js';
import { packArchive, readArchive } from '../src/io/archive.js';
import { listZip, zip, unzip, safeName } from '../src/io/zip.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';

const json = p => JSON.parse(fs.readFileSync(p, 'utf8')),
  ajv = new Ajv({ strict: false, allErrors: true });
const check = {
  universe: ajv.compile(json('schemas/universe.schema.json')),
  experiment: ajv.compile(json('schemas/experiment.schema.json')),
  lab: ajv.compile(json('schemas/lab.schema.json')),
  series: ajv.compile(json('schemas/series.schema.json')),
  scenario: ajv.compile(json('schemas/scenario.schema.json')),
  extension: ajv.compile(json('schemas/extension.schema.json')),
  thesis: ajv.compile(json('schemas/thesis.schema.json')),
};
const read = (kind, t) => {
  if (kind === 'extension') {
    const ds = checkRule(JSON.parse(t));
    return { kind: ds.length ? null : kind, diagnostics: ds };
  }
  if (kind === 'thesis') {
    const r = readDossier(JSON.parse(t));
    return { kind: r.dossier ? kind : null, diagnostics: r.diagnostics };
  }
  if (kind === 'series') {
    const r = readSeries(JSON.parse(t));
    return { kind: r.series ? kind : null, diagnostics: r.diagnostics };
  }
  if (kind === 'scenario') {
    const r = readScenario(JSON.parse(t));
    return { kind: r.scenario ? kind : null, diagnostics: r.diagnostics };
  }
  if (kind !== 'lab') return readFile(t);
  const r = readLab(JSON.parse(t));
  return { kind: r.lab ? 'lab' : null, diagnostics: r.diagnostics };
};
test('схемы и примеры в папке совпадают с кодом', () => {
  for (const [name, v] of Object.entries(all()))
    assert.equal(fs.readFileSync(name, 'utf8'), textOf(v), `${name} устарел: npm run schemas`);
});
for (const name of fs.readdirSync('examples').filter(f => f.endsWith('.json')))
  test(`пример ${name}: схема и чтение согласны`, () => {
    const kind = name.split('.')[1],
      ok = check[kind](json('examples/' + name)),
      r = read(kind, fs.readFileSync('examples/' + name, 'utf8')),
      good = !name.startsWith('bad-');
    assert.equal(ok, good, ajv.errorsText(check[kind].errors));
    assert.equal(r.kind === kind, good, JSON.stringify(r.diagnostics));
    if (!good)
      assert.notEqual(r.diagnostics[0].code, 'file.hash', 'отказ должен быть по существу, а не по контрольной сумме');
    if (good && kind === 'experiment') assert.ok(restoreExperiment(r.data).report.every(b => b.match));
  });
test('миры всех сценариев подходят под схему — в начале и после событий', () => {
  for (const [k, s] of Object.entries(SCENARIOS)) {
    const w = createWorld(s.config()).world;
    for (const x of [w, run(w, k === 'cluster' ? 2 : k === 'cloud' ? 2100 : 400).world])
      assert.ok(
        check.universe(JSON.parse(JSON.stringify(worldFile(x)))),
        `${k}: ${ajv.errorsText(check.universe.errors).slice(0, 300)}`
      );
  }
});
const rows = t =>
  t
    .replace(/^\uFEFF/, '')
    .trimEnd()
    .split('\r\n');
for (const [name, file] of [
  ['series', 'geometry.series.csv'],
  ['metrics', 'orbit.metrics.csv'],
  ['observations', 'merger.observations.csv'],
])
  test(`таблица ${name}: колонки, типы, непустые строки`, () => {
    const cols = json(`schemas/${name}.columns.json`).columns,
      [head, ...body] = rows(fs.readFileSync('examples/' + file, 'utf8'));
    assert.equal(head, cols.map(c => c.name).join(','));
    assert.ok(body.length > 0);
    for (const line of body) {
      const cells = line
        .match(/("([^"]|"")*"|[^,]*)(,|$)/g)
        .slice(0, cols.length)
        .map(c => c.replace(/,$/, ''));
      assert.equal(cells.length, cols.length);
      cells.forEach((c, i) => {
        if (cols[i].type !== 'string') assert.ok(c !== '' && Number.isFinite(Number(c)), `${cols[i].name}: ${line}`);
      });
    }
  });
test('таблицы: формула в имени обезврежена, запятые и кавычки экранированы', () => {
  for (const s of ['=1+1', '+7', '-x', '@a', '\tx']) assert.ok(cell(s).replace(/^"/, '').startsWith("'"), s);
  assert.equal(cell('а, "б"'), '"а, ""б"""');
  assert.equal(cell(-0.5), '-0.5');
  assert.equal(cell(NaN), '');
});
test('сценарий-пример проходит все три пробы, а слабая цель — нет; задача без ответов ответов не содержит', () => {
  const s = readScenario(json('examples/heat.scenario.json')).scenario,
    r = verify(s);
  assert.ok(r.ok, JSON.stringify(r));
  assert.deepEqual(
    r.trials.map(x => x.status === 'done'),
    [true, false, false]
  );
  const weak = verify({ ...s, goal: { ...s.goal, done: [{ ...s.goal.done[0], value: 1 }] } });
  assert.ok(!weak.ok);
  assert.equal(weak.diagnostics[0].code, 'scenario.trial');
  const p = puzzleFile(s, '');
  assert.ok(!JSON.stringify(p).includes('trials'));
  assert.equal(p.scenario.goal.hints.length, 2);
  assert.ok(readScenario(JSON.parse(JSON.stringify(p))).puzzle);
});
test('§14.1 архив опыта: туда и обратно, подмена и опасные имена отвергаются', async () => {
  const text = fs.readFileSync('examples/orbit.experiment.json', 'utf8'),
    bytes = await packArchive(
      [
        { name: 'experiment.json', data: text },
        { name: 'report.md', data: '# Отчёт' },
      ],
      { title: 'Круг', now: new Date(0) }
    ),
    r = await readArchive(bytes);
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  assert.equal(r.experiment, text);
  assert.ok(bytes.length < text.length);
  const m = JSON.parse(new TextDecoder().decode((await unzip(bytes)).get('manifest.json')));
  assert.ok(ajv.compile(json('schemas/archive.schema.json'))(m));
  const files = [...(await unzip(bytes))].map(([name, data]) => ({ name, data })),
    other = await readArchive(await zip(files.map(f => (f.name === 'report.md' ? { ...f, data: 'подмена' } : f))));
  assert.equal(other.diagnostics[0].code, 'archive.sum');
  assert.equal(
    (await readArchive(await zip([...files, { name: 'x.js', data: '1' }]))).diagnostics[0].code,
    'archive.extra'
  );
  for (const bad of ['../a', '/a', 'a/../../b', 'C:/a', 'a\\b', 'a//b', '']) assert.ok(!safeName(bad), bad);
  assert.equal((await readArchive(bytes.slice(0, 50))).diagnostics[0].code, 'zip.broken');
  const cut = bytes.slice();
  cut[60] ^= 255;
  assert.ok(!(await readArchive(cut)).ok);
  // заявлено меньше, чем внутри: распаковка останавливается на заявленном размере
  const bomb = await zip([{ name: 'a', data: 'я'.repeat(1e5) }]),
    at = listZip(bomb)[0],
    v = new DataView(bomb.buffer);
  let c = bomb.length - 22;
  c = v.getUint32(c + 16, true);
  v.setUint32(c + 24, 10, true);
  await assert.rejects(unzip(bomb), e => e.code === 'zip.bomb');
  assert.ok(at.size > 1e5);
});
test('§14.1 поля мира и тела в файле — те же, что в схеме: лишнее отвергается', async () => {
  const { readFile, worldFile } = await import('../src/io/files.js'),
    { createWorld } = await import('../src/core/world.js'),
    { pairConfig } = await import('../src/scenarios/catalog.js'),
    { default: fs } = await import('node:fs');
  const w = createWorld(pairConfig()).world,
    codes = x => readFile(JSON.stringify(worldFile(x))).diagnostics.map(d => d.code),
    D = JSON.parse(fs.readFileSync(new URL('../schemas/universe.schema.json', import.meta.url))).$defs,
    src = fs.readFileSync(new URL('../src/io/files.js', import.meta.url), 'utf8');
  assert.deepEqual(codes(w), []);
  assert.ok(codes({ ...w, лишнее: 1 }).includes('world.field'));
  assert.ok(codes({ ...w, entities: w.entities.map(b => ({ ...b, mana: 1 })) }).includes('body.field'));
  for (const [name, def] of [
    ['WORLD_FIELDS', 'world'],
    ['BODY_FIELDS', 'body'],
  ])
    assert.deepEqual(
      src
        .match(new RegExp(`${name} = new Set\\(\\s*'([^']+)'`))[1]
        .split(',')
        .sort(),
      Object.keys(D[def].properties).sort()
    );
});
test('§14.1 пустое зерно и лишние поля опорных значений отвергаются', async () => {
  const { readFile, worldFile } = await import('../src/io/files.js'),
    { createWorld } = await import('../src/core/world.js'),
    { pairConfig } = await import('../src/scenarios/catalog.js'),
    w = createWorld(pairConfig()).world,
    bad = x => assert.ok(readFile(JSON.stringify(worldFile(x))).diagnostics.length);
  bad({ ...w, seed: '' });
  bad({ ...w, reference: { ...w.reference, extra: 1 } });
  bad({ ...w, reference: { ...w.reference, external: { ...w.reference.external, extra: 1 } } });
});

test('§14.1 примеры архивов и таблиц: годный архив читается, подменённый отвергнут; формула в ячейке — отрицательный пример', async () => {
  const { readArchive } = await import('../src/io/archive.js'),
    { default: fs } = await import('node:fs'),
    at = n => new Uint8Array(fs.readFileSync(new URL('../examples/' + n, import.meta.url)));
  const a = await readArchive(at('orbit.experiment.zip'));
  assert.ok(a.ok);
  assert.equal(readFile(a.experiment).kind, 'experiment');
  const b = await readArchive(at('bad-sum.experiment.zip'));
  assert.equal(b.ok, false);
  assert.match(b.diagnostics[0].code, /sum|broken|crc/);
  const text = n => fs.readFileSync(new URL('../examples/' + n, import.meta.url), 'utf8'),
    cells = t =>
      t
        .replace('\uFEFF', '')
        .split('\r\n')
        .slice(1)
        .flatMap(l => l.split(',')),
    risky = c => /^"?[=+@\t]/.test(c);
  assert.ok(cells(text('bad-cell.metrics.csv')).some(risky));
  assert.ok(!cells(text('orbit.metrics.csv')).some(risky));
});

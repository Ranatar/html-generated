// §14.1: у каждого формата есть схема или описание колонок, годный пример, негодный пример и проверка чтения.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Ajv from 'ajv';
import { all, textOf } from '../dev/schemas.mjs';
import { readFile, restoreExperiment, worldFile } from '../src/io/files.js';
import { readLab } from '../src/observation/lab.js';
import { cell } from '../src/io/tables.js';
import { createWorld } from '../src/core/world.js';
import { run } from '../src/core/step.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';

const json = (p) => JSON.parse(fs.readFileSync(p, 'utf8')), ajv = new Ajv({ strict: false, allErrors: true });
const check = { universe: ajv.compile(json('schemas/universe.schema.json')), experiment: ajv.compile(json('schemas/experiment.schema.json')), lab: ajv.compile(json('schemas/lab.schema.json')) };
const read = (kind, t) => { if (kind !== 'lab') return readFile(t); const r = readLab(JSON.parse(t)); return { kind: r.lab ? 'lab' : null, diagnostics: r.diagnostics }; };
test('схемы и примеры в папке совпадают с кодом', () => { for (const [name, v] of Object.entries(all())) assert.equal(fs.readFileSync(name, 'utf8'), textOf(v), `${name} устарел: npm run schemas`); });
for (const name of fs.readdirSync('examples').filter((f) => f.endsWith('.json'))) test(`пример ${name}: схема и чтение согласны`, () => {
  const kind = name.split('.')[1], ok = check[kind](json('examples/' + name)), r = read(kind, fs.readFileSync('examples/' + name, 'utf8')), good = !name.startsWith('bad-');
  assert.equal(ok, good, ajv.errorsText(check[kind].errors)); assert.equal(r.kind === kind, good, JSON.stringify(r.diagnostics));
  if (!good) assert.notEqual(r.diagnostics[0].code, 'file.hash', 'отказ должен быть по существу, а не по контрольной сумме');
  if (good && kind === 'experiment') assert.ok(restoreExperiment(r.data).report.every((b) => b.match));
});
test('миры всех сценариев подходят под схему — в начале и после событий', () => {
  for (const [k, s] of Object.entries(SCENARIOS)) { const w = createWorld(s.config()).world; for (const x of [w, run(w, k === 'cluster' ? 2 : k === 'cloud' ? 2100 : 400).world]) assert.ok(check.universe(JSON.parse(JSON.stringify(worldFile(x)))), `${k}: ${ajv.errorsText(check.universe.errors).slice(0, 300)}`); }
});
const rows = (t) => t.replace(/^\uFEFF/, '').trimEnd().split('\r\n');
for (const [name, file] of [['metrics', 'orbit.metrics.csv'], ['observations', 'merger.observations.csv']]) test(`таблица ${name}: колонки, типы, непустые строки`, () => {
  const cols = json(`schemas/${name}.columns.json`).columns, [head, ...body] = rows(fs.readFileSync('examples/' + file, 'utf8'));
  assert.equal(head, cols.map((c) => c.name).join(',')); assert.ok(body.length > 0);
  for (const line of body) { const cells = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g).slice(0, cols.length).map((c) => c.replace(/,$/, '')); assert.equal(cells.length, cols.length); cells.forEach((c, i) => { if (cols[i].type !== 'string') assert.ok(c !== '' && Number.isFinite(Number(c)), `${cols[i].name}: ${line}`); }); }
});
test('таблицы: формула в имени обезврежена, запятые и кавычки экранированы', () => {
  for (const s of ['=1+1', '+7', '-x', '@a', '\tx']) assert.ok(cell(s).replace(/^"/, '').startsWith("'"), s);
  assert.equal(cell('а, "б"'), '"а, ""б"""'); assert.equal(cell(-0.5), '-0.5'); assert.equal(cell(NaN), '');
});

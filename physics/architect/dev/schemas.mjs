// Схемы и примеры форматов: npm run schemas. Схемы строятся из тех же таблиц, по которым проверяет данные игра,
// поэтому разойтись с ней не могут; тест test/formats.test.mjs следит, что файлы в папке свежие.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { PROFILES, PARAMS, ENGINE_VERSION } from '../src/laws/params.js';
import { COMPONENTS, KIND_INFO } from '../src/laws/components.js';
import { INSTRUMENTS } from '../src/observation/signals.js';
import { TASKS } from '../src/scenarios/tasks.js';
import { LIMITS, RULES, createWorld } from '../src/core/world.js';
import { run } from '../src/core/step.js';
import { SCHEMA, experimentFile, worldFile } from '../src/io/files.js';
import { METRIC_COLUMNS, OBSERVATION_COLUMNS, metricsCsv, observationsCsv } from '../src/io/tables.js';
import { createTimeline, advance, fork, issue, activeBranch } from '../src/history/timeline.js';
import { LIFE_LIMITS, LIFE_RULES, GUILDS, TRAITS } from '../src/systems/life.js';
import { MIND_LIMITS, MIND_RULES } from '../src/systems/minds.js';
import { CLAIMS as GUESSES, DEEDS, GOALS, SOCIETY_LIMITS, SOCIETY_RULES } from '../src/systems/society.js';
import { TECHS } from '../src/laws/techs.js';
import { hashOf } from '../src/core/canon.js';
import { COSMIC, COSMIC_LIMITS, COSMIC_RULES, CARRIES } from '../src/core/cosmos.js';
import { createLab, ACTIONS, labFile, LAB_LIMITS, CLAIMS } from '../src/observation/lab.js';
import { LIMIT } from '../src/observation/rules.js';
import { pairConfig, SCENARIOS } from '../src/scenarios/catalog.js';

const N = (min, max) => ({ type: 'number', ...(min === undefined ? {} : { minimum: min, maximum: max }) }), nat = { type: 'integer', minimum: 0, maximum: 1e12 }, text = { type: 'string', maxLength: 120 }, S = { type: 'string' }, B = { type: 'boolean' };
const obj = (properties, required = Object.keys(properties), extra = {}) => ({ type: 'object', properties, required, additionalProperties: false, ...extra }), arr = (items, more = {}) => ({ type: 'array', items, ...more }), nil = (x) => ({ anyOf: [x, { type: 'null' }] });
const vec = (lim) => arr(lim ? N(-lim, lim) : N(), { minItems: 3, maxItems: 3 }), hash = { type: 'string', pattern: '^[0-9a-f]{64}$' }, ref = (k) => ({ $ref: `#/$defs/${k}` });
const stateOf = (d) => (d === 'boolean' ? B : d === 'id' ? nil(text) : typeof d[0] === 'string' ? { enum: d } : N(d[0], d[1]));

const components = Object.fromEntries(Object.entries(COMPONENTS).map(([id, c]) => [id, obj({ ...Object.fromEntries(Object.entries(c.fields).map(([k, f]) => [k, { ...N(f.min, f.max), description: `${f.label}, ${f.unit}. ${f.note ?? ''}`.trim() }])), ...Object.fromEntries(Object.entries(c.state).map(([k, d]) => [k, stateOf(d)])) })]));
const bodyBase = { id: { type: 'string', pattern: '^b\\d{4,}$' }, line: S, kind: { enum: Object.keys(KIND_INFO) }, name: { type: 'string', maxLength: LIMITS.name }, m: N(0, LIMITS.mass), r: N(0, LIMITS.coord), x: vec(LIMITS.coord), v: vec(LIMITS.speed), spin: vec(), heat: N(), parents: arr(S), tracer: B };
const body = { type: 'object', properties: { ...bodyBase, ...Object.fromEntries(Object.keys(components).map((k) => [k, ref(k)])) }, required: Object.keys(bodyBase), additionalProperties: false, allOf: Object.entries(KIND_INFO).map(([k, i]) => ({ if: { properties: { kind: { const: k } } }, then: { required: i.parts, properties: Object.fromEntries(Object.keys(COMPONENTS).filter((c) => !i.parts.includes(c)).map((c) => [c, false])) } })) };
const param = (id, prof) => { const d = PARAMS[id], unit = prof.units?.[d.unit] ?? d.unit; return { description: `${d.label}${unit ? ', ' + unit : ''}`, ...(d.values ? { enum: Object.keys(d.values) } : N(d.min, d.max)) }; };
const command = { type: 'object', properties: { id: S, tick: nat, seq: N(), kind: S, actorId: S, branchId: S, payload: {} }, required: ['id', 'tick', 'seq', 'kind'] };
const external = obj({ energy: N(), momentum: vec(), angular: vec(), mass: N() });
const list = (x) => arr(x), plus = N(0, Number.MAX_VALUE), per = obj({ num: { type: 'integer', minimum: 1, maximum: 1e6 }, den: { type: 'integer', minimum: 1, maximum: 1e6 } });
const star = obj({ m: plus, disk: plus, planets: plus, metal: plus, born: N(), event: nil(text), alive: B, tried: B }), pastStars = obj({ count: nat, m: plus, disk: plus, planets: plus, heavy: plus });
const cosmos = obj({
  rules: obj(Object.fromEntries(Object.entries(COSMIC_RULES).map(([k, v]) => [k, { const: v }]))), s: { ...N(-COSMIC_LIMITS.scale, COSMIC_LIMITS.scale), description: 'ln a' }, shift: N(), since: plus, volume: plus, mass: N(), made: N(), lost: N(), temp: N(), phase: text, markers: arr(vec(), { maxItems: COSMIC_LIMITS.markers }),
  grid: nil(obj({ n: { type: 'integer', minimum: 4, maximum: COSMIC_LIMITS.grid }, size: plus, gas: list(plus), temp: list(plus), metal: list(plus), px: list(N()), py: list(N()), wait: list(plus), count: nat, halos: list(obj({ id: text, cell: nat, sources: list(nat), event: nil(text), born: N(), gas: plus, metal: plus, next: N(), stars: list(star), past: pastStars })) })),
  domains: arr(obj({ id: { type: 'string', pattern: '^d\\d+$' }, name: text, x: vec(), per, base: obj({ tick: nat, own: nat }), world: ref('world') }), { maxItems: COSMIC_LIMITS.domains }),
  channels: list(obj({ id: { type: 'string', pattern: '^k\\d+$' }, name: text, from: S, to: S, kind: { enum: Object.keys(CARRIES) }, mode: { enum: ['fixed', 'light'] }, delay: N(), factor: plus, amount: N(), every: N(), source: nil(text), target: nil(text), last: nil(N()), dry: B })),
  parcels: arr(obj({ id: text, channel: text, name: text, from: text, to: text, target: nil(text), factor: plus, way: plus, kind: { enum: Object.keys(CARRIES) }, amount: plus, sent: N(), tick: nat, due: nil(N()), left: nil(N()), event: nil(text) }), { maxItems: COSMIC_LIMITS.parcels }), counters: obj({ domain: nat, channel: nat, parcel: nat }),
});
const rules = (r) => obj(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, { const: v }]))), id = (k) => ({ type: 'string', pattern: `^${k}\\d{4,}$` }), four = (x) => arr(x, { minItems: 4, maxItems: 4 }), tidy = { enum: Object.keys(GUILDS) };
const traits = { guild: tidy, medium: { enum: ['sea', 'land'] }, ...Object.fromEntries(Object.entries(TRAITS).map(([k, [label, unit, lo, hi]]) => [k, { ...N(lo, hi), description: `${label}${unit ? ', ' + unit : ''}` }])) };
const life = obj({
  rules: rules(LIFE_RULES), counters: obj({ line: nat, step: nat }), acc: plus,
  list: arr(obj({
    body: text, water: N(0, 1), air: N(), made: N(-0.5, 0.5), births: nat, deaths: nat, gone: nat, age: plus, split: plus,
    cells: { ...four(obj({ area: plus, energy: plus, material: plus, waste: plus, ready: plus, charge: plus, acc: obj({ light: plus, peak: plus, time: plus, min: plus, max: plus, heat: plus }) })), description: 'север-вода, север-суша, юг-вода, юг-суша' },
    lines: arr(obj({ id: id('l'), parent: nil(id('l')), root: id('l'), origin: { enum: ['genesis', 'mutation', 'migration', 'implant', 'script'] }, born: plus, gen: plus, births: plus, balance: N(), ...traits, n: four(nat), rest: four(nat) }), { maxItems: LIFE_LIMITS.lines }),
    past: arr(obj({ id: id('l'), parent: nil(id('l')), origin: S, born: plus, gone: plus, why: S, guild: tidy }), { maxItems: 200 }),
  }), { maxItems: LIFE_LIMITS.habitats }),
});
const memo = obj({ id: id('r'), by: id('c'), t: N(), text: { type: 'string', maxLength: 200 } });
const minds = obj({
  rules: rules(MIND_RULES), counters: obj({ carrier: nat, subject: nat, record: nat }), carriers: arr(obj({ id: id('c'), name: { type: 'string', maxLength: 200 }, body: nil(text), born: N(), running: B }), { maxItems: MIND_LIMITS.carriers }), links: arr(obj({ a: id('c'), b: id('c'), hold: plus, slack: plus, bound: B, strength: N(0, 1) }), { maxItems: MIND_LIMITS.links }),
  subjects: list(obj({ id: id('s'), members: arr(id('c'), { minItems: 1 }), core: list(id('c')), memory: arr(memo, { maxItems: MIND_LIMITS.records }), parents: list(id('s')), born: N(), running: B, gap: nil(obj({ from: N(), to: nil(N()) })), copyOf: nil(id('s')) })),
  past: arr(obj({ id: id('s'), members: list(id('c')), core: list(id('c')), memory: list(id('r')), parents: list(id('s')), born: N(), gone: N(), why: S, copyOf: nil(id('s')) }), { maxItems: MIND_LIMITS.past }),
});
const skill = arr({ enum: Object.keys(TECHS) }, { uniqueItems: true }), note = { type: 'object', description: 'Запись архива: что, кем, когда случилось, когда стало известно, с какой точностью', properties: { id: S, by: S, topic: { enum: ['flux', 'flash', 'end', 'claim', 'place'] }, about: S, value: N(), error: N(), unit: S, event: N(), span: N(), received: N(), limit: N(), missed: B, repeats: nat, via: { enum: ['own', 'message', 'probe'] }, from: nil(S), device: S, noise: N(), x: vec(), speed: nil(N()), text: S, n: nat }, required: ['id', 'by', 'topic', 'about', 'value', 'error', 'event', 'received', 'via'], additionalProperties: false };
const society = obj({
  rules: rules(SOCIETY_RULES), counters: obj({ group: nat, record: nat, message: nat, probe: nat, step: nat }), acc: plus, ended: B, fronts: list(S), tracks: { type: 'object', additionalProperties: arr({ type: 'array', minItems: 6, maxItems: 6 }, { maxItems: 210 }) },
  groups: arr(obj({ id: id('g'), name: text, body: text, line: nil(id('l')), people: { type: 'integer', minimum: 1 }, energy: plus, goal: { enum: Object.keys(GOALS) }, tech: skill, shelter: N(0, 1), archive: arr(note, { maxItems: SOCIETY_LIMITS.archive }), hypotheses: list(obj({ about: S, claim: { enum: Object.keys(GUESSES) }, slope: N(), error: N(), at: N(), level: N(), made: N(), used: list(S), hits: nat, misses: nat, last: nil(N()), status: { enum: ['open', 'confirmed', 'refuted'] } })), order: nil(obj({ deed: { enum: Object.keys(DEEDS) }, args: { type: 'object' } })), last: nil({ enum: Object.keys(DEEDS) }), born: N(), parents: list(id('g')), model: plus, work: nil(S), seen: list(S), sent: { type: 'object', additionalProperties: list(S) }, disputes: list(S) }), { maxItems: SOCIETY_LIMITS.groups }),
  links: list(obj({ a: id('g'), b: id('g') })), messages: arr(obj({ id: id('m'), from: id('g'), fromName: text, to: id('g'), x: vec(), t: N(), speed: plus, near: B, records: list(note), event: nil(S) }), { maxItems: SOCIETY_LIMITS.messages }),
  probes: arr(obj({ id: id('q'), from: id('g'), target: text, x: vec(), t: N(), cargo: { type: 'object', properties: { kind: { enum: ['people', 'records', 'energy', 'life'] } }, required: ['kind'] }, event: nil(S) }), { maxItems: SOCIETY_LIMITS.probes }),
});
const world = {
  ...obj({
    format: { const: 'architect.world' }, schema: { const: SCHEMA }, engine: S, rules: obj(Object.fromEntries(Object.entries(RULES).map(([k, v]) => [k, { const: v }]))), worldId: S, branchId: S, profile: { enum: Object.keys(PROFILES) }, seed: { type: 'string', minLength: 1 },
    step: obj({ num: { type: 'integer', minimum: 1 }, den: { type: 'integer', minimum: 1 } }), params: { type: 'object' }, tick: nat, revision: nat, halted: nil({ type: 'object', properties: { code: S, message: S, tick: nat, facts: { type: 'object' } }, required: ['code', 'message'] }),
    entities: arr(ref('body'), { maxItems: LIMITS.bodies }), pending: arr(ref('command')), applied: arr(S), counters: obj({ body: nat, event: nat, attempt: nat, signal: nat, instrument: nat }), ledger: obj({ external: ref('external'), exchange: N() }),
    reference: obj({ tick: nat, energy: N(), scale: N(), momentum: vec(), angular: vec(), center: vec(), external: ref('external'), exchange: N() }),
    encounters: arr(obj({ a: text, b: text, since: nat, held: N(), cloud: nil(text), gas: N(), closest: N() })), signals: arr(obj({ id: text, event: text, kind: { enum: ['gravity', 'light'] }, strength: N(), x: vec(), t: N() })),
    instruments: arr(obj({ id: text, kind: { enum: Object.keys(INSTRUMENTS) }, name: text, body: nil(text), x: nil(vec()), threshold: N(), log: arr(obj({ signal: text, event: text, emitted: N(), received: N(), distance: N(), value: N(), threshold: N() })), passed: arr(text) })), trace: { type: 'object', additionalProperties: text },
    tasks: arr({ type: 'object', properties: { attempt: S, kind: { enum: Object.keys(TASKS) }, args: { type: 'object' }, status: { enum: ['active', 'done', 'failed', 'cancelled', 'open'] }, reason: nil(S), startTick: nat, endTick: nil(nat), progress: { type: 'object' } }, required: ['attempt', 'kind', 'args', 'status', 'progress'] }), party: obj({ role: S, scenario: nil(S) }), cosmos: ref('cosmos'), life: ref('life'), minds: ref('minds'), society: ref('society'),
  }, ['format', 'schema', 'rules', 'worldId', 'branchId', 'profile', 'seed', 'step', 'params', 'tick', 'revision', 'halted', 'entities', 'pending', 'applied', 'counters', 'ledger', 'reference', 'encounters', 'signals', 'instruments', 'trace', 'tasks', 'party']),
  allOf: Object.entries(PROFILES).map(([id, prof]) => ({ if: { properties: { profile: { const: id } } }, then: { ...(id === COSMIC ? { required: ['cosmos'] } : {}), properties: { ...(id === COSMIC ? { entities: { maxItems: 0 }, life: false, minds: false, society: false } : { cosmos: false }), params: obj(Object.fromEntries(prof.params.map((k) => [k, param(k, prof)]))) } } })),
};
const defs = { ...components, life, minds, society, cosmos, body, command, external, world }, head = (name, title) => ({ $schema: 'http://json-schema.org/draft-07/schema#', $id: `architect/${name}`, title });
const event = { type: 'object', properties: { id: S, tick: nat, time: N(), kind: S, origin: { enum: ['law', 'author'] }, participants: arr(S), causes: arr(S), facts: { type: 'object' }, ruleId: S }, required: ['id', 'tick', 'time', 'kind', 'participants', 'causes', 'facts'] };
const shell = (format) => ({ format: { const: format }, schemaVersion: { const: SCHEMA }, engineVersion: S, contentHash: { ...hash, description: 'SHA-256 канонической записи всего, кроме contentHash и createdAt' }, createdAt: S });
const columns = (title, names, notes) => ({ title, encoding: 'UTF-8 с BOM', separator: ',', decimal: '.', newline: 'CRLF', quoting: 'RFC 4180; строка, начинающаяся с =, +, −, @ или табуляции, получает апостроф', columns: names.map((name) => ({ name, ...notes[name] })) });
const t = (type, note) => ({ type, note });

export const FILES = {
  'schemas/universe.schema.json': { ...head('universe', 'Снимок мира, *.universe.json'), ...obj({ ...shell('architect.universe'), worldHash: hash, world: ref('world') }), $defs: defs },
  'schemas/experiment.schema.json': { ...head('experiment', 'Опыт с ветвями, *.experiment.json'), ...obj({ ...shell('architect.experiment'), title: S, note: S, active: S, counter: nat, branches: arr({
    type: 'object', properties: { id: { type: 'string', pattern: '^(main|v\\d{2,})$' }, name: S, parent: nil(S), forkTick: nat, forkRevision: nat, forkHash: nil(hash), change: {}, log: arr(obj({ tick: nat, revision: nat, command: ref('command') })), head: obj({ tick: nat, revision: nat, hash, world: ref('world') }), root: ref('world'), events: arr(event) }, required: ['id', 'name', 'parent', 'forkTick', 'forkRevision', 'log', 'head'],
  }, { minItems: 1, maxItems: 256 }) }), $defs: defs },
  'schemas/lab.schema.json': { ...head('lab', 'Опыт «Двойники», *.lab.json'), ...obj({ format: { const: 'architect.lab' }, schemaVersion: { const: '1.0' }, engineVersion: S, contentHash: hash, createdAt: S, lab: obj({
    seed: S, role: { enum: ['explorer', 'author'] }, blind: B, disclosed: B, probe: B, sensor: B, log: list(S), runs: arr(arr(nat, { maxItems: LAB_LIMITS.length }), { minItems: 1, maxItems: LAB_LIMITS.runs }), claim: nil({ type: 'object', properties: { claim: { enum: Object.keys(CLAIMS) }, right: B }, required: ['claim', 'right'] }),
    defs: arr({ type: 'object', properties: { label: S, vars: arr({ type: 'object', properties: { id: S, label: S, size: { type: 'integer', minimum: 2, maximum: LIMIT.size }, init: nat, open: B }, required: ['id', 'size', 'init'] }, { minItems: 1, maxItems: LIMIT.vars }), rules: arr({ type: 'string', maxLength: LIMIT.rule }) }, required: ['vars', 'rules'] }, { minItems: 2, maxItems: 2 }),
  }) }) },
  'schemas/metrics.columns.json': columns('Ряды величин, *.metrics.csv: строка — одно значение', METRIC_COLUMNS, { branch_id: t('string', 'ID ветви'), branch_name: t('string', 'имя ветви'), tick: t('integer', 'номер такта'), time: t('number', 'время мира'), body_id: t('string', 'пусто у величин пары и мира'), body_name: t('string', 'имя тела в момент выгрузки'), metric: t('string', 'имя величины'), unit: t('string', 'единица профиля'), value: t('number', 'значение') }),
  'schemas/observations.columns.json': columns('Показания приборов, *.observations.csv', OBSERVATION_COLUMNS, { branch_id: t('string', 'ID ветви'), instrument_id: t('string', 'ID прибора'), instrument_name: t('string', 'имя прибора'), kind: t('string', 'gravity или optical'), signal_id: t('string', 'ID сигнала'), emitted: t('number', 'когда излучён'), received: t('number', 'когда принят'), delay: t('number', 'received − emitted'), distance: t('number', 'расстояние от места события'), value: t('number', 'отклик'), threshold: t('number', 'порог') }),
};

// ---------- примеры ----------
const DATE = '2027-01-01T00:00:00.000Z';
const reseal = ({ contentHash, createdAt, ...b }) => ({ ...b, contentHash: hashOf(b), createdAt }); // eslint-disable-line no-unused-vars
function examples() {
  const orbit = createTimeline(createWorld(pairConfig()).world); advance(orbit, 240);
  const b = fork(orbit, { tick: 0, name: 'Скорость × 0,8' });
  issue(orbit, { id: 'c00001', tick: 0, seq: 1, kind: 'body.edit', payload: { id: 'b0002', set: { v: activeBranch(orbit).head.entities[1].v.map((c) => c * 0.8 + 0) } } }); advance(orbit, 240); b.name = 'Медленнее';
  const merger = createTimeline(createWorld(SCENARIOS.merger.config()).world); advance(merger, 3600);
  const experiment = experimentFile(orbit, { title: 'Круг и эллипс', note: 'Вытянется ли орбита?', now: DATE }), universe = worldFile(createWorld(SCENARIOS.solar.config()).world, DATE);
  const series = new Map([...orbit.branches.values()].map((x) => [x.id, { list: x.recorder.list().filter((s) => s.tick % 60 === 0) }]));
  const frame = { profile: orbit.branches.get('main').head.profile, bodies: orbit.branches.get('main').head.entities, branches: [...orbit.branches.values()].map((x) => ({ id: x.id, name: x.name })) };
  let twins = createLab({ a: 'materialism.plain', b: 'dualism.epiphenomenal', role: 'explorer', seed: '1' }).lab; for (const action of [1, 0, 1, 1]) twins = ACTIONS.act(twins, { action }).lab;
  const lab = JSON.parse(JSON.stringify(labFile(ACTIONS.claim(twins, { claim: 'equivalent' }).lab, DATE)));
  const spoil = (f, change) => { const c = JSON.parse(JSON.stringify(f)); change(c); return reseal(c); };
  return {
    'examples/orbit.experiment.json': experiment, 'examples/solar.universe.json': universe,
    'examples/bad-branch.experiment.json': spoil(experiment, (f) => { f.branches[1].id = 'вторая'; }), 'examples/bad-mass.universe.json': spoil(universe, (f) => { f.world.entities[3].m = -1; }),
    'examples/lastlight.universe.json': worldFile(run(createWorld(SCENARIOS.lastlight.config()).world, 1200).world, DATE), 'examples/genesis.universe.json': worldFile(run(createWorld(SCENARIOS.genesis.config()).world, 2400).world, DATE), 'examples/splitmind.universe.json': worldFile(createWorld(SCENARIOS.splitmind.config()).world, DATE),
    'examples/multiverse.universe.json': worldFile(createWorld(SCENARIOS.multiverse.config()).world, DATE), 'examples/twins.lab.json': lab, 'examples/bad-rule.lab.json': spoil(lab, (f) => { f.lab.defs[0].rules = [7]; }),
    'examples/orbit.metrics.csv': metricsCsv(frame, series), 'examples/merger.observations.csv': observationsCsv({ branch: 'main', instruments: merger.branches.get('main').head.instruments }),
  };
}
export const all = () => ({ ...FILES, ...examples() });
export const textOf = (v) => (typeof v === 'string' ? v : JSON.stringify(v, null, 1) + '\n');
if (import.meta.url === pathToFileURL(process.argv[1]).href) { for (const [name, v] of Object.entries(all())) fs.writeFileSync(name, textOf(v)); console.log(`Схемы и примеры: сборка ${ENGINE_VERSION}`); }

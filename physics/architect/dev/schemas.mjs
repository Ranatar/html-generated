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
import { EVENT, NET_RULES, PARADIGMS } from '../src/paradigms/index.js';
import { NET_LIMITS } from '../src/paradigms/base.js';
import { STRUCTURE_LIMITS, STRUCTURE_RULES } from '../src/systems/structures.js';
import { LOSS } from '../src/systems/gates.js';
import { STRING_MODES } from '../src/systems/strings.js';
import { ROLES } from '../src/roles/roles.js';
import { STUDY_LIMITS } from '../src/roles/study.js';
import { draft, goalArgs, scenarioFile, SCENARIO_FORMAT, SCENARIO_SCHEMA, trialOf } from '../src/scenarios/editor.js';
import { createSeries, OUTCOMES, SERIES_COLUMNS, SERIES_LIMITS } from '../src/history/series.js';
import { seriesFile, SERIES_FORMAT, SERIES_SCHEMA } from '../src/io/series-file.js';
import { ARCHIVE_FORMAT, ARCHIVE_SCHEMA } from '../src/io/archive.js';
import { seriesCsv } from '../src/io/tables.js';
import { TRIALS } from '../src/scenarios/trials.js';
import { binaryConfig, pairConfig, SCENARIOS } from '../src/scenarios/catalog.js';

const N = (min, max) => ({ type: 'number', ...(min === undefined ? {} : { minimum: min, maximum: max }) }), nat = { type: 'integer', minimum: 0, maximum: 1e12 }, text = { type: 'string', maxLength: 120 }, S = { type: 'string' }, B = { type: 'boolean' };
const obj = (properties, required = Object.keys(properties), extra = {}) => ({ type: 'object', properties, required, additionalProperties: false, ...extra }), arr = (items, more = {}) => ({ type: 'array', items, ...more }), nil = (x) => ({ anyOf: [x, { type: 'null' }] });
const vec = (lim) => arr(lim ? N(-lim, lim) : N(), { minItems: 3, maxItems: 3 }), hash = { type: 'string', pattern: '^[0-9a-f]{64}$' }, ref = (k) => ({ $ref: `#/$defs/${k}` });
const stateOf = (d) => (d === 'boolean' ? B : d === 'id' ? nil(text) : typeof d[0] === 'string' ? { enum: d } : N(d[0], d[1]));

const components = Object.fromEntries(Object.entries(COMPONENTS).map(([id, c]) => [id, obj({ ...Object.fromEntries(Object.entries(c.fields).map(([k, f]) => [k, { ...N(f.min, f.max), description: `${f.label}, ${f.unit}. ${f.note ?? ''}`.trim() }])), ...Object.fromEntries(Object.entries(c.state).map(([k, d]) => [k, stateOf(d)])) })]));
const bodyBase = { id: { type: 'string', pattern: '^b\\d{4,}$' }, line: S, kind: { enum: Object.keys(KIND_INFO) }, name: { type: 'string', maxLength: LIMITS.name }, m: N(0, LIMITS.mass), r: N(0, LIMITS.coord), x: vec(LIMITS.coord), v: vec(LIMITS.speed), spin: vec(), heat: N(), parents: arr(S), tracer: B };
const body = { type: 'object', properties: { ...bodyBase, ...Object.fromEntries(Object.keys(components).map((k) => [k, ref(k)])) }, required: Object.keys(bodyBase), additionalProperties: false, allOf: Object.entries(KIND_INFO).map(([k, i]) => ({ if: { properties: { kind: { const: k } } }, then: { required: i.parts, properties: Object.fromEntries(Object.keys(COMPONENTS).filter((c) => !i.parts.includes(c)).map((c) => [c, false])) } })) };
const param = (id, prof) => { const d = PARAMS[id], unit = prof.units?.[d.unit] ?? d.unit; return { description: `${d.label}${unit ? ', ' + unit : ''}`, ...(d.values ? { enum: Object.keys(d.values) } : { ...N(d.min, d.max), ...(d.int ? { type: 'integer' } : {}) }) }; };
const command = { type: 'object', properties: { id: S, tick: nat, seq: N(), kind: S, actorId: S, branchId: S, payload: {} }, required: ['id', 'tick', 'seq', 'kind'] };
const external = obj({ energy: N(), momentum: vec(), angular: vec(), mass: N() });
const list = (x) => arr(x), plus = N(0, Number.MAX_VALUE), per = obj({ num: { type: 'integer', minimum: 1, maximum: 1e6 }, den: { type: 'integer', minimum: 1, maximum: 1e6 } });
const star = obj({ m: plus, disk: plus, planets: plus, metal: plus, born: N(), event: nil(text), alive: B, tried: B }), pastStars = obj({ count: nat, m: plus, disk: plus, planets: plus, heavy: plus });
const cosmos = obj({
  rules: obj(Object.fromEntries(Object.entries(COSMIC_RULES).map(([k, v]) => [k, { const: v }]))), s: { ...N(-COSMIC_LIMITS.scale, COSMIC_LIMITS.scale), description: 'ln a' }, shift: N(), since: plus, volume: plus, mass: N(), made: N(), lost: N(), temp: N(), phase: text, markers: arr(vec(), { maxItems: COSMIC_LIMITS.markers }),
  grid: nil(obj({ n: { type: 'integer', minimum: 4, maximum: COSMIC_LIMITS.grid }, size: plus, gas: list(plus), temp: list(plus), metal: list(plus), px: list(N()), py: list(N()), wait: list(plus), count: nat, origin: obj({ mass: N(), amplitude: N(), slope: N(), length: N(), lump: N(), width: N(), temperature: N(), metal: N() }), halos: list(obj({ id: text, cell: nat, sources: list(nat), event: nil(text), born: N(), gas: plus, metal: plus, next: N(), stars: list(star), past: pastStars })) })),
  domains: arr(obj({ id: { type: 'string', pattern: '^d\\d+$' }, name: text, x: vec(), per, base: obj({ tick: nat, own: nat }), world: ref('world') }), { maxItems: COSMIC_LIMITS.domains }),
  channels: list(obj({ id: { type: 'string', pattern: '^k\\d+$' }, name: text, from: S, to: S, kind: { enum: Object.keys(CARRIES) }, mode: { enum: ['fixed', 'light'] }, delay: N(), factor: plus, amount: N(), every: N(), source: nil(text), target: nil(text), last: nil(N()), dry: B })),
  branes: obj({ gap: N(), speed: N(), layers: arr(obj({ name: text, stock: plus }), { minItems: 2, maxItems: 2 }), touches: nat, given: arr(plus, { minItems: 2, maxItems: 2 }) }), quantum: obj({ states: arr(S, { minItems: 2, maxItems: 8 }), matrix: arr(arr(N(0, 1))), now: nat, start: nat, acc: plus, steps: nat, jumps: nat, copies: arr(nat, { minItems: 1, maxItems: 2000 }), expect: arr(N(0, 1 + 1e-9)) }),
  parcels: arr(obj({ id: text, channel: text, name: text, from: text, to: text, target: nil(text), factor: plus, way: plus, kind: { enum: Object.keys(CARRIES) }, amount: plus, sent: N(), tick: nat, due: nil(N()), left: nil(N()), event: nil(text) }), { maxItems: COSMIC_LIMITS.parcels }), counters: obj({ domain: nat, channel: nat, parcel: nat }),
}, ['rules', 's', 'shift', 'since', 'volume', 'mass', 'made', 'lost', 'temp', 'phase', 'markers', 'grid', 'domains', 'channels', 'parcels', 'counters']);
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
const skill = arr({ enum: Object.keys(TECHS) }, { uniqueItems: true }), note = { type: 'object', description: 'Запись архива: что, кем, когда случилось, когда стало известно, с какой точностью', properties: { id: S, by: S, topic: { enum: ['flux', 'flash', 'end', 'claim', 'place', 'orbit'] }, about: S, value: N(), error: N(), unit: S, event: N(), span: N(), received: N(), limit: N(), missed: B, repeats: nat, via: { enum: ['own', 'message', 'probe'] }, from: nil(S), device: S, noise: N(), x: vec(), speed: nil(N()), text: S, n: nat }, required: ['id', 'by', 'topic', 'about', 'value', 'error', 'event', 'received', 'via'], additionalProperties: false };
const society = obj({
  rules: rules(SOCIETY_RULES), counters: obj({ group: nat, record: nat, message: nat, probe: nat, step: nat }), acc: plus, ended: B, fronts: list(S), tracks: { type: 'object', additionalProperties: arr({ type: 'array', minItems: 6, maxItems: 6 }, { maxItems: 210 }) },
  groups: arr(obj({ id: id('g'), name: text, body: text, line: nil(id('l')), people: { type: 'integer', minimum: 1 }, energy: plus, goal: { enum: Object.keys(GOALS) }, tech: skill, shelter: N(0, 1), archive: arr(note, { maxItems: SOCIETY_LIMITS.archive }), hypotheses: list(obj({ about: S, claim: { enum: Object.keys(GUESSES) }, slope: N(), error: N(), at: N(), level: N(), made: N(), used: list(S), hits: nat, misses: nat, last: nil(N()), status: { enum: ['open', 'confirmed', 'refuted'] } })), order: nil(obj({ deed: { enum: Object.keys(DEEDS) }, args: { type: 'object' } })), last: nil({ enum: Object.keys(DEEDS) }), born: N(), parents: list(id('g')), model: plus, work: nil(S), seen: list(S), sent: { type: 'object', additionalProperties: list(S) }, disputes: list(S) }), { maxItems: SOCIETY_LIMITS.groups }),
  links: list(obj({ a: id('g'), b: id('g') })), messages: arr(obj({ id: id('m'), from: id('g'), fromName: text, to: id('g'), x: vec(), t: N(), speed: plus, near: B, records: list(note), event: nil(S) }), { maxItems: SOCIETY_LIMITS.messages }),
  probes: arr(obj({ id: id('q'), from: id('g'), target: text, x: vec(), t: N(), cargo: { type: 'object', properties: { kind: { enum: ['people', 'records', 'energy', 'life'] } }, required: ['kind'] }, event: nil(S) }), { maxItems: SOCIETY_LIMITS.probes }),
});
/** Устройство событийного мира — из того же описания, по которому его проверяет игра. */
const NET = { num: N(), nat, bool: B, share: N(0, 1), text: { type: 'string', maxLength: NET_LIMITS.text }, bits: { type: 'string', pattern: '^[01]{0,4096}$' } };
function fromSpec(x) {
  if (x === null) return {}; if (typeof x === 'string') { const [, k, q, p] = /^(\w+)(\?)?(?::(\w+))?$/.exec(x), one = k === 'id' ? id(p) : NET[k]; return q ? nil(one) : one; }
  if (x.oneOf) return { enum: x.oneOf }; if (Array.isArray(x)) return arr(fromSpec(x[0]), { maxItems: x[1] ?? NET_LIMITS.links }); if (x.map) return { type: 'object', propertyNames: { pattern: x.key.source }, additionalProperties: fromSpec(x.map) }; return obj(Object.fromEntries(Object.entries(x).map(([k, v]) => [k, fromSpec(v)])));
}
const nets = Object.fromEntries(Object.entries(PARADIGMS).map(([k, P]) => ['net_' + k, obj({ rules: { const: NET_RULES['net.' + k] }, ...fromSpec(P.spec()).properties, ...Object.fromEntries((P.specSkip ?? []).map((f) => [f, ref(f)])) })]));
const mouth = obj({ x: vec(), n: vec(), r: plus, open: B }), unitless = Object.keys(KIND_INFO).concat('tracer'), code = (k) => ({ type: 'string', pattern: `^${k}\\d{3,}$` });
const structures = obj({
  rules: rules(STRUCTURE_RULES), counters: obj({ gate: nat, string: nat, transit: nat, zone: nat }),
  gates: arr(obj({ id: code('h'), name: text, a: mouth, b: mouth, delay: plus, capacity: plus, classes: arr({ enum: unitless }, { uniqueItems: true }), cooldown: plus, loss: { enum: Object.keys(LOSS) }, cool: list(obj({ body: text, until: N() })), passed: nat }), { maxItems: STRUCTURE_LIMITS.gates }),
  strings: arr(obj({ id: code('l'), name: text, a: vec(), b: vec(), tension: plus, core: plus, mode: { enum: Object.keys(STRING_MODES) } }), { maxItems: STRUCTURE_LIMITS.strings }), zones: arr(obj({ id: code('z'), name: text, x: vec(), r: plus, drag: plus, push: vec(), from: plus, until: nil(N()) }), { maxItems: STRUCTURE_LIMITS.zones }),
  transit: list(obj({ id: code('x'), gate: S, from: { enum: ['a', 'b'] }, body: ref('body'), place: vec(), v: vec(), entered: N(), due: N(), waiting: B })),
});
const model = obj({ bodies: arr(obj({ m: plus, x: vec(), v: vec() }), { minItems: 1, maxItems: 3 }) }), launch = { t: N(), x: vec(), v: vec() };
const study = obj({ rules: obj({ 'study.measure': { const: 1 }, 'study.test': { const: 1 } }), hidden: list(S), noise: plus, every: nat, probes: nat, tries: nat, span: plus, launched: arr(obj({ id: S, ...launch }), { maxItems: STUDY_LIMITS.probes }), log: arr(obj({ body: S, t: N(), x: vec() }), { maxItems: STUDY_LIMITS.log }), model: nil(model), tests: arr(obj({ t: N(), launch: obj(launch), rows: list(obj({ t: N(), x: vec() })), chi2: N(), n: nat, right: B, model }), { maxItems: STUDY_LIMITS.tries }) });
const limits = obj({ allow: nil(arr(S, { uniqueItems: true })), max: nil(nat), after: plus }, ['allow', 'max']);
const party = obj({ role: { enum: Object.keys(ROLES) }, scenario: nil(S), rules: limits, acts: nat, budget: nat, spent: nat, disclosed: B, group: S, known: arr(obj({ id: S, kind: { enum: ['planet', 'star', 'flash', 'group'] } }), { maxItems: 400 }) }, ['role', 'scenario']);
const world = {
  ...obj({
    format: { const: 'architect.world' }, schema: { const: SCHEMA }, engine: S, rules: obj(Object.fromEntries(Object.entries(RULES).map(([k, v]) => [k, { const: v }]))), worldId: S, branchId: S, profile: { enum: Object.keys(PROFILES) }, seed: { type: 'string', minLength: 1 },
    step: obj({ num: { type: 'integer', minimum: 1 }, den: { type: 'integer', minimum: 1 } }), params: { type: 'object' }, tick: nat, revision: nat, halted: nil({ type: 'object', properties: { code: S, message: S, tick: nat, facts: { type: 'object' } }, required: ['code', 'message'] }),
    entities: arr(ref('body'), { maxItems: LIMITS.bodies }), pending: arr(ref('command')), applied: arr(S), counters: obj({ body: nat, event: nat, attempt: nat, signal: nat, instrument: nat }), ledger: obj({ external: ref('external'), exchange: N() }),
    reference: obj({ tick: nat, energy: N(), scale: N(), momentum: vec(), angular: vec(), center: vec(), external: ref('external'), exchange: N() }),
    encounters: arr(obj({ a: text, b: text, since: nat, held: N(), cloud: nil(text), gas: N(), closest: N() })), signals: arr(obj({ id: text, event: text, kind: { enum: ['gravity', 'light'] }, strength: N(), x: vec(), t: N() })),
    instruments: arr(obj({ id: text, kind: { enum: Object.keys(INSTRUMENTS) }, name: text, body: nil(text), x: nil(vec()), threshold: N(), log: arr(obj({ signal: text, event: text, emitted: N(), received: N(), distance: N(), value: N(), threshold: N() })), passed: arr(text) })), trace: { type: 'object', additionalProperties: text },
    tasks: arr({ type: 'object', properties: { attempt: S, kind: { enum: Object.keys(TASKS) }, args: { type: 'object' }, status: { enum: ['active', 'done', 'failed', 'cancelled', 'open'] }, reason: nil(S), startTick: nat, endTick: nil(nat), progress: { type: 'object' } }, required: ['attempt', 'kind', 'args', 'status', 'progress'] }), party, net: {}, structures: ref('structures'), study: ref('study'), cosmos: ref('cosmos'), life: ref('life'), minds: ref('minds'), society: ref('society'),
  }, ['format', 'schema', 'rules', 'worldId', 'branchId', 'profile', 'seed', 'step', 'params', 'tick', 'revision', 'halted', 'entities', 'pending', 'applied', 'counters', 'ledger', 'reference', 'encounters', 'signals', 'instruments', 'trace', 'tasks', 'party']),
  allOf: Object.entries(PROFILES).map(([id, prof]) => ({ if: { properties: { profile: { const: id } } }, then: { ...(id === COSMIC ? { required: ['cosmos'] } : id === EVENT ? { required: ['net'] } : {}), properties: { ...(id === COSMIC ? { entities: { maxItems: 0 }, life: false, minds: false, society: false, net: false, structures: false } : id === EVENT ? { entities: { maxItems: 0 }, life: false, society: false, minds: false, cosmos: false, structures: false } : { cosmos: false, net: false }), params: obj(Object.fromEntries(prof.params.map((k) => [k, param(k, prof)]))) } } })).concat(Object.keys(PARADIGMS).map((k) => ({ if: { properties: { profile: { const: EVENT }, params: { properties: { paradigm: { const: k } } } } }, then: { properties: { net: ref('net_' + k) } } }))),
};
const defs = { ...components, ...nets, structures, study, life, minds, society, cosmos, body, command, external, world }, head = (name, title) => ({ $schema: 'http://json-schema.org/draft-07/schema#', $id: `architect/${name}`, title });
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
  'schemas/series.schema.json': { ...head('series', 'Серия опытов, *.series.json'), ...obj({ format: { const: SERIES_FORMAT }, schemaVersion: { const: SERIES_SCHEMA }, engineVersion: S, contentHash: hash, createdAt: S,
    plan: obj({ world: ref('world'), axes: arr(obj({ name: { enum: Object.keys(PARAMS) }, values: arr({}, { minItems: 1, maxItems: SERIES_LIMITS.values }) }), { maxItems: SERIES_LIMITS.axes }), name: nil(S), values: {}, seeds: { anyOf: [{ type: 'integer', minimum: 1, maximum: SERIES_LIMITS.seeds }, arr(S, { minItems: 1, maxItems: SERIES_LIMITS.seeds })] }, horizon: plus, event: { enum: Object.keys(OUTCOMES) }, noise: { enum: ['common', 'separate'] }, metric: nil(S), body: nil(S), until: { enum: ['event', 'horizon'] }, maxErrors: nil(nat), seconds: nil(nat), memory: nil(nat), threads: nat }, ['world', 'seeds', 'horizon', 'event']),
    rows: arr(nil(obj({ run: { type: 'integer', minimum: 1 }, value: {}, values: arr({}), seed: S, outcome: { enum: ['event', 'none', 'error', 'stopped'] }, t: nil(N()), end: nil(N()), metric: nil(N()), hash: nil(hash), error: S }, ['run', 'value', 'seed', 'outcome', 't', 'end', 'metric', 'hash'])), { maxItems: SERIES_LIMITS.runs }) }), $defs: defs },
  'schemas/scenario.schema.json': { ...head('scenario', 'Сценарий, *.scenario.json. Без trials — обезличенная задача'), ...obj({ format: { const: SCENARIO_FORMAT }, schemaVersion: { const: SCENARIO_SCHEMA }, engineVersion: S, contentHash: hash, createdAt: S, scenario: obj({
    title: { ...text, minLength: 1 }, text: { type: 'string', maxLength: 2000 }, config: { type: 'object', description: 'Описание мира: профиль, зерно, параметры, тела, роль', required: ['profile', 'seed'] }, rules: limits, view: { type: 'object' },
    goal: obj({ label: { type: 'string', maxLength: 200 }, combine: { enum: ['all', 'any'] }, done: arr({ type: 'object', required: ['type'] }, { minItems: 1, maxItems: 8 }), fail: arr({ type: 'object', required: ['type'] }, { maxItems: 8 }), deadline: nil(plus), hints: arr({ type: 'string', maxLength: 400 }, { maxItems: 3 }) }, ['label', 'done']),
    trials: obj(Object.fromEntries(['success', 'near', 'bypass'].map((k) => [k, obj({ ticks: { type: 'integer', minimum: 1 }, steps: arr(obj({ tick: nat, kind: S, payload: {} }), { maxItems: 500 }) })]))),
  }, ['title', 'text', 'config', 'goal']) }) },
  'schemas/archive.schema.json': { ...head('archive', 'manifest.json внутри *.experiment.zip'), ...obj({ format: { const: ARCHIVE_FORMAT }, schemaVersion: { const: ARCHIVE_SCHEMA }, engineVersion: S, title: S, note: S, createdAt: S, files: arr(obj({ name: S, bytes: nat, sha256: hash, about: S })) }) },
  'schemas/series.columns.json': columns('Серия опытов, *.series.csv: строка — один опыт', SERIES_COLUMNS, { run: t('integer', 'номер опыта по плану'), parameter: t('string', 'первый изменяемый параметр'), value: t('string', 'его значение'), settings: t('string', 'все изменяемые параметры: имя=значение через точку с запятой'), seed: t('string', 'зерно'), outcome: t('string', 'event — событие было, none — не наблюдалось до срока, error — сбой, stopped — опыт не досчитан'), event_kind: t('string', 'какого события ждали'), event_time: t('string', 'когда случилось; пусто, если не случилось'), end_time: t('string', 'где закончился счёт'), metric: t('string', 'величина в конце'), metric_value: t('string', 'её значение; пусто, если неприменимо'), hash: t('string', 'хеш мира в конце'), error: t('string', 'причина сбоя или остановки') }),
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
  const trial = (what) => { const q = TRIALS.find((x) => x.task.kind === 'scenario.goal' && x.what === what); return { ticks: q.ticks, steps: trialOf((q.steps ?? []).map((s) => ({ tick: s.tick, command: s })), q.ticks).steps }; }, heat = TRIALS.find((x) => x.task.kind === 'scenario.goal');
  const warm = scenarioFile({ ...draft({ ...binaryConfig(), scenario: null }), title: 'Удержать тепло', text: 'Планета у двойной звезды должна сохранить среднюю температуру. Разрешён один импульс.', rules: { allow: ['body.impulse'], max: 1 }, goal: { ...goalArgs(heat.task.args), done: [{ ...heat.task.args.done[0], value: 188 }], hints: ['Измерьте среднюю температуру за пять единиц времени.', 'Сравните её с расстоянием до пары звёзд.', 'Ничего не трогайте: на исходной орбите средняя около 190 K.'] }, trials: { success: trial('success'), near: { ticks: 3000, steps: [{ tick: 10, kind: 'body.impulse', payload: { id: 'b0003', j: [0, 1.2e-5, 0] } }] }, bypass: { ticks: 3000, steps: [{ tick: 10, kind: 'body.impulse', payload: { id: 'b0003', j: [0, 1.2e-5, 0] } }, { tick: 20, kind: 'body.edit', payload: { id: 'b0003', set: { climate: { north: 400, south: 400 } } } }] } } }, DATE);
  const plan = { world: createWorld(SCENARIOS.quantum.config()).world, axes: [{ name: 'quantumTime', values: [0.5, 2] }], seeds: 4, horizon: 2, event: 'quantum.jump', noise: 'common', metric: 'quantumJumps' }, runs = createSeries(plan).series; runs.work();
  const spoil = (f, change) => { const c = JSON.parse(JSON.stringify(f)); change(c); return reseal(c); };
  return {
    'examples/orbit.experiment.json': experiment, 'examples/solar.universe.json': universe,
    'examples/bad-branch.experiment.json': spoil(experiment, (f) => { f.branches[1].id = 'вторая'; }), 'examples/bad-mass.universe.json': spoil(universe, (f) => { f.world.entities[3].m = -1; }),
    'examples/lastlight.universe.json': worldFile(run(createWorld(SCENARIOS.lastlight.config()).world, 1200).world, DATE), 'examples/genesis.universe.json': worldFile(run(createWorld(SCENARIOS.genesis.config()).world, 2400).world, DATE), 'examples/splitmind.universe.json': worldFile(createWorld(SCENARIOS.splitmind.config()).world, DATE),
    'examples/multiverse.universe.json': worldFile(createWorld(SCENARIOS.multiverse.config()).world, DATE), 'examples/twins.lab.json': lab, 'examples/bad-rule.lab.json': spoil(lab, (f) => { f.lab.defs[0].rules = [7]; }),
    'examples/heat.scenario.json': warm, 'examples/bad-goal.scenario.json': spoil(warm, (f) => { f.scenario.goal.done = []; }), 'examples/geometry.series.json': seriesFile(runs, DATE), 'examples/bad-rows.series.json': spoil(seriesFile(runs, DATE), (f) => { f.rows[1].outcome = 'почти'; }), 'examples/geometry.series.csv': seriesCsv(runs.plan, runs.rows),
    ...Object.fromEntries(['idealism', 'process', 'wormhole', 'trace', 'hidden'].map((k) => [`examples/${k}.universe.json`, worldFile(run(createWorld(SCENARIOS[k].config()).world, 300).world, DATE)])), 'examples/bad-net.universe.json': spoil(worldFile(createWorld(SCENARIOS.idealism.config()).world, DATE), (f) => { f.world.net.streams[0].id = 'поток'; }),
    'examples/orbit.metrics.csv': metricsCsv(frame, series), 'examples/merger.observations.csv': observationsCsv({ branch: 'main', instruments: merger.branches.get('main').head.instruments }),
  };
}
export const all = () => ({ ...FILES, ...examples() });
export const textOf = (v) => (typeof v === 'string' ? v : JSON.stringify(v, null, 1) + '\n');
if (import.meta.url === pathToFileURL(process.argv[1]).href) { for (const [name, v] of Object.entries(all())) fs.writeFileSync(name, textOf(v)); console.log(`Схемы и примеры: сборка ${ENGINE_VERSION}`); }

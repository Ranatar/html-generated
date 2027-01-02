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
import { MIND_GOALS, MIND_LIMITS, MIND_RULES } from '../src/systems/minds.js';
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
import { ARCHIVE_FORMAT, ARCHIVE_SCHEMA, packArchive } from '../src/io/archive.js';
import { seriesCsv } from '../src/io/tables.js';
import { TRIALS } from '../src/scenarios/trials.js';
import { binaryConfig, pairConfig, SCENARIOS } from '../src/scenarios/catalog.js';

import { FORMS, FORM_LIMITS, FORM_RULES } from '../src/laws/forms.js';
import { EXPR_LIMITS, OPS, VARS, WORLD_VARS } from '../src/laws/expr.js';
import { DECLARED_LIMITS, EXTENSION_FORMAT, EXTENSION_SCHEMA, FOLDS, TARGETS } from '../src/systems/declared.js';
import { NEST_LIMITS, NEST_RULES, PHASES_NEST } from '../src/systems/nested.js';
import { dossierFile, OPERATORS, THESIS_FORMAT, THESIS_SCHEMA, VERDICTS } from '../src/io/thesis.js';
import { METRICS } from '../src/history/recorder.js';
import { exampleDossier, exampleGauge, exampleLaw } from './examples6.mjs';

const N = (min, max) => ({ type: 'number', ...(min === undefined ? {} : { minimum: min, maximum: max }) }),
  nat = { type: 'integer', minimum: 0, maximum: 1e12 },
  text = { type: 'string', maxLength: 120 },
  S = { type: 'string' },
  B = { type: 'boolean' };
const obj = (properties, required = Object.keys(properties), extra = {}) => ({
    type: 'object',
    properties,
    required,
    additionalProperties: false,
    ...extra,
  }),
  arr = (items, more = {}) => ({ type: 'array', items, ...more }),
  nil = x => ({ anyOf: [x, { type: 'null' }] });
const vec = lim => arr(lim ? N(-lim, lim) : N(), { minItems: 3, maxItems: 3 }),
  hash = { type: 'string', pattern: '^[0-9a-f]{64}$' },
  ref = k => ({ $ref: `#/$defs/${k}` });
const stateOf = d =>
  d === 'boolean' ? B : d === 'id' ? nil(text) : typeof d[0] === 'string' ? { enum: d } : N(d[0], d[1]);

const components = Object.fromEntries(
  Object.entries(COMPONENTS).map(([id, c]) => [
    id,
    obj({
      ...Object.fromEntries(
        Object.entries(c.fields).map(([k, f]) => [
          k,
          { ...N(f.min, f.max), description: `${f.label}, ${f.unit}. ${f.note ?? ''}`.trim() },
        ])
      ),
      ...Object.fromEntries(Object.entries(c.state).map(([k, d]) => [k, stateOf(d)])),
    }),
  ])
);
const bodyBase = {
  id: { type: 'string', pattern: '^b\\d{4,}$' },
  line: S,
  kind: { enum: Object.keys(KIND_INFO) },
  name: { type: 'string', maxLength: LIMITS.name },
  m: N(0, LIMITS.mass),
  r: N(0, LIMITS.coord),
  x: vec(LIMITS.coord),
  v: vec(LIMITS.speed),
  spin: vec(),
  heat: N(),
  parents: arr(S),
  tracer: B,
};
const body = {
  type: 'object',
  properties: { ...bodyBase, ...Object.fromEntries(Object.keys(components).map(k => [k, ref(k)])) },
  required: Object.keys(bodyBase),
  additionalProperties: false,
  allOf: Object.entries(KIND_INFO).map(([k, i]) => ({
    if: { properties: { kind: { const: k } } },
    then: {
      required: i.parts,
      properties: Object.fromEntries(
        Object.keys(COMPONENTS)
          .filter(c => !i.parts.includes(c))
          .map(c => [c, false])
      ),
    },
  })),
};
const param = (id, prof) => {
  const d = PARAMS[id],
    unit = prof.units?.[d.unit] ?? d.unit;
  return {
    description: `${d.label}${unit ? ', ' + unit : ''}`,
    ...(d.values ? { enum: Object.keys(d.values) } : { ...N(d.min, d.max), ...(d.int ? { type: 'integer' } : {}) }),
  };
};
const command = {
  type: 'object',
  properties: { id: S, tick: nat, seq: N(), kind: S, actorId: S, branchId: S, payload: {} },
  required: ['id', 'tick', 'seq', 'kind'],
};
const external = obj({ energy: N(), momentum: vec(), angular: vec(), mass: N(), heat: N() }, [
  'energy',
  'momentum',
  'angular',
  'mass',
]);
const list = x => arr(x),
  plus = N(0, Number.MAX_VALUE),
  per = obj({ num: { type: 'integer', minimum: 1, maximum: 1e6 }, den: { type: 'integer', minimum: 1, maximum: 1e6 } });
const star = obj({ m: plus, disk: plus, planets: plus, metal: plus, born: N(), event: nil(text), alive: B, tried: B }),
  pastStars = obj({ count: nat, m: plus, disk: plus, planets: plus, heavy: plus });
const cosmos = obj(
  {
    rules: obj(Object.fromEntries(Object.entries(COSMIC_RULES).map(([k, v]) => [k, { const: v }]))),
    s: { ...N(-COSMIC_LIMITS.scale, COSMIC_LIMITS.scale), description: 'ln a' },
    shift: N(),
    since: plus,
    volume: plus,
    mass: N(),
    made: N(),
    lost: N(),
    temp: N(),
    phase: text,
    markers: arr(vec(), { maxItems: COSMIC_LIMITS.markers }),
    grid: nil(
      obj(
        {
          n: { type: 'integer', minimum: 4, maximum: COSMIC_LIMITS.grid },
          size: plus,
          gas: list(plus),
          temp: list(plus),
          metal: list(plus),
          px: list(N()),
          py: list(N()),
          wait: list(plus),
          count: nat,
          origin: obj({
            mass: N(),
            amplitude: N(),
            slope: N(),
            length: N(),
            lump: N(),
            width: N(),
            temperature: N(),
            metal: N(),
          }),
          halos: list(
            obj(
              {
                id: text,
                cell: nat,
                sources: list(nat),
                event: nil(text),
                born: N(),
                gas: plus,
                metal: plus,
                next: N(),
                stars: list(star),
                past: pastStars,
                px: N(),
                py: N(),
              },
              ['id', 'cell', 'sources', 'event', 'born', 'gas', 'metal', 'next', 'stars', 'past']
            )
          ),
        },
        ['n', 'size', 'gas', 'temp', 'metal', 'px', 'py', 'wait', 'count', 'halos']
      )
    ),
    domains: arr(
      obj({
        id: { type: 'string', pattern: '^d\\d+$' },
        name: text,
        x: vec(),
        per,
        base: obj({ tick: nat, own: nat }),
        world: ref('world'),
      }),
      { maxItems: COSMIC_LIMITS.domains }
    ),
    channels: list(
      obj({
        id: { type: 'string', pattern: '^k\\d+$' },
        name: text,
        from: S,
        to: S,
        kind: { enum: Object.keys(CARRIES) },
        mode: { enum: ['fixed', 'light'] },
        delay: N(),
        factor: plus,
        amount: N(),
        every: N(),
        source: nil(text),
        target: nil(text),
        last: nil(N()),
        dry: B,
      })
    ),
    branes: obj({
      gap: N(),
      speed: N(),
      layers: arr(obj({ name: text, stock: plus }), { minItems: 2, maxItems: 2 }),
      touches: nat,
      given: arr(plus, { minItems: 2, maxItems: 2 }),
    }),
    quantum: obj({
      states: arr(S, { minItems: 2, maxItems: 8 }),
      matrix: arr(arr(N(0, 1))),
      now: nat,
      start: nat,
      acc: plus,
      steps: nat,
      jumps: nat,
      copies: arr(nat, { minItems: 1, maxItems: 2000 }),
      expect: arr(N(0, 1 + 1e-9)),
    }),
    parcels: arr(
      obj({
        id: text,
        channel: text,
        name: text,
        from: text,
        to: text,
        target: nil(text),
        factor: plus,
        way: plus,
        kind: { enum: Object.keys(CARRIES) },
        amount: plus,
        sent: N(),
        tick: nat,
        due: nil(N()),
        left: nil(N()),
        event: nil(text),
      }),
      { maxItems: COSMIC_LIMITS.parcels }
    ),
    counters: obj({ domain: nat, channel: nat, parcel: nat }),
  },
  [
    'rules',
    's',
    'shift',
    'since',
    'volume',
    'mass',
    'made',
    'lost',
    'temp',
    'phase',
    'markers',
    'grid',
    'domains',
    'channels',
    'parcels',
    'counters',
  ]
);
const rules = r => obj(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, { const: v }]))),
  id = k => ({ type: 'string', pattern: `^${k}\\d{4,}$` }),
  four = x => arr(x, { minItems: 4, maxItems: 4 }),
  tidy = { enum: Object.keys(GUILDS) };
const traits = {
  guild: tidy,
  medium: { enum: ['sea', 'land'] },
  ...Object.fromEntries(
    Object.entries(TRAITS).map(([k, [label, unit, lo, hi]]) => [
      k,
      { ...N(lo, hi), description: `${label}${unit ? ', ' + unit : ''}` },
    ])
  ),
};
const life = obj({
  rules: rules(LIFE_RULES),
  counters: obj({ line: nat, step: nat }),
  acc: plus,
  list: arr(
    obj({
      body: text,
      water: N(0, 1),
      air: N(),
      made: N(-0.5, 0.5),
      births: nat,
      deaths: nat,
      gone: nat,
      age: plus,
      split: plus,
      cells: {
        ...four(
          obj(
            {
              area: plus,
              energy: plus,
              material: plus,
              waste: plus,
              ready: plus,
              charge: plus,
              acc: obj({ light: plus, peak: plus, time: plus, min: plus, max: plus, heat: plus }),
              calm: plus,
              burn: plus,
            },
            ['area', 'energy', 'material', 'waste', 'ready', 'charge', 'acc']
          )
        ),
        description: 'север-вода, север-суша, юг-вода, юг-суша',
      },
      lines: arr(
        obj({
          id: id('l'),
          parent: nil(id('l')),
          root: id('l'),
          origin: { enum: ['genesis', 'mutation', 'migration', 'implant', 'script'] },
          born: plus,
          gen: plus,
          births: plus,
          balance: N(),
          ...traits,
          n: four(nat),
          rest: four(nat),
        }),
        { maxItems: LIFE_LIMITS.lines }
      ),
      past: arr(obj({ id: id('l'), parent: nil(id('l')), origin: S, born: plus, gone: plus, why: S, guild: tidy }), {
        maxItems: 200,
      }),
    }),
    { maxItems: LIFE_LIMITS.habitats }
  ),
});
const memo = obj({ id: id('r'), by: id('c'), t: N(), text: { type: 'string', maxLength: 200 } });
const minds = obj({
  rules: rules(MIND_RULES),
  counters: obj({ carrier: nat, subject: nat, record: nat }),
  carriers: arr(
    obj({ id: id('c'), name: { type: 'string', maxLength: 200 }, body: nil(text), born: N(), running: B }),
    { maxItems: MIND_LIMITS.carriers }
  ),
  links: arr(obj({ a: id('c'), b: id('c'), hold: plus, slack: plus, bound: B, strength: N(0, 1) }), {
    maxItems: MIND_LIMITS.links,
  }),
  subjects: list(
    obj(
      {
        id: id('s'),
        members: arr(id('c'), { minItems: 1 }),
        core: list(id('c')),
        memory: arr(memo, { maxItems: MIND_LIMITS.records }),
        parents: list(id('s')),
        born: N(),
        running: B,
        gap: nil(obj({ from: N(), to: nil(N()) })),
        copyOf: nil(id('s')),
        goal: obj({ kind: { enum: Object.keys(MIND_GOALS) }, since: N(), members: list(id('c')), records: list(S) }),
      },
      ['id', 'members', 'core', 'memory', 'parents', 'born', 'running', 'gap', 'copyOf']
    )
  ),
  past: arr(
    obj({
      id: id('s'),
      members: list(id('c')),
      core: list(id('c')),
      memory: list(id('r')),
      parents: list(id('s')),
      born: N(),
      gone: N(),
      why: S,
      copyOf: nil(id('s')),
    }),
    { maxItems: MIND_LIMITS.past }
  ),
});
const word = { type: 'string', maxLength: 300 },
  letters = { type: 'string', maxLength: NEST_LIMITS.text + 100 };
const skill = arr({ enum: Object.keys(TECHS) }, { uniqueItems: true }),
  note = {
    type: 'object',
    description: 'Запись архива: что, кем, когда случилось, когда стало известно, с какой точностью',
    properties: {
      id: S,
      by: S,
      topic: { enum: ['flux', 'flash', 'end', 'claim', 'place', 'orbit', 'voice', 'push', 'need'] },
      about: S,
      value: N(),
      error: N(),
      unit: S,
      event: N(),
      span: N(),
      received: N(),
      limit: N(),
      missed: B,
      repeats: nat,
      via: { enum: ['own', 'message', 'probe'] },
      from: nil(S),
      device: S,
      noise: N(),
      x: vec(),
      speed: nil(N()),
      text: S,
      n: nat,
      said: letters,
    },
    required: ['id', 'by', 'topic', 'about', 'value', 'error', 'event', 'received', 'via'],
    additionalProperties: false,
  };
const society = obj({
  rules: rules(SOCIETY_RULES),
  counters: obj({ group: nat, record: nat, message: nat, probe: nat, step: nat }),
  acc: plus,
  ended: B,
  fronts: list(S),
  tracks: { type: 'object', additionalProperties: arr({ type: 'array', minItems: 6, maxItems: 6 }, { maxItems: 210 }) },
  groups: arr(
    obj({
      id: id('g'),
      name: text,
      body: text,
      line: nil(id('l')),
      people: { type: 'integer', minimum: 1 },
      energy: plus,
      goal: { enum: Object.keys(GOALS) },
      tech: skill,
      shelter: N(0, 1),
      archive: arr(note, { maxItems: SOCIETY_LIMITS.archive }),
      hypotheses: list(
        obj({
          about: S,
          claim: { enum: Object.keys(GUESSES) },
          slope: N(),
          error: N(),
          at: N(),
          level: N(),
          made: N(),
          used: list(S),
          hits: nat,
          misses: nat,
          last: nil(N()),
          status: { enum: ['open', 'confirmed', 'refuted'] },
        })
      ),
      order: nil(obj({ deed: { enum: Object.keys(DEEDS) }, args: { type: 'object' } })),
      last: nil({ enum: Object.keys(DEEDS) }),
      born: N(),
      parents: list(id('g')),
      model: plus,
      work: nil(S),
      seen: list(S),
      sent: { type: 'object', additionalProperties: list(S) },
      disputes: list(S),
    }),
    { maxItems: SOCIETY_LIMITS.groups }
  ),
  links: list(obj({ a: id('g'), b: id('g') })),
  messages: arr(
    obj({
      id: id('m'),
      from: id('g'),
      fromName: text,
      to: id('g'),
      x: vec(),
      t: N(),
      speed: plus,
      near: B,
      records: list(note),
      event: nil(S),
    }),
    { maxItems: SOCIETY_LIMITS.messages }
  ),
  probes: arr(
    obj(
      {
        id: id('q'),
        from: id('g'),
        target: text,
        x: vec(),
        t: N(),
        cargo: {
          type: 'object',
          properties: { kind: { enum: ['people', 'records', 'energy', 'life', 'catch'] } },
          required: ['kind'],
        },
        event: nil(S),
        range: N(),
        take: id('g'),
      },
      ['id', 'from', 'target', 'x', 't', 'cargo', 'event']
    ),
    { maxItems: SOCIETY_LIMITS.probes }
  ),
});
/** Устройство событийного мира — из того же описания, по которому его проверяет игра. */
const NET = {
  num: N(),
  nat,
  bool: B,
  share: N(0, 1),
  text: { type: 'string', maxLength: NET_LIMITS.text },
  bits: { type: 'string', pattern: '^[01]{0,4096}$' },
};
function fromSpec(x) {
  if (x === null) return {};
  if (typeof x === 'string') {
    const [, k, q, p] = /^(\w+)(\?)?(?::(\w+))?$/.exec(x),
      one = k === 'id' ? id(p) : NET[k];
    return q ? nil(one) : one;
  }
  if (x.oneOf) return { enum: x.oneOf };
  if (Array.isArray(x)) return arr(fromSpec(x[0]), { maxItems: x[1] ?? NET_LIMITS.links });
  if (x.map) return { type: 'object', propertyNames: { pattern: x.key.source }, additionalProperties: fromSpec(x.map) };
  return obj(
    Object.fromEntries(Object.entries(x).map(([k, v]) => [k, fromSpec(v?.optional ?? v)])),
    Object.keys(x).filter(k => !x[k]?.optional)
  );
}
const nets = Object.fromEntries(
  Object.entries(PARADIGMS).map(([k, P]) => [
    'net_' + k,
    obj(
      {
        rules: { const: NET_RULES['net.' + k] },
        ...fromSpec(P.spec()).properties,
        ...Object.fromEntries((P.specSkip ?? []).map(f => [f, ref(f)])),
      },
      ['rules', ...fromSpec(P.spec()).required, ...(P.specSkip ?? [])]
    ),
  ])
);
const mouth = obj({ x: vec(), n: vec(), r: plus, open: B }),
  unitless = Object.keys(KIND_INFO).concat('tracer'),
  code = k => ({ type: 'string', pattern: `^${k}\\d{3,}$` });
const structures = obj({
  rules: rules(STRUCTURE_RULES),
  counters: obj({ gate: nat, string: nat, transit: nat, zone: nat }),
  gates: arr(
    obj({
      id: code('h'),
      name: text,
      a: mouth,
      b: mouth,
      delay: plus,
      capacity: plus,
      classes: arr({ enum: unitless }, { uniqueItems: true }),
      cooldown: plus,
      loss: { enum: Object.keys(LOSS) },
      cool: list(obj({ body: text, until: N() })),
      passed: nat,
    }),
    { maxItems: STRUCTURE_LIMITS.gates }
  ),
  strings: arr(
    obj({
      id: code('l'),
      name: text,
      a: vec(),
      b: vec(),
      tension: plus,
      core: plus,
      mode: { enum: Object.keys(STRING_MODES) },
    }),
    { maxItems: STRUCTURE_LIMITS.strings }
  ),
  zones: arr(
    obj({ id: code('z'), name: text, x: vec(), r: plus, drag: plus, push: vec(), from: plus, until: nil(N()) }),
    { maxItems: STRUCTURE_LIMITS.zones }
  ),
  transit: list(
    obj({
      id: code('x'),
      gate: S,
      from: { enum: ['a', 'b'] },
      body: ref('body'),
      place: vec(),
      v: vec(),
      entered: N(),
      due: N(),
      waiting: B,
    })
  ),
});
const mail = obj({ t: plus, up: B, text: letters, tick: nat });
const exotic = obj({
  rules: rules(FORM_RULES),
  counters: obj({ form: nat }),
  list: arr(
    obj({
      id: id('x'),
      kind: { enum: Object.keys(FORMS) },
      name: text,
      nodes: arr(id('b'), { minItems: 1, uniqueItems: true }),
      links: arr(arr(id('b'), { minItems: 2, maxItems: 2 }), { maxItems: 256 }),
      charge: plus,
      order: N(0, 1),
      stable: B,
      sync: plus,
      parent: nil(id('x')),
      born: plus,
    }),
    { maxItems: FORM_LIMITS.forms }
  ),
});
const nested = obj({
  rules: rules(NEST_RULES),
  counters: obj({ sim: nat, copy: nat }),
  sims: arr(
    obj({
      id: id('n'),
      root: id('n'),
      parent: nil(id('y')),
      host: id('g'),
      hostName: text,
      name: text,
      level: { type: 'integer', minimum: 1, maximum: 3 },
      rate: N(0, 1000),
      keep: plus,
      due: N(0, NEST_LIMITS.ticks),
      acc: plus,
      given: plus,
      spent: plus,
      paid: plus,
      memory: plus,
      flow: N(0, 1),
      ticks: nat,
      sent: nat,
      heard: nat,
      mail: arr(mail, { maxItems: NEST_LIMITS.mail }),
      born: plus,
      phase: { enum: Object.keys(PHASES_NEST) },
      why: word,
      log: arr(obj({ t: plus, tick: nat, phase: { enum: Object.keys(PHASES_NEST) }, why: word }), {
        maxItems: NEST_LIMITS.log,
      }),
      world: nil(ref('world')),
    }),
    { maxItems: NEST_LIMITS.sims }
  ),
  copies: arr(
    obj({
      id: id('y'),
      sim: id('n'),
      root: id('n'),
      name: text,
      holder: id('g'),
      from: id('g'),
      made: plus,
      tick: nat,
      cells: plus,
      world: ref('world'),
      rate: plus,
      keep: plus,
      way: nil(obj({ x: vec(), t: plus })),
    }),
    { maxItems: NEST_LIMITS.copies }
  ),
});
const outer = obj({
  level: { type: 'integer', minimum: 1, maximum: 3 },
  depth: { type: 'integer', minimum: 1, maximum: 3 },
  inbox: arr(obj({ id: word, text: letters }), { maxItems: NEST_LIMITS.mail }),
  jolts: arr(obj({ body: word, size: plus }), { maxItems: NEST_LIMITS.mail }),
  outbox: arr(obj({ id: word, t: plus, tick: nat, name: word, text: letters }), { maxItems: NEST_LIMITS.mail }),
  suspects: list(word),
});
/** Расширение: закон или прибор. Выражение — число, имя величины, {value, unit} или [операция, аргументы…]. */
const constants = {
    type: 'object',
    maxProperties: EXPR_LIMITS.params,
    propertyNames: { pattern: '^[A-Za-z][A-Za-z0-9]{0,30}$' },
    additionalProperties: obj({ value: N(), unit: { type: 'string', maxLength: 60 }, label: text }, ['value']),
  },
  about = {
    format: { const: EXTENSION_FORMAT },
    schemaVersion: { const: EXTENSION_SCHEMA },
    id: { type: 'string', pattern: '^[a-z0-9][a-z0-9._-]*$', maxLength: 80 },
    version: { type: 'integer', minimum: 1 },
    title: { ...text, minLength: 1 },
    note: { type: 'string', maxLength: 2000 },
    source: { type: 'string', maxLength: 2000 },
    params: constants,
  },
  named = ['format', 'schemaVersion', 'class', 'id', 'version', 'title'];
const expr = {
  anyOf: [
    { type: 'number' },
    {
      type: 'string',
      enum: [...Object.keys(VARS), ...Object.keys(WORLD_VARS), ...Object.keys(VARS).map(k => 'other.' + k)],
    },
    { type: 'string', pattern: '^\\$[A-Za-z][A-Za-z0-9]{0,30}$' },
    obj({ value: N(), unit: { type: 'string', maxLength: 60 } }, ['value']),
    {
      type: 'array',
      minItems: 2,
      maxItems: 17,
      items: [{ enum: ['sum', ...Object.keys(OPS)] }],
      additionalItems: ref('expr'),
    },
  ],
};
const law = obj(
    {
      ...about,
      class: { const: 'law' },
      when: ref('expr'),
      writes: arr(obj({ to: { enum: Object.keys(TARGETS) }, value: ref('expr') }), {
        minItems: 1,
        maxItems: DECLARED_LIMITS.writes,
      }),
    },
    [...named, 'writes']
  ),
  gaugeDef = obj(
    {
      ...about,
      class: { const: 'instrument' },
      value: ref('expr'),
      over: { enum: ['body', ...Object.keys(FOLDS)] },
      every: plus,
      error: plus,
      delay: plus,
    },
    [...named, 'value', 'over', 'every', 'error', 'delay']
  );
const declared = {
  laws: arr(obj({ id: about.id, hash, since: nat, def: ref('law') }), { maxItems: DECLARED_LIMITS.laws }),
  gauges: arr(
    obj({
      id: { type: 'string', pattern: '^j\\d{3,}$' },
      hash,
      body: nil(text),
      def: ref('gauge'),
      next: N(),
      count: nat,
      lost: B,
      queue: arr(obj({ event: N(), due: N(), value: nil(N()) }), { maxItems: DECLARED_LIMITS.queue }),
      log: arr(obj({ event: N(), received: N(), value: nil(N()), error: N() }), { maxItems: DECLARED_LIMITS.log }),
    }),
    { maxItems: DECLARED_LIMITS.gauges }
  ),
};
const model = obj({ bodies: arr(obj({ m: plus, x: vec(), v: vec() }), { minItems: 1, maxItems: 3 }) }),
  launch = { t: N(), x: vec(), v: vec() };
const study = obj({
  rules: obj({ 'study.measure': { const: 1 }, 'study.test': { const: 1 } }),
  hidden: list(S),
  noise: plus,
  every: nat,
  probes: nat,
  tries: nat,
  span: plus,
  launched: arr(obj({ id: S, ...launch }), { maxItems: STUDY_LIMITS.probes }),
  log: arr(obj({ body: S, t: N(), x: vec() }), { maxItems: STUDY_LIMITS.log }),
  model: nil(model),
  tests: arr(
    obj({ t: N(), launch: obj(launch), rows: list(obj({ t: N(), x: vec() })), chi2: N(), n: nat, right: B, model }),
    { maxItems: STUDY_LIMITS.tries }
  ),
});
const limits = obj({ allow: nil(arr(S, { uniqueItems: true })), max: nil(nat), after: plus }, ['allow', 'max']);
const party = obj(
  {
    role: { enum: Object.keys(ROLES) },
    scenario: nil(S),
    rules: limits,
    acts: nat,
    start: { ...nat, description: 'Такт, с которого мир начался, если не с нуля' },
    budget: nat,
    spent: nat,
    disclosed: B,
    group: S,
    known: arr(obj({ id: S, kind: { enum: ['planet', 'star', 'flash', 'group', 'nest'] } }), { maxItems: 400 }),
  },
  ['role', 'scenario']
);
const world = {
  ...obj(
    {
      format: { const: 'architect.world' },
      schema: { const: SCHEMA },
      engine: S,
      rules: obj(Object.fromEntries(Object.entries(RULES).map(([k, v]) => [k, { const: v }]))),
      worldId: S,
      branchId: S,
      profile: { enum: Object.keys(PROFILES) },
      seed: { type: 'string', minLength: 1 },
      step: obj({ num: { type: 'integer', minimum: 1 }, den: { type: 'integer', minimum: 1 } }),
      params: { type: 'object' },
      tick: nat,
      revision: nat,
      halted: nil({
        type: 'object',
        properties: { code: S, message: S, tick: nat, facts: { type: 'object' } },
        required: ['code', 'message'],
      }),
      entities: arr(ref('body'), { maxItems: LIMITS.bodies }),
      pending: arr(ref('command')),
      applied: arr(S),
      counters: obj({ body: nat, event: nat, attempt: nat, signal: nat, instrument: nat, gauge: nat }, [
        'body',
        'event',
        'attempt',
        'signal',
        'instrument',
      ]),
      ledger: obj({ external: ref('external'), exchange: N() }),
      reference: obj({
        tick: nat,
        energy: N(),
        scale: N(),
        momentum: vec(),
        angular: vec(),
        center: vec(),
        external: ref('external'),
        exchange: N(),
      }),
      encounters: arr(
        obj(
          {
            a: text,
            b: text,
            since: nat,
            held: N(),
            cloud: nil(text),
            gas: N(),
            closest: N(),
            tide: arr(N(), { minItems: 2, maxItems: 2, description: 'Сколько вещества отдала a и сколько b' }),
          },
          ['a', 'b', 'since', 'held', 'cloud', 'gas', 'closest']
        )
      ),
      signals: arr(
        obj({ id: text, event: text, kind: { enum: ['gravity', 'light'] }, strength: N(), x: vec(), t: N() })
      ),
      instruments: arr(
        obj(
          {
            id: text,
            kind: { enum: Object.keys(INSTRUMENTS) },
            name: text,
            body: nil(text),
            x: nil(vec()),
            threshold: N(),
            range: N(),
            gain: N(),
            broken: B,
            downs: arr({
              type: 'array',
              items: nil(N()),
              minItems: 2,
              maxItems: 2,
              description: 'Когда прибор был неисправен: [с, по]',
            }),
            log: arr(
              obj(
                {
                  signal: text,
                  event: text,
                  emitted: N(),
                  received: N(),
                  distance: N(),
                  value: N(),
                  threshold: N(),
                  gain: N(),
                },
                ['signal', 'event', 'emitted', 'received', 'distance', 'value', 'threshold']
              )
            ),
            passed: arr(text),
          },
          ['id', 'kind', 'name', 'body', 'x', 'threshold', 'log', 'passed']
        )
      ),
      trace: { type: 'object', additionalProperties: text },
      tasks: arr({
        type: 'object',
        properties: {
          attempt: S,
          kind: { enum: Object.keys(TASKS) },
          args: { type: 'object' },
          status: { enum: ['active', 'done', 'failed', 'cancelled', 'open'] },
          reason: nil(S),
          startTick: nat,
          endTick: nil(nat),
          progress: { type: 'object' },
        },
        required: ['attempt', 'kind', 'args', 'status', 'progress'],
      }),
      party,
      net: {},
      structures: ref('structures'),
      study: ref('study'),
      nested: ref('nested'),
      outer: ref('outer'),
      exotic: ref('exotic'),
      laws: ref('laws'),
      gauges: ref('gauges'),
      cosmos: ref('cosmos'),
      life: ref('life'),
      minds: ref('minds'),
      society: ref('society'),
      watch: { type: 'object', description: 'Наблюдение за коллективами; в хеш мира не входит' },
    },
    [
      'format',
      'schema',
      'rules',
      'worldId',
      'branchId',
      'profile',
      'seed',
      'step',
      'params',
      'tick',
      'revision',
      'halted',
      'entities',
      'pending',
      'applied',
      'counters',
      'ledger',
      'reference',
      'encounters',
      'signals',
      'instruments',
      'trace',
      'tasks',
      'party',
    ]
  ),
  allOf: Object.entries(PROFILES)
    .map(([id, prof]) => ({
      if: { properties: { profile: { const: id } } },
      then: {
        ...(id === COSMIC ? { required: ['cosmos'] } : id === EVENT ? { required: ['net'] } : {}),
        properties: {
          ...(id === COSMIC
            ? { entities: { maxItems: 0 }, life: false, minds: false, society: false, net: false, structures: false }
            : id === EVENT
              ? {
                  entities: { maxItems: 0 },
                  life: false,
                  society: false,
                  minds: false,
                  cosmos: false,
                  structures: false,
                }
              : { cosmos: false, net: false }),
          params: obj(Object.fromEntries(prof.params.map(k => [k, param(k, prof)]))),
        },
      },
    }))
    .concat(
      Object.keys(PARADIGMS).map(k => ({
        if: { properties: { profile: { const: EVENT }, params: { properties: { paradigm: { const: k } } } } },
        then: { properties: { net: ref('net_' + k) } },
      }))
    ),
};
const defs = {
    ...components,
    ...nets,
    nested,
    outer,
    exotic,
    expr,
    law,
    gauge: gaugeDef,
    laws: declared.laws,
    gauges: declared.gauges,
    structures,
    study,
    life,
    minds,
    society,
    cosmos,
    body,
    command,
    external,
    world,
  },
  head = (name, title) => ({ $schema: 'http://json-schema.org/draft-07/schema#', $id: `architect/${name}`, title });
const event = {
  type: 'object',
  properties: {
    id: S,
    tick: nat,
    time: N(),
    kind: S,
    origin: { enum: ['law', 'author'] },
    participants: arr(S),
    causes: arr(S),
    facts: { type: 'object' },
    ruleId: S,
  },
  required: ['id', 'tick', 'time', 'kind', 'participants', 'causes', 'facts'],
};
const coefs = {
  type: 'object',
  description: 'Постоянные законов, которых нет среди параметров мира',
  additionalProperties: { type: 'object', additionalProperties: N() },
};
const shell = format => ({
  format: { const: format },
  schemaVersion: { const: SCHEMA },
  engineVersion: S,
  contentHash: { ...hash, description: 'SHA-256 канонической записи всего, кроме contentHash и createdAt' },
  createdAt: S,
});
const columns = (title, names, notes) => ({
  title,
  encoding: 'UTF-8 с BOM',
  separator: ',',
  decimal: '.',
  newline: 'CRLF',
  quoting: 'RFC 4180; строка, начинающаяся с =, +, −, @ или табуляции, получает апостроф',
  columns: names.map(name => ({ name, ...notes[name] })),
});
const t = (type, note) => ({ type, note });

function dossierShape() {
  const long = { type: 'string', maxLength: 8000 },
    name = { type: 'string', minLength: 1, maxLength: 300 },
    key = { type: 'string', minLength: 1, maxLength: 80 },
    texts = arr(long, { maxItems: 50 }),
    metric = { enum: Object.keys(METRICS) },
    expected = nil(
      obj({
        metric,
        body: nil(S),
        op: { enum: Object.keys(OPERATORS) },
        value: N(),
        tolerance: plus,
        at: plus,
        text: long,
      })
    );
  return obj({
    source: obj(
      {
        system: key,
        concept: { ...text, minLength: 1 },
        title: { type: 'string', maxLength: 300 },
        revision: key,
        method: long,
        seed: long,
        participants: arr(obj({ kind: key, name, id: text }, ['kind', 'name']), { maxItems: 50 }),
      },
      ['system', 'concept', 'title', 'revision']
    ),
    theses: arr(
      obj({
        id: key,
        text: { ...long, minLength: 1 },
        kind: long,
        novelty: long,
        related: texts,
        interpretation: { ...long, description: 'Толкование автора тезиса' },
        limits: texts,
        comments: { ...texts, description: 'Неформализуемое' },
        forms: arr(
          obj({ id: key, rule: key, title: name, interpretation: long, assumptions: texts, expected, limits: texts }),
          { maxItems: 32 }
        ),
      }),
      { maxItems: 200 }
    ),
    rules: arr(
      obj({
        id: key,
        version: { type: 'integer', minimum: 1 },
        title: name,
        note: long,
        config: { type: 'object', description: 'Описание мира' },
      }),
      { maxItems: 200 }
    ),
    experiments: arr(
      obj({
        id: key,
        thesis: key,
        form: key,
        rule: key,
        ruleVersion: { type: 'integer', minimum: 1 },
        engine: S,
        rules: { type: 'object' },
        seed: S,
        worldHash: hash,
        startHash: hash,
        tick: nat,
        t: N(),
        observed: nil(obj({ value: N(), unit: S, t: N() })),
        expected,
        verdict: { enum: Object.keys(VERDICTS) },
        counterexample: nil(long),
        note: long,
        file: nil(name),
        edited: B,
      }),
      { maxItems: 1000 }
    ),
    equivalences: arr(
      obj({
        thesis: key,
        a: key,
        b: key,
        metric,
        body: nil(S),
        tolerance: plus,
        until: plus,
        same: B,
        at: nil(N()),
        condition: long,
      }),
      { maxItems: 1000 }
    ),
  });
}

export const FILES = {
  'schemas/universe.schema.json': {
    ...head('universe', 'Снимок мира, *.universe.json'),
    ...obj({ ...shell('architect.universe'), coefficients: coefs, worldHash: hash, world: ref('world') }, [
      ...Object.keys(shell('architect.universe')),
      'worldHash',
      'world',
    ]),
    $defs: defs,
  },
  'schemas/experiment.schema.json': {
    ...head('experiment', 'Опыт с ветвями, *.experiment.json'),
    ...obj(
      {
        ...shell('architect.experiment'),
        title: S,
        note: S,
        active: S,
        counter: nat,
        math: obj({ version: S, random: S, functions: S }),
        coefficients: coefs,
        runtime: { type: 'string', maxLength: 300 },
        view: nil({ type: 'object', description: 'Камера, слои, панели, язык. На расчёт не влияет' }),
        thesis: { type: 'object', description: 'Досье тезисов: thesis.schema.json' },
        branches: arr(
          {
            type: 'object',
            properties: {
              id: { type: 'string', pattern: '^(main|v\\d{2,})$' },
              name: S,
              parent: nil(S),
              forkTick: nat,
              forkRevision: nat,
              forkHash: nil(hash),
              change: {},
              log: arr(obj({ tick: nat, revision: nat, command: ref('command') })),
              head: obj({ tick: nat, revision: nat, hash, world: ref('world') }),
              root: ref('world'),
              events: arr(event),
              noise: { enum: ['common', 'own'] },
              checks: arr(obj({ tick: nat, hash }), { maxItems: 8 }),
            },
            required: ['id', 'name', 'parent', 'forkTick', 'forkRevision', 'log', 'head'],
          },
          { minItems: 1, maxItems: 256 }
        ),
      },
      [...Object.keys(shell('architect.experiment')), 'title', 'note', 'active', 'counter', 'branches']
    ),
    $defs: defs,
  },
  'schemas/lab.schema.json': {
    ...head('lab', 'Опыт «Двойники», *.lab.json'),
    ...obj({
      format: { const: 'architect.lab' },
      schemaVersion: { const: '1.0' },
      engineVersion: S,
      contentHash: hash,
      createdAt: S,
      lab: obj({
        seed: S,
        role: { enum: ['explorer', 'author'] },
        blind: B,
        disclosed: B,
        probe: B,
        sensor: B,
        log: list(S),
        runs: arr(arr(nat, { maxItems: LAB_LIMITS.length }), { minItems: 1, maxItems: LAB_LIMITS.runs }),
        claim: nil({
          type: 'object',
          properties: { claim: { enum: Object.keys(CLAIMS) }, right: B },
          required: ['claim', 'right'],
        }),
        defs: arr(
          {
            type: 'object',
            properties: {
              label: S,
              vars: arr(
                {
                  type: 'object',
                  properties: {
                    id: S,
                    label: S,
                    size: { type: 'integer', minimum: 2, maximum: LIMIT.size },
                    init: nat,
                    open: B,
                  },
                  required: ['id', 'size', 'init'],
                },
                { minItems: 1, maxItems: LIMIT.vars }
              ),
              rules: arr({ type: 'string', maxLength: LIMIT.rule }),
            },
            required: ['vars', 'rules'],
          },
          { minItems: 2, maxItems: 2 }
        ),
      }),
    }),
  },
  'schemas/series.schema.json': {
    ...head('series', 'Серия опытов, *.series.json'),
    ...obj({
      format: { const: SERIES_FORMAT },
      schemaVersion: { const: SERIES_SCHEMA },
      engineVersion: S,
      contentHash: hash,
      createdAt: S,
      plan: obj(
        {
          world: ref('world'),
          axes: arr(
            obj({
              name: { enum: Object.keys(PARAMS) },
              values: arr({}, { minItems: 1, maxItems: SERIES_LIMITS.values }),
            }),
            { maxItems: SERIES_LIMITS.axes }
          ),
          name: nil(S),
          values: {},
          seeds: {
            anyOf: [
              { type: 'integer', minimum: 1, maximum: SERIES_LIMITS.seeds },
              arr(S, { minItems: 1, maxItems: SERIES_LIMITS.seeds }),
            ],
          },
          horizon: plus,
          event: { enum: Object.keys(OUTCOMES) },
          noise: { enum: ['common', 'separate'] },
          metric: nil(S),
          body: nil(S),
          until: { enum: ['event', 'horizon'] },
          maxErrors: nil(nat),
          seconds: nil(nat),
          memory: nil(nat),
          threads: nat,
        },
        ['world', 'seeds', 'horizon', 'event']
      ),
      rows: arr(
        nil(
          obj(
            {
              run: { type: 'integer', minimum: 1 },
              value: {},
              values: arr({}),
              seed: S,
              outcome: { enum: ['event', 'none', 'error', 'stopped'] },
              t: nil(N()),
              end: nil(N()),
              metric: nil(N()),
              hash: nil(hash),
              error: S,
            },
            ['run', 'value', 'seed', 'outcome', 't', 'end', 'metric', 'hash']
          )
        ),
        { maxItems: SERIES_LIMITS.runs }
      ),
    }),
    $defs: defs,
  },
  'schemas/scenario.schema.json': {
    ...head('scenario', 'Сценарий, *.scenario.json. Без trials — обезличенная задача'),
    ...obj({
      format: { const: SCENARIO_FORMAT },
      schemaVersion: { const: SCENARIO_SCHEMA },
      engineVersion: S,
      contentHash: hash,
      createdAt: S,
      scenario: obj(
        {
          title: { ...text, minLength: 1 },
          text: { type: 'string', maxLength: 2000 },
          config: {
            type: 'object',
            description: 'Описание мира: профиль, зерно, параметры, тела, роль',
            required: ['profile', 'seed'],
          },
          rules: limits,
          view: { type: 'object' },
          goal: obj(
            {
              label: { type: 'string', maxLength: 200 },
              combine: { enum: ['all', 'any'] },
              done: arr({ type: 'object', required: ['type'] }, { minItems: 1, maxItems: 8 }),
              fail: arr({ type: 'object', required: ['type'] }, { maxItems: 8 }),
              deadline: nil(plus),
              hints: arr({ type: 'string', maxLength: 400 }, { maxItems: 3 }),
            },
            ['label', 'done']
          ),
          trials: obj(
            Object.fromEntries(
              ['success', 'near', 'bypass'].map(k => [
                k,
                obj({
                  ticks: { type: 'integer', minimum: 1 },
                  steps: arr(obj({ tick: nat, kind: S, payload: {} }), { maxItems: 500 }),
                }),
              ])
            )
          ),
        },
        ['title', 'text', 'config', 'goal']
      ),
    }),
  },
  'schemas/extension.schema.json': {
    ...head('extension', 'Расширение, *.extension.json: закон или прибор'),
    oneOf: [ref('law'), ref('gauge')],
    $defs: { expr, law, gauge: gaugeDef },
  },
  'schemas/thesis.schema.json': {
    ...head('thesis', 'Досье тезисов, *.thesis.json: тезисы, формализации, правила и опыты'),
    ...obj({
      format: { const: THESIS_FORMAT },
      schemaVersion: { const: THESIS_SCHEMA },
      engineVersion: S,
      contentHash: hash,
      createdAt: S,
      dossier: dossierShape(),
    }),
  },
  'schemas/archive.schema.json': {
    ...head('archive', 'manifest.json внутри *.experiment.zip'),
    ...obj({
      format: { const: ARCHIVE_FORMAT },
      schemaVersion: { const: ARCHIVE_SCHEMA },
      engineVersion: S,
      title: S,
      note: S,
      createdAt: S,
      files: arr(obj({ name: S, bytes: nat, sha256: hash, about: S })),
    }),
  },
  'schemas/series.columns.json': columns('Серия опытов, *.series.csv: строка — один опыт', SERIES_COLUMNS, {
    run: t('integer', 'номер опыта по плану'),
    parameter: t('string', 'первый изменяемый параметр'),
    value: t('string', 'его значение'),
    settings: t('string', 'все изменяемые параметры: имя=значение через точку с запятой'),
    seed: t('string', 'зерно'),
    outcome: t(
      'string',
      'event — событие было, none — не наблюдалось до срока, error — сбой, stopped — опыт не досчитан'
    ),
    event_kind: t('string', 'какого события ждали'),
    event_time: t('string', 'когда случилось; пусто, если не случилось'),
    end_time: t('string', 'где закончился счёт'),
    metric: t('string', 'величина в конце'),
    metric_value: t('string', 'её значение; пусто, если неприменимо'),
    hash: t('string', 'хеш мира в конце'),
    error: t('string', 'причина сбоя или остановки'),
  }),
  'schemas/metrics.columns.json': columns('Ряды величин, *.metrics.csv: строка — одно значение', METRIC_COLUMNS, {
    branch_id: t('string', 'ID ветви'),
    branch_name: t('string', 'имя ветви'),
    tick: t('integer', 'номер такта'),
    time: t('number', 'время мира'),
    body_id: t('string', 'пусто у величин пары и мира'),
    body_name: t('string', 'имя тела в момент выгрузки'),
    metric: t('string', 'имя величины'),
    unit: t('string', 'единица профиля'),
    value: t('number', 'значение'),
  }),
  'schemas/gauge.columns.json': columns(
    'Журнал прибора из файла, *.gauge.csv',
    ['event', 'received', 'value', 'error'],
    {
      event: t('number', 'когда снято, время мира'),
      received: t('number', 'когда пришло: позже на задержку прибора'),
      value: t('number', 'показание; пусто — значения не было'),
      error: t('number', 'погрешность, в тех же единицах'),
    }
  ),
  'schemas/protocol.schema.json': {
    ...head('protocol', 'Протокол закрытой партии, *.protocol.json: только то, что видел участник'),
    ...obj(
      {
        format: { const: 'architect.party.protocol' },
        schemaVersion: { const: '1.0' },
        role: { enum: ['researcher', 'inner'] },
        time: N(),
        events: arr({
          type: 'object',
          properties: { id: S, tick: nat, time: N(), kind: S },
          required: ['id', 'tick', 'time', 'kind'],
        }),
        group: nil({ type: 'object' }),
        study: nil({ type: 'object' }),
        projectionHash: hash,
      },
      ['format', 'schemaVersion', 'role', 'time', 'events', 'projectionHash']
    ),
  },
  'schemas/observations.columns.json': columns('Показания приборов, *.observations.csv', OBSERVATION_COLUMNS, {
    branch_id: t('string', 'ID ветви'),
    instrument_id: t('string', 'ID прибора'),
    instrument_name: t('string', 'имя прибора'),
    kind: t('string', 'gravity или optical'),
    signal_id: t('string', 'ID сигнала'),
    emitted: t('number', 'когда излучён'),
    received: t('number', 'когда принят'),
    delay: t('number', 'received − emitted'),
    distance: t('number', 'расстояние от места события'),
    value: t('number', 'отклик'),
    threshold: t('number', 'порог'),
    gain: t('number', 'калибровка: во сколько раз показание больше отклика'),
  }),
};

// ---------- примеры ----------
const DATE = '2027-01-01T00:00:00.000Z';
const reseal = ({ contentHash, createdAt, ...b }) => ({ ...b, contentHash: hashOf(b), createdAt });
function examples() {
  const orbit = createTimeline(createWorld(pairConfig()).world);
  advance(orbit, 240);
  const b = fork(orbit, { tick: 0, name: 'Скорость × 0,8' });
  issue(orbit, {
    id: 'c00001',
    tick: 0,
    seq: 1,
    kind: 'body.edit',
    payload: { id: 'b0002', set: { v: activeBranch(orbit).head.entities[1].v.map(c => c * 0.8 + 0) } },
  });
  advance(orbit, 240);
  b.name = 'Медленнее';
  const merger = createTimeline(createWorld(SCENARIOS.merger.config()).world);
  advance(merger, 3600);
  const experiment = experimentFile(orbit, {
      title: 'Круг и эллипс',
      note: 'Вытянется ли орбита?',
      now: DATE,
      host: 'пример',
    }),
    universe = worldFile(createWorld(SCENARIOS.solar.config()).world, DATE);
  const series = new Map(
    [...orbit.branches.values()].map(x => [x.id, { list: x.recorder.list().filter(s => s.tick % 60 === 0) }])
  );
  const frame = {
    profile: orbit.branches.get('main').head.profile,
    bodies: orbit.branches.get('main').head.entities,
    branches: [...orbit.branches.values()].map(x => ({ id: x.id, name: x.name })),
  };
  let twins = createLab({ a: 'materialism.plain', b: 'dualism.epiphenomenal', role: 'explorer', seed: '1' }).lab;
  for (const action of [1, 0, 1, 1]) twins = ACTIONS.act(twins, { action }).lab;
  const lab = JSON.parse(JSON.stringify(labFile(ACTIONS.claim(twins, { claim: 'equivalent' }).lab, DATE)));
  const trial = what => {
      const q = TRIALS.find(x => x.task.kind === 'scenario.goal' && x.what === what);
      return {
        ticks: q.ticks,
        steps: trialOf(
          (q.steps ?? []).map(s => ({ tick: s.tick, command: s })),
          q.ticks
        ).steps,
      };
    },
    heat = TRIALS.find(x => x.task.kind === 'scenario.goal');
  const warm = scenarioFile(
    {
      ...draft({ ...binaryConfig(), scenario: null }),
      title: 'Удержать тепло',
      text: 'Планета у двойной звезды должна сохранить среднюю температуру. Разрешён один импульс.',
      rules: { allow: ['body.impulse'], max: 1 },
      goal: {
        ...goalArgs(heat.task.args),
        done: [{ ...heat.task.args.done[0], value: 188 }],
        hints: [
          'Измерьте среднюю температуру за пять единиц времени.',
          'Сравните её с расстоянием до пары звёзд.',
          'Ничего не трогайте: на исходной орбите средняя около 190 K.',
        ],
      },
      trials: {
        success: trial('success'),
        near: { ticks: 3000, steps: [{ tick: 10, kind: 'body.impulse', payload: { id: 'b0003', j: [0, 1.2e-5, 0] } }] },
        bypass: {
          ticks: 3000,
          steps: [
            { tick: 10, kind: 'body.impulse', payload: { id: 'b0003', j: [0, 1.2e-5, 0] } },
            { tick: 20, kind: 'body.edit', payload: { id: 'b0003', set: { climate: { north: 400, south: 400 } } } },
          ],
        },
      },
    },
    DATE
  );
  const plan = {
      world: createWorld(SCENARIOS.quantum.config()).world,
      axes: [{ name: 'quantumTime', values: [0.5, 2] }],
      seeds: 4,
      horizon: 2,
      event: 'quantum.jump',
      noise: 'common',
      metric: 'quantumJumps',
    },
    runs = createSeries(plan).series;
  runs.work();
  const spoil = (f, change) => {
    const c = JSON.parse(JSON.stringify(f));
    change(c);
    return reseal(c);
  };
  return {
    'examples/orbit.experiment.json': experiment,
    'examples/solar.universe.json': universe,
    'examples/bad-branch.experiment.json': spoil(experiment, f => {
      f.branches[1].id = 'вторая';
    }),
    'examples/bad-mass.universe.json': spoil(universe, f => {
      f.world.entities[3].m = -1;
    }),
    'examples/lastlight.universe.json': worldFile(
      run(createWorld(SCENARIOS.lastlight.config()).world, 1200).world,
      DATE
    ),
    'examples/genesis.universe.json': worldFile(run(createWorld(SCENARIOS.genesis.config()).world, 2400).world, DATE),
    'examples/splitmind.universe.json': worldFile(createWorld(SCENARIOS.splitmind.config()).world, DATE),
    'examples/multiverse.universe.json': worldFile(createWorld(SCENARIOS.multiverse.config()).world, DATE),
    'examples/twins.lab.json': lab,
    'examples/bad-rule.lab.json': spoil(lab, f => {
      f.lab.defs[0].rules = [7];
    }),
    'examples/heat.scenario.json': warm,
    'examples/bad-goal.scenario.json': spoil(warm, f => {
      f.scenario.goal.done = [];
    }),
    'examples/geometry.series.json': seriesFile(runs, DATE),
    'examples/bad-rows.series.json': spoil(seriesFile(runs, DATE), f => {
      f.rows[1].outcome = 'почти';
    }),
    'examples/geometry.series.csv': seriesCsv(runs.plan, runs.rows),
    ...Object.fromEntries(
      ['idealism', 'process', 'wormhole', 'trace', 'hidden'].map(k => [
        `examples/${k}.universe.json`,
        worldFile(run(createWorld(SCENARIOS[k].config()).world, 300).world, DATE),
      ])
    ),
    'examples/bad-net.universe.json': spoil(worldFile(createWorld(SCENARIOS.idealism.config()).world, DATE), f => {
      f.world.net.streams[0].id = 'поток';
    }),
    'examples/drag.extension.json': exampleLaw,
    'examples/kinetic.extension.json': exampleGauge,
    'examples/bad-op.extension.json': { ...exampleLaw, writes: [{ to: 'acceleration', value: ['fetch', 'v'] }] },
    'examples/fracture.thesis.json': dossierFile(exampleDossier(), DATE),
    'examples/bad-rating.thesis.json': spoil(dossierFile(exampleDossier(), DATE), f => {
      f.dossier.theses[0].truth = 0.9;
    }),
    'examples/nested.universe.json': worldFile(run(createWorld(SCENARIOS.nested.config()).world, 300).world, DATE),
    'examples/carriers.universe.json': worldFile(run(createWorld(SCENARIOS.carriers.config()).world, 300).world, DATE),
    'examples/orbit.metrics.csv': metricsCsv(frame, series),
    'examples/bad-cell.metrics.csv':
      metricsCsv({ ...frame, branches: frame.branches.map(q => ({ ...q, name: '=2+2' })) }, series)
        .split('\r\n')
        .slice(0, 3)
        .join('\r\n')
        .replaceAll("'=2+2", '=2+2') + '\r\n',
    'examples/falling.gauge.csv': '\uFEFFevent,received,value,error\r\n0,0.1,1.5,0.015\r\n0.5,0.6,,0\r\n',
    'examples/merger.observations.csv': observationsCsv({
      branch: 'main',
      instruments: merger.branches.get('main').head.instruments,
    }),
  };
}
/** Архивы — двоичные и потому отдельно: годный и с подменённым файлом. Без сжатия: оно у разных сборок Node разное. */
export async function archives() {
  const text = textOf(examples()['examples/orbit.experiment.json']),
    now = new Date(DATE),
    good = await packArchive(
      [
        { name: 'experiment.json', data: text },
        { name: 'report.md', data: '# Пример\n' },
      ],
      { title: 'Круг и эллипс', now, squeeze: false }
    ),
    bad = good.slice(),
    mark = new TextEncoder().encode('# Пример');
  const at = bad.findIndex((_, k) => mark.every((m, j) => bad[k + j] === m));
  bad[at] = 0x2a;
  return { 'examples/orbit.experiment.zip': good, 'examples/bad-sum.experiment.zip': bad };
}
export const all = () => ({ ...FILES, ...examples() });
export const textOf = v => (typeof v === 'string' ? v : JSON.stringify(v, null, 1) + '\n');
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [name, v] of Object.entries(all())) fs.writeFileSync(name, textOf(v));
  for (const [name, v] of Object.entries(await archives())) fs.writeFileSync(name, v);
  console.log(`Схемы и примеры: сборка ${ENGINE_VERSION}`);
}

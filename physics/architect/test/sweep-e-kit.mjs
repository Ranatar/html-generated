// Общий мир проверок E: в одном мире сразу механики R1–R6. Помощники намеренно не берутся из проверяемых модулей.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import Ajv from 'ajv';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run, step } from '../src/core/step.js';
import { readFile, worldFile } from '../src/io/files.js';
import { createHost } from '../src/runtime/host.js';

export const clone = o => JSON.parse(JSON.stringify(o));
const json = p => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
export const LAW = json('examples/drag.extension.json'),
  GAUGE = json('examples/kinetic.extension.json');
export const HEAT = {
  ...clone(LAW),
  id: 'heat.slow',
  title: 'Нагрев',
  writes: [{ to: 'heating', value: ['mul', '$k', 'm', ['len', 'v'], ['dot', 'v', 'v']] }],
};
export const ONE = {
  ...clone(GAUGE),
  id: 'speed.one',
  title: 'Скорость тела',
  value: ['len', 'v'],
  over: 'body',
  every: 0.05,
  error: 0.1,
  delay: 0.03,
};
export const ajv = new Ajv({ strict: false });
export const SCHEMA = Object.fromEntries(
  ['universe', 'experiment', 'scenario', 'series', 'archive', 'thesis'].map(k => [
    k,
    ajv.compile(json(`schemas/${k}.schema.json`)),
  ])
);
export const ALL = ['writing', 'optics', 'power', 'radio', 'physics', 'computing', 'flight'];
const star = (m, x = [0, 0, 0], v = [0, 0, 0], more = {}) => ({
  kind: 'star',
  name: 'Солнце',
  m,
  r: 0.03,
  x,
  v,
  ...more,
});
const planet = (name, d, a = 0, climate = {}, more = {}) => ({
  kind: 'planet',
  name,
  m: 1e-5,
  r: 0.005,
  x: [d * Math.cos(a), d * Math.sin(a), 0],
  v: [-Math.sin(a) / Math.sqrt(d), Math.cos(a) / Math.sqrt(d), 0],
  climate: { north: 288, south: 288, ...climate },
  ...more,
});

/** Полный мир: звёзды, климат, жизнь, субъекты, общества, червоточина, струна, местный закон, формы, вложенный мир, закон и приборы из файла. */
export const rich = ({ params = {}, energy = 300, ...more } = {}) => ({
  profile: 'orbital.dimensionless.v1',
  seed: 'смесь-E',
  step: { num: 1, den: 60 },
  params: {
    epsilon: 0.01,
    evolution: 'on',
    starRadius: 0.03,
    tau0: 400,
    climate: 'on',
    life: 'on',
    lambda0: 2,
    originTime: 0.1,
    society: 'on',
    nesting: 'on',
    nestActive: 2,
    nestDepth: 2,
    nestQuota: 200000,
    nestCost: 0.05,
    exotic: 'on',
    c: 20,
    orbitSurvey: 'on',
    networkReach: 5,
    ...params,
  },
  bodies: [
    star(1),
    planet('Дом', 1),
    planet('Хранилище', 1.8, 2),
    planet('Третья', 2.6, 4),
    { kind: 'body', name: 'Камень', m: 1e-4, r: 0.01, x: [3.2, 0, 0.1], v: [0, 0.5, 0] },
    ...Array.from({ length: 9 }, (_, i) => ({
      kind: 'body',
      name: `пыль ${i}`,
      tracer: true,
      m: 0,
      r: 0,
      x: [4 + 0.05 * i, 0.05 * (i % 3), 0],
      v: [0, 0.5, 0],
    })),
  ],
  instruments: [
    { kind: 'gravity', x: [5, 0, 0] },
    { kind: 'optical', body: 'b0003' },
  ],
  life: [{ body: 'b0002', water: 0.7, lines: [{ n: 40 }] }],
  minds: {
    carriers: [{ name: 'А', body: 'b0002' }, { name: 'Б', body: 'b0002' }, { name: 'В', body: 'b0003' }, { name: 'Г' }],
    links: [
      { a: 'c0001', b: 'c0002', strength: 1 },
      { a: 'c0002', b: 'c0003', strength: 0.5 },
    ],
    records: [{ carrier: 'c0001', text: 'Закат' }],
  },
  society: {
    groups: [
      { name: 'Вычислители', body: 'b0002', people: 120, energy, tech: ALL },
      { name: 'Хранители', body: 'b0003', people: 90, energy, tech: ALL, goal: 'survive' },
      { name: 'Дальние', body: 'b0004', people: 50, energy: 20, tech: ['writing', 'radio', 'power'] },
    ],
    links: [{ a: 'g0001', b: 'g0002' }],
  },
  structures: {
    gates: [{ a: { x: [-1, 0, 0], n: [0, 1, 0], r: 0.2 }, b: { x: [12, 0, 0], n: [0, 1, 0], r: 0.2 }, delay: 0.3 }],
    strings: [{ a: [8, -4, 0], b: [8, 4, 0], tension: 0.01, core: 0.1 }],
    zones: [{ x: [3, 0, 0], r: 0.5, drag: 0.1, push: [0, 0, 0.01], from: 0.1, until: 2 }],
  },
  exotic: {
    forms: [
      { kind: 'plasma', nodes: ['b0001'] },
      {
        kind: 'network',
        nodes: ['b0002', 'b0003', 'b0004'],
        links: [
          ['b0002', 'b0003'],
          ['b0003', 'b0004'],
        ],
      },
      { kind: 'swarm', nodes: Array.from({ length: 9 }, (_, i) => `b${String(6 + i).padStart(4, '0')}`) },
    ],
  },
  laws: [clone(LAW)],
  gauges: [clone(GAUGE), { def: clone(ONE), body: 'b0003' }],
  nested: {
    sims: [
      { group: 'g0001', template: 'thinkers', rate: 1 },
      { group: 'g0002', template: 'people', rate: 0.5 },
    ],
  },
  ...more,
});
export const cosmic = (domains, more = {}) => ({
  profile: 'cosmic.v1',
  seed: 'космос-E',
  params: { expansion: 'power', structure: 'on', branes: 'on', quantum: 'on', quantumTime: 0.1, quantumCopies: 20 },
  cosmos: {
    grid: { n: 6, size: 6, amplitude: 0.5, slope: 0, temperature: 300 },
    domains,
    channels:
      domains.length > 1
        ? [
            {
              from: 'd1',
              to: 'd2',
              kind: 'mass',
              mode: 'fixed',
              delay: 0.2,
              factor: 1,
              amount: 1e-4,
              every: 0.1,
              source: 'b0001',
              target: 'b0001',
            },
          ]
        : [],
  },
  ...more,
});
export const mixedCosmos = more =>
  cosmic(
    [
      { name: 'А', x: [0, 0, 0], config: rich() },
      { name: 'Б', x: [2, 0, 0], per: { num: 2, den: 1 }, config: { ...rich({ seed: 'другая' }) } },
    ],
    more
  );
export function make(config) {
  const r = createWorld(config);
  assert.ok(r.world, JSON.stringify(r.diagnostics));
  return r.world;
}
let seq = 0;
export const order = (w, kind, payload, tick = w.tick) => ({ id: `е${++seq}`, tick, seq, kind, payload });
export const act = (w, kind, payload, tick) => apply(w, [order(w, kind, payload, tick)]);
export function must(w, kind, payload, tick) {
  const r = act(w, kind, payload, tick);
  assert.ok(r.accepted.length, `${kind}: ${JSON.stringify(r.diagnostics)}`);
  return r.world;
}
export const go = (w, n) => {
  const r = run(w, n);
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  return r.world;
};
export const dirty = (o, path = '') => {
  if (typeof o === 'number')
    return Object.is(o, -0) || !Number.isFinite(o) ? `${path} = ${Object.is(o, -0) ? '−0' : o}` : null;
  if (o && typeof o === 'object')
    for (const k of Object.keys(o)) {
      const d = dirty(o[k], `${path}.${k}`);
      if (d) return d;
    }
  return null;
};
export function reload(w, schema = true) {
  const f = clone(worldFile(w)),
    r = readFile(JSON.stringify(f));
  assert.ok(r.world, `свой файл не читается: ${JSON.stringify(r.diagnostics).slice(0, 400)}`);
  assert.equal(physicalHash(r.world), physicalHash(w), 'хеш после чтения');
  if (schema === 'кроме сетки' && f.world.cosmos?.grid)
    f.world.cosmos.grid.origin ??= {
      amplitude: 0,
      length: 0,
      lump: 0,
      mass: 1,
      metal: 0,
      slope: 0,
      temperature: 0,
      width: 1,
    };
  if (schema) assert.ok(SCHEMA.universe(f), `не по схеме: ${JSON.stringify(SCHEMA.universe.errors?.slice(0, 2))}`);
  return r.world;
}
/** Файл посередине не меняет ни хеша, ни событий продолжения. */
export function sameFuture(w, n, schema) {
  let a = w,
    b = reload(w, schema);
  for (let i = 0; i < n; i++) {
    const p = step(a),
      q = step(b);
    assert.equal(physicalHash(q.world), physicalHash(p.world), `такт ${a.tick}: расхождение после файла`);
    assert.deepEqual(clone(q.events), clone(p.events), `такт ${a.tick}: события`);
    a = p.world;
    b = q.world;
    if (!p.ok) break;
  }
  return a;
}
export function host() {
  const out = [];
  let t = 0,
    req = 0;
  const h = createHost({ post: m => out.push(m), now: () => t });
  return {
    out,
    h,
    tick: (ms = 20) => {
      t += ms;
      return h.pump();
    },
    ask(type, q = {}) {
      out.length = 0;
      h.handle({ type, req: ++req, ...clone(q) });
      return out.find(m => m.type === 'reply');
    },
    frame: () => h.frame(),
  };
}
export const rng = a => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

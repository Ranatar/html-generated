// Случайные команды и случайная порча файлов R6: §9.4, §14.1, §15.3, §15.4, T33. FUZZ=40 — длиннее.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Ajv from 'ajv';
import { createWorld, physicalHash } from '../src/core/world.js';
import { apply } from '../src/core/commands.js';
import { run } from '../src/core/step.js';
import { readFile, worldFile } from '../src/io/files.js';
import { dossierFile, dossierText, readDossier, runExperiment } from '../src/io/thesis.js';
import { readPhilosynth } from '../src/io/philosynth.js';
import { carriersConfig, nestedConfig } from '../src/scenarios/nested.js';
import { clone, seal } from './spec-kit.mjs';

const text = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8'),
  json = p => JSON.parse(text(p)),
  ajv = new Ajv({ strict: false }),
  V = Object.fromEntries(
    ['universe', 'thesis', 'extension'].map(k => [k, ajv.compile(json(`schemas/${k}.schema.json`))])
  );
const rng = a => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const RUNS = Number(process.env.FUZZ ?? 8),
  one = (r, a) => a[Math.floor(r() * a.length)];
const JUNK = [
    null,
    NaN,
    Infinity,
    -0,
    -1,
    0,
    0.5,
    1e308,
    1e-320,
    '',
    'x',
    '__proto__',
    'constructor',
    [],
    {},
    [null],
    true,
    false,
    { toString: 1 },
    { id: null },
    'n0001',
    'b0001',
    'g0001',
    'y0001',
    2 ** 53,
    -1e308,
    'я'.repeat(9000),
  ],
  SAFE = JUNK.filter(v => typeof v !== 'number' || (Number.isFinite(v) && !Object.is(v, -0)));
const dirty = (o, path = '') => {
  if (typeof o === 'number')
    return Object.is(o, -0) || !Number.isFinite(o) ? `${path} = ${Object.is(o, -0) ? '−0' : o}` : null;
  if (o && typeof o === 'object')
    for (const k of Object.keys(o)) {
      const d = dirty(o[k], `${path}.${k}`);
      if (d) return d;
    }
  return null;
};
const LAW = json('examples/drag.extension.json'),
  GAUGE = json('examples/kinetic.extension.json');
const host = (p = {}) => {
  const c = nestedConfig({ energy: 300 });
  delete c.rules;
  c.society.groups.forEach(g => {
    g.energy = 300;
  });
  c.params = { ...c.params, nestActive: 2, nestDepth: 2, nestQuota: 5000, exotic: 'on', ...p };
  c.bodies.push(
    ...Array.from({ length: 9 }, (_, i) => ({
      kind: 'body',
      name: `п${i}`,
      tracer: true,
      m: 0,
      r: 0,
      x: [4 + 0.1 * i, 0.1 * (i % 3), 0],
      v: [0, 0.5, 0],
    }))
  );
  c.exotic = {
    forms: [
      { kind: 'plasma', nodes: ['b0001'] },
      { kind: 'swarm', nodes: Array.from({ length: 9 }, (_, i) => `b${String(4 + i).padStart(4, '0')}`) },
    ],
  };
  c.laws = [clone(LAW)];
  c.gauges = [clone(GAUGE)];
  return c;
};
const B = {
  b: r => `b00${String(1 + Math.floor(r() * 13)).padStart(2, '0')}`,
  n: r => `n000${1 + Math.floor(r() * 5)}`,
  y: r => `y000${1 + Math.floor(r() * 5)}`,
  g: r => `g000${1 + Math.floor(r() * 3)}`,
  x: r => `x000${1 + Math.floor(r() * 4)}`,
};
const BUILD = {
  'nest.create': r => ({
    group: B.g(r),
    template: one(r, ['pair', 'climate', 'people']),
    rate: r() * 5,
    keep: r() * 5,
  }),
  'nest.copy': r => ({ id: B.n(r), ...(r() < 0.5 ? { to: B.g(r) } : {}) }),
  'nest.restore': r => ({ copy: B.y(r) }),
  'nest.drop': r => ({ copy: B.y(r) }),
  'nest.send': r => ({ id: B.n(r), text: one(r, ['э', 'привет']) }),
  'nest.push': r => ({ id: B.n(r), body: one(r, ['b0001', 'b0002']), j: [r() * 1e-5, 0, -r() * 1e-5] }),
  'nest.pace': r => ({ id: B.n(r), rate: r() * 20 }),
  'nest.pause': r => ({ id: B.n(r), on: r() < 0.5 }),
  'nest.stop': r => ({ id: B.n(r) }),
  'form.add': r =>
    one(r, [
      { kind: 'plasma', nodes: ['b0001'], charge: r() * 9 },
      {
        kind: 'network',
        nodes: [4, 5, 6].map(i => `b000${i}`),
        links: [
          ['b0004', 'b0005'],
          ['b0005', 'b0006'],
        ],
      },
    ]),
  'form.remove': r => ({ id: B.x(r) }),
  'form.link': r => ({ id: B.x(r), a: B.b(r), b: B.b(r), on: r() < 0.5 }),
  'law.install': r => ({
    def: {
      ...clone(LAW),
      id: `l${Math.floor(r() * 9)}`,
      writes: [one(r, [LAW.writes[0], { to: 'heating', value: ['mul', '$k', 'm', ['len', 'v'], ['dot', 'v', 'v']] }])],
    },
  }),
  'law.remove': r => ({ id: one(r, [LAW.id, 'l1', 'l2']) }),
  'gauge.add': r => ({
    def: {
      ...clone(GAUGE),
      id: `g${Math.floor(r() * 9)}`,
      error: r(),
      delay: r() * 0.1,
      ...(r() < 0.5 ? { over: 'body' } : {}),
    },
    ...(r() < 0.5 ? { body: B.b(r) } : {}),
  }),
  'gauge.remove': r => ({ id: `j00${1 + Math.floor(r() * 4)}` }),
  'body.remove': r => ({ id: r() < 0.3 ? 'b0002' : B.b(r) }),
  'body.impulse': r => ({ id: B.b(r), j: [r() * 1e-7, 0, 0] }),
  'group.order': r => ({
    id: B.g(r),
    deed: one(r, ['nest', 'backup', 'speak', 'revive', null]),
    ...(r() < 0.3 ? { args: one(r, [{ to: 'g0002' }, { to: 'y0001' }, { to: 'x' }, { template: 'pair' }]) } : {}),
  }),
  'param.set': r =>
    one(r, [
      { name: 'nesting', value: one(r, ['on', 'off']) },
      { name: 'nestCost', value: r() * 30 },
      { name: 'nestPower', value: r() * 1e5 },
      { name: 'nestMemory', value: r() * 9 },
      { name: 'exotic', value: one(r, ['on', 'off']) },
      { name: 'society', value: one(r, ['on', 'on', 'off']) },
      { name: 'exoticUpkeep', value: r() * 5 },
    ]),
};
const spoil = (r, p) => {
  const q = clone(p),
    k = one(r, [...Object.keys(q), 'лишнее']);
  if (q[k] && typeof q[k] === 'object' && r() < 0.6) {
    if (Array.isArray(q[k])) q[k][0] = one(r, JUNK);
    else q[k] = spoil(r, q[k]);
  } else q[k] = one(r, JUNK);
  return q;
};
function attack(seed) {
  const r = rng(seed * 7919),
    log = [];
  let w = createWorld(host()).world,
    n = 0;
  const grants = [];
  assert.ok(w);
  for (let i = 0; i < 30; i++) {
    const kind = one(r, Object.keys(BUILD));
    let p = BUILD[kind](r);
    if (r() < 0.25) p = spoil(r, p);
    const cmd = { id: `ф${++n}`, tick: w.tick, seq: n, kind, payload: p },
      at = `${seed}, такт ${w.tick}: ${kind} ${JSON.stringify(p)?.slice(0, 200)}`,
      h = physicalHash(w);
    let q;
    try {
      q = apply(w, [cmd]);
    } catch (e) {
      assert.fail(`${at} — исключение ${e.message}`);
    }
    assert.equal(physicalHash(w), h, `${at}: исходный мир изменён`);
    if (q.accepted.length) log.push(cmd);
    else {
      assert.equal(physicalHash(q.world), h, `${at}: отказ изменил мир`);
      assert.ok(q.diagnostics[0]?.message, at);
    }
    w = q.world;
    const k = 1 + Math.floor(r() * 12);
    for (let s = 0; s < k; s++) {
      const was = new Map((w.nested?.sims ?? []).map(z => [z.id, [z.world?.tick, z.given]])),
        z = run(w, 1);
      assert.ok(
        z.world.tick === w.tick + 1,
        `${at}: шаг не сделан ${JSON.stringify(z.diagnostics[0] ?? z.world.halted)}`
      );
      w = z.world;
      for (const q1 of w.nested?.sims ?? []) {
        const b = was.get(q1.id);
        if (b && q1.world && q1.world.tick > b[0]) {
          grants.push(q1.world.tick - b[0]);
          if (w.params.nesting === 'off') assert.fail(`${at}: шаг при выключенной вложенности`);
        }
      }
    }
    const d = dirty(w);
    assert.equal(d, null, `${at} — ${d}`);
    for (const g of w.society?.groups ?? []) assert.ok(g.energy >= 0, at);
    for (const root of new Set((w.nested?.sims ?? []).map(z => z.root))) {
      const given = w.nested.sims.filter(z => z.root === root).reduce((s, z) => s + z.given, 0);
      assert.ok(given <= w.params.nestQuota + 1e-6, `${at}: выдано ${given}`);
    }
    const f = JSON.parse(JSON.stringify(worldFile(w))),
      back = readFile(JSON.stringify(f));
    assert.ok(back.world, `${at}: свой файл не читается ${JSON.stringify(back.diagnostics)}`);
    assert.equal(physicalHash(back.world), physicalHash(w), at);
    if (i % 5 === 0) {
      assert.ok(V.universe(f), `${at}: не по схеме ${JSON.stringify(V.universe.errors?.slice(0, 2))}`);
      w = back.world;
    }
  }
  let z = createWorld(host()).world;
  for (const c of log) {
    if (c.tick > z.tick) z = run(z, c.tick - z.tick).world;
    z = apply(z, [clone(c)]).world;
  }
  z = run(z, w.tick - z.tick).world;
  assert.equal(physicalHash(z), physicalHash(w), `${seed}: повтор разошёлся`);
  return { taken: log.length, steps: grants.length };
}
test('T33 случайные команды R6: без исключений, отказ без следа, файл читается и по схеме, повтор тот же, квота цела', () => {
  const fails = [];
  let taken = 0,
    steps = 0;
  for (let s = 1; s <= RUNS; s++)
    try {
      const q = attack(s);
      taken += q.taken;
      steps += q.steps;
    } catch (e) {
      fails.push(e.message.split('\n')[0]);
    }
  assert.deepEqual(fails, []);
  assert.ok(taken > RUNS * 6 && steps > RUNS * 5, `опыт пуст: ${taken}, ${steps}`);
});

// ---------- порча файлов ----------
const places = (o, out = [], path = []) => {
  if (o && typeof o === 'object')
    for (const k of Object.keys(o)) {
      out.push([...path, k]);
      places(o[k], out, [...path, k]);
    }
  return out;
};
const setAt = (o, path, f) => {
  let q = o;
  for (const k of path.slice(0, -1)) q = q[k];
  f(q, path.at(-1));
};
function mutate(r, o, roots) {
  const root = one(
      r,
      roots.filter(k => k.reduce((q, i) => q?.[i], o) !== undefined)
    ),
    base = root.reduce((q, i) => q[i], o),
    all = places(base).filter(q => {
      const at = [...root, ...q],
        i = at.indexOf('world', 1);
      return i < 0 || i === at.length - 1 || at[i + 1] === 'outer';
    }),
    p = [...root, ...(all.length ? one(r, all) : [])];
  let how = '';
  setAt(o, p, (q, k) => {
    const x = r();
    if (x < 0.55) {
      q[k] = clone(one(r, SAFE));
      how = `= ${JSON.stringify(q[k]).slice(0, 40)}`;
    } else if (x < 0.7) {
      if (Array.isArray(q)) q.splice(Number(k), 1);
      else delete q[k];
      how = 'удалено';
    } else if (x < 0.8 && Array.isArray(q)) {
      q.push(clone(q[k]));
      how = 'повтор';
    } else if (x < 0.9 && typeof q[k] === 'number') {
      q[k] = one(r, [q[k] + 1, -q[k] - 1, q[k] * 1e9, q[k] + 0.5]);
      how = `= ${q[k]}`;
    } else if (q[k] && typeof q[k] === 'object' && !Array.isArray(q[k])) {
      Object.defineProperty(q[k], one(r, ['__proto__', 'constructor', 'лишнее']), {
        value: one(r, [1, {}]),
        enumerable: true,
        configurable: true,
      });
      how = 'чужое поле';
    } else {
      q[k] = one(r, SAFE);
      how = 'мусор';
    }
  });
  return `${p.join('.')} ${how}`;
}
const rich = () => {
  let w = createWorld(host({ nestQuota: 1e6 })).world,
    n = 0;
  const put = (kind, payload) => {
    const q = apply(w, [{ id: `п${++n}`, tick: w.tick, seq: n, kind, payload }]);
    assert.ok(q.accepted.length, JSON.stringify(q.diagnostics));
    w = q.world;
  };
  w = run(w, 30).world;
  put('nest.copy', { id: 'n0001' });
  put('nest.copy', { id: 'n0001', to: 'g0002' });
  put('nest.send', { id: 'n0001', text: 'письмо' });
  put('nest.push', { id: 'n0001', body: 'b0002', j: [0, 0, 1e-7] });
  w = run(w, 60).world;
  put('nest.send', { id: 'n0001', text: 'ещё' });
  put('nest.push', { id: 'n0001', body: 'b0002', j: [0, 0, 1e-7] });
  put('nest.copy', { id: 'n0001', to: 'g0002' });
  return w;
};
test('§14.1 порча полей nested, outer, exotic, laws, gauges: чтение не бросает исключений, принятое — по схеме и живёт дальше', () => {
  const src = JSON.parse(JSON.stringify(worldFile(rich()))),
    r = rng(20270102),
    fails = [],
    seen = new Set(),
    tally = { taken: 0, refused: 0 },
    roots = [
      ['world', 'nested'],
      ['world', 'nested', 'sims'],
      ['world', 'nested', 'sims', 0, 'world', 'outer'],
      ['world', 'nested', 'copies'],
      ['world', 'exotic'],
      ['world', 'laws'],
      ['world', 'gauges'],
    ];
  assert.ok(readFile(JSON.stringify(src)).world);
  const flag = (kind, what) => {
    const key = kind + what.replace(/\d+/g, '#').replace(/=.*/, '');
    if (!seen.has(key)) {
      seen.add(key);
      fails.push(`${kind}: ${what}`);
    }
  };
  for (let i = 0; i < RUNS * 70; i++) {
    const f = clone(src),
      what = mutate(r, f, roots);
    let w = null;
    try {
      let q = readFile(JSON.stringify(seal(f)));
      if (!q.world && q.diagnostics?.some(d => /worldHash|world\.hash|Hash/.test(`${d.path} ${d.code}`))) {
        try {
          f.worldHash = physicalHash(f.world);
          q = readFile(JSON.stringify(seal(f)));
        } catch {
          /* состояние не хешируется */
        }
      }
      if (!q.world) {
        tally.refused++;
        if (!q.diagnostics?.[0]?.message) flag('отказ без причины', what);
        continue;
      }
      if (q.kind === 'snapshot') continue;
      w = q.world;
      tally.taken++;
    } catch (e) {
      flag('исключение при чтении', `${what} — ${e.message}`);
      continue;
    }
    const g = JSON.parse(JSON.stringify(seal(f)));
    /* лишнее поле самого мира checkWorld терпит с R4 и на верхнем уровне — здесь не считаем */ if (
      !/\.world чужое поле$/.test(what) &&
      !V.universe(g)
    )
      flag('принято не по схеме', `${what} — ${V.universe.errors[0].instancePath} ${V.universe.errors[0].message}`);
    if (tally.taken % 2) continue;
    try {
      const z = run(w, 12),
        d = dirty(z.world);
      if (d) flag('грязное число', `${what} — ${d}`);
      const back = readFile(JSON.stringify(worldFile(z.world)));
      if (!back.world) flag('после шага не читается', `${what} — ${JSON.stringify(back.diagnostics?.[0])}`);
    } catch (e) {
      flag('исключение при шаге', `${what} — ${e.message}`);
    }
  }
  assert.ok(tally.taken > RUNS * 2 && tally.refused > RUNS * 20, JSON.stringify(tally));
  assert.deepEqual(fails, [], JSON.stringify(tally));
  assert.equal({}.лишнее, undefined);
});
test('§14.1 порча досье: чтение не бросает исключений, принятое — по схеме, печатается и считается', () => {
  const src = json('examples/fracture.thesis.json'),
    r = rng(77),
    fails = [],
    seen = new Set();
  let taken = 0;
  for (let i = 0; i < RUNS * 250; i++) {
    const f = clone(src),
      what = mutate(r, f, [
        ['dossier'],
        ['dossier', 'theses'],
        ['dossier', 'rules'],
        ['dossier', 'experiments'],
        ['dossier', 'equivalences'],
      ]),
      flag = (k, m) => {
        const key = k + what.replace(/\d+/g, '#').replace(/=.*/, '');
        if (!seen.has(key)) {
          seen.add(key);
          fails.push(`${k}: ${what} — ${m}`);
        }
      };
    try {
      const g = seal(f),
        q = readDossier(JSON.parse(JSON.stringify(g)));
      if (!q.dossier) {
        assert.ok(q.diagnostics[0].message);
        continue;
      }
      taken++;
      if (!V.thesis(JSON.parse(JSON.stringify(g))))
        flag('принято не по схеме', `${V.thesis.errors[0].instancePath} ${V.thesis.errors[0].message}`);
      dossierText(q.dossier);
      assert.ok(readDossier(JSON.parse(JSON.stringify(dossierFile(q.dossier)))).dossier);
      if (taken % 25 === 0) {
        const t = q.dossier.theses[0];
        if (t?.forms[0]) runExperiment(q.dossier, t.id, t.forms[0].id, 2e5);
      }
    } catch (e) {
      flag('исключение', e.message);
    }
  }
  assert.ok(taken > RUNS * 3, `принято ${taken}`);
  assert.deepEqual(fails, []);
});
test('§15.3 случайные выражения: принятое — по схеме; прибор и закон по нему не вносят NaN', () => {
  const r = rng(5),
    OPS = [
      'sum',
      'add',
      'sub',
      'neg',
      'mul',
      'div',
      'dot',
      'cross',
      'len',
      'vec',
      'abs',
      'min',
      'max',
      'sqrt',
      'pow',
      'exp',
      'ln',
      'sin',
      'cos',
      'tanh',
      'lt',
      'gt',
      'and',
      'or',
      'not',
      'if',
    ],
    leaf = () =>
      one(r, [
        'm',
        'r',
        'x',
        'v',
        't',
        'h',
        'G',
        'other.m',
        'other.x',
        0,
        1,
        -2,
        1e300,
        0.5,
        { value: 1, unit: 'L' },
        '$k',
        '__proto__',
        null,
      ]),
    tree = n =>
      n <= 0 || r() < 0.3
        ? leaf()
        : [one(r, OPS), ...Array.from({ length: 1 + Math.floor(r() * 3) }, () => tree(n - 1))],
    base = nestedConfig(),
    bodies = base.bodies.slice(0, 2);
  let taken = 0;
  const fails = [];
  for (let i = 0; i < RUNS * 1200; i++) {
    const v = tree(3),
      law = r() < 0.5,
      def = law
        ? {
            ...clone(LAW),
            writes: [
              {
                to: one(r, ['acceleration', 'heating']),
                value: r() < 0.5 ? ['mul', 0, { value: 1, unit: 'L/T²' }, v] : v,
              },
            ],
          }
        : { ...clone(GAUGE), every: 0.01, delay: 0, value: v };
    try {
      const q = createWorld({ profile: base.profile, seed: 'в', params: {}, bodies, [law ? 'laws' : 'gauges']: [def] });
      if (!q.world) continue;
      taken++;
      if (!V.extension(def)) fails.push(`не по схеме: ${JSON.stringify(v)}`);
      const z = run(q.world, 6).world,
        d = dirty(z);
      if (d) fails.push(`${d}: ${JSON.stringify(v)}`);
      const b = readFile(JSON.stringify(worldFile(z)));
      if (!b.world) fails.push(`файл: ${JSON.stringify(v)} ${JSON.stringify(b.diagnostics[0])}`);
    } catch (e) {
      fails.push(`${e.message}: ${JSON.stringify(v)}`);
    }
  }
  assert.ok(taken > RUNS * 20, `принято ${taken}`);
  assert.deepEqual(fails.slice(0, 12), []);
});
test('§14.3 порча файла Philosynth: чтение не бросает исключений', () => {
  const html = text('test/fixtures/philosynth-v2.html'),
    m = html.match(/(id="philosynth-state"[^>]*>)([\s\S]*?)(<\/script>)/),
    state = JSON.parse(m[2]),
    r = rng(9),
    fails = new Set();
  for (let i = 0; i < RUNS * 12; i++) {
    const s = clone({ s: state });
    const what = mutate(r, s, [['s']]);
    try {
      const q = readPhilosynth(html.replace(m[0], () => m[1] + JSON.stringify(s.s).replaceAll('<', '\\u003c') + m[3]));
      assert.ok(q.document || q.diagnostics?.[0]?.message);
      if (q.document) {
        const d = JSON.parse(JSON.stringify(q.document.source));
        assert.equal(typeof d.revision, 'string');
      }
    } catch (e) {
      fails.add(`${what.replace(/=.*/, '')} — ${e.message.split('\n')[0]}`);
    }
  }
  assert.deepEqual([...fails], []);
});

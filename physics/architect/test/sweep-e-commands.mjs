// Случайные команды всех выпусков R1–R6 для мира с телами и для космоса. Строятся по текущему миру, чтобы большинство принималось.
import { PARAMS, PROFILES } from '../src/laws/params.js';
import { clone, GAUGE, HEAT, LAW, ONE } from './sweep-e-kit.mjs';

export const tools = r => {
  const t = {
    r,
    one: a => a[Math.floor(r() * a.length)],
    num: (lo, hi) => lo + r() * (hi - lo),
    int: (lo, hi) => Math.floor(lo + r() * (hi - lo + 1)),
    yes: (p = 0.5) => r() < p,
  };
  t.vec = s => [t.num(-s, s), t.num(-s, s), t.num(-s, s)];
  return t;
};
const ids = (list, spare) => (list?.length ? list.map(q => q.id) : [spare]);
const B = w => ids(w.entities, 'b0001'),
  P = w =>
    ids(
      w.entities.filter(b => b.climate),
      'b0002'
    ),
  G = w => ids(w.society?.groups, 'g0001'),
  C = w => ids(w.minds?.carriers, 'c0001'),
  S = w => ids(w.minds?.subjects, 's0001'),
  N = w =>
    ids(
      w.nested?.sims.filter(q => q.world),
      'n0001'
    ),
  Y = w => ids(w.nested?.copies, 'y0001'),
  X = w => ids(w.exotic?.list, 'x0001'),
  H = w => ids(w.structures?.gates, 'h001'),
  J = w => ids(w.gauges, 'j001'),
  L = w => ids(w.structures?.strings, 'l001'),
  Z = w => ids(w.structures?.zones, 'z001');
const some = (t, w) => t.one(w.entities);
const mouth = t => ({ x: t.vec(4), n: t.vec(1), r: t.num(0.1, 1) });
/** Ворота прямо на пути выбранного тела: иначе в них никто не влетит. */
const trap = (t, w) => {
  const b = some(t, w),
    s = Math.hypot(...b.v) || 1,
    n = b.v.map(c => -c / s || 0),
    x = b.x.map((c, i) => c + b.v[i] * 0.03);
  return {
    a: { x, n: s === 1 && !b.v.some(Boolean) ? [0, 0, 1] : n, r: 0.2 },
    b: { x: t.vec(6), n: t.vec(1), r: 0.3 },
    delay: t.one([0, 0.05, 0.4]),
    loss: t.one(['return', 'lose', 'hold']),
    cooldown: t.num(0, 0.3),
  };
};
export const DEEDS = [
  'shelter',
  'migrate',
  'warn',
  'publish',
  'learn',
  'repeat',
  'observe',
  'model',
  'probe',
  'trade',
  'change',
  'nest',
  'backup',
  'speak',
  'revive',
  'rest',
  null,
];
const param = (t, w) => {
  const name = t.one(
      PROFILES[w.profile].params.filter(k => !['method', 'theta', 'contact', 'G', 'paradigm'].includes(k))
    ),
    q = PARAMS[name];
  return {
    name,
    value: q.values
      ? t.one(Object.keys(q.values))
      : t.yes(0.4)
        ? q.def
        : q.int
          ? t.int(q.min, Math.min(q.max, q.min + 20))
          : t.num(q.min, Math.min(q.max, q.min + 3)),
  };
};
export const BUILD = {
  'body.add': t =>
    t.yes(0.3)
      ? { kind: 'planet', m: 1e-5, r: 0.005, x: t.vec(3), v: t.vec(1), climate: { north: 288, south: 288 } }
      : {
          kind: t.one(['body', 'star', 'neutronstar', 'blackhole', 'cloud']),
          m: t.num(0.5, 12),
          r: 0.01,
          x: t.vec(6),
          v: t.vec(0.4),
        },
  'body.remove': (t, w) => ({ id: t.one(B(w)) }),
  'body.impulse': (t, w) => {
    const b = some(t, w);
    return { id: b.id, j: t.vec((b.m || 1) * 0.3) };
  },
  'body.edit': (t, w) => ({
    id: t.one(B(w)),
    set: t.one([
      { name: 'иное' },
      { v: t.vec(1) },
      { x: t.vec(4) },
      { m: t.num(0.01, 20) },
      { kind: t.one(['body', 'star', 'planet']) },
    ]),
  }),
  // столкнуть: поставить одно тело на встречный курс с другим
  crash: (t, w) => {
    const a = some(t, w),
      b = some(t, w),
      d = (a.r ?? 0) + (b.r ?? 0) + 0.02;
    return {
      kind: 'body.edit',
      payload: { id: b.id, set: { x: [a.x[0] + d, a.x[1], a.x[2]], v: [a.v[0] - 2, a.v[1], a.v[2]] } },
    };
  },
  'param.set': param,
  'instrument.add': (t, w) =>
    t.yes() ? { kind: t.one(['gravity', 'optical']), body: t.one(B(w)) } : { kind: 'gravity', x: t.vec(3) },
  'instrument.remove': (t, w) => ({ id: t.one(ids(w.instruments, 'i001')) }),
  'task.start': (t, w) =>
    t.one([
      { kind: 'orbit.circular', args: { primary: 'b0001', secondary: 'b0002' } },
      { kind: 'life.genesis', args: { body: t.one(P(w)), window: 1 } },
      { kind: 'star.supernova', args: { star: 'b0001' } },
      { kind: 'society.question', args: { group: t.one(G(w)), deadline: 1 } },
      { kind: 'mind.ship', args: { subject: t.one(S(w)) } },
    ]),
  'task.cancel': () => ({}),
  'life.implant': (t, w) => ({
    body: t.one(P(w)),
    n: t.int(1, 60),
    ...(t.yes() ? { traits: { guild: t.one(['producer', 'decomposer', 'consumer', 'parasite']) } } : {}),
  }),
  'habitat.set': (t, w) => ({
    body: t.one(P(w)),
    set: t.one([{ material: t.num(0, 500) }, { waste: t.num(0, 3) }, { made: t.num(-0.3, 0.3) }]),
  }),
  'mind.add': (t, w) => (t.yes() ? { body: t.one(B(w)) } : {}),
  'mind.link': (t, w) => ({ a: t.one(C(w)), b: t.one(C(w)), strength: t.one([0, 0.45, 1]) }),
  'mind.record': (t, w) => ({ carrier: t.one(C(w)), text: 'запись' }),
  'mind.replace': (t, w) => ({ carrier: t.one(C(w)), ...(t.yes() ? { body: t.one(B(w)) } : {}) }),
  'mind.copy': (t, w) => ({ subject: t.one(S(w)) }),
  'mind.pause': (t, w) => ({ subject: t.one(S(w)), on: t.yes() }),
  'mind.remove': (t, w) => ({ carrier: t.one(C(w)) }),
  'group.add': (t, w) => ({
    body: t.one(P(w)),
    people: t.int(1, 300),
    energy: t.num(0, 200),
    tech: t.one([[], ['writing', 'power', 'optics', 'radio', 'physics', 'computing', 'flight']]),
  }),
  'group.edit': (t, w) => ({
    id: t.one(G(w)),
    set: t.one([
      { energy: t.num(0, 300) },
      { people: t.int(1, 400) },
      { goal: t.one(['survive', 'know', 'spread']) },
      { tech: [] },
      { tech: ['writing', 'power', 'optics', 'radio', 'physics', 'computing', 'flight'] },
    ]),
  }),
  'group.remove': (t, w) => ({ id: t.one(G(w)) }),
  'group.link': (t, w) => ({ a: t.one(G(w)), b: t.one(G(w)), on: t.yes(0.7) }),
  'archive.lose': (t, w) => ({ id: t.one(G(w)) }),
  'group.order': (t, w) => {
    const deed = t.one(DEEDS);
    return {
      id: t.one(G(w)),
      deed,
      args: ['probe', 'migrate'].includes(deed)
        ? { to: t.one(P(w)), ...(t.yes() ? { cargo: t.one(['records', 'life']) } : {}) }
        : ['trade', 'backup'].includes(deed)
          ? { to: t.one(G(w)) }
          : deed === 'learn'
            ? { tech: t.one(['writing', 'optics', 'computing']) }
            : {},
    };
  },
  'gate.add': trap,
  'gate.edit': (t, w) => ({
    id: t.one(H(w)),
    set: t.one([
      { loss: t.one(['return', 'lose', 'hold']) },
      { delay: t.num(0, 1) },
      { capacity: t.one([0, 1e6]) },
      { a: mouth(t) },
    ]),
  }),
  'gate.cut': (t, w) => ({ id: t.one(H(w)), end: t.one(['a', 'b']) }),
  'gate.restore': (t, w) => ({ id: t.one(H(w)), end: t.one(['a', 'b']) }),
  'gate.remove': (t, w) => ({ id: t.one(H(w)) }),
  'string.add': t => ({
    a: t.vec(5),
    b: t.vec(5),
    tension: t.num(0, 0.05),
    core: 0.2,
    mode: t.one(['active', 'decor']),
  }),
  'string.edit': (t, w) => ({
    id: t.one(L(w)),
    set: t.one([{ tension: t.num(0, 0.05) }, { mode: t.one(['active', 'decor']) }, { a: t.vec(5) }]),
  }),
  'string.remove': (t, w) => ({ id: t.one(L(w)) }),
  'zone.add': t => ({ x: t.vec(2), r: t.num(0.1, 2), drag: t.num(0, 2), push: t.vec(0.3), until: null }),
  'zone.edit': (t, w) => ({ id: t.one(Z(w)), set: { drag: t.num(0.1, 1) } }),
  'zone.remove': (t, w) => ({ id: t.one(Z(w)) }),
  'form.add': (t, w) =>
    t.one([
      {
        kind: 'plasma',
        nodes: [
          t.one(
            ids(
              w.entities.filter(b => ['star', 'cloud'].includes(b.kind)),
              'b0001'
            )
          ),
        ],
        charge: t.num(0, 9),
      },
      { kind: 'network', nodes: [...new Set([t.one(P(w)), t.one(P(w)), t.one(P(w))])].sort(), links: [] },
    ]),
  'form.remove': (t, w) => ({ id: t.one(X(w)) }),
  'form.link': (t, w) => ({ id: t.one(X(w)), a: t.one(B(w)), b: t.one(B(w)), on: t.yes() }),
  'gauge.add': (t, w) =>
    t.yes() ? { def: { ...clone(GAUGE), delay: t.num(0, 0.2) } } : { def: clone(ONE), body: t.one(B(w)) },
  'gauge.remove': (t, w) => ({ id: t.one(J(w)) }),
  'law.install': t => ({ def: { ...clone(t.one([LAW, HEAT])), version: t.int(1, 5) } }),
  'law.remove': (t, w) => ({ id: t.one(ids(w.laws, 'heat.slow')) }),
  'nest.create': (t, w) => ({
    group: t.one(G(w)),
    ...(t.yes(0.8)
      ? { template: t.one(['pair', 'climate', 'people', 'thinkers']) }
      : {
          config: {
            profile: 'orbital.dimensionless.v1',
            params: { climate: 'on', life: 'on' },
            bodies: [
              { kind: 'star', m: 1, r: 0.02, x: [0, 0, 0], v: [0, 0, 0] },
              { kind: 'planet', m: 1e-5, r: 0.004, x: [1, 0, 0], v: [0, 1, 0], climate: {} },
            ],
            life: [{ body: 'b0002', lines: [{ n: 9 }] }],
            laws: [clone(LAW)],
            structures: {
              gates: [{ a: { x: [0, 1, 0], n: [1, 0, 0], r: 0.3 }, b: { x: [0, 9, 0], n: [1, 0, 0], r: 0.3 } }],
            },
          },
        }),
    rate: t.num(0, 3),
    keep: t.num(0, 20),
  }),
  'nest.copy': (t, w) => ({ id: t.one(N(w)), ...(t.yes() ? { to: t.one(G(w)) } : {}) }),
  'nest.restore': (t, w) => ({ copy: t.one(Y(w)) }),
  'nest.drop': (t, w) => ({ copy: t.one(Y(w)) }),
  'nest.send': (t, w) => ({ id: t.one(N(w)), text: 'привет' }),
  'nest.push': (t, w) => ({ id: t.one(N(w)), body: t.one(['b0001', 'b0002']), j: t.vec(1e-5) }),
  'nest.pace': (t, w) => ({ id: t.one(N(w)), rate: t.num(0, 5) }),
  'nest.pause': (t, w) => ({ id: t.one(N(w)), on: t.yes() }),
  'nest.stop': (t, w) => ({ id: t.one(N(w)) }),
};
const RARE = new Set(['body.remove', 'group.remove', 'mind.remove', 'nest.stop', 'body.add', 'crash', 'param.set']);
export const COSMIC = {
  'domain.add': t => ({
    name: 'Новая',
    x: t.vec(3),
    config: {
      profile: 'orbital.dimensionless.v1',
      seed: 'н',
      params: { epsilon: 0.01 },
      bodies: [{ kind: 'star', m: 1, r: 0.02, x: [0, 0, 0], v: [0, 0, 0] }],
    },
  }),
  'domain.remove': (t, w) => ({ id: t.one(ids(w.cosmos.domains, 'd1')) }),
  'channel.add': (t, w) => ({
    from: t.one(ids(w.cosmos.domains, 'd1')),
    to: t.one(ids(w.cosmos.domains, 'd2')),
    kind: t.one(['mass', 'signal']),
    mode: t.one(['light', 'fixed']),
    delay: t.num(0, 0.5),
    factor: 1,
  }),
  'channel.remove': (t, w) => ({ id: t.one(ids(w.cosmos.channels, 'k1')) }),
  'channel.send': (t, w) => ({ channel: t.one(ids(w.cosmos.channels, 'k1')), amount: t.num(0, 0.01) }),
  'grid.disturb': t => ({ amplitude: t.num(0, 1), length: t.num(0, 3) }),
  'brane.edit': t => t.one([{ gap: t.num(0.1, 2) }, { speed: t.num(-1, 1) }]),
  'quantum.edit': t => {
    const a = t.r();
    return {
      matrix: [[a, 1 - a, 0], [0, a, 1 - a], [1 - a, 0, a]],
    };
  },
  'param.set': param,
};
export function one(t, w, kinds = Object.keys(BUILD)) {
  let kind = t.one(kinds);
  if (RARE.has(kind) && t.yes(0.6)) kind = t.one(kinds);
  const p = BUILD[kind](t, w);
  return kind === 'crash' ? p : { kind, payload: p };
}
/** Команда любому миру: пакет, внутрь области, обычная. */
export function command(t, w, kinds) {
  if (w.cosmos) {
    const d = w.cosmos.domains.length && t.yes(0.75) ? t.one(w.cosmos.domains) : null;
    if (!d) {
      const kind = t.one(Object.keys(COSMIC));
      return { kind, payload: COSMIC[kind](t, w) };
    }
    return d.world.entities.length
      ? { kind: 'domain.command', payload: { domain: d.id, command: command(t, d.world, kinds) } }
      : { kind: 'domain.remove', payload: { id: d.id } };
  }
  if (!w.entities.length) return { kind: 'body.add', payload: BUILD['body.add'](t, w) };
  return t.yes(0.2)
    ? { kind: 'batch', payload: { commands: Array.from({ length: t.int(1, 3) }, () => one(t, w, kinds)) } }
    : one(t, w, kinds);
}

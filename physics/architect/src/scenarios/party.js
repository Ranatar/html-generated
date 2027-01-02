// Начальные миры для ролей и событийных моделей (§8.3, 11.1, 11.4).
import { circularSpeed } from '../systems/orbit.js';

const ORBITAL = 'orbital.dimensionless.v1',
  NET = 'event.network.v1',
  id = (k, i) => k + String(i).padStart(4, '0'),
  list = (n, f) => Array.from({ length: n }, (_, i) => f(i));

/** Где было тело за время T до того, как оказалось в x со скоростью v, в поле неподвижной единичной массы. */
function rewind(x0, v0, T, n = 20000) {
  let x = [...x0],
    v = v0.map(c => -c);
  const h = T / n,
    pull = p => {
      const r = Math.hypot(...p);
      return p.map(c => -c / r ** 3);
    };
  let a = pull(x);
  for (let i = 0; i < n; i++) {
    v = v.map((c, k) => c + (a[k] * h) / 2);
    x = x.map((c, k) => c + v[k] * h);
    a = pull(x);
    v = v.map((c, k) => c + (a[k] * h) / 2);
  }
  return { x, v: v.map(c => -c) };
}
/** «След вмешательства»: камень тяжелее колонии приходит в ту же точку в момент meet. Первую единицу времени обсерватория копит записи. */
export const traceConfig = ({ role = 'demiurge', meet = 5, seed = 'trace-0001' } = {}) => {
  const c = Math.cos(meet),
    s = Math.sin(meet),
    out = 0.45,
    along = 0.75,
    up = 0.35,
    rock = rewind([c, s, 0], [out * c - along * s, out * s + along * c, up], meet);
  return {
    profile: ORBITAL,
    seed,
    scenario: 'trace',
    role,
    rules: { allow: null, max: null, after: 1 },
    params: { climate: 'on', society: 'on', orbitSurvey: 'on', instrumentNoise: 0.01, c: 200 },
    bodies: [
      { kind: 'star', name: 'Солнце', m: 1, r: 0.03, x: [0, 0, 0], v: [0, 0, 0] },
      {
        kind: 'planet',
        name: 'Колония',
        m: 1e-5,
        r: 0.008,
        x: [1, 0, 0],
        v: [0, 1, 0],
        climate: { north: 288, south: 288 },
      },
      { kind: 'body', name: 'Камень', m: 4e-5, r: 0.008, ...rock },
      {
        kind: 'planet',
        name: 'Сосед',
        m: 1e-5,
        r: 0.005,
        x: [-2.2, 0, 0],
        v: [0, -circularSpeed(1, 1, 2.2), 0],
        climate: { north: 200, south: 200 },
      },
    ],
    society: {
      groups: [
        {
          name: 'Обсерватория',
          body: 'b0002',
          people: 300,
          energy: 40,
          tech: ['writing', 'optics', 'power', 'radio', 'physics'],
        },
      ],
    },
  };
};

/** Мир с тёмным телом: исследователь видит только светило и свои пробы. */
export const hiddenConfig = ({ m = 0.3, seed = 'hidden-0001' } = {}) => {
  const d = 3,
    v = circularSpeed(1, 1 + m, d),
    M = 1 + m;
  return {
    profile: ORBITAL,
    seed,
    scenario: 'hidden',
    role: 'researcher',
    bodies: [
      { kind: 'star', name: 'Светило', m: 1, r: 0.03, x: [(-d * m) / M, 0, 0], v: [0, (-v * m) / M, 0] },
      { kind: 'body', name: 'Тёмное тело', m, r: 0.02, x: [d / M, 0, 0], v: [0, v / M, 0] },
    ],
    study: { hidden: ['b0002'], noise: 0.005, every: 12, probes: 6, tries: 3, span: 3 },
  };
};

/** Взгляд изнутри: солнце начинает меняться, сосед ждёт вестей. */
export const innerConfig = ({ fuelTime = 3, seed = 'inner-0001' } = {}) => ({
  profile: ORBITAL,
  seed,
  scenario: 'inner',
  role: 'inner',
  group: 'g0001',
  params: { evolution: 'on', climate: 'on', society: 'on', tau0: 400, starRadius: 0.01, c: 50, instrumentNoise: 0.05 },
  bodies: [
    { kind: 'star', name: 'Солнце', m: 1.5, x: [0, 0, 0], v: [0, 0, 0], star: { fuel: (1.5 ** 3 / 400) * fuelTime } },
    {
      kind: 'planet',
      name: 'Наблюдатели',
      m: 1e-5,
      r: 0.005,
      x: [1.837, 0, 0],
      v: [0, circularSpeed(1, 1.5, 1.837), 0],
      climate: { north: 288, south: 288 },
    },
    {
      kind: 'planet',
      name: 'Дальние',
      m: 1e-5,
      r: 0.005,
      x: [-2.6, 0, 0],
      v: [0, -circularSpeed(1, 1.5, 2.6), 0],
      climate: { north: 270, south: 270 },
    },
  ],
  society: {
    groups: [
      { name: 'Астрономы', body: 'b0002', people: 200, energy: 30, tech: ['writing', 'power', 'radio'] },
      {
        name: 'Дальнее поселение',
        body: 'b0003',
        people: 120,
        energy: 20,
        goal: 'survive',
        tech: ['writing', 'power', 'radio'],
      },
    ],
    links: [{ a: 'g0001', b: 'g0002' }],
  },
});

// ---------- событийные миры ----------
const net = (paradigm, params, config, seed) => ({
  profile: NET,
  seed: seed ?? `${paradigm}-0001`,
  scenario: paradigm,
  params: { paradigm, ...params },
  net: config,
});
/** Два сообщества с несовместимыми записями; link — встречаются ли они. */
export const idealismConfig = ({ meeting = 'conflict', link = true, ...params } = {}) =>
  net(
    'idealism',
    { meeting, quorum: 3, ...params },
    {
      features: ['Гора есть', 'Река есть'],
      nodes: [
        ...list(4, i => ({ name: `Житель долины ${i + 1}`, community: 'Долина', view: { f1: 1, f2: 1 } })),
        ...list(4, i => ({ name: `Житель побережья ${i + 1}`, community: 'Побережье', view: { f1: 0, f2: 1 } })),
      ],
      links: link ? [{ a: 'Долина', b: 'Побережье' }] : [],
    }
  );
/** Десять элементов: две группы и слабый мост между ними. */
export const panpsychismConfig = ({ bridge = 0, ...params } = {}) =>
  net('panpsychism', params, {
    nodes: list(10, i => ({
      name: `Элемент ${i + 1}`,
      x: [(i % 5) * 0.9 + (i < 5 ? 0 : 5), i % 2],
      inner: i < 5 ? 0.2 : 0.8,
    })),
    links: [
      ...[1, 2, 3, 4, 6, 7, 8, 9].map(i => ({ a: id('c', i), b: id('c', i + 1), ab: 0.9, ba: 0.9 })),
      { a: 'c0005', b: 'c0006', ab: bridge, ba: bridge },
    ],
  });
export const processConfig = (params = {}) =>
  net(
    'process',
    { turnover: 0.25, ...params },
    {
      nodes: [
        { name: 'Корабль', parts: ['киль', 'мачта', 'парус', 'руль', 'борт', 'палуба'] },
        { name: 'Верфь', parts: ['док', 'мастер', 'чертёж'] },
      ],
      links: [{ a: 'n0001', b: 'n0002' }],
    }
  );
/** Одни и те же узлы: цепочка, звезда или кольцо. */
export const informationConfig = ({ shape = 'chain', ...params } = {}) => {
  const pairs =
    shape === 'star'
      ? list(7, i => [1, i + 2])
      : [...list(7, i => [i + 1, i + 2]), ...(shape === 'ring' ? [[8, 1]] : [])];
  return net('information', params, {
    nodes: list(8, i => ({
      name: `Узел ${i + 1}`,
      bits: i % 3 ? '0000' : '1010',
      rule: shape === 'ring' ? 'xor' : 'hold',
    })),
    links: pairs.map(([a, b]) => ({ a: id('n', a), b: id('n', b), delay: 1, capacity: 2 })),
  });
};
export const emergentismConfig = ({ feedback = 0, ...params } = {}) =>
  net(
    'emergentism',
    { feedback, exchangeRate: 0.4, ...params },
    {
      nodes: list(12, i => ({ name: `Носитель ${i + 1}` })),
      links: list(12, i => list(12, j => [i, j]))
        .flat()
        .filter(([i, j]) => i < j && i < 6 === j < 6)
        .concat([[5, 6]])
        .map(([i, j]) => ({ a: id('n', i + 1), b: id('n', j + 1) })),
    }
  );
export const holographyConfig = (params = {}) =>
  net('holography', params, { width: 6, height: 6, marks: [7, 14, 22, 27] });
export const twolevelConfig = ({ hbar = 1, ...params } = {}) =>
  net(
    'twolevel',
    { hbar, ...params },
    {
      nodes: [
        { name: 'Система A', gap: 1 },
        { name: 'Система B', gap: 2 },
      ],
    }
  );
/** Тупик между агентом и целью: короткий прогноз ведёт в него, длинный обходит. */
export const agentConfig = ({ planHorizon = 2, ...params } = {}) =>
  net(
    'agent',
    { planHorizon, ...params },
    {
      nodes: [
        [0, 0], [1, 0], [2, 0], [0, 1], [0, 2], [1, 2], [2, 2], [3, 2], [3, 1], [3, 0],
      ].map(([x, y], i) => ({ name: i === 2 ? 'Тупик' : i === 9 ? 'Цель' : `Место ${i + 1}`, x: [x, y] })),
      links: [
        [1, 2], [2, 3], [1, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10],
      ].map(([a, b]) => ({ a: id('n', a), b: id('n', b) })),
      agents: [{ name: 'Путник', at: 'n0001', goal: 'n0010' }],
    }
  );

// ---------- сооружения и умозрительные космологии ----------
export const wormholeConfig = ({ delay = 1, loss = 'return', seed = 'wormhole-0001' } = {}) => ({
  profile: ORBITAL,
  seed,
  scenario: 'wormhole',
  bodies: [
    { kind: 'star', name: 'Солнце', m: 1, r: 0.03, x: [0, 0, 0], v: [0, 0, 0] },
    { kind: 'planet', name: 'Путешественница', m: 1e-5, r: 0.005, x: [1, 0, 0], v: [0, 1, 0] },
    { kind: 'star', name: 'Чужое солнце', m: 1, r: 0.03, x: [40, 0, 0], v: [0, 0, 0] },
  ],
  structures: {
    gates: [
      {
        name: 'Тоннель',
        a: { x: [-1, 0, 0], n: [0, 1, 0], r: 0.1 },
        b: { x: [41, 0, 0], n: [0, 1, 0], r: 0.1 },
        delay,
        loss,
      },
    ],
  },
});
export const stringConfig = ({ tension = 0.05, mode = 'active', seed = 'string-0001' } = {}) => ({
  profile: ORBITAL,
  seed,
  scenario: 'string',
  bodies: [
    { kind: 'star', name: 'Солнце', m: 1, r: 0.03, x: [0, 0, 0], v: [0, 0, 0] },
    { kind: 'planet', name: 'Планета', m: 1e-5, r: 0.005, x: [1, 0, 0], v: [0, 1, 0] },
    ...list(24, i => {
      const a = (2 * Math.PI * i) / 24,
        r = 2,
        v = Math.sqrt(1 / r);
      return {
        kind: 'body',
        tracer: true,
        m: 0,
        r: 0,
        name: `Трассер ${i + 1}`,
        x: [r * Math.cos(a), r * Math.sin(a), 0],
        v: [-v * Math.sin(a), v * Math.cos(a), 0],
      };
    }),
  ],
  structures: { strings: [{ name: 'Струна', a: [3, -4, 0], b: [3, 4, 0], tension, core: 0.1, mode }] },
});
export const branesConfig = (params = {}) => ({
  profile: 'cosmic.v1',
  seed: 'branes-0001',
  scenario: 'branes',
  params: { branes: 'on', braneSpeed: 0.2, branePull: 0.05, braneShare: 0.3, ...params },
  cosmos: {
    branes: {
      gap: 1,
      layers: [
        { name: 'Наш слой', stock: 10 },
        { name: 'Соседний слой', stock: 2 },
      ],
    },
  },
});
export const quantumConfig = (params = {}) => ({
  profile: 'cosmic.v1',
  seed: 'quantum-0001',
  scenario: 'quantum',
  params: { quantum: 'on', quantumTime: 0.5, ...params },
  cosmos: {},
});

// Миры выпуска R6: вложенная симуляция и формы на других носителях (§9.4).
const ORBITAL = 'orbital.dimensionless.v1',
  ALL = ['writing', 'optics', 'power', 'radio', 'physics', 'computing', 'flight'];
const star = (m, more = {}) => ({ kind: 'star', name: 'Солнце', m, r: 0.03, x: [0, 0, 0], v: [0, 0, 0], ...more });
const planet = (name, d, a = 0, more = {}) => ({
  kind: 'planet',
  name,
  m: 1e-6,
  r: 0.004,
  x: [d * Math.cos(a), d * Math.sin(a), 0],
  v: [-Math.sin(a) / Math.sqrt(d), Math.cos(a) / Math.sqrt(d), 0],
  climate: { north: 288, south: 288, ...more },
});

/** «Мир в мире»: запас хоста почти не пополняется, а тратят его и наблюдения, и дочерний мир. */
export const nestedConfig = ({ energy = 40, rate = 1, seed = 'nested-0001' } = {}) => ({
  profile: ORBITAL,
  seed,
  scenario: 'nested',
  params: {
    climate: 'on',
    society: 'on',
    nesting: 'on',
    nestCost: 0.5,
    nestQuota: 80000,
    c: 50,
    instrumentNoise: 0.02,
  },
  bodies: [star(1), planet('Вычислители', 1.8, 0, { capacity: 1 }), planet('Хранилище', 3, 2, { capacity: 1 })],
  society: {
    groups: [
      { name: 'Вычислители', body: 'b0002', people: 120, energy, tech: ALL },
      {
        name: 'Хранители',
        body: 'b0003',
        people: 60,
        energy: 20,
        goal: 'survive',
        tech: ['writing', 'power', 'optics', 'radio', 'physics', 'computing'],
      },
    ],
    links: [{ a: 'g0001', b: 'g0002' }],
  },
  nested: { sims: [{ group: 'g0001', template: 'people', name: 'Малый мир', rate }] },
  rules: {
    allow: [
      'group.order',
      'nest.create',
      'nest.pace',
      'nest.pause',
      'nest.stop',
      'nest.send',
      'nest.push',
      'nest.copy',
      'nest.restore',
      'nest.drop',
    ],
    max: null,
  },
});

/** Три формы на других носителях: узел в звезде, сеть из планет и рой пылинок. */
export const carriersConfig = ({ seed = 'carriers-0001' } = {}) => {
  const dust = Array.from({ length: 24 }, (_, i) => {
      const a = i * 2.399963,
        r = 0.02 * Math.sqrt(i + 1),
        d = 1.9;
      return {
        kind: 'body',
        name: `Пылинка ${i + 1}`,
        tracer: true,
        m: 0,
        r: 0,
        x: [d + r * Math.cos(a), r * Math.sin(a), 0.01 * Math.sin(3 * a)],
        v: [0, 1 / Math.sqrt(d), 0],
      };
    }),
    id = i => 'b' + String(i).padStart(4, '0');
  return {
    profile: ORBITAL,
    seed,
    scenario: 'carriers',
    params: { climate: 'on', exotic: 'on', c: 20, networkReach: 1.6, swarmMemory: 0.15 },
    bodies: [star(1), ...[0.7, 0.85, 1, 1.15, 1.3, 1.45].map((d, i) => planet(`Узел ${i + 1}`, d, i * 0.7)), ...dust],
    exotic: {
      forms: [
        { kind: 'plasma', name: 'Огненный узел', nodes: ['b0001'] },
        {
          kind: 'network',
          name: 'Сеть планет',
          nodes: [2, 3, 4, 5, 6, 7].map(id),
          links: [[2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [2, 4], [3, 5], [4, 6], [5, 7]].map(l => l.map(id)),
        },
        { kind: 'swarm', name: 'Рой', nodes: dust.map((_, i) => id(8 + i)) },
      ],
    },
  };
};

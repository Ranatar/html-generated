// Контрольные опыты параметров (T31, D14): для каждого поля реестра — мир, в котором оно действует, и два значения.
// Потребитель получил значение, если состояние миров разошлось. Там, где поле по условиям не действует, миры обязаны совпасть.
import {
  SCENARIOS as S,
  pairConfig,
  binaryConfig,
  galaxiesConfig,
  cloudConfig,
  bigbangConfig,
  genesisConfig,
  wasteConfig,
  questionConfig,
  observatoriesConfig,
  traceConfig,
  clusterConfig,
  dyingConfig,
  splitMindConfig,
} from '../src/scenarios/catalog.js';
import { NEST_TEMPLATES } from '../src/systems/nested-commands.js';
import * as P from '../src/scenarios/party.js';

const lean = c => ({ ...c, bodies: c.bodies.filter(b => !b.tracer) });
const cosmic = (params, cosmos) => ({ profile: 'cosmic.v1', seed: 'control', params, cosmos });
const grid = (params = {}) => {
  const c = bigbangConfig(params);
  return { ...c, cosmos: { grid: { ...c.cosmos.grid, n: 16, amplitude: 1, temperature: 100 } } };
};
const crash = pairConfig({ speedFactor: 0.05, radii: [0.05, 0.05], masses: [1, 0.2] }),
  hole = {
    ...pairConfig({ speedFactor: 0.2 }),
    bodies: [
      { kind: 'blackhole', m: 1, x: [0, 0, 0], v: [0, 0, 0] },
      { m: 0.01, r: 0.001, x: [1, 0, 0], v: [0, 0.2, 0] },
    ],
  };
const flash = dyingConfig({ fuelTime: 0.2, collapse: 'bright' }),
  science = questionConfig({ fuelTime: 1 }),
  life = genesisConfig({ lambda0: 20, ecoStep: 0.05 });
const mind = more => {
    const c = splitMindConfig();
    return { ...c, ...more };
  },
  settle = [{ tick: 20, kind: 'mind.link', payload: { a: 'c0003', b: 'c0004', strength: 0.5 } }],
  cut = [{ tick: 20, kind: 'mind.link', payload: { a: 'c0001', b: 'c0002', strength: 0.25 } }];
const clever = params => ({
  ...genesisConfig({ lambda0: 0, society: 'on', ...params }),
  life: [{ body: 'b0002', lines: [{ n: 300, traits: { complexity: 10 } }] }],
});
const eaters = wasteConfig(),
  law = (expansion, more = {}) =>
    cosmic(
      { expansion, ...more },
      {
        markers: [[0, 0, 0], [1, 0, 0]],
      }
    );
const drop = { kind: 'net.act', payload: { do: 'send', from: 'n0001', to: 'n0008', bits: '110101101101' } },
  send = [{ tick: 2, ...drop }];
const part = [{ tick: 60, kind: 'net.link', payload: { a: 'c0005', b: 'c0006', ab: 0 } }];
const fly = ['writing', 'power', 'optics', 'physics', 'flight'],
  crew = (name, body) => ({ name, body, people: 100, energy: 100, tech: fly });
/** Погоня: корабль уходит с первой планеты, ловец стартует следом с той же планеты. */
export const huntConfig = (params = {}) => {
  const { rules, scenario, society, role, ...c } = S.lastlight.config();
  return {
    ...c,
    params: { ...c.params, ...params },
    society: { groups: [crew('Отправитель', 'b0003'), crew('Ловец', 'b0003')] },
  };
};
const chase = [
  { tick: 1, kind: 'group.order', payload: { id: 'g0001', deed: 'migrate', args: { to: 'b0004', share: 0.5 } } },
  { tick: 70, kind: 'probe.intercept', payload: { id: 'q0001', by: 'g0002' } },
];
const watched = {
  ...S.observatories.config(),
  params: { ...S.observatories.config().params, groupWatch: 'on', watchAt: 0.05, watchTime: 0.5 },
};
/** параметр: [описание мира, значение A, значение B, тактов, правки?, что сравнивать: state (по умолчанию) | events | view] */
export const CONTROLS = {
  G: [pairConfig(), 1, 1.1, 100],
  epsilon: [pairConfig(), 0, 0.3, 100],
  method: [clusterConfig({ n: 120 }), 'direct', 'tree', 20],
  theta: [clusterConfig({ n: 120 }), 0.1, 0.6, 20],
  contact: [crash, 'merge', 'eject', 600],
  ejectFraction: [{ ...crash, params: { contact: 'eject' } }, 0.1, 0.4, 600],
  horizon: [hole, 0.01, 0.3, 600],
  c: [S.merger.config(), 10, 40, 700],
  noiseSigma: [pairConfig(), 0, 0.01, 60],
  evolution: [lean(S.nova.config()), 'on', 'off', 60],
  tau0: [flash, 400, 800, 60],
  starRadius: [flash, 0.002, 0.004, 120],
  collapse: [S.collapse.config(), 'quiet', 'bright', 600],
  climate: [binaryConfig(), 'on', 'off', 60],
  eclipses: [
    {
      ...binaryConfig(),
      bodies: [...binaryConfig().bodies, { kind: 'planet', m: 1e-5, r: 0.2, x: [1.9, 0, 0], v: [0, 0.97, 0] }],
    },
    'off',
    'on',
    60,
  ],
  galaxyDrag: [lean(galaxiesConfig({ speed: 1.2 })), 4, 8, 900],
  galaxyStrip: [lean(galaxiesConfig()), 0.3, 1, 900],
  mergeTime: [lean(galaxiesConfig({ speed: 0.6, impact: 0.5 })), 0.1, 3, 2400],
  galaxyTide: [lean(galaxiesConfig()), 0, 0.3, 600],
  chaseSpeed: [huntConfig(), 1.5, 5, 90, chase],
  groupWatch: [S.observatories.config(), 'off', 'on', 900, [], 'aside'],
  watchAt: [watched, 0.01, 100, 900, [], 'aside'],
  watchTime: [watched, 0.1, 500, 900, [], 'aside'],
  watchFlow: [watched, 1, 10, 900, [], 'aside'],
  gasCooling: [cloudConfig(), 5, 1, 240],
  gasCold: [cloudConfig({ temperature: 150 }), 100, 20, 1200],
  gasDense: [cloudConfig({ temperature: 90 }), 50, 1e6, 1200],
  formTime: [cloudConfig({ temperature: 90 }), 0.5, 3, 1200],
  formShare: [cloudConfig({ temperature: 90 }), 0.3, 0.6, 1800],
  expansion: [law('static'), 'static', 'power', 30],
  expP: [law('power'), 0.5, 1, 30],
  t0: [law('power'), 1, 2, 30],
  hubble: [law('exponential'), 0.1, 0.2, 30],
  cycB: [law('cyclic'), 0.5, 0.2, 30],
  cycP: [law('cyclic'), 10, 5, 30],
  cycPhase: [law('cyclic'), 0, 90, 30],
  inflH: [law('inflation'), 5, 8, 30],
  inflN: [law('inflation'), 2, 3, 120],
  inflExit: [law('inflation', { inflN: 1, hubble: 0.5 }), 'radiation', 'shares', 60],
  inflHeat: [law('inflation', { inflN: 1 }), 0, 1e5, 60],
  omegaM: [law('lcdm'), 0.3, 0.6, 30],
  omegaR: [law('lcdm'), 0, 0.2, 30],
  source: [law('exponential'), 'off', 'on', 30],
  rho0: [law('exponential'), 1, 2, 10],
  temp0: [law('exponential'), 10, 20, 10],
  structure: [grid(), 'on', 'off', 10],
  coolRate: [grid(), 5, 1, 20],
  haloDense: [grid(), 2, 50, 200],
  haloCold: [grid(), 200, 5, 200],
  haloTime: [grid(), 0.1, 2, 200],
  haloShare: [grid({ haloDense: 2, haloTime: 0.1 }), 0.5, 0.2, 200],
  cloudTime: [grid({ haloDense: 2, haloTime: 0.1 }), 0.2, 2, 300],
  cloudMass: [grid({ haloDense: 2, haloTime: 0.1 }), 0, 100, 300],
  starPart: [grid({ haloDense: 2, haloTime: 0.1, cloudMass: 0, cloudTime: 0.1 }), 0.3, 0.6, 300],
  planetTime: [grid({ haloDense: 2, haloTime: 0.1, cloudMass: 0, cloudTime: 0.1 }), 0.1, 3, 400],
  planetShare: [
    grid({ haloDense: 2, haloTime: 0.1, cloudMass: 0, cloudTime: 0.1, starLife: 0.3, planetTime: 0.1 }),
    0.1,
    0.9,
    700,
  ],
  starLife: [grid({ haloDense: 2, haloTime: 0.1, cloudMass: 0, cloudTime: 0.1 }), 0.3, 3, 400],
  starEject: [grid({ haloDense: 2, haloTime: 0.1, cloudMass: 0, cloudTime: 0.1, starLife: 0.3 }), 0.1, 0.9, 400],
  branes: [cosmic({}, {}), 'off', 'on', 10],
  braneSpeed: [cosmic({ branes: 'on' }, {}), 0.2, 0.4, 10],
  braneTouch: [cosmic({ branes: 'on' }, {}), 0.05, 0.5, 200],
  braneShare: [cosmic({ branes: 'on' }, {}), 0.25, 0.5, 320],
  braneBounce: [cosmic({ branes: 'on' }, {}), 1, 0.5, 320],
  branePull: [cosmic({ branes: 'on' }, {}), 0, 0.5, 20],
  quantum: [cosmic({}, {}), 'off', 'on', 60],
  quantumTime: [cosmic({ quantum: 'on' }, {}), 0.5, 1, 60],
  quantumCopies: [cosmic({ quantum: 'on' }, {}), 200, 50, 60],
  life: [life, 'on', 'off', 60],
  ecoStep: [life, 0.05, 0.2, 200],
  originMode: [genesisConfig({ lambda0: 2 }), 'random', 'threshold', 1200],
  lambda0: [genesisConfig(), 20, 0, 900],
  originTime: [life, 0.1, 3, 600],
  lifeCapacity: [eaters, 1000, 50, 400],
  mutation: [{ ...eaters, params: { ...eaters.params, mutation: 1 } }, 0, 50, 900],
  wasteRate: [eaters, 0.5, 0.05, 200],
  wasteLimit: [eaters, 0.3, 0.01, 600],
  recycle: [eaters, 0, 2, 300],
  airFeedback: [eaters, 0.02, 0.5, 400],
  flashLimit: [
    {
      ...genesisConfig({ lambda0: 0, ecoStep: 2 }),
      bodies: genesisConfig().bodies.map(b => (b.kind === 'planet' ? { ...b, v: [0, 0.5, 0] } : b)),
      life: [{ body: 'b0002', lines: [{ n: 300, traits: {} }] }],
    },
    1.2,
    1e6,
    900,
  ],
  divisionTime: [
    {
      ...genesisConfig({ lambda0: 0, mutation: 10 }),
      life: [
        {
          body: 'b0002',
          water: 0.7,
          lines: [
            { n: 200, traits: { mut: 0.02 } },
            { n: 60, traits: { guild: 'decomposer', mut: 0.02 } },
          ],
        },
      ],
    },
    0.2,
    50,
    2400,
  ],
  mindLevel: [clever({ mindRate: 50 }), 1, 20, 400],
  mindRate: [clever({ mindLevel: 1 }), 50, 0, 400],
  society: [
    { ...science, society: undefined },
    'on',
    'off',
    60,
    [{ tick: 5, kind: 'group.add', payload: { body: 'b0002' } }],
  ],
  planStep: [science, 0.1, 0.3, 100],
  instrumentNoise: [science, 0.05, 0.2, 100],
  probeSpeed: [S.lastlight.config(), 6, 2, 900],
  probeRange: [S.lastlight.config(), 1e6, 0.5, 900],
  shelterTime: [observatoriesConfig(), 0.5, 3, 900],
  frontLimit: [observatoriesConfig({ link: false }), 1e-4, 1, 1200],
  groupCapacity: [science, 1000, 250, 300],
  orbitSurvey: [traceConfig(), 'on', 'off', 60],
  joinAt: [mind(), 0.6, 0.4, 400, settle],
  joinTime: [mind({ params: { joinAt: 0.4, partAt: 0.1 } }), 0.1, 1, 200, settle],
  partAt: [mind(), 0.3, 0.1, 300, cut],
  partTime: [mind(), 0.1, 5, 300, cut],
  memoryPolicy: [
    {
      ...mind(),
      minds: {
        ...mind().minds,
        records: [
          { carrier: 'c0001', text: 'Раз' },
          { carrier: 'c0002', text: 'Два' },
        ],
      },
    },
    'carrier',
    'copy',
    300,
    [
      ...cut,
      { tick: 20, kind: 'mind.link', payload: { a: 'c0001', b: 'c0003', strength: 0 } },
      { tick: 21, kind: 'mind.link', payload: { a: 'c0001', b: 'c0002', strength: 0 } },
    ],
  ],
  paradigm: [P.idealismConfig(), null, null, 0],
  quorum: [P.idealismConfig(), 3, 5, 60],
  window: [P.idealismConfig(), 5, 0.3, 60],
  noticeRate: [P.idealismConfig(), 1, 0, 60],
  driftRate: [P.idealismConfig(), 0, 1, 60],
  hearRate: [P.idealismConfig({ meeting: 'agree' }), 0, 2, 60],
  meeting: [P.idealismConfig(), 'conflict', 'plural', 60],
  privateMemory: [
    { ...P.idealismConfig(), net: { features: ['А'], nodes: [{ view: { f1: 1 } }] } },
    'stream',
    'shared',
    60,
  ],
  innerRate: [
    {
      ...P.panpsychismConfig(),
      net: { nodes: [{ inner: 0 }, { inner: 1 }], links: [{ a: 'c0001', b: 'c0002', ab: 0.9 }] },
    },
    0,
    1,
    20,
  ],
  noteRate: [P.panpsychismConfig(), 0, 1, 60],
  keepParts: [
    P.panpsychismConfig(),
    'yes',
    'no',
    60,
    [{ tick: 5, kind: 'net.link', payload: { a: 'c0005', b: 'c0006', ab: 0.9 } }, ...part],
  ],
  beatTime: [P.processConfig(), 0.5, 1, 60],
  turnover: [P.processConfig(), 0, 1, 60],
  identityBy: [
    P.processConfig(),
    'cause',
    'matter',
    200,
    [{ tick: 50, kind: 'net.act', payload: { do: 'copy', id: 'n0001' } }],
    'view',
  ],
  foldAt: [P.processConfig(), 200, 8, 200, [], 'ancestry'],
  memoryBudget: [P.informationConfig(), 64, 12, 60, send],
  opsBudget: [P.informationConfig(), 64, 1, 60, send],
  overflow: [
    P.informationConfig({ memoryBudget: 15 }),
    'queue',
    'drop',
    60,
    [
      { tick: 2, ...drop },
      { tick: 3, kind: 'net.act', payload: { do: 'send', from: 'n0002', to: 'n0008', bits: '11111111111' } },
    ],
  ],
  exchangeRate: [P.emergentismConfig(), 0.4, 0.8, 60],
  forgetRate: [P.emergentismConfig(), 0, 1, 60],
  flowTime: [P.emergentismConfig(), 5, 1, 60],
  detector: [P.emergentismConfig({ feedback: 0.5 }), 'on', 'off', 200, [], 'micro'],
  detectAt: [P.emergentismConfig({ feedback: 0.5 }), 0.3, 0.1, 200, [], 'micro'],
  detectTime: [P.emergentismConfig({ feedback: 0.5 }), 2, 0.5, 200, [], 'micro'],
  actAt: [P.emergentismConfig({ feedback: 0.5 }), 0.05, 2, 200],
  feedback: [P.emergentismConfig(), 0, 0.5, 200],
  cellBits: [P.holographyConfig({ holoOverflow: 'lose', moveRate: 1 }), 1, 0, 60],
  storage: [P.holographyConfig({ cellBits: 0 }), 'boundary', 'boundary', 0],
  holoOverflow: [
    P.holographyConfig(),
    'block',
    'lose',
    10,
    [
      { tick: 1, kind: 'net.add', payload: { cell: 0 } },
      { tick: 2, kind: 'net.add', payload: { cell: 2 } },
    ],
  ],
  moveRate: [P.holographyConfig(), 0, 1, 60],
  hbar: [P.twolevelConfig(), 1, 2, 60],
  copies: [P.twolevelConfig(), 200, 50, 20],
  sampleTime: [P.twolevelConfig(), 0.2, 0.5, 40],
  planHorizon: [P.agentConfig(), 2, 9, 200],
  moveTime: [P.agentConfig({ planHorizon: 9 }), 0.5, 1, 30],
  flipRate: [P.agentConfig(), 0, 1, 60],
};
// объём хранит втрое больше бит: метка, которая на границе не помещается, в объёме помещается
CONTROLS.storage = [
  { ...P.holographyConfig(), net: { width: 6, height: 6, marks: [1, 8, 15, 22, 29] } },
  'boundary',
  'volume',
  10,
  [{ tick: 1, kind: 'net.add', payload: { cell: 0 } }],
];
CONTROLS.cellBits = [
  { ...P.holographyConfig(), net: { width: 6, height: 6, marks: [1, 8, 15, 22, 29] } },
  1,
  2,
  10,
  [{ tick: 1, kind: 'net.add', payload: { cell: 0 } }],
];
// ---------- вложенные миры и другие носители ----------
const nest = S.nested.config(),
  rich = {
    ...nest,
    rules: undefined,
    society: { ...nest.society, groups: nest.society.groups.map(g => ({ ...g, energy: 200 })) },
  };
const deepest = (() => {
  const c = NEST_TEMPLATES.people.config();
  return {
    ...c,
    params: { ...c.params, nesting: 'on' },
    society: { groups: [{ ...c.society.groups[0], energy: 90, tech: [...c.society.groups[0].tech, 'computing'] }] },
  };
})();
Object.assign(CONTROLS, {
  nesting: [{ ...nest, rules: undefined, nested: undefined, society: rich.society }, 'on', 'off', 60],
  nestDepth: [{ ...rich, nested: { sims: [{ group: 'g0001', config: deepest }] } }, 2, 1, 120],
  nestActive: [rich, 2, 1, 20, [{ tick: 2, kind: 'nest.create', payload: { group: 'g0001', template: 'pair' } }]],
  nestQuota: [rich, 1e6, 500, 120],
  nestPower: [rich, 20000, 200, 120],
  nestCost: [rich, 0.5, 2, 60],
  nestMemory: [rich, 0.5, 5, 60],
  nestChannel: [rich, 0.5, 2, 30, [{ tick: 5, kind: 'nest.send', payload: { id: 'n0001', text: 'Раз' } }]],
  exotic: [
    { ...S.carriers.config(), exotic: undefined },
    'on',
    'off',
    20,
    [{ tick: 2, kind: 'form.add', payload: { kind: 'plasma', nodes: ['b0001'] } }],
  ],
  exoticTime: [S.carriers.config(), 1, 3, 20],
  exoticUpkeep: [S.carriers.config(), 0.1, 0.5, 20],
  exoticCopy: [S.carriers.config(), 2, 0.5, 700],
  networkReach: [S.carriers.config(), 1.6, 0.2, 20],
  swarmMemory: [S.carriers.config(), 0.15, 1e-3, 20],
});

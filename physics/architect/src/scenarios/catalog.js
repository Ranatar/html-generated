// Начальные состояния. Каждый сценарий — чистая функция, дающая конфигурацию мира; повторный запуск даёт тот же мир.
import {
  agentConfig,
  branesConfig,
  emergentismConfig,
  hiddenConfig,
  holographyConfig,
  idealismConfig,
  informationConfig,
  innerConfig,
  panpsychismConfig,
  processConfig,
  quantumConfig,
  stringConfig,
  traceConfig,
  twolevelConfig,
  wormholeConfig,
} from './party.js';
import { barycentric, circularSpeed } from '../systems/orbit.js';
import { rotationSpeed } from '../systems/gravity.js';
import { uniform2 } from '../core/philox.js';
import { carriersConfig, nestedConfig } from './nested.js';
import { solarConfig } from './solar.js';
import {
  genesisConfig,
  wasteConfig,
  ladderConfig,
  lastLightConfig,
  observatoriesConfig,
  questionConfig,
  theseusConfig,
  splitMindConfig,
} from './living.js';

/** Манифест опыта R1 (§14.2) → конфигурация мира. */
export function pairConfig({
  seed = 'orbit-0001',
  G = 1,
  epsilon = 0,
  masses = [1, 0.001],
  radii = [0.008, 0.004],
  names = ['Звезда', 'Планета'],
  kinds = ['star', 'planet'],
  distance = 1,
  speedFactor = 1,
  noiseSigma = 0,
  scenario = null,
} = {}) {
  const vc = circularSpeed(G, masses[0] + masses[1], distance, epsilon);
  const st = barycentric(masses[0], masses[1], [distance, 0, 0], [0, vc * speedFactor, 0]);
  return {
    profile: 'orbital.dimensionless.v1',
    seed,
    scenario,
    params: { G, epsilon, noiseSigma },
    bodies: st.map((s, i) => ({ kind: kinds[i], name: names[i], m: masses[i], r: radii[i], ...s })),
  };
}

/** Двойная звезда и планета вокруг общего центра масс. */
export function binaryConfig({ planetDistance = 3, seed = 'binary-0001' } = {}) {
  const c = pairConfig({
    scenario: 'binary',
    seed,
    masses: [1, 0.8],
    radii: [0.03, 0.026],
    names: ['Звезда A', 'Звезда B'],
    kinds: ['star', 'star'],
  });
  c.params.climate = 'on';
  c.bodies.push({
    kind: 'planet',
    name: 'Планета',
    m: 1e-5,
    r: 0.01,
    x: [planetDistance, 0, 0],
    v: [0, circularSpeed(1, 1.8, planetDistance), 0],
    climate: { north: 200, south: 200, tilt: 20 },
  });
  return c;
}

/** Та же пара звёзд, но без готового решения: скорость мала, планеты нет. */
export function looseBinary() {
  const c = pairConfig({
    scenario: 'binarystart',
    seed: 'binarystart-0001',
    masses: [1, 0.8],
    radii: [0.03, 0.026],
    names: ['Звезда A', 'Звезда B'],
    kinds: ['star', 'star'],
    speedFactor: 0.15,
  });
  c.params.climate = 'on';
  return c;
}

/** Звезда на исходе жизни. fuelTime — сколько ей осталось гореть на главной последовательности. */
export function dyingConfig({ m = 10, collapse = 'quiet', fuelTime = 1, seed = 'nova-0001', scenario = 'nova' } = {}) {
  const tau0 = 400,
    rate = m ** 3 / tau0;
  const at = d => ({ x: [d, 0, 0], v: [0, circularSpeed(1, m, d), 0] });
  return {
    profile: 'orbital.dimensionless.v1',
    seed,
    scenario,
    params: { evolution: 'on', climate: 'on', tau0, collapse, starRadius: 0.002, c: 20 },
    bodies: [
      { kind: 'star', name: 'Гигант', m, x: [0, 0, 0], v: [0, 0, 0], star: { fuel: Math.min(m, rate * fuelTime) } },
      { kind: 'planet', name: 'Ближняя', m: 1e-5, r: 0.005, ...at(0.8), climate: { north: 1000, south: 1000 } },
      { kind: 'planet', name: 'Дальняя', m: 1e-5, r: 0.005, ...at(5), climate: { north: 400, south: 400, tilt: 25 } },
    ],
    instruments: [
      { kind: 'optical', name: 'Телескоп на Дальней', body: 'b0003' },
      { kind: 'optical', name: 'Далёкая обсерватория', x: [60, 0, 0] },
    ],
  };
}

const GALAXY = { stars: 1, gas: 0.3, halo: 5, core: 0.05, starScale: 0.5, gasScale: 0.7, haloScale: 2 };
/** Кольца трассеров на круговых орбитах: они показывают поле, но массы не добавляют. */
function rings(center, velocity, galaxy, { count, seed, spin = 1, tilt = 0 }) {
  const out = [],
    body = { galaxy },
    ct = Math.cos(tilt),
    st = Math.sin(tilt);
  for (let i = 0; i < count; i++) {
    const [u, w] = uniform2({ seed, system: 'setup', lineage: 'rings', kind: 'tracer', tick: 0, sample: i });
    const r = 0.25 + 2 * Math.sqrt((i + u) / count),
      a = 2 * Math.PI * (i * 0.6180339887 + w * 0.05),
      v = rotationSpeed(body, r, 1) * spin,
      c = Math.cos(a),
      s = Math.sin(a);
    out.push({
      kind: 'body',
      tracer: true,
      m: 0,
      r: 0,
      name: `Трассер ${i + 1}`,
      x: [center[0] + r * c, center[1] + r * s * ct, center[2] + r * s * st],
      v: [velocity[0] - v * s, velocity[1] + v * c * ct, velocity[2] + v * c * st],
    });
  }
  return out;
}
/** Две галактики: impact — прицельное расстояние, speed — относительная скорость, gas — масса газа в каждой. */
export function galaxiesConfig({
  speed = 1.2,
  impact = 1.5,
  gas = 0.3,
  count = 220,
  seed = 'galaxies-0001',
  scenario = 'galaxies',
} = {}) {
  const g = { ...GALAXY, gas },
    A = [[-5, -impact / 2, 0], [speed / 2, 0, 0]],
    B = [[5, impact / 2, 0], [-speed / 2, 0, 0]];
  return {
    profile: 'galactic.v1',
    seed,
    scenario,
    bodies: [
      { kind: 'galaxy', name: 'Западная', x: A[0], v: A[1], galaxy: g },
      { kind: 'galaxy', name: 'Восточная', x: B[0], v: B[1], galaxy: g },
      ...rings(...A, g, { count, seed: seed + 'a', tilt: 0.3 }),
      ...rings(...B, g, { count, seed: seed + 'b', spin: -1, tilt: -0.5 }),
    ],
  };
}
export const rotationConfig = ({ halo = 5, count = 300, seed = 'rotation-0001' } = {}) => {
  const g = { ...GALAXY, halo };
  return {
    profile: 'galactic.v1',
    seed,
    scenario: 'rotation',
    bodies: [
      { kind: 'galaxy', name: 'Галактика', x: [0, 0, 0], v: [0, 0, 0], galaxy: g },
      ...rings([0, 0, 0], [0, 0, 0], g, { count, seed }),
    ],
  };
};

/** Две нейтронные звезды на вытянутой орбите, которая заканчивается ударом; два детектора на разных расстояниях. */
export function mergerConfig({ seed = 'merger-0001' } = {}) {
  const c = pairConfig({
    scenario: 'merger',
    seed,
    masses: [1.4, 1.3],
    radii: [0.03, 0.03],
    names: ['Пульсар A', 'Пульсар B'],
    kinds: ['neutronstar', 'neutronstar'],
    distance: 2,
    speedFactor: 0.15,
  });
  c.params.c = 10;
  Object.assign(c.bodies[0], { pulsar: { period: 0.5, tilt: 20, beam: 70, width: 15 } });
  Object.assign(c.bodies[1], { pulsar: { period: 0.31, tilt: 80, beam: 20, width: 10 } });
  return {
    ...c,
    instruments: [
      { kind: 'gravity', name: 'Ближний детектор', x: [10, 0, 0] },
      { kind: 'gravity', name: 'Дальний детектор', x: [-30, 0, 0] },
    ],
  };
}

export const cloudConfig = ({ temperature = 400, m = 10, seed = 'cloud-0001' } = {}) => ({
  profile: 'orbital.dimensionless.v1',
  seed,
  scenario: 'cloud',
  params: { evolution: 'on', tau0: 2000, climate: 'on' },
  bodies: [
    { kind: 'cloud', name: 'Туманность', m, x: [0, 0, 0], v: [0, 0, 0], cloud: { scale: 3, temperature } },
    {
      kind: 'planet',
      name: 'Бродяга',
      m: 1e-5,
      r: 0.005,
      x: [6, 0, 0],
      v: [0, circularSpeed(1, m, 6), 0],
      climate: { north: 20, south: 20 },
    },
  ],
});

/** Скопление равных масс в шаре Пламмера, вращения нет; силы считает дерево. */
export function clusterConfig({ n = 400, seed = 'cluster-0001', method = 'tree' } = {}) {
  const bodies = [];
  for (let i = 0; i < n; i++) {
    const at = sample => uniform2({ seed, system: 'setup', lineage: String(i), kind: 'plummer', tick: 0, sample });
    const ball = ([u, w], r) => {
      const z = 2 * u - 1,
        s = Math.sqrt(1 - z * z),
        a = 2 * Math.PI * w;
      return [r * s * Math.cos(a), r * s * Math.sin(a), r * z];
    };
    const [q0] = at(0),
      r = 1 / Math.sqrt(Math.pow(0.02 + 0.93 * q0, -2 / 3) - 1);
    // скорости по распределению Аарсета — отбор с отказом
    let q = 0;
    for (let k = 2; k < 200; k++) {
      const [x, y] = at(k);
      if (0.1 * y < x * x * Math.pow(1 - x * x, 3.5)) {
        q = x;
        break;
      }
    }
    bodies.push({
      kind: 'body',
      name: `Звезда ${i + 1}`,
      m: 1 / n,
      r: 0,
      x: ball(at(1), r),
      v: ball(at(201), q * Math.SQRT2 * Math.pow(1 + r * r, -0.25)),
    });
  }
  const mean = f => [0, 1, 2].map(k => bodies.reduce((s, b) => s + b[f][k], 0) / n),
    c = mean('x'),
    u = mean('v');
  return {
    profile: 'orbital.dimensionless.v1',
    seed,
    scenario: 'cluster',
    params: { method, epsilon: 0.05 },
    bodies: bodies.map(b => ({ ...b, x: b.x.map((v, k) => v - c[k]), v: b.v.map((v, k) => v - u[k]) })),
  };
}

// ---------- космос ----------
const MARKERS = [
  [0, 0, 0],
  ...[1, 2, 3].flatMap(r =>
    Array.from({ length: 6 * r }, (_, i) => {
      const a = (2 * Math.PI * i) / (6 * r);
      return [1.6 * r * Math.cos(a), 1.6 * r * Math.sin(a), 0];
    })
  ),
];
const cosmic = (scenario, params, cosmos) => ({
  profile: 'cosmic.v1',
  seed: scenario + '-0001',
  scenario,
  params,
  cosmos,
});
export const bigbangConfig = (params = {}) =>
  cosmic(
    'bigbang',
    { expansion: 'power', expP: 0.5, t0: 2, temp0: 300, G: 0.3, structure: 'on', coolRate: 5, ...params },
    { grid: { n: 36, size: 20, amplitude: 0.6, slope: 2, temperature: 300 } }
  );
export const starlessConfig = (params = {}) =>
  cosmic(
    'starless',
    { structure: 'on', temp0: 10, ...params },
    { grid: { n: 24, size: 10, amplitude: 0.5, slope: -2, temperature: 1000 } }
  );
/** Три области с разными законами: обычная, с двойным тяготением и с быстрыми часами. Между первыми двумя — канал. */
export const multiverseConfig = () =>
  cosmic(
    'multiverse',
    { expansion: 'exponential', hubble: 0.05, c: 4 },
    {
      domains: [
        { name: 'Область A', x: [0, 0, 0], config: pairConfig({ scenario: 'pair', seed: 'multi-a' }) },
        {
          name: 'Область B',
          x: [6, 0, 0],
          config: (() => {
            const c = pairConfig({ scenario: 'pair', seed: 'multi-b' });
            c.params = { ...c.params, G: 2 };
            return c;
          })(),
        },
        {
          name: 'Область C',
          x: [-2, 5, 0],
          per: { num: 8, den: 1 },
          config: pairConfig({ scenario: 'pair', seed: 'multi-c', speedFactor: 0.8 }),
        },
      ],
      channels: [
        { from: 'd1', to: 'd2', kind: 'mass' },
        { from: 'd2', to: 'd3', kind: 'signal' },
      ],
    }
  );

const pair = { primary: 'b0001', secondary: 'b0002' };
/** view: {speed — единиц времени в секунду, radius — охват камеры, tab, metric, select} — только вид. */
/** Закон, который включается состоянием тела: испарение тормозит комету, только пока она тёплая. */
export const cometConfig = ({ k = 0.03, seed = 'comet-0001' } = {}) => ({
  profile: 'orbital.dimensionless.v1',
  seed,
  scenario: 'comet',
  params: { climate: 'on', starRadius: 0.01 },
  bodies: [
    { kind: 'star', name: 'Звезда', m: 1, r: 0.02, x: [0, 0, 0], v: [0, 0, 0] },
    {
      kind: 'planet',
      name: 'Комета',
      m: 1e-9,
      r: 0.004,
      x: [2.4, 0, 0],
      v: [0, 0.42, 0],
      climate: { capacity: 2e-5, greenhouse: 0, north: 160, south: 160 },
    },
  ],
  laws: [
    {
      format: 'architect.extension',
      schemaVersion: '1.0',
      class: 'law',
      id: 'evaporation',
      version: 1,
      title: 'Испарение',
      note: 'Струи газа бьют вперёд и тормозят тело, пока оно теплее порога.',
      params: {
        k: { value: k, unit: '1/T', label: 'темп торможения' },
        hot: { value: 290, unit: 'K', label: 'порог испарения' },
      },
      when: ['and', ['gt', 'temperature', '$hot'], ['lt', 'm', { value: 1e-3, unit: 'M' }]],
      writes: [{ to: 'acceleration', value: ['mul', ['neg', '$k'], 'v'] }],
    },
  ],
});
/** Местный закон: шар с торможением на пути одной из двух планет. */
export const currentConfig = ({ drag = 0.5, seed = 'current-0001' } = {}) => ({
  profile: 'orbital.dimensionless.v1',
  seed,
  scenario: 'current',
  params: {},
  bodies: [
    { kind: 'star', name: 'Звезда', m: 1, r: 0.02, x: [0, 0, 0], v: [0, 0, 0] },
    { kind: 'planet', name: 'Сквозь облако', m: 1e-6, r: 0.01, x: [1.5, 0, 0], v: [0, 1 / Math.sqrt(1.5), 0] },
    { kind: 'planet', name: 'Мимо', m: 1e-6, r: 0.01, x: [-0.8, 0, 0], v: [0, -1 / Math.sqrt(0.8), 0] },
  ],
  structures: { zones: [{ name: 'Вязкая область', x: [0, 1.5, 0], r: 0.35, drag }] },
});

export const SCENARIOS = {
  orbit: {
    group: 'Основы',
    title: 'Круговая орбита',
    text: 'Звезда и планета. Подберите скорость, при которой планета дважды обойдёт звезду по кругу, а потом измените одно условие в копии.',
    config: () => pairConfig({ scenario: 'orbit' }),
    task: { kind: 'orbit.circular', args: pair },
  },
  sandbox: {
    group: 'Основы',
    title: 'Пустая песочница',
    text: 'Одна звезда и никаких заданий. Добавляйте тела и задавайте им скорость.',
    config: () => ({
      profile: 'orbital.dimensionless.v1',
      seed: 'sandbox-0001',
      scenario: 'sandbox',
      bodies: [{ kind: 'star', name: 'Звезда', m: 1, r: 0.02, x: [0, 0, 0], v: [0, 0, 0] }],
    }),
    task: null,
  },
  solar: {
    group: 'Системы',
    title: 'Солнечная система',
    text: 'Восемь планет с настоящими орбитами и климатом. Измените массу или скорость одной из них и сравните периоды.',
    config: () => solarConfig(),
    task: null,
    view: { speed: 0.5, radius: 2, metric: 'temperature', select: 'b0004' },
  },
  binary: {
    group: 'Системы',
    title: 'Двойная звезда',
    text: 'Две близкие звезды и планета вокруг обеих. Удержится ли она десять оборотов пары и насколько будет меняться её освещённость?',
    config: () => binaryConfig(),
    task: { kind: 'pair.bound', args: { ...pair, planet: 'b0003', turns: 10 } },
    view: { speed: 4, metric: 'flux', select: 'b0003' },
  },
  binarystart: {
    group: 'Системы',
    title: 'Соберите двойную звезду',
    text: 'Две звезды отпущены слишком медленно и упадут друг на друга. Подберите скорость так, чтобы пара держалась, а потом добавьте планету: где ей место?',
    config: () => looseBinary(),
    task: { kind: 'pair.bound', args: { ...pair, turns: 10 } },
    view: { speed: 0.5, radius: 3, metric: 'distance', select: 'b0002' },
  },
  nova: {
    group: 'Звёзды',
    title: 'Сверхновая',
    text: 'Звезде в десять масс осталось гореть единицу времени. Дождитесь вспышки и посмотрите, что станет с планетами.',
    config: () => dyingConfig(),
    task: { kind: 'star.supernova', args: { star: 'b0001' } },
    view: { speed: 0.5, radius: 6, metric: 'temperature', select: 'b0003' },
  },
  collapse: {
    group: 'Звёзды',
    title: 'Тихий коллапс',
    text: 'Звезда в двадцать пять масс. По умолчанию она исчезает без вспышки. Что изменится, если коллапс сделать ярким?',
    config: () => dyingConfig({ m: 25, fuelTime: 0.2, seed: 'collapse-0001', scenario: 'collapse' }),
    task: { kind: 'star.supernova', args: { star: 'b0001' } },
    view: { speed: 0.25, radius: 6, metric: 'luminosity', select: 'b0001' },
  },
  cloud: {
    group: 'Звёзды',
    title: 'Рождение звезды',
    text: 'Тёплое облако остывает, сжимается и отдаёт часть газа звезде. Найдите условие, при котором звезда не родится.',
    config: () => cloudConfig(),
    task: null,
    view: { speed: 2, radius: 6, metric: 'mass', select: 'b0001' },
  },
  merger: {
    group: 'Звёзды',
    title: 'Слияние нейтронных звёзд',
    text: 'Две нейтронные звезды падают друг на друга. Детекторы на разных расстояниях услышат удар в разное время.',
    config: () => mergerConfig(),
    task: null,
    view: { speed: 0.5, radius: 2.5 },
  },
  galaxies: {
    group: 'Галактики',
    title: 'Слияние галактик',
    text: 'Две галактики идут на сближение. Газ тормозит их, и пара становится одной. Сколько газа при этом потеряется?',
    knobs: {
      impact: { label: 'Прицельное расстояние', unit: 'L', def: 1.5, min: 0, max: 8 },
      speed: { label: 'Скорость сближения', unit: 'L/T', def: 1.2, min: 0.1, max: 12 },
      gas: { label: 'Газа в каждой', unit: 'M', def: 0.3, min: 0, max: 3 },
    },
    config: q => galaxiesConfig(q),
    task: { kind: 'galaxy.encounter', args: { a: 'b0001', b: 'b0002' } },
    view: { speed: 1, radius: 7, metric: 'gas', select: 'b0001' },
  },
  flyby: {
    group: 'Галактики',
    title: 'Пролёт галактик',
    text: 'Те же галактики, но скорость больше: они проходят насквозь и расходятся, вытянув приливные хвосты.',
    config: () => galaxiesConfig({ speed: 6, seed: 'flyby-0001', scenario: 'flyby' }),
    task: { kind: 'galaxy.encounter', args: { a: 'b0001', b: 'b0002' } },
    view: { speed: 0.5, radius: 7, metric: 'gas', select: 'b0001' },
  },
  rotation: {
    group: 'Галактики',
    title: 'Тёмное гало',
    text: 'Звёзды на краю галактики обращаются быстрее, чем позволяет видимая масса. Уберите гало в копии и посмотрите, кто улетит.',
    config: () => rotationConfig(),
    task: null,
    view: { speed: 1, radius: 3, tab: 'diagram', diagram: 'rotation', select: 'b0001' },
  },
  cluster: {
    group: 'Галактики',
    title: 'Звёздное скопление',
    text: 'Четыреста звёзд, силы считает дерево. Сравните с точным расчётом в копии.',
    config: () => clusterConfig(),
    task: null,
    view: { speed: 0.5, radius: 4, metric: 'drift' },
  },
  bigbang: {
    group: 'Космос',
    title: 'Горячее начало',
    text: 'Плотный горячий газ расширяется, остывает и собирается в гало. Почему у первых звёзд нет планет?',
    config: () => bigbangConfig(),
    task: null,
    view: { speed: 0.5, radius: 16, metric: 'contrast' },
  },
  starless: {
    group: 'Космос',
    title: 'Вселенная без звёзд',
    text: 'Мир, в котором звёзды появляются сами. Измените расширение или охлаждение в копии так, чтобы их не стало.',
    config: () => starlessConfig(),
    task: { kind: 'cosmos.starless', args: { epoch: 8 } },
    view: { speed: 1, radius: 8, metric: 'contrast' },
  },
  steady: {
    group: 'Космос',
    title: 'Стационарный мир',
    text: 'Расширение вечно, а плотность не падает: вещество рождается. Отключите источник в копии.',
    config: () => cosmic('steady', { expansion: 'exponential', hubble: 0.15, source: 'on' }, { markers: MARKERS }),
    task: null,
    view: { speed: 1, radius: 9, metric: 'density' },
  },
  cyclic: {
    group: 'Космос',
    title: 'Циклический мир',
    text: 'Расстояния растут, убывают и возвращаются через период. Возвращается ли сам мир?',
    config: () => cosmic('cyclic', { expansion: 'cyclic', cycB: 0.5, cycP: 10 }, { markers: MARKERS }),
    task: null,
    view: { speed: 1, radius: 8, metric: 'separation' },
  },
  inflation: {
    group: 'Космос',
    title: 'Инфляция',
    text: 'Шесть e-кратных расширений за единицу времени, выход и горячая фаза. Найдите на графике момент выхода и посмотрите, что стало с температурой фона.',
    config: () =>
      cosmic(
        'inflation',
        { expansion: 'inflation', inflH: 6, inflN: 6, inflHeat: 1e6, temp0: 1e6 },
        { markers: MARKERS.map(x => x.map(v => v * 0.02)) }
      ),
    task: null,
    view: { speed: 0.2, radius: 8, metric: 'lnScale' },
  },
  lambda: {
    group: 'Космос',
    title: 'Тёмная энергия',
    text: 'Вещество тормозит расширение, Λ ускоряет. Когда одно сменяет другое?',
    config: () => cosmic('lambda', { expansion: 'lcdm', hubble: 0.3, omegaM: 0.8 }, { markers: MARKERS }),
    task: null,
    view: { speed: 0.5, radius: 9, metric: 'hubble', tab: 'diagram', diagram: 'shares' },
  },
  ages: {
    group: 'Космос',
    title: 'Три эпохи',
    text: 'Инфляция растягивает рябь плотности, горячая фаза её охлаждает, а потом расширение снова ускоряется. Сдвиньте в копии доли вещества и Λ: когда начнётся последняя эпоха?',
    config: () =>
      cosmic(
        'ages',
        {
          expansion: 'inflation',
          inflH: 6,
          inflN: 2,
          inflExit: 'shares',
          inflHeat: 3000,
          hubble: 0.5,
          omegaM: 0.3,
          omegaR: 0.1,
          temp0: 3000,
          structure: 'on',
          rho0: 400,
        },
        { grid: { n: 24, size: 2, amplitude: 0.5, slope: -2, temperature: 3000 } }
      ),
    task: null,
    view: { speed: 0.5, radius: 8, metric: 'hubble' },
  },
  multiverse: {
    group: 'Космос',
    title: 'Несколько областей',
    text: 'Три мира со своими законами и часами. Измените что-нибудь в A: узнает ли об этом B?',
    config: () => multiverseConfig(),
    task: null,
    view: { speed: 1, radius: 9, metric: 'separation', select: 'd1' },
  },
  genesis: {
    group: 'Жизнь',
    title: 'Самозарождение',
    text: 'Тёплая планета с водой и без жизни. Возникнет ли она сама — и удержится ли? Меняйте условия в копиях.',
    config: () => genesisConfig(),
    task: { kind: 'life.genesis', args: { body: 'b0002', window: 10, generations: 3 } },
    view: { speed: 1, metric: 'population', select: 'b0002', tab: 'chart' },
  },
  waste: {
    group: 'Жизнь',
    title: 'Собственные отходы',
    text: 'Единственная линия живёт светом и ничего не перерабатывает. Посмотрите, чем это кончится, и добавьте разлагателей в копии.',
    config: () => wasteConfig(),
    task: null,
    view: { speed: 1, metric: 'waste', select: 'b0002', tab: 'chart' },
  },
  ladder: {
    group: 'Жизнь',
    title: 'Учебная лестница',
    text: 'Стадии заданы заранее: зарождение, общество, техника наступают по расписанию. Сравните с «Самозарождением», где ничего не обещано.',
    config: () => ladderConfig(),
    task: null,
    view: { speed: 1, metric: 'population', select: 'b0002', tab: 'chart' },
  },
  lastlight: {
    group: 'Общества',
    title: 'Последний свет',
    text: 'Солнцу двух поселений осталось гореть пять единиц времени. Рядом светит другая звезда. Кого и когда успеют вывезти?',
    config: () => lastLightConfig(),
    task: { kind: 'society.lastlight', args: { star: 'b0001', after: 5, people: 0.8, records: 0.8 } },
    view: { speed: 1, radius: 16, metric: 'people', select: 'b0003' },
  },
  observatories: {
    group: 'Общества',
    title: 'Две обсерватории',
    text: 'Гигант вот-вот взорвётся. Ближняя обсерватория поймёт это первой. Оборвите канал в копии и сравните судьбу дальней колонии.',
    config: () => observatoriesConfig(),
    task: { kind: 'society.warning', args: { near: 'g0001', far: 'g0002' } },
    view: { speed: 0.25, radius: 70, metric: 'people', select: 'b0003' },
  },
  question: {
    group: 'Общества',
    title: 'Ошибочная гипотеза',
    text: 'Астрономы уверены, что их солнце неизменно. Скоро оно перестанет быть таким. Когда они это заметят?',
    config: () => questionConfig(),
    task: { kind: 'society.question', args: { group: 'g0001', deadline: 20 } },
    view: { speed: 1, metric: 'missPrediction', select: 'b0002' },
  },
  theseus: {
    group: 'Субъекты',
    title: 'Корабль Тесея',
    text: 'Один субъект на пяти носителях. Замените их по одному, снимите копию, прервите процесс — и спросите каждый критерий, тот ли он ещё.',
    config: () => theseusConfig(),
    task: { kind: 'mind.ship', args: { subject: 's0001' } },
    view: { speed: 0.5, metric: 'subjects', select: 'b0002' },
  },
  nested: {
    group: 'Вложенные миры',
    title: 'Мир в мире',
    text: 'Группа считает собственный маленький мир и платит за каждый его шаг. Хватит ли запаса, чтобы потомок прожил свою историю и ответил на сообщение?',
    config: () => nestedConfig(),
    task: { kind: 'nest.history', args: { group: 'g0001', history: 15, people: 0.5, deadline: 12 } },
    view: { speed: 0.5, radius: 4, metric: 'nestTime', select: 'b0002' },
  },
  carriers: {
    group: 'Вложенные миры',
    title: 'Другие носители',
    text: 'Плазменный узел в звезде, сеть планет и рой пылинок — формы с объявленными правилами устойчивости, обмена и гибели. Что погибнет первым, если погасить свет?',
    config: () => carriersConfig(),
    task: null,
    view: { speed: 1, radius: 3, metric: 'formsAlive', select: 'b0001' },
  },
  trace: {
    group: 'Роли',
    title: 'След вмешательства',
    text: 'К колонии летит камень. Спасите её в пределах бюджета — и так, чтобы обсерватория ничего не заподозрила.',
    config: () => traceConfig(),
    task: { kind: 'trace.rescue', args: { group: 'g0001', people: 100, epoch: 8 } },
    view: { speed: 0.5, radius: 3, select: 'b0002' },
  },
  hidden: {
    group: 'Роли',
    title: 'Скрытый мир',
    text: 'Вы видите одно светило и свои пробы. Что ещё есть в этом мире? Постройте модель и проверьте её на отложенном опыте.',
    config: () => hiddenConfig(),
    task: { kind: 'study.solve', args: {} },
    view: { speed: 0.5, radius: 4 },
  },
  inner: {
    group: 'Роли',
    title: 'Взгляд изнутри',
    text: 'Вы решаете за одно сообщество и знаете только то, что есть в его архиве. Объясните своё солнце и успейте рассказать соседям.',
    config: () => innerConfig(),
    task: { kind: 'inner.explain', args: {} },
    view: { speed: 0.5, radius: 4 },
  },
  idealism: {
    group: 'Парадигмы',
    title: 'Два сообщества',
    text: 'Идеализм: общая вещь — то, о чём согласно записали несколько потоков опыта. Долина видит гору, побережье — нет. Что выйдет из встречи?',
    config: () => idealismConfig(),
    task: null,
    view: { speed: 2, radius: 6, metric: 'commonThings' },
  },
  panpsychism: {
    group: 'Парадигмы',
    title: 'Десять элементов',
    text: 'Панпсихизм: две группы элементов со своим внутренним состоянием и мост между ними. Усильте мост, потом разорвите.',
    config: () => panpsychismConfig(),
    task: null,
    view: { speed: 1, radius: 7, metric: 'netSubjects' },
  },
  process: {
    group: 'Парадигмы',
    title: 'Корабль как процесс',
    text: 'Процессуальная философия: вещь — цепь событий. Части сменятся все до одной. Остановите процесс, снимите копию и спросите три критерия.',
    config: () => processConfig(),
    task: null,
    view: { speed: 1, radius: 6, metric: 'sameMatter' },
  },
  information: {
    group: 'Парадигмы',
    title: 'Сеть автоматов',
    text: 'Информационная онтология: расстояние — это задержка. Отправьте одно и то же сообщение по цепочке, а в копии добавьте рёбра.',
    config: () => informationConfig(),
    task: null,
    view: { speed: 0.5, radius: 6, metric: 'lastDelay' },
  },
  emergentism: {
    group: 'Парадигмы',
    title: 'Целое и части',
    text: 'Эмерджентизм: шесть носителей слева, шесть справа. Включите обратное действие в копии: изменит ли целое свои части?',
    config: () => emergentismConfig(),
    task: null,
    view: { speed: 2, radius: 6, metric: 'exchanges' },
  },
  holography: {
    group: 'Парадигмы',
    title: 'Запись на границе',
    text: 'Голографический принцип как модель кодирования: сколько меток в объёме различит граница? Добавьте шестую метку.',
    config: () => holographyConfig(),
    task: null,
    view: { speed: 1, radius: 5, metric: 'neededBits' },
  },
  twolevel: {
    group: 'Парадигмы',
    title: 'Два уровня и ℏ',
    text: 'Вероятность найти систему на втором уровне колеблется с периодом 2πℏ/ΔE. Измените ℏ в копии.',
    config: () => twolevelConfig(),
    task: null,
    view: { speed: 1, radius: 5, metric: 'upChance' },
  },
  agent: {
    group: 'Парадигмы',
    title: 'Агент с целью',
    text: 'Агент строит прогноз на несколько ходов и идёт к лучшему из них. С коротким прогнозом он попадёт в тупик. Увеличьте горизонт в копии.',
    config: () => agentConfig(),
    task: null,
    view: { speed: 1, radius: 4, metric: 'goalDistance' },
  },
  comet: {
    group: 'Системы',
    title: 'Испаряющаяся комета',
    text: 'Пока комета теплее 290 K, струи газа тормозят её; холодная летит свободно. Закон один, а действует по состоянию тела. Как меняется орбита от оборота к обороту и чем это кончится?',
    config: () => cometConfig(),
    task: null,
    view: { speed: 0.5, radius: 3, metric: 'temperature', select: 'b0002' },
  },
  current: {
    group: 'Системы',
    title: 'Местный закон',
    text: 'Внутри шара тела тормозятся, снаружи законы прежние. Одна планета проходит сквозь него, другая нет. Измените границы или срок действия в копии.',
    config: () => currentConfig(),
    task: null,
    view: { speed: 1, radius: 3, metric: 'e', select: 'b0002' },
  },
  wormhole: {
    group: 'Системы',
    title: 'Червоточина',
    text: 'Планета влетает в тоннель и выходит у чужого солнца. Что станет с ней, если разрушить выход, пока она в пути?',
    config: () => wormholeConfig(),
    task: null,
    view: { speed: 0.5, radius: 3, select: 'b0002', follow: true },
  },
  string: {
    group: 'Системы',
    title: 'Космическая струна',
    text: 'Тяжёлая нить искажает орбиты. Сделайте её украшением в копии и сравните.',
    config: () => stringConfig(),
    task: null,
    view: { speed: 0.5, radius: 5, select: 'b0002' },
  },
  branes: {
    group: 'Космос',
    title: 'Браны',
    text: 'Два слоя сближаются, касаются и расходятся. Без касания обмена нет, при касании сумма запасов прежняя.',
    config: () => branesConfig(),
    task: null,
    view: { speed: 2, radius: 6, metric: 'braneA' },
  },
  quantum: {
    group: 'Космос',
    title: 'Квантовая геометрия',
    text: 'Геометрия мира переходит между конечными состояниями по матрице вероятностей. Сравните долю в ансамбле с ожиданием.',
    config: () => quantumConfig(),
    task: null,
    view: { speed: 1, radius: 6, metric: 'quantumSpread' },
  },
  splitmind: {
    group: 'Субъекты',
    title: 'Разделённый разум',
    text: 'Две половины почти не связаны. Усильте мост — получится один субъект. Ослабьте — и память придётся делить.',
    config: () => splitMindConfig(),
    task: { kind: 'mind.split', args: { a: 'c0001', b: 'c0004' } },
    view: { speed: 0.5, radius: 3, metric: 'subjects', select: 'b0002' },
  },
};
export { solarConfig };
export { nestedConfig, carriersConfig };
export * from './party.js';
export {
  genesisConfig,
  wasteConfig,
  ladderConfig,
  lastLightConfig,
  observatoriesConfig,
  questionConfig,
  theseusConfig,
  splitMindConfig,
};

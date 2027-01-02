// Начальные миры с жизнью, субъектами и обществами (§9, §11.4).
import { circularSpeed } from '../systems/orbit.js';

const ORBITAL = 'orbital.dimensionless.v1';
const star = (m, more = {}) => ({ kind: 'star', name: 'Солнце', m, x: [0, 0, 0], v: [0, 0, 0], ...more });
/** Планета на круговой орбите вокруг тела массы m, стоящего в from и летящего со скоростью u. */
const planet = (name, m, d, climate = {}, from = [0, 0, 0], u = [0, 0, 0]) => ({
  kind: 'planet',
  name,
  m: 1e-5,
  r: 0.005,
  x: [from[0] + d, from[1], from[2]],
  v: [u[0], u[1] + circularSpeed(1, m, d), u[2]],
  climate: { north: 288, south: 288, ...climate },
});

/** Безжизненная планета с водой: первая жизнь появится сама или не появится вовсе. */
export const genesisConfig = ({ lambda0 = 0.5, seed = 'genesis-0001', ...params } = {}) => ({
  profile: ORBITAL,
  seed,
  scenario: 'genesis',
  params: { climate: 'on', life: 'on', lambda0, ...params },
  bodies: [star(1, { r: 0.03 }), planet('Колыбель', 1, 1)],
});

/** Мир, где отходы никто не перерабатывает: единственная линия отравит себя сама. recycler добавляет разлагателей. */
export const wasteConfig = ({ recycler = false, seed = 'waste-0001' } = {}) => ({
  profile: ORBITAL,
  seed,
  scenario: 'waste',
  params: { climate: 'on', life: 'on', lambda0: 0, mutation: 0, recycle: 0, wasteRate: 0.5, wasteLimit: 0.3 },
  bodies: [star(1, { r: 0.03 }), planet('Болото', 1, 1)],
  life: [
    {
      body: 'b0002',
      water: 1,
      lines: [
        { n: 40, traits: { spores: 0 } },
        ...(recycler ? [{ n: 10, traits: { guild: 'decomposer', spores: 0 } }] : []),
      ],
    },
  ],
});

/** Учебная лестница: зарождение и общество наступают по расписанию, а не возникают. */
export const ladderConfig = ({ seed = 'ladder-0001' } = {}) => ({
  ...genesisConfig({ seed, life: 'script', lambda0: 0, society: 'on' }),
  scenario: 'ladder',
});

/** «Последний свет»: звезда людей вот-вот сойдёт с главной последовательности, у соседней свет ещё надолго. */
export const lastLightConfig = ({
  fuelTime = 5,
  goal = 'know',
  seed = 'lastlight-0001',
  tech = ['writing', 'optics', 'power', 'radio', 'physics', 'flight'],
} = {}) => {
  const tau0 = 400,
    M = 2,
    N = 1,
    gap = 24,
    v = Math.sqrt((M + N) / gap),
    A = [(-gap * N) / (M + N), 0, 0],
    B = [(gap * M) / (M + N), 0, 0],
    u = [0, (-v * N) / (M + N), 0],
    w = [0, (v * M) / (M + N), 0];
  return {
    profile: ORBITAL,
    seed,
    scenario: 'lastlight',
    params: { evolution: 'on', climate: 'on', society: 'on', tau0, starRadius: 0.01, c: 20, probeSpeed: 6 },
    bodies: [
      { ...star(M, { name: 'Старое солнце' }), x: A, v: u, star: { fuel: (M ** 3 / tau0) * fuelTime } },
      { ...star(N, { name: 'Молодое солнце' }), x: B, v: w },
      planet('Дом', M, 2.83, {}, A, u),
      planet('Убежище', N, 1, {}, B, w),
    ],
    society: {
      groups: [
        { name: 'Город', body: 'b0003', people: 400, energy: 60, goal, tech },
        { name: 'Деревня', body: 'b0003', people: 120, energy: 10, goal: 'survive', tech: ['writing'] },
      ],
      links: [{ a: 'g0001', b: 'g0002' }],
    },
  };
};

/** Две обсерватории: ближняя видит вспышку первой; успеет ли укрыться дальняя, решает канал между ними. */
export const observatoriesConfig = ({ link = true, c = 200, seed = 'observatories-0001' } = {}) => {
  const tau0 = 400,
    M = 10,
    at = (name, d, climate) => planet(name, M, d, climate);
  return {
    profile: ORBITAL,
    seed,
    scenario: 'observatories',
    params: {
      evolution: 'on',
      climate: 'on',
      society: 'on',
      collapse: 'bright',
      tau0,
      starRadius: 0.002,
      c,
      instrumentNoise: 0.02,
      frontLimit: 1e-4,
    },
    bodies: [
      star(M, { name: 'Гигант', star: { fuel: (M ** 3 / tau0) * 1 } }),
      at('Ближняя', 30, { north: 290, south: 290, capacity: 0.01 }),
      at('Дальняя', 60, { internal: 0.01, capacity: 0.1 }),
    ],
    society: {
      groups: [
        {
          name: 'Ближняя обсерватория',
          body: 'b0002',
          people: 200,
          energy: 12,
          tech: ['writing', 'optics', 'power', 'radio', 'physics'],
        },
        {
          name: 'Дальняя колония',
          body: 'b0003',
          people: 150,
          energy: 2,
          goal: 'survive',
          tech: ['writing', 'power', 'radio'],
        },
      ],
      links: link ? [{ a: 'g0001', b: 'g0002' }] : [],
    },
  };
};

/** Группа с простыми приборами у звезды, которая вот-вот начнёт меняться. fuelTime — сколько ей ещё гореть ровно. */
export const questionConfig = ({ fuelTime = 3, noise = 0.05, seed = 'question-0001' } = {}) => ({
  profile: ORBITAL,
  seed,
  scenario: 'question',
  params: { evolution: 'on', climate: 'on', society: 'on', tau0: 400, starRadius: 0.01, c: 50, instrumentNoise: noise },
  bodies: [star(1.5, { star: { fuel: (1.5 ** 3 / 400) * fuelTime } }), planet('Наблюдатели', 1.5, 1.837)],
  society: { groups: [{ name: 'Астрономы', body: 'b0002', people: 200, energy: 10, tech: ['writing'] }] },
});

const ring = (ids, strength) => ids.map((a, i) => ({ a, b: ids[(i + 1) % ids.length], strength }));
/** «Корабль Тесея»: один субъект на пяти носителях. */
export const theseusConfig = ({ seed = 'theseus-0001' } = {}) => ({
  profile: ORBITAL,
  seed,
  scenario: 'theseus',
  bodies: [star(1, { r: 0.03 }), planet('Корабль', 1, 1)],
  minds: {
    carriers: ['Киль', 'Мачта', 'Руль', 'Парус', 'Якорь'].map(name => ({ name, body: 'b0002' })),
    links: ring(['c0001', 'c0002', 'c0003', 'c0004', 'c0005'], 1),
    records: [
      ['c0001', 'Отплытие'],
      ['c0002', 'Первый шторм'],
      ['c0003', 'Поворот у мыса'],
      ['c0004', 'Штиль'],
      ['c0005', 'Возвращение'],
    ].map(([carrier, text]) => ({ carrier, text })),
  },
});
/** «Разделённый разум»: две крепкие тройки и слабый мост между ними. */
export const splitMindConfig = ({ bridge = 0.1, seed = 'splitmind-0001' } = {}) => ({
  profile: ORBITAL,
  seed,
  scenario: 'splitmind',
  bodies: [star(1, { r: 0.03 }), planet('Левая', 1, 1), planet('Правая', 1, 1.6)],
  minds: {
    carriers: [
      ...['Л1', 'Л2', 'Л3'].map(name => ({ name, body: 'b0002' })),
      ...['П1', 'П2', 'П3'].map(name => ({ name, body: 'b0003' })),
    ],
    links: [
      ...ring(['c0001', 'c0002', 'c0003'], 1),
      ...ring(['c0004', 'c0005', 'c0006'], 1),
      { a: 'c0003', b: 'c0004', strength: bridge },
    ],
    records: [
      { carrier: 'c0001', text: 'Закат' },
      { carrier: 'c0005', text: 'Рассвет' },
    ],
  },
});

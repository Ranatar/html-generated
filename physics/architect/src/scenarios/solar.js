// Учебная Солнечная система: средние элементы орбит на эпоху J2000, округлённые. Это не эфемерида: положения
// планет на небе сегодня по ней не предсказать, а периоды, порядок и взаимные возмущения — можно.
import { greenhouseFor } from '../laws/climate.js';
import { add, scale } from '../core/vec.js';

const RAD = Math.PI / 180,
  KM = 1 / 149597870.7;
/**
 * a — большая полуось (а. е.), e — эксцентриситет, i — наклон, node — узел, peri — долгота перицентра, L — средняя
 * долгота (градусы), m — масса (Солнц), r — радиус (км), T — средняя температура (K), A — альбедо, tilt — наклон оси,
 * lag — тепловая инерция (лет), Q — внутренний поток в долях поглощённого.
 */
export const PLANETS = [
  {
    name: 'Меркурий',
    a: 0.3871,
    e: 0.2056,
    i: 7.0,
    node: 48.3,
    peri: 77.5,
    L: 252.3,
    m: 1.66e-7,
    r: 2440,
    T: 440,
    A: 0.09,
    tilt: 0,
    lag: 0.05,
    Q: 0,
  },
  {
    name: 'Венера',
    a: 0.7233,
    e: 0.0068,
    i: 3.39,
    node: 76.7,
    peri: 131.6,
    L: 182.0,
    m: 2.448e-6,
    r: 6052,
    T: 737,
    A: 0.76,
    tilt: 177,
    lag: 5,
    Q: 0,
  },
  {
    name: 'Земля',
    a: 1.0,
    e: 0.0167,
    i: 0,
    node: 0,
    peri: 102.9,
    L: 100.5,
    m: 3.003e-6,
    r: 6371,
    T: 288,
    A: 0.306,
    tilt: 23.4,
    lag: 0.5,
    Q: 0,
  },
  {
    name: 'Марс',
    a: 1.5237,
    e: 0.0934,
    i: 1.85,
    node: 49.6,
    peri: 336.0,
    L: 355.5,
    m: 3.227e-7,
    r: 3390,
    T: 210,
    A: 0.25,
    tilt: 25.2,
    lag: 0.1,
    Q: 0,
  },
  {
    name: 'Юпитер',
    a: 5.203,
    e: 0.0484,
    i: 1.3,
    node: 100.5,
    peri: 14.7,
    L: 34.4,
    m: 9.548e-4,
    r: 69911,
    T: 165,
    A: 0.34,
    tilt: 3.1,
    lag: 30,
    Q: 0.7,
  },
  {
    name: 'Сатурн',
    a: 9.537,
    e: 0.0539,
    i: 2.49,
    node: 113.7,
    peri: 92.6,
    L: 50.0,
    m: 2.859e-4,
    r: 58232,
    T: 134,
    A: 0.34,
    tilt: 26.7,
    lag: 60,
    Q: 0.8,
  },
  {
    name: 'Уран',
    a: 19.19,
    e: 0.0473,
    i: 0.77,
    node: 74.0,
    peri: 171.0,
    L: 313.2,
    m: 4.366e-5,
    r: 25362,
    T: 76,
    A: 0.3,
    tilt: 97.8,
    lag: 100,
    Q: 0.06,
  },
  {
    name: 'Нептун',
    a: 30.07,
    e: 0.0086,
    i: 1.77,
    node: 131.8,
    peri: 45.0,
    L: 304.9,
    m: 5.151e-5,
    r: 24622,
    T: 72,
    A: 0.29,
    tilt: 28.3,
    lag: 100,
    Q: 1.6,
  },
];

/** Положение и скорость относительно Солнца по элементам орбиты (уравнение Кеплера). */
export function fromElements({ a, e, i, node, peri, L }, mu) {
  const M = ((L - peri) % 360) * RAD,
    w = (peri - node) * RAD,
    O = node * RAD,
    I = i * RAD;
  let E = M;
  for (let k = 0; k < 50; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const q = Math.sqrt(1 - e * e),
    n = Math.sqrt(mu / a ** 3),
    x = a * (Math.cos(E) - e),
    y = a * q * Math.sin(E),
    k = (a * n) / (1 - e * Math.cos(E)),
    vx = -k * Math.sin(E),
    vy = k * q * Math.cos(E);
  const P = [
    Math.cos(O) * Math.cos(w) - Math.sin(O) * Math.sin(w) * Math.cos(I),
    Math.sin(O) * Math.cos(w) + Math.cos(O) * Math.sin(w) * Math.cos(I),
    Math.sin(w) * Math.sin(I),
  ];
  const Q = [
    -Math.cos(O) * Math.sin(w) - Math.sin(O) * Math.cos(w) * Math.cos(I),
    -Math.sin(O) * Math.sin(w) + Math.cos(O) * Math.cos(w) * Math.cos(I),
    Math.cos(w) * Math.sin(I),
  ];
  return { x: add(scale(P, x), scale(Q, y)), v: add(scale(P, vx), scale(Q, vy)) };
}

function climate(p) {
  const flux = 1 / (4 * Math.PI * p.a * p.a * Math.sqrt(1 - p.e * p.e)),
    internal = (p.Q * (1 - p.A) * flux) / 4;
  const greenhouse = greenhouseFor(p.T, flux, { albedo: p.A, internal }),
    k = 3.3153e-12 * (1 - greenhouse),
    slope = 4 * k * p.T ** 3;
  return {
    albedo: p.A,
    greenhouse,
    internal,
    capacity: slope * p.lag,
    exchange: slope * 0.5,
    tilt: p.tilt,
    node: 90,
    north: p.T,
    south: p.T,
    flux,
  };
}

/** Мир в системе центра масс: Солнце движется навстречу планетам. */
export function solarConfig({ seed = 'solar-0001', G = 39.47841760435743, planets = PLANETS, epoch = null } = {}) {
  const sun = { kind: 'star', name: 'Солнце', m: 1, r: 0.00465047, x: [0, 0, 0], v: [0, 0, 0], star: { fuel: 0.54 } };
  const bodies = [
    sun,
    ...planets.map(p => ({
      kind: 'planet',
      name: p.name,
      m: p.m,
      r: p.r * KM,
      ...fromElements(p, G * (1 + p.m)),
      climate: climate(p),
    })),
  ];
  const M = bodies.reduce((s, b) => s + b.m, 0),
    c = [0, 1, 2].map(k => bodies.reduce((s, b) => s + b.m * b.x[k], 0) / M),
    u = [0, 1, 2].map(k => bodies.reduce((s, b) => s + b.m * b.v[k], 0) / M);
  return {
    profile: 'planetary.v1',
    seed,
    scenario: 'solar',
    params: epoch ? { evolution: 'on', tau0: epoch } : {},
    bodies: bodies.map(b => ({ ...b, x: b.x.map((v, k) => v - c[k]), v: b.v.map((v, k) => v - u[k]) })),
  };
}

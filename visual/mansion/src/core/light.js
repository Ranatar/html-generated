// Свет как функция даты и часа. Те же числа идут в запекание и в рендер.
import { DAY, PLACE, sunDirection, skyDirection, declination } from './sun.js';
/** Опорные даты запекания (день года): равноденствие, зимнее и летнее солнцестояние. */
export const DATES = { eq: DAY.dayOfYear, win: 355, sum: 172 };
export const EQ = DATES.eq;
export const sunAt = (hour, day = EQ) => sunDirection({ dayOfYear: day, hour });
/** Пять опорных солнечных часов даты: после восхода, утро, полдень, после полудня, перед закатом. */
export function bakeHours(day) {
  const R = Math.PI / 180,
    d = declination(day) * R,
    p = PLACE.lat * R,
    H0 = Math.acos(Math.max(-1, Math.min(1, -Math.tan(p) * Math.tan(d)))) / R / 15,
    rise = 12 - H0;
  return [rise + 0.55, (rise + 12) / 2, 12, (36 - rise) / 2, 24 - rise - 0.55].map(h => Math.round(h * 1000) / 1000);
}
/** Между какими опорными датами лежит день: по склонению солнца. t — доля второй. */
export function datePair(day) {
  const d = declination(day),
    w = declination(DATES.win),
    e = declination(DATES.eq),
    s = declination(DATES.sum);
  return d <= e
    ? { a: 'win', b: 'eq', t: Math.max(0, Math.min(1, (d - w) / (e - w))) }
    : { a: 'eq', b: 'sum', t: Math.max(0, Math.min(1, (d - e) / (s - e))) };
}
/** Опорные часы, общие для смеси двух дат. */
export function blendHours(day) {
  const { a, b, t } = datePair(day),
    A = bakeHours(DATES[a]),
    B = bakeHours(DATES[b]);
  return A.map((h, i) => h + (B[i] - h) * t);
}
const s = sunAt(DAY.hour);
export const SUN = { dir: s.dir, elevation: s.elevation, color: [3.6, 3.0, 2.25] };
export const MOON = { color: [0.62, 0.7, 0.92], power: 0.011 }; // полная Луна в долях полуденного солнца
// Небо — яркость, видимая глазом; в тех же единицах, что и E вершины.
export const SKY = { zenith: [0.34, 0.52, 0.86], horizon: [0.98, 0.95, 0.88], ground: [0.2, 0.19, 0.14] };
export const LAMP_TINT = [1, 0.66, 0.38];
export const RANGE = { sky: 1.2, sun: 1.2, lamp: 2.4 }; // верх шкалы 8-битного канала (корень из доли)
/** Опорные состояния неба по высоте солнца в градусах. tint — цвет солнца относительно полуденного. */
const KEYS = [
  {
    el: -24,
    sky: [0.03, 0.042, 0.085],
    sun: 0,
    tint: [1, 0.5, 0.25],
    lamp: 1,
    fire: 1.45,
    out: 1.9,
    in: 1.15,
    plan: 1.3,
    planOut: 1.5,
    zenith: [0.004, 0.007, 0.022],
    horizon: [0.03, 0.035, 0.06],
    fog: [0.025, 0.028, 0.04],
    stars: 1.25,
    jet: [0.07, 0.075, 0.1],
  },
  {
    el: -11,
    sky: [0.05, 0.075, 0.14],
    sun: 0,
    tint: [1, 0.5, 0.25],
    lamp: 1,
    fire: 1.4,
    out: 1.7,
    in: 1.2,
    plan: 1.3,
    planOut: 1.4,
    zenith: [0.012, 0.022, 0.065],
    horizon: [0.17, 0.105, 0.1],
    fog: [0.05, 0.045, 0.06],
    stars: 1,
    jet: [0.09, 0.09, 0.12],
  },
  {
    el: -3,
    sky: [0.17, 0.19, 0.3],
    sun: 0,
    tint: [1, 0.42, 0.2],
    lamp: 0.75,
    fire: 1.2,
    out: 1.5,
    in: 1.5,
    plan: 1.7,
    planOut: 0.9,
    zenith: [0.05, 0.085, 0.22],
    horizon: [0.62, 0.34, 0.22],
    fog: [0.26, 0.19, 0.19],
    stars: 0.25,
    jet: [0.25, 0.25, 0.3],
  },
  {
    el: 3,
    sky: [0.42, 0.42, 0.5],
    sun: 0.32,
    tint: [1, 0.5, 0.24],
    lamp: 0.42,
    fire: 0.9,
    out: 1.12,
    in: 2.1,
    plan: 2.6,
    planOut: 0.45,
    zenith: [0.12, 0.22, 0.46],
    horizon: [0.95, 0.62, 0.38],
    fog: [0.62, 0.5, 0.42],
    stars: 0,
    jet: [0.6, 0.55, 0.52],
  },
  {
    el: 13,
    sky: [0.8, 0.8, 0.84],
    sun: 0.78,
    tint: [1, 0.76, 0.54],
    lamp: 0.22,
    fire: 0.7,
    out: 0.84,
    in: 2.5,
    plan: 3.6,
    planOut: 0.22,
    zenith: [0.17, 0.35, 0.7],
    horizon: [0.97, 0.82, 0.62],
    fog: [0.78, 0.74, 0.67],
    stars: 0,
    jet: [0.78, 0.8, 0.8],
  },
  {
    el: 28,
    sky: [1, 1.02, 1.06],
    sun: 1,
    tint: [1, 1, 1],
    lamp: 0.16,
    fire: 0.6,
    out: 0.74,
    in: 2.7,
    plan: 4.2,
    planOut: 0.17,
    zenith: [0.2, 0.4, 0.8],
    horizon: [0.96, 0.9, 0.78],
    fog: [0.8, 0.81, 0.78],
    stars: 0,
    jet: [0.8, 0.86, 0.9],
  },
];
const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t);
/** Фаза Луны 0…1 (0 — новолуние, 0.5 — полнолуние) по моменту времени. */
export function moonPhase(date) {
  const ms = (date instanceof Date ? date : new Date(date)).getTime(),
    d = (ms - Date.UTC(2000, 0, 6, 18, 14)) / 86400000,
    m = 29.530588853;
  return (((d / m) % 1) + 1) % 1;
}
/** Луна: направление, освещённая доля диска и куда смотрит освещённый край. */
export function moonAt(hour, day, phase) {
  const lon = (2 * Math.PI * (day - 81)) / 365.25 + phase * 2 * Math.PI,
    decl = 23.44 * Math.sin(lon) + 5.1 * Math.sin(lon * 1.0749),
    H = (hour - 12) * 15 - phase * 360;
  const m = skyDirection(decl, H),
    lit = (1 - Math.cos(phase * 2 * Math.PI)) / 2;
  return { ...m, lit, waxing: phase < 0.5 };
}
/** Состояние света: небо, солнце, Луна, лампы, экспозиции и веса запечённых отскоков. day — день года, phase — фаза Луны, hours — опорные часы запечённого света. */
export function atmosphere(hour, day = EQ, phase = 0.5, hours = null) {
  const sun = sunAt(hour, day),
    e = sun.elevation;
  let i = 1;
  while (i < KEYS.length - 1 && e > KEYS[i].el) i++;
  const A = KEYS[i - 1],
    B = KEYS[i],
    t = Math.max(0, Math.min(1, (e - A.el) / (B.el - A.el))),
    o = { hour, day, elevation: e, dir: sun.dir };
  for (const k in A) if (k !== 'el') o[k] = mix(A[k], B[k], t);
  const H = hours || blendHours(day),
    w = H.map(() => 0);
  if (hour <= H[0]) w[0] = 1;
  else if (hour >= H[H.length - 1]) w[H.length - 1] = 1;
  else {
    let j = 0;
    while (hour > H[j + 1]) j++;
    const f = (hour - H[j]) / (H[j + 1] - H[j]);
    w[j] = 1 - f;
    w[j + 1] = f;
  }
  o.weights = w;
  o.bounce = o.sun * 0.85;
  // Луна светит, когда солнце ушло: прямой свет с тенью и немного неба
  const moon = moonAt(hour, day, phase),
    night = Math.max(0, Math.min(1, (-e - 4) / 8)),
    up = Math.max(0, Math.min(1, moon.elevation / 8));
  o.moon = { ...moon, k: night * up * moon.lit };
  o.sky = o.sky.map((v, k) => v + o.moon.k * 0.09 * MOON.color[k]);
  return o;
}
export const HOURS = { min: 0, max: 24, day: DAY.hour, evening: 20.5 };
export const clockText = h => {
  const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};
/** День года по дате (1 января — 1). */
export const dayOfYear = d =>
  Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 86400000);
/** Три календарные даты в году, когда часы в столовой идут верно: 7 апреля, 13 июля, 18 октября (месяцы с нуля). */
export const TRUE_DATES = [[3, 7], [6, 13], [9, 18]];
const trueDate = (year, day) => {
  const d = new Date(year, 0, day);
  return TRUE_DATES.some(([m, n]) => d.getMonth() === m && d.getDate() === n);
};
/** Ночь «на 7 апреля»: с полудня 6-го до полудня 7-го часы идут верно. day — номер дня года, hour — час сцены. */
export const clockTrue = (day, year, hour) => (hour >= 12 ? trueDate(year, day + 1) : trueDate(year, day));
/** Напольные часы в столовой идут по-своему: каждый день своё отставание, от двух до девяти с лишним часов. Ход верный, время чужое — кроме трёх ночей в году. */
export const clockHour = (hour, day = 0, year = 2027) => {
  if (clockTrue(day, year, hour)) return hour;
  const k = ((day * 7919 + year * 31) % 97) / 97;
  return hour - 2 - 7.6 * k;
};
/** Сколько ударов отбивают часы: по их собственному циферблату. */
export const clockStrikes = (hour, day, year) => {
  const h = ((Math.round(clockHour(hour, day, year)) % 12) + 12) % 12;
  return h === 0 ? 12 : h;
};

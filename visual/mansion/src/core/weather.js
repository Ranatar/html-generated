// Погода и время года как функции даты и часа. Одна и та же дата и час всегда дают одну и ту же погоду:
// сутки делятся на трёхчасовые отрезки, у каждого — своё состояние, на стыке они плавно перетекают.
export const KINDS = ['clear', 'cloudy', 'rain', 'storm', 'fog', 'snow'];
export const KIND_TITLE = {
  auto: 'Сама',
  clear: 'Ясно',
  cloudy: 'Облачно',
  rain: 'Дождь',
  storm: 'Гроза',
  fog: 'Туман',
  snow: 'Снег',
};
/** Вид погоды в долях: облака, дождь, гроза, туман, снегопад, ветер. */
const LOOK = {
  clear: { cloud: 0.05, rain: 0, storm: 0, fog: 0, snow: 0, wind: 0.15 },
  cloudy: { cloud: 0.75, rain: 0, storm: 0, fog: 0.1, snow: 0, wind: 0.35 },
  rain: { cloud: 0.95, rain: 0.8, storm: 0, fog: 0.25, snow: 0, wind: 0.5 },
  storm: { cloud: 1, rain: 1, storm: 1, fog: 0.2, snow: 0, wind: 0.95 },
  fog: { cloud: 0.6, rain: 0, storm: 0, fog: 1, snow: 0, wind: 0.05 },
  snow: { cloud: 0.9, rain: 0, storm: 0, fog: 0.35, snow: 1, wind: 0.3 },
};
const FIELDS = Object.keys(LOOK.clear);
/** Вероятности видов погоды по сезонам. */
const ODDS = {
  winter: { clear: 0.32, cloudy: 0.3, rain: 0.04, storm: 0, fog: 0.12, snow: 0.22 },
  spring: { clear: 0.4, cloudy: 0.3, rain: 0.2, storm: 0.05, fog: 0.05, snow: 0 },
  summer: { clear: 0.58, cloudy: 0.18, rain: 0.08, storm: 0.16, fog: 0, snow: 0 },
  autumn: { clear: 0.34, cloudy: 0.3, rain: 0.2, storm: 0.03, fog: 0.13, snow: 0 },
};
export const season = day =>
  day < 80 || day >= 355 ? 'winter' : day < 172 ? 'spring' : day < 266 ? 'summer' : 'autumn';
const hash = (a, b) => {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const BLOCK = 3;
/** Вид погоды отрезка: соседние отрезки чаще повторяют друг друга. n — номер отрезка от начала года. */
function blockKind(year, n) {
  const day = Math.floor((n * BLOCK) / 24) + 1,
    o = ODDS[season(day)],
    stay = hash(year * 7 + 1, n) < 0.55 && n > 0;
  if (stay) return blockKind(year, n - 1);
  let r = hash(year, n),
    k = 'clear';
  for (const q of KINDS) {
    if (r < o[q]) {
      k = q;
      break;
    }
    r -= o[q];
  }
  return k;
}
const smooth = t => t * t * (3 - 2 * t);
/** Погода в день года day и час hour; year нужен, чтобы годы различались. */
export function weatherAt(year, day, hour) {
  const t = (day - 1) * 24 + hour,
    n = Math.floor(t / BLOCK),
    f = t / BLOCK - n,
    a = LOOK[blockKind(year, n)],
    b = LOOK[blockKind(year, n + 1)],
    k = smooth(Math.max(0, (f - 0.8) / 0.2)),
    o = {};
  for (const q of FIELDS) o[q] = a[q] + (b[q] - a[q]) * k;
  o.kind = k < 0.5 ? blockKind(year, n) : blockKind(year, n + 1);
  return o;
}
/** Погода, выбранная вручную. */
export const fixedWeather = kind => ({ ...LOOK[kind], kind });
/** Мокрая земля: дождь за последние часы, сохнет за три-четыре часа. */
export function wetness(year, day, hour, fixed = null) {
  if (fixed) return fixed === 'rain' || fixed === 'storm' ? 1 : 0;
  let w = 0;
  for (let k = 12; k >= 0; k--) {
    const h = hour - k * 0.5,
      d = day + Math.floor(h / 24),
      r = weatherAt(year, d, ((h % 24) + 24) % 24).rain;
    w = Math.max(r, w * Math.exp(-0.5 / 3.5));
  }
  return Math.min(1, w);
}
/** Снег на земле: зимой лежит, ранней весной тает; снегопад досыпает. */
export function snowCover(year, day, hour, fixed = null) {
  const base = day >= 340 || day < 45 ? 1 : day >= 320 ? (day - 320) / 20 : day < 75 ? (75 - day) / 30 : 0;
  const falling = fixed ? (fixed === 'snow' ? 1 : 0) : weatherAt(year, day, hour).snow;
  return Math.min(1, Math.max(base, falling * 0.8));
}
/** Листва лиственных деревьев: доля листьев и осенний цвет. */
export function foliage(day) {
  const leaf = day < 85 ? 0 : day < 125 ? (day - 85) / 40 : day < 300 ? 1 : day < 335 ? 1 - (day - 300) / 35 : 0;
  const autumn = day < 250 ? 0 : day < 300 ? (day - 250) / 50 : 1,
    spring = day > 85 && day < 150 ? 1 - Math.abs(day - 115) / 35 : 0;
  const bloom = day < 110 ? 0 : day < 140 ? (day - 110) / 30 : day < 280 ? 1 : day < 310 ? 1 - (day - 280) / 30 : 0;
  return {
    leaf: Math.max(0, Math.min(1, leaf)),
    autumn: Math.max(0, Math.min(1, autumn)),
    spring: Math.max(0, spring),
    bloom,
  };
}
/** Холод для инея на стёклах: зима, ночь и раннее утро. */
export function frost(day, hour) {
  const cold = day >= 330 || day < 60 ? 1 : day >= 305 ? (day - 305) / 25 : day < 85 ? (85 - day) / 25 : 0,
    h = (hour + 24 - 4) % 24,
    night = h < 6 ? 1 : h < 10 ? 1 - ((h - 6) / 4) * 0.6 : h > 14 ? Math.min(1, 0.4 + ((h - 14) / 6) * 0.6) : 0.4;
  return Math.max(0, Math.min(1, cold * night));
}
/** Небо и свет под облаками: солнце гаснет, небо сереет, туман гуще. Меняет объект атмосферы. */
export function weatherAir(m, w, flash = 0) {
  const c = w.cloud,
    grey = v => v.reduce((a, b) => a + b, 0) / 3;
  m.sun *= Math.max(0, Math.min(1, 1 - 1.15 * c));
  m.bounce *= 1 - 0.85 * c;
  const g = grey(m.sky);
  m.sky = m.sky.map(v => (v + (g - v) * 0.7 * c) * (1 - 0.35 * c) * (1 + 6 * flash));
  m.zenith = m.zenith.map(v => {
    const q = grey(m.zenith);
    return (v + (q * 1.3 - v) * 0.8 * c) * (1 - 0.25 * c);
  });
  m.horizon = m.horizon.map(v => {
    const q = grey(m.horizon);
    return (v + (q - v) * 0.75 * c) * (1 - 0.2 * c);
  });
  m.fog = m.fog.map(v => {
    const q = grey(m.fog);
    return v + (q * 1.05 - v) * 0.7 * Math.max(c, w.fog);
  });
  m.fogK = 1 + 4.5 * w.fog * w.fog + 0.7 * w.rain + 0.9 * w.snow;
  m.stars *= 1 - c;
  m.out *= 1 + 0.35 * c;
  m.in *= 1 + 0.2 * c;
  // снег отражает свет впятеро сильнее земли и травы: снаружи глаз прищуривается, а вид в окно из комнаты
  // приглушается (местное привыкание глаза) — иначе всё за стеклом уходит в белое
  const snow = Math.max(0, Math.min(1, w.cover || 0)),
    lit = Math.max(0, Math.min(1, m.sun / 1.5 + 0.35));
  m.out /= 1 + 0.85 * snow * lit;
  m.window = 1 / (1 + 1.1 * snow * lit);
  return m;
}

// Звёздные законы (§6.4) — чистые функции. Светимость, радиус, температура и срок считаются вместе из массы и стадии.
// Это игровая таблица: L = m³, запас топлива ∝ m, срок τ₀/m². Единица светимости — звезда массы 1.

export const STAR_RANGE = [0.5, 30];
export const GIANT_SHARE = 0.1;   // длительность расширения в долях срока главной последовательности
export const GIANT_LIGHT = 100;   // во сколько раз светимость вырастает к концу расширения
export const GIANT_SIZE = 100;    // во сколько раз вырастает радиус
const T_SUN = 5772;

export const inRange = (m) => m >= STAR_RANGE[0] && m <= STAR_RANGE[1];
export const lifetime = (m, tau0) => tau0 / (m * m);
export const burnRate = (m, tau0) => m * m * m / tau0;          // расход запаса в единицах массы
export const giantTime = (m, tau0) => GIANT_SHARE * lifetime(m, tau0);

/** Судьба по массе перед расширением. */
export function fate(m, collapse = 'quiet') {
  if (m < 8) return { kind: 'whitedwarf', event: 'star.whitedwarf', bright: false };
  if (m < 20) return { kind: 'neutronstar', event: 'star.supernova', bright: true };
  return collapse === 'bright' ? { kind: 'blackhole', event: 'star.supernova', bright: true } : { kind: 'blackhole', event: 'star.collapsed', bright: false };
}
/** Масса остатка: не больше доступной; всё остальное уходит в газ. */
export function remnantMass(kind, m, bright) {
  if (kind === 'whitedwarf') return Math.min(m, 1.35, 0.45 + 0.11 * m);
  if (kind === 'neutronstar') return Math.min(m, 1.4);
  return bright ? 0.4 * m : m;
}
export function remnantRadius(kind, m, p) {
  if (kind === 'whitedwarf') return p.starRadius * 0.01;
  if (kind === 'neutronstar') return p.horizon * m * 3;
  return p.horizon * m;
}

/** Свойства звезды: {L, R, T}. При выключенной эволюции радиус остаётся заданным. */
export function starState(m, star, p) {
  const s = star.phase === 'giant' ? star.progress : 0;
  const L = m * m * m * GIANT_LIGHT ** s;
  const R = Math.pow(m, 0.8) * (1 + (GIANT_SIZE - 1) * s);
  return { L, R: R * (p.starRadius ?? 0.01), T: T_SUN * Math.pow(L, 0.25) / Math.sqrt(R) };
}

const WD_LIGHT = 0.03, WD_COOL = 0.02; // начальная светимость остатка и время остывания в долях τ₀
export const dwarfLight = (age, tau0) => WD_LIGHT * Math.pow(1 + age / (WD_COOL * tau0), -1.4);
export const dwarfTemperature = (age, tau0) => 25000 * Math.pow(1 + age / (WD_COOL * tau0), -0.35);
/** Доля массы, светящаяся за единицу времени при аккреции: L = 1000 · расход / эпоха. */
export const quasarLight = (q, m) => (q.gas > 0 ? 1000 * q.rate * (m > q.gas ? m - q.gas : q.gas) : 0);

/** Светимость любого тела. Тёмные тела и выключенные источники дают ноль. */
export function luminosity(b, p) {
  if (b.star) return b.m * b.m * b.m * (b.star.phase === 'giant' ? GIANT_LIGHT ** b.star.progress : 1);
  if (b.dwarf) return dwarfLight(b.dwarf.age, p.tau0);
  if (b.quasar) return quasarLight(b.quasar, b.m);
  if (b.cloud) return b.cloud.glow;
  return 0;
}

/** Что ждёт звезду: срок и остаток — для инспектора и предпросмотра. */
export function outlook(b, p) {
  if (!b.star) return null;
  const s = b.star, main = s.phase === 'main' ? s.fuel / burnRate(b.m, p.tau0) : 0;
  const giant = s.phase === 'main' ? giantTime(b.m, p.tau0) : (1 - s.progress) * giantTime(s.progenitor, p.tau0);
  const m = s.phase === 'main' ? b.m : s.progenitor, f = fate(m, p.collapse);
  return { main, giant, total: main + giant, ...f, remnant: remnantMass(f.kind, b.m, f.bright), modelled: inRange(b.m) };
}

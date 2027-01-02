// Звёздные законы (§6.4) — чистые функции. Светимость, радиус, температура и срок считаются вместе из массы и стадии.
// Это игровая таблица: L = m³, запас топлива ∝ m, срок τ₀/m². Единица светимости — звезда массы 1.

import { COEFFICIENTS } from './coefficients.js';

const K = COEFFICIENTS.stars;
export const STAR_RANGE = [K.massLeast, K.massMost];
export const GIANT_SHARE = K.giantShare; // длительность расширения в долях срока главной последовательности
export const GIANT_LIGHT = K.giantLight; // во сколько раз светимость вырастает к концу расширения
export const GIANT_SIZE = K.giantSize; // во сколько раз вырастает радиус
const T_SUN = K.surface;

export const inRange = m => m >= STAR_RANGE[0] && m <= STAR_RANGE[1];
export const lifetime = (m, tau0) => tau0 / (m * m);
export const burnRate = (m, tau0) => (m * m * m) / tau0; // расход запаса в единицах массы
export const giantTime = (m, tau0) => GIANT_SHARE * lifetime(m, tau0);

/** Судьба по массе перед расширением. */
export function fate(m, collapse = 'quiet') {
  if (m < K.neutronFrom) return { kind: 'whitedwarf', event: 'star.whitedwarf', bright: false };
  if (m < K.holeFrom) return { kind: 'neutronstar', event: 'star.supernova', bright: true };
  return collapse === 'bright'
    ? { kind: 'blackhole', event: 'star.supernova', bright: true }
    : { kind: 'blackhole', event: 'star.collapsed', bright: false };
}
/** Масса остатка: не больше доступной; всё остальное уходит в газ. */
export function remnantMass(kind, m, bright) {
  if (kind === 'whitedwarf') return Math.min(m, K.dwarfMost, K.dwarfBase + K.dwarfSlope * m);
  if (kind === 'neutronstar') return Math.min(m, K.neutronMass);
  return bright ? K.brightHole * m : m;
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
  return { L, R: R * (p.starRadius ?? 0.01), T: (T_SUN * Math.pow(L, 0.25)) / Math.sqrt(R) };
}

const WD_LIGHT = K.dwarfLight,
  WD_COOL = K.dwarfCool; // начальная светимость остатка и время остывания в долях τ₀
export const dwarfLight = (age, tau0) => WD_LIGHT * Math.pow(1 + age / (WD_COOL * tau0), -1.4);
export const dwarfTemperature = (age, tau0) => 25000 * Math.pow(1 + age / (WD_COOL * tau0), -0.35);
/** Доля массы, светящаяся за единицу времени при аккреции: L = 1000 · расход / эпоха. */
export const quasarLight = (q, m) => (q.gas > 0 ? K.quasarLight * q.rate * (m > q.gas ? m - q.gas : q.gas) : 0);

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
  const s = b.star,
    main = s.phase === 'main' ? s.fuel / burnRate(b.m, p.tau0) : 0;
  const giant = s.phase === 'main' ? giantTime(b.m, p.tau0) : (1 - s.progress) * giantTime(s.progenitor, p.tau0);
  const m = s.phase === 'main' ? b.m : s.progenitor,
    f = fate(m, p.collapse);
  return {
    main,
    giant,
    total: main + giant,
    ...f,
    remnant: remnantMass(f.kind, b.m, f.bright),
    modelled: inRange(b.m),
  };
}

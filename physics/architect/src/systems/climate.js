// Климат: поток от всех источников, затмения, два полушария, неявный шаг, учёт стресса.
import { SimError } from './gravity.js';
import { luminosity } from '../laws/stellar.js';
import { heatStep, shaded } from '../laws/climate.js';
import { addScaled, dot, norm, scale, sub } from '../core/vec.js';

const RAD = Math.PI / 180;
/** Направление северного полюса планеты. */
export const poleOf = c => [
  Math.sin(c.tilt * RAD) * Math.cos(c.node * RAD),
  Math.sin(c.tilt * RAD) * Math.sin(c.node * RAD),
  Math.cos(c.tilt * RAD),
];

export const lightSources = (bodies, p) => bodies.map(b => ({ b, L: luminosity(b, p) })).filter(s => s.L > 0);

/** Доля света источника, дошедшая до планеты: тела между ними закрывают часть диска. */
export function visibleShare(planet, source, bodies) {
  const to = sub(source.x, planet.x),
    d2 = dot(to, to),
    d = Math.sqrt(d2);
  const disks = [];
  for (const o of bodies) {
    if (o === planet || o === source || !(o.r > 0)) continue;
    const q = sub(o.x, planet.x),
      along = dot(q, to) / d;
    if (along <= 0 || along >= d) continue;
    const off = addScaled(q, to, -along / d); // смещение поперёк луча; всё в угловых размерах, видимых с планеты
    if (norm(off) / along < source.r / d + o.r / along) disks.push({ r: o.r / along, at: scale(off, 1 / along) });
  }
  return disks.length ? 1 - shaded(source.r / d, disks, scale(to, 1 / d)) : 1;
}

/** Поток на планете и его распределение по полушариям. */
export function fluxAt(planet, sources, bodies, p) {
  const pole = poleOf(planet.climate);
  let total = 0,
    north = 0,
    south = 0,
    strongest = null,
    top = 0;
  for (const { b, L } of sources) {
    if (b === planet) continue;
    const to = sub(b.x, planet.x),
      soft = b.cloud ? b.cloud.scale ** 2 : 0,
      d2 = Math.max(dot(to, to), planet.r * planet.r) + soft;
    if (!(d2 > 0)) continue;
    let F = L / (4 * Math.PI * d2);
    if (p.eclipses === 'on' && b.r > 0) F *= visibleShare(planet, b, bodies);
    const s = dot(pole, to) / Math.sqrt(d2);
    total += F;
    north += F * (1 + s);
    south += F * (1 - s);
    if (F > top) {
      top = F;
      strongest = b.id;
    }
  }
  return { total, north, south, strongest };
}

/** Доля такта, на которой температура пересекла границу диапазона. */
function crossing(c, mean) {
  const was = (c.north + c.south) / 2,
    edge = Math.max(was, mean) >= c.hot && Math.min(was, mean) <= c.hot ? c.hot : c.cold;
  return mean === was ? 1 : Math.max(0, Math.min(1, (edge - was) / (mean - was)));
}

/** source — чей свет греет планету сейчас; погасший источник помнится, пока не скажется его потеря. */
export function runClimate(bodies, p, h, airs = null) {
  if (p.climate !== 'on') return { bodies, events: [], light: new Map() };
  const events = [],
    sources = lightSources(bodies, p);
  const alive = new Set(sources.map(s => s.b.id)),
    light = new Map();
  const next = bodies.map(b => {
    if (!b.climate) return b;
    const c = b.climate,
      F = fluxAt(b, sources, bodies, p),
      air = airs?.get(b.id) ?? 0,
      t = heatStep(air ? { ...c, greenhouse: Math.min(0.9999, c.greenhouse + air) } : c, F.north, F.south, h);
    if (!(t.residual < 1e-3))
      throw new SimError('climate.step', `Тепловой баланс планеты «${b.name}» не сошёлся.`, {
        id: b.id,
        residual: t.residual,
      });
    light.set(b.id, { north: F.north, south: F.south });
    const mean = (t.north + t.south) / 2,
      inside = mean >= c.cold && mean <= c.hot;
    if (inside !== c.inside)
      events.push({
        kind: inside ? 'climate.entered' : 'climate.left',
        participants: [b.id],
        ruleId: 'climate.heat',
        fraction: crossing(c, mean),
        because: [F.strongest, c.source],
        facts: {
          temperature: mean,
          cold: c.cold,
          hot: c.hot,
          flux: F.total,
          before: c.flux,
          stress: c.stress,
          source: F.strongest,
        },
      });
    return {
      ...b,
      climate: {
        ...c,
        north: t.north,
        south: t.south,
        flux: F.total,
        inside,
        stress: inside ? 0 : c.stress + h,
        source: alive.has(c.source) || inside !== c.inside || !c.source ? F.strongest : c.source,
      },
    };
  });
  return { bodies: next, events, light };
}
export const meanTemperature = c => (c.north + c.south) / 2;

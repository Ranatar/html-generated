// Климат: поток от всех источников, затмения, два полушария, неявный шаг, учёт стресса.
import { luminosity } from '../laws/stellar.js';
import { heatStep, covered } from '../laws/climate.js';
import { dot, sub } from '../core/vec.js';

const RAD = Math.PI / 180;
/** Направление северного полюса планеты. */
export const poleOf = (c) => [Math.sin(c.tilt * RAD) * Math.cos(c.node * RAD), Math.sin(c.tilt * RAD) * Math.sin(c.node * RAD), Math.cos(c.tilt * RAD)];

export const lightSources = (bodies, p) => bodies.map((b) => ({ b, L: luminosity(b, p) })).filter((s) => s.L > 0);

/** Доля света источника, дошедшая до планеты: тела между ними закрывают часть диска. */
export function visibleShare(planet, source, bodies) {
  const to = sub(source.x, planet.x), d2 = dot(to, to), d = Math.sqrt(d2);
  let free = 1;
  for (const o of bodies) {
    if (o === planet || o === source || !(o.r > 0)) continue;
    const q = sub(o.x, planet.x), along = dot(q, to) / d;
    if (along <= 0 || along >= d) continue;
    const off = Math.sqrt(Math.max(0, dot(q, q) - along * along));
    // угловые радиусы звезды и заслона, видимые с планеты
    free = Math.min(free, 1 - covered(source.r / d, o.r / along, off / along));
  }
  return free;
}

/** Поток на планете и его распределение по полушариям. */
export function fluxAt(planet, sources, bodies, p) {
  const pole = poleOf(planet.climate);
  let total = 0, north = 0, south = 0, strongest = null, top = 0;
  for (const { b, L } of sources) {
    if (b === planet) continue;
    const to = sub(b.x, planet.x), soft = b.cloud ? b.cloud.scale ** 2 : 0, d2 = Math.max(dot(to, to), planet.r * planet.r) + soft;
    if (!(d2 > 0)) continue;
    let F = L / (4 * Math.PI * d2);
    if (p.eclipses === 'on' && b.r > 0) F *= visibleShare(planet, b, bodies);
    const s = dot(pole, to) / Math.sqrt(d2);
    total += F; north += F * (1 + s); south += F * (1 - s);
    if (F > top) { top = F; strongest = b.id; }
  }
  return { total, north, south, strongest };
}

export function runClimate(bodies, p, h) {
  if (p.climate !== 'on') return { bodies, events: [] };
  const events = [], sources = lightSources(bodies, p);
  const next = bodies.map((b) => {
    if (!b.climate) return b;
    const c = b.climate, F = fluxAt(b, sources, bodies, p), t = heatStep(c, F.north, F.south, h);
    const mean = (t.north + t.south) / 2, inside = mean >= c.cold && mean <= c.hot;
    if (inside !== c.inside) events.push({ kind: inside ? 'climate.entered' : 'climate.left', participants: [b.id], ruleId: 'climate.heat', because: F.strongest, facts: { temperature: mean, cold: c.cold, hot: c.hot, flux: F.total, before: c.flux, stress: c.stress, source: F.strongest } });
    return { ...b, climate: { ...c, north: t.north, south: t.south, flux: F.total, inside, stress: inside ? 0 : c.stress + h } };
  });
  return { bodies: next, events };
}
export const meanTemperature = (c) => (c.north + c.south) / 2;

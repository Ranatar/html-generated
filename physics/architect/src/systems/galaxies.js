// Встречи галактик: газ при перекрытии гасит относительную скорость и сдувается в общее облако.
// Приливный обмен: пока пара перекрывается, каждая отдаёт другой часть звёзд и газа — тем больше, чем та тяжелее.
// Слияние — не пересечение центров, а условие: пара связана и перекрывается дольше заданного времени.
import { add, addScaled, sub, scale, dot, cross, norm } from '../core/vec.js';
import { cmpId } from '../core/ids.js';
import { massParts, pairKernel } from './gravity.js';
import { hitTime } from './contacts.js';

export const extent = b => 3 * b.galaxy.gasScale;
export const overlapOf = (a, b) => Math.max(0, 1 - norm(sub(b.x, a.x)) / (extent(a) + extent(b)));
/** Энергия относительного движения пары с учётом профилей плотности. */
export function pairEnergy(a, b, G, epsilon) {
  const d = sub(b.x, a.x),
    v = sub(b.v, a.v),
    red = (a.m * b.m) / (a.m + b.m);
  return 0.5 * red * dot(v, v) - G * pairKernel(massParts(a), a.m, massParts(b), b.m, dot(d, d), epsilon * epsilon).u;
}

const rebuilt = (b, gas) => {
  const g = { ...b.galaxy, gas };
  return { ...b, galaxy: g, m: g.stars + g.gas + g.halo + g.core };
};

/** Перенести массу δ с импульсом от тела к облаку: положение центра масс, импульс и момент сохраняются. */
function pour(cloud, b, d) {
  const M = cloud.m + d,
    x = scale(addScaled(scale(cloud.x, cloud.m), b.x, d), 1 / M),
    v = scale(addScaled(scale(cloud.v, cloud.m), b.v, d), 1 / M);
  const before = add(scale(cross(cloud.x, cloud.v), cloud.m), scale(cross(b.x, b.v), d)),
    after = scale(cross(x, v), M);
  return { ...cloud, m: M, x, v, spin: add(cloud.spin, sub(before, after)) };
}

/** Звёзды и газ, которые прилив за время h переносит от a к b; доля растёт с перекрытием и с массой притягивающей. */
const pulled = (a, b, o, rate, h) => {
  const k = -Math.expm1(((-rate * o * b.m) / (a.m + b.m)) * h);
  return { stars: a.galaxy.stars * k, gas: a.galaxy.gas * k };
};
/** Галактика to приняла q от from: центр масс, импульс и момент сохраняются, разница скоростей уходит в тепло. */
function take(to, from, q) {
  const d = q.stars + q.gas;
  if (!(d > 0)) return to;
  const M = to.m + d,
    g = { ...to.galaxy, stars: to.galaxy.stars + q.stars, gas: to.galaxy.gas + q.gas },
    rel = sub(from.v, to.v);
  const x = scale(addScaled(scale(to.x, to.m), from.x, d), 1 / M),
    v = scale(addScaled(scale(to.v, to.m), from.v, d), 1 / M),
    L = add(scale(cross(to.x, to.v), to.m), scale(cross(from.x, from.v), d));
  return {
    ...to,
    x,
    v,
    m: g.stars + g.gas + g.halo + g.core,
    galaxy: g,
    spin: add(to.spin, sub(L, scale(cross(x, v), M))),
    heat: to.heat + ((0.5 * to.m * d) / M) * dot(rel, rel),
  };
}
const lose = (b, q) => {
  const g = { ...b.galaxy, stars: b.galaxy.stars - q.stars, gas: b.galaxy.gas - q.gas };
  return { ...b, galaxy: g, m: g.stars + g.gas + g.halo + g.core };
};

function unite(a, b, id) {
  const M = a.m + b.m,
    rel = sub(b.v, a.v),
    red = (a.m * b.m) / M,
    p = a.galaxy,
    q = b.galaxy;
  const size = (k, m) => {
    const s = p[m] + q[m];
    return s > 0 ? Math.sqrt((p[k] ** 2 * p[m] + q[k] ** 2 * q[m]) / s) * 1.2 : Math.max(p[k], q[k]);
  };
  return {
    id,
    line: id,
    kind: 'galaxy',
    name: `${a.name} + ${b.name}`.slice(0, 120),
    m: M,
    r: 0,
    x: scale(addScaled(scale(a.x, a.m), b.x, b.m), 1 / M),
    v: scale(addScaled(scale(a.v, a.m), b.v, b.m), 1 / M),
    spin: add(add(a.spin, b.spin), scale(cross(sub(b.x, a.x), rel), red)),
    heat: a.heat + b.heat + 0.5 * red * dot(rel, rel),
    parents: [a.id, b.id],
    tracer: false,
    galaxy: {
      stars: p.stars + q.stars,
      gas: p.gas + q.gas,
      halo: p.halo + q.halo,
      core: p.core + q.core,
      starScale: size('starScale', 'stars'),
      gasScale: size('gasScale', 'gas'),
      haloScale: size('haloScale', 'halo'),
    },
  };
}

/**
 * @param encounters [{a, b, since, held, cloud, gas, closest}] — идущие встречи, часть состояния мира
 * @returns {{bodies, born, events, encounters}}
 */
export function runGalaxies(bodies, encounters, p, h, tick, newId, before = bodies) {
  const list = bodies.filter(b => b.galaxy);
  if (list.length < 2 && !encounters.length) return { bodies, born: [], events: [], encounters };
  const live = new Map(bodies.map(b => [b.id, b])),
    born = new Map(),
    events = [],
    next = [];
  const old = new Map(before.map(b => [b.id, b.x]));
  const known = new Map(encounters.map(e => [e.a + e.b, e]));
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      const key = list[i].id + list[j].id;
      let a = live.get(list[i].id),
        b = live.get(list[j].id),
        e = known.get(key);
      known.delete(key);
      if (!a || !b) continue;
      const o = overlapOf(a, b),
        rel1 = sub(b.x, a.x),
        d = norm(rel1),
        rel0 = old.has(a.id) && old.has(b.id) ? sub(old.get(b.id), old.get(a.id)) : rel1,
        reach = extent(a) + extent(b);
      if (o === 0) {
        if (e)
          events.push({
            kind: 'galaxy.flyby',
            participants: [a.id, b.id, ...(e.cloud ? [e.cloud] : [])],
            ruleId: 'galaxy.encounter',
            fraction: 1 - (hitTime(rel1, rel0, reach) ?? 0),
            facts: {
              closest: e.closest,
              gasLost: e.gas - a.galaxy.gas - b.galaxy.gas,
              gasBefore: e.gas,
              lasted: (tick - e.since) * h,
              bound: pairEnergy(a, b, p.G, p.epsilon) < 0,
              ...(e.tide ? { tide: e.tide } : {}),
            },
          });
        continue;
      }
      let inside = h; // сколько времени этого такта пара перекрывалась
      if (!e) {
        const u = hitTime(rel0, rel1, reach) ?? 0;
        inside = h * (1 - u);
        e = { a: a.id, b: b.id, since: tick, held: 0, cloud: null, gas: a.galaxy.gas + b.galaxy.gas, closest: d };
        events.push({
          kind: 'galaxy.encounter',
          participants: [a.id, b.id],
          ruleId: 'galaxy.encounter',
          fraction: u,
          facts: { distance: d, speed: norm(sub(b.v, a.v)), energy: pairEnergy(a, b, p.G, p.epsilon) },
        });
      }
      e = { ...e, closest: Math.min(e.closest, d) };
      // торможение: относительная скорость гаснет по точному решению, импульс пары не меняется
      const ga = a.galaxy.gas,
        gb = b.galaxy.gas,
        M = a.m + b.m,
        red = (a.m * b.m) / M;
      const damp = ga > 0 && gb > 0 ? -Math.expm1(((-p.galaxyDrag * o * ((ga * gb) / (ga + gb))) / red) * h) : 0;
      if (damp > 0) {
        const rel = sub(b.v, a.v),
          e0 = 0.5 * red * dot(rel, rel),
          lost = e0 * (1 - (1 - damp) ** 2);
        // сила торможения не центральна: потерянный орбитальный момент закручивает сами галактики
        const twist = scale(cross(sub(b.x, a.x), rel), red * damp);
        a = {
          ...a,
          v: addScaled(a.v, rel, (damp * b.m) / M),
          heat: a.heat + (lost * b.m) / M,
          spin: addScaled(a.spin, twist, b.m / M),
        };
        b = {
          ...b,
          v: addScaled(b.v, rel, (-damp * a.m) / M),
          heat: b.heat + (lost * a.m) / M,
          spin: addScaled(b.spin, twist, a.m / M),
        };
      }
      // приливный обмен: обе заявки считаются по одному состоянию, поэтому порядок пары не важен
      if (p.galaxyTide > 0) {
        const out = pulled(a, b, o, p.galaxyTide, h),
          back = pulled(b, a, o, p.galaxyTide, h),
          a0 = a,
          b0 = b,
          [x, y] = e.tide ?? [0, 0];
        a = take(lose(a0, out), b0, back);
        b = take(lose(b0, back), a0, out);
        e = { ...e, tide: [x + out.stars + out.gas, y + back.stars + back.gas] };
      }
      // сдувание газа в общее облако
      const share = -Math.expm1(-p.galaxyStrip * o * h),
        gasA = a.galaxy.gas,
        gasB = b.galaxy.gas,
        da = gasA * share,
        db = gasB * share;
      if (da + db > 0) {
        let c = e.cloud && (live.get(e.cloud) ?? born.get(e.cloud));
        if (!c) {
          const id = newId();
          c = {
            id,
            line: id,
            kind: 'cloud',
            name: 'Сдутый газ',
            m: 0,
            r: 0,
            x: a.x,
            v: a.v,
            spin: [0, 0, 0],
            heat: 0,
            parents: [a.id, b.id],
            tracer: false,
            cloud: {
              scale: Math.max(a.galaxy.gasScale, b.galaxy.gasScale),
              temperature: 1e6,
              speed: 0,
              metal: 0.02,
              glow: 0,
              dense: 0,
              settled: true,
            },
          };
          e = { ...e, cloud: id };
          born.set(id, c);
        }
        if (da > 0) {
          c = pour(c, a, da);
          a = rebuilt(a, gasA - da);
        }
        if (db > 0) {
          c = pour(c, b, db);
          b = rebuilt(b, gasB - db);
        }
        if (born.has(c.id)) born.set(c.id, c);
        else live.set(c.id, c);
      }
      const bound = pairEnergy(a, b, p.G, p.epsilon) < 0;
      e = { ...e, held: bound ? e.held + inside : 0 };
      if (bound && e.held >= p.mergeTime) {
        const id = newId(),
          one = unite(a, b, id);
        live.delete(a.id);
        live.delete(b.id);
        live.set(id, one);
        events.push({
          kind: 'galaxy.merged',
          participants: [a.id, b.id, id, ...(e.cloud ? [e.cloud] : [])],
          ruleId: 'galaxy.merge',
          fraction: Math.max(0, Math.min(1, 1 - (e.held - p.mergeTime) / h)),
          facts: {
            closest: e.closest,
            gasBefore: e.gas,
            gasLost: e.gas - one.galaxy.gas,
            lasted: (tick - e.since) * h,
            held: e.held,
            mass: one.m,
            ...(e.tide ? { tide: e.tide } : {}),
            parents: [a, b].map(x => ({ id: x.id, name: x.name, m: x.m })),
          },
        });
        continue;
      }
      live.set(a.id, a);
      live.set(b.id, b);
      next.push(e);
    }
  return {
    bodies: [...live.values()].sort((x, y) => cmpId(x.id, y.id)),
    born: [...born.values()],
    events,
    encounters: next,
  };
}

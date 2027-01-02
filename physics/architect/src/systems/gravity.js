// Тяготение: прямой расчёт пар по общему снимку. Каждая пара считается один раз, силы противоположны.
// Протяжённые тела (галактики, гало, облака) — суммы шаров Пламмера: у каждой части масса m и размер a.
import { addScaled, dot, cross, vec, scale, add } from '../core/vec.js';
import { treeField } from './tree.js';

export class SimError extends Error {
  constructor(code, message, facts = {}) {
    super(message);
    this.code = code;
    this.facts = facts;
  }
}

const PC = 1.3; // размер шара Пламмера меньше «видимого» радиуса облака: половина массы лежит внутри 1,3a
/** Части протяжённого тела [[m, a], …] или null для точечного. */
export function massParts(b) {
  if (b.galaxy) {
    const g = b.galaxy;
    return [
      [g.stars, g.starScale], [g.gas, g.gasScale], [g.halo, g.haloScale], [g.core, 0.05 * g.starScale],
    ].filter(p => p[0] > 0);
  }
  if (b.halo) return [[b.m, b.halo.scale]];
  if (b.cloud) return [[b.m, b.cloud.scale / PC]];
  return null;
}

/** Сила и энергия пары на единицу G: f — множитель при векторе расстояния, u — потенциал (положительный). */
export function pairKernel(pa, ma, pb, mb, d2, e2) {
  let f = 0,
    u = 0;
  const A = pa ?? [[ma, 0]],
    B = pb ?? [[mb, 0]];
  for (const [m, a] of A)
    for (const [n, c] of B) {
      const s = d2 + e2 + a * a + c * c,
        r = Math.sqrt(s),
        k = (m * n) / r;
      u += k;
      f += k / s;
    }
  return { f, u };
}

/**
 * Ускорения тел. Массив должен быть упорядочен по ID: от порядка сложения зависят последние биты.
 * Трассеры (масса 0) чувствуют поле, но сами ничего не притягивают.
 * Заодно получаются sum.potential — потенциальная энергия — и sum.stiffness — наибольшее G(mᵢ+mⱼ)/d³,
 * квадрат самой быстрой частоты сближения: по нему выбираются подшаги. Трассеры его не поднимают:
 * их собственные значения лежат отдельно, в sum.dust.
 */
export function accelerations(bodies, G, epsilon, sum) {
  const n = bodies.length,
    a = new Float64Array(n * 3);
  const dust = new Float64Array(n);
  if (sum) {
    sum.potential = 0;
    sum.stiffness = 0;
    sum.dust = dust;
  }
  if (G === 0) return a;
  const e2 = epsilon * epsilon,
    heavy = [];
  let potential = 0,
    stiffness = 0;
  for (let i = 0; i < n; i++) if (bodies[i].m > 0) heavy.push(i);
  const parts = new Map();
  for (const i of heavy) {
    const p = massParts(bodies[i]);
    if (p) parts.set(i, p);
  }
  const act = (i, j) => {
    const p = bodies[i].x,
      q = bodies[j].x,
      mi = bodies[i].m,
      mj = bodies[j].m;
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      dz = q[2] - p[2],
      r2 = dx * dx + dy * dy + dz * dz;
    const pi = parts.get(i),
      pj = parts.get(j);
    let ki, kj, stiff;
    if (pi || pj) {
      // пробное тело массы 0 внутри протяжённого: сила на единицу массы
      const wi = mi || 1,
        wj = mj || 1,
        k = pairKernel(pi, wi, pj, wj, r2, e2),
        base = G * k.f;
      ki = mj ? base / wi : 0;
      kj = mi ? base / wj : 0;
      if (mi && mj) potential -= G * k.u;
      stiff = ki + kj;
    } else {
      const d2 = r2 + e2;
      if (d2 === 0 && !(mi && mj)) return; // трассер в самом центре: направления у силы нет
      if (d2 === 0)
        throw new SimError('gravity.coincident', `Центры тел ${bodies[i].id} и ${bodies[j].id} совпали.`, {
          a: bodies[i].id,
          b: bodies[j].id,
        });
      const d = Math.sqrt(d2),
        k = G / (d2 * d);
      potential -= (G * mi * mj) / d;
      ki = k * mj;
      kj = k * mi;
      stiff = k * (mi + mj);
    }
    if (mi && mj) {
      if (stiff > stiffness) stiffness = stiff;
    } else {
      const t = mi ? j : i;
      if (stiff > dust[t]) dust[t] = stiff;
    }
    a[i * 3] += dx * ki;
    a[i * 3 + 1] += dy * ki;
    a[i * 3 + 2] += dz * ki;
    a[j * 3] -= dx * kj;
    a[j * 3 + 1] -= dy * kj;
    a[j * 3 + 2] -= dz * kj;
  };
  for (let i = 0; i < n; i++) {
    if (bodies[i].m > 0) {
      for (let j = i + 1; j < n; j++) act(i, j);
    } else for (const j of heavy) if (j > i) act(i, j);
  }
  if (sum) {
    sum.potential = potential;
    sum.stiffness = stiffness;
  }
  return a;
}

/** Поле выбранным способом: прямым или деревом. */
export function fieldOf(bodies, params) {
  const sum = { potential: 0, stiffness: 0 };
  sum.acc =
    params.method === 'tree'
      ? treeField(bodies, params.G, params.epsilon, params.theta, sum)
      : accelerations(bodies, params.G, params.epsilon, sum);
  return sum;
}

/** Потенциальная энергия прямой суммой. */
export function potentialEnergy(bodies, G, epsilon) {
  const heavy = bodies.filter(b => b.m > 0),
    parts = heavy.map(massParts),
    e2 = epsilon * epsilon;
  let u = 0;
  for (let i = 0; i < heavy.length; i++)
    for (let j = i + 1; j < heavy.length; j++) {
      const p = heavy[i].x,
        q = heavy[j].x,
        dx = q[0] - p[0],
        dy = q[1] - p[1],
        dz = q[2] - p[2],
        r2 = dx * dx + dy * dy + dz * dz;
      u +=
        parts[i] || parts[j]
          ? pairKernel(parts[i], heavy[i].m, parts[j], heavy[j].m, r2, e2).u
          : (heavy[i].m * heavy[j].m) / Math.sqrt(r2 + e2);
    }
  return u === 0 ? 0 : -G * u;
}

/** Энергия, импульс, момент (с вращением тел) и центр масс. potential можно передать готовым. */
export function invariants(bodies, G, epsilon, known) {
  let kinetic = 0,
    mass = 0,
    heat = 0;
  let P = vec(0, 0, 0),
    L = vec(0, 0, 0),
    C = vec(0, 0, 0);
  for (const b of bodies) {
    heat += b.heat;
    if (b.m === 0) continue;
    kinetic += 0.5 * b.m * dot(b.v, b.v);
    mass += b.m;
    P = addScaled(P, b.v, b.m);
    L = add(addScaled(L, cross(b.x, b.v), b.m), b.spin);
    C = addScaled(C, b.x, b.m);
  }
  const potential = known ?? (G === 0 ? 0 : potentialEnergy(bodies, G, epsilon));
  return {
    kinetic,
    potential,
    heat,
    energy: kinetic + potential,
    mass,
    momentum: P,
    angular: L,
    center: mass > 0 ? scale(C, 1 / mass) : vec(0, 0, 0),
  };
}

/** Круговая скорость пробного тела на расстоянии r от тела b — кривая вращения. without — какие части не считать. */
export function rotationSpeed(b, r, G, without = []) {
  const g = b.galaxy;
  const src = g ? { ...b, galaxy: { ...g, ...Object.fromEntries(without.map(k => [k, 0])) } } : b;
  const parts = massParts(src) ?? [[b.m, 0]];
  return Math.sqrt(G * parts.reduce((s, [m, a]) => s + (m * r * r) / Math.pow(r * r + a * a, 1.5), 0));
}

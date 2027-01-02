// Двухтельная задача: начальные условия относительно центра масс и элементы относительной орбиты.
import { add, sub, scale, dot, cross, norm, unit } from '../core/vec.js';

/** Круговая относительная скорость; при ε > 0 — для смягчённой силы. */
export function circularSpeed(G, totalMass, r, epsilon = 0) {
  const d2 = r * r + epsilon * epsilon;
  return Math.sqrt((G * totalMass * r * r) / (d2 * Math.sqrt(d2)));
}

/** Положения и скорости двух тел вокруг неподвижного центра масс по относительным величинам (второе минус первое). */
export function barycentric(m1, m2, relX, relV) {
  const M = m1 + m2;
  return [
    { x: scale(relX, -m2 / M), v: scale(relV, -m2 / M) },
    { x: scale(relX, m1 / M), v: scale(relV, m1 / M) },
  ];
}

/** Элементы орбиты тела b относительно a (формулы §11.3, ε = 0). */
export function elements(a, b, G) {
  const mu = G * (a.m + b.m);
  const r = sub(b.x, a.x),
    v = sub(b.v, a.v);
  const d = norm(r),
    v2 = dot(v, v);
  const j = cross(r, v),
    h = norm(j);
  const energy = v2 / 2 - (mu > 0 ? mu / d : 0);
  const eVec = mu > 0 ? sub(scale(cross(v, j), 1 / mu), scale(r, 1 / d)) : null;
  const e = eVec ? norm(eVec) : Infinity;
  const p = mu > 0 ? (h * h) / mu : Infinity;
  const bound = mu > 0 && energy < 0;
  const axis = bound ? -mu / (2 * energy) : null;
  return {
    r,
    v,
    distance: d,
    speed: Math.sqrt(v2),
    energy,
    j,
    eVec,
    e,
    bound,
    semiMajor: axis,
    periapsis: mu > 0 ? p / (1 + e) : null,
    apoapsis: bound ? axis * (1 + e) : null,
    period: bound ? 2 * Math.PI * Math.sqrt((axis * axis * axis) / mu) : null,
    normal: unit(j),
  };
}

/** Скорость тела b на круговой орбите вокруг a в плоскости, заданной нормалью. */
export function circularVelocity(a, b, G, epsilon, normal = [0, 0, 1]) {
  const r = sub(b.x, a.x),
    d = norm(r);
  let t = cross(normal, r);
  if (norm(t) < 1e-12 * d) t = cross([1, 0, 0], r);
  return add(a.v, scale(unit(t), circularSpeed(G, a.m + b.m, d, epsilon)));
}

/** Вокруг чего обращается тело b: самая тесная связанная орбита вокруг тела тяжелее него; null — ни вокруг чего. */
export function hostOrbit(list, b, G) {
  if (!(G > 0) || b.galaxy || b.halo || b.cloud) return null;
  let best = null;
  for (const a of list) {
    if (a === b || !(a.m > b.m) || a.galaxy || a.halo || a.cloud) continue;
    const el = elements(a, b, G);
    if (el.bound && el.e < 1 && Number.isFinite(el.period) && (!best || el.period < best.period))
      best = { ...el, around: a.name, axis: (el.periapsis + el.apoapsis) / 2 };
  }
  return best;
}

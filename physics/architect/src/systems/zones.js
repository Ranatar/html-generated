// Местный закон (§8.2, 11.1): шар, внутри которого в заданное время тела тормозятся или получают постоянное ускорение.
// Закон внешний по отношению к телам, поэтому энергия и импульс, которые он вносит, идут во внешний счёт.
import { add, addScaled, cross, dot, norm, scale, sub } from '../core/vec.js';

/** Действует ли закон на такте, который начинается в t. */
export const acting = (z, t) => t >= z.from - 1e-9 && (z.until === null || t < z.until - 1e-9);
/** @returns {{bodies, energy, momentum, angular}} приращения внешнего счёта */
export function applyZones(list, bodies, t, h) {
  let energy = 0,
    momentum = [0, 0, 0],
    angular = [0, 0, 0];
  const live = list.filter(z => acting(z, t));
  if (!live.length) return { bodies, energy, momentum, angular };
  const out = bodies.map(b => {
    let v = b.v;
    for (const z of live) if (norm(sub(b.x, z.x)) <= z.r) v = addScaled(scale(v, Math.exp(-z.drag * h)), z.push, h);
    if (v === b.v) return b;
    if (b.m > 0) {
      const P = scale(sub(v, b.v), b.m);
      energy += 0.5 * b.m * (dot(v, v) - dot(b.v, b.v));
      momentum = add(momentum, P);
      angular = add(angular, cross(b.x, P));
    }
    return { ...b, v };
  });
  return { bodies: out, energy, momentum, angular };
}

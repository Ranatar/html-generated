// Случайные импульсы: приращение скорости σ√h на компоненту. Внесённые энергия и импульс идут во внешний счёт.
import { normal2 } from '../core/philox.js';
import { add, vec, dot, scale, cross } from '../core/vec.js';

export function applyKicks(bodies, { seed, tick, sigma, h, ledger }) {
  if (!(sigma > 0)) return bodies;
  const s = sigma * Math.sqrt(h);
  return bodies.map(b => {
    const at = { seed, system: 'kicks', lineage: b.line, kind: 'impulse', tick };
    const [x, y] = normal2(at),
      [z] = normal2({ ...at, sample: 1 });
    const dv = vec(x * s, y * s, z * s),
      v = add(b.v, dv);
    ledger.external.energy += 0.5 * b.m * (dot(v, v) - dot(b.v, b.v));
    ledger.external.momentum = add(ledger.external.momentum, scale(dv, b.m));
    ledger.external.angular = add(ledger.external.angular, scale(cross(b.x, dv), b.m));
    return { ...b, v };
  });
}

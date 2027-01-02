// Трассеры у тесного прохода: собственные мелкие подшаги в поле массивных тел, чей путь за подшаг — отрезок.
// Мир из-за трассера шаг не дробит: пробная частица не должна менять движение того, что она показывает.
import { sub } from '../core/vec.js';
import { KIND_INFO } from '../laws/components.js';
import { massParts } from './gravity.js';
import { hitTime } from './contacts.js';

/** Источники поля на один подшаг: откуда и куда идёт каждое массивное тело. */
export const sourcesOf = (from, to) =>
  from.flatMap((b, i) =>
    b.m > 0
      ? [
          {
            id: b.id,
            m: b.m,
            r: b.r,
            a: b.x,
            d: sub(to[i].x, b.x),
            parts: massParts(b),
            wide: !!KIND_INFO[b.kind].extended,
          },
        ]
      : []
  );

/**
 * @param b трассер в начале подшага, @param dt длина подшага, @param parts на сколько частей его можно делить, outer — внешнее поле (струны)
 * @returns {{body, hit: null|{t, by}}} t — доля подшага
 */
export function refine(b, sources, { dt, parts, G, epsilon, ratio, outer }) {
  const e2 = epsilon * epsilon;
  let x = b.x,
    v = b.v;
  const field = (p, u) => {
    let ax = 0,
      ay = 0,
      az = 0,
      stiff = 0;
    for (const s of sources) {
      const dx = s.a[0] + s.d[0] * u - p[0],
        dy = s.a[1] + s.d[1] * u - p[1],
        dz = s.a[2] + s.d[2] * u - p[2],
        r2 = dx * dx + dy * dy + dz * dz + e2;
      let f = 0;
      if (s.parts) for (const [m, a] of s.parts) f += m / (r2 + a * a) ** 1.5;
      else if (r2 > 0) f = s.m / (r2 * Math.sqrt(r2));
      ax += dx * f;
      ay += dy * f;
      az += dz * f;
      if (f > stiff) stiff = f;
    }
    if (!outer) return { a: [ax * G, ay * G, az * G], stiff: stiff * G };
    const o = outer(p);
    return { a: [ax * G + o.a[0], ay * G + o.a[1], az * G + o.a[2]], stiff: Math.max(stiff * G, o.stiff) };
  };
  let now = field(x, 0);
  for (let at = 0; at < parts;) {
    const need = dt * Math.sqrt(now.stiff) * ratio;
    let size = parts;
    while (size > 1 && (parts / size < need || at % size)) size /= 2;
    const h = (dt * size) / parts,
      u0 = at / parts,
      u1 = (at + size) / parts,
      half = h / 2,
      a = now.a;
    v = [v[0] + a[0] * half + 0, v[1] + a[1] * half + 0, v[2] + a[2] * half + 0];
    const y = [x[0] + v[0] * h + 0, x[1] + v[1] * h + 0, x[2] + v[2] * h + 0];
    let hit = null;
    for (const s of sources) {
      if (s.wide || !(s.r + b.r > 0)) continue;
      const rel = (p, u) => [p[0] - s.a[0] - s.d[0] * u, p[1] - s.a[1] - s.d[1] * u, p[2] - s.a[2] - s.d[2] * u],
        t = hitTime(rel(x, u0), rel(y, u1), s.r + b.r);
      if (t !== null && (!hit || t < hit.t)) hit = { t, by: s.id };
    }
    if (hit) return { body: null, hit: { t: u0 + hit.t * (u1 - u0), by: hit.by } };
    x = y;
    now = field(x, u1);
    v = [v[0] + now.a[0] * half + 0, v[1] + now.a[1] * half + 0, v[2] + now.a[2] * half + 0];
    at += size;
  }
  return { body: { ...b, x, v }, hit: null };
}

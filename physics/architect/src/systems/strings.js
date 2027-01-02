// Космическая струна (§6.3): неподвижный отрезок с линейной плотностью μ (натяжение). Действует на тела как внешнее поле,
// поэтому энергия тел включает его потенциал, а переданный импульс идёт во внешний счёт. Декорация не действует ни на что.
// Это игровое правило воздействия, а не вывод общей теории относительности.
import { norm, sub } from '../core/vec.js';

export const STRING_MODES = { active: 'действует', decor: 'только украшение' };
export const active = list => (list ?? []).filter(s => s.mode === 'active' && s.tension > 0);

/** Ускорение и потенциал на единицу массы в точке p. Отрезок — сумма притяжений его малых частей, взятая точно. */
export function stringField(list, G, p) {
  let ax = 0,
    ay = 0,
    az = 0,
    u = 0,
    stiff = 0;
  for (const s of list) {
    const A = sub(p, s.a),
      B = sub(p, s.b),
      e2 = s.core * s.core,
      L = norm(sub(s.b, s.a)),
      ra = Math.sqrt(A[0] * A[0] + A[1] * A[1] + A[2] * A[2] + e2),
      rb = Math.sqrt(B[0] * B[0] + B[1] * B[1] + B[2] * B[2] + e2),
      sum = ra + rb,
      gap = sum * sum - L * L,
      k = (-G * s.tension * 2 * L) / gap;
    ax += k * (A[0] / ra + B[0] / rb);
    ay += k * (A[1] / ra + B[1] / rb);
    az += k * (A[2] / ra + B[2] / rb);
    u -= G * s.tension * Math.log(((sum + L) * (sum + L)) / gap);
    stiff = Math.max(stiff, (4 * G * s.tension * L) / gap / Math.min(ra, rb));
  }
  return { a: [ax, ay, az], u, stiff };
}
/** Добавить поле струн к полю тел. ext — их доля ускорения: по ней считается переданный импульс. */
export function withStrings(field, bodies, G, list) {
  if (!list.length || G === 0) return field;
  const acc = Float64Array.from(field.acc),
    dust = Float64Array.from(field.dust ?? new Float64Array(bodies.length)),
    ext = new Float64Array(bodies.length * 3);
  let { potential, stiffness } = field;
  bodies.forEach((b, i) => {
    const f = stringField(list, G, b.x);
    for (let k = 0; k < 3; k++) {
      ext[i * 3 + k] = f.a[k];
      acc[i * 3 + k] += f.a[k];
    }
    potential += b.m * f.u;
    if (b.m > 0) stiffness = Math.max(stiffness, f.stiff);
    else dust[i] = Math.max(dust[i], f.stiff);
  });
  return { ...field, acc, dust, ext, potential, stiffness };
}
export const stringEnergy = (bodies, G, list) =>
  G === 0 ? 0 : bodies.reduce((s, b) => (b.m > 0 ? s + b.m * stringField(list, G, b.x).u : s), 0);

/** Карта возмущения: во сколько раз поле струн сильнее или слабее поля тел в точках сетки n × n плоскости z = z0. */
export function perturbation(w, { center = [0, 0, 0], half = 5, n = 24 } = {}) {
  const list = active(w.structures?.strings),
    G = w.params.G,
    e2 = w.params.epsilon ** 2,
    cells = [];
  let top = 0;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const p = [center[0] + half * ((2 * (i + 0.5)) / n - 1), center[1] + half * ((2 * (j + 0.5)) / n - 1), center[2]],
        f = list.length ? norm(stringField(list, G, p).a) : 0;
      let gx = 0,
        gy = 0,
        gz = 0;
      for (const b of w.entities)
        if (b.m > 0) {
          const d = sub(b.x, p),
            r2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] + e2 + b.r * b.r,
            k = (G * b.m) / (r2 * Math.sqrt(r2));
          if (Number.isFinite(k)) {
            gx += d[0] * k;
            gy += d[1] * k;
            gz += d[2] * k;
          }
        }
      const g = Math.hypot(gx, gy, gz),
        share = f + g > 0 ? f / (f + g) : 0;
      top = Math.max(top, f);
      cells.push({ x: p, string: f, bodies: g, share });
    }
  return { n, half, center, cells, top };
}

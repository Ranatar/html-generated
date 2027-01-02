// Тепловой баланс планеты (§6.4): C dT/dt = (1 − A)·F/4 + Q − k·T⁴, отдельно для двух полушарий.
// Полушарие, наклонённое к звезде, получает F(1 + sin δ)/4, другое — F(1 − sin δ)/4; без наклона формула та же, что в плане.

import { COEFFICIENTS } from './coefficients.js';

/** Постоянная излучения для потока в единицах L☉/(4π·а. е.²): так Земля без атмосферы получает 254 K. */
export const RADIATION = COEFFICIENTS.climate.radiation;
export const coolingOf = c => RADIATION * (1 - c.greenhouse);

/** Равновесная температура при среднем потоке. */
export const equilibrium = (flux, c) =>
  Math.pow(Math.max(0, ((1 - c.albedo) * c.transmission * flux) / 4 + c.internal) / coolingOf(c), 0.25);

/** Расстояния, на которых равновесная температура планеты равна границам диапазона; null — недостижимо. */
export function zone(L, c, [cold, hot]) {
  const at = T => {
    const need = coolingOf(c) * T ** 4 - c.internal;
    return need > 0 && L > 0 ? Math.sqrt(((1 - c.albedo) * c.transmission * L) / (16 * Math.PI * need)) : null;
  };
  const inner = at(hot),
    outer = at(cold);
  return inner === null && outer === null ? null : { inner: inner ?? 0, outer: outer ?? Infinity };
}

/**
 * Один неявный шаг для пары полушарий: метод Ньютона для системы 2×2. Решение единственно и не бывает отрицательным
 * при любом шаге, потому что правая часть монотонна.
 * @returns {{north, south, residual}} residual — невязка в кельвинах
 */
export function heatStep(c, fluxNorth, fluxSouth, dt) {
  const k = coolingOf(c),
    C = c.capacity,
    D = c.exchange,
    gain = ((1 - c.albedo) * c.transmission) / 4;
  const qn = gain * fluxNorth + c.internal,
    qs = gain * fluxSouth + c.internal;
  const solve = (x0, y0) => {
    let x = x0,
      y = y0,
      residual = Infinity;
    for (let i = 0; i < 60; i++) {
      const f = C * (x - c.north) - dt * (qn - k * x ** 4 - D * (x - y)),
        g = C * (y - c.south) - dt * (qs - k * y ** 4 - D * (y - x));
      residual = (Math.abs(f) + Math.abs(g)) / C;
      if (residual < 1e-9) break;
      const a = C + dt * (4 * k * x ** 3 + D),
        d = C + dt * (4 * k * y ** 3 + D),
        b = -dt * D,
        det = a * d - b * b;
      const dx = (f * d - g * b) / det,
        dy = (g * a - f * b) / det;
      residual = Math.abs(dx) + Math.abs(dy);
      if (residual < 1e-12 * (x + y)) break;
      x = Math.max(x - dx, x / 8);
      y = Math.max(y - dy, y / 8);
    }
    return { north: x, south: y, residual };
  };
  const near = solve(Math.max(c.north, 1), Math.max(c.south, 1));
  if (near.residual < 1e-6) return near;
  // холодный старт при малой теплоёмкости: первый шаг уводит далеко вверх. От верхней границы решения метод сходится всегда
  const top = Math.max(c.north, c.south, Math.pow(Math.max(0, qn, qs) / k, 0.25), 1);
  return solve(top, top);
}

/** Подобрать парниковую добавку, чтобы при потоке flux средняя температура была T. */
export function greenhouseFor(T, flux, { albedo, transmission = 1, internal = 0 }) {
  return Math.min(
    0.9999,
    Math.max(0, 1 - (((1 - albedo) * transmission * flux) / 4 + internal) / (RADIATION * T ** 4))
  );
}

/** Доля диска радиуса a, закрытая диском радиуса b на расстоянии d (углы малы, плоская геометрия). */
export function covered(a, b, d) {
  if (d >= a + b || a <= 0) return 0;
  if (d <= b - a) return 1;
  if (d <= a - b) return (b * b) / (a * a);
  const x = (d * d + a * a - b * b) / (2 * d),
    y = d - x;
  const part = (r, h) =>
    r * r * Math.acos(Math.max(-1, Math.min(1, h / r))) - h * Math.sqrt(Math.max(0, r * r - h * h));
  return Math.min(1, (part(a, x) + part(b, y)) / (Math.PI * a * a));
}

/**
 * Доля диска радиуса a, закрытая несколькими дисками [{r, at: [x, y, z]}] — at лежит в плоскости, поперечной оси.
 * Если заслоны не перекрывают друг друга, доли складываются точно; иначе объединение считается по полосам.
 */
export function shaded(a, disks, axis) {
  const apart = disks.every((p, i) =>
    disks.every((q, j) => j <= i || Math.hypot(p.at[0] - q.at[0], p.at[1] - q.at[1], p.at[2] - q.at[2]) >= p.r + q.r)
  );
  if (apart)
    return Math.min(
      1,
      disks.reduce((s, p) => s + covered(a, p.r, Math.hypot(...p.at)), 0)
    );
  const k = Math.abs(axis[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0],
    dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  let e1 = [k[1] * axis[2] - k[2] * axis[1], k[2] * axis[0] - k[0] * axis[2], k[0] * axis[1] - k[1] * axis[0]];
  const n = Math.hypot(...e1);
  e1 = e1.map(c => c / n);
  const e2 = [axis[1] * e1[2] - axis[2] * e1[1], axis[2] * e1[0] - axis[0] * e1[2], axis[0] * e1[1] - axis[1] * e1[0]];
  const flat = disks.map(p => [dot(p.at, e1), dot(p.at, e2), p.r]),
    N = 256;
  let area = 0;
  for (let i = 0; i < N; i++) {
    const s = -1 + (2 * i + 1) / N,
      y = a * s * (1.5 - 0.5 * s * s),
      w = (a * 1.5 * (1 - s * s) * 2) / N,
      half = Math.sqrt(Math.max(0, a * a - y * y)); // полосы гуще у краёв
    const cuts = flat
      .flatMap(([x, c, r]) => {
        const q = r * r - (y - c) ** 2;
        if (q <= 0) return [];
        const g = Math.sqrt(q),
          lo = Math.max(-half, x - g),
          hi = Math.min(half, x + g);
        return hi > lo ? [[lo, hi]] : [];
      })
      .sort((p, q) => p[0] - q[0]);
    let end = -half,
      sum = 0;
    for (const [lo, hi] of cuts) {
      if (hi > end) {
        sum += hi - Math.max(lo, end);
        end = hi;
      }
    }
    area += sum * w;
  }
  return Math.min(1, area / (Math.PI * a * a));
}

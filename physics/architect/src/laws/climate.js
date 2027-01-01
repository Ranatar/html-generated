// Тепловой баланс планеты (§6.4): C dT/dt = (1 − A)·F/4 + Q − k·T⁴, отдельно для двух полушарий.
// Полушарие, наклонённое к звезде, получает F(1 + sin δ)/4, другое — F(1 − sin δ)/4; без наклона формула та же, что в плане.

/** Постоянная излучения для потока в единицах L☉/(4π·а. е.²): так Земля без атмосферы получает 254 K. */
export const RADIATION = 3.3153e-12;
export const coolingOf = (c) => RADIATION * (1 - c.greenhouse);

/** Равновесная температура при среднем потоке. */
export const equilibrium = (flux, c) => Math.pow(Math.max(0, (1 - c.albedo) * c.transmission * flux / 4 + c.internal) / coolingOf(c), 0.25);

/** Расстояния, на которых равновесная температура планеты равна границам диапазона; null — недостижимо. */
export function zone(L, c, [cold, hot]) {
  const at = (T) => { const need = coolingOf(c) * T ** 4 - c.internal; return need > 0 && L > 0 ? Math.sqrt((1 - c.albedo) * c.transmission * L / (16 * Math.PI * need)) : null; };
  const inner = at(hot), outer = at(cold);
  return inner === null && outer === null ? null : { inner: inner ?? 0, outer: outer ?? Infinity };
}

/**
 * Один неявный шаг для пары полушарий: метод Ньютона для системы 2×2. Решение единственно и не бывает отрицательным
 * при любом шаге, потому что правая часть монотонна.
 * @returns {{north, south, residual}} residual — невязка в кельвинах
 */
export function heatStep(c, fluxNorth, fluxSouth, dt) {
  const k = coolingOf(c), C = c.capacity, D = c.exchange, gain = (1 - c.albedo) * c.transmission / 4;
  const qn = gain * fluxNorth + c.internal, qs = gain * fluxSouth + c.internal;
  let x = Math.max(c.north, 1), y = Math.max(c.south, 1), residual = Infinity;
  for (let i = 0; i < 60; i++) {
    const f = C * (x - c.north) - dt * (qn - k * x ** 4 - D * (x - y)), g = C * (y - c.south) - dt * (qs - k * y ** 4 - D * (y - x));
    residual = (Math.abs(f) + Math.abs(g)) / C;
    if (residual < 1e-9) break;
    const a = C + dt * (4 * k * x ** 3 + D), d = C + dt * (4 * k * y ** 3 + D), b = -dt * D, det = a * d - b * b;
    const dx = (f * d - g * b) / det, dy = (g * a - f * b) / det;
    x = Math.max(x - dx, x / 8); y = Math.max(y - dy, y / 8);
  }
  return { north: x, south: y, residual };
}

/** Подобрать парниковую добавку, чтобы при потоке flux средняя температура была T. */
export function greenhouseFor(T, flux, { albedo, transmission = 1, internal = 0 }) {
  return Math.min(0.9999, Math.max(0, 1 - ((1 - albedo) * transmission * flux / 4 + internal) / (RADIATION * T ** 4)));
}

/** Доля диска радиуса a, закрытая диском радиуса b на расстоянии d (углы малы, плоская геометрия). */
export function covered(a, b, d) {
  if (d >= a + b || a <= 0) return 0;
  if (d <= b - a) return 1;
  if (d <= a - b) return b * b / (a * a);
  const x = (d * d + a * a - b * b) / (2 * d), y = d - x;
  const part = (r, h) => r * r * Math.acos(Math.max(-1, Math.min(1, h / r))) - h * Math.sqrt(Math.max(0, r * r - h * h));
  return Math.min(1, (part(a, x) + part(b, y)) / (Math.PI * a * a));
}

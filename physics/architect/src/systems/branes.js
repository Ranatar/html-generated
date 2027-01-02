// Браны (§7.2): игровая пара слоёв. Расстояние d меняется со скоростью u, притяжение сближает; при d ≤ порога слои
// касаются, каждый отдаёт другому долю своего запаса и отскакивает. Без контакта обмена нет, при контакте сумма та же.
import { diag } from '../laws/params.js';

const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi,
  MAX_TOUCH = 64;
export const makeBranes = (q = {}, p) => ({
  gap: (q.gap ?? 1) + 0,
  speed: (q.speed ?? p.braneSpeed) + 0,
  layers: (
    q.layers ?? [
      { name: 'Слой A', stock: 1 },
      { name: 'Слой B', stock: 0 },
    ]
  ).map(x => ({ name: x.name, stock: x.stock + 0 })),
  touches: 0,
  given: [0, 0],
});
/** speed > 0 — слои сближаются. */
export function checkBranes(q, p, path) {
  if (q === undefined) return [];
  if (!q || typeof q !== 'object' || Object.keys(q).some(k => !['gap', 'speed', 'layers'].includes(k)))
    return [diag('brane.shape', path, 'Пара слоёв описывается полями gap, speed и layers.')];
  if (!num(q.gap ?? 1, 0, 1e9) || !((q.gap ?? 1) > p.braneTouch))
    return [
      diag('brane.gap', `${path}.gap`, `Начальное расстояние должно быть больше порога касания ${p.braneTouch}.`),
    ];
  if (!num(q.speed ?? 0, -1e9, 1e9))
    return [diag('brane.speed', `${path}.speed`, 'Скорость сближения — конечное число.')];
  return q.layers === undefined ||
    (Array.isArray(q.layers) &&
      q.layers.length === 2 &&
      q.layers.every(
        x =>
          x &&
          Object.keys(x).sort().join() === 'name,stock' &&
          typeof x.name === 'string' &&
          x.name.trim() &&
          x.name.length <= 120 &&
          num(x.stock, 0, 1e15)
      ))
    ? []
    : [diag('brane.layers', `${path}.layers`, 'Слоёв ровно два, у каждого имя и неотрицательный запас.')];
}
/** Когда внутри [0, h] расстояние d − u·t − g·t²/2 впервые достигнет порога; null — не достигнет. */
function reach(d, u, g, touch, h) {
  const c = d - touch;
  if (c < 0) return u > 0 || g > 0 ? 0 : null;
  if (c === 0 && u > 0) return 0;
  if (g === 0) return u > 0 && c / u <= h ? c / u : null;
  const disc = u * u + 2 * g * c,
    t = (2 * c) / (u + Math.sqrt(disc));
  return t > 0 && t <= h ? t : null;
}
/** @returns {{branes, events}} */
export function runBranes(b0, p, h) {
  let b = b0,
    left = h;
  const events = [];
  for (let i = 0; i < MAX_TOUCH && left > 0; i++) {
    const t = reach(b.gap, b.speed, p.branePull, p.braneTouch, left);
    if (t === null) break;
    const [x, y] = b.layers.map(q => q.stock),
      a = p.braneShare * x,
      c = p.braneShare * y,
      hit = b.speed + p.branePull * t;
    left -= t;
    events.push({
      kind: 'brane.touched',
      participants: [],
      ruleId: 'brane.pair',
      fraction: 1 - left / h,
      facts: { toB: a, toA: c, before: [x, y], after: [x - a + c, y - c + a], speed: hit },
    });
    b = {
      ...b,
      gap: p.braneTouch,
      speed: -hit * p.braneBounce + 0,
      touches: b.touches + 1,
      given: [b.given[0] + a, b.given[1] + c],
      layers: [
        { ...b.layers[0], stock: x - a + c },
        { ...b.layers[1], stock: y - c + a },
      ],
    };
    if (!(Math.abs(b.speed) * h > 1e-9)) {
      b = { ...b, speed: 0 };
      left = 0;
    } // отскока не осталось: слои лежат вместе
  }
  // лежащие вместе слои притяжение больше не разводит и не сталкивает
  if (left > 0 && !(b.gap <= p.braneTouch && b.speed === 0))
    b = { ...b, gap: b.gap - b.speed * left - (p.branePull * left * left) / 2, speed: b.speed + p.branePull * left };
  return { branes: b, events };
}
export const validBranes = b =>
  !!b &&
  Object.keys(b).sort().join() === 'gap,given,layers,speed,touches' &&
  num(b.gap, -1e12, 1e12) &&
  Number.isFinite(b.speed) &&
  Number.isSafeInteger(b.touches) &&
  b.touches >= 0 &&
  Array.isArray(b.given) &&
  b.given.length === 2 &&
  b.given.every(x => num(x, 0, 1e18)) &&
  Array.isArray(b.layers) &&
  b.layers.length === 2 &&
  b.layers.every(x => x && typeof x.name === 'string' && num(x.stock, 0, 1e15));

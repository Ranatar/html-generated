// Столкновения: проверяется весь путь за шаг, поэтому быстрый пролёт сквозь тело невозможен.
// События идут по времени попадания, при равенстве — по паре ID. После слияния контакты пересматриваются.
import { add, addScaled, sub, scale, dot, cross, vec } from '../core/vec.js';
import { cmpId } from '../core/ids.js';
import { SimError } from './gravity.js';

const MAX_EVENTS = 4096;

/** Доля шага, на которой расстояние впервые стало не больше R; null — контакта нет. Путь — отрезок. */
export function hitTime(d0, d1, R) {
  const w = sub(d1, d0);
  const c = dot(d0, d0) - R * R;
  if (c <= 0) return 0;
  const a = dot(w, w), b = dot(d0, w);
  if (a === 0 || b >= 0) return null;
  const disc = b * b - a * c;
  if (disc < 0) return null;
  const t = c / (-b + Math.sqrt(disc));
  return t <= 1 ? t : null;
}

/** Слияние без потери массы: импульс и масса точно, разность энергий — в тепло, остаточный момент — во вращение. */
export function mergeBodies(a, b, id) {
  const M = a.m + b.m;
  const big = b.m > a.m ? b : a;
  if (M === 0) return { ...big, id, line: id, parents: [a.id, b.id] };
  const x = scale(addScaled(scale(a.x, a.m), b.x, b.m), 1 / M);
  const v = scale(addScaled(scale(a.v, a.m), b.v, b.m), 1 / M);
  const rel = sub(b.v, a.v), red = a.m * b.m / M;
  const orbital = scale(cross(sub(b.x, a.x), rel), red);
  return {
    id, line: id, kind: big.kind, name: big.name, m: M, r: Math.cbrt(a.r ** 3 + b.r ** 3), x, v,
    spin: add(add(a.spin, b.spin), orbital), heat: a.heat + b.heat + 0.5 * red * dot(rel, rel),
    parents: [a.id, b.id], tracer: false,
  };
}

/**
 * @param before тела до шага, @param after те же тела после шага (тот же порядок)
 * @returns {{bodies, merges}} merges — в порядке наступления
 */
export function resolveContacts(before, after, policy, newId) {
  const live = new Map();
  after.forEach((b, i) => { live.set(b.id, { from: before[i].x, body: b }); });
  const merges = [];
  let queue = [];
  const probe = (p, q, since) => {
    const R = p.body.r + q.body.r;
    if (!(R > 0) || (p.body.m === 0 && q.body.m === 0)) return;
    const t = hitTime(sub(q.from, p.from), sub(q.body.x, p.body.x), R);
    if (t !== null) queue.push({ t: Math.max(t, since), a: p.body.id, b: q.body.id });
  };
  for (let i = 0; i < after.length; i++) for (let j = i + 1; j < after.length; j++) probe(live.get(after[i].id), live.get(after[j].id), 0);
  while (queue.length) {
    queue.sort((p, q) => p.t - q.t || cmpId(p.a, q.a) || cmpId(p.b, q.b));
    const hit = queue.shift();
    const p = live.get(hit.a), q = live.get(hit.b);
    if (policy === 'halt') throw new SimError('contact.halt', `Тела ${hit.a} и ${hit.b} столкнулись; правило мира — остановиться.`, { a: hit.a, b: hit.b, fraction: hit.t, at: p.body.x });
    if (merges.length >= MAX_EVENTS) throw new SimError('contact.limit', 'Слишком много столкновений за один шаг.', { at: p.body.x });
    const body = mergeBodies(p.body, q.body, newId());
    const M = p.body.m + q.body.m;
    const from = M > 0 ? scale(addScaled(scale(p.from, p.body.m), q.from, q.body.m), 1 / M) : p.from;
    live.delete(hit.a); live.delete(hit.b);
    queue = queue.filter((c) => c.a !== hit.a && c.b !== hit.a && c.a !== hit.b && c.b !== hit.b);
    const merged = { from, body };
    for (const other of live.values()) probe(other, merged, hit.t);
    live.set(body.id, merged);
    merges.push({ ...hit, id: body.id, parents: [p.body, q.body], body });
  }
  return { bodies: merges.length ? [...live.values()].map((e) => e.body).sort((a, b) => cmpId(a.id, b.id)) : after, merges };
}

export const zeroSpin = () => vec(0, 0, 0);

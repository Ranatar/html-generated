// Червоточина (§6.3, 13.2): пара входов с направлениями, задержкой, пропускной способностью, списком допустимых видов и
// временем, в течение которого вышедший груз не пройдёт снова. События идут по времени попадания; при равенстве —
// захват, столкновение, портал. Груз в пути — отдельная запись: он ни там, ни здесь и учтён один раз.
import { add, addScaled, cross, dot, norm, scale, sub, unit } from '../core/vec.js';

export const LOSS = {
  return: 'груз возвращается ко входу',
  lose: 'груз теряется',
  hold: 'груз ждёт восстановления выхода',
};
/**
 * Повернуть вектор из системы входа в систему выхода: влетающий против нормали вылетает вдоль неё. Поворот наименьший,
 * поэтому тоннель с входами «лицом друг от друга» ничего не крутит; если входы смотрят одинаково, это разворот вокруг вертикали.
 */
export function turn(v, from, to) {
  const a = scale(from.n, -1),
    b = to.n,
    c = dot(a, b),
    k = cross(a, b),
    s2 = dot(k, k);
  if (s2 > 1e-24) return add(add(scale(v, c), cross(k, v)), scale(k, (dot(k, v) * (1 - c)) / s2));
  if (c > 0) return [...v];
  const axis = unit(cross(Math.abs(a[2]) < 0.9 ? cross(a, [0, 0, 1]) : [1, 0, 0], a));
  return add(scale(v, -1), scale(axis, 2 * dot(axis, v)));
}

/** Первый открытый вход на пути p0→p1 не раньше доли since. */
export function gateHit(s, p0, p1, since = 0) {
  let hit = null;
  for (const g of s.gates)
    for (const end of ['a', 'b']) {
      if (!g[end].open) continue;
      const u = crossing(p0, p1, g[end]);
      if (u !== null && u >= since && (!hit || u < hit.u)) hit = { u, gate: g.id, end };
    }
  return hit;
}
/** Пересёк ли путь p0→p1 диск входа с лицевой стороны: доля пути либо null. */
export function crossing(p0, p1, end) {
  const a = dot(sub(p0, end.x), end.n),
    b = dot(sub(p1, end.x), end.n);
  if (!(a > 0 && b <= 0)) return null;
  const t = a / (a - b);
  return norm(sub(addScaled(p0, sub(p1, p0), t), end.x)) <= end.r ? t : null;
}
const other = end => (end === 'a' ? 'b' : 'a');
const cargoOf = (s, id) => s.transit.filter(q => q.gate === id).reduce((m, q) => m + q.body.m, 0);

/** Тело b дошло до входа hit: впустить его либо назвать отказ. @returns {{structures, gone: boolean, event}} */
export function passGate(s, b, x0, hit, { t0, t1, fraction }) {
  const g = s.gates.find(x => x.id === hit.gate),
    { end } = hit,
    t = t0 + hit.u * (t1 - t0),
    base = { participants: [b.id], ruleId: 'gate.pass', fraction: fraction(hit.u) },
    tell = { gate: g.id, name: g.name, end, mass: b.m };
  const why = g.cool.some(c => c.body === b.id && t < c.until - 1e-9)
    ? 'cooldown'
    : g.classes.length && !g.classes.includes(b.tracer ? 'tracer' : b.kind)
      ? 'class'
      : cargoOf(s, g.id) + b.m > g.capacity * (1 + 1e-12)
        ? 'capacity'
        : !g[other(end)].open && g.loss !== 'hold'
          ? 'closed'
          : null;
  if (why) return { structures: s, gone: false, event: { ...base, kind: 'gate.refused', facts: { ...tell, why } } };
  const where = addScaled(x0, sub(b.x, x0), hit.u),
    n = s.counters.transit + 1,
    exit = g[other(end)];
  // тело покидает мир в точке входа; на той стороне оно появится с повёрнутой скоростью и тем же отступом от оси
  const body = { ...b, x: where, ...(b.climate ? { climate: { ...b.climate, flux: 0 } } : {}) },
    q = {
      id: 'x' + String(n).padStart(4, '0'),
      gate: g.id,
      from: end,
      body,
      place: add(exit.x, turn(sub(where, g[end].x), g[end], exit)),
      v: turn(b.v, g[end], exit),
      entered: t,
      due: t + g.delay,
      waiting: false,
    };
  return {
    structures: { ...s, counters: { ...s.counters, transit: n }, transit: [...s.transit, q] },
    gone: true,
    event: { ...base, kind: 'gate.entered', facts: { ...tell, due: q.due, speed: norm(b.v) } },
  };
}

const clear = (place, body, bodies) =>
  bodies.every(b => b.m === 0 || body.m === 0 || norm(sub(b.x, place)) > b.r + body.r || b.cloud || b.galaxy || b.halo);
/** Выпустить дошедший груз. Закрытый или занятый выход груза не уничтожает: он ждёт. */
export function leaveGates(bodies, s0, { t, h }) {
  let s = s0;
  const out = [],
    events = [];
  for (const q of s0.transit) {
    if (q.due > t + 1e-9 * h) continue;
    const g = s.gates.find(x => x.id === q.gate),
      exit = g[other(q.from)],
      place = addScaled(q.place, exit.n, Math.max(q.body.r, exit.r * 1e-6, 1e-9)),
      free = exit.open && clear(place, q.body, [...bodies, ...out]);
    if (!free) {
      if (!q.waiting) {
        s = { ...s, transit: s.transit.map(x => (x.id === q.id ? { ...x, waiting: true } : x)) };
        events.push({
          kind: 'gate.waiting',
          participants: [q.body.id],
          ruleId: 'gate.pass',
          facts: { gate: g.id, name: g.name, why: exit.open ? 'blocked' : 'closed' },
        });
      }
      continue;
    }
    const body = { ...q.body, x: place, v: q.v, spin: turn(q.body.spin, g[q.from], exit).map(c => c + 0) };
    out.push(body);
    s = {
      ...s,
      transit: s.transit.filter(x => x.id !== q.id),
      gates: s.gates.map(x =>
        x.id === g.id
          ? {
              ...x,
              passed: x.passed + 1,
              cool: [
                ...x.cool.filter(c => c.until > t && c.body !== body.id),
                { body: body.id, until: t + g.cooldown },
              ],
            }
          : x
      ),
    };
    events.push({
      kind: 'gate.left',
      participants: [body.id],
      ruleId: 'gate.pass',
      facts: { gate: g.id, name: g.name, end: other(q.from), took: t - q.entered, mass: body.m },
    });
  }
  return { out, structures: s, events };
}

/** Один из входов разрушен: что станет с грузом, который шёл к нему, решает заранее выбранная политика. */
export function cutGate(s0, g, end, { t }) {
  let s = { ...s0, gates: s0.gates.map(x => (x.id === g.id ? { ...x, [end]: { ...x[end], open: false } } : x)) };
  const back = [],
    events = [];
  for (const q of s0.transit.filter(x => x.gate === g.id && x.from !== end)) {
    const base = { participants: [q.body.id], ruleId: 'gate.loss' },
      facts = { gate: g.id, name: g.name, mass: q.body.m, policy: g.loss };
    if (g.loss === 'hold') {
      events.push({ ...base, kind: 'gate.held', facts });
      continue;
    }
    s = { ...s, transit: s.transit.filter(x => x.id !== q.id) };
    if (g.loss === 'lose') {
      events.push({ ...base, kind: 'gate.lost', facts });
      continue;
    }
    // возврат: тело выходит там, где вошло, с обращённой вдоль оси скоростью
    const n = g[q.from].n,
      v = addScaled(q.body.v, n, -2 * dot(q.body.v, n));
    back.push({ ...q.body, x: addScaled(q.body.x, n, Math.max(q.body.r, g[q.from].r * 1e-6, 1e-9)), v });
    s = {
      ...s,
      gates: s.gates.map(x =>
        x.id === g.id
          ? { ...x, cool: [...x.cool.filter(c => c.body !== q.body.id), { body: q.body.id, until: t + g.cooldown }] }
          : x
      ),
    };
    events.push({ ...base, kind: 'gate.returned', facts });
  }
  return { structures: s, back, events };
}

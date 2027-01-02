// Столкновения: проверяется весь путь за шаг, поэтому быстрый пролёт сквозь тело невозможен.
// События идут по времени попадания, при равенстве — захват, столкновение, портал, затем пара ID.
import { add, addScaled, sub, scale, dot, cross } from '../core/vec.js';
import { cmpId } from '../core/ids.js';
import { buildParts, derive, KIND_INFO } from '../laws/components.js';
import { COEFFICIENTS } from '../laws/coefficients.js';
import { SimError } from './gravity.js';

/** Больше слияний за подшаг — подшаг делится пополам; на самом мелком счёт останавливается. */
const MAX_EVENTS = 256;
/** Пределы масс остатков: выше — следующий вид. */
const DWARF_LIMIT = COEFFICIENTS.contacts.dwarfLimit,
  NEUTRON_LIMIT = COEFFICIENTS.contacts.neutronLimit;

/** Доля шага, на которой расстояние впервые стало не больше R; null — контакта нет. Путь — отрезок. */
export function hitTime(d0, d1, R) {
  const w = sub(d1, d0);
  const c = dot(d0, d0) - R * R;
  if (c <= 0) return 0;
  const a = dot(w, w),
    b = dot(d0, w);
  if (a === 0 || b >= 0) return null;
  const disc = b * b - a * c;
  if (disc < 0) return null;
  const t = c / (-b + Math.sqrt(disc));
  return t <= 1 ? t : null;
}

const SWALLOWS = new Set(['blackhole', 'quasar']);
export const isCapture = (a, b) => SWALLOWS.has(a.kind) || SWALLOWS.has(b.kind);

/** Вид результата слияния: дыра поглощает всё, остаток тяжелее предела рушится дальше, звезда сильнее планеты. */
export function mergedKind(a, b) {
  const has = k => a.kind === k || b.kind === k,
    M = a.m + b.m,
    big = b.m > a.m ? b : a;
  if (has('quasar')) return 'quasar';
  if (has('blackhole')) return 'blackhole';
  if (has('neutronstar')) return M > NEUTRON_LIMIT ? 'blackhole' : 'neutronstar';
  if (has('whitedwarf'))
    return big.kind === 'star'
      ? 'star'
      : M > NEUTRON_LIMIT
        ? 'blackhole'
        : M > DWARF_LIMIT
          ? 'neutronstar'
          : 'whitedwarf';
  if (has('star')) return 'star';
  return big.kind;
}

const mix = (a, b, wa, wb) => (wa + wb > 0 ? (a * wa + b * wb) / (wa + wb) : a);

function mergedParts(a, b, kind, M) {
  const big = b.m > a.m ? b : a,
    small = big === a ? b : a;
  const own = big[KIND_INFO[kind].parts[0]] ? big : small;
  if (kind === 'star') {
    const s = own.star,
      o = (own === a ? b : a).star,
      fuel = Math.min(M, (a.star?.fuel ?? 0) + (b.star?.fuel ?? 0));
    // свежее топливо возвращает раздувшуюся звезду на главную последовательность
    const back = s.phase === 'giant' && fuel > 0;
    return {
      star: {
        ...s,
        fuel,
        metal: mix(a.star?.metal ?? 1, b.star?.metal ?? 1, a.m, b.m),
        ...(back ? { phase: 'main', progress: 0, progenitor: 0 } : {}),
        ...(o && !back && s.phase === 'giant' ? { progress: s.progress } : {}),
      },
    };
  }
  if (kind === 'quasar') {
    const q = own.quasar,
      other = own === a ? b : a;
    const inflow = other.quasar ? other.quasar.gas : SWALLOWS.has(other.kind) ? 0 : other.m; // поглощённое вещество сначала становится газом
    return { quasar: { ...q, gas: Math.min(M, q.gas + inflow) } };
  }
  const id = KIND_INFO[kind].parts[0];
  if (!id) return {};
  if (!own[id]) return buildParts(kind, {}, { m: M });
  if (id === 'climate' && a.climate && b.climate) {
    const pick = k => mix(a.climate[k], b.climate[k], a.m, b.m);
    return { climate: { ...big.climate, north: pick('north'), south: pick('south') } };
  }
  return { [id]: own[id] };
}

/** Слияние без потери массы: импульс и масса точно, разность энергий — в тепло, остаточный момент — во вращение. */
export function mergeBodies(a, b, id, params = {}) {
  const M = a.m + b.m;
  if (a.m === 0 || b.m === 0) return a.m >= b.m ? a : b; // трассер исчезает в теле бесследно: у него нет ни массы, ни импульса
  const big = b.m > a.m ? b : a,
    kind = mergedKind(a, b);
  const x = scale(addScaled(scale(a.x, a.m), b.x, b.m), 1 / M);
  const v = scale(addScaled(scale(a.v, a.m), b.v, b.m), 1 / M);
  const rel = sub(b.v, a.v),
    red = (a.m * b.m) / M;
  const orbital = scale(cross(sub(b.x, a.x), rel), red);
  const named =
    SWALLOWS.has(kind) && !SWALLOWS.has(big.kind) && SWALLOWS.has((big === a ? b : a).kind) ? (big === a ? b : a) : big;
  const hole =
    SWALLOWS.has(a.kind) && SWALLOWS.has(b.kind) ? null : SWALLOWS.has(a.kind) ? a : SWALLOWS.has(b.kind) ? b : null;
  const r =
    kind === 'blackhole' || kind === 'quasar'
      ? hole
        ? Math.max((hole.r * M) / hole.m, (params.horizon ?? 0) * M)
        : Math.max(SWALLOWS.has(a.kind) ? a.r + b.r : 0, (params.horizon ?? 0) * M)
      : Math.cbrt(a.r ** 3 + b.r ** 3);
  return derive(
    {
      id,
      line: id,
      kind,
      name: named.name,
      m: M,
      r,
      x,
      v,
      spin: add(add(a.spin, b.spin), orbital),
      heat: a.heat + b.heat + 0.5 * red * dot(rel, rel),
      parents: [a.id, b.id],
      tracer: false,
      ...mergedParts(a, b, kind, M),
    },
    params
  );
}

/**
 * @param before тела до шага, @param after те же тела после шага (тот же порядок)
 * @param gates порталы: {hit(x0, x1, since) → {u, …}|null, pass(body, x0, hit) → вошло ли}
 * @returns {{bodies, merges, left}} merges — в порядке наступления, left — ушедшие в портал, как они есть в конце шага
 */
export function resolveContacts(before, after, params, newId, gates = null) {
  // вид столкновения интересен, только если есть хотя бы один радиус; трассеры между собой не сталкиваются
  const solid = after.map((b, i) => i).filter(i => after[i].r > 0);
  if (!solid.length && !gates) return { bodies: after, merges: [], left: [] };
  const live = new Map();
  after.forEach((b, i) => {
    live.set(b.id, { from: before[i].x, body: b, since: 0 });
  });
  const merges = [],
    left = [];
  let real = 0;
  const place = (p, u) => (u === 0 ? p.from : addScaled(p.from, sub(p.body.x, p.from), u));
  let queue = [];
  const probe = (p, q, since) => {
    const R = p.body.r + q.body.r;
    if (!(R > 0) || (p.body.m === 0 && q.body.m === 0)) return;
    if (KIND_INFO[p.body.kind].extended || KIND_INFO[q.body.kind].extended) return; // сквозь газ и гало тела проходят
    // слившееся тело появилось посреди шага: до этого мига оно ни с кем не встречается
    const t = hitTime(sub(place(q, since), place(p, since)), sub(q.body.x, p.body.x), R);
    if (t !== null)
      queue.push({ t: since + t * (1 - since), rank: isCapture(p.body, q.body) ? 0 : 1, a: p.body.id, b: q.body.id });
  };
  const portal = (p, since) => {
    const hit = gates?.hit(p.from, p.body.x, since);
    if (hit) queue.push({ t: hit.u, rank: 2, a: p.body.id, b: '', hit });
  };
  if (gates) for (const p of live.values()) portal(p, 0);
  const reach = after.map(
    (b, i) => Math.hypot(b.x[0] - before[i].x[0], b.x[1] - before[i].x[1], b.x[2] - before[i].x[2]) + b.r
  );
  const done = new Set();
  for (const i of solid) {
    for (let j = 0; j < after.length; j++) {
      if (j === i || done.has(j)) continue;
      // дешёвый отсев: за такт пара не могла встретиться
      const p = before[i].x,
        q = before[j].x,
        R = reach[i] + reach[j],
        dx = q[0] - p[0],
        dy = q[1] - p[1],
        dz = q[2] - p[2];
      if (dx * dx + dy * dy + dz * dz > R * R) continue;
      const [lo, hi] = i < j ? [i, j] : [j, i];
      probe(live.get(after[lo].id), live.get(after[hi].id), 0);
    }
    done.add(i);
  }
  while (queue.length) {
    queue.sort((p, q) => p.t - q.t || p.rank - q.rank || cmpId(p.a, q.a) || cmpId(p.b, q.b));
    const hit = queue.shift();
    if (hit.rank === 2) {
      const p = live.get(hit.a);
      if (!gates.pass(p.body, p.from, hit.hit)) continue;
      live.delete(hit.a);
      left.push(p.body);
      queue = queue.filter(c => c.a !== hit.a && c.b !== hit.a);
      continue;
    }
    const p = live.get(hit.a),
      q = live.get(hit.b),
      capture = hit.rank === 0,
      dust = p.body.m === 0 || q.body.m === 0;
    const at = () => {
      const x = place(p, hit.t),
        y = place(q, hit.t),
        R = p.body.r + q.body.r;
      return addScaled(x, sub(y, x), R > 0 ? p.body.r / R : 0.5);
    };
    if (params.contact === 'halt' && !dust)
      throw new SimError(
        'contact.halt',
        `Тела «${p.body.name}» и «${q.body.name}» столкнулись; правило мира — остановиться.`,
        { a: hit.a, b: hit.b, fraction: hit.t, at: at() }
      );
    if (!dust && ++real > MAX_EVENTS)
      throw new SimError(
        'contact.limit',
        `За самый мелкий подшаг столкнулось больше ${2 * MAX_EVENTS} тел: порядок слияний уже не установить.`,
        { a: hit.a, b: hit.b, at: at() }
      );
    const body = mergeBodies(p.body, q.body, dust ? null : newId(), params);
    const M = p.body.m + q.body.m;
    const from = dust
      ? body === p.body
        ? p.from
        : q.from
      : scale(addScaled(scale(p.from, p.body.m), q.from, q.body.m), 1 / M);
    live.delete(hit.a);
    live.delete(hit.b);
    const gone = dust ? [body === p.body ? hit.b : hit.a] : [hit.a, hit.b];
    queue = queue.filter(c => !gone.includes(c.a) && !gone.includes(c.b));
    const merged = { from, body, since: dust ? 0 : hit.t };
    if (!dust) {
      for (const other of live.values()) probe(other, merged, hit.t);
      portal(merged, hit.t);
    }
    live.set(body.id, merged);
    merges.push({ t: hit.t, a: hit.a, b: hit.b, id: body.id, parents: [p.body, q.body], body, capture, dust });
  }
  return {
    left,
    bodies:
      merges.length || left.length ? [...live.values()].map(e => e.body).sort((a, b) => cmpId(a.id, b.id)) : after,
    merges,
  };
}

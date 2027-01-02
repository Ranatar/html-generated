// Общее для событийных миров (§8.3): номера, отказы, проверка устройства данных, очередь случайностей.
// Событийный мир не знает ни координат, ни масс: у него есть узлы, связи и записи, а законы задаёт парадигма.
import { uniform2, hazard } from '../core/philox.js';
import { diag } from '../laws/params.js';

export const NET_LIMITS = { nodes: 200, links: 1000, records: 600, text: 200, name: 120 };
export const nid = (k, n) => k + String(n).padStart(4, '0');
export const no = (code, path, m, fix) => ({ ds: [diag(code, path ? `payload.${path}` : 'payload', m, fix)] });
/** Следующий номер: [счётчики, id]. */
export const next = (net, counter, prefix) => {
  const n = net.counters[counter] + 1;
  return [{ ...net.counters, [counter]: n }, nid(prefix, n)];
};
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const pairKey = (a, b) => (a < b ? [a, b] : [b, a]);
export const round = x => (x === 0 ? 0 : x);
export const isName = x => typeof x === 'string' && x.trim().length > 0 && x.length <= NET_LIMITS.name;
export const isShare = x => Number.isFinite(x) && x >= 0 && x <= 1;

/** Случайность по адресу: одинаковые опыты с разными законами видят один и тот же шум. */
export const chance = (ctx, lineage, kind, sample = 0) =>
  uniform2({ seed: ctx.seed, system: 'net', lineage, kind, tick: ctx.tick, sample });
export const happens = (ctx, lineage, kind, rate) => rate > 0 && chance(ctx, lineage, kind)[0] < hazard(rate, ctx.h);

/** Связные группы: ids — узлы, links — [{a, b}]. Порядок групп и членов не зависит от порядка связей. */
export function groupsOf(ids, links) {
  const up = new Map(ids.map(i => [i, i])),
    find = i => {
      while (up.get(i) !== i) i = up.get(i);
      return i;
    };
  for (const q of links)
    if (up.has(q.a) && up.has(q.b)) {
      const x = find(q.a),
        y = find(q.b);
      if (x !== y) up.set(x < y ? y : x, x < y ? x : y);
    }
  const out = new Map();
  for (const i of [...ids].sort()) {
    const r = find(i);
    out.set(r, [...(out.get(r) ?? []), i]);
  }
  return [...out.values()];
}

// ---------- устройство данных ----------
/** Описание: 'num' | 'num?' | 'nat' | 'bool' | 'text' | 'text?' | 'share' | 'bits' | 'id:n' | 'id?:n', [элемент, предел?], {поле: описание}, mapOf, oneOf. */
export const mapOf = (spec, key = /^.{1,120}$/s) => ({ map: spec, key });
/** Поле, которого в прежних файлах не было. */
export const optional = spec => ({ optional: spec });
export const oneOf = (...values) => ({ oneOf: values });
const ONE = {
  num: Number.isFinite,
  nat: x => Number.isSafeInteger(x) && x >= 0,
  bool: x => typeof x === 'boolean',
  share: isShare,
  text: x => typeof x === 'string' && x.length <= NET_LIMITS.text,
  bits: x => typeof x === 'string' && /^[01]{0,4096}$/.test(x),
};
/** Путь первого несоответствия либо null. */
export function mismatch(v, spec, path = 'net') {
  if (spec === null) return null; // это поле проверяет сама парадигма
  if (typeof spec === 'string') {
    const m = /^(\w+)(\?)?(?::(\w+))?$/.exec(spec);
    if (m[2] && v === null) return null;
    const ok = m[1] === 'id' ? typeof v === 'string' && new RegExp(`^${m[3]}\\d{4,}$`).test(v) : ONE[m[1]](v);
    return ok ? null : path;
  }
  if (spec.oneOf) return spec.oneOf.includes(v) ? null : path;
  if (Array.isArray(spec)) {
    if (!Array.isArray(v) || v.length > (spec[1] ?? NET_LIMITS.links)) return path;
    for (const [i, x] of v.entries()) {
      const r = mismatch(x, spec[0], `${path}[${i}]`);
      if (r) return r;
    }
    return null;
  }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return path;
  if (spec.map) {
    for (const [k, x] of Object.entries(v)) {
      const r = spec.key.test(k) ? mismatch(x, spec.map, `${path}.${k}`) : `${path}.${k}`;
      if (r) return r;
    }
    return null;
  }
  const extra = Object.keys(v).find(k => !Object.hasOwn(spec, k));
  if (extra !== undefined) return `${path}.${extra}`;
  for (const k of Object.keys(spec)) {
    const may = spec[k]?.optional;
    if (!Object.hasOwn(v, k)) {
      if (may) continue;
      return `${path}.${k}`;
    }
    const r = mismatch(v[k], may ?? spec[k], `${path}.${k}`);
    if (r) return r;
  }
  return null;
}
export const unique = a => new Set(a).size === a.length;

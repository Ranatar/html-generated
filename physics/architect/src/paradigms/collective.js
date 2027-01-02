// Распознавание коллективов поверх чужого основания (§8.3, 8.4): слабая эмерджентность. Модуль видит только, кто с кем
// обменялся за такт, и называет группы, где обмен держится. Ни тел, ни узлов он не трогает: состояние наблюдения лежит
// отдельно (watch), в хеш мира не входит, и мир с ним и без него идёт одинаково.
import { groupsOf, next, optional, pairKey } from './base.js';

/** Сопоставить найденные группы с прежними: преемница та, где общих членов больше половины. */
export function recognise(groups, counters0, found, { memory, t, emit, prefix = 'g' }) {
  const rest = [...groups],
    out = [];
  let counters = counters0;
  for (const members of [...found].sort((a, b) => b.length - a.length || (a[0] < b[0] ? -1 : 1))) {
    const i = rest.findIndex(
        g => g.members.filter(m => members.includes(m)).length * 2 > Math.max(g.members.length, members.length)
      ),
      old = i >= 0 ? rest.splice(i, 1)[0] : null,
      size = memory(members);
    if (old) {
      out.push({ ...old, members, memory: size });
      continue;
    }
    let id;
    [counters, id] = next({ counters }, 'group', prefix);
    out.push({ id, members, born: t, memory: size });
    emit('group.noticed', [id, ...members.slice(0, 12)], { members: members.length, memory: size });
  }
  for (const g of rest) emit('group.faded', [g.id], { members: g.members.length, lasted: t - g.born });
  return { counters, groups: out.sort((a, b) => (a.id < b.id ? -1 : 1)) };
}

export const makeWatch = () => ({ counters: { group: 0 }, flows: [], groups: [] });
/**
 * Такт наблюдения. ids — живые носители, hits — [[a, b], …] обмены такта, memory(члены) — общая величина группы.
 * at, time, tau — порог потока, выдержка и время усреднения.
 */
export function watch(s0, { ids, hits, memory, at, time, tau, h, t, emit }) {
  const s = s0 ?? makeWatch(),
    live = new Set(ids),
    fade = Math.exp(-h / tau),
    now = new Map(s.flows.filter(q => live.has(q.a) && live.has(q.b)).map(q => [q.a + q.b, { ...q, n: 0 }]));
  for (const [x, y] of hits) {
    if (x === y || !live.has(x) || !live.has(y)) continue;
    const [a, b] = pairKey(x, y),
      q = now.get(a + b) ?? { a, b, flow: 0, hold: 0, n: 0 };
    q.n++;
    now.set(a + b, q);
  }
  const flows = [...now.values()]
    .map(({ n, ...q }) => {
      const flow = q.flow * fade + (n * (1 - fade)) / h;
      return { ...q, flow, hold: flow >= at ? q.hold + h : 0 };
    })
    .filter(q => q.flow > 1e-6)
    .sort((p, q) => (p.a + p.b < q.a + q.b ? -1 : 1));
  const found = groupsOf(
    [...live],
    flows.filter(q => q.hold > 0 && q.hold >= time - 1e-9)
  ).filter(g => g.length > 1);
  return { flows, ...recognise(s.groups, s.counters, found, { memory, t, emit, prefix: 'k' }) };
}
/** Устройство данных для проверки файла; kind — буква носителей. */
export const watchSpec = kind =>
  optional({
    counters: { group: 'nat' },
    flows: [{ a: `id:${kind}`, b: `id:${kind}`, flow: 'num', hold: 'num' }, 5000],
    groups: [{ id: 'id:k', members: [`id:${kind}`], born: 'num', memory: 'num' }],
  });
export const soundWatch = s =>
  s === undefined ||
  (s.flows.every(q => q.a < q.b && q.flow >= 0 && q.hold >= 0) &&
    s.groups.every(g => g.members.length > 1 && Number(g.id.slice(1)) <= s.counters.group));

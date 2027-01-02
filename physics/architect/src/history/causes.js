import { countEdits } from './compare.js';
// Причины: предыстория события по ссылкам и парный опыт — случилось ли то же самое в другой ветви.

/** Общий такт события: у событий области собственные часы. */
export const tickOf = e => e.at?.tick ?? e.tick;

/** Цепочка предшествующих обстоятельств, от ближайших к дальним. */
export function ancestry(events, id, limit = 12) {
  const byId = new Map(events.map(e => [e.id, e])),
    out = [],
    queue = [...(byId.get(id)?.causes ?? [])],
    seen = new Set([id]);
  while (queue.length && out.length < limit) {
    const k = queue.shift();
    if (seen.has(k)) continue;
    seen.add(k);
    const e = byId.get(k);
    if (e) {
      out.push(e);
      queue.push(...e.causes);
    }
  }
  return out.sort((a, b) => tickOf(b) - tickOf(a));
}

/**
 * Парный опыт: ищет в другой ветви событие того же вида с тем же телом. Вывод о причине допустим, только если
 * ветви отличаются одной правкой и другая ветвь дошла до этого времени.
 * @returns {{branch, found: object|null, reached: boolean, edits: number, verdict: 'cause'|'same'|'unclear'}[]}
 */
export function counterparts(tl, branchId, event) {
  const at = tickOf(event),
    own = tl.branches.get(branchId),
    who = event.participants[0];
  return [...tl.branches.values()]
    .filter(b => b.id !== branchId && related(own, b))
    .map(b => {
      const all = full(tl, b),
        found =
          all.find(
            e =>
              e.kind === event.kind &&
              e.participants[0] === who &&
              e.origin === event.origin &&
              e.domain === event.domain
          ) ?? null;
      const reached = b.head.tick >= at,
        child = own.parent === b.id ? own : b.parent === own.id ? b : null;
      // в счёт идут правки обеих ветвей после развилки, но не позже события: более поздние на него не влияли
      const other = child === own ? b : own,
        edits = child
          ? countEdits(child.log, 0, at) +
            countEdits(
              other.log.filter(
                l => l.tick > child.forkTick || (l.tick === child.forkTick && l.revision >= child.forkRevision)
              ),
              0,
              at
            )
          : NaN;
      const verdict = found ? 'same' : reached && edits === 1 && at >= child.forkTick ? 'cause' : 'unclear';
      return {
        branch: b.id,
        name: b.name,
        found: found && { tick: tickOf(found), time: found.time, id: found.id },
        reached,
        edits: Number.isFinite(edits) ? edits : null,
        change: child?.change ?? null,
        verdict,
      };
    });
}
const related = (a, b) => a.parent === b.id || b.parent === a.id || (a.parent && a.parent === b.parent);
/** События ветви вместе с общей частью предков. */
export function full(tl, b) {
  const own = b.events;
  if (!b.parent) return own;
  const first = b.forkTick;
  return [
    ...full(tl, tl.branches.get(b.parent)).filter(
      e => tickOf(e) < first || (tickOf(e) === first && e.origin !== 'author')
    ),
    ...own,
  ];
}

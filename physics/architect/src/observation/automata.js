// Конечные миры и их различимость (§10.2–10.3). Мир — автомат: начало, переход, что видит прибор.

/** «Двойники»: видимое x, скрытое m, действие u — биты. */
export const TWINS = {
  A: { label: 'Мир A', init: { x: 0 }, next: (s, u) => ({ x: s.x ^ u }) },
  B: { label: 'Мир B', init: { x: 0, m: 1 }, next: (s, u) => ({ x: s.x ^ u, m: s.m ^ s.x }) },
  C: { label: 'Мир C', init: { x: 0, m: 1 }, next: (s, u) => ({ x: s.x ^ u ^ s.m, m: s.m ^ s.x }) },
};
export const seeX = s => s.x;
/** Авторский прибор: читает m; «нет такого состояния» — отдельный ответ, а не ноль. */
export const seeM = s => ('m' in s ? s.m : 'нет такого состояния');

export function trace(world, actions, instrument = seeX) {
  let s = world.init;
  const rows = [{ k: 0, u: null, state: s, seen: instrument(s) }];
  actions.forEach((u, i) => {
    s = world.next(s, u);
    rows.push({ k: i + 1, u, state: s, seen: instrument(s) });
  });
  return rows;
}

const key = s =>
  JSON.stringify(
    Object.keys(s)
      .sort()
      .map(k => [k, s[k]])
  );

/**
 * Обход достижимых пар состояний в ширину. Первое несовпадение даёт кратчайший различающий опыт.
 * Полный обход без несовпадений — доказательство эквивалентности для этих действий и этого прибора.
 * @returns {{verdict:'distinguished'|'equivalent'|'undecided', actions?: number[], pairs:number, protocol:object}}
 */
export function compareWorlds(a, b, { actions = [0, 1], instrument = seeX, maxPairs = 100000, seeStart = true } = {}) {
  const protocol = { actions, instrument: instrument.name, seeStart };
  const start = { s: a.init, t: b.init, prev: null, u: null };
  const path = n => {
    const out = [];
    for (; n.prev; n = n.prev) out.unshift(n.u);
    return out;
  };
  if (seeStart && instrument(a.init) !== instrument(b.init))
    return { verdict: 'distinguished', actions: [], pairs: 1, protocol };
  const seen = new Set([key(a.init) + key(b.init)]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    for (const u of actions) {
      const n = { s: a.next(queue[i].s, u), t: b.next(queue[i].t, u), prev: queue[i], u };
      if (instrument(n.s) !== instrument(n.t))
        return {
          verdict: 'distinguished',
          actions: path(n),
          pairs: seen.size,
          protocol,
          answers: [instrument(n.s), instrument(n.t)],
        };
      const k = key(n.s) + key(n.t);
      if (seen.has(k)) continue;
      if (seen.size >= maxPairs) return { verdict: 'undecided', pairs: seen.size, protocol };
      seen.add(k);
      queue.push(n);
    }
  }
  return { verdict: 'equivalent', pairs: seen.size, protocol };
}

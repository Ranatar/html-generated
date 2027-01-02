// Тело исчезло или перестало быть планетой, а законы жизни или обществ его не обработали (правка на паузе, закон выключен):
// жители переходят к преемнику, если он есть, иначе гибнут вместе с телом. После этого в мире нет ссылок на пустоту.
import { retireGroup } from './society.js';
import { dropCarrier } from './minds.js';
import { present } from './structures.js';

/** @param heirs Map(id исчезнувшего → id преемника) @returns {{w, events}} */
export function evict(w0, t, heirs = new Map()) {
  let w = w0;
  const events = [],
    at = new Map(present(w).map(b => [b.id, b])),
    last = id => {
      let x = id;
      while (heirs.has(x)) x = heirs.get(x);
      return x;
    },
    planet = id => !!at.get(id)?.climate;
  if (w.life?.list.some(h => !planet(h.body))) {
    const list = [];
    for (const h of w.life.list) {
      if (planet(h.body)) {
        list.push(h);
        continue;
      }
      const id = last(h.body);
      if (planet(id) && !w.life.list.some(x => x.body === id)) {
        list.push({ ...h, body: id });
        continue;
      }
      if (h.lines.length)
        events.push({
          kind: 'life.extinct',
          participants: [h.body],
          ruleId: 'life.line',
          facts: { why: 'body', lines: h.lines.length },
        });
    }
    w = { ...w, life: { ...w.life, list } };
  }
  if (w.society?.groups.some(g => !planet(g.body))) {
    let s = {
      ...w.society,
      groups: w.society.groups.map(g => (!planet(g.body) && planet(last(g.body)) ? { ...g, body: last(g.body) } : g)),
    };
    for (const g of s.groups)
      if (!planet(g.body)) {
        const r = retireGroup(s, g, 'тело погибло');
        s = r.society;
        events.push(r.event);
      }
    if (!s.groups.length && !s.ended && !s.probes.some(q => q.cargo.kind === 'people')) {
      s = { ...s, ended: true };
      events.push({
        kind: 'society.ended',
        participants: [],
        ruleId: 'group.step',
        because: w.society.groups.map(g => g.id),
        facts: {
          groups: s.counters.group,
          life: (w.life?.list ?? []).reduce(
            (a, h) => a + h.lines.reduce((q, l) => q + l.n.concat(l.rest).reduce((u, v) => u + v, 0), 0),
            0
          ),
        },
      });
    }
    w = { ...w, society: s };
  }
  if (w.minds?.carriers.some(c => c.body && !at.has(c.body))) {
    let m = {
      ...w.minds,
      carriers: w.minds.carriers.map(c =>
        c.body && !at.has(c.body) && at.has(last(c.body)) ? { ...c, body: last(c.body) } : c
      ),
    };
    for (const c of m.carriers)
      if (c.body && !at.has(c.body)) {
        const r = dropCarrier(m, c.id, t, 'тело погибло', c.body);
        m = r.m;
        events.push(...r.events);
      }
    w = { ...w, minds: m };
  }
  return { w, events };
}

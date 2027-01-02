// Панпсихизм (§8.3): у каждого элемента есть внутреннее состояние. Составной субъект возникает, когда двусторонняя связь
// держится выше порога заданное время. Близость в пространстве — отдельная величина и сама ничего не соединяет.
import { MIND_COMMANDS, makeMinds, runMinds, settledMinds, validMinds, MIND_LIMITS } from '../systems/minds.js';
import { happens, isShare, mapOf, nid, no, pairKey, round } from './base.js';

/** Двусторонняя связь не сильнее слабейшей из двух стрелок. */
const both = f => Math.min(f.ab, f.ba);
const world = net => ({ minds: net.minds, entities: [] });
/** Ответ команды над субъектами → ответ событийного мира. */
const wrap = (net, r, more = {}) =>
  r.ds ? r : { net: { ...net, ...more, minds: r.w.minds }, kind: r.kind, who: r.who, facts: r.facts };
const validPlace = x => Array.isArray(x) && x.length === 2 && x.every(v => Number.isFinite(v) && Math.abs(v) <= 1e6);
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;

export const panpsychism = {
  label: 'Панпсихизм',
  nodeWord: 'элемент',
  passport: {
    primary: 'Элементы со своим внутренним состоянием',
    derived: 'Составной субъект — группа, внутри которой держится двусторонняя связь',
    identity: 'Общность носителей, процесса и памяти — каждый критерий отдельно',
    causes: 'Внутреннее состояние тянется к среднему по своему субъекту',
    memory: 'У элементов; в составном субъекте — общая',
    merge: 'Два порога и две выдержки; составляющие сохраняются или растворяются — по выбору',
    opens: 'Как из многих малых опытов складывается один',
    trials: 'Соединить две группы и разорвать мост; сблизить без связи',
    level: 'Ход: принадлежность к субъекту меняет внутренние состояния',
  },
  configKeys: ['records'],
  empty(config) {
    return config.records !== undefined && !Array.isArray(config.records)
      ? no('net.records', 'records', 'Нужен список записей.')
      : { net: { counters: {}, minds: makeMinds(), elements: {}, flows: [], inside: {} } };
  },
  /** Связи, заданные в начале мира, считаются давно установившимися. */
  settle(net, p) {
    return { ...net, minds: settledMinds(net.minds, p) };
  },
  extra: config => (config.records ?? []).map((q, i) => ['act', { do: 'record', ...q }, `records[${i}]`]),
  fields: {
    add: ['name', 'x', 'inner'],
    link: ['a', 'b', 'ab', 'ba'],
    unlink: ['a', 'b'],
    remove: ['id'],
    set: ['id', 'set'],
    act: ['do', 'carrier', 'text', 'name', 'subject', 'on'],
  },
  /** x — место на плоскости (только для показа близости), inner — начальное внутреннее состояние от 0 до 1. */
  add(net, q, t) {
    const n = net.minds.counters.carrier + 1;
    if (q.x !== undefined && !validPlace(q.x)) return no('net.place', 'x', 'Место — два конечных числа.');
    if (q.inner !== undefined && !isShare(q.inner))
      return no('net.inner', 'inner', 'Внутреннее состояние — от 0 до 1.');
    const r = MIND_COMMANDS['mind.add'](world(net), { name: q.name ?? `Элемент ${n}` }, t);
    return wrap(net, r, {
      elements: {
        ...net.elements,
        [nid('c', n)]: {
          x: q.x ? q.x.map(round) : [Math.cos(n * 2.39996) * Math.sqrt(n), Math.sin(n * 2.39996) * Math.sqrt(n)],
          inner: round(q.inner ?? 0.5),
        },
      },
    });
  },
  /** ab и ba — сила связи в каждую сторону; одно число означает равные стрелки. */
  link(net, q, t) {
    const ab = q.ab ?? q.ba,
      ba = q.ba ?? q.ab;
    if (!isShare(ab) || !isShare(ba)) return no('net.strength', 'ab', 'Сила связи — от 0 до 1 в каждую сторону.');
    if (!net.elements[q.a] || !net.elements[q.b] || q.a === q.b)
      return no('net.pair', 'a', 'Связь соединяет два разных элемента.');
    const [a, b] = pairKey(q.a, q.b),
      f = q.a === a ? { a, b, ab, ba } : { a, b, ab: ba, ba: ab },
      old = net.flows.find(x => x.a === a && x.b === b);
    const r = MIND_COMMANDS['mind.link'](world(net), { a, b, strength: both(f) }, t);
    return wrap(net, r, { flows: old ? net.flows.map(x => (x === old ? f : x)) : [...net.flows, f] });
  },
  unlink(net, q, t) {
    const [a, b] = pairKey(String(q.a), String(q.b));
    return net.flows.some(x => x.a === a && x.b === b)
      ? panpsychism.link(net, { a, b, ab: 0, ba: 0 }, t)
      : no('net.pair', 'a', 'Такой связи нет.');
  },
  remove(net, q, t) {
    const r = MIND_COMMANDS['mind.remove'](world(net), { carrier: q.id }, t);
    if (r.ds) return r;
    const { [q.id]: gone, ...elements } = net.elements;
    return wrap(net, r, { elements, flows: net.flows.filter(f => f.a !== q.id && f.b !== q.id) });
  },
  set(net, q) {
    const e = net.elements[q.id];
    if (!e) return no('net.missing', 'id', `Элемента «${q.id}» нет.`);
    const odd = Object.keys(q.set ?? {}).find(k => !['x', 'inner'].includes(k));
    if (odd || !q.set || !Object.keys(q.set).length)
      return no('net.field', `set.${odd ?? ''}`, 'Менять можно место и внутреннее состояние.');
    if ((q.set.x !== undefined && !validPlace(q.set.x)) || (q.set.inner !== undefined && !isShare(q.set.inner)))
      return no('net.value', 'set', 'Место — два числа, внутреннее состояние — от 0 до 1.');
    return {
      net: {
        ...net,
        elements: { ...net.elements, [q.id]: { x: (q.set.x ?? e.x).map(round), inner: round(q.set.inner ?? e.inner) } },
      },
      who: [q.id],
      facts: { name: net.minds.carriers.find(c => c.id === q.id).name, set: q.set },
    };
  },
  act(net, q, t) {
    const kinds = {
      record: ['carrier', 'text'],
      replace: ['carrier', 'name'],
      copy: ['subject'],
      pause: ['subject', 'on'],
    };
    if (!Object.hasOwn(kinds, String(q.do)))
      return no('net.act', 'do', 'Такого действия нет.', `Есть: ${Object.keys(kinds).join(', ')}.`);
    const before = net.minds.counters.carrier,
      r = MIND_COMMANDS['mind.' + q.do](
        world(net),
        Object.fromEntries(kinds[q.do].filter(k => q[k] !== undefined).map(k => [k, q[k]])),
        t
      );
    if (r.ds) return r;
    let { elements, flows } = net;
    if (q.do === 'replace') {
      const id = r.facts.now,
        { [q.carrier]: was, ...rest } = elements;
      elements = { ...rest, [id]: was };
      flows = flows.map(f => {
        if (f.a !== q.carrier && f.b !== q.carrier) return f;
        const [a, b] = pairKey(f.a === q.carrier ? id : f.a, f.b === q.carrier ? id : f.b);
        return a === (f.a === q.carrier ? id : f.a) ? { ...f, a, b } : { a, b, ab: f.ba, ba: f.ab };
      });
      // составляющие, живущие внутри целого, продолжаются на новом носителе
      net = {
        ...net,
        inside: Object.fromEntries(
          Object.entries(net.inside).map(([k, list]) => [
            k,
            list.map(x =>
              x.members.includes(q.carrier)
                ? { ...x, members: x.members.map(c => (c === q.carrier ? id : c)).sort() }
                : x
            ),
          ])
        ),
      };
    }
    if (q.do === 'copy') {
      const src = net.minds.subjects.find(s => s.id === q.subject).members,
        map = new Map(src.map((c, i) => [c, nid('c', before + 1 + i)]));
      elements = { ...elements, ...Object.fromEntries(src.map(c => [map.get(c), { ...elements[c] }])) };
      flows = [
        ...flows,
        ...flows.filter(f => map.has(f.a) && map.has(f.b)).map(f => ({ ...f, a: map.get(f.a), b: map.get(f.b) })),
      ];
    }
    return wrap(net, r, { elements, flows });
  },
  step(net0, { p, t, h, tick, seed, emit }) {
    let net = net0;
    const before = new Map(net.minds.subjects.map(s => [s.id, s]));
    const r = runMinds(net.minds, p, h, t, new Set());
    let inside = net.inside;
    for (const e of r.events) {
      let facts = e.facts;
      if (e.kind === 'mind.merged') {
        const [whole, ...parts] = e.participants;
        facts = { ...facts, kept: p.keepParts === 'yes' };
        // составляющие либо живут внутри целого и помнят своё, либо растворяются
        if (p.keepParts === 'yes')
          inside = {
            ...inside,
            [whole]: parts.flatMap(id => [
              { id, members: before.get(id).members, memory: before.get(id).memory.map(q => q.id) },
              ...(inside[id] ?? []),
            ]),
          };
      }
      if (e.kind === 'mind.parted') {
        const [whole, ...heirs] = e.participants,
          kept = inside[whole] ?? [],
          back = {};
        for (const id of heirs) {
          const members = r.minds.subjects.find(s => s.id === id)?.members ?? [],
            old = kept.find(q => q.members.join() === [...members].sort().join());
          if (old) back[id] = old.id;
          const mine = kept.filter(q => q !== old && q.members.every(c => members.includes(c)));
          if (mine.length) inside = { ...inside, [id]: mine };
        }
        facts = { ...facts, returned: back };
      }
      emit(e.kind, e.participants, facts, e.causes);
    }
    const live = new Set(r.minds.subjects.map(s => s.id));
    inside = Object.fromEntries(Object.entries(inside).filter(([id]) => live.has(id)));
    // внутренние состояния одного субъекта сближаются: это и отличает его от соседей по месту
    const elements = { ...net.elements },
      k = -Math.expm1(-p.innerRate * h);
    for (const s of r.minds.subjects)
      if (s.running && s.members.length > 1) {
        const m = mean(s.members.map(c => net.elements[c].inner));
        for (const c of s.members)
          elements[c] = { ...elements[c], inner: net.elements[c].inner + k * (m - net.elements[c].inner) };
      }
    net = { ...net, minds: r.minds, inside, elements };
    // переживания: каждый элемент время от времени запоминает своё состояние
    for (const c of r.minds.carriers)
      if (c.running && happens({ seed, tick, h }, c.id, 'note', p.noteRate)) {
        const q = MIND_COMMANDS['mind.record'](
          { minds: net.minds, entities: [] },
          { carrier: c.id, text: `Состояние ${net.elements[c.id].inner.toFixed(2).replace('.', ',')}` },
          t
        );
        if (!q.ds) net = { ...net, minds: q.w.minds };
      }
    return net;
  },
  measures: net => {
    const s = net.minds.subjects,
      big = Math.max(0, ...s.map(x => x.members.length));
    return {
      netSubjects: s.length,
      composite: s.filter(x => x.members.length > 1).length,
      largest: big,
      sharedMemory: Math.max(0, ...s.filter(x => x.members.length > 1).map(x => x.memory.length)),
      innerSpread: s.length
        ? Math.max(...Object.values(net.elements).map(e => e.inner)) -
          Math.min(...Object.values(net.elements).map(e => e.inner))
        : 0,
      near: nearest(net),
    };
  },
  spec: () => ({
    counters: {},
    elements: mapOf({ x: ['num', 2], inner: 'share' }, /^c\d{4,}$/),
    flows: [{ a: 'id:c', b: 'id:c', ab: 'share', ba: 'share' }, MIND_LIMITS.links],
    inside: mapOf([{ id: 'id:s', members: ['id:c'], memory: ['id:r'] }], /^s\d{4,}$/),
  }),
  specSkip: ['minds'],
  check: n =>
    validMinds(n.minds, { entities: [] }) &&
    Object.keys(n.elements).sort().join() ===
      n.minds.carriers
        .map(c => c.id)
        .sort()
        .join() &&
    Object.values(n.elements).every(e => e.x.length === 2) &&
    n.flows.every(f => f.a < f.b && n.elements[f.a] && n.elements[f.b]) &&
    n.minds.links.every(q => {
      const f = n.flows.find(x => x.a === q.a && x.b === q.b);
      return f ? Math.min(f.ab, f.ba) === q.strength : false;
    }) &&
    Object.keys(n.inside).every(id => n.minds.subjects.some(s => s.id === id)),
  toCommon: net => ({
    nodes: net.minds.carriers.map(c => ({ key: c.id, name: c.name, level: net.elements[c.id].inner })),
    links: net.flows.filter(f => both(f) > 0).map(f => ({ a: f.a, b: f.b, strength: both(f) })),
    records: net.minds.subjects.flatMap(s => s.memory.map(r => ({ node: r.by, t: r.t, text: r.text }))),
    lost: [
      `Составные субъекты (${net.minds.subjects.filter(s => s.members.length > 1).length}) и общность их памяти.`,
      'Место элементов и разница силы связи в две стороны.',
      ...(Object.keys(net.inside).length ? ['Составляющие, сохранённые внутри целого.'] : []),
    ],
  }),
  fromCommon: c => {
    const id = new Map(c.nodes.map((n, i) => [n.key, nid('c', i + 1)]));
    return {
      config: {
        nodes: c.nodes.slice(0, MIND_LIMITS.carriers).map(n => ({ name: n.name, inner: n.level })),
        links: c.links
          .filter(
            q =>
              Number(id.get(q.a).slice(1)) <= MIND_LIMITS.carriers &&
              Number(id.get(q.b).slice(1)) <= MIND_LIMITS.carriers
          )
          .slice(0, MIND_LIMITS.links)
          .map(q => ({ a: id.get(q.a), b: id.get(q.b), ab: q.strength })),
        records: c.records
          .filter(r => id.has(r.node) && Number(id.get(r.node).slice(1)) <= MIND_LIMITS.carriers)
          .slice(-MIND_LIMITS.records)
          .map(r => ({ carrier: id.get(r.node), text: r.text })),
      },
      dropped: c.nodes.length > MIND_LIMITS.carriers ? [`Узлы сверх ${MIND_LIMITS.carriers}.`] : [],
      invented: ['Внутренним состоянием стала прежняя величина узла.', 'Место элементов на плоскости.'],
    };
  },
};
/** Ближайшая пара элементов из разных субъектов: близость без связи ничего не значит. */
function nearest(net) {
  let best = Infinity;
  const own = new Map(net.minds.subjects.flatMap(s => s.members.map(c => [c, s.id]))),
    ids = Object.keys(net.elements);
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++)
      if (own.get(ids[i]) !== own.get(ids[j]))
        best = Math.min(
          best,
          Math.hypot(
            net.elements[ids[i]].x[0] - net.elements[ids[j]].x[0],
            net.elements[ids[i]].x[1] - net.elements[ids[j]].x[1]
          )
        );
  return Number.isFinite(best) ? best : null;
}

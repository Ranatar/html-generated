// Телеологический агент (§8.4): выбирает действие по прогнозу на N ходов вперёд. Прогноз строится из того, что агент
// видел сам; истории будущего, очереди команд и закрытых от него перемен он не читает.
import { NET_LIMITS, chance, happens, isName, next, no, pairKey, round, unique } from './base.js';

const MAX_NODES = 100;
const node = (net, id) => net.nodes.find(n => n.id === id);
const far = (a, b) => Math.hypot(a.x[0] - b.x[0], a.x[1] - b.x[1]);
const isPlace = x => Array.isArray(x) && x.length === 2 && x.every(v => Number.isFinite(v) && Math.abs(v) <= 1e6);
const edgeKey = e => e.a + e.b;
/** Ходы, которые агент считает возможными: рёбра, о закрытии которых он не знает. */
const moves = (net, agent, at) =>
  net.edges
    .filter(e => (e.a === at || e.b === at) && agent.belief[edgeKey(e)] !== false)
    .map(e => (e.a === at ? e.b : e.a))
    .sort();

/** План: среди мест, до которых прогноз достаёт за N ходов, выбрать ближайшее к цели. Возвращает {path, left}. */
export function plan(net, agent, horizon) {
  const goal = node(net, agent.goal),
    from = { [agent.at]: null },
    depth = { [agent.at]: 0 },
    queue = [agent.at];
  if (!goal) return { path: [agent.at], left: null };
  while (queue.length) {
    const at = queue.shift();
    if (depth[at] >= horizon) continue;
    for (const to of moves(net, agent, at))
      if (!(to in depth)) {
        depth[to] = depth[at] + 1;
        from[to] = at;
        queue.push(to);
      }
  }
  const end = Object.keys(depth).sort(
      (a, b) => far(node(net, a), goal) - far(node(net, b), goal) || depth[a] - depth[b] || (a < b ? -1 : 1)
    )[0],
    path = [end];
  while (from[path[0]]) path.unshift(from[path[0]]);
  return { path, left: far(node(net, end), goal) };
}
/** Агент видит только рёбра у места, где стоит. */
const look = (net, a) => ({
  ...a,
  belief: {
    ...a.belief,
    ...Object.fromEntries(net.edges.filter(e => e.a === a.at || e.b === a.at).map(e => [edgeKey(e), e.open])),
  },
});
const puts = (net, a, n) => ({ ...net, agents: net.agents.map(x => (x === a ? n : x)) });

export const agent = {
  label: 'Агент с целью',
  nodeWord: 'место',
  passport: {
    primary: 'Места, ходы и агент с целью',
    derived: 'Поведение — первый ход лучшего из прогнозов',
    identity: 'Агент тот же, пока та же цель и память о мире',
    causes: 'Прогноз, построенный из прошлого опыта. Само будущее ни на что не действует',
    memory: 'Что агент видел: какие ходы открыты',
    merge: 'Не рассматривается',
    opens: 'Отличается ли стремление от хорошо устроенного прогноза',
    trials: 'Закрыть путь и посмотреть, меняет ли агент план; отнять прогноз',
    level: 'Ход: горизонт прогноза меняет путь',
  },
  configKeys: ['agents'],
  empty: config =>
    config.agents !== undefined && !Array.isArray(config.agents)
      ? no('net.agents', 'agents', 'Нужен список агентов.')
      : { net: { counters: { node: 0, agent: 0 }, nodes: [], edges: [], agents: [], beat: 0 } },
  extra: config => (config.agents ?? []).map((q, i) => ['act', { do: 'place', ...q }, `agents[${i}]`]),
  fields: {
    add: ['name', 'x'],
    remove: ['id'],
    link: ['a', 'b', 'open'],
    unlink: ['a', 'b'],
    set: ['id', 'set'],
    act: ['do', 'id', 'name', 'at', 'goal'],
  },
  add(net, q) {
    if (net.nodes.length >= MAX_NODES) return no('net.limit', '', `Мест не больше ${MAX_NODES}.`);
    if (q.name !== undefined && !isName(q.name)) return no('net.name', 'name', 'Имя — строка до 120 знаков.');
    if (q.x !== undefined && !isPlace(q.x)) return no('net.place', 'x', 'Место — два конечных числа.');
    const [counters, id] = next(net, 'node', 'n'),
      n = { id, name: q.name ?? `Место ${counters.node}`, x: (q.x ?? [counters.node - 1, 0]).map(round) };
    return { net: { ...net, counters, nodes: [...net.nodes, n] }, who: [id], facts: { name: n.name } };
  },
  remove(net, q) {
    const n = node(net, q.id);
    if (!n) return no('net.missing', 'id', `Места «${q.id}» нет.`);
    if (net.agents.some(a => a.at === n.id || a.goal === n.id))
      return no('net.used', 'id', 'Здесь стоит агент, или это его цель.');
    return {
      net: {
        ...net,
        nodes: net.nodes.filter(x => x !== n),
        edges: net.edges.filter(e => e.a !== n.id && e.b !== n.id),
      },
      who: [n.id],
      facts: { name: n.name },
    };
  },
  /** open: false — ход закрыт, и агент узнает об этом, только подойдя. */
  link(net, q) {
    if (!node(net, q.a) || !node(net, q.b) || q.a === q.b)
      return no('net.pair', 'a', 'Ход соединяет два разных места.');
    if (q.open !== undefined && typeof q.open !== 'boolean') return no('net.open', 'open', 'Нужно true или false.');
    const [a, b] = pairKey(q.a, q.b),
      old = net.edges.find(e => e.a === a && e.b === b),
      e = { a, b, open: q.open ?? true };
    return {
      net: { ...net, edges: old ? net.edges.map(x => (x === old ? e : x)) : [...net.edges, e] },
      who: [a, b],
      facts: { a: node(net, a).name, b: node(net, b).name, open: e.open },
    };
  },
  unlink(net, q) {
    const [a, b] = pairKey(String(q.a), String(q.b)),
      e = net.edges.find(x => x.a === a && x.b === b);
    return e
      ? {
          net: { ...net, edges: net.edges.filter(x => x !== e) },
          who: [a, b],
          facts: { a: node(net, a).name, b: node(net, b).name },
        }
      : no('net.pair', 'a', 'Такого хода нет.');
  },
  set(net, q) {
    const n = node(net, q.id),
      s = q.set ?? {};
    if (!n) return no('net.missing', 'id', `Места «${q.id}» нет.`);
    const odd = Object.keys(s).find(k => !['name', 'x'].includes(k));
    if (
      odd ||
      !Object.keys(s).length ||
      (s.name !== undefined && !isName(s.name)) ||
      (s.x !== undefined && !isPlace(s.x))
    )
      return no('net.field', `set.${odd ?? ''}`, 'Менять можно имя и место.');
    return {
      net: { ...net, nodes: net.nodes.map(x => (x === n ? { ...n, ...s } : x)) },
      who: [n.id],
      facts: { name: n.name, set: s },
    };
  },
  act(net, q) {
    if (q.do === 'place') {
      if (net.agents.length >= 12) return no('net.limit', '', 'Агентов не больше двенадцати.');
      if (!node(net, q.at) || !node(net, q.goal)) return no('net.place', 'at', 'Агенту нужны место и цель.');
      if (q.name !== undefined && !isName(q.name)) return no('net.name', 'name', 'Имя — строка до 120 знаков.');
      const [counters, id] = next(net, 'agent', 'a'),
        a = look(net, {
          id,
          name: q.name ?? `Агент ${counters.agent}`,
          at: q.at,
          goal: q.goal,
          belief: {},
          path: [q.at],
          steps: 0,
          wrong: 0,
          done: q.at === q.goal,
          stuck: false,
        });
      return {
        net: { ...net, counters, agents: [...net.agents, a] },
        kind: 'agent.placed',
        who: [id, q.at],
        facts: { name: a.name, at: node(net, q.at).name, goal: node(net, q.goal).name },
      };
    }
    const a = net.agents.find(x => x.id === q.id);
    if (!a) return no('net.missing', 'id', `Агента «${q.id}» нет.`);
    if (q.do === 'aim')
      return node(net, q.goal)
        ? {
            net: puts(net, a, { ...a, goal: q.goal, done: a.at === q.goal }),
            kind: 'agent.aimed',
            who: [a.id],
            facts: { name: a.name, goal: node(net, q.goal).name },
          }
        : no('net.place', 'goal', 'Такого места нет.');
    if (q.do === 'dismiss')
      return {
        net: { ...net, agents: net.agents.filter(x => x !== a) },
        kind: 'agent.dismissed',
        who: [a.id],
        facts: { name: a.name },
      };
    return no('net.act', 'do', 'Такого действия нет.', 'Есть: place, aim, dismiss.');
  },
  step(net0, { p, t, h, tick, seed, emit }) {
    // мир меняется сам; агент узнаёт об этом, только подойдя
    let net = {
      ...net0,
      edges: net0.edges.map(e =>
        happens({ seed, tick, h }, edgeKey(e), 'flip', p.flipRate)
          ? { ...e, open: chance({ seed, tick }, edgeKey(e), 'flip', 1)[0] < 0.5 }
          : e
      ),
    };
    if (t < net0.beat + p.moveTime - 1e-9 * h) return net;
    net = { ...net, beat: net0.beat + p.moveTime };
    for (const id of net.agents.map(a => a.id)) {
      const old = net.agents.find(x => x.id === id);
      if (old.done) {
        net = puts(net, old, look(net, old));
        continue;
      }
      let a = look(net, old);
      const q = plan(net, a, p.planHorizon),
        to = q.path[1];
      const failed =
        old.path.length > 1 && old.path.some((k, i) => i && a.belief[pairKey(old.path[i - 1], k).join('')] === false);
      if (failed) {
        a = { ...a, wrong: a.wrong + 1 };
        emit('agent.replanned', [id], { name: a.name, at: node(net, a.at).name, wrong: a.wrong });
      }
      if (!to) {
        if (!old.stuck) emit('agent.stuck', [id], { name: a.name, at: node(net, a.at).name, horizon: p.planHorizon });
        net = puts(net, old, { ...a, path: [a.at], stuck: true });
        continue;
      }
      a = look(net, { ...a, at: to, path: q.path.slice(1), steps: a.steps + 1, done: to === a.goal, stuck: false });
      net = puts(net, old, a);
      if (a.done)
        emit('agent.arrived', [id, to], { name: a.name, at: node(net, to).name, steps: a.steps, wrong: a.wrong });
    }
    return net;
  },
  measures: net => {
    const a = net.agents[0];
    return {
      goalDistance: a ? far(node(net, a.at), node(net, a.goal)) : null,
      agentSteps: a?.steps ?? null,
      wrongPlans: a?.wrong ?? null,
      arrived: net.agents.filter(x => x.done).length,
    };
  },
  warnings: net => (net.agents.length ? [] : ['net.void', 'В мире нет ни одного агента: выбирать некому.']),
  spec: () => ({
    counters: { node: 'nat', agent: 'nat' },
    nodes: [{ id: 'id:n', name: 'text', x: ['num', 2] }, MAX_NODES],
    edges: [{ a: 'id:n', b: 'id:n', open: 'bool' }, NET_LIMITS.links],
    agents: [null, 12],
    beat: 'num',
  }),
  check: n =>
    unique(n.nodes.map(x => x.id)) &&
    n.nodes.every(x => x.x.length === 2 && Number(x.id.slice(1)) <= n.counters.node) &&
    n.edges.every(e => e.a < e.b && node(n, e.a) && node(n, e.b)) &&
    n.agents.every(
      a =>
        a &&
        /^a\d{4,}$/.test(a.id) &&
        Number(a.id.slice(1)) <= n.counters.agent &&
        isName(a.name) &&
        node(n, a.at) &&
        node(n, a.goal) &&
        Array.isArray(a.path) &&
        a.path.every(k => typeof k === 'string') &&
        Number.isSafeInteger(a.steps) &&
        Number.isSafeInteger(a.wrong) &&
        typeof a.done === 'boolean' &&
        typeof a.stuck === 'boolean' &&
        a.belief &&
        typeof a.belief === 'object' &&
        Object.values(a.belief).every(v => typeof v === 'boolean')
    ),
  toCommon: net => ({
    nodes: net.nodes.map(n => ({ key: n.id, name: n.name, level: net.agents.some(a => a.at === n.id) ? 1 : 0 })),
    links: net.edges.map(e => ({ a: e.a, b: e.b, strength: e.open ? 1 : 0 })),
    records: [],
    lost: [`Агенты (${net.agents.length}), их цели и память о закрытых ходах.`, 'Расстояния между местами.'],
  }),
  fromCommon: c => {
    const list = c.nodes.slice(0, MAX_NODES),
      id = new Map(list.map((n, i) => [n.key, 'n' + String(i + 1).padStart(4, '0')])),
      side = Math.ceil(Math.sqrt(list.length));
    return {
      config: {
        nodes: list.map((n, i) => ({ name: n.name, x: [i % side, Math.floor(i / side)] })),
        links: c.links
          .filter(q => id.has(q.a) && id.has(q.b))
          .slice(0, NET_LIMITS.links)
          .map(q => ({ a: id.get(q.a), b: id.get(q.b), open: q.strength > 0 })),
        ...(list.length > 1 ? { agents: [{ at: 'n0001', goal: id.get(list[list.length - 1].key) }] } : {}),
      },
      dropped: [
        'Состояния узлов.',
        ...(c.nodes.length > MAX_NODES ? [`Узлы сверх ${MAX_NODES}.`] : []),
        ...(c.records.length ? [`Прежние записи (${c.records.length}).`] : []),
      ],
      invented: ['Места разложены сеткой.', 'Один агент: из первого места в последнее.'],
    };
  },
};

// Эмерджентизм (§7.4, 8.3): правило поверх обмена между носителями. Коллектив — группа, где обмен держится выше порога.
// Порог распознавания (detectAt) меняет только название происходящего. Действует на носители другой закон со своим порогом
// (actAt) и силой (feedback): при нулевой силе коллектив — чистое описание и траекторий не меняет.
import { hazard } from '../core/philox.js';
import { recognise } from './collective.js';
import { NET_LIMITS, chance, clamp, groupsOf, isName, next, no, pairKey, unique } from './base.js';

const MAX_NODES = 100,
  FACTS = 64;
const node = (net, id) => net.nodes.find(n => n.id === id);
const key = e => e.a + e.b;
const union = (net, ids) => new Set(ids.flatMap(id => node(net, id).facts)).size;
const isFacts = a =>
  Array.isArray(a) && a.length <= FACTS && a.every(x => Number.isInteger(x) && x >= 0 && x < FACTS) && unique(a);

/** Вероятность обмена по ребру за такт: своя плюс действие коллектива, всегда в пределах [0, 1]. */
export const exchangeChance = (p, h, macro) => clamp(hazard(p.exchangeRate, h) + p.feedback * macro);
/** Коллективы по закону обратного действия: группы рёбер, где обмен не слабее actAt. macro — доля знаний, доступная всем. */
export function acting(net, p) {
  return groupsOf(
    net.nodes.map(n => n.id),
    net.edges.filter(e => e.flow >= p.actAt)
  )
    .filter(g => g.length > 1)
    .map(members => ({ members, macro: union(net, members) / FACTS }));
}
/** Описание носителей без классификации: по нему сравнивают миры с разными детекторами. */
export const micro = net => ({
  nodes: net.nodes.map(({ id, facts }) => ({ id, facts })),
  edges: net.edges.map(({ a, b, flow, count }) => ({ a, b, flow, count })),
});

export const emergentism = {
  label: 'Эмерджентизм',
  nodeWord: 'носитель',
  passport: {
    primary: 'Материальные носители и обмен между ними',
    derived: 'Коллектив — группа с устойчивым обменом; его величина — общая доступная память',
    identity: 'Коллектив тот же, пока обмен держится и состав преемствен',
    causes: 'При нулевой силе — только носители; иначе коллектив меняет вероятность обмена следующего такта',
    memory: 'У носителей; у коллектива — объединение их записей',
    merge: 'Группы сливаются, когда обмен между ними устойчив',
    opens: 'Действует ли целое само или это сокращённая запись о частях',
    trials: 'Выключить детектор, затем обратное действие, и сравнить ветви',
    level: 'Слабый вариант меняет смысл, сильный — ход',
  },
  configKeys: [],
  empty: () => ({ net: { counters: { node: 0, group: 0 }, nodes: [], edges: [], groups: [] } }),
  fields: { add: ['name', 'facts'], link: ['a', 'b'], unlink: ['a', 'b'], remove: ['id'], set: ['id', 'set'], act: [] },
  add(net, q) {
    if (net.nodes.length >= MAX_NODES) return no('net.limit', '', `Носителей не больше ${MAX_NODES}.`);
    if (q.name !== undefined && !isName(q.name)) return no('net.name', 'name', 'Имя — строка до 120 знаков.');
    const [counters, id] = next(net, 'node', 'n'),
      facts = q.facts ?? [(counters.node - 1) % FACTS];
    if (!isFacts(facts)) return no('net.facts', 'facts', `Знания — разные целые от 0 до ${FACTS - 1}.`);
    return {
      net: {
        ...net,
        counters,
        nodes: [
          ...net.nodes,
          { id, name: q.name ?? `Носитель ${counters.node}`, facts: [...facts].sort((a, b) => a - b) },
        ],
      },
      who: [id],
      facts: { name: q.name ?? `Носитель ${counters.node}`, facts: facts.length },
    };
  },
  remove(net, q) {
    const n = node(net, q.id);
    return n
      ? {
          net: {
            ...net,
            nodes: net.nodes.filter(x => x !== n),
            edges: net.edges.filter(e => e.a !== n.id && e.b !== n.id),
            groups: net.groups
              .map(g => ({ ...g, members: g.members.filter(m => m !== n.id) }))
              .filter(g => g.members.length > 1),
          },
          who: [n.id],
          facts: { name: n.name },
        }
      : no('net.missing', 'id', `Носителя «${q.id}» нет.`);
  },
  link(net, q) {
    if (!node(net, q.a) || !node(net, q.b) || q.a === q.b)
      return no('net.pair', 'a', 'Связь соединяет два разных носителя.');
    const [a, b] = pairKey(q.a, q.b);
    return net.edges.some(e => e.a === a && e.b === b)
      ? no('net.linked', 'a', 'Они уже связаны.')
      : {
          net: { ...net, edges: [...net.edges, { a, b, flow: 0, count: 0, hold: 0 }] },
          who: [a, b],
          facts: { a: node(net, a).name, b: node(net, b).name },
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
      : no('net.pair', 'a', 'Такой связи нет.');
  },
  set(net, q) {
    const n = node(net, q.id),
      s = q.set ?? {};
    if (!n) return no('net.missing', 'id', `Носителя «${q.id}» нет.`);
    const odd = Object.keys(s).find(k => !['name', 'facts'].includes(k));
    if (
      odd ||
      !Object.keys(s).length ||
      (s.name !== undefined && !isName(s.name)) ||
      (s.facts !== undefined && !isFacts(s.facts))
    )
      return no('net.field', `set.${odd ?? ''}`, 'Менять можно имя и знания носителя.');
    return {
      net: {
        ...net,
        nodes: net.nodes.map(x =>
          x === n ? { ...n, ...s, ...(s.facts ? { facts: [...s.facts].sort((a, b) => a - b) } : {}) } : x
        ),
      },
      who: [n.id],
      facts: { name: n.name, set: s },
    };
  },
  step(net0, { p, t, h, tick, seed, emit }) {
    const ctx = { seed, tick, h },
      groups = acting(net0, p),
      macro = new Map(groups.flatMap(g => g.members.map(m => [m, g]))),
      facts = new Map(net0.nodes.map(n => [n.id, n.facts])),
      fade = Math.exp(-h / p.flowTime);
    // обмен: одна и та же случайность при любой силе обратного действия, меняется только вероятность
    const edges = net0.edges.map(e => {
      const g = macro.get(e.a),
        own = g && g === macro.get(e.b),
        [u, v] = chance(ctx, key(e), 'trade');
      let { count } = e,
        hit = 0;
      if (u < exchangeChance(p, h, own ? g.macro : 0)) {
        hit = 1;
        count++;
        const [from, to] = v < 0.5 ? [e.a, e.b] : [e.b, e.a],
          news = net0.nodes.find(n => n.id === from).facts.filter(f => !facts.get(to).includes(f));
        if (news.length)
          facts.set(
            to,
            [...facts.get(to), news[Math.floor(chance(ctx, key(e), 'what')[0] * news.length)]].sort((a, b) => a - b)
          );
      }
      const flow = e.flow * fade + (hit * (1 - fade)) / h;
      return { ...e, flow, count, hold: p.detector === 'on' && flow >= p.detectAt ? e.hold + h : 0 };
    });
    for (const n of net0.nodes) {
      const own = facts.get(n.id);
      if (own.length > 1 && chance(ctx, n.id, 'forget')[0] < hazard(p.forgetRate, h)) {
        const k = Math.floor(chance(ctx, n.id, 'forget', 1)[0] * own.length);
        facts.set(
          n.id,
          own.filter((_, i) => i !== k)
        );
      }
    }
    let net = {
      ...net0,
      edges,
      nodes: net0.nodes.map(n => (facts.get(n.id) === n.facts ? n : { ...n, facts: facts.get(n.id) })),
    };
    // распознавание: только имена и события, на обмен оно не влияет
    const found =
      p.detector === 'on'
        ? groupsOf(
            net.nodes.map(n => n.id),
            edges.filter(e => e.hold >= p.detectTime - 1e-9)
          ).filter(g => g.length > 1)
        : [];
    return {
      ...net,
      ...recognise(net.groups, net.counters, found, { memory: members => union(net, members), t, emit }),
    };
  },
  measures: (net, p) => {
    const act = acting(net, p);
    return {
      collectives: net.groups.length,
      macroMemory: Math.max(0, ...act.map(g => g.macro)),
      exchanges: net.edges.reduce((s, e) => s + e.count, 0),
      meanFlow: net.edges.length ? net.edges.reduce((s, e) => s + e.flow, 0) / net.edges.length : 0,
      knowledge: net.nodes.length ? net.nodes.reduce((s, n) => s + n.facts.length, 0) / net.nodes.length : 0,
    };
  },
  warnings: net =>
    net.edges.length ? [] : ['net.void', 'Между носителями нет связей: обмена не будет, и возникать нечему.'],
  spec: () => ({
    counters: { node: 'nat', group: 'nat' },
    nodes: [{ id: 'id:n', name: 'text', facts: ['nat', FACTS] }, MAX_NODES],
    edges: [{ a: 'id:n', b: 'id:n', flow: 'num', count: 'nat', hold: 'num' }],
    groups: [{ id: 'id:g', members: ['id:n'], born: 'num', memory: 'nat' }],
  }),
  check: n =>
    unique(n.nodes.map(x => x.id)) &&
    n.nodes.every(x => isFacts(x.facts) && Number(x.id.slice(1)) <= n.counters.node) &&
    n.edges.every(e => e.a < e.b && node(n, e.a) && node(n, e.b) && e.flow >= 0 && e.hold >= 0) &&
    n.groups.every(g => g.members.every(m => node(n, m)) && Number(g.id.slice(1)) <= n.counters.group),
  toCommon: net => ({
    nodes: net.nodes.map(n => ({ key: n.id, name: n.name, level: n.facts.length / FACTS })),
    links: net.edges.map(e => ({ a: e.a, b: e.b, strength: clamp(e.flow) })),
    records: [],
    lost: [
      'Какие именно знания есть у каждого носителя: остаётся их доля.',
      `Коллективы (${net.groups.length}) и их общая память.`,
    ],
  }),
  fromCommon: c => {
    const id = new Map(c.nodes.slice(0, MAX_NODES).map((n, i) => [n.key, 'n' + String(i + 1).padStart(4, '0')]));
    return {
      config: {
        nodes: c.nodes.slice(0, MAX_NODES).map((n, i) => ({
          name: n.name,
          facts: Array.from({ length: Math.max(1, Math.round(n.level * 8)) }, (_, k) => (i + k * 7) % FACTS),
        })),
        links: c.links
          .filter(q => id.has(q.a) && id.has(q.b))
          .slice(0, NET_LIMITS.links)
          .map(q => ({ a: id.get(q.a), b: id.get(q.b) })),
      },
      dropped: [
        'Сила связей: обмен начинается с нуля.',
        ...(c.nodes.length > MAX_NODES ? [`Узлы сверх ${MAX_NODES}.`] : []),
        ...(c.records.length ? [`Прежние записи (${c.records.length}).`] : []),
      ],
      invented: ['Набор знаний: от одного до восьми по прежней величине узла.'],
    };
  },
};

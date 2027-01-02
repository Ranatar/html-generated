// Информационная онтология (§8.3, 7.4): сеть автоматов. У узла — биты состояния, предел памяти и бюджет операций;
// у ребра — задержка и пропускная способность. Расстояние — наименьшая задержка. Время вычисления на компьютере игрока
// в бюджет мира не входит: считаются только операции, которые объявляет закон.
import { soundWatch, watch, watchSpec } from './collective.js';
import { NET_LIMITS, isName, next, no, oneOf, pairKey, unique } from './base.js';

export const NODE_RULES = {
  hold: 'хранить',
  copy: 'повторять соседа',
  majority: 'решать большинством',
  xor: 'складывать по модулю 2',
};
export const OVERFLOW = { queue: 'ждать в очереди', drop: 'терять' };
/** Прошлое помнится не короче PAST тактов и не короче самой долгой задержки: иначе автомат узнал бы о соседе раньше, чем дошёл сигнал. */
const MAX_NODES = 64,
  PAST = 32,
  MAX_DELAY = 1000;
const node = (net, id) => net.nodes.find(n => n.id === id);

/** Дерево кратчайших задержек от узла: {узел: {d, via}}. Равные пути разрешает меньший ID. */
export function distances(net, from) {
  const out = { [from]: { d: 0, via: null } },
    done = new Set();
  for (;;) {
    const at = Object.keys(out)
      .filter(k => !done.has(k))
      .sort((a, b) => out[a].d - out[b].d || (a < b ? -1 : 1))[0];
    if (at === undefined) return out;
    done.add(at);
    for (const e of net.edges) {
      const o = e.a === at ? e.b : e.b === at ? e.a : null;
      if (!o || done.has(o)) continue;
      const d = out[at].d + e.delay;
      if (!out[o] || d < out[o].d || (d === out[o].d && at < out[o].via)) out[o] = { d, via: at };
    }
  }
}
/** Путь наименьшей задержки: список узлов либо null. */
export function route(net, from, to) {
  const d = distances(net, from);
  if (!d[to]) return null;
  const path = [to];
  while (path[0] !== from) path.unshift(d[path[0]].via);
  return path;
}

/** Длина описания по объявленному кодеку: повторы «бит × длина» либо сами биты — что короче; один бит — признак выбора. */
export function describe(bits) {
  if (!bits) return 0;
  const runs = bits.match(/0+|1+/g),
    w = Math.ceil(Math.log2(bits.length + 1));
  return 1 + Math.min(bits.length, runs.length * (1 + w));
}
export const CODEC = 'rle.v1: один бит выбора и либо сами биты, либо пары «бит, длина»';
const used = (net, id) =>
  node(net, id).bits.length + net.packets.filter(q => q.at === id).reduce((s, q) => s + q.held, 0);
const state = net => net.nodes.map(n => n.bits).join('');
const packetsOk = q => typeof q === 'string' && /^[01]{1,4096}$/.test(q);

export const information = {
  label: 'Информационная онтология',
  nodeWord: 'узел',
  passport: {
    primary: 'Конечные автоматы и связи между ними',
    derived: 'Вещь — узор состояний, который повторяется',
    identity: 'Тот же узор, даже на других узлах',
    causes: 'Сообщения по рёбрам; мгновенного действия нет',
    memory: 'Биты узлов, их число ограничено бюджетом',
    merge: 'Сети соединяются рёбрами',
    opens: 'Есть ли что-то, кроме узора',
    trials: 'Передать одно сообщение по разным сетям; урезать память и операции',
    level: 'Ход: расстояние — это задержка, нехватка памяти или операций меняет историю',
  },
  configKeys: [],
  empty: () => ({
    net: {
      counters: { node: 0, packet: 0 },
      nodes: [],
      edges: [],
      packets: [],
      done: [],
      past: [],
      ops: 0,
      dropped: 0,
    },
  }),
  refit(net, p) {
    const full = net.nodes.find(n => used(net, n.id) > p.memoryBudget);
    return full
      ? no(
          'net.memory',
          'value',
          `Узел «${full.name}» уже занимает ${used(net, full.id)} бит.`,
          'Сначала освободите память или задайте больший бюджет.'
        )
      : { net };
  },
  fields: {
    add: ['name', 'bits', 'rule'],
    link: ['a', 'b', 'delay', 'capacity'],
    unlink: ['a', 'b'],
    remove: ['id'],
    set: ['id', 'set'],
    act: ['do', 'from', 'to', 'bits', 'name'],
  },
  /** bits — начальное состояние, rule — закон перехода узла. */
  add(net, q, t, p) {
    if (net.nodes.length >= MAX_NODES) return no('net.limit', '', `Узлов не больше ${MAX_NODES}.`);
    if (q.name !== undefined && !isName(q.name)) return no('net.name', 'name', 'Имя — строка до 120 знаков.');
    const bits = q.bits ?? '0',
      rule = q.rule ?? 'hold';
    if (!packetsOk(bits)) return no('net.bits', 'bits', 'Состояние — строка из нулей и единиц.');
    if (!Object.hasOwn(NODE_RULES, String(rule)))
      return no('net.rule', 'rule', 'Такого закона узла нет.', `Есть: ${Object.keys(NODE_RULES).join(', ')}.`);
    if (bits.length > p.memoryBudget)
      return no(
        'net.memory',
        'bits',
        `Узел не хранит больше ${p.memoryBudget} бит.`,
        'Увеличьте бюджет памяти или сократите состояние.'
      );
    const [counters, id] = next(net, 'node', 'n');
    return {
      net: { ...net, counters, nodes: [...net.nodes, { id, name: q.name ?? `Узел ${counters.node}`, bits, rule }] },
      who: [id],
      facts: { name: q.name ?? `Узел ${counters.node}`, bits: bits.length, rule },
    };
  },
  remove(net, q) {
    const n = node(net, q.id);
    if (!n) return no('net.missing', 'id', `Узла «${q.id}» нет.`);
    const lost = net.packets.filter(x => x.at === n.id || x.to === n.id || x.path.includes(n.id));
    return {
      net: {
        ...net,
        nodes: net.nodes.filter(x => x !== n),
        edges: net.edges
          .filter(e => e.a !== n.id && e.b !== n.id)
          .map(e => ({ ...e, wire: e.wire.filter(w => !lost.some(x => x.id === w.packet)) })),
        packets: net.packets.filter(x => !lost.includes(x)),
        dropped: net.dropped + lost.length,
      },
      who: [n.id],
      facts: { name: n.name, packets: lost.length },
    };
  },
  /** delay — тактов в пути, capacity — бит за такт в каждую сторону. */
  link(net, q) {
    if (!node(net, q.a) || !node(net, q.b) || q.a === q.b)
      return no('net.pair', 'a', 'Ребро соединяет два разных узла.');
    const delay = q.delay ?? 1,
      capacity = q.capacity ?? 1;
    if (!Number.isInteger(delay) || delay < 1 || delay > MAX_DELAY)
      return no('net.delay', 'delay', 'Задержка — целое число тактов от 1 до 1000: мгновенных связей нет.');
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 1000)
      return no('net.capacity', 'capacity', 'Пропускная способность — от 1 до 1000 бит за такт.');
    const [a, b] = pairKey(q.a, q.b),
      old = net.edges.find(e => e.a === a && e.b === b),
      e = { a, b, wire: [], ...old, delay, capacity };
    return {
      net: { ...net, edges: old ? net.edges.map(x => (x === old ? e : x)) : [...net.edges, e] },
      who: [a, b],
      facts: { a: node(net, a).name, b: node(net, b).name, delay, capacity },
    };
  },
  unlink(net, q) {
    const [a, b] = pairKey(String(q.a), String(q.b)),
      e = net.edges.find(x => x.a === a && x.b === b);
    if (!e) return no('net.pair', 'a', 'Такого ребра нет.');
    const cut = net.packets.filter(x =>
      x.path.some((k, i) => i && pairKey(x.path[i - 1], k).join() === `${a},${b}` && i >= x.path.indexOf(x.at))
    );
    return {
      net: {
        ...net,
        edges: net.edges
          .filter(x => x !== e)
          .map(x => ({ ...x, wire: x.wire.filter(w => !cut.some(c => c.id === w.packet)) })),
        packets: net.packets.filter(x => !cut.includes(x)),
        dropped: net.dropped + cut.length,
      },
      who: [a, b],
      facts: { a: node(net, a).name, b: node(net, b).name, packets: cut.length },
    };
  },
  set(net, q, t, p) {
    const n = node(net, q.id);
    if (!n) return no('net.missing', 'id', `Узла «${q.id}» нет.`);
    const s = q.set ?? {},
      odd = Object.keys(s).find(k => !['name', 'bits', 'rule'].includes(k));
    if (odd || !Object.keys(s).length)
      return no('net.field', `set.${odd ?? ''}`, 'Менять можно имя, биты и закон узла.');
    if (
      (s.name !== undefined && !isName(s.name)) ||
      (s.bits !== undefined && !packetsOk(s.bits)) ||
      (s.rule !== undefined && !Object.hasOwn(NODE_RULES, String(s.rule)))
    )
      return no('net.value', 'set', 'Имя — строка, биты — нули и единицы, закон — из списка.');
    if (s.bits !== undefined && used(net, n.id) - n.bits.length + s.bits.length > p.memoryBudget)
      return no('net.memory', 'set.bits', `Узел не хранит больше ${p.memoryBudget} бит.`);
    return {
      net: { ...net, nodes: net.nodes.map(x => (x === n ? { ...n, ...s } : x)) },
      who: [n.id],
      facts: { name: n.name, set: s },
    };
  },
  /** Отправить сообщение: биты идут по пути наименьшей задержки порциями не больше пропускной способности. */
  act(net, q, t, p) {
    if (q.do !== 'send') return no('net.act', 'do', 'Такого действия нет.', 'Есть: send.');
    if (!node(net, q.from) || !node(net, q.to) || q.from === q.to)
      return no('net.pair', 'from', 'Сообщение идёт между двумя разными узлами.');
    if (!packetsOk(q.bits)) return no('net.bits', 'bits', 'Сообщение — строка из нулей и единиц.');
    const path = route(net, q.from, q.to);
    if (!path) return no('net.route', 'to', 'Пути между узлами нет.', 'Добавьте ребро.');
    if (net.packets.length >= 200) return no('net.limit', '', 'В сети слишком много сообщений.');
    if (used(net, q.from) + q.bits.length > p.memoryBudget && p.overflow === 'drop')
      return {
        net: { ...net, dropped: net.dropped + 1 },
        kind: 'packet.dropped',
        who: [q.from],
        facts: { name: q.name ?? 'Сообщение', at: node(net, q.from).name, bits: q.bits.length, why: 'память' },
      };
    if (used(net, q.from) + q.bits.length > p.memoryBudget)
      return no(
        'net.memory',
        'bits',
        'Отправителю не хватает памяти, чтобы подготовить сообщение.',
        'Увеличьте бюджет памяти или сократите сообщение.'
      );
    const [counters, id] = next(net, 'packet', 'm');
    return {
      net: {
        ...net,
        counters,
        packets: [
          ...net.packets,
          {
            id,
            name: q.name ?? `Сообщение ${counters.packet}`,
            bits: q.bits,
            from: q.from,
            to: q.to,
            path,
            at: q.from,
            held: q.bits.length,
            moving: 0,
            sent: t,
            waits: 0,
          },
        ],
      },
      kind: 'packet.sent',
      who: [q.from],
      facts: {
        packet: id,
        from: node(net, q.from).name,
        to: node(net, q.to).name,
        bits: q.bits.length,
        least: distances(net, q.from)[q.to].d,
      },
    };
  },
  step(net0, { p, t, h, tick, emit }) {
    let { edges, packets, dropped } = net0;
    const done = [...net0.done],
      ops = Object.fromEntries(net0.nodes.map(n => [n.id, p.opsBudget])),
      name = id => node(net0, id)?.name ?? id;
    let spent = 0;
    const hits = []; // кто с кем обменялся: для распознавания коллективов
    // 1. биты в пути приходят; узлу нужна память, иначе они ждут на ребре либо теряются
    const room = id =>
      p.memoryBudget -
      node(net0, id).bits.length -
      packets.filter(q => q.at === id).reduce((s, q) => s + q.held, 0) -
      edges.reduce((s, e) => s + e.wire.reduce((a, w) => a + (w.to === id && w.landed ? w.bits : 0), 0), 0);
    const arrived = new Map();
    edges = edges.map(e => {
      const wire = [];
      for (const w of e.wire) {
        if (w.landed || w.due > tick + 1) {
          wire.push(w);
          continue;
        }
        const q = packets.find(x => x.id === w.packet);
        if (!q) continue;
        if (w.to !== q.to && room(w.to) - (arrived.get(w.to) ?? 0) < w.bits) {
          if (p.overflow === 'drop') {
            arrived.set('x' + q.id, true);
            emit('packet.dropped', [w.to], { name: q.name, at: name(w.to), bits: q.bits.length, why: 'память' });
          } else wire.push(w);
          continue;
        }
        arrived.set(w.to, (arrived.get(w.to) ?? 0) + (w.to === q.to ? 0 : w.bits));
        wire.push({ ...w, landed: true });
      }
      return { ...e, wire };
    });
    const bad = new Set([...arrived.keys()].filter(k => k.startsWith('x')).map(k => k.slice(1)));
    dropped += bad.size;
    packets = packets.filter(q => !bad.has(q.id));
    edges = edges.map(e => ({ ...e, wire: e.wire.filter(w => !bad.has(w.packet)) }));
    // 2. собранное целиком сообщение переходит на следующий узел; на конечном — доставлено
    packets = packets.flatMap(q => {
      const landed = edges
        .flatMap(e => e.wire.filter(w => w.packet === q.id && w.landed))
        .reduce((s, w) => s + w.bits, 0);
      if (q.held || landed < q.bits.length) return [q];
      const at = q.path[q.path.indexOf(q.at) + 1];
      edges = edges.map(e => ({ ...e, wire: e.wire.filter(w => w.packet !== q.id) }));
      hits.push([q.at, at]);
      if (at !== q.to) return [{ ...q, at, held: q.bits.length, moving: 0 }];
      const least = distances(net0, q.from)[q.to]?.d ?? null;
      done.push({
        id: q.id,
        name: q.name,
        from: q.from,
        to: q.to,
        bits: q.bits.length,
        sent: q.sent,
        got: t,
        waits: q.waits,
      });
      emit('packet.delivered', [q.to, q.from], {
        name: q.name,
        from: name(q.from),
        to: name(q.to),
        bits: q.bits.length,
        delay: t - q.sent,
        least: least === null ? null : least * h,
        waits: q.waits,
      });
      return [];
    });
    // 3. отправка: каждый бит — одна операция узла; ребро берёт не больше своей пропускной способности в каждую сторону
    const load = new Map();
    packets = packets.map(q => {
      if (!q.held) return q;
      const to = q.path[q.path.indexOf(q.at) + 1],
        [a, b] = pairKey(q.at, to),
        e = edges.find(x => x.a === a && x.b === b);
      if (!e) return q;
      const key = q.at + to,
        n = Math.min(q.held, ops[q.at], e.capacity - (load.get(key) ?? 0));
      if (n <= 0) return { ...q, waits: q.waits + 1 };
      ops[q.at] -= n;
      spent += n;
      load.set(key, (load.get(key) ?? 0) + n);
      edges = edges.map(x =>
        x === e ? { ...x, wire: [...x.wire, { packet: q.id, to, bits: n, due: tick + 1 + e.delay, landed: false }] } : x
      );
      return { ...q, held: q.held - n, moving: q.moving + n };
    });
    // 4. автоматы: новое состояние — функция прошлых состояний соседей, дошедших за задержку ребра
    const back = (id, d) =>
      d <= 1 ? node(net0, id).bits : (net0.past[Math.max(0, net0.past.length - (d - 1))]?.[id] ?? node(net0, id).bits);
    const nodes = net0.nodes.map(n => {
      if (n.rule === 'hold') return n;
      const near = edges.filter(e => e.a === n.id || e.b === n.id).map(e => back(e.a === n.id ? e.b : e.a, e.delay));
      if (!near.length) return n;
      if (ops[n.id] < near.length) return n;
      ops[n.id] -= near.length;
      spent += near.length; // операций не хватило — переход отложен
      const bits = [...n.bits]
        .map((own, i) => {
          const v = near.map(x => Number(x[i % x.length])),
            s = v.reduce((a, x) => a + x, 0);
          return String(
            n.rule === 'copy'
              ? v[0]
              : n.rule === 'xor'
                ? s % 2
                : 2 * s === v.length
                  ? Number(own)
                  : Number(2 * s > v.length)
          );
        })
        .join('');
      if (bits === n.bits) return n;
      for (const e of edges) if (e.a === n.id || e.b === n.id) hits.push([e.a, e.b]);
      return { ...n, bits };
    });
    const past = [...net0.past, Object.fromEntries(net0.nodes.map(n => [n.id, n.bits]))].slice(
      -Math.max(PAST, ...edges.map(e => e.delay))
    );
    const { watch: seen, ...rest } = net0,
      out = {
        ...rest,
        nodes,
        edges,
        packets,
        done: done.slice(-NET_LIMITS.records),
        past,
        ops: net0.ops + spent,
        dropped,
      };
    return p.detector === 'on'
      ? {
          ...out,
          watch: watch(seen, {
            ids: nodes.map(n => n.id),
            hits,
            memory: m => m.reduce((s, id) => s + used(out, id), 0),
            at: p.detectAt,
            time: p.detectTime,
            tau: p.flowTime,
            h,
            t,
            emit,
          }),
        }
      : out;
  },
  /** Период узора: 1 — неподвижен, n — повторяется через n тактов, null — повтора пока нет. */
  period(net) {
    const now = state(net),
      k = [...net.past].reverse().findIndex(x => net.nodes.map(n => x[n.id] ?? '').join('') === now);
    return k < 0 ? null : k + 1;
  },
  measures(net, p) {
    const bits = state(net),
      memory = net.nodes.reduce((s, n) => s + used(net, n.id), 0),
      kinds = new Set(net.nodes.map(n => n.bits)).size,
      last = net.done[net.done.length - 1];
    return {
      memoryUsed: memory,
      memoryFree: net.nodes.length * p.memoryBudget - memory,
      variety: kinds,
      describeLength: describe(bits),
      lastDelay: last ? last.got - last.sent : null,
      delivered: net.done.length,
      waiting: net.packets.length,
      patternPeriod: information.period(net),
      netOps: net.ops,
      netDropped: net.dropped,
    };
  },
  warnings: net => (net.nodes.length ? [] : ['net.void', 'В сети нет ни одного узла.']),
  spec: () => ({
    counters: { node: 'nat', packet: 'nat' },
    nodes: [{ id: 'id:n', name: 'text', bits: 'bits', rule: oneOf(...Object.keys(NODE_RULES)) }, MAX_NODES],
    edges: [
      {
        a: 'id:n',
        b: 'id:n',
        delay: 'nat',
        capacity: 'nat',
        wire: [{ packet: 'id:m', to: 'id:n', bits: 'nat', due: 'nat', landed: 'bool' }, 100000],
      },
      NET_LIMITS.links,
    ],
    packets: [
      {
        id: 'id:m',
        name: 'text',
        bits: 'bits',
        from: 'id:n',
        to: 'id:n',
        path: ['id:n', MAX_NODES],
        at: 'id:n',
        held: 'nat',
        moving: 'nat',
        sent: 'num',
        waits: 'nat',
      },
      200,
    ],
    done: [{ id: 'id:m', name: 'text', from: 'id:n', to: 'id:n', bits: 'nat', sent: 'num', got: 'num', waits: 'nat' }],
    past: null,
    ops: 'nat',
    dropped: 'nat',
    watch: watchSpec('n'),
  }),
  check: (n, p) =>
    soundWatch(n.watch) &&
    unique(n.nodes.map(x => x.id)) &&
    n.nodes.every(x => x.bits.length && Number(x.id.slice(1)) <= n.counters.node && used(n, x.id) <= p.memoryBudget) &&
    n.edges.every(e => e.a < e.b && node(n, e.a) && node(n, e.b) && e.delay >= 1 && e.capacity >= 1) &&
    n.packets.every(
      q =>
        q.bits.length && q.path.includes(q.at) && q.path.every(k => node(n, k)) && q.held + q.moving === q.bits.length
    ) &&
    Array.isArray(n.past) &&
    n.past.length <= MAX_DELAY &&
    n.past.every(x => x && typeof x === 'object' && Object.values(x).every(b => /^[01]*$/.test(b))),
  toCommon: net => ({
    nodes: net.nodes.map(n => ({
      key: n.id,
      name: n.name,
      level: [...n.bits].filter(b => b === '1').length / n.bits.length,
    })),
    links: net.edges.map(e => ({ a: e.a, b: e.b, strength: 1 / e.delay })),
    records: net.done
      .filter(q => node(net, q.to))
      .map(q => ({ node: q.to, t: q.got, text: `Получено: ${q.name}, ${q.bits} бит` })),
    lost: [
      'Точные биты узлов: остаётся доля единиц.',
      'Законы узлов, пропускная способность рёбер.',
      ...(net.packets.length ? [`Сообщения в пути (${net.packets.length}).`] : []),
    ],
  }),
  fromCommon: c => {
    const id = new Map(c.nodes.slice(0, MAX_NODES).map((n, i) => [n.key, 'n' + String(i + 1).padStart(4, '0')]));
    return {
      config: {
        nodes: c.nodes.slice(0, MAX_NODES).map(n => ({
          name: n.name,
          bits: Array.from({ length: 8 }, (_, i) => (i < Math.round(8 * n.level) ? '1' : '0')).join(''),
        })),
        links: c.links
          .filter(q => q.strength > 0 && id.has(q.a) && id.has(q.b))
          .slice(0, NET_LIMITS.links)
          .map(q => ({
            a: id.get(q.a),
            b: id.get(q.b),
            delay: Math.min(1000, Math.max(1, Math.round(1 / q.strength))),
          })),
      },
      dropped: [
        ...(c.nodes.length > MAX_NODES ? [`Узлы сверх ${MAX_NODES}.`] : []),
        ...(c.records.length ? [`Прежние записи (${c.records.length}): память узлов начинается заново.`] : []),
      ],
      invented: ['Состояние узла записано восемью битами.', 'Задержка ребра — обратная прежней силе связи.'],
    };
  },
};

// Идеализм (§8.3): первичны потоки опыта. Общая вещь — это признак, о котором за окно w согласно записали
// не меньше q независимых потоков. Не хватило записей — признак «не определён», а не «отсутствует».
import { NET_LIMITS, chance, groupsOf, happens, isName, mapOf, next, no, oneOf, pairKey, unique } from './base.js';

const STATUS = { open: 'не определён', settled: 'общая вещь', conflict: 'противоречие' };
const worldName = list => list.join(' + ');

/** Общие миры: сообщества, между которыми есть связь. При политике «несколько миров» связь их не сливает. */
export function worldsOf(net, p) {
  const names = [...new Set(net.streams.filter(s => !s.primal).map(s => s.community))];
  const groups = p.meeting === 'plural' ? [...names].sort().map(c => [c]) : groupsOf(names, net.links);
  if (!groups.length && net.streams.length)
    return [{ id: 'исток', communities: [], members: net.streams.map(s => s.id) }];
  return groups.map(g => ({
    id: worldName(g),
    communities: g,
    members: net.streams.filter(s => s.primal || g.includes(s.community)).map(s => s.id),
  }));
}
/** Последняя запись каждого потока о признаке за окно. */
const latest = (net, feature, members) => {
  const out = new Map();
  for (const r of net.records) if (r.feature === feature && members.includes(r.stream)) out.set(r.stream, r);
  return [...out.values()];
};

/** Реестр общих вещей: для каждого мира и признака — статус, значение и записи-источники. */
export function registry(net, p) {
  return worldsOf(net, p).flatMap(w =>
    net.features.map(f => {
      const list = latest(net, f.id, w.members),
        by = new Map();
      for (const r of list) by.set(r.value, [...(by.get(r.value) ?? []), r]);
      const primal = new Set(net.streams.filter(s => s.primal).map(s => s.id)),
        good = [...by]
          .filter(([, q]) => q.length >= p.quorum || q.some(r => primal.has(r.stream)))
          .sort((a, b) => a[0] - b[0]);
      const status = good.length > 1 ? 'conflict' : good.length ? 'settled' : 'open';
      return {
        world: w.id,
        feature: f.id,
        status,
        value: status === 'settled' ? good[0][0] : null,
        sources: (good.length ? good.flatMap(([, q]) => q) : list).map(r => r.id).sort(),
      };
    })
  );
}

const fields = (net, view, path) => {
  for (const [k, v] of Object.entries(view ?? {})) {
    if (!net.features.some(f => f.id === k))
      return no(
        'net.feature',
        `${path}.${k}`,
        `Признака «${k}» в мире нет.`,
        `Есть: ${net.features.map(f => f.id).join(', ')}.`
      );
    if (!Number.isInteger(v) || v < 0 || v >= net.values)
      return no('net.value', `${path}.${k}`, `Значение признака — целое от 0 до ${net.values - 1}.`);
  }
  return null;
};
const see = (view, t) => Object.fromEntries(Object.entries(view ?? {}).map(([k, v]) => [k, { value: v, t }]));

/** Сообщества без потоков нет, и связывать его не с чем. */
const tidy = net => {
  const have = new Set(net.streams.filter(s => !s.primal).map(s => s.community));
  return net.links.every(q => have.has(q.a) && have.has(q.b))
    ? net
    : { ...net, links: net.links.filter(q => have.has(q.a) && have.has(q.b)) };
};
export const idealism = {
  label: 'Идеализм',
  nodeWord: 'поток опыта',
  passport: {
    primary: 'Потоки опыта',
    derived: 'Общая вещь — признак, который согласно записали q из n потоков за окно w',
    identity: 'Вещь та же, пока держится согласие',
    causes: 'Продолжение собственного опыта и рассказ других потоков',
    memory: 'В потоках; мир помнит ровно то, что ещё кто-то записывает',
    merge: 'Связь сообществ: противоречие, согласование или несколько миров',
    opens: 'Почему опыт разных потоков вообще согласуется',
    trials: 'Связать два сообщества с несовместимыми записями; изменить кворум',
    level: 'Меняются смысл и ход: без записей общей вещи нет',
  },
  quorumNote: 'Кворум — условное правило этого мира, а не положение философской школы.',
  configKeys: ['features', 'values'],
  empty(config) {
    const names = config.features ?? ['Признак 1'],
      values = config.values ?? 2;
    if (!Array.isArray(names) || !names.length || names.length > 12 || !names.every(isName))
      return no('net.features', 'features', 'Признаков — от одного до двенадцати, у каждого имя.');
    if (!Number.isInteger(values) || values < 2 || values > 8)
      return no('net.values', 'values', 'У признака от 2 до 8 значений.');
    return {
      net: {
        counters: { node: 0, record: 0 },
        features: names.map((name, i) => ({ id: 'f' + (i + 1), name })),
        values,
        streams: [],
        links: [],
        records: [],
        common: [],
      },
    };
  },
  fields: {
    add: ['name', 'community', 'primal', 'view'],
    link: ['a', 'b'],
    unlink: ['a', 'b'],
    remove: ['id'],
    set: ['id', 'set'],
    act: [],
  },
  /** community — к какому сообществу принадлежит поток; primal — первичный поток, существующий до всех прочих. */
  add(net, q, t) {
    if (net.streams.length >= NET_LIMITS.nodes) return no('net.limit', '', `Потоков не больше ${NET_LIMITS.nodes}.`);
    if (q.name !== undefined && !isName(q.name)) return no('net.name', 'name', 'Имя — строка до 120 знаков.');
    if (q.community !== undefined && !isName(q.community))
      return no('net.community', 'community', 'Сообщество — строка до 120 знаков.');
    if (q.primal !== undefined && typeof q.primal !== 'boolean')
      return no('net.primal', 'primal', 'Нужно true или false.');
    const bad = fields(net, q.view, 'view');
    if (bad) return bad;
    const [counters, id] = next(net, 'node', 'n'),
      s = {
        id,
        name: q.name ?? (q.primal ? 'Первичный поток' : `Поток ${counters.node}`),
        community: q.primal ? 'исток' : (q.community ?? 'Общая'),
        primal: !!q.primal,
        view: see(q.view, t),
      };
    return {
      net: { ...net, counters, streams: [...net.streams, s] },
      who: [id],
      facts: { name: s.name, community: s.community, primal: s.primal },
    };
  },
  remove(net, q) {
    const s = net.streams.find(x => x.id === q.id);
    return s
      ? { net: tidy({ ...net, streams: net.streams.filter(x => x !== s) }), who: [s.id], facts: { name: s.name } }
      : no('net.missing', 'id', `Потока «${q.id}» нет.`);
  },
  link(net, q) {
    const have = new Set(net.streams.filter(s => !s.primal).map(s => s.community));
    if (!have.has(q.a) || !have.has(q.b) || q.a === q.b)
      return no('net.pair', 'a', 'Связь соединяет два разных сообщества.', `Есть: ${[...have].join(', ')}.`);
    const [a, b] = pairKey(q.a, q.b);
    if (net.links.some(x => x.a === a && x.b === b)) return no('net.linked', 'a', 'Эти сообщества уже связаны.');
    return { net: { ...net, links: [...net.links, { a, b }] }, who: [], facts: { a, b } };
  },
  unlink(net, q) {
    const [a, b] = pairKey(String(q.a), String(q.b)),
      x = net.links.find(k => k.a === a && k.b === b);
    return x
      ? { net: { ...net, links: net.links.filter(k => k !== x) }, who: [], facts: { a, b } }
      : no('net.pair', 'a', 'Такой связи нет.');
  },
  set(net, q, t) {
    const s = net.streams.find(x => x.id === q.id);
    if (!s) return no('net.missing', 'id', `Потока «${q.id}» нет.`);
    const odd = Object.keys(q.set ?? {}).find(k => !['name', 'community', 'view'].includes(k));
    if (odd || !q.set || !Object.keys(q.set).length)
      return no('net.field', `set.${odd ?? ''}`, 'Менять можно имя, сообщество и опыт потока.');
    if (
      (q.set.name !== undefined && !isName(q.set.name)) ||
      (q.set.community !== undefined && (s.primal || !isName(q.set.community)))
    )
      return no('net.name', 'set', 'Имя и сообщество — строки до 120 знаков; у первичного потока сообщества нет.');
    const bad = fields(net, q.set.view, 'set.view');
    if (bad) return bad;
    const n = {
      ...s,
      ...(q.set.name !== undefined ? { name: q.set.name } : {}),
      ...(q.set.community !== undefined ? { community: q.set.community } : {}),
      view: { ...s.view, ...see(q.set.view, t) },
    };
    return {
      net: tidy({ ...net, streams: net.streams.map(x => (x === s ? n : x)) }),
      who: [s.id],
      facts: { name: n.name, set: q.set },
    };
  },
  step(net0, { p, t, h, tick, seed, emit }) {
    const ctx = { seed, tick, h };
    let net = net0;
    const worlds = worldsOf(net, p),
      fresh = [];
    const streams = net.streams.map(s => {
      const w = worlds.find(x => x.members.includes(s.id)),
        others = w ? w.members.filter(id => id !== s.id) : [];
      // частный опыт без других наблюдателей: продолжается либо замирает — это выбор мира
      if (!s.primal && p.privateMemory === 'shared' && others.length + 1 < p.quorum) return s;
      let view = s.view;
      for (const f of net.features) {
        if (happens(ctx, s.id + f.id, 'drift', p.driftRate))
          view = { ...view, [f.id]: { value: Math.floor(chance(ctx, s.id + f.id, 'drift', 1)[1] * net.values), t } };
        // рассказ: поток слышит случайного другого и может перенять его значение
        if (!s.primal && p.meeting === 'agree' && others.length && happens(ctx, s.id + f.id, 'hear', p.hearRate)) {
          const who = others[Math.floor(chance(ctx, s.id + f.id, 'hear', 1)[0] * others.length)],
            r = net.records.filter(x => x.stream === who && x.feature === f.id).pop();
          if (r && view[f.id]?.value !== r.value) {
            emit('stream.persuaded', [s.id], {
              name: s.name,
              feature: f.name,
              before: view[f.id]?.value ?? null,
              after: r.value,
              by: net.streams.find(x => x.id === who)?.name ?? who,
            });
            view = { ...view, [f.id]: { value: r.value, t } };
          }
        }
        if (view[f.id] && happens(ctx, s.id + f.id, 'notice', p.noticeRate))
          fresh.push({ stream: s.id, feature: f.id, value: view[f.id].value, t });
      }
      return view === s.view ? s : { ...s, view };
    });
    let counters = net.counters;
    const made = fresh.map(r => {
      let id;
      [counters, id] = next({ counters }, 'record', 'r');
      return { id, ...r };
    });
    net = {
      ...net,
      counters,
      streams,
      records: [...net.records, ...made].filter(r => r.t > t - p.window - 1e-9).slice(-NET_LIMITS.records),
    };
    const common = registry(net, p),
      was = new Map(net.common.map(c => [c.world + '\n' + c.feature, c]));
    for (const c of common) {
      const old = was.get(c.world + '\n' + c.feature),
        name = net.features.find(f => f.id === c.feature).name;
      if ((old?.status ?? 'open') === c.status && (old?.value ?? null) === c.value) continue;
      emit(
        c.status === 'settled' ? 'common.settled' : c.status === 'conflict' ? 'common.conflict' : 'common.lost',
        [c.feature],
        { world: c.world, feature: name, value: c.value, before: old?.value ?? null, sources: c.sources.length }
      );
    }
    return { ...net, common };
  },
  measures: (net, p) => {
    const c = registry(net, p),
      n = s => c.filter(x => x.status === s).length;
    return {
      commonThings: n('settled'),
      conflicts: n('conflict'),
      undecided: n('open'),
      netWorlds: worldsOf(net, p).length,
      netRecords: net.records.length,
    };
  },
  warnings: (net, p) =>
    net.streams.length
      ? net.streams.some(s => Object.keys(s.view).length) || p?.driftRate > 0
        ? []
        : ['net.silent', 'Ни у одного потока нет опыта: записывать нечего, общих вещей не будет.']
      : [
          'net.void',
          'Нет ни одного потока опыта, и нет правила, по которому он возник бы: мир пуст. Это допустимый контрольный опыт.',
        ],
  spec: () => ({
    counters: { node: 'nat', record: 'nat' },
    features: [{ id: 'text', name: 'text' }, 12],
    values: 'nat',
    links: [{ a: 'text', b: 'text' }],
    streams: [
      {
        id: 'id:n',
        name: 'text',
        community: 'text',
        primal: 'bool',
        view: mapOf({ value: 'nat', t: 'num' }, /^f\d{1,2}$/),
      },
      NET_LIMITS.nodes,
    ],
    records: [{ id: 'id:r', stream: 'id:n', feature: 'text', value: 'nat', t: 'num' }],
    common: [
      {
        world: 'text',
        feature: 'text',
        status: oneOf('open', 'settled', 'conflict'),
        value: 'num?',
        sources: ['id:r'],
      },
    ],
  }),
  check: n =>
    n.links.every(q => [q.a, q.b].every(c => n.streams.some(s => !s.primal && s.community === c))) &&
    unique(n.streams.map(s => s.id)) &&
    n.values >= 2 &&
    n.values <= 8 &&
    n.features.length > 0 &&
    n.features.every((f, i) => f.id === 'f' + (i + 1)) &&
    n.streams.every(
      s =>
        Number(s.id.slice(1)) <= n.counters.node &&
        Object.entries(s.view).every(([k, v]) => n.features.some(f => f.id === k) && v.value < n.values)
    ) &&
    n.records.every(
      r => n.features.some(f => f.id === r.feature) && r.value < n.values && Number(r.id.slice(1)) <= n.counters.record
    ),
  toCommon: net => ({
    nodes: net.streams.map(s => ({
      key: s.id,
      name: s.name,
      level: (Object.values(s.view)[0]?.value ?? 0) / (net.values - 1),
    })),
    links: net.streams.flatMap((s, i) =>
      net.streams
        .slice(i + 1)
        .filter(
          o =>
            o.community === s.community ||
            net.links.some(
              q => q.a === pairKey(s.community, o.community)[0] && q.b === pairKey(s.community, o.community)[1]
            )
        )
        .map(o => ({ a: s.id, b: o.id, strength: o.community === s.community ? 1 : 0.5 }))
    ),
    records: net.records.map(r => ({
      node: r.stream,
      t: r.t,
      text: `${net.features.find(f => f.id === r.feature)?.name ?? r.feature}: ${r.value}`,
    })),
    lost: [
      `Реестр общих вещей (${net.common.filter(c => c.status === 'settled').length}): в новом мире вещи не строятся из согласия.`,
      ...(net.streams.some(s => s.primal) ? ['Особое положение первичного потока.'] : []),
      ...(net.features.length > 1
        ? [`Признаки, кроме первого (${net.features.length - 1}): у узла остаётся одно состояние.`]
        : []),
    ],
  }),
  fromCommon(c) {
    const groups = groupsOf(
        c.nodes.map(n => n.key),
        c.links.filter(q => q.strength > 0.5)
      ),
      at = k => groups.findIndex(g => g.includes(k)) + 1,
      pairs = [
        ...new Set(
          c.links
            .map(q => [at(q.a), at(q.b)])
            .filter(([a, b]) => a !== b)
            .map(([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`)
        ),
      ];
    return {
      config: {
        features: ['Состояние'],
        nodes: c.nodes.map(n => ({
          name: n.name,
          community: `Сообщество ${at(n.key)}`,
          view: { f1: n.level >= 0.5 ? 1 : 0 },
        })),
        links: pairs.map(s => {
          const [a, b] = s.split('-');
          return { a: `Сообщество ${a}`, b: `Сообщество ${b}` };
        }),
      },
      dropped: [
        'Степень состояния: потоку остаётся одно из двух значений.',
        'Сила отдельных связей: она превращена в принадлежность к сообществу.',
        ...(c.records.length ? [`Прежние записи (${c.records.length}): они не были записями потоков.`] : []),
      ],
      invented: ['Сообщества выведены из сильных связей.'],
    };
  },
};
export { STATUS as COMMON_STATUS };

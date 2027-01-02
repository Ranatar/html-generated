// Процессуальная философия (§8.3): первичны события. Вещь — устойчивая цепь событий, каждое из которых продолжает прошлое.
// Части меняются, цепь остаётся; копия по описанию повторяет строй, но не продолжает причин. Старые события свёртываются,
// их причины и следствия сохраняются ссылками.
import { soundWatch, watch, watchSpec } from './collective.js';
import { NET_LIMITS, chance, isName, next, no, oneOf, optional, pairKey, unique } from './base.js';

export const CRITERIA = { structure: 'сходство строя', cause: 'непрерывность причин', matter: 'те же части' };
const MAX_PARTS = 24,
  MAX_CHAINS = 40;
const find = (net, id) => net.chains.find(c => c.id === id);
const occ = (chain, n) => `${chain}.${n}`;

/** Три ответа о тождестве раздельно: сходство строя, непрерывность причин, доля прежних частей — и вывод выбранного критерия. */
export function identityOf(net, id, p) {
  const c = find(net, id);
  if (!c) return null;
  const origin = c.copyOf ? (c.model ?? find(net, c.copyOf) ?? c) : c,
    form = c.parts.filter((x, i) => x.role === origin.form[i]).length / Math.max(1, origin.form.length),
    matter = c.parts.filter(x => origin.first.includes(x.id)).length / origin.first.length;
  const cause = !c.copyOf && !c.broken,
    same = { structure: form > 0.5 && c.parts.length === origin.form.length, cause, matter: matter > 0.5 };
  return { structure: form, cause, matter, criterion: p.identityBy, same: same[p.identityBy], answers: same };
}
/** Причины события, в том числе свёрнутого: [id]. */
export function causesOf(net, id) {
  const e = net.events.find(x => x.id === id);
  if (e) return e.causes;
  const [chain, n] = [id.slice(0, id.lastIndexOf('.')), Number(id.slice(id.lastIndexOf('.') + 1))],
    f = net.folds.find(x => x.chain === chain && n >= x.from && n <= x.to);
  if (!f) return null;
  return [...(n > f.from ? [occ(chain, n - 1)] : f.causes), ...f.refs.filter(r => r.n === n).map(r => r.cause)];
}
/** Все предки события. Свёрнутое прошлое проходится так же, как развёрнутое. */
export function ancestry(net, id, limit = 100000) {
  const seen = new Set(),
    todo = [id];
  while (todo.length && seen.size < limit)
    for (const c of causesOf(net, todo.pop()) ?? [])
      if (!seen.has(c)) {
        seen.add(c);
        todo.push(c);
      }
  return seen;
}

/** Свернуть старую половину развёрнутых событий цепи: внешние причины и числа остаются. */
function fold(net, keep) {
  let { events, folds } = net;
  for (const c of net.chains) {
    const own = events.filter(e => e.chain === c.id);
    if (own.length <= keep) continue;
    const old = own.slice(0, own.length - Math.ceil(keep / 2)),
      from = old[0].n,
      to = old[old.length - 1].n,
      prev = folds.find(f => f.chain === c.id && f.to === from - 1),
      gone = new Set(old.map(e => e.id));
    const refs = old.flatMap(e => e.causes.filter(x => x !== occ(c.id, e.n - 1)).map(cause => ({ n: e.n, cause }))),
      f = prev
        ? { ...prev, to, changes: prev.changes + old.filter(e => e.changed).length, refs: [...prev.refs, ...refs] }
        : {
            chain: c.id,
            from,
            to,
            changes: old.filter(e => e.changed).length,
            causes: [],
            refs,
            start: old[0].t,
            end: 0,
          };
    folds = [...folds.filter(x => x !== prev), { ...f, end: old[old.length - 1].t }].sort((a, b) =>
      a.chain < b.chain ? -1 : a.chain > b.chain ? 1 : a.from - b.from
    );
    events = events.filter(e => !gone.has(e.id));
  }
  return events === net.events ? net : { ...net, events, folds };
}
const isParts = a => Array.isArray(a) && a.length > 0 && a.length <= MAX_PARTS && a.every(isName);
function birth(net, q, t, more, causes) {
  let { counters } = net,
    id;
  [counters, id] = next(net, 'node', 'n');
  const parts = q.parts.map(role => {
    let k;
    [counters, k] = next({ counters }, 'part', 'p');
    return { id: k, role, since: t };
  });
  const c = {
    id,
    name: q.name ?? `Процесс ${counters.node}`,
    parts,
    form: q.parts,
    first: parts.map(x => x.id),
    born: t,
    beat: t,
    n: 1,
    turn: 0,
    running: true,
    broken: null,
    copyOf: null,
    ...more,
  };
  return [
    {
      ...net,
      counters,
      chains: [...net.chains, c],
      events: [
        ...net.events,
        { id: occ(id, 1), chain: id, n: 1, t, causes, rule: causes.length ? 'copy' : 'start', changed: null },
      ],
    },
    c,
  ];
}
const put = (net, c, n) => ({ ...net, chains: net.chains.map(x => (x === c ? n : x)) });

/** Последняя из первоначальных частей только что ушла. */
const gone = (was, now) =>
  was.parts.some(x => was.first.includes(x.id)) && !now.parts.some(x => was.first.includes(x.id));
const renewed = (net, c, p) => {
  const q = identityOf(net, c.id, p);
  return {
    name: c.name,
    structure: q.structure,
    cause: q.cause,
    matter: q.matter,
    criterion: q.criterion,
    same: q.same,
  };
};
export const process = {
  label: 'Процессуальная философия',
  nodeWord: 'процесс',
  passport: {
    primary: 'События: у каждого время, причины, выход и правило продолжения',
    derived: 'Вещь — цепь событий, которая повторяет свой строй',
    identity: 'Строй, причины и части отвечают раздельно; вывод — по выбранному критерию',
    causes: 'Прошлые события своей цепи и тех, с кем она связана',
    memory: 'Причинные ссылки; старые события свёрнуты, ссылки целы',
    merge: 'Цепи связываются; копия начинает новую цепь',
    opens: 'Какой из критериев верный',
    trials: 'Заменить все части по одной; остановить и сделать копию',
    level: 'Смысл: тот же ход можно описать как вещи. Вывод о тождестве — доступ',
  },
  configKeys: [],
  empty: () => ({ net: { counters: { node: 0, part: 0 }, chains: [], links: [], events: [], folds: [] } }),
  fields: {
    add: ['name', 'parts'],
    link: ['a', 'b'],
    unlink: ['a', 'b'],
    remove: ['id'],
    set: ['id', 'set'],
    act: ['do', 'id', 'part', 'role', 'name'],
  },
  add(net, q, t) {
    if (net.chains.length >= MAX_CHAINS) return no('net.limit', '', `Процессов не больше ${MAX_CHAINS}.`);
    if (q.name !== undefined && !isName(q.name)) return no('net.name', 'name', 'Имя — строка до 120 знаков.');
    const parts = q.parts ?? ['киль', 'мачта', 'парус', 'руль', 'борт'];
    if (!isParts(parts)) return no('net.parts', 'parts', `Частей — от одной до ${MAX_PARTS}, у каждой роль.`);
    const [n, c] = birth(net, { ...q, parts }, t, {}, []);
    return { net: n, who: [c.id], facts: { name: c.name, parts: parts.length } };
  },
  remove(net, q) {
    const c = find(net, q.id);
    if (!c) return no('net.missing', 'id', `Процесса «${q.id}» нет.`);
    return {
      net: {
        ...net,
        chains: net.chains.filter(x => x !== c),
        links: net.links.filter(k => k.a !== c.id && k.b !== c.id),
      },
      who: [c.id],
      facts: { name: c.name },
    };
  },
  link(net, q) {
    if (!find(net, q.a) || !find(net, q.b) || q.a === q.b)
      return no('net.pair', 'a', 'Связь соединяет два разных процесса.');
    const [a, b] = pairKey(q.a, q.b);
    return net.links.some(x => x.a === a && x.b === b)
      ? no('net.linked', 'a', 'Они уже связаны.')
      : {
          net: { ...net, links: [...net.links, { a, b }] },
          who: [a, b],
          facts: { a: find(net, a).name, b: find(net, b).name },
        };
  },
  unlink(net, q) {
    const [a, b] = pairKey(String(q.a), String(q.b)),
      x = net.links.find(k => k.a === a && k.b === b);
    return x
      ? {
          net: { ...net, links: net.links.filter(k => k !== x) },
          who: [a, b],
          facts: { a: find(net, a).name, b: find(net, b).name },
        }
      : no('net.pair', 'a', 'Такой связи нет.');
  },
  set(net, q) {
    const c = find(net, q.id);
    if (!c) return no('net.missing', 'id', `Процесса «${q.id}» нет.`);
    if (!q.set || Object.keys(q.set).join() !== 'name' || !isName(q.set.name))
      return no('net.field', 'set', 'Менять можно только имя: состав меняют события.');
    return { net: put(net, c, { ...c, name: q.set.name }), who: [c.id], facts: { before: c.name, name: q.set.name } };
  },
  act(net, q, t, p) {
    const c = find(net, q.id);
    if (!c) return no('net.missing', 'id', `Процесса «${q.id}» нет.`);
    switch (q.do) {
      case 'stop':
        return c.running
          ? {
              net: put(net, c, { ...c, running: false, broken: c.broken ?? { from: t, to: null } }),
              kind: 'chain.stopped',
              who: [c.id],
              facts: { name: c.name },
            }
          : no('net.same', 'do', 'Процесс и так остановлен.');
      case 'resume':
        if (c.running) return no('net.same', 'do', 'Процесс и так идёт.');
        return {
          net: put(net, c, { ...c, running: true, beat: t, broken: { ...c.broken, to: t } }),
          kind: 'chain.resumed',
          who: [c.id],
          facts: { name: c.name, gap: t - c.broken.from },
        };
      case 'replace': {
        const i = c.parts.findIndex(x => x.id === q.part);
        if (i < 0) return no('net.part', 'part', 'Такой части у процесса нет.');
        if (!c.running) return no('net.stopped', 'id', 'Процесс остановлен: заменять некому.');
        if (q.role !== undefined && !isName(q.role)) return no('net.part', 'role', 'Роль — строка до 120 знаков.');
        // часть другой роли меняет сам строй: сходство с первоначальным убывает

        const [counters, id] = next(net, 'part', 'p'),
          n = {
            ...c,
            n: c.n + 1,
            parts: c.parts.map((x, k) => (k === i ? { ...x, id, role: q.role ?? x.role, since: t } : x)),
          };
        return {
          net: {
            ...put(net, c, n),
            counters,
            events: [
              ...net.events,
              {
                id: occ(c.id, n.n),
                chain: c.id,
                n: n.n,
                t,
                causes: [occ(c.id, c.n)],
                rule: 'replace',
                changed: c.parts[i].role,
              },
            ],
          },
          kind: 'chain.replaced',
          who: [c.id],
          facts: {
            name: c.name,
            role: c.parts[i].role,
            was: c.parts[i].id,
            now: id,
            ...(q.role !== undefined && q.role !== c.parts[i].role ? { became: q.role } : {}),
          },
          follow: gone(c, n)
            ? [
                {
                  kind: 'chain.renewed',
                  participants: [c.id],
                  ruleId: 'net.process',
                  facts: renewed(put(net, c, n), c, p),
                },
              ]
            : [],
        };
      }
      case 'copy': {
        if (net.chains.length >= MAX_CHAINS) return no('net.limit', '', `Процессов не больше ${MAX_CHAINS}.`);
        if (q.name !== undefined && !isName(q.name)) return no('net.name', 'name', 'Имя — строка до 120 знаков.');
        // копия строится по описанию: причина — само событие копирования, а не прошлое оригинала
        const [n, k] = birth(
          net,
          { name: q.name ?? `${c.name}, копия`.slice(0, 120), parts: c.parts.map(x => x.role) },
          t,
          { copyOf: c.copyOf ?? c.id, model: c.model ?? { form: c.form, first: c.first } },
          []
        );
        return {
          net: n,
          kind: 'chain.copied',
          who: [c.id, k.id],
          facts: { name: c.name, copy: k.name, stopped: !c.running },
        };
      }
      default:
        return no('net.act', 'do', 'Такого действия нет.', 'Есть: stop, resume, replace, copy.');
    }
  },
  step(net0, { p, t, h, tick, seed, emit }) {
    const { watch: seen, ...bare } = net0,
      hits = [];
    let net = bare; // hits — кто чьё событие унаследовал
    for (const id of net0.chains.map(c => c.id)) {
      const c = find(net, id);
      if (!c.running || t < c.beat + p.beatTime - 1e-9 * h) continue;
      // правило продолжения: новое событие наследует прошлое своей цепи и последнее событие каждой связанной
      const kin = net.links
        .flatMap(q => (q.a === id ? [q.b] : q.b === id ? [q.a] : []))
        .map(o => find(net, o))
        .filter(o => o?.running)
        .map(o => occ(o.id, o.n));
      let { counters } = net,
        parts = c.parts,
        changed = null,
        turn = c.turn + p.turnover;
      while (turn >= 1 - 1e-12) {
        turn = Math.max(0, turn - 1);
        const old = parts.reduce((a, b) =>
          b.since < a.since ||
          (b.since === a.since &&
            chance({ seed, tick: 0 }, b.id, 'order')[0] < chance({ seed, tick: 0 }, a.id, 'order')[0])
            ? b
            : a
        );
        let k;
        [counters, k] = next({ counters }, 'part', 'p');
        parts = parts.map(x => (x === old ? { ...x, id: k, since: t } : x));
        changed = old.role;
      }
      const n = { ...c, n: c.n + 1, beat: c.beat + p.beatTime, turn, parts },
        whole = gone(c, { parts });
      net = {
        ...put(net, c, n),
        counters,
        events: [
          ...net.events,
          { id: occ(id, n.n), chain: id, n: n.n, t, causes: [occ(id, c.n), ...kin], rule: 'continue', changed },
        ],
      };
      for (const k of kin) hits.push([id, k.slice(0, k.lastIndexOf('.'))]);
      if (whole) emit('chain.renewed', [id], renewed(net, c, p));
    }
    const out = fold(net, p.foldAt);
    if (p.detector !== 'on') return out;
    return {
      ...out,
      watch: watch(seen, {
        ids: out.chains.filter(c => c.running).map(c => c.id),
        hits,
        memory: m => m.reduce((s, id) => s + find(out, id).n, 0),
        at: p.detectAt,
        time: p.detectTime,
        tau: p.flowTime,
        h,
        t,
        emit,
      }),
    };
  },
  measures(net, p) {
    const q = net.chains.map(c => identityOf(net, c.id, p)),
      m = f => (q.length ? q.reduce((s, x) => s + f(x), 0) / q.length : null);
    return {
      chains: net.chains.filter(c => c.running).length,
      occasions: net.chains.reduce((s, c) => s + c.n, 0),
      unfolded: net.events.length,
      sameForm: m(x => x.structure),
      sameMatter: m(x => x.matter),
      sameLine: q.filter(x => x.cause).length,
    };
  },
  warnings: net => (net.chains.length ? [] : ['net.void', 'Нет ни одной цепи событий: продолжаться нечему.']),
  spec: () => ({
    counters: { node: 'nat', part: 'nat' },
    links: [{ a: 'id:n', b: 'id:n' }],
    chains: [
      {
        id: 'id:n',
        name: 'text',
        parts: [{ id: 'id:p', role: 'text', since: 'num' }, MAX_PARTS],
        form: ['text', MAX_PARTS],
        first: ['id:p', MAX_PARTS],
        born: 'num',
        beat: 'num',
        n: 'nat',
        turn: 'num',
        running: 'bool',
        broken: null,
        copyOf: 'id?:n',
        model: optional({ form: ['text', MAX_PARTS], first: ['id:p', MAX_PARTS] }),
      },
      MAX_CHAINS,
    ],
    events: [
      {
        id: 'text',
        chain: 'id:n',
        n: 'nat',
        t: 'num',
        causes: ['text', 64],
        rule: oneOf('start', 'copy', 'continue', 'replace'),
        changed: 'text?',
      },
      20000,
    ],
    folds: [
      {
        chain: 'id:n',
        from: 'nat',
        to: 'nat',
        changes: 'nat',
        causes: ['text', 64],
        refs: [{ n: 'nat', cause: 'text' }, 200000],
        start: 'num',
        end: 'num',
      },
      4000,
    ],
    watch: watchSpec('n'),
  }),
  check: n =>
    soundWatch(n.watch) &&
    unique(n.chains.map(c => c.id)) &&
    unique(n.events.map(e => e.id)) &&
    n.chains.every(
      c =>
        Number(c.id.slice(1)) <= n.counters.node &&
        c.parts.length === c.form.length &&
        c.parts.every(x => Number(x.id.slice(1)) <= n.counters.part) &&
        c.turn >= 0 &&
        (c.broken === null
          ? c.running
          : Number.isFinite(c.broken?.from) && (c.broken.to === null ? !c.running : Number.isFinite(c.broken.to))) &&
        n.events.some(e => e.id === occ(c.id, c.n))
    ) &&
    n.events.every(e => e.id === occ(e.chain, e.n)) &&
    n.links.every(q => q.a < q.b && find(n, q.a) && find(n, q.b)),
  toCommon: net => ({
    nodes: net.chains.map(c => ({ key: c.id, name: c.name, level: c.running ? 1 : 0 })),
    links: net.links.map(q => ({ ...q, strength: 1 })),
    records: net.events
      .filter(e => e.changed && find(net, e.chain))
      .map(e => ({ node: e.chain, t: e.t, text: `Заменена часть: ${e.changed}` })),
    lost: [
      `Граф событий (${net.chains.reduce((s, c) => s + c.n, 0)}) и причинные ссылки: в новом мире их роль играют записи.`,
      'Состав частей и происхождение копий.',
    ],
  }),
  fromCommon: c => {
    const id = new Map(c.nodes.slice(0, MAX_CHAINS).map((n, i) => [n.key, 'n' + String(i + 1).padStart(4, '0')]));
    return {
      config: {
        nodes: c.nodes.slice(0, MAX_CHAINS).map(n => ({ name: n.name })),
        links: c.links
          .filter(q => id.has(q.a) && id.has(q.b))
          .slice(0, NET_LIMITS.links)
          .map(q => ({ a: id.get(q.a), b: id.get(q.b) })),
      },
      dropped: [
        'Состояние узла и сила связей.',
        ...(c.nodes.length > MAX_CHAINS ? [`Узлы сверх ${MAX_CHAINS}.`] : []),
        ...(c.records.length ? [`Прежние записи (${c.records.length}): они не были событиями цепи.`] : []),
      ],
      invented: ['Части процесса: пять ролей по умолчанию.'],
    };
  },
};

// Субъекты (§9.3): носители, связи между ними и правило, по которому связанные носители становятся одним субъектом.
// Порог объединения выше порога распада, и у каждого своя выдержка — поэтому короткое колебание связи субъекта не дробит.
// Степени разумности здесь нет: модель говорит, кто с кем одно целое, чья это память и что считать тем же самым.
import { diag } from '../laws/params.js';

export const MIND_RULES = { 'mind.bond': 1, 'mind.memory': 1, 'mind.identity': 1 };
export const MIND_LIMITS = { carriers: 64, links: 512, records: 400, past: 200 };
export const POLICIES = {
  copy: 'каждый преемник уносит всю общую память',
  carrier: 'записи остаются у носителей, которые их сделали',
  elder: 'память достаётся преемнику с самым старым носителем',
};
/** Критерии тождества: каждый отвечает сам за себя, общего приговора нет. */
export const CRITERIA = {
  body: 'непрерывность носителей',
  cause: 'непрерывность процесса',
  memory: 'непрерывность памяти',
};

/** Цели субъекта. Проверяются по модели: выполнена ли цель, видно по носителям и памяти, а не по словам. */
export const MIND_GOALS = {
  whole: 'остаться тем же составом',
  keep: 'не потерять ни одной записи',
  grow: 'объединиться с другими',
};
/** Как идёт цель: true — держится или достигнута, false — нет. */
export const goalHolds = s =>
  !s.goal
    ? null
    : s.goal.kind === 'whole'
      ? s.goal.members.every(c => s.members.includes(c)) && s.members.length === s.goal.members.length
      : s.goal.kind === 'keep'
        ? s.goal.records.every(r => s.memory.some(x => x.id === r))
        : s.members.length > s.goal.members.length;

export const makeMinds = () => ({
  rules: MIND_RULES,
  counters: { carrier: 0, subject: 0, record: 0 },
  carriers: [],
  links: [],
  subjects: [],
  past: [],
});
const nid = (k, n) => k + String(n).padStart(4, '0');
const pairKey = (a, b) => (a < b ? [a, b] : [b, a]);
const bad = (code, path, m, fix) => ({ ds: [diag(code, `payload.${path}`, m, fix)] });
const subjectOf = (m, c) => m.subjects.find(s => s.members.includes(c));

/** Связные группы носителей, у которых связь держится не слабее порога. */
function groups(ids, links) {
  const up = new Map(ids.map(i => [i, i])),
    find = i => {
      while (up.get(i) !== i) i = up.get(i);
      return i;
    };
  for (const q of links)
    if (up.has(q.a) && up.has(q.b)) {
      const x = find(q.a),
        y = find(q.b);
      if (x !== y) up.set(x < y ? y : x, x < y ? x : y);
    }
  const out = new Map();
  for (const i of ids) {
    const r = find(i);
    out.set(r, [...(out.get(r) ?? []), i]);
  }
  return [...out.values()];
}
const addSubject = (m, members, memory, parents, t) => {
  const n = m.counters.subject + 1,
    s = {
      id: nid('s', n),
      members: [...members].sort(),
      core: [...members].sort(),
      memory,
      parents,
      born: t,
      running: true,
      gap: null,
      copyOf: null,
    };
  return [{ ...m, counters: { ...m.counters, subject: n }, subjects: [...m.subjects, s] }, s];
};
const retire = (m, s, t, why) => ({
  ...m,
  subjects: m.subjects.filter(x => x.id !== s.id),
  past: [
    ...m.past,
    {
      id: s.id,
      members: s.members,
      core: s.core,
      memory: s.memory.map(r => r.id),
      parents: s.parents,
      born: s.born,
      gone: t,
      why,
      copyOf: s.copyOf,
    },
  ].slice(-MIND_LIMITS.past),
});

/** Такт субъектов. hosts — ID живых тел: носитель на погибшем теле гибнет вместе с ним. */
export function runMinds(m0, p, h, t, hosts) {
  let m = m0;
  const events = [],
    emit = (kind, who, facts, causes) => events.push({ kind, participants: who, ruleId: 'mind.bond', facts, causes });
  for (const c of m.carriers)
    if (c.body && !hosts.has(c.body)) {
      const r = dropCarrier(m, c.id, t, 'тело погибло', c.body);
      m = r.m;
      events.push(...r.events);
    }
  // выдержка: связь копит время выше порога объединения или ниже порога распада
  const links = m.links.map(q => ({
    ...q,
    hold: q.strength >= p.joinAt ? q.hold + h : 0,
    slack: q.strength < p.partAt ? q.slack + h : 0,
  }));
  const live = new Set(m.carriers.filter(c => c.running).map(c => c.id)),
    on = q => live.has(q.a) && live.has(q.b);
  m = {
    ...m,
    links: links.map(q => ({
      ...q,
      bound: q.bound ? q.slack < p.partTime - 1e-9 : q.hold >= p.joinTime - 1e-9 && on(q),
    })),
  };
  const bound = m.links.filter(q => q.bound);
  // распад: внутри субъекта больше нет цепочки удерживающихся связей
  for (const s of [...m.subjects]) {
    const parts = groups(s.members, bound);
    if (parts.length < 2) continue;
    m = retire(m, s, t, 'распад');
    const eldest = parts.reduce((a, b) =>
        Math.min(...a.map(c => m.carriers.find(x => x.id === c).born)) <=
        Math.min(...b.map(c => m.carriers.find(x => x.id === c).born))
          ? a
          : b
      ),
      heirs = [],
      got = {};
    for (const q of parts) {
      const memory =
        p.memoryPolicy === 'copy'
          ? s.memory
          : p.memoryPolicy === 'carrier'
            ? s.memory.filter(r => q.includes(r.by))
            : q === eldest
              ? s.memory
              : [];
      let x;
      [m, x] = addSubject(m, q, memory, [s.id], t);
      if (s.goal) {
        x = { ...x, goal: s.goal };
        m = { ...m, subjects: m.subjects.map(k => (k.id === x.id ? x : k)) };
      }
      heirs.push(x);
      got[x.id] = memory.length;
    }
    emit('mind.parted', [s.id, ...heirs.map(x => x.id)], {
      parts: parts.length,
      members: parts,
      memory: got,
      policy: p.memoryPolicy,
      identity: judge(s, heirs),
    });
  }
  // объединение: удержавшаяся связь между разными субъектами
  for (const q of groups(
    m.carriers.map(c => c.id),
    bound
  )) {
    const own = [...new Set(q.map(c => subjectOf(m, c)).filter(Boolean))];
    if (own.length < 2) continue;
    const memory = [...new Map(own.flatMap(s => s.memory).map(r => [r.id, r])).values()]
      .sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1))
      .slice(-MIND_LIMITS.records);
    let x;
    for (const s of own) m = retire(m, s, t, 'объединение');
    [m, x] = addSubject(
      m,
      own.flatMap(s => s.members),
      memory,
      own.map(s => s.id),
      t
    );
    const aim = own.find(s => s.goal)?.goal;
    if (aim) {
      x = { ...x, goal: aim };
      m = { ...m, subjects: m.subjects.map(k => (k.id === x.id ? x : k)) };
    } // цель старшего из слившихся
    emit('mind.merged', [x.id, ...own.map(s => s.id)], {
      members: x.members,
      memory: { [x.id]: memory.length },
      from: own.map(s => s.members.length),
      identity: own.map(s => ({ id: s.id, ...judge(s, [x])[0] })),
    });
  }
  return { minds: m, events };
}

/** На старте мира крепкие связи считаются давно установившимися: связанные ими носители — уже один субъект, а одиночек до него не было. */
export function settledMinds(m0, p) {
  const held = {
      ...m0,
      links: m0.links.map(q => ({
        ...q,
        hold: q.strength >= p.joinAt ? p.joinTime : 0,
        bound: q.strength >= p.joinAt,
      })),
    },
    on = held.links.filter(q => q.bound);
  let m = { ...held, counters: { ...held.counters, subject: 0 }, subjects: [], past: [] };
  for (const q of groups(
    held.carriers.map(c => c.id),
    on
  ))
    [m] = addSubject(
      m,
      q,
      held.subjects
        .filter(s => q.includes(s.members[0]))
        .flatMap(s => s.memory)
        .sort((a, b) => (a.id < b.id ? -1 : 1)),
      [],
      0
    );
  return m;
}

/** Кто из преемников «тот же самый» — по каждому критерию отдельно. */
export function judge(before, heirs) {
  const mine = new Set(before.memory.map(r => r.id));
  return heirs.map(s => ({
    heir: s.id,
    body: before.core.filter(c => s.members.includes(c)).length * 2 > before.core.length,
    cause: s.parents.includes(before.id) || s.id === before.id,
    memory: mine.size > 0 && s.memory.filter(r => mine.has(r.id)).length * 2 > mine.size,
  }));
}
/** Ответы критериев о субъекте, который жил без распада: сравнение с тем, кем он был в начале. */
export const sameAsBefore = (s, past = []) => {
  const from = s.copyOf && past.concat([]).find(x => x.id === s.copyOf);
  return {
    body: s.core.filter(c => s.members.includes(c)).length * 2 > s.core.length,
    cause: !s.copyOf && !s.gap,
    memory: from ? true : s.memory.length > 0 || !s.gap,
  };
};

export function dropCarrier(m, id, t, why, because) {
  const s = subjectOf(m, id),
    events = [];
  let n = { ...m, carriers: m.carriers.filter(c => c.id !== id), links: m.links.filter(q => q.a !== id && q.b !== id) };
  if (!s) return { m: n, events };
  const members = s.members.filter(c => c !== id);
  if (!members.length) {
    n = retire(n, s, t, why);
    events.push({
      kind: 'mind.ended',
      participants: [s.id],
      ruleId: 'mind.identity',
      because,
      facts: { why, records: s.memory.length },
    });
  } else n = { ...n, subjects: n.subjects.map(x => (x === s ? { ...s, members } : x)) };
  return { m: n, events };
}

const known = (w, id) => (w.minds ?? makeMinds()).carriers.find(c => c.id === id);
const put = (w, minds, kind, who, facts) => ({ w: { ...w, minds }, kind, who, facts, touched: [] });
/** Команды над субъектами. Каждая возвращает новый мир и событие либо отказ. */
export const MIND_COMMANDS = {
  /** Новый носитель — это сразу отдельный субъект. body — тело, на котором он живёт, или ничего. */
  'mind.add'(w, p, t) {
    const m = w.minds ?? makeMinds();
    if (m.carriers.length >= MIND_LIMITS.carriers)
      return bad('mind.limit', '', `Носителей не больше ${MIND_LIMITS.carriers}.`);
    if (p?.body && !w.entities.some(b => b.id === p.body)) return bad('mind.body', 'body', `Тела «${p.body}» нет.`);
    if (p?.name !== undefined && (typeof p.name !== 'string' || p.name.length > 120))
      return bad('mind.name', 'name', 'Имя — строка до 120 знаков.');
    const n = m.counters.carrier + 1,
      c = { id: nid('c', n), name: p?.name ?? `Носитель ${n}`, body: p?.body ?? null, born: t, running: true };
    let x = { ...m, counters: { ...m.counters, carrier: n }, carriers: [...m.carriers, c] },
      s;
    [x, s] = addSubject(x, [c.id], [], [], t);
    return put(w, x, 'mind.added', [s.id, ...(c.body ? [c.body] : [])], { carrier: c.id, name: c.name, subject: s.id });
  },
  /** strength от 0 до 1; 0 убирает связь по истечении выдержки, а не сразу. */
  'mind.link'(w, p) {
    const m = w.minds ?? makeMinds();
    if (!known(w, p?.a) || !known(w, p?.b) || p.a === p.b)
      return bad('mind.pair', 'a', 'Связь соединяет два разных носителя.');
    if (!(Number.isFinite(p.strength) && p.strength >= 0 && p.strength <= 1))
      return bad('mind.strength', 'strength', 'Сила связи — от 0 до 1.');
    const [a, b] = pairKey(p.a, p.b),
      old = m.links.find(q => q.a === a && q.b === b);
    if (!old && m.links.length >= MIND_LIMITS.links) return bad('mind.limit', '', 'Слишком много связей.');
    const q = { a, b, hold: 0, slack: 0, bound: false, ...old, strength: p.strength + 0 };
    return put(
      w,
      { ...m, links: old ? m.links.map(x => (x === old ? q : x)) : [...m.links, q] },
      'mind.linked',
      [subjectOf(m, a).id, subjectOf(m, b).id],
      { a, b, before: old?.strength ?? 0, after: q.strength }
    );
  },
  /** Записать опыт: он принадлежит субъекту, а носитель помнит, кто его пережил. */
  'mind.record'(w, p, t) {
    const m = w.minds ?? makeMinds(),
      c = known(w, p?.carrier);
    if (!c) return bad('mind.carrier', 'carrier', 'Нет такого носителя.');
    if (!c.running) return bad('mind.stopped', 'carrier', 'Носитель остановлен: он ничего не переживает.');
    if (typeof p.text !== 'string' || !p.text.trim() || p.text.length > 200)
      return bad('mind.text', 'text', 'Запись — строка до 200 знаков.');
    const s = subjectOf(m, c.id),
      n = m.counters.record + 1,
      r = { id: nid('r', n), by: c.id, t, text: p.text.trim() };
    return put(
      w,
      {
        ...m,
        counters: { ...m.counters, record: n },
        subjects: m.subjects.map(x => (x === s ? { ...s, memory: [...s.memory, r].slice(-MIND_LIMITS.records) } : x)),
      },
      'mind.recorded',
      [s.id],
      { record: r.id, text: r.text, carrier: c.id }
    );
  },
  /** Заменить носитель новым внутри работающего субъекта: процесс и память продолжаются. */
  'mind.replace'(w, p, t) {
    const m = w.minds ?? makeMinds(),
      c = known(w, p?.carrier);
    if (!c) return bad('mind.carrier', 'carrier', 'Нет такого носителя.');
    if (p.body && !w.entities.some(b => b.id === p.body)) return bad('mind.body', 'body', `Тела «${p.body}» нет.`);
    if (p.name !== undefined && (typeof p.name !== 'string' || !p.name.trim() || p.name.length > 120))
      return bad('mind.name', 'name', 'Имя — строка до 120 знаков.');
    const s = subjectOf(m, c.id),
      n = m.counters.carrier + 1,
      d = {
        id: nid('c', n),
        name: p.name ?? `${c.name.replace(/ \(замена.*\)$/, '')} (замена ${n})`,
        body: p.body ?? c.body,
        born: t,
        running: c.running,
      },
      x = {
        ...s,
        members: s.members.map(k => (k === c.id ? d.id : k)).sort(),
        memory: s.memory.map(r => (r.by === c.id ? { ...r, by: d.id } : r)),
      };
    return put(
      w,
      {
        ...m,
        counters: { ...m.counters, carrier: n },
        carriers: m.carriers.map(k => (k === c ? d : k)),
        links: m.links.map(q => {
          if (q.a !== c.id && q.b !== c.id) return q;
          const [a, b] = pairKey(q.a === c.id ? d.id : q.a, q.b === c.id ? d.id : q.b);
          return { ...q, a, b };
        }),
        subjects: m.subjects.map(k => (k === s ? x : k)),
      },
      'mind.replaced',
      [s.id],
      {
        was: c.id,
        now: d.id,
        kept: x.core.filter(k => x.members.includes(k)).length,
        of: x.core.length,
        identity: sameAsBefore(x, m.past),
      }
    );
  },
  /** Копия субъекта на новых носителях. Оригинал продолжается. */
  'mind.copy'(w, p, t) {
    const m = w.minds ?? makeMinds(),
      s = m.subjects.find(x => x.id === p?.subject) ?? m.past.find(x => x.id === p?.subject);
    if (!s) return bad('mind.subject', 'subject', 'Нет такого субъекта.');
    if (!Array.isArray(s.memory) || s.gone !== undefined)
      return bad(
        'mind.gone',
        'subject',
        'Субъект прекратился, копировать не с чего.',
        'Копию нужно снять, пока он существует.'
      );
    if (m.carriers.length + s.members.length > MIND_LIMITS.carriers)
      return bad('mind.limit', '', `Носителей не больше ${MIND_LIMITS.carriers}.`);
    let n = m.counters.carrier;
    const map = new Map(s.members.map(c => [c, nid('c', ++n)])),
      list = s.members.map(c => ({
        ...m.carriers.find(k => k.id === c),
        id: map.get(c),
        name: `${m.carriers.find(k => k.id === c).name}, копия`,
        born: t,
      }));
    let x = {
        ...m,
        counters: { ...m.counters, carrier: n },
        carriers: [...m.carriers, ...list],
        links: [
          ...m.links,
          ...m.links
            .filter(q => map.has(q.a) && map.has(q.b))
            .map(q => {
              const [a, b] = pairKey(map.get(q.a), map.get(q.b));
              return { ...q, a, b };
            }),
        ],
      },
      y;
    [x, y] = addSubject(
      x,
      list.map(c => c.id),
      s.memory.map(r => ({ ...r, by: map.get(r.by) ?? r.by })),
      [],
      t
    );
    y = { ...y, copyOf: s.id };
    x = { ...x, subjects: x.subjects.map(k => (k.id === y.id ? y : k)) };
    return put(w, x, 'mind.copied', [s.id, y.id], { copy: y.id, records: s.memory.length, identity: judge(s, [y]) });
  },
  /** Остановить или возобновить процесс: носители и память на месте, но непрерывность прервана. */
  'mind.pause'(w, p, t) {
    const m = w.minds ?? makeMinds(),
      s = m.subjects.find(x => x.id === p?.subject);
    if (!s) return bad('mind.subject', 'subject', 'Нет такого субъекта.');
    if (p.on !== undefined && typeof p.on !== 'boolean') return bad('mind.on', 'on', 'Нужно true или false.');
    const on = p.on === false;
    if (s.running === on) return bad('mind.same', 'on', on ? 'Процесс и так идёт.' : 'Процесс уже остановлен.');
    const x = { ...s, running: on, gap: on ? { from: s.gap?.from ?? t, to: t } : { from: t, to: null } };
    return put(
      w,
      {
        ...m,
        carriers: m.carriers.map(c => (s.members.includes(c.id) ? { ...c, running: on } : c)),
        subjects: m.subjects.map(k => (k === s ? x : k)),
      },
      on ? 'mind.resumed' : 'mind.paused',
      [s.id],
      { identity: sameAsBefore(x, m.past), ...(on ? { lasted: t - x.gap.from } : {}) }
    );
  },
  /** Поставить субъекту цель или снять её (null). Запоминается, от чего он отсчитывает. */
  'mind.goal'(w, p, t) {
    const m = w.minds ?? makeMinds(),
      s = m.subjects.find(x => x.id === p?.subject);
    if (!s) return bad('mind.subject', 'subject', 'Нет такого субъекта.');
    if (p.goal !== null && !Object.hasOwn(MIND_GOALS, String(p.goal)))
      return bad('mind.goal', 'goal', 'Такой цели нет.', `Есть: ${Object.keys(MIND_GOALS).join(', ')} или null.`);
    const { goal: _, ...rest } = s,
      x =
        p.goal === null
          ? rest
          : { ...s, goal: { kind: p.goal, since: t, members: s.members, records: s.memory.map(r => r.id) } };
    return put(w, { ...m, subjects: m.subjects.map(k => (k === s ? x : k)) }, 'mind.aimed', [s.id], { goal: p.goal });
  },
  'mind.remove'(w, p, t) {
    const m = w.minds ?? makeMinds(),
      c = known(w, p?.carrier);
    if (!c) return bad('mind.carrier', 'carrier', 'Нет такого носителя.');
    const s = subjectOf(m, c.id),
      r = dropCarrier(m, c.id, t, 'носитель уничтожен');
    return {
      ...put(
        w,
        r.m,
        r.events.length ? 'mind.ended' : 'mind.reduced',
        [s.id],
        r.events[0]?.facts ?? { carrier: c.id, left: s.members.length - 1 }
      ),
      touched: [c.id, s.id],
    };
  },
};

export function validMinds(m, w) {
  const nat = x => Number.isSafeInteger(x) && x >= 0,
    fin = Number.isFinite,
    text = (x, n = 200) => typeof x === 'string' && x.length <= n,
    id = k => x =>
      typeof x === 'string' &&
      new RegExp(`^${k}\\d{4,}$`).test(x) &&
      Number(x.slice(1)) <= m.counters[{ c: 'carrier', s: 'subject', r: 'record' }[k]],
    uniq = a => new Set(a).size === a.length;
  if (
    !m ||
    JSON.stringify(m.rules) !== JSON.stringify(MIND_RULES) ||
    !m.counters ||
    !['carrier', 'subject', 'record'].every(k => nat(m.counters[k]))
  )
    return false;
  const C = id('c'),
    S = id('s'),
    R = id('r'),
    rec = r => r && R(r.id) && C(r.by) && fin(r.t) && text(r.text);
  if (
    ![m.carriers, m.links, m.subjects, m.past].every(Array.isArray) ||
    m.carriers.length > MIND_LIMITS.carriers ||
    m.links.length > MIND_LIMITS.links ||
    m.past.length > MIND_LIMITS.past
  )
    return false;
  if (
    !m.carriers.every(
      c =>
        c &&
        C(c.id) &&
        text(c.name) &&
        (c.body === null || w.entities.some(b => b.id === c.body)) &&
        fin(c.born) &&
        typeof c.running === 'boolean'
    ) ||
    !uniq(m.carriers.map(c => c.id))
  )
    return false;
  const ids = new Set(m.carriers.map(c => c.id));
  if (
    !m.links.every(
      q =>
        q &&
        ids.has(q.a) &&
        ids.has(q.b) &&
        q.a < q.b &&
        fin(q.strength) &&
        q.strength >= 0 &&
        q.strength <= 1 &&
        fin(q.hold) &&
        q.hold >= 0 &&
        fin(q.slack) &&
        q.slack >= 0 &&
        typeof q.bound === 'boolean'
    ) ||
    !uniq(m.links.map(q => q.a + q.b))
  )
    return false;
  if (
    !m.subjects.every(
      s =>
        s &&
        S(s.id) &&
        Array.isArray(s.members) &&
        s.members.length &&
        s.members.every(c => ids.has(c)) &&
        Array.isArray(s.core) &&
        s.core.every(C) &&
        Array.isArray(s.memory) &&
        s.memory.length <= MIND_LIMITS.records &&
        s.memory.every(rec) &&
        Array.isArray(s.parents) &&
        s.parents.every(S) &&
        fin(s.born) &&
        typeof s.running === 'boolean' &&
        (s.copyOf === null || S(s.copyOf)) &&
        (s.gap === null || (fin(s.gap?.from) && (s.gap.to === null || fin(s.gap.to)))) &&
        (s.goal === undefined ||
          (s.goal &&
            Object.hasOwn(MIND_GOALS, String(s.goal.kind)) &&
            fin(s.goal.since) &&
            Array.isArray(s.goal.members) &&
            s.goal.members.every(C) &&
            Array.isArray(s.goal.records) &&
            s.goal.records.every(R)))
    ) ||
    !uniq(m.subjects.map(s => s.id))
  )
    return false;
  const held = m.subjects.flatMap(s => s.members);
  return (
    uniq(held) &&
    held.length === ids.size &&
    m.past.every(
      s =>
        s &&
        S(s.id) &&
        [s.members, s.core, s.memory, s.parents].every(Array.isArray) &&
        fin(s.born) &&
        fin(s.gone) &&
        text(s.why) &&
        s.members.every(C) &&
        s.core.every(C) &&
        s.memory.every(R) &&
        s.parents.every(S) &&
        (s.copyOf === null || S(s.copyOf))
    )
  );
}

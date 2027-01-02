// Проекция для ролей, которым мир виден не весь (§10.1). Кадр собирается заново из разрешённых полей, а не чистится:
// чего здесь нет в явном виде, того на странице не будет — ни в подписи, ни в порядке строк, ни в ошибке, ни в файле.
import { hashOf } from '../core/canon.js';
import { diag } from '../laws/params.js';
import { timeOf } from '../core/world.js';
import { DEEDS } from '../systems/society.js';
import { aliases, explain } from './study.js';

/** Запросы, которые проекция не нарушают. Остальные до раскрытия отклоняются одинаковой фразой. */
export const OPEN_REQUESTS = new Set([
  'new',
  'validate',
  'play',
  'speed',
  'stops',
  'step',
  'command',
  'quote',
  'fork',
  'undo',
  'select',
  'rename',
  'remove',
  'seek',
  'saved',
  'inspect',
  'inspection',
  'stopInspection',
  'commit',
  'discard',
  'disclose',
  'keep',
  'series',
  'archive',
  'study.fit',
  'lab.new',
  'lab.do',
  'lab.export',
  'party.export',
  'thesis.get',
  'thesis.new',
  'thesis.edit',
  'thesis.drop',
  'thesis.file',
  'thesis.report',
  'thesis.attach',
  'thesis.open',
]);
export const closedTo = () =>
  diag(
    'role.sealed',
    'type',
    'Этой роли такие сведения недоступны.',
    'Раскройте мир: партия запомнит, что он раскрыт.'
  );
const KEEP = [
  'type',
  'gen',
  'running',
  'speed',
  'seeking',
  'rate',
  'dirty',
  'stopOnEvents',
  'branch',
  'tick',
  't',
  'revision',
  'headTick',
  'headTime',
  'past',
  'scenario',
  'role',
  'step',
  'local',
  'profile',
  'units',
  'tasks',
  'thesis',
  'frozen',
];

// ---------- внутренний наблюдатель ----------
const own = w => w.society?.groups.find(g => g.id === w.party.group) ?? null;
/** Местные имена: номер даётся, когда вещь впервые попала в архив, и больше не меняется. */
export function remember(w) {
  const g = own(w);
  if (!g) return w;
  const known = w.party.known ?? [],
    have = new Set(known.map(q => q.id)),
    add = (id, kind) => {
      if (id && !have.has(id)) {
        have.add(id);
        fresh.push({ id, kind });
      }
    },
    fresh = [];
  for (const r of g.archive) {
    add(
      r.about,
      r.topic === 'voice'
        ? 'nest'
        : ['place', 'push'].includes(r.topic)
          ? 'planet'
          : r.topic === 'flash'
            ? 'flash'
            : 'star'
    );
    if (r.from && r.from !== g.id) add(r.from, 'group');
    if (r.by !== g.id) add(r.by, 'group');
  }
  for (const q of w.society.links) if (q.a === g.id || q.b === g.id) add(q.a === g.id ? q.b : q.a, 'group');
  return fresh.length ? { ...w, party: { ...w.party, known: [...known, ...fresh].slice(-400) } } : w;
}
const WORD = { planet: 'Планета', star: 'Светило', flash: 'Вспышка', group: 'Сообщество', nest: 'Вложенный мир' };
export function innerNames(w) {
  const n = {},
    out = new Map();
  for (const q of w.party.known ?? []) {
    n[q.kind] = (n[q.kind] ?? 0) + 1;
    out.set(q.id, { id: q.kind + n[q.kind], name: `${WORD[q.kind]} ${n[q.kind]}`, kind: q.kind });
  }
  const g = own(w);
  if (g) {
    out.set(g.id, { id: 'self', name: g.name, kind: 'self' });
    out.set(g.body, { id: 'home', name: 'Родная планета', kind: 'home' });
  }
  return out;
}
/** Перевод местных имён в просьбе группы обратно в ID мира; неизвестное имя остаётся как есть и будет отвергнуто. */
export function translate(w, kind, payload) {
  if (w.party.role === 'inner' && kind === 'batch' && Array.isArray(payload?.commands))
    return {
      ...payload,
      commands: payload.commands.map(c =>
        c && typeof c === 'object' ? { ...c, payload: translate(w, c.kind, c.payload) } : c
      ),
    };
  if (w.party.role !== 'inner' || kind !== 'group.order' || !payload) return payload;
  const back = new Map([...innerNames(w)].map(([id, q]) => [q.id, id])),
    a = payload.args;
  return {
    ...payload,
    id: payload.id === 'self' ? w.party.group : '—',
    ...(a && typeof a === 'object'
      ? {
          args: {
            ...a,
            ...Object.fromEntries(['to', 'take'].filter(k => a[k] !== undefined).map(k => [k, back.get(a[k]) ?? '—'])),
          },
        }
      : {}),
  };
}
const record = (names, r) => ({
  id: r.id,
  topic: r.topic,
  about: names.get(r.about)?.id ?? 'unknown',
  aboutName: names.get(r.about)?.name ?? 'неизвестно',
  value: r.value,
  error: r.error,
  unit: r.unit,
  event: r.event,
  span: r.span,
  received: r.received,
  limit: r.limit,
  missed: r.missed,
  repeats: r.repeats,
  via: r.via,
  by: names.get(r.by)?.name ?? 'неизвестно',
  device: r.device ?? null,
  text: r.text ?? null,
  said: r.said ?? null,
  speed: r.speed ?? null,
});
/** Номера записей общие для всего мира и выдают чужую работу: наружу идут местные. */
const local = list => list.map((r, i) => ({ ...r, id: 'r' + (i + 1) }));
export function innerArchive(w) {
  const g = own(w),
    names = innerNames(w);
  return (
    g && {
      id: 'self',
      name: g.name,
      archive: local(g.archive.map(r => record(names, r))),
      hypotheses: g.hypotheses.map(q => ({
        about: names.get(q.about)?.name ?? 'неизвестно',
        claim: q.claim,
        slope: q.slope,
        error: q.error,
        hits: q.hits,
        misses: q.misses,
        last: q.last,
        status: q.status,
        made: q.made,
      })),
    }
  );
}
function innerView(w) {
  const g = own(w),
    names = innerNames(w),
    t = timeOf(w);
  if (!g) return { alive: false, name: 'Группа погибла', sky: [], claims: [], deeds: [] };
  const sky = (w.party.known ?? [])
    .filter(q => ['planet', 'star'].includes(q.kind))
    .map(q => {
      const rs = g.archive.filter(r => r.about === q.id && ['flux', 'place', 'orbit', 'end'].includes(r.topic)),
        last = rs[rs.length - 1];
      return {
        ...names.get(q.id),
        records: rs.length,
        last: last
          ? { topic: last.topic, value: last.value, error: last.error, unit: last.unit, age: t - last.event }
          : null,
      };
    });
  const links = w.society.links
    .filter(q => q.a === g.id || q.b === g.id)
    .map(q => names.get(q.a === g.id ? q.b : q.a))
    .filter(Boolean);
  // свой вложенный мир группа видит целиком со стороны счёта: сколько прошло, чем остановлен, что ответил
  const held = (w.nested?.sims ?? []).filter(q => q.host === g.id),
    kept = (w.nested?.copies ?? []).filter(c => c.holder === g.id && !c.way),
    able = w.params.nesting === 'on' && g.tech.includes('computing'),
    running = held.some(q => q.phase !== 'ended'),
    can = { nest: able && !running, backup: able && running, speak: able && running, revive: able && kept.length > 0 };
  const nested =
    held.length || kept.length
      ? {
          sims: held.map(q => ({
            name: q.name,
            phase: q.phase,
            why: q.why,
            t: q.world ? timeOf(q.world) : null,
            ticks: q.ticks,
            paid: q.paid,
            sent: q.sent,
            heard: q.heard,
            mail: q.mail,
          })),
          copies: kept.map(c => ({ name: c.name, tick: c.tick })),
        }
      : null;
  return {
    alive: true,
    nested,
    name: g.name,
    people: g.people,
    energy: g.energy,
    tech: g.tech,
    shelter: g.shelter,
    goal: g.goal,
    order: g.order && { deed: g.order.deed },
    last: g.last,
    born: g.born,
    records: g.archive.length,
    sky,
    groups: links,
    claims: innerArchive(w).hypotheses,
    deeds: Object.keys(DEEDS).filter(
      k =>
        (k in can ? can[k] : true) &&
        (!['migrate', 'probe', 'trade'].includes(k) ||
          (k === 'trade' ? links.length : g.tech.includes('flight') && sky.some(q => q.kind === 'planet')))
    ),
  };
}
const INNER_FACTS = {
  'group.saw': ['value', 'record'],
  'group.observed': ['value', 'error', 'repeats', 'missed'],
  'group.foresaw': ['end', 'error'],
  'claim.made': ['claim', 'records', 'slope', 'error'],
  'claim.confirmed': ['claim', 'tests', 'miss'],
  'claim.refuted': ['claim', 'tests', 'miss'],
  'claim.disputed': ['mine', 'theirs'],
  'message.sent': ['records', 'warning'],
  'message.received': ['fresh', 'records', 'warning'],
  'front.hit': ['lost', 'left', 'sheltered'],
  'tech.gained': ['tech'],
  'tech.lost': ['tech', 'why'],
  'group.modelled': ['claims'],
  'group.changed': ['by'],
  'group.shared': ['energy'],
  'group.vanished': ['why', 'records'],
  'group.ordered': ['deed'],
  'archive.lost': ['records'],
  'probe.sent': ['cargo', 'people', 'records'],
  'group.failed': ['deed', 'why'],
  ...Object.fromEntries(
    [
      'nest.created',
      'nest.sent',
      'nest.answered',
      'nest.slowed',
      'nest.resumed',
      'nest.exhausted',
      'nest.halted',
      'nest.ended',
      'nest.copied',
      'nest.copysent',
      'nest.copylost',
      'nest.restored',
    ].map(k => [k, ['name', 'why', 'text', 'from', 'inside', 'tick', 'ticks', 'missed']])
  ),
};
/** Виды событий, о которых группа знает сама: этим же списком пользуется отбор хроники «чьими глазами». */
export const INNER_KINDS = new Set(Object.keys(INNER_FACTS));
const innerSees = (w, e) =>
  e.kind.startsWith('task.') ||
  (Object.hasOwn(INNER_FACTS, e.kind) &&
    (e.kind.startsWith('nest.')
      ? e.participants.slice(1).includes(w.party.group)
      : e.participants[0] === w.party.group));

// ---------- исследователь ----------
const studySees = (w, e) =>
  e.kind.startsWith('task.') ||
  e.kind.startsWith('study.') ||
  (e.kind === 'tracer.captured' && w.study.launched.some(q => q.id === e.participants[0]));
function studyView(w) {
  const s = w.study,
    names = aliases(w),
    t = timeOf(w),
    gone = new Set(s.launched.map(q => q.id).filter(id => !w.entities.some(b => b.id === id)));
  return {
    noise: s.noise,
    every: (s.every * w.step.num) / w.step.den,
    left: s.probes - s.launched.length,
    probes: s.launched.map(q => ({ name: names.get(q.id), t: q.t, x: q.x, v: q.v, lost: gone.has(q.id) })),
    model: s.model,
    tries: s.tries,
    tests: s.tests.map(q => ({ t: q.t, chi2: q.chi2, n: q.n, right: q.right, rows: q.rows, launch: q.launch })),
    records: s.log.length,
    now: t,
    tracks: tracks(w, names),
  };
}
/** Измерения по телам: имя → [[t, x, y, z], …]; для графика и сцены. */
function tracks(w, names) {
  const out = {};
  for (const r of w.study.log) (out[names.get(r.body)] ??= []).push([r.t, ...r.x]);
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.slice(-1500)]));
}
/** Насколько записанная модель объясняет данные — по местным именам проб. */
export const studyFit = (w, model) => {
  const names = aliases(w);
  return explain(w.study, model).map(q => ({ probe: names.get(q.probe), chi2: q.chi2, n: q.n, per: q.per }));
};

export const visible = (w, e) => (w.party.role === 'inner' ? innerSees(w, e) : studySees(w, e));
/** Событие с местными именами: чужих участников, причин и номеров в нём нет. */
function projectEvent(w, e, i, names) {
  const base = {
    id: 'n' + (i + 1),
    tick: e.tick,
    time: e.time,
    kind: e.kind,
    phase: e.phase,
    ruleId: e.ruleId,
    origin: e.origin,
    causes: [],
    participants: [],
  };
  if (e.kind.startsWith('task.')) return { ...base, facts: e.facts };
  if (w.party.role === 'inner')
    return {
      ...base,
      participants: ['self'],
      facts: {
        name: names.get(w.party.group)?.name ?? '',
        ...Object.fromEntries(
          INNER_FACTS[e.kind].filter(k => k !== 'record' && e.facts[k] !== undefined).map(k => [k, e.facts[k]])
        ),
        ...(e.facts.star ? { star: names.get(e.facts.star)?.name ?? 'светило' } : {}),
      },
    };
  return { ...base, facts: e.kind === 'tracer.captured' ? { name: names.get(e.participants[0]) } : e.facts };
}

/** Кадр для ограниченной роли. frame — полный кадр, events — вся хроника ветви. */
export function projectFrame(frame, w, events) {
  const inner = w.party.role === 'inner',
    names = inner ? innerNames(w) : aliases(w),
    list = events.filter(e => visible(w, e));
  const bodies = inner ? [] : lastSeen(w, names);
  return {
    ...Object.fromEntries(KEEP.map(k => [k, frame[k]])),
    sealed: true,
    empty: false,
    domain: null,
    cosmos: null,
    net: null,
    structures: null,
    party: { role: w.party.role, disclosed: false },
    seed: null,
    params: {},
    halted: frame.halted
      ? { code: 'role.halted', message: 'Мир остановился: дальше этот закон ничего не говорит.', tick: frame.tick }
      : null,
    notice: !frame.notice
      ? null
      : frame.notice.level === 'event'
        ? visible(w, frame.notice.event)
          ? { level: 'event', event: projectEvent(w, frame.notice.event, 0, names) }
          : null
        : { level: frame.notice.level, message: frame.halted ? 'Мир остановился.' : 'Расчёт остановлен.' },
    bodies,
    dust: null,
    dustSpeed: null,
    dustCount: 0,
    total: bodies.length,
    encounters: [],
    instruments: [],
    signals: [],
    pulses: [],
    pair: null,
    orbit: null,
    life: null,
    minds: null,
    society: null,
    batch: null,
    balance: {
      energy: null,
      momentum: null,
      angular: null,
      center: [0, 0, 0],
      drift: [0, 0, 0],
      heat: null,
      mass: null,
      external: null,
      exchange: null,
    },
    tasks: frame.tasks.filter(t => t.kind.startsWith(inner ? 'inner.' : 'study.')),
    branches: frame.branches.map(b => ({ ...b, changes: [], change: null })),
    eventCount: list.length,
    events: list.map((e, i) => projectEvent(w, e, i, names)).slice(-400),
    ...(inner ? { inner: innerView(w) } : { study: studyView(w) }),
  };
}
/** На сцене — последние измерения, а не настоящие положения. */
function lastSeen(w, names) {
  const last = new Map(),
    old = timeOf(w) - (3 * w.study.every * w.step.num) / w.step.den;
  for (const r of w.study.log) last.set(r.body, r);
  return [...last]
    .filter(([, r]) => r.t >= old - 1e-9)
    .map(([id, r]) => {
      const probe = w.study.launched.some(q => q.id === id);
      return {
        id: names.get(id).replace(' ', '-'),
        name: names.get(id),
        kind: probe ? 'body' : 'star',
        m: probe ? 0 : 1,
        r: probe ? 0 : 0.03,
        x: r.x,
        v: [0, 0, 0],
        tracer: probe,
        parents: [],
        heat: 0,
        spin: [0, 0, 0],
      };
    });
}
/** Отказ для ограниченной роли: код и место — да, чужие имена — нет. */
export const plainRefusal = d =>
  /^(role|command|study|task|nest|group\.(deed|cannot|share|cargo|tech|args|missing|target))/.test(d.code)
    ? { ...d, message: d.code === 'group.target' ? 'Цель — другая известная планета.' : d.message }
    : {
        code: 'role.refused',
        path: d.path,
        severity: d.severity,
        message: 'Так сделать нельзя.',
        command: d.command ?? null,
      };
/** Протокол партии без скрытого: его можно выгрузить, не раскрывая мир. */
/** Сумма того, что видел участник: по ней сверяют две партии, не раскрывая скрытого. */
const sealedBy = seen => ({ ...seen, projectionHash: hashOf(JSON.parse(JSON.stringify(seen))) });
export function partyProtocol(w, events) {
  const inner = w.party.role === 'inner',
    names = inner ? innerNames(w) : aliases(w),
    list = events.filter(e => visible(w, e)).map((e, i) => projectEvent(w, e, i, names));
  return {
    format: 'architect.party.protocol',
    schemaVersion: '1.0',
    role: w.party.role,
    time: timeOf(w),
    ...sealedBy({ events: list, ...(inner ? { group: innerArchive(w) } : { study: studyView(w) }) }),
  };
}

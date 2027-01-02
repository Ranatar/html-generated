// Перевод мира в другой профиль (§6.1): новая конфигурация с таблицей преобразований. Прежний мир не меняется,
// а всё, что в нём живёт, — линии, общества, субъекты, приборы, сооружения, задания — переходит вместе с телами.
// Единицы длины и массы переходят одна в одну, а единица времени — так, чтобы при законе тяготения нового профиля
// движение осталось тем же: у профилей с G и G′ новое время равно старому, умноженному на √(G/G′).
import { PARAMS, PROFILES, checkParam, defaultsOf, diag } from './params.js';
import { COMPONENTS, KIND_INFO, derive } from './components.js';
import { parseUnit } from './expr.js';
import { hashOf } from '../core/canon.js';
import { physicalHash, withReference } from '../core/world.js';
import { ruleOf } from '../systems/declared.js';
import { METRICS } from '../history/recorder.js';
import { TASKS } from '../scenarios/tasks.js';

const UP = { '²': 2, '³': 3, '⁴': 4 };
/** Степень времени в записи единицы: 'L³/(M·T²)' → −2, '1/T' → −1, 'L/T^(3/2)' → −1,5. */
export function timePower(unit) {
  if (unit === 'условн.' || !/T/.test(unit ?? '')) return 0;
  const [top, low = ''] =
      unit.split('/').length > 1 ? [unit.slice(0, unit.indexOf('/')), unit.slice(unit.indexOf('/') + 1)] : [unit],
    of = s => {
      const m = /T(?:\^\((\d+)\/(\d+)\)|([²³⁴]))?/.exec(s);
      return !m ? 0 : m[1] ? m[1] / m[2] : m[3] ? UP[m[3]] : 1;
    };
  return of(top) - of(low);
}
/** Поля компонентов, у которых время есть, а в подписи единицы его нет. */
const HIDDEN_TIME = { capacity: 1, stress: 1, dense: 1 };
const BODIED = p => PROFILES[p]?.params.includes('G') && !['cosmic.v1', 'event.network.v1'].includes(p);
/** Профили, в которые этот мир вообще переводится. */
export const targetsOf = profile =>
  BODIED(profile) ? Object.keys(PROFILES).filter(p => p !== profile && BODIED(p)) : [];

/** Темпы жизни, обществ, форм и вложенных миров записаны в самих законах на единицу времени мира: они идут по часам нового профиля. Скорости и то, что сверяется с ходом света, переводятся. */
const OWN = (id, d) =>
  ['life', 'society', 'nested', 'exotic'].includes(d.group) && !/L/.test(d.unit) && id !== 'swarmMemory';
const PROFILE_HAS = (to, id) => PROFILES[to].params.includes(id);

/** Части мира, которых в новом профиле не бывает: [поле, параметр-признак, название, сколько]. */
const PARTS = [
  ['life', 'life', 'среды и линии жизни', w => w.life?.list.filter(h => h.lines.length).length],
  ['society', 'society', 'группы и их архивы', w => w.society?.groups.length],
  ['minds', 'joinAt', 'носители и субъекты', w => w.minds?.carriers.length],
  ['exotic', 'exotic', 'другие носители жизни', w => w.exotic?.list.length],
  ['nested', 'nesting', 'вложенные миры', w => w.nested?.sims.length],
  ['encounters', 'galaxyDrag', 'идущие встречи галактик: они начнутся заново', w => w.encounters.length],
];

/** Как переводится каждая часть. q: {k — новых единиц времени в старой, at(t) — момент, n(v, степень времени)}. */
const carry = {
  life: (x, { at }) => ({
    ...x,
    list: x.list.map(h => ({
      ...h,
      lines: h.lines.map(l => ({ ...l, born: at(l.born) })),
      past: h.past.map(l => ({ ...l, born: at(l.born), gone: at(l.gone) })),
    })),
  }),
  minds(x, { at, n }) {
    const note = r => ({ ...r, t: at(r.t) });
    return {
      ...x,
      carriers: x.carriers.map(c => ({ ...c, born: at(c.born) })),
      links: x.links.map(l => ({ ...l, hold: n(l.hold, 1), slack: n(l.slack, 1) })),
      past: x.past.map(s => ({ ...s, born: at(s.born), gone: at(s.gone) })),
      subjects: x.subjects.map(s => ({
        ...s,
        born: at(s.born),
        memory: s.memory.map(note),
        gap: s.gap && { from: at(s.gap.from), to: s.gap.to === null ? null : at(s.gap.to) },
        ...(s.goal ? { goal: { ...s.goal, since: at(s.goal.since) } } : {}),
      })),
    };
  },
  society(x, { at, n }) {
    const note = r => ({
      ...r,
      event: at(r.event),
      received: at(r.received),
      span: n(r.span, 1),
      ...(r.speed ? { speed: n(r.speed, -1) } : {}),
      ...(r.topic === 'end'
        ? { value: at(r.value), error: n(r.error, 1) }
        : r.topic === 'claim'
          ? { value: n(r.value, -1), error: n(r.error, -1) }
          : {}),
    });
    const guess = q => ({ ...q, slope: n(q.slope, -1), error: n(q.error, -1), at: at(q.at), made: at(q.made) }),
      load = c => (c.records ? { ...c, records: c.records.map(note) } : c);
    return {
      ...x,
      groups: x.groups.map(g => ({
        ...g,
        born: at(g.born),
        archive: g.archive.map(note),
        hypotheses: g.hypotheses.map(guess),
      })),
      messages: x.messages.map(m => ({
        ...m,
        t: at(m.t),
        speed: n(m.speed, -1),
        records: m.records.map(note),
        event: null,
      })),
      probes: x.probes.map(p => ({ ...p, t: at(p.t), cargo: load(p.cargo), event: null })),
      tracks: Object.fromEntries(
        Object.entries(x.tracks).map(([id, list]) => [
          id,
          list.map(([t, a, b, c, L, end]) => [t < -1e11 ? t : at(t), a, b, c, L, end === null ? null : at(end)]),
        ])
      ),
    };
  },
  exotic: (x, { at, n }) => ({ ...x, list: x.list.map(f => ({ ...f, born: at(f.born), sync: n(f.sync, 1) })) }),
  nested: (x, { at }) => ({
    ...x,
    sims: x.sims.map(s => ({ ...s, born: at(s.born), log: s.log.map(l => ({ ...l, t: at(l.t) })) })),
    copies: x.copies.map(c => ({ ...c, made: at(c.made), way: c.way && { ...c.way, t: at(c.way.t) } })),
  }),
  watch: (x, { at }) => ({ ...x, groups: x.groups.map(g => ({ ...g, born: at(g.born) })) }),
  structures: (x, { at, n, body, v3 }) => ({
    ...x,
    gates: x.gates.map(g => ({
      ...g,
      delay: n(g.delay, 1),
      cooldown: n(g.cooldown, 1),
      cool: g.cool.map(c => ({ ...c, until: at(c.until) })),
    })),
    zones: x.zones.map(z => ({
      ...z,
      drag: n(z.drag, -1),
      push: v3(z.push, -2),
      from: at(z.from),
      until: z.until === null ? null : at(z.until),
    })),
    transit: x.transit.map(q => ({ ...q, body: body(q.body), v: v3(q.v, -1), entered: at(q.entered), due: at(q.due) })),
  }),
};
/** Сила гравитационного сигнала — энергия, у света — поток; порог и запись прибора считаются в тех же единицах. */
const strength = kind => (kind === 'gravity' ? -2 : 0);
/** Числа с единицами внутри описания закона или прибора из файла. */
function ruleIn(def, n) {
  const walk = e =>
      Array.isArray(e) ? e.map(walk) : e && typeof e === 'object' ? { ...e, value: n(e.value, timeIn(e.unit)) } : e,
    out = { ...def };
  if (def.params)
    out.params = Object.fromEntries(
      Object.entries(def.params).map(([k, p]) => [k, { ...p, value: n(p.value, timeIn(p.unit)) }])
    );
  for (const k of ['when', 'value']) if (def[k] !== undefined) out[k] = walk(def[k]);
  if (def.writes) out.writes = def.writes.map(w => ({ ...w, value: walk(w.value) }));
  for (const k of ['every', 'delay']) if (def[k] !== undefined) out[k] = n(def[k], 1);
  return out;
}
const timeIn = unit => parseUnit(unit ?? '')[2];
/** Задание: сроки и пороги переводятся, идущая попытка начинается заново, законченная остаётся как запись. Сроки жизни и обществ идут по их часам. */
function taskIn(t, w, n, tickAt) {
  const own = /^(life|society|nest|mind|trace|inner)\./.test(t.kind),
    args = JSON.parse(JSON.stringify(t.args));
  if (!own && args.deadline) args.deadline = n(args.deadline, 1);
  for (const c of [...(args.done ?? []), ...(args.fail ?? [])]) {
    for (const k of ['hold', 'over']) if (c[k] !== undefined) c[k] = n(c[k], 1);
    if (c.metric) c.value = n(c.value, timePower(METRICS[c.metric]?.unit));
  }
  if (t.status !== 'active')
    return {
      ...t,
      args,
      startTick: tickAt(t.startTick ?? 0),
      ...(t.endTick !== undefined && t.endTick !== null ? { endTick: tickAt(t.endTick) } : {}),
    };
  const def = TASKS[t.kind];
  return def.check(w, args).length ? null : { ...t, args, startTick: w.tick, progress: def.begin(w, args) };
}

/**
 * Тот же мир в единицах другого профиля. Прежний не меняется; новый начинается с показанного состояния и своей хроники.
 * @returns {{config, table: {what, from, to, rule}[], lost: string[], notes: string[], ds}} config равен null, если отображения нет
 */
export function translateWorld(w, to) {
  const none = (m, fix) => ({
    config: null,
    table: [],
    lost: [],
    notes: [],
    ds: [diag('profile.none', 'profile', m, fix)],
  });
  if (!targetsOf(w.profile).includes(to))
    return none(
      `Из профиля «${PROFILES[w.profile]?.label}» в «${PROFILES[to]?.label ?? to}» мир не переводится: у них разное устройство.`,
      'Создайте новый мир в нужном профиле.'
    );
  if (['researcher', 'inner'].includes(w.party.role))
    return none(
      'Мир закрытой роли не переводится: перевод показал бы скрытое.',
      'Сначала раскройте мир или выберите другую роль.'
    );
  const goal = defaultsOf(to),
    G = w.params.G,
    k = G > 0 && goal.G > 0 ? Math.sqrt(G / goal.G) : 1,
    n = (v, p) => (p && Number.isFinite(v) ? Number((v * k ** p).toPrecision(15)) + 0 : v),
    params = { ...goal },
    ds = [];
  const table = [
      { what: 'Длина', from: 1, to: 1, rule: 'одна в одну' },
      { what: 'Масса', from: 1, to: 1, rule: 'одна в одну' },
      {
        what: 'Время',
        from: 1,
        to: k,
        rule: G > 0 ? '√(G/G′): движение тел остаётся прежним' : 'тяготения нет, переводить не по чему: одна в одну',
      },
    ],
    lost = [],
    notes = [];
  for (const [id, v] of Object.entries(w.params)) {
    const d = PARAMS[id];
    if (!Object.hasOwn(goal, id)) {
      if (v !== d.def) lost.push(`параметр «${d.label}»: в новом профиле его нет`);
      continue;
    }
    const power = OWN(id, d) ? 0 : timePower(d.unit),
      next = id === 'G' ? (G > 0 ? goal.G : 0) : d.values ? v : n(v, power),
      bad = checkParam(to, id, next);
    if (bad) {
      lost.push(`параметр «${d.label}»: ${bad.message}`);
      continue;
    }
    params[id] = next;
    if (next !== v)
      table.push({
        what: d.label,
        from: v,
        to: next,
        rule:
          id === 'G' ? 'закон нового профиля' : `время в степени ${String(power).replace('-', '−').replace('.', ',')}`,
      });
  }
  const own = ['life', 'society', 'nested', 'exotic'].filter(
    id => w[id] && PARTS.some(([f, p]) => f === id && PROFILE_HAS(to, p))
  );
  if (own.length && k !== 1)
    notes.push(
      `Темпы жизни и обществ заданы на единицу времени профиля, поэтому относительно движения тел они пойдут ${k < 1 ? 'медленнее' : 'быстрее'}. Возрасты и даты пересчитаны.`
    );
  const { step } = PROFILES[to],
    h1 = step.num / step.den,
    t0 = (w.tick * w.step.num) / w.step.den,
    tick = Math.max(0, Math.ceil((t0 * k) / h1 - 1e-9)),
    shift = tick * h1 - t0 * k,
    at = t => t * k + shift,
    v3 = (v, p) => v.map(c => n(c, p)),
    tickAt = i => Math.min(tick, Math.max(0, Math.round(at((i * w.step.num) / w.step.den) / h1)));
  const body = b => {
      const out = { ...b, v: v3(b.v, -1), spin: v3(b.spin, -1), heat: n(b.heat, -2) };
      for (const id of KIND_INFO[b.kind].parts)
        out[id] = Object.fromEntries(
          Object.entries(b[id]).map(([f, v]) => [
            f,
            typeof v === 'number' ? n(v, HIDDEN_TIME[f] ?? timePower(COMPONENTS[id].fields[f]?.unit ?? '')) : v,
          ])
        );
      return derive(out, params);
    },
    q = { k, at, n, v3, body };
  const x = w.ledger.external,
    next = {
      ...w,
      profile: to,
      step: { ...step },
      params,
      tick,
      revision: 0,
      branchId: 'main',
      worldId: 'w' + hashOf([w.worldId, physicalHash(w), to]).slice(0, 12),
      halted: null,
      entities: w.entities.map(body),
      pending: [],
      applied: [],
      trace: {},
      ledger: {
        exchange: n(w.ledger.exchange, -2),
        external: {
          ...x,
          energy: n(x.energy, -2),
          momentum: v3(x.momentum, -1),
          angular: v3(x.angular, -1),
          ...(x.heat === undefined ? {} : { heat: n(x.heat, -2) }),
        },
      },
      signals: w.signals.map(s => ({ ...s, t: at(s.t), strength: n(s.strength, strength(s.kind)) })),
      instruments: w.instruments.map(i => {
        const p = strength(i.kind);
        return {
          ...i,
          threshold: n(i.threshold, p),
          ...(i.downs ? { downs: i.downs.map(([a, b]) => [at(a), b === null ? null : at(b)]) } : {}),
          log: i.log.map(r => ({
            ...r,
            emitted: at(r.emitted),
            received: at(r.received),
            value: n(r.value, p),
            threshold: n(r.threshold, p),
          })),
        };
      }),
    };
  for (const [id, param, label, count] of PARTS) {
    if (w[id] === undefined || PROFILE_HAS(to, param)) continue;
    const c = count(w);
    if (c) lost.push(`${label}: ${c}`);
    if (id === 'encounters') next.encounters = [];
    else delete next[id];
  }
  if (!next.society) delete next.watch;
  for (const [id, f] of Object.entries(carry)) if (next[id]) next[id] = f(next[id], q);
  if (w.laws)
    next.laws = w.laws.map(l => {
      const def = ruleIn(l.def, n);
      return { ...l, def, hash: ruleOf(def).hash, since: tickAt(l.since) };
    });
  if (w.gauges)
    next.gauges = w.gauges.map(g => {
      const def = ruleIn(g.def, n),
        r = ruleOf(def),
        p = timeIn(r.unit),
        num = v => (v === null ? null : n(v, p));
      return {
        ...g,
        def,
        hash: r.hash,
        next: at(g.next),
        queue: g.queue.map(e => ({ event: at(e.event), due: at(e.due), value: num(e.value) })),
        log: g.log.map(e => ({
          ...e,
          event: at(e.event),
          received: at(e.received),
          value: num(e.value),
          error: n(e.error, p),
        })),
      };
    });
  {
    const { start, ...party } = w.party;
    next.party = party;
  }
  delete next.outer; // мир, открытый изнутри другого, дальше живёт сам
  const made = withReference(next);
  made.tasks = w.tasks.map(t => taskIn(t, made, n, tickAt)).filter(Boolean);
  if (made.tasks.length < w.tasks.length)
    lost.push(`задания, чьих условий в новом профиле нет: ${w.tasks.length - made.tasks.length}`);
  if (w.tasks.some(t => t.status === 'active') && made.tasks.length)
    notes.push('Сроки идущего задания переведены, счёт попытки начинается заново.');
  if (w.pending.length) lost.push(`отложенные правки: ${w.pending.length}`);
  if (w.halted) lost.push('остановка мира: новый попробует продолжить');
  return { config: { start: made }, table, lost, notes, ds };
}

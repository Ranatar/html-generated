// Вложенные миры (§9.4). Группа-хост платит за каждый шаг, за память и за каналы; дочерний мир — обычный мир ядра,
// который шагает только на оплаченные операции. Уровни связаны лишь описанным здесь интерфейсом: сообщение или толчок
// вниз, ответ и сводка наверх. Чужого кода нет: потомок задаётся тем же описанием, что и любой другой мир.
import { norm, sub } from '../core/vec.js';
import { ruleOf } from './declared.js';
import { noteDown } from './society.js';

export const NEST_RULES = { 'nest.step': 1, 'nest.copy': 1, 'nest.ports': 1 };
export const NEST_LIMITS = { bodies: 32, sims: 16, copies: 16, log: 40, ticks: 64, text: 200, mail: 50 };
export const PHASES_NEST = {
  running: 'идёт',
  slow: 'отстаёт',
  paused: 'на паузе',
  exhausted: 'квота исчерпана',
  halted: 'остановлен изнутри',
  ended: 'прекращён',
};
/** В этих состояниях дочерний мир существует и занимает память. */
export const isLive = q => q.phase !== 'ended';
export const makeNested = () => ({ rules: NEST_RULES, counters: { sim: 0, copy: 0 }, sims: [], copies: [] });
export const nestId = (k, n) => k + String(n).padStart(4, '0');

const sum = (list, f) => (list ?? []).reduce((s, x) => s + f(x), 0);
/** Операций на один такт мира: пары тел, жители, среды, формы, законы и приборы из файла. Число зависит только от состояния. */
export function opsOf(w) {
  const n = w.entities.length,
    s = w.society?.groups.length ?? 0,
    l = w.life?.list.reduce((a, h) => a + 4 + h.lines.length, 0) ?? 0;
  return (
    10 +
    n * (n + 1) +
    20 * s +
    5 * l +
    sum(w.exotic?.list, f => 10 + f.nodes.length + f.links.length) +
    sum([...(w.laws ?? []), ...(w.gauges ?? [])], x => ruleOf(x.def).cost(n)) +
    5 *
      (w.instruments.length +
        (w.minds?.subjects.length ?? 0) +
        sum(w.structures && [w.structures.gates, w.structures.strings, w.structures.zones], x => x.length))
  );
}
/** Сколько чисел занимает мир: вместе с архивами его групп и его собственными потомками. */
export function cellsOf(w) {
  const arch = w.society?.groups.reduce((a, g) => a + 20 + 12 * g.archive.length, 0) ?? 0,
    life = w.life?.list.reduce((a, h) => a + 40 + 30 * h.lines.length, 0) ?? 0,
    inner = w.nested
      ? [...w.nested.sims, ...w.nested.copies].reduce((a, q) => a + (q.world ? cellsOf(q.world) : 0), 0)
      : 0;
  return 40 + 24 * w.entities.length + arch + life + inner;
}
const hOf = w => w.step.num / w.step.den;
/**
 * Сколько тактов положено потомку за такт хоста, сколько операций стоит один его такт вместе с тем, что успеют потратить
 * его собственные потомки, и сколько надо докупить. due — положенные, но ещё не сделанные такты: быстрее темпа часы не идут.
 */
export function orderOf(q, h) {
  const order = (q.rate * h) / hOf(q.world),
    allow = Math.min(NEST_LIMITS.ticks, order),
    need = needOf(q.world),
    due = Math.min(NEST_LIMITS.ticks, q.due + allow);
  return { order, need, due, want: Math.max(0, due * need - q.acc) };
}
const needOf = w => opsOf(w) + innerBound(w);
function innerBound(w) {
  if (!w.nested || w.params.nesting !== 'on') return 0;
  const h = hOf(w),
    by = new Map();
  for (const q of w.nested.sims)
    if (isLive(q) && q.phase !== 'paused' && q.phase !== 'halted')
      by.set(q.host, (by.get(q.host) ?? 0) + orderOf(q, h).want);
  let s = 0;
  for (const x of by.values()) s += Math.min(x, w.params.nestPower * h);
  return s;
}
/** Оплачено операций миром и всеми его копиями вместе: квота у них общая. */
export const usedOf = (n, root) => n.sims.reduce((s, q) => (q.root === root ? s + q.given : s), 0);
const spentInside = w => w.nested?.sims.reduce((s, q) => s + q.given, 0) ?? 0;

export const logged = (q, t, phase, why) => ({
  ...q,
  phase,
  why,
  log: [...q.log, { t, tick: q.ticks, phase, why }].slice(-NEST_LIMITS.log),
});
export const pay = (s, id, x) => ({
  ...s,
  groups: s.groups.map(g => (g.id === id ? { ...g, energy: Math.max(0, g.energy - x) } : g)),
});

export const hostGone = why =>
  why === 'переселились все' ? 'хост переселился и бросил вычисления' : why ? `хост погиб: ${why}` : 'хост погиб';
/** Группы исчезли вместе с телом, которое убрала правка: их миры прекращаются сразу и с той же причиной, что и в такте. */
export function endHosted(w, events, t) {
  const gone = new Map(events.filter(e => e.kind === 'group.vanished').map(e => [e.participants[0], e.facts])),
    out = [];
  if (!w.nested || !gone.size) return { w, events: out };
  const sims = w.nested.sims.map(q => {
    const f = gone.get(q.host);
    if (!f || !isLive(q)) return q;
    const why = hostGone(f.why);
    out.push({
      kind: 'nest.ended',
      participants: [q.id, q.host],
      ruleId: 'nest.step',
      facts: {
        name: q.name,
        hostName: f.name,
        why,
        ticks: q.ticks,
        copies: w.nested.copies.filter(c => c.root === q.root).length,
      },
    });
    return { ...logged(q, t, 'ended', why), world: null };
  });
  return { w: out.length ? { ...w, nested: { ...w.nested, sims } } : w, events: out };
}
/**
 * Такт вложенных миров после такта обществ.
 * ctx: {p, h, t, at: Map(id → тело), gone: Map(id группы → от чего её не стало), advance, record(sim, event, world)}
 * @returns {{nested, society, events}}
 */
export function runNested(n0, society0, ctx) {
  const { p, h, t, at } = ctx,
    price = p.nestCost / 1000,
    events = [];
  let n = { ...n0 },
    society = society0;
  const emit = (kind, who, facts, more = {}) =>
    events.push({ kind, participants: who, ruleId: 'nest.step', facts, ...more });
  const group = id => society?.groups.find(g => g.id === id),
    take = (id, x) => {
      society = pay(society, id, x);
    },
    power = new Map();
  const turn = (q, phase, why, kind, facts = {}) => {
    emit(kind, [q.id, q.host], {
      name: q.name,
      hostName: group(q.host)?.name ?? q.hostName,
      why,
      ticks: q.ticks,
      ...facts,
    });
    return logged(q, t, phase, why);
  };
  /** Конец: живое состояние пропадает, остаются история и копии. */
  const end = (q, why) => ({
    ...turn(q, 'ended', why, 'nest.ended', { copies: n.copies.filter(c => c.root === q.root).length }),
    world: null,
  });

  n.sims = n.sims.map(q0 => {
    let q = q0;
    if (!isLive(q)) return q;
    const g = group(q.host);
    if (!g) return end(q, hostGone(ctx.gone?.get(q.host)));
    // память занята и тогда, когда мир стоит
    const fee = ((p.nestMemory * cellsOf(q.world)) / 1000) * h;
    if (fee > g.energy) {
      take(q.host, g.energy);
      return end({ ...q, paid: q.paid + g.energy }, 'нечем оплатить память');
    }
    take(q.host, fee);
    q = { ...q, paid: q.paid + fee, memory: q.memory + fee };
    if (q.phase === 'paused' || q.phase === 'halted') return q;
    // заведённый группой в этот самый такт начинает со следующего: его расход ещё никто не закладывал в цену
    if (q.born === t && !q.given) return q;
    const { order, need, due, want } = orderOf(q, h),
      left =
        p.nestQuota -
        usedOf({ sims: n0.sims.map(x => (x.id === q.id ? q : (n.sims.find(y => y.id === x.id) ?? x))) }, q.root);
    if (left + q.acc < need)
      return q.phase === 'exhausted'
        ? q
        : turn(q, 'exhausted', 'квота операций исчерпана', 'nest.exhausted', { quota: p.nestQuota });
    if (q.phase === 'exhausted') q = turn(q, 'running', 'квота увеличена', 'nest.resumed');
    const room = Math.max(0, p.nestPower * h - (power.get(q.host) ?? 0)),
      rich = price > 0 ? Math.max(0, group(q.host).energy - q.keep) / price : Infinity,
      give = Math.max(0, Math.min(want, room, rich, left));
    power.set(q.host, (power.get(q.host) ?? 0) + give);
    take(q.host, give * price);
    // неоплаченное время пропадает: потомок отстаёт и потом не догоняет
    const got = give >= want ? due : Math.min(due, (q.acc + give) / need),
      part = order > 0 ? Math.min(1, Math.max(0, (got - q.due) / order)) : 1,
      blend = Math.min(1, h / (5 * p.planStep)),
      flow = q.flow + (part - q.flow) * blend;
    q = { ...q, due: got, acc: q.acc + give, given: q.given + give, paid: q.paid + give * price, flow };
    if (flow < 0.9 && q.phase === 'running')
      q = turn(
        q,
        'slow',
        give >= want
          ? `за такт хоста потомок делает не больше ${NEST_LIMITS.ticks} своих`
          : rich <= room
            ? 'хосту не хватает энергии'
            : 'хосту не хватает мощности',
        'nest.slowed',
        { flow }
      );
    else if (flow > 0.99 && q.phase === 'slow')
      q = turn(q, 'running', 'средств снова хватает', 'nest.resumed', { flow });
    return q;
  });
  // оплаченные шаги
  n.sims = n.sims.map(q0 => {
    let q = q0;
    if (!['running', 'slow'].includes(q.phase)) return q;
    for (let i = 0; i < NEST_LIMITS.ticks; i++) {
      const cost = opsOf(q.world);
      if (q.due < 1 - 1e-9 || q.acc < needOf(q.world) * (1 - 1e-12)) break;
      const old = q.world.entities,
        r = ctx.advance(q.world);
      if (!r.ok) {
        q = turn({ ...q, world: r.world }, 'halted', r.world.halted.message, 'nest.halted', {
          code: r.world.halted.code,
        });
        break;
      }
      const used = cost + spentInside(r.world) - spentInside(q.world);
      q = {
        ...q,
        world: r.world,
        due: Math.max(0, q.due - 1),
        acc: Math.max(0, q.acc - used),
        spent: q.spent + used,
        ticks: q.ticks + 1,
      };
      for (const e of r.events) ctx.record(q, e, { entities: [...old, ...r.world.entities] });
    }
    return q.world.outer?.outbox.length ? answers(q) : q;
  });
  /** Ответы снизу: каждый проходит по оплаченному каналу; не на что — ждёт. */
  function answers(q0) {
    let q = q0;
    const wait = [];
    for (const m of q.world.outer.outbox) {
      const g = group(q.host);
      if (!g || g.energy < p.nestChannel) {
        wait.push(m);
        continue;
      }
      take(q.host, p.nestChannel);
      q = {
        ...q,
        paid: q.paid + p.nestChannel,
        heard: q.heard + 1,
        mail: [...q.mail, { t, up: true, text: m.text, tick: m.tick }].slice(-NEST_LIMITS.mail),
      };
      society = noteDown(society, q.host, {
        topic: 'voice',
        about: q.id,
        value: 1,
        error: 0,
        unit: 'сообщение',
        event: t,
        span: h,
        received: t,
        said: m.text,
        via: 'message',
      });
      emit(
        'nest.answered',
        [q.id, q.host],
        { name: q.name, hostName: g.name, text: m.text, from: m.name, inside: m.t },
        { ruleId: 'nest.ports' }
      );
    }
    return { ...q, world: { ...q.world, outer: { ...q.world.outer, outbox: wait } } };
  }
  // копии: летят со скоростью света, хранятся у группы и занимают её память
  n.copies = n.copies
    .map(c => {
      const g = group(c.holder),
        lose = why => {
          emit('nest.copylost', [c.id, c.holder], { name: c.name, why, tick: c.tick }, { ruleId: 'nest.copy' });
          return null;
        };
      if (!g) return lose('хранитель погиб');
      if (c.way) {
        const b = at.get(g.body);
        if (!b || norm(sub(b.x, c.way.x)) > p.c * (t - c.way.t)) return c;
        emit(
          'nest.copied',
          [c.id, c.holder],
          { name: c.name, holderName: g.name, tick: c.tick, delay: t - c.way.t },
          { ruleId: 'nest.copy' }
        );
        return { ...c, way: null };
      }
      const fee = ((p.nestMemory * c.cells) / 1000) * h;
      if (fee > g.energy) return lose('нечем оплатить память');
      take(c.holder, fee);
      return c;
    })
    .filter(Boolean);
  return { nested: n, society, events };
}

/** Почта и следы внутри дочернего мира: что дошло от создателя и что из этого поймут жители. */
export function listen(w, t) {
  const o = w.outer,
    events = [],
    tell = f => events.push(f);
  if (!o.inbox.length && !o.jolts.length) return { w, events };
  let society = w.params.society === 'on' ? (w.society ?? null) : null,
    out = o.outbox,
    suspects = o.suspects;
  const groups = () => society?.groups ?? [],
    h = hOf(w);
  const put = (id, q) => {
    society = noteDown(society, id, { event: t, span: h, received: t, error: 0, ...q });
  };
  for (const m of o.inbox) {
    const all = groups().filter(g => g.tech.includes('radio'));
    if (!all.length) {
      tell({ kind: 'voice.unheard', participants: [], ruleId: 'nest.ports', facts: { text: m.text } });
      continue;
    }
    for (const g of all) {
      put(g.id, { topic: 'voice', about: m.id, value: 1, unit: 'сообщение', said: m.text, via: 'message' });
      tell({ kind: 'voice.heard', participants: [g.id], ruleId: 'nest.ports', facts: { name: g.name, text: m.text } });
    }
    const who = groups().find(g => g.tech.includes('radio') && g.energy >= 1);
    if (!who) continue;
    society = pay(society, who.id, 1);
    out = [
      ...out,
      {
        id: m.id,
        t,
        tick: w.tick,
        name: who.name,
        text: `${who.name}: слышим вас. У нас t = ${String(Number(t.toPrecision(4))).replace('.', ',')}, людей ${who.people}.`.slice(
          0,
          NEST_LIMITS.text
        ),
      },
    ].slice(-NEST_LIMITS.mail);
  }
  for (const j of o.jolts)
    for (const g of groups())
      if (g.tech.includes('optics') && j.size > w.params.instrumentNoise * 0.1) {
        put(g.id, { topic: 'push', about: j.body, value: j.size, unit: 'доля скорости', via: 'own' });
        tell({
          kind: 'push.seen',
          participants: [g.id, j.body],
          ruleId: 'nest.ports',
          facts: { name: g.name, size: j.size },
        });
      }
  // о создателе можно догадаться только по следам: без них догадки нет
  for (const g of groups()) {
    if (suspects.includes(g.id) || !g.tech.includes('physics')) continue;
    const voices = new Set(g.archive.filter(r => r.topic === 'voice' && /^v/.test(r.about)).map(r => r.about)).size,
      pushes = g.archive.filter(r => r.topic === 'push').length;
    if (voices + pushes < 2) continue;
    suspects = [...suspects, g.id];
    tell({
      kind: 'maker.suspected',
      participants: [g.id],
      ruleId: 'nest.ports',
      facts: { name: g.name, voices, pushes },
    });
  }
  return {
    events,
    w: { ...w, ...(society ? { society } : {}), outer: { ...o, inbox: [], jolts: [], outbox: out, suspects } },
  };
}

// Общества (§9.3, §10.1): группы живут на телах, измеряют, хранят записи, проверяют гипотезы и обмениваются сообщениями.
// Группа знает только то, что лежит в её архиве. Сообщения и зонды существуют сами по себе: гибель отправителя их не отменяет.
import { normal2, uniform2 } from '../core/philox.js';
import { add, addScaled, norm, scale, sub } from '../core/vec.js';
import { arrival } from '../observation/signals.js';
import { outlook, inRange } from '../laws/stellar.js';
import { elements } from './orbit.js';
import { TECHS, upkeepOf } from '../laws/techs.js';
import { CELLS, settleLine, population } from './life.js';

export const SOCIETY_RULES = {
  'group.step': 1,
  'group.archive': 1,
  'message.front': 1,
  'probe.flight': 1,
  'front.matter': 1,
};
export const SOCIETY_LIMITS = { groups: 32, archive: 400, messages: 400, probes: 64, memory: 5 };
export const GOALS = { survive: 'выжить', know: 'узнать', spread: 'расселиться' };
/** Порядок действий фиксирован: при равной пользе выбирается первое. */
export const DEEDS = {
  shelter: 'строить укрытие',
  migrate: 'переселяться',
  warn: 'предупредить',
  publish: 'передать записи',
  learn: 'осваивать умение или строить прибор',
  repeat: 'повторить измерение',
  observe: 'наблюдать',
  model: 'строить модель',
  probe: 'послать зонд',
  trade: 'поделиться запасом',
  change: 'менять среду',
  nest: 'запустить вложенный мир',
  backup: 'сохранить копию вложенного мира',
  speak: 'обратиться к вложенному миру',
  revive: 'продолжить вложенный мир из копии',
  rest: 'копить силы',
};
/** Действия над вложенными мирами исполняет их собственный модуль: группа только просит. */
/** Готовые дочерние миры, которые группа может завести; описания — в nested-commands.js. */
export const NEST_KINDS = ['pair', 'climate', 'people', 'thinkers'];
export const INNER = ['nest', 'backup', 'speak', 'revive'];
const ORDER = Object.keys(DEEDS),
  SUN = 0.0796,
  nid = (k, n) => k + String(n).padStart(4, '0');
const has = (g, k) => g.tech.includes(k);

export const makeSociety = () => ({
  rules: SOCIETY_RULES,
  counters: { group: 0, record: 0, message: 0, probe: 0, step: 0 },
  acc: 0,
  groups: [],
  links: [],
  messages: [],
  probes: [],
  fronts: [],
  tracks: {},
  ended: false,
});
export function makeGroup(s, q, t) {
  const n = s.counters.group + 1;
  return {
    id: nid('g', n),
    name: q.name ?? `Группа ${n}`,
    body: q.body,
    line: q.line ?? null,
    people: q.people ?? 100,
    energy: q.energy ?? 20,
    goal: q.goal ?? 'know',
    tech: [...(q.tech ?? [])],
    shelter: 0,
    archive: [],
    hypotheses: [],
    order: null,
    last: null,
    born: t,
    parents: q.parents ?? [],
    model: 0,
    work: null,
    seen: [],
    sent: {},
    disputes: [],
  };
}
/** Без письменности группа помнит лишь последнее. */
export const recall = g =>
  has(g, 'writing') || g.archive.length <= SOCIETY_LIMITS.memory
    ? g
    : { ...g, archive: g.archive.slice(-SOCIETY_LIMITS.memory) };
/** Группы больше нет: её каналы закрыты, но посланное ею остаётся в пути. */
export function retireGroup(s, g, why) {
  const groups = s.groups.filter(x => x.id !== g.id);
  return {
    society: { ...s, groups, links: s.links.filter(q => q.a !== g.id && q.b !== g.id) },
    event: {
      kind: 'group.vanished',
      participants: [g.id, g.body],
      ruleId: 'group.step',
      facts: {
        name: g.name,
        why,
        records: g.archive.length,
        saved: g.archive.filter(r => groups.some(o => o.archive.some(x => x.id === r.id))).length,
      },
    },
  };
}
const append = (g, r) => {
  const all = [...g.archive, r];
  return { ...g, archive: has(g, 'writing') ? all.slice(-SOCIETY_LIMITS.archive) : all.slice(-SOCIETY_LIMITS.memory) };
};
/** Запись измерения: что, где, когда случилось (с интервалом, если момент неизвестен), когда узнали и насколько точно. */
const record = (s, g, q) => {
  s.counters.record++;
  return {
    id: nid('r', s.counters.record),
    by: g.id,
    via: 'own',
    from: null,
    limit: 0,
    missed: false,
    repeats: 1,
    ...q,
  };
};

/** Записать в архив группы то, что пришло не от приборов: голос или толчок. */
export function noteDown(s0, id, q) {
  if (!s0?.groups.some(g => g.id === id)) return s0;
  const s = { ...s0, counters: { ...s0.counters } };
  return { ...s, groups: s.groups.map(g => (g.id === id ? append(g, record(s, g, q)) : g)) };
}

/** Поток всех звёзд в точке: сколько энергии получает группа. */
const fluxAt = (x, lights) =>
  lights.reduce((f, q) => f + q.L / (4 * Math.PI * Math.max(1e-12, norm(sub(q.b.x, x)) ** 2)), 0);

/** Наклон ln(поток) по времени и его погрешность — обычный метод наименьших квадратов. */
export function trend(list) {
  const n = list.length,
    mt = list.reduce((a, r) => a + r.event, 0) / n,
    y = list.map(r => Math.log(Math.max(1e-300, r.value))),
    my = y.reduce((a, b) => a + b, 0) / n;
  const sxx = list.reduce((a, r) => a + (r.event - mt) ** 2, 0);
  if (!(sxx > 0)) return null;
  const k = list.reduce((a, r, i) => a + (r.event - mt) * (y[i] - my), 0) / sxx,
    rel = Math.max(...list.map(r => r.error / Math.max(1e-300, r.value)));
  return { slope: k, error: rel / Math.sqrt(sxx), at: mt, level: my };
}
const claimOf = q => (Math.abs(q.slope) < 2 * q.error ? 'steady' : q.slope < 0 ? 'fading' : 'growing');
export const CLAIMS = { steady: 'свет не меняется', fading: 'звезда тускнеет', growing: 'звезда разгорается' };

/**
 * Такт обществ. ctx: {p, h, tick, t: время конца такта, seed, before: Map(id → x до такта), bodies, lights: [{b, L}], signals, air: Map, events, heirs, habitats}
 * @returns {{society, events, habitats, minds: []}} habitats изменены, если группа перевезла жизнь или поменяла среду
 */
export function runSociety(s0, ctx) {
  const { p, h, t, bodies } = ctx,
    away = ctx.away ?? new Set(), // тела внутри червоточины: их жители ждут выхода
    events = [],
    lostNow = [],
    asks = [],
    s = { ...s0, counters: { ...s0.counters }, groups: s0.groups, acc: s0.acc + h },
    at = new Map(bodies.map(b => [b.id, b]));
  let habitats = ctx.habitats;
  const emit = (kind, who, facts, more = {}) =>
    events.push({ kind, participants: who, ruleId: 'group.step', facts, ...more });
  const set = (id, f) => {
      s.groups = s.groups.map(g => (g.id === id ? f(g) : g));
    },
    group = id => s.groups.find(g => g.id === id);
  // тело исчезло: группа на меньшем из столкнувшихся гибнет, на большем переходит к преемнику
  for (const g of [...s.groups])
    if (!at.has(g.body)) {
      let id = g.body;
      while (ctx.heirs.has(id)) id = ctx.heirs.get(id);
      if (at.has(id) && ['planet', 'moon'].includes(at.get(id).kind))
        set(g.id, x => ({ ...x, body: id, people: Math.ceil(x.people * 0.5) }));
      else perish(g, 'тело погибло');
    }
  function perish(g, why) {
    lostNow.push(g.id);
    const r = retireGroup(s, g, why);
    s.groups = r.society.groups;
    s.links = r.society.links;
    events.push(r.event);
  }
  /** Каким источник виден из точки x сейчас: свет идёт со скоростью c, поэтому это его прошлое. Чей свет ещё не дошёл — не виден. */
  const view = (id, x) => {
    const list = s.tracks[id];
    if (!list) return null;
    for (let i = list.length - 1; i >= 0; i--) {
      const q = list[i],
        d = norm(sub([q[1], q[2], q[3]], x));
      if (q[0] + d / p.c <= t + 1e-9) return { id, L: q[4], end: q[5], d, event: t - d / p.c };
    }
    return null;
  };
  /** Своё солнце группы — источник, от которого к ней приходит больше всего света. */
  const sunAt = x => {
      let best = null,
        top = 0;
      for (const id of Object.keys(s.tracks)) {
        if (at.get(id)?.climate) continue;
        const q = view(id, x),
          f = q ? q.L / Math.max(1e-12, q.d * q.d) : 0;
        if (f > top) {
          top = f;
          best = q;
        }
      }
      return best;
    },
    sunOf = g => sunAt(at.get(g.body).x);
  const device = g =>
    has(g, 'optics')
      ? { device: 'телескоп', noise: p.instrumentNoise * 0.1 }
      : { device: 'простой прибор', noise: p.instrumentNoise };
  const place = (g, u = 1) => {
    const b = at.get(g.body).x,
      a = ctx.before.get(g.body) ?? b;
    return addScaled(a, sub(b, a), u);
  };
  /** Скорость разлёта вещества у места вспышки: в телескоп её видно по сдвигу линий, но прочесть его умеет лишь знающий физику звёзд. */
  const matter = x =>
    bodies
      .filter(b => b.cloud && b.cloud.speed > 0 && norm(sub(b.x, x)) <= b.cloud.scale)
      .sort((a, b) => b.cloud.speed - a.cloud.speed)[0]?.cloud.speed ?? null;
  const learn = (g, r, from) => {
    if (g.archive.some(x => x.id === r.id)) return false;
    set(g.id, x => append(x, { ...r, received: from.t, via: from.via, from: from.id }));
    return true;
  };

  // вспышки: световой фронт доходит до группы, у которой есть чем его увидеть
  for (const q of ctx.signals)
    if (q.kind === 'light')
      for (const g of s.groups) {
        if (g.seen.includes(q.id) || away.has(g.body)) continue;
        const from = ctx.before.get(g.body) ?? at.get(g.body).x,
          u = front({ x: q.x, t: q.t, c: p.c }, from, at.get(g.body).x, t - h, h);
        if (u === null) continue;
        set(g.id, x => ({ ...x, seen: [...x.seen, q.id].slice(-50) }));
        if (u < 0) continue;
        const d = norm(sub(place(g, u), q.x)),
          value = q.strength / (4 * Math.PI * Math.max(1e-12, d * d)),
          when = t - h + u * h;
        if (!has(g, 'optics') && value < 50 * SUN) continue;
        const r = record(s, g, {
          topic: 'flash',
          about: q.event,
          value,
          error: value * device(g).noise,
          unit: 'L☉/(4π·L²)',
          event: when - d / p.c,
          span: (0.02 * d) / p.c,
          received: when,
          x: q.x,
          speed: has(g, 'optics') && has(g, 'physics') ? matter(q.x) : null,
          ...device(g),
        });
        set(g.id, x => append(x, r));
        emit(
          'group.saw',
          [g.id, g.body],
          { name: g.name, record: r.id, value, delay: when - q.t, distance: d },
          { causes: [q.event], fraction: u }
        );
      }
  // медленный фронт вещества: граница разлетающегося облака. Ударяет один раз, когда доходит
  for (const c of bodies)
    if (c.cloud && c.cloud.speed > 0)
      for (const g of s.groups) {
        const key = c.id + g.id;
        if (s.fronts.includes(key) || away.has(g.body)) continue;
        const d = norm(sub(place(g), c.x));
        if (d > c.cloud.scale) continue;
        s.fronts = [...s.fronts, key].slice(-500);
        if (d < 1e-9) continue;
        const load = c.m / (4 * Math.PI * d * d),
          harm = 1 - Math.exp(-load / p.frontLimit),
          safe = g.shelter >= 1,
          lost = Math.min(g.people, Math.round(g.people * harm * (safe ? 0.05 : 1)));
        set(g.id, x => ({ ...x, people: x.people - lost, shelter: safe ? 0.5 : 0 }));
        emit('front.hit', [g.id, g.body, c.id], { name: g.name, load, lost, left: g.people - lost, sheltered: safe });
        if (g.people - lost <= 0) perish(group(g.id), 'фронт вещества');
      }

  // сообщения: фронт идёт от места отправки и догоняет получателя там, где тот окажется
  const flying = [];
  for (const m of s.messages) {
    const g = group(m.to);
    if (!g) {
      emit('message.lost', [m.from], { message: m.id, to: m.to, why: 'получателя нет' }, { causes: [m.event] });
      continue;
    }
    if (away.has(g.body)) {
      flying.push(m);
      continue;
    }
    const from = ctx.before.get(g.body) ?? at.get(g.body).x,
      u = front({ x: m.x, t: m.t, c: m.speed }, from, at.get(g.body).x, t - h, h);
    if (u === null) {
      flying.push(m);
      continue;
    }
    const when = t - h + Math.max(0, u) * h;
    if (!m.near && !has(g, 'radio')) {
      emit(
        'message.missed',
        [g.id],
        { message: m.id, name: g.name, why: 'нет приёмника', delay: when - m.t },
        { causes: [m.event], fraction: Math.max(0, u) }
      );
      continue;
    }
    const fresh = m.records.filter(r => learn(group(g.id), r, { t: when, via: 'message', id: m.from })).length;
    emit(
      'message.received',
      [g.id],
      {
        message: m.id,
        name: g.name,
        from: m.from,
        fromName: m.fromName,
        fresh,
        records: m.records.length,
        delay: when - m.t,
        warning: m.records.some(r => r.topic === 'flash'),
      },
      { causes: [m.event], fraction: Math.max(0, u) }
    );
    digest(g.id, when);
  }
  s.messages = flying;
  // зонды: летят к цели с постоянной скоростью; груз у них один и настоящий
  s.probes = s.probes
    .map(q => {
      if (q.cargo.kind === 'catch') return q;
      const b = at.get(q.target);
      if (b && away.has(b.id)) return q;
      if (!b) {
        emit(
          'probe.lost',
          [q.from],
          {
            probe: q.id,
            cargo: q.cargo.kind,
            why: 'цель исчезла',
            ...(q.cargo.kind === 'people' ? { people: q.cargo.people } : {}),
          },
          { causes: [q.event] }
        );
        return null;
      }
      const d = sub(b.x, q.x),
        l = norm(d),
        way = p.probeSpeed * h,
        range = q.range === undefined ? undefined : q.range - Math.min(way, l);
      if (range < 0) {
        emit(
          'probe.lost',
          [q.from],
          {
            probe: q.id,
            cargo: q.cargo.kind,
            why: 'кончился запас хода',
            ...(q.cargo.kind === 'people' ? { people: q.cargo.people } : {}),
          },
          { causes: [q.event] }
        );
        return null;
      }
      if (l > way + b.r) return { ...q, ...(range === undefined ? {} : { range }), x: add(q.x, scale(d, way / l)) };
      land(q, b);
      return null;
    })
    .filter(Boolean);
  if (s.probes.some(q => q.cargo.kind === 'catch')) chase();
  /** Перехватчик гонится за кораблём по его нынешнему месту. Догнал — ведёт к себе на своём запасе хода; не успел — возвращается ни с чем. */
  function chase() {
    const fleet = new Map(s.probes.map(q => [q.id, q])),
      way = p.probeSpeed * p.chaseSpeed * h;
    for (const q of s.probes) {
      if (q.cargo.kind !== 'catch') continue;
      const prey = fleet.get(q.target),
        home = group(q.from),
        miss = why => {
          fleet.delete(q.id);
          emit(
            'probe.missed',
            [q.from],
            { probe: q.id, prey: q.target, name: home?.name ?? q.from, why, took: t - q.t },
            { causes: [q.event] }
          );
        };
      if (!prey) {
        miss('корабль уже не в пути');
        continue;
      }
      if (!home) {
        miss('вести некуда: группы больше нет');
        continue;
      }
      const d = sub(prey.x, q.x),
        l = norm(d),
        range = q.range - Math.min(way, l);
      if (range < 0) {
        miss('кончился запас хода');
        continue;
      }
      if (l > way) {
        fleet.set(q.id, { ...q, range, x: add(q.x, scale(d, way / l)) });
        continue;
      }
      fleet.delete(q.id);
      fleet.set(prey.id, { ...prey, target: home.body, take: home.id, range });
      emit(
        'probe.caught',
        [home.id, prey.from, home.body],
        {
          probe: prey.id,
          name: home.name,
          cargo: prey.cargo.kind,
          was: prey.target,
          took: t - q.t,
          distance: norm(sub(at.get(home.body)?.x ?? prey.x, prey.x)),
        },
        { causes: [q.event, prey.event] }
      );
    }
    s.probes = [...fleet.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
  }
  function land(q, b) {
    const k = q.cargo,
      there = s.groups.filter(g => g.body === b.id).sort((x, y) => (y.id === q.take) - (x.id === q.take)),
      facts = { probe: q.id, cargo: k.kind, body: b.id, bodyName: b.name, took: t - q.t },
      done = (more, who = [q.from]) =>
        emit('probe.arrived', [...who, b.id], { ...facts, ...more }, { causes: [q.event] });
    if (k.kind === 'people') {
      const host = there.find(g => g.id === (q.take ?? k.join)) ?? (there.length ? there[0] : null);
      if (host) {
        set(host.id, x => ({
          ...x,
          people: x.people + k.people,
          energy: x.energy + k.energy,
          tech: [...x.tech, ...k.tech.filter(z => !x.tech.includes(z))],
        }));
        for (const r of k.records) learn(group(host.id), r, { t, via: 'probe', id: q.from });
        done({ people: k.people, joined: host.id }, [host.id]);
        return;
      }
      if (s.groups.length >= SOCIETY_LIMITS.groups) {
        done({ people: k.people, why: 'мест нет' });
        return;
      }
      const g = {
        ...makeGroup(
          s,
          {
            name: k.name,
            body: b.id,
            line: k.line,
            people: k.people,
            energy: k.energy,
            goal: k.goal,
            tech: k.tech,
            parents: [q.from],
          },
          t
        ),
        archive: k.records.map(r => ({ ...r, received: t, via: 'probe', from: q.from })),
      };
      s.counters.group++;
      s.groups = [...s.groups, g];
      done({ people: k.people, group: g.id, name: g.name }, [g.id]);
    } else if (k.kind === 'records') {
      if (!there.length) {
        done({ records: k.records.length, why: 'некому прочесть' });
        return;
      }
      const fresh = k.records.filter(r => learn(group(there[0].id), r, { t, via: 'probe', id: q.from })).length;
      done({ fresh, records: k.records.length, group: there[0].id }, [there[0].id]);
      digest(there[0].id, t);
    } else if (k.kind === 'energy') {
      if (there.length) set(there[0].id, x => ({ ...x, energy: x.energy + k.energy }));
      done(
        { energy: k.energy, ...(there.length ? {} : { why: 'некому принять' }) },
        there.length ? [there[0].id] : [q.from]
      );
    } else if (k.kind === 'life') {
      const hab = habitats?.list.find(x => x.body === b.id);
      if (!hab || hab.lines.length >= 24) {
        done({ why: 'среды нет' });
        return;
      }
      const T = [b.climate.north, b.climate.south],
        cell =
          [0, 1, 2, 3]
            .filter(i => hab.cells[i].area > 0 && CELLS[i][1] === k.traits.medium)
            .sort((x, y) => Math.abs(T[x >> 1] - k.traits.tOpt) - Math.abs(T[y >> 1] - k.traits.tOpt))[0] ?? 0,
        id = nid('l', habitats.counters.line + 1);
      habitats = {
        ...habitats,
        counters: { ...habitats.counters, line: habitats.counters.line + 1 },
        list: habitats.list.map(x =>
          x === hab
            ? settleLine(x, {
                traits: k.traits,
                n: k.n,
                cell,
                origin: 'migration',
                id,
                parent: k.parent,
                root: k.root,
                t,
              })
            : x
        ),
      };
      done({ line: id, count: k.n });
      emit('life.arrived', [b.id], { line: id, parent: k.parent, count: k.n, cell });
    }
  }

  // новые сведения меняют гипотезы: сверка предсказаний, споры, независимые открытия
  function digest(id, when) {
    const g = group(id);
    if (!g) return;
    const mine = g.archive.filter(r => r.topic === 'flux' && !r.missed && r.value > 0),
      stars = [...new Set(mine.map(r => r.about))];
    let list = g.hypotheses;
    for (const star of stars) {
      const rs = mine.filter(r => r.about === star).sort((a, b) => a.event - b.event),
        old = list.find(x => x.about === star);
      if (old) {
        // предсказание, сделанное раньше, сверяется только с новыми измерениями
        const fresh = rs.filter(r => r.event > old.made && !old.used.includes(r.id)).slice(0, 20);
        let x = old;
        for (const r of fresh) {
          const guess = Math.exp(x.level + x.slope * (r.event - x.at)),
            miss = Math.abs(guess - r.value),
            limit =
              3 * Math.hypot(r.error, guess * x.error * Math.abs(r.event - x.at)) * (g.model > 0 ? 0.75 : 1) + 1e-12,
            good = miss <= limit;
          x = {
            ...x,
            used: [...x.used, r.id],
            hits: x.hits + (good ? 1 : 0),
            misses: x.misses + (good ? 0 : 1),
            last: miss / Math.max(1e-300, r.value),
          };
        }
        if (x !== old) {
          const was = old.status,
            status = x.misses >= 2 ? 'refuted' : x.hits >= 3 && x.misses === 0 ? 'confirmed' : x.status;
          x = { ...x, status };
          if (status !== was) {
            const others = s.groups.filter(
                o =>
                  o.id !== id &&
                  o.hypotheses.some(y => y.about === star && y.claim === x.claim && y.status === 'confirmed')
              ),
              apart = others.length > 0 && !rs.some(r => r.by !== id);
            emit(status === 'refuted' ? 'claim.refuted' : 'claim.confirmed', [id], {
              name: g.name,
              claim: x.claim,
              star,
              tests: x.hits + x.misses,
              miss: x.last,
              ...(status === 'confirmed' ? { independent: apart } : {}),
            });
          }
          if (status === 'refuted') {
            const q = trend(rs.slice(-12));
            if (q) x = fresh_(star, q, rs, when);
          }
          list = list.map(y => (y === old ? x : y));
        }
      } else if (rs.length >= 3) {
        const q = trend(rs);
        if (q) {
          const x = fresh_(star, q, rs, when);
          list = [...list, x];
          emit('claim.made', [id], {
            name: g.name,
            claim: x.claim,
            star,
            records: rs.length,
            slope: q.slope,
            error: q.error,
          });
        }
      }
    }
    // помнить использованные записи нужно ровно до тех пор, пока они есть в архиве
    const kept = new Set(g.archive.map(r => r.id));
    list = list.map(x => (x.used.every(k => kept.has(k)) ? x : { ...x, used: x.used.filter(k => kept.has(k)) }));
    set(id, x => ({ ...x, hypotheses: list }));
    for (const r of g.archive.filter(r => r.topic === 'claim' && r.by !== id)) {
      const own = list.find(x => x.about === r.about && x.status === 'confirmed');
      if (own && own.claim !== r.text && !g.disputes.includes(r.id)) {
        set(id, x => ({ ...x, disputes: [...x.disputes, r.id].slice(-50) }));
        emit('claim.disputed', [id, r.by], { name: g.name, mine: own.claim, theirs: r.text, star: r.about });
      }
    }
  }
  function fresh_(star, q, rs, when) {
    return {
      about: star,
      claim: claimOf(q),
      slope: q.slope,
      error: q.error,
      at: q.at,
      level: q.level,
      made: when,
      used: rs.map(r => r.id),
      hits: 0,
      misses: 0,
      last: null,
      status: 'open',
    };
  }

  function track(due) {
    const first = !Object.keys(s0.tracks).length,
      tracks = { ...s.tracks },
      now = new Map();
    for (const q of ctx.lights)
      if (!q.b.cloud)
        now.set(q.b.id, [
          q.b.x,
          q.L,
          q.b.star && inRange(q.b.m) && p.evolution === 'on' ? t + outlook(q.b, p).total : null,
        ]);
    for (const b of bodies) if (b.climate) now.set(b.id, [b.x, (b.climate.north + b.climate.south) / 2, null]);
    for (const [id, [x, L, end]] of now) {
      const list = tracks[id] ?? [],
        last = list[list.length - 1];
      if (!last || due || Math.abs(L - last[4]) > 0.02 * last[4])
        tracks[id] = [...list, [first ? -1e12 : t, x[0], x[1], x[2], L, end]];
    }
    for (const id of Object.keys(tracks)) {
      let list = tracks[id];
      const last = list[list.length - 1];
      if (!now.has(id) && last[4] !== 0) list = [...list, [t, last[1], last[2], last[3], 0, null]];
      const far =
          (Math.max(0, ...s.groups.map(g => norm(sub(at.get(g.body).x, [last[1], last[2], last[3]])))) * 1.5) / p.c +
          2 * p.planStep,
        k = list.findLastIndex(q => q[0] < t - far);
      if (k > 0) list = list.slice(k);
      if (list.length > 200) list = list.filter((q, i) => i === 0 || i % 2 === 1 || i > 150);
      if (list.length === 1 && list[0][4] === 0 && !now.has(id)) delete tracks[id];
      else tracks[id] = list;
    }
    s.tracks = tracks;
  }
  /** Приход, содержание, численность. */
  function live(g, dt) {
    const b = at.get(g.body),
      T = b.climate ? (b.climate.north + b.climate.south) / 2 : 0,
      F = fluxAt(b.x, ctx.lights) / SUN,
      hab = habitats?.list.find(x => x.body === g.body),
      line = hab?.lines.find(l => l.id === g.line),
      best = line?.tOpt ?? 290,
      width = (line?.tWidth ?? 25) * (g.shelter >= 1 ? 3 : 1.6);
    const food = Math.min(3, F),
      comfort = Math.exp(-(((T - best) / width) ** 4)),
      energy = g.energy + dt * (g.people * 0.02 * food * (has(g, 'power') ? 2 : 1) - g.people * 0.01 - upkeepOf(g)),
      short = energy < 0,
      growth =
        0.15 * comfort * Math.min(1, food) * (1 - g.people / p.groupCapacity) - 0.8 * (1 - comfort) - (short ? 0.6 : 0);
    const people = Math.floor(
      g.people * Math.exp(growth * dt) +
        uniform2({ seed: ctx.seed, system: 'society', lineage: g.id, kind: 'people', tick: s.counters.step })[0]
    );
    set(g.id, x =>
      recall({ ...x, people, energy: Math.max(0, energy), tech: short && x.tech.length ? dropOne(x) : x.tech })
    );
    if (short && g.tech.length) {
      const now = group(g.id).tech,
        lost = g.tech.find(k => !now.includes(k));
      if (lost) emit('tech.lost', [g.id], { name: g.name, tech: lost, why: 'не на что содержать' });
    }
    if (people <= 0) perish(group(g.id), short ? 'не хватило энергии' : T < best ? 'холод' : 'жара');
  }
  const dropOne = g => {
    const k = [...g.tech].reverse().find(x => !g.tech.some(y => TECHS[y].needs.includes(x)));
    return g.tech.filter(x => x !== k);
  };
  const linked = (g, all) =>
    all.filter(
      o =>
        o.id !== g.id &&
        group(o.id) &&
        s.links.some(q => (q.a === g.id && q.b === o.id) || (q.b === g.id && q.a === o.id))
    );
  const unsent = (g, o) => g.archive.filter(r => r.by !== o.id && !(g.sent[o.id] ?? []).includes(r.id));

  /** Угрозы, о которых группа знает из своего архива: фронт после вспышки и конец звезды. */
  function threats(g) {
    const x = at.get(g.body).x,
      sun = sunOf(g)?.id,
      out = [];
    for (const r of g.archive) {
      if (r.topic === 'flash' && r.speed > 0) {
        const v = r.speed,
          eta = r.event + norm(sub(x, r.x)) / v - t;
        if (eta > -p.planStep) out.push({ kind: 'front', eta, record: r.id });
      }
      if (r.topic === 'end' && r.about === sun && r.value - t < 200 * p.planStep)
        out.push({ kind: 'end', eta: r.value - t, record: r.id });
    }
    for (const q of g.hypotheses)
      if (q.status === 'confirmed' && q.claim === 'fading' && q.about === sun) {
        const star = at.get(q.about);
        if (!star) continue;
        const now = Math.exp(q.level + q.slope * (t - q.at)) / Math.max(1e-12, norm(sub(star.x, x)) ** 2),
          cold = now / SUN < 0.6;
        if (cold || q.slope * 20 < -0.5)
          out.push({
            kind: 'cold',
            eta: cold ? 0 : Math.max(0, Math.log((0.6 * SUN) / now) / q.slope),
            record: q.used[q.used.length - 1],
          });
      }
    // своё тепло группа чувствует без приборов
    const c = at.get(g.body).climate,
      T = (c.north + c.south) / 2,
      line = habitats?.list.find(h => h.body === g.body)?.lines.find(l => l.id === g.line),
      off = Math.abs(T - (line?.tOpt ?? 290)) / (line?.tWidth ?? 25);
    if (off > 1) out.push({ kind: 'climate', eta: 0, record: null });
    return out.sort((a, b) => a.eta - b.eta);
  }
  /** Куда переселяться: лучшее из мест, о которых есть запись в архиве. Чего группа не наблюдала, она не знает. */
  function target(g, doomed) {
    const seen = new Map();
    for (const r of g.archive)
      if (r.topic === 'place' && at.get(r.about)?.climate && r.about !== g.body) seen.set(r.about, r);
    if (doomed) for (const id of [...seen.keys()]) if (sunAt(at.get(id).x)?.id === doomed) seen.delete(id); // туда светит та же гаснущая звезда
    return (
      [...seen.values()]
        .map(r => ({ id: r.about, score: Math.exp(-(((r.value - 290) / 60) ** 2)) }))
        .sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1))[0] ?? null
    );
  }

  /** Погасшее светило: светить нечему, но где оно было, группа помнит, и «света нет» — тоже показание. */
  function dark(g) {
    const last = g.archive.filter(r => r.topic === 'flux' && r.by === g.id).at(-1);
    return last && !sunOf(g) ? { id: last.about, L: 0, d: 1, event: t } : null;
  }
  function options(g, all) {
    const danger = threats(g),
      near = linked(g, all),
      fading = danger.some(d => ['end', 'cold'].includes(d.kind)),
      best = target(g, fading ? sunOf(g)?.id : null),
      out = {},
      know = g.goal === 'know' ? 1.5 : 1,
      far = g.goal === 'spread' ? 1.8 : 1,
      next = Object.keys(TECHS).filter(
        k =>
          !has(g, k) &&
          TECHS[k].needs.every(n => has(g, n)) &&
          (!TECHS[k].proof || g.hypotheses.some(q => q.status === 'confirmed'))
      );
    const hit = danger.find(d => d.kind === 'front'),
      dim = danger.find(d => d.kind !== 'front'),
      harsh = danger.some(d => d.kind === 'climate'),
      gone = dark(g),
      star = gone?.id ?? sunOf(g)?.id,
      mine = g.archive.filter(r => r.topic === 'flux' && r.by === g.id && r.about === star),
      lastOwn = mine[mine.length - 1];
    if (g.shelter < 1 && has(g, 'power') && ((hit && hit.eta < 20 * p.shelterTime) || harsh))
      out.shelter = { use: 90 - (hit ? 0 : 20), cost: 0 };
    if (
      has(g, 'flight') &&
      best &&
      best.score > 0.3 &&
      g.people >= 40 &&
      g.energy >= 15 &&
      (dim || g.goal === 'spread')
    )
      out.migrate = { use: (dim ? 80 : 30) * far * best.score, cost: 12, to: best.id, share: dim ? 0.9 : 0.5 };
    {
      const calls = near.filter(o => has(g, 'radio') || o.body === g.body),
        need = calls.filter(o => unsent(g, o).some(r => r.topic === 'flash'));
      if (need.length && g.energy >= 1) out.warn = { use: 85, cost: 1, to: need.map(o => o.id) };
      const any = calls.filter(o => unsent(g, o).length >= 5);
      if (any.length && g.energy >= 1) out.publish = { use: 12 * know, cost: 1, to: any.map(o => o.id) };
    }
    if (next.length) {
      const k = next[0],
        pick = next.find(z => (hit || dim) && ['power', 'physics', 'flight'].includes(z)) ?? k;
      if (g.energy >= TECHS[pick].cost) out.learn = { use: 25, cost: TECHS[pick].cost, tech: pick };
    }
    if (star && g.energy >= 0.5 && !(gone && lastOwn?.missed && lastOwn.received > t - 10 * p.planStep)) {
      if (lastOwn && !gone && lastOwn.error / Math.max(1e-300, lastOwn.value) > 0.02 && lastOwn.repeats < 4)
        out.repeat = { use: 9 * know, cost: 0.5 };
      out.observe = { use: (10 * know) / (1 + 0.05 * mine.length), cost: 0.5 };
    }
    if (has(g, 'computing') && !g.model && g.energy >= 10) out.model = { use: 14 * know, cost: 10 };
    if (has(g, 'flight') && g.energy >= 8) {
      const o = all.find(
        x =>
          x.id !== g.id &&
          group(x.id) &&
          !near.includes(x) &&
          unsent(g, x).length > 30 &&
          !s.probes.some(q => q.from === g.id && q.target === x.body)
      );
      if (o) out.probe = { use: 11 * know, cost: 5, to: o.body, cargo: 'records' };
    }
    {
      // о нужде на другой планете известно только из её собственных вестей, и устаревшие не в счёт
      const poor = near.find(x =>
        x.body === g.body
          ? x.energy < 2
          : has(g, 'flight') &&
            g.archive.some(r => r.topic === 'need' && r.by === x.id && r.received > t - 2 * p.planStep)
      );
      if (poor && g.energy > 40) out.trade = { use: 16, cost: poor.body === g.body ? 0 : 5, to: poor.id };
    }
    const c = at.get(g.body).climate,
      T = c ? (c.north + c.south) / 2 : 290;
    if (has(g, 'power') && c && Math.abs(T - 290) > 15 && g.energy >= 20 && habitats?.list.some(x => x.body === g.body))
      out.change = { use: Math.min(40, Math.abs(T - 290) / 2), cost: 15, by: T < 290 ? 1 : -1 };
    if (p.nesting === 'on' && has(g, 'computing')) Object.assign(out, inner(g, near, danger, know));
    out.rest = { use: 1, cost: 0 };
    return out;
  }
  /** Вложенные миры: завести один, сберечь его у соседей при угрозе, однажды обратиться к жителям. */
  function inner(g, near, danger, know) {
    const all = ctx.nested?.sims ?? [],
      own = all.find(q => q.host === g.id && q.phase !== 'ended'),
      out = {};
    if (!own) {
      if (g.energy >= 30 && !all.some(q => q.host === g.id) && (ctx.level ?? 0) < (ctx.depth ?? 1))
        out.nest = {
          use: 13 * know,
          cost: 0,
          template: g.energy < 60 ? 'pair' : (ctx.level ?? 0) + 1 < (ctx.depth ?? 1) ? 'thinkers' : 'people',
        };
      return out;
    }
    const safe = near.find(o => has(o, 'computing') && (o.body === g.body || (has(g, 'radio') && has(o, 'radio'))));
    if (
      danger.length &&
      safe &&
      g.energy >= 3 &&
      !ctx.nested.copies.some(c => c.root === own.root && c.holder === safe.id && c.made > t - 10 * p.planStep)
    )
      out.backup = { use: 70, cost: 0, to: safe.id };
    if (!own.sent && g.energy >= 3 && own.world.society?.groups.some(o => o.tech.includes('radio')))
      out.speak = { use: 9 * know, cost: 0 };
    return out;
  }
  function decide(g, list) {
    const all = options(g, list),
      o = g.order;
    if (o && o.deed === 'rest') return { deed: 'rest', cost: 0, ordered: true };
    if (o) {
      if (
        o.deed === 'migrate' &&
        has(g, 'flight') &&
        g.people >= 2 &&
        g.energy >= 12 &&
        at.has(o.args.to ?? all.migrate?.to)
      )
        return {
          deed: 'migrate',
          cost: 12,
          to: o.args.to ?? all.migrate?.to,
          share: o.args.share,
          take: o.args.take,
          ordered: true,
        };
      if (o.deed === 'shelter' && has(g, 'power') && g.shelter < 1) return { deed: 'shelter', cost: 0, ordered: true };
      if (o.deed === 'probe' && has(g, 'flight') && g.energy >= 5 && at.has(o.args.to))
        return { deed: 'probe', cost: 5, to: o.args.to, cargo: o.args.cargo ?? 'records', ordered: true };
      if (
        o.deed === 'learn' &&
        Object.hasOwn(TECHS, String(o.args.tech)) &&
        !has(g, o.args.tech) &&
        TECHS[o.args.tech].needs.every(n => has(g, n)) &&
        g.energy >= TECHS[o.args.tech].cost
      )
        return { deed: 'learn', cost: TECHS[o.args.tech].cost, tech: o.args.tech, ordered: true };
      if (
        o.deed === 'trade' &&
        group(o.args.to) &&
        (has(g, 'flight') || group(o.args.to).body === g.body) &&
        g.energy >= 20
      )
        return {
          deed: 'trade',
          cost: group(o.args.to).body === g.body ? 0 : 5,
          to: o.args.to,
          share: o.args.share,
          ordered: true,
        };
      if (all[o.deed] && !['migrate', 'probe', 'learn', 'shelter', 'trade'].includes(o.deed))
        return { deed: o.deed, ...all[o.deed], ordered: true };
    }
    if (o && INNER.includes(o.deed) && p.nesting === 'on' && has(g, 'computing'))
      return { cost: 0, ordered: true, ...o.args, deed: o.deed };
    if (g.id === ctx.hold) return { deed: 'rest', cost: 0, ordered: true }; // этой группой решает игрок: без просьбы она ждёт
    const k = ORDER.filter(d => all[d]).reduce(
      (a, d) => (all[d].use > all[a].use ? d : a),
      ORDER.find(d => all[d])
    );
    return { deed: k, ...all[k], ordered: false };
  }
  function act(g, a, dt) {
    const spend = x => ({
      ...x,
      energy: x.energy - (a.cost ?? 0),
      last: a.deed,
      order:
        g.id === ctx.hold && ['observe', 'repeat'].includes(a.deed)
          ? x.order
          : a.ordered && !['rest', 'shelter'].includes(a.deed)
            ? null
            : x.order,
      work: null,
    });
    set(g.id, spend);
    const x = at.get(g.body).x,
      cause = [ctx.trace?.[g.id]].filter(Boolean);
    const measure = k => {
      const q = sunOf(g) ?? dark(g);
      if (!q) return null;
      const d = q.d,
        f = q.L / (4 * Math.PI * Math.max(1e-12, d * d)),
        rel = ((has(g, 'optics') ? 0.1 : 1) * p.instrumentNoise) / Math.sqrt(k),
        [z] = normal2({
          seed: ctx.seed,
          system: 'society',
          lineage: g.id,
          kind: 'measure',
          tick: s.counters.step,
          sample: k,
        }),
        limit = 1e-6 * (has(g, 'optics') ? 0.01 : 1);
      return record(s, g, {
        topic: 'flux',
        about: q.id,
        value: f < limit ? 0 : Math.max(0, f * d * d * (1 + z * rel)),
        error: f * d * d * Math.max(rel, 1e-4),
        limit,
        missed: f < limit,
        unit: 'L☉/4π',
        event: q.event,
        span: p.planStep,
        received: t,
        repeats: k,
        ...device(g),
      });
    };
    switch (a.deed) {
      case 'observe':
      case 'repeat': {
        const own = g.archive.filter(r => r.topic === 'flux' && r.by === g.id),
          k = a.deed === 'repeat' ? Math.min(4, (own[own.length - 1]?.repeats ?? 1) + 3) : 1,
          r = measure(k);
        if (r) {
          set(g.id, y => append(y, r));
          emit('group.observed', [g.id], {
            name: g.name,
            record: r.id,
            value: r.value,
            error: r.error,
            repeats: k,
            missed: r.missed,
          });
          digest(g.id, t);
          foresee(g.id);
        }
        if (p.orbitSurvey === 'on' && has(g, 'optics')) {
          const q = sunOf(g),
            sun = q && at.get(q.id),
            el = sun && elements(sun, at.get(g.body), p.G);
          if (el?.bound) {
            const rel = device(g).noise,
              [z] = normal2({ seed: ctx.seed, system: 'society', lineage: g.id, kind: 'orbit', tick: s.counters.step }),
              w = record(s, g, {
                topic: 'orbit',
                about: q.id,
                value: el.semiMajor * (1 + z * rel),
                error: el.semiMajor * rel,
                unit: 'L',
                event: t,
                span: p.planStep,
                received: t,
                ...device(g),
              });
            set(g.id, y => append(y, w));
          }
        }
        // с оптикой по очереди осматриваются соседние планеты: без таких записей переселяться некуда
        if (has(g, 'optics')) {
          const other = bodies.filter(b => b.climate && b.id !== g.body),
            b = other[s.counters.step % Math.max(1, other.length)];
          const seen = b && view(b.id, x);
          if (seen) {
            const T = seen.L,
              err = 50 * p.instrumentNoise,
              [z] = normal2({ seed: ctx.seed, system: 'society', lineage: g.id, kind: 'place', tick: s.counters.step }),
              q = record(s, g, {
                topic: 'place',
                about: b.id,
                value: Math.max(0, T + z * err),
                error: err,
                unit: 'K',
                event: seen.event,
                span: p.planStep,
                received: t,
              });
            set(g.id, y => append(y, q));
          }
        }
        break;
      }
      case 'learn':
        set(g.id, y => ({ ...y, tech: [...y.tech, a.tech] }));
        emit('tech.gained', [g.id], { name: g.name, tech: a.tech });
        break;
      case 'shelter': {
        const now = Math.min(1, g.shelter + dt / p.shelterTime);
        set(g.id, y => ({ ...y, shelter: now, work: 'shelter' }));
        if (now >= 1) {
          set(g.id, y => ({ ...y, order: y.order?.deed === 'shelter' ? null : y.order }));
          emit('group.sheltered', [g.id], { name: g.name, ordered: a.ordered }, { causes: cause });
        }
        break;
      }
      case 'warn':
      case 'publish':
        for (const id of a.to) {
          const o = group(id);
          if (o) post(group(g.id), o, a.deed === 'warn');
        }
        break;
      case 'model':
        set(g.id, y => ({ ...y, model: 1, hypotheses: y.hypotheses.map(q => ({ ...q, error: q.error / 2 })) }));
        emit('group.modelled', [g.id], { name: g.name, claims: g.hypotheses.length });
        break;
      case 'migrate': {
        const by = a.take && group(a.take);
        if (by && by.body === g.body && by.id !== g.id) {
          ferry(by, at.get(a.to), a.share ?? 1);
          break;
        }
        const n = Math.max(1, Math.min(g.people, Math.round(g.people * (a.share ?? 0.5)))),
          left = g.people - n,
          b = at.get(a.to);
        launch(group(g.id), b, {
          kind: 'people',
          people: n,
          energy: Math.min(g.energy - a.cost, 20) * (left ? 0.5 : 1),
          tech: g.tech,
          records: g.archive,
          name: `${g.name.replace(/ на .*$/, '')} на ${b.name}`.slice(0, 120),
          goal: g.goal === 'spread' ? 'spread' : 'survive',
          line: null,
          join: null,
        });
        set(g.id, y => ({ ...y, people: left, energy: y.energy * (left ? 0.5 : 0) }));
        if (!left) perish(group(g.id), 'переселились все');
        break;
      }
      case 'probe':
      case 'trade': {
        const b = at.get(a.deed === 'trade' ? group(a.to)?.body : a.to);
        if (!b) break;
        if (a.deed === 'trade') {
          const gift = a.share ? group(g.id).energy * a.share : 15,
            o = group(a.to);
          if (o.body === g.body) {
            set(g.id, y => ({ ...y, energy: y.energy - gift }));
            set(o.id, y => ({ ...y, energy: y.energy + gift }));
            emit('group.shared', [g.id, o.id], { name: g.name, toName: o.name, energy: gift });
            break;
          }
          launch(group(g.id), b, { kind: 'energy', energy: gift });
          set(g.id, y => ({ ...y, energy: y.energy - gift }));
          break;
        }
        if (a.cargo === 'life') {
          const hab = habitats?.list.find(q => q.body === g.body),
            l = hab?.lines.reduce(
              (m, q) => (!m || q.n.reduce((u, v) => u + v) > m.n.reduce((u, v) => u + v) ? q : m),
              null
            ),
            i = l ? l.n.indexOf(Math.max(...l.n)) : -1,
            n = l ? Math.min(20, l.n[i]) : 0;
          if (!n) break;
          const traits = Object.fromEntries(
            Object.entries(l).filter(
              ([k]) => !['id', 'parent', 'root', 'origin', 'born', 'gen', 'births', 'balance', 'n', 'rest'].includes(k)
            )
          );
          habitats = {
            ...habitats,
            list: habitats.list.map(q =>
              q !== hab
                ? q
                : {
                    ...q,
                    lines: q.lines.map(y => (y === l ? { ...y, n: y.n.map((v, j) => (j === i ? v - n : v)) } : y)),
                  }
            ),
          };
          launch(group(g.id), b, { kind: 'life', n, traits, parent: l.id, root: l.root });
          break;
        }
        launch(group(g.id), b, { kind: 'records', records: g.archive.slice(-100) });
        const o = s.groups.find(q => q.body === b.id);
        if (o)
          set(g.id, y => ({
            ...y,
            sent: { ...y.sent, [o.id]: y.archive.map(r => r.id).slice(-SOCIETY_LIMITS.archive) },
          }));
        break;
      }
      case 'nest':
      case 'backup':
      case 'speak':
      case 'revive':
        asks.push({ group: g.id, name: g.name, ...a });
        break;
      case 'change': {
        const step = a.by * 0.01;
        habitats = {
          ...habitats,
          list: habitats.list.map(q =>
            q.body === g.body ? { ...q, made: Math.max(-0.5, Math.min(0.5, q.made + step)) } : q
          ),
        };
        emit('group.changed', [g.id, g.body], { name: g.name, by: step });
        break;
      }
      default:
    }
  }
  /** Кто умеет летать, может вывезти соседей: люди, запас и архив — их собственные. */
  function ferry(by, b, share) {
    const n = Math.max(1, Math.min(by.people, Math.round(by.people * share))),
      left = by.people - n;
    launch(by, b, {
      kind: 'people',
      people: n,
      energy: (by.energy * n) / by.people,
      tech: by.tech,
      records: by.archive,
      name: `${by.name.replace(/ на .*$/, '')} на ${b.name}`.slice(0, 120),
      goal: by.goal,
      line: null,
      join: null,
    });
    set(by.id, y => ({ ...y, people: left, energy: (y.energy * left) / by.people }));
    if (!left) perish(group(by.id), 'переселились все');
  }
  /** Оценка конца звезды: нужна физика и собственные измерения; погрешность уменьшается с их числом и моделью. */
  function foresee(id) {
    const g = group(id),
      q = g && sunOf(g);
    if (q?.end == null || !has(g, 'physics') || p.evolution !== 'on') return;
    const n = g.archive.filter(r => r.topic === 'flux' && r.about === q.id).length;
    if (n < 5 || g.archive.some(r => r.topic === 'end' && r.about === q.id && r.n >= n - 10)) return;
    const left = Math.max(0, q.end - t),
      rel = 0.3 / Math.sqrt(n) / (g.model ? 2 : 1),
      [z] = normal2({ seed: ctx.seed, system: 'society', lineage: g.id, kind: 'end', tick: s.counters.step }),
      r = record(s, g, {
        topic: 'end',
        about: q.id,
        value: t + Math.max(0, left * (1 + z * rel)),
        error: left * rel,
        unit: 'время',
        event: t,
        span: 0,
        received: t,
        n,
      });
    set(id, y => append(y, r));
    emit('group.foresaw', [id], { name: g.name, record: r.id, end: r.value, error: r.error });
  }
  function post(g, o, warning) {
    if (s.messages.length >= SOCIETY_LIMITS.messages) return;
    const list = unsent(g, o).slice(-60),
      claims = g.hypotheses
        .filter(q => q.status === 'confirmed')
        .map(q => ({
          id: `${g.id}-${q.about}-${q.claim}`,
          by: g.id,
          topic: 'claim',
          about: q.about,
          text: q.claim,
          value: q.slope,
          error: q.error,
          unit: '1/время',
          event: q.made,
          span: 0,
          received: t,
          via: 'own',
          from: null,
          limit: 0,
          missed: false,
          repeats: 1,
        }));
    if (!list.length) return;
    if (g.energy < 2)
      claims.push({
        id: `${g.id}-need-${s.counters.step}`,
        by: g.id,
        topic: 'need',
        about: g.id,
        value: g.energy,
        error: 0,
        unit: 'энергия',
        event: t,
        span: 0,
        received: t,
        via: 'own',
        from: null,
        limit: 0,
        missed: false,
        repeats: 1,
      });
    s.counters.message++;
    const m = {
      id: nid('m', s.counters.message),
      from: g.id,
      fromName: g.name,
      to: o.id,
      x: at.get(g.body).x,
      t,
      speed: p.c,
      near: g.body === o.body,
      records: [...list, ...claims],
      event: null,
    };
    s.messages = [...s.messages, m];
    set(g.id, y => ({
      ...y,
      sent: { ...y.sent, [o.id]: [...(y.sent[o.id] ?? []), ...list.map(r => r.id)].slice(-SOCIETY_LIMITS.archive) },
    }));
    emit(
      'message.sent',
      [g.id],
      {
        message: m.id,
        name: g.name,
        to: o.id,
        toName: o.name,
        records: list.length,
        warning,
        distance: norm(sub(at.get(o.body).x, m.x)),
      },
      {
        mark: ['messages', m.id],
        causes: list
          .filter(r => r.topic === 'flash')
          .map(r => r.about)
          .slice(0, 1),
      }
    );
  }
  function launch(g, b, cargo) {
    if (s.probes.length >= SOCIETY_LIMITS.probes) return;
    s.counters.probe++;
    const q = {
      id: nid('q', s.counters.probe),
      from: g.id,
      target: b.id,
      x: at.get(g.body).x,
      t,
      cargo,
      event: null,
      range: p.probeRange,
    };
    s.probes = [...s.probes, q];
    emit(
      'probe.sent',
      [g.id, b.id],
      {
        probe: q.id,
        name: g.name,
        bodyName: b.name,
        cargo: cargo.kind,
        distance: norm(sub(b.x, q.x)),
        ...(cargo.people ? { people: cargo.people } : {}),
        ...(cargo.records ? { records: cargo.records.length } : {}),
      },
      { mark: ['probes', q.id] }
    );
  }
  // что и когда излучали звёзды и планеты: прошлое хранится, пока его свет ещё может куда-то дойти
  if (s.groups.length) track(s.acc >= p.planStep - 1e-9);
  // стратегический шаг: все группы решают по общему снимку
  if (s.acc >= p.planStep - 1e-9) {
    const dt = s.acc;
    s.acc = 0;
    s.counters.step++;
    const before = s.groups;
    for (const g0 of before) if (!away.has(g0.body)) live(g0, dt);
    for (const g0 of before) {
      const g = group(g0.id);
      if (g && !away.has(g.body)) act(g, decide(g, before), dt);
    }
  }
  {
    if (!s.ended && s.counters.group > 0 && !s.groups.length && !s.probes.some(q => q.cargo.kind === 'people')) {
      s.ended = true;
      const live_ = (habitats?.list ?? []).reduce((a, x) => a + population(x), 0);
      emit('society.ended', [], { groups: s.counters.group, life: live_ }, { because: lostNow });
    }
  }
  return { society: s, events, habitats, asks };
}
/** Доля такта, на которой фронт скорости c, вышедший из x в момент t, догнал точку; −1 — прошёл раньше, null — ещё впереди. */
export function front(q, from, to, t0, h) {
  const u0 = Math.max(0, Math.min(1, (q.t - t0) / h));
  if (q.t > t0 + h) return null;
  const start = addScaled(from, sub(to, from), u0),
    R = Math.max(0, (t0 - q.t) * q.c),
    d = norm(sub(start, q.x));
  if (d < R - 1e-9 * (R + 1)) return -1;
  const u = arrival({ x: q.x, t: q.t }, start, to, Math.max(t0, q.t), h * (1 - u0), q.c);
  return u === null ? null : u0 + u * (1 - u0);
}

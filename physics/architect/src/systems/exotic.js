// Расчёт форм на других носителях: порядок, запас, связность, деление и гибель. На движение тел форма не действует.
import { add, norm, scale, sub } from '../core/vec.js';
import { FORMS, FORM_LIMITS, FORM_RULES } from '../laws/forms.js';
import { COEFFICIENTS } from '../laws/coefficients.js';
import { luminosity } from '../laws/stellar.js';
import { diag } from '../laws/params.js';

const { sun: SUN, gain: GAIN, dead: DEAD } = COEFFICIENTS.forms;
export const makeExotic = () => ({ rules: FORM_RULES, counters: { form: 0 }, list: [] });
const fid = n => 'x' + String(n).padStart(4, '0');

/** Температура среды для плазмы; null — тело не подходит. */
export function heatOf(b, p) {
  if (b.cloud) return b.cloud.temperature;
  if (b.kind !== 'star') return null;
  const main = 5772 * Math.sqrt(b.m),
    size = p.evolution === 'on' && p.starRadius > 0 ? b.r / p.starRadius : null;
  return size > 0 ? 5772 * (luminosity(b, p) / (size * size)) ** 0.25 : main;
}
const fit = (kind, b, p) => (kind === 'plasma' ? heatOf(b, p) !== null : !b.cloud && !b.galaxy && !b.halo);
/** Самый большой связный кусок сети; при равенстве — тот, где младший ID. */
function core(nodes, links) {
  const left = new Set(nodes),
    near = new Map(nodes.map(id => [id, []]));
  for (const [a, b] of links) {
    near.get(a).push(b);
    near.get(b).push(a);
  }
  let best = [];
  for (const id of nodes) {
    if (!left.has(id)) continue;
    const part = [id];
    left.delete(id);
    for (let i = 0; i < part.length; i++) for (const o of near.get(part[i])) if (left.delete(o)) part.push(o);
    if (part.length > best.length) best = part;
  }
  return best.sort();
}
/** Самый длинный из кратчайших путей по связям. */
function across(nodes, links, at) {
  const d = new Map(nodes.map(a => [a, new Map(nodes.map(b => [b, a === b ? 0 : Infinity]))]));
  for (const [a, b] of links) {
    const l = norm(sub(at.get(a).x, at.get(b).x));
    d.get(a).set(b, l);
    d.get(b).set(a, l);
  }
  for (const k of nodes)
    for (const a of nodes)
      for (const b of nodes) {
        const l = d.get(a).get(k) + d.get(k).get(b);
        if (l < d.get(a).get(b)) d.get(a).set(b, l);
      }
  return Math.max(0, ...nodes.flatMap(a => nodes.map(b => d.get(a).get(b)).filter(Number.isFinite)));
}
const middle = list =>
  scale(
    list.reduce((s, b) => add(s, b.x), [0, 0, 0]),
    1 / list.length
  );
const radius = list => {
  const c = middle(list);
  return Math.max(...list.map(b => norm(sub(b.x, c))));
};

/** Что форма представляет собой сейчас: устойчива ли, сколько получает, сколько длится обмен. */
export function state(f, at, lights, p) {
  const info = FORMS[f.kind],
    bodies = f.nodes.map(id => at.get(id));
  const light = b =>
    Math.min(
      1,
      lights.reduce(
        (s, q) => (q.b.id === b.id ? s : s + q.L / (4 * Math.PI * Math.max(1e-12, norm(sub(q.b.x, b.x)) ** 2))),
        0
      ) / SUN
    );
  if (f.kind === 'plasma') {
    const T = heatOf(bodies[0], p);
    return {
      stable: T >= info.cold && T <= info.hot,
      income: GAIN * Math.min(2, T / 5772),
      sync: 0,
      why: T < info.cold ? 'среда остыла' : 'среда слишком горяча',
    };
  }
  const income = GAIN * bodies.reduce((s, b) => s + light(b), 0);
  if (f.kind === 'network')
    return {
      stable: true,
      income,
      sync:
        across(
          f.nodes,
          f.links.filter(([a, b]) => norm(sub(at.get(a).x, at.get(b).x)) <= p.networkReach),
          at
        ) / p.c,
      why: '',
    };
  const sync = (2 * radius(bodies)) / p.c;
  return { stable: sync <= p.swarmMemory, income, sync, why: 'рой не успевает обменяться состоянием' };
}

/** @returns {{exotic, events}} */
export function runExotic(x0, { p, h, t, bodies, lights, heirs }) {
  const at = new Map(bodies.map(b => [b.id, b])),
    events = [],
    counters = { ...x0.counters },
    next = [],
    born = [],
    last = id => {
      let q = id;
      while (heirs.has(q)) q = heirs.get(q);
      return q;
    };
  const emit = (kind, f, facts, who = []) =>
    events.push({
      kind,
      participants: [f.id, ...who],
      ruleId: 'form.step',
      facts: { name: f.name, form: f.kind, ...facts },
    });
  const now = id => (at.has(id) ? id : last(id)),
    used = new Map();
  for (const f of x0.list) for (const id of f.nodes) used.set(now(id), (used.get(now(id)) ?? 0) + 1);
  for (const f0 of x0.list) {
    const info = FORMS[f0.kind],
      die = why => emit('form.lost', f0, { why, age: t - f0.born, nodes: f0.nodes.length }, f0.nodes.slice(0, 1));
    let nodes = [...new Set(f0.nodes.map(now))].filter(id => at.has(id) && fit(f0.kind, at.get(id), p)).sort(),
      links = f0.links
        .map(([a, b]) => [last(a), last(b)].sort())
        .filter(
          ([a, b], i, all) =>
            a !== b && nodes.includes(a) && nodes.includes(b) && all.findIndex(q => q.join() === `${a},${b}`) === i
        );
    if (f0.kind === 'network')
      nodes = core(
        nodes,
        links.filter(([a, b]) => norm(sub(at.get(a).x, at.get(b).x)) <= p.networkReach)
      );
    if (nodes.length < info.min) {
      die(nodes.length ? 'носителей осталось слишком мало' : 'носитель исчез');
      continue;
    }
    if (nodes.length < f0.nodes.length) {
      links = links.filter(([a, b]) => nodes.includes(a) && nodes.includes(b));
      emit('form.shrunk', f0, { before: f0.nodes.length, after: nodes.length });
    }
    let f = { ...f0, nodes, links, charge: (f0.charge * nodes.length) / f0.nodes.length };
    const s = state(f, at, lights, p),
      spend = p.exoticUpkeep * nodes.length,
      cap = Math.max(f.charge, 2 * p.exoticCopy * nodes.length),
      charge = Math.max(0, Math.min(cap, f.charge + (s.income - spend) * h)),
      stable = s.stable && charge > 0,
      goal = stable ? 1 : 0;
    f = { ...f, charge, sync: s.sync, stable, order: goal + (f.order - goal) * Math.exp(-h / p.exoticTime) };
    if (stable !== f0.stable)
      emit(stable ? 'form.settled' : 'form.strained', f, {
        why: stable ? 'условия снова подходят' : charge > 0 ? s.why : 'запас исчерпан',
        order: f.order,
      });
    if (!stable && f.order < DEAD) {
      die(charge > 0 ? s.why : 'запас исчерпан');
      continue;
    }
    const twin =
      stable &&
      f.order >= 0.9 &&
      f.charge >= p.exoticCopy * nodes.length &&
      x0.list.length + born.length < FORM_LIMITS.forms
        ? spawn(f)
        : null;
    if (twin) {
      const id = fid(++counters.form),
        child = {
          ...f,
          ...twin.child,
          id,
          name: `${info.label} ${counters.form}`,
          parent: f.id,
          born: t,
          charge: f.charge / 2,
          order: f.order / 2,
        };
      f = { ...f, ...twin.self, charge: f.charge / 2, order: f.order / 2 };
      for (const q of child.nodes) used.set(q, (used.get(q) ?? 0) + 1);
      born.push(child);
      emit('form.copied', f, { child: id, nodes: child.nodes.length, charge: child.charge }, [id]);
    }
    next.push(f);
  }
  return { exotic: { ...x0, counters, list: [...next, ...born] }, events };

  function spawn(f) {
    if (f.kind === 'plasma') return (used.get(f.nodes[0]) ?? 0) < FORMS.plasma.perBody ? { child: {}, self: {} } : null;
    if (f.kind === 'swarm') {
      if (f.nodes.length < 2 * FORMS.swarm.min) return null;
      const all = f.nodes.map(id => at.get(id)),
        span = [0, 1, 2].map(i => Math.max(...all.map(b => b.x[i])) - Math.min(...all.map(b => b.x[i]))),
        axis = span.indexOf(Math.max(...span)),
        by = [...all].sort((a, b) => a.x[axis] - b.x[axis] || (a.id < b.id ? -1 : 1)).map(b => b.id),
        half = by.length >> 1;
      return { self: { nodes: by.slice(0, half).sort() }, child: { nodes: by.slice(half).sort() } };
    }
    // сеть переписывает себя на свободные тела: от ближайшего к ней и дальше по дальности связи
    const free = bodies.filter(b => !used.has(b.id) && fit('network', b, p)),
      got = [],
      links = [];
    while (got.length < f.nodes.length) {
      const edge = got.length ? got : f.nodes.map(id => at.get(id));
      let best = null,
        from = null,
        d = p.networkReach;
      for (const b of free)
        if (!got.includes(b))
          for (const a of edge) {
            const l = norm(sub(a.x, b.x));
            if (l < d) {
              d = l;
              best = b;
              from = a;
            }
          }
      if (!best) break;
      if (got.length) links.push([from.id, best.id].sort());
      got.push(best);
    }
    return got.length < FORMS.network.min ? null : { self: {}, child: { nodes: got.map(b => b.id).sort(), links } };
  }
}

const no = (code, path, m, fix) => ({ ds: [diag(code, `payload.${path}`, m, fix)] }),
  num = (x, lo, hi) => Number.isFinite(x) && x >= lo && x <= hi;
export const EXOTIC_COMMANDS = {
  /** {kind, nodes, links, name, charge, order}. Для сети без links узлы соединяются цепочкой по порядку. */
  'form.add'(w, q, t) {
    if (w.params.exotic !== 'on')
      return no('form.off', '', 'Другие носители выключены.', 'Включите параметр «Другие носители».');
    const x = w.exotic ?? makeExotic(),
      info = Object.hasOwn(FORMS, String(q?.kind)) ? FORMS[q.kind] : null;
    if (!info)
      return no(
        'form.kind',
        'kind',
        `У формы «${q?.kind}» нет правил: её можно только нарисовать.`,
        `С правилами: ${Object.keys(FORMS).join(', ')}.`
      );
    if (x.list.length >= FORM_LIMITS.forms) return no('form.limit', '', `Форм не больше ${FORM_LIMITS.forms}.`);
    const nodes = Array.isArray(q.nodes) ? [...q.nodes].sort() : [];
    if (nodes.length < info.min || nodes.length > info.max || new Set(nodes).size !== nodes.length)
      return no('form.nodes', 'nodes', `«${info.label}»: нужно тел от ${info.min} до ${info.max}, без повторов.`);
    for (const id of nodes) {
      const b = w.entities.find(y => y.id === id);
      if (!b) return no('body.missing', 'nodes', `Тела «${id}» нет в мире.`);
      if (!fit(q.kind, b, w.params))
        return no('form.carrier', 'nodes', `«${b.name}» не может быть носителем.`, info.carrier);
    }
    if (q.kind === 'plasma' && x.list.filter(f => f.nodes.includes(nodes[0])).length >= info.perBody)
      return no('form.limit', 'nodes', `В одном теле узлов не больше ${info.perBody}.`);
    const links = q.kind === 'network' ? (q.links ?? q.nodes.slice(1).map((b, i) => [q.nodes[i], b])) : [];
    if (q.links !== undefined && q.kind !== 'network') return no('form.links', 'links', 'Связи бывают только у сети.');
    if (
      !Array.isArray(links) ||
      links.length > 256 ||
      !links.every(l => Array.isArray(l) && l.length === 2 && l[0] !== l[1] && l.every(id => nodes.includes(id)))
    )
      return no('form.links', 'links', 'Связь — пара разных узлов этой сети.');
    const own = [...new Set(links.map(l => [...l].sort().join()))].sort().map(l => l.split(','));
    if (q.kind === 'network' && core(nodes, own).length !== nodes.length)
      return no('form.links', 'links', 'Сеть должна быть связной.');
    if (q.charge !== undefined && !num(q.charge, 0, 1e9))
      return no('form.charge', 'charge', 'Запас — неотрицательное число.');
    if (q.order !== undefined && !num(q.order, 0.05, 1)) return no('form.order', 'order', 'Порядок — от 0,05 до 1.');
    if (q.name !== undefined && (typeof q.name !== 'string' || !q.name.trim() || q.name.length > 120))
      return no('form.name', 'name', 'Имя — строка до 120 знаков.');
    const k = x.counters.form + 1,
      f = {
        id: fid(k),
        kind: q.kind,
        name: q.name ?? `${info.label} ${k}`,
        nodes,
        links: own,
        charge: q.charge ?? nodes.length,
        order: q.order ?? 0.5,
        stable: true,
        sync: 0,
        parent: null,
        born: t,
      };
    return {
      w: { ...w, exotic: { ...x, counters: { form: k }, list: [...x.list, f] } },
      kind: 'form.added',
      who: [f.id, ...nodes.slice(0, 1)],
      facts: { name: f.name, form: f.kind, nodes: nodes.length },
      touched: [],
    };
  },
  'form.remove'(w, q) {
    const f = w.exotic?.list.find(y => y.id === q?.id);
    return f
      ? {
          w: { ...w, exotic: { ...w.exotic, list: w.exotic.list.filter(y => y !== f) } },
          kind: 'form.removed',
          who: [f.id],
          facts: { name: f.name, form: f.kind },
          touched: [],
        }
      : no('form.missing', 'id', `Формы «${q?.id}» нет.`);
  },
  /** Провести или разорвать одну связь сети. */
  'form.link'(w, q) {
    const f = w.exotic?.list.find(y => y.id === q?.id);
    if (!f || f.kind !== 'network') return no('form.missing', 'id', 'Связи есть только у сети.');
    const l = [q.a, q.b];
    if (q.a === q.b || !l.every(id => f.nodes.includes(id)))
      return no('form.links', 'a', 'Связь — пара разных узлов этой сети.');
    l.sort();
    const on = q.on !== false,
      have = f.links.some(z => z.join() === l.join());
    if (on === have) return no('form.same', 'on', on ? 'Связь уже есть.' : 'Связи нет.');
    const links = on
      ? [...f.links, l].sort((a, b) => (a.join() < b.join() ? -1 : 1))
      : f.links.filter(z => z.join() !== l.join());
    return {
      w: { ...w, exotic: { ...w.exotic, list: w.exotic.list.map(y => (y === f ? { ...f, links } : y)) } },
      kind: on ? 'form.linked' : 'form.cut',
      who: [f.id, ...l],
      facts: { name: f.name, form: f.kind },
      touched: [],
    };
  },
};
export const canonExotic = x => ({ ...x, list: x.list.map(({ name, ...f }) => f) });
const KEYS = ['id', 'kind', 'name', 'nodes', 'links', 'charge', 'order', 'stable', 'sync', 'parent', 'born'];
export function validExotic(x, w) {
  const id = v => typeof v === 'string' && /^x\d{4,}$/.test(v) && Number(v.slice(1)) <= x.counters.form;
  return (
    !!x &&
    Object.keys(x).sort().join() === 'counters,list,rules' &&
    JSON.stringify(x.rules) === JSON.stringify(FORM_RULES) &&
    Number.isSafeInteger(x.counters?.form) &&
    x.counters.form >= 0 &&
    Object.keys(x.counters).length === 1 &&
    Array.isArray(x.list) &&
    x.list.length <= FORM_LIMITS.forms &&
    new Set(x.list.map(f => f?.id)).size === x.list.length &&
    x.list.every(
      f =>
        f &&
        Object.keys(f).length === KEYS.length &&
        KEYS.every(k => Object.hasOwn(f, k)) &&
        id(f.id) &&
        Object.hasOwn(FORMS, String(f.kind)) &&
        typeof f.name === 'string' &&
        f.name.length <= 120 &&
        Array.isArray(f.nodes) &&
        f.nodes.length >= FORMS[f.kind].min &&
        f.nodes.length <= FORMS[f.kind].max &&
        new Set(f.nodes).size === f.nodes.length &&
        f.nodes.every(v => /^b\d{4,}$/.test(v) && Number(v.slice(1)) <= w.counters.body) &&
        Array.isArray(f.links) &&
        f.links.length <= 256 &&
        f.links.every(l => Array.isArray(l) && l.length === 2 && l[0] < l[1] && l.every(v => f.nodes.includes(v))) &&
        num(f.charge, 0, 1e15) &&
        num(f.order, 0, 1) &&
        typeof f.stable === 'boolean' &&
        num(f.sync, 0, 1e15) &&
        (f.parent === null || id(f.parent)) &&
        num(f.born, 0, 1e15)
    )
  );
}

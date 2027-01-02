// Команды над обществами и проверка их состояния из файла.
import { NEST_KINDS } from './society.js';
import { diag } from '../laws/params.js';
import { checkTraits } from './life.js';
import { TECHS, techClosed } from '../laws/techs.js';
import {
  CLAIMS,
  DEEDS,
  GOALS,
  INNER,
  SOCIETY_LIMITS,
  SOCIETY_RULES,
  makeGroup,
  makeSociety,
  recall,
} from './society.js';

const no = (code, path, m, fix) => ({ ds: [diag(code, `payload.${path}`, m, fix)] }),
  put = (w, society, kind, who, facts, touched = []) => ({ w: { ...w, society }, kind, who, facts, touched });
/** Цена буксира — как у пуска зонда. */
const CATCH = 5;
export const SOCIETY_COMMANDS = {
  'group.add'(w, q, t) {
    const s = w.society ?? makeSociety(),
      b = w.entities.find(x => x.id === q?.body);
    if (!b || !b.climate) return no('group.body', 'body', 'Группе нужна планета или спутник.');
    if (w.params.society !== 'on') return no('society.off', '', 'Общества выключены.', 'Включите параметр «Общества».');
    if (q.line !== undefined && !w.life?.list.some(h => h.body === q.body && h.lines.some(l => l.id === q.line)))
      return no('group.line', 'line', 'Такой линии на этой планете нет.');
    if (s.groups.length >= SOCIETY_LIMITS.groups)
      return no('group.limit', '', `Групп не больше ${SOCIETY_LIMITS.groups}.`);
    const int = (x, hi) => Number.isSafeInteger(x) && x >= 1 && x <= hi;
    if (q.people !== undefined && !int(q.people, 1e9))
      return no('group.people', 'people', 'Численность — целое число от 1.');
    if (q.energy !== undefined && !(Number.isFinite(q.energy) && q.energy >= 0 && q.energy <= 1e9))
      return no('group.energy', 'energy', 'Запас энергии — неотрицательное число.');
    if (q.goal !== undefined && !Object.hasOwn(GOALS, String(q.goal)))
      return no('group.goal', 'goal', `Цель: ${Object.keys(GOALS).join(', ')}.`);
    if (
      q.tech !== undefined &&
      !(Array.isArray(q.tech) && techClosed(q.tech) && new Set(q.tech).size === q.tech.length)
    )
      return no(
        'group.tech',
        'tech',
        'У одного из умений нет предпосылки.',
        'Добавьте предпосылки: например, радиосвязи нужны письменность и энергетика.'
      );
    if (q.name !== undefined && (typeof q.name !== 'string' || !q.name.trim() || q.name.length > 120))
      return no('group.name', 'name', 'Имя — строка до 120 знаков.');
    const odd = Object.keys(q).find(k => !['body', 'name', 'people', 'energy', 'goal', 'tech', 'line'].includes(k));
    if (odd) return no('group.field', odd, `Поля «${odd}» здесь не бывает.`);
    const g = makeGroup(s, q, t);
    return put(
      w,
      { ...s, ended: false, counters: { ...s.counters, group: s.counters.group + 1 }, groups: [...s.groups, g] },
      'group.added',
      [g.id, g.body],
      { group: g.id, name: g.name, people: g.people, by: 'author' },
      [g.id]
    );
  },
  'group.link'(w, q) {
    const s = w.society,
      [a, b] = [q?.a, q?.b].map(id => s?.groups.find(g => g.id === id));
    if (!a || !b || a === b) return no('group.pair', 'a', 'Связь соединяет две разные группы.');
    const old = s.links.some(x => x.a === (a.id < b.id ? a.id : b.id) && x.b === (a.id < b.id ? b.id : a.id)),
      on = q.on !== false;
    if (old === on) return no('group.same', 'on', on ? 'Канал уже есть.' : 'Канала нет.');
    const [x, y] = a.id < b.id ? [a.id, b.id] : [b.id, a.id];
    return put(
      w,
      { ...s, links: on ? [...s.links, { a: x, b: y }] : s.links.filter(z => z.a !== x || z.b !== y) },
      on ? 'group.linked' : 'group.unlinked',
      [x, y],
      { names: [a.name, b.name] }
    );
  },
  /** Просьба игрока: группа выполнит её на ближайшем шаге, если может; rest — ничего не делать, пока просьбу не снимут. */
  'group.order'(w, q) {
    const s = w.society,
      g = s?.groups.find(x => x.id === q?.id);
    if (!g) return no('group.missing', 'id', `Группы «${q?.id}» нет.`);
    if (q.deed !== null && !Object.hasOwn(DEEDS, String(q.deed)))
      return no('group.deed', 'deed', 'Такого действия нет.');
    const a = q.args ?? {};
    if (
      typeof a !== 'object' ||
      Array.isArray(a) ||
      Object.keys(a).some(k => !['to', 'share', 'tech', 'cargo', 'take', 'template', 'text'].includes(k))
    )
      return no('group.args', 'args', 'Неизвестные уточнения.');
    for (const k of ['to', 'take'])
      if (a[k] !== undefined && typeof a[k] !== 'string') return no('group.args', `args.${k}`, 'Нужен ID.');
    if (a.tech !== undefined && !Object.hasOwn(TECHS, String(a.tech)))
      return no('group.tech', 'args.tech', 'Такого умения нет.');
    if (q.deed === 'trade') {
      const o = s.groups.find(x => x.id === a.to);
      if (!o || o === g) return no('group.cannot', 'args.to', 'Поделиться можно с другой группой.');
      if (o.body !== g.body && !g.tech.includes('flight'))
        return no('group.cannot', 'args.to', `«${g.name}» не умеет летать: запас не доставить.`);
    }
    if (['migrate', 'probe'].includes(q.deed)) {
      if (!g.tech.includes('flight'))
        return no(
          'group.cannot',
          'deed',
          `«${g.name}» не умеет летать.`,
          'Сначала нужны энергетика, оптика, физика звёзд и полёты.'
        );
      const b = w.entities.find(x => x.id === a.to);
      if (!b?.climate || b.id === g.body) return no('group.target', 'args.to', 'Цель — другая планета или спутник.');
    }
    if (
      a.take !== undefined &&
      (q.deed !== 'migrate' || a.take === g.id || s.groups.find(x => x.id === a.take)?.body !== g.body)
    )
      return no('group.take', 'args.take', 'Вывезти можно только группу с той же планеты.');
    if (a.share !== undefined && !(Number.isFinite(a.share) && a.share > 0 && a.share <= 1))
      return no('group.share', 'args.share', 'Доля — от 0 до 1.');
    if (a.cargo !== undefined && !['records', 'life'].includes(a.cargo))
      return no('group.cargo', 'args.cargo', 'Груз: records или life.');
    if (q.deed === 'learn' && !Object.hasOwn(TECHS, String(a.tech)))
      return no('group.tech', 'args.tech', 'Такого умения нет.');
    if (INNER.includes(q.deed)) {
      if (w.params.nesting !== 'on')
        return no('nest.off', 'deed', 'Вложенные миры выключены.', 'Включите параметр «Вложенные миры».');
      if (!g.tech.includes('computing'))
        return no('group.cannot', 'deed', `«${g.name}» не умеет вычислять.`, 'Нужно умение «Вычисления».');
    }
    if (a.template !== undefined && !NEST_KINDS.includes(a.template))
      return no('group.args', 'args.template', 'Такого готового мира нет.');
    if (a.text !== undefined && !(typeof a.text === 'string' && a.text.trim() && a.text.length <= 200))
      return no('group.args', 'args.text', 'Сообщение — строка до 200 знаков.');
    if (q.deed === 'shelter' && !g.tech.includes('power'))
      return no('group.cannot', 'deed', `«${g.name}» не может строить укрытие без энергетики.`);
    return put(
      w,
      {
        ...s,
        groups: s.groups.map(x => (x === g ? { ...g, order: q.deed === null ? null : { deed: q.deed, args: a } } : x)),
      },
      'group.ordered',
      [g.id],
      { name: g.name, deed: q.deed, ...a }
    );
  },
  'group.remove'(w, q) {
    const s = w.society,
      g = s?.groups.find(x => x.id === q?.id);
    return g
      ? put(
          w,
          { ...s, groups: s.groups.filter(x => x !== g), links: s.links.filter(x => x.a !== g.id && x.b !== g.id) },
          'group.removed',
          [g.id, g.body],
          { name: g.name, people: g.people, records: g.archive.length },
          [g.id]
        )
      : no('group.missing', 'id', `Группы «${q?.id}» нет.`);
  },
  'group.edit'(w, q) {
    const s = w.society,
      g = s?.groups.find(x => x.id === q?.id),
      z = q?.set ?? {};
    if (!g) return no('group.missing', 'id', `Группы «${q?.id}» нет.`);
    const odd = Object.keys(z).find(k => !['name', 'people', 'energy', 'goal', 'tech'].includes(k));
    if (odd || !Object.keys(z).length)
      return no('group.field', `set.${odd ?? ''}`, odd ? `Поле «${odd}» нельзя менять.` : 'Не указано, что менять.');
    const r = SOCIETY_COMMANDS['group.add']({ ...w, society: makeSociety() }, { body: g.body, ...z }, 0);
    if (r.ds) return { ds: r.ds.map(d => ({ ...d, path: d.path.replace('payload.', 'payload.set.') })) };
    return put(
      w,
      { ...s, groups: s.groups.map(x => (x === g ? recall({ ...g, ...z }) : x)) },
      'group.edited',
      [g.id],
      { name: g.name, before: Object.fromEntries(Object.keys(z).map(k => [k, g[k]])), after: z },
      [g.id]
    );
  },
  /** Перехват: группа, умеющая летать, высылает буксир — зонд дальше летит к ней. Груз достанется ей, свой запас хода у зонда прежний. */
  /** Послать перехватчик: он сам догоняет корабль и ведёт его к себе. Успеет ли — решает движение, а не команда. */
  'probe.intercept'(w, q, t) {
    const s = w.society,
      prey = s?.probes.find(x => x.id === q?.id),
      g = s?.groups.find(x => x.id === q?.by);
    if (!prey || prey.cargo.kind === 'catch') return no('probe.missing', 'id', `В пути нет корабля «${q?.id}».`);
    if (!g) return no('group.missing', 'by', `Группы «${q?.by}» нет.`);
    if (!g.tech.includes('flight'))
      return no(
        'group.cannot',
        'by',
        `«${g.name}» не умеет летать: перехватить нечем.`,
        'Сначала нужны энергетика, оптика, физика звёзд и полёты.'
      );
    if (prey.take === g.id) return no('probe.same', 'id', 'Этот корабль уже ведёт она.');
    if (s.probes.some(x => x.cargo.kind === 'catch' && x.target === prey.id && x.from === g.id))
      return no('probe.chased', 'id', 'Перехватчик этой группы уже в погоне.');
    if (g.energy < CATCH)
      return no('group.energy', 'by', `На перехватчик нужно ${CATCH} энергии, у «${g.name}» меньше.`);
    if (s.probes.length >= SOCIETY_LIMITS.probes) return no('probe.limit', '', 'Кораблей в пути слишком много.');
    const b = [...w.entities, ...(w.structures?.transit ?? []).map(x => x.body)].find(x => x.id === g.body),
      far = Math.hypot(...b.x.map((c, i) => c - prey.x[i])),
      n = s.counters.probe + 1,
      ship = {
        id: 'q' + String(n).padStart(4, '0'),
        from: g.id,
        target: prey.id,
        x: b.x,
        t,
        cargo: { kind: 'catch' },
        event: null,
        range: w.params.probeRange,
      };
    return put(
      w,
      {
        ...s,
        counters: { ...s.counters, probe: n },
        groups: s.groups.map(x => (x === g ? { ...g, energy: g.energy - CATCH } : x)),
        probes: [...s.probes, ship],
      },
      'probe.chasing',
      [g.id, prey.from, g.body],
      {
        probe: prey.id,
        ship: ship.id,
        name: g.name,
        cargo: prey.cargo.kind,
        was: prey.target,
        distance: far,
        energy: CATCH,
      },
      [g.id]
    );
  },
  'probe.remove'(w, q) {
    const s = w.society,
      p = s?.probes.find(x => x.id === q?.id);
    return p
      ? put(w, { ...s, probes: s.probes.filter(x => x !== p) }, 'probe.removed', [p.from], {
          probe: p.id,
          cargo: p.cargo.kind,
          ...(p.cargo.people ? { people: p.cargo.people } : {}),
        })
      : no('probe.missing', 'id', `В пути нет корабля «${q?.id}».`);
  },
  'archive.lose'(w, q) {
    const s = w.society,
      g = s?.groups.find(x => x.id === q?.id);
    if (!g) return no('group.missing', 'id', `Группы «${q?.id}» нет.`);
    const only = g.archive.filter(r => !s.groups.some(o => o !== g && o.archive.some(x => x.id === r.id))).length;
    return put(
      w,
      { ...s, groups: s.groups.map(x => (x === g ? { ...g, archive: [], hypotheses: [], model: 0 } : x)) },
      'archive.lost',
      [g.id],
      { name: g.name, records: g.archive.length, only },
      [g.id]
    );
  },
};
export function validSociety(s, w) {
  const BIG = 1e15,
    nat = x => Number.isSafeInteger(x) && x >= 0,
    fin = x => Number.isFinite(x) && Math.abs(x) <= BIG,
    nn = x => fin(x) && x >= 0,
    text = (x, n = 200) => typeof x === 'string' && x.length <= n,
    maybe = ok => x => x === undefined || ok(x),
    nil = ok => x => x === null || ok(x),
    vec3 = x => Array.isArray(x) && x.length === 3 && x.every(fin),
    flag = x => typeof x === 'boolean';
  const shape = (o, rules) =>
      !!o &&
      typeof o === 'object' &&
      !Array.isArray(o) &&
      Object.keys(o).every(k => Object.hasOwn(rules, k)) &&
      Object.entries(rules).every(([k, ok]) => ok(o[k])),
    id = (k, name) => x =>
      typeof x === 'string' && new RegExp(`^${k}\\d{4,}$`).test(x) && Number(x.slice(1)) <= s.counters[name],
    uniq = a => new Set(a).size === a.length,
    list =
      (ok, n = 1e5) =>
      a =>
        Array.isArray(a) && a.length <= n && a.every(x => ok(x)),
    one = o => x => Object.hasOwn(o, String(x));
  if (
    !s ||
    JSON.stringify(s.rules) !== JSON.stringify(SOCIETY_RULES) ||
    !s.counters ||
    !['group', 'record', 'message', 'probe', 'step'].every(k => nat(s.counters[k]))
  )
    return false;
  const G = id('g', 'group'),
    tech = a => Array.isArray(a) && techClosed(a) && uniq(a),
    home = b => !!w.entities.find(x => x.id === b)?.climate,
    line = nil(x => text(x) && /^l\d{4,}$/.test(x));
  const note = r =>
    shape(r, {
      id: text,
      by: text,
      topic: x => ['flux', 'flash', 'end', 'claim', 'place', 'orbit', 'voice', 'push', 'need'].includes(x),
      about: text,
      value: fin,
      error: nn,
      unit: text,
      event: fin,
      span: nn,
      received: fin,
      limit: nn,
      missed: flag,
      repeats: nat,
      via: x => ['own', 'message', 'probe'].includes(x),
      from: nil(text),
      device: maybe(text),
      noise: maybe(nn),
      x: maybe(vec3),
      speed: maybe(nil(nn)),
      text: maybe(one(CLAIMS)),
      n: maybe(nat),
      said: maybe(text),
    });
  const guess = q =>
    shape(q, {
      about: text,
      claim: one(CLAIMS),
      slope: fin,
      error: nn,
      at: fin,
      level: fin,
      made: fin,
      used: list(text, 1000),
      hits: nat,
      misses: nat,
      last: nil(nn),
      status: x => ['open', 'confirmed', 'refuted'].includes(x),
    });
  const args = a =>
    shape(a, {
      to: maybe(text),
      share: maybe(x => fin(x) && x > 0 && x <= 1),
      tech: maybe(one(TECHS)),
      cargo: maybe(x => ['records', 'life'].includes(x)),
      take: maybe(G),
      template: maybe(text),
      text: maybe(text),
    });
  const group = g =>
    shape(g, {
      id: G,
      name: x => text(x, 120),
      body: home,
      line,
      people: x => nat(x) && x > 0,
      energy: nn,
      goal: one(GOALS),
      tech,
      shelter: x => nn(x) && x <= 1,
      archive: list(note, SOCIETY_LIMITS.archive),
      hypotheses: list(guess, 1000),
      order: nil(o => shape(o, { deed: one(DEEDS), args })),
      last: nil(one(DEEDS)),
      born: fin,
      parents: list(G),
      model: nn,
      work: nil(text),
      seen: list(text, 50),
      sent: o =>
        !!o &&
        typeof o === 'object' &&
        !Array.isArray(o) &&
        Object.entries(o).every(([k, v]) => G(k) && list(text, 1000)(v)),
      disputes: list(text, 50),
    });
  const cargo = k =>
    !!k &&
    {
      people: () =>
        shape(k, {
          kind: text,
          people: x => nat(x) && x > 0,
          energy: nn,
          tech,
          records: list(note),
          name: x => text(x, 120),
          goal: one(GOALS),
          line,
          join: nil(G),
        }),
      records: () => shape(k, { kind: text, records: list(note) }),
      energy: () => shape(k, { kind: text, energy: nn }),
      catch: () => shape(k, { kind: text }),
      life: () =>
        shape(k, {
          kind: text,
          n: x => nat(x) && x > 0,
          traits: t => checkTraits(t) === null,
          parent: text,
          root: text,
        }),
    }[k.kind]?.() === true;
  const groups = list(group, SOCIETY_LIMITS.groups);
  if (
    !shape(s, {
      rules: () => true,
      counters: () => true,
      acc: nn,
      ended: flag,
      groups,
      fronts: list(text, 500),
      links: list(q => shape(q, { a: G, b: G }) && q.a < q.b),
      messages: list(
        m =>
          shape(m, {
            id: id('m', 'message'),
            from: G,
            fromName: text,
            to: G,
            x: vec3,
            t: fin,
            speed: x => nn(x) && x > 0,
            near: flag,
            records: list(note),
            event: nil(text),
          }),
        SOCIETY_LIMITS.messages
      ),
      probes: list(
        q =>
          shape(q, {
            id: id('q', 'probe'),
            from: G,
            target: text,
            x: vec3,
            t: fin,
            cargo,
            range: maybe(fin),
            take: maybe(G),
            event: nil(text),
          }),
        SOCIETY_LIMITS.probes
      ),
      tracks: o =>
        !!o &&
        typeof o === 'object' &&
        !Array.isArray(o) &&
        Object.values(o).every(
          l =>
            Array.isArray(l) &&
            l.length <= 210 &&
            l.every(q => Array.isArray(q) && q.length === 6 && q.slice(0, 5).every(fin) && nil(fin)(q[5]))
        ),
    })
  )
    return false;
  const ids = new Set(s.groups.map(g => g.id));
  return (
    ids.size === s.groups.length &&
    s.links.every(q => ids.has(q.a) && ids.has(q.b)) &&
    uniq(s.links.map(q => q.a + q.b)) &&
    uniq(s.messages.map(m => m.id)) &&
    uniq(s.probes.map(q => q.id))
  );
}

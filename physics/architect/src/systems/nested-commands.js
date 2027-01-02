// Создание, копии и каналы вложенных миров: те же действия доступны автору командой и группе — её собственным решением.
import { diag } from '../laws/params.js';

import { circularSpeed } from './orbit.js';
import {
  cellsOf,
  isLive,
  logged,
  makeNested,
  nestId,
  NEST_LIMITS,
  NEST_RULES,
  opsOf,
  pay,
  PHASES_NEST,
  usedOf,
} from './nested.js';

const no = (code, path, m, fix) => ({ ds: [diag(code, `payload.${path}`, m, fix)] }),
  LAUNCH = 5,
  ORBITAL = 'orbital.dimensionless.v1';
const sun = m => ({ kind: 'star', name: 'Малое солнце', m, r: 0.02, x: [0, 0, 0], v: [0, 0, 0] }),
  planet = (d, more = {}) => ({
    kind: 'planet',
    name: 'Малая планета',
    m: 1e-5,
    r: 0.004,
    x: [d, 0, 0],
    v: [0, circularSpeed(1, 1, d), 0],
    ...more,
  });
/** Готовые описания дочерних миров. Своё описание проходит ту же проверку. */
export const NEST_TEMPLATES = {
  pair: {
    label: 'Звезда и планета',
    config: () => ({ profile: ORBITAL, step: { num: 1, den: 60 }, bodies: [sun(1), planet(1)] }),
  },
  climate: {
    label: 'Планета с климатом',
    config: () => ({
      profile: ORBITAL,
      step: { num: 1, den: 60 },
      params: { climate: 'on' },
      bodies: [sun(1), planet(1, { climate: { north: 288, south: 288 } })],
    }),
  },
  people: {
    label: 'Мир с жителями',
    config: () => ({
      profile: ORBITAL,
      step: { num: 1, den: 60 },
      params: { climate: 'on', society: 'on', instrumentNoise: 0.02 },
      bodies: [sun(1), planet(1, { climate: { north: 288, south: 288 } })],
      society: {
        groups: [
          {
            name: 'Жители',
            body: 'b0002',
            people: 120,
            energy: 20,
            tech: ['writing', 'optics', 'power', 'radio', 'physics'],
          },
        ],
      },
    }),
  },
  thinkers: {
    label: 'Мир, где умеют считать',
    config: () => ({
      profile: ORBITAL,
      step: { num: 1, den: 60 },
      params: { climate: 'on', society: 'on', nesting: 'on', instrumentNoise: 0.02 },
      bodies: [sun(1), planet(1, { climate: { north: 288, south: 288 } })],
      society: {
        groups: [
          {
            name: 'Вычислители',
            body: 'b0002',
            people: 120,
            energy: 80,
            tech: ['writing', 'optics', 'power', 'radio', 'physics', 'computing'],
          },
        ],
      },
    }),
  },
};
const KEYS = [
  'profile',
  'step',
  'seed',
  'params',
  'bodies',
  'instruments',
  'life',
  'minds',
  'society',
  'structures',
  'exotic',
  'laws',
];
const num = (x, lo, hi) => Number.isFinite(x) && x >= lo && x <= hi,
  text = (x, n) => typeof x === 'string' && x.trim().length > 0 && x.length <= n;
const deep = w => (w.outer ? w.outer.depth : w.params.nestDepth),
  levelOf = w => w.outer?.level ?? 0;
const sim = (w, id) => w.nested?.sims.find(q => q.id === id),
  lost = id => no('nest.missing', 'id', `Вложенного мира «${id}» нет.`);

/** Общие условия запуска: закон, хост, умение, место. */
function ready(w, id) {
  const g = w.society?.groups.find(x => x.id === id),
    n = w.nested ?? makeNested();
  if (w.params.nesting !== 'on' || w.params.society !== 'on')
    return no('nest.off', '', 'Вложенные миры выключены.', 'Включите параметры «Общества» и «Вложенные миры».');
  if (!g) return no('group.missing', 'group', `Группы «${id}» нет.`);
  if (!g.tech.includes('computing'))
    return no('nest.tech', 'group', `«${g.name}» не умеет вычислять.`, 'Нужно умение «Вычисления».');
  if (levelOf(w) + 1 > deep(w))
    return no(
      'nest.depth',
      '',
      `Уровней вложенности не больше ${deep(w)}.`,
      w.outer ? 'Предел задан внешним миром.' : 'Предел меняется параметром и остаётся в паспорте.'
    );
  if (n.sims.filter(q => q.host === id && isLive(q)).length >= w.params.nestActive)
    return no(
      'nest.active',
      'group',
      `Активных миров на один хост не больше ${w.params.nestActive}.`,
      'Остановите прежний или измените предел.'
    );
  return { g, n };
}
/** Список не растёт без конца: первыми уходят завершённые миры, от которых не осталось копий. */
function room(n) {
  if (n.sims.length < NEST_LIMITS.sims) return n;
  const old = n.sims.find(
    q => !isLive(q) && !n.copies.some(c => c.root === q.root) && !n.sims.some(x => x !== q && x.root === q.root)
  );
  return old ? { ...n, sims: n.sims.filter(q => q !== old) } : null;
}
const settled = (w, nested, society = w.society) => ({ ...w, nested, society });

export const NEST_ACTIONS = {
  create(w, q, t, create) {
    const r = ready(w, q.group);
    if (r.ds) return r;
    const { g } = r,
      n = room(r.n);
    if (!n) return no('nest.room', '', 'Слишком много вложенных миров.', 'Удалите ненужные копии.');
    if ((q.template === undefined) === (q.config === undefined))
      return no('nest.source', 'template', 'Нужен либо готовый мир, либо описание.');
    if (q.template !== undefined && !Object.hasOwn(NEST_TEMPLATES, String(q.template)))
      return no(
        'nest.template',
        'template',
        'Такого готового мира нет.',
        `Есть: ${Object.keys(NEST_TEMPLATES).join(', ')}.`
      );
    const c = q.config ?? NEST_TEMPLATES[q.template].config(),
      odd = c && typeof c === 'object' && !Array.isArray(c) ? Object.keys(c).find(k => !KEYS.includes(k)) : '';
    if (odd !== undefined)
      return no(
        'nest.config',
        `config.${odd}`,
        odd ? `Поля «${odd}» в описании потомка не бывает.` : 'Нужно описание мира.',
        `Есть: ${KEYS.join(', ')}.`
      );
    if (!Array.isArray(c.bodies) || !c.bodies.length || c.bodies.length > NEST_LIMITS.bodies)
      return no('nest.bodies', 'config.bodies', `В дочернем мире от 1 до ${NEST_LIMITS.bodies} тел.`);
    if (q.rate !== undefined && !num(q.rate, 0, 1000))
      return no('nest.rate', 'rate', 'Темп — от 0 до 1000 единиц времени потомка за единицу времени хоста.');
    if (q.keep !== undefined && !num(q.keep, 0, 1e9))
      return no('nest.keep', 'keep', 'Неприкосновенный запас — неотрицательное число.');
    if (q.name !== undefined && !text(q.name, 120)) return no('nest.name', 'name', 'Имя — строка до 120 знаков.');
    if (g.energy < LAUNCH)
      return no(
        'nest.energy',
        'group',
        `Запуск стоит ${LAUNCH} единиц энергии, у «${g.name}» ${Number(g.energy.toPrecision(3))}.`
      );
    const k = n.counters.sim + 1,
      id = nestId('n', k),
      made = create({ seed: `${w.seed}/${id}`, ...c });
    if (!made.world) return { ds: made.diagnostics.map(d => ({ ...d, path: `payload.config.${d.path}` })) };
    const world = {
        ...made.world,
        outer: { level: levelOf(w) + 1, depth: deep(w), inbox: [], jolts: [], outbox: [], suspects: [] },
      },
      name = q.name ?? `${NEST_TEMPLATES[q.template]?.label ?? 'Свой мир'} ${k}`;
    const one = logged(
      {
        id,
        root: id,
        parent: null,
        host: g.id,
        hostName: g.name,
        name,
        level: levelOf(w) + 1,
        rate: q.rate ?? 1,
        keep: q.keep ?? 5,
        due: 0,
        acc: 0,
        given: 0,
        spent: 0,
        paid: LAUNCH,
        memory: 0,
        flow: 1,
        ticks: 0,
        sent: 0,
        heard: 0,
        mail: [],
        born: t,
        phase: 'running',
        why: null,
        log: [],
        world,
      },
      t,
      'running',
      'запущен'
    );
    return {
      w: settled(
        w,
        { ...n, counters: { ...n.counters, sim: k }, sims: [...n.sims, one] },
        pay(w.society, g.id, LAUNCH)
      ),
      kind: 'nest.created',
      who: [id, g.id],
      facts: {
        name,
        hostName: g.name,
        level: one.level,
        ops: opsOf(world),
        cells: cellsOf(world),
        rate: one.rate,
        quota: w.params.nestQuota,
      },
      touched: [],
    };
  },
  /** Снимок настоящего состояния. Хранитель платит за память, копия к соседям летит со скоростью света. */
  copy(w, q, t) {
    const o = sim(w, q.id);
    if (!o || !isLive(o)) return lost(q.id);
    const n = w.nested,
      g = w.society.groups.find(x => x.id === o.host),
      to = w.society.groups.find(x => x.id === (q.to ?? o.host));
    if (!g || !to) return no('group.missing', 'to', `Группы «${q.to}» нет.`);
    if (n.copies.length >= NEST_LIMITS.copies) return no('nest.copies', '', `Копий не больше ${NEST_LIMITS.copies}.`);
    const far = to.body !== g.body;
    if (far && !(g.tech.includes('radio') && to.tech.includes('radio')))
      return no('nest.radio', 'to', 'Переслать копию можно только по радио: оно нужно обеим сторонам.');
    const cells = cellsOf(o.world),
      fee = (w.params.nestCost * cells) / 1000 + (to === g ? 0 : w.params.nestChannel);
    if (g.energy < fee)
      return no('nest.energy', 'id', `Копия стоит ${Number(fee.toPrecision(3))} энергии, у «${g.name}» меньше.`);
    const k = n.counters.copy + 1,
      id = nestId('y', k),
      x = w.entities.find(b => b.id === g.body)?.x,
      c = {
        id,
        sim: o.id,
        root: o.root,
        name: o.name,
        holder: to.id,
        from: g.id,
        made: t,
        tick: o.ticks,
        cells,
        world: o.world,
        rate: o.rate,
        keep: o.keep,
        way: far && x ? { x, t } : null,
      };
    return {
      w: settled(
        w,
        {
          ...n,
          counters: { ...n.counters, copy: k },
          copies: [...n.copies, c],
          sims: n.sims.map(z => (z === o ? { ...z, paid: z.paid + fee } : z)),
        },
        pay(w.society, g.id, fee)
      ),
      kind: 'nest.copysent',
      who: [id, o.id, g.id],
      facts: { name: o.name, hostName: g.name, holder: to.id, holderName: to.name, tick: o.ticks, cells, fee, far },
      touched: [],
    };
  },
  /** Продолжить из копии. Ушедшие после копии такты потеряны, а потраченная квота остаётся потраченной. */
  restore(w, q, t) {
    const c = w.nested?.copies.find(x => x.id === q.copy);
    if (!c) return no('nest.copy', 'copy', `Копии «${q.copy}» нет.`);
    if (c.way) return no('nest.way', 'copy', 'Копия ещё в пути.');
    const r = ready(w, c.holder);
    if (r.ds) return r;
    const n = room(r.n);
    if (!n) return no('nest.room', '', 'Слишком много вложенных миров.');
    const { g } = r,
      fee = (w.params.nestCost * c.cells) / 1000,
      left = w.params.nestQuota - usedOf(n, c.root);
    if (left < opsOf(c.world))
      return no(
        'nest.quota',
        'copy',
        'Квота этого мира уже исчерпана: копия её не обновляет.',
        'Увеличьте квоту параметром: это останется в паспорте.'
      );
    if (g.energy < fee) return no('nest.energy', 'copy', `Восстановление стоит ${Number(fee.toPrecision(3))} энергии.`);
    const k = n.counters.sim + 1,
      id = nestId('n', k),
      last = Math.max(...n.sims.filter(z => z.root === c.root).map(z => z.ticks)),
      one = logged(
        {
          id,
          root: c.root,
          parent: c.id,
          host: g.id,
          hostName: g.name,
          name: c.name,
          level: c.world.outer.level,
          rate: c.rate,
          keep: c.keep,
          due: 0,
          acc: 0,
          given: 0,
          spent: 0,
          paid: fee,
          memory: 0,
          flow: 1,
          ticks: c.tick,
          sent: 0,
          heard: 0,
          mail: [],
          born: t,
          phase: 'running',
          why: null,
          log: [],
          world: c.world,
        },
        t,
        'running',
        `восстановлен из копии ${c.id}`
      );
    return {
      w: settled(w, { ...n, counters: { ...n.counters, sim: k }, sims: [...n.sims, one] }, pay(w.society, g.id, fee)),
      kind: 'nest.restored',
      who: [id, c.id, g.id],
      facts: { name: c.name, hostName: g.name, copy: c.id, tick: c.tick, missed: Math.max(0, last - c.tick), left },
      touched: [],
    };
  },
  /** Сообщение вниз. Услышат его только те, у кого там есть радио. */
  send(w, q, t) {
    const o = sim(w, q.id);
    if (!o || !isLive(o)) return lost(q.id);
    const g = w.society.groups.find(x => x.id === o.host),
      fee = w.params.nestChannel;
    if (!text(q.text, NEST_LIMITS.text))
      return no('nest.text', 'text', `Сообщение — строка до ${NEST_LIMITS.text} знаков.`);
    if (!g || g.energy < fee) return no('nest.energy', 'id', 'Хосту нечем оплатить канал.');
    if (o.world.outer.inbox.length >= NEST_LIMITS.mail)
      return no('nest.mail', 'id', 'Потомок ещё не прочёл прежние сообщения.');
    const k = o.sent + 1,
      m = { id: `v${o.id}-${k}`, text: q.text },
      next = {
        ...o,
        sent: k,
        paid: o.paid + fee,
        mail: [...o.mail, { t, up: false, text: q.text, tick: o.ticks }].slice(-NEST_LIMITS.mail),
        world: { ...o.world, outer: { ...o.world.outer, inbox: [...o.world.outer.inbox, m] } },
      };
    return {
      w: settled(w, { ...w.nested, sims: w.nested.sims.map(z => (z === o ? next : z)) }, pay(w.society, g.id, fee)),
      kind: 'nest.sent',
      who: [o.id, g.id],
      facts: { name: o.name, hostName: g.name, text: q.text },
      touched: [],
    };
  },
};
const editSim = (w, o, next, kind, facts) => ({
  w: { ...w, nested: { ...w.nested, sims: w.nested.sims.map(z => (z === o ? next : z)) } },
  kind,
  who: [o.id, o.host],
  facts: { name: o.name, ...facts },
  touched: [],
});

/** Команды автора. push и settle приходят из ядра: толчок внутри потомка — обычная команда над его телом. */
export const nestCommands = ({ create, push, settle }) => ({
  'nest.create': (w, q, t) => NEST_ACTIONS.create(w, q ?? {}, t, create),
  'nest.copy': (w, q, t) => NEST_ACTIONS.copy(w, q ?? {}, t),
  'nest.restore': (w, q, t) => NEST_ACTIONS.restore(w, q ?? {}, t),
  'nest.send': (w, q, t) => NEST_ACTIONS.send(w, q ?? {}, t),
  'nest.push'(w, q) {
    const o = sim(w, q?.id);
    if (!o || !isLive(o)) return lost(q?.id);
    const g = w.society.groups.find(x => x.id === o.host),
      fee = w.params.nestChannel;
    if (!g || g.energy < fee) return no('nest.energy', 'id', 'Хосту нечем оплатить канал.');
    const b = o.world.entities.find(x => x.id === q.body),
      r = push(o.world, { id: q.body, j: q.j });
    if (r.ds) return { ds: r.ds.map(d => ({ ...d, path: d.path.replace('payload.id', 'payload.body') })) };
    const speed = Math.hypot(...b.v),
      size = Math.hypot(...q.j) / b.m / Math.max(1e-12, speed),
      inside = settle(o.world, r.w),
      world = {
        ...inside,
        outer: { ...inside.outer, jolts: [...inside.outer.jolts, { body: b.id, size }].slice(-NEST_LIMITS.mail) },
      };
    const x = editSim(w, o, { ...o, sent: o.sent + 1, paid: o.paid + fee, world }, 'nest.pushed', {
      hostName: g.name,
      body: b.id,
      bodyName: b.name,
      size,
    });
    return { ...x, w: { ...x.w, society: pay(w.society, g.id, fee) }, touched: [] };
  },
  'nest.pace'(w, q) {
    const o = sim(w, q?.id);
    if (!o || !isLive(o)) return lost(q?.id);
    if (q.rate === undefined && q.keep === undefined) return no('nest.rate', 'rate', 'Не указано, что менять.');
    if (q.rate !== undefined && !num(q.rate, 0, 1000)) return no('nest.rate', 'rate', 'Темп — от 0 до 1000.');
    if (q.keep !== undefined && !num(q.keep, 0, 1e9))
      return no('nest.keep', 'keep', 'Неприкосновенный запас — неотрицательное число.');
    const set = { rate: q.rate ?? o.rate, keep: q.keep ?? o.keep };
    return editSim(w, o, { ...o, ...set, flow: 1 }, 'nest.paced', {
      before: { rate: o.rate, keep: o.keep },
      after: set,
    });
  },
  'nest.pause'(w, q, t) {
    const o = sim(w, q?.id),
      on = q?.on !== false;
    if (!o || !isLive(o)) return lost(q?.id);
    if (on === (o.phase === 'paused')) return no('nest.same', 'on', on ? 'Мир уже на паузе.' : 'Мир не на паузе.');
    if (on && o.phase === 'halted') return no('nest.halted', 'id', 'Мир уже остановлен изнутри.');
    return editSim(
      w,
      o,
      logged(
        { ...o, flow: 1 },
        t,
        on ? 'paused' : 'running',
        on ? 'пауза по решению хоста' : 'продолжен по решению хоста'
      ),
      on ? 'nest.paused' : 'nest.resumed',
      { why: on ? 'пауза по решению хоста' : 'продолжен по решению хоста', ticks: o.ticks }
    );
  },
  'nest.stop'(w, q, t) {
    const o = sim(w, q?.id);
    if (!o || !isLive(o)) return lost(q?.id);
    return editSim(w, o, { ...logged(o, t, 'ended', 'остановлен хостом'), world: null }, 'nest.ended', {
      why: 'остановлен хостом',
      ticks: o.ticks,
      copies: w.nested.copies.filter(c => c.root === o.root).length,
    });
  },
  'nest.drop'(w, q) {
    const c = w.nested?.copies.find(x => x.id === q?.copy);
    return c
      ? {
          w: { ...w, nested: { ...w.nested, copies: w.nested.copies.filter(x => x !== c) } },
          kind: 'nest.copylost',
          who: [c.id, c.holder],
          facts: { name: c.name, why: 'удалена', tick: c.tick },
          touched: [],
        }
      : no('nest.copy', 'copy', `Копии «${q?.copy}» нет.`);
  },
});

/** Для хеша: имена не в счёт, дочерние миры входят своими хешами. */
export const canonNested = (n, hash) => ({
  ...n,
  sims: n.sims.map(({ name, hostName, world, ...q }) => ({ ...q, hash: world && hash(world) })),
  copies: n.copies.map(({ name, world, ...c }) => ({ ...c, hash: hash(world) })),
});

const nat = x => Number.isSafeInteger(x) && x >= 0,
  nn = x => Number.isFinite(x) && x >= 0 && x <= 1e15,
  word = (x, n = 300) => typeof x === 'string' && x.length <= n,
  list = (a, ok, n) => Array.isArray(a) && a.length <= n && a.every(x => x && typeof x === 'object' && ok(x));
const only = (o, keys) => Object.keys(o).every(k => keys.includes(k)) && keys.every(k => Object.hasOwn(o, k)),
  uniq = a => new Set(a).size === a.length;
const mail = m =>
  only(m, ['t', 'up', 'text', 'tick']) && nn(m.t) && typeof m.up === 'boolean' && word(m.text) && nat(m.tick);
/** Связь дочернего мира с внешним: её форма. */
export const validOuter = o =>
  !!o &&
  only(o, ['level', 'depth', 'inbox', 'jolts', 'outbox', 'suspects']) &&
  nat(o.level) &&
  o.level >= 1 &&
  nat(o.depth) &&
  o.depth <= 3 &&
  o.level <= o.depth &&
  list(o.inbox, m => only(m, ['id', 'text']) && word(m.id) && word(m.text), NEST_LIMITS.mail) &&
  list(
    o.jolts,
    j => only(j, ['body', 'size']) && word(j.body) && Number.isFinite(j.size) && j.size >= 0,
    NEST_LIMITS.mail
  ) &&
  list(
    o.outbox,
    m =>
      only(m, ['id', 't', 'tick', 'name', 'text']) &&
      word(m.id) &&
      nn(m.t) &&
      nat(m.tick) &&
      word(m.name) &&
      word(m.text),
    NEST_LIMITS.mail
  ) &&
  Array.isArray(o.suspects) &&
  o.suspects.every(x => word(x));
/** Проверка вложенных миров из файла: сам учёт, принадлежность группам и каждый дочерний мир целиком. */
export function validNested(n, w, check) {
  const id = (k, c) => x =>
      typeof x === 'string' && new RegExp(`^${k}\\d{4,}$`).test(x) && Number(x.slice(1)) <= n.counters[c],
    level = (w.outer?.level ?? 0) + 1;
  if (
    !n ||
    !only(n, ['rules', 'counters', 'sims', 'copies']) ||
    JSON.stringify(n.rules) !== JSON.stringify(NEST_RULES) ||
    !n.counters ||
    !only(n.counters, ['sim', 'copy']) ||
    !nat(n.counters.sim) ||
    !nat(n.counters.copy)
  )
    return false;
  const N = id('n', 'sim'),
    Y = id('y', 'copy');
  const child = x =>
      !!x &&
      x.outer?.level === level &&
      x.entities?.length <= 4 * NEST_LIMITS.bodies &&
      !x.cosmos &&
      !x.net &&
      !check(x).length,
    group = g => typeof g === 'string' && /^g\d{4,}$/.test(g);
  const S = [
    'id',
    'root',
    'parent',
    'host',
    'hostName',
    'name',
    'level',
    'rate',
    'keep',
    'due',
    'acc',
    'given',
    'spent',
    'paid',
    'memory',
    'flow',
    'ticks',
    'sent',
    'heard',
    'mail',
    'born',
    'phase',
    'why',
    'log',
    'world',
  ];
  if (
    !list(
      n.sims,
      q =>
        only(q, S) &&
        N(q.id) &&
        N(q.root) &&
        (q.parent === null || Y(q.parent)) &&
        group(q.host) &&
        word(q.name, 120) &&
        word(q.hostName, 120) &&
        q.level === level &&
        nn(q.rate) &&
        q.rate <= 1000 &&
        nn(q.keep) &&
        q.due <= NEST_LIMITS.ticks &&
        ['due', 'acc', 'given', 'spent', 'paid', 'memory', 'born'].every(k => nn(q[k])) &&
        Math.abs(q.given - q.spent - q.acc) <= 1e-6 * (1 + q.given) &&
        nn(q.flow) &&
        q.flow <= 1 &&
        ['ticks', 'sent', 'heard'].every(k => nat(q[k])) &&
        list(q.mail, mail, NEST_LIMITS.mail) &&
        Object.hasOwn(PHASES_NEST, String(q.phase)) &&
        word(q.why) &&
        list(
          q.log,
          l =>
            only(l, ['t', 'tick', 'phase', 'why']) &&
            nn(l.t) &&
            nat(l.tick) &&
            Object.hasOwn(PHASES_NEST, String(l.phase)) &&
            word(l.why),
          NEST_LIMITS.log
        ) &&
        (isLive(q) ? child(q.world) && q.world.tick === q.ticks : q.world === null),
      NEST_LIMITS.sims
    )
  )
    return false;
  if (
    !list(
      n.copies,
      c =>
        only(c, [
          'id',
          'sim',
          'root',
          'name',
          'holder',
          'from',
          'made',
          'tick',
          'cells',
          'world',
          'rate',
          'keep',
          'way',
        ]) &&
        Y(c.id) &&
        N(c.sim) &&
        N(c.root) &&
        word(c.name, 120) &&
        group(c.holder) &&
        group(c.from) &&
        nn(c.made) &&
        nat(c.tick) &&
        nn(c.cells) &&
        nn(c.rate) &&
        nn(c.keep) &&
        (c.way === null ||
          (only(c.way, ['x', 't']) &&
            nn(c.way.t) &&
            Array.isArray(c.way.x) &&
            c.way.x.length === 3 &&
            c.way.x.every(Number.isFinite))) &&
        child(c.world),
      NEST_LIMITS.copies
    )
  )
    return false;
  return uniq(n.sims.map(q => q.id)) && uniq(n.copies.map(c => c.id));
}

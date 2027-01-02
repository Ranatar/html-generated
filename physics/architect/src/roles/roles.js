// Роли партии (§11.1). Роль решает, какие команды принять и во что они обойдутся; что видно — решает проекция (project.js).
import { diag } from '../laws/params.js';
import { makeBody } from '../core/world.js';
import { norm, sub } from '../core/vec.js';

export const ROLES = {
  sandbox: { label: 'Песочница', text: 'Все инструменты и весь журнал. Правки бесплатны и обратимы.' },
  architect: {
    label: 'Архитектор',
    text: 'Законы и начальные условия — до старта, после него — только наблюдение. Правка после старта начинает новую ветвь с нуля.',
  },
  demiurge: {
    label: 'Демиург',
    text: 'Вмешательства по бюджету: импульс, создание тела, местный закон. Наблюдение бесплатно. Автора обитатели видят только по следам.',
  },
  researcher: {
    label: 'Исследователь',
    text: 'Мир неизвестен. Есть приборы, пробы и своя модель; она проверяется на отложенном опыте.',
  },
  inner: { label: 'Внутренний наблюдатель', text: 'Только знания выбранной группы, её запасы и достижимые места.' },
};
export const DEMIURGE_BUDGET = 10;
/** Роли, которым показывают проекцию, а не мир целиком. */
export const sealed = w => ['researcher', 'inner'].includes(w.party.role) && !w.party.disclosed;

const up = x => Math.max(1, Math.ceil(x - 1e-9));
const LOCAL_LAW = /^zone\.(add|edit|remove)$/;
/** Цена вмешательства демиурга: null — такого права у него нет. inDomain — команда внутрь одной области космоса. */
export function costOf(w, { kind, payload }, inDomain = false) {
  if (kind.startsWith('task.') || kind.startsWith('instrument.')) return 0;
  if (kind === 'body.impulse')
    return Array.isArray(payload?.j) && payload.j.every(Number.isFinite) ? up(norm(payload.j)) : 1;
  if (kind === 'body.add') {
    const m = makeBody(payload ?? {}, 'b0', w.params).m;
    return 2 + (m > 0 && Number.isFinite(m) ? up(m) : 0);
  }
  return LOCAL_LAW.test(kind) || (inDomain && kind === 'param.set') ? 5 : null;
}
const no = (code, m, fix) => diag(code, 'kind', m, fix);

/** Ограничения сценария: какие правки разрешены и сколько их может быть. Действуют при любой роли. */
function ruled(w, kind) {
  const { party } = w,
    r = party.rules,
    t = (w.tick * w.step.num) / w.step.den;
  if (!r || kind.startsWith('task.')) return null;
  if (r.allow && !r.allow.includes(kind))
    return no(
      'scenario.allow',
      'В этом сценарии такая правка запрещена.',
      `Можно: ${r.allow.join(', ') || 'только наблюдать'}.`
    );
  if (r.after > t + 1e-9)
    return no(
      'scenario.after',
      `Вмешиваться можно с t = ${String(r.after).replace('.', ',')}: обитатели ещё собирают первые записи.`
    );
  return r.max !== null && (party.acts ?? 0) >= r.max
    ? no('scenario.max', `Вмешательств в этом сценарии не больше ${r.max}.`)
    : null;
}
export function checkRules(r, path = 'rules') {
  const kinds = a =>
    Array.isArray(a) &&
    a.length <= 60 &&
    a.every(k => typeof k === 'string' && /^[a-z]+\.[a-z]+$/.test(k)) &&
    new Set(a).size === a.length;
  return r &&
    typeof r === 'object' &&
    ['after,allow,max', 'allow,max'].includes(Object.keys(r).sort().join()) &&
    (r.after === undefined || (Number.isFinite(r.after) && r.after >= 0 && r.after <= 1e9)) &&
    (r.allow === null || kinds(r.allow)) &&
    (r.max === null || (Number.isInteger(r.max) && r.max >= 0 && r.max <= 10000))
    ? []
    : [
        diag(
          'scenario.rules',
          path,
          'Ограничения: allow — список видов команд или null, max — число правок или null, after — с какого времени можно вмешиваться.'
        ),
      ];
}
/** Может ли роль отдать команду в таком мире: null — да. outer — космос, если команда идёт внутрь области. */
export const permit = (w, cmd, outer = null) => byRole(w, cmd, outer) ?? ruled(outer ?? w, cmd.kind);
function byRole(w, cmd, outer) {
  const host = outer ?? w,
    { role } = host.party,
    { kind } = cmd;
  if (!Object.hasOwn(ROLES, String(role))) return no('command.role', `Неизвестная роль «${role}».`);
  if (role === 'sandbox')
    return kind.startsWith('study.') ? no('command.role', 'Это действие исследователя.', 'Смените роль партии.') : null;
  if (role === 'architect')
    return (host.tick === (host.party.start ?? 0) && !kind.startsWith('study.')) || kind.startsWith('task.')
      ? null
      : no('command.role', 'Эта роль не может вмешиваться после старта.', 'Создайте ветвь или смените роль.');
  if (role === 'demiurge') {
    const cost = costOf(w, cmd, !!outer);
    if (cost === null)
      return no(
        'command.role',
        'Демиург создаёт тела, даёт импульс и меняет местные законы. Эта правка ему недоступна.',
        'Откройте мир в песочнице.'
      );
    const left = leftOf(host);
    return cost > left
      ? no(
          'role.budget',
          `Не хватает запаса: нужно ${cost}, осталось ${left}.`,
          'Выберите вмешательство дешевле или вернитесь к более ранней точке.'
        )
      : null;
  }
  // чужое задание приняло бы настоящие ID и выдало бы, что есть в мире: у закрытой роли только своё
  if (sealed(host) && (kind === 'task.start' || kind === 'batch')) {
    const list = kind === 'batch' ? (cmd.payload?.commands ?? []) : [cmd];
    if (
      Array.isArray(list) &&
      list.some(
        c => c?.kind === 'task.start' && !String(c.payload?.kind).startsWith(role === 'inner' ? 'inner.' : 'study.')
      )
    )
      return no('command.role', 'Такого задания у этой роли нет.');
  }
  if (role === 'researcher')
    return kind.startsWith('study.') || kind.startsWith('task.')
      ? null
      : no('command.role', 'Исследователь не меняет мир: у него есть пробы, измерения и модель.');
  if (kind.startsWith('task.')) return null;
  if (kind !== 'group.order') return no('command.role', 'Отсюда можно действовать только силами своей группы.');
  return cmd.payload?.id === host.party.group ? null : no('command.role', 'Это не ваша группа.');
}
export const leftOf = w => Math.max(0, (w.party.budget ?? 0) - (w.party.spent ?? 0));
/** Посчитать правку, если сценарий или роль их считает. */
export const tally = (w, kind) =>
  !kind.startsWith('task.') && (w.party.rules || w.party.role === 'demiurge')
    ? { ...w, party: { ...w.party, acts: (w.party.acts ?? 0) + 1 } }
    : w;
/** Списать цену. Вызывается один раз на команду, внутри того же пакета, поэтому отказ пакета ничего не списывает. */
export const charge = (w, cost) => (cost > 0 ? { ...w, party: { ...w.party, spent: (w.party.spent ?? 0) + cost } } : w);

/** Предпросмотр (§11.1): цена, остаток и кого это затронет. */
export function quote(w, cmd, outer = null) {
  const host = outer ?? w,
    bad = permit(w, cmd, outer),
    cost = host.party.role === 'demiurge' ? costOf(w, cmd, !!outer) : 0;
  return {
    cost,
    left: host.party.role === 'demiurge' ? leftOf(host) : null,
    ok: !bad,
    reason: bad?.message ?? null,
    touched: touchedBy(w, cmd),
  };
}
/** Тела, чьё ускорение вмешательство заметно меняет сразу: [{id, name, share}]; остальные узнают о нём позже. */
function touchedBy(w, { kind, payload: q }) {
  const name = id => w.entities.find(b => b.id === id)?.name ?? id;
  if (kind === 'body.impulse') {
    const b = w.entities.find(x => x.id === q?.id);
    return b && b.m > 0 && Array.isArray(q.j)
      ? [{ id: b.id, name: b.name, how: 'скорость', change: norm(q.j) / b.m }]
      : [];
  }
  if (LOCAL_LAW.test(kind)) {
    const z = kind === 'zone.add' ? q : w.structures?.zones.find(x => x.id === q?.id);
    return z && Array.isArray(z.x)
      ? w.entities.filter(b => norm(sub(b.x, z.x)) <= z.r).map(b => ({ id: b.id, name: b.name, how: 'сейчас внутри' }))
      : [];
  }
  if (kind === 'param.set') return w.entities.slice(0, 50).map(b => ({ id: b.id, name: b.name, how: 'закон области' }));
  if (kind !== 'body.add') return [];
  const b = makeBody(q ?? {}, 'b0', w.params);
  if (!(b.m > 0) || !Array.isArray(b.x)) return [];
  const { G } = w.params,
    pull = (p, m, x) => (G * m) / Math.max(1e-12, norm(sub(x, p)) ** 2);
  return w.entities
    .map(o => {
      const own = w.entities.reduce((s, x) => (x === o || !(x.m > 0) ? s : s + pull(o.x, x.m, x.x)), 0),
        mine = pull(o.x, b.m, b.x);
      return { id: o.id, name: name(o.id), how: 'притяжение', share: own > 0 ? mine / own : 1 };
    })
    .filter(x => x.share > 0.01)
    .sort((a, c) => c.share - a.share)
    .slice(0, 50);
}

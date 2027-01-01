// Команды — единственный путь правки мира. Пакет применяется целиком или не применяется вовсе.
import { bodyOf, checkBody, makeBody, makeInstrument, sortedBodies, withReference, timeOf, unknownFields } from './world.js';
import { KIND_INFO, COMPONENTS, derive, buildParts, plain } from '../laws/components.js';
import { INSTRUMENTS } from '../observation/signals.js';
import { isVec3 } from './vec.js';
import { bodyId, cmpId } from './ids.js';
import { checkParam, diag } from '../laws/params.js';
import { invariants } from '../systems/gravity.js';
import { add, sub } from './vec.js';
import { TASKS, touchTasks } from '../scenarios/tasks.js';

/** Что разрешено роли. Полный набор ролей — R5; правка законов и тел после старта архитектору запрещена. */
const ROLES = {
  sandbox: () => true,
  architect: (w, kind) => w.tick === 0 || kind.startsWith('task.'),
};
const EDITABLE = ['name', 'kind', 'm', 'r', 'x', 'v'];
const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]));

const HANDLERS = {
  'body.add'(w, p) {
    const id = bodyId(w.counters.body + 1);
    const b = makeBody(p ?? {}, id, w.params);
    const ds = [...unknownFields(p, 'payload'), ...checkBody(b, w.entities, w.params, 'payload')];
    if (ds.length) return { ds };
    return { w: { ...w, entities: sortedBodies([...w.entities, b]), counters: { ...w.counters, body: w.counters.body + 1 } }, kind: 'body.added', who: [id], facts: { after: b }, touched: [id] };
  },
  'body.remove'(w, p) {
    const b = bodyOf(w, p?.id);
    if (!b) return { ds: [diag('body.missing', 'payload.id', `Тела «${p?.id}» нет в мире.`)] };
    return { w: { ...w, entities: w.entities.filter((o) => o !== b) }, kind: 'body.removed', who: [b.id], facts: { before: b }, touched: [b.id] };
  },
  /** fuel: 'fraction' — при смене массы звезды сохранить долю топлива (по умолчанию), 'absolute' — сам запас. */
  'body.edit'(w, p) {
    const b = bodyOf(w, p?.id);
    if (!b) return { ds: [diag('body.missing', 'payload.id', `Тела «${p?.id}» нет в мире.`)] };
    const set = p.set;
    if (!set || typeof set !== 'object' || !Object.keys(set).length) return { ds: [diag('body.empty', 'payload.set', 'Не указано, что менять.')] };
    const kind = set.kind ?? b.kind, info = Object.hasOwn(KIND_INFO, String(kind)) ? KIND_INFO[kind] : null, parts = info?.parts ?? [];
    const extra = Object.keys(set).filter((k) => !EDITABLE.includes(k) && !parts.includes(k));
    if (extra.length) return { ds: [diag('body.field', `payload.set.${extra[0]}`, `Поле «${extra[0]}» нельзя менять.`, `Можно: ${[...EDITABLE, ...parts].join(', ')}.`)] };
    if (parts.includes('galaxy') && set.m !== undefined) return { ds: [diag('galaxy.mass', 'payload.set.m', 'Масса галактики — сумма её частей.', 'Меняйте звёзды, газ, гало или ядро.')] };
    if (p.fuel !== undefined && !['fraction', 'absolute'].includes(p.fuel)) return { ds: [diag('star.policy', 'payload.fuel', 'Политика топлива: fraction или absolute.')] };
    const norm = makeBody({ ...pick(b, EDITABLE), ...pick(set, Object.keys(set).filter((k) => EDITABLE.includes(k))), tracer: b.tracer }, b.id);
    let next = { ...b, ...pick(norm, Object.keys(set).filter((k) => EDITABLE.includes(k))) };
    if (kind !== b.kind && info) { for (const id of Object.keys(COMPONENTS)) delete next[id]; next = { ...next, ...buildParts(kind, {}, next) }; }
    for (const id of parts) {
      if (set[id] === undefined) continue;
      if (!set[id] || typeof set[id] !== 'object' || Array.isArray(set[id])) return { ds: [diag('part.shape', `payload.set.${id}`, 'Нужен набор полей.')] };
      const service = Object.keys(set[id]).find((k) => !Object.hasOwn(COMPONENTS[id].fields, k) && !(id === 'climate' && (k === 'north' || k === 'south')));
      if (service) return { ds: [diag('part.field', `payload.set.${id}.${service}`, `Поле «${service}» нельзя менять.`)] };
      next = { ...next, [id]: { ...next[id], ...plain(set[id]) } };
    }
    let fuelAdded = 0;
    if (next.star && b.star && set.m !== undefined && set.star?.fuel === undefined) {
      const keep = p.fuel === 'absolute' ? Math.min(next.m, b.star.fuel) : b.star.fuel / b.m * next.m;
      next = { ...next, star: { ...next.star, fuel: Number.isFinite(keep) ? keep : b.star.fuel } };
    }
    if (next.star && b.star) fuelAdded = next.star.fuel - b.star.fuel;
    if (next.star && next.star !== b.star && next.star.phase === 'main' && next.star.fuel === 0 && b.star?.fuel > 0) next = { ...next, star: { ...next.star, fuel: 0 } };
    try { next = derive(next, w.params); } catch { /* негодные поля отметит проверка */ }
    const ds = checkBody(next, w.entities, w.params, 'payload.set');
    if (ds.length) return { ds };
    const shown = Object.keys(set).concat(next.r !== b.r && !('r' in set) ? ['r'] : []);
    return {
      w: { ...w, entities: w.entities.map((o) => (o === b ? next : o)) }, kind: 'body.edited', who: [b.id], touched: Object.keys(set).some((k) => k !== 'name') ? [b.id] : [],
      facts: { before: pick(b, shown.filter((k) => b[k] !== undefined)), after: pick(next, shown), ...(fuelAdded ? { fuelAdded, fuelPolicy: p.fuel ?? 'fraction' } : {}) },
    };
  },
  'instrument.add'(w, p) {
    if (!p || !Object.hasOwn(INSTRUMENTS, String(p.kind))) return { ds: [diag('instrument.kind', 'payload.kind', 'Неизвестный прибор.', `Есть: ${Object.keys(INSTRUMENTS).join(', ')}.`)] };
    if (p.body ? !bodyOf(w, p.body) : !isVec3(p.x)) return { ds: [diag('instrument.place', 'payload', 'Прибору нужно тело или точка.')] };
    if (p.threshold !== undefined && !(Number.isFinite(p.threshold) && p.threshold >= 0)) return { ds: [diag('instrument.threshold', 'payload.threshold', 'Порог — неотрицательное число.')] };
    const n = w.counters.instrument + 1, q = makeInstrument({ name: INSTRUMENTS[p.kind].label, ...p }, 'i' + String(n).padStart(3, '0'));
    if (typeof q.name !== 'string' || q.name.length > 120) return { ds: [diag('instrument.name', 'payload.name', 'Имя — строка до 120 знаков.')] };
    return { w: { ...w, instruments: [...w.instruments, q], counters: { ...w.counters, instrument: n } }, kind: 'instrument.added', who: q.body ? [q.body] : [], facts: { instrument: q.id, name: q.name, type: q.kind }, touched: [] };
  },
  'instrument.remove'(w, p) {
    const q = w.instruments.find((x) => x.id === p?.id);
    if (!q) return { ds: [diag('instrument.missing', 'payload.id', `Прибора «${p?.id}» нет.`)] };
    return { w: { ...w, instruments: w.instruments.filter((x) => x !== q) }, kind: 'instrument.removed', who: [], facts: { instrument: q.id, name: q.name, records: q.log.length }, touched: [] };
  },
  'param.set'(w, p) {
    const bad = checkParam(w.profile, p?.name, p?.value, 'payload.value');
    if (bad) return { ds: [bad] };
    const params = { ...w.params, [p.name]: typeof p.value === 'number' ? p.value + 0 : p.value };
    const entities = w.entities.map((b) => derive(b, params));
    if (p.name === 'evolution' && p.value === 'on') {
      const ds = entities.flatMap((b) => checkBody(b, entities, params, `entities.${b.id}`));
      if (ds.length) return { ds: [{ ...ds[0], message: `Эволюцию нельзя включить: «${bodyOf(w, ds[0].path.split('.')[1])?.name}». ${ds[0].message}` }] };
    }
    return { w: { ...w, params, entities }, kind: 'param.changed', who: [], facts: { name: p.name, before: w.params[p.name], after: p.value }, touched: 'all' };
  },
  'task.start'(w, p) {
    const def = Object.hasOwn(TASKS, p?.kind) ? TASKS[p.kind] : null;
    if (!def) return { ds: [diag('task.unknown', 'payload.kind', `Нет задания «${p?.kind}».`)] };
    const ds = def.check(w, p.args ?? {});
    if (ds.length) return { ds };
    const n = w.counters.attempt + 1;
    const task = { attempt: 'a' + String(n).padStart(3, '0'), kind: p.kind, args: p.args ?? {}, status: 'active', reason: null, startTick: w.tick, endTick: null, progress: def.begin(w, p.args ?? {}) };
    const old = w.tasks.find((t) => t.status === 'active');
    const tasks = w.tasks.map((t) => (t.status === 'active' ? { ...t, status: 'cancelled', reason: 'Начата другая попытка', endTick: w.tick } : t));
    return { w: { ...w, tasks: [...tasks, task], counters: { ...w.counters, attempt: n } }, kind: 'task.started', who: [], facts: { attempt: task.attempt, task: p.kind }, touched: [], before: old ? [{ kind: 'task.cancelled', facts: { attempt: old.attempt, reason: 'Начата другая попытка' } }] : [] };
  },
  'task.cancel'(w) {
    const t = w.tasks.find((x) => x.status === 'active');
    if (!t) return { ds: [diag('task.none', 'kind', 'Нет идущего задания.')] };
    return { w: { ...w, tasks: w.tasks.map((x) => (x === t ? { ...x, status: 'cancelled', reason: 'Отменено игроком', endTick: w.tick } : x)) }, kind: 'task.cancelled', who: [], facts: { attempt: t.attempt }, touched: [] };
  },
};

export const byOrder = (a, b) => a.tick - b.tick || a.seq - b.seq || cmpId(a.id, b.id);

/**
 * Записать событие. Причины — то, что последним меняло участников (w.trace), плюс переданные явно.
 * fraction — доля такта, на которой оно случилось; because — тело, от которого зависит исход.
 */
export function pushEvent(w, { because, fraction, ...e }) {
  const n = w.counters.event + 1, id = 'e' + String(n).padStart(6, '0'), who = e.participants ?? [];
  const causes = [...new Set([...(e.causes ?? []), ...who.map((b) => w.trace[b]), ...[because].flat().map((b) => b && w.trace[b])].filter(Boolean))];
  const event = { id, tick: w.tick, time: timeOf(w) - (fraction === undefined ? 0 : (1 - fraction) * w.step.num / w.step.den), participants: [], visibility: 'all', ...e, causes };
  const quiet = e.kind.startsWith('task.') || e.kind.startsWith('signal.') || !who.length;
  return [{ ...w, counters: { ...w.counters, event: n }, trace: quiet ? w.trace : { ...w.trace, ...Object.fromEntries(who.map((b) => [b, id])) } }, event];
}

function one(w, cmd) {
  const h = Object.hasOwn(HANDLERS, cmd.kind) ? HANDLERS[cmd.kind] : null;
  if (!h) return { ds: [diag('command.kind', 'kind', `Неизвестная команда «${cmd.kind}».`)] };
  if (!(ROLES[w.party.role] ?? (() => false))(w, cmd.kind)) return { ds: [diag('command.role', 'kind', 'Эта роль не может вмешиваться после старта.', 'Создайте ветвь или смените роль.')] };
  return h(w, cmd.payload);
}

/** Применить одну команду к текущему такту. При отказе мир возвращается тем же объектом. */
function execute(w0, cmd) {
  const list = cmd.kind === 'batch' ? cmd.payload?.commands : [cmd];
  if (!Array.isArray(list) || !list.length) return { w: w0, events: [], ds: [diag('command.batch', 'payload.commands', 'Пакет пуст.')] };
  let w = w0;
  const events = [], touched = new Set();
  let all = false;
  for (let i = 0; i < list.length; i++) {
    if (list[i]?.kind === 'batch') return { w: w0, events: [], ds: [diag('command.batch', `payload.commands[${i}]`, 'Пакеты не вкладываются.')] };
    const r = one(w, list[i] ?? {});
    if (r.ds) return { w: w0, events: [], ds: r.ds.map((d) => (cmd.kind === 'batch' ? { ...d, path: `payload.commands[${i}].${d.path}` } : d)) };
    w = r.w;
    if (r.touched === 'all') all = true; else r.touched.forEach((id) => touched.add(id));
    let e;
    for (const f of r.before ?? []) { [w, e] = pushEvent(w, { phase: 'commands', ruleId: 'command.' + list[i].kind, origin: 'author', ...f }); events.push(e); }
    [w, e] = pushEvent(w, { phase: 'commands', kind: r.kind, participants: r.who, ruleId: 'command.' + list[i].kind, origin: 'author', facts: { ...r.facts, command: cmd.id } });
    events.push(e);
  }
  if (all || touched.size) {
    // вмешательство меняет законы сохранения: разность уходит во внешний счёт
    const q0 = invariants(w0.entities, w0.params.G, w0.params.epsilon), q1 = invariants(w.entities, w.params.G, w.params.epsilon), ext = w.ledger.external;
    w = withReference({ ...w, ledger: { ...w.ledger, external: {
      energy: ext.energy + q1.energy + q1.heat - q0.energy - q0.heat, mass: ext.mass + q1.mass - q0.mass,
      momentum: add(ext.momentum, sub(q1.momentum, q0.momentum)), angular: add(ext.angular, sub(q1.angular, q0.angular)),
    } } });
    const r = touchTasks(w, all ? null : touched);
    w = { ...w, tasks: r.tasks };
    for (const f of r.events) { let e; [w, e] = pushEvent(w, { phase: 'commands', ...f, origin: 'law', causes: events.map((x) => x.id) }); events.push(e); }
  }
  return { w: { ...w, revision: w0.revision + 1, halted: null, applied: [...w.applied, cmd.id] }, events, ds: [] };
}

/** Своя копия: чужой объект мог бы измениться после приёма. Заодно отсекает всё, что не переживёт файл. */
export function ownCopy(v, depth = 0) {
  if (depth > 32) return null;
  if (v === null || typeof v === 'string' || typeof v === 'boolean' || typeof v === 'number') return v;
  if (Array.isArray(v)) return v.map((x) => ownCopy(x, depth + 1));
  if (typeof v !== 'object') return null;
  return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, ownCopy(x, depth + 1)]));
}
const finite = (v) => (typeof v === 'number' ? Number.isFinite(v) : v === null || typeof v !== 'object' || Object.values(v).every(finite));

const validShape = (c) => c && typeof c.id === 'string' && Number.isSafeInteger(c.tick) && Number.isFinite(c.seq) && typeof c.kind === 'string';

/**
 * Принять команды. Команда на текущий такт исполняется сразу (в том числе на паузе), на будущий — ждёт в очереди.
 * @returns {{world, events, diagnostics, accepted: string[]}}
 */
export function apply(world, commands) {
  let w = world;
  const events = [], diagnostics = [], accepted = [];
  const refuse = (c, d) => diagnostics.push({ ...d, command: c?.id ?? null });
  const good = commands.map(ownCopy).filter((c) => validShape(c) || (refuse(c, diag('command.shape', '', 'У команды должны быть id, такт, номер и вид.')), false));
  for (const c of [...good].sort(byOrder)) {
    if (!finite(c)) { refuse(c, diag('command.number', 'payload', 'В команде есть не конечное число.')); continue; }
    if (w.applied.includes(c.id) || w.pending.some((p) => p.id === c.id)) { refuse(c, diag('command.duplicate', 'id', `Команда «${c.id}» уже принята.`, undefined, 'warning')); continue; }
    if (c.branchId && c.branchId !== w.branchId) { refuse(c, diag('command.branch', 'branchId', `Команда адресована ветви «${c.branchId}», а не «${w.branchId}».`)); continue; }
    if (c.tick < w.tick) { refuse(c, diag('command.late', 'tick', `Такт ${c.tick} уже прошёл (сейчас ${w.tick}).`, 'Создайте ветвь из этого такта.')); continue; }
    if (c.tick > w.tick) {
      const { branchId, ...rest } = c; // eslint-disable-line no-unused-vars -- очередь переходит в ветви, адрес ветви ей не нужен
      w = { ...w, revision: w.revision + 1, pending: [...w.pending, rest].sort(byOrder) }; accepted.push(c.id); continue;
    }
    const r = execute(w, c);
    w = r.w;
    if (r.ds.length) r.ds.forEach((d) => refuse(c, d)); else accepted.push(c.id);
    events.push(...r.events);
  }
  return { world: w, events, diagnostics, accepted };
}

/** Фаза 1 шага: исполнить созревшие команды очереди. */
export function runPending(w) {
  if (!w.pending.length || w.pending[0].tick > w.tick) return { world: w, events: [], diagnostics: [] };
  const due = w.pending.filter((c) => c.tick <= w.tick);
  const r = apply({ ...w, pending: w.pending.filter((c) => c.tick > w.tick) }, due);
  return { world: r.world, events: r.events, diagnostics: r.diagnostics };
}

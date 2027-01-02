// История: ветви, контрольные точки, повтор. Точка — ссылка на неизменяемый мир, поэтому почти ничего не стоит.
import { apply, ownCopy } from '../core/commands.js';
import { step } from '../core/step.js';
import { physicalHash } from '../core/world.js';
import { createRecorder } from './recorder.js';
import { branchWorld } from './reseed.js';

/** Больше ветвей в опыте не бывает: столько же читает файл. */
export const MAX_BRANCHES = 256;

export const CHECKPOINT_EVERY = 2400;
const MAX_MARKS = 400,
  MAX_EVENTS = 20000;

const branchOf = (world, meta) => ({
  ...meta,
  root: world,
  head: world,
  log: [],
  marks: [world],
  events: [],
  droppedEvents: 0,
  recorder: createRecorder(world),
  sealed: false,
});

export function createTimeline(world, name = 'Исходная') {
  const id = 'main',
    w = { ...world, branchId: id };
  return {
    counter: 0,
    active: id,
    branches: new Map([
      [
        id,
        branchOf(w, {
          id,
          name,
          parent: null,
          forkTick: w.tick,
          forkRevision: w.revision,
          forkHash: physicalHash(w),
          change: null,
        }),
      ],
    ]),
  };
}

export const activeBranch = tl => tl.branches.get(tl.active);

function mark(b) {
  if (b.marks[b.marks.length - 1] === b.head) return;
  b.marks.push(b.head);
  // квота: убираем каждую вторую промежуточную точку, корень и последняя остаются; всё убранное восстановимо повтором
  if (b.marks.length > MAX_MARKS)
    b.marks = b.marks.filter((m, i, all) => i === 0 || i === all.length - 1 || i % 2 === 0);
}

function keep(b, events) {
  if (!events.length) return;
  b.events.push(...events);
  if (b.events.length > MAX_EVENTS) {
    const n = b.events.length - MAX_EVENTS;
    b.events.splice(0, n);
    b.droppedEvents += n;
  }
}

/** Продвинуть голову ветви. shouldStop проверяется между тактами. */
export function advance(tl, ticks, shouldStop) {
  const b = activeBranch(tl);
  let done = 0,
    diagnostics = [],
    events = [],
    ok = true;
  while (done < ticks && !shouldStop?.(done)) {
    const r = step(b.head);
    b.head = r.world;
    if (r.events.length) {
      keep(b, r.events);
      events.push(...r.events);
    }
    if (r.diagnostics.length) diagnostics = r.diagnostics;
    if (!r.ok) {
      ok = false;
      break;
    }
    done++;
    b.recorder.sample(b.head);
    if (b.head.tick % CHECKPOINT_EVERY === 0 || r.events.length) mark(b);
  }
  return { done, ok, events, diagnostics };
}

/** Все виды команд внутри одной: в пакетах и в посылках внутрь области. */
const kindsIn = (c, depth = 0) =>
  !c || typeof c !== 'object' || depth > 8
    ? []
    : [
        c.kind,
        ...(c.kind === 'batch' && Array.isArray(c.payload?.commands)
          ? c.payload.commands.flatMap(x => kindsIn(x, depth + 1))
          : []),
        ...(c.kind === 'domain.command' ? kindsIn(c.payload?.command, depth + 1) : []),
      ];

/** Команда к голове активной ветви. Перед вмешательством ставится точка. */
export function issue(tl, source) {
  const command = ownCopy(source);
  const b = activeBranch(tl);
  // смена парадигмы — всегда новая ветвь: прежняя история остаётся такой, какой была
  const kinds = kindsIn(command),
    reform = kinds.includes('net.reform'),
    later = Number.isFinite(command?.tick) && command.tick > b.head.tick;
  // закон из файла — до старта либо в начале новой ветви: прежняя история остаётся при своих законах
  if (
    kinds.some(k => k === 'law.install' || k === 'law.remove') &&
    (later || !(b.parent ? b.head.tick === b.forkTick : b.head.tick === b.root.tick))
  )
    return {
      world: b.head,
      events: [],
      accepted: [],
      diagnostics: [
        {
          code: 'law.branch',
          path: 'kind',
          severity: 'error',
          message: 'Закон ставится до старта или в начале новой ветви.',
          fix: 'Создайте копию и поставьте закон в ней.',
          command: command.id ?? null,
        },
      ],
    };
  if (reform && (later || !b.parent || b.log.length || b.head.tick !== b.forkTick))
    return {
      world: b.head,
      events: [],
      accepted: [],
      diagnostics: [
        {
          code: 'net.branch',
          path: 'kind',
          severity: 'error',
          message: 'Парадигма меняется только в начале новой ветви.',
          fix: 'Создайте копию и смените парадигму в ней.',
          command: command.id ?? null,
        },
      ],
    };
  const before = b.head,
    r = apply(before, [{ ...command, branchId: b.id }]);
  if (r.accepted.length) {
    mark(b);
    b.log.push({ tick: before.tick, revision: before.revision, command: { ...command, branchId: b.id } });
    b.head = r.world;
    mark(b);
    b.recorder.sample(b.head, true);
  }
  keep(b, r.events);
  return r;
}

const atOrBefore = (w, tick, revision) => w.tick < tick || (w.tick === tick && w.revision <= revision);

/** Мир ветви на такте (по умолчанию — после всех правок этого такта). Считается повтором от ближайшей точки. */
export function worldAt(tl, branchId, tick, revision = Infinity) {
  const b = tl.branches.get(branchId);
  if (!b || !(tick <= b.head.tick)) return null;
  if (b.parent && (tick < b.forkTick || (tick === b.forkTick && revision < b.root.revision)))
    return worldAt(tl, b.parent, tick, revision);
  if (tick < b.root.tick) return null;
  let w = b.root;
  for (const m of b.marks)
    if (atOrBefore(m, tick, revision)) w = m;
    else break;
  return replay(w, b.log, tick, revision).world;
}

/** Повторить журнал команд от мира w до (tick, revision). Событий в историю не добавляет. */
export function replay(w, log, tick, revision = Infinity, onTick) {
  const job = replaySteps(w, log, tick, revision, onTick);
  for (;;) {
    const s = job.next();
    if (s.done) return s.value;
  }
}
/** Тот же повтор порциями: каждые 64 такта отдаёт номер такта. onTick(мир, правка?, события). */
export function* replaySteps(w, log, tick, revision = Infinity, onTick) {
  let i = 0;
  while (i < log.length && (log[i].tick < w.tick || (log[i].tick === w.tick && log[i].revision < w.revision))) i++;
  for (;;) {
    while (i < log.length && log[i].tick === w.tick && (w.tick < tick || w.revision < revision)) {
      const r = apply(w, [{ ...log[i].command, branchId: w.branchId }]);
      w = r.world;
      i++;
      onTick?.(w, true, r.events);
    }
    if (w.tick >= tick) return { world: w, ok: true };
    const r = step(w);
    w = r.world;
    if (!r.ok) return { world: w, ok: false, diagnostics: r.diagnostics };
    onTick?.(w, false, r.events);
    if (w.tick % 64 === 0) yield w.tick;
  }
}

/** Новая ветвь из любой доступной точки; родитель не меняется. */
export function fork(tl, { from = tl.active, tick, revision, name, change = null, noise = 'common' }) {
  if (tl.branches.size >= MAX_BRANCHES) return null;
  const src = tl.branches.get(from);
  const at = worldAt(tl, from, tick ?? src?.head.tick, revision);
  if (!at) return null;
  const id = 'v' + String(++tl.counter).padStart(2, '0');
  const world = branchWorld(at, id, noise);
  // точка до развилки принадлежит предку
  let parent = from;
  while (tl.branches.get(parent).parent && at.tick < tl.branches.get(parent).forkTick)
    parent = tl.branches.get(parent).parent;
  const b = branchOf(world, {
    id,
    name: name ?? `Ветвь ${tl.counter}`,
    parent,
    forkTick: at.tick,
    forkRevision: at.revision,
    forkHash: physicalHash(world),
    change,
    noise,
  });
  tl.branches.set(id, b);
  tl.active = id;
  return b;
}

/** Удалить ветвь можно, только если от неё ничего не отходит. */
export function removeBranch(tl, id) {
  const b = tl.branches.get(id);
  if (!b || !b.parent || [...tl.branches.values()].some(o => o.parent === id)) return false;
  tl.branches.delete(id);
  if (tl.active === id) tl.active = b.parent;
  return true;
}

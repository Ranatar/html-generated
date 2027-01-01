// Один такт: либо целиком новый мир, либо прежний с описанием сбоя.
import { runPending, pushEvent } from './commands.js';
import { sortedBodies, stepLength, withReference } from './world.js';
import { accelerations, SimError } from '../systems/gravity.js';
import { applyKicks } from '../systems/kicks.js';
import { resolveContacts } from '../systems/contacts.js';
import { runTasks } from '../scenarios/tasks.js';
import { bodyId } from './ids.js';
import { diag } from '../laws/params.js';

// Ускорение в конце такта нужно в начале следующего. Это кеш, а не состояние: после загрузки оно пересчитывается
// из тех же положений в том же порядке и совпадает до бита.
const accCache = new WeakMap();

/** @returns {{world, events, diagnostics, ok: boolean}} */
export function step(w0) {
  if (w0.halted) return { world: w0, events: [], diagnostics: [diag(w0.halted.code, '', w0.halted.message)], ok: false };
  try {
    return advance(w0);
  } catch (err) {
    if (!(err instanceof SimError)) throw err;
    return { world: { ...w0, halted: { code: err.code, message: err.message, tick: w0.tick, facts: err.facts } }, events: [], diagnostics: [diag(err.code, '', err.message, 'Измените условия или создайте ветвь из более раннего такта.')], ok: false };
  }
}

function advance(w0) {
  const events = [];
  // 1. Команды этого такта
  const pend = runPending(w0);
  let w = pend.world;
  events.push(...pend.events);
  const { G, epsilon, noiseSigma, contact } = w.params;
  const h = stepLength(w), half = h / 2;
  // 2. Динамика: velocity Verlet по общему снимку
  const start = sortedBodies(w.entities);
  let ledger = w.ledger, bodies = start;
  let acc = accCache.get(start)?.get(w.params);
  if (!acc) acc = accelerations(start, G, epsilon);
  if (noiseSigma > 0) {
    ledger = { ...ledger, external: { ...ledger.external } };
    bodies = applyKicks(bodies, { seed: w.seed, tick: w.tick, sigma: noiseSigma, h, ledger });
  }
  bodies = bodies.map((b, i) => {
    const v = [b.v[0] + acc[i * 3] * half + 0, b.v[1] + acc[i * 3 + 1] * half + 0, b.v[2] + acc[i * 3 + 2] * half + 0];
    return { ...b, v, x: [b.x[0] + v[0] * h + 0, b.x[1] + v[1] * h + 0, b.x[2] + v[2] * h + 0] };
  });
  // 3. Столкновения — до пересчёта сил, чтобы сила наложенных тел никогда не вычислялась
  let counter = w.counters.body;
  const hit = resolveContacts(start, bodies, contact, () => bodyId(++counter));
  bodies = hit.bodies;
  acc = accelerations(bodies, G, epsilon);
  bodies = bodies.map((b, i) => ({ ...b, v: [b.v[0] + acc[i * 3] * half + 0, b.v[1] + acc[i * 3 + 1] * half + 0, b.v[2] + acc[i * 3 + 2] * half + 0] }));
  for (const b of bodies) {
    if (!Number.isFinite(b.x[0] + b.x[1] + b.x[2] + b.v[0] + b.v[1] + b.v[2])) throw new SimError('number.overflow', `Положение или скорость тела «${b.name}» вышли за пределы чисел.`, { id: b.id });
  }
  w = { ...w, tick: w.tick + 1, entities: bodies, ledger, counters: { ...w.counters, body: counter } };
  for (const m of hit.merges) {
    let e;
    [w, e] = pushEvent(w, {
      phase: 'contacts', kind: 'body.merged', participants: [m.a, m.b, m.id], ruleId: 'contact.merge', origin: 'law',
      facts: { fraction: m.t, parents: m.parents.map((p) => ({ id: p.id, name: p.name, m: p.m })), result: m.id, mass: m.body.m, heat: m.body.heat - m.parents[0].heat - m.parents[1].heat },
    });
    events.push(e);
  }
  if (hit.merges.length) w = withReference(w);
  // 6. Задания
  if (w.tasks.some((t) => t.status === 'active')) {
    const r = runTasks(w, hit.merges);
    w = { ...w, tasks: r.tasks };
    for (const f of r.events) { let e; [w, e] = pushEvent(w, { phase: 'tasks', ...f, origin: 'law' }); events.push(e); }
  }
  accCache.set(w.entities, new WeakMap([[w.params, acc]]));
  return { world: w, events, diagnostics: pend.diagnostics, ok: true };
}

/** Много тактов подряд; останавливается на сбое или по условию until(result). */
export function run(world, ticks, until) {
  let w = world;
  const events = [];
  for (let i = 0; i < ticks; i++) {
    const r = step(w);
    w = r.world;
    if (r.events.length) events.push(...r.events);
    if (!r.ok || until?.(r)) return { world: w, events, ok: r.ok, diagnostics: r.diagnostics };
  }
  return { world: w, events, ok: true, diagnostics: [] };
}

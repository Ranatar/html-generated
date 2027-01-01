// Один такт: либо целиком новый мир, либо прежний с описанием сбоя.
import { runPending, pushEvent } from './commands.js';
import { sortedBodies, stepLength, withReference, LIMITS } from './world.js';
import { accelerations, SimError } from '../systems/gravity.js';
import { applyKicks } from '../systems/kicks.js';
import { resolveContacts } from '../systems/contacts.js';
import { runTasks } from '../scenarios/tasks.js';
import { bodyId } from './ids.js';
import { diag } from '../laws/params.js';

/** Предел ошибки энергии в долях K + |U|: дальше счёт не описывает заданный мир, и мир останавливается. */
const ENERGY_LIMIT = 0.1;

// Ускорение в конце такта нужно в начале следующего. Это кеш, а не состояние: после загрузки оно пересчитывается
// из тех же положений в том же порядке и совпадает до бита.
const fieldCache = new WeakMap();
const fieldOf = (bodies, G, epsilon) => { const sum = { potential: 0, stiffness: 0 }; sum.acc = accelerations(bodies, G, epsilon, sum); return sum; };

/** Такт делится не более чем на 256 частей; подшаг не длиннее 1/60 обратной частоты сближения. */
const MAX_SUB = 256, STEP_RATIO = 60;
function substep(stiffness, h, at) {
  const need = h * Math.sqrt(stiffness) * STEP_RATIO;
  let size = MAX_SUB;
  while (size > 1 && (MAX_SUB / size < need || at % size)) size /= 2;
  return size;
}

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
  const h = stepLength(w);
  // 2. Динамика: velocity Verlet по общему снимку
  const start = sortedBodies(w.entities);
  let ledger = w.ledger, bodies = start, counter = w.counters.body;
  let field = fieldCache.get(start)?.get(w.params) ?? fieldOf(start, G, epsilon);
  if (noiseSigma > 0) {
    ledger = { ...ledger, external: { ...ledger.external } };
    bodies = applyKicks(bodies, { seed: w.seed, tick: w.tick, sigma: noiseSigma, h, ledger });
  }
  const merges = [];
  // такт делится на подшаги только при сближении; границы подшагов кратны h/MAX_SUB и зависят лишь от состояния
  for (let at = 0; at < MAX_SUB;) {
    const size = substep(field.stiffness, h, at), dt = h * size / MAX_SUB, half = dt / 2, acc = field.acc, from = bodies;
    bodies = bodies.map((b, i) => {
      const v = [b.v[0] + acc[i * 3] * half + 0, b.v[1] + acc[i * 3 + 1] * half + 0, b.v[2] + acc[i * 3 + 2] * half + 0];
      return { ...b, v, x: [b.x[0] + v[0] * dt + 0, b.x[1] + v[1] * dt + 0, b.x[2] + v[2] * dt + 0] };
    });
    // 3. Столкновения — до пересчёта сил, чтобы сила наложенных тел никогда не вычислялась
    const hit = resolveContacts(from, bodies, contact, () => bodyId(++counter));
    for (const m of hit.merges) merges.push({ ...m, t: (at + m.t * size) / MAX_SUB });
    bodies = hit.bodies;
    field = fieldOf(bodies, G, epsilon);
    const next = field.acc;
    bodies = bodies.map((b, i) => ({ ...b, v: [b.v[0] + next[i * 3] * half + 0, b.v[1] + next[i * 3 + 1] * half + 0, b.v[2] + next[i * 3 + 2] * half + 0] }));
    at += size;
  }
  for (const b of bodies) {
    if (!(b.x.every((c) => Math.abs(c) <= LIMITS.coord) && b.v.every((c) => Math.abs(c) <= LIMITS.speed) && b.m <= LIMITS.mass)) throw new SimError('number.range', `Тело «${b.name}» вышло за допустимые пределы положения, скорости или массы.`, { id: b.id });
  }
  if (!merges.length) {
    let kinetic = 0;
    for (const b of bodies) kinetic += 0.5 * b.m * (b.v[0] * b.v[0] + b.v[1] * b.v[1] + b.v[2] * b.v[2]);
    const error = kinetic + field.potential - w.reference.energy - (ledger.external.energy - w.reference.external.energy);
    if (Math.abs(error) > ENERGY_LIMIT * (kinetic - field.potential)) throw new SimError('balance.energy', 'Энергия перестала сохраняться: тела сблизились сильнее, чем позволяет длина такта.', { error });
  }
  w = { ...w, tick: w.tick + 1, entities: bodies, ledger, counters: { ...w.counters, body: counter } };
  for (const m of merges) {
    let e;
    [w, e] = pushEvent(w, {
      phase: 'contacts', kind: 'body.merged', participants: [m.a, m.b, m.id], ruleId: 'contact.merge', origin: 'law',
      facts: { fraction: m.t, parents: m.parents.map((p) => ({ id: p.id, name: p.name, m: p.m })), result: m.id, mass: m.body.m, heat: m.body.heat - m.parents[0].heat - m.parents[1].heat },
    });
    events.push(e);
  }
  if (merges.length) w = withReference(w);
  // 6. Задания
  if (w.tasks.some((t) => t.status === 'active')) {
    const r = runTasks(w, merges);
    w = { ...w, tasks: r.tasks };
    for (const f of r.events) { let e; [w, e] = pushEvent(w, { phase: 'tasks', ...f, origin: 'law' }); events.push(e); }
  }
  fieldCache.set(w.entities, new WeakMap([[w.params, field]]));
  return { world: w, events, diagnostics: pend.diagnostics, ok: true };
}

/** Много тактов подряд; останавливается на сбое или по условию until(result). */
export function run(world, ticks, until) {
  let w = world;
  const events = [], diagnostics = [];
  for (let i = 0; i < ticks; i++) {
    const r = step(w);
    w = r.world;
    if (r.events.length) events.push(...r.events);
    if (r.diagnostics.length) diagnostics.push(...r.diagnostics);
    if (!r.ok || until?.(r)) return { world: w, events, ok: r.ok, diagnostics };
  }
  return { world: w, events, ok: true, diagnostics };
}

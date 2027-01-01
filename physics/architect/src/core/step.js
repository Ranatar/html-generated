// Один такт: либо целиком новый мир, либо прежний с описанием сбоя.
import { runPending, pushEvent } from './commands.js';
import { sortedBodies, stepLength, settle, LIMITS } from './world.js';
import { stepCosmos } from './cosmos.js';
import { fieldOf, SimError } from '../systems/gravity.js';
import { applyKicks } from '../systems/kicks.js';
import { resolveContacts } from '../systems/contacts.js';
import { refine, sourcesOf } from '../systems/dust.js';
import { runStars } from '../systems/stars.js';
import { runQuasars } from '../systems/quasars.js';
import { runClouds, shed } from '../systems/clouds.js';
import { runGalaxies } from '../systems/galaxies.js';
import { runClimate } from '../systems/climate.js';
import { deliver, EMITTERS } from '../observation/signals.js';
import { COMPACT } from '../laws/components.js';
import { runTasks } from '../scenarios/tasks.js';
import { bodyId } from './ids.js';
import { diag } from '../laws/params.js';

/** Предел ошибки энергии в долях K + |U| (не меньше опорного значения: после слияния энергии почти не остаётся): дальше счёт не описывает заданный мир, и мир останавливается. */
const ENERGY_LIMIT = 0.1;

// Ускорение в конце такта нужно в начале следующего. Это кеш, а не состояние: после загрузки оно пересчитывается
// из тех же положений в том же порядке и совпадает до бита.
const fieldCache = new WeakMap();
const cachedField = (bodies, params) => fieldCache.get(bodies)?.get(params) ?? fieldOf(bodies, params);
/** Потенциальная энергия мира, если она уже посчитана тактом: прямая сумма для тысяч тел дорога. */
export const knownPotential = (w) => fieldCache.get(w.entities)?.get(w.params)?.potential;

/** Такт делится не более чем на 256 частей; подшаг не длиннее 1/60 обратной частоты сближения. */
const MAX_SUB = 256, STEP_RATIO = 60;
function substep(stiffness, h, at) {
  const need = h * Math.sqrt(stiffness) * STEP_RATIO;
  let size = MAX_SUB;
  while (size > 1 && (MAX_SUB / size < need || at % size)) size /= 2;
  return size;
}
const kineticOf = (bodies) => { let k = 0; for (const b of bodies) if (b.m > 0) k += 0.5 * b.m * (b.v[0] * b.v[0] + b.v[1] * b.v[1] + b.v[2] * b.v[2]); return k; };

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
  const emit = (f) => { let e; [w, e] = pushEvent(w, { origin: 'law', ...f }); events.push(e); return e; };
  // 1. Команды этого такта
  const pend = runPending(w0);
  let w = pend.world;
  events.push(...pend.events);
  const { params } = w, h = stepLength(w);
  // 2. Динамика: velocity Verlet по общему снимку
  const start = sortedBodies(w.entities);
  let ledger = w.ledger, bodies = start, counter = w.counters.body;
  const newId = () => bodyId(++counter);
  let field = cachedField(start, params);
  const startEnergy = kineticOf(start) + field.potential, external0 = ledger.external.energy;
  if (params.noiseSigma > 0) {
    ledger = { ...ledger, external: { ...ledger.external } };
    bodies = applyKicks(bodies, { seed: w.seed, tick: w.tick, sigma: params.noiseSigma, h, ledger });
  }
  const merges = [];
  // такт делится на подшаги только при сближении; границы подшагов кратны h/MAX_SUB и зависят лишь от состояния
  for (let at = 0; at < MAX_SUB;) {
    const size = substep(field.stiffness, h, at), dt = h * size / MAX_SUB, half = dt / 2, acc = field.acc, from = bodies;
    // трассер, которому этот подшаг велик, идёт своими мелкими шагами; на массивные тела это не влияет
    const fine = new Set();
    for (let i = 0; i < from.length; i++) if (from[i].m === 0 && dt * Math.sqrt(field.dust[i]) * STEP_RATIO > 1) fine.add(from[i].id);
    bodies = bodies.map((b, i) => {
      if (fine.has(b.id)) return b;
      const v = [b.v[0] + acc[i * 3] * half + 0, b.v[1] + acc[i * 3 + 1] * half + 0, b.v[2] + acc[i * 3 + 2] * half + 0];
      return { ...b, v, x: [b.x[0] + v[0] * dt + 0, b.x[1] + v[1] * dt + 0, b.x[2] + v[2] * dt + 0] };
    });
    // 3. Столкновения — до пересчёта сил, чтобы сила наложенных тел никогда не вычислялась
    const pass = fine.size ? sourcesOf(from, bodies) : null, coarse = (list) => (fine.size ? list.filter((b) => !fine.has(b.id)) : list);
    const hit = resolveContacts(coarse(from), coarse(bodies), params, newId), caught = [];
    bodies = hit.bodies;
    if (fine.size) {
      const own = [];
      for (const b of from) {
        if (!fine.has(b.id)) continue;
        const r = refine(b, pass, { dt, parts: size, G: params.G, epsilon: params.epsilon, ratio: STEP_RATIO });
        if (r.body) { own.push(r.body); continue; }
        let id = r.hit.by; // поглотитель мог за этот же подшаг сам слиться с другим телом
        for (const m of hit.merges) if (!m.dust && (m.a === id || m.b === id)) id = m.id;
        const body = bodies.find((o) => o.id === id);
        caught.push({ t: r.hit.t, a: b.id, b: id, id, parents: [b, body], body, capture: false, dust: true });
      }
      bodies = sortedBodies([...bodies, ...own]);
    }
    for (const m of [...hit.merges, ...caught].sort((p, q) => p.t - q.t)) merges.push({ ...m, t: (at + m.t * size) / MAX_SUB });
    field = fieldOf(bodies, params);
    const next = field.acc;
    bodies = bodies.map((b, i) => (fine.has(b.id) ? b : { ...b, v: [b.v[0] + next[i * 3] * half + 0, b.v[1] + next[i * 3 + 1] * half + 0, b.v[2] + next[i * 3 + 2] * half + 0] }));
    at += size;
  }
  for (const b of bodies) {
    if (!(b.x.every((c) => Math.abs(c) <= LIMITS.coord) && b.v.every((c) => Math.abs(c) <= LIMITS.speed) && b.m <= LIMITS.mass)) throw new SimError('number.range', `Тело «${b.name}» вышло за допустимые пределы положения, скорости или массы.`, { id: b.id });
  }
  const kinetic = kineticOf(bodies), moved = kinetic + field.potential;
  const real = merges.filter((m) => !m.dust);
  // потеря механической энергии при слияниях — не ошибка счёта: она записывается в обмен
  let exchange = ledger.exchange + (real.length ? moved - startEnergy - (ledger.external.energy - external0) : 0);
  const ref = w.reference, error = moved - ref.energy - (ledger.external.energy - ref.external.energy) - (exchange - ref.exchange);
  if (!real.length && Math.abs(error) > ENERGY_LIMIT * Math.max(kinetic - field.potential, ref.scale)) throw new SimError('balance.energy', 'Энергия перестала сохраняться: тела сблизились сильнее, чем позволяет длина такта.', { error });

  // 4. Вещество: выброс удара, звёзды, ядра, газ, галактики. Входы этапа — выходы предыдущего
  const born = [], found = [];
  const swap = (b) => { bodies = bodies.map((o) => (o.id === b.id ? b : o)); };
  const shots = new Map();
  if (params.contact === 'eject') for (const m of real) {
    const b = !m.capture && bodies.find((o) => o.id === m.id), lost = b ? params.ejectFraction * b.m : 0;
    if (!(lost > 0)) continue;
    const heat = Math.max(0, m.body.heat - m.parents[0].heat - m.parents[1].heat), share = params.ejectFraction * heat, id = newId();
    const [left, cloud] = shed(b, lost, id, { size: Math.max(b.r, 1e-9), speed: Math.sqrt(2 * share / lost), temperature: 1e4, heat: share, metal: 0.05, name: `Выброс: ${b.name}` });
    swap(left.star ? { ...left, star: { ...left.star, fuel: Math.min(left.m, left.star.fuel) } } : left.quasar ? { ...left, quasar: { ...left.quasar, gas: Math.min(left.m, left.quasar.gas) } } : left);
    born.push(cloud); shots.set(m.id, { cloud: id, ejected: lost });
  }
  if (params.evolution === 'on') { const r = runStars(bodies, params, h, newId); bodies = r.bodies; born.push(...r.born); found.push(...r.events); }
  if (bodies.some((b) => b.quasar)) { const r = runQuasars(bodies, h); bodies = r.bodies; found.push(...r.events); }
  const gas = bodies.some((b) => b.cloud);
  if (gas) { const r = runClouds(bodies, params, h, newId); bodies = r.bodies; born.push(...r.born); found.push(...r.events); }
  const met = params.galaxyDrag === undefined ? { bodies, born: [], events: [], encounters: w.encounters } : runGalaxies(bodies, w.encounters, params, h, w.tick + 1, newId, start);
  bodies = met.bodies; born.push(...met.born); found.push(...met.events);
  const climate = runClimate(bodies, params, h);
  bodies = climate.bodies;
  // 5. Рождения: новое тело участвует в динамике со следующего такта
  if (born.length) bodies = sortedBodies([...bodies, ...born]);
  if (bodies.length > LIMITS.bodies) throw new SimError('bodies.limit', `Тел стало больше ${LIMITS.bodies}.`);
  if (gas || born.length || found.length || met.encounters.length) {
    field = fieldOf(bodies, params);
    exchange += kineticOf(bodies) + field.potential - moved;
  }
  w = { ...w, tick: w.tick + 1, entities: bodies, ledger: { ...ledger, exchange }, encounters: met.encounters, counters: { ...w.counters, body: counter } };
  for (const m of merges) {
    if (m.dust) { emit({ phase: 'contacts', kind: 'tracer.captured', participants: [m.parents[0].m === 0 ? m.a : m.b, m.id], ruleId: 'contact.merge', fraction: m.t, facts: { by: m.body.name } }); continue; }
    const heat = m.body.heat - m.parents[0].heat - m.parents[1].heat;
    const e = emit({
      phase: 'contacts', kind: 'body.merged', participants: [m.a, m.b, m.id], ruleId: 'contact.merge', fraction: m.t,
      facts: { fraction: m.t, capture: m.capture, parents: m.parents.map((p) => ({ id: p.id, name: p.name, kind: p.kind, m: p.m })), result: m.id, kind: m.body.kind, mass: m.body.m, heat, ...shots.get(m.id) },
    });
    if (m.parents.every((p) => COMPACT.has(p.kind))) emit({ phase: 'contacts', kind: 'compact.merged', participants: [m.a, m.b, m.id], ruleId: 'contact.merge', fraction: m.t, causes: [e.id], facts: { energy: heat, mass: m.body.m, at: m.body.x } });
  }
  for (const f of found) emit({ phase: 'matter', ...f });
  for (const f of climate.events) emit({ phase: 'climate', ...f });
  if (w.cosmos) {
    const record = (e) => { events.push(e); w = { ...w, counters: { ...w.counters, event: w.counters.event + 1 } }; };
    const r = stepCosmos(w.cosmos, { params, tick: w0.tick, h, emit, record, advance: step, settle }), ext = w.ledger.external;
    w = { ...w, cosmos: r.cosmos, ...(r.external > 0 ? { ledger: { ...w.ledger, external: { ...ext, mass: ext.mass + r.external } } } : {}) };
  }
  // прибор на теле, которое вошло в более крупное, погибает вместе с ним; на большем из двух — остаётся на преемнике
  const heirs = new Map();
  for (const m of real) heirs.set(m.parents[1].m > m.parents[0].m ? m.b : m.a, m.id);
  for (const e of met.events) if (e.kind === 'galaxy.merged') heirs.set(e.facts.parents[1].m > e.facts.parents[0].m ? e.participants[1] : e.participants[0], e.participants[2]);
  const was = new Map();
  if (heirs.size && w.instruments.some((q) => heirs.has(q.body))) w = { ...w, instruments: w.instruments.map((q) => { let id = q.body; while (heirs.has(id)) id = heirs.get(id); if (id !== q.body) was.set(q.id, q.body); return id === q.body ? q : { ...q, body: id }; }) };
  // 6. Сигналы: сначала уходят новые, затем доставляются прежние
  const at = new Map(bodies.map((b) => [b.id, b.x]));
  for (const e of events) {
    const s = EMITTERS[e.kind]?.(e);
    if (!s || !(s.strength > 0)) continue;
    const n = w.counters.signal + 1, x = e.facts.at ?? at.get(e.participants[0]);
    w = { ...w, counters: { ...w.counters, signal: n }, signals: [...w.signals, { id: 'g' + String(n).padStart(4, '0'), event: e.id, kind: s.kind, strength: s.strength, x, t: e.time }] };
  }
  const got = deliver(w, start, w0.tick, was);
  w = { ...w, signals: got.signals, instruments: got.instruments };
  for (const f of got.events) emit({ phase: 'signals', ...f });
  // 7. Задания
  if (w.tasks.some((t) => t.status === 'active')) {
    const r = runTasks(w, merges, events);
    w = { ...w, tasks: r.tasks };
    for (const f of r.events) emit({ phase: 'tasks', ...f });
  }
  // ссылка на причину нужна живым телам и тем источникам света, по которым планеты ещё остывают
  if (events.length) { const alive = new Set(bodies.flatMap((b) => (b.climate?.source ? [b.id, b.climate.source] : [b.id])).concat(w.cosmos ? [...w.cosmos.domains, ...(w.cosmos.grid?.halos ?? [])].map((d) => d.id) : [])); if (Object.keys(w.trace).some((id) => !alive.has(id))) w = { ...w, trace: Object.fromEntries(Object.entries(w.trace).filter(([id]) => alive.has(id))) }; }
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

// Один такт: либо целиком новый мир, либо прежний с описанием сбоя.
import { stepNet } from '../paradigms/index.js';
import { runPending, pushEvent } from './commands.js';
import { createWorld, sortedBodies, stepLength, settle, withHabitats, LIMITS } from './world.js';
import { stepCosmos, tagEvent } from './cosmos.js';
import { listen, runNested } from '../systems/nested.js';
import { applyLaws, runGauges } from '../systems/declared.js';
import { runExotic } from '../systems/exotic.js';
import { NEST_ACTIONS } from '../systems/nested-commands.js';
import { fieldOf, SimError } from '../systems/gravity.js';
import { applyKicks } from '../systems/kicks.js';
import { resolveContacts } from '../systems/contacts.js';
import { observe } from '../roles/study.js';
import { remember } from '../roles/project.js';
import { applyZones } from '../systems/zones.js';
import { gateHit, leaveGates, passGate } from '../systems/gates.js';
import { active, stringField, withStrings } from '../systems/strings.js';
import { present } from '../systems/structures.js';
import { refine, sourcesOf } from '../systems/dust.js';
import { runStars } from '../systems/stars.js';
import { runQuasars } from '../systems/quasars.js';
import { runClouds, shed } from '../systems/clouds.js';
import { runGalaxies } from '../systems/galaxies.js';
import { watch } from '../paradigms/collective.js';
import { cull, liveStep, sense } from '../systems/life.js';
import { runMinds } from '../systems/minds.js';
import { evict } from '../systems/evict.js';
import { makeGroup, makeSociety, runSociety } from '../systems/society.js';
import { lightSources, runClimate } from '../systems/climate.js';
import { deliver, EMITTERS } from '../observation/signals.js';
import { COMPACT } from '../laws/components.js';
import { runTasks } from '../scenarios/tasks.js';
import { bodyId, fromNested } from './ids.js';
import { add, cross, norm, scale, sub } from './vec.js';
import { diag } from '../laws/params.js';

/** Предел ошибки энергии в долях K + |U| (не меньше опорного значения: после слияния энергии почти не остаётся): дальше счёт не описывает заданный мир, и мир останавливается. */
const ENERGY_LIMIT = 0.1;

// Ускорение в конце такта нужно в начале следующего. Это кеш, а не состояние: после загрузки оно пересчитывается
// из тех же положений в том же порядке и совпадает до бита.
const fieldCache = new WeakMap();
const cachedField = (bodies, params, strings, make) => {
  const q = fieldCache.get(bodies)?.get(params);
  return q && q.strings === strings ? q.field : make(bodies);
};
/** Потенциальная энергия мира, если она уже посчитана тактом: прямая сумма для тысяч тел дорога. */
export const knownPotential = w => {
  const q = fieldCache.get(w.entities)?.get(w.params);
  return q && q.strings === w.structures?.strings ? q.field.potential : undefined;
};

/** На сколько подшагов был разбит последний такт; после открытия файла — неизвестно. */
export const knownSubsteps = w => fieldCache.get(w.entities)?.get(w.params)?.parts ?? null;

/** Такт делится не более чем на 256 частей; подшаг не длиннее 1/60 обратной частоты сближения. */
const MAX_SUB = 256,
  STEP_RATIO = 60;
function substep(stiffness, h, at) {
  const need = h * Math.sqrt(stiffness) * STEP_RATIO;
  let size = MAX_SUB;
  while (size > 1 && (MAX_SUB / size < need || at % size)) size /= 2;
  return size;
}
/** Коллективы среди групп (§8.4: материализм со слабой эмерджентностью): обмен — дошедшее сообщение или переданный запас. */
function watchGroups(w, happened, h, tell) {
  const { watch: seen, ...rest } = w,
    p = w.params;
  if (p.groupWatch !== 'on') return seen ? rest : w; // ход мира не меняется ни в том, ни в другом случае
  const hits = happened.flatMap(e =>
      e.kind === 'message.received'
        ? [[e.facts.from, e.participants[0]]]
        : e.kind === 'group.shared'
          ? [[e.participants[0], e.participants[1]]]
          : []
    ),
    by = new Map(w.society.groups.map(g => [g.id, g]));
  const memory = members => new Set(members.flatMap(id => by.get(id).archive.map(r => r.id))).size;
  return {
    ...w,
    watch: watch(seen, {
      ids: [...by.keys()],
      hits,
      memory,
      at: p.watchAt,
      time: p.watchTime,
      tau: p.watchFlow,
      h,
      t: w.tick * h,
      emit: (kind, participants, facts) => tell('society', { kind, participants, ruleId: 'group.watch', facts }),
    }),
  };
}
const kineticOf = bodies => {
  let k = 0;
  for (const b of bodies) if (b.m > 0) k += 0.5 * b.m * (b.v[0] * b.v[0] + b.v[1] * b.v[1] + b.v[2] * b.v[2]);
  return k;
};

/** @returns {{world, events, diagnostics, ok: boolean}} */
export function step(w0) {
  if (w0.halted)
    return { world: w0, events: [], diagnostics: [diag(w0.halted.code, '', w0.halted.message)], ok: false };
  try {
    return advance(w0);
  } catch (err) {
    if (!(err instanceof SimError)) throw err;
    return {
      world: { ...w0, halted: { code: err.code, message: err.message, tick: w0.tick, facts: err.facts } },
      events: [],
      diagnostics: [diag(err.code, '', err.message, 'Измените условия или создайте ветвь из более раннего такта.')],
      ok: false,
    };
  }
}

function advance(w0) {
  const events = [];
  const emit = f => {
    let e;
    [w, e] = pushEvent(w, { origin: 'law', ...f });
    events.push(e);
    return e;
  };
  // 1. Команды этого такта
  const pend = runPending(w0);
  let w = pend.world;
  events.push(...pend.events);
  const { params } = w,
    h = stepLength(w);
  // 2. Динамика: velocity Verlet по общему снимку
  const start = sortedBodies(w.entities);
  let ledger = w.ledger,
    bodies = start,
    counter = w.counters.body;
  const newId = () => bodyId(++counter);
  const lines = active(w.structures?.strings),
    G = params.G,
    fieldIn = list => (lines.length ? withStrings(fieldOf(list, params), list, G, lines) : fieldOf(list, params));
  let field = cachedField(start, params, w.structures?.strings, fieldIn),
    structures = w.structures,
    crossed = false;
  const passes = [],
    open = structures?.gates.some(g => g.a.open || g.b.open);
  // внешнее поле струн и переходы в червоточину меняют импульс мира: он идёт во внешний счёт
  const give = (P, L, m = 0) => {
    const e = ledger.external;
    ledger = {
      ...ledger,
      external: { ...e, mass: e.mass + m, momentum: add(e.momentum, P), angular: add(e.angular, L) },
    };
  };
  const pushed = (list, ext, half, skip) => {
    let P = [0, 0, 0],
      L = [0, 0, 0];
    list.forEach((b, i) => {
      if (b.m > 0 && !skip.has(b.id)) {
        const k = b.m * half,
          j = [ext[i * 3] * k, ext[i * 3 + 1] * k, ext[i * 3 + 2] * k];
        P = add(P, j);
        L = add(L, cross(b.x, j));
      }
    });
    give(P, L);
  };
  const startEnergy = kineticOf(start) + field.potential,
    external0 = ledger.external.energy;
  if (params.noiseSigma > 0) {
    ledger = { ...ledger, external: { ...ledger.external } };
    bodies = applyKicks(bodies, { seed: w.seed, tick: w.tick, sigma: params.noiseSigma, h, ledger });
  }
  if (w.structures?.zones.length) {
    const r = applyZones(w.structures.zones, bodies, w.tick * h, h);
    bodies = r.bodies;
    const e = ledger.external;
    ledger = {
      ...ledger,
      external: {
        ...e,
        energy: e.energy + r.energy,
        momentum: add(e.momentum, r.momentum),
        angular: add(e.angular, r.angular),
      },
    };
  }
  if (w.laws?.length) {
    const r = applyLaws(w.laws, bodies, { t: w.tick * h, h, p: params });
    bodies = r.bodies;
    const e = ledger.external;
    ledger = {
      ...ledger,
      external: {
        ...e,
        energy: e.energy + r.energy,
        momentum: add(e.momentum, r.momentum),
        angular: add(e.angular, r.angular),
        ...(r.heat !== 0 || e.heat !== undefined ? { heat: (e.heat ?? 0) + r.heat } : {}),
      },
    };
  }
  const merges = [];
  /** Один подшаг движения от bodies: полушаг скорости, перемещение, столкновения и порталы в порядке времени. Снаружи ничего не меняет. */
  function move(at, size) {
    const dt = (h * size) / MAX_SUB,
      half = dt / 2,
      acc = field.acc,
      from = bodies,
      seen = [],
      t0 = w.tick * h;
    let gatesNow = structures;
    // трассер, которому этот подшаг велик, идёт своими мелкими шагами; на массивные тела это не влияет
    const fine = new Set();
    for (let i = 0; i < from.length; i++)
      if (from[i].m === 0 && dt * Math.sqrt(field.dust[i]) * STEP_RATIO > 1) fine.add(from[i].id);
    let list = from.map((b, i) => {
      if (fine.has(b.id)) return b;
      const v = [
        b.v[0] + acc[i * 3] * half + 0,
        b.v[1] + acc[i * 3 + 1] * half + 0,
        b.v[2] + acc[i * 3 + 2] * half + 0,
      ];
      return { ...b, v, x: [b.x[0] + v[0] * dt + 0, b.x[1] + v[1] * dt + 0, b.x[2] + v[2] * dt + 0] };
    });
    // Столкновения — до пересчёта сил, чтобы сила наложенных тел никогда не вычислялась
    const span = {
      t0: t0 + (h * at) / MAX_SUB,
      t1: t0 + (h * (at + size)) / MAX_SUB,
      fraction: u => (at + u * size) / MAX_SUB,
    };
    const gate = open
      ? {
          hit: (p0, p1, since) => gateHit(gatesNow, p0, p1, since),
          pass: (b, x0, q) => {
            const r = passGate(gatesNow, b, x0, q, span);
            gatesNow = r.structures;
            seen.push(r.event);
            return r.gone;
          },
        }
      : null;
    const pass = fine.size ? sourcesOf(from, list) : null,
      coarse = q => (fine.size ? q.filter(b => !fine.has(b.id)) : q);
    const hit = resolveContacts(coarse(from), coarse(list), params, newId, gate),
      caught = [],
      slipped = [];
    list = hit.bodies;
    if (fine.size) {
      const own = [],
        before = new Map(from.map(b => [b.id, b.x]));
      for (const b of from) {
        if (!fine.has(b.id)) continue;
        const r = refine(b, pass, {
          dt,
          parts: size,
          G: params.G,
          epsilon: params.epsilon,
          ratio: STEP_RATIO,
          ...(lines.length ? { outer: x => stringField(lines, G, x) } : {}),
        });
        if (r.body) {
          const q = gate?.hit(before.get(b.id), r.body.x, 0);
          if (q && gate.pass(r.body, before.get(b.id), q)) slipped.push(r.body);
          else own.push(r.body);
          continue;
        }
        let id = r.hit.by; // поглотитель мог за этот же подшаг сам слиться с другим телом
        for (const m of hit.merges) if (!m.dust && (m.a === id || m.b === id)) id = m.id;
        const body = list.find(o => o.id === id) ?? hit.left.find(o => o.id === id);
        caught.push({ t: r.hit.t, a: b.id, b: id, id, parents: [b, body], body, capture: false, dust: true });
      }
      list = sortedBodies([...list, ...own]);
    }
    return { half, fine, hit, caught, slipped, bodies: list, structures: gatesNow, passes: seen };
  }
  // такт делится на подшаги только при сближении; границы подшагов кратны h/MAX_SUB и зависят лишь от состояния
  let parts = 0;
  for (let at = 0; at < MAX_SUB;) {
    parts++;
    let size = substep(field.stiffness, h, at),
      part;
    // столкновений больше, чем можно упорядочить, — подшаг делится пополам
    for (const ids = counter; ;) {
      try {
        part = move(at, size);
        break;
      } catch (e) {
        if (!(e instanceof SimError) || e.code !== 'contact.limit' || size === 1) throw e;
        size /= 2;
        counter = ids;
      }
    }
    const { half, fine, hit, caught } = part,
      from = bodies;
    bodies = part.bodies;
    if (field.ext) pushed(from, field.ext, half, fine);
    for (const m of [...hit.merges, ...caught].sort((p, q) => p.t - q.t))
      merges.push({ ...m, t: (at + m.t * size) / MAX_SUB });
    if (part.structures !== structures || part.passes.length) {
      if (hit.left.length || part.slipped.length) crossed = true;
      for (const b of hit.left)
        if (b.m > 0) {
          const P = scale(b.v, -b.m);
          give(P, sub(cross(b.x, P), b.spin));
        }
      structures = part.structures;
      passes.push(...part.passes);
    }
    field = fieldIn(bodies);
    const next = field.acc;
    bodies = bodies.map((b, i) =>
      fine.has(b.id)
        ? b
        : {
            ...b,
            v: [
              b.v[0] + next[i * 3] * half + 0,
              b.v[1] + next[i * 3 + 1] * half + 0,
              b.v[2] + next[i * 3 + 2] * half + 0,
            ],
          }
    );
    if (field.ext) pushed(bodies, field.ext, half, fine);
    at += size;
  }
  for (const b of bodies) {
    if (!(
      b.x.every(c => Math.abs(c) <= LIMITS.coord) &&
      b.v.every(c => Math.abs(c) <= LIMITS.speed) &&
      b.m <= LIMITS.mass
    ))
      throw new SimError(
        'number.range',
        `Тело «${b.name}» вышло за допустимые пределы положения, скорости или массы.`,
        { id: b.id }
      );
  }
  const kinetic = kineticOf(bodies),
    moved = kinetic + field.potential;
  const real = merges.filter(m => !m.dust);
  // потеря механической энергии при слияниях — не ошибка счёта: она записывается в обмен
  let exchange =
    ledger.exchange + (real.length || crossed ? moved - startEnergy - (ledger.external.energy - external0) : 0);
  const ref = w.reference,
    error = moved - ref.energy - (ledger.external.energy - ref.external.energy) - (exchange - ref.exchange);
  if (!real.length && !crossed && Math.abs(error) > ENERGY_LIMIT * Math.max(kinetic - field.potential, ref.scale))
    throw new SimError(
      'balance.energy',
      'Энергия перестала сохраняться: тела сблизились сильнее, чем позволяет длина такта.',
      { error }
    );

  // 4. Вещество: выброс удара, звёзды, ядра, газ, галактики. Входы этапа — выходы предыдущего
  const born = [],
    found = [];
  const swap = b => {
    bodies = bodies.map(o => (o.id === b.id ? b : o));
  };
  const shots = new Map();
  if (params.contact === 'eject')
    for (const m of real) {
      const b = !m.capture && bodies.find(o => o.id === m.id),
        lost = b ? params.ejectFraction * b.m : 0;
      if (!(lost > 0)) continue;
      const heat = Math.max(0, m.body.heat - m.parents[0].heat - m.parents[1].heat),
        share = params.ejectFraction * heat,
        id = newId();
      const [left, cloud] = shed(b, lost, id, {
        size: Math.max(b.r, 1e-9),
        speed: Math.sqrt((2 * share) / lost),
        temperature: 1e4,
        heat: share,
        metal: 0.05,
        name: `Выброс: ${b.name}`,
      });
      swap(
        left.star
          ? { ...left, star: { ...left.star, fuel: Math.min(left.m, left.star.fuel) } }
          : left.quasar
            ? { ...left, quasar: { ...left.quasar, gas: Math.min(left.m, left.quasar.gas) } }
            : left
      );
      born.push(cloud);
      shots.set(m.id, { cloud: id, ejected: lost });
    }
  if (params.evolution === 'on') {
    const r = runStars(bodies, params, h, newId);
    bodies = r.bodies;
    born.push(...r.born);
    found.push(...r.events);
  }
  if (bodies.some(b => b.quasar)) {
    const r = runQuasars(bodies, h);
    bodies = r.bodies;
    found.push(...r.events);
  }
  const gas = bodies.some(b => b.cloud);
  if (gas) {
    const r = runClouds(bodies, params, h, newId);
    bodies = r.bodies;
    born.push(...r.born);
    found.push(...r.events);
  }
  const met =
    params.galaxyDrag === undefined
      ? { bodies, born: [], events: [], encounters: w.encounters }
      : runGalaxies(bodies, w.encounters, params, h, w.tick + 1, newId, start);
  bodies = met.bodies;
  born.push(...met.born);
  found.push(...met.events);
  const airs = w.life && new Map(w.life.list.filter(q => q.air + q.made !== 0).map(q => [q.body, q.air + q.made]));
  const climate = runClimate(bodies, params, h, airs?.size ? airs : null);
  bodies = climate.bodies;
  // 5. Рождения: новое тело участвует в динамике со следующего такта
  if (born.length) bodies = sortedBodies([...bodies, ...born]);
  // груз, дошедший до выхода, снова в мире; со следующего такта он участвует в движении
  let arrived = false;
  if (structures?.transit.length) {
    const r = leaveGates(bodies, structures, { t: (w.tick + 1) * h, h });
    structures = r.structures;
    passes.push(...r.events);
    for (const b of r.out) {
      arrived = true;
      if (b.m > 0) {
        const P = scale(b.v, b.m);
        give(P, add(cross(b.x, P), b.spin));
      }
    }
    if (arrived) bodies = sortedBodies([...bodies, ...r.out]);
  }
  if (bodies.length > LIMITS.bodies) throw new SimError('bodies.limit', `Тел стало больше ${LIMITS.bodies}.`);
  if (arrived || gas || born.length || found.length || met.encounters.length) {
    field = fieldIn(bodies);
    exchange += kineticOf(bodies) + field.potential - moved;
  }
  w = {
    ...w,
    tick: w.tick + 1,
    entities: bodies,
    ledger: { ...ledger, exchange },
    encounters: met.encounters,
    counters: { ...w.counters, body: counter },
    ...(structures ? { structures } : {}),
  };
  for (const m of merges) {
    if (m.dust) {
      emit({
        phase: 'contacts',
        kind: 'tracer.captured',
        participants: [m.parents[0].m === 0 ? m.a : m.b, m.id],
        ruleId: 'contact.merge',
        fraction: m.t,
        facts: { by: m.body.name },
      });
      continue;
    }
    const heat = m.body.heat - m.parents[0].heat - m.parents[1].heat;
    const e = emit({
      phase: 'contacts',
      kind: 'body.merged',
      participants: [m.a, m.b, m.id],
      ruleId: 'contact.merge',
      fraction: m.t,
      facts: {
        fraction: m.t,
        capture: m.capture,
        parents: m.parents.map(p => ({ id: p.id, name: p.name, kind: p.kind, m: p.m })),
        result: m.id,
        kind: m.body.kind,
        mass: m.body.m,
        heat,
        ...shots.get(m.id),
      },
    });
    if (m.parents.every(p => COMPACT.has(p.kind)))
      emit({
        phase: 'contacts',
        kind: 'compact.merged',
        participants: [m.a, m.b, m.id],
        ruleId: 'contact.merge',
        fraction: m.t,
        causes: [e.id],
        facts: { energy: heat, mass: m.body.m, at: m.body.x },
      });
  }
  for (const f of passes) emit({ phase: 'portals', ...f });
  for (const f of found) emit({ phase: 'matter', ...f });
  for (const f of climate.events) emit({ phase: 'climate', ...f });
  if (w.net) {
    const net = stepNet(
      w,
      h,
      (kind, who, facts, causes = []) =>
        emit({ phase: 'net', kind, participants: who, ruleId: 'net.' + params.paradigm, facts, causes }).id
    );
    w = { ...w, net };
  } // события меняют счётчики мира, поэтому w читается после такта
  if (w.cosmos) {
    const record = e => {
      events.push(e);
      w = { ...w, counters: { ...w.counters, event: w.counters.event + 1 } };
    };
    const r = stepCosmos(w.cosmos, { params, tick: w0.tick, h, emit, record, advance: step, settle, seed: w.seed }),
      ext = w.ledger.external;
    w = {
      ...w,
      cosmos: r.cosmos,
      ...(r.external > 0 ? { ledger: { ...w.ledger, external: { ...ext, mass: ext.mass + r.external } } } : {}),
    };
  }
  // прибор на теле, которое вошло в более крупное, погибает вместе с ним; на большем из двух — остаётся на преемнике
  const heirs = new Map();
  for (const m of real) heirs.set(m.parents[1].m > m.parents[0].m ? m.b : m.a, m.id);
  for (const e of met.events)
    if (e.kind === 'galaxy.merged')
      heirs.set(e.facts.parents[1].m > e.facts.parents[0].m ? e.participants[1] : e.participants[0], e.participants[2]);
  const was = new Map();
  if (heirs.size && w.instruments.some(q => heirs.has(q.body)))
    w = {
      ...w,
      instruments: w.instruments.map(q => {
        let id = q.body;
        while (heirs.has(id)) id = heirs.get(id);
        if (id !== q.body) was.set(q.id, q.body);
        return id === q.body ? q : { ...q, body: id };
      }),
    };
  const here = present(w, bodies);
  // популяции, субъекты и общества: каждый этап видит итог предыдущего
  const mark = (e, f) => {
    if (f.mark) {
      const [k, id] = f.mark;
      w = { ...w, society: { ...w.society, [k]: w.society[k].map(q => (q.id === id ? { ...q, event: e.id } : q)) } };
    }
  };
  const tell = (phase, f) => {
    const { mark: m, ...rest } = f;
    mark(emit({ phase, ...rest, causes: (f.causes ?? []).filter(Boolean) }), { mark: m });
  };
  const kin = new Map();
  for (const m of real) {
    kin.set(m.a, m.id);
    kin.set(m.b, m.id);
  }
  if (params.life && params.life !== 'off') {
    const r = biosphere(w, { h, start, bodies: here, light: climate.light, kin, real, tell });
    w = { ...w, life: r.life, ...(r.society ? { society: r.society } : {}) };
  } // счётчики событий ведёт внешний w
  if (w.minds && heirs.size)
    w = {
      ...w,
      minds: {
        ...w.minds,
        carriers: w.minds.carriers.map(c => {
          let id = c.body;
          while (heirs.has(id)) id = heirs.get(id);
          return id === c.body ? c : { ...c, body: id };
        }),
      },
    };
  if (w.minds) {
    const r = runMinds(w.minds, params, h, w.tick * h, new Set(here.map(b => b.id)));
    w = { ...w, minds: r.minds };
    for (const f of r.events) tell('minds', f);
  }
  if (w.exotic && params.exotic === 'on') {
    const r = runExotic(w.exotic, {
      p: params,
      h,
      t: w.tick * h,
      bodies: here,
      lights: lightSources(bodies, params),
      heirs,
    });
    w = { ...w, exotic: r.exotic };
    for (const f of r.events) tell('exotic', f);
  }
  if (w.society && params.society === 'on') {
    const lights = lightSources(bodies, params).sort((p, q) => q.L - p.L || (p.b.id < q.b.id ? -1 : 1)),
      before = new Map(start.map(b => [b.id, b.x]));
    const r = runSociety(w.society, {
      p: params,
      h,
      t: w.tick * h,
      seed: w.seed,
      before,
      bodies: here,
      lights,
      signals: [...w.signals, ...fresh(events, bodies, w)],
      heirs,
      habitats: w.life ?? null,
      hold: w.party.role === 'inner' ? w.party.group : null,
      trace: w.trace,
      away: new Set((w.structures?.transit ?? []).map(q => q.body.id)),
      nested: w.nested,
      level: w.outer?.level ?? 0,
      depth: w.outer?.depth ?? params.nestDepth,
    });
    w = { ...w, society: r.society, ...(r.habitats ? { life: r.habitats } : {}) };
    for (const f of r.events) tell('society', f);
    w = watchGroups(w, r.events, h, tell);
    for (const a of r.asks) {
      const x = askNested(w, a);
      if (x.w) w = x.w;
      tell('nested', x.event);
    }
  }
  if (w.outer) {
    const r = listen(w, w.tick * h);
    w = r.w;
    for (const f of r.events) tell('nested', f);
  }
  if (w.nested && params.nesting === 'on' && params.society === 'on') {
    const record = (q, e, inner) => {
      events.push(tagEvent(q, e, inner, { tick: w.tick, t: w.tick * h }));
      w = { ...w, counters: { ...w.counters, event: w.counters.event + 1 } };
    };
    const r = runNested(w.nested, w.society, {
      p: params,
      h,
      t: w.tick * h,
      at: new Map(here.map(b => [b.id, b])),
      gone: new Map(events.filter(e => e.kind === 'group.vanished').map(e => [e.participants[0], e.facts.why])),
      advance: step,
      record,
    });
    w = { ...w, nested: r.nested, ...(r.society ? { society: r.society } : {}) };
    for (const f of r.events) tell('nested', f);
  }
  // законы жизни и обществ могли быть выключены: пустых ссылок после слияния остаться не должно
  if (w.life || w.society || w.minds) {
    const r = evict(w, w.tick * h, heirs);
    if (r.w !== w) {
      w = r.w;
      for (const f of r.events) tell('life', f);
    }
  }
  // 6. Сигналы: сначала уходят новые, затем доставляются прежние
  const at = new Map(bodies.map(b => [b.id, b.x]));
  // происшедшее в области или во вложенном мире здесь волн и вспышек не рождает: связь между мирами — только каналы
  const own = events.filter(e => !e.domain);
  for (const e of own) {
    const s = EMITTERS[e.kind]?.(e);
    if (!s || !(s.strength > 0)) continue;
    const n = w.counters.signal + 1,
      x = e.facts.at ?? at.get(e.participants[0]);
    w = {
      ...w,
      counters: { ...w.counters, signal: n },
      signals: [
        ...w.signals,
        { id: 'g' + String(n).padStart(4, '0'), event: e.id, kind: s.kind, strength: s.strength, x, t: e.time },
      ],
    };
  }
  const got = deliver(w, start, w0.tick, was);
  w = { ...w, signals: got.signals, instruments: got.instruments };
  for (const f of got.events) emit({ phase: 'signals', ...f });
  if (w.gauges?.length) {
    const r = runGauges(w.gauges, here, { t: w.tick * h, h, p: params, seed: w.seed, heirs });
    if (r.gauges !== w.gauges) w = { ...w, gauges: r.gauges };
    for (const f of r.events) emit({ phase: 'signals', ...f });
  }
  // 7. Задания
  if (w.tasks.some(t => t.status === 'active')) {
    const r = runTasks(
      w,
      merges,
      events.filter(e => !fromNested(e))
    );
    w = { ...w, tasks: r.tasks };
    for (const f of r.events) emit({ phase: 'tasks', ...f });
  }
  if (w.study) w = observe(w);
  if (w.party.role === 'inner') w = remember(w);
  // ссылка на причину нужна живым телам и тем источникам света, по которым планеты ещё остывают
  if (events.length) {
    const alive = new Set(
      here
        .flatMap(b => (b.climate?.source ? [b.id, b.climate.source] : [b.id]))
        .concat(
          w.minds ? w.minds.subjects.map(q => q.id) : [],
          w.society ? w.society.groups.map(g => g.id) : [],
          w.nested ? w.nested.sims.concat(w.nested.copies).map(q => q.id) : [],
          w.exotic ? w.exotic.list.map(q => q.id) : [],
          w.cosmos ? [...w.cosmos.domains, ...(w.cosmos.grid?.halos ?? [])].map(d => d.id) : []
        )
    );
    if (Object.keys(w.trace).some(id => !alive.has(id)))
      w = { ...w, trace: Object.fromEntries(Object.entries(w.trace).filter(([id]) => alive.has(id))) };
  }
  fieldCache.set(w.entities, new WeakMap([[w.params, { field, strings: w.structures?.strings, parts }]]));
  return { world: w, events, diagnostics: pend.diagnostics, ok: true };
}

/** Решение группы о вложенном мире. Отказ — тоже событие, если её об этом просили. */
function askNested(w, a) {
  const t = w.tick * stepLength(w),
    own = w.nested?.sims.find(q => q.host === a.group && q.phase !== 'ended'),
    kept = w.nested?.copies.find(c => c.holder === a.group && !c.way && (a.to === undefined || c.id === a.to));
  const r =
    a.deed === 'nest'
      ? NEST_ACTIONS.create(w, { group: a.group, template: a.template ?? 'pair' }, t, createWorld)
      : a.deed === 'backup'
        ? NEST_ACTIONS.copy(w, { id: own?.id, ...(a.to ? { to: a.to } : {}) }, t)
        : a.deed === 'speak'
          ? NEST_ACTIONS.send(w, { id: own?.id, text: a.text ?? 'Мы вас слышим. Ответьте.' }, t)
          : NEST_ACTIONS.restore(w, { copy: kept?.id }, t);
  const why =
    a.deed === 'revive' && !kept
      ? 'Сохранённой копии у группы нет.'
      : ['backup', 'speak'].includes(a.deed) && !own
        ? 'Вложенного мира у группы нет.'
        : r.ds?.[0].message;
  return r.ds
    ? {
        event: {
          kind: 'group.failed',
          participants: [a.group],
          ruleId: 'nest.step',
          facts: { name: a.name, deed: a.deed, why },
        },
      }
    : { w: r.w, event: { kind: r.kind, participants: r.who, ruleId: 'nest.step', facts: r.facts } };
}

/** Вспышки этого такта ещё не записаны в сигналы, но группы рядом могут увидеть их сразу. */
const fresh = (events, bodies, w) =>
  events
    .flatMap(e => {
      const s = EMITTERS[e.kind]?.(e);
      return s?.kind === 'light' && s.strength > 0
        ? [
            {
              id: 'g' + String(w.counters.signal + 1).padStart(4, '0'),
              event: e.id,
              kind: s.kind,
              strength: s.strength,
              x: e.facts.at ?? bodies.find(b => b.id === e.participants[0])?.x,
              t: e.time,
            },
          ]
        : [];
    })
    .filter(q => q.x);

/** Экология: условия копятся каждый такт, популяции пересчитываются раз в экологический шаг. */
function biosphere(w0, { h, start, bodies, light, kin, real, tell }) {
  let w = w0.life ? w0 : withHabitats(w0),
    life = w.life;
  const at = new Map(bodies.map(b => [b.id, b])),
    p = w.params;
  // удар: среда переходит к преемнику, если он остался планетой; доля погибших растёт с массой ударника
  const gone = life.list.filter(q => !at.has(q.body));
  for (const q of gone) {
    const hit = real.find(m => m.a === q.body || m.b === q.body);
    let id = q.body;
    while (kin.has(id)) id = kin.get(id);
    const b = at.get(id),
      me = hit?.parents.find(x => x.id === q.body),
      other = hit?.parents.find(x => x.id !== q.body),
      keeps = b?.climate && me && me.m >= other.m && !life.list.some(x => x.body === id);
    if (keeps) {
      const share = Math.min(1, (20 * other.m) / me.m),
        r = cull(q, share);
      life = { ...life, list: life.list.map(x => (x === q ? { ...r.habitat, body: id } : x)) };
      if (r.dead)
        tell('life', {
          kind: 'life.struck',
          participants: [id],
          ruleId: 'life.line',
          facts: { dead: r.dead, share, by: 'impact' },
        });
    } else {
      life = { ...life, list: life.list.filter(x => x !== q) };
      if (q.lines.length)
        tell('life', {
          kind: 'life.extinct',
          participants: [q.body, ...(b ? [b.id] : [])],
          ruleId: 'life.line',
          facts: { why: 'body', lines: q.lines.length },
        });
    }
  }
  w = withHabitats({ ...w, life });
  life = w.life; // среда новых планет заводится после перехода старых
  // граница разлетающегося облака дошла до планеты
  for (const c of bodies)
    if (c.cloud?.speed > 0) {
      const c0 = start.find(x => x.id === c.id);
      for (const q of life.list) {
        const b = at.get(q.body),
          b0 = start.find(x => x.id === q.body);
        if (!b || !b0 || !q.lines.length) continue;
        const d = norm(sub(b.x, c.x)),
          was = c0 ? norm(sub(b0.x, c0.x)) - c0.cloud.scale : d;
        if (!(was > 0) || d > c.cloud.scale) continue;
        const load = c.m / (4 * Math.PI * d * d),
          r = cull(q, 1 - Math.exp(-load / p.frontLimit));
        life = { ...life, list: life.list.map(x => (x === q ? r.habitat : x)) };
        if (r.dead)
          tell('life', {
            kind: 'life.struck',
            participants: [q.body, c.id],
            ruleId: 'front.matter',
            facts: { dead: r.dead, share: 1 - Math.exp(-load / p.frontLimit), load, by: 'front' },
          });
      }
    }
  life = { ...life, acc: life.acc + h, list: life.list.map(q => sense(q, at.get(q.body), h, light.get(q.body))) };
  if (life.acc < p.ecoStep - 1e-9 * h) return { ...w, life };
  const counters = { ...life.counters, step: life.counters.step + 1 },
    minds = [];
  const t = w.tick * h;
  const list = life.list.map(q => {
    const planet = at.get(q.body),
      r = liveStep(q, {
        seed: w.seed,
        step: counters.step,
        p,
        planet,
        t,
        newLine: () => 'l' + String(++counters.line).padStart(4, '0'),
      });
    for (const f of r.events) tell('life', f);
    for (const m of r.minds) minds.push({ ...m, body: q.body, habitat: r.habitat });
    return r.habitat;
  });
  w = { ...w, life: { ...life, counters, acc: 0, list } };
  // общество возникает из линии, перешедшей порог; одна группа на линию
  if (p.society === 'on')
    for (const m of minds) {
      const s = w.society ?? makeSociety();
      if (s.groups.length >= 32 || s.groups.some(g => g.line === m.line || g.body === m.body)) continue;
      const g = makeGroup(
        s,
        { name: `Народ планеты «${at.get(m.body).name}»`.slice(0, 120), body: m.body, line: m.line, people: 50 },
        t
      );
      w = {
        ...w,
        society: {
          ...s,
          ended: false,
          counters: { ...s.counters, group: s.counters.group + 1 },
          groups: [...s.groups, g],
        },
      };
      tell('life', {
        kind: 'group.arose',
        participants: [g.id, m.body],
        ruleId: 'group.arise',
        facts: {
          line: m.line,
          name: g.name,
          complexity: m.habitat.lines.find(l => l.id === m.line)?.complexity ?? 0,
          scripted: m.scripted,
        },
      });
    }
  return w;
}

/** Много тактов подряд; останавливается на сбое или по условию until(result). */
export function run(world, ticks, until) {
  let w = world;
  const events = [],
    diagnostics = [];
  for (let i = 0; i < ticks; i++) {
    const r = step(w);
    w = r.world;
    if (r.events.length) events.push(...r.events);
    if (r.diagnostics.length) diagnostics.push(...r.diagnostics);
    if (!r.ok || until?.(r)) return { world: w, events, ok: r.ok, diagnostics };
  }
  return { world: w, events, ok: true, diagnostics };
}

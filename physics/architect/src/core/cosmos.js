// Мир областей (§7): общий масштаб a, фон вещества, сетка газа, области со своими законами и часами, каналы между ними.
// Область — полноценный мир. Без канала области не влияют друг на друга: у каждой свои счётчики, зерно и баланс.
import {
  PHASES,
  EXPANSIONS,
  advanceScale,
  hubble,
  lightPath,
  logScale,
  phaseOf,
  shiftFor,
  inflationEnd,
  exitFits,
  sharesAt,
} from '../laws/cosmology.js';
import { makeGrid, named, runGrid, gridMass, entropy, contrast, haloMass } from '../systems/structure.js';
import { checkBranes, makeBranes, runBranes, validBranes } from '../systems/branes.js';
import { checkGeometry, makeGeometry, runGeometry, spreadOf, validGeometry } from '../systems/geometry.js';
import { SimError } from '../systems/gravity.js';
import { derive } from '../laws/components.js';
import { diag, PROFILES } from '../laws/params.js';
import { isVec3, norm, sub, vec } from './vec.js';

export const COSMIC = 'cosmic.v1';
/** Версии правил космоса. Лежат внутри него, поэтому файлы миров без космоса от них не зависят. */
export const COSMIC_RULES = {
  'space.scale': 1,
  'matter.source': 1,
  'structure.grid': 1,
  'domain.clock': 1,
  'channel.parcel': 1,
};
export const COSMIC_LIMITS = {
  domains: 16,
  channels: 32,
  parcels: 2000,
  markers: 512,
  grid: 40,
  mass: 1e15,
  scale: 600,
};
const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;
const ratio = q => q && [q.num, q.den].every(x => Number.isSafeInteger(x) && x > 0 && x <= 1e6);

/** Незнакомые поля описания: опечатку лучше показать, чем молча потерять. */
const strange = (o, known, path) =>
  Object.keys(o ?? {})
    .filter(k => !known.includes(k) && o[k] !== undefined)
    .map(k => diag('cosmos.field', `${path}.${k}`, `Поля «${k}» здесь не бывает.`, `Есть: ${known.join(', ')}.`));

/** @param make создать мир области по описанию (createWorld) */
export function makeCosmos(src = {}, params, seed, make) {
  if (!src || typeof src !== 'object' || Array.isArray(src))
    return { cosmos: null, ds: [diag('cosmos.shape', 'cosmos', 'Описание космоса — набор полей.')] };
  const odd = [
    ...strange(src, ['volume', 'markers', 'grid', 'domains', 'channels', 'branes', 'quantum'], 'cosmos'),
    ...strange(
      src.grid,
      ['n', 'size', 'amplitude', 'slope', 'length', 'lump', 'width', 'temperature', 'metal'],
      'cosmos.grid'
    ),
  ];
  for (const k of Object.keys(src.grid ?? {}))
    if (!Number.isFinite(src.grid[k])) odd.push(diag('cosmos.grid', `cosmos.grid.${k}`, 'Нужно конечное число.'));
  if (odd.length) return { cosmos: null, ds: odd };
  const ds = [],
    s = logScale(0, params) ?? 0,
    volume = src.volume ?? 1,
    g = src.grid;
  if (!num(volume, 1e-9, 1e9)) ds.push(diag('cosmos.volume', 'cosmos.volume', 'Объём области — положительное число.'));
  if (params.omegaM + params.omegaR > 1 + 1e-12) ds.push(shares());
  else if (!exitFits(params)) ds.push(wrongExit());
  const markers = src.markers ?? [];
  if (!Array.isArray(markers) || markers.length > COSMIC_LIMITS.markers || !markers.every(isVec3))
    ds.push(diag('cosmos.markers', 'cosmos.markers', `Метки — не больше ${COSMIC_LIMITS.markers} точек.`));
  if (
    g &&
    !(
      Number.isInteger(g.n ?? 24) &&
      num(g.n ?? 24, 4, COSMIC_LIMITS.grid) &&
      num(g.size ?? 10, 1e-3, 1e6) &&
      num(g.amplitude ?? 0, 0, 10) &&
      num(g.slope ?? -2, -6, 6) &&
      num(g.length ?? 0, 0, 1e6) &&
      num(g.lump ?? 0, 0, 1000) &&
      num(g.width ?? 1, 1e-3, 1e6) &&
      num(g.metal ?? 0, 0, 1) &&
      num(g.temperature ?? 1000, 0, 1e12)
    )
  )
    ds.push(
      diag(
        'cosmos.grid',
        'cosmos.grid',
        `Сетка: сторона от 4 до ${COSMIC_LIMITS.grid} ячеек, размеры и размахи — неотрицательные числа.`
      )
    );
  ds.push(...checkBranes(src.branes, params, 'cosmos.branes'), ...checkGeometry(src.quantum, 'cosmos.quantum'));
  if (ds.length) return { cosmos: null, ds };
  const size = g?.size ?? 10,
    room = g ? size * size : volume; // сетка — слой единичной толщины
  let c = {
    rules: COSMIC_RULES,
    s,
    shift: 0,
    since: 0,
    volume: room,
    mass: params.rho0 * room * Math.exp(3 * s),
    made: 0,
    lost: 0,
    temp: params.temp0,
    phase: phaseOf(0, s, params),
    markers: markers.map(x => vec(...x)),
    grid: g
      ? makeGrid({ ...g, size, mass: params.rho0 * room * Math.exp(3 * s), temperature: g.temperature ?? 1000 }, seed)
      : null,
    domains: [],
    channels: [],
    parcels: [],
    counters: { domain: 0, channel: 0, parcel: 0 },
    ...(params.branes === 'on' ? { branes: makeBranes(src.branes, params) } : {}),
    ...(params.quantum === 'on' ? { quantum: makeGeometry(src.quantum, params) } : {}),
  };
  (src.domains ?? []).forEach((d, i) => {
    const r = addDomain(c, d, 0, make, `cosmos.domains[${i}]`);
    ds.push(...r.ds);
    if (r.cosmos) c = r.cosmos;
  });
  (src.channels ?? []).forEach((q, i) => {
    const r = addChannel(c, q, `cosmos.channels[${i}]`);
    ds.push(...r.ds);
    if (r.cosmos) c = r.cosmos;
  });
  return { cosmos: ds.some(d => d.severity === 'error') ? null : c, ds };
}
export const wrongExit = () =>
  diag(
    'cosmos.exit',
    'params.inflH',
    'Из такой инфляции закон с долями не продолжить: её темп не выше того, к которому ведёт одна Λ, либо вещества и излучения нет.',
    'Увеличьте темп инфляции или долю вещества и излучения.'
  );
export const shares = () =>
  diag(
    'cosmos.shares',
    'params.omegaM',
    'Доли вещества и излучения вместе больше единицы.',
    'Уменьшите одну из них: ΩΛ — остаток до единицы.'
  );

/** d: {name, x, per: {num, den} — сколько своих тактов на такт космоса, config} */
export function addDomain(c, d, tick, make, path) {
  if (c.domains.length >= COSMIC_LIMITS.domains)
    return { ds: [diag('domain.limit', path, `Областей не больше ${COSMIC_LIMITS.domains}.`)] };
  if (!d || !isVec3(d.x ?? [0, 0, 0]) || (d.x ?? [0]).some(v => Math.abs(v) > 1e9))
    return { ds: [diag('domain.place', `${path}.x`, 'Место области — три конечных числа.')] };
  const odd = strange(d, ['name', 'x', 'per', 'config'], path);
  if (odd.length) return { ds: odd };
  if (d.per !== undefined && !ratio(d.per))
    return {
      ds: [
        diag(
          'domain.clock',
          `${path}.per`,
          'Ход часов — дробь из двух положительных целых.',
          'Например, 4/1: четыре своих такта на такт космоса.'
        ),
      ],
    };
  if (d.config?.profile === COSMIC)
    return {
      ds: [
        diag(
          'domain.nested',
          `${path}.config.profile`,
          'Область не может сама делиться на области.',
          'Вложенные миры появятся в R6.'
        ),
      ],
    };
  if (d.config?.profile === 'event.network.v1')
    return {
      ds: [
        diag(
          'domain.nested',
          `${path}.config.profile`,
          'Событийный мир не помещается в область: у него нет ни места, ни вещества.'
        ),
      ],
    };
  const r = make(d.config);
  if (!r.world) return { ds: r.diagnostics.map(x => ({ ...x, path: `${path}.config.${x.path}` })) };
  const n = c.counters.domain + 1,
    id = 'd' + n;
  // такты по умолчанию подобраны так, чтобы время области шло наравне с общим
  const per = d.per ?? { num: 1, den: 1 };
  return {
    ds: r.diagnostics,
    id,
    cosmos: {
      ...c,
      counters: { ...c.counters, domain: n },
      domains: [
        ...c.domains,
        {
          id,
          name: String(d.name ?? `Область ${n}`).slice(0, 120),
          x: vec(...(d.x ?? [0, 0, 0])),
          per: { num: per.num, den: per.den },
          base: { tick, own: r.world.tick },
          world: { ...r.world, branchId: 'main' },
        },
      ],
    },
  };
}

export const CARRIES = { mass: 'вещество', signal: 'сигнал' };
/** q: {from, to, kind, mode: 'fixed'|'light', delay, factor, amount, every, source, target} */
export function addChannel(c, q, path) {
  const bad = (code, k, m, fix) => ({ ds: [diag(code, `${path}.${k}`, m, fix)] });
  if (c.channels.length >= COSMIC_LIMITS.channels)
    return bad('channel.limit', '', `Каналов не больше ${COSMIC_LIMITS.channels}.`);
  const odd = strange(
    q,
    ['name', 'from', 'to', 'kind', 'mode', 'delay', 'factor', 'amount', 'every', 'source', 'target'],
    path
  );
  if (odd.length) return { ds: odd };
  const A = c.domains.find(d => d.id === q?.from),
    B = c.domains.find(d => d.id === q?.to);
  if (!A || !B || A === B) return bad('channel.ends', 'from', 'Канал соединяет две разные области.');
  if (!Object.hasOwn(CARRIES, String(q.kind)))
    return bad('channel.kind', 'kind', `Канал переносит: ${Object.keys(CARRIES).join(', ')}.`);
  const mode = q.mode ?? 'light',
    delay = q.delay ?? 0;
  if (!['fixed', 'light'].includes(mode))
    return bad('channel.mode', 'mode', 'Задержка: fixed — заданная, light — по расстоянию и скорости света.');
  if (!num(delay, 0, 1e9)) return bad('channel.delay', 'delay', 'Задержка — неотрицательное число.');
  const ua = PROFILES[A.world.profile].units,
    ub = PROFILES[B.world.profile].units;
  if (q.kind === 'mass' && q.factor === undefined && ua.mass !== ub.mass)
    return bad(
      'channel.units',
      'factor',
      `Единицы массы разные: ${ua.mass} и ${ub.mass}. Без перевода соединять нельзя.`,
      `Задайте factor — сколько ${ub.mass} в одной ${ua.mass}.`
    );
  const factor = q.factor ?? 1;
  if (!num(factor, 1e-12, 1e12)) return bad('channel.units', 'factor', 'Перевод единиц — положительное число.');
  if (!num(q.amount ?? 0, 0, 1e12) || !num(q.every ?? 0, 0, 1e9) || (q.amount ?? 0) > 0 !== (q.every ?? 0) > 0)
    return bad('channel.flow', 'amount', 'Постоянный поток задаётся порцией и промежутком вместе.');
  for (const [k, d] of [
    ['source', A],
    ['target', B],
  ])
    if (q[k] !== undefined && q[k] !== null && !d.world.entities.some(b => b.id === q[k]))
      return bad('channel.body', k, `В области «${d.name}» нет тела «${q[k]}».`);
  const n = c.counters.channel + 1;
  return {
    ds: [],
    id: 'k' + n,
    cosmos: {
      ...c,
      counters: { ...c.counters, channel: n },
      channels: [
        ...c.channels,
        {
          id: 'k' + n,
          name: String(q.name ?? `${A.name} → ${B.name}`).slice(0, 120),
          from: A.id,
          to: B.id,
          kind: q.kind,
          mode,
          delay: delay + 0,
          factor,
          amount: q.amount ?? 0,
          every: q.every ?? 0,
          source: q.source ?? null,
          target: q.target ?? null,
          last: null,
          dry: false,
        },
      ],
    },
  };
}

const heaviest = w =>
  w.entities.filter(b => b.m > 0).reduce((a, b) => (a && (a.m > b.m || (a.m === b.m && a.id < b.id)) ? a : b), null);
/** Изменить массу тела на d: у составных тел вещество берётся из газа. */
function changeMass(b, d, params) {
  if (b.galaxy) {
    const gas = b.galaxy.gas + d;
    return gas >= 0 ? derive({ ...b, galaxy: { ...b.galaxy, gas } }, params) : null;
  }
  const m = b.m + d;
  if (!(m > 0)) return null;
  return derive(
    {
      ...b,
      m,
      ...(b.star ? { star: { ...b.star, fuel: Math.min(m, b.star.fuel) } } : {}),
      ...(b.quasar ? { quasar: { ...b.quasar, gas: d > 0 ? b.quasar.gas + d : Math.min(m, b.quasar.gas) } } : {}),
    },
    params
  );
}

/** Отправить порцию: вещество списывается сразу и один раз. settle — учёт вмешательства во внешнем счёте области. */
export function send(c, id, amount, { tick, t, settle, source }, path = 'payload') {
  const q = c.channels.find(x => x.id === id);
  if (!q) return { ds: [diag('channel.missing', `${path}.channel`, `Канала «${id}» нет.`)] };
  if (c.parcels.length >= COSMIC_LIMITS.parcels)
    return { ds: [diag('channel.busy', path, 'В пути слишком много посылок.')] };
  const A = c.domains.find(d => d.id === q.from),
    B = c.domains.find(d => d.id === q.to);
  let domains = c.domains,
    body = null;
  if (q.kind === 'mass') {
    if (!num(amount, Number.MIN_VALUE, 1e12))
      return { ds: [diag('channel.amount', `${path}.amount`, 'Порция — положительное число.')] };
    body = (source ?? q.source) ? A.world.entities.find(b => b.id === (source ?? q.source)) : heaviest(A.world);
    const next = body && changeMass(body, -amount, A.world.params);
    if (!next)
      return {
        ds: [
          diag(
            'channel.stock',
            `${path}.amount`,
            body ? `У тела «${body.name}» нет столько вещества.` : `В области «${A.name}» не с чего списать вещество.`,
            'Уменьшите порцию.'
          ),
        ],
      };
    domains = domains.map(d =>
      d === A
        ? { ...d, world: settle(A.world, { ...A.world, entities: A.world.entities.map(b => (b === body ? next : b)) }) }
        : d
    );
  }
  const n = c.counters.parcel + 1;
  const way = norm(sub(B.x, A.x)),
    parcel = {
      id: 'p' + String(n).padStart(4, '0'),
      channel: q.id,
      name: q.name,
      from: A.id,
      to: B.id,
      target: q.target,
      factor: q.factor,
      way,
      kind: q.kind,
      amount: q.kind === 'mass' ? amount : 0,
      sent: t,
      tick,
      due: q.mode === 'fixed' ? t + q.delay : null,
      left: q.mode === 'light' ? way : null,
      event: null,
    };
  return {
    ds: [],
    parcel,
    body,
    cosmos: { ...c, domains, counters: { ...c.counters, parcel: n }, parcels: [...c.parcels, parcel] },
    facts: {
      channel: q.id,
      name: q.name,
      parcel: parcel.id,
      carries: q.kind,
      amount: parcel.amount,
      from: A.id,
      to: B.id,
      source: body?.id ?? null,
      sourceName: body?.name ?? null,
    },
  };
}

/** Событие области в общей хронике: номера получают приставку, at — общий такт и время (tick и time остаются местными). */
export const tagEvent = (d, e, w, at) => ({
  ...e,
  at,
  id: `${d.id}:${e.id}`,
  causes: e.causes.map(c => (c.startsWith('^') ? c.slice(1) : `${d.id}:${c}`)),
  domain: d.id,
  names:
    e.names ??
    Object.fromEntries(
      e.participants
        .map(id => [
          id,
          w.entities.find(b => b.id === id)?.name ?? (e.participants[0] === id ? e.facts.name : undefined),
        ])
        .filter(([, n]) => n)
    ),
});

/**
 * Такт космоса. emit — записать событие и вернуть его; advance — такт мира области.
 * @returns {{cosmos, external: number}} external — вещество, внесённое источником
 */
export function stepCosmos(c0, { params: p, tick, h, emit, record, advance, settle, seed }) {
  const t0 = tick * h - c0.since,
    t1 = (tick + 1) * h - c0.since,
    now = (tick + 1) * h,
    s0 = c0.s,
    s1 = advanceScale(s0, t0, h, p, c0.shift);
  if (!(Math.abs(s1) <= COSMIC_LIMITS.scale))
    throw new SimError('space.range', 'Масштаб вышел за пределы счёта.', { lnA: s1 });
  let c = { ...c0, s: s1 };
  // фаза: момент перемены ищется внутри такта
  const phase = phaseOf(t1, s1, p, c0.shift);
  if (phase !== c0.phase) {
    let u = 1;
    if (c0.phase === 'inflation') u = Math.min(1, Math.max(0, (inflationEnd(p) - t0) / h));
    else if (p.expansion === 'lcdm' || p.expansion === 'inflation') {
      let a = 0,
        b = 1;
      for (let i = 0; i < 40; i++) {
        const m = (a + b) / 2;
        if (phaseOf(t0 + m * h, s0 + (s1 - s0) * m, p, c0.shift) === c0.phase) a = m;
        else b = m;
      }
      u = b;
    } else if (p.expansion === 'cyclic') {
      let a = 0,
        b = 1;
      const up = hubble(t0, s0, p) > 0;
      for (let i = 0; i < 40; i++) {
        const m = (a + b) / 2;
        if (hubble(t0 + m * h, s0, p) > 0 === up) a = m;
        else b = m;
      }
      u = b;
    }
    c.phase = phase;
    emit({
      phase: 'space',
      kind: c0.phase === 'inflation' ? 'space.exit' : 'space.phase',
      participants: [],
      ruleId: 'space.scale',
      fraction: u,
      facts: { before: c0.phase, after: phase, lnA: advanceScale(s0, t0, u * h, p, c0.shift) },
    });
  }
  // фон: вещества в сопутствующем объёме столько же, если нет источника
  const made = p.source === 'on' ? Math.max(0, p.rho0 * c.volume * (Math.exp(3 * s1) - Math.exp(3 * s0))) : 0;
  c.made = c.made + made;
  c.mass = c.mass + made;
  c.temp = c.temp * Math.exp(s0 - s1);
  // выход из инфляции: энергия поля уходит в излучение, фон снова горячий и дальше остывает вместе с расширением
  if (c0.phase === 'inflation' && phase !== 'inflation' && p.inflHeat > 0)
    c.temp = Math.max(c.temp, p.inflHeat * Math.exp(p.inflN + c0.shift - s1));
  if (!(c.mass <= COSMIC_LIMITS.mass))
    throw new SimError('matter.range', 'Источник создал больше вещества, чем модель может описать.', { mass: c.mass });
  if (c.grid && p.structure === 'on') {
    const r = runGrid(c.grid, p, {
      a0: Math.exp(s0),
      a1: Math.exp(s1),
      H: hubble(t1, s1, p, c0.shift),
      h,
      t: now,
      made,
      floor: c.temp,
    });
    c.grid = r.grid;
    for (const k of ['temp', 'px', 'py', 'gas'])
      for (const x of r.grid[k])
        if (!(Math.abs(x) <= 1e15))
          throw new SimError('structure.range', 'Газ в сетке вышел за пределы счёта.', { field: k });
    for (const f of r.events) {
      const e = emit({ phase: 'structure', ...f, causes: (f.causes ?? []).filter(Boolean) });
      if (f.kind === 'structure.halo' || f.kind === 'structure.star') c.grid = named(c.grid, e);
    }
  }
  if (c.branes && p.branes === 'on') {
    const r = runBranes(c.branes, p, h);
    c.branes = r.branes;
    for (const f of r.events) emit({ phase: 'space', ...f });
  }
  if (c.quantum && p.quantum === 'on') {
    const r = runGeometry(c.quantum, p, h, seed);
    c.quantum = r.geometry;
    for (const f of r.events) emit({ phase: 'space', ...f });
  }
  // области идут по своим часам
  c.domains = c.domains.map(d => {
    const target = d.base.own + Math.floor(((tick + 1 - d.base.tick) * d.per.num) / d.per.den);
    let w = d.world;
    if (w.halted) return d;
    while (w.tick < target) {
      const r = advance(w);
      // остановка — дело самой области: остальные идут дальше
      if (!r.ok) {
        emit({
          phase: 'domains',
          kind: 'domain.halted',
          participants: [d.id],
          ruleId: 'domain.clock',
          facts: { name: d.name, code: r.world.halted.code, message: r.world.halted.message },
        });
        return { ...d, world: r.world };
      }
      for (const e of r.events)
        record(
          tagEvent(d, e, r.world.entities.length ? { entities: [...w.entities, ...r.world.entities] } : w, {
            tick: tick + 1,
            t: now,
          })
        );
      w = r.world;
    }
    return w === d.world ? d : { ...d, world: w };
  });
  // постоянные потоки, затем движение посылок
  for (const q of c.channels) {
    if (!(q.every > 0) || (q.last !== null && now < q.last + q.every - 1e-9 * h)) continue;
    const r = send(c, q.id, q.amount, { tick: tick + 1, t: now, settle });
    c = {
      ...(r.cosmos ?? c),
      channels: (r.cosmos ?? c).channels.map(x => (x.id === q.id ? { ...x, last: now, dry: !!r.ds.length } : x)),
    };
    if (r.ds.length) {
      if (!q.dry)
        emit({
          phase: 'channels',
          kind: 'channel.dry',
          participants: [q.from],
          ruleId: 'channel.parcel',
          facts: { channel: q.id, name: q.name, amount: q.amount },
        });
      continue;
    }
    c = stampSent(
      c,
      r,
      emit({
        phase: 'channels',
        kind: 'channel.sent',
        participants: [q.from],
        ruleId: 'channel.parcel',
        facts: r.facts,
      })
    );
  }
  const path = lightPath(t0, s0, s1, h, p, c0.shift),
    ready = [],
    wait = [];
  for (const x of c.parcels) {
    if (x.tick > tick) {
      wait.push(x);
      continue;
    }
    if (x.due !== null) {
      if (x.due <= now + 1e-9 * h) ready.push([Math.min(1, Math.max(0, (x.due - tick * h) / h)), x]);
      else wait.push(x);
    } else if (x.left <= path)
      ready.push([
        catchUp(x.left, u => lightPath(t0, s0, advanceScale(s0, t0, u * h, p, c0.shift), u * h, p, c0.shift)),
        x,
      ]);
    else wait.push({ ...x, left: x.left - path });
  }
  c.parcels = wait;
  for (const [u, x] of ready.sort((a, b) => a[0] - b[0] || (a[1].id < b[1].id ? -1 : 1)))
    c = deliver(c, x, u, { emit, settle, t: (tick + u) * h });
  return { cosmos: c, external: made };
}
/** Доля такта, на которой свет прошёл остаток пути: путь растёт монотонно, поэтому хватает деления пополам. */
function catchUp(left, path) {
  let a = 0,
    b = 1;
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (path(m) < left) a = m;
    else b = m;
  }
  return b;
}
export function stampSent(c, r, e) {
  const from = r.facts.from,
    src = r.facts.source;
  return {
    ...c,
    parcels: c.parcels.map(x => (x.id === r.parcel.id ? { ...x, event: e.id } : x)),
    domains: src
      ? c.domains.map(d =>
          d.id === from ? { ...d, world: { ...d.world, trace: { ...d.world.trace, [src]: '^' + e.id } } } : d
        )
      : c.domains,
  };
}

function deliver(c, x, u, { emit, settle, t }) {
  const B = c.domains.find(d => d.id === x.to),
    base = { phase: 'channels', ruleId: 'channel.parcel', fraction: u, causes: x.event ? [x.event] : [] };
  const facts = {
    channel: x.channel,
    name: x.name,
    parcel: x.id,
    carries: x.kind,
    amount: x.amount * x.factor,
    sent: x.sent,
    delay: t - x.sent,
  };
  const lose = () => {
    emit({ ...base, kind: 'channel.lost', participants: B ? [B.id] : [], facts });
    return { ...c, lost: c.lost + x.amount };
  };
  if (!B) return lose();
  if (x.kind === 'signal') {
    emit({ ...base, kind: 'channel.delivered', participants: [B.id], facts: { ...facts, to: B.id } });
    return c;
  }
  const w = B.world,
    body = x.target ? w.entities.find(b => b.id === x.target) : heaviest(w),
    next = body && changeMass(body, facts.amount, w.params);
  if (!next) return lose();
  const e = emit({
    ...base,
    kind: 'channel.delivered',
    participants: [B.id],
    facts: { ...facts, to: B.id, target: body.id, targetName: body.name },
  });
  const moved = settle(w, { ...w, entities: w.entities.map(b => (b === body ? next : b)) });
  return {
    ...c,
    domains: c.domains.map(d =>
      d === B ? { ...d, world: { ...moved, trace: { ...moved.trace, [body.id]: '^' + e.id } } } : d
    ),
  };
}

/** Сменился закон расширения: масштаб продолжается без скачка. */
export function relaw(c, t, params, fresh) {
  // новый закон отсчитывает время от своего начала: инфляция, включённая посреди истории, проходит целиком
  const since = fresh ? t : c.since;
  return {
    ...c,
    since,
    shift: shiftFor(c.s, t - since, params),
    phase: phaseOf(t - since, c.s, params, shiftFor(c.s, t - since, params)),
    ...(params.branes === 'on' && !c.branes ? { branes: makeBranes({}, params) } : {}),
    ...(params.quantum === 'on' && !c.quantum ? { quantum: makeGeometry({}, params) } : {}),
  };
}

/** Величины космоса для графиков и панелей. */
export function measures(w) {
  const c = w.cosmos,
    t = (w.tick * w.step.num) / w.step.den - c.since,
    a = Math.exp(c.s),
    g = c.grid,
    mass = g ? gridMass(g) : c.mass,
    [A, B] = c.domains;
  const out = {
    lnScale: c.s,
    scale: a,
    hubble: hubble(t, c.s, w.params, c.shift),
    density: mass / (c.volume * a ** 3),
    background: c.temp,
    comoving: mass,
    separation:
      A && B ? a * norm(sub(B.x, A.x)) : c.markers.length > 1 ? a * norm(sub(c.markers[1], c.markers[0])) : null,
  };
  Object.assign(out, sharesAt(t, c.s, w.params, c.shift));
  if (g)
    Object.assign(out, {
      haloes: g.halos.length,
      starsBorn: g.halos.reduce((s, q) => s + q.past.count + q.stars.length, 0),
      planetMass: g.halos.reduce((s, q) => s + q.past.planets + q.stars.reduce((m, x) => m + x.planets, 0), 0),
      bound: g.halos.reduce((s, q) => s + haloMass(q), 0) / mass,
      entropy: entropy(g),
      contrast: contrast(g),
    });
  if (c.branes)
    Object.assign(out, {
      braneGap: c.branes.gap,
      braneA: c.branes.layers[0].stock,
      braneB: c.branes.layers[1].stock,
      braneTouches: c.branes.touches,
    });
  if (c.quantum)
    Object.assign(out, {
      quantumState: c.quantum.now + 1,
      quantumSpread: spreadOf(c.quantum),
      quantumJumps: c.quantum.jumps,
    });
  return out;
}

/** Для хеша: имена не в счёт, миры областей входят своими хешами. */
export const canonCosmos = (c, hash) => ({
  ...c,
  ...(c.branes ? { branes: { ...c.branes, layers: c.branes.layers.map(x => x.stock) } } : {}),
  domains: c.domains.map(({ name, world, ...d }) => ({ ...d, hash: hash(world) })),
  channels: c.channels.map(({ name, ...q }) => q),
  parcels: c.parcels.map(({ event, name, ...x }) => x),
  grid: c.grid && {
    ...c.grid,
    origin: undefined,
    halos: c.grid.halos.map(({ event, ...q }) => ({ ...q, stars: q.stars.map(({ event: e, ...s }) => s) })),
  },
});

/** Проверка космоса из файла. checkWorld — проверка мира области. */
export function checkCosmos(c, w, path, checkWorld) {
  const bad = (k, m) => [diag('cosmos.' + k, `${path}.${k}`, m)],
    fin = (o, ks) => ks.every(k => Number.isFinite(o[k])),
    text = x => typeof x === 'string' && x.length <= 120,
    nat = x => Number.isSafeInteger(x) && x >= 0;
  if (!c || typeof c !== 'object') return bad('shape', 'Нет состояния космоса.');
  if (JSON.stringify(c.rules) !== JSON.stringify(COSMIC_RULES))
    return bad('rules', 'Версии правил космоса не совпадают с этой сборкой.');
  if (
    !fin(c, ['s', 'shift', 'since', 'volume', 'mass', 'made', 'lost', 'temp']) ||
    !(c.volume > 0) ||
    Math.abs(c.s) > COSMIC_LIMITS.scale ||
    Math.min(c.mass, c.made, c.lost, c.temp, c.since) < 0 ||
    c.since > (w.tick * w.step.num) / w.step.den ||
    !Object.hasOwn(PHASES, String(c.phase))
  )
    return bad('state', 'Повреждено состояние расширения.');
  if (!Array.isArray(c.markers) || c.markers.length > COSMIC_LIMITS.markers || !c.markers.every(isVec3))
    return bad('markers', 'Повреждены метки.');
  if (!c.counters || !['domain', 'channel', 'parcel'].every(k => nat(c.counters[k])))
    return bad('counters', 'Повреждены счётчики космоса.');
  if (w.params?.branes === 'on' ? !validBranes(c.branes) : c.branes !== undefined && !validBranes(c.branes))
    return bad('branes', 'Повреждены данные слоёв.');
  if (w.params?.quantum === 'on' ? !validGeometry(c.quantum) : c.quantum !== undefined && !validGeometry(c.quantum))
    return bad('quantum', 'Повреждены данные квантовой геометрии.');
  const g = c.grid;
  if (g !== null) {
    const N = g?.n * g?.n,
      arr = (a, lo) => Array.isArray(a) && a.length === N && a.every(x => Number.isFinite(x) && x >= lo);
    if (
      !Number.isInteger(g?.n) ||
      g.n < 4 ||
      g.n > COSMIC_LIMITS.grid ||
      !(g.size > 0) ||
      !arr(g.gas, 0) ||
      !arr(g.temp, 0) ||
      !arr(g.metal, 0) ||
      g.metal.some(x => x > 1 + 1e-9) ||
      !arr(g.wait, 0) ||
      !arr(g.px, -Infinity) ||
      !arr(g.py, -Infinity) ||
      !nat(g.count)
    )
      return bad('grid', 'Повреждена сетка газа.');
    if (
      g.origin !== undefined &&
      !(
        g.origin &&
        Object.keys(g.origin).sort().join() === 'amplitude,length,lump,mass,metal,slope,temperature,width' &&
        Object.values(g.origin).every(Number.isFinite)
      )
    )
      return bad('grid', 'Повреждено описание сетки.');
    if (
      !Array.isArray(g.halos) ||
      !g.halos.every(
        q =>
          q &&
          text(q.id) &&
          (q.event === null || text(q.event)) &&
          nat(q.cell) &&
          q.cell < N &&
          Array.isArray(q.sources) &&
          q.sources.every(i => nat(i) && i < N) &&
          fin(q, ['born', 'gas', 'metal', 'next']) &&
          ['px', 'py'].every(k => q[k] === undefined || Number.isFinite(q[k])) &&
          q.gas >= 0 &&
          q.past &&
          nat(q.past.count) &&
          fin(q.past, ['m', 'disk', 'planets', 'heavy']) &&
          Math.min(q.past.m, q.past.disk, q.past.planets, q.past.heavy) >= 0 &&
          Array.isArray(q.stars) &&
          q.stars.every(
            x =>
              x &&
              fin(x, ['m', 'disk', 'planets', 'metal', 'born']) &&
              Math.min(x.m, x.disk, x.planets, x.metal) >= 0 &&
              (x.event === null || text(x.event)) &&
              typeof x.alive === 'boolean' &&
              typeof x.tried === 'boolean'
          )
      )
    )
      return bad('halos', 'Повреждён список гало.');
  }
  const ds = [],
    ids = new Set();
  if (!Array.isArray(c.domains) || c.domains.length > COSMIC_LIMITS.domains)
    return bad('domains', 'Повреждён список областей.');
  for (const [i, d] of c.domains.entries()) {
    if (
      !d ||
      !/^d\d+$/.test(String(d.id)) ||
      ids.has(d.id) ||
      Number(d.id.slice(1)) > c.counters.domain ||
      !text(d.name) ||
      !isVec3(d.x) ||
      !ratio(d.per) ||
      !d.base ||
      !nat(d.base.tick) ||
      !nat(d.base.own) ||
      d.world?.profile === COSMIC
    ) {
      ds.push(...bad(`domains[${i}]`, 'Повреждена область.'));
      continue;
    }
    if (i && Number(d.id.slice(1)) < Number(c.domains[i - 1]?.id.slice(1)))
      ds.push(...bad(`domains[${i}]`, 'Области идут не по порядку.'));
    ids.add(d.id);
    const own = checkWorld(d.world, `${path}.domains[${i}].world`);
    ds.push(...own);
    if (
      !own.length &&
      !d.world.halted &&
      d.world.tick !== d.base.own + Math.floor(((w.tick - d.base.tick) * d.per.num) / d.per.den)
    )
      ds.push(...bad(`domains[${i}]`, 'Часы области не соответствуют общим.'));
  }
  if (
    !Array.isArray(c.channels) ||
    !c.channels.every(
      q =>
        q &&
        /^k\d+$/.test(String(q.id)) &&
        text(q.name) &&
        ids.has(q.from) &&
        ids.has(q.to) &&
        q.from !== q.to &&
        Number(q.id.slice(1)) <= c.counters.channel &&
        Math.min(q.delay, q.amount, q.every) >= 0 &&
        typeof q.dry === 'boolean' &&
        Object.hasOwn(CARRIES, String(q.kind)) &&
        ['fixed', 'light'].includes(q.mode) &&
        fin(q, ['delay', 'factor', 'amount', 'every']) &&
        q.factor > 0 &&
        [q.source, q.target].every(x => x === null || text(x)) &&
        (q.last === null || Number.isFinite(q.last))
    ) ||
    new Set(c.channels.map(q => q.id)).size < c.channels.length
  )
    ds.push(...bad('channels', 'Повреждены каналы.'));
  if (
    !Array.isArray(c.parcels) ||
    c.parcels.length > COSMIC_LIMITS.parcels ||
    !c.parcels.every(
      x =>
        x &&
        text(x.id) &&
        text(x.channel) &&
        text(x.name) &&
        /^d\d+$/.test(String(x.from)) &&
        /^d\d+$/.test(String(x.to)) &&
        (x.target === null || text(x.target)) &&
        Number.isFinite(x.factor) &&
        x.factor > 0 &&
        Number.isFinite(x.way) &&
        x.way >= 0 &&
        Object.hasOwn(CARRIES, String(x.kind)) &&
        fin(x, ['amount', 'sent']) &&
        x.amount >= 0 &&
        nat(x.tick) &&
        [x.due, x.left].every(v => v === null || (Number.isFinite(v) && v >= 0)) &&
        /^p\d+$/.test(x.id) &&
        Number(x.id.slice(1)) <= c.counters.parcel &&
        (x.due === null) !== (x.left === null) &&
        (x.event === null || text(x.event))
    ) ||
    new Set(c.parcels.map(x => x.id)).size < c.parcels.length
  )
    ds.push(...bad('parcels', 'Повреждены посылки.'));
  return ds;
}
export { EXPANSIONS };

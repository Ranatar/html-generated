// Файлы: снимок мира (*.universe.json) и опыт с ветвями (*.experiment.json). Чтение — сначала полная проверка, потом мир.
import { COEFFICIENTS, alienCoefficients } from '../laws/coefficients.js';
import { hashOf } from '../core/canon.js';
import { physicalHash, checkBody, RULES, LIMITS, withReference } from '../core/world.js';
import { INSTRUMENTS } from '../observation/signals.js';
import { KIND_INFO, buildParts } from '../laws/components.js';
import {
  ADDED_IN_4,
  ADDED_IN_5,
  ADDED_IN_6,
  ADDED_IN_7,
  ADDED_IN_8,
  PROFILES,
  ENGINE_VERSION,
  checkParam,
  defaultsOf,
  diag,
  legacyOf,
} from '../laws/params.js';
import { isVec3 } from '../core/vec.js';
import { cmpId } from '../core/ids.js';
import { checkCosmos, COSMIC } from '../core/cosmos.js';
import { checkRules, ROLES } from '../roles/roles.js';
import { validStudy } from '../roles/study.js';
import { validStructures, present } from '../systems/structures.js';
import { mismatch } from '../paradigms/base.js';
import { soundWatch, watchSpec } from '../paradigms/collective.js';
import { checkNet, EVENT } from '../paradigms/index.js';
import { TASKS } from '../scenarios/tasks.js';
import { validHabitat, LIFE_RULES, LIFE_LIMITS } from '../systems/life.js';
import { validMinds } from '../systems/minds.js';
import { checkDossier } from './thesis.js';
import { checkDeclared } from '../systems/declared.js';
import { validExotic } from '../systems/exotic.js';
import { validNested, validOuter } from '../systems/nested-commands.js';
import { validSociety } from '../systems/society-commands.js';
import { NOISE, branchWorld } from '../history/reseed.js';
import { createTimeline, replay, replaySteps, CHECKPOINT_EVERY, MAX_BRANCHES } from '../history/timeline.js';
import { createRecorder } from '../history/recorder.js';

export const SCHEMA = '2.0';
export const MAX_BYTES = 32 * 1024 * 1024;
const MAX_DEPTH = 64,
  MAX_TICK = 1e12;
/** Сколько работы можно потратить на сверку повтором; единица — такт пары тел (около 5 мкс). */
export const MAX_REPLAY = 1e6;

/** Хроника хранится в файле для ветвей, которые не удастся пересчитать. */
const KEEP_EVENTS = 2000;

const seal = body => ({ ...body, contentHash: hashOf(body) });
const open = file => {
  const { contentHash, createdAt, ...body } = file;
  return { ok: contentHash === hashOf(body), body, createdAt };
};
const stamp = (sealed, now) => ({ ...sealed, createdAt: now }); // дата не входит ни в один хеш

export function worldFile(world, now = new Date().toISOString()) {
  return stamp(
    seal({
      format: 'architect.universe',
      schemaVersion: SCHEMA,
      engineVersion: ENGINE_VERSION,
      coefficients: COEFFICIENTS,
      worldHash: physicalHash(world),
      world,
    }),
    now
  );
}

/** До восьми контрольных снимков по ходу ветви: при расхождении они скажут, где оно началось. */
function checksOf(b) {
  const all = b.marks.filter(
      (m, i) =>
        m.tick > b.forkTick &&
        m.tick < b.head.tick &&
        b.marks[i - 1]?.tick !== m.tick &&
        b.marks[i + 1]?.tick !== m.tick &&
        !b.log.some(l => l.tick === m.tick)
    ),
    n = Math.min(8, all.length);
  return Array.from({ length: n }, (_, i) => all[Math.floor(((i + 0.5) * all.length) / n)]).map(m => ({
    tick: m.tick,
    hash: physicalHash(m),
  }));
}
/** Ветвь и все её предки. */
function lineOf(tl, id) {
  const out = new Set();
  for (let b = tl.branches.get(id); b; b = tl.branches.get(b.parent)) out.add(b.id);
  return out;
}
/** Чем и как посчитан опыт: если на другой машине повтор разойдётся, отсюда видно почему. */
export const MATH = {
  version: 'double.v1',
  random: 'philox4x32-10',
  functions: 'Math браузера: +, −, ×, ÷ и √ точны до последнего знака, exp, log, sin, cos — нет',
};
const runtime = () => {
  try {
    return String(globalThis.navigator?.userAgent ?? `node ${globalThis.process?.version}`).slice(0, 300);
  } catch {
    return '';
  }
};
/** only — сохранить одну ветвь с предками; view — камера, слои и панели: на расчёт они не влияют. */
export function experimentFile(
  tl,
  {
    title = 'Опыт',
    note = '',
    thesis = null,
    view = null,
    only = null,
    host = runtime(),
    now = new Date().toISOString(),
  } = {}
) {
  const line = only ? lineOf(tl, only) : null,
    branches = [...tl.branches.values()]
      .filter(b => !line || line.has(b.id))
      .map(b => ({
        id: b.id,
        name: b.name,
        parent: b.parent,
        forkTick: b.forkTick,
        forkRevision: b.forkRevision,
        forkHash: b.forkHash,
        change: b.change,
        noise: b.noise ?? 'common',
        log: b.log,
        head: { tick: b.head.tick, revision: b.head.revision, hash: physicalHash(b.head), world: b.head },
        ...(b.parent ? {} : { root: b.root }),
        events: b.events.slice(-KEEP_EVENTS),
        checks: checksOf(b),
      }));
  return stamp(
    seal({
      format: 'architect.experiment',
      schemaVersion: SCHEMA,
      engineVersion: ENGINE_VERSION,
      title,
      note,
      math: MATH,
      coefficients: COEFFICIENTS,
      runtime: host,
      view,
      active: only ?? tl.active,
      counter: tl.counter,
      branches,
      ...(thesis ? { thesis } : {}),
    }),
    now
  );
}

function depth(v, left = MAX_DEPTH) {
  if (v === null || typeof v !== 'object') return true;
  return left > 0 && Object.values(v).every(x => depth(x, left - 1));
}

const nat = (x, max = MAX_TICK) => Number.isSafeInteger(x) && x >= 0 && x <= max;
const isCommand = c =>
  c &&
  typeof c === 'object' &&
  typeof c.id === 'string' &&
  nat(c.tick) &&
  Number.isFinite(c.seq) &&
  typeof c.kind === 'string';

/** Все поля мира и тела. Лишнее поле в хеш не попало бы, и файл молча значил бы не то, что в нём написано. */
const WORLD_FIELDS = new Set(
  'format,schema,engine,rules,worldId,branchId,profile,seed,step,params,tick,revision,halted,entities,pending,applied,counters,ledger,reference,encounters,signals,instruments,trace,tasks,party,net,structures,study,nested,outer,exotic,laws,gauges,cosmos,life,minds,society,watch'.split(
    ','
  )
);
const BODY_FIELDS = new Set(
  'id,line,kind,name,m,r,x,v,spin,heat,parents,tracer,star,dwarf,pulsar,quasar,climate,galaxy,halo,cloud'.split(',')
);
/** Полная проверка мира из файла: типы, длины, конечность, уникальность ID, ссылки. */
export function checkWorld(w, path = 'world') {
  const bad = (code, p, m) => [diag(code, `${path}.${p}`, m)];
  if (!w || typeof w !== 'object' || w.format !== 'architect.world')
    return [diag('world.format', path, 'Это не снимок мира.')];
  if (w.schema !== SCHEMA)
    return bad('world.schema', 'schema', `Версия данных «${w.schema}» не поддерживается (нужна ${SCHEMA}).`);
  if (!Object.hasOwn(PROFILES, String(w.profile)))
    return bad('world.profile', 'profile', `Неизвестный профиль «${w.profile}».`);
  if (
    JSON.stringify(w.rules, Object.keys(RULES).sort()) !== JSON.stringify(RULES, Object.keys(RULES).sort()) ||
    Object.keys(w.rules ?? {}).length !== Object.keys(RULES).length
  ) {
    // чужой модуль — не повреждение: такой мир можно посмотреть, но не продолжить
    const alien =
        w.rules && typeof w.rules === 'object' ? Object.keys(w.rules).filter(k => w.rules[k] !== RULES[k]) : [],
      ours =
        alien.length > 0 &&
        Object.keys(RULES).every(k => k in w.rules) &&
        Object.values(w.rules).every(v => Number.isSafeInteger(v) && v > 0);
    const ds = bad('world.rules', 'rules', 'Версии правил не совпадают с этой сборкой: точное продолжение невозможно.');
    if (!ours) return ds;
    const rest = checkWorld({ ...w, rules: RULES }, path);
    return rest.length && !rest.every(d => d.unknown)
      ? ds
      : [{ ...ds[0], unknown: true, needs: alien.map(k => `${k}@${w.rules[k]}`) }, ...rest];
  }
  if (!nat(w.tick) || !nat(w.revision)) return bad('world.clock', 'tick', 'Неверные часы мира.');
  if (!w.step || ![w.step.num, w.step.den].every(x => Number.isSafeInteger(x) && x > 0))
    return bad('world.step', 'step', 'Неверный шаг.');
  if (typeof w.seed !== 'string' || !w.seed || typeof w.worldId !== 'string' || typeof w.branchId !== 'string')
    return bad('world.seed', 'seed', 'Нет зерна или идентификатора.');
  const ds = [];
  for (const id of PROFILES[w.profile].params) {
    const d = checkParam(w.profile, id, w.params?.[id], `${path}.params.${id}`);
    if (d) ds.push(d);
  }
  if (Object.keys(w.params ?? {}).length !== PROFILES[w.profile].params.length)
    ds.push(...bad('world.params', 'params', 'Набор параметров не соответствует профилю.'));
  if (w.params?.partAt > w.params?.joinAt)
    ds.push(...bad('world.params', 'params.partAt', 'Порог распада выше порога объединения.'));
  if (!Array.isArray(w.entities) || w.entities.length > LIMITS.bodies)
    return [...ds, ...bad('world.entities', 'entities', 'Нет списка тел или он слишком велик.')];
  const ids = new Set();
  const odd = Object.keys(w).find(k => !WORLD_FIELDS.has(k));
  if (odd) ds.push(...bad('world.field', odd, `Поля «${odd}» у мира не бывает.`));
  w.entities.forEach((b, i) => {
    const p = `entities[${i}]`;
    const extra = b && typeof b === 'object' ? Object.keys(b).find(k => !BODY_FIELDS.has(k)) : null;
    if (extra) ds.push(...bad('body.field', `${p}.${extra}`, `Поля «${extra}» у тела не бывает.`));
    if (!b || typeof b.id !== 'string' || !/^b\d{4,}$/.test(b.id) || typeof b.line !== 'string') {
      ds.push(...bad('body.id', p, 'У тела нет правильного ID.'));
      return;
    }
    if (ids.has(b.id)) ds.push(...bad('body.duplicate', p, `ID «${b.id}» повторяется.`));
    ids.add(b.id);
    if (Number(b.id.slice(1)) > w.counters?.body)
      ds.push(...bad('body.counter', p, `ID «${b.id}» больше счётчика тел.`));
    if (!isVec3(b.spin) || !Number.isFinite(b.heat) || !Array.isArray(b.parents) || typeof b.tracer !== 'boolean')
      ds.push(...bad('body.fields', p, 'Неполные данные тела.'));
    ds.push(...checkBody(b, [], w.params ?? {}, `${path}.${p}`, false));
  });
  if (!ds.length && w.params.epsilon === 0) {
    const at = new Map();
    for (const b of w.entities) {
      if (KIND_INFO[b.kind].extended) continue;
      const k = b.x.join(),
        o = at.get(k);
      if (o && (o.m > 0 || b.m > 0))
        ds.push(...bad('body.coincident', 'entities', `Центры тел «${o.name}» и «${b.name}» совпадают.`));
      if (!o || b.m > 0) at.set(k, b);
    }
  }
  if (w.profile === COSMIC ? w.entities.length : w.cosmos !== undefined)
    ds.push(...bad('world.cosmos', 'cosmos', 'Области и тела перепутаны.'));
  if (w.profile === COSMIC && !ds.length) ds.push(...checkCosmos(w.cosmos, w, `${path}.cosmos`, checkWorld));
  if (w.profile === EVENT ? w.entities.length || !w.net : w.net !== undefined)
    ds.push(...bad('world.net', 'net', 'Узлы и тела перепутаны.'));
  if (
    w.structures !== undefined &&
    (w.cosmos ||
      w.net ||
      !(() => {
        try {
          return validStructures(
            w.structures,
            w,
            b =>
              b &&
              typeof b.id === 'string' &&
              /^b\d{4,}$/.test(b.id) &&
              Number(b.id.slice(1)) <= w.counters?.body &&
              isVec3(b.spin) &&
              Number.isFinite(b.heat) &&
              Array.isArray(b.parents) &&
              typeof b.tracer === 'boolean' &&
              !checkBody(b, [], w.params ?? {}, `${path}.structures`, false).length
          );
        } catch {
          return false;
        }
      })())
  )
    ds.push(...bad('world.structures', 'structures', 'Повреждены данные червоточин или струн.'));
  const sound = f => {
    try {
      return f();
    } catch {
      return false;
    }
  }; // повреждённая часть может оказаться любой формы
  const whole = ds.length ? w : { ...w, entities: present(w) }; // жители могут быть и на теле, которое сейчас внутри червоточины
  if (w.cosmos && (w.life || w.minds || w.society))
    ds.push(...bad('world.life', 'life', 'Жизнь и общества бывают только внутри областей.'));
  if (
    !ds.length &&
    w.life !== undefined &&
    !sound(
      () =>
        JSON.stringify(w.life.rules) === JSON.stringify(LIFE_RULES) &&
        nat(w.life.counters.line) &&
        nat(w.life.counters.step) &&
        Number.isFinite(w.life.acc) &&
        w.life.acc >= 0 &&
        Array.isArray(w.life.list) &&
        w.life.list.length <= LIFE_LIMITS.habitats &&
        new Set(w.life.list.map(h => h.body)).size === w.life.list.length &&
        w.life.list.every(
          h =>
            validHabitat(h) &&
            whole.entities.find(b => b.id === h.body)?.climate &&
            h.lines.every(l => Number(l.id.slice(1)) <= w.life.counters.line)
        )
    )
  )
    ds.push(...bad('world.life', 'life', 'Повреждены данные жизни.'));
  if (!ds.length && w.minds !== undefined && !sound(() => validMinds(w.minds, whole)))
    ds.push(...bad('world.minds', 'minds', 'Повреждены данные субъектов.'));
  if (!ds.length && w.society !== undefined && !sound(() => validSociety(w.society, whole)))
    ds.push(...bad('world.society', 'society', 'Повреждены данные обществ.'));
  if (
    w.watch !== undefined &&
    !(w.society && sound(() => mismatch({ watch: w.watch }, { watch: watchSpec('g') }) === null && soundWatch(w.watch)))
  )
    ds.push(...bad('world.watch', 'watch', 'Повреждены записи о коллективах.'));
  if (!ds.some(d => !d.unknown) && w.outer !== undefined && !sound(() => validOuter(w.outer)))
    ds.push(...bad('world.outer', 'outer', 'Повреждена связь с внешним миром.'));
  if ((w.cosmos && (w.laws || w.gauges)) || (w.net && (w.laws || w.gauges)))
    ds.push(...bad('world.laws', 'laws', 'Законы из файла действуют только в мирах с телами.'));
  else if (!ds.length) ds.push(...checkDeclared(w, path));
  if (
    !ds.some(d => !d.unknown) &&
    w.exotic !== undefined &&
    (w.cosmos || w.net || !sound(() => validExotic(w.exotic, w)))
  )
    ds.push(...bad('world.exotic', 'exotic', 'Повреждены формы на других носителях.'));
  if (
    !ds.some(d => !d.unknown) &&
    w.nested !== undefined &&
    (w.cosmos || w.net || !sound(() => validNested(w.nested, w, x => checkWorld(x, `${path}.nested`))))
  )
    ds.push(...bad('world.nested', 'nested', 'Повреждены вложенные миры.'));
  if (w.net && !ds.length) {
    const at = sound(() => checkNet(w) ?? 'ok') || 'net';
    if (at !== 'ok') ds.push(...bad('world.net', at, 'Повреждены данные событийного мира.'));
    if (w.life || w.society || w.minds || w.instruments?.length)
      ds.push(...bad('world.net', 'net', 'В событийном мире нет тел, жизни и приборов.'));
  }
  const ext = w.ledger?.external;
  if (
    !ext ||
    !isVec3(ext.momentum) ||
    !isVec3(ext.angular) ||
    !Number.isFinite(ext.energy) ||
    !Number.isFinite(ext.mass) ||
    !Number.isFinite(w.ledger.exchange)
  )
    ds.push(...bad('world.ledger', 'ledger', 'Повреждён счёт внешних воздействий.'));
  const ref = w.reference;
  const fields = (o, list) => !!o && typeof o === 'object' && Object.keys(o).sort().join() === list;
  if (
    !fields(ref, 'angular,center,energy,exchange,external,momentum,scale,tick') ||
    !Number.isSafeInteger(ref.tick) ||
    ref.tick < 0 ||
    !(
      fields(ref.external, 'angular,energy,mass,momentum') ||
      (fields(ref.external, 'angular,energy,heat,mass,momentum') && Number.isFinite(ref.external.heat))
    ) ||
    !Number.isFinite(ref.energy) ||
    !isVec3(ref.momentum) ||
    !isVec3(ref.angular) ||
    !isVec3(ref.center) ||
    !ref.external ||
    !Number.isFinite(ref.exchange) ||
    !Number.isFinite(ref.scale) ||
    !isVec3(ref.external.momentum) ||
    !isVec3(ref.external.angular) ||
    !Number.isFinite(ref.external.energy)
  )
    ds.push(...bad('world.reference', 'reference', 'Повреждены опорные значения.'));
  if (
    !w.counters ||
    !nat(w.counters.body) ||
    !nat(w.counters.event) ||
    !nat(w.counters.attempt) ||
    !nat(w.counters.signal) ||
    !nat(w.counters.instrument)
  )
    ds.push(...bad('world.counters', 'counters', 'Повреждены счётчики.'));
  if (!Array.isArray(w.pending) || !w.pending.every(c => isCommand(c) && c.tick >= w.tick))
    ds.push(...bad('world.pending', 'pending', 'Повреждена очередь команд.'));
  if (!Array.isArray(w.applied) || !w.applied.every(x => typeof x === 'string'))
    ds.push(...bad('world.applied', 'applied', 'Повреждён список команд.'));
  if (w.halted !== null && (typeof w.halted?.code !== 'string' || typeof w.halted.message !== 'string'))
    ds.push(...bad('world.halted', 'halted', 'Повреждён признак остановки.'));
  const P = w.party,
    allowed =
      P &&
      {
        sandbox: [],
        architect: [],
        demiurge: ['budget', 'spent'],
        researcher: ['disclosed'],
        inner: ['group', 'known', 'disclosed'],
      }[P.role];
  if (
    !P ||
    !Object.hasOwn(ROLES, String(P.role)) ||
    !(P.scenario === null || typeof P.scenario === 'string') ||
    Object.keys(P).some(k => !['role', 'scenario', 'rules', 'acts', 'start', ...allowed].includes(k)) ||
    (P.disclosed !== undefined && typeof P.disclosed !== 'boolean') ||
    (P.acts !== undefined && !nat(P.acts)) ||
    (P.start !== undefined && !(nat(P.start) && P.start <= w.tick)) ||
    (P.rules !== undefined && checkRules(P.rules).length)
  )
    ds.push(...bad('world.party', 'party', 'Роль партии описана неверно.'));
  else if (P.role === 'demiurge' && !(nat(P.budget, 1000) && nat(P.spent, 1000) && P.spent <= P.budget))
    ds.push(...bad('world.party', 'party.spent', 'Потрачено больше, чем было.'));
  else if (
    P.role === 'inner' &&
    !(
      typeof P.group === 'string' &&
      Array.isArray(P.known) &&
      P.known.length <= 400 &&
      P.known.every(q => q && typeof q.id === 'string' && ['planet', 'star', 'flash', 'group', 'nest'].includes(q.kind))
    )
  )
    ds.push(...bad('world.party', 'party', 'Повреждены знания наблюдателя.'));
  if (
    (P?.role === 'researcher') !== (w.study !== undefined) ||
    (w.study !== undefined &&
      !(() => {
        try {
          return validStudy(w.study, w);
        } catch {
          return false;
        }
      })())
  )
    ds.push(...bad('world.study', 'study', 'Повреждены данные исследователя.'));
  if (
    !Array.isArray(w.tasks) ||
    !w.tasks.every(
      t =>
        t &&
        Object.hasOwn(TASKS, String(t.kind)) &&
        typeof t.attempt === 'string' &&
        ['active', 'done', 'failed', 'cancelled', 'open'].includes(t.status) &&
        t.args &&
        typeof t.args === 'object' &&
        t.progress &&
        typeof t.progress === 'object' &&
        TASKS[t.kind].valid(t.progress)
    )
  )
    ds.push(...bad('world.tasks', 'tasks', 'Повреждены задания.'));
  const text = x => typeof x === 'string' && x.length <= 120,
    list = (x, ok) => Array.isArray(x) && x.length <= 100000 && x.every(e => e && typeof e === 'object' && ok(e)),
    fin = (o, ks) => ks.every(k => Number.isFinite(o[k]));
  if (
    !list(
      w.encounters,
      e =>
        text(e.a) &&
        text(e.b) &&
        nat(e.since) &&
        fin(e, ['held', 'gas', 'closest']) &&
        (e.cloud === null || text(e.cloud)) &&
        (e.tide === undefined ||
          (Array.isArray(e.tide) && e.tide.length === 2 && e.tide.every(x => Number.isFinite(x) && x >= 0))) &&
        [e.a, e.b].every(id => w.entities.find(b => b?.id === id)?.galaxy)
    )
  )
    ds.push(...bad('world.encounters', 'encounters', 'Повреждён список встреч галактик.'));
  if (
    !list(
      w.signals,
      s =>
        text(s.id) && text(s.event) && ['gravity', 'light'].includes(s.kind) && isVec3(s.x) && fin(s, ['strength', 't'])
    )
  )
    ds.push(...bad('world.signals', 'signals', 'Повреждены сигналы.'));
  if (
    !list(
      w.instruments,
      q =>
        text(q.id) &&
        text(q.name) &&
        Object.hasOwn(INSTRUMENTS, String(q.kind)) &&
        (q.body === null ? isVec3(q.x) : text(q.body)) &&
        fin(q, ['threshold']) &&
        [q.range, q.gain].every(x => x === undefined || (Number.isFinite(x) && x > 0)) &&
        (q.broken === undefined || typeof q.broken === 'boolean') &&
        (q.downs === undefined ||
          list(
            q.downs,
            d => Array.isArray(d) && d.length === 2 && Number.isFinite(d[0]) && (d[1] === null || Number.isFinite(d[1]))
          )) &&
        list(q.log, r => text(r.signal) && text(r.event) && fin(r, ['emitted', 'received', 'distance', 'value'])) &&
        Array.isArray(q.passed) &&
        q.passed.every(text)
    )
  )
    ds.push(...bad('world.instruments', 'instruments', 'Повреждены приборы.'));
  if (!w.trace || typeof w.trace !== 'object' || Array.isArray(w.trace) || !Object.values(w.trace).every(text))
    ds.push(...bad('world.trace', 'trace', 'Повреждены причинные ссылки.'));
  return ds;
}

// ---------- файлы R1 ----------
const R1_RULES = { 'gravity.pairs': 1, 'integrator.verlet-substeps': 1, 'contact.merge': 1, 'kicks.philox': 1 };
const isR1 = w =>
  w &&
  typeof w === 'object' &&
  w.rules &&
  Object.keys(R1_RULES).length === Object.keys(w.rules).length &&
  Object.keys(R1_RULES).every(k => w.rules[k] === 1);
/** Что хранил R1: движение и законы сохранения. Топлива, климата и счёта обмена там не было — их не с чем сверять. */
const motionHash = w =>
  hashOf([
    w.tick,
    w.halted,
    w.ledger.external,
    [...w.entities]
      .sort((a, b) => cmpId(a.id, b.id))
      .map(b => [b.id, b.line, b.kind, b.m, b.r, b.x, b.v, b.spin, b.heat, b.parents, b.tracer]),
  ]);
/** Мир R1 → R2: новые механики выключены, поэтому движение тел должно остаться тем же. */
function fromR1(w) {
  const params = {
    ...defaultsOf(w.profile),
    ...Object.fromEntries(
      ADDED_IN_8.flat()
        .filter(k => PROFILES[w.profile].params.includes(k))
        .map(k => [k, legacyOf(w.profile, k)])
    ),
    ...w.params,
  };
  const entities = w.entities.map(b => ({ ...b, ...buildParts(b.kind, {}, b) }));
  return withReference({
    ...w,
    engine: ENGINE_VERSION,
    rules: RULES,
    params,
    entities,
    counters: { ...w.counters, signal: 0, instrument: 0 },
    ledger: { ...w.ledger, exchange: 0 },
    encounters: [],
    signals: [],
    instruments: [],
    trace: {},
  });
}
/** Миры прежних выпусков: группы параметров, которых в них нет целиком. Сами механики были бы выключены. */
const missing = w =>
  w && typeof w === 'object' && w.params && typeof w.params === 'object' && Object.hasOwn(PROFILES, String(w.profile))
    ? [ADDED_IN_4, ...ADDED_IN_5, ...ADDED_IN_6, ...ADDED_IN_7, ...ADDED_IN_8]
        .filter(g => PROFILES[w.profile].params.includes(g[0]) && g.every(k => !(k in w.params)))
        .flat()
    : [];
/** Миры внутри мира: области космоса, вложенные миры групп и их копии. */
const innerOf = w =>
  [w?.cosmos?.domains, w?.nested?.sims, w?.nested?.copies].flatMap(list =>
    Array.isArray(list) ? list.map(q => q?.world).filter(Boolean) : []
  );
const lacks = w => missing(w).length > 0 || innerOf(w).some(lacks);
function renew(w) {
  const within = q => (lacks(q.world) ? { ...q, world: renew(q.world) } : q);
  return {
    ...w,
    engine: ENGINE_VERSION,
    params: { ...w.params, ...Object.fromEntries(missing(w).map(k => [k, legacyOf(w.profile, k)])) },
    ...(w.cosmos ? { cosmos: { ...w.cosmos, domains: w.cosmos.domains.map(within) } } : {}),
    ...(w.nested
      ? { nested: { ...w.nested, sims: w.nested.sims.map(within), copies: w.nested.copies.map(within) } }
      : {}),
  };
}
function migrate(data) {
  const r = migrateR1(data),
    d = r.data,
    one = d.format === 'architect.universe',
    worlds = one
      ? [d.world]
      : Array.isArray(d.branches)
        ? d.branches.flatMap(b => [b?.root, b?.head?.world]).filter(Boolean)
        : [];
  if (r.moved || !worlds.some(lacks)) return r;
  const note = 'Файл прежнего выпуска: механики, которых в нём не было, выключены, остальное без изменений.';
  const sealed = one
    ? physicalHash(d.world) === d.worldHash
    : d.branches.every(b => physicalHash(b.head.world) === b.head.hash);
  if (!sealed) return { data: d, moved: null };
  if (one) {
    const world = renew(d.world);
    return { data: { ...d, world, worldHash: physicalHash(world) }, moved: note };
  }
  return {
    moved: note,
    data: {
      ...d,
      branches: d.branches.map(b => {
        const world = renew(b.head.world);
        return {
          ...b,
          forkHash: null,
          ...(b.root ? { root: renew(b.root) } : {}),
          head: { ...b.head, world, hash: physicalHash(world) },
        };
      }),
    },
  };
}
/** @returns файл в нынешнем виде и список переносов; чужие и нынешние файлы возвращаются как есть */
function migrateR1(data) {
  const worlds =
    data.format === 'architect.universe'
      ? [data.world]
      : Array.isArray(data.branches)
        ? data.branches.flatMap(b => [b?.root, b?.head?.world]).filter(Boolean)
        : [];
  if (
    !worlds.length ||
    !worlds.every(
      w =>
        isR1(w) &&
        Object.hasOwn(PROFILES, String(w.profile)) &&
        Array.isArray(w.entities) &&
        w.entities.every(b => b && Object.hasOwn(KIND_INFO, String(b.kind))) &&
        w.ledger &&
        w.counters &&
        w.params &&
        isVec3(w.ledger.external?.momentum)
    )
  )
    return { data, moved: null };
  const note = 'Файл выпуска R1: новые механики в нём выключены, движение пересчитано по правилам R2.';
  if (data.format === 'architect.universe') {
    const world = fromR1(data.world);
    return { data: { ...data, world, worldHash: physicalHash(world) }, moved: note };
  }
  return {
    moved: note,
    data: {
      ...data,
      moved: true,
      branches: data.branches.map(b => {
        const world = fromR1(b.head.world);
        return {
          ...b,
          forkHash: null,
          ...(b.root ? { root: fromR1(b.root) } : {}),
          head: { ...b.head, world, hash: physicalHash(world) },
        };
      }),
    },
  };
}

/** Разобрать текст файла. Ничего не меняет снаружи: вызывающий сам решает, заменять ли мир. */
export function readFile(text) {
  const fail = (code, message, fix) => ({ kind: null, diagnostics: [diag(code, '', message, fix)] });
  if (text.length > MAX_BYTES) return fail('file.size', 'Файл больше 32 МиБ.');
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return fail('file.json', 'Файл повреждён: это не JSON.', 'Проверьте, что файл скачан целиком.');
  }
  if (!data || typeof data !== 'object' || !depth(data)) return fail('file.shape', 'Неожиданное устройство файла.');
  if (data.version === '1.0' && Array.isArray(data.objects)) return { kind: 'legacy', data, diagnostics: [] };
  if (data.format !== 'architect.universe' && data.format !== 'architect.experiment')
    return fail('file.format', 'Это не файл «Архитектора Вселенной».');
  if (data.schemaVersion !== SCHEMA)
    return {
      ...fail(
        'file.version',
        `Версия файла ${data.schemaVersion}; эта сборка читает ${SCHEMA}.`,
        'Откройте файл в более новой сборке. Мир не загружен.'
      ),
      summary: { format: data.format, schemaVersion: data.schemaVersion, title: String(data.title ?? '') },
    };
  let o;
  try {
    o = open(data);
  } catch {
    return fail('file.numbers', 'В файле недопустимые числа.');
  }
  if (!o.ok) return fail('file.hash', 'Контрольная сумма не сходится: файл изменён или повреждён.');
  const odd = data.coefficients === undefined ? [] : alienCoefficients(data.coefficients),
    notes = odd.length
      ? [
          diag(
            'file.coefficients',
            'coefficients',
            `Постоянные законов в файле не те, что в этой сборке: ${odd.slice(0, 6).join(', ')}${odd.length > 6 ? ` и ещё ${odd.length - 6}` : ''}.`,
            'Мир продолжится по числам этой сборки; сходится ли прошлое, покажет сверка.',
            'warning'
          ),
        ]
      : [];
  let moved = null;
  const given = data; // чужой мир показывается и отдаётся таким, каким пришёл, без переноса
  try {
    ({ data, moved } = migrate(data));
  } catch {
    return fail('file.migrate', 'Файл прежнего выпуска повреждён.');
  }
  if (data.format === 'architect.universe') {
    const ds = checkWorld(data.world);
    if (ds.every(d => d.unknown) && physicalHash(data.world) !== data.worldHash)
      ds.push(diag('world.hash', 'worldHash', 'Хеш мира не сходится.'));
    if (ds.length && ds.every(d => d.unknown)) return snapshot(given.world, ds);
    return ds.length
      ? { kind: null, diagnostics: ds }
      : { kind: 'universe', world: data.world, moved, diagnostics: notes };
  }
  const ds = checkExperiment(data);
  if (ds.length && ds.every(d => d.unknown))
    return snapshot(given.branches.find(b => b.id === given.active).head.world, ds);
  return ds.length ? { kind: null, diagnostics: ds } : { kind: 'experiment', data, moved, diagnostics: notes };
}

/** Мир, для которого в сборке нет нужного модуля: только просмотр. Похожий закон вместо него не подставляется. */
const snapshot = (world, ds) => ({
  kind: 'snapshot',
  world,
  missing: [...new Set(ds.flatMap(d => d.needs ?? [d.message]))],
  diagnostics: ds.map(d => ({ ...d, severity: 'warning' })),
});

function checkExperiment(d) {
  if (!Array.isArray(d.branches) || !d.branches.length || d.branches.length > MAX_BRANCHES)
    return [
      diag('file.branches', 'branches', d.branches?.length ? `Ветвей больше ${MAX_BRANCHES}.` : 'В опыте нет ветвей.'),
    ];
  if (!nat(d.counter)) return [diag('file.counter', 'counter', 'Повреждён счётчик ветвей.')];
  const ds = d.thesis === undefined ? [] : checkDossier(d.thesis),
    known = new Set();
  d.branches.forEach((b, i) => {
    const p = `branches[${i}]`;
    if (
      !b ||
      !(i === 0 ? b.id === 'main' : /^v\d{2,}$/.test(String(b.id))) ||
      typeof b.name !== 'string' ||
      known.has(b.id)
    ) {
      ds.push(diag('branch.id', p, 'Неверный или повторный ID ветви.'));
      return;
    }
    // родитель обязан идти раньше: это же исключает циклы
    if (i === 0 ? b.parent !== null : !known.has(b.parent))
      ds.push(diag('branch.parent', `${p}.parent`, 'Ветвь ссылается на несуществующего родителя.'));
    known.add(b.id);
    if (i > 0 && Number(b.id.slice(1)) > d.counter)
      ds.push(diag('file.counter', 'counter', `Счётчик ветвей меньше номера «${b.id}»: новая ветвь затёрла бы её.`));
    if (b.noise !== undefined && !Object.hasOwn(NOISE, String(b.noise)))
      ds.push(diag('branch.noise', `${p}.noise`, 'Неизвестная политика случайности.'));
    if (
      !nat(b.forkTick) ||
      !nat(b.forkRevision) ||
      !b.head ||
      !nat(b.head.tick) ||
      !nat(b.head.revision) ||
      b.head.tick < b.forkTick
    )
      ds.push(diag('branch.clock', p, 'Неверные часы ветви.'));
    if (
      !Array.isArray(b.log) ||
      !b.log.every(
        (l, k) =>
          l && nat(l.tick) && nat(l.revision) && isCommand(l.command) && (k === 0 || l.tick >= b.log[k - 1].tick)
      )
    )
      ds.push(diag('branch.log', `${p}.log`, 'Повреждён журнал команд.'));
    if (
      b.events !== undefined &&
      !(
        Array.isArray(b.events) &&
        b.events.length <= 100000 &&
        b.events.every(
          e =>
            e &&
            typeof e.id === 'string' &&
            typeof e.kind === 'string' &&
            nat(e.tick) &&
            Number.isFinite(e.time) &&
            Array.isArray(e.participants) &&
            Array.isArray(e.causes) &&
            e.facts &&
            typeof e.facts === 'object'
        )
      )
    )
      ds.push(diag('branch.events', `${p}.events`, 'Повреждена хроника.'));
    if (i === 0) ds.push(...checkWorld(b.root, `${p}.root`));
    const hw = checkWorld(b.head?.world, `${p}.head.world`);
    ds.push(...hw);
    if (
      hw.every(d => d.unknown) &&
      (b.head.world.tick !== b.head.tick ||
        b.head.world.revision !== b.head.revision ||
        physicalHash(b.head.world) !== b.head.hash)
    )
      ds.push(diag('branch.head', `${p}.head`, 'Снимок ветви не соответствует её часам или хешу.'));
  });
  if (!known.has(d.active)) ds.push(diag('file.active', 'active', 'Активная ветвь не найдена.'));
  return ds;
}

/**
 * Восстановить опыт повтором всех команд с самого начала и сверить хеши. Генератор: между порциями отдаёт
 * {done, total} в тактах, поэтому долгую сверку можно прервать — вызвать return() и взять собранное через partial().
 * При расхождении голова ветви берётся из снимка, а в отчёте появляется пометка (match: false).
 * match: null — ветвь не пересчитана: она открывается со снимка, её прошлое недоступно.
 */
export function createRestore(data, { limit = Infinity } = {}) {
  const root = data.branches[0];
  const tl = createTimeline(root.root, root.name);
  tl.branches.clear();
  const checks = new Map(),
    report = [],
    total = data.branches.reduce((s, b) => s + b.head.tick - b.forkTick, 0);
  let left = limit,
    done = 0;
  const meta = b => ({
    id: b.id,
    name: b.name,
    parent: b.parent,
    forkTick: b.forkTick,
    forkRevision: b.forkRevision,
    change: b.change ?? null,
    noise: b.noise ?? 'common',
    log: b.log,
    sealed: false,
  });
  const line = (b, actual, match, first = null) =>
    report.push({
      id: b.id,
      name: b.name,
      ticks: b.head.tick - b.forkTick,
      expected: b.head.hash,
      actual,
      match,
      ...(first ? { first } : {}),
    });
  /** Где повтор впервые разошёлся: по событиям, сохранённым в файле, и по контрольным снимкам. */
  function match_(b, recorder, events) {
    const at = (b.checks ?? []).map(c => ({ c, ok: checks.get(b.id)?.get(c.tick) === c.hash })).find(x => !x.ok),
      old = new Map(events.map(e => [e.id, e])),
      e = (b.events ?? []).find(x => {
        const y = old.get(x.id);
        return !y || y.kind !== x.kind || y.time !== x.time;
      });
    return at || e
      ? {
          tick: Math.min(at?.c.tick ?? Infinity, e?.tick ?? Infinity),
          snapshot: at?.c.tick ?? null,
          event: e?.id ?? null,
        }
      : { tick: b.head.tick, snapshot: b.head.tick, event: null };
  }
  function blind(b) {
    const head = { ...b.head.world, branchId: b.id };
    tl.branches.set(b.id, {
      ...meta(b),
      forkHash: b.forkHash ?? physicalHash(head),
      root: head,
      head,
      marks: [head],
      events: (b.events ?? []).slice(),
      droppedEvents: 0,
      recorder: createRecorder(head),
    });
    line(b, null, null);
  }
  function* work() {
    for (const b of data.branches) {
      const parent = b.parent && tl.branches.get(b.parent),
        unknown = b.parent && report.find(r => r.id === b.parent)?.match === null;
      const n = Math.max(root.root.entities.length, b.head.world.entities.length) + b.log.length,
        cost = (b.head.tick - b.forkTick) * (1 + (n * n) / 20);
      if (unknown || cost > left) {
        blind(b);
        continue;
      }
      left -= cost;
      const from = parent ? branchWorld(worldFrom(tl, b), b.id, b.noise) : { ...b.root, branchId: b.id };
      const forkOk = b.forkHash === null || physicalHash(from) === b.forkHash;
      const recorder = createRecorder(from),
        marks = [from],
        events = [],
        wanted = new Set((b.checks ?? []).map(c => c.tick));
      checks.set(b.id, new Map());
      const job = replaySteps(from, b.log, b.head.tick, b.head.revision, (w, forced, happened) => {
        recorder.sample(w, forced);
        if (wanted.has(w.tick) && !forced) checks.get(b.id).set(w.tick, physicalHash(w));
        if (happened.length && events.length < 20000) events.push(...happened);
        if (w.tick % CHECKPOINT_EVERY === 0 || forced || happened.length) marks.push(w);
        if (marks.length > 800) {
          const keep = marks.filter((m, i) => i === 0 || i === marks.length - 1 || i % 2 === 0);
          marks.length = 0;
          marks.push(...keep);
        }
      });
      let r;
      for (;;) {
        const s = job.next();
        if (s.done) {
          r = s.value;
          break;
        }
        yield { done: done + s.value - b.forkTick, total };
      }
      done += b.head.tick - b.forkTick;
      const shot = match_(b, recorder, events),
        actual = physicalHash(r.world),
        match = forkOk && (data.moved ? motionHash(r.world) === motionHash(b.head.world) : actual === b.head.hash);
      const head = match ? r.world : { ...b.head.world, branchId: b.id };
      tl.branches.set(b.id, {
        ...meta(b),
        forkHash: b.forkHash ?? physicalHash(from),
        root: from,
        head,
        marks: match ? [...marks, head] : [from, head],
        events,
        droppedEvents: 0,
        recorder,
      });
      line(b, match ? b.head.hash : actual, match, match ? null : shot);
    }
  }
  const finish = () => {
    for (const b of data.branches) if (!tl.branches.has(b.id)) blind(b);
    tl.counter = data.counter;
    tl.active = data.active;
    return { timeline: tl, report };
  };
  return { steps: work(), partial: finish };
}

/** То же одним вызовом; limit ограничивает работу (единица — такт пары тел, около 5 мкс). */
export function restoreExperiment(data, { limit = MAX_REPLAY } = {}) {
  const r = createRestore(data, { limit });
  for (const s of r.steps) void s;
  return r.partial();
}

function worldFrom(tl, b) {
  const p = tl.branches.get(b.parent);
  let w = p.root;
  for (const m of p.marks)
    if (m.tick < b.forkTick || (m.tick === b.forkTick && m.revision <= b.forkRevision)) w = m;
    else break;
  return replay(w, p.log, b.forkTick, b.forkRevision).world;
}

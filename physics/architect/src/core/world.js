// Мир — неизменяемый объект без методов. Любая операция возвращает новый мир, поэтому снимок — это сама ссылка,
// а откат шага — просто отказ от результата. Класть в мир можно только то, что переживёт JSON.
import { PROFILES, checkParam, defaultsOf, diag, ENGINE_VERSION } from '../laws/params.js';
import { KIND_INFO, COMPONENTS, buildParts, derive, checkParts, starOutside, RANGE_TEXT } from '../laws/components.js';
import { add, isVec3, vec, sub, norm } from './vec.js';
import { bodyId, cmpId } from './ids.js';
import { hashOf } from './canon.js';
import { invariants } from '../systems/gravity.js';
import { makeCosmos, canonCosmos, COSMIC } from './cosmos.js';

export const LIMITS = { bodies: 4096, coord: 1e12, mass: 1e12, speed: 1e9, name: 120 };
export const KINDS = Object.fromEntries(Object.entries(KIND_INFO).map(([k, v]) => [k, v.label]));
/** Версии правил. Изменилась формула — растёт номер, и старые файлы честно перестают считаться «теми же». */
export const RULES = {
  'gravity.parts': 1, 'gravity.tree': 1, 'integrator.verlet-substeps': 1, 'contact.merge': 2, 'contact.eject': 1, 'kicks.philox': 1,
  'star.table': 1, 'cloud.form': 1, 'quasar.accretion': 1, 'galaxy.encounter': 1, 'climate.hemispheres': 1, 'signal.front': 1,
};

const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;

/** Проверка полей тела; bodies — с кем не должно быть наложения. created — новое тело или правка, а не чтение из файла. */
export function checkBody(b, bodies, params, path, created = true) {
  const out = [];
  if (!num(b.m, 0, LIMITS.mass)) out.push(diag('body.mass', `${path}.m`, 'Масса должна быть неотрицательным числом.', `От 0 до ${LIMITS.mass}.`));
  else if (b.m === 0 && !b.tracer) out.push(diag('body.massless', `${path}.m`, 'Нулевая масса разрешена только трассеру.', 'Задайте массу больше нуля или отметьте тело как трассер.'));
  else if (b.m > 0 && b.tracer) out.push(diag('body.tracer', `${path}.m`, 'У трассера масса всегда ноль.'));
  if (!num(b.r, 0, LIMITS.coord)) out.push(diag('body.radius', `${path}.r`, 'Радиус должен быть неотрицательным числом.'));
  for (const [f, lim, label] of [['x', LIMITS.coord, 'Положение'], ['v', LIMITS.speed, 'Скорость']]) {
    if (!isVec3(b[f]) || b[f].some((c) => Math.abs(c) > lim)) out.push(diag('body.vector', `${path}.${f}`, `${label}: нужны три конечных числа.`, `Каждое по модулю не больше ${lim}.`));
  }
  if (!Object.hasOwn(KINDS, b.kind)) out.push(diag('body.kind', `${path}.kind`, `Неизвестный вид тела «${b.kind}».`, `Допустимо: ${Object.keys(KINDS).join(', ')}.`));
  if (typeof b.name !== 'string' || b.name.length > LIMITS.name) out.push(diag('body.name', `${path}.name`, `Имя — строка до ${LIMITS.name} знаков.`));
  if (out.length) return out;
  if (b.tracer && !['body', 'planet', 'moon'].includes(b.kind)) out.push(diag('body.tracerKind', `${path}.kind`, `«${KINDS[b.kind]}» не может быть трассером.`, 'Задайте массу.'));
  out.push(...checkParts(b, params, path));
  if (created && starOutside(b, params)) out.push(diag('star.range', `${path}.m`, `Модель звёзд описывает массы ${RANGE_TEXT}.`, 'Измените массу или выключите эволюцию звёзд.'));
  const wide = KIND_INFO[b.kind].extended;
  for (const o of bodies) {
    if (o.id === b.id || (o.m === 0 && b.m === 0) || wide || KIND_INFO[o.kind]?.extended) continue;
    const d = norm(sub(o.x, b.x));
    if (d === 0 && params.epsilon === 0) out.push(diag('body.coincident', `${path}.x`, `Центр совпадает с центром тела «${o.name}».`, 'Сдвиньте тело.'));
    else if (d > 0 && d <= o.r + b.r || d === 0 && o.r + b.r > 0) out.push(diag('body.overlap', `${path}.x`, `Тело накладывается на «${o.name}».`, 'Сдвиньте тело или уменьшите радиус.'));
  }
  return out;
}

const zero = (v) => (v === 0 ? 0 : v); // −0 в мир не попадает

/** Тело из описания: общие поля, компоненты вида и производные величины. */
export function makeBody(src, id, params = {}) {
  const kind = src.kind ?? 'body';
  const b = {
    id, line: src.line ?? id, kind, name: src.name ?? id, m: zero(src.m ?? 0), r: zero(src.r ?? (kind === 'blackhole' || kind === 'quasar' ? (params.horizon ?? 0) * (src.m ?? 0) : 0)),
    x: isVec3(src.x) ? vec(...src.x) : src.x, v: isVec3(src.v ?? [0, 0, 0]) ? vec(...(src.v ?? [0, 0, 0])) : src.v,
    spin: vec(0, 0, 0), heat: 0, parents: [], tracer: src.tracer ?? false,
  };
  if (!Object.hasOwn(KIND_INFO, String(kind))) return b;
  // чужие компоненты не отбрасываем молча: их отметит проверка
  const foreign = Object.fromEntries(Object.keys(COMPONENTS).filter((k) => src[k] !== undefined && !KIND_INFO[kind].parts.includes(k)).map((k) => [k, src[k]]));
  const full = { ...b, ...buildParts(kind, src, b), ...foreign };
  try { return derive(full, params); } catch { return full; }
}

const FIELDS = new Set(['kind', 'name', 'm', 'r', 'x', 'v', 'tracer', 'line', ...Object.keys(COMPONENTS)]);
/** Поля описания, которых у тела не бывает: опечатку лучше показать, чем молча потерять. */
export const unknownFields = (src, path) => Object.keys(src ?? {}).filter((k) => !FIELDS.has(k) && src[k] !== undefined).map((k) => diag('body.field', `${path}.${k}`, `У тела нет поля «${k}».`));

/** Опорные значения законов сохранения: дрейф считается от них; обновляются при правке и слиянии. */
export function withReference(w) {
  const q = invariants(w.entities, w.params.G, w.params.epsilon);
  return { ...w, reference: { tick: w.tick, energy: q.energy, scale: q.kinetic - q.potential, momentum: q.momentum, angular: q.angular, center: q.center, external: w.ledger.external, exchange: w.ledger.exchange } };
}

/** Вмешательство меняет законы сохранения: разность уходит во внешний счёт, опорные значения берутся заново. */
export function settle(w0, w) {
  const q0 = invariants(w0.entities, w0.params.G, w0.params.epsilon), q1 = invariants(w.entities, w.params.G, w.params.epsilon), ext = w.ledger.external;
  return withReference({ ...w, ledger: { ...w.ledger, external: {
    energy: ext.energy + q1.energy + q1.heat - q0.energy - q0.heat, mass: ext.mass + q1.mass - q0.mass,
    momentum: add(ext.momentum, sub(q1.momentum, q0.momentum)), angular: add(ext.angular, sub(q1.angular, q0.angular)),
  } } });
}
export const inDomains = (path) => diag('cosmos.bodies', path, 'В космологическом профиле тела живут внутри областей.', 'Добавьте область и поместите тело в неё.');

/**
 * Чистая фабрика мира.
 * @param config {{profile, seed, step?, params?, bodies, role?, scenario?, worldId?}}
 * @returns {{world: object|null, diagnostics: object[]}}
 */
export function createWorld(config) {
  const ds = [];
  const P = typeof config?.profile === 'string' && Object.hasOwn(PROFILES, config.profile) ? PROFILES[config.profile] : null;
  if (!P) return { world: null, diagnostics: [diag('config.profile', 'profile', `Неизвестный профиль «${config?.profile}».`, `Допустимо: ${Object.keys(PROFILES).join(', ')}.`)] };
  const step = config.step ? { num: config.step.num, den: config.step.den } : { ...P.step };
  if (![step.num, step.den].every((x) => Number.isSafeInteger(x) && x > 0)) ds.push(diag('config.step', 'step', 'Шаг задаётся дробью из двух положительных целых.'));
  if (typeof config.seed !== 'string' || !config.seed) ds.push(diag('config.seed', 'seed', 'Зерно — непустая строка.'));
  const params = defaultsOf(config.profile);
  for (const [k, v] of Object.entries(config.params ?? {})) {
    const bad = checkParam(config.profile, k, v);
    if (bad) ds.push(bad); else params[k] = typeof v === 'number' ? v + 0 : v;
  }
  const src = Array.isArray(config.bodies) ? config.bodies : [];
  const cosmic = config.profile === COSMIC;
  if (!Array.isArray(config.bodies) && !(cosmic && config.bodies === undefined)) ds.push(diag('config.bodies', 'bodies', 'Нужен список тел.'));
  if (cosmic && src.length) ds.push(inDomains('bodies'));
  if (!cosmic && config.cosmos !== undefined) ds.push(diag('config.cosmos', 'cosmos', 'Области и расширение есть только у космологического профиля.'));
  if (src.length > LIMITS.bodies) return { world: null, diagnostics: [...ds, diag('config.bodies', 'bodies', `Тел больше ${LIMITS.bodies}.`)] };
  const entities = [];
  src.forEach((s, i) => {
    const b = makeBody(s ?? {}, bodyId(i + 1), params);
    ds.push(...unknownFields(s, `bodies[${i}]`), ...checkBody(b, entities.filter((o) => isVec3(o.x) && Object.hasOwn(KINDS, o.kind)), params, `bodies[${i}]`));
    entities.push(b);
  });
  if (ds.some((d) => d.severity === 'error')) return { world: null, diagnostics: ds };
  const space = cosmic ? makeCosmos(config.cosmos, params, config.seed, createWorld) : null;
  if (space) { ds.push(...space.ds); if (!space.cosmos) return { world: null, diagnostics: ds }; }
  const world = {
    format: 'architect.world', schema: '2.0', engine: ENGINE_VERSION, rules: RULES,
    worldId: config.worldId ?? 'w' + hashOf([config.seed, config.profile, step, params, entities, ...(space ? [canonCosmos(space.cosmos, physicalHash)] : [])]).slice(0, 12), branchId: 'main',
    profile: config.profile, seed: config.seed, step, params, tick: 0, revision: 0, halted: null,
    entities, pending: [], applied: [], counters: { body: entities.length, event: 0, attempt: 0, signal: 0, instrument: 0 },
    ledger: { external: { energy: 0, momentum: vec(0, 0, 0), angular: vec(0, 0, 0), mass: 0 }, exchange: 0 }, reference: null,
    encounters: [], signals: [], instruments: [], trace: {},
    tasks: [], party: { role: config.role ?? 'sandbox', scenario: config.scenario ?? null },
    ...(space ? { cosmos: space.cosmos } : {}),
  };
  for (const q of config.instruments ?? []) world.instruments.push(makeInstrument(q, 'i' + String(++world.counters.instrument).padStart(3, '0')));
  return { world: withReference(world), diagnostics: ds };
}

/** Прибор стоит на теле (body) либо в точке (x). log — показания, passed — уже прошедшие фронты. */
export const makeInstrument = (q, id) => ({ id, kind: q.kind, name: q.name ?? id, body: q.body ?? null, x: q.body ? null : vec(...(q.x ?? [0, 0, 0])), threshold: zero(q.threshold ?? 0), log: [], passed: [] });

export const timeOf = (w, tick = w.tick) => tick * w.step.num / w.step.den;
export const stepLength = (w) => w.step.num / w.step.den;
export const bodyOf = (w, id) => w.entities.find((b) => b.id === id) ?? null;
export const sortedBodies = (list) => {
  for (let i = 1; i < list.length; i++) if (cmpId(list[i - 1].id, list[i].id) > 0) return [...list].sort((a, b) => cmpId(a.id, b.id));
  return list;
};

/** Хеш физического состояния: всё причинно значимое, без имён, ID ветви, задач и ревизии. */
export function physicalHash(w) {
  return hashOf({
    rules: w.rules, profile: w.profile, seed: w.seed, step: w.step, params: w.params, tick: w.tick, halted: w.halted,
    counters: { body: w.counters.body, signal: w.counters.signal, instrument: w.counters.instrument }, ledger: w.ledger, encounters: w.encounters,
    signals: w.signals.map(({ event, ...s }) => s), instruments: w.instruments.map(({ name, log, ...q }) => ({ ...q, log: log.map(({ event, ...r }) => r) })), // eslint-disable-line no-unused-vars
    entities: sortedBodies(w.entities).map(({ name, ...b }) => b), // eslint-disable-line no-unused-vars
    pending: w.pending, ...(w.cosmos ? { cosmos: canonCosmos(w.cosmos, physicalHash) } : {}),
  });
}
/** Хеш прогресса заданий — отдельно. */
export const progressHash = (w) => hashOf(w.tasks);

// Мир — неизменяемый объект без методов. Любая операция возвращает новый мир, поэтому снимок — это сама ссылка,
// а откат шага — просто отказ от результата. Класть в мир можно только то, что переживёт JSON.
import { PROFILES, PARAMS, checkParam, diag, ENGINE_VERSION } from '../laws/params.js';
import { isVec3, vec, sub, norm } from './vec.js';
import { bodyId, cmpId } from './ids.js';
import { hashOf } from './canon.js';
import { invariants } from '../systems/gravity.js';

export const LIMITS = { bodies: 4096, coord: 1e12, mass: 1e12, speed: 1e9, name: 120 };
export const KINDS = { star: 'звезда', planet: 'планета', body: 'тело' };
export const RULES = { 'gravity.pairs': 1, 'integrator.verlet-substeps': 1, 'contact.merge': 1, 'kicks.philox': 1 };

const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;

/** Проверка полей тела; bodies — с кем не должно быть наложения. */
export function checkBody(b, bodies, params, path) {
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
  for (const o of bodies) {
    if (o.id === b.id || (o.m === 0 && b.m === 0)) continue;
    const d = norm(sub(o.x, b.x));
    if (d === 0 && params.epsilon === 0) out.push(diag('body.coincident', `${path}.x`, `Центр совпадает с центром тела «${o.name}».`, 'Сдвиньте тело.'));
    else if (d > 0 && d <= o.r + b.r || d === 0 && o.r + b.r > 0) out.push(diag('body.overlap', `${path}.x`, `Тело накладывается на «${o.name}».`, 'Сдвиньте тело или уменьшите радиус.'));
  }
  return out;
}

export function makeBody(src, id) {
  return {
    id, line: id, kind: src.kind ?? 'body', name: src.name ?? id, m: src.m ?? 0, r: src.r ?? 0,
    x: isVec3(src.x) ? vec(...src.x) : src.x, v: isVec3(src.v ?? [0, 0, 0]) ? vec(...(src.v ?? [0, 0, 0])) : src.v,
    spin: vec(0, 0, 0), heat: 0, parents: [], tracer: src.tracer ?? false,
  };
}

/** Опорные значения законов сохранения: дрейф считается от них; обновляются при правке и слиянии. */
export function withReference(w) {
  const q = invariants(w.entities, w.params.G, w.params.epsilon);
  return { ...w, reference: { tick: w.tick, energy: q.energy, momentum: q.momentum, angular: q.angular, center: q.center, external: w.ledger.external } };
}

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
  const params = {};
  for (const id of P.params) params[id] = PARAMS[id].def;
  for (const [k, v] of Object.entries(config.params ?? {})) {
    const bad = checkParam(config.profile, k, v);
    if (bad) ds.push(bad); else params[k] = v;
  }
  const src = Array.isArray(config.bodies) ? config.bodies : [];
  if (!Array.isArray(config.bodies)) ds.push(diag('config.bodies', 'bodies', 'Нужен список тел.'));
  if (src.length > LIMITS.bodies) return { world: null, diagnostics: [...ds, diag('config.bodies', 'bodies', `Тел больше ${LIMITS.bodies}.`)] };
  const entities = [];
  src.forEach((s, i) => {
    const b = makeBody(s, bodyId(i + 1));
    ds.push(...checkBody(b, entities.filter((o) => isVec3(o.x)), params, `bodies[${i}]`));
    entities.push(b);
  });
  if (ds.some((d) => d.severity === 'error')) return { world: null, diagnostics: ds };
  const world = {
    format: 'architect.world', schema: '2.0', engine: ENGINE_VERSION, rules: RULES,
    worldId: config.worldId ?? 'w' + hashOf([config.seed, config.profile, step, params, entities]).slice(0, 12), branchId: 'main',
    profile: config.profile, seed: config.seed, step, params, tick: 0, revision: 0, halted: null,
    entities, pending: [], applied: [], counters: { body: entities.length, event: 0, attempt: 0 },
    ledger: { external: { energy: 0, momentum: vec(0, 0, 0), angular: vec(0, 0, 0), mass: 0 } }, reference: null,
    tasks: [], party: { role: config.role ?? 'sandbox', scenario: config.scenario ?? null },
  };
  return { world: withReference(world), diagnostics: ds };
}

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
    counters: { body: w.counters.body }, ledger: w.ledger,
    entities: sortedBodies(w.entities).map(({ name, ...b }) => b), // eslint-disable-line no-unused-vars
    pending: w.pending,
  });
}
/** Хеш прогресса заданий — отдельно. */
export const progressHash = (w) => hashOf(w.tasks);

// Общие помощники независимых проверок. Ожидания считаются здесь, а не берутся из проверяемых модулей.
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { createWorld } from '../src/core/world.js';
import { pairConfig } from '../src/scenarios/catalog.js';

export const PROFILE = 'orbital.dimensionless.v1';

export const body = (x, v, m = 1, r = 0.01, extra = {}) => ({ kind: 'body', name: 'тело', m, r, x, v, ...extra });

export function makeWorld(bodies, params = {}, extra = {}) {
  const { world, diagnostics } = createWorld({
    profile: PROFILE,
    seed: 'spec',
    params: { G: 1, epsilon: 0, noiseSigma: 0, ...params },
    bodies,
    ...extra,
  });
  assert.ok(world, `мир не создан: ${JSON.stringify(diagnostics)}`);
  return world;
}

// Пара из §11.2
export function pairWorld(speedFactor = 1, extra = {}, worldExtra = {}) {
  const { world, diagnostics } = createWorld({
    ...pairConfig({
      masses: [1, 0.001],
      distance: 1,
      speedFactor,
      G: 1,
      epsilon: 0,
      noiseSigma: 0,
      seed: 'orbit-0001',
      ...extra,
    }),
    ...worldExtra,
  });
  assert.ok(world, `пара не создана: ${JSON.stringify(diagnostics)}`);
  return world;
}

let counter = 0;
export const cmd = (kind, payload, extra = {}) => {
  counter += 1;
  return { id: `t${String(counter).padStart(6, '0')}`, tick: 0, seq: counter, kind, payload, ...extra };
};
export const startTask = (extra = {}) =>
  cmd('task.start', { kind: 'orbit.circular', args: { primary: 'b0001', secondary: 'b0002' } }, extra);

export function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const k of Reflect.ownKeys(o)) deepFreeze(o[k]);
  }
  return o;
}

export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const sub = (a, b) => a.map((q, i) => q - b[i]);
export const len = a => Math.hypot(...a);

export function near(actual, expected, tol, what = '') {
  assert.ok(Math.abs(actual - expected) <= tol, `${what}: ${actual} вместо ${expected}, допуск ${tol}`);
}
export function nearVec(a, b, tol, what = '') {
  a.forEach((q, i) => near(q, b[i], tol, `${what}[${i}]`));
}

// Суммы по телам — независимо от systems/gravity
export function totals(w) {
  const s = {
    mass: 0,
    momentum: [0, 0, 0],
    angular: [0, 0, 0],
    kinetic: 0,
    heat: 0,
    moment1: [0, 0, 0],
    potential: 0,
    scaleP: 0,
    scaleL: 0,
  };
  const es = w.entities;
  es.forEach((e, i) => {
    s.mass += e.m;
    s.heat += e.heat;
    s.kinetic += (e.m * dot(e.v, e.v)) / 2;
    const l = cross(e.x, e.v);
    for (let k = 0; k < 3; k++) {
      s.momentum[k] += e.m * e.v[k];
      s.angular[k] += e.m * l[k] + e.spin[k];
      s.moment1[k] += e.m * e.x[k];
    }
    s.scaleP += e.m * len(e.v);
    s.scaleL += e.m * len(l) + len(e.spin);
    for (let j = i + 1; j < es.length; j++) {
      const d = sub(es[j].x, e.x);
      s.potential -= (w.params.G * e.m * es[j].m) / Math.sqrt(dot(d, d) + w.params.epsilon ** 2);
    }
  });
  s.center = s.moment1.map(q => q / (s.mass || 1));
  s.energy = s.kinetic + s.potential + s.heat;
  return s;
}

// Положение на орбите через уравнение Кеплера; старт из апоцентра или перицентра, скорость поперёк радиуса
export function kepler(r0, v0, mu, t) {
  const a = 1 / (2 / r0 - (v0 * v0) / mu);
  const eSigned = (r0 * v0 * v0) / mu - 1; // >0 — старт в перицентре, <0 — в апоцентре
  const e = Math.abs(eSigned),
    n = Math.sqrt(mu / a ** 3);
  const M = n * t + (eSigned < 0 ? Math.PI : 0);
  let E = M;
  for (let i = 0; i < 100; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const sign = eSigned < 0 ? -1 : 1,
    b = a * Math.sqrt(1 - e * e);
  const k = n / (1 - e * Math.cos(E));
  return {
    x: [sign * a * (Math.cos(E) - e), sign * b * Math.sin(E), 0],
    v: [-sign * a * Math.sin(E) * k, sign * b * Math.cos(E) * k, 0],
    period: (2 * Math.PI) / n,
    e,
    a,
  };
}

// Каноническая запись: ключи по алфавиту (§14.2). Нужна, чтобы враждебный файл прошёл контрольную сумму.
const canonical = v =>
  Array.isArray(v)
    ? `[${v.map(canonical).join(',')}]`
    : v && typeof v === 'object'
      ? `{${Object.keys(v)
          .sort()
          .map(k => `${JSON.stringify(k)}:${canonical(v[k])}`)
          .join(',')}}`
      : JSON.stringify(v);
export function seal(file) {
  const { contentHash, createdAt, ...rest } = file;
  return { ...file, contentHash: createHash('sha256').update(canonical(rest)).digest('hex') };
}
export const clone = o => JSON.parse(JSON.stringify(o));
export const hasError = ds => ds.some(d => d.severity === 'error');

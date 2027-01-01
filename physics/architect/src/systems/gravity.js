// Тяготение: прямой расчёт всех пар по общему снимку. Каждая пара считается один раз, силы противоположны.
import { addScaled, sub, dot, cross, vec, scale, add } from '../core/vec.js';

export class SimError extends Error {
  constructor(code, message, facts = {}) { super(message); this.code = code; this.facts = facts; }
}

/**
 * Ускорения тел. Массив должен быть упорядочен по ID: от порядка сложения зависят последние биты.
 * Трассеры (масса 0) чувствуют поле, но сами ничего не притягивают.
 * Заодно получаются sum.potential — потенциальная энергия — и sum.stiffness — наибольшее G(mᵢ+mⱼ)/d³,
 * квадрат самой быстрой частоты сближения: по нему выбираются подшаги.
 */
export function accelerations(bodies, G, epsilon, sum) {
  const n = bodies.length;
  const a = new Float64Array(n * 3);
  if (G === 0) { if (sum) { sum.potential = 0; sum.stiffness = 0; } return a; }
  const e2 = epsilon * epsilon;
  let potential = 0, stiffness = 0;
  for (let i = 0; i < n; i++) {
    const p = bodies[i].x, mi = bodies[i].m;
    for (let j = i + 1; j < n; j++) {
      const q = bodies[j].x, mj = bodies[j].m;
      if (mi === 0 && mj === 0) continue;
      const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
      const d2 = dx * dx + dy * dy + dz * dz + e2;
      if (d2 === 0) throw new SimError('gravity.coincident', `Центры тел ${bodies[i].id} и ${bodies[j].id} совпали.`, { a: bodies[i].id, b: bodies[j].id });
      const d = Math.sqrt(d2), k = G / (d2 * d);
      potential -= G * mi * mj / d;
      if (k * (mi + mj) > stiffness) stiffness = k * (mi + mj);
      const ki = k * mj, kj = k * mi;
      a[i * 3] += dx * ki; a[i * 3 + 1] += dy * ki; a[i * 3 + 2] += dz * ki;
      a[j * 3] -= dx * kj; a[j * 3 + 1] -= dy * kj; a[j * 3 + 2] -= dz * kj;
    }
  }
  if (sum) { sum.potential = potential; sum.stiffness = stiffness; }
  return a;
}

/** Энергия, импульс, момент (с вращением тел) и центр масс. */
export function invariants(bodies, G, epsilon) {
  let kinetic = 0, potential = 0, mass = 0, heat = 0;
  let P = vec(0, 0, 0), L = vec(0, 0, 0), C = vec(0, 0, 0);
  const e2 = epsilon * epsilon;
  bodies.forEach((b, i) => {
    kinetic += 0.5 * b.m * dot(b.v, b.v);
    heat += b.heat; mass += b.m;
    P = addScaled(P, b.v, b.m);
    L = add(addScaled(L, cross(b.x, b.v), b.m), b.spin);
    C = addScaled(C, b.x, b.m);
    for (let j = i + 1; j < bodies.length; j++) {
      const m = b.m * bodies[j].m;
      if (m > 0) { const d = sub(bodies[j].x, b.x); potential -= G * m / Math.sqrt(dot(d, d) + e2); }
    }
  });
  return { kinetic, potential, heat, energy: kinetic + potential, mass, momentum: P, angular: L, center: mass > 0 ? scale(C, 1 / mass) : vec(0, 0, 0) };
}

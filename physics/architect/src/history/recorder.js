// Ряды для графиков. Записываются такты, кратные шагу прореживания, поэтому ряд не зависит от частоты кадров.
import { elements } from '../systems/orbit.js';
import { invariants } from '../systems/gravity.js';
import { bodyOf, timeOf } from '../core/world.js';
import { norm, sub } from '../core/vec.js';

const CAPACITY = 2048;
export const METRICS = {
  distance: { label: 'Расстояние', unit: 'L' },
  e: { label: 'Эксцентриситет', unit: '' },
  speed: { label: 'Относительная скорость', unit: 'L/T' },
  orbitEnergy: { label: 'Удельная энергия орбиты', unit: 'L²/T²' },
  drift: { label: 'Дрейф энергии', unit: 'доля' },
};

/** Пара, за которой следят графики: из задания, иначе два самых тяжёлых тела. */
export function watchedPair(w) {
  const t = [...w.tasks].reverse().find((x) => x.args?.primary);
  if (t && bodyOf(w, t.args.primary) && bodyOf(w, t.args.secondary)) return [t.args.primary, t.args.secondary];
  const top = [...w.entities].sort((a, b) => b.m - a.m || (a.id < b.id ? -1 : 1)).slice(0, 2);
  return top.length === 2 && top[0].m > 0 ? top.map((b) => b.id) : null;
}

/** Отклонение от опорных значений законов сохранения за вычетом внесённого извне. */
export function drift(w) {
  const q = invariants(w.entities, w.params.G, w.params.epsilon), ref = w.reference, ext = w.ledger.external, e0 = ref.external;
  const back = (a, b, c, d) => norm(sub(sub(a, b), sub(c, d)));
  const scaleE = Math.max(Math.abs(ref.energy), 1e-12);
  return {
    ...q, energyError: (q.energy - ref.energy - (ext.energy - e0.energy)) / scaleE,
    momentumError: back(q.momentum, ref.momentum, ext.momentum, e0.momentum), angularError: back(q.angular, ref.angular, ext.angular, e0.angular),
  };
}

function measure(w) {
  const s = { tick: w.tick, t: timeOf(w), distance: null, e: null, speed: null, orbitEnergy: null, drift: drift(w).energyError, p: null };
  const pair = watchedPair(w);
  if (pair) {
    const a = bodyOf(w, pair[0]), b = bodyOf(w, pair[1]), el = elements(a, b, w.params.G);
    Object.assign(s, { distance: el.distance, e: Number.isFinite(el.e) ? el.e : null, speed: el.speed, orbitEnergy: el.energy, p: el.r });
  }
  return s;
}

export function createRecorder(root) {
  let stride = 4, list = [measure(root)];
  return {
    sample(w, force = false) {
      if (force && list.length && list[list.length - 1].tick === w.tick) list.pop();
      if (!force && w.tick % stride) return;
      list.push(measure(w));
      if (list.length > CAPACITY) { stride *= 2; list = list.filter((s, i) => i === 0 || s.tick % stride === 0); }
    },
    get stride() { return stride; },
    list: () => list,
  };
}

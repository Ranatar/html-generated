// Газ: выброшенные и самостоятельные облака. Облако остывает, холодное сжимается, плотное спустя задержку
// отдаёт часть массы звезде. Масса при этом только переходит из одного тела в другое.
import { scale } from '../core/vec.js';
import { buildParts, derive } from '../laws/components.js';
import { COEFFICIENTS } from '../laws/coefficients.js';
import { STAR_RANGE } from '../laws/stellar.js';

const FLOOR = COEFFICIENTS.gas.cloudFloor; // холоднее фона облако не становится
export const density = (m, size) => (3 * m) / (4 * Math.PI * size ** 3);
const GLOW_SHARE = COEFFICIENTS.gas.glowShare; // послесвечение гаснет в e раз за эту долю эпохи τ₀

/**
 * Отделить от тела облако массы m: то же место и та же скорость, поэтому импульс и центр масс не меняются.
 * @returns {[object, object]} остаток и облако
 */
export function shed(b, m, id, { size, speed = 0, temperature = 10000, metal = 0.02, glow = 0, heat = 0, name }) {
  const k = m / b.m;
  const cloud = {
    id,
    line: id,
    kind: 'cloud',
    name: name ?? `Газ: ${b.name}`,
    m,
    r: 0,
    x: b.x,
    v: b.v,
    spin: scale(b.spin, k),
    heat,
    parents: [b.id],
    tracer: false,
    cloud: { scale: size, temperature, speed, metal, glow, dense: 0, settled: false },
  };
  return [{ ...b, m: b.m - m, spin: scale(b.spin, 1 - k), heat: Math.max(0, b.heat - heat) }, cloud];
}

/** Один такт облаков. born — новые тела, events — что случилось. */
export function runClouds(bodies, p, h, newId) {
  const born = [],
    events = [];
  const next = bodies
    .map(b => {
      if (!b.cloud) return b;
      const c = { ...b.cloud };
      c.glow = c.glow > 1e-9 && p.tau0 ? c.glow * Math.exp(-h / (GLOW_SHARE * p.tau0)) : 0;
      // события внутри такта идут по порядку: остыло → сжалось → выждало → родило звезду; free — сколько времени осталось
      let free =
        c.temperature <= p.gasCold
          ? h
          : p.gasCold >= FLOOR
            ? Math.max(0, h - p.gasCooling * Math.log(c.temperature / p.gasCold))
            : 0;
      c.temperature = Math.max(Math.min(c.temperature, FLOOR), c.temperature * Math.exp(-h / p.gasCooling));
      const limit = Math.cbrt((3 * b.m) / (4 * Math.PI * p.gasDense)); // размер, при котором достигается порог плотности
      if (c.speed > 0) {
        c.scale += c.speed * h;
        free = 0;
      }
      if (c.settled || !(free > 0)) {
        c.dense = 0;
        return { ...b, cloud: c };
      }
      if (c.scale > limit) {
        // свободное сжатие: da/dt = −a/t, t = √(a³/Gm); решение за такт точное
        const k = 1.5 * Math.sqrt(p.G * b.m),
          need = k > 0 ? (c.scale ** 1.5 - limit ** 1.5) / k : Infinity;
        if (need >= free) {
          c.scale = Math.max(limit, Math.pow(c.scale ** 1.5 - k * free, 2 / 3));
          c.dense = 0;
          return { ...b, cloud: c };
        }
        c.scale = limit;
        c.dense = 0;
        free -= need;
      }
      const wait = p.formTime - c.dense;
      if (free < wait) {
        c.dense += free;
        return { ...b, cloud: c };
      }
      c.dense = p.formTime;
      free -= wait;
      const fraction = 1 - free / h;
      const m = Math.min(STAR_RANGE[1], p.formShare * b.m);
      if (m < STAR_RANGE[0]) {
        events.push({
          kind: 'cloud.failed',
          participants: [b.id],
          ruleId: 'cloud.form',
          fraction,
          facts: { mass: b.m, share: m, need: STAR_RANGE[0] },
        });
        return { ...b, cloud: { ...c, settled: true } };
      }
      const id = newId(),
        k = m / b.m,
        left = b.m - m;
      const raw = {
        id,
        line: id,
        kind: 'star',
        name: `Звезда из «${b.name}»`.slice(0, 120),
        m,
        r: p.starRadius ?? 0,
        x: b.x,
        v: b.v,
        spin: scale(b.spin, k),
        heat: 0,
        parents: [b.id],
        tracer: false,
      };
      born.push(derive({ ...raw, ...buildParts('star', { star: { metal: c.metal } }, raw) }, p));
      events.push({
        kind: 'star.born',
        participants: [id, b.id],
        ruleId: 'cloud.form',
        fraction,
        facts: { mass: m, cloud: b.id, cloudMass: b.m, left, density: density(b.m, c.scale), waited: c.dense },
      });
      // звезда разгоняет остаток газа: второй раз он не сожмётся
      const speed = Math.sqrt((2 * p.G * b.m) / c.scale);
      return left > 0
        ? {
            ...b,
            m: left,
            spin: scale(b.spin, 1 - k),
            cloud: { ...c, settled: true, dense: 0, speed, temperature: 10000 },
          }
        : null;
    })
    .filter(Boolean);
  return { bodies: next, born, events };
}

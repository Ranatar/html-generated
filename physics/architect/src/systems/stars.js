// Звёздная эволюция (§6.4). Такт может вместить несколько переходов: каждый выполняется один раз и в свой момент.
import { derive, buildParts } from '../laws/components.js';
import {
  burnRate,
  giantTime,
  fate,
  remnantMass,
  remnantRadius,
  inRange,
  luminosity,
  starState,
} from '../laws/stellar.js';
import { COEFFICIENTS } from '../laws/coefficients.js';
import { shed } from './clouds.js';

const WIND = { whitedwarf: COEFFICIENTS.stars.windDwarf, supernova: COEFFICIENTS.stars.windNova }; // скорость разлёта в долях местной второй космической у поверхности
const FLASH = COEFFICIENTS.stars.flash; // светимость вспышки сверхновой в единицах звезды массы 1

/** @returns {{bodies, born, events}} события упорядочены по ID тела и времени внутри такта */
export function runStars(bodies, p, h, newId) {
  const born = [],
    events = [];
  const next = bodies.map(b0 => {
    let b = b0;
    if (b.dwarf) return derive({ ...b, dwarf: { ...b.dwarf, age: b.dwarf.age + h } }, p);
    if (!b.star) return b;
    if (!inRange(b.m) && b.star.phase === 'main') return b; // вне области модели звезда не стареет; об этом сообщает инспектор
    let left = h;
    while (left > 0 && b.star) {
      const s = b.star;
      if (s.phase === 'main') {
        const rate = burnRate(b.m, p.tau0),
          t = s.fuel / rate;
        if (t > left) {
          b = { ...b, star: { ...s, fuel: s.fuel - rate * left } };
          break;
        }
        left -= t;
        const before = starState(b.m, s, p);
        b = { ...b, star: { ...s, fuel: 0, phase: 'giant', progress: 0, progenitor: b.m } };
        events.push({
          kind: 'star.giant',
          participants: [b.id],
          ruleId: 'star.main',
          fraction: 1 - left / h,
          facts: { mass: b.m, lasts: giantTime(b.m, p.tau0), luminosity: before.L, fate: fate(b.m, p.collapse).kind },
        });
        continue;
      }
      const T = giantTime(s.progenitor, p.tau0),
        t = (1 - s.progress) * T;
      if (t > left) {
        b = { ...b, star: { ...s, progress: Math.min(1, s.progress + left / T) } };
        break;
      }
      left -= t;
      b = finish(b, p, newId, born, events, 1 - left / h);
      if (b.dwarf && left > 0) b = { ...b, dwarf: { age: left } };
    }
    return derive(b, p);
  });
  return { bodies: next, born, events };
}

/** Конец стадии: остаток сохраняет ID и линию происхождения звезды, лишняя масса уходит в облако. */
function finish(b, p, newId, born, events, fraction) {
  const s = b.star,
    f = fate(s.progenitor, p.collapse),
    m = remnantMass(f.kind, b.m, f.bright),
    lost = b.m - m;
  const light = luminosity(b, p),
    size = Math.max(b.r, 1e-9);
  const { star, ...rest } = b;
  let core = { ...rest, kind: f.kind },
    cloudId = null;
  if (lost > 0) {
    cloudId = newId();
    const escape = Math.sqrt((2 * Math.max(p.G, 1e-12) * b.m) / size);
    const speed =
      escape *
      (f.bright
        ? WIND.supernova * Math.sqrt(size / (p.starRadius * Math.pow(s.progenitor, 0.8)))
        : WIND.whitedwarf * 10);
    const [left, cloud] = shed(core, lost, cloudId, {
      size,
      speed,
      temperature: f.bright ? 1e7 : 1e4,
      metal: f.bright ? Math.min(1, star.metal + COEFFICIENTS.stars.yield) : star.metal,
      glow: f.bright ? FLASH : 0,
      name: f.bright ? `Выброс: ${b.name}` : `Оболочка: ${b.name}`,
    });
    core = left;
    born.push(cloud);
  }
  core = { ...core, m, ...buildParts(f.kind, {}, { m }) };
  core.r = remnantRadius(f.kind, m, p);
  events.push({
    kind: f.event,
    participants: [b.id, ...(cloudId ? [cloudId] : [])],
    ruleId: 'star.finish',
    fraction,
    facts: {
      progenitor: s.progenitor,
      remnant: f.kind,
      remnantMass: m,
      ejected: lost,
      cloud: cloudId,
      luminosity: light,
      flash: f.bright,
    },
  });
  return core;
}

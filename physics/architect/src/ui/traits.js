// Что показать о теле: производные величины считаются из тех же законов, что и мир.
import { num } from './dom.js';
import { starState, outlook, luminosity, dwarfTemperature, inRange } from '../laws/stellar.js';
import { equilibrium, zone } from '../laws/climate.js';
import { density } from '../systems/clouds.js';
import { KINDS } from '../core/world.js';
import { norm, sub } from '../core/vec.js';
import { hostOrbit } from '../systems/orbit.js';

/** @returns {[string, string][]} пары «название — значение» */
export function traits(b, f, u) {
  const p = f.params,
    out = [],
    evolving = p.evolution === 'on';
  if (b.star) {
    const s = starState(b.m, b.star, p),
      o = evolving ? outlook(b, p) : null;
    out.push(['Светимость', num(s.L, 4)], ['Температура поверхности', num(s.T, 4) + ' K']);
    if (evolving) {
      out.push([
        'Стадия',
        b.star.phase === 'main' ? 'главная последовательность' : `расширение, ${num(100 * b.star.progress, 3)} %`,
      ]);
      if (b.star.phase === 'main') out.push(['Топлива', num((100 * b.star.fuel) / b.m, 3) + ' %']);
      if (inRange(b.m) || b.star.phase === 'giant')
        out.push(
          ['До конца жизни', `${num(o.total, 4)} ${u.T}`],
          [
            'Чем закончит',
            `${KINDS[o.kind]}${o.event === 'star.supernova' ? ' после вспышки' : o.event === 'star.collapsed' ? ' без вспышки' : ''}, масса ${num(o.remnant, 3)}`,
          ]
        );
      else out.push(['Вне модели', 'масса больше 30: звезда не стареет']);
    }
  }
  if (b.dwarf)
    out.push(
      ['Светимость', num(luminosity(b, p), 3)],
      ['Температура поверхности', num(dwarfTemperature(b.dwarf.age, p.tau0), 4) + ' K']
    );
  if (b.climate && p.climate === 'on') {
    const c = b.climate,
      mean = (c.north + c.south) / 2;
    out.push(
      ['Температура', num(mean, 4) + ' K'],
      ['Север и юг', `${num(c.north, 4)} и ${num(c.south, 4)} K`],
      ['К чему стремится', num(equilibrium(c.flux, c), 4) + ' K'],
      ['Поток света', num(c.flux, 3)],
      [
        c.inside ? 'Климат' : 'Вне диапазона',
        c.inside ? `в диапазоне ${num(c.cold)}–${num(c.hot)} K` : `${num(c.stress, 3)} ${u.T}`,
      ]
    );
  }
  if (b.pulsar) {
    const seen = f.pulses.find(q => q.id === b.id)?.seenBy ?? [],
      names = seen.map(id => f.bodies.find(o => o.id === id)?.name).filter(Boolean);
    out.push([
      'Импульсы видят',
      names.length
        ? names.slice(0, 3).join(', ') + (names.length > 3 ? ` и ещё ${names.length - 3}` : '')
        : 'никто из тел',
    ]);
  }
  if (b.quasar)
    out.push(
      ['Светимость', num(luminosity(b, p), 3)],
      ['Газа осталось', num((100 * b.quasar.gas) / b.m, 3) + ' %'],
      ['Дыра', num(b.m - b.quasar.gas, 4) + ' ' + u.M]
    );
  if (b.kind === 'blackhole')
    out.push(['Радиус захвата', num(b.r, 3) + ' ' + u.L], ['Момент вращения', num(norm(b.spin), 3)]);
  if (b.galaxy) {
    const g = b.galaxy;
    out.push(
      ['Доля газа', num((100 * g.gas) / b.m, 3) + ' %'],
      ['Доля тёмного гало', num((100 * g.halo) / b.m, 3) + ' %']
    );
  }
  if (b.cloud) {
    const c = b.cloud;
    out.push(
      ['Плотность', `${num(density(b.m, c.scale), 3)} при пороге ${num(p.gasDense, 3)}`],
      [
        'Состояние',
        c.speed > 0
          ? 'разлетается'
          : c.temperature > p.gasCold
            ? `остывает до ${num(p.gasCold)} K`
            : c.settled
              ? 'спокойно'
              : 'сжимается',
      ]
    );
  }
  const way = orbitOf(b, f);
  if (way)
    out.push(
      ['Обращается вокруг', way.around],
      ['Период', `${num(way.period, 4)} ${u.T}`],
      ['Большая полуось', `${num(way.axis, 6)} ${u.L}`]
    );
  if (b.heat > 0) out.push(['Тепло ударов', num(b.heat, 3)]);
  return out;
}

export const orbitOf = (b, f) => (f.bodies.length > 60 ? null : hostOrbit(f.bodies, b, f.params.G));
/** Кто и что исчезнет вместе с телом. */
export function lossesOf(b, f) {
  const groups = f.society?.groups.filter(g => g.body === b.id) ?? [],
    people = groups.reduce((s, g) => s + g.size, 0),
    life = f.life?.find(h => h.body === b.id)?.lines.length ?? 0,
    minds = f.minds?.carriers.filter(c => c.body === b.id).length ?? 0,
    tools = f.instruments.filter(i => i.body === b.id).length;
  const parts = [
    groups.length ? `групп: ${groups.length}, людей: ${num(people, 6)}, вместе с их архивами` : '',
    life ? `линий жизни: ${life}` : '',
    minds ? `носителей: ${minds}` : '',
    tools ? `приборов: ${tools}` : '',
  ].filter(Boolean);
  return parts.length ? `Вместе с телом погибнет то, что на нём: ${parts.join('; ')}.` : '';
}

const sizeOf = l => l.n.reduce((a, x) => a + x, 0) + l.rest.reduce((a, x) => a + x, 0);
/** Зоны пригодности всех звёзд для выбранной планеты (или планеты с параметрами по умолчанию). */
export function zones(f, planet) {
  if (f.params.climate !== 'on' || !planet?.climate) return [];
  // на планете есть жизнь — зона считается для её самой многочисленной линии, а не для общего диапазона
  const line = f.life
      ?.find(h => h.body === planet.id)
      ?.lines.reduce((a, l) => (!a || sizeOf(l) > sizeOf(a) ? l : a), null),
    range = line
      ? [Math.max(1, line.tOpt - line.tWidth), line.tOpt + line.tWidth]
      : [planet.climate.cold, planet.climate.hot];
  return f.bodies
    .filter(b => b.star || b.dwarf)
    .map(b => {
      const z = zone(luminosity(b, f.params), planet.climate, range);
      return z && { ...z, center: b.x, id: b.id };
    })
    .filter(Boolean);
}
/** Откуда взялось тело: родители и происхождение. */
export function originOf(b, f, name) {
  if (b.parents.length) return `Возникло из: ${b.parents.map(name).join(', ')}`;
  const e = f.events.find(x => x.kind === 'body.added' && x.participants[0] === b.id);
  return e ? `Поставлено вами при t = ${num(e.time, 4)}` : 'Было в мире с начала';
}
export const apart = (a, b) => norm(sub(a.x, b.x));

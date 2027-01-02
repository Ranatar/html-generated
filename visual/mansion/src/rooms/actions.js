// Что можно тронуть руками. at — мировая точка, r — радиус отклика; координаты берутся из обстановки, а не повторяются.
import { ITEMS } from './index.js';
import { floorOf } from '../build/index.js';
import { OPENINGS, openingCenter, openingFloorY, wallById, SITE, CELLAR, DIM } from '../core/house.js';
import { SWITCHES, CORDS } from './switches.js';
import { LAMPS } from './index.js';
const item = id => ITEMS.find(i => i.id === id);
/** Местная точка предмета → мировая. */
export function world(id, [x, y, z]) {
  const i = item(id),
    a = i.ry || 0,
    c = Math.cos(a),
    s = Math.sin(a);
  return [i.x + c * x + s * z, floorOf(i.zone) + (i.y || 0) + y, i.z - s * x + c * z];
}
/** Струя: из точки to вниз до уровня floor. */
const tap = (id, itemId, title, zone, from, bottom, n = 1, spread = 0, r = 0.22) => ({
  id,
  kind: 'tap',
  zone,
  at: world(itemId, from),
  r,
  on: `Открыть ${title}`,
  off: `Закрыть ${title}`,
  from: world(itemId, from),
  bottom: world(itemId, [0, bottom, 0])[1],
  n,
  spread,
});
export const PIANO = {
  item: 'piano',
  width: 1.48 - 0.18,
  top: 0.62 + 0.122,
  front: 0.85,
  seat: world('piano', [0, 1.16, 1.42]),
  look: world('piano', [0, 0.72, 0.82]),
};
export const itemById = item;
const jamb = (o, q) => {
  const [x, z] = openingCenter(o),
    k = q * (o.w / 2 + 0.12);
  return wallById[o.wall].axis === 'x' ? [x + k, z] : [x, z + k];
};
// ── где можно сесть: тип мебели → [высота глаз, сдвиг вперёд, подпись]
const SEAT = {
  chair: [1.16, 0.02],
  armchair: [1.12, 0.08],
  seat: [1.14, 0.08],
  wing: [1.12, 0.08],
  bergere: [1.1, 0.05],
  sofa: [1.1, 0.1],
  settee: [1.12, 0.05],
  bench: [1.16, 0.02],
  stool: [1.12, 0],
  pouf: [1.12, 0],
  ottoman: [1.12, 0],
  chaise: [1.06, 0.05],
  rocker: [1.12, 0.05],
  lounger: [0.86, -0.35, 'Прилечь'],
  bed: [1.0, -0.45, 'Прилечь'],
  tub: [0.8, -0.45, 'Лечь в ванну'],
};
const BUSY = new Set(['study-chess-n', 'study-typist-chair']); // места игрока и машинистки заняты своими действиями
const place = (i, h, dz, on) => {
  const lie = !!on,
    up = i.type === 'bed' ? 1.7 : h + (lie ? 0.05 : -0.1);
  return {
    id: 'sit:' + i.id,
    kind: 'seat',
    zone: i.zone,
    at: world(i.id, [0, Math.min(0.62, i.h * 0.7), 0]),
    r: Math.min(0.55, Math.max(0.3, Math.max(i.w, i.d) * 0.36)),
    on: on || 'Сесть',
    off: 'Встать',
    eye: world(i.id, [0, h, dz]),
    look: world(i.id, [0, up, 4]),
  };
};
export const SEATS = ITEMS.flatMap(i => {
  if (BUSY.has(i.id) || (i.type === 'bed' && i.zone !== 'bedroom')) return []; // «bed» в саду — клумба
  const s = SEAT[i.type];
  if (s) return [place(i, ...s)];
  return /^(gazebo-seat|exedra)-\d$/.test(i.id) ? [place(i, 1.16, 0.05)] : [];
});
export const WINDOWS = OPENINGS.filter(o => o.type === 'window').map(o => {
  const w = wallById[o.wall],
    [x, z] = openingCenter(o),
    k = (w.t / 2) * -Math.sign(w.at),
    y = openingFloorY(o) + o.sill;
  return {
    id: 'win:' + o.id,
    kind: 'window',
    sash: 'sash:' + o.id,
    zone: o.sides[0],
    at: [w.axis === 'x' ? x : x + k, y + 0.5, w.axis === 'x' ? z + k : z],
    r: 0.62,
    on: 'Открыть окно',
    off: 'Закрыть окно',
  };
});
const candle = LAMPS.find(l => l.id === 'terrace-candle');
/** Свет: выключатели у дверей, шнурок на чердаке, свеча на террасе. */
export const LIGHTS = [
  ...SWITCHES.map(w => ({
    id: w.id,
    kind: 'lamp',
    zone: w.zone,
    group: w.zone,
    at: w.at.map((v, i) => v + w.normal[i] * 0.06),
    r: 0.3,
    on: 'Включить свет',
    off: 'Погасить свет',
  })),
  ...CORDS.map(c => ({
    id: c.id,
    kind: 'lamp',
    zone: c.zone,
    group: c.zone,
    at: c.at,
    r: 0.35,
    on: 'Зажечь фонари',
    off: 'Погасить фонари',
  })),
  {
    id: 'candle',
    kind: 'lamp',
    zone: 'terrace',
    group: 'terrace-candle',
    at: [candle.pos[0], candle.pos[1] + 0.05, candle.pos[2]],
    r: 0.3,
    on: 'Зажечь свечу',
    off: 'Задуть свечу',
  },
];
/** Парадная дверь: две створки движка, не деталь сетки. Открыта или закрыта — S.front. */
export const FRONT = {
  id: 'door-main',
  kind: 'front',
  zone: null,
  sides: ['portico', 'foyer'],
  at: [0, 1.25, 8.92],
  jambs: [[-1.45, 1.1, 8.6], [1.45, 1.1, 9.7]],
  r: 0.9,
  on: 'Закрыть парадную дверь',
  off: 'Открыть парадную дверь',
};
export const ACTIONS = [
  ...LIGHTS,
  FRONT,
  // ледник: верхний шкаф с молоком и нижний ящик с хлебом — как в записке Лин
  {
    id: 'fridge',
    kind: 'lid',
    zone: 'kitchen',
    at: world('kitchen-fridge', [-0.19, 1.45, 0.42]),
    r: 0.32,
    on: 'Открыть ледник',
    off: 'Закрыть ледник',
  },
  {
    id: 'fridge-drawer',
    kind: 'lid',
    zone: 'kitchen',
    at: world('kitchen-fridge', [-0.19, 0.62, 0.42]),
    r: 0.28,
    on: 'Выдвинуть ящик с хлебом',
    off: 'Задвинуть ящик',
  },
  // ворота открыты; дорога за ними ведёт к ним же
  {
    id: 'gate',
    kind: 'gate',
    zone: 'court',
    at: [0, 1.3, SITE.z1 - 0.4],
    r: 1.4,
    on: 'Выйти за ворота',
    eye: [0, 1.62, SITE.z1 - 2.2],
    look: [0, 3.2, 9.4],
  },
  // дверь подвала внизу приямка: открывается изнутри и снаружи
  {
    id: 'cellar-door',
    kind: 'lid',
    zone: 'cellar',
    at: [DIM.halfX - 0.4, CELLAR.yBot + 1.45, CELLAR.door.z], // выше ручки: у ручки метка уходила под низ кадра и кнопка не показывалась
    r: 0.8,
    on: 'Открыть дверь',
    off: 'Закрыть дверь',
  },
  {
    id: 'sleep',
    kind: 'sleep',
    zone: 'bedroom',
    at: world('bed', [0, 0.75, -0.55]),
    r: 0.6,
    on: 'Уснуть',
    eye: world('bed', [0, 1.02, -0.6]),
    look: world('bed', [0, 2.6, 0.9]),
  },
  ...OPENINGS.filter(o => o.type !== 'window' && o.type !== 'arch' && !o.main).map(o => {
    const [x, z] = openingCenter(o),
      y = openingFloorY(o),
      side = q => {
        const [a, b] = jamb(o, q);
        return [a, y + 1.05, b];
      };
    return {
      id: o.id,
      kind: 'door',
      zone: null,
      sides: o.sides,
      at: [x, y + 1.15, z],
      jambs: [side(-1), side(1)],
      r: 0.7,
      on: 'Открыть дверь',
      off: 'Закрыть дверь',
    };
  }),
  tap('tap-kitchen', 'kitchen-sink', 'кран', 'kitchen', [0, 0.92 + 0.262, -0.066], 0.69),
  tap('tap-tub', 'bath-filler', 'воду в ванной', 'bath', [0, 0.888, 0.315], 0.5),
  tap('tap-basin-l', 'washstand', 'левый кран', 'bath', [-0.6, 0.84 + 0.246, 0.03 - 0.088], 0.875),
  tap('tap-basin-r', 'washstand', 'правый кран', 'bath', [0.6, 0.84 + 0.246, 0.03 - 0.088], 0.875),
  {
    ...tap('tap-shower', 'shower', 'душ', 'bath', [0.05, 2.085, 0.79 - 0.53], 0.035, 22, 0.115, 0.5),
    at: world('shower', [0.05, 1.3, 0.4]),
  },
  {
    id: 'piano',
    kind: 'piano',
    zone: 'living',
    at: world('piano', [0, 0.85, 0.65]),
    r: 0.75,
    on: 'Сесть за рояль',
    off: 'Встать',
  },
  {
    id: 'fire',
    kind: 'fire',
    zone: 'living',
    at: world('fireplace', [0, 0.45, 0.2]),
    r: 0.55,
    on: 'Разжечь камин',
    off: 'Погасить камин',
  },
  {
    id: 'living-globe',
    kind: 'spin',
    zone: 'living',
    at: world('living-globe', [0, 0.76, 0]),
    r: 0.34,
    on: 'Повернуть глобус',
    off: 'Повернуть глобус',
  },
  {
    id: 'library-sphere',
    kind: 'spin',
    zone: 'library',
    at: world('library-sphere', [0, 1.13, 0]),
    r: 0.42,
    on: 'Повернуть небесную сферу',
    off: 'Повернуть небесную сферу',
  },
  {
    id: 'chess',
    kind: 'chess',
    zone: 'study',
    at: world('study-chess', [0, 0.76, 0]),
    r: 0.4,
    on: 'Сыграть в шахматы',
    off: 'Встать',
    eye: world('study-chess', [0, 1.29, -0.42]),
    look: world('study-chess', [0, 0.7, -0.02]),
  },
  {
    id: 'typewriter',
    kind: 'type',
    zone: 'study',
    at: world('study-typist', [0, 0.85, 0]),
    r: 0.32,
    on: 'Сесть за машинку',
    off: 'Встать',
    eye: world('study-typist', [0, 1.1, 0.4]),
    look: world('study-typist', [0, 0.63, -0.06]),
  },
  {
    id: 'draft',
    kind: 'plan',
    zone: 'study',
    at: world('study-draft', [0, 1.0, 0]),
    r: 0.5,
    on: 'Развернуть план дома',
  },
  {
    id: 'scope',
    kind: 'scope',
    zone: 'attic',
    at: world('attic-telescope', [0, 1.3, 0]),
    r: 0.42,
    on: 'Посмотреть в телескоп',
    eye: [5.9, 9.0, 7.75],
  },
  {
    id: 'gramophone',
    kind: 'disc',
    zone: 'attic',
    at: world('attic-gramophone', [0, 1.0, 0]),
    r: 0.42,
    on: 'Завести граммофон',
    off: 'Снять иглу',
  },
  { id: 'rockhorse', kind: 'rock', zone: 'attic', at: world('attic-horse', [0, 0.75, 0]), r: 0.5, on: 'Качнуть коня' },
  {
    id: 'model',
    kind: 'orbit',
    zone: 'attic',
    at: world('attic-model', [0, 1.0, 0]),
    r: 0.55,
    on: 'Осмотреть виллу снаружи',
  },
  {
    id: 'clock',
    kind: 'chime',
    zone: 'dining',
    at: world('dining-clock', [0, 1.8, 0.1]),
    r: 0.4,
    on: 'Послушать бой часов',
  },
  { id: 'sundial', kind: 'hour', zone: 'garden', at: world('sundial', [0, 1.05, 0]), r: 0.6, on: 'Сдвинуть солнце' },
  {
    id: 'lectern',
    kind: 'book',
    zone: 'library',
    at: world('library-lectern', [0, 1.05, 0]),
    r: 0.42,
    on: 'Читать раскрытую книгу',
    off: 'Встать',
    eye: world('library-lectern', [0, 1.6, 0.25]),
    look: world('library-lectern', [0, 1.075, 0.014]),
  },
  {
    id: 'burner',
    kind: 'burner',
    zone: 'kitchen',
    at: world('kitchen-range', [0, 0.95, 0.13]),
    r: 0.3,
    on: 'Зажечь конфорку',
    off: 'Погасить конфорку',
    ring: world('kitchen-range', [0, 0.931, 0.13]),
  },
  { id: 'flush', kind: 'flush', zone: 'bath', at: world('wc', [0, 0.7, -0.1]), r: 0.3, on: 'Смыть' },
  ...WINDOWS,
  ...SEATS,
];
export const actionById = Object.fromEntries(ACTIONS.map(a => [a.id, a]));

// Что можно тронуть руками. at — мировая точка, r — радиус отклика; координаты берутся из обстановки, а не повторяются.
import { ITEMS } from './index.js';
import { floorOf } from '../build/index.js';
import { OPENINGS, openingCenter, openingFloorY, zoneById } from '../core/house.js';
const item = id => ITEMS.find(i => i.id === id);
/** Местная точка предмета → мировая. */
export function world(id, [x, y, z]) { const i = item(id), a = i.ry || 0, c = Math.cos(a), s = Math.sin(a); return [i.x + c * x + s * z, floorOf(i.zone) + (i.y || 0) + y, i.z - s * x + c * z]; }
/** Струя: из точки to вниз до уровня floor. */
const tap = (id, itemId, title, zone, from, bottom, n = 1, spread = 0, r = 0.22) => ({ id, kind: 'tap', zone, at: world(itemId, from), r, on: `Открыть ${title}`, off: `Закрыть ${title}`, from: world(itemId, from), bottom: world(itemId, [0, bottom, 0])[1], n, spread });
export const PIANO = { item: 'piano', width: 1.48 - 0.18, top: 0.62 + 0.122, front: 0.85, seat: world('piano', [0, 1.16, 1.42]), look: world('piano', [0, 0.72, 0.82]) };
export const ACTIONS = [
  ...OPENINGS.filter(o => o.type !== 'window' && o.type !== 'arch' && !o.main).map(o => { const [x, z] = openingCenter(o), names = o.sides.filter(q => zoneById[q]).map(q => zoneById[q].title.toLowerCase()); return { id: o.id, kind: 'door', zone: null, sides: o.sides, at: [x, openingFloorY(o) + 1.15, z], r: 0.75, on: 'Открыть дверь', off: 'Закрыть дверь', names }; }),
  tap('tap-kitchen', 'kitchen-sink', 'кран', 'kitchen', [0, 0.92 + 0.262, -0.066], 0.69),
  tap('tap-tub', 'bath-filler', 'воду в ванной', 'bath', [0, 0.888, 0.315], 0.5),
  tap('tap-basin-l', 'washstand', 'левый кран', 'bath', [-0.6, 0.84 + 0.246, 0.03 - 0.088], 0.875), tap('tap-basin-r', 'washstand', 'правый кран', 'bath', [0.6, 0.84 + 0.246, 0.03 - 0.088], 0.875),
  { ...tap('tap-shower', 'shower', 'душ', 'bath', [0.05, 2.085, 0.79 - 0.53], 0.035, 22, 0.115, 0.5), at: world('shower', [0.05, 1.3, 0.4]) },
  { id: 'piano', kind: 'piano', zone: 'living', at: world('piano', [0, 0.85, 0.65]), r: 0.75, on: 'Сесть за рояль', off: 'Встать' },
  { id: 'fire', kind: 'fire', zone: 'living', at: world('fireplace', [0, 0.45, 0.2]), r: 0.55, on: 'Разжечь камин', off: 'Погасить камин' },
  { id: 'living-globe', kind: 'spin', zone: 'living', at: world('living-globe', [0, 0.76, 0]), r: 0.34, on: 'Повернуть глобус', off: 'Повернуть глобус' },
  { id: 'library-sphere', kind: 'spin', zone: 'library', at: world('library-sphere', [0, 1.13, 0]), r: 0.42, on: 'Повернуть небесную сферу', off: 'Повернуть небесную сферу' },
];
export const actionById = Object.fromEntries(ACTIONS.map(a => [a.id, a]));

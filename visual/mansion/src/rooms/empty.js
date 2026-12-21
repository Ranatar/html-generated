// Пустая комната: точка осмотра и простая люстра — вечером светятся все окна.
import { zoneById, FLOORS } from '../core/house.js';
import { chandelier } from '../build/parts.js';
export function emptyRoom(r) {
  const z = zoneById[r.zone], f = z.floor === null ? null : FLOORS[z.floor], x = (z.rect[0] + z.rect[2]) / 2, c = (z.rect[1] + z.rect[3]) / 2;
  return { loci: [], build: { lantern(M) { M.at(0, 1.2, 0, 0, () => chandelier(M, 0.42, 6, 0.55)); } }, items: f ? [{ id: r.zone + '-lantern', type: 'lantern', x, z: c, y: 2.1, w: 0.9, d: 0.9, h: 1.2, solid: false }] : [], lamps: f ? [{ id: r.zone + '-lantern', pos: [x, f.y + 2.8, c], color: [1, 0.76, 0.48], power: r.zone === 'gallery' ? 2.6 : 5.5, r: 0.36 }] : [], ...r };
}

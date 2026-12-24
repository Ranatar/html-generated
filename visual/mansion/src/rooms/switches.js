// Выключатели света: латунная розетка с поворотной ручкой у входа в каждую комнату, где есть лампы.
// Место — стена комнаты рядом с дверью, со стороны, где у стены меньше мебели.
import { OPENINGS, openingCenter, openingFloorY, wallById, zoneById } from '../core/house.js';
import { ITEMS, LAMPS, groupOf } from './index.js';
import { leafSolids } from '../core/solids.js';
/** Открытая створка заслонила бы выключатель: точка внутри её прямоугольника с запасом. */
const LEAVES = leafSolids(),
  underLeaf = (x, z) =>
    LEAVES.some(b => {
      const dx = x - b.x,
        dz = z - b.z,
        u = b.c * dx - b.s * dz,
        v = b.s * dx + b.c * dz;
      return Math.abs(u) < b.hx + 0.14 && Math.abs(v) < b.hz + 0.14;
    });
/** Дверь, у которой ставится выключатель комнаты. */
const DOOR = {
  foyer: 'door-main',
  gallery: 'door-terrace',
  living: 'door-living',
  dining: 'door-dining',
  library: 'door-library',
  kitchen: 'door-kitchen',
  bedroom: 'door-bedroom',
  study: 'door-study',
  dressing: 'door-dressing',
  bath: 'door-bath',
};
const crowd = (zone, x, z) =>
  ITEMS.filter(i => i.zone === zone && Math.hypot(i.x - x, i.z - z) < Math.max(i.w || 0.5, i.d || 0.5) / 2 + 0.45)
    .length;
export const SWITCHES = Object.entries(DOOR).map(([zone, door]) => {
  const o = OPENINGS.find(q => q.id === door),
    w = wallById[o.wall],
    [cx, cz] = openingCenter(o),
    r = zoneById[zone].rect,
    mid = w.axis === 'x' ? (r[1] + r[3]) / 2 : (r[0] + r[2]) / 2,
    side = Math.sign(mid - w.at),
    off = w.t / 2 + 0.012;
  const cand = [0.32, 0.6, 1.0, 1.35, 1.75]
    .flatMap(d =>
      [-1, 1].map(q => {
        const along = (w.axis === 'x' ? cx : cz) + q * (o.w / 2 + d);
        return w.axis === 'x' ? [along, w.at + side * off] : [w.at + side * off, along];
      })
    )
    .filter(p => !underLeaf(...p));
  const [x, z] = cand.map((p, i) => [p, crowd(zone, ...p) * 10 + i]).sort((a, b) => a[1] - b[1])[0][0],
    y = openingFloorY(o) + 1.32;
  // ry: лицом в комнату (местная +Z смотрит по нормали стены)
  const ry = w.axis === 'x' ? (side > 0 ? 0 : Math.PI) : side > 0 ? Math.PI / 2 : -Math.PI / 2;
  return {
    id: 'switch-' + zone,
    zone,
    group: groupOf(zone),
    at: [x, y, z],
    ry,
    normal: w.axis === 'x' ? [0, 0, side] : [side, 0, 0],
  };
});
/** Чердак: шнурок у главного фонаря вместо выключателя на стене. */
const attic = LAMPS.find(l => l.id === 'attic-lamp');
export const CORDS = [
  {
    id: 'switch-attic',
    zone: 'attic',
    group: groupOf('attic'),
    at: [attic.pos[0] + 0.18, attic.pos[1] - 0.75, attic.pos[2]],
  },
];
/** Латунная розетка с фарфоровой ручкой; местная +Z — из стены. */
export function switchPlate(M) {
  M.tilt(0, Math.PI / 2, () => {
    M.mat('gold').cyl(0.05, 0.044, 0.008, 20, 0, 0, 0);
    M.mat('ivory').cyl(0.017, 0.015, 0.03, 12, 0, 0.008, 0);
  });
  M.mat('ivory').box(0.012, 0.05, 0.012, 0, 0, 0.032);
}
/** Шнурок с кисточкой. */
export function cord(M, top, len) {
  M.mat('linen').cyl(0.003, 0.003, len, 5, top[0], top[1] - len, top[2], false);
  M.mat('gold').ball(0.014, 8, top[0], top[1] - len - 0.01, top[2]);
}

// Где лежат вещи хранителей: мировая точка и поворот каждой вещи и подставки (src/story/belongings.js).
import { BELONGINGS, FIXTURES } from '../story/belongings.js';
import { SLOTS, slotLocal } from './dressing.js';
import { world, itemById } from './actions.js';

const T = Math.PI / 2;
/** Книжная стена: местная точка книги — отсек, полка, доля ширины отсека; книга выдвинута из ряда на 5 см. */
function bookLocal(it, bay, row, frac, depth) {
  const t = 0.045,
    n = Math.max(2, Math.round(it.w / 0.95)),
    bw = (it.w - t * (n + 1)) / n,
    base = 0.72,
    k = Math.max(4, Math.round((it.h - base - 0.16) / 0.34)),
    gap = (it.h - base - 0.16) / k;
  return [-it.w / 2 + t + bay * (bw + t) + frac * bw, base + row * gap + 0.004, it.d / 2 - depth / 2 + 0.05];
}
/** Подставки: { kind, zone, pos, yaw, solid }. */
export function fixtures() {
  return Object.entries(FIXTURES).map(([kind, f]) => {
    if (f.item) {
      const it = itemById(f.item);
      return { kind, zone: f.zone, pos: world(f.item, f.local), yaw: it.ry || 0 };
    }
    return { kind, zone: f.zone, pos: f.at, yaw: f.yaw || 0, solid: f.solid };
  });
}
/** Все вещи: { ...данные, pos, yaw, hangs, reach (точка, к которой подходят) }. */
export function placeBelongings() {
  const F = Object.fromEntries(fixtures().map(f => [f.kind, f]));
  return BELONGINGS.map(b => {
    let pos,
      yaw = 0,
      hangs = false;
    if (b.place === 'dressing' && b.hook) {
      const m = itemById('dressing-mirror');
      pos = world('dressing-mirror', [0.95, 1.72, -0.095]);
      yaw = m.ry || 0;
      hangs = true;
    } else if (b.place === 'dressing') {
      const q = SLOTS[b.slot],
        it = itemById(q.item);
      pos = world(q.item, slotLocal(q, it));
      yaw = (it.ry || 0) + (q.rail ? T : 0);
      hangs = !!q.rail;
    } else if (b.shelf) {
      const [id, bay, row, frac] = b.shelf,
        it = itemById(id);
      pos = world(id, bookLocal(it, bay, row, frac, (b.opt && b.opt.d) || 0.17));
      yaw = it.ry || 0;
    } else if (b.jar) {
      const f = FIXTURES.jarShelf,
        it = itemById(f.item);
      pos = world(f.item, [f.local[0] + b.jar[1], f.local[1] + (b.jar[0] ? 0.43 : 0.03), f.local[2]]);
      yaw = it.ry || 0;
    } else if (b.on) {
      const it = itemById(b.on[0]);
      pos = world(b.on[0], b.on[1]);
      yaw = (it.ry || 0) + (b.on[2] || 0);
    } else if (b.stand) {
      const s = F.coatStand;
      pos = [s.pos[0] + b.stand[0], s.pos[1] + b.stand[1], s.pos[2] + b.stand[2]];
      yaw = b.stand[3] || 0;
      hangs = b.kind === 'linScarf';
    } else if (b.drawer) {
      const f = FIXTURES.deskDrawer,
        it = itemById(f.item);
      pos = world(f.item, [f.local[0] + b.drawer[0], f.local[1] + 0.012, f.local[2] + b.drawer[1]]);
      yaw = it.ry || 0;
    } else if (b.desk) {
      const it = itemById('study-desk');
      pos = world('study-desk', b.desk);
      yaw = (it.ry || 0) + 0.15;
    }
    return { ...b, pos, yaw, hangs, reach: hangs ? [pos[0], pos[1] - 0.45, pos[2]] : [pos[0], pos[1] + 0.08, pos[2]] };
  });
}

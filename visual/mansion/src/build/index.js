// Сборка всей сетки дома. Один вход для браузера, запекания и проверок.
import { Mesher } from './mesher.js';
import { buildShell, mainDoorLeaf } from './shell.js';
import { ROOMS } from '../rooms/index.js';
import { buildSite } from '../rooms/outdoors.js';
import { DIM, FLOORS, zoneById } from '../core/house.js';
import { SWITCHES, CORDS, switchPlate, cord } from '../rooms/switches.js';
import { buildStory } from '../rooms/story.js';
export function floorOf(zoneId) {
  const f = zoneById[zoneId].floor;
  return f === null ? (zoneId === 'portico' || zoneId === 'terrace' ? 0 : DIM.ground) : FLOORS[f].y;
}
export function buildHouse() {
  const M = new Mesher();
  buildShell(M);
  buildSite(M);
  for (const r of ROOMS)
    M.in(r.zone, 'items', () => {
      for (const it of r.items)
        if (it.type) M.at(it.x, floorOf(r.zone) + (it.y || 0), it.z, it.ry || 0, () => r.build[it.type](M, it));
    });
  for (const w of SWITCHES) M.in(w.zone, 'items', () => M.at(w.at[0], w.at[1], w.at[2], w.ry, () => switchPlate(M)));
  buildStory(M);
  for (const c of CORDS) M.in(c.zone, 'items', () => cord(M, [c.at[0], c.at[1] + 0.75, c.at[2]], 0.72));
  return M.finish();
}
export function buildDynamic() {
  const M = new Mesher();
  mainDoorLeaf(M, -1);
  mainDoorLeaf(M, 1);
  return M.finish();
}

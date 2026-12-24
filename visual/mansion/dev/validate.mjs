import { validate } from '../src/core/validate.js';
import { ROOMS, ROUTE } from '../src/rooms/index.js';
import { buildHouse, floorOf } from '../src/build/index.js';
const r = validate({ rooms: ROOMS, floorOf, mesh: buildHouse(), route: ROUTE });
for (const c of r) {
  console.log((c.ok ? '✓ ' : '✗ ') + c.rule);
  for (const d of c.detail) console.log('    ' + d);
  if (c.note && process.argv.includes('-v')) console.log('    ' + c.note);
}
process.exit(r.every(c => c.ok) ? 0 : 1);

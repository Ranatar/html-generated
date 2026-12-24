// Что видно из каждой зоны: лучи из многих точек по настоящей сетке, стекло и листва прозрачны.
// Результат — bake/pvs.json: зона → слои «зона|слой», которые нужно рисовать. Всё неподвижное вне списка скрывается.
import { buildHouse } from '../src/build/index.js';
import { MATERIALS } from '../src/core/materials.js';
import { ZONES, DIM, FLOORS, neighbours, zoneById, indoor } from '../src/core/house.js';
import { supports } from '../src/core/solids.js';
import { Bvh } from '../src/core/bvh.js';
import { seeded } from '../src/build/mesher.js';
import { signature } from '../src/build/signature.js';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const here = path.dirname(fileURLToPath(import.meta.url)),
  H = buildHouse(),
  solid = [],
  soft = [],
  own = [],
  ownSoft = [],
  t0 = Date.now(),
  all = new Set();
for (const b of H.batches) {
  const m = MATERIALS[b.mat],
    k = b.zone + '|' + b.layer;
  all.add(k);
  const s = !(m.opacity || m.cut || m.nobake);
  const L = s ? solid : soft,
    O = s ? own : ownSoft;
  for (let i = 0; i < b.idx.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const q = b.idx[i + j] * 3;
      L.push(b.pos[q], b.pos[q + 1], b.pos[q + 2]);
    }
    O.push(k);
  }
}
const A = new Bvh(Float32Array.from(solid)),
  B = new Bvh(Float32Array.from(soft)),
  rnd = seeded(99),
  out = {};
for (const z of ZONES) {
  const [x0, z0, x1, z1] = z.rect,
    see = new Set(),
    y = z.floor === null ? null : FLOORS[z.floor].y,
    n = z.floor === null ? 90 : 60,
    rays = 1500;
  for (const k of all) if (k.startsWith(z.id + '|')) see.add(k);
  const near = new Set(neighbours(z.id).map(q => q.zone));
  if (indoor(z.id)) for (const q of [...near]) for (const r of neighbours(q)) if (indoor(r.zone)) near.add(r.zone);
  for (const k of all) if (near.has(k.split('|')[0])) see.add(k);
  const doors = neighbours(z.id).map(q => q.link.at);
  for (let i = 0; i < n; i++) {
    const at = i % 3 === 0 ? doors[(i / 3) % doors.length] : null,
      x = at ? at[0] + (rnd() - 0.5) * 0.7 : x0 + 0.3 + (x1 - x0 - 0.6) * rnd(),
      w = at ? at[1] + (rnd() - 0.5) * 0.7 : z0 + 0.3 + (z1 - z0 - 0.6) * rnd(),
      h = supports(x, w);
    if (!h.length) continue;
    const f =
        y === null
          ? Math.max(-9, ...h.filter(v => v < 1))
          : h.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a)),
      o = [x, f + DIM.eye - 0.25 + 0.4 * rnd(), w];
    for (let r = 0; r < rays; r++) {
      const u = ((r + rnd()) / rays) * 1.7 - 0.85,
        a = rnd() * 6.2832,
        s = Math.sqrt(1 - u * u),
        d = [s * Math.cos(a), u, s * Math.sin(a)],
        q = A.hit(o, d);
      if (q) see.add(own[q.tri]);
      const p = B.hit(o, d, q ? q.t : 1e9);
      if (p) see.add(ownSoft[p.tri]);
    }
  }
  out[z.id] = [...see].sort();
}
fs.writeFileSync(here + '/pvs.json', JSON.stringify(out) + '\n');
const size = k => H.batches.filter(b => b.zone + '|' + b.layer === k).reduce((s, b) => s + b.idx.length / 3, 0);
console.log(
  ((Date.now() - t0) / 1000).toFixed(0) + ' с;',
  signature(H),
  '\n' +
    Object.entries(out)
      .map(
        ([k, v]) =>
          `${k}: ${v.length} из ${all.size} слоёв, ${Math.round(v.reduce((s, q) => s + size(q), 0) / 1000)} тыс. треугольников`
      )
      .join('\n')
);

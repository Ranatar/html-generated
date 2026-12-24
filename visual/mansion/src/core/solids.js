// Препятствия и опоры. Капсула посетителя и валидатор пользуются одними и теми же телами.
import {
  DIM,
  FLOORS,
  ZONES,
  zoneById,
  VOID,
  STAIR,
  STEPS,
  PLATFORMS,
  COLUMNS,
  WALLS,
  OPENINGS,
  wallById,
  stairHeight,
  SITE,
  PITS,
  SPIRAL,
  spiralAt,
  ATTIC,
  indoor,
  CELLAR,
  cellarHeight,
} from './house.js';
const { halfX: HX, halfZ: HZ, ground: G, storey: S } = DIM;
export const OPEN_ANGLE = { door: 2.85, french: 1.62 };

/** Тело: центр в плане, полуразмеры, поворот, высоты; round — цилиндр радиусом hx. */
export const solid = (id, x, z, hx, hz, y0, y1, ry = 0, extra = {}) => ({
  id,
  x,
  z,
  hx,
  hz,
  y0,
  y1,
  ry,
  c: Math.cos(ry),
  s: Math.sin(ry),
  ...extra,
});

export function wallSolids() {
  const out = [];
  for (const w of WALLS) {
    const y = FLOORS[w.floor].y,
      top = y + S,
      holes = OPENINGS.filter(o => o.wall === w.id && o.type !== 'window').sort((a, b) => a.at - b.at);
    const seg = (a, b, y0, y1, id) => {
      if (b - a < 1e-3) return;
      const m = (a + b) / 2,
        h = (b - a) / 2;
      out.push(
        w.axis === 'x'
          ? solid(id, m, w.at, h, w.t / 2, y0, y1, 0, { wall: true })
          : solid(id, w.at, m, w.t / 2, h, y0, y1, 0, { wall: true })
      );
    };
    let c = w.from;
    for (const o of holes) {
      seg(c, o.at - o.w / 2, y, top, w.id);
      seg(o.at - o.w / 2, o.at + o.w / 2, y + (o.leafH || o.h), top, w.id);
      c = o.at + o.w / 2;
    }
    seg(c, w.to, y, top, w.id);
  }
  return out;
}
/** Распахнутые полотна — тонкие тела (ось петли и угол те же, что у сетки). */
export function leafSolids() {
  const out = [];
  for (const o of OPENINGS) {
    if (o.type !== 'door' && o.type !== 'french') continue;
    const w = wallById[o.wall],
      y = FLOORS[w.floor].y,
      room = o.main ? 'foyer' : w.outer ? o.sides.find(indoor) : o.into,
      [x0, z0, x1, z1] = zoneById[room].rect;
    const mid = w.axis === 'x' ? (z0 + z1) / 2 : (x0 + x1) / 2,
      sg = Math.sign(mid - w.at),
      ry = w.axis === 'x' ? (sg > 0 ? 0 : Math.PI) : sg > 0 ? Math.PI / 2 : -Math.PI / 2;
    const pos = w.axis === 'x' ? [o.at, w.at] : [w.at, o.at],
      a = o.w / 2,
      L = o.w / o.leaves,
      open = o.main ? 1.62 : OPEN_ANGLE[o.type],
      tz = w.t / 2 + 0.03,
      c = Math.cos(ry),
      s = Math.sin(ry);
    for (const q of o.leaves === 2 ? [-1, 1] : [-1]) {
      const an = q < 0 ? -open : open + Math.PI,
        cx = q * a + (Math.cos(an) * L) / 2,
        cz = tz - (Math.sin(an) * L) / 2;
      out.push(
        solid(
          'leaf:' + o.id,
          pos[0] + c * cx + s * cz,
          pos[1] - s * cx + c * cz,
          L / 2,
          0.025,
          y,
          y + (o.leafH || o.h),
          ry + an,
          { leaf: true }
        )
      );
    }
  }
  return out;
}
export function itemSolids(items, floorOf) {
  return items
    .filter(i => i.solid !== false)
    .map(i => {
      const y = floorOf(i.zone) + (i.y || 0);
      return solid(i.id, i.x, i.z, i.w / 2, i.d / 2, y, y + i.h, i.ry || 0, {
        item: true,
        zone: i.zone,
        round: i.round,
      });
    });
}
export function fixedSolids() {
  const V = VOID,
    y = S,
    h = 1.0,
    t = 0.06,
    o = 0.07,
    out = [];
  out.push(
    solid('rail', V.x0 - o, (V.z0 + V.z1) / 2, t, (V.z1 - V.z0) / 2 + o, y, y + h),
    solid('rail', V.x1 + o, (V.z0 + V.z1) / 2, t, (V.z1 - V.z0) / 2 + o, y, y + h),
    solid('rail', 0, V.z1 + o, V.x1 + o, t, y, y + h)
  );
  for (const q of [-1, 1]) out.push(solid('rail', (q * (V.x1 + 1.2)) / 2, V.z0 - o, (V.x1 - 1.2) / 2, t, y, y + h));
  const s = STAIR;
  out.push(
    solid('stair', 0, (s.startZ + s.endZ) / 2, s.halfWidth, (s.startZ - s.endZ) / 2, 0, S - DIM.slab, 0, {
      stair: true,
    })
  );
  // верхняя половина марша над проходом под галереей не проходит: тело марша доходит до пола
  // балконы и ограждение проёма на чердаке
  for (const q of [-1, 1]) {
    const zf = q * (HZ + 1.42);
    out.push(
      solid('balcony', 0, zf, 2.3, 0.05, S, S + 1),
      solid('balcony', -2.25, q * (HZ + 0.72), 0.05, 0.74, S, S + 1),
      solid('balcony', 2.25, q * (HZ + 0.72), 0.05, 0.74, S, S + 1)
    );
  }
  {
    const p = SPIRAL,
      h = p.hole + 0.03,
      y2 = p.y1;
    for (const [x, z, a, b] of [
      [p.x, p.z - h, h, 0.03], [p.x, p.z + h, h, 0.03], [p.x + h, p.z, 0.03, h], [p.x - h, p.z - h / 2, 0.03, h / 2],
    ])
      out.push(solid('hatch', x, z, a, b, y2, y2 + 0.95));
  }
  for (const x of COLUMNS.xs) out.push(solid('column', x, COLUMNS.z, COLUMNS.r * 1.35, COLUMNS.r * 1.35, 0, 7));
  for (const q of [-1, 1]) {
    out.push(solid('cheek', q * 4.12, 13.3, 0.5, 1.0, G, 0.05));
    out.push(solid('balustrade', q * 5.6, PLATFORMS[1].z0 + 0.2, 3.4, 0.17, 0, 1));
    out.push(solid('balustrade', q * 8.8, -11.1, 0.17, 1.55, 0, 1));
  }
  for (const q of [-1, 1]) out.push(solid('hedge', q * 26.6, 2.4, 0.5, 42, G, 1));
  out.push(solid('hedge', 0, -39.6, 27, 0.5, G, 1));
  out.push(solid('gate', 0, SITE.z1 - 0.4, 27, 0.5, G, 1));
  out.push(...cellarSolids());
  return out;
}
/** Подвал и приямок: подпорные стены, парапет, фундамент с дверью, стены подвала. Край над пустотой стеной не закрыт — там просто нет пола. */
/** Столбы выросших рядов подвала (src/rooms/cellar.js grownPiers) как препятствия ходьбы. */
export function grownSolids(piers) {
  const y0 = CELLAR.yBot,
    y1 = FLOORS[3].ceiling;
  return piers.map((p, i) => solid('cellar-grown-' + i, (p.x0 + p.x1) / 2, p.z, (p.x1 - p.x0) / 2, p.hz, y0, y1));
}
export function cellarSolids() {
  const c = CELLAR,
    zone = zoneById.cellar,
    [x0, z0, x1, z1] = zone.rect,
    y0 = c.yBot,
    y1 = FLOORS[3].ceiling,
    d = c.door,
    out = [];
  out.push(
    solid(
      'cellar',
      c.x1 + c.wall / 2,
      (c.zTop + c.landing) / 2 - c.wall / 2,
      c.wall / 2,
      (c.zTop - c.landing + c.wall) / 2,
      y0,
      G + 0.95
    )
  ); // восточная подпорная стена с парапетом
  out.push(
    solid('cellar', (c.x0 + c.x1) / 2, c.landing - c.wall / 2, (c.x1 - c.x0) / 2 + 0.1, c.wall / 2, y0, G + 0.95)
  ); // южный торец
  // фундамент под восточной стеной дома: дверь на площадке
  const fx = (HX + x1) / 2,
    fh = (HX - x1) / 2;
  out.push(solid('cellar-door', fx - 0.15, d.z, 0.06, d.w / 2, y0, y0 + d.h, 0, { lid: 'cellar-door' })); // дверь: закрыта — тело, открыта — проход (Walker.lids)
  out.push(
    solid('cellar', fx, (z0 + d.z - d.w / 2) / 2, fh, (d.z - d.w / 2 - z0) / 2, y0, 0),
    solid('cellar', fx, (d.z + d.w / 2 + HZ) / 2, fh, (HZ - d.z - d.w / 2) / 2, y0, 0),
    solid('cellar', fx, d.z, fh, d.w / 2, y0 + d.h, 0)
  );
  // стены подвала: север и юг; потолок
  out.push(
    solid('cellar', (x0 + x1) / 2, z1 + 0.15, (x1 - x0) / 2, 0.15, y0, y1),
    solid('cellar', (x0 + x1) / 2, z0 - 0.15, (x1 - x0) / 2, 0.15, y0, y1),
    solid('slab', (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, y1, 0)
  );
  return out;
}
/** Верхнее перекрытие с люком винтовой лестницы. */
function around(x, z, h) {
  const y0 = 2 * S - DIM.slab,
    y1 = 2 * S,
    box = (a, b, c, d) => solid('slab', (a + c) / 2, (b + d) / 2, (c - a) / 2, (d - b) / 2, y0, y1);
  return [
    box(-HX, -HZ, x - h, HZ),
    box(x + h, -HZ, HX, HZ),
    box(x - h, -HZ, x + h, z - h),
    box(x - h, z + h, x + h, HZ),
  ];
}
/** Перекрытия — для проверки высоты над головой. */
export function slabSolids() {
  const V = VOID,
    y0 = S - DIM.slab,
    y1 = S,
    out = [
      solid('slab', -(HX + V.x1) / 2, 0, (HX - V.x1) / 2, HZ, y0, y1),
      solid('slab', (HX + V.x1) / 2, 0, (HX - V.x1) / 2, HZ, y0, y1),
    ];
  out.push(
    solid('slab', 0, (V.z1 + HZ) / 2, V.x1, (HZ - V.z1) / 2, y0, y1),
    solid('slab', 0, (V.z0 - HZ) / 2, V.x1, (HZ + V.z0) / 2, y0, y1),
    ...around(SPIRAL.x, SPIRAL.z, SPIRAL.hole)
  );
  return out;
}
/** Расстояние в плане от точки до тела (0 — внутри). */
export function planDistance(b, x, z) {
  const dx = x - b.x,
    dz = z - b.z;
  if (b.round) return Math.max(0, Math.hypot(dx, dz) - b.hx);
  const u = Math.abs(b.c * dx - b.s * dz) - b.hx,
    v = Math.abs(b.s * dx + b.c * dz) - b.hz;
  return Math.hypot(Math.max(0, u), Math.max(0, v));
}
/** Высоты, на которых в этой точке можно стоять. */
export function supports(x, z) {
  const out = [];
  const st = Math.abs(x) <= STAIR.halfWidth - 0.13 ? stairHeight(z) : null;
  if (st !== null) out.push(st);
  {
    const [x0, z0, x1, z1] = zoneById.cellar.rect,
      d = CELLAR.door;
    if (
      (x >= CELLAR.edge && x <= x1 && z >= z0 && z <= z1) ||
      (x > x1 && x < CELLAR.x0 + 0.01 && Math.abs(z - d.z) < d.w / 2 - 0.05)
    )
      out.push(CELLAR.yBot);
    const h = cellarHeight(x, z);
    if (h !== null) out.push(h);
  }
  if (Math.abs(x) < HX && Math.abs(z) < HZ) {
    if (!(Math.abs(x) < STAIR.halfWidth + 0.02 && z < STAIR.startZ + STAIR.tread && z > STAIR.endZ)) out.push(0);
    if (!(x > VOID.x0 && x < VOID.x1 && z > VOID.z0 && z < VOID.z1)) {
      const p = spiralAt(x, z);
      if (p.r > SPIRAL.r + 0.06 || p.u >= 290) out.push(S);
    }
    {
      const p = spiralAt(x, z),
        s = SPIRAL;
      if (p.r < s.r + 0.06 && p.u <= s.turn && p.r >= s.walk[0] && p.r <= s.walk[1])
        out.push(s.y0 + ((s.y1 - s.y0) * p.u) / s.turn);
      const top = p.box && p.u >= s.top[0] && p.u <= s.top[1] && p.r > 0.3,
        ax = Math.abs(x),
        az = Math.abs(z);
      if (
        top ||
        (!p.box &&
          ((ax < ATTIC.x && az < ATTIC.z) ||
            (z > 0 && z < ATTIC.nicheZ && ATTIC.niches.some(n => Math.abs(x - n) < ATTIC.nicheHalf))))
      )
        out.push(2 * S);
    }
    return out;
  }
  if (Math.abs(x) < 2.3 && Math.abs(z) < HZ + 1.5) out.push(S); // балконы
  for (const p of PLATFORMS)
    if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) {
      out.push(p.y);
      return out;
    }
  for (const s of STEPS) {
    const t = (z - s.zTop) * s.dir,
      L = s.risers * s.tread;
    if (x >= s.x0 && x <= s.x1 && t >= 0 && t <= L) {
      out.push(s.yTop + ((G - s.yTop) * t) / L);
      return out;
    }
  }
  if (PITS.some(p => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1)) return out;
  if (x > SITE.x0 && x < SITE.x1 && z > SITE.z0 && z < SITE.z1) out.push(G);
  return out;
}
void ZONES;

// Валидатор дома. Ловит то, чем болела прежняя сцена: стену через лестницу, камин сквозь фасад, картину поверх окна,
// закопанный пол, стулья спиной к столу, камеру за перекрытием. Возвращает список { rule, ok, detail }.
import {
  DIM,
  FLOORS,
  ZONES,
  zoneById,
  WALLS,
  OPENINGS,
  wallById,
  LINKS,
  VOID,
  STAIR,
  indoor,
  stairHeight,
  zonePath,
  openingCenter,
  openingFloorY,
} from './house.js';
import { wallSolids, leafSolids, itemSolids, fixedSolids, slabSolids, supports } from './solids.js';
import { Walker, sampleTrack } from './walk.js';
import { MATERIALS } from './materials.js';
import { Bvh } from './bvh.js';

const corners = b => {
  const o = [];
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const u = i * b.hx,
      v = j * b.hz;
    o.push([b.x + b.c * u + b.s * v, b.z - b.s * u + b.c * v]);
  }
  return o;
};
/** Глубина взаимного проникновения двух тел в плане (теорема о разделяющей оси), ≤ 0 — не касаются. */
export function overlap(a, b) {
  if (Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) <= 0.01) return 0;
  const A = corners(a),
    B = corners(b);
  let depth = Infinity;
  for (const q of [a, b])
    for (const [x, z] of [[q.c, -q.s], [q.s, q.c]]) {
      const p = P => P.map(v => v[0] * x + v[1] * z),
        u = p(A),
        w = p(B),
        d = Math.min(Math.max(...u), Math.max(...w)) - Math.max(Math.min(...u), Math.min(...w));
      if (d < depth) depth = d;
    }
  return Math.max(0, depth);
}
export function makeWalker(rooms, floorOf) {
  return new Walker([
    ...wallSolids(),
    ...leafSolids(),
    ...fixedSolids(),
    ...slabSolids(),
    ...itemSolids(
      rooms.flatMap(r => r.items.map(i => ({ ...i, zone: r.zone }))),
      floorOf
    ),
  ]);
}
export function eyeOf(view, floorOf) {
  const y = floorOf(view.zone),
    h = supports(view.at[0], view.at[1]).reduce((b, v) => (Math.abs(v - y) < Math.abs(b - y) ? v : b), 1e9);
  return [view.at[0], h + DIM.eye, view.at[1]];
}

export function validate({ rooms, floorOf, mesh, route }) {
  const out = [],
    check = (rule, bad) => out.push({ rule, ok: bad.length === 0, detail: bad });
  const items = rooms.flatMap(r => r.items.map(i => ({ ...i, zone: r.zone }))),
    views = rooms.flatMap(r => r.views.map(v => ({ ...v, zone: r.zone }))),
    loci = rooms.flatMap(r => r.loci.map(l => ({ ...l, zone: r.zone })));

  // 1. Проёмы: лежат в стене, не пересекаются, с обеих сторон — зоны
  {
    const bad = [];
    for (const o of OPENINGS) {
      const w = wallById[o.wall],
        [cx, cz] = openingCenter(o);
      if (o.at - o.w / 2 < w.from + 0.05 || o.at + o.w / 2 > w.to - 0.05) bad.push(`${o.id}: выходит за стену`);
      if (o.sill + o.h > DIM.storey - DIM.slab - 0.05) bad.push(`${o.id}: выше потолка`);
      for (const s of o.sides) {
        const z = zoneById[s];
        if (!z) {
          bad.push(`${o.id}: нет зоны ${s}`);
          continue;
        }
        if (!indoor(s) && w.floor === 1) continue;
        const [x0, z0, x1, z1] = z.rect,
          d = Math.hypot(Math.max(x0 - cx, 0, cx - x1), Math.max(z0 - cz, 0, cz - z1));
        if (d > w.t / 2 + 0.3 && indoor(z.id)) bad.push(`${o.id}: зона ${s} не примыкает (${d.toFixed(2)} м)`);
      }
      for (const p of OPENINGS)
        if (p !== o && p.wall === o.wall && Math.abs(p.at - o.at) < (p.w + o.w) / 2 + 0.25)
          bad.push(`${o.id} и ${p.id} слишком близко`);
      // перегородка не должна упираться в проём
      for (const q of WALLS)
        if (
          q.floor === w.floor &&
          q.axis !== w.axis &&
          q.at > o.at - o.w / 2 - 0.12 &&
          q.at < o.at + o.w / 2 + 0.12 &&
          q.from - 0.3 < w.at &&
          q.to + 0.3 > w.at
        )
          bad.push(`${o.id}: в проём упирается стена ${q.id}`);
    }
    check('Проёмы лежат в стенах и соединяют зоны', bad);
  }

  // 2. Связность графа и переходы с обеих сторон
  check(
    'Каждая зона достижима от двора',
    ZONES.filter(z => !zonePath('court', z.id)).map(z => z.id)
  );
  check(
    'У каждой зоны есть точка осмотра',
    ZONES.filter(z => !views.some(v => v.zone === z.id)).map(z => z.id)
  );

  // 3. Обстановка: внутри зоны, не сквозь стены, полотна и друг друга
  const walls = wallSolids(),
    leaves = leafSolids(),
    fixed = fixedSolids().filter(b => b.id !== 'gate' && b.id !== 'hedge'),
    bodies = itemSolids(items, floorOf);
  {
    const bad = [];
    for (const b of bodies) {
      for (const w of [...walls, ...leaves, ...fixed]) {
        const d = overlap(b, w);
        if (d > 0.02) bad.push(`${b.id} × ${w.id}: ${d.toFixed(2)} м`);
      }
      const it = items.find(i => i.id === b.id && i.zone === b.zone),
        z = zoneById[b.zone];
      if (z.floor !== null)
        for (const [x, zz] of corners(b))
          if (x < z.rect[0] - 0.02 || x > z.rect[2] + 0.02 || zz < z.rect[1] - 0.02 || zz > z.rect[3] + 0.02) {
            bad.push(`${b.id}: вне зоны ${b.zone}`);
            break;
          }
      void it;
    }
    for (let i = 0; i < bodies.length; i++)
      for (let j = i + 1; j < bodies.length; j++) {
        const d = overlap(bodies[i], bodies[j]);
        if (d > 0.02) bad.push(`${bodies[i].id} × ${bodies[j].id}: ${d.toFixed(2)} м`);
      }
    check('Обстановка не пересекает стены, двери и соседей', bad);
  }

  // 4. Окна и двери не заслонены
  {
    const bad = [];
    for (const o of OPENINGS) {
      const w = wallById[o.wall],
        y = openingFloorY(o),
        [cx, cz] = openingCenter(o),
        dep = o.type === 'window' ? 0.4 : 0.55;
      const zone = {
        id: o.id,
        x: cx,
        z: cz,
        hx: w.axis === 'x' ? o.w / 2 : w.t / 2 + dep,
        hz: w.axis === 'x' ? w.t / 2 + dep : o.w / 2,
        y0: y + o.sill + 0.05,
        y1: y + o.sill + o.h,
        ry: 0,
        c: 1,
        s: 0,
      };
      for (const b of bodies) if (overlap(zone, b) > 0.02) bad.push(`${b.id} заслоняет ${o.id}`);
    }
    check('Окна и двери не заслонены', bad);
  }

  // 5. Лестница: шаг и высота над головой
  {
    const bad = [],
      s = STAIR,
      blondel = 2 * s.rise + s.tread;
    if (s.rise > 0.18 || s.tread < 0.27 || blondel < 0.58 || blondel > 0.66)
      bad.push(`неудобный шаг: ${blondel.toFixed(3)}`);
    for (let z = s.endZ; z <= s.startZ; z += 0.05) {
      const h = stairHeight(z),
        inV = z > VOID.z0 && z < VOID.z1,
        top = inV ? FLOORS[1].ceiling : FLOORS[0].ceiling;
      if (h < DIM.storey - 0.02 && top - h < 2.05) bad.push(`z = ${z.toFixed(2)}: просвет ${(top - h).toFixed(2)} м`);
    }
    if (Math.abs(stairHeight(s.endZ) - FLOORS[1].y) > 1e-6) bad.push('марш не доходит до второго этажа');
    for (const w of walls)
      if (w.y0 < DIM.storey && Math.abs(w.x) - w.hx < s.halfWidth && w.z + w.hz > s.endZ && w.z - w.hz < s.startZ)
        bad.push(`марш режет стена ${w.id}`);
    check('Лестница удобна, просвет не меньше 2,05 м', bad);
  }

  // 6. Капсула проходит каждый переход туда и обратно и весь маршрут
  const walker = makeWalker(rooms, floorOf),
    foot = v => {
      const e = eyeOf(v, floorOf);
      return [e[0], e[1] - DIM.eye, e[2]];
    };
  {
    const bad = [];
    for (const v of views) {
      const f = foot(v),
        b = walker.blocker(...f);
      if (b) bad.push(`${v.id}: стоит в «${b.id}»`);
      if (!inZone(v)) bad.push(`${v.id}: вне зоны ${v.zone}`);
    }
    check('Точки осмотра свободны и лежат в своих зонах', bad);
  }
  {
    const bad = [],
      main = z => views.find(v => v.zone === z);
    let n = 0;
    for (const l of LINKS)
      for (const [a, b] of [[l.a, l.b], [l.b, l.a]]) {
        n++;
        if (!walker.path(foot(main(a)), foot(main(b)))) bad.push(`${a} → ${b} (${l.id})`);
      }
    check(`Капсула 0,24 м проходит все переходы в обе стороны (${n})`, bad);
  }
  {
    const bad = [];
    let len = 0;
    for (const seq of [route, route.slice().reverse()])
      for (let i = 1; i < seq.length; i++) {
        const A = views.find(v => v.id === seq[i - 1]),
          B = views.find(v => v.id === seq[i]),
          p = walker.path(foot(A), foot(B));
        if (!p) {
          bad.push(`${A.id} → ${B.id}`);
          continue;
        }
        const t = sampleTrack(walker, p);
        len += t.length;
        for (let k = 1; k < t.points.length; k++)
          if (Math.abs(t.points[k][1] - t.points[k - 1][1]) > 0.12) {
            bad.push(`${A.id} → ${B.id}: скачок высоты`);
            break;
          }
      }
    check(`Маршрут проходится туда и обратно (${len.toFixed(0)} м)`, bad);
  }

  // 7. Видимость целей и мест памяти — лучами по настоящей сетке
  if (mesh) {
    const list = [];
    for (const b of mesh.batches) {
      const m = MATERIALS[b.mat];
      if (m.opacity || m.cut || m.glow) continue;
      for (let i = 0; i < b.idx.length; i++) {
        const k = b.idx[i] * 3;
        list.push(b.pos[k], b.pos[k + 1], b.pos[k + 2]);
      }
    }
    const bvh = new Bvh(new Float32Array(list)),
      free = (a, b, slack) => {
        const d = b.map((v, i) => v - a[i]),
          L = Math.hypot(...d),
          h = bvh.hit(
            a,
            d.map(v => v / L)
          );
        return !h || h.t > L - slack;
      };
    const boxOf = id => {
      if (id === 'stair-attic')
        return [[4.2, 3.7, 1.1], [5.8, 6.2, 2.7]];
      if (id === 'stair-main')
        return [[-1.1, 0.3, -2], [1.1, 2.4, 3.6]];
      if (id === 'steps-garden')
        return [[-2, -0.7, -14.3], [2, 0, -12.8]];
      const o = OPENINGS.find(q => q.id === id);
      if (o) {
        const [x, z] = openingCenter(o),
          y = openingFloorY(o),
          al = wallById[o.wall].axis === 'x';
        return [
          [x - (al ? o.w / 2 : 0.2), y + 0.2, z - (al ? 0.2 : o.w / 2)],
          [x + (al ? o.w / 2 : 0.2), y + o.h - 0.2, z + (al ? 0.2 : o.w / 2)],
        ];
      }
      const i = items.find(q => q.id === id);
      if (!i) return null;
      const y = floorOf(i.zone) + (i.y || 0),
        r = Math.abs(Math.sin(i.ry || 0)),
        hx = (i.w * (1 - r) + i.d * r) / 2,
        hz = (i.d * (1 - r) + i.w * r) / 2;
      return [[i.x - hx, y, i.z - hz], [i.x + hx, y + i.h, i.z + hz]];
    };
    const bad = [],
      share = [];
    for (const v of views) {
      if (!v.sees) continue;
      const B = boxOf(v.sees),
        e = eyeOf(v, floorOf);
      if (!B) {
        bad.push(`${v.id}: нет цели ${v.sees}`);
        continue;
      }
      let ok = 0,
        n = 0;
      const size = Math.hypot(...B[1].map((q, i) => q - B[0][i]));
      for (const a of [0.2, 0.5, 0.8])
        for (const b of [0.15, 0.4, 0.65, 0.9])
          for (const c of [0.2, 0.5, 0.8]) {
            n++;
            if (
              free(
                e,
                [
                  B[0][0] + (B[1][0] - B[0][0]) * a,
                  B[0][1] + (B[1][1] - B[0][1]) * b,
                  B[0][2] + (B[1][2] - B[0][2]) * c,
                ],
                size * 0.6
              )
            )
              ok++;
          }
      share.push(`${v.id} ${Math.round((ok / n) * 100)}%`);
      if (ok / n < 0.35) bad.push(`${v.id} → ${v.sees}: видно ${Math.round((ok / n) * 100)}%`);
    }
    check('Из каждой точки видна её цель', bad);
    out[out.length - 1].note = share.join(', ');
    check(
      'Каждое место памяти видно со своей точки',
      loci
        .filter(l => {
          const v = views.find(q => q.id === l.view);
          return !v || !free(eyeOf(v, floorOf), l.at, 0.02);
        })
        .map(l => `${l.id} (${l.title})`)
    );
    // 8. Чистый пол ничем не накрыт: луч сверху находит именно пол зоны
    const buried = [];
    for (const z of ZONES) {
      if (!indoor(z.id)) continue;
      const y = FLOORS[z.floor].y;
      let top = 0,
        n = 0;
      for (let i = 1; i < 8; i++)
        for (let j = 1; j < 8; j++) {
          const x = z.rect[0] + ((z.rect[2] - z.rect[0]) * i) / 8,
            zz = z.rect[1] + ((z.rect[3] - z.rect[1]) * j) / 8;
          if (!supports(x, zz).some(h => Math.abs(h - y) < 0.01)) continue;
          n++;
          const h = bvh.hit([x, y + 0.25, zz], [0, -1, 0]);
          if (h && 0.25 - h.t > 0.02) top++;
        }
      if (top > n * 0.2) buried.push(`${z.id}: ${top} из ${n}`);
    }
    check('Чистые полы ничем не накрыты', buried);
    // 9. Оболочка цела: из комнаты луч уходит наружу только через проём
    const leaks = [];
    for (const z of ZONES) {
      if (!indoor(z.id)) continue;
      const y = FLOORS[z.floor].y + 1.5,
        c = [(z.rect[0] + z.rect[2]) / 2 + 0.013, y, (z.rect[1] + z.rect[3]) / 2 + 1.017];
      if (z.id === 'foyer') c[0] = 2.3;
      if (z.id === 'attic') c[2] = 0.017;
      for (let i = 0; i < 400; i++) {
        const u = 1 - (2 * (i + 0.5)) / 400,
          a = i * 2.399963,
          s = Math.sqrt(1 - u * u),
          d = [s * Math.cos(a), u, s * Math.sin(a)],
          h = bvh.hit(c, d);
        if (h && h.t < 40) continue;
        if (z.id === 'attic' && d[2] > 0.5) continue; // слуховые окна
        const tx = d[0] > 0 ? (DIM.halfX - c[0]) / d[0] : (-DIM.halfX - c[0]) / d[0],
          tz = d[2] > 0 ? (DIM.halfZ - c[2]) / d[2] : (-DIM.halfZ - c[2]) / d[2],
          t = Math.min(tx, tz),
          p = c.map((v, k) => v + d[k] * t),
          along = tx < tz ? 'z' : 'x',
          at = along === 'z' ? p[2] : p[0];
        if (
          !OPENINGS.some(
            o =>
              wallById[o.wall].outer &&
              wallById[o.wall].axis === along &&
              Math.abs(o.at - at) < o.w / 2 + 0.25 &&
              p[1] > openingFloorY(o) + o.sill - 0.25 &&
              p[1] < openingFloorY(o) + o.sill + o.h + 0.25
          )
        ) {
          leaks.push(`${z.id}: дыра у (${p.map(v => v.toFixed(1))})`);
          break;
        }
      }
    }
    check('В оболочке нет дыр кроме проёмов', leaks);
  }
  return out;
}
function inZone(v) {
  const [x0, z0, x1, z1] = zoneById[v.zone].rect;
  return v.at[0] > x0 && v.at[0] < x1 && v.at[1] > z0 && v.at[1] < z1;
}

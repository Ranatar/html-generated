// Оболочка: стены с проёмами, полы, потолки, перекрытия, окна, двери, фасады, кровля, портик, лестница.
import { seeded } from './mesher.js';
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
  CHIMNEY,
  OPENINGS,
  wallById,
  indoor,
  SPIRAL,
  spiralAt,
  ATTIC,
} from '../core/house.js';
import { part } from './parts-moving.js';
import { baluster, balustrade, handrail, newel, stoneBalustrade, leaf, casing, panelFrame } from './parts.js';
const { halfX: HX, halfZ: HZ, wall: W, storey: S, ground: G, cornice: C, eaves: E, overhang: OV, ridge: R } = DIM;

/** Отделка комнат: пол и стены. Комнаты фазы Б меняют её в своих модулях по мере готовности. */
const FINISH = {
  foyer: ['marbleTile', 'wallHall'],
  gallery: ['cotto', 'wallGarden'],
  living: ['parquet', 'wallLiving'],
  dining: ['parquet', 'wallDining'],
  kitchen: ['floorKitchen', 'wallKitchen'],
  library: ['parquet', 'wallLibrary'],
  landing: ['boards', 'wallHall'],
  bedroom: ['bedFloor', 'wallBedroom'],
  bath: ['bathFloor', 'wallBath'],
  dressing: ['boards', 'wallDressing'],
  study: ['boards', 'wallStudy'],
};

/** Четыре стороны комнаты: лицевая грань, направление обхода и проёмы на ней. */
export function roomSides(z) {
  const [x0, z0, x1, z1] = z.rect,
    f = z.floor;
  const sides = [
    { n: [0, 1], ry: 0, axis: 'x', at: z0, from: x0, to: x1 },
    { n: [0, -1], ry: Math.PI, axis: 'x', at: z1, from: x0, to: x1 },
    { n: [1, 0], ry: Math.PI / 2, axis: 'z', at: x0, from: z0, to: z1 },
    { n: [-1, 0], ry: -Math.PI / 2, axis: 'z', at: x1, from: z0, to: z1 },
  ];
  for (const s of sides)
    s.openings = OPENINGS.filter(o => {
      const w = wallById[o.wall];
      if (w.floor !== f || w.axis !== s.axis || !o.sides.includes(z.id)) return false;
      return Math.abs(Math.abs(w.at - s.at) - w.t / 2) < 0.01 && o.at > s.from && o.at < s.to;
    });
  return sides;
}
// Локальная координата вдоль стены (как видит её человек в комнате: слева направо) → мировая точка.
export const sideOrigin = (s, y) => (s.axis === 'x' ? [0, y, s.at] : [s.at, y, 0]);
export const sideLocal = (s, a) => (s.axis === 'x' ? (s.n[1] > 0 ? a : -a) : s.n[0] > 0 ? -a : a);
/** Стена с дырами: M в локальной системе стены; from/to — локальные. */
function wallFace(M, from, to, y0, y1, holes) {
  const us = M.cuts(
      from,
      to,
      holes.flatMap(h => [h.x - h.w / 2, h.x + h.w / 2])
    ),
    vs = M.cuts(
      y0,
      y1,
      holes.flatMap(h => [h.y0, h.y1])
    );
  M.grid([0, 0, 0], [1, 0, 0], [0, 1, 0], us, vs, (u, v) =>
    holes.some(h => Math.abs(u - h.x) < h.w / 2 && v > h.y0 && v < h.y1)
  );
}
const PROFILE = {
  base: [[0, 0], [0.022, 0], [0.022, 0.13], [0.012, 0.15], [0.012, 0.165], [0, 0.175]].slice(1),
  crown: [
    [0, -0.2], [0.018, -0.2], [0.018, -0.165], [0.045, -0.14], [0.06, -0.09], [0.1, -0.055], [0.13, -0.045],
    [0.13, -0.015], [0.15, -0.015], [0.15, 0],
  ],
};

function rooms(M) {
  for (const z of ZONES) {
    if (!indoor(z.id) || z.floor === 2 || z.floor === 3) continue; // чердак и подвал строят свои модули
    const F = FLOORS[z.floor],
      [x0, z0, x1, z1] = z.rect,
      [floorMat, wallMat] = FINISH[z.id],
      upper = z.floor === 1;
    const inVoid = (x, zz) => x > VOID.x0 && x < VOID.x1 && zz > VOID.z0 && zz < VOID.z1;
    const vx = [VOID.x0 - x0, VOID.x1 - x0],
      vz = [VOID.z0 - z0, VOID.z1 - z0],
      hasVoid = z.id === 'landing' || z.id === 'foyer';
    M.in(z.id, 'shell', () => {
      // пол: сетка от угла комнаты, UV — от середины, чтобы рисунок лёг симметрично
      const us = M.cuts(0, x1 - x0, hasVoid ? vx : []),
        vs = M.cuts(0, z1 - z0, hasVoid ? vz : []),
        mx = (x1 - x0) / 2,
        mz = (z1 - z0) / 2;
      M.mat(floorMat).grid(
        [x0, F.y, z1],
        [1, 0, 0],
        [0, 0, -1],
        us,
        M.cuts(0, z1 - z0, hasVoid ? vz.map(q => z1 - z0 - q) : []),
        z.id === 'landing' ? (u, v) => inVoid(x0 + u, z1 - v) : null,
        [-mx, -mz]
      );
      const P = SPIRAL,
        st = z.id === 'study',
        H = P.hole;
      M.mat('ceiling').grid(
        [x0, F.ceiling, z0],
        [1, 0, 0],
        [0, 0, 1],
        st ? M.cuts(0, x1 - x0, [P.x - H - x0, P.x + H - x0]) : us,
        st ? M.cuts(0, z1 - z0, [P.z - H - z0, P.z + H - z0]) : vs,
        z.id === 'foyer'
          ? (u, v) => inVoid(x0 + u, z0 + v)
          : st
            ? (u, v) => Math.abs(x0 + u - P.x) < H && Math.abs(z0 + v - P.z) < H
            : null
      );
      if (st) {
        const a = [P.x - H, P.z - H, P.x + H, P.z + H],
          y0 = F.ceiling,
          y1 = 2 * S;
        M.mat('trim');
        M.quad([a[0], y0, a[1]], [a[2], y0, a[1]], [a[2], y1, a[1]], [a[0], y1, a[1]]);
        M.quad([a[2], y0, a[3]], [a[0], y0, a[3]], [a[0], y1, a[3]], [a[2], y1, a[3]]);
        M.quad([a[0], y0, a[3]], [a[0], y0, a[1]], [a[0], y1, a[1]], [a[0], y1, a[3]]);
        M.quad([a[2], y0, a[1]], [a[2], y0, a[3]], [a[2], y1, a[3]], [a[2], y1, a[1]]);
        M.molding(
          [[0, 0], [0.04, 0], [0.04, 0.05], [0, 0.07]].slice(1),
          [
            [a[0], a[1]],
            [a[2], a[1]],
            [a[2], a[3]],
            [a[0], a[3]],
          ],
          y0 - 0.02,
          true
        );
      }
      for (const s of roomSides(z)) {
        const a = sideLocal(s, s.from),
          b = sideLocal(s, s.to),
          from = Math.min(a, b),
          to = Math.max(a, b);
        const holes = s.openings.map(o => ({ o, x: sideLocal(s, o.at), w: o.w, y0: o.sill, y1: o.sill + o.h }));
        M.at(...sideOrigin(s, F.y), s.ry, () => {
          M.mat(wallMat);
          wallFace(M, from, to, 0, F.ceiling - F.y, holes);
          M.mat('trim');
          // плинтус — между дверями
          const doors = holes.filter(h => h.o.type !== 'window').sort((p, q) => p.x - q.x),
            cw = 0.12;
          let c = from;
          for (const d of [...doors, null]) {
            const e = d ? d.x - d.w / 2 - cw : to;
            if (e - c > 0.02)
              M.molding(PROFILE.base, [[c, 0], [e, 0]], 0);
            if (d) c = d.x + d.w / 2 + cw;
          }
          for (const h of holes)
            M.at(h.x, 0, 0, 0, () => {
              M.mat('trim');
              if (h.o.type === 'window') {
                casing(M, h.w, h.y1 - h.y0, h.y0);
                M.box(h.w + 0.34, 0.045, 0.16, 0, h.y0 - 0.045, 0.06);
                M.box(h.w + 0.24, 0.09, 0.03, 0, h.y0 - 0.135, 0.015);
              } else casing(M, h.w, h.y1);
            });
        });
      }
      M.mat('trim').molding(PROFILE.crown, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], F.ceiling, true);
      if (z.id === 'foyer') {
        // торец перекрытия вокруг проёма
        const y0 = S - DIM.slab,
          y1 = S,
          V = VOID;
        M.mat('trim');
        M.quad([V.x0, y0, V.z0], [V.x1, y0, V.z0], [V.x1, y1, V.z0], [V.x0, y1, V.z0]);
        M.quad([V.x1, y0, V.z1], [V.x0, y0, V.z1], [V.x0, y1, V.z1], [V.x1, y1, V.z1]);
        M.quad([V.x0, y0, V.z1], [V.x0, y0, V.z0], [V.x0, y1, V.z0], [V.x0, y1, V.z1]);
        M.quad([V.x1, y0, V.z0], [V.x1, y0, V.z1], [V.x1, y1, V.z1], [V.x1, y1, V.z0]);
        M.molding(
          [[0, 0], [0.05, 0], [0.05, 0.06], [0.03, 0.09], [0.03, 0.2], [0.05, 0.22], [0.05, 0.31], [0, 0.31]].slice(1),
          [[V.x0, V.z0], [V.x1, V.z0], [V.x1, V.z1], [V.x0, V.z1]],
          y0 - 0.01,
          true
        );
      }
    });
    if (upper) continue;
  }
}

/** Откосы, рамы, полотна. Локальная система проёма: x — вдоль стены, z — нормаль к стороне zone. */
function openings(M) {
  for (const o of OPENINGS) {
    const w = wallById[o.wall],
      y = FLOORS[w.floor].y,
      inner = o.type === 'window' ? o.sides[0] : w.outer ? o.sides.find(indoor) : o.into || o.sides[0];
    const [x0, z0, x1, z1] = zoneById[inner].rect,
      mid = w.axis === 'x' ? (z0 + z1) / 2 : (x0 + x1) / 2,
      sgn = Math.sign(mid - w.at);
    const ry = w.axis === 'x' ? (sgn > 0 ? 0 : Math.PI) : sgn > 0 ? Math.PI / 2 : -Math.PI / 2,
      t = w.t / 2,
      a = o.w / 2,
      h0 = o.sill,
      h1 = o.sill + o.h;
    const pos = w.axis === 'x' ? [o.at, y, w.at] : [w.at, y, o.at];
    M.in(inner, w.outer ? 'windows' : 'shell', () =>
      M.at(...pos, ry, () => {
        M.mat('trim');
        M.quad([-a, h0, t], [-a, h0, -t], [-a, h1, -t], [-a, h1, t]);
        M.quad([a, h0, -t], [a, h0, t], [a, h1, t], [a, h1, -t]);
        M.quad([-a, h1, t], [-a, h1, -t], [a, h1, -t], [a, h1, t]);
        M.mat(o.type === 'window' ? 'trim' : 'marble');
        M.quad([-a, h0, t], [a, h0, t], [a, h0, -t], [-a, h0, -t]);
        if (o.type === 'window') sashWindow(M, o, inner, h0, h1, -t + 0.13);
        else if (o.type === 'arch') {
          /* гладкий проём: наличник уже есть с обеих сторон */
        } else {
          const lw = o.w / o.leaves,
            lh = o.leafH || o.h,
            glazed = o.type === 'french';
          if (lh < o.h) {
            M.mat(o.main ? 'woodDark' : 'trim').box(o.w, 0.07, 0.12, 0, lh, -t + 0.12);
            sash(M, o.w, lh + 0.07, h1, -t + 0.12, true);
          }
          if (!o.main) {
            // распахнутые полотна у стены комнаты inner
            const open = glazed ? 1.62 : 2.85;
            M.mat('trim');
            const c = Math.cos(ry),
              s = Math.sin(ry),
              hinge = q => ({
                id: `${o.id}:${q < 0 ? 0 : 1}`,
                zone: inner,
                kind: 'door',
                door: o.id,
                pivot: [pos[0] + c * q * a + s * (t + 0.03), 0, pos[2] - s * q * a + c * (t + 0.03)],
                axis: [0, 1, 0],
                closed: -q * open,
              });
            if (o.leaves === 2) {
              part(M, hinge(-1), () =>
                M.at(-a, 0, t + 0.03, -open, () => leaf(M, lw - 0.004, lh - 0.01, 'trim', glazed))
              );
              part(M, hinge(1), () =>
                M.at(a, 0, t + 0.03, open + Math.PI, () => mirroredLeaf(M, lw - 0.004, lh - 0.01, glazed))
              );
            } else
              part(M, hinge(-1), () =>
                M.at(-a, 0, t + 0.03, -open, () => leaf(M, lw - 0.01, lh - 0.01, 'trim', glazed))
              );
          }
        }
      })
    );
    if (w.outer)
      M.in('facade', 'shell', () =>
        M.at(...(w.axis === 'x' ? [o.at, y, w.at - sgn * t] : [w.at - sgn * t, y, o.at]), ry + Math.PI, () => {
          M.mat('limestone');
          const cw = 0.17;
          casing(M, o.w, o.h, o.sill, false, cw);
          if (o.type === 'window') {
            M.box(o.w + 0.5, 0.1, 0.2, 0, o.sill - 0.1, 0.09);
            for (const s of [-1, 1]) M.box(0.1, 0.16, 0.12, s * (o.w / 2 + 0.1), o.sill - 0.26, 0.06);
            if (w.floor === 0) {
              M.box(o.w + 0.4, 0.12, 0.035, 0, h1 + cw + 0.03, 0.017);
              M.box(o.w + 0.62, 0.07, 0.17, 0, h1 + cw + 0.15, 0.085);
            }
          }
        })
      );
  }
}
// Правое полотно толщиной наружу от стены, как и левое.
function mirroredLeaf(M, w, h, glazed) {
  M.at(0, 0, 0.045, 0, () => leaf(M, w, h, 'trim', glazed));
}
/** Оконный переплёт в плоскости z; fan — фрамуга над дверью. */
function sash(M, w, y0, y1, z, fan = false) {
  const f = 0.055,
    h = y1 - y0;
  M.mat('trim');
  for (const s of [-1, 1]) M.box(f, h, 0.07, s * (w / 2 - f / 2), y0, z);
  M.box(w - 2 * f, f, 0.07, 0, y0, z);
  M.box(w - 2 * f, f, 0.07, 0, y1 - f, z);
  if (fan) {
    for (const x of [-w / 4, 0, w / 4]) M.box(0.028, h - 2 * f, 0.035, x, y0 + f, z);
  } else {
    M.box(0.05, h - 2 * f, 0.06, 0, y0 + f, z);
    for (const k of [1, 2, 3]) M.box(w - 2 * f, k === 2 ? 0.045 : 0.026, 0.045, 0, y0 + (h * k) / 4, z);
  }
  M.mat('pane').pane(w - 2 * f, h - 2 * f, 0.006, 0, y0 + f, z, fan ? 4 : 2, fan ? 1 : 4);
}

/** Подъёмное окно: верхняя створка стоит, нижняя — подвижная деталь и уходит вверх. */
function sashWindow(M, o, zone, y0, y1, z) {
  const f = 0.055,
    w = o.w,
    m = (y0 + y1) / 2,
    iw = w - 2 * f,
    half = (a, b, d) => {
      M.mat('trim');
      M.box(iw, 0.045, 0.04, 0, a, d);
      M.box(iw, 0.045, 0.04, 0, b - 0.045, d);
      for (const s of [-1, 1]) M.box(0.04, b - a - 0.09, 0.04, s * (iw / 2 - 0.02), a + 0.045, d, 'lrkf');
      M.box(0.028, b - a - 0.09, 0.03, 0, a + 0.045, d, 'lrkf');
      M.box(iw - 0.08, 0.026, 0.03, 0, (a + b) / 2 - 0.013, d);
      M.mat('pane').pane(iw - 0.08, b - a - 0.09, 0.006, 0, a + 0.045, d, 2, 2);
    };
  M.mat('trim');
  for (const s of [-1, 1]) M.box(f, y1 - y0, 0.11, s * (w / 2 - f / 2), y0, z);
  M.box(iw, f, 0.11, 0, y1 - f, z);
  M.box(iw, 0.03, 0.11, 0, y0, z);
  half(m - 0.022, y1 - f, z - 0.024);
  part(M, { id: 'sash:' + o.id, zone, kind: 'slide', open: m - y0 - 0.12 }, () => {
    half(y0 + 0.03, m + 0.022, z + 0.024);
    M.mat('gold').box(0.09, 0.012, 0.03, 0, y0 + 0.05, z + 0.055);
  });
}

function facades(M) {
  M.in('facade', 'shell', () => {
    const face = (id, ry, half, off) =>
      M.at(
        ...(ry === 0 ? [0, 0, off] : ry === Math.PI ? [0, 0, -off] : ry > 0 ? [off, 0, 0] : [-off, 0, 0]),
        ry,
        () => {
          const holes = OPENINGS.filter(o => o.wall === id + 0 || o.wall === id + 1).map(o => {
            const y = FLOORS[wallById[o.wall].floor].y + o.sill,
              x = ry === 0 ? o.at : ry === Math.PI ? -o.at : ry > 0 ? -o.at : o.at;
            return { x, w: o.w, y0: y, y1: y + o.h };
          });
          M.mat('stucco');
          wallFace(M, -half, half, 0, C, holes);
        }
      );
    M.tess = 0.4;
    face('front', 0, HX, HZ);
    face('back', Math.PI, HX, HZ);
    face('east', Math.PI / 2, HZ, HX);
    face('west', -Math.PI / 2, HZ, HX);
    const around = (d = 0) => [[-HX - d, HZ + d], [HX + d, HZ + d], [HX + d, -HZ - d], [-HX - d, -HZ - d]];
    // цоколь, межэтажная тяга, венчающий карниз с сухариками
    M.mat('plinth').molding(
      [[0.09, G], [0.09, -0.1], [0.05, -0.04], [0.02, 0.004], [0, 0.004]],
      around(),
      0,
      true,
      0.5
    );
    M.mat('limestone').molding(
      [[0, 3.3], [0.05, 3.3], [0.05, 3.4], [0.09, 3.43], [0.09, 3.5], [0, 3.55]],
      breakPath(),
      0,
      false,
      0.6
    );
    M.molding(
      [
        [0, 6.72], [0.05, 6.72], [0.05, 6.86], [0.09, 6.9], [0.09, 7.12], [0.26, 7.14], [0.26, 7.2], [0.46, 7.24],
        [0.46, 7.38], [0.55, 7.5], [0.55, E],
      ],
      around(),
      0,
      true,
      0.6
    );
    const t0 = M.tess;
    M.tess = 1;
    for (const [ry, half, off] of [[0, HX, HZ], [Math.PI, HX, HZ], [Math.PI / 2, HZ, HX], [-Math.PI / 2, HZ, HX]])
      M.at(
        ...(ry === 0 ? [0, 0, off] : ry === Math.PI ? [0, 0, -off] : ry > 0 ? [off, 0, 0] : [-off, 0, 0]),
        ry,
        () => {
          const n = Math.floor((2 * half) / 0.3);
          for (let i = 0; i <= n; i++) {
            const x = -half + (2 * half * i) / n;
            if (ry === 0 && Math.abs(x) < 4.4) continue;
            M.box(0.15, 0.12, 0.13, x, 7.0, 0.15, 'lrbf');
          }
          // рустованные углы
          for (const s of [-1, 1])
            for (let k = 0; k * 0.42 < 6.6; k++) {
              const wd = k % 2 ? 0.42 : 0.66;
              if (k * 0.42 + 0.39 > 3.28 && k * 0.42 < 3.56) continue;
              M.box(wd, 0.39, 0.045, s * (half - wd / 2 + 0.022), k * 0.42 + 0.02, 0.022);
            }
        }
      );
    M.tess = t0;
  });
}
// Межэтажная тяга прерывается на портике, где её пересекают колонны и пилястры.
function breakPath() {
  return [[4.35, HZ], [HX, HZ], [HX, -HZ], [-HX, -HZ], [-HX, HZ], [-4.35, HZ]];
}

export const roofY = (x, z) => {
  const k = (R - E) / (HZ + OV),
    dx = HX + OV - Math.abs(x),
    dz = HZ + OV - Math.abs(z);
  return E + k * Math.min(dx, dz);
};
function roof(M) {
  M.in('roof', 'roof', () => {
    const X = HX + OV,
      Z = HZ + OV,
      rx = X - Z,
      k = (R - E) / Z,
      st = 0.9;
    // передний скат — с вырезами под слуховыми окнами: сквозь них на чердак идёт свет
    const slope = (l0, r0, z0, l1, r1, z1) => {
      const b = M.batch(),
        nu = Math.max(1, Math.ceil(Math.max(r0 - l0, r1 - l1) / st)),
        nv = Math.max(1, Math.ceil(((z0 - z1) * 1.07) / st)),
        n = [0, 1 / Math.hypot(1, k), k / Math.hypot(1, k)],
        id = b.pos.length / 3;
      for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) {
          const t = j / nv,
            s = i / nu,
            z = z0 + (z1 - z0) * t,
            x = (l0 + (l1 - l0) * t) * (1 - s) + (r0 + (r1 - r0) * t) * s;
          M.v(b, [x, E + k * (Z - z), z], n, x + X, (Z - z) * Math.hypot(1, k));
        }
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
          const q = id + j * (nu + 1) + i;
          b.idx.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1);
        }
    };
    M.mat('roof');
    {
      const h = z => rx + z,
        za = 7.45,
        zb = 5.3,
        d = 0.62;
      slope(-X, X, Z, -h(za), h(za), za);
      slope(-h(zb), h(zb), zb, -rx, rx, 0);
      slope(-h(za), -5.9 - d, za, -h(zb), -5.9 - d, zb);
      slope(-5.9 + d, 5.9 - d, za, -5.9 + d, 5.9 - d, zb);
      slope(5.9 + d, h(za), za, 5.9 + d, h(zb), zb);
    }
    M.quad([X, E, -Z], [-X, E, -Z], [-rx, R, 0], [rx, R, 0], st);
    M.quad([X, E, Z], [X, E, -Z], [rx, R, 0], [rx, R, 0.0001], st);
    M.quad([-X, E, -Z], [-X, E, Z], [-rx, R, 0.0001], [-rx, R, 0], st);
    M.tube([[-rx, R + 0.03, 0], [0, R + 0.03, 0], [rx, R + 0.03, 0]], 0.11, 8);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        M.tube(
          [
            [a * X, E + 0.03, b * Z],
            [(a * (X + rx)) / 2, (E + R) / 2 + 0.03, (b * Z) / 2],
            [a * rx, R + 0.03, 0],
          ],
          0.1,
          8
        );
    M.mat('iron'); // желоб
    M.molding(
      [[-0.02, -0.02], [0.09, -0.02], [0.12, 0.05], [0.12, 0.08]],
      [[-X, Z], [X, Z], [X, -Z], [-X, -Z]],
      E - 0.02, true, 2
    );
    // сосульки по желобу: видны только зимой (слой ice)
    M.in('roof', 'ice', () => {
      M.mat('ice');
      const rnd = seeded(77),
        edge = (a, b) => {
          const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
          for (let t = 0.2; t < L - 0.2; t += 0.12 + rnd() * 0.3) {
            if (rnd() < 0.3) continue;
            const f = t / L,
              x = a[0] + (b[0] - a[0]) * f,
              z = a[1] + (b[1] - a[1]) * f,
              n = [
                Math.sign(x) * (Math.abs(Math.abs(x) - X) < 0.01 ? 1 : 0),
                Math.sign(z) * (Math.abs(Math.abs(z) - Z) < 0.01 ? 1 : 0),
              ],
              h = 0.08 + rnd() ** 2 * 0.62,
              r = 0.018 + rnd() * 0.025;
            M.lathe(
              [[0, -h], [r * 0.25, -h * 0.75], [r * 0.7, -h * 0.35], [r, -0.01], [0, 0]],
              7,
              x + n[0] * 0.1,
              E - 0.05,
              z + n[1] * 0.1
            );
          }
        };
      edge([-X, Z], [X, Z]);
      edge([X, Z], [X, -Z]);
      edge([X, -Z], [-X, -Z]);
      edge([-X, -Z], [-X, Z]);
    });
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        M.tube(
          [
            [a * (HX - 0.85), E - 0.03, b * (Z + 0.02)],
            [a * (HX - 0.85), 6.6, b * (HZ + 0.09)],
            [a * (HX - 0.85), 3.4, b * (HZ + 0.13)],
            [a * (HX - 0.85), G + 0.1, b * (HZ + 0.14)],
          ],
          0.05,
          8
        );
    // слуховые окна по осям фасадных окон
    for (const s of [-1, 1])
      M.at(s * 5.9, 0, 7.5, 0, () => {
        const w = 0.72,
          y0 = roofY(0, 7.5) - 0.15,
          y1 = 9.42,
          ap = 9.82,
          zb = y => 9.925 - (y - E) / k - 7.5;
        M.mat('stucco');
        for (const q of [-1, 1]) {
          const A = [q * w, y0, 0],
            B = [q * w, y1, 0],
            D = [q * w, y1, zb(y1) - 0.1],
            F = [q * w, y0, Math.min(-0.02, zb(y0) - 0.1)];
          q > 0 ? M.quad(A, F, D, B) : M.quad(F, A, B, D);
        }
        M.mat('limestone').box(2 * w, 0.32, 0.06, 0, y0, -0.03, 'f');
        M.box(0.24, 0.72, 0.08, -w + 0.12, y0 + 0.32, -0.02);
        M.box(0.24, 0.72, 0.08, w - 0.12, y0 + 0.32, -0.02);
        M.box(2 * w, y1 - y0 - 1.04, 0.08, 0, y0 + 1.04, -0.02);
        M.tri([-w - 0.06, y1, 0.02], [w + 0.06, y1, 0.02], [0, ap, 0.02]);
        M.box(2 * w + 0.36, 0.06, 0.2, 0, y1 - 0.05, 0.03);
        M.at(0, 0, -0.03, 0, () => sash(M, 2 * w - 0.48, y0 + 0.32, y0 + 1.04, 0, true));
        M.mat('roof');
        const e = w + 0.2,
          ye = y1 - 0.06;
        M.quad([e, ye, 0.18], [e, ye, zb(ye) - 0.15], [0, ap + 0.05, zb(ap) - 0.15], [0, ap + 0.05, 0.18]);
        M.quad([-e, ye, zb(ye) - 0.15], [-e, ye, 0.18], [0, ap + 0.05, 0.18], [0, ap + 0.05, zb(ap) - 0.15]);
        M.mat('limestone');
        M.quad([-e, ye - 0.08, 0.18], [0, ap - 0.04, 0.18], [0, ap + 0.05, 0.18], [-e, ye, 0.18]);
        M.quad([0, ap - 0.04, 0.18], [e, ye - 0.08, 0.18], [e, ye, 0.18], [0, ap + 0.05, 0.18]);
      });
    // труба — над камином гостиной
    const c = CHIMNEY,
      yb = 7.4;
    M.mat('brick').box(c.d, c.top - yb - 0.4, c.w, c.x, yb, c.z, 'lrkf');
    M.mat('limestone').box(c.d + 0.16, 0.12, c.w + 0.16, c.x, c.top - 1.0, c.z);
    M.box(c.d + 0.12, 0.1, c.w + 0.12, c.x, c.top - 0.5, c.z);
    M.box(c.d + 0.26, 0.14, c.w + 0.26, c.x, c.top - 0.4, c.z);
    M.mat('brick');
    for (const q of [-0.4, 0.4])
      M.lathe(
        [[0.17, 0], [0.13, 0.32], [0.17, 0.36], [0.17, 0.42], [0.12, 0.42], [0.1, 0.05], [0, 0.05]],
        14, c.x, c.top - 0.26, c.z + q
      );
  });
}

function portico(M) {
  M.in('portico', 'shell', () => {
    M.tess = 0.4;
    const P = PLATFORMS[0],
      cz = COLUMNS.z,
      H = COLUMNS.height,
      hw = 4.25,
      zf = cz + 0.45;
    M.mat('paving').grid([P.x0, 0, P.z1], [1, 0, 0], [0, 0, -1], M.cuts(0, P.x1 - P.x0), M.cuts(0, P.z1 - P.z0));
    M.mat('plinth');
    M.quad([P.x0, G, P.z1], [P.x1, G, P.z1], [P.x1, 0, P.z1], [P.x0, 0, P.z1]);
    M.quad([P.x1, G, P.z1], [P.x1, G, P.z0], [P.x1, 0, P.z0], [P.x1, 0, P.z1]);
    M.quad([P.x0, G, P.z0], [P.x0, G, P.z1], [P.x0, 0, P.z1], [P.x0, 0, P.z0]);
    outerSteps(M, STEPS[0]);
    for (const s of [-1, 1]) {
      M.mat('limestone').box(0.9, 0.7, 1.9, s * 4.12, G, 13.3);
      M.box(1.0, 0.1, 2.0, s * 4.12, G + 0.7, 13.3);
    }
    // колонны с базой, энтазисом и капителью
    M.mat('limestone');
    for (const x of COLUMNS.xs)
      M.at(x, 0, cz, 0, () => {
        const r = COLUMNS.r;
        M.box(r * 2.7, 0.13, r * 2.7);
        const p = [
          [r * 1.3, 0.13], [r * 1.36, 0.18], [r * 1.3, 0.25], [r * 1.12, 0.28], [r * 1.1, 0.33], [r * 1.2, 0.37],
          [r * 1.1, 0.41], [r, 0.45],
        ];
        for (let i = 1; i <= 12; i++) {
          const t = i / 12;
          p.push([r * (1 - 0.16 * t ** 1.8), 0.45 + (H - 0.95) * t]);
        }
        p.push(
          [r * 0.9, H - 0.47],
          [r * 0.9, H - 0.42],
          [r * 0.84, H - 0.4],
          [r * 0.84, H - 0.28],
          [r * 1.0, H - 0.2],
          [r * 1.12, H - 0.14]
        );
        M.lathe(p, 28);
        M.box(r * 2.5, 0.14, r * 2.5, 0, H - 0.14, 0);
      });
    for (const x of [-3.7, 3.7])
      M.at(x, 0, HZ, 0, () => {
        M.box(0.66, 0.3, 0.14, 0, 0, 0.07);
        M.box(0.56, H - 0.55, 0.1, 0, 0.3, 0.05);
        M.box(0.7, 0.25, 0.16, 0, H - 0.25, 0.08);
      });
    // антаблемент, кессонированный потолок
    const y0 = H,
      prof = [
        [0, y0], [0, y0 + 0.3], [0.05, y0 + 0.32], [0.05, y0 + 0.4], [0.02, y0 + 0.42], [0.02, y0 + 0.68],
        [0.1, y0 + 0.72], [0.28, y0 + 0.78], [0.28, y0 + 0.92], [0.36, y0 + 1.0], [0.36, E],
      ];
    M.molding(prof, [[-hw, HZ], [-hw, zf], [hw, zf], [hw, HZ]], 0, false, 0.5);
    M.mat('trim');
    const cu = M.cuts(0, 2 * hw),
      cv = M.cuts(0, zf - HZ);
    M.grid([-hw, y0 + 0.12, HZ], [1, 0, 0], [0, 0, 1], cu, cv);
    M.box(2 * hw, 0.12, 0.8, 0, y0, zf - 0.4, 'bkf');
    for (const x of COLUMNS.xs) M.box(0.5, 0.12, zf - HZ - 0.8, x, y0, HZ + (zf - HZ - 0.8) / 2, 'lrb');
    // фронтон: тимпан в глубине, наклонные карнизы и двускатная кровля до врезки в вальму
    const e = hw + 0.36,
      zr = zf + 0.36,
      ap = E + 1.62,
      k = (R - E) / (HZ + OV),
      zEnd = HZ + OV - (ap - E) / k,
      tz = zf + 0.03;
    M.mat('stucco').tri([-hw, E, tz], [hw, E, tz], [0, E + 1.5, tz]);
    M.mat('limestone');
    const sl = Math.atan2(ap - E, e),
      len = Math.hypot(e, ap - E);
    for (const s of [-1, 1])
      M.at(s * e, E, zf, 0, () =>
        M.tilt(2, s > 0 ? Math.PI - sl : sl, () => M.box(len, 0.24, 0.36, len / 2, s > 0 ? 0 : -0.24, 0.18))
      );
    M.box(2 * e, 0.05, 0.4, 0, E - 0.05, zf + 0.18, 't');
    M.at(0, E + 0.72, tz, 0, () => {
      M.tilt(0, Math.PI / 2, () =>
        M.lathe(
          [[0, 0.05], [0.3, 0.05], [0.34, 0.09], [0.42, 0.09], [0.46, 0.04], [0.46, 0]].reverse(),
          28
        )
      );
    });
    M.mat('roof');
    M.quad([e, E, zr], [e, E, HZ + OV - 0.05], [0, ap, zEnd - 0.05], [0, ap, zr], 0.8);
    M.quad([-e, E, HZ + OV - 0.05], [-e, E, zr], [0, ap, zr], [0, ap, zEnd - 0.05], 0.8);
    M.tess = 0.28;
  });
}
function outerSteps(M, s) {
  const rise = (s.yTop - G) / s.risers;
  M.mat('limestone');
  for (let i = 0; i < s.risers - 1; i++) {
    const y = s.yTop - (i + 1) * rise,
      z = s.zTop + s.dir * (i + 0.5) * s.tread;
    M.box(s.x1 - s.x0, y - G, s.tread, (s.x0 + s.x1) / 2, G, z, s.dir > 0 ? 'lrtf' : 'lrtk', 0.5);
    M.box(s.x1 - s.x0 + 0.04, 0.04, s.tread + 0.03, (s.x0 + s.x1) / 2, y - 0.005, z + s.dir * 0.015, 'lrtfk', 0.5);
  }
}

function stair(M) {
  M.in('foyer', 'stair', () => {
    const s = STAIR,
      hw = s.halfWidth,
      tops = []; // [z переднего края, z заднего, y верха]
    for (let i = 0; i < 10; i++) tops.push([s.startZ - i * s.tread, s.startZ - (i + 1) * s.tread, (i + 1) * s.rise]);
    tops.push([s.landingFrom, s.landingTo, 11 * s.rise]);
    for (let i = 0; i < 10; i++)
      tops.push([s.landingTo - i * s.tread, s.landingTo - (i + 1) * s.tread, (12 + i) * s.rise]);
    let prev = 0;
    for (const [zf, zb, y] of tops) {
      M.mat('trim').quad([-hw, prev, zf], [hw, prev, zf], [hw, y - 0.04, zf], [-hw, y - 0.04, zf]);
      M.mat('wood').box(2 * hw + 0.05, 0.04, zf - zb + 0.03, 0, y - 0.04, (zf + zb) / 2 + 0.015);
      M.mat('runner');
      const b = 0.72;
      runnerQuad(M, b, [prev + 0.003, zf + 0.012], [y - 0.045, zf + 0.012]);
      runnerQuad(M, b, [y - 0.045, zf + 0.045], [y + 0.008, zf + 0.045]);
      runnerQuad(M, b, [y + 0.008, zf + 0.045], [y + 0.008, zb]);
      M.mat('trim');
      M.quad([-hw, 0, zb], [-hw, 0, zf], [-hw, y - 0.04, zf], [-hw, y - 0.04, zb]);
      M.quad([hw, 0, zf], [hw, 0, zb], [hw, y - 0.04, zb], [hw, y - 0.04, zf]);
      prev = y;
    }
    M.mat('trim').quad([-hw, prev, s.endZ], [hw, prev, s.endZ], [hw, S, s.endZ], [-hw, S, s.endZ]);
    M.mat('runner');
    runnerQuad(M, 0.72, [prev, s.endZ + 0.012], [S + 0.008, s.endZ + 0.012]);
    M.mat('trim').quad([hw, 0, s.endZ], [-hw, 0, s.endZ], [-hw, S - DIM.slab, s.endZ], [hw, S - DIM.slab, s.endZ]);
    // филёнки на боковинах
    for (const q of [-1, 1])
      M.at(q * hw, 0, 0, (q * Math.PI) / 2, () => {
        for (const [a, b, h] of [[-0.5, 0.5, 1.5], [0.8, 1.8, 1.9], [2.0, 3.3, 2.5]])
          panelFrame(M, q > 0 ? a : -b, 0.3, q > 0 ? b : -a, h, 0.002, 0.05);
      });
    // балясины, поручни, тумбы
    const H = 0.92;
    for (const q of [-1, 1]) {
      const x = q * (hw - 0.07),
        line = [];
      for (const [i, [zf, zb, y]] of tops.entries()) {
        const n = i === 10 ? 8 : 2;
        for (let k = 0; k < n; k++) {
          if (i === 0 && k === 0) continue;
          const z = zf + ((zb - zf) * (k + 0.5)) / n,
            slope = i === 10 ? 0 : ((k + 0.5) / n) * s.rise;
          M.mat('trim').at(x, y, z, 0, () => baluster(M, H + slope));
        }
      }
      const r1 = 11 * s.rise;
      line.push(
        [x, s.rise + H, s.startZ - 0.02],
        [x, (s.rise + r1) / 2 + H, (s.startZ + s.landingFrom) / 2],
        [x, r1 + H, s.landingFrom],
        [x, r1 + H, 0],
        [x, r1 + H, s.landingTo],
        [x, (r1 + S) / 2 + H, (s.landingTo + s.endZ) / 2],
        [x, S + H, s.endZ]
      );
      handrail(M, line);
      newel(M, x, 0, s.startZ + 0.03, 1.2);
      newel(M, x, S, s.endZ - 0.06, 1.06);
    }
  });
  M.in('landing', 'stair', () => {
    const V = VOID,
      y = S,
      o = 0.07;
    balustrade(M, [V.x0 - o, V.z0 - o], [V.x0 - o, V.z1 + o], y);
    balustrade(M, [V.x1 + o, V.z0 - o], [V.x1 + o, V.z1 + o], y);
    balustrade(M, [V.x0 - o, V.z1 + o], [V.x1 + o, V.z1 + o], y);
    for (const q of [-1, 1]) {
      balustrade(M, [q * (V.x1 + o), V.z0 - o], [q * 1.2, V.z0 - o], y);
      newel(M, q * (V.x1 + o), y, V.z1 + o, 1.06);
      newel(M, q * (V.x1 + o), y, V.z0 - o, 1.06);
      newel(M, q * (V.x1 + o), y, 1.65, 1.06, false);
    }
  });
}
function runnerQuad(M, b, [y0, z0], [y1, z1]) {
  M.quad([-b, y0, z0], [b, y0, z0], [b, y1, z1], [-b, y1, z1]);
}

/** Винтовая лестница: столб, клиновидные ступени, решётка и поручень по спирали. */
function spiral(M) {
  const s = SPIRAL,
    rise = (s.y1 - s.y0) / s.risers,
    A = u => ((s.from - u) * Math.PI) / 180,
    P = (r, u, y) => [s.x + Math.cos(A(u)) * r, y, s.z + Math.sin(A(u)) * r];
  M.in('study', 'stair', () => {
    M.mat('iron').cyl(0.05, 0.05, s.y1 - s.y0 + 0.98, 12, s.x, s.y0, s.z);
    M.mat('gold').ball(0.075, 14, s.x, s.y1 + 1.04, s.z);
    M.mat('iron').cyl(0.16, 0.16, 0.02, 18, s.x, s.y0, s.z);
    const du = s.turn / s.risers;
    for (let i = 0; i < s.risers - 1; i++) {
      const y = s.y0 + (i + 1) * rise,
        u0 = i * du - 1.5,
        u1 = (i + 1) * du,
        n = 3,
        U = Array.from({ length: n + 1 }, (_, k) => u0 + ((u1 - u0) * k) / n);
      M.mat('oak');
      for (let k = 0; k < n; k++) {
        M.quad(P(0.05, U[k], y), P(s.r, U[k], y), P(s.r, U[k + 1], y), P(0.05, U[k + 1], y));
        M.quad(
          P(0.05, U[k + 1], y - 0.045),
          P(s.r, U[k + 1], y - 0.045),
          P(s.r, U[k], y - 0.045),
          P(0.05, U[k], y - 0.045)
        );
        M.quad(P(s.r, U[k], y - 0.045), P(s.r, U[k + 1], y - 0.045), P(s.r, U[k + 1], y), P(s.r, U[k], y));
      }
      M.quad(P(0.05, u0, y - 0.045), P(s.r, u0, y - 0.045), P(s.r, u0, y), P(0.05, u0, y));
      M.quad(P(s.r, u1, y - 0.045), P(0.05, u1, y - 0.045), P(0.05, u1, y), P(s.r, u1, y));
      M.mat('iron');
      for (const q of [0.25, 0.75]) {
        const u = i * du + du * q,
          b = P(s.r - 0.045, u, 0),
          top = s.y0 + (u / du) * rise + 0.95;
        M.tube(
          [
            [b[0], y, b[2]],
            [b[0], (y + top) / 2, b[2]],
            [b[0], top, b[2]],
          ],
          0.009,
          5
        );
        if (q === 0.25) M.ball(0.02, 7, b[0], y + 0.42, b[2]);
      }
    }
    const rail = [];
    for (let u = du * 0.25; u <= s.turn; u += 7) rail.push(P(s.r - 0.045, u, s.y0 + (u / du) * rise + 0.95));
    M.mat('woodDark').tube(rail, 0.026, 8);
    // верхняя площадка — треугольник до края люка
    const c = [s.x, s.y1, s.z],
      a = [s.x - s.hole, s.y1, s.z],
      b = [s.x - s.hole, s.y1, s.z + s.hole],
      dn = p => [p[0], p[1] - 0.05, p[2]];
    M.mat('boards').tri(c, a, b);
    M.tri(dn(c), dn(b), dn(a));
    M.quad(dn(c), dn(b), b, c);
    M.quad(dn(a), dn(c), c, a);
  });
}
/** Чердак под вальмой: дощатый пол, колена стен, стропила, ниши слуховых окон. */
function attic(M) {
  const A = ATTIC,
    y = 2 * S,
    H = SPIRAL.hole,
    top = (x, z) => roofY(x, z) - 0.17,
    rx = HX - HZ,
    X = A.x,
    Z = A.z,
    zc = X - rx,
    P = (x, z) => [x, top(x, z), z];
  M.in('attic', 'shell', () => {
    const hole = (x, z) => Math.abs(x - SPIRAL.x) < H && Math.abs(z - SPIRAL.z) < H;
    M.mat('boards').grid(
      [-X, y, Z],
      [1, 0, 0],
      [0, 0, -1],
      M.cuts(0, 2 * X, [SPIRAL.x - H + X, SPIRAL.x + H + X]),
      M.cuts(0, 2 * Z, [Z - SPIRAL.z - H, Z - SPIRAL.z + H]),
      (u, v) => hole(u - X, Z - v)
    );
    // стены до ската
    const wallUp = (x0, z0, x1, z1) => {
      const L = Math.hypot(x1 - x0, z1 - z0);
      M.surface(
        (s, t) => {
          const x = x0 + (x1 - x0) * s,
            z = z0 + (z1 - z0) * s;
          return [x, y + (top(x, z) - y) * t, z];
        },
        Math.max(1, Math.round(L / 0.35)),
        6,
        L,
        2
      );
    };
    M.mat('plaster');
    wallUp(-X, -Z, X, -Z);
    wallUp(X, -Z, X, Z);
    wallUp(-X, Z, -X, -Z);
    const N = [[X, 6.5], [5.3, -5.3], [-6.5, -X]];
    for (const [a, b] of N) wallUp(a, Z, b, Z);
    // скаты изнутри
    M.mat('ceiling');
    const q = (a, b, c, d) => M.quad(P(...a), P(...b), P(...c), P(...d), 0.5);
    q([-X, zc], [X, zc], [X, Z], [-X, Z]);
    q([-rx, 0], [rx, 0], [X, zc], [-X, zc]);
    q([X, -zc], [-X, -zc], [-X, -Z], [X, -Z]);
    q([rx, 0], [-rx, 0], [-X, -zc], [X, -zc]);
    for (const s of [-1, 1]) {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const z0 = -zc + (2 * zc * i) / n,
          z1 = -zc + (2 * zc * (i + 1)) / n,
          in0 = [s * (rx + Math.abs(z0)), z0],
          in1 = [s * (rx + Math.abs(z1)), z1],
          o0 = [s * X, z0],
          o1 = [s * X, z1];
        const poly = [in0, o0, o1, in1].filter(
          (p, k, L) => k === 0 || Math.hypot(p[0] - L[k - 1][0], p[1] - L[k - 1][1]) > 1e-4
        );
        const t =
          poly.length === 3
            ? (a, b, c) =>
                M.surface(
                  (u, v) => {
                    const p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u],
                      q = [p[0] + (c[0] - p[0]) * v, p[1] + (c[1] - p[1]) * v];
                    return P(...q);
                  },
                  6,
                  6
                )
            : (a, b, c, d) => M.quad(P(...a), P(...b), P(...c), P(...d), 0.5);
        t(...(s > 0 ? poly : poly.slice().reverse()));
      }
    }
    // ниши
    for (const n of A.niches) {
      const w = A.nicheHalf,
        z1 = A.nicheZ,
        y1 = 9.3,
        ap = 9.74,
        x0 = n - w,
        x1 = n + w,
        yk = top(n, Z);
      M.mat('boards').quad([x0, y, z1], [x1, y, z1], [x1, y, Z], [x0, y, Z]);
      M.mat('plaster');
      M.quad([x0, y, z1], [x0, y, Z], [x0, y1, Z], [x0, y1, z1]);
      M.quad([x1, y, Z], [x1, y, z1], [x1, y1, z1], [x1, y1, Z]);
      const f = (a, b, c, d) => M.quad([x1 - a, c, z1], [x1 - b, c, z1], [x1 - b, d, z1], [x1 - a, d, z1]);
      f(0, 2 * w, y, 8.665);
      f(0, w - 0.48, 8.665, 9.385);
      f(w + 0.48, 2 * w, 8.665, 9.385);
      M.tri([x1, y1, z1], [x0, y1, z1], [n, ap, z1]);
      M.quad([x0, yk, Z], [x1, yk, Z], [x1, y1, Z], [x0, y1, Z]);
      M.tri([x0, y1, Z], [x1, y1, Z], [n, ap, Z]);
      M.mat('ceiling');
      M.quad([x0, y1, z1], [x0, y1, Z], [n, ap, Z], [n, ap, z1]);
      M.quad([x1, y1, Z], [x1, y1, z1], [n, ap, z1], [n, ap, Z]);
      M.mat('oak').box(2 * w, 0.045, 0.2, n, 8.62, z1 - 0.09);
      for (const s of [-1, 1]) M.box(0.14, yk - y, 0.16, n + s * (w + 0.05), y, Z - 0.02);
    }
    // стропила, коньковый брус, затяжки
    M.mat('oak');
    const bar = (a, b, w = 0.1, h = 0.14) => {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        L = Math.hypot(...d),
        yaw = Math.atan2(-d[2], d[0]),
        pitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
      M.at(...a, yaw, () => M.tilt(2, pitch, () => M.box(L, h, w, L / 2, -h, 0, 'lrbkf', 0.6)));
    };
    bar(P(-rx, 0), P(rx, 0), 0.16, 0.22);
    for (const a of [-1, 1]) for (const b of [-1, 1]) bar(P(a * X, b * zc), P(a * rx, 0), 0.13, 0.18);
    for (let i = -3; i <= 3; i++) {
      const x = i * 1.04;
      for (const b of [-1, 1]) bar(P(x, b * Z), P(x, 0));
      if (i % 3 === 0) bar([x, 10.15, -3.1], [x, 10.15, 3.1], 0.12, 0.16);
    }
    for (const x of [4.6, 5.9, 7.1])
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          if (b > 0 && x === 5.9) continue;
          bar(P(a * x, b * Z), P(a * x, b * (x - rx)));
        }
    for (const z of [-2.6, -1.3, 0, 1.3, 2.6]) for (const a of [-1, 1]) bar(P(a * X, z), P(a * (rx + Math.abs(z)), z));
    M.mat('trim').molding(PROFILE.base, [[-X, -Z], [X, -Z], [X, Z], [6.62, Z]], y);
    M.molding(PROFILE.base, [[5.18, Z], [-5.18, Z]], y);
    M.molding(PROFILE.base, [[-6.62, Z], [-X, Z], [-X, -Z]], y);
    const h = H + 0.03,
      sx = SPIRAL.x,
      sz = SPIRAL.z,
      c = [[sx - h, sz], [sx - h, sz - h], [sx + h, sz - h], [sx + h, sz + h], [sx - h, sz + h]];
    for (let i = 0; i < 4; i++) balustrade(M, c[i], c[i + 1], y, 0.9, 0.16);
    for (const p of c) newel(M, p[0], y, p[1], 1.02, p === c[0] || p === c[4]);
  });
  // черновой пол за коленами стен: виден только на плане чердака
  M.in('attic', 'loft', () => {
    const y0 = y - 0.01,
      t = M.tess;
    M.tess = 3;
    M.mat('stucco');
    for (const [a, b, c, d] of [
      [-HX, -HZ, HX, -Z - 0.12], [-HX, Z + 0.12, HX, HZ], [-HX, -Z - 0.12, -X - 0.12, Z + 0.12],
      [X + 0.12, -Z - 0.12, HX, Z + 0.12],
    ])
      M.grid([a, y0, d], [1, 0, 0], [0, 0, -1], M.cuts(0, c - a), M.cuts(0, d - b));
    M.tess = t;
  });
}
/** Балконы второго этажа: плита на консолях и кованая решётка. */
function balconies(M) {
  for (const [zone, ry] of [
    ['balcony-front', 0],
    ['balcony-garden', Math.PI],
  ])
    M.in(zone, 'shell', () =>
      M.at(0, 0, ry ? -HZ : HZ, ry, () => {
        const D = 1.5,
          W2 = 2.3;
        M.mat('paving').box(2 * W2, 0.001, D, 0, S - 0.001, D / 2, 't');
        M.mat('limestone').box(2 * W2, 0.1, D, 0, S - 0.101, D / 2, 'lrbf');
        M.molding(
          [[0, 0], [0.05, 0], [0.05, 0.03], [0.02, 0.05], [0, 0.07]].slice(1),
          [[-W2, 0], [-W2, D], [W2, D], [W2, 0]],
          S - 0.08
        );
        for (const x of [-1.42, 1.42])
          M.surface(
            (a, t) => {
              const q = 1.15 * (1 - t),
                h = 0.1 + 0.46 * Math.max(0, 1 - q / 1.15) ** 1.5;
              return [x + (0.5 - a) * 0.2, S - 0.1 - h, q];
            },
            2,
            10
          );
        for (const x of [-1.42, 1.42])
          for (const s of [-1, 1])
            for (let i = 0; i < 8; i++) {
              const f = i => {
                  const q = (1.15 * i) / 8;
                  return [q, S - 0.1 - (0.1 + 0.46 * (1 - q / 1.15) ** 1.5)];
                },
                [a, ya] = f(i),
                [b, yb] = f(i + 1),
                X = x + s * 0.1;
              s > 0
                ? M.quad([X, ya, a], [X, S - 0.1, a], [X, S - 0.1, b], [X, yb, b], 1)
                : M.quad([X, ya, a], [X, yb, b], [X, S - 0.1, b], [X, S - 0.1, a], 1);
            }
        for (const x of [-2.1, 2.1]) M.box(0.16, 0.14, 1.3, x, S - 0.24, 0.65, 'lrbf');
        // решётка: стойки, завитки, поручень
        const y0 = S,
          h = 0.98,
          path = [[-2.25, 0.02], [-2.25, 1.42], [2.25, 1.42], [2.25, 0.02]];
        M.mat('iron');
        for (const yy of [0.09, 0.8])
          for (let i = 0; i < 3; i++)
            M.tube(
              [path[i], [(path[i][0] + path[i + 1][0]) / 2, (path[i][1] + path[i + 1][1]) / 2], path[i + 1]].map(p => [
                p[0],
                y0 + yy,
                p[1],
              ]),
              0.011,
              5
            );
        for (let i = 0; i < 3; i++) {
          const [a, b] = [path[i], path[i + 1]],
            L = Math.hypot(b[0] - a[0], b[1] - a[1]),
            n = Math.round(L / 0.125);
          for (let k = 0; k < n; k++) {
            const t = k / n,
              x = a[0] + (b[0] - a[0]) * t,
              z = a[1] + (b[1] - a[1]) * t;
            M.box(k % 4 ? 0.012 : 0.022, h, k % 4 ? 0.012 : 0.022, x, y0, z, 'lrkf', 1);
            if (k % 4 === 2) {
              const g = 2 * Math.PI,
                w = 0.05,
                dx = (b[0] - a[0]) / L,
                dz = (b[1] - a[1]) / L;
              M.tube(
                Array.from({ length: 11 }, (_, j) => [
                  x + dx * w * Math.cos((j / 10) * g),
                  y0 + 0.45 + w * 1.5 * Math.sin((j / 10) * g),
                  z + dz * w * Math.cos((j / 10) * g),
                ]),
                0.006,
                4
              );
            }
          }
        }
        M.mat('woodDark');
        for (let i = 0; i < 3; i++)
          M.tube(
            [path[i], [(path[i][0] + path[i + 1][0]) / 2, (path[i][1] + path[i + 1][1]) / 2], path[i + 1]].map(p => [
              p[0],
              y0 + h,
              p[1],
            ]),
            0.026,
            8
          );
      })
    );
}

function terrace(M) {
  M.in('terrace', 'shell', () => {
    M.tess = 0.5;
    const P = PLATFORMS[1];
    M.mat('paving').grid([P.x0, 0, P.z1], [1, 0, 0], [0, 0, -1], M.cuts(0, P.x1 - P.x0), M.cuts(0, P.z1 - P.z0));
    M.mat('plinth');
    M.quad([P.x1, G, P.z0], [P.x0, G, P.z0], [P.x0, 0, P.z0], [P.x1, 0, P.z0]);
    M.quad([P.x1, G, P.z1], [P.x1, G, P.z0], [P.x1, 0, P.z0], [P.x1, 0, P.z1]);
    M.quad([P.x0, G, P.z0], [P.x0, G, P.z1], [P.x0, 0, P.z1], [P.x0, 0, P.z0]);
    outerSteps(M, STEPS[1]);
    const z = P.z0 + 0.2;
    stoneBalustrade(M, [-8.8, z], [-2.4, z], 0);
    stoneBalustrade(M, [2.4, z], [8.8, z], 0);
    stoneBalustrade(M, [-8.8, z], [-8.8, -HZ - 0.3], 0);
    stoneBalustrade(M, [8.8, z], [8.8, -HZ - 0.3], 0);
    M.tess = 0.28;
  });
}
/** Полотна парадной двери — отдельно: они открываются. Петля в начале координат. */
export function mainDoorLeaf(M, side) {
  M.in('dynamic', side > 0 ? 'leafR' : 'leafL', () =>
    M.at(0, 0, 0, side > 0 ? Math.PI : 0, () => leaf(M, 0.948, 2.44, 'woodDark'))
  );
}

export function buildShell(M) {
  rooms(M);
  openings(M);
  facades(M);
  roof(M);
  portico(M);
  stair(M);
  spiral(M);
  attic(M);
  balconies(M);
  terrace(M);
}
void spiralAt;

// Оболочка: стены с проёмами, полы, потолки, перекрытия, окна, двери, фасады, кровля, портик, лестница.
import { DIM, FLOORS, ZONES, zoneById, VOID, STAIR, STEPS, PLATFORMS, COLUMNS, CHIMNEY, OPENINGS, wallById } from '../core/house.js';
import { part } from './parts-moving.js';
import { baluster, balustrade, handrail, newel, stoneBalustrade, leaf, casing, panelFrame } from './parts.js';
const { halfX: HX, halfZ: HZ, wall: W, storey: S, ground: G, cornice: C, eaves: E, overhang: OV, ridge: R } = DIM;

/** Отделка комнат: пол и стены. Комнаты фазы Б меняют её в своих модулях по мере готовности. */
const FINISH = {
  foyer: ['marbleTile', 'wallHall'], gallery: ['cotto', 'wallGarden'], living: ['parquet', 'wallLiving'],
  dining: ['parquet', 'wallDining'], kitchen: ['floorKitchen', 'wallKitchen'], library: ['parquet', 'wallLibrary'],
  landing: ['boards', 'wallHall'], bedroom: ['bedFloor', 'wallBedroom'], bath: ['bathFloor', 'wallBath'],
  dressing: ['boards', 'wallDressing'], study: ['boards', 'wallStudy'],
};

/** Четыре стороны комнаты: лицевая грань, направление обхода и проёмы на ней. */
export function roomSides(z) {
  const [x0, z0, x1, z1] = z.rect, f = z.floor;
  const sides = [
    { n: [0, 1], ry: 0, axis: 'x', at: z0, from: x0, to: x1 }, { n: [0, -1], ry: Math.PI, axis: 'x', at: z1, from: x0, to: x1 },
    { n: [1, 0], ry: Math.PI / 2, axis: 'z', at: x0, from: z0, to: z1 }, { n: [-1, 0], ry: -Math.PI / 2, axis: 'z', at: x1, from: z0, to: z1 },
  ];
  for (const s of sides) s.openings = OPENINGS.filter(o => {
    const w = wallById[o.wall]; if (w.floor !== f || w.axis !== s.axis || !o.sides.includes(z.id)) return false;
    return Math.abs(Math.abs(w.at - s.at) - w.t / 2) < 0.01 && o.at > s.from && o.at < s.to;
  });
  return sides;
}
// Локальная координата вдоль стены (как видит её человек в комнате: слева направо) → мировая точка.
export const sideOrigin = (s, y) => s.axis === 'x' ? [0, y, s.at] : [s.at, y, 0];
export const sideLocal = (s, a) => s.axis === 'x' ? (s.n[1] > 0 ? a : -a) : (s.n[0] > 0 ? -a : a);
/** Стена с дырами: M в локальной системе стены; from/to — локальные. */
function wallFace(M, from, to, y0, y1, holes) {
  const us = M.cuts(from, to, holes.flatMap(h => [h.x - h.w / 2, h.x + h.w / 2])), vs = M.cuts(y0, y1, holes.flatMap(h => [h.y0, h.y1]));
  M.grid([0, 0, 0], [1, 0, 0], [0, 1, 0], us, vs, (u, v) => holes.some(h => Math.abs(u - h.x) < h.w / 2 && v > h.y0 && v < h.y1));
}
const PROFILE = {
  base: [[0, 0], [0.022, 0], [0.022, 0.13], [0.012, 0.15], [0.012, 0.165], [0, 0.175]].slice(1),
  crown: [[0, -0.2], [0.018, -0.2], [0.018, -0.165], [0.045, -0.14], [0.06, -0.09], [0.1, -0.055], [0.13, -0.045], [0.13, -0.015], [0.15, -0.015], [0.15, 0]],
};

function rooms(M) {
  for (const z of ZONES) {
    if (z.floor === null) continue;
    const F = FLOORS[z.floor], [x0, z0, x1, z1] = z.rect, [floorMat, wallMat] = FINISH[z.id], upper = z.floor === 1;
    const inVoid = (x, zz) => x > VOID.x0 && x < VOID.x1 && zz > VOID.z0 && zz < VOID.z1;
    const vx = [VOID.x0 - x0, VOID.x1 - x0], vz = [VOID.z0 - z0, VOID.z1 - z0], hasVoid = z.id === 'landing' || z.id === 'foyer';
    M.in(z.id, 'shell', () => {
      // пол: сетка от угла комнаты, UV — от середины, чтобы рисунок лёг симметрично
      const us = M.cuts(0, x1 - x0, hasVoid ? vx : []), vs = M.cuts(0, z1 - z0, hasVoid ? vz : []), mx = (x1 - x0) / 2, mz = (z1 - z0) / 2;
      M.mat(floorMat).grid([x0, F.y, z1], [1, 0, 0], [0, 0, -1], us, M.cuts(0, z1 - z0, hasVoid ? vz.map(q => z1 - z0 - q) : []), z.id === 'landing' ? (u, v) => inVoid(x0 + u, z1 - v) : null, [-mx, -mz]);
      M.mat('ceiling').grid([x0, F.ceiling, z0], [1, 0, 0], [0, 0, 1], us, vs, z.id === 'foyer' ? (u, v) => inVoid(x0 + u, z0 + v) : null);
      for (const s of roomSides(z)) {
        const a = sideLocal(s, s.from), b = sideLocal(s, s.to), from = Math.min(a, b), to = Math.max(a, b);
        const holes = s.openings.map(o => ({ o, x: sideLocal(s, o.at), w: o.w, y0: o.sill, y1: o.sill + o.h }));
        M.at(...sideOrigin(s, F.y), s.ry, () => {
          M.mat(wallMat); wallFace(M, from, to, 0, F.ceiling - F.y, holes);
          M.mat('trim');
          // плинтус — между дверями
          const doors = holes.filter(h => h.o.type !== 'window').sort((p, q) => p.x - q.x), cw = 0.12; let c = from;
          for (const d of [...doors, null]) { const e = d ? d.x - d.w / 2 - cw : to; if (e - c > 0.02) M.molding(PROFILE.base, [[c, 0], [e, 0]], 0); if (d) c = d.x + d.w / 2 + cw; }
          for (const h of holes) M.at(h.x, 0, 0, 0, () => {
            M.mat('trim');
            if (h.o.type === 'window') { casing(M, h.w, h.y1 - h.y0, h.y0); M.box(h.w + 0.34, 0.045, 0.16, 0, h.y0 - 0.045, 0.06); M.box(h.w + 0.24, 0.09, 0.03, 0, h.y0 - 0.135, 0.015); }
            else casing(M, h.w, h.y1);
          });
        });
      }
      M.mat('trim').molding(PROFILE.crown, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], F.ceiling, true);
      if (z.id === 'foyer') {   // торец перекрытия вокруг проёма
        const y0 = S - DIM.slab, y1 = S, V = VOID;
        M.mat('trim'); M.quad([V.x0, y0, V.z0], [V.x1, y0, V.z0], [V.x1, y1, V.z0], [V.x0, y1, V.z0]); M.quad([V.x1, y0, V.z1], [V.x0, y0, V.z1], [V.x0, y1, V.z1], [V.x1, y1, V.z1]);
        M.quad([V.x0, y0, V.z1], [V.x0, y0, V.z0], [V.x0, y1, V.z0], [V.x0, y1, V.z1]); M.quad([V.x1, y0, V.z0], [V.x1, y0, V.z1], [V.x1, y1, V.z1], [V.x1, y1, V.z0]);
        M.molding([[0, 0], [0.05, 0], [0.05, 0.06], [0.03, 0.09], [0.03, 0.2], [0.05, 0.22], [0.05, 0.31], [0, 0.31]].slice(1), [[V.x0, V.z0], [V.x1, V.z0], [V.x1, V.z1], [V.x0, V.z1]], y0 - 0.01, true);
      }
    });
    if (upper) continue;
  }
}

/** Откосы, рамы, полотна. Локальная система проёма: x — вдоль стены, z — нормаль к стороне zone. */
function openings(M) {
  for (const o of OPENINGS) {
    const w = wallById[o.wall], y = FLOORS[w.floor].y, inner = o.type === 'window' ? o.sides[0] : (w.outer ? o.sides.find(q => zoneById[q].floor !== null) : (o.into || o.sides[0]));
    const [x0, z0, x1, z1] = zoneById[inner].rect, mid = w.axis === 'x' ? (z0 + z1) / 2 : (x0 + x1) / 2, sgn = Math.sign(mid - w.at);
    const ry = w.axis === 'x' ? (sgn > 0 ? 0 : Math.PI) : (sgn > 0 ? Math.PI / 2 : -Math.PI / 2), t = w.t / 2, a = o.w / 2, h0 = o.sill, h1 = o.sill + o.h;
    const pos = w.axis === 'x' ? [o.at, y, w.at] : [w.at, y, o.at];
    M.in(inner, w.outer ? 'windows' : 'shell', () => M.at(...pos, ry, () => {
      M.mat('trim');
      M.quad([-a, h0, t], [-a, h0, -t], [-a, h1, -t], [-a, h1, t]); M.quad([a, h0, -t], [a, h0, t], [a, h1, t], [a, h1, -t]); M.quad([-a, h1, t], [-a, h1, -t], [a, h1, -t], [a, h1, t]);
      M.mat(o.type === 'window' ? 'trim' : 'marble'); M.quad([-a, h0, t], [a, h0, t], [a, h0, -t], [-a, h0, -t]);
      if (o.type === 'window') sash(M, o.w, h0, h1, -t + 0.13);
      else if (o.type === 'arch') { /* гладкий проём: наличник уже есть с обеих сторон */ }
      else {
        const lw = o.w / o.leaves, lh = o.leafH || o.h, glazed = o.type === 'french';
        if (lh < o.h) { M.mat(o.main ? 'woodDark' : 'trim').box(o.w, 0.07, 0.12, 0, lh, -t + 0.12); sash(M, o.w, lh + 0.07, h1, -t + 0.12, true); }
        if (!o.main) {   // распахнутые полотна у стены комнаты inner
          const open = glazed ? 1.62 : 2.85;
          M.mat('trim');
          const c = Math.cos(ry), s = Math.sin(ry), hinge = q => ({ id: `${o.id}:${q < 0 ? 0 : 1}`, zone: inner, kind: 'door', door: o.id, pivot: [pos[0] + c * q * a + s * (t + 0.03), 0, pos[2] - s * q * a + c * (t + 0.03)], axis: [0, 1, 0], closed: -q * open });
          if (o.leaves === 2) { part(M, hinge(-1), () => M.at(-a, 0, t + 0.03, -open, () => leaf(M, lw - 0.004, lh - 0.01, 'trim', glazed))); part(M, hinge(1), () => M.at(a, 0, t + 0.03, open + Math.PI, () => mirroredLeaf(M, lw - 0.004, lh - 0.01, glazed))); }
          else part(M, hinge(-1), () => M.at(-a, 0, t + 0.03, -open, () => leaf(M, lw - 0.01, lh - 0.01, 'trim', glazed)));
        }
      }
    }));
    if (w.outer) M.in('facade', 'shell', () => M.at(...(w.axis === 'x' ? [o.at, y, w.at - sgn * t] : [w.at - sgn * t, y, o.at]), ry + Math.PI, () => {
      M.mat('limestone');
      const cw = 0.17; casing(M, o.w, o.h, o.sill, false, cw);
      if (o.type === 'window') {
        M.box(o.w + 0.5, 0.1, 0.2, 0, o.sill - 0.1, 0.09); for (const s of [-1, 1]) M.box(0.1, 0.16, 0.12, s * (o.w / 2 + 0.1), o.sill - 0.26, 0.06);
        if (w.floor === 0) { M.box(o.w + 0.4, 0.12, 0.035, 0, h1 + cw + 0.03, 0.017); M.box(o.w + 0.62, 0.07, 0.17, 0, h1 + cw + 0.15, 0.085); }
      }
    }));
  }
}
// Правое полотно толщиной наружу от стены, как и левое.
function mirroredLeaf(M, w, h, glazed) { M.at(0, 0, 0.045, 0, () => leaf(M, w, h, 'trim', glazed)); }
/** Оконный переплёт в плоскости z; fan — фрамуга над дверью. */
function sash(M, w, y0, y1, z, fan = false) {
  const f = 0.055, h = y1 - y0; M.mat('trim');
  for (const s of [-1, 1]) M.box(f, h, 0.07, s * (w / 2 - f / 2), y0, z); M.box(w - 2 * f, f, 0.07, 0, y0, z); M.box(w - 2 * f, f, 0.07, 0, y1 - f, z);
  if (fan) { for (const x of [-w / 4, 0, w / 4]) M.box(0.028, h - 2 * f, 0.035, x, y0 + f, z); }
  else { M.box(0.05, h - 2 * f, 0.06, 0, y0 + f, z); for (const k of [1, 2, 3]) M.box(w - 2 * f, k === 2 ? 0.045 : 0.026, 0.045, 0, y0 + h * k / 4, z); }
  M.mat('glass').box(w - 2 * f, h - 2 * f, 0.006, 0, y0 + f, z, 'kf', 4);
}

function facades(M) {
  M.in('facade', 'shell', () => {
    const face = (id, ry, half, off) => M.at(...(ry === 0 ? [0, 0, off] : ry === Math.PI ? [0, 0, -off] : ry > 0 ? [off, 0, 0] : [-off, 0, 0]), ry, () => {
      const holes = OPENINGS.filter(o => o.wall === id + 0 || o.wall === id + 1).map(o => {
        const y = FLOORS[wallById[o.wall].floor].y + o.sill, x = ry === 0 ? o.at : ry === Math.PI ? -o.at : ry > 0 ? -o.at : o.at; return { x, w: o.w, y0: y, y1: y + o.h };
      });
      M.mat('stucco'); wallFace(M, -half, half, 0, C, holes);
    });
    M.tess = 0.4;
    face('front', 0, HX, HZ); face('back', Math.PI, HX, HZ); face('east', Math.PI / 2, HZ, HX); face('west', -Math.PI / 2, HZ, HX);
    const around = (d = 0) => [[-HX - d, HZ + d], [HX + d, HZ + d], [HX + d, -HZ - d], [-HX - d, -HZ - d]];
    // цоколь, межэтажная тяга, венчающий карниз с сухариками
    M.mat('plinth').molding([[0.09, G], [0.09, -0.1], [0.05, -0.04], [0.02, 0.004], [0, 0.004]], around(), 0, true, 0.5);
    M.mat('limestone').molding([[0, 3.3], [0.05, 3.3], [0.05, 3.4], [0.09, 3.43], [0.09, 3.5], [0, 3.55]], breakPath(), 0, false, 0.6);
    M.molding([[0, 6.72], [0.05, 6.72], [0.05, 6.86], [0.09, 6.9], [0.09, 7.12], [0.26, 7.14], [0.26, 7.2], [0.46, 7.24], [0.46, 7.38], [0.55, 7.5], [0.55, E]], around(), 0, true, 0.6);
    const t0 = M.tess; M.tess = 1;
    for (const [ry, half, off] of [[0, HX, HZ], [Math.PI, HX, HZ], [Math.PI / 2, HZ, HX], [-Math.PI / 2, HZ, HX]]) M.at(...(ry === 0 ? [0, 0, off] : ry === Math.PI ? [0, 0, -off] : ry > 0 ? [off, 0, 0] : [-off, 0, 0]), ry, () => {
      const n = Math.floor(2 * half / 0.3); for (let i = 0; i <= n; i++) { const x = -half + 2 * half * i / n; if (ry === 0 && Math.abs(x) < 4.4) continue; M.box(0.15, 0.12, 0.13, x, 7.0, 0.15, 'lrbf'); }
      // рустованные углы
      for (const s of [-1, 1]) for (let k = 0; k * 0.42 < 6.6; k++) { const wd = k % 2 ? 0.42 : 0.66; if (k * 0.42 + 0.39 > 3.28 && k * 0.42 < 3.56) continue; M.box(wd, 0.39, 0.045, s * (half - wd / 2 + 0.022), k * 0.42 + 0.02, 0.022); }
    });
    M.tess = t0;
  });
}
// Межэтажная тяга прерывается на портике, где её пересекают колонны и пилястры.
function breakPath() { return [[4.35, HZ], [HX, HZ], [HX, -HZ], [-HX, -HZ], [-HX, HZ], [-4.35, HZ]]; }

export const roofY = (x, z) => { const k = (R - E) / (HZ + OV), dx = HX + OV - Math.abs(x), dz = HZ + OV - Math.abs(z); return E + k * Math.min(dx, dz); };
function roof(M) {
  M.in('roof', 'roof', () => {
    const X = HX + OV, Z = HZ + OV, rx = X - Z, k = (R - E) / Z, st = 0.9;
    M.mat('roof'); M.quad([-X, E, Z], [X, E, Z], [rx, R, 0], [-rx, R, 0], st); M.quad([X, E, -Z], [-X, E, -Z], [-rx, R, 0], [rx, R, 0], st);
    M.quad([X, E, Z], [X, E, -Z], [rx, R, 0], [rx, R, 0.0001], st); M.quad([-X, E, -Z], [-X, E, Z], [-rx, R, 0.0001], [-rx, R, 0], st);
    M.tube([[-rx, R + 0.03, 0], [0, R + 0.03, 0], [rx, R + 0.03, 0]], 0.11, 8);
    for (const a of [-1, 1]) for (const b of [-1, 1]) M.tube([[a * X, E + 0.03, b * Z], [a * (X + rx) / 2, (E + R) / 2 + 0.03, b * Z / 2], [a * rx, R + 0.03, 0]], 0.1, 8);
    M.mat('iron'); // желоб
    M.molding([[-0.02, -0.02], [0.09, -0.02], [0.12, 0.05], [0.12, 0.08]], [[-X, Z], [X, Z], [X, -Z], [-X, -Z]], E - 0.02, true, 2);
    for (const a of [-1, 1]) for (const b of [-1, 1]) M.tube([[a * (HX - 0.85), E - 0.03, b * (Z + 0.02)], [a * (HX - 0.85), 6.6, b * (HZ + 0.09)], [a * (HX - 0.85), 3.4, b * (HZ + 0.13)], [a * (HX - 0.85), G + 0.1, b * (HZ + 0.14)]], 0.05, 8);
    // слуховые окна по осям фасадных окон
    for (const s of [-1, 1]) M.at(s * 5.9, 0, 7.5, 0, () => {
      const w = 0.72, y0 = roofY(0, 7.5) - 0.15, y1 = 9.42, ap = 9.82, zb = y => 9.925 - (y - E) / k - 7.5;
      M.mat('stucco'); for (const q of [-1, 1]) { const A = [q * w, y0, 0], B = [q * w, y1, 0], D = [q * w, y1, zb(y1) - 0.1], F = [q * w, y0, Math.min(-0.02, zb(y0) - 0.1)]; q > 0 ? M.quad(A, F, D, B) : M.quad(F, A, B, D); }
      M.mat('limestone').box(2 * w, 0.32, 0.06, 0, y0, -0.03, 'f'); M.box(0.24, 0.92, 0.08, -w + 0.12, y0 + 0.32, -0.02); M.box(0.24, 0.92, 0.08, w - 0.12, y0 + 0.32, -0.02); M.box(2 * w, y1 - y0 - 1.24, 0.08, 0, y0 + 1.24, -0.02);
      M.tri([-w - 0.06, y1, 0.02], [w + 0.06, y1, 0.02], [0, ap, 0.02]); M.box(2 * w + 0.36, 0.06, 0.2, 0, y1 - 0.05, 0.03);
      M.at(0, 0, -0.03, 0, () => sash(M, 2 * w - 0.48, y0 + 0.32, y0 + 1.24, 0, true)); M.mat('soot').quad([-w + 0.24, y0 + 0.32, -0.1], [w - 0.24, y0 + 0.32, -0.1], [w - 0.24, y0 + 1.24, -0.1], [-w + 0.24, y0 + 1.24, -0.1]);
      M.mat('roof'); const e = w + 0.2, ye = y1 - 0.06; M.quad([e, ye, 0.18], [e, ye, zb(ye) - 0.15], [0, ap + 0.05, zb(ap) - 0.15], [0, ap + 0.05, 0.18]); M.quad([-e, ye, zb(ye) - 0.15], [-e, ye, 0.18], [0, ap + 0.05, 0.18], [0, ap + 0.05, zb(ap) - 0.15]);
      M.mat('limestone'); M.quad([-e, ye - 0.08, 0.18], [0, ap - 0.04, 0.18], [0, ap + 0.05, 0.18], [-e, ye, 0.18]); M.quad([0, ap - 0.04, 0.18], [e, ye - 0.08, 0.18], [e, ye, 0.18], [0, ap + 0.05, 0.18]);
    });
    // труба — над камином гостиной
    const c = CHIMNEY, yb = 7.4; M.mat('brick').box(c.d, c.top - yb - 0.4, c.w, c.x, yb, c.z, 'lrkf');
    M.mat('limestone').box(c.d + 0.16, 0.12, c.w + 0.16, c.x, c.top - 1.0, c.z); M.box(c.d + 0.12, 0.1, c.w + 0.12, c.x, c.top - 0.5, c.z); M.box(c.d + 0.26, 0.14, c.w + 0.26, c.x, c.top - 0.4, c.z);
    M.mat('brick'); for (const q of [-0.4, 0.4]) M.lathe([[0.17, 0], [0.13, 0.32], [0.17, 0.36], [0.17, 0.42], [0.12, 0.42], [0.1, 0.05], [0, 0.05]], 14, c.x, c.top - 0.26, c.z + q);
  });
}

function portico(M) {
  M.in('portico', 'shell', () => {
    M.tess = 0.4;
    const P = PLATFORMS[0], cz = COLUMNS.z, H = COLUMNS.height, hw = 4.25, zf = cz + 0.45;
    M.mat('paving').grid([P.x0, 0, P.z1], [1, 0, 0], [0, 0, -1], M.cuts(0, P.x1 - P.x0), M.cuts(0, P.z1 - P.z0));
    M.mat('plinth'); M.quad([P.x0, G, P.z1], [P.x1, G, P.z1], [P.x1, 0, P.z1], [P.x0, 0, P.z1]); M.quad([P.x1, G, P.z1], [P.x1, G, P.z0], [P.x1, 0, P.z0], [P.x1, 0, P.z1]); M.quad([P.x0, G, P.z0], [P.x0, G, P.z1], [P.x0, 0, P.z1], [P.x0, 0, P.z0]);
    outerSteps(M, STEPS[0]);
    for (const s of [-1, 1]) { M.mat('limestone').box(0.9, 0.7, 1.9, s * 4.12, G, 13.3); M.box(1.0, 0.1, 2.0, s * 4.12, G + 0.7, 13.3); }
    // колонны с базой, энтазисом и капителью
    M.mat('limestone');
    for (const x of COLUMNS.xs) M.at(x, 0, cz, 0, () => {
      const r = COLUMNS.r; M.box(r * 2.7, 0.13, r * 2.7); const p = [[r * 1.3, 0.13], [r * 1.36, 0.18], [r * 1.3, 0.25], [r * 1.12, 0.28], [r * 1.1, 0.33], [r * 1.2, 0.37], [r * 1.1, 0.41], [r, 0.45]];
      for (let i = 1; i <= 12; i++) { const t = i / 12; p.push([r * (1 - 0.16 * t ** 1.8), 0.45 + (H - 0.95) * t]); }
      p.push([r * 0.9, H - 0.47], [r * 0.9, H - 0.42], [r * 0.84, H - 0.4], [r * 0.84, H - 0.28], [r * 1.0, H - 0.2], [r * 1.12, H - 0.14]); M.lathe(p, 28); M.box(r * 2.5, 0.14, r * 2.5, 0, H - 0.14, 0);
    });
    for (const x of [-3.7, 3.7]) M.at(x, 0, HZ, 0, () => { M.box(0.66, 0.3, 0.14, 0, 0, 0.07); M.box(0.56, H - 0.55, 0.1, 0, 0.3, 0.05); M.box(0.7, 0.25, 0.16, 0, H - 0.25, 0.08); });
    // антаблемент, кессонированный потолок
    const y0 = H, prof = [[0, y0], [0, y0 + 0.3], [0.05, y0 + 0.32], [0.05, y0 + 0.4], [0.02, y0 + 0.42], [0.02, y0 + 0.68], [0.1, y0 + 0.72], [0.28, y0 + 0.78], [0.28, y0 + 0.92], [0.36, y0 + 1.0], [0.36, E]];
    M.molding(prof, [[-hw, HZ], [-hw, zf], [hw, zf], [hw, HZ]], 0, false, 0.5);
    M.mat('trim'); const cu = M.cuts(0, 2 * hw), cv = M.cuts(0, zf - HZ); M.grid([-hw, y0 + 0.12, HZ], [1, 0, 0], [0, 0, 1], cu, cv);
    M.box(2 * hw, 0.12, 0.8, 0, y0, zf - 0.4, 'bkf'); for (const x of COLUMNS.xs) M.box(0.5, 0.12, zf - HZ - 0.8, x, y0, HZ + (zf - HZ - 0.8) / 2, 'lrb');
    // фронтон: тимпан в глубине, наклонные карнизы и двускатная кровля до врезки в вальму
    const e = hw + 0.36, zr = zf + 0.36, ap = E + 1.62, k = (R - E) / (HZ + OV), zEnd = HZ + OV - (ap - E) / k, tz = zf + 0.03;
    M.mat('stucco').tri([-hw, E, tz], [hw, E, tz], [0, E + 1.5, tz]); M.mat('limestone');
    const sl = Math.atan2(ap - E, e), len = Math.hypot(e, ap - E);
    for (const s of [-1, 1]) M.at(s * e, E, zf, 0, () => M.tilt(2, s > 0 ? Math.PI - sl : sl, () => M.box(len, 0.24, 0.36, len / 2, s > 0 ? 0 : -0.24, 0.18)));
    M.box(2 * e, 0.05, 0.4, 0, E - 0.05, zf + 0.18, 't');
    M.at(0, E + 0.72, tz, 0, () => { M.tilt(0, Math.PI / 2, () => M.lathe([[0, 0.05], [0.3, 0.05], [0.34, 0.09], [0.42, 0.09], [0.46, 0.04], [0.46, 0]].reverse(), 28)); });
    M.mat('roof'); M.quad([e, E, zr], [e, E, HZ + OV - 0.05], [0, ap, zEnd - 0.05], [0, ap, zr], 0.8); M.quad([-e, E, HZ + OV - 0.05], [-e, E, zr], [0, ap, zr], [0, ap, zEnd - 0.05], 0.8);
    M.tess = 0.28;
  });
}
function outerSteps(M, s) {
  const rise = (s.yTop - G) / s.risers;
  M.mat('limestone');
  for (let i = 0; i < s.risers - 1; i++) { const y = s.yTop - (i + 1) * rise, z = s.zTop + s.dir * (i + 0.5) * s.tread; M.box(s.x1 - s.x0, y - G, s.tread, (s.x0 + s.x1) / 2, G, z, s.dir > 0 ? 'lrtf' : 'lrtk', 0.5); M.box(s.x1 - s.x0 + 0.04, 0.04, s.tread + 0.03, (s.x0 + s.x1) / 2, y - 0.005, z + s.dir * 0.015, 'lrtfk', 0.5); }
}

function stair(M) {
  M.in('foyer', 'stair', () => {
    const s = STAIR, hw = s.halfWidth, tops = [];   // [z переднего края, z заднего, y верха]
    for (let i = 0; i < 10; i++) tops.push([s.startZ - i * s.tread, s.startZ - (i + 1) * s.tread, (i + 1) * s.rise]);
    tops.push([s.landingFrom, s.landingTo, 11 * s.rise]);
    for (let i = 0; i < 10; i++) tops.push([s.landingTo - i * s.tread, s.landingTo - (i + 1) * s.tread, (12 + i) * s.rise]);
    let prev = 0;
    for (const [zf, zb, y] of tops) {
      M.mat('trim').quad([-hw, prev, zf], [hw, prev, zf], [hw, y - 0.04, zf], [-hw, y - 0.04, zf]);
      M.mat('wood').box(2 * hw + 0.05, 0.04, zf - zb + 0.03, 0, y - 0.04, (zf + zb) / 2 + 0.015);
      M.mat('runner'); const b = 0.72; runnerQuad(M, b, [prev + 0.003, zf + 0.012], [y - 0.045, zf + 0.012]); runnerQuad(M, b, [y - 0.045, zf + 0.045], [y + 0.008, zf + 0.045]); runnerQuad(M, b, [y + 0.008, zf + 0.045], [y + 0.008, zb]);
      M.mat('trim'); M.quad([-hw, 0, zb], [-hw, 0, zf], [-hw, y - 0.04, zf], [-hw, y - 0.04, zb]); M.quad([hw, 0, zf], [hw, 0, zb], [hw, y - 0.04, zb], [hw, y - 0.04, zf]);
      prev = y;
    }
    M.mat('trim').quad([-hw, prev, s.endZ], [hw, prev, s.endZ], [hw, S, s.endZ], [-hw, S, s.endZ]); M.mat('runner'); runnerQuad(M, 0.72, [prev, s.endZ + 0.012], [S + 0.008, s.endZ + 0.012]);
    M.mat('trim').quad([hw, 0, s.endZ], [-hw, 0, s.endZ], [-hw, S - DIM.slab, s.endZ], [hw, S - DIM.slab, s.endZ]);
    // филёнки на боковинах
    for (const q of [-1, 1]) M.at(q * hw, 0, 0, q * Math.PI / 2, () => { for (const [a, b, h] of [[-0.5, 0.5, 1.5], [0.8, 1.8, 1.9], [2.0, 3.3, 2.5]]) panelFrame(M, q > 0 ? a : -b, 0.3, q > 0 ? b : -a, h, 0.002, 0.05); });
    // балясины, поручни, тумбы
    const H = 0.92;
    for (const q of [-1, 1]) {
      const x = q * (hw - 0.07), line = [];
      for (const [i, [zf, zb, y]] of tops.entries()) { const n = i === 10 ? 8 : 2; for (let k = 0; k < n; k++) { if (i === 0 && k === 0) continue; const z = zf + (zb - zf) * (k + 0.5) / n, slope = i === 10 ? 0 : (k + 0.5) / n * s.rise; M.mat('trim').at(x, y, z, 0, () => baluster(M, H + slope)); } }
      const r1 = 11 * s.rise;
      line.push([x, s.rise + H, s.startZ - 0.02], [x, (s.rise + r1) / 2 + H, (s.startZ + s.landingFrom) / 2], [x, r1 + H, s.landingFrom], [x, r1 + H, 0], [x, r1 + H, s.landingTo], [x, (r1 + S) / 2 + H, (s.landingTo + s.endZ) / 2], [x, S + H, s.endZ]);
      handrail(M, line); newel(M, x, 0, s.startZ + 0.03, 1.2); newel(M, x, S, s.endZ - 0.06, 1.06);
    }
  });
  M.in('landing', 'stair', () => {
    const V = VOID, y = S, o = 0.07;
    balustrade(M, [V.x0 - o, V.z0 - o], [V.x0 - o, V.z1 + o], y); balustrade(M, [V.x1 + o, V.z0 - o], [V.x1 + o, V.z1 + o], y); balustrade(M, [V.x0 - o, V.z1 + o], [V.x1 + o, V.z1 + o], y);
    for (const q of [-1, 1]) { balustrade(M, [q * (V.x1 + o), V.z0 - o], [q * 1.2, V.z0 - o], y); newel(M, q * (V.x1 + o), y, V.z1 + o, 1.06); newel(M, q * (V.x1 + o), y, V.z0 - o, 1.06); newel(M, q * (V.x1 + o), y, 1.65, 1.06, false); }
  });
}
function runnerQuad(M, b, [y0, z0], [y1, z1]) { M.quad([-b, y0, z0], [b, y0, z0], [b, y1, z1], [-b, y1, z1]); }

function terrace(M) {
  M.in('terrace', 'shell', () => {
    M.tess = 0.5; const P = PLATFORMS[1];
    M.mat('paving').grid([P.x0, 0, P.z1], [1, 0, 0], [0, 0, -1], M.cuts(0, P.x1 - P.x0), M.cuts(0, P.z1 - P.z0));
    M.mat('plinth'); M.quad([P.x1, G, P.z0], [P.x0, G, P.z0], [P.x0, 0, P.z0], [P.x1, 0, P.z0]); M.quad([P.x1, G, P.z1], [P.x1, G, P.z0], [P.x1, 0, P.z0], [P.x1, 0, P.z1]); M.quad([P.x0, G, P.z0], [P.x0, G, P.z1], [P.x0, 0, P.z1], [P.x0, 0, P.z0]);
    outerSteps(M, STEPS[1]); const z = P.z0 + 0.2;
    stoneBalustrade(M, [-8.8, z], [-2.4, z], 0); stoneBalustrade(M, [2.4, z], [8.8, z], 0); stoneBalustrade(M, [-8.8, z], [-8.8, -HZ - 0.3], 0); stoneBalustrade(M, [8.8, z], [8.8, -HZ - 0.3], 0);
    M.tess = 0.28;
  });
}
/** Полотна парадной двери — отдельно: они открываются. Петля в начале координат. */
export function mainDoorLeaf(M, side) { M.in('dynamic', side > 0 ? 'leafR' : 'leafL', () => M.at(0, 0, 0, side > 0 ? Math.PI : 0, () => leaf(M, 0.948, 2.44, 'woodDark'))); }

export function buildShell(M) { rooms(M); openings(M); facades(M); roof(M); portico(M); stair(M); terrace(M); }

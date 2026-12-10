// Огранки как выпуклые многогранники: пересечение полупространств n·x ≤ d в локальных координатах
// камня (радиус рундиста 1, ось z — вверх, рундист около z = 0). Для Витрины (план §5.3).

const G = 0.02; // половина толщины рундиста

function plane(n, p) { const l = Math.hypot(n[0], n[1], n[2]); const u = [n[0] / l, n[1] / l, n[2] / l]; return [u[0], u[1], u[2], u[0] * p[0] + u[1] * p[1] + u[2] * p[2]]; }
const rad = (d) => d * Math.PI / 180;
function inclined(az, inc, p, down = false) {
  const s = Math.sin(rad(inc)), c = Math.cos(rad(inc));
  return plane([s * Math.cos(az), s * Math.sin(az), down ? -c : c], p);
}

function octagonal() {
  const P = [];
  const e = Math.cos(Math.PI / 8);
  for (let i = 0; i < 8; i++) {
    const az = i * Math.PI / 4; // азимут середины ребра
    const m = [Math.cos(az) * e, Math.sin(az) * e];
    P.push(plane([Math.cos(az), Math.sin(az), 0], [m[0], m[1], 0]));
    P.push(inclined(az, 38, [m[0], m[1], G]));
    P.push(inclined(az, 41, [m[0], m[1], -G], true));
  }
  P.push([0, 0, 1, 0.30]);
  return P;
}

function brilliant() {
  const P = [];
  const e16 = Math.cos(Math.PI / 16);
  for (let j = 0; j < 16; j++) { const az = j * Math.PI / 8; P.push(plane([Math.cos(az), Math.sin(az), 0], [Math.cos(az) * e16, Math.sin(az) * e16, 0])); }
  for (let i = 0; i < 8; i++) {
    const az = i * Math.PI / 4, az2 = az + Math.PI / 8;
    P.push(inclined(az, 34.5, [Math.cos(az), Math.sin(az), G]));                                // главные коронки (клинья)
    P.push(inclined(az2, 22, [Math.cos(az2) * 0.56, Math.sin(az2) * 0.56, 0.33]));               // звёздные
    P.push(inclined(az2 - Math.PI / 16, 40, [Math.cos(az2 - Math.PI / 16), Math.sin(az2 - Math.PI / 16), G])); // верхние поясные
    P.push(inclined(az2 + Math.PI / 16, 40, [Math.cos(az2 + Math.PI / 16), Math.sin(az2 + Math.PI / 16), G]));
    P.push(inclined(az, 40.75, [Math.cos(az), Math.sin(az), -G], true));                        // главные павильона
    P.push(inclined(az2 - Math.PI / 16, 42.5, [Math.cos(az2 - Math.PI / 16), Math.sin(az2 - Math.PI / 16), -G], true));
    P.push(inclined(az2 + Math.PI / 16, 42.5, [Math.cos(az2 + Math.PI / 16), Math.sin(az2 + Math.PI / 16), -G], true));
  }
  P.push([0, 0, 1, 0.33]);
  return P;
}

function step() {
  const P = [];
  const W = 0.92, H = 0.74, C = Math.min(W, H) * 0.3;
  // восемь сторон: нормаль в плоскости и расстояние
  const sides = [[1, 0, W], [-1, 0, W], [0, 1, H], [0, -1, H]];
  const k = Math.SQRT1_2;
  const cd = (W + H - C) * k;
  sides.push([k, k, cd], [-k, k, cd], [k, -k, cd], [-k, -k, cd]);
  for (const [nx, ny, D] of sides) {
    P.push(plane([nx, ny, 0], [nx * D, ny * D, 0]));
    // три ступени короны и три павильона
    let z = G, s = 1;
    for (const [inc, ds] of [[50, 0.12], [34, 0.12], [20, 0.12]]) {
      P.push(inclined(Math.atan2(ny, nx), inc, [nx * D * s, ny * D * s, z]));
      z += ds * D * Math.tan(rad(inc)); s -= ds;
    }
    z = -G; s = 1;
    for (const [inc, ds] of [[40, 0.2], [48, 0.25], [56, 0.3]]) {
      P.push(inclined(Math.atan2(ny, nx), inc, [nx * D * s, ny * D * s, z], true));
      z -= ds * D * Math.tan(rad(inc)); s -= ds;
    }
  }
  P.push([0, 0, 1, 0.30]);
  return P;
}

function rose() {
  const P = [];
  const e = Math.cos(Math.PI / 12);
  for (let j = 0; j < 12; j++) { const az = j * Math.PI / 6; P.push(plane([Math.cos(az), Math.sin(az), 0], [Math.cos(az) * e, Math.sin(az) * e, 0])); }
  for (let i = 0; i < 6; i++) {
    const az = i * Math.PI / 3 + Math.PI / 6;
    P.push(inclined(az, 30, [0, 0, 0.5]));
    P.push(inclined(az - Math.PI / 6, 58, [Math.cos(az - Math.PI / 6), Math.sin(az - Math.PI / 6), G]));
    P.push(inclined(az + Math.PI / 6, 58, [Math.cos(az + Math.PI / 6), Math.sin(az + Math.PI / 6), G]));
  }
  P.push([0, 0, -1, G]);
  return P;
}

function hexPrism() {
  const P = [];
  for (let i = 0; i < 6; i++) { const az = i * Math.PI / 3; P.push(plane([Math.cos(az), Math.sin(az), 0], [Math.cos(az) * 0.45, Math.sin(az) * 0.45, 0])); }
  for (let i = 0; i < 6; i++) { const az = i * Math.PI / 3; P.push(inclined(az, 52, [Math.cos(az) * 0.45, Math.sin(az) * 0.45, 0.55])); }
  P.push([0, 0, -1, 0.4]);
  return P;
}
function octahedron() {
  const P = [];
  for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) { const n = [sx, sy, sz * 1.25], l = Math.hypot(n[0], n[1], n[2]); P.push([n[0] / l, n[1] / l, n[2] / l, 0.6]); }
  return P;
}
function cube() { return [[1, 0, 0, 0.7], [-1, 0, 0, 0.7], [0, 1, 0, 0.7], [0, -1, 0, 0.7], [0, 0, 1, 0.55], [0, 0, -1, 0.55]]; }
function dodeca() {
  const P = [];
  const d = 0.68;
  for (const [a, b, c] of [[1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0], [1, 0, 1], [1, 0, -1], [-1, 0, 1], [-1, 0, -1], [0, 1, 1], [0, 1, -1], [0, -1, 1], [0, -1, -1]]) { const l = Math.hypot(a, b, c); P.push([a / l, b / l, c / l, d]); }
  return P;
}

// Типы для шейдера: 0–7 — многогранники (по таблице плоскостей), 8 — кабошон, 9 — бусина, 10 — плоский овал (инталия, камея).
export const CUT_KIND = { fac: 0, bri: 1, stp: 2, ros: 3, raw_hex: 4, raw_octa: 5, raw_cube: 6, raw_dodeca: 7, cab: 8, bea: 9, int: 10, cam: 10 };

export function planeTable() {
  const sets = [octagonal(), brilliant(), step(), rose(), hexPrism(), octahedron(), cube(), dodeca()];
  const flat = [], start = [], count = [];
  for (const s of sets) { start.push(flat.length); count.push(s.length); flat.push(...s); }
  return { planes: flat, start, count };
}

// Высота нижней точки огранки под рундистом (для посадки на пластину), в радиусах.
export const BELOW = { 0: 0.44, 1: 0.45, 2: 0.42, 3: 0.03, 4: 0.4, 5: 0.6, 6: 0.55, 7: 0.68, 8: 0, 9: 1, 10: 0 };

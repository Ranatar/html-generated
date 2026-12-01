// Рендер объёма лучами. Без DOM: работает на странице, в Worker и в Node.
import { hex2rgb, nearestColor } from './model.js';

export const MODES = ['lit', 'flat', 'normal', 'depth', 'ao', 'mask', 'shadow'];
export const DEFAULTS = {
  cam: 'free', rot: 45, pitch: 30, ppu: 2, k: 1, h: 2,
  mode: 'normal', nmode: 'face', srad: 2,
  laz: -40, lel: 45, amb: 30, steps: 4, dither: false, snapPal: false,
  mat: '#b9b2a6', ao: 0, shadow: false, floorShadow: false,
  outline: 'none', outc: '#16141c', inner: false, cleanup: false, flipg: false,
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const MASKC = [[230, 80, 60], [60, 150, 230], [90, 190, 90], [230, 190, 60], [170, 90, 200], [60, 200, 200], [240, 130, 180], [140, 140, 140]];

// Пересечение луча с коробкой [0,N]³ и обход вокселей (Amanatides–Woo).
// Результат в hitOut: [idx, axis, stepSign, t] ; возвращает true при попадании.
function trace(occ, N, ox, oy, oz, dx, dy, dz, tStart, hitOut) {
  let t0 = tStart, t1 = Infinity, ax = -1;
  const o = [ox, oy, oz], d = [dx, dy, dz];
  for (let a = 0; a < 3; a++) {
    if (d[a] === 0) { if (o[a] < 0 || o[a] > N) return false; continue; }
    let ta = -o[a] / d[a], tb = (N - o[a]) / d[a];
    if (ta > tb) { const q = ta; ta = tb; tb = q; }
    if (ta > t0) { t0 = ta; ax = a; }
    if (tb < t1) t1 = tb;
  }
  if (t1 <= t0) return false;
  const e = 1e-7;
  let px = ox + dx * (t0 + e), py = oy + dy * (t0 + e), pz = oz + dz * (t0 + e);
  let ix = Math.min(N - 1, Math.max(0, Math.floor(px))), iy = Math.min(N - 1, Math.max(0, Math.floor(py))), iz = Math.min(N - 1, Math.max(0, Math.floor(pz)));
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const tdx = dx ? Math.abs(1 / dx) : Infinity, tdy = dy ? Math.abs(1 / dy) : Infinity, tdz = dz ? Math.abs(1 / dz) : Infinity;
  let tmx = dx ? ((ix + (dx > 0 ? 1 : 0)) - px) / dx : Infinity;
  let tmy = dy ? ((iy + (dy > 0 ? 1 : 0)) - py) / dy : Infinity;
  let tmz = dz ? ((iz + (dz > 0 ? 1 : 0)) - pz) / dz : Infinity;
  let tc = 0, last = ax < 0 ? (Math.abs(dx) >= Math.abs(dy) && Math.abs(dx) >= Math.abs(dz) ? 0 : Math.abs(dy) >= Math.abs(dz) ? 1 : 2) : ax;
  const NN = N * N;
  for (let s = 0; s < 3 * N + 3; s++) {
    const idx = ix + N * iy + NN * iz;
    if (occ[idx]) {
      hitOut[0] = idx; hitOut[1] = last; hitOut[2] = last === 0 ? sx : last === 1 ? sy : sz; hitOut[3] = t0 + e + tc;
      return true;
    }
    if (tmx < tmy && tmx < tmz) { ix += sx; if (ix < 0 || ix >= N) return false; tc = tmx; tmx += tdx; last = 0; }
    else if (tmy < tmz) { iy += sy; if (iy < 0 || iy >= N) return false; tc = tmy; tmy += tdy; last = 1; }
    else { iz += sz; if (iz < 0 || iz >= N) return false; tc = tmz; tmz += tdz; last = 2; }
  }
  return false;
}

// Камера cam (см. camera.js), объём vol (model.buildVolume), настройки s, палитра.
export function render(vol, cam, s, palette) {
  const { N, occ, cx, cy, cz, pid } = vol, W = cam.W, H = cam.H, n = W * H;
  const rgba = new Uint8ClampedArray(n * 4), depth = new Float32Array(n).fill(NaN), hitI = new Int32Array(n).fill(-1);
  const face = new Int8Array(n), pidB = new Uint8Array(n), shadowA = new Uint8Array(n);
  const prgb = palette.map(hex2rgb), mat = hex2rgb(s.mat);
  const d = cam.d, dn = cam.dirNorm, r = cam.r, u = cam.u, f = cam.f;
  const dl = Math.hypot(d[0], d[1], d[2]);
  const la = s.laz * Math.PI / 180, le = s.lel * Math.PI / 180;
  const Lv = [Math.cos(le) * Math.sin(la), Math.sin(le), Math.cos(le) * Math.cos(la)];
  const Lw = [r[0] * Lv[0] + u[0] * Lv[1] - f[0] * Lv[2], r[1] * Lv[0] + u[1] * Lv[1] - f[1] * Lv[2], r[2] * Lv[0] + u[2] * Lv[1] - f[2] * Lv[2]];
  const amb = s.amb / 100, steps = s.steps | 0, aoS = (s.ao || 0) / 100, sr = s.srad | 0;
  const C = N / 2, R = N * Math.sqrt(3) / 2, NN = N * N, mode = s.mode;
  const filled = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < N && y < N && z < N && occ[x + N * y + NN * z] !== 0;
  const o = [0, 0, 0], hit = [0, 0, 0, 0], sh = [0, 0, 0, 0];
  const needLight = mode === 'lit' || mode === 'shadow';
  const floorY = vol.minY;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const pi = py * W + px, q = pi * 4;
    cam.origin(px, py, o);
    if (!trace(occ, N, o[0], o[1], o[2], d[0], d[1], d[2], -Infinity, hit)) {
      if (s.floorShadow && vol.count && (mode === 'lit' || mode === 'flat' || mode === 'shadow') && d[1] < 0) {
        const tg = (floorY - o[1]) / d[1];
        const gx = o[0] + d[0] * tg, gz = o[2] + d[2] * tg;
        if (Math.abs(gx - C) < N * 0.8 && Math.abs(gz - C) < N * 0.8 &&
          trace(occ, N, gx, floorY + 1e-3, gz, Lw[0], Lw[1], Lw[2], 1e-4, sh)) shadowA[pi] = 1;
      }
      continue;
    }
    const idx = hit[0], axis = hit[1], sg = hit[2], t = hit[3];
    const vx = idx % N, vy = (idx / N | 0) % N, vz = idx / NN | 0;
    let nx = 0, ny = 0, nz = 0;
    if (axis === 0) nx = -sg; else if (axis === 1) ny = -sg; else nz = -sg;
    const fnx = nx, fny = ny, fnz = nz;
    if (s.nmode === 'slope') {
      let g0 = 0, g1 = 0, g2 = 0;
      for (let a = -sr; a <= sr; a++) for (let b = -sr; b <= sr; b++) for (let c = -sr; c <= sr; c++) {
        if (!(a | b | c) || !filled(vx + a, vy + b, vz + c)) continue;
        const w = 1 / (a * a + b * b + c * c); g0 -= a * w; g1 -= b * w; g2 -= c * w;
      }
      const gl = Math.hypot(g0, g1, g2);
      if (gl > 1e-3) { nx = nx * 0.3 + g0 / gl; ny = ny * 0.3 + g1 / gl; nz = nz * 0.3 + g2 / gl; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; }
    }
    const hx = o[0] + d[0] * t, hy = o[1] + d[1] * t, hz = o[2] + d[2] * t;
    depth[pi] = ((hx - C) * -dn[0] + (hy - C) * -dn[1] + (hz - C) * -dn[2]); // к зрителю — больше
    hitI[pi] = idx; face[pi] = axis * 2 + (sg > 0 ? 1 : 0); pidB[pi] = pid[idx];
    // затенение углов: билинейно по четырём углам грани
    let aoF = 1;
    if (aoS > 0 || mode === 'ao') {
      const qx = vx + fnx, qy = vy + fny, qz = vz + fnz;
      const b = axis === 0 ? 1 : 0, c = axis === 2 ? 1 : 2;
      const hp = [hx, hy, hz], vp = [vx, vy, vz];
      const fb = Math.min(1, Math.max(0, hp[b] - vp[b])), fc = Math.min(1, Math.max(0, hp[c] - vp[c]));
      const eb = [0, 0, 0], ec = [0, 0, 0];
      let acc = 0;
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        eb[0] = eb[1] = eb[2] = 0; ec[0] = ec[1] = ec[2] = 0; eb[b] = 2 * i - 1; ec[c] = 2 * j - 1;
        const s1 = filled(qx + eb[0], qy + eb[1], qz + eb[2]), s2 = filled(qx + ec[0], qy + ec[1], qz + ec[2]);
        const cr = filled(qx + eb[0] + ec[0], qy + eb[1] + ec[1], qz + eb[2] + ec[2]);
        const v = s1 && s2 ? 0 : (3 - s1 - s2 - cr) / 3;
        acc += v * (i ? fb : 1 - fb) * (j ? fc : 1 - fc);
      }
      aoF = 1 - (mode === 'ao' ? 1 : aoS) * (1 - acc);
    }
    const vnx = nx * r[0] + ny * r[1] + nz * r[2], vny = nx * u[0] + ny * u[1] + nz * u[2], vnz = -(nx * f[0] + ny * f[1] + nz * f[2]);
    let R8 = 0, G8 = 0, B8 = 0, A8 = 255;
    if (mode === 'normal') { R8 = (vnx + 1) * 127.5; G8 = ((s.flipg ? -vny : vny) + 1) * 127.5; B8 = (vnz + 1) * 127.5; }
    else if (mode === 'depth') { const dv = Math.min(1, Math.max(0, 0.5 + depth[pi] / (2 * R))); R8 = G8 = B8 = 30 + dv * 225; }
    else if (mode === 'ao') { R8 = G8 = B8 = 255 * aoF; }
    else if (mode === 'mask') { const c = pid[idx] === 255 ? [255, 255, 255] : MASKC[(pid[idx] - 1) % MASKC.length]; R8 = c[0]; G8 = c[1]; B8 = c[2]; }
    else {
      const ci = axis === 0 ? cx[idx] : axis === 1 ? cy[idx] : cz[idx];
      let c = prgb[(ci || occ[idx]) - 1] || mat; if ((c[0] | c[1] | c[2]) === 0) c = mat;
      let I = 1, lit = 1;
      if (needLight) {
        let dif = Math.max(0, nx * Lw[0] + ny * Lw[1] + nz * Lw[2]);
        if (s.shadow && dif > 0 && trace(occ, N, hx + fnx * 1e-3, hy + fny * 1e-3, hz + fnz * 1e-3, Lw[0], Lw[1], Lw[2], 1e-4, sh)) { dif = 0; lit = 0; }
        if (fnx * Lw[0] + fny * Lw[1] + fnz * Lw[2] <= 0) lit = 0;
        I = (amb + (1 - amb) * dif) * aoF;
      } else I = aoF;
      if (mode === 'shadow') { R8 = G8 = B8 = 0; A8 = lit ? 0 : 140; }
      else {
        if (steps && (needLight || aoS > 0)) {
          if (s.dither) I += (BAYER[(py & 3) * 4 + (px & 3)] / 16 - 0.5 + 1 / 32) / steps;
          I = Math.min(1, Math.max(0, Math.round(I * steps) / steps));
        }
        R8 = c[0] * I; G8 = c[1] * I; B8 = c[2] * I;
      }
    }
    rgba[q] = R8; rgba[q + 1] = G8; rgba[q + 2] = B8; rgba[q + 3] = A8;
  }
  const colorMode = mode === 'lit' || mode === 'flat';
  const isHit = i => hitI[i] >= 0;
  // чистка: одиночные пиксели и дырки
  if (s.cleanup) {
    const h0 = hitI.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1].filter(j => j >= 0);
      const on = nb.filter(j => h0[j] >= 0);
      if (h0[i] >= 0 && on.length <= 1) { hitI[i] = -1; depth[i] = NaN; rgba[i * 4 + 3] = 0; }
      else if (h0[i] < 0 && on.length >= 3) {
        const j = on[0]; hitI[i] = h0[j]; depth[i] = depth[j]; face[i] = face[j]; pidB[i] = pidB[j];
        for (let k = 0; k < 4; k++) rgba[i * 4 + k] = rgba[j * 4 + k];
      }
    }
  }
  if (colorMode && s.inner) {
    const src = rgba.slice(), thr = 1.5;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!isHit(i)) continue;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) {
        if (j < 0 || !isHit(j)) continue;
        if (depth[j] - depth[i] > thr || (pidB[j] !== pidB[i] && depth[j] > depth[i])) {
          rgba[i * 4] = src[i * 4] * 0.55; rgba[i * 4 + 1] = src[i * 4 + 1] * 0.55; rgba[i * 4 + 2] = src[i * 4 + 2] * 0.55; break;
        }
      }
    }
  }
  // тень на полу — под объектом
  for (let i = 0; i < n; i++) if (!isHit(i) && shadowA[i]) { rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = 0; rgba[i * 4 + 3] = mode === 'shadow' ? 140 : 80; }
  if (colorMode && s.outline !== 'none') {
    const src = rgba.slice(), oc = hex2rgb(s.outc);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (isHit(i)) continue;
      let j = -1;
      for (const k of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (k >= 0 && isHit(k)) { j = k; break; }
      if (j < 0) continue;
      if (s.outline === 'solid') { rgba[i * 4] = oc[0]; rgba[i * 4 + 1] = oc[1]; rgba[i * 4 + 2] = oc[2]; }
      else { rgba[i * 4] = src[j * 4] * 0.42; rgba[i * 4 + 1] = src[j * 4 + 1] * 0.42; rgba[i * 4 + 2] = src[j * 4 + 2] * 0.42; }
      rgba[i * 4 + 3] = 255;
    }
  }
  if (colorMode && s.snapPal) {
    for (let i = 0; i < n; i++) {
      if (rgba[i * 4 + 3] !== 255) continue;
      const c = prgb[nearestColor(prgb, rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]) - 1];
      rgba[i * 4] = c[0]; rgba[i * 4 + 1] = c[1]; rgba[i * 4 + 2] = c[2];
    }
  }
  return { W, H, rgba, depth, hitI, face, pid: pidB };
}

// Точка опоры (основание по центру) в пикселях кадра.
export function pivot(cam, vol) {
  const N = vol.N;
  return cam.project([N / 2, vol.minY, N / 2]).map(Math.round);
}

// Рендер объёма лучами (сетка W×H×D). Без DOM: страница, Worker, Node.
import { hex2rgb, nearestColor, makeRamp, paletteRamp } from './model.js';

export const MODES = ['lit', 'tones', 'flat', 'normal', 'depth', 'ao', 'mask', 'shadow'];
export const DEFAULTS = {
  cam: 'pixel', rot: 45, pitch: 30, ppu: 2, k: 1, h: 2, hm: 2, aa: false,
  mode: 'lit', nmode: 'face', srad: 2,
  laz: -40, lel: 45, amb: 30, steps: 4, dither: false, snapPal: false,
  ramp: 'gen', hue: 25, clean: true, cleanMin: 2,
  mat: '#b9b2a6', ao: 40, shadow: false, floorShadow: true,
  outline: 'ramp', outc: '#16141c', inner: true, rim: true, cleanup: false, flipg: false,
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const MASKC = [[230, 80, 60], [60, 150, 230], [90, 190, 90], [230, 190, 60], [170, 90, 200], [60, 200, 200], [240, 130, 180], [140, 140, 140]];

// Обход вокселей (Amanatides–Woo) в коробке lo..hi. hitOut: [idx, axis, stepSign, t].
function trace(occ, W, H, lo, hi, ox, oy, oz, dx, dy, dz, tStart, hitOut) {
  let t0 = tStart, t1 = Infinity, ax = -1;
  const o = [ox, oy, oz], d = [dx, dy, dz];
  for (let a = 0; a < 3; a++) {
    if (d[a] === 0) { if (o[a] < lo[a] || o[a] > hi[a]) return false; continue; }
    let ta = (lo[a] - o[a]) / d[a], tb = (hi[a] - o[a]) / d[a];
    if (ta > tb) { const q = ta; ta = tb; tb = q; }
    if (ta > t0) { t0 = ta; ax = a; }
    if (tb < t1) t1 = tb;
  }
  if (t1 <= t0) return false;
  const e = 1e-7, px = ox + dx * (t0 + e), py = oy + dy * (t0 + e), pz = oz + dz * (t0 + e);
  let ix = Math.min(hi[0] - 1, Math.max(lo[0], Math.floor(px))), iy = Math.min(hi[1] - 1, Math.max(lo[1], Math.floor(py))), iz = Math.min(hi[2] - 1, Math.max(lo[2], Math.floor(pz)));
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const tdx = dx ? Math.abs(1 / dx) : Infinity, tdy = dy ? Math.abs(1 / dy) : Infinity, tdz = dz ? Math.abs(1 / dz) : Infinity;
  let tmx = dx ? ((ix + (dx > 0 ? 1 : 0)) - px) / dx : Infinity, tmy = dy ? ((iy + (dy > 0 ? 1 : 0)) - py) / dy : Infinity, tmz = dz ? ((iz + (dz > 0 ? 1 : 0)) - pz) / dz : Infinity;
  let tc = 0, last = ax < 0 ? (Math.abs(dx) >= Math.abs(dy) && Math.abs(dx) >= Math.abs(dz) ? 0 : Math.abs(dy) >= Math.abs(dz) ? 1 : 2) : ax;
  const WH = W * H, lim = (hi[0] - lo[0]) + (hi[1] - lo[1]) + (hi[2] - lo[2]) + 3;
  for (let s = 0; s < lim; s++) {
    const idx = ix + W * iy + WH * iz;
    if (occ[idx]) { hitOut[0] = idx; hitOut[1] = last; hitOut[2] = last === 0 ? sx : last === 1 ? sy : sz; hitOut[3] = t0 + e + tc; return true; }
    if (tmx < tmy && tmx < tmz) { ix += sx; if (ix < lo[0] || ix >= hi[0]) return false; tc = tmx; tmx += tdx; last = 0; }
    else if (tmy < tmz) { iy += sy; if (iy < lo[1] || iy >= hi[1]) return false; tc = tmy; tmy += tdy; last = 1; }
    else { iz += sz; if (iz < lo[2] || iz >= hi[2]) return false; tc = tmz; tmz += tdz; last = 2; }
  }
  return false;
}

export function render(vol, cam, s, palette) {
  const { W: GW, H: GH, D: GD, occ, cx, cy, cz, pid } = vol, W = cam.W, H = cam.H, n = W * H;
  const rgba = new Uint8ClampedArray(n * 4), depth = new Float32Array(n).fill(NaN), hitI = new Int32Array(n).fill(-1);
  const face = new Int8Array(n), pidB = new Uint8Array(n), shadowA = new Uint8Array(n), lvlB = new Int16Array(n).fill(-1), matB = new Uint8Array(n);
  const wantBuf = !!s.buffers, nrmB = wantBuf ? new Float32Array(n * 3) : null, albB = wantBuf ? new Uint8Array(n * 3) : null;
  const prgb = palette.map(hex2rgb), mat = hex2rgb(s.mat);
  const d = cam.d, dn = cam.dirNorm, r = cam.r, u = cam.u, f = cam.f;
  const la = s.laz * Math.PI / 180, le = s.lel * Math.PI / 180, Lv = [Math.cos(le) * Math.sin(la), Math.sin(le), Math.cos(le) * Math.cos(la)];
  const Lw = [r[0] * Lv[0] + u[0] * Lv[1] - f[0] * Lv[2], r[1] * Lv[0] + u[1] * Lv[1] - f[1] * Lv[2], r[2] * Lv[0] + u[2] * Lv[1] - f[2] * Lv[2]];
  const amb = s.amb / 100, aoS = (s.ao || 0) / 100, sr = s.srad | 0, mode = s.mode;
  const C = [GW / 2, GH / 2, GD / 2], R = Math.hypot(GW, GH, GD) / 2, WH = GW * GH;
  const filled = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < GW && y < GH && z < GD && occ[x + GW * y + WH * z] !== 0;
  const bb = vol.bbox || [0, 0, 0, -1, -1, -1], lo = [bb[0], bb[1], bb[2]], hi = [bb[3] + 1, bb[4] + 1, bb[5] + 1];
  const o = [0, 0, 0], ob = [0, 0, 0], hp = [0, 0, 0], vp = [0, 0, 0], eb = [0, 0, 0], ec = [0, 0, 0], hit = [0, 0, 0, 0], sh = [0, 0, 0, 0], best = [0, 0, 0, 0];
  const needLight = mode === 'lit' || mode === 'shadow', colorMode = mode === 'lit' || mode === 'flat' || mode === 'tones';
  // ступени тона и рампы
  const L = Math.max(2, s.steps | 0 || 6), quant = (s.steps | 0) > 0 || s.ramp !== 'off';
  const ramps = new Map();
  const rampOf = ci => {
    if (ramps.has(ci)) return ramps.get(ci);
    let base = prgb[ci - 1] || mat; if ((base[0] | base[1] | base[2]) === 0) base = mat;
    let rp = null;
    if (s.ramp === 'pal' && ci > 0 && prgb[ci - 1]) { const pr = paletteRamp(prgb, ci - 1); if (pr) rp = Array.from({ length: L }, (_, i) => pr[Math.round(i / (L - 1) * (pr.length - 1))]); }
    if (!rp && s.ramp !== 'off') rp = makeRamp(base, L, s.hue ?? 25);
    if (!rp) { const mid = Math.round((L - 1) * 0.65); rp = Array.from({ length: L }, (_, i) => { const k = Math.min(1.35, (i + 1) / (mid + 1)); return [Math.min(255, base[0] * k), Math.min(255, base[1] * k), Math.min(255, base[2] * k)]; }); }
    ramps.set(ci, rp); return rp;
  };
  const midL = Math.round((L - 1) * 0.65);
  const levelOf = I => Math.max(0, Math.min(L - 1, Math.round(I * midL + (I > 1 ? (I - 1) * (L - 1 - midL) * 3 : 0))));
  const floorY = vol.minY;
  const aa = s.aa && cam.type === 'free';
  const subs = aa ? [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]] : [[0, 0]];
  let hx0 = W, hy0 = H, hx1 = -1, hy1 = -1;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const pi = py * W + px, q = pi * 4;
    let hits = 0; best[3] = Infinity;
    for (let si = 0; si < subs.length; si++) {
      cam.origin(px + subs[si][0], py + subs[si][1], o);
      if (vol.count && trace(occ, GW, GH, lo, hi, o[0], o[1], o[2], d[0], d[1], d[2], -Infinity, hit)) { hits++; if (hit[3] < best[3]) { best[0] = hit[0]; best[1] = hit[1]; best[2] = hit[2]; best[3] = hit[3]; ob[0] = o[0]; ob[1] = o[1]; ob[2] = o[2]; } }
    }
    if (aa ? hits < 2 : !hits) {
      if (s.floorShadow && vol.count && (colorMode || mode === 'shadow') && d[1] < 0) {
        cam.origin(px, py, o);
        const tg = (floorY - o[1]) / d[1], gx = o[0] + d[0] * tg, gz = o[2] + d[2] * tg;
        if (Math.abs(gx - C[0]) < GW * 0.8 && Math.abs(gz - C[2]) < GD * 0.8 && trace(occ, GW, GH, lo, hi, gx, floorY + 1e-3, gz, Lw[0], Lw[1], Lw[2], 1e-4, sh)) shadowA[pi] = 1;
      }
      continue;
    }
    const idx = best[0], axis = best[1], sg = best[2], t = best[3];
    const vx = idx % GW, vy = (idx / GW | 0) % GH, vz = idx / WH | 0;
    let nx = 0, ny = 0, nz = 0;
    if (axis === 0) nx = -sg; else if (axis === 1) ny = -sg; else nz = -sg;
    const fnx = nx, fny = ny, fnz = nz;
    if (s.nmode === 'slope') {
      let g0 = 0, g1 = 0, g2 = 0;
      for (let a = -sr; a <= sr; a++) for (let b = -sr; b <= sr; b++) for (let c = -sr; c <= sr; c++) { if (!(a | b | c) || !filled(vx + a, vy + b, vz + c)) continue; const w = 1 / (a * a + b * b + c * c); g0 -= a * w; g1 -= b * w; g2 -= c * w; }
      const gl = Math.hypot(g0, g1, g2);
      if (gl > 1e-3) { nx = nx * 0.3 + g0 / gl; ny = ny * 0.3 + g1 / gl; nz = nz * 0.3 + g2 / gl; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; }
    }
    const hx = ob[0] + d[0] * t, hy = ob[1] + d[1] * t, hz = ob[2] + d[2] * t;
    depth[pi] = (hx - C[0]) * -dn[0] + (hy - C[1]) * -dn[1] + (hz - C[2]) * -dn[2];
    if (px < hx0) hx0 = px; if (px > hx1) hx1 = px; if (py < hy0) hy0 = py; if (py > hy1) hy1 = py;
    hitI[pi] = idx; face[pi] = axis * 2 + (sg > 0 ? 1 : 0); pidB[pi] = pid[idx];
    let aoF = 1;
    if (aoS > 0 || mode === 'ao') {
      const qx = vx + fnx, qy = vy + fny, qz = vz + fnz, b = axis === 0 ? 1 : 0, c = axis === 2 ? 1 : 2;
      hp[0] = hx; hp[1] = hy; hp[2] = hz; vp[0] = vx; vp[1] = vy; vp[2] = vz;
      const fb = Math.min(1, Math.max(0, hp[b] - vp[b])), fc = Math.min(1, Math.max(0, hp[c] - vp[c])); let acc = 0;
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        eb[0] = eb[1] = eb[2] = 0; ec[0] = ec[1] = ec[2] = 0; eb[b] = 2 * i - 1; ec[c] = 2 * j - 1;
        const s1 = filled(qx + eb[0], qy + eb[1], qz + eb[2]), s2 = filled(qx + ec[0], qy + ec[1], qz + ec[2]), cr = filled(qx + eb[0] + ec[0], qy + eb[1] + ec[1], qz + eb[2] + ec[2]);
        acc += (s1 && s2 ? 0 : (3 - s1 - s2 - cr) / 3) * (i ? fb : 1 - fb) * (j ? fc : 1 - fc);
      }
      aoF = 1 - (mode === 'ao' ? 1 : aoS) * (1 - acc);
    }
    const vnx = nx * r[0] + ny * r[1] + nz * r[2], vny = nx * u[0] + ny * u[1] + nz * u[2], vnz = -(nx * f[0] + ny * f[1] + nz * f[2]);
    const ci = axis === 0 ? cx[idx] : axis === 1 ? cy[idx] : cz[idx], cidx = ci || occ[idx];
    if (wantBuf) { nrmB[pi * 3] = vnx; nrmB[pi * 3 + 1] = vny; nrmB[pi * 3 + 2] = vnz; let c0 = prgb[cidx - 1] || mat; if ((c0[0] | c0[1] | c0[2]) === 0) c0 = mat; albB[pi * 3] = c0[0]; albB[pi * 3 + 1] = c0[1]; albB[pi * 3 + 2] = c0[2]; }
    let R8 = 0, G8 = 0, B8 = 0, A8 = 255;
    if (mode === 'normal') { R8 = (vnx + 1) * 127.5; G8 = ((s.flipg ? -vny : vny) + 1) * 127.5; B8 = (vnz + 1) * 127.5; }
    else if (mode === 'depth') { const dv = Math.min(1, Math.max(0, 0.5 + depth[pi] / (2 * R))); R8 = G8 = B8 = 30 + dv * 225; }
    else if (mode === 'ao') { R8 = G8 = B8 = 255 * aoF; }
    else if (mode === 'mask') { const c = pid[idx] === 255 ? [255, 255, 255] : MASKC[(pid[idx] - 1) % MASKC.length]; R8 = c[0]; G8 = c[1]; B8 = c[2]; }
    else {
      let I = 1, lit = 1;
      if (needLight) {
        let dif = Math.max(0, nx * Lw[0] + ny * Lw[1] + nz * Lw[2]);
        if (s.shadow && dif > 0 && trace(occ, GW, GH, lo, hi, hx + fnx * 1e-3, hy + fny * 1e-3, hz + fnz * 1e-3, Lw[0], Lw[1], Lw[2], 1e-4, sh)) { dif = 0; lit = 0; }
        if (fnx * Lw[0] + fny * Lw[1] + fnz * Lw[2] <= 0) lit = 0;
        I = (amb + (1 - amb) * dif) * aoF * 1.15;
      } else if (mode === 'tones') I = (vny > 0.5 ? 1.12 : vnx < 0 ? 0.86 : 0.62) * aoF;
      else I = aoF;
      if (mode === 'shadow') { R8 = G8 = B8 = 0; A8 = lit ? 0 : 140; }
      else if (quant) {
        if (s.dither) I += (BAYER[(py & 3) * 4 + (px & 3)] / 16 - 0.5 + 1 / 32) / L;
        const lv = levelOf(I); lvlB[pi] = lv; matB[pi] = cidx;
        const c = rampOf(cidx)[lv]; R8 = c[0]; G8 = c[1]; B8 = c[2];
      } else { let c = prgb[cidx - 1] || mat; if ((c[0] | c[1] | c[2]) === 0) c = mat; R8 = c[0] * I; G8 = c[1] * I; B8 = c[2] * I; }
    }
    rgba[q] = R8; rgba[q + 1] = G8; rgba[q + 2] = B8; rgba[q + 3] = A8;
  }
  const isHit = i => hitI[i] >= 0;
  const NB = new Int32Array(4), nb4 = (x, y) => { NB[0] = x > 0 ? y * W + x - 1 : -1; NB[1] = x < W - 1 ? y * W + x + 1 : -1; NB[2] = y > 0 ? (y - 1) * W + x : -1; NB[3] = y < H - 1 ? (y + 1) * W + x : -1; return NB; };
  // постобработка только в рамке попаданий (+1 пиксель на контур)
  const X0 = Math.max(0, hx0 - 1), X1 = Math.min(W - 1, hx1 + 1), Y0 = Math.max(0, hy0 - 1), Y1 = Math.min(H - 1, hy1 + 1);
  const paint = i => { const c = rampOf(matB[i])[lvlB[i]]; rgba[i * 4] = c[0]; rgba[i * 4 + 1] = c[1]; rgba[i * 4 + 2] = c[2]; };
  // чистка силуэта: одиночные пиксели и дырки
  if (s.cleanup) {
    const h0 = hitI.slice();
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const i = y * W + x, on = Array.from(nb4(x, y)).filter(j => j >= 0 && h0[j] >= 0);
      if (h0[i] >= 0 && on.length <= 1) { hitI[i] = -1; depth[i] = NaN; lvlB[i] = -1; rgba[i * 4 + 3] = 0; }
      else if (h0[i] < 0 && on.length >= 3) { const j = on[0]; hitI[i] = h0[j]; depth[i] = depth[j]; face[i] = face[j]; pidB[i] = pidB[j]; lvlB[i] = lvlB[j]; matB[i] = matB[j]; for (let k = 0; k < 4; k++) rgba[i * 4 + k] = rgba[j * 4 + k]; }
    }
  }
  // светлая кромка сверху
  if (colorMode && quant && s.rim) {
    for (let y = Math.max(1, Y0); y <= Y1; y++) for (let x = X0; x <= X1; x++) { const i = y * W + x; if (lvlB[i] < 0 || face[i] >> 1 !== 1 || isHit(i - W)) continue; lvlB[i] = Math.min(L - 1, lvlB[i] + 1); paint(i); }
  }
  if (colorMode && s.inner) {
    const src = rgba.slice(), lv0 = lvlB.slice(), thr = 1.5;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const i = y * W + x; if (!isHit(i)) continue;
      for (const j of nb4(x, y)) {
        if (j < 0 || !isHit(j)) continue;
        if (depth[j] - depth[i] > thr || (pidB[j] !== pidB[i] && depth[j] > depth[i])) {
          if (quant && lv0[i] >= 0) { lvlB[i] = Math.max(0, lv0[i] - 2); paint(i); }
          else { rgba[i * 4] = src[i * 4] * 0.55; rgba[i * 4 + 1] = src[i * 4 + 1] * 0.55; rgba[i * 4 + 2] = src[i * 4 + 2] * 0.55; }
          break;
        }
      }
    }
  }
  // правила пиксель-арта: нет одиночных пикселей тона, кластеры не меньше cleanMin
  if (colorMode && quant && s.clean) {
    const m = Math.max(2, s.cleanMin | 0);
    for (let pass = 0; pass < 2; pass++) {
      const seen = new Uint8Array(n), stack = [], cl = [];
      for (let yy = Y0; yy <= Y1; yy++) for (let i0 = yy * W + X0; i0 <= yy * W + X1; i0++) {
        if (seen[i0] || lvlB[i0] < 0) continue;
        cl.length = 0; stack.push(i0); seen[i0] = 1;
        while (stack.length) { const i = stack.pop(); cl.push(i); const x = i % W, y = i / W | 0; for (const j of nb4(x, y)) if (j >= 0 && !seen[j] && lvlB[j] === lvlB[i0] && matB[j] === matB[i0]) { seen[j] = 1; stack.push(j); } }
        if (cl.length >= m) continue;
        const votes = new Map();
        for (const i of cl) { const x = i % W, y = i / W | 0; for (const j of nb4(x, y)) if (j >= 0 && lvlB[j] >= 0 && matB[j] === matB[i0] && lvlB[j] !== lvlB[i0]) votes.set(lvlB[j], (votes.get(lvlB[j]) || 0) + 1); }
        if (!votes.size) continue;
        let bl = -1, bv = -1; for (const [lv, v] of votes) if (v > bv || (v === bv && Math.abs(lv - lvlB[i0]) < Math.abs(bl - lvlB[i0]))) { bl = lv; bv = v; }
        for (const i of cl) { lvlB[i] = bl; paint(i); }
      }
    }
  }
  for (let i = 0; i < n; i++) if (!isHit(i) && shadowA[i]) { rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = 0; rgba[i * 4 + 3] = mode === 'shadow' ? 140 : 80; }
  if (colorMode && s.outline !== 'none') {
    const src = rgba.slice(), oc = hex2rgb(s.outc);
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const i = y * W + x; if (isHit(i)) continue;
      let j = -1; for (const k of nb4(x, y)) if (k >= 0 && isHit(k)) { j = k; break; } if (j < 0) continue;
      let c;
      if (s.outline === 'solid') c = oc;
      else if (s.outline === 'ramp' && quant && lvlB[j] >= 0) c = rampOf(matB[j])[0].map(v => v * 0.8);
      else c = [src[j * 4] * 0.42, src[j * 4 + 1] * 0.42, src[j * 4 + 2] * 0.42];
      rgba[i * 4] = c[0]; rgba[i * 4 + 1] = c[1]; rgba[i * 4 + 2] = c[2]; rgba[i * 4 + 3] = 255;
    }
  }
  if (colorMode && s.snapPal) for (let i = 0; i < n; i++) { if (rgba[i * 4 + 3] !== 255) continue; const c = prgb[nearestColor(prgb, rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]) - 1]; rgba[i * 4] = c[0]; rgba[i * 4 + 1] = c[1]; rgba[i * 4 + 2] = c[2]; }
  return { W, H, rgba, depth, hitI, face, pid: pidB, lvl: lvlB, mat: matB, nrm: nrmB, alb: albB };
}

// Одиночные пиксели тона внутри одного материала (для проверки правил).
export function isolatedTonePixels(out) {
  const { W, H, lvl, mat } = out; let n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (lvl[i] < 0) continue;
    let same = 0, nbs = 0;
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) { if (j < 0 || lvl[j] < 0 || mat[j] !== mat[i]) continue; nbs++; if (lvl[j] === lvl[i]) same++; }
    if (nbs >= 2 && !same) n++;
  }
  return n;
}
export function pivotPx(cam, vol) { return cam.project([vol.W / 2, vol.minY, vol.D / 2]).map(Math.round); }

// Свет как в игре: точечный источник над картой нормалей (координаты в пикселях кадра).
export function relight(buf, W, H, light, amb = 0.25, out) {
  const { nrm, alb, hitI } = buf, o = out || new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, q = i * 4; if (hitI[i] < 0) { o[q + 3] = 0; continue; }
    let lx = light[0] - x, ly = -(light[1] - y), lz = light[2]; const l = Math.hypot(lx, ly, lz) || 1; lx /= l; ly /= l; lz /= l;
    const dif = Math.max(0, nrm[i * 3] * lx + nrm[i * 3 + 1] * ly + nrm[i * 3 + 2] * lz), att = 1 / (1 + (l / (light[3] || 120)) ** 2), I = amb + (1 - amb) * dif * att * 1.6;
    o[q] = alb[i * 3] * I; o[q + 1] = alb[i * 3 + 1] * I; o[q + 2] = alb[i * 3 + 2] * I; o[q + 3] = 255;
  }
  return o;
}

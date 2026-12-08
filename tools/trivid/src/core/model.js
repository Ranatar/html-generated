// Модель Тривида v3: проект → кадры → части → виды; сборка объёма.
// Сетка W×H×D (X вправо, Y вверх, Z к зрителю; Z = D-1 — перед). Индекс вокселя: x + W*(y + H*z).
// Вид спереди: W столбцов × H строк, строка r сверху → Y = H-1-r.
// Вид сбоку (с +X): D столбцов × H строк, столбец u → Z = D-1-u.
// Вид сверху (с +Y): W столбцов × D строк, строка r → Z = r.

export const VIEWS = ['front', 'side', 'top'];
export const SIZES = [16, 24, 32, 48, 64, 96, 128];
export const MAXD = 128;
export const DEFAULT_PALETTE = ['#000000', '#3b3f46', '#8a8f98', '#d8d4cc', '#8c5a3c', '#c9874e', '#4f7a3a', '#3f6fb0', '#9a3f4a', '#e0c25a', '#ffffff'];
export const KINDS = ['views', 'lathe', 'extrude', 'prim'];
export const PRIMS = ['box', 'cylinder', 'sphere', 'cone', 'wedge'];

let uid = 1;
export const newId = () => 'p' + Date.now().toString(36) + (uid++).toString(36);

export const dimsOf = p => ({ W: p.W, H: p.H, D: p.D });
export function viewSize(dims, q) { const { W, H, D } = dims; return q === 'front' ? [W, H] : q === 'side' ? [D, H] : [W, D]; }
export function emptyViews(dims) { const o = {}; for (const q of VIEWS) { const [a, b] = viewSize(dims, q); o[q] = new Uint8Array(a * b); } return o; }
export function partData(dims) { return { off: [0, 0, 0], rot: [0, 0, 0], key: true, col: emptyViews(dims), ins: emptyViews(dims) }; }
export function cloneData(d) { return { off: d.off.slice(), rot: (d.rot || [0, 0, 0]).slice(), key: d.key !== false, col: mapViews(d.col, a => a.slice()), ins: mapViews(d.ins, a => a.slice()) }; }
export function mapViews(v, fn) { return { front: fn(v.front, 'front'), side: fn(v.side, 'side'), top: fn(v.top, 'top') }; }
export function defaultMeta(dims, o = {}) {
  return {
    id: o.id || newId(), name: o.name || 'Часть', mode: o.mode || 'add', kind: o.kind || 'views', visible: true, locked: false,
    mirror: false, rot90: 0, rep: { n: 1, step: [0, 0, 0] }, pivot: [dims.W / 2, dims.H / 2, dims.D / 2], bevel: 0,
    ext: { view: 'front', from: 0, to: Math.max(0, Math.round(dims.D / 4)) },
    prim: { type: 'box', size: [Math.round(dims.W / 2), Math.round(dims.H / 2), Math.round(dims.D / 2)], pos: [dims.W / 2, dims.H / 4, dims.D / 2], c: 1 },
  };
}
export function cloneMeta(m) { return JSON.parse(JSON.stringify(m)); }
export function newProject(W = 32, H = W, D = W) {
  const dims = { W, H, D }, meta = defaultMeta(dims, { name: 'Основа' });
  return { W, H, D, palette: DEFAULT_PALETTE.slice(), fps: 8, sym: false, loop: true, ease: 'smooth', parts: [meta], frames: [{ data: { [meta.id]: partData(dims) }, edits: new Map() }] };
}
export function cloneFrame(f) { const data = {}; for (const k in f.data) data[k] = cloneData(f.data[k]); return { data, edits: new Map(f.edits) }; }
export function cloneProject(p) { return { ...p, palette: p.palette.slice(), parts: p.parts.map(cloneMeta), frames: p.frames.map(cloneFrame) }; }
export function addPart(p, opts = {}) {
  const dims = dimsOf(p), src = opts.from ? p.parts.find(m => m.id === opts.from) : null;
  const meta = src ? { ...cloneMeta(src), id: newId(), name: opts.name || src.name + ' — копия' } : defaultMeta(dims, { name: opts.name || 'Часть ' + (p.parts.length + 1) });
  if (opts.kind) meta.kind = opts.kind; if (opts.mode) meta.mode = opts.mode;
  p.parts.push(meta);
  for (const f of p.frames) f.data[meta.id] = src ? cloneData(f.data[src.id]) : partData(dims);
  return meta;
}
export function removePart(p, id) { if (p.parts.length < 2) return false; p.parts = p.parts.filter(x => x.id !== id); for (const f of p.frames) delete f.data[id]; return true; }
export const nonEmpty = a => { for (let i = 0; i < a.length; i++) if (a[i]) return true; return false; };

// ---------- ключевые кадры ----------
const easeFn = (t, kind) => kind === 'linear' ? t : t * t * (3 - 2 * t);
export function resolveTransform(p, fi, id) {
  const fr = p.frames, d = fr[fi].data[id];
  if (!d || d.key !== false) return { off: d ? d.off : [0, 0, 0], rot: d ? (d.rot || [0, 0, 0]) : [0, 0, 0] };
  const n = fr.length; let a = -1, b = -1;
  for (let k = 1; k < n; k++) { const j = p.loop ? (fi - k + n) % n : fi - k; if (j < 0) break; if (fr[j].data[id] && fr[j].data[id].key !== false) { a = j; break; } }
  for (let k = 1; k < n; k++) { const j = p.loop ? (fi + k) % n : fi + k; if (j >= n) break; if (fr[j].data[id] && fr[j].data[id].key !== false) { b = j; break; } }
  if (a < 0 && b < 0) return { off: d.off, rot: d.rot || [0, 0, 0] };
  if (a < 0) a = b; if (b < 0) b = a;
  const A = fr[a].data[id], B = fr[b].data[id];
  const da = (fi - a + n) % n || n, span = ((b - a + n) % n) || n, t = a === b ? 0 : easeFn(Math.min(1, da / span), p.ease);
  const lerp = (u, v) => u.map((x, i) => x + (v[i] - x) * t);
  return { off: lerp(A.off, B.off).map(Math.round), rot: lerp(A.rot || [0, 0, 0], B.rot || [0, 0, 0]) };
}

// ---------- воксели части в её сетке: cb(x, y, z, colZ, colX, colY) ----------
export function partVoxels(dims, meta, d, cb) {
  const { W, H, D } = dims, kind = meta.kind || 'views';
  const F = d.col.front, S = d.col.side, T = d.col.top, IF = d.ins.front, IS = d.ins.side, IT = d.ins.top;
  if (kind === 'prim') {
    const P = meta.prim, [sw, sh, sd] = P.size, [px, py, pz] = P.pos, c = P.c || 1;
    const x0 = Math.max(0, Math.floor(px - sw / 2)), x1 = Math.min(W - 1, Math.ceil(px + sw / 2)), y0 = Math.max(0, Math.floor(py - sh / 2)), y1 = Math.min(H - 1, Math.ceil(py + sh / 2)), z0 = Math.max(0, Math.floor(pz - sd / 2)), z1 = Math.min(D - 1, Math.ceil(pz + sd / 2));
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u = (x + .5 - px) / (sw / 2), v = (y + .5 - py) / (sh / 2), w = (z + .5 - pz) / (sd / 2);
      if (Math.abs(u) > 1 || Math.abs(v) > 1 || Math.abs(w) > 1) continue;
      let ok = true;
      if (P.type === 'cylinder') ok = u * u + w * w <= 1;
      else if (P.type === 'sphere') ok = u * u + v * v + w * w <= 1;
      else if (P.type === 'cone') { const r = (1 - v) / 2; ok = u * u + w * w <= r * r * 1.0001; }
      else if (P.type === 'wedge') ok = (v + 1) / 2 <= Math.max((1 - w) / 2, 1 / sh);
      if (ok) cb(x, y, z, c, c, c);
    }
    return;
  }
  if (kind === 'extrude') {
    const E = meta.ext, q = E.view, A = d.col[q], from = Math.max(0, E.from | 0), to = Math.max(from, E.to | 0), [vw, vh] = viewSize(dims, q);
    for (let r = 0; r < vh; r++) for (let c = 0; c < vw; c++) {
      const v = A[r * vw + c]; if (!v) continue;
      for (let k = from; k <= to; k++) {
        if (q === 'front') { const z = D - 1 - k; if (z >= 0) cb(c, H - 1 - r, z, v, v, v); }
        else if (q === 'side') { const x = W - 1 - k; if (x >= 0) cb(x, H - 1 - r, D - 1 - c, v, v, v); }
        else { const y = H - 1 - k; if (y >= 0) cb(c, y, r, v, v, v); }
      }
    }
    return;
  }
  const fe = nonEmpty(F), se = nonEmpty(S), te = nonEmpty(T);
  if (kind === 'lathe') {
    if (!fe) return;
    const hx = W / 2, hz = D / 2;
    for (let y = 0; y < H; y++) {
      const r0 = (H - 1 - y) * W;
      for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
        const r = Math.hypot(x + 0.5 - hx, z + 0.5 - hz), xr = Math.floor(hx + r); if (xr >= W) continue;
        const v = F[r0 + xr] || F[r0 + W - 1 - xr]; if (!v) continue;
        let tv = 0;
        if (te) { tv = T[z * W + x]; if (!tv || y > H - 1 - IT[z * W + x]) continue; }
        cb(x, y, z, v, v, te ? tv : v);
      }
    }
    return;
  }
  if (!fe && !se && !te) return;
  for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) {
    const rf = (H - 1 - y) * W, si = (H - 1 - y) * D + D - 1 - z, sv = S[si];
    if (se && !sv) continue;
    for (let x = 0; x < W; x++) {
      let fv = 0, tv = 0;
      if (fe) { fv = F[rf + x]; if (!fv || z > D - 1 - IF[rf + x]) continue; }
      if (se && x > W - 1 - IS[si]) continue;
      if (te) { tv = T[z * W + x]; if (!tv || y > H - 1 - IT[z * W + x]) continue; }
      cb(x, y, z, fe ? fv : se ? sv : tv, se ? sv : fe ? fv : tv, te ? tv : fe ? fv : sv);
    }
  }
}

// Кэш локальных наборов по частям: ключ — размеры, форма части и хэш её видов.
const LCACHE = new WeakMap();
function viewsHash(d) {
  let h = 2166136261;
  for (const q of VIEWS) for (const a of [d.col[q], d.ins[q]]) { for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a[i], 16777619); h = Math.imul(h ^ 255, 16777619); }
  return h >>> 0;
}
function cachedLocal(dims, meta, d) {
  const key = dims.W + 'x' + dims.H + 'x' + dims.D + '|' + JSON.stringify([meta.kind, meta.mirror, meta.rot90, meta.bevel, meta.ext, meta.prim]) + '|' + viewsHash(d);
  const c = LCACHE.get(d); if (c && c.key === key) return c.L;
  const L = localSet(dims, meta, d); LCACHE.set(d, { key, L }); return L;
}
// Локальный набор вокселей части с зеркалом, поворотом на 90° и фаской.
function localSet(dims, meta, d) {
  const { W, H, D } = dims, M = W * H * D, oz = new Uint8Array(M), ox = new Uint8Array(M), oy = new Uint8Array(M);
  const rot = ((meta.rot90 | 0) % 4 + 4) % 4, cx = W / 2, cz = D / 2, pr = emptyViews(dims);
  partVoxels(dims, meta, d, (x, y, z, c0, c1, c2) => {
    pr.front[(H - 1 - y) * W + x] = 1; pr.side[(H - 1 - y) * D + D - 1 - z] = 1; pr.top[z * W + x] = 1;
    if (meta.mirror) x = W - 1 - x;
    let X = x, Z = z, a = c1;
    if (rot) {
      const u = x + .5 - cx, w = z + .5 - cz;
      const [ru, rw] = rot === 1 ? [w, -u] : rot === 2 ? [-u, -w] : [-w, u];
      X = Math.floor(ru + cx); Z = Math.floor(rw + cz);
      if (rot !== 2) { a = c0; c0 = c1; }
      if (X < 0 || Z < 0 || X >= W || Z >= D) return;
    }
    const i = X + W * (y + H * Z); oz[i] = c0; ox[i] = a; oy[i] = c2;
  });
  for (let it = 0; it < (meta.bevel | 0); it++) {
    const rm = [], e = (X, Y, Z) => X < 0 || Y < 0 || Z < 0 || X >= W || Y >= H || Z >= D || !oz[X + W * (Y + H * Z)];
    for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = x + W * (y + H * z); if (!oz[i]) continue;
      if ((e(x - 1, y, z) || e(x + 1, y, z)) + (e(x, y - 1, z) || e(x, y + 1, z)) + (e(x, y, z - 1) || e(x, y, z + 1)) >= 2) rm.push(i);
    }
    for (const i of rm) oz[i] = ox[i] = oy[i] = 0;
  }
  const bb = [W, H, D, -1, -1, -1];
  for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) { const r = W * (y + H * z); for (let x = 0; x < W; x++) if (oz[r + x]) { if (x < bb[0]) bb[0] = x; if (y < bb[1]) bb[1] = y; if (z < bb[2]) bb[2] = z; if (x > bb[3]) bb[3] = x; if (y > bb[4]) bb[4] = y; if (z > bb[5]) bb[5] = z; } }
  return { oz, ox, oy, pr, bb };
}
// R = Ry · Rx · Rz (градусы)
export function rotMatrix(r) {
  const [a, b, c] = r.map(v => v * Math.PI / 180), cx = Math.cos(a), sx = Math.sin(a), cy = Math.cos(b), sy = Math.sin(b), cz = Math.cos(c), sz = Math.sin(c);
  const Rx = [1, 0, 0, 0, cx, -sx, 0, sx, cx], Ry = [cy, 0, sy, 0, 1, 0, -sy, 0, cy], Rz = [cz, -sz, 0, sz, cz, 0, 0, 0, 1];
  const mul = (A, B) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return o; };
  return mul(Ry, mul(Rx, Rz));
}

// Собрать объём кадра. opts.solo — показать одну часть.
export function buildVolume(p, frameIndex = 0, opts = {}) {
  const dims = dimsOf(p), { W, H, D } = dims, M = W * H * D, f = p.frames[frameIndex];
  const occ = new Uint8Array(M), cx = new Uint8Array(M), cy = new Uint8Array(M), cz = new Uint8Array(M), pid = new Uint8Array(M), dead = {};
  p.parts.forEach((meta, pi) => {
    const d = f.data[meta.id]; if (!d) return;
    const L = cachedLocal(dims, meta, d);
    if (meta.kind === 'views' || meta.kind === 'lathe') {
      const dm = emptyViews(dims);
      for (const q of VIEWS) { if (meta.kind === 'lathe' && q === 'side') continue; const c = d.col[q], m = dm[q], P = L.pr[q]; for (let i = 0; i < c.length; i++) if (c[i] && !P[i]) m[i] = 1; }
      dead[meta.id] = dm;
    }
    if (!(opts.solo ? opts.solo === meta.id : meta.visible)) return;
    const add = meta.mode !== 'sub', { off, rot } = resolveTransform(p, frameIndex, meta.id);
    const n = Math.max(1, Math.min(64, (meta.rep && meta.rep.n) | 0 || 1)), st = (meta.rep && meta.rep.step) || [0, 0, 0];
    const put = (i, a, b, c) => { if (add) { occ[i] = a; cz[i] = a; cx[i] = b; cy[i] = c; pid[i] = pi + 1; } else occ[i] = cx[i] = cy[i] = cz[i] = pid[i] = 0; };
    if (!rot.some(v => Math.abs(v) > 1e-6)) {
      const b = L.bb; if (b[3] < 0) return;
      for (let k = 0; k < n; k++) {
        const dx = off[0] + k * st[0], dy = off[1] + k * st[1], dz = off[2] + k * st[2];
        for (let z = b[2]; z <= b[5]; z++) { const Z = z + dz; if (Z < 0 || Z >= D) continue;
          for (let y = b[1]; y <= b[4]; y++) { const Y = y + dy; if (Y < 0 || Y >= H) continue;
            for (let x = b[0]; x <= b[3]; x++) { const i = x + W * (y + H * z); if (!L.oz[i]) continue; const X = x + dx; if (X < 0 || X >= W) continue; put(X + W * (Y + H * Z), L.oz[i], L.ox[i], L.oy[i]); } } }
      }
    } else {
      const R = rotMatrix(rot), pv = meta.pivot || [W / 2, H / 2, D / 2];
      // мировая ось, вдоль которой смотрит локальная ось a → обратное соответствие для цвета граней
      const inv = [0, 1, 2];
      for (let a = 0; a < 3; a++) { const col = [R[a], R[3 + a], R[6 + a]]; let b = 0; for (let j = 1; j < 3; j++) if (Math.abs(col[j]) > Math.abs(col[b])) b = j; inv[b] = a; }
      const pick = (a, i) => a === 0 ? L.ox[i] : a === 1 ? L.oy[i] : L.oz[i];
      const b = L.bb; if (b[3] < 0) return;
      for (let k = 0; k < n; k++) {
        const t = [off[0] + k * st[0], off[1] + k * st[1], off[2] + k * st[2]];
        // мировая рамка: углы локальной рамки после поворота (мир = R·(л − p) + p + t)
        const wb = [W, H, D, -1, -1, -1];
        for (const cxl of [b[0], b[3] + 1]) for (const cyl of [b[1], b[4] + 1]) for (const czl of [b[2], b[5] + 1]) {
          const u = cxl - pv[0], v = cyl - pv[1], w = czl - pv[2], wp = [R[0] * u + R[1] * v + R[2] * w + pv[0] + t[0], R[3] * u + R[4] * v + R[5] * w + pv[1] + t[1], R[6] * u + R[7] * v + R[8] * w + pv[2] + t[2]];
          for (let a = 0; a < 3; a++) { wb[a] = Math.min(wb[a], Math.floor(wp[a]) - 1); wb[a + 3] = Math.max(wb[a + 3], Math.ceil(wp[a]) + 1); }
        }
        const X0 = Math.max(0, wb[0]), Y0 = Math.max(0, wb[1]), Z0 = Math.max(0, wb[2]), X1 = Math.min(W - 1, wb[3]), Y1 = Math.min(H - 1, wb[4]), Z1 = Math.min(D - 1, wb[5]);
        for (let Z = Z0; Z <= Z1; Z++) for (let Y = Y0; Y <= Y1; Y++) for (let X = X0; X <= X1; X++) {
          const u = X + .5 - t[0] - pv[0], v = Y + .5 - t[1] - pv[1], w = Z + .5 - t[2] - pv[2];
          const lx = Math.floor(R[0] * u + R[3] * v + R[6] * w + pv[0]), ly = Math.floor(R[1] * u + R[4] * v + R[7] * w + pv[1]), lz = Math.floor(R[2] * u + R[5] * v + R[8] * w + pv[2]);
          if (lx < 0 || ly < 0 || lz < 0 || lx >= W || ly >= H || lz >= D) continue;
          const i = lx + W * (ly + H * lz); if (!L.oz[i]) continue;
          put(X + W * (Y + H * Z), pick(inv[2], i), pick(inv[0], i), pick(inv[1], i));
        }
      }
    }
  });
  for (const [i, v] of f.edits) { if (i < 0 || i >= M) continue; if (v) { occ[i] = cx[i] = cy[i] = cz[i] = v; if (!pid[i]) pid[i] = 255; } else occ[i] = cx[i] = cy[i] = cz[i] = pid[i] = 0; }
  let count = 0; const bb = [W, H, D, -1, -1, -1], proj = emptyViews(dims);
  for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!occ[x + W * (y + H * z)]) continue;
    count++; if (x < bb[0]) bb[0] = x; if (y < bb[1]) bb[1] = y; if (z < bb[2]) bb[2] = z; if (x > bb[3]) bb[3] = x; if (y > bb[4]) bb[4] = y; if (z > bb[5]) bb[5] = z;
    proj.front[(H - 1 - y) * W + x] = 1; proj.side[(H - 1 - y) * D + D - 1 - z] = 1; proj.top[z * W + x] = 1;
  }
  return { W, H, D, occ, cx, cy, cz, pid, count, minY: count ? bb[1] : 0, bbox: count ? bb : null, dead, proj };
}
export function asymmetry(vol) {
  const { W, H, D, occ } = vol; let n = 0;
  for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) for (let x = 0; x < W / 2; x++) if ((occ[x + W * (y + H * z)] !== 0) !== (occ[W - 1 - x + W * (y + H * z)] !== 0)) n++;
  return n;
}
// Пиксель вида части → индекс в мировой проекции того же вида (для кальки).
export function localToWorldProj(dims, q, off, lx, ly) {
  const [ox, oy, oz] = off, [vw, vh] = viewSize(dims, q); let a, b;
  if (q === 'front') { a = lx + ox; b = ly - oy; } else if (q === 'side') { a = lx - oz; b = ly - oy; } else { a = lx + ox; b = ly + oz; }
  return a < 0 || b < 0 || a >= vw || b >= vh ? -1 : b * vw + a;
}
// Воксель → пиксели видов (для подсветки)
export function voxelToViews(dims, idx) {
  const { W, H, D } = dims, x = idx % W, y = (idx / W | 0) % H, z = idx / (W * H) | 0;
  return { x, y, z, front: [x, H - 1 - y], side: [D - 1 - z, H - 1 - y], top: [x, z] };
}
const DEPTH_AX = { front: 2, side: 0, top: 1 };
export function resampleProject(p, W1, H1 = W1, D1 = W1) {
  const d0 = dimsOf(p), d1 = { W: W1, H: H1, D: D1 }, k = [W1 / d0.W, H1 / d0.H, D1 / d0.D];
  const rs = (a, q, ins) => {
    const [aw, ah] = viewSize(d0, q), [bw, bh] = viewSize(d1, q), o = new Uint8Array(bw * bh), kk = k[DEPTH_AX[q]];
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const v = a[(y * ah / bh | 0) * aw + (x * aw / bw | 0)]; o[y * bw + x] = ins ? Math.min(255, Math.round(v * kk)) : v; }
    return o;
  };
  for (const f of p.frames) {
    for (const id in f.data) { const d = f.data[id]; d.col = mapViews(d.col, (a, q) => rs(a, q, false)); d.ins = mapViews(d.ins, (a, q) => rs(a, q, true)); d.off = d.off.map((v, i) => Math.round(v * k[i])); }
    const e = new Map();
    for (const [i, v] of f.edits) { const x = i % d0.W, y = (i / d0.W | 0) % d0.H, z = i / (d0.W * d0.H) | 0; e.set(Math.floor(x * k[0]) + W1 * (Math.floor(y * k[1]) + H1 * Math.floor(z * k[2])), v); }
    f.edits = e;
  }
  for (const m of p.parts) {
    m.pivot = m.pivot.map((v, i) => v * k[i]); m.rep.step = m.rep.step.map((v, i) => Math.round(v * k[i]));
    m.prim.size = m.prim.size.map((v, i) => Math.max(1, Math.round(v * k[i]))); m.prim.pos = m.prim.pos.map((v, i) => v * k[i]);
    const dk = k[DEPTH_AX[m.ext.view]]; m.ext.from = Math.round(m.ext.from * dk); m.ext.to = Math.round(m.ext.to * dk);
  }
  p.W = W1; p.H = H1; p.D = D1;
}

export const hex2rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export const rgb2hex = (r, g, b) => '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
export function nearestColor(prgb, r, g, b) {
  let best = 1, bd = 1e12;
  for (let j = 0; j < prgb.length; j++) { const p = prgb[j], d = (p[0] - r) ** 2 * 0.3 + (p[1] - g) ** 2 * 0.59 + (p[2] - b) ** 2 * 0.11; if (d < bd) { bd = d; best = j + 1; } }
  return best;
}

// ---------- рампы тона (OKLCH) ----------
const srgb2lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lin2srgb = v => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
export function rgb2oklch([r, g, b]) {
  const R = srgb2lin(r), G = srgb2lin(g), B = srgb2lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  return [L, Math.hypot(a, bb), Math.atan2(bb, a) * 180 / Math.PI];
}
export function oklch2rgb([L, C, h]) {
  const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [lin2srgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), lin2srgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), lin2srgb(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)];
}
const hueToward = (h, target, t) => h + (((target - h + 540) % 360) - 180) * t;
// Рампа из levels ступеней: 0 — самая тёмная; исходный цвет стоит около двух третей высоты.
export function makeRamp(rgb, levels = 5, shift = 25) {
  const [L, C, h] = rgb2oklch(rgb), out = [], mid = Math.round((levels - 1) * 0.65);
  for (let i = 0; i < levels; i++) {
    const t = (i - mid) / Math.max(1, levels - 1);
    const Li = Math.min(0.97, Math.max(0.12, L + t * 0.55));
    const hi = t < 0 ? hueToward(h, 265, Math.min(1, -t * shift / 45)) : hueToward(h, 75, Math.min(1, t * shift / 60));
    const Ci = C * (t < 0 ? 1 + (-t) * 0.25 : 1 - t * 0.35) + (C < 0.02 ? Math.abs(t) * 0.03 * shift / 25 : 0);
    out.push(i === mid ? rgb.slice() : oklch2rgb([Li, Ci, hi]));
  }
  return out;
}
// Рампа из палитры: цвета близкого оттенка по светлоте; меньше трёх — null.
export function paletteRamp(prgb, idx) {
  const base = rgb2oklch(prgb[idx]);
  const near = prgb.map((c, i) => ({ c, i, o: rgb2oklch(c) })).filter(e => {
    if (e.o[1] < 0.03 && base[1] < 0.03) return true; if (e.o[1] < 0.03 || base[1] < 0.03) return false;
    return Math.abs(((e.o[2] - base[2] + 540) % 360) - 180) < 40;
  }).sort((a, b) => a.o[0] - b.o[0]);
  return near.length >= 3 ? near.map(e => e.c) : null;
}

// ---------- примеры ----------
function rect(a, w, x0, y0, x1, y1, v = 1) { const h = a.length / w; for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) a[y * w + x] = v; }
function ell(a, w, cx, cy, rx, ry, v = 1) { const h = a.length / w; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) a[y * w + x] = v; }
const D0 = (p, m) => p.frames[0].data[m.id];
export const EXAMPLES = { chair: 'Стул', rotunda: 'Ротонда', man: 'Человечек из частей', table: 'Стол: ножка-повтор', house: 'Дом со скатной крышей', walker: 'Шагающий: ключевые кадры' };
export function example(name) {
  const p = newProject(32), N = 32, m0 = p.parts[0], d0 = D0(p, m0);
  if (name === 'chair') {
    const F = d0.col.front, S = d0.col.side, T = d0.col.top; m0.name = 'Стул';
    rect(F, N, 8, 6, 23, 19, 5); rect(F, N, 11, 9, 20, 15, 0); rect(F, N, 8, 20, 9, 29, 5); rect(F, N, 22, 20, 23, 29, 5);
    rect(S, N, 22, 6, 23, 29, 5); rect(S, N, 8, 18, 23, 19, 5); rect(S, N, 8, 20, 9, 29, 5); rect(T, N, 8, 8, 23, 23, 6);
  } else if (name === 'rotunda') {
    m0.name = 'Стены';
    for (const q of ['front', 'side']) { const a = d0.col[q]; rect(a, N, 4, 10, 27, 26, 4); rect(a, N, 3, 8, 28, 9, 4); rect(a, N, 9, 16, 22, 26, 0); ell(a, N, 16, 16, 6.5, 6.5, 0); rect(a, N, 2, 27, 29, 29, 3); }
    ell(d0.col.top, N, 16, 16, 13.95, 13.95, 4);
    const dome = addPart(p, { name: 'Купол', kind: 'lathe' }), dd = D0(p, dome);
    ell(dd.col.front, N, 16, 8, 11, 7, 8); rect(dd.col.front, N, 0, 8, 31, 31, 0); rect(dd.col.front, N, 15, 0, 16, 1, 10);
  } else if (name === 'man') {
    m0.name = 'Туловище';
    const F = d0.col.front, S = d0.col.side, T = d0.col.top;
    rect(F, N, 11, 10, 20, 20, 8); rect(S, N, 13, 10, 18, 20, 8); ell(T, N, 16, 16, 5.2, 3.2, 8);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = (x + .5 - 16) / 2.1, Y = -(y + .5 - 14.6) / 2.1, a = X * X + Y * Y - 1; if (a * a * a - X * X * Y * Y * Y <= 0) F[y * N + x] = 9; }
    const head = addPart(p, { name: 'Голова', kind: 'lathe' }), hd = D0(p, head);
    ell(hd.col.front, N, 16, 5.5, 3.6, 3.8, 4); rect(hd.col.front, N, 15, 9, 16, 9, 4);
    const arm = addPart(p, { name: 'Левая рука' }), ad = D0(p, arm);
    rect(ad.col.front, N, 8, 10, 10, 19, 8); rect(ad.col.side, N, 14, 10, 17, 19, 8);
    const arm2 = addPart(p, { from: arm.id, name: 'Правая рука' }); arm2.mirror = true;
    const legs = addPart(p, { name: 'Ноги' }), ld = D0(p, legs);
    rect(ld.col.front, N, 11, 21, 14, 30, 2); rect(ld.col.front, N, 17, 21, 20, 30, 2); rect(ld.col.side, N, 13, 21, 18, 30, 2);
    p.sym = true;
  } else if (name === 'table') {
    m0.name = 'Столешница'; m0.kind = 'prim'; Object.assign(m0.prim, { type: 'box', size: [24, 2, 16], pos: [16, 18, 16], c: 5 });
    const leg = addPart(p, { name: 'Ножки спереди', kind: 'prim' }); Object.assign(leg.prim, { type: 'box', size: [2, 17, 2], pos: [6, 8.5, 22], c: 5 }); leg.rep = { n: 2, step: [20, 0, 0] };
    const leg2 = addPart(p, { from: leg.id, name: 'Ножки сзади' }); leg2.rep = { n: 2, step: [20, 0, 0] }; leg2.prim.pos = [6, 8.5, 10];
    const vase = addPart(p, { name: 'Ваза', kind: 'lathe' }), vd = D0(p, vase);
    ell(vd.col.front, N, 16, 27, 2.6, 3.2, 8); rect(vd.col.front, N, 15, 22, 16, 24, 8); vd.off = [0, 18, 0];
  } else if (name === 'house') {
    m0.name = 'Стены';
    const F = d0.col.front, S = d0.col.side, T = d0.col.top;
    rect(F, N, 6, 16, 25, 30, 4); rect(F, N, 9, 19, 12, 23, 7); rect(F, N, 19, 19, 22, 23, 7); rect(F, N, 14, 22, 17, 30, 5);
    rect(S, N, 8, 16, 23, 30, 4); rect(S, N, 13, 19, 18, 23, 7); rect(T, N, 6, 8, 25, 23, 4);
    const roof = addPart(p, { name: 'Крыша: градиент глубины' }), rd = D0(p, roof);
    rect(rd.col.front, N, 4, 6, 27, 15, 9); rect(rd.col.top, N, 4, 5, 27, 26, 9);
    for (let z = 5; z <= 26; z++) { const dist = Math.abs(z + .5 - 16), ins = 6 + Math.max(0, Math.round(dist - 0.5)); for (let x = 4; x <= 27; x++) rd.ins.top[z * N + x] = ins; }
    const chim = addPart(p, { name: 'Труба', kind: 'prim' }); Object.assign(chim.prim, { type: 'box', size: [3, 8, 3], pos: [21.5, 24, 12.5], c: 3 });
  } else if (name === 'walker') {
    p.fps = 8; m0.name = 'Тело';
    rect(d0.col.front, N, 12, 9, 19, 19, 7); rect(d0.col.side, N, 13, 9, 18, 19, 7); ell(d0.col.top, N, 16, 16, 4.2, 3.2, 7);
    const head = addPart(p, { name: 'Голова', kind: 'prim' }); Object.assign(head.prim, { type: 'sphere', size: [7, 7, 7], pos: [16, 26, 16], c: 4 });
    const leg = addPart(p, { name: 'Левая нога' }), ld = D0(p, leg);
    rect(ld.col.front, N, 12, 20, 14, 31, 2); rect(ld.col.side, N, 14, 20, 17, 31, 2); leg.pivot = [13, 12, 16];
    const leg2 = addPart(p, { from: leg.id, name: 'Правая нога' }); leg2.mirror = true; leg2.pivot = [19, 12, 16];
    const arm = addPart(p, { name: 'Левая рука' }), ad = D0(p, arm);
    rect(ad.col.front, N, 9, 10, 11, 18, 7); rect(ad.col.side, N, 14, 10, 17, 18, 7); arm.pivot = [10, 21, 16];
    const arm2 = addPart(p, { from: arm.id, name: 'Правая рука' }); arm2.mirror = true; arm2.pivot = [22, 21, 16];
    for (let i = 1; i < 8; i++) p.frames.push(cloneFrame(p.frames[0]));
    const sw = [[leg, 28], [leg2, -28], [arm, -24], [arm2, 24]];
    p.frames.forEach((f, i) => {
      for (const [m, a] of sw) { f.data[m.id].key = i === 0 || i === 4; f.data[m.id].rot = [i === 4 ? -a : a, 0, 0]; }
      const bob = i % 4 === 2 ? 1 : 0; f.data[m0.id].off = [0, bob, 0]; f.data[head.id].off = [0, bob, 0];
      for (const m of [arm, arm2]) f.data[m.id].off = [0, bob, 0];
    });
  }
  return p;
}

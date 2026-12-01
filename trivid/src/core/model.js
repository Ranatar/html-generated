// Модель Тривида: проект → кадры → части → виды; сборка объёма.
// Оси: X вправо, Y вверх, Z к зрителю (Z = N-1 — перед).
// Вид спереди: столбец x, строка r сверху → Y = N-1-r.
// Вид сбоку (справа, с +X): столбец u → Z = N-1-u.
// Вид сверху (с +Y): строка r → Z = r, столбец x.

export const VIEWS = ['front', 'side', 'top'];
export const SIZES = [16, 24, 32, 48, 64];
export const DEFAULT_PALETTE = ['#000000', '#3b3f46', '#8a8f98', '#d8d4cc', '#8c5a3c', '#c9874e', '#4f7a3a', '#3f6fb0', '#9a3f4a', '#e0c25a', '#ffffff'];

let uid = 1;
export const newId = () => 'p' + Date.now().toString(36) + (uid++).toString(36);

export function emptyViews(N) {
  return { front: new Uint8Array(N * N), side: new Uint8Array(N * N), top: new Uint8Array(N * N) };
}
export function partData(N) { return { off: [0, 0, 0], col: emptyViews(N), ins: emptyViews(N) }; }
export function cloneData(d) {
  return { off: d.off.slice(), col: mapViews(d.col, a => a.slice()), ins: mapViews(d.ins, a => a.slice()) };
}
export function mapViews(v, fn) { return { front: fn(v.front, 'front'), side: fn(v.side, 'side'), top: fn(v.top, 'top') }; }

export function newProject(N = 32) {
  const id = newId();
  return {
    N, palette: DEFAULT_PALETTE.slice(), fps: 8, sym: false,
    parts: [{ id, name: 'Основа', mode: 'add', kind: 'views', visible: true }],
    frames: [{ data: { [id]: partData(N) }, edits: new Map() }],
  };
}
export function cloneFrame(f) {
  const data = {};
  for (const k in f.data) data[k] = cloneData(f.data[k]);
  return { data, edits: new Map(f.edits) };
}
export function cloneProject(p) {
  return { ...p, palette: p.palette.slice(), parts: p.parts.map(x => ({ ...x })), frames: p.frames.map(cloneFrame) };
}
export function addPart(p, opts = {}) {
  const id = newId();
  const meta = { id, name: opts.name || 'Часть ' + (p.parts.length + 1), mode: opts.mode || 'add', kind: opts.kind || 'views', visible: true };
  p.parts.push(meta);
  for (const f of p.frames) f.data[id] = opts.from ? cloneData(f.data[opts.from]) : partData(p.N);
  return meta;
}
export function removePart(p, id) {
  if (p.parts.length < 2) return false;
  p.parts = p.parts.filter(x => x.id !== id);
  for (const f of p.frames) delete f.data[id];
  return true;
}

export const nonEmpty = a => { for (let i = 0; i < a.length; i++) if (a[i]) return true; return false; };

// Перебор вокселей одной части в её собственной сетке (до смещения).
// cb(x, y, z, colZ, colX, colY)
export function partVoxels(N, kind, d, cb) {
  const F = d.col.front, S = d.col.side, T = d.col.top, IF = d.ins.front, IS = d.ins.side, IT = d.ins.top;
  const fe = nonEmpty(F), se = nonEmpty(S), te = nonEmpty(T);
  if (kind === 'lathe') {
    if (!fe) return;
    const h = N / 2;
    for (let y = 0; y < N; y++) {
      const r0 = (N - 1 - y) * N;
      for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
        const r = Math.hypot(x + 0.5 - h, z + 0.5 - h);
        const xr = Math.floor(h + r);
        if (xr >= N) continue;
        const xl = N - 1 - xr;
        const v = F[r0 + xr] || F[r0 + xl];
        if (!v) continue;
        let tv = 0;
        if (te) { tv = T[z * N + x]; if (!tv || y > N - 1 - IT[z * N + x]) continue; }
        cb(x, y, z, v, v, te ? tv : v);
      }
    }
    return;
  }
  if (!fe && !se && !te) return;
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) {
    const r0 = (N - 1 - y) * N, si = r0 + N - 1 - z;
    const sv = S[si];
    if (se && (!sv)) continue;
    for (let x = 0; x < N; x++) {
      let fv = 0, tv = 0;
      if (fe) { fv = F[r0 + x]; if (!fv || z > N - 1 - IF[r0 + x]) continue; }
      if (se && x > N - 1 - IS[si]) continue;
      if (te) { tv = T[z * N + x]; if (!tv || y > N - 1 - IT[z * N + x]) continue; }
      const cz = fe ? fv : se ? sv : tv, cx = se ? sv : fe ? fv : tv, cy = te ? tv : fe ? fv : sv;
      cb(x, y, z, cz, cx, cy);
    }
  }
}

// Собрать объём кадра. Возвращает массивы N³ (индекс x + N*(y + N*z)).
export function buildVolume(p, frameIndex = 0) {
  const N = p.N, M = N * N * N, f = p.frames[frameIndex];
  const occ = new Uint8Array(M), cx = new Uint8Array(M), cy = new Uint8Array(M), cz = new Uint8Array(M), pid = new Uint8Array(M);
  const dead = {}; // id → {front, side, top} маски «мёртвых» пикселей
  p.parts.forEach((meta, pi) => {
    const d = f.data[meta.id];
    if (!d) return;
    const pr = emptyViews(N);
    const [ox, oy, oz] = d.off, add = meta.mode !== 'sub';
    partVoxels(N, meta.kind, d, (x, y, z, c0, c1, c2) => {
      pr.front[(N - 1 - y) * N + x] = 1; pr.side[(N - 1 - y) * N + N - 1 - z] = 1; pr.top[z * N + x] = 1;
      if (!meta.visible) return;
      const X = x + ox, Y = y + oy, Z = z + oz;
      if (X < 0 || Y < 0 || Z < 0 || X >= N || Y >= N || Z >= N) return;
      const i = X + N * (Y + N * Z);
      if (add) { occ[i] = c0; cz[i] = c0; cx[i] = c1; cy[i] = c2; pid[i] = pi + 1; }
      else { occ[i] = 0; cx[i] = cy[i] = cz[i] = pid[i] = 0; }
    });
    const dm = emptyViews(N);
    for (const q of VIEWS) {
      if (meta.kind === 'lathe' && q === 'side') continue;
      const c = d.col[q], m = dm[q], P = pr[q];
      for (let i = 0; i < c.length; i++) if (c[i] && !P[i]) m[i] = 1;
    }
    dead[meta.id] = dm;
  });
  for (const [i, v] of f.edits) {
    if (i < 0 || i >= M) continue;
    if (v) { occ[i] = cx[i] = cy[i] = cz[i] = v; if (!pid[i]) pid[i] = 255; }
    else { occ[i] = cx[i] = cy[i] = cz[i] = pid[i] = 0; }
  }
  let count = 0, minY = N;
  const proj = emptyViews(N);
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (!occ[x + N * (y + N * z)]) continue;
    count++; if (y < minY) minY = y;
    proj.front[(N - 1 - y) * N + x] = 1; proj.side[(N - 1 - y) * N + N - 1 - z] = 1; proj.top[z * N + x] = 1;
  }
  return { N, occ, cx, cy, cz, pid, count, minY: count ? minY : 0, dead, proj };
}

// Несимметричных по X вокселей.
export function asymmetry(vol) {
  const { N, occ } = vol; let n = 0;
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N / 2; x++) {
    const a = occ[x + N * (y + N * z)] !== 0, b = occ[N - 1 - x + N * (y + N * z)] !== 0;
    if (a !== b) n++;
  }
  return n;
}

// Перевод пикселя вида части в мировые координаты проекции (для кальки).
// Возвращает индекс в массиве проекции того же вида или -1.
export function localToWorldProj(N, q, off, lx, ly) {
  const [ox, oy, oz] = off;
  let a, b;
  if (q === 'front') { a = lx + ox; b = ly - oy; }
  else if (q === 'side') { a = lx - oz; b = ly - oy; }
  else { a = lx + ox; b = ly + oz; }
  if (a < 0 || b < 0 || a >= N || b >= N) return -1;
  return b * N + a;
}

export function resampleProject(p, n1) {
  const n0 = p.N;
  const rs = a => { const o = new Uint8Array(n1 * n1); for (let y = 0; y < n1; y++) for (let x = 0; x < n1; x++) o[y * n1 + x] = a[(y * n0 / n1 | 0) * n0 + (x * n0 / n1 | 0)]; return o; };
  const rsIns = a => { const o = rs(a); const k = n1 / n0; for (let i = 0; i < o.length; i++) o[i] = Math.min(n1 - 1, Math.round(o[i] * k)); return o; };
  for (const f of p.frames) {
    for (const id in f.data) {
      const d = f.data[id];
      d.col = mapViews(d.col, rs); d.ins = mapViews(d.ins, rsIns);
      d.off = d.off.map(v => Math.round(v * n1 / n0));
    }
    const e = new Map();
    for (const [i, v] of f.edits) {
      const x = i % n0, y = (i / n0 | 0) % n0, z = i / (n0 * n0) | 0;
      const X = Math.floor(x * n1 / n0), Y = Math.floor(y * n1 / n0), Z = Math.floor(z * n1 / n0);
      e.set(X + n1 * (Y + n1 * Z), v);
    }
    f.edits = e;
  }
  p.N = n1;
}

export const hex2rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export const rgb2hex = (r, g, b) => '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
export function nearestColor(prgb, r, g, b) {
  let best = 1, bd = 1e12;
  for (let j = 0; j < prgb.length; j++) {
    const p = prgb[j], d = (p[0] - r) ** 2 * 0.3 + (p[1] - g) ** 2 * 0.59 + (p[2] - b) ** 2 * 0.11;
    if (d < bd) { bd = d; best = j + 1; }
  }
  return best;
}

// ---------- примеры ----------
function rect(a, N, x0, y0, x1, y1, v = 1) { for (let y = Math.max(0, y0); y <= Math.min(N - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(N - 1, x1); x++) a[y * N + x] = v; }
function ell(a, N, cx, cy, rx, ry, v = 1) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) a[y * N + x] = v; }

export function example(name) {
  const p = newProject(32), N = 32, id0 = p.parts[0].id, d0 = p.frames[0].data[id0];
  if (name === 'chair') {
    const F = d0.col.front, S = d0.col.side, T = d0.col.top;
    rect(F, N, 8, 6, 23, 19); rect(F, N, 11, 9, 20, 15, 0); rect(F, N, 8, 20, 9, 29); rect(F, N, 22, 20, 23, 29);
    rect(S, N, 22, 6, 23, 29); rect(S, N, 8, 18, 23, 19); rect(S, N, 8, 20, 9, 29); rect(T, N, 8, 8, 23, 23);
    p.parts[0].name = 'Стул';
  } else if (name === 'rotunda') {
    p.parts[0].name = 'Стены';
    for (const q of ['front', 'side']) { const a = d0.col[q]; rect(a, N, 4, 10, 27, 26); rect(a, N, 3, 8, 28, 9); rect(a, N, 9, 16, 22, 26, 0); ell(a, N, 16, 16, 6.5, 6.5, 0); rect(a, N, 2, 27, 29, 29); }
    ell(d0.col.top, N, 16, 16, 13.95, 13.95);
    const dome = addPart(p, { name: 'Купол', kind: 'lathe' }), dd = p.frames[0].data[dome.id];
    ell(dd.col.front, N, 16, 8, 11, 7); rect(dd.col.front, N, 0, 8, 31, 31, 0); rect(dd.col.front, N, 15, 0, 16, 1, 1);
    for (let i = 0; i < N * N; i++) if (dd.col.front[i]) dd.col.front[i] = 8;
  } else if (name === 'man') {
    p.parts[0].name = 'Туловище';
    const F = d0.col.front, S = d0.col.side, T = d0.col.top;
    rect(F, N, 11, 10, 20, 20, 8); rect(S, N, 13, 10, 18, 20, 8); ell(T, N, 16, 16, 5.2, 3.2, 8);
    const h = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = (x + .5 - 16) / 2.1, Y = -(y + .5 - 14.6) / 2.1, a = X * X + Y * Y - 1; if (a * a * a - X * X * Y * Y * Y <= 0) F[y * N + x] = 9; }
    const head = addPart(p, { name: 'Голова', kind: 'lathe' }), hd = p.frames[0].data[head.id];
    ell(hd.col.front, N, 16, 5.5, 3.6, 3.8, 4); rect(hd.col.front, N, 15, 9, 16, 9, 4);
    const arms = addPart(p, { name: 'Руки' }), ad = p.frames[0].data[arms.id];
    rect(ad.col.front, N, 8, 10, 10, 19, 8); rect(ad.col.front, N, 21, 10, 23, 19, 8); rect(ad.col.side, N, 14, 10, 17, 19, 8);
    const legs = addPart(p, { name: 'Ноги' }), ld = p.frames[0].data[legs.id];
    rect(ld.col.front, N, 11, 21, 14, 30, 2); rect(ld.col.front, N, 17, 21, 20, 30, 2); rect(ld.col.side, N, 13, 21, 18, 30, 2);
    p.sym = true;
  }
  return p;
}

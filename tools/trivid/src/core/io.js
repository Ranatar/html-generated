// Ввод-вывод без DOM: проект JSON v2, чертёж, ZIP, PNG, GIF, .vox, .obj, .gltf, лист JSON, палитры .gpl.
import { VIEWS, SIZES, MAXD, KINDS, PRIMS, DEFAULT_PALETTE, emptyViews, partData, defaultMeta, viewSize, hex2rgb, rgb2hex, nearestColor, nonEmpty } from './model.js';

// ---------- base64 и RLE ----------
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function b64enc(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 3) {
    const a = u8[i], b = u8[i + 1], c = u8[i + 2], n = a << 16 | (b || 0) << 8 | (c || 0);
    s += B64[n >> 18 & 63] + B64[n >> 12 & 63] + (i + 1 < u8.length ? B64[n >> 6 & 63] : '=') + (i + 2 < u8.length ? B64[n & 63] : '=');
  }
  return s;
}
export function b64dec(s) {
  s = s.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor(s.length * 3 / 4)); let j = 0;
  for (let i = 0; i < s.length; i += 4) {
    const n = B64.indexOf(s[i]) << 18 | B64.indexOf(s[i + 1]) << 12 | (s[i + 2] ? B64.indexOf(s[i + 2]) : 0) << 6 | (s[i + 3] ? B64.indexOf(s[i + 3]) : 0);
    out[j++] = n >> 16 & 255; if (s[i + 2]) out[j++] = n >> 8 & 255; if (s[i + 3]) out[j++] = n & 255;
  }
  return out.subarray(0, j);
}
export function rleEnc(a) {
  const o = [];
  for (let i = 0; i < a.length;) { const v = a[i]; let k = 1; while (i + k < a.length && a[i + k] === v && k < 255) k++; o.push(k, v); i += k; }
  return Uint8Array.from(o);
}
export function rleDec(b, len) {
  const o = new Uint8Array(len); let j = 0;
  for (let i = 0; i + 1 < b.length && j < len; i += 2) { o.fill(b[i + 1], j, Math.min(len, j + b[i])); j += b[i]; }
  return o;
}
const packA = a => b64enc(rleEnc(a)), unpackA = (s, len) => rleDec(b64dec(s || ''), len);

// ---------- проект ----------
export function serialize(p, extra = {}) {
  return {
    format: 'trivid', version: 3, W: p.W, H: p.H, D: p.D, palette: p.palette, fps: p.fps, sym: !!p.sym, loop: p.loop !== false, ease: p.ease || 'smooth',
    parts: p.parts.map(m => JSON.parse(JSON.stringify(m))),
    frames: p.frames.map(f => ({
      data: Object.fromEntries(Object.entries(f.data).map(([id, d]) => [id, {
        off: d.off, rot: d.rot || [0, 0, 0], key: d.key !== false,
        col: Object.fromEntries(VIEWS.map(q => [q, packA(d.col[q])])), ins: Object.fromEntries(VIEWS.map(q => [q, packA(d.ins[q])])),
      }])),
      edits: [...f.edits],
    })),
    ...extra,
  };
}
const okHex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const num = (v, d, lo, hi) => { v = +v; return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
const okDim = v => (v | 0) >= 8 && (v | 0) <= MAXD && (v | 0) % 2 === 0;
export function parseProject(o) {
  if (!o || o.format !== 'trivid') throw new Error('Это не проект Тривида');
  const W = o.W ?? o.N, H = o.H ?? o.N, D = o.D ?? o.N;
  if (!okDim(W) || !okDim(H) || !okDim(D)) throw new Error('Неверный размер сетки');
  const dims = { W: W | 0, H: H | 0, D: D | 0 };
  const palette = Array.isArray(o.palette) && o.palette.length ? o.palette.slice(0, 64).map(c => okHex(c) ? c.toLowerCase() : '#000000') : DEFAULT_PALETTE.slice();
  const base = { ...dims, palette, fps: Math.max(1, Math.min(60, o.fps | 0 || 8)), sym: !!o.sym, loop: o.loop !== false, ease: o.ease === 'linear' ? 'linear' : 'smooth' };
  if (o.version === 1 || !o.version) {
    const meta = defaultMeta(dims, { name: 'Основа' }), d = partData(dims), N = dims.W;
    for (const q of VIEWS) { const s = String(o.views?.[q] || ''); for (let i = 0; i < N * N; i++) d.col[q][i] = parseInt(s[i] || '0', 16) || 0; }
    return { project: { ...base, parts: [meta], frames: [{ data: { [meta.id]: d }, edits: new Map() }] }, view: o.view };
  }
  const parts = (o.parts || []).map(m => {
    const dm = defaultMeta(dims, { id: String(m.id), name: String(m.name || 'Часть').slice(0, 60) });
    dm.mode = m.mode === 'sub' ? 'sub' : 'add'; dm.kind = KINDS.includes(m.kind) ? m.kind : 'views'; dm.visible = m.visible !== false; dm.locked = !!m.locked;
    dm.mirror = !!m.mirror; dm.rot90 = (m.rot90 | 0) & 3; dm.bevel = Math.max(0, Math.min(8, m.bevel | 0));
    if (m.rep) dm.rep = { n: Math.max(1, Math.min(64, m.rep.n | 0 || 1)), step: (m.rep.step || [0, 0, 0]).slice(0, 3).map(v => num(v, 0, -MAXD, MAXD) | 0) };
    if (m.pivot) dm.pivot = m.pivot.slice(0, 3).map((v, i) => num(v, dm.pivot[i], -MAXD, 2 * MAXD));
    if (m.ext) dm.ext = { view: VIEWS.includes(m.ext.view) ? m.ext.view : 'front', from: num(m.ext.from, 0, 0, MAXD) | 0, to: num(m.ext.to, 0, 0, MAXD) | 0 };
    if (m.prim) dm.prim = { type: PRIMS.includes(m.prim.type) ? m.prim.type : 'box', size: (m.prim.size || []).slice(0, 3).map((v, i) => num(v, dm.prim.size[i], 1, MAXD)), pos: (m.prim.pos || []).slice(0, 3).map((v, i) => num(v, dm.prim.pos[i], -MAXD, 2 * MAXD)), c: Math.max(1, Math.min(palette.length, m.prim.c | 0 || 1)) };
    return dm;
  });
  if (!parts.length) throw new Error('В проекте нет частей');
  const frames = (o.frames || []).map(f => {
    const data = {};
    for (const m of parts) {
      const s = f.data?.[m.id], d = partData(dims);
      if (s) {
        d.off = Array.isArray(s.off) ? s.off.slice(0, 3).map(v => num(v, 0, -MAXD, MAXD) | 0) : [0, 0, 0];
        d.rot = Array.isArray(s.rot) ? s.rot.slice(0, 3).map(v => num(v, 0, -720, 720)) : [0, 0, 0];
        d.key = s.key !== false;
        for (const q of VIEWS) { const [a, b] = viewSize(dims, q); d.col[q] = unpackA(s.col?.[q], a * b); d.ins[q] = unpackA(s.ins?.[q], a * b); }
        for (const q of VIEWS) for (let i = 0; i < d.col[q].length; i++) if (d.col[q][i] > palette.length) d.col[q][i] = 1;
      }
      data[m.id] = d;
    }
    const edits = new Map(), M = dims.W * dims.H * dims.D;
    for (const e of (Array.isArray(f.edits) ? f.edits : [])) { const i = e[0] | 0, v = e[1] | 0; if (i >= 0 && i < M && v >= 0 && v <= palette.length) edits.set(i, v); }
    return { data, edits };
  });
  if (!frames.length) throw new Error('В проекте нет кадров');
  return { project: { ...base, parts, frames }, view: o.view };
}

// ---------- чертёж: (W+D)×(D+H), сверху слева — вид сверху, снизу слева — спереди, снизу справа — сбоку ----------
const org = ({ W, D }) => ({ top: [0, 0], front: [0, D], side: [W, D] });
export function layoutRGBA(dims, d, palette) {
  const { W, H, D } = dims, w = W + D, h = D + H, px = new Uint8ClampedArray(w * h * 4), prgb = palette.map(hex2rgb), O = org(dims);
  for (let y = 0; y < D; y++) for (let x = W; x < w; x++) { const i = (y * w + x) * 4; px[i] = 255; px[i + 2] = 255; px[i + 3] = 255; }
  for (const q of VIEWS) { const [ox, oy] = O[q], [vw, vh] = viewSize(dims, q); for (let y = 0; y < vh; y++) for (let x = 0; x < vw; x++) { const v = d.col[q][y * vw + x]; if (!v) continue; const c = prgb[v - 1], i = ((oy + y) * w + ox + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255; } }
  return { w, h, data: px };
}
// Возвращает {dims, col}. Если dims не подходят по размеру, а картинка квадратная и чётная — считается кубом.
export function layoutFromRGBA(img, palette, dims) {
  let g = dims && img.w === dims.W + dims.D && img.h === dims.D + dims.H ? dims : null;
  if (!g) { if (img.w !== img.h || img.w % 2) throw new Error('Размер чертежа не подходит к сетке: нужен (W+D)×(D+H) или квадрат 2N×2N'); const N = img.w / 2; g = { W: N, H: N, D: N }; }
  const col = emptyViews(g), prgb = palette.map(hex2rgb), A = img.data, O = org(g);
  for (const q of VIEWS) { const [ox, oy] = O[q], [vw, vh] = viewSize(g, q); for (let y = 0; y < vh; y++) for (let x = 0; x < vw; x++) { const i = ((oy + y) * img.w + ox + x) * 4; if (A[i + 3] < 128) continue; if (A[i] === 255 && A[i + 1] === 0 && A[i + 2] === 255) continue; col[q][y * vw + x] = nearestColor(prgb, A[i], A[i + 1], A[i + 2]); } }
  return { dims: g, col };
}
// Силуэт из картинки в размер вида: альфа или порог яркости; цвета — ближайшие из палитры или один цвет.
export function silhouetteFromRGBA(img, vw, vh, palette, opts = {}) {
  const out = new Uint8Array(vw * vh), prgb = palette.map(hex2rgb), A = img.data;
  let hasAlpha = false; for (let i = 3; i < A.length; i += 4) if (A[i] < 250) { hasAlpha = true; break; }
  const s = Math.min(vw / img.w, vh / img.h), ox = Math.floor((vw - img.w * s) / 2), oy = Math.floor(vh - img.h * s);
  for (let y = 0; y < vh; y++) for (let x = 0; x < vw; x++) {
    const sx = Math.floor((x - ox + .5) / s), sy = Math.floor((y - oy + .5) / s); if (sx < 0 || sy < 0 || sx >= img.w || sy >= img.h) continue;
    const i = (sy * img.w + sx) * 4, lum = 0.3 * A[i] + 0.59 * A[i + 1] + 0.11 * A[i + 2];
    if (hasAlpha ? A[i + 3] < 128 : lum > (opts.threshold ?? 200)) continue;
    out[y * vw + x] = opts.color ? opts.color : nearestColor(prgb, A[i], A[i + 1], A[i + 2]);
  }
  return out;
}

// ---------- CRC, ZIP ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(u8, start = 0, end = u8.length, crc = 0xFFFFFFFF) { for (let i = start; i < end; i++) crc = CRC[(crc ^ u8[i]) & 255] ^ (crc >>> 8); return crc; }
const crcDone = c => (c ^ 0xFFFFFFFF) >>> 0;
const enc = s => new TextEncoder().encode(s);
export function zip(files) {
  const parts = [], cd = []; let off = 0;
  for (const f of files) {
    const name = enc(f.name), data = typeof f.data === 'string' ? enc(f.data) : f.data, c = crcDone(crc32(data));
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint32(14, c, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true);
    parts.push(new Uint8Array(h.buffer), name, data);
    const e = new DataView(new ArrayBuffer(46));
    e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(8, 0x0800, true);
    e.setUint32(16, c, true); e.setUint32(20, data.length, true); e.setUint32(24, data.length, true); e.setUint16(28, name.length, true); e.setUint32(42, off, true);
    cd.push(new Uint8Array(e.buffer), name);
    off += 30 + name.length + data.length;
  }
  const cdLen = cd.reduce((a, b) => a + b.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdLen, true); end.setUint32(16, off, true);
  return concat([...parts, ...cd, new Uint8Array(end.buffer)]);
}
export function unzip(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), out = [];
  let i = 0;
  while (i + 30 <= u8.length && dv.getUint32(i, true) === 0x04034b50) {
    const method = dv.getUint16(i + 8, true), size = dv.getUint32(i + 18, true), nl = dv.getUint16(i + 26, true), xl = dv.getUint16(i + 28, true);
    const name = new TextDecoder().decode(u8.subarray(i + 30, i + 30 + nl)), s = i + 30 + nl + xl;
    out.push({ name, method, data: u8.subarray(s, s + size) }); i = s + size;
  }
  return out;
}
export function concat(arrs) { const n = arrs.reduce((a, b) => a + b.length, 0), o = new Uint8Array(n); let j = 0; for (const a of arrs) { o.set(a, j); j += a.length; } return o; }

// ---------- PNG (deflate/inflate передаются извне: zlib в Node, своё на странице) ----------
export function pngEncode(w, h, rgba, deflate) {
  const raw = new Uint8Array((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; raw.set(rgba.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1); }
  const chunk = (type, data) => {
    const b = new Uint8Array(12 + data.length), dv = new DataView(b.buffer);
    dv.setUint32(0, data.length); b.set(enc(type), 4); b.set(data, 8); dv.setUint32(8 + data.length, crcDone(crc32(b, 4, 8 + data.length))); return b;
  };
  const ih = new DataView(new ArrayBuffer(13)); ih.setUint32(0, w); ih.setUint32(4, h); ih.setUint8(8, 8); ih.setUint8(9, 6);
  return concat([Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', new Uint8Array(ih.buffer)), chunk('IDAT', deflate(raw)), chunk('IEND', new Uint8Array(0))]);
}
export function pngDecode(u8, inflate) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let i = 8, w = 0, h = 0, bd = 0, ct = 0, il = 0, plte = null, trns = null; const idat = [];
  while (i < u8.length) {
    const len = dv.getUint32(i), type = String.fromCharCode(...u8.subarray(i + 4, i + 8)), data = u8.subarray(i + 8, i + 8 + len);
    if (type === 'IHDR') { w = dv.getUint32(i + 8); h = dv.getUint32(i + 12); bd = u8[i + 16]; ct = u8[i + 17]; il = u8[i + 20]; }
    else if (type === 'PLTE') plte = data; else if (type === 'tRNS') trns = data; else if (type === 'IDAT') idat.push(data); else if (type === 'IEND') break;
    i += 12 + len;
  }
  if (bd !== 8 || il) throw new Error('Поддерживаются PNG 8 бит без чересстрочности');
  const ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ct], bpp = ch, raw = inflate(concat(idat)), stride = w * bpp, out = new Uint8ClampedArray(w * h * 4);
  const cur = new Uint8Array(stride), prev = new Uint8Array(stride);
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0, b = prev[x], c = x >= bpp ? prev[x - bpp] : 0;
      let v = row[x];
      if (ft === 1) v += a; else if (ft === 2) v += b; else if (ft === 3) v += (a + b) >> 1;
      else if (ft === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[x] = v & 255;
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (ct === 6) { out[o] = cur[x * 4]; out[o + 1] = cur[x * 4 + 1]; out[o + 2] = cur[x * 4 + 2]; out[o + 3] = cur[x * 4 + 3]; }
      else if (ct === 2) { out[o] = cur[x * 3]; out[o + 1] = cur[x * 3 + 1]; out[o + 2] = cur[x * 3 + 2]; out[o + 3] = 255; }
      else if (ct === 3) { const k = cur[x]; out[o] = plte[k * 3]; out[o + 1] = plte[k * 3 + 1]; out[o + 2] = plte[k * 3 + 2]; out[o + 3] = trns && k < trns.length ? trns[k] : 255; }
      else if (ct === 0) { out[o] = out[o + 1] = out[o + 2] = cur[x]; out[o + 3] = 255; }
      else { out[o] = out[o + 1] = out[o + 2] = cur[x * 2]; out[o + 3] = cur[x * 2 + 1]; }
    }
    prev.set(cur);
  }
  return { w, h, data: out };
}

// ---------- GIF (анимация поворота) ----------
// frames: [{data: rgba}] одного размера. Прозрачность — индекс 0.
export function gifEncode(w, h, frames, delayCs) {
  const map = new Map(), pal = [[0, 0, 0]];
  let shift = 0;
  const key = (r, g, b) => ((r >> shift) << 16) | ((g >> shift) << 8) | (b >> shift);
  for (;;) {
    map.clear(); pal.length = 1; let over = false;
    for (const f of frames) { const D = f.data; for (let i = 0; i < D.length; i += 4) { if (D[i + 3] < 128) continue; const k = key(D[i], D[i + 1], D[i + 2]); if (!map.has(k)) { if (pal.length >= 256) { over = true; break; } map.set(k, pal.length); pal.push([D[i], D[i + 1], D[i + 2]]); } } if (over) break; }
    if (!over) break; shift++;
  }
  const out = [], b = v => out.push(v & 255), w16 = v => { b(v); b(v >> 8); };
  for (const c of 'GIF89a') b(c.charCodeAt(0));
  w16(w); w16(h); b(0xF7); b(0); b(0);
  for (let i = 0; i < 256; i++) { const c = pal[i] || [0, 0, 0]; b(c[0]); b(c[1]); b(c[2]); }
  b(0x21); b(0xFF); b(11); for (const c of 'NETSCAPE2.0') b(c.charCodeAt(0)); b(3); b(1); w16(0); b(0);
  for (const f of frames) {
    b(0x21); b(0xF9); b(4); b(0x09); w16(delayCs); b(0); b(0);
    b(0x2C); w16(0); w16(0); w16(w); w16(h); b(0);
    const idx = new Uint8Array(w * h), D = f.data;
    for (let i = 0; i < w * h; i++) idx[i] = D[i * 4 + 3] < 128 ? 0 : map.get(key(D[i * 4], D[i * 4 + 1], D[i * 4 + 2]));
    lzw(idx, 8, out);
  }
  b(0x3B);
  return Uint8Array.from(out);
}
function lzw(idx, minSize, out) {
  out.push(minSize);
  const clear = 1 << minSize, eoi = clear + 1, bytes = [];
  let size = minSize + 1, next = eoi + 1, dict = new Map(), bits = 0, acc = 0;
  const emit = c => { acc |= c << bits; bits += size; while (bits >= 8) { bytes.push(acc & 255); acc >>= 8; bits -= 8; } };
  emit(clear);
  let w = idx[0];
  for (let i = 1; i < idx.length; i++) {
    const k = idx[i], wk = w * 256 + k;
    if (dict.has(wk)) { w = dict.get(wk); continue; }
    emit(w);
    if (next < 4096) { dict.set(wk, next++); if (next > (1 << size) && size < 12) size++; }
    else { emit(clear); dict = new Map(); size = minSize + 1; next = eoi + 1; }
    w = k;
  }
  emit(w); emit(eoi); if (bits) bytes.push(acc & 255);
  for (let i = 0; i < bytes.length; i += 255) { const n = Math.min(255, bytes.length - i); out.push(n); for (let j = 0; j < n; j++) out.push(bytes[i + j]); }
  out.push(0);
}

// ---------- MagicaVoxel .vox (Z вверх) ----------
export function voxWrite(vol, palette) {
  const { W, H, D, occ } = vol, xyzi = [];
  for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = occ[x + W * (y + H * z)]; if (v) xyzi.push(x, D - 1 - z, y, Math.min(255, v)); }
  const prgb = palette.map(hex2rgb);
  const chunk = (id, content) => { const h = new DataView(new ArrayBuffer(12)); for (let i = 0; i < 4; i++) h.setUint8(i, id.charCodeAt(i)); h.setUint32(4, content.length, true); h.setUint32(8, 0, true); return concat([new Uint8Array(h.buffer), content]); };
  const u32 = (...v) => { const b = new DataView(new ArrayBuffer(4 * v.length)); v.forEach((x, i) => b.setUint32(i * 4, x, true)); return new Uint8Array(b.buffer); };
  const rgba = new Uint8Array(1024);
  for (let i = 0; i < 255; i++) { const c = prgb[i] || [200, 200, 200]; rgba.set([c[0], c[1], c[2], 255], i * 4); }
  const kids = concat([chunk('SIZE', u32(W, D, H)), chunk('XYZI', concat([u32(xyzi.length / 4), Uint8Array.from(xyzi)])), chunk('RGBA', rgba)]);
  const main = new DataView(new ArrayBuffer(12)); 'MAIN'.split('').forEach((c, i) => main.setUint8(i, c.charCodeAt(0))); main.setUint32(8, kids.length, true);
  const hdr = new DataView(new ArrayBuffer(8)); 'VOX '.split('').forEach((c, i) => hdr.setUint8(i, c.charCodeAt(0))); hdr.setUint32(4, 150, true);
  return concat([new Uint8Array(hdr.buffer), new Uint8Array(main.buffer), kids]);
}
// .vox → три силуэта с цветом ближайшего к зрителю вокселя; сетка — ближайшая чётная по каждой оси.
export function voxRead(u8, palette) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (String.fromCharCode(...u8.subarray(0, 4)) !== 'VOX ') throw new Error('Это не файл .vox');
  let sx = 0, sy = 0, sz = 0, pts = null, pal = null;
  const walk = (s, e) => { while (s + 12 <= e) { const id = String.fromCharCode(...u8.subarray(s, s + 4)), n = dv.getUint32(s + 4, true), m = dv.getUint32(s + 8, true), c = s + 12;
    if (id === 'SIZE' && !pts) { sx = dv.getUint32(c, true); sy = dv.getUint32(c + 4, true); sz = dv.getUint32(c + 8, true); }
    else if (id === 'XYZI' && !pts) { const k = dv.getUint32(c, true); pts = u8.subarray(c + 4, c + 4 + k * 4); }
    else if (id === 'RGBA') pal = u8.subarray(c, c + 1024);
    if (id === 'MAIN') walk(c + n, c + n + m); s = c + n + m; } };
  walk(8, u8.length);
  if (!pts) throw new Error('В .vox нет вокселей');
  const even = v => Math.min(MAXD, Math.max(8, v + (v % 2)));
  const g = { W: even(sx), H: even(sz), D: even(sy) }, { W, H, D } = g;
  const prgb = palette.map(hex2rgb), col = emptyViews(g), occ = new Uint8Array(W * H * D), cm = new Uint8Array(W * H * D);
  for (let j = 0; j < pts.length; j += 4) {
    const X = pts[j], Z = D - 1 - pts[j + 1], Y = pts[j + 2]; if (X >= W || Y >= H || Z < 0 || Z >= D) continue;
    const ci = pts[j + 3], c = pal ? [pal[(ci - 1) * 4], pal[(ci - 1) * 4 + 1], pal[(ci - 1) * 4 + 2]] : [180, 180, 180];
    const k = X + W * (Y + H * Z); occ[k] = 1; cm[k] = nearestColor(prgb, c[0], c[1], c[2]);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let z = D - 1; z >= 0; z--) { const k = x + W * (y + H * z); if (occ[k]) { col.front[(H - 1 - y) * W + x] = cm[k]; break; } }
  for (let y = 0; y < H; y++) for (let z = 0; z < D; z++) for (let x = W - 1; x >= 0; x--) { const k = x + W * (y + H * z); if (occ[k]) { col.side[(H - 1 - y) * D + D - 1 - z] = cm[k]; break; } }
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) for (let y = H - 1; y >= 0; y--) { const k = x + W * (y + H * z); if (occ[k]) { col.top[z * W + x] = cm[k]; break; } }
  return { dims: g, col, count: pts.length / 4 };
}

// ---------- сетка: склейка граней ----------
// Возвращает квады {p:[4×[x,y,z]], n:[nx,ny,nz], c: индекс цвета}.
export function greedyMesh(vol) {
  const { W, H, D, occ, cx, cy, cz } = vol, G = [W, H, D], quads = [], at = (x, y, z) => (x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= D) ? 0 : occ[x + W * (y + H * z)];
  const colAt = (a, x, y, z) => { const i = x + W * (y + H * z); return (a === 0 ? cx : a === 1 ? cy : cz)[i] || occ[i]; };
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3, c = (a + 2) % 3, NB = G[b], NC = G[c];
    for (const sgn of [1, -1]) {
      for (let s = 0; s < G[a]; s++) {
        const mask = new Int32Array(NB * NC);
        for (let j = 0; j < NC; j++) for (let i = 0; i < NB; i++) {
          const p = [0, 0, 0]; p[a] = s; p[b] = i; p[c] = j;
          if (!at(p[0], p[1], p[2])) continue;
          const q = p.slice(); q[a] += sgn;
          if (at(q[0], q[1], q[2])) continue;
          mask[j * NB + i] = colAt(a, p[0], p[1], p[2]);
        }
        for (let j = 0; j < NC; j++) for (let i = 0; i < NB;) {
          const m = mask[j * NB + i]; if (!m) { i++; continue; }
          let w = 1; while (i + w < NB && mask[j * NB + i + w] === m) w++;
          let h = 1; outer: for (; j + h < NC; h++) for (let k = 0; k < w; k++) if (mask[(j + h) * NB + i + k] !== m) break outer;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) mask[(j + y) * NB + i + x] = 0;
          const pl = s + (sgn > 0 ? 1 : 0), corner = (di, dj) => { const v = [0, 0, 0]; v[a] = pl; v[b] = i + di; v[c] = j + dj; return v; };
          const pts = sgn > 0 ? [corner(0, 0), corner(w, 0), corner(w, h), corner(0, h)] : [corner(0, 0), corner(0, h), corner(w, h), corner(w, 0)];
          const n = [0, 0, 0]; n[a] = sgn;
          quads.push({ p: pts, n, c: m });
          i += w;
        }
      }
    }
  }
  return quads;
}
export function objWrite(vol, palette) {
  const quads = greedyMesh(vol), prgb = palette.map(hex2rgb), hx = vol.W / 2, hz = vol.D / 2;
  const v = [], n = [], f = ['# Тривид: сетка из вокселей, цвет в строках v (x y z r g b)', 'o trivid'];
  quads.forEach((q, k) => {
    const c = prgb[q.c - 1] || [200, 200, 200];
    for (const p of q.p) v.push(`v ${p[0] - hx} ${p[1]} ${p[2] - hz} ${(c[0] / 255).toFixed(3)} ${(c[1] / 255).toFixed(3)} ${(c[2] / 255).toFixed(3)}`);
    n.push(`vn ${q.n[0]} ${q.n[1]} ${q.n[2]}`);
    const b = k * 4 + 1; f.push(`f ${b}//${k + 1} ${b + 1}//${k + 1} ${b + 2}//${k + 1} ${b + 3}//${k + 1}`);
  });
  return [f[0], f[1], ...v, ...n, ...f.slice(2)].join('\n') + '\n';
}
export function gltfWrite(vol, palette) {
  const quads = greedyMesh(vol), prgb = palette.map(hex2rgb), N = Math.max(vol.W, vol.H, vol.D), hx = vol.W / 2, hz = vol.D / 2;
  const nv = quads.length * 4, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 4), idx = new Uint32Array(quads.length * 6);
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  quads.forEach((q, k) => {
    const c = prgb[q.c - 1] || [200, 200, 200];
    q.p.forEach((p, j) => {
      const v = k * 4 + j, P = [(p[0] - hx) / N, p[1] / N, (p[2] - hz) / N];
      for (let a = 0; a < 3; a++) { pos[v * 3 + a] = P[a]; nor[v * 3 + a] = q.n[a]; mn[a] = Math.min(mn[a], P[a]); mx[a] = Math.max(mx[a], P[a]); }
      col[v * 4] = lin(c[0]); col[v * 4 + 1] = lin(c[1]); col[v * 4 + 2] = lin(c[2]); col[v * 4 + 3] = 1;
    });
    idx.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3], k * 6);
  });
  const bufs = [pos, nor, col, idx].map(a => new Uint8Array(a.buffer));
  const all = concat(bufs); let off = 0;
  const views = bufs.map((b, i) => { const v = { buffer: 0, byteOffset: off, byteLength: b.length, target: i === 3 ? 34963 : 34962 }; off += b.length; return v; });
  return JSON.stringify({
    asset: { version: '2.0', generator: 'Trivid' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'trivid' }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 1 } }],
    buffers: [{ byteLength: all.length, uri: 'data:application/octet-stream;base64,' + b64enc(all) }], bufferViews: views,
    accessors: [
      { bufferView: 0, componentType: 5126, count: nv, type: 'VEC3', min: mn, max: mx },
      { bufferView: 1, componentType: 5126, count: nv, type: 'VEC3' },
      { bufferView: 2, componentType: 5126, count: nv, type: 'VEC4' },
      { bufferView: 3, componentType: 5125, count: idx.length, type: 'SCALAR' },
    ],
  });
}

// ---------- лист спрайтов ----------
// layout: 'dirRows' — направление в строке, кадры анимации по столбцам; 'dirCols' — наоборот. pad — отступ в пикселях.
export function sheetCell(layout, d, a, w, h, pad = 0) {
  const [c, r] = layout === 'dirCols' ? [d, a] : [a, d];
  return { x: pad + c * (w + pad), y: pad + r * (h + pad), w, h };
}
export function sheetSize(layout, dirs, frames, w, h, pad = 0) {
  const [cols, rows] = layout === 'dirCols' ? [dirs, frames] : [frames, dirs];
  return { w: pad + cols * (w + pad), h: pad + rows * (h + pad) };
}
// JSON в формате Aseprite/TexturePacker: кадры, теги направлений, точка опоры.
export function sheetJSON({ image, w, h, dirs, frames, fps, pivot, angles, layout = 'dirRows', pad = 0 }) {
  const fr = [];
  for (let d = 0; d < dirs; d++) for (let a = 0; a < frames; a++) { const c = sheetCell(layout, d, a, w, h, pad); fr.push({ filename: `dir${d}_f${a}`, frame: c, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w, h }, sourceSize: { w, h }, duration: Math.round(1000 / fps) }); }
  const sz = sheetSize(layout, dirs, frames, w, h, pad);
  return JSON.stringify({
    frames: fr,
    meta: { app: 'Trivid', version: '3', image, format: 'RGBA8888', size: sz, scale: '1', layout, padding: pad,
      frameTags: Array.from({ length: dirs }, (_, d) => ({ name: `dir${d}_${angles[d]}deg`, from: d * frames, to: d * frames + frames - 1, direction: 'forward' })),
      pivot: { x: pivot[0], y: pivot[1] } },
  }, null, 1);
}
// Godot 4: SpriteFrames (.tres) — по анимации на направление; при normalPath текстура — CanvasTexture с картой нормалей.
export function godotSpriteFrames({ texPath, normalPath, w, h, dirs, frames, fps, angles, layout = 'dirRows', pad = 0 }) {
  const ext = [`[ext_resource type="Texture2D" path="${texPath}" id="1_diffuse"]`];
  if (normalPath) ext.push(`[ext_resource type="Texture2D" path="${normalPath}" id="2_normal"]`);
  const subs = [];
  let atlasRef = 'ExtResource("1_diffuse")';
  if (normalPath) { subs.push('[sub_resource type="CanvasTexture" id="CanvasTexture_trivid"]\ndiffuse_texture = ExtResource("1_diffuse")\nnormal_texture = ExtResource("2_normal")\ntexture_filter = 1'); atlasRef = 'SubResource("CanvasTexture_trivid")'; }
  const anims = [];
  for (let d = 0; d < dirs; d++) {
    const fl = [];
    for (let a = 0; a < frames; a++) {
      const id = `AtlasTexture_d${d}f${a}`, c = sheetCell(layout, d, a, w, h, pad);
      subs.push(`[sub_resource type="AtlasTexture" id="${id}"]\natlas = ${atlasRef}\nregion = Rect2(${c.x}, ${c.y}, ${c.w}, ${c.h})`);
      fl.push(`{\n"duration": 1.0,\n"texture": SubResource("${id}")\n}`);
    }
    anims.push(`{\n"frames": [${fl.join(', ')}],\n"loop": true,\n"name": &"dir${d}_${angles[d]}",\n"speed": ${Number(fps).toFixed(1)}\n}`);
  }
  return `[gd_resource type="SpriteFrames" load_steps=${ext.length + subs.length + 1} format=3]\n\n${ext.join('\n')}\n\n${subs.join('\n\n')}\n\n[resource]\nanimations = [${anims.join(', ')}]\n`;
}

// ---------- анимированный WebP из отдельных кадров WebP одного размера ----------
function riffChunks(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), out = [];
  if (String.fromCharCode(...u8.subarray(0, 4)) !== 'RIFF' || String.fromCharCode(...u8.subarray(8, 12)) !== 'WEBP') throw new Error('Не WebP');
  for (let i = 12; i + 8 <= u8.length;) { const id = String.fromCharCode(...u8.subarray(i, i + 4)), n = dv.getUint32(i + 4, true); out.push({ id, data: u8.subarray(i + 8, i + 8 + n) }); i += 8 + n + (n & 1); }
  return out;
}
const chunkBytes = (id, data) => { const pad = data.length & 1, b = new Uint8Array(8 + data.length + pad), dv = new DataView(b.buffer); for (let i = 0; i < 4; i++) b[i] = id.charCodeAt(i); dv.setUint32(4, data.length, true); b.set(data, 8); return b; };
const u24 = v => [v & 255, v >> 8 & 255, v >> 16 & 255];
export function webpAnimate(frames, w, h, durationMs = 100, loop = 0) {
  const anmf = frames.map(f => {
    const ch = riffChunks(f).filter(c => c.id === 'ALPH' || c.id === 'VP8 ' || c.id === 'VP8L');
    const head = Uint8Array.from([...u24(0), ...u24(0), ...u24(w - 1), ...u24(h - 1), ...u24(durationMs), 0b11]);
    return chunkBytes('ANMF', concat([head, ...ch.map(c => chunkBytes(c.id, c.data))]));
  });
  const vp8x = chunkBytes('VP8X', Uint8Array.from([0x12, 0, 0, 0, ...u24(w - 1), ...u24(h - 1)]));
  const anim = chunkBytes('ANIM', Uint8Array.from([0, 0, 0, 0, loop & 255, loop >> 8]));
  const body = concat([enc('WEBP'), vp8x, anim, ...anmf]), hdr = new Uint8Array(8), dv = new DataView(hdr.buffer);
  hdr.set(enc('RIFF')); dv.setUint32(4, body.length, true);
  return concat([hdr, body]);
}

// ---------- чтение .aseprite: слои по кадрам ----------
// inflate(bytes) → bytes или Promise. Возвращает {w, h, layers:[{name, visible, group}], frames:[{duration, images: Map(layer → RGBA холста)}]}.
export async function asepriteRead(u8, inflate) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (dv.getUint16(4, true) !== 0xA5E0) throw new Error('Это не файл .aseprite');
  const nf = dv.getUint16(6, true), w = dv.getUint16(8, true), h = dv.getUint16(10, true), depth = dv.getUint16(12, true), tr = u8[28];
  const layers = [], frames = []; let pal = [], off = 128;
  const str = p => { const n = dv.getUint16(p, true); return { s: new TextDecoder().decode(u8.subarray(p + 2, p + 2 + n)), end: p + 2 + n }; };
  for (let fi = 0; fi < nf; fi++) {
    const fsize = dv.getUint32(off, true), old = dv.getUint16(off + 6, true), dur = dv.getUint16(off + 8, true), nn = dv.getUint32(off + 12, true);
    const nch = nn || old, frame = { duration: dur, images: new Map() }; let p = off + 16;
    for (let c = 0; c < nch; c++) {
      const csize = dv.getUint32(p, true), type = dv.getUint16(p + 4, true), d0 = p + 6;
      if (type === 0x2004) { const flags = dv.getUint16(d0, true), lt = dv.getUint16(d0 + 2, true), name = str(d0 + 16).s; layers.push({ name, visible: !!(flags & 1), group: lt === 1 }); }
      else if (type === 0x2019) { const from = dv.getUint32(d0 + 4, true), to = dv.getUint32(d0 + 8, true); let q = d0 + 20; for (let k = from; k <= to; k++) { const fl = dv.getUint16(q, true); pal[k] = [u8[q + 2], u8[q + 3], u8[q + 4], u8[q + 5]]; q += 6; if (fl & 1) q = str(q).end; } }
      else if (type === 0x2005) {
        const li = dv.getUint16(d0, true), x = dv.getInt16(d0 + 2, true), y = dv.getInt16(d0 + 4, true), ct = dv.getUint16(d0 + 7, true), q = d0 + 16;
        let cw = 0, ch = 0, px = null;
        if (ct === 1) { const src = frames[dv.getUint16(q, true)]; if (src && src.images.has(li)) frame.images.set(li, src.images.get(li)); }
        else if (ct === 0 || ct === 2) {
          cw = dv.getUint16(q, true); ch = dv.getUint16(q + 2, true); const data = u8.subarray(q + 4, p + csize);
          px = ct === 2 ? await inflate(data) : data;
          const img = new Uint8ClampedArray(w * h * 4), bpp = depth / 8;
          for (let yy = 0; yy < ch; yy++) for (let xx = 0; xx < cw; xx++) {
            const X = x + xx, Y = y + yy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
            const s = (yy * cw + xx) * bpp, o = (Y * w + X) * 4;
            if (depth === 32) { img[o] = px[s]; img[o + 1] = px[s + 1]; img[o + 2] = px[s + 2]; img[o + 3] = px[s + 3]; }
            else if (depth === 16) { img[o] = img[o + 1] = img[o + 2] = px[s]; img[o + 3] = px[s + 1]; }
            else { const k = px[s]; if (k === tr) continue; const c = pal[k] || [0, 0, 0, 255]; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2]; img[o + 3] = c[3]; }
          }
          frame.images.set(li, img);
        }
      }
      p += csize;
    }
    frames.push(frame); off += fsize;
  }
  return { w, h, layers, frames };
}

// ---------- палитры ----------
export function gplParse(text) {
  const out = [];
  for (const line of text.split(/\r?\n/)) { const m = line.trim().match(/^(\d+)\s+(\d+)\s+(\d+)/); if (m) out.push(rgb2hex(+m[1] & 255, +m[2] & 255, +m[3] & 255)); }
  return out;
}
export function gplWrite(palette, name = 'Trivid') { return 'GIMP Palette\nName: ' + name + '\nColumns: 8\n#\n' + palette.map(h => hex2rgb(h).map(v => String(v).padStart(3)).join(' ') + '\t' + h).join('\n') + '\n'; }
export function paletteFromRGBA(img, max = 64) {
  const set = []; const D = img.data;
  for (let i = 0; i < D.length && set.length < max; i += 4) { if (D[i + 3] < 128) continue; const h = rgb2hex(D[i], D[i + 1], D[i + 2]); if (!set.includes(h)) set.push(h); }
  return set;
}

export { nonEmpty };

// ---------- имя файла латиницей (движки не любят кириллицу в путях) ----------
const TRANSLIT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
export function latinName(s) {
  const t = [...String(s).toLowerCase()].map(c => TRANSLIT[c] ?? c).join('').normalize('NFKD');
  return t.replace(/[^a-z0-9_-]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '') || 'sprite';
}

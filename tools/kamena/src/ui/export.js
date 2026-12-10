// Экспорт изделия: SVG, PNG и STL-рельеф для печати.

import { renderPiece } from '../render/svg/piece.js';
import { layout } from '../core/layout.js';
import { LEX } from '../data/lexicon.js';

function download(name, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

function fileBase(result) {
  const g = result.reading && result.reading.gloss && result.reading.gloss[0];
  return 'kamena-' + (g ? g.notation.replace(/[^A-Za-z0-9]+/g, '-') : 'izdelie').toLowerCase();
}

function standalone(u, result, opts) {
  const p = renderPiece(u, { theme: opts.theme, light: opts.light, issues: result.issues, info: result.info, showGuides: false, idPrefix: 'x' });
  const bg = opts.theme === 'engraving' ? '#f8f4ea' : '#1a1f2c';
  const [x0, y0, W, H] = p.viewBox;
  // анимации в отдельном файле не нужны: оставляем неподвижный кадр
  return { svg: p.svg.replace('<defs>', `<rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="${bg}"/><defs>`), W, H };
}

export function exportSVG(u, result, opts) {
  const s = standalone(u, result, opts);
  download(fileBase(result) + '.svg', new Blob([s.svg], { type: 'image/svg+xml' }));
}

export function exportPNG(u, result, opts) {
  const s = standalone(u, result, opts);
  const scale = 3;
  const img = new Image();
  const url = URL.createObjectURL(new Blob([s.svg], { type: 'image/svg+xml' }));
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = Math.round(s.W * scale); c.height = Math.round(s.H * scale);
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    c.toBlob(b => download(fileBase(result) + '.png', b), 'image/png');
  };
  img.src = url;
}

// ── STL: рельеф изделия на пластине ──
// 1 единица раскладки = 0,25 мм: изделие шириной 300 единиц — 75 мм.
const MM = 0.25;

export function stlTriangles(u, result) {
  const L = layout(u, result.info);
  const tris = [];
  const T = (a, b, c) => tris.push([a, b, c]);
  const bb = L.bbox;
  const pad = 20;
  const plate = u.frame.ground === 'none' ? 0.8 : 2.0;
  // пластина-основа
  box(T, (bb.x0 - pad) * MM, -(bb.y1 + pad) * MM, 0, (bb.x1 + pad) * MM, -(bb.y0 - pad) * MM, plate);
  // кольца — металлический обод
  for (const rg of L.rings) if (rg.kind === 'ring' || rg.kind === 'ringOpen') torusFlat(T, rg.x * MM, -rg.y * MM, plate, rg.R * MM, 0.9, 0.7, rg.kind === 'ringOpen' ? rg.span : Math.PI * 2, rg.kind === 'ringOpen' ? -rg.start - rg.span : 0);
  // соединения
  for (const j of L.joins) {
    const op = j.op || {};
    if (op.kind !== 'join') continue;
    const w = op.join === '=' || op.join === '=med' ? 1.6 : op.join === '⋈' ? 1.2 : 0.6;
    bar(T, j.x1 * MM, -j.y1 * MM, j.x2 * MM, -j.y2 * MM, plate, w, op.join === '~' ? 0.6 : 0.9);
  }
  // камни и оправы
  for (const s of L.stones) {
    const x = s.x * MM, y = -s.y * MM, r = s.r * MM;
    const e = LEX[s.st.mat];
    const set = s.st.setting;
    if (set === 'bez' || set === 'flu' || set === 'pav') annulus(T, x, y, plate, r * 0.9, r * (set === 'flu' ? 1.38 : 1.08), set === 'flu' ? r * 0.25 : r * 0.35, 32);
    if (set === 'pra') for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; cyl(T, x + Math.cos(a) * r * 0.98, y + Math.sin(a) * r * 0.98, plate, r * 0.12, r * 0.55, 10); }
    stoneSolid(T, s.st, e, x, y, plate + (set === 'flu' ? 0 : r * 0.12), r * (set === 'bez' || set === 'flu' ? 0.9 : 1));
  }
  return tris;
}

export function exportSTL(u, result) {
  const tris = stlTriangles(u, result);
  const buf = new ArrayBuffer(84 + tris.length * 50);
  const dv = new DataView(buf);
  const head = 'Kamena relief (Camena 1.3)';
  for (let i = 0; i < 80; i++) dv.setUint8(i, i < head.length ? head.charCodeAt(i) : 32);
  dv.setUint32(80, tris.length, true);
  let o = 84;
  for (const [a, b, c] of tris) {
    const n = normal(a, b, c);
    for (const v of [n, a, b, c]) { dv.setFloat32(o, v[0], true); dv.setFloat32(o + 4, v[1], true); dv.setFloat32(o + 8, v[2], true); o += 12; }
    dv.setUint16(o, 0, true); o += 2;
  }
  download(fileBase(result) + '-relief.stl', new Blob([buf], { type: 'model/stl' }));
}

function normal(a, b, c) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
}

function quad(T, a, b, c, d) { T(a, b, c); T(a, c, d); }
function box(T, x0, y0, z0, x1, y1, z1) {
  const p = (x, y, z) => [x, y, z];
  const A = p(x0, y0, z0), B = p(x1, y0, z0), C = p(x1, y1, z0), D = p(x0, y1, z0), E = p(x0, y0, z1), F = p(x1, y0, z1), G = p(x1, y1, z1), H = p(x0, y1, z1);
  quad(T, A, D, C, B); quad(T, E, F, G, H); quad(T, A, B, F, E); quad(T, B, C, G, F); quad(T, C, D, H, G); quad(T, D, A, E, H);
}
// замкнутое тело между двумя многоугольниками на разных высотах (низ и верх с общим числом вершин)
function loft(T, bottom, top) {
  const n = bottom.length;
  const cb = centroid(bottom), ct = centroid(top);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    quad(T, bottom[i], bottom[j], top[j], top[i]);
    T(cb, bottom[j], bottom[i]);
    T(ct, top[i], top[j]);
  }
}
function centroid(ps) { const c = [0, 0, 0]; ps.forEach(p => { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; }); return c.map(v => v / ps.length); }
function circle(x, y, z, r, n, off = 0) { return Array.from({ length: n }, (_, i) => { const a = off + i * 2 * Math.PI / n; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }); }
function cyl(T, x, y, z, r, h, n) { loft(T, circle(x, y, z, r, n), circle(x, y, z + h, r, n)); }
function annulus(T, x, y, z, r0, r1, h, n) {
  const a0 = circle(x, y, z, r0, n), a1 = circle(x, y, z, r1, n), b0 = circle(x, y, z + h, r0, n), b1 = circle(x, y, z + h, r1, n);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    quad(T, a1[i], a1[j], b1[j], b1[i]);   // наружная стенка
    quad(T, a0[j], a0[i], b0[i], b0[j]);   // внутренняя
    quad(T, b0[i], b1[i], b1[j], b0[j]);   // верх
    quad(T, a0[i], a0[j], a1[j], a1[i]);   // низ
  }
}
function torusFlat(T, x, y, z, R, w, h, span, off) {
  const n = 64;
  const k = Math.max(3, Math.round(n * span / (Math.PI * 2)));
  for (let i = 0; i < k; i++) {
    const a0 = off + span * i / k, a1 = off + span * (i + 1) / k;
    const P = (a, rr, zz) => [x + Math.cos(a) * rr, y + Math.sin(a) * rr, zz];
    const lo = [P(a0, R - w / 2, z), P(a0, R + w / 2, z), P(a0, R + w / 2, z + h), P(a0, R - w / 2, z + h)];
    const hi = [P(a1, R - w / 2, z), P(a1, R + w / 2, z), P(a1, R + w / 2, z + h), P(a1, R - w / 2, z + h)];
    for (let q = 0; q < 4; q++) quad(T, lo[q], lo[(q + 1) % 4], hi[(q + 1) % 4], hi[q]);
    if (i === 0) quad(T, lo[3], lo[2], lo[1], lo[0]);
    if (i === k - 1) quad(T, hi[0], hi[1], hi[2], hi[3]);
  }
}
function bar(T, x1, y1, x2, y2, z, w, h) {
  const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l * w / 2, ny = dx / l * w / 2;
  const b = [[x1 + nx, y1 + ny, z], [x2 + nx, y2 + ny, z], [x2 - nx, y2 - ny, z], [x1 - nx, y1 - ny, z]];
  loft(T, b, b.map(p => [p[0], p[1], z + h]));
}

function stoneSolid(T, st, e, x, y, z, r) {
  const flip = st.orient && st.orient.flip === '↓';
  const n = st.cut === 'fac' ? 8 : st.cut === 'bri' ? 16 : st.cut === 'ros' ? 12 : 32;
  const off = st.cut === 'fac' ? Math.PI / 8 : 0;
  switch (st.cut) {
    case 'cab': case 'bea': case 'int': case 'cam': {
      // купол: ряд колец по профилю полусферы
      const ry = st.cut === 'int' || st.cut === 'cam' ? 0.8 : 1;
      const hgt = st.cut === 'bea' ? r : st.cut === 'int' || st.cut === 'cam' ? r * 0.3 : r * 0.55;
      const rings = 6;
      let prev = circle(x, y, z, r, 32).map(p => [x + (p[0] - x), y + (p[1] - y) * ry, p[2]]);
      // дно
      for (let i = 0; i < 32; i++) T([x, y, z], prev[(i + 1) % 32], prev[i]);
      for (let k = 1; k <= rings; k++) {
        const t = k / rings, a = t * Math.PI / 2;
        const rr = Math.cos(a) * r, zz = z + Math.sin(a) * hgt;
        if (k === rings) { const top = [x, y, zz]; for (let i = 0; i < 32; i++) T(prev[i], prev[(i + 1) % 32], top); break; }
        const cur = circle(x, y, zz, rr, 32).map(p => [p[0], y + (p[1] - y) * ry, p[2]]);
        for (let i = 0; i < 32; i++) quad(T, prev[i], prev[(i + 1) % 32], cur[(i + 1) % 32], cur[i]);
        prev = cur;
      }
      return;
    }
    case 'stp': {
      const sq = (k, zz) => { const w = r * 0.92 * k, h = r * 0.74 * k, c = Math.min(w, h) * 0.3; return [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]].map(([a, b]) => [x + a, y + b, zz]); };
      const g0 = sq(1, z), g1 = sq(1, z + r * 0.1), t = sq(0.6, z + r * (flip ? 0.75 : 0.42));
      loft(T, g0, g1); loft(T, g1, flip ? sq(0.08, z + r * 0.75) : t);
      return;
    }
    default: {
      const g0 = circle(x, y, z, r, n, off), g1 = circle(x, y, z + r * 0.08, r, n, off);
      const top = flip ? circle(x, y, z + r * 0.85, r * 0.05, n, off) : circle(x, y, z + r * 0.38, r * (st.cut === 'ros' ? 0.05 : 0.55), n, off);
      loft(T, g0, g1); loft(T, g1, top);
    }
  }
}

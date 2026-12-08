// Холст трёх видов: раскладки, масштаб и панорама, инструменты, выделение, буфер, лекала.
import { VIEWS, hex2rgb, localToWorldProj, viewSize, paletteRamp, nearestColor } from '../core/model.js';

export const NAMES = { front: 'Спереди', side: 'Сбоку', top: 'Сверху' };
const ACC = '#ef6a4c';

export function createEditor({ canvas, sheet, S, hooks }) {
  const ctx = canvas.getContext('2d');
  const bgC = {}, fgC = {}, onC = {};
  for (const q of VIEWS) { bgC[q] = document.createElement('canvas'); fgC[q] = document.createElement('canvas'); onC[q] = document.createElement('canvas'); }
  let s = 8, ox = 0, oy = 0, fitted = false, dpr = 1, L = null;
  let hover = null, drag = null, overlay = null, pan = null, spaceDown = false, lasso = null, orbit = null;
  const pointers = new Map(); let pinch = null, penSeen = false;
  const dims = () => ({ W: S.proj.W, H: S.proj.H, D: S.proj.D });
  const vs = q => viewSize(dims(), q);

  // ---------- раскладка ----------
  // раскладка в единицах сетки (u) плюс промежутки фиксированной ширины G в пикселях экрана (g)
  const G = () => 34 * dpr;
  function layout() {
    const { W, H, D } = dims();
    if (S.layout === 'big') {
      const q = S.bigView || 'front', [qw, qh] = vs(q), others = VIEWS.filter(v => v !== q), views = { [q]: { ux: 0, uy: 0, gx: 0, gy: 0, k: 2 } };
      let y = 0, mw = 0;
      others.forEach((o, i) => { const [w, h] = vs(o); views[o] = { ux: 2 * qw, uy: y, gx: 1, gy: i, k: 1 }; y += h; mw = Math.max(mw, w); });
      return { w: 2 * qw + mw, h: Math.max(2 * qh, y), gw: 1, gh: 1, views, three: null };
    }
    return { w: W + D, h: D + H, gw: 1, gh: 1, views: { top: { ux: 0, uy: 0, gx: 0, gy: 0, k: 1 }, front: { ux: 0, uy: D, gx: 0, gy: 1, k: 1 }, side: { ux: W, uy: D, gx: 1, gy: 1, k: 1 } }, three: { ux: W, uy: 0, gx: 1, gy: 0, w: D, h: D } };
  }
  function resize() {
    dpr = window.devicePixelRatio || 1;
    const b = sheet.getBoundingClientRect(), w = Math.max(50, Math.floor(b.width * dpr)), h = Math.max(50, Math.floor(b.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; canvas.style.width = b.width + 'px'; canvas.style.height = b.height + 'px'; fitted = false; }
    if (!fitted) fit();
  }
  function fit() {
    L = layout(); const W = canvas.width, H = canvas.height, padL = 30 * dpr, padR = 12 * dpr, padT = 24 * dpr, padB = 22 * dpr, g = G();
    s = Math.max(1, Math.floor(Math.min((W - padL - padR - L.gw * g) / L.w, (H - padT - padB - L.gh * g) / L.h)));
    ox = Math.round(padL + (W - padL - padR - L.w * s - L.gw * g) / 2); oy = Math.round(padT + (H - padT - padB - L.h * s - L.gh * g) / 2); fitted = true; draw();
  }
  function zoomAt(f, cx, cy) {
    let ns = s * f; ns = ns >= 2 ? Math.round(ns) : ns; ns = Math.max(0.5, Math.min(96, ns)); if (ns === s) ns = Math.max(0.5, Math.min(96, s + (f > 1 ? 1 : -1)));
    ox = cx - (cx - ox) * ns / s; oy = cy - (cy - oy) * ns / s; s = ns; draw();
  }
  const R = q => { const v = L.views[q], [w, h] = vs(q), c = s * v.k; return { x: ox + v.ux * s + v.gx * G(), y: oy + v.uy * s + v.gy * G(), c, w, h }; };
  const R3 = () => { const t = L.three; return { x: ox + t.ux * s + t.gx * G(), y: oy + t.uy * s + t.gy * G(), w: t.w * s, h: t.h * s }; };
  const cellRect = (q, x, y) => { const r = R(q); return [r.x + x * r.c, r.y + y * r.c, r.c]; };
  function hit(e) {
    const b = canvas.getBoundingClientRect(), X = (e.clientX - b.left) * dpr, Y = (e.clientY - b.top) * dpr;
    for (const q of VIEWS) { const r = R(q), fx = (X - r.x) / r.c, fy = (Y - r.y) / r.c; if (fx >= 0 && fy >= 0 && fx < r.w && fy < r.h) return { q, x: Math.floor(fx), y: Math.floor(fy), fx, fy }; }
    if (L.three) { const t = R3(); if (X >= t.x && Y >= t.y && X < t.x + t.w && Y < t.y + t.h) return { three: true }; }
    return null;
  }
  const localIn = (q, e) => { const b = canvas.getBoundingClientRect(), r = R(q), X = (e.clientX - b.left) * dpr, Y = (e.clientY - b.top) * dpr; return [Math.floor((X - r.x) / r.c), Math.floor((Y - r.y) / r.c), (X - r.x) / r.c, (Y - r.y) / r.c]; };

  // ---------- изменение пикселей ----------
  const inSel = (q, x, y) => !S.sel || S.sel.q !== q || S.sel.mask[y * vs(q)[0] + x];
  function setCell(d, q, x, y, val) {
    const [w, h] = vs(q); if (x < 0 || y < 0 || x >= w || y >= h || !inSel(q, x, y)) return;
    const i = y * w + x;
    if (S.layer === 'ins') { if (d.col[q][i]) d.ins[q][i] = val ? S.insVal : 0; return; }
    if (S.dither && val && S.tool === 'pencil' && ((x + y) & 1)) { if (S.color2) d.col[q][i] = S.color2; return; }
    d.col[q][i] = val; if (!val) d.ins[q][i] = 0;
  }
  function stamp(q, cells) {
    const out = [], a = (S.brush - 1) >> 1, w = vs(q)[0];
    for (const [x, y] of cells) for (let dy = 0; dy < S.brush; dy++) for (let dx = 0; dx < S.brush; dx++) { out.push([x + dx - a, y + dy - a]); if (S.mirror && q !== 'side') out.push([w - 1 - (x + dx - a), y + dy - a]); }
    return out;
  }
  const mirrorAll = (q, cells) => S.mirror && q !== 'side' ? cells.concat(cells.map(([x, y]) => [vs(q)[0] - 1 - x, y])) : cells;
  function lineCells(x0, y0, x1, y1) { const o = [], dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (;;) { o.push([x0, y0]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } return o; }
  function snapLine(x0, y0, x1, y1) {
    const dx = x1 - x0, dy = y1 - y0; if (!dx && !dy) return [x1, y1];
    let best = null, bc = -2;
    for (const [a, b] of [[1, 0], [2, 1], [1, 1], [1, 2], [0, 1]]) for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const vx = a * sx, vy = b * sy, c = (dx * vx + dy * vy) / (Math.hypot(dx, dy) * Math.hypot(vx, vy)); if (c > bc) { bc = c; best = [vx, vy]; } }
    const t = Math.round((dx * best[0] + dy * best[1]) / (best[0] ** 2 + best[1] ** 2)); return [x0 + t * best[0], y0 + t * best[1]];
  }
  function box(x0, y0, x1, y1, e) {
    let dx = x1 - x0, dy = y1 - y0;
    if (e.shiftKey) { const m = Math.max(Math.abs(dx), Math.abs(dy)); dx = Math.sign(dx || 1) * m; dy = Math.sign(dy || 1) * m; }
    return e.altKey ? [x0 - dx, y0 - dy, x0 + dx, y0 + dy] : [x0, y0, x0 + dx, y0 + dy];
  }
  function rectCells(x0, y0, x1, y1, f) { const o = [], a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), d = Math.max(y0, y1); for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) if (f || x === a || x === b || y === c || y === d) o.push([x, y]); return o; }
  function ellCells(x0, y0, x1, y1, f) {
    const a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), d = Math.max(y0, y1), cx = (a + b + 1) / 2, cy = (c + d + 1) / 2, rx = (b - a + 1) / 2, ry = (d - c + 1) / 2;
    const inE = (x, y) => ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1.0001, o = [];
    for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) if (inE(x, y) && (f || !inE(x - 1, y) || !inE(x + 1, y) || !inE(x, y - 1) || !inE(x, y + 1))) o.push([x, y]);
    return o;
  }
  function region(d, q, x, y, useIns) {
    const [w, h] = vs(q), A = useIns ? d.ins[q] : d.col[q], col = d.col[q], t = A[y * w + x], seen = new Uint8Array(w * h), st = [[x, y]], cells = [];
    if (useIns && !col[y * w + x]) return cells;
    while (st.length) { const [cx, cy] = st.pop(); if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue; const i = cy * w + cx; if (seen[i] || A[i] !== t || (useIns && !col[i]) || !inSel(q, cx, cy)) continue; seen[i] = 1; cells.push([cx, cy]); st.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]); }
    return cells;
  }
  function setSel(q, m, add) {
    if (add && S.sel && S.sel.q === q) for (let i = 0; i < m.length; i++) m[i] |= S.sel.mask[i];
    S.sel = m.some(v => v) ? { q, mask: m } : null; hooks.selChanged();
  }
  function selBBox(sel) { const [w, h] = vs(sel.q); let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (sel.mask[y * w + x]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return x1 < 0 ? null : [x0, y0, x1, y1]; }
  // градиент глубины от insA до insB вдоль отрезка — по выделению или по области под началом
  function gradient(d, q, a, b) {
    const [w] = vs(q), cells = S.sel && S.sel.q === q ? [...S.sel.mask].map((v, i) => v ? [i % w, i / w | 0] : null).filter(Boolean) : region(d, q, a[0], a[1], false);
    const vx = b[0] - a[0], vy = b[1] - a[1], l2 = vx * vx + vy * vy || 1;
    for (const [x, y] of cells) { const i = y * w + x; if (!d.col[q][i]) continue; const t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / l2)); d.ins[q][i] = Math.round(S.insA + (S.insB - S.insA) * t); }
  }
  // затенение по рампе палитры: левая — темнее, правая — светлее
  function shade(d, q, x, y, dir) {
    const [w, h] = vs(q); if (x < 0 || y < 0 || x >= w || y >= h || !inSel(q, x, y)) return;
    const i = y * w + x, c = d.col[q][i]; if (!c) return;
    const prgb = S.proj.palette.map(hex2rgb), ramp = paletteRamp(prgb, c - 1); if (!ramp) return;
    const pos = ramp.findIndex(rgb => nearestColor(prgb, rgb[0], rgb[1], rgb[2]) === c), np = pos + dir;
    if (pos < 0 || np < 0 || np >= ramp.length) return;
    d.col[q][i] = nearestColor(prgb, ramp[np][0], ramp[np][1], ramp[np][2]);
  }

  // ---------- буфер и плавающий фрагмент ----------
  function grab(q, cut) {
    const { d } = hooks.part(), [vw, vh] = vs(q), sel = S.sel && S.sel.q === q ? S.sel : { q, mask: new Uint8Array(vw * vh).fill(1) }, bb = selBBox(sel); if (!bb) return null;
    const [x0, y0, x1, y1] = bb, w = x1 - x0 + 1, h = y1 - y0 + 1, col = new Uint8Array(w * h), ins = new Uint8Array(w * h), mask = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y0 + y) * vw + x0 + x; if (!sel.mask[i]) continue; mask[y * w + x] = 1; col[y * w + x] = d.col[q][i]; ins[y * w + x] = d.ins[q][i]; if (cut) { d.col[q][i] = 0; d.ins[q][i] = 0; } }
    return { x: x0, y: y0, w, h, col, ins, mask, q };
  }
  function commitFloat() {
    const F = S.float; if (!F) return; const { d } = hooks.part(), [vw, vh] = vs(F.q);
    for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) { const j = y * F.w + x; if (!F.mask[j] || !F.col[j]) continue; const X = F.x + x, Y = F.y + y; if (X < 0 || Y < 0 || X >= vw || Y >= vh) continue; d.col[F.q][Y * vw + X] = F.col[j]; d.ins[F.q][Y * vw + X] = F.ins[j]; }
    S.float = null; hooks.changed('part'); draw();
  }
  const locked = () => { const { meta } = hooks.part(); if (meta.locked) { hooks.toast('Часть заперта — снимите замок в списке частей'); return true; } if (meta.kind === 'prim') { hooks.toast('Это примитив: форма задаётся параметрами справа'); return true; } return false; };
  const api = {
    fit, draw, resize, get scale() { return s; },
    copy(cut) { const q = (S.sel && S.sel.q) || (hover && hover.q) || 'front'; if (cut) { if (locked()) return false; hooks.pushUndo('part'); } const g = grab(q, cut); if (!g) return false; S.clip = g; if (cut) { S.sel = null; hooks.changed('part'); } return true; },
    paste(q0) {
      if (!S.clip || locked()) return false; commitFloat();
      const q = q0 || (hover && hover.q) || (S.sel && S.sel.q) || S.clip.q, c = S.clip, [vw, vh] = vs(q);
      hooks.pushUndo('part'); S.float = { ...c, q, col: c.col.slice(), ins: c.ins.slice(), mask: c.mask.slice(), x: c.x + c.w <= vw ? c.x : 0, y: c.y + c.h <= vh ? c.y : 0 };
      S.sel = null; hooks.selChanged(); draw(); return true;
    },
    del() { if (!S.sel || locked()) return false; const { d } = hooks.part(), q = S.sel.q; hooks.pushUndo('part'); for (let i = 0; i < S.sel.mask.length; i++) if (S.sel.mask[i]) { if (S.layer === 'ins') d.ins[q][i] = 0; else d.col[q][i] = d.ins[q][i] = 0; } hooks.changed('part'); return true; },
    selectAll() { const q = (hover && hover.q) || (S.sel && S.sel.q) || 'front', [w, h] = vs(q); setSel(q, new Uint8Array(w * h).fill(1)); draw(); },
    deselect() { commitFloat(); S.sel = null; hooks.selChanged(); draw(); },
    commitFloat,
    transform(op) {
      let F = S.float;
      if (!F) { const q = S.sel && S.sel.q; if (!q || locked()) return false; hooks.pushUndo('part'); F = grab(q, true); if (!F) return false; S.float = F; S.sel = null; hooks.selChanged(); }
      const { w, h } = F, nc = new Uint8Array(w * h), ni = new Uint8Array(w * h), nm = new Uint8Array(w * h), W2 = op === 'cw' || op === 'ccw' ? h : w;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let X = x, Y = y; if (op === 'fh') X = w - 1 - x; else if (op === 'fv') Y = h - 1 - y; else if (op === 'cw') { X = h - 1 - y; Y = x; } else if (op === 'ccw') { X = y; Y = w - 1 - x; }
        const j = Y * W2 + X, i = y * w + x; nc[j] = F.col[i]; ni[j] = F.ins[i]; nm[j] = F.mask[i];
      }
      Object.assign(F, { w: W2, h: W2 === w ? h : w, col: nc, ins: ni, mask: nm }); hooks.changed('view'); draw(); return true;
    },
    moveFloatTo(q) { if (S.float) { S.float.q = q; draw(); } },
    hoverView: () => hover && hover.q,
    placeView(q, arr) { if (locked()) return false; const { d } = hooks.part(); hooks.pushUndo('part'); d.col[q] = arr; d.ins[q] = new Uint8Array(arr.length); hooks.changed('part'); return true; },
  };

  // ---------- указатель ----------
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { e.preventDefault(); const b = canvas.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.25 : 0.8, (e.clientX - b.left) * dpr, (e.clientY - b.top) * dpr); }, { passive: false });
  canvas.addEventListener('dblclick', e => { const h = hit(e); if (!h || h.three) return; if (S.layout === 'big' && S.bigView === h.q) S.layout = '2x2'; else { S.layout = 'big'; S.bigView = h.q; } hooks.layoutChanged(); fit(); });
  window.addEventListener('keydown', e => { if (e.code === 'Space' && !e.target.matches('input,select,textarea,button')) { spaceDown = true; canvas.style.cursor = 'grab'; e.preventDefault(); } });
  window.addEventListener('keyup', e => { if (e.code === 'Space') { spaceDown = false; canvas.style.cursor = ''; } });

  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (e.pointerType === 'pen') penSeen = true;
    if (pointers.size === 2) { if (drag && drag.undoable) hooks.cancelStroke(); drag = null; overlay = null; lasso = null; const [a, b] = [...pointers.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, t: performance.now(), moved: 0 }; return; }
    if (pointers.size > 2) return;
    if ((e.pointerType === 'touch' && penSeen) || e.button === 1 || spaceDown || S.tool === 'hand') { pan = { x: e.clientX, y: e.clientY, ox, oy }; return; }
    const h = hit(e);
    if (h && h.three) { orbit = { x: e.clientX, y: e.clientY }; hooks.orbit(0, 0, 'start'); return; }
    const F = S.float;
    if (F && S.tool === 'move') { const [x, y] = localIn(F.q, e); drag = { kind: 'float', x0: x, y0: y, fx: F.x, fy: F.y }; return; }
    if (F) commitFloat();
    if (!h) { if (S.sel) api.deselect(); return; }
    hooks.setActiveView(h.q);
    const { q, x, y, fx, fy } = h, { d } = hooks.part(), right = e.button === 2;
    const t = e.altKey && ['pencil', 'eraser', 'fill', 'replace', 'shade'].includes(S.tool) ? 'picker' : S.tool;
    const val = t === 'eraser' ? 0 : right ? (S.color2 || 0) : S.color;
    if (t === 'picker') { const i = y * vs(q)[0] + x; if (S.layer === 'ins') S.insVal = d.ins[q][i]; else if (d.col[q][i]) { if (right) S.color2 = d.col[q][i]; else S.color = d.col[q][i]; } hooks.picked(); return; }
    if (t === 'wand') { const [w, hh] = vs(q), m = new Uint8Array(w * hh); for (const [a, b] of region(d, q, x, y, false)) m[b * w + a] = 1; setSel(q, m, e.shiftKey); draw(); return; }
    if (t === 'select') { drag = { kind: 'select', q, x0: x, y0: y, add: e.shiftKey }; return; }
    if (t === 'lasso') { lasso = { q, pts: [[fx, fy]], add: e.shiftKey }; return; }
    if (t === 'grab') { hooks.pushUndo('part'); drag = { kind: 'grab', q, x0: x, y0: y, off: hooks.frameOff().slice(), undoable: true }; return; }
    if (locked()) return;
    if (t === 'move') {
      hooks.pushUndo('part');
      if (S.sel && S.sel.q === q) { S.float = grab(q, true); S.sel = null; hooks.selChanged(); hooks.changed('part'); drag = { kind: 'float', x0: x, y0: y, fx: S.float.x, fy: S.float.y }; return; }
      drag = { kind: 'shift', q, x0: x, y0: y, col: d.col[q].slice(), ins: d.ins[q].slice() }; return;
    }
    hooks.pushUndo('part');
    drag = { kind: 'paint', q, x0: x, y0: y, lx: x, ly: y, val, undoable: true, right };
    if (t === 'pencil' || t === 'eraser') { for (const [a, b] of stamp(q, [[x, y]])) setCell(d, q, a, b, val); hooks.changed('part'); }
    else if (t === 'shade') { drag.seen = new Set(); for (const [a, b] of stamp(q, [[x, y]])) { drag.seen.add(b * 1e4 + a); shade(d, q, a, b, right ? 1 : -1); } hooks.changed('part'); }
    else if (t === 'fill') { for (const [a, b] of region(d, q, x, y, S.layer === 'ins')) setCell(d, q, a, b, val); if (S.mirror && q !== 'side') for (const [a, b] of region(d, q, vs(q)[0] - 1 - x, y, S.layer === 'ins')) setCell(d, q, a, b, val); drag = null; hooks.changed('part'); }
    else if (t === 'replace') { const from = d.col[q][y * vs(q)[0] + x]; if (from && val) for (const v of VIEWS) { const A = d.col[v]; for (let i = 0; i < A.length; i++) if (A[i] === from) A[i] = val; } drag = null; hooks.changed('part'); }
    else shape(x, y, e);
  });
  function shape(x, y, e) {
    const dr = drag, t = S.tool, f = t.endsWith('f'); let c = null;
    if (t === 'line' || t === 'grad') { const [ex, ey] = e.shiftKey ? snapLine(dr.x0, dr.y0, x, y) : [x, y]; c = t === 'grad' ? lineCells(dr.x0, dr.y0, ex, ey) : stamp(dr.q, lineCells(dr.x0, dr.y0, ex, ey)); dr.end = [ex, ey]; }
    else if (t.startsWith('rect')) c = mirrorAll(dr.q, rectCells(...box(dr.x0, dr.y0, x, y, e), f));
    else if (t.startsWith('ell')) c = mirrorAll(dr.q, ellCells(...box(dr.x0, dr.y0, x, y, e), f));
    if (c) { overlay = { q: dr.q, cells: c, val: t === 'grad' ? -2 : dr.val }; dr.cells = c; draw(); }
  }
  canvas.addEventListener('pointermove', e => {
    if (pointers.has(e.pointerId)) { const p = pointers.get(e.pointerId); p.x = e.clientX; p.y = e.clientY; }
    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()], dd = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, bb = canvas.getBoundingClientRect();
      ox += (mx - pinch.mx) * dpr; oy += (my - pinch.my) * dpr; pinch.moved += Math.abs(mx - pinch.mx) + Math.abs(my - pinch.my) + Math.abs(dd - pinch.d);
      if (Math.abs(dd - pinch.d) > 6) { zoomAt(dd / pinch.d, (mx - bb.left) * dpr, (my - bb.top) * dpr); pinch.d = dd; }
      pinch.mx = mx; pinch.my = my; draw(); return;
    }
    if (pan) { ox = pan.ox + (e.clientX - pan.x) * dpr; oy = pan.oy + (e.clientY - pan.y) * dpr; draw(); return; }
    if (orbit) { hooks.orbit(e.clientX - orbit.x, e.clientY - orbit.y, 'move'); return; }
    const h = hit(e); hover = h && !h.three ? { q: h.q, lx: h.x, ly: h.y } : null; hooks.hover(hover);
    if (lasso) { const [, , fx, fy] = localIn(lasso.q, e); lasso.pts.push([fx, fy]); draw(); return; }
    if (!drag) { draw(); return; }
    const dr = drag, { d } = hooks.part();
    if (dr.kind === 'float') { const F = S.float, [x, y] = localIn(F.q, e); F.x = dr.fx + x - dr.x0; F.y = dr.fy + y - dr.y0; draw(); return; }
    const [x, y] = localIn(dr.q, e);
    if (dr.kind === 'grab') {
      const dx = x - dr.x0, dy = y - dr.y0, o = dr.off.slice();
      if (dr.q === 'front') { o[0] += dx; o[1] -= dy; } else if (dr.q === 'side') { o[2] -= dx; o[1] -= dy; } else { o[0] += dx; o[2] += dy; }
      hooks.setFrameOff(o); return;
    }
    if (dr.kind === 'select') { overlay = { q: dr.q, cells: [], val: -1, rect: box(dr.x0, dr.y0, x, y, e) }; draw(); return; }
    if (dr.kind === 'shift') {
      const [w, hh] = vs(dr.q), dx = x - dr.x0, dy = y - dr.y0, C = d.col[dr.q], I = d.ins[dr.q]; C.fill(0); I.fill(0);
      for (let yy = 0; yy < hh; yy++) for (let xx = 0; xx < w; xx++) { const sx = xx - dx, sy = yy - dy; if (sx >= 0 && sy >= 0 && sx < w && sy < hh) { C[yy * w + xx] = dr.col[sy * w + sx]; I[yy * w + xx] = dr.ins[sy * w + sx]; } }
      hooks.changed('part'); return;
    }
    if (S.tool === 'pencil' || S.tool === 'eraser') { for (const [a, b] of stamp(dr.q, lineCells(dr.lx, dr.ly, x, y))) setCell(d, dr.q, a, b, dr.val); dr.lx = x; dr.ly = y; hooks.changed('part'); }
    else if (S.tool === 'shade') { for (const [a, b] of stamp(dr.q, lineCells(dr.lx, dr.ly, x, y))) { const k = b * 1e4 + a; if (dr.seen.has(k)) continue; dr.seen.add(k); shade(d, dr.q, a, b, dr.right ? 1 : -1); } dr.lx = x; dr.ly = y; hooks.changed('part'); }
    else shape(x, y, e);
  });
  const end = e => {
    pointers.delete(e.pointerId);
    if (pinch) { if (pointers.size === 0) { if (performance.now() - pinch.t < 260 && pinch.moved < 20) hooks.undo(); pinch = null; } return; }
    if (pan) { pan = null; return; }
    if (orbit) { orbit = null; hooks.orbit(0, 0, 'end'); return; }
    if (lasso) {
      const [w, h] = vs(lasso.q), m = new Uint8Array(w * h), P = lasso.pts;
      const inside = (x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inside(x + .5, y + .5)) m[y * w + x] = 1;
      setSel(lasso.q, m, lasso.add); lasso = null; draw(); return;
    }
    if (!drag) return;
    const dr = drag, { d } = hooks.part();
    if (dr.kind === 'select' && overlay && overlay.rect) {
      const [w, h] = vs(dr.q), m = new Uint8Array(w * h), [a, b, c2, d2] = overlay.rect;
      for (let y = Math.max(0, Math.min(b, d2)); y <= Math.min(h - 1, Math.max(b, d2)); y++) for (let x = Math.max(0, Math.min(a, c2)); x <= Math.min(w - 1, Math.max(a, c2)); x++) m[y * w + x] = 1;
      setSel(dr.q, m, dr.add);
    } else if (dr.kind === 'select') { S.sel = null; hooks.selChanged(); }
    if (dr.kind === 'paint' && dr.cells) { if (S.tool === 'grad') gradient(d, dr.q, [dr.x0, dr.y0], dr.end || [dr.x0, dr.y0]); else for (const [a, b] of dr.cells) setCell(d, dr.q, a, b, dr.val); hooks.changed('part'); }
    if (dr.kind === 'float') hooks.changed('view');
    if (dr.kind === 'grab') hooks.changed('part');
    overlay = null; drag = null; draw();
  };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => { if (!drag && !pan && !orbit) { hover = null; hooks.hover(null); draw(); } });

  // ---------- рисование ----------
  function viewImages(q, d, meta, pal) {
    const [w, h] = vs(q), blk = Math.max(2, Math.round(Math.max(w, h) / 8)), bg = bgC[q], fg = fgC[q];
    if (bg.width !== w || bg.height !== h) { bg.width = fg.width = w; bg.height = fg.height = h; }
    const bx = bg.getContext('2d'), fx = fg.getContext('2d'), bi = bx.createImageData(w, h), fi = fx.createImageData(w, h);
    const dim = meta.kind === 'lathe' && q === 'side' || meta.kind === 'prim' || (meta.kind === 'extrude' && meta.ext.view !== q);
    const maxD = Math.max(S.proj.W, S.proj.H, S.proj.D) - 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4, ch = ((x / blk | 0) + (y / blk | 0)) & 1, c = dim ? (ch ? [92, 94, 100] : [80, 82, 88]) : ch ? [140, 140, 140] : [168, 168, 168];
      bi.data[o] = c[0]; bi.data[o + 1] = c[1]; bi.data[o + 2] = c[2]; bi.data[o + 3] = 255;
      const i = y * w + x, v = d.col[q][i]; if (!v) continue;
      let p = pal[v - 1] || [255, 0, 255];
      if (S.layer === 'ins') { const k = d.ins[q][i] / Math.max(1, maxD); p = [p[0] * (1 - .7 * k) + 40 * k, p[1] * (1 - .7 * k) + 90 * k, p[2] * (1 - .7 * k) + 200 * k]; }
      fi.data[o] = p[0]; fi.data[o + 1] = p[1]; fi.data[o + 2] = p[2]; fi.data[o + 3] = 255;
    }
    bx.putImageData(bi, 0, 0); fx.putImageData(fi, 0, 0);
  }
  function onionImage(q, data, rgb) {
    const [w, h] = vs(q), c = onC[q]; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const x = c.getContext('2d'), im = x.createImageData(w, h);
    for (let i = 0; i < w * h; i++) if (data.col[q][i]) { im.data[i * 4] = rgb[0]; im.data[i * 4 + 1] = rgb[1]; im.data[i * 4 + 2] = rgb[2]; im.data[i * 4 + 3] = 110; }
    x.putImageData(im, 0, 0); return c;
  }
  function draw() {
    if (!canvas.width) return; L = layout();
    const W = canvas.width, H = canvas.height, { meta, d } = hooks.part(), vol = hooks.vol(), pal = S.proj.palette.map(hex2rgb), dd = dims();
    const cs = getComputedStyle(sheet), ink = cs.color || '#ddd';
    ctx.fillStyle = cs.backgroundColor || '#2a2d33'; ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;
    const fsz = Math.max(10, Math.round(11 * dpr)), off = hooks.frameOff();
    for (const q of VIEWS) {
      viewImages(q, d, meta, pal);
      const r = R(q), pw = r.w * r.c, ph = r.h * r.c;
      ctx.drawImage(bgC[q], r.x, r.y, pw, ph);
      const ref = S.refs[q]; if (ref && ref.bitmap) { ctx.globalAlpha = ref.opacity; ctx.imageSmoothingEnabled = true; ctx.drawImage(ref.bitmap, r.x, r.y, pw, ph); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; }
      if (S.onion) { const pv = hooks.frameData(-1), nx = hooks.frameData(1); if (pv) ctx.drawImage(onionImage(q, pv, [230, 80, 70]), r.x, r.y, pw, ph); if (nx && nx !== pv) ctx.drawImage(onionImage(q, nx, [80, 200, 110]), r.x, r.y, pw, ph); }
      ctx.drawImage(fgC[q], r.x, r.y, pw, ph);
      if (vol && !(meta.kind === 'lathe' && q === 'side')) {
        const P = vol.proj[q], dm = vol.dead[meta.id] && vol.dead[meta.id][q], C = d.col[q];
        if (S.ov.proj) { ctx.fillStyle = 'rgba(90,170,255,.28)'; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { if (C[y * r.w + x]) continue; const j = localToWorldProj(dd, q, off, x, y); if (j >= 0 && P[j]) ctx.fillRect(r.x + x * r.c, r.y + y * r.c, r.c, r.c); } }
        if (S.ov.dead && dm) { ctx.strokeStyle = 'rgba(230,40,40,.95)'; ctx.fillStyle = 'rgba(230,40,40,.35)'; ctx.lineWidth = Math.max(1, r.c / 8); ctx.beginPath(); for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (dm[y * r.w + x]) { const px = r.x + x * r.c, py = r.y + y * r.c; ctx.fillRect(px, py, r.c, r.c); if (r.c >= 6) { ctx.moveTo(px, py + r.c); ctx.lineTo(px + r.c, py); } } ctx.stroke(); }
      }
      if (S.layer === 'ins' && r.c >= 16) {
        ctx.fillStyle = '#fff'; ctx.font = `600 ${Math.floor(r.c * 0.45)}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const i = y * r.w + x; if (d.col[q][i] && d.ins[q][i]) ctx.fillText(d.ins[q][i], r.x + (x + .5) * r.c, r.y + (y + .5) * r.c); }
        ctx.textAlign = 'start';
      }
      if (r.c >= 10 && S.ov.grid) { ctx.strokeStyle = 'rgba(0,0,0,.13)'; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 1; i < r.w; i++) { const X = Math.round(r.x + i * r.c) + .5; ctx.moveTo(X, r.y); ctx.lineTo(X, r.y + ph); } for (let i = 1; i < r.h; i++) { const Y = Math.round(r.y + i * r.c) + .5; ctx.moveTo(r.x, Y); ctx.lineTo(r.x + pw, Y); } ctx.stroke(); }
      if (S.mirror && q !== 'side') { ctx.strokeStyle = 'rgba(239,106,76,.85)'; ctx.setLineDash([4 * dpr, 4 * dpr]); ctx.lineWidth = dpr; ctx.beginPath(); ctx.moveTo(r.x + pw / 2, r.y); ctx.lineTo(r.x + pw / 2, r.y + ph); ctx.stroke(); ctx.setLineDash([]); }
      if (q !== 'top') { ctx.fillStyle = 'rgba(120,96,60,.75)'; ctx.fillRect(r.x, r.y + ph, pw, Math.max(2, 2 * dpr)); }
      ctx.font = `600 ${fsz}px "Golos Text",sans-serif`; ctx.textBaseline = 'bottom'; ctx.fillStyle = ink;
      ctx.fillText(q === 'front' ? 'Спереди' : q === 'side' ? 'Сбоку · перед слева' : 'Сверху · перед внизу', r.x, r.y - 4 * dpr);
      if (S.ov.rulers && r.c >= 3) {
        ctx.font = `500 ${Math.max(9, Math.round(9 * dpr))}px "Golos Text",sans-serif`; ctx.fillStyle = 'rgba(128,128,128,.95)'; ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
        const step = r.c >= 12 ? 4 : 8;
        for (let y = 0; y <= r.h; y += step) ctx.fillText(q === 'top' ? y : r.h - y, r.x - 3 * dpr, r.y + y * r.c);
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        for (let x = step; x < r.w; x += step) ctx.fillText(q === 'side' ? r.w - x : x, r.x + x * r.c, r.y + ph + 4 * dpr);
        ctx.textAlign = 'start';
      }
    }
    if (L.three) {
      const { x: X, y: Y, w: w3, h: h3 } = R3();
      ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(X, Y, w3, h3);
      const img = hooks.previewImage();
      if (img) { const k = Math.min((w3 - 8 * dpr) / img.width, (h3 - 8 * dpr) / img.height), kk = k >= 1 ? Math.floor(k) : k, iw = img.width * kk, ih = img.height * kk; ctx.drawImage(img, X + (w3 - iw) / 2, Y + (h3 - ih) / 2, iw, ih); }
      ctx.fillStyle = ink; ctx.globalAlpha = .7; ctx.font = `500 ${fsz}px "Golos Text",sans-serif`; ctx.textBaseline = 'bottom'; ctx.fillText('Объём · тяните, чтобы вращать', X, Y - 4 * dpr); ctx.globalAlpha = 1;
    }
    if (hover && S.ov.guides) {
      const { q, lx: hx, ly: hy } = hover; ctx.fillStyle = 'rgba(239,106,76,.2)';
      const rowAt = (qq, rr) => { const r = R(qq); if (rr >= 0 && rr < r.h) ctx.fillRect(r.x, r.y + rr * r.c, r.w * r.c, r.c); };
      const colAt = (qq, cc) => { const r = R(qq); if (cc >= 0 && cc < r.w) ctx.fillRect(r.x + cc * r.c, r.y, r.c, r.h * r.c); };
      if (q === 'front') { rowAt('side', hy); colAt('top', hx); }
      if (q === 'side') { rowAt('front', hy); rowAt('top', dd.D - 1 - hx); }
      if (q === 'top') { colAt('front', hx); colAt('side', dd.D - 1 - hy); }
    }
    const hv = hooks.hoverVoxel();
    if (hv) {
      const lx = hv.x - off[0], ly = hv.y - off[1], lz = hv.z - off[2];
      ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = Math.max(2, 2 * dpr);
      for (const [q, x, y] of [['front', lx, dd.H - 1 - ly], ['side', dd.D - 1 - lz, dd.H - 1 - ly], ['top', lx, lz]]) { const r = R(q); if (x < 0 || y < 0 || x >= r.w || y >= r.h) continue; const [X, Y, c] = cellRect(q, x, y); ctx.strokeRect(X - 1, Y - 1, c + 2, c + 2); }
    }
    const ants = (q, m, X0, Y0, w, h) => {
      ctx.beginPath();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!m[y * w + x]) continue; const [px, py, c] = cellRect(q, X0 + x, Y0 + y);
        if (x === 0 || !m[y * w + x - 1]) { ctx.moveTo(px, py); ctx.lineTo(px, py + c); }
        if (x === w - 1 || !m[y * w + x + 1]) { ctx.moveTo(px + c, py); ctx.lineTo(px + c, py + c); }
        if (y === 0 || !m[(y - 1) * w + x]) { ctx.moveTo(px, py); ctx.lineTo(px + c, py); }
        if (y === h - 1 || !m[(y + 1) * w + x]) { ctx.moveTo(px, py + c); ctx.lineTo(px + c, py + c); }
      }
      ctx.lineWidth = Math.max(1, dpr); ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.setLineDash([4 * dpr, 4 * dpr]); ctx.strokeStyle = '#000'; ctx.stroke(); ctx.setLineDash([]);
    };
    if (S.sel) { const [w, h] = vs(S.sel.q); ants(S.sel.q, S.sel.mask, 0, 0, w, h); }
    if (S.float) {
      const F = S.float, [vw, vh] = vs(F.q); ctx.globalAlpha = .9;
      for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) { const j = y * F.w + x; if (!F.mask[j] || !F.col[j]) continue; const X = F.x + x, Y = F.y + y; if (X < 0 || Y < 0 || X >= vw || Y >= vh) continue; const p = pal[F.col[j] - 1]; ctx.fillStyle = `rgb(${p[0]},${p[1]},${p[2]})`; const [px, py, c] = cellRect(F.q, X, Y); ctx.fillRect(px, py, c, c); }
      ctx.globalAlpha = 1; ants(F.q, F.mask, F.x, F.y, F.w, F.h);
    }
    if (lasso && lasso.pts.length > 1) { const r = R(lasso.q); ctx.beginPath(); lasso.pts.forEach(([x, y], i) => { const X = r.x + x * r.c, Y = r.y + y * r.c; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.strokeStyle = ACC; ctx.lineWidth = 1.5 * dpr; ctx.stroke(); }
    if (overlay) {
      if (overlay.val === -1) { const rr = overlay.rect, x0 = Math.min(rr[0], rr[2]), y0 = Math.min(rr[1], rr[3]), [X, Y, c] = cellRect(overlay.q, x0, y0); ctx.strokeStyle = ACC; ctx.lineWidth = dpr; ctx.setLineDash([4 * dpr, 3 * dpr]); ctx.strokeRect(X, Y, (Math.abs(rr[2] - rr[0]) + 1) * c, (Math.abs(rr[3] - rr[1]) + 1) * c); ctx.setLineDash([]); }
      else { const p = overlay.val > 0 ? pal[overlay.val - 1] : overlay.val === -2 ? [80, 140, 255] : [255, 255, 255]; ctx.fillStyle = `rgba(${p[0]},${p[1]},${p[2]},.7)`; const [w, h] = vs(overlay.q); for (const [x, y] of overlay.cells) if (x >= 0 && y >= 0 && x < w && y < h) { const [X, Y, c] = cellRect(overlay.q, x, y); ctx.fillRect(X, Y, c, c); } }
    }
    if (hover) { const [X, Y, c] = cellRect(hover.q, hover.lx, hover.ly); ctx.strokeStyle = ACC; ctx.lineWidth = Math.max(1, c / 6); ctx.strokeRect(X, Y, c, c); }
    for (const q of VIEWS) { const r = R(q), act = q === hooks.activeView(); ctx.strokeStyle = act ? ACC : 'rgba(0,0,0,.45)'; ctx.lineWidth = act ? 2 * dpr : dpr; ctx.strokeRect(r.x - .5, r.y - .5, r.w * r.c + 1, r.h * r.c + 1); }
  }
  return api;
}

// Холст трёх видов: масштаб и панорама, инструменты, выделение, буфер, подсказки.
import { VIEWS, hex2rgb, localToWorldProj } from '../core/model.js';

export const ORG = { top: [0, 0], front: [0, 1], side: [1, 1] };
export const NAMES = { front: 'Спереди', side: 'Сбоку', top: 'Сверху' };
const ACC = '#ef6a4c';

export function createEditor({ canvas, sheet, S, hooks }) {
  const ctx = canvas.getContext('2d');
  const bg = document.createElement('canvas'), fg = document.createElement('canvas'), on = document.createElement('canvas');
  let s = 8, ox = 0, oy = 0, fitted = false, dpr = 1;
  let hover = null, drag = null, overlay = null, pan = null, spaceDown = false, lasso = null;
  const pointers = new Map(); let pinch = null, penSeen = false;

  const N = () => S.proj.N;
  const quad = (gx, gy) => { const n = N(); if (gx < 0 || gy < 0 || gx >= 2 * n || gy >= 2 * n) return null; const qx = gx < n ? 0 : 1, qy = gy < n ? 0 : 1; return qx === 0 && qy === 0 ? 'top' : qx === 0 ? 'front' : qy === 1 ? 'side' : null; };
  const local = (q, gx, gy) => { const [a, b] = ORG[q], n = N(); return [gx - a * n, gy - b * n]; };
  const evGrid = e => { const r = canvas.getBoundingClientRect(); const x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr; return [(x - ox) / s, (y - oy) / s]; };

  function resize() {
    dpr = window.devicePixelRatio || 1;
    const b = sheet.getBoundingClientRect(), w = Math.max(50, Math.floor(b.width * dpr)), h = Math.max(50, Math.floor(b.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; canvas.style.width = b.width + 'px'; canvas.style.height = b.height + 'px'; fitted = false; }
    if (!fitted) fit(S.focus || undefined);
  }
  function fit(q) {
    const n = N(), W = canvas.width, H = canvas.height, pad = 12 * dpr;
    if (q) { s = Math.max(1, Math.floor(Math.min(W - 2 * pad, H - 2 * pad) / n)); const [a, b] = ORG[q]; ox = (W - n * s) / 2 - a * n * s; oy = (H - n * s) / 2 - b * n * s; }
    else { s = Math.max(1, Math.floor(Math.min(W - 2 * pad, H - 2 * pad) / (2 * n))); ox = Math.round((W - 2 * n * s) / 2); oy = Math.round((H - 2 * n * s) / 2); }
    fitted = true; S.focus = q || null; draw();
  }
  function zoomAt(f, cx, cy) {
    let ns = s * f; ns = ns >= 2 ? Math.round(ns) : ns; ns = Math.max(0.5, Math.min(96, ns)); if (ns === s) ns = Math.max(0.5, Math.min(96, s + (f > 1 ? 1 : -1)));
    ox = cx - (cx - ox) * ns / s; oy = cy - (cy - oy) * ns / s; s = ns; draw();
  }

  // ---------- изменение пикселей ----------
  const inSel = (q, x, y) => !S.sel || S.sel.q !== q || S.sel.mask[y * N() + x];
  function setCell(d, q, x, y, val) {
    const n = N(); if (x < 0 || y < 0 || x >= n || y >= n || !inSel(q, x, y)) return;
    const i = y * n + x;
    if (S.layer === 'ins') { if (d.col[q][i]) d.ins[q][i] = val ? S.insVal : 0; }
    else { d.col[q][i] = val; if (!val) d.ins[q][i] = 0; }
  }
  function stamp(cells) {
    const out = [], a = (S.brush - 1) >> 1, n = N();
    for (const [x, y] of cells) for (let dy = 0; dy < S.brush; dy++) for (let dx = 0; dx < S.brush; dx++) { out.push([x + dx - a, y + dy - a]); if (S.mirror) out.push([n - 1 - (x + dx - a), y + dy - a]); }
    return out;
  }
  const mirrorAll = cells => S.mirror ? cells.concat(cells.map(([x, y]) => [N() - 1 - x, y])) : cells;
  function lineCells(x0, y0, x1, y1) { const o = [], dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (;;) { o.push([x0, y0]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } return o; }
  function snapLine(x0, y0, x1, y1) {
    const dx = x1 - x0, dy = y1 - y0; if (!dx && !dy) return [x1, y1];
    let best = null, bc = -2;
    for (const [a, b] of [[1, 0], [2, 1], [1, 1], [1, 2], [0, 1]]) for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const vx = a * sx, vy = b * sy, c = (dx * vx + dy * vy) / (Math.hypot(dx, dy) * Math.hypot(vx, vy)); if (c > bc) { bc = c; best = [vx, vy]; }
    }
    const t = Math.round((dx * best[0] + dy * best[1]) / (best[0] ** 2 + best[1] ** 2));
    return [x0 + t * best[0], y0 + t * best[1]];
  }
  function box(x0, y0, x1, y1, e) {
    let dx = x1 - x0, dy = y1 - y0;
    if (e.shiftKey) { const m = Math.max(Math.abs(dx), Math.abs(dy)); dx = Math.sign(dx || 1) * m; dy = Math.sign(dy || 1) * m; }
    if (e.altKey) return [x0 - dx, y0 - dy, x0 + dx, y0 + dy];
    return [x0, y0, x0 + dx, y0 + dy];
  }
  function rectCells(x0, y0, x1, y1, f) { const o = [], a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), d = Math.max(y0, y1); for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) if (f || x === a || x === b || y === c || y === d) o.push([x, y]); return o; }
  function ellCells(x0, y0, x1, y1, f) {
    const a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), d = Math.max(y0, y1);
    const cx = (a + b + 1) / 2, cy = (c + d + 1) / 2, rx = (b - a + 1) / 2, ry = (d - c + 1) / 2, inE = (x, y) => ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1.0001, o = [];
    for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) if (inE(x, y) && (f || !inE(x - 1, y) || !inE(x + 1, y) || !inE(x, y - 1) || !inE(x, y + 1))) o.push([x, y]);
    return o;
  }
  function flood(d, q, x, y, val) {
    const n = N(), L = S.layer === 'ins' ? d.ins[q] : d.col[q], col = d.col[q], t = L[y * n + x];
    if (S.layer === 'ins' && !col[y * n + x]) return;
    const seen = new Uint8Array(n * n), st = [[x, y]], cells = [];
    while (st.length) { const [cx, cy] = st.pop(); if (cx < 0 || cy < 0 || cx >= n || cy >= n) continue; const i = cy * n + cx; if (seen[i] || L[i] !== t || (S.layer === 'ins' && !col[i]) || !inSel(q, cx, cy)) continue; seen[i] = 1; cells.push([cx, cy]); st.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]); }
    for (const [a, b] of cells) setCell(d, q, a, b, val);
    return cells;
  }
  function regionMask(d, q, x, y) {
    const n = N(), A = d.col[q], t = A[y * n + x], m = new Uint8Array(n * n), st = [[x, y]];
    while (st.length) { const [cx, cy] = st.pop(); if (cx < 0 || cy < 0 || cx >= n || cy >= n) continue; const i = cy * n + cx; if (m[i] || A[i] !== t) continue; m[i] = 1; st.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]); }
    return m;
  }
  function setSel(q, m, add) {
    const n = N();
    if (add && S.sel && S.sel.q === q) for (let i = 0; i < m.length; i++) m[i] |= S.sel.mask[i];
    let any = false; for (let i = 0; i < m.length; i++) if (m[i]) { any = true; break; }
    S.sel = any ? { q, mask: m } : null; hooks.selChanged();
    void n;
  }
  function selBBox(sel) { const n = N(); let x0 = n, y0 = n, x1 = -1, y1 = -1; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (sel.mask[y * n + x]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return x1 < 0 ? null : [x0, y0, x1, y1]; }

  // ---------- буфер и плавающий фрагмент ----------
  function grab(q, cut) {
    const { d } = hooks.part(), n = N(), sel = S.sel && S.sel.q === q ? S.sel : { q, mask: new Uint8Array(n * n).fill(1) };
    const bb = selBBox(sel); if (!bb) return null;
    const [x0, y0, x1, y1] = bb, w = x1 - x0 + 1, h = y1 - y0 + 1, col = new Uint8Array(w * h), ins = new Uint8Array(w * h), mask = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y0 + y) * n + x0 + x; if (!sel.mask[i]) continue; mask[y * w + x] = 1; col[y * w + x] = d.col[q][i]; ins[y * w + x] = d.ins[q][i]; if (cut) { d.col[q][i] = 0; d.ins[q][i] = 0; } }
    return { x: x0, y: y0, w, h, col, ins, mask, q };
  }
  function commitFloat() {
    const F = S.float; if (!F) return; const { d } = hooks.part(), n = N();
    for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) { const j = y * F.w + x; if (!F.mask[j]) continue; const X = F.x + x, Y = F.y + y; if (X < 0 || Y < 0 || X >= n || Y >= n) continue; if (!F.col[j]) continue; d.col[F.q][Y * n + X] = F.col[j]; d.ins[F.q][Y * n + X] = F.ins[j]; }
    S.float = null; hooks.changed('part'); draw();
  }
  const api = {
    fit, draw, resize, get scale() { return s; },
    copy(cut) {
      const q = (S.sel && S.sel.q) || (hover && hover.q) || 'front';
      if (cut) hooks.pushUndo('part');
      const g = grab(q, cut); if (!g) return false; S.clip = g; if (cut) { S.sel = null; hooks.changed('part'); } return true;
    },
    paste() {
      if (!S.clip) return false; commitFloat();
      const q = (hover && hover.q) || (S.sel && S.sel.q) || S.clip.q, c = S.clip, n = N();
      hooks.pushUndo('part');
      S.float = { ...c, q, col: c.col.slice(), ins: c.ins.slice(), mask: c.mask.slice(), x: c.x + c.w <= n ? c.x : 0, y: c.y + c.h <= n ? c.y : 0 };
      S.sel = null; hooks.selChanged(); draw(); return true;
    },
    del() {
      if (!S.sel) return false; const { d } = hooks.part(), q = S.sel.q; hooks.pushUndo('part');
      for (let i = 0; i < S.sel.mask.length; i++) if (S.sel.mask[i]) { if (S.layer === 'ins') d.ins[q][i] = 0; else { d.col[q][i] = 0; d.ins[q][i] = 0; } }
      hooks.changed('part'); return true;
    },
    selectAll() { const q = (hover && hover.q) || (S.sel && S.sel.q) || 'front'; setSel(q, new Uint8Array(N() * N()).fill(1)); draw(); },
    deselect() { commitFloat(); S.sel = null; hooks.selChanged(); draw(); },
    commitFloat,
    transform(op) {
      let F = S.float;
      if (!F) { const q = S.sel && S.sel.q; if (!q) return false; hooks.pushUndo('part'); F = grab(q, true); if (!F) return false; S.float = F; S.sel = null; hooks.selChanged(); }
      const { w, h } = F, nc = new Uint8Array(w * h), ni = new Uint8Array(w * h), nm = new Uint8Array(w * h);
      let W2 = w, H2 = h;
      if (op === 'cw' || op === 'ccw') { W2 = h; H2 = w; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let X = x, Y = y;
        if (op === 'fh') X = w - 1 - x; else if (op === 'fv') Y = h - 1 - y;
        else if (op === 'cw') { X = h - 1 - y; Y = x; } else if (op === 'ccw') { X = y; Y = w - 1 - x; }
        const j = Y * W2 + X, i = y * w + x; nc[j] = F.col[i]; ni[j] = F.ins[i]; nm[j] = F.mask[i];
      }
      Object.assign(F, { w: W2, h: H2, col: nc, ins: ni, mask: nm }); hooks.changed('view'); draw(); return true;
    },
    moveFloatTo(q) { if (S.float) { S.float.q = q; draw(); } },
    hoverView: () => hover && hover.q,
  };

  // ---------- указатель ----------
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { e.preventDefault(); const r = canvas.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.25 : 0.8, (e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr); }, { passive: false });
  canvas.addEventListener('dblclick', e => { const [gx, gy] = evGrid(e), q = quad(Math.floor(gx), Math.floor(gy)); if (S.focus || !q) fit(); else fit(q); });
  window.addEventListener('keydown', e => { if (e.code === 'Space' && !e.target.matches('input,select,textarea')) { spaceDown = true; canvas.style.cursor = 'grab'; e.preventDefault(); } });
  window.addEventListener('keyup', e => { if (e.code === 'Space') { spaceDown = false; canvas.style.cursor = ''; } });

  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), type: e.pointerType });
    if (e.pointerType === 'pen') penSeen = true;
    if (pointers.size === 2) { // щипок: отменить начатый штрих
      if (drag && drag.undone === false) { hooks.cancelStroke(); }
      drag = null; overlay = null; lasso = null;
      const [a, b] = [...pointers.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, t: performance.now(), moved: 0 };
      return;
    }
    if (pointers.size > 2) return;
    if (e.pointerType === 'touch' && penSeen) { pan = { x: e.clientX, y: e.clientY, ox, oy }; return; }
    if (e.button === 1 || spaceDown || S.tool === 'hand') { pan = { x: e.clientX, y: e.clientY, ox, oy }; return; }
    const [fx, fy] = evGrid(e), gx = Math.floor(fx), gy = Math.floor(fy);
    const F = S.float;
    if (F && S.tool === 'move') { const q = quad(gx, gy) || F.q; const [x, y] = local(F.q, gx, gy); drag = { kind: 'float', x0: x, y0: y, fx: F.x, fy: F.y, q }; return; }
    if (F) commitFloat();
    const q = quad(gx, gy); if (!q) { if (S.sel) api.deselect(); return; }
    const [x, y] = local(q, gx, gy), { d } = hooks.part(), erase = e.button === 2 || S.tool === 'eraser', val = erase ? 0 : S.color;
    const t = e.altKey && ['pencil', 'eraser', 'fill', 'replace'].includes(S.tool) ? 'picker' : S.tool;
    if (t === 'picker') { const i = y * N() + x; if (S.layer === 'ins') { S.insVal = d.ins[q][i]; } else if (d.col[q][i]) S.color = d.col[q][i]; hooks.picked(); return; }
    if (t === 'wand') { setSel(q, regionMask(d, q, x, y), e.shiftKey); draw(); return; }
    if (t === 'select') { drag = { kind: 'select', q, x0: x, y0: y, add: e.shiftKey }; return; }
    if (t === 'lasso') { lasso = { q, pts: [[fx - ORG[q][0] * N(), fy - ORG[q][1] * N()]], add: e.shiftKey }; return; }
    if (t === 'move') {
      hooks.pushUndo('part');
      if (S.sel && S.sel.q === q) { S.float = grab(q, true); S.sel = null; hooks.selChanged(); hooks.changed('part'); const F2 = S.float; drag = { kind: 'float', x0: x, y0: y, fx: F2.x, fy: F2.y }; return; }
      drag = { kind: 'shift', q, x0: x, y0: y, col: d.col[q].slice(), ins: d.ins[q].slice() }; return;
    }
    hooks.pushUndo('part');
    drag = { kind: 'paint', q, x0: x, y0: y, lx: x, ly: y, val, undone: false, e };
    if (t === 'pencil' || t === 'eraser') { for (const [a, b] of stamp([[x, y]])) setCell(d, q, a, b, val); hooks.changed('part'); }
    else if (t === 'fill') { flood(d, q, x, y, val); if (S.mirror && N() - 1 - x !== x) flood(d, q, N() - 1 - x, y, val); drag = null; hooks.changed('part'); }
    else if (t === 'replace') {
      const from = d.col[q][y * N() + x];
      if (from && !erase) for (const v of VIEWS) { const A = d.col[v]; for (let i = 0; i < A.length; i++) if (A[i] === from) A[i] = S.color; }
      drag = null; hooks.changed('part');
    }
    else shape(x, y, e);
  });
  function shape(x, y, e) {
    const dr = drag, t = S.tool, f = t.endsWith('f');
    let c = null;
    if (t === 'line') { const [ex, ey] = e.shiftKey ? snapLine(dr.x0, dr.y0, x, y) : [x, y]; c = stamp(lineCells(dr.x0, dr.y0, ex, ey)); }
    else if (t.startsWith('rect')) { const b = box(dr.x0, dr.y0, x, y, e); c = mirrorAll(rectCells(...b, f)); }
    else if (t.startsWith('ell')) { const b = box(dr.x0, dr.y0, x, y, e); c = mirrorAll(ellCells(...b, f)); }
    if (c) { overlay = { q: dr.q, cells: c, val: dr.val }; dr.cells = c; draw(); }
  }
  canvas.addEventListener('pointermove', e => {
    if (pointers.has(e.pointerId)) { const p = pointers.get(e.pointerId); p.x = e.clientX; p.y = e.clientY; }
    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()], dd = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const r = canvas.getBoundingClientRect();
      ox += (mx - pinch.mx) * dpr; oy += (my - pinch.my) * dpr; pinch.moved += Math.abs(mx - pinch.mx) + Math.abs(my - pinch.my) + Math.abs(dd - pinch.d);
      if (Math.abs(dd - pinch.d) > 6) { zoomAt(dd / pinch.d, (mx - r.left) * dpr, (my - r.top) * dpr); pinch.d = dd; }
      pinch.mx = mx; pinch.my = my; draw(); return;
    }
    if (pan) { ox = pan.ox + (e.clientX - pan.x) * dpr; oy = pan.oy + (e.clientY - pan.y) * dpr; draw(); return; }
    const [fx, fy] = evGrid(e), gx = Math.floor(fx), gy = Math.floor(fy), q = quad(gx, gy);
    hover = q ? { q, ...(([a, b]) => ({ lx: a, ly: b }))(local(q, gx, gy)) } : null;
    hooks.hover(hover);
    if (lasso) { lasso.pts.push([fx - ORG[lasso.q][0] * N(), fy - ORG[lasso.q][1] * N()]); draw(); return; }
    if (!drag) { draw(); return; }
    const dr = drag, { d } = hooks.part();
    if (dr.kind === 'float') { const F = S.float; const [x, y] = local(F.q, gx, gy); F.x = dr.fx + x - dr.x0; F.y = dr.fy + y - dr.y0; const nq = quad(gx, gy); if (nq && nq !== F.q && e.altKey) { F.q = nq; } draw(); return; }
    const [x, y] = local(dr.q, gx, gy);
    if (dr.kind === 'select') { const b = box(dr.x0, dr.y0, x, y, e); overlay = { q: dr.q, cells: rectCells(...b, true), val: -1, rect: b }; draw(); return; }
    if (dr.kind === 'shift') {
      const n = N(), dx = x - dr.x0, dy = y - dr.y0, C = d.col[dr.q], I = d.ins[dr.q]; C.fill(0); I.fill(0);
      for (let yy = 0; yy < n; yy++) for (let xx = 0; xx < n; xx++) { const sx = xx - dx, sy = yy - dy; if (sx >= 0 && sy >= 0 && sx < n && sy < n) { C[yy * n + xx] = dr.col[sy * n + sx]; I[yy * n + xx] = dr.ins[sy * n + sx]; } }
      hooks.changed('part'); return;
    }
    if (S.tool === 'pencil' || S.tool === 'eraser') { for (const [a, b] of stamp(lineCells(dr.lx, dr.ly, x, y))) setCell(d, dr.q, a, b, dr.val); dr.lx = x; dr.ly = y; hooks.changed('part'); }
    else shape(x, y, e);
  });
  const end = e => {
    const p = pointers.get(e.pointerId); pointers.delete(e.pointerId);
    if (pinch) { if (pointers.size === 0) { if (performance.now() - pinch.t < 260 && pinch.moved < 20) hooks.undo(); pinch = null; } return; }
    void p;
    if (pan) { pan = null; return; }
    if (lasso) {
      const n = N(), m = new Uint8Array(n * n), P = lasso.pts;
      const inside = (x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (inside(x + .5, y + .5)) m[y * n + x] = 1;
      setSel(lasso.q, m, lasso.add); lasso = null; draw(); return;
    }
    if (!drag) return;
    const dr = drag, { d } = hooks.part();
    if (dr.kind === 'select' && overlay && overlay.rect) {
      const n = N(), m = new Uint8Array(n * n), [a, b, c2, d2] = overlay.rect;
      for (let y = Math.max(0, Math.min(b, d2)); y <= Math.min(n - 1, Math.max(b, d2)); y++) for (let x = Math.max(0, Math.min(a, c2)); x <= Math.min(n - 1, Math.max(a, c2)); x++) m[y * n + x] = 1;
      setSel(dr.q, m, dr.add);
    } else if (dr.kind === 'select') { S.sel = null; hooks.selChanged(); }
    if (dr.kind === 'paint' && dr.cells) { for (const [a, b] of dr.cells) setCell(d, dr.q, a, b, dr.val); hooks.changed('part'); }
    if (dr.kind === 'float') hooks.changed('view');
    overlay = null; drag = null; draw();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => { if (!drag && !pan) { hover = null; hooks.hover(null); draw(); } });

  // ---------- рисование ----------
  function draw() {
    const n = N(), W = canvas.width, H = canvas.height; if (!W) return;
    const { meta, d } = hooks.part(), vol = hooks.vol(), pal = S.proj.palette.map(hex2rgb), blk = Math.max(2, n / 8 | 0);
    ctx.fillStyle = getComputedStyle(sheet).backgroundColor || '#2a2d33'; ctx.fillRect(0, 0, W, H);
    // фон и пиксели
    bg.width = bg.height = fg.width = fg.height = 2 * n;
    const bx = bg.getContext('2d'), fx = fg.getContext('2d'), bi = bx.createImageData(2 * n, 2 * n), fi = fx.createImageData(2 * n, 2 * n);
    const isLathe = meta.kind === 'lathe';
    for (let gy = 0; gy < 2 * n; gy++) for (let gx = 0; gx < 2 * n; gx++) {
      const q = quad(gx, gy), o = (gy * 2 * n + gx) * 4;
      let c;
      if (!q) c = ((gx + gy) % 4 < 2) ? [58, 62, 70] : [46, 50, 57];
      else if (isLathe && q === 'side') c = ((gx + gy) % 4 < 2) ? [70, 72, 78] : [60, 62, 68];
      else c = ((gx / blk | 0) + (gy / blk | 0)) & 1 ? [140, 140, 140] : [168, 168, 168];
      bi.data[o] = c[0]; bi.data[o + 1] = c[1]; bi.data[o + 2] = c[2]; bi.data[o + 3] = 255;
      if (!q) continue;
      const [a, b] = ORG[q], i = (gy - b * n) * n + gx - a * n, v = d.col[q][i];
      if (!v) continue;
      let p = pal[v - 1] || [255, 0, 255];
      if (S.layer === 'ins') { const k = d.ins[q][i] / Math.max(1, n - 1); p = [p[0] * (1 - .7 * k) + 40 * k, p[1] * (1 - .7 * k) + 90 * k, p[2] * (1 - .7 * k) + 200 * k]; }
      fi.data[o] = p[0]; fi.data[o + 1] = p[1]; fi.data[o + 2] = p[2]; fi.data[o + 3] = 255;
    }
    bx.putImageData(bi, 0, 0); fx.putImageData(fi, 0, 0);
    ctx.imageSmoothingEnabled = false;
    const G = 2 * n * s;
    ctx.drawImage(bg, ox, oy, G, G);
    // подложки
    for (const q of VIEWS) { const r = S.refs[q]; if (!r || !r.bitmap) continue; const [a, b] = ORG[q]; ctx.globalAlpha = r.opacity; ctx.imageSmoothingEnabled = true; ctx.drawImage(r.bitmap, ox + a * n * s, oy + b * n * s, n * s, n * s); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; }
    // калька прошлого кадра
    const prev = S.onion && hooks.prevData();
    if (prev) {
      on.width = on.height = 2 * n; const ox2 = on.getContext('2d'), oi = ox2.createImageData(2 * n, 2 * n);
      for (const q of VIEWS) { const [a, b] = ORG[q]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = prev.col[q][y * n + x]; if (!v) continue; const o = ((b * n + y) * 2 * n + a * n + x) * 4; oi.data[o] = 120; oi.data[o + 1] = 200; oi.data[o + 2] = 255; oi.data[o + 3] = 90; } }
      ox2.putImageData(oi, 0, 0); ctx.drawImage(on, ox, oy, G, G);
    }
    ctx.drawImage(fg, ox, oy, G, G);
    // фактическая проекция и мёртвые пиксели
    if (vol) for (const q of VIEWS) {
      if (isLathe && q === 'side') continue;
      const [a, b] = ORG[q], X0 = ox + a * n * s, Y0 = oy + b * n * s, P = vol.proj[q], dm = vol.dead[meta.id] && vol.dead[meta.id][q], C = d.col[q];
      if (S.ov.proj) { ctx.fillStyle = 'rgba(90,170,255,.28)'; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (C[y * n + x]) continue; const j = localToWorldProj(n, q, d.off, x, y); if (j >= 0 && P[j]) ctx.fillRect(X0 + x * s, Y0 + y * s, s, s); } }
      if (S.ov.dead && dm) {
        ctx.strokeStyle = 'rgba(230,40,40,.95)'; ctx.fillStyle = 'rgba(230,40,40,.35)'; ctx.lineWidth = Math.max(1, s / 8); ctx.beginPath();
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (dm[y * n + x]) { const px = X0 + x * s, py = Y0 + y * s; ctx.fillRect(px, py, s, s); if (s >= 6) { ctx.moveTo(px, py + s); ctx.lineTo(px + s, py); } }
        ctx.stroke();
      }
    }
    // числа глубины
    if (S.layer === 'ins' && s >= 16) {
      ctx.fillStyle = '#fff'; ctx.font = `600 ${Math.floor(s * 0.45)}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const q of VIEWS) { const [a, b] = ORG[q]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; if (d.col[q][i] && d.ins[q][i]) ctx.fillText(d.ins[q][i], ox + (a * n + x + .5) * s, oy + (b * n + y + .5) * s); } }
      ctx.textAlign = 'start';
    }
    if (s >= 10 && S.ov.grid) {
      ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 1; i < 2 * n; i++) { const X = Math.round(ox + i * s) + .5, Y = Math.round(oy + i * s) + .5; ctx.moveTo(X, oy); ctx.lineTo(X, oy + G); ctx.moveTo(ox, Y); ctx.lineTo(ox + G, Y); }
      ctx.stroke();
    }
    // легенда в пустой четверти
    const L = n * s, lx = ox + L, fs = Math.max(11 * dpr, Math.min(28 * dpr, L / 9));
    if (L > 90) {
      ctx.fillStyle = '#d5d2cb'; ctx.font = `600 ${fs | 0}px "Golos Text",sans-serif`; ctx.textBaseline = 'middle';
      ctx.fillText(meta.name.slice(0, 18), lx + L * 0.1, oy + L * 0.18);
      ctx.font = `500 ${fs * 0.62 | 0}px "Golos Text",sans-serif`; ctx.fillStyle = '#b8b5ae';
      const lines = [isLathe ? '↙ профиль вращения' : '↙ спереди · ↘ сбоку', '↖ сверху', S.layer === 'ins' ? 'слой: глубина ' + S.insVal : 'слой: цвет', 'пустой вид не ограничивает'];
      lines.forEach((t, k) => ctx.fillText(t, lx + L * 0.1, oy + L * (0.36 + k * 0.14)));
    }
    // направляющие
    if (hover && S.ov.guides) {
      const { q, lx: hx, ly: hy } = hover; ctx.fillStyle = 'rgba(239,106,76,.2)';
      const rowAt = (qq, r) => { const [a, b] = ORG[qq]; ctx.fillRect(ox + a * L, oy + (b * n + r) * s, L, s); };
      const colAt = (qq, c) => { const [a, b] = ORG[qq]; ctx.fillRect(ox + (a * n + c) * s, oy + b * L, s, L); };
      if (q === 'front') { rowAt('side', hy); colAt('top', hx); }
      if (q === 'side') { rowAt('front', hy); rowAt('top', n - 1 - hx); }
      if (q === 'top') { colAt('front', hx); colAt('side', n - 1 - hy); }
    }
    // выделение
    const ants = (q, m, X, Y, w, h) => {
      const [a, b] = ORG[q], X0 = ox + (a * n + X) * s, Y0 = oy + (b * n + Y) * s;
      ctx.beginPath();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!m[y * w + x]) continue; const px = X0 + x * s, py = Y0 + y * s;
        if (x === 0 || !m[y * w + x - 1]) { ctx.moveTo(px, py); ctx.lineTo(px, py + s); }
        if (x === w - 1 || !m[y * w + x + 1]) { ctx.moveTo(px + s, py); ctx.lineTo(px + s, py + s); }
        if (y === 0 || !m[(y - 1) * w + x]) { ctx.moveTo(px, py); ctx.lineTo(px + s, py); }
        if (y === h - 1 || !m[(y + 1) * w + x]) { ctx.moveTo(px, py + s); ctx.lineTo(px + s, py + s); }
      }
      ctx.lineWidth = Math.max(1, dpr); ctx.setLineDash([]); ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.setLineDash([4 * dpr, 4 * dpr]); ctx.strokeStyle = '#000'; ctx.stroke(); ctx.setLineDash([]);
    };
    if (S.sel) ants(S.sel.q, S.sel.mask, 0, 0, n, n);
    if (S.float) {
      const F = S.float, [a, b] = ORG[F.q];
      ctx.globalAlpha = .9;
      for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) { const j = y * F.w + x; if (!F.mask[j] || !F.col[j]) continue; const X = F.x + x, Y = F.y + y; if (X < 0 || Y < 0 || X >= n || Y >= n) continue; const p = pal[F.col[j] - 1]; ctx.fillStyle = `rgb(${p[0]},${p[1]},${p[2]})`; ctx.fillRect(ox + (a * n + X) * s, oy + (b * n + Y) * s, s, s); }
      ctx.globalAlpha = 1; ants(F.q, F.mask, F.x, F.y, F.w, F.h);
    }
    if (lasso && lasso.pts.length > 1) { const [a, b] = ORG[lasso.q]; ctx.beginPath(); lasso.pts.forEach(([x, y], i) => { const X = ox + (a * n + x) * s, Y = oy + (b * n + y) * s; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.strokeStyle = ACC; ctx.lineWidth = 1.5 * dpr; ctx.stroke(); }
    if (overlay) {
      const [a, b] = ORG[overlay.q];
      if (overlay.val < 0) { ctx.strokeStyle = ACC; ctx.lineWidth = dpr; ctx.setLineDash([4 * dpr, 3 * dpr]); const r = overlay.rect; const x0 = Math.min(r[0], r[2]), y0 = Math.min(r[1], r[3]); ctx.strokeRect(ox + (a * n + x0) * s, oy + (b * n + y0) * s, (Math.abs(r[2] - r[0]) + 1) * s, (Math.abs(r[3] - r[1]) + 1) * s); ctx.setLineDash([]); }
      else { const p = overlay.val ? pal[overlay.val - 1] : [255, 255, 255]; ctx.fillStyle = `rgba(${p[0]},${p[1]},${p[2]},.7)`; for (const [x, y] of overlay.cells) if (x >= 0 && y >= 0 && x < n && y < n) ctx.fillRect(ox + (a * n + x) * s, oy + (b * n + y) * s, s, s); }
    }
    if (hover) { const [a, b] = ORG[hover.q]; ctx.strokeStyle = ACC; ctx.lineWidth = Math.max(1, s / 6); ctx.strokeRect(ox + (a * n + hover.lx) * s, oy + (b * n + hover.ly) * s, s, s); }
    ctx.strokeStyle = ACC; ctx.lineWidth = Math.max(2 * dpr, s / 4); ctx.beginPath(); ctx.moveTo(ox + L, oy); ctx.lineTo(ox + L, oy + G); ctx.moveTo(ox, oy + L); ctx.lineTo(ox + G, oy + L); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = dpr; ctx.strokeRect(ox - .5, oy - .5, G + 1, G + 1);
  }
  return api;
}

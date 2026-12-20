// Плоскость (t, x): x — вправо, t — вверх. Холст с учётом плотности пикселей, перевод координат, рисование.
export function themeColors() {
  const st = getComputedStyle(document.body);
  const g = (n) => st.getPropertyValue(n).trim();
  return { bg: g('--board'), ink: g('--ink'), dim: g('--dim'), line: g('--line'), grid: g('--grid'), axis: g('--axis'),
    ortho: g('--ortho'), ours: g('--ours'), accent: g('--accent'), warn: g('--warn'), ok: g('--ok'), tick: g('--tick'),
    draft: document.body.classList.contains('theme-draft') };
}

export class Plane {
  constructor(canvas, opts = {}) {
    this.c = canvas; this.g = canvas.getContext('2d');
    this.scale = opts.scale || 60; this.ox = 0.5; this.oy = opts.oy ?? 0.8; // доля ширины/высоты, где начало координат
    this.dpr = 1; this.W = 0; this.H = 0;
  }
  fit() {
    const r = this.c.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
    if (W !== this.W || H !== this.H || dpr !== this.dpr) {
      this.W = W; this.H = H; this.dpr = dpr;
      this.c.width = Math.round(W * dpr); this.c.height = Math.round(H * dpr);
    }
    this.g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    return this;
  }
  sx(x) { return this.W * this.ox + x * this.scale; }
  sy(t) { return this.H * this.oy - t * this.scale; }
  toWorld(px, py) { return { x: (px - this.W * this.ox) / this.scale, t: (this.H * this.oy - py) / this.scale }; }
  bounds() { const a = this.toWorld(0, this.H), b = this.toWorld(this.W, 0); return { x0: a.x, x1: b.x, t0: a.t, t1: b.t }; }
  clear(col) { const g = this.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = col; g.fillRect(0, 0, this.c.width, this.c.height); g.restore(); }
  grid(col, step = 1) {
    const g = this.g, b = this.bounds();
    g.strokeStyle = col; g.lineWidth = 1; g.beginPath();
    for (let x = Math.ceil(b.x0 / step) * step; x <= b.x1; x += step) { g.moveTo(this.sx(x), 0); g.lineTo(this.sx(x), this.H); }
    for (let t = Math.ceil(b.t0 / step) * step; t <= b.t1; t += step) { g.moveTo(0, this.sy(t)); g.lineTo(this.W, this.sy(t)); }
    g.stroke();
  }
  axes(col, labelCol, tLabel = 't', xLabel = 'x') {
    const g = this.g;
    g.strokeStyle = col; g.lineWidth = 1.2; g.beginPath();
    g.moveTo(0, this.sy(0)); g.lineTo(this.W, this.sy(0)); g.moveTo(this.sx(0), 0); g.lineTo(this.sx(0), this.H); g.stroke();
    g.fillStyle = labelCol; g.font = 'italic 14px Spectral, Georgia, serif';
    g.fillText(tLabel, this.sx(0) + 6, 16); g.fillText(xLabel, this.W - 14, this.sy(0) - 6);
  }
  line(t1, x1, t2, x2, col, w = 1.5, dash = null) {
    const g = this.g; g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []);
    g.beginPath(); g.moveTo(this.sx(x1), this.sy(t1)); g.lineTo(this.sx(x2), this.sy(t2)); g.stroke(); g.setLineDash([]);
  }
  // Прямая через событие (t, x) в направлении (dt, dx) во весь кадр.
  infLine(t, x, dt, dx, col, w = 1, dash = null) {
    const L = 4 * Math.max(this.W, this.H) / this.scale, n = Math.hypot(dt, dx) || 1;
    this.line(t - dt / n * L, x - dx / n * L, t + dt / n * L, x + dx / n * L, col, w, dash);
  }
  poly(pts, col, w = 1.5, dash = null) {
    if (!pts.length) return;
    const g = this.g; g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []);
    g.beginPath();
    let pen = false;
    for (const p of pts) {
      if (!p || !isFinite(p.t) || !isFinite(p.x)) { pen = false; continue; }
      const X = this.sx(p.x), Y = this.sy(p.t);
      if (pen) g.lineTo(X, Y); else { g.moveTo(X, Y); pen = true; }
    }
    g.stroke(); g.setLineDash([]);
  }
  dot(t, x, col, r = 4, ring = false) {
    const g = this.g; g.beginPath(); g.arc(this.sx(x), this.sy(t), r, 0, 2 * Math.PI);
    if (ring) { g.strokeStyle = col; g.lineWidth = 2; g.stroke(); } else { g.fillStyle = col; g.fill(); }
  }
  tick(t, x, dt, dx, col, len = 5) {
    // короткая засечка поперёк направления (dt, dx) в экранных пикселях
    const g = this.g, X = this.sx(x), Y = this.sy(t);
    const n = Math.hypot(dt, dx) || 1;
    const ux = -dt / n, uy = -dx / n; // экранный перпендикуляр (x вправо, t вверх → y вниз)
    g.strokeStyle = col; g.lineWidth = 1.4; g.beginPath(); g.moveTo(X - ux * len, Y - uy * len); g.lineTo(X + ux * len, Y + uy * len); g.stroke();
  }
  text(s, t, x, col, dx = 6, dy = -6, font = '13px Spectral, Georgia, serif') {
    const g = this.g; g.fillStyle = col; g.font = font; g.fillText(s, this.sx(x) + dx, this.sy(t) + dy);
  }
}

// Подключение перетаскивания «ручек»: hit(px,py) → id|null, drag(id, world, ev), end().
export function attachDrag(plane, { hit, drag, end, wheel }) {
  const c = plane.c;
  let cur = null;
  const pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  c.addEventListener('pointerdown', (e) => {
    const [px, py] = pos(e);
    const id = hit(px, py);
    if (id !== null && id !== undefined) { cur = id; c.setPointerCapture(e.pointerId); drag(cur, plane.toWorld(px, py), e); e.preventDefault(); }
  });
  c.addEventListener('pointermove', (e) => {
    const [px, py] = pos(e);
    if (cur !== null) { drag(cur, plane.toWorld(px, py), e); return; }
    c.style.cursor = hit(px, py) !== null && hit(px, py) !== undefined ? 'grab' : 'default';
  });
  const up = () => { if (cur !== null) { cur = null; end && end(); } };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  if (wheel) c.addEventListener('wheel', (e) => { e.preventDefault(); wheel(e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
}

// Подмена контекста canvas, записывающая рисунок в SVG: те же функции рисования дают векторный экспорт.
// Поддержано подмножество API, которым пользуются режимы: пути (moveTo/lineTo/arc/closePath), stroke/fill,
// fillRect/strokeRect, fillText (font, textAlign), пунктир, прозрачность, save/restore, аффинные преобразования,
// drawImage (холст встраивается картинкой PNG).
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r3 = (x) => Math.round(x * 100) / 100;

export class SvgContext {
  constructor(W, H) {
    this.W = W; this.H = H;
    this.out = [];
    this.m = [1, 0, 0, 1, 0, 0];
    this.stack = [];
    this.path = [];
    this.strokeStyle = '#000'; this.fillStyle = '#000'; this.lineWidth = 1; this.font = '13px serif';
    this.textAlign = 'left'; this.globalAlpha = 1; this.dash = []; this.imageSmoothingEnabled = true;
    this._probe = null;
  }
  // ── состояние ──
  save() { this.stack.push({ m: this.m.slice(), s: this.strokeStyle, f: this.fillStyle, w: this.lineWidth, font: this.font, ta: this.textAlign, ga: this.globalAlpha, d: this.dash.slice() }); }
  restore() { const s = this.stack.pop(); if (!s) return; this.m = s.m; this.strokeStyle = s.s; this.fillStyle = s.f; this.lineWidth = s.w; this.font = s.font; this.textAlign = s.ta; this.globalAlpha = s.ga; this.dash = s.d; }
  setTransform(a, b, c, d, e, f) { this.m = [a, b, c, d, e, f]; }
  translate(x, y) { const m = this.m; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; }
  scale(x, y) { const m = this.m; m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; }
  setLineDash(d) { this.dash = (d || []).slice(); }
  tp(x, y) { const m = this.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  get k() { return Math.sqrt(Math.abs(this.m[0] * this.m[3] - this.m[1] * this.m[2])) || 1; }
  // ── пути ──
  beginPath() { this.path = []; }
  moveTo(x, y) { const [X, Y] = this.tp(x, y); this.path.push('M' + r3(X) + ' ' + r3(Y)); }
  lineTo(x, y) { const [X, Y] = this.tp(x, y); this.path.push((this.path.length ? 'L' : 'M') + r3(X) + ' ' + r3(Y)); }
  closePath() { this.path.push('Z'); }
  // Эллипс — ломаной (64 звена хватает для экранных размеров).
  ellipse(cx, cy, rx, ry, rot, a0, a1) {
    const n = 64, c = Math.cos(rot), sn = Math.sin(rot);
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * i / n, x = rx * Math.cos(a), y = ry * Math.sin(a);
      const px = cx + x * c - y * sn, py = cy + x * sn + y * c;
      if (i === 0 && !this.path.length) this.moveTo(px, py); else this.lineTo(px, py);
    }
  }
  arc(cx, cy, r, a0, a1, ccw = false) {
    // дугу раскладываем на короткие отрезки: так проще и с преобразованиями, и с направлением обхода
    let da = a1 - a0;
    if (ccw) { while (da > 0) da -= 2 * Math.PI; } else { while (da < 0) da += 2 * Math.PI; }
    if (Math.abs(a1 - a0) >= 2 * Math.PI - 1e-9) da = ccw ? -2 * Math.PI : 2 * Math.PI;
    const n = Math.max(8, Math.ceil(Math.abs(da) / (Math.PI / 48)));
    for (let i = 0; i <= n; i++) {
      const a = a0 + da * i / n, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      if (i === 0 && this.path.length) this.lineTo(x, y); else if (i === 0) this.moveTo(x, y); else this.lineTo(x, y);
    }
  }
  common() {
    const a = this.globalAlpha < 1 ? ` opacity="${r3(this.globalAlpha)}"` : '';
    return a;
  }
  stroke() {
    if (!this.path.length) return;
    const dash = this.dash.length ? ` stroke-dasharray="${this.dash.map((x) => r3(x * this.k)).join(' ')}"` : '';
    this.out.push(`<path d="${this.path.join('')}" fill="none" stroke="${esc(this.strokeStyle)}" stroke-width="${r3(this.lineWidth * this.k)}"${dash}${this.common()}/>`);
  }
  fill() {
    if (!this.path.length) return;
    this.out.push(`<path d="${this.path.join('')}" fill="${esc(this.fillStyle)}"${this.common()}/>`);
  }
  rectPath(x, y, w, h) {
    const p = [this.tp(x, y), this.tp(x + w, y), this.tp(x + w, y + h), this.tp(x, y + h)];
    return 'M' + p.map(([X, Y]) => r3(X) + ' ' + r3(Y)).join('L') + 'Z';
  }
  fillRect(x, y, w, h) { this.out.push(`<path d="${this.rectPath(x, y, w, h)}" fill="${esc(this.fillStyle)}"${this.common()}/>`); }
  strokeRect(x, y, w, h) { this.out.push(`<path d="${this.rectPath(x, y, w, h)}" fill="none" stroke="${esc(this.strokeStyle)}" stroke-width="${r3(this.lineWidth * this.k)}"${this.common()}/>`); }
  // ── текст ──
  fontParts() {
    const m = /^\s*(italic\s+)?(bold\s+)?(\d+(?:\.\d+)?)px\s+(.+)$/.exec(this.font) || [];
    return { italic: !!m[1], bold: !!m[2], size: parseFloat(m[3] || 13), family: (m[4] || 'serif').replace(/"/g, "'") };
  }
  measureText(s) {
    if (!this._probe) this._probe = document.createElement('canvas').getContext('2d');
    this._probe.font = this.font; return this._probe.measureText(s);
  }
  fillText(s, x, y) {
    const [X, Y] = this.tp(x, y), f = this.fontParts();
    const anchor = this.textAlign === 'right' || this.textAlign === 'end' ? 'end' : this.textAlign === 'center' ? 'middle' : 'start';
    this.out.push(`<text x="${r3(X)}" y="${r3(Y)}" font-family="${esc(f.family)}" font-size="${r3(f.size * this.k)}"${f.italic ? ' font-style="italic"' : ''}${f.bold ? ' font-weight="bold"' : ''} text-anchor="${anchor}" fill="${esc(this.fillStyle)}"${this.common()}>${esc(s)}</text>`);
  }
  // ── растровые вставки ──
  drawImage(img, x, y, w, h) {
    const W = w ?? img.width, H = h ?? img.height;
    const [X, Y] = this.tp(x, y), k = this.k;
    let url = '';
    try { url = img.toDataURL('image/png'); } catch (e) { return; }
    this.out.push(`<image x="${r3(X)}" y="${r3(Y)}" width="${r3(W * k)}" height="${r3(H * k)}" href="${url}" preserveAspectRatio="none"${this.common()}/>`);
  }
  putImageData() { /* в SVG-экспорт растр попадает только через drawImage */ }
  inner() { return this.out.join('\n'); }
  toString() {
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${this.W}" height="${this.H}" viewBox="0 0 ${this.W} ${this.H}">\n${this.out.join('\n')}\n</svg>\n`;
  }
}

// Векторный снимок плоскости: на время рисования контекст плоскости подменяется записывающим.
export function planeSvg(plane, draw) {
  const g0 = plane.g;
  const s = new SvgContext(plane.c.width, plane.c.height);
  plane.g = s;
  try { draw(); } finally { plane.g = g0; }
  draw();
  return s.toString();
}
// Склеить несколько записей бок о бок.
export function joinSvg(parts) {
  let x = 0; const H = Math.max(...parts.map((p) => p.H));
  const body = parts.map((p) => { const g = `<g transform="translate(${x},0)">${p.inner()}</g>`; x += p.W; return g; }).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${x}" height="${H}" viewBox="0 0 ${x} ${H}">\n${body}\n</svg>\n`;
}

// Записать рисунок функцией draw(ctx), которая рисует в контекст canvas размером W×H (в его пикселях).
export function recordSvg(W, H, draw) {
  const s = new SvgContext(W, H);
  draw(s);
  return s.toString();
}

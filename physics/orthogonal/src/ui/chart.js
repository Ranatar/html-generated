// Общие мелочи для режимов-графиков: холст под размер, рамка с делениями, кривая, стрелка.
// Пользуются только тем подмножеством API, которое умеет записывающий SVG-контекст.

export function fitCanvas(canvas, over) {
  const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
  const g = over || canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { g, W, H };
}

// Рамка графика: box {x, y, w, h}, диапазоны xr, yr; xt/yt — [[значение, подпись]]; log — логарифмические оси.
export function frame(g, T, box, xr, yr, xl, yl, xt, yt, log = {}) {
  const { x, y, w, h } = box;
  const tx = log.x ? Math.log10 : (v) => v, ty = log.y ? Math.log10 : (v) => v;
  const X = (v) => x + (tx(v) - tx(xr[0])) / (tx(xr[1]) - tx(xr[0])) * w;
  const Y = (v) => y + h - (ty(v) - ty(yr[0])) / (ty(yr[1]) - ty(yr[0])) * h;
  g.strokeStyle = T.axis; g.lineWidth = 1; g.strokeRect(x, y, w, h);
  g.fillStyle = T.dim; g.font = '12.5px Spectral, serif';
  for (const v of xt || []) { g.strokeStyle = T.grid; g.beginPath(); g.moveTo(X(v[0]), y); g.lineTo(X(v[0]), y + h); g.stroke(); g.fillText(v[1], X(v[0]) - 8, y + h + 16); }
  for (const v of yt || []) { g.strokeStyle = T.grid; g.beginPath(); g.moveTo(x, Y(v[0])); g.lineTo(x + w, Y(v[0])); g.stroke(); g.fillText(v[1], x - 6 - g.measureText(v[1]).width, Y(v[0]) + 4); }
  if (xl) g.fillText(xl, x + w - g.measureText(xl).width, y + h + 32);
  if (yl) g.fillText(yl, x, y - 8);
  return { X, Y };
}

export function curve(g, pts, col, w = 2.2, dash) {
  g.strokeStyle = col; g.lineWidth = w; if (dash) g.setLineDash(dash);
  g.beginPath(); let pen = false;
  for (const p of pts) { if (!p || !isFinite(p[0]) || !isFinite(p[1])) { pen = false; continue; } if (pen) g.lineTo(p[0], p[1]); else { g.moveTo(p[0], p[1]); pen = true; } }
  g.stroke(); if (dash) g.setLineDash([]);
}

export function arrow(g, x0, y0, x1, y1, col, w = 2, head = 8) {
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = w;
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  if (L < 2) return;
  const hh = Math.min(head, L * 0.5);
  g.beginPath(); g.moveTo(x1, y1);
  g.lineTo(x1 - hh * Math.cos(a - 0.4), y1 - hh * Math.sin(a - 0.4));
  g.lineTo(x1 - hh * Math.cos(a + 0.4), y1 - hh * Math.sin(a + 0.4));
  g.closePath(); g.fill();
}

export function label(g, T, s, x, y, col) { g.fillStyle = col || T.dim; g.font = '12.5px Spectral, serif'; g.fillText(s, x, y); }

// Логарифмический ползунок: значение = 10^u.
export const logShow = (fmt, d = 2) => (u) => fmt(Math.pow(10, u), d);

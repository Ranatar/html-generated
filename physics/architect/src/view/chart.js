// График одной величины по ветвям на общей шкале модельного времени.
import { num } from '../ui/dom.js';

export function createChart(canvas) {
  const g = canvas.getContext('2d');
  let geom = null;
  function draw({ series, metric, unit, label, span = 0, now, hover }) {
    const r = canvas.getBoundingClientRect(), k = Math.min(window.devicePixelRatio || 1, 2), W = r.width, H = r.height;
    if (W < 40 || H < 30) return;
    if (canvas.width !== Math.round(W * k) || canvas.height !== Math.round(H * k)) { canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); }
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
    let t1 = 1, lo = Infinity, hi = -Infinity;
    for (const s of series) for (const p of s.list) { if (p.t > t1) t1 = p.t; const v = p[metric]; if (v !== null && v !== undefined) { if (v < lo) lo = v; if (v > hi) hi = v; } }
    if (!(hi >= lo)) { lo = 0; hi = 1; }
    const flat = Math.max(span, Math.max(Math.abs(hi), Math.abs(lo), 1e-15) * 1e-3);
    if (hi - lo < flat) { const mid = (lo + hi) / 2; lo = lo >= 0 ? Math.max(0, mid - flat / 2) : mid - flat / 2; hi = lo + flat; }
    const pad = (hi - lo) * 0.08; lo = lo === 0 ? 0 : lo - pad; hi += pad;
    const L = 62, R = 10, T = 20, B = 20, X = (t) => L + t / t1 * (W - L - R), Y = (v) => T + (hi - v) / (hi - lo) * (H - T - B);
    geom = { L, R, W, t1 };
    g.font = '11px "Segoe UI",system-ui,sans-serif'; g.lineWidth = 1;
    g.fillStyle = '#9ba8be'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(label + (unit ? ', ' + unit : ''), 4, 12);
    const rows = H > 150 ? 4 : 2;
    for (let i = 0; i <= rows; i++) { const v = lo + (hi - lo) * i / rows, y = Y(v); g.strokeStyle = 'rgba(120,146,190,.16)'; g.beginPath(); g.moveTo(L, y); g.lineTo(W - R, y); g.stroke(); g.textAlign = 'right'; g.fillText(num(v, 3), L - 6, y + 4); }
    const p10 = 10 ** Math.floor(Math.log10(t1 / 4)), m = t1 / 4 / p10, st = (m < 2 ? 1 : m < 5 ? 2 : 5) * p10;
    for (let t = 0; t <= t1 * 1.0001; t += st) { g.textAlign = 'center'; g.fillText(num(t, 3) + (t === 0 ? ' T' : ''), X(t), H - 5); }
    for (const s of series) {
      g.strokeStyle = s.color; g.lineWidth = s.active ? 2 : 1.4; g.setLineDash(s.dash ?? []); g.beginPath();
      let pen = false;
      for (const p of s.list) { const v = p[metric]; if (v === null || v === undefined) { pen = false; continue; } if (pen) g.lineTo(X(p.t), Y(v)); else g.moveTo(X(p.t), Y(v)); pen = true; }
      g.stroke(); g.setLineDash([]);
    }
    const cursor = hover ?? now;
    if (cursor !== null) {
      g.strokeStyle = 'rgba(232,235,242,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(cursor), T); g.lineTo(X(cursor), H - B); g.stroke();
      for (const s of series) { const v = at(s.list, cursor)?.[metric]; if (v !== null && v !== undefined) { g.fillStyle = s.color; g.beginPath(); g.arc(X(cursor), Y(v), 3.2, 0, 7); g.fill(); } }
    }
  }
  return { draw, timeAt: (x) => (geom ? Math.max(0, Math.min(geom.t1, (x - geom.L) / (geom.W - geom.L - geom.R) * geom.t1)) : 0) };
}

/** Последний отсчёт не позже t; вне ряда — null. */
export function at(list, t) {
  if (!list.length || t < list[0].t || t > list[list.length - 1].t + 0.1) return null;
  let a = 0, b = list.length - 1;
  while (a < b) { const m = (a + b + 1) >> 1; if (list[m].t <= t) a = m; else b = m - 1; }
  return list[a];
}
/** Положения тел в момент t с линейной подстановкой между отсчётами — только для рисования. */
export function placesAt(list, t) {
  const p = at(list, t);
  if (!p) return null;
  const q = list[list.indexOf(p) + 1];
  if (!q || t <= p.t) return p.at;
  const k = (t - p.t) / (q.t - p.t);
  return Object.fromEntries(Object.entries(p.at).map(([id, x]) => [id, q.at[id] ? x.map((c, i) => c + (q.at[id][i] - c) * k) : x]));
}

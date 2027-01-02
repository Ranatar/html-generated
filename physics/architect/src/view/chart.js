// График одной величины по ветвям на общей шкале модельного времени.
import { num, ticks } from '../ui/dom.js';

const FONT = '11px "Segoe UI",system-ui,sans-serif';
/** Рисует график на контексте; один и тот же код служит холсту и записи в SVG. */
export function paintChart(
  g,
  W,
  H,
  { series, value, unit, label, span = 0, now, hover, time = 'T', log = false, least = 1e-9 }
) {
  let t1 = least,
    lo = Infinity,
    hi = -Infinity;
  for (const s of series)
    for (const p of s.list) {
      if (p.t > t1) t1 = p.t;
      const v = value(p);
      if (v !== null && v !== undefined && (!log || v > 0)) {
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    }
  const empty = !(hi >= lo);
  if (empty) {
    lo = 0;
    hi = 1;
  }
  const useLog = log && !empty && hi / lo > 50,
    f = useLog ? Math.log10 : x => x;
  lo = f(lo);
  hi = f(hi);
  const flat = Math.max(useLog ? 0.1 : span, Math.max(Math.abs(hi), Math.abs(lo), 1e-15) * 1e-3);
  if (hi - lo < flat) {
    const mid = (lo + hi) / 2;
    lo = lo >= 0 && !useLog ? Math.max(0, mid - flat / 2) : mid - flat / 2;
    hi = lo + flat;
  }
  const pad = (hi - lo) * 0.08;
  lo = lo === 0 ? 0 : lo - pad;
  hi += pad;
  const L = 66,
    R = 10,
    T = 20,
    B = 20,
    X = t => L + (t / t1) * (W - L - R),
    Y = v => T + ((hi - f(v)) / (hi - lo)) * (H - T - B);
  g.font = FONT;
  g.lineWidth = 1;
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#9ba8be';
  g.textAlign = 'left';
  g.fillText(
    label + (unit ? ', ' + unit : '') + (useLog ? ' (логарифмическая шкала)' : '') + (empty ? ' — нет данных' : ''),
    4,
    12
  );
  const rows = H > 150 ? 4 : 2;
  const marks = useLog
    ? Array.from({ length: rows + 1 }, (_, i) => lo + ((hi - lo) * i) / rows).map(v => [v, num(10 ** v, 2)])
    : ticks(lo, hi, rows);
  for (const [v, name] of marks) {
    const y = T + ((hi - v) / (hi - lo)) * (H - T - B);
    g.strokeStyle = 'rgba(120,146,190,.16)';
    g.beginPath();
    g.moveTo(L, y);
    g.lineTo(W - R, y);
    g.stroke();
    g.textAlign = 'right';
    g.fillText(name, L - 6, y + 4);
  }
  for (const [t, name] of ticks(0, t1, Math.max(3, Math.min(8, W / 90)))) {
    g.textAlign = t === 0 ? 'left' : X(t) > W - R - 16 ? 'right' : 'center';
    g.fillText(name + (t === 0 ? ' ' + time : ''), X(t), H - 5);
  }
  for (const s of series) {
    g.strokeStyle = s.color;
    g.lineWidth = s.active ? 2 : 1.4;
    g.setLineDash(s.dash ?? []);
    g.beginPath();
    let pen = false;
    for (const p of s.list) {
      const v = value(p);
      if (v === null || v === undefined || (useLog && !(v > 0))) {
        pen = false;
        continue;
      }
      if (pen) g.lineTo(X(p.t), Y(v));
      else g.moveTo(X(p.t), Y(v));
      pen = true;
    }
    g.stroke();
    g.setLineDash([]);
  }
  const cursor = hover ?? now;
  if (cursor !== null && cursor !== undefined) {
    g.strokeStyle = 'rgba(232,235,242,.6)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(X(cursor), T);
    g.lineTo(X(cursor), H - B);
    g.stroke();
    for (const s of series) {
      const p = at(s.list, cursor),
        v = p && value(p);
      if (v !== null && v !== undefined && (!useLog || v > 0)) {
        g.fillStyle = s.color;
        g.beginPath();
        g.arc(X(cursor), Y(v), 3.2, 0, 7);
        g.fill();
      }
    }
  }
  return { L, R, W, t1 };
}

export function fit(canvas) {
  const r = canvas.getBoundingClientRect(),
    k = Math.min(window.devicePixelRatio || 1, 2),
    g = canvas.getContext('2d');
  if (r.width < 40 || r.height < 30) return null;
  if (canvas.width !== Math.round(r.width * k) || canvas.height !== Math.round(r.height * k)) {
    canvas.width = Math.round(r.width * k);
    canvas.height = Math.round(r.height * k);
  }
  g.setTransform(k, 0, 0, k, 0, 0);
  g.clearRect(0, 0, r.width, r.height);
  return { g, W: r.width, H: r.height };
}
export function createChart(canvas) {
  let geom = null;
  return {
    draw(spec) {
      const c = fit(canvas);
      if (c) geom = paintChart(c.g, c.W, c.H, spec);
    },
    timeAt: x => (geom ? Math.max(0, Math.min(geom.t1, ((x - geom.L) / (geom.W - geom.L - geom.R)) * geom.t1)) : 0),
  };
}

/** Контекст, который вместо пикселей записывает SVG: те же команды, что у графика и диаграмм. */
export function svgContext(W, H) {
  const out = [],
    esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    n = x => Number(x.toFixed(2));
  let d = '',
    dash = [];
  const g = {
    font: FONT,
    lineWidth: 1,
    strokeStyle: '#000',
    fillStyle: '#000',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    beginPath() {
      d = '';
    },
    moveTo(x, y) {
      d += `M${n(x)} ${n(y)}`;
    },
    lineTo(x, y) {
      d += `L${n(x)} ${n(y)}`;
    },
    closePath() {
      d += 'Z';
    },
    setLineDash(a) {
      dash = a;
    },
    arc(x, y, r) {
      d += `M${n(x - r)} ${n(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
    },
    stroke() {
      if (d)
        out.push(
          `<path d="${d}" fill="none" stroke="${g.strokeStyle}" stroke-width="${g.lineWidth}"${dash.length ? ` stroke-dasharray="${dash.join(' ')}"` : ''}/>`
        );
    },
    fill() {
      if (d) out.push(`<path d="${d}" fill="${g.fillStyle}"/>`);
    },
    fillRect(x, y, w, h) {
      out.push(`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${g.fillStyle}"/>`);
    },
    fillText(t, x, y) {
      out.push(
        `<text x="${n(x)}" y="${n(y)}" fill="${g.fillStyle}" font-family="Segoe UI, sans-serif" font-size="${parseInt(g.font, 10) || 11}" text-anchor="${{ left: 'start', center: 'middle', right: 'end' }[g.textAlign]}">${esc(t)}</text>`
      );
    },
  };
  return {
    g,
    text: () =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#111a2b"/>${out.join('')}</svg>`,
  };
}

/** Последний отсчёт не позже t; вне ряда — null. */
export function at(list, t) {
  if (!list.length || t < list[0].t || t > list[list.length - 1].t + 0.1) return null;
  let a = 0,
    b = list.length - 1;
  while (a < b) {
    const m = (a + b + 1) >> 1;
    if (list[m].t <= t) a = m;
    else b = m - 1;
  }
  return list[a];
}
/** Положения тел в момент t с линейной подстановкой между отсчётами — только для рисования. */
export function placesAt(list, t) {
  const p = at(list, t);
  if (!p) return null;
  const q = list[list.indexOf(p) + 1];
  if (!q || t <= p.t) return p.at;
  const k = (t - p.t) / (q.t - p.t);
  return Object.fromEntries(
    Object.entries(p.at).map(([id, x]) => [id, q.at[id] ? x.map((c, i) => c + (q.at[id][i] - c) * k) : x])
  );
}

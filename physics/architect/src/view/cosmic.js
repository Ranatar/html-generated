// Космос на сцене: газ сетки, гало, метки, области и каналы. Положения сопутствующие; экранные получаются
// умножением на масштаб a один раз — в проекции, а не в мире.
import { num } from '../ui/dom.js';

const INK = '#e8ebf2',
  FONT = '"Segoe UI",system-ui,sans-serif';
const sprites = new Map();
/** Мягкое пятно заданного цвета: рисуется один раз и дальше копируется. */
function glow(rgb) {
  const key = rgb.join();
  if (!sprites.has(key)) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d'),
      q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, `rgba(${key},1)`);
    q.addColorStop(0.4, `rgba(${key},.45)`);
    q.addColorStop(1, `rgba(${key},0)`);
    g.fillStyle = q;
    g.fillRect(0, 0, 64, 64);
    sprites.set(key, c);
  }
  return sprites.get(key);
}
/** Цвет газа по температуре: холодный синий, тёплый янтарный; шкала логарифмическая, ступенями. */
const TONES = [[74, 120, 190], [96, 142, 196], [136, 150, 186], [190, 150, 140], [224, 150, 96], [246, 178, 92]];
const tone = (T, cold) => TONES[Math.max(0, Math.min(5, Math.round(1.2 * Math.log2(Math.max(T, 1e-9) / cold) + 1)))];

/**
 * @param d {{cosmos, k: масштаб показа, selected, labels, cold: порог холода}}
 * @returns {{id, x, y, R, z}[]} что можно выбрать щелчком
 */
export function drawCosmos(g, camera, d) {
  const c = d.cosmos,
    at = x => camera.project([x[0] * d.k, x[1] * d.k, x[2] * d.k]),
    hits = [],
    label = (t, x, y, color = INK, size = 13) => {
      g.font = `${size}px ${FONT}`;
      g.textAlign = 'center';
      g.fillStyle = color;
      g.fillText(t, x, y);
    };
  if (c.grid) {
    const { n, size, gas, temp, halos } = c.grid,
      dx = size / n,
      place = i => [(Math.floor(i / n) + 0.5) * dx - size / 2, ((i % n) + 0.5) * dx - size / 2, 0];
    let mean = 0;
    for (const x of gas) mean += x;
    mean /= gas.length;
    const edge = [
      [-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1],
    ].map(([a, b]) => at([(a * size) / 2, (b * size) / 2, 0]));
    if (edge.every(Boolean)) {
      g.strokeStyle = 'rgba(150,170,210,.35)';
      g.setLineDash([4, 5]);
      g.beginPath();
      edge.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
      g.stroke();
      g.setLineDash([]);
    }
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < gas.length; i++) {
      const rel = gas[i] / mean;
      if (rel < 0.05) continue;
      const s = at(place(i));
      if (!s) continue;
      const R = dx * d.k * s.k * (1.05 + 0.12 * Math.min(3, Math.log1p(rel)));
      g.globalAlpha = Math.min(0.5, 0.15 * Math.sqrt(rel));
      g.drawImage(glow(tone(temp[i], d.cold)), s.x - R, s.y - R, 2 * R, 2 * R);
    }
    g.globalAlpha = 1;
    for (const q of halos) {
      const s = at(place(q.cell));
      if (!s) continue;
      const stars = q.stars.filter(x => x.alive),
        m = q.gas + q.past.m + q.stars.reduce((a, x) => a + x.m, 0),
        R = Math.max(5, Math.min(18, 4 + 2.6 * Math.log1p(m))),
        planets = q.past.planets + q.stars.reduce((a, x) => a + x.planets, 0);
      g.globalAlpha = 0.55;
      g.drawImage(
        glow(stars.length ? [255, 236, 190] : [180, 160, 230]),
        s.x - R * 1.8,
        s.y - R * 1.8,
        R * 3.6,
        R * 3.6
      );
      g.globalAlpha = 1;
      if (stars.length) {
        g.fillStyle = '#fff8e6';
        g.beginPath();
        g.arc(s.x, s.y, 2.6, 0, 7);
        g.fill();
      }
      if (planets > 0) {
        g.strokeStyle = 'rgba(160,220,160,.9)';
        g.lineWidth = 1.3;
        g.beginPath();
        g.ellipse(s.x, s.y, R * 0.75, R * 0.3, -0.4, 0, 7);
        g.stroke();
      }
      hits.push({ id: q.id, x: s.x, y: s.y, R, z: s.z });
    }
    g.globalCompositeOperation = 'source-over';
  }
  c.markers.forEach((x, i) => {
    const s = at(x);
    if (!s) return;
    g.fillStyle = i ? 'rgba(206,218,240,.9)' : '#f6c765';
    g.beginPath();
    g.arc(s.x, s.y, i ? 3 : 4.5, 0, 7);
    g.fill();
  });
  // каналы и посылки в пути
  const home = Object.fromEntries(c.domains.map(q => [q.id, at(q.x)]));
  for (const q of c.channels) {
    const a = home[q.from],
      b = home[q.to];
    if (!a || !b) continue;
    const dx = b.x - a.x,
      dy = b.y - a.y,
      l = Math.hypot(dx, dy) || 1,
      ux = dx / l,
      uy = dy / l,
      bend = Math.min(26, l * 0.1),
      mx = (a.x + b.x) / 2 - uy * bend,
      my = (a.y + b.y) / 2 + ux * bend,
      color = q.kind === 'mass' ? '224,173,79' : '176,160,240';
    g.strokeStyle = `rgba(${color},.6)`;
    g.lineWidth = 1.4;
    g.setLineDash(q.kind === 'mass' ? [] : [5, 5]);
    g.beginPath();
    g.moveTo(a.x + ux * 20, a.y + uy * 20);
    g.quadraticCurveTo(mx, my, b.x - ux * 22, b.y - uy * 22);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = `rgba(${color},.9)`;
    g.beginPath();
    g.moveTo(b.x - ux * 19, b.y - uy * 19);
    g.lineTo(b.x - ux * 27 - uy * 4, b.y - uy * 27 + ux * 4);
    g.lineTo(b.x - ux * 27 + uy * 4, b.y - uy * 27 - ux * 4);
    g.fill();
    for (const p of c.parcels)
      if (p.channel === q.id) {
        const t = p.done,
          x = (1 - t) ** 2 * a.x + 2 * t * (1 - t) * mx + t * t * b.x,
          y = (1 - t) ** 2 * a.y + 2 * t * (1 - t) * my + t * t * b.y;
        g.drawImage(glow(color.split(',').map(Number)), x - 9, y - 9, 18, 18);
        g.fillStyle = INK;
        g.beginPath();
        g.arc(x, y, 2.6, 0, 7);
        g.fill();
      }
  }
  c.domains.forEach((q, i) => {
    const s = home[q.id];
    if (!s) return;
    const on = q.id === d.selected,
      R = 17;
    g.fillStyle = 'rgba(17,26,43,.92)';
    g.strokeStyle = on ? INK : 'rgba(140,170,220,.9)';
    g.lineWidth = on ? 2.2 : 1.4;
    g.beginPath();
    g.arc(s.x, s.y, R, 0, 7);
    g.fill();
    g.stroke();
    // внутри — условная система: центр и тело, которое идёт по часам этой области
    const a = (q.t ?? 0) * 1.0 + i;
    g.strokeStyle = 'rgba(140,170,220,.4)';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(s.x, s.y, 10, 0, 7);
    g.stroke();
    g.fillStyle = '#f6c765';
    g.beginPath();
    g.arc(s.x, s.y, 3.6, 0, 7);
    g.fill();
    g.fillStyle = '#9cc4ec';
    g.beginPath();
    g.arc(s.x + 10 * Math.cos(a), s.y - 10 * Math.sin(a), 2.2, 0, 7);
    g.fill();
    if (d.labels) label(q.name, s.x, s.y + R + 16, on ? INK : 'rgba(215,221,234,.88)');
    hits.push({ id: q.id, x: s.x, y: s.y, R, z: s.z });
  });
  const mark = hits.find(q => q.id === d.selected && q.id[0] === 'h');
  if (mark) {
    g.strokeStyle = INK;
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(mark.x, mark.y, mark.R + 6, 0, 7);
    g.stroke();
    label(`гало ${Number(mark.id.slice(1))}`, mark.x, mark.y + mark.R + 22);
  }
  return hits;
}
/** Во сколько раз растянуть картинку: собственные расстояния или сопутствующие. Очень большой масштаб показать нечем. */
export const shownScale = (cosmos, comoving) =>
  comoving || Math.abs(cosmos.lnScale) > 14 ? 1 : Math.exp(cosmos.lnScale);
export const legendOf = (cosmos, comoving) =>
  shownScale(cosmos, comoving) === 1 && Math.abs(cosmos.lnScale) > 1e-9
    ? `Сопутствующие координаты, a = ${Math.abs(cosmos.lnScale) > 14 ? `exp(${num(cosmos.lnScale, 4)})` : num(cosmos.scale, 4)}`
    : '';
/** Браны и состояния геометрии: поверх пустого космоса — крупно, рядом с сеткой или областями — врезкой. */
export function drawSpeculative(g, W, H, c, on) {
  const busy = !!c.grid || c.domains.length > 0,
    k = busy ? 0.32 : 1,
    S = Math.min(W, H) * 0.3 * k,
    cx = busy ? W - S - 40 : W / 2,
    cy = busy ? S + 46 : H / 2 + 14,
    size = busy ? 11 : 13,
    write = (t, x, y, color = INK) => {
      g.font = `${size}px ${FONT}`;
      g.textAlign = 'center';
      g.fillStyle = color;
      g.fillText(t, x, y);
    };
  if (c.branes && on.branes) {
    const b = c.branes,
      gap = S * 0.9 * (1 - Math.exp(-b.gap)),
      total = b.layers[0].stock + b.layers[1].stock || 1;
    b.layers.forEach((q, i) => {
      const y = cy + (i ? gap : -gap) / 2,
        w = S * 1.3,
        d = S * 0.28,
        tone_ = i ? '102,183,221' : '224,173,79';
      g.beginPath();
      g.moveTo(cx - w, y + d);
      g.lineTo(cx - w * 0.6, y - d);
      g.lineTo(cx + w, y - d);
      g.lineTo(cx + w * 0.6, y + d);
      g.closePath();
      g.fillStyle = `rgba(${tone_},${(0.12 + (0.5 * q.stock) / total).toFixed(3)})`;
      g.fill();
      g.strokeStyle = `rgba(${tone_},.9)`;
      g.lineWidth = 1.5;
      g.stroke();
      write(`${q.name}: ${num(q.stock, 4)}`, cx, i ? y + d + size + 6 : y - d - 8);
    });
  }
  if (c.quantum && on.quantum) {
    const q = c.quantum,
      n = q.states.length,
      total = q.copies.reduce((a, x) => a + x, 0),
      dy = c.branes && on.branes ? S * 2.3 : 0,
      at = q.states.map((_, i) => [
        cx + S * Math.cos((2 * Math.PI * i) / n - Math.PI / 2),
        cy + dy + S * Math.sin((2 * Math.PI * i) / n - Math.PI / 2),
      ]),
      R = busy ? 10 : 30;
    q.matrix.forEach((r, i) =>
      r.forEach((p, j) => {
        if (!p || i === j) return;
        const [a, b] = [at[i], at[j]],
          dx = b[0] - a[0],
          dy2 = b[1] - a[1],
          l = Math.hypot(dx, dy2),
          ux = dx / l,
          uy = dy2 / l,
          o = 5,
          x0 = a[0] + ux * (R + 4) - uy * o,
          y0 = a[1] + uy * (R + 4) + ux * o,
          x1 = b[0] - ux * (R + 6) - uy * o,
          y1 = b[1] - uy * (R + 6) + ux * o;
        g.strokeStyle = g.fillStyle = `rgba(150,175,220,${(0.25 + 0.75 * p).toFixed(3)})`;
        g.lineWidth = 0.8 + 3 * p;
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.stroke();
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x1 - 8 * ux - 4 * uy, y1 - 8 * uy + 4 * ux);
        g.lineTo(x1 - 8 * ux + 4 * uy, y1 - 8 * uy - 4 * ux);
        g.fill();
      })
    );
    q.states.forEach((s, i) => {
      const [x, y] = at[i];
      g.fillStyle = '#0d1727';
      g.beginPath();
      g.arc(x, y, R, 0, 7);
      g.fill();
      g.fillStyle = 'rgba(224,173,79,.75)';
      g.beginPath();
      g.arc(x, y, R * Math.sqrt(q.copies[i] / total), 0, 7);
      g.fill();
      g.strokeStyle = i === q.now ? INK : '#6f83a6';
      g.lineWidth = i === q.now ? 3 : 1.4;
      g.beginPath();
      g.arc(x, y, R, 0, 7);
      g.stroke();
      write(s, x, y + R + size + 4, i === q.now ? INK : 'rgba(215,221,234,.8)');
    });
  }
}

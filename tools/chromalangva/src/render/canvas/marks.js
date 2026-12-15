// Знаки 2.6 при поле, общие для всех письмен: линейка меры под полем (§3.17)
// и стрелка встречной основы над полем (§4.5). style: 'color' | 'ink' (гравюра) | 'pen' (скоропись).
import { pen } from './hand.js';

const partsOf = (fd, box) => {
  const r = box.base || box.r;
  const ps = [{ measure: fd.measure, dir: fd.dir, body: fd.body, root: fd.word.body.root }, ...(fd.fused || []).map((p) => ({ measure: p.measure, dir: p.dir, body: p.body, root: p.word.body.root }))];
  const n = ps.length;
  return ps.map((p, i) => ({ ...p, x: n === 1 ? 0 : -box.hw + r + i * 1.3 * r, r }));
};

// Линейка меры: девять клеток, закрашено по меру (как линейка оператора, §1.5); в скорописи — m засечек на черте
export function measureBar(ctx, m, x, y, w, style, colour) {
  const cw = w / 9, h = 6, x0 = x - w / 2;
  ctx.save();
  if (style === 'pen') {
    ctx.strokeStyle = colour; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    pen(ctx, [[x0, y + h], [x0 + w, y + h]], { amp: 0.2 });
    pen(ctx, [[x0, y + h - 2], [x0, y + h + 2]], { amp: 0 }); pen(ctx, [[x0 + w, y + h - 2], [x0 + w, y + h + 2]], { amp: 0 });
    for (let k = 0; k < m; k++) pen(ctx, [[x0 + (k + 0.5) * cw, y + h], [x0 + (k + 0.5) * cw, y]], { amp: 0.15 });
  } else {
    for (let k = 0; k < 9; k++) {
      ctx.fillStyle = k < m ? colour : 'rgba(0,0,0,0)';
      ctx.fillRect(x0 + k * cw + 0.5, y, cw - 1, h);
    }
    ctx.strokeStyle = style === 'ink' ? '#1a1410' : 'rgba(200,200,210,0.7)'; ctx.lineWidth = 0.8;
    ctx.strokeRect(x0, y, w, h);
  }
  ctx.restore();
}

// Стрелка встречной основы: от себя — вправо (к востоку, к пациенсу), к себе — влево
export function dirArrow(ctx, dir, x, y, len, style, colour) {
  const s = dir === 'out' ? 1 : -1, a = [x - (s * len) / 2, y], b = [x + (s * len) / 2, y];
  ctx.save(); ctx.strokeStyle = colour; ctx.fillStyle = colour; ctx.lineWidth = style === 'color' ? 2.4 : 1.6; ctx.lineCap = 'round';
  if (style === 'pen') { pen(ctx, [a, b], { amp: 0.2 }); pen(ctx, [[b[0] - s * 6, b[1] - 4], b, [b[0] - s * 6, b[1] + 4]], { amp: 0.1 }); }
  else {
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0] - s * 4, b[1]); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0] - s * 8, b[1] - 5); ctx.lineTo(b[0] - s * 8, b[1] + 5); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function fieldMarks(ctx, fd, box, style, colourOf) {
  if (!fd.word) return;
  const main = colourOf({ body: fd.body, root: fd.word.body.root });
  ctxMarks(ctx, fd.ctx, box, style, style === 'color' ? 'rgba(225,225,235,0.85)' : main);
  if (fd.fml) fmlMark(ctx, -(box.base || box.r) * 0.38, -box.hh - 10, style, main);
  if (fd.cpt) cptMark(ctx, (box.base || box.r) * 0.38, -box.hh - 8, style, main);
  for (const p of partsOf(fd, box)) {
    if (p.measure) measureBar(ctx, p.measure, p.x, box.hh + 5, p.r * 1.3, style, colourOf(p));
    if (p.dir) dirArrow(ctx, p.dir, p.x - p.r * 0.25, -box.hh - 8, p.r * 0.6, style, colourOf(p));
  }
}

// Принадлежность членов множества (2.7, §3.19) — метки в ячейках фактуры:
// общая цель — штрих одного направления в каждой ячейке; взаимодополнение — точка через ячейку;
// без общего — штрихи вразнобой; естественное — без меток.
export function affCentres(cells, grainsList) {
  if (cells && cells.length) return cells.map((c) => { let x = 0, y = 0; for (const [a, b] of c) { x += a; y += b; } return [x / c.length, y / c.length]; });
  const g = grainsList || [];
  const step = Math.max(1, Math.ceil(g.length / 12));
  return g.filter((_, i) => i % step === 0).map((q) => [q.x, q.y]);
}
export function affMarks(ctx, aff, centres, r, colour, seed, inside) {
  if (!aff || aff === 'csl' || !centres.length) return;
  const len = Math.min(r * 0.26, 10), rnd = mulberry(String(seed));
  ctx.save(); ctx.strokeStyle = colour; ctx.fillStyle = colour; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  // взаимодополнение: точки «через одну» в порядке обхода сверху вниз, слева направо
  const order = centres.map((p, i) => ({ p, i })).sort((a, b) => Math.round(a.p[1] / (r * 0.3)) - Math.round(b.p[1] / (r * 0.3)) || a.p[0] - b.p[0]);
  order.forEach(({ p: [x, y] }, k) => {
    if (inside && !inside(x, y)) return;
    if (aff === 'coa') { if (k % 2 === 0) { ctx.beginPath(); ctx.arc(x, y, Math.max(1.8, len * 0.28), 0, Math.PI * 2); ctx.fill(); } return; }
    const a = aff === 'aso' ? -Math.PI / 4 : rnd() * Math.PI;
    ctx.beginPath(); ctx.moveTo(x - (Math.cos(a) * len) / 2, y - (Math.sin(a) * len) / 2); ctx.lineTo(x + (Math.cos(a) * len) / 2, y + (Math.sin(a) * len) / 2); ctx.stroke();
  });
  ctx.restore();
}
function mulberry(s) { let h = 1779033703; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 3432918353); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }

// Контекст (2.7, §3.20) — угловые скобки вокруг поля: функция — две верхние, символ — четыре (рамка эмблемы),
// целое — пунктирное кольцо. Вещь — без знака.
export function ctxMarks(ctx, kind, box, style, colour) {
  if (!kind || kind === 'exs') return;
  const w = box.hw + 7, h = box.hh + 7, k = Math.min(12, box.hw * 0.4);
  ctx.save(); ctx.strokeStyle = colour; ctx.lineWidth = style === 'color' ? 2 : 1.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const corner = (sx, sy) => { const pts = [[sx * w, sy * (h - k)], [sx * w, sy * h], [sx * (w - k), sy * h]]; if (style === 'pen') pen(ctx, pts, { amp: 0.25 }); else { ctx.beginPath(); ctx.moveTo(...pts[0]); ctx.lineTo(...pts[1]); ctx.lineTo(...pts[2]); ctx.stroke(); } };
  if (kind === 'fnc') { corner(-1, -1); corner(1, -1); }
  else if (kind === 'sym') { corner(-1, -1); corner(1, -1); corner(-1, 1); corner(1, 1); }
  else if (kind === 'gst') { ctx.setLineDash([7, 5]); ctx.beginPath(); ctx.ellipse(0, 0, box.hw + 9, box.hh + 9, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
}

// Обозначение: «=» под полем (учреждённое); версия: мишень над полем справа (цель достигнута)
export function fmlMark(ctx, x, y, style, colour) {
  ctx.save(); ctx.strokeStyle = colour; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  for (const dy of [0, 4]) { if (style === 'pen') pen(ctx, [[x - 7, y + dy], [x + 7, y + dy]], { amp: 0.2 }); else { ctx.beginPath(); ctx.moveTo(x - 7, y + dy); ctx.lineTo(x + 7, y + dy); ctx.stroke(); } }
  ctx.restore();
}
export function cptMark(ctx, x, y, style, colour) {
  ctx.save(); ctx.strokeStyle = colour; ctx.fillStyle = colour; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

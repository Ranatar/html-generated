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
  for (const p of partsOf(fd, box)) {
    if (p.measure) measureBar(ctx, p.measure, p.x, box.hh + 5, p.r * 1.3, style, colourOf(p));
    if (p.dir) dirArrow(ctx, p.dir, p.x - p.r * 0.25, -box.hh - 8, p.r * 0.6, style, colourOf(p));
  }
}

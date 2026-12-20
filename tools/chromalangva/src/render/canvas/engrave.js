// Гравюра (план §4): бесцветное письмо Хромалангвы. Тон — геральдической штриховкой (как у Камены),
// светлота строки — шагом штриха, модальность — непрерывностью штриха, ступень корня — наклоном ±15°.
// Всё остальное (силуэт, кромка, фактура, слои, время, способ явления) — теми же средствами, тушью.
import { affMarks, affCentres } from './marks.js';
import { drawNumeralDivider, numeralCellMetrics } from './numeral.js';
import { silhouette, blob, normals, inside, rng, voronoi, textureSeeds, roughen, grains, ACC_AT, ACC2_AT } from './shapes.js';
import { lookup } from '../../core/lexicon.js';

export const INK = '#1a1410', PAPER = '#fbf7ee', SHEET = '#f4efe2';
// Штриховка корня: направление линий (градусы; 90 — вертикаль) и добавка точек
export const HATCH = {
  red: { lines: [90] }, orn: { lines: [90], dots: true }, yel: { dots: 'only' }, grn: { lines: [45] },
  cyn: { lines: [0], dots: true }, blu: { lines: [0] }, vio: { lines: [-45] }, mag: { lines: [45, -45] },
};
export const HATCH_NAME = { red: 'вертикаль', orn: 'вертикаль с точками', yel: 'точки', grn: 'диагональ \\', cyn: 'горизонталь с точками', blu: 'горизонталь', vio: 'диагональ /', mag: 'косая сетка' };
const SPACING = { abs: 8.5, neu: 5.6, con: 3.9 };
// модальность — непрерывность штриха: сплошной, штриховой, точечный, редкая точка, обрыв
const DASH = { re: [], pot: [7, 3], opt: [1.6, 3], dub: [1.2, 7], irr: [1, 16] };
const KEEP = { re: 1, pot: 0.75, opt: 0.5, dub: 0.25, irr: 0.1 };
const TILT = { 1: 0, 2: -15, 3: 15 };

function path(ctx, poly) { ctx.beginPath(); poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); }
const shift = (poly, dx, dy, k = 1) => poly.map(([x, y]) => [x * k + dx, y * k + dy]);

// Залить текущую область отсечения штриховкой корня
export function hatch(ctx, R, { root, step = 1, row = 'neu', mod = 're', cx = 0, cy = 0, width = 0.8 }) {
  const h = HATCH[root];
  if (!h) return;
  const s = SPACING[row] || SPACING.neu;
  ctx.save();
  ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = width;
  ctx.setLineDash(DASH[mod] || []);
  for (const a0 of h.lines || []) {
    const a = ((a0 + TILT[step]) * Math.PI) / 180;
    const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
    for (let o = -R * 1.5; o <= R * 1.5; o += s * (h.dots ? 1.8 : 1)) {
      ctx.beginPath();
      ctx.moveTo(cx + nx * o - dx * R * 1.5, cy + ny * o - dy * R * 1.5);
      ctx.lineTo(cx + nx * o + dx * R * 1.5, cy + ny * o + dy * R * 1.5);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  if (h.dots) {
    const keep = KEEP[mod] ?? 1;
    const ds = h.dots === 'only' ? s : s * 1.8;
    const a = (((h.lines ? h.lines[0] : 90) + TILT[step]) * Math.PI) / 180;
    const ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
    let k = 0;
    for (let i = -R * 1.5; i <= R * 1.5; i += ds) for (let j = -R * 1.5; j <= R * 1.5; j += ds) {
      k++;
      if ((k * 0.618) % 1 > keep) continue;
      const off = h.dots === 'only' ? 0 : ds / 2;
      const x = cx + ux * i + vx * (j + off), y = cy + uy * i + vy * (j + off);
      ctx.beginPath(); ctx.arc(x, y, h.dots === 'only' ? 0.95 : 0.75, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// Значок вкрапления: тот же знак штриховки в малом
function speck(ctx, x, y, r, root) {
  ctx.save(); ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = 1;
  if (root === 'blk') { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return; }
  ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  hatch(ctx, r, { root, row: 'con', cx: x, cy: y, width: 0.9 });
  ctx.restore(); ctx.restore();
}

export function drawFieldEngraved(ctx, fd, box) {
  const r = box.base || box.r;
  ctx.save();
  if (fd.gap) { ctx.setLineDash([4, 4]); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.stroke(); }
  else if (fd.swatch) {
    ctx.fillStyle = PAPER; ctx.fillRect(-14, -10, 28, 20);
    ctx.save(); ctx.beginPath(); ctx.rect(-14, -10, 28, 20); ctx.clip(); hatch(ctx, 16, { root: fd.swatch }); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(-14, -10, 28, 20); ctx.strokeRect(-17, -13, 34, 26);
  } else if (fd.carrier) {
    const w = box.hw, h = box.hh;
    ctx.fillStyle = PAPER; ctx.fillRect(-w, -h, 2 * w, 2 * h);
    ctx.save(); ctx.beginPath(); ctx.rect(-w, -h, 8, 2 * h); ctx.clip(); hatch(ctx, h * 2, { root: fd.carrier.label === 'place' ? 'grn' : 'blu', row: 'con', cx: -w, cy: 0 }); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.strokeRect(-w, -h, 2 * w, 2 * h);
    ctx.fillStyle = INK; ctx.font = '13px "PT Serif", Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(fd.carrier.text, 4, 1);
  } else if (fd.unknown) {
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = INK; ctx.font = `${Math.round(r * 0.8)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, 2);
  } else if (fd.numeral) numeral(ctx, fd, box);
  else word(ctx, fd, box);
  ctx.restore();
}

function word(ctx, fd, box) {
  const r = box.base || box.r;
  const parts = [{ w: fd.word, body: fd.body, layers: fd.layers }, ...(fd.fused || []).map((p) => ({ w: p.word, body: p.body, layers: p.layers }))];
  const n = parts.length;
  const xs = parts.map((_, i) => (n === 1 ? 0 : -box.hw + r + i * 1.3 * r));
  const polys = parts.map((p, i) => shift(fd.spec === 'cte' ? blob(r, fd.id + ':' + i) : silhouette(p.w.sil, r, null, fd.ess === 'rpv'), xs[i], 0));
  const red = fd.word.body.root === 'red';
  ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineJoin = 'round';
  // ореолы: белый — тонкий двойной контур, чёрный — широкое кольцо
  const halos = [];
  for (const p of parts) for (const l of p.layers) if (l.kind === 'halo') halos.push(l.tone);
  if (fd.negHalo) halos.push('blk');
  polys.forEach((poly, i) => {
    const base = poly.map(([x, y]) => [x - xs[i], y]);
    for (const tone of halos) {
      if (tone === 'wht') { ctx.lineWidth = 0.8; path(ctx, shift(base, xs[i], 0, 1.18)); ctx.stroke(); }
      else { ctx.lineWidth = 4.5; path(ctx, shift(base, xs[i], 0, 1.14)); ctx.stroke(); }
    }
    if (red && fd.spec !== 'cte') {
      if (fd.aspect === 'ipf') { ctx.lineWidth = 0.5; for (const k of [1.06, 1.12, 1.18]) { path(ctx, shift(base, xs[i], 0, k)); ctx.stroke(); } }
      if (fd.aspect === 'hab') { ctx.lineWidth = 0.9; for (const k of [1.16, 1.32]) { path(ctx, shift(base, xs[i], 0, k)); ctx.stroke(); } }
      if (fd.aspect === 'prog') {
        [1.14, 1.28, 1.42].forEach((k, j) => {
          ctx.lineWidth = 1.2 - j * 0.3; ctx.beginPath(); let on = false;
          base.forEach(([x, y]) => { if (x < -r * 0.25) { const X = x * k + xs[i], Y = y * k; if (on) ctx.lineTo(X, Y); else { ctx.moveTo(X, Y); on = true; } } else on = false; });
          ctx.stroke();
        });
      }
    }
  });
  // тела
  parts.forEach((p, i) => {
    const poly = polys[i];
    if (fd.spec === 'csv') {
      // облик — контур, проведённый штриховкой корня
      ctx.save();
      ctx.beginPath();
      const nm = normals(poly);
      const outer = poly.map(([x, y], k) => [x + nm[k][0] * 3, y + nm[k][1] * 3]), inner = poly.map(([x, y], k) => [x - nm[k][0] * 3, y - nm[k][1] * 3]);
      outer.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
      inner.slice().reverse().forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
      ctx.clip('evenodd');
      hatch(ctx, r * 1.3, { root: p.w.body.root, step: p.w.body.step, row: 'con', mod: fd.mod, cx: xs[i] });
      ctx.restore();
      return;
    }
    ctx.save();
    path(ctx, poly); ctx.fillStyle = PAPER; ctx.fill(); ctx.clip();
    hatch(ctx, r * 1.2, { root: p.w.body.root, step: p.w.body.step, row: fd.row, mod: fd.mod, cx: xs[i] });
    // лицо — сгустки точек там, где хрома сгущена
    if (fd.person && fd.person !== 'p3') {
      const rnd = rng(fd.id + 'p');
      for (let k = 0; k < 700; k++) {
        const x = (rnd() * 2 - 1) * r, y = (rnd() * 2 - 1) * r, d = Math.hypot(x, y) / r;
        const zone = fd.person === 'p1' ? d < 0.5 : fd.person === 'p2' ? y > 0.1 * r : fd.person === 'incl' ? Math.hypot(x, y + 0.12 * r) < 0.38 * r || y > 0.5 * r : [[-0.4, -0.3], [0.4, -0.2], [-0.02, 0.42]].some(([a, b]) => Math.hypot(x / r - a, y / r - b) < 0.26);
        if (zone) { ctx.beginPath(); ctx.arc(xs[i] + x, y, 1.1, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    // фактура
    if (fd.num && fd.num !== 'sg') {
      const seeds = textureSeeds(fd.num, fd.sim || 'same', r, fd.id);
      let cells = voronoi(seeds, r * 1.4);
      if (fd.sim === 'fuzzy') cells = cells.map((c) => roughen(c, r * 0.16));
      cells = cells.map((c) => shift(c, xs[i], 0));
      if (fd.sep === 'fused') {
        for (const q of grains(fd.num, fd.sim, r, fd.id + 'grain')) { ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(xs[i] + q.x, q.y, q.s / 2, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 0.6; ctx.stroke(); }
      } else {
        ctx.strokeStyle = fd.sep === 'apart' ? PAPER : INK; ctx.lineWidth = fd.sep === 'apart' ? (fd.num === 'pl' ? 3 : 4.5) : 1.1;
        cells.forEach((c) => { path(ctx, c); ctx.stroke(); });
        if (fd.sep === 'apart') { ctx.strokeStyle = INK; ctx.lineWidth = 0.5; }
      }
      if (fd.aff) affMarks(ctx, fd.aff, affCentres(fd.sep === 'fused' ? null : cells, fd.sep === 'fused' ? grains(fd.num, fd.sim, r, fd.id + 'grain').map((q) => ({ x: xs[i] + q.x, y: q.y })) : null), r, INK, fd.id + 'aff', (x, y) => inside(poly, x, y));
    }
    // слои словаря
    let accN = 0;
    for (const l of p.layers) {
      if (l.kind === 'acc') {
        const a = fd.spec === 'cte' ? (accN ? [-0.32, -0.28, 0.3] : [0.22, 0.18, 0.42]) : (accN ? ACC2_AT : ACC_AT)[p.w.sil] || ACC_AT.cir;
        accN++;
        const x = xs[i] + a[0] * r, y = a[1] * r, rr = a[2] * r;
        ctx.save(); ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fillStyle = PAPER; ctx.fill(); ctx.clip();
        hatch(ctx, rr * 1.2, { root: l.root, step: l.step, row: 'neu', cx: x, cy: y }); ctx.restore();
        ctx.lineWidth = 0.9; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.stroke();
      } else if (l.kind === 'spk') {
        const rnd = rng(fd.id + ':spk:' + (l.root || l.tone));
        let k = 0, tries = 0;
        while (k < 11 && tries++ < 400) { const x = xs[i] + (rnd() * 2 - 1) * r, y = (rnd() * 2 - 1) * r; if (!inside(poly, x, y)) continue; speck(ctx, x, y, r * 0.085, l.tone === 'blk' ? 'blk' : l.root); k++; }
      } else if (l.kind === 'bnd') {
        ctx.save(); ctx.beginPath(); ctx.rect(xs[i] - r, -0.17 * r, 2 * r, 0.34 * r); ctx.fillStyle = PAPER; ctx.fill(); ctx.clip();
        hatch(ctx, r, { root: l.from.root, step: l.from.step, row: 'neu', cx: xs[i] - r / 2 });
        ctx.beginPath(); ctx.rect(xs[i], -0.17 * r, r, 0.34 * r); ctx.clip(); ctx.fillStyle = PAPER; ctx.fill();
        hatch(ctx, r, { root: l.to.root, step: l.to.step, row: 'neu', cx: xs[i] + r / 2 });
        ctx.restore();
        ctx.lineWidth = 0.8; ctx.strokeRect(xs[i] - r, -0.17 * r, 2 * r, 0.34 * r);
      }
    }
    // время: полоса фиолетовой штриховкой, наклон — ступень
    if (fd.tense) {
      const w = fd.tense.remote ? 0.52 * r : 0.22 * r;
      const tilt = { 1: 0, 2: (-22 * Math.PI) / 180, 3: (22 * Math.PI) / 180 }[fd.tense.step];
      ctx.save(); ctx.translate(xs[i], 0); ctx.rotate(tilt);
      ctx.beginPath(); ctx.rect(-w / 2, -1.6 * r, w, 3.2 * r); ctx.fillStyle = PAPER; ctx.fill(); ctx.save(); ctx.clip();
      ctx.rotate(-tilt); hatch(ctx, r * 1.6, { root: 'vio', step: fd.tense.step, row: 'con' }); ctx.restore();
      ctx.lineWidth = 1; ctx.strokeRect(-w / 2, -1.6 * r, w, 3.2 * r);
      ctx.restore();
    }
    // способ явления
    if (fd.evid === 'rep') { ctx.fillStyle = PAPER; for (let y = -r; y < r; y += 9) for (let x = xs[i] - r; x < xs[i] + r; x += 9) ctx.fillRect(x + 2.5, y + 2.5, 3.6, 3.6); }
    if (fd.evid === 'prsm') { ctx.strokeStyle = INK; ctx.lineWidth = 0.6; for (let d = -2 * r; d < 2 * r; d += 11) { ctx.beginPath(); for (let t = -r; t <= r; t += 3) { const x = xs[i] + d + t * 0.6, y = t + 2 * Math.sin(t / 4); if (t === -r) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); } }
    ctx.restore();
    // кайма словообразования
    for (const l of p.layers) {
      if (l.kind !== 'rim') continue;
      ctx.save(); path(ctx, poly); ctx.clip(); ctx.strokeStyle = INK;
      if (l.type === 'lgt') { ctx.lineWidth = 5; ctx.strokeStyle = PAPER; path(ctx, poly); ctx.stroke(); }
      else { ctx.lineWidth = l.type === 'dbl' ? 4 : 7; path(ctx, poly); ctx.stroke(); if (l.type === 'dbl') { ctx.lineWidth = 2; path(ctx, shift(poly.map(([x, y]) => [x - xs[i], y]), xs[i], 0, 0.8)); ctx.stroke(); } }
      ctx.restore();
    }
  });
  // кромка: тушью; рисунок — фаза
  if (fd.spec !== 'cte') polys.forEach((poly) => edgeInk(ctx, poly, red ? fd : {}, fd.aspect === 'pf' ? 2.4 : 1.1));
  if (fd.evid === 'inf') polys.forEach((poly) => {
    const nm = normals(poly);
    ctx.save(); ctx.lineWidth = 1.6; ctx.setLineDash([2, 2, 6, 2]);
    ctx.beginPath(); poly.forEach(([x, y], k) => { const X = x + nm[k][0] * 5, Y = y + nm[k][1] * 5; if (k) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }); ctx.closePath(); ctx.stroke();
    ctx.restore();
  });
  (fd.seams || []).forEach((rel, i) => { if (!rel) return; const w = lookup(rel); if (!w) return; ctx.save(); ctx.translate((xs[i] + xs[i + 1]) / 2, 0); miniEngraved(ctx, w, 13); ctx.restore(); });
}

function edgeInk(ctx, poly, fd, width) {
  const nm = normals(poly);
  let pts = poly;
  if (fd.phase) pts = poly.map(([x, y], i) => [x + nm[i][0] * 2.4, y + nm[i][1] * 2.4]);
  if (fd.phase === 'fluc') pts = pts.map(([x, y], i) => { const a = 2.4 * Math.sin((i / poly.length) * Math.PI * 2 * 14); return [x + nm[i][0] * a, y + nm[i][1] * a]; });
  ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = width;
  if (fd.phase) { ctx.lineWidth = 1.1; path(ctx, poly); ctx.stroke(); ctx.lineWidth = 1.4; }
  if (fd.phase === 'iter') ctx.setLineDash([6, 6]);
  else if (fd.phase === 'intm') ctx.setLineDash([17, 5, 4, 5, 10, 4, 3, 9]);
  else if (fd.phase === 'freq') { ctx.setLineDash([0.1, 4.5]); ctx.lineCap = 'round'; ctx.lineWidth = 2.4; }
  path(ctx, pts); ctx.stroke(); ctx.setLineDash([]);
  if (fd.phase === 'punc') { ctx.lineWidth = 1.2; for (let i = 0; i < poly.length; i += 10) { ctx.beginPath(); ctx.moveTo(poly[i][0] + nm[i][0] * 3, poly[i][1] + nm[i][1] * 3); ctx.lineTo(poly[i][0] + nm[i][0] * 10, poly[i][1] + nm[i][1] * 10); ctx.stroke(); } }
  ctx.restore();
}

function numeral(ctx, fd, box) {
  const r = box.base, cells = fd.numeral.cells, R = r * 0.92, hw = box.hw - (r - R);
  ctx.beginPath();
  if (cells.length === 1) ctx.arc(0, 0, R, 0, Math.PI * 2);
  else { ctx.moveTo(-hw + R, -R); ctx.lineTo(hw - R, -R); ctx.arc(hw - R, 0, R, -Math.PI / 2, Math.PI / 2); ctx.lineTo(-hw + R, R); ctx.arc(-hw + R, 0, R, Math.PI / 2, (3 * Math.PI) / 2); }
  ctx.closePath();
  ctx.save(); ctx.fillStyle = PAPER; ctx.fill(); ctx.clip(); hatch(ctx, hw * 1.2, { root: 'yel', row: fd.row, mod: fd.mod }); ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.stroke();
  const cx = (i) => (cells.length === 1 ? 0 : -hw + R + i * 1.9 * r);
  for (let i = 1; i < cells.length; i++) { const x = (cx(i - 1) + cx(i)) / 2; ctx.beginPath(); ctx.moveTo(x, -R * 0.8); ctx.lineTo(x, R * 0.8); ctx.stroke(); }
  cells.forEach((c, i) => {
    const metrics = numeralCellMetrics(c, r);
    const { scale: k, radius: pr } = metrics;
    drawNumeralDivider(ctx, c.divider, cx(i), metrics, INK);
    ctx.lineWidth = c.divider ? Math.min(0.8, metrics.step * 0.12) : 0.8;
    for (const p of c.points) { ctx.beginPath(); ctx.arc(cx(i) + p.x * k, p.y * k, pr, 0, Math.PI * 2); ctx.fillStyle = PAPER; ctx.fill(); ctx.stroke(); }
  });
}

export function miniEngraved(ctx, w, r) {
  const poly = silhouette(w.sil, r);
  ctx.save();
  path(ctx, poly); ctx.fillStyle = PAPER; ctx.fill();
  ctx.save(); ctx.clip(); hatch(ctx, r * 1.2, { root: w.body.root, step: w.body.step, row: 'neu', width: 0.7 });
  for (const l of w.layers) if (l.kind === 'acc') { const a = ACC_AT[w.sil] || ACC_AT.cir; ctx.beginPath(); ctx.arc(a[0] * r, a[1] * r, a[2] * r, 0, Math.PI * 2); ctx.fillStyle = PAPER; ctx.fill(); ctx.lineWidth = 0.7; ctx.strokeStyle = INK; ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 1; path(ctx, poly); ctx.stroke();
  ctx.restore();
}

// Ахроматический оператор гравюрой: светлота — плотность сетки, от пустого белого до сплошной туши
export function operatorEngraved(ctx, poly, L, ring) {
  ctx.save();
  ctx.beginPath();
  poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
  if (ring) { const inner = poly.map(([x, y]) => [x * 0.66, y * 0.66]); inner.slice().reverse().forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); }
  ctx.fillStyle = PAPER; ctx.fill(ring ? 'evenodd' : 'nonzero');
  ctx.save(); ctx.clip(ring ? 'evenodd' : 'nonzero');
  if (L < 0.12) { ctx.fillStyle = INK; ctx.fillRect(-60, -60, 120, 120); }
  else if (L < 0.95) {
    const s = 2 + (L - 0.12) * 10;
    ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
    for (let o = -60; o <= 60; o += s) { ctx.beginPath(); ctx.moveTo(o, -60); ctx.lineTo(o, 60); ctx.stroke(); if (L < 0.66) { ctx.beginPath(); ctx.moveTo(-60, o); ctx.lineTo(60, o); ctx.stroke(); } }
  }
  ctx.restore();
  ctx.lineWidth = 1.1; ctx.strokeStyle = INK; ctx.stroke();
  ctx.restore();
}

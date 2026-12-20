// Скоропись (2.5, §11): рукописная форма Хромалангвы — то, что пишут рукой.
// Выведена из гравюры: штриховка корня сжата до образчика — знака тона (1–3 штриха по строке,
// наклон ±15° по ступени); модальность вынесена над знаком пробой штриха (короткой чертой
// с тем же рисунком непрерывности, что в гравюре). Остальное — контуром, как в гравюре, но реже.
// Два пера: тушь (одно перо) и карандаши (восемь корней своим цветом, прочее графитом).
import { silhouette, blob, normals, inside, rng, hash, voronoi, textureSeeds, roughen, grains, ACC_AT, ACC2_AT } from './shapes.js';
import { HATCH } from './engrave.js';
import { affMarks, affCentres } from './marks.js';
import { drawNumeralDivider, numeralCellMetrics } from './numeral.js';
import { layerLch } from '../../data/phonology.js';
import { oklchToHex } from '../../core/color.js';
import { lookup } from '../../core/lexicon.js';

export const HAND_INK = '#23232e', HAND_PAPER = '#fbf8f0', GRAPHITE = '#6a6a72';
export const isHand = (theme) => theme === 'ink' || theme === 'pencil';
const TILT = { 1: 0, 2: -15, 3: 15 };
export const ROW_STROKES = { abs: 1, neu: 2, con: 3 };
// проба штриха модальности: тот же рисунок непрерывности, что у штриховки гравюры, крупнее
export const MOD_DASH = { pot: [5, 3], opt: [0.1, 3.6], dub: [0.1, 9], irr: [2.5, 30] };

const pencilMemo = new Map();
export function pencil(root) {
  if (!pencilMemo.has(root)) {
    const c = layerLch(root, 1);
    pencilMemo.set(root, c ? oklchToHex([Math.min(c[0], 0.66), c[1], c[2]]) : GRAPHITE);
  }
  return pencilMemo.get(root);
}
// цвет штриха: тушь — всегда тушь; карандаш — цвет корня, нецветное — графитом
export const inkOf = (theme) => (theme === 'pencil' ? (root) => (root && HATCH[root] ? pencil(root) : GRAPHITE) : () => HAND_INK);

// ── перо: дрожащая линия ──
function wobble(seed) {
  const r = rng('w' + seed), a = r() * 6.28, b = r() * 6.28, c = r() * 6.28;
  return (s) => 0.5 * Math.sin(s / 9 + a) + 0.32 * Math.sin(s / 4.3 + b) + 0.18 * Math.sin(s / 2.1 + c);
}
// Провести перо по ломаной: точки ставятся через ~3 единицы и сдвигаются по нормали
export function pen(ctx, pts, { closed = false, amp = 0.9, seed } = {}) {
  if (pts.length < 2) return;
  const P = closed ? [...pts, pts[0]] : pts;
  const w = wobble(seed ?? hash(P.slice(0, 2).flat().map((v) => Math.round(v)).join(',')));
  ctx.beginPath();
  let s = 0, first = true;
  for (let i = 0; i < P.length - 1; i++) {
    const [x0, y0] = P[i], [x1, y1] = P[i + 1];
    const d = Math.hypot(x1 - x0, y1 - y0);
    if (!d) continue;
    const nx = -(y1 - y0) / d, ny = (x1 - x0) / d, n = Math.max(1, Math.ceil(d / 3));
    for (let k = first ? 0 : 1; k <= n; k++) {
      const t = k / n, o = amp * w(s + t * d);
      const x = x0 + (x1 - x0) * t + nx * o, y = y0 + (y1 - y0) * t + ny * o;
      if (first) { ctx.moveTo(x, y); first = false; } else ctx.lineTo(x, y);
    }
    s += d;
  }
  if (closed) ctx.closePath();
  ctx.stroke();
}
const ring = (r, cx = 0, cy = 0, n = 40) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * Math.PI * 2), cy + r * Math.sin((i / n) * Math.PI * 2)]);
const rectPts = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const shift = (poly, dx, dy, k = 1) => poly.map(([x, y]) => [x * k + dx, y * k + dy]);
function dot(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

// Знак тона (§11.3): штриховка корня, сжатая до образчика
export function toneMark(ctx, root, { step = 1, row = 'neu', x = 0, y = 0, len = 14, color = HAND_INK, width = 1.7, strokes } = {}) {
  const h = HATCH[root];
  if (!h) return;
  const n = strokes || ROW_STROKES[row] || 2, gap = Math.max(3, len * 0.34);
  ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  const dirOf = (a0) => { const a = ((a0 + TILT[step]) * Math.PI) / 180; return [Math.cos(a), Math.sin(a)]; };
  for (const a0 of h.lines || []) {
    const [dx, dy] = dirOf(a0), nx = -dy, ny = dx;
    for (let k = 0; k < n; k++) {
      const o = (k - (n - 1) / 2) * gap, cx = x + nx * o, cy = y + ny * o;
      pen(ctx, [[cx - (dx * len) / 2, cy - (dy * len) / 2], [cx + (dx * len) / 2, cy + (dy * len) / 2]], { amp: 0.45, seed: root + k + a0 });
      if (h.dots) dot(ctx, cx + nx * gap * 0.5, cy + ny * gap * 0.5, width * 0.95);
    }
  }
  if (h.dots === 'only') {
    const [dx, dy] = dirOf(90), nx = -dy, ny = dx;
    for (let k = 0; k < n; k++) {
      const o = (k - (n - 1) / 2) * gap;
      for (const t of [-0.26, 0.26]) dot(ctx, x + nx * o + dx * len * t, y + ny * o + dy * len * t, width * 1.05);
    }
  }
  ctx.restore();
}

// Проба модальности (§11.3): короткая черта с рисунком непрерывности штриха; у реалиса её нет
export function modMark(ctx, mod, x, y, color = HAND_INK, w = 18) {
  if (!MOD_DASH[mod]) return;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.setLineDash(MOD_DASH[mod]);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  ctx.restore();
}

export function drawFieldHand(ctx, fd, box, opt = {}) {
  const ink = inkOf(opt.theme), r = box.base || box.r;
  const gr = ink(null);
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (fd.gap) { ctx.strokeStyle = gr; ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]); pen(ctx, ring(r * 0.82), { closed: true }); }
  else if (fd.swatch) {
    ctx.strokeStyle = gr; ctx.lineWidth = 1.4; pen(ctx, rectPts(-14, -10, 14, 10), { closed: true }); pen(ctx, rectPts(-18, -14, 18, 14), { closed: true });
    toneMark(ctx, fd.swatch, { len: 12, color: ink(fd.swatch), row: 'neu' });
  } else if (fd.carrier) {
    const w = box.hw, h = box.hh, root = fd.carrier.label === 'place' ? 'grn' : 'blu';
    ctx.strokeStyle = gr; ctx.lineWidth = 1.4; pen(ctx, rectPts(-w, -h, w, h), { closed: true });
    pen(ctx, [[-w + 9, -h], [-w + 9, h]]);
    toneMark(ctx, root, { x: -w + 4.5, len: 9, color: ink(root), strokes: 1, width: 1.3 });
    ctx.fillStyle = HAND_INK; ctx.font = 'italic 13px "PT Serif", Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(fd.carrier.text, 5, 1);
  } else if (fd.unknown) {
    ctx.strokeStyle = gr; ctx.lineWidth = 1.6; pen(ctx, ring(r * 0.8), { closed: true });
    ctx.fillStyle = gr; ctx.font = `${Math.round(r * 0.8)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, 2);
  } else if (fd.numeral) numeral(ctx, fd, box, ink);
  else word(ctx, fd, box, ink, opt.theme);
  ctx.restore();
}

function word(ctx, fd, box, ink, theme) {
  const r = box.base || box.r;
  const parts = [{ w: fd.word, layers: fd.layers }, ...(fd.fused || []).map((p) => ({ w: p.word, layers: p.layers }))];
  const n = parts.length;
  const xs = parts.map((_, i) => (n === 1 ? 0 : -box.hw + r + i * 1.3 * r));
  const polys = parts.map((p, i) => shift(fd.spec === 'cte' ? blob(r, fd.id + ':' + i) : silhouette(p.w.sil, r, null, fd.ess === 'rpv'), xs[i], 0));
  const red = fd.word.body.root === 'red';
  parts.forEach((p, i) => {
    const poly = polys[i], base = poly.map(([x, y]) => [x - xs[i], y]), col = ink(p.w.body.root), seed = fd.id + ':' + i;
    ctx.strokeStyle = col; ctx.fillStyle = col;
    // ореолы: белый — пунктирный внешний контур, чёрный (отрицание) — жирный
    const halos = p.layers.filter((l) => l.kind === 'halo').map((l) => l.tone);
    if (fd.negHalo && i === 0) halos.push('blk');
    for (const tone of halos) {
      ctx.save(); ctx.strokeStyle = ink(null);
      if (tone === 'wht') { ctx.lineWidth = 1.1; ctx.setLineDash([1, 4]); pen(ctx, shift(base, xs[i], 0, 1.2), { closed: true, seed: seed + 'hw' }); }
      else { ctx.lineWidth = 3.6; pen(ctx, shift(base, xs[i], 0, 1.15), { closed: true, seed: seed + 'hb' }); }
      ctx.restore();
    }
    // вид — у процессов: несовершенный — две тонкие обводки, привычка — две дальние, прогрессив — следы движения слева
    if (red && fd.spec !== 'cte') {
      ctx.save(); ctx.lineWidth = 0.9;
      if (fd.aspect === 'ipf') for (const k of [1.08, 1.17]) pen(ctx, shift(base, xs[i], 0, k), { closed: true, seed: seed + k });
      if (fd.aspect === 'hab') { ctx.setLineDash([7, 4]); for (const k of [1.2, 1.38]) pen(ctx, shift(base, xs[i], 0, k), { closed: true, seed: seed + k }); }
      if (fd.aspect === 'prog') { ctx.lineWidth = 1.3; [-0.35, 0, 0.35].forEach((t, j) => pen(ctx, [[xs[i] - r * (1.15 + j * 0.06), t * r], [xs[i] - r * (1.55 + j * 0.12), t * r]], { seed: seed + 'pg' + j })); }
      ctx.restore();
    }
    // контур — кромка; рисунок кромки — фаза
    if (fd.spec === 'cte') { ctx.save(); ctx.lineWidth = 1; ctx.setLineDash([1, 3.5]); pen(ctx, poly, { closed: true, seed }); ctx.restore(); }
    else edgeHand(ctx, poly, red ? fd : {}, fd.aspect === 'pf' ? 3 : 1.6, seed);
    // тело — знак тона; у облика знаки сидят на контуре, у прочих — внутри, в стороне от вкладки
    const acc = p.layers.find((l) => l.kind === 'acc');
    const a = acc ? ACC_AT[p.w.sil] || ACC_AT.cir : null;
    const mx = xs[i] + (a ? -a[0] * r * 0.55 : 0), my = a ? -a[1] * r * 0.55 : 0;
    const body = { step: p.w.body.step, row: fd.row, color: col };
    if (fd.spec === 'csv') {
      for (const k of [0, Math.floor(poly.length / 3), Math.floor((2 * poly.length) / 3)]) toneMark(ctx, p.w.body.root, { ...body, x: poly[k][0], y: poly[k][1], len: r * 0.32, strokes: 1 });
    } else toneMark(ctx, p.w.body.root, { ...body, x: mx, y: my, len: r * 0.52 });
    // лицо — точки в зоне распределения
    if (fd.person && fd.person !== 'p3') {
      const rnd = rng(fd.id + 'ph');
      let k = 0, tries = 0;
      while (k < 9 && tries++ < 900) {
        const x = (rnd() * 2 - 1) * r, y = (rnd() * 2 - 1) * r, d = Math.hypot(x, y) / r;
        const zone = fd.person === 'p1' ? d < 0.42 : fd.person === 'p2' ? y > 0.25 * r : fd.person === 'incl' ? Math.hypot(x, y + 0.12 * r) < 0.3 * r || y > 0.55 * r : [[-0.4, -0.3], [0.4, -0.2], [-0.02, 0.42]].some(([u, v]) => Math.hypot(x / r - u, y / r - v) < 0.18);
        if (zone && inside(base, x, y)) { ctx.fillStyle = ink(null); dot(ctx, xs[i] + x, y, 1.5); k++; }
      }
    }
    // фактура — число и конфигурация
    if (fd.num && fd.num !== 'sg') {
      ctx.save(); ctx.beginPath(); poly.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
      ctx.strokeStyle = ink(null); ctx.lineWidth = 1;
      // слитное множество: зёрен немного — рука их не пересчитывает
      if (fd.sep === 'fused') for (const q of thin(grains(fd.num, fd.sim, r, fd.id + 'grain').filter((q) => inside(base, q.x, q.y)), fd.num === 'pl' ? 18 : 10)) pen(ctx, ring(q.s / 2, xs[i] + q.x, q.y, 12), { closed: true, amp: 0.3 });
      else {
        let cells = voronoi(textureSeeds(fd.num, fd.sim || 'same', r, fd.id), r * 1.4);
        if (fd.sim === 'fuzzy') cells = cells.map((c) => roughen(c, r * 0.16));
        if (fd.sep === 'apart') ctx.setLineDash([5, 3]);
        cells.forEach((c, k) => pen(ctx, shift(c, xs[i], 0), { closed: true, amp: 0.5, seed: seed + 'c' + k }));
      }
      if (fd.aff) { const cs = fd.sep === 'fused' ? null : voronoi(textureSeeds(fd.num, fd.sim || 'same', r, fd.id), r * 1.4).map((c) => shift(c, xs[i], 0)); affMarks(ctx, fd.aff, affCentres(cs, fd.sep === 'fused' ? grains(fd.num, fd.sim, r, fd.id + 'grain').map((q) => ({ x: xs[i] + q.x, y: q.y })) : null), r, ink(null), fd.id + 'aff', (x, y) => inside(poly, x, y)); }
      ctx.restore();
    }
    // слои словаря: вкладка — кружок со знаком, вкрапления — малые знаки, полосы — лента с двумя знаками
    let accN = 0;
    for (const l of p.layers) {
      if (l.kind === 'acc') {
        const q = fd.spec === 'cte' ? (accN ? [-0.32, -0.28, 0.3] : [0.22, 0.18, 0.42]) : (accN ? ACC2_AT : ACC_AT)[p.w.sil] || ACC_AT.cir;
        accN++;
        const x = xs[i] + q[0] * r, y = q[1] * r, rr = q[2] * r * 0.8;
        ctx.save(); ctx.strokeStyle = ink(l.root); ctx.lineWidth = 1.3; pen(ctx, ring(rr, x, y, 18), { closed: true, amp: 0.4 }); ctx.restore();
        toneMark(ctx, l.root, { step: l.step, x, y, len: rr * 1.1, strokes: 1, color: ink(l.root), width: 1.4 });
      } else if (l.kind === 'spk') {
        const rnd = rng(fd.id + ':spk:' + (l.root || l.tone));
        let k = 0, tries = 0;
        while (k < 4 && tries++ < 400) {
          const x = xs[i] + (rnd() * 2 - 1) * r * 0.8, y = (rnd() * 2 - 1) * r * 0.8;
          if (!inside(poly, x, y) || Math.hypot(x - mx, y - my) < r * 0.35) continue;
          if (l.tone === 'blk') { ctx.fillStyle = HAND_INK; dot(ctx, x, y, 2.2); }
          else toneMark(ctx, l.root, { x, y, len: r * 0.17, strokes: 1, color: ink(l.root), width: 1.3 });
          k++;
        }
      } else if (l.kind === 'bnd') {
        ctx.save(); ctx.strokeStyle = ink(null); ctx.lineWidth = 1;
        pen(ctx, [[xs[i] - r * 0.9, -0.17 * r], [xs[i] + r * 0.9, -0.17 * r]]); pen(ctx, [[xs[i] - r * 0.9, 0.17 * r], [xs[i] + r * 0.9, 0.17 * r]]);
        ctx.restore();
        toneMark(ctx, l.from.root, { step: l.from.step, x: xs[i] - r * 0.45, len: r * 0.26, strokes: 1, color: ink(l.from.root), width: 1.3 });
        toneMark(ctx, l.to.root, { step: l.to.step, x: xs[i] + r * 0.45, len: r * 0.26, strokes: 1, color: ink(l.to.root), width: 1.3 });
      } else if (l.kind === 'rim') {
        ctx.save(); ctx.strokeStyle = ink(null);
        if (l.type === 'lgt') { ctx.lineWidth = 1; ctx.setLineDash([1, 3]); pen(ctx, shift(base, xs[i], 0, 0.86), { closed: true }); }
        else if (l.type === 'dbl') { ctx.lineWidth = 1; pen(ctx, shift(base, xs[i], 0, 0.88), { closed: true }); pen(ctx, shift(base, xs[i], 0, 0.78), { closed: true }); }
        else { ctx.lineWidth = 3; pen(ctx, shift(base, xs[i], 0, 0.88), { closed: true }); }
        ctx.restore();
      }
    }
    // время — две рельсы фиолетового знака; наклон — прошедшее/будущее, ширина — давность
    if (fd.tense) {
      const w = fd.tense.remote ? 0.52 * r : 0.22 * r;
      const tilt = { 1: 0, 2: (-22 * Math.PI) / 180, 3: (22 * Math.PI) / 180 }[fd.tense.step];
      ctx.save(); ctx.beginPath(); poly.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
      ctx.translate(xs[i], 0); ctx.rotate(tilt); ctx.strokeStyle = ink('vio'); ctx.lineWidth = 1.5;
      // лесенка: две рельсы и перекладины — чтобы не спутать с вертикальным знаком тона
      for (const sx of [-w / 2, w / 2]) pen(ctx, [[sx, -1.4 * r], [sx, 1.4 * r]], { seed: seed + 't' + sx });
      ctx.lineWidth = 1;
      for (let yy = -1.4 * r; yy <= 1.4 * r; yy += 7) pen(ctx, [[-w / 2, yy], [w / 2, yy]], { amp: 0.15 });
      ctx.restore();
    }
    // способ явления: просвет — окошки, перелив — волнистые, вывод — пунктир снаружи
    ctx.save(); ctx.strokeStyle = ink(null); ctx.lineWidth = 1;
    if (fd.evid === 'rep') for (const [u, v] of [[-0.35, 0.3], [0.05, -0.38], [0.38, 0.32]]) pen(ctx, rectPts(xs[i] + u * r - 3, v * r - 3, xs[i] + u * r + 3, v * r + 3), { closed: true, amp: 0.3 });
    if (fd.evid === 'prsm') for (const d of [-0.3, 0.3]) { const pts = []; for (let t = -0.7; t <= 0.7; t += 0.05) pts.push([xs[i] + (d + t * 0.5) * r, t * r + 0.08 * r * Math.sin(t * 9)]); pen(ctx, pts, { amp: 0.2 }); }
    if (fd.evid === 'inf') { const nm = normals(poly); ctx.lineWidth = 1.4; ctx.setLineDash([2, 2, 6, 2]); pen(ctx, poly.map(([x, y], k) => [x + nm[k][0] * 5, y + nm[k][1] * 5]), { closed: true, amp: 0.3 }); }
    ctx.restore();
  });
  (fd.seams || []).forEach((rel, i) => { if (!rel) return; const w = lookup(rel); if (!w) return; ctx.save(); ctx.translate((xs[i] + xs[i + 1]) / 2, 0); miniHand(ctx, w, 12, theme); ctx.restore(); });
  // модальность — над знаком справа
  modMark(ctx, fd.mod, box.hw * 0.62, -box.hh - 8, ink(fd.word.body.root), Math.max(18, r * 0.5));
}

const thin = (a, n) => (a.length <= n ? a : a.filter((_, i) => i % Math.ceil(a.length / n) === 0));

function edgeHand(ctx, poly, fd, width, seed) {
  const nm = normals(poly);
  ctx.save(); ctx.lineWidth = width;
  pen(ctx, poly, { closed: true, seed });
  if (fd.phase) {
    let pts = poly.map(([x, y], i) => [x + nm[i][0] * 4, y + nm[i][1] * 4]);
    if (fd.phase === 'fluc') pts = pts.map(([x, y], i) => { const a = 2.6 * Math.sin((i / poly.length) * Math.PI * 2 * 12); return [x + nm[i][0] * a, y + nm[i][1] * a]; });
    ctx.lineWidth = 1.3;
    if (fd.phase === 'iter') ctx.setLineDash([7, 6]);
    else if (fd.phase === 'intm') ctx.setLineDash([18, 6, 4, 6, 10, 6]);
    else if (fd.phase === 'freq') { ctx.setLineDash([0.1, 4.5]); ctx.lineWidth = 2.4; }
    if (fd.phase !== 'punc') pen(ctx, pts, { closed: true, amp: 0.4, seed: seed + 'ph' });
    ctx.setLineDash([]);
    if (fd.phase === 'punc') { ctx.lineWidth = 1.3; for (let i = 0; i < poly.length; i += 14) pen(ctx, [[poly[i][0] + nm[i][0] * 3, poly[i][1] + nm[i][1] * 3], [poly[i][0] + nm[i][0] * 10, poly[i][1] + nm[i][1] * 10]], { amp: 0.2 }); }
  }
  ctx.restore();
}

function numeral(ctx, fd, box, ink) {
  const r = box.base, cells = fd.numeral.cells, R = r * 0.92, hw = box.hw - (r - R);
  const outline = [];
  if (cells.length === 1) outline.push(...ring(R, 0, 0, 44));
  else {
    for (let a = -90; a <= 90; a += 10) outline.push([hw - R + R * Math.cos((a * Math.PI) / 180), R * Math.sin((a * Math.PI) / 180)]);
    for (let a = 90; a <= 270; a += 10) outline.push([-hw + R + R * Math.cos((a * Math.PI) / 180), R * Math.sin((a * Math.PI) / 180)]);
  }
  const col = ink('yel');
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.6;
  pen(ctx, outline, { closed: true, seed: fd.id });
  const cx = (i) => (cells.length === 1 ? 0 : -hw + R + i * 1.9 * r);
  ctx.lineWidth = 1.1;
  for (let i = 1; i < cells.length; i++) { const x = (cx(i - 1) + cx(i)) / 2; pen(ctx, [[x, -R * 0.8], [x, R * 0.8]]); }
  cells.forEach((c, i) => {
    const metrics = numeralCellMetrics(c, r, 1.4, 0.11, 0.3);
    const { scale: k, radius: pr } = metrics;
    drawNumeralDivider(ctx, c.divider, cx(i), metrics, col);
    for (const p of c.points) dot(ctx, cx(i) + p.x * k, p.y * k, pr);
  });
  modMark(ctx, fd.mod, box.hw * 0.45, -box.hh - 7, col);
}

// Малое слово (отношение на связке, союз на черте, возглас): силуэт и один знак тона
export function miniHand(ctx, w, r, theme) {
  const ink = inkOf(theme), col = ink(w.body.root);
  const poly = silhouette(w.sil, r);
  ctx.save(); ctx.fillStyle = HAND_PAPER; ctx.beginPath(); poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 1.3; pen(ctx, poly, { closed: true, amp: 0.4 });
  toneMark(ctx, w.body.root, { step: w.body.step, len: r * 0.6, strokes: 1, color: col, width: 1.3 });
  for (const l of w.layers) if (l.kind === 'acc') { const a = ACC_AT[w.sil] || ACC_AT.cir; ctx.strokeStyle = ink(l.root); ctx.lineWidth = 1; pen(ctx, ring(a[2] * r * 0.7, a[0] * r, a[1] * r, 12), { closed: true, amp: 0.2 }); }
  ctx.restore();
}

// ── лист пером: связки, рамки, швы, операторы ──
export function handLink(ctx, e, l, theme) {
  const ink = inkOf(theme), col = ink(null);
  ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
  const at = (s, o = 0) => [e.x1 + e.ux * s - e.uy * o, e.y1 + e.uy * s + e.ux * o];
  const type = l.role === 'alt' ? 'pulse' : l.type || 'stretch';
  if (type === 'embrace') { ctx.restore(); return embraceHand(ctx, l, col); }
  if (type === 'pulse') { ctx.setLineDash([6, 4]); pen(ctx, [at(0, -2), at(e.len, -2)], { amp: 0.3 }); ctx.setLineDash([2, 8]); pen(ctx, [at(0, 2), at(e.len, 2)], { amp: 0.3 }); }
  else if (type === 'bridge') { for (let s = 0; s <= e.len; s += 8) dot(ctx, ...at(s), 1.5); }
  else if (type === 'spiral') { const pts = []; for (let s = 0; s <= e.len; s += 1.5) pts.push(at(s, 5 * Math.sin((s / 10) * Math.PI * 2))); pen(ctx, pts, { amp: 0.2 }); }
  else if (l.val === 'prl') { for (const o of [-4, 4]) pen(ctx, [at(0, o), at(e.len, o * 0.6)], { amp: 0.3 }); }
  else if (l.val === 'cpl') { pen(ctx, [at(0, -3), at(e.len, -2)], { amp: 0.3 }); ctx.setLineDash([5, 3]); pen(ctx, [at(0, 3), at(e.len, 2)], { amp: 0.3 }); }
  else if (l.twoWay) { const m = e.len / 2; pen(ctx, [at(0, -6), at(m, -1.5), at(e.len, -6)], { amp: 0.3 }); pen(ctx, [at(0, 6), at(m, 1.5), at(e.len, 6)], { amp: 0.3 }); }
  else {
    // растяжка — длинный клин от главного к зависимому; в пассиве — обратно
    const [w1, w2] = l.reverse ? [1.5, 6] : [6, 1.5];
    pen(ctx, [at(0, -w1), at(e.len, -w2)], { amp: 0.35 }); pen(ctx, [at(0, w1), at(e.len, w2)], { amp: 0.35 });
    pen(ctx, [at(0, -w1), at(0, w1)], { amp: 0.2 });
    if (l.val === 'imi') { ctx.setLineDash([1, 4]); pen(ctx, [at(0, 11), at(e.len, 11)], { amp: 0.2 }); }
    if (l.val === 'rsp') { const m = e.len / 2; pen(ctx, [at(m + 6, 10), at(m - 4, 0), at(m + 6, -10)], { amp: 0.15 }); }
  }
  ctx.restore();
}

export function handFrame(ctx, f, theme) {
  const { x0, y0, x1, y1 } = f, col = inkOf(theme)(null);
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = f.register === 'say' ? 2 : 1.3;
  const reg = f.register;
  if (reg === 'aside') {
    const cy = (y0 + y1) / 2, h = (y1 - y0) / 2, arc = (cx, a0) => Array.from({ length: 17 }, (_, i) => { const a = a0 + (i / 16) * Math.PI; return [cx + 10 * Math.cos(a), cy + h * Math.sin(a)]; });
    pen(ctx, arc(x0 + 10, Math.PI / 2)); pen(ctx, arc(x1 - 10, -Math.PI / 2));
  } else {
    // картуш — углы скруглены от руки
    const k = 8, pts = [[x0 + k, y0], [x1 - k, y0], [x1, y0 + k], [x1, y1 - k], [x1 - k, y1], [x0 + k, y1], [x0, y1 - k], [x0, y0 + k]];
    if (reg === 'eg') ctx.setLineDash([6, 5]);
    if (reg === 'think') {
      const w = x1 - x0, h = y1 - y0, per = 2 * (w + h), pts2 = [];
      for (let s = 0; s < per; s += 3) {
        let x, y, nx, ny, q = s;
        if (q < w) { x = x0 + q; y = y0; nx = 0; ny = -1; } else if ((q -= w) < h) { x = x1; y = y0 + q; nx = 1; ny = 0; } else if ((q -= h) < w) { x = x1 - q; y = y1; nx = 0; ny = 1; } else { q -= w; x = x0; y = y1 - q; nx = -1; ny = 0; }
        const a = 3 * Math.sin((s / 16) * Math.PI * 2); pts2.push([x + nx * a, y + ny * a]);
      }
      pen(ctx, pts2, { closed: true, amp: 0.3 });
    } else pen(ctx, pts, { closed: true, amp: 0.6 });
    if (reg === 'say' && f.tailTo) {
      const T = f.tailTo, up = T.y < y0 - 10, ey = up ? y0 : y1, dy = up ? -1 : 1, sx = T.x < (x0 + x1) / 2 ? -1 : 1;
      const cx = Math.max(x0 + 22, Math.min(x1 - 22, T.x));
      ctx.setLineDash([]); pen(ctx, [[cx - 8, ey], [cx + sx * 18, ey + dy * 18], [cx + 8, ey]]);
    }
  }
  ctx.restore();
}

export function handSeam(ctx, sm, theme) {
  const col = inkOf(theme)(null);
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 1.4;
  if (sm.kind === 'bar') {
    const dx = sm.x1 - sm.x0, dy = sm.y1 - sm.y0, d = Math.hypot(dx, dy) || 1, nx = (-dy / d) * 2.5, ny = (dx / d) * 2.5;
    pen(ctx, [[sm.x0 + nx, sm.y0 + ny], [sm.x1 + nx, sm.y1 + ny]]); pen(ctx, [[sm.x0 - nx, sm.y0 - ny], [sm.x1 - nx, sm.y1 - ny]]);
  } else pen(ctx, [[sm.x0, sm.y0], [sm.x1, sm.y1]]);
  ctx.restore();
}

// Оператор пером: светлота — частота штриховки (пусто — белое, сплошь зачернено — чёрное)
export function handOperator(ctx, op, poly, theme) {
  const col = inkOf(theme)(null), L = op.tone.L;
  ctx.save(); ctx.translate(op.x, op.y); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.4;
  pen(ctx, poly, { closed: true, amp: 0.4 });
  if (op.illoc === 'ver') pen(ctx, poly.map(([x, y]) => [x * 0.66, y * 0.66]), { closed: true, amp: 0.3 });
  ctx.save(); ctx.beginPath(); poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
  if (L < 0.12) { ctx.fill(); }
  else if (L < 0.95) {
    const s = 3 + (L - 0.12) * 9;
    ctx.lineWidth = 1;
    for (let o = -op.r; o <= op.r; o += s) { pen(ctx, [[o, -op.r], [o + op.r * 0.3, op.r]], { amp: 0.3 }); if (L < 0.66) pen(ctx, [[-op.r, o], [op.r, o + op.r * 0.3]], { amp: 0.3 }); }
  }
  ctx.restore(); ctx.restore();
}

// Лигатурная дуга касания на ленте: общий участник — дугой над строкой к уже написанному полю
export function contactArc(ctx, e, color, handTheme) {
  const mx = (e.x1 + e.x2) / 2, my = (e.y1 + e.y2) / 2, d = Math.hypot(e.x2 - e.x1, e.y2 - e.y1);
  let nx = -e.uy, ny = e.ux;
  if (ny > 0 || (Math.abs(ny) < 1e-6 && nx > 0)) { nx = -nx; ny = -ny; }
  const h = Math.min(60, 18 + d * 0.18), cx = mx + nx * h, cy = my + ny * h;
  const pts = [];
  for (let t = 0; t <= 1.0001; t += 0.05) { const u = 1 - t; pts.push([u * u * e.x1 + 2 * u * t * cx + t * t * e.x2, u * u * e.y1 + 2 * u * t * cy + t * t * e.y2]); }
  ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 1.6; ctx.setLineDash([]);
  if (handTheme) pen(ctx, pts, { amp: 0.4 });
  else { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }
  dot(ctx, e.x1, e.y1, 2.6); dot(ctx, e.x2, e.y2, 2.6);
  ctx.restore();
}

function embraceHand(ctx, l, col) {
  const R = (l.r1 || 40) * 0.95 + 9, th = Math.atan2(l.y2 - l.y1, l.x2 - l.x1);
  const d = Math.hypot(l.x2 - l.x1, l.y2 - l.y1), ux = (l.x2 - l.x1) / d, uy = (l.y2 - l.y1) / d;
  const e2 = l.e2 !== undefined ? l.e2 : (l.r2 || 20) * 0.8;
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
  pen(ctx, [[l.x2 - ux * e2, l.y2 - uy * e2], [l.x1 + Math.cos(th) * R, l.y1 + Math.sin(th) * R]], { amp: 0.3 });
  for (const dir of [1, -1]) { const pts = []; for (let k = 0; k <= 30; k++) { const a = th + dir * (k / 30) * Math.PI * 0.8; pts.push([l.x1 + Math.cos(a) * R, l.y1 + Math.sin(a) * R]); } pen(ctx, pts, { amp: 0.3 }); }
  ctx.restore();
}

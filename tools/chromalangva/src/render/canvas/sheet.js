// Лист (§5): рамки вложений, швы, связки, поля (спрайтами из кэша), отношения на связках,
// операторы над ядрами, возгласы. Подвижные поля перерисовываются каждый кадр,
// неподвижные берутся из кэша.
import { drawField, spriteSize, animated, palette, sheetLch, miniWord, withL } from './field.js';
import { silhouette } from './shapes.js';
import { INK, operatorEngraved } from './engrave.js';
import { isHand, HAND_PAPER, inkOf, handLink, handFrame, handSeam, handOperator, contactArc } from './hand.js';
import { bodyLch, layerLch, ROOT_IDS as ROOTS_T } from '../../data/phonology.js';
import { DIALECTS } from '../../core/dialects.js';
import { ROLE_GLOSS } from '../../core/gloss.js';

const withC = ([L, C, h], k) => [L, C * k, h];

export function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// Кэш спрайтов полей: ключ — всё, что видно у поля, плюс масштаб и глаз
export function spriteCache() { return new Map(); }
function spriteKey(fd, box, s, eye, theme) {
  return JSON.stringify([fd.id, fd.word && fd.word.id, fd.body, fd.layers, (fd.fused || []).map((p) => p.body), fd.seams, fd.row, fd.mod, fd.aspect, fd.phase, fd.num, fd.sep, fd.sim, fd.def, fd.person, fd.evid, fd.spec, fd.ess, fd.ext, fd.negHalo, fd.tense, fd.numeral && fd.numeral.value, fd.measure, fd.dir, fd.aff, fd.ctx, fd.fml, fd.cpt, (fd.fused || []).map((p) => [p.measure, p.dir]), fd.carrier, fd.swatch, fd.gap, fd.unknown, box.r, s, eye, theme]);
}
function sprite(cache, fd, box, s, opt, fr = {}) {
  const anim = animated(fd) && !opt.still && opt.theme !== 'engraving' && !isHand(opt.theme);
  const key = spriteKey(fd, box, s, opt.eye, opt.theme) + (fr.dia || '') + (fr.reg || '');
  if (!anim && cache && cache.has(key)) return cache.get(key);
  const { w, h } = spriteSize(fd, box);
  const c = makeCanvas(Math.ceil(w * s), Math.ceil(h * s));
  const g = c.getContext('2d');
  g.setTransform(s, 0, 0, s, (w * s) / 2, (h * s) / 2);
  drawField(g, fd, box, opt);
  const out = { canvas: c, w, h };
  if (!anim && cache) cache.set(key, out);
  return out;
}

// Вписать лист в холст: масштаб и сдвиг
export function fit(L, W, H, margin = 24) {
  const bw = L.bbox.x1 - L.bbox.x0, bh = L.bbox.y1 - L.bbox.y0;
  const k = Math.min((W - 2 * margin) / bw, (H - 2 * margin) / bh, 2);
  return { k, ox: W / 2 - k * (L.bbox.x0 + bw / 2), oy: H / 2 - k * (L.bbox.y0 + bh / 2) };
}

export function drawSheet(ctx, R, L, opt = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  const eng = opt.theme === 'engraving';
  const hand = isHand(opt.theme);
  const fr = R.frame || {};
  const dia = DIALECTS[fr.dia] ? fr.dia : null;
  const hex0 = palette(opt.eye, dia);
  const linkK = dia ? DIALECTS[dia].link : 1;
  const sci = fr.reg === 'sci';
  // в гравюре всё, что не поле, — тушью
  const hex = eng ? (lch) => (lch[0] > 0.9 ? '#fbf7ee' : INK) : hex0;
  const o = { ...opt, hex: hex0, dia, silStyle: dia ? DIALECTS[dia].sil : null, poetic: fr.reg === 'poetic' && !eng };
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const view = opt.view || fit(L, W, H);
  const dpr = opt.dpr || 1;
  const s = view.k * dpr;
  const sheet = sheetLch(opt.theme);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = hex(sheet); ctx.fillRect(0, 0, W, H);
  ctx.setTransform(s, 0, 0, s, view.ox * dpr, view.oy * dpr);
  const byId = new Map(R.fields.map((f) => [f.id, f]));
  const t = opt.still || eng ? 0 : opt.t || 0;

  // рамки вложений: от внешних к внутренним
  const depth = (f) => { let d = 0, p = f.parent; const m = new Map(L.frames.map((x) => [x.id, x])); while (p) { d++; p = m.get(p) && m.get(p).parent; } return d; };
  [...L.frames].sort((a, b) => depth(a) - depth(b)).forEach((f) => (hand ? handFrame(ctx, f, opt.theme) : frame(ctx, f, eng ? () => '#fbf7ee' : hex, sheet, depth(f), eng)));

  // швы
  for (const sm of L.seams) {
    if (hand) { handSeam(ctx, sm, opt.theme); continue; }
    ctx.strokeStyle = eng ? INK : hex([0.78, 0, 0]); ctx.lineWidth = eng ? 1.4 : 2;
    if (sm.kind === 'bar') {
      // черта ‖ между высказываниями на ленте
      const dx = sm.x1 - sm.x0, dy = sm.y1 - sm.y0, d = Math.hypot(dx, dy) || 1, nx = (-dy / d) * 2.5, ny = (dx / d) * 2.5;
      for (const k of [1, -1]) { ctx.beginPath(); ctx.moveTo(sm.x0 + k * nx, sm.y0 + k * ny); ctx.lineTo(sm.x1 + k * nx, sm.y1 + k * ny); ctx.stroke(); }
      continue;
    }
    ctx.beginPath(); ctx.moveTo(sm.x0, sm.y0); ctx.lineTo(sm.x1, sm.y1); ctx.stroke();
  }

  // связки — под полями
  const groups = new Map();
  for (const l of L.links) {
    const k = l.from + ':' + l.role;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(l);
  }
  const rels = [];
  for (const ls of groups.values()) {
    const plain = ls.filter((l) => (l.type || 'stretch') === 'stretch' && !l.twoWay && !l.val && l.role !== 'alt' && !(byId.get(l.to) || {}).focus);
    const lh = eng ? () => INK : hex0;
    const lineCol = hand ? inkOf(opt.theme)(null) : eng ? INK : hex0([0.8, 0, 0]);
    if (sci) { for (const l of ls) if (l.type !== 'contact') seamLink(ctx, l, lineCol, rels); else if (l.arc) contactArc(ctx, ends(l), lineCol, hand); continue; }
    ctx.save(); LINK_K = linkK;
    // на ленте однородные зависимые в строке стоят друг за другом — ветвление там не нужно
    const collinear = L.ribbon && plain.length > 1 && plain.every((l) => Math.abs(ends(l).ux) > 0.9) || L.ribbon && plain.length > 1 && plain.every((l) => Math.abs(ends(l).uy) > 0.9 && plain.every((m) => Math.abs(m.x2 - l.x2) < 1));
    const branched = plain.length > 1 && !collinear && !hand;
    if (branched) branch(ctx, plain, byId, lh, rels);
    for (const l of ls) {
      if (l.type === 'contact') { if (l.arc) contactArc(ctx, ends(l), lineCol, hand); else if (!l.touching) contactBridge(ctx, l, lineCol); continue; }
      if (hand) { handLink(ctx, ends(l), l, opt.theme); if (l.relWord) { const e = ends(l); rels.push({ x: (e.x1 + e.x2) / 2, y: (e.y1 + e.y2) / 2, word: l.relWord }); } continue; }
      if (!branched || !plain.includes(l)) link(ctx, l, byId, lh, t, rels, eng);
    }
    ctx.restore(); LINK_K = 1;
  }

  // поля; фокус — последним, поверх головы, с зазором листа по контуру
  const order = [...R.fields.filter((f) => !f.focus), ...R.fields.filter((f) => f.focus)];
  for (const f of order) {
    const p = L.fields[f.id];
    if (!p) continue;
    if (f.focus && f.word) {
      ctx.save(); ctx.translate(p.x, p.y);
      ctx.fillStyle = hand ? HAND_PAPER : eng ? '#f4efe2' : hex0(sheet);
      ctx.beginPath(); silhouette(f.word.sil, p.r * 1.12, null, f.ess === 'rpv').forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    const sp = sprite(opt.cache, f, p, s, o, fr);
    ctx.drawImage(sp.canvas, p.x - sp.w / 2, p.y - sp.h / 2, sp.w, sp.h);
  }
  // отношения на связках и швах, возгласы
  for (const r of rels) { ctx.save(); ctx.translate(r.x, r.y); miniWord(ctx, r.word, 12, hex0, opt.theme); ctx.restore(); }
  for (const sm of L.seams) if (sm.connector) { ctx.save(); if (sm.cx != null) ctx.translate(sm.cx, sm.cy); else ctx.translate(sm.x0 + 44, sm.y0); miniWord(ctx, sm.connector, 16, hex0, opt.theme); ctx.restore(); }
  for (const e of L.exprs) { ctx.save(); ctx.translate(e.x, e.y); miniWord(ctx, e.word, e.r, hex0, opt.theme); ctx.restore(); }
  // операторы
  for (const op of L.ops) {
    if (hand) handOperator(ctx, op, silhouette(OP_SIL[op.illoc] || 'cir', op.r), opt.theme); else operator(ctx, op, hex0, eng);
    if (op.sanction) sanctionRing(ctx, op, hand ? inkOf(opt.theme)(null) : eng ? INK : hex0([0.86, 0, 0]), hand);
  }
  ctx.restore();
  // камертон в гравюре не нужен: тон там — штриховка
  if (fr.tune && !eng && !hand && !opt.noFork) tuningFork(ctx, W, H, dpr, hex0, eng);
  return { ms: typeof performance !== 'undefined' ? performance.now() - t0 : 0, view };
}

// ── связки (§5.2) ──
function ends(l) {
  const dx = l.x2 - l.x1, dy = l.y2 - l.y1, d = Math.hypot(dx, dy) || 1;
  const ux = dx / d, uy = dy / d;
  // концы заходят под контур на 2 px: поле ложится поверх связки без щели
  const a = l.e1 !== undefined ? Math.max(0, l.e1 - 2) : l.r1 * 0.8, b = l.e2 !== undefined ? Math.max(0, l.e2 - 2) : l.r2 * 0.8;
  return { x1: l.x1 + ux * a, y1: l.y1 + uy * a, x2: l.x2 - ux * b, y2: l.y2 - uy * b, ux, uy, len: d - a - b };
}
const colorOf = (f, hex) => hex(f && f.body ? f.body : f && f.lch ? f.lch : [0.7, 0, 0]);

let LINK_K = 1;
function taper(ctx, x1, y1, x2, y2, w1, w2, fill) {
  w1 *= LINK_K; w2 *= LINK_K;
  const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2); ctx.lineTo(x2 + nx * w2 / 2, y2 + ny * w2 / 2);
  ctx.lineTo(x2 - nx * w2 / 2, y2 - ny * w2 / 2); ctx.lineTo(x1 - nx * w1 / 2, y1 - ny * w1 / 2);
  ctx.closePath(); ctx.fill();
}

function link(ctx, l, byId, hex, t, rels, eng) {
  const e = ends(l);
  const A = byId.get(l.from), B = byId.get(l.to);
  const type = l.role === 'alt' ? 'pulse' : l.type || 'stretch';
  if (type === 'pulse') {
    // альтернатива: чередующиеся полосы двух цветов, бегут
    const seg = 9, n = Math.max(2, Math.floor(e.len / seg)), off = (t * 18) % (2 * seg);
    for (let i = -1; i <= n; i++) {
      const s0 = Math.max(0, i * seg + off - seg), s1 = Math.min(e.len, s0 + seg);
      if (s1 <= s0) continue;
      ctx.strokeStyle = (i + 4) % 2 ? colorOf(A, hex) : eng ? '#d8d2c0' : colorOf(B, hex); ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(e.x1 + e.ux * s0, e.y1 + e.uy * s0); ctx.lineTo(e.x1 + e.ux * s1, e.y1 + e.uy * s1); ctx.stroke();
    }
    return;
  }
  if (type === 'bridge') {
    ctx.fillStyle = hex([0.8, 0, 0]);
    for (let s = 0; s <= e.len; s += 9) { ctx.beginPath(); ctx.arc(e.x1 + e.ux * s, e.y1 + e.uy * s, 2.2, 0, Math.PI * 2); ctx.fill(); }
  } else if (type === 'spiral') {
    ctx.strokeStyle = colorOf(A, hex); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(e.x1, e.y1); ctx.lineTo(e.x2, e.y2); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let s = 0; s <= e.len; s += 1.5) {
      const a = 6 * Math.sin((s / 11) * Math.PI * 2);
      const x = e.x1 + e.ux * s - e.uy * a, y = e.y1 + e.uy * s + e.ux * a;
      if (s) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.stroke();
  } else if (type === 'embrace') {
    // владение (2.7, §5.11): от владельца две дуги охватывают собственность с двух сторон
    embrace(ctx, l, () => colorOf(B, hex));
  } else if (l.val) {
    // валентность (2.7, §3.12): рисунок связки агенса
    const g = ctx.createLinearGradient(e.x1, e.y1, e.x2, e.y2);
    g.addColorStop(0, colorOf(A, hex)); g.addColorStop(1, colorOf(B, hex));
    const nx = -e.uy, ny = e.ux;
    if (l.val === 'prl') for (const o of [-7, 7]) taper(ctx, e.x1 + nx * o, e.y1 + ny * o, e.x2 + nx * o, e.y2 + ny * o, 8, 3, g);
    else if (l.val === 'cpl') {
      taper(ctx, e.x1 + nx * 4.5, e.y1 + ny * 4.5, e.x2 + nx * 4.5, e.y2 + ny * 4.5, 9, 3, colorOf(A, hex));
      taper(ctx, e.x1 - nx * 4.5, e.y1 - ny * 4.5, e.x2 - nx * 4.5, e.y2 - ny * 4.5, 9, 3, eng ? '#a29b8a' : hex(withL(A.body || [0.6, 0, 0], 0.9)));
    } else {
      taper(ctx, e.x1, e.y1, e.x2, e.y2, 14, 4, g);
      ctx.save(); ctx.strokeStyle = colorOf(A, hex); ctx.lineWidth = 3; ctx.lineCap = 'round';
      if (l.val === 'imi') { ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.moveTo(e.x1 + nx * 12, e.y1 + ny * 12); ctx.lineTo(e.x2 + nx * 12, e.y2 + ny * 12); ctx.stroke(); }
      else { const m = e.len / 2, cx = e.x1 + e.ux * m, cy = e.y1 + e.uy * m; ctx.beginPath(); ctx.moveTo(cx + e.ux * 6 + nx * 12, cy + e.uy * 6 + ny * 12); ctx.lineTo(cx - e.ux * 4, cy - e.uy * 4); ctx.lineTo(cx + e.ux * 6 - nx * 12, cy + e.uy * 6 - ny * 12); ctx.stroke(); }
      ctx.restore();
    }
  } else if (l.twoWay) {
    // взаимность: хрома сгущена к обоим концам и проседает посередине
    const mx = (e.x1 + e.x2) / 2, my = (e.y1 + e.y2) / 2;
    const g = ctx.createLinearGradient(e.x1, e.y1, e.x2, e.y2);
    g.addColorStop(0, colorOf(A, hex)); g.addColorStop(0.5, hex(withC(A.body || [0.6, 0, 0], 0.2))); g.addColorStop(1, colorOf(B, hex));
    taper(ctx, e.x1, e.y1, mx, my, 13, 4, g); taper(ctx, mx, my, e.x2, e.y2, 4, 13, g);
  } else {
    // растяжка: хрома сбегает от главного к зависимому; в пассиве — обратно
    const g = ctx.createLinearGradient(e.x1, e.y1, e.x2, e.y2);
    g.addColorStop(0, colorOf(A, hex)); g.addColorStop(1, B && (B.body || B.lch) ? colorOf(B, hex) : hex([0.75, 0, 0]));
    if (l.reverse) taper(ctx, e.x1, e.y1, e.x2, e.y2, 4, 14, g);
    else taper(ctx, e.x1, e.y1, e.x2, e.y2, 14, 4, g);
  }
  if (l.relWord) rels.push({ x: (e.x1 + e.x2) / 2, y: (e.y1 + e.y2) / 2, word: l.relWord });
}

// Охват владения: из точки контура владельца — к кольцу вокруг собственности и по нему на две стороны
export function embrace(ctx, l, colourOf) {
  const R = (l.r1 || 40) * 0.95 + 9, th = Math.atan2(l.y2 - l.y1, l.x2 - l.x1);
  const sx = l.x1 + Math.cos(th) * R, sy = l.y1 + Math.sin(th) * R;
  const d = Math.hypot(l.x2 - l.x1, l.y2 - l.y1), ux = (l.x2 - l.x1) / d, uy = (l.y2 - l.y1) / d;
  const bx = l.x2 - ux * (l.e2 !== undefined ? l.e2 : (l.r2 || 20) * 0.8), by = l.y2 - uy * (l.e2 !== undefined ? l.e2 : (l.r2 || 20) * 0.8);
  ctx.save(); ctx.strokeStyle = colourOf(); ctx.lineCap = 'round';
  const arc = (dir) => { const pts = []; for (let k = 0; k <= 30; k++) { const a = th + dir * (k / 30) * (Math.PI * 0.8); pts.push([l.x1 + Math.cos(a) * R, l.y1 + Math.sin(a) * R]); } return pts; };
  const stroke = (pts, w0, w1) => { for (let i = 0; i < pts.length - 1; i++) { ctx.lineWidth = w0 + (w1 - w0) * (i / (pts.length - 1)); ctx.beginPath(); ctx.moveTo(...pts[i]); ctx.lineTo(...pts[i + 1]); ctx.stroke(); } };
  stroke([[bx, by], [sx, sy]], 6, 5);
  stroke(arc(1), 5, 1.5); stroke(arc(-1), 5, 1.5);
  ctx.restore();
}

// Касание не удалось уложить вплотную — короткий пунктир «стыка»
function contactBridge(ctx, l, color) {
  const e = ends(l);
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.setLineDash([2, 3]);
  ctx.beginPath(); ctx.moveTo(e.x1, e.y1); ctx.lineTo(e.x2, e.y2); ctx.stroke(); ctx.restore();
}

// Научный регистр: связка — шов с меткой роли
function seamLink(ctx, l, color, rels) {
  const e = ends(l);
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(e.x1, e.y1); ctx.lineTo(e.x2, e.y2); ctx.stroke();
  const mx = (e.x1 + e.x2) / 2, my = (e.y1 + e.y2) / 2;
  const label = ROLE_GLOSS[l.role] || (l.role === 'alt' ? 'ИЛИ' : '');
  ctx.font = '10px "PT Sans", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(label).width + 6;
  ctx.fillStyle = color; ctx.fillRect(mx - w / 2, my - 7, w, 14);
  ctx.fillStyle = '#15171e'; ctx.fillText(label, mx, my);
  ctx.restore();
  if (l.relWord) rels.push({ x: mx, y: my + 16, word: l.relWord });
}

// Ветвление: несколько зависимых одной роли — общий ствол и ветви
function branch(ctx, ls, byId, hex, rels) {
  const A = byId.get(ls[0].from);
  const es = ls.map(ends);
  let ux = 0, uy = 0;
  es.forEach((e) => { ux += e.ux; uy += e.uy; });
  const d = Math.hypot(ux, uy) || 1; ux /= d; uy /= d;
  const r0 = ls[0].e1 !== undefined ? Math.max(0, ls[0].e1 - 4) : ls[0].r1 * 0.8, minLen = Math.min(...es.map((e) => e.len));
  const sx = ls[0].x1 + ux * r0, sy = ls[0].y1 + uy * r0;
  const bx = sx + ux * minLen * 0.4, by = sy + uy * minLen * 0.4;
  const reverse = ls[0].reverse;
  taper(ctx, sx, sy, bx, by, reverse ? 6 : 15, reverse ? 8 : 10, colorOf(A, hex));
  ls.forEach((l, i) => {
    const B = byId.get(l.to), e = es[i];
    const g = ctx.createLinearGradient(bx, by, e.x2, e.y2);
    g.addColorStop(0, colorOf(A, hex)); g.addColorStop(1, B && (B.body || B.lch) ? colorOf(B, hex) : hex([0.75, 0, 0]));
    taper(ctx, bx, by, e.x2, e.y2, reverse ? 8 : 10, reverse ? 14 : 3.5, g);
    if (l.relWord) rels.push({ x: (bx + e.x2) / 2, y: (by + e.y2) / 2, word: l.relWord });
  });
}

// ── рамки вложений и регистры (§5.5) ──
function frame(ctx, f, hex, sheet, depth, eng) {
  const { x0, y0, x1, y1 } = f;
  ctx.save();
  ctx.fillStyle = hex([sheet[0] + 0.035 * (depth + 1), sheet[1], sheet[2]]);
  rr(ctx, x0, y0, x1 - x0, y1 - y0, 10); ctx.fill();
  ctx.strokeStyle = eng ? INK : hex([0.74, 0, 0]); ctx.lineWidth = eng ? 1.1 : 1.5;
  const reg = f.register;
  if (reg === 'eg') { ctx.setLineDash([6, 5]); rr(ctx, x0, y0, x1 - x0, y1 - y0, 10); ctx.stroke(); }
  else if (reg === 'think') {
    ctx.beginPath();
    const per = 2 * (x1 - x0 + y1 - y0);
    for (let s = 0; s <= per; s += 2) {
      const [x, y, nx, ny] = rectPoint(f, s);
      const a = 3 * Math.sin((s / 16) * Math.PI * 2);
      if (s) ctx.lineTo(x + nx * a, y + ny * a); else ctx.moveTo(x + nx * a, y + ny * a);
    }
    ctx.closePath(); ctx.stroke();
  } else if (reg === 'aside') {
    ctx.lineWidth = 1.8;
    const cy = (y0 + y1) / 2, h = (y1 - y0) / 2;
    ctx.beginPath(); ctx.ellipse(x0 + 10, cy, 10, h, 0, Math.PI / 2, (3 * Math.PI) / 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x1 - 10, cy, 10, h, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  } else {
    if (reg === 'say') ctx.lineWidth = 2;
    rr(ctx, x0, y0, x1 - x0, y1 - y0, 10); ctx.stroke();
    if (reg === 'say' && f.tailTo) {
      // хвостик реплики — к говорящему
      // хвостик выходит с той стороны рамки, где говорящий
      const T = f.tailTo;
      // нижний (или верхний, если говорящий выше) край — у ближнего к говорящему угла, с наклоном к нему
      const up = T.y < y0 - 10;
      const ey = up ? y0 : y1, dy = up ? -1 : 1, sx = T.x < (x0 + x1) / 2 ? -1 : 1;
      const cx = Math.max(x0 + 22, Math.min(x1 - 22, T.x));
      const a = [cx - 8, ey], b = [cx + 8, ey], tip = [cx + sx * 18, ey + dy * 18];
      ctx.fillStyle = hex([sheet[0] + 0.035 * (depth + 1), sheet[1], sheet[2]]);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(tip[0], tip[1]); ctx.lineTo(b[0], b[1]); ctx.fill();
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(tip[0], tip[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
  }
  ctx.restore();
}
function rectPoint(f, s) {
  const w = f.x1 - f.x0, h = f.y1 - f.y0;
  if (s < w) return [f.x0 + s, f.y0, 0, -1];
  s -= w; if (s < h) return [f.x1, f.y0 + s, 1, 0];
  s -= h; if (s < w) return [f.x1 - s, f.y1, 0, 1];
  s -= w; return [f.x0, f.y1 - Math.min(s, h), -1, 0];
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// ── операторы (§3.11, §5.4): светлота — достоверность, форма — речевой акт ──
const OP_SIL = { asr: 'cir', ver: 'cir', dir: 'ray', dec: 'rct', adm: 'ang' };
function operator(ctx, op, hex, eng) {
  const L = op.tone.L;
  const col = hex([L, 0, 0]);
  const poly = silhouette(OP_SIL[op.illoc] || 'cir', op.r);
  if (eng) { ctx.save(); ctx.translate(op.x, op.y); operatorEngraved(ctx, poly, L, op.illoc === 'ver'); ctx.restore(); ruler(ctx, op, hex, true); return; }
  ctx.save(); ctx.translate(op.x, op.y);
  ctx.beginPath(); poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
  if (op.illoc === 'ver') { ctx.lineWidth = 6; ctx.strokeStyle = col; ctx.stroke(); }
  else { ctx.fillStyle = col; ctx.fill(); }
  // тёмные ступени на тёмном листе — тонкая светлая обводка
  if (L < 0.42) { ctx.lineWidth = 1; ctx.strokeStyle = hex([0.55, 0, 0]); ctx.stroke(); }
  ctx.restore();
  ruler(ctx, op, hex, false);
}

// Санкция (2.6, §3.18) — обводка оператора. Основание: факт — сплошная, общепринятое — двойная,
// мнение — штриховая, недоказуемое — точечная. Назначение: утверждение — замкнута,
// опровержение — перечёркнута, презумпция и гипотеза — разомкнута, аксиома — жирная.
export const SANCTION_RING = {
  epi: { line: 'double' }, alg: { line: 'dash' }, ipu: { line: 'solid', open: true },
  rfu: { line: 'double', slash: true }, reb: { line: 'solid', slash: true },
  thr: { line: 'dash', open: true }, exv: { line: 'dot', open: true }, axm: { line: 'bold' },
};
function sanctionRing(ctx, op, col, hand) {
  const s = SANCTION_RING[op.sanction];
  if (!s) return;
  const R = op.r + 6, a0 = s.open ? -Math.PI / 2 + 0.55 : -Math.PI / 2, a1 = s.open ? (3 * Math.PI) / 2 - 0.55 : (3 * Math.PI) / 2;
  ctx.save(); ctx.strokeStyle = col; ctx.lineCap = 'round';
  ctx.lineWidth = s.line === 'bold' ? 4 : 1.5;
  ctx.setLineDash(s.line === 'dash' ? [6, 4] : s.line === 'dot' ? [0.1, 4] : []);
  if (s.line === 'dot') ctx.lineWidth = 2.4;
  const arc = (rr) => { ctx.beginPath(); ctx.arc(op.x, op.y, rr, a0, a1); ctx.stroke(); };
  arc(R); if (s.line === 'double') arc(R + 4);
  ctx.setLineDash([]);
  if (s.slash) { ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(op.x - R * 0.85, op.y + R * 0.85); ctx.lineTo(op.x + R * 0.85, op.y - R * 0.85); ctx.stroke(); }
  ctx.restore();
}

// Линейка под оператором (§1.5): девять ступеней светлоты, отметка на нужной
const GRADE_ORDER = ['W1', 'W2', 'W3', 'G2', 'G1', 'G3', 'B3', 'B2', 'B1'];
const GRADE_L = { W1: 0.98, W2: 0.91, W3: 0.84, G2: 0.72, G1: 0.6, G3: 0.48, B3: 0.36, B2: 0.2, B1: 0.07 };
function ruler(ctx, op, hex, eng) {
  const w = (op.r * 2 + 8) / 9, x0 = op.x - op.r - 4, y0 = op.y + op.r + 4;
  GRADE_ORDER.forEach((g, i) => {
    ctx.fillStyle = eng ? (GRADE_L[g] > 0.9 ? '#fbf7ee' : GRADE_L[g] < 0.12 ? INK : `rgba(26,20,16,${(1 - GRADE_L[g]).toFixed(2)})`) : hex([GRADE_L[g], 0, 0]);
    ctx.fillRect(x0 + i * w, y0, w, 4);
  });
  ctx.strokeStyle = eng ? INK : hex([0.6, 0, 0]); ctx.lineWidth = 0.6; ctx.strokeRect(x0, y0, w * 9, 4);
  const k = GRADE_ORDER.indexOf(op.tone.code);
  ctx.fillStyle = eng ? INK : hex([0.92, 0, 0]);
  ctx.beginPath(); ctx.moveTo(x0 + (k + 0.5) * w, y0 + 5); ctx.lineTo(x0 + (k + 0.5) * w - 3, y0 + 10); ctx.lineTo(x0 + (k + 0.5) * w + 3, y0 + 10); ctx.closePath(); ctx.fill();
}

// Камертон (§1.2; 2.4): у нижнего края листа — тела-прототипы восьми корней в трёх строках,
// слои восьми корней и девять ахроматических ступеней
export function tuningFork(ctx, W, H, dpr, hex, eng) {
  const s = 11 * dpr, gap = 3 * dpr, pad = 8 * dpr;
  const rows = [['abs', 0.8], ['neu', 0.62], ['con', 0.44]];
  const cols = ROOTS_T.length;
  const y0 = H - pad - 4 * (s + gap) - s;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = eng ? 'rgba(244,239,226,0.92)' : 'rgba(20,22,30,0.55)';
  ctx.fillRect(pad - gap, y0 - gap, (cols + 1) * (s + gap) + 9 * s * 0.7 + gap * 2, 4 * (s + gap) + gap);
  rows.forEach(([row], j) => ROOTS_T.forEach((id, i) => { ctx.fillStyle = hex(bodyLch(id, 1, row, 're')); ctx.fillRect(pad + i * (s + gap), y0 + j * (s + gap), s, s); }));
  ROOTS_T.forEach((id, i) => { ctx.fillStyle = hex(layerLch(id, 1)); ctx.fillRect(pad + i * (s + gap), y0 + 3 * (s + gap), s, s); });
  GRADE_ORDER.forEach((g, i) => { ctx.fillStyle = hex([GRADE_L[g], 0, 0]); ctx.fillRect(pad + (cols + 1) * (s + gap) + i * (s * 0.7), y0, s * 0.7, 4 * (s + gap) - gap); });
  ctx.restore();
}

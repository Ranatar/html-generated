// Отрисовка одного поля на Canvas 2D (§2): тело, распределение, фактура, слои, время,
// способ явления, кромка с видом и фазой, полнота, протяжённость; числа, образчик, носитель.
// Поле рисуется в собственный спрайт с началом координат в центре: пробоины, просветы
// и зазоры вырезаются из спрайта (destination-out), и сквозь них виден лист.
import { oklchToHex, oklchToOklab, oklabToOklch, simulateOklab } from '../../core/color.js';
import { layerLch, ROOT_IDS, SHEET_L } from '../../data/phonology.js';
import { lookup } from '../../core/lexicon.js';
import { cellLayout } from '../../core/numerals.js';
import { silhouette, blob, normals, inside, rng, voronoi, textureSeeds, roughen, grains, ACC_AT, ACC2_AT, ESS_FLIP } from './shapes.js';
import { drawFieldEngraved, miniEngraved } from './engrave.js';
import { drawFieldHand, miniHand, isHand, inkOf } from './hand.js';
import { fieldMarks, affMarks, affCentres } from './marks.js';
import { dialectLch } from '../../core/dialects.js';

// Палитра: глаз (норма или дихромат) применяется к каждому цвету
export function palette(eye, dia) {
  const memo = new Map();
  return (lch) => {
    const k = lch.join(',') + (eye || '');
    if (!memo.has(k)) {
      let c = dia ? dialectLch(lch, dia) : lch;
      if (eye) c = oklabToOklch(simulateOklab(oklchToOklab(lch), eye));
      memo.set(k, oklchToHex(c));
    }
    return memo.get(k);
  };
}
export const sheetLch = (theme) => (theme === 'engraving' ? [0.96, 0.012, 85] : isHand(theme) ? [0.978, 0.01, 90] : [SHEET_L, 0.012, 270]);
// Светлые темы: гравюра и скоропись (тушь, карандаши)
export const isLight = (theme) => theme === 'engraving' || isHand(theme);

const PAD = (r) => r * 0.5 + 12;
// Наклон полосы времени (2.4): прошедшее клонится назад (верх влево), будущее — вперёд
export const TENSE_TILT = { 1: 0, 2: (-22 * Math.PI) / 180, 3: (22 * Math.PI) / 180 };
const withC = ([L, C, h], k) => [L, C * k, h];
export const withL = ([L, C, h], d) => [Math.max(0.02, Math.min(0.99, L + d)), C, h];

function path(ctx, poly) {
  ctx.beginPath();
  poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}
const shift = (poly, dx, dy, k = 1) => poly.map(([x, y]) => [x * k + dx, y * k + dy]);

// Размер спрайта поля
export function spriteSize(fd, box) {
  const p = PAD(box.base || box.r);
  return { w: Math.ceil(2 * (box.hw + p)), h: Math.ceil(2 * (box.hh + p)) };
}

// Подвижно ли поле (кадры нужны только таким)
export const animated = (fd) => !!(fd && (fd.aspect === 'prog' || fd.phase === 'punc' || fd.phase === 'fluc'));

export function drawField(ctx, fd, box, opt = {}) {
  // протяжённость — вырезом из спрайта, во всех письменах (в гравюре её прежде не было)
  if (opt.theme === 'engraving' || isHand(opt.theme)) {
    if (opt.theme === 'engraving') drawFieldEngraved(ctx, fd, box); else drawFieldHand(ctx, fd, box, opt);
    if (fd.ext && fd.ext !== 'whole') extent(ctx, fd.ext, box, box.base || box.r, fd.id);
    if (opt.theme === 'engraving') fieldMarks(ctx, fd, box, 'ink', () => '#1a1410');
    else { const ink = inkOf(opt.theme); fieldMarks(ctx, fd, box, 'pen', (p) => ink(p.root)); }
    return;
  }
  const hex = opt.hex || palette(opt.eye, opt.dia);
  const r = box.base || box.r;
  ctx.save();
  if (fd.gap) {
    ctx.setLineDash([4, 4]); ctx.lineWidth = 1.6; ctx.strokeStyle = hex([0.66, 0, 0]);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.stroke();
  } else if (fd.swatch) {
    ctx.fillStyle = hex(fd.lch); ctx.fillRect(-14, -10, 28, 20);
    ctx.lineWidth = 2; ctx.strokeStyle = hex([0.97, 0, 0]); ctx.strokeRect(-14, -10, 28, 20);
  } else if (fd.carrier) {
    drawCarrier(ctx, fd, box, hex, opt);
  } else if (fd.unknown) {
    ctx.fillStyle = hex([0.5, 0, 0]); ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hex([0.85, 0, 0]); ctx.font = `${Math.round(r * 0.8)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, 2);
  } else if (fd.numeral) {
    drawNumeral(ctx, fd, box, hex, opt);
  } else {
    drawWord(ctx, fd, box, hex, opt);
  }
  ctx.restore();
}

function drawCarrier(ctx, fd, box, hex, opt) {
  const w = box.hw, h = box.hh;
  ctx.fillStyle = hex(fd.carrier.tab); ctx.fillRect(-w, -h, 8, 2 * h);
  ctx.lineWidth = 1.6; ctx.strokeStyle = hex([0.97, 0, 0]); ctx.strokeRect(-w, -h, 2 * w, 2 * h);
  ctx.fillStyle = hex([0.97, 0, 0]); ctx.font = '13px "PT Sans", "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(fd.carrier.text, 4, 1);
  void opt;
}

// ── слово ──
function drawWord(ctx, fd, box, hex, opt) {
  const r = box.base || box.r;
  const parts = [{ w: fd.word, body: fd.body, layers: fd.layers }, ...(fd.fused || []).map((p) => ({ w: p.word, body: p.body, layers: p.layers }))];
  const n = parts.length;
  const xs = parts.map((_, i) => (n === 1 ? 0 : -box.hw + r + i * 1.3 * r));
  const polys = parts.map((p, i) => shift(fd.spec === 'cte' ? blob(r, fd.id + ':' + i) : silhouette(p.w.sil, r, opt.silStyle, fd.ess === 'rpv'), xs[i], 0));
  const red = fd.word.body.root === 'red';
  const edgeColor = withL(fd.body, -0.14);
  const t = opt.still ? 0 : opt.t || 0;

  // 1. ореолы — снаружи, под телом
  const halos = [];
  for (const p of parts) for (const l of p.layers) if (l.kind === 'halo') halos.push(l.tone);
  if (fd.negHalo) halos.push('blk');
  for (const tone of halos) for (let pass = 0; pass < (tone === 'blk' ? 3 : 1); pass++) {
    ctx.save();
    ctx.shadowBlur = r * 0.42; ctx.shadowColor = tone === 'wht' ? hex([0.98, 0, 0]) : hex([0.02, 0, 0]);
    ctx.fillStyle = hex(fd.body);
    polys.forEach((poly) => { path(ctx, poly); ctx.fill(); });
    ctx.restore();
  }

  // 2. вид: туман (ipf) и эхо (hab) — снаружи
  if (red && fd.spec !== 'cte') {
    if (fd.aspect === 'ipf') {
      ctx.save(); ctx.shadowBlur = r * 0.38; ctx.shadowColor = hex(fd.body);
      ctx.fillStyle = hex(fd.body);
      polys.forEach((poly) => { path(ctx, poly); if (fd.spec === 'csv') { ctx.lineWidth = 3; ctx.strokeStyle = hex(fd.body); ctx.stroke(); } else ctx.fill(); });
      ctx.fillStyle = hex(fd.body);
      ctx.restore();
    }
    if (fd.aspect === 'hab') {
      ctx.lineWidth = 1.6; ctx.strokeStyle = hex(fd.body);
      polys.forEach((poly, i) => [1.16, 1.32].forEach((k) => { path(ctx, shift(poly.map(([x, y]) => [x - xs[i], y]), xs[i], 0, k)); ctx.stroke(); }));
    }
    if (fd.aspect === 'prog') {
      ctx.strokeStyle = hex(fd.body);
      polys.forEach((poly, i) => {
        const base = poly.map(([x, y]) => [x - xs[i], y]);
        if (opt.still) {
          // неподвижный двойник: рябь следа с одной (левой) стороны
          [1.14, 1.28, 1.42].forEach((k, j) => {
            ctx.lineWidth = 2 - j * 0.5;
            ctx.beginPath();
            let on = false;
            base.forEach(([x, y]) => { if (x < -r * 0.25) { const X = x * k + xs[i], Y = y * k; if (on) ctx.lineTo(X, Y); else { ctx.moveTo(X, Y); on = true; } } else on = false; });
            ctx.stroke();
          });
        } else {
          for (let j = 0; j < 2; j++) {
            const f = ((t * 0.6 + j * 0.5) % 1);
            ctx.lineWidth = 2.4 * (1 - f) + 0.3;
            path(ctx, shift(base, xs[i], 0, 1.05 + 0.4 * f)); ctx.stroke();
          }
        }
      });
    }
  }

  // поэтический регистр: свечение — атрибут, который в обычном языке ничего не значит
  if (opt.poetic && fd.spec !== 'csv') {
    ctx.save(); ctx.shadowBlur = r * 0.5; ctx.shadowColor = hex(fd.body); ctx.fillStyle = hex(fd.body);
    polys.forEach((poly) => { path(ctx, poly); ctx.fill(); });
    ctx.restore();
  }

  // общий контур сращения: сначала обводка всех частей, потом тела поверх
  if (n > 1 && fd.spec !== 'csv') {
    ctx.lineWidth = 4; ctx.strokeStyle = hex(edgeColor); ctx.lineJoin = 'round';
    polys.forEach((poly) => { path(ctx, poly); ctx.stroke(); });
  }

  // 3. тела
  parts.forEach((p, i) => {
    if (fd.spec === 'csv') return;
    ctx.save();
    path(ctx, polys[i]); ctx.clip();
    drawBody(ctx, fd, p, polys[i], xs[i], r, hex);
    ctx.restore();
  });

  // поэтический глянец — блик в левом верхнем углу
  if (opt.poetic && fd.spec !== 'csv') polys.forEach((poly, i) => {
    ctx.save(); path(ctx, poly); ctx.clip();
    const g = ctx.createRadialGradient(xs[i] - r * 0.35, -r * 0.4, 0, xs[i] - r * 0.35, -r * 0.4, r * 0.55);
    g.addColorStop(0, 'rgba(255,255,255,0.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(xs[i] - r, -r, 2 * r, 2 * r);
    ctx.restore();
  });

  // 4. кайма (словообразование) — по контуру
  parts.forEach((p, i) => {
    if (fd.spec === 'csv') return;
    for (const l of p.layers) {
      if (l.kind !== 'rim') continue;
      ctx.save(); path(ctx, polys[i]); ctx.clip();
      if (l.type === 'lgt') { ctx.lineWidth = 5; ctx.strokeStyle = hex([0.97, 0, 0]); path(ctx, polys[i]); ctx.stroke(); }
      else {
        ctx.lineWidth = l.type === 'dbl' ? 5 : 9; ctx.strokeStyle = hex([0.12, 0, 0]); path(ctx, polys[i]); ctx.stroke();
        if (l.type === 'dbl') { ctx.lineWidth = 2.5; path(ctx, shift(polys[i].map(([x, y]) => [x - xs[i], y]), xs[i], 0, 0.8)); ctx.stroke(); }
      }
      ctx.restore();
    }
  });

  // 5. кромка: резкость — вид, рисунок — фаза; облик — это и есть кромка
  if (fd.spec !== 'cte') {
    polys.forEach((poly) => {
      if (fd.spec === 'csv') edge(ctx, poly, hex(fd.body), 3.4, red ? fd : {}, t, opt.still);
      else if (red) {
        // резкость — вид: перфектив — чёткая тёмная граница самого тела
        if (fd.aspect === 'pf') edge(ctx, poly, hex(withL(fd.body, -0.26)), 3.2, {}, 0, true);
        // рисунок — фаза: цветом тела, вынесен наружу
        if (fd.phase) edge(ctx, poly, hex(fd.body), 3.4, fd, t, opt.still);
        else if (fd.aspect !== 'pf') edge(ctx, poly, hex(fd.aspect === 'ipf' ? fd.body : edgeColor), 1.6, fd, t, opt.still);
      }
      else if (n === 1) edge(ctx, poly, hex(withL(fd.body, -0.06)), 1.2, {}, 0, true);
    });
  }

  // 6. перелив (инференциал): спектральная кайма из восьми корней снаружи
  if (fd.evid === 'inf') {
    polys.forEach((poly) => {
      const nm = normals(poly);
      const seg = Math.ceil(poly.length / 16);
      for (let s = 0; s < 16; s++) {
        ctx.beginPath();
        for (let k = 0; k <= seg; k++) {
          const i = (s * seg + k) % poly.length;
          const x = poly[i][0] + nm[i][0] * 5.5, y = poly[i][1] + nm[i][1] * 5.5;
          if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.lineWidth = 3.6; ctx.strokeStyle = hex(layerLch(ROOT_IDS[s % 8])); ctx.stroke();
      }
    });
  }

  // 7. отношение на шве сращения — малое оранжевое поле на стыке
  (fd.seams || []).forEach((rel, i) => {
    if (!rel) return;
    const w = lookup(rel);
    if (!w) return;
    const x = (xs[i] + xs[i + 1]) / 2;
    ctx.save(); ctx.translate(x, 0);
    miniWord(ctx, w, 13, hex);
    ctx.restore();
  });

  // 8. протяжённость: срез и рассеяние (§3.14) — вырезаем из спрайта
  if (fd.ext && fd.ext !== 'whole') extent(ctx, fd.ext, box, r, fd.id);
  // 9. мера и встречная основа (2.6) — после среза: знак при поле, а не часть тела
  fieldMarks(ctx, fd, box, 'color', (p) => hex(p.body ? withL(p.body, 0.1) : [0.85, 0, 0]));
}

// Тело одной части: распределение (лицо), фактура (конфигурация), слои, время, способ явления
function drawBody(ctx, fd, p, poly, x0, r, hex) {
  const body = p.body;
  // распределение хромы — лицо (§3.8); 2.4: зоны с чёткой границей, вне зоны хрома почти снята
  const low = hex(withC(body, 0.12)), full = hex(body);
  const P = fd.person;
  const fillAll = (c) => { ctx.fillStyle = c; ctx.fillRect(x0 - 2 * r, -2 * r, 4 * r, 4 * r); };
  const disk = (cx, cy, rr) => { ctx.fillStyle = full; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.fill(); };
  if (!P || P === 'p3' || p.w.body.root !== 'blu') fillAll(full);
  else {
    fillAll(low);
    if (P === 'p1') disk(x0, 0, r * 0.5);
    else if (P === 'p2') { ctx.fillStyle = full; ctx.fillRect(x0 - 2 * r, 0.1 * r, 4 * r, 2 * r); }
    else if (P === 'incl') { disk(x0, -0.12 * r, r * 0.38); ctx.fillStyle = full; ctx.fillRect(x0 - 2 * r, 0.5 * r, 4 * r, 2 * r); }
    else if (P === 'excl') for (const [a1, b1] of [[-0.4, -0.3], [0.4, -0.2], [-0.02, 0.42]]) disk(x0 + a1 * r, b1 * r, r * 0.26);
  }

  // фактура — число и конфигурация (§3.6)
  if (fd.num && fd.num !== 'sg') {
    const seeds = textureSeeds(fd.num, fd.sim || 'same', r, fd.id);
    let cells = voronoi(seeds, r * 1.4);
    if (fd.sim === 'fuzzy') cells = cells.map((c) => roughen(c, r * 0.16));
    cells = cells.map((c) => shift(c, x0, 0));
    if (fd.sep === 'fused') {
      // зерно тона без границ: крупность — число, правильность — сходство
      const dark = hex(withL(body, -0.1)), light = hex(withL(body, 0.08));
      for (const q of grains(fd.num, fd.sim, r, fd.id + 'grain')) { ctx.fillStyle = q.dark ? dark : light; ctx.beginPath(); ctx.arc(x0 + q.x, q.y, q.s / 2, 0, Math.PI * 2); ctx.fill(); }
    } else if (fd.sep === 'joint') {
      ctx.lineWidth = 1.3; ctx.strokeStyle = hex(withL(body, -0.25));
      cells.forEach((c) => { path(ctx, c); ctx.stroke(); });
    } else {
      ctx.save(); ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = fd.num === 'pl' ? 3 : 4.5; ctx.lineJoin = 'round';
      cells.forEach((c) => { path(ctx, c); ctx.stroke(); });
      ctx.restore();
    }
    // принадлежность членов (2.7) — метки в ячейках
    if (fd.aff) affMarks(ctx, fd.aff, affCentres(fd.sep === 'fused' ? null : cells, fd.sep === 'fused' ? grains(fd.num, fd.sim, r, fd.id + 'grain').map((q) => ({ x: x0 + q.x, y: q.y })) : null), r, hex(withL(body, -0.32)), fd.id + 'aff', (x, y) => inside(poly, x, y));
  }

  // слои словаря (§2.2)
  let accN = 0;
  for (const l of p.layers) {
    if (l.kind === 'acc') {
      const a0 = fd.spec === 'cte' ? (accN ? [-0.32, -0.28, 0.3] : [0.22, 0.18, 0.42]) : (accN ? ACC2_AT : ACC_AT)[p.w.sil] || ACC_AT.cir;
      const fl = fd.ess === 'rpv' && fd.spec !== 'cte' && ESS_FLIP[p.w.sil] ? ESS_FLIP[p.w.sil] : [1, 1];
      const a = [a0[0] * fl[0], a0[1] * fl[1], a0[2]];
      accN++;
      ctx.fillStyle = hex(l.lch);
      ctx.beginPath(); ctx.arc(x0 + a[0] * r, a[1] * r, a[2] * r, 0, Math.PI * 2); ctx.fill();
    } else if (l.kind === 'spk') {
      const rnd = rng(fd.id + ':spk:' + (l.root || l.tone));
      ctx.fillStyle = l.tone === 'blk' ? hex([0.1, 0, 0]) : hex(l.lch);
      let k = 0, tries = 0;
      while (k < 13 && tries++ < 400) {
        const x = x0 + (rnd() * 2 - 1) * r, y = (rnd() * 2 - 1) * r;
        if (!inside(poly, x, y)) continue;
        ctx.beginPath(); ctx.arc(x, y, r * 0.075, 0, Math.PI * 2); ctx.fill();
        k++;
      }
    } else if (l.kind === 'bnd') {
      const g = ctx.createLinearGradient(x0 - r, 0, x0 + r, 0);
      g.addColorStop(0, hex(l.from)); g.addColorStop(1, hex(l.to));
      ctx.fillStyle = g; ctx.fillRect(x0 - r, -0.17 * r, 2 * r, 0.34 * r);
    }
  }

  // время — фиолетовая полоса поперёк ядра (§3.4); давность — ширина полосы
  if (fd.tense) {
    const w = fd.tense.remote ? 0.52 * r : 0.22 * r;
    ctx.save(); ctx.translate(x0, 0); ctx.rotate(TENSE_TILT[fd.tense.step]);
    ctx.fillStyle = hex(fd.tense.lch);
    ctx.fillRect(-w / 2, -1.6 * r, w, 3.2 * r);
    ctx.restore();
  }

  // способ явления (§3.9): вуаль — молочная штриховка; просвет — сетка окон
  if (fd.evid === 'prsm') {
    ctx.strokeStyle = hex([0.93, 0.012, body[2]]); ctx.lineWidth = 1.2;
    for (let d = -2 * r; d < 2 * r; d += 8) { ctx.beginPath(); ctx.moveTo(x0 + d - r, r); ctx.lineTo(x0 + d + r, -r); ctx.stroke(); }
  } else if (fd.evid === 'rep') {
    ctx.save(); ctx.globalCompositeOperation = 'destination-out';
    for (let y = -r; y < r; y += 9) for (let x = x0 - r; x < x0 + r; x += 9) ctx.fillRect(x + 2.5, y + 2.5, 3.6, 3.6);
    ctx.restore();
  }
}

// Кромка по контуру: рисунок — фаза (§3.5)
function edge(ctx, poly, color, width, fd, t, still) {
  const nm = normals(poly);
  const off = fd.phase ? width / 2 + 1.2 : 0;
  let pts = off ? poly.map(([x, y], i) => [x + nm[i][0] * off, y + nm[i][1] * off]) : poly;
  if (fd.phase === 'fluc') {
    const ph = still ? 0 : t * 5;
    pts = pts.map(([x, y], i) => { const a = 3.6 * Math.sin((i / poly.length) * Math.PI * 2 * 11 + ph); return [x + nm[i][0] * a, y + nm[i][1] * a]; });
  }
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round';
  if (fd.phase === 'iter') ctx.setLineDash([8, 7]);
  else if (fd.phase === 'intm') ctx.setLineDash([22, 6, 4, 6, 12, 6, 3, 10]);
  else if (fd.phase === 'freq') { ctx.setLineDash([0.1, 5.5]); ctx.lineCap = 'round'; ctx.lineWidth = width + 2.6; }
  path(ctx, pts); ctx.stroke();
  ctx.setLineDash([]);
  if (fd.phase === 'punc') {
    ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < poly.length; i += 10) {
      const len = still ? 12 : 4 + 12 * Math.max(0, Math.sin(t * 7 + i * 0.7));
      ctx.beginPath();
      ctx.moveTo(poly[i][0] + nm[i][0] * 3, poly[i][1] + nm[i][1] * 3);
      ctx.lineTo(poly[i][0] + nm[i][0] * (3 + len), poly[i][1] + nm[i][1] * (3 + len));
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Протяжённость: прямой срез или рассеяние в точки (не прозрачность)
function extent(ctx, ext, box, r, seed) {
  const W = box.hw + PAD(r), H = box.hh + PAD(r);
  ctx.save(); ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000';
  if (ext === 'part') { ctx.fillRect(-W, -H, W - box.hw * 0.45, 2 * H); ctx.fillRect(box.hw * 0.45, -H, W, 2 * H); }
  else if (ext === 'onset') ctx.fillRect(box.hw * 0.3, -H, W, 2 * H);
  else if (ext === 'coda') ctx.fillRect(-W, -H, W - box.hw * 0.3, 2 * H);
  else {
    const rnd = rng(seed + ':ext');
    const s = 3;
    for (let x = -W; x < W; x += s) {
      const u = Math.min(1, Math.max(0, (x + box.hw) / (2 * box.hw)));
      const v = ext === 'waxing' ? u : 1 - u;
      const keep = v < 0.08 ? 0.04 : Math.min(1, (v / 0.8) ** 1.4);
      for (let y = -H; y < H; y += s) if (rnd() > keep) ctx.fillRect(x, y, s, s);
    }
  }
  ctx.restore();
}

// Число: жёлтое поле, клетки по основанию 100, пробоины фигурой (§4.4)
function drawNumeral(ctx, fd, box, hex, opt) {
  const r = box.base;
  const cells = fd.numeral.cells;
  const R = r * 0.92;
  const hw = box.hw - (r - R);
  ctx.fillStyle = hex(fd.body);
  ctx.beginPath();
  if (cells.length === 1) ctx.arc(0, 0, R, 0, Math.PI * 2);
  else { ctx.moveTo(-hw + R, -R); ctx.lineTo(hw - R, -R); ctx.arc(hw - R, 0, R, -Math.PI / 2, Math.PI / 2); ctx.lineTo(-hw + R, R); ctx.arc(-hw + R, 0, R, Math.PI / 2, (3 * Math.PI) / 2); }
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 1.2; ctx.strokeStyle = hex(withL(fd.body, -0.06)); ctx.stroke();
  const cx = (i) => (cells.length === 1 ? 0 : -hw + R + i * 1.9 * r);
  ctx.strokeStyle = hex(withL(fd.body, -0.2)); ctx.lineWidth = 1.2;
  for (let i = 1; i < cells.length; i++) { const x = (cx(i - 1) + cx(i)) / 2; ctx.beginPath(); ctx.moveTo(x, -R * 0.8); ctx.lineTo(x, R * 0.8); ctx.stroke(); }
  ctx.save(); ctx.globalCompositeOperation = 'destination-out';
  cells.forEach((c, i) => {
    // вписать фигуру в круг клетки: по самой дальней пробоине
    const far = Math.max(0.01, ...c.points.map((p) => Math.hypot(p.x, p.y)));
    const pitch0 = c.pitch || 1;
    const k = Math.min(R * 1.3, (R * 0.84) / (far + pitch0 * 0.36));
    const pr = Math.max(1.3, Math.min(r * 0.13, pitch0 * k * 0.34));
    for (const p of c.points) { ctx.beginPath(); ctx.arc(cx(i) + p.x * k, p.y * k, pr, 0, Math.PI * 2); ctx.fill(); }
  });
  ctx.restore();
  void opt;
}

// Малое поле слова без грамматики: отношение на связке, на шве, возглас
export function miniWord(ctx, w, r, hex, theme) {
  if (theme === 'engraving') return miniEngraved(ctx, w, r);
  if (isHand(theme)) return miniHand(ctx, w, r, theme);
  const body = [0.62, 0, 0];
  const lch = layerLch(w.body.root, w.body.step);
  void body;
  const poly = silhouette(w.sil, r);
  ctx.save();
  ctx.lineWidth = 2.5; ctx.strokeStyle = hex([SHEET_L, 0, 0]); path(ctx, poly); ctx.stroke();
  ctx.fillStyle = hex(lch); path(ctx, poly); ctx.fill();
  ctx.clip();
  for (const l of w.layers) {
    if (l.kind === 'acc') { const a = ACC_AT[w.sil] || ACC_AT.cir; ctx.fillStyle = hex(layerLch(l.root, l.step)); ctx.beginPath(); ctx.arc(a[0] * r, a[1] * r, a[2] * r, 0, Math.PI * 2); ctx.fill(); }
    if (l.kind === 'spk') { ctx.fillStyle = l.tone === 'blk' ? hex([0.1, 0, 0]) : hex(layerLch(l.root, l.step)); [[-0.4, -0.2], [0.3, -0.4], [0.1, 0.35], [-0.2, 0.5], [0.5, 0.15]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x * r, y * r, r * 0.12, 0, Math.PI * 2); ctx.fill(); }); }
  }
  ctx.restore();
}

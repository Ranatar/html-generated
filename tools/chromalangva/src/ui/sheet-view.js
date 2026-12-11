// Лист на странице: холст с полями и наложение (выбор, секторы ролей при перетаскивании, подписи схемы).
// Попадание: поле, связка, шов. Перетаскивание: из лотка (HTML5) и самого поля (указатель).
import { layout, ROLE_ANGLE } from '../core/layout.js';
import { drawSheet, spriteCache, fit } from '../render/canvas/sheet.js';
import { animated } from '../render/canvas/field.js';
import { walk, roleAt } from '../core/edit.js';
import { lemma } from '../core/gloss.js';

const ROLE_NAME = { ag: 'агенс', pt: 'пациенс', mod: 'модификатор', circ: 'обстоятельство', rel: 'определительное', caus: 'каузатив' };
const SIDE = { ag: 'запад', pt: 'восток', mod: 'север', circ: 'юг', rel: 'юго-восток' };

export function createSheetView(host, hooks) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  const cv = document.createElement('canvas');
  const ov = document.createElement('canvas');
  cv.className = 'sheet'; ov.className = 'overlay';
  wrap.append(cv, ov);
  host.append(wrap);
  const cache = spriteCache();
  let R = null, L = null, P = null, view = null, addrs = new Map(), idOf = new Map(), anim = false;
  let drag = null;          // { kind: 'tray'|'field', ... , target }
  let hover = null;
  let raf = 0, t0 = performance.now();
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);

  function size() {
    const r = wrap.getBoundingClientRect();
    const W = Math.max(200, Math.floor(r.width)), H = Math.max(200, Math.floor(r.height));
    for (const c of [cv, ov]) { c.width = W * dpr(); c.height = H * dpr(); c.style.width = W + 'px'; c.style.height = H + 'px'; }
    return { W, H };
  }

  // Новый текст: раскладка и вид
  function update(processed, opt = {}) {
    P = processed;
    if (!P || !P.realized) return;
    R = P.realized;
    L = layout(R);
    addrs = new Map(); idOf = new Map();
    const w = walk(P.tree);
    const byNode = new Map(w.map((e) => [e.node, e]));
    for (const f of R.fields) { const e = byNode.get(f.node); if (e) { addrs.set(f.id, e); idOf.set(e.addr, f.id); } }
    anim = R.fields.some(animated);
    if (!opt.keepView || !view) refit();
    draw();
  }
  function refit() {
    const { W, H } = size();
    view = fit(L, W, H, 36);
    // крупнее 1,35 не нужно; мельче 0,72 — не прочесть: тогда лист прокручивается
    view.k = Math.max(0.72, Math.min(view.k, 1.35));
    const bw = L.bbox.x1 - L.bbox.x0, bh = L.bbox.y1 - L.bbox.y0;
    view.ox = W / 2 - view.k * (L.bbox.x0 + bw / 2);
    view.oy = bh * view.k + 72 > H ? 36 - view.k * L.bbox.y0 : H / 2 - view.k * (L.bbox.y0 + bh / 2);
    if (bw * view.k + 72 > W) view.ox = 36 - view.k * L.bbox.x0;
  }

  function draw() {
    if (!R) return;
    const ctx = cv.getContext('2d');
    const still = !hooks.motion();
    const t = (performance.now() - t0) / 1000;
    drawSheet(ctx, R, L, { cache, view, dpr: dpr(), still, t, eye: hooks.eye && hooks.eye(), theme: hooks.theme && hooks.theme() });
    drawOverlay();
    cancelAnimationFrame(raf);
    if (anim && !still && !(hooks.theme && hooks.theme() === 'engraving')) raf = requestAnimationFrame(draw);
  }

  // ── координаты ──
  const toSheet = (cx, cy) => { const r = cv.getBoundingClientRect(); return { x: (cx - r.left - view.ox) / view.k, y: (cy - r.top - view.oy) / view.k }; };
  const toScreen = (x, y) => ({ x: x * view.k + view.ox, y: y * view.k + view.oy });

  function fieldAt(p, exclude) {
    let best = null;
    for (const f of R.fields) {
      if (exclude && exclude.has(f.id)) continue;
      const q = L.fields[f.id];
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d <= Math.max(q.r, 12) && (!best || d < best.d)) best = { f, d };
    }
    return best && best.f;
  }
  function linkAt(p) {
    for (const l of L.links) {
      const dx = l.x2 - l.x1, dy = l.y2 - l.y1, len2 = dx * dx + dy * dy || 1;
      const u = Math.max(0, Math.min(1, ((p.x - l.x1) * dx + (p.y - l.y1) * dy) / len2));
      const x = l.x1 + u * dx, y = l.y1 + u * dy;
      if (Math.hypot(p.x - x, p.y - y) < 7 && u > 0.15 && u < 0.85) return l;
    }
    return null;
  }
  function seamAt(p) {
    for (const s of L.seams) if (s.kind === 'h' && Math.abs(p.y - s.y0) < 8) return s;
    return null;
  }

  // Цель сброса: поле (заменить), голова + роль (зависимый), шов (союз) или новая строка
  function targetAt(p, exclude) {
    const f = fieldAt(p, exclude);
    if (f) return { kind: 'onto', id: f.id, addr: addrs.get(f.id)?.addr };
    const s = seamAt(p);
    if (s) return { kind: 'seam', index: s.line };
    // рамка вложения — лист внутри листа: голову ищем среди полей той рамки, где точка
    let inFrame = null;
    for (const fr of L.frames) if (p.x >= fr.x0 && p.x <= fr.x1 && p.y >= fr.y0 && p.y <= fr.y1 && (!inFrame || (fr.x1 - fr.x0) * (fr.y1 - fr.y0) < (inFrame.x1 - inFrame.x0) * (inFrame.y1 - inFrame.y0))) inFrame = fr;
    const frameId = inFrame ? inFrame.id : null;
    let best = null;
    for (const g of R.fields) {
      if (exclude && exclude.has(g.id)) continue;
      if (frameId && (g.frame || null) !== frameId) continue;
      const e = addrs.get(g.id);
      if (!e || g.gap) continue;
      const q = L.fields[g.id];
      // зависимым — небольшое преимущество: иначе к имени рядом с ядром не подойти
      const d = Math.hypot(p.x - q.x, p.y - q.y) - q.r - (e.core ? 0 : 25);
      if (d < 150 && (!best || d < best.d)) best = { g, d, q, e };
    }
    if (!best) return { kind: 'newline' };
    const ang = Math.atan2(p.y - best.q.y, p.x - best.q.x);
    return { kind: 'dep', head: best.g.id, addr: best.e.addr, core: !!best.e.core, role: roleAt(ang, !!best.e.core) };
  }

  function subtreeIds(id) {
    const out = new Set([id]);
    let grew = true;
    while (grew) { grew = false; for (const l of R.links) if (out.has(l.from) && !out.has(l.to)) { out.add(l.to); grew = true; } }
    return out;
  }

  // ── наложение ──
  function drawOverlay() {
    const g = ov.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, ov.width, ov.height);
    if (!R) return;
    g.setTransform(dpr(), 0, 0, dpr(), 0, 0);
    const accent = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#d6ac4e';
    // подписи схемы
    if (hooks.schema()) {
      g.font = '11px "PT Sans", "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
      const taken = [];
      for (const f of R.fields) {
        const q = L.fields[f.id], s = toScreen(q.x, q.y + q.hh);
        const name = f.word ? lemma(f.word) : f.numeral ? String(f.numeral.value) : f.carrier ? f.carrier.text : f.gap ? '?' : f.swatch ? '=' + f.swatch : '';
        const label = (f.role ? f.role.toUpperCase() + ' · ' : '') + name;
        const w = g.measureText(label).width + 8;
        const box = [s.x - w / 2, s.y + 3, s.x + w / 2, s.y + 18];
        if (taken.some((b) => box[0] < b[2] && b[0] < box[2] && box[1] < b[3] && b[1] < box[3])) continue;
        taken.push(box);
        const engr = hooks.theme && hooks.theme() === 'engraving';
        g.fillStyle = engr ? 'rgba(251,247,238,0.85)' : 'rgba(10,12,18,0.62)';
        g.fillRect(s.x - w / 2, s.y + 3, w, 15);
        g.fillStyle = engr ? '#1a1410' : '#cfd3de'; g.fillText(label, s.x, s.y + 4);
      }
    }
    const ring = (id, style, dash) => {
      const q = L.fields[id]; if (!q) return;
      const s = toScreen(q.x, q.y);
      g.save(); g.strokeStyle = style; g.lineWidth = 2; g.setLineDash(dash || []);
      if (q.hw > q.hh * 1.3) { const w = q.hw * view.k + 8, h = q.hh * view.k + 8; g.strokeRect(s.x - w, s.y - h, 2 * w, 2 * h); }
      else { g.beginPath(); g.arc(s.x, s.y, q.r * view.k + 7, 0, Math.PI * 2); g.stroke(); }
      g.restore();
    };
    const sel = hooks.selected();
    if (typeof sel === 'string' && idOf.has(sel)) ring(idOf.get(sel), accent, [5, 4]);
    if (sel && sel.seam != null) {
      const s = L.seams.find((x) => x.kind === 'h' && x.line === sel.seam);
      if (s) { const a = toScreen(s.x0, s.y0), b = toScreen(s.x1, s.y1); g.strokeStyle = accent; g.lineWidth = 3; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
    }
    if (hover && !drag) ring(hover, 'rgba(255,255,255,0.35)');
    if (drag && drag.target) {
      const tg = drag.target;
      if (tg.kind === 'onto') ring(tg.id, accent);
      if (tg.kind === 'dep') sectors(g, tg, accent);
      if (tg.kind === 'seam') { const s = L.seams.find((x) => x.kind === 'h' && x.line === tg.index); if (s) { const a = toScreen(s.x0, s.y0), b = toScreen(s.x1, s.y1); g.strokeStyle = accent; g.lineWidth = 4; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } }
      if (tg.kind === 'newline') { const b = toScreen(0, L.bbox.y1 + 30); g.fillStyle = accent; g.font = '13px sans-serif'; g.textAlign = 'center'; g.fillText('новая строка', b.x, Math.min(ov.height / dpr() - 14, b.y)); }
      if (drag.at) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(drag.at.cx, drag.at.cy, 5, 0, Math.PI * 2); g.fill(); }
    }
  }
  // Секторы ролей вокруг головы: куда положил — тем поле и стало
  function sectors(g, tg, accent) {
    const q = L.fields[tg.head], c = toScreen(q.x, q.y);
    const R0 = q.r * view.k + 14, R1 = R0 + 120;
    const roles = tg.core ? ['ag', 'pt', 'mod', 'circ'] : ['ag', 'pt', 'mod', 'circ', 'rel'];
    for (const role of roles) {
      const a = ROLE_ANGLE[role], half = role === 'rel' ? Math.PI / 8 : Math.PI / 4;
      if (!tg.core && role !== 'rel' && (role === 'pt' || role === 'circ')) {
        // у имени юго-восточная восьмушка отдана определительному
        const span = role === 'pt' ? [-Math.PI / 4, Math.PI / 8] : [(3 * Math.PI) / 8, (3 * Math.PI) / 4];
        wedge(g, c, R0, R1, span[0], span[1], role === tg.role, accent, role);
        continue;
      }
      wedge(g, c, R0, R1, a - half, a + half, role === tg.role, accent, role);
    }
  }
  function wedge(g, c, r0, r1, a0, a1, on, accent, role) {
    g.save();
    g.beginPath(); g.arc(c.x, c.y, r1, a0, a1); g.arc(c.x, c.y, r0, a1, a0, true); g.closePath();
    g.fillStyle = on ? 'rgba(214,172,78,0.22)' : 'rgba(255,255,255,0.05)'; g.fill();
    g.strokeStyle = on ? accent : 'rgba(255,255,255,0.18)'; g.lineWidth = 1; g.stroke();
    const am = (a0 + a1) / 2, rm = (r0 + r1) / 2;
    g.fillStyle = on ? accent : 'rgba(230,230,240,0.6)'; g.font = '11px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(ROLE_NAME[role], c.x + Math.cos(am) * rm, c.y + Math.sin(am) * rm);
    g.restore();
  }

  // ── указатель ──
  let down = null;
  ov.addEventListener('pointerdown', (ev) => {
    if (!R) return;
    const p = toSheet(ev.clientX, ev.clientY);
    const f = fieldAt(p);
    down = { x: ev.clientX, y: ev.clientY, p, f };
    ov.setPointerCapture(ev.pointerId);
  });
  ov.addEventListener('pointermove', (ev) => {
    if (!R) return;
    const p = toSheet(ev.clientX, ev.clientY);
    if (down && down.f && !drag && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 5) {
      const e = addrs.get(down.f.id);
      if (e && e.dep) drag = { kind: 'field', id: down.f.id, addr: e.addr, exclude: subtreeIds(down.f.id) };
    }
    if (down && !down.f && (drag === null || drag.kind === 'pan') && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 5) {
      if (!drag) drag = { kind: 'pan', ox: view.ox, oy: view.oy };
      view.ox = drag.ox + (ev.clientX - down.x); view.oy = drag.oy + (ev.clientY - down.y);
      draw();
      return;
    }
    if (drag && drag.kind === 'field') {
      const r = ov.getBoundingClientRect();
      drag.target = targetAt(p, drag.exclude);
      drag.at = { cx: ev.clientX - r.left, cy: ev.clientY - r.top };
      drawOverlay();
      return;
    }
    const f = fieldAt(p);
    const id = f ? f.id : null;
    ov.style.cursor = f ? 'pointer' : linkAt(p) || seamAt(p) ? 'pointer' : 'default';
    if (id !== hover) { hover = id; drawOverlay(); }
  });
  ov.addEventListener('pointerup', (ev) => {
    if (!R) return;
    const p = toSheet(ev.clientX, ev.clientY);
    if (drag && drag.kind === 'pan') { drag = null; down = null; return; }
    if (drag && drag.kind === 'field') {
      const tg = drag.target, from = drag.addr;
      drag = null;
      if (tg) hooks.moveField(from, tg);
      drawOverlay();
    } else if (down) {
      const f = fieldAt(p);
      if (f) hooks.select(addrs.get(f.id)?.addr || null);
      else {
        const l = linkAt(p);
        const s = !l && seamAt(p);
        if (l) hooks.cycleLink(addrs.get(l.to)?.addr, l);
        else if (s) hooks.select({ seam: s.line });
        else hooks.select(null);
      }
    }
    down = null;
  });
  ov.addEventListener('pointerleave', () => { hover = null; drawOverlay(); });

  // из лотка: HTML5-перетаскивание
  ov.addEventListener('dragover', (ev) => {
    if (!R || !hooks.dragging()) return;
    ev.preventDefault();
    const p = toSheet(ev.clientX, ev.clientY);
    const r = ov.getBoundingClientRect();
    drag = { kind: 'tray', target: targetAt(p), at: { cx: ev.clientX - r.left, cy: ev.clientY - r.top } };
    drawOverlay();
  });
  ov.addEventListener('dragleave', () => { drag = null; drawOverlay(); });
  ov.addEventListener('drop', (ev) => {
    ev.preventDefault();
    const tg = drag && drag.target;
    drag = null;
    const item = hooks.dragging();
    if (tg && item) hooks.drop(item, tg);
    drawOverlay();
  });

  // колесо — прокрутка, Ctrl+колесо — масштаб вокруг указателя
  ov.addEventListener('wheel', (ev) => {
    if (!view) return;
    ev.preventDefault();
    if (ev.ctrlKey || ev.metaKey) {
      const r = ov.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top;
      const k2 = Math.max(0.3, Math.min(3, view.k * Math.exp(-ev.deltaY * 0.0015)));
      view.ox = mx - ((mx - view.ox) * k2) / view.k; view.oy = my - ((my - view.oy) * k2) / view.k; view.k = k2;
    } else if (ev.shiftKey) view.ox -= ev.deltaY;
    else { view.ox -= ev.deltaX; view.oy -= ev.deltaY; }
    draw();
  }, { passive: false });
  ov.addEventListener('dblclick', (ev) => { if (!fieldAt(toSheet(ev.clientX, ev.clientY))) { refit(); draw(); } });

  window.addEventListener('resize', () => { if (L) { refit(); draw(); } });

  return {
    update, draw, refit,
    canvas: cv,
    // программная цель — для проверок без мыши
    targetAtScreen: (cx, cy) => targetAt(toSheet(cx, cy)),
    screenOf: (addr) => { const id = idOf.get(addr); if (!id) return null; const q = L.fields[id]; const r = cv.getBoundingClientRect(); const s = toScreen(q.x, q.y); return { x: s.x + r.left, y: s.y + r.top, r: q.r * view.k }; },
    layoutInfo: () => ({ L, R, view }),
    SIDE,
  };
}

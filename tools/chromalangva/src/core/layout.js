// Раскладка листа (§5): геометрия — это синтаксис. Без DOM.
// Ядро в центре строки; зависимые — по секторам ролей (запад — агенс, восток — пациенс,
// север — модификатор, юг — обстоятельство), несколько одной роли — веером в ±35°;
// дальность — по порядку близости; вложение — рамкой; строки — сверху вниз, через шов.
// Выход: { fields: {id: {x,y,r,hw,hh}}, frames, links, ops, seams, exprs, lines, bbox }

export const R0 = 46;                 // радиус поля неопределённого (ind) — норма листа
const GAP = 26;                       // зазор между полями
const FRAME_PAD = 16;                 // поля рамки вложения
const OP_R = 17;                      // радиус операторного поля
const RULER = 12;                     // линейка девяти ступеней под оператором (§1.5)
const FAN = (35 * Math.PI) / 180;     // веер одной роли
const LINE_GAP = 46;                  // промежуток между строками (шов — посередине)
const CLAUSE_GAP = 44;                // промежуток между сочинёнными ядрами (вертикальный шов)

import { silhouette } from '../render/canvas/shapes.js';

// Ось роли: угол в системе холста (y вниз), север — вверх
export const ROLE_ANGLE = { ag: Math.PI, pt: 0, mod: -Math.PI / 2, circ: Math.PI / 2, rel: Math.PI / 4, caus: 0, pos: Math.PI * 0.85 };
export const SECTOR_HALF = Math.PI / 4;   // половина сектора роли (граница сектора — диагональ)

// Радиус поля по определённости (размер — доля площади нормы, §3.7)
export const fieldRadius = (fd) => {
  if (fd.swatch) return 15;
  if (fd.carrier) return Math.max(26, 7 + fd.carrier.text.length * 4.1);
  const k = { def: 0.9, ind: 0.6, gen: 0.3, tr: 0.1 }[fd.def || 'ind'];
  return R0 * Math.sqrt(k / 0.6);
};

// Габарит поля: круг для столкновений, полуширина/полувысота для рамок
export function fieldBox(fd) {
  const r = fieldRadius(fd);
  if (fd.numeral && fd.numeral.digits.length > 1) {
    const hw = r * (1 + (fd.numeral.digits.length - 1) * 0.95);
    return { r: hw, hw, hh: r, base: r };
  }
  if (fd.fused && fd.fused.length) {
    const hw = r * (1 + fd.fused.length * 0.65);
    return { r: hw, hw, hh: r, base: r };
  }
  if (fd.carrier) return { r, hw: r, hh: 15, base: r };
  if (fd.swatch) return { r, hw: 15, hh: 11, base: r };
  return { r, hw: r, hh: r, base: r };
}

// ── геометрия столкновений ──
const circleCircle = (a, b, m) => Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r + m;
function circleRect(c, q, m) {
  const x = Math.max(q.x0, Math.min(c.x, q.x1)), y = Math.max(q.y0, Math.min(c.y, q.y1));
  return Math.hypot(c.x - x, c.y - y) < c.r + m;
}
const rectRect = (a, b, m) => a.x0 < b.x1 + m && b.x0 < a.x1 + m && a.y0 < b.y1 + m && b.y0 < a.y1 + m;
function hit(a, b, m) {
  if (a.r != null && b.r != null) return circleCircle(a, b, m);
  if (a.r != null) return circleRect(a, b, m);
  if (b.r != null) return circleRect(b, a, m);
  return rectRect(a, b, m);
}
const moveShape = (s, dx, dy) => (s.r != null ? { ...s, x: s.x + dx, y: s.y + dy } : { ...s, x0: s.x0 + dx, x1: s.x1 + dx, y0: s.y0 + dy, y1: s.y1 + dy });
function bboxOf(shapes) {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const s of shapes) {
    const q = s.r != null ? { x0: s.x - s.r, x1: s.x + s.r, y0: s.y - s.r, y1: s.y + s.r } : s;
    b.x0 = Math.min(b.x0, q.x0); b.y0 = Math.min(b.y0, q.y0); b.x1 = Math.max(b.x1, q.x1); b.y1 = Math.max(b.y1, q.y1);
  }
  return b;
}

// Группа: позиции полей/рамок/операторов в локальных координатах и препятствия
function emptyGroup() { return { pos: new Map(), frames: [], ops: [], shapes: [] }; }
function shiftGroup(g, dx, dy) {
  for (const p of g.pos.values()) { p.x += dx; p.y += dy; }
  for (const f of g.frames) { f.x0 += dx; f.x1 += dx; f.y0 += dy; f.y1 += dy; }
  for (const o of g.ops) { o.x += dx; o.y += dy; }
  g.shapes = g.shapes.map((s) => moveShape(s, dx, dy));
}
function mergeGroup(into, g) {
  for (const [k, v] of g.pos) into.pos.set(k, v);
  into.frames.push(...g.frames);
  into.ops.push(...g.ops);
  into.shapes.push(...g.shapes);
}

// Лента (2.5, §11): та же раскладка, но стороны прижаты к четырём осям — запад и восток в строке,
// север над строкой, юг под ней; веера нет, однородные зависимые идут один за другим.
// opt = { ribbon: true, dir: 'h' | 'v', width } — width — длина строки (столбца) в единицах листа.
export function layout(R, opt = {}) {
  const RB = !!opt.ribbon;
  const GAP_ = RB ? 12 : GAP;
  const snap = (a) => { const k = Math.round(a / (Math.PI / 2)); return k * (Math.PI / 2); };
  const byId = new Map(R.fields.map((f) => [f.id, f]));
  const layoutBox = (f) => fieldBox(f);
  const kids = new Map();
  const contacts = R.links.filter((l) => l.type === 'contact');
  for (const l of R.links) {
    if (l.role === 'alt' || l.type === 'contact') continue;
    if (!kids.has(l.from)) kids.set(l.from, []);
    kids.get(l.from).push(l);
  }
  const frameByCore = new Map(R.frames.map((f) => [f.core, f]));
  const opsByCore = new Map();
  for (const o of R.operators) { if (!opsByCore.has(o.over)) opsByCore.set(o.over, []); opsByCore.get(o.over).push(o); }
  const altNext = new Map(R.links.filter((l) => l.role === 'alt').map((l) => [l.from, l.to]));

  // Поддерево поля: само поле в (0,0), зависимые вокруг
  function subtree(id, scale) {
    const fd = byId.get(id);
    const g = emptyGroup();
    const box = fieldBox(fd);
    g.pos.set(id, { x: 0, y: 0, ...box });
    g.shapes.push({ x: 0, y: 0, r: box.r, id });
    // альтернативы ядра — справа, через пульсацию, вплотную
    let cur = id, x = box.r;
    while (altNext.has(cur)) {
      const nx = altNext.get(cur);
      const b2 = fieldBox(byId.get(nx));
      x += 30 + b2.r;
      g.pos.set(nx, { x, y: 0, ...b2 });
      g.shapes.push({ x, y: 0, r: b2.r, id: nx });
      x += b2.r;
      cur = nx;
    }
    const deps = kids.get(id) || [];
    const byRole = new Map();
    for (const l of deps) { if (!byRole.has(l.role)) byRole.set(l.role, []); byRole.get(l.role).push(l); }
    const childScale = fd.core ? 1 : 0.6;
    for (const [role, ls] of byRole) {
      const axis0 = ROLE_ANGLE[role] ?? Math.PI / 2;
      const axis = RB ? (role === 'rel' ? 0 : snap(axis0)) : axis0;
      // лента: несколько зависимых над строкой или под ней стоят рядом, а не друг над другом
      if (RB && Math.abs(Math.sin(axis)) > 0.5 && ls.length > 1 && !ls.some((l) => byId.get(l.to).focus)) {
        const row = emptyGroup();
        let rx = 0;
        ls.forEach((l, k) => {
          const child = frameByCore.has(l.to) && byId.get(l.to).frame !== fd.frame ? frameGroup(frameByCore.get(l.to)) : subtree(l.to, scale * 0.85);
          const an = child.anchor || child.pos.get(l.to);
          shiftGroup(child, -an.x, -an.y);
          const cb = bboxOf(child.shapes);
          shiftGroup(child, k ? rx + GAP_ - cb.x0 : 0, 0);
          rx = bboxOf(child.shapes).x1;
          mergeGroup(row, child);
        });
        const rb = bboxOf(row.shapes);
        shiftGroup(row, -(rb.x0 + rb.x1) / 2, 0);
        row.anchor = { x: 0, y: 0 };
        row.span = true;
        place(g, row, null, axis, box.r, childScale);
        continue;
      }
      ls.forEach((l, k) => {
        const spread = ls.length > 1 && !RB ? -FAN + (2 * FAN * k) / (ls.length - 1) : 0;
        const a = axis + spread;
        const child = frameByCore.has(l.to) && byId.get(l.to).frame !== fd.frame ? frameGroup(frameByCore.get(l.to)) : subtree(l.to, scale * 0.85);
        // касание: вложение, где участник — это голова или её зависимый, ставится вплотную к нему
        if (!RB && contactPlace(g, child, (anchor) => { let d = Math.atan2(anchor.y, anchor.x) - axis; d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d) <= SECTOR_HALF - 0.02; })) return;
        if (byId.get(l.to).focus) placeFocus(g, child, l.to, a, box.r, id);
        else place(g, child, l.to, a, box.r, childScale);
      });
    }
    return g;
  }

  // Рамка вложения: высказывание внутри уменьшенного листа
  function frameGroup(fr) {
    const g = clauseGroup(fr.core);
    const b = bboxOf(g.shapes);
    const rect = { x0: b.x0 - FRAME_PAD, y0: b.y0 - FRAME_PAD, x1: b.x1 + FRAME_PAD, y1: b.y1 + FRAME_PAD, frame: fr.id };
    g.frames.push({ ...fr, x0: rect.x0, y0: rect.y0, x1: rect.x1, y1: rect.y1 });
    g.shapes = [rect];
    g.anchor = { x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2 };
    return g;
  }

  // Высказывание: поддерево ядра и операторы над ним
  function clauseGroup(coreId) {
    const g = subtree(coreId, 1);
    const ops = opsByCore.get(coreId) || [];
    if (ops.length && RB) {
      // лента: операторы — в начале высказывания, в строке; левый действует на всё правее себя
      let x = bboxOf(g.shapes).x0 - 14;
      [...ops].reverse().forEach((o) => {
        const ox = x - OP_R;
        g.ops.push({ ...o, x: ox, y: 0, r: OP_R });
        g.shapes.push({ x: ox, y: 0, r: OP_R + RULER * 0.7, op: true });
        x = ox - OP_R - RULER * 0.7 - 6;
      });
    } else if (ops.length) {
      const c = g.pos.get(coreId);
      // над ядром, выше всего, что над ядром по его вертикали
      let top = c.y - c.r;
      for (const s of g.shapes) {
        const q = s.r != null ? { x0: s.x - s.r, x1: s.x + s.r, y0: s.y - s.r } : s;
        const w = ops.length * (OP_R * 2 + 10);
        if (q.x1 > c.x - w / 2 && q.x0 < c.x + w / 2) top = Math.min(top, q.y0);
      }
      const y = top - 14 - RULER - OP_R;
      ops.forEach((o, k) => {
        const ox = c.x + (k - (ops.length - 1) / 2) * (OP_R * 2 + 10);
        g.ops.push({ ...o, x: ox, y, r: OP_R });
        g.shapes.push({ x: ox, y, r: OP_R, op: true });
        g.shapes.push({ x0: ox - OP_R - 4, x1: ox + OP_R + 4, y0: y + OP_R + 2, y1: y + OP_R + RULER, op: true });
      });
    }
    return g;
  }

  // Поставить группу зависимого по лучу a от головы: от ближней дальности наружу, пока не перестанет задевать
  function place(g, child, rootId, a, headR, scale) {
    const anchor = child.anchor || { x: child.pos.get(rootId).x, y: child.pos.get(rootId).y };
    shiftGroup(child, -anchor.x, -anchor.y);
    const cb = bboxOf(child.shapes);
    // лента: строка зависимых над/под головой — ближний край по вертикали, а не по ширине
    if (child.span) { const half = Math.sin(a) < 0 ? cb.y1 : -cb.y0; let dd = headR + half + GAP_ * scale; const dy = Math.sin(a) < 0 ? -1 : 1; for (let it = 0; it < 400; it++) { if (!child.shapes.some((s) => g.shapes.some((t) => hit(moveShape(s, 0, dy * dd), t, 8)))) break; dd += 6; } shiftGroup(child, 0, dy * dd); mergeGroup(g, child); return; }
    // ближняя дальность: голова + полуразмер зависимого по направлению + зазор
    const ext = Math.abs(Math.cos(a)) * Math.max(-cb.x0, cb.x1) + Math.abs(Math.sin(a)) * Math.max(-cb.y0, cb.y1);
    const halfAlong = child.anchor ? ext : Math.min(ext, (child.pos.get(rootId) || { r: 0 }).r);
    let d = headR + halfAlong + GAP_ * scale;
    const dx = Math.cos(a), dy = Math.sin(a);
    for (let iter = 0; iter < 400; iter++) {
      const moved = child.shapes.map((s) => moveShape(s, dx * d, dy * d));
      if (!moved.some((s) => g.shapes.some((t) => hit(s, t, 10)))) break;
      d += 6;
    }
    shiftGroup(child, dx * d, dy * d);
    mergeGroup(g, child);
  }

  // Фокус (2.4): зависимый заходит краем на голову и лежит поверх неё
  function placeFocus(g, child, rootId, a, headR, headId) {
    const root = child.pos.get(rootId);
    shiftGroup(child, -root.x, -root.y);
    const d = headR + root.r * 0.42;
    for (const dev of [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6]) {
      const aa = a + dev, dx = Math.cos(aa) * d, dy = Math.sin(aa) * d;
      const moved = child.shapes.map((s) => moveShape(s, dx, dy));
      if (!moved.some((s) => g.shapes.some((t) => t.id !== headId && hit(s, t, 8)))) { shiftGroup(child, dx, dy); mergeGroup(g, child); return; }
    }
    place(g, child, rootId, a, headR, 1);
  }

  // Касание (2.4): голова из группы child касается участника из группы g; участник — в секторе её роли
  function contactPlace(g, child, okAnchor, stretch) {
    const l = contacts.find((c) => child.pos.has(c.from) && g.pos.has(c.to));
    if (!l) return false;
    for (let step = 0; step <= (stretch ? 14 : 0); step++) {
      if (step) {
        // отодвинуть участника (с его зависимыми) от его головы, чтобы освободить место для касания
        const F = g.pos.get(l.to), par = byId.get(l.to).parent, P = par && g.pos.get(par);
        if (!P) return false;
        const d = Math.hypot(F.x - P.x, F.y - P.y) || 1, ux = ((F.x - P.x) / d) * 12, uy = ((F.y - P.y) / d) * 12;
        const ids = new Set([l.to]);
        let grew = true;
        while (grew) { grew = false; for (const k of R.links) if (k.type !== 'contact' && ids.has(k.from) && !ids.has(k.to)) { ids.add(k.to); grew = true; } }
        for (const id of ids) { const p = g.pos.get(id); if (p) { p.x += ux; p.y += uy; } }
        g.shapes = g.shapes.map((s) => (s.id && ids.has(s.id) ? moveShape(s, ux, uy) : s));
      }
      if (tryContact(g, child, okAnchor, l)) return true;
    }
    return false;
  }
  // Опорная функция силуэта: насколько контур поля выдаётся в направлении (ux, uy)
  function support(id, ux, uy) {
    const f = byId.get(id), p = layoutBox(f);
    if (!f.word || f.spec === 'cte' || (f.fused && f.fused.length)) return p.r * 0.9;
    let m = -Infinity;
    for (const [x, y] of silhouette(f.word.sil, p.r, null, f.ess === 'rpv')) m = Math.max(m, x * ux + y * uy);
    return m;
  }
  // Луч из центра поля в направлении (ux, uy): где он в последний раз пересекает контур силуэта
  function reach(id, ux, uy) {
    const f = byId.get(id), p = layoutBox(f);
    if (!f.word || f.spec === 'cte' || (f.fused && f.fused.length)) return p.r * 0.85;
    const poly = silhouette(f.word.sil, p.r, null, f.ess === 'rpv');
    let best = 0;
    for (let i = 0; i < poly.length; i++) {
      const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length];
      const ex = bx - ax, ey = by - ay, den = ux * ey - uy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = (ax * ey - ay * ex) / den, s = (ax * uy - ay * ux) / den;
      if (t > best && s >= 0 && s <= 1) best = t;
    }
    return best || p.r * 0.8;
  }
  function tryContact(g, child, okAnchor, l) {
    const H = child.pos.get(l.from), F = g.pos.get(l.to);
    const base = (ROLE_ANGLE[l.role] ?? Math.PI) + Math.PI;
    const anchor0 = child.anchor || { x: H.x, y: H.y };
    // для вложения — сперва по часовой стрелке: рамка уходит от связки головы
    const order = okAnchor ? [8, 7, 6, 5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6, -7, -8] : [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8];
    for (const k of order) {
      const dev = k * (Math.PI / 36);   // шаг 5°, до ±40°
      const u = base + dev;
      // контуры соприкасаются: опорные функции силуэтов навстречу друг другу, плюс 1 px
      const dist = support(l.to, Math.cos(u), Math.sin(u)) + support(l.from, -Math.cos(u), -Math.sin(u)) + 1;
      const dx = F.x + Math.cos(u) * dist - H.x, dy = F.y + Math.sin(u) * dist - H.y;
      if (okAnchor && !okAnchor({ x: anchor0.x + dx, y: anchor0.y + dy })) continue;
      const moved = child.shapes.map((s) => moveShape(s, dx, dy));
      // с самим участником можно касаться и заходить на рамку — с прочими нельзя
      // исключение одно: сама голова (или рамка её вложения) и участник, которого она касается
      if (moved.some((s) => g.shapes.some((t) => !(t.id === l.to && (s.id === l.from || !s.id)) && hit(s, t, 8)))) continue;
      shiftGroup(child, dx, dy);
      mergeGroup(g, child);
      return true;
    }
    return false;
  }

  // ── строки ──
  const out = { fields: {}, frames: [], ops: [], links: [], seams: [], exprs: [], lines: [] };
  let y = 0;
  const lineGroups = R.lines.map((ln) => {
    const lg = emptyGroup();
    let x = 0;
    const cores = [];
    ln.cores.forEach((cid, j) => {
      const cg = clauseGroup(cid);
      if (j > 0 && !RB && contactPlace(lg, cg, null, true)) { x = bboxOf(lg.shapes).x1; return; }   // общий участник вместо вертикального шва
      const b = bboxOf(cg.shapes);
      const cgap = RB ? 30 : CLAUSE_GAP;
      const dx = j === 0 ? 0 : x + cgap - b.x0;
      shiftGroup(cg, dx, 0);
      if (j > 0) cores.push({ seamX: x + cgap / 2 });
      mergeGroup(lg, cg);
      x = bboxOf(lg.shapes).x1;
    });
    let expr = null;
    if (ln.expr) {
      const b = bboxOf(lg.shapes);
      expr = { x: b.x1 + 18 + 14, y: 0, r: 14, word: ln.expr.word };
      lg.shapes.push({ x: expr.x, y: 0, r: 14 });
    }
    return { lg, vseams: cores, expr };
  });
  let all;
  if (RB) all = ribbonAssemble(lineGroups);
  else {
    const widths = lineGroups.map(({ lg }) => bboxOf(lg.shapes));
    lineGroups.forEach(({ lg, vseams, expr }, i) => {
      const b = widths[i];
      const dx = -(b.x0 + b.x1) / 2;
      const dy = y - b.y0;
      shiftGroup(lg, dx, dy);
      if (expr) { expr.x += dx; expr.y += dy; out.exprs.push({ ...expr, line: i }); }
      const nb = bboxOf(lg.shapes);
      for (const v of vseams) out.seams.push({ kind: 'v', x0: v.seamX + dx, x1: v.seamX + dx, y0: nb.y0, y1: nb.y1, line: i });
      out.lines.push({ index: i, y0: nb.y0, y1: nb.y1, x0: nb.x0, x1: nb.x1 });
      for (const [k, v] of lg.pos) out.fields[k] = v;
      out.frames.push(...lg.frames);
      out.ops.push(...lg.ops);
      y = nb.y1 + LINE_GAP;
    });
    all = out.lines.length ? out.lines.reduce((b, l) => ({ x0: Math.min(b.x0, l.x0), x1: Math.max(b.x1, l.x1), y0: Math.min(b.y0, l.y0), y1: Math.max(b.y1, l.y1) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }) : { x0: 0, y0: 0, x1: 0, y1: 0 };
    // горизонтальные швы — во всю ширину листа, союз садится на шов
    R.lines.forEach((ln, i) => {
      if (i === R.lines.length - 1) return;
      const sy = (out.lines[i].y1 + out.lines[i + 1].y0) / 2;
      out.seams.push({ kind: 'h', x0: all.x0 - 20, x1: all.x1 + 20, y0: sy, y1: sy, line: i, connector: ln.seamAfter && ln.seamAfter.word ? ln.seamAfter.word : null });
    });
  }

  // Лента: высказывания подряд, черта ‖ между ними (союз садится на черту), перенос — между высказываниями.
  // dir 'v' — столбцами сверху вниз, чётные столбцы снизу вверх (бустрофедон): раскладка строится
  // в строку и поворачивается на 90° по часовой стрелке; знаки при этом не поворачиваются.
  function ribbonAssemble(groups) {
    const V = opt.dir === 'v', width = opt.width || 1400, SEP = 34, ROW_GAP = 30;
    const rows = [];
    let cur = null;
    groups.forEach((G, i) => {
      const b = bboxOf(G.lg.shapes), w = b.x1 - b.x0 + (i ? SEP : 0);
      if (!cur || (cur.items.length && cur.w + w > width)) { cur = { items: [], w: 0 }; rows.push(cur); }
      cur.items.push({ G, i, b }); cur.w += w;
    });
    let ry = 0;
    const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    rows.forEach((row, ri) => {
      const up = Math.max(...row.items.map((it) => -it.b.y0)), down = Math.max(...row.items.map((it) => it.b.y1));
      const base = V ? ry - down : ry + up;
      ry = V ? base - up - ROW_GAP : base + down + ROW_GAP;
      let x = 0;
      const pts = [], rects = [], segs = [], sents = [];
      for (const { G, i, b } of row.items) {
        if (i) {
          const bx = x + SEP / 2, prev = R.lines[i - 1];
          const sm = { kind: 'bar', x0: bx, x1: bx, y0: base - up, y1: base + down, line: i - 1, connector: prev.seamAfter && prev.seamAfter.word ? prev.seamAfter.word : null, cx: bx, cy: base - up - 12 };
          out.seams.push(sm); segs.push(sm);
          x += SEP;
        }
        const dx = x - b.x0, dy = base;
        shiftGroup(G.lg, dx, dy);
        for (const [k, v] of G.lg.pos) { out.fields[k] = v; pts.push(v); }
        out.frames.push(...G.lg.frames); rects.push(...G.lg.frames);
        out.ops.push(...G.lg.ops); pts.push(...G.lg.ops);
        if (G.expr) { const e = { ...G.expr, x: G.expr.x + dx, y: G.expr.y + dy, line: i }; out.exprs.push(e); pts.push(e); }
        const nb = bboxOf(G.lg.shapes);
        for (const v of G.vseams) { const sm = { kind: 'v', x0: v.seamX + dx, x1: v.seamX + dx, y0: nb.y0, y1: nb.y1, line: i }; out.seams.push(sm); segs.push(sm); }
        const ln = { index: i, ...nb }; out.lines.push(ln); sents.push(ln);
        x = nb.x1;
      }
      // бустрофедон: чётный столбец читается снизу вверх — отражение строки до поворота
      const mx = V && ri % 2 ? (X) => x - X : (X) => X;
      const rot = V ? (X, Y) => [-Y, mx(X)] : (X, Y) => [X, Y];
      for (const p of pts) [p.x, p.y] = rot(p.x, p.y);
      for (const q of [...rects, ...sents]) { const a = rot(q.x0, q.y0), c = rot(q.x1, q.y1); q.x0 = Math.min(a[0], c[0]); q.x1 = Math.max(a[0], c[0]); q.y0 = Math.min(a[1], c[1]); q.y1 = Math.max(a[1], c[1]); }
      for (const sm of segs) { [sm.x0, sm.y0] = rot(sm.x0, sm.y0); [sm.x1, sm.y1] = rot(sm.x1, sm.y1); if (sm.cx != null) { [sm.cx, sm.cy] = rot(sm.cx, sm.cy); if (V) sm.cx += 0; } }
      for (const q of sents) { box.x0 = Math.min(box.x0, q.x0); box.x1 = Math.max(box.x1, q.x1); box.y0 = Math.min(box.y0, q.y0); box.y1 = Math.max(box.y1, q.y1); }
    });
    out.ribbon = { dir: V ? 'v' : 'h', rows: rows.length };
    return box.x0 < Infinity ? box : { x0: 0, y0: 0, x1: 0, y1: 0 };
  }

  // связки: от центра головы к центру зависимого (или к краю рамки)
  const frameRect = new Map(out.frames.map((f) => [f.core, f]));
  for (const l of R.links) {
    const a = out.fields[l.from], b = out.fields[l.to];
    if (!a || !b) continue;
    const fr = frameRect.get(l.to);
    const toFrame = fr && fr.head === l.from && l.role !== 'alt';
    let x2 = b.x, y2 = b.y, r2 = b.r;
    if (toFrame) {
      const cx = (fr.x0 + fr.x1) / 2, cy = (fr.y0 + fr.y1) / 2;
      const p = rayRectExit(cx, cy, a.x, a.y, fr);
      x2 = p.x; y2 = p.y; r2 = 0;
    }
    // концы связки — на самом контуре силуэта по линии центров (от края до края), а не на круге
    const d = Math.hypot(x2 - a.x, y2 - a.y) || 1, ux = (x2 - a.x) / d, uy = (y2 - a.y) / d;
    const e1 = l.role === 'alt' ? undefined : reach(l.from, ux, uy);
    const e2 = l.role === 'alt' ? undefined : toFrame ? 0 : reach(l.to, -ux, -uy);
    out.links.push({ ...l, x1: a.x, y1: a.y, r1: l.role === 'alt' ? a.hw : a.r, x2, y2, r2: l.role === 'alt' ? b.hw : r2, e1, e2, toFrame: !!toFrame, touching: l.type === 'contact' ? contactGap(l, a, b) <= 3 : undefined, arc: RB && l.type === 'contact' && contactGap(l, a, b) > 3 });
  }
  // зазор между контурами при касании (опорные функции силуэтов)
  function contactGap(l, a, b) {
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
    return d - support(l.from, ux, uy) - support(l.to, -ux, -uy);
  }
  // хвостик прямой речи — к агенсу головы
  for (const f of out.frames) {
    if (f.register !== 'say') continue;
    const ag = R.links.find((l) => l.from === f.head && l.role === 'ag');
    if (ag && out.fields[ag.to]) f.tailTo = { x: out.fields[ag.to].x, y: out.fields[ag.to].y };
  }
  const ext = [...Object.values(out.fields).map((p) => ({ x0: p.x - p.r, x1: p.x + p.r, y0: p.y - p.r, y1: p.y + p.r })), ...out.frames, ...out.ops.map((o) => ({ x0: o.x - o.r - 4, x1: o.x + o.r + 4, y0: o.y - o.r, y1: o.y + o.r + RULER }))];
  out.bbox = ext.length ? bboxOf(ext) : { x0: -50, y0: -50, x1: 50, y1: 50 };
  out.bbox.x0 = Math.min(out.bbox.x0, all.x0 - 20); out.bbox.x1 = Math.max(out.bbox.x1, all.x1 + 20);
  return out;
}

// Точка выхода луча из центра прямоугольника к внешней точке
function rayRectExit(cx, cy, px, py, q) {
  const dx = px - cx, dy = py - cy;
  const tx = dx ? ((dx > 0 ? q.x1 : q.x0) - cx) / dx : Infinity;
  const ty = dy ? ((dy > 0 ? q.y1 : q.y0) - cy) / dy : Infinity;
  const t = Math.min(Math.abs(tx), Math.abs(ty));
  return { x: cx + dx * t, y: cy + dy * t };
}

// Проверка раскладки: поля не наезжают друг на друга и стоят в секторе своей роли
export function checkLayout(R, L) {
  const problems = [];
  const ids = Object.keys(L.fields);
  const frameOf = new Map(R.fields.map((f) => [f.id, f.frame]));
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = L.fields[ids[i]], b = L.fields[ids[j]];
      const fa = R.fields.find((f) => f.id === ids[i]), fb = R.fields.find((f) => f.id === ids[j]);
      const focusPair = (fa.focus && fa.parent === fb.id) || (fb.focus && fb.parent === fa.id) || R.links.some((l) => l.type === 'contact' && ((l.from === fa.id && l.to === fb.id) || (l.from === fb.id && l.to === fa.id)));
      if (!focusPair && Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 1) problems.push(`наложение ${ids[i]} и ${ids[j]}`);
    }
  }
  for (const o of L.ops) for (const id of ids) {
    const p = L.fields[id];
    if (Math.hypot(o.x - p.x, o.y - p.y) < o.r + p.r - 1) problems.push(`оператор над ${o.over} задевает ${id}`);
  }
  for (const f of L.frames) {
    for (const id of ids) {
      if (isInside(frameOf, id, f.id, R)) continue;
      if (R.links.some((l) => l.type === 'contact' && l.to === id && isInside(frameOf, l.from, f.id, R))) continue;   // участник касается головы вложения
      const p = L.fields[id];
      if (circleRect({ x: p.x, y: p.y, r: p.r }, f, -1)) problems.push(`поле ${id} заходит в рамку ${f.id}`);
    }
  }
  for (const l of R.links) {
    if (l.role === 'alt' || !(l.role in ROLE_ANGLE)) continue;
    const a = L.fields[l.from];
    if (l.type === 'contact') {
      const lk = L.links.find((x) => x.type === 'contact' && x.from === l.from && x.to === l.to);
      if (!lk || !lk.touching) problems.push(`касание ${l.from}–${l.to} не вышло: контуры не соприкасаются`);
    }
    const fr = L.frames.find((f) => f.core === l.to && f.head === l.from);
    const b = fr ? { x: (fr.x0 + fr.x1) / 2, y: (fr.y0 + fr.y1) / 2 } : L.fields[l.to];
    let d = Math.atan2(b.y - a.y, b.x - a.x) - ROLE_ANGLE[l.role];
    d = Math.atan2(Math.sin(d), Math.cos(d));
    if (Math.abs(d) > SECTOR_HALF + 1e-6) problems.push(`${l.to} вне сектора роли ${l.role} (${Math.round((d * 180) / Math.PI)}°)`);
  }
  return problems;
}
function isInside(frameOf, fieldId, frameId, R) {
  let f = frameOf.get(fieldId);
  const parent = new Map(R.frames.map((x) => [x.id, x.parent]));
  while (f) { if (f === frameId) return true; f = parent.get(f); }
  return false;
}

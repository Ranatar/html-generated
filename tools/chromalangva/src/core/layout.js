// Раскладка листа (§5): геометрия — это синтаксис. Без DOM.
// Ядро в центре строки; зависимые — по секторам ролей (запад — агенс, восток — пациенс,
// север — модификатор, юг — обстоятельство), несколько одной роли — веером в ±35°;
// дальность — по порядку близости; вложение — рамкой; строки — сверху вниз, через шов.
// Выход: { fields: {id: {x,y,r,hw,hh}}, frames, links, ops, seams, exprs, lines, bbox }

export const R0 = 46;                 // радиус поля неопределённого (ind) — норма листа
const GAP = 26;                       // зазор между полями
const FRAME_PAD = 16;                 // поля рамки вложения
const OP_R = 17;                      // радиус операторного поля
const FAN = (35 * Math.PI) / 180;     // веер одной роли
const LINE_GAP = 46;                  // промежуток между строками (шов — посередине)
const CLAUSE_GAP = 44;                // промежуток между сочинёнными ядрами (вертикальный шов)

// Ось роли: угол в системе холста (y вниз), север — вверх
export const ROLE_ANGLE = { ag: Math.PI, pt: 0, mod: -Math.PI / 2, circ: Math.PI / 2, rel: Math.PI / 4, caus: 0 };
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

export function layout(R) {
  const byId = new Map(R.fields.map((f) => [f.id, f]));
  const kids = new Map();
  for (const l of R.links) {
    if (l.role === 'alt') continue;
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
      const axis = ROLE_ANGLE[role] ?? Math.PI / 2;
      ls.forEach((l, k) => {
        const spread = ls.length > 1 ? -FAN + (2 * FAN * k) / (ls.length - 1) : 0;
        const a = axis + spread;
        const child = frameByCore.has(l.to) && byId.get(l.to).frame !== fd.frame ? frameGroup(frameByCore.get(l.to)) : subtree(l.to, scale * 0.85);
        place(g, child, l.to, a, box.r, childScale);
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
    if (ops.length) {
      const c = g.pos.get(coreId);
      // над ядром, выше всего, что над ядром по его вертикали
      let top = c.y - c.r;
      for (const s of g.shapes) {
        const q = s.r != null ? { x0: s.x - s.r, x1: s.x + s.r, y0: s.y - s.r } : s;
        const w = ops.length * (OP_R * 2 + 10);
        if (q.x1 > c.x - w / 2 && q.x0 < c.x + w / 2) top = Math.min(top, q.y0);
      }
      const y = top - 14 - OP_R;
      ops.forEach((o, k) => {
        const ox = c.x + (k - (ops.length - 1) / 2) * (OP_R * 2 + 10);
        g.ops.push({ ...o, x: ox, y, r: OP_R });
        g.shapes.push({ x: ox, y, r: OP_R, op: true });
      });
    }
    return g;
  }

  // Поставить группу зависимого по лучу a от головы: от ближней дальности наружу, пока не перестанет задевать
  function place(g, child, rootId, a, headR, scale) {
    const anchor = child.anchor || { x: child.pos.get(rootId).x, y: child.pos.get(rootId).y };
    shiftGroup(child, -anchor.x, -anchor.y);
    const cb = bboxOf(child.shapes);
    // ближняя дальность: голова + полуразмер зависимого по направлению + зазор
    const ext = Math.abs(Math.cos(a)) * Math.max(-cb.x0, cb.x1) + Math.abs(Math.sin(a)) * Math.max(-cb.y0, cb.y1);
    const halfAlong = child.anchor ? ext : Math.min(ext, (child.pos.get(rootId) || { r: 0 }).r);
    let d = headR + halfAlong + GAP * scale;
    const dx = Math.cos(a), dy = Math.sin(a);
    for (let iter = 0; iter < 400; iter++) {
      const moved = child.shapes.map((s) => moveShape(s, dx * d, dy * d));
      if (!moved.some((s) => g.shapes.some((t) => hit(s, t, 10)))) break;
      d += 6;
    }
    shiftGroup(child, dx * d, dy * d);
    mergeGroup(g, child);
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
      const b = bboxOf(cg.shapes);
      const dx = j === 0 ? 0 : x + CLAUSE_GAP - b.x0;
      shiftGroup(cg, dx, 0);
      if (j > 0) cores.push({ seamX: x + CLAUSE_GAP / 2 });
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
  const all = out.lines.length ? out.lines.reduce((b, l) => ({ x0: Math.min(b.x0, l.x0), x1: Math.max(b.x1, l.x1), y0: Math.min(b.y0, l.y0), y1: Math.max(b.y1, l.y1) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }) : { x0: 0, y0: 0, x1: 0, y1: 0 };
  // горизонтальные швы — во всю ширину листа, союз садится на шов
  R.lines.forEach((ln, i) => {
    if (i === R.lines.length - 1) return;
    const sy = (out.lines[i].y1 + out.lines[i + 1].y0) / 2;
    out.seams.push({ kind: 'h', x0: all.x0 - 20, x1: all.x1 + 20, y0: sy, y1: sy, line: i, connector: ln.seamAfter && ln.seamAfter.word ? ln.seamAfter.word : null });
  });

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
    out.links.push({ ...l, x1: a.x, y1: a.y, r1: l.role === 'alt' ? a.hw : a.r, x2, y2, r2: l.role === 'alt' ? b.hw : r2, toFrame: !!toFrame });
  }
  // хвостик прямой речи — к агенсу головы
  for (const f of out.frames) {
    if (f.register !== 'say') continue;
    const ag = R.links.find((l) => l.from === f.head && l.role === 'ag');
    if (ag && out.fields[ag.to]) f.tailTo = { x: out.fields[ag.to].x, y: out.fields[ag.to].y };
  }
  const ext = [...Object.values(out.fields).map((p) => ({ x0: p.x - p.r, x1: p.x + p.r, y0: p.y - p.r, y1: p.y + p.r })), ...out.frames, ...out.ops.map((o) => ({ x0: o.x - o.r, x1: o.x + o.r, y0: o.y - o.r, y1: o.y + o.r }))];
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
      if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 1) problems.push(`наложение ${ids[i]} и ${ids[j]}`);
    }
  }
  for (const o of L.ops) for (const id of ids) {
    const p = L.fields[id];
    if (Math.hypot(o.x - p.x, o.y - p.y) < o.r + p.r - 1) problems.push(`оператор над ${o.over} задевает ${id}`);
  }
  for (const f of L.frames) {
    for (const id of ids) {
      if (isInside(frameOf, id, f.id, R)) continue;
      const p = L.fields[id];
      if (circleRect({ x: p.x, y: p.y, r: p.r }, f, -1)) problems.push(`поле ${id} заходит в рамку ${f.id}`);
    }
  }
  for (const l of R.links) {
    if (l.role === 'alt' || !(l.role in ROLE_ANGLE)) continue;
    const a = L.fields[l.from];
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

// Раскладка изделия на плоскости: геометрия — это синтаксис (§5), поэтому положение
// каждого камня выводится из конструкции, а не задаётся рукой.
// Результат: { stones:[{st,x,y,r,rank}], gaps:[{x,y,r,id}], joins:[{op,x1,y1,x2,y2,via}],
//              groups:[{node,bbox}], bbox:{x0,y0,x1,y1} }

import { analyze } from './analyze.js';

export const R0 = 40;          // радиус камня ранга 1
const GAP = 14;                // зазор между соседями
const PHI = 0.618;

// Поле изделия (пластина подложки) выступает за камни на PLATE_M единиц — одинаково в SVG и в Витрине.
export const PLATE_M = 24;

// Точки крепления подвесных элементов: ушко и цепочка — сверху, капля — снизу, замки — слева и справа.
// На подложке крепят к краю пластины посередине; без подложки — к крайнему камню (к его оправе),
// при равенстве — к тому, что ближе к оси изделия.
export function hangPoints(L, ground) {
  const bb = L.bbox, cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
  if ((ground && ground !== 'none') || !L.stones.length) {
    const m = ground && ground !== 'none' ? PLATE_M : 0;
    return { top: { x: cx, y: bb.y0 - m }, bottom: { x: cx, y: bb.y1 + m }, left: { x: bb.x0 - m, y: cy }, right: { x: bb.x1 + m, y: cy }, onPlate: m > 0 };
  }
  const pick = (score) => L.stones.reduce((b, s) => {
    if (!b) return s;
    const d = score(s) - score(b);
    return d < -0.5 || (Math.abs(d) <= 0.5 && Math.abs(s.x - cx) < Math.abs(b.x - cx) - 0.5) ? s : b;
  }, null);
  const t = pick(s => s.y - s.r), b = pick(s => -(s.y + s.r)), l = pick(s => s.x - s.r), r = pick(s => -(s.x + s.r));
  const e = 1.08; // край оправы
  return { top: { x: t.x, y: t.y - t.r * e }, bottom: { x: b.x, y: b.y + b.r * e }, left: { x: l.x - l.r * e, y: l.y }, right: { x: r.x + r.r * e, y: r.y }, onPlate: false };
}

export function rankScale(rank) { return Math.max(0.3, Math.pow(PHI, Math.max(0, (rank || 1) - 1)) * (rank > 1 ? 0.92 : 1)); }

export function layout(u, info = analyze(u)) {
  const L = { stones: [], gaps: [], joins: [], groups: [], rings: [], paves: [], dividers: [], insets: [], counters: [] };
  const res = place(u.body, 1, info, L, 0);
  shift(res, -cx(res.bbox), -cy(res.bbox));
  L.bbox = res.bbox;
  pinJoins(L);
  return L;
}

// Соединение связывает две единицы, а металл кладут между двумя ближайшими их камнями: если единица —
// группа, кольцо или розетка, линия от края до края рамок может уйти в пустоту. Поэтому после
// раскладки концы каждого соединения переносятся на края ближайшей пары камней (sa, sb).
function stonesOf(p) { return p.st ? [p] : (p.members || []).filter(m => m.st); }
function pinJoins(L) {
  for (const j of L.joins) {
    const pair = j.__pair || j.refs;
    if (!pair) continue;
    const A = stonesOf(pair[0]), B = stonesOf(pair[1]);
    let best = null, bd = Infinity;
    for (const a of A) for (const b of B) {
      if (a === b) continue;
      const d = Math.hypot(b.x - a.x, b.y - a.y) - a.r - b.r;
      if (d < bd) { bd = d; best = [a, b]; }
    }
    if (!best) continue;
    const [a, b] = best, l = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / l, uy = (b.y - a.y) / l;
    j.x1 = a.x + ux * a.r; j.y1 = a.y + uy * a.r; j.x2 = b.x - ux * b.r; j.y2 = b.y - uy * b.r;
    j.sa = a; j.sb = b;
  }
}

// Гнездо (§5.8): вставки лежат внутри носителя. Если старшая вставка одна — она в средине,
// остальные — по кругу на половине радиуса, первая — сверху. Размер — по рангу, но не больше гнезда.
function placeInlays(n, o, info, L, out) {
  const gs = n.inlays.map(g => ({ g, rank: info.effRank.get(g.id) || g.rank || o.rank + 1 }));
  const top = Math.min(...gs.map(x => x.rank));
  const centre = gs.filter(x => x.rank === top).length === 1 && gs.length > 1 ? gs.find(x => x.rank === top) : (gs.length === 1 ? gs[0] : null);
  const ring = gs.filter(x => x !== centre);
  const scaleOf = (rk) => Math.min(1, rankScale(rk) / rankScale(o.rank));
  if (centre) {
    const s = { st: centre.g, x: 0, y: 0, r: o.r * 0.26 * Math.max(0.6, scaleOf(centre.rank) / scaleOf(top)), rank: centre.rank, inlayOf: o };
    L.stones.push(s); out.members.push(s);
  }
  ring.forEach((x, k) => {
    const a = -Math.PI / 2 + k * 2 * Math.PI / ring.length;
    const rr = o.r * (centre ? 0.5 : (ring.length > 1 ? 0.42 : 0));
    const s = { st: x.g, x: Math.cos(a) * rr, y: Math.sin(a) * rr, r: o.r * (centre ? 0.15 : 0.2) * Math.max(0.6, Math.min(1.4, scaleOf(x.rank) / scaleOf(top))), rank: x.rank, inlayOf: o };
    L.stones.push(s); out.members.push(s);
  });
}

// Каждый place возвращает { bbox, members:[объекты с x,y для сдвига], anchor:{x,y,r} }
function place(n, scale, info, L, depth) {
  switch (n.type) {
    case 'stone': {
      const rank = info.effRank.get(n.id) || n.rank || 1;
      const r = R0 * scale;
      const o = { st: n, x: 0, y: 0, r, rank };
      L.stones.push(o);
      const out = { bbox: { x0: -r, y0: -r, x1: r, y1: r }, members: [o], anchor: o };
      if (n.inlays && n.inlays.length) placeInlays(n, o, info, L, out);
      return withCadence(n, out, scale, info, L, depth);
    }
    case 'gap': {
      const o = { id: n.id, x: 0, y: 0, r: R0 * scale * 0.8 };
      L.gaps.push(o);
      return { bbox: { x0: -o.r, y0: -o.r, x1: o.r, y1: o.r }, members: [o], anchor: o };
    }
    case 'pave': {
      const r = R0 * scale * 0.34;
      const cells = hexCells(n.n, r * 2.15);
      const objs = cells.map(([x, y], k) => ({ st: n.stone, x, y, r, rank: n.stone.rank || 1, paveIndex: k, pave: n }));
      L.stones.push(...objs);
      const ext = Math.max(...cells.map(([x, y]) => Math.hypot(x, y))) + r;
      const frame = { node: n, x: 0, y: 0, r: ext + 6 };
      L.paves.push(frame);
      const out = { bbox: { x0: -ext, y0: -ext, x1: ext, y1: ext }, members: objs.concat([frame]), anchor: { x: 0, y: 0, r: ext } };
      return withCadence(n, out, scale, info, L, depth);
    }
    case 'rosette': {
      const c = place(n.center, scale, info, L, depth + 1);
      const rankOf = (ray) => info.effRank.get(ray.id) || ownRankOf(ray) || 2;
      const rays = n.rays.map(ray => place(ray, scale * rankScale(rankOf(ray)), info, L, depth + 1));
      const rc = half(c.bbox);
      // лучи разного ранга ложатся на разные орбиты — изнутри наружу в порядке записи:
      // какой ранг встретился в списке раньше, та орбита и ближе к центру (§5.2)
      const orbitRanks = [...new Set(n.rays.map(rankOf))];
      let inner = rc + GAP * 1.6, R = 0, ext = rc;
      const orbits = orbitRanks.map(rk => ({ rk, idx: n.rays.map((r, i) => (rankOf(r) === rk ? i : -1)).filter(i => i >= 0) }));
      orbits.forEach((ob, oi) => {
        const k = ob.idx.length;
        const rmax = Math.max(...ob.idx.map(i => half(rays[i].bbox)));
        const Ro = Math.max(inner + rmax, k > 1 ? (rmax * 2 + GAP) / (2 * Math.sin(Math.PI / k)) : 0);
        ob.R = Ro; ob.k = k;
        inner = Ro + rmax + GAP * 1.4;
        ext = Math.max(ext, Ro + rmax);
        R = Ro;
      });
      // внешняя орбита — как прежде; каждая внутренняя сдвинута на полшага от следующей внешней
      let base = null;
      for (let oi = orbits.length - 1; oi >= 0; oi--) {
        const ob = orbits[oi];
        const step = 2 * Math.PI / ob.k;
        const start = base == null ? -Math.PI / 2 - (ob.k % 2 === 0 ? Math.PI / ob.k : 0) : base + Math.PI / ob.k;
        base = start;
        ob.idx.forEach((ri, j) => {
          const a = start + j * step;
          shift(rays[ri], Math.cos(a) * ob.R - cx(rays[ri].bbox), Math.sin(a) * ob.R - cy(rays[ri].bbox));
          for (const m of rays[ri].members) if (m.st && m.st.cut === 'raw') m.rot = a * 180 / Math.PI + 90;
        });
      }
      shift(c, -cx(c.bbox), -cy(c.bbox));
      const out = { bbox: { x0: -ext, y0: -ext, x1: ext, y1: ext }, members: c.members.concat(...rays.map(x => x.members)), anchor: c.anchor };
      L.rings.push({ kind: 'rosette', node: n, x: 0, y: 0, R, member: out });
      out.members.push(L.rings[L.rings.length - 1]);
      return withCadence(n, out, scale, info, L, depth);
    }
    case 'axial': {
      const parts = [n.a, n.m, n.b].map(p => place(p, scale * (p === n.m ? 1 : 0.85), info, L, depth + 1));
      const w = parts.map(p => p.bbox.x1 - p.bbox.x0);
      const half0 = Math.max(w[0], w[2]);
      const xs = [-(w[1] / 2 + GAP * 1.6 + half0 / 2), 0, (w[1] / 2 + GAP * 1.6 + half0 / 2)];
      parts.forEach((p, i) => shift(p, xs[i] - cx(p.bbox), -cy(p.bbox)));
      for (let i = 0; i < 2; i++) { const j = Object.assign({ op: { kind: 'axis' } }, edgeLine(parts[i], parts[i + 1])); L.joins.push(j); parts[i].members.push(j); j.__pair = [parts[i], parts[i + 1]]; }
      if (n.counter) {
        const k = { x1: cx(parts[0].bbox), y1: parts[0].bbox.y0 - 6, x2: cx(parts[2].bbox), y2: parts[2].bbox.y0 - 6, peak: Math.min(parts[0].bbox.y0, parts[1].bbox.y0, parts[2].bbox.y0) - 26 };
        L.counters.push(k); parts[0].members.push(k);
      }
      const out = merge(parts);
      if (n.counter) out.bbox.y0 = Math.min(out.bbox.y0, L.counters[L.counters.length - 1].peak - 16);
      out.anchor = parts[1].anchor;
      return withCadence(n, out, scale, info, L, depth);
    }
    case 'marshal': {
      const parts = n.parts.map((p, k) => place(p, n.mode === 'pretence' && k === 1 ? scale * 0.5 : scale, info, L, depth + 1));
      if (n.mode === 'impale') {
        const g = GAP * 3;
        shift(parts[0], -parts[0].bbox.x1 - g / 2, -cy(parts[0].bbox));
        shift(parts[1], -parts[1].bbox.x0 + g / 2, -cy(parts[1].bbox));
        const h = Math.max(parts[0].bbox.y1 - parts[0].bbox.y0, parts[1].bbox.y1 - parts[1].bbox.y0) / 2 + GAP;
        const d = { x1: 0, y1: -h, x2: 0, y2: h }; L.dividers.push(d);
      } else if (n.mode === 'quarter') {
        const w = Math.max(...parts.map(p => p.bbox.x1 - p.bbox.x0)) + GAP * 3, h = Math.max(...parts.map(p => p.bbox.y1 - p.bbox.y0)) + GAP * 3;
        parts.forEach((p, k) => shift(p, (k % 2 ? w / 2 : -w / 2) - cx(p.bbox), (k < 2 ? -h / 2 : h / 2) - cy(p.bbox)));
        L.dividers.push({ x1: 0, y1: -h, x2: 0, y2: h }, { x1: -w, y1: 0, x2: w, y2: 0 });
      } else {
        shift(parts[0], -cx(parts[0].bbox), -cy(parts[0].bbox));
        const ih = parts[1].bbox.y1 - parts[1].bbox.y0;
        shift(parts[1], -cx(parts[1].bbox), parts[0].bbox.y1 - ih * 0.35 - cy(parts[1].bbox));
        const ins = { node: n.parts[1], bbox: Object.assign({}, parts[1].bbox), x: 0, y: 0 }; L.insets.push(ins); parts[1].members.push(ins);
      }
      const out = merge(parts);
      out.anchor = parts[0].anchor;
      return out;
    }
    case 'ring': {
      const items = n.seq.items.map(it => place(it, scale * rankScale(info.effRank.get(it.id) || 1) / rankScale(minRank(n.seq, info)), info, L, depth + 1));
      const sizes = items.map(it => half(it.bbox));
      const circ = sizes.reduce((s, x) => s + 2.3 * x + GAP * 1.6, 0);
      const span = n.open ? Math.PI * 2 * (300 / 360) : Math.PI * 2;
      const R = Math.max(R0 * scale * 1.2, circ / span);
      const k = items.length;
      const step = n.open ? span / Math.max(1, k - 1) : span / k;
      const start = n.open ? -Math.PI / 2 - span / 2 + Math.PI : -Math.PI / 2;
      items.forEach((it, i) => {
        const a = start + i * step;
        shift(it, Math.cos(a) * R - cx(it.bbox), Math.sin(a) * R - cy(it.bbox));
      });
      // звенья кольца — соединения между соседями (и замыкание у замкнутого)
      for (let i = 0; i < k - 1; i++) pushJoin(L, n.seq.ops[i], items[i], items[i + 1], 'ring', n.seq.id, i);
      if (!n.open && k > 2) { const j = Object.assign({ op: { kind: 'ringclose' } }, edgeLine(items[k - 1], items[0])); L.joins.push(j); items[k - 1].members.push(j); j.__pair = [items[k - 1], items[0]]; }
      const ext = R + Math.max(...sizes);
      const ring = { kind: n.open ? 'ringOpen' : 'ring', node: n, x: 0, y: 0, R, span, start };
      L.rings.push(ring);
      const out = { bbox: { x0: -ext, y0: -ext, x1: ext, y1: ext }, members: [].concat(...items.map(x => x.members), [ring]), anchor: { x: 0, y: 0, r: ext } };
      return withCadence(n, out, scale, info, L, depth);
    }
    case 'seq': {
      const mr = rankScale(minRank(n, info));
      const inner = n.items.map(it => place(it, scale * rankScale(info.effRank.get(it.id) || 1) / mr, info, L, depth + 1));
      if (n.geo === 'stack') {
        // снизу вверх: первый внизу
        let y = 0;
        inner.forEach((it, i) => {
          const h = it.bbox.y1 - it.bbox.y0;
          shift(it, -cx(it.bbox), y - it.bbox.y1);
          y -= h + GAP;
        });
      } else if (n.geo === 'spiral') {
        // архимедова спираль: первый в центре, дальше — по виткам наружу
        let theta = 0;
        const a = (R0 * scale) * 0.55;
        let prev = null;
        inner.forEach((it, i) => {
          if (i === 0) { shift(it, -cx(it.bbox), -cy(it.bbox)); prev = it; return; }
          const need = half(prev.bbox) + half(it.bbox) + GAP;
          // шагаем по углу, пока точка не отойдёт от предыдущей на нужное расстояние
          let x, y, guard = 0;
          do {
            theta += 0.08;
            const r = a * (1.6 + theta);
            x = Math.cos(theta - Math.PI / 2) * r; y = Math.sin(theta - Math.PI / 2) * r;
            guard++;
          } while (Math.hypot(x - cx(prev.bbox), y - cy(prev.bbox)) < need && guard < 2000);
          shift(it, x - cx(it.bbox), y - cy(it.bbox));
          prev = it;
        });
      } else {
        let x = 0;
        inner.forEach(it => {
          const w = it.bbox.x1 - it.bbox.x0;
          shift(it, x - it.bbox.x0, -cy(it.bbox));
          x += w + GAP;
        });
      }
      for (let i = 0; i < inner.length - 1; i++) pushJoin(L, n.ops[i], inner[i], inner[i + 1], n.geo, n.id, i);
      const out = merge(inner);
      const h = info.seqHead.get(n.id);
      out.anchor = h != null ? inner[h].anchor : inner[0].anchor;
      if (n.group) {
        const g = { node: n, bbox: Object.assign({}, out.bbox), x: 0, y: 0 };
        L.groups.push(g);
        out.members.push(g);
      }
      return withCadence(n, out, scale, info, L, depth);
    }
  }
  return { bbox: { x0: 0, y0: 0, x1: 0, y1: 0 }, members: [], anchor: { x: 0, y: 0, r: 0 } };
}

function withCadence(n, out, scale, info, L, depth) {
  if (!n.cadence) return out;
  const r = R0 * scale * 0.28;
  const o = { st: n.cadence, x: out.bbox.x1 + r * 0.2, y: out.bbox.y1 + r * 0.2, r, rank: 9, cadence: true };
  L.stones.push(o);
  L.joins.push({ op: { kind: 'join', join: '-' }, x1: out.bbox.x1 - r * 0.6, y1: out.bbox.y1 - r * 0.6, x2: o.x - r * 0.7, y2: o.y - r * 0.7, refs: [out, o] });
  const j = L.joins[L.joins.length - 1];
  out.members.push(o, j);
  out.bbox = { x0: out.bbox.x0, y0: out.bbox.y0, x1: o.x + r, y1: o.y + r };
  return out;
}

function pushJoin(L, op, A, B, geo, seqId, k) {
  if (!op) return;
  const line = edgeLine(A, B);
  const j = Object.assign({ op, geo, seqId, k }, line);
  L.joins.push(j);
  A.members.push(j);   // двигается вместе с левой единицей — затем поправим общей сдвижкой
  j.__pair = [A, B];
}

function ownRankOf(n) { return n.rank != null ? n.rank : (n.type === 'stone' ? n.rank : null); }
function minRank(q, info) { const rs = q.items.filter(x => x.type !== 'gap').map(it => info.effRank.get(it.id) || 1); return rs.length ? Math.min(...rs) : 1; }

function edgeLine(A, B) {
  const a = A.anchor, b = B.anchor;
  const ax = cx(A.bbox), ay = cy(A.bbox), bx = cx(B.bbox), by = cy(B.bbox);
  const d = Math.hypot(bx - ax, by - ay) || 1;
  const ux = (bx - ax) / d, uy = (by - ay) / d;
  const ra = rayExit(A.bbox, ux, uy), rb = rayExit(B.bbox, -ux, -uy);
  return { x1: ax + ux * ra, y1: ay + uy * ra, x2: bx - ux * rb, y2: by - uy * rb };
}

// расстояние от центра прямоугольника до его края вдоль направления, с поправкой на округлость
function rayExit(b, ux, uy) {
  const hw = (b.x1 - b.x0) / 2, hh = (b.y1 - b.y0) / 2;
  const tx = Math.abs(ux) > 1e-6 ? hw / Math.abs(ux) : Infinity;
  const ty = Math.abs(uy) > 1e-6 ? hh / Math.abs(uy) : Infinity;
  return Math.min(tx, ty, Math.hypot(hw, hh)) * (Math.min(hw, hh) / Math.max(hw, hh) > 0.8 ? 0.98 : 1);
}

function hexCells(n, d) {
  const out = [[0, 0]];
  for (let ring = 1; out.length < n; ring++) {
    for (let side = 0; side < 6 && out.length < n; side++) {
      for (let k = 0; k < ring && out.length < n; k++) {
        const a0 = Math.PI / 3 * side, a1 = Math.PI / 3 * (side + 1);
        const x0 = Math.cos(a0) * ring * d, y0 = Math.sin(a0) * ring * d;
        const x1 = Math.cos(a1) * ring * d, y1 = Math.sin(a1) * ring * d;
        out.push([x0 + (x1 - x0) * k / ring, y0 + (y1 - y0) * k / ring]);
      }
    }
  }
  return out;
}

function merge(parts) {
  const bb = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const p of parts) { bb.x0 = Math.min(bb.x0, p.bbox.x0); bb.y0 = Math.min(bb.y0, p.bbox.y0); bb.x1 = Math.max(bb.x1, p.bbox.x1); bb.y1 = Math.max(bb.y1, p.bbox.y1); }
  return { bbox: bb, members: [].concat(...parts.map(p => p.members)) };
}

function shift(o, dx, dy) {
  if (!dx && !dy) return;
  const seen = new Set();
  for (const m of o.members) {
    if (seen.has(m)) continue;
    seen.add(m);
    if (m.x != null && m.x1 == null) { m.x += dx; m.y += dy; }
    if (m.x1 != null) { m.x1 += dx; m.y1 += dy; m.x2 += dx; m.y2 += dy; }
    if (m.bbox && !m.members) { m.bbox.x0 += dx; m.bbox.x1 += dx; m.bbox.y0 += dy; m.bbox.y1 += dy; }
  }
  o.bbox.x0 += dx; o.bbox.x1 += dx; o.bbox.y0 += dy; o.bbox.y1 += dy;
  if (o.anchor && !o.members.includes(o.anchor)) { o.anchor.x += dx; o.anchor.y += dy; }
}

function cx(b) { return (b.x0 + b.x1) / 2; }
function cy(b) { return (b.y0 + b.y1) / 2; }
function half(b) { return Math.max(b.x1 - b.x0, b.y1 - b.y0) / 2; }

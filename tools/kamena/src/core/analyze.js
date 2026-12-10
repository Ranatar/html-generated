// Структурный разбор дерева: действующие ранги, вершины, зависимые, нагрузка, порядок чтения.
// Ничего не знает об отрисовке; результат используют validate, read, describe, translate и раскладка.

import { LEX } from '../data/lexicon.js';

// Камни-«головы» узла: на кого ложится нагрузка, если узел — вершина или несущий.
export function headStones(n, info) {
  switch (n.type) {
    case 'stone': return [n];
    case 'pave': return [n.stone];
    case 'gap': return [];
    case 'rosette': return headStones(n.center, info);
    case 'axial': return headStones(n.m, info);
    case 'marshal': return n.mode === 'impale' ? n.parts.flatMap(p => headStones(p, info)) : headStones(n.parts[0], info);
    case 'ring': return seqHeads(n.seq, info);
    case 'seq': return seqHeads(n, info);
    default: return [];
  }
}

function seqHeads(q, info) {
  const h = info.seqHead.get(q.id);
  if (h != null) return headStones(q.items[h], info);
  return q.items.flatMap(x => headStones(x, info)); // паратаксис: нагрузку делят все
}

// Ранг единицы внутри конструкции: у группы — её собственный, у прочих — ранг их головы.
function ownRank(n) {
  if (n.type === 'stone') return n.rank;
  if (n.type === 'seq' && n.group) return n.rank;
  if (n.type === 'pave') return n.stone.rank;
  if (n.type === 'rosette') return ownRank(n.center);
  return null;
}

export function analyze(u) {
  const info = {
    stones: [],            // { stone, path, parent, role, depth }
    byId: new Map(),       // id камня → запись
    seqHead: new Map(),    // id последовательности → индекс вершины (или нет — паратаксис)
    effRank: new Map(),    // id единицы → действующий ранг
    ties: [],              // последовательности с двумя вершинами
    deps: new Map(),       // id камня → число зависимых
    joins: [],             // { op, left, right, seqId, geo }
    order: [],             // камни в порядке чтения
    readingDirection: null,
    constructions: [],     // { node, kind }
  };

  function addDep(headNode, count) {
    for (const st of headStones(headNode, info)) info.deps.set(st.id, (info.deps.get(st.id) || 0) + count);
  }

  function walk(n, ctx) {
    switch (n.type) {
      case 'stone': {
        const rec = { stone: n, ctx, path: ctx.path };
        info.stones.push(rec); info.byId.set(n.id, rec);
        if (n.inlays && n.inlays.length) {
          // гнездо (§5.8): вставки — зависимые носителя, по умолчанию на ранг младше его
          info.constructions.push({ node: n, kind: 'inlay' });
          const hostRank = info.effRank.get(n.id) || n.rank || 1;
          n.inlays.forEach((g, k) => {
            info.effRank.set(g.id, g.rank != null ? g.rank : hostRank + 1);
            const grec = { stone: g, ctx: Object.assign({}, ctx, { role: 'inlay', host: n, index: k, path: ctx.path + '⊚' + k }), path: ctx.path + '⊚' + k };
            info.stones.push(grec); info.byId.set(g.id, grec);
          });
          addDep(n, n.inlays.length);
        }
        if (n.cadence) walkCadence(n);
        return;
      }
      case 'gap': return;
      case 'pave': {
        info.constructions.push({ node: n, kind: 'pave' });
        const rec = { stone: n.stone, ctx: Object.assign({}, ctx, { pave: n }), path: ctx.path };
        info.stones.push(rec); info.byId.set(n.stone.id, rec);
        if (n.cadence) walkCadence(n);
        return;
      }
      case 'rosette':
        info.constructions.push({ node: n, kind: 'rosette' });
        walk(n.center, Object.assign({}, ctx, { role: 'center', path: ctx.path + '⊙' }));
        n.rays.forEach((r, k) => walk(r, Object.assign({}, ctx, { role: 'ray', path: ctx.path + '⊙' + k })));
        addDep(n.center, n.rays.length);
        if (n.cadence) walkCadence(n);
        return;
      case 'marshal':
        info.constructions.push({ node: n, kind: n.mode });
        n.parts.forEach((p, k) => walk(p, Object.assign({}, ctx, { role: 'part', part: k, path: ctx.path + '§' + k })));
        return;
      case 'axial':
        info.constructions.push({ node: n, kind: 'axial' });
        walk(n.a, Object.assign({}, ctx, { role: 'thesis', axial: n, side: 'a', path: ctx.path + '∣a' }));
        walk(n.m, Object.assign({}, ctx, { role: 'mediator', path: ctx.path + '∣m' }));
        walk(n.b, Object.assign({}, ctx, { role: 'antithesis', axial: n, side: 'b', path: ctx.path + '∣b' }));
        addDep(n.m, 2);
        if (n.cadence) walkCadence(n);
        return;
      case 'ring':
        info.constructions.push({ node: n, kind: n.open ? 'ringOpen' : 'ring' });
        walkSeq(n.seq, Object.assign({}, ctx, { ring: n }));
        if (n.cadence) walkCadence(n);
        return;
      case 'seq':
        walkSeq(n, ctx);
        if (n.cadence) walkCadence(n);
        return;
    }
  }

  function walkCadence(n) {
    const rec = { stone: n.cadence, ctx: { role: 'cadence', of: n, path: 'cad' }, path: 'cad' };
    info.stones.push(rec); info.byId.set(n.cadence.id, rec);
  }

  function walkSeq(q, ctx) {
    if (!ctx.ring) info.constructions.push({ node: q, kind: q.geo });
    // действующие ранги: пропущенный ранг равен рангу соседа слева, первый — первому явному
    const own = q.items.map(ownRank);
    const firstExplicit = own.find(r => r != null);
    const eff = [];
    for (let k = 0; k < own.length; k++) eff[k] = own[k] != null ? own[k] : (k > 0 ? eff[k - 1] : (firstExplicit != null ? firstExplicit : 1));
    q.items.forEach((it, k) => info.effRank.set(it.id, eff[k]));
    const real = q.items.map((it, k) => it.type === 'gap' ? null : eff[k]).filter(r => r != null);
    const allEqual = real.every(r => r === real[0]);
    if (!allEqual) {
      const min = Math.min(...real);
      const idx = q.items.map((it, k) => (it.type !== 'gap' && eff[k] === min ? k : -1)).filter(k => k >= 0);
      if (idx.length > 1) info.ties.push({ seq: q, rank: min, idx });
      info.seqHead.set(q.id, idx[0]);
    }
    q.items.forEach((it, k) => walk(it, Object.assign({}, ctx, {
      role: ctx.ring ? 'ring' : q.geo, seq: q, index: k, path: ctx.path + '/' + k, ring: undefined, inRing: ctx.ring || ctx.inRing,
    })));
    // нагрузка от гипотаксиса
    if (info.seqHead.has(q.id)) {
      const h = info.seqHead.get(q.id);
      addDep(q.items[h], q.items.filter((it, k) => k !== h && it.type !== 'gap').length);
    }
    // соединения
    q.ops.forEach((op, k) => {
      if (op.kind !== 'join') return;
      const L = q.items[k], R = q.items[k + 1];
      info.joins.push({ op, left: L, right: R, seq: q });
      if (op.join === '-') {
        // подчиняется тот, у кого ранг ниже по старшинству (больше число); при равенстве — правый
        const rl = eff[k], rr = eff[k + 1];
        const head = rr < rl ? R : L;
        addDep(head, 1);
      }
    });
  }

  walk(u.body, { path: '', role: 'root' });

  // Порядок чтения: вертикаль снизу вверх совпадает с порядком записи; розетка — центр, затем лучи.
  info.order = info.stones.filter(r => r.ctx.role !== 'cadence').map(r => r.stone);
  info.readingDirection = u.anchor === '↥' ? 'from-bail' : u.anchor === '⟐' ? 'from-clasp' : 'timeless';

  // нагрузка
  for (const rec of info.stones) {
    const d = info.deps.get(rec.stone.id) || 0;
    rec.dependents = d;
    rec.load = d > 0;
  }

  // вершина всего высказывания
  info.vertex = headStones(u.body, info);
  info.hypotactic = info.seqHead.size > 0 || info.constructions.some(c => c.kind === 'rosette' || c.kind === 'axial');
  info.marshal = u.body.type === 'marshal' ? u.body.mode : null;
  return info;
}

export function lex(st) { return LEX[st.mat] || null; }

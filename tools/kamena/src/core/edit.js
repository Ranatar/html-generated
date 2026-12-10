// Правка дерева высказывания: чистые функции. Каждая принимает дерево и возвращает новое
// (входное не меняется); идентификаторы узлов сохраняются, чтобы выбор не терялся.

import { newId } from './parse.js';
import { LEX } from '../data/lexicon.js';

export function clone(u) { return JSON.parse(JSON.stringify(u)); }

// Поиск узла: { node, parent, key, index } — key: 'body' | 'items' | 'rays' | 'center' | 'a' | 'm' | 'b' | 'stone' | 'cadence' | 'seq'
export function find(u, id) {
  let hit = null;
  const visit = (n, parent, key, index) => {
    if (!n || hit) return;
    if (n.id === id) { hit = { node: n, parent, key, index }; return; }
    if (n.cadence) visit(n.cadence, n, 'cadence', null);
    if (n.inlays) n.inlays.forEach((x, i) => visit(x, n, 'inlays', i));
    switch (n.type) {
      case 'seq': n.items.forEach((x, i) => visit(x, n, 'items', i)); break;
      case 'ring': visit(n.seq, n, 'seq', null); break;
      case 'rosette': visit(n.center, n, 'center', null); n.rays.forEach((x, i) => visit(x, n, 'rays', i)); break;
      case 'axial': visit(n.a, n, 'a', null); visit(n.m, n, 'm', null); visit(n.b, n, 'b', null); break;
      case 'pave': visit(n.stone, n, 'stone', null); break;
      case 'marshal': n.parts.forEach((x, i) => visit(x, n, 'parts', i)); break;
    }
  };
  visit(u.body, u, 'body', null);
  return hit;
}

function setChild(parent, key, index, value) {
  if (index != null) parent[key][index] = value;
  else parent[key] = value;
}

export function makeStone(mat, over = {}) {
  const e = LEX[mat];
  return Object.assign({
    type: 'stone', id: newId(), mat,
    color: e && e.colors ? e.colors[0] : null,
    cut: e ? e.defaultCut : 'cab',
    orient: { flip: '↑', axis: null, tremble: false },
    setting: 'bez', rank: null,
  }, over);
}

// Камень сменил вид: огранка и цвет приводятся к допустимым для нового вида.
export function setMaterial(u, id, mat) {
  const v = clone(u), h = find(v, id);
  if (!h || h.node.type !== 'stone') return v;
  const st = h.node, e = LEX[mat];
  st.mat = mat;
  if (e) {
    if (!e.cuts.includes(st.cut)) st.cut = e.defaultCut;
    if (e.colors) { if (!e.colors.includes(st.color)) st.color = e.colors[0]; } else st.color = null;
    if (st.orient.axis && (!e.pleo || !e.pleo[st.orient.axis])) st.orient.axis = null;
  }
  return v;
}

export function setStone(u, id, patch) {
  const v = clone(u), h = find(v, id);
  if (!h) return v;
  const st = h.node.type === 'pave' ? h.node.stone : h.node;
  for (const k of Object.keys(patch)) {
    if (k === 'orient') st.orient = Object.assign({}, st.orient, patch.orient);
    else st[k] = patch[k];
  }
  return v;
}

export function setNode(u, id, patch) {
  const v = clone(u), h = find(v, id);
  if (h) Object.assign(h.node, patch);
  return v;
}

export function setFrame(u, patch) { const v = clone(u); Object.assign(v.frame, patch); return v; }
export function setAnchor(u, anchor) { const v = clone(u); v.anchor = anchor || null; return v; }
export function setTerminator(u, t) { const v = clone(u); v.terminator = t || null; return v; }

// Геометрия последовательности: меняются все геометрические операторы.
export function setGeo(u, seqId, geo) {
  const v = clone(u), h = find(v, seqId);
  if (!h || h.node.type !== 'seq') return v;
  h.node.geo = geo;
  return v;
}

export function setOp(u, seqId, k, op) {
  const v = clone(u), h = find(v, seqId);
  const q = h && (h.node.type === 'seq' ? h.node : h.node.type === 'ring' ? h.node.seq : null);
  if (!q || !q.ops[k]) return v;
  q.ops[k] = op;
  return v;
}

// Ближайшая объемлющая последовательность (или кольцо) для узла.
export function container(u, id) {
  const h = find(u, id);
  if (!h) return null;
  if (h.key === 'items') return h.parent;
  return null;
}

// Вставить узел после данного (в его последовательность); если родитель — не последовательность,
// узел оборачивается в линию.
export function insertAfter(u, id, node, op = { kind: 'geo', geo: 'line' }) {
  const v = clone(u);
  const h = id ? find(v, id) : null;
  if (!h) {
    // в конец верхнего уровня
    return appendTop(v, node, op);
  }
  if (h.key === 'items') {
    h.parent.items.splice(h.index + 1, 0, node);
    h.parent.ops.splice(h.index, 0, opFor(h.parent, op));
    return v;
  }
  if (h.key === 'cadence') return v;
  if (h.key === 'inlays') {
    if (node.type !== 'stone') return v;
    if (!['flu', 'bez', 'pra'].includes(node.setting)) node.setting = 'flu';
    h.parent.inlays.splice(h.index + 1, 0, node);
    return v;
  }
  const seq = { type: 'seq', id: newId(), geo: 'line', items: [h.node, node], ops: [opFor({ geo: 'line' }, op)], setting: null, rank: null, group: h.key !== 'body' };
  setChild(h.parent, h.key, h.index, seq);
  return v;
}

function opFor(seq, op) { return op.kind === 'geo' ? { kind: 'geo', geo: seq.geo || 'line' } : op; }

function appendTop(v, node, op) {
  const b = v.body;
  if (b.type === 'seq' && !b.group) { b.items.push(node); b.ops.push(opFor(b, op)); return v; }
  if (b.type === 'ring') { b.seq.items.push(node); b.seq.ops.push({ kind: 'geo', geo: 'line' }); return v; }
  if (b.type === 'rosette') { b.rays.push(node); return v; }
  v.body = { type: 'seq', id: newId(), geo: 'line', items: [b, node], ops: [opFor({ geo: 'line' }, op)], setting: null, rank: null, group: false };
  return v;
}

export function remove(u, id) {
  const v = clone(u), h = find(v, id);
  if (!h) return v;
  const { parent, key, index } = h;
  if (key === 'cadence') { delete parent.cadence; return v; }
  if (key === 'inlays') { parent.inlays.splice(index, 1); if (!parent.inlays.length) delete parent.inlays; return v; }
  if (key === 'body') return v; // последний камень не удаляется
  if (key === 'stone') return remove(v, parent.id); // паве целиком
  if (key === 'items') {
    parent.items.splice(index, 1);
    parent.ops.splice(Math.max(0, index - 1), 1);
    if (parent.items.length === 0) return remove(v, parent.id);
    if (parent.items.length === 1 && !parent.group) replace(v, parent.id, parent.items[0]);
    return v;
  }
  if (key === 'rays') {
    parent.rays.splice(index, 1);
    if (!parent.rays.length) replace(v, parent.id, parent.center);
    return v;
  }
  if (key === 'center') { replace(v, parent.id, parent.rays.length === 1 ? parent.rays[0] : lineOf(parent.rays)); return v; }
  if (key === 'a' || key === 'b' || key === 'm') {
    const rest = ['a', 'm', 'b'].filter(k => k !== key).map(k => parent[k]);
    replace(v, parent.id, lineOf(rest));
    return v;
  }
  if (key === 'seq') return remove(v, parent.id);
  if (key === 'parts') {
    // сочетание из одной части перестаёт быть сочетанием
    parent.parts.splice(index, 1);
    if (parent.parts.length === 1 || parent.mode !== 'quarter') replace(v, parent.id, parent.parts[0]);
    return v;
  }
  return v;
}

function lineOf(nodes) { return { type: 'seq', id: newId(), geo: 'line', items: nodes, ops: nodes.slice(1).map(() => ({ kind: 'geo', geo: 'line' })), setting: null, rank: null, group: true }; }

function replace(v, id, node) {
  const h = find(v, id);
  if (!h) return;
  if (h.node.cadence && !node.cadence) node.cadence = h.node.cadence;
  setChild(h.parent, h.key, h.index, node);
  if (h.key === 'body' && node.type === 'seq') node.group = false;
}

// Гнездо (§5.8): высверлить в камне ещё одно гнездо и вставить в него горный хрусталь заподлицо.
export function addInlay(u, id, mat = 'CRY') {
  const v = clone(u), h = find(v, id);
  if (!h || h.node.type !== 'stone' || h.key === 'inlays' || h.key === 'cadence') return v;
  const host = h.node;
  const g = makeStone(mat, { setting: 'flu', cut: LEX[mat] && LEX[mat].cuts.includes('bri') ? 'bri' : (LEX[mat] ? LEX[mat].defaultCut : 'cab'), rank: null });  // ранг вставки по умолчанию — на ступень младше носителя (analyze)
  host.inlays = (host.inlays || []).concat([g]);
  return v;
}

// Обернуть узел в новую конструкцию.
export function wrap(u, id, kind) {
  const v = clone(u), h = find(v, id);
  if (!h || h.key === 'inlays' || h.key === 'cadence') return v;  // вставку в гнезде не оборачивают
  const n = h.node;
  const copy = () => { const c = clone(n); renew(c); return c; };
  let w;
  switch (kind) {
    case 'group': w = { type: 'seq', id: newId(), geo: 'line', items: [n], ops: [], setting: null, rank: null, group: true }; break;
    case 'ring': w = { type: 'ring', id: newId(), open: false, seq: { type: 'seq', id: newId(), geo: 'line', items: [n], ops: [], setting: null, rank: null, group: false } }; break;
    case 'ringOpen': w = { type: 'ring', id: newId(), open: true, seq: { type: 'seq', id: newId(), geo: 'line', items: [n, { type: 'gap', id: newId() }], ops: [{ kind: 'geo', geo: 'line' }], setting: null, rank: null, group: false } }; break;
    case 'rosette': { const ray = copy(); if (ray.type === 'stone') ray.rank = 2; w = { type: 'rosette', id: newId(), center: n, rays: [ray] }; if (n.type === 'stone' && n.rank == null) n.rank = 1; break; }
    case 'axial': w = { type: 'axial', id: newId(), a: copy(), m: n, b: copy() }; break;
    case 'pave': if (n.type !== 'stone') return v; w = { type: 'pave', id: newId(), stone: n, n: 7 }; break;
    default: return v;
  }
  setChild(h.parent, h.key, h.index, w);
  return v;
}

// Уровень текста (§5.7): тело изделия становится частью сочетания; новые части — копии.
export function marshal(u, mode) {
  const v = clone(u);
  let b = v.body;
  if (b.type === 'marshal') b = b.parts[0];
  const copy = () => { const c = clone(b); renew(c); return c; };
  const parts = mode === 'quarter' ? [b, copy(), copy(), copy()] : [b, copy()];
  v.body = { type: 'marshal', id: newId(), mode, parts };
  return v;
}
export function unmarshal(u) { const v = clone(u); if (v.body.type === 'marshal') v.body = v.body.parts[0]; return v; }

export function setPaveCount(u, id, count) { return setNode(u, id, { n: Math.max(2, Math.min(60, count | 0)) }); }

export function addCadence(u, id, mat = 'RUB') {
  const v = clone(u), h = find(v, id);
  if (!h) return v;
  const target = h.key === 'body' ? h.node : (h.parent && h.parent.type !== 'utterance' ? topOf(v, h) : h.node);
  target.cadence = makeStone(mat, { setting: 'flu', cut: LEX[mat] && LEX[mat].cuts.includes('cab') ? 'cab' : LEX[mat].defaultCut, rank: 9 });
  return v;
}
function topOf(v, h) { return v.body; }

export function addGap(u, ringId) {
  const v = clone(u), h = find(v, ringId);
  if (!h || h.node.type !== 'ring' || !h.node.open) return v;
  h.node.seq.items.push({ type: 'gap', id: newId() });
  h.node.seq.ops.push({ kind: 'geo', geo: 'line' });
  return v;
}

export function fillGap(u, gapId, mat) {
  const v = clone(u), h = find(v, gapId);
  if (!h || h.node.type !== 'gap') return v;
  setChild(h.parent, h.key, h.index, makeStone(mat));
  return v;
}

// Переместить элемент последовательности на шаг влево/вправо.
export function move(u, id, dir) {
  const v = clone(u), h = find(v, id);
  if (!h) return v;
  const arr = h.key === 'items' ? h.parent.items : h.key === 'rays' ? h.parent.rays : h.key === 'inlays' ? h.parent.inlays : null;
  if (!arr) return v;
  const j = h.index + dir;
  if (j < 0 || j >= arr.length) return v;
  [arr[h.index], arr[j]] = [arr[j], arr[h.index]];
  return v;
}

function renew(n) {
  if (!n || typeof n !== 'object') return;
  if (n.id) n.id = newId();
  for (const k of Object.keys(n)) if (n[k] && typeof n[k] === 'object') {
    if (Array.isArray(n[k])) n[k].forEach(renew); else renew(n[k]);
  }
}

export function duplicate(u, id) {
  const h = find(u, id);
  if (!h) return u;
  const c = clone(h.node); renew(c); delete c.cadence;
  return insertAfter(u, id, c);
}

// Все узлы-конструкции, в которых участвует узел (снизу вверх).
export function ancestors(u, id) {
  const chain = [];
  let cur = find(u, id);
  while (cur && cur.parent && cur.parent.type !== 'utterance') {
    chain.push(cur.parent);
    cur = find(u, cur.parent.id);
  }
  return chain;
}

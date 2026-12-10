// Таблицы Приста для FDE, K3 и LP (Priest 2008, 8.3–8.4).
// Узел — формула со знаком: «+» (истинна), «−» (не истинна). Ветвь закрывается:
//   FDE: A,+ и A,−;   K3: ещё A,+ и ¬A,+;   LP: ещё A,− и ¬A,−.
// Материальная импликация и эквиваленция раскрываются через ¬, ∧, ∨ (в этих логиках своя импликация — материальная).
import { toNNFBase, key, show, Not, And, Or, atomsOfAll } from './formula.js';
import { MATRIX } from './logics.js';
import { evalM } from './matrix.js';

export const TABLEAU_LOGICS = ['FDE', 'K3', 'LP'];

function rewrite(f) {
  // в таблицах «своя» импликация этих логик — материальная
  switch (f.t) {
    case 'oimp': return { t: 'imp', a: rewrite(f.a), b: rewrite(f.b) };
    case 'oiff': return { t: 'iff', a: rewrite(f.a), b: rewrite(f.b) };
    default: return f.a ? { ...f, a: rewrite(f.a), b: f.b && rewrite(f.b) } : f;
  }
}

// Правило для узла: null (атомарный литерал) | { kind: 'seq'|'split', out: [[f,s]...] | [[[f,s]],[[f,s]]], name }
function rule(f, s) {
  const pos = s === '+';
  if (f.t === 'and') return pos ? { kind: 'seq', out: [[f.a, '+'], [f.b, '+']], name: '∧+' } : { kind: 'split', out: [[[f.a, '−']], [[f.b, '−']]], name: '∧−' };
  if (f.t === 'or') return pos ? { kind: 'split', out: [[[f.a, '+']], [[f.b, '+']]], name: '∨+' } : { kind: 'seq', out: [[f.a, '−'], [f.b, '−']], name: '∨−' };
  if (f.t === 'not') {
    const g = f.a;
    if (g.t === 'not') return { kind: 'seq', out: [[g.a, s]], name: '¬¬' };
    if (g.t === 'and') return { kind: 'seq', out: [[Or(Not(g.a), Not(g.b)), s]], name: '¬∧' };
    if (g.t === 'or') return { kind: 'seq', out: [[And(Not(g.a), Not(g.b)), s]], name: '¬∨' };
  }
  return null;
}

function closes(logic, branchLits, f, s) {
  // branchLits: Map key → {plus, minus}
  const k = key(f);
  const e = branchLits.get(k) || {};
  if (s === '+' && e.minus) return 'A+ / A−';
  if (s === '−' && e.plus) return 'A+ / A−';
  if (f.t === 'top' && s === '−') return '⊤−';
  if (f.t === 'bot' && s === '+') return '⊥+';
  if (f.t === 'not' && f.a.t === 'top' && s === '+') return '¬⊤+';
  if (f.t === 'not' && f.a.t === 'bot' && s === '−') return '¬⊥−';
  if (logic === 'K3' && s === '+') {
    const other = f.t === 'not' ? key(f.a) : key(Not(f));
    if ((branchLits.get(other) || {}).plus) return 'A+ / ¬A+ (K3)';
  }
  if (logic === 'LP' && s === '−') {
    const other = f.t === 'not' ? key(f.a) : key(Not(f));
    if ((branchLits.get(other) || {}).minus) return 'A− / ¬A− (LP)';
  }
  return null;
}

let nid = 0;

// Строит дерево. Узел дерева: { id, f, s, from, rule, children: [], closed: reason|null, open: bool }
export function buildTableau(logic, premises, conclusion, maxNodes = 600, stopOnOpen = false) {
  nid = 0;
  const init = premises.map((p) => [rewrite(toNNFBase(rewrite(p))), '+']);
  if (conclusion) init.push([rewrite(toNNFBase(rewrite(conclusion))), '−']);
  const root = { id: nid++, f: null, s: null, children: [] };
  let count = 0;
  let overflow = false;
  // ветвь: { tip, todo: [[f,s,id]...], lits: Map }
  function addChain(parent, items, branch, ruleName, fromId) {
    let tip = parent;
    for (const [f, s] of items) {
      const node = { id: nid++, f, s, rule: ruleName, from: fromId, children: [], closed: null };
      count++;
      tip.children.push(node);
      tip = node;
      const reason = closes(logic, branch.lits, f, s);
      const k = key(f);
      const e = branch.lits.get(k) || {};
      branch.lits.set(k, s === '+' ? { ...e, plus: true } : { ...e, minus: true });
      if (rule(f, s)) branch.todo.push([f, s, node.id]);
      if (reason) { node.closed = reason; return { tip, closed: true }; }
    }
    return { tip, closed: false };
  }
  const branches = [];
  const start = { todo: [], lits: new Map() };
  const r0 = addChain(root, init, start, 'посылка', null);
  const work = r0.closed ? [] : [{ ...start, tip: r0.tip }];
  while (work.length) {
    if (count > maxNodes) { overflow = true; break; }
    const b = work.pop();
    // сначала неветвящиеся правила
    let idx = b.todo.findIndex(([f, s]) => rule(f, s).kind === 'seq');
    if (idx < 0) idx = 0;
    if (!b.todo.length) { b.tip.open = true; branches.push(b); if (stopOnOpen) break; continue; }
    const [f, s, id] = b.todo.splice(idx, 1)[0];
    const r = rule(f, s);
    if (r.kind === 'seq') {
      const res = addChain(b.tip, r.out, b, r.name, id);
      if (!res.closed) work.push({ ...b, tip: res.tip });
    } else {
      for (let i = r.out.length - 1; i >= 0; i--) {
        const nb = { todo: b.todo.slice(), lits: new Map(b.lits) };
        const res = addChain(b.tip, r.out[i], nb, r.name, id);
        if (!res.closed) work.push({ ...nb, tip: res.tip });
      }
    }
  }
  const openBranches = branches.map((b) => counterFromLits(b.lits));
  const model = openBranches.length ? concreteModel(logic, openBranches, premises, conclusion) : null;
  return { root, open: openBranches, model, valid: !overflow && openBranches.length === 0, overflow: overflow && openBranches.length === 0, size: count };
}

// Контрмодель с открытой ветви (Priest 8.3.8): p,+ → p истинно; ¬p,+ → p ложно.
// Значение FDE: и то и другое — b, ничего — n.
function counterFromLits(lits) {
  const tr = new Set(), fa = new Set(), seen = new Set();
  for (const [k, e] of lits) {
    if (/^[a-z][a-z0-9_]*$/.test(k)) { seen.add(k); if (e.plus) tr.add(k); }
    const m = /^~([a-z][a-z0-9_]*)$/.exec(k);
    if (m) { seen.add(m[1]); if (e.plus) fa.add(m[1]); }
  }
  const out = {};
  for (const a of seen) out[a] = tr.has(a) && fa.has(a) ? 'b' : tr.has(a) ? 't' : fa.has(a) ? 'f' : 'n';
  return out;
}

export function tableauText(root) {
  const lines = [];
  (function go(n, depth) {
    if (n.f) lines.push('  '.repeat(depth) + show(n.f) + ', ' + n.s + (n.closed ? '  ×' : '') + (n.open ? '  ○' : ''));
    const split = n.children.length > 1;
    for (const c of n.children) go(c, depth + (split ? 1 : 0));
  })(root, 0);
  return lines.join('\n');
}

// Конкретная контрмодель в значениях логики. С открытой ветви читается частичная информация (Priest 8.3.8);
// в LP значение n недопустимо — недостающие атомы доопределяются перебором (их немного).
const GLYPH_TO_VAL = { FDE: { f: 0, n: 1, b: 2, t: 3 }, K3: { f: 0, n: 1, t: 2 }, LP: { f: 0, b: 1, t: 2 } };
export function concreteModel(logic, open, premises, conclusion) {
  const m = MATRIX[logic], map = GLYPH_TO_VAL[logic];
  const atoms = atomsOfAll(conclusion ? premises.concat([conclusion]) : premises);
  const good = (val) => premises.every((f) => m.isD[evalM(m, f, val)]) && (!conclusion || !m.isD[evalM(m, conclusion, val)]);
  for (const o of open) {
    const val = {}, loose = [];
    for (const a of atoms) { const g = o[a] || 'n'; if (map[g] === undefined) loose.push(a); else val[a] = map[g]; }
    const opts = Object.values(map);
    const rec = (i) => { if (i === loose.length) return good(val); for (const x of opts) { val[loose[i]] = x; if (rec(i + 1)) return true; } return false; };
    if (loose.length <= 8 && rec(0)) return { ...val };
  }
  return null;
}

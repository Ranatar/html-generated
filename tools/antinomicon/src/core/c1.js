// C1 да Косты: семантика двузначных оценок (da Costa & Alves 1977).
// A° := ¬(A ∧ ¬A). Оценка v — отображение формул в {0, 1}, где
//   v(A∧B)=1 ⇔ v(A)=v(B)=1;  v(A∨B)=1 ⇔ v(A)=1 или v(B)=1;  v(A⊃B)=1 ⇔ v(A)=0 или v(B)=1;
//   v(A)=0 ⇒ v(¬A)=1;  v(¬¬A)=1 ⇒ v(A)=1;
//   v(B°)=v(A⊃B)=v(A⊃¬B)=1 ⇒ v(A)=0   (равносильно: при v(B°)=1 не бывает v(B)=v(¬B)=1);
//   v(A°)=v(B°)=1 ⇒ v((A#B)°)=1 для # ∈ {∧, ∨, ⊃}.
// Решение — перебор по подформулам, расширенным формулами A°, ¬A, A∧¬A; ветвление только там,
// где значение ¬A не определено (A истинно). Проверено на аксиомах и теоремах da Costa 1974 (см. тесты).
import { key, Not, And, Or } from './formula.js';

// Перевод в язык C1: ¬ ∧ ∨ ⊃ ; материальная ⊃ = ¬A ∨ B, своя → = ⊃ C1, ∘A = ¬(A ∧ ¬A).
export function toC1(f) {
  switch (f.t) {
    case 'atom': case 'top': case 'bot': return f;
    case 'not': return Not(toC1(f.a));
    case 'and': case 'or': return { t: f.t, a: toC1(f.a), b: toC1(f.b) };
    case 'cons': { const a = toC1(f.a); return Not(And(a, Not(a))); }
    case 'imp': return Or(Not(toC1(f.a)), toC1(f.b));
    case 'iff': { const a = toC1(f.a), b = toC1(f.b); return And(Or(Not(a), b), Or(Not(b), a)); }
    case 'oimp': return { t: 'cimp', a: toC1(f.a), b: toC1(f.b) };
    case 'oiff': { const a = toC1(f.a), b = toC1(f.b); return And({ t: 'cimp', a, b }, { t: 'cimp', a: b, b: a }); }
    default: throw new Error('C1: неизвестный узел ' + f.t);
  }
}

const k1 = (f) => f.t === 'cimp' ? '(' + k1(f.a) + ' => ' + k1(f.b) + ')' : f.t === 'atom' ? f.n : f.t === 'top' ? 'T' : f.t === 'bot' ? 'F'
  : f.t === 'not' ? '~' + k1(f.a) : '(' + k1(f.a) + (f.t === 'and' ? ' & ' : ' | ') + k1(f.b) + ')';

const circ = (a) => Not(And(a, Not(a)));

function collect(f, map) {
  const k = k1(f);
  if (map.has(k)) return map.get(k);
  if (f.a) collect(f.a, map);
  if (f.b) collect(f.b, map);
  const node = { f, k, i: -1 };
  map.set(k, node);
  return node;
}

export function c1Search(premises, conclusion, visit) {
  const P = premises.map(toC1), C = conclusion ? toC1(conclusion) : null;
  const map = new Map();
  for (const f of P) collect(f, map);
  if (C) collect(C, map);
  const base = [...map.values()].map((n) => n.f);
  for (const f of base) collect(circ(f), map);
  const nodes = [...map.values()];
  nodes.sort((x, y) => sizeOf(x.f) - sizeOf(y.f));
  nodes.forEach((n, i) => { n.i = i; });
  const idx = (f) => map.get(k1(f)).i;
  for (const n of nodes) {
    if (n.f.a) n.ia = idx(n.f.a);
    if (n.f.b) n.ib = idx(n.f.b);
  }
  // Ограничения: [индекс, при котором проверять, функция]
  const cons = nodes.map(() => []);
  const add = (members, fn) => { const at = Math.max(...members); cons[at].push(fn); };
  for (const n of nodes) {
    const f = n.f;
    // v5: ¬¬A=1 ⇒ A=1
    if (f.t === 'not' && f.a.t === 'not') { const a = idx(f.a.a), i = n.i; add([a, i], (v) => !(v[i] === 1 && v[a] === 0)); }
    // v6: B° = 1 ⇒ не (B = 1 и ¬B = 1)
    const ck = k1(circ(f));
    if (map.has(ck)) {
      const b = n.i, nb = idx(Not(f)), c = map.get(ck).i;
      add([b, nb, c], (v) => !(v[c] === 1 && v[b] === 1 && v[nb] === 1));
    }
    // v7: A° = B° = 1 ⇒ (A#B)° = 1
    if ((f.t === 'and' || f.t === 'or' || f.t === 'cimp') && map.has(ck)) {
      const ka = k1(circ(f.a)), kb = k1(circ(f.b));
      if (map.has(ka) && map.has(kb)) {
        const ca = map.get(ka).i, cb = map.get(kb).i, c = map.get(ck).i;
        add([ca, cb, c], (v) => !(v[ca] === 1 && v[cb] === 1 && v[c] === 0));
      }
    }
  }
  P.forEach((f) => { const i = idx(f); cons[i].push((v) => v[i] === 1); });
  if (C) { const i = idx(C); cons[i].push((v) => v[i] === 0); }

  const v = new Array(nodes.length).fill(-1);
  let stopped = false;
  function choices(n) {
    const f = n.f;
    switch (f.t) {
      case 'atom': return [0, 1];
      case 'top': return [1];
      case 'bot': return [0];
      case 'and': return [v[n.ia] & v[n.ib]];
      case 'or': return [v[n.ia] | v[n.ib]];
      case 'cimp': return [(v[n.ia] === 0 || v[n.ib] === 1) ? 1 : 0];
      case 'not': return v[n.ia] === 0 ? [1] : [0, 1];
      default: throw new Error(f.t);
    }
  }
  function rec(d) {
    if (d === nodes.length) { if (visit(v, nodes)) stopped = true; return; }
    for (const x of choices(nodes[d])) {
      if (stopped) return;
      v[d] = x;
      if (cons[d].every((fn) => fn(v))) rec(d + 1);
    }
    v[d] = -1;
  }
  rec(0);
  return { nodes };
}

function sizeOf(f) { return 1 + (f.a ? sizeOf(f.a) : 0) + (f.b ? sizeOf(f.b) : 0); }

export function entailsC1(premises, conclusion) {
  let counter = null;
  c1Search(premises, conclusion, (v, nodes) => { counter = c1Display(v, nodes); return true; });
  return counter ? { valid: false, counter } : { valid: true };
}

// Значение атома для показа: 0 — ложно, 1 — истинно (¬p ложно или не задано), 2 — истинны и p, и ¬p.
export function c1Display(v, nodes) {
  const val = {}, neg = {};
  for (const n of nodes) {
    if (n.f.t === 'atom') val[n.f.n] = v[n.i];
    if (n.f.t === 'not' && n.f.a.t === 'atom') neg[n.f.a.n] = v[n.i];
  }
  const out = {};
  for (const a in val) out[a] = val[a] === 0 ? 0 : neg[a] === 1 ? 2 : 1;
  return out;
}

export function c1Key(f) { return k1(toC1(f)); }

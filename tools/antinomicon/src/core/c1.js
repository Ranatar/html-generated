// C1 да Косты: решение квазиматрицами (da Costa & Alves 1977, §3; разрешимость — М. Фидель).
//
// Оценка C1 (Опр. 5) — отображение формул в {0, 1}:
//   1. v(A) = 0 ⇒ v(¬A) = 1;   2. v(¬¬A) = 1 ⇒ v(A) = 1;   3. v(B°) = v(A ⊃ B) = v(A ⊃ ¬B) = 1 ⇒ v(A) = 0;
//   4–6. ⊃, ∧, ∨ — классически;   7. v(A°) = v(B°) = 1 ⇒ v((A # B)°) = 1, # ∈ {∧, ∨, ⊃};   A° := ¬(A ∧ ¬A).
//
// Квазиматрица формулы F строится на множестве её подформул и отрицаний её собственных подформул.
// Значения считаются по возрастанию размера: ∧, ∨, ⊃ — по таблице; ¬X равно 1, если X = 0; если X = 1:
//   X — атом: ветвление (0 | 1);
//   X = ¬B: ветвление, если v(B) = v(¬B), иначе 0;
//   X = B § C: если X имеет вид D ∧ ¬D или ¬D ∧ D — 0; иначе ветвление, если v(B) = v(¬B) или v(C) = v(¬C), иначе 0.
// По Лемме 7 каждой оценке соответствует строка, по Лемме 8 (А. Лопарич) каждая строка продолжается до оценки.
// Значит, F общезначима ⇔ во всех строках F = 1. Следование: Γ ⊨ A ⇔ ⊨ (∧Γ) ⊃ A (теорема о дедукции C1).
import { Not, And, Or } from './formula.js';

const TOP_ATOM = '__top';
const TOP = { t: 'cimp', a: { t: 'atom', n: TOP_ATOM }, b: { t: 'atom', n: TOP_ATOM } };
const circ = (a) => Not(And(a, Not(a)));

// Перевод в язык C1: ¬ ∧ ∨ ⊃ ; материальная ⊃ = ¬A ∨ B, своя → = ⊃ C1, ∘A = ¬(A ∧ ¬A).
// ⊤ — (q ⊃ q) по служебному атому, ⊥ — его сильное отрицание ¬*⊤ = ¬⊤ ∧ ⊤°.
export function toC1(f) {
  switch (f.t) {
    case 'atom': return f;
    case 'top': return TOP;
    case 'bot': return And(Not(TOP), circ(TOP));
    case 'not': return Not(toC1(f.a));
    case 'and': case 'or': return { t: f.t, a: toC1(f.a), b: toC1(f.b) };
    case 'cons': return circ(toC1(f.a));
    case 'imp': return Or(Not(toC1(f.a)), toC1(f.b));
    case 'iff': { const a = toC1(f.a), b = toC1(f.b); return And(Or(Not(a), b), Or(Not(b), a)); }
    case 'oimp': return { t: 'cimp', a: toC1(f.a), b: toC1(f.b) };
    case 'oiff': { const a = toC1(f.a), b = toC1(f.b); return And({ t: 'cimp', a, b }, { t: 'cimp', a: b, b: a }); }
    default: throw new Error('C1: связка ' + f.t + ' не определена');
  }
}

const k1 = (f) => f.t === 'cimp' ? '(' + k1(f.a) + ' => ' + k1(f.b) + ')' : f.t === 'atom' ? f.n
  : f.t === 'not' ? '~' + k1(f.a) : '(' + k1(f.a) + (f.t === 'and' ? ' & ' : ' | ') + k1(f.b) + ')';
const sizeOf = (f) => 1 + (f.a ? sizeOf(f.a) : 0) + (f.b ? sizeOf(f.b) : 0);

// Узлы квазиматрицы формулы F: подформулы F и отрицания её собственных подформул.
function quasiNodes(F) {
  const map = new Map();
  const add = (f) => { const k = k1(f); if (!map.has(k)) map.set(k, { f, k }); return map.get(k); };
  (function walk(f) { add(f); if (f.a) walk(f.a); if (f.b) walk(f.b); })(F);
  const rootK = k1(F);
  for (const n of [...map.values()]) if (n.k !== rootK) add(Not(n.f));
  const nodes = [...map.values()].sort((x, y) => sizeOf(x.f) - sizeOf(y.f));
  nodes.forEach((n, i) => { n.i = i; });
  const idx = (f) => { const n = map.get(k1(f)); return n ? n.i : -1; };
  for (const n of nodes) {
    const f = n.f;
    if (f.a) n.ia = idx(f.a);
    if (f.b) n.ib = idx(f.b);
    if (f.t === 'not') {
      const x = f.a;
      if (x.t === 'not') { n.kind = 'nn'; n.iB = idx(x.a); n.iNB = idx(x); }
      else if (x.t === 'atom') n.kind = 'na';
      else {
        const contra = x.t === 'and' && ((x.b.t === 'not' && k1(x.b.a) === k1(x.a)) || (x.a.t === 'not' && k1(x.a.a) === k1(x.b)));
        n.kind = contra ? 'ncontra' : 'nbin';
        n.iB = idx(x.a); n.iNB = idx(Not(x.a)); n.iC = idx(x.b); n.iNC = idx(Not(x.b));
      }
    }
  }
  return { nodes, root: map.get(rootK).i };
}

// Перебор строк квазиматрицы. visit(v, nodes) — вернуть true, чтобы остановиться.
function quasiLines(F, wantRoot, visit) {
  const { nodes, root } = quasiNodes(F);
  const v = new Array(nodes.length).fill(-1);
  let stopped = false;
  const glut = (i, j) => i >= 0 && j >= 0 && v[i] === 1 && v[j] === 1;
  function choices(n) {
    const f = n.f;
    switch (f.t) {
      case 'atom': return f.n === TOP_ATOM ? [0, 1] : [0, 1];
      case 'and': return [v[n.ia] & v[n.ib]];
      case 'or': return [v[n.ia] | v[n.ib]];
      case 'cimp': return [(v[n.ia] === 0 || v[n.ib] === 1) ? 1 : 0];
      case 'not': {
        if (v[n.ia] === 0) return [1];
        if (n.kind === 'na') return [0, 1];
        if (n.kind === 'nn') return v[n.iB] === v[n.iNB] ? [0, 1] : [0];
        if (n.kind === 'ncontra') return [0];
        return (glut(n.iB, n.iNB) || glut(n.iC, n.iNC)) ? [0, 1] : [0];
      }
      default: throw new Error(f.t);
    }
  }
  function rec(d) {
    if (stopped) return;
    if (d === nodes.length) { if (wantRoot === null || v[root] === wantRoot) { if (visit(v, nodes)) stopped = true; } return; }
    for (const x of choices(nodes[d])) { v[d] = x; rec(d + 1); if (stopped) return; }
    v[d] = -1;
  }
  rec(0);
  return { nodes, root };
}

const conj = (list) => list.length ? list.reduce((a, b) => And(a, b)) : TOP;

// Оценки, где все посылки истинны, а вывод (если задан) ложен.
export function c1Search(premises, conclusion, visit) {
  const P = premises.map(toC1);
  if (conclusion) return quasiLines({ t: 'cimp', a: conj(P), b: toC1(conclusion) }, 0, visit);
  return quasiLines(conj(P), 1, visit);
}

export function entailsC1(premises, conclusion) {
  let counter = null;
  c1Search(premises, conclusion, (v, nodes) => { counter = c1Display(v, nodes); return true; });
  return counter ? { valid: false, counter } : { valid: true };
}

// Значение атома для показа: 0 — ложно, 1 — истинно (¬p ложно или не входит в квазиматрицу), 2 — истинны p и ¬p.
export function c1Display(v, nodes) {
  const val = {}, neg = {};
  for (const n of nodes) {
    if (n.f.t === 'atom' && n.f.n !== TOP_ATOM) val[n.f.n] = v[n.i];
    if (n.f.t === 'not' && n.f.a.t === 'atom') neg[n.f.a.n] = v[n.i];
  }
  const out = {};
  for (const a in val) out[a] = val[a] === 0 ? 0 : neg[a] === 1 ? 2 : 1;
  return out;
}

export function c1Key(f) { return k1(toC1(f)); }

// Число строк квазиматрицы — для отчёта о размере задачи.
export function c1Lines(F) { let n = 0; quasiLines(toC1(F), null, () => { n++; return n > 1e6; }); return n; }

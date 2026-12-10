// Следование в табличных логиках: перебор оценок с отсечением.
// Атомы назначаются по одному; формула проверяется, как только назначен последний её атом.
import { atomsOfAll, atomsOf, connectivesOf, hasStatus, show, Not, And } from './formula.js';
import { compileM } from './matrix.js';

export const LIMIT = 2e7; // предел числа оценок в одном переборе

export class TooBig extends Error {
  constructor(n, k) { super('Слишком много атомов: ' + n + ' (оценок ' + k + '^' + n + ')'); this.n = n; this.k = k; }
}

// Предикаты статуса катушкоти (Priest 2010, §3.2 и §4.2). Первичны Tr⟨A⟩ и E⟨A⟩ — это «атомы» с ограничением:
//   Tr⟨A⟩ ∈ {t, b}, если A обозначено, иначе Tr⟨A⟩ = f;   E⟨A⟩ = t, если A = e, иначе E⟨A⟩ ∈ {f, b}.
// Остальные определяются через них. Каждое различное Tr⟨A⟩ (E⟨A⟩) — своя переменная, выбор независим.
function lowerStatus(m, formulas) {
  const pseudo = [];
  const byName = new Map();
  const prim = (s, a) => {
    const node = { t: 'st', s, a };
    const name = show(node);
    if (!byName.has(name)) { byName.set(name, true); pseudo.push({ name, s, arg: a }); }
    return { t: 'atom', n: name };
  };
  const go = (f) => {
    if (f.t === 'st') {
      const a = go(f.a);
      const tr = () => prim('Tr', a), fa = () => prim('Tr', Not(a));
      switch (f.s) {
        case 'Tr': return tr();
        case 'Fa': return fa();
        case 'T': return And(tr(), Not(fa()));
        case 'F': return And(Not(tr()), fa());
        case 'B': return And(tr(), fa());
        case 'N': return m.glyph.includes('e') ? And(And(Not(tr()), Not(fa())), Not(prim('E', a))) : And(Not(tr()), Not(fa()));
        case 'E': return prim('E', a);
      }
    }
    if (!f.a) return f;
    return { ...f, a: go(f.a), b: f.b && go(f.b) };
  };
  const out = formulas.map((f) => (f && hasStatus(f)) ? go(f) : f);
  return { formulas: out, pseudo };
}

function prepare(m, premises0, conclusion0) {
  const low = lowerStatus(m, conclusion0 ? premises0.concat([conclusion0]) : premises0);
  const premises = conclusion0 ? low.formulas.slice(0, -1) : low.formulas;
  const conclusion = conclusion0 ? low.formulas[low.formulas.length - 1] : null;
  const pseudoNames = new Set(low.pseudo.map((x) => x.name));
  const all = conclusion ? premises.concat([conclusion]) : premises.slice();
  // Порядок атомов: чаще встречающиеся — раньше (раньше срабатывает отсечение); переменные статуса — после атомов.
  const freq = new Map();
  for (const f of all) for (const a of atomsOf(f)) freq.set(a, (freq.get(a) || 0) + 1);
  const real = atomsOfAll(all.concat(low.pseudo.map((x) => x.arg))).filter((a) => !pseudoNames.has(a))
    .sort((x, y) => ((freq.get(y) || 0) - (freq.get(x) || 0)) || (x < y ? -1 : 1));
  const atoms = real.concat(low.pseudo.map((x) => x.name));
  if (Math.pow(m.k, real.length) * Math.pow(2, low.pseudo.length) > LIMIT) throw new TooBig(atoms.length, m.k);
  const index = Object.fromEntries(atoms.map((a, i) => [a, i]));
  const domains = atoms.map(() => null);
  const g = (x) => m.glyph.indexOf(x);
  low.pseudo.forEach((ps) => {
    const fn = compileM(m, ps.arg, index);
    const d = index[ps.name];
    if (ps.s === 'Tr') { const yes = [g('t'), g('b')].filter((x) => x >= 0), no = [g('f')]; domains[d] = (v) => m.isD[fn(v)] ? yes : no; }
    else { const isE = [g('t')], notE = [g('f'), g('b')].filter((x) => x >= 0); domains[d] = (v) => m.glyph[fn(v)] === 'e' ? isE : notE; }
  });
  const at = (f) => { let d = -1; for (const a of atomsOf(f)) d = Math.max(d, index[a]); return d; };
  const checks = atoms.map(() => []);
  const ground = [];
  premises.forEach((f, i) => {
    const item = { fn: compileM(m, f, index), premise: true, i };
    const d = at(f);
    if (d < 0) ground.push(item); else checks[d].push(item);
  });
  if (conclusion) {
    const item = { fn: compileM(m, conclusion, index), premise: false };
    const d = at(conclusion);
    if (d < 0) ground.push(item); else checks[d].push(item);
  }
  return { atoms, index, checks, ground, domains };
}

// Перебирает оценки, где все посылки обозначены, а вывод (если задан) не обозначен.
// visit(valArray) — вернуть true, чтобы остановить перебор.
export function search(m, premises, conclusion, visit) {
  const { atoms, checks, ground, domains } = prepare(m, premises, conclusion);
  const ok = (item, v) => m.isD[item.fn(v)] === item.premise;
  const v = new Array(atoms.length).fill(0);
  for (const it of ground) if (!ok(it, v)) return { atoms, stopped: false };
  const n = atoms.length;
  let stopped = false;
  function rec(d) {
    if (d === n) { if (visit(v)) stopped = true; return; }
    const dom = domains[d] ? domains[d](v) : null;
    const count = dom ? dom.length : m.k;
    for (let j = 0; j < count && !stopped; j++) {
      v[d] = dom ? dom[j] : m.order[j];
      let good = true;
      for (const it of checks[d]) if (!ok(it, v)) { good = false; break; }
      if (good) rec(d + 1);
    }
  }
  rec(0);
  return { atoms, stopped };
}

const toVal = (atoms, arr) => Object.fromEntries(atoms.map((a, i) => [a, arr[i]]));

export function unsupported(m, formulas) {
  const used = new Set();
  for (const f of formulas) connectivesOf(f, used);
  if (used.has('cons') && !m.cons) return 'в ' + m.short + ' нет связки ∘';
  if (used.has('st') && !(m.glyph.includes('b') && m.glyph.includes('n'))) return 'предикаты статуса определены только в FDE и FDEφ (Priest 2010)';
  return null;
}

// Γ ⊨ φ ? → { valid, counter } ; counter — оценка {атом: индекс}
export function entailsM(m, premises, conclusion) {
  const bad = unsupported(m, conclusion ? premises.concat([conclusion]) : premises);
  if (bad) return { na: bad };
  let counter = null;
  const { atoms } = search(m, premises, conclusion, (v) => { counter = v.slice(); return true; });
  return counter ? { valid: false, counter: toVal(atoms, counter) } : { valid: true };
}

// Все модели набора (все формулы обозначены), не больше max.
export function modelsM(m, formulas, max = Infinity, extraAtoms = []) {
  const bad = unsupported(m, formulas);
  if (bad) return { na: bad };
  const extra = extraAtoms.filter((a) => !formulas.some((f) => atomsOf(f).has(a)));
  // Дополнительные атомы (из вопросов) входят в перебор через тождественно обозначенную формулу-пустышку не нужны:
  // их значения добавляются отдельно, как свободные.
  const out = [];
  const { atoms } = search(m, formulas, null, (v) => { out.push(v.slice()); return out.length >= max; });
  return { atoms, list: out, free: extra, truncated: out.length >= max };
}

export function satisfiable(m, formulas) {
  let found = null;
  const { atoms } = search(m, formulas, null, (v) => { found = v.slice(); return true; });
  return found ? toVal(atoms, found) : null;
}

// Следование в табличных логиках: перебор оценок с отсечением.
// Атомы назначаются по одному; формула проверяется, как только назначен последний её атом.
import { atomsOfAll, atomsOf, connectivesOf } from './formula.js';
import { compileM } from './matrix.js';

export const LIMIT = 2e7; // предел числа оценок в одном переборе

export class TooBig extends Error {
  constructor(n, k) { super('Слишком много атомов: ' + n + ' (оценок ' + k + '^' + n + ')'); this.n = n; this.k = k; }
}

function prepare(m, premises, conclusion) {
  const all = conclusion ? premises.concat([conclusion]) : premises.slice();
  // Порядок атомов: чаще встречающиеся — раньше (раньше срабатывает отсечение).
  const freq = new Map();
  for (const f of all) for (const a of atomsOf(f)) freq.set(a, (freq.get(a) || 0) + 1);
  const atoms = atomsOfAll(all).sort((x, y) => (freq.get(y) - freq.get(x)) || (x < y ? -1 : 1));
  if (Math.pow(m.k, atoms.length) > LIMIT) throw new TooBig(atoms.length, m.k);
  const index = Object.fromEntries(atoms.map((a, i) => [a, i]));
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
  return { atoms, index, checks, ground };
}

// Перебирает оценки, где все посылки обозначены, а вывод (если задан) не обозначен.
// visit(valArray) — вернуть true, чтобы остановить перебор.
export function search(m, premises, conclusion, visit) {
  const { atoms, checks, ground } = prepare(m, premises, conclusion);
  const ok = (item, v) => m.isD[item.fn(v)] === item.premise;
  const v = new Array(atoms.length).fill(0);
  for (const it of ground) if (!ok(it, v)) return { atoms, stopped: false };
  const n = atoms.length;
  let stopped = false;
  function rec(d) {
    if (d === n) { if (visit(v)) stopped = true; return; }
    for (let x = 0; x < m.k && !stopped; x++) {
      v[d] = x;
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

// «Порция и просачивание» (Brown & Priest 2004).
// Отсеки Σ_i — непротиворечивые части теории; ρ(j, i) — что может перейти из j в i.
//   Σ_i^0 = Cn(Σ_i);  Σ_i^{n+1} = Cn(Σ_i^n ∪ ⋃_j (Σ_j^n ∩ ρ(j, i)));  ответ читается в выходном отсеке.
// Внутри отсека — классическая логика. Фильтр канала конечен (литералы, литералы указанных атомов,
// список формул) либо «всё» — тогда передаются порождающие формулы, что равносильно передаче замыкания.
// Поэтому результат точный, без обрезки языка.
import { MATRIX } from './logics.js';
import { entailsM, satisfiable } from './entail.js';
import { A, Not, key, atomsOfAll, show } from './formula.js';

const CL = MATRIX.CL;

function candidates(filter, atomsAll) {
  if (filter.kind === 'literals') return atomsAll.flatMap((a) => [A(a), Not(A(a))]);
  if (filter.kind === 'atoms') return filter.atoms.flatMap((a) => [A(a), Not(A(a))]);
  if (filter.kind === 'list') return filter.formulas;
  if (filter.kind === 'positive') return atomsAll.map(A);
  return null; // all
}

export function filterLabel(filter) {
  switch (filter.kind) {
    case 'all': return 'всё';
    case 'literals': return 'литералы';
    case 'positive': return 'атомы';
    case 'atoms': return 'литералы ' + filter.atoms.join(', ');
    case 'list': return filter.formulas.map((f) => show(f)).join('; ');
    default: return '?';
  }
}

// chunks: [{ id, name, formulas }]; channels: [{ from, to, filter }]
export function permeate(chunks, channels, maxRounds = 50) {
  const atomsAll = atomsOfAll(chunks.flatMap((c) => c.formulas).concat(channels.flatMap((ch) => ch.filter.kind === 'list' ? ch.filter.formulas : [])));
  const G = new Map(chunks.map((c) => [c.id, new Map(c.formulas.map((f) => [key(f), f]))]));
  const origin = new Map(chunks.map((c) => [c.id, new Map(c.formulas.map((f) => [key(f), 'своё']))]));
  const rounds = [];
  const consistent = (id) => satisfiable(CL, [...G.get(id).values()]) !== null;
  for (let r = 0; r < maxRounds; r++) {
    const flows = [];
    const snapshot = new Map([...G].map(([id, m]) => [id, [...m.values()]]));
    const incons = new Map([...G.keys()].map((id) => [id, satisfiable(CL, snapshot.get(id)) === null]));
    for (const ch of channels) {
      const src = snapshot.get(ch.from), dst = G.get(ch.to);
      if (!src || !dst) continue;
      const cand = candidates(ch.filter, atomsAll);
      const pass = cand === null ? src : cand.filter((f) => incons.get(ch.from) || entailsM(CL, src, f).valid);
      for (const f of pass) {
        const k = key(f);
        if (!dst.has(k)) { dst.set(k, f); origin.get(ch.to).set(k, ch.from); flows.push({ from: ch.from, to: ch.to, formula: f }); }
      }
    }
    rounds.push(flows);
    if (!flows.length) break;
  }
  const state = chunks.map((c) => ({
    id: c.id, name: c.name,
    formulas: [...G.get(c.id).values()],
    origin: Object.fromEntries(origin.get(c.id)),
    broken: !consistent(c.id),
    initiallyBroken: satisfiable(CL, c.formulas) === null,
  }));
  return { rounds: rounds.filter((r) => r.length), state };
}

export function chunkEntails(result, chunkId, query) {
  const st = result.state.find((s) => s.id === chunkId);
  if (!st) return { na: 'нет такого отсека' };
  const r = entailsM(CL, st.formulas, query);
  return { ...r, broken: st.broken };
}

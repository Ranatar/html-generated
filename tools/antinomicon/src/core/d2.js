// D2 Яськовского (1948): дискуссивная логика.
// Модель — непустое множество миров (классических оценок; участники дискуссии или допустимые смыслы).
// Тезис принят, если он истинен хотя бы в одном мире (Pos). Γ ⊨ φ, если во всякой модели,
// где каждая посылка принята, принят и вывод. Своя импликация — дискуссивная: Cd A B = Pos A ⊃ B;
// своя эквиваленция — Ed A B = (Pos A ⊃ B) ∧ (Pos B ⊃ Pos A).
// Решение точное: перебираем истинностные значения подформул Pos χ («догадку» g), затем проверяем,
// найдутся ли миры, согласные с догадкой.
import { atomsOfAll, key } from './formula.js';

export const D2_ATOM_LIMIT = 14;

function modalArgs(f, acc = new Map()) {
  if (f.t === 'oimp') acc.set(key(f.a), f.a);
  if (f.t === 'oiff') { acc.set(key(f.a), f.a); acc.set(key(f.b), f.b); }
  if (f.a) modalArgs(f.a, acc);
  if (f.b) modalArgs(f.b, acc);
  return acc;
}

export function evalD2(f, v, g) {
  switch (f.t) {
    case 'atom': return v[f.n];
    case 'top': return 1;
    case 'bot': return 0;
    case 'not': return 1 - evalD2(f.a, v, g);
    case 'and': return evalD2(f.a, v, g) & evalD2(f.b, v, g);
    case 'or': return evalD2(f.a, v, g) | evalD2(f.b, v, g);
    case 'imp': return (1 - evalD2(f.a, v, g)) | evalD2(f.b, v, g);
    case 'iff': return evalD2(f.a, v, g) === evalD2(f.b, v, g) ? 1 : 0;
    case 'oimp': return (1 - g.get(key(f.a))) | evalD2(f.b, v, g);
    case 'oiff': { const pa = g.get(key(f.a)), pb = g.get(key(f.b)); return ((1 - pa) | evalD2(f.b, v, g)) & ((1 - pb) | pa); }
    default: throw new Error('D2: связка ' + f.t + ' не определена');
  }
}

function hasCons(f) { return f.t === 'cons' || (f.a && hasCons(f.a)) || (f.b && hasCons(f.b)); }

function valuations(atoms) {
  const out = [];
  const n = atoms.length;
  for (let m = 0; m < (1 << n); m++) {
    const v = {};
    atoms.forEach((a, i) => { v[a] = (m >> i) & 1; });
    out.push(v);
  }
  return out;
}

function guesses(M) {
  const keys = [...M.keys()];
  const out = [];
  for (let m = 0; m < (1 << keys.length); m++) {
    const g = new Map();
    keys.forEach((k, i) => g.set(k, (m >> i) & 1));
    out.push(g);
  }
  return out;
}

// Γ ⊨D2 φ ?  Контрмодель — список миров.
export function entailsD2(premises, conclusion) {
  const all = conclusion ? premises.concat([conclusion]) : premises;
  if (all.some(hasCons)) return { na: 'в D2 нет связки ∘' };
  const atoms = atomsOfAll(all);
  if (atoms.length > D2_ATOM_LIMIT) return { na: 'слишком много атомов для D2' };
  const M = new Map();
  for (const f of all) modalArgs(f, M);
  if (M.size > 10) return { na: 'слишком много дискуссивных импликаций' };
  const V = valuations(atoms);
  for (const g of guesses(M)) {
    const zeros = [...M].filter(([k]) => g.get(k) === 0).map(([, f]) => f);
    const ones = [...M].filter(([k]) => g.get(k) === 1).map(([, f]) => f);
    const Vg = V.filter((v) => zeros.every((f) => evalD2(f, v, g) === 0) && (!conclusion || evalD2(conclusion, v, g) === 0));
    if (!Vg.length) continue;
    const worlds = [];
    let ok = true;
    for (const f of ones.concat(premises)) {
      const w = Vg.find((v) => evalD2(f, v, g) === 1);
      if (!w) { ok = false; break; }
      if (!worlds.includes(w)) worlds.push(w);
    }
    if (!ok) continue;
    if (!worlds.length) worlds.push(Vg[0]);
    return { valid: false, worlds, atoms };
  }
  return { valid: true };
}

// Дискуссия с известными участниками: миры — сами свидетели; свидетель w держится своих утверждений S_w.
// φ принят дискуссией, если при любом доопределении молчания хотя бы один свидетель держится φ.
export function discussionAccepts(witnessSets, query) {
  const all = witnessSets.flat().concat([query]);
  if (all.some(hasCons)) return { na: 'в D2 нет связки ∘' };
  const atoms = atomsOfAll(all);
  if (atoms.length > D2_ATOM_LIMIT) return { na: 'слишком много атомов' };
  const M = new Map();
  for (const f of all) modalArgs(f, M);
  const V = valuations(atoms);
  const Mk = [...M];
  for (const g of guesses(M)) {
    const zeros = Mk.filter(([k]) => g.get(k) === 0).map(([, f]) => f);
    const ones = Mk.filter(([k]) => g.get(k) === 1).map(([, f]) => f);
    // для каждого свидетеля — допустимые миры и какие из «единиц» они подтверждают (маска)
    const opts = witnessSets.map((S) => {
      const byMask = new Map();
      for (const v of V) {
        if (!S.every((f) => evalD2(f, v, g) === 1)) continue;
        if (evalD2(query, v, g) === 1) continue;
        if (!zeros.every((f) => evalD2(f, v, g) === 0)) continue;
        let mask = 0;
        ones.forEach((f, i) => { if (evalD2(f, v, g) === 1) mask |= 1 << i; });
        if (!byMask.has(mask)) byMask.set(mask, v);
      }
      return [...byMask];
    });
    if (opts.some((o) => !o.length)) continue;
    const full = (1 << ones.length) - 1;
    const pick = [];
    const rec = (i, acc) => {
      if (i === opts.length) return acc === full;
      for (const [mask, v] of opts[i]) { pick[i] = v; if (rec(i + 1, acc | mask)) return true; }
      return false;
    };
    if (rec(0, 0)) return { accepted: false, worlds: pick.slice(), atoms };
  }
  return { accepted: true };
}

// Свидетель сам с собой согласен? (классическая выполнимость его утверждений без дискуссивных связок)
export function witnessConsistent(S) {
  const atoms = atomsOfAll(S);
  if (atoms.length > 20) return null;
  const g = new Map();
  const M = new Map();
  for (const f of S) modalArgs(f, M);
  for (const k of M.keys()) g.set(k, 1);
  return valuations(atoms).some((v) => S.every((f) => evalD2(f, v, g) === 1));
}

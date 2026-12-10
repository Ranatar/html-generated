// Единый вход: следование, модели, атлас, небо следствий.
import { MATRIX, EXTRA, LOGIC_ORDER, logicInfo } from './logics.js';
import { entailsM, search, TooBig, unsupported } from './entail.js';
import { entailsLPm, lpmModels } from './lpm.js';
import { entailsC1, c1Search, c1Display } from './c1.js';
import { entailsD2 } from './d2.js';
import { parseFormula, atomsOfAll, key, show, subformulas, A, Not, And, Or, hasStatus } from './formula.js';
import { RULES } from '../data/rules.js';
import { buildTableau, TABLEAU_LOGICS } from './tableau.js';
import { hasCons } from './formula.js';

export function entails(id, premises, conclusion, userLogics = {}) {
  try {
    const m = MATRIX[id] || userLogics[id];
    if (m) return entailsM(m, premises, conclusion);
    if (id === 'LPm') return entailsLPm(premises, conclusion);
    if ((id === 'C1' || id === 'D2') && premises.concat(conclusion ? [conclusion] : []).some(hasStatus)) return { na: 'предикаты статуса определены только в FDE и FDEφ (Priest 2010)' };
    if (id === 'C1') return entailsC1(premises, conclusion);
    if (id === 'D2') {
      const r = entailsD2(premises, conclusion);
      return r;
    }
    return { na: 'неизвестная логика ' + id };
  } catch (e) {
    if (!(e instanceof TooBig)) throw e;
    // Перебор слишком велик: для FDE, K3, LP решают таблицы Приста — они не перебирают оценки.
    const all = conclusion ? premises.concat([conclusion]) : premises;
    if (TABLEAU_LOGICS.includes(id) && conclusion && !all.some(hasCons) && !all.some(hasStatus)) {
      const t = buildTableau(id, premises, conclusion, 40000, true);
      if (!t.overflow) return t.valid ? { valid: true, via: 'tableau' } : { valid: false, counter: t.model || undefined, via: 'tableau' };
    }
    return { na: 'слишком много атомов (' + e.n + ')' + (TABLEAU_LOGICS.includes(id) ? ', и дерево таблиц тоже слишком велико' : '; сузьте вопрос или проверьте его в FDE, K3, LP — там решают таблицы'), big: true };
  }
}

export function verdicts(ids, premises, conclusion, userLogics) {
  const out = {};
  for (const id of ids) out[id] = entails(id, premises, conclusion, userLogics);
  return out;
}

// Модели набора для решётки: массив оценок {атом: индекс}. Для LPm — минимальные, для C1 — с показом пресыщения.
export function modelsOf(id, formulas, extraAtoms = [], max = 400, userLogics = {}) {
  const pad = extraAtoms.filter((a) => !atomsOfAll(formulas).includes(a)).map((a) => Or(A(a), Not(A(a))));
  try {
    const m = MATRIX[id] || userLogics[id];
    if (m) {
      const bad = unsupported(m, formulas);
      if (bad) return { na: bad };
      // атомы вопросов: в логиках без тавтологий p ∨ ¬p не всегда обозначено, поэтому свободные атомы перебираем отдельно
      const list = [];
      const { atoms } = search(m, formulas, null, (v) => { list.push(v.slice()); return list.length >= max; });
      const free = extraAtoms.filter((a) => !atoms.includes(a));
      const vals = list.map((v) => Object.fromEntries(atoms.map((a, i) => [a, v[i]])));
      return { atoms: atoms.concat(free), free, list: vals, truncated: list.length >= max };
    }
    if (id === 'LPm') {
      const r = lpmModels(formulas.concat(pad), []);
      return { atoms: r.atoms, free: [], list: r.list.slice(0, max).map((v) => Object.fromEntries(r.atoms.map((a, i) => [a, v[i]]))), quarantine: r.quarantine, truncated: r.list.length > max };
    }
    if (id === 'C1' && formulas.some(hasStatus)) return { na: 'предикаты статуса определены только в FDE и FDEφ' };
    if (id === 'C1') {
      const list = [];
      const seen = new Set();
      c1Search(formulas.concat(pad), null, (v, nodes) => {
        const d = c1Display(v, nodes);
        const k = JSON.stringify(d);
        if (!seen.has(k)) { seen.add(k); list.push(d); }
        return list.length >= max;
      });
      const atoms = atomsOfAll(formulas.concat(pad));
      return { atoms, free: [], list, truncated: list.length >= max };
    }
    return { na: 'для этой логики модели показываются мирами (см. D2)' };
  } catch (e) {
    if (e instanceof TooBig) return { na: 'слишком много атомов (' + e.n + ')' };
    throw e;
  }
}

// Атлас: схема × логика
export function atlas(ids, userLogics = {}) {
  const rows = [];
  for (const r of RULES) {
    const prem = r.prem.map(parseFormula), concl = parseFormula(r.concl);
    const cells = {};
    for (const id of ids) cells[id] = entails(id, prem, concl, userLogics);
    rows.push({ rule: r, prem, concl, cells });
  }
  return rows;
}

// Свойства логики одним взглядом
export function profile(id, userLogics = {}) {
  const P = (s) => parseFormula(s);
  const ent = (pr, c) => entails(id, pr.map(P), P(c), userLogics);
  const explosion = ent(['p', '~p'], 'q');
  const lem = ent([], 'p | ~p');
  const mp = ent(['p', 'p -> q'], 'q');
  const omp = ent(['p', 'p => q'], 'q');
  const ds = ent(['p | q', '~p'], 'q');
  return {
    paraconsistent: explosion.na ? null : !explosion.valid,
    lem: lem.na ? null : lem.valid,
    mp: mp.na ? null : mp.valid,
    omp: omp.na ? null : omp.valid,
    ds: ds.na ? null : ds.valid,
    explosion, lemR: lem, mpR: mp,
  };
}

// Язык-кандидат для неба следствий: литералы, подформулы, A ∧ ¬A, пары литералов разных атомов.
export function candidateLanguage(formulas, queries = []) {
  const atoms = atomsOfAll(formulas.concat(queries));
  const map = new Map();
  const put = (f, group, kind) => { const k = key(f); if (!map.has(k)) map.set(k, { f, k, group, kind }); };
  for (const a of atoms) { put(A(a), a, 'lit'); put(Not(A(a)), a, 'lit'); }
  for (const f of formulas.concat(queries)) for (const [, g] of subformulas(f)) put(g, firstAtom(g) || '·', 'sub');
  for (const a of atoms) put(And(A(a), Not(A(a))), a, 'contra');
  if (atoms.length <= 10) {
    for (let i = 0; i < atoms.length; i++) for (let j = i + 1; j < atoms.length; j++) {
      for (const x of [A(atoms[i]), Not(A(atoms[i]))]) for (const y of [A(atoms[j]), Not(A(atoms[j]))]) put(And(x, y), atoms[i], 'pair');
    }
  }
  return { atoms, stars: [...map.values()] };
}

function firstAtom(f) { const s = atomsOfAll([f]); return s[0]; }

// Какие звёзды горят в каждой логике. Для табличных логик модели перебираются один раз.
export const SKY_LIMITS = { C1: 8, LPm: 11, D2: 12 };
export function sky(ids, formulas, queries = [], userLogics = {}, budgetMs = 6000) {
  const lang = candidateLanguage(formulas, queries);
  const lit = {};
  const t0 = Date.now();
  for (const id of ids) {
    const m = MATRIX[id] || userLogics[id];
    if (SKY_LIMITS[id] && lang.atoms.length > SKY_LIMITS[id]) { lit[id] = { na: 'небо ' + id + ' считается до ' + SKY_LIMITS[id] + ' атомов' }; continue; }
    if (Date.now() - t0 > budgetMs) { lit[id] = { na: 'не успели посчитать — слишком большое досье' }; continue; }
    try {
      const statusInside = formulas.concat(lang.stars.map((st) => st.f)).some(hasStatus);
      if (m && statusInside && !unsupported(m, formulas)) {
        const res = {};
        for (const st of lang.stars) { const r = entails(id, formulas, st.f, userLogics); res[st.k] = r.na ? null : r.valid; }
        lit[id] = { stars: res };
      } else if (m && !unsupported(m, formulas.concat(lang.stars.map((s) => s.f)))) {
        const allAtoms = lang.atoms;
        const pad = allAtoms.filter((a) => !atomsOfAll(formulas).includes(a));
        const models = [];
        // свободные атомы перебираем полностью: добавляем «пустышку», обозначенную всегда, нельзя (в FDE её нет) —
        // поэтому для свободных атомов дописываем все значения вручную
        const base = [];
        const { atoms } = search(m, formulas, null, (v) => { base.push(v.slice()); return base.length > 200000; });
        if (base.length > 200000) { lit[id] = { na: 'слишком много моделей' }; continue; }
        for (const v of base) {
          let vs = [Object.fromEntries(atoms.map((a, i) => [a, v[i]]))];
          for (const a of pad) vs = vs.flatMap((o) => Array.from({ length: m.k }, (_, x) => ({ ...o, [a]: x })));
          models.push(...vs);
          if (models.length > 400000) break;
        }
        const res = {};
        const consistent = models.length > 0;
        for (const s of lang.stars) res[s.k] = models.every((val) => m.isD[evalAt(m, s.f, val)]);
        lit[id] = { stars: res, trivial: !consistent };
      } else if (!m) {
        const res = {};
        for (const s of lang.stars) { const r = entails(id, formulas, s.f, userLogics); res[s.k] = r.na ? null : r.valid; }
        lit[id] = { stars: res };
      } else lit[id] = { na: 'связка ∘ не определена' };
    } catch (e) {
      if (e instanceof TooBig) lit[id] = { na: 'слишком много атомов' }; else throw e;
    }
  }
  return { ...lang, lit };
}

import { evalM } from './matrix.js';
function evalAt(m, f, val) { return evalM(m, f, val); }

export { LOGIC_ORDER, logicInfo, MATRIX, EXTRA, show, key };

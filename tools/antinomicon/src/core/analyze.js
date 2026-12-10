// Полный разбор досье: всё, что показывает страница. Работает без DOM (в рабочем потоке и в Node).
import { premisesOf, dossierAtoms } from './dossier.js';
import { entails, modelsOf, sky as skyOf } from './engine.js';
import { LOGIC_ORDER } from './logics.js';
import { explain } from './explain.js';
import { belnapValues, witnessSets, culprits } from './witnesses.js';
import { discussionAccepts, witnessConsistent } from './d2.js';
import { permeate, chunkEntails } from './chunks.js';
import { makeMatrix } from './matrix.js';
import { atomsOfAll } from './formula.js';

export const DEFAULT_LOGICS = LOGIC_ORDER;

export function userLogicsFrom(specs = []) {
  const out = {};
  for (const s of specs) out[s.id] = makeMatrix(s);
  return out;
}

export function analyze(d, opts = {}) {
  const userLogics = userLogicsFrom(opts.userSpecs);
  const logics = (opts.logics || d.logics || DEFAULT_LOGICS).filter((id) => LOGIC_ORDER.includes(id) || userLogics[id]);
  const atoms = dossierAtoms(d);
    const out = { mode: d.mode, logics, atoms };

  if (d.mode === 'theory' || d.mode === 'witnesses') {
    const prem = premisesOf(d);
    out.premises = prem;
    // тривиальность: есть ли модели вообще
    out.trivial = {};
    for (const id of logics) {
      // нет моделей ⇔ «следует» пустой вывод; у LPm модели те же, что у LP
      const r = entails(id === 'LPm' ? 'LP' : id, prem, null, userLogics);
      out.trivial[id] = r.na ? null : r.valid === true;
    }
    out.queries = d.queries.filter((q) => q.formula).map((q) => {
      const v = {};
      const ex = {};
      const cl = entails('CL', prem, q.formula);
      const clValid = !cl.na && cl.valid && !out.trivial.CL;
      for (const id of logics) {
        v[id] = id === 'CL' ? cl : entails(id, prem, q.formula, userLogics);
        ex[id] = explain(id, prem, q.formula, v[id], { userLogics, trivial: out.trivial[id], clValid });
      }
      return { id: q.id, formula: q.formula, text: q.text, verdicts: v, explain: ex };
    });
  }

  if (d.mode === 'witnesses') {
    const reports = [];
    const extra = [];
    for (const s of d.statements) {
      if (!s.witness || s.role !== 'axiom' || !s.formula) continue;
      const f = s.formula;
      if (f.t === 'atom') reports.push({ witness: s.witness, atom: f.n, say: 'yes' });
      else if (f.t === 'not' && f.a.t === 'atom') reports.push({ witness: s.witness, atom: f.a.n, say: 'no' });
      else extra.push({ witness: s.witness, formula: f });
    }
    const atomNames = atoms.map((a) => a.n);
    const bv = belnapValues(atomNames, reports);
    const sets = witnessSets(d.witnesses, reports, extra);
    out.belnap = bv;
    out.culprits = culprits(bv);
    out.extra = extra;
    out.perWitness = d.witnesses.map((w, i) => ({ id: w.id, name: w.name, consistent: witnessConsistent(sets[i]), count: sets[i].length }));
    out.discussion = d.queries.filter((q) => q.formula).map((q) => discussionAccepts(sets.filter((s) => s.length), q.formula));
  }

  if (d.mode === 'chunks') {
    const chunks = d.chunks.map((c) => ({ id: c.id, name: c.name, formulas: d.statements.filter((s) => s.chunk === c.id && s.role === 'axiom' && s.formula).map((s) => s.formula) }));
    const res = permeate(chunks, d.channels);
    out.chunks = res;
    const union = chunks.flatMap((c) => c.formulas);
    out.premises = union;
    out.queries = d.queries.filter((q) => q.formula).map((q) => {
      const cp = d.output ? chunkEntails(res, d.output, q.formula) : { na: 'не указан выходной отсек' };
      const v = { CP: cp };
      const ex = {};
      for (const id of logics) {
        v[id] = entails(id, union, q.formula, userLogics);
        ex[id] = explain(id, union, q.formula, v[id], { userLogics });
      }
      return { id: q.id, formula: q.formula, text: q.text, verdicts: v, explain: ex };
    });
  }
  return out;
}

export function modelsFor(d, logicId, opts = {}) {
  const userLogics = userLogicsFrom(opts.userSpecs);
  const prem = d.mode === 'chunks'
    ? d.statements.filter((s) => (opts.chunk ? s.chunk === opts.chunk : true) && s.role === 'axiom' && s.formula).map((s) => s.formula)
    : premisesOf(d);
  const extra = atomsOfAll(d.queries.filter((q) => q.formula).map((q) => q.formula).concat(prem)).concat(d.atoms.map((a) => a.n));
  return modelsOf(logicId, prem, [...new Set(extra)], opts.max || 300, userLogics);
}

export function skyFor(d, logics, opts = {}) {
  const userLogics = userLogicsFrom(opts.userSpecs);
  const prem = d.mode === 'chunks' ? d.statements.filter((s) => s.role === 'axiom' && s.formula).map((s) => s.formula) : premisesOf(d);
  return skyOf(logics, prem, d.queries.filter((q) => q.formula).map((q) => q.formula), userLogics);
}

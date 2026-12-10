// Свидетели: Белнап («как должен думать компьютер») и Яськовский (дискуссия).
// Свидетель сообщает об утверждениях «да» / «нет» / молчит; о составных — формулой.
// Белнап: атом получает значение FDE по тому, что о нём сказано: только «да» — t, только «нет» — f,
// и то и другое — b, ничего — n (объединение по информационному порядку).
import { MATRIX } from './logics.js';
import { entailsM } from './entail.js';
import { discussionAccepts, witnessConsistent } from './d2.js';
import { Not, A, atomsOfAll, key } from './formula.js';

const FDE = MATRIX.FDE;
export const TOLD = { yes: 1, no: -1, silent: 0 };

// reports: [{ witness, atom, say: 'yes'|'no' }] ; extra: [{ witness, formula }]
export function belnapValues(atoms, reports) {
  const out = {};
  for (const a of atoms) {
    const yes = reports.filter((r) => r.atom === a && r.say === 'yes').map((r) => r.witness);
    const no = reports.filter((r) => r.atom === a && r.say === 'no').map((r) => r.witness);
    const v = yes.length && no.length ? 2 : yes.length ? 3 : no.length ? 0 : 1;
    out[a] = { value: v, yes, no };
  }
  return out;
}

// Всё сказанное как набор формул каждого свидетеля
export function witnessSets(witnesses, reports, extra = []) {
  return witnesses.map((w) => {
    const S = [];
    for (const r of reports) if (r.witness === w.id) S.push(r.say === 'yes' ? A(r.atom) : Not(A(r.atom)));
    for (const e of extra) if (e.witness === w.id) S.push(e.formula);
    return S;
  });
}

// Минимальные наборы свидетелей, без которых атом перестаёт быть пресыщенным (b):
// это все пары «кто сказал да» × «кто сказал нет»; убрать надо всех с одной стороны.
export function culprits(bv) {
  const out = [];
  for (const a in bv) if (bv[a].value === 2) out.push({ atom: a, yes: bv[a].yes, no: bv[a].no });
  return out;
}

export function analyzeWitnesses(witnesses, reports, extra, query) {
  const sets = witnessSets(witnesses, reports, extra);
  const union = sets.flat();
  const res = {};
  res.FDE = entailsM(FDE, union, query);
  res.CL = entailsM(MATRIX.CL, union, query);
  res.D2w = discussionAccepts(sets.filter((s) => s.length), query);
  res.perWitness = witnesses.map((w, i) => ({ id: w.id, consistent: witnessConsistent(sets[i]), says: sets[i].map(key) }));
  return res;
}

export { atomsOfAll };

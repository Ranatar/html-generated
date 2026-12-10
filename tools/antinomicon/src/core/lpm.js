// LPm — минимально противоречивое LP (Priest 1991, пропозициональный случай).
// Модель M1 менее противоречива, чем M2, если множество пресыщенных атомов M1 — строгое подмножество такового у M2.
// Γ ⊨m φ, если φ обозначено во всех минимально противоречивых моделях Γ.
import { MATRIX } from './logics.js';
import { search, unsupported } from './entail.js';
import { atomsOfAll, A, Or, Not } from './formula.js';
import { compileM } from './matrix.js';

const LP = MATRIX.LP;
const GLUT = 1;

function minimalModels(premises, extraAtoms) {
  // Атомы вопроса, которых нет в посылках, должны войти в перебор: добавляем тождественно обозначенные p ∨ ¬p.
  const pad = extraAtoms.map((a) => Or(A(a), Not(A(a))));
  const models = [];
  const { atoms } = search(LP, premises.concat(pad), null, (v) => { models.push(v.slice()); return false; });
  const masks = models.map((v) => v.reduce((m, x, i) => x === GLUT ? m | (1 << i) : m, 0));
  const uniq = [...new Set(masks)];
  const minimal = uniq.filter((m) => !uniq.some((o) => o !== m && (o & m) === o));
  const minSet = new Set(minimal);
  return { atoms, models, masks, minimal, minSet };
}

export function entailsLPm(premises, conclusion) {
  const bad = unsupported(LP, premises.concat(conclusion ? [conclusion] : []));
  if (bad) return { na: bad };
  const extra = atomsOfAll(conclusion ? [conclusion] : []);
  const mm = minimalModels(premises, extra);
  if (mm.atoms.length > 24) return { na: 'слишком много атомов для LPm' };
  const index = Object.fromEntries(mm.atoms.map((a, i) => [a, i]));
  const fn = conclusion ? compileM(LP, conclusion, index) : null;
  for (let i = 0; i < mm.models.length; i++) {
    if (!mm.minSet.has(mm.masks[i])) continue;
    if (fn && !LP.isD[fn(mm.models[i])]) {
      return { valid: false, counter: Object.fromEntries(mm.atoms.map((a, j) => [a, mm.models[i][j]])), quarantine: quarantine(mm) };
    }
  }
  return { valid: true, quarantine: quarantine(mm) };
}

function quarantine(mm) {
  return mm.minimal.map((m) => mm.atoms.filter((_, i) => m & (1 << i)));
}

export function lpmModels(premises, extraAtoms = []) {
  const mm = minimalModels(premises, extraAtoms);
  const list = [];
  for (let i = 0; i < mm.models.length; i++) if (mm.minSet.has(mm.masks[i])) list.push(mm.models[i]);
  return { atoms: mm.atoms, list, quarantine: quarantine(mm) };
}

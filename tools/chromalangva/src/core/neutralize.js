// Замеры различимости (спецификация §1.7, Приложение A). Без DOM.
import { deltaE, simulateOklab } from './color.js';
import { ROOTS, ROWS, MOD, THRESHOLDS, stemHue, bodyLab, layerLab } from '../data/phonology.js';

export const MODS = Object.keys(MOD);
export const ROW_KEYS = Object.keys(ROWS);

// «—» нейтрализовано, «±» спорно, «+» различимо
export function verdict(d) {
  if (d < THRESHOLDS.neutralized) return 'neutralized';
  if (d < THRESHOLDS.sure) return 'disputed';
  return 'distinct';
}
export const MARK = { neutralized: '—', disputed: '±', distinct: '+' };

const neighbours = (i) => [(i + 7) % 8, (i + 1) % 8];

// Различимость категории: наименьшее ΔE тела-прототипа до прототипов соседних корней
export function categoryDistance(id, row, mod) {
  const i = ROOTS.findIndex((r) => r.id === id);
  const me = bodyLab(id, 1, row, mod);
  return Math.min(...neighbours(i).map((j) => deltaE(me, bodyLab(ROOTS[j].id, 1, row, mod))));
}

// Различимость соседних ступеней модальности: re→pot, pot→opt, opt→dub, dub→irr
export function modalitySteps(id, row) {
  return MODS.slice(1).map((m, k) => deltaE(bodyLab(id, 1, row, MODS[k]), bodyLab(id, 1, row, m)));
}

// Различимость ступеней корня в теле и в слое
export function stemInBody(id, row, mod) {
  const p = bodyLab(id, 1, row, mod);
  return Math.min(deltaE(p, bodyLab(id, 2, row, mod)), deltaE(p, bodyLab(id, 3, row, mod)));
}
export function stemInLayer(id) {
  const p = layerLab(id, 1);
  return { d12: deltaE(p, layerLab(id, 2)), d13: deltaE(p, layerLab(id, 3)), d23: deltaE(layerLab(id, 2), layerLab(id, 3)) };
}

// Наименьшее расстояние между слоями разных корней
export function layerMinDistance() {
  let m = Infinity;
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) m = Math.min(m, deltaE(layerLab(ROOTS[i].id), layerLab(ROOTS[j].id)));
  return m;
}

// Дихроматия: пары корней, сливающиеся под данным видом зрения
export function cvdPairs(kind, labOf, limit) {
  const labs = ROOTS.map((r) => simulateOklab(labOf(r.id), kind));
  const out = [];
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
    const d = deltaE(labs[i], labs[j]);
    if (d < limit) out.push({ a: ROOTS[i].id, b: ROOTS[j].id, d });
  }
  return out;
}
export const cvdBodies = (kind) => cvdPairs(kind, (id) => bodyLab(id, 1, 'neu', 're'), THRESHOLDS.sure);
export const cvdLayers = (kind) => cvdPairs(kind, (id) => layerLab(id, 1), 0.06);

// Полная карта решётки: для каждой клетки строка × модальность — различимость категории
export function gridMap() {
  const out = {};
  for (const r of ROOTS) {
    out[r.id] = {};
    for (const row of ROW_KEYS) {
      out[r.id][row] = {
        category: Object.fromEntries(MODS.map((m) => [m, categoryDistance(r.id, row, m)])),
        modality: modalitySteps(r.id, row),
        stem: Object.fromEntries(MODS.map((m) => [m, stemInBody(r.id, row, m)])),
      };
    }
  }
  return out;
}

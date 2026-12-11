// Глаза (этап 5): что на листе прочтёт иначе протаноп, дейтераноп, тританоп. Без DOM.
// Сравниваются тела полей друг с другом (категории) и слои со своим телом (видна ли вкладка).
import { deltaE, oklchToOklab, simulateOklab, toGamutOklch } from './color.js';
import { THRESHOLDS } from '../data/phonology.js';
import { lemma } from './gloss.js';

const lab = (lch) => oklchToOklab(toGamutOklch(lch));
const name = (f) => (f.word ? lemma(f.word).replace(/\./g, ' ') : f.numeral ? String(f.numeral.value) : '?');
const CAT = { red: 'процесс', orn: 'отношение', yel: 'качество', grn: 'место', cyn: 'коммуникация', blu: 'сущность', vio: 'время', mag: 'аффект' };

export function eyeReport(R, eye) {
  const items = [];
  const fs = R.fields.filter((f) => f.body && f.word);
  // тела разных категорий, которые сливаются
  for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) {
    const a = fs[i], b = fs[j];
    if (a.category === b.category) continue;
    const d0 = deltaE(lab(a.body), lab(b.body));
    const d1 = deltaE(simulateOklab(lab(a.body), eye), simulateOklab(lab(b.body), eye));
    if (d0 >= THRESHOLDS.sure && d1 < THRESHOLDS.sure) items.push({ kind: 'bodies', a: a.id, b: b.id, d0, d1, text: `«${name(a)}» (${CAT[a.category]}) и «${name(b)}» (${CAT[b.category]}): тела почти одного цвета` });
  }
  // слои, пропадающие на своём теле; полоса времени
  for (const f of fs) {
    const B = simulateOklab(lab(f.body), eye);
    for (const l of f.layers) {
      if (!l.lch) continue;
      const d0 = deltaE(lab(f.body), lab(l.lch));
      const d1 = deltaE(B, simulateOklab(lab(l.lch), eye));
      if (d0 >= THRESHOLDS.sure && d1 < THRESHOLDS.sure) items.push({ kind: 'layer', a: f.id, d0, d1, text: `«${name(f)}»: ${l.kind === 'spk' ? 'вкрапления' : 'вкладка'} (${CAT[l.root]}) почти не видны на теле` });
    }
    if (f.tense) {
      const d1 = deltaE(B, simulateOklab(lab(f.tense.lch), eye));
      if (d1 < THRESHOLDS.sure) items.push({ kind: 'tense', a: f.id, d0: deltaE(lab(f.body), lab(f.tense.lch)), d1, text: `«${name(f)}»: полоса времени теряется на теле` });
    }
  }
  return items;
}

// Время сквозь глаз: различимы ли прошедшее, настоящее и будущее друг от друга
export function tenseUnder(eye, tenseLch) {
  const L = Object.fromEntries(Object.entries(tenseLch).map(([k, v]) => [k, simulateOklab(lab(v), eye)]));
  return { pst_now: deltaE(L.pst, L.now), now_fut: deltaE(L.now, L.fut), pst_fut: deltaE(L.pst, L.fut) };
}

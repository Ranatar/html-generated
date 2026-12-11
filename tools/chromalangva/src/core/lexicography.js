// Лексикограф и опыты (этап 5), без DOM: проверка нового слова (состав Х-1, слияния, соседи),
// слово после правила, опыты «сказать неразличимое» с замерами ΔE.
import { ALL, key, canon, RULES, parseFormula, specMerges, lookup } from './lexicon.js';
import { deltaE, simulateOklab } from './color.js';
import { ROOTS, bodyLab, layerLab, THRESHOLDS } from '../data/phonology.js';
import { categoryDistance, modalitySteps, stemInBody, cvdBodies, verdict } from './neutralize.js';
import { lemma } from './gloss.js';

export const EYES = ['protan', 'deutan', 'tritan'];
export const EYE_NAME = { protan: 'протаноп', deutan: 'дейтераноп', tritan: 'тританоп' };
const clone = (o) => JSON.parse(JSON.stringify(o));
const say = (w) => lemma(w).replace(/\./g, ' ');

// Проверка слова: нарушения состава, с кем сливается, ближайшие соседи (отличие в одном канале)
export function checkWord(w) {
  const problems = [];
  if (w.layers.length > 3) problems.push(`слоёв ${w.layers.length}: больше трёх поле не читается`);
  for (const l of w.layers) if (l.kind === 'acc' && l.root === w.body.root && w.body.root !== 'vio') problems.push('вкладка своего корня неотличима от тела (кроме фиолетового)');
  const roots = w.layers.filter((l) => l.kind === 'acc' || l.kind === 'spk').map((l) => l.root + ':' + l.kind);
  if (new Set(roots).size < roots.length) problems.push('два одинаковых слоя');
  for (const l of w.layers) if (l.kind === 'bnd' && l.from.root !== l.to.root) problems.push('полосы — только внутри одного корня');
  // 2.6 (§8.2): антоним, у которого основа — качество, — кандидат в шкалу: пара на одной шкале — одно слово и мера
  if (w.body.root === 'yel' && w.layers.some((l) => l.kind === 'spk' && l.tone === 'blk')) problems.push('противоположное качество — кандидат в шкалу: одно слово и мера 1–9 (§3.17), а не чёрные вкрапления');
  const k = key(w);
  const merges = ALL.filter((x) => key(x) === k && x.id !== w.id);
  const near = [];
  for (const x of ALL) {
    if (x.id === w.id || (x.fused && x.fused.length) || x.body.root !== w.body.root) continue;
    const sameLayers = layerSig(x) === layerSig(w);
    if (x.sil !== w.sil && sameLayers) near.push({ w: x, by: 'силуэт', d: null });
    else if (x.sil === w.sil && !sameLayers) {
      const diff = oneLayerDiff(w, x);
      if (diff) near.push({ w: x, by: diff.how || (diff.pair ? 'цвет слоя' : 'слой'), d: diff.d, eyes: diff.eyes, pair: diff.pair });
    }
  }
  near.sort((a, b) => (a.d ?? 1) - (b.d ?? 1));
  return { problems, merges, near };
}
const layerSig = (w) => w.layers.map((l) => l.kind + ':' + (l.root || l.tone || l.type || (l.from && l.from.root))).sort().join(',');

// Слова, отличные ровно одним слоем: насколько различимы отличающиеся слои — и глазами дихроматов
function oneLayerDiff(a, b) {
  const A = a.layers.map((l) => l.kind + ':' + (l.root || l.tone || l.type)), B = b.layers.map((l) => l.kind + ':' + (l.root || l.tone || l.type));
  const onlyA = A.filter((x) => !B.includes(x)), onlyB = B.filter((x) => !A.includes(x));
  if (onlyA.length > 1 || onlyB.length > 1 || (!onlyA.length && !onlyB.length)) return null;
  if (onlyA.length === 1 && onlyB.length === 1) {
    const [ka, ra] = onlyA[0].split(':'), [kb, rb] = onlyB[0].split(':');
    if (ka !== kb) return { d: null, how: 'вид слоя (вкладка ↔ вкрапления)' };
    if (!ROOTS.some((r) => r.id === ra) || !ROOTS.some((r) => r.id === rb)) return { d: null };
    const la = layerLab(ra), lb = layerLab(rb);
    return { d: deltaE(la, lb), eyes: Object.fromEntries(EYES.map((e) => [e, deltaE(simulateOklab(la, e), simulateOklab(lb, e))])), pair: [ra, rb] };
  }
  return { d: null };
}

// Слово из формулы с проверкой; ошибки формулы — текстом
export function wordFromFormula(f, row = 'neu') {
  try { const w = parseFormula(f); w.row = row; w.id = '·новое'; w.ru = 'новое слово'; w.f = f; return { w }; } catch (e) { return { error: e.message }; }
}

// Правило словообразования: результат и совпадение с готовым словом словаря
export const RULE_NAME = { ABSTR: 'отвлечение', CONCR: 'воплощение', AGENT: 'деятель', INSTR: 'орудие', PLACE: 'место', DIM: 'умаление', AUG: 'усиление', ANT: 'противоположное' };
export function applyRule(w, rule) {
  const out = RULES[rule](clone(w));
  const same = ALL.find((x) => key(x) === key(out));
  return { w: out, formula: canon(out), same };
}

// ── Опыты «сказать неразличимое» (план §6.5) ──
export function experiments() {
  const out = [];
  const merges = specMerges();
  // суть безразлична к форме; облик — к содержанию
  // строка (абстрактность) — грамматика, поэтому в опыте у обоих одна и та же
  // для чистоты опыта — пара с одной ступенью тела (иначе разницу видно, хотя язык её не читает, §1.4)
  const pairOf = (g, spec) => {
    let a = g[0], b = g[1];
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) if (g[i].body.step === g[j].body.step) { a = g[i]; b = g[j]; i = g.length; break; }
    const row = a.row || 'neu';
    return [`${a.id}.${row}.${spec}`, `${b.id}.${row}.${spec}`, a, b];
  };
  const sameStep = (g) => g.some((x, i) => g.some((y, j) => j > i && x.body.step === y.body.step));
  for (const g of merges.cte.filter(sameStep).slice(0, 3)) { const [a, b, wa, wb] = pairOf(g, 'cte'); out.push({ group: 'Суть безразлична к форме', a, b, measure: 0, note: `«${say(wa)}» и «${say(wb)}» различаются только силуэтом, а у сути силуэта нет` }); }
  for (const g of merges.csv.filter(sameStep).slice(0, 3)) { const [a, b, wa, wb] = pairOf(g, 'csv'); out.push({ group: 'Облик безразличен к содержанию', a, b, measure: 0, note: `«${say(wa)}» и «${say(wb)}» различаются только слоями, а у облика слоёв нет` }); }
  // ирреалис стирает категорию
  const roots = ROOTS.map((r) => r.id);
  for (let i = 0; i < 8; i++) {
    const a = roots[i], b = roots[(i + 1) % 8];
    for (const row of ['abs', 'neu', 'con']) {
      const d = deltaE(bodyLab(a, 1, row, 'irr'), bodyLab(b, 1, row, 'irr'));
      if (d < THRESHOLDS.neutralized && out.filter((x) => x.group === 'Ирреалис стирает категорию').length < 4) out.push({ group: 'Ирреалис стирает категорию', a: `#(${a}.cir).${row}.irr`, b: `#(${b}.cir).${row}.irr`, measure: d, note: `${ROOTS[i].cat} и ${ROOTS[(i + 1) % 8].cat}: в ирреалисе хрома почти исчезает, тон не держится` });
    }
  }
  // ступень тела мотивирует, но не различает
  for (const id of ['blu', 'red']) out.push({ group: 'Ступень тела не различает', a: `#(${id}.cir)`, b: `#(${id}^3.cir)`, measure: stemInBody(id, 'neu', 're'), note: 'ступени тела стоят у порога: различение доверено силуэту и слоям' });
  // модальность читается только рядом
  {
    const MODS = ['re', 'pot', 'opt', 'dub', 'irr'];
    const st = modalitySteps('red', 'neu');
    const k = st.indexOf(Math.min(...st));
    out.push({ group: 'Модальность — только при сравнении', a: `fly.${MODS[k]} { ag: bird }`, b: `fly.${MODS[k + 1]} { ag: bird }`, measure: st[k], register: true, note: 'соседние ступени модальности различимы рядом, но не по памяти: потому камертон' });
  }
  // дихроматия
  for (const e of EYES) for (const p of cvdBodies(e).slice(0, 2)) out.push({ group: `Глаз дихромата: ${EYE_NAME[e]}`, a: `#(${p.a}.cir)`, b: `#(${p.b}.cir)`, eye: e, measure: p.d, note: `${ROOTS.find((r) => r.id === p.a).cat} и ${ROOTS.find((r) => r.id === p.b).cat} для ${EYE_NAME[e]}а почти совпадают` });
  // регистровое различие: рядом видно, по памяти — нет; поэтому не выше «спорно»
  return out.map((x) => ({ ...x, verdict: x.register && verdict(x.measure) === 'distinct' ? 'disputed' : verdict(x.measure) }));
}

// Карта «тон × светлота»: где категория и модальность ещё различимы
export function readabilityMap() {
  return ROOTS.map((r) => ({
    root: r.id, cat: r.cat,
    rows: ['abs', 'neu', 'con'].map((row) => ({ row, cat: ['re', 'pot', 'opt', 'dub', 'irr'].map((m) => verdict(categoryDistance(r.id, row, m))), mod: modalitySteps(r.id, row).map(verdict) })),
  }));
}
export { lookup };

// Ядро «Хромалангвы — холста»: запись → дерево → проверка → реализация → глосс, опись, подстрочник,
// чтение по шагам с замечаниями о нейтрализациях (§7).
import { parse, check, ParseError } from './parse.js';
import { serialize } from './serialize.js';
import { gloss, interlinear, lemma } from './gloss.js';
import { realize } from './realize.js';
import { describe } from './describe.js';
import { lookup, specMerges } from './lexicon.js';
import { verdict, categoryDistance } from './neutralize.js';
import { ROOTS } from '../data/phonology.js';

export { parse, serialize, check, realize, describe, gloss, interlinear, lookup, ParseError };

const CAT = Object.fromEntries(ROOTS.map((r) => [r.id, r.cat]));
const ROW_WORD = { abs: 'отвлечённое', neu: 'обычное', con: 'вещественное' };
const MOD_WORD = { re: 'реалис', pot: 'потенциалис', opt: 'оптатив', dub: 'дубитатив', irr: 'ирреалис' };

let mergeIndex = null;
function merges() {
  if (mergeIndex) return mergeIndex;
  const { cte, csv } = specMerges();
  const idx = { cte: new Map(), csv: new Map() };
  for (const [k, groups] of Object.entries({ cte, csv })) for (const g of groups) for (const w of g) idx[k].set(w.id, g.filter((x) => x.id !== w.id).map((x) => x.id));
  mergeIndex = idx;
  return idx;
}

// Замечания четырёх уровней (план §5): не рисуется · не читается · спорно · маркировано
export function notes(r) {
  const out = [];
  for (const f of r.fields) {
    if (!f.word || !f.category) continue;
    const name = lemma(f.word);
    const v = verdict(categoryDistance(f.category, f.row, f.mod));
    if (v === 'neutralized') out.push({ level: 'unreadable', field: f.id, text: `«${name}»: в клетке «${ROW_WORD[f.row]}, ${MOD_WORD[f.mod]}» категория (${CAT[f.category]}) глазом не различима` });
    else if (v === 'disputed') out.push({ level: 'disputed', field: f.id, text: `«${name}»: категория в этой клетке различима лишь рядом с соседями` });
    if (['pot', 'opt', 'dub'].includes(f.mod) && !(r.frame && r.frame.tune)) out.push({ level: 'disputed', field: f.id, text: `«${name}»: модальность (${MOD_WORD[f.mod]}) на ненастроенном листе читается только регистрово` });
    if (f.spec !== 'bsc' && f.node.lex.kind === 'word') {
      const m = merges()[f.spec].get(f.node.lex.id);
      if (m && m.length) out.push({ level: 'unreadable', field: f.id, text: `«${name}» в ${f.spec === 'cte' ? 'сути' : 'облике'} сливается с: ${m.map((id) => lemma(lookup(id))).join(', ')}` });
    }
    if (f.word.layers.length + (f.tense ? 1 : 0) + (f.negHalo ? 1 : 0) > 4) out.push({ level: 'disputed', field: f.id, text: `«${name}»: на поле больше четырёх знаков — читается тяжело` });
  }
  return out;
}

// Чтение по шагам (§7)
export function steps(r) {
  const out = [];
  const fr = r.frame || {};
  out.push(['Лист', (fr.tune ? 'настроен (камертон)' : 'без камертона') + (fr.reg ? `, регистр ${fr.reg}` : '') + (fr.dia ? `, диалект ${fr.dia}` : '')]);
  const cores = r.fields.filter((f) => f.core && f.depth === 0);
  out.push(['Ядро', cores.map((c) => (c.word ? lemma(c.word) : '?')).join('; ')]);
  if (r.operators.length || r.lines.some((l) => l.expr)) out.push(['Операторы', r.operators.map((o) => `${o.illoc === 'asr' ? 'утверждение' : { ver: 'вопрос', dir: 'повеление', dec: 'объявление', adm: 'предостережение' }[o.illoc]}${o.achro ? ', ' + o.achro.sense : ''}`).concat(r.lines.filter((l) => l.expr).map((l) => 'возглас: ' + lemma(l.expr.word))).join('; ')]);
  const ws = r.fields.filter((f) => f.word);
  out.push(['Категории', ws.map((f) => `${lemma(f.word)} — ${CAT[f.category]}`).join('; ')]);
  out.push(['Абстрактность и модальность', ws.map((f) => `${lemma(f.word)}: ${ROW_WORD[f.row]}, ${MOD_WORD[f.mod]}`).join('; ')]);
  const t = ws.filter((f) => f.tense);
  if (t.length) out.push(['Время', t.map((f) => `${lemma(f.word)}: ${{ 1: 'настоящее', 2: 'прошедшее', 3: 'будущее' }[f.tense.step]}${f.tense.remote ? ', давнее' : ''}`).join('; ')]);
  return out;
}

export function processText(src) {
  let tree;
  try { tree = parse(src); } catch (e) { return { errors: [e.message], problems: [], notes: [] }; }
  const problems = check(tree, lookup);
  const r = realize(tree);
  return {
    errors: [], problems, tree, realized: r,
    canonical: serialize(tree), gloss: gloss(tree, lookup), interlinear: interlinear(tree, lookup),
    description: describe(r), steps: steps(r), notes: notes(r),
  };
}

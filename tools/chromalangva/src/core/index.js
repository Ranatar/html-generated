// Ядро «Хромалангвы — холста»: запись → дерево → проверка → реализация → глосс, опись, подстрочник,
// чтение по шагам с замечаниями о нейтрализациях (§7).
import { parse, check, ParseError } from './parse.js';
import { serialize } from './serialize.js';
import { gloss, interlinear, lemma } from './gloss.js';
import { realize } from './realize.js';
import { describe } from './describe.js';
import { lookup, specMerges } from './lexicon.js';
import { verdict, categoryDistance } from './neutralize.js';
import { ROOTS, bodyLab, THRESHOLDS } from '../data/phonology.js';
import { layout } from './layout.js';
import { deltaE, toGamutOklch, oklchToOklab } from './color.js';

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
    // не рисуется: цвет вышел за охват sRGB дальше порога различения
    const g = toGamutOklch(f.body);
    if (deltaE(oklchToOklab(g), oklchToOklab(f.body)) >= THRESHOLDS.neutralized) out.push({ level: 'unrendered', field: f.id, text: `«${name}»: цвет тела вне охвата экрана — нарисован ближайшим` });
    // маркировано: слово не в своей строке, представляемое, фокус
    if (f.node.lex.kind === 'word' && f.word.row && f.row !== f.word.row && !f.word.derived) out.push({ level: 'marked', field: f.id, text: `«${name}»: не в своей строке (${ROW_WORD[f.word.row]} → ${ROW_WORD[f.row]})` });
    if (f.ess === 'rpv') out.push({ level: 'marked', field: f.id, text: `«${name}»: представляемое — переворот или выемка` });
    if (f.focus) out.push({ level: 'marked', field: f.id, text: `«${name}»: в фокусе — внахлёст поверх головы` });
  }
  // одновременный контраст (A.6, п. 8): малое поле рядом с большим сдвигается от его цвета
  try {
    const L = layout(r);
    const fs = r.fields.filter((f) => f.word && f.body);
    for (const f of fs) {
      const a = L.fields[f.id];
      for (const g of fs) {
        const b = L.fields[g.id];
        if (g === f || b.r < a.r * 1.4 || g.category === f.category) continue;
        if (Math.hypot(a.x - b.x, a.y - b.y) > a.r + b.r + 30) continue;
        // простая модель: видимый цвет отталкивается от цвета соседа тем сильнее, чем сосед больше
        const k = 0.25 * Math.min(1, (b.r / a.r - 1) / 2);
        const me = oklchToOklab(f.body), big = oklchToOklab(g.body);
        const seen = me.map((v, i) => v + k * (v - big[i]));
        if (deltaE(seen, me) < THRESHOLDS.neutralized) continue;
        const others = ROOTS.filter((x) => x.id !== f.category).map((x) => ({ id: x.id, before: deltaE(me, bodyLab(x.id, 1, f.row, f.mod)), after: deltaE(seen, bodyLab(x.id, 1, f.row, f.mod)) }));
        const worst = others.filter((o) => o.after < THRESHOLDS.identify && o.after < o.before - 0.01).sort((p, q) => p.after - q.after)[0];
        if (worst && !out.some((n) => n.field === f.id && /контраст/.test(n.text))) out.push({ level: 'disputed', field: f.id, text: `«${lemma(f.word)}» рядом с большим «${lemma(g.word)}»: одновременный контраст подводит его к категории «${CAT[worst.id]}» — спорно` });
      }
    }
  } catch (e) { /* без раскладки */ }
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

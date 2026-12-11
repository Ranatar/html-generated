// Диалекты и регистры (§10), без DOM. Диалект двигает признаки только внутри допусков:
// тон — в пределах сектора корня, не дальше трети пути к его краю; ширину и мягкость связок;
// стилизацию силуэтов. Светлоту, хрому, кромку, фактуру и размер не трогает.
// Здесь же — прежнее правило 1.0 «буквально»: какие прочтения при нём переворачиваются.
import { ROOTS, sectorBounds } from '../data/phonology.js';
import { parse } from './parse.js';
import { serialize } from './serialize.js';
import { walk, bodyRoot } from './edit.js';
import { interlinear } from './gloss.js';
import { lookup } from './lexicon.js';

export const DIALECTS = {
  north: { name: 'северный', edge: 'cold', link: 0.6, sil: 'hard' },
  south: { name: 'южный', edge: 'warm', link: 1.5, sil: null },
  mountain: { name: 'горный', edge: null, link: 0.85, sil: 'tall' },
  coast: { name: 'прибрежный', edge: null, link: 1.1, sil: 'round' },
};
export const STYLES = { poetic: 'поэтический', sci: 'научный' };

const wrap = (h) => ((h % 360) + 360) % 360;
const arc = (a, b) => { let d = wrap(b - a); if (d > 180) d -= 360; return d; };   // кратчайший путь a → b
// теплота тона: 1 у красно-оранжевого (40°), −1 у сине-голубого (220°)
export const warmth = (h) => Math.cos(((h - 40) * Math.PI) / 180);

// Тон в диалекте: к холодному или тёплому краю своего сектора, на треть оставшегося пути
export function dialectHue(h, dia) {
  const D = DIALECTS[dia];
  if (!D || !D.edge) return h;
  let best = ROOTS[0];
  for (const r of ROOTS) if (Math.abs(arc(h, r.h)) < Math.abs(arc(h, best.h))) best = r;
  const [lo, hi] = sectorBounds(best.id);
  // холодный край сектора — тот, что холоднее; тёплый — что теплее
  const colder = warmth(lo) < warmth(hi) ? lo : hi, warmer = colder === lo ? hi : lo;
  const edge = D.edge === 'cold' ? colder : warmer;
  return wrap(h + arc(h, edge) / 3);
}
export const dialectLch = ([L, C, h], dia) => (C < 0.03 ? [L, C, h] : [L, C, dialectHue(h, dia)]);

// Правило 1.0 буквально: северный «больше резких границ» = перфектив, формальный «приглушённые тона» = оптатив
export const LITERAL = {
  north: { name: 'северный по 1.0: «больше резких границ»', apply: (n, root) => { if (root === 'red' && n.gram.spec !== 'cte') { n.gram.aspect = 'pf'; return true; } return false; } },
  formal: { name: 'формальный по 1.0: «приглушённые тона»', apply: (n) => { if ((n.gram.mod || 're') === 're') { n.gram.mod = 'opt'; return true; } return false; } },
};
export function literal10(text, kind) {
  const t = parse(text);
  const before = interlinear(parse(text), lookup);
  let changed = 0;
  for (const e of walk(t)) {
    if (!['word', 'pron', 'fuse', 'formula', 'number'].includes(e.node.lex.kind)) continue;
    const g0 = JSON.stringify(e.node.gram);
    if (e.node.lex.kind === 'pron' && e.node.implied) { e.node.lex = { kind: 'word', id: e.node.lex.lex }; delete e.node.implied; }
    if (LITERAL[kind].apply(e.node, bodyRoot(e.node)) && JSON.stringify(e.node.gram) !== g0) changed++;
  }
  const out = serialize(t);
  return { text: out, changed, before, after: interlinear(parse(out), lookup) };
}

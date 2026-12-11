// Случайные тексты для круговых тестов (запись, раскладка)
import { ALL } from '../src/core/lexicon.js';
import { TAGS, ROLES, GRADES } from '../src/core/parse.js';

export function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];

export function randomText(r) {
  const words = ALL.filter((w) => !(w.fused && w.fused.length)).map((w) => w.id);
  const verbs = ALL.filter((w) => w.body.root === 'red').map((w) => w.id);
  const nouns = ALL.filter((w) => w.body.root === 'blu').map((w) => w.id);
  const rels = ALL.filter((w) => w.body.root === 'orn').map((w) => w.id);
  const mags = ALL.filter((w) => w.body.root === 'mag').map((w) => w.id);
  const tagsFor = (core) => {
    const cats = ['num', 'def', 'row', 'mod', 'evid', 'spec', 'ext'].concat(core ? ['aspect', 'phase', 'tense', 'neg'] : []);
    let s = '';
    const chosen = {};
    for (const c of cats) if (r() < 0.3) chosen[c] = pick(r, TAGS[c]);
    if (chosen.num && chosen.num !== 'sg') { if (r() < 0.5) chosen.sep = pick(r, TAGS.sep); if (r() < 0.5) chosen.sim = pick(r, TAGS.sim); }
    for (const c of ['num', 'sep', 'sim', 'def', 'person', 'row', 'spec', 'aspect', 'phase', 'ext', 'mod', 'tense', 'evid', 'neg', 'voice']) if (chosen[c]) s += '.' + chosen[c];
    return s;
  };
  const item = (depth) => {
    const k = r();
    if (k < 0.08) return `"Имя${Math.floor(r() * 9)}"@${pick(r, ['being', 'thing', 'place'])}`;
    if (k < 0.12) return '=' + pick(r, ['red', 'orn', 'yel', 'grn', 'cyn', 'blu', 'vio', 'mag']);
    if (k < 0.18) return pick(r, nouns) + '&' + (r() < 0.5 ? `[${pick(r, rels)}]` : '') + pick(r, nouns);
    if (k < 0.24 && depth < 2) return '@' + (r() < 0.4 ? pick(r, ['say', 'think', 'aside', 'eg']) : '') + '(' + clause(depth + 1) + ')';
    if (k < 0.28) return pick(r, ['i', 'you', 'we', 'wex']);
    if (k < 0.31) return String(Math.floor(r() * (r() < 0.7 ? 100 : 1000000)));
    return pick(r, words) + (r() < 0.1 ? '+' + pick(r, ['abstr', 'dim', 'ant']) : '') + tagsFor(false) + (depth < 2 && r() < 0.2 ? deps(depth + 1) : '');
  };
  const deps = (depth) => {
    const n = 1 + Math.floor(r() * 3);
    const list = [];
    for (let i = 0; i < n; i++) {
      const it = item(depth);
      const link = !it.startsWith('@') && r() < 0.1 ? '…' : '';
      list.push(pick(r, ROLES) + (r() < 0.2 ? `[${pick(r, rels)}]` : '') + ': ' + link + it);
    }
    return ' { ' + list.join(' ; ') + ' }';
  };
  const op = () => (r() < 0.5 ? pick(r, ['?', '!', '§', '!!']) + (r() < 0.5 ? pick(r, GRADES.filter((g) => g !== 'G1')) : '') : pick(r, GRADES));
  const clause = (depth) => (depth === 0 && r() < 0.2 ? op() + ' ' : '') + (r() < 0.1 ? `(${pick(r, verbs)} ~ ${pick(r, verbs)})` + tagsFor(true) : pick(r, verbs) + tagsFor(true)) + (r() < 0.8 ? deps(depth) : '');
  const line = () => clause(0) + (r() < 0.2 ? ' | ' + clause(0) : '') + (r() < 0.15 ? ` ‹${pick(r, mags)}›` : '');
  const n = 1 + Math.floor(r() * 3);
  let t = r() < 0.2 ? '⟦tune⟧\n' : '';
  for (let i = 0; i < n; i++) t += (i ? (r() < 0.5 ? '\n/\n' : `\n⟨${pick(r, rels)}⟩\n`) : '') + line();
  return t;
}


// Формулы: разбор, запись, обход.
// Узлы: {t:'atom', n}, {t:'top'}, {t:'bot'}, {t:'not', a}, {t:'cons', a},
//       {t:'and'|'or'|'imp'|'iff'|'oimp'|'oiff', a, b}
//   imp/iff — материальные (¬A ∨ B и его двусторонний вариант) во всех логиках;
//   oimp/oiff — «своя» импликация логики (RM3, Ł3, LFI1, C1, D2 — Cd/Ed; где своей нет — материальная);
//   cons — ∘A, «A непротиворечиво» (LFI1, C1);
//   {t:'st', s, a} — предикаты статуса катушкоти (Priest 2010): Tr⟨A⟩ «A истинно», Fa⟨A⟩ = Tr⟨¬A⟩,
//     T⟨A⟩ = Tr⟨A⟩ ∧ ¬Fa⟨A⟩, F⟨A⟩ = ¬Tr⟨A⟩ ∧ Fa⟨A⟩, B⟨A⟩ = Tr⟨A⟩ ∧ Fa⟨A⟩, N⟨A⟩ = ¬Tr⟨A⟩ ∧ ¬Fa⟨A⟩ (∧ ¬E⟨A⟩ в FDEφ),
//     E⟨A⟩ «A пусто» — только в FDE и FDEφ.

export const OPS = {
  not: { sym: '¬', ascii: '~', arity: 1 },
  cons: { sym: '∘', ascii: '@', arity: 1 },
  and: { sym: '∧', ascii: '&', arity: 2, prec: 4 },
  or: { sym: '∨', ascii: '|', arity: 2, prec: 3 },
  imp: { sym: '⊃', ascii: '->', arity: 2, prec: 2, right: true },
  oimp: { sym: '→', ascii: '=>', arity: 2, prec: 2, right: true },
  iff: { sym: '≡', ascii: '<->', arity: 2, prec: 1 },
  oiff: { sym: '↔', ascii: '<=>', arity: 2, prec: 1 },
};

const TOKENS = [
  ['<=>', 'oiff'], ['<->', 'iff'], ['=>', 'oimp'], ['->', 'imp'],
  ['↔', 'oiff'], ['≡', 'iff'], ['→', 'oimp'], ['⊃', 'imp'],
  ['¬', 'not'], ['~', 'not'], ['∘', 'cons'], ['@', 'cons'], ['°', 'cons'],
  ['∧', 'and'], ['&', 'and'], ['∨', 'or'], ['|', 'or'],
  ['⊤', 'top'], ['⊥', 'bot'], ['(', 'lp'], [')', 'rp'], ['⟩', 'rang'], ['>', 'rang'],
];
export const STATUS = ['Tr', 'Fa', 'T', 'F', 'B', 'N', 'E'];

export class FormulaError extends Error {
  constructor(msg, pos) { super(msg); this.pos = pos; }
}

function tokenize(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    const st = /^(Tr|Fa|T|F|B|N|E)(<|⟨)/.exec(src.slice(i));
    if (st && !/^(<-|<=)/.test(src.slice(i + st[1].length))) {
      out.push({ k: 'st', s: st[1], pos: i, len: st[0].length });
      i += st[0].length;
      continue;
    }
    let hit = null;
    for (const [s, k] of TOKENS) if (src.startsWith(s, i)) { hit = [s, k]; break; }
    if (hit) { out.push({ k: hit[1], pos: i, len: hit[0].length }); i += hit[0].length; continue; }
    const m = /^[a-z][a-z0-9_]*/.exec(src.slice(i));
    if (m) { out.push({ k: 'atom', n: m[0], pos: i, len: m[0].length }); i += m[0].length; continue; }
    if (c === 'T' || c === 'F') {
      const next = src[i + 1];
      if (!next || !/[A-Za-z0-9_]/.test(next)) { out.push({ k: c === 'T' ? 'top' : 'bot', pos: i, len: 1 }); i++; continue; }
    }
    throw new FormulaError(/[A-ZА-Яа-яЁё]/.test(c)
      ? 'Атом пишется строчными латинскими буквами: «' + c + '» здесь не годится'
      : 'Непонятный знак «' + c + '»', i);
  }
  out.push({ k: 'end', pos: src.length, len: 0 });
  return out;
}

const BIN = ['and', 'or', 'imp', 'oimp', 'iff', 'oiff'];

export function parseFormula(src) {
  const toks = tokenize(src);
  let p = 0;
  const peek = () => toks[p];
  function primary() {
    const t = peek();
    if (t.k === 'not' || t.k === 'cons') { p++; return { t: t.k, a: primary() }; }
    if (t.k === 'st') {
      p++;
      const f = expr(0);
      if (peek().k !== 'rang') throw new FormulaError('Не хватает закрывающей угловой скобки ⟩ у ' + t.s + '⟨…⟩', peek().pos);
      p++;
      return { t: 'st', s: t.s, a: f };
    }
    if (t.k === 'atom') { p++; return { t: 'atom', n: t.n }; }
    if (t.k === 'top' || t.k === 'bot') { p++; return { t: t.k }; }
    if (t.k === 'lp') {
      p++;
      const f = expr(0);
      if (peek().k !== 'rp') throw new FormulaError('Не хватает закрывающей скобки', peek().pos);
      p++;
      return f;
    }
    if (t.k === 'end') throw new FormulaError('Формула оборвалась: ждали атом или скобку', t.pos);
    throw new FormulaError('Здесь ждали атом, отрицание или скобку, а стоит «' + (OPS[t.k] ? OPS[t.k].sym : t.k === 'rp' ? ')' : t.k === 'rang' ? '⟩' : t.k) + '»', t.pos);
  }
  function expr(minPrec) {
    let left = primary();
    for (;;) {
      const t = peek();
      if (!BIN.includes(t.k)) break;
      const op = OPS[t.k];
      if (op.prec < minPrec) break;
      p++;
      const right = expr(op.right ? op.prec : op.prec + 1);
      left = { t: t.k, a: left, b: right };
    }
    return left;
  }
  const f = expr(0);
  if (peek().k !== 'end') {
    const t = peek();
    throw new FormulaError(t.k === 'rp' ? 'Лишняя закрывающая скобка' : t.k === 'rang' ? 'Лишняя угловая скобка ⟩' : 'Лишнее после конца формулы', t.pos);
  }
  return f;
}

// Запись с наименьшим числом скобок. style: 'uni' | 'ascii'
export function show(f, style = 'uni') {
  const sym = (k) => style === 'ascii' ? OPS[k].ascii : OPS[k].sym;
  function go(f, ctx, side) {
    switch (f.t) {
      case 'atom': return f.n;
      case 'top': return style === 'ascii' ? 'T' : '⊤';
      case 'bot': return style === 'ascii' ? 'F' : '⊥';
      case 'not': case 'cons': return sym(f.t) + go(f.a, 9);
      case 'st': return f.s + (style === 'ascii' ? '<' + go(f.a, 0) + '>' : '⟨' + go(f.a, 0) + '⟩');
      default: {
        const op = OPS[f.t];
        const s = go(f.a, op.prec, 'l') + ' ' + sym(f.t) + ' ' + go(f.b, op.prec, 'r');
        const need = op.prec < ctx || (op.prec === ctx && (side === (op.right ? 'l' : 'r') || ctx === 1)) || (f.t === 'and' && ctx === 3);
        return need ? '(' + s + ')' : s;
      }
    }
  }
  return go(f, 0);
}

export const key = (f) => show(f, 'ascii');

export function atomsOf(f, acc = new Set()) {
  if (f.t === 'atom') acc.add(f.n);
  if (f.a) atomsOf(f.a, acc);
  if (f.b) atomsOf(f.b, acc);
  return acc;
}

export function atomsOfAll(list) {
  const s = new Set();
  for (const f of list) atomsOf(f, s);
  return [...s].sort();
}

export function hasCons(f) { return f.t === 'cons' || (f.a ? hasCons(f.a) : false) || (f.b ? hasCons(f.b) : false); }
export function hasStatus(f) { return f.t === 'st' || (f.a ? hasStatus(f.a) : false) || (f.b ? hasStatus(f.b) : false); }

export function connectivesOf(f, acc = new Set()) {
  if (f.t !== 'atom') acc.add(f.t);
  if (f.a) connectivesOf(f.a, acc);
  if (f.b) connectivesOf(f.b, acc);
  return acc;
}

export function subformulas(f, acc = new Map()) {
  const k = key(f);
  if (acc.has(k)) return acc;
  if (f.a) subformulas(f.a, acc);
  if (f.b) subformulas(f.b, acc);
  acc.set(k, f);
  return acc;
}

export function size(f) { return 1 + (f.a ? size(f.a) : 0) + (f.b ? size(f.b) : 0); }

export const A = (n) => ({ t: 'atom', n });
export const Not = (a) => ({ t: 'not', a });
export const And = (a, b) => ({ t: 'and', a, b });
export const Or = (a, b) => ({ t: 'or', a, b });
export const Imp = (a, b) => ({ t: 'imp', a, b });
export const Cons = (a) => ({ t: 'cons', a });

// Переписать через ¬ ∧ ∨ (материальная импликация и эквиваленция раскрываются).
export function toNNFBase(f) {
  switch (f.t) {
    case 'atom': case 'top': case 'bot': return f;
    case 'not': return Not(toNNFBase(f.a));
    case 'and': case 'or': return { t: f.t, a: toNNFBase(f.a), b: toNNFBase(f.b) };
    case 'imp': return Or(Not(toNNFBase(f.a)), toNNFBase(f.b));
    case 'iff': { const a = toNNFBase(f.a), b = toNNFBase(f.b); return And(Or(Not(a), b), Or(Not(b), a)); }
    default: return { t: f.t, a: f.a && toNNFBase(f.a), b: f.b && toNNFBase(f.b) };
  }
}

export function parseList(src) {
  // «A, B; C» — несколько формул через запятую или точку с запятой (не внутри скобок)
  const parts = [];
  let depth = 0, cur = '', start = 0;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '(') depth++;
    if (c === ')') depth--;
    if ((c === ',' || c === ';') && depth === 0) { parts.push([cur, start]); cur = ''; start = i + 1; continue; }
    cur += c;
  }
  parts.push([cur, start]);
  const out = [];
  for (const [s, off] of parts) {
    if (!s.trim()) continue;
    try { out.push(parseFormula(s)); } catch (e) { if (e instanceof FormulaError) throw new FormulaError(e.message, e.pos + off); throw e; }
  }
  return out;
}

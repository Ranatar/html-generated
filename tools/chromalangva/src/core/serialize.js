// Каноническая запись дерева высказывания (§6.2): признаки в порядке CAT_ORDER, по одному пробелу.
import { CAT_ORDER, ILLOC_SIGIL } from './parse.js';

function tags(gram, skip = {}) {
  let s = '';
  for (const c of CAT_ORDER) {
    const v = gram[c];
    if (v && skip[c] !== v) s += '.' + v;
  }
  return s;
}

function lex(l) {
  switch (l.kind) {
    case 'word': return l.id;
    case 'pron': return l.id;
    case 'gap': return '_';
    case 'swatch': return '=' + l.root;
    case 'formula': return `#(${l.f})`;
    case 'carrier': return `"${l.text}"@${l.label}`;
    case 'number': return l.text;
    case 'ref': return '$' + l.name;
    case 'fuse': return l.parts.map((p, i) => (i ? '&' + (l.seams[i - 1] ? `[${l.seams[i - 1]}]` : '') : '') + p).join('');
    default: throw new Error('неизвестное слово: ' + l.kind);
  }
}

function deps(list) {
  if (!list || !list.length) return '';
  return ' { ' + list.map((d) => {
    const link = d.link === 'spiral' ? '@' + (d.register || '') : d.link === 'bridge' ? '…' : '';
    const item = d.item.type === 'clause' ? '(' + clause(d.item) + ')' : field(d.item);
    return d.role + (d.rel ? `[${d.rel}]` : '') + ': ' + link + item;
  }).join(' ; ') + ' }';
}

export function field(f, shared = {}) {
  const skip = { ...(f.implied || {}), ...shared };
  return lex(f.lex) + f.deriv.map((d) => '+' + d).join('') + tags(f.gram, skip) + (f.bind ? '$' + f.bind : '') + deps(f.deps);
}

function op(o) {
  const san = o.sanction ? ':' + o.sanction : '';
  if (o.illoc === 'asr') return (o.grade === 'G1' && san ? '' : o.grade) + san;
  return ILLOC_SIGIL[o.illoc] + (o.grade && o.grade !== 'G1' ? o.grade : '') + san;
}

export function clause(c) {
  const ops = c.ops.length ? c.ops.map(op).join(' ') + ' ' : '';
  const h = c.head;
  if (h.type === 'alt') {
    return ops + '(' + h.alts.map((a) => field(a, h.gram)).join(' ~ ') + ')' + tags(h.gram) + deps(h.deps);
  }
  return ops + field(h);
}

function line(l) {
  return l.clauses.map(clause).join(' | ') + (l.expr ? ` ‹${l.expr}›` : '');
}

export function serialize(t) {
  let s = '';
  if (t.frame) {
    const parts = [];
    if (t.frame.tune) parts.push('tune');
    if (t.frame.reg) parts.push('reg: ' + t.frame.reg);
    if (t.frame.dia) parts.push('dia: ' + t.frame.dia);
    s += '⟦' + parts.join('; ') + '⟧\n';
  }
  s += t.lines.map((l, i) => (i ? (t.seams[i - 1] ? `\n⟨${t.seams[i - 1]}⟩\n` : '\n/\n') : '') + line(l)).join('');
  return s;
}

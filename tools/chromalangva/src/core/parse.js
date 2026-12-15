// Разбор записи высказывания Хромалангвы 2.1 (§6.2). Рекурсивный спуск, ошибки с позицией.
import { parseFormula } from './lexicon.js';
export const TAGS = {
  row: ['abs', 'neu', 'con'], mod: ['re', 'pot', 'opt', 'dub', 'irr'],
  tense: ['pst', 'now', 'fut', 'pst+', 'fut+'], aspect: ['pf', 'ipf', 'hab', 'prog'],
  phase: ['punc', 'iter', 'intm', 'freq', 'fluc'],
  num: ['sg', 'du', 'pc', 'pl'], def: ['def', 'ind', 'gen', 'tr'],
  person: ['p1', 'p2', 'p3', 'incl', 'excl'], evid: ['dir', 'rep', 'inf', 'prsm'],
  neg: ['neg'], voice: ['pass', 'rcp'],
  sep: ['apart', 'joint', 'fused'], sim: ['same', 'diff', 'fuzzy'],
  spec: ['bsc', 'cte', 'csv'], ext: ['whole', 'part', 'onset', 'coda', 'waxing', 'waning'],
  ess: ['nrm', 'rpv'], foc: ['foc'],
  meas: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9'],
  // 2.7: принадлежность членов множества, контекст, валентность
  aff: ['csl', 'aso', 'coa', 'var'], ctx: ['exs', 'fnc', 'sym', 'gst'], val: ['prl', 'cpl', 'imi', 'rsp'],
};
// Канонический порядок категорий в записи и глоссе
export const CAT_ORDER = ['meas', 'num', 'sep', 'sim', 'aff', 'def', 'person', 'row', 'spec', 'ctx', 'ess', 'aspect', 'phase', 'ext', 'mod', 'tense', 'evid', 'neg', 'voice', 'val', 'foc'];
// Регистры речи (2.2): рамка вложения
export const REGISTERS = ['say', 'think', 'aside', 'eg'];
export const TAG2CAT = {};
for (const [c, ts] of Object.entries(TAGS)) for (const t of ts) TAG2CAT[t] = c;
export const ROLES = ['ag', 'pt', 'mod', 'circ', 'rel', 'caus', 'pos'];
export const GRADES = ['W1', 'W2', 'W3', 'G1', 'G2', 'G3', 'B1', 'B2', 'B3'];
export const ILLOC = { '!!': 'adm', '?': 'ver', '!': 'dir', '§': 'dec' };
export const ILLOC_SIGIL = { adm: '!!', ver: '?', dir: '!', dec: '§' };
export const CARRIER = ['being', 'thing', 'place'];
export const DERIV = ['abstr', 'concr', 'agent', 'instr', 'place', 'dim', 'aug', 'ant', 'out', 'in', 'fml', 'cpt'];
// Санкция (2.6, §3.18): какого рода истинность у высказывания — обводка оператора
export const SANCTIONS = ['epi', 'alg', 'ipu', 'rfu', 'reb', 'thr', 'exv', 'axm'];
export const PRON = { i: ['man', ['p1', 'def']], you: ['man', ['p2', 'def']], we: ['man', ['incl', 'pl', 'def']], wex: ['man', ['excl', 'pl', 'def']] };

export class ParseError extends Error { constructor(msg, pos) { super(msg + ' (позиция ' + pos + ')'); this.pos = pos; } }

export function parse(src) {
  let i = 0;
  const ws = () => { while (i < src.length && /\s/.test(src[i])) i++; };
  const peek = (s) => { ws(); return src.startsWith(s, i); };
  const eat = (s) => { if (peek(s)) { i += s.length; return true; } return false; };
  const need = (s) => { if (!eat(s)) throw new ParseError('ожидалось «' + s + '»', i); };
  const ident = () => { ws(); const m = /^[a-z_][a-z0-9_]*/.exec(src.slice(i)); if (!m) throw new ParseError('ожидалось слово', i); i += m[0].length; return m[0]; };

  function frame() {
    const f = { tune: false };
    if (!eat('⟦')) return null;
    while (!peek('⟧')) {
      if (eat('tune')) f.tune = true;
      else if (eat(';')) continue;
      else if (eat('reg:')) f.reg = ident();
      else if (eat('dia:')) f.dia = ident();
      else throw new ParseError('неизвестный признак листа', i);
    }
    need('⟧');
    return f;
  }
  // Оператор: речевой акт (форма) и/или ступень достоверности (светлота)
  function ops() {
    const out = [];
    for (;;) {
      ws();
      const rest = src.slice(i);
      let illoc = null, grade = null;
      const mi = /^(!!|\?|!|§)/.exec(rest);
      if (mi) { illoc = ILLOC[mi[0]]; i += mi[0].length; }
      const mg = /^(W[123]|G[123]|B[123]|¬)/.exec(src.slice(i));
      if (mg) { grade = mg[0] === '¬' ? 'B1' : mg[0]; i += mg[0].length; }
      let sanction = null;
      const ms = /^:([a-z]{3})/.exec(src.slice(i));
      if (ms) {
        if (!SANCTIONS.includes(ms[1])) throw new ParseError('неизвестная санкция «' + ms[1] + '»', i);
        if (out.some((o) => o.sanction)) throw new ParseError('санкция у высказывания одна', i);
        sanction = ms[1]; i += ms[0].length;
      }
      if (!illoc && !grade && !sanction) return out;
      if (illoc && out.length) throw new ParseError('речевой акт должен стоять крайним слева', i);
      const op = { illoc: illoc || 'asr', grade: grade || (illoc || sanction ? 'G1' : null) };
      if (sanction) op.sanction = sanction;
      out.push(op);
    }
  }
  function grams(node) {
    while (peek('.') && !peek('..')) {
      i++;
      const m = /^[a-z0-9]+\+?/.exec(src.slice(i));
      if (!m || !TAG2CAT[m[0]]) throw new ParseError('неизвестный тег «' + (m ? m[0] : '') + '»', i);
      i += m[0].length;
      const c = TAG2CAT[m[0]];
      if (node.gram[c] && c !== 'neg' && !(node.implied && node.implied[c])) throw new ParseError('категория «' + c + '» указана дважды', i);
      node.gram[c] = m[0];
      if (node.implied) delete node.implied[c];
    }
  }
  function lex() {
    ws();
    if (eat('_')) return { kind: 'gap' };
    if (peek('"')) {
      i++; const j = src.indexOf('"', i); if (j < 0) throw new ParseError('незакрытая надпись носителя', i);
      const text = src.slice(i, j); i = j + 1; need('@'); const k = ident();
      if (!CARRIER.includes(k)) throw new ParseError('ярлык носителя: being, thing или place', i);
      return { kind: 'carrier', text, label: k };
    }
    if (eat('=')) return { kind: 'swatch', root: ident() };
    { const mn = /^[0-9]+/.exec(src.slice(i)); if (mn) { i += mn[0].length; return { kind: 'number', value: +mn[0], text: mn[0] }; } }
    if (eat('$')) return { kind: 'ref', name: ident() };
    if (eat('#')) { need('('); const m = /^[^()]+/.exec(src.slice(i)); if (!m) throw new ParseError('пустая формула', i); try { parseFormula(m[0]); } catch (e) { throw new ParseError('формула: ' + e.message, i); } i += m[0].length; need(')'); return { kind: 'formula', f: m[0].trim() }; }
    const id = ident();
    if (PRON[id]) return { kind: 'pron', id, lex: PRON[id][0], tags: PRON[id][1] };
    const parts = [id], seams = [];
    while (peek('&')) { i++; let rel = null; if (eat('[')) { rel = ident(); need(']'); } seams.push(rel); parts.push(ident()); }
    return parts.length > 1 ? { kind: 'fuse', parts, seams } : { kind: 'word', id };
  }
  function field() {
    const node = { type: 'field', lex: lex(), deriv: [], gram: {}, deps: [] };
    while (peek('+')) { i++; const d = ident(); if (!DERIV.includes(d)) throw new ParseError('неизвестное словообразование «' + d + '»', i); node.deriv.push(d); }
    if (node.lex.kind === 'pron') { node.implied = {}; for (const t of node.lex.tags) { node.gram[TAG2CAT[t]] = t; node.implied[TAG2CAT[t]] = t; } }
    grams(node);
    // привязка участника для касания (2.4): man.def$a … { ag: $a }
    if (node.lex.kind !== 'ref' && peek('$')) { i++; node.bind = ident(); }
    if (node.lex.kind === 'ref' && (node.deriv.length || Object.keys(node.gram).length || peek('{'))) throw new ParseError('отсылка $' + node.lex.name + ' — без признаков и зависимых: это тот же участник', i);
    if (peek('{')) node.deps = deps();
    return node;
  }
  function deps() {
    need('{');
    const out = [];
    for (;;) {
      const role = ident();
      if (!ROLES.includes(role)) throw new ParseError('неизвестная роль «' + role + '»', i);
      let rel = null;
      if (eat('[')) { rel = ident(); need(']'); }
      need(':');
      let link = 'stretch';
      let register = null;
      if (eat('@')) {
        link = 'spiral';
        const mr = /^(say|think|aside|eg)(?=\()/.exec(src.slice(i));
        if (mr) { register = mr[1]; i += mr[0].length; }
      } else if (eat('…')) link = 'bridge';
      if (register && !peek('(')) throw new ParseError('после регистра ожидалась «(»', i);
      let item;
      if (peek('(')) { i++; item = clause(); need(')'); item.embedded = true; } else item = field();
      out.push({ role, rel, link, register, item });
      if (eat(';')) continue;
      need('}');
      return out;
    }
  }
  function head() {
    if (peek('(')) {
      i++;
      const alts = [field()];
      while (eat('~')) alts.push(field());
      need(')');
      const node = { type: 'alt', alts, gram: {}, deps: [] };
      grams(node);
      for (const a of alts) for (const [k, v] of Object.entries(node.gram)) if (!a.gram[k]) a.gram[k] = v;
      return node;
    }
    return field();
  }
  function clause() {
    const o = ops();
    const h = head();
    if (h.type === 'alt' && peek('{')) h.deps = deps();
    return { type: 'clause', ops: o, head: h };
  }
  function line() {
    const cls = [clause()];
    while (eat('|')) cls.push(clause());
    let expr = null;
    if (eat('‹')) { expr = ident(); need('›'); }
    return { type: 'line', clauses: cls, expr };
  }
  const fr = frame();
  const lines = [line()];
  const seams = [];
  for (;;) {
    if (eat('/')) { seams.push(null); lines.push(line()); continue; }
    if (eat('⟨')) { const c = ident(); need('⟩'); seams.push(c); lines.push(line()); continue; }
    break;
  }
  ws();
  if (i < src.length) throw new ParseError('лишнее: «' + src.slice(i, i + 20) + '»', i);
  return { type: 'text', frame: fr, lines, seams };
}

// Проверка по словарю: слова существуют, грамматика стоит на допустимых полях.
export function check(tree, lookup) {
  const probs = [];
  const bodyRoot = (f) => {
    const l = f.lex;
    if (l.kind === 'word') return lookup(l.id)?.body.root;
    if (l.kind === 'pron') return 'blu';
    if (l.kind === 'fuse') return lookup(l.parts[0])?.body.root;
    if (l.kind === 'carrier') return l.label === 'place' ? 'grn' : 'blu';
    if (l.kind === 'number') return 'yel';
    return null;
  };
  function visitField(f, isCore) {
    const l = f.lex;
    if (l.kind === 'ref') return;
    for (const id of l.kind === 'word' ? [l.id] : l.kind === 'fuse' ? l.parts : l.kind === 'pron' ? [l.lex] : [])
      if (!lookup(id)) probs.push('нет слова: ' + id);
    const r = bodyRoot(f);
    if (f.gram.aspect && r && r !== 'red') probs.push(`вид у не-процесса: ${l.id || l.kind}`);
    if (f.gram.phase && r && r !== 'red') probs.push(`фаза у не-процесса: ${l.id || l.kind}`);
    if (f.gram.spec === 'cte' && f.gram.phase) probs.push(`фаза у сути: ${l.id}`);
    if (f.gram.tense && !isCore) probs.push(`время не у ядра: ${l.id}`);
    if (f.gram.neg && !isCore) probs.push(`отрицание сказуемого не у ядра: ${l.id}`);
    if (f.gram.voice && !isCore) probs.push(`залог не у ядра: ${l.id}`);
    if (f.gram.person && r && r !== 'blu') probs.push(`лицо у не-сущности: ${l.id}`);
    if (f.gram.meas && r && r !== 'yel') probs.push(`мера у не-качества: ${l.id || l.kind}`);
    if ((f.gram.sep || f.gram.sim) && !['du', 'pc', 'pl'].includes(f.gram.num)) probs.push(`конфигурация без множества: ${l.id}`);
    if (f.gram.aff && !['du', 'pc', 'pl'].includes(f.gram.num)) probs.push(`принадлежность без множества: ${l.id}`);
    if (f.gram.val && !isCore) probs.push(`валентность не у ядра: ${l.id}`);
    if (['prl', 'cpl'].includes(f.gram.val) && isCore) { const ags = f.deps.filter((d) => d.role === 'ag'); if (!(ags.length > 1 || ags.some((d) => ['du', 'pc', 'pl'].includes(d.item.gram?.num)))) probs.push(`${f.gram.val === 'prl' ? 'параллельность' : 'взаимодополнение'} без нескольких агенсов: ${l.id}`); }
    if (f.gram.val && f.gram.voice) probs.push(`валентность и залог вместе: ${l.id}`);
    if (f.gram.spec === 'cte' && f.gram.aspect) probs.push(`вид у сути (суть безвидова): ${l.id}`);
    if (f.gram.voice === 'rcp' && isCore) { const ag = f.deps.find((d) => d.role === 'ag'); if (!ag || !['du', 'pc', 'pl'].includes(ag.item.gram?.num)) probs.push(`взаимность без множественного агенса: ${l.id}`); }
    if (l.kind === 'fuse') l.seams.forEach((sr) => { if (sr && (!lookup(sr) || lookup(sr).body.root !== 'orn')) probs.push('на шве сращения не отношение: ' + sr); });
    for (const d of f.deps) {
      if (d.rel && !lookup(d.rel)) probs.push('нет отношения: ' + d.rel);
      else if (d.rel && lookup(d.rel).body.root !== 'orn') probs.push('на связке не отношение: ' + d.rel);
      if (d.item.type === 'clause') visitClause(d.item); else visitField(d.item, false);
    }
  }
  function visitClause(c) {
    if (c.head.type === 'alt') { c.head.alts.forEach((a) => visitField(a, true)); for (const d of c.head.deps) { if (d.item.type === 'clause') visitClause(d.item); else visitField(d.item, false); } }
    else visitField(c.head, true);
  }
  // касание (2.4): привязка одна на имя; отсылка — в той же строке, после привязки, только зависимым
  const binds = new Map();
  tree.lines.forEach((ln, li) => {
    const visit = (f, inDep) => {
      if (f.type !== 'field') { (f.alts || []).forEach((a) => visit(a, false)); (f.deps || []).forEach((d) => (d.item.type === 'clause' ? visit(d.item.head, false) : visit(d.item, true))); return; }
      if (f.lex.kind === 'ref') {
        const b = binds.get(f.lex.name);
        if (!b) probs.push(`отсылка $${f.lex.name} раньше привязки или без неё`);
        else if (b.line !== li) probs.push(`отсылка $${f.lex.name} через шов: между строками — следом (.tr), касание только внутри строки`);
        if (!inDep) probs.push(`отсылка $${f.lex.name} не может быть ядром`);
        return;
      }
      if (f.bind) { if (binds.has(f.bind)) probs.push('привязка $' + f.bind + ' дважды'); binds.set(f.bind, { line: li }); }
      for (const d of f.deps || []) d.item.type === 'clause' ? visit(d.item.head, false) : visit(d.item, true);
    };
    ln.clauses.forEach((c) => visit(c.head, false));
  });
  // фокус: только у зависимого ядра, один на высказывание
  const focusCheck = (c) => {
    const h = c.head;
    const deps = h.deps || [];
    if (h.gram && h.gram.foc) probs.push('фокус у ядра: фокус — у участника');
    if (deps.filter((d) => d.item.type !== 'clause' && d.item.gram && d.item.gram.foc).length > 1) probs.push('два фокуса в одном высказывании');
    const deep = (f) => { for (const d of f.deps || []) { if (d.item.type === 'clause') focusCheck(d.item); else { for (const e of d.item.deps || []) { if (e.item.type !== 'clause' && e.item.gram && e.item.gram.foc) probs.push('фокус не у участника ядра: ' + (e.item.lex.id || '')); } deep(d.item); } } };
    deep(h);
  };
  tree.lines.forEach((ln) => ln.clauses.forEach(focusCheck));
  tree.lines.forEach((ln) => {
    ln.clauses.forEach(visitClause);
    if (ln.expr && (!lookup(ln.expr) || lookup(ln.expr).body.root !== 'mag')) probs.push('метка чувства не пурпурная: ' + ln.expr);
  });
  if (tree.frame && tree.frame.dia && !['north', 'south', 'mountain', 'coast'].includes(tree.frame.dia)) probs.push('неизвестный диалект: ' + tree.frame.dia + ' (north, south, mountain, coast)');
  if (tree.frame && tree.frame.reg && !['poetic', 'sci'].includes(tree.frame.reg)) probs.push('неизвестный регистр листа: ' + tree.frame.reg + ' (poetic, sci)');
  tree.seams.forEach((s) => { if (s && !lookup(s)) probs.push('нет союза: ' + s); else if (s && lookup(s).body.root !== 'orn') probs.push('на шве не отношение: ' + s); });
  return probs;
}

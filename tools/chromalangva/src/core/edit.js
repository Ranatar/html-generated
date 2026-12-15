// Правка дерева мышью (этап 4), без DOM. Каждое поле имеет адрес:
//   «i.j»         — ядро j-го высказывания i-й строки;
//   «i.j~k»       — k-я альтернатива ядра;
//   «A/k»         — k-й зависимый поля с адресом A (поле);
//   «A/k@»        — ядро высказывания, вложенного k-м зависимым поля A.
// Правки меняют дерево на месте; после них дерево сериализуется в запись, запись — единственное хранение.
import { TAG2CAT } from './parse.js';
import { lookup } from './lexicon.js';

// Обход: адрес → где стоит поле
export function walk(tree) {
  const out = [];
  const visitField = (node, addr, ctx) => {
    out.push({ addr, node, ...ctx });
    (node.deps || []).forEach((d, k) => visitDep(d, addr + '/' + k, { owner: node, ownerAddr: addr, dep: d, depIndex: k, line: ctx.line, clauseIndex: ctx.clauseIndex }));
  };
  const visitDep = (d, addr, ctx) => {
    if (d.item.type === 'field' && d.item.lex.kind === 'ref') return;   // отсылка — не поле
    if (d.item.type === 'clause') visitClause(d.item, addr + '@', { ...ctx, embedded: true });
    else visitField(d.item, addr, { ...ctx, core: false, clause: null });
  };
  const visitClause = (c, addr, ctx) => {
    if (c.head.type === 'alt') {
      c.head.alts.forEach((a, k) => out.push({ addr: addr + '~' + k, node: a, ...ctx, core: true, clause: c, alt: c.head, altIndex: k }));
      (c.head.deps || []).forEach((d, k) => visitDep(d, addr + '~0/' + k, { owner: c.head, ownerAddr: addr + '~0', dep: d, depIndex: k, line: ctx.line, clauseIndex: ctx.clauseIndex }));
    } else visitField(c.head, addr, { ...ctx, core: true, clause: c });
  };
  tree.lines.forEach((ln, i) => ln.clauses.forEach((c, j) => visitClause(c, `${i}.${j}`, { line: i, clauseIndex: j, owner: null, dep: null })));
  return out;
}

export function find(tree, addr) { return walk(tree).find((e) => e.addr === addr) || null; }
export function addrOfNode(tree, node) { const e = walk(tree).find((x) => x.node === node); return e ? e.addr : null; }

// Корень тела поля (для допустимости категорий)
export function bodyRoot(node) {
  const l = node.lex;
  if (l.kind === 'word') return lookup(l.id)?.body.root || null;
  if (l.kind === 'pron') return 'blu';
  if (l.kind === 'fuse') return lookup(l.parts[0])?.body.root || null;
  if (l.kind === 'carrier') return l.label === 'place' ? 'grn' : 'blu';
  if (l.kind === 'number') return 'yel';
  if (l.kind === 'formula') return /^([a-z]{3})/.exec(l.f)[1];
  return null;
}

// Какие категории допустимы у поля — те же правила, что у проверки
export function allowedCats(e) {
  const r = bodyRoot(e.node);
  const g = e.node.gram;
  const plain = ['word', 'pron', 'fuse', 'formula', 'number'].includes(e.node.lex.kind);
  const cats = [];
  if (!plain) return cats;
  cats.push('row', 'mod', 'def', 'num');
  if (r === 'yel' && e.node.lex.kind !== 'number') cats.push('meas');
  if (['du', 'pc', 'pl'].includes(g.num)) cats.push('sep', 'sim', 'aff');
  if (r === 'blu') cats.push('person');
  cats.push('spec', 'ctx', 'ess');
  if (r === 'red' && g.spec !== 'cte') cats.push('aspect', 'phase');
  cats.push('ext', 'evid');
  if (e.core) cats.push('tense', 'neg', 'voice', 'val');
  // фокус — у участника ядра
  if (e.dep && e.owner && walkCoreOf(e)) cats.push('foc');
  return cats;
}

const walkCoreOf = (e) => !!(e.owner && e.ownerAddr && /^\d+\.\d+(~\d+)?$|@$/.test(e.ownerAddr));

// Признак: поставить или снять. Местоимение при правке скрытого признака становится словом
export function setGram(tree, addr, cat, val) {
  const e = find(tree, addr);
  if (!e) throw new Error('нет поля ' + addr);
  const n = e.node;
  if (n.lex.kind === 'pron' && n.implied && cat in n.implied) {
    n.lex = { kind: 'word', id: n.lex.lex };
    delete n.implied;
  }
  if (val == null) delete n.gram[cat]; else n.gram[cat] = val;
  // конфигурация живёт только при множестве
  if (cat === 'num' && !['du', 'pc', 'pl'].includes(val)) { delete n.gram.sep; delete n.gram.sim; }
  if (cat === 'spec' && val === 'cte') { delete n.gram.aspect; delete n.gram.phase; }
  return tree;
}

export function setLex(tree, addr, lex) {
  const e = find(tree, addr);
  const n = e.node;
  if (n.lex.kind === 'pron' && n.implied) for (const c of Object.keys(n.implied)) delete n.gram[c];
  delete n.implied;
  n.lex = lex;
  if (lex.kind === 'pron') { n.implied = {}; for (const t of lex.tags) { const c = TAG2CAT[t]; n.gram[c] = t; n.implied[c] = t; } }
  // грамматика, недопустимая у нового тела, снимается
  const allowed = new Set(allowedCats({ ...e, node: n }));
  for (const c of Object.keys(n.gram)) if (!allowed.has(c)) delete n.gram[c];
  return tree;
}

export function toggleDeriv(tree, addr, d) {
  const n = find(tree, addr).node;
  const k = n.deriv.indexOf(d);
  if (k >= 0) n.deriv.splice(k, 1); else n.deriv.push(d);
  return tree;
}

export const newField = (lex) => ({ type: 'field', lex, deriv: [], gram: {}, deps: [] });
export const lexOf = (id) => {
  const PRON = { i: ['man', ['p1', 'def']], you: ['man', ['p2', 'def']], we: ['man', ['incl', 'pl', 'def']], wex: ['man', ['excl', 'pl', 'def']] };
  if (PRON[id]) return { kind: 'pron', id, lex: PRON[id][0], tags: PRON[id][1] };
  if (id === '_') return { kind: 'gap' };
  if (/^[0-9]+$/.test(id)) return { kind: 'number', value: +id, text: id };
  if (id.startsWith('=')) return { kind: 'swatch', root: id.slice(1) };
  { const m = /^"([^"]*)"@(being|thing|place)$/.exec(id); if (m) return { kind: 'carrier', text: m[1], label: m[2] }; }
  return { kind: 'word', id };
};
export function fieldOf(id) {
  const f = newField(lexOf(id));
  if (f.lex.kind === 'pron') { f.implied = {}; for (const t of f.lex.tags) { const c = TAG2CAT[t]; f.gram[c] = t; f.implied[c] = t; } }
  return f;
}

// Зависимый: роль, отношение на связке, вид связки; вложение — высказыванием
export function addDep(tree, ownerAddr, role, item, opt = {}) {
  const e = find(tree, ownerAddr);
  const owner = e.alt || e.node;
  const it = opt.clause ? { type: 'clause', ops: [], head: item, embedded: true } : item;
  const dep = { role, rel: opt.rel || null, link: opt.clause ? 'spiral' : opt.link || 'stretch', register: opt.register || null, item: it };
  owner.deps.push(dep);
  const k = owner.deps.length - 1;
  return (e.alt ? ownerAddr.replace(/~\d+$/, '~0') : ownerAddr) + '/' + k + (opt.clause ? '@' : '');
}

// Адрес зависимости, к которой относится поле (поле само или ядро вложения)
export function depEntry(tree, addr) {
  const base = addr.endsWith('@') ? addr.slice(0, -1) : addr;
  const m = /^(.*)\/(\d+)$/.exec(base);
  if (!m) return null;
  const owner = find(tree, m[1]);
  if (!owner) return null;
  const o = owner.alt && /~\d+$/.test(m[1]) ? owner.alt : owner.node;
  return { owner: o, ownerAddr: m[1], index: +m[2], dep: o.deps[+m[2]] };
}

export function setDep(tree, addr, patch) {
  const d = depEntry(tree, addr);
  if (!d) throw new Error('не зависимый: ' + addr);
  Object.assign(d.dep, patch);
  if (d.dep.item.type !== 'clause' && d.dep.link === 'spiral') d.dep.link = 'stretch';
  if (d.dep.link !== 'spiral') d.dep.register = null;
  return tree;
}

// Обернуть поле во вложенное высказывание и обратно
export function wrapClause(tree, addr) {
  const d = depEntry(tree, addr);
  if (!d || d.dep.item.type === 'clause') return addr;
  d.dep.item = { type: 'clause', ops: [], head: d.dep.item, embedded: true };
  d.dep.link = 'spiral';
  return addr + '@';
}
export function unwrapClause(tree, addr) {
  const d = depEntry(tree, addr);
  if (!d || d.dep.item.type !== 'clause' || d.dep.item.head.type === 'alt') return addr;
  d.dep.item = d.dep.item.head;
  d.dep.link = 'stretch'; d.dep.register = null;
  return addr.replace(/@$/, '');
}

// Переставить зависимого внутри владельца (порядок — близость)
export function moveDep(tree, addr, toIndex) {
  const d = depEntry(tree, addr);
  const list = d.owner.deps;
  const [x] = list.splice(d.index, 1);
  list.splice(Math.max(0, Math.min(list.length, toIndex)), 0, x);
  return d.ownerAddr + '/' + list.indexOf(x) + (addr.endsWith('@') ? '@' : '');
}

// Перенести зависимого к другой голове с новой ролью (не в собственное поддерево)
export function reparent(tree, addr, ownerAddr, role) {
  if (ownerAddr === addr || ownerAddr.startsWith(addr.replace(/@$/, '') + '/')) return addr;
  const d = depEntry(tree, addr);
  const target = find(tree, ownerAddr);
  if (!d || !target) return addr;
  const owner = target.alt || target.node;
  const [x] = d.owner.deps.splice(d.index, 1);
  x.role = role;
  owner.deps.push(x);
  const node = x.item.type === 'clause' ? (x.item.head.type === 'alt' ? x.item.head.alts[0] : x.item.head) : x.item;
  return addrOfNode(tree, node);
}

// Касание (2.4): зависимый заменяется отсылкой на участника, уже стоящего в строке
export function makeContact(tree, addr, targetAddr) {
  const d = depEntry(tree, addr), t = find(tree, targetAddr);
  if (!d || !t) return addr;
  const used = new Set(walk(tree).map((x) => x.node.bind).filter(Boolean));
  if (!t.node.bind) { let k = 0; while (used.has(String.fromCharCode(97 + k))) k++; t.node.bind = String.fromCharCode(97 + k); }
  d.dep.item = { type: 'field', lex: { kind: 'ref', name: t.node.bind }, deriv: [], gram: {}, deps: [] };
  d.dep.link = 'stretch';
  return targetAddr;
}

// Удалить поле: зависимый уходит со всеми своими зависимыми; ядро — вместе со своим высказыванием
export function remove(tree, addr) {
  const d = depEntry(tree, addr);
  if (d) { d.owner.deps.splice(d.index, 1); return tree; }
  const m = /^(\d+)\.(\d+)(?:~(\d+))?$/.exec(addr);
  if (!m) return tree;
  const [i, j, k] = [+m[1], +m[2], m[3] != null ? +m[3] : null];
  const ln = tree.lines[i];
  const c = ln.clauses[j];
  if (k != null && c.head.type === 'alt') {
    c.head.alts.splice(k, 1);
    if (c.head.alts.length === 1) { const a = c.head.alts[0]; a.deps = c.head.deps; c.head = a; }
    return tree;
  }
  if (ln.clauses.length > 1) { ln.clauses.splice(j, 1); return tree; }
  if (tree.lines.length > 1) {
    tree.lines.splice(i, 1);
    tree.seams.splice(Math.max(0, i - 1), 1);
    return tree;
  }
  ln.clauses[0] = { type: 'clause', ops: [], head: newField({ kind: 'gap' }) };
  return tree;
}

// Строки и сочинение
export function addLine(tree, item, connector = null) {
  tree.lines.push({ type: 'line', clauses: [{ type: 'clause', ops: [], head: item }], expr: null });
  if (tree.lines.length > 1) tree.seams.push(connector);
  return `${tree.lines.length - 1}.0`;
}
export function addCoordinate(tree, lineIdx, item) {
  const ln = tree.lines[lineIdx];
  ln.clauses.push({ type: 'clause', ops: [], head: item });
  return `${lineIdx}.${ln.clauses.length - 1}`;
}
export function setSeam(tree, i, connector) { tree.seams[i] = connector || null; return tree; }
export function setExpr(tree, lineIdx, mag) { tree.lines[lineIdx].expr = mag || null; return tree; }

// Операторы высказывания: речевой акт (один, крайний слева) и ступень
export function setOps(tree, addr, ops) {
  const e = find(tree, addr);
  if (!e || !e.clause) throw new Error('не ядро: ' + addr);
  e.clause.ops = ops.filter((o) => o.illoc || o.grade || o.sanction).map((o) => {
    const op = { illoc: o.illoc || 'asr', grade: o.grade || ((o.illoc && o.illoc !== 'asr') || o.sanction ? 'G1' : null) };
    if (o.sanction) op.sanction = o.sanction;
    return op;
  });
  return tree;
}

// Пустой текст и текст из одного слова
export function emptyTree() { return { type: 'text', frame: null, lines: [{ type: 'line', clauses: [{ type: 'clause', ops: [], head: newField({ kind: 'gap' }) }], expr: null }], seams: [] }; }
export function setFrame(tree, patch) {
  tree.frame = { tune: false, ...(tree.frame || {}), ...patch };
  if (!tree.frame.tune && !tree.frame.reg && !tree.frame.dia) tree.frame = null;
  return tree;
}

// Роль по углу вокруг головы (§5.1): сектор — четверть, граница — диагональ; у имени юго-восток — определительное
export function roleAt(angle, isCore) {
  const a = Math.atan2(Math.sin(angle), Math.cos(angle));
  const deg = (a * 180) / Math.PI;
  if (!isCore && deg > 22.5 && deg < 67.5) return 'rel';
  if (deg >= -45 && deg < 45) return 'pt';
  if (deg >= 45 && deg < 135) return 'circ';
  if (deg >= -135 && deg < -45) return 'mod';
  return 'ag';
}

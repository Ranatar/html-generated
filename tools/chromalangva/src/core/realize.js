// Реализация: дерево записи → поля с вычисленными цветами и грамматикой, связки, операторы.
// Это то, что рисует холст и что читает «чтение по шагам». Без DOM.
import { bodyLch, layerLch, achroByCode } from '../data/phonology.js';
import { lookup, RULES, parseFormula, evalExpr } from './lexicon.js';
import { digits100, cellLayout } from './numerals.js';

// Число — качество-количество: относительное качество (жёлтый, ступень 2), круг; пробоины — фигурой
const NUMBER_WORD = { body: { root: 'yel', step: 2 }, sil: 'cir', layers: [], row: 'neu', id: '#number', ru: 'число' };

const DERIV_RULE = { abstr: 'ABSTR', concr: 'CONCR', agent: 'AGENT', instr: 'INSTR', place: 'PLACE', dim: 'DIM', aug: 'AUG', ant: 'ANT', out: 'OUT', in: 'IN', fml: 'FML', cpt: 'CPT' };
const TENSE_STEP = { pst: 2, 'pst+': 2, now: 1, fut: 3, 'fut+': 3 };
const SIZE = { def: 0.9, ind: 0.6, gen: 0.3, tr: 0.1 };
const CARRIER_ROOT = { being: { root: 'blu', step: 3 }, thing: { root: 'blu', step: 1 }, place: { root: 'grn', step: 1 } };

const clone = (o) => JSON.parse(JSON.stringify(o));

// Лексическая формула поля (до грамматики)
export function resolveLex(f) {
  const l = f.lex;
  let w = null;
  if (l.kind === 'word') w = lookup(l.id) && clone(lookup(l.id));
  else if (l.kind === 'pron') w = clone(lookup('man'));
  else if (l.kind === 'fuse') {
    w = clone(lookup(l.parts[0]));
    if (w) w.fused = l.parts.slice(1).map((p) => clone(lookup(p)));
    if (w) w.seams = l.seams.slice();
  } else if (l.kind === 'formula') { w = parseFormula(l.f); w.row = 'neu'; w.ru = `#(${l.f})`; }
  else if (l.kind === 'number') w = { ...clone(NUMBER_WORD), ru: l.text };
  if (w) for (const d of f.deriv) w = RULES[DERIV_RULE[d]](w);
  return w;
}

function colours(w, row, mod) {
  return {
    body: bodyLch(w.body.root, w.body.step, row, mod),
    layers: w.layers.map((ly) => {
      if (ly.kind === 'bnd') return { ...ly, from: layerLch(ly.from.root, ly.from.step), to: layerLch(ly.to.root, ly.to.step) };
      if (ly.root) return { ...ly, lch: layerLch(ly.root, ly.step) };
      return { ...ly };
    }),
  };
}

export function realize(tree) {
  const fields = [];
  const links = [];
  const operators = [];
  const frames = [];
  const bound = new Map();   // имя привязки → поле
  let n = 0;
  let nf = 0;

  function addField(f, ctx) {
    const id = 'f' + n++;
    const g = f.gram;
    const out = { id, node: f, kind: f.lex.kind, line: ctx.line, clause: ctx.clause, role: ctx.role, parent: ctx.parent, depth: ctx.depth, core: !!ctx.core, frame: ctx.frame || null, alt: !!ctx.alt };
    if (f.lex.kind === 'gap') {
      Object.assign(out, { gap: true });
    } else if (f.lex.kind === 'swatch') {
      Object.assign(out, { swatch: f.lex.root, lch: layerLch(f.lex.root, 1) });
    } else if (f.lex.kind === 'carrier') {
      const c = CARRIER_ROOT[f.lex.label];
      Object.assign(out, { carrier: { text: f.lex.text, label: f.lex.label, tab: layerLch(c.root, c.step) } });
    } else {
      const w = resolveLex(f);
      if (!w) { out.unknown = true; }
      else {
        const row = g.row || w.row || 'neu';
        const mod = g.mod || 're';
        Object.assign(out, {
          word: w, row, mod,
          ...colours(w, row, mod),
          fused: (w.fused || []).map((p) => ({ word: p, measure: p.measure || null, dir: p.dir || null, ...colours(p, row, mod) })),
          // мера (2.6): грамматический тег перекрывает словарную; встречная основа — стрелка над полем
          measure: g.meas ? +g.meas.slice(1) : w.measure || null, dir: w.dir || null,
          seams: w.seams || [],
          sil: w.sil,
          category: w.body.root,
        });
        if (f.lex.kind === 'number') out.numeral = { value: f.lex.value, digits: digits100(f.lex.value), cells: digits100(f.lex.value).map(cellLayout) };
      }
    }
    Object.assign(out, {
      aspect: g.aspect || null, phase: g.phase || null,
      num: g.num || 'sg', sep: g.sep || (g.num && g.num !== 'sg' ? 'apart' : null), sim: g.sim || (g.num && g.num !== 'sg' ? 'same' : null),
      size: SIZE[g.def || 'ind'], def: g.def || 'ind',
      person: g.person || 'p3', evid: g.evid || 'dir',
      spec: g.spec || 'bsc', ext: g.ext || 'whole',
      negHalo: g.neg === 'neg', voice: g.voice || null, val: g.val || null,
          aff: g.aff || null, ctx: g.ctx && g.ctx !== 'exs' ? g.ctx : null, fml: !!(out.word && out.word.fml), cpt: !!(out.word && out.word.cpt),
      ess: g.ess || 'nrm', focus: g.foc === 'foc', bind: f.bind || null,
      tense: g.tense ? { step: TENSE_STEP[g.tense], remote: g.tense.endsWith('+'), lch: layerLch('vio', TENSE_STEP[g.tense]) } : null,
    });
    fields.push(out);
    if (f.bind) bound.set(f.bind, out.id);
    (f.deps || []).forEach((d, k) => addDep(d, out, ctx, k));
    return out;
  }

  function addDep(d, head, ctx, k) {
    let target;
    // отсылка: нового поля нет, голова касается уже нарисованного участника
    if (d.item.type === 'field' && d.item.lex.kind === 'ref') {
      const to = bound.get(d.item.lex.name);
      if (to) links.push({ from: head.id, to, role: d.role, rel: d.rel, relWord: d.rel ? lookup(d.rel) : null, type: 'contact', reverse: false, twoWay: false });
      return;
    }
    const sub = { line: ctx.line, clause: ctx.clause, role: d.role, parent: head.id, depth: ctx.depth + 1, index: k, frame: ctx.frame || null };
    if (d.item.type === 'clause') {
      const fr = { id: 'k' + nf++, parent: ctx.frame || null, head: head.id, role: d.role, register: d.register || null, core: null };
      frames.push(fr);
      target = addClause(d.item, { ...sub, embedded: true, frame: fr.id });
      fr.core = target.id;
    }
    else target = addField(d.item, sub);
    links.push({ from: head.id, to: target.id, role: d.role, rel: d.rel, relWord: d.rel ? lookup(d.rel) : null, type: d.role === 'pos' ? 'embrace' : d.link, register: d.register || null, reverse: head.voice === 'pass', twoWay: head.voice === 'rcp' && d.role === 'ag', val: d.role === 'ag' && head.val ? head.val : null });
    if (d.register) target.register = d.register;
  }

  function addClause(c, ctx) {
    const h = c.head;
    let core;
    if (h.type === 'alt') {
      const alts = h.alts.map((a) => addField(a, { ...ctx, core: true, alt: true }));
      core = alts[0];
      for (let i = 1; i < alts.length; i++) links.push({ from: alts[i - 1].id, to: alts[i].id, role: 'alt', type: 'pulse' });
      (h.deps || []).forEach((d, k) => addDep(d, core, { ...ctx }, k));
    } else core = addField(h, { ...ctx, core: true });
    c.ops.forEach((o, k) => operators.push({ ...o, order: k, over: core.id, line: ctx.line, frame: ctx.frame || null, achro: o.grade ? achroByCode(o.grade) : null, tone: achroByCode(o.grade || 'G1') }));
    return core;
  }

  const lines = tree.lines.map((ln, i) => {
    const cores = ln.clauses.map((c, j) => addClause(c, { line: i, clause: j, role: null, parent: null, depth: 0 }));
    return { index: i, cores: cores.map((c) => c.id), expr: ln.expr ? { word: lookup(ln.expr), lch: layerLch('mag', 1) } : null, seamAfter: i < tree.seams.length ? { connector: tree.seams[i], word: tree.seams[i] ? lookup(tree.seams[i]) : null } : null };
  });

  return { frame: tree.frame, fields, links, operators, frames, lines };
}

export { evalExpr };

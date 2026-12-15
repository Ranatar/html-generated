// Глосс (§6.3) и подстрочник: поморфемная и пословная передача записи.
import { CAT_ORDER } from './parse.js';
import { SCALES, MEASURE_WORD } from './lexicon.js';

export const TAG_GLOSS = {
  abs: 'ОТВЛ', neu: 'СРЕД', con: 'ВЕЩ',
  re: 'РЕАЛ', pot: 'ПОТ', opt: 'ОПТ', dub: 'ДУБ', irr: 'ИРР',
  pst: 'ПРОШ', now: 'НАСТ', fut: 'БУД', 'pst+': 'ПРОШ+', 'fut+': 'БУД+',
  pf: 'ПФ', ipf: 'ИПФ', hab: 'ХАБ', prog: 'ПРОГ',
  punc: 'МГНОВ', iter: 'ПОВТ', intm: 'ПЕРЕРЫВ', freq: 'ЧАСТ', fluc: 'КОЛЕБ',
  sg: 'ЕД', du: 'ДВ', pc: 'ПАУК', pl: 'МН',
  apart: 'РАЗД', joint: 'СОЕД', fused: 'СЛИТ', same: 'СХОД', diff: 'РАЗН', fuzzy: 'РАЗМ',
  def: 'ОПРЕД', ind: 'НЕОПР', gen: 'ОБОБЩ', tr: 'СЛЕД',
  p1: '1', p2: '2', p3: '3', incl: 'ИНКЛ', excl: 'ЭКСКЛ',
  dir: 'ПРЯМ', rep: 'ПЕРЕСК', inf: 'ВЫВ', prsm: 'ПРЕДП',
  bsc: 'ПОЛН', cte: 'СУТЬ', csv: 'ОБЛИК',
  whole: 'ЦЕЛ', part: 'ЧАСТЬ', onset: 'НАЧ', coda: 'КОН', waxing: 'НАРАСТ', waning: 'УБЫВ',
  neg: 'НЕГ', pass: 'ПАСС', rcp: 'ВЗАИМ',
  nrm: 'НОРМ', rpv: 'ПРЕДСТ', foc: 'ФОК',
  csl: 'ЕСТ', aso: 'ЦЕЛЬ', coa: 'ДОПОЛН', var: 'РАЗНОР', exs: 'ВЕЩЬ', fnc: 'ФУНКЦ', sym: 'СИМВ', gst: 'ЦЕЛОЕ',
  prl: 'ПАРАЛ', cpl: 'ВЗДОП', imi: 'ПОДРАЖ', rsp: 'ОТВЕТ',
  m1: 'М1', m2: 'М2', m3: 'М3', m4: 'М4', m5: 'М5', m6: 'М6', m7: 'М7', m8: 'М8', m9: 'М9',
};
export const SANCTION_GLOSS = { epi: 'ОБЩЕПР', alg: 'МНЕНИЕ', ipu: 'ПРЕЗУМП', rfu: 'ОПРОВ-ОБЩ', reb: 'ОПРОВ-ФАКТ', thr: 'ТЕОР', exv: 'УМОЗР', axm: 'АКСИОМ' };
export const SANCTION_WORD = { epi: 'общеизвестно', alg: 'по мнению говорящего', ipu: 'пока не доказано обратное', rfu: 'напротив, как принято считать', reb: 'напротив, по факту', thr: 'проверяемая гипотеза', exv: 'умозрение', axm: 'аксиома' };
// Привязки участников (касание, 2.4): имя → лемма; заполняется перед глоссом и подстрочником
let BINDS = new Map();
function collectBinds(t, lookup) {
  BINDS = new Map();
  const visit = (f) => { if (!f) return; if (f.type === 'alt') { f.alts.forEach(visit); (f.deps || []).forEach((d) => visit(d.item.type === 'clause' ? d.item.head : d.item)); return; } if (f.bind) BINDS.set(f.bind, lexGloss(f.lex, lookup)); (f.deps || []).forEach((d) => visit(d.item.type === 'clause' ? d.item.head : d.item)); };
  t.lines.forEach((l) => l.clauses.forEach((c) => visit(c.head)));
}
export const DERIV_GLOSS = { abstr: 'АБСТР', concr: 'КОНКР', agent: 'ДЕЯТ', instr: 'ОРУД', place: 'МЕСТ', dim: 'УМЕН', aug: 'УВЕЛ', ant: 'АНТ', out: 'ОТ-СЕБЯ', in: 'К-СЕБЕ', fml: 'ФОРМ', cpt: 'ДОСТИГ' };
export const ROLE_GLOSS = { ag: 'АГ', pt: 'ПАЦ', mod: 'МОД', circ: 'ОБСТ', rel: 'ОПР', caus: 'КАУЗ', pos: 'ВЛАД' };
export const ILLOC_GLOSS = { asr: '', ver: 'ВОПР', dir: 'ПОВЕЛ', dec: 'ОБЪЯВ', adm: 'ПРЕДОСТ' };
export const GRADE_GLOSS = { W1: 'НЕСОМН', W2: 'ВЕРОЯТНО', W3: 'ВОЗМОЖНО', G2: 'СЛАБО', G1: '', G3: 'НЕИЗВ', B3: 'СКОРЕЕ-НЕТ', B2: 'ЧАСТ-ОТРИЦ', B1: 'ОТРИЦ' };
export const CARRIER_GLOSS = { being: 'ЛИЦО', thing: 'ВЕЩЬ', place: 'МЕСТО' };
export const REGISTER_GLOSS = { say: 'РЕЧЬ', think: 'МЫСЛЬ', aside: 'ВСТАВКА', eg: 'ПРИМЕР' };
export const PRON_GLOSS = { i: 'я', you: 'ты', we: 'мы', wex: 'мы-ЭКСКЛ' };
export const ROOT_GENITIVE = { red: 'красного', orn: 'оранжевого', yel: 'жёлтого', grn: 'зелёного', cyn: 'бирюзового', blu: 'синего', vio: 'фиолетового', mag: 'пурпурного' };

// Словарная форма для глосса: «дом (родной)» → «дом-родной», «потому что» → «потому.что», «такой, просто» → «такой»
export function lemma(w) {
  if (!w) return '?';
  if (!w.ru) return w.id || '?';
  return w.ru.split(',')[0].trim().replace(/\s+\((.+?)\)/, '-$1').replace(/\s+/g, '.');
}

function lexGloss(l, lookup) {
  switch (l.kind) {
    case 'word': return lemma(lookup(l.id));
    case 'pron': return PRON_GLOSS[l.id];
    case 'gap': return '_';
    case 'swatch': return `‹образчик ${ROOT_GENITIVE[l.root]}›`;
    case 'formula': return `#(${l.f})`;
    case 'carrier': return `‹${l.text}›${CARRIER_GLOSS[l.label]}`;
    case 'number': return l.text;
    case 'ref': return '=' + (BINDS.get(l.name) || '$' + l.name);
    case 'fuse': return l.parts.map((p, i) => (i ? '&' + (l.seams[i - 1] ? `[${lemma(lookup(l.seams[i - 1]))}]` : '') : '') + lemma(lookup(p))).join('');
    default: return '?';
  }
}

function tagGloss(gram, skip = {}) {
  return CAT_ORDER.filter((c) => gram[c] && skip[c] !== gram[c]).map((c) => '-' + TAG_GLOSS[gram[c]]).join('');
}

function depsGloss(list, lookup) {
  if (!list || !list.length) return '';
  return ' {' + list.map((d) => {
    const link = d.link === 'spiral' ? (d.register ? REGISTER_GLOSS[d.register] : '@') : d.link === 'bridge' ? '…' : '';
    const item = d.item.type === 'clause' ? '(' + clauseGloss(d.item, lookup) + ')' : fieldGloss(d.item, lookup);
    return ROLE_GLOSS[d.role] + (d.rel ? `[${lemma(lookup(d.rel))}]` : '') + ': ' + link + item;
  }).join('; ') + '}';
}

export function fieldGloss(f, lookup, shared = {}) {
  const skip = { ...(f.implied || {}), ...shared };
  return lexGloss(f.lex, lookup) + f.deriv.map((d) => '-' + DERIV_GLOSS[d]).join('') + tagGloss(f.gram, skip) + depsGloss(f.deps, lookup);
}

export function opGloss(o) {
  return [ILLOC_GLOSS[o.illoc], GRADE_GLOSS[o.grade] || '', o.sanction ? SANCTION_GLOSS[o.sanction] : ''].filter(Boolean).join('·');
}

export function clauseGloss(c, lookup) {
  const ops = c.ops.map(opGloss).filter(Boolean).join(' ');
  const h = c.head;
  const body = h.type === 'alt'
    ? '(' + h.alts.map((a) => fieldGloss(a, lookup, h.gram)).join(' ~ ') + ')' + tagGloss(h.gram) + depsGloss(h.deps, lookup)
    : fieldGloss(h, lookup);
  return (ops ? ops + ' ' : '') + body;
}

export function lineGloss(l, lookup) {
  return l.clauses.map((c) => clauseGloss(c, lookup)).join(' | ') + (l.expr ? ` ‹${lemma(lookup(l.expr)).toUpperCase()}›` : '');
}

// Глосс текста: строки через швы; союз на шве — в угловых кавычках
export function gloss(t, lookup) {
  collectBinds(t, lookup);
  return t.lines.map((l, i) => (i ? (t.seams[i - 1] ? ` ‹${lemma(lookup(t.seams[i - 1]))}› ` : ' / ') : '') + lineGloss(l, lookup)).join('');
}

// ── Подстрочник: роли и признаки словами ──
const ROLE_WORD = { ag: 'кто', pt: 'кого, что', mod: 'какой, как', circ: 'где, когда', rel: 'который', caus: 'что вызвано', pos: 'чей' };
const TAG_WORD = {
  aso: 'по общей цели', coa: 'дополняя друг друга', var: 'разнородные', fnc: 'по назначению', sym: 'как символ', gst: 'целиком, со всем окружением',
  prl: 'параллельно, каждый своё', cpl: 'взаимодополняя', imi: 'подражая', rsp: 'в ответ',
  pf: 'совершенное', ipf: 'длящееся', hab: 'обычное', prog: 'нарастающее',
  punc: 'мгновенно', iter: 'повторно', intm: 'с перерывами', freq: 'то и дело', fluc: 'колеблясь',
  pst: 'прошлое', now: 'сейчас', fut: 'будущее', 'pst+': 'давно', 'fut+': 'нескоро',
  pot: 'возможно', opt: 'желательно', dub: 'сомнительно', irr: 'нереально',
  du: 'двое', pc: 'несколько', pl: 'много', apart: 'раздельные', joint: 'соединённые', fused: 'слитые', same: 'сходные', diff: 'разные', fuzzy: 'без порядка',
  def: 'этот', ind: 'какой-то', gen: 'вообще', tr: 'тот самый',
  abs: 'отвлечённо', con: 'вещественно', cte: 'суть', csv: 'облик',
  part: 'частью', onset: 'начало', coda: 'конец', waxing: 'нарастая', waning: 'убывая',
  rep: 'со слов', inf: 'судя по всему', prsm: 'предположительно', neg: 'не', pass: 'страдательно', rcp: 'взаимно',
  rpv: 'представляемое', foc: 'в фокусе',
};
const ILLOC_WORD = { ver: 'вопрос', dir: 'повеление', dec: 'объявление', adm: 'предостережение' };

function fieldLine(f, lookup, shared = {}) {
  const words = CAT_ORDER.filter((c) => f.gram[c] && TAG_WORD[f.gram[c]] && !(f.implied && f.implied[c]) && shared[c] !== f.gram[c]).map((c) => TAG_WORD[f.gram[c]]);
  // мера (2.6): у шкалы — слово своей меры, у прочих качеств — «мера n из 9»
  if (f.gram.meas && f.lex.kind === 'word') {
    const w = lookup(f.lex.id), n = +f.gram.meas.slice(1), sc = w && SCALES[w.scaleOf || w.id];
    if (sc) return sc[n - 1] + (f.deriv.length ? ' [' + f.deriv.map((d) => DERIV_GLOSS[d].toLowerCase()).join(', ') + ']' : '') + (words.length ? ' (' + words.join(', ') + ')' : '');
    words.unshift('мера ' + n + ' из 9: ' + MEASURE_WORD[n - 1]);
  }
  const head = f.lex.kind === 'word' ? lemma(lookup(f.lex.id)).replace(/-/g, ' ') : f.lex.kind === 'ref' ? '(тот же) ' + (BINDS.get(f.lex.name) || '?').replace(/-/g, ' ') : lexGloss(f.lex, lookup);
  return head + (f.deriv.length ? ' [' + f.deriv.map((d) => DERIV_GLOSS[d].toLowerCase()).join(', ') + ']' : '') + (words.length ? ' (' + words.join(', ') + ')' : '');
}

function depsLine(list, lookup, depth) {
  const pad = '  '.repeat(depth);
  return (list || []).map((d) => {
    const rel = d.rel ? ` [${lemma(lookup(d.rel))}]` : '';
    const reg = d.register ? ' (' + { say: 'прямая речь', think: 'мысль', aside: 'вставка', eg: 'пример' }[d.register] + ')' : '';
    if (d.item.type === 'clause') return `${pad}${ROLE_WORD[d.role]}${rel}${reg}: —\n` + clauseLines(d.item, lookup, depth + 1);
    return `${pad}${ROLE_WORD[d.role]}${rel}: ${fieldLine(d.item, lookup)}\n` + depsLine(d.item.deps, lookup, depth + 1);
  }).join('');
}

function clauseLines(c, lookup, depth = 0) {
  const pad = '  '.repeat(depth);
  const ops = c.ops.map((o) => [ILLOC_WORD[o.illoc], (GRADE_GLOSS[o.grade] || '').toLowerCase(), o.sanction ? SANCTION_WORD[o.sanction] : ''].filter(Boolean).join(', ')).filter(Boolean);
  const h = c.head;
  const head = h.type === 'alt' ? h.alts.map((a) => fieldLine(a, lookup, h.gram)).join(' или ') + (tagGloss(h.gram) ? ' (' + CAT_ORDER.filter((k) => h.gram[k] && TAG_WORD[h.gram[k]]).map((k) => TAG_WORD[h.gram[k]]).join(', ') + ')' : '') : fieldLine(h, lookup);
  // без связки (2.7): ядро-не-процесс читается «есть X» — тождество или свойство
  const root = h.type !== 'alt' && h.lex.kind === 'word' ? lookup(h.lex.id)?.body.root : null;
  const copula = root && root !== 'red' ? 'есть ' : '';
  return `${pad}${ops.length ? '[' + ops.join('; ') + '] ' : ''}${copula}${head}\n` + depsLine(h.deps, lookup, depth + 1);
}

export function interlinear(t, lookup) {
  collectBinds(t, lookup);
  return t.lines.map((l, i) => {
    const seam = i ? (t.seams[i - 1] ? `— ${lemma(lookup(t.seams[i - 1]))} —\n` : '—\n') : '';
    return seam + l.clauses.map((c) => clauseLines(c, lookup)).join('и\n') + (l.expr ? `(возглас: ${lemma(lookup(l.expr))})\n` : '');
  }).join('');
}

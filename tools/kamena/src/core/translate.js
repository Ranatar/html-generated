// Подстрочный перевод: шаблоны конструкций по-русски (план §3.1).
// Подстрочник и должен быть подстрочником: он показывает, что сказано, а не как это сказать красиво.

import { LEX } from '../data/lexicon.js';
import { analyze } from './analyze.js';
import { lexeme } from './read.js';
import { groundOf } from '../data/grammar.js';

const C = { nom: 0, gen: 1, dat: 2, acc: 3, ins: 4, prep: 5 };

const GROUND_PREFIX = { gold: 'Вечно: ', black: 'Втайне: ', none: 'Быть может, ', mirror: 'Тебе: ', crystal: 'О самом себе: ', wood: 'Смертно: ', bone: 'Смертно: ', nacre: '' };
const METAL_PREFIX = { Au: '', Ag: 'было бы так: ', Pt: 'объективно: ', Cu: '', Ni: 'неверно, что ', El: 'и да и нет: ' };

export function translate(u, opts = {}) {
  const info = opts.info || analyze(u);
  const ctx = { info, opts };
  let body = T(u.body, 'nom', ctx);
  let pre = (u.frame.ground === 'enamel' ? groundOf(u.frame).prefix : GROUND_PREFIX[u.frame.ground]) + METAL_PREFIX[u.frame.metal];
  let s = pre ? pre + body : cap(body);
  s = cap(s);
  const question = /\?$/.test(s);
  if (!question) s += (u.terminator === '!' || u.frame.metal === 'Cu') ? '!' : '.';
  if (u.frame.motto) s += ` На обороте: «${u.frame.motto}».`;
  return s.replace(/\s+/g, ' ').replace(/ ,/g, ',');
}

function word(st, kase, ctx) {
  const L = lexeme(st, ctx.opts);
  let w = L.tr[C[kase]];
  if (st.orient.flip === '↓') w = '«' + w + '»';
  if (st.orient.tremble) w = 'возможное ' + w;
  if (LEX[st.mat] && LEX[st.mat].service) w = '(служебный ' + LEX[st.mat].name.toLowerCase() + ')';
  return w;
}

function T(n, kase, ctx) {
  let t;
  switch (n.type) {
    case 'stone':
      t = word(n, kase, ctx);
      if (n.inlays && n.inlays.length) t += ', а внутри — ' + listAnd(countSame(n.inlays.map(g => word(g, 'nom', ctx))));
      break;
    case 'gap': t = 'что?'; break;
    case 'pave': t = 'множество — ' + word(n.stone, 'nom', ctx); break;
    case 'rosette': t = `${T(n.center, 'nom', ctx)} — это ${listAnd(countSame(n.rays.map(r => T(r, 'nom', ctx))))}`; break;
    case 'axial':
      t = n.counter
        ? `${T(n.a, 'nom', ctx)}, обернувшись подобием ${T(n.b, 'gen', ctx)}, и ${T(n.b, 'nom', ctx)}, обернувшись подобием ${T(n.a, 'gen', ctx)}, примиряются в ${T(n.m, 'prep', ctx)}`
        : `${T(n.a, 'nom', ctx)} и ${T(n.b, 'nom', ctx)}, примирённые в ${T(n.m, 'prep', ctx)}`;
      break;
    case 'marshal':
      if (n.mode === 'impale') t = `${T(n.parts[0], 'nom', ctx)}; и в союзе с этим — ${T(n.parts[1], 'nom', ctx)}`;
      else if (n.mode === 'quarter') t = `${T(n.parts[0], 'nom', ctx)} — наследуя ${T(n.parts[1], 'acc', ctx)}, ${T(n.parts[2], 'acc', ctx)} и ${T(n.parts[3], 'acc', ctx)}`;
      else t = `${T(n.parts[0], 'nom', ctx)} — притязая на «${T(n.parts[1], 'nom', ctx)}»`;
      break;
    case 'ring': t = ringText(n, ctx); break;
    case 'seq': t = seqText(n, kase, ctx); break;
    default: t = '';
  }
  if (n.cadence) t += ' (' + cadWord(n.cadence) + ')';
  return t;
}

function cadWord(st) {
  const m = { RUB: 'моё', CAR: 'моим словом', SAP: 'по закону', PER: 'на память', ALX: 'здесь и сейчас', AQU: 'издалека', JET: 'в трауре' };
  return m[st.mat] || 'по-своему';
}

// Слияние подчинённых через «-»: зависимый ставится в родительный падеж сразу за вершиной пары.
function units(q, ctx) {
  const info = ctx.info;
  const eff = q.items.map(it => info.effRank.get(it.id) || 1);
  const out = q.items.map((it, k) => ({ node: it, k, deps: [], dependentOf: null }));
  q.ops.forEach((op, k) => {
    if (op.kind === 'join' && op.join === '-') {
      const L = out[k], R = out[k + 1];
      if (eff[k + 1] < eff[k]) { R.deps.push(L); L.dependentOf = R; } else { L.deps.push(R); R.dependentOf = L; }
    }
  });
  return { out, eff };
}

function phrase(u, kase, ctx) {
  let t = T(u.node, kase, ctx);
  for (const d of u.deps) t += ' ' + T(d.node, 'gen', ctx);
  return t;
}

function joinWord(op, ctx) {
  if (op.kind === 'geo') return ', ';
  switch (op.join) {
    case '~': return ' или ';
    case '=': return ' и необходимо ';
    case '⋈': return ', хотя ';
    case '=med': { const e = LEX[op.via]; return ' — посредством ' + (e ? e.tr[C.gen] : op.via) + ' — '; }
    default: return ' ';
  }
}

function seqText(q, kase, ctx) {
  const info = ctx.info;
  const { out } = units(q, ctx);
  const visible = out.filter(u => !u.dependentOf);
  const headIdx = info.seqHead.has(q.id) ? info.seqHead.get(q.id) : null;
  const headUnit = headIdx != null ? out[headIdx] : null;
  const head = headUnit && headUnit.dependentOf ? headUnit.dependentOf : headUnit;

  // соединительное слово между соседними видимыми единицами
  const sep = (a, b) => {
    const k = b.k - 1;
    const op = q.ops[k];
    return op ? joinWord(op, ctx) : ', ';
  };

  if (q.geo === 'stack') {
    if (head) {
      const before = visible.filter(u => u.k < head.k), after = visible.filter(u => u.k > head.k);
      let t = phrase(head, 'nom', ctx);
      const parts = [];
      if (before.length) parts.push('от ' + phrase(before[0], 'gen', ctx) + (before.length > 1 ? ' через ' + before.slice(1).map(u => phrase(u, 'acc', ctx)).join(', ') : ''));
      if (after.length) parts.push('к ' + listAnd(after.map(u => phrase(u, 'dat', ctx))));
      const med = medNote(q, head, before, after, ctx);
      return t + (parts.length ? ' — ' + parts.join(' ') : '') + med;
    }
    if (visible.length === 1) return phrase(visible[0], kase, ctx);
    const first = visible[0], last = visible[visible.length - 1], mid = visible.slice(1, -1);
    return 'от ' + phrase(first, 'gen', ctx) + (mid.length ? ' через ' + mid.map(u => phrase(u, 'acc', ctx)).join(', ') : '') + ' к ' + phrase(last, 'dat', ctx);
  }
  if (q.geo === 'spiral') {
    if (head) {
      const others = visible.filter(u => u !== head);
      return phrase(head, kase, ctx) + (others.length ? ', а спиралью за ним — ' + others.map(u => phrase(u, 'nom', ctx)).join(', ') : '');
    }
    let t = '';
    for (let k = 1; k < visible.length; k++) t += (k > 1 ? ', ' : '') + 'из ' + phrase(visible[k - 1], 'gen', ctx) + ' — ' + phrase(visible[k], 'nom', ctx);
    return t || phrase(visible[0], kase, ctx);
  }
  // линия
  if (head && visible.length > 1) {
    const others = visible.filter(u => u !== head);
    return phrase(head, kase, ctx) + ': ' + others.map(u => phrase(u, 'nom', ctx)).join(', ');
  }
  let t = phrase(visible[0], kase, ctx);
  for (let k = 1; k < visible.length; k++) t += sep(visible[k - 1], visible[k]) + phrase(visible[k], kase, ctx);
  return t;
}

function medNote(q, head, before, after, ctx) {
  const j = q.ops.find(o => o.kind === 'join' && o.join === '=med');
  if (!j) return '';
  const e = LEX[j.via];
  return ', посредством ' + (e ? e.tr[C.gen] : j.via);
}

function ringText(r, ctx) {
  const items = r.seq.items;
  if (r.open) {
    const parts = items.map(it => it.type === 'gap' ? '…' : T(it, 'nom', ctx));
    const gi = items.findIndex(it => it.type === 'gap');
    if (gi >= 0) {
      const L = items[gi - 1], R = items[gi + 1];
      const between = [L, R].filter(x => x && x.type !== 'gap').map(x => T(x, 'ins', ctx));
      return parts.filter(p => p !== '…').join(', ') + (between.length === 2 ? ` — а что между ${between[0]} и ${between[1]}?` : ' — а что ещё?');
    }
    return parts.join(', ') + ' — и круг не замкнут';
  }
  if (items.length === 1) return T(items[0], 'nom', ctx) + ' в замкнутом круге';
  const firstMat = items[0].type === 'stone' ? items[0].mat : null;
  const lastMat = items[items.length - 1].type === 'stone' ? items[items.length - 1].mat : null;
  let t = '';
  const n = firstMat && firstMat === lastMat ? items.length - 1 : items.length;
  for (let k = 1; k < n; k++) t += (k > 1 ? ', ' : '') + 'из ' + T(items[k - 1], 'gen', ctx) + ' — ' + T(items[k], 'nom', ctx);
  if (firstMat && firstMat === lastMat) t += ', и вновь ' + T(items[items.length - 1], 'nom', ctx);
  else t += ', и из ' + T(items[items.length - 1], 'gen', ctx) + ' — снова ' + T(items[0], 'nom', ctx);
  return t;
}

// одинаковые слова подряд сворачиваются: «трижды …»
function countSame(words) {
  const out = [];
  for (const w of words) {
    const last = out[out.length - 1];
    if (last && last.w === w) last.n++; else out.push({ w, n: 1 });
  }
  const ADV = { 2: 'дважды', 3: 'трижды', 4: 'четырежды', 5: 'пятикратно', 6: 'шестикратно', 7: 'семикратно', 8: 'восьмикратно' };
  return out.map(x => (x.n > 1 ? (ADV[x.n] || x.n + ' раз') + ' ' + x.w : x.w));
}
function listAnd(a) { return a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' и ' + a[a.length - 1]; }
function cap(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }

// Логики-матрицы: значения, обозначенные значения, таблицы связок.
// Значение — индекс 0..k-1. Таблицы: not[k], cons[k] (может отсутствовать),
// and[k][k], or[k][k], oimp[k][k] (может отсутствовать — тогда «своя» импликация = материальная).
// glyph[i] — облик значения: 't' | 'f' | 'b' | 'n' | 'e'.

export function makeMatrix(spec) {
  const k = spec.values.length;
  const m = {
    kind: 'matrix',
    id: spec.id, name: spec.name, short: spec.short || spec.id, note: spec.note || '',
    values: spec.values, glyph: spec.glyph, designated: spec.designated.slice(),
    isD: spec.values.map((_, i) => spec.designated.includes(i)),
    not: spec.not, and: spec.and, or: spec.or, oimp: spec.oimp || null, cons: spec.cons || null,
    top: spec.top, bot: spec.bot, k, source: spec.source || '', paraconsistent: null,
    ownImpName: spec.ownImpName || '',
  };
  // порядок перебора: сначала классические значения — контрпримеры выходят «как можно классичнее»
  const pri = { f: 0, t: 1, b: 2, n: 3, e: 4 };
  m.order = spec.values.map((_, i) => i).sort((a, b) => ((pri[m.glyph[a]] ?? 5) - (pri[m.glyph[b]] ?? 5)) || a - b);
  m.imp = []; m.iff = []; m.oiffT = [];
  for (let a = 0; a < k; a++) {
    m.imp[a] = []; m.iff[a] = []; m.oiffT[a] = [];
    for (let b = 0; b < k; b++) m.imp[a][b] = m.or[m.not[a]][b];
  }
  const oi = m.oimp || m.imp;
  for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) {
    m.iff[a][b] = m.and[m.imp[a][b]][m.imp[b][a]];
    m.oiffT[a][b] = m.and[oi[a][b]][oi[b][a]];
  }
  return m;
}

export function checkMatrix(spec) {
  const errs = [];
  const k = spec.values.length;
  if (k < 2) errs.push('Нужно хотя бы два значения');
  if (!spec.designated.length) errs.push('Ни одно значение не обозначено — тогда ничего не следует ни из чего, кроме пустого');
  if (spec.designated.length === k) errs.push('Все значения обозначены — тогда всё следует из всего');
  const inRange = (v) => Number.isInteger(v) && v >= 0 && v < k;
  if (!spec.not || spec.not.length !== k || !spec.not.every(inRange)) errs.push('Таблица ¬ заполнена не до конца');
  for (const op of ['and', 'or', 'oimp']) {
    const t = spec[op];
    if (!t) { if (op !== 'oimp') errs.push('Нет таблицы ' + op); continue; }
    if (t.length !== k || !t.every((r) => r.length === k && r.every(inRange))) errs.push('Таблица ' + ({ and: '∧', or: '∨', oimp: '→' })[op] + ' заполнена не до конца');
  }
  if (spec.cons && (spec.cons.length !== k || !spec.cons.every(inRange))) errs.push('Таблица ∘ заполнена не до конца');
  return errs;
}

// Вычисление значения формулы в оценке (val: имя атома → индекс).
export function evalM(m, f, val) {
  switch (f.t) {
    case 'atom': return val[f.n];
    case 'top': return m.top;
    case 'bot': return m.bot;
    case 'not': return m.not[evalM(m, f.a, val)];
    case 'cons': return m.cons[evalM(m, f.a, val)];
    case 'and': return m.and[evalM(m, f.a, val)][evalM(m, f.b, val)];
    case 'or': return m.or[evalM(m, f.a, val)][evalM(m, f.b, val)];
    case 'imp': return m.imp[evalM(m, f.a, val)][evalM(m, f.b, val)];
    case 'iff': return m.iff[evalM(m, f.a, val)][evalM(m, f.b, val)];
    case 'oimp': return (m.oimp || m.imp)[evalM(m, f.a, val)][evalM(m, f.b, val)];
    case 'oiff': return m.oiffT[evalM(m, f.a, val)][evalM(m, f.b, val)];
    default: throw new Error('неизвестный узел ' + f.t);
  }
}

// Компиляция формулы в функцию от массива значений атомов (быстрее для перебора).
export function compileM(m, f, index) {
  switch (f.t) {
    case 'atom': { const i = index[f.n]; return (v) => v[i]; }
    case 'top': { const c = m.top; return () => c; }
    case 'bot': { const c = m.bot; return () => c; }
    case 'not': { const a = compileM(m, f.a, index), t = m.not; return (v) => t[a(v)]; }
    case 'cons': { const a = compileM(m, f.a, index), t = m.cons; return (v) => t[a(v)]; }
    default: {
      const a = compileM(m, f.a, index), b = compileM(m, f.b, index);
      const t = f.t === 'oimp' ? (m.oimp || m.imp) : f.t === 'oiff' ? m.oiffT : m[f.t];
      return (v) => t[a(v)][b(v)];
    }
  }
}

export function supports(m, conns) {
  for (const c of conns) {
    if (c === 'cons' && !m.cons) return 'в этой логике нет ∘';
  }
  return null;
}

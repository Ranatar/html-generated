// Язык законов конечных миров: «x' = x ⊕ u», «n' = n + 1». Значок ' — новое значение; справа без значка — прошлое.
// Закон с x' в правой части требует значение этого же такта, поэтому проверка состава (laws/compose.js) видит циклы.
import { compose } from '../laws/compose.js';
import { diag } from '../laws/params.js';

export const LIMIT = { vars: 16, rule: 200, size: 64, actions: 16 };
const TOKEN = /\s*(?:([A-Za-zА-Яа-яЁё_][\wА-Яа-яЁё]*'?)|(\d+)|([⊕^∧&∨|¬!()+=?:≠]))/y;
const SAME = { '^': '⊕', '&': '∧', '|': '∨', '!': '¬' };

function tokens(text) {
  const out = [];
  TOKEN.lastIndex = 0;
  const body = text.trim();
  while (TOKEN.lastIndex < body.length) {
    const at = TOKEN.lastIndex,
      m = TOKEN.exec(body);
    if (!m) throw new Error(`непонятный знак «${body[at].trim() || body[at + 1]}»`);
    out.push(m[1] ? { id: m[1] } : m[2] ? { n: Number(m[2]) } : { op: SAME[m[3]] ?? m[3] });
  }
  return out;
}
/** Разбор: a ? b : c, затем ∨, ⊕, ∧, =, +, ¬. */
function parse(text) {
  const t = tokens(text);
  let i = 0;
  const eat = op => (t[i]?.op === op ? (i++, true) : false),
    need = op => {
      if (!eat(op)) throw new Error(`не хватает «${op}»`);
    };
  const left = (next, ops) => () => {
    let a = next();
    while (t[i]?.op && ops.includes(t[i].op)) {
      const op = t[i++].op;
      a = { op, a, b: next() };
    }
    return a;
  };
  const atom = () => {
    const k = t[i++];
    if (!k) throw new Error('выражение оборвано');
    if (k.op === '(') {
      const e = choice();
      need(')');
      return e;
    }
    if (k.op === '¬') return { op: '¬', a: atom() };
    if (k.id || k.n !== undefined) return k;
    throw new Error(`лишний знак «${k.op}»`);
  };
  const or = left(left(left(left(left(atom, ['+']), ['=', '≠']), ['∧']), ['⊕']), ['∨']);
  const choice = () => {
    const a = or();
    if (!eat('?')) return a;
    const b = choice();
    need(':');
    return { op: '?', a, b, c: choice() };
  };
  const e = choice();
  if (i < t.length) throw new Error(`лишнее после выражения: «${t[i].id ?? t[i].n ?? t[i].op}»`);
  return e;
}
const names = (e, out = []) => {
  if (e.id) out.push(e.id);
  for (const k of ['a', 'b', 'c']) if (e[k]) names(e[k], out);
  return out;
};
/** Размерность выражения: «бит» или «счёт до n». Сложение — только для счёта, логика — только для битов. */
function unitOfExpr(e, unit) {
  if (e.n !== undefined) return e.n <= 1 ? null : 'счёт'; // 0 и 1 подходят обоим
  if (e.id) return unit(e.id);
  const u = k => unitOfExpr(e[k], unit),
    both = want => {
      for (const k of ['a', 'b'])
        if (e[k]) {
          const x = u(k);
          if (x && x !== want) throw new Error(`«${e.op}» ждёт «${want}», а получает «${x}»`);
        }
      return want;
    };
  if (e.op === '+') return both('счёт');
  if (e.op === '=' || e.op === '≠') {
    const a = u('a'),
      b = u('b');
    if (a && b && a !== b) throw new Error(`сравниваются «${a}» и «${b}»`);
    return 'бит';
  }
  if (e.op === '?') {
    const q = u('a'),
      a = u('b'),
      b = unitOfExpr(e.c, unit);
    if (q && q !== 'бит') throw new Error('условие должно быть битом');
    if (a && b && a !== b) throw new Error(`ветви разные: «${a}» и «${b}»`);
    return a ?? b;
  }
  return both('бит');
}
function value(e, s, next, act) {
  if (e.n !== undefined) return e.n;
  if (e.id) return e.id.endsWith("'") ? next[e.id.slice(0, -1)] : e.id in act ? act[e.id] : s[e.id];
  const a = value(e.a, s, next, act);
  if (e.op === '¬') return a ? 0 : 1;
  if (e.op === '?') return value(a ? e.b : e.c, s, next, act);
  const b = value(e.b, s, next, act);
  switch (e.op) {
    case '⊕':
      return a ^ b;
    case '∧':
      return a & b;
    case '∨':
      return a | b;
    case '=':
      return a === b ? 1 : 0;
    case '≠':
      return a === b ? 0 : 1;
    default:
      return a + b;
  }
}

/**
 * @param def {{label, vars: [{id, label, size: 2…64, init, open}], inputs: [id], actions: [{label, set: {вход: 0|1}}], rules: ["x' = …"]}}
 * @returns {{world: object|null, diagnostics}} world — автомат: init, next(s, действие), actions, sees(s)
 */
export function compile(def, path = 'world') {
  const ds = [],
    bad = (code, k, m, fix) => ds.push(diag(code, `${path}.${k}`, m, fix));
  const vars = Array.isArray(def?.vars) ? def.vars : [],
    inputs = def?.inputs ?? ['u'],
    rules = Array.isArray(def?.rules) ? def.rules : [];
  if (!vars.length || vars.length > LIMIT.vars) bad('rules.vars', 'vars', `Нужно от 1 до ${LIMIT.vars} переменных.`);
  const unit = new Map(inputs.map(id => [id, 'бит'])),
    size = new Map();
  vars.forEach((v, i) => {
    if (!v || !/^[A-Za-zА-Яа-яЁё_][\wА-Яа-яЁё]*$/.test(String(v.id)) || unit.has(v.id)) {
      bad(
        'rules.name',
        `vars[${i}]`,
        `Имя «${v?.id}» занято или записано неверно.`,
        'Буквы, цифры и подчёркивание; первая — буква.'
      );
      return;
    }
    if (!Number.isInteger(v.size) || v.size < 2 || v.size > LIMIT.size)
      bad('rules.size', `vars[${i}].size`, `У «${v.id}» должно быть от 2 до ${LIMIT.size} значений.`);
    if (!Number.isInteger(v.init) || v.init < 0 || v.init >= v.size)
      bad('rules.init', `vars[${i}].init`, `Начало «${v.id}» вне допустимых значений.`);
    unit.set(v.id, v.size === 2 ? 'бит' : 'счёт');
    size.set(v.id, v.size);
  });
  if (!vars.some(v => v?.open))
    bad('rules.open', 'vars', 'Прибору нечего показывать: нет ни одной открытой переменной.', 'Откройте хотя бы одну.');
  const actions = def?.actions ?? [
    { label: '0', set: {} },
    { label: '1', set: { [inputs[0]]: 1 } },
  ];
  if (
    !actions.length ||
    actions.length > LIMIT.actions ||
    !actions.every(
      a =>
        a &&
        typeof a.label === 'string' &&
        Object.entries(a.set ?? {}).every(([k, v]) => inputs.includes(k) && (v === 0 || v === 1))
    )
  )
    bad('rules.actions', 'actions', 'Действие задаёт значения входов: 0 или 1.');
  const modules = [],
    parsed = [];
  rules.forEach((text, i) => {
    const at = `rules[${i}]`,
      m = /^\s*([^\s=']+)'\s*=\s*(.+)$/s.exec(String(text));
    if (!m || String(text).length > LIMIT.rule) {
      bad('rules.form', at, `Закон «${String(text).slice(0, 60)}» записан не по форме.`, "Пример: x' = x ⊕ u");
      return;
    }
    const target = m[1];
    if (!size.has(target)) {
      bad('rules.target', at, `Нет переменной «${target}».`, 'Добавьте её или исправьте имя.');
      return;
    }
    try {
      const e = parse(m[2]),
        used = names(e);
      for (const id of used)
        if (!unit.has(id.replace("'", ''))) throw new Error(`нет переменной «${id.replace("'", '')}»`);
      if (used.some(id => id.endsWith("'") && inputs.includes(id.slice(0, -1))))
        throw new Error('у входа нет нового значения: его задаёт действие');
      const u = unitOfExpr(e, id => unit.get(id.replace("'", '')));
      const reads = {};
      for (const id of used) {
        const k = id.replace("'", '');
        if (!inputs.includes(k) && reads[k]?.from !== 'now')
          reads[k] = { unit: unit.get(k), from: id.endsWith("'") ? 'now' : 'last' };
      }
      modules.push({
        id: `${i}`,
        label: String(text).trim(),
        phase: 'rules',
        reads,
        writes: { [target]: u ?? unit.get(target) },
      });
      if (u && u !== unit.get(target))
        bad(
          'module.units',
          at,
          `«${target}» — ${unit.get(target)}, а закон даёт ${u}.`,
          'Приведите к одной размерности.'
        );
      parsed.push({ i, target, e });
    } catch (err) {
      bad(
        /ждёт|сравнива|ветви|условие/.test(err.message) ? 'module.units' : 'rules.parse',
        at,
        `Закон «${String(text).trim()}»: ${err.message}.`,
        /ждёт|сравнива|ветви|условие/.test(err.message)
          ? 'Логика работает с битами, сложение — со счётом. Бит из счёта даёт сравнение: n = 2.'
          : "Пример записи: x' = x ⊕ (u ∧ ¬m)"
      );
    }
  });
  const done = new Set(parsed.map(r => r.target));
  const r = compose(modules, { path: `${path}.rules` });
  for (const d of r.diagnostics)
    if (!(d.code === 'module.units' && ds.some(x => x.code === 'module.units')))
      ds.push({ ...d, path: d.path.replace(/rules\.(\d+)/, 'rules[$1]') });
  if (ds.some(d => d.severity === 'error')) return { world: null, diagnostics: ds };
  const plan = r.order.map(id => parsed.find(x => String(x.i) === id)),
    init = Object.fromEntries(vars.map(v => [v.id, v.init])),
    zero = Object.fromEntries(inputs.map(k => [k, 0])),
    acts = actions.map(a => ({ ...zero, ...a.set })),
    open = vars.filter(v => v.open).map(v => v.id);
  return {
    diagnostics: ds,
    world: {
      label: def.label ?? 'Мир',
      init,
      actions: actions.map(a => a.label),
      open,
      kept: vars.filter(v => !done.has(v.id)).map(v => v.id),
      next(s, k) {
        const act = acts[k],
          n = { ...s };
        for (const q of plan)
          n[q.target] = ((value(q.e, s, n, act) % size.get(q.target)) + size.get(q.target)) % size.get(q.target);
        return n;
      },
      sees: s => Object.fromEntries(open.map(id => [id, s[id]])),
    },
  };
}

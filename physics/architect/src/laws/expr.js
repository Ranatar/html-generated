// Декларативные выражения импортируемых правил (§15.3). Дерево из разрешённых операций проверяется до запуска:
// тип, размерность, число узлов, глубина, цена такта. Текст никогда не исполняется — только разобранное дерево.
export const EXPR_LIMITS = { nodes: 256, depth: 16, cost: 2e6, params: 32 };

/** Ошибка описания правила; unknown — операция или величина, которых в этой сборке нет. */
export class RuleError extends Error {
  constructor(code, path, message, fix, unknown = false) {
    super(message);
    Object.assign(this, { code, path, fix, unknown });
  }
}
const fail = (path, m, fix, code = 'rule.type') => {
  throw new RuleError(code, path, m, fix);
};

const BASE = { M: [1, 0, 0, 0], L: [0, 1, 0, 0], T: [0, 0, 1, 0], K: [0, 0, 0, 1] },
  ONE = [0, 0, 0, 0],
  SUP = {
    '⁻': '-',
    '⁰': '0',
    '¹': '1',
    '²': '2',
    '³': '3',
    '⁴': '4',
    '⁵': '5',
    '⁶': '6',
    '⁷': '7',
    '⁸': '8',
    '⁹': '9',
  };
const same = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-9),
  plus = (a, b, k = 1) => a.map((x, i) => x + k * b[i] + 0);
/** «M·L²/T²», «L/(M*T^2)», «1/T», пустая строка и «доля» — безразмерно. */
export function parseUnit(text, path = 'unit') {
  if (typeof text !== 'string' || text.length > 60)
    fail(path, 'Единица — короткая строка.', 'Например, L/T² или M·L²/T².', 'rule.unit');
  const s = text
    .replace(/[⁻⁰¹²³⁴-⁹]+/g, m => '^' + [...m].map(c => SUP[c]).join(''))
    .replace(/\s+/g, '')
    .replace(/·/g, '*');
  if (!s || s === '1' || s === 'доля') return ONE;
  let i = 0;
  const atom = () => {
    if (s[i] === '(') {
      i++;
      const d = chain();
      if (s[i++] !== ')') bad();
      return power(d);
    }
    if (s[i] === '1') {
      i++;
      return ONE;
    }
    const d = BASE[s[i]];
    if (!d) bad();
    i++;
    return power(d);
  };
  const power = d => {
    if (s[i] !== '^') return d;
    const m = /^\^(-?\d(?:\.\d+)?)/.exec(s.slice(i));
    if (!m) bad();
    i += m[0].length;
    return d.map(x => x * Number(m[1]) + 0);
  };
  const chain = () => {
    let d = atom();
    while (s[i] === '*' || s[i] === '/') {
      const k = s[i++] === '*' ? 1 : -1;
      d = plus(d, atom(), k);
    }
    return d;
  };
  const bad = () => fail(path, `Не понимаю единицу «${text}».`, 'Буквы M, L, T, K, знаки · / ^ и скобки.', 'rule.unit');
  const d = chain();
  if (i !== s.length) bad();
  return d;
}
/** Размерность словами единиц: [1,2,−2,0] → «M·L²/T²». */
export function unitText(d) {
  const sup = x =>
      x === 1
        ? ''
        : String(x).replace(
            /[-\d]/g,
            c => ({ '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' })[c]
          ),
    name = ['M', 'L', 'T', 'K'],
    up = name.flatMap((n, i) => (d[i] > 0 ? [n + sup(d[i])] : [])),
    down = name.flatMap((n, i) => (d[i] < 0 ? [n + sup(-d[i])] : []));
  return up.length + down.length === 0
    ? ''
    : `${up.join('·') || '1'}${down.length ? '/' + (down.length > 1 ? `(${down.join('·')})` : down[0]) : ''}`;
}

const q = (t, unit, get, label) => ({ t, d: parseUnit(unit), get, label });
/** Доступные величины. Всё остальное в мире правилу не видно. */
export const VARS = {
  m: q('num', 'M', b => b.m, 'масса'),
  r: q('num', 'L', b => b.r, 'радиус'),
  heat: q('num', 'M·L²/T²', b => b.heat, 'тепло'),
  x: q('vec', 'L', b => b.x, 'положение'),
  v: q('vec', 'L/T', b => b.v, 'скорость'),
  temperature: q(
    'num',
    'K',
    b => (b.climate ? (b.climate.north + b.climate.south) / 2 : (b.cloud?.temperature ?? 0)),
    'температура планеты или облака; у остальных ноль'
  ),
};
export const WORLD_VARS = {
  t: q('num', 'T', e => e.t, 'время мира'),
  h: q('num', 'T', e => e.h, 'длина такта'),
  G: q('num', 'L³/(M·T²)', e => e.G, 'постоянная тяготения'),
  c: q('num', 'L/T', e => e.c, 'скорость света'),
};
const N = { t: 'num', d: ONE },
  B = { t: 'bool', d: ONE },
  TAU = k => a =>
    same(a.d, ONE) && a.t === 'num'
      ? N
      : fail(k, 'Здесь нужно безразмерное число.', 'Поделите величину на её масштаб.');
const V3 = f => (a, b) => [f(a[0], b[0]), f(a[1], b[1]), f(a[2], b[2])],
  sum2 = (a, b) => a + b,
  sub2 = (a, b) => a - b;
const nums = (path, list) =>
    list.forEach((a, i) => a.t === 'num' || fail(`${path}[${i + 1}]`, 'Здесь нужно число, а не вектор или условие.')),
  alike = (path, list) => {
    list
      .slice(1)
      .forEach(
        (a, i) =>
          (a.t === list[0].t && same(a.d, list[0].d)) ||
          fail(
            `${path}[${i + 2}]`,
            `Складывать и сравнивать можно только одинаковое: «${unitText(list[0].d) || 'число'}» и «${unitText(a.d) || 'число'}».`,
            'Проверьте единицы.',
            a.t === list[0].t ? 'rule.unit' : 'rule.type'
          )
      );
    return list[0];
  };
const scalar = f => ({ n: [1, 1], type: (p, [a]) => TAU(p)(a), run: ([a]) => f(a) }),
  compare = f => ({
    n: [2, 2],
    type: (p, l) => {
      nums(p, l);
      alike(p, l);
      return B;
    },
    run: ([a, b]) => f(a, b),
  }),
  fold = (num, vec) => ({
    n: [2, 16],
    type: (p, l) => (l[0].t === 'bool' ? fail(p, 'Условия не складывают.') : alike(p, l)),
    run: l => (typeof l[0] === 'number' ? l.reduce(num) : l.reduce(vec)),
  }),
  extreme = f => ({
    n: [2, 16],
    type: (p, l) => {
      nums(p, l);
      return alike(p, l);
    },
    run: l => f(...l),
  });
const isVec = (path, a, i) => a.t === 'vec' || fail(`${path}[${i}]`, 'Здесь нужен вектор.'),
  isBool = (path, a, i) => a.t === 'bool' || fail(`${path}[${i}]`, 'Здесь нужно условие.');
/** Операции: сколько аргументов, что получается, как считается. */
export const OPS = {
  add: fold(sum2, V3(sum2)),
  sub: { ...fold(sub2, V3(sub2)), n: [2, 2] },
  neg: {
    n: [1, 1],
    type: (p, [a]) => (a.t === 'bool' ? fail(p, 'Знак меняют у чисел и векторов.') : a),
    run: ([a]) => (typeof a === 'number' ? 0 - a : a.map(x => 0 - x)),
  },
  mul: {
    n: [2, 16],
    type(p, l) {
      if (l.some(a => a.t === 'bool') || l.filter(a => a.t === 'vec').length > 1)
        fail(p, 'Умножать можно числа и не больше одного вектора.', 'Для векторов есть dot и cross.');
      return { t: l.some(a => a.t === 'vec') ? 'vec' : 'num', d: l.reduce((d, a) => plus(d, a.d), ONE) };
    },
    run(l) {
      let k = 1,
        u = null;
      for (const a of l)
        if (typeof a === 'number') k *= a;
        else u = a;
      return u ? [u[0] * k, u[1] * k, u[2] * k] : k;
    },
  },
  div: {
    n: [2, 2],
    type(p, [a, b]) {
      if (a.t === 'bool' || b.t !== 'num') fail(p, 'Делить можно число или вектор на число.');
      return { t: a.t, d: plus(a.d, b.d, -1) };
    },
    run: ([a, b]) => (typeof a === 'number' ? a / b : [a[0] / b, a[1] / b, a[2] / b]),
  },
  dot: {
    n: [2, 2],
    type: (p, [a, b]) => {
      isVec(p, a, 1);
      isVec(p, b, 2);
      return { t: 'num', d: plus(a.d, b.d) };
    },
    run: ([a, b]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  },
  cross: {
    n: [2, 2],
    type: (p, [a, b]) => {
      isVec(p, a, 1);
      isVec(p, b, 2);
      return { t: 'vec', d: plus(a.d, b.d) };
    },
    run: ([a, b]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  },
  len: {
    n: [1, 1],
    type: (p, [a]) => {
      isVec(p, a, 1);
      return { t: 'num', d: a.d };
    },
    run: ([a]) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]),
  },
  vec: {
    n: [3, 3],
    type: (p, l) => {
      nums(p, l);
      return { t: 'vec', d: alike(p, l).d };
    },
    run: l => [l[0], l[1], l[2]],
  },
  abs: {
    n: [1, 1],
    type: (p, l) => {
      nums(p, l);
      return l[0];
    },
    run: ([a]) => Math.abs(a),
  },
  min: extreme(Math.min),
  max: extreme(Math.max),
  sqrt: {
    n: [1, 1],
    type: (p, l) => {
      nums(p, l);
      return { t: 'num', d: l[0].d.map(x => x / 2) };
    },
    run: ([a]) => Math.sqrt(a),
  },
  pow: {
    n: [2, 2],
    literal: 1,
    type(p, l, raw) {
      nums(p, l);
      const k = raw[2];
      if (!Number.isInteger(k) || Math.abs(k) > 8)
        fail(`${p}[2]`, 'Степень — целое число от −8 до 8, записанное прямо.');
      return { t: 'num', d: l[0].d.map(x => x * k) };
    },
    run: ([a, b]) => a ** b,
  },
  exp: scalar(Math.exp),
  ln: scalar(Math.log),
  sin: scalar(Math.sin),
  cos: scalar(Math.cos),
  tanh: scalar(Math.tanh),
  lt: compare((a, b) => a < b),
  le: compare((a, b) => a <= b),
  gt: compare((a, b) => a > b),
  ge: compare((a, b) => a >= b),
  and: {
    n: [2, 16],
    type: (p, l) => {
      l.forEach((a, i) => isBool(p, a, i + 1));
      return B;
    },
    run: l => l.every(Boolean),
  },
  or: {
    n: [2, 16],
    type: (p, l) => {
      l.forEach((a, i) => isBool(p, a, i + 1));
      return B;
    },
    run: l => l.some(Boolean),
  },
  not: {
    n: [1, 1],
    type: (p, [a]) => {
      isBool(p, a, 1);
      return B;
    },
    run: ([a]) => !a,
  },
  if: {
    n: [3, 3],
    type: (p, [a, b, c]) => {
      isBool(p, a, 1);
      return alike(p, [b, c]);
    },
    run: ([a, b, c]) => (a ? b : c),
  },
};

/**
 * Проверить дерево и собрать функцию (self, env, other) → значение.
 * params: {имя: {value, unit}}. @returns {{t, d, run, nodes, inner, reads}} inner — узлы внутри суммы по другим телам.
 */
export function compile(tree, { params = {}, path = 'value' } = {}) {
  let nodes = 0,
    inner = 0;
  const reads = new Set();
  const visit = (e, at, depth, within) => {
    nodes++;
    if (within) inner++;
    if (nodes > EXPR_LIMITS.nodes)
      throw new RuleError(
        'rule.nodes',
        path,
        `В выражении больше ${EXPR_LIMITS.nodes} узлов.`,
        'Разбейте правило на несколько.'
      );
    if (depth > EXPR_LIMITS.depth)
      throw new RuleError('rule.depth', at, `Выражение глубже ${EXPR_LIMITS.depth} уровней.`);
    if (typeof e === 'number') {
      if (!Number.isFinite(e)) fail(at, 'Нужно конечное число.');
      return { ...N, run: () => e };
    }
    if (typeof e === 'string') {
      if (e.startsWith('$')) {
        const k = e.slice(1);
        if (!Object.hasOwn(params, k)) fail(at, `Параметр «${k}» не объявлен.`, 'Добавьте его в params.', 'rule.name');
        const x = params[k].value;
        return { t: 'num', d: parseUnit(params[k].unit ?? '', `params.${k}.unit`), run: () => x };
      }
      const far = e.startsWith('other.'),
        k = far ? e.slice(6) : e;
      if (far && !within) fail(at, 'Другое тело есть только внутри sum.', undefined, 'rule.name');
      if (!far && Object.hasOwn(WORLD_VARS, k)) {
        const v = WORLD_VARS[k];
        reads.add(k);
        return { t: v.t, d: v.d, run: (b, env) => v.get(env) };
      }
      if (!Object.hasOwn(VARS, k))
        throw new RuleError(
          'rule.name',
          at,
          `Величины «${e}» в этой сборке нет.`,
          `Есть: ${[...Object.keys(VARS), ...Object.keys(WORLD_VARS)].join(', ')}.`,
          true
        );
      const v = VARS[k];
      reads.add(e);
      return { t: v.t, d: v.d, run: far ? (b, env, o) => v.get(o) : b => v.get(b) };
    }
    if (e && typeof e === 'object' && !Array.isArray(e)) {
      if (!Number.isFinite(e.value) || Object.keys(e).some(k => !['value', 'unit'].includes(k)))
        fail(at, 'Число с единицей пишется как {"value": 1, "unit": "L/T"}.');
      return { t: 'num', d: parseUnit(e.unit ?? '', `${at}.unit`), run: () => e.value };
    }
    if (!Array.isArray(e) || typeof e[0] !== 'string')
      fail(at, 'Операция — список: имя и аргументы.', 'Например, ["mul", "m", 2].');
    const [name, ...args] = e;
    if (name === 'sum') {
      if (within) fail(at, 'Сумма внутри суммы не допускается.');
      if (args.length !== 1) fail(at, 'У sum один аргумент.');
      const a = visit(args[0], `${at}[1]`, depth + 1, true);
      if (a.t === 'bool') fail(at, 'Суммируют числа или векторы.');
      const zero = a.t === 'vec' ? [0, 0, 0] : 0;
      return {
        t: a.t,
        d: a.d,
        run(b, env) {
          let s = zero;
          for (const o of env.bodies)
            if (o !== b) {
              const z = a.run(b, env, o);
              s = typeof s === 'number' ? s + z : [s[0] + z[0], s[1] + z[1], s[2] + z[2]];
            }
          return s;
        },
      };
    }
    if (!Object.hasOwn(OPS, name))
      throw new RuleError(
        'rule.op',
        at,
        `Операции «${name}» в этой сборке нет.`,
        `Есть: sum, ${Object.keys(OPS).join(', ')}.`,
        true
      );
    const op = OPS[name];
    if (args.length < op.n[0] || args.length > op.n[1]) fail(at, `«${name}»: аргументов от ${op.n[0]} до ${op.n[1]}.`);
    const list = args.map((a, i) => visit(a, `${at}[${i + 1}]`, depth + 1, within)),
      type = op.type(at, list, e),
      runs = list.map(a => a.run);
    if (name === 'if')
      return {
        t: type.t,
        d: type.d,
        run: (b, env, o) => (runs[0](b, env, o) ? runs[1](b, env, o) : runs[2](b, env, o)),
      }; // вторая ветвь не считается
    return { t: type.t, d: type.d, run: (b, env, o) => op.run(runs.map(f => f(b, env, o))) };
  };
  const top = visit(tree, path, 1, false);
  return { ...top, nodes, inner, reads: [...reads].sort() };
}
/** Цена одного такта для n тел: узлы вне суммы — по разу на тело, внутри — на каждую пару. */
export const costFor = (e, n) => n * (e.nodes - e.inner) + n * Math.max(0, n - 1) * e.inner;

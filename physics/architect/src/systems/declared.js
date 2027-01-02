// Законы и измерители из файла (§15.3): описание проверяется целиком, хранится в мире и действует на каждом такте.
// Закон меняет скорость или тепло тел; всё внесённое идёт во внешний счёт. Измеритель только читает.
import { compile, costFor, EXPR_LIMITS, parseUnit, RuleError, unitText } from '../laws/expr.js';
import { diag } from '../laws/params.js';
import { hashOf } from '../core/canon.js';
import { add, cross, dot, scale, sub } from '../core/vec.js';
import { normal2 } from '../core/philox.js';
import { SimError } from './gravity.js';

export const DECLARED_LIMITS = { laws: 8, gauges: 16, writes: 4, log: 2000, queue: 2000 };
/** Куда закон может писать и в каких единицах. */
export const TARGETS = {
  acceleration: { t: 'vec', unit: 'L/T²', label: 'ускорение' },
  heating: { t: 'num', unit: 'M·L²/T³', label: 'нагрев' },
};
export const FOLDS = { total: 'сумма', mean: 'среднее', max: 'наибольшее' };
const RULE_KEYS = [
    'format',
    'schemaVersion',
    'class',
    'id',
    'version',
    'title',
    'note',
    'params',
    'when',
    'writes',
    'source',
  ],
  GAUGE_KEYS = [
    'format',
    'schemaVersion',
    'class',
    'id',
    'version',
    'title',
    'note',
    'params',
    'value',
    'over',
    'every',
    'error',
    'delay',
    'source',
  ];
export const EXTENSION_FORMAT = 'architect.extension',
  EXTENSION_SCHEMA = '1.0';
const text = (x, n) => typeof x === 'string' && x.length <= n,
  ready = new WeakMap();

/** Разобранное правило; хранится отдельно от мира, потому что выводится из описания. */
export function ruleOf(def) {
  const old = ready.get(def);
  if (old) return old;
  const at = (code, path, m, fix, unknown) => {
    throw new RuleError(code, path, m, fix, unknown);
  };
  if (!def || typeof def !== 'object' || Array.isArray(def) || def.format !== EXTENSION_FORMAT)
    at('rule.format', 'format', 'Это не описание расширения.');
  if (def.code !== undefined || def.script !== undefined || def.class === 'view')
    at(
      'rule.code',
      'class',
      'Программные расширения ставятся только вместе со сборкой: файл может содержать лишь декларативные правила.',
      'Опишите закон или прибор операциями.'
    );
  if (def.schemaVersion !== EXTENSION_SCHEMA)
    at(
      'rule.version',
      'schemaVersion',
      `Версия описания «${def.schemaVersion}»; эта сборка понимает ${EXTENSION_SCHEMA}.`,
      'Откройте файл в более новой сборке.',
      true
    );
  if (!['law', 'instrument'].includes(def.class))
    at('rule.class', 'class', `Класс расширения «${def.class}» неизвестен.`, 'Есть: law, instrument.', true);
  const law = def.class === 'law',
    odd = Object.keys(def).find(k => !(law ? RULE_KEYS : GAUGE_KEYS).includes(k));
  if (odd) at('rule.field', odd, `Поля «${odd}» в описании не бывает.`, undefined, true);
  if (!text(def.id, 80) || !/^[a-z0-9][a-z0-9._-]*$/.test(def.id))
    at('rule.id', 'id', 'ID — латинские буквы, цифры, точка, дефис.');
  if (!Number.isSafeInteger(def.version) || def.version < 1)
    at('rule.version', 'version', 'Версия правила — целое число от 1.');
  if (!text(def.title, 120) || !def.title.trim()) at('rule.title', 'title', 'Нужно название до 120 знаков.');
  for (const k of ['note', 'source'])
    if (def[k] !== undefined && !text(def[k], 2000)) at('rule.note', k, 'Пояснение — строка до 2000 знаков.');
  const params = def.params ?? {};
  if (typeof params !== 'object' || Array.isArray(params) || Object.keys(params).length > EXPR_LIMITS.params)
    at('rule.params', 'params', `Параметров не больше ${EXPR_LIMITS.params}.`);
  for (const [k, p] of Object.entries(params)) {
    if (!/^[A-Za-z][A-Za-z0-9]{0,30}$/.test(k))
      at('rule.params', `params.${k}`, 'Имя параметра — латинские буквы и цифры.');
    if (
      !p ||
      !Number.isFinite(p.value) ||
      Object.keys(p).some(z => !['value', 'unit', 'label'].includes(z)) ||
      (p.label !== undefined && !text(p.label, 120))
    )
      at('rule.params', `params.${k}`, 'У параметра есть value, unit и label.');
    parseUnit(p.unit ?? '', `params.${k}.unit`);
  }
  let out;
  if (law) {
    if (!Array.isArray(def.writes) || !def.writes.length || def.writes.length > DECLARED_LIMITS.writes)
      at('rule.writes', 'writes', `Закон пишет от одной до ${DECLARED_LIMITS.writes} величин.`);
    const when = def.when === undefined ? null : compile(def.when, { params, path: 'when' });
    if (when && when.t !== 'bool') at('rule.type', 'when', 'Здесь нужно условие.');
    const writes = def.writes.map((w, i) => {
      const p = `writes[${i}]`,
        to = Object.hasOwn(TARGETS, String(w?.to)) ? TARGETS[w.to] : null;
      if (!to)
        at(
          'rule.target',
          `${p}.to`,
          `Записать «${w?.to}» эта сборка не умеет.`,
          `Есть: ${Object.keys(TARGETS).join(', ')}.`,
          true
        );
      if (Object.keys(w).some(k => !['to', 'value'].includes(k)))
        at('rule.field', p, 'У записи есть только to и value.');
      const e = compile(w.value, { params, path: `${p}.value` }),
        d = parseUnit(to.unit);
      if (e.t !== to.t) at('rule.type', `${p}.value`, to.t === 'vec' ? 'Ускорение — вектор.' : 'Нагрев — число.');
      if (!e.d.every((x, k) => Math.abs(x - d[k]) < 1e-9))
        at(
          'rule.unit',
          `${p}.value`,
          `Получается «${unitText(e.d) || 'число'}», а нужно «${to.unit}».`,
          'Проверьте единицы параметров.'
        );
      return { to: w.to, e };
    });
    if (new Set(writes.map(w => w.to)).size !== writes.length)
      at('rule.writes', 'writes', 'Одну величину закон пишет один раз.');
    const all = [...writes.map(w => w.e), ...(when ? [when] : [])],
      nodes = all.reduce((s, e) => s + e.nodes, 0);
    if (nodes > EXPR_LIMITS.nodes) at('rule.nodes', 'writes', `В законе больше ${EXPR_LIMITS.nodes} узлов.`);
    out = {
      law,
      when,
      writes,
      nodes,
      reads: [...new Set(all.flatMap(e => e.reads))].sort(),
      cost: n => all.reduce((s, e) => s + costFor(e, n), 0),
    };
  } else {
    const e = compile(def.value, { params });
    if (e.t !== 'num') at('rule.type', 'value', 'Прибор измеряет число.', 'Для вектора возьмите len или dot.');
    if (!(def.over === 'body' || Object.hasOwn(FOLDS, String(def.over))))
      at('rule.over', 'over', 'Прибор измеряет одно тело (body) или все: total, mean, max.');
    for (const [k, lo, m] of [
      ['every', 1e-6, 'Промежуток измерений — положительное число.'],
      ['error', 0, 'Погрешность — неотрицательная доля.'],
      ['delay', 0, 'Задержка — неотрицательное число.'],
    ])
      if (!(Number.isFinite(def[k]) && def[k] >= lo && def[k] <= 1e9))
        at('rule.' + k, k, m, 'Прибор обязан объявить every, error и delay.');
    out = {
      law,
      e,
      unit: unitText(e.d),
      nodes: e.nodes,
      reads: e.reads,
      cost: n => (def.over === 'body' ? costFor(e, n) / Math.max(1, n) : costFor(e, n)),
    };
  }
  out.hash = hashOf({ ...def, title: undefined, note: undefined, source: undefined });
  ready.set(def, out);
  return out;
}
/** Проверить описание: список замечаний вместо исключения. unknown — правило из другой сборки. */
export function checkRule(def, path = 'payload.def') {
  try {
    ruleOf(def);
    return [];
  } catch (e) {
    if (!(e instanceof RuleError)) return [diag('rule.broken', path, 'Описание расширения составлено неверно.')];
    return [{ ...diag(e.code, `${path}.${e.path}`, e.message, e.fix), ...(e.unknown ? { unknown: true } : {}) }];
  }
}

/** Предел — на все законы вместе и отдельно на все приборы вместе: иначе он рос бы с их числом. */
const costOf = (list, n) => list.reduce((s, x) => s + ruleOf(x.def).cost(n), 0),
  overBudget = (list, n) => costOf(list, n) > EXPR_LIMITS.cost;
/** Законы такта: толчок по снимку начала такта, точность — первый порядок по длине такта. */
export function applyLaws(laws, bodies, { t, h, p }) {
  let energy = 0,
    heat = 0,
    momentum = [0, 0, 0],
    angular = [0, 0, 0],
    list = bodies;
  const env = { t, h, G: p.G, c: p.c, bodies };
  if (overBudget(laws, bodies.length))
    throw new SimError('law.budget', `Законы из файла для ${bodies.length} тел вместе дороже разрешённого.`, {
      law: laws[0].def.id,
      cost: costOf(laws, bodies.length),
    });
  for (const l of laws) {
    const r = ruleOf(l.def);
    list = list.map((b, i) => {
      const src = bodies[i];
      if (r.when && !r.when.run(src, env)) return b;
      let n = b;
      for (const w of r.writes) {
        const x = w.e.run(src, env);
        if (!(typeof x === 'number' ? Number.isFinite(x) : x.every(Number.isFinite)))
          throw new SimError('law.value', `Закон «${l.def.title}» дал не число для тела «${b.name}».`, {
            law: l.def.id,
            id: b.id,
          });
        if (w.to === 'heating') {
          const q = n.heat + x * h;
          if (q < 0)
            throw new SimError(
              'law.heat',
              `Закон «${l.def.title}» забрал у тела «${b.name}» больше тепла, чем в нём есть.`,
              { law: l.def.id, id: b.id }
            );
          heat += x * h;
          n = { ...n, heat: q + 0 };
          continue;
        }
        const v = [n.v[0] + x[0] * h + 0, n.v[1] + x[1] * h + 0, n.v[2] + x[2] * h + 0];
        if (b.m > 0) {
          const P = scale(sub(v, n.v), b.m);
          energy += 0.5 * b.m * (dot(v, v) - dot(n.v, n.v));
          momentum = add(momentum, P);
          angular = add(angular, cross(b.x, P));
        }
        n = { ...n, v };
      }
      return n;
    });
  }
  return { bodies: list, energy, heat, momentum, angular };
}

/** Показание прибора сейчас, без погрешности и задержки. */
export function readGauge(g, bodies, env) {
  const r = ruleOf(g.def);
  if (g.def.over === 'body') {
    const b = bodies.find(x => x.id === g.body);
    return b ? r.e.run(b, env) : null;
  }
  const all = bodies.map(b => r.e.run(b, env));
  if (!all.length) return 0;
  const s = g.def.over === 'max' ? Math.max(...all) : all.reduce((a, b) => a + b, 0);
  return g.def.over === 'mean' ? s / all.length : s;
}
/** Такт измерителей: снять показание, выдержать задержку, записать. */
export function runGauges(list, bodies, { t, h, p, seed, heirs }) {
  const env = { t, h, G: p.G, c: p.c, bodies },
    events = [],
    dear = overBudget(list, bodies.length);
  const out = list.map(g0 => {
    let g = g0;
    if (g.body && !bodies.some(b => b.id === g.body)) {
      let id = g.body;
      while (heirs.has(id)) id = heirs.get(id);
      if (bodies.some(b => b.id === id)) g = { ...g, body: id };
      else if (!g.lost) {
        events.push({
          kind: 'gauge.lost',
          participants: [],
          ruleId: 'gauge.read',
          facts: { gauge: g.id, name: g.def.title },
        });
        g = { ...g, lost: true };
      }
    }
    if (!g.lost && t >= g.next - 1e-9 * h) {
      const x = dear ? null : readGauge(g, bodies, env),
        n = g.count + 1,
        [z] = normal2({ seed, system: 'gauge', lineage: g.id, kind: 'noise', tick: n });
      g = {
        ...g,
        count: n,
        next: g.next + g.def.every * Math.max(1, Math.floor((t - g.next) / g.def.every + 1e-9) + 1),
        queue: [
          ...g.queue,
          { event: t, due: t + g.def.delay, value: Number.isFinite(x) ? x * (1 + z * g.def.error) + 0 : null },
        ].slice(-DECLARED_LIMITS.queue),
      };
    }
    const due = g.queue.filter(q => q.due <= t + 1e-9 * h);
    return due.length
      ? {
          ...g,
          queue: g.queue.slice(due.length),
          log: [
            ...g.log,
            ...due.map(q => ({
              event: q.event,
              received: t,
              value: q.value,
              error: q.value === null ? 0 : Math.abs(q.value) * g.def.error,
            })),
          ].slice(-DECLARED_LIMITS.log),
        }
      : g;
  });
  return { gauges: out.every((g, i) => g === list[i]) ? list : out, events };
}

const no = (code, path, m, fix) => ({ ds: [diag(code, `payload.${path}`, m, fix)] });
export const DECLARED_COMMANDS = {
  /** Закон ставится до старта или в начале новой ветви. Прежняя версия того же закона заменяется — явно. */
  'law.install'(w, q) {
    const ds = checkRule(q?.def);
    if (ds.length) return { ds };
    const { def } = q,
      laws = w.laws ?? [],
      old = laws.find(l => l.def.id === def.id),
      r = ruleOf(def);
    if (!r.law) return no('rule.class', 'def.class', 'Это прибор, а не закон.', 'Поставьте его как прибор.');
    if (old?.def.version === def.version)
      return no(
        'law.same',
        'def.version',
        `Закон «${def.id}» версии ${def.version} уже действует.`,
        'У изменённого закона должна быть новая версия.'
      );
    if (!old && laws.length >= DECLARED_LIMITS.laws)
      return no('law.limit', '', `Законов из файла не больше ${DECLARED_LIMITS.laws}.`);
    if (overBudget([...laws.filter(l => l !== old), { def }], w.entities.length))
      return no(
        'law.budget',
        'def',
        `Для ${w.entities.length} тел законы вместе дороже разрешённого; этот — ${Math.round(r.cost(w.entities.length))} операций на такт.`,
        `Предел — ${EXPR_LIMITS.cost}.`
      );
    const next = { id: def.id, hash: r.hash, since: w.tick, def };
    return {
      w: { ...w, laws: old ? laws.map(l => (l === old ? next : l)) : [...laws, next] },
      kind: 'law.installed',
      who: [],
      facts: {
        law: def.id,
        title: def.title,
        version: def.version,
        was: old?.def.version ?? null,
        nodes: r.nodes,
        hash: r.hash.slice(0, 12),
      },
      touched: 'all',
    };
  },
  'law.remove'(w, q) {
    const l = w.laws?.find(x => x.id === q?.id);
    return l
      ? {
          w: { ...w, laws: w.laws.filter(x => x !== l) },
          kind: 'law.removed',
          who: [],
          facts: { law: l.id, title: l.def.title, version: l.def.version },
          touched: 'all',
        }
      : no('law.missing', 'id', `Закона «${q?.id}» нет.`);
  },
  'gauge.add'(w, q) {
    const ds = checkRule(q?.def);
    if (ds.length) return { ds };
    const { def } = q,
      gauges = w.gauges ?? [],
      r = ruleOf(def);
    if (r.law)
      return no('rule.class', 'def.class', 'Это закон, а не прибор.', 'Закон ставится до старта или в новой ветви.');
    if (gauges.length >= DECLARED_LIMITS.gauges)
      return no('gauge.limit', '', `Приборов из файла не больше ${DECLARED_LIMITS.gauges}.`);
    if (def.over === 'body' ? !w.entities.some(b => b.id === q.body) : q.body !== undefined)
      return no(
        'gauge.body',
        'body',
        def.over === 'body' ? 'Прибору нужно тело.' : 'Этот прибор измеряет все тела сразу.'
      );
    if (overBudget([...gauges, { def }], w.entities.length))
      return no('law.budget', 'def', 'Приборы вместе дороже разрешённого.');
    const n = gauges.reduce((m, g) => Math.max(m, Number(g.id.slice(1))), w.counters.gauge ?? 0) + 1,
      id = 'j' + String(n).padStart(3, '0');
    return {
      w: {
        ...w,
        counters: { ...w.counters, gauge: n },
        gauges: [
          ...gauges,
          {
            id,
            hash: r.hash,
            body: q.body ?? null,
            def,
            next: (w.tick * w.step.num) / w.step.den,
            count: 0,
            queue: [],
            log: [],
            lost: false,
          },
        ],
      },
      kind: 'gauge.added',
      who: q.body ? [q.body] : [],
      facts: { gauge: id, name: def.title, unit: r.unit, error: def.error, delay: def.delay, reads: r.reads },
      touched: [],
    };
  },
  'gauge.remove'(w, q) {
    const g = w.gauges?.find(x => x.id === q?.id);
    return g
      ? {
          w: { ...w, gauges: w.gauges.filter(x => x !== g) },
          kind: 'gauge.removed',
          who: [],
          facts: { gauge: g.id, name: g.def.title, records: g.log.length },
          touched: [],
        }
      : no('gauge.missing', 'id', `Прибора «${q?.id}» нет.`);
  },
};
/** Названия и пояснения причинной силы не имеют: в хеш входит то, что считает такт. */
export const canonLaws = l => l.map(({ hash, since }) => ({ hash, since })),
  canonGauges = g => g.map(({ def, ...x }) => x);

/** Законы и приборы из файла мира. @returns список замечаний; unknown — понадобится другая сборка */
export function checkDeclared(w, path) {
  const out = [],
    list = (x, n) => Array.isArray(x) && x.length <= n,
    bad = k => out.push(diag('world.' + k, `${path}.${k}`, 'Повреждены законы или приборы из файла.')),
    nat = x => Number.isSafeInteger(x) && x >= 0,
    fin = Number.isFinite;
  for (const [k, n] of [
    ['laws', DECLARED_LIMITS.laws],
    ['gauges', DECLARED_LIMITS.gauges],
  ]) {
    if (w[k] === undefined) continue;
    if (!list(w[k], n) || new Set(w[k].map(x => x?.id)).size !== w[k].length) {
      bad(k);
      continue;
    }
    w[k].forEach((x, i) => {
      const ds = checkRule(x?.def, `${path}.${k}[${i}].def`);
      if (ds.length) {
        out.push(...ds);
        return;
      }
      const r = ruleOf(x.def);
      if (r.hash !== x.hash || r.law !== (k === 'laws')) {
        bad(k);
        return;
      }
      const ok =
        k === 'laws'
          ? x.id === x.def.id && nat(x.since) && x.since <= w.tick && Object.keys(x).length === 4
          : /^j\d{3,}$/.test(x.id) &&
            Number(x.id.slice(1)) <= w.counters.gauge &&
            (x.body === null) === (x.def.over !== 'body') &&
            (x.body === null || typeof x.body === 'string') &&
            fin(x.next) &&
            nat(x.count) &&
            typeof x.lost === 'boolean' &&
            Object.keys(x).length === 9 &&
            list(x.queue, DECLARED_LIMITS.queue) &&
            x.queue.every(q => q && fin(q.event) && fin(q.due) && (q.value === null || fin(q.value))) &&
            list(x.log, DECLARED_LIMITS.log) &&
            x.log.every(
              q => q && fin(q.event) && fin(q.received) && fin(q.error) && (q.value === null || fin(q.value))
            );
      if (!ok) bad(k);
    });
  }
  return out;
}

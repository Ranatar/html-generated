// Досье тезисов (§15.4): промежуточный формат между философским тезисом и опытом. Один тезис — несколько формализаций,
// одно правило — несколько толкований. Опыт судит о формализации и её ожидании, а не об истинности тезиса:
// поля для «рейтинга истинности» в формате нет, и файл с таким полем не читается.
import { hashOf, canon } from '../core/canon.js';
import { physicalHash, timeOf } from '../core/world.js';
import { beginWorld } from '../scenarios/begin.js';
import { step } from '../core/step.js';
import { diag, ENGINE_VERSION } from '../laws/params.js';
import { measure, METRICS, valueOf } from '../history/recorder.js';

export const THESIS_FORMAT = 'architect.thesis',
  THESIS_SCHEMA = '1.0';
export const VERDICTS = { fits: 'ожидание сбылось', contradicts: 'контрпример', undecided: 'не решено' };
export const OPERATORS = { '>=': 'не меньше', '<=': 'не больше', '=': 'равно с допуском' };
const LIMITS = { theses: 200, forms: 32, rules: 200, experiments: 1000, text: 8000 };
const text = (x, n = LIMITS.text) => typeof x === 'string' && x.length <= n,
  word = (x, n = 120) => text(x, n) && x.trim().length > 0,
  list = (x, ok, n) => Array.isArray(x) && x.length <= n && x.every(ok),
  texts = x => list(x, q => text(q), 50),
  ID = x => word(x, 80),
  key = x => (typeof x === 'string' ? x : ''),
  nonneg = x => Number.isFinite(x) && x >= 0;
const KEYS = {
  top: ['source', 'theses', 'rules', 'experiments', 'equivalences'],
  source: ['system', 'concept', 'title', 'revision', 'method', 'participants', 'seed'],
  thesis: ['id', 'text', 'kind', 'novelty', 'related', 'interpretation', 'limits', 'forms', 'comments'],
  form: ['id', 'rule', 'title', 'interpretation', 'assumptions', 'expected', 'limits'],
  expected: ['metric', 'body', 'op', 'value', 'tolerance', 'at', 'text'],
  rule: ['id', 'version', 'title', 'note', 'config'],
  experiment: [
    'id',
    'thesis',
    'form',
    'rule',
    'ruleVersion',
    'engine',
    'rules',
    'seed',
    'worldHash',
    'startHash',
    'tick',
    't',
    'observed',
    'expected',
    'verdict',
    'counterexample',
    'note',
    'file',
    'edited',
  ],
  equivalence: ['thesis', 'a', 'b', 'metric', 'body', 'tolerance', 'until', 'same', 'at', 'condition'],
};
/** Пустое досье; source — чья концепция и какая редакция. */
export const makeDossier = (source = {}, theses = []) => ({
  source: { system: 'own', concept: 'свои тезисы', title: 'Свои тезисы', revision: '1', ...source },
  theses: theses.map(t => ({
    id: t.id,
    text: t.text,
    kind: t.kind ?? '',
    novelty: t.novelty ?? '',
    related: t.related ?? [],
    interpretation: t.interpretation ?? '',
    limits: t.limits ?? [],
    forms: t.forms ?? [],
    comments: t.comments ?? [],
  })),
  rules: [],
  experiments: [],
  equivalences: [],
});

/** Новая редакция той же концепции: формализации и опыты остаются при своих тезисах, пропавший тезис с ними не теряется. */
export function renewDossier(d, source, theses) {
  const fresh = makeDossier(source, theses);
  if (!d || d.source.system !== source.system || d.source.concept !== source.concept) return fresh;
  const have = new Set(fresh.theses.map(t => t.id)),
    kept = d.theses
      .filter(t => !have.has(t.id) && (t.forms.length || t.comments.length))
      .map(t => ({ ...t, comments: [...t.comments, `В редакции ${source.revision} этого тезиса нет.`].slice(-50) }));
  return {
    ...d,
    source: fresh.source,
    theses: [
      ...fresh.theses.map(t => {
        const old = d.theses.find(x => x.id === t.id);
        return old
          ? {
              ...t,
              forms: old.forms,
              comments:
                old.text === t.text || !old.forms.length
                  ? old.comments
                  : [
                      ...old.comments,
                      `Формулировка изменилась в редакции ${source.revision}; прежняя: ${old.text}`,
                    ].slice(-50),
            }
          : t;
      }),
      ...kept,
    ],
  };
}

/** Ожидаемое наблюдение: своё у формализации и снятое вместе с опытом — одной и той же формы. */
const soundExpected = e =>
  Object.hasOwn(METRICS, key(e.metric)) &&
  Object.hasOwn(OPERATORS, key(e.op)) &&
  Number.isFinite(e.value) &&
  nonneg(e.tolerance) &&
  nonneg(e.at) &&
  (e.body === null || word(e.body, 40)) &&
  text(e.text) &&
  !(METRICS[e.metric].own && !e.body);
const soundObserved = o =>
  !!o && Object.keys(o).sort().join() === 't,unit,value' && Number.isFinite(o.value) && nonneg(o.t) && text(o.unit, 60);
const soundRules = o =>
  !!o &&
  typeof o === 'object' &&
  !Array.isArray(o) &&
  Object.keys(o).length <= 100 &&
  Object.values(o).every(v => Number.isSafeInteger(v) && v >= 1);
/** Полная проверка: типы, ссылки, описания миров. */
export function checkDossier(d) {
  const ds = [],
    bad = (p, m, fix) => {
      ds.push(diag('thesis.' + p.split(/[.[]/)[0], p, m, fix));
      return false;
    },
    only = (o, k, p) => {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return bad(p, 'Нужен набор полей.');
      const odd = Object.keys(o).find(x => !KEYS[k].includes(x));
      return odd
        ? bad(
            `${p}.${odd}`,
            /truth|score|rating|истин/i.test(odd)
              ? 'Оценки истинности тезиса в досье не бывает: опыт судит только о формализации.'
              : `Поля «${odd}» здесь не бывает.`,
            `Есть: ${KEYS[k].join(', ')}.`
          )
        : true;
    };
  if (!only(d, 'top', '')) return ds;
  const s = d.source;
  if (
    only(s, 'source', 'source') &&
    !(
      word(s.system, 60) &&
      word(s.concept) &&
      text(s.title, 300) &&
      word(s.revision, 60) &&
      (s.participants === undefined ||
        list(
          s.participants,
          p =>
            p &&
            word(p.kind, 40) &&
            text(p.name, 300) &&
            (p.id === undefined || text(p.id, 120)) &&
            Object.keys(p).every(k => ['kind', 'name', 'id'].includes(k)),
          50
        )) &&
      ['method', 'seed'].every(k => s[k] === undefined || text(s[k]))
    )
  )
    bad('source', 'У источника есть система, номер концепции, название и редакция.');
  const rules = new Map(),
    forms = new Map(),
    theses = new Map();
  if (
    !Array.isArray(d.rules) ||
    d.rules.length > LIMITS.rules ||
    !Array.isArray(d.theses) ||
    d.theses.length > LIMITS.theses ||
    !Array.isArray(d.experiments) ||
    d.experiments.length > LIMITS.experiments ||
    !Array.isArray(d.equivalences) ||
    d.equivalences.length > LIMITS.experiments
  )
    return [...ds, diag('thesis.shape', '', 'В досье нужны списки тезисов, правил, опытов и сравнений.')];
  d.rules.forEach((r, i) => {
    const p = `rules[${i}]`;
    if (!only(r, 'rule', p)) return;
    if (!ID(r.id) || rules.has(r.id)) return void bad(`${p}.id`, 'ID правила пуст или повторяется.');
    rules.set(r.id, r);
    if (!Number.isSafeInteger(r.version) || r.version < 1 || !word(r.title, 300) || !text(r.note))
      return void bad(p, 'У правила есть версия, название и пояснение.');
    let made;
    try {
      made = beginWorld(r.config);
    } catch {
      made = { world: null, diagnostics: [diag('config', '', 'Описание мира составлено неверно.')] };
    }
    if (!made.world) ds.push(...made.diagnostics.map(x => ({ ...x, path: `${p}.config.${x.path}` })));
  });
  d.theses.forEach((t, i) => {
    const p = `theses[${i}]`;
    if (!only(t, 'thesis', p)) return;
    if (!ID(t.id) || theses.has(t.id)) return void bad(`${p}.id`, 'Номер тезиса пуст или повторяется.');
    theses.set(t.id, t);
    if (
      !word(t.text, LIMITS.text) ||
      !['kind', 'novelty', 'interpretation'].every(k => text(t[k])) ||
      !texts(t.related) ||
      !texts(t.limits) ||
      !texts(t.comments) ||
      !Array.isArray(t.forms) ||
      t.forms.length > LIMITS.forms
    )
      return void bad(p, 'Тезис — текст, толкование, ограничения, комментарии и формализации.');
    const own = new Set();
    t.forms.forEach((f, j) => {
      const q = `${p}.forms[${j}]`;
      if (!only(f, 'form', q)) return;
      if (!ID(f.id) || own.has(f.id)) return void bad(`${q}.id`, 'ID формализации пуст или повторяется.');
      own.add(f.id);
      forms.set(`${t.id}/${f.id}`, f);
      if (!rules.has(f.rule))
        bad(`${q}.rule`, `Правила «${key(f.rule)}» нет.`, 'Неформализуемое хранится в комментариях к тезису.');
      if (!word(f.title, 300) || !text(f.interpretation) || !texts(f.assumptions) || !texts(f.limits))
        bad(q, 'У формализации есть название, толкование, допущения и ограничения.');
      const e = f.expected;
      if (e === null || !only(e, 'expected', `${q}.expected`)) return;
      if (!soundExpected(e)) bad(`${q}.expected`, 'Ожидание: величина, тело, знак, число, допуск и момент.');
    });
  });
  const link = (x, p) => (theses.has(x.thesis) ? true : bad(p, `Тезиса «${key(x.thesis)}» нет.`)),
    seen = new Set();
  d.experiments.forEach((x, i) => {
    const p = `experiments[${i}]`;
    if (!only(x, 'experiment', p) || !link(x, p)) return;
    if (!ID(x.id) || seen.has(x.id)) bad(`${p}.id`, 'ID опыта пуст или повторяется.');
    seen.add(x.id);
    if (!forms.has(`${x.thesis}/${key(x.form)}`) || !rules.has(x.rule))
      bad(`${p}.form`, 'Опыт ссылается на формализацию и правило, которых нет.');
    if (
      !Object.hasOwn(VERDICTS, key(x.verdict)) ||
      !Number.isSafeInteger(x.ruleVersion) ||
      x.ruleVersion < 1 ||
      !soundRules(x.rules) ||
      ![x.worldHash, x.startHash].every(h => typeof h === 'string' && /^[0-9a-f]{64}$/.test(h)) ||
      !Number.isSafeInteger(x.tick) ||
      x.tick < 0 ||
      !nonneg(x.t) ||
      !(x.observed === null || soundObserved(x.observed)) ||
      !(x.expected === null || (only(x.expected, 'expected', `${p}.expected`) && soundExpected(x.expected))) ||
      !text(x.note) ||
      !text(x.engine, 40) ||
      !text(x.seed, 400) ||
      !(x.file === null || word(x.file, 300)) ||
      typeof x.edited !== 'boolean' ||
      !(x.counterexample === null || text(x.counterexample))
    )
      return void bad(p, 'Запись опыта неполна.');
    // записанный вывод обязан следовать из записанных же ожидания и наблюдения
    if (
      x.verdict !== judge(x.expected, x.observed?.value ?? null) ||
      (x.counterexample !== null) !== (x.verdict === 'contradicts')
    )
      bad(`${p}.verdict`, 'Вывод опыта противоречит записанным ожиданию и наблюдению.');
  });
  d.equivalences.forEach((x, i) => {
    const p = `equivalences[${i}]`;
    if (!only(x, 'equivalence', p) || !link(x, p)) return;
    if (
      ![x.a, x.b].every(f => forms.has(`${x.thesis}/${key(f)}`)) ||
      x.a === x.b ||
      !Object.hasOwn(METRICS, key(x.metric)) ||
      !(x.body === null || word(x.body, 40)) ||
      typeof x.same !== 'boolean' ||
      !nonneg(x.until) ||
      !(Number.isFinite(x.tolerance) && x.tolerance >= 0) ||
      !(x.at === null || nonneg(x.at)) ||
      !text(x.condition) ||
      (x.same && x.at !== null)
    )
      bad(p, 'Сравнение формализаций неполно.');
  });
  return ds;
}

const plainOf = x => JSON.parse(JSON.stringify(x));
export const dossierFile = (d, now = new Date().toISOString()) => {
  const b = plainOf({ format: THESIS_FORMAT, schemaVersion: THESIS_SCHEMA, engineVersion: ENGINE_VERSION, dossier: d });
  return { ...b, contentHash: hashOf(b), createdAt: now };
};
export function readDossier(data) {
  const no = (code, m, fix) => ({ dossier: null, diagnostics: [diag(code, '', m, fix)] });
  if (data?.format !== THESIS_FORMAT) return no('file.format', 'Это не досье тезисов.');
  if (data.schemaVersion !== THESIS_SCHEMA)
    return no(
      'file.version',
      `Версия досье ${data.schemaVersion}; эта сборка читает ${THESIS_SCHEMA}.`,
      'Откройте файл в более новой сборке.'
    );
  const { contentHash, createdAt, ...body } = data;
  let same = false;
  try {
    same = hashOf(body) === contentHash;
  } catch {
    /* недопустимые числа */
  }
  if (!same) return no('file.hash', 'Контрольная сумма не сходится: файл изменён или повреждён.');
  void createdAt; // дата в сумму не входит
  const ds = checkDossier(data.dossier);
  return ds.length ? { dossier: null, diagnostics: ds } : { dossier: data.dossier, diagnostics: [] };
}

const thesis = (d, id) => d.theses.find(t => t.id === id),
  nextId = (k, have) => {
    let n = have.length + 1;
    while (have.some(x => x.id === k + n)) n++;
    return k + n;
  };
const put = (d, id, f) => ({ ...d, theses: d.theses.map(t => (t.id === id ? f(t) : t)) });
/** Правки досье: каждая возвращает {dossier} либо {ds}. */
export const EDITS = {
  'thesis.add': (d, q) => ({
    dossier: { ...d, theses: [...d.theses, makeDossier({}, [{ ...q, id: q.id || nextId('Т-', d.theses) }]).theses[0]] },
  }),
  'thesis.comment': (d, q) => ({ dossier: put(d, q.thesis, t => ({ ...t, comments: [...t.comments, q.text] })) }),
  'rule.add': (d, q) => ({
    dossier: {
      ...d,
      rules: [
        ...d.rules,
        {
          id: q.id || nextId('r', d.rules),
          version: q.version ?? 1,
          title: q.title,
          note: q.note ?? '',
          config: q.config,
        },
      ],
    },
  }),
  'form.add': (d, q) => {
    const t = thesis(d, q.thesis);
    return {
      dossier: put(d, q.thesis, () => ({
        ...t,
        forms: [
          ...t.forms,
          {
            id: q.id || nextId('f', t.forms),
            rule: q.rule,
            title: q.title,
            interpretation: q.interpretation ?? '',
            assumptions: q.assumptions ?? [],
            limits: q.limits ?? [],
            expected: q.expected ? { body: null, tolerance: 0, text: '', ...q.expected } : null,
          },
        ],
      })),
    };
  },
  'form.remove': (d, q) => ({
    dossier: {
      ...put(d, q.thesis, t => ({ ...t, forms: t.forms.filter(f => f.id !== q.form) })),
      experiments: d.experiments.filter(x => x.thesis !== q.thesis || x.form !== q.form),
      equivalences: d.equivalences.filter(x => x.thesis !== q.thesis || (x.a !== q.form && x.b !== q.form)),
    },
  }),
  'experiment.note': (d, q) => ({
    dossier: { ...d, experiments: d.experiments.map(x => (x.id === q.id ? { ...x, note: q.text } : x)) },
  }),
};
/** Что правка обязана назвать: ссылка на несуществующее — отказ, а не тихое «ничего не изменилось». */
const NEEDS = {
  'thesis.comment': ['thesis'],
  'form.add': ['thesis'],
  'form.remove': ['thesis', 'form'],
  'experiment.note': ['id'],
};
/** Правка вместе с проверкой результата: негодное досье не создаётся. */
export function editDossier(d, kind, q) {
  const no = (code, path, m) => ({ ds: [diag(code, path, m)] });
  if (typeof kind !== 'string' || !Object.hasOwn(EDITS, kind)) return no('thesis.edit', 'kind', 'Такой правки нет.');
  if (!q || typeof q !== 'object' || Array.isArray(q)) return no('thesis.broken', '', 'Правка составлена неверно.');
  for (const k of ['id', 'thesis', 'form', 'rule'])
    if (q[k] !== undefined && typeof q[k] !== 'string') return no('thesis.broken', k, 'Ссылка — это строка.');
  const need = NEEDS[kind] ?? [],
    t = need.includes('thesis') ? thesis(d, q.thesis) : null;
  if (need.includes('thesis') && !t) return no('thesis.missing', 'thesis', `Тезиса «${q.thesis ?? ''}» нет.`);
  if (need.includes('form') && !t.forms.some(f => f.id === q.form))
    return no('thesis.form', 'form', 'Такой формализации нет.');
  if (need.includes('id') && !d.experiments.some(x => x.id === q.id))
    return no('thesis.experiment', 'id', 'Такого опыта в досье нет.');
  let r;
  try {
    r = plainOf(EDITS[kind](d, q).dossier);
    canon(r);
  } catch {
    return no('thesis.broken', '', 'Правка составлена неверно.');
  }
  const ds = checkDossier(r);
  return ds.length ? { ds } : { dossier: r };
}

export const judge = (e, x) =>
  e === null || x === null || !Number.isFinite(x)
    ? 'undecided'
    : (
          e.op === '>='
            ? x >= e.value - e.tolerance
            : e.op === '<='
              ? x <= e.value + e.tolerance
              : Math.abs(x - e.value) <= e.tolerance
        )
      ? 'fits'
      : 'contradicts';
const say = (x, unit) => `${String(Number(x.toPrecision(6))).replace('.', ',')}${unit ? ' ' + unit : ''}`;
const formOf = (d, t, f) => thesis(d, t)?.forms.find(x => x.id === f) ?? null;
/** Мир, с которого начинается опыт над формализацией. */
export function worldOf(d, t, f) {
  const form = formOf(d, t, f),
    rule = form && d.rules.find(r => r.id === form.rule);
  return rule
    ? { form, rule, ...beginWorld(rule.config) }
    : { world: null, diagnostics: [diag('thesis.form', 'form', 'Такой формализации нет.')] };
}

/**
 * Записать опыт. root и head — начало и нынешний такт сыгранной ветви; at — мир в объявленный момент ожидания.
 * Если начало не совпало с правилом или игрок вмешивался, это отмечается: опыт не о чистой формализации.
 */
export function recordExperiment(d, { thesis: t, form: f, root, head, at, edits = 0, note = '', file = null }) {
  const { form, rule, world, diagnostics } = worldOf(d, t, f);
  if (!world) return { ds: diagnostics };
  const e = form.expected,
    sample = at ? measure(at) : null,
    x = e && sample ? valueOf(sample, e.metric, e.body) : null,
    start = physicalHash(world),
    same = start === physicalHash({ ...root, branchId: world.branchId });
  if (!same)
    return {
      ds: [
        diag(
          'thesis.world',
          '',
          'Этот мир начинался не с правила выбранной формализации.',
          'Откройте мир из досье и запишите опыт оттуда.'
        ),
      ],
    };
  const verdict = judge(e, x),
    M = e && METRICS[e.metric],
    one = {
      id: nextId('e', d.experiments),
      thesis: t,
      form: f,
      rule: rule.id,
      ruleVersion: rule.version,
      engine: ENGINE_VERSION,
      rules: world.rules,
      seed: world.seed,
      startHash: start,
      worldHash: physicalHash(at ?? head),
      tick: (at ?? head).tick,
      t: timeOf(at ?? head),
      observed: x === null || !Number.isFinite(x) ? null : { value: x, unit: M.unit, t: timeOf(at) },
      expected: e,
      verdict,
      counterexample:
        verdict === 'contradicts'
          ? `${M.label}: ${say(x, M.unit)} при t = ${say(timeOf(at))}, а ожидалось ${OPERATORS[e.op]} ${say(e.value)}`
          : null,
      note: note || (edits ? `Правок по ходу опыта: ${edits}.` : ''),
      file,
      edited: edits > 0,
    };
  return { dossier: plainOf({ ...d, experiments: [...d.experiments, one] }), experiment: one };
}
/** Прогнать опыт целиком без экрана: от описания до объявленного момента. Длинный опыт — отказ. */
export function runExperiment(d, t, f, maxCost = 4e6) {
  const { form, world, diagnostics } = worldOf(d, t, f);
  if (!world) return { ds: diagnostics };
  if (!form.expected)
    return {
      ds: [
        diag(
          'thesis.expected',
          'form',
          'У формализации нет проверяемого ожидания.',
          'Откройте мир и запишите наблюдение сами.'
        ),
      ],
    };
  const ticks = Math.round((form.expected.at * world.step.den) / world.step.num),
    n = world.entities.length + 5;
  if (ticks * n * n > maxCost)
    return {
      ds: [
        diag(
          'thesis.long',
          'form',
          'Опыт слишком долгий для прогона без экрана.',
          'Откройте мир, доведите его до нужного момента и запишите результат.'
        ),
      ],
    };
  let w = world;
  for (let i = 0; i < ticks; i++) {
    const r = step(w);
    w = r.world;
    if (!r.ok) break;
  }
  return recordExperiment(d, {
    thesis: t,
    form: f,
    root: world,
    head: w,
    at: w.tick === ticks ? w : null,
    note: w.halted ? `Мир остановился: ${w.halted.message}` : '',
  });
}
/** Дают ли две формализации одного тезиса одно и то же: с каким допуском и до какого момента. */
export function equivalence(d, { thesis: t, a, b, metric, body = null, tolerance = 0, until }) {
  const [A, B] = [worldOf(d, t, a), worldOf(d, t, b)];
  if (!A.world || !B.world || a === b)
    return { ds: [diag('thesis.form', 'form', 'Сравнивают две разные формализации одного тезиса.')] };
  if (!Object.hasOwn(METRICS, String(metric)) || !(tolerance >= 0) || !(until > 0))
    return { ds: [diag('thesis.compare', 'metric', 'Нужны величина, допуск и срок.')] };
  const H = w => w.step.num / w.step.den,
    N = Math.max(A.world.entities.length, B.world.entities.length) + 5;
  if ((until / Math.min(H(A.world), H(B.world))) * N * N > 4e6)
    return { ds: [diag('thesis.long', 'until', 'Такой срок слишком велик для сравнения без экрана.')] };
  let [u, v] = [A.world, B.world],
    at = null,
    seen = 0,
    last = 0;
  // сверка на каждом такте более редкого из двух миров: между точками расхождение не спрячется
  const pace = Math.max(H(A.world), H(B.world)),
    grid = Math.ceil(until / pace - 1e-9);
  for (let i = 0; i <= grid && at === null; i++) {
    const goal = Math.min(until, i * pace);
    while (timeOf(u) < goal - 1e-9 && !u.halted) u = step(u).world;
    while (timeOf(v) < goal - 1e-9 && !v.halted) v = step(v).world;
    const x = valueOf(measure(u), metric, body),
      y = valueOf(measure(v), metric, body);
    if (x === null && y === null) {
      if (u.halted || v.halted) break;
      last = goal;
      continue;
    }
    seen++;
    if (x === null || y === null || Math.abs(x - y) > tolerance) at = goal;
    else last = goal;
    if (u.halted || v.halted) break;
  }
  if (!seen) return { ds: [diag('thesis.metric', 'metric', 'Ни один из двух миров этой величины не имеет.')] };
  const same = at === null && last >= until - 1e-9,
    M = METRICS[metric],
    one = {
      thesis: t,
      a,
      b,
      metric,
      body,
      tolerance,
      until: same ? until : (at ?? last),
      same,
      at,
      condition: same
        ? `До t = ${say(until)} «${M.label}» совпадает с допуском ${say(tolerance, M.unit)}` +
          '. Вне этого срока и для других величин ничего не утверждается.'
        : at === null
          ? `Сравнение оборвалось при t = ${say(last)}: один из миров остановился.`
          : `Расхождение больше допуска ${say(tolerance, M.unit)} с момента t = ${say(at)}.`,
    };
  return {
    dossier: plainOf({
      ...d,
      equivalences: [
        ...d.equivalences.filter(
          x =>
            !(
              x.thesis === t &&
              x.a === a &&
              x.b === b &&
              x.metric === metric &&
              x.body === body &&
              x.tolerance === tolerance
            )
        ),
        one,
      ],
    }),
    equivalence: one,
  };
}

/** Отчёт словами: что проверено, при какой формализации, и что из этого не следует. */
export function dossierText(d) {
  const out = [
    `# ${d.source.title || d.source.concept}`,
    '',
    `Источник: ${d.source.system}, ${d.source.concept}, редакция ${d.source.revision}.`,
    'Опыты проверяют формализации и их ожидания. Об истинности самих тезисов они не судят.',
    '',
  ];
  for (const t of d.theses) {
    const mine = d.experiments.filter(x => x.thesis === t.id),
      eq = d.equivalences.filter(x => x.thesis === t.id);
    if (!t.forms.length && !t.comments.length) continue;
    out.push(`## ${t.id}. ${t.text}`, '');
    if (t.interpretation) out.push(`Толкование автора: ${t.interpretation}`, '');
    if (t.limits.length) out.push(`Ограничения тезиса: ${t.limits.join('; ')}.`, '');
    for (const c of t.comments) out.push(`Не формализовано: ${c}`, '');
    for (const f of t.forms) {
      const r = d.rules.find(x => x.id === f.rule);
      out.push(`### ${f.title}`, '', `Правило: ${r.title}, версия ${r.version}.`);
      if (f.interpretation) out.push(`Толкование: ${f.interpretation}`);
      if (f.assumptions.length) out.push(`Допущения: ${f.assumptions.join('; ')}.`);
      if (f.limits.length) out.push(`Ограничения: ${f.limits.join('; ')}.`);
      if (f.expected)
        out.push(
          `Ожидание: ${METRICS[f.expected.metric].label} ${OPERATORS[f.expected.op]} ${say(f.expected.value, METRICS[f.expected.metric].unit)} при t = ${say(f.expected.at)}.${f.expected.text ? ' ' + f.expected.text : ''}`
        );
      for (const x of mine.filter(z => z.form === f.id))
        out.push(
          `- Опыт ${x.id}: ${VERDICTS[x.verdict]}${x.observed ? `, наблюдалось ${say(x.observed.value, x.observed.unit)}` : ''}.${x.edited ? ' По ходу опыта были правки.' : ''}${x.counterexample ? ` ${x.counterexample}.` : ''}${x.note ? ` ${x.note}` : ''} Мир ${x.worldHash.slice(0, 12)}, зерно ${x.seed}, расчёт ${x.engine}.`
        );
      out.push('');
    }
    for (const x of eq) out.push(`Сравнение ${x.a} и ${x.b}: ${x.condition}`, '');
  }
  return out.join('\n').trim() + '\n';
}

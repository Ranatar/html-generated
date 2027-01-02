// «Двойники» (§10): опыт над двумя конечными мирами. Исследователь видит только показания прибора; всё остальное
// открывается после вывода. Проекция собирается здесь, и наружу уходит только она: скрытого в ней нет ни в каком виде.
import { compile } from './rules.js';
import { compareWorlds } from './automata.js';
import { ONTOLOGIES, PASSPORT, worldDef, WORLD_KEYS } from './ontologies.js';
import { uniform2 } from '../core/philox.js';
import { hashOf } from '../core/canon.js';
import { diag, ENGINE_VERSION } from '../laws/params.js';

export const LAB_LIMITS = { runs: 64, length: 200, pairs: 200000 };
export const CLAIMS = {
  distinguished: 'Различены',
  same: 'Не различены в проведённых опытах',
  equivalent: 'Эквивалентны для этого протокола',
  unknown: 'Недостаточно данных',
};
const ALIAS = ['Мир 1', 'Мир 2'];
const common = (A, B) => A.open.filter(id => B.open.includes(id));
/** Опыты, которые имеет смысл предлагать вслепую: у обоих миров одинаковые действия и прибор. */
export const BLIND = [
  ['materialism.plain', 'dualism.epiphenomenal'],
  ['materialism.plain', 'dualism.interactive'],
  ['materialism.plain', 'dualism.parallel'],
  ['dualism.epiphenomenal', 'dualism.interactive'],
  ['dualism.epiphenomenal', 'dualism.parallel'],
  ['information.chain', 'information.hub'],
  ['information.hub', 'information.budget'],
  ['information.chain', 'information.chain'],
];

/** @param q {{a, b — ключ пресета или описание мира, role: 'explorer'|'author', blind?, seed}} */
export function createLab(q) {
  if (!q || typeof q !== 'object')
    return {
      lab: null,
      diagnostics: [diag('lab.config', '', 'Не указано, какие миры сравнивать.', 'Передайте a и b или blind: true.')],
    };
  const seed = String(q.seed ?? '0');
  let pair = [q.a, q.b];
  if (q.blind)
    pair =
      BLIND[Math.floor(uniform2({ seed, system: 'lab', lineage: 'pair', kind: 'choice', tick: 0 })[0] * BLIND.length)];
  // порядок перемешивается, чтобы номер мира ничего не подсказывал
  if (q.blind && uniform2({ seed, system: 'lab', lineage: 'order', kind: 'choice', tick: 0 })[0] < 0.5)
    pair = [pair[1], pair[0]];
  const defs = pair.map(x => (typeof x === 'string' ? worldDef(x) : x));
  if (defs.some(d => !d))
    return {
      lab: null,
      diagnostics: [diag('lab.world', defs[0] ? 'b' : 'a', 'Неизвестный мир.', `Есть: ${WORLD_KEYS.join(', ')}.`)],
    };
  return build({
    seed,
    role: q.blind ? 'explorer' : q.role === 'author' ? 'author' : 'explorer',
    blind: !!q.blind,
    defs,
    runs: [[]],
    claim: null,
    disclosed: false,
    probe: false,
    sensor: false,
    log: [],
  });
}
function build(data) {
  const made = data.defs.map((d, i) => compile(d, ['a', 'b'][i])),
    ds = made.flatMap(m => m.diagnostics);
  if (made.some(m => !m.world)) return { lab: null, diagnostics: ds };
  const [A, B] = made.map(m => m.world);
  if (JSON.stringify(A.actions) !== JSON.stringify(B.actions))
    ds.push(
      diag(
        'lab.actions',
        'b.actions',
        'У миров разные действия: общего протокола нет.',
        'Сравнивайте миры с одинаковым набором действий.'
      )
    );
  if (!common(A, B).length)
    ds.push(
      diag(
        'lab.open',
        'b.vars',
        'У миров нет общей наблюдаемой величины.',
        'Откройте в обоих переменную с одним именем.'
      )
    );
  for (const id of common(A, B)) {
    const size = d => d.vars.find(v => v.id === id).size;
    if (size(data.defs[0]) !== size(data.defs[1]))
      ds.push(diag('lab.scale', 'b.vars', `У «${id}» разные шкалы.`, 'Приведите их к одной.'));
  }
  return ds.some(d => d.severity === 'error')
    ? { lab: null, diagnostics: ds }
    : { lab: { ...data, worlds: [A, B] }, diagnostics: ds };
}

const states = (w, run) => run.reduce((out, k) => [...out, w.next(out[out.length - 1], k)], [w.init]);
const shown = (lab, s) => Object.fromEntries(common(...lab.worlds).map(id => [id, s[id]]));
const sameSeen = (a, b) => Object.keys(a).every(k => a[k] === b[k]);
/** Первое расхождение показаний в прогоне; null — его нет. */
const splitAt = (lab, run) => {
  const [a, b] = lab.worlds.map(w => states(w, run));
  const k = a.findIndex((s, i) => !sameSeen(shown(lab, s), shown(lab, b[i])));
  return k < 0 ? null : k;
};
const fail = (lab, code, m, fix) => ({ lab, diagnostics: [diag(code, 'lab', m, fix)] }),
  ok = lab => ({ lab, diagnostics: [] });

export const ACTIONS = {
  act(lab, { action }) {
    const run = lab.runs[lab.runs.length - 1];
    if (lab.claim) return fail(lab, 'lab.closed', 'Вывод сделан, опыт закрыт.', 'Начните новый опыт.');
    if (!Number.isInteger(action) || action < 0 || action >= lab.worlds[0].actions.length)
      return fail(lab, 'lab.action', 'Такого действия нет.');
    if (run.length >= LAB_LIMITS.length)
      return fail(lab, 'lab.length', `В прогоне не больше ${LAB_LIMITS.length} действий.`, 'Начните прогон сначала.');
    return ok({ ...lab, runs: [...lab.runs.slice(0, -1), [...run, action]] });
  },
  /** Новый прогон с того же начала: прежние остаются в протоколе. */
  restart(lab) {
    if (lab.claim) return fail(lab, 'lab.closed', 'Вывод сделан, опыт закрыт.', 'Начните новый опыт.');
    if (!lab.runs[lab.runs.length - 1].length) return ok(lab);
    return lab.runs.length >= LAB_LIMITS.runs
      ? fail(lab, 'lab.runs', `Прогонов не больше ${LAB_LIMITS.runs}.`)
      : ok({ ...lab, runs: [...lab.runs, []] });
  },
  /** Вывод исследователя. Проверяется протоколом и, если заявлена эквивалентность, полным обходом пар состояний. */
  claim(lab, { claim }) {
    if (!Object.hasOwn(CLAIMS, String(claim))) return fail(lab, 'lab.claim', 'Такого вывода нет.');
    if (lab.claim) return fail(lab, 'lab.closed', 'Вывод уже сделан.');
    const found = lab.runs
      .map((r, i) => [i, splitAt(lab, r)])
      .filter(x => x[1] !== null)
      .sort((a, b) => a[1] - b[1])[0];
    if (claim === 'distinguished' && !found)
      return fail(
        lab,
        'lab.noproof',
        'Расхождения в протоколе нет: показать нечего.',
        'Найдите действие, после которого показания разойдутся, или выберите более слабый вывод.'
      );
    const full = compareWorlds(...lab.worlds, {
      actions: lab.worlds[0].actions.map((_, i) => i),
      instrument: s => JSON.stringify(shown(lab, s)),
      maxPairs: LAB_LIMITS.pairs,
    });
    const truth =
      full.verdict === 'equivalent' ? 'equivalent' : full.verdict === 'distinguished' ? 'distinguished' : 'undecided';
    const right =
      claim === 'distinguished' ||
      (claim === 'equivalent'
        ? truth === 'equivalent'
        : claim === 'same'
          ? !found && lab.runs.some(r => r.length)
          : truth === 'undecided' || lab.runs.every(r => !r.length));
    return ok({
      ...lab,
      disclosed: true,
      claim: {
        claim,
        right,
        truth,
        pairs: full.pairs,
        shortest: full.actions ?? null,
        found: found ? { run: found[0], step: found[1] } : null,
        horizon: Math.max(0, ...lab.runs.map(r => r.length)),
        runs: lab.runs.filter(r => r.length).length,
      },
    });
  },
  /** Раскрыть миры без вывода: опыт помечается как раскрытый. */
  disclose: lab => ok({ ...lab, disclosed: true, log: [...lab.log, 'Миры раскрыты до вывода.'] }),
  /** Второй прибор читает скрытые переменные. Это расширение протокола, доступное только автору. */
  probe(lab) {
    if (lab.role !== 'author' && !lab.disclosed)
      return fail(
        lab,
        'lab.role',
        'Прибор, который читает скрытое, есть только у автора мира.',
        'Внутри мира такой датчик означал бы новый закон: его можно добавить отдельной ветвью.'
      );
    return ok({
      ...lab,
      probe: !lab.probe,
      log: lab.probe ? lab.log : [...lab.log, 'Протокол расширен: авторский прибор читает скрытые переменные.'],
    });
  },
  /** Физический датчик скрытой переменной: это уже другой мир — с другой причинной структурой. */
  sensor(lab) {
    if (lab.role !== 'author' && !lab.disclosed)
      return fail(
        lab,
        'lab.role',
        'Чтобы поставить датчик, нужно знать, что им читать.',
        'Сначала сделайте вывод или раскройте миры.'
      );
    if (lab.sensor) return fail(lab, 'lab.sensor', 'Датчик уже стоит.');
    const hidden = [...new Set(lab.defs.flatMap(d => d.vars.filter(v => !v.open).map(v => v.id)))][0];
    if (!hidden) return fail(lab, 'lab.nothing', 'В этих мирах нет скрытых переменных.');
    const size = lab.defs.flatMap(d => d.vars).find(v => v.id === hidden).size;
    const defs = lab.defs.map(d => {
      const has = d.vars.some(v => v.id === hidden);
      return {
        ...d,
        key: undefined,
        label: `${d.label} с датчиком`,
        vars: [...d.vars, { id: 'sensor', label: 'показание датчика', size, init: 0, open: true }],
        rules: [...d.rules, `sensor' = ${has ? hidden : 0}`],
      };
    });
    return build({
      ...lab,
      defs,
      runs: [[]],
      claim: null,
      disclosed: true,
      sensor: true,
      log: [...lab.log, `Новая ветвь: закон изменён, материальный датчик читает «${hidden}».`],
    });
  },
};

/** Что видит игрок. До раскрытия — только прибор, действия и протокол; одинаковые показания дают одинаковую проекцию. */
export function projectLab(lab) {
  const open = common(...lab.worlds),
    meta = id => {
      const v = lab.defs[0].vars.find(x => x.id === id);
      return { id, label: lab.blind && !lab.disclosed ? 'показание прибора' : (v.label ?? id), size: v.size };
    };
  const see = lab.disclosed || lab.role === 'author';
  const runs = lab.runs.map(run => {
    const [a, b] = lab.worlds.map(w => states(w, run));
    return {
      split: splitAt(lab, run),
      rows: a.map((s, i) => ({
        k: i,
        action: i ? run[i - 1] : null,
        seen: [shown(lab, s), shown(lab, b[i])],
        ...(see && lab.probe
          ? { hidden: [s, b[i]].map(x => Object.fromEntries(Object.entries(x).filter(([id]) => !open.includes(id)))) }
          : {}),
      })),
    };
  });
  return {
    role: lab.role,
    blind: lab.blind,
    alias: ALIAS,
    actions: lab.worlds[0].actions,
    open: open.map(meta),
    runs,
    claim: lab.claim,
    disclosed: lab.disclosed,
    probe: lab.probe,
    sensor: lab.sensor,
    log: lab.log,
    worlds: see
      ? lab.defs.map(d => ({
          label: d.label,
          text: d.text ?? '',
          ontology: d.ontology ? (ONTOLOGIES[d.ontology]?.label ?? null) : null,
          passport:
            d.ontology && Object.hasOwn(ONTOLOGIES, d.ontology)
              ? Object.entries(ONTOLOGIES[d.ontology].passport).map(([k, v]) => [PASSPORT[k], v])
              : [],
          vars: d.vars,
          rules: d.rules,
        }))
      : null,
  };
}

const LAB = 'architect.lab',
  SCHEMA = '1.0';
const seal = b => ({ ...b, contentHash: hashOf(b) });
/** Полный файл опыта — после раскрытия; до него выгружается только протокол. */
export function labFile(lab, now) {
  if (!lab.disclosed && lab.role !== 'author') {
    const p = projectLab(lab);
    return {
      ...seal({
        format: LAB + '.protocol',
        schemaVersion: SCHEMA,
        engineVersion: ENGINE_VERSION,
        actions: p.actions,
        open: p.open,
        runs: p.runs,
        log: p.log,
      }),
      createdAt: now,
    };
  }
  const { worlds, ...rest } = lab;
  return {
    ...seal(
      JSON.parse(JSON.stringify({ format: LAB, schemaVersion: SCHEMA, engineVersion: ENGINE_VERSION, lab: rest }))
    ),
    createdAt: now,
  };
}
export const isLabFile = d => d?.format === LAB || d?.format === LAB + '.protocol';
export function readLab(d) {
  const no = (code, m) => ({ lab: null, diagnostics: [diag(code, '', m)] });
  if (!d || typeof d !== 'object') return no('file.shape', 'Это не файл опыта.');
  if (d.format !== LAB) return no('lab.protocol', 'Это протокол показаний без миров: продолжить опыт по нему нельзя.');
  if (d.schemaVersion !== SCHEMA)
    return no('file.version', `Версия файла ${d.schemaVersion}; эта сборка читает ${SCHEMA}.`);
  const { contentHash, createdAt, ...body } = d;
  let same = false;
  try {
    same = hashOf(body) === contentHash;
  } catch {
    /* недопустимые числа */
  }
  if (!same) return no('file.hash', 'Контрольная сумма не сходится: файл изменён или повреждён.');
  const q = d.lab,
    flags = ['blind', 'disclosed', 'probe', 'sensor'];
  if (
    !q ||
    !Array.isArray(q.defs) ||
    q.defs.length !== 2 ||
    !['explorer', 'author'].includes(q.role) ||
    !flags.every(k => typeof q[k] === 'boolean') ||
    !Array.isArray(q.log) ||
    !q.log.every(x => typeof x === 'string') ||
    !Array.isArray(q.runs) ||
    !q.runs.length ||
    q.runs.length > LAB_LIMITS.runs ||
    !q.runs.every(r => Array.isArray(r) && r.length <= LAB_LIMITS.length)
  )
    return no('lab.shape', 'Повреждён опыт.');
  const r = build({ ...q, seed: String(q.seed), claim: null });
  if (!r.lab) return r;
  if (!q.runs.every(run => run.every(k => Number.isInteger(k) && k >= 0 && k < r.lab.worlds[0].actions.length)))
    return no('lab.runs', 'В протоколе есть неизвестное действие.');
  // вывод не берётся на веру: он проверяется заново
  if (!q.claim) return r;
  const again = ACTIONS.claim(r.lab, { claim: q.claim.claim });
  return again.diagnostics.length
    ? no('lab.claim', 'Вывод в файле не подтверждается протоколом.')
    : { lab: again.lab, diagnostics: r.diagnostics };
}

// Мир — неизменяемый объект без методов. Любая операция возвращает новый мир, поэтому снимок — это сама ссылка,
// а откат шага — просто отказ от результата. Класть в мир можно только то, что переживёт JSON.
import { lawsOf } from '../laws/modules.js';
import { PROFILES, checkParam, defaultsOf, diag, ENGINE_VERSION } from '../laws/params.js';
import { KIND_INFO, COMPONENTS, buildParts, derive, checkParts, starOutside, RANGE_TEXT } from '../laws/components.js';
import { add, isVec3, vec, sub, norm } from './vec.js';
import { bodyId, cmpId } from './ids.js';
import { hashOf } from './canon.js';
import { invariants } from '../systems/gravity.js';
import { LIFE_RULES, CELLS, makeHabitat, settleLine, checkTraits } from '../systems/life.js';
import { MIND_COMMANDS, settledMinds } from '../systems/minds.js';
import { shapeOf } from '../systems/shapes.js';
import { SOCIETY_COMMANDS } from '../systems/society-commands.js';
import { canonGauges, canonLaws, DECLARED_COMMANDS } from '../systems/declared.js';
import { canonExotic, EXOTIC_COMMANDS } from '../systems/exotic.js';
import { canonNested, nestCommands } from '../systems/nested-commands.js';
import { checkRules, DEMIURGE_BUDGET, ROLES } from '../roles/roles.js';
import { makeStudy } from '../roles/study.js';
import { active, stringEnergy } from '../systems/strings.js';
import { canonStructures, cargo, STRUCTURE_COMMANDS } from '../systems/structures.js';
import { makeCosmos, canonCosmos, COSMIC } from './cosmos.js';
import { EVENT, makeNet, canonNet } from '../paradigms/index.js';

export const LIMITS = { bodies: 4096, coord: 1e12, mass: 1e12, speed: 1e9, name: 120 };
export const KINDS = Object.fromEntries(Object.entries(KIND_INFO).map(([k, v]) => [k, v.label]));
/** Версии правил. Изменилась формула — растёт номер, и старые файлы честно перестают считаться «теми же». */
export const RULES = {
  'gravity.parts': 1,
  'gravity.tree': 1,
  'integrator.verlet-substeps': 1,
  'contact.merge': 2,
  'contact.eject': 1,
  'kicks.philox': 1,
  'star.table': 1,
  'cloud.form': 1,
  'quasar.accretion': 1,
  'galaxy.encounter': 1,
  'climate.hemispheres': 1,
  'signal.front': 1,
};

const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;

/** Проверка полей тела; bodies — с кем не должно быть наложения. created — новое тело или правка, а не чтение из файла. */
export function checkBody(b, bodies, params, path, created = true) {
  const out = [];
  if (!num(b.m, 0, LIMITS.mass))
    out.push(diag('body.mass', `${path}.m`, 'Масса должна быть неотрицательным числом.', `От 0 до ${LIMITS.mass}.`));
  else if (b.m === 0 && !b.tracer)
    out.push(
      diag(
        'body.massless',
        `${path}.m`,
        'Нулевая масса разрешена только трассеру.',
        'Задайте массу больше нуля или отметьте тело как трассер.'
      )
    );
  else if (b.m > 0 && b.tracer) out.push(diag('body.tracer', `${path}.m`, 'У трассера масса всегда ноль.'));
  if (!num(b.r, 0, LIMITS.coord))
    out.push(diag('body.radius', `${path}.r`, 'Радиус должен быть неотрицательным числом.'));
  for (const [f, lim, label] of [
    ['x', LIMITS.coord, 'Положение'],
    ['v', LIMITS.speed, 'Скорость'],
  ]) {
    if (!isVec3(b[f]) || b[f].some(c => Math.abs(c) > lim))
      out.push(
        diag('body.vector', `${path}.${f}`, `${label}: нужны три конечных числа.`, `Каждое по модулю не больше ${lim}.`)
      );
  }
  if (!Object.hasOwn(KINDS, b.kind))
    out.push(
      diag(
        'body.kind',
        `${path}.kind`,
        `Неизвестный вид тела «${b.kind}».`,
        `Допустимо: ${Object.keys(KINDS).join(', ')}.`
      )
    );
  if (typeof b.name !== 'string' || b.name.length > LIMITS.name)
    out.push(diag('body.name', `${path}.name`, `Имя — строка до ${LIMITS.name} знаков.`));
  if (out.length) return out;
  if (b.tracer && !['body', 'planet', 'moon'].includes(b.kind))
    out.push(diag('body.tracerKind', `${path}.kind`, `«${KINDS[b.kind]}» не может быть трассером.`, 'Задайте массу.'));
  out.push(...checkParts(b, params, path));
  if (created && starOutside(b, params))
    out.push(
      diag(
        'star.range',
        `${path}.m`,
        `Модель звёзд описывает массы ${RANGE_TEXT}.`,
        'Измените массу или выключите эволюцию звёзд.'
      )
    );
  const wide = KIND_INFO[b.kind].extended;
  for (const o of bodies) {
    if (o.id === b.id || (o.m === 0 && b.m === 0) || wide || KIND_INFO[o.kind]?.extended) continue;
    const d = norm(sub(o.x, b.x));
    if (d === 0 && params.epsilon === 0)
      out.push(diag('body.coincident', `${path}.x`, `Центр совпадает с центром тела «${o.name}».`, 'Сдвиньте тело.'));
    else if ((d > 0 && d <= o.r + b.r) || (d === 0 && o.r + b.r > 0))
      out.push(
        diag('body.overlap', `${path}.x`, `Тело накладывается на «${o.name}».`, 'Сдвиньте тело или уменьшите радиус.')
      );
  }
  return out;
}

const zero = v => (v === 0 ? 0 : v); // −0 в мир не попадает

/** Тело из описания: общие поля, компоненты вида и производные величины. */
export function makeBody(src, id, params = {}) {
  const kind = src.kind ?? 'body';
  const b = {
    id,
    line: src.line ?? id,
    kind,
    name: src.name ?? id,
    m: zero(src.m ?? 0),
    r: zero(src.r ?? (kind === 'blackhole' || kind === 'quasar' ? (params.horizon ?? 0) * (src.m ?? 0) : 0)),
    x: isVec3(src.x) ? vec(...src.x) : src.x,
    v: isVec3(src.v ?? [0, 0, 0]) ? vec(...(src.v ?? [0, 0, 0])) : src.v,
    spin: vec(0, 0, 0),
    heat: 0,
    parents: [],
    tracer: src.tracer ?? false,
  };
  if (!Object.hasOwn(KIND_INFO, String(kind))) return b;
  // чужие компоненты не отбрасываем молча: их отметит проверка
  const foreign = Object.fromEntries(
    Object.keys(COMPONENTS)
      .filter(k => src[k] !== undefined && !KIND_INFO[kind].parts.includes(k))
      .map(k => [k, src[k]])
  );
  const full = { ...b, ...buildParts(kind, src, b), ...foreign };
  try {
    return derive(full, params);
  } catch {
    return full;
  }
}

const FIELDS = new Set(['kind', 'name', 'm', 'r', 'x', 'v', 'tracer', 'line', ...Object.keys(COMPONENTS)]);
/** Поля описания, которых у тела не бывает: опечатку лучше показать, чем молча потерять. */
export const unknownFields = (src, path) =>
  Object.keys(src ?? {})
    .filter(k => !FIELDS.has(k) && src[k] !== undefined)
    .map(k => diag('body.field', `${path}.${k}`, `У тела нет поля «${k}».`));

/** Энергия, импульс, момент и масса мира: вместе с полем струн и грузом, который сейчас внутри червоточин. */
export function quantities(w, known) {
  const q = invariants(w.entities, w.params.G, w.params.epsilon, known),
    list = known === undefined ? active(w.structures?.strings) : [],
    u = list.length ? stringEnergy(w.entities, w.params.G, list) : 0;
  return { ...q, potential: q.potential + u, energy: q.energy + u, mass: cargo(w).reduce((s, b) => s + b.m, q.mass) };
}
/** Опорные значения законов сохранения: дрейф считается от них; обновляются при правке и слиянии. */
export function withReference(w) {
  const q = quantities(w);
  return {
    ...w,
    reference: {
      tick: w.tick,
      energy: q.energy,
      scale: q.kinetic - q.potential,
      momentum: q.momentum,
      angular: q.angular,
      center: q.center,
      external: w.ledger.external,
      exchange: w.ledger.exchange,
    },
  };
}

export const crossed = path =>
  diag(
    'minds.gap',
    path,
    'Порог распада выше порога объединения: одна и та же связь соединяла бы и разделяла.',
    'Сделайте порог распада не выше порога объединения.'
  );
/** Средой жизни становится каждая планета с климатом, пока жизнь включена. */
export function withHabitats(w, given = []) {
  if (!w.params.life || w.params.life === 'off') return w;
  const life = w.life ?? { rules: LIFE_RULES, counters: { line: 0, step: 0 }, acc: 0, list: [] },
    have = new Set(life.list.map(h => h.body)),
    fresh = w.entities.filter(b => b.climate && !have.has(b.id)).slice(0, 64 - life.list.length);
  return fresh.length || !w.life
    ? {
        ...w,
        life: {
          ...life,
          list: [
            ...life.list,
            ...fresh.map(b =>
              makeHabitat(
                b.id,
                given.find(q => q.body === b.id)
              )
            ),
          ],
        },
      }
    : w;
}
/** Заселить ячейку особями: перенос, а не зарождение. */
export function implant(w, q, t, origin, path) {
  const no = (code, k, m, fix) => ({ ds: [diag(code, `${path}.${k}`, m, fix)] }),
    h = w.life?.list.find(x => x.body === q?.body);
  if (!h) return no('life.body', 'body', 'Здесь нет среды для жизни.', 'Нужна планета с климатом и включённая жизнь.');
  const bad = checkTraits(q.traits ?? {});
  if (bad) return no('life.traits', 'traits', bad);
  const n = q.n ?? 20;
  if (!Number.isSafeInteger(n) || n < 1 || n > 1e6)
    return no('life.count', 'n', 'Число особей — целое от 1 до миллиона.');
  const cell = q.cell ?? CELLS.findIndex(([, m]) => m === (q.traits?.medium ?? 'sea'));
  if (!Number.isInteger(cell) || cell < 0 || cell > 3) return no('life.cell', 'cell', 'Ячейка — от 0 до 3.');
  if (!(h.cells[cell].area > 0)) return no('life.cell', 'cell', 'Такой поверхности на планете нет.');
  if (h.lines.length >= 24) return no('life.limit', '', 'На планете слишком много линий.');
  const k = w.life.counters.line + 1,
    id = 'l' + String(k).padStart(4, '0');
  return {
    id,
    w: {
      ...w,
      life: {
        ...w.life,
        counters: { ...w.life.counters, line: k },
        list: w.life.list.map(x => (x === h ? settleLine(x, { traits: q.traits ?? {}, n, cell, origin, id, t }) : x)),
      },
    },
  };
}
/** Вмешательство меняет законы сохранения: разность уходит во внешний счёт, опорные значения берутся заново. */
export function settle(w0, w) {
  const q0 = quantities(w0),
    q1 = quantities(w),
    ext = w.ledger.external;
  return withReference({
    ...w,
    ledger: {
      ...w.ledger,
      external: {
        ...ext,
        energy: ext.energy + q1.energy + q1.heat - q0.energy - q0.heat,
        mass: ext.mass + q1.mass - q0.mass,
        momentum: add(ext.momentum, sub(q1.momentum, q0.momentum)),
        angular: add(ext.angular, sub(q1.angular, q0.angular)),
      },
    },
  });
}
export const inDomains = path =>
  diag(
    'cosmos.bodies',
    path,
    'В космологическом профиле тела живут внутри областей.',
    'Добавьте область и поместите тело в неё.'
  );

/**
 * Чистая фабрика мира.
 * @param config {{profile, seed, step?, params?, bodies, role?, scenario?, worldId?}}
 * @returns {{world: object|null, diagnostics: object[]}}
 */
export function createWorld(config) {
  const ds = [];
  const P =
    typeof config?.profile === 'string' && Object.hasOwn(PROFILES, config.profile) ? PROFILES[config.profile] : null;
  if (!P)
    return {
      world: null,
      diagnostics: [
        diag(
          'config.profile',
          'profile',
          `Неизвестный профиль «${config?.profile}».`,
          `Допустимо: ${Object.keys(PROFILES).join(', ')}.`
        ),
      ],
    };
  const step = config.step ? { num: config.step.num, den: config.step.den } : { ...P.step };
  if (![step.num, step.den].every(x => Number.isSafeInteger(x) && x > 0))
    ds.push(diag('config.step', 'step', 'Шаг задаётся дробью из двух положительных целых.'));
  if (typeof config.seed !== 'string' || !config.seed) ds.push(diag('config.seed', 'seed', 'Зерно — непустая строка.'));
  const params = defaultsOf(config.profile);
  for (const [k, v] of Object.entries(config.params ?? {})) {
    const bad = checkParam(config.profile, k, v);
    if (bad) ds.push(bad);
    else params[k] = typeof v === 'number' ? v + 0 : v;
  }
  if (params.partAt > params.joinAt) ds.push(crossed('params.partAt'));
  const src = Array.isArray(config.bodies) ? config.bodies : [];
  const cosmic = config.profile === COSMIC;
  const netted = config.profile === EVENT,
    bodiless = cosmic || netted;
  if (!Array.isArray(config.bodies) && !(bodiless && config.bodies === undefined))
    ds.push(diag('config.bodies', 'bodies', 'Нужен список тел.'));
  if (cosmic && src.length) ds.push(inDomains('bodies'));
  if (netted && src.length)
    ds.push(
      diag(
        'net.bodies',
        'bodies',
        'В событийном мире нет тел: только узлы и связи.',
        'Опишите узлы в поле net или выберите профиль с телами.'
      )
    );
  if (cosmic && config.instruments?.length)
    ds.push(
      diag(
        'instrument.cosmos',
        'instruments',
        'Между областями приборов нет: сигнал идёт только по каналам.',
        'Поставьте прибор внутри области.'
      )
    );
  if (netted)
    for (const k of ['instruments', 'life', 'society', 'minds', 'exotic', 'nested', 'laws', 'gauges'])
      if (config[k] !== undefined) ds.push(diag('net.bodies', k, 'В событийном мире этого нет: для этого нужны тела.'));
  if (bodiless && config.structures !== undefined)
    ds.push(diag('config.structures', 'structures', 'Червоточины и струны бывают только в мирах с телами.'));
  if (!netted && config.net !== undefined)
    ds.push(diag('config.net', 'net', 'Узлы и связи есть только у событийного профиля.'));
  if (!cosmic && config.cosmos !== undefined)
    ds.push(diag('config.cosmos', 'cosmos', 'Области и расширение есть только у космологического профиля.'));
  if (src.length > LIMITS.bodies)
    return { world: null, diagnostics: [...ds, diag('config.bodies', 'bodies', `Тел больше ${LIMITS.bodies}.`)] };
  if (config.role !== undefined && !Object.hasOwn(ROLES, String(config.role)))
    ds.push(
      diag('config.role', 'role', `Неизвестная роль «${config.role}».`, `Есть: ${Object.keys(ROLES).join(', ')}.`)
    );
  if (
    config.budget !== undefined &&
    !(Number.isInteger(config.budget) && config.budget >= 0 && config.budget <= 1000 && config.role === 'demiurge')
  )
    ds.push(diag('config.budget', 'budget', 'Запас есть только у демиурга: целое число от 0 до 1000.'));
  if (config.rules !== undefined) ds.push(...checkRules(config.rules));
  const entities = [];
  src.forEach((s, i) => {
    const b = makeBody(s ?? {}, bodyId(i + 1), params);
    ds.push(
      ...unknownFields(s, `bodies[${i}]`),
      ...checkBody(
        b,
        entities.filter(o => isVec3(o.x) && Object.hasOwn(KINDS, o.kind)),
        params,
        `bodies[${i}]`
      )
    );
    entities.push(b);
  });
  if (ds.some(d => d.severity === 'error')) return { world: null, diagnostics: ds };
  const space = cosmic ? makeCosmos(config.cosmos, params, config.seed, createWorld) : null;
  if (space) {
    ds.push(...space.ds);
    if (!space.cosmos) return { world: null, diagnostics: ds };
  }
  const world = {
    format: 'architect.world',
    schema: '2.0',
    engine: ENGINE_VERSION,
    rules: RULES,
    worldId:
      config.worldId ??
      'w' +
        hashOf([
          config.seed,
          config.profile,
          step,
          params,
          entities,
          ...(space ? [canonCosmos(space.cosmos, physicalHash)] : []),
        ]).slice(0, 12),
    branchId: 'main',
    profile: config.profile,
    seed: config.seed,
    step,
    params,
    tick: 0,
    revision: 0,
    halted: null,
    entities,
    pending: [],
    applied: [],
    counters: { body: entities.length, event: 0, attempt: 0, signal: 0, instrument: 0 },
    ledger: { external: { energy: 0, momentum: vec(0, 0, 0), angular: vec(0, 0, 0), mass: 0 }, exchange: 0 },
    reference: null,
    encounters: [],
    signals: [],
    instruments: [],
    trace: {},
    tasks: [],
    party: {
      role: config.role ?? 'sandbox',
      scenario: config.scenario ?? null,
      ...(config.role === 'demiurge' ? { budget: config.budget ?? DEMIURGE_BUDGET, spent: 0 } : {}),
      ...(config.rules
        ? {
            rules: {
              allow: config.rules.allow === null ? null : [...config.rules.allow],
              max: config.rules.max,
              ...(config.rules.after !== undefined ? { after: config.rules.after } : {}),
            },
            acts: 0,
          }
        : {}),
    },
    ...(space ? { cosmos: space.cosmos } : {}),
  };
  let made = world;
  const late = [];
  if (netted) {
    const r = makeNet(config.net ?? {}, world);
    if (!r.net) return { world: null, diagnostics: [...ds, ...r.ds] };
    ds.push(...r.ds);
    made = {
      ...world,
      worldId: config.worldId ?? 'w' + hashOf([world.worldId, canonNet(r.net)]).slice(0, 12),
      net: r.net,
    };
  }
  if (config.life !== undefined && !Array.isArray(config.life))
    ds.push(diag('config.life', 'life', 'Описание сред — список.'));
  for (const q of config.instruments ?? [])
    world.instruments.push(makeInstrument(q, 'i' + String(++world.counters.instrument).padStart(3, '0')));
  made = withHabitats(made, Array.isArray(config.life) ? config.life : []);
  for (const [i, q] of (Array.isArray(config.life) ? config.life : []).entries()) {
    const at = `life[${i}]`,
      odd = Object.keys(q ?? {}).find(k => !['body', 'water', 'material', 'lines'].includes(k));
    if (!made.life?.list.some(h => h.body === q?.body)) {
      late.push(
        diag('life.body', `${at}.body`, 'Здесь нет среды для жизни.', 'Нужна планета с климатом и параметр life.')
      );
      continue;
    }
    if (odd) late.push(diag('life.field', `${at}.${odd}`, `Поля «${odd}» здесь не бывает.`));
    if ((q.water !== undefined && !num(q.water, 0, 1)) || (q.material !== undefined && !num(q.material, 0, 1e9)))
      late.push(diag('life.stock', at, 'Вода — доля от 0 до 1, сырьё — неотрицательное число.'));
    for (const l of q.lines ?? []) {
      const r = implant(made, { body: q.body, ...l }, 0, 'implant', `${at}.lines`);
      if (r.ds) late.push(...r.ds);
      else made = r.w;
    }
  }
  for (const [key, run] of [
    ['minds', seedMinds],
    ['society', seedSociety],
    ['structures', seedStructures],
    ['laws', seedLaws],
    ['gauges', seedGauges],
    ['exotic', seedExotic],
    ['nested', seedNested],
  ])
    if (config[key] !== undefined && !late.length) {
      const r = run(made, config[key]);
      if (r.ds) late.push(...r.ds);
      else made = r.w;
    }
  if (!late.length && config.role === 'inner') {
    const id = config.group ?? made.society?.groups[0]?.id;
    if (!made.society?.groups.some(g => g.id === id))
      late.push(
        diag(
          'config.group',
          'group',
          'Внутреннему наблюдателю нужна группа из этого мира.',
          'Добавьте общество или выберите другую роль.'
        )
      );
    else made = { ...made, party: { ...made.party, group: id, known: [] } };
  } else if (config.group !== undefined)
    late.push(diag('config.group', 'group', 'Группа выбирается только для внутреннего наблюдателя.'));
  if (!late.length && (config.role === 'researcher') !== (config.study !== undefined))
    late.push(
      diag(
        'config.study',
        'study',
        config.study
          ? 'Скрытый опыт есть только у исследователя.'
          : 'Исследователю нужен скрытый опыт: что измеряют и чего не видно.'
      )
    );
  if (!late.length && config.study !== undefined) {
    const r = makeStudy(config.study, made, 'study');
    if (r.ds) late.push(...r.ds);
    else made = { ...made, study: r.study };
  }
  if (!late.length) late.push(...lawsOf(made).diagnostics.filter(d => d.severity === 'error')); // состав законов проверяется до старта (§8.4)
  if (late.length) return { world: null, diagnostics: [...ds, ...late] };
  return { world: withReference(made), diagnostics: ds };
}

/** Список стартовых описаний → те же команды, что и у игрока, только без событий. */
function seed(w0, path, table, list) {
  let w = w0;
  for (const [k, payload, at] of list) {
    const odd = shapeOf(k, payload),
      r = odd.length ? { ds: odd } : table[k](w, payload, 0);
    if (r.ds) return { ds: r.ds.map(d => ({ ...d, path: d.path.replace('payload', `${path}.${at}`) })) };
    w = r.w;
  }
  return { w };
}
const shape = (path, o, keys) =>
  !o || typeof o !== 'object' || Array.isArray(o)
    ? [diag('config.' + path, path, 'Нужен набор полей.')]
    : Object.keys(o)
        .filter(k => !keys.includes(k) || !Array.isArray(o[k]))
        .map(k =>
          diag(
            'config.' + path,
            `${path}.${k}`,
            keys.includes(k) ? 'Нужен список.' : `Поля «${k}» здесь не бывает.`,
            `Есть: ${keys.join(', ')}.`
          )
        );
/** minds: {carriers: [{name, body}], links: [{a, b, strength}], records: [{carrier, text}]} — ID носителей c0001, c0002… по порядку. */
const seedMinds = (w, q) => {
  const bad = shape('minds', q, ['carriers', 'links', 'records']);
  if (bad.length) return { ds: bad };
  const r = seed(w, 'minds', MIND_COMMANDS, [
    ...(q.carriers ?? []).map((x, i) => ['mind.add', x, `carriers[${i}]`]),
    ...(q.links ?? []).map((x, i) => ['mind.link', x, `links[${i}]`]),
    ...(q.records ?? []).map((x, i) => ['mind.record', x, `records[${i}]`]),
  ]);
  return r.ds || !r.w.minds ? r : { w: { ...r.w, minds: settledMinds(r.w.minds, r.w.params) } };
};
/** society: {groups: [{name, body, people, energy, goal, tech}], links: [{a, b}]} — ID групп g0001, g0002… по порядку. */
const seedSociety = (w, q) => {
  const bad = shape('society', q, ['groups', 'links']);
  return bad.length
    ? { ds: bad }
    : w.params.society !== 'on'
      ? { ds: [diag('society.off', 'params.society', 'Общества выключены.', 'Включите параметр society.')] }
      : seed(w, 'society', SOCIETY_COMMANDS, [
          ...(q.groups ?? []).map((x, i) => ['group.add', x, `groups[${i}]`]),
          ...(q.links ?? []).map((x, i) => ['group.link', x, `links[${i}]`]),
        ]);
};
/** laws и gauges — списки описаний расширений; прибор над одним телом: {def, body}. */
const seedList = (key, kind, make) => (w, q) =>
  Array.isArray(q)
    ? seed(
        w,
        key,
        DECLARED_COMMANDS,
        q.map((x, i) => [kind, make(x), `[${i}]`])
      )
    : { ds: [diag('config.' + key, key, 'Нужен список.')] };
const seedLaws = seedList('laws', 'law.install', def => ({ def })),
  seedGauges = seedList('gauges', 'gauge.add', x => (x?.def ? x : { def: x }));
/** exotic: {forms: [{kind, nodes, links, name, charge, order}]} — ID форм x0001, x0002… по порядку. */
const seedExotic = (w, q) => {
  const bad = shape('exotic', q, ['forms']);
  return bad.length
    ? { ds: bad }
    : seed(
        w,
        'exotic',
        EXOTIC_COMMANDS,
        (q.forms ?? []).map((x, i) => ['form.add', x, `forms[${i}]`])
      );
};
/** nested: {sims: [{group, template | config, rate, keep, name}]} — дочерние миры, запущенные до начала. */
const seedNested = (w, q) => {
  const bad = shape('nested', q, ['sims']);
  return bad.length
    ? { ds: bad }
    : seed(
        w,
        'nested',
        nestCommands({ create: createWorld }),
        (q.sims ?? []).map((x, i) => ['nest.create', x, `sims[${i}]`])
      );
};
/** structures: {gates: [{a, b, delay, …}], strings: [{a, b, tension, …}], zones: [{x, r, drag, push, …}]}. */
const seedStructures = (w, q) => {
  const bad = shape('structures', q, ['gates', 'strings', 'zones']);
  return bad.length
    ? { ds: bad }
    : seed(w, 'structures', STRUCTURE_COMMANDS, [
        ...(q.gates ?? []).map((x, i) => ['gate.add', x, `gates[${i}]`]),
        ...(q.strings ?? []).map((x, i) => ['string.add', x, `strings[${i}]`]),
        ...(q.zones ?? []).map((x, i) => ['zone.add', x, `zones[${i}]`]),
      ]);
};
/** Прибор стоит на теле (body) либо в точке (x). log — показания, passed — уже прошедшие фронты. */
export const makeInstrument = (q, id) => ({
  id,
  kind: q.kind,
  name: q.name ?? id,
  body: q.body ?? null,
  x: q.body ? null : vec(...(q.x ?? [0, 0, 0])),
  threshold: zero(q.threshold ?? 0),
  log: [],
  passed: [],
});

export const timeOf = (w, tick = w.tick) => (tick * w.step.num) / w.step.den;
export const stepLength = w => w.step.num / w.step.den;
export const bodyOf = (w, id) => w.entities.find(b => b.id === id) ?? null;
export const sortedBodies = list => {
  for (let i = 1; i < list.length; i++)
    if (cmpId(list[i - 1].id, list[i].id) > 0) return [...list].sort((a, b) => cmpId(a.id, b.id));
  return list;
};

/** Имена и ссылки на события причинной силы не имеют. */
const canonMinds = m => ({ ...m, carriers: m.carriers.map(({ name, ...c }) => c) });
const canonSociety = s => ({
  ...s,
  groups: s.groups.map(({ name, ...g }) => g),
  messages: s.messages.map(({ event, fromName, ...m }) => m),
  probes: s.probes.map(({ event, ...q }) => q),
});
const canonOf = s => {
  const c = s ? canonStructures(s) : null;
  return c ? { structures: c } : {};
};
/** Хеш физического состояния: всё причинно значимое, без имён, ID ветви, задач и ревизии. */
export function physicalHash(w) {
  return hashOf({
    rules: w.rules,
    profile: w.profile,
    seed: w.seed,
    step: w.step,
    params: w.params,
    tick: w.tick,
    halted: w.halted,
    counters: { body: w.counters.body, signal: w.counters.signal, instrument: w.counters.instrument },
    ledger: w.ledger,
    encounters: w.encounters,
    signals: w.signals.map(({ event, ...s }) => s),
    instruments: w.instruments.map(({ name, log, ...q }) => ({ ...q, log: log.map(({ event, ...r }) => r) })),
    entities: sortedBodies(w.entities).map(({ name, ...b }) => b),
    pending: w.pending,
    ...(w.life ? { life: w.life } : {}),
    ...(w.minds ? { minds: canonMinds(w.minds) } : {}),
    ...(w.society ? { society: canonSociety(w.society) } : {}),
    ...(w.cosmos ? { cosmos: canonCosmos(w.cosmos, physicalHash) } : {}),
    ...canonOf(w.structures),
    ...(w.net ? { net: canonNet(w.net) } : {}),
    ...(w.laws?.length ? { laws: canonLaws(w.laws) } : {}),
    ...(w.gauges?.length ? { gauges: canonGauges(w.gauges) } : {}),
    ...(w.exotic ? { exotic: canonExotic(w.exotic) } : {}),
    ...(w.nested ? { nested: canonNested(w.nested, physicalHash) } : {}),
    ...(w.outer ? { outer: w.outer } : {}),
  });
}
/** Хеш прогресса заданий — отдельно. */
export const progressHash = w => hashOf(w.study || w.party.spent ? [w.tasks, w.party, w.study ?? null] : w.tasks);

// Чтение сохранений прототипа (версия 1.0). Настоящих файлов у автора нет, поэтому это просмотр и реконструкция
// тел как точечных масс, а не продолжение старого мира: генератора случайности и части состояния в файле нет.
import { createWorld, checkBody, makeBody, LIMITS } from '../core/world.js';
import { diag, checkParam } from '../laws/params.js';

export const LEGACY_TYPES = {
  star: ['звезда', 'star', 0.5],
  planet: ['планета', 'planet', 0.2],
  blackhole: ['чёрная дыра', 'blackhole', 0.3],
  neutronstar: ['нейтронная звезда', 'neutronstar', 0.1],
  whitedwarf: ['белый карлик', 'whitedwarf', 0.1],
  galaxy: ['галактика', 'body', 1],
  quasar: ['квазар', 'quasar', 0.5],
  darkmatter: ['тёмная материя', 'halo', 0],
  spaceship: ['корабль', 'body', 0.01],
};

const FIELDS = new Set([
  'type',
  'position',
  'velocity',
  'mass',
  'age',
  'temperature',
  'evolutionStage',
  'fuelRemaining',
  'hasLife',
  'lifeStage',
]);
const has = (o, k) => o[k] !== undefined && o[k] !== null,
  inside = (x, lo, hi) => Number.isFinite(x) && x >= lo && x <= hi;
/** Состояние тела прототипа → поля нынешних компонентов. Непонятное не угадывается, а попадает в предупреждения. */
function stateOf(o, kind, warn, stages, odd) {
  if (kind === 'star') {
    const raw = o.evolutionStage,
      said = typeof raw === 'string' && Object.hasOwn(stages, raw) ? stages[raw] : null,
      stage = said === 'giant' ? 'red-giant' : said === 'main' ? 'main-sequence' : raw,
      fuel = has(o, 'fuelRemaining') ? o.fuelRemaining : 1;
    if (has(o, 'fuelRemaining') && !inside(fuel, 0, 1)) {
      warn(`доля топлива ${fuel} вне 0…1, взят полный запас`);
      return { star: {} };
    }
    if (stage === 'red-giant')
      return {
        star: { phase: 'giant', fuel: 0, progenitor: o.mass, progress: Math.min(0.999, Math.max(0, 1 - fuel / 0.2)) },
      }; // в прототипе звезда раздувалась при остатке меньше 0,2
    if (has(o, 'evolutionStage') && stage !== 'main-sequence') odd.add(String(raw).slice(0, 40));
    if (has(o, 'evolutionStage') && stage !== 'main-sequence')
      warn(`стадия «${String(stage).slice(0, 40)}» неизвестна, принята главная последовательность`);
    return { star: { fuel: fuel * o.mass } };
  }
  if (kind === 'planet') {
    if (!has(o, 'temperature')) return {};
    if (inside(o.temperature, 0, 1e9)) return { climate: { north: o.temperature, south: o.temperature } };
    warn('температура не число, взята обычная');
  }
  if (kind === 'whitedwarf' && inside(o.age, 0, 1e9)) return { dwarf: { age: o.age } };
  return {};
}

/** @returns {{config, report, diagnostics}} report: число и масса по типам, изолированные записи, потери */
export function readLegacy(data, { stages = {} } = {}) {
  const odd = new Set();
  const diagnostics = [],
    bodies = [],
    placed = [],
    isolated = [],
    byType = {};
  if (data.objects.length > LIMITS.bodies)
    return {
      config: null,
      report: {
        source: data.objects.length,
        moved: 0,
        byType,
        isolated,
        stages: [],
        restored: [],
        lost: [],
        totalTime: null,
      },
      diagnostics: [
        diag('legacy.limit', 'objects', `Записей ${data.objects.length}, а тел бывает не больше ${LIMITS.bodies}.`),
      ],
    };
  const restored = {},
    back = k => {
      restored[k] = (restored[k] ?? 0) + 1;
    };
  const life = [],
    unknown = new Set(),
    tell = i => m =>
      diagnostics.push(diag('legacy.state', `objects[${i}]`, `Запись ${i + 1}: ${m}.`, undefined, 'warning'));
  data.objects.forEach((o, i) => {
    const path = `objects[${i}]`;
    const known = o && Object.hasOwn(LEGACY_TYPES, String(o.type));
    const [label, kind, r] = known ? LEGACY_TYPES[o.type] : [];
    const body = known && {
      kind,
      name: label,
      m: o.mass,
      tracer: o.mass === 0,
      r: 0,
      x: o.position,
      v: o.velocity ?? null,
      ...(o.mass > 0 ? stateOf(o, kind, tell(i), stages, odd) : {}),
    };
    // радиус здесь нулевой: наложение прототипа — не повод терять тело, а совпавшие центры — повод
    const why = known
      ? checkBody(makeBody(body, `b${i}`), placed, { epsilon: 0 }, path)[0]?.message
      : `неизвестный тип «${o?.type}»`;
    if (why) {
      isolated.push({ index: i, why, source: o });
      diagnostics.push(
        diag(
          'legacy.isolated',
          path,
          `Запись ${i + 1} не перенесена: ${why}.`,
          'Исходная запись сохранена в отчёте.',
          'warning'
        )
      );
      return;
    }
    placed.push(makeBody(body, `b${i}`));
    const s = (byType[o.type] ??= { label, count: 0, mass: 0 });
    s.count++;
    s.mass += o.mass;
    if (!has(o, 'velocity')) back('скорость: не указана, принята нулевой');
    if (kind === 'star' && !has(o, 'fuelRemaining')) back('топливо: не указано, принят полный запас');
    if (kind === 'star' && !has(o, 'evolutionStage'))
      back('стадия звезды: не указана, принята главная последовательность');
    if (kind === 'planet' && !has(o, 'temperature')) back('температура планеты: не указана, принята обычная');
    back('радиус: в файле его нет, принят обычный для этого вида');
    bodies.push({ ...body, name: `${label} ${s.count}`, r });
    for (const k of Object.keys(o)) if (!FIELDS.has(k)) unknown.add(k);
    if (o.hasLife === true) {
      if (kind === 'planet' && life.length < 64)
        life.push({ body: `b${String(bodies.length).padStart(4, '0')}`, T: body.climate?.north ?? 288 });
      else tell(i)('жизнь бывает только на планете, признак не перенесён');
    }
  });
  const G = data.parameters?.gravityConstant,
    badG = G === undefined ? null : checkParam('orbital.dimensionless.v1', 'G', G);
  if (badG)
    diagnostics.push({
      ...badG,
      code: 'legacy.param',
      path: 'parameters.gravityConstant',
      severity: 'warning',
      fix: 'Взято значение по умолчанию.',
    });
  const config = {
    profile: 'orbital.dimensionless.v1',
    seed: 'legacy-1',
    scenario: 'legacy-1',
    params: {
      ...(G !== undefined && !badG ? { G } : {}),
      ...(life.length ? { climate: 'on', life: 'on', lambda0: 0 } : {}),
    },
    bodies,
    // прототип хранил лишь «жизнь есть»: численность и признаки восстановлены, своей истории у неё нет
    ...(life.length
      ? {
          life: life.map(q => ({
            body: q.body,
            lines: [{ n: 100, traits: { tOpt: Math.min(5000, Math.max(1, q.T)) } }],
          })),
        }
      : {}),
  };
  const lost = [
    ...(Number.isFinite(data.statistics?.totalTime)
      ? [
          `время мира: в прототипе прошло ${String(data.statistics.totalTime).replace('.', ',')}, здесь отсчёт начнётся с нуля`,
        ]
      : []),
    ...(data.objects.some(o => o && has(o, 'age') && o.type !== 'whitedwarf')
      ? ['возраст: в нынешней модели его заменяют топливо и стадия']
      : []),
    ...(life.length ? [`стадии жизни: на планетах с жизнью (${life.length}) восстановлена простая популяция`] : []),
    ...(data.objects.some(o => o?.type === 'galaxy')
      ? ['строение галактик: в файле только масса, они стали точечными телами']
      : []),
    ...(unknown.size ? [`неизвестные поля: ${[...unknown].slice(0, 12).join(', ')}`] : []),
    ...(data.camera ? ['камера: вид подобран заново'] : []),
    'космология и парадигма (в прототипе меняли только вид)',
    'случайные величины и порталы (в файле их нет)',
  ];
  return {
    config,
    report: {
      source: data.objects.length,
      moved: bodies.length,
      byType,
      isolated,
      stages: [...odd],
      restored: Object.entries(restored).map(([what, count]) => ({ what, count })),
      lost,
      totalTime: data.statistics?.totalTime ?? null,
    },
    diagnostics,
  };
}

/** Наложившиеся тела прототипа теряют радиус: иначе мир не создать, а двигать их нельзя. */
export function reconstruct(config) {
  let r = createWorld(config);
  if (!r.world && r.diagnostics.every(d => d.code === 'body.overlap'))
    r = createWorld({ ...config, bodies: config.bodies.map(b => ({ ...b, r: 0 })) });
  return r;
}

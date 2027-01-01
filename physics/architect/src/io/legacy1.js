// Чтение сохранений прототипа (версия 1.0). Настоящих файлов у автора нет, поэтому это просмотр и реконструкция
// тел как точечных масс, а не продолжение старого мира: генератора случайности и части состояния в файле нет.
import { createWorld } from '../core/world.js';
import { diag } from '../laws/params.js';
import { isVec3 } from '../core/vec.js';

export const LEGACY_TYPES = {
  star: ['звезда', 'star', 0.5], planet: ['планета', 'planet', 0.2], blackhole: ['чёрная дыра', 'body', 0.3], neutronstar: ['нейтронная звезда', 'body', 0.1],
  whitedwarf: ['белый карлик', 'body', 0.1], galaxy: ['галактика', 'body', 1], quasar: ['квазар', 'body', 0.5], darkmatter: ['тёмная материя', 'body', 1], spaceship: ['корабль', 'body', 0.01],
};

/** @returns {{config, report, diagnostics}} report: число и масса по типам, изолированные записи, потери */
export function readLegacy(data) {
  const diagnostics = [], bodies = [], isolated = [], byType = {};
  data.objects.forEach((o, i) => {
    const path = `objects[${i}]`;
    const known = o && Object.hasOwn(LEGACY_TYPES, String(o.type));
    const why = !known ? `неизвестный тип «${o?.type}»` : !isVec3(o.position) || !isVec3(o.velocity) ? 'неверные положение или скорость' : !(Number.isFinite(o.mass) && o.mass >= 0) ? 'неверная масса' : null;
    if (why) { isolated.push({ index: i, why, source: o }); diagnostics.push(diag('legacy.isolated', path, `Запись ${i + 1} не перенесена: ${why}.`, 'Исходная запись сохранена в отчёте.', 'warning')); return; }
    const [label, kind, r] = LEGACY_TYPES[o.type];
    const s = (byType[o.type] ??= { label, count: 0, mass: 0 });
    s.count++; s.mass += o.mass;
    bodies.push({ kind, name: `${label} ${s.count}`, m: o.mass, tracer: o.mass === 0, r, x: o.position, v: o.velocity });
  });
  const G = data.parameters?.gravityConstant;
  const config = {
    profile: 'orbital.dimensionless.v1', seed: 'legacy-1', scenario: 'legacy-1',
    params: Number.isFinite(G) ? { G } : {}, bodies,
  };
  const lost = ['возраст, топливо, жизнь и температура (механики пока нет)', 'космология и парадигма (в прототипе меняли только вид)', 'случайные величины и порталы (в файле их нет)'];
  return { config, report: { source: data.objects.length, moved: bodies.length, byType, isolated, lost, totalTime: data.statistics?.totalTime ?? null }, diagnostics };
}

/** Наложившиеся тела прототипа теряют радиус: иначе мир не создать, а двигать их нельзя. */
export function reconstruct(config) {
  let r = createWorld(config);
  if (!r.world && r.diagnostics.every((d) => d.code === 'body.overlap')) r = createWorld({ ...config, bodies: config.bodies.map((b) => ({ ...b, r: 0 })) });
  return r;
}

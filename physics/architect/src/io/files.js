// Файлы: снимок мира (*.universe.json) и опыт с ветвями (*.experiment.json). Чтение — сначала полная проверка, потом мир.
import { hashOf } from '../core/canon.js';
import { physicalHash, checkBody, RULES, LIMITS } from '../core/world.js';
import { PROFILES, ENGINE_VERSION, checkParam, diag } from '../laws/params.js';
import { isVec3 } from '../core/vec.js';
import { TASKS } from '../scenarios/tasks.js';
import { createTimeline, replay } from '../history/timeline.js';
import { createRecorder } from '../history/recorder.js';

export const SCHEMA = '2.0';
export const MAX_BYTES = 32 * 1024 * 1024;
const MAX_DEPTH = 64, MAX_TICK = 1e12;
/** Сколько работы можно потратить на сверку повтором; единица — такт пары тел (около 5 мкс). */
export const MAX_REPLAY = 1e6;

const seal = (body) => ({ ...body, contentHash: hashOf(body) });
const open = (file) => { const { contentHash, createdAt, ...body } = file; return { ok: contentHash === hashOf(body), body, createdAt }; };
const stamp = (sealed, now) => ({ ...sealed, createdAt: now }); // дата не входит ни в один хеш

export function worldFile(world, now = new Date().toISOString()) {
  return stamp(seal({ format: 'architect.universe', schemaVersion: SCHEMA, engineVersion: ENGINE_VERSION, worldHash: physicalHash(world), world }), now);
}

export function experimentFile(tl, { title = 'Опыт', note = '', now = new Date().toISOString() } = {}) {
  const branches = [...tl.branches.values()].map((b) => ({
    id: b.id, name: b.name, parent: b.parent, forkTick: b.forkTick, forkRevision: b.forkRevision, forkHash: b.forkHash, change: b.change,
    log: b.log, head: { tick: b.head.tick, revision: b.head.revision, hash: physicalHash(b.head), world: b.head },
    ...(b.parent ? {} : { root: b.root }),
  }));
  return stamp(seal({ format: 'architect.experiment', schemaVersion: SCHEMA, engineVersion: ENGINE_VERSION, title, note, active: tl.active, counter: tl.counter, branches }), now);
}

function depth(v, left = MAX_DEPTH) {
  if (v === null || typeof v !== 'object') return true;
  return left > 0 && Object.values(v).every((x) => depth(x, left - 1));
}

const nat = (x, max = MAX_TICK) => Number.isSafeInteger(x) && x >= 0 && x <= max;
const isCommand = (c) => c && typeof c === 'object' && typeof c.id === 'string' && nat(c.tick) && Number.isFinite(c.seq) && typeof c.kind === 'string';

/** Полная проверка мира из файла: типы, длины, конечность, уникальность ID, ссылки. */
export function checkWorld(w, path = 'world') {
  const bad = (code, p, m) => [diag(code, `${path}.${p}`, m)];
  if (!w || typeof w !== 'object' || w.format !== 'architect.world') return [diag('world.format', path, 'Это не снимок мира.')];
  if (w.schema !== SCHEMA) return bad('world.schema', 'schema', `Версия данных «${w.schema}» не поддерживается (нужна ${SCHEMA}).`);
  if (!Object.hasOwn(PROFILES, String(w.profile))) return bad('world.profile', 'profile', `Неизвестный профиль «${w.profile}».`);
  if (JSON.stringify(w.rules, Object.keys(RULES).sort()) !== JSON.stringify(RULES, Object.keys(RULES).sort()) || Object.keys(w.rules ?? {}).length !== Object.keys(RULES).length) return bad('world.rules', 'rules', 'Версии правил не совпадают с этой сборкой: точное продолжение невозможно.');
  if (!nat(w.tick) || !nat(w.revision)) return bad('world.clock', 'tick', 'Неверные часы мира.');
  if (!w.step || ![w.step.num, w.step.den].every((x) => Number.isSafeInteger(x) && x > 0)) return bad('world.step', 'step', 'Неверный шаг.');
  if (typeof w.seed !== 'string' || typeof w.worldId !== 'string' || typeof w.branchId !== 'string') return bad('world.seed', 'seed', 'Нет зерна или идентификатора.');
  const ds = [];
  for (const id of PROFILES[w.profile].params) { const d = checkParam(w.profile, id, w.params?.[id], `${path}.params.${id}`); if (d) ds.push(d); }
  if (Object.keys(w.params ?? {}).length !== PROFILES[w.profile].params.length) ds.push(...bad('world.params', 'params', 'Набор параметров не соответствует профилю.'));
  if (!Array.isArray(w.entities) || w.entities.length > LIMITS.bodies) return [...ds, ...bad('world.entities', 'entities', 'Нет списка тел или он слишком велик.')];
  const ids = new Set();
  w.entities.forEach((b, i) => {
    const p = `entities[${i}]`;
    if (!b || typeof b.id !== 'string' || !/^b\d{4,}$/.test(b.id) || typeof b.line !== 'string') { ds.push(...bad('body.id', p, 'У тела нет правильного ID.')); return; }
    if (ids.has(b.id)) ds.push(...bad('body.duplicate', p, `ID «${b.id}» повторяется.`));
    ids.add(b.id);
    if (Number(b.id.slice(1)) > w.counters?.body) ds.push(...bad('body.counter', p, `ID «${b.id}» больше счётчика тел.`));
    if (!isVec3(b.spin) || !Number.isFinite(b.heat) || !Array.isArray(b.parents) || typeof b.tracer !== 'boolean') ds.push(...bad('body.fields', p, 'Неполные данные тела.'));
    ds.push(...checkBody(b, [], w.params ?? {}, `${path}.${p}`));
  });
  if (!ds.length && w.params.epsilon === 0) {
    const at = new Map();
    for (const b of w.entities) { const k = b.x.join(), o = at.get(k); if (o && (o.m > 0 || b.m > 0)) ds.push(...bad('body.coincident', 'entities', `Центры тел «${o.name}» и «${b.name}» совпадают.`)); if (!o || b.m > 0) at.set(k, b); }
  }
  const ext = w.ledger?.external;
  if (!ext || !isVec3(ext.momentum) || !isVec3(ext.angular) || !Number.isFinite(ext.energy) || !Number.isFinite(ext.mass)) ds.push(...bad('world.ledger', 'ledger', 'Повреждён счёт внешних воздействий.'));
  const ref = w.reference;
  if (!ref || !Number.isFinite(ref.energy) || !isVec3(ref.momentum) || !isVec3(ref.angular) || !isVec3(ref.center) || !ref.external || !isVec3(ref.external.momentum) || !isVec3(ref.external.angular) || !Number.isFinite(ref.external.energy)) ds.push(...bad('world.reference', 'reference', 'Повреждены опорные значения.'));
  if (!w.counters || !nat(w.counters.body) || !nat(w.counters.event) || !nat(w.counters.attempt)) ds.push(...bad('world.counters', 'counters', 'Повреждены счётчики.'));
  if (!Array.isArray(w.pending) || !w.pending.every((c) => isCommand(c) && c.tick >= w.tick)) ds.push(...bad('world.pending', 'pending', 'Повреждена очередь команд.'));
  if (!Array.isArray(w.applied) || !w.applied.every((x) => typeof x === 'string')) ds.push(...bad('world.applied', 'applied', 'Повреждён список команд.'));
  if (w.halted !== null && (typeof w.halted?.code !== 'string' || typeof w.halted.message !== 'string')) ds.push(...bad('world.halted', 'halted', 'Повреждён признак остановки.'));
  if (!w.party || typeof w.party.role !== 'string') ds.push(...bad('world.party', 'party', 'Нет роли.'));
  if (!Array.isArray(w.tasks) || !w.tasks.every((t) => t && Object.hasOwn(TASKS, String(t.kind)) && typeof t.attempt === 'string' && ['active', 'done', 'failed', 'cancelled'].includes(t.status) && t.args && t.progress && isVec3(t.progress.r) && isVec3(t.progress.normal) && ['angle', 'rMin', 'rMax', 'rSum', 'samples'].every((k) => Number.isFinite(t.progress[k])))) ds.push(...bad('world.tasks', 'tasks', 'Повреждены задания.'));
  return ds;
}

/** Разобрать текст файла. Ничего не меняет снаружи: вызывающий сам решает, заменять ли мир. */
export function readFile(text) {
  const fail = (code, message, fix) => ({ kind: null, diagnostics: [diag(code, '', message, fix)] });
  if (text.length > MAX_BYTES) return fail('file.size', 'Файл больше 32 МиБ.');
  let data;
  try { data = JSON.parse(text); } catch { return fail('file.json', 'Файл повреждён: это не JSON.', 'Проверьте, что файл скачан целиком.'); }
  if (!data || typeof data !== 'object' || !depth(data)) return fail('file.shape', 'Неожиданное устройство файла.');
  if (data.version === '1.0' && Array.isArray(data.objects)) return { kind: 'legacy', data, diagnostics: [] };
  if (data.format !== 'architect.universe' && data.format !== 'architect.experiment') return fail('file.format', 'Это не файл «Архитектора Вселенной».');
  if (data.schemaVersion !== SCHEMA) return { ...fail('file.version', `Версия файла ${data.schemaVersion}; эта сборка читает ${SCHEMA}.`, 'Откройте файл в более новой сборке. Мир не загружен.'), summary: { format: data.format, schemaVersion: data.schemaVersion, title: String(data.title ?? '') } };
  let o;
  try { o = open(data); } catch { return fail('file.numbers', 'В файле недопустимые числа.'); }
  if (!o.ok) return fail('file.hash', 'Контрольная сумма не сходится: файл изменён или повреждён.');
  if (data.format === 'architect.universe') {
    const ds = checkWorld(data.world);
    if (!ds.length && physicalHash(data.world) !== data.worldHash) ds.push(diag('world.hash', 'worldHash', 'Хеш мира не сходится.'));
    return ds.length ? { kind: null, diagnostics: ds } : { kind: 'universe', world: data.world, diagnostics: [] };
  }
  const ds = checkExperiment(data);
  return ds.length ? { kind: null, diagnostics: ds } : { kind: 'experiment', data, diagnostics: [] };
}

function checkExperiment(d) {
  if (!Array.isArray(d.branches) || !d.branches.length || d.branches.length > 256) return [diag('file.branches', 'branches', 'В опыте нет ветвей.')];
  if (!nat(d.counter)) return [diag('file.counter', 'counter', 'Повреждён счётчик ветвей.')];
  const ds = [], known = new Set();
  d.branches.forEach((b, i) => {
    const p = `branches[${i}]`;
    if (!b || !(i === 0 ? b.id === 'main' : /^v\d{2,}$/.test(String(b.id))) || typeof b.name !== 'string' || known.has(b.id)) { ds.push(diag('branch.id', p, 'Неверный или повторный ID ветви.')); return; }
    // родитель обязан идти раньше: это же исключает циклы
    if (i === 0 ? b.parent !== null : !known.has(b.parent)) ds.push(diag('branch.parent', `${p}.parent`, 'Ветвь ссылается на несуществующего родителя.'));
    known.add(b.id);
    if (i > 0 && Number(b.id.slice(1)) > d.counter) ds.push(diag('file.counter', 'counter', `Счётчик ветвей меньше номера «${b.id}»: новая ветвь затёрла бы её.`));
    if (!nat(b.forkTick) || !nat(b.forkRevision) || !b.head || !nat(b.head.tick) || !nat(b.head.revision) || b.head.tick < b.forkTick) ds.push(diag('branch.clock', p, 'Неверные часы ветви.'));
    if (!Array.isArray(b.log) || !b.log.every((l, k) => l && nat(l.tick) && nat(l.revision) && isCommand(l.command) && (k === 0 || l.tick >= b.log[k - 1].tick))) ds.push(diag('branch.log', `${p}.log`, 'Повреждён журнал команд.'));
    if (i === 0) ds.push(...checkWorld(b.root, `${p}.root`));
    const hw = checkWorld(b.head?.world, `${p}.head.world`);
    ds.push(...hw);
    if (!hw.length && (b.head.world.tick !== b.head.tick || b.head.world.revision !== b.head.revision || physicalHash(b.head.world) !== b.head.hash)) ds.push(diag('branch.head', `${p}.head`, 'Снимок ветви не соответствует её часам или хешу.'));
  });
  if (!known.has(d.active)) ds.push(diag('file.active', 'active', 'Активная ветвь не найдена.'));
  return ds;
}

/**
 * Восстановить опыт повтором всех команд с самого начала и сверить хеши.
 * При расхождении голова ветви берётся из снимка, а в отчёте появляется пометка (match: false).
 * Слишком долгий повтор не начинается (match: null): ветвь открывается со снимка, её прошлое недоступно.
 * @returns {{timeline, report: {id,name,ticks,expected,actual,match,firstMismatch}[]}}
 */
export function restoreExperiment(data) {
  const root = data.branches[0];
  const tl = createTimeline(root.root, root.name);
  tl.branches.clear();
  const report = [];
  let left = MAX_REPLAY;
  const blind = new Set();
  for (const b of data.branches) {
    const n = Math.max(root.root.entities.length, b.head.world.entities.length) + b.log.length;
    const cost = (b.head.tick - b.forkTick) * (1 + n * n / 20);
    if (cost > left || blind.has(b.parent) || (b.parent && b.forkTick - tl.branches.get(b.parent).root.tick > left)) {
      const head = { ...b.head.world, branchId: b.id };
      blind.add(b.id);
      tl.branches.set(b.id, { id: b.id, name: b.name, parent: b.parent, forkTick: b.forkTick, forkRevision: b.forkRevision, forkHash: b.forkHash, change: b.change ?? null, root: head, head, log: b.log, marks: [head], events: [], droppedEvents: 0, recorder: createRecorder(head), sealed: false });
      report.push({ id: b.id, name: b.name, ticks: b.head.tick - b.forkTick, expected: b.head.hash, actual: null, match: null });
      continue;
    }
    left -= cost;
    const from = b.parent ? worldFrom(tl, b) : { ...b.root, branchId: b.id };
    const forkOk = physicalHash(from) === b.forkHash;
    const recorder = createRecorder(from), marks = [from];
    const r = replay(from, b.log, b.head.tick, b.head.revision, (w, forced) => {
      recorder.sample(w, forced);
      if (w.tick % 2400 === 0 || forced) marks.push(w);
    });
    const actual = physicalHash(r.world), match = forkOk && actual === b.head.hash;
    const head = match ? r.world : { ...b.head.world, branchId: b.id };
    tl.branches.set(b.id, {
      id: b.id, name: b.name, parent: b.parent, forkTick: b.forkTick, forkRevision: b.forkRevision, forkHash: b.forkHash, change: b.change ?? null,
      root: from, head, log: b.log, marks: match ? [...marks, head] : [from, head], events: [], droppedEvents: 0, recorder, sealed: false,
    });
    report.push({ id: b.id, name: b.name, ticks: b.head.tick - b.forkTick, expected: b.head.hash, actual, match });
  }
  tl.counter = data.counter; tl.active = data.active;
  return { timeline: tl, report };
}

function worldFrom(tl, b) {
  const p = tl.branches.get(b.parent);
  let w = p.root;
  for (const m of p.marks) if (m.tick < b.forkTick || (m.tick === b.forkTick && m.revision <= b.forkRevision)) w = m; else break;
  return { ...replay(w, p.log, b.forkTick, b.forkRevision).world, branchId: b.id };
}

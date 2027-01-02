// Состав законов (§8.4). Модуль объявляет, что ему нужно, что он читает и пишет, в какой фазе и в каких единицах.
// Проверка идёт до старта мира: нехватка, конфликт, два писателя одного поля, цикл без задержки, разные размерности.
import { diag } from './params.js';

/** Порядок фаз такта: чтение значения из более поздней фазы — это всегда прошлый такт. */
export const PHASES = [
  'space',
  'dynamics',
  'contacts',
  'portals',
  'matter',
  'climate',
  'life',
  'minds',
  'exotic',
  'society',
  'nested',
  'net',
  'signals',
  'channels',
  'rules',
];

/**
 * @param modules [{id, label, requires, provides, reads: {поле: единица | {unit, from: 'now'|'last'}}, writes: {поле: единица}, phase, conflicts, merge}]
 *   reads[поле].from — 'now': нужно значение этого же такта; 'last' — прошлого (обратная связь разрешена)
 * @param options.merges {поле: 'sum'|…} — объявленное объединение независимых писателей
 * @returns {{ok, order: string[], edges, diagnostics}}
 */
export function compose(modules, { merges = {}, path = 'modules' } = {}) {
  const ds = [],
    byId = new Map(),
    writers = new Map(),
    at = m => `${path}.${m.id}`,
    name = m => `«${m.label ?? m.id}»`;
  for (const m of modules) {
    if (byId.has(m.id))
      ds.push(diag('module.duplicate', at(m), `Закон ${name(m)} подключён дважды.`, 'Уберите повтор.'));
    byId.set(m.id, m);
    if (m.phase !== undefined && !PHASES.includes(m.phase))
      ds.push(diag('module.phase', `${at(m)}.phase`, `Неизвестная фаза «${m.phase}».`, `Есть: ${PHASES.join(', ')}.`));
  }
  const provided = new Set(modules.flatMap(m => [m.id, ...(m.provides ?? [])]));
  for (const m of modules) {
    for (const need of m.requires ?? [])
      if (!provided.has(need))
        ds.push(
          diag(
            'module.requires',
            `${at(m)}.requires`,
            `Закону ${name(m)} нужен «${need}».`,
            'Подключите его или уберите этот закон.'
          )
        );
    for (const c of m.conflicts ?? [])
      if (byId.has(c))
        ds.push(
          diag(
            'module.conflict',
            `${at(m)}.conflicts`,
            `Законы ${name(m)} и ${name(byId.get(c))} несовместимы.`,
            'Оставьте один из них.'
          )
        );
    for (const f of Object.keys(m.writes ?? {})) writers.set(f, [...(writers.get(f) ?? []), m]);
  }
  for (const [f, list] of writers) {
    if (list.length > 1 && !merges[f])
      ds.push(
        diag(
          'module.writers',
          `${at(list[1])}.writes.${f}`,
          `Поле «${f}» независимо пишут ${list.map(name).join(' и ')}.`,
          'Объявите, как объединять их вклады, или оставьте одного писателя.'
        )
      );
    for (const m of list.slice(1))
      if (m.writes[f] !== list[0].writes[f])
        ds.push(units(`${at(m)}.writes.${f}`, f, m.writes[f], list[0].writes[f], name(m), name(list[0])));
  }
  const edges = [],
    phase = m => PHASES.indexOf(m.phase ?? 'dynamics');
  for (const m of modules)
    for (const [f, r] of Object.entries(m.reads ?? {})) {
      const read = typeof r === 'string' ? { unit: r, from: 'last' } : { from: 'last', ...r };
      for (const s of writers.get(f) ?? []) {
        if (read.unit !== undefined && s.writes[f] !== read.unit)
          ds.push(units(`${at(m)}.reads.${f}`, f, read.unit, s.writes[f], name(m), name(s)));
        // у поля с объявленным объединением «сейчас» значит «накоплено предыдущими фазами»
        if (merges[f]) {
          edges.push({ from: s.id, to: m.id, field: f, now: read.from === 'now' && phase(s) < phase(m) });
          continue;
        }
        if (read.from === 'now' && s !== m && phase(s) > phase(m))
          ds.push(
            diag(
              'module.late',
              `${at(m)}.reads.${f}`,
              `Закон ${name(m)} читает «${f}» этого такта, но ${name(s)} считает его позже.`,
              'Читайте значение прошлого такта.'
            )
          );
        edges.push({ from: s.id, to: m.id, field: f, now: read.from === 'now' });
      }
      if (read.from === 'now' && !read.still && !writers.has(f))
        ds.push(
          diag(
            'module.source',
            `${at(m)}.reads.${f}`,
            `Закон ${name(m)} ждёт «${f}», но его никто не считает.`,
            'Подключите закон, который даёт это поле.'
          )
        );
    }
  // мгновенные зависимости обязаны быть без циклов: порядок строится выбором закона, которому больше нечего ждать
  const now = edges.filter(e => e.now),
    left = new Map(modules.map(m => [m.id, now.filter(e => e.to === m.id).length])),
    order = [],
    ready = modules.filter(m => !left.get(m.id)).map(m => m.id);
  while (ready.length) {
    ready.sort((a, b) => phase(byId.get(a)) - phase(byId.get(b)) || (a < b ? -1 : 1));
    const id = ready.shift();
    order.push(id);
    for (const e of now)
      if (e.from === id) {
        left.set(e.to, left.get(e.to) - 1);
        if (!left.get(e.to)) ready.push(e.to);
      }
  }
  if (order.length < byId.size) {
    const loop = cycle(
      now,
      [...byId.keys()].filter(k => !order.includes(k))
    );
    ds.push(
      diag(
        'module.cycle',
        `${path}.${loop[0].to}.reads.${loop[0].field}`,
        `Цикл без задержки: ${loop.map(e => `${name(byId.get(e.from))} —${e.field}→ ${name(byId.get(e.to))}`).join(', ')}.`,
        'Пусть хотя бы один из них читает значение прошлого такта.'
      )
    );
  }
  return { ok: !ds.some(d => d.severity === 'error'), order, edges, diagnostics: ds };
}
const units = (path, f, a, b, x, y) =>
  diag(
    'module.units',
    path,
    `«${f}»: ${x} понимает его в «${a || 'числах'}», а ${y} — в «${b || 'числах'}».`,
    'Приведите к одной единице.'
  );
/** Один цикл среди ещё не упорядоченных законов — чтобы показать путь конфликта. */
function cycle(edges, ids) {
  const inside = new Set(ids),
    from = id => edges.find(e => e.to === id && inside.has(e.from)),
    seen = [];
  let id = ids.find(from);
  while (!seen.includes(id)) {
    seen.push(id);
    id = from(id).from;
  }
  const out = [];
  let k = id;
  do {
    const e = from(k);
    out.unshift(e);
    k = e.from;
  } while (k !== id);
  return out;
}

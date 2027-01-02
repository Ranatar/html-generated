// Таблицы и отчёт. CSV в длинном виде: одна строка — одно значение; UTF-8, запятая, десятичная точка.
import { METRICS, seriesIn, valueOf } from '../history/recorder.js';
import { SERIES_COLUMNS, seriesRows, summarize, paramLabel, OUTCOMES } from '../history/series.js';
import { firstDivergence } from '../history/compare.js';
import { unitOf, isActive, PROFILES, PARAMS } from '../laws/params.js';
import { KINDS } from '../core/world.js';

/** Экранирование и защита от формул: строка, начинающаяся с =, +, −, @ или табуляции, получает апостроф. */
export function cell(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
const csv = (head, rows) => '\uFEFF' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';

export const METRIC_COLUMNS = [
  'branch_id',
  'branch_name',
  'tick',
  'time',
  'body_id',
  'body_name',
  'metric',
  'unit',
  'value',
];
/** @param frame проекция, @param series Map(ветвь → {list}) */
export function metricsCsv(frame, series) {
  const rows = [],
    names = new Map(frame.bodies.map(b => [b.id, b.name]));
  for (const b of frame.branches)
    for (const s of series.get(b.id)?.list ?? []) {
      for (const [id, m] of Object.entries(METRICS)) {
        const unit = unitOf(frame.profile, m.unit);
        if (!m.own) {
          if (s[id] !== null && s[id] !== undefined) rows.push([b.id, b.name, s.tick, s.t, '', '', id, unit, s[id]]);
          continue;
        }
        for (const body of Object.keys(s.own ?? {})) {
          const v = valueOf(s, id, body);
          if (v !== null) rows.push([b.id, b.name, s.tick, s.t, body, names.get(body) ?? '', id, unit, v]);
        }
      }
    }
  // величины тел внутри областей: ID тела — с приставкой области
  for (const b of frame.branches)
    for (const d of frame.cosmos?.domains ?? [])
      for (const s of seriesIn(series.get(b.id)?.list ?? [], d.id)) {
        for (const [id, m] of Object.entries(METRICS)) {
          const unit = unitOf(d.profile, m.unit);
          if (!m.own) {
            if (!m.cosmic && s[id] !== null && s[id] !== undefined)
              rows.push([b.id, b.name, s.tick, s.t, d.id, d.name, id, unit, s[id]]);
            continue;
          }
          for (const body of Object.keys(s.own ?? {})) {
            const v = valueOf(s, id, body);
            if (v !== null)
              rows.push([
                b.id,
                b.name,
                s.tick,
                s.t,
                `${d.id}/${body}`,
                d.list?.find(x => x.id === body)?.name ?? '',
                id,
                unit,
                v,
              ]);
          }
        }
      }
  return csv(METRIC_COLUMNS, rows);
}
export const OBSERVATION_COLUMNS = [
  'branch_id',
  'instrument_id',
  'instrument_name',
  'kind',
  'signal_id',
  'emitted',
  'received',
  'delay',
  'distance',
  'value',
  'threshold',
  'gain',
];
export const observationsCsv = frame =>
  csv(
    OBSERVATION_COLUMNS,
    frame.instruments.flatMap(i =>
      i.log.map(r => [
        frame.branch,
        i.id,
        i.name,
        i.kind,
        r.signal,
        r.emitted,
        r.received,
        r.received - r.emitted,
        r.distance,
        r.value,
        r.threshold,
        r.gain ?? 1,
      ])
    )
  );

/** Серия: строка — один опыт, порядок задан планом. */
export const seriesCsv = (plan, rows) => csv(SERIES_COLUMNS, seriesRows(plan, rows));
/** Итог серии для отчёта: доля исходов с интервалом Уилсона. */
export const seriesReport = (plan, rows, num) =>
  `### Серия: ${OUTCOMES[plan.event]} к сроку ${num(plan.horizon)}\n\n${plan.noise === 'common' ? 'Зёрна у всех значений одни и те же.' : 'У каждого значения свои зёрна.'}\n\n${table(
    [paramLabel(plan.name), 'Опытов', 'Случилось', 'Доля', '95 % (Уилсон)', 'Сбоев'],
    summarize(plan, rows).map(s => [
      String(s.value ?? '—'),
      String(s.n),
      s.text ?? String(s.hits),
      num(s.share, 3),
      `${num(s.interval[0], 3)}–${num(s.interval[1], 3)}`,
      String(s.errors),
    ])
  )}`;

/** Внутри кода разметка не действует, кроме самой кавычки: она закрыла бы его. */
const code = s => String(s).replace(/`/g, '’').replace(/\s+/g, ' ');
const md = s =>
  String(s)
    .replace(/([|\\`*_<>[\]])/g, '\\$1')
    .replace(/\s+/g, ' ');
const table = (head, rows) =>
  `| ${head.join(' | ')} |\n|${head.map(() => '---').join('|')}|\n${rows.map(r => `| ${r.map(md).join(' | ')} |`).join('\n')}\n`;

/** Что из опыта выпало: остановленные ветви, сбои серии, опыты, которые не досчитаны. */
function exceptions(f, batch) {
  const out = [
    ...(f.halted ? [`Показанный мир остановлен: ${f.halted.message}`] : []),
    ...f.branches.filter(b => b.halted).map(b => `Ветвь «${b.name}» остановлена.`),
    ...(batch?.rows ?? [])
      .filter(r => ['error', 'stopped'].includes(r.outcome))
      .slice(0, 50)
      .map(r => `Серия, опыт ${r.run}, зерно ${r.seed}: ${r.outcome === 'error' ? r.error : 'не считался'}.`),
  ];
  return out.length ? out.map(x => `- ${md(x)}`).join('\n') : 'Не было: в выводы вошло всё, что посчитано.';
}
/** Отчёт об опыте: что задано, что предсказано, что вышло и чего отсюда нельзя заключить. */
export function report({ title, prediction, frame: f, series, hash, engine, units: u, num, describe, batch = null }) {
  const P = PROFILES[f.profile],
    last = id => {
      const l = series.get(id)?.list;
      return l?.[l.length - 1];
    };
  const branches = f.branches.map(b => {
    const s = last(b.id),
      d =
        b.parent && series.get(b.id) && series.get(b.parent)
          ? firstDivergence(series.get(b.parent).list, series.get(b.id).list, 'distance', 1e-6)
          : null;
    return [
      b.name,
      b.change ? `${b.change.label} × ${num(b.change.value)}` : b.parent ? `правок: ${b.changes}` : 'исходная',
      num(b.t, 5),
      num(s?.e, 4),
      num(s?.distance, 4),
      num(s?.drift, 2),
      !d ? '—' : d.tick === null ? 'не разошлась' : num(d.t, 4),
    ];
  });
  const single = f.branches.filter(b => b.parent && b.changes === 1).length,
    many = f.branches.filter(b => b.parent && b.changes > 1).length;
  return `# ${md(title || 'Опыт')}

Статус модели: ${P.status}. Профиль «${P.label}». ${P.note}

Сборка ${engine}, зерно \`${code(f.seed)}\`, такт ${f.step.num}/${f.step.den} ${u.T}. Хеш показанного мира: \`${hash}\`.

## Предсказание

${prediction ? md(prediction) : 'Не записано.'}

## Условия

${table(
  ['Закон', 'Значение', 'Единица'],
  P.params
    .filter(id => isActive(PARAMS[id], f.params))
    .map(id => [
      PARAMS[id].label,
      PARAMS[id].values?.[f.params[id]] ?? num(f.params[id], 6),
      unitOf(f.profile, PARAMS[id].unit),
    ])
)}
${
  f.laws?.length
    ? table(
        ['Закон из файла', 'Версия', 'Меняет', 'Действует с такта'],
        f.laws.map(l => [
          l.title,
          String(l.version),
          l.writes.map(x => ({ acceleration: 'ускорение', heating: 'нагрев' })[x]).join(', '),
          String(l.since),
        ])
      ) + '\n'
    : ''
}${
    f.gauges?.length
      ? table(
          ['Прибор из файла', 'Единица', 'Погрешность', 'Задержка'],
          f.gauges.map(g => [g.title, g.unit || '—', num(g.error, 4), num(g.delay, 4)])
        ) + '\n'
      : ''
  }${
    f.nested?.sims.length
      ? table(
          ['Вложенный мир', 'Хост', 'Темп', 'Состояние'],
          f.nested.sims.map(q => [q.name, q.hostName, num(q.rate, 4), q.why ?? q.phase])
        ) + '\n'
      : ''
  }${
    f.exotic?.length
      ? table(
          ['Форма на другом носителе', 'Вид', 'Узлов'],
          f.exotic.map(q => [q.name, q.kind, String(q.nodes.length)])
        ) + '\n'
      : ''
  }${
    f.cosmos
      ? table(
          ['Область', 'Место x', 'Профиль', 'Тел', 'Тактов на общий такт'],
          f.cosmos.domains.map(d => [
            d.name,
            d.x.map(v => num(v, 4)).join('; '),
            PROFILES[d.profile].label,
            String(d.bodies),
            `${d.per.num}/${d.per.den}`,
          ])
        ) +
        (f.cosmos.grid
          ? `\nСетка газа ${f.cosmos.grid.n} × ${f.cosmos.grid.n}, сторона ${num(f.cosmos.grid.size, 4)} ${u.L}.\n`
          : '')
      : ''
  }${table(
    ['Тело', 'Вид', `Масса, ${u.M}`, `Радиус, ${u.L}`],
    f.bodies
      .filter(b => !b.tracer)
      .slice(0, 100)
      .map(b => [b.name, KINDS[b.kind], num(b.m, 5), num(b.r, 4)])
  )}${f.dustCount ? `\nТрассеров: ${f.dustCount}.\n` : ''}
## Ветви

${table(['Ветвь', 'Изменено', `Досчитана до, ${u.T}`, 'e пары', `Расстояние пары, ${u.L}`, 'Дрейф энергии', `Расстояние разошлось при, ${u.T}`], branches)}
## События показанной ветви

${
  f.events.length
    ? f.events
        .slice(-100)
        .map(e => `- t = ${num(e.at?.t ?? e.time, 5)}: ${md(describe(e))}`)
        .join('\n')
    : 'Событий не было.'
}

${batch?.rows.length ? `## Серии\n\n${seriesReport(batch.plan, batch.rows, num)}\n` : ''}## Исключения

${exceptions(f, batch)}

## Что отсюда следует и чего не следует

- Повтор этого опыта на той же сборке обязан дать тот же хеш. На другой сборке или другом устройстве допустимы расхождения в последних знаках.
${single ? `- Ветвей с одной правкой: ${single}. Для них различие с родителем можно приписать этой правке.\n` : ''}${many ? `- Ветвей с несколькими правками: ${many}. Какая из правок вызвала различие, по ним сказать нельзя.\n` : ''}- Вывод относится к модели с перечисленными законами, а не к природе. Значения вне проверенного диапазона условий опыт не описывает.
`;
}

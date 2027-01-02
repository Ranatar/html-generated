// Большая серия (§12.3): план до трёх параметров, оценка до запуска, потоки, ход и итоги.
import { h, num, parseNum, plural, show, text, BRANCH_COLORS } from './dom.js';
import { app, ask, body, say, units, unitFor } from './app.js';
import { frameOf, openDialog } from './dialogs.js';
import { choice, field } from './forms.js';
import { end, number, table, wide, input } from './kit.js';
import { download, pictureOf } from './files.js';
import { cores, poolSize, runPool, stopPool, suggested } from './pool.js';
import { cellLabel, OUTCOMES, SERIES_LIMITS, STOP_RULES } from '../history/series.js';
import { METRICS } from '../history/recorder.js';
import { histogram } from '../history/stats.js';
import { GROUPS, isActive, PARAMS, PROFILES } from '../laws/params.js';
import { fit, paintChart } from '../view/chart.js';

const DEFAULT_RANGE = { lambda0: '0; 0,1; 0,5; 2' },
  n3 = x => num(x, 3);
/** Величины, у которых в этом мире есть смысл. */
const metricsOf = f =>
  Object.entries(METRICS)
    .filter(([, m]) => !m.hidden && (f.net ? m.net === f.net.kind : !m.net && (!m.cosmic || !!f.cosmos)))
    .map(([k, m]) => [k, m.label]);
const guess = f =>
  (f.net
    ? {
        idealism: 'common.settled',
        panpsychism: 'mind.parted',
        process: 'chain.renewed',
        information: 'packet.delivered',
        emergentism: 'group.noticed',
        holography: 'holo.blurred',
        agent: 'agent.arrived',
      }[f.net.kind]
    : f.cosmos
      ? f.params.branes === 'on'
        ? 'brane.touched'
        : f.params.quantum === 'on'
          ? 'quantum.jump'
          : 'structure.halo'
      : f.bodies.some(b => b.galaxy)
        ? 'galaxy.merged'
        : f.params.life === 'on'
          ? 'life.origin'
          : f.society
            ? 'group.vanished'
            : f.minds
              ? 'mind.parted'
              : f.params.evolution === 'on'
                ? 'star.supernova'
                : 'body.merged') ?? 'body.merged';

/** Серия начинается с показанного такта: он — исходный мир для каждого опыта. */
export function seriesDialog() {
  const f = app.frame,
    ids = PROFILES[f.profile].params.filter(k => isActive(PARAMS[k], f.params) && !PARAMS[k].fixed),
    axes = [],
    list = h('div'),
    plan = h('p', { class: 'preview' }),
    bodies = f.bodies.filter(b => !b.tracer).slice(0, 100);
  const groups = () =>
    Object.entries(GROUPS).map(([g, t]) => {
      const own = ids.filter(k => PARAMS[k].group === g);
      return own.length
        ? h(
            'optgroup',
            { label: t },
            own.map(k => h('option', { value: k }, PARAMS[k].label))
          )
        : null;
    });
  const addAxis = (name = '') => {
    if (axes.length >= SERIES_LIMITS.axes) return;
    const values = input(''),
      hint = h('p', { class: 'dim' }),
      sel = h(
        'select',
        { 'aria-label': `Параметр ${axes.length + 1}`, onchange: () => fill() },
        h('option', { value: '' }, 'не менять'),
        groups()
      ),
      a = {
        sel,
        get: () => {
          const p = PARAMS[sel.value];
          return {
            name: sel.value,
            values: values.value
              .split(/[;\s]+/)
              .filter(Boolean)
              .map(x => (p.values ? x : parseNum(x))),
          };
        },
      };
    const fill = () => {
      const p = PARAMS[sel.value];
      values.parentElement.hidden = !p;
      if (p) {
        values.value =
          DEFAULT_RANGE[sel.value] ??
          (p.values
            ? Object.keys(p.values).join('; ')
            : [0.5, 1, 2]
                .map(k => {
                  const v = Math.min(p.max, Math.max(p.min, f.params[sel.value] * k));
                  return num(p.int ? Math.round(v) : v, 4);
                })
                .filter((x, i, all) => all.indexOf(x) === i)
                .join('; '));
        text(
          hint,
          p.values
            ? `Возможны: ${Object.entries(p.values)
                .map(([k, v]) => `${k} (${v})`)
                .join(', ')}.`
            : `${p.effect} От ${num(p.min)} до ${num(p.max)}${p.unit ? ' ' + unitFor(p.unit) : ''}.`
        );
      } else text(hint, '');
      count();
    };
    a.el = h(
      'fieldset',
      {},
      h('legend', {}, `Параметр ${axes.length + 1}`),
      field('Что менять', '', sel),
      field('Значения', 'через точку с запятой', values),
      hint
    );
    values.addEventListener('input', () => count());
    axes.push(a);
    sel.value = ids.includes(name) ? name : '';
    list.append(a.el);
    show(more, axes.length < SERIES_LIMITS.axes);
    fill();
  };
  const more = h('button', { class: 'small', onclick: () => addAxis() }, 'Ещё один параметр');
  const seeds = number('20'),
    horizon = number('10'),
    event = choice(Object.entries(OUTCOMES), () => {}),
    noise = choice(
      [
        ['common', 'одни и те же у всех сочетаний'],
        ['separate', 'у каждого сочетания свои'],
      ],
      () => {}
    ),
    until = choice(Object.entries(STOP_RULES), () => {}),
    metric = choice([['', 'не записывать'], ...metricsOf(f)], () =>
      show(who.parentElement, !!METRICS[metric.value]?.own)
    ),
    who = choice(
      bodies.map(b => [b.id, b.name]),
      () => {}
    );
  const threads = number(String(suggested())),
    errors = number(''),
    seconds = number(''),
    memory = number('');
  if (body(app.selected)) who.value = app.selected;
  else who.value = f.bodies.find(b => b.climate)?.id ?? bodies[0]?.id ?? '';
  const opt = el => (el.value.trim() ? Math.round(parseNum(el.value)) : undefined);
  const build = () => {
    const on = axes.map(a => (a.sel.value ? a.get() : null)).filter(Boolean);
    return {
      axes: on,
      seeds: parseNum(seeds.value),
      horizon: parseNum(horizon.value),
      event: event.value,
      noise: noise.value,
      until: until.value,
      metric: metric.value || null,
      body: METRICS[metric.value]?.own ? who.value : null,
      threads: Math.max(0, Math.min(SERIES_LIMITS.threads, opt(threads) ?? 0)),
      maxErrors: opt(errors),
      seconds: opt(seconds),
      memory: opt(memory),
    };
  };
  let turn = 0;
  const count = async () => {
    const k = ++turn,
      r = await app.client.ask('batch.estimate', build());
    if (k !== turn) return;
    if (!r.ok || !Number.isFinite(r.estimate.ticks)) {
      text(plan, 'Заполните план, чтобы увидеть оценку.');
      return;
    }
    const e = r.estimate;
    text(
      plan,
      `Опытов ${e.runs} из ${SERIES_LIMITS.runs} возможных, тактов не больше ${num(e.ticks, 4)}. Памяти около ${e.memory} МиБ, место для строк — ${n3(e.storage)} КБ.`
    );
  };
  const d = frameOf(
    'Серия опытов',
    h(
      'p',
      {},
      `Каждый опыт начинается с показанного состояния (t = ${num(f.t, 4)}) и отличается зерном случайности. Ваш мир и его ветви не меняются.`
    ),
    f.cosmos?.grid
      ? h(
          'p',
          { class: 'dim' },
          f.tick === 0
            ? 'Мир ещё не начат, поэтому у каждого зерна будет и своя начальная неоднородность газа.'
            : 'Мир уже идёт: прошлое у всех опытов общее. Чтобы у каждого зерна был свой газ, начните серию с нулевого такта.'
        )
      : null,
    list,
    more,
    h('div', { class: 'two' }, field('Зёрен на сочетание', '', seeds), field('Считать до', units().T, horizon)),
    field('Какой исход ждём', '', event),
    h('div', { class: 'two' }, field('Зёрна', '', noise), field('Когда кончать опыт', '', until)),
    h('div', { class: 'two' }, field('Записать в конце', '', metric), field('Чья величина', '', who)),
    h(
      'details',
      {},
      h('summary', {}, 'Потоки и пределы'),
      field('Потоков', `у этого устройства ${cores()}`, threads),
      h('p', { class: 'dim' }, 'Итог от числа потоков не зависит. 0 — считать рядом с миром, медленнее.'),
      field('Остановить после стольких сбоев', 'пусто — не останавливать', errors),
      h('div', { class: 'two' }, field('Предел времени', 'с', seconds), field('Предел памяти', 'МиБ', memory))
    ),
    plan,
    end(
      () => d,
      'Запустить',
      async () => {
        const q = build(),
          r = await ask('batch.start', q);
        if (r.ok) {
          setTimeout(seriesView, 0);
          if (q.threads) runPool(q.threads);
          else stopPool();
        }
        return r;
      }
    )
  );
  d.addEventListener('input', count);
  d.addEventListener('change', count);
  openDialog(d);
  addAxis(ids.includes('lambda0') ? 'lambda0' : '');
  event.value = guess(f);
  show(who.parentElement, false);
  count();
}

const values = (b, v) => cellLabel(b.plan, v, x => num(x));
/** Кривые «ещё без события» ступенями. */
export function survivalSpec(b) {
  return {
    series: b.summary.slice(0, BRANCH_COLORS.length).map((s, i) => {
      const list = [];
      s.curve.forEach(([t, v], k) => {
        if (k) list.push({ t, v: s.curve[k - 1][1] });
        list.push({ t, v });
      });
      list.push({ t: b.plan.horizon, v: s.curve[s.curve.length - 1][1] });
      return { id: String(i), color: BRANCH_COLORS[i], active: true, list };
    }),
    value: p => p.v,
    label: `Доля миров, где «${OUTCOMES[b.plan.event]}» ещё не случилось`,
    unit: '',
    time: units().T,
    now: null,
    hover: null,
    span: 1,
  };
}
const bars = bins => {
  const top = Math.max(1, ...bins.map(x => x.n));
  return h(
    'div',
    { class: 'bars', role: 'img', 'aria-label': 'Гистограмма разностей' },
    bins.map(x =>
      h('span', { title: `${n3(x.from)}…${n3(x.to)}: ${x.n}` }, h('i', { style: `height:${(100 * x.n) / top}%` }))
    ),
    h('small', {}, n3(bins[0].from)),
    h('small', {}, n3(bins[bins.length - 1].to))
  );
};

/** Ход и итог серии: обновляется, пока окно открыто. */
export function seriesView() {
  const head = h('p', {}),
    bar = h('i'),
    sums = h('div'),
    key_ = h('p', { class: 'keyline' }),
    canvas = h('canvas', { class: 'chart small-chart' }),
    rows = h('details', {}, h('summary', {}, 'Все опыты')),
    box = h('div', { class: 'scroll tall' }),
    pairs = h('details', {}, h('summary', {}, 'Сравнить два сочетания попарно')),
    pairBox = h('div');
  const pause = h('button', {
      onclick: async () => {
        const b = app.frame.batch;
        await ask('batch.pause', { on: !b.paused });
        if (b.paused && !b.finished && b.plan.total > b.done && !poolSize()) runPool(b.threads || suggested());
      },
    }),
    stop = h(
      'button',
      {
        onclick: async () => {
          stopPool();
          await ask('batch.stop');
        },
      },
      'Прервать'
    ),
    again = h(
      'button',
      {
        onclick: () => {
          d.close();
          stopPool();
          seriesDialog();
        },
      },
      'Новая серия'
    );
  const csv = h(
      'button',
      {
        onclick: async () => {
          const r = await ask('batch.csv');
          if (r.ok) download('seriya.series.csv', r.text, 'text/csv');
        },
      },
      'Таблица CSV'
    ),
    file = h(
      'button',
      {
        class: 'primary',
        onclick: async () => {
          const r = await ask('batch.file');
          if (r.ok) {
            download('seriya.series.json', r.text);
            say('Серия сохранена: план, исходные строки и хеши. Незаконченную можно продолжить из файла.');
          }
        },
      },
      'Файл серии'
    ),
    png = h('button', { class: 'small', onclick: () => pictureOf(app.frame.batch, 'png') }, 'Кривые PNG'),
    svg = h('button', { class: 'small', onclick: () => pictureOf(app.frame.batch, 'svg') }, 'SVG');
  const spread = h('details', {}, h('summary', {}, 'Распределение величины')),
    spreadBox = h('div');
  spread.append(spreadBox);
  spread.addEventListener('toggle', () => {
    key = '';
    draw();
  });
  rows.append(box);
  pairs.append(pairBox);
  let key = '',
    asked = null;
  const d = frameOf(
    'Серия опытов',
    head,
    h('div', { class: 'bar' }, bar),
    sums,
    canvas,
    key_,
    h('div', { class: 'row' }, png, svg),
    spread,
    pairs,
    rows,
    h(
      'p',
      { class: 'dim' },
      '«Обычно» — медиана по всем опытам, включая те, что исхода не дождались. Интервал — 95 % по Уилсону. Если исход не случился ни разу, это значит только «не наблюдался до срока», а не «невозможен».'
    ),
    h('div', { class: 'row end' }, stop, pause, again, csv, file)
  );
  const share = s =>
      s.share === null
        ? '—'
        : h(
            'span',
            { class: 'share' },
            h('i', { style: `left:${100 * s.interval[0]}%;width:${100 * (s.interval[1] - s.interval[0])}%` }),
            h('b', { style: `left:${100 * s.share}%` }),
            h('span', { class: 'share-text' }, `${n3(100 * s.share)} %`)
          ),
    at = (v, b) => (v === null ? `позже ${num(b.plan.horizon)}` : n3(v));
  function buildPairs(b) {
    if (b.plan.cells.length < 2 || b.plan.noise !== 'common') {
      pairBox.replaceChildren(
        h(
          'p',
          { class: 'dim' },
          b.plan.cells.length < 2
            ? 'Для сравнения нужны хотя бы два сочетания.'
            : 'У сочетаний разные зёрна: сравнивать опыты попарно нельзя.'
        )
      );
      return;
    }
    const opts = b.plan.cells.map((c, i) => [String(i), values(b, c)]),
      x = choice(opts, () => tell()),
      y = choice(opts, () => tell()),
      what = choice(
        [
          ['event', 'случился ли исход'],
          ['time', 'когда случился'],
          ...(b.plan.metric ? [['metric', METRICS[b.plan.metric].label]] : []),
        ],
        () => tell()
      ),
      out = h('div');
    y.value = '1';
    const tell = async () => {
      const r = (
        await app.client.ask('batch.paired', { a: b.plan.cells[x.value], b: b.plan.cells[y.value], what: what.value })
      ).paired;
      if (!r?.ok) {
        out.replaceChildren(h('p', { class: 'dim' }, r?.why ?? 'Данных нет.'));
        return;
      }
      out.replaceChildren(
        h(
          'p',
          {},
          r.n
            ? `Пар ${r.n}${r.lost ? `, без пары ${r.lost}` : ''}. Второе минус первое: в среднем ${n3(r.mean)}${r.interval ? `, 95 % от ${n3(r.interval[0])} до ${n3(r.interval[1])}` : ''}. Больше в ${r.up}, меньше в ${r.down}, поровну в ${r.equal}.`
            : 'Общих опытов пока нет.'
        ),
        r.n && r.interval
          ? h(
              'p',
              { class: 'dim' },
              r.interval[0] > 0 || r.interval[1] < 0
                ? 'Интервал не накрывает ноль: разность видна на этих зёрнах.'
                : 'Интервал накрывает ноль: разность не установлена.'
            )
          : '',
        r.bins.length ? bars(r.bins) : ''
      );
    };
    asked = tell;
    pairBox.replaceChildren(field('Первое', '', x), field('Второе', '', y), field('Что сравнить', '', what), out);
    tell();
  }
  const draw = async () => {
    const b = app.frame.batch;
    if (!b) return;
    bar.style.width = `${(100 * b.done) / b.plan.total}%`;
    text(
      head,
      `Исход «${OUTCOMES[b.plan.event]}» за ${num(b.plan.horizon)} ${units().T}. ${b.closed ? `${b.closed} Посчитано ${b.summary.reduce((s, x) => s + x.runs - x.stopped, 0)} из ${b.plan.total}` : b.finished ? `Готово: ${b.done}` : b.stopped ? `Прервано: ${b.done} из ${b.plan.total}` : `${b.paused ? 'На паузе' : b.threads ? `Считают ${b.threads} ${plural(b.threads, 'поток', 'потока', 'потоков')}` : 'Считаю'}: ${b.done} из ${b.plan.total}${b.eta ? `, осталось не больше ${num(Math.ceil(b.eta), 3)} с` : ''}`}.`
    );
    show(pause, !(b.finished || b.stopped));
    show(stop, !(b.finished || b.stopped));
    show(again, b.finished || b.stopped);
    text(pause, b.paused ? 'Продолжить' : 'Пауза');
    csv.disabled = file.disabled = !b.done;
    const k = b.id + ':' + b.done + b.finished;
    if (k === key) return;
    if (!key.startsWith(b.id + ':')) buildPairs(b);
    else if (pairs.open) asked?.();
    key = k;
    sums.replaceChildren(
      table(
        [
          b.plan.axes.length ? 'Сочетание' : 'Мир',
          'Опытов',
          'Случилось',
          'Доля',
          '95 % от и до',
          `Обычно при, ${units().T}`,
          'Четверть — три четверти',
          ...(b.plan.metric ? [METRICS[b.plan.metric].label, 'Разброс'] : []),
          'Сбоев',
        ],
        b.summary.map(s => [
          values(b, s.values),
          String(s.n),
          s.text ?? String(s.hits),
          share(s),
          `${n3(100 * s.interval[0])}–${n3(100 * s.interval[1])} %`,
          s.n ? at(s.late ? null : s.median, b) : '—',
          s.n ? `${at(s.quartiles[0], b)} — ${at(s.quartiles[1], b)}` : '—',
          ...(b.plan.metric
            ? [num(s.mean, 4), s.spread ? `${n3(s.spread[0])}…${n3(s.spread[s.spread.length - 1])}` : '—']
            : []),
          String(s.errors),
        ])
      )
    );
    const q = fit(canvas);
    if (q) {
      q.g.clearRect(0, 0, q.W, q.H);
      paintChart(q.g, q.W, q.H, survivalSpec(b));
    }
    key_.replaceChildren(
      ...b.summary
        .slice(0, BRANCH_COLORS.length)
        .map((s, i) =>
          h('span', {}, h('i', { class: 'swatch', style: `background:${BRANCH_COLORS[i]}` }), values(b, s.values))
        ),
      b.summary.length > BRANCH_COLORS.length
        ? h('span', { class: 'dim' }, `показаны первые ${BRANCH_COLORS.length}`)
        : ''
    );
    show(spread, !!b.plan.metric);
    if (spread.open && b.plan.metric) {
      const r = await ask('batch.rows'),
        own = v =>
          r.rows
            .filter(
              x =>
                x.metric !== null &&
                !['error', 'stopped'].includes(x.outcome) &&
                (x.values ?? [x.value]).every((y, i) => y === (v[i] ?? null))
            )
            .map(x => x.metric),
        all = r.rows.map(x => x.metric).filter(x => x !== null);
      if (all.length) {
        const range = [Math.min(...all), Math.max(...all)];
        spreadBox.replaceChildren(
          h(
            'p',
            { class: 'dim' },
            `${METRICS[b.plan.metric].label} в конце опыта. Границы столбцов у всех сочетаний одни.`
          ),
          ...b.plan.cells.slice(0, 12).map(c => {
            const list = own(c);
            return h(
              'div',
              {},
              h('p', { class: 'sub' }, `${values(b, c)}: ${list.length}`),
              list.length ? bars(histogram(list, { range })) : ''
            );
          })
        );
      }
    }
    if (rows.open) {
      const r = await ask('batch.rows');
      if (r.ok)
        box.replaceChildren(
          table(
            ['№', 'Сочетание', 'Зерно', 'Исход', 'Когда', 'Хеш'],
            r.rows.map(x => [
              String(x.run),
              values(b, x.values ?? [x.value]),
              x.seed,
              {
                event: 'случилось',
                none: `не наблюдалось до ${num(b.plan.horizon)}`,
                error: `сбой: ${x.error}`,
                stopped: 'не считался',
              }[x.outcome],
              num(x.t, 4),
              h('code', {}, (x.hash ?? '').slice(0, 8)),
            ])
          )
        );
    }
  };
  rows.addEventListener('toggle', () => {
    key = '';
    draw();
  });
  // закрытый раздел не обновляется, поэтому пересчитывается при раскрытии
  pairs.addEventListener('toggle', () => {
    if (pairs.open) asked?.();
  });
  app.listeners.add(draw);
  openDialog(wide(d)).addEventListener('close', () => app.listeners.delete(draw));
  draw();
}
export const openSeries = () => (app.frame.batch && !app.frame.batch.stopped ? seriesView() : seriesDialog());

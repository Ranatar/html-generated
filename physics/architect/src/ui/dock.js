// Нижняя часть: управление временем, дорожки ветвей, график, диаграммы, сравнение, хроника.
import { h, $, num, fixed, text, show, BRANCH_COLORS } from './dom.js';
import { app, ask, refresh, colorOf, dashOf, units, unitFor, nameOf } from './app.js';
import { act, SPEEDS } from './actions.js';
import { createChart, fit, at } from '../view/chart.js';
import { DIAGRAMS, paintDiagram } from '../view/diagrams.js';
import { METRICS, valueOf } from '../history/recorder.js';
import { firstDivergence } from '../history/compare.js';
import { buildJournal } from './journal-view.js';
import { describe } from './journal.js';
import { choice } from './forms.js';
import { PARAMS } from '../laws/params.js';
import { COMPONENTS } from '../laws/components.js';

const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs) => {
  const e = document.createElementNS(SVG, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
};
const ROW = matchMedia('(pointer: coarse)').matches ? 44 : 26,
  QUIET =
    /^(stream\.persuaded|chain\.replaced|packet\.sent|level\.measured|group\.observed|net\.|life\.(line|vanished)|message\.(sent|received|missed)|claim\.made|task\.started|tracer\.captured|structure\.(star|barren|died|planets))$/;
/** Допуск «первого расхождения»: больше ошибки счёта, меньше любого заметного отличия. */
const TOLERANCE = 1e-6;
const NEXT = {
  '': ['Считать до…', []],
  nest: ['остановки вложенного мира', ['nest.slowed', 'nest.exhausted', 'nest.halted', 'nest.ended']],
  answer: ['ответа из вложенного мира', ['nest.answered']],
  form: ['перемены формы', ['form.lost', 'form.copied', 'form.shrunk', 'form.strained']],
  common: ['перемены общей вещи', ['common.settled', 'common.conflict', 'common.lost']],
  packet: ['судьбы сообщения', ['packet.delivered', 'packet.dropped']],
  whole: ['распознания коллектива', ['group.noticed', 'group.faded']],
  chain: ['полной замены частей', ['chain.renewed']],
  agent: ['прихода или тупика агента', ['agent.arrived', 'agent.stuck']],
  gate: ['выхода из червоточины', ['gate.left', 'gate.returned', 'gate.lost']],
  brane: ['касания слоёв', ['brane.touched']],
  jump: ['скачка геометрии', ['quantum.jump']],
  any: [
    'любого события',
    [
      'brane.touched',
      'quantum.jump',
      'gate.entered',
      'gate.left',
      'gate.returned',
      'gate.lost',
      'common.settled',
      'common.conflict',
      'common.lost',
      'chain.renewed',
      'packet.delivered',
      'packet.dropped',
      'group.noticed',
      'group.faded',
      'holo.blurred',
      'holo.clear',
      'agent.arrived',
      'agent.stuck',
      'star.giant',
      'star.supernova',
      'star.collapsed',
      'star.whitedwarf',
      'star.born',
      'body.merged',
      'galaxy.encounter',
      'galaxy.merged',
      'galaxy.flyby',
      'climate.left',
      'climate.entered',
      'signal.received',
      'space.phase',
      'space.exit',
      'structure.halo',
      'channel.delivered',
      'channel.lost',
      'quasar.quenched',
      'life.origin',
      'life.extinct',
      'group.arose',
      'group.vanished',
      'society.ended',
      'front.hit',
      'mind.merged',
      'mind.parted',
      'task.done',
      'task.failed',
      'task.open',
    ],
  ],
  star: ['перемены звезды', ['star.giant', 'star.supernova', 'star.collapsed', 'star.whitedwarf', 'star.born']],
  hit: ['столкновения', ['body.merged']],
  climate: ['перемены климата', ['climate.left', 'climate.entered']],
  galaxy: ['исхода встречи галактик', ['galaxy.merged', 'galaxy.flyby']],
  signal: ['показания прибора', ['signal.received']],
  space: ['смены фазы', ['space.phase', 'space.exit']],
  halo: ['нового гало', ['structure.halo']],
  parcel: ['доставки посылки', ['channel.delivered', 'channel.lost']],
  life: ['зарождения или вымирания', ['life.origin', 'life.extinct']],
  claim: ['вывода о гипотезе', ['claim.confirmed', 'claim.refuted']],
  society: ['судьбы группы', ['group.arose', 'group.vanished', 'society.ended', 'front.hit']],
  mind: ['слияния или распада субъекта', ['mind.merged', 'mind.parted']],
  task: ['конца задания', ['task.done', 'task.failed', 'task.open']],
};

const FIELDS = { m: 'масса', r: 'радиус', x: 'положение', v: 'скорость' };
/** Что именно изменено в ветви словами: параметр со значением, тело с полем, прочее — именем команды. */
function changesText(b) {
  if (!b.edits?.length) return 'ничего';
  const words = b.edits
    .slice(0, 3)
    .map(q =>
      q.what === 'param'
        ? `${PARAMS[q.id]?.label ?? q.id}: ${PARAMS[q.id]?.values?.[q.value] ?? num(q.value)}`
        : q.what === 'body'
          ? `${nameOf(q.id)}: ${q.fields.map(f => FIELDS[f] ?? COMPONENTS[f]?.label.toLowerCase() ?? f).join(', ')}`
          : (COMMANDS[q.id] ?? 'другая правка')
    );
  return words.join('; ') + (b.changes > 3 ? `; всего правок: ${b.changes}` : '');
}
const COMMANDS = {
  'body.add': 'добавлено тело',
  'body.remove': 'удалено тело',
  'body.impulse': 'импульс',
  'net.add': 'добавлен узел',
  'net.remove': 'удалён узел',
  'domain.add': 'добавлена область',
  'domain.remove': 'удалена область',
};

/** Тело, чья величина показана: выбранное, а если у него её нет — первое подходящее. */
function subject() {
  const m = METRICS[app.metric];
  if (!m.own) return null;
  const list = app.series.get(app.frame.branch)?.list ?? [],
    last = list[list.length - 1]?.own ?? {},
    has = id => id && list.some(s => s.own?.[id]?.[m.own] !== undefined);
  return has(app.selected)
    ? app.selected
    : (Object.keys(last).find(id => last[id][m.own] !== undefined) ?? app.selected);
}
const LOG_SCALE = new Set(['luminosity', 'flux']);
/** Всё, что нужно для графика выбранной величины: им же пользуется выгрузка картинок. */
const TOPICS = [
  ['flux', 'Поток по записям группы', ''],
  ['place', 'Температура по записям группы', 'K'],
];
/** Записи своей группы для графика: запрашиваются, когда их стало больше. */
const innerLog = { key: '', list: [] };
async function pullInner(f) {
  const k = `${f.gen}|${f.branch}|${f.tick < (innerLog.tick ?? 0) ? f.tick : ''}|${f.inner.records}`;
  if (k === innerLog.key || !f.inner.alive) return;
  innerLog.key = k;
  innerLog.tick = f.tick;
  const r = await app.client.ask('archive', { group: 'self' });
  if (r.ok) {
    innerLog.list = r.group.archive;
    refresh();
  }
}
/** Закрытая роль видит графиком только свои измерения. */
function ownSpec(f) {
  if (f.inner) {
    const [topic, what, unit] = TOPICS.find(([k]) => k === app.innerTopic) ?? TOPICS[0],
      rs = innerLog.list.filter(r => r.topic === topic && !r.missed && r.value !== null),
      who = [...new Set(rs.map(r => r.aboutName))];
    return {
      series: who.map((w, i) => ({
        id: w,
        color: BRANCH_COLORS[i % BRANCH_COLORS.length],
        active: true,
        list: rs
          .filter(r => r.aboutName === w)
          .map(r => ({ t: r.event, v: r.value }))
          .sort((a, b) => a.t - b.t),
      })),
      value: p => p.v,
      rawUnit: '',
      unit,
      label: `${what}${who.length ? `: ${who.join(', ')}` : ' — записей ещё нет'}`,
      span: 0.01,
      log: false,
      now: f.t,
      hover: app.hoverTime,
      time: units().T,
      least: (20 * f.step.num) / f.step.den,
    };
  }
  const tracks = Object.entries(f.study?.tracks ?? {}),
    axis = 'xyz'.indexOf(app.studyAxis ?? 'x');
  return {
    series: tracks.map(([id, list], i) => ({
      id,
      color: BRANCH_COLORS[i % BRANCH_COLORS.length],
      active: true,
      list: list.map(r => ({ t: r[0], v: r[1 + axis] })),
    })),
    value: p => p.v,
    rawUnit: 'L',
    unit: units().L,
    label: tracks.length ? `Координата ${'xyz'[axis]}: ${tracks.map(([id]) => id).join(', ')}` : 'Измерений пока нет',
    span: 0.01,
    log: false,
    now: f.t,
    hover: app.hoverTime,
    time: units().T,
    least: (20 * f.step.num) / f.step.den,
  };
}
const gaugeUnit = f => (app.metric === 'gauge' ? f.gauges[0]?.unit : undefined);
export function chartSpec() {
  const f = app.frame;
  if (f.sealed) return ownSpec(f);
  const m = METRICS[app.metric],
    who = subject();
  const series = f.branches
    .map(b => ({
      id: b.id,
      color: colorOf(b.id),
      active: b.id === f.branch,
      dash: dashOf(b.id),
      list: app.series.get(b.id)?.list ?? [],
    }))
    .sort((a, b) => a.active - b.active);
  return {
    series,
    value: s => valueOf(s, app.metric, who),
    rawUnit: gaugeUnit(f) ?? m.unit,
    unit: unitFor(gaugeUnit(f) ?? m.unit),
    label: (app.metric === 'gauge' && f.gauges[0] ? f.gauges[0].title : m.label) + (who ? `: ${nameOf(who)}` : ''),
    span: m.span,
    log: LOG_SCALE.has(app.metric),
    now: f.t,
    hover: app.hoverTime,
    time: units().T,
    least: (20 * f.step.num) / f.step.den,
  };
}

export function buildDock() {
  const root = $('#dock');
  const play = h('button', { class: 'primary play', id: 'play', onclick: () => act('play') }),
    one = h('button', { id: 'one', onclick: () => act('step'), title: 'Один такт (.)' }, 'Такт');
  const speed = h('select', {
    id: 'speed',
    'aria-label': 'Скорость просмотра',
    onchange: () => {
      app.speed = Number(speed.value);
      ask('speed', { value: app.speed });
    },
  });
  const next = choice(
    Object.entries(NEXT).map(([k, v]) => [k, v[0]]),
    k => {
      if (k) ask('until', { kinds: NEXT[k][1] });
      next.value = '';
    },
    { 'aria-label': 'Считать до события', id: 'until' }
  );
  const clock = h('span', { class: 'clock', role: 'timer', 'aria-live': 'off' }),
    rate = h('span', { class: 'dim' });
  const liveBtn = h('button', { class: 'small', onclick: () => ask('seek', { tick: null }) }, 'К настоящему'),
    branchBtn = h('button', { class: 'small', onclick: () => ask('fork', { tick: app.frame.tick }) }, 'Ветвь отсюда'),
    back = h(
      'button',
      { class: 'small', id: 'undo', title: 'Открыть ветвь до последней правки (Ctrl + Z)', onclick: () => act('undo') },
      'Вернуть'
    );
  const stops = h('input', { type: 'checkbox', checked: true, onchange: () => ask('stops', { on: stops.checked }) });
  const names = h('div', { class: 'names' }),
    lanes = svg('svg', { class: 'lanes', role: 'img', 'aria-label': 'Дорожки ветвей по модельному времени' }),
    rails = h('div', { class: 'rails' }, names, lanes);
  const slider = h('input', { type: 'range', min: 0, step: 1, class: 'sr', 'aria-label': 'Время в активной ветви' });
  const tabs = h(
    'div',
    { class: 'seg', role: 'tablist' },
    [
      ['chart', 'График'],
      ['diagram', 'Диаграммы'],
      ['table', 'Сравнение'],
      ['log', 'Хроника'],
    ].map(([k, l]) =>
      h(
        'button',
        {
          role: 'tab',
          'data-tab': k,
          onclick: () => {
            app.dockTab = k;
            if (k === 'table' && app.frame.branches.length > 1) app.guide.compared = true;
            refresh(true);
          },
        },
        l
      )
    )
  );
  const metric = choice(
      [],
      v => {
        app.metric = v;
        refresh(true);
      },
      { 'aria-label': 'Величина' }
    ),
    diagram = choice(
      Object.entries(DIAGRAMS).map(([k, d]) => [k, d.label]),
      v => {
        app.diagram = v;
        refresh(true);
      },
      { 'aria-label': 'Диаграмма' }
    ),
    eye = choice(
      [],
      v => {
        app.observer = v;
        refresh(true);
      },
      { 'aria-label': 'Наблюдатель' }
    );
  const topic = choice(
    [
      ['flux', 'поток светила'],
      ['place', 'температура планет'],
    ],
    v => {
      app.innerTopic = v;
      refresh(true);
    },
    { 'aria-label': 'Что из архива' }
  );
  const axis = choice(
    [
      ['x', 'координата x'],
      ['y', 'координата y'],
      ['z', 'координата z'],
    ],
    v => {
      app.studyAxis = v;
      refresh(true);
    },
    { 'aria-label': 'Координата' }
  );
  /** Отсчёт сравнения: от общего начала или от первого события выбранного вида — оно могло случиться в ветвях в разное время. */
  const align = choice(
      [['', 'Совместить: от начала']],
      v => {
        app.align = v;
        aligned.clear();
        refresh(true);
      },
      { 'aria-label': 'Совместить ветви по событию', id: 'align' }
    ),
    aligned = new Map();
  let alignKey = '';
  const canvas = h('canvas', { class: 'chart' }),
    chart = createChart(canvas),
    pic = h('canvas', { class: 'chart' }),
    table = h('div', { class: 'scroll pane' });

  // перемотка: следующий запрос уходит только после ответа на предыдущий
  let wanted = null,
    seeking = false;
  async function seek(branch, tick) {
    wanted = { branch, tick };
    if (seeking) return;
    seeking = true;
    while (wanted) {
      const q = wanted;
      wanted = null;
      if (q.branch !== app.frame.branch) await ask('select', { branch: q.branch });
      await ask('seek', { tick: q.tick });
    }
    seeking = false;
  }
  const journal = buildJournal(seek);
  app.openCard = journal.openCard;
  const clear = h(
    'button',
    {
      class: 'small',
      onclick: () => ask('remove', { branch: app.frame.branch }),
      title: 'Удаляется только ветвь, от которой ничего не отходит',
    },
    'Удалить ветвь'
  );
  const fold = h(
    'button',
    {
      class: 'small',
      id: 'fold',
      'aria-label': 'Свернуть или развернуть историю',
      title: 'Свернуть или развернуть историю',
      'aria-expanded': 'true',
      onclick: () => {
        const on = root.classList.toggle('folded');
        fold.setAttribute('aria-expanded', String(!on));
        text(fold, on ? '▴' : '▾');
        window.dispatchEvent(new Event('resize'));
      },
    },
    '▾'
  );
  root.append(
    h(
      'div',
      { class: 'transport' },
      play,
      one,
      speed,
      next,
      clock,
      rate,
      liveBtn,
      branchBtn,
      back,
      clear,
      h('label', { class: 'check' }, stops, 'Останавливаться на событиях'),
      fold
    ),
    slider,
    h(
      'div',
      { class: 'dock-body' },
      rails,
      h(
        'div',
        { class: 'tray' },
        h('div', { class: 'tray-head' }, tabs, axis, topic, metric, align, diagram, eye),
        canvas,
        pic,
        table,
        journal.el
      )
    )
  );

  let scale = null,
    drag = null,
    backKey = '',
    canBack = false;
  const fromEvent = e => {
    const r = lanes.getBoundingClientRect();
    return { t: Math.max(0, (e.clientX - r.left - scale.L) / scale.k), row: Math.floor((e.clientY - r.top) / ROW) };
  };
  const perT = () => app.frame.step.den / app.frame.step.num;
  const toTick = (b, t) => {
    const q = app.frame.branches.find(x => x.id === b);
    const k = Math.round(t * perT());
    return k >= q.tick ? null : Math.max(0, k);
  };
  lanes.addEventListener('pointerdown', e => {
    const p = fromEvent(e),
      b = app.frame.branches[p.row];
    if (!b) return;
    drag = b.id;
    lanes.setPointerCapture(e.pointerId);
    seek(b.id, toTick(b.id, p.t));
  });
  lanes.addEventListener('pointermove', e => {
    if (drag) seek(drag, toTick(drag, fromEvent(e).t));
  });
  lanes.addEventListener('pointerup', () => {
    drag = null;
  });
  lanes.addEventListener('pointercancel', () => {
    drag = null;
  });
  slider.addEventListener('input', () => seek(app.frame.branch, Number(slider.value)));
  canvas.addEventListener('pointermove', e => {
    app.hoverTime = chart.timeAt(e.clientX - canvas.getBoundingClientRect().left);
    chart.draw(chartSpec());
  });
  canvas.addEventListener('pointerleave', () => {
    app.hoverTime = null;
    chart.draw(chartSpec());
  });
  canvas.addEventListener('click', () => {
    if (app.hoverTime !== null) seek(app.frame.branch, toTick(app.frame.branch, app.hoverTime));
  });

  function drawLanes(f) {
    const W = lanes.clientWidth || 300,
      L = 8,
      t1 = Math.max(1e-9, ...f.branches.map(b => b.t), (10 * f.step.num) / f.step.den),
      k = (W - L - 12) / t1;
    scale = { L, k };
    lanes.setAttribute('height', f.branches.length * ROW);
    const rowOf = Object.fromEntries(f.branches.map((b, i) => [b.id, i])),
      y = id => rowOf[id] * ROW + ROW / 2,
      X = t => L + t * k;
    const kids = [];
    for (const b of f.branches) {
      const t0 = b.forkTick / perT(),
        on = b.id === f.branch,
        c = colorOf(b.id),
        x0 = X(t0);
      if (b.parent)
        kids.push(
          svg('path', {
            d: `M${x0} ${y(b.parent)}C${x0} ${y(b.id) - 8} ${x0 + 1} ${y(b.id)} ${x0 + 9} ${y(b.id)}`,
            fill: 'none',
            stroke: c,
            'stroke-width': 1.5,
          })
        );
      kids.push(
        svg('line', {
          x1: b.parent ? x0 + 9 : x0,
          y1: y(b.id),
          x2: Math.max(X(b.t), b.parent ? x0 + 9 : x0),
          y2: y(b.id),
          stroke: c,
          'stroke-width': on ? 4 : 2,
          'stroke-linecap': 'butt',
          'stroke-dasharray': dashOf(b.id)?.join(' ') ?? 'none',
          opacity: on ? 1 : 0.65,
        })
      );
      kids.push(svg('circle', { cx: Math.max(X(b.t), b.parent ? x0 + 9 : x0), cy: y(b.id), r: on ? 4.5 : 3, fill: c }));
    }
    let lastX = -9;
    for (const e of f.events) {
      if (QUIET.test(e.kind)) continue;
      const x = X(e.at?.t ?? e.time);
      if (x - lastX < 3) continue;
      lastX = x;
      kids.push(
        svg('path', { d: `M${x} ${y(f.branch) - 9}l3 5h-6z`, fill: e.origin === 'law' ? '#e8ebf2' : colorOf(f.branch) })
      );
    }
    kids.push(
      svg('line', {
        x1: X(f.t),
        x2: X(f.t),
        y1: 0,
        y2: f.branches.length * ROW,
        stroke: '#e8ebf2',
        'stroke-width': 1,
        'stroke-dasharray': f.past ? '3 3' : 'none',
      })
    );
    lanes.replaceChildren(...kids);
  }

  const METHOD = {
    mean: 'среднее за период',
    sum: 'сумма за период',
    last: 'значение в момент отсчёта',
    max: 'наибольшее за период',
  };
  function drawAlign(f) {
    const ids = [
        ...new Set(f.events.filter(e => !QUIET.test(e.kind) && !e.kind.startsWith('task.')).map(e => e.kind)),
      ].slice(-30),
      k = f.gen + ids.join();
    if (k === alignKey || document.activeElement === align) return;
    alignKey = k;
    align.replaceChildren(
      h('option', { value: '' }, 'Совместить: от начала'),
      ...ids.map(x =>
        h(
          'option',
          { value: x },
          `Совместить по событию: ${describe(
            f.events.find(e => e.kind === x),
            nameOf
          ).slice(0, 50)}`
        )
      )
    );
    if (!ids.includes(app.align)) app.align = '';
    align.value = app.align;
  }
  /** Первое расхождение с совмещением считает исполнитель: там ряды целиком. */
  function splitOf(f, b, who) {
    if (!app.align)
      return firstDivergence(app.series.get(b.parent).list, app.series.get(b.id).list, app.metric, TOLERANCE, who);
    const k = `${b.id}|${app.align}|${app.metric}|${who}`,
      was = aligned.get(k),
      now = f.branches.map(x => x.tick).join();
    if (!was || (was.now !== now && performance.now() - was.at > 1000)) {
      aligned.set(k, { now, at: performance.now(), r: was?.r ?? null });
      app.client
        .ask('compare', { a: b.parent, b: b.id, metric: app.metric, tolerance: TOLERANCE, body: who, align: app.align })
        .then(r => {
          aligned.set(k, {
            now,
            at: performance.now(),
            r: r.ok ? { ...r.result, shift: r.shift } : { refused: r.diagnostics?.[0]?.message },
          });
          tableAt = 0;
          refresh();
        });
    }
    return was?.r ?? null;
  }
  const splitText = (d, b) =>
    !d
      ? '—'
      : d.refused
        ? h('span', { class: 'dim', title: d.refused }, 'события нет в одной из ветвей')
        : d.missing
          ? 'несравнимо: в одном из миров такой величины нет'
          : d.tick === null
            ? `нет (${d.common} общих отсчётов)`
            : h(
                'button',
                { class: 'small', onclick: () => seek(b.id, d.tick + (d.shift ?? 0)) },
                `t = ${num(d.t, 4)} ${units().T}${d.shift ? `, сдвиг ${num(d.shift / perT(), 3)}` : ''}`
              );
  function drawTable(f) {
    const q = f.t,
      who = subject(),
      m = METRICS[app.metric],
      lists = Object.fromEntries(f.branches.map(b => [b.id, app.series.get(b.id)?.list ?? []])),
      last = id => at(lists[id], q) ?? lists[id][lists[id].length - 1];
    table.replaceChildren(
      h(
        'table',
        { class: 'data' },
        h(
          'thead',
          {},
          h(
            'tr',
            {},
            [
              'Ветвь',
              'Изменено',
              'Разошлись',
              m.label,
              ...(f.net ? [] : f.cosmos && !f.domain ? ['ln a', 'Гало'] : ['e пары', 'Расстояние пары']),
              'Задание',
            ].map(x => h('th', {}, x))
          )
        ),
        h(
          'tbody',
          {},
          f.branches.map(b => {
            const s = last(b.id),
              d = b.parent && lists[b.id].length && lists[b.parent]?.length ? splitOf(f, b, who) : null;
            return h(
              'tr',
              { class: b.id === f.branch ? 'on' : '' },
              h('td', {}, h('i', { class: 'swatch', style: `background:${colorOf(b.id)}` }), b.name),
              h(
                'td',
                {},
                b.change ? `${b.change.label} × ${num(b.change.value)}` : b.parent ? changesText(b) : 'исходная'
              ),
              h('td', {}, splitText(d, b)),
              h('td', {}, num(s ? valueOf(s, app.metric, who) : null, 4)),
              (f.net ? [] : f.cosmos && !f.domain ? [s?.lnScale, s?.haloes ?? null] : [s?.e, s?.distance]).map(x =>
                h('td', {}, num(x, 4))
              ),
              h('td', { class: b.done ? 'good' : '' }, b.done ? 'выполнено' : 'нет')
            );
          })
        )
      ),
      h(
        'p',
        { class: 'dim' },
        `«Разошлись» — первое отличие от родительской ветви по величине «${m.label.toLowerCase()}»${who ? ` тела «${nameOf(who)}»` : ''} с допуском 10⁻⁶${app.align ? ', ветви совмещены по выбранному событию' : ''}. ${m.agg ? `Величина: ${METHOD[m.agg] ?? m.agg}. ` : ''}Остальное — на момент t = ${num(q, 4)} ${units().T}.`
      )
    );
  }

  let nameKey = '',
    tableAt = 0,
    genKey = '',
    metricKey = '',
    eyeKey = '';
  app.listeners.add(() => {
    const f = app.frame;
    if (!f || f.empty) return;
    const u = units();
    if (genKey !== f.gen + f.profile) {
      genKey = f.gen + f.profile;
      speed.replaceChildren(...SPEEDS.map(s => h('option', { value: String(s) }, `${num(s)} ${u.T} в секунду`)));
    }
    text(play, f.running ? 'Пауза' : 'Пуск');
    play.setAttribute('aria-pressed', String(f.running));
    if (speed.value !== String(app.speed)) speed.value = String(app.speed);
    text(clock, `t = ${fixed(f.t, 3)} ${u.T}`);
    text(
      rate,
      f.seeking
        ? 'ищу событие…'
        : f.running && f.rate > 0 && f.rate < f.speed * 0.9
          ? `успеваю ${num(f.rate, 2)} ${u.T}/с`
          : f.past
            ? 'просмотр прошлого'
            : `такт ${f.tick}`
    );
    const bk = `${f.gen}|${f.branch}|${f.eventCount}`;
    if (bk !== backKey) {
      backKey = bk;
      canBack = f.events.some(e => e.origin === 'author' && !e.kind.startsWith('task.'));
    }
    back.disabled = !canBack;
    show(liveBtn, f.past);
    show(
      clear,
      f.branches.length > 1 &&
        !!f.branches.find(b => b.id === f.branch)?.parent &&
        !f.branches.some(b => b.parent === f.branch)
    );
    if (stops.checked !== f.stopOnEvents) stops.checked = f.stopOnEvents;
    slider.max = f.headTick;
    if (document.activeElement !== slider) slider.value = f.tick;
    const nk = f.branches.map(b => b.id + b.name).join() + f.branch;
    if (nk !== nameKey) {
      nameKey = nk;
      names.replaceChildren(
        ...f.branches.map(b =>
          h(
            'button',
            {
              class: b.id === f.branch ? 'on' : '',
              'aria-pressed': String(b.id === f.branch),
              title: 'Двойной щелчок — переименовать',
              onclick: () => b.id !== app.frame.branch && ask('select', { branch: b.id }),
              ondblclick: () => {
                const s = prompt('Название ветви', b.name);
                if (s) ask('rename', { branch: b.id, name: s });
              },
            },
            h('i', { class: 'swatch', style: `background:${colorOf(b.id)}` }),
            b.name
          )
        )
      );
    }
    drawLanes(f);
    for (const o of next.options) {
      const only = {
          common: 'idealism',
          packet: 'information',
          whole: 'emergentism',
          chain: 'process',
          agent: 'agent',
        }[o.value],
        own_ = only
          ? f.net?.kind === only
          : o.value === 'gate'
            ? !!f.structures?.gates.length
            : o.value === 'brane'
              ? !!f.cosmos?.branes
              : o.value === 'jump'
                ? !!f.cosmos?.quantum
                : ['nest', 'answer'].includes(o.value)
                  ? !!f.nested
                  : o.value === 'form'
                    ? !!f.exotic?.length
                    : ['', 'any', 'task'].includes(o.value) || !f.net;
      o.hidden = o.disabled = !own_;
    }
    show(next, !f.sealed);
    show(branchBtn, true);
    show(axis, !!f.sealed && !!f.study && app.dockTab === 'chart');
    show(topic, !!f.inner && app.dockTab === 'chart');
    if (f.inner) pullInner(f);
    for (const t of tabs.children)
      show(t, !(f.sealed && ['diagram', 'table'].includes(t.dataset.tab)) && !(f.net && t.dataset.tab === 'diagram'));
    if (tabs.querySelector(`[data-tab="${app.dockTab}"]`)?.hidden) app.dockTab = 'chart';
    // величины, которых в этом мире нет, не предлагаются
    const cosmic = !!f.cosmos && !f.domain;
    const own = new Set(
        (app.series.get(f.branch)?.list ?? [])
          .slice(-1)
          .concat((app.series.get(f.branch)?.list ?? []).slice(0, 1))
          .flatMap(s => Object.values(s.own ?? {}).flatMap(o => Object.keys(o)))
      ),
      ids = Object.entries(METRICS)
        .filter(([k, m]) =>
          m.hidden || (f.net ? m.net !== f.net.kind : !!m.net)
            ? false
            : f.net
              ? true
              : cosmic || m.cosmic
                ? cosmic &&
                  m.cosmic &&
                  (app.series.get(f.branch)?.list ?? []).some(s => s[k] !== null && s[k] !== undefined)
                : m.own
                  ? own.has(m.own) || k === app.metric
                  : m.whole
                    ? (app.series.get(f.branch)?.list ?? []).some(s => s[k] !== null && s[k] !== undefined)
                    : f.pair || k === 'drift'
        )
        .map(([k]) => k),
      mk = ids.join();
    if (mk !== metricKey && document.activeElement !== metric) {
      metricKey = mk;
      metric.replaceChildren(...ids.map(k => h('option', { value: k }, METRICS[k].label)));
    }
    if (!f.sealed && !ids.includes(app.metric) && (app.series.get(f.branch)?.list.length ?? 0) > 0)
      app.metric = ids[0] ?? 'drift';
    if (metric.value !== app.metric) metric.value = app.metric;
    for (const o of diagram.options)
      o.hidden = o.disabled = cosmic ? !['shares', 'masses'].includes(o.value) : !!DIAGRAMS[o.value].cosmic;
    if (
      diagram.selectedOptions[0]?.disabled ||
      (cosmic !== !!(DIAGRAMS[app.diagram].cosmic || app.diagram === 'masses') && cosmic)
    )
      app.diagram = cosmic ? (f.params.expansion === 'lcdm' ? 'shares' : 'masses') : 'hr';
    if (diagram.value !== app.diagram) diagram.value = app.diagram;
    const pulsing = app.dockTab === 'diagram' && app.diagram === 'pulses',
      ek = f.bodies
        .filter(b => !b.tracer)
        .map(b => b.id + b.name)
        .join();
    if (pulsing && ek !== eyeKey) {
      eyeKey = ek;
      eye.replaceChildren(
        h('option', { value: '' }, 'Далёкий наблюдатель'),
        ...f.bodies
          .filter(b => !b.tracer)
          .slice(0, 60)
          .map(b => h('option', { value: b.id }, b.name))
      );
      eye.value = app.observer ?? '';
    }
    for (const t of tabs.children) t.setAttribute('aria-selected', String(t.dataset.tab === app.dockTab));
    show(canvas, app.dockTab === 'chart');
    show(pic, app.dockTab === 'diagram');
    show(table, app.dockTab === 'table');
    show(journal.el, app.dockTab === 'log');
    show(align, app.dockTab === 'table' && f.branches.length > 1);
    if (!align.hidden) drawAlign(f);
    show(metric, !f.sealed && (app.dockTab === 'chart' || app.dockTab === 'table'));
    show(diagram, app.dockTab === 'diagram');
    show(eye, pulsing);
    if (app.dockTab === 'chart') chart.draw(chartSpec());
    if (app.dockTab === 'diagram') {
      const c = fit(pic);
      if (c) paintDiagram(app.diagram, c.g, c.W, c.H, { frame: f, selected: app.selected, observer: app.observer });
    }
    if (
      app.dockTab === 'table' &&
      (performance.now() - tableAt > 400 || !f.running) &&
      !table.contains(document.activeElement)
    ) {
      tableAt = performance.now();
      drawTable(f);
    }
    if (app.dockTab === 'log') journal.update(f);
  });
  window.addEventListener('resize', () => refresh(true));
  app.seek = seek;
}

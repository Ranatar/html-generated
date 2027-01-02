// Левая панель: шаги опыта, предсказание, задание с подсказками, список тел и приборы.
import { h, $, num, text, show } from './dom.js';
import { app, ask, refresh, body, say, command, nameOf, heirOf } from './app.js';
import { act } from './actions.js';
import { addBodyDialog, instrumentDialog, gaugeDialog, launch, startScenario, taskDialog } from './dialogs.js';
import { SCENARIOS } from '../scenarios/catalog.js';
import { KINDS } from '../core/world.js';
import { choice } from './forms.js';
import { buildLivingLeft } from './panel-living.js';
import { openSeries } from './dialogs-series.js';
import { buildCosmosLeft } from './panel-cosmos.js';
import { buildThesisLeft } from './panel-r6.js';
import { buildNetLeft } from './panel-net.js';
import { buildStructures } from './dialogs-structures.js';
import { startEditor } from './dialogs-scenario.js';

const hasFactor = x =>
  app.frame.branches.some(
    b =>
      b.change?.what === 'relativeSpeed' &&
      b.change.value === x &&
      b.t - (b.forkTick * app.frame.step.num) / app.frame.step.den >= 3
  );
async function copy(factor) {
  const r = await ask('pairSpeed', { factor, inCopy: true, from: 'main' });
  if (r.ok) ask('play', { on: true });
}
const STEPS = [
  {
    id: 'circle',
    title: 'Пройдите круг',
    text: 'Запустите мир и дождитесь двух оборотов. Скорость уже круговая.',
    done: () => app.frame.branches.some(b => b.done),
    do: ['Пуск', () => ask('play', { on: true })],
  },
  {
    id: 'ellipse',
    title: 'Замедлите копию',
    text: 'В копии от начала умножьте скорость на 0,8. Что станет с орбитой?',
    done: () => hasFactor(0.8),
    do: ['Копия × 0,8', () => copy(0.8)],
  },
  {
    id: 'escape',
    title: 'Ускорьте ещё одну',
    text: 'Теперь × 1,5. Вернётся ли планета?',
    done: () => hasFactor(1.5),
    do: ['Копия × 1,5', () => copy(1.5)],
  },
  {
    id: 'compare',
    title: 'Сравните ветви',
    text: 'Найдите момент, когда пути разошлись, и величину, по которой это видно раньше всего.',
    done: () => app.guide.compared,
    do: [
      'Открыть сравнение',
      () => {
        app.guide.compared = app.frame.branches.length > 1;
        app.dockTab = 'table';
        app.panel = 'dock';
        refresh(true);
      },
    ],
  },
  {
    id: 'save',
    title: 'Сохраните опыт',
    text: 'В файл попадут все ветви, правки и контрольные хеши.',
    done: () => app.guide.saved,
    do: ['Сохранить', () => act('save')],
  },
  {
    id: 'verify',
    title: 'Повторите из файла',
    text: 'Откройте сохранённый файл: мир пересчитается с начала, и хеши должны совпасть.',
    done: () => app.guide.verified,
    do: ['Открыть файл', () => act('open')],
  },
];
const GROUPS = [
  ['name', 'по имени'],
  ['mass', 'по массе'],
  ['kind', 'по виду'],
];

export function buildLeft() {
  const root = $('#left');
  const steps = STEPS.map((s, i) => {
    const b = h('button', { class: 'small', 'data-step': s.id, onclick: s.do[1] }, s.do[0]);
    return {
      s,
      el: h(
        'li',
        {},
        h('span', { class: 'mark', 'aria-hidden': 'true' }, String(i + 1)),
        h('div', {}, h('strong', {}, s.title), h('p', {}, s.text), b)
      ),
      b,
    };
  });
  const guide = h(
    'div',
    {},
    h('h2', {}, 'Опыт'),
    h(
      'ol',
      { class: 'steps' },
      steps.map(x => x.el)
    )
  );
  const note = h('textarea', {
    rows: 2,
    'aria-label': 'Предсказание',
    placeholder: 'Что, по-вашему, случится?',
    oninput: () => {
      app.prediction = note.value;
    },
  });
  // задание
  const bar = h('div', { class: 'bar' }, h('i')),
    taskName = h('strong'),
    goal = h('p', { class: 'dim' }),
    taskText = h('p', {}),
    hint = h('p', { class: 'hint' });
  let hintStep = 0,
    hintFor = '';
  const more = h(
      'button',
      {
        class: 'small',
        onclick: () => {
          hintStep++;
          refresh(true);
        },
      },
      'Подсказка'
    ),
    less = h(
      'button',
      {
        class: 'small',
        onclick: () => {
          hintStep = 0;
          refresh(true);
        },
      },
      'Скрыть подсказки'
    );
  const cancel = h('button', { class: 'small', onclick: () => command('task.cancel') }, 'Отменить'),
    retry = h('button', { class: 'small', id: 'taskNew', onclick: taskDialog }, 'Выбрать задание');
  // итог: мир не сбрасывается, но рядом — всё, что обычно хочется сделать дальше
  const again = async () => {
    const s = app.frame.scenario;
    if (app.config)
      await launch({ config: app.config, task: SCENARIOS[s]?.task, title: app.title, view: app.configView ?? {} });
    else if (SCENARIOS[s]) await startScenario(s);
  };
  const againBtn = h('button', { class: 'small', onclick: again }, 'Повторить сначала'),
    further = h('p', {}),
    outcome = h(
      'div',
      { id: 'outcome' },
      further,
      h(
        'div',
        { class: 'row' },
        againBtn,
        h('button', { class: 'small', onclick: () => ask('fork', { tick: app.frame.tick }) }, 'Ветвь отсюда'),
        h('button', { class: 'small', onclick: () => act('exports') }, 'Выгрузить')
      )
    );
  const task = h(
    'div',
    { class: 'task' },
    h('h2', {}, 'Задание'),
    taskName,
    bar,
    taskText,
    goal,
    hint,
    h('div', { class: 'row' }, more, less, cancel, retry),
    outcome
  );
  // тела
  const find = h('input', {
      type: 'text',
      placeholder: 'Имя, вид или номер',
      'aria-label': 'Поиск тел',
      oninput: () => refresh(true),
    }),
    order = choice(GROUPS, () => refresh(true), { 'aria-label': 'Порядок тел' });
  const list = h('ul', { class: 'bodies' }),
    dust = h('p', { class: 'dim' }),
    gone = h('details', {}, h('summary', {}, 'Бывшие тела'), h('ul', { class: 'bodies' }));
  const addBody = h('button', { class: 'small', onclick: () => addBodyDialog() }, 'Добавить тело');
  const bodies = h(
    'div',
    {},
    h('h2', {}, 'Тела'),
    h('div', { class: 'filters' }, find, order),
    list,
    dust,
    gone,
    addBody
  );
  const seriesNote = h('p', { class: 'dim' });
  const tools = h('ul', { class: 'tools-list' }),
    instruments = h(
      'div',
      {},
      h('h2', {}, 'Приборы'),
      tools,
      h('button', { class: 'small', onclick: instrumentDialog }, 'Поставить прибор')
    );
  const nodes = h('div'),
    built = h('div'),
    serial = h(
      'div',
      {},
      h('h2', {}, 'Серия'),
      seriesNote,
      h('button', { class: 'small', id: 'series', onclick: openSeries }, 'Серия опытов'),
      ' ',
      h('button', { class: 'small', id: 'scenario', onclick: startEditor }, 'Сделать сценарий')
    );
  root.append(
    guide,
    task,
    nodes,
    bodies,
    buildLivingLeft(),
    instruments,
    built,
    serial,
    buildThesisLeft(),
    h('div', {}, h('h2', {}, 'Предсказание'), note)
  );
  buildNetLeft(nodes);
  buildStructures(built);
  buildCosmosLeft(root, bodies);
  app.listeners.add(() => {
    const b = app.frame?.batch;
    text(
      seriesNote,
      !b
        ? 'Один мир, много зёрен: как часто случается исход и зависит ли это от закона.'
        : b.finished
          ? `Готова: опытов ${b.done}.`
          : b.stopped
            ? `Прервана: ${b.done} из ${b.plan.total}.`
            : `${b.paused ? 'На паузе' : 'Идёт'}: ${b.done} из ${b.plan.total}.`
    );
  });

  let listKey = '',
    toolKey = '';
  app.listeners.add(() => {
    const f = app.frame;
    if (!f || f.empty) return;
    const top = !!f.cosmos && !f.domain;
    show(bodies, !top && !f.net && f.role !== 'inner');
    show(serial, !f.sealed);
    show($('#scenario'), !f.sealed && !f.study);
    show(addBody, !f.sealed && !f.outer);
    show(nodes, !!f.net);
    show(built, !f.net && !f.sealed && !top);
    show(guide, f.scenario === 'orbit');
    let current = true;
    for (const { s, el, b } of steps) {
      const d = !!s.done();
      el.className = d ? 'done' : current ? 'current' : '';
      show(b, !d && current);
      text($('.mark', el), d ? '✓' : String(STEPS.indexOf(s) + 1));
      if (!d) current = false;
    }
    if (document.activeElement !== note && note.value !== app.prediction) note.value = app.prediction;
    const t = f.tasks[f.tasks.length - 1],
      on = t?.status === 'active';
    show(task, !f.outer && (!!t || (f.scenario !== 'sandbox' && !f.net)));
    text(taskName, t ? t.label : 'Задание не выбрано');
    show(bar, !!t);
    show(goal, !t || on);
    show(cancel, on);
    show(more, on && hintStep < t.hints.length);
    show(less, on && hintStep > 0);
    const over = !!t && t.status !== 'active';
    show(outcome, over && !f.sealed);
    show(againBtn, !!app.config || !!SCENARIOS[f.scenario]);
    if (over)
      text(
        further,
        t.status === 'done'
          ? 'Что проверить дальше: держится ли итог при другом зерне (серия) и при ином значении одного закона (ветвь).'
          : 'Мир не сброшен: его можно смотреть дальше, вернуться к моменту неудачи на дорожке и открыть оттуда ветвь.'
      );
    show(hint, on && hintStep > 0);
    if (t) {
      bar.firstChild.style.width = (t.status === 'done' ? 1 : t.fraction) * 100 + '%';
      if (hintFor !== t.attempt + f.gen) {
        hintFor = t.attempt + f.gen;
        hintStep = 0;
      }
      text(
        hint,
        [
          ...t.hints.slice(0, hintStep),
          t.kind === 'orbit.circular' && hintStep >= t.hints.length && f.orbit?.circular > 0
            ? `Сейчас круговая скорость равна ${num(f.orbit.circular, 5)}, а у пары — ${num(f.orbit.speed, 5)}.`
            : '',
        ].join(' ')
      );
    }
    bar.className = 'bar ' + (t?.status ?? '');
    text(goal, t ? t.goal : 'Можно просто наблюдать или выбрать цель.');
    text(
      taskText,
      !t
        ? ''
        : t.prepared
          ? 'Подготовка: отсчёт начнётся с первым тактом.'
          : on
            ? t.text
            : { done: 'Выполнено. ', failed: 'Не выполнено. ', cancelled: 'Отменено. ', open: '' }[t.status] +
              (t.reason ?? '')
    );
    const q = find.value.trim().toLowerCase(),
      key = [
        f.gen,
        app.selected,
        q,
        order.value,
        f.dustCount,
        app.gone.size,
        f.eventCount,
        ...f.bodies.map(b => b.id + b.name + b.kind),
      ].join();
    if (key !== listKey) {
      listKey = key;
      const found = f.bodies
        .filter(b => !q || `${b.name} ${KINDS[b.kind]} ${b.id}`.toLowerCase().includes(q))
        .sort((a, b) =>
          order.value === 'mass' ? b.m - a.m : order.value === 'kind' ? a.kind.localeCompare(b.kind) : 0
        );
      list.replaceChildren(
        ...found.slice(0, 80).map(b =>
          h(
            'li',
            {},
            h(
              'button',
              {
                class: b.id === app.selected ? 'on' : '',
                'aria-pressed': String(b.id === app.selected),
                onclick: () => {
                  app.selected = b.id === app.selected ? null : b.id;
                  refresh(true);
                },
              },
              h('i', { class: 'dot ' + b.kind }),
              h('b', {}, b.name),
              h('span', {}, f.sealed ? (b.tracer ? 'проба' : 'светило') : b.tracer ? 'трассер' : KINDS[b.kind])
            )
          )
        )
      );
      const rest = [
        found.length > 80 ? `Показано 80 из ${found.length}.` : '',
        f.dust ? `Трассеров: ${f.dustCount}. Они показывают поле и массы не добавляют.` : '',
        !found.length && q ? 'Ничего не найдено.' : '',
      ]
        .filter(Boolean)
        .join(' ');
      text(dust, rest);
      show(dust, !!rest);
      // тела, которых больше нет: последняя карточка и преемник
      const past = new Map();
      for (const e of f.events) {
        if (e.kind === 'body.removed') past.set(e.participants[0], e);
        if (e.kind === 'body.merged' || e.kind === 'galaxy.merged')
          for (const id of e.participants.slice(0, 2)) past.set(id, e);
      }
      const dead = [...past].filter(([id]) => !body(id));
      show(gone, dead.length > 0);
      gone.lastChild.replaceChildren(
        ...dead
          .slice(-40)
          .reverse()
          .map(([id, e]) => {
            const heir = heirOf(id);
            return h(
              'li',
              {},
              h(
                'button',
                {
                  onclick: () => {
                    app.dockTab = 'log';
                    app.panel = 'dock';
                    app.openCard?.(e.id);
                    if (heir) app.selected = heir;
                    refresh(true);
                  },
                },
                h('b', {}, nameOf(id)),
                h('span', {}, e.kind === 'body.removed' ? 'удалено' : heir ? `теперь ${nameOf(heir)}` : 'поглощено')
              )
            );
          })
      );
    }
    const tk = [f.gen, f.branch, ...f.instruments.map(i => i.id + i.log.length + !!i.broken)].join();
    show(
      instruments,
      !f.sealed &&
        (f.instruments.length > 0 || (!top && f.bodies.some(b => b.pulsar || b.star || b.kind === 'blackhole')))
    );
    if (tk !== toolKey) {
      toolKey = tk;
      tools.replaceChildren(
        ...f.instruments.map(i =>
          h(
            'li',
            {},
            h(
              'button',
              {
                class: 'plain',
                title: 'Порог, дальность, калибровка, неисправность',
                onclick: () => gaugeDialog(i.id),
              },
              h('strong', {}, i.name),
              i.broken ? h('span', { class: 'warn' }, ' неисправен') : null
            ),
            h(
              'button',
              {
                class: 'plain',
                'aria-label': `Снять прибор «${i.name}»`,
                onclick: async () => {
                  const r = await command('instrument.remove', { id: i.id });
                  if (r.ok) say(`Прибор «${i.name}» снят.`);
                },
              },
              '×'
            ),
            h(
              'p',
              { class: 'dim' },
              i.log.length
                ? i.log
                    .slice(-3)
                    .map(
                      r =>
                        `t = ${num(r.received, 4)}: показание ${num(r.value, 3)}, расстояние ${num(r.distance, 3)}, задержка ${num(r.received - r.emitted, 3)}`
                    )
                    .join('; ')
                : 'Пока ничего не принято.'
            )
          )
        )
      );
    }
  });
}

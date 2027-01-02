// Окна: справка, файл, выгрузка, задание, прибор, подтверждение; главный экран.
import { h, $, num, parseNum, fixed, plural } from './dom.js';
import { app, ask, command, nameOf, refresh, say, body, remember, units } from './app.js';
import { ACTIONS, act, frameAll } from './actions.js';
import { slots, loadSlot, autosave, download, dropPoint, EXPORTS, points, restoreView } from './files.js';
import { SCENARIOS } from '../scenarios/catalog.js';
import { TASKS } from '../scenarios/tasks.js';
import { INSTRUMENTS } from '../observation/signals.js';
import { PLANETS } from '../scenarios/solar.js';
import { LEVELS } from '../view/quality.js';
import { field, choice } from './forms.js';
import { anchorOf } from './draft.js';
import { add } from '../core/vec.js';
import { constructorDialog } from './constructor.js';
import { openLab, showLab } from './lab-view.js';
import { axesDialog, passportsDialog, prototypeDialog } from './axes-view.js';
import { ENGINE_VERSION } from '../laws/params.js';
import { ROLES } from '../roles/roles.js';
import { applyTheme, THEMES } from './themes.js';
import { playScenario, scenarioCard, startEditor } from './dialogs-scenario.js';
import { dropFromShelf, putOnShelf, shelf } from './shelf.js';
import { seriesView } from './dialogs-series.js';
import { extensionCard } from './dialogs-extensions.js';
import { dossierCard } from './dialogs-thesis.js';
import { readArchive } from '../io/archive.js';
import { readScenario, SCENARIO_FORMAT } from '../scenarios/editor.js';

/** Показать окно; при закрытии фокус возвращается туда, где был. */
export function openDialog(dialog) {
  const back = document.activeElement;
  $('#dialogs').append(dialog);
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (back instanceof HTMLElement) back.focus();
  });
  dialog.showModal();
  return dialog;
}
export const frameOf = (title, ...kids) => {
  const id = 'd' + Math.round(performance.now());
  const d = h(
    'dialog',
    { 'aria-labelledby': id },
    h(
      'div',
      { class: 'dialog-head' },
      h('h2', { id }, title),
      h('button', { class: 'icon', 'aria-label': 'Закрыть', onclick: () => d.close() }, '×')
    ),
    ...kids
  );
  return d;
};
export function confirmDialog(title, message, yes) {
  return new Promise(ok => {
    let answer = false;
    const d = frameOf(
      title,
      h('p', {}, message),
      h(
        'div',
        { class: 'row end' },
        h('button', { onclick: () => d.close() }, 'Оставить'),
        h(
          'button',
          {
            class: 'primary',
            onclick: () => {
              answer = true;
              d.close();
            },
          },
          yes
        )
      )
    );
    openDialog(d).addEventListener('close', () => ok(answer));
  });
}

export function helpDialog() {
  return frameOf(
    'Справка',
    h(
      'p',
      {},
      'Мир здесь — расчёт. Один и тот же файл на той же сборке даёт один и тот же мир до последнего знака, поэтому две ветви отличаются только тем, что вы в них изменили.'
    ),
    h('h3', {}, 'Клавиши'),
    h(
      'table',
      { class: 'keys' },
      h(
        'tbody',
        {},
        Object.values(ACTIONS)
          .filter(a => a.show)
          .map(a => h('tr', {}, h('td', {}, h('kbd', {}, a.show)), h('td', {}, a.label)))
      )
    ),
    h('h3', {}, 'Мышь и касание'),
    h(
      'p',
      {},
      'Тяните сцену — вид поворачивается; с Shift или правой кнопкой — сдвигается. Колесо или щипок меняет масштаб. Касание тела выбирает его; если под курсором несколько тел, появится список. Дорожки ветвей внизу — это время: потяните по ним, чтобы посмотреть прошлое.'
    ),
    h('h3', {}, 'Что считается, а что нарисовано'),
    h(
      'ul',
      {},
      h('li', {}, 'Расчётная модель: положения, скорости, тяготение, слияния, энергия и момент.'),
      h(
        'li',
        {},
        'Игровая модель с настоящим учётом: вещество и энергия живого, численности, архивы групп, связи субъектов. Числа условные, но ничего не берётся из воздуха, и каждое исчезновение имеет причину.'
      ),
      h(
        'li',
        {},
        'Игровое приближение: сроки и остатки звёзд, климат планет, газ и слияние галактик. Числа в них условные, связи между ними — настоящие.'
      ),
      h(
        'li',
        {},
        'Оформление: свечение, лучи, звёзды фона и размер тел. Тела показаны крупнее настоящих, если не включён масштаб 1 : 1.'
      )
    ),
    h('h3', {}, 'Жизнь, группы, субъекты'),
    h(
      'p',
      {},
      'Выберите планету — справа появятся её среда, линии жизни и группы. Жизнь возникает случайно и может вымереть; в «Учебной лестнице» стадии, напротив, заданы заранее. Группа знает только то, что записано в её архиве: чужая вспышка видна ей не раньше, чем дойдёт свет. Вы можете попросить группу о чём-нибудь, но выполнит она это, если сумеет.'
    ),
    h(
      'p',
      {},
      'Субъект — носители, связанные достаточно крепко и достаточно долго. Степени разумности модель не измеряет: она показывает, кто с кем одно целое, чья это память и что ответит каждый критерий тождества.'
    ),
    h(
      'p',
      {},
      '«Серия опытов» слева повторяет показанный мир с разными зёрнами и значениями одного параметра. Она отвечает на вопрос «как часто», на который один опыт ответить не может.'
    ),
    h('h3', {}, 'Солнечная система: принятые величины'),
    h(
      'p',
      { class: 'dim' },
      'Средние элементы орбит на 2000 год, округлённые. Это не эфемерида: сегодняшние положения планет по ней не узнать.'
    ),
    h(
      'div',
      { class: 'scroll' },
      h(
        'table',
        { class: 'data' },
        h(
          'thead',
          {},
          h(
            'tr',
            {},
            ['Планета', 'a, а. е.', 'e', 'Наклон, °', 'Масса, M☉', 'T, K', 'Альбедо', 'Ось, °'].map(x => h('th', {}, x))
          )
        ),
        h(
          'tbody',
          {},
          PLANETS.map(p =>
            h(
              'tr',
              {},
              [p.name, num(p.a), num(p.e), num(p.i), num(p.m, 4), num(p.T), num(p.A), num(p.tilt)].map(x =>
                h('td', {}, x)
              )
            )
          )
        )
      )
    ),
    h('h3', {}, 'Кем вы играете'),
    h(
      'ul',
      {},
      Object.values(ROLES).map(r => h('li', {}, h('strong', {}, r.label), '. ' + r.text))
    ),
    h('h3', {}, 'Миры без тел'),
    h(
      'p',
      {},
      'В группе «Парадигмы» мир состоит из узлов, связей и записей: расстояний и сил в нём нет. У каждой модели есть паспорт — что в ней первично, что производно, что считается той же вещью. Сменить парадигму можно только новой ветвью: после неё вы увидите, чего новая модель не знает.'
    ),
    h('h3', {}, 'Вложенные миры'),
    h(
      'p',
      {},
      'Группа с умением «Вычисления» может считать свой маленький мир. За каждый его шаг, за память и за каждое сообщение платит она. Кончилась энергия, мощность или квота — часы потомка отстают или стоят, причина остаётся в журнале. Погиб хост — потомок прекращён, и продолжить его можно лишь из копии, которую успели кому-то передать.'
    ),
    h('h3', {}, 'Другие носители'),
    h(
      'p',
      {},
      'Плазменный узел, сеть и рой — формы не на планетах. Их правила объявлены в паспорте и видны до запуска. Это авторская формализация, а не утверждение о том, что такая жизнь возможна.'
    ),
    h('h3', {}, 'Расширения и тезисы'),
    h(
      'p',
      {},
      'Закон или прибор можно описать в файле разрешёнными операциями: размерности проверяются, программ внутри нет. Досье тезисов связывает философский тезис с опытами: у одного тезиса бывает несколько формализаций, и опыт судит о них, а не об истинности тезиса. Документ, сохранённый из Philosynth, открывается той же кнопкой «Открыть».'
    ),
    h(
      'div',
      { class: 'row' },
      h('button', { onclick: () => axesDialog() }, 'Оси мира'),
      h('button', { onclick: () => passportsDialog() }, 'Паспорта моделей'),
      h('button', { id: 'fates', onclick: () => prototypeDialog() }, 'Возможности прототипа')
    ),
    h(
      'p',
      { class: 'dim' },
      'Прежняя версия открывается отдельно: ',
      h('a', { href: 'cosmological-game-ext__.html' }, 'прототип 2025 года'),
      '.'
    )
  );
}

export function exportDialog() {
  const d = frameOf(
    'Сохранить и выгрузить',
    h(
      'div',
      { class: 'choices' },
      Object.entries(EXPORTS)
        .filter(([k]) =>
          app.frame.sealed
            ? ['protocol', 'scene'].includes(k)
            : k === 'thesis'
              ? !!app.frame.thesis
              : k !== 'protocol' || ['researcher', 'inner'].includes(app.frame.role)
        )
        .map(([k, [title, text, run]]) =>
          h(
            'button',
            {
              'data-export': k,
              onclick: async () => {
                d.close();
                await run();
              },
            },
            h('strong', {}, title),
            h('span', {}, text)
          )
        ),
      app.frame.sealed
        ? h('p', { class: 'dim' }, 'Пока мир закрыт, полный файл выдал бы скрытое. Он станет доступен после раскрытия.')
        : h(
            'button',
            {
              'data-export': 'scenario',
              onclick: () => {
                d.close();
                startEditor();
              },
            },
            h('strong', {}, 'Сделать сценарий'),
            h('span', {}, 'Цель, ограничения, подсказки и три пробы из ваших ветвей.')
          )
    )
  );
  openDialog(d);
}

export function viewDialog() {
  const q = app.quality,
    level = choice([['auto', 'Подбирать самой'], ...Object.entries(LEVELS).map(([k, v]) => [k, v.label])], v =>
      q.choose(v)
    );
  level.value = q.auto ? 'auto' : q.level;
  const calm = h('input', {
    type: 'checkbox',
    checked: app.calm,
    onchange: () => {
      app.calm = calm.checked;
      remember();
      refresh(true);
    },
  });
  const wave = h('input', {
    type: 'checkbox',
    checked: app.extensions.enabled('wavefronts'),
    onchange: () => {
      app.extensions.enable('wavefronts', wave.checked);
      if (!wave.checked) app.waves = [];
    },
  });
  const theme = choice(
    Object.entries(THEMES).map(([k, t]) => [k, t.label]),
    v => {
      app.theme = v;
      applyTheme(v);
      remember();
      refresh(true);
    },
    { id: 'theme' }
  );
  theme.value = app.theme;
  const diag_ = h('input', {
    type: 'checkbox',
    checked: app.diagnostics,
    onchange: () => {
      app.diagnostics = diag_.checked;
      refresh(true);
    },
  });
  const d = frameOf(
    'Вид',
    field('Тема', '', theme),
    h(
      'p',
      { class: 'dim' },
      'Палитры первой версии. Тема красит только страницу: ни законов, ни парадигмы она не меняет.'
    ),
    field('Качество картинки', '', level),
    h(
      'p',
      { class: 'dim' },
      `Сейчас «${LEVELS[q.level].label.toLowerCase()}», кадр рисуется ${num(q.cost, 2)} мс. На расчёт мира качество не влияет.`
    ),
    q.log.length
      ? h(
          'details',
          {},
          h('summary', {}, 'Журнал смены качества'),
          h(
            'ul',
            { class: 'log' },
            [...q.log]
              .reverse()
              .map(x =>
                h(
                  'li',
                  {},
                  `${new Date(x.at).toLocaleTimeString('ru-RU')}: ${LEVELS[x.from].label.toLowerCase()} → ${LEVELS[x.to].label.toLowerCase()}, ${x.why}`
                )
              )
          )
        )
      : null,
    h('label', { class: 'check' }, calm, 'Спокойный режим: без ярких вспышек'),
    h('label', { class: 'check' }, wave, 'Рисовать фронты волн (приборы работают и без них)'),
    h('label', { class: 'check' }, diag_, 'Диагностика расчёта (M)'),
    h('h3', {}, 'Камера'),
    h(
      'div',
      { class: 'row' },
      ...[
        ['follow', 'Следить за выбранным'],
        ['orbit', 'Орбитальная'],
        ['free', 'Свободная, полётом'],
        ['top', 'Сверху'],
        ['reset', 'Показать всё'],
        ['chrome', 'Скрыть панели'],
      ].map(([k, l]) =>
        h(
          'button',
          {
            onclick: () => {
              d.close();
              act(k);
            },
          },
          l
        )
      )
    )
  );
  openDialog(d);
}

/** Выбор задания. Тела подставляются по смыслу: сначала выбранное, затем самые тяжёлые. */
export function taskDialog() {
  const f = app.frame,
    heavy = f.bodies.filter(b => b.m > 0).sort((a, b) => b.m - a.m),
    sel = body(app.selected),
    space = !!f.cosmos && !f.domain,
    one = ok => (sel && ok(sel) ? sel : heavy.find(ok)),
    opts = (ok, none) => [
      ...(none ? [['', none]] : []),
      ...f.bodies
        .filter(ok)
        .slice(0, 100)
        .map(b => [b.id, b.name]),
    ];
  const forms = {
    'orbit.circular': () => [
      ['primary', 'Центральное тело', opts(b => b.m > 0), heavy[0]?.id],
      ['secondary', 'Второе тело', opts(() => true), f.pair?.[1] ?? heavy[1]?.id],
    ],
    'pair.bound': () => [
      ['primary', 'Первое тело', opts(b => b.m > 0), heavy[0]?.id],
      ['secondary', 'Второе тело', opts(b => b.m > 0), heavy[1]?.id],
      [
        'planet',
        'Планета',
        opts(b => b.climate, 'без планеты'),
        one(b => b.climate && b.id !== heavy[1]?.id)?.id ?? '',
      ],
      ['turns', 'Число оборотов', null, '10'],
    ],
    'star.supernova': () => [['star', 'Звезда', opts(b => b.star), one(b => b.star)?.id]],
    'galaxy.encounter': () => [
      ['a', 'Первая галактика', opts(b => b.galaxy), heavy.filter(b => b.galaxy)[0]?.id],
      ['b', 'Вторая галактика', opts(b => b.galaxy), heavy.filter(b => b.galaxy)[1]?.id],
    ],
  };
  const planets = () => opts(b => b.climate),
    own = b => b.climate && !f.life?.find(h => h.body === b.id)?.lines.length,
    groups = (f.society?.groups ?? []).map(g => [g.id, g.name]),
    carriers = (f.minds?.carriers ?? []).map(c => [c.id, c.name]);
  forms['life.genesis'] = () => [
    ['body', 'Планета', planets(), one(own)?.id],
    ['window', 'Сколько продержаться', null, '10'],
    ['generations', 'Поколений', null, '3'],
  ];
  forms['society.lastlight'] = () => [
    ['star', 'Звезда', opts(b => b.star), one(b => b.star)?.id],
    ['after', 'Считать через столько после угасания', null, '5'],
    ['people', 'Доля выживших', null, '0,5'],
    ['records', 'Доля архивов', null, '0,5'],
  ];
  forms['society.warning'] = () => [
    ['near', 'Ближняя группа', groups, groups[0]?.[0]],
    ['far', 'Дальняя группа', groups, groups[1]?.[0]],
  ];
  forms['society.question'] = () => [['group', 'Группа', groups, groups[0]?.[0]]];
  forms['mind.split'] = () => [
    ['a', 'Носитель из одной половины', carriers, carriers[0]?.[0]],
    ['b', 'Носитель из другой', carriers, carriers[carriers.length - 1]?.[0]],
  ];
  forms['mind.ship'] = () => [
    ['subject', 'Субъект', (f.minds?.subjects ?? []).map(s => [s.id, nameOf(s.id)]), f.minds?.subjects[0]?.id],
  ];
  const fits = {
      'life.genesis': () => f.params.life === 'on',
      'society.lastlight': () => groups.length > 0,
      'society.warning': () => groups.length > 1,
      'society.question': () => groups.length > 0,
      'mind.split': () => carriers.length > 1,
      'mind.ship': () => carriers.length > 0,
    },
    NUMBERS = new Set(['turns', 'epoch', 'window', 'generations', 'after', 'people', 'records', 'history']);
  forms['cosmos.starless'] = () => [['epoch', 'Сколько держаться', null, '8']];
  const hosts = (f.society?.groups ?? []).filter(g => g.tech.includes('computing')).map(g => [g.id, g.name]);
  forms['nest.history'] = () => [
    ['group', 'Хост', hosts, hosts[0]?.[0]],
    ['history', 'Сколько прожить потомку', null, '15'],
    ['people', 'Доля людей хоста', null, '0,5'],
  ];
  forms['trace.rescue'] = () => [
    ['group', 'Колония', groups, groups[0]?.[0]],
    ['people', 'Сколько должно выжить', null, '100'],
    ['epoch', 'Сколько ждать', null, '8'],
  ];
  forms['study.solve'] = forms['inner.explain'] = () => [];
  Object.assign(fits, {
    'nest.history': () =>
      f.params.nesting === 'on' &&
      f.params.society === 'on' &&
      (f.society?.groups ?? []).some(g => g.tech.includes('computing')),
    'trace.rescue': () => groups.length > 0 && f.params.orbitSurvey === 'on',
    'study.solve': () => f.role === 'researcher',
    'inner.explain': () => f.role === 'inner',
  });
  for (const k of Object.keys(forms))
    if (!fits[k] && !k.startsWith('cosmos.')) fits[k] = () => !f.sealed && f.bodies.length > 0;
  let get = () => ({});
  const rows = h('div'),
    goal = h('p', { class: 'dim' }),
    deadline = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'без срока' });
  const show = k => {
    goal.textContent = TASKS[k].goal;
    const els = forms[k]().map(([id, label, options, value]) => {
      const el = options ? choice(options, () => {}) : h('input', { type: 'text', inputmode: 'decimal' });
      if (value !== undefined) el.value = value;
      return [id, label, el];
    });
    rows.replaceChildren(...els.map(([, l, el]) => field(l, '', el)));
    get = () =>
      Object.fromEntries(
        els
          .map(([id, , el]) => [id, NUMBERS.has(id) ? Number(el.value.replace(',', '.')) : el.value])
          .filter(([, v]) => v !== '')
      );
  };
  const kind = choice(
    Object.entries(TASKS)
      .filter(([k]) => k.startsWith('cosmos.') === space && (fits[k]?.() ?? true) && forms[k])
      .map(([k, t]) => [k, t.label]),
    show
  );
  if (!kind.options.length) {
    say('Для этого мира готовых заданий нет. Свою цель можно задать в редакторе сценария.');
    return;
  }
  const first = f.sealed
    ? kind.options[0].value
    : f.params.orbitSurvey === 'on' && groups.length
      ? 'trace.rescue'
      : space
        ? 'cosmos.starless'
        : f.bodies.some(b => b.galaxy)
          ? 'galaxy.encounter'
          : f.params.evolution === 'on'
            ? 'star.supernova'
            : heavy.length > 2
              ? 'pair.bound'
              : 'orbit.circular';
  kind.value = [...kind.options].some(o => o.value === first) ? first : kind.options[0].value;
  show(kind.value);
  const d = frameOf(
    'Задание',
    field('Цель', '', kind),
    goal,
    rows,
    field('Срок', units().T, deadline),
    h(
      'div',
      { class: 'row end' },
      h('button', { onclick: () => d.close() }, 'Отмена'),
      h(
        'button',
        {
          class: 'primary',
          onclick: async () => {
            const t = Number(deadline.value.replace(',', '.'));
            const r = await command('task.start', {
              kind: kind.value,
              args: { ...get(), ...(t > 0 ? { deadline: t } : {}) },
            });
            if (r.ok) d.close();
          },
        },
        'Начать'
      )
    )
  );
  openDialog(d);
}

export function instrumentDialog() {
  const f = app.frame,
    kind = choice(
      Object.entries(INSTRUMENTS).map(([k, v]) => [k, v.label]),
      k => {
        note.textContent = INSTRUMENTS[k].note;
      }
    ),
    note = h('p', { class: 'dim' }, INSTRUMENTS.gravity.note);
  const where = choice(
    [
      ...f.bodies
        .filter(b => !b.tracer)
        .slice(0, 100)
        .map(b => [b.id, `на теле «${b.name}»`]),
      ['point', 'в точке пространства'],
    ],
    v => {
      point.hidden = v !== 'point';
    }
  );
  if (app.selected && body(app.selected)) where.value = app.selected;
  const xs = [0, 1, 2].map(i =>
      h('input', { type: 'text', inputmode: 'decimal', value: i === 0 ? '10' : '0', 'aria-label': 'xyz'[i] })
    ),
    point = h(
      'div',
      { class: 'vec', hidden: where.value !== 'point' },
      h('span', {}, 'Точка', h('i', {}, units().L)),
      xs
    ),
    name = h('input', { type: 'text', maxlength: 60, placeholder: 'Можно не указывать' });
  const d = frameOf(
    'Поставить прибор',
    field('Что слышит', '', kind),
    note,
    field('Где стоит', '', where),
    point,
    field('Имя', '', name),
    h(
      'p',
      { class: 'dim' },
      `Сигнал идёт со скоростью c = ${num(f.params.c)} ${(units().L + '/' + units().T).replace(/\.$/, '')}. Прибор услышит и то событие, которое уже произошло, если его фронт сюда ещё не дошёл.`
    ),
    h(
      'div',
      { class: 'row end' },
      h('button', { onclick: () => d.close() }, 'Отмена'),
      h(
        'button',
        {
          class: 'primary',
          onclick: async () => {
            const r = await command('instrument.add', {
              kind: kind.value,
              ...(name.value.trim() ? { name: name.value.trim() } : {}),
              ...(where.value === 'point'
                ? { x: xs.map(x => Number(x.value.replace(',', '.').replace('−', '-'))) }
                : { body: where.value }),
            });
            if (r.ok) d.close();
          },
        },
        'Поставить'
      )
    )
  );
  openDialog(d);
}

/** Настройка поставленного прибора: порог, дальность, калибровка, неисправность и его записи. */
export function gaugeDialog(id) {
  const q = app.frame.instruments.find(x => x.id === id);
  if (!q) return;
  const u = units(),
    box = (v, o = {}) =>
      h('input', { type: 'text', inputmode: 'decimal', value: v === undefined ? '' : num(v, 6), ...o }),
    limit = box(q.threshold),
    range = box(q.range, { placeholder: 'без предела' }),
    gain = box(q.gain ?? 1),
    broken = h('input', { type: 'checkbox', checked: !!q.broken });
  const run = async () => {
    const set = {},
      put = (k, el, old) => {
        const t = el.value.trim();
        if (t === '') return;
        const v = parseNum(t);
        if (v !== old) set[k] = v;
      };
    put('threshold', limit, q.threshold);
    put('range', range, q.range);
    put('gain', gain, q.gain ?? 1);
    if (broken.checked !== !!q.broken) set.broken = broken.checked;
    if (!Object.keys(set).length) {
      d.close();
      return;
    }
    const r = await command('instrument.edit', { id, set });
    if (r.ok) d.close();
  };
  const d = frameOf(
    q.name,
    h('p', { class: 'dim' }, INSTRUMENTS[q.kind].note),
    field('Порог', '', limit),
    field('Дальность', u.L, range),
    field('Калибровка: показание / отклик', '', gain),
    h('label', { class: 'check' }, broken, 'Неисправен: фронты проходят мимо, записей нет'),
    h(
      'p',
      { class: 'dim' },
      q.downs?.length
        ? `Не работал: ${q.downs.map(([a, b]) => `с ${num(a, 4)} ${b === null ? 'по сей день' : `по ${num(b, 4)}`}`).join('; ')}. Молчание за это время ничего не говорит о событиях.`
        : q.log.length
          ? `Записей: ${q.log.length}.`
          : 'Записей нет, хотя прибор всё время работал: сигналов выше порога не было.'
    ),
    h(
      'div',
      { class: 'row end' },
      h('button', { onclick: () => d.close() }, 'Отмена'),
      h('button', { class: 'primary', onclick: run }, 'Настроить')
    )
  );
  openDialog(d);
}

/** Несколько тел под курсором: выбор с расстоянием от камеры. */
export function candidates(list, x, y) {
  $('#picker')?.remove();
  const box = h(
    'div',
    { id: 'picker', role: 'menu', style: `left:${x}px;top:${y}px` },
    list.slice(0, 8).map(c =>
      h(
        'button',
        {
          role: 'menuitem',
          onclick: () => {
            box.remove();
            if (!app.openHit(c.id)) app.selected = c.id;
            refresh(true);
          },
        },
        h('b', {}, nameOf(c.id)),
        c.distance === undefined ? null : h('span', {}, `${num(c.distance, 3)} ${units().L} от камеры`)
      )
    )
  );
  $('#stage').append(box);
  box.firstChild.focus();
  box.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      box.remove();
      $('#view').focus();
      e.stopPropagation();
    }
  });
  setTimeout(
    () =>
      document.addEventListener(
        'pointerdown',
        e => {
          if (!box.contains(e.target)) box.remove();
        },
        { once: true }
      ),
    0
  );
}

const diagList = ds =>
  ds.length
    ? h(
        'ul',
        { class: 'diags' },
        ds.slice(0, 12).map(d => h('li', { class: d.severity }, d.message, d.fix ? ' ' + d.fix : '')),
        ds.length > 12 ? h('li', {}, `…и ещё ${ds.length - 12}`) : null
      )
    : null;

export function openFileDialog() {
  const input = h('input', {
    type: 'file',
    accept: '.json,.zip,.html,application/json,application/zip,text/html',
    hidden: true,
    onchange: () => {
      const f = input.files[0];
      input.remove();
      if (f) review(f);
    },
  });
  document.body.append(input);
  input.click();
}
export async function review(file) {
  if (file.size > 32 * 1024 * 1024) {
    say('Файл больше 32 МиБ.', 'error');
    return;
  }
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  if (head[0] === 0x50 && head[1] === 0x4b) {
    const a = await readArchive(new Uint8Array(await file.arrayBuffer()));
    if (!a.ok) {
      openDialog(
        frameOf(
          'Архив не открыт',
          h('p', { class: 'dim' }, file.name),
          diagList(a.diagnostics),
          h('p', {}, 'Открытый мир не изменён.')
        )
      );
      return;
    }
    await inspectText(a.experiment, file.name);
    if (a.series) say('В архиве есть серия: откройте её отдельно файлом series.json.');
    return;
  }
  const body_ = await file.text();
  if (body_.startsWith(`{"format":"${SCENARIO_FORMAT}"`)) {
    openScenarioFile(body_, file.name);
    return;
  }
  await inspectText(body_, file.name);
}
/** Чужой сценарий: проверяется схема и сумма, а если в нём есть пробы — и они. */
async function openScenarioFile(body_, name) {
  let d = null;
  try {
    d = JSON.parse(body_);
  } catch {
    /* разберём ниже */
  }
  const r = d ? readScenario(d) : { diagnostics: [{ message: 'Файл повреждён: это не JSON.', severity: 'error' }] };
  let ds = r.diagnostics;
  if (r.scenario && !r.puzzle) {
    say('Проверяю пробы сценария…');
    const v = await app.client.ask('scenario.verify', { scenario: r.scenario });
    if (!v.ok) ds = v.diagnostics;
    app.toast = null;
    refresh(true);
  }
  if (!r.scenario || ds.length) {
    openDialog(frameOf('Сценарий не открыт', h('p', { class: 'dim' }, name), diagList(ds)));
    return;
  }
  scenarioCard(r.scenario, r.puzzle, async () => {
    try {
      await putOnShelf(r.scenario);
      say('Сценарий в каталоге.');
      home();
    } catch (err) {
      say(err.message, 'error');
    }
  });
}
/** Ждать сверку длинного опыта: видно ход, можно прервать. */
function waitCheck() {
  return new Promise(ok => {
    const bar = h('i'),
      note = h('p', { class: 'dim' });
    let over = false;
    const end = r => {
      if (!over) {
        over = true;
        if (d.open) d.close();
        ok(r);
      }
    };
    const d = frameOf(
      'Сверка повтором',
      h('p', {}, 'Опыт пересчитывается с самого начала, чтобы сравнить хеши.'),
      h('div', { class: 'bar' }, bar),
      note,
      h(
        'div',
        { class: 'row end' },
        h(
          'button',
          { onclick: async () => end((await app.client.ask('stopInspection')).report) },
          'Прервать и открыть со снимков'
        )
      )
    );
    openDialog(d).addEventListener('close', async () => {
      if (!over) end((await app.client.ask('stopInspection')).report);
    });
    const tick = async () => {
      if (over) return;
      const r = await app.client.ask('inspection');
      if (!r.ok) {
        end(null);
        return;
      }
      if (!r.pending) {
        end(r.report);
        return;
      }
      const k = r.progress.total > 0 ? r.progress.done / r.progress.total : 0;
      bar.style.width = k * 100 + '%';
      note.textContent = `${num(100 * k, 3)} %, тактов: ${r.progress.done} из ${r.progress.total}`;
      setTimeout(tick, 200);
    };
    tick();
  });
}
/** Что стало с сохранением прототипа: перенесённое, восстановленное, потерянное и записи, которые перенести нельзя, — целиком. */
function legacyView(l, remap) {
  const nameOfType = Object.values(l.byType).map(t =>
      h('li', {}, `${t.label}: ${t.count}, общая масса ${num(t.mass)}`)
    ),
    stuck = l.isolated;
  return [
    h(
      'p',
      {},
      `Сохранение прототипа: записей ${l.source}, перенесено ${l.moved}. Это реконструкция тел, а не продолжение старого мира.`
    ),
    h('ul', {}, nameOfType),
    l.totalTime === null
      ? null
      : h('p', {}, `Исходное время мира: ${num(l.totalTime, 6)}. Здесь отсчёт начнётся с нуля.`),
    l.restored.length
      ? h(
          'details',
          {},
          h('summary', {}, `Восстановлено полей: ${l.restored.reduce((s, x) => s + x.count, 0)}`),
          h(
            'ul',
            {},
            l.restored.map(x => h('li', {}, `${x.what} — ${x.count}`))
          )
        )
      : null,
    l.lost.length
      ? h(
          'details',
          { open: true },
          h('summary', {}, 'Не переносится'),
          h(
            'ul',
            {},
            l.lost.map(x => h('li', {}, x))
          )
        )
      : null,
    ...l.stages.map(st => {
      const as = choice(
        [
          ['', 'выберите'],
          ['main', 'обычная звезда'],
          ['giant', 'красный гигант'],
        ],
        v => {
          if (v) remap(st, v);
        }
      );
      return field(`Стадия «${st}» здесь неизвестна. Считать её`, '', as);
    }),
    stuck.length
      ? h(
          'details',
          { open: stuck.length <= 3 },
          h('summary', {}, `Записи, которые не перенесены: ${stuck.length}`),
          stuck
            .slice(0, 50)
            .map(x =>
              h(
                'div',
                {},
                h('p', { class: 'dim' }, `Запись ${x.index + 1}: ${x.why}.`),
                h('pre', { class: 'mono' }, String(JSON.stringify(x.source, null, 1)).slice(0, 2000))
              )
            ),
          h(
            'button',
            { class: 'small', onclick: () => download('neperenesennoe.json', JSON.stringify(stuck, null, 1)) },
            'Сохранить эти записи в файл'
          )
        )
      : null,
  ];
}
/** Разбор → сверка → отчёт → и только по подтверждению замена мира. */
export async function inspectText(text, name, quiet = false, stages = {}) {
  const r = await app.client.ask('inspect', { text, stages });
  if (r.ok && r.kind === 'lab') {
    const c = await ask('commit');
    showLab(c.lab);
    return;
  }
  if (r.ok && r.kind === 'series') {
    if (!app.frame || app.frame.empty) {
      say('Серию открывают рядом с любым миром: сначала откройте мир.', 'error');
      await ask('discard');
      return;
    }
    await ask('commit');
    if (document.getElementById('work').hidden) enterWork();
    seriesView();
    return;
  }
  if (r.ok && r.kind === 'extension') {
    extensionCard(r.info, name);
    return;
  }
  if (r.ok && r.kind === 'thesis') {
    if (!app.frame || app.frame.empty) {
      say('Досье открывают рядом с любым миром: сначала откройте мир.', 'error');
      await ask('discard');
      return;
    }
    dossierCard(r.info, name, r.diagnostics);
    return;
  }
  if (r.ok && r.pending) r.report = await waitCheck();
  const good = r.ok && (!r.report || r.report.every(b => b.match));
  const enter = async (readonly = false) => {
    await autosave('replace');
    await ask('commit', { readonly });
    await arrived();
    app.config = null;
    app.editor = null;
    stopProbe();
    app.title = r.info?.title || (r.kind === 'legacy' ? 'Реконструкция прототипа' : 'Мир из файла');
    app.prediction = r.info?.note ?? '';
    app.guide = r.kind === 'experiment' ? { saved: true, verified: good, compared: r.report.length > 1 } : {};
    enterWork();
    restoreView(r.view);
    if (readonly) say('Мир открыт только для просмотра: его можно смотреть и выгрузить, но не менять.');
    if (r.report)
      say(
        good
          ? `Повтор сошёлся: ${r.report.length} ${plural(r.report.length, 'ветвь', 'ветви', 'ветвей')}, хеши равны.`
          : 'Повтор не подтверждён: показаны сохранённые снимки.',
        good ? 'info' : 'error'
      );
  };
  if (quiet && good) {
    await enter();
    return;
  }
  const d = frameOf(
    r.ok ? 'Файл прочитан' : 'Файл не открыт',
    h('p', { class: 'dim' }, name),
    r.moved ? h('p', { class: 'warn' }, r.moved) : null,
    r.kind === 'snapshot'
      ? [
          h('p', { class: 'warn' }, `Для этого мира в сборке нет нужного: ${r.missing.join(', ')}.`),
          h(
            'p',
            {},
            'Его можно открыть только для просмотра. Похожий закон подставлен не будет, а файл останется таким, какой он есть.'
          ),
        ]
      : null,
    r.kind === 'universe'
      ? h(
          'p',
          {},
          `Снимок мира: ${r.info.bodies} ${plural(r.info.bodies, 'тело', 'тела', 'тел')}, время ${num(r.info.t)}.`
        )
      : null,
    r.report
      ? [
          h(
            'p',
            {},
            good
              ? 'Опыт повторён с самого начала, все контрольные хеши совпали.'
              : r.report.every(b => b.match !== false)
                ? 'Сверка не закончена. Непроверенные ветви откроются из снимков, без своего прошлого.'
                : 'Повтор дал другой результат. Возможно, файл сделан другой сборкой. Ветви откроются из сохранённых снимков.'
          ),
          h(
            'div',
            { class: 'scroll' },
            h(
              'table',
              { class: 'data' },
              h(
                'thead',
                {},
                h(
                  'tr',
                  {},
                  ['Ветвь', 'Тактов', 'Хеш', 'Повтор'].map(x => h('th', {}, x))
                )
              ),
              h(
                'tbody',
                {},
                r.report.map(b =>
                  h(
                    'tr',
                    {},
                    h('td', {}, b.name),
                    h('td', {}, String(b.ticks)),
                    h('td', {}, h('code', {}, b.expected.slice(0, 12))),
                    h(
                      'td',
                      { class: b.match ? 'good' : 'bad' },
                      b.match
                        ? 'совпал'
                        : b.match === null
                          ? 'не проверен'
                          : `разошёлся${b.first ? `: первый несовпавший снимок — такт ${b.first.tick}` : ''}`
                    )
                  )
                )
              )
            )
          ),
        ]
      : null,
    r.legacy
      ? legacyView(r.legacy, (stage, as) => {
          d.close();
          inspectText(text, name, quiet, { ...stages, [stage]: as });
        })
      : null,
    r.summary
      ? h(
          'p',
          { class: 'dim' },
          `Формат ${r.summary.format}, версия ${r.summary.schemaVersion}${r.summary.title ? `, «${r.summary.title}»` : ''}.`
        )
      : null,
    diagList(r.diagnostics ?? []),
    r.ok ? null : h('p', {}, 'Открытый мир не изменён.'),
    h(
      'div',
      { class: 'row end' },
      h(
        'button',
        {
          onclick: () => {
            ask('discard');
            d.close();
          },
        },
        r.ok ? 'Отмена' : 'Понятно'
      ),
      r.ok && r.kind === 'legacy'
        ? h(
            'button',
            {
              onclick: () => {
                d.close();
                enter(true);
              },
            },
            'Только просмотр'
          )
        : null,
      r.ok
        ? h(
            'button',
            {
              class: 'primary',
              onclick: () => {
                d.close();
                enter();
              },
            },
            r.kind === 'legacy' ? 'Создать реконструкцию' : r.kind === 'snapshot' ? 'Посмотреть' : 'Открыть'
          )
        : null
    )
  );
  openDialog(d);
}

/** Новое тело: сначала силуэт и прогноз, мир меняется только по кнопке. */
export function addBodyDialog() {
  const f = app.frame,
    solar = f.profile === 'planetary.v1',
    galactic = f.profile === 'galactic.v1';
  const anchor =
    app.selected && !body(app.selected)?.tracer
      ? app.selected
      : (f.bodies.filter(b => b.m > 0).sort((a, b) => b.m - a.m)[0]?.id ?? 'center');
  app.draft = {
    anchor,
    x: [0, 0, 0],
    kind: galactic ? 'galaxy' : 'planet',
    name: '',
    m: galactic ? 6.35 : 1e-5,
    r: galactic ? 0 : solar ? 4.3e-5 : 0.005,
    motion: 'circular',
    v: [0, 0, 0],
    tilt: 0,
    back: false,
    parts: {},
  };
  const a = anchorOf(),
    R = Math.max(0, ...f.bodies.filter(b => !b.tracer).map(b => Math.hypot(b.x[0] - a.x[0], b.x[1] - a.x[1])));
  app.draft.x = add(a.x, [(R || 0.6) * (solar ? 1.2 : 1.6), 0, 0]);
  app.panel = 'right';
  refresh(true);
}

/** Расстановка и карты относятся к прежнему миру. */
const stopProbe = () => {
  app.gateDraft = null;
  app.mapOn = false;
  app.map = null;
  app.modelShown = null;
};
export const startScenario = key => {
  const s = SCENARIOS[key];
  return launch({ config: s.config(), task: s.task, title: s.title, view: s.view });
};
/** Ответ приходит раньше кадра: ждём, пока новый мир станет видимым. Запрос без дела возвращается уже после кадра. */
const arrived = async () => {
  await app.client.ask('hash');
  if (!app.frame || app.frame.empty) await new Promise(ok => setTimeout(ok, 50));
};
/** Создать мир и перейти к нему: из каталога или из конструктора. */
export async function launch({ config, task, title, view: v = {} }) {
  await autosave('replace');
  Object.assign(app, {
    toast: null,
    title,
    prediction: '',
    guide: {},
    selected: null,
    draft: null,
    speed: v.speed ?? 1,
    metric: v.metric ?? 'e',
    dockTab: v.tab ?? 'chart',
    diagram: v.diagram ?? 'hr',
    origin: 'inertial',
  });
  const r = await ask('new', { config, task });
  if (r.ok) {
    await arrived();
    app.config = config;
    app.configView = v;
    app.editor = null;
    stopProbe();
    await ask('speed', { value: app.speed });
    enterWork(v);
  }
}
export function enterWork(view = {}) {
  $('#home').hidden = true;
  $('#work').hidden = false;
  app.selected = view.select ?? null;
  app.draft = null;
  app.card = null;
  window.dispatchEvent(new Event('resize'));
  frameAll(view.radius);
  app.camera.state.follow = view.follow ? view.select : null;
  refresh(true);
  $('#view').focus({ preventScroll: true });
}

/** Вход в исследование: лаборатория двойников и миры, где часть скрыта, — по ролям. */
function researchDialog() {
  const go = run => () => {
      d.close();
      run();
    },
    item = (title, note, run, key) =>
      h('button', { 'data-research': key, onclick: go(run) }, h('strong', {}, title), h('span', {}, note));
  const d = frameOf(
    'Исследование',
    h('p', {}, 'Здесь не всё видно сразу. Выберите, кем вы будете и что станете выяснять.'),
    h(
      'div',
      { class: 'choices' },
      item('Лаборатория «Двойники»', 'Два мира с одинаковым поведением: различимы ли они?', () => openLab(), 'lab'),
      item(ROLES.researcher.label, ROLES.researcher.text, () => startScenario('hidden'), 'researcher'),
      item(ROLES.inner.label, ROLES.inner.text, () => startScenario('inner'), 'inner'),
      item(ROLES.demiurge.label, ROLES.demiurge.text, () => startScenario('trace'), 'demiurge')
    ),
    h('p', { class: 'dim' }, 'Любой свой мир тоже можно открыть в закрытой роли: пятый шаг в «Собрать свой мир».')
  );
  openDialog(d);
}
/** Автосохранение прототипа читается один раз — когда игрок сам попросит; запись прототипа не меняется. */
function prototypeSave() {
  try {
    const k = 'universe_autosave',
      done = 'architect-legacy-read';
    if (localStorage.getItem(k) === null || localStorage.getItem(done)) return null;
    return () => {
      const t = localStorage.getItem(k);
      localStorage.setItem(done, '1');
      return t;
    };
  } catch {
    return null;
  }
}
export async function home() {
  const root = $('#home'),
    saved = await slots(),
    own = await shelf(),
    marks = await points(),
    old = prototypeSave();
  if (app.frame?.running) ask('play', { on: false });
  const open = app.frame && !app.frame.empty,
    groups = [...new Set(Object.values(SCENARIOS).map(s => s.group))];
  root.replaceChildren(
    h(
      'div',
      { class: 'home' },
      h(
        'div',
        { class: 'home-head' },
        emblem(),
        h(
          'div',
          {},
          h('h1', {}, 'Архитектор Вселенной'),
          h('p', { class: 'lead' }, 'Постройте мир, измените в копии одно условие и найдите, где они разошлись.')
        )
      ),
      open
        ? h(
            'p',
            {},
            h(
              'button',
              {
                class: 'primary',
                onclick: () => {
                  root.hidden = true;
                  $('#work').hidden = false;
                  window.dispatchEvent(new Event('resize'));
                  refresh(true);
                },
              },
              `Вернуться: ${app.title}`
            )
          )
        : null,
      saved.length
        ? [
            h('h2', {}, 'Продолжить'),
            h(
              'div',
              { class: 'slots' },
              saved.map(s =>
                h(
                  'button',
                  {
                    onclick: async () => {
                      const t = await loadSlot(s);
                      if (t) inspectText(t, 'Автосохранение', true);
                      else say('Эта запись повреждена.', 'error');
                    },
                  },
                  h('strong', {}, s.title || 'Опыт'),
                  h(
                    'span',
                    {},
                    `${new Date(s.at).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}, время мира ${fixed(s.t, 1)} ${s.unit ?? 'T'}${s.tick !== undefined ? `, такт ${s.tick}` : ''}, ветвей: ${s.branches}, сборка ${s.version ?? 'R1, будет перенесён'}${s.version ? (s.version === ENGINE_VERSION ? ', совместимо' : ', совместимость проверится повтором') : ''}`
                  )
                )
              )
            ),
          ]
        : null,
      marks.length
        ? [
            h('h2', {}, 'Точки'),
            h(
              'div',
              { class: 'slots', id: 'points' },
              marks.map(s =>
                h(
                  'div',
                  { class: 'inline' },
                  h(
                    'button',
                    {
                      onclick: async () => {
                        const t = await loadSlot(s);
                        if (t) inspectText(t, 'Точка', true);
                        else say('Эта запись повреждена.', 'error');
                      },
                    },
                    h('strong', {}, s.title || 'Опыт'),
                    h(
                      'span',
                      {},
                      `${new Date(s.at).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}, такт ${s.tick}, ветвей: ${s.branches}`
                    )
                  ),
                  h(
                    'button',
                    {
                      class: 'icon',
                      'aria-label': `Удалить точку: ${s.title}`,
                      onclick: async () => {
                        if (await confirmDialog('Удалить точку?', 'Из браузера она исчезнет насовсем.', 'Удалить')) {
                          await dropPoint(s.key);
                          home();
                        }
                      },
                    },
                    '×'
                  )
                )
              )
            ),
          ]
        : null,
      old
        ? h(
            'p',
            {},
            'В этом браузере лежит автосохранение прежней версии игры. ',
            h(
              'button',
              {
                id: 'oldSave',
                onclick: () => {
                  const t = old();
                  if (t) inspectText(t, 'Автосохранение прототипа');
                  else say('Запись пуста.', 'error');
                },
              },
              'Посмотреть и перенести'
            )
          )
        : null,
      h(
        'div',
        { class: 'row lead-row' },
        h('button', { id: 'construct', onclick: constructorDialog }, 'Собрать свой мир'),
        h('button', { id: 'research', onclick: researchDialog }, 'Исследование'),
        h('button', { id: 'axes', onclick: axesDialog }, 'Оси мира')
      ),
      own.list.length
        ? [
            h('h2', {}, 'Свои сценарии'),
            h(
              'div',
              { class: 'cards', id: 'shelf' },
              own.list.map(x =>
                h(
                  'div',
                  { class: 'card-wrap' },
                  h(
                    'button',
                    { class: 'card', onclick: () => playScenario(x.scenario) },
                    h('strong', {}, x.scenario.title),
                    h('span', {}, x.scenario.text || x.scenario.goal.label)
                  ),
                  h(
                    'button',
                    {
                      class: 'icon',
                      'aria-label': `Убрать из каталога: ${x.scenario.title}`,
                      onclick: async () => {
                        if (
                          await confirmDialog(
                            `Убрать «${x.scenario.title}»?`,
                            'Сценарий исчезнет из этого браузера. Файл, если вы его сохраняли, останется.',
                            'Убрать'
                          )
                        ) {
                          await dropFromShelf(x.id);
                          home();
                        }
                      },
                    },
                    '×'
                  )
                )
              )
            ),
          ]
        : null,
      own.bad ? h('p', { class: 'warn' }, `Записей каталога, которые не читаются: ${own.bad}.`) : null,
      groups.map(g => [
        h('h2', {}, g),
        h(
          'div',
          { class: 'cards' },
          Object.entries(SCENARIOS)
            .filter(([, s]) => s.group === g)
            .map(([k, s]) =>
              h(
                'button',
                {
                  class: 'card' + (k === 'orbit' ? ' first' : ''),
                  'data-scenario': k,
                  onclick: () => startScenario(k),
                },
                h('strong', {}, s.title),
                h('span', {}, s.text)
              )
            )
        ),
      ]),
      h('h2', {}, 'Конечные миры'),
      h(
        'div',
        { class: 'cards' },
        h(
          'button',
          { class: 'card', id: 'twins', onclick: () => openLab() },
          h('strong', {}, 'Двойники'),
          h(
            'span',
            {},
            'Два мира ведут себя одинаково. Одинаковы ли они? Подберите воздействия и решите, можно ли это установить.'
          )
        )
      ),
      h(
        'div',
        { class: 'row' },
        h('button', { onclick: openFileDialog }, 'Открыть файл'),
        h('button', { onclick: () => openDialog(helpDialog()) }, 'Справка')
      ),
      app.storageError ? h('p', { class: 'warn' }, app.storageError + '. Сохраняйте опыты в файл.') : null,
      h(
        'p',
        { class: 'dim' },
        'Всё считается на вашем устройстве, сеть не нужна. ',
        h('a', { href: 'cosmological-game-ext__.html' }, 'Прототип 2025 года')
      )
    )
  );
  root.hidden = false;
  $('#work').hidden = true;
  refresh(true);
}
export function emblem() {
  const t = document.createElement('template');
  t.innerHTML =
    '<svg class="emblem" viewBox="-50 -32 100 64" aria-hidden="true"><ellipse cx="10" rx="36" ry="24" fill="none" stroke="#66b7dd" stroke-width="1.2" stroke-dasharray="3 3"/><circle cx="-12" r="24" fill="none" stroke="#e0ad4f" stroke-width="1.4"/><path d="M12 0C12 -14 22 -26 44 -30" fill="none" stroke="#e57a62" stroke-width="1.2" stroke-dasharray="3 3"/><circle cx="-12" r="5" fill="#f6c765"/><circle cx="12" r="2.6" fill="#e8ebf2"/></svg>';
  return t.content.firstChild;
}

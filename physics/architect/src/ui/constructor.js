// Конструктор мира (§13.1): основания → пространство и время → законы → начальное состояние → доступ и цели.
// Справа всегда видно, что изменено против образца, что несовместимо и чего ждать. Мир создаётся только по кнопке.
import { h, num, text, show, plural } from './dom.js';
import { app, say } from './app.js';
import { field, numberInput, choice } from './forms.js';
import { openDialog, frameOf, launch } from './dialogs.js';
import { SCENARIOS } from '../scenarios/catalog.js';
import { PROFILES, PARAMS, GROUPS, defaultsOf, isActive, unitOf, checkParam } from '../laws/params.js';
import { lawsOf, MERGES } from '../laws/modules.js';
import { PHASES } from '../laws/compose.js';
import { forecast, inflationEnd, PHASES as EPOCHS, timeline } from '../laws/cosmology.js';
import { elements } from '../systems/orbit.js';
import { paintChart, fit } from '../view/chart.js';
import { COSMIC } from '../core/cosmos.js';
import { KINDS } from '../core/world.js';
import { carrierPane, filePane, nestPane } from './constructor-r6.js';
import {
  dressed,
  levelTag,
  netPane,
  rolePane,
  roleSettings,
  speculativePane,
  structurePane,
} from './constructor-parts.js';
import { ROLES } from '../roles/roles.js';
import { EVENT } from '../paradigms/index.js';

const STEPS = ['Основания', 'Пространство и время', 'Законы', 'Начальное состояние', 'Доступ и цели'];
const PHASE_NAMES = {
  space: 'пространство',
  dynamics: 'движение',
  contacts: 'столкновения',
  matter: 'вещество',
  climate: 'климат',
  life: 'жизнь',
  minds: 'субъекты',
  society: 'общества',
  exotic: 'другие носители',
  nested: 'вложенные миры',
  net: 'событийный мир',
  portals: 'порталы',
  signals: 'сигналы',
  channels: 'каналы',
  rules: 'правила',
};
const clone = x => JSON.parse(JSON.stringify(x));
const newSeed = () =>
  'мир-' +
  Array.from({ length: 6 }, () => 'абвгдежзиклмнопрстуфхцчшэюя0123456789'[Math.floor(Math.random() * 36)]).join('');

export function constructorDialog() {
  let key = 'sandbox',
    config,
    role = 'sandbox',
    task = null,
    step = 0,
    set = null,
    inputs = [],
    timer = 0,
    verdict = [],
    knobs = {};
  const base = () => {
    const c = clone(SCENARIOS[key].config(Object.keys(knobs).length ? { ...knobs } : undefined));
    return { ...c, step: c.step ?? { ...PROFILES[c.profile].step }, params: { ...defaultsOf(c.profile), ...c.params } };
  };
  const load = k => {
    key = k;
    knobs = {};
    config = base();
    task = SCENARIOS[k].task ?? null;
    role = config.role ?? 'sandbox';
    set = roleSettings(config);
  };
  load(key);
  const tabs = h(
    'div',
    { class: 'seg steps-nav', role: 'tablist' },
    STEPS.map((t, i) =>
      h(
        'button',
        {
          role: 'tab',
          'data-step-tab': i,
          onclick: () => {
            step = i;
            draw();
          },
        },
        `${i + 1}. ${t}`
      )
    )
  );
  const pane = h('div', { class: 'scroll build-pane' }),
    diff = h('ul', { class: 'log' }),
    problems = h('ul', { class: 'diags' }),
    facts = h('p', { class: 'dim' }),
    canvas = h('canvas', { class: 'chart small-chart' }),
    ahead = h('p', { class: 'dim' });
  const make = h(
    'button',
    {
      class: 'primary',
      id: 'buildWorld',
      onclick: async () => {
        d.close();
        await launch({
          config: packed(),
          task,
          title: diffs().length ? `${SCENARIOS[key].title}, изменён` : SCENARIOS[key].title,
          view: SCENARIOS[key].view,
        });
      },
    },
    'Создать мир'
  );
  const back = h(
      'button',
      {
        onclick: () => {
          step--;
          draw();
        },
      },
      'Назад'
    ),
    on = h(
      'button',
      {
        onclick: () => {
          step++;
          draw();
        },
      },
      'Дальше'
    );
  const side = h(
    'aside',
    { class: 'build-side' },
    h('h3', {}, 'Отличия от образца'),
    diff,
    h('h3', {}, 'Проверка'),
    problems,
    h('h3', {}, 'Чего ждать'),
    canvas,
    ahead,
    facts
  );
  const d = frameOf(
    'Новый мир',
    tabs,
    h('div', { class: 'build' }, pane, side),
    h('div', { class: 'row end' }, back, on, make)
  );
  d.classList.add('wide');

  const packed = () => dressed(clone(config), role, clone(set));
  const number = (label, unit, get, set, hint) => {
    const i = numberInput(get, v => {
      set(v);
      changed();
    });
    inputs.push(i);
    return field(label, unit, i, hint);
  };
  const paramField = id => {
    const p = PARAMS[id],
      unit = unitOf(config.profile, p.unit);
    const input = p.values
      ? choice(Object.entries(p.values), v => {
          config.params[id] = v;
          changed(true);
        })
      : numberInput(
          () => config.params[id],
          v => {
            const bad = checkParam(config.profile, id, v);
            if (bad) say(`${bad.message} ${bad.fix ?? ''}`, 'error');
            else config.params[id] = v;
            changed();
          }
        );
    if (p.values) input.value = config.params[id];
    else inputs.push(input);
    return h(
      'div',
      { class: 'law' },
      field(p.label, unit, input),
      h('p', { class: 'dim' }, levelTag(id), ' ', p.effect)
    );
  };
  /** Регуляторы образца: одно число перестраивает все его тела. Законы, изменённые раньше, остаются. */
  const knobFields = () => {
    const list = Object.entries(SCENARIOS[key].knobs ?? {});
    return list.length
      ? [
          h('h3', {}, 'Условия встречи'),
          h(
            'div',
            { class: 'two' },
            list.map(([k, q]) =>
              number(
                q.label,
                unitOf(config.profile, q.unit),
                () => knobs[k] ?? q.def,
                v => {
                  if (!(v >= q.min && v <= q.max)) {
                    say(`«${q.label}»: от ${num(q.min)} до ${num(q.max)}.`, 'error');
                    return;
                  }
                  knobs[k] = v;
                  config.bodies = base().bodies;
                  draw();
                }
              )
            )
          ),
          h('p', { class: 'dim' }, 'Тела расставляются заново; правки масс в таблице ниже при этом пропадут.'),
        ]
      : [];
  };
  const params = groups =>
    groups
      .map(g => {
        const ids = PROFILES[config.profile].params.filter(
          id => PARAMS[id].group === g && isActive(PARAMS[id], config.params) && !PARAMS[id].fixed
        );
        return ids.length
          ? h(
              'section',
              {},
              h(
                'h3',
                {},
                GROUPS[g],
                h(
                  'button',
                  {
                    class: 'small plain',
                    onclick: () => {
                      const b = base();
                      for (const id of PROFILES[config.profile].params)
                        if (PARAMS[id].group === g) config.params[id] = b.params[id];
                      changed(true);
                    },
                  },
                  'Сбросить раздел'
                )
              ),
              ids.map(paramField)
            )
          : null;
      })
      .filter(Boolean);

  const PANES = [
    () => [
      h('p', {}, 'Выберите образец. Дальше можно изменить в нём что угодно или сразу создать мир.'),
      h(
        'div',
        { class: 'choices' },
        Object.entries(SCENARIOS).map(([k, s]) =>
          h(
            'button',
            {
              class: k === key ? 'on' : '',
              'aria-pressed': String(k === key),
              'data-base': k,
              onclick: () => {
                load(k);
                changed(true);
              },
            },
            h('strong', {}, s.title),
            h('span', {}, `${s.group}. ${PROFILES[s.config().profile].label} профиль`)
          )
        )
      ),
      h('p', { class: 'dim' }, PROFILES[config.profile].note),
    ],
    () => [
      h(
        'div',
        { class: 'two' },
        number(
          'Такт: числитель',
          '',
          () => config.step.num,
          v => {
            config.step.num = Math.round(v);
          }
        ),
        number(
          'Такт: знаменатель',
          '',
          () => config.step.den,
          v => {
            config.step.den = Math.round(v);
          }
        )
      ),
      h(
        'p',
        { class: 'dim' },
        `Один такт — ${config.step.num}/${config.step.den} ${PROFILES[config.profile].units.time}. Мельче такт — точнее счёт и медленнее мир.`
      ),
      ...(config.profile === COSMIC
        ? params(['space'])
        : config.profile === EVENT
          ? [h('p', {}, 'Пространства здесь нет: близость задают связи, а время — общий шаг.')]
          : [
              h(
                'p',
                {},
                'Пространство этого профиля плоское и не расширяется. Расширение, области и каналы есть у образцов группы «Космос».'
              ),
            ]),
    ],
    () => {
      const r = lawsOf({ profile: config.profile, params: config.params, laws: [] });
      return [
        h(
          'details',
          {},
          h('summary', {}, `Действует законов: ${r.list.length}. Порядок счёта`),
          h(
            'ol',
            { class: 'plain-list' },
            r.order.map(id => {
              const m = r.list.find(x => x.id === id);
              return h(
                'li',
                {},
                h('strong', {}, m.label),
                `, фаза «${PHASE_NAMES[m.phase]}». `,
                h(
                  'span',
                  { class: 'dim' },
                  `Читает: ${Object.keys(m.reads ?? {}).join(', ') || 'ничего'}. Пишет: ${Object.keys(m.writes ?? {})
                    .map(f => (MERGES[f] && r.list.filter(x => x.writes?.[f]).length > 1 ? `${f} (${MERGES[f]})` : f))
                    .join(', ')}.`
                )
              );
            })
          ),
          h(
            'p',
            { class: 'dim' },
            `Фазы такта: ${PHASES.slice(0, -1)
              .map(p => PHASE_NAMES[p])
              .join(' → ')}. Чтение из более поздней фазы — это всегда прошлый такт.`
          )
        ),
        ...params(Object.keys(GROUPS).filter(g => config.profile !== COSMIC || g !== 'space')),
      ];
    },
    () => [
      h(
        'div',
        { class: 'inline' },
        (() => {
          const i = h('input', {
            type: 'text',
            maxlength: 120,
            value: config.seed,
            id: 'seed',
            'aria-label': 'Зерно',
            onchange: () => {
              if (i.value.trim()) config.seed = i.value.trim();
              changed();
            },
          });
          return field('Зерно случайности', '', i);
        })(),
        h(
          'button',
          {
            class: 'small',
            onclick: async () => {
              try {
                await navigator.clipboard.writeText(config.seed);
                say('Зерно скопировано.');
              } catch {
                say('Буфер обмена недоступен: выделите зерно и скопируйте вручную.', 'error');
              }
            },
          },
          'Скопировать'
        ),
        h(
          'button',
          {
            class: 'small',
            onclick: () => {
              config.seed = newSeed();
              changed(true);
            },
          },
          'Новое'
        ),
        h(
          'button',
          {
            class: 'small',
            onclick: () => {
              const b = base();
              Object.assign(config, {
                seed: b.seed,
                ...(b.bodies ? { bodies: b.bodies } : {}),
                ...(b.cosmos ? { cosmos: b.cosmos } : {}),
              });
              changed(true);
            },
          },
          'Сбросить раздел'
        )
      ),
      ...(config.profile === COSMIC
        ? [...space(), ...speculativePane(config, number)]
        : config.profile === EVENT
          ? netPane(config, () => changed(true))
          : [
              ...knobFields(),
              ...bodies(),
              ...structurePane(config, () => changed(true)),
              citizens(),
              ...nestPane(config, () => changed(true)),
              ...carrierPane(config, () => changed(true)),
              ...filePane(config, () => changed(true)),
            ]),
    ],
    () => [
      ...rolePane({
        config,
        role,
        set,
        number,
        pick: k => {
          role = k;
          changed(true);
        },
      }),
      h('h3', {}, 'Цель'),
      SCENARIOS[key].task
        ? h(
            'label',
            { class: 'check' },
            h('input', {
              type: 'checkbox',
              checked: !!task,
              onchange: e => {
                task = e.target.checked ? SCENARIOS[key].task : null;
                changed();
              },
            }),
            'Дать задание образца'
          )
        : h('p', { class: 'dim' }, 'У этого образца нет задания. Его можно выбрать после создания мира.'),
      h(
        'p',
        { class: 'dim' },
        'Свою цель, ограничения и подсказки можно задать потом: «Выгрузить» → «Сделать сценарий».'
      ),
    ],
  ];
  /** Кто живёт в образце. Новых жителей проще селить уже в мире — на нулевом такте это разрешено всем ролям. */
  function citizens() {
    const nameAt = id => config.bodies[Number(String(id).slice(1)) - 1]?.name ?? id,
      rows = [
        ...(config.life ?? []).flatMap(q =>
          (q.lines ?? []).map((l, i) => [
            `Жизнь: ${nameAt(q.body)}, особей ${l.n ?? 20}`,
            () => {
              q.lines.splice(i, 1);
            },
          ])
        ),
        ...(config.society?.groups ?? []).map((g, i) => [
          `Группа «${g.name ?? i + 1}»: ${nameAt(g.body)}, людей ${g.people ?? 100}`,
          config.society.links?.length
            ? () => {
                const id = `g${String(i + 1).padStart(4, '0')}`,
                  old = x => Number(x.slice(1)),
                  shift = x => (old(x) > i + 1 ? `g${String(old(x) - 1).padStart(4, '0')}` : x);
                config.society.links = config.society.links
                  .filter(x => x.a !== id && x.b !== id)
                  .map(x => ({ ...x, a: shift(x.a), b: shift(x.b) }));
                config.society.groups.splice(i, 1);
              }
            : () => config.society.groups.splice(i, 1),
        ]),
      ];
    return h(
      'section',
      {},
      h('h3', {}, 'Жители'),
      rows.length
        ? h(
            'ul',
            { class: 'plain-list' },
            rows.map(([t, drop]) =>
              h(
                'li',
                {},
                t,
                ' ',
                h(
                  'button',
                  {
                    class: 'small',
                    onclick: () => {
                      drop();
                      changed(true);
                    },
                  },
                  'Убрать'
                )
              )
            )
          )
        : null,
      config.minds
        ? h(
            'p',
            {},
            `Носителей: ${config.minds.carriers.length}. `,
            h(
              'button',
              {
                class: 'small',
                onclick: () => {
                  delete config.minds;
                  changed(true);
                },
              },
              'Убрать'
            )
          )
        : null,
      h(
        'p',
        { class: 'dim' },
        `${rows.length || config.minds ? '' : 'Никого. '}Заселить планету и поселить группы можно до первого такта прямо в мире: выберите планету, и справа появятся нужные кнопки.`
      )
    );
  }
  function bodies() {
    const list = config.bodies.map((b, i) => [b, i]).filter(([b]) => !b.tracer),
      dust = config.bodies.length - list.length,
      u = PROFILES[config.profile].units;
    return [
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
              ['Тело', 'Вид', `Масса, ${u.mass}`, ''].map(x => h('th', {}, x))
            )
          ),
          h(
            'tbody',
            {},
            list.slice(0, 40).map(([b, i]) => {
              const m = b.galaxy
                ? h('span', {}, 'сумма частей')
                : numberInput(
                    () => b.m,
                    v => {
                      b.m = v;
                      changed();
                    },
                    { 'aria-label': `Масса: ${b.name}` }
                  );
              if (!b.galaxy) inputs.push(m);
              return h(
                'tr',
                {},
                h('td', {}, b.name ?? `Тело ${i + 1}`),
                h('td', {}, KINDS[b.kind ?? 'body']),
                h('td', {}, m),
                h(
                  'td',
                  {},
                  h(
                    'button',
                    {
                      class: 'small',
                      'aria-label': `Убрать: ${b.name}`,
                      onclick: () => {
                        config.bodies.splice(i, 1);
                        changed(true);
                      },
                    },
                    'Убрать'
                  )
                )
              );
            })
          )
        )
      ),
      h(
        'p',
        { class: 'dim' },
        [
          list.length > 40 ? `Показано 40 тел из ${list.length}.` : '',
          dust ? `Трассеров: ${dust}.` : '',
          'Новые тела удобнее ставить на сцене: там виден прогноз.',
        ]
          .filter(Boolean)
          .join(' ')
      ),
    ];
  }
  function space() {
    const c = (config.cosmos ??= {}),
      g = c.grid,
      out = [];
    if (g)
      out.push(
        h(
          'section',
          {},
          h('h3', {}, 'Сетка газа'),
          h(
            'div',
            { class: 'two' },
            number(
              'Ячеек по стороне',
              '',
              () => g.n ?? 24,
              v => {
                g.n = Math.round(v);
              }
            ),
            number(
              'Сторона',
              'L',
              () => g.size ?? 10,
              v => {
                g.size = v;
              }
            )
          ),
          h(
            'div',
            { class: 'two' },
            number(
              'Размах неоднородностей',
              'доля',
              () => g.amplitude ?? 0,
              v => {
                g.amplitude = v;
              }
            ),
            number(
              'Наклон спектра',
              '',
              () => g.slope ?? -2,
              v => {
                g.slope = v;
              },
              'Чем меньше, тем крупнее пятна.'
            )
          ),
          h(
            'div',
            { class: 'two' },
            number(
              'Корреляционная длина',
              'L, 0 — любая',
              () => g.length ?? 0,
              v => {
                if (v) g.length = v;
                else delete g.length;
              },
              'Размер наименьшего пятна.'
            )
          ),
          h(
            'div',
            { class: 'two' },
            number(
              'Одно сгущение',
              'доля',
              () => g.lump ?? 0,
              v => {
                g.lump = v;
              }
            ),
            number(
              'Температура газа',
              'K',
              () => g.temperature ?? 1000,
              v => {
                g.temperature = v;
              }
            )
          )
        ),
        h(
          'button',
          {
            class: 'small',
            onclick: () => {
              delete c.grid;
              config.params.structure = 'off';
              changed(true);
            },
          },
          'Убрать сетку'
        )
      );
    else
      out.push(
        h('p', {}, 'Сетки газа нет: вещество распределено равномерно.'),
        h(
          'button',
          {
            class: 'small',
            onclick: () => {
              c.grid = { n: 24, size: 10, amplitude: 0.5, slope: -2, temperature: 1000 };
              config.params.structure = 'on';
              changed(true);
            },
          },
          'Добавить сетку'
        )
      );
    out.push(
      h(
        'section',
        {},
        h('h3', {}, 'Области'),
        (c.domains ?? []).length
          ? h(
              'ul',
              { class: 'plain-list' },
              c.domains.map((q, i) =>
                h(
                  'li',
                  {},
                  `${q.name}, ${PROFILES[q.config.profile].label.toLowerCase()} профиль, тел: ${q.config.bodies.length} `,
                  h(
                    'button',
                    {
                      class: 'small',
                      onclick: () => {
                        c.domains.splice(i, 1);
                        c.channels = (c.channels ?? [])
                          .filter(k => k.from !== `d${i + 1}` && k.to !== `d${i + 1}`)
                          .map(k => ({ ...k, from: shift(k.from, i), to: shift(k.to, i) }));
                        changed(true);
                      },
                    },
                    'Убрать'
                  )
                )
              )
            )
          : h('p', { class: 'dim' }, 'Областей нет. Их можно добавить на сцене.')
      )
    );
    return out;
  }
  const shift = (id, gone) => {
    const n = Number(id.slice(1));
    return n - 1 > gone ? `d${n - 1}` : id;
  };

  /** Список отличий от образца словами. */
  function diffs() {
    const b = base(),
      out = [];
    for (const id of PROFILES[config.profile].params)
      if (config.params[id] !== b.params[id]) {
        const v = x => PARAMS[id].values?.[x] ?? num(x, 5);
        out.push(`${PARAMS[id].label}: ${v(b.params[id])} → ${v(config.params[id])}`);
      }
    if (config.step.num * b.step.den !== b.step.num * config.step.den)
      out.push(`Такт: ${b.step.num}/${b.step.den} → ${config.step.num}/${config.step.den}`);
    for (const [k, v] of Object.entries(knobs)) {
      const q = SCENARIOS[key].knobs[k];
      if (v !== q.def) out.push(`${q.label}: ${num(q.def)} → ${num(v)}`);
    }
    if (config.seed !== b.seed) out.push(`Зерно: ${config.seed}`);
    if (b.bodies) {
      if (b.bodies.length !== config.bodies.length) out.push(`Тел: ${b.bodies.length} → ${config.bodies.length}`);
      else
        b.bodies.forEach((x, i) => {
          if (x.m !== config.bodies[i].m) out.push(`Масса «${x.name}»: ${num(x.m, 4)} → ${num(config.bodies[i].m, 4)}`);
        });
    }
    if (b.cosmos) {
      const p = b.cosmos.grid ?? {},
        q = config.cosmos.grid ?? {};
      if (!!b.cosmos.grid !== !!config.cosmos.grid)
        out.push(config.cosmos.grid ? 'Добавлена сетка газа' : 'Сетка газа убрана');
      else
        for (const [k, t] of [
          ['n', 'Ячеек по стороне'],
          ['size', 'Сторона сетки'],
          ['amplitude', 'Размах неоднородностей'],
          ['slope', 'Наклон спектра'],
          ['length', 'Корреляционная длина'],
          ['lump', 'Одно сгущение'],
          ['temperature', 'Температура газа'],
        ])
          if (p[k] !== q[k]) out.push(`${t}: ${num(p[k] ?? 0)} → ${num(q[k] ?? 0)}`);
      if ((b.cosmos.domains?.length ?? 0) !== (config.cosmos.domains?.length ?? 0))
        out.push(`Областей: ${b.cosmos.domains?.length ?? 0} → ${config.cosmos.domains?.length ?? 0}`);
    }
    if (role !== (b.role ?? 'sandbox')) out.push(`Роль: ${ROLES[role].label.toLowerCase()}`);
    if (!task && SCENARIOS[key].task) out.push('Без задания');
    return out;
  }
  /** Что за чем наступит и от чего это зависит. */
  function phasesText(until) {
    const p = config.params,
      list = timeline(p, until),
      T = PROFILES[config.profile].units.time,
      head = list
        .slice(0, 6)
        .map((q, i) => `${EPOCHS[q.phase]} ${i ? `с t = ${num(q.from, 3)}` : 'с начала'}`)
        .join(', затем '),
      why = [];
    if (p.expansion === 'inflation') why.push(`конец инфляции: N/Hᵢ = ${num(inflationEnd(p), 3)} ${T}`);
    if (list.some((q, i) => i && q.phase === 'accelerated'))
      why.push('ускорение — когда Λ перевесит вещество и излучение');
    if (p.structure === 'on')
      why.push(
        `сгущения ждут холода ниже ${num(p.haloCold)} K и выдержки ${num(p.haloTime)} ${T}, звёзды — ещё ${num(p.cloudTime)}, планеты — ещё ${num(p.planetTime)} и тяжёлых элементов от прежних звёзд`
      );
    return `Фазы: ${head}${list.length > 6 ? ' и дальше по кругу' : ''}.${why.length ? ` Зависимости: ${why.join('; ')}.` : ''}`;
  }
  function foresee() {
    const c = canvas.isConnected && fit(canvas),
      u = PROFILES[config.profile].units;
    if (config.profile === COSMIC) {
      const until = config.params.expansion === 'cyclic' ? 2 * config.params.cycP : 12;
      if (c)
        paintChart(c.g, c.W, c.H, {
          series: [
            {
              id: 'f',
              color: '#e0ad4f',
              active: true,
              list: forecast(config.params, until).map(([t, s]) => ({ t, s })),
            },
          ],
          value: p => p.s,
          label: 'ln a',
          unit: '',
          time: u.time,
          now: null,
          hover: null,
          span: 0.05,
        });
      text(ahead, `${phasesText(until)} Масштаб — по формуле закона: это прогноз, а не запись.`);
      show(canvas, true);
      return;
    }
    show(canvas, false);
    if (!config.bodies) {
      text(ahead, 'Прогноза нет: что выйдет, покажет счёт.');
      return;
    }
    const two = config.bodies.filter(b => b.m > 0);
    if (two.length !== 2 || config.params.epsilon > 0 || two.some(b => !b.v || b.galaxy)) {
      text(ahead, two.length > 2 ? 'Тел больше двух: точного прогноза нет, только счёт.' : 'Прогнозировать нечего.');
      return;
    }
    const e = elements(
      { ...two[0], v: two[0].v ?? [0, 0, 0] },
      { ...two[1], v: two[1].v ?? [0, 0, 0] },
      config.params.G
    );
    text(
      ahead,
      e.bound
        ? `Пара связана: эксцентриситет ${num(e.e, 3)}, период ${num(e.period, 4)} ${u.time}.`
        : 'Пара не связана: тела разойдутся.'
    );
  }
  function check() {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const r = await app.client.ask('validate', { config: packed() });
      verdict = [...(r.diagnostics ?? []), ...lawsOf({ profile: config.profile, params: config.params }).diagnostics];
      if (d.isConnected) drawSide();
    }, 200);
  }
  function drawSide() {
    const list = diffs(),
      bad = verdict.filter(x => x.severity === 'error');
    diff.replaceChildren(
      ...(list.length
        ? list.slice(0, 14).map(x => h('li', {}, x))
        : [h('li', { class: 'dim' }, 'Пока ничего не изменено.')]),
      ...(list.length > 14 ? [h('li', { class: 'dim' }, `и ещё ${list.length - 14}`)] : [])
    );
    problems.replaceChildren(
      ...(verdict.length
        ? verdict.slice(0, 8).map(x => h('li', { class: x.severity }, x.message, x.fix ? ' ' + x.fix : ''))
        : [h('li', { class: 'good' }, 'Законы и начальное состояние совместимы.')])
    );
    make.disabled = bad.length > 0;
    const u = PROFILES[config.profile].units;
    text(
      facts,
      `Единицы: ${u.length}, ${u.mass}, ${u.time}. ${PROFILES[config.profile].status[0].toUpperCase() + PROFILES[config.profile].status.slice(1)}${config.bodies ? `. ${config.bodies.length} ${plural(config.bodies.length, 'тело', 'тела', 'тел')}` : ''}.`
    );
    foresee();
  }
  function changed(redraw) {
    if (redraw) draw();
    else {
      inputs.forEach(i => i.sync());
      drawSide();
    }
    check();
  }
  function draw() {
    const top = pane.scrollTop,
      same = pane.dataset.step === String(step);
    inputs = [];
    pane.replaceChildren(...PANES[step]().filter(Boolean));
    pane.dataset.step = step;
    inputs.forEach(i => i.sync());
    pane.scrollTop = same ? top : 0;
    [...tabs.children].forEach((t, i) => t.setAttribute('aria-selected', String(i === step)));
    show(back, step > 0);
    show(on, step < STEPS.length - 1);
    drawSide();
  }
  openDialog(d);
  draw();
  check();
}

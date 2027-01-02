// Части конструктора: роль и её условия, событийный мир, сооружения, пара слоёв и геометрия.
import { h } from './dom.js';
import { check } from './kit.js';
import { choice, field } from './forms.js';
import { ROLES, DEMIURGE_BUDGET } from '../roles/roles.js';
import { PARADIGMS } from '../paradigms/index.js';
import { passportOf } from './axes-view.js';
import { LEVEL_TEXT, LEVELS, levelOf } from '../observation/axes.js';

const idOf = i => 'b' + String(i + 1).padStart(4, '0');
/** Почему роль не подходит этому миру; null — подходит. */
const unfit = {
  researcher: c => (!c.bodies || c.bodies.filter(b => !b.tracer).length < 1 ? 'нужны тела' : null),
  inner: c => (!c.society?.groups?.length ? 'нужна хотя бы одна группа' : null),
  demiurge: c => (c.net ? 'в мире без тел вмешиваться нечем' : null),
};
/** Что роль добавляет к описанию мира. */
export function dressed(config, role, set) {
  const { role: _, budget, group, study, ...c } = config,
    out = { ...c, role };
  if (role === 'demiurge') out.budget = set.budget;
  if (role === 'inner') out.group = set.group ?? 'g0001';
  if (role === 'researcher') out.study = set.study;
  return out;
}
export const roleSettings = c => ({
  budget: c.budget ?? DEMIURGE_BUDGET,
  group: c.group ?? 'g0001',
  study: c.study ?? {
    hidden:
      c.bodies && c.bodies.length > 1
        ? [idOf(c.bodies.findLastIndex ? c.bodies.findLastIndex(b => !b.tracer) : c.bodies.length - 1)]
        : [],
    noise: 0.01,
    every: 12,
    probes: 6,
    tries: 3,
    span: 3,
  },
});
export function rolePane({ config, role, set, number, pick }) {
  const why = k => unfit[k]?.(config),
    more = {
      demiurge: () => [
        number(
          'Запас вмешательств',
          '',
          () => set.budget,
          v => {
            set.budget = Math.max(0, Math.round(v));
          }
        ),
        h('p', { class: 'dim' }, 'Импульс стоит не меньше 1, тело — от 2, местный закон — 5. Наблюдение бесплатно.'),
      ],
      inner: () => [
        (() => {
          const s = choice(
            config.society.groups.map((g, i) => [`g${String(i + 1).padStart(4, '0')}`, g.name ?? `Группа ${i + 1}`]),
            v => {
              set.group = v;
            }
          );
          s.value = set.group;
          return field('Ваша группа', '', s);
        })(),
        h('p', { class: 'dim' }, 'Вы увидите только то, что записано в её архиве.'),
      ],
      researcher: () => [
        h('p', { class: 'sub' }, 'Что скрыть'),
        h(
          'div',
          { class: 'checks' },
          config.bodies
            .map((b, i) => [b, i])
            .filter(([b]) => !b.tracer)
            .slice(0, 40)
            .map(([b, i]) =>
              check(b.name ?? `Тело ${i + 1}`, set.study.hidden.includes(idOf(i)), on => {
                set.study.hidden = on
                  ? [...set.study.hidden, idOf(i)].sort()
                  : set.study.hidden.filter(x => x !== idOf(i));
                pick(role);
              })
            )
        ),
        h(
          'div',
          { class: 'two' },
          number(
            'Погрешность измерения',
            '',
            () => set.study.noise,
            v => {
              set.study.noise = v;
            }
          ),
          number(
            'Измерять каждые',
            'тактов',
            () => set.study.every,
            v => {
              set.study.every = Math.round(v);
            }
          )
        ),
        h(
          'div',
          { class: 'two' },
          number(
            'Проб',
            'до 12',
            () => set.study.probes,
            v => {
              set.study.probes = Math.round(v);
            }
          ),
          number(
            'Отложенных опытов',
            'до 3',
            () => set.study.tries,
            v => {
              set.study.tries = Math.round(v);
            }
          )
        ),
      ],
    }[role];
  return [
    h('h3', {}, 'Кто вы в этом мире'),
    h(
      'div',
      { class: 'choices' },
      Object.entries(ROLES).map(([k, r]) =>
        h(
          'button',
          {
            class: k === role ? 'on' : '',
            'aria-pressed': String(k === role),
            'data-role': k,
            disabled: !!why(k),
            onclick: () => pick(k),
          },
          h('strong', {}, r.label),
          h('span', {}, why(k) ? `Здесь ${why(k)}.` : r.text)
        )
      )
    ),
    ...(more && !why(role) ? [h('section', {}, more())] : []),
  ];
}

/** Событийный мир: паспорт и состав. */
export function netPane(config, redraw) {
  const P = PARADIGMS[config.params.paradigm],
    n = (config.net ??= {}),
    size = k => (n[k] ?? []).length;
  return [
    h('section', {}, h('h3', {}, P.label), passportOf(P.passport)),
    h(
      'p',
      {},
      n.marks
        ? `Сетка ${n.width} × ${n.height}, меток: ${n.marks.length}.`
        : `Узлов: ${size('nodes')}, связей: ${size('links')}${n.agents ? `, агентов: ${n.agents.length}` : ''}.`
    ),
    h(
      'div',
      { class: 'row' },
      h(
        'button',
        {
          class: 'small',
          disabled: !(size('nodes') || n.marks?.length),
          onclick: () => {
            if (n.marks) n.marks = [];
            else {
              n.nodes = [];
              n.links = [];
              delete n.agents;
              delete n.records;
            }
            redraw();
          },
        },
        'Начать с пустого'
      )
    ),
    h(
      'p',
      { class: 'dim' },
      'Узлы и связи удобнее менять уже в мире: до первого такта это разрешено всем ролям, кроме закрытых. Чтобы взять другую парадигму, выберите её образец на первом шаге.'
    ),
  ];
}
/** Сооружения образца. Новые ставятся на сцене: там видно, куда они встанут. */
export function structurePane(config, redraw) {
  const s = config.structures,
    rows = s
      ? [
          ['gates', 'Червоточина'],
          ['strings', 'Струна'],
          ['zones', 'Местный закон'],
        ].flatMap(([k, l]) =>
          (s[k] ?? []).map((q, i) => [
            `${l}: ${q.name ?? i + 1}`,
            () => {
              s[k].splice(i, 1);
              if (!s[k].length) delete s[k];
              if (!Object.keys(s).length) delete config.structures;
            },
          ])
        )
      : [];
  return rows.length
    ? [
        h(
          'section',
          {},
          h('h3', {}, 'Сооружения'),
          h(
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
                      redraw();
                    },
                  },
                  'Убрать'
                )
              )
            )
          )
        ),
      ]
    : [];
}
export function speculativePane(config, number) {
  const c = (config.cosmos ??= {}),
    out = [];
  if (config.params.branes === 'on') {
    const b = (c.branes ??= {});
    b.layers ??= [
      { name: 'Слой A', stock: 1 },
      { name: 'Слой B', stock: 0 },
    ];
    out.push(
      h(
        'section',
        {},
        h('h3', {}, 'Пара слоёв'),
        h(
          'div',
          { class: 'two' },
          number(
            'Расстояние',
            '',
            () => b.gap ?? 1,
            v => {
              b.gap = v;
            }
          ),
          number(
            'Скорость сближения',
            '',
            () => b.speed ?? config.params.braneSpeed,
            v => {
              b.speed = v;
            }
          )
        ),
        h(
          'div',
          { class: 'two' },
          b.layers.map(l =>
            number(
              `${l.name}: запас`,
              '',
              () => l.stock,
              v => {
                l.stock = v;
              }
            )
          )
        )
      )
    );
  }
  if (config.params.quantum === 'on')
    out.push(
      h(
        'section',
        {},
        h('h3', {}, 'Квантовая геометрия'),
        h(
          'p',
          { class: 'dim' },
          `Состояний: ${(c.quantum?.states ?? ['замкнутая', 'плоская', 'открытая']).join(', ')}. Вероятности переходов можно поправить в мире: там же видно, нормирована ли каждая строка.`
        )
      )
    );
  return out;
}
/** Метка уровня (§8.1): что именно меняет параметр — смысл, ход или доступ. */
export const levelTag = id => {
  const k = levelOf(id);
  return h('span', { class: 'level ' + k, title: LEVEL_TEXT[k] }, LEVELS[k]);
};

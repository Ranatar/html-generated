// Редактор сценария (§11.4): цель из условий, ограничения, подсказки и три пробы, сыгранные в ветвях этого мира.
import { h, num, parseNum, plural, text } from './dom.js';
import { app, ask, nameOf, refresh, say, units } from './app.js';
import { confirmDialog, frameOf, launch, openDialog } from './dialogs.js';
import { check, formDialog, input, number, table, textOf, wide } from './kit.js';
import { choice, field } from './forms.js';
import { download } from './files.js';
import { putOnShelf } from './shelf.js';
import { conditionText, CONDITIONS, DEEDS_OF, FNS, OPS } from '../scenarios/tasks/custom.js';
import { draft, goalArgs, puzzleFile, scenarioFile, TRIAL_KINDS } from '../scenarios/editor.js';
import { OUTCOMES } from '../history/series.js';
import { METRICS } from '../history/recorder.js';
import { ROLES } from '../roles/roles.js';

const clone = x => JSON.parse(JSON.stringify(x)),
  HINTS = ['Что измерять', 'Какую связь проверить', 'Готовый расчёт'];
const KINDS = {
  'body.add': 'добавлять тела',
  'body.edit': 'править тела',
  'body.remove': 'удалять тела',
  'body.impulse': 'давать импульс',
  'param.set': 'менять законы',
  'zone.add': 'вводить местные законы',
  'gate.add': 'открывать червоточины',
  'string.add': 'натягивать струны',
  'instrument.add': 'ставить приборы',
  'life.implant': 'заносить жизнь',
  'group.order': 'просить группы',
  'net.add': 'добавлять узлы',
  'net.link': 'связывать узлы',
  'net.set': 'править узлы',
  'net.act': 'действовать в событийном мире',
  'grid.disturb': 'возмущать газ',
};
const fits = k => {
  const f = app.frame;
  return f.net ? /^(net|param)\./.test(k) : f.cosmos ? /^(grid|param)\./.test(k) : !/^(net|grid)\./.test(k);
};
const metrics = () => {
  const f = app.frame;
  return Object.entries(METRICS)
    .filter(([, m]) => (f.net ? m.net === f.net.kind : !m.net && (!m.cosmic || !!f.cosmos)))
    .map(([k, m]) => [k, m.label]);
};
const named = c =>
  conditionText(c).replace(c.kind ?? '\0', `«${OUTCOMES[c.kind] ?? c.kind}»`) + (c.body ? `, ${nameOf(c.body)}` : '');

/** Сыграть сценарий: его мир, ограничения и цель. */
export const playScenario = s =>
  launch({
    config: { ...clone(s.config), ...(s.rules ? { rules: s.rules } : {}) },
    task: s.goal?.done?.length ? { kind: 'scenario.goal', args: goalArgs(s.goal) } : undefined,
    title: s.title,
    view: s.view ?? {},
  });

/** Начать сценарий из открытого мира: по описанию, если он создан здесь, иначе — по его исходному состоянию. */
export async function startEditor() {
  if (app.frame.sealed || app.frame.study || ['researcher', 'inner'].includes(app.config?.role)) {
    say(
      'У закрытых ролей задание задаёт сама роль: своя цель выдала бы скрытое. Соберите мир с другой ролью.',
      'error'
    );
    return;
  }
  if (!app.editor || app.editor.gen !== app.frame.gen) {
    let base = app.config;
    if (!base) {
      const r = await ask('scenario.base');
      if (!r.ok) return;
      base = r.config;
    }
    const { rules, ...config } = clone(base);
    app.editor = {
      gen: app.frame.gen,
      s: {
        ...draft(config),
        title: `${app.title}: сценарий`.slice(0, 120),
        rules: rules ?? { allow: null, max: null },
        view: clone(app.configView ?? {}),
      },
      report: null,
    };
  }
  editor();
}
function conditionDialog(list, done) {
  const kind = Object.entries(CONDITIONS),
    pick = type => {
      const bodies = app.frame.bodies
          .filter(b => !b.tracer)
          .slice(0, 100)
          .map(b => [b.id, b.name]),
        op = { key: 'op', label: 'Сравнение', type: 'choice', options: Object.entries(OPS) },
        value = { key: 'value', label: 'Порог', type: 'number', value: 1 },
        metric = { key: 'metric', label: 'Величина', type: 'choice', options: metrics() },
        who = bodies.length
          ? [
              {
                key: 'body',
                label: 'Чья, если величина тела',
                type: 'choice',
                options: bodies,
                value: app.selected ?? bodies[0][0],
              },
            ]
          : [];
      const fields = {
        event: [
          { key: 'kind', label: 'Событие', type: 'choice', options: Object.entries(OUTCOMES) },
          { key: 'own', label: 'Другой вид события', unit: 'например, star.giant', type: 'text', optional: true },
          { key: 'count', label: 'Сколько раз', type: 'number', value: 1 },
          ...(bodies.length
            ? [
                {
                  key: 'who',
                  label: 'С участием',
                  type: 'choice',
                  optional: true,
                  options: [['', 'кого угодно'], ...bodies],
                },
              ]
            : []),
        ],
        interval: [
          metric,
          ...who,
          op,
          value,
          { key: 'hold', label: 'Сколько держаться', unit: units().T, type: 'number', value: 1 },
        ],
        aggregate: [
          { key: 'fn', label: 'Что считать', type: 'choice', options: Object.entries(FNS) },
          metric,
          ...who,
          { key: 'over', label: 'За какое время', unit: units().T, type: 'number', value: 5 },
          op,
          value,
        ],
        role: [{ key: 'what', label: 'Что', type: 'choice', options: Object.entries(DEEDS_OF) }, op, value],
      }[type];
      formDialog(`Условие: ${CONDITIONS[type]}`, fields, 'Добавить', async ({ own, body, ...q }) => {
        const c = { type, ...q, ...(own ? { kind: own } : {}), ...(body && METRICS[q.metric]?.own ? { body } : {}) };
        if (!q.who) delete c.who;
        if (Object.values(c).some(Number.isNaN)) {
          say('Нужны числа.', 'error');
          return { ok: false };
        }
        list.push(c);
        done();
        return { ok: true };
      });
    };
  const d = frameOf(
    'Какое условие',
    h(
      'div',
      { class: 'choices' },
      kind.map(([k, l]) =>
        h(
          'button',
          {
            'data-condition': k,
            onclick: () => {
              d.close();
              pick(k);
            },
          },
          h('strong', {}, l[0].toUpperCase() + l.slice(1)),
          h(
            'span',
            {},
            {
              event: 'Что-то случилось нужное число раз.',
              interval: 'Порог не нарушается заданное время подряд.',
              aggregate: 'Среднее, крайние значения или размах за промежуток.',
              role: 'Сколько сделал, потратил и насколько заметен игрок.',
            }[k]
          )
        )
      )
    )
  );
  openDialog(d);
}

export function editor() {
  const E = app.editor,
    { s } = E,
    body = h('div'),
    says = h('ul', { class: 'diags' }),
    change = () => {
      E.report = null;
      draw();
    };
  const line = (v, set, props) => {
      const e = input(v ?? '', props);
      e.addEventListener('change', () => {
        set(e.value);
        E.report = null;
        draw();
      });
      return e;
    },
    size = (v, set, min = 0) => {
      const e = number(v === null || v === undefined ? '' : num(v, 6), { placeholder: 'без предела' });
      e.addEventListener('change', () => {
        const x = e.value.trim() ? parseNum(e.value) : null;
        set(x === null || x >= min ? x : null);
        change();
      });
      return e;
    };
  const conditions = (key, title, empty) =>
    h(
      'section',
      {},
      h('h3', {}, title),
      (s.goal[key] ?? []).length
        ? h(
            'ul',
            { class: 'plain-list' },
            s.goal[key].map((c, i) =>
              h(
                'li',
                {},
                named(c),
                ' ',
                h(
                  'button',
                  {
                    class: 'small',
                    onclick: () => {
                      s.goal[key].splice(i, 1);
                      change();
                    },
                  },
                  'Убрать'
                )
              )
            )
          )
        : h('p', { class: 'dim' }, empty),
      h(
        'button',
        { class: 'small', 'data-add': key, onclick: () => conditionDialog(s.goal[key], change) },
        'Добавить условие'
      )
    );
  const capture = async k => {
    const r = await ask('scenario.capture');
    if (!r.ok) return;
    s.trials[k] = r.trial;
    E.report = null;
    say(
      `Проба «${TRIAL_KINDS[k]}» записана из ветви «${app.frame.branches.find(b => b.id === app.frame.branch).name}».`
    );
    draw();
  };
  const verify = async () => {
    say('Прогоняю три пробы…');
    const r = await app.client.ask('scenario.verify', { scenario: clone(s) });
    E.report = r;
    app.toast = null;
    refresh(true);
    draw();
    return r.ok;
  };
  function draw() {
    const list = Object.keys(KINDS).filter(fits),
      branch = app.frame.branches.find(b => b.id === app.frame.branch);
    const combine = choice(
      [
        ['all', 'все условия вместе'],
        ['any', 'любое из условий'],
      ],
      v => {
        s.goal.combine = v;
        change();
      }
    );
    combine.value = s.goal.combine;
    const limited = check('Разрешить только отмеченное', s.rules.allow !== null, on => {
      s.rules.allow = on ? [] : null;
      change();
    });
    body.replaceChildren(
      h(
        'section',
        {},
        field(
          'Название',
          '',
          line(
            s.title,
            v => {
              s.title = v.trim();
            },
            { maxlength: 120, id: 'scenarioTitle' }
          )
        ),
        field(
          'О чём',
          '',
          line(
            s.text,
            v => {
              s.text = v;
            },
            { maxlength: 2000 }
          )
        ),
        field(
          'Цель словами',
          '',
          line(
            s.goal.label,
            v => {
              s.goal.label = v.trim();
            },
            { maxlength: 200 }
          )
        ),
        h(
          'p',
          { class: 'dim' },
          `Мир — «${app.title}», роль: ${ROLES[s.config.role ?? s.config.start?.party.role ?? 'sandbox'].label.toLowerCase()}. ${s.config.start ? `Мир начнётся с состояния, с которого он открыт: t = ${num((s.config.start.tick * s.config.start.step.num) / s.config.start.step.den, 4)}.` : 'Они берутся из того, что вы собрали в конструкторе.'}`
        )
      ),
      conditions('done', 'Успех', 'Без условия успеха сценарий не закончится.'),
      field('Успех — это', '', combine),
      conditions('fail', 'Провал', 'Можно не задавать.'),
      field(
        'Срок',
        units().T,
        size(s.goal.deadline, v => {
          s.goal.deadline = v || null;
        })
      ),
      h(
        'section',
        {},
        h('h3', {}, 'Ограничения'),
        limited,
        s.rules.allow
          ? h(
              'div',
              { class: 'checks' },
              list.map(k =>
                check(KINDS[k], s.rules.allow.includes(k), on => {
                  s.rules.allow = on ? [...s.rules.allow, k] : s.rules.allow.filter(x => x !== k);
                  change();
                })
              )
            )
          : null,
        h(
          'div',
          { class: 'two' },
          field(
            'Вмешательств не больше',
            '',
            size(s.rules.max, v => {
              s.rules.max = v === null ? null : Math.round(v);
            })
          ),
          field(
            'Вмешиваться можно с',
            units().T,
            size(s.rules.after, v => {
              if (v) s.rules.after = v;
              else delete s.rules.after;
            })
          )
        ),
        h('p', { class: 'dim' }, 'Пакет считается по числу правок в нём: скорость пары, например, — это две правки.')
      ),
      h(
        'section',
        {},
        h('h3', {}, 'Подсказки по ступеням'),
        HINTS.map((l, i) =>
          field(
            l,
            '',
            line(
              s.goal.hints[i],
              v => {
                s.goal.hints[i] = v;
              },
              { maxlength: 400 }
            )
          )
        )
      ),
      h(
        'section',
        {},
        h('h3', {}, 'Три пробы'),
        h(
          'p',
          { class: 'dim' },
          `Сыграйте каждую в своей ветви и запишите оттуда. Сейчас показана ветвь «${branch.name}»: ${branch.tick} ${plural(branch.tick, 'такт', 'такта', 'тактов')}.`
        ),
        table(
          ['Проба', 'Записано', 'Итог', ''],
          Object.entries(TRIAL_KINDS).map(([k, l]) => {
            const q = s.trials[k],
              r = E.report?.trials.find(x => x.kind === k);
            return [
              l[0].toUpperCase() + l.slice(1),
              q ? `${q.ticks} тактов, правок ${q.steps.length}` : 'нет',
              r
                ? h(
                    'span',
                    { class: (k === 'success') === (r.status === 'done') ? 'good' : 'bad' },
                    {
                      done: 'засчитано',
                      failed: 'не засчитано',
                      active: 'не засчитано',
                      halted: 'мир остановился',
                      error: 'не запускается',
                    }[r.status] ?? r.status
                  )
                : '—',
              h('button', { class: 'small', 'data-trial': k, onclick: () => capture(k) }, 'Записать из ветви'),
            ];
          })
        )
      )
    );
    says.replaceChildren(
      ...(E.report
        ? E.report.ok
          ? [h('li', { class: 'good' }, 'Все три пробы прошли: сценарий можно класть в каталог.')]
          : E.report.diagnostics.slice(0, 8).map(q => h('li', { class: 'error' }, textOf(q)))
        : [])
    );
    shelfButton.disabled = !E.report?.ok;
  }
  const shelfButton = h(
    'button',
    {
      class: 'primary',
      onclick: async () => {
        try {
          if (await putOnShelf(clone(s))) say('Сценарий лежит в каталоге на главном экране.');
          else say('Запись не читается обратно. Сохраните сценарий в файл.', 'error');
        } catch (err) {
          say(`${err.message} Сохраните сценарий в файл.`, 'error');
        }
      },
    },
    'В каталог'
  );
  const file = async (make, name) => {
    const r = E.report?.ok || (await verify());
    if (r) {
      download(name, JSON.stringify(make(clone(s))));
      say('Файл сохранён.');
    }
  };
  const d = frameOf(
    'Редактор сценария',
    body,
    says,
    h(
      'div',
      { class: 'row end' },
      h(
        'button',
        {
          onclick: async () => {
            if (
              app.frame.tick > app.frame.rootTick &&
              !(await confirmDialog(
                'Сыграть сначала?',
                'Мир начнётся заново с этой целью и ограничениями. Ветви этого мира останутся в автосохранении.',
                'Сыграть'
              ))
            )
              return;
            d.close();
            await playScenario(s);
            app.editor = { ...E, gen: app.frame.gen };
          },
        },
        'Сыграть'
      ),
      h('button', { id: 'verifyScenario', onclick: verify }, 'Проверить пробы'),
      h('button', { onclick: () => file(puzzleFile, 'zadacha.scenario.json') }, 'Задача без ответов'),
      h('button', { onclick: () => file(scenarioFile, 'scenarij.scenario.json') }, 'Файл'),
      shelfButton
    )
  );
  text(d.querySelector('h2'), 'Редактор сценария');
  openDialog(wide(d));
  draw();
}
/** Открытие чужого сценария: описание, условия и запуск. */
export function scenarioCard(s, puzzle, onKeep) {
  const d = frameOf(
    s.title,
    h('p', {}, s.text || 'Без описания.'),
    h('p', {}, h('strong', {}, s.goal.label)),
    h(
      'ul',
      {},
      s.goal.done.map(c => h('li', {}, conditionText(c))),
      s.goal.fail?.map(c => h('li', { class: 'dim' }, `провал: ${conditionText(c)}`))
    ),
    puzzle
      ? h('p', { class: 'dim' }, 'Это задача: решения в файле нет.')
      : h('p', { class: 'dim' }, 'Сценарий проверен тремя пробами.'),
    h(
      'div',
      { class: 'row end' },
      h('button', { onclick: () => d.close() }, 'Отмена'),
      onKeep
        ? h(
            'button',
            {
              onclick: async () => {
                await onKeep();
                d.close();
              },
            },
            'В каталог'
          )
        : null,
      h(
        'button',
        {
          class: 'primary',
          onclick: () => {
            d.close();
            playScenario(s);
          },
        },
        'Играть'
      )
    )
  );
  openDialog(d);
}

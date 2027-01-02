// Досье тезисов (§15.4): тезисы, формализации, опыты, сравнение и обмен с Philosynth.
import { h, num, plural } from './dom.js';
import { app, ask, refresh, say, units } from './app.js';
import { confirmDialog, enterWork, frameOf, openDialog, openFileDialog } from './dialogs.js';
import { end, makeForm, wide } from './kit.js';
import { autosave, download } from './files.js';
import { METRICS } from '../history/recorder.js';
import { OPERATORS, VERDICTS } from '../io/thesis.js';

const button = (t, run, more = {}) => h('button', { class: 'small', onclick: run, ...more }, t),
  TONE = { fits: 'good', contradicts: 'bad', undecided: 'dim' },
  lines = t =>
    t
      .split(/[\n;]/)
      .map(x => x.trim())
      .filter(Boolean),
  file = () =>
    (app.dossier?.source.concept ?? 'tezisy')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'tezisy';
const expectText = e =>
  `${METRICS[e.metric].label}${e.body ? ` (${e.body})` : ''} ${OPERATORS[e.op]} ${num(e.value, 5)}${e.tolerance ? ` ± ${num(e.tolerance, 3)}` : ''} ${METRICS[e.metric].unit} при t = ${num(e.at, 5)}`.replace(
    / +/g,
    ' '
  );

export async function thesisDialog(at = null) {
  const r = await app.client.ask('thesis.get');
  app.dossier = r.dossier ?? null;
  if (!app.dossier) {
    emptyDialog();
    return;
  }
  let chosen =
    at ??
    app.frame?.thesis?.now?.thesis ??
    app.dossier.theses.find(t => t.forms.length)?.id ??
    app.dossier.theses[0]?.id ??
    null;
  const side = h('ul', { class: 'bodies theses' }),
    pane = h('div', { class: 'build-pane' }),
    top = h('p', { class: 'dim' });
  const redraw = async () => {
    const q = await app.client.ask('thesis.get');
    if (!q.dossier) {
      d.close();
      return;
    }
    app.dossier = q.dossier;
    draw();
    refresh(true);
  };
  const act = async (type, q, done) => {
      const x = await ask(type, q);
      if (x.ok) {
        done?.(x);
        await redraw();
      }
      return x;
    },
    edit = (kind, q) => act('thesis.edit', { kind, q });
  const draw = () => {
    const D = app.dossier,
      t = D.theses.find(x => x.id === chosen) ?? D.theses[0];
    if (t) chosen = t.id;
    top.textContent = `${D.source.system === 'philosynth' ? 'Philosynth' : D.source.system}: ${D.source.concept}, редакция ${D.source.revision}. Опыт судит о формализации и её ожидании, а не об истинности тезиса.`;
    side.replaceChildren(
      ...D.theses.map(x =>
        h(
          'li',
          {},
          h(
            'button',
            {
              class: x.id === chosen ? 'on' : '',
              'aria-pressed': String(x.id === chosen),
              'data-thesis': x.id,
              onclick: () => {
                chosen = x.id;
                draw();
                pane.scrollTop = 0;
              },
            },
            h('b', {}, x.id),
            h(
              'span',
              {},
              x.forms.length
                ? `${x.forms.length} ${plural(x.forms.length, 'формализация', 'формализации', 'формализаций')}`
                : 'без правил'
            )
          )
        )
      )
    );
    pane.replaceChildren(...(t ? thesisPane(D, t) : [h('p', { class: 'dim' }, 'Тезисов пока нет.')]));
  };
  function thesisPane(D, t) {
    const own = D.experiments.filter(x => x.thesis === t.id),
      eq = D.equivalences.filter(x => x.thesis === t.id);
    return [
      h('h3', {}, `${t.id}. ${t.kind}`),
      h('p', { class: 'thesis' }, t.text),
      t.interpretation
        ? h(
            'details',
            {},
            h('summary', {}, 'Толкование автора'),
            t.interpretation.split('\n').map(x => h('p', {}, x))
          )
        : null,
      t.limits.length
        ? h(
            'details',
            {},
            h('summary', {}, `Ограничения: ${t.limits.length}`),
            h(
              'ul',
              {},
              t.limits.map(x => h('li', {}, x))
            )
          )
        : null,
      t.related.length ? h('p', { class: 'dim' }, `Связано: ${t.related.join(', ')}.`) : null,
      t.comments.length
        ? [
            h('p', { class: 'sub' }, 'Не формализовано'),
            h(
              'ul',
              {},
              t.comments.map(x => h('li', {}, x))
            ),
          ]
        : null,
      h(
        'div',
        { class: 'row' },
        button('Добавить формализацию', () => formEditor(t), { id: 'newFormalization' }),
        button('Записать неформализуемое', () => commentEditor(t)),
        t.forms.length > 1 ? button('Сравнить формализации', () => compareEditor(t), { id: 'compareForms' }) : null
      ),
      ...t.forms.map(f => {
        const rule = D.rules.find(x => x.id === f.rule),
          mine = own.filter(x => x.form === f.id),
          now = app.frame?.thesis?.now,
          here = now?.thesis === t.id && now?.form === f.id;
        return h(
          'section',
          { class: 'group', 'data-formalization': f.id },
          h('h3', {}, f.title, here ? h('span', { class: 'dim' }, ' на экране') : null),
          f.interpretation ? h('p', {}, f.interpretation) : null,
          h(
            'dl',
            { class: 'facts tall-facts' },
            [
              ['Правило', `${rule.title}, версия ${rule.version}`],
              ['Допущения', f.assumptions.join('; ') || 'не указаны'],
              ['Ограничения', f.limits.join('; ') || 'не указаны'],
              [
                'Ожидание',
                f.expected
                  ? expectText(f.expected) + (f.expected.text ? `. ${f.expected.text}` : '')
                  : 'не задано: опыт запишется без вывода',
              ],
            ].map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])
          ),
          mine.length
            ? h(
                'ul',
                { class: 'plain-list' },
                mine.map(x =>
                  h(
                    'li',
                    {},
                    h('b', { class: TONE[x.verdict] }, VERDICTS[x.verdict]),
                    x.observed
                      ? `: ${num(x.observed.value, 5)} ${x.observed.unit} при t = ${num(x.observed.t, 5)}`
                      : `, t = ${num(x.t, 5)}`,
                    x.edited ? ' — по ходу опыта были правки' : '',
                    h(
                      'span',
                      { class: 'dim' },
                      ` Мир ${x.worldHash.slice(0, 8)}, расчёт ${x.engine}.${x.note ? ' ' + x.note : ''}`
                    )
                  )
                )
              )
            : null,
          h(
            'div',
            { class: 'row' },
            button('Открыть мир', () => openForm(t.id, f), { class: 'small primary' }),
            f.expected
              ? button(
                  'Прогнать до срока',
                  () =>
                    act('thesis.run', { thesis: t.id, form: f.id }, x =>
                      say(`Опыт записан: ${VERDICTS[x.experiment.verdict]}.`)
                    ),
                  { 'data-run': f.id }
                )
              : null,
            here
              ? button('Записать опыт', () =>
                  act('thesis.record', {}, x => say(`Опыт записан: ${VERDICTS[x.experiment.verdict]}.`))
                )
              : null,
            button(
              'Удалить',
              async () => {
                if (
                  await confirmDialog(
                    `Удалить «${f.title}»?`,
                    'Вместе с формализацией исчезнут её опыты и сравнения.',
                    'Удалить'
                  )
                )
                  edit('form.remove', { thesis: t.id, form: f.id });
              },
              { class: 'small danger' }
            )
          )
        );
      }),
      eq.length
        ? [
            h('p', { class: 'sub' }, 'Сравнение формализаций'),
            h(
              'ul',
              { class: 'plain-list' },
              eq.map(x =>
                h(
                  'li',
                  {},
                  `${t.forms.find(f => f.id === x.a)?.title} и ${t.forms.find(f => f.id === x.b)?.title}: `,
                  h('b', { class: x.same ? 'good' : 'bad' }, x.same ? 'совпадают' : 'расходятся'),
                  `. ${x.condition}`
                )
              )
            ),
          ]
        : null,
    ]
      .flat()
      .filter(Boolean);
  }
  async function openForm(thesis, f) {
    await autosave('replace');
    const x = await ask('thesis.open', { thesis, form: f.id });
    if (!x.ok) return;
    app.config = null;
    app.editor = null;
    app.title = `${thesis}: ${f.title}`;
    app.prediction = f.expected ? expectText(f.expected) : '';
    app.guide = {};
    d.close();
    enterWork();
    say(
      x.at !== null
        ? `Доведите мир до t = ${num(x.at)} и запишите опыт: кнопка слева, в разделе «Тезисы».`
        : 'Наблюдайте и запишите опыт, когда будет что записать.'
    );
  }
  function commentEditor(t) {
    const area = h('textarea', { rows: 4, maxlength: 4000, 'aria-label': 'Комментарий' }),
      x = frameOf(
        'Неформализуемое',
        h('p', { class: 'dim' }, 'То, что правилами не выражено, остаётся при тезисе словами и в расчёт не входит.'),
        area,
        end(
          () => x,
          'Записать',
          () => edit('thesis.comment', { thesis: t.id, text: area.value.trim() })
        )
      );
    openDialog(x);
  }
  function formEditor(t) {
    const D = app.dossier,
      here = !!app.config && !app.frame?.sealed,
      rules = [
        ...(here ? [['new', `мир, созданный сейчас: «${app.title}»`]] : []),
        ...D.rules.map(r => [r.id, `${r.title}, версия ${r.version}`]),
      ];
    if (!rules.length) {
      say('Сначала создайте мир из каталога или конструктора: он и станет правилом.', 'error');
      return;
    }
    const metrics = Object.entries(METRICS)
        .filter(([, m]) => !m.hidden)
        .map(([k, m]) => [k, m.label]),
      bodies = (app.frame?.bodies ?? [])
        .filter(b => !b.tracer)
        .slice(0, 100)
        .map(b => [b.id, b.name]);
    const form = makeForm([
      {
        key: 'rule',
        label: 'Правило',
        type: 'choice',
        options: rules,
        hint: 'Одно правило может служить нескольким формализациям.',
      },
      { key: 'title', label: 'Название', type: 'text', max: 200, value: here ? app.title : '' },
      { key: 'interpretation', label: 'Что здесь чему соответствует', type: 'text', max: 4000, value: '' },
      {
        key: 'assumptions',
        label: 'Допущения',
        unit: 'через точку с запятой',
        type: 'text',
        max: 2000,
        optional: true,
      },
      { key: 'limits', label: 'Ограничения', unit: 'через точку с запятой', type: 'text', max: 2000, optional: true },
    ]);
    const want = makeForm([
      {
        key: 'metric',
        label: 'Величина',
        type: 'choice',
        options: [['', 'ожидания нет'], ...metrics],
        value: app.metric,
      },
      {
        key: 'body',
        label: 'У какого тела',
        type: 'choice',
        options: [['', 'у всего мира или пары'], ...bodies],
        value: app.selected ?? '',
      },
      { key: 'op', label: 'Знак', type: 'choice', options: Object.entries(OPERATORS), value: '>=' },
      { key: 'value', label: 'Число', type: 'number', value: 0 },
      { key: 'tolerance', label: 'Допуск', type: 'number', value: 0 },
      { key: 'at', label: 'В момент t', unit: units().T, type: 'number', value: 5 },
      { key: 'text', label: 'Словами', type: 'text', max: 1000, optional: true },
    ]);
    const x = wide(
      frameOf(
        `Формализация тезиса ${t.id}`,
        h('p', { class: 'thesis' }, t.text),
        h(
          'div',
          { class: 'two halves' },
          h('div', {}, form.els),
          h('div', {}, h('p', { class: 'sub' }, 'Ожидаемое наблюдение'), want.els)
        ),
        end(
          () => x,
          'Добавить',
          async () => {
            const q = form.get(),
              e = want.get();
            let rule = q.rule;
            if (rule === 'new') {
              const same = D.rules.find(r => JSON.stringify(r.config) === JSON.stringify(app.config));
              if (same) rule = same.id;
              else {
                const made = await ask('thesis.edit', {
                  kind: 'rule.add',
                  q: { title: app.title || 'Мир', config: app.config },
                });
                if (!made.ok) return made;
                rule = (await app.client.ask('thesis.get')).dossier.rules.at(-1).id;
              }
            }
            return edit('form.add', {
              thesis: t.id,
              rule,
              title: q.title,
              interpretation: q.interpretation,
              assumptions: lines(q.assumptions ?? ''),
              limits: lines(q.limits ?? ''),
              expected: e.metric
                ? {
                    metric: e.metric,
                    body: METRICS[e.metric].own ? e.body || null : null,
                    op: e.op,
                    value: e.value,
                    tolerance: e.tolerance,
                    at: e.at,
                    text: e.text ?? '',
                  }
                : null,
            });
          }
        )
      )
    );
    openDialog(x);
  }
  function compareEditor(t) {
    const opts = t.forms.map(f => [f.id, f.title]),
      form = makeForm([
        { key: 'a', label: 'Первая', type: 'choice', options: opts },
        { key: 'b', label: 'Вторая', type: 'choice', options: opts, value: t.forms[1].id },
        {
          key: 'metric',
          label: 'Величина',
          type: 'choice',
          options: Object.entries(METRICS)
            .filter(([, m]) => !m.hidden)
            .map(([k, m]) => [k, m.label]),
          value: t.forms[0].expected?.metric ?? 'distance',
        },
        {
          key: 'body',
          label: 'У какого тела',
          type: 'text',
          max: 40,
          optional: true,
          hint: 'ID тела, если величина относится к телу',
        },
        { key: 'tolerance', label: 'Допуск', type: 'number', value: 0.01 },
        { key: 'until', label: 'До момента t', type: 'number', value: t.forms[0].expected?.at ?? 5 },
      ]);
    const x = frameOf(
      'Когда формализации совпадают',
      h(
        'p',
        { class: 'dim' },
        'Оба мира считаются от начала и сравниваются по одной величине. Совпадение верно только в указанных условиях.'
      ),
      form.els,
      end(
        () => x,
        'Сравнить',
        () =>
          act('thesis.compare', { q: { thesis: t.id, body: null, ...form.get() } }, q =>
            say(q.equivalence.same ? 'Совпадают в этих условиях.' : 'Расходятся.')
          )
      )
    );
    openDialog(x);
  }
  const d = wide(
    frameOf(
      app.dossier.source.title || 'Досье тезисов',
      top,
      h('div', { class: 'build thesis-view' }, h('aside', { class: 'build-side first' }, side), pane),
      h(
        'div',
        { class: 'row end' },
        button('Добавить тезис', () => {
          const form = makeForm([
              { key: 'id', label: 'Номер', type: 'text', max: 40, optional: true },
              { key: 'text', label: 'Тезис', type: 'text', max: 4000 },
              { key: 'interpretation', label: 'Толкование', type: 'text', max: 4000, optional: true },
            ]),
            x = frameOf(
              'Новый тезис',
              form.els,
              end(
                () => x,
                'Добавить',
                async () => {
                  const q = await edit('thesis.add', form.get());
                  if (q.ok) {
                    chosen = app.dossier.theses.at(-1).id;
                    draw();
                  }
                  return q;
                }
              )
            );
          openDialog(x);
        }),
        button('Открыть файл', () => {
          d.close();
          openFileDialog();
        }),
        button(
          'Сохранить досье',
          async () => {
            const x = await ask('thesis.file');
            if (x.ok) download(`${file()}.thesis.json`, x.text);
          },
          { id: 'saveDossier' }
        ),
        button('Отчёт, Markdown', async () => {
          const x = await ask('thesis.report');
          if (x.ok) download(`${file()}.theses.md`, x.text, 'text/markdown');
        }),
        app.dossier.source.system === 'philosynth'
          ? button('Вернуть в документ Philosynth', giveBack, { id: 'giveBack' })
          : null,
        button(
          'Закрыть досье',
          async () => {
            if (
              await confirmDialog(
                'Закрыть досье?',
                'Тезисы, формализации и опыты останутся только в сохранённых файлах.',
                'Закрыть'
              )
            ) {
              await ask('thesis.drop');
              app.dossier = null;
              d.close();
              refresh(true);
            }
          },
          { class: 'small danger' }
        )
      )
    )
  );
  openDialog(d);
  draw();
}
/** Копия исходного документа с результатами: остальной текст файла не меняется. */
function giveBack() {
  const pick = h('input', {
    type: 'file',
    accept: '.html,text/html',
    hidden: true,
    id: 'philosynthBack',
    onchange: async () => {
      const f = pick.files[0];
      pick.remove();
      if (!f) return;
      const r = await ask('thesis.attach', { text: await f.text() });
      if (!r.ok) return;
      download(f.name.replace(/\.html?$/i, '') + '.opyty.html', r.text, 'text/html');
      say(
        r.revision === app.dossier.source.revision
          ? 'Сохранена копия документа с результатами опытов.'
          : `Сохранена копия. Её редакция ${r.revision}, а тезисы взяты из ${app.dossier.source.revision}.`
      );
    },
  });
  document.body.append(pick);
  pick.click();
}
function emptyDialog() {
  const d = frameOf(
    'Досье тезисов',
    h(
      'p',
      {},
      'Здесь философский тезис связывается с опытами: одному тезису можно дать несколько формализаций и сравнить, что выйдет.'
    ),
    h(
      'p',
      {},
      'Откройте документ, сохранённый из Philosynth, — тезисы, толкования и ограничения прочитаются из него. Или начните со своих.'
    ),
    h(
      'div',
      { class: 'row end' },
      h(
        'button',
        {
          onclick: () => {
            d.close();
            openFileDialog();
          },
        },
        'Открыть файл'
      ),
      h(
        'button',
        {
          class: 'primary',
          id: 'ownTheses',
          onclick: async () => {
            const r = await ask('thesis.new', {});
            if (r.ok) {
              d.close();
              thesisDialog();
            }
          },
        },
        'Начать своё досье'
      )
    )
  );
  openDialog(d);
}
/** Прочитанное досье — до замены открытого. */
export function dossierCard(info, name, diagnostics = []) {
  const s = info.source,
    d = frameOf(
      s.title || 'Досье тезисов',
      h('p', { class: 'dim' }, name),
      h(
        'p',
        {},
        `${info.from === 'philosynth' ? 'Документ Philosynth' : 'Досье'} ${s.concept}, редакция ${s.revision}. Тезисов ${info.theses}, формализаций ${info.forms}, опытов ${info.experiments}.`
      ),
      info.renewed ? h('p', {}, 'Формализации и опыты прежней редакции сохранятся при своих тезисах.') : null,
      s.participants?.length
        ? h('p', { class: 'dim' }, `Участники: ${s.participants.map(p => p.name).join(', ')}.`)
        : null,
      diagnostics.length
        ? h(
            'ul',
            { class: 'diags' },
            diagnostics.map(x => h('li', { class: x.severity }, `${x.message} ${x.fix ?? ''}`))
          )
        : null,
      app.frame?.thesis && !info.renewed
        ? h('p', { class: 'warn' }, 'Открытое досье закроется. Сохраните его, если оно нужно.')
        : null,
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
          'Отмена'
        ),
        h(
          'button',
          {
            class: 'primary',
            id: 'takeDossier',
            onclick: async () => {
              await ask('commit');
              d.close();
              refresh(true);
              thesisDialog();
            },
          },
          'Открыть досье'
        )
      )
    );
  openDialog(d);
}

// Панели выпуска R6: вложенные миры, формы на других носителях, расширения и досье тезисов.
import { h, num, plural, show, text } from './dom.js';
import { app, ask, command, enter, nameOf, units } from './app.js';
import { block } from './panel-living.js';
import { confirmDialog } from './dialogs.js';
import { copyDialog, hailDialog, mailDialog, nestDialog, paceDialog } from './dialogs-nested.js';
import { formDialogNew, linkDialog, passportDialog } from './dialogs-forms.js';
import { extensionsDialog, gaugeDialog } from './dialogs-extensions.js';
import { thesisDialog } from './dialogs-thesis.js';
import { PHASES_NEST } from '../systems/nested.js';
import { FORMS } from '../laws/forms.js';
import { isActive, PARAMS } from '../laws/params.js';

const small = (label, onclick, act, props) =>
    h('button', { class: 'small', onclick, 'data-act': act, ...props }, label),
  dl = rows =>
    h(
      'dl',
      { class: 'facts' },
      rows.map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])
    );
const pct = x => `${num(100 * x, 3)} %`,
  bar = (x, label) =>
    h(
      'div',
      { class: 'bar', role: 'img', 'aria-label': label },
      h('i', { style: `width:${Math.max(0, Math.min(100, 100 * x))}%` })
    ),
  path = id => (app.frame.domain ? `${app.frame.domain}/${id}` : id);

function simCard(q) {
  const T = units().T,
    live = q.phase !== 'ended',
    used = app.frame.nested.quota > 0 ? 1 - q.left / app.frame.nested.quota : 1;
  return h(
    'section',
    { class: 'group', 'data-sim': q.id },
    h(
      'h3',
      {},
      q.name,
      h(
        'span',
        { class: ['slow', 'exhausted', 'halted', 'ended'].includes(q.phase) ? 'warn' : 'dim' },
        ` ${PHASES_NEST[q.phase]}`
      )
    ),
    q.phase === 'running' ? null : h('p', { class: 'warn' }, cap(q.why) + '.'),
    dl([
      ['Хост', q.hostName === q.host ? nameOf(q.host) : q.hostName],
      ['Прошло внутри', live ? `${num(q.t, 4)}, тактов ${q.ticks}` : `тактов ${q.ticks}`],
      ['Темп', `${num(q.rate)} к 1${live ? `, оплачено ${pct(q.flow)}` : ''}`],
      ['Потрачено энергии', `${num(q.paid, 4)}, из них память ${num(q.memory, 3)}`],
      ...(live
        ? [
            ['Такт стоит', `${q.ops} ${plural(q.ops, 'операция', 'операции', 'операций')}`],
            ['Занимает', `${q.cells} чисел`],
            ['Запас хоста', `не трогать ${num(q.keep)}`],
          ]
        : []),
      ['Сообщений', `вниз ${q.sent}, ответов ${q.heard}`],
      ...(live && q.suspects ? [['Догадка о создателе', `есть, групп: ${q.suspects}`]] : []),
    ]),
    h('p', { class: 'sub' }, `Квота: потрачено ${pct(used)}`),
    bar(used, `Потрачено ${pct(used)} квоты`),
    live
      ? h(
          'div',
          { class: 'row' },
          small('Войти', () => enter(path(q.id)), 'in' + q.id, { class: 'small primary' }),
          small('Темп', () => paceDialog(q), 'pace' + q.id),
          small('Сообщение', () => hailDialog(q), 'hail' + q.id),
          small('Копия', () => copyDialog(q), 'copy' + q.id),
          ['paused', 'running', 'slow'].includes(q.phase)
            ? small(
                q.phase === 'paused' ? 'Продолжить' : 'Пауза',
                () => command('nest.pause', { id: q.id, on: q.phase !== 'paused' }),
                'pause' + q.id
              )
            : null,
          small(
            'Прекратить',
            async () => {
              if (
                await confirmDialog(
                  `Прекратить «${q.name}»?`,
                  'Состояние потомка исчезнет. Продолжить его можно будет только из сохранённой копии.',
                  'Прекратить'
                )
              )
                command('nest.stop', { id: q.id });
            },
            'stop' + q.id,
            { class: 'small danger' }
          )
        )
      : null,
    h(
      'details',
      { 'data-key': 'log' + q.id },
      h('summary', {}, `Остановки и причины: ${q.log.length}`),
      h(
        'ul',
        { class: 'log' },
        [...q.log]
          .reverse()
          .map(l => h('li', {}, `t = ${num(l.t, 4)} ${T}, такт ${l.tick}: ${PHASES_NEST[l.phase]} — ${l.why}`))
      )
    ),
    q.mail.length
      ? small(
          `Переписка: ${q.mail.length}`,
          () => mailDialog(app.frame.nested?.sims.find(s => s.id === q.id) ?? q),
          'mail' + q.id
        )
      : null
  );
}
const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : '');
const copyRow = c =>
  h(
    'li',
    {},
    h('b', {}, c.name),
    h('span', { class: 'dim' }, `такт ${c.tick}, ${c.way ? 'летит к' : 'хранит'} ${nameOf(c.holder)}`),
    h(
      'span',
      { class: 'row' },
      c.way ? null : small('Продолжить отсюда', () => command('nest.restore', { copy: c.id }), 'back' + c.id),
      small('Удалить', () => command('nest.drop', { copy: c.id }), 'drop' + c.id)
    )
  );
function formCard(f) {
  const I = FORMS[f.kind];
  return h(
    'section',
    { class: 'group', 'data-form': f.id },
    h(
      'h3',
      {},
      f.name,
      h('span', { class: f.stable ? 'dim' : 'warn' }, f.stable ? ` ${I.label.toLowerCase()}` : ' распадается')
    ),
    h('p', { class: 'sub' }, `Порядок ${pct(f.order)}`),
    bar(f.order, `Порядок ${pct(f.order)}`),
    dl([
      [
        'Носитель',
        f.nodes.length === 1
          ? nameOf(f.nodes[0])
          : `${f.nodes.length} ${plural(f.nodes.length, 'тело', 'тела', 'тел')}`,
      ],
      ['Запас', `${num(f.charge, 3)}; приход ${num(f.income, 2)}, расход ${num(f.spend, 2)}`],
      ...(f.kind === 'plasma' ? [] : [['Обход сигнала', `${num(f.sync, 3)} ${units().T}`]]),
      ['Возраст', `${num(f.age, 3)} ${units().T}${f.parent ? `, копия: ${nameOf(f.parent)}` : ''}`],
    ]),
    h(
      'div',
      { class: 'row' },
      small('Правила', () => passportDialog(f.kind), 'rules' + f.id),
      f.kind === 'network' ? small('Связи', () => linkDialog(f), 'links' + f.id) : null,
      small('Убрать', () => command('form.remove', { id: f.id }), 'gone' + f.id, { class: 'small danger' })
    )
  );
}
const lawRow = l =>
    h(
      'li',
      { 'data-law': l.id },
      h('b', {}, l.title),
      h(
        'span',
        { class: 'dim' },
        l.known
          ? `версия ${l.version}, пишет: ${l.writes.map(w => ({ acceleration: 'ускорение', heating: 'нагрев' })[w]).join(', ')}; ${l.cost} операций на такт`
          : 'в этой сборке не действует'
      )
    ),
  gaugeRow = g => {
    const last = g.log[g.log.length - 1];
    return h(
      'li',
      { 'data-gauge': g.id },
      h('b', {}, g.title),
      h(
        'span',
        {},
        g.lost
          ? 'тело исчезло'
          : last
            ? `${last.value === null ? 'нет значения' : num(last.value, 4)} ${g.unit}${last.error ? ` ± ${num(last.error, 2)}` : ''}`
            : 'показаний ещё нет'
      ),
      small('Журнал', () => gaugeDialog(g.id), 'gauge' + g.id)
    );
  };

/** Справа: вложенные миры, формы, законы и приборы из файла. */
export function buildR6(root) {
  const nested = h('div', { id: 'nested' }),
    forms = h('div', { id: 'forms' }),
    ext = h('div', { id: 'extensions' });
  root.append(nested, forms, ext);
  const drawNested = block(nested, (n, able) => [
    h('h2', {}, 'Вложенные миры'),
    !n?.sims.length
      ? h(
          'p',
          { class: 'dim' },
          able
            ? 'Ни одного. Запустить может группа с умением «Вычисления».'
            : 'Ни у одной группы нет умения «Вычисления».'
        )
      : null,
    ...(n?.sims ?? []).filter(q => q.phase !== 'ended').map(simCard),
    (n?.sims ?? []).some(q => q.phase === 'ended')
      ? h(
          'details',
          { 'data-key': 'ended' },
          h('summary', {}, `Прекращённые: ${n.sims.filter(q => q.phase === 'ended').length}`),
          n.sims.filter(q => q.phase === 'ended').map(simCard)
        )
      : null,
    n?.copies.length
      ? [h('p', { class: 'sub' }, 'Копии'), h('ul', { class: 'plain-list copies' }, n.copies.map(copyRow))]
      : null,
    h('div', { class: 'row' }, small('Запустить мир', nestDialog, 'newNest', { disabled: !able })),
  ]);
  const drawForms = block(forms, list => [
    h('h2', {}, 'Другие носители'),
    h(
      'p',
      { class: 'dim' },
      'Авторская формализация: у каждой формы объявлены носитель, устойчивость, обмен, копирование, среда и гибель.'
    ),
    ...list.map(formCard),
    list.length ? null : h('p', { class: 'dim' }, 'Форм нет.'),
    h('div', { class: 'row' }, small('Добавить форму', formDialogNew, 'newForm')),
  ]);
  const drawExt = block(ext, f => [
    h('h2', {}, 'Расширения'),
    f.laws.length ? h('ul', { class: 'plain-list ext' }, f.laws.map(lawRow)) : null,
    f.gauges.length ? h('ul', { class: 'plain-list ext' }, f.gauges.map(gaugeRow)) : null,
    f.laws.length || f.gauges.length ? null : h('p', { class: 'dim' }, 'Законов и приборов из файла нет.'),
    h('div', { class: 'row' }, small('Законы и приборы', extensionsDialog, 'ext')),
  ]);
  let slow = 0;
  app.listeners.add(() => {
    const f = app.frame;
    if (!f || f.empty) return;
    const space = !!f.cosmos && !f.domain,
      here = !f.sealed && !f.net && !space && !app.draft,
      able = (f.society?.groups ?? []).some(g => g.tech.includes('computing'));
    show(nested, here && f.params.society === 'on' && (!!f.nested || f.params.nesting === 'on'));
    show(forms, here && (!!f.exotic?.length || f.params.exotic === 'on'));
    show(ext, here);
    const beat = f.running ? Math.floor(performance.now() / 500) : `${f.tick}.${f.revision}`;
    if (f.running && beat === slow) return;
    slow = beat;
    const base = `${f.gen}.${f.domain}.${f.branch}|${beat}`;
    if (!nested.hidden) drawNested(base, f.nested, able);
    if (!forms.hidden) drawForms(base, f.exotic ?? []);
    if (!ext.hidden) drawExt(base, f);
  });
}
/** Слева: досье тезисов. */
export function buildThesisLeft() {
  const note = h('p', { class: 'dim' }),
    box = h(
      'div',
      { id: 'theses' },
      h('h2', {}, 'Тезисы'),
      note,
      h('button', { class: 'small', id: 'thesis', onclick: () => thesisDialog() }, 'Досье тезисов'),
      ' ',
      h(
        'button',
        {
          class: 'small',
          id: 'recordThesis',
          hidden: true,
          onclick: async () => {
            const r = await ask('thesis.record', {});
            if (r.ok) thesisDialog(r.experiment.thesis);
          },
        },
        'Записать опыт'
      )
    );
  app.listeners.add(() => {
    const q = app.frame?.thesis;
    text(
      note,
      q
        ? `${q.title || q.concept}: тезисов ${q.theses}, формализаций ${q.forms}, опытов ${q.experiments}.${q.now ? ` Сейчас открыт ${q.now.thesis}.` : ''}`
        : 'Свяжите мир с философским тезисом — своим или из Philosynth.'
    );
    show(box.querySelector('#recordThesis'), !!q?.now && !app.frame.sealed);
  });
  return box;
}
/** Действует ли параметр: нужен, чтобы не предлагать запуск там, где он запрещён. */
export const nestingOn = () => isActive(PARAMS.nestQuota, app.frame.params);

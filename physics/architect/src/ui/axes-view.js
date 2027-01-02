// Оси миров, паспорта моделей и судьба возможностей прототипа.
import { h, show, text } from './dom.js';
import { frameOf, openDialog, startScenario } from './dialogs.js';
import { check, wide } from './kit.js';
import { choice, field } from './forms.js';
import { AXES, checkAxes, MODELS, nearest } from '../observation/axes.js';
import { ONTOLOGIES } from '../observation/ontologies.js';
import { PARADIGMS } from '../paradigms/index.js';
import { PRESETS } from '../laws/cosmology-passports.js';
import { FATES, PROTOTYPE } from './prototype.js';
import { openLab } from './lab-view.js';

const WORDS = {
  trials: 'Доступные опыты',
  dynamics: 'Как меняется мир',
  state: 'Что хранится',
  watch: 'Контрольный опыт',
  limits: 'Чего в модели нет',
  primary: 'Первичные сущности',
  derived: 'Что производно',
  identity: 'Что считается той же вещью',
  causes: 'Допустимые причины',
  memory: 'Где хранится память',
  merge: 'Слияние и распад',
  opens: 'Открытый вопрос',
  level: 'Что меняет модель',
};
export const passportOf = p =>
  h(
    'dl',
    { class: 'passport' },
    Object.entries(WORDS)
      .filter(([k]) => p[k])
      .flatMap(([k, t]) => [h('dt', {}, t), h('dd', {}, p[k])])
  );
const note = h(
  'p',
  { class: 'dim' },
  'Пресет — одна авторская формализация. Он не исчерпывает школу и не решает спор в её пользу.'
);

const go = (d, m, key) => {
  d().close();
  if (m.open === 'world') startScenario(m.scenario);
  else if (m.open === 'net') startScenario(key);
  else openLab();
};
/** Паспорта всех пресетов: космологии и парадигмы. */
export function passportsDialog() {
  const list = [
    ...Object.entries(PRESETS).map(([k, p]) => ['Космология', p.label, k, p.passport, p.scenario]),
    ...Object.entries(MODELS).map(([k, m]) => [
      'Парадигма',
      m.label,
      k,
      (PARADIGMS[k] ?? ONTOLOGIES[k] ?? ONTOLOGIES[m.ontology])?.passport,
      m.open === 'net' ? k : null,
    ]),
  ].filter(x => x[3]);
  const d = frameOf(
    'Паспорта моделей',
    note.cloneNode(true),
    ['Космология', 'Парадигма'].map(g => [
      h('h3', {}, g === 'Космология' ? 'Космологии' : 'Парадигмы'),
      list
        .filter(x => x[0] === g)
        .map(([, label, , p, scenario]) =>
          h(
            'details',
            {},
            h('summary', {}, label),
            passportOf(p),
            h(
              'div',
              { class: 'row' },
              h(
                'button',
                {
                  class: 'small',
                  onclick: () => {
                    d.close();
                    if (scenario) startScenario(scenario);
                    else openLab();
                  },
                },
                scenario ? 'Открыть мир' : 'Открыть «Двойников»'
              )
            )
          )
        ),
    ])
  );
  openDialog(wide(d));
}

/** Оси (§8.2) и таблица сочетаний (§8.4): выбор, его противоречия и ближайшая рабочая модель. */
export function axesDialog() {
  let a = JSON.parse(JSON.stringify(MODELS.materialism.axes));
  const rows = h('div'),
    says = h('ul', { class: 'diags' }),
    near = h('div');
  const start = choice(
    Object.entries(MODELS).map(([k, m]) => [k, m.label]),
    k => {
      a = JSON.parse(JSON.stringify(MODELS[k].axes));
      draw();
    }
  );
  function draw() {
    rows.replaceChildren(
      ...Object.entries(AXES).map(([k, x]) =>
        x.many
          ? h(
              'fieldset',
              {},
              h('legend', {}, x.label),
              Object.entries(x.options).map(([o, l]) =>
                check(l, a[k].includes(o), on => {
                  a[k] = on ? [...a[k], o] : a[k].filter(z => z !== o);
                  verdict();
                })
              )
            )
          : (() => {
              const s = choice(
                Object.entries(x.options),
                v => {
                  a[k] = v;
                  verdict();
                },
                { 'data-axis': k }
              );
              s.value = a[k];
              return field(x.label, '', s);
            })()
      )
    );
    verdict();
  }
  function verdict() {
    const ds = checkAxes(a),
      bad = ds.some(q => q.severity === 'error');
    says.replaceChildren(
      ...(ds.length
        ? ds.map(q => h('li', { class: q.severity }, q.message, q.fix ? ' ' + q.fix : ''))
        : [h('li', { class: 'good' }, 'Сочетание непротиворечиво.')])
    );
    const list = nearest(a).slice(0, 3);
    near.replaceChildren(
      h(
        'p',
        { class: 'sub' },
        bad ? 'Сначала устраните противоречие. Ближайшие рабочие модели' : 'Ближайшие рабочие модели'
      ),
      ...list.map(m =>
        h(
          'p',
          {},
          h('button', { class: 'small', onclick: () => go(() => d, m, m.key) }, m.label),
          ' ',
          m.miss.length
            ? `отличается: ${m.miss.map(k => AXES[k].label.toLowerCase()).join(', ')}`
            : 'совпадает по всем осям: нажмите, чтобы создать этот мир'
        )
      ),
      list[0].miss.length
        ? h(
            'p',
            { class: 'dim' },
            'Мира ровно с такими осями здесь нет: для него не написан закон. Запустить можно ближайший — и помнить, чем он отличается.'
          )
        : ''
    );
  }
  const d = frameOf(
    'Оси мира',
    h(
      'p',
      {},
      'Мир задают независимые выборы, а не название школы. Отметьте, что в нём есть, и увидите противоречия и ближайшую модель, которую здесь можно запустить.'
    ),
    h(
      'div',
      { class: 'build' },
      h('div', { class: 'scroll build-pane' }, field('Начать с модели', '', start), rows),
      h('aside', { class: 'build-side' }, h('h3', {}, 'Совместимость'), says, near)
    )
  );
  openDialog(wide(d));
  draw();
}

/** Судьба каждой возможности прототипа (§16.3): работает, заменена или снята. */
export function prototypeDialog() {
  const kind = choice(
      [['', 'Всё'], ...Object.entries(FATES).map(([k, v]) => [k, v])],
      v => {
        rows.forEach(([el, f]) => show(el, !v || f === v));
        sections.forEach(([el, k]) =>
          show(
            el,
            rows.some(r => r[2] === k && !r[0].hidden)
          )
        );
      },
      { 'aria-label': 'Судьба' }
    ),
    rows = [],
    sections = [];
  const body = Object.entries(PROTOTYPE).map(([g, list]) => {
    const ul = h(
        'ul',
        { class: 'fates' },
        list.map(([name, fate, why, open]) => {
          const li = h(
            'li',
            {},
            h('strong', {}, name),
            h('span', { class: 'fate ' + fate }, FATES[fate]),
            h(
              'p',
              { class: 'dim' },
              why,
              open
                ? [
                    ' ',
                    h(
                      'button',
                      {
                        class: 'plain link',
                        onclick: () => {
                          d.close();
                          if (open === 'lab') openLab();
                          else startScenario(open);
                        },
                      },
                      'Открыть'
                    ),
                  ]
                : null
            )
          );
          rows.push([li, fate, g]);
          return li;
        })
      ),
      s = h('section', {}, h('h3', {}, g), ul);
    sections.push([s, g]);
    return s;
  });
  const count = Object.keys(FATES)
      .map(
        k =>
          `${FATES[k]}: ${
            Object.values(PROTOTYPE)
              .flat()
              .filter(x => x[1] === k).length
          }`
      )
      .join(', '),
    total = h('p', { class: 'dim' });
  text(total, `Всего пунктов ${Object.values(PROTOTYPE).flat().length}. ${count[0].toUpperCase() + count.slice(1)}.`);
  const d = frameOf(
    'Возможности прототипа',
    h('p', {}, 'Что стало с каждой кнопкой и ползунком первой версии. Большинство её настроек меняли только вид.'),
    field('Показать', '', kind),
    total,
    body
  );
  openDialog(wide(d));
}

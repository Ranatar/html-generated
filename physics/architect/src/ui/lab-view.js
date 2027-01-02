// Экран «Двойников»: два мира рядом, общий протокол воздействий и вывод. Всё, что здесь есть, пришло проекцией:
// скрытого состояния у страницы нет, пока исполнитель его не раскроет.
import { h, $, plural } from './dom.js';
import { app, ask, say, refresh } from './app.js';
import { choice } from './forms.js';
import { download } from './files.js';
import { home } from './dialogs.js';
import { ONTOLOGIES, WORLD_KEYS, worldDef } from '../observation/ontologies.js';
import { CLAIMS } from '../observation/lab.js';

const clone = x => JSON.parse(JSON.stringify(x));
let setup = 'choose',
  own = null,
  problems = [];
const KNOWN = [
  [
    'materialism.plain',
    'dualism.epiphenomenal',
    'Материализм и эпифеноменализм',
    'Переживания нет — или оно есть, но ни на что не влияет',
  ],
  [
    'materialism.plain',
    'dualism.interactive',
    'Материализм и взаимодействие',
    'Переживания нет — или оно действует на тело',
  ],
  ['information.chain', 'information.hub', 'Цепочка и общий узел', 'Одно сообщение идёт по сетям разной связности'],
  [
    'information.hub',
    'information.budget',
    'Общий узел и бюджет',
    'Тот же узел без ограничений и с одной операцией за такт',
  ],
];

export function openLab() {
  app.lab = null;
  setup = 'choose';
  problems = [];
  open();
}
export function showLab(lab) {
  app.lab = lab;
  setup = 'run';
  open();
}
function open() {
  $('#home').hidden = true;
  $('#work').hidden = true;
  $('#lab').hidden = false;
  refresh(true);
  draw();
  $('#lab').scrollTop = 0;
}
const leave = () => {
  $('#lab').hidden = true;
  home();
};

async function begin(config) {
  const r = await app.client.ask('lab.new', { config: { seed: String(Math.floor(Math.random() * 1e9)), ...config } });
  problems = r.diagnostics ?? [];
  if (r.ok) {
    app.lab = r.lab;
    setup = 'run';
  } else if (setup !== 'own') say(problems[0]?.message ?? 'Опыт не начался.', 'error');
  draw();
}
async function act(what, data) {
  const r = await ask('lab.do', { what, ...data });
  if (r.lab) app.lab = r.lab;
  draw();
  return r;
}

function draw() {
  const root = $('#lab');
  root.replaceChildren(
    h(
      'div',
      { class: 'lab' },
      h(
        'div',
        { class: 'lab-top' },
        h('button', { class: 'brand', onclick: leave }, 'Архитектор Вселенной'),
        h('h1', {}, 'Двойники'),
        setup !== 'choose' ? h('button', { onclick: openLab }, 'Другой опыт') : null
      ),
      ...(setup === 'choose' ? chooser() : setup === 'own' ? editor() : runner())
    )
  );
}

// ---------- выбор опыта ----------
function chooser() {
  return [
    h(
      'p',
      { class: 'lead' },
      'Перед вами два мира. Вы задаёте воздействия, прибор показывает, что стало видно. Остальное скрыто. Вопрос не в том, что у миров внутри, а в том, можно ли это узнать отсюда.'
    ),
    h(
      'div',
      { class: 'cards' },
      h(
        'button',
        { class: 'card first', id: 'blind', onclick: () => begin({ blind: true }) },
        h('strong', {}, 'Вслепую'),
        h(
          'span',
          {},
          'Игра сама выберет два мира. Найдите воздействие, которое их различает, или обоснуйте, что его нет.'
        )
      ),
      h(
        'button',
        {
          class: 'card',
          id: 'ownWorlds',
          onclick: () => {
            own = { a: clone(worldDef('materialism.plain')), b: clone(worldDef('dualism.epiphenomenal')) };
            setup = 'own';
            problems = [];
            draw();
          },
        },
        h('strong', {}, 'Свои законы'),
        h('span', {}, 'Вы — автор: запишите переменные и законы обоих миров и проверьте, различимы ли они.')
      )
    ),
    h('h2', {}, 'Известные пары'),
    h('p', { class: 'dim' }, 'Здесь известно, что сравнивается, но внутреннее состояние по-прежнему скрыто.'),
    h(
      'div',
      { class: 'choices' },
      KNOWN.map(([a, b, name, text]) =>
        h(
          'button',
          { 'data-pair': `${a}|${b}`, onclick: () => begin({ a, b, role: 'explorer' }) },
          h('strong', {}, name),
          h('span', {}, text)
        )
      )
    ),
  ];
}

// ---------- свои миры ----------
function editor() {
  const side = k => {
    const w = own[k],
      preset = choice(
        [['', 'Свой набор'], ...WORLD_KEYS.map(x => [x, `${ONTOLOGIES[x.split('.')[0]].label}: ${worldDef(x).label}`])],
        v => {
          if (v) {
            own[k] = clone(worldDef(v));
            problems = [];
            draw();
          }
        }
      );
    preset.value = w.key ?? '';
    const touch = () => {
        w.key = '';
        w.ontology = undefined;
      },
      rules = h('textarea', {
        rows: Math.max(3, w.rules.length + 1),
        class: 'mono',
        spellcheck: 'false',
        'data-rules': k,
        oninput: () => {
          w.rules = rules.value
            .split('\n')
            .map(x => x.trim())
            .filter(Boolean);
          touch();
        },
      });
    rules.value = w.rules.join('\n');
    const cell = (v, f, props) => {
      const i = h('input', {
        type: 'text',
        value: String(v[f]),
        ...props,
        onchange: () => {
          v[f] = f === 'id' || f === 'label' ? i.value.trim() : Number(i.value);
          touch();
        },
      });
      return h('td', {}, i);
    };
    return h(
      'section',
      { class: 'lab-world' },
      h('h2', {}, k === 'a' ? 'Мир 1' : 'Мир 2'),
      h('label', { class: 'field' }, h('span', {}, 'Образец'), preset),
      h(
        'table',
        { class: 'data vars' },
        h(
          'thead',
          {},
          h(
            'tr',
            {},
            ['Имя', 'Значений', 'Начало', 'Видна', ''].map(x => h('th', {}, x))
          )
        ),
        h(
          'tbody',
          {},
          w.vars.map((v, i) =>
            h(
              'tr',
              {},
              cell(v, 'id', { 'aria-label': 'Имя переменной' }),
              cell(v, 'size', { 'aria-label': 'Число значений', inputmode: 'numeric' }),
              cell(v, 'init', { 'aria-label': 'Начальное значение', inputmode: 'numeric' }),
              h(
                'td',
                {},
                h('input', {
                  type: 'checkbox',
                  checked: !!v.open,
                  'aria-label': 'Видна прибору',
                  onchange: e => {
                    v.open = e.target.checked;
                    touch();
                  },
                })
              ),
              h(
                'td',
                {},
                h(
                  'button',
                  {
                    class: 'small',
                    'aria-label': `Убрать ${v.id}`,
                    onclick: () => {
                      w.vars.splice(i, 1);
                      touch();
                      draw();
                    },
                  },
                  'Убрать'
                )
              )
            )
          )
        )
      ),
      h(
        'button',
        {
          class: 'small',
          onclick: () => {
            w.vars.push({ id: 'y' + w.vars.length, label: '', size: 2, init: 0, open: false });
            touch();
            draw();
          },
        },
        'Добавить переменную'
      ),
      h('label', { class: 'field' }, h('span', {}, 'Законы, по одному в строке'), rules)
    );
  };
  return [
    h(
      'p',
      {},
      "Штрих — новое значение: x' = x ⊕ u. Вход u задаёт экспериментатор. Операции: ⊕ (или ^), ∧ (&), ∨ (|), ¬ (!), =, ≠, + и выбор «a ? b : c». Переменная без закона не меняется. Значение со штрихом справа берётся из этого же такта."
    ),
    h('div', { class: 'lab-pair' }, side('a'), side('b')),
    problems.length
      ? h(
          'ul',
          { class: 'diags', id: 'labProblems' },
          problems.map(x =>
            h(
              'li',
              { class: x.severity },
              h('b', {}, /^a\b/.test(x.path) ? 'Мир 1: ' : /^b\b/.test(x.path) ? 'Мир 2: ' : ''),
              x.message,
              x.fix ? ' ' + x.fix : ''
            )
          )
        )
      : null,
    h(
      'div',
      { class: 'row' },
      h(
        'button',
        {
          class: 'primary',
          id: 'labStart',
          onclick: () => {
            for (const k of ['a', 'b']) own[k].label ||= 'Свой мир';
            begin({ a: own.a.key || own.a, b: own.b.key || own.b, role: 'author' });
          },
        },
        'Начать опыт'
      )
    ),
  ];
}

// ---------- опыт ----------
/** Прогон: такты идут слева направо, строка на действие и по строке на показание каждого мира. */
function strip(lab, run, live) {
  const cols = run.rows,
    cellOf = (r, i, w, id) =>
      h(
        'td',
        {
          class: [
            run.split === i ? 'split' : '',
            r.seen[0][id] !== r.seen[1][id] ? 'differ' : '',
            'v' + Math.min(2, r.seen[w][id]),
          ].join(' '),
        },
        String(r.seen[w][id])
      );
  return h(
    'div',
    { class: 'scroll strip' + (live ? ' live' : '') },
    h(
      'table',
      {},
      h(
        'tbody',
        {},
        h(
          'tr',
          {},
          h('th', {}, 'Такт'),
          cols.map(r => h('td', { class: 'k' }, String(r.k)))
        ),
        h(
          'tr',
          {},
          h('th', {}, 'Воздействие'),
          cols.map(r => h('td', { class: 'u' }, r.action === null ? '' : lab.actions[r.action]))
        ),
        lab.open.flatMap(v =>
          [0, 1].map(w =>
            h(
              'tr',
              { class: w ? 'second' : 'firstw' },
              h('th', {}, `${lab.alias[w]}: ${v.label || v.id}`),
              cols.map((r, i) => cellOf(r, i, w, v.id))
            )
          )
        ),
        lab.probe && cols[0].hidden
          ? [0, 1].map(w =>
              h(
                'tr',
                { class: 'hiddenrow' },
                h('th', {}, `${lab.alias[w]}: скрытое`),
                cols.map(r =>
                  h(
                    'td',
                    {},
                    Object.entries(r.hidden[w])
                      .map(([k, x]) => `${k}=${x}`)
                      .join(' ') || 'нет такого состояния'
                  )
                )
              )
            )
          : null
      )
    )
  );
}
const VERDICT = {
  equivalent: c =>
    `Миры эквивалентны для этого протокола: игра обошла все достижимые пары состояний (${c.pairs}) при любых воздействиях, и показания нигде не разошлись.`,
  distinguished: (c, lab) =>
    `Миры различимы. Кратчайший опыт: ${c.shortest.length ? c.shortest.map(k => `«${lab.actions[k]}»`).join(', ') : 'показания разные с самого начала'}.`,
  undecided: () => 'Полный обход не уместился в предел. Для этих миров остаётся только вывод по проведённым опытам.',
};
const COMMENT = {
  distinguished: c => `Контрпример есть в вашем протоколе: прогон ${c.found.run + 1}, такт ${c.found.step}.`,
  same: c =>
    c.right
      ? `Вывод верен в своих границах. Прибор: видимое состояние мира, показания целые и точные. Воздействия: те, что вы подавали, всего ${c.runs} ${plural(c.runs, 'прогон', 'прогона', 'прогонов')}. Горизонт: не длиннее ${c.horizon} ${plural(c.horizon, 'такта', 'тактов', 'тактов')}. О других воздействиях, приборах и сроках он ничего не говорит.`
      : c.runs
        ? 'Вывод не подтверждается: в протоколе показания расходятся.'
        : 'Опытов не было, поэтому сказать нечего.',
  equivalent: c =>
    c.right
      ? 'Вывод верен. Ни один опыт с этим прибором не отличит один мир от другого.'
      : c.truth === 'undecided'
        ? 'Вывод не подтверждён: перебор опытов упёрся в предел. Различающий опыт не найден, но и его отсутствие не доказано.'
        : 'Вывод неверен: различающий опыт существует.',
  unknown: c =>
    c.right
      ? c.runs
        ? 'Вывод верен: установить эквивалентность здесь не удаётся.'
        : 'Вывод верен: опытов не было, а без них судить не о чем.'
      : 'Данных хватало: вопрос решается.',
};
/** Что следует из протокола само, без догадок: по умолчанию — «не различены». */
const suggested = lab => {
  const done = lab.runs.filter(r => r.rows.length > 1);
  return !done.length
    ? 'Опытов ещё не было: пока верно только «недостаточно данных».'
    : done.some(r => r.split !== null)
      ? 'В протоколе есть расхождение: он сам говорит «различимы».'
      : 'Показания совпали везде, где вы смотрели. Без доказательства это «не различены», а не «эквивалентны».';
};
function runner() {
  const lab = app.lab,
    run = lab.runs[lab.runs.length - 1],
    c = lab.claim,
    past = lab.runs
      .slice(0, -1)
      .map((r, i) => [r, i])
      .filter(([r]) => r.rows.length > 1)
      .reverse();
  return [
    h(
      'p',
      { class: 'lead' },
      c || lab.disclosed
        ? 'Миры раскрыты.'
        : 'Воздействие применяется к обоим мирам сразу. Прибор показывает только видимое состояние.'
    ),
    strip(lab, run, true),
    c
      ? null
      : h(
          'div',
          { class: 'row lab-actions' },
          lab.actions.map((a, i) =>
            h(
              'button',
              { class: 'primary', 'data-act': i, onclick: () => act('act', { action: i }) },
              /^[01]$/.test(a) ? `Подать ${a}` : a[0].toUpperCase() + a.slice(1)
            )
          ),
          h('button', { id: 'labRestart', onclick: () => act('restart'), disabled: run.rows.length < 2 }, 'Сначала')
        ),
    h(
      'p',
      { class: run.split === null ? 'dim' : 'bad-note' },
      run.split === null
        ? run.rows.length > 1
          ? 'В этом прогоне показания совпадают.'
          : 'Прогон ещё не начат.'
        : `Показания разошлись на такте ${run.split}.`
    ),
    past.length
      ? h(
          'details',
          {},
          h('summary', {}, `Прежние прогоны: ${past.length}`),
          past
            .slice(0, 20)
            .map(([r, i]) =>
              h(
                'div',
                {},
                h(
                  'p',
                  { class: 'dim' },
                  `Прогон ${i + 1}${r.split === null ? '' : `, расхождение на такте ${r.split}`}`
                ),
                strip(lab, r)
              )
            )
        )
      : null,
    c
      ? h(
          'section',
          { class: 'verdict ' + (c.right ? 'good' : 'bad'), id: 'verdict' },
          h('h2', {}, `Ваш вывод: ${CLAIMS[c.claim].toLowerCase()}`),
          h('p', {}, COMMENT[c.claim](c)),
          h('p', {}, VERDICT[c.truth](c, lab))
        )
      : h(
          'section',
          {},
          h('h2', {}, 'Вывод'),
          h('p', { class: 'dim' }, suggested(lab)),
          h(
            'div',
            { class: 'choices' },
            Object.entries({
              distinguished: 'Есть опыт, после которого показания разные',
              same: 'Совпали во всех проведённых прогонах, и только',
              equivalent: 'Никакой опыт с этим прибором их не различит',
              unknown: 'По этим опытам судить нельзя',
            }).map(([k, t]) =>
              h(
                'button',
                { 'data-claim': k, onclick: () => act('claim', { claim: k }) },
                h('strong', {}, CLAIMS[k]),
                h('span', {}, t)
              )
            )
          ),
          lab.role === 'explorer' && !lab.disclosed
            ? h(
                'p',
                { class: 'dim' },
                'После вывода опыт закрывается, и миры раскрываются. ',
                h('button', { class: 'small plain', onclick: () => act('disclose') }, 'Раскрыть без вывода')
              )
            : null
        ),
    lab.worlds
      ? h(
          'div',
          { class: 'lab-pair' },
          lab.worlds.map((w, i) =>
            h(
              'section',
              { class: 'lab-world' },
              h('h2', {}, `${lab.alias[i]}: ${w.label.toLowerCase()}`),
              w.ontology ? h('p', {}, h('b', {}, w.ontology), `. ${w.text}`) : w.text ? h('p', {}, w.text) : null,
              h('pre', { class: 'mono' }, w.rules.join('\n')),
              h(
                'p',
                { class: 'dim' },
                w.vars
                  .map(v => `${v.id}: ${v.label || 'без названия'}, начало ${v.init}${v.open ? '' : ', скрыта'}`)
                  .join('; ') + '.'
              ),
              w.passport.length
                ? h(
                    'details',
                    {},
                    h('summary', {}, 'Паспорт онтологии'),
                    h(
                      'dl',
                      { class: 'passport' },
                      w.passport.map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])
                    ),
                    h('p', { class: 'dim' }, 'Это авторская игровая формализация. Школу целиком она не описывает.')
                  )
                : null
            )
          )
        )
      : null,
    lab.worlds
      ? h(
          'div',
          { class: 'row' },
          h(
            'button',
            { id: 'labProbe', 'aria-pressed': String(lab.probe), onclick: () => act('probe') },
            lab.probe ? 'Убрать авторский прибор' : 'Авторский прибор: читать скрытое'
          ),
          lab.sensor
            ? null
            : h('button', { id: 'labSensor', onclick: () => act('sensor') }, 'Поставить датчик внутри мира')
        )
      : null,
    lab.worlds
      ? h(
          'p',
          { class: 'dim' },
          'Авторский прибор расширяет протокол, но не мир. Датчик внутри мира — новый закон: скрытое начинает действовать на видимое, и это уже другая пара миров.'
        )
      : null,
    lab.log.length
      ? h(
          'ul',
          { class: 'log' },
          lab.log.map(x => h('li', {}, x))
        )
      : null,
    h(
      'div',
      { class: 'row' },
      h('button', { id: 'labSave', onclick: save }, lab.worlds ? 'Сохранить опыт' : 'Сохранить протокол')
    ),
    h(
      'p',
      { class: 'dim' },
      lab.worlds
        ? ''
        : 'До раскрытия в файл попадает только протокол показаний. Страница хранит миры на вашем устройстве, поэтому тайна держится на правилах игры, а не на шифровании.'
    ),
  ];
}
async function save() {
  const r = await ask('lab.export');
  if (!r.ok) return;
  download(r.full ? 'dvoiniki.lab.json' : 'dvoiniki.protocol.json', r.text);
  say(r.full ? 'Опыт сохранён: миры, протокол и вывод.' : 'Сохранён протокол показаний.');
}

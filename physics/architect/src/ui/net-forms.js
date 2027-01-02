// Формы событийного мира: что можно добавить, связать, поправить и сделать в каждой парадигме.
import { app, command, nameOf } from './app.js';
import { formDialog } from './kit.js';
import { NODE_RULES } from '../paradigms/information.js';

const net = () => app.frame.net,
  others = id =>
    net()
      .nodes.filter(n => n.id !== id)
      .map(n => [n.id, n.name]);
const NAME = { key: 'name', label: 'Имя', type: 'text', optional: true, max: 120 },
  PLACE = { key: 'x', label: 'Место', type: 'vector', names: ['x', 'y'], value: [0, 0] };
const views = (v = {}) =>
  net().features.map(f => ({
    key: 'view.' + f.id,
    label: f.name,
    unit: `от 0 до ${net().values - 1}, пусто — нет опыта`,
    type: 'number',
    optional: true,
    value: v[f.id],
  }));
/** Опыт потока собирается из полей «view.признак» обратно в один набор. */
const fold = q => {
  const out = {},
    view = {};
  for (const [k, v] of Object.entries(q))
    if (k.startsWith('view.')) view[k.slice(5)] = v;
    else out[k] = v;
  return Object.keys(view).length ? { ...out, view } : out;
};

/** add и set — поля; link — числа связи; acts — действия над узлом: [подпись, когда доступно, что отправить или какое окно]. */
export const FORMS = {
  idealism: {
    add: () => [
      NAME,
      { key: 'community', label: 'Сообщество', type: 'text', value: net().communities[0] ?? 'Общая', max: 120 },
      { key: 'primal', label: 'Первичный поток: у него нет сообщества, с ним сверяются все', type: 'flag' },
      ...views(),
    ],
    clean: ({ community, primal, ...q }) => ({ ...q, ...(primal ? { primal } : { community }) }),
    set: r => [
      { ...NAME, optional: false, value: r.name },
      ...(r.primal ? [] : [{ key: 'community', label: 'Сообщество', type: 'text', value: r.community }]),
      ...views(r.view),
    ],
    acts: () => [],
    note: 'Поток опыта сообщает о признаках то, что сам пережил. Общей вещь становится, когда её согласно записали достаточно потоков.',
  },
  panpsychism: {
    add: () => [
      NAME,
      { ...PLACE, value: [3, 2] },
      { key: 'inner', label: 'Внутреннее состояние', unit: 'от 0 до 1', type: 'number', value: 0.5 },
    ],
    set: r => [
      { ...PLACE, value: r.x },
      { key: 'inner', label: 'Внутреннее состояние', unit: 'от 0 до 1', type: 'number', value: r.inner },
    ],
    link: e => [
      { key: 'ab', label: 'Сила туда', unit: 'от 0 до 1', type: 'number', value: e?.ab ?? 0.9 },
      { key: 'ba', label: 'Сила обратно', unit: 'от 0 до 1', type: 'number', value: e?.ba ?? 0.9 },
    ],
    note: 'Место на объединение не влияет: субъектами элементы делает только связь в обе стороны.',
    acts: id => {
      const s = net().subjects.find(q => q.members.includes(id));
      return [
        [
          'Записать переживание',
          () =>
            formDialog('Запись', [{ key: 'text', label: 'Что пережито', type: 'text', max: 200 }], 'Записать', q =>
              act({ do: 'record', carrier: id, ...q })
            ),
        ],
        ['Заменить элемент', () => act({ do: 'replace', carrier: id })],
        ['Скопировать субъекта', () => act({ do: 'copy', subject: s.id })],
        [
          s.running ? 'Остановить субъекта' : 'Возобновить субъекта',
          () => act({ do: 'pause', subject: s.id, on: s.running }),
        ],
      ];
    },
  },
  process: {
    add: () => [
      NAME,
      {
        key: 'parts',
        label: 'Части',
        unit: 'роли через запятую',
        type: 'list',
        value: ['киль', 'мачта', 'парус', 'руль', 'борт'],
      },
    ],
    set: r => [{ ...NAME, optional: false, value: r.name }],
    link: () => [],
    note: 'Вещь здесь — цепь событий. Состав меняют только события.',
    acts: (id, r) => [
      [r.running ? 'Остановить' : 'Возобновить', () => act({ do: r.running ? 'stop' : 'resume', id })],
      [
        'Заменить часть',
        () =>
          formDialog(
            `Замена: ${r.name}`,
            [
              { key: 'part', label: 'Какую часть', type: 'choice', options: net().parts[id].map(p => [p.id, p.role]) },
              {
                key: 'role',
                label: 'Новая роль',
                hint: 'Пусто — та же. Другая роль меняет строй процесса.',
                type: 'text',
                max: 120,
                optional: true,
              },
            ],
            'Заменить',
            q => act({ do: 'replace', id, ...q })
          ),
      ],
      [
        'Сделать копию',
        () =>
          formDialog(
            `Копия: ${r.name}`,
            [NAME],
            'Скопировать',
            q => act({ do: 'copy', id, ...q }),
            'Копия строится по описанию: строй у неё тот же, прошлое — своё.'
          ),
      ],
    ],
  },
  information: {
    add: () => [
      NAME,
      { key: 'bits', label: 'Состояние', unit: 'нули и единицы', type: 'text', value: '0000' },
      { key: 'rule', label: 'Закон узла', type: 'choice', options: Object.entries(NODE_RULES) },
    ],
    set: r => [
      { ...NAME, optional: false, value: r.name },
      { key: 'bits', label: 'Состояние', unit: 'нули и единицы', type: 'text', value: r.bits },
      { key: 'rule', label: 'Закон узла', type: 'choice', options: Object.entries(NODE_RULES), value: r.rule },
    ],
    link: e => [
      { key: 'delay', label: 'Задержка', unit: 'тактов', type: 'number', value: e?.delay ?? 2 },
      {
        key: 'capacity',
        label: 'Пропускная способность',
        unit: 'бит за такт',
        type: 'number',
        value: e?.capacity ?? 2,
      },
    ],
    note: 'Расстояние в этом мире — задержка пути.',
    acts: (id, r) => [
      [
        'Отправить сообщение',
        () =>
          formDialog(
            `Сообщение от «${r.name}»`,
            [
              { key: 'to', label: 'Кому', type: 'choice', options: others(id) },
              { key: 'bits', label: 'Содержание', unit: 'нули и единицы', type: 'text', value: '10110' },
            ],
            'Отправить',
            q => act({ do: 'send', from: id, ...q }),
            'Биты идут по пути наименьшей задержки порциями не больше пропускной способности.'
          ),
      ],
    ],
  },
  emergentism: {
    add: () => [
      NAME,
      { key: 'facts', label: 'Что знает', unit: 'номера от 0 до 63', type: 'integers', optional: true },
    ],
    set: r => [
      { ...NAME, optional: false, value: r.name },
      { key: 'facts', label: 'Что знает', unit: 'номера от 0 до 63', type: 'integers', value: r.facts },
    ],
    link: () => [],
    acts: () => [],
    note: 'Коллектив не добавляют: его распознают по потоку обмена.',
  },
  twolevel: {
    add: () => [NAME, { key: 'gap', label: 'Разность уровней ΔE', type: 'number', value: 1 }],
    set: r => [
      { ...NAME, optional: false, value: r.name },
      { key: 'gap', label: 'Разность уровней ΔE', type: 'number', value: r.gap },
    ],
    acts: id => [
      ['Измерить', () => act({ do: 'measure', id })],
      ['Приготовить внизу', () => act({ do: 'prepare', id })],
    ],
    note: 'Чем меньше ℏ, тем чаще переходы: период равен 2πℏ/ΔE.',
  },
  agent: {
    add: () => [NAME, { ...PLACE, value: [0, 1] }],
    set: r => [
      { ...NAME, optional: false, value: r.name },
      { ...PLACE, value: r.x },
    ],
    link: e => [
      {
        key: 'open',
        label: 'Ход открыт. О закрытом агент узнаёт, только подойдя',
        type: 'flag',
        value: e?.open ?? true,
      },
    ],
    note: 'Место на карте. Агент знает лишь то, что видел сам.',
    acts: id => {
      const here = net().agents.find(a => a.at === id);
      return [
        [
          'Поставить агента',
          () =>
            formDialog(
              'Новый агент',
              [NAME, { key: 'goal', label: 'Цель', type: 'choice', options: others(id) }],
              'Поставить',
              q => act({ do: 'place', at: id, ...q })
            ),
        ],
        ...(here
          ? [
              [
                `Новая цель: ${here.name}`,
                () =>
                  formDialog(
                    here.name,
                    [{ key: 'goal', label: 'Цель', type: 'choice', options: others(id) }],
                    'Задать',
                    q => act({ do: 'aim', id: here.id, ...q })
                  ),
              ],
              [`Убрать: ${here.name}`, () => act({ do: 'dismiss', id: here.id })],
            ]
          : []),
      ];
    },
  },
  holography: { acts: () => [], note: 'Щёлкните по ячейке объёма, чтобы поставить или снять метку.' },
};
const act = q => command('net.act', q);

export function addNodeDialog() {
  const f = net(),
    F = FORMS[f.kind];
  if (!F.add) {
    formDialog(
      'Новая метка',
      [{ key: 'cell', label: 'Ячейка', unit: `от 1 до ${f.grid.width * f.grid.height}`, type: 'number', value: 1 }],
      'Поставить',
      q => command('net.add', { cell: q.cell - 1 }),
      F.note
    );
    return;
  }
  formDialog(
    `Добавить: ${f.nodeWord}`,
    F.add(),
    'Добавить',
    q => command('net.add', (F.clean ?? (x => x))(fold(q))),
    F.note
  );
}
export function editNodeDialog(id) {
  const f = net(),
    F = FORMS[f.kind];
  formDialog(nameOf(id), F.set(f.raw[id]), 'Изменить', q => command('net.set', { id, set: fold(q) }), F.note);
}
/** Связь узла с другим: новая или правка прежней. */
export function linkDialog(id, to) {
  const f = net(),
    F = FORMS[f.kind],
    e0 = to && f.edges.find(e => (e.a === id && e.b === to) || (e.a === to && e.b === id)),
    e = e0 && (e0.a === id || e0.ab === undefined ? e0 : { ...e0, ab: e0.ba, ba: e0.ab });
  formDialog(
    to ? `Связь: ${nameOf(id)} и ${nameOf(to)}` : `Связать: ${nameOf(id)}`,
    [...(to ? [] : [{ key: 'b', label: 'С кем', type: 'choice', options: others(id) }]), ...F.link(e)],
    to ? 'Изменить' : 'Связать',
    q => command('net.link', { a: id, ...(to ? { b: to } : {}), ...q }),
    to ? null : F.note
  );
}
/** Связь сообществ в идеализме. */
export function meetDialog() {
  const list = net().communities.map(c => [c, c]);
  formDialog(
    'Связать сообщества',
    [
      { key: 'a', label: 'Первое', type: 'choice', options: list },
      { key: 'b', label: 'Второе', type: 'choice', options: list, value: list[1]?.[0] },
    ],
    'Связать',
    q => command('net.link', q),
    'Что выйдет из встречи — противоречие, согласование или два мира, — решает параметр «Встреча записей».'
  );
}
export const toggleCell = cell => command(net().grid.marks.includes(cell) ? 'net.remove' : 'net.add', { cell });

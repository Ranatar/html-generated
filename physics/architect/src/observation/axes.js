// Независимые оси миров (§8.2) и таблица сочетаний (§8.4). Оси описывают мир; считает его парадигма. Проверка говорит,
// что с выбранным сочетанием не так, и называет рабочую модель, которая к нему ближе всего.
import { diag } from '../laws/params.js';

export const AXES = {
  primary: {
    label: 'Первичные сущности',
    many: true,
    options: {
      matter: 'материальные носители',
      experience: 'переживания',
      neutral: 'нейтральные элементы',
      events: 'события',
      states: 'информационные состояния',
    },
  },
  count: { label: 'Число начал', options: { one: 'монизм', two: 'дуализм', many: 'плюрализм' } },
  space: {
    label: 'Пространство',
    options: {
      metric: 'непрерывная метрика',
      lattice: 'решётка',
      graph: 'граф отношений',
      cost: 'расстояние как стоимость пути',
    },
  },
  time: {
    label: 'Время',
    options: {
      global: 'общий шаг',
      local: 'местные часы',
      partial: 'частичный порядок событий',
      periodic: 'периодическая фаза',
    },
  },
  causation: {
    label: 'Причинность',
    options: { strict: 'детерминированные переходы', chance: 'вероятностные правила', goal: 'цель и прогноз' },
  },
  status: {
    label: 'Чем является случайность',
    options: { none: 'её нет', world: 'свойство самого мира', ignorance: 'незнание наблюдателя' },
  },
  recall: {
    label: 'Где память',
    options: { none: 'в модели нет', body: 'в телах', stream: 'в самом переживании', record: 'в записях и событиях' },
  },
  mind: {
    label: 'Сознание',
    options: { none: 'в модели нет', derived: 'производно', basic: 'фундаментально', own: 'отдельный сорт' },
  },
  emergence: {
    label: 'Эмерджентность',
    options: {
      none: 'нет',
      described: 'описание наблюдателем',
      macro: 'производное макросостояние',
      acting: 'отдельный закон с обратным действием',
    },
  },
  identity: {
    label: 'Тождество',
    options: { body: 'непрерывность тела', cause: 'причинная цепь', memory: 'воспоминания', form: 'структура' },
  },
  laws: {
    label: 'Изменчивость законов',
    options: { fixed: 'неизменны', epochs: 'по эпохам', local: 'местные', state: 'зависят от состояния' },
  },
  cosmology: { label: 'Космология', options: { none: 'нет', own: 'отдельный профиль пространства' } },
  solver: { label: 'Взаимодействие', options: { newton: 'ньютоново тяготение', links: 'по связям' } },
  balance: { label: 'Физический счёт', options: { closed: 'закрыт', external: 'есть внешний счёт' } },
  arrows: {
    label: 'Связь тела и переживания',
    options: { none: 'нет стрелок', down: 'тело → переживание', both: 'в обе стороны' },
  },
  source: {
    label: 'Источник опыта',
    options: { given: 'есть начальный поток', rule: 'есть правило возникновения', none: 'нет ни того, ни другого' },
  },
};
const base = {
  primary: ['matter'],
  count: 'one',
  space: 'graph',
  time: 'global',
  causation: 'strict',
  status: 'none',
  recall: 'none',
  mind: 'none',
  emergence: 'none',
  identity: 'body',
  laws: 'fixed',
  cosmology: 'none',
  solver: 'links',
  balance: 'closed',
  arrows: 'none',
  source: 'given',
};
/** Физические миры: тела в метрике, без сознания и памяти. */
const bodies = { ...base, space: 'metric', solver: 'newton' },
  cosmos = { ...base, space: 'metric', cosmology: 'own' };
/** Где на осях стоят рабочие модели. open — куда ведёт: лаборатория конечных миров, событийный мир или мир каталога scenario. */
export const MODELS = {
  materialism: { label: 'Материализм', open: 'lab', axes: { ...base, mind: 'derived', recall: 'body' } },
  idealism: {
    label: 'Идеализм',
    open: 'net',
    axes: {
      ...base,
      primary: ['experience'],
      causation: 'chance',
      status: 'world',
      recall: 'stream',
      mind: 'basic',
      identity: 'memory',
    },
  },
  panpsychism: {
    label: 'Панпсихизм',
    open: 'net',
    axes: {
      ...base,
      primary: ['neutral', 'experience'],
      mind: 'basic',
      emergence: 'macro',
      causation: 'chance',
      status: 'world',
      recall: 'stream',
    },
  },
  dualism: {
    label: 'Дуализм',
    open: 'lab',
    axes: {
      ...base,
      primary: ['matter', 'experience'],
      count: 'two',
      mind: 'own',
      recall: 'stream',
      arrows: 'both',
      balance: 'external',
    },
  },
  process: {
    label: 'Процессуальная философия',
    open: 'net',
    axes: { ...base, primary: ['events'], time: 'partial', recall: 'record', identity: 'cause' },
  },
  information: {
    label: 'Информационная онтология',
    open: 'net',
    axes: { ...base, primary: ['states'], space: 'cost', recall: 'record', identity: 'form' },
  },
  emergentism: {
    label: 'Эмерджентизм',
    open: 'net',
    axes: { ...base, emergence: 'acting', causation: 'chance', status: 'world', recall: 'record' },
  },
  holography: {
    label: 'Голографический принцип',
    open: 'net',
    axes: {
      ...base,
      primary: ['states'],
      space: 'lattice',
      identity: 'form',
      causation: 'chance',
      status: 'world',
      recall: 'record',
    },
  },
  neutral: { label: 'Нейтральный монизм', open: 'lab', axes: { ...base, primary: ['neutral'], mind: 'derived' } },
  pluralism: {
    label: 'Плюрализм',
    open: 'lab',
    axes: { ...base, primary: ['matter', 'neutral', 'events'], count: 'many' },
  },
  newton: { label: 'Тела и тяготение', open: 'world', scenario: 'solar', axes: bodies },
  statelaw: {
    label: 'Закон, зависящий от состояния',
    open: 'world',
    scenario: 'comet',
    axes: { ...bodies, laws: 'state', balance: 'external' },
  },
  locallaw: {
    label: 'Местные законы',
    open: 'world',
    scenario: 'current',
    axes: { ...bodies, laws: 'local', balance: 'external' },
  },
  society: {
    label: 'Материализм: группы и коллективы',
    open: 'world',
    scenario: 'observatories',
    axes: {
      ...bodies,
      recall: 'record',
      mind: 'derived',
      emergence: 'described',
      causation: 'chance',
      status: 'world',
    },
  },
  periodic: { label: 'Циклический мир', open: 'world', scenario: 'cyclic', axes: { ...cosmos, time: 'periodic' } },
  epochs: { label: 'Мир сменяющихся эпох', open: 'world', scenario: 'ages', axes: { ...cosmos, laws: 'epochs' } },
  domains: {
    label: 'Области со своими часами и законами',
    open: 'world',
    scenario: 'multiverse',
    axes: { ...cosmos, time: 'local', laws: 'local' },
  },
  agent: {
    label: 'Агент с целью',
    open: 'net',
    axes: { ...base, causation: 'goal', space: 'cost', recall: 'body', mind: 'derived' },
  },
};

/** Проверить выбор по всем осям. Решения таблицы §8.4: ошибка — нельзя, предупреждение — можно как контрольный опыт, info — почему можно. */
export function checkAxes(a) {
  const ds = [],
    say = (code, axis, m, fix, severity = 'error') => ds.push(diag('axes.' + code, `axes.${axis}`, m, fix, severity));
  for (const [k, x] of Object.entries(AXES)) {
    const v = a?.[k],
      list = x.many ? v : [v];
    if (
      !Array.isArray(list) ||
      !list.length ||
      !list.every(o => Object.hasOwn(x.options, String(o))) ||
      new Set(list).size !== list.length
    )
      say('choice', k, `«${x.label}»: выберите вариант из списка.`);
  }
  if (ds.length) return ds;
  const n = a.primary.length,
    want = { one: 1, two: 2, many: 3 }[a.count];
  // панпсихизм называет элемент и его внутреннее состояние одним началом: это одно основание с двумя сторонами
  const roots = n === 2 && a.primary.includes('neutral') && a.primary.includes('experience') ? 1 : n;
  if (want === 3 ? roots < 3 : roots !== want)
    say(
      'count',
      'count',
      `Начал названо ${roots}, а выбран ${AXES.count.options[a.count]}.`,
      'Производные сорта отдельным началом не считаются: поправьте число начал или список первичных сущностей.'
    );
  if (a.space === 'graph' && a.solver === 'newton')
    say(
      'metric',
      'solver',
      'У графа нет расстояний и направлений: ньютонову закону нечего считать.',
      'Задайте метрику и направления сил либо выберите взаимодействие по связям.'
    );
  if (a.arrows === 'both' && a.balance === 'closed')
    say(
      'balance',
      'balance',
      'Переживание меняет тело, а физический счёт закрыт: откуда берётся энергия?',
      'Добавьте внешний счёт или плату за обмен либо уберите обратную стрелку.'
    );
  if (a.arrows !== 'none' && a.count === 'one')
    say(
      'arrows',
      'arrows',
      'Стрелки между телом и переживанием есть только там, где это два сорта.',
      'Выберите дуализм или уберите стрелки.'
    );
  if (a.primary.includes('experience') && a.primary.length === 1 && a.source === 'none')
    say(
      'void',
      'source',
      'Нет ни начального потока, ни правила, по которому опыт возник бы: мир пуст.',
      'Это допустимый контрольный опыт.',
      'warning'
    );
  if (a.mind === 'own' && a.count === 'one')
    say(
      'mind',
      'mind',
      'Отдельный сорт сознания — это уже второе начало.',
      'Выберите дуализм или сделайте сознание производным либо фундаментальным.'
    );
  if (a.causation === 'chance' && a.status === 'none')
    say(
      'status',
      'status',
      'Переходы случайны, а случайность объявлена несуществующей.',
      'Уточните, что она такое: свойство мира или незнание наблюдателя.'
    );
  if (a.causation === 'strict' && a.status === 'world')
    say(
      'status',
      'status',
      'Описание детерминировано: случайности в самом мире взяться неоткуда.',
      'Назовите её незнанием наблюдателя или сделайте переходы вероятностными.'
    );
  if (a.mind !== 'none' && a.identity === 'memory' && a.recall === 'none')
    say(
      'recall',
      'recall',
      'Тождество держится на воспоминаниях, а памяти в модели нет.',
      'Укажите, где хранится память.'
    );
  if (a.causation === 'chance')
    say(
      'chance',
      'causation',
      'Правила вероятностные. Зерно делает опыт повторимым, но не отвечает, есть ли случайность в самом мире.',
      'Уточните это в выводе: случайность мира или незнание наблюдателя.',
      'info'
    );
  if (a.time === 'periodic')
    say(
      'loop',
      'time',
      'Период геометрии не замыкает причины: события новых циклов не становятся прежними.',
      undefined,
      'info'
    );
  if (a.primary.includes('matter') && ['described', 'macro'].includes(a.emergence))
    say(
      'weak',
      'emergence',
      'Материализм со слабой эмерджентностью совместим: свойства целого вычисляются по носителям.',
      undefined,
      'info'
    );
  if (a.primary.includes('events') && a.mind === 'basic')
    say(
      'inherit',
      'mind',
      'Опыт у событий возможен, если задано, что наследует следующее событие.',
      'В модели панпсихизма это правило памяти при объединении и распаде.',
      'info'
    );
  return ds;
}
/** Ближайшие рабочие модели: [{key, label, open, miss: [оси, где отличие]}]. */
export function nearest(a) {
  const same = (x, y) => (Array.isArray(x) ? [...x].sort().join() === [...y].sort().join() : x === y);
  return Object.entries(MODELS)
    .map(([key, m]) => ({
      key,
      label: m.label,
      open: m.open,
      scenario: m.scenario,
      miss: Object.keys(AXES).filter(k => !same(a[k], m.axes[k])),
    }))
    .sort((x, y) => x.miss.length - y.miss.length || (x.key < y.key ? -1 : 1));
}

/** Три уровня изменения (§8.1): что затронет смена параметра или модели. */
export const LEVELS = { meaning: 'смысл', course: 'ход', access: 'доступ' };
const MEANING = new Set([
    'identityBy',
    'detectAt',
    'detectTime',
    'detector',
    'groupWatch',
    'watchAt',
    'watchTime',
    'watchFlow',
  ]),
  ACCESS = new Set(['copies', 'sampleTime', 'instrumentNoise', 'orbitSurvey', 'foldAt', 'method', 'theta']);
/** params нужны там, где уровень зависит от другого выбора: ёмкость ячейки либо не даёт добавить метку, либо лишь прячет её. */
export const levelOf = (name, params) =>
  name === 'cellBits'
    ? params?.holoOverflow === 'block'
      ? 'course'
      : 'access'
    : MEANING.has(name)
      ? 'meaning'
      : ACCESS.has(name)
        ? 'access'
        : 'course';
export const LEVEL_TEXT = {
  meaning: 'Меняется только истолкование: вычисления те же, состояния мира совпадут.',
  course: 'Меняется то, что происходит за такт.',
  access: 'Меняется то, что можно узнать или с какой точностью считать; законы прежние.',
};

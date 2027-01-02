// Тексты хроники строятся из событий, а не хранятся в них.
import { num } from './dom.js';
import { KINDS } from '../core/world.js';
import { COMPONENTS } from '../laws/components.js';
import { PARAMS } from '../laws/params.js';
import { LIVING, LIVING_CATEGORIES, LIVING_FACTS, LIVING_RULES } from './journal-living.js';
import { MORE, MORE_CATEGORIES, MORE_FACTS, MORE_RULES } from './journal-more.js';
import { R6, R6_CATEGORIES, R6_FACTS, R6_RULES } from './journal-r6.js';
import { PHASES } from '../laws/cosmology.js';

/** Масштаб: обычным числом, а очень большой или малый — степенью e. */
export const scaleText = s => (Math.abs(s) < 12 ? num(Math.exp(s), 4) : `exp(${num(s, 4)})`);

const FIELD = { name: 'имя', kind: 'вид', m: 'масса', r: 'радиус', x: 'положение', v: 'скорость' };
const val = v =>
  Array.isArray(v)
    ? `(${v.map(c => num(c, 4)).join('; ')})`
    : typeof v === 'number'
      ? num(v, 5)
      : typeof v === 'string'
        ? `«${KINDS[v] ?? v}»`
        : String(v);
/** Изменения полей до → после; компоненты раскрываются до отдельных величин. */
export function changes(before, after) {
  const out = [];
  for (const k of Object.keys(after)) {
    if (COMPONENTS[k]) {
      for (const [f, d] of Object.entries(COMPONENTS[k].fields))
        if (before[k]?.[f] !== after[k]?.[f] && after[k])
          out.push([d.label.toLowerCase(), val(before[k]?.[f] ?? 0), val(after[k][f])]);
    } else if (val(before[k]) !== val(after[k])) out.push([FIELD[k] ?? k, val(before[k]), val(after[k])]);
  }
  return out;
}
const pct = x => num(100 * x, 3) + ' %';
const REMNANT = { whitedwarf: 'белый карлик', neutronstar: 'нейтронная звезда', blackhole: 'чёрная дыра' };
const SIGNAL = { gravity: 'гравитационная волна', light: 'вспышка' };

const T = {
  ...LIVING,
  ...MORE,
  ...R6,
  'body.added': e => `Добавлено: ${KINDS[e.facts.after.kind]} «${e.facts.after.name}», масса ${num(e.facts.after.m)}`,
  'body.removed': e => `Удалено тело «${e.facts.before.name}»`,
  'body.edited': (e, name) =>
    `«${name(e.participants[0])}»: ${
      changes(e.facts.before, e.facts.after)
        .map(c => `${c[0]} ${c[1]} → ${c[2]}`)
        .join(', ') || 'без изменений'
    }${e.facts.fuelAdded ? `; внесено топлива ${num(e.facts.fuelAdded, 3)}` : ''}`,
  'body.merged': e =>
    `${e.facts.capture ? 'Поглощение' : 'Столкновение'}: «${e.facts.parents[0].name}» и «${e.facts.parents[1].name}» стали одним телом (${KINDS[e.facts.kind]}), масса ${num(e.facts.mass)}, в тепло ушло ${num(e.facts.heat, 3)}${e.facts.ejected ? `, выброшено ${num(e.facts.ejected, 3)}` : ''}`,
  'compact.merged': e => `Слияние компактных тел: ушла гравитационная волна, масса ${num(e.facts.mass)}`,
  'tracer.captured': e => `Трассер поглощён: «${e.facts.by}»`,
  'param.changed': e =>
    `${PARAMS[e.facts.name]?.label ?? e.facts.name}: ${PARAMS[e.facts.name]?.values?.[e.facts.before] ?? val(e.facts.before)} → ${PARAMS[e.facts.name]?.values?.[e.facts.after] ?? val(e.facts.after)}`,
  'star.giant': (e, name) =>
    `Звезда «${name(e.participants[0])}» исчерпала водород и раздувается; масса ${num(e.facts.mass)}, впереди ${REMNANT[e.facts.fate]}`,
  'star.whitedwarf': (e, name) =>
    `Звезда «${name(e.participants[0])}» сбросила оболочку ${num(e.facts.ejected, 3)} и стала белым карликом массы ${num(e.facts.remnantMass, 3)}`,
  'star.supernova': (e, name) =>
    `Сверхновая: звезда «${name(e.participants[0])}» выбросила ${num(e.facts.ejected, 3)}, осталась ${REMNANT[e.facts.remnant]} массы ${num(e.facts.remnantMass, 3)}`,
  'star.collapsed': (e, name) =>
    `Звезда «${name(e.participants[0])}» рухнула в чёрную дыру без вспышки, масса ${num(e.facts.remnantMass, 3)}`,
  'star.born': (e, name) =>
    `Из облака «${name(e.participants[1])}» родилась звезда массы ${num(e.facts.mass, 3)}; газа осталось ${num(e.facts.left, 3)}`,
  'cloud.failed': (e, name) =>
    `Облако «${name(e.participants[0])}» сжалось, но на звезду газа не хватило: ${num(e.facts.share, 3)} при пороге ${num(e.facts.need, 3)}`,
  'quasar.quenched': (e, name) => `«${name(e.participants[0])}»: газ закончился, яркая фаза завершена`,
  'climate.entered': (e, name) =>
    `«${name(e.participants[0])}»: температура ${num(e.facts.temperature, 4)} K вошла в диапазон ${num(e.facts.cold)}–${num(e.facts.hot)} K`,
  'climate.left': (e, name) =>
    `«${name(e.participants[0])}»: температура ${num(e.facts.temperature, 4)} K вышла из диапазона ${num(e.facts.cold)}–${num(e.facts.hot)} K`,
  'galaxy.encounter': (e, name) =>
    `Встреча галактик «${name(e.participants[0])}» и «${name(e.participants[1])}»: пара ${e.facts.energy < 0 ? 'связана' : 'не связана'}`,
  'galaxy.merged': e =>
    `Галактики «${e.facts.parents[0].name}» и «${e.facts.parents[1].name}» слились; потеряно газа ${pct(e.facts.gasBefore > 0 ? e.facts.gasLost / e.facts.gasBefore : 0)}${e.facts.tide ? `; обменялись веществом: ${num(e.facts.tide[0], 3)} и ${num(e.facts.tide[1], 3)}` : ''}`,
  'galaxy.flyby': (e, name) =>
    `«${name(e.participants[0])}» и «${name(e.participants[1])}» разошлись; потеряно газа ${pct(e.facts.gasBefore > 0 ? e.facts.gasLost / e.facts.gasBefore : 0)}${e.facts.tide ? `; обменялись веществом: ${num(e.facts.tide[0], 3)} и ${num(e.facts.tide[1], 3)}` : ''}${e.facts.bound ? '; пара осталась связанной и ещё встретится' : ''}`,
  'signal.received': e => `${e.facts.name}: принята ${SIGNAL[e.facts.signal]}, задержка ${num(e.facts.delay, 3)}`,
  'space.phase': e =>
    `Фаза сменилась: ${PHASES[e.facts.before]} → ${PHASES[e.facts.after]}, a = ${scaleText(e.facts.lnA)}`,
  'space.exit': e => `Инфляция закончилась: масштаб вырос в exp(${num(e.facts.lnA, 4)}) раз`,
  'structure.halo': (e, name) =>
    `Возникло ${name(e.participants[0])}: масса ${num(e.facts.mass, 3)}, плотность в ${num(e.facts.density, 3)} раза выше средней, ${num(e.facts.temperature, 3)} K`,
  'structure.star': (e, name) =>
    `В ${name(e.participants[0])} родились ${e.facts.first ? 'первые ' : ''}звёзды массы ${num(e.facts.mass, 3)}, тяжёлых элементов ${num(100 * e.facts.metal, 3)} %`,
  'structure.planets': (e, name) =>
    `В ${name(e.participants[0])} из диска собрались планеты массы ${num(e.facts.mass, 3)}`,
  'structure.barren': (e, name) => `В ${name(e.participants[0])} планет не вышло: в диске нет тяжёлых элементов`,
  'structure.died': (e, name) =>
    `В ${name(e.participants[0])} звёзды погасли и вернули ${num(e.facts.ejected, 3)} газа, обогащённого до ${num(100 * e.facts.metal, 3)} %`,
  'domain.added': e => `Добавлена область «${e.facts.name}»`,
  'domain.halted': e => `Область «${e.facts.name}» остановилась: ${e.facts.message}`,
  'domain.removed': e => `Удалена область «${e.facts.name}»`,
  'channel.added': e => `Проложен канал «${e.facts.name}»`,
  'channel.removed': e => `Снят канал «${e.facts.name}»`,
  'channel.sent': e =>
    `Канал «${e.facts.name}»: ${e.facts.carries === 'mass' ? `отправлено ${num(e.facts.amount, 3)} вещества с «${e.facts.sourceName}»` : 'отправлен сигнал'}`,
  'channel.delivered': e =>
    `Канал «${e.facts.name}»: ${e.facts.carries === 'mass' ? `${num(e.facts.amount, 3)} вещества дошло до «${e.facts.targetName}»` : 'сигнал принят'}, в пути ${num(e.facts.delay, 4)}`,
  'channel.dry': e => `Канал «${e.facts.name}»: отправлять нечего`,
  'channel.lost': e => `Канал «${e.facts.name}»: получателя нет, посылка потеряна`,
  'instrument.added': e => `Поставлен прибор «${e.facts.name}»`,
  'instrument.edited': e =>
    `Настроен прибор «${e.facts.name}»${e.facts.after.broken === true ? ': неисправен' : e.facts.after.broken === false ? ': снова работает' : ''}`,
  'instrument.removed': e => `Снят прибор «${e.facts.name}»`,
  'world.halted': e => `Мир остановлен. ${e.facts.message}`,
  'task.started': () => 'Начата попытка',
  'task.done': e => `Задание выполнено. ${e.facts.reason}`,
  'task.failed': e => `Задание не выполнено. ${e.facts.reason}`,
  'task.cancelled': e => `Задание отменено. ${e.facts.reason ?? ''}`,
};
export const describe = (e, name) => (T[e.kind] ?? (() => e.kind))(e, name);
export const ORIGIN = { law: 'закон', author: 'правка', scenario: 'сценарий', migration: 'перенос' };

export const CATEGORIES = {
  all: ['Все события', () => true],
  motion: ['Столкновения', k => /^(body\.merged|tracer|compact)/.test(k)],
  stars: ['Звёзды и газ', k => /^(star|cloud|quasar)/.test(k)],
  climate: ['Климат', k => /^climate/.test(k)],
  galaxies: ['Галактики', k => /^galaxy/.test(k)],
  signals: ['Сигналы и приборы', k => /^(signal|instrument)/.test(k)],
  space: ['Пространство и структура', k => /^(space|structure)/.test(k)],
  domains: ['Области и каналы', k => /^(domain|channel)/.test(k)],
  ...LIVING_CATEGORIES,
  ...MORE_CATEGORIES,
  ...R6_CATEGORIES,
  errors: [
    'Ошибки и остановки',
    k => /halted$|^nest\.(slowed|exhausted)|^(probe|channel|gate)\.lost|^task\.failed/.test(k),
  ],
  author: ['Мои правки', (k, e) => e.origin === 'author' && !k.startsWith('task')],
  tasks: ['Задания', k => /^task/.test(k)],
};
/** Правило, по которому случилось событие, — словами. */
export const RULE_TEXT = {
  ...LIVING_RULES,
  ...MORE_RULES,
  ...R6_RULES,
  'contact.merge':
    'Тела сошлись ближе суммы радиусов. Масса и импульс сохраняются, потерянная энергия движения уходит в тепло.',
  'star.main': 'Топливо расходуется пропорционально кубу массы. Когда запас кончается, звезда раздувается.',
  'star.finish':
    'Остаток определяет масса перед расширением: до 8 — белый карлик, до 20 — нейтронная звезда, дальше — чёрная дыра. Это условная таблица.',
  'cloud.form': 'Облако должно быть холоднее порога и плотнее порога дольше заданной задержки.',
  'quasar.accretion': 'Газ падает в дыру с темпом, пропорциональным её массе.',
  'climate.heat': 'Температура следует за потоком света с запаздыванием, которое задаёт теплоёмкость.',
  'space.scale': 'Масштаб задаёт закон расширения; фаза меняется, когда темп H меняет знак или кончается инфляция.',
  'structure.halo':
    'Ячейка была плотнее порога и холоднее порога дольше заданной задержки. Вещество взято из неё и четырёх соседних.',
  'structure.star':
    'Газ гало собрался в облако тяжелее порога и отдал свою долю звёздам. Прожив срок, они возвращают часть вещества.',
  'structure.planets': 'Планеты собираются из диска, если в нём есть тяжёлые элементы: полная доля — от 2 %.',
  'channel.parcel': 'Посылка списывается у отправителя один раз и приходит с задержкой канала.',
  'galaxy.encounter': 'Пока галактики перекрываются, их газ тормозит сближение и сдувается.',
  'galaxy.merge': 'Связанная пара перекрывалась дольше заданного времени.',
  'signal.front': 'Фронт идёт от места события со скоростью c и не зависит от судьбы источника.',
};
/** Названия величин в карточке события. */
export const FACTS = {
  ...R6_FACTS,
  ...MORE_FACTS,
  ...LIVING_FACTS,
  mass: 'Масса',
  heat: 'Тепло удара',
  ejected: 'Выброшено',
  progenitor: 'Масса до расширения',
  remnantMass: 'Масса остатка',
  luminosity: 'Светимость',
  lasts: 'Продлится',
  left: 'Осталось газа',
  density: 'Плотность',
  waited: 'Ждало',
  temperature: 'Температура, K',
  flux: 'Поток',
  before: 'Поток тактом раньше',
  stress: 'Время вне диапазона',
  closest: 'Наименьшее расстояние',
  gasBefore: 'Газа до встречи',
  gasLost: 'Потеряно газа',
  lasted: 'Длилась встреча',
  held: 'Связаны и перекрыты',
  distance: 'Расстояние',
  speed: 'Скорость',
  energy: 'Энергия',
  delay: 'Задержка',
  emitted: 'Испущено',
  received: 'Принято',
  value: 'Показание',
  cloudMass: 'Масса облака',
  fuelAdded: 'Внесено топлива',
  fraction: 'Доля такта',
  amount: 'Количество',
  sent: 'Отправлено при t',
  metal: 'Доля тяжёлых элементов',
  disk: 'Диск',
  halo: 'Масса гало',
  lnA: 'ln a',
};

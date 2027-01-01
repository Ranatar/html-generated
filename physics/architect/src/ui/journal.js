// Тексты хроники строятся из событий, а не хранятся в них.
import { num } from './dom.js';
import { KINDS } from '../core/world.js';
import { COMPONENTS } from '../laws/components.js';
import { PARAMS } from '../laws/params.js';

const FIELD = { name: 'имя', kind: 'вид', m: 'масса', r: 'радиус', x: 'положение', v: 'скорость' };
const val = (v) => (Array.isArray(v) ? `(${v.map((c) => num(c, 4)).join('; ')})` : typeof v === 'number' ? num(v, 5) : typeof v === 'string' ? `«${KINDS[v] ?? v}»` : String(v));
/** Изменения полей до → после; компоненты раскрываются до отдельных величин. */
export function changes(before, after) {
  const out = [];
  for (const k of Object.keys(after)) {
    if (COMPONENTS[k]) { for (const [f, d] of Object.entries(COMPONENTS[k].fields)) if (before[k]?.[f] !== after[k]?.[f] && after[k]) out.push([d.label.toLowerCase(), val(before[k]?.[f] ?? 0), val(after[k][f])]); } else if (val(before[k]) !== val(after[k])) out.push([FIELD[k] ?? k, val(before[k]), val(after[k])]);
  }
  return out;
}
const pct = (x) => num(100 * x, 3) + ' %';
const REMNANT = { whitedwarf: 'белый карлик', neutronstar: 'нейтронная звезда', blackhole: 'чёрная дыра' };
const SIGNAL = { gravity: 'гравитационная волна', light: 'вспышка' };

const T = {
  'body.added': (e) => `Добавлено: ${KINDS[e.facts.after.kind]} «${e.facts.after.name}», масса ${num(e.facts.after.m)}`,
  'body.removed': (e) => `Удалено тело «${e.facts.before.name}»`,
  'body.edited': (e, name) => `«${name(e.participants[0])}»: ${changes(e.facts.before, e.facts.after).map((c) => `${c[0]} ${c[1]} → ${c[2]}`).join(', ') || 'без изменений'}${e.facts.fuelAdded ? `; внесено топлива ${num(e.facts.fuelAdded, 3)}` : ''}`,
  'body.merged': (e) => `${e.facts.capture ? 'Поглощение' : 'Столкновение'}: «${e.facts.parents[0].name}» и «${e.facts.parents[1].name}» стали одним телом (${KINDS[e.facts.kind]}), масса ${num(e.facts.mass)}, в тепло ушло ${num(e.facts.heat, 3)}${e.facts.ejected ? `, выброшено ${num(e.facts.ejected, 3)}` : ''}`,
  'compact.merged': (e) => `Слияние компактных тел: ушла гравитационная волна, масса ${num(e.facts.mass)}`,
  'tracer.captured': (e) => `Трассер поглощён: «${e.facts.by}»`,
  'param.changed': (e) => `${PARAMS[e.facts.name]?.label ?? e.facts.name}: ${PARAMS[e.facts.name]?.values?.[e.facts.before] ?? val(e.facts.before)} → ${PARAMS[e.facts.name]?.values?.[e.facts.after] ?? val(e.facts.after)}`,
  'star.giant': (e, name) => `Звезда «${name(e.participants[0])}» исчерпала водород и раздувается; масса ${num(e.facts.mass)}, впереди ${REMNANT[e.facts.fate]}`,
  'star.whitedwarf': (e, name) => `Звезда «${name(e.participants[0])}» сбросила оболочку ${num(e.facts.ejected, 3)} и стала белым карликом массы ${num(e.facts.remnantMass, 3)}`,
  'star.supernova': (e, name) => `Сверхновая: звезда «${name(e.participants[0])}» выбросила ${num(e.facts.ejected, 3)}, осталась ${REMNANT[e.facts.remnant]} массы ${num(e.facts.remnantMass, 3)}`,
  'star.collapsed': (e, name) => `Звезда «${name(e.participants[0])}» рухнула в чёрную дыру без вспышки, масса ${num(e.facts.remnantMass, 3)}`,
  'star.born': (e, name) => `Из облака «${name(e.participants[1])}» родилась звезда массы ${num(e.facts.mass, 3)}; газа осталось ${num(e.facts.left, 3)}`,
  'cloud.failed': (e, name) => `Облако «${name(e.participants[0])}» сжалось, но на звезду газа не хватило: ${num(e.facts.share, 3)} при пороге ${num(e.facts.need, 3)}`,
  'quasar.quenched': (e, name) => `«${name(e.participants[0])}»: газ закончился, яркая фаза завершена`,
  'climate.entered': (e, name) => `«${name(e.participants[0])}»: температура ${num(e.facts.temperature, 4)} K вошла в диапазон ${num(e.facts.cold)}–${num(e.facts.hot)} K`,
  'climate.left': (e, name) => `«${name(e.participants[0])}»: температура ${num(e.facts.temperature, 4)} K вышла из диапазона ${num(e.facts.cold)}–${num(e.facts.hot)} K`,
  'galaxy.encounter': (e, name) => `Встреча галактик «${name(e.participants[0])}» и «${name(e.participants[1])}»: пара ${e.facts.energy < 0 ? 'связана' : 'не связана'}`,
  'galaxy.merged': (e) => `Галактики «${e.facts.parents[0].name}» и «${e.facts.parents[1].name}» слились; потеряно газа ${pct(e.facts.gasBefore > 0 ? e.facts.gasLost / e.facts.gasBefore : 0)}`,
  'galaxy.flyby': (e, name) => `«${name(e.participants[0])}» и «${name(e.participants[1])}» разошлись; потеряно газа ${pct(e.facts.gasBefore > 0 ? e.facts.gasLost / e.facts.gasBefore : 0)}${e.facts.bound ? '; пара осталась связанной и ещё встретится' : ''}`,
  'signal.received': (e) => `${e.facts.name}: принята ${SIGNAL[e.facts.signal]}, задержка ${num(e.facts.delay, 3)}`,
  'instrument.added': (e) => `Поставлен прибор «${e.facts.name}»`, 'instrument.removed': (e) => `Снят прибор «${e.facts.name}»`,
  'task.started': () => 'Начата попытка',
  'task.done': (e) => `Задание выполнено. ${e.facts.reason}`, 'task.failed': (e) => `Задание не выполнено. ${e.facts.reason}`, 'task.cancelled': (e) => `Задание отменено. ${e.facts.reason ?? ''}`,
};
export const describe = (e, name) => (T[e.kind] ?? (() => e.kind))(e, name);
export const ORIGIN = { law: 'закон', author: 'правка', scenario: 'сценарий', migration: 'перенос' };

export const CATEGORIES = {
  all: ['Все события', () => true], motion: ['Столкновения', (k) => /^(body\.merged|tracer|compact)/.test(k)], stars: ['Звёзды и газ', (k) => /^(star|cloud|quasar)/.test(k)], climate: ['Климат', (k) => /^climate/.test(k)],
  galaxies: ['Галактики', (k) => /^galaxy/.test(k)], signals: ['Сигналы и приборы', (k) => /^(signal|instrument)/.test(k)], author: ['Мои правки', (k, e) => e.origin === 'author' && !k.startsWith('task')], tasks: ['Задания', (k) => /^task/.test(k)],
};
/** Правило, по которому случилось событие, — словами. */
export const RULE_TEXT = {
  'contact.merge': 'Тела сошлись ближе суммы радиусов. Масса и импульс сохраняются, потерянная энергия движения уходит в тепло.',
  'star.main': 'Топливо расходуется пропорционально кубу массы. Когда запас кончается, звезда раздувается.', 'star.finish': 'Остаток определяет масса перед расширением: до 8 — белый карлик, до 20 — нейтронная звезда, дальше — чёрная дыра. Это условная таблица.',
  'cloud.form': 'Облако должно быть холоднее порога и плотнее порога дольше заданной задержки.', 'quasar.accretion': 'Газ падает в дыру с темпом, пропорциональным её массе.', 'climate.heat': 'Температура следует за потоком света с запаздыванием, которое задаёт теплоёмкость.',
  'galaxy.encounter': 'Пока галактики перекрываются, их газ тормозит сближение и сдувается.', 'galaxy.merge': 'Связанная пара перекрывалась дольше заданного времени.', 'signal.front': 'Фронт идёт от места события со скоростью c и не зависит от судьбы источника.',
};
/** Названия величин в карточке события. */
export const FACTS = {
  mass: 'Масса', heat: 'Тепло удара', ejected: 'Выброшено', progenitor: 'Масса до расширения', remnantMass: 'Масса остатка', luminosity: 'Светимость', lasts: 'Продлится', left: 'Осталось газа', density: 'Плотность', waited: 'Ждало', temperature: 'Температура, K', flux: 'Поток', before: 'Поток тактом раньше', stress: 'Время вне диапазона',
  closest: 'Наименьшее расстояние', gasBefore: 'Газа до встречи', gasLost: 'Потеряно газа', lasted: 'Длилась встреча', held: 'Связаны и перекрыты', distance: 'Расстояние', speed: 'Скорость', energy: 'Энергия', delay: 'Задержка', emitted: 'Испущено', received: 'Принято', value: 'Показание', cloudMass: 'Масса облака', fuelAdded: 'Внесено топлива', fraction: 'Доля такта',
};

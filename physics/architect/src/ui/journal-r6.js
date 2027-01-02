// Тексты хроники для вложенных миров, форм на других носителях и расширений.
import { num } from './dom.js';
import { DEEDS } from '../systems/society.js';

const f = fn => (e, name) => fn(e.facts, e, name),
  q = x => `«${x}»`,
  sec = x => num(x, 4),
  cap = s => s[0].toUpperCase() + s.slice(1);
export const R6 = {
  'nest.created': f(x => `${q(x.hostName)} запускает вложенный мир ${q(x.name)}: такт стоит ${x.ops} операций`),
  'nest.paced': f(
    x =>
      `${q(x.name)}: темп ${num(x.before.rate)} → ${num(x.after.rate)}, неприкосновенный запас ${num(x.before.keep)} → ${num(x.after.keep)}`
  ),
  'nest.paused': f(x => `${q(x.name)} на паузе, такт ${x.ticks}`),
  'nest.resumed': f(x => `${q(x.name)} идёт дальше: ${x.why}`),
  'nest.slowed': f(x => `${q(x.name)} отстаёт: ${x.why}, оплачено ${num(100 * x.flow, 3)} % темпа`),
  'nest.exhausted': f(x => `${q(x.name)} стоит: ${x.why} (${num(x.quota)})`),
  'nest.halted': f(x => `${q(x.name)} остановился изнутри: ${x.why}`),
  'nest.ended': f(
    x =>
      `${q(x.name)} прекращён на такте ${x.ticks}: ${x.why}${x.copies ? `; копий осталось ${x.copies}` : '; копий нет'}`
  ),
  'nest.copysent': f(
    x =>
      `${q(x.hostName)} снимает копию ${q(x.name)} на такте ${x.tick}${x.far ? ` и шлёт её к ${q(x.holderName)}` : ''}`
  ),
  'nest.copied': f(x => `Копия ${q(x.name)} дошла до ${q(x.holderName)} за ${sec(x.delay)}`),
  'nest.copylost': f(x => `Копии ${q(x.name)} (такт ${x.tick}) больше нет: ${x.why}`),
  'nest.restored': f(
    x =>
      `${q(x.hostName)} продолжает ${q(x.name)} из копии с такта ${x.tick}${x.missed ? `; потеряно тактов ${x.missed}` : ''}`
  ),
  'nest.sent': f(x => `${q(x.hostName)} → ${q(x.name)}: «${x.text}»`),
  'nest.answered': f(x => `Ответ из ${q(x.name)}: «${x.text}»`),
  'nest.pushed': f(
    x =>
      `${q(x.hostName)} толкает ${q(x.bodyName)} внутри ${q(x.name)}: скорость изменилась на ${num(100 * x.size, 3)} %`
  ),
  'voice.heard': f(x => `${q(x.name)} слышит голос ниоткуда: «${x.text}»`),
  'voice.unheard': f(x => `Голос никто не услышал: «${x.text}»`),
  'push.seen': f(x => `${q(x.name)} замечает толчок без причины: ${num(100 * x.size, 3)} % скорости`),
  'maker.suspected': f(
    x => `${q(x.name)} догадывается, что у мира есть создатель: голосов ${x.voices}, толчков ${x.pushes}`
  ),
  'group.failed': f(x => `${q(x.name)}: «${DEEDS[x.deed]}» не вышло. ${cap(x.why)}`),
  'form.added': f(x => `Появилась форма ${q(x.name)}, носителей ${x.nodes}`),
  'form.removed': f(x => `Форма ${q(x.name)} убрана`),
  'form.linked': (e, name) =>
    `${q(e.facts.name)}: связаны ${q(name(e.participants[1]))} и ${q(name(e.participants[2]))}`,
  'form.cut': (e, name) =>
    `${q(e.facts.name)}: разорвана связь ${q(name(e.participants[1]))} и ${q(name(e.participants[2]))}`,
  'form.copied': f(x => `${q(x.name)} делится: запас ${num(x.charge, 3)} у каждой половины`),
  'form.shrunk': f(x => `${q(x.name)}: носителей было ${x.before}, осталось ${x.after}`),
  'form.strained': f(x => `${q(x.name)} теряет порядок: ${x.why}`),
  'form.settled': f(x => `${q(x.name)}: ${x.why}`),
  'form.lost': f(x => `${q(x.name)} погибает, прожив ${sec(x.age)}: ${x.why}`),
  'law.installed': f(x => `Поставлен закон ${q(x.title)}, версия ${x.version}${x.was ? ` вместо ${x.was}` : ''}`),
  'law.removed': f(x => `Снят закон ${q(x.title)}, версия ${x.version}`),
  'gauge.added': f(x => `Поставлен прибор ${q(x.name)}`),
  'gauge.removed': f(x => `Снят прибор ${q(x.name)}, показаний ${x.records}`),
  'gauge.lost': f(x => `Прибор ${q(x.name)} погиб вместе с телом`),
};
export const R6_CATEGORIES = {
  nested: ['Вложенные миры', k => /^(nest|voice|push|maker)\.|^group\.failed/.test(k)],
  forms: ['Другие носители', k => /^form\./.test(k)],
  extensions: ['Расширения', k => /^(law|gauge)\./.test(k)],
};
export const R6_RULES = {
  'nest.step':
    'Дочерний мир шагает только на оплаченные операции. Не хватает энергии, мощности или квоты — его часы отстают или стоят.',
  'nest.copy': 'Копия — настоящее состояние; она летит со скоростью света, и её хранитель платит за память.',
  'nest.ports': 'Между уровнями проходят только сообщения и толчки, каждый оплачен.',
  'form.step': 'Порядок растёт, пока условия носителя выполнены и есть запас, и падает без них.',
  'gauge.read': 'Прибор читает мир и записывает показание через объявленную задержку.',
};
export const R6_FACTS = {
  ops: 'Операций на такт',
  cells: 'Чисел в памяти',
  rate: 'Темп',
  quota: 'Квота',
  level: 'Уровень',
  flow: 'Оплачено темпа',
  ticks: 'Тактов внутри',
  copies: 'Копий',
  tick: 'Такт внутри',
  fee: 'Цена',
  missed: 'Потеряно тактов',
  size: 'Изменение скорости',
  voices: 'Голосов',
  pushes: 'Толчков',
  nodes: 'Носителей',
  charge: 'Запас',
  order: 'Порядок',
  age: 'Возраст',
  version: 'Версия',
  records: 'Записей',
};

// Тексты хроники для жизни, субъектов и обществ.
import { num, plural } from './dom.js';
import { CELL_NAMES, GUILDS } from '../systems/life.js';
import { CRITERIA, MIND_GOALS } from '../systems/minds.js';
import { CLAIMS, DEEDS } from '../systems/society.js';
import { TECHS } from '../laws/techs.js';

export const WHY = {
  age: 'старость',
  cold: 'холод',
  heat: 'жара',
  hunger: 'голод',
  toxin: 'отходы',
  extremes: 'перепад температур',
  eaten: 'хищники',
  flash: 'вспышка',
  body: 'гибель планеты',
};
export const CARGO = { catch: 'перехватчик, пустой', people: 'люди', records: 'архив', energy: 'запас', life: 'живое' };
export const lineName = id => `линия ${Number(id.slice(1))}`;
const pct = x => num(100 * x, 3) + ' %',
  people = n => `${n} ${plural(n, 'человек', 'человека', 'человек')}`,
  notes = n => `${n} ${plural(n, 'запись', 'записи', 'записей')}`;
/** Приговор каждого критерия отдельно: общего ответа нет. */
export const verdicts = q =>
  Object.entries(CRITERIA)
    .map(([k, label]) => `${label} — ${q[k] ? 'тот же' : 'другой'}`)
    .join('; ');

export const LIVING = {
  'life.origin': (e, name) =>
    `${e.facts.scripted ? 'По расписанию учебной лестницы появилась жизнь' : 'Возникла жизнь'}: «${name(e.participants[0])}», ${CELL_NAMES[e.facts.cell]}, ${num(e.facts.temperature, 4)} K${e.facts.scripted ? '' : `; темп ${num(e.facts.rate, 3)}, условия держались ${num(e.facts.waited, 3)}`}`,
  'life.line': e =>
    `Новая ${lineName(e.facts.line)} от ${lineName(e.facts.parent).replace('линия', 'линии')}: ${GUILDS[e.facts.guild].label}, лучше всего при ${num(e.facts.optimum, 4)} K${e.facts.complexity ? `, сложность ${e.facts.complexity}` : ''}`,
  'life.vanished': e =>
    `Исчезла ${lineName(e.facts.line)}: ${WHY[e.facts.why]}. Прожила ${num(e.facts.lived, 3)}, поколений ${num(e.facts.generations, 3)}`,
  'life.extinct': (e, name) => `Жизнь на «${name(e.participants[0])}» вымерла: ${WHY[e.facts.why]}`,
  'life.struck': (e, name) =>
    `«${name(e.participants[0])}»: ${{ front: 'фронт вещества', flash: 'вспышка света' }[e.facts.by] ?? 'удар'} — погибло ${pct(e.facts.share)} жизни, особей ${e.facts.dead}`,
  'life.implanted': (e, name) =>
    `На «${name(e.participants[0])}» занесена ${lineName(e.facts.line)}, особей ${e.facts.count}`,
  'life.arrived': (e, name) =>
    `На «${name(e.participants[0])}» прилетела жизнь: ${lineName(e.facts.line)}, особей ${e.facts.count}. Это перенос, а не зарождение`,
  'habitat.edited': (e, name) =>
    `Среда «${name(e.participants[0])}»: ${Object.keys(e.facts.after)
      .map(
        k =>
          `${{ material: 'сырьё', waste: 'отходы', made: 'поправка воздуха' }[k]} ${num(e.facts.before[k], 3)} → ${num(e.facts.after[k], 3)}`
      )
      .join(', ')}`,
  'group.arose': e =>
    `${e.facts.scripted ? 'По расписанию учебной лестницы появилось общество' : 'Возникло общество'}: «${e.facts.name}», ${lineName(e.facts.line)}, сложность ${num(e.facts.complexity)}`,
  'group.added': e => `Поселена группа «${e.facts.name}»: ${people(e.facts.people)}`,
  'group.removed': e => `Удалена группа «${e.facts.name}»: ${people(e.facts.people)}, ${notes(e.facts.records)}`,
  'group.edited': e => `Изменена группа «${e.facts.name}»`,
  'group.linked': e => `Открыт канал: «${e.facts.names[0]}» и «${e.facts.names[1]}»`,
  'group.unlinked': e => `Закрыт канал: «${e.facts.names[0]}» и «${e.facts.names[1]}»`,
  'group.ordered': e =>
    e.facts.deed === null ? `«${e.facts.name}» снова решает сама` : `«${e.facts.name}» просят: ${DEEDS[e.facts.deed]}`,
  'group.observed': e =>
    `«${e.facts.name}» ${e.facts.missed ? 'ничего не увидела: поток ниже предела прибора' : `измерила поток: ${num(e.facts.value, 4)} ± ${num(e.facts.error, 2)}`}`,
  'group.saw': e => `«${e.facts.name}» увидела вспышку через ${num(e.facts.delay, 3)} после неё`,
  'group.foresaw': e => `«${e.facts.name}» оценила конец звезды: t = ${num(e.facts.end, 4)} ± ${num(e.facts.error, 2)}`,
  'group.modelled': e => `«${e.facts.name}» построила вычислительную модель`,
  'group.sheltered': e => `«${e.facts.name}» достроила укрытие`,
  'group.changed': (e, name) =>
    `«${e.facts.name}» ${e.facts.by > 0 ? 'греет' : 'охлаждает'} «${name(e.participants[1])}»`,
  'group.shared': e => `«${e.facts.name}» поделилась с «${e.facts.toName}»: запас ${num(e.facts.energy, 3)}`,
  'group.vanished': e =>
    `Группы «${e.facts.name}» больше нет: ${e.facts.why}. Из ${notes(e.facts.records).replace('запись', 'записи')} у других осталось ${e.facts.saved}`,
  'society.ended': e => `Цивилизация исчезла${e.facts.life ? `, жизнь осталась: особей ${e.facts.life}` : ''}`,
  'tech.gained': e => `«${e.facts.name}» освоила: ${TECHS[e.facts.tech].label.toLowerCase()}`,
  'tech.lost': e => `«${e.facts.name}» утратила: ${TECHS[e.facts.tech].label.toLowerCase()} — ${e.facts.why}`,
  'claim.made': (e, name) => `«${e.facts.name}» предположила: ${CLAIMS[e.facts.claim]} («${name(e.facts.star)}»)`,
  'claim.confirmed': e =>
    `«${e.facts.name}» подтвердила: ${CLAIMS[e.facts.claim]}, проверок ${e.facts.tests}${e.facts.independent ? ' — независимо от других' : ''}`,
  'claim.refuted': e => `«${e.facts.name}» опровергла своё «${CLAIMS[e.facts.claim]}»: ошибка ${pct(e.facts.miss)}`,
  'claim.disputed': (e, name) =>
    `«${e.facts.name}» не согласна с «${name(e.participants[1])}»: «${CLAIMS[e.facts.mine]}» против «${CLAIMS[e.facts.theirs]}»`,
  'message.sent': e =>
    `«${e.facts.name}» передаёт «${e.facts.toName}» ${notes(e.facts.records)}${e.facts.warning ? ' — с предупреждением о вспышке' : ''}`,
  'message.received': e =>
    `«${e.facts.name}» приняла передачу от «${e.facts.fromName}»: нового ${e.facts.fresh} из ${e.facts.records}, в пути ${num(e.facts.delay, 3)}`,
  'message.missed': e => `Передача дошла до «${e.facts.name}», но принять её нечем`,
  'message.lost': () => 'Передача не застала получателя',
  'probe.sent': e =>
    `«${e.facts.name}» отправила к «${e.facts.bodyName}»: ${e.facts.people ? people(e.facts.people) : CARGO[e.facts.cargo]}`,
  'probe.arrived': e =>
    `К «${e.facts.bodyName}» прибыли: ${e.facts.people ? people(e.facts.people) : CARGO[e.facts.cargo]}, в пути ${num(e.facts.took, 3)}${e.facts.why ? `; ${e.facts.why}` : ''}`,
  'probe.lost': e => `Корабль потерян: ${e.facts.why}${e.facts.people ? `, погибло ${e.facts.people}` : ''}`,
  'probe.chasing': e =>
    `«${e.facts.name}» послала перехватчик за кораблём: он везёт ${CARGO[e.facts.cargo]}, до него ${num(e.facts.distance)}. Запуск стоил ${num(e.facts.energy)}`,
  'probe.caught': (e, name) =>
    `«${e.facts.name}» догнала корабль за ${num(e.facts.took)}: ${CARGO[e.facts.cargo]} летели к «${name(e.facts.was)}», теперь к ней`,
  'probe.missed': e => `Перехватчик «${e.facts.name}» вернулся ни с чем: ${e.facts.why}`,
  'probe.intercepted': (e, name) =>
    `«${e.facts.name}» перехватила корабль: ${CARGO[e.facts.cargo]} летели к «${name(e.facts.was)}», теперь к ней. Буксир стоил ${num(e.facts.energy)}`,
  'probe.removed': e =>
    `Убран корабль в пути: ${CARGO[e.facts.cargo]}${e.facts.people ? `, людей ${e.facts.people}` : ''}`,
  'mind.aimed': (e, name) =>
    `${cap(name(e.participants[0]))}: ${e.facts.goal ? `цель — ${MIND_GOALS[e.facts.goal]}` : 'цель снята'}`,
  'front.hit': e =>
    `Вещество дошло до «${e.facts.name}»: погибло ${e.facts.lost} из ${e.facts.lost + e.facts.left}${e.facts.sheltered ? ', укрытие выдержало' : ', укрытия не было'}`,
  'archive.lost': e =>
    `«${e.facts.name}» лишилась архива: ${notes(e.facts.records)}, из них только у неё было ${e.facts.only}`,
  'mind.added': (e, name) => `Новый носитель «${e.facts.name}» — ${name(e.facts.subject)}`,
  'mind.linked': (e, name) =>
    `Связь «${name(e.facts.a)}» и «${name(e.facts.b)}»: ${num(e.facts.before)} → ${num(e.facts.after)}`,
  'mind.recorded': (e, name) => `${cap(name(e.participants[0]))} помнит: «${e.facts.text}»`,
  'mind.merged': (e, name) =>
    `Стали одним: ${e.participants.slice(1).map(name).join(', ')} → ${name(e.participants[0])}; общих записей ${Object.values(e.facts.memory)[0]}. ${(e.facts.identity ?? []).map(q => `${cap(name(q.id))}: ${verdicts(q)}`).join('. ')}`,
  'mind.parted': (e, name) =>
    `${cap(name(e.participants[0]))} распался: ${e.participants
      .slice(1)
      .map(s => `${name(s)} (записей ${e.facts.memory[s]})`)
      .join(
        ', '
      )}. ${(e.facts.identity ?? []).map((q, i) => `${cap(name(e.participants[i + 1]))}: ${verdicts(q)}`).join('. ')}`,
  'mind.ended': (e, name) => `${cap(name(e.participants[0]))} прекратился: ${e.facts.why}`,
  'mind.reduced': (e, name) => `${cap(name(e.participants[0]))} лишился носителя, осталось ${e.facts.left}`,
  'mind.replaced': (e, name) =>
    `${cap(name(e.participants[0]))}: носитель заменён, прежних ${e.facts.kept} из ${e.facts.of}. ${cap(verdicts(e.facts.identity))}`,
  'mind.copied': (e, name) =>
    `Копия: ${name(e.participants[1])} снят с ${name(e.participants[0])}. ${cap(verdicts(e.facts.identity[0]))}`,
  'mind.paused': (e, name) => `${cap(name(e.participants[0]))} остановлен`,
  'mind.resumed': (e, name) =>
    `${cap(name(e.participants[0]))} снова идёт после паузы ${num(e.facts.lasted, 3)}. ${cap(verdicts(e.facts.identity))}`,
  'task.open': e => e.facts.reason,
};
const cap = s => s[0].toUpperCase() + s.slice(1);
export const LIVING_CATEGORIES = {
  life: ['Жизнь', k => /^(life|habitat)\./.test(k)],
  minds: ['Субъекты', k => /^mind\./.test(k)],
  society: ['Общества', k => /^(group|society|tech|message|probe|front|archive)\./.test(k)],
  discoveries: ['Открытия', k => /^claim\.|^group\.(saw|foresaw)|^tech\.gained/.test(k)],
};
export const LIVING_RULES = {
  'life.origin':
    'Темп зарождения — произведение четырёх факторов на λ₀. Нужны выдержка, пустая ячейка и сырьё: оно списывается со среды.',
  'life.line':
    'Рождений не больше, чем позволяют место, энергия и сырьё. Гибель складывается из названных причин; в карточке — главная.',
  'group.arise': 'Сложность лишь открывает возможность: общество возникает случайно, с заданным темпом.',
  'group.step':
    'Группа знает только свой архив. Все решают одновременно, по общему снимку; при равной пользе порядок действий постоянный.',
  'front.matter': 'Граница облака движется медленнее света. Урон зависит от массы вещества на единицу площади.',
  'mind.bond':
    'Связь должна держаться выше порога объединения или ниже порога распада всю выдержку. Между порогами всё остаётся как было.',
  'mind.identity': 'Носителей не осталось — субъект прекратился.',
};
export const LIVING_FACTS = {
  rate: 'Темп',
  material: 'Сырьё, фактор',
  stability: 'Устойчивость, фактор',
  medium: 'Жидкая среда, фактор',
  count: 'Особей',
  complexity: 'Сложность',
  optimum: 'Лучшая температура, K',
  lived: 'Прожила',
  births: 'Рождений',
  generations: 'Поколений',
  dead: 'Погибло особей',
  share: 'Доля погибших',
  load: 'Вещества на площадь',
  lost: 'Погибло',
  people: 'Людей',
  records: 'Записей',
  saved: 'Сохранилось у других',
  fresh: 'Новых записей',
  slope: 'Наклон ln(потока)',
  error: 'Погрешность',
  tests: 'Проверок',
  miss: 'Ошибка предсказания',
  end: 'Оценка конца',
  took: 'В пути',
  only: 'Было только здесь',
  life: 'Осталось особей',
};

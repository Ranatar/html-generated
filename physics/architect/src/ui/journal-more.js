// Тексты хроники для событийных миров, сооружений, ролей и умозрительной космологии.
import { num } from './dom.js';
import { CRITERIA } from '../paradigms/process.js';

const f = fn => (e, name) => fn(e.facts, e, name),
  q = x => `«${x}»`,
  bits = n => `${n} бит`,
  sec = x => num(x, 4);
const WHY = {
  cooldown: 'этот груз только что вышел',
  class: 'такой вид не пропускают',
  capacity: 'не хватает пропускной способности',
  closed: 'другой вход закрыт',
  blocked: 'на выходе стоит другое тело',
};
export const MORE = {
  'net.added': f(x => `Добавлено: ${x.name ? q(x.name) : `метка в ячейке ${x.cell + 1}`}`),
  'net.removed': f(
    x =>
      `Удалено: ${x.name ? q(x.name) : `метка из ячейки ${x.cell + 1}`}${x.packets ? `; пропало сообщений ${x.packets}` : ''}`
  ),
  'net.linked': f(
    x =>
      `Связаны ${q(x.a)} и ${q(x.b)}${x.delay ? `: задержка ${x.delay}, ${x.capacity} бит за такт` : x.open === false ? ' — ход закрыт' : ''}`
  ),
  'net.unlinked': f(x => `Связь разорвана: ${q(x.a)} и ${q(x.b)}`),
  'net.edited': f(x => `Изменено: ${q(x.name)}`),
  'net.reformed': f(
    x =>
      `Новая парадигма: ${x.from} → ${x.to}. Перенесено узлов ${x.kept.nodes}, связей ${x.kept.links}. Потеряно: ${x.lost.length}`
  ),
  'stream.persuaded': f(x => `${q(x.name)} перенял у ${q(x.by)}: «${x.feature}» = ${x.after}`),
  'common.settled': f(x => `${q(x.feature)} — общая вещь (${x.world}): значение ${x.value}, источников ${x.sources}`),
  'common.conflict': f(x => `${q(x.feature)} (${x.world}): записи противоречат друг другу`),
  'common.lost': f(x => `${q(x.feature)} (${x.world}) больше не определён: записей не хватает`),
  'chain.stopped': f(x => `${q(x.name)} остановлен`),
  'chain.resumed': f(x => `${q(x.name)} снова идёт после перерыва ${sec(x.gap)}`),
  'chain.replaced': f(x => `${q(x.name)}: заменена часть «${x.role}»`),
  'chain.copied': f(x => `По описанию ${q(x.name)} создана копия ${q(x.copy)}: строй тот же, прошлое — нет`),
  'chain.renewed': f(
    x =>
      `${q(x.name)}: прежних частей не осталось. Критерий «${CRITERIA[x.criterion]}» отвечает: ${x.same ? 'та же вещь' : 'другая'}`
  ),
  'packet.sent': f(x => `${q(x.from)} → ${q(x.to)}: отправлено ${bits(x.bits)}, быстрее ${x.least} тактов не дойдёт`),
  'packet.delivered': f(x => `${x.name} дошло до ${q(x.to)} за ${sec(x.delay)}; ждало тактов: ${x.waits}`),
  'packet.dropped': f(x => `${x.name} потеряно в ${q(x.at)}: не хватило памяти`),
  'group.noticed': f(x => `Распознан коллектив из ${x.members}: общая память ${x.memory}`),
  'group.faded': f(x => `Коллектив из ${x.members} распался через ${sec(x.lasted)}`),
  'holo.blurred': f(x => `Запись больше не различает состояния: нужно ${bits(x.need)}, есть ${x.capacity}`),
  'holo.clear': f(x => `Запись снова восстанавливает объём: ${x.capacity} бит`),
  'level.prepared': f(x => `${q(x.name)} приготовлена на нижнем уровне`),
  'level.measured': f(
    x => `${q(x.name)}: прибор показал уровень ${x.level + 1} при вероятности второго ${num(100 * x.chance, 3)} %`
  ),
  'agent.placed': f(x => `${q(x.name)}: стоит в ${q(x.at)}, цель — ${q(x.goal)}`),
  'agent.aimed': f(x => `${q(x.name)}: новая цель — ${q(x.goal)}`),
  'agent.dismissed': f(x => `${q(x.name)} убран`),
  'agent.replanned': f(x => `${q(x.name)}: ход оказался закрыт, прогноз построен заново`),
  'agent.stuck': f(x => `${q(x.name)} застрял в ${q(x.at)}: за ${x.horizon} ходов ближе к цели не подойти`),
  'agent.arrived': f(x => `${q(x.name)} у цели за ${x.steps} ходов`),
  'brane.touched': f(
    x =>
      `Слои коснулись: ${sec(x.toB)} ушло во второй, ${sec(x.toA)} — в первый; всего по-прежнему ${sec(x.after[0] + x.after[1])}`
  ),
  'brane.edited': () => 'Изменены слои',
  'quantum.jump': f(x => `Геометрия: ${x.from} → ${x.to}, вероятность ${num(x.chance, 3)}`),
  'quantum.edited': () => 'Изменена матрица переходов',
  'grid.disturbed': f(x => `Газ возмущён: размах ${num(x.amplitude)}, корреляционная длина ${num(x.length)}`),
  'grid.smoothed': () => 'Газ разглажен',
  'gate.added': f(x => `Открыта червоточина ${q(x.name)}`),
  'gate.edited': f(x => `Изменена червоточина ${q(x.name)}`),
  'gate.removed': f(x => `Удалена червоточина ${q(x.name)}, прошло тел: ${x.passed}`),
  'gate.cut': f(x => `${q(x.name)}: вход ${x.end === 'a' ? 'А' : 'Б'} разрушен`),
  'gate.restored': f(x => `${q(x.name)}: вход ${x.end === 'a' ? 'А' : 'Б'} восстановлен`),
  'gate.entered': (e, name) =>
    `«${name(e.participants[0])}» входит в ${q(e.facts.name)}, выйдет при t = ${sec(e.facts.due)}`,
  'gate.left': (e, name) => `«${name(e.participants[0])}» выходит из ${q(e.facts.name)}, в пути ${sec(e.facts.took)}`,
  'gate.refused': (e, name) => `${q(e.facts.name)} не пропускает «${name(e.participants[0])}»: ${WHY[e.facts.why]}`,
  'gate.waiting': f(x => `Груз ждёт внутри ${q(x.name)}: ${x.why === 'closed' ? 'выход закрыт' : WHY.blocked}`),
  'gate.returned': (e, name) => `Выхода нет: «${name(e.participants[0])}» вернулось ко входу ${q(e.facts.name)}`,
  'gate.lost': f(x => `Выхода нет: груз массы ${num(x.mass)} потерян в ${q(x.name)}`),
  'gate.held': f(x => `Выхода нет: груз остаётся внутри ${q(x.name)}`),
  'string.added': f(x => `Натянута струна ${q(x.name)}${x.mode === 'decor' ? ' — украшение' : ''}`),
  'string.edited': f(x => `Изменена струна ${q(x.name)}`),
  'string.removed': f(x => `Убрана струна ${q(x.name)}`),
  'zone.added': f(x => `Введён местный закон ${q(x.name)}${x.cost ? `, цена ${x.cost}` : ''}`),
  'zone.edited': f(x => `Изменён местный закон ${q(x.name)}`),
  'zone.removed': f(x => `Отменён местный закон ${q(x.name)}`),
  'body.pushed': f(
    x => `${q(x.name)} получает импульс ${num(Math.hypot(...x.impulse), 3)}${x.cost ? `, цена ${x.cost}` : ''}`
  ),
  'study.launched': f(x => `Запущена проба ${x.probe}, осталось ${x.left}`),
  'study.modelled': f(x => `Записана модель: тел ${x.bodies}`),
  'study.tested': f(
    x =>
      `Отложенный опыт: χ² на число ${num(x.per, 3)} — модель ${x.right ? 'предсказывает' : 'не предсказывает'}${x.disclosed ? '. Мир раскрыт' : ''}`
  ),
};
export const MORE_CATEGORIES = {
  net: [
    'Событийный мир',
    k => /^(net|stream|common|chain|packet|holo|level|agent)\./.test(k) || /^group\.(noticed|faded)/.test(k),
  ],
  gates: ['Червоточины и струны', k => /^(gate|string|zone)\./.test(k)],
  study: ['Исследование', k => /^study\./.test(k)],
};
export const MORE_RULES = {
  'net.idealism': 'Общая вещь — признак, о котором за окно согласно записали не меньше q независимых потоков.',
  'net.panpsychism':
    'Связь в обе стороны должна держаться выше порога объединения или ниже порога распада заданное время. Близость ничего не соединяет.',
  'net.process': 'Новое событие продолжает прошлое своей цепи. Копия повторяет строй, но не причины.',
  'net.information': 'Бит идёт по ребру свою задержку; узел платит операцией за бит и хранит не больше бюджета памяти.',
  'group.watch':
    'Коллектив групп — те, кто обменивается сведениями чаще порога. Это название, а не сила: мир без распознавания идёт так же.',
  'net.emergentism': 'Коллектив — группа, где поток обмена держится выше порога распознавания.',
  'net.holography': 'На границе хранится номер расстановки. Если номеров больше, чем помещается, они повторяются.',
  'net.twolevel': 'Вероятность второго уровня — sin²(ΔE·t/2ℏ).',
  'net.agent': 'Агент выбирает первый ход лучшего из прогнозов и знает только то, что видел.',
  'brane.pair': 'При касании каждый слой отдаёт долю своего запаса; сумма не меняется.',
  'quantum.chain': 'Следующее состояние разыграно по строке матрицы переходов.',
  'gate.pass': 'Путь тела пересёк вход с лицевой стороны. Захват и столкновение в тот же такт важнее портала.',
  'gate.loss': 'Судьбу груза решает политика, выбранная при создании червоточины.',
};
export const MORE_FACTS = {
  due: 'Выйдет в',
  took: 'В пути',
  speed: 'Скорость',
  cost: 'Цена',
  sources: 'Источников',
  least: 'Наименьшая задержка',
  waits: 'Ждало тактов',
  per: 'χ² на число',
  chi2: 'χ²',
  members: 'Членов',
  memory: 'Общая память',
  need: 'Нужно бит',
  capacity: 'Есть бит',
  steps: 'Ходов',
  wrong: 'Несбывшихся прогнозов',
  gap: 'Перерыв',
};

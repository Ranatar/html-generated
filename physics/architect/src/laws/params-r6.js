// Параметры выпуска R6: вложенные миры и другие носители. Пределы вложенности — такие же параметры мира,
// поэтому их смена остаётся в паспорте, в журнале команд и в хронике.
const on = ['nesting', 'on'], ex = ['exotic', 'on'];
export const NEST = ['nesting', 'nestDepth', 'nestActive', 'nestQuota', 'nestPower', 'nestCost', 'nestMemory', 'nestChannel'];
export const EXOTIC = ['exotic', 'exoticTime', 'exoticUpkeep', 'exoticCopy', 'networkReach', 'swarmMemory'];

export const PARAMS_R6 = {
  nesting: { group: 'nested', label: 'Вложенные миры', unit: '', def: 'off', values: { off: 'запрещены', on: 'группы могут считать свои миры' }, needs: ['society', 'on'], consumer: 'systems/nested.js', effect: 'Группа с вычислениями запускает дочерний мир и платит за каждый его шаг.', control: 'T33' },
  nestDepth: { group: 'nested', label: 'Уровней вложенности', unit: '', def: 1, min: 1, max: 3, int: true, needs: on, consumer: 'systems/nested-commands.js', effect: 'Может ли дочерний мир считать свой собственный. Предел наследуется: изнутри его не поднять.', control: '«один уровень по умолчанию»' },
  nestActive: { group: 'nested', label: 'Активных миров на хост', unit: '', def: 1, min: 1, max: 4, int: true, needs: on, consumer: 'systems/nested-commands.js', effect: 'Сколько дочерних миров группа ведёт одновременно.', control: '«одна активная симуляция на хост»' },
  nestQuota: { group: 'nested', label: 'Квота операций', unit: 'операций', def: 1e6, min: 0, max: 1e12, needs: on, consumer: 'systems/nested.js', effect: 'Сколько операций достанется миру со всеми его копиями. Восстановление квоту не обновляет.', control: 'T33' },
  nestPower: { group: 'nested', label: 'Мощность хоста', unit: 'операций/T', def: 20000, min: 0, max: 1e9, needs: on, consumer: 'systems/nested.js', effect: 'Сколько операций группа успевает за единицу времени. Не хватает — часы потомка отстают.', control: '«нехватка мощности замедляет потомка»' },
  nestCost: { group: 'nested', label: 'Цена шагов', unit: 'энергии на 1000 операций', def: 0.2, min: 0, max: 1e6, needs: on, consumer: 'systems/nested.js', effect: 'Энергия группы, которую забирает счёт.', control: 'T33' },
  nestMemory: { group: 'nested', label: 'Цена памяти', unit: 'энергии на 1000 чисел за T', def: 0.5, min: 0, max: 1e6, needs: on, consumer: 'systems/nested.js', effect: 'Плата за хранение мира и его копий; остановленный мир тоже занимает память.', control: '«память стоит и на паузе»' },
  nestChannel: { group: 'nested', label: 'Цена канала', unit: 'энергии на сообщение', def: 0.5, min: 0, max: 1e6, needs: on, consumer: 'systems/nested-commands.js', effect: 'Сообщение или толчок вниз и ответ наверх.', control: '«каналы оплачены»' },
  exotic: { group: 'exotic', label: 'Другие носители', unit: '', def: 'off', values: { off: 'выключены', on: 'плазма, сеть и рой' }, consumer: 'systems/exotic.js', effect: 'Устойчивые формы не на планетах, а в звёздах и облаках, в сети тел и в рое. Авторская формализация.', control: '§9.4: формы' },
  exoticTime: { group: 'exotic', label: 'Время упорядочения', unit: 'T', def: 1, min: 1e-3, max: 1e6, needs: ex, consumer: 'systems/exotic.js', effect: 'За это время форма собирается, а без условий — распадается.', control: '«распад идёт за время упорядочения»' },
  exoticUpkeep: { group: 'exotic', label: 'Расход формы', unit: 'заряда на узел за T', def: 0.1, min: 0, max: 1e6, needs: ex, consumer: 'systems/exotic.js', effect: 'Сколько запаса уходит на поддержание порядка.', control: '«без света форма гаснет»' },
  exoticCopy: { group: 'exotic', label: 'Запас для копии', unit: 'заряда на узел', def: 2, min: 0.01, max: 1e6, needs: ex, consumer: 'systems/exotic.js', effect: 'Накопив столько, форма делится. Запас делится пополам, а не удваивается.', control: '«копия делит запас»' },
  networkReach: { group: 'exotic', label: 'Дальность связи сети', unit: 'L', def: 3, min: 1e-6, max: 1e9, needs: ex, consumer: 'systems/exotic.js', effect: 'Связь между узлами рвётся, если они разошлись дальше.', control: '«сеть держится на связности»' },
  swarmMemory: { group: 'exotic', label: 'Память роя', unit: 'T', def: 0.5, min: 1e-6, max: 1e9, needs: ex, consumer: 'systems/exotic.js', effect: 'Рой един, пока сигнал успевает обойти его быстрее, чем забывается состояние.', control: '«рой един, пока обмен быстрее памяти»' },
};

// Реестр параметров. У каждого — единицы, границы, потребитель и контрольный опыт; без потребителя параметра нет.
import { NET_PARAMS } from './params-net.js';
import { EXOTIC, NEST, PARAMS_R6 } from './params-r6.js';
import { AFTER_INFLATION, PARAMS_R7, PROBES } from './params-r7.js';
import { BEFORE_8, CHASE, PARAMS_R8, TIDE, WATCH } from './params-r8.js';

export const ENGINE_VERSION = '0.8.0';

const COMMON = ['G', 'epsilon', 'method', 'theta', 'contact', 'ejectFraction', 'horizon', 'c', 'noiseSigma'];
const STELLAR = ['evolution', 'tau0', 'starRadius', 'collapse', 'climate', 'eclipses'];
const COSMIC = ['expansion', 'expP', 't0', 'hubble', 'cycB', 'cycP', 'cycPhase', 'inflH', 'inflN', 'omegaM', 'omegaR', 'source', 'rho0', 'temp0', 'G', 'c'];
const STRUCTURE = ['structure', 'coolRate', 'haloDense', 'haloCold', 'haloTime', 'haloShare', 'cloudTime', 'cloudMass', 'starPart', 'planetTime', 'planetShare', 'starLife', 'starEject'];
const SPECULATIVE = ['branes', 'braneSpeed', 'braneTouch', 'braneShare', 'braneBounce', 'branePull', 'quantum', 'quantumTime', 'quantumCopies'];
const LIFE = ['life', 'ecoStep', 'originMode', 'lambda0', 'originTime', 'lifeCapacity', 'mutation', 'wasteRate', 'wasteLimit', 'recycle', 'airFeedback', 'flashLimit', 'divisionTime', 'mindLevel', 'mindRate'];
const SOCIETY = ['society', 'planStep', 'instrumentNoise', 'probeSpeed', 'shelterTime', 'frontLimit', 'groupCapacity'];
const SURVEY = ['orbitSurvey'];
const MINDS = ['joinAt', 'joinTime', 'partAt', 'partTime', 'memoryPolicy'];
/** Параметры, которых не было в файлах до 0.4: при переносе получают значения по умолчанию, механики остаются выключены. */
export const ADDED_IN_4 = [...LIFE, ...SOCIETY, ...MINDS];
/** Параметры, которых не было в файлах до 0.5: браны и квантовая космология выключены. */
export const ADDED_IN_5 = [SPECULATIVE, SURVEY];
/** То же для 0.6: вложенные миры и другие носители. */
export const ADDED_IN_6 = [NEST, EXOTIC];
/** То же для 0.7: прежние миры после инфляции расширяются как раньше, запас хода зондов велик. */
export const ADDED_IN_7 = [AFTER_INFLATION, PROBES];
/** То же для 0.8: галактики прежних миров обмена не знают. */
export const ADDED_IN_8 = [TIDE, CHASE, WATCH];
const GAS = ['gasCooling', 'gasCold', 'gasDense', 'formTime', 'formShare'];

/**
 * Профиль задаёт единицы, такт и набор параметров. defaults — отличия от общих значений реестра.
 * units.T — как называть единицу времени в интерфейсе.
 */
export const PROFILES = {
  'orbital.dimensionless.v1': {
    label: 'Орбитальный', units: { length: 'L', mass: 'M', time: 'T' },
    step: { num: 1, den: 240 }, params: [...COMMON, ...STELLAR, ...GAS, ...LIFE, ...SOCIETY, ...SURVEY, ...MINDS, ...NEST, ...EXOTIC, ...PROBES, ...CHASE, ...WATCH], defaults: {},
    status: 'расчётная модель',
    note: 'Условные единицы, ньютоново тяготение. Эволюция звёзд и климат включаются отдельно.',
  },
  'planetary.v1': {
    label: 'Планетный', units: { length: 'а. е.', mass: 'M☉', time: 'год' },
    step: { num: 1, den: 2000 }, params: [...COMMON, ...STELLAR, ...GAS, ...LIFE, ...SOCIETY, ...SURVEY, ...MINDS, ...NEST, ...EXOTIC, ...PROBES, ...CHASE, ...WATCH],
    // G = 4π² в этих единицах; c — световой путь за год; horizon — 2G/c²
    defaults: { G: 39.47841760435743, c: 63241.077, horizon: 1.974e-8, starRadius: 0.00465047, tau0: 10000, climate: 'on' },
    status: 'игровое приближение',
    note: 'Астрономические единицы, массы Солнца и годы. Эволюция звёзд сжата: эпоха τ₀ задана, а не взята из природы.',
  },
  'galactic.v1': {
    label: 'Галактический', units: { length: 'L', mass: 'M', time: 'T' },
    step: { num: 1, den: 120 }, params: [...COMMON, 'galaxyDrag', 'galaxyStrip', 'mergeTime', ...TIDE, ...GAS],
    defaults: {},
    status: 'игровое приближение',
    note: 'Галактика — агрегат с профилем плотности. Трассеры показывают поле и массы не добавляют.',
  },
  'event.network.v1': {
    label: 'Событийный', units: { length: 'шаг', mass: 'единица', time: 'T' },
    step: { num: 1, den: 10 }, params: [...Object.keys(NET_PARAMS), ...MINDS], defaults: {},
    status: 'авторская формализация',
    note: 'Мир без тел и координат: узлы, связи и записи. Законы задаёт парадигма. Пресет не исчерпывает философскую школу.',
  },
  'cosmic.v1': {
    label: 'Космологический', units: { length: 'L', mass: 'M', time: 'T' },
    step: { num: 1, den: 60 }, params: [...COSMIC, ...AFTER_INFLATION, ...STRUCTURE, ...SPECULATIVE], defaults: { c: 5, G: 0.1 },
    status: 'игровое приближение',
    note: 'Расширение действует на расстояния между областями и на газ в сетке. Внутри области — свой мир со своими законами; связанные системы расширение не растягивает.',
  },
};

/** Группы — только для интерфейса. */
export const GROUPS = { net: 'Парадигма', gravity: 'Тяготение', contact: 'Столкновения', stars: 'Звёзды', light: 'Свет и климат', gas: 'Газ и галактики', space: 'Пространство', speculative: 'Умозрительные модели', matter: 'Вещество', structure: 'Возникновение структуры', life: 'Жизнь', society: 'Общества', minds: 'Субъекты', nested: 'Вложенные миры', exotic: 'Другие носители', noise: 'Случайность' };

export const PARAMS = {
  branes: { group: 'speculative', label: 'Браны', unit: '', def: 'off', values: { off: 'нет', on: 'пара слоёв' }, consumer: 'systems/branes.js', effect: 'Два слоя со своими запасами сближаются, касаются и расходятся. Игровая модель.', control: 'Без касания обмен нулевой, при касании сумма запасов прежняя' },
  braneSpeed: { group: 'speculative', label: 'Скорость сближения', unit: 'L/T', def: 0.2, min: -1e6, max: 1e6, needs: ['branes', 'on'], consumer: 'systems/branes.js', effect: 'С ней слои идут навстречу в начале. Изменение задаёт скорость заново.', control: 'Отрицательная скорость без притяжения: касания нет' },
  braneTouch: { group: 'speculative', label: 'Порог касания', unit: 'L', def: 0.05, min: 0, max: 1e6, needs: ['branes', 'on'], consumer: 'systems/branes.js', effect: 'При таком расстоянии слои обмениваются.', control: 'Больший порог — касание раньше' },
  braneShare: { group: 'speculative', label: 'Доля обмена', unit: 'доля', def: 0.25, min: 0, max: 1, needs: ['branes', 'on'], consumer: 'systems/branes.js', effect: 'Какую часть своего запаса отдаёт каждый слой при касании.', control: 'При нуле запасы не меняются' },
  braneBounce: { group: 'speculative', label: 'Отскок', unit: 'доля скорости', def: 1, min: 0, max: 1, needs: ['branes', 'on'], consumer: 'systems/branes.js', effect: 'С какой частью скорости слои расходятся после касания.', control: 'При нуле слои остаются вместе' },
  branePull: { group: 'speculative', label: 'Притяжение слоёв', unit: 'L/T²', def: 0, min: 0, max: 1e6, needs: ['branes', 'on'], consumer: 'systems/branes.js', effect: 'Возвращает разошедшиеся слои: касания повторяются.', control: 'При нуле касание одно' },
  quantum: { group: 'speculative', label: 'Квантовая геометрия', unit: '', def: 'off', values: { off: 'нет', on: 'переходы между состояниями' }, consumer: 'systems/geometry.js', effect: 'Геометрия мира скачет между конечным числом состояний по матрице вероятностей. Стохастическая аналогия.', control: 'Доли ансамбля следуют степеням матрицы' },
  quantumTime: { group: 'speculative', label: 'Промежуток переходов', unit: 'T', def: 0.5, min: 0.02, max: 1e6, needs: ['quantum', 'on'], consumer: 'systems/geometry.js', effect: 'Как часто разыгрывается переход.', control: 'Вдвое чаще — вдвое больше шагов цепи' },
  quantumCopies: { group: 'speculative', label: 'Копий в ансамбле', unit: '', def: 200, min: 1, max: 2000, int: true, needs: ['quantum', 'on'], consumer: 'systems/geometry.js', effect: 'Сколько таких же миров идёт рядом, чтобы было видно распределение.', control: 'Больше копий — ближе к ожиданию' },
  ...NET_PARAMS,
  ...PARAMS_R6, ...PARAMS_R7, ...PARAMS_R8,
  G: { group: 'gravity', label: 'Гравитационная постоянная', unit: 'L³/(M·T²)', def: 1, min: 0, max: 100, consumer: 'systems/gravity.js', effect: 'Сила притяжения каждой пары тел. При G = 0 тела летят прямо.', control: 'T13, «нулевое G — прямолинейно»' },
  epsilon: { group: 'gravity', label: 'Смягчение ε', unit: 'L', def: 0, min: 0, max: 10, consumer: 'systems/gravity.js', effect: 'Ослабляет притяжение на расстояниях меньше ε. В эталонах ноль.', control: '«смягчённая сила согласована с потенциалом»' },
  method: { group: 'gravity', label: 'Расчёт сил', unit: '', def: 'direct', values: { direct: 'все пары, точно', tree: 'дерево Барнса — Хата, приближённо' }, consumer: 'systems/tree.js', effect: 'Дерево быстрее при сотнях тел, но импульс сохраняется лишь приближённо.', control: '«импульс и энергия в пределах ошибки приближения»' },
  theta: { group: 'gravity', label: 'Угол раскрытия θ', unit: '', def: 0.5, min: 0, max: 0.6, needs: ['method', 'tree'], consumer: 'systems/tree.js', effect: 'Чем меньше, тем точнее и медленнее. При 0 дерево считает все пары; выше 0,6 ошибка на плоских дисках превышает 1 %.', control: '«дерево при θ = 0 совпадает с прямой суммой»' },
  contact: { group: 'contact', label: 'При столкновении', unit: '', def: 'merge', values: { merge: 'слить без потери массы', eject: 'слить с выбросом вещества', halt: 'остановить мир' }, consumer: 'systems/contacts.js', effect: 'Неупругое слияние, слияние с облаком выброса либо остановка с указанием места. Чёрные дыры всегда поглощают целиком.', control: 'T18' },
  ejectFraction: { group: 'contact', label: 'Доля выброса', unit: 'доля', def: 0.1, min: 0, max: 0.9, needs: ['contact', 'eject'], consumer: 'systems/contacts.js', effect: 'Какая часть массы пары улетает облаком. Скорость разлёта берётся из тепла удара.', control: '«выброс: масса, импульс, момент, центр масс, энергия»' },
  horizon: { group: 'contact', label: 'Радиус захвата на единицу массы', unit: 'L/M', def: 0.01, min: 0, max: 10, consumer: 'laws/stellar.js', effect: 'Радиус, внутри которого чёрная дыра поглощает тело. Растёт вместе с её массой.', control: 'T18, «масса переходит один раз»' },
  c: { group: 'light', label: 'Скорость света c', unit: 'L/T', def: 50, min: 1e-6, max: 1e9, consumer: 'observation/signals.js', effect: 'Задерживает сигналы приборов и посылки между областями. На тяготение и захват не влияет.', control: '«компактное слияние даёт один сигнал каждому прибору с задержкой d/c»' },
  noiseSigma: { group: 'noise', label: 'Случайные импульсы σ', unit: 'L/T^(3/2)', def: 0, min: 0, max: 10, consumer: 'systems/kicks.js', effect: 'Случайные толчки, размах за время Δt равен σ√Δt. Внесённая энергия учитывается отдельно.', control: '«работа толчков и правок учтена отдельно»' },
  evolution: { group: 'stars', label: 'Эволюция звёзд', unit: '', def: 'off', values: { off: 'выключена', on: 'включена' }, consumer: 'systems/stars.js', effect: 'Звёзды тратят топливо, раздуваются и превращаются в остатки. Радиус звезды тогда вычисляется, а не задаётся.', control: 'T15, T16' },
  tau0: { group: 'stars', label: 'Эпоха τ₀', unit: 'T', def: 1000, min: 1e-3, max: 1e12, needs: ['evolution', 'on'], consumer: 'laws/stellar.js', effect: 'Сколько горит звезда единичной массы. Звезда массы m горит τ₀/m².', control: 'T15' },
  starRadius: { group: 'stars', label: 'Радиус звезды массы 1', unit: 'L', def: 0.01, min: 1e-9, max: 10, needs: ['evolution', 'on'], consumer: 'laws/stellar.js', effect: 'Масштаб радиусов звёзд и остатков. От него зависит, кого поглотит гигант.', control: '«слияние планет с красным гигантом»' },
  collapse: { group: 'stars', label: 'Коллапс массивной звезды', unit: '', def: 'quiet', values: { quiet: 'тихий, без вспышки', bright: 'со сверхновой' }, needs: ['evolution', 'on'], consumer: 'laws/stellar.js', effect: 'Что происходит со звездой от 20 масс: вся масса уходит в чёрную дыру или часть выбрасывается вспышкой.', control: 'T16' },
  climate: { group: 'light', label: 'Климат планет', unit: '', def: 'off', values: { off: 'выключен', on: 'включён' }, consumer: 'systems/climate.js', effect: 'Планеты греются светом всех источников, остывают с запаздыванием и меняют времена года.', control: 'T17' },
  eclipses: { group: 'light', label: 'Затмения', unit: '', def: 'off', values: { off: 'не учитывать', on: 'учитывать' }, needs: ['climate', 'on'], consumer: 'systems/climate.js', effect: 'Тело на пути света закрывает часть диска звезды.', control: '«затмения: доля видимого диска совпадает»' },
  galaxyDrag: { group: 'gas', label: 'Торможение о газ', unit: '1/T', def: 4, min: 0, max: 1000, consumer: 'systems/galaxies.js', effect: 'Насколько быстро газ двух перекрывшихся галактик гасит их относительную скорость.', control: 'T19' },
  galaxyStrip: { group: 'gas', label: 'Сдувание газа', unit: '1/T', def: 0.3, min: 0, max: 1000, consumer: 'systems/galaxies.js', effect: 'Какая доля газа теряется за единицу времени при полном перекрытии.', control: 'T19' },
  mergeTime: { group: 'gas', label: 'Время слияния', unit: 'T', def: 1, min: 0, max: 1e6, consumer: 'systems/galaxies.js', effect: 'Сколько связанная пара галактик должна перекрываться, чтобы стать одной.', control: 'T19' },
  expansion: { group: 'space', label: 'Закон расширения', unit: '', def: 'static', values: { static: 'масштаб постоянен', power: 'степенной', exponential: 'экспоненциальный', cyclic: 'циклический', inflation: 'инфляция и горячая фаза', lcdm: 'по долям вещества и Λ' }, consumer: 'laws/cosmology.js', effect: 'Как меняется масштаб a: расстояния между областями равны a·|Δx|.', control: 'T20, «законы масштаба»' },
  expP: { group: 'space', label: 'Показатель p', unit: '', def: 0.5, min: 0.01, max: 10, needs: ['expansion', 'power'], consumer: 'laws/cosmology.js', effect: 'a = (t/t₀)^p: 1/2 у горячего мира, 2/3 у холодного вещества, больше 1 — ускорение.', control: '«законы масштаба»' },
  t0: { group: 'space', label: 'Возраст в начале t₀', unit: 'T', def: 1, min: 1e-6, max: 1e6, needs: ['expansion', 'power'], consumer: 'laws/cosmology.js', effect: 'Мир начинается с конечного горячего состояния, а не с нулевого масштаба.', control: '«законы масштаба»' },
  hubble: { group: 'space', label: 'Темп расширения H', unit: '1/T', def: 0.1, min: 0, max: 100, needs: ['expansion', ['exponential', 'lcdm']], also: ['inflExit', 'shares'], consumer: 'laws/cosmology.js', effect: 'Доля, на которую растёт масштаб за единицу времени. Для модели с Λ — темп при a = 1.', control: '«законы масштаба»' },
  cycB: { group: 'space', label: 'Размах цикла B', unit: 'доля', def: 0.5, min: 0.01, max: 0.95, needs: ['expansion', 'cyclic'], consumer: 'laws/cosmology.js', effect: 'Масштаб колеблется от 1 − B до 1 + B.', control: 'T20' },
  cycP: { group: 'space', label: 'Период цикла P', unit: 'T', def: 10, min: 1e-3, max: 1e6, needs: ['expansion', 'cyclic'], consumer: 'laws/cosmology.js', effect: 'Через P расстояния возвращаются. Возраст и память мира не сбрасываются.', control: 'T20' },
  cycPhase: { group: 'space', label: 'Начальная фаза φ', unit: '°', def: 0, min: 0, max: 360, needs: ['expansion', 'cyclic'], consumer: 'laws/cosmology.js', effect: 'С какого места цикла начинается мир.', control: '«законы масштаба»' },
  inflH: { group: 'space', label: 'Темп инфляции Hᵢ', unit: '1/T', def: 5, min: 1e-3, max: 1000, needs: ['expansion', 'inflation'], consumer: 'laws/cosmology.js', effect: 'Темп в быстрой фазе; после выхода темп убывает без скачка.', control: '«инфляция: отношение exp(N), один выход»' },
  inflN: { group: 'space', label: 'Число e-кратных расширений N', unit: '', def: 10, min: 0.1, max: 200, needs: ['expansion', 'inflation'], consumer: 'laws/cosmology.js', effect: 'За инфляцию масштаб вырастает ровно в exp(N) раз.', control: '«инфляция: отношение exp(N), один выход»' },
  omegaM: { group: 'space', label: 'Доля вещества Ωₘ', unit: 'доля', def: 0.3, min: 0, max: 1, needs: ['expansion', 'lcdm'], also: ['inflExit', 'shares'], consumer: 'laws/cosmology.js', effect: 'Доля вещества при a = 1. ΩΛ — остаток до единицы.', control: '«Λ и вещество: экспонента и степень»' },
  omegaR: { group: 'space', label: 'Доля излучения Ωᵣ', unit: 'доля', def: 0, min: 0, max: 1, needs: ['expansion', 'lcdm'], also: ['inflExit', 'shares'], consumer: 'laws/cosmology.js', effect: 'Доля излучения при a = 1; важна при малом масштабе.', control: '«Λ и вещество: экспонента и степень»' },
  source: { group: 'matter', label: 'Рождение вещества', unit: '', def: 'off', values: { off: 'нет, плотность падает', on: 'поддерживает плотность' }, consumer: 'core/cosmos.js', effect: 'Источник добавляет ρ₀ на каждую единицу нового объёма и записывает это во внешний счёт.', control: '«стационарный мир: плотность и источник»' },
  rho0: { group: 'matter', label: 'Начальная плотность ρ₀', unit: 'M/L³', def: 1, min: 0, max: 1e6, consumer: 'core/cosmos.js', effect: 'Плотность вещества в начале; её же поддерживает источник.', control: '«стационарный мир: плотность и источник»' },
  temp0: { group: 'matter', label: 'Температура фона в начале', unit: 'K', def: 10, min: 0, max: 1e12, consumer: 'core/cosmos.js', effect: 'Падает как 1/a; холоднее фона газ не становится.', control: '«законы масштаба: горячее начало ρ ~ a⁻³ и T ~ a⁻¹»' },
  structure: { group: 'structure', label: 'Сетка газа', unit: '', def: 'off', values: { off: 'не считать', on: 'считать' }, consumer: 'systems/structure.js', effect: 'Газ на сетке течёт, остывает и сгущается в гало, звёзды и планеты.', control: '«одно сгущение порождает гало»' },
  coolRate: { group: 'structure', label: 'Темп охлаждения', unit: 'L³/(M·T)', def: 1, min: 0, max: 1e6, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Плотный газ остывает быстрее. При нуле сгущения держит давление.', control: '«без охлаждения звёзд нет»' },
  haloDense: { group: 'structure', label: 'Порог сгущения', unit: 'средних плотностей', def: 5, min: 1.01, max: 1e6, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Во сколько раз ячейка должна быть плотнее средней.', control: '«одно сгущение порождает гало»' },
  haloCold: { group: 'structure', label: 'Порог холода для гало', unit: 'K', def: 200, min: 0, max: 1e9, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Газ теплее порога не связывается.', control: '«без охлаждения звёзд нет»' },
  haloTime: { group: 'structure', label: 'Задержка гало', unit: 'T', def: 0.3, min: 0, max: 1e6, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Сколько ячейка должна оставаться плотной и холодной.', control: '«одно сгущение порождает гало»' },
  haloShare: { group: 'structure', label: 'Доля газа в гало', unit: 'доля', def: 0.5, min: 0.01, max: 0.9, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Какая часть газа ячейки и её соседей связывается.', control: '«одно сгущение порождает гало»' },
  cloudTime: { group: 'structure', label: 'Задержка облака', unit: 'T', def: 0.5, min: 1e-3, max: 1e6, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Сколько газ гало собирается в облако перед рождением звёзд.', control: '«порядок лестницы и задержки: гало → звёзды → планеты»' },
  cloudMass: { group: 'structure', label: 'Порог массы облака', unit: 'M', def: 0.5, min: 0, max: 1e9, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Меньшее облако звёзд не даёт.', control: '«порядок лестницы и задержки: гало → звёзды → планеты»' },
  starPart: { group: 'structure', label: 'Доля облака в звёзды', unit: 'доля', def: 0.3, min: 0.01, max: 0.9, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Десятая часть этого вещества остаётся диском.', control: '«порядок лестницы и задержки: гало → звёзды → планеты»' },
  planetTime: { group: 'structure', label: 'Задержка планет', unit: 'T', def: 0.5, min: 0, max: 1e6, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Сколько диск собирается в планеты.', control: '«порядок лестницы и задержки: гало → звёзды → планеты»' },
  planetShare: { group: 'structure', label: 'Доля диска в планеты', unit: 'доля', def: 0.3, min: 0, max: 1, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Полная доля — от 2 % тяжёлых элементов, меньше — пропорционально. У первых звёзд их нет, поэтому нет и планет.', control: '«планеты требуют тяжёлых элементов»' },
  starLife: { group: 'structure', label: 'Срок жизни звёзд', unit: 'T', def: 1, min: 1e-3, max: 1e9, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'После этого звёзды гаснут и возвращают часть газа.', control: '«выброс обогащает газ»' },
  starEject: { group: 'structure', label: 'Доля выброса звёзд', unit: 'доля', def: 0.3, min: 0, max: 0.95, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Выброс несёт тяжёлые элементы следующим поколениям.', control: '«выброс обогащает газ»' },
  life: { group: 'life', label: 'Жизнь', unit: '', def: 'off', values: { off: 'выключена', on: 'возникает и вымирает сама', script: 'учебная лестница: стадии заданы' }, consumer: 'systems/life.js', effect: 'Популяции в четырёх ячейках каждой планеты с климатом. В учебной лестнице стадии наступают по расписанию, а не возникают.', control: 'T25' },
  ecoStep: { group: 'life', label: 'Экологический шаг', unit: 'T', def: 0.05, min: 1e-3, max: 100, needs: ['life', ['on', 'script']], consumer: 'core/step.js', effect: 'Как часто пересчитываются популяции. Свет и крайние температуры копятся между шагами.', control: '«вспышка между экологическими шагами не теряется»' },
  originMode: { group: 'life', label: 'Зарождение', unit: '', def: 'random', values: { random: 'случайное, с интенсивностью λ', threshold: 'по накоплению порога' }, needs: ['life', 'on'], consumer: 'systems/life.js', effect: 'Случайное событие либо детерминированный порог ∫λ dt = 1.', control: 'T25' },
  lambda0: { group: 'life', label: 'Интенсивность зарождения λ₀', unit: '1/T', def: 0.5, min: 0, max: 1e6, needs: ['life', 'on'], consumer: 'systems/life.js', effect: 'Умножается на четыре фактора: энергию, сырьё, устойчивость и жидкую среду. Ноль любого из них исключает зарождение.', control: 'T25' },
  originTime: { group: 'life', label: 'Выдержка условий', unit: 'T', def: 1, min: 0, max: 1e9, needs: ['life', ['on', 'script']], consumer: 'systems/life.js', effect: 'Сколько времени подряд условия должны подходить.', control: 'T25' },
  lifeCapacity: { group: 'life', label: 'Ёмкость среды', unit: 'особей на планету', def: 1000, min: 10, max: 1e7, needs: ['life', ['on', 'script']], consumer: 'systems/life.js', effect: 'Сколько особей помещается на всей поверхности; от неё же зависит приход света.', control: '«рождения не выводят население ячейки за её ёмкость»' },
  mutation: { group: 'life', label: 'Множитель изменчивости', unit: '', def: 1, min: 0, max: 100, needs: ['life', ['on', 'script']], consumer: 'systems/life.js', effect: 'При нуле новые линии не появляются.', control: 'T31 mutation' },
  wasteRate: { group: 'life', label: 'Отходы жизни', unit: 'сырья на энергию', def: 0.15, min: 0, max: 10, needs: ['life', ['on', 'script']], consumer: 'systems/life.js', effect: 'Сколько сырья превращается в отходы при обмене веществ.', control: '«вымирание от собственных отходов»' },
  wasteLimit: { group: 'life', label: 'Порог ядовитости', unit: 'отходов на место', def: 0.6, min: 1e-3, max: 1e3, needs: ['life', ['on', 'script']], consumer: 'systems/life.js', effect: 'Выше него отходы увеличивают смертность.', control: '«вымирание от собственных отходов»' },
  recycle: { group: 'life', label: 'Разложение без жизни', unit: '1/T', def: 0.05, min: 0, max: 100, needs: ['life', ['on', 'script']], consumer: 'systems/life.js', effect: 'Отходы сами медленно становятся сырьём; разлагатели делают это быстрее.', control: '«отходы губят линию; разлагатели её спасают»' },
  airFeedback: { group: 'life', label: 'Отходы греют воздух', unit: '', def: 0.02, min: -1, max: 1, needs: ['life', ['on', 'script']], consumer: 'systems/climate.js', effect: 'Добавка к парниковому эффекту на единицу отходов на место. Отрицательная — охлаждает.', control: '«воздух меняется»' },
  flashLimit: { group: 'life', label: 'Переносимая вспышка', unit: 'привычных потоков', def: 5, min: 1, max: 1e9, needs: ['life', ['on', 'script']], consumer: 'systems/life.js', effect: 'Во сколько раз поток может превысить привычный без вреда. Привыкание идёт за 2 T.', control: '«вспышка между экологическими шагами не теряется»' },
  divisionTime: { group: 'life', label: 'Срок разделения функций', unit: 'T', def: 3, min: 0, max: 1e9, needs: ['life', 'on'], consumer: 'systems/life.js', effect: 'Сколько времени разные роли должны жить в одной ячейке, прежде чем линии смогут усложняться. Нужна и точность копирования: при большой изменчивости сложное устройство не удержится.', control: '«усложнение требует разделения функций»' },
  mindLevel: { group: 'life', label: 'Порог сложности для общества', unit: '', def: 3, min: 1, max: 20, needs: ['life', 'on'], consumer: 'systems/life.js', effect: 'Порог лишь открывает возможность: общество возникает случайно с темпом ниже.', control: '«порог сложности сам по себе разума не даёт»' },
  mindRate: { group: 'life', label: 'Темп возникновения общества', unit: '1/T', def: 0.1, min: 0, max: 1e3, needs: ['life', 'on'], consumer: 'systems/life.js', effect: 'Интенсивность для линии, перешедшей порог. При нуле обществ не будет.', control: '«порог сложности сам по себе разума не даёт»' },
  orbitSurvey: { group: 'society', label: 'Измерение своей орбиты', unit: '', def: 'off', values: { off: 'не ведётся', on: 'ведут обсерватории' }, needs: ['society', 'on'], consumer: 'systems/society.js', effect: 'Группа с телескопом измеряет размер своей орбиты. По скачку в этих записях можно заметить чужое вмешательство.', control: 'Без измерений в архивах нет записей об орбите' },
  society: { group: 'society', label: 'Общества', unit: '', def: 'off', values: { off: 'выключены', on: 'действуют' }, consumer: 'systems/society.js', effect: 'Группы живут на планетах, измеряют, хранят записи, строят и общаются.', control: 'T27' },
  planStep: { group: 'society', label: 'Стратегический шаг', unit: 'T', def: 0.1, min: 1e-3, max: 1e3, needs: ['society', 'on'], consumer: 'systems/society.js', effect: 'Как часто группы выбирают действие.', control: 'T27' },
  instrumentNoise: { group: 'society', label: 'Погрешность приборов', unit: 'доля', def: 0.05, min: 0, max: 1, needs: ['society', 'on'], consumer: 'systems/society.js', effect: 'Без оптики; с оптикой вдесятеро меньше. Большая погрешность ведёт к ложным гипотезам.', control: '«погрешность порождает ложные гипотезы»' },
  probeSpeed: { group: 'society', label: 'Скорость зондов', unit: 'L/T', def: 2, min: 1e-6, max: 1e9, needs: ['society', 'on'], consumer: 'systems/society.js', effect: 'С ней летят зонды и корабли с переселенцами.', control: 'T27' },
  shelterTime: { group: 'society', label: 'Срок постройки укрытия', unit: 'T', def: 0.5, min: 0.01, max: 1e6, needs: ['society', 'on'], consumer: 'systems/society.js', effect: 'Успеет ли группа укрыться, зависит от того, когда она узнала об угрозе.', control: '«предупреждение спасает дальнюю колонию»' },
  frontLimit: { group: 'society', label: 'Стойкость к фронту вещества', unit: 'M/L²', def: 0.001, min: 1e-12, max: 1e9, consumer: 'systems/society.js', effect: 'Вещества на единицу площади, от которого погибает две трети незащищённых — и людей, и прочей жизни.', control: '«предупреждение спасает дальнюю колонию»' },
  groupCapacity: { group: 'society', label: 'Предел группы', unit: 'человек', def: 1000, min: 10, max: 1e9, needs: ['society', 'on'], consumer: 'systems/society.js', effect: 'К этой численности рост замедляется.', control: 'T31 groupCapacity' },
  joinAt: { group: 'minds', label: 'Порог объединения', unit: 'доля', def: 0.6, min: 0, max: 1, consumer: 'systems/minds.js', effect: 'Связь не слабее порога должна продержаться выдержку — тогда носители становятся одним субъектом.', control: 'T26' },
  joinTime: { group: 'minds', label: 'Выдержка объединения', unit: 'T', def: 0.5, min: 0, max: 1e9, consumer: 'systems/minds.js', effect: 'Сколько должна держаться сильная связь.', control: 'T26' },
  partAt: { group: 'minds', label: 'Порог распада', unit: 'доля', def: 0.3, min: 0, max: 1, consumer: 'systems/minds.js', effect: 'Ниже порога объединения: между ними субъект сохраняет прежнее состояние.', control: 'T26' },
  partTime: { group: 'minds', label: 'Выдержка распада', unit: 'T', def: 0.5, min: 0, max: 1e9, consumer: 'systems/minds.js', effect: 'Короткое ослабление связи субъекта не дробит.', control: 'T26' },
  memoryPolicy: { group: 'minds', label: 'Кому достаётся память', unit: '', def: 'carrier', values: { copy: 'копия каждому', carrier: 'остаётся у своих носителей', elder: 'преемнику со старшим носителем' }, consumer: 'systems/minds.js', effect: 'Как делятся общие записи при распаде.', control: 'T26' },
  gasCooling: { group: 'gas', label: 'Время остывания газа', unit: 'T', def: 5, min: 1e-6, max: 1e12, consumer: 'systems/clouds.js', effect: 'За это время температура облака падает в e раз.', control: '«облако не рождает звезду без остывания»' },
  gasCold: { group: 'gas', label: 'Порог холода', unit: 'K', def: 100, min: 0, max: 1e9, consumer: 'systems/clouds.js', effect: 'Облако теплее этого порога держится давлением, холоднее — сжимается.', control: '«облако не рождает звезду без остывания»' },
  gasDense: { group: 'gas', label: 'Порог плотности', unit: 'M/L³', def: 50, min: 1e-12, max: 1e30, consumer: 'systems/clouds.js', effect: 'При такой средней плотности начинается отсчёт до рождения звезды.', control: '«облако остывает и связывает заявленную долю массы»' },
  formTime: { group: 'gas', label: 'Задержка рождения', unit: 'T', def: 0.5, min: 0, max: 1e9, consumer: 'systems/clouds.js', effect: 'Сколько времени облако должно оставаться плотным и холодным.', control: '«облако остывает и связывает заявленную долю массы»' },
  formShare: { group: 'gas', label: 'Доля газа в звезду', unit: 'доля', def: 0.3, min: 0, max: 1, consumer: 'systems/clouds.js', effect: 'Какая часть облака становится звездой; остальное рассеивается.', control: '«облако остывает и связывает заявленную долю массы»' },
};

/** Шаг ввода: круглая доля обычного значения; у целых — единица. Стрелки в поле меняют число на него. */
const niceStep = (p) => { if (p.int) return 1; const x = Math.abs(p.def) || Math.min(1, p.max); return Number((10 ** Math.floor(Math.log10(x) - 0.3)).toPrecision(1)); };
const LEGACY = { 1: 'есть с первого выпуска', 2: 'в файлах до 0.2 нет: берётся обычное значение', 3: 'в файлах до 0.3 нет: мир остаётся без космоса', 4: 'в файлах до 0.4 нет: механика остаётся выключенной', 5: 'в файлах до 0.5 нет: механика остаётся выключенной', 6: 'в файлах до 0.6 нет: механика остаётся выключенной', 7: 'в файлах до 0.7 нет: берётся значение, при котором прежний мир идёт по-старому', 8: 'в файлах до 0.8 нет: берётся значение, при котором прежний мир идёт по-старому' };
/** since — в каком выпуске появился; legacy — что будет со старым миром. */
{
  const first = ['G', 'epsilon', 'contact', 'noiseSigma'], sets = [[8, ADDED_IN_8.flat()], [7, ADDED_IN_7.flat()], [6, ADDED_IN_6.flat()], [5, [...ADDED_IN_5.flat(), ...Object.keys(NET_PARAMS)]], [4, ADDED_IN_4], [3, [...COSMIC.filter((k) => k !== 'G' && k !== 'c'), ...STRUCTURE]], [1, first]];
  for (const [k, p] of Object.entries(PARAMS)) { p.since = sets.find(([, list]) => list.includes(k))?.[0] ?? 2; p.legacy = LEGACY[p.since]; if (!p.values) p.step = niceStep(p); }
}

export const defaultsOf = (profile) => Object.fromEntries(PROFILES[profile].params.map((id) => [id, PROFILES[profile].defaults[id] ?? PARAMS[id].def]));
/** Значение для мира прежнего выпуска, в котором параметра ещё не было. */
export const legacyOf = (profile, id) => BEFORE_8[id] ?? defaultsOf(profile)[id];
/** Действует ли параметр при нынешних значениях остальных. */
export const isActive = (def, params) => (!def.needs || [def.needs[1]].flat().includes(params[def.needs[0]]) || !!def.also && params[def.also[0]] === def.also[1] && isActive(PARAMS[def.also[0]], params)) && (def.group !== 'minds' || params.paradigm === undefined || params.paradigm === 'panpsychism');
/** Единица параметра в обозначениях профиля: L, M, T заменяются его единицами. */
export function unitOf(profile, unit) {
  const u = PROFILES[profile].units;
  return unit.replace(/[LMT]/g, (k) => ({ L: u.length, M: u.mass, T: u.time })[k]);
}

/** @returns {{code:string,path:string,severity:'error'|'warning',message:string,fix?:string}} */
export const diag = (code, path, message, fix, severity = 'error') => ({ code, path, severity, message, ...(fix ? { fix } : {}) });

export function checkParam(profile, name, value, path = `params.${name}`) {
  const def = Object.hasOwn(PARAMS, name) ? PARAMS[name] : null;
  if (!def || !PROFILES[profile]?.params.includes(name)) return diag('param.unknown', path, `В этом профиле нет параметра «${name}».`, 'Уберите поле или выберите другой профиль.');
  if (def.values) return Object.hasOwn(def.values, value) ? null : diag('param.value', path, `«${def.label}»: недопустимое значение ${JSON.stringify(value)}.`, `Допустимо: ${Object.keys(def.values).join(', ')}.`);
  if (!Number.isFinite(value)) return diag('param.number', path, `«${def.label}»: нужно конечное число.`);
  if (def.int && !Number.isInteger(value)) return diag('param.integer', path, `«${def.label}»: нужно целое число.`);
  if (value < def.min || value > def.max) return diag('param.range', path, `«${def.label}»: ${value} вне границ ${def.min}…${def.max}.`, `Введите число от ${def.min} до ${def.max}.`);
  return null;
}

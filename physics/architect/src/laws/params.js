// Реестр параметров. У каждого — единицы, границы, потребитель и контрольный опыт; без потребителя параметра нет.
export const ENGINE_VERSION = '0.3.0';

const COMMON = ['G', 'epsilon', 'method', 'theta', 'contact', 'ejectFraction', 'horizon', 'c', 'noiseSigma'];
const STELLAR = ['evolution', 'tau0', 'starRadius', 'collapse', 'climate', 'eclipses'];
const COSMIC = ['expansion', 'expP', 't0', 'hubble', 'cycB', 'cycP', 'cycPhase', 'inflH', 'inflN', 'omegaM', 'omegaR', 'source', 'rho0', 'temp0', 'G', 'c'];
const STRUCTURE = ['structure', 'coolRate', 'haloDense', 'haloCold', 'haloTime', 'haloShare', 'cloudTime', 'cloudMass', 'starPart', 'planetTime', 'planetShare', 'starLife', 'starEject'];
const GAS = ['gasCooling', 'gasCold', 'gasDense', 'formTime', 'formShare'];

/**
 * Профиль задаёт единицы, такт и набор параметров. defaults — отличия от общих значений реестра.
 * units.T — как называть единицу времени в интерфейсе.
 */
export const PROFILES = {
  'orbital.dimensionless.v1': {
    label: 'Орбитальный', units: { length: 'L', mass: 'M', time: 'T' },
    step: { num: 1, den: 240 }, params: [...COMMON, ...STELLAR, ...GAS], defaults: {},
    status: 'расчётная модель',
    note: 'Условные единицы, ньютоново тяготение. Эволюция звёзд и климат включаются отдельно.',
  },
  'planetary.v1': {
    label: 'Планетный', units: { length: 'а. е.', mass: 'M☉', time: 'год' },
    step: { num: 1, den: 2000 }, params: [...COMMON, ...STELLAR, ...GAS],
    // G = 4π² в этих единицах; c — световой путь за год; horizon — 2G/c²
    defaults: { G: 39.47841760435743, c: 63241.077, horizon: 1.974e-8, starRadius: 0.00465047, tau0: 10000, climate: 'on' },
    status: 'игровое приближение',
    note: 'Астрономические единицы, массы Солнца и годы. Эволюция звёзд сжата: эпоха τ₀ задана, а не взята из природы.',
  },
  'galactic.v1': {
    label: 'Галактический', units: { length: 'L', mass: 'M', time: 'T' },
    step: { num: 1, den: 120 }, params: [...COMMON, 'galaxyDrag', 'galaxyStrip', 'mergeTime', ...GAS],
    defaults: {},
    status: 'игровое приближение',
    note: 'Галактика — агрегат с профилем плотности. Трассеры показывают поле и массы не добавляют.',
  },
  'cosmic.v1': {
    label: 'Космологический', units: { length: 'L', mass: 'M', time: 'T' },
    step: { num: 1, den: 60 }, params: [...COSMIC, ...STRUCTURE], defaults: { c: 5, G: 0.1 },
    status: 'игровое приближение',
    note: 'Расширение действует на расстояния между областями и на газ в сетке. Внутри области — свой мир со своими законами; связанные системы расширение не растягивает.',
  },
};

/** Группы — только для интерфейса. */
export const GROUPS = { gravity: 'Тяготение', contact: 'Столкновения', stars: 'Звёзды', light: 'Свет и климат', gas: 'Газ и галактики', space: 'Пространство', matter: 'Вещество', structure: 'Возникновение структуры', noise: 'Случайность' };

export const PARAMS = {
  G: { group: 'gravity', label: 'Гравитационная постоянная', unit: 'L³/(M·T²)', def: 1, min: 0, max: 100, consumer: 'systems/gravity.js', effect: 'Сила притяжения каждой пары тел. При G = 0 тела летят прямо.', control: 'T13, «G = 0 — прямые»' },
  epsilon: { group: 'gravity', label: 'Смягчение ε', unit: 'L', def: 0, min: 0, max: 10, consumer: 'systems/gravity.js', effect: 'Ослабляет притяжение на расстояниях меньше ε. В эталонах ноль.', control: '«смягчённая энергия соответствует силе»' },
  method: { group: 'gravity', label: 'Расчёт сил', unit: '', def: 'direct', values: { direct: 'все пары, точно', tree: 'дерево Барнса — Хата, приближённо' }, consumer: 'systems/tree.js', effect: 'Дерево быстрее при сотнях тел, но импульс сохраняется лишь приближённо.', control: '«дерево: ошибка на 2000 тел»' },
  theta: { group: 'gravity', label: 'Угол раскрытия θ', unit: '', def: 0.5, min: 0, max: 0.6, needs: ['method', 'tree'], consumer: 'systems/tree.js', effect: 'Чем меньше, тем точнее и медленнее. При 0 дерево считает все пары; выше 0,6 ошибка на плоских дисках превышает 1 %.', control: '«дерево при θ = 0 равно прямой сумме»' },
  contact: { group: 'contact', label: 'При столкновении', unit: '', def: 'merge', values: { merge: 'слить без потери массы', eject: 'слить с выбросом вещества', halt: 'остановить мир' }, consumer: 'systems/contacts.js', effect: 'Неупругое слияние, слияние с облаком выброса либо остановка с указанием места. Чёрные дыры всегда поглощают целиком.', control: 'T18' },
  ejectFraction: { group: 'contact', label: 'Доля выброса', unit: 'доля', def: 0.1, min: 0, max: 0.9, needs: ['contact', 'eject'], consumer: 'systems/contacts.js', effect: 'Какая часть массы пары улетает облаком. Скорость разлёта берётся из тепла удара.', control: '«выброс: масса, импульс, энергия»' },
  horizon: { group: 'contact', label: 'Радиус захвата на единицу массы', unit: 'L/M', def: 0.01, min: 0, max: 10, consumer: 'laws/stellar.js', effect: 'Радиус, внутри которого чёрная дыра поглощает тело. Растёт вместе с её массой.', control: 'T18, «захват один раз»' },
  c: { group: 'light', label: 'Скорость света c', unit: 'L/T', def: 50, min: 1e-6, max: 1e9, consumer: 'observation/signals.js', effect: 'Задерживает сигналы приборов и посылки между областями. На тяготение и захват не влияет.', control: '«сигнал приходит через d/c»' },
  noiseSigma: { group: 'noise', label: 'Случайные импульсы σ', unit: 'L/T^(3/2)', def: 0, min: 0, max: 10, consumer: 'systems/kicks.js', effect: 'Случайные толчки, размах за время Δt равен σ√Δt. Внесённая энергия учитывается отдельно.', control: '«толчки: дисперсия и учёт энергии»' },
  evolution: { group: 'stars', label: 'Эволюция звёзд', unit: '', def: 'off', values: { off: 'выключена', on: 'включена' }, consumer: 'systems/stars.js', effect: 'Звёзды тратят топливо, раздуваются и превращаются в остатки. Радиус звезды тогда вычисляется, а не задаётся.', control: 'T15, T16' },
  tau0: { group: 'stars', label: 'Эпоха τ₀', unit: 'T', def: 1000, min: 1e-3, max: 1e12, needs: ['evolution', 'on'], consumer: 'laws/stellar.js', effect: 'Сколько горит звезда единичной массы. Звезда массы m горит τ₀/m².', control: 'T15' },
  starRadius: { group: 'stars', label: 'Радиус звезды массы 1', unit: 'L', def: 0.01, min: 1e-9, max: 10, needs: ['evolution', 'on'], consumer: 'laws/stellar.js', effect: 'Масштаб радиусов звёзд и остатков. От него зависит, кого поглотит гигант.', control: '«гигант поглощает близкую планету»' },
  collapse: { group: 'stars', label: 'Коллапс массивной звезды', unit: '', def: 'quiet', values: { quiet: 'тихий, без вспышки', bright: 'со сверхновой' }, needs: ['evolution', 'on'], consumer: 'laws/stellar.js', effect: 'Что происходит со звездой от 20 масс: вся масса уходит в чёрную дыру или часть выбрасывается вспышкой.', control: 'T16' },
  climate: { group: 'light', label: 'Климат планет', unit: '', def: 'off', values: { off: 'выключен', on: 'включён' }, consumer: 'systems/climate.js', effect: 'Планеты греются светом всех источников, остывают с запаздыванием и меняют времена года.', control: 'T17' },
  eclipses: { group: 'light', label: 'Затмения', unit: '', def: 'off', values: { off: 'не учитывать', on: 'учитывать' }, needs: ['climate', 'on'], consumer: 'systems/climate.js', effect: 'Тело на пути света закрывает часть диска звезды.', control: '«затмение уменьшает поток»' },
  galaxyDrag: { group: 'gas', label: 'Торможение о газ', unit: '1/T', def: 4, min: 0, max: 1000, consumer: 'systems/galaxies.js', effect: 'Насколько быстро газ двух перекрывшихся галактик гасит их относительную скорость.', control: 'T19' },
  galaxyStrip: { group: 'gas', label: 'Сдувание газа', unit: '1/T', def: 0.3, min: 0, max: 1000, consumer: 'systems/galaxies.js', effect: 'Какая доля газа теряется за единицу времени при полном перекрытии.', control: 'T19' },
  mergeTime: { group: 'gas', label: 'Время слияния', unit: 'T', def: 1, min: 0, max: 1e6, consumer: 'systems/galaxies.js', effect: 'Сколько связанная пара галактик должна перекрываться, чтобы стать одной.', control: 'T19' },
  expansion: { group: 'space', label: 'Закон расширения', unit: '', def: 'static', values: { static: 'масштаб постоянен', power: 'степенной', exponential: 'экспоненциальный', cyclic: 'циклический', inflation: 'инфляция и горячая фаза', lcdm: 'по долям вещества и Λ' }, consumer: 'laws/cosmology.js', effect: 'Как меняется масштаб a: расстояния между областями равны a·|Δx|.', control: 'T20, «законы масштаба»' },
  expP: { group: 'space', label: 'Показатель p', unit: '', def: 0.5, min: 0.01, max: 10, needs: ['expansion', 'power'], consumer: 'laws/cosmology.js', effect: 'a = (t/t₀)^p: 1/2 у горячего мира, 2/3 у холодного вещества, больше 1 — ускорение.', control: '«законы масштаба»' },
  t0: { group: 'space', label: 'Возраст в начале t₀', unit: 'T', def: 1, min: 1e-6, max: 1e6, needs: ['expansion', 'power'], consumer: 'laws/cosmology.js', effect: 'Мир начинается с конечного горячего состояния, а не с нулевого масштаба.', control: '«законы масштаба»' },
  hubble: { group: 'space', label: 'Темп расширения H', unit: '1/T', def: 0.1, min: 0, max: 100, needs: ['expansion', ['exponential', 'lcdm']], consumer: 'laws/cosmology.js', effect: 'Доля, на которую растёт масштаб за единицу времени. Для модели с Λ — темп при a = 1.', control: '«законы масштаба»' },
  cycB: { group: 'space', label: 'Размах цикла B', unit: 'доля', def: 0.5, min: 0.01, max: 0.95, needs: ['expansion', 'cyclic'], consumer: 'laws/cosmology.js', effect: 'Масштаб колеблется от 1 − B до 1 + B.', control: 'T20' },
  cycP: { group: 'space', label: 'Период цикла P', unit: 'T', def: 10, min: 1e-3, max: 1e6, needs: ['expansion', 'cyclic'], consumer: 'laws/cosmology.js', effect: 'Через P расстояния возвращаются. Возраст и память мира не сбрасываются.', control: 'T20' },
  cycPhase: { group: 'space', label: 'Начальная фаза φ', unit: '°', def: 0, min: 0, max: 360, needs: ['expansion', 'cyclic'], consumer: 'laws/cosmology.js', effect: 'С какого места цикла начинается мир.', control: '«законы масштаба»' },
  inflH: { group: 'space', label: 'Темп инфляции Hᵢ', unit: '1/T', def: 5, min: 1e-3, max: 1000, needs: ['expansion', 'inflation'], consumer: 'laws/cosmology.js', effect: 'Темп в быстрой фазе; после выхода темп убывает без скачка.', control: '«инфляция: отношение exp(N), один выход»' },
  inflN: { group: 'space', label: 'Число e-кратных расширений N', unit: '', def: 10, min: 0.1, max: 200, needs: ['expansion', 'inflation'], consumer: 'laws/cosmology.js', effect: 'За инфляцию масштаб вырастает ровно в exp(N) раз.', control: '«инфляция: отношение exp(N), один выход»' },
  omegaM: { group: 'space', label: 'Доля вещества Ωₘ', unit: 'доля', def: 0.3, min: 0, max: 1, needs: ['expansion', 'lcdm'], consumer: 'laws/cosmology.js', effect: 'Доля вещества при a = 1. ΩΛ — остаток до единицы.', control: '«Λ и вещество: экспонента и степень»' },
  omegaR: { group: 'space', label: 'Доля излучения Ωᵣ', unit: 'доля', def: 0, min: 0, max: 1, needs: ['expansion', 'lcdm'], consumer: 'laws/cosmology.js', effect: 'Доля излучения при a = 1; важна при малом масштабе.', control: '«Λ и вещество: экспонента и степень»' },
  source: { group: 'matter', label: 'Рождение вещества', unit: '', def: 'off', values: { off: 'нет, плотность падает', on: 'поддерживает плотность' }, consumer: 'core/cosmos.js', effect: 'Источник добавляет ρ₀ на каждую единицу нового объёма и записывает это во внешний счёт.', control: '«стационарный мир: плотность и источник»' },
  rho0: { group: 'matter', label: 'Начальная плотность ρ₀', unit: 'M/L³', def: 1, min: 0, max: 1e6, consumer: 'core/cosmos.js', effect: 'Плотность вещества в начале; её же поддерживает источник.', control: '«стационарный мир: плотность и источник»' },
  temp0: { group: 'matter', label: 'Температура фона в начале', unit: 'K', def: 10, min: 0, max: 1e12, consumer: 'core/cosmos.js', effect: 'Падает как 1/a; холоднее фона газ не становится.', control: '«горячее начало: ρ ~ a⁻³, T ~ a⁻¹»' },
  structure: { group: 'structure', label: 'Сетка газа', unit: '', def: 'off', values: { off: 'не считать', on: 'считать' }, consumer: 'systems/structure.js', effect: 'Газ на сетке течёт, остывает и сгущается в гало, звёзды и планеты.', control: '«одно сгущение порождает гало»' },
  coolRate: { group: 'structure', label: 'Темп охлаждения', unit: 'L³/(M·T)', def: 1, min: 0, max: 1e6, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Плотный газ остывает быстрее. При нуле сгущения держит давление.', control: '«без охлаждения звёзд нет»' },
  haloDense: { group: 'structure', label: 'Порог сгущения', unit: 'средних плотностей', def: 5, min: 1.01, max: 1e6, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Во сколько раз ячейка должна быть плотнее средней.', control: '«одно сгущение порождает гало»' },
  haloCold: { group: 'structure', label: 'Порог холода для гало', unit: 'K', def: 200, min: 0, max: 1e9, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Газ теплее порога не связывается.', control: '«без охлаждения звёзд нет»' },
  haloTime: { group: 'structure', label: 'Задержка гало', unit: 'T', def: 0.3, min: 0, max: 1e6, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Сколько ячейка должна оставаться плотной и холодной.', control: '«одно сгущение порождает гало»' },
  haloShare: { group: 'structure', label: 'Доля газа в гало', unit: 'доля', def: 0.5, min: 0.01, max: 0.9, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Какая часть газа ячейки и её соседей связывается.', control: '«одно сгущение порождает гало»' },
  cloudTime: { group: 'structure', label: 'Задержка облака', unit: 'T', def: 0.5, min: 1e-3, max: 1e6, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Сколько газ гало собирается в облако перед рождением звёзд.', control: '«лестница: у звезды есть гало, у планет — диск»' },
  cloudMass: { group: 'structure', label: 'Порог массы облака', unit: 'M', def: 0.5, min: 0, max: 1e9, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Меньшее облако звёзд не даёт.', control: '«лестница: у звезды есть гало, у планет — диск»' },
  starPart: { group: 'structure', label: 'Доля облака в звёзды', unit: 'доля', def: 0.3, min: 0.01, max: 0.9, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Десятая часть этого вещества остаётся диском.', control: '«лестница: у звезды есть гало, у планет — диск»' },
  planetTime: { group: 'structure', label: 'Задержка планет', unit: 'T', def: 0.5, min: 0, max: 1e6, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Сколько диск собирается в планеты.', control: '«лестница: у звезды есть гало, у планет — диск»' },
  planetShare: { group: 'structure', label: 'Доля диска в планеты', unit: 'доля', def: 0.3, min: 0, max: 1, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Полная доля — от 2 % тяжёлых элементов, меньше — пропорционально. У первых звёзд их нет, поэтому нет и планет.', control: '«планеты требуют тяжёлых элементов»' },
  starLife: { group: 'structure', label: 'Срок жизни звёзд', unit: 'T', def: 1, min: 1e-3, max: 1e9, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'После этого звёзды гаснут и возвращают часть газа.', control: '«выброс обогащает газ»' },
  starEject: { group: 'structure', label: 'Доля выброса звёзд', unit: 'доля', def: 0.3, min: 0, max: 0.95, needs: ['structure', 'on'], consumer: 'systems/structure.js', effect: 'Выброс несёт тяжёлые элементы следующим поколениям.', control: '«выброс обогащает газ»' },
  gasCooling: { group: 'gas', label: 'Время остывания газа', unit: 'T', def: 5, min: 1e-6, max: 1e12, consumer: 'systems/clouds.js', effect: 'За это время температура облака падает в e раз.', control: '«без остывания звезда не рождается»' },
  gasCold: { group: 'gas', label: 'Порог холода', unit: 'K', def: 100, min: 0, max: 1e9, consumer: 'systems/clouds.js', effect: 'Облако теплее этого порога держится давлением, холоднее — сжимается.', control: '«без остывания звезда не рождается»' },
  gasDense: { group: 'gas', label: 'Порог плотности', unit: 'M/L³', def: 50, min: 1e-12, max: 1e30, consumer: 'systems/clouds.js', effect: 'При такой средней плотности начинается отсчёт до рождения звезды.', control: '«облако рождает звезду»' },
  formTime: { group: 'gas', label: 'Задержка рождения', unit: 'T', def: 0.5, min: 0, max: 1e9, consumer: 'systems/clouds.js', effect: 'Сколько времени облако должно оставаться плотным и холодным.', control: '«облако рождает звезду»' },
  formShare: { group: 'gas', label: 'Доля газа в звезду', unit: 'доля', def: 0.3, min: 0, max: 1, consumer: 'systems/clouds.js', effect: 'Какая часть облака становится звездой; остальное рассеивается.', control: '«облако рождает звезду»' },
};

export const defaultsOf = (profile) => Object.fromEntries(PROFILES[profile].params.map((id) => [id, PROFILES[profile].defaults[id] ?? PARAMS[id].def]));
/** Действует ли параметр при нынешних значениях остальных. */
export const isActive = (def, params) => !def.needs || [def.needs[1]].flat().includes(params[def.needs[0]]);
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
  if (value < def.min || value > def.max) return diag('param.range', path, `«${def.label}»: ${value} вне границ ${def.min}…${def.max}.`, `Введите число от ${def.min} до ${def.max}.`);
  return null;
}

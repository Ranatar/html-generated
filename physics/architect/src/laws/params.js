// Реестр параметров. У каждого — единицы, границы, потребитель и контрольный опыт; без потребителя параметра нет.
export const ENGINE_VERSION = '0.2.0';

const COMMON = ['G', 'epsilon', 'method', 'theta', 'contact', 'ejectFraction', 'horizon', 'c', 'noiseSigma'];
const STELLAR = ['evolution', 'tau0', 'starRadius', 'collapse', 'climate', 'eclipses'];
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
};

/** Группы — только для интерфейса. */
export const GROUPS = { gravity: 'Тяготение', contact: 'Столкновения', stars: 'Звёзды', light: 'Свет и климат', gas: 'Газ и галактики', noise: 'Случайность' };

export const PARAMS = {
  G: { group: 'gravity', label: 'Гравитационная постоянная', unit: 'L³/(M·T²)', def: 1, min: 0, max: 100, consumer: 'systems/gravity.js', effect: 'Сила притяжения каждой пары тел. При G = 0 тела летят прямо.', control: 'T13, «G = 0 — прямые»' },
  epsilon: { group: 'gravity', label: 'Смягчение ε', unit: 'L', def: 0, min: 0, max: 10, consumer: 'systems/gravity.js', effect: 'Ослабляет притяжение на расстояниях меньше ε. В эталонах ноль.', control: '«смягчённая энергия соответствует силе»' },
  method: { group: 'gravity', label: 'Расчёт сил', unit: '', def: 'direct', values: { direct: 'все пары, точно', tree: 'дерево Барнса — Хата, приближённо' }, consumer: 'systems/tree.js', effect: 'Дерево быстрее при сотнях тел, но импульс сохраняется лишь приближённо.', control: '«дерево: ошибка на 2000 тел»' },
  theta: { group: 'gravity', label: 'Угол раскрытия θ', unit: '', def: 0.5, min: 0, max: 0.6, needs: ['method', 'tree'], consumer: 'systems/tree.js', effect: 'Чем меньше, тем точнее и медленнее. При 0 дерево считает все пары; выше 0,6 ошибка на плоских дисках превышает 1 %.', control: '«дерево при θ = 0 равно прямой сумме»' },
  contact: { group: 'contact', label: 'При столкновении', unit: '', def: 'merge', values: { merge: 'слить без потери массы', eject: 'слить с выбросом вещества', halt: 'остановить мир' }, consumer: 'systems/contacts.js', effect: 'Неупругое слияние, слияние с облаком выброса либо остановка с указанием места. Чёрные дыры всегда поглощают целиком.', control: 'T18' },
  ejectFraction: { group: 'contact', label: 'Доля выброса', unit: 'доля', def: 0.1, min: 0, max: 0.9, needs: ['contact', 'eject'], consumer: 'systems/contacts.js', effect: 'Какая часть массы пары улетает облаком. Скорость разлёта берётся из тепла удара.', control: '«выброс: масса, импульс, энергия»' },
  horizon: { group: 'contact', label: 'Радиус захвата на единицу массы', unit: 'L/M', def: 0.01, min: 0, max: 10, consumer: 'laws/stellar.js', effect: 'Радиус, внутри которого чёрная дыра поглощает тело. Растёт вместе с её массой.', control: 'T18, «захват один раз»' },
  c: { group: 'light', label: 'Скорость света c', unit: 'L/T', def: 50, min: 1e-6, max: 1e9, consumer: 'observation/signals.js', effect: 'Задерживает сигналы приборов. На тяготение и захват не влияет.', control: '«сигнал приходит через d/c»' },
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
  gasCooling: { group: 'gas', label: 'Время остывания газа', unit: 'T', def: 5, min: 1e-6, max: 1e12, consumer: 'systems/clouds.js', effect: 'За это время температура облака падает в e раз.', control: '«без остывания звезда не рождается»' },
  gasCold: { group: 'gas', label: 'Порог холода', unit: 'K', def: 100, min: 0, max: 1e9, consumer: 'systems/clouds.js', effect: 'Облако теплее этого порога держится давлением, холоднее — сжимается.', control: '«без остывания звезда не рождается»' },
  gasDense: { group: 'gas', label: 'Порог плотности', unit: 'M/L³', def: 50, min: 1e-12, max: 1e30, consumer: 'systems/clouds.js', effect: 'При такой средней плотности начинается отсчёт до рождения звезды.', control: '«облако рождает звезду»' },
  formTime: { group: 'gas', label: 'Задержка рождения', unit: 'T', def: 0.5, min: 0, max: 1e9, consumer: 'systems/clouds.js', effect: 'Сколько времени облако должно оставаться плотным и холодным.', control: '«облако рождает звезду»' },
  formShare: { group: 'gas', label: 'Доля газа в звезду', unit: 'доля', def: 0.3, min: 0, max: 1, consumer: 'systems/clouds.js', effect: 'Какая часть облака становится звездой; остальное рассеивается.', control: '«облако рождает звезду»' },
};

export const defaultsOf = (profile) => Object.fromEntries(PROFILES[profile].params.map((id) => [id, PROFILES[profile].defaults[id] ?? PARAMS[id].def]));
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

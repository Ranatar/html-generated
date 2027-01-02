// Виды тел и их компоненты: поля с границами, значениями по умолчанию и единицами. Отсюда же берутся формы интерфейса.
import { diag } from './params.js';
import { starState, remnantRadius, inRange, STAR_RANGE } from './stellar.js';

const f = (label, unit, def, min, max, note, extra) => ({ label, unit, def, min, max, note, ...extra });

export const COMPONENTS = {
  star: {
    label: 'Звезда',
    fields: {
      fuel: f('Запас топлива', 'M', null, 0, 1e12, 'Полный запас равен массе звезды.'),
      metal: f('Доля тяжёлых элементов', 'доля', 0.02, 0, 1, 'Наследуется газом выброса и звёздами из него.'),
    },
    state: { phase: ['main', 'giant'], progress: [0, 1], progenitor: [0, 1e12] },
  },
  dwarf: {
    label: 'Белый карлик',
    fields: { age: f('Возраст остывания', 'T', 0, 0, 1e15, 'Чем старше, тем тусклее.') },
    state: {},
  },
  pulsar: {
    label: 'Вращение',
    fields: {
      period: f('Период вращения', 'T', 0.1, 1e-9, 1e9, 'Импульс приходит раз в период.'),
      tilt: f('Наклон оси', '°', 30, 0, 180, 'Угол между осью вращения и осью z.'),
      beam: f('Угол луча к оси', '°', 60, 0, 90, 'Луч описывает конус вокруг оси вращения.'),
      width: f('Полуширина луча', '°', 10, 0.1, 90, 'Импульс видит тот, кто попадает в конус.'),
    },
    state: {},
  },
  quasar: {
    label: 'Активное ядро',
    fields: {
      gas: f('Запас газа', 'M', null, 0, 1e12, 'Часть массы ядра, ещё не упавшая в дыру.'),
      rate: f('Темп падения', '1/T', 0.05, 0, 1e6, 'Расход газа на единицу массы дыры.'),
    },
    state: {},
  },
  climate: {
    label: 'Климат',
    fields: {
      albedo: f('Альбедо', 'доля', 0.3, 0, 1, 'Сколько света планета отражает.'),
      greenhouse: f('Парниковый эффект', 'доля', 0.395, 0, 0.9999, 'Насколько атмосфера удерживает тепло.'),
      transmission: f('Прозрачность атмосферы', 'доля', 1, 0, 1, 'Какая доля света доходит до поверхности.'),
      capacity: f('Теплоёмкость', 'условн.', 1.9e-4, 1e-12, 1e6, 'Чем больше, тем медленнее меняется температура.'),
      internal: f('Внутренний поток', 'условн.', 0, 0, 1e6, 'Тепло недр.'),
      exchange: f('Перенос тепла', 'условн.', 2e-4, 0, 1e6, 'Обмен теплом между полушариями.'),
      tilt: f('Наклон оси', '°', 0, 0, 180, 'Чем больше, тем резче времена года.'),
      node: f('Направление наклона', '°', 0, 0, 360, 'Куда в плоскости xy смотрит северный полюс.'),
      cold: f('Нижняя граница', 'K', 273, 0, 1e6, 'Диапазон, в котором отсчёт стресса остановлен.'),
      hot: f('Верхняя граница', 'K', 323, 0, 1e6, 'Диапазон, в котором отсчёт стресса остановлен.'),
    },
    state: { north: [0, 1e9], south: [0, 1e9], flux: [0, 1e30], stress: [0, 1e15], inside: 'boolean', source: 'id' },
  },
  galaxy: {
    label: 'Состав галактики',
    fields: {
      stars: f('Звёзды', 'M', 1, 0, 1e12, 'Масса звёздного диска.'),
      gas: f('Газ', 'M', 0.3, 0, 1e12, 'Тормозится и сдувается при встрече.'),
      halo: f('Тёмное гало', 'M', 5, 0, 1e12, 'Не светит, но держит далёкие орбиты.'),
      core: f('Ядро', 'M', 0.05, 0, 1e12, 'Чёрная дыра в центре.'),
      starScale: f('Размер диска', 'L', 0.5, 1e-6, 1e9, 'Масштаб распределения звёзд.'),
      gasScale: f('Размер газа', 'L', 0.7, 1e-6, 1e9, 'Масштаб распределения газа.'),
      haloScale: f('Размер гало', 'L', 2, 1e-6, 1e9, 'Масштаб распределения тёмной материи.'),
    },
    state: {},
  },
  halo: {
    label: 'Тёмная материя',
    fields: { scale: f('Размер гало', 'L', 1, 1e-6, 1e9, 'Внутри этого размера сосредоточена примерно треть массы.') },
    state: {},
  },
  cloud: {
    label: 'Газ',
    fields: {
      scale: f('Размер облака', 'L', 1, 1e-9, 1e12, 'Радиус, по которому считается средняя плотность.'),
      temperature: f('Температура', 'K', 50, 0, 1e12, 'Холодное облако сжимается.'),
      speed: f('Скорость разлёта', 'L/T', 0, 0, 1e9, 'Больше нуля у выбросов.'),
      metal: f('Доля тяжёлых элементов', 'доля', 0.02, 0, 1, 'Переходит рождённой звезде.'),
    },
    state: { glow: [0, 1e30], dense: [0, 1e15], settled: 'boolean' },
  },
};

/** Вид тела → его компоненты. needsRange — масса проверяется по области модели. */
export const KIND_INFO = {
  star: { label: 'звезда', title: 'Звезда', parts: ['star'] },
  planet: { label: 'планета', title: 'Планета', parts: ['climate'] },
  moon: { label: 'спутник', title: 'Спутник', parts: ['climate'] },
  whitedwarf: { label: 'белый карлик', title: 'Белый карлик', parts: ['dwarf'] },
  neutronstar: { label: 'нейтронная звезда', title: 'Нейтронная звезда', parts: ['pulsar'] },
  blackhole: { label: 'чёрная дыра', title: 'Чёрная дыра', parts: [] },
  quasar: { label: 'квазар', title: 'Квазар', parts: ['quasar'] },
  galaxy: { label: 'галактика', title: 'Галактика', parts: ['galaxy'], extended: true },
  halo: { label: 'тёмная материя', title: 'Тёмная материя', parts: ['halo'], extended: true },
  cloud: { label: 'газовое облако', title: 'Газовое облако', parts: ['cloud'], extended: true },
  body: { label: 'тело', title: 'Другое тело', parts: [] },
};
export const COMPACT = new Set(['whitedwarf', 'neutronstar', 'blackhole', 'quasar']);
export const PLANETARY = new Set(['planet', 'moon']);

const START = {
  star: b => ({ phase: 'main', progress: 0, progenitor: 0, fuel: b.m }),
  climate: () => ({ north: 255, south: 255, flux: 0, stress: 0, inside: false, source: null }),
  cloud: () => ({ glow: 0, dense: 0, settled: false }),
  quasar: b => ({ gas: b.m / 2 }),
};

/** Копия полей без −0. */
export const plain = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v === 0 ? 0 : v]));

/** Полный набор компонентов тела данного вида: умолчания + переданное + служебное состояние. */
export function buildParts(kind, src, b) {
  const out = {};
  for (const id of KIND_INFO[kind]?.parts ?? []) {
    if (src[id] !== undefined && (!src[id] || typeof src[id] !== 'object' || Array.isArray(src[id]))) {
      out[id] = src[id];
      continue;
    } // негодное отметит проверка
    const given = plain(src[id] ?? {});
    const fields = Object.fromEntries(
      Object.entries(COMPONENTS[id].fields)
        .filter(([, d]) => d.def !== null)
        .map(([k, d]) => [k, d.def])
    );
    out[id] = { ...fields, ...START[id]?.(b), ...given };
    if (id === 'climate' && given.inside === undefined) {
      const c = out[id],
        T = (c.north + c.south) / 2;
      c.inside = T >= c.cold && T <= c.hot;
    }
  }
  return out;
}

/** Производные поля: масса галактики — сумма частей, радиус звезды и дыры — из закона, если он включён. */
export function derive(b, params) {
  let r = b.r,
    m = b.m;
  if (b.galaxy) {
    m = b.galaxy.stars + b.galaxy.gas + b.galaxy.halo + b.galaxy.core;
    r = 0;
  }
  if (b.halo || b.cloud) r = 0;
  if (params.evolution === 'on') {
    if (b.star) r = starState(b.m, b.star, params).R;
    else if (b.dwarf) r = remnantRadius('whitedwarf', b.m, params);
  }
  return r === b.r && m === b.m ? b : { ...b, r, m };
}

export function checkParts(b, params, path) {
  const out = [],
    info = KIND_INFO[b.kind];
  if (!info) return out;
  for (const id of Object.keys(COMPONENTS)) {
    const part = b[id],
      def = COMPONENTS[id];
    if (!info.parts.includes(id)) {
      if (part !== undefined)
        out.push(diag('part.foreign', `${path}.${id}`, `У вида «${info.label}» нет свойства «${def.label}».`));
      continue;
    }
    if (!part || typeof part !== 'object' || Array.isArray(part)) {
      out.push(diag('part.missing', `${path}.${id}`, `Не заданы свойства «${def.label}».`));
      continue;
    }
    for (const k of Object.keys(part))
      if (!Object.hasOwn(def.fields, k) && !Object.hasOwn(def.state, k))
        out.push(diag('part.field', `${path}.${id}.${k}`, `Неизвестное поле «${k}».`));
    for (const [k, d] of Object.entries(def.fields))
      if (!(Number.isFinite(part[k]) && part[k] >= d.min && part[k] <= d.max))
        out.push(diag('part.range', `${path}.${id}.${k}`, `«${d.label}»: нужно число от ${d.min} до ${d.max}.`));
    for (const [k, d] of Object.entries(def.state)) {
      const v = part[k],
        ok =
          d === 'boolean'
            ? typeof v === 'boolean'
            : d === 'id'
              ? v === null || (typeof v === 'string' && v.length <= 120)
              : typeof d[0] === 'string'
                ? d.includes(v)
                : Number.isFinite(v) && v >= d[0] && v <= d[1];
      if (!ok) out.push(diag('part.state', `${path}.${id}.${k}`, `Повреждено состояние «${def.label}».`));
    }
  }
  if (out.length) return out;
  if (b.galaxy) {
    const g = b.galaxy,
      sum = g.stars + g.gas + g.halo + g.core;
    if (Math.abs(b.m - sum) > 1e-9 * sum)
      out.push(diag('galaxy.mass', `${path}.m`, 'Масса галактики — сумма её частей.', `Должно быть ${sum}.`));
  }
  if (b.star && b.star.fuel > b.m * (1 + 1e-12))
    out.push(diag('star.fuel', `${path}.star.fuel`, 'Топлива не может быть больше массы звезды.', `Не больше ${b.m}.`));
  if (b.quasar && b.quasar.gas > b.m * (1 + 1e-12))
    out.push(
      diag('quasar.gas', `${path}.quasar.gas`, 'Газ — часть массы ядра и не может её превышать.', `Не больше ${b.m}.`)
    );
  if (b.climate && b.climate.cold >= b.climate.hot)
    out.push(diag('climate.range', `${path}.climate.cold`, 'Нижняя граница температуры должна быть меньше верхней.'));
  return out;
}
/** Область модели звёзд — отдельная проверка: в ядре она запрещает создание, а слияние может из неё вывести. */
export const starOutside = (b, params) => params.evolution === 'on' && b.kind === 'star' && !inRange(b.m);
export const RANGE_TEXT = `от ${String(STAR_RANGE[0]).replace('.', ',')} до ${STAR_RANGE[1]}`;

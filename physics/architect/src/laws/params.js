// Реестр параметров. У каждого — единицы, границы, потребитель и контрольный опыт; без потребителя параметра нет.
export const ENGINE_VERSION = '0.1.0';

export const PROFILES = {
  'orbital.dimensionless.v1': {
    label: 'Орбитальный', units: { length: 'L', mass: 'M', time: 'T' },
    step: { num: 1, den: 240 }, params: ['G', 'epsilon', 'noiseSigma', 'contact'],
    status: 'расчётная модель',
    note: 'Условные единицы, ньютоново тяготение, без эволюции звёзд и расширения.',
  },
};

export const PARAMS = {
  G: {
    label: 'Гравитационная постоянная', unit: 'L³/(M·T²)', def: 1, min: 0, max: 10, ui: [0, 2, 0.01],
    consumer: 'systems/gravity.js', effect: 'Сила притяжения каждой пары тел. При G = 0 тела летят прямо.', control: 'T13, «G = 0 — прямые»',
  },
  epsilon: {
    label: 'Смягчение ε', unit: 'L', def: 0, min: 0, max: 10, ui: [0, 0.5, 0.005],
    consumer: 'systems/gravity.js', effect: 'Ослабляет притяжение на расстояниях меньше ε. В эталонах ноль.', control: '«смягчённая энергия соответствует силе»',
  },
  noiseSigma: {
    label: 'Случайные импульсы σ', unit: 'L/T^(3/2)', def: 0, min: 0, max: 10, ui: [0, 0.2, 0.001],
    consumer: 'systems/kicks.js', effect: 'Случайные толчки, размах за время Δt равен σ√Δt. Внесённая энергия учитывается отдельно.', control: '«толчки: дисперсия и учёт энергии»',
  },
  contact: {
    label: 'При столкновении', unit: '', def: 'merge', values: { merge: 'слить без потери массы', halt: 'остановить мир' },
    consumer: 'systems/contacts.js', effect: 'Неупругое слияние либо остановка с указанием места.', control: '«быстрый контакт»',
  },
};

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

// Параметры выпуска 0.7 (сквозная сверка с планом): продолжение после инфляции, запас хода зондов.
export const AFTER_INFLATION = ['inflExit', 'inflHeat'],
  PROBES = ['probeRange'];

export const PARAMS_R7 = {
  inflExit: {
    group: 'space',
    label: 'После инфляции',
    unit: '',
    def: 'radiation',
    values: { radiation: 'только излучение: a ~ √t', shares: 'излучение, вещество и Λ' },
    needs: ['expansion', 'inflation'],
    consumer: 'laws/cosmology.js',
    effect: 'Со вторым вариантом горячую фазу сменит новое ускорение.',
    control: '«горячее начало, инфляция и последующее ускорение сочетаются»',
  },
  inflHeat: {
    group: 'space',
    label: 'Нагрев на выходе',
    unit: 'K',
    def: 0,
    min: 0,
    max: 1e12,
    needs: ['expansion', 'inflation'],
    consumer: 'core/cosmos.js',
    effect: 'Температура фона сразу после инфляции. Ноль — тепло не выделяется, и фон остаётся остывшим.',
    control: '«после инфляции наступает горячая фаза»',
  },
  probeRange: {
    group: 'society',
    label: 'Запас хода',
    unit: 'L',
    def: 1e6,
    min: 1e-6,
    max: 1e12,
    needs: ['society', 'on'],
    consumer: 'systems/society.js',
    effect: 'Сколько пролетит зонд или корабль. Не хватит до цели — груз потерян.',
    control: '«недостижимая цель кончается потерей»',
  },
};

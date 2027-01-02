// Умения групп: у каждого — предпосылки, цена, содержание и измеримый эффект (§9.3). Без эффекта умения нет.
export const TECHS = {
  writing: {
    label: 'Письменность',
    needs: [],
    cost: 4,
    upkeep: 0.02,
    effect: 'Архив хранит всё; без неё помнят только последние 5 записей.',
  },
  optics: {
    label: 'Оптика',
    needs: ['writing'],
    cost: 8,
    upkeep: 0.05,
    effect: 'Погрешность измерений в 10 раз меньше; видны вспышки чужих звёзд.',
  },
  power: { label: 'Энергетика', needs: ['writing'], cost: 10, upkeep: 0.05, effect: 'Приход энергии вдвое больше.' },
  radio: {
    label: 'Радиосвязь',
    needs: ['writing', 'power'],
    cost: 12,
    upkeep: 0.1,
    effect: 'Передача и приём записей со скоростью света. Нужна обеим сторонам.',
  },
  physics: {
    label: 'Физика звёзд',
    needs: ['optics'],
    cost: 14,
    upkeep: 0.05,
    proof: 1,
    effect:
      'Оценка срока жизни звезды и скорости летящего от неё вещества. Сначала нужна хотя бы одна проверенная гипотеза.',
  },
  flight: {
    label: 'Полёты',
    needs: ['power', 'physics'],
    cost: 25,
    upkeep: 0.2,
    effect: 'Зонды с архивом, грузом или переселенцами.',
  },
  computing: {
    label: 'Вычисления',
    needs: ['radio', 'physics'],
    cost: 20,
    upkeep: 0.1,
    effect: 'Модель уменьшает погрешность предсказания вдвое.',
  },
};
export const techClosed = list =>
  list.every(k => Object.hasOwn(TECHS, k) && TECHS[k].needs.every(n => list.includes(n)));
export const upkeepOf = g => g.tech.reduce((s, k) => s + TECHS[k].upkeep, 0);

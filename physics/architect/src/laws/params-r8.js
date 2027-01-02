// Параметры выпуска 0.8: приливный обмен галактик, погоня за кораблём, наблюдение коллективов среди групп.
export const TIDE = ['galaxyTide'], CHASE = ['chaseSpeed'], WATCH = ['groupWatch', 'watchAt', 'watchTime', 'watchFlow'];
/** Миры прежних выпусков: значение, при котором они идут по-старому, если обычное это нарушило бы. */
export const BEFORE_8 = { galaxyTide: 0 };
const on = ['groupWatch', 'on'];

export const PARAMS_R8 = {
  galaxyTide: { group: 'gas', label: 'Приливный обмен', unit: '1/T', def: 0.3, min: 0, max: 1000, consumer: 'systems/galaxies.js', effect: 'Какую долю звёзд и газа галактика отдаёт за единицу времени при полном перекрытии намного более тяжёлому соседу. Равному — вдвое меньше.', control: 'При нуле галактики друг другу ничего не отдают' },
  chaseSpeed: { group: 'society', label: 'Скорость перехватчика', unit: 'скоростей корабля', def: 1.5, min: 1, max: 100, needs: ['society', 'on'], consumer: 'systems/society.js', effect: 'Во сколько раз перехватчик быстрее корабля, который он догоняет.', control: '«погоня: быстрый догоняет, медленный опаздывает»' },
  groupWatch: { group: 'society', label: 'Распознавание коллективов', unit: '', def: 'off', values: { off: 'выключено', on: 'включено' }, needs: ['society', 'on'], consumer: 'paradigms/collective.js', effect: 'Называть ли коллективом группы, которые устойчиво обмениваются сведениями. На сами группы не действует.', control: '«распознавание групп ничего не меняет в мире»' },
  watchAt: { group: 'society', label: 'Порог распознавания', unit: '1/T', def: 0.2, min: 0, max: 1000, needs: on, consumer: 'paradigms/collective.js', effect: 'При каком потоке сообщений связь считается удержанной.', control: 'T31 watchAt' },
  watchTime: { group: 'society', label: 'Выдержка распознавания', unit: 'T', def: 2, min: 0, max: 1e6, needs: on, consumer: 'paradigms/collective.js', effect: 'Сколько обмен должен держаться выше порога.', control: 'T31 watchTime' },
  watchFlow: { group: 'society', label: 'Память об обмене', unit: 'T', def: 10, min: 0.1, max: 1e6, needs: on, consumer: 'paradigms/collective.js', effect: 'За какое время усредняется поток сообщений.', control: 'T31 watchFlow' },
};

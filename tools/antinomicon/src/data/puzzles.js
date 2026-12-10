// Загадки. Ответ проверяется вычислением, а не сравнением с заготовкой.
export const PUZZLES = [
  // «Найдите контрмодель»: расставьте значения так, чтобы посылки были обозначены, а вывод — нет.
  { id: 'c1', kind: 'counter', logic: 'LP', prem: ['p', '~p'], concl: 'q', hint: 'Пресыщение не обязано распространяться.' },
  { id: 'c2', kind: 'counter', logic: 'LP', prem: ['p', 'p -> q'], concl: 'q', hint: 'Материальная импликация обозначена, если обозначено ¬p.' },
  { id: 'c3', kind: 'counter', logic: 'K3', prem: [], concl: 'p | ~p', hint: 'Ни истинно, ни ложно.' },
  { id: 'c4', kind: 'counter', logic: 'FDE', prem: ['p & ~p'], concl: 'q | ~q', hint: 'В FDE есть и пресыщение, и лакуна.' },
  { id: 'c5', kind: 'counter', logic: 'LP', prem: ['p | q', '~p'], concl: 'q', hint: 'Дизъюнктивный силлогизм.' },
  { id: 'c6', kind: 'counter', logic: 'FDEe', prem: ['p'], concl: 'p | q', hint: 'Пустота заразна.' },
  { id: 'c7', kind: 'counter', logic: 'RM3', prem: ['q'], concl: 'p => q', hint: 'Своя импликация RM3 ложна, когда антецедент «выше» консеквента.' },
  { id: 'c8', kind: 'counter', logic: 'LP', prem: ['p -> q', 'q -> r'], concl: 'p -> r', hint: 'Транзитивность материальной импликации ломается на среднем звене.' },
  // «Какая это логика?»: по профилю правил узнать логику
  { id: 'w1', kind: 'which', options: ['CL', 'K3', 'LP', 'FDE'], answer: 'K3', rules: ['explosion', 'lem', 'mp', 'ds'] },
  { id: 'w2', kind: 'which', options: ['LP', 'RM3', 'FDE', 'LFI1'], answer: 'FDE', rules: ['explosion', 'lem', 'vq', 'dm1'] },
  { id: 'w3', kind: 'which', options: ['LP', 'RM3', 'L3', 'K3'], answer: 'RM3', rules: ['explosion', 'omp', 'mp', 'lem'] },
  { id: 'w4', kind: 'which', options: ['FDE', 'FDEe', 'LP', 'D2'], answer: 'FDEe', rules: ['add', 'simp', 'explosion', 'lem'] },
  { id: 'w5', kind: 'which', options: ['LP', 'D2', 'C1', 'LPm'], answer: 'D2', rules: ['adj', 'explosion', 'explosion1', 'mp'] },
  { id: 'w6', kind: 'which', options: ['LP', 'LFI1', 'K3', 'CL'], answer: 'LFI1', rules: ['explosion', 'cexp', 'omp', 'lem'] },
  // «Обезвредьте взрыв»: скройте как можно меньше утверждений, чтобы q перестало следовать в классике
  { id: 'd1', kind: 'defuse', logic: 'CL', prem: ['p', '~p', 'p -> r', 's'], concl: 'q', note: 'Одного утверждения хватит.' },
  { id: 'd2', kind: 'defuse', logic: 'CL', prem: ['a', 'a -> b', '~b', 'c', 'c -> ~a'], concl: 'q', note: 'Противоречие собирается двумя путями.' },
  { id: 'd3', kind: 'defuse', logic: 'CL', prem: ['h1', 'h1 -> h2', 'h2 -> h3', '~h3'], concl: 'q', note: 'Сорит: где резать цепочку?' },
  // «Докажите»: добавьте одну посылку, чтобы вывод стал следовать (и без старых посылок — не следовал)
  { id: 'p1', kind: 'prove', logic: 'RM3', prem: ['p'], concl: 'q', note: 'Материальная импликация не поможет: modus ponens для неё в RM3 не работает.', ref: 'p => q' },
  { id: 'p2', kind: 'prove', logic: 'C1', prem: ['p', '~p | q'], concl: 'q', note: 'Дизъюнктивный силлогизм в C1 не работает, пока p может быть противоречиво.', ref: '@p' },
  { id: 'p3', kind: 'prove', logic: 'LFI1', prem: ['p', '~p | q'], concl: 'q', note: 'В LFI1 есть средство сказать, что p непротиворечиво.', ref: '@p' },
  { id: 'p4', kind: 'prove', logic: 'LFI1', prem: ['p', '~p'], concl: 'q', note: 'Верните взрыв: противоречие о p должно снова давать всё.', ref: '@p' },
];

// Примеры форматов R6: закон, прибор и досье с двумя формализациями одного тезиса.
import { editDossier, equivalence, makeDossier, runExperiment } from '../src/io/thesis.js';
import { pairConfig } from '../src/scenarios/catalog.js';

const head = { format: 'architect.extension', schemaVersion: '1.0' };
export const exampleLaw = {
  ...head,
  class: 'law',
  id: 'drag.quadratic',
  version: 1,
  title: 'Сопротивление среды',
  note: 'Торможение пропорционально квадрату скорости: a = −k·|v|·v.',
  params: { k: { value: 0.02, unit: '1/L', label: 'Коэффициент сопротивления' } },
  writes: [{ to: 'acceleration', value: ['mul', ['neg', '$k'], ['len', 'v'], 'v'] }],
};
export const exampleGauge = {
  ...head,
  class: 'instrument',
  id: 'kinetic.total',
  version: 1,
  title: 'Кинетическая энергия',
  note: 'Сумма m·v²/2 по всем телам.',
  value: ['mul', 0.5, 'm', ['dot', 'v', 'v']],
  over: 'total',
  every: 0.25,
  error: 0.01,
  delay: 0.1,
};
/** Один тезис, два правила; оба опыта и сравнение сыграны. */
export function exampleDossier() {
  let d = makeDossier(
    { system: 'philosynth', concept: 'PS-0000-DEMO', title: 'Учебная концепция', revision: '1.0.0.0' },
    [
      {
        id: 'О-1',
        text: 'Устойчивость системы — свойство отношения, а не вещей.',
        kind: 'Онтологический',
        interpretation: 'Одна и та же пара тел устойчива или неустойчива в зависимости от их взаимного движения.',
        limits: ['Речь о двух телах и ньютоновом тяготении.'],
        comments: ['Что значит «свойство отношения» вне движения тел, правилами не выражено.'],
      },
    ]
  );
  const go = (k, q) => {
      const r = editDossier(d, k, q);
      if (r.ds) throw new Error(r.ds[0].message);
      d = r.dossier;
    },
    expected = { metric: 'e', op: '<=', value: 0.02, at: 4, text: 'Орбита останется почти круговой.' };
  go('rule.add', { id: 'circle', title: 'Пара с круговой скоростью', config: pairConfig() });
  go('rule.add', {
    id: 'fast',
    title: 'Та же пара, скорость больше на пятую часть',
    config: pairConfig({ speedFactor: 1.2 }),
  });
  go('form.add', {
    thesis: 'О-1',
    rule: 'circle',
    title: 'Отношение подобрано',
    interpretation: 'Устойчивость = малая вытянутость орбиты.',
    assumptions: ['Других тел нет'],
    expected,
  });
  go('form.add', {
    thesis: 'О-1',
    rule: 'fast',
    title: 'Отношение нарушено',
    interpretation: 'Те же вещи, другое отношение.',
    assumptions: ['Других тел нет'],
    limits: ['Вытянутая орбита тоже не распадается: «устойчивость» здесь понята узко.'],
    expected,
  });
  for (const f of ['f1', 'f2']) d = runExperiment(d, 'О-1', f).dossier;
  return equivalence(d, { thesis: 'О-1', a: 'f1', b: 'f2', metric: 'distance', tolerance: 0.01, until: 4 }).dossier;
}

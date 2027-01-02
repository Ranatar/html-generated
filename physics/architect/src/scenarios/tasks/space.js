// Задание «Вселенная без звёзд» (§11.4): подобрать расширение и охлаждение так, чтобы к сроку ничего не сгустилось.
import { diag } from '../../laws/params.js';
import { timeOf } from '../../core/world.js';
import { contrast } from '../../systems/structure.js';

const say = x => String(Number(x.toPrecision(3))).replace('.', ',');
/** args: {epoch} — до какого времени держаться, {spread} — с каким перепадом плотности мир обязан начаться */
export const starless = {
  label: 'Вселенная без звёзд',
  goal: 'К назначенной эпохе газ не должен связаться ни в одно гало. Начальные неоднородности убирать нельзя.',
  hints: [
    'Сравните, как быстро растёт наибольшая плотность, с темпом расширения H.',
    'Сгущение растёт за время порядка 1/√(Gρ). Если мир успевает расшириться раньше, плотность падает быстрее, чем газ стекается.',
    'Попробуйте экспоненциальное расширение с H больше √(4πGρ₀) ≈ 1,1 или охлаждение, которое не доводит газ до порога холода.',
  ],
  check(w, { epoch }) {
    const g = w.cosmos?.grid;
    if (!g || w.params.structure !== 'on')
      return [diag('task.grid', 'cosmos.grid', 'Заданию нужна включённая сетка газа.', 'Включите её в законах мира.')];
    if (!(Number.isFinite(epoch) && epoch > 0))
      return [diag('task.epoch', 'payload.args.epoch', 'Эпоха — положительное число.')];
    if (!(w.params.G > 0))
      return [diag('task.gravity', 'params.G', 'Без тяготения сгущений нет по определению.', 'Верните G больше нуля.')];
    return contrast(g) < 1.05
      ? [
          diag(
            'task.even',
            'cosmos.grid',
            'Поле однородно: задача решена заранее.',
            'Нужны неоднородности не меньше 5 %.'
          ),
        ]
      : [];
  },
  begin: (w, { epoch }) => ({
    until: timeOf(w) + epoch,
    from: timeOf(w),
    top: contrast(w.cosmos.grid),
    had: w.cosmos.grid.halos.length,
  }),
  advance(w, t, events) {
    const g = w.cosmos?.grid,
      p = t.progress;
    if (!g) return { status: 'failed', reason: 'Сетка газа исчезла.' };
    const top = Math.max(p.top, contrast(g)),
      first = events.find(e => e.kind === 'structure.halo');
    if (first)
      return {
        progress: { ...p, top },
        status: 'failed',
        reason: `Гало возникло при t = ${say(first.time)}: плотность в ${say(first.facts.density)} раза выше средней, ${say(first.facts.temperature)} K.`,
      };
    if (timeOf(w) >= p.until - 1e-9)
      return {
        progress: { ...p, top },
        status: 'done',
        reason: `До t = ${say(p.until)} гало не возникло; плотность поднималась не выше ${say(top)} средней.`,
      };
    return { progress: { ...p, top } };
  },
  involves: () => true,
  fraction: t => (t.status === 'done' ? 1 : 0),
  status: t => `Ждём до t = ${say(t.progress.until)}. Наибольшая плотность пока ${say(t.progress.top)} средней.`,
  valid: p => ['until', 'from', 'top', 'had'].every(k => Number.isFinite(p[k])),
};

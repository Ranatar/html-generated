// Задания R2: сверхновая и исход встречи галактик. Засчитывают физические события, а не картинку.
import { diag } from '../../laws/params.js';
import { bodyOf } from '../../core/world.js';
import { outlook } from '../../laws/stellar.js';

const pct = x => (100 * x).toFixed(1).replace('.', ',') + ' %';
const say = x => String(Number(x.toPrecision(3))).replace('.', ',');

/** args: {star, deadline?} */
export const supernova = {
  label: 'Сверхновая',
  goal: 'Выбранная звезда завершает жизнь вспышкой, оставляя остаток и облако выброса. Белый карлик и тихий коллапс не засчитываются.',
  hints: [
    'Исход решает масса звезды перед расширением. Посмотрите строку «Чем закончит» у выбранной звезды.',
    'До 8 масс звезда станет белым карликом, от 8 до 20 — взорвётся, от 20 — рухнет в дыру (со вспышкой, только если так задан закон).',
    'Возьмите массу 10: срок в сто раз короче, чем у звезды массы 1, а исход — сверхновая.',
  ],
  check(w, { star }) {
    const b = bodyOf(w, star);
    if (!b || b.kind !== 'star') return [diag('task.star', 'payload.args.star', 'Выберите звезду.')];
    if (w.params.evolution !== 'on')
      return [diag('task.evolution', 'params.evolution', 'Эволюция звёзд выключена.', 'Включите её в законах мира.')];
    return [];
  },
  begin(w, { star }) {
    const o = outlook(bodyOf(w, star), w.params);
    return { total: o.total, left: o.total, now: star };
  },
  follows: true, // звезда, проглотившая тело, остаётся той же звездой: задание идёт за её линией
  advance(w, t, events) {
    let now = t.progress.now;
    for (const m of events.filter(x => x.kind === 'body.merged'))
      if (m.participants.includes(now)) {
        const [me, other] = m.facts.parents[0].id === now ? m.facts.parents : [...m.facts.parents].reverse();
        if (m.facts.kind !== 'star' || me.m < other.m)
          return { status: 'failed', reason: 'Звезда погибла в столкновении, не успев взорваться.' };
        now = m.facts.result;
      }
    const e = events.find(
      x => x.participants[0] === now && ['star.supernova', 'star.collapsed', 'star.whitedwarf'].includes(x.kind)
    );
    if (e?.kind === 'star.supernova')
      return {
        progress: { ...t.progress, left: 0 },
        status: 'done',
        reason: `Вспышка: выброшено ${say(e.facts.ejected)}, остаток ${say(e.facts.remnantMass)}.`,
      };
    if (e)
      return {
        progress: { ...t.progress, left: 0 },
        status: 'failed',
        reason:
          e.kind === 'star.collapsed'
            ? 'Звезда рухнула в чёрную дыру без вспышки.'
            : 'Звезда стала белым карликом: для взрыва ей не хватило массы.',
      };
    const b = bodyOf(w, now);
    if (!b) return { status: 'failed', reason: 'Звезда исчезла, не успев взорваться.' };
    return { progress: { ...t.progress, now, left: outlook(b, w.params)?.total ?? 0 } };
  },
  involves: (t, ids) => ids.has(t.progress.now),
  fraction: t => (t.progress.total > 0 ? Math.min(1, Math.max(0, 1 - t.progress.left / t.progress.total)) : 0),
  status: t => `До конца жизни звезды ${say(t.progress.left)}.`,
  valid: p => Number.isFinite(p.total) && Number.isFinite(p.left) && typeof p.now === 'string',
};

/** args: {a, b}. Оба исхода — ответ: задача в том, чтобы предсказать и измерить. */
export const encounter = {
  label: 'Исход встречи галактик',
  goal: 'Довести встречу до конца и узнать, слились галактики или разошлись и сколько газа потеряно.',
  hints: [
    'Исход зависит от энергии пары и от того, сколько её заберёт газ.',
    'Сближение центров ещё не слияние: нужно, чтобы пара стала связанной и перекрывалась дольше заданного времени.',
    'Уменьшите скорость сближения или прицельное расстояние, либо увеличьте долю газа: пролёт сменится слиянием.',
  ],
  check(w, { a, b }) {
    const p = bodyOf(w, a),
      q = bodyOf(w, b);
    return p?.galaxy && q?.galaxy && p !== q
      ? []
      : [diag('task.galaxies', 'payload.args', 'Выберите две разные галактики.')];
  },
  begin: (w, { a, b }) => ({ gas: bodyOf(w, a).galaxy.gas + bodyOf(w, b).galaxy.gas, met: false }),
  advance(w, t, events) {
    const e = events.find(
      x =>
        (x.kind === 'galaxy.merged' || x.kind === 'galaxy.flyby') &&
        x.participants.includes(t.args.a) &&
        x.participants.includes(t.args.b)
    );
    if (e)
      return {
        status: 'done',
        reason: `${e.kind === 'galaxy.merged' ? 'Слияние' : 'Пролёт'}. Потеряно газа: ${pct(e.facts.gasBefore > 0 ? e.facts.gasLost / e.facts.gasBefore : 0)}, наименьшее расстояние ${say(e.facts.closest)}.`,
      };
    if (!bodyOf(w, t.args.a) || !bodyOf(w, t.args.b)) return { status: 'failed', reason: 'Одна из галактик исчезла.' };
    return {
      progress: {
        ...t.progress,
        met:
          t.progress.met ||
          w.encounters.some(x => (x.a === t.args.a && x.b === t.args.b) || (x.a === t.args.b && x.b === t.args.a)),
      },
    };
  },
  involves: (t, ids) => ids.has(t.args.a) || ids.has(t.args.b),
  fraction: t => (t.progress.met ? 0.5 : 0),
  status: t => (t.progress.met ? 'Галактики перекрываются.' : 'Галактики ещё не встретились.'),
  valid: p => Number.isFinite(p.gas) && typeof p.met === 'boolean',
};

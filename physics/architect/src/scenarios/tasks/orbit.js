// Задания на орбиты: круговая пара (§11.3) и долговременная связанность.
import { diag } from '../../laws/params.js';
import { bodyOf, stepLength } from '../../core/world.js';
import { elements } from '../../systems/orbit.js';
import { cross, dot, norm, isVec3 } from '../../core/vec.js';

const TAU = 2 * Math.PI;
export const ORBIT = { turns: 2, maxE: 0.02, maxSpread: 0.05, maxAngle: Math.PI / 4 };
const pairOf = (w, { primary, secondary }) => [bodyOf(w, primary), bodyOf(w, secondary)];
const badPair = (a, b) =>
  !a || !b || a === b
    ? [diag('task.pair', 'payload.args', 'Выберите два разных тела.')]
    : a.m + b.m <= 0
      ? [diag('task.mass', 'payload.args', 'Хотя бы у одного тела должна быть масса.')]
      : null;
/** Угол между последовательными положениями в начальной плоскости; null — такт слишком длинный для счёта углов. */
function turned(p, el, h) {
  const turn = Math.atan2(dot(p.normal, cross(p.r, el.r)), dot(p.r, el.r));
  // сам угол мог «завернуться» через полный оборот, поэтому проверяется и угловая скорость
  return Math.abs(turn) > ORBIT.maxAngle || (norm(el.j) / (el.distance * el.distance)) * h > ORBIT.maxAngle
    ? null
    : turn;
}
const COARSE = 'За один такт тело проходит слишком большой угол; уменьшите шаг.';
const numbers = (p, keys) => keys.every(k => Number.isFinite(p[k]));

const fresh = (r, normal, note) => ({
  r,
  normal,
  angle: 0,
  rMin: norm(r),
  rMax: norm(r),
  rSum: 0,
  samples: 0,
  e: null,
  note,
});

export const circular = {
  label: 'Стабильная круговая орбита',
  goal: 'Два полных оборота в одну сторону при эксцентриситете не больше 0,02 и разбросе расстояния не больше 5 %.',
  hints: [
    'Смотрите на эксцентриситет e в панели пары: у круга он равен нулю.',
    'Круговая скорость зависит от расстояния и общей массы: v = √(G(M + m)/r). Сравните её с текущей — строка «Скорость / круговая».',
    'Введите множитель 1 в поле «Скорость ×» и нажмите «Здесь»: отношение станет точно единицей.',
  ],
  check(w, args) {
    const [a, b] = pairOf(w, args),
      bad = badPair(a, b);
    if (bad) return bad;
    if (w.params.epsilon > 0)
      return [diag('task.softening', 'params.epsilon', 'Критерий выведен для ε = 0.', 'Уберите смягчение.')];
    if (w.entities.some(o => o !== a && o !== b && o.m > 0))
      return [
        diag(
          'task.twoBody',
          'entities',
          'Задание рассчитано на два тела; третье массивное тело возмущает орбиту.',
          'Уберите лишние тела или выберите задание «Устойчивая пара».'
        ),
      ];
    return [];
  },
  begin(w, args) {
    const el = elements(...pairOf(w, args), w.params.G);
    return fresh(el.r, el.normal, null);
  },
  advance(w, t) {
    const [a, b] = pairOf(w, t.args);
    if (!a || !b) return { status: 'failed', reason: 'Одно из тел пары исчезло.' };
    const el = elements(a, b, w.params.G),
      p = t.progress;
    const restart = note => ({ progress: { ...fresh(el.r, el.normal, note), e: Number.isFinite(el.e) ? el.e : null } });
    if (!el.bound) return restart('Орбита не замкнута: энергия не отрицательна.');
    if (!(norm(el.j) > 0)) return restart('Движение по прямой: момента импульса нет.');
    if (el.e > ORBIT.maxE) return restart('Орбита вытянута: эксцентриситет больше 0,02.');
    const turn = turned(p, el, stepLength(w));
    if (turn === null) return { status: 'failed', reason: COARSE };
    if (turn * p.angle < 0) return restart('Направление обращения сменилось.');
    const d = el.distance;
    const q = {
      ...p,
      r: el.r,
      angle: p.angle + turn,
      rMin: Math.min(p.rMin, d),
      rMax: Math.max(p.rMax, d),
      rSum: p.rSum + d,
      samples: p.samples + 1,
      e: el.e,
      note: null,
    };
    if ((q.rMax - q.rMin) / (q.rSum / q.samples) > ORBIT.maxSpread)
      return restart('Расстояние меняется больше чем на 5 %.');
    if (Math.abs(q.angle) >= ORBIT.turns * TAU) return { progress: q, status: 'done', reason: 'Два оборота пройдены.' };
    return { progress: q };
  },
  involves: (t, ids) => ids.has(t.args.primary) || ids.has(t.args.secondary),
  fraction: t => Math.min(1, Math.abs(t.progress.angle) / (ORBIT.turns * TAU)),
  status: t =>
    `${Math.abs(t.progress.angle / TAU)
      .toFixed(2)
      .replace('.', ',')} из ${ORBIT.turns} оборотов. ${t.progress.note ?? ''}`,
  valid: p => isVec3(p.r) && isVec3(p.normal) && numbers(p, ['angle', 'rMin', 'rMax', 'rSum', 'samples']),
};

/** args: {primary, secondary, planet?, turns?} */
export const bound = {
  label: 'Устойчивая пара',
  goal: 'Пара остаётся связанной заданное число оборотов. Если выбрана планета, она тоже должна уцелеть; записывается диапазон её потока.',
  hints: [
    'Следите за энергией пары: пока она отрицательна, тела связаны.',
    'Планета рядом с одной из звёзд устойчивее, если её орбита в несколько раз меньше расстояния между звёздами; вокруг обеих — если в несколько раз больше.',
    'Поставьте планету на расстояние втрое больше разделения звёзд, движение — по кругу вокруг центра пары.',
  ],
  check(w, args) {
    const bad = badPair(...pairOf(w, args));
    if (bad) return bad;
    if (args.planet && (!bodyOf(w, args.planet) || args.planet === args.primary || args.planet === args.secondary))
      return [diag('task.planet', 'payload.args.planet', 'Планета должна быть третьим телом.')];
    if (args.turns !== undefined && !(Number.isFinite(args.turns) && args.turns > 0))
      return [diag('task.turns', 'payload.args.turns', 'Число оборотов должно быть больше нуля.')];
    return [];
  },
  begin(w, args) {
    const el = elements(...pairOf(w, args), w.params.G);
    return { r: el.r, normal: el.normal, angle: 0, fluxMin: null, fluxMax: null, far: null };
  },
  advance(w, t) {
    const [a, b] = pairOf(w, t.args),
      planet = t.args.planet && bodyOf(w, t.args.planet);
    if (!a || !b) return { status: 'failed', reason: 'Одно из тел пары исчезло.' };
    if (t.args.planet && !planet) return { status: 'failed', reason: 'Планета погибла.' };
    const el = elements(a, b, w.params.G),
      p = t.progress;
    if (!el.bound) return { status: 'failed', reason: 'Пара распалась: энергия стала положительной.' };
    const turn = turned(p, el, stepLength(w));
    if (turn === null) return { status: 'failed', reason: COARSE };
    const q = { ...p, r: el.r, angle: p.angle + turn };
    if (planet) {
      const M = a.m + b.m,
        c = [0, 1, 2].map(i => (a.x[i] * a.m + b.x[i] * b.m) / M),
        v = [0, 1, 2].map(i => (a.v[i] * a.m + b.v[i] * b.m) / M);
      const d = norm(planet.x.map((k, i) => k - c[i])),
        u = norm(planet.v.map((k, i) => k - v[i])),
        F = planet.climate?.flux;
      if (d > 5 * el.distance && (u * u) / 2 - (w.params.G * (M + planet.m)) / d > 0)
        return { progress: q, status: 'failed', reason: 'Планета выброшена из системы.' };
      q.far = Math.max(p.far ?? 0, d);
      if (F > 0) {
        q.fluxMin = Math.min(p.fluxMin ?? F, F);
        q.fluxMax = Math.max(p.fluxMax ?? F, F);
      }
    }
    const need = t.args.turns ?? 10;
    if (Math.abs(q.angle) < need * TAU) return { progress: q };
    const range = q.fluxMin
      ? ` Поток на планете менялся в ${(q.fluxMax / q.fluxMin).toPrecision(3).replace('.', ',')} раза.`
      : '';
    return { progress: q, status: 'done', reason: `Пара прошла оборотов: ${need}.${range}` };
  },
  involves: (t, ids) => ids.has(t.args.primary) || ids.has(t.args.secondary) || ids.has(t.args.planet),
  fraction: t => Math.min(1, Math.abs(t.progress.angle) / ((t.args.turns ?? 10) * TAU)),
  status: t =>
    `${Math.abs(t.progress.angle / TAU)
      .toFixed(1)
      .replace('.', ',')} из ${t.args.turns ?? 10} оборотов.`,
  valid: p => isVec3(p.r) && isVec3(p.normal) && numbers(p, ['angle']),
};

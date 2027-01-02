// Статистика серий (§12.3): доли с интервалом Уилсона, квантили, выживание до срока и парные разности по общим зёрнам.
import { uniform2 } from '../core/philox.js';

/** 95-процентный интервал Уилсона для доли k из n: честен и при нуле, и при малых n. */
export function wilson(k, n, z = 1.959964) {
  if (!n) return [0, 1];
  const p = k / n,
    q = (z * z) / n,
    c = (p + q / 2) / (1 + q),
    d = (z * Math.sqrt((p * (1 - p)) / n + q / (4 * n))) / (1 + q);
  return [Math.max(0, c - d), Math.min(1, c + d)];
}
const sorted = a => [...a].sort((x, y) => x - y),
  mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
/** Квантиль с линейной интерполяцией между порядковыми значениями. */
export function quantile(list, q) {
  if (!list.length) return null;
  const a = sorted(list),
    i = q * (a.length - 1),
    k = Math.floor(i);
  return a[k] + (i - k) * ((a[k + 1] ?? a[k]) - a[k]);
}

/**
 * Кривая выживания (Каплан — Мейер): доля миров, где события к моменту t ещё не было. Не дождавшиеся до срока опыты
 * не выбрасываются, а считаются «ещё без события» всё время наблюдения.
 * @param list [{t: время события или null, end: сколько наблюдали}] @returns [[t, доля]]
 */
export function survival(list) {
  const out = [[0, 1]];
  let s = 1;
  for (const t of sorted(new Set(list.filter(x => x.t !== null).map(x => x.t)))) {
    const risk = list.filter(x => (x.t ?? x.end) >= t).length,
      hit = list.filter(x => x.t === t).length;
    s *= 1 - hit / risk;
    out.push([t, s]);
  }
  return out;
}
/** Время, к которому событие случилось у доли q миров; null — не дожили до этой доли за срок. */
export const timeTo = (curve, q) => curve.find(([, s]) => 1 - s >= q - 1e-12)?.[0] ?? null;

const same = (r, values) => (r.values ?? [r.value]).every((v, i) => v === (values[i] ?? null));
/** Квантиль времени по всем n опытам, включая не дождавшихся: они стоят в конце. null — эта доля за срок не наступила. Правило то же, что у медианы. */
function late(times, n, q) {
  if (!n) return null;
  const i = q * (n - 1),
    k = Math.floor(i),
    a = times[k],
    b = i > k ? times[k + 1] : a;
  return a === undefined || b === undefined ? null : a + (i - k) * (b - a);
}
/** Итог по каждому сочетанию значений. Сорвавшиеся и остановленные опыты в долю не входят и показаны отдельно. */
export function summarize(plan, rows) {
  return (plan.cells ?? plan.values.map(v => [v])).map(cell => {
    const values = cell.length ? cell : [null],
      own = rows.filter(r => r && same(r, values)),
      good = own.filter(r => !['error', 'stopped'].includes(r.outcome)),
      hits = good.filter(r => r.outcome === 'event'),
      times = sorted(hits.map(r => r.t)),
      ends = good.map(r => r.metric).filter(x => x !== null),
      n = good.length;
    // половина опытов может не дождаться исхода: тогда медиана — «позже срока», а не среднее из удачных
    const middle =
        times.length * 2 > n
          ? n % 2
            ? times[(n - 1) / 2]
            : times[n / 2] === undefined
              ? null
              : (times[n / 2 - 1] + times[n / 2]) / 2
          : null,
      curve = survival(good.map(r => ({ t: r.t, end: plan.horizon })));
    return {
      value: values[0],
      values,
      runs: own.length,
      n,
      hits: hits.length,
      errors: own.filter(r => r.outcome === 'error').length,
      stopped: own.filter(r => r.outcome === 'stopped').length,
      share: n ? hits.length / n : null,
      interval: wilson(hits.length, n),
      median: middle,
      quartiles: [late(times, n, 0.25), late(times, n, 0.75)],
      curve,
      late: n > 0 && middle === null,
      mean: mean(ends),
      spread: ends.length ? [quantile(ends, 0.25), quantile(ends, 0.5), quantile(ends, 0.75)] : null,
      text: !n ? 'нет данных' : hits.length ? null : `не наблюдалось до ${plan.horizon}`,
    };
  });
}

/** Доверительный интервал среднего повторной выборкой: зерно задано, поэтому ответ один и тот же. */
export function bootstrap(list, seed = 'bootstrap', rounds = 2000) {
  if (list.length < 2) return null;
  const out = [];
  for (let k = 0; k < rounds; k++) {
    let s = 0;
    for (let i = 0; i < list.length; i++)
      s +=
        list[
          Math.floor(
            uniform2({ seed, system: 'stats', lineage: 'bootstrap', kind: 'pick', tick: k, sample: i })[0] * list.length
          )
        ];
    out.push(s / list.length);
  }
  return [quantile(out, 0.025), quantile(out, 0.975)];
}
/**
 * Парные разности двух сочетаний при общих зёрнах: по каждому зерну — одна разность.
 * what: 'metric' — величина в конце, 'event' — случилось ли (1 или 0), 'time' — время, где событие было в обоих.
 */
export function paired(plan, rows, a, b, what = 'event') {
  if (!['event', 'time', 'metric'].includes(what) || (what === 'metric' && !plan.metric))
    return { ok: false, why: 'Такая величина в серии не записана.' };
  if (plan.noise !== 'common') return { ok: false, why: 'У сочетаний разные зёрна: сравнивать опыты попарно нельзя.' };
  const of = cell =>
      new Map(rows.filter(r => r && same(r, cell) && !['error', 'stopped'].includes(r.outcome)).map(r => [r.seed, r])),
    A = of(a),
    B = of(b),
    list = [],
    lost = [];
  for (const [seed, x] of A) {
    const y = B.get(seed),
      v = r => (what === 'event' ? Number(r.outcome === 'event') : what === 'time' ? r.t : r.metric);
    if (!y || v(x) === null || v(y) === null) {
      lost.push(seed);
      continue;
    }
    list.push({ seed, a: v(x), b: v(y), d: v(y) - v(x) });
  }
  const ds = list.map(x => x.d),
    bins = histogram(ds);
  return {
    ok: true,
    n: list.length,
    lost: lost.length,
    list,
    mean: mean(ds),
    interval: bootstrap(ds, `${plan.event}:${what}`),
    quartiles: [quantile(ds, 0.25), quantile(ds, 0.5), quantile(ds, 0.75)],
    up: ds.filter(x => x > 0).length,
    down: ds.filter(x => x < 0).length,
    equal: ds.filter(x => x === 0).length,
    bins,
  };
}
/** Гистограмма с круглыми границами; одни и те же границы годятся для нескольких рядов, если передать range. */
export function histogram(list, { count = 12, range } = {}) {
  if (!list.length) return [];
  let [lo, hi] = range ?? [Math.min(...list), Math.max(...list)];
  if (hi === lo) {
    lo -= 0.5;
    hi += 0.5;
  }
  const w = (hi - lo) / count,
    out = Array.from({ length: count }, (_, i) => ({ from: lo + i * w, to: lo + (i + 1) * w, n: 0 }));
  for (const x of list) if (x >= lo && x <= hi) out[Math.min(count - 1, Math.floor((x - lo) / w))].n++;
  return out;
}

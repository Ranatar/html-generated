// Серии (§12.3, §12.4, §15.2). Ожидания — из плана и контракта.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash } from '../src/core/world.js';
import { run } from '../src/core/step.js';
import { createSeries, wilson, SERIES_LIMITS, OUTCOMES } from '../src/history/series.js';
import { seriesCsv } from '../src/io/tables.js';
import { genesisConfig } from '../src/scenarios/living.js';
import { body, makeWorld, near } from './spec-kit.mjs';

const world = () => createWorld(genesisConfig()).world;
const plan = (more = {}) => ({
  world: world(),
  name: 'lambda0',
  values: [0, 0.3, 5],
  seeds: 4,
  horizon: 3,
  event: 'life.origin',
  noise: 'common',
  ...more,
});
const make = more => {
  const { series, diagnostics } = createSeries(plan(more));
  assert.ok(series, JSON.stringify(diagnostics));
  return series;
};
const done = more => {
  const s = make(more);
  while (!s.finished) s.work();
  return s;
};
const falling = () => makeWorld([body([-1, 0, 0], [0, 0, 0], 1, 0.05), body([1, 0, 0], [0, 0, 0], 1, 0.05)]);

test('§12.3 интервал Уилсона: своя формула и известные значения', () => {
  const z = 1.959963984540054,
    mine = (k, n) => {
      const root = Math.sqrt(z * z * (z * z + (4 * k * (n - k)) / n));
      return [(2 * k + z * z - root) / (2 * (n + z * z)), (2 * k + z * z + root) / (2 * (n + z * z))];
    };
  for (const [k, n] of [[0, 1], [1, 1], [0, 20], [20, 20], [8, 10], [1, 240], [120, 240]]) {
    const a = wilson(k, n),
      b = mine(k, n);
    near(a[0], Math.max(0, b[0]), 1e-6, `${k}/${n}`);
    near(a[1], Math.min(1, b[1]), 1e-6, `${k}/${n}`);
    assert.ok(a[0] >= 0 && a[1] <= 1 && a[0] <= k / n && a[1] >= k / n);
  }
  near(wilson(8, 10)[0], 0.4902, 1e-4);
  near(wilson(8, 10)[1], 0.9433, 1e-4);
  assert.ok(wilson(0, 0).every(Number.isFinite));
});

test('§12.3 порядок строк — значения × зёрна; общий шум — одни зёрна, отдельный — разные', () => {
  const s = done();
  assert.equal(s.plan.total, 12);
  assert.deepEqual(
    s.rows.map(r => r.run),
    Array.from({ length: 12 }, (_, i) => i + 1)
  );
  assert.deepEqual(
    s.rows.map(r => r.value),
    [0, 0, 0, 0, 0.3, 0.3, 0.3, 0.3, 5, 5, 5, 5]
  );
  const seeds = (q, v) => q.rows.filter(r => r.value === v).map(r => r.seed);
  assert.equal(new Set(seeds(s, 0)).size, 4);
  assert.deepEqual(seeds(s, 0), seeds(s, 5));
  const x = done({ noise: 'separate' });
  assert.equal(new Set(x.rows.map(r => r.seed)).size, 12);
});

test('§12.3 воспроизводимость; пауза и порции не меняют таблицу и не дублируют опыты', () => {
  const a = done(),
    b = done();
  assert.deepEqual(a.rows, b.rows);
  assert.deepEqual(a.summary(), b.summary());
  const c = make();
  let n = 0,
    last = 0;
  while (!c.finished) {
    let k = 0;
    c.work(() => ++k > 2);
    assert.ok(c.done >= last && c.done <= 12);
    last = c.done;
    assert.ok(++n < 1e5, 'серия не движется');
  }
  assert.ok(n > 1, 'остановка по требованию работает');
  assert.deepEqual(c.rows, a.rows);
});

test('§12.3 строка серии равна отдельному прогону с тем же зерном и значением', () => {
  const s = done();
  for (const r of s.rows) {
    const c = genesisConfig({ lambda0: r.value, seed: r.seed }),
      q = run(createWorld(c).world, 720),
      e = q.events.find(x => x.kind === 'life.origin');
    assert.equal(r.outcome, e ? 'event' : 'none');
    assert.equal(r.t, e ? e.time : null);
    assert.equal(r.hash, physicalHash(run(createWorld(c).world, Math.round(r.end * 240)).world));
  }
});

test('§12.3 исходный мир серией не меняется, число исходов сходится, доли с числителем и знаменателем', () => {
  const w = world(),
    h = physicalHash(w),
    s = done({ world: w });
  assert.equal(physicalHash(w), h);
  for (const q of s.summary()) {
    const rows = s.rows.filter(r => r.value === q.value);
    assert.equal(q.runs, rows.length);
    assert.equal(q.hits, rows.filter(r => r.outcome === 'event').length);
    assert.equal(q.n, rows.filter(r => r.outcome !== 'error').length);
    near(q.share, q.hits / q.n, 1e-12);
    wilson(q.hits, q.n).forEach((x, i) => near(q.interval[i], x, 1e-12));
  }
  assert.equal(s.summary()[0].hits, 0, 'λ0 = 0');
  assert.ok(s.summary()[0].text.includes('не наблюдалось'));
  for (const r of s.rows) if (r.outcome === 'none') assert.equal(r.t, null, 'нулевого времени быть не должно');
});

test('§12.3 медиана времени при незавершённых наблюдениях не выдаётся по одним удачам', () => {
  const s = done({ values: [0.1], seeds: 20, horizon: 2 }),
    q = s.summary()[0];
  assert.ok(q.hits > 0 && q.hits * 2 < q.n, `${q.hits} из ${q.n}`);
  assert.equal(q.median, null, `событие у ${q.hits} из ${q.n}, медиана «${q.median}» раньше срока ${2}`);
});

test('§12.3 сбой одного опыта не отменяет остальные и виден отдельно', () => {
  const s = createSeries({
    world: falling(),
    name: 'contact',
    values: ['halt', 'merge'],
    seeds: 2,
    horizon: 3,
    event: 'body.merged',
    noise: 'common',
  }).series;
  while (!s.finished) s.work();
  assert.deepEqual(
    s.rows.map(r => r.outcome),
    ['error', 'error', 'event', 'event']
  );
  const [bad, good] = s.summary();
  assert.equal(bad.errors, 2);
  assert.equal(bad.n, 0);
  assert.equal(bad.share, null);
  assert.equal(good.hits, 2);
  assert.ok(s.rows[0].error && s.rows[0].t === null);
});

test('§12.3 таблица CSV: колонки, порядок, пропуски вместо нулей, экранирование', () => {
  const s = done({ metric: 'population', body: 'b0002' }),
    text = seriesCsv(s.plan, s.rows),
    lines = text
      .replace(/^\uFEFF/, '')
      .trimEnd()
      .split('\r\n'),
    head = lines[0].split(',');
  assert.equal(lines.length, 13);
  const at = (i, k) => lines[i].split(',')[head.indexOf(k)];
  for (const k of [
    'run',
    'parameter',
    'value',
    'seed',
    'outcome',
    'event_time',
    'metric',
    'metric_value',
    'hash',
    'error',
  ])
    assert.ok(head.includes(k), k);
  s.rows.forEach((r, i) => {
    assert.equal(at(i + 1, 'run'), String(r.run));
    assert.equal(at(i + 1, 'event_time'), r.t === null ? '' : String(r.t));
    assert.equal(at(i + 1, 'value'), String(r.value));
    assert.equal(at(i + 1, 'hash'), r.hash);
  });
  const evil = s.rows.map(r => ({ ...r, seed: '=1+1', error: 'а, "б"' }));
  const line = seriesCsv(s.plan, evil).split('\r\n')[1];
  assert.ok(line.includes("'=1+1"));
  assert.ok(line.includes('"а, ""б"""'));
});

test('§12.3 негодный план — отказ с path, без исключений; пределы §15.2', () => {
  const bad = [
      { world: null },
      { name: 'нет' },
      { values: [] },
      { values: null },
      { values: [NaN] },
      { values: ['x'] },
      { values: [1, 1] },
      { values: [-1] },
      { seeds: 0 },
      { seeds: NaN },
      { seeds: 1.5 },
      { seeds: 101 },
      { horizon: 0 },
      { horizon: NaN },
      { horizon: 1e9 },
      { event: 'нет' },
      { event: 'constructor' },
      { noise: 'x' },
      { metric: 'нет' },
      { body: 'b0099', metric: 'population' },
      { values: [1, 2, 3], seeds: 100 },
    ],
    miss = [];
  for (const m of bad) {
    let r;
    try {
      r = createSeries(plan(m));
    } catch (e) {
      miss.push([Object.keys(m).join(), 'бросает ' + e.message]);
      continue;
    }
    if (r.series || !r.diagnostics.length || !r.diagnostics.every(d => d.path))
      miss.push([JSON.stringify({ ...m, world: undefined }), r.series ? 'принято' : 'без path']);
  }
  assert.deepEqual(miss, []);
  for (const q of [null, undefined, 'x', 5]) assert.equal(createSeries(q).series ?? null, null);
  assert.ok(SERIES_LIMITS.runs >= 240);
  for (const k of ['life.origin', 'life.extinct', 'star.born']) assert.ok(OUTCOMES[k]);
});

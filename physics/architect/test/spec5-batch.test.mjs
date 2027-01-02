// Большие серии (R5): T30, §12.3. Статистика сверяется с наивным счётом, написанным здесь.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, physicalHash } from '../src/core/world.js';
import { run } from '../src/core/step.js';
import { createSeries, startRun, estimate } from '../src/history/series.js';
import { bootstrap, paired, quantile, survival, wilson } from '../src/history/stats.js';
import { seriesCsv } from '../src/io/tables.js';
import { seriesFile, readSeries } from '../src/io/series-file.js';
import { createHost } from '../src/runtime/host.js';
import { SCENARIOS } from '../src/scenarios/catalog.js';
import { clone, near, seal } from './spec-kit.mjs';

const rng = a => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// пример плана §12.3: расширение × охлаждение × 20 общих зёрен
const gas = (params = {}, seed = 'серия') => ({
  profile: 'cosmic.v1',
  seed,
  params: { expansion: 'exponential', structure: 'on', haloTime: 0.1, haloDense: 3, ...params },
  cosmos: { grid: { n: 10, size: 10, amplitude: 0.6, slope: -1, temperature: 900 } },
});
const base = createWorld(gas()).world;
const big = {
  world: base,
  axes: [
    { name: 'hubble', values: [0, 0.2, 0.5, 1] },
    { name: 'coolRate', values: [0, 1, 5] },
  ],
  seeds: 20,
  horizon: 1.5,
  event: 'structure.halo',
  noise: 'common',
  metric: 'bound',
};
const make = p => {
  const { series, diagnostics } = createSeries(p);
  assert.ok(series, JSON.stringify(diagnostics));
  return series;
};
const serial = make(big);
serial.work();

test('T30 240 опытов: ровно 240 уникальных строк; каждая равна отдельному прогону мира с тем же зерном', () => {
  assert.equal(serial.rows.length, 240);
  assert.equal(serial.finished, true);
  assert.equal(new Set(serial.rows.map(r => r.run)).size, 240);
  assert.equal(new Set(serial.rows.map(r => `${r.values}|${r.seed}`)).size, 240);
  assert.equal(new Set(serial.rows.map(r => r.seed)).size, 20, 'зёрна общие');
  const outcomes = new Set(serial.rows.map(r => r.outcome));
  assert.ok(outcomes.has('event') && outcomes.has('none'), `опыт невыразителен: ${[...outcomes]}`);
});
test('T30 строка серии равна отдельному прогону мира, созданного с этим зерном и параметрами', () => {
  const c = SCENARIOS.genesis.config(),
    plan = {
      world: createWorld(c).world,
      axes: [{ name: 'lambda0', values: [0.3, 2] }],
      seeds: 4,
      horizon: 2.5,
      event: 'life.origin',
      noise: 'common',
      metric: 'population',
      body: 'b0002',
    },
    s = make(plan);
  s.work();
  assert.ok(new Set(s.rows.map(r => r.outcome)).size === 2);
  for (const row of s.rows) {
    let w = createWorld({ ...c, seed: row.seed, params: { ...c.params, lambda0: row.value } }).world,
      hit = null;
    for (let k = 0; k < 600 && !hit; k++) {
      const r = run(w, 1);
      w = r.world;
      hit = r.events.find(e => e.kind === 'life.origin');
    }
    assert.equal(row.outcome, hit ? 'event' : 'none');
    assert.equal(row.t, hit ? hit.time : null);
    assert.equal(row.hash, physicalHash(w));
  }
});
test('§12.3 пример плана: 20 зёрен дают 20 разных миров — начальная неоднородность берётся из зерна опыта', () => {
  const cell = serial.rows.filter(r => String(r.values) === '0,5');
  assert.equal(cell.length, 20);
  assert.ok(
    new Set(cell.map(r => `${r.t}|${r.metric}`)).size > 1,
    `20 «независимых» повторов совпали до знака: t = ${cell[0].t}, связанная масса = ${cell[0].metric}`
  );
  const own = new Set(cell.slice(0, 5).map(r => JSON.stringify(createWorld(gas({}, r.seed)).world.cosmos.grid.gas)));
  assert.equal(own.size, 5, 'при создании мира зерно сетку меняет');
});
test('T30 прервать и возобновить с другим числом потоков, строки возвращаются вразнобой: таблица та же', () => {
  const s = make(big),
    r = rng(5),
    flying = [];
  const turn = (threads, until) => {
    while (s.done < until) {
      while (flying.length < threads) {
        const job = s.take();
        if (!job) break;
        flying.push({ job, run: startRun(s.source, job) });
      }
      assert.ok(flying.length, 'заданий нет, а серия не кончена');
      const [x] = flying.splice(Math.floor(r() * flying.length), 1);
      s.put(x.job.index, x.run.work(), 1);
    }
  };
  turn(3, 70);
  flying.length = 0;
  s.release();
  assert.equal(s.done, 70, 'завершённые сохранены');
  turn(7, 160);
  const copy = readSeries(clone(seriesFile(s)));
  flying.length = 0;
  s.release();
  turn(1, 200);
  turn(16, 240);
  assert.equal(s.take() ?? null, null);
  assert.equal(s.finished, true);
  assert.deepEqual(s.rows, serial.rows);
  assert.deepEqual(s.summary(), serial.summary());
  assert.ok(copy);
});
test('T30 повторная и чужая строка не портят таблицу', () => {
  const s = make({ ...big, axes: [{ name: 'hubble', values: [0, 1] }], seeds: 3 }),
    j = s.take(),
    row = startRun(s.source, j).work();
  const again = () => {
    try {
      s.put(j.index, row, 1);
      s.put(j.index, { ...row, outcome: 'none' }, 1);
      s.put(999, row, 1);
      s.put(-1, row, 1);
      s.put(NaN, row, 1);
    } catch {
      /* отказ исключением тоже защищает */
    }
  };
  again();
  assert.equal(s.done, 1, 'дважды сданный опыт сочтён дважды');
  assert.equal(s.rows.filter(Boolean).length, 1);
  s.work();
  assert.equal(s.rows.length, 6);
  assert.deepEqual(
    s.rows.map(r => r.run),
    [1, 2, 3, 4, 5, 6]
  );
  assert.deepEqual(
    s.rows,
    make({ ...big, axes: [{ name: 'hubble', values: [0, 1] }], seeds: 3 }) &&
      (() => {
        const q = make({ ...big, axes: [{ name: 'hubble', values: [0, 1] }], seeds: 3 });
        q.work();
        return q.rows;
      })()
  );
});
test('§12.3 пауза по частям work(stop) даёт тот же итог', () => {
  const p = { ...big, axes: [{ name: 'hubble', values: [0, 1] }], seeds: 4 },
    a = make(p),
    b = make(p);
  a.work();
  let n = 0,
    guard = 0;
  while (!b.finished && guard++ < 10000) b.work(() => ++n % 3 === 0);
  assert.ok(b.finished);
  assert.deepEqual(b.rows, a.rows);
});
test('§12.3 до запуска — число опытов и оценка хранения; план сверх предела и негодный отклонён с объяснением', () => {
  const e = estimate(big);
  assert.equal(e.runs, 240);
  assert.ok(e.storage > 0 && e.memory > 0);
  const bad = (o, why) => {
    const { series, diagnostics } = createSeries({ ...big, ...o });
    assert.ok(series === null, `${why}: план принят`);
    assert.ok(diagnostics[0].message, why);
  };
  bad({ seeds: 21 }, '252 опыта');
  bad({ horizon: 0 }, 'горизонт 0');
  bad({ horizon: NaN }, 'горизонт NaN');
  bad({ event: 'нет' }, 'событие');
  bad({ axes: [{ name: 'hubble', values: [NaN] }] }, 'NaN');
  bad({ axes: [{ name: 'hubble', values: [] }] }, 'пусто');
  bad({ axes: [big.axes[0], big.axes[0]] }, 'ось дважды');
  bad({ seeds: ['а', 'а'] }, 'повтор зерна');
  bad({ noise: 'x' }, 'шум');
  bad({ until: 'x' }, 'остановка');
});
test('T31 §7.4 серия по параметру, который в этом мире не действует, отклонена или снабжена предупреждением', () => {
  const { series, diagnostics } = createSeries({ ...big, axes: [{ name: 'expP', values: [1, 2] }] });
  assert.ok(
    series === null || diagnostics.length > 0,
    'показатель степени p при экспоненциальном расширении: ни отказа, ни предупреждения'
  );
});

const ofCell = c => serial.rows.filter(r => String(r.values) === String(c));
const Wilson = (k, n) => {
  const z = 1.959963984540054,
    p = k / n,
    d = 1 + (z * z) / n,
    c = p + (z * z) / (2 * n),
    h = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [(c - h) / d, (c + h) / d];
};
test('§12.3 доли: числитель, знаменатель, интервал Уилсона; без события — «не наблюдалось до E», без подставленного нуля', () => {
  for (const s of serial.summary()) {
    const rows = ofCell(s.values),
      hits = rows.filter(r => r.outcome === 'event');
    assert.equal(s.n, 20);
    assert.equal(s.hits, hits.length);
    near(s.share, hits.length / 20, 1e-12, 'доля');
    const [lo, hi] = Wilson(hits.length, 20);
    near(s.interval[0], lo, 1e-7, 'низ');
    near(s.interval[1], hi, 1e-7, 'верх');
    if (!hits.length) {
      assert.equal(s.median, null);
      assert.deepEqual(s.quartiles, [null, null]);
      assert.match(s.text, /не наблюдалось/);
      assert.deepEqual(
        s.curve.filter(q => q[1] < 1),
        []
      );
    }
    near(s.mean, rows.reduce((a, r) => a + r.metric, 0) / 20, 1e-9, 'среднее');
  }
  for (const [k, n] of [[0, 1], [0, 20], [20, 20], [7, 13]]) {
    const [a, b] = wilson(k, n),
      [lo, hi] = Wilson(k, n);
    near(a, lo, 1e-7, 'w');
    near(b, hi, 1e-7, 'w');
    assert.ok(a >= 0 && b <= 1);
  }
  assert.ok(
    wilson(0, 0).every(q => q === null || (q >= 0 && q <= 1)),
    'пустая выборка без NaN'
  );
});
// Каплан — Мейер: произведение (1 − d/r) по временам событий
const KM = rows => {
  const ts = [...new Set(rows.filter(r => r.outcome === 'event').map(r => r.t))].sort((a, b) => a - b);
  let s = 1;
  return ts.map(t => {
    const risk = rows.filter(r => r.end >= t).length,
      d = rows.filter(r => r.outcome === 'event' && r.t === t).length;
    s *= 1 - d / risk;
    return [t, s];
  });
};
const same = (curve, rows, tag) => {
  const q = curve.filter(p => p[0] > 0),
    k = KM(rows);
  assert.equal(q.length, k.length, tag);
  q.forEach((p, i) => {
    near(p[0], k[i][0], 1e-9, tag);
    near(p[1], k[i][1], 1e-9, tag);
  });
};
test('§12.3 кривая выживания — Каплан — Мейер, в том числе с ранним выбыванием; медиана согласована с долей', () => {
  for (const s of serial.summary()) {
    same(s.curve, ofCell(s.values), `серия ${s.values}`);
    const k = KM(ofCell(s.values)),
      half = k.find(p => p[1] <= 0.5 + 1e-12);
    if (s.hits < 10) assert.equal(s.median, null, 'меньше половины дождались — медианы нет');
    else if (half && s.hits > 10)
      assert.ok(
        s.median >= half[0] - 1e-9 && s.median <= (k.find(p => p[1] < 0.5 - 1e-12) ?? half)[0] + 1e-9,
        `медиана ${s.median}, кривая ${half}`
      );
  }
  const r = rng(9);
  for (let n = 0; n < 200; n++) {
    const rows = Array.from({ length: 1 + Math.floor(r() * 12) }, () => {
      const end = 1 + Math.floor(r() * 6);
      return r() < 0.6 ? { outcome: 'event', t: end, end } : { outcome: 'none', t: null, end };
    });
    same(survival(rows), rows, JSON.stringify(rows));
  }
});
test('§12.3 квантили и бутстрэп: линейная интерполяция, воспроизводимость, разумная ширина', () => {
  const r = rng(3),
    q7 = (a, p) => {
      const s = [...a].sort((x, y) => x - y),
        h = (s.length - 1) * p,
        i = Math.floor(h);
      return s[i] + (h - i) * ((s[i + 1] ?? s[i]) - s[i]);
    };
  for (let n = 1; n < 40; n++) {
    const a = Array.from({ length: n }, () => Math.round(r() * 100) / 7);
    for (const p of [0, 0.05, 0.25, 0.5, 0.75, 0.975, 1]) near(quantile(a, p), q7(a, p), 1e-9, `n=${n}, p=${p}`);
  }
  const src = [3, 1, 2];
  quantile(src, 0.5);
  assert.deepEqual(src, [3, 1, 2], 'вход не переставлен');
  assert.ok([null, undefined].includes(quantile([], 0.5)), 'пусто');
  const a = Array.from({ length: 60 }, () => r() * 10),
    m = a.reduce((s, x) => s + x) / 60,
    se = Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / 59 / 60),
    [lo, hi] = bootstrap(a);
  assert.deepEqual(bootstrap(a), [lo, hi]);
  near(lo, m - 1.96 * se, 0.35 * se, 'низ');
  near(hi, m + 1.96 * se, 0.35 * se, 'верх');
  assert.deepEqual(bootstrap([4, 4, 4]), [4, 4]);
});

const open = cfg => {
  let t = 0,
    req = 0;
  const out = [],
    h = createHost({ post: m => out.push(clone(m)), now: () => (t += 1) }),
    pump = n => {
      for (let i = 0; i < n; i++) h.pump();
    },
    ask = (type, o = {}, n = 20) => {
      const id = ++req;
      h.handle({ type, req: id, ...o });
      pump(n);
      return out.find(m => m.type === 'reply' && m.req === id);
    };
  assert.ok(ask('new', { config: cfg }).ok);
  ask('stops', { on: false });
  return { ask, pump, out, frame: () => out.findLast(m => m.type === 'frame') };
};
const { world, ...small } = {
  ...big,
  axes: [
    { name: 'hubble', values: [0, 1] },
    { name: 'coolRate', values: [1, 5] },
  ],
  seeds: 6,
};
test('T30 исполнитель: пауза, смена числа потоков, чужие и повторные строки; строки те же, что при счёте подряд; мир не тронут', () => {
  const want = make({ ...small, world });
  want.work();
  const s = open(gas()),
    h0 = s.ask('hash').hash;
  assert.ok(s.ask('batch.start', { ...small, threads: 2 }).ok);
  const id = s.frame().batch.id,
    take = () => s.ask('batch.take', { id }, 2),
    plan = s.ask('batch.plan').plan,
    jobs = [];
  const first = take();
  assert.ok(first.ok, JSON.stringify(first));
  const jobOf = q => q.job ?? null;
  if (jobOf(first)) jobs.push(jobOf(first));
  const give = j => s.ask('batch.put', { id, index: j.index, row: startRun(plan, j).work(), spent: 1 }, 2);
  for (let i = 0; i < 4; i++) {
    const j = jobOf(take());
    if (j) jobs.push(j);
  }
  for (const j of jobs.splice(0).reverse()) {
    give(j);
    give(j);
  }
  s.ask('batch.pause', { on: true });
  const done = s.frame().batch.done;
  s.pump(50);
  assert.equal(s.frame().batch.done, done, 'на паузе стоит');
  s.ask('batch.put', { id: id + 7, index: 9, row: { run: 10, outcome: 'event' }, spent: 1 });
  assert.equal(s.frame().batch.done, done, 'чужая серия');
  s.ask('batch.pause', { on: false });
  s.ask('batch.threads', { threads: 0 });
  for (let i = 0; i < 400 && !s.frame().batch.finished; i++) s.ask('hash', {}, 50);
  assert.equal(s.frame().batch.finished, true);
  const strip = r => ({ seed: r.seed, outcome: r.outcome, t: r.t, hash: r.hash, metric: r.metric });
  assert.deepEqual(s.ask('batch.rows').rows.map(strip), want.rows.map(strip));
  assert.equal(s.ask('hash').hash, h0);
});
test('§12.3 парные разности по общим зёрнам: разность, среднее, знаки, интервал; по разным зёрнам — отказ', () => {
  const s = open(gas());
  s.ask('batch.start', { ...small, threads: 0 });
  for (let i = 0; i < 400 && !s.frame().batch.finished; i++) s.pump(50);
  const rows = s.ask('batch.rows').rows,
    want = make({ ...small, world });
  want.work();
  const at = v => want.rows.filter(r => String(r.values) === String(v)),
    a = at([0, 5]),
    b = at([1, 5]);
  assert.ok(rows.length === 24);
  for (const [what, f] of [
    ['metric', r => r.metric],
    ['event', r => (r.outcome === 'event' ? 1 : 0)],
  ]) {
    const p = s.ask('batch.paired', { a: [0, 5], b: [1, 5], what }).paired,
      d = a.map((r, i) => f(b[i]) - f(r));
    assert.equal(p.n, 6, what);
    assert.deepEqual(
      p.list.map(q => q.d),
      d,
      what
    );
    near(p.mean, d.reduce((x, y) => x + y) / 6, 1e-9, what);
    assert.deepEqual(
      [p.up, p.down, p.equal],
      [d.filter(q => q > 0).length, d.filter(q => q < 0).length, d.filter(q => q === 0).length]
    );
    assert.ok(p.interval[0] <= p.mean && p.mean <= p.interval[1]);
  }
  s.ask('batch.start', { ...small, noise: 'separate', threads: 0 });
  for (let i = 0; i < 400 && !s.frame().batch.finished; i++) s.pump(50);
  const p = s.ask('batch.paired', { a: [0, 5], b: [1, 5], what: 'metric' });
  assert.ok(!p.ok || p.paired.ok === false, 'пары при разных зёрнах');
});
test('§12.3 парные разности: неизвестная величина — отказ, а не чужие числа', () => {
  const s = open(gas());
  s.ask('batch.start', { ...small, threads: 0 });
  for (let i = 0; i < 400 && !s.frame().batch.finished; i++) s.pump(50);
  const bad = o => {
    const p = s.ask('batch.paired', { a: [0, 5], b: [1, 5], what: 'metric', ...o });
    return !p.ok || p.paired?.ok === false;
  };
  assert.ok(bad({ what: 'нет такой' }), 'неизвестная величина принята');
});
test('§12.3 время в парах: без события время не подставлено нулём', () => {
  const s = open(gas());
  s.ask('batch.start', {
    ...small,
    axes: [
      { name: 'hubble', values: [0, 1] },
      { name: 'coolRate', values: [0, 5] },
    ],
    threads: 0,
  });
  for (let i = 0; i < 400 && !s.frame().batch.finished; i++) s.pump(50);
  const p = s.ask('batch.paired', { a: [0, 0], b: [0, 5], what: 'time' }).paired;
  for (const q of p?.list ?? []) assert.ok(q.a !== 0, 'нулевое время у ненаступившего события');
});

test('§12.3 правило остановки: until «horizon» доводит до срока, событие то же; предел сбоев и времени — остановленные отдельно, не в долях', () => {
  const o = { ...small, world, axes: [{ name: 'hubble', values: [0] }] },
    a = make(o),
    b = make({ ...o, until: 'horizon' });
  a.work();
  b.work();
  a.rows.forEach((r, i) => {
    assert.equal(r.outcome, b.rows[i].outcome);
    assert.equal(r.t, b.rows[i].t, 'первое событие то же');
    assert.equal(b.rows[i].end, 1.5);
  });
  const c = make({ ...small, world });
  for (let i = 0; i < 5; i++) {
    const j = c.take();
    c.put(j.index, startRun(c.source, j).work(), 1);
  }
  c.close('time');
  const sum = c.summary();
  assert.ok(c.closed);
  assert.equal(c.take() ?? null, null, 'после остановки новых опытов нет');
  assert.equal(
    sum.reduce((q, x) => q + x.n, 0),
    5,
    'остановленные не в знаменателе'
  );
  assert.equal(
    sum.reduce((q, x) => q + x.hits, 0),
    c.rows.slice(0, 5).filter(r => r.outcome === 'event').length
  );
});
const halting = {
  profile: 'orbital.dimensionless.v1',
  seed: 'сбой',
  params: { G: 1, contact: 'halt' },
  bodies: [
    { kind: 'body', name: 'а', m: 1, r: 0.05, x: [0, 0, 0], v: [0, 0, 0] },
    { kind: 'body', name: 'б', m: 1, r: 0.05, x: [1, 0, 0], v: [0, 0, 0] },
  ],
};
test('§12.3 сбой одного опыта не отменяет завершённые; сорвавшиеся показаны отдельно и в доли не входят', () => {
  const s = make({
    world: createWorld(halting).world,
    axes: [{ name: 'G', values: [0, 1] }],
    seeds: 4,
    horizon: 2,
    event: 'body.merged',
    noise: 'common',
  });
  s.work();
  assert.equal(s.rows.length, 8);
  const bad = s.summary()[1],
    ok = s.summary()[0];
  assert.equal(bad.errors, 4, 'остановленный законом опыт — сбой');
  assert.equal(bad.n, 0);
  assert.equal(bad.share, null);
  assert.equal(bad.median, null);
  assert.equal(ok.n, 4);
  assert.equal(ok.errors, 0);
  assert.equal(
    s.rows.filter(r => r.outcome === 'error').every(r => r.t === null && r.error),
    true
  );
});

test('§14.1 таблица и файл серии: 240 строк по порядку, чтение обратно, порча отклонена', () => {
  const csv = seriesCsv(serial.plan, serial.rows).trim().split('\r\n');
  assert.equal(csv.length, 241);
  csv.slice(1).forEach((l, i) => assert.equal(Number(l.split(',')[0]), i + 1));
  const f = JSON.parse(JSON.stringify(seriesFile(serial))),
    back = readSeries(clone(f));
  assert.ok(back.plan ?? back.series ?? back.data, JSON.stringify(back).slice(0, 300));
  assert.ok(!(back.diagnostics ?? []).some(d => d.severity === 'error'));
  const hurt = (change, tag) => {
    const q = clone(f);
    change(q);
    let r;
    for (const file of [q, seal(q)]) {
      r = readSeries(clone(file));
      if (file === q)
        assert.ok(
          r.diagnostics.some(d => d.severity === 'error'),
          `${tag}: сумма не сверена`
        );
    }
    return r.diagnostics.some(d => d.severity === 'error');
  };
  assert.ok(
    hurt(q => {
      q.rows[3].outcome = 'победа';
    }, 'исход')
  );
  assert.ok(
    hurt(q => {
      q.rows[3].seed = 'чужое';
    }, 'зерно')
  );
  assert.ok(
    hurt(q => {
      q.rows[4] = q.rows[3];
    }, 'повтор строки')
  );
  assert.ok(
    hurt(q => {
      q.rows.push({ ...q.rows[3], run: 241 });
    }, 'лишняя строка')
  );
  assert.ok(
    hurt(q => {
      q.plan.axes[0].name = '__proto__';
    }, 'ось')
  );
  assert.ok(
    hurt(q => {
      q.rows[3].t = -5;
      q.rows[3].outcome = 'event';
    }, 'время')
  );
});
void paired;
test('§14.4 файл серии с испорченным устройством: отказ с объяснением, а не исключение', () => {
  const f = clone(seriesFile(serial)),
    broken = [];
  for (const [k, v] of [
    ['rows', null],
    ['rows', {}],
    ['rows', [5]],
    ['plan', null],
    ['plan', { world: null }],
  ]) {
    const q = { ...clone(f), [k]: v };
    try {
      const r = readSeries(seal(q));
      if (r.series) broken.push(`${k} = ${JSON.stringify(v)}: принято`);
    } catch (e) {
      broken.push(`${k} = ${JSON.stringify(v)}: исключение ${e.message}`);
    }
  }
  assert.deepEqual(broken, []);
});

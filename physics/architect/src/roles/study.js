// Исследователь (§11.1): мир скрыт, видны только измерения светящихся тел и проб. Свою модель — светило и, возможно,
// тёмное тело — игрок проверяет на отложенном опыте: пробе, которой в его данных не было.
import { normal2, uniform2 } from '../core/philox.js';
import { diag } from '../laws/params.js';
import { isVec3, vec } from '../core/vec.js';

export const STUDY_LIMITS = { log: 6000, probes: 12, tries: 3, samples: 40 };
const no = (code, k, m, fix) => ({ ds: [diag(code, k ? `payload.${k}` : 'payload', m, fix)] }),
  num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;
/** q: {hidden: [id], noise, every — тактов между измерениями, probes — сколько проб, tries — сколько проверок, span — длина отложенного опыта} */
export function makeStudy(q, w, path) {
  const bad = (k, m) => ({ ds: [diag('study.' + k, `${path}.${k}`, m)] }),
    s = { hidden: [], noise: 0.01, every: 12, probes: 6, tries: 3, span: 3, ...q };
  const odd = Object.keys(q ?? {}).find(k => !['hidden', 'noise', 'every', 'probes', 'tries', 'span'].includes(k));
  if (odd) return bad(odd, `Поля «${odd}» здесь не бывает.`);
  if (
    !Array.isArray(s.hidden) ||
    !s.hidden.every(id => w.entities.some(b => b.id === id)) ||
    s.hidden.length >= w.entities.length
  )
    return bad('hidden', 'Скрытые тела — ID из этого мира, и хотя бы одно тело должно быть видно.');
  if (!num(s.noise, 1e-9, 1e3)) return bad('noise', 'Погрешность измерения — положительное число.');
  if (!Number.isInteger(s.every) || s.every < 1 || s.every > 1e4)
    return bad('every', 'Промежуток измерений — целое число тактов.');
  if (!Number.isInteger(s.probes) || s.probes < 0 || s.probes > STUDY_LIMITS.probes)
    return bad('probes', `Проб не больше ${STUDY_LIMITS.probes}.`);
  if (!Number.isInteger(s.tries) || s.tries < 1 || s.tries > STUDY_LIMITS.tries)
    return bad('tries', `Проверок — от 1 до ${STUDY_LIMITS.tries}.`);
  if (!num(s.span, 0.1, 50)) return bad('span', 'Длина отложенного опыта — от 0,1 до 50.');
  return {
    study: {
      rules: { 'study.measure': 1, 'study.test': 1 },
      ...s,
      hidden: [...s.hidden].sort(),
      launched: [],
      log: [],
      model: null,
      tests: [],
    },
  };
}
/** Местное имя того, что видит исследователь: по нему не узнать ни ID мира, ни числа скрытых тел. */
export const aliases = w => {
  const s = w.study,
    out = new Map(),
    lost = new Set(s.launched.map(q => q.id));
  let k = 0;
  for (const id of [...new Set([...s.log.map(r => r.body), ...w.entities.map(b => b.id)])].sort())
    if (!s.hidden.includes(id) && !lost.has(id)) out.set(id, `светило ${++k}`);
  s.launched.forEach((q, i) => out.set(q.id, `проба ${i + 1}`));
  return out;
};

const noisy = (w, id, x, tick, kind = 'measure') =>
  x.map(
    (v, i) => v + 0 + w.study.noise * normal2({ seed: w.seed, system: 'study', lineage: id, kind, tick, sample: i })[0]
  );
/** Такт измерений: положения видимых тел с погрешностью. */
export function observe(w) {
  const s = w.study;
  if (w.tick % s.every) return w;
  const t = (w.tick * w.step.num) / w.step.den;
  const fresh = w.entities
    .filter(b => !s.hidden.includes(b.id))
    .map(b => ({ body: b.id, t, x: noisy(w, b.id, b.x, w.tick) }));
  return { ...w, study: { ...s, log: [...s.log, ...fresh].slice(-STUDY_LIMITS.log) } };
}

/** Модель игрока: {bodies: [{m, x, v}]}, G = 1 в единицах профиля; положения и скорости — на момент 0. */
export function checkModel(m) {
  if (!m || !Array.isArray(m.bodies) || !m.bodies.length || m.bodies.length > 3)
    return no('study.model', 'model.bodies', 'В модели от одного до трёх тел.');
  for (const [i, b] of m.bodies.entries()) {
    if (!b || !num(b.m, 0, 1e6)) return no('study.mass', `model.bodies[${i}].m`, 'Масса — неотрицательное число.');
    for (const k of ['x', 'v'])
      if (!isVec3(b[k]) || b[k].some(c => Math.abs(c) > 1e6))
        return no('study.vector', `model.bodies[${i}].${k}`, 'Нужны три конечных числа.');
  }
  return null;
}
/**
 * Предсказать путь пробы: тела модели движутся под взаимным притяжением, проба — в их поле.
 * @param launch {t, x, v} — запуск, @param times моменты @returns положения
 */
export function predict(model, launch, times, G = 1, dt = 1 / 240) {
  const P = model.bodies.map(b => ({ m: b.m, x: [...b.x], v: [...b.v] })),
    probe = { m: 0, x: [...launch.x], v: [...launch.v] },
    list = [...P, probe],
    out = [];
  const acc = on =>
    list.map((a, i) => {
      const s = [0, 0, 0];
      if (!on && a === probe) return s;
      list.forEach((b, j) => {
        if (i === j || !(b.m > 0)) return;
        const d = [b.x[0] - a.x[0], b.x[1] - a.x[1], b.x[2] - a.x[2]],
          r2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] + 1e-8,
          k = (G * b.m) / (r2 * Math.sqrt(r2));
        for (let c = 0; c < 3; c++) s[c] += d[c] * k;
      });
      return s;
    });
  let t = 0,
    a = acc(t >= launch.t - 1e-9);
  const move = h => {
    const on = t >= launch.t - 1e-9;
    a = acc(on);
    list.forEach((b, i) => {
      if (b === probe && !on) return;
      for (let c = 0; c < 3; c++) {
        b.v[c] += (a[i][c] * h) / 2;
        b.x[c] += b.v[c] * h;
      }
    });
    const n = acc(on);
    list.forEach((b, i) => {
      if (b === probe && !on) return;
      for (let c = 0; c < 3; c++) b.v[c] += (n[i][c] * h) / 2;
    });
    t += h;
  };
  for (const q of [launch.t, ...times]) {
    while (t < q - 1e-9) move(Math.min(dt, q - t));
    if (q !== launch.t || out.length) out.push([...probe.x]);
    else out.push(null);
  }
  return out.slice(1);
}
/** Расхождение предсказаний с измерениями: χ² и на одно число. */
export function misfit(model, launch, rows, noise, G) {
  const got = predict(
    model,
    launch,
    rows.map(r => r.t),
    G
  );
  let chi = 0;
  rows.forEach((r, i) => {
    for (let c = 0; c < 3; c++) chi += ((r.x[c] - got[i][c]) / noise) ** 2;
  });
  return { chi2: chi, n: 3 * rows.length, per: chi / Math.max(1, 3 * rows.length) };
}
/** Насколько модель объясняет уже собранные данные: по каждой пробе. */
export function explain(study, model, G = 1) {
  return study.launched.map(q => {
    const rows = study.log.filter(r => r.body === q.id).slice(0, 120);
    return { probe: q.id, ...(rows.length ? misfit(model, q, rows, study.noise, G) : { chi2: 0, n: 0, per: null }) };
  });
}

/** Готовый расчёт: подобрать массы и движение тёмного тела по собранным данным, начиная с догадки игрока (метод Нелдера — Мида). */
export function fit(study, start, G = 1, rounds = 400) {
  const pack = m => m.bodies.flatMap(b => [b.m, ...b.x.slice(0, 2), ...b.v.slice(0, 2)]),
    unpack = p => ({
      bodies: start.bodies.map((b, i) => ({
        m: Math.max(0, p[i * 5]),
        x: [p[i * 5 + 1], p[i * 5 + 2], b.x[2]],
        v: [p[i * 5 + 3], p[i * 5 + 4], b.v[2]],
      })),
    });
  const data = study.launched
      .map(q => [q, study.log.filter(r => r.body === q.id).filter((_, i, a) => i % Math.ceil(a.length / 12) === 0)])
      .filter(([, r]) => r.length),
    cost = p => {
      const m = unpack(p);
      let s = 0;
      for (const [q, r] of data)
        s += Math.min(
          1e12,
          predict(
            m,
            q,
            r.map(x => x.t),
            G,
            1 / 60
          ).reduce(
            (a, x, i) => a + Math.log1p(x.reduce((u, v, c) => u + ((r[i].x[c] - v) / study.noise) ** 2, 0) / 9),
            0
          )
        );
      return Number.isFinite(s) ? s : 1e12;
    };
  if (!data.length) return start;
  const x0 = pack(start),
    n = x0.length;
  let S = [x0, ...x0.map((v, i) => x0.map((u, j) => (j === i ? u + (Math.abs(u) * 0.15 || 0.15) : u)))].map(p => [
    cost(p),
    p,
  ]);
  for (let k = 0; k < rounds; k++) {
    S.sort((a, b) => a[0] - b[0]);
    if (S[n][0] - S[0][0] < 1e-9) break;
    const c = x0.map((_, j) => S.slice(0, n).reduce((s, q) => s + q[1][j], 0) / n),
      at = u => {
        const p = c.map((v, j) => v + u * (v - S[n][1][j]));
        return [cost(p), p];
      },
      r = at(1);
    if (r[0] < S[0][0]) {
      const e = at(2);
      S[n] = e[0] < r[0] ? e : r;
    } else if (r[0] < S[n - 1][0]) S[n] = r;
    else {
      const q = at(r[0] < S[n][0] ? 0.5 : -0.5);
      if (q[0] < Math.min(r[0], S[n][0])) S[n] = q;
      else
        S = S.map((z, i) =>
          i
            ? (() => {
                const p = z[1].map((v, j) => (v + S[0][1][j]) / 2);
                return [cost(p), p];
              })()
            : z
        );
    }
  }
  return unpack(S.sort((a, b) => a[0] - b[0])[0][1]);
}

/** Отложенная проба: её начальные условия заданы зерном мира и до проверки не показываются. */
export function holdout(w, k) {
  const [u, v] = uniform2({ seed: w.seed, system: 'study', lineage: 'holdout', kind: 'launch', tick: k }),
    [p, q] = uniform2({ seed: w.seed, system: 'study', lineage: 'holdout', kind: 'launch', tick: k, sample: 1 }),
    a = 2 * Math.PI * u,
    r = 1.2 + 1.3 * v,
    f = a + Math.PI / 2 + 0.6 * (q - 0.5),
    s = (0.7 + 0.4 * p) / Math.sqrt(r);
  return { x: [r * Math.cos(a), r * Math.sin(a), 0], v: [s * Math.cos(f), s * Math.sin(f), 0] };
}

/** Команды исследователя. run — счёт мира (step), add — добавление трассера. */
export const studyCommands = ({ step, add, timeOf }) => ({
  'study.probe'(w, q) {
    const s = w.study;
    if (!s) return none();
    if (s.launched.length >= s.probes) return no('study.probes', '', 'Пробы закончились.');
    if (!isVec3(q?.x) || !isVec3(q?.v) || [...q.x, ...q.v].some(c => Math.abs(c) > 1e6))
      return no('study.launch', 'x', 'Пробе нужны место и скорость.');
    const b = { kind: 'body', tracer: true, m: 0, r: 0, name: `Проба ${s.launched.length + 1}`, x: q.x, v: q.v },
      seen = add({ ...w, entities: w.entities.filter(x => !s.hidden.includes(x.id)) }, b);
    // отказать можно только из-за того, что видно: место скрытого тела отказ бы выдал. Проба уходит в него и гибнет
    const r = seen.ds
      ? seen
      : { ...seen, w: { ...seen.w, entities: [...w.entities, seen.w.entities.find(x => x.id === seen.id)] } };
    if (r.ds) return no('study.launch', 'x', 'Здесь пробу не запустить.', 'Выберите другое место.');
    return {
      w: {
        ...r.w,
        study: { ...s, launched: [...s.launched, { id: r.id, t: timeOf(w), x: vec(...q.x), v: vec(...q.v) }] },
      },
      kind: 'study.launched',
      who: [r.id],
      facts: { probe: s.launched.length + 1, left: s.probes - s.launched.length - 1 },
      touched: [],
    };
  },
  'study.model'(w, q) {
    const s = w.study;
    if (!s) return none();
    const bad = checkModel(q?.model);
    if (bad) return bad;
    const model = { bodies: q.model.bodies.map(b => ({ m: b.m + 0, x: vec(...b.x), v: vec(...b.v) })) };
    return {
      w: { ...w, study: { ...s, model } },
      kind: 'study.modelled',
      who: [],
      facts: { bodies: model.bodies.length },
      touched: [],
    };
  },
  'study.test'(w) {
    const s = w.study;
    if (!s) return none();
    if (w.party.disclosed)
      return no('study.open', '', 'Мир уже раскрыт: предсказывать нечего.', 'Начните партию заново.');
    if (!s.model) return no('study.model', '', 'Сначала запишите модель.');
    if (s.tests.length >= s.tries) return no('study.tries', '', 'Отложенные опыты закончились: вывод уже сделан.');
    const q = holdout(w, s.tests.length),
      r = add(w, { kind: 'body', tracer: true, m: 0, r: 0, name: 'Отложенная проба', ...q });
    if (r.ds) return no('study.launch', '', 'Отложенную пробу сейчас не запустить.', 'Подождите немного.');
    const t0 = timeOf(w),
      total = Math.round((s.span * w.step.den) / w.step.num),
      gap = Math.max(1, Math.floor(total / STUDY_LIMITS.samples)),
      rows = [];
    let x = { ...r.w, study: undefined, tasks: [] };
    delete x.study;
    for (let i = 1; i <= total; i++) {
      const k = step(x);
      if (!k.ok) break;
      x = k.world;
      const b = x.entities.find(y => y.id === r.id);
      if (!b) break;
      if (i % gap === 0) rows.push({ t: timeOf(x), x: noisy(w, `отложенная ${s.tests.length}`, b.x, x.tick) });
    }
    const m = misfit(s.model, { t: t0, ...q }, rows, s.noise, 1),
      ok = rows.length >= 5 && m.per <= 2,
      test = { t: t0, launch: { t: t0, ...q }, rows, chi2: m.chi2, n: m.n, right: ok, model: s.model };
    return {
      w: {
        ...w,
        study: { ...s, tests: [...s.tests, test] },
        ...(s.tests.length + 1 >= s.tries || ok ? { party: { ...w.party, disclosed: true } } : {}),
      },
      kind: 'study.tested',
      who: [],
      facts: {
        chi2: m.chi2,
        n: m.n,
        per: m.per,
        right: ok,
        left: s.tries - s.tests.length - 1,
        disclosed: s.tests.length + 1 >= s.tries || ok,
      },
      touched: [],
    };
  },
});
const none = () => no('study.none', '', 'Это не мир исследователя.');
/** Проверка из файла. */
export function validStudy(s, w) {
  const exact = (o, ks) => o && Object.keys(o).sort().join() === [...ks].sort().join(),
    fin = Number.isFinite,
    launch = q => isVec3(q.x) && isVec3(q.v) && fin(q.t),
    rows = (a, id) =>
      Array.isArray(a) &&
      a.length <= STUDY_LIMITS.log &&
      a.every(
        r =>
          exact(r, id ? ['body', 't', 'x'] : ['t', 'x']) &&
          fin(r.t) &&
          isVec3(r.x) &&
          (!id || typeof r.body === 'string')
      );
  if (
    !exact(s, ['rules', 'hidden', 'noise', 'every', 'probes', 'tries', 'span', 'launched', 'log', 'model', 'tests']) ||
    JSON.stringify(s.rules) !== '{"study.measure":1,"study.test":1}'
  )
    return false;
  const { hidden, noise, every, probes, tries, span } = s,
    base = {
      ...w,
      entities: [
        ...w.entities,
        ...(Array.isArray(hidden)
          ? hidden
              .filter(id => typeof id === 'string' && /^b\d{4,}$/.test(id) && Number(id.slice(1)) <= w.counters.body)
              .map(id => ({ id }))
          : []),
        { id: '-' },
      ],
    };
  return (
    !makeStudy({ hidden, noise, every, probes, tries, span }, base, '').ds &&
    Array.isArray(s.launched) &&
    s.launched.length <= probes &&
    s.launched.every(q => exact(q, ['id', 't', 'x', 'v']) && typeof q.id === 'string' && launch(q)) &&
    rows(s.log, true) &&
    (s.model === null || !checkModel(s.model)) &&
    Array.isArray(s.tests) &&
    s.tests.length <= tries &&
    s.tests.every(
      q =>
        exact(q, ['t', 'launch', 'rows', 'chi2', 'n', 'right', 'model']) &&
        launch(q.launch) &&
        rows(q.rows) &&
        fin(q.chi2) &&
        Number.isInteger(q.n) &&
        typeof q.right === 'boolean' &&
        !checkModel(q.model)
    )
  );
}

/* ===== 7. Самопроверка: адрес страницы с ?test ===== */

const SelfTest = {
  run() {
    const out = [],
      ok = (name, pass, got) => out.push({ name, pass: !!pass, got: String(got) });
    const near = (a, b, tol) => Math.abs(a - b) <= Math.abs(b) * tol;
    const f = Units.fmt,
      G = Design.BASE,
      make = o => Hull.build(Design.normalize({ ...G, ...o }));

    /* плавучесть и эпюры */
    const calm = Sim.run(make({ waveH: 0 }), 1, 60);
    let buoy = 0;
    for (let i = 0; i < calm.depth.length; i++) buoy += calm.depth[i] * calm.h.b[i] * calm.h.dx * calm.h.rho;
    ok(
      'Масса равна вытесненной воде (0,1 %)',
      near(buoy, calm.h.mass, 1e-3),
      f(buoy / 1000, 1) + ' т против ' + f(calm.h.mass / 1000, 1)
    );
    for (const p of Design.PRESETS) {
      const s = Sim.run(Hull.build(Design.preset(p.id)), 2, 360),
        v = Math.max(...s.vEnv, 1);
      ok('Эпюры замыкаются: ' + p.name, s.closure < 1e-6 * v, (s.closure / v).toExponential(1));
    }

    /* пределы составного сечения */
    const full = (b, H, t, nw) => (b * H ** 3 - (b - nw * t) * (H - 2 * t) ** 3) / 12;
    const sec = g => Hull.section({ b: 22.5, H: 13.5, tb: 0.5, ts: 0.5, tr: 0.5, nw: 2, gb: g, gr: g });
    ok(
      'Жёсткие швы: сечение работает как цельный короб',
      near(sec(1).I, full(22.5, 13.5, 0.5, 2), 1e-9),
      f(sec(1).I, 1) + ' м⁴'
    );
    const webs = (2 * 0.5 * 12.5 ** 3) / 12,
      plates = (2 * 22.5 * 0.5 ** 3) / 12;
    ok('Скользкие швы: стенки и полки порознь', near(sec(1e-9).I, webs + plates, 1e-6), f(sec(1e-9).I, 1) + ' м⁴');

    /* числа плана, раздел 5.2 */
    const rig = mass => ({ ...make({}), mass: mass * 1000, kg: 6, rho: 1000, d: { ...G, tank: 0 } });
    for (const [m, T, gm, tr] of [
      [7000, 2.3, 13.5, 4.7],
      [12000, 4.0, 6.7, 6.6],
      [20500, 6.75, 3.6, 9.0],
    ]) {
      const s = Hydro.still(rig(m));
      ok(
        'План: масса ' + f(m) + ' т',
        near(s.T, T, 0.02) && near(s.gm, gm, 0.02) && near(s.period, tr, 0.02),
        'осадка ' + f(s.T, 2) + ', высота ' + f(s.gm, 1) + ', период ' + f(s.period, 1)
      );
    }
    const heavy = rig(20500);
    heavy.line = new Float64Array(72).fill(20.5e6 / 135);
    for (const [hw, M, q2, q4] of [
      [3, 306, 0.3, 0.16],
      [5, 509, 0.49, 0.26],
      [8, 814, 0.79, 0.42],
    ]) {
      const p = Hydro.poised(heavy, 135, hw, 1, false),
        m = Math.max(...Array.from(p.M, Math.abs)) / 1e6,
        v = Math.max(...Array.from(p.V, Math.abs)) / 1e6;
      const flow = nw => {
        const c = Hull.section({ b: 22.5, H: 13.5, tb: 0.5, ts: 0.5, tr: 0.5, nw, gb: 1, gr: 1 });
        return (v * c.Q(c.na)) / c.I / nw;
      };
      ok(
        'План: волна ' + hw + ' м',
        near(m, M, 0.01) && near(flow(2), q2, 0.03) && near(flow(4), q4, 0.03),
        'момент ' + f(m) + ', сдвиг ' + f(flow(2), 2) + ' и ' + f(flow(4), 2)
      );
    }

    /* течь */
    ok(
      'Течь растёт как куб щели',
      near(Seams.flow(0.04, 3.5, 0.5) / Seams.flow(0.02, 3.5, 0.5), 8, 0.02),
      f(Seams.flow(0.04, 3.5, 0.5) / Seams.flow(0.02, 3.5, 0.5), 2)
    );
    ok(
      'Один процент швов по 0,1 мм — около 3 м³/ч',
      near(Seams.flow(0.1, 3.5, 0.5) * 143.25 * 3600, 2.95, 0.05),
      f(Seams.flow(0.1, 3.5, 0.5) * 143.25 * 3600, 2)
    );

    /* поверка на настоящем судне */
    const W = Design.preset('wyoming'),
      wy = Sim.run(Hull.build(W), 48, 360);
    ok(
      '«Вайоминг» в волну 4 м течёт, но держится на насосах',
      wy.leakIn > 5 && wy.leakIn < 300 && !wy.event,
      f(wy.leakIn) + ' м³/ч, ' + (wy.event || 'цела')
    );
    const river = Sim.run(Hull.build(Design.preset('river')), 24, 360);
    ok('Речная ладья суха', river.leakIn < 0.2 && !river.event, f(river.leakIn, 3) + ' м³/ч');

    /* игра */
    const weak = Sim.run(Hull.build(Design.preset('genesis')), 24, 360);
    ok(
      'Первый счёт на шипах не выдерживает',
      weak.event === 'broken' || weak.leakIn > 100,
      weak.event || f(weak.leakIn)
    );
    const strong = Sim.run(
      make({
        joint: 'key',
        per: 5,
        inner: 2,
        side: 50,
        bottom: 50,
        roof: 30,
        cloth: 'yes',
        pitchOut: 2,
        pitchIn: 2,
        ballast: 3000,
        diag: 'wood',
        work: 95,
      }),
      72,
      360
    );
    ok(
      'Верный проект тех же размеров остаётся сухим',
      !strong.event && strong.leakIn < 6,
      f(strong.leakIn, 2) + ' м³/ч'
    );

    /* повторяемость и код */
    const a = Sim.run(make({ waveMode: 'storm' }), 6, 360),
      b = Sim.run(make({ waveMode: 'storm' }), 6, 360);
    ok('Одно зерно — один исход', a.taken === b.taken && a.zk === b.zk, a.taken);
    for (const p of Design.PRESETS) {
      const d = Design.preset(p.id),
        e = Design.decode(Design.encode(d));
      ok('Код туда и обратно: ' + p.name, JSON.stringify(d) === JSON.stringify(e), Design.encode(d).length + ' знаков');
    }
    ok(
      'Испорченный код отвергается',
      Design.decode('a1.zz-1') === null && Design.decode('<b>') === null && Design.decode('') === null,
      'да'
    );

    /* края области: ни одного нечисла */
    const rnd = Rng.make(42);
    let bad = 0,
      worst = '';
    for (let n = 0; n < 150; n++) {
      const raw = {};
      for (const p of Design.PARAMS)
        raw[p.key] = p.options
          ? Object.keys(p.options)[Math.floor(rnd() * Object.keys(p.options).length)]
          : rnd() < 0.3
            ? p.min
            : rnd() < 0.4
              ? p.max
              : p.min + rnd() * (p.max - p.min);
      const s = Sim.run(Hull.build(Design.normalize(raw)), 3, 720);
      if (![s.zk, s.trim, s.roll, s.leakIn, s.slipMax, s.sag, s.sigma].every(isFinite)) {
        bad++;
        worst = Design.encode(s.h.d);
      }
    }
    ok('150 случайных корпусов без нечисел', bad === 0, bad + ' ' + worst);

    /* быстрая модель моря против подробной: одинаковый износ смолы за шторм */
    for (const [o, hs, L] of [
      [{ joint: 'key', per: 3, inner: 1 }, 4, 120],
      [{ joint: 'key', per: 3, inner: 1 }, 3.5, 90],
      [{ joint: 'key', per: 3, inner: 1, side: 40 }, 4, 150],
    ]) {
      const d = Design.normalize({ ...G, ...o, waveMode: 'storm', waveH: hs, waveL: L }),
        lost = s => s.cells.pitch.reduce((q, v) => q + 1 - v, 0);
      let slow = 0;
      for (let k = 0; k < 8; k++) {
        const s = Sim.create(Hull.build(d));
        s.spec = Hydro.spectrum({ ...d, seed: 50 + k });
        for (let i = 0; i < 10800; i++) Sim.step(s, 1 / 30, 60);
        slow += lost(s) / 8;
      }
      const q = Sim.create(Hull.build(d));
      Voyage.swift(q, { hs, L, dir: d.waveDir }, 6, 0);
      ok(
        'Быстрое море сходится с подробным (20 %): волна ' + f(hs, 1) + ' м, длина ' + L,
        near(lost(q), slow, 0.2),
        f(lost(q), 1) + ' против ' + f(slow, 1)
      );
    }

    {
      const d = Design.normalize({
        ...G,
        joint: 'key',
        per: 3,
        inner: 1,
        waveMode: 'storm',
        waveH: 5,
        waveL: 120,
        bail: 0,
      });
      let slow = 0;
      for (let k = 0; k < 6; k++) {
        const s = Sim.create(Hull.build(d));
        s.spec = Hydro.spectrum({ ...d, seed: 50 + k });
        for (let i = 0; i < 21600; i++) Sim.step(s, 1 / 30, 120);
        slow += s.taken / 6;
      }
      const q = Sim.create(Hull.build(d));
      Voyage.sail(q, { hs: 5, L: 120, dir: d.waveDir }, 24, 0);
      ok(
        'И воды за сутки шторма впускает столько же (25 %)',
        near(q.taken, slow, 0.25),
        f(q.taken) + ' против ' + f(slow) + ' м³'
      );
    }

    /* стройка */
    const one = Bots.play(11, 'careful', false).g,
      two = Bots.play(11, 'careful', false).g;
    ok('Стройка повторяется по зерну', JSON.stringify(one) === JSON.stringify(two), one.day + ' дней');
    ok('Корпус строится от киля до крыши', Bots.play(3, 'careful', false).closed, 'закрыт');
    ok(
      'Запас и склад не уходят в минус',
      one.lots.every(l => l.v >= 0) && one.pitch >= 0 && one.iron >= 0,
      f(one.pitch, 1) + ' т смолы'
    );
    const half = Yard.create(5);
    for (let i = 0; i < 700; i++) {
      Yard.step(half);
      if (half.pending) Bots.decide(half, Bots.KINDS.careful);
    }
    const twin = JSON.parse(JSON.stringify(half));
    for (const g of [half, twin])
      for (let i = 0; i < 400; i++) {
        Yard.step(g);
        if (g.pending) Bots.decide(g, Bots.KINDS.careful);
      }
    ok('Сохранённая партия продолжается так же', JSON.stringify(half) === JSON.stringify(twin), 'день ' + half.day);
    let shown = 0,
      broke = '';
    for (const e of Happenings.LIST) {
      const base = Yard.create(9);
      base.hay = 300;
      base.marks.songs = 1;
      base.iron = 6;
      base.judge = 'me';
      const ctx = e.id === 'logs' ? e.ctx(base) : e.ctx ? { crew: base.crews[1].id, man: base.crews[1].names[1] } : {};
      try {
        const probe = JSON.parse(JSON.stringify(base));
        probe.pending = { id: e.id, ctx, step: 'choice' };
        const v = Happenings.view(probe);
        if (!v.text.length || !v.choices.some(c => c.ok)) throw new Error('нет выбора');
        v.choices.forEach((c, i) => {
          const g = JSON.parse(JSON.stringify(base));
          g.pending = { id: e.id, ctx, step: 'choice' };
          if (c.ok && !Happenings.choose(g, i)) throw new Error('не выбирается');
          shown++;
        });
      } catch (x) {
        broke = e.id + ': ' + x.message;
      }
    }
    ok('Все случаи на стройке исполняются', !broke, broke || shown + ' ответов');

    /* вода */
    Bots.finish(one, Bots.KINDS.careful, 70);
    Voyage.freeze(one);
    const copy = JSON.parse(JSON.stringify(one));
    for (const g of [one, copy]) Bots.finish(g, Bots.KINDS.careful);
    ok(
      'Плавание продолжается из сохранения',
      one.outcome &&
        copy.outcome &&
        one.outcome.hull === copy.outcome.hull &&
        near(one.outcome.taken, copy.outcome.taken, 0.02),
      one.outcome.hull + ', ' + f(one.outcome.taken) + ' и ' + f(copy.outcome.taken) + ' м³'
    );
    const ends = new Set();
    for (let i = 1; i <= 3; i++) for (const k of ['careful', 'hasty', 'miser', 'fort']) ends.add(Bots.play(i, k).hull);
    ok(
      'Исходы: встретились за 12 партий',
      ends.has('late') && (ends.has('broken') || ends.has('sunk')) && (ends.has('dry') || ends.has('buckets')),
      [...ends].join(', ')
    );

    /* повесть: каждая сцена, каждый ответ, каждая формулировка */
    const wide = Bots.play(3, 'flatter', false).g,
      plainGame = Bots.play(3, 'honest', false).g;
    let steps = 0,
      words = 0,
      fail = '';
    for (const [k, base] of [
      ['льстец', wide],
      ['честный', plainGame],
    ])
      for (const sc of Story.LIST) {
        if (sc.id === 'own' && !base.cells.some(c => c && c.crew === base.seventh.crew)) continue;
        const at = () => {
          const g = JSON.parse(JSON.stringify(base));
          g.pending = null;
          if (sc.act === 6) {
            Voyage.start(g);
            g.sea.day = sc.sea;
          }
          Story.open(g, sc.id);
          return g;
        };
        try {
          const g0 = at(),
            v = Happenings.view(g0);
          if (k === 'льстец') words += v.text.join(' ').split(/\s+/).length;
          if (!v.choices.some(c => c.ok)) throw new Error('тупик');
          v.choices.forEach((c, i) => {
            if (!c.ok) return;
            const g1 = at();
            Happenings.choose(g1, i);
            steps++;
            if (!g1.pending || g1.pending.step !== 'record') return;
            const w = Happenings.view(g1);
            if (/undefined|NaN|null/.test(JSON.stringify([v.text, w]))) throw new Error('дыра в тексте');
            if (k === 'льстец') words += [...w.text, ...w.choices.map(x => x.text)].join(' ').split(/\s+/).length;
            w.choices.forEach((x, n) => {
              const g2 = at();
              Happenings.choose(g2, i);
              if (!Happenings.choose(g2, n)) throw new Error('ответ ' + n + ' не принят');
              steps++;
            });
          });
        } catch (x) {
          fail = sc.id + ' (' + k + '): ' + x.message;
        }
      }
    ok(
      'Все сцены исполняются до конца',
      !fail,
      fail || Story.LIST.length + ' сцен, ' + steps + ' путей, ' + words + ' слов'
    );
    const finals = new Set(),
      base = { marks: {}, hon: { t: 9, s: 0, l: 0, n: 0, q: 0 }, gone: [], log: [], seventh: null };
    for (const hull of ['late', 'broken', 'sunk', 'capsized', 'barn', 'drowned', 'buckets', 'dry'])
      for (const marks of [{}, { names: 1 }, { erased: 1 }, { askedNoah: 1, taught: 1, truth: 1 }]) {
        const g = { ...base, marks, outcome: { hull, kinds: 60, of: 61 } };
        if (marks.askedNoah) {
          g.hon = { ...g.hon, n: 9 };
          g.seventh = { name: 'Уц' };
          g.log = [{ kind: 'n', text: 'Уц' }];
        }
        const e = Story.ending(g);
        finals.add(e.final);
        if (!Story.EPILOGUE[e.final] || !Story.PEOPLE[e.people] || !Story.BOOK[e.book]) fail = e.final;
      }
    ok(
      'Все одиннадцать финалов достижимы и имеют текст',
      finals.size === Object.keys(Story.FINALS).length && !fail,
      [...finals].join(', ')
    );
    ok(
      'От 60 до 92 остановок за партию',
      (() => {
        const r = Bots.play(4, 'careful');
        return r.stops >= 60 && r.stops <= 92;
      })(),
      'проверено на осторожном'
    );
    return out;
  },
};

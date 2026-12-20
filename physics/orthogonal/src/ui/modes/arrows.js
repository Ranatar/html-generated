// «Две стрелы»: вещество с противоположными стрелами времени — кольца Каца с условиями в начале и в конце.
import { fx, tn } from '../tex.js';
import { h, seg, slider, facts, fmt } from '../dom.js';
import { instrument, canvasIn, rafThrottle } from '../layout.js';
import { themeColors } from '../../render/plane.js';
import { SvgContext } from '../../render/svgctx.js';
import { fitCanvas, frame, curve, label } from '../chart.js';
import * as K from '../../core/arrows.js';
import * as B from '../../core/bvp.js';
import * as G from '../../core/gasbvp.js';
import { rng } from '../../core/sky.js';
import { merge } from '../state.js';

/* global __GAS_WORKER_SRC__ */

const DEF = { sub: 'kac', N: 240, mu: 0.08, g: 0.002, T: 80, cond: 'AB', t: 0, seed: 1, fT: 12, fn: -3, fd: 'pulses', ge: -3.5, gT: 3, gt: 0, gw: 1 };
const FN = 256, FL = 64, FNT = 150;

export function createArrows(ctx) {
  const L = instrument('arrows');
  let st = { ...DEF };
  const canvas = canvasIn(L.stage);
  let svgOver = null, model = null, raf = 0, playing = false, field = null, gas = null;
  const redraw = rafThrottle(() => { draw(); passport(); });
  const rebuild = () => { model = null; redraw(); ctx.onState(); };
  const refield = () => { field = null; redraw(); ctx.onState(); };
  function buildField() {
    const R = rng(st.seed * 31 + 5), eps = Math.pow(10, st.fn);
    let a0, aT;
    if (st.fd === 'pulses') {
      a0 = B.packet(FN, FL, FL * 0.3, 1.6, 0.6); aT = B.packet(FN, FL, FL * 0.7, 1.6, 0.6, -1);
    } else { a0 = B.packet(FN, FL, FL * 0.5, 1.6, 0.6); aT = B.noise(FN, R, 0.5); }
    // неточность данных: мелкий шум в обоих концах
    for (let i = 0; i < FN; i++) { a0[i] += eps * (2 * R() - 1); aT[i] += eps * (2 * R() - 1); }
    field = { o: B.solve(1, a0, aT, FL, st.fT, FNT), u: B.solve(-1, a0, aT, FL, st.fT, FNT) };
  }
  const getField = () => { if (!field) buildField(); return field; };

  function build() {
    const R = rng(st.seed * 2654435761 % 2147483647 + 7);
    const rg = K.makeRings(st.N, st.mu, st.g, R);
    const tr = K.trajectories(rg, st.T);
    const sol = K.solve(tr, st.N, st.cond, R);
    model = { rg, tr, sol, ser: K.series(tr, sol.c0, st.N) };
  }
  const get = () => { if (!model) build(); return model; };

  const subSeg = seg([['kac', 'кольца Каца'], ['field', 'поле с условиями в прошлом и будущем'], ['gas', 'газ в хаотическом бильярде'], ['gasmap', 'карта сходимости']], st.sub, (v) => { st.sub = v; stop(); sync(); redraw(); ctx.onState(); });
  const fdSeg = seg([['pulses', 'порядок в начале и в конце'], ['noise', 'порядок в начале, хаос в конце']], st.fd, (v) => { st.fd = v; refield(); });
  const fsl = {
    fT: slider({ label: 'Длина истории T (в $1/\\omega_{m}$)', min: 2, max: 40, step: 0.01, value: st.fT, show: (v) => fmt(v, 2), onInput: (v) => { st.fT = v; refield(); } }),
    fn: slider({ label: 'Неточность данных (логарифм)', min: -8, max: 0, step: 0.1, value: st.fn, show: (u) => '10^' + fmt(u, 1), onInput: (v) => { st.fn = v; refield(); } }),
  };
  const gsl = {
    ge: slider({ label: 'Связь газов $\\varepsilon$ (логарифм)', min: -6, max: -1, step: 0.1, value: st.ge, show: (u) => '10^' + fmt(u, 1), onInput: (v) => { st.ge = v; gas = null; redraw(); ctx.onState(); } }),
    gT: slider({ label: 'Длина истории T', min: 0.5, max: 6, step: 0.1, value: st.gT, show: (v) => fmt(v, 1), onInput: (v) => { st.gT = v; gas = null; redraw(); ctx.onState(); } }),
    gw: slider({ label: 'Смягчение приближений ω (1 — без смягчения)', min: 0.1, max: 1, step: 0.05, value: st.gw, show: (v) => fmt(v, 2), onInput: (v) => { st.gw = v; gas = null; gmap = null; redraw(); ctx.onState(); } }),
    gt: slider({ label: 'Момент (доля истории)', min: 0, max: 1, step: 0.01, value: st.gt, show: (v) => fmt(v * 100, 0) + ' %', onInput: (v) => { st.gt = v; redraw(); ctx.onState(); } }),
  };
  const condSeg = seg([['A', 'порядок только в начале (A)'], ['B', 'только в конце (B)'], ['AB', 'оба условия']], st.cond, (v) => { st.cond = v; rebuild(); });
  const sl = {
    N: slider({ label: 'Шаров на кольце N', min: 60, max: 400, step: 10, value: st.N, show: (v) => String(v), onInput: (v) => { st.N = v; rebuild(); } }),
    mu: slider({ label: 'Доля меток $\\mu$ (перекрашивают шар)', min: 0.01, max: 0.5, step: 0.005, value: st.mu, show: (v) => fmt(v, 3), onInput: (v) => { st.mu = v; rebuild(); } }),
    g: slider({ label: 'Связь колец: доля мостов g', min: 0, max: 0.1, step: 0.0005, value: st.g, show: (v) => fmt(v, 4), onInput: (v) => { st.g = v; rebuild(); } }),
    T: slider({ label: 'Длина истории T (тактов)', min: 10, max: 200, step: 1, value: st.T, show: (v) => String(v), onInput: (v) => { st.T = v; st.t = Math.min(st.t, v); sl.t.querySelector('input').max = String(v); rebuild(); } }),
    t: slider({ label: 'Момент t', min: 0, max: st.T, step: 1, value: st.t, show: (v) => String(v), onInput: (v) => { st.t = v; redraw(); ctx.onState(); } }),
  };
  const playBtn = h('button', { class: 'btn', onclick: () => (playing ? stop() : play()) }, '▶ прокрутить');
  const againBtn = h('button', { class: 'btn', onclick: () => { st.seed = (st.seed * 48271) % 2147483647; rebuild(); } }, '⟳ другие кольца');
  const presetBox = h('div', { class: 'presets' });
  const PRE = [
    ['Одна стрела', { cond: 'A', g: 0.01 }],
    ['Две стрелы, слабая связь', { cond: 'AB', g: 0.001 }],
    ['Две стрелы, сильная связь', { cond: 'AB', g: 0.05 }],
    ['Без связи', { cond: 'AB', g: 0 }],
  ];
  for (const [t, p] of PRE) presetBox.append(h('button', { onclick: () => { Object.assign(st, p); pushControls(); rebuild(); } }, t));
  L.left.append(
    h('h2', null, 'Две стрелы'),
    h('p', { class: 'lede' }, 'Стрела времени — не геометрия, а граничное условие: порядок задан с одной стороны истории. Здесь у системы A порядок в начале, у системы B — в конце, и они обмениваются шарами. Можно ли выполнить оба условия сразу?'),
    subSeg, presetBox, condSeg, sl.g, sl.mu, sl.T, sl.N, sl.t, h('div', { class: 'row' }, playBtn, againBtn), fdSeg, fsl.fT, fsl.fn, gsl.ge, gsl.gT, gsl.gw, gsl.gt,
  );
  const kacEls = [presetBox, condSeg, sl.g, sl.mu, sl.T, sl.N, sl.t, playBtn.parentNode], fieldEls = [fdSeg, fsl.fT, fsl.fn], gasEls = [gsl.ge, gsl.gT, gsl.gt], gasAll = [gsl.gw];
  function sync() {
    subSeg.set(st.sub);
    for (const e of kacEls) e.hidden = st.sub !== 'kac';
    for (const e of fieldEls) e.hidden = st.sub !== 'field';
    for (const e of gasEls) e.hidden = st.sub !== 'gas';
    for (const e of gasAll) e.hidden = st.sub !== 'gas' && st.sub !== 'gasmap';
    if (st.sub === 'gasmap') { L.note.textContent = 'Где история с двумя стрелами находится. Клетки — связь ε (по горизонтали, логарифм) и длина истории T (по вертикали): зелёные — приближения сошлись (светлее — быстрее), красные — нет. Пунктир — где ε, умноженное на раздувание малого возмущения за T, равно 1.'; startMap(); return; }
    if (st.sub === 'gas') { L.note.textContent = 'Два газа в квадрате с круглым препятствием (бильярд Синая — хаотичен). Газ A (золото) собран в левом нижнем углу в начале истории, газ B (зелёный) — в правом верхнем в конце. Газы слабо отталкивают друг друга. Историю ищут последовательными приближениями; справа — энтропия обоих газов и невязка по итерациям.'; return; }
    L.note.textContent = st.sub === 'kac' ? '' : 'Поле ψ(t, x) на отрезке времени [0, T] (по вертикали, время вверх) и по кругу x (по горизонтали): данные заданы внизу (в начале) и вверху (в конце). Слева — ортогональный мир, справа — наш. Внизу — во сколько раз решение усиливает неточность данных в каждой гармонике.';
  }
  function pushControls() { subSeg.set(st.sub); fdSeg.set(st.fd); for (const k of Object.keys(fsl)) fsl[k].set(st[k]); for (const k of Object.keys(gsl)) gsl[k].set(st[k]); condSeg.set(st.cond); sl.t.querySelector('input').max = String(st.T); for (const k of Object.keys(sl)) sl[k].set(st[k]); }

  function play() {
    playing = true; playBtn.textContent = '❚❚ стоп';
    if (st.t >= st.T) st.t = 0;
    let last = 0;
    const step = (ts) => {
      if (!playing) return;
      if (ts - last > 60) { last = ts; st.t++; sl.t.set(st.t); draw(); if (st.t >= st.T) { stop(); passport(); ctx.onState(); return; } }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function stop() { playing = false; cancelAnimationFrame(raf); playBtn.textContent = '▶ прокрутить'; }

  function draw() {
    const { g, W, H } = fitCanvas(canvas, svgOver), T = themeColors();
    g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
    if (st.sub === 'field') { drawField(g, T, W, H); return; }
    if (st.sub === 'gas') { drawGas(g, T, W, H); return; }
    if (st.sub === 'gasmap') { drawMap(g, T, W, H); return; }
    const M = get(), N = st.N, t = Math.min(st.t, st.T);
    // кольца
    const cx = W * 0.27, cy = H * 0.5, Ro = Math.min(W * 0.24, H * 0.42), Ri = Ro * 0.72;
    const at = (r, s) => { const a = -Math.PI / 2 + 2 * Math.PI * s / N; const rr = r ? Ri : Ro; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; };
    // мосты и метки (на рёбрах s → s+1)
    for (let s = 0; s < N; s++) {
      const mid = s + 0.5;
      if (M.rg.br[s]) { const p0 = at(0, mid), p1 = at(1, mid); g.strokeStyle = T.accent; g.lineWidth = 1.5; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke(); }
      for (const r of [0, 1]) if ((r ? M.rg.mB : M.rg.mA)[s]) { const p = at(r, mid), q = p; const ang = -Math.PI / 2 + 2 * Math.PI * mid / N; g.strokeStyle = T.dim; g.lineWidth = 1; g.beginPath(); g.moveTo(p[0] - 4 * Math.cos(ang), p[1] - 4 * Math.sin(ang)); g.lineTo(q[0] + 4 * Math.cos(ang), q[1] + 4 * Math.sin(ang)); g.stroke(); }
    }
    const rad = Math.max(1.5, Math.min(4, Math.PI * Ri / N * 0.8));
    const ring = M.tr.ring[t], site = M.tr.site[t], par = M.tr.par[t];
    for (let b = 0; b < 2 * N; b++) {
      const white = (M.sol.c0[b] ^ par[b]) === 0;
      const p = at(ring[b], site[b]);
      g.fillStyle = white ? T.ink : T.bg; g.strokeStyle = T.line; g.lineWidth = 0.8;
      g.beginPath(); g.arc(p[0], p[1], rad, 0, 2 * Math.PI); g.fill(); g.stroke();
    }
    label(g, T, 'A — внешнее кольцо', 14, 22, T.ortho);
    label(g, T, 'B — внутреннее', 14, 40, T.ok);
    label(g, T, 't = ' + t + ' из ' + st.T, cx - 30, cy + 4);
    // график порядка: энтропия на шар
    const box = { x: W * 0.56, y: 40, w: W * 0.41, h: H - 110 };
    const { X, Y } = frame(g, T, box, [0, st.T], [0, 1], 'такт t', 'энтропия на шар H (бит); 0 — порядок, 1 — хаос',
      [[0, '0'], [st.T, String(st.T)]], [[0, '0'], [0.5, '0,5'], [1, '1']]);
    curve(g, M.ser.map((q) => [X(q.t), Y(q.HA)]), T.ortho, 2.2);
    curve(g, M.ser.map((q) => [X(q.t), Y(q.HB)]), T.ok, 2.2);
    g.strokeStyle = T.accent; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(X(t), box.y); g.lineTo(X(t), box.y + box.h); g.stroke(); g.setLineDash([]);
    label(g, T, 'A', X(1) + 4, Y(M.ser[0].HA) + (M.ser[0].HA < 0.5 ? -6 : 16), T.ortho);
    label(g, T, 'B', X(st.T) - 14, Y(M.ser[st.T].HB) + (M.ser[st.T].HB < 0.5 ? -6 : 16), T.ok);
  }

  function rgbOf(css) {
    const m = /#([0-9a-f]{6})/i.exec(css); if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
    const r = /rgba?\(([^)]+)\)/.exec(css); if (r) return r[1].split(',').slice(0, 3).map(Number);
    return [200, 200, 200];
  }
  function heat(g, T, rows, x, y, w, hgt, scale) {
    const nt = rows.length, n = rows[0].length, c = document.createElement('canvas'); c.width = n; c.height = nt;
    const cg = c.getContext('2d'), img = cg.createImageData(n, nt), bg = rgbOf(T.bg), pos = rgbOf(T.ortho), neg = rgbOf(T.ours);
    for (let it = 0; it < nt; it++) {
      const row = rows[it], yy = nt - 1 - it;
      for (let i = 0; i < n; i++) {
        const v = Math.max(-1, Math.min(1, row[i] / scale)), a = Math.abs(v), col = v >= 0 ? pos : neg, o = 4 * (yy * n + i);
        img.data[o] = bg[0] + (col[0] - bg[0]) * a; img.data[o + 1] = bg[1] + (col[1] - bg[1]) * a; img.data[o + 2] = bg[2] + (col[2] - bg[2]) * a; img.data[o + 3] = 255;
      }
    }
    cg.putImageData(img, 0, 0);
    g.drawImage(c, x, y, w, hgt);
    g.strokeStyle = T.axis; g.lineWidth = 1; g.strokeRect(x, y, w, hgt);
  }
  function drawField(g, T, W, H) {
    const F = getField();
    const pw = (W - 120) / 2, ph = (H - 70) * 0.6;
    const scale = 1;
    heat(g, T, F.o.rows, 50, 34, pw, ph, scale);
    heat(g, T, F.u.rows, 90 + pw, 34, pw, ph, scale);
    label(g, T, 'ортогональный мир: ∂²ₜψ + ∂²ₓψ + ω²ₘψ = 0', 50, 24, T.ortho);
    label(g, T, 'наш мир: ∂²ₜψ − ∂²ₓψ + ω²ₘψ = 0', 90 + pw, 24, T.ours);
    for (const x0 of [50, 90 + pw]) { label(g, T, 't = 0 (данные)', x0, 34 + ph + 16); label(g, T, 't = T (данные)', x0 + pw - 88, 30); }
    // множители по гармоникам
    const box = { x: 70, y: 34 + ph + 50, w: W - 100, h: H - (34 + ph + 50) - 40 };
    const ks = [], ao = [], au = [];
    for (let j = 0; j <= FN / 2; j++) { const k = 2 * Math.PI * j / FL; ks.push(k); ao.push(F.o.laws[j].amp); au.push(F.u.laws[j].amp); }
    const kmax = ks[ks.length - 1];
    const { X, Y } = frame(g, T, box, [0, kmax], [0.5, 1e6], 'волновое число k (в ω_m)', 'усиление неточности 1/|sin νT| (log)', [[0, '0'], [1, 'ω_m'], [5, '5'], [10, '10']], [[1, '1'], [1e3, '10³'], [1e6, '10⁶']], { y: true });
    const bar = (arr, col, dx) => { g.fillStyle = col; arr.forEach((a, j) => { const yv = Math.min(1e6, Math.max(0.5, a)); g.fillRect(X(ks[j]) + dx, Y(yv), 2, Y(0.5) - Y(yv)); }); };
    bar(au, T.ours, 1); bar(ao, T.ortho, -2);
    g.strokeStyle = T.accent; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(X(1), box.y); g.lineTo(X(1), box.y + box.h); g.stroke(); g.setLineDash([]);
  }

  function passport() {
    if (st.sub === 'field') { passportField(); return; }
    if (st.sub === 'gas') { passportGas(); return; }
    if (st.sub === 'gasmap') { passportMap(); return; }
    const M = get(), s0 = M.ser[0], sT = M.ser[st.T], N = st.N;
    const kids = [h('h2', null, 'Паспорт'),
      facts([['условия', { A: 'A упорядочено при $t = 0$', B: 'B упорядочено при $t = T$', AB: 'A при $t = 0$ и B при $t = T$' }[st.cond]],
        ['A: белых при $t = 0$', fmt(s0.A * 100, 1) + ' %', 'ortho'], ['A: белых при $t = T$', fmt(sT.A * 100, 1) + ' %'],
        ['B: белых при $t = 0$', fmt(s0.B * 100, 1) + ' %'], ['B: белых при $t = T$', fmt(sT.B * 100, 1) + ' %', 'ok'],
        ['мостов между кольцами', String(M.rg.br.reduce((x, y) => x + y, 0))],
        st.cond === 'AB' ? ['шаров под двумя условиями', String(M.sol.both)] : null,
        st.cond === 'AB' ? ['из них в конфликте', String(M.sol.conflicts) + ' (ожидается ≈ ' + fmt(K.expectedConflicts(st.g, st.T) * N, 0) + ')', M.sol.conflicts ? 'warn' : 'ok'] : null,
        ['время забывания $1/(2\\mu)$', fmt(1 / (2 * st.mu), 1) + ' тактов']]),
      fx(String.raw`\text{без мостов: } w(t) = \tfrac12\bigl(1 + (1-2\mu)^t\bigr)`, String.raw`\text{конфликт: шар начал в A, кончил в B, перекрасившись нечётное число раз}`),
      h('div', { class: 'explain' },
        h('p', null, 'Динамика колец обратима: по состоянию в любой момент восстанавливается вся история в обе стороны. Стрелу задаёт только условие — с какой стороны истории назначен порядок. У A энтропия растёт от начала, у B — убывает к концу: для обитателя B его время течёт справа налево.'),
        h('p', null, 'Траектории шаров от цветов не зависят, поэтому цвет каждого шара — один бит, а условия — уравнения на этот бит. Шар, перешедший из A в B, несёт оба условия; если по дороге он перекрасился нечётное число раз, их не выполнить вместе. Без связи конфликтов нет: две стрелы живут рядом, не мешая. При слабой связи конфликтов мало — стрелы сосуществуют. При сильной обе стрелы стираются: порядок A в начале и порядок B в конце не могут быть выполнены одной историей.'),
        h('p', null, 'Шульман показал, что при слабой связи стрелы уживаются; Це возражал, что для сильно перемешанного вещества — нет. Модель показывает обе области. Для мира Игана: обращённые звёзды и их свет — слабая связь, и она возможна; тесное смешение вещества двух стрел — сильная, и такой истории может просто не найтись.')),
      h('p', { class: 'model' }, 'Модель: кольца Каца с двувременными граничными условиями. Постановка — Л. Шульман, «Opposite thermodynamic arrows of time» (1999; у него — связанные «отображения кота»). Выбор истории равновероятен среди всех, удовлетворяющих условиям; конфликтный бит выполняет одно условие из двух наугад.')];
    L.right.replaceChildren(...kids);
  }

  function getGas() { if (!gas) gas = G.solveTwoArrows({ eps: Math.pow(10, st.ge), T: st.gT, relax: st.gw, R: rng(st.seed * 97 + 3) }); return gas; }
  // карта сходимости — считается порциями
  const EPS = [-6, -5, -4, -3.5, -3, -2.5, -2, -1].map((u) => Math.pow(10, u)), TS = [0.5, 1, 1.5, 2, 3, 4, 5, 6];
  let gmap = null;
  // Клетки независимы, поэтому считаются параллельно в нескольких рабочих потоках (по ядру на поток, но не больше
  // четырёх и не все ядра). Видеокарта здесь не годится: поиск сходится до невязки 10⁻⁹, а хаос бильярда раздувает
  // ошибку округления float32 (10⁻⁷) за доли единицы времени. Без потоков — порциями на странице, как прежде.
  let mapWorkers = null, mapJob = 0;
  function mapPool() {
    if (mapWorkers !== null) return mapWorkers;
    mapWorkers = [];
    try {
      const src = typeof __GAS_WORKER_SRC__ !== 'undefined' ? __GAS_WORKER_SRC__ : '';
      if (!src || typeof Worker === 'undefined') return mapWorkers;
      const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      const k = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
      for (let q = 0; q < k; q++) mapWorkers.push(new Worker(url));
    } catch (e) { mapWorkers = []; }
    return mapWorkers;
  }
  function startMapWorkers(pool) {
    const job = ++mapJob, todo = [];
    for (let j = TS.length - 1; j >= 0; j--) for (let i = 0; i < EPS.length; i++) todo.push({ i, j }); // длинные истории — первыми
    const my = { cells: [], done: false, threads: pool.length, pump: () => {} };
    let failed = false;
    const feed = (w) => { const c = todo.shift(); if (c) w.postMessage({ job, i: c.i, j: c.j, eps: EPS[c.i], T: TS[c.j], relax: st.gw, seed: 1, n: 24, iters: 25 }); };
    for (const w of pool) {
      w.onmessage = (e) => {
        if (e.data.job !== job || gmap !== my) return;
        my.cells.push(e.data); feed(w);
        if (my.cells.length === EPS.length * TS.length) my.done = true;
        if (!L.el.hidden && st.sub === 'gasmap') { draw(); passport(); }
      };
      w.onerror = () => { if (failed || gmap !== my) return; failed = true; for (const x of pool) x.terminate(); mapWorkers = []; gmap = null; startMap(); };
      feed(w);
    }
    gmap = my;
  }
  function startMap() {
    if (gmap) { if (!gmap.done) requestAnimationFrame(gmap.pump); return; }
    const pool = mapPool();
    if (pool.length) { startMapWorkers(pool); return; }
    const my = { cells: [], gen: G.convergenceMap({ epsList: EPS, TList: TS, relax: st.gw, rngOf: (sd) => rng(sd * 97 + 3) }), done: false, threads: 0 };
    my.pump = () => {
      if (gmap !== my || L.el.hidden || st.sub !== 'gasmap') return;
      const t0 = performance.now();
      while (performance.now() - t0 < 60) { const r = my.gen.next(); if (r.done) { my.done = true; break; } my.cells.push(r.value); }
      draw(); passport();
      if (!my.done) requestAnimationFrame(my.pump);
    };
    gmap = my; requestAnimationFrame(my.pump);
  }
  function drawMap(g, T, W, H) {
    startMap();
    const box = { x: 80, y: 40, w: W - 130, h: H - 110 };
    const { X, Y } = frame(g, T, box, [-0.5, EPS.length - 0.5], [-0.5, TS.length - 0.5], 'связь ε', 'длина истории T',
      EPS.map((e, i) => [i, '10^' + fmt(Math.log10(e), 1)]), TS.map((t, j) => [j, fmt(t, 1)]));
    const cw = box.w / EPS.length, ch = box.h / TS.length;
    for (const c of gmap ? gmap.cells : []) {
      const x = X(c.i) - cw / 2, y = Y(c.j) - ch / 2;
      g.fillStyle = c.converged ? T.ok : T.warn; g.globalAlpha = c.converged ? 0.9 - 0.6 * c.iters / 25 : 0.6;
      g.fillRect(x + 1, y + 1, cw - 2, ch - 2); g.globalAlpha = 1;
      label(g, T, c.converged ? String(c.iters) : '—', x + cw / 2 - 6, y + ch / 2 + 4, T.ink);
    }
    // ε·раздувание(T) = 1
    if (gmap) {
      const pts = [];
      TS.forEach((t, j) => { const row = gmap.cells.filter((c) => c.j === j); if (!row.length) return; const gr = Math.exp(row.reduce((s2, c) => s2 + Math.log(Math.max(1, c.grow)), 0) / row.length); const u = -Math.log10(gr); const xi = interpIdx(u); if (xi !== null) pts.push([X(xi), Y(j)]); });
      curve(g, pts, T.accent, 2, [6, 4]);
    }
  }
  function interpIdx(u) { const L2 = EPS.map((e) => Math.log10(e)); if (u <= L2[0]) return -0.5; if (u >= L2[L2.length - 1]) return L2.length - 0.5; for (let i = 0; i < L2.length - 1; i++) if (u >= L2[i] && u <= L2[i + 1]) return i + (u - L2[i]) / (L2[i + 1] - L2[i]); return null; }
  function passportMap() {
    const cells = gmap ? gmap.cells : [], conv = cells.filter((c) => c.converged).length;
    L.right.replaceChildren(h('h2', null, 'Паспорт'),
      facts([['посчитано клеток', cells.length + ' из ' + EPS.length * TS.length], ['история найдена', conv + ' из ' + cells.length, 'ok'], ['смягчение $\\omega$', fmt(st.gw, 2)], ['счёт', gmap && gmap.threads ? 'параллельно, рабочих потоков: ' + gmap.threads : 'на странице, порциями']]),
      h('div', { class: 'explain' },
        h('p', null, 'Каждая клетка — отдельный поиск истории с двумя стрелами ($24 + 24$ частицы, до 25 приближений). Чем длиннее история, тем слабее должна быть связь: хаос раздувает влияние партнёра со временем. Пунктир — линия, где связь, умноженная на раздувание малого возмущения за T, равна 1. Настоящая граница лежит намного левее: поиск ломается, когда это произведение порядка $10^{-2}$–$10^{-3}$, — чувствительность сильнее, чем по одному лишь раздуванию.'),
        h('p', null, 'Смягчение $(\\omega < 1)$ сдвигает границу, но не убирает её. Отражения от препятствия делают зависимость траекторий от партнёра разрывной: малое изменение решает, по какую сторону препятствия пройдёт частица. Там последовательные приближения ходят по кругу — и это то, что можно сказать честно: доказать отсутствие истории этим путём нельзя, но видно, где она перестаёт быть устойчивой к малейшим изменениям условий.')));
  }
  function drawGas(g, T, W, H) {
    const Gs = getGas(), t = Math.round(st.gt * Gs.nT);
    const side = Math.min(W * 0.45, H - 80), bx = 40, by = 40;
    g.strokeStyle = T.axis; g.lineWidth = 1.2; g.strokeRect(bx, by, side, side);
    g.strokeStyle = T.line; g.beginPath(); g.arc(bx + 0.5 * side, by + 0.5 * side, 0.2 * side, 0, 2 * Math.PI); g.stroke();
    for (const [P, col] of [[Gs.A[t], T.ortho], [Gs.B[t], T.ok]]) { g.fillStyle = col; for (let i = 0; i < P.length / 2; i++) { g.beginPath(); g.arc(bx + P[2 * i] * side, by + (1 - P[2 * i + 1]) * side, 3.2, 0, 2 * Math.PI); g.fill(); } }
    label(g, T, 't = ' + fmt(t * Gs.dt, 2) + ' из ' + fmt(st.gT, 1), bx, by - 10);
    const rx = bx + side + 70, rw = W - rx - 30;
    const top = { x: rx, y: 40, w: rw, h: (H - 140) / 2 };
    const fr = frame(g, T, top, [0, Gs.nT], [0, 1], 't', 'грубая энтропия (клетки 4 × 4)', [[0, '0'], [Gs.nT, 'T']], [[0, '0'], [1, '1']]);
    curve(g, Gs.HA.map((v, i) => [fr.X(i), fr.Y(v)]), T.ortho, 2.2); curve(g, Gs.HB.map((v, i) => [fr.X(i), fr.Y(v)]), T.ok, 2.2);
    g.strokeStyle = T.accent; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(fr.X(t), top.y); g.lineTo(fr.X(t), top.y + top.h); g.stroke(); g.setLineDash([]);
    const bot = { x: rx, y: top.y + top.h + 60, w: rw, h: (H - 140) / 2 };
    const n = Gs.res.length;
    const fb = frame(g, T, bot, [1, Math.max(2, n)], [1e-12, 10], 'итерация', 'невязка между приближениями (log)', [[1, '1'], [n, String(n)]], [[1e-12, '10⁻¹²'], [1e-6, '10⁻⁶'], [1, '1']], { y: true });
    curve(g, Gs.res.map((v, i) => [fb.X(i + 1), fb.Y(Math.max(1e-12, Math.min(10, v)))]), Gs.converged ? T.ok : T.warn, 2.2);
  }
  function passportGas() {
    const Gs = getGas(), eps = Math.pow(10, st.ge);
    L.right.replaceChildren(h('h2', null, 'Паспорт'),
      facts([['связь $\\varepsilon$', '10^' + fmt(st.ge, 1)], ['длина истории T', fmt(st.gT, 1)],
        ['история найдена', Gs.converged ? 'да, за ' + Gs.res.length + ' приближений' : 'нет: за ' + Gs.res.length + ' приближений невязка ' + fmt(Gs.res[Gs.res.length - 1], 3), Gs.converged ? 'ok' : 'warn'],
        ['A: энтропия в начале / в конце', fmt(Gs.HA[0], 2) + ' / ' + fmt(Gs.HA[Gs.nT], 2), 'ortho'], ['B: в начале / в конце', fmt(Gs.HB[0], 2) + ' / ' + fmt(Gs.HB[Gs.nT], 2), 'ok'],
        ['раздувание возмущения за T (без связи)', '×' + fmt(Gs.lyap, 3)], ['$\\varepsilon \\times$ раздувание', fmt(eps * Gs.lyap, 3)]]),
      fx(String.raw`A^{(n+1)} = \text{вперёд}\bigl(A(0);\ \text{поле } B^{(n)}\bigr)`, String.raw`B^{(n+1)} = \text{назад}\bigl(B(T);\ \text{поле } A^{(n+1)}\bigr)`, String.raw`\text{невязка} = \max\bigl(|A^{(n+1)} - A^{(n)}|,\ |B^{(n+1)} - B^{(n)}|\bigr)`),
      h('div', { class: 'explain' },
        h('p', null, 'Медленная механика ортогонального мира ньютонова, поэтому это честный газ, а не модель Каца: частицы летят, отражаются от стенок и препятствия, газы отталкивают друг друга. Стрелу каждого газа задаёт только условие: A упорядочен в начале, B — в конце, и энтропия A растёт слева направо, B — справа налево.'),
        h('p', null, 'Историю, удовлетворяющую обоим условиям, ищут последовательными приближениями. При слабой связи и короткой истории невязка падает до нуля: согласованная история есть. Бильярд хаотичен, и влияние партнёра раздувается со временем; когда «$\\varepsilon \\times$ раздувание» перестаёт быть малым, а отражения начинают переключаться, поиск не сходится — согласованной истории с двумя стрелами либо нет, либо её не найти этим путём.'),
        h('p', null, 'Это ответ на возражение Це в настоящей механике: для слабо связанных систем Шульман прав, для сильно перемешанных и долго живущих — прав Це. Отсутствие сходимости — не доказательство, что истории нет, а признак того, что она, если есть, неустойчива к малейшему изменению условий.')),
      h('p', { class: 'model' }, '40 + 40 частиц, шаг 0,005, отталкивание $\\varepsilon\\cdot e^{-r^{2}/2s^{2}}, s = 0{,}06$; не более 40 приближений, сходимость — невязка $< 10^{-9}$. Энтропия — по заселённости клеток $4 \\times  4$.'));
  }

  function passportField() {
    const F = getField(), eps = Math.pow(10, st.fn);
    let res = null; for (let j = 0; j <= FN / 2; j++) { const l = F.o.laws[j]; if (l.kind === 'osc' && (!res || l.amp > res.amp)) res = { j, ...l }; }
    let maxU = 0, maxO = 0; for (const r of F.u.rows) for (const v of r) maxU = Math.max(maxU, Math.abs(v)); for (const r of F.o.rows) for (const v of r) maxO = Math.max(maxO, Math.abs(v));
    const nOsc = F.o.laws.filter((l) => l.kind === 'osc').length;
    const nextRes = res ? Math.PI * Math.max(1, Math.round(res.nu * st.fT / Math.PI)) / res.nu : null;
    L.right.replaceChildren(h('h2', null, 'Паспорт'),
      facts([['T', fmt(st.fT, 3)], ['неточность данных', '10^' + fmt(st.fn, 1)],
        ['у них: колеблющихся гармоник', String(nOsc) + ' из ' + FN, 'ortho'], ['у них: наибольшее усиление', fmt(F.o.ampMax, 3), F.o.ampMax > 100 ? 'warn' : 'ortho'],
        ['у нас: наибольшее усиление', fmt(F.u.ampMax, 3), F.u.ampMax > 100 ? 'warn' : null],
        ['$|\\psi| \\max$ у них / у нас', fmt(maxO, 3) + ' / ' + fmt(maxU, 3)],
        ['у них при $256 / 4096 / 65536$ гармониках', [256, 4096, 65536].map((n) => fmt(B.maxAmp(1, n, FL, st.fT), 3)).join(' / '), 'ortho'],
        ['у нас при $256 / 4096 / 65536$ гармониках', [256, 4096, 65536].map((n) => fmt(B.maxAmp(-1, n, FL, st.fT), 3)).join(' / ')],
        res ? ['ближайший резонанс у них', 'k = ' + fmt(2 * Math.PI * res.j / FL, 3) + ': T = ' + fmt(nextRes, 3)] : null]),
      fx(String.raw`\psi_k(t) = \psi_k(0)\,f(T-t) + \psi_k(T)\,f(t)`, String.raw`\text{у них: } k<\omega_m:\ f(s) = \frac{\sin\nu s}{\sin\nu T},\ \ \nu = \sqrt{\omega_m^2 - k^2}`, String.raw`\phantom{\text{у них: }} k>\omega_m:\ f(s) = \frac{\operatorname{sh}\kappa s}{\operatorname{sh}\kappa T} \le 1`, String.raw`\text{у нас: все } k:\ f(s) = \frac{\sin\nu s}{\sin\nu T},\ \ \nu = \sqrt{k^2 + \omega_m^2}`),
      h('div', { class: 'explain' },
        h('p', null, 'Волновое уравнение ортогонального мира эллиптическое. Задать поле и его скорость в начале и считать вперёд нельзя: короткие гармоники растут как $e^{\\kappa t}$ (см. «Волну»). Зато естественна задача с данными на всей границе области — в том числе в будущем. Короткие гармоники тогда затухают от обоих концов внутрь: середина истории «забывает» и начало, и конец.'),
        h('p', null, 'Колеблющихся гармоник — только $k < \\omega_{m}$, их конечное число. Условия в двух моментах противоречат друг другу лишь в резонансе $\\sin(\\nu T) = 0$ — и то для одной гармоники. Подведите T к резонансу: усиление растёт, и порядок в начале и в конце перестаёт помещаться в одну историю. Это поле — сплошная версия конфликта из колец Каца.'),
        h('p', null, 'У нас уравнение гиперболическое, и у каждой из бесконечного числа гармоник свой делитель $\\sin(\\nu T)$; при большом k найдутся сколь угодно малые. Поэтому у нас условия «в прошлом и в будущем» вообще некорректны: малейшая неточность данных раздувается. Ортогональный мир, наоборот, для таких условий создан: две стрелы времени здесь — не экзотика, а то, чего требует уравнение.')),
      h('p', { class: 'model' }, 'Одно измерение пространства, круг длиной ' + FL + '$/\\omega_{m}$, ' + FN + ' гармоник. Решение точное по гармоникам; «неточность» — равномерный шум в данных обоих концов. Цвет: золото — $\\psi > 0$, серебро — $\\psi < 0$, насыщение при $|\\psi| \\ge  1$.'));
  }

  return {
    id: 'arrows', title: 'Две стрелы', hint: 'Вещество с противоположными стрелами времени', el: L.el,
    activate() { sync(); draw(); passport(); },
    deactivate() { stop(); },
    redraw() { if (!L.el.hidden) { draw(); passport(); } },
    getState: () => ({ ...st }),
    setState(s) { st = merge(DEF, s); if (!['kac', 'field', 'gas', 'gasmap'].includes(st.sub)) st.sub = 'kac'; gas = null; gmap = null; if (!['pulses', 'noise'].includes(st.fd)) st.fd = 'pulses'; field = null; if (!['A', 'B', 'AB'].includes(st.cond)) st.cond = 'AB'; st.N = Math.round(Math.max(60, Math.min(400, st.N))); st.T = Math.round(Math.max(10, Math.min(200, st.T))); st.t = Math.max(0, Math.min(st.T, Math.round(st.t))); model = null; pushControls(); },
    exportCanvas: () => canvas,
    exportSvg: () => { const s = new SvgContext(canvas.width, canvas.height); svgOver = s; try { draw(); } finally { svgOver = null; } draw(); return s.toString(); },
  };
}

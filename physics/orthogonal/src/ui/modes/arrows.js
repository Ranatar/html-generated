// «Две стрелы»: вещество с противоположными стрелами времени — кольца Каца с условиями в начале и в конце.
import { h, seg, slider, facts, fmt } from '../dom.js';
import { instrument, canvasIn, rafThrottle } from '../layout.js';
import { themeColors } from '../../render/plane.js';
import { SvgContext } from '../../render/svgctx.js';
import { fitCanvas, frame, curve, label } from '../chart.js';
import * as K from '../../core/arrows.js';
import * as B from '../../core/bvp.js';
import { rng } from '../../core/sky.js';
import { merge } from '../state.js';

const DEF = { sub: 'kac', N: 240, mu: 0.08, g: 0.002, T: 80, cond: 'AB', t: 0, seed: 1, fT: 12, fn: -3, fd: 'pulses' };
const FN = 256, FL = 64, FNT = 150;

export function createArrows(ctx) {
  const L = instrument('arrows');
  let st = { ...DEF };
  const canvas = canvasIn(L.stage);
  let svgOver = null, model = null, raf = 0, playing = false, field = null;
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

  const subSeg = seg([['kac', 'кольца Каца'], ['field', 'поле с условиями в прошлом и будущем']], st.sub, (v) => { st.sub = v; stop(); sync(); redraw(); ctx.onState(); });
  const fdSeg = seg([['pulses', 'порядок в начале и в конце'], ['noise', 'порядок в начале, хаос в конце']], st.fd, (v) => { st.fd = v; refield(); });
  const fsl = {
    fT: slider({ label: 'Длина истории T (в 1/ω_m)', min: 2, max: 40, step: 0.01, value: st.fT, show: (v) => fmt(v, 2), onInput: (v) => { st.fT = v; refield(); } }),
    fn: slider({ label: 'Неточность данных (логарифм)', min: -8, max: 0, step: 0.1, value: st.fn, show: (u) => '10^' + fmt(u, 1), onInput: (v) => { st.fn = v; refield(); } }),
  };
  const condSeg = seg([['A', 'порядок только в начале (A)'], ['B', 'только в конце (B)'], ['AB', 'оба условия']], st.cond, (v) => { st.cond = v; rebuild(); });
  const sl = {
    N: slider({ label: 'Шаров на кольце N', min: 60, max: 400, step: 10, value: st.N, show: (v) => String(v), onInput: (v) => { st.N = v; rebuild(); } }),
    mu: slider({ label: 'Доля меток μ (перекрашивают шар)', min: 0.01, max: 0.5, step: 0.005, value: st.mu, show: (v) => fmt(v, 3), onInput: (v) => { st.mu = v; rebuild(); } }),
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
    subSeg, presetBox, condSeg, sl.g, sl.mu, sl.T, sl.N, sl.t, h('div', { class: 'row' }, playBtn, againBtn), fdSeg, fsl.fT, fsl.fn,
  );
  const kacEls = [presetBox, condSeg, sl.g, sl.mu, sl.T, sl.N, sl.t, playBtn.parentNode], fieldEls = [fdSeg, fsl.fT, fsl.fn];
  function sync() {
    subSeg.set(st.sub);
    for (const e of kacEls) e.hidden = st.sub !== 'kac';
    for (const e of fieldEls) e.hidden = st.sub !== 'field';
    L.note.textContent = st.sub === 'kac' ? '' : 'Поле ψ(t, x) на отрезке времени [0, T] (по вертикали, время вверх) и по кругу x (по горизонтали): данные заданы внизу (в начале) и вверху (в конце). Слева — ортогональный мир, справа — наш. Внизу — во сколько раз решение усиливает неточность данных в каждой гармонике.';
  }
  function pushControls() { subSeg.set(st.sub); fdSeg.set(st.fd); for (const k of Object.keys(fsl)) fsl[k].set(st[k]); condSeg.set(st.cond); sl.t.querySelector('input').max = String(st.T); for (const k of Object.keys(sl)) sl[k].set(st[k]); }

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
    const M = get(), s0 = M.ser[0], sT = M.ser[st.T], N = st.N;
    const kids = [h('h2', null, 'Паспорт'),
      facts([['условия', { A: 'A упорядочено при t = 0', B: 'B упорядочено при t = T', AB: 'A при t = 0 и B при t = T' }[st.cond]],
        ['A: белых при t = 0', fmt(s0.A * 100, 1) + ' %', 'ortho'], ['A: белых при t = T', fmt(sT.A * 100, 1) + ' %'],
        ['B: белых при t = 0', fmt(s0.B * 100, 1) + ' %'], ['B: белых при t = T', fmt(sT.B * 100, 1) + ' %', 'ok'],
        ['мостов между кольцами', String(M.rg.br.reduce((x, y) => x + y, 0))],
        st.cond === 'AB' ? ['шаров под двумя условиями', String(M.sol.both)] : null,
        st.cond === 'AB' ? ['из них в конфликте', String(M.sol.conflicts) + ' (ожидается ≈ ' + fmt(K.expectedConflicts(st.g, st.T) * N, 0) + ')', M.sol.conflicts ? 'warn' : 'ok'] : null,
        ['время забывания 1/(2μ)', fmt(1 / (2 * st.mu), 1) + ' тактов']]),
      h('div', { class: 'formula' }, 'без мостов: доля белых через t тактов\n  ½(1 + (1 − 2μ)^t)\nконфликт: шар начал в A, кончил в B,\n  а по дороге перекрасился нечётное число раз'),
      h('div', { class: 'explain' },
        h('p', null, 'Динамика колец обратима: по состоянию в любой момент восстанавливается вся история в обе стороны. Стрелу задаёт только условие — с какой стороны истории назначен порядок. У A энтропия растёт от начала, у B — убывает к концу: для обитателя B его время течёт справа налево.'),
        h('p', null, 'Траектории шаров от цветов не зависят, поэтому цвет каждого шара — один бит, а условия — уравнения на этот бит. Шар, перешедший из A в B, несёт оба условия; если по дороге он перекрасился нечётное число раз, их не выполнить вместе. Без связи конфликтов нет: две стрелы живут рядом, не мешая. При слабой связи конфликтов мало — стрелы сосуществуют. При сильной обе стрелы стираются: порядок A в начале и порядок B в конце не могут быть выполнены одной историей.'),
        h('p', null, 'Шульман показал, что при слабой связи стрелы уживаются; Це возражал, что для сильно перемешанного вещества — нет. Модель показывает обе области. Для мира Игана: обращённые звёзды и их свет — слабая связь, и она возможна; тесное смешение вещества двух стрел — сильная, и такой истории может просто не найтись.')),
      h('p', { class: 'model' }, 'Модель: кольца Каца с двувременными граничными условиями. Постановка — Л. Шульман, «Opposite thermodynamic arrows of time» (1999; у него — связанные «отображения кота»). Выбор истории равновероятен среди всех, удовлетворяющих условиям; конфликтный бит выполняет одно условие из двух наугад.')];
    L.right.replaceChildren(...kids);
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
        ['|ψ| max у них / у нас', fmt(maxO, 3) + ' / ' + fmt(maxU, 3)],
        ['у них при 256 / 4096 / 65536 гармониках', [256, 4096, 65536].map((n) => fmt(B.maxAmp(1, n, FL, st.fT), 3)).join(' / '), 'ortho'],
        ['у нас при 256 / 4096 / 65536 гармониках', [256, 4096, 65536].map((n) => fmt(B.maxAmp(-1, n, FL, st.fT), 3)).join(' / ')],
        res ? ['ближайший резонанс у них', 'k = ' + fmt(2 * Math.PI * res.j / FL, 3) + ': T = ' + fmt(nextRes, 3)] : null]),
      h('div', { class: 'formula' }, 'ψ_k(t) = ψ_k(0)·f(T − t) + ψ_k(T)·f(t)\nу них: k < ω_m — f = sin(νs)/sin(νT),  ν = √(ω²ₘ − k²)\n       k > ω_m — f = sh(κs)/sh(κT) ≤ 1\nу нас: все k — f = sin(νs)/sin(νT),  ν = √(k² + ω²ₘ)'),
      h('div', { class: 'explain' },
        h('p', null, 'Волновое уравнение ортогонального мира эллиптическое. Задать поле и его скорость в начале и считать вперёд нельзя: короткие гармоники растут как e^{κt} (см. «Волну»). Зато естественна задача с данными на всей границе области — в том числе в будущем. Короткие гармоники тогда затухают от обоих концов внутрь: середина истории «забывает» и начало, и конец.'),
        h('p', null, 'Колеблющихся гармоник — только k < ω_m, их конечное число. Условия в двух моментах противоречат друг другу лишь в резонансе sin(νT) = 0 — и то для одной гармоники. Подведите T к резонансу: усиление растёт, и порядок в начале и в конце перестаёт помещаться в одну историю. Это поле — сплошная версия конфликта из колец Каца.'),
        h('p', null, 'У нас уравнение гиперболическое, и у каждой из бесконечного числа гармоник свой делитель sin(νT); при большом k найдутся сколь угодно малые. Поэтому у нас условия «в прошлом и в будущем» вообще некорректны: малейшая неточность данных раздувается. Ортогональный мир, наоборот, для таких условий создан: две стрелы времени здесь — не экзотика, а то, чего требует уравнение.')),
      h('p', { class: 'model' }, 'Одно измерение пространства, круг длиной ' + FL + '/ω_m, ' + FN + ' гармоник. Решение точное по гармоникам; «неточность» — равномерный шум в данных обоих концов. Цвет: золото — ψ > 0, серебро — ψ < 0, насыщение при |ψ| ≥ 1.'));
  }

  return {
    id: 'arrows', title: 'Две стрелы', hint: 'Вещество с противоположными стрелами времени', el: L.el,
    activate() { sync(); draw(); passport(); },
    deactivate() { stop(); },
    redraw() { if (!L.el.hidden) { draw(); passport(); } },
    getState: () => ({ ...st }),
    setState(s) { st = merge(DEF, s); if (!['kac', 'field'].includes(st.sub)) st.sub = 'kac'; if (!['pulses', 'noise'].includes(st.fd)) st.fd = 'pulses'; field = null; if (!['A', 'B', 'AB'].includes(st.cond)) st.cond = 'AB'; st.N = Math.round(Math.max(60, Math.min(400, st.N))); st.T = Math.round(Math.max(10, Math.min(200, st.T))); st.t = Math.max(0, Math.min(st.T, Math.round(st.t))); model = null; pushControls(); },
    exportCanvas: () => canvas,
    exportSvg: () => { const s = new SvgContext(canvas.width, canvas.height); svgOver = s; try { draw(); } finally { svgOver = null; } draw(); return s.toString(); },
  };
}

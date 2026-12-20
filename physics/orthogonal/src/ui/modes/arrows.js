// «Две стрелы»: вещество с противоположными стрелами времени — кольца Каца с условиями в начале и в конце.
import { h, seg, slider, facts, fmt } from '../dom.js';
import { instrument, canvasIn, rafThrottle } from '../layout.js';
import { themeColors } from '../../render/plane.js';
import { SvgContext } from '../../render/svgctx.js';
import { fitCanvas, frame, curve, label } from '../chart.js';
import * as K from '../../core/arrows.js';
import { rng } from '../../core/sky.js';
import { merge } from '../state.js';

const DEF = { N: 240, mu: 0.08, g: 0.002, T: 80, cond: 'AB', t: 0, seed: 1 };

export function createArrows(ctx) {
  const L = instrument('arrows');
  let st = { ...DEF };
  const canvas = canvasIn(L.stage);
  let svgOver = null, model = null, raf = 0, playing = false;
  const redraw = rafThrottle(() => { draw(); passport(); });
  const rebuild = () => { model = null; redraw(); ctx.onState(); };

  function build() {
    const R = rng(st.seed * 2654435761 % 2147483647 + 7);
    const rg = K.makeRings(st.N, st.mu, st.g, R);
    const tr = K.trajectories(rg, st.T);
    const sol = K.solve(tr, st.N, st.cond, R);
    model = { rg, tr, sol, ser: K.series(tr, sol.c0, st.N) };
  }
  const get = () => { if (!model) build(); return model; };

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
    presetBox, condSeg, sl.g, sl.mu, sl.T, sl.N, sl.t, h('div', { class: 'row' }, playBtn, againBtn),
  );
  function pushControls() { condSeg.set(st.cond); sl.t.querySelector('input').max = String(st.T); for (const k of Object.keys(sl)) sl[k].set(st[k]); }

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

  function passport() {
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

  return {
    id: 'arrows', title: 'Две стрелы', hint: 'Вещество с противоположными стрелами времени', el: L.el,
    activate() { draw(); passport(); },
    deactivate() { stop(); },
    redraw() { if (!L.el.hidden) { draw(); passport(); } },
    getState: () => ({ ...st }),
    setState(s) { st = merge(DEF, s); if (!['A', 'B', 'AB'].includes(st.cond)) st.cond = 'AB'; st.N = Math.round(Math.max(60, Math.min(400, st.N))); st.T = Math.round(Math.max(10, Math.min(200, st.T))); st.t = Math.max(0, Math.min(st.T, Math.round(st.t))); model = null; pushControls(); },
    exportCanvas: () => canvas,
    exportSvg: () => { const s = new SvgContext(canvas.width, canvas.height); svgOver = s; try { draw(); } finally { svgOver = null; } draw(); return s.toString(); },
  };
}

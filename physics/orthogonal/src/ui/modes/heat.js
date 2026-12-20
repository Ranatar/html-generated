// «Тепло»: термодинамика ортогонального мира — температура одной частицы, газ, контакт двух газов, свечение.
import { fx, tn } from '../tex.js';
import { h, seg, slider, facts, fmt } from '../dom.js';
import { instrument, canvasIn, rafThrottle } from '../layout.js';
import { themeColors } from '../../render/plane.js';
import { SvgContext } from '../../render/svgctx.js';
import * as Th from '../../core/thermo.js';
import { band, isVisible, nmOfPhi, DEG } from '../../core/light.js';
import { cssOfNm, linearLightOfNm, toByte } from '../../core/color.js';
import { rng } from '../../core/sky.js';
import { merge } from '../state.js';

const DEF = { sub: 'particle', va: 0.15, vb: 2.5, rate: 1, T: 0.15, w: 10, seed: 3, th: 30, be: -3 };

export function createHeat(ctx) {
  const L = instrument('heat');
  let st = { ...DEF };
  const canvas = canvasIn(L.stage);
  let svgOver = null;
  let gas = null, hist = [], running = false, raf = 0;
  const redraw = rafThrottle(() => { draw(); passport(); });

  const subSeg = seg([['particle', 'одна частица'], ['gas', 'газ'], ['contact', 'контакт двух газов'], ['glow', 'свечение']], st.sub, (v) => { st.sub = v; sync(); if (v === 'contact') restartGas(); redraw(); ctx.onState(); });
  const sl = {
    va: slider({ label: 'Газ А: средняя скорость частиц', min: 0.02, max: 4, step: 0.01, value: st.va, show: (v) => fmt(v, 2), onInput: (v) => { st.va = v; restartGas(); ctx.onState(); } }),
    vb: slider({ label: 'Газ Б: средняя скорость частиц', min: 0.02, max: 4, step: 0.01, value: st.vb, show: (v) => fmt(v, 2), onInput: (v) => { st.vb = v; restartGas(); ctx.onState(); } }),
    rate: slider({ label: 'Темп обмена между газами', min: 0.1, max: 3, step: 0.05, value: st.rate, show: (v) => '×' + fmt(v, 2), onInput: (v) => { st.rate = v; ctx.onState(); } }),
    T: slider({ label: 'Температура тела T (в $\\hbar \\omega_{m}/k$)', min: 0.02, max: 3, step: 0.005, value: st.T, show: (v) => fmt(v, 3), onInput: (v) => { st.T = v; redraw(); ctx.onState(); } }),
    th: slider({ label: 'Частица: угол мировой линии θ', min: 1, max: 89, step: 0.5, value: st.th, show: (v) => fmt(v, 1) + '° (v = ' + fmt(Math.tan(v * DEG), 2) + ')', onInput: (v) => { st.th = v; redraw(); ctx.onState(); } }),
    be: slider({ label: 'Газ: обратная температура β = 1/T', min: -10, max: 10, step: 0.05, value: st.be, show: (v) => fmt(v, 2) + (Math.abs(v) < 0.025 ? ' (T = ±∞)' : ' (T = ' + fmt(1 / v, 3) + ')'), onInput: (v) => { st.be = v; redraw(); ctx.onState(); } }),
    w: slider({ label: 'Ширина видимой полосы ±', min: 2, max: 30, step: 0.5, value: st.w, show: (v) => fmt(v, 1) + '°', onInput: (v) => { st.w = v; redraw(); ctx.onState(); } }),
  };
  const playBtn = h('button', { class: 'btn', onclick: () => (running ? stop() : start()) }, '❚❚ пауза');
  const againBtn = h('button', { class: 'btn', onclick: () => restartGas() }, '↺ заново');
  const ctlRow = h('div', { class: 'row' }, playBtn, againBtn);
  const presetBox = h('div', { class: 'presets' });
  const PRE = [
    ['Медленный и быстрый', { va: 0.15, vb: 2.5 }],
    ['Оба медленные (оба $T < 0$)', { va: 0.1, vb: 0.5 }],
    ['Оба быстрые (оба $T > 0$)', { va: 2, vb: 3.5 }],
  ];
  for (const [t, p] of PRE) presetBox.append(h('button', { onclick: () => { Object.assign(st, p); sl.va.set(st.va); sl.vb.set(st.vb); restartGas(); ctx.onState(); } }, t));
  L.left.append(
    h('h2', null, 'Тепло'),
    h('p', { class: 'lede' }, 'Температура — это то, как быстро растёт число доступных состояний с энергией: $T = \\Omega/(d\\Omega/dE)$. Энергия частицы $E = m \\cos \\theta$ падает с ростом скорости, и у числа состояний есть максимум — при скорости 1. За ним температура меняет знак.'),
    subSeg, sl.th, sl.be, sl.va, sl.vb, sl.rate, ctlRow, presetBox, sl.T, sl.w,
  );

  function sync() {
    subSeg.set(st.sub);
    const c = st.sub === 'contact';
    sl.va.hidden = sl.vb.hidden = sl.rate.hidden = !c; ctlRow.hidden = !c; presetBox.hidden = !c;
    sl.T.hidden = sl.w.hidden = st.sub !== 'glow';
    sl.th.hidden = st.sub !== 'particle'; sl.be.hidden = st.sub !== 'gas';
    L.note.textContent = {
      particle: 'Одна частица массы 1: температура оболочки энергии как функция скорости. Золото — ортогональный мир, серебро — наш.',
      gas: 'Разреженный идеальный газ: средняя энергия частицы при температуре T. Ось — обратная температура $\\beta = 1/T$, чтобы уместить и плюс, и минус бесконечность.',
      contact: 'Два газа по 400 частиц сталкиваются внутри себя и друг с другом. Столкновение сохраняет вектор энергии-импульса пары и массы; новое направление выбирается случайно и равновероятно.',
      glow: 'Излучение нагретого тела по формулам Игана. Ось — угол $\\varphi$ на окружности дисперсии: слева медленный свет, справа бесконечно быстрый.',
    }[st.sub];
    if (c && !running) start(); else if (!c) stop();
  }

  // ── газы ──
  function restartGas() {
    const R = rng(st.seed + Math.round(st.va * 100) * 7 + Math.round(st.vb * 100) * 13);
    gas = { A: Th.makeGas(400, st.va, R), B: Th.makeGas(400, st.vb, R), R, step: 0 };
    hist = [{ a: Th.meanEnergy(gas.A), b: Th.meanEnergy(gas.B) }];
    draw(); passport();
  }
  function loop() {
    if (!running) return;
    if (gas && hist.length < 400) {
      Th.stepGases(gas.A, gas.B, gas.R, 150, Math.round(25 * st.rate));
      gas.step++;
      hist.push({ a: Th.meanEnergy(gas.A), b: Th.meanEnergy(gas.B) });
      draw(); if (gas.step % 8 === 0) passport();
    }
    raf = requestAnimationFrame(loop);
  }
  function start() { if (running) return; running = true; playBtn.textContent = '❚❚ пауза'; if (!gas) restartGas(); raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); playBtn.textContent = '▶ пуск'; }

  function fit() {
    const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    const g = svgOver || canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { g, W, H };
  }
  // Простая рамка графика.
  function frame(g, T, box, xr, yr, xl, yl, xt, yt) {
    const { x, y, w, h: hh } = box;
    const X = (v) => x + (v - xr[0]) / (xr[1] - xr[0]) * w, Y = (v) => y + hh - (v - yr[0]) / (yr[1] - yr[0]) * hh;
    g.strokeStyle = T.axis; g.lineWidth = 1; g.strokeRect(x, y, w, hh);
    g.fillStyle = T.dim; g.font = '12.5px Spectral, serif';
    for (const v of xt) { g.strokeStyle = T.grid; g.beginPath(); g.moveTo(X(v[0]), y); g.lineTo(X(v[0]), y + hh); g.stroke(); g.fillText(v[1], X(v[0]) - 8, y + hh + 16); }
    for (const v of yt) { g.strokeStyle = T.grid; g.beginPath(); g.moveTo(x, Y(v[0])); g.lineTo(x + w, Y(v[0])); g.stroke(); g.fillText(v[1], x - 36, Y(v[0]) + 4); }
    g.fillText(xl, x + w - g.measureText(xl).width, y + hh + 32); g.fillText(yl, x, y - 8);
    return { X, Y };
  }
  function curve(g, pts, col, w = 2.2) {
    g.strokeStyle = col; g.lineWidth = w; g.beginPath(); let pen = false;
    for (const p of pts) { if (!p || !isFinite(p[0]) || !isFinite(p[1])) { pen = false; continue; } if (pen) g.lineTo(p[0], p[1]); else { g.moveTo(p[0], p[1]); pen = true; } }
    g.stroke();
  }

  function draw() {
    const { g, W, H } = fit(), T = themeColors();
    g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
    const box = { x: 70, y: 36, w: W - 100, h: H - 100 };
    if (st.sub === 'particle') {
      // температура одной частицы: ось x — угол мировой линии (скорость tg θ), чтобы уместить 0…∞
      const { X, Y } = frame(g, T, box, [0, 90], [-3, 3], 'угол мировой линии θ (скорость v = tg θ)', 'температура T (в долях m)',
        [[0, '0'], [30, '30° v=0,58'], [45, '45° v=1'], [60, '60° v=1,73'], [90, '90° v=∞']], [[-3, '−3'], [-2, '−2'], [-1, '−1'], [0, '0'], [1, '1'], [2, '2'], [3, '3']]);
      const pts = [], ours = [];
      for (let i = 1; i < 900; i++) {
        const th = i / 900 * 90 * DEG, E = Math.cos(th);
        const t = Th.particleT(1, E);
        pts.push(Math.abs(t) < 3.2 && Math.abs(th / DEG - 45) > 0.15 ? [X(th / DEG), Y(t)] : null);
        // у нас: быстрота с тем же tg скорости обрезается у 1 — рисуем по скорости v = tg θ < 1
        const v = Math.tan(th); if (v < 0.999) { const Eo = 1 / Math.sqrt(1 - v * v); const to = Th.particleT(-1, Eo); ours.push(to < 3.2 ? [X(th / DEG), Y(to)] : null); }
      }
      curve(g, ours, T.ours, 1.8); curve(g, pts, T.ortho);
      g.strokeStyle = T.accent; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X(45), box.y); g.lineTo(X(45), box.y + box.h); g.stroke(); g.setLineDash([]);
      g.fillStyle = T.ortho; g.fillText('медленные: T чуть ниже нуля', X(4), Y(-0.35));
      g.fillText('быстрые: T > 0', X(62), Y(0.6));
      g.fillStyle = T.ours; g.fillText('наш мир: T растёт со скоростью', X(18), Y(1.6));
      // выбранная частица
      const tp = Th.particleT(1, Math.cos(st.th * DEG));
      g.strokeStyle = T.accent; g.lineWidth = 1; g.beginPath(); g.moveTo(X(st.th), box.y); g.lineTo(X(st.th), box.y + box.h); g.stroke();
      if (Math.abs(tp) < 3) { g.fillStyle = T.ortho; g.beginPath(); g.arc(X(st.th), Y(tp), 6, 0, 2 * Math.PI); g.fill(); }
      const vv = Math.tan(st.th * DEG);
      if (vv < 0.999) { const to = Th.particleT(-1, 1 / Math.sqrt(1 - vv * vv)); if (to < 3) { g.fillStyle = T.ours; g.beginPath(); g.arc(X(st.th), Y(to), 5, 0, 2 * Math.PI); g.fill(); } }
      // вставка: объём оболочки Ω(θ) ∝ cos θ · sin θ — растёт до 45° и падает за ним
      const ib = { x: box.x + box.w - 230, y: box.y + box.h - 150, w: 210, h: 120 };
      g.fillStyle = T.bg; g.fillRect(ib.x - 6, ib.y - 22, ib.w + 12, ib.h + 40); g.strokeStyle = T.axis; g.strokeRect(ib.x, ib.y, ib.w, ib.h);
      g.fillStyle = T.dim; g.font = '12.5px Spectral, serif'; g.fillText('число состояний Ω ∝ E·|p| (у них)', ib.x, ib.y - 8);
      const om = []; for (let i = 0; i <= 90; i++) om.push([ib.x + i / 90 * ib.w, ib.y + ib.h - Math.sin(2 * i * DEG) * ib.h * 0.9]);
      curve(g, om, T.ortho, 1.8);
      g.fillStyle = T.ortho; g.beginPath(); g.arc(ib.x + st.th / 90 * ib.w, ib.y + ib.h - Math.sin(2 * st.th * DEG) * ib.h * 0.9, 4.5, 0, 2 * Math.PI); g.fill();
      g.fillStyle = T.dim; g.fillText(st.th < 45 ? 'разгон: E ↓, Ω ↑ → dΩ/dE < 0 → T < 0' : 'разгон: E ↓, Ω ↓ → dΩ/dE > 0 → T > 0', ib.x, ib.y + ib.h + 16);
    } else if (st.sub === 'gas') {
      const { X, Y } = frame(g, T, box, [-10, 10], [0, 1], 'β = 1/T', 'средняя энергия частицы ⟨E⟩ (в долях m)',
        [[-10, '−10'], [-5, '−5'], [0, '0 (T = ±∞)'], [5, '5'], [10, '10']], [[0, '0'], [0.25, '0,25'], [0.5, '0,5'], [Th.ZERO_BETA_ENERGY, '0,589'], [0.75, '0,75'], [1, '1']]);
      const pts = []; for (let i = 0; i <= 400; i++) { const b = -10 + 20 * i / 400; pts.push([X(b), Y(Th.gasMeanEnergy(b))]); }
      curve(g, pts, T.ortho);
      g.fillStyle = T.dim;
      g.fillText('T < 0: медленное вещество', X(-9.5), Y(0.95) + 18);
      g.fillText('T > 0: быстрый газ', X(4), Y(0.15));
      g.fillText('T → 0⁻: всё покоится, ⟨E⟩ → m', X(-9.5), Y(0.95) + 36);
      g.fillText('T → 0⁺: всё бесконечно быстро, ⟨E⟩ → 0', X(1.5), Y(0.03) - 4);
      const eb = Th.gasMeanEnergy(st.be);
      g.strokeStyle = T.accent; g.lineWidth = 1; g.beginPath(); g.moveTo(X(st.be), box.y); g.lineTo(X(st.be), box.y + box.h); g.stroke();
      g.fillStyle = T.ortho; g.beginPath(); g.arc(X(st.be), Y(eb), 6, 0, 2 * Math.PI); g.fill();
      // вставка: распределение частиц по углу мировой линии θ при этой β: ∝ e^{−β cos θ}·sin²θ·cos θ
      const ib = { x: box.x + box.w - 260, y: box.y + 30, w: 240, h: 120 };
      g.fillStyle = T.bg; g.fillRect(ib.x - 6, ib.y - 22, ib.w + 12, ib.h + 44); g.strokeStyle = T.axis; g.strokeRect(ib.x, ib.y, ib.w, ib.h);
      g.fillStyle = T.dim; g.font = '12.5px Spectral, serif'; g.fillText('доля частиц по углу θ (0° … 90°)', ib.x, ib.y - 8);
      const dens = []; let mx = 0; for (let i = 1; i < 180; i++) { const th = i / 2 * DEG, w = Math.exp(-st.be * Math.cos(th) + Math.abs(st.be)) * Math.sin(th) ** 2 * Math.cos(th); dens.push([i / 2, w]); mx = Math.max(mx, w); }
      curve(g, dens.map(([d, w]) => [ib.x + d / 90 * ib.w, ib.y + ib.h - w / (mx || 1) * ib.h * 0.92]), T.ortho, 1.8);
      const x45 = ib.x + ib.w / 2; g.setLineDash([3, 3]); g.strokeStyle = T.dim; g.beginPath(); g.moveTo(x45, ib.y); g.lineTo(x45, ib.y + ib.h); g.stroke(); g.setLineDash([]);
      g.fillText('v = 1', x45 + 3, ib.y + 14); g.fillText('медленные', ib.x + 4, ib.y + ib.h + 16); g.fillText('быстрые', ib.x + ib.w - 50, ib.y + ib.h + 16);
    } else if (st.sub === 'contact') {
      const half = { x: box.x, y: box.y, w: box.w * 0.62, h: box.h };
      const n = Math.max(2, hist.length);
      const { X, Y } = frame(g, T, half, [0, Math.max(60, n)], [0, 1], 'шаги обмена', '⟨E⟩ частицы (в долях m)', [[0, '0']], [[0, '0'], [Th.ZERO_BETA_ENERGY, '0,589 (T = ±∞)'], [1, '1']]);
      g.strokeStyle = T.accent; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(half.x, Y(Th.ZERO_BETA_ENERGY)); g.lineTo(half.x + half.w, Y(Th.ZERO_BETA_ENERGY)); g.stroke(); g.setLineDash([]);
      curve(g, hist.map((p, i) => [X(i), Y(p.a)]), T.ortho); curve(g, hist.map((p, i) => [X(i), Y(p.b)]), T.ok);
      g.fillStyle = T.ortho; g.fillText('газ А', X(1) + 4, Y(hist[0].a) - 6);
      g.fillStyle = T.ok; g.fillText('газ Б', X(1) + 4, Y(hist[0].b) - 6);
      // распределения скоростей
      const hb = { x: box.x + box.w * 0.7, y: box.y, w: box.w * 0.3, h: box.h };
      g.strokeStyle = T.axis; g.strokeRect(hb.x, hb.y, hb.w, hb.h);
      g.fillStyle = T.dim; g.fillText('угол θ частиц (0° … 90°)', hb.x, hb.y - 8);
      if (gas) for (const [arr, col, k] of [[gas.A, T.ortho, 0], [gas.B, T.ok, 1]]) {
        const bins = new Array(30).fill(0);
        for (let i = 0; i < arr.length / 4; i++) { const th = Math.acos(Math.max(-1, Math.min(1, arr[4 * i]))); bins[Math.min(29, Math.floor(th / (Math.PI / 2) * 30))]++; }
        const mx = Math.max(...bins) || 1;
        g.fillStyle = col; g.globalAlpha = 0.6;
        bins.forEach((c, i) => { const bw = hb.w / 30; const hh2 = c / mx * (hb.h / 2 - 8); g.fillRect(hb.x + i * bw, hb.y + (k + 1) * hb.h / 2 - hh2, bw - 1, hh2); });
        g.globalAlpha = 1;
      }
    } else {
      // свечение
      const b = band(st.w * DEG);
      const { X, Y } = frame(g, T, box, [0, 90], [0, 1.05], 'угол φ на окружности дисперсии: 0° — медленный свет, 90° — бесконечно быстрый', 'мощность излучения (норм.)',
        [[0, '0°'], [b.red / DEG, 'кр.'], [45, '45°'], [b.violet / DEG, 'фиол.'], [90, '90°']], [[0, '0'], [0.5, '0,5'], [1, '1']]);
      for (let i = 0; i < 300; i++) { const ph = (i + 0.5) / 300 * Math.PI / 2; if (isVisible(ph, b)) { g.fillStyle = cssOfNm(nmOfPhi(ph, b), 0.18); g.fillRect(X(ph / DEG), box.y, box.w / 300 + 1, box.h); } }
      // спектр по φ: ω = cos φ; плотность на единицу φ — I(ω)·sin φ
      const spec = (fn) => { const arr = []; let mx = 0; for (let i = 1; i < 600; i++) { const ph = i / 600 * Math.PI / 2; const v = fn(Math.cos(ph), st.T) * Math.sin(ph); arr.push([ph, v]); mx = Math.max(mx, v); } return arr.map(([ph, v]) => [X(ph / DEG), Y(v / (mx || 1))]); };
      curve(g, spec(Th.classicalI), T.dim, 1.4);
      curve(g, spec(Th.planckI), T.ortho, 2.4);
      g.fillStyle = T.dim; g.fillText('классический предел (серый)', box.x + 10, box.y + 18);
      // цвет свечения
      const c = glowColor();
      g.fillStyle = c.css; g.beginPath(); g.arc(box.x + box.w - 40, box.y + 40, 26, 0, 2 * Math.PI); g.fill();
      g.strokeStyle = T.line; g.stroke();
      g.fillStyle = T.dim; g.fillText('цвет тела', box.x + box.w - 70, box.y + 84);
    }
  }

  function glowColor() {
    const b = band(st.w * DEG);
    let r = 0, gg = 0, bb = 0, vis = 0, tot = 0;
    for (let i = 1; i < 600; i++) {
      const ph = i / 600 * Math.PI / 2, p = Th.planckI(Math.cos(ph), st.T) * Math.sin(ph);
      tot += p;
      if (isVisible(ph, b)) { const c = linearLightOfNm(nmOfPhi(ph, b)); r += c[0] * p; gg += c[1] * p; bb += c[2] * p; vis += p; }
    }
    const M = Math.max(r, gg, bb) || 1;
    const k = Math.min(1, vis / (tot || 1) * 6);
    return { css: `rgb(${toByte(r / M * k)},${toByte(gg / M * k)},${toByte(bb / M * k)})`, visFrac: vis / (tot || 1) };
  }

  function tempText(e) {
    const b = Th.betaOfEnergy(e);
    if (!isFinite(b)) return b > 0 ? '0⁺' : '0⁻';
    if (Math.abs(b) < 1e-3) return '±∞';
    return fmt(1 / b, 3);
  }

  function passport() {
    const kids = [h('h2', null, 'Паспорт')];
    if (st.sub === 'particle') {
      const th = st.th * DEG, E = Math.cos(th), tp = Th.particleT(1, E), vv = Math.tan(th);
      kids.push(facts([['выбранная частица: $v = \\operatorname{tg} \\theta$', fmt(vv, 3)], ['её энергия $E = m \\cos \\theta$', fmt(E, 4), 'ortho'], ['её температура T у них', Math.abs(st.th - 45) < 0.3 ? '±∞' : fmt(tp, 4), 'ortho'],
        ['у нас при той же скорости', vv < 0.999 ? 'E = ' + fmt(1 / Math.sqrt(1 - vv * vv), 3) + ', T = ' + fmt(Th.particleT(-1, 1 / Math.sqrt(1 - vv * vv)), 4) : 'быстрее света — нельзя', 'ours']]));
      kids.push(facts([['$\\Omega(E)$ у них', '$\\propto  E\\cdot \\sqrt{m^{2} - E^{2}}$'], ['$\\Omega(E)$ у нас', '$\\propto  E\\cdot \\sqrt{E^{2} - m^{2}}$'], ['максимум $\\Omega$ у них', '$E = m/\\sqrt{2}, v = 1$'], ['T у них', '$E(m^{2} - E^{2})/(m^{2} - 2E^{2})$']]),
        h('div', { class: 'explain' },
          h('p', null, 'У нас с ростом энергии число состояний растёт всегда, и температура положительна. У них оболочка энергии — окружность радиуса $\\sqrt{m^{2} - E^{2}}$ в импульсном пространстве: она растёт, пока частица медленнее 1, и сжимается, когда быстрее.'),
          h('p', null, 'Поэтому медленная частица имеет температуру чуть ниже нуля, на скорости 1 температура проходит через $\\pm \\infty$, а очень быстрая — к нулю сверху. Отрицательная температура «горячее бесконечной»: энергия всегда течёт от $T < 0$ к $T > 0$.')));
    } else if (st.sub === 'gas') {
      const eb = Th.gasMeanEnergy(st.be);
      kids.push(facts([['$\\beta$', fmt(st.be, 2)], ['T', Math.abs(st.be) < 0.025 ? '±∞' : fmt(1 / st.be, 3)], ['$\\langle E\\rangle$ при этой $\\beta$', fmt(eb, 4), 'ortho'], ['средний угол мировой линии', '≈ ' + fmt(Math.acos(Math.min(1, eb)) / DEG, 1) + '° по $\\langle E\\rangle$']]));
      kids.push(facts([['$\\langle E\\rangle$ при $T = \\pm \\infty$', '$3\\pi/16\\cdot m \\approx  0{,}589m$'], ['$T \\to  0^{-}$', '$\\langle E\\rangle  \\to  m$ (покой)'], ['$T \\to  0^{+}$', '$\\langle E\\rangle  \\to  0$ (бесконечные скорости)']]),
        fx(String.raw`Z \propto \int_0^1 e^{-\beta m\sqrt{1-s^2}}\,s^2\,ds,\qquad s = p/m`, String.raw`\langle E\rangle = m\,\bigl\langle\sqrt{1-s^2}\bigr\rangle`),
        h('div', { class: 'explain' }, h('p', null, 'Обычное, медленное вещество ортогонального мира живёт при небольшой отрицательной температуре. Нагреть его — значит разогнать частицы, то есть отнять у него энергию: $\\beta$ растёт от $-\\infty$ к 0 и дальше, а энергия падает.')));
    } else if (st.sub === 'contact' && hist.length) {
      const a = hist[hist.length - 1].a, b = hist[hist.length - 1].b, a0 = hist[0].a, b0 = hist[0].b;
      kids.push(facts([
        ['газ А: $\\langle E\\rangle$', fmt(a, 4) + ' (было ' + fmt(a0, 3) + ')', 'ortho'], ['газ А: T (по $\\langle E\\rangle$)', tempText(a), 'ortho'],
        ['газ Б: $\\langle E\\rangle$', fmt(b, 4) + ' (было ' + fmt(b0, 3) + ')'], ['газ Б: T (по $\\langle E\\rangle$)', tempText(b)],
        ['сумма энергий', fmt(a + b, 6)], ['шагов', String(gas ? gas.step : 0)],
      ]),
      h('div', { class: 'explain' },
        h('p', null, a0 > b0 + 0.02 ? 'Полная энергия течёт от А к Б: ' + (Th.betaOfEnergy(a0) < 0 && Th.betaOfEnergy(b0) > 0 ? 'от отрицательной температуры к положительной — отрицательная горячее.' : 'от горячего к холодному в смысле $T = \\Omega/\\Omega\'$.') + ' Но полная энергия здесь противоположна кинетической: у А она падает — его частицы разгоняются; у Б растёт — частицы тормозятся.'
          : b0 > a0 + 0.02 ? 'Полная энергия течёт от Б к А, кинетическая — наоборот: частицы Б разгоняются, частицы А тормозятся.' : 'Газы почти в равновесии.'),
        h('p', null, 'У Игана это сказано так: система с отрицательной температурой получает кинетическую энергию от системы с положительной. Температуры — оценка по средней энергии, как если бы каждый газ был в равновесии.')));
    } else if (st.sub === 'glow') {
      const c = glowColor();
      kids.push(facts([['T', fmt(st.T, 3)], ['доля видимого света', fmt(c.visFrac * 100, 2) + ' %'], ['цвет', h('span', { style: { color: c.css } }, '■■■')]]),
        fx(String.raw`u(\omega) \propto \frac{\omega^2\sqrt{\omega_m^2 - \omega^2}}{e^{\omega/T} - 1}`, String.raw`I(\omega) \propto \frac{\omega\,(\omega_m^2 - \omega^2)}{e^{\omega/T} - 1}`, String.raw`\omega = \omega_m\cos\varphi`),
        h('div', { class: 'explain' },
          h('p', null, 'Испускаемая мощность сильнее всего у $\\omega \\to  0$, то есть у бесконечно быстрого света за фиолетовым краем. Классический предел — перевёрнутая парабола с пиком там же. Ультрафиолетовой катастрофы нет: частоты ограничены сверху $\\omega_{m}$.'),
          h('p', null, 'Газ фотонов всегда имеет положительную температуру: свет, рождаясь, открывает новые состояния. Обычное вещество при $T < 0$ «горячее» любого света — энергия течёт от вещества к свету, вещество теряет полную энергию и разгоняется. Если рождение света не сдержано, оно кончается разлётом вещества в релятивистский газ; у Игана от этого спасают квантовые законы твёрдого тела и управляемое, неравновесное свечение — так светятся растения его мира.')));
    }
    kids.push(h('p', { class: 'model' }, 'Формулы — из заметок Игана «Riemannian Thermodynamics» и «[Extra]». Газ в «контакте» — расчёт столкновений; «температура» по средней энергии — оценка.'));
    L.right.replaceChildren(...kids);
  }

  return {
    id: 'heat', title: 'Тепло', hint: 'Температура, газ, свечение', el: L.el,
    activate() { sync(); if (st.sub === 'contact' && !gas) restartGas(); draw(); passport(); },
    deactivate() { stop(); },
    redraw() { if (!L.el.hidden) { draw(); passport(); } },
    getState: () => ({ ...st }),
    setState(s) { st = merge(DEF, s); if (!['particle', 'gas', 'contact', 'glow'].includes(st.sub)) st.sub = 'particle'; for (const k of Object.keys(sl)) sl[k].set(st[k]); gas = null; },
    exportCanvas: () => canvas,
    exportSvg: () => { const s = new SvgContext(canvas.width, canvas.height); svgOver = s; try { draw(); } finally { svgOver = null; } draw(); return s.toString(); },
  };
}

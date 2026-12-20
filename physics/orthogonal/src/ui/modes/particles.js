// «Частицы»: античастица как частица, повёрнутая за 90°; одна вершина — разные рассказы; спин и SO(4).
import { fx, tn } from '../tex.js';
import { h, seg, slider, facts, fmt } from '../dom.js';
import { instrument, canvasIn, rafThrottle } from '../layout.js';
import { themeColors } from '../../render/plane.js';
import { SvgContext } from '../../render/svgctx.js';
import { fitCanvas, arrow, label, frame, curve } from '../chart.js';
import * as Pt from '../../core/particles.js';
import { merge } from '../state.js';

const DEF = { sub: 'vertex', m: 0.8, or: 20, a: 0, al: 0, be: 0 };
const D2R = Math.PI / 180;

export function createParticles(ctx) {
  const L = instrument('particles');
  let st = { ...DEF };
  const canvas = canvasIn(L.stage);
  let svgOver = null, raf = 0, playing = false;
  const redraw = rafThrottle(() => { draw(); passport(); });
  const changed = () => { redraw(); ctx.onState(); };

  const subSeg = seg([['vertex', 'одна вершина — разные рассказы'], ['rates', 'распад фотона в пару'], ['spin', 'спин и SO(4)']], st.sub, (v) => { stop(); st.sub = v; sync(); changed(); });
  const S = (key, label, min, max, step, show) => slider({ label, min, max, step, value: st[key], show, onInput: (v) => { st[key] = v; changed(); } });
  const deg = (v) => fmt(v, 0) + '°';
  const sl = {
    m: S('m', 'Масса заряженной частицы m (масса фотона M = 1)', 0.5, 3, 0.01, (v) => fmt(v, 2)),
    or: S('or', 'Наклон вершины', -180, 180, 1, deg),
    a: S('a', 'Ось времени наблюдателя', 0, 360, 1, deg),
    al: S('al', 'Поворот в плоскости (t, x): смена скорости', -720, 720, 1, deg),
    be: S('be', 'Поворот в плоскости (y, z): обычный поворот', -720, 720, 1, deg),
  };
  const playBtn = h('button', { class: 'btn', onclick: () => (playing ? stop() : play()) }, '▶ повернуть');
  L.left.append(
    h('h2', null, 'Частицы'),
    h('p', { class: 'lede' }, 'У Игана энергия кванта всегда положительна, а частица это или античастица — решает знак временной составляющей его четырёхвектора относительно оси времени наблюдателя. Смена отсчёта у них — поворот, и этот знак можно повернуть.'),
    subSeg, sl.m, sl.or, sl.a, sl.al, sl.be, playBtn,
  );
  function pushControls() { subSeg.set(st.sub); for (const k of Object.keys(sl)) sl[k].set(st[k]); }

  function sync() {
    subSeg.set(st.sub);
    const v = st.sub === 'vertex';
    sl.m.hidden = st.sub === 'spin'; sl.or.hidden = sl.a.hidden = !v; sl.al.hidden = sl.be.hidden = st.sub !== 'spin'; playBtn.hidden = st.sub === 'rates';
    if (st.sub === 'rates') { L.note.textContent = 'Темп распада фотона массы M в пару заряженных частиц массы m на древесном уровне, в долях α·M: золото — у них (идёт при M ≤ 2m), серебро — у нас (при M ≥ 2m). Точка — выбранная масса.'; return; }
    L.note.textContent = v
      ? 'Слева — четырёхвекторы вершины в плоскости (t, x): заряженная частица входит с p_in, выходит с p_out, фотон k замыкает треугольник; круг — массовая оболочка. Штрих — ось времени наблюдателя. Справа — та же вершина в отсчёте наблюдателя: ниже черты — «до», выше — «после».'
      : 'Слева — мировая линия, повёрнутая в плоскости (t, x), и пространственная стрелка, повёрнутая в (y, z). Справа — что при этом происходит со спинорами: левый (½, 0) поворачивается на θ_L, правый (0, ½) — на θ_R.';
  }
  function play() {
    playing = true; playBtn.textContent = '❚❚ стоп';
    const key = st.sub === 'vertex' ? 'a' : 'al', lim = st.sub === 'vertex' ? 360 : 720;
    if (st[key] >= lim) st[key] = st.sub === 'vertex' ? 0 : -720;
    const step = () => { if (!playing) return; st[key] += 1; if (st[key] > lim) { st[key] = lim; stop(); } sl[key].set(st[key]); draw(); passport(); raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }
  function stop() { playing = false; cancelAnimationFrame(raf); playBtn.textContent = '▶ повернуть'; ctx.onState(); }

  function draw() {
    const { g, W, H } = fitCanvas(canvas, svgOver), T = themeColors();
    g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
    if (st.sub === 'vertex') drawVertex(g, T, W, H); else if (st.sub === 'rates') drawRates(g, T, W, H); else drawSpin(g, T, W, H);
  }

  // плоскость (t, x): t вверх, x вправо
  const P = (cx, cy, s) => (v) => [cx + s * v[1], cy - s * v[0]];

  function drawVertex(g, T, W, H) {
    const vx = Pt.vertex(st.m, 1, st.or * D2R), a = st.a * D2R;
    if (!vx) { label(g, T, 'Треугольник не замыкается: нужно M ≤ 2m.', 30, 40, T.warn); return; }
    // левая панель
    const s = Math.min(W * 0.18, H * 0.28) / Math.max(1, st.m), cx = W * 0.25, cy = H * 0.5, p = P(cx, cy, s);
    g.strokeStyle = T.grid; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, st.m * s, 0, 2 * Math.PI); g.stroke();
    label(g, T, '|p| = m', cx + st.m * s * 0.72, cy - st.m * s * 0.72 - 6);
    const ax = [Math.cos(a), Math.sin(a)], L2 = st.m * 1.35;
    // полуплоскость «будущее наблюдателя» — подпись и ось
    g.strokeStyle = T.accent; g.setLineDash([6, 4]); g.lineWidth = 1.4;
    const e0 = p([-ax[0] * L2, -ax[1] * L2]), e1 = p([ax[0] * L2, ax[1] * L2]); g.beginPath(); g.moveTo(e0[0], e0[1]); g.lineTo(e1[0], e1[1]); g.stroke();
    const n0 = p([-ax[1] * L2, ax[0] * L2]), n1 = p([ax[1] * L2, -ax[0] * L2]); g.strokeStyle = T.grid; g.beginPath(); g.moveTo(n0[0], n0[1]); g.lineTo(n1[0], n1[1]); g.stroke(); g.setLineDash([]);
    label(g, T, 'ось времени', e1[0] + 6, e1[1], T.accent);
    const o = p([0, 0]), pi = p(vx.pin), po = p(vx.pout);
    arrow(g, o[0], o[1], pi[0], pi[1], T.ortho, 2.4, 9); label(g, T, 'p_in', pi[0] + 6, pi[1] + 14, T.ortho);
    arrow(g, o[0], o[1], po[0], po[1], T.ortho, 2.4, 9); label(g, T, 'p_out', po[0] + 6, po[1] - 6, T.ortho);
    arrow(g, pi[0], pi[1], po[0], po[1], T.ok, 2, 8); label(g, T, 'k (фотон)', (pi[0] + po[0]) / 2 + 8, (pi[1] + po[1]) / 2, T.ok);
    label(g, T, 'k + p_in = p_out', 20, 24);
    // правая панель: отсчёт наблюдателя
    const st2 = Pt.story(vx, a), cx2 = W * 0.72, cy2 = H * 0.52, s2 = Math.min(W * 0.2, H * 0.32);
    g.strokeStyle = T.axis; g.lineWidth = 1; g.beginPath(); g.moveTo(cx2 - s2 * 1.2, cy2); g.lineTo(cx2 + s2 * 1.2, cy2); g.stroke();
    label(g, T, 'после', cx2 - s2 * 1.2, cy2 - s2 * 0.95, T.dim); label(g, T, 'до', cx2 - s2 * 1.2, cy2 + s2 * 0.95, T.dim);
    arrow(g, cx2 - s2 * 1.25, cy2 + s2, cx2 - s2 * 1.25, cy2 - s2, T.axis, 1, 6); label(g, T, 't′', cx2 - s2 * 1.25 + 6, cy2 - s2);
    const q = P(cx2, cy2, s2 / st.m);
    const vin = Pt.inFrame(vx.pin, a), vout = Pt.inFrame(vx.pout, a), vk = Pt.inFrame(vx.k, a);
    // линия заряда: входит вдоль p_in (из точки −p_in), выходит вдоль p_out; стрелки по заряду
    const A = q([-vin[0], -vin[1]]), B = q([0, 0]), C = q(vout), K0 = q([-vk[0] * st.m, -vk[1] * st.m]);
    const colIn = vin[0] >= 0 ? T.ortho : T.warn, colOut = vout[0] >= 0 ? T.ortho : T.warn;
    arrow(g, A[0], A[1], (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, colIn, 2.4, 9); g.strokeStyle = colIn; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke();
    arrow(g, B[0], B[1], (B[0] + C[0]) / 2, (B[1] + C[1]) / 2, colOut, 2.4, 9); g.strokeStyle = colOut; g.beginPath(); g.moveTo(B[0], B[1]); g.lineTo(C[0], C[1]); g.stroke();
    g.strokeStyle = T.ok; g.setLineDash([4, 3]); g.lineWidth = 2; g.beginPath(); g.moveTo(K0[0], K0[1]); g.lineTo(B[0], B[1]); g.stroke(); g.setLineDash([]);
    g.fillStyle = T.ink; g.beginPath(); g.arc(B[0], B[1], 4, 0, 2 * Math.PI); g.fill();
    const tag = (vv, nm, P0) => { const isP = vv[0] >= 0; label(g, T, nm(isP), P0[0] + 6, P0[1] + (P0[1] < cy2 ? -6 : 14), isP ? T.ortho : T.warn); };
    tag(vin, (ok) => (ok ? 'частица' : 'античастица'), A); tag(vout, (ok) => (ok ? 'частица' : 'античастица'), C);
    label(g, T, 'фотон', K0[0] + 6, K0[1] + (K0[1] < cy2 ? -6 : 14), T.ok);
    g.font = '17px Spectral, serif'; g.fillStyle = T.ink; g.fillText(st2.name, cx2 - g.measureText(st2.name).width / 2, 30);
    label(g, T, st2.before.join(' + ') + '  →  ' + st2.after.join(' + '), cx2 - s2, 52);
    label(g, T, 'Стрелка на линии — направление заряда: против времени наблюдателя она идёт у античастицы.', 20, H - 14);
  }

  function dial(g, T, cx, cy, r, th, title, col) {
    g.strokeStyle = T.line; g.lineWidth = 1.4; g.beginPath(); g.arc(cx, cy, r, 0, 2 * Math.PI); g.stroke();
    g.strokeStyle = T.grid; g.beginPath(); g.moveTo(cx - r, cy); g.lineTo(cx + r, cy); g.moveTo(cx, cy - r); g.lineTo(cx, cy + r); g.stroke();
    arrow(g, cx, cy, cx + r * Math.cos(th), cy - r * Math.sin(th), col, 2.6, 10);
    label(g, T, '+1', cx + r + 6, cy + 4); label(g, T, '−1', cx - r - 22, cy + 4); label(g, T, '+i', cx - 6, cy - r - 6); label(g, T, '−i', cx - 6, cy + r + 16);
    label(g, T, title, cx - r, cy - r - 26, col);
    const c = Math.cos(th), sn = Math.sin(th);
    label(g, T, 'множитель e^{iθ} = ' + fmt(c, 3) + (sn >= 0 ? ' + ' : ' − ') + fmt(Math.abs(sn), 3) + 'i', cx - r, cy + r + 36);
  }
  function drawSpin(g, T, W, H) {
    const al = st.al * D2R, be = st.be * D2R, q = Pt.isoclinic(al, be);
    const s = Math.min(W * 0.14, H * 0.2), cx = W * 0.2, cy = H * 0.33, p = P(cx, cy, s);
    g.strokeStyle = T.grid; g.beginPath(); g.arc(cx, cy, s, 0, 2 * Math.PI); g.stroke();
    arrow(g, cx, cy + s * 1.2, cx, cy - s * 1.2, T.axis, 1, 6); arrow(g, cx - s * 1.2, cy, cx + s * 1.2, cy, T.axis, 1, 6);
    label(g, T, 't', cx + 6, cy - s * 1.15); label(g, T, 'x', cx + s * 1.15, cy - 8);
    const w = p([Math.cos(al), Math.sin(al)]);
    const back = Math.cos(al) < 0;
    arrow(g, cx, cy, w[0], w[1], back ? T.warn : T.ortho, 2.6, 10);
    label(g, T, back ? 'мировая линия обращена: для нас — античастица' : 'мировая линия', cx - s, cy + s * 1.5, back ? T.warn : T.ortho);
    const cy3 = H * 0.75;
    g.strokeStyle = T.grid; g.beginPath(); g.arc(cx, cy3, s * 0.7, 0, 2 * Math.PI); g.stroke();
    arrow(g, cx, cy3, cx + s * 0.7 * Math.cos(be), cy3 - s * 0.7 * Math.sin(be), T.ok, 2.4, 9);
    label(g, T, 'стрелка в плоскости (y, z)', cx - s, cy3 + s * 0.7 + 22, T.ok);
    dial(g, T, W * 0.55, H * 0.45, Math.min(W * 0.11, H * 0.2), q.thL, 'левый спинор (½, 0): θ_L = (α + β)/2', T.ortho);
    dial(g, T, W * 0.83, H * 0.45, Math.min(W * 0.11, H * 0.2), q.thR, 'правый спинор (0, ½): θ_R = (β − α)/2', T.accent);
  }

  // Справа от графика — сам распад: треугольник векторов энергии-импульса в «покое» фотона и разлёт пары.
  let ratesRaf = 0, ratesT0 = 0;
  function ratesLoop() {
    if (L.el.hidden || st.sub !== 'rates') { ratesRaf = 0; return; }
    draw(); ratesRaf = requestAnimationFrame(ratesLoop);
  }
  function pairKin(sigma, m) {
    // в покое фотона массы 1: E = 1/2 каждому, импульс q; скорость v = q/E
    const q2 = sigma > 0 ? m * m - 0.25 : 0.25 - m * m;
    if (q2 < 0) return null;
    const q = Math.sqrt(q2); return { q, v: 2 * q };
  }
  function drawPair(g, T, bx, by, bw, bh) {
    const ko = pairKin(1, st.m), ku = pairKin(-1, st.m);
    // треугольник: вверх — фотон (длина 1), две стороны длины m сходятся в его конце
    const s = Math.min(bw / 2.6, bh * 0.42 / 1.1), half = bh * 0.5;
    [[ko, T.ortho, 'у них', bx + bw * 0.25], [ku, T.ours, 'у нас', bx + bw * 0.75]].forEach(([k, col, name, cx]) => {
      const y0 = by + half - 18;
      label(g, T, name, cx - 18, by + 14, col);
      if (!k) { label(g, T, 'распада нет', cx - 40, by + half / 2, T.dim); return; }
      const top = [cx, y0 - s];
      arrow(g, cx, y0, top[0], top[1], T.accent, 2, 7);
      // частицы: E = 1/2, p = ±q; у них |вектор| = m, у нас «длина» по Минковскому
      for (const sg of [1, -1]) { const P = [cx + sg * k.q * s, y0 - 0.5 * s]; arrow(g, cx, y0, P[0], P[1], col, 2, 7); g.setLineDash([3, 3]); g.strokeStyle = col; g.beginPath(); g.moveTo(P[0], P[1]); g.lineTo(top[0], top[1]); g.stroke(); g.setLineDash([]); }
      label(g, T, 'v = ' + fmt(k.v, 2), cx - 26, y0 + 18, col);
      // разлёт
      const t = ((performance.now() - ratesT0) / 1000) % 3, ly = by + half + (bh - half) * 0.5, span = bw * 0.22;
      g.strokeStyle = T.grid; g.beginPath(); g.moveTo(cx - span, ly); g.lineTo(cx + span, ly); g.stroke();
      if (t < 0.4) { g.fillStyle = T.accent; g.beginPath(); g.arc(cx, ly, 6, 0, 2 * Math.PI); g.fill(); }
      else { const d = Math.min(span, (t - 0.4) * k.v * span * 0.45); for (const sg of [1, -1]) { g.fillStyle = col; g.beginPath(); g.arc(cx + sg * d, ly, 5, 0, 2 * Math.PI); g.fill(); } }
    });
    label(g, T, 'фотон в покое → пара (стрелки — энергия-импульс)', bx, by + bh - 4, T.dim);
  }
  function drawRates(g, T, W, H) {
    const box = { x: 70, y: 40, w: W * 0.6 - 90, h: H - 100 };
    drawPair(g, T, W * 0.6 + 10, 40, W * 0.4 - 30, H - 80);
    if (!svgOver && !ratesRaf) { ratesT0 = ratesT0 || performance.now(); ratesRaf = requestAnimationFrame(ratesLoop); }
    let ymax = 0.5; for (let i = 1; i <= 300; i++) { const r = 3 * i / 300; ymax = Math.max(ymax, Pt.pairRate(1, r, 1), Pt.pairRate(-1, r, 1)); }
    ymax = Math.min(ymax, 12);
    const { X, Y } = frame(g, T, box, [0, 3], [0, ymax], 'm/M — масса частиц пары в долях массы фотона', 'Γ/(αM)', [[0, '0'], [0.5, '½'], [1, '1'], [2, '2'], [3, '3']], [[0, '0'], [ymax, fmt(ymax, 1)]]);
    const po = [], pu = [];
    for (let i = 0; i <= 600; i++) { const r = 3 * i / 600; po.push([X(r), Y(Math.min(ymax, Pt.pairRate(1, r, 1)))]); pu.push([X(r), Y(Math.min(ymax, Pt.pairRate(-1, r, 1)))]); }
    curve(g, pu, T.ours, 2); curve(g, po, T.ortho, 2.6);
    g.strokeStyle = T.accent; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X(0.5), box.y); g.lineTo(X(0.5), box.y + box.h); g.stroke(); g.setLineDash([]);
    label(g, T, 'порог m = M/2', X(0.5) + 6, box.y + 16, T.accent);
    label(g, T, 'у нас: частицы легче M/2', X(0.05), box.y + 34, T.ours);
    label(g, T, 'у них: частицы тяжелее M/2', X(1.2), box.y + 34, T.ortho);
    const yv = Pt.pairRate(1, st.m, 1) || Pt.pairRate(-1, st.m, 1);
    g.fillStyle = T.ink; g.beginPath(); g.arc(X(Math.min(3, st.m)), Y(Math.min(ymax, yv)), 5, 0, 2 * Math.PI); g.fill();
  }

  function passport() {
    const kids = [h('h2', null, 'Паспорт')];
    if (st.sub === 'rates') {
      const go = Pt.pairRate(1, st.m, 1), gu = Pt.pairRate(-1, st.m, 1);
      kids.push(facts([['m/M', fmt(st.m, 3)], ['у них $\\Gamma/(\\alpha M)$', go ? fmt(go, 4) : '0 — распада нет', 'ortho'], ['у нас $\\Gamma/(\\alpha M)$', gu ? fmt(gu, 4) : '0 — распада нет'],
        ['скорость каждой частицы пары', (pairKin(1, st.m) ? 'у них ' + fmt(pairKin(1, st.m).v, 3) : 'у них —') + (pairKin(-1, st.m) ? ', у нас ' + fmt(pairKin(-1, st.m).v, 3) : ', у нас —')],
        ['время жизни фотона $1/\\Gamma$', go ? fmt(1 / go, 3) + ' $/(\\alpha M)$' : (gu ? fmt(1 / gu, 3) + ' $/(\\alpha M)$ (у нас)' : '∞ — свет устойчив')],
        ['след по спинам и поляризациям', '$4(2m^{2} + M^{2}) =$ ' + fmt(Pt.traceSum(st.m, 1), 4)], ['фазовый объём $\\Phi_2$ у них / у нас', fmt(Pt.phaseSpace(1, st.m, 1), 4) + ' / ' + fmt(Pt.phaseSpace(-1, st.m, 1), 4)]]),
      fx(String.raw`\sum|\mathcal M|^2 \propto e^2\,\mathrm{Tr}\bigl[(\gamma\!\cdot\!p' + m)\,\gamma\!\cdot\!\varepsilon\,(\gamma\!\cdot\!p + m)\,\gamma\!\cdot\!\varepsilon\bigr] = 4e^2(2m^2 + M^2)`, String.raw`\text{у них: } \Gamma = \frac{\alpha M}{3}\Bigl(1 + \frac{2m^2}{M^2}\Bigr)\sqrt{\frac{4m^2}{M^2} - 1},\quad M \le 2m`, String.raw`\text{у нас: } \Gamma = \frac{\alpha M}{3}\Bigl(1 + \frac{2m^2}{M^2}\Bigr)\sqrt{1 - \frac{4m^2}{M^2}},\quad M \ge 2m`),
      h('div', { class: 'explain' },
        h('p', null, 'Вершина $e\\cdot \\psi^\\dagger \\gamma \\psi\\cdot A$ у Игана та же по форме, что у нас, но $\\gamma-$матрицы евклидовы. След по спинам и сумма по трём поляризациям дают $4e^{2}(2m^{2} + M^{2})$. Разница — в кинематике: у нас пара из фотона рождается, только если частицы легче $M/2$; у них — только если тяжелее.'),
        h('p', null, 'Фазовый объём тоже вывернут. В «покое» фотона у продуктов энергия $M/2$ каждый, а импульс $q = \\sqrt{m^{2} - M^{2}/4}$ растёт с их массой: чем тяжелее частицы, тем быстрее они разлетаются и тем больше места для распада. Поэтому у них темп растёт с m без предела, а у нас обращается в нуль на пороге и на нём же начинается.'),
        h('p', null, 'Если частицы вещества легче половины массы фотона (по оценке Уилдона фотоны тяжелее частиц вещества), распада нет — свет устойчив. Обратный процесс — аннигиляция пары в один фотон — идёт при тех же условиях.')));
      kids.push(h('p', { class: 'model' }, 'Древесный уровень: $\\Gamma = \\frac{1}{2M}\\cdot\\frac13\\sum|\\mathcal M|^2\\cdot\\Phi_2$ с нормировкой состояний $2E(2\\pi)^3\\delta^3$, как у нас; фазовый объём $\\Phi_2 = q/(4\\pi M)$ выведен для евклидовой оболочки и проверен численным интегралом. Петлевые поправки (порядка $\\alpha^2$) не учтены.'));
      L.right.replaceChildren(...kids); return;
    }
    if (st.sub === 'vertex') {
      const vx = Pt.vertex(st.m, 1, st.or * D2R);
      if (!vx) kids.push(h('p', null, 'При $M > 2m$ треугольник «m, m, M» не замыкается: такой вершины нет ни для какого наблюдателя.'));
      else {
        const sy = Pt.story(vx, st.a * D2R);
        // какие рассказы встречаются при всех осях
        const seen = new Set(); for (let d = 0; d < 360; d += 1) seen.add(Pt.story(vx, d * D2R).name);
        kids.push(facts([['рассказ этого наблюдателя', sy.name, 'ortho'], ['до', sy.before.join(' + ')], ['после', sy.after.join(' + ')],
          ['угол раствора $p_{\\text{in}}, p_{\\text{out}}$', fmt(vx.opening / D2R, 1) + '°'], ['рассказов при всех осях', String(seen.size)]]),
        fx(String.raw`k + p_{\text{in}} = p_{\text{out}},\quad |p| = m,\quad |k| = M`, String.raw`\text{треугольник } m, m, M:\quad M \le 2m`, String.raw`E = |k_t| > 0;\quad \operatorname{sign} k_t:\ \text{частица / античастица}`),
        h('div', { class: 'explain' },
          h('p', null, 'Вершина одна, четырёхвекторы одни. Но наблюдатель с другой осью времени делит их на «до» и «после» иначе: у него та же вершина — испускание, поглощение, рождение пары или аннигиляция. Поверните ось на полный круг: рассказов будет ' + seen.size + '.'),
          h('p', null, 'У Игана энергия кванта всегда $|k_{t}| > 0$, а знак $k_{t}$ решает, частица это или античастица с противоположным зарядом; он подчёркивает, что в римановом мире это деление зависит от оси времени наблюдателя. Античастица — частица, мировая линия которой повёрнута за $90^\\circ$.'),
          h('p', null, 'У нас иначе. Буст не меняет знака временной составляющей, поэтому рассказ один для всех. Свободная частица не может ни испустить, ни поглотить массивный фотон, а рождение пары одним фотоном требует $M \\ge  2m$ — ровно обратное здешнему условию $M \\le  2m$.')));
      }
    } else {
      const q = Pt.isoclinic(st.al * D2R, st.be * D2R);
      const mod = (x) => ((x % 360) + 360) % 360;
      const vecBack = mod(st.al) === 0 && mod(st.be) === 0;
      const signL = Math.cos(q.thL), signR = Math.cos(q.thR);
      kids.push(facts([['$\\alpha (t, x)$', fmt(st.al, 0) + '°'], ['$\\beta (y, z)$', fmt(st.be, 0) + '°'], ['θ_L', fmt(q.thL / D2R, 1) + '°', 'ortho'], ['θ_R', fmt(q.thR / D2R, 1) + '°'],
        ['векторы вернулись на место', vecBack ? 'да' : 'нет'], vecBack ? ['спиноры', Math.abs(signL + 1) < 1e-9 ? 'сменили знак: −1' : 'вернулись: +1', Math.abs(signL + 1) < 1e-9 ? 'warn' : 'ok'] : null]),
      fx(String.raw`SO(4) = \bigl(SU(2)\times SU(2)\bigr)/\mathbb Z_2`, String.raw`x \mapsto q_L\,x\,\bar q_R,\qquad q = e^{i\theta}`, String.raw`\theta_L = \frac{\alpha+\beta}{2},\qquad \theta_R = \frac{\beta-\alpha}{2}`, String.raw`i\gamma^\mu\partial_\mu\psi - m\psi = 0,\qquad \{\gamma^\mu,\gamma^\nu\} = 2\delta^{\mu\nu}`),
      h('div', { class: 'explain' },
        h('p', null, 'Группа поворотов четырёхмерия распадается на две независимые группы SU(2) — «левую» и «правую». Спинор Дирака у Игана — сумма левого $(\\tfrac12 , 0)$ и правого $(0, \\tfrac12 )$; каждый чувствует только свою половину поворота.'),
        h('p', null, 'У нас буст и поворот устроены по-разному: буст некомпактен, его не довести до полного круга. У них «смена скорости» — такой же поворот, как в пространстве. Поверните мировую линию на $360^\\circ$: частица разгоняется до бесконечности, обращается, возвращается — и её спинор меняет знак. Только $720^\\circ$ возвращают всё. На $180^\\circ$ частица становится обращённой, для нас — античастицей.'),
        h('p', null, 'Поворот в (t, x) поворачивает левый и правый спиноры в разные стороны, пространственный поворот в (y, z) — в одну. По этому знаку спинор отличает «смену скорости» от поворота, хотя для векторов они равноправны.')));
    }
    kids.push(h('p', { class: 'model' }, 'По заметкам Игана «Riemannian Quantum Mechanics [Extra]»: уравнение Дирака с евклидовыми $\\gamma-$матрицами, кванты с $E = |k_{t}|$, деление на частицы и античастицы по знаку $k_{t}$. Вершина показана только по кинематике (законы сохранения), без амплитуд.'));
    L.right.replaceChildren(...kids);
  }

  return {
    id: 'particles', title: 'Частицы', hint: 'Античастицы, рождение пар, спин', el: L.el,
    activate() { sync(); draw(); passport(); },
    deactivate() { stop(); },
    redraw() { if (!L.el.hidden) { draw(); passport(); } },
    getState: () => ({ ...st }),
    setState(s) { st = merge(DEF, s); if (!['vertex', 'rates', 'spin'].includes(st.sub)) st.sub = 'vertex'; pushControls(); },
    exportCanvas: () => canvas,
    exportSvg: () => { const s = new SvgContext(canvas.width, canvas.height); svgOver = s; try { draw(); } finally { svgOver = null; } draw(); return s.toString(); },
  };
}

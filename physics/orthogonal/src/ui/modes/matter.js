// «Вещество»: риманов потенциал заряда, кристалл-кластер и квантовая лестница, которая запирает испускание.
import { fx, tn } from '../tex.js';
import { h, seg, slider, facts, fmt } from '../dom.js';
import { instrument, canvasIn, rafThrottle } from '../layout.js';
import { themeColors } from '../../render/plane.js';
import { SvgContext } from '../../render/svgctx.js';
import { fitCanvas, frame, curve, arrow, label } from '../chart.js';
import * as S from '../../core/solids.js';
import { rng } from '../../core/sky.js';
import { merge } from '../state.js';

const DEF = { sub: 'pot', R: 8, lD: 2, lm: 0, ex: 0, seed: 1 };
const subs = ['pot', 'levels', 'map'];

export function createMatter(ctx) {
  const L = instrument('matter');
  let st = { ...DEF };
  const canvas = canvasIn(L.stage);
  let svgOver = null;
  let scanCache = null, specCache = null, mapCache = null, climbCache = null;
  const redraw = rafThrottle(() => { draw(); passport(); });
  const changed = () => { redraw(); ctx.onState(); };
  const D = () => Math.pow(10, st.lD), m = () => Math.pow(10, st.lm);

  const subSeg = seg([['pot', 'заряд и кристалл'], ['levels', 'лестница уровней'], ['map', 'карта устойчивости']], st.sub, (v) => { st.sub = v; sync(); changed(); });
  const sl = {
    R: slider({ label: 'Радиус кластера R (в $\\lambda_{\\text{min}}$)', min: 3, max: 12, step: 0.5, value: st.R, show: (v) => fmt(v, 1), onInput: (v) => { st.R = v; scanCache = null; changed(); } }),
    lD: slider({ label: 'Глубина ямы D (в $m_{\\text{ph}} = \\hbar \\omega_{m}$)', min: -0.3, max: 3, step: 0.01, value: st.lD, show: (u) => fmt(Math.pow(10, u), 3), onInput: (v) => { st.lD = v; specCache = climbCache = null; changed(); } }),
    lm: slider({ label: 'Масса частицы m (в $m_{\\text{ph}}$)', min: -1.3, max: 1.3, step: 0.01, value: st.lm, show: (u) => fmt(Math.pow(10, u), 3), onInput: (v) => { st.lm = v; specCache = climbCache = null; changed(); } }),
    ex: slider({ label: 'Начальное возбуждение (номер уровня снизу)', min: 0, max: 400, step: 1, value: st.ex, show: (v) => String(v), onInput: (v) => { st.ex = v; climbCache = null; changed(); } }),
  };
  const againBtn = h('button', { class: 'btn', onclick: () => { st.seed = (st.seed * 48271) % 2147483647; climbCache = null; changed(); } }, '⟳ другой путь');
  const presetBox = h('div', { class: 'presets' });
  const PRE = [
    ['Мелкая яма: вылет', { lD: Math.log10(2), lm: 0, ex: 0 }],
    ['Глубокая яма: заперто', { lD: 2, lm: 0, ex: 0 }],
    ['Глубокая, но возбуждена', { lD: 2, lm: 0, ex: 168 }],
    ['Тяжёлая частица', { lD: Math.log10(50), lm: Math.log10(5), ex: 0 }],
  ];
  for (const [t, p] of PRE) presetBox.append(h('button', { onclick: () => { Object.assign(st, p); if (st.sub === 'pot') st.sub = 'levels'; pushControls(); specCache = climbCache = null; sync(); changed(); } }, t));
  L.left.append(
    h('h2', null, 'Вещество'),
    h('p', { class: 'lede' }, 'Испускание света разгоняет излучателя, и классическая частица в яме, излучая, раскачивается и вылетает. Иган спасает вещество квантовой механикой: энергия фотона не больше $m_{\\text{ph}}$, а уровни в глубокой яме отстоят дальше.'),
    subSeg, sl.R, presetBox, sl.lD, sl.lm, sl.ex, againBtn,
  );
  function pushControls() { subSeg.set(st.sub); for (const k of Object.keys(sl)) sl[k].set(st[k]); }

  function sync() {
    subSeg.set(st.sub);
    sl.R.hidden = st.sub !== 'pot';
    sl.lD.hidden = sl.lm.hidden = st.sub === 'pot';
    sl.ex.hidden = againBtn.hidden = st.sub !== 'levels';
    presetBox.hidden = st.sub === 'pot';
    L.note.textContent = {
      pot: 'Вверху — энергия двух одноимённых зарядов: у нас отталкивание $1/r$, у них $-\\cos(\\omega_{m} r)/r$ — вблизи притяжение, дальше чередуются гребни и впадины через $\\lambda_{\\text{min}}$. Внизу — глубина ямы в центре кластера решётки A3 (как уложены апельсины) радиуса R в зависимости от расстояния между соседями.',
      levels: 'Уровни частицы в яме $U = -D\\cdot \\sin(x)/x$: по горизонтали — момент l, по вертикали — энергия; цвет — вероятность вылета. Стрелки — один путь испусканий, выбранный по скоростям переходов: каждое испускание поднимает частицу на $\\varepsilon \\le  m_{\\text{ph}}$. Скобка — окно, куда может попасть следующий переход.',
      map: 'Что происходит с основным состоянием при разных массе частицы m и глубине ямы D. Пунктир — $\\hbar \\omega = m_{\\text{ph}}$ для гармонической ямы $(D = 3m)$: выше и левее основное состояние уже не может излучить.',
    }[st.sub];
  }

  // Полная модель: уровни с волновыми функциями, скорости дипольных переходов, вероятность вылета.
  function full() {
    if (!specCache) {
      const f = S.spectrumFull(D(), m()), R = S.transitionRates(f), e = S.escapeStats(f, R);
      const bound = f.states.filter((q) => !q.free).length;
      specCache = { f, R, e, bound };
      sl.ex.querySelector('input').max = String(Math.max(0, bound - 1));
    }
    return specCache;
  }
  const startIndex = () => Math.min(st.ex, Math.max(0, full().bound - 1));
  function getClimb() {
    if (!climbCache) { const F = full(); climbCache = S.climbWeighted(F.f, F.R, rng(st.seed * 7919 + 13), startIndex()); }
    return climbCache;
  }

  function draw() {
    const { g, W, H } = fitCanvas(canvas, svgOver), T = themeColors();
    g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
    if (st.sub === 'pot') drawPot(g, T, W, H);
    else if (st.sub === 'levels') drawLevels(g, T, W, H);
    else drawMap(g, T, W, H);
  }

  function drawPot(g, T, W, H) {
    const top = { x: 70, y: 34, w: W - 100, h: (H - 120) * 0.42 };
    const { X, Y } = frame(g, T, top, [0, 4], [-1.2, 1.2], 'r (в λ_min)', 'энергия пары одноимённых зарядов (в α·m_ph)',
      [[0, '0'], [1, '1'], [2, '2'], [3, '3'], [4, '4']], [[-1, '−1'], [0, '0'], [1, '1']]);
    const po = [], pu = [];
    for (let i = 1; i <= 600; i++) { const r = 4 * i / 600; po.push([X(r), Y(Math.max(-1.3, S.pairU(1, r)))]); pu.push([X(r), Y(Math.min(1.3, S.pairU(-1, r)))]); }
    curve(g, pu, T.ours, 1.8); curve(g, po, T.ortho, 2.4);
    label(g, T, 'у нас: отталкивание', X(0.25), Y(1.05), T.ours);
    label(g, T, 'у них: вблизи притяжение', X(0.25), Y(-1.05), T.ortho);
    const bot = { x: 70, y: top.y + top.h + 60, w: W - 100, h: (H - 120) * 0.42 };
    if (!scanCache || scanCache.R !== st.R) scanCache = { R: st.R, pts: S.scanSpacing(st.R, 0.7, 2, 130) };
    let mx = 1, mn = 0; for (const [, d] of scanCache.pts) { mx = Math.max(mx, d); mn = Math.min(mn, d); }
    const fr = frame(g, T, bot, [0.7, 2], [mn * 1.1, mx * 1.1], 'расстояние между соседями d (в λ_min)', 'глубина ямы в центре кластера D (в α·m_ph)',
      [[0.75, '0,75'], [1, '1'], [S.BEST_SPACING, '√(3/2)'], [1.5, '1,5'], [2, '2']], [[0, '0'], [mx, fmt(mx, 1)]]);
    g.strokeStyle = T.accent; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(fr.X(S.BEST_SPACING), bot.y); g.lineTo(fr.X(S.BEST_SPACING), bot.y + bot.h); g.stroke(); g.setLineDash([]);
    curve(g, scanCache.pts.map(([d, v]) => [fr.X(d), fr.Y(v)]), T.ortho, 2.2);
  }

  function drawLevels(g, T, W, H) {
    const F = full(), Dv = D(), top = S.WELL_TOP * Dv, ST = F.f.states;
    if (!F.bound) { label(g, T, 'В такой яме нет ни одного связанного уровня: частица не удерживается вовсе.', 30, 40, T.warn); return; }
    const cl = getClimb();
    let lMax = 4; for (const q of ST) if (!q.free) lMax = Math.max(lMax, q.l);
    const eLo = ST[0].E, eHi = top;
    const box = { x: 70, y: 30, w: W - 160, h: H - 80 };
    const { X, Y } = frame(g, T, box, [-0.5, lMax + 0.5], [eLo - (eHi - eLo) * 0.03, eHi + (eHi - eLo) * 0.06], 'момент l', 'энергия (в m_ph)',
      [[0, '0'], [Math.round(lMax / 2), String(Math.round(lMax / 2))], [lMax, String(lMax)]], [[eLo, fmt(eLo, 1)], [top, fmt(top, 1)]]);
    g.strokeStyle = T.warn; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(box.x, Y(top)); g.lineTo(box.x + box.w, Y(top)); g.stroke(); g.setLineDash([]);
    label(g, T, 'гребень ямы', box.x + 6, Y(top) - 6, T.warn);
    const tw = Math.max(2, Math.min(14, box.w / (lMax + 1) * 0.7));
    // уровни окрашены вероятностью вылета: зелёный — заперт, красный — выберется наверняка
    for (let i = 0; i < ST.length; i++) {
      const q = ST[i]; if (q.free || q.l > lMax) continue;
      const P = F.e.P[i];
      g.strokeStyle = P < 0.01 ? T.ok : P > 0.99 ? T.warn : T.accent; g.globalAlpha = P < 0.01 ? 0.55 : 0.95; g.lineWidth = P < 0.01 ? 1.2 : 2;
      g.beginPath(); g.moveTo(X(q.l) - tw / 2, Y(q.E)); g.lineTo(X(q.l) + tw / 2, Y(q.E)); g.stroke();
    }
    g.globalAlpha = 1;
    const P = cl.path.map((i) => ST[i]);
    for (let i = 1; i < P.length; i++) {
      const b = P[i];
      if (b.free) { arrow(g, X(P[i - 1].l), Y(P[i - 1].E), X(P[i - 1].l), Y(top) - 18, T.warn, 2, 8); label(g, T, 'вылет', X(P[i - 1].l) + 8, Y(top) - 20, T.warn); }
      else arrow(g, X(P[i - 1].l), Y(P[i - 1].E), X(b.l), Y(b.E), T.ortho, 1.6, 6);
    }
    const last = P[P.length - 1].free ? P[P.length - 2] : P[P.length - 1];
    g.fillStyle = T.accent; g.beginPath(); g.arc(X(P[0].l), Y(P[0].E), 4, 0, 2 * Math.PI); g.fill();
    g.fillStyle = cl.end === 'free' ? T.warn : T.ok; g.beginPath(); g.arc(X(last.l), Y(last.E), 5, 0, 2 * Math.PI); g.fill();
    const xw = X(last.l) + tw / 2 + 8, eTop = Math.min(last.E + 1, top + (top - eLo) * 0.05);
    g.strokeStyle = T.accent; g.lineWidth = 2; g.beginPath(); g.moveTo(xw, Y(last.E)); g.lineTo(xw + 6, Y(last.E)); g.lineTo(xw + 6, Y(eTop)); g.lineTo(xw, Y(eTop)); g.stroke();
    label(g, T, 'ε ≤ m_ph', xw + 10, Y((last.E + eTop) / 2) + 4, T.accent);
    // легенда
    const lx = box.x + box.w + 10;
    label(g, T, '— заперт', lx, box.y + 14, T.ok); label(g, T, '— может', lx, box.y + 30, T.accent); label(g, T, '  выбраться', lx, box.y + 44, T.accent); label(g, T, '— выберется', lx, box.y + 60, T.warn);
  }

  // Карта щёлкается: точка (m, D) ставится под курсор. Справа — окно основного состояния в этой точке.
  let mapGeo = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (st.sub !== 'map' || !mapGeo) return;
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, b = mapGeo.box;
    if (x < b.x || x > b.x + b.w || y < b.y || y > b.y + b.h) return;
    const fx = (x - b.x) / b.w, fy = 1 - (y - b.y) / b.h;
    st.lm = Math.log10(mapGeo.mR[0]) + fx * Math.log10(mapGeo.mR[1] / mapGeo.mR[0]);
    st.lD = Math.max(-0.3, Math.min(3, Math.log10(mapGeo.dR[0]) + fy * Math.log10(mapGeo.dR[1] / mapGeo.dR[0])));
    st.lm = Math.max(-1.3, Math.min(1.3, st.lm));
    specCache = climbCache = winCache = null; pushControls(); changed();
  });
  let winCache = null;
  function win() { const k = st.lD + ',' + st.lm; if (!winCache || winCache.k !== k) winCache = { k, w: S.groundWindow(D(), m()) }; return winCache.w; }
  function drawWindow(g, T, box) {
    const w = win();
    g.strokeStyle = T.axis; g.lineWidth = 1; g.strokeRect(box.x, box.y, box.w, box.h);
    label(g, T, 'окно основного состояния', box.x, box.y - 8, T.dim);
    if (w.E0 === null) { label(g, T, 'уровня нет', box.x + 10, box.y + 24, T.dim); return; }
    const lo = w.E0 - 0.6, hi = Math.min(w.top + 0.3, Math.max(w.E0 + 3.2, w.gap !== null ? w.E0 + w.gap * 1.25 : 0)), Y = (E) => box.y + box.h - (E - lo) / (hi - lo) * box.h;
    // окно (E₀, E₀ + m_ph]
    g.fillStyle = T.accent; g.globalAlpha = 0.15; g.fillRect(box.x, Y(Math.min(hi, w.E0 + 1)), box.w, Y(w.E0) - Y(Math.min(hi, w.E0 + 1))); g.globalAlpha = 1;
    if (w.top <= hi) { g.setLineDash([4, 3]); g.strokeStyle = T.warn; g.beginPath(); g.moveTo(box.x, Y(w.top)); g.lineTo(box.x + box.w, Y(w.top)); g.stroke(); g.setLineDash([]); label(g, T, 'гребень', box.x + box.w - 56, Y(w.top) + 14, T.warn); }
    const col = (l, E) => (E === w.E0 ? T.ortho : T.ink);
    for (const [l, arr, x0] of [[0, w.l0, 0.12], [1, w.l1, 0.58]]) {
      label(g, T, 'l = ' + l, box.x + box.w * x0, box.y + box.h + 16, T.dim);
      for (const E of arr) { if (E < lo || E > hi) continue; g.strokeStyle = col(l, E); g.lineWidth = E === w.E0 ? 3 : 2; g.beginPath(); g.moveTo(box.x + box.w * x0, Y(E)); g.lineTo(box.x + box.w * (x0 + 0.3), Y(E)); g.stroke(); }
    }
    label(g, T, 'm_ph', box.x + 4, Y(w.E0 + 0.5) + 4, T.accent);
  }
  function drawMap(g, T, W, H) {
    const box = { x: 80, y: 30, w: W - 360, h: H - 80 };
    const mR = [0.05, 20], dR = [0.5, 2000];
    const { X, Y } = frame(g, T, box, mR, dR, 'масса частицы m (в m_ph), логарифм', 'глубина ямы D (в m_ph)',
      [[0.1, '0,1'], [1, '1'], [10, '10']], [[1, '1'], [10, '10'], [100, '100'], [1000, '1000']], { x: true, y: true });
    mapGeo = { box, mR, dR };
    drawWindow(g, T, { x: box.x + box.w + 60, y: box.y + 30, w: 190, h: box.h - 80 });
    const nx = 70, ny = 50;
    if (!mapCache) {
      mapCache = new Uint8Array(nx * ny);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const mm = mR[0] * Math.pow(mR[1] / mR[0], (i + 0.5) / nx), dd = dR[0] * Math.pow(dR[1] / dR[0], (j + 0.5) / ny);
        mapCache[j * nx + i] = S.classify(dd, mm);
      }
    }
    const cw = box.w / nx, ch = box.h / ny, col = [T.grid, T.warn, T.ok];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      g.fillStyle = col[mapCache[j * nx + i]]; g.globalAlpha = 0.45;
      g.fillRect(box.x + i * cw, box.y + box.h - (j + 1) * ch, cw + 0.5, ch + 0.5);
    }
    g.globalAlpha = 1;
    const m0 = Math.max(mR[0], dR[0] / 3), m1 = Math.min(mR[1], dR[1] / 3);
    curve(g, [[X(m0), Y(3 * m0)], [X(m1), Y(3 * m1)]], T.accent, 1.5, [5, 4]);
    g.fillStyle = T.ortho; g.beginPath(); g.arc(X(m()), Y(D()), 6, 0, 2 * Math.PI); g.fill();
    g.strokeStyle = T.line; g.stroke();
    label(g, T, '■ устойчиво', box.x + 10, box.y + 18, T.ok);
    label(g, T, '■ основное состояние излучает', box.x + 10, box.y + 34, T.warn);
    label(g, T, '■ уровня нет', box.x + 10, box.y + 50, T.dim);
  }

  function passport() {
    const kids = [h('h2', null, 'Паспорт')];
    if (st.sub === 'pot') {
      let best = null; if (scanCache) for (const p of scanCache.pts) if (!best || p[1] > best[1]) best = p;
      kids.push(facts([['потенциал заряда у них', '$\\varphi = -q\\cdot \\cos(\\omega_{m} r)/(4\\pi r)$'], ['у нас', '$\\varphi = q/(4\\pi r)$'],
        best ? ['самая глубокая яма при R = ' + fmt(st.R, 1), 'd ≈ ' + fmt(best[0], 3) + ', D ≈ ' + fmt(best[1], 2) + ' α·m_ph', 'ortho'] : null,
        ['предел больших кластеров (Иган)', '$d = \\sqrt{3/2}\\cdot \\lambda_{\\text{min}} \\approx  1{,}2247$']]),
      h('div', { class: 'explain' },
        h('p', null, 'Свет у Игана — волна с наименьшей длиной $\\lambda_{\\text{min}} = 2\\pi/\\omega_{m}$, и поле заряда тоже колеблется с этим шагом. Поэтому одноимённые заряды вблизи притягиваются, а на расстоянии чередуются притяжение и отталкивание. Вещество может состоять из частиц одного знака.'),
        h('p', null, 'Если заряды уложены в решётку, их вклады в центре складываются в фазе, когда шаг решётки «попадает» в $\\lambda_{\\text{min}}$: самый короткий вектор обратной решётки A3 равен $\\omega_{m}$ при $d = \\sqrt{3/2}\\cdot \\lambda_{\\text{min}}$. Тогда глубина ямы растёт пропорционально радиусу кластера — большие кристаллы держат крепче. На конечном кластере резонанс размыт (край кластера взят мягким); с ростом R пик сужается и подходит к $\\sqrt{3/2}$.')));
    } else if (st.sub === 'levels') {
      const F = full(), Dv = D(), mv = m(), ST = F.f.states, i0 = startIndex();
      const cl = F.bound ? getClimb() : null;
      let firstLeak = -1; for (let i = 0; i < ST.length; i++) if (!ST[i].free && F.e.P[i] > 0) { firstLeak = i; break; }
      // время до первого испускания — в долях самого быстрого перехода в спектре
      let gmax = 0; for (const v of F.e.total) gmax = Math.max(gmax, v);
      const g0 = F.bound ? F.e.total[i0] : 0;
      kids.push(facts([['D', fmt(Dv, 3) + ' $m_{\\text{ph}}$'], ['m', fmt(mv, 3) + ' $m_{\\text{ph}}$'], ['$\\hbar \\omega$ у дна $/ m_{\\text{ph}}$', fmt(S.omegaOsc(Dv, mv), 3), 'ortho'],
        ['связанных уровней', String(F.bound)],
        F.bound ? ['основное состояние', fmt(ST[0].E, 3) + ' (гармонически ' + fmt(-Dv + 1.5 * S.omegaOsc(Dv, mv), 3) + ')'] : null,
        F.bound ? ['выбраться можно', firstLeak < 0 ? 'ни с какого уровня' : 'с ' + firstLeak + '-го снизу и выше'] : null,
        F.bound ? ['старт', i0 + '-й уровень: n = ' + ST[i0].n + ', l = ' + ST[i0].l] : null,
        F.bound ? ['вероятность вылета со старта', fmt(F.e.P[i0] * 100, 2) + ' %', F.e.P[i0] > 0.5 ? 'warn' : 'ok'] : null,
        F.bound && F.e.P[i0] > 0 ? ['ожидаемо фотонов до конца', fmt(F.e.Nph[i0], 2)] : null,
        F.bound ? ['темп испускания со старта', g0 > 0 ? fmt(g0 / gmax, 3) + ' от самого быстрого' : 'нуль — состояние заперто'] : null,
        cl ? ['этот путь', cl.end === 'free' ? 'вылет после ' + cl.photons.length + ' фотонов' : 'заперто после ' + cl.photons.length + ' фотонов', cl.end === 'free' ? 'warn' : 'ok'] : null]),
      fx(String.raw`-\frac{1}{2m}\Bigl(u'' - \frac{l(l+1)}{r^2}u\Bigr) - D\,\frac{\sin r}{r}\,u = E\,u`, String.raw`\Gamma(a\to b) \propto \Bigl|\int u_a\,r\,u_b\,dr\Bigr|^2 A(l\to l')\,\frac{\kappa\,(2\varepsilon^2+1)}{3}`, String.raw`\kappa = \sqrt{1-\varepsilon^2},\quad 0 < \varepsilon \le m_{\text{ph}},\quad \text{переход вверх}`),
      h('div', { class: 'explain' },
        h('p', null, 'У них испускание фотона идёт вместе с переходом частицы вверх. Переход возможен, только если выше есть уровень с моментом $l \\pm  1$ не дальше чем на $m_{\\text{ph}}$, а как часто он идёт, решает дипольный матричный элемент и плотность состояний риманова света. Уровни окрашены вероятностью вылета: из зелёных подняться нельзя вовсе, из красных частица выберется наверняка.'),
        h('p', null, 'В глубокой яме у дна уровни отстоят на $\\hbar \\omega > m_{\\text{ph}}$, и основное состояние заперто. Выше уровни сгущаются, и с некоторой высоты частица снова может излучать и взбираться до гребня. Устойчивому веществу нужен запас — множитель надёжности S у Игана: иначе тепловое возбуждение поднимет частицу туда, откуда она выбирается сама.'),
        h('p', null, 'Множитель $\\kappa(2\\varepsilon^{2} + 1)/3$: медленный свет $(\\varepsilon \\to  m_{\\text{ph}})$ почти не испускается — у него нет фазового объёма; мягкие фотоны уносятся в основном продольной модой, поле которой не слабеет с частотой.')));
    } else {
      const c = S.classify(D(), m()), w = win();
      kids.push(facts([['D', fmt(D(), 3)], ['m', fmt(m(), 3)], ['основное состояние', ['уровня нет', 'излучает', 'устойчиво'][c], ['', 'warn', 'ok'][c]],
        w.E0 !== null ? ['$E_{0}$', fmt(w.E0, 3)] : null, w.E0 !== null ? ['$\\hbar \\omega$ у дна', fmt(S.omegaOsc(D(), m()), 3) + ' $m_{\\text{ph}}$'] : null,
        w.E0 !== null ? ['ближайший уровень $l = 1$ выше', w.gap === null ? 'нет под гребнем' : '+' + fmt(w.gap, 3) + ' $m_{\\text{ph}}$', w.gap !== null && w.gap <= 1 ? 'warn' : 'ok'] : null,
        w.E0 !== null ? ['до гребня', fmt(w.toCrest, 3) + ' $m_{\\text{ph}}$', w.toCrest <= 1 ? 'warn' : ''] : null]),
        h('div', { class: 'presets' }, h('button', { onclick: () => { st.sub = 'levels'; sync(); changed(); } }, 'открыть лестницу этой точки')),
        h('div', { class: 'explain' },
          h('p', null, 'Граница проходит около $\\hbar \\omega = m_{\\text{ph}}$, то есть $D \\approx  3m$: лёгкой частице нужна более глубокая яма. А глубина ямы растёт с размером кристалла (вкладка «заряд и кристалл»): маленькие скопления вещества у Игана неустойчивы, большие кристаллы — устойчивы.'),
          h('p', null, 'Карта считает только основное состояние и переходы из него $(l = 0 \\to  l = 1)$. Щёлкните по карте, чтобы поставить точку; справа — её окно: основное состояние, полоса шириной $m_{\\text{ph}}$ над ним и уровни $l = 1$. Если в полосу попадает уровень или гребень — фотон испустить можно, и основное состояние излучает.')));
    }
    kids.push(h('p', { class: 'model' }, 'Потенциал заряда — Иган, «Riemannian Electromagnetism [Extra]»; кластер — прямая сумма по узлам. Форма ямы $-D\\cdot \\sin(x)/x$ и критерий «зазор $\\le  m_{\\text{ph}}$» — по «Riemannian Quantum Mechanics»; уровни и функции — численное решение радиального уравнения Шрёдингера; скорости переходов — золотое правило с дипольным элементом и плотностью состояний риманова света (модель, относительные единицы).'));
    L.right.replaceChildren(...kids);
  }

  return {
    id: 'matter', title: 'Вещество', hint: 'Заряд, кристалл, квантовая устойчивость', el: L.el,
    activate() { sync(); draw(); passport(); },
    redraw() { if (!L.el.hidden) { draw(); passport(); } },
    getState: () => ({ ...st }),
    setState(s) { st = merge(DEF, s); if (!subs.includes(st.sub)) st.sub = 'pot'; specCache = climbCache = scanCache = null; pushControls(); },
    exportCanvas: () => canvas,
    exportSvg: () => { const s = new SvgContext(canvas.width, canvas.height); svgOver = s; try { draw(); } finally { svgOver = null; } draw(); return s.toString(); },
  };
}

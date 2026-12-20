// «Вещество»: риманов потенциал заряда, кристалл-кластер и квантовая лестница, которая запирает испускание.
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
    R: slider({ label: 'Радиус кластера R (в λ_min)', min: 3, max: 12, step: 0.5, value: st.R, show: (v) => fmt(v, 1), onInput: (v) => { st.R = v; scanCache = null; changed(); } }),
    lD: slider({ label: 'Глубина ямы D (в m_ph = ħω_m)', min: -0.3, max: 3.3, step: 0.01, value: st.lD, show: (u) => fmt(Math.pow(10, u), 3), onInput: (v) => { st.lD = v; specCache = climbCache = null; changed(); } }),
    lm: slider({ label: 'Масса частицы m (в m_ph)', min: -1.3, max: 1.3, step: 0.01, value: st.lm, show: (u) => fmt(Math.pow(10, u), 3), onInput: (v) => { st.lm = v; specCache = climbCache = null; changed(); } }),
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
    h('p', { class: 'lede' }, 'Испускание света разгоняет излучателя, и классическая частица в яме, излучая, раскачивается и вылетает. Иган спасает вещество квантовой механикой: энергия фотона не больше m_ph, а уровни в глубокой яме отстоят дальше.'),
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
      pot: 'Вверху — энергия двух одноимённых зарядов: у нас отталкивание 1/r, у них −cos(ω_m r)/r — вблизи притяжение, дальше чередуются гребни и впадины через λ_min. Внизу — глубина ямы в центре кластера решётки A3 (как уложены апельсины) радиуса R в зависимости от расстояния между соседями.',
      levels: 'Уровни частицы в яме U = −D·sin(x)/x: по горизонтали — момент l, по вертикали — энергия. Стрелки — испускания: каждое поднимает частицу на ε ≤ m_ph (у них переходы при испускании идут вверх). Скобка — окно, куда может попасть следующий переход.',
      map: 'Что происходит с основным состоянием при разных массе частицы m и глубине ямы D. Пунктир — ħω = m_ph для гармонической ямы (D = 3m): выше и левее основное состояние уже не может излучить.',
    }[st.sub];
  }

  function spec() {
    if (!specCache) { specCache = S.spectrum(D(), m()); sl.ex.querySelector('input').max = String(Math.max(0, specCache.length - 1)); }
    return specCache;
  }
  function getClimb() {
    if (!climbCache) climbCache = S.climb(spec(), D(), rng(st.seed * 7919 + 13), Math.min(st.ex, Math.max(0, spec().length - 1)));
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
    const sp = spec(), Dv = D(), top = S.WELL_TOP * Dv;
    if (!sp.length) { label(g, T, 'В такой яме нет ни одного связанного уровня: частица не удерживается вовсе.', 30, 40, T.warn); return; }
    const cl = getClimb();
    let lMax = 0; for (const s of sp) lMax = Math.max(lMax, s.l);
    lMax = Math.max(4, lMax);
    // по вертикали показываем окрестность пути, иначе вся яма
    let eLo = sp[0].E, eHi = top;
    const box = { x: 70, y: 30, w: W - 140, h: H - 80 };
    const { X, Y } = frame(g, T, box, [-0.5, lMax + 0.5], [eLo - (eHi - eLo) * 0.03, eHi + (eHi - eLo) * 0.06], 'момент l', 'энергия (в m_ph)',
      [[0, '0'], [Math.round(lMax / 2), String(Math.round(lMax / 2))], [lMax, String(lMax)]], [[eLo, fmt(eLo, 1)], [top, fmt(top, 1)]]);
    label(g, T, 'гребень ямы', box.x + 6, Y(top) - 6, T.warn);
    g.strokeStyle = T.warn; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(box.x, Y(top)); g.lineTo(box.x + box.w, Y(top)); g.stroke(); g.setLineDash([]);
    const tw = Math.max(2, Math.min(14, box.w / (lMax + 1) * 0.7));
    g.strokeStyle = T.ink; g.globalAlpha = 0.55; g.lineWidth = 1.2;
    for (const s of sp) { g.beginPath(); g.moveTo(X(s.l) - tw / 2, Y(s.E)); g.lineTo(X(s.l) + tw / 2, Y(s.E)); g.stroke(); }
    g.globalAlpha = 1;
    // путь испусканий
    const P = cl.path;
    for (let i = 1; i < P.length; i++) arrow(g, X(P[i - 1].l), Y(P[i - 1].E), X(P[i].l), Y(P[i].E), T.ortho, 1.6, 6);
    if (P.length) {
      const last = P[P.length - 1];
      g.fillStyle = cl.end === 'free' ? T.warn : T.ok; g.beginPath(); g.arc(X(last.l), Y(last.E), 5, 0, 2 * Math.PI); g.fill();
      g.fillStyle = T.accent; g.beginPath(); g.arc(X(P[0].l), Y(P[0].E), 4, 0, 2 * Math.PI); g.fill();
      // окно испускания над последним состоянием
      const xw = X(last.l) + tw / 2 + 8, eTop = Math.min(last.E + 1, top + (top - eLo) * 0.05);
      g.strokeStyle = T.accent; g.lineWidth = 2; g.beginPath(); g.moveTo(xw, Y(last.E)); g.lineTo(xw + 6, Y(last.E)); g.lineTo(xw + 6, Y(eTop)); g.lineTo(xw, Y(eTop)); g.stroke();
      label(g, T, 'ε ≤ m_ph', xw + 10, Y((last.E + eTop) / 2) + 4, T.accent);
      if (cl.end === 'free') { arrow(g, X(last.l), Y(last.E), X(last.l), Y(top) - 18, T.warn, 2, 8); label(g, T, 'вылет', X(last.l) + 8, Y(top) - 20, T.warn); }
    }
  }

  function drawMap(g, T, W, H) {
    const box = { x: 80, y: 30, w: W - 120, h: H - 80 };
    const mR = [0.05, 20], dR = [0.5, 2000];
    const { X, Y } = frame(g, T, box, mR, dR, 'масса частицы m (в m_ph), логарифм', 'глубина ямы D (в m_ph)',
      [[0.1, '0,1'], [1, '1'], [10, '10']], [[1, '1'], [10, '10'], [100, '100'], [1000, '1000']], { x: true, y: true });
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
      kids.push(facts([['потенциал заряда у них', 'φ = −q·cos(ω_m r)/(4πr)'], ['у нас', 'φ = q/(4πr)'],
        best ? ['самая глубокая яма при R = ' + fmt(st.R, 1), 'd ≈ ' + fmt(best[0], 3) + ', D ≈ ' + fmt(best[1], 2) + ' α·m_ph', 'ortho'] : null,
        ['предел больших кластеров (Иган)', 'd = √(3/2)·λ_min ≈ 1,2247']]),
      h('div', { class: 'explain' },
        h('p', null, 'Свет у Игана — волна с наименьшей длиной λ_min = 2π/ω_m, и поле заряда тоже колеблется с этим шагом. Поэтому одноимённые заряды вблизи притягиваются, а на расстоянии чередуются притяжение и отталкивание. Вещество может состоять из частиц одного знака.'),
        h('p', null, 'Если заряды уложены в решётку, их вклады в центре складываются в фазе, когда шаг решётки «попадает» в λ_min: самый короткий вектор обратной решётки A3 равен ω_m при d = √(3/2)·λ_min. Тогда глубина ямы растёт пропорционально радиусу кластера — большие кристаллы держат крепче. На конечном кластере резонанс размыт (край кластера взят мягким); с ростом R пик сужается и подходит к √(3/2).')));
    } else if (st.sub === 'levels') {
      const sp = spec(), Dv = D(), mv = m();
      const cl = sp.length ? getClimb() : null, leak = sp.length ? S.firstLeaky(sp, Dv) : 0;
      kids.push(facts([['D', fmt(Dv, 3) + ' m_ph'], ['m', fmt(mv, 3) + ' m_ph'], ['ħω у дна / m_ph', fmt(S.omegaOsc(Dv, mv), 3), 'ortho'],
        ['связанных уровней', String(sp.length)],
        sp.length ? ['основное состояние', fmt(sp[0].E, 3) + ' (гармонически ' + fmt(-Dv + 1.5 * S.omegaOsc(Dv, mv), 3) + ')'] : null,
        sp.length ? ['излучать могут уровни', leak >= sp.length ? 'никакие' : 'с ' + leak + '-го снизу'] : null,
        cl ? ['исход', cl.end === 'free' ? 'вылет после ' + cl.photons.length + ' фотонов' : cl.end === 'stuck' ? 'заперто после ' + cl.photons.length + ' фотонов' : '—', cl.end === 'free' ? 'warn' : 'ok'] : null]),
      h('div', { class: 'formula' }, '−(1/2m)(u″ − l(l+1)u/r²) − D·sin(r)/r·u = E u\nħω = m_ph·√(D/(3m))  у дна\nпереход вверх: l → l ± 1, 0 < ε ≤ m_ph'),
      h('div', { class: 'explain' },
        h('p', null, 'У них испускание фотона идёт вместе с переходом частицы вверх. Классически частица излучала бы непрерывно и раскачивалась до вылета. Квантово переход возможен, только если над частицей есть уровень с подходящим моментом не дальше чем на m_ph — больше фотон унести не может.'),
        h('p', null, 'В глубокой яме у дна уровни отстоят на ħω > m_ph, и основное состояние заперто. Но яма не параболическая: выше уровни сгущаются, и с некоторой высоты частица снова может излучать и взбираться до гребня. Поэтому устойчивому веществу нужен запас — Иган вводит множитель надёжности S, — иначе тепловое возбуждение поднимет частицу туда, откуда она уже выбирается сама.')));
    } else {
      const c = S.classify(D(), m());
      kids.push(facts([['D', fmt(D(), 3)], ['m', fmt(m(), 3)], ['основное состояние', ['уровня нет', 'излучает', 'устойчиво'][c], ['', 'warn', 'ok'][c]]]),
        h('div', { class: 'explain' },
          h('p', null, 'Граница проходит около ħω = m_ph, то есть D ≈ 3m: лёгкой частице нужна более глубокая яма. А глубина ямы растёт с размером кристалла (вкладка «заряд и кристалл»): маленькие скопления вещества у Игана неустойчивы, большие кристаллы — устойчивы.'),
          h('p', null, 'Карта считает только основное состояние и переходы из него (l = 0 → l = 1); точку можно перетащить ползунками и посмотреть лестницу целиком.')));
    }
    kids.push(h('p', { class: 'model' }, 'Потенциал заряда — Иган, «Riemannian Electromagnetism [Extra]»; кластер — прямая сумма по узлам. Форма ямы −D·sin(x)/x и критерий «зазор ≤ m_ph» — по «Riemannian Quantum Mechanics»; уровни — численное решение радиального уравнения Шрёдингера, вероятности переходов не учитываются (выбор случаен среди разрешённых).'));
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

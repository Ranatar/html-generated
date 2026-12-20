// «Поляризация»: три моды света — две поперечные и продольная, поляроиды, поля E и B.
import { fx, tn } from '../tex.js';
import { h, seg, slider, check, facts, fmt } from '../dom.js';
import { instrument, canvasIn, rafThrottle } from '../layout.js';
import { themeColors } from '../../render/plane.js';
import { SvgContext } from '../../render/svgctx.js';
import { fitCanvas, frame, curve, arrow, label } from '../chart.js';
import * as P from '../../core/polar.js';
import { DEG } from '../../core/light.js';
import { merge } from '../state.js';

const DEF = { sub: 'modes', ph: 45, a: 0, mode: 'L', inp: 'u', n: 2, t1: 90, p1: 0, t2: 90, p2: 90, t3: 0, p3: 0 };
const MODE_NAME = { y: 'поперечная y', z: 'поперечная z', L: 'продольная' };

export function createPolar(ctx) {
  const L = instrument('polar');
  let st = { ...DEF };
  const canvas = canvasIn(L.stage);
  let svgOver = null, raf = 0, phase = 0, running = false;
  const redraw = rafThrottle(() => { draw(); passport(); });
  const changed = () => { redraw(); ctx.onState(); };

  const subSeg = seg([['modes', 'три моды'], ['filters', 'поляроиды'], ['fields', 'поля E и B']], st.sub, (v) => { st.sub = v; sync(); changed(); });
  const modeSeg = seg([['y', 'y'], ['z', 'z'], ['L', 'продольная']], st.mode, (v) => { st.mode = v; changed(); });
  const inpSeg = seg([['u', 'неполяризованный'], ['y', 'мода y'], ['z', 'мода z'], ['L', 'продольная']], st.inp, (v) => { st.inp = v; changed(); });
  const nSeg = seg([['1', 'один'], ['2', 'два'], ['3', 'три']], String(st.n), (v) => { st.n = Number(v); sync(); changed(); });
  const S = (key, label, min, max) => slider({ label, min, max, step: 1, value: st[key], show: (v) => fmt(v, 0) + '°', onInput: (v) => { st[key] = v; changed(); } });
  const sl = {
    ph: S('ph', 'Угол φ на окружности дисперсии (v = tg φ)', 0, 89), a: S('a', 'Отсчёт наблюдателя: поворот на угол', -60, 60),
    t1: S('t1', '1-й поляроид: проволоки под углом к лучу', 0, 90), p1: S('p1', '1-й: азимут вокруг луча (от y)', 0, 180),
    t2: S('t2', '2-й: угол к лучу', 0, 90), p2: S('p2', '2-й: азимут', 0, 180),
    t3: S('t3', '3-й: угол к лучу', 0, 90), p3: S('p3', '3-й: азимут', 0, 180),
  };
  const anim = check('волна бежит', true, (v) => { running = v; if (v) loop(); });
  running = true;
  const presetBox = h('div', { class: 'presets' });
  const PRE = [
    ['Скрещённые поляроиды', { sub: 'filters', inp: 'u', n: 2, t1: 90, p1: 0, t2: 90, p2: 90 }],
    ['…и третий вдоль луча', { sub: 'filters', inp: 'u', n: 3, t1: 90, p1: 0, t2: 90, p2: 90, t3: 0, p3: 0 }],
    ['Поляроид вдоль луча', { sub: 'filters', inp: 'u', n: 1, t1: 0, p1: 0 }],
    ['Бесконечно быстрый свет', { sub: 'modes', ph: 89, mode: 'y', a: 0 }],
  ];
  for (const [t, p] of PRE) presetBox.append(h('button', { onclick: () => { st = { ...st, ...p }; pushControls(); sync(); changed(); } }, t));
  L.left.append(
    h('h2', null, 'Поляризация'),
    h('p', { class: 'lede' }, 'Свет у них — векторная волна с $|k| = \\omega_{m}$, и вектор поляризации $A_{0}$ перпендикулярен k в четырёхмерии. Перпендикуляров три: два видны поперечными, третий — продольным. В самом четырёхмерии все три равноправны.'),
    subSeg, presetBox, sl.ph, modeSeg, sl.a, anim, inpSeg, nSeg, sl.t1, sl.p1, sl.t2, sl.p2, sl.t3, sl.p3,
  );
  function pushControls() { subSeg.set(st.sub); modeSeg.set(st.mode); inpSeg.set(st.inp); nSeg.set(String(st.n)); for (const k of Object.keys(sl)) sl[k].set(st[k]); }

  function sync() {
    subSeg.set(st.sub);
    const m = st.sub === 'modes', f = st.sub === 'filters';
    sl.ph.hidden = st.sub === 'fields' ? false : !m; modeSeg.hidden = !m; sl.a.hidden = !m; anim.hidden = !m;
    inpSeg.hidden = nSeg.hidden = !f;
    sl.t1.hidden = sl.p1.hidden = !f; sl.t2.hidden = sl.p2.hidden = !(f && st.n >= 2); sl.t3.hidden = sl.p3.hidden = !(f && st.n >= 3);
    L.note.textContent = {
      modes: 'Слева — плоскость (t, x): волновой вектор k и продольный вектор поляризации, перпендикулярный k. Справа — луч вдоль x в пространстве: золотые стрелки — электрическое поле, серебряные — магнитное. Поворот отсчёта меняет $\\varphi$, но не меняет вид моды.',
      filters: 'Свет проходит цепочку поляроидов — сеток проволок, гасящих электрическое поле вдоль проволок. Столбики — доля прошедших фотонов: золото — у них (три моды), серебро — у нас (две). Поляроид с проволоками вдоль луча у нас ничего не делает.',
      fields: 'Амплитуды электрического и магнитного полей моды при единичной амплитуде $A_{0}$, в зависимости от скорости света. У нас для света $E = B$ при любой частоте и продольной моды нет.',
    }[st.sub];
    if (m && running) loop(); else cancelAnimationFrame(raf);
  }
  function loop() {
    cancelAnimationFrame(raf);
    if (!running || st.sub !== 'modes' || L.el.hidden) return;
    phase += 0.02; draw();
    raf = requestAnimationFrame(loop);
  }

  const wires = () => [[st.t1, st.p1], [st.t2, st.p2], [st.t3, st.p3]].slice(0, st.n).map(([t, p]) => P.dirOf(t * DEG, p * DEG));
  function rhoIn(sigma) {
    if (st.inp === 'u') return P.rhoUnpolarized(sigma);
    if (st.inp === 'L' && sigma < 0) return null;
    return P.rhoPure(P.eDir(st.inp));
  }

  function draw() {
    const { g, W, H } = fitCanvas(canvas, svgOver), T = themeColors();
    g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
    if (st.sub === 'modes') drawModes(g, T, W, H);
    else if (st.sub === 'filters') drawFilters(g, T, W, H);
    else drawFields(g, T, W, H);
  }

  // косоугольная проекция пространства: x вправо, y вверх, z — вглубь
  const proj = (cx, cy, s) => (v) => [cx + s * (v[0] + 0.45 * v[2]), cy - s * (v[1] + 0.3 * v[2])];

  function drawModes(g, T, W, H) {
    const phi = (st.ph - st.a) * DEG;
    // плоскость (t, x): t вверх, x вправо
    const R0 = Math.min(W * 0.16, H * 0.3), cx = 40 + R0 * 1.3, cy = H * 0.5;
    g.strokeStyle = T.grid; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, R0, 0, 2 * Math.PI); g.stroke();
    arrow(g, cx, cy + R0 * 1.25, cx, cy - R0 * 1.25, T.axis, 1, 6); arrow(g, cx - R0 * 1.25, cy, cx + R0 * 1.25, cy, T.axis, 1, 6);
    label(g, T, 't', cx + 6, cy - R0 * 1.2); label(g, T, 'x', cx + R0 * 1.2, cy - 8);
    const k = P.kOf(phi), eL = P.polVec('L', phi);
    arrow(g, cx, cy, cx + R0 * k[1], cy - R0 * k[0], T.accent, 2.4, 9);
    label(g, T, 'k', cx + R0 * k[1] + 6, cy - R0 * k[0] - 4, T.accent);
    arrow(g, cx, cy, cx + R0 * 0.8 * eL[1], cy - R0 * 0.8 * eL[0], T.ortho, 2.4, 9);
    label(g, T, 'A₀ продольной', cx + R0 * 0.8 * eL[1] + 6, cy - R0 * 0.8 * eL[0] + 14, T.ortho);
    // проекции на оси
    g.strokeStyle = T.ortho; g.setLineDash([3, 3]); g.lineWidth = 1;
    g.beginPath(); g.moveTo(cx + R0 * 0.8 * eL[1], cy - R0 * 0.8 * eL[0]); g.lineTo(cx + R0 * 0.8 * eL[1], cy); g.stroke();
    g.beginPath(); g.moveTo(cx + R0 * 0.8 * eL[1], cy - R0 * 0.8 * eL[0]); g.lineTo(cx, cy - R0 * 0.8 * eL[0]); g.stroke(); g.setLineDash([]);
    label(g, T, 'v = tg φ = ' + (Math.abs(Math.cos(phi)) < 1e-3 ? '∞' : fmt(Math.tan(phi), 3)), cx - R0, cy + R0 * 1.25 + 22);
    label(g, T, 'A₀ = (−sin φ, cos φ) в (t, x): пространственная часть ∥ лучу', cx - R0, cy + R0 * 1.25 + 40);
    // луч в пространстве
    const x0 = cx + R0 * 1.6, x1 = W - 40, mid = H * 0.5, sc = Math.min(70, H * 0.16);
    const pr = proj(0, 0, 1), len = (x1 - x0) / sc;
    const toS = (v) => { const p = pr(v); return [x0 + p[0] * sc, mid + p[1] * sc]; };
    g.strokeStyle = T.axis; g.lineWidth = 1;
    const a0 = toS([0, 0, 0]), a1 = toS([len - 0.5, 0, 0]); arrow(g, a0[0], a0[1], a1[0], a1[1], T.axis, 1, 6); label(g, T, 'луч (x)', a1[0] - 40, a1[1] + 18);
    const f = P.modeFields(st.mode, phi), K = 2.5 * Math.sin(phi), Om = 2.5 * Math.cos(phi); // волна cos(κx − νt), масштаб условный
    const n = 34;
    for (let i = 0; i <= n; i++) {
      const x = (len - 1) * i / n, c = Math.cos(K * x - Om * phase * 3);
      const base = toS([x, 0, 0]);
      const E = f.E.map((q) => q * c), B = f.B.map((q) => q * c);
      // продольное поле рисуем сдвигом вдоль луча, со смещением вверх, чтобы было видно
      if (st.mode === 'L') {
        // продольная волна: слои сжатия-разрежения и стрелка поля вдоль луча
        const xs = x + 0.12 * E[0], s0 = toS([xs, -0.8, 0]), s1 = toS([xs, 0.8, 0]);
        g.strokeStyle = T.ortho; g.globalAlpha = 0.35 + 0.3 * Math.abs(c); g.lineWidth = 1; g.beginPath(); g.moveTo(s0[0], s0[1]); g.lineTo(s1[0], s1[1]); g.stroke(); g.globalAlpha = 1;
        const e2 = toS([x + 0.45 * E[0], 0, 0]); arrow(g, base[0], base[1], e2[0], e2[1], T.ortho, 1.8, 5);
      }
      else { const e = toS([x + 0, E[1], E[2]]); arrow(g, base[0], base[1], e[0], e[1], T.ortho, 1.8, 5); }
      const bb = toS([x, B[1] * 0.85, B[2] * 0.85]); if (Math.hypot(B[1], B[2]) > 0.02) arrow(g, base[0], base[1], bb[0], bb[1], T.ours, 1.2, 4);
    }
    label(g, T, 'мода: ' + MODE_NAME[st.mode] + ';  |E| = ' + fmt(P.norm3(f.E), 3) + ',  |B| = ' + fmt(P.norm3(f.B), 3), x0, 30, T.ortho);
  }

  function drawFilters(g, T, W, H) {
    const ws = wires(), ro = rhoIn(1), ru = rhoIn(-1);
    const fo = ro ? P.through(ro, ws).fractions : [], fu = ru ? P.through(ru, ws).fractions : [];
    const n = ws.length, x0 = 70, span = W - 140, cy = H * 0.34, sc = Math.min(60, H * 0.12);
    const pr = proj(0, 0, 1);
    const pos = (i) => x0 + span * (i + 1) / (n + 1.5);
    g.strokeStyle = T.axis; arrow(g, x0 - 20, cy, W - 30, cy, T.axis, 1.2, 7); label(g, T, 'луч', W - 60, cy + 18);
    label(g, T, 'вход: ' + (st.inp === 'u' ? 'неполяризованный' : MODE_NAME[st.inp]), x0 - 20, cy - sc * 1.3);
    ws.forEach((w, i) => {
      const x = pos(i);
      // рамка поляроида в плоскости y–z (косо)
      const c = [[0, -1, -1], [0, 1, -1], [0, 1, 1], [0, -1, 1]].map((v) => { const p = pr(v); return [x + p[0] * sc * 0.8, cy + p[1] * sc * 0.8]; });
      g.strokeStyle = T.line; g.lineWidth = 1.2; g.beginPath(); g.moveTo(c[0][0], c[0][1]); for (const q of c.slice(1)) g.lineTo(q[0], q[1]); g.closePath(); g.stroke();
      // проволоки: несколько отрезков вдоль w
      for (let j = -2; j <= 2; j++) {
        const perp = Math.abs(w[0]) > 0.9 ? [0, 1, 0] : [0, -w[2], w[1]]; const pn = Math.hypot(...perp) || 1;
        const o = perp.map((q) => q / pn * j * 0.3);
        const p0 = pr([o[0] - w[0] * 0.9, o[1] - w[1] * 0.9, o[2] - w[2] * 0.9]), p1 = pr([o[0] + w[0] * 0.9, o[1] + w[1] * 0.9, o[2] + w[2] * 0.9]);
        g.strokeStyle = T.accent; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + p0[0] * sc * 0.8, cy + p0[1] * sc * 0.8); g.lineTo(x + p1[0] * sc * 0.8, cy + p1[1] * sc * 0.8); g.stroke();
      }
      label(g, T, (i + 1) + '-й', x - 10, cy + sc * 1.3);
    });
    // столбики
    const bb = { x: x0, y: H * 0.58, w: span, h: H * 0.32 };
    const { X, Y } = frame(g, T, bb, [0, n + 1], [0, 1], '', 'доля прошедших фотонов', [], [[0, '0'], [1 / 3, '1/3'], [0.5, '1/2'], [2 / 3, '2/3'], [1, '1']]);
    const bw = Math.min(28, bb.w / (n + 1) / 3);
    const all = (arr) => [1].concat(arr);
    [[all(fo), T.ortho, -1, ro], [all(fu), T.ours, 1, ru]].forEach(([arr, col, side, ok]) => {
      if (!ok) return;
      arr.forEach((v, i) => { g.fillStyle = col; g.fillRect(X(i + 0.5) + side * bw * 0.55 - bw / 2, Y(v), bw, Y(0) - Y(v)); label(g, T, fmt(v, 3), X(i + 0.5) + side * bw * 0.55 - bw / 2, Y(v) - 4, col); });
    });
    for (let i = 0; i <= n; i++) label(g, T, i === 0 ? 'вход' : 'после ' + i + '-го', X(i + 0.5) - 24, bb.y + bb.h + 16);
    if (!ru) label(g, T, 'у нас продольной моды нет', bb.x + 10, bb.y + 16, T.ours);
  }

  function drawFields(g, T, W, H) {
    const box = { x: 70, y: 36, w: W * 0.6 - 90, h: H - 100 };
    const { X, Y } = frame(g, T, box, [0, 90], [0, 1.1], 'угол φ: 0° — медленный свет, 45° — синий (v = 1), 90° — бесконечно быстрый', 'амплитуда поля при |A₀| = 1',
      [[0, '0°'], [45, '45°'], [90, '90°']], [[0, '0'], [0.5, '0,5'], [1, '1']]);
    const pts = (fn) => { const a = []; for (let i = 0; i <= 180; i++) { const ph = i / 2 * DEG; a.push([X(i / 2), Y(fn(ph))]); } return a; };
    curve(g, pts(() => 1), T.ortho, 3);
    curve(g, pts((ph) => P.norm3(P.modeFields('y', ph).E)), T.ortho, 2, [6, 4]);
    curve(g, pts((ph) => P.norm3(P.modeFields('y', ph).B)), T.ours, 2, [6, 4]);
    g.strokeStyle = T.accent; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(X(st.ph), box.y); g.lineTo(X(st.ph), box.y + box.h); g.stroke(); g.setLineDash([]);
    label(g, T, 'продольная: |E| = ω_m, B = 0', X(2), Y(1) - 8, T.ortho);
    label(g, T, 'поперечные: |E| = ν = cos φ', X(4), Y(0.85), T.ortho);
    label(g, T, 'поперечные: |B| = κ = sin φ', X(55), Y(0.62), T.ours);
    // точки на кривых при выбранном φ
    const ph = st.ph * DEG;
    for (const [v, col] of [[1, T.ortho], [Math.cos(ph), T.ortho], [Math.sin(ph), T.ours]]) { g.fillStyle = col; g.beginPath(); g.arc(X(st.ph), Y(v), 5, 0, 2 * Math.PI); g.fill(); }
    // справа: три моды при этом φ — луч вдоль x, стрелки E (золото) и B (серебро)
    const rx = W * 0.6 + 10, rw = W * 0.4 - 30, ph3 = (H - 60) / 3, sc = Math.min(rw * 0.32, ph3 * 0.34);
    const pr = proj(0, 0, 1);
    MODE_ORDER.forEach((mode, i) => {
      const f = P.modeFields(mode, ph), cy = 40 + i * ph3 + ph3 * 0.55, cx = rx + rw * 0.28;
      const toS = (v) => { const q = pr(v); return [cx + q[0] * sc, cy + q[1] * sc]; };
      const a0 = toS([-0.8, 0, 0]), a1 = toS([1.15, 0, 0]);
      arrow(g, a0[0], a0[1], a1[0], a1[1], T.axis, 1, 6); label(g, T, 'луч', a0[0], a0[1] + 16, T.dim);
      const o = toS([0, 0, 0]), e = toS(f.E), b = toS(f.B);
      if (P.norm3(f.E) > 1e-3) arrow(g, o[0], o[1], e[0], e[1], T.ortho, 2.6, 8);
      if (P.norm3(f.B) > 1e-3) arrow(g, o[0], o[1], b[0], b[1], T.ours, 2.6, 8);
      label(g, T, MODE_NAME[mode], rx, cy - ph3 * 0.42, T.ink);
      const e2 = P.norm3(f.E) ** 2, b2 = P.norm3(f.B) ** 2;
      label(g, T, '|E| = ' + fmt(Math.sqrt(e2), 2) + ',  |B| = ' + fmt(Math.sqrt(b2), 2), rx + rw * 0.66, cy - 6, T.dim);
      label(g, T, '|E|² − |B|² = ' + fmt(e2 - b2, 2), rx + rw * 0.66, cy + 12, e2 - b2 < 0 ? T.warn : T.dim);
    });
  }
  const MODE_ORDER = ['y', 'z', 'L'];

  function passport() {
    const kids = [h('h2', null, 'Паспорт')];
    if (st.sub === 'modes') {
      const phi = (st.ph - st.a) * DEG, f = P.modeFields(st.mode, phi), A = P.polVec(st.mode, phi);
      kids.push(facts([['$\\varphi$ в этом отсчёте', fmt(st.ph - st.a, 0) + '°'], ['скорость v', Math.abs(Math.cos(phi)) < 1e-3 ? '∞' : fmt(Math.tan(phi), 3)],
        ['мода', MODE_NAME[st.mode], 'ortho'], ['A₀ (t; x, y, z)', A.map((q) => fmt(q, 3)).join('; ')],
        ['E', f.E.map((q) => fmt(q, 3)).join('; ')], ['B', f.B.map((q) => fmt(q, 3)).join('; ')]]),
      fx(String.raw`A = A_0\sin(k\cdot x),\quad |k| = \omega_m,\quad A_0\cdot k = 0`, String.raw`F = k\wedge A_0:\qquad E_i = k_tA_i - k_iA_t`),
      h('div', { class: 'explain' },
        h('p', null, 'Для луча вдоль x вектор k лежит в плоскости (t, x). Перпендикулярные ему направления — y, z и одно направление в самой плоскости (t, x). Последнее, спроецированное в пространство, смотрит вдоль луча: это продольная мода. У неё есть и временная составляющая $A_{t} = -\\sin \\varphi$.'),
        h('p', null, 'Электрическое поле продольной моды всегда направлено вдоль луча и равно $\\omega_{m}$, магнитного нет. У поперечных $E = \\cos \\varphi, B = \\sin \\varphi$: медленный свет почти чисто электрический, бесконечно быстрый — чисто магнитный. Поверните отсчёт: $\\varphi$ меняется, вид моды — нет.')));
    } else if (st.sub === 'filters') {
      const ws = wires(), ro = rhoIn(1), ru = rhoIn(-1);
      const fo = ro ? P.through(ro, ws).fractions : [], fu = ru ? P.through(ru, ws).fractions : [];
      kids.push(facts([['поляроидов', String(ws.length)], ['прошло у них', fmt(fo[fo.length - 1], 4), 'ortho'], ['прошло у нас', ru ? fmt(fu[fu.length - 1], 4) : '— (такой моды нет)']]),
        fx(String.raw`\rho_{\text{неполяр}} = \tfrac13 I\ (\text{у них}),\qquad \tfrac12(\hat y\hat y^{\mathsf T} + \hat z\hat z^{\mathsf T})\ (\text{у нас})`, String.raw`\text{сетка: } P = I - \hat w\hat w^{\mathsf T}`, String.raw`\text{доля} = \mathrm{Tr}\bigl(P_n\cdots P_1\,\rho\,P_1\cdots P_n\bigr)`),
        h('div', { class: 'explain' },
          h('p', null, 'Неполяризованный свет поровну делится между тремя модами: каждая — фотон той же энергии. Один поперечный поляроид пропускает $2/3$, два скрещённых — $1/3$: проходит продольная мода, которой поперечные проволоки не касаются. У нас скрещённые поляроиды тёмные.'),
          h('p', null, 'Чтобы погасить продольную моду, нужны проволоки вдоль луча (стопка пластин по ходу света). У нас такой поляроид ничего не делает. Два поперечных поляроида под углом $\\chi$: у них $(1 + \\cos ^{2}\\chi)/3$, у нас $\\tfrac12 \\cdot \\cos ^{2}\\chi$.')));
    } else {
      const ph = st.ph * DEG;
      kids.push(facts([['φ', fmt(st.ph, 0) + '°'], ['скорость света $v = \\operatorname{tg} \\varphi$', st.ph >= 89.5 ? '∞' : fmt(Math.tan(ph), 3)], ['поперечная: $|E|$', fmt(Math.cos(ph), 3)], ['поперечная: $|B|$', fmt(Math.sin(ph), 3)],
        ['поперечная: $|B|/|E|$', st.ph >= 89.5 ? '∞' : fmt(Math.tan(ph), 3) + ' $= v$', 'ortho'], ['продольная: $|E|$', '1'], ['продольная: $|B|$', '0']]),
        h('p', { class: 'explain' }, 'У поперечной моды отношение магнитного поля к электрическому равно скорости света: медленный красный свет почти чисто электрический, быстрый фиолетовый — почти чисто магнитный, а синий $(v = 1)$ — как наш свет, $|E| = |B|$. Продольная мода чисто электрическая при любой скорости.'),
        h('div', { class: 'explain' },
          h('p', null, 'Средняя энергия плоской волны у Игана $\\tfrac12 \\cdot A_{0}^{2}\\cdot \\omega^{2}$ одна для всех трёх мод: они отличаются только тем, как четырёхмерный вектор $A_{0}$ ложится на пространство и время наблюдателя.'),
          h('p', null, 'Плотность энергии поля у них — $\\tfrac12 (|E|^{2} - |B|^{2} + \\omega^{2}_{m}(|A|^{2} - \\varphi^{2}))$: магнитное поле входит с минусом, и мгновенная плотность бывает отрицательной.')));
    }
    kids.push(h('p', { class: 'model' }, 'Моды и поля — по Игану, «Riemannian Electromagnetism» и «[Extra]». Поляроид — идеальная сетка, гасящая составляющую E вдоль проволок (модель).'));
    L.right.replaceChildren(...kids);
  }

  return {
    id: 'polar', title: 'Поляризация', hint: 'Три моды света, поляроиды', el: L.el,
    activate() { sync(); draw(); passport(); },
    deactivate() { cancelAnimationFrame(raf); },
    redraw() { if (!L.el.hidden) { draw(); passport(); } },
    getState: () => ({ ...st }),
    setState(s) { st = merge(DEF, s); if (!['modes', 'filters', 'fields'].includes(st.sub)) st.sub = 'modes'; if (!['y', 'z', 'L'].includes(st.mode)) st.mode = 'L'; if (!['u', 'y', 'z', 'L'].includes(st.inp)) st.inp = 'u'; st.n = Math.max(1, Math.min(3, Math.round(st.n))); pushControls(); },
    exportCanvas: () => canvas,
    exportSvg: () => { const s = new SvgContext(canvas.width, canvas.height); svgOver = s; try { draw(); } finally { svgOver = null; } draw(); return s.toString(); },
  };
}

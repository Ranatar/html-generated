// «Линии»: диаграмма мировых линий, переход в отсчёт тела, сложение скоростей, стержни, одновременность.
import { fx, tn } from '../tex.js';
import { h, seg, facts, fmt, deg, dial, check } from '../dom.js';
import { instrument, canvasIn, rafThrottle } from '../layout.js';
import { planeSvg } from '../../render/svgctx.js';
import { Plane, attachDrag, themeColors } from '../../render/plane.js';
import { C, S, toFrame, vFromAngle, angleFromV, motionKind } from '../../core/metric.js';
import { merge } from '../state.js';

const DEF = { sg: 1, n: 2, a1: 0.6, a2: -0.4, a3: 1.2, f: 0, rod: false, ev: true, pr: '' };
const NAMES = ['дом', 'А', 'Б', 'В'];

export function createLines(ctx) {
  const L = instrument('lines');
  let st = { ...DEF };
  let frameA = 0; // текущий (анимируемый) угол отсчёта
  let anim = null;
  const plane = new Plane(canvasIn(L.stage), { scale: 48, oy: 0.55 });
  const redraw = rafThrottle(draw);

  const ang = (i) => (i === 0 ? 0 : st['a' + i]);
  const targetFrame = () => ang(st.f);

  const world = seg([[1, 'ортогональный'], [-1, 'наш']], st.sg, (v) => { switchWorld(v); });
  const nSeg = seg([[1, 'одно тело'], [2, 'два'], [3, 'три']], st.n, (v) => { st.n = v; if (st.f > v) st.f = 0; changed(); });
  const frameBox = h('div', { class: 'row' });
  const rodChk = check('стержень длины 2, покоящийся в отсчёте А', st.rod, (v) => { st.rod = v; changed(); });
  const evChk = check('события P и Q', st.ev, (v) => { st.ev = v; changed(); });
  const presetBox = h('div', { class: 'presets' });
  const PRESETS = [
    ['add', 'Сложение до бесконечности', () => { st.n = 2; st.a1 = angleFromV(st.sg, st.sg > 0 ? 1 : 0.6); st.a2 = 2 * st.a1; st.f = 0; st.rod = false; }],
    ['rod', 'Стержень в движении длиннее', () => { st.n = 1; st.a1 = angleFromV(st.sg, 0.75); st.rod = true; st.f = 0; }],
    ['beyond', 'Тело за девяносто градусов', () => { st.n = 2; st.a1 = st.sg > 0 ? 2.1 : angleFromV(-1, 0.95); st.a2 = st.sg > 0 ? Math.PI / 2 : angleFromV(-1, 0.6); st.f = 0; st.rod = false; }],
    ['simult', 'Спорная одновременность', () => { st.n = 2; st.a1 = angleFromV(st.sg, 0.5); st.a2 = -angleFromV(st.sg, 0.5); st.ev = true; st.f = 0; st.rod = false; }],
  ];
  for (const [id, title, fn] of PRESETS) presetBox.append(h('button', { 'data-p': id, onclick: () => { fn(); st.pr = id; frameA = targetFrame(); syncUi(); changed(); } }, title));

  L.left.append(
    h('h2', null, 'Мировые линии'),
    h('p', { class: 'lede' }, 'Каждое тело — прямая на плоскости (t, x). Тяните ручки на концах; засечки — годы собственных часов, пунктир — линия одновременности тела.'),
    world, h('div', { class: 'ctl' }, nSeg),
    h('h3', null, 'Смотреть из отсчёта'), frameBox,
    rodChk, evChk,
    h('h3', null, 'Опыты'), presetBox,
  );
  L.note.textContent = 'Переход в отсчёт тела у них — поворот всей картинки, у нас — буст: гиперболы остаются на месте, прямые скользят по ним.';

  function syncUi() {
    world.set(st.sg); nSeg.set(st.n); rodChk.set(st.rod); evChk.set(st.ev);
    frameBox.replaceChildren(...[0, 1, 2, 3].slice(0, st.n + 1).map((i) =>
      h('button', { class: 'btn small' + (st.f === i ? ' primary' : ''), onclick: () => goFrame(i) }, NAMES[i])));
    for (const b of presetBox.children) b.classList.toggle('on', b.dataset.p === st.pr);
  }
  function switchWorld(v) {
    // переносим скорости, а не углы; бесконечные и обращённые у нас невозможны
    for (const i of [1, 2, 3]) {
      let vel = vFromAngle(st.sg, st['a' + i]);
      if (v < 0) { if (!(Math.abs(vel) < 1) || motionKind(st.sg, st['a' + i]) !== 'normal') vel = Math.sign(vel || 1) * 0.9; }
      st['a' + i] = angleFromV(v, vel);
    }
    st.sg = v; frameA = targetFrame(); st.pr = ''; syncUi(); changed();
  }
  function goFrame(i) {
    st.f = i; syncUi();
    const from = frameA, to = targetFrame(), t0 = performance.now();
    cancelAnimationFrame(anim);
    const tick = (now) => {
      const u = Math.min(1, (now - t0) / 700), e = u * u * (3 - 2 * u);
      frameA = from + (to - from) * e; draw();
      if (u < 1) anim = requestAnimationFrame(tick); else { passport(); ctx.onState(); }
    };
    anim = requestAnimationFrame(tick);
  }
  function changed() { syncUi(); redraw(); passport(); ctx.onState(); }

  const tipT = 4;
  const rel = (i) => ang(i) - frameA;
  attachDrag(plane, {
    hit: (px, py) => {
      for (let i = 1; i <= st.n; i++) { const r = rel(i); if (Math.hypot(plane.sx(S(st.sg, r) * tipT) - px, plane.sy(C(st.sg, r) * tipT) - py) < 14) return i; }
      return null;
    },
    drag: (i, w) => {
      let r;
      if (st.sg > 0) r = Math.atan2(w.x, w.t);
      else { if (w.t < 0.1) return; r = angleFromV(-1, Math.max(-0.97, Math.min(0.97, w.x / w.t))); }
      st['a' + i] = r + frameA; st.pr = '';
      if (st.f === i) frameA = st['a' + i];
      syncUi(); redraw(); passport(); ctx.onState();
    },
    wheel: (k) => { plane.scale = Math.max(15, Math.min(160, plane.scale * k)); redraw(); },
  });

  const EV = [{ id: 'P', t: 1.5, x: -2.5 }, { id: 'Q', t: 1.5, x: 2.5 }];

  function draw() {
    const T = themeColors(), sg = st.sg, col = sg > 0 ? T.ortho : T.ours;
    plane.fit(); plane.clear(T.bg); plane.grid(T.grid, 1); plane.axes(T.axis, T.dim, "t′", "x′");
    // калибровочные кривые (они неподвижны при смене отсчёта)
    for (let R = 1; R <= 8; R++) {
      const pts = [];
      if (sg > 0) for (let k = 0; k <= 200; k++) { const u = k / 200 * 2 * Math.PI; pts.push({ t: R * Math.cos(u), x: R * Math.sin(u) }); }
      else for (let k = -100; k <= 100; k++) { const u = k / 25; pts.push({ t: R * Math.cosh(u), x: R * Math.sinh(u) }); }
      plane.poly(pts, T.grid === T.line ? T.dim : col, 0.6, [2, 6]);
    }
    if (sg < 0) { plane.infLine(0, 0, 1, 1, T.dim, 0.8, [2, 5]); plane.infLine(0, 0, 1, -1, T.dim, 0.8, [2, 5]); }
    // тела, включая дом
    const palette = [T.dim, col, T.accent, T.ok];
    for (let i = 0; i <= st.n; i++) {
      const r = rel(i), c = C(sg, r), s = S(sg, r);
      const ccol = palette[i];
      plane.infLine(0, 0, c, s, ccol, i === 0 ? 1.4 : 2.2);
      for (let k = -10; k <= 10; k++) if (k) plane.tick(c * k, s * k, c, s, ccol, 5);
      if (i === st.f) plane.infLine(0, 0, -sg * s, c, ccol, 1, [6, 5]);
      if (i > 0) { plane.dot(c * tipT, s * tipT, ccol, 7, true); plane.text(NAMES[i], c * tipT, s * tipT, ccol, 10, -4, 'bold 14px Spectral, serif'); }
      else plane.text('дом', c * 6.5, s * 6.5, ccol, 6, 0);
    }
    if (st.rod && st.n >= 1) {
      const r = rel(1), c = C(sg, r), s = S(sg, r);
      // второй конец стержня: x′ = 2 в отсчёте А → в текущем отсчёте
      const [t2, x2] = toFrame(sg, -r, 0, 2);
      plane.infLine(t2, x2, c, s, T.accent, 1.6, [8, 3]);
      // сечение нашей одновременностью t = 0
      const xr = 2 / c;
      plane.line(0, 0, 0, xr, T.warn, 4);
      plane.text('длина сейчас ' + fmt(Math.abs(xr), 3), 0, xr / 2, T.warn, -40, 22);
    }
    if (st.ev) for (const e of EV) {
      const [t, x] = toFrame(sg, frameA, e.t, e.x);
      plane.dot(t, x, T.ink, 4); plane.text(e.id, t, x, T.ink, 6, -6, 'bold 13px Spectral, serif');
    }
  }

  function passport() {
    const sg = st.sg, rows = [];
    for (let i = 1; i <= st.n; i++) {
      const a = ang(i) - ang(st.f), kind = motionKind(sg, a), v = vFromAngle(sg, a);
      rows.push(['скорость ' + NAMES[i] + ' от ' + (st.f ? NAMES[st.f] : 'дома'),
        h('span', null, i === st.f ? 'покоится' : fmt(v, 3), ' ', dial(sg > 0 ? a : Math.atan(Math.tanh(a)), kind)), sg > 0 ? 'ortho' : 'ours']);
    }
    if (st.f !== 0) { const a = -ang(st.f); rows.push(['скорость дома', fmt(vFromAngle(sg, a), 3)]); }
    const kids = [h('h2', null, 'Паспорт'), facts(rows)];
    if (st.n >= 2) {
      const v1 = vFromAngle(sg, ang(1)), v2r = vFromAngle(sg, ang(2) - ang(1)), v2 = vFromAngle(sg, ang(2));
      kids.push(h('h3', null, 'Сложение скоростей'),
        fx(String.raw`v_{\text{Б от дома}} = \frac{v_1 + v_2}{1 ${sg > 0 ? '-' : '+'} v_1v_2}`, String.raw`= \frac{${tn(v1)} + ${tn(v2r)}}{1 ${sg > 0 ? '-' : '+'} ${tn(Math.abs(v1 * v2r))}} = ${tn(v2)}`),
        h('p', { class: 'explain' }, sg > 0 ? 'Углы просто складываются. Если произведение скоростей равно 1 (два раза по $45^\\circ$), сумма бесконечна; больше 1 — тело уже обращено.' : 'Складываются быстроты; сумма никогда не достигает 1 — предела скорости.'));
    }
    if (st.ev) {
      const tt = EV.map((e) => toFrame(sg, frameA, e.t, e.x)[0]);
      kids.push(h('h3', null, 'События P и Q'), facts([['время P', fmt(tt[0], 3)], ['время Q', fmt(tt[1], 3)],
        ['одновременны?', Math.abs(tt[0] - tt[1]) < 1e-6 ? 'да' : 'нет: ' + (tt[0] < tt[1] ? 'P раньше' : 'Q раньше')]]));
    }
    if (st.rod && st.n >= 1) {
      const a = ang(1) - frameA;
      kids.push(h('h3', null, 'Стержень'), facts([['собственная длина', '2'], ['в этом отсчёте', fmt(2 / Math.abs(C(sg, a)), 3)]]),
        h('p', { class: 'explain' }, sg > 0 ? 'Сечение наклонённой полосы горизонталью длиннее её ширины: $L\' = L/\\cos \\theta = L\\cdot \\sqrt{1 + v^{2}}$. В движении предметы удлиняются.' : 'У нас сечение полосы короче: $L\' = L\\cdot \\sqrt{1 - v^{2}}$ — лоренцево сокращение.'));
    }
    kids.push(h('div', { class: 'explain' }, h('p', null, sg > 0
      ? 'Ортогональный мир: отсчёт — поворот. Угол тела можно довести до 90° (бесконечная скорость) и дальше — тогда его линия идёт вниз, в наше прошлое, а засечки его часов отсчитываются против нашего времени.'
      : 'Наш мир: отсчёт — буст. Линии тел зажаты между диагоналями света.')));
    L.right.replaceChildren(...kids);
  }

  return {
    id: 'lines', title: 'Линии', hint: 'Мировые линии и отсчёты', el: L.el,
    activate() { frameA = targetFrame(); syncUi(); draw(); passport(); },
    redraw() { if (!L.el.hidden) { draw(); passport(); } },
    getState: () => ({ ...st }),
    setState(s) { st = merge(DEF, s); st.sg = st.sg < 0 ? -1 : 1; st.n = Math.max(1, Math.min(3, Math.round(st.n))); st.f = Math.max(0, Math.min(st.n, Math.round(st.f))); },
    exportCanvas: () => plane.c,
    exportSvg: () => planeSvg(plane, draw),
  };
}

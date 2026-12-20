// «Частицы»: античастица как частица, повёрнутая за 90°; одна вершина — разные рассказы; спин и SO(4).
import { h, seg, slider, facts, fmt } from '../dom.js';
import { instrument, canvasIn, rafThrottle } from '../layout.js';
import { themeColors } from '../../render/plane.js';
import { SvgContext } from '../../render/svgctx.js';
import { fitCanvas, arrow, label } from '../chart.js';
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

  const subSeg = seg([['vertex', 'одна вершина — разные рассказы'], ['spin', 'спин и SO(4)']], st.sub, (v) => { stop(); st.sub = v; sync(); changed(); });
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
    sl.m.hidden = sl.or.hidden = sl.a.hidden = !v; sl.al.hidden = sl.be.hidden = v;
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
    if (st.sub === 'vertex') drawVertex(g, T, W, H); else drawSpin(g, T, W, H);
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

  function passport() {
    const kids = [h('h2', null, 'Паспорт')];
    if (st.sub === 'vertex') {
      const vx = Pt.vertex(st.m, 1, st.or * D2R);
      if (!vx) kids.push(h('p', null, 'При M > 2m треугольник «m, m, M» не замыкается: такой вершины нет ни для какого наблюдателя.'));
      else {
        const sy = Pt.story(vx, st.a * D2R);
        // какие рассказы встречаются при всех осях
        const seen = new Set(); for (let d = 0; d < 360; d += 1) seen.add(Pt.story(vx, d * D2R).name);
        kids.push(facts([['рассказ этого наблюдателя', sy.name, 'ortho'], ['до', sy.before.join(' + ')], ['после', sy.after.join(' + ')],
          ['угол раствора p_in, p_out', fmt(vx.opening / D2R, 1) + '°'], ['рассказов при всех осях', String(seen.size)]]),
        h('div', { class: 'formula' }, 'k + p_in = p_out,  |p| = m,  |k| = M\nтреугольник m, m, M:  M ≤ 2m\nE = |k_t| > 0; знак k_t — частица / античастица'),
        h('div', { class: 'explain' },
          h('p', null, 'Вершина одна, четырёхвекторы одни. Но наблюдатель с другой осью времени делит их на «до» и «после» иначе: у него та же вершина — испускание, поглощение, рождение пары или аннигиляция. Поверните ось на полный круг: рассказов будет ' + seen.size + '.'),
          h('p', null, 'У Игана энергия кванта всегда |k_t| > 0, а знак k_t решает, частица это или античастица с противоположным зарядом; он подчёркивает, что в римановом мире это деление зависит от оси времени наблюдателя. Античастица — частица, мировая линия которой повёрнута за 90°.'),
          h('p', null, 'У нас иначе. Буст не меняет знака временной составляющей, поэтому рассказ один для всех. Свободная частица не может ни испустить, ни поглотить массивный фотон, а рождение пары одним фотоном требует M ≥ 2m — ровно обратное здешнему условию M ≤ 2m.')));
      }
    } else {
      const q = Pt.isoclinic(st.al * D2R, st.be * D2R);
      const mod = (x) => ((x % 360) + 360) % 360;
      const vecBack = mod(st.al) === 0 && mod(st.be) === 0;
      const signL = Math.cos(q.thL), signR = Math.cos(q.thR);
      kids.push(facts([['α (t, x)', fmt(st.al, 0) + '°'], ['β (y, z)', fmt(st.be, 0) + '°'], ['θ_L', fmt(q.thL / D2R, 1) + '°', 'ortho'], ['θ_R', fmt(q.thR / D2R, 1) + '°'],
        ['векторы вернулись на место', vecBack ? 'да' : 'нет'], vecBack ? ['спиноры', Math.abs(signL + 1) < 1e-9 ? 'сменили знак: −1' : 'вернулись: +1', Math.abs(signL + 1) < 1e-9 ? 'warn' : 'ok'] : null]),
      h('div', { class: 'formula' }, 'SO(4) = (SU(2) × SU(2))/Z₂\nx ↦ q_L·x·q̄_R,  q = e^{iθ}\nθ_L = (α + β)/2,  θ_R = (β − α)/2\niγ^μ∂_μψ − mψ = 0,  {γ^μ, γ^ν} = 2δ^{μν}'),
      h('div', { class: 'explain' },
        h('p', null, 'Группа поворотов четырёхмерия распадается на две независимые группы SU(2) — «левую» и «правую». Спинор Дирака у Игана — сумма левого (½, 0) и правого (0, ½); каждый чувствует только свою половину поворота.'),
        h('p', null, 'У нас буст и поворот устроены по-разному: буст некомпактен, его не довести до полного круга. У них «смена скорости» — такой же поворот, как в пространстве. Поверните мировую линию на 360°: частица разгоняется до бесконечности, обращается, возвращается — и её спинор меняет знак. Только 720° возвращают всё. На 180° частица становится обращённой, для нас — античастицей.'),
        h('p', null, 'Поворот в (t, x) поворачивает левый и правый спиноры в разные стороны, пространственный поворот в (y, z) — в одну. По этому знаку спинор отличает «смену скорости» от поворота, хотя для векторов они равноправны.')));
    }
    kids.push(h('p', { class: 'model' }, 'По заметкам Игана «Riemannian Quantum Mechanics [Extra]»: уравнение Дирака с евклидовыми γ-матрицами, кванты с E = |k_t|, деление на частицы и античастицы по знаку k_t. Вершина показана только по кинематике (законы сохранения), без амплитуд.'));
    L.right.replaceChildren(...kids);
  }

  return {
    id: 'particles', title: 'Частицы', hint: 'Античастицы, рождение пар, спин', el: L.el,
    activate() { sync(); draw(); passport(); },
    deactivate() { stop(); },
    redraw() { if (!L.el.hidden) { draw(); passport(); } },
    getState: () => ({ ...st }),
    setState(s) { st = merge(DEF, s); if (!['vertex', 'spin'].includes(st.sub)) st.sub = 'vertex'; pushControls(); },
    exportCanvas: () => canvas,
    exportSvg: () => { const s = new SvgContext(canvas.width, canvas.height); svgOver = s; try { draw(); } finally { svgOver = null; } draw(); return s.toString(); },
  };
}

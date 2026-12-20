// «Путь»: маршрут на плоскости (t, x), счётчики «дома» и «на борту», близнецы, ракета вечности.
import { h, seg, facts, fmt, deg, dial, slider } from '../dom.js';
import { instrument, canvasIn, rafThrottle } from '../layout.js';
import { planeSvg } from '../../render/svgctx.js';
import { Plane, themeColors } from '../../render/plane.js';
import { tracePath, presetJourneys } from '../../core/kinematics.js';
import { C, S, motionKind, vFromAngle, angleFromV, toFrame } from '../../core/metric.js';
import { merge } from '../state.js';

const DEF = { sg: 1, pr: 'five', legs: '', u: 1, fr: 'home' };

function encodeLegs(legs, sg) {
  return legs.map((l) => l.kind === 'coast' ? 'c' + r4(l.tau) : l.kind === 'turn' ? 't' + r4(l.acc) + ':' + r4(l.tau)
    : 's' + r4(sg > 0 ? l.angle * 180 / Math.PI : vFromAngle(-1, l.angle))).join('_');
}
const r4 = (x) => Math.round(x * 1e4) / 1e4;
function decodeLegs(s, sg) {
  const out = [];
  for (const p of String(s || '').split('_')) {
    if (!p) continue;
    const k = p[0], a = p.slice(1).split(':').map(Number);
    if (k === 'c' && isFinite(a[0])) out.push({ kind: 'coast', tau: Math.max(0, a[0]) });
    else if (k === 't' && isFinite(a[0]) && isFinite(a[1])) out.push({ kind: 'turn', acc: a[0], tau: Math.max(0, a[1]) });
    else if (k === 's' && isFinite(a[0])) out.push({ kind: 'set', angle: sg > 0 ? a[0] * Math.PI / 180 : angleFromV(-1, Math.max(-0.999, Math.min(0.999, a[0]))) });
  }
  return out;
}

export function createPath(ctx) {
  const L = instrument('path');
  let st = { ...DEF };
  let legs = presetJourneys(1).five.legs;
  let res = null;
  const plane = new Plane(canvasIn(L.stage), { scale: 32, oy: 0.9 });
  plane.ox = 0.35;
  const redraw = rafThrottle(draw);

  const world = seg([[1, 'ортогональный'], [-1, 'наш']], st.sg, (v) => { st.sg = v; loadPreset(st.pr || 'twins'); });
  const presetBox = h('div', { class: 'presets' });
  const legBox = h('div');
  const frSeg = seg([['home', 'дом'], ['ship', 'корабль в этой точке']], st.fr, (v) => goFrame(v));
  const uSl = slider({ label: 'Где корабль', min: 0, max: 1, step: 0.001, value: st.u, show: (v) => fmt(v * 100, 0) + ' % пути', onInput: (v) => { st.u = v; redraw(); passport(); ctx.onState(); } });
  L.left.append(
    h('h2', null, 'Путешествия'),
    h('p', { class: 'lede' }, 'Собственное время — длина мировой линии. В ортогональном мире длина ломаной всегда больше её тени на оси времени: путешественник стареет быстрее домоседа.'),
    world, h('h3', null, 'Маршруты'), presetBox,
    h('h3', null, 'Участки'), legBox,
    uSl,
    h('h3', null, 'Смотреть из отсчёта'), frSeg,
    h('p', { class: 'lede' }, 'Мгновенный отсчёт корабля: вся картина поворачивается (у нас — бустится) вокруг выбранной точки пути. Линия одновременности корабля становится горизонталью.'),
  );
  L.note.textContent = 'Засечки — годы: на корабле золотые, дома серые. Пунктир — линия одновременности корабля в выбранной точке пути.';

  function loadPreset(id) {
    const P = presetJourneys(st.sg);
    st.pr = P[id] ? id : 'twins';
    legs = P[st.pr].legs.map((l) => ({ ...l }));
    changed();
  }
  function changed() { res = tracePath(st.sg, legs, { tick: 1 }); st.legs = encodeLegs(legs, st.sg); syncUi(); redraw(); passport(); ctx.onState(); }

  function syncUi() {
    world.set(st.sg);
    const P = presetJourneys(st.sg);
    presetBox.replaceChildren(...Object.entries(P).map(([id, p]) => h('button', { class: st.pr === id ? 'on' : '', onclick: () => loadPreset(id) }, p.title)));
    const rows = legs.map((l, i) => {
      const num = (val, on, w = '64px') => { const inp = h('input', { type: 'number', step: '0.1', value: r4(val), style: { width: w } }); inp.addEventListener('change', () => { const v = parseFloat(inp.value); if (isFinite(v)) { on(v); st.pr = ''; changed(); } }); return inp; };
      const kindSel = h('select', null, ...[['coast', 'идти'], ['turn', 'поворот'], ['set', 'удар']].map(([k, t]) => h('option', { value: k, selected: l.kind === k }, t)));
      kindSel.addEventListener('change', () => { const k = kindSel.value; legs[i] = k === 'coast' ? { kind: k, tau: 1 } : k === 'turn' ? { kind: k, acc: 0.5, tau: 1 } : { kind: k, angle: 0 }; st.pr = ''; changed(); });
      let params;
      if (l.kind === 'coast') params = [h('span', null, 'τ '), num(l.tau, (v) => (l.tau = Math.max(0, v)))];
      else if (l.kind === 'turn') params = [h('span', null, 'g '), num(l.acc, (v) => (l.acc = v), '52px'), h('span', null, ' τ '), num(l.tau, (v) => (l.tau = Math.max(0, v)), '52px')];
      else params = st.sg > 0 ? [h('span', null, 'угол° '), num(l.angle * 180 / Math.PI, (v) => (l.angle = v * Math.PI / 180))]
        : [h('span', null, 'v '), num(vFromAngle(-1, l.angle), (v) => (l.angle = angleFromV(-1, Math.max(-0.999, Math.min(0.999, v)))))];
      return h('tr', null, h('td', null, kindSel), h('td', null, ...params), h('td', null, h('button', { class: 'x', title: 'убрать', onclick: () => { legs.splice(i, 1); st.pr = ''; changed(); } }, '×')));
    });
    legBox.replaceChildren(h('table', { class: 'legs' }, ...rows),
      h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: () => { legs.push({ kind: 'coast', tau: 1 }); st.pr = ''; changed(); } }, '+ участок')),
      h('div', { class: 'hint lede' }, '«Идти» — $\\tau$ лет по часам корабля без ускорения; «поворот» — ускорение g (радиан угла в год собственного времени) в течение $\\tau$; «удар» — мгновенно задать ' + (st.sg > 0 ? 'угол мировой линии к оси времени дома.' : 'скорость.')));
  }

  function at(u) {
    // точка пути по доле собственного времени
    const tau = u * res.end.tau, pts = res.pts;
    for (let i = 1; i < pts.length; i++) if (pts[i].tau >= tau - 1e-12 && pts[i].tau > pts[i - 1].tau) {
      const a = pts[i - 1], b = pts[i], k = (tau - a.tau) / (b.tau - a.tau);
      return { t: a.t + (b.t - a.t) * k, x: a.x + (b.x - a.x) * k, a: a.a + (b.a - a.a) * k, tau };
    }
    return pts[pts.length - 1];
  }

  // Отсчёт показа: дом или мгновенный отсчёт корабля в выбранной точке. fk — доля перехода (для анимации).
  let fk = 0, animRaf = 0;
  function frameXf() {
    const P = at(st.u), A = P.a * fk, T0 = P.t * fk, X0 = P.x * fk, sg = st.sg;
    const pt = (t, x) => { const [a, b] = toFrame(sg, A, t - T0, x - X0); return { t: a, x: b }; };
    const dir = (dt, dx) => toFrame(sg, A, dt, dx);
    return { pt, dir };
  }
  function goFrame(f) {
    st.fr = f; frSeg.set(f); ctx.onState();
    const from = fk, to = f === 'ship' ? 1 : 0, t0 = performance.now();
    cancelAnimationFrame(animRaf);
    const tick = (now) => { const u = Math.min(1, (now - t0) / 700), e = u * u * (3 - 2 * u); fk = from + (to - from) * e; draw(); if (u < 1) animRaf = requestAnimationFrame(tick); else passport(); };
    animRaf = requestAnimationFrame(tick);
  }

  function fitView(pts) {
    const b = { t0: 0, t1: 1, x0: -1, x1: 1 };
    for (const p of pts) { b.t0 = Math.min(b.t0, p.t); b.t1 = Math.max(b.t1, p.t); b.x0 = Math.min(b.x0, p.x); b.x1 = Math.max(b.x1, p.x); }
    plane.fit();
    const sc = Math.min((plane.W - 80) / (b.x1 - b.x0 + 2), (plane.H - 60) / (b.t1 - b.t0 + 2));
    plane.scale = Math.max(6, Math.min(80, sc));
    plane.ox = (40 + (1 - b.x0) * plane.scale) / plane.W;
    plane.oy = (plane.H - 30 - (1 - b.t0) * plane.scale) / plane.H;
  }

  function draw() {
    if (!res) res = tracePath(st.sg, legs, { tick: 1 });
    const T = themeColors(), sg = st.sg, col = sg > 0 ? T.ortho : T.ours;
    const F = frameXf();
    const pts = res.pts.map((q) => F.pt(q.t, q.x));
    const homeTop = Math.max(res.end.t, ...res.pts.map((q) => q.t)) + 1, homeBot = Math.min(0, ...res.pts.map((q) => q.t)) - 1;
    const homeLine = [F.pt(homeBot, 0), F.pt(homeTop, 0)];
    fitView(pts.concat(homeLine));
    plane.clear(T.bg); plane.grid(T.grid, 1);
    plane.axes(T.axis, T.dim, fk > 0.5 ? 't′ (корабль)' : 't (дом)', fk > 0.5 ? 'x′' : 'x');
    // линия дома и её годы
    const hd = F.dir(1, 0);
    plane.infLine(homeLine[0].t, homeLine[0].x, hd[0], hd[1], T.dim, 1.4);
    for (let k = Math.ceil(homeBot); k <= homeTop; k++) { const q = F.pt(k, 0); plane.tick(q.t, q.x, hd[0], hd[1], T.dim, 4); if (k && k % 5 === 0) plane.text(String(k), q.t, q.x, T.dim, -22, 4); }
    if (sg < 0) { const o = F.pt(0, 0), d1 = F.dir(1, 1), d2 = F.dir(1, -1); plane.infLine(o.t, o.x, d1[0], d1[1], T.dim, 0.7, [2, 5]); plane.infLine(o.t, o.x, d2[0], d2[1], T.dim, 0.7, [2, 5]); }
    plane.poly(pts, col, 2.4);
    for (const tk of res.ticks) { const p = at(tk.tau / res.end.tau), q = F.pt(tk.t, tk.x), d = F.dir(C(sg, p.a), S(sg, p.a)); plane.tick(q.t, q.x, d[0], d[1], col, 6); }
    const p = at(st.u);
    const c = C(sg, p.a), s = S(sg, p.a);
    const pq = F.pt(p.t, p.x), sd = F.dir(-sg * s, c);
    plane.infLine(pq.t, pq.x, sd[0], sd[1], col, 1, [6, 5]);
    // где линия одновременности корабля пересекает линию дома (x = 0 в домашних координатах)
    const lam = Math.abs(c) > 1e-9 ? -p.x / c : NaN;
    const tHome = p.t + lam * (-sg * s);
    if (isFinite(tHome)) { const q = F.pt(tHome, 0); plane.dot(q.t, q.x, T.dim, 4, true); }
    plane.dot(pq.t, pq.x, T.accent, 6);
    const e = F.pt(res.end.t, res.end.x); plane.dot(e.t, e.x, col, 4);
  }

  function passport() {
    if (!res) return;
    const sg = st.sg, p = at(st.u), kind = motionKind(sg, p.a), v = vFromAngle(sg, p.a);
    const back = Math.abs(res.end.x) < 1e-6;
    const c = C(sg, p.a), s = S(sg, p.a);
    const tHome = Math.abs(c) > 1e-9 ? p.t + (-p.x / c) * (-sg * s) : NaN;
    const kids = [h('h2', null, 'Паспорт'),
      facts([
        ['на борту прошло', fmt(p.tau, 2) + ' г.', sg > 0 ? 'ortho' : 'ours'],
        ['время дома (координатное)', fmt(p.t, 2) + ' г.'],
        ['дома «сейчас» по кораблю', fmt(tHome, 2) + ' г.'],
        ['расстояние от дома', fmt(p.x, 2) + ' св. г.'],
        ['скорость', h('span', null, fmt(Math.abs(v), 3), ' ', dial(sg > 0 ? p.a : Math.atan(Math.tanh(p.a)), kind))],
      ]),
      kind !== 'normal' ? h('p', null, h('span', { class: 'tag ' + (kind === 'infinite' ? 'inf' : 'rev') }, kind === 'infinite' ? 'бесконечная скорость: дома время стоит' : 'обращённое движение: корабль идёт в прошлое дома')) : null,
      h('h3', null, 'Итог маршрута'),
      facts([
        ['на борту', fmt(res.end.tau, 2) + ' г.', sg > 0 ? 'ortho' : 'ours'],
        ['дома', fmt(res.end.t, 2) + ' г.'],
        ['конец пути', back ? 'дома' : fmt(res.end.x, 2) + ' св. г. от дома'],
      ]),
      back && res.end.t > 0 ? h('p', { class: 'explain' }, sg > 0
        ? `Путешественник вернулся старше домоседа на ${fmt(res.end.tau - res.end.t, 2)} г. В евклидовой геометрии прямая — кратчайший путь, так что домосед, стоявший на месте, прожил меньше всех.`
        : `Путешественник вернулся моложе домоседа на ${fmt(res.end.t - res.end.tau, 2)} г.: у нас прямая мировая линия — самая долгая.`) : null,
      res.end.t < -1e-9 ? h('p', { class: 'explain' }, 'Конец маршрута — в прошлом дома. Что значит «вернуться» туда, откуда ты ещё не уходил? В ортогональном мире ответ даёт стрела времени: у обращённого тела энтропия растёт навстречу нашей.') : null,
      st.pr === 'five' && sg < 0 ? h('p', { class: 'model' }, 'У нас пять световых лет за четыре года пройти нельзя: скорость 1,25 выше предела. Маршрут сжат до почти световой скорости.') : null,
      st.pr === 'eternity' ? h('p', { class: 'explain' }, sg > 0
        ? 'На участке поперёк времени корабль летит с бесконечной скоростью относительно дома: на борту идут годы, а дома не проходит ничего. Так у Игана беглецы выигрывают поколения, чтобы успеть до катастрофы.'
        : 'У нас та же схема даёт обратное: чем быстрее летишь, тем меньше стареешь.') : null,
    ];
    L.right.replaceChildren(...kids);
  }

  return {
    id: 'path', title: 'Путь', hint: 'Близнецы и ракета вечности', el: L.el,
    activate() { if (!res) changed(); else { syncUi(); draw(); passport(); } },
    redraw() { if (!L.el.hidden) { draw(); passport(); } },
    getState: () => ({ sg: st.sg, pr: st.pr, legs: st.pr ? '' : st.legs, u: st.u, fr: st.fr }),
    setState(s) {
      st = merge(DEF, s); st.sg = st.sg < 0 ? -1 : 1;
      const P = presetJourneys(st.sg);
      if (st.legs) { legs = decodeLegs(st.legs, st.sg); st.pr = ''; }
      else legs = (P[st.pr] || P.twins).legs.map((l) => ({ ...l }));
      uSl.set(st.u); res = null;
      if (st.fr !== 'ship') st.fr = 'home'; frSeg.set(st.fr); fk = st.fr === 'ship' ? 1 : 0;
      res = tracePath(st.sg, legs, { tick: 1 });
    },
    exportCanvas: () => plane.c,
    exportSvg: () => planeSvg(plane, draw),
  };
}

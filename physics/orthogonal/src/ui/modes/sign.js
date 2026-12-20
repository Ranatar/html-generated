// «Знак»: слайдер σ — калибровочная кривая плавно перетекает из гиперболы через пару прямых в окружность.
import { fx, tn } from '../tex.js';
import { h, slider, facts, fmt, deg, dial } from '../dom.js';
import { instrument, canvasIn, rafThrottle } from '../layout.js';
import { planeSvg } from '../../render/svgctx.js';
import { Plane, attachDrag, themeColors } from '../../render/plane.js';
import { C, S, angleFromV, vFromAngle, motionKind } from '../../core/metric.js';
import { merge } from '../state.js';

const DEF = { sg: 1, a: 0.5 };

export function createSign(ctx) {
  const L = instrument('sign');
  let st = { ...DEF };
  const plane = new Plane(canvasIn(L.stage), { scale: 55, oy: 0.55 });
  const redraw = rafThrottle(draw);

  const sSigma = slider({ label: 'Знак метрики $\\sigma$', min: -1, max: 1, step: 0.01, value: st.sg,
    show: (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(Math.abs(v), 2), onInput: (v) => { st.sg = Math.abs(v) < 0.015 ? 0 : v; fixAngle(); changed(); },
    hint: 'ds² = dt² + σ·dx². Слева наш мир (σ = −1), справа ортогональный (σ = +1).' });
  L.left.append(
    h('h2', null, 'Один знак'),
    h('p', { class: 'lede' }, 'Весь этот мир получается из нашего переменой одного знака в формуле интервала. Тяните ползунок и следите за кривой «единица собственного времени»: у нас это гипербола, у них — окружность.'),
    sSigma,
    h('div', { class: 'row' },
      h('button', { class: 'btn small', onclick: () => { st.sg = -1; sSigma.set(-1); fixAngle(); changed(); } }, 'наш мир'),
      h('button', { class: 'btn small', onclick: () => { st.sg = 0; sSigma.set(0); changed(); } }, 'Галилей'),
      h('button', { class: 'btn small', onclick: () => { st.sg = 1; sSigma.set(1); changed(); } }, 'ортогональный')),
    h('p', { class: 'lede' }, 'Тело (золотая или серебряная линия) можно поворачивать за ручку. Засечки на нём — годы его собственных часов: они всегда лежат на калибровочных кривых.'),
  );
  L.note.textContent = 'Пунктир — линия одновременности тела. При σ < 0 тонкие диагонали — предел скорости (у нас это свет).';

  function fixAngle() {
    if (st.sg < 0) { const vmax = 1 / Math.sqrt(-st.sg); const v = vFromAngle(st.sg, st.a); if (!(Math.abs(v) < vmax * 0.98)) st.a = angleFromV(st.sg, Math.sign(v || 1) * vmax * 0.9); }
  }
  function changed() { redraw(); passport(); ctx.onState(); }

  attachDrag(plane, {
    hit: (px, py) => { const a = st.a; const tip = [C(st.sg, a) * 3, S(st.sg, a) * 3]; return Math.hypot(plane.sx(tip[1]) - px, plane.sy(tip[0]) - py) < 14 ? 'tip' : null; },
    drag: (_, w) => {
      if (st.sg > 0) st.a = Math.atan2(Math.sqrt(st.sg) * w.x, w.t) / Math.sqrt(st.sg);
      else if (st.sg < 0) { if (w.t > 0.05) st.a = angleFromV(st.sg, w.x / w.t); fixAngle(); }
      else if (w.t > 0.05) st.a = w.x / w.t;
      changed();
    },
    wheel: (k) => { plane.scale = Math.max(15, Math.min(200, plane.scale * k)); redraw(); },
  });

  function curve(sg, R) {
    const pts = [];
    if (sg > 0) { const r = Math.sqrt(sg); for (let i = 0; i <= 240; i++) { const u = (i / 240) * 2 * Math.PI; pts.push({ t: R * Math.cos(u), x: R * Math.sin(u) / r }); } return [pts]; }
    if (sg < 0) {
      const r = Math.sqrt(-sg), up = [], dn = [];
      for (let i = -120; i <= 120; i++) { const u = i / 30; up.push({ t: R * Math.cosh(u), x: R * Math.sinh(u) / r }); dn.push({ t: -R * Math.cosh(u), x: R * Math.sinh(u) / r }); }
      return [up, dn];
    }
    return [[{ t: R, x: -100 }, { t: R, x: 100 }], [{ t: -R, x: -100 }, { t: -R, x: 100 }]];
  }

  function draw() {
    const T = themeColors();
    plane.fit(); plane.clear(T.bg); plane.grid(T.grid, 1); plane.axes(T.axis, T.dim);
    const sg = st.sg;
    const col = sg > 0 ? T.ortho : sg < 0 ? T.ours : T.dim;
    for (let R = 1; R <= 6; R++) for (const c of curve(sg, R)) plane.poly(c, col, R === 1 ? 2 : 1, R === 1 ? null : [3, 4]);
    if (sg < 0) { const r = Math.sqrt(-sg); plane.infLine(0, 0, r, 1, T.dim, 0.8, [2, 5]); plane.infLine(0, 0, r, -1, T.dim, 0.8, [2, 5]); }
    const a = st.a, c = C(sg, a), s = S(sg, a);
    plane.infLine(0, 0, c, s, col, 2.2);
    const sd = [-sg * s, c];
    plane.infLine(0, 0, sd[0], sd[1], col, 1, [6, 5]);
    for (let k = -8; k <= 8; k++) if (k) { plane.dot(c * k, s * k, col, 3); plane.tick(c * k, s * k, c, s, col, 6); }
    plane.dot(c * 3, s * 3, T.accent, 7, true);
    plane.text('1 год тела', c, s, col);
  }

  function passport() {
    const sg = st.sg, a = st.a, kind = motionKind(sg, a), v = vFromAngle(sg, a);
    const world = sg > 0.99 ? 'ортогональный' : sg < -0.99 ? 'наш' : sg === 0 ? 'галилеев (вырожденный)' : 'промежуточный';
    const curveName = sg > 0 ? 'окружность (эллипс)' : sg < 0 ? 'гипербола' : 'пара прямых';
    L.right.replaceChildren(
      h('h2', null, 'Паспорт'),
      facts([
        ['мир', world, sg > 0 ? 'ortho' : sg < 0 ? 'ours' : ''],
        ['единица времени', curveName],
        ['скорость тела', h('span', null, fmt(Math.abs(v), 3), ' ', dial(sg > 0 ? a * Math.sqrt(sg) : Math.atan(v), kind))],
        ['угол / быстрота', sg > 0 ? deg(a * Math.sqrt(sg)) : fmt(a, 3)],
        ['часы тела: дома за его год', fmt(C(sg, a), 3) + ' г.'],
        ['стержень 1 в движении', fmt(1 / C(sg, a), 3)],
        ['предел скорости', sg < 0 ? fmt(1 / Math.sqrt(-sg), 3) : 'нет'],
      ]),
      kind !== 'normal' ? h('p', null, h('span', { class: 'tag ' + (kind === 'infinite' ? 'inf' : 'rev') }, kind === 'infinite' ? 'бесконечная скорость' : 'обращённое: идёт назад по нашему времени')) : null,
      fx(String.raw`ds^2 = dt^2 ${sg >= 0 ? '+' : '-'} ${tn(Math.abs(sg), 2)}\,dx^2`),
      h('div', { class: 'explain' },
        h('p', null, sg > 0 ? 'При $\\sigma > 0$ пространство-время евклидово: смена отсчёта — обычный поворот, скорость — тангенс угла. Повернуть мировую линию на $90^\\circ$ можно — это бесконечная скорость; дальше линия идёт назад по нашему времени.'
          : sg < 0 ? 'При σ < 0 смена отсчёта — гиперболический поворот, буст. Мировая линия не может наклониться за диагональ: есть предельная скорость, и все наблюдатели с ней согласны.'
            : 'При σ = 0 время абсолютно: единица собственного времени — горизонталь, любые скорости допустимы, но одновременность у всех одна. Это мир Галилея — граница между двумя геометриями.'),
        h('table', { class: 'compare' },
          h('tr', null, h('th', null, ''), h('th', null, 'наш $(\\sigma < 0)$'), h('th', null, 'Галилей $(\\sigma = 0)$'), h('th', null, 'ортогональный $(\\sigma > 0)$')),
          h('tr', null, h('th', null, 'отсчёт'), h('td', { class: 'ours' }, 'буст: гиперболический поворот'), h('td', null, 'сдвиг: $t\' = t, x\' = x - vt$'), h('td', { class: 'ortho' }, 'поворот')),
          h('tr', null, h('th', null, 'скорость'), h('td', { class: 'ours' }, 'th быстроты'), h('td', null, 'наклон линии'), h('td', { class: 'ortho' }, 'tg угла')),
          h('tr', null, h('th', null, 'предел'), h('td', { class: 'ours' }, '$1/\\sqrt{}|\\sigma|$, общий для всех'), h('td', null, 'нет; время абсолютно'), h('td', { class: 'ortho' }, 'нет; за $90^\\circ$ — обращение'))),
        h('p', null, 'Засечки собственного времени ложатся на калибровочные кривые. У нас засечки движущихся часов уходят выше по нашей оси времени, чем засечки домашних, — часы отстают. У них засечки ниже — движущиеся часы спешат.')),
    );
  }

  return {
    id: 'sign', title: 'Знак', hint: 'Один знак в формуле интервала', el: L.el,
    activate() { draw(); passport(); },
    redraw() { if (!L.el.hidden) { draw(); passport(); } },
    getState: () => ({ ...st }),
    setState(s) { st = merge(DEF, s); sSigma.set(st.sg); },
    exportCanvas: () => plane.c,
    exportSvg: () => planeSvg(plane, draw),
  };
}

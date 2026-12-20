// «Тяготение»: орбиты вокруг массы, гравитационная радуга, часы у массы. Ортогональный мир рядом с нашим.
import { fx, tn } from '../tex.js';
import { h, seg, slider, facts, fmt, check } from '../dom.js';
import { instrument, canvasIn, rafThrottle } from '../layout.js';
import { themeColors } from '../../render/plane.js';
import { SvgContext } from '../../render/svgctx.js';
import * as G from '../../core/gravity.js';
import { band, ray, nmOfPhi, DEG } from '../../core/light.js';
import { cssOfNm } from '../../core/color.js';
import { merge } from '../state.js';

const M = 1;
const DEF = { sub: 'orbit', r0: 10, v: 0.25, al: 90, cmp: true, b: 12, w: 10, cr: 3, cy: 10, view: 30, pr: 'ellipse' };

export function createGravity(ctx) {
  const L = instrument('gravity');
  let st = { ...DEF };
  const canvas = canvasIn(L.stage);
  let svgOver = null, cache = null;
  const redraw = rafThrottle(() => { compute(); draw(); passport(); });

  const subSeg = seg([['orbit', 'орбиты'], ['rays', 'гравитационная радуга'], ['clocks', 'часы у массы']], st.sub, (v) => { st.sub = v; sync(); redraw(); ctx.onState(); });
  const sl = {
    r0: slider({ label: 'Начальный радиус $r_{0}$ (в M)', min: 0.3, max: 40, step: 0.1, value: st.r0, show: (v) => fmt(v, 1), onInput: (v) => { st.r0 = v; st.pr = ''; redraw(); ctx.onState(); } }),
    v: slider({ label: 'Местная скорость v', min: 0, max: 3, step: 0.005, value: st.v, show: (v) => fmt(v, 3), onInput: (v) => { st.v = v; st.pr = ''; redraw(); ctx.onState(); },
      hint: 'Скорость, которую измеряет неподвижный наблюдатель на радиусе r₀. В нашем мире она обрезается до 0,999.' }),
    al: slider({ label: 'Направление от радиуса наружу', min: 0, max: 180, step: 1, value: st.al, show: (v) => fmt(v, 0) + '°', onInput: (v) => { st.al = v; st.pr = ''; redraw(); ctx.onState(); } }),
    b: slider({ label: 'Прицельный параметр b (в M)', min: 1, max: 40, step: 0.1, value: st.b, show: (v) => fmt(v, 1), onInput: (v) => { st.b = v; redraw(); ctx.onState(); } }),
    w: slider({ label: 'Ширина видимой полосы ±', min: 2, max: 30, step: 0.5, value: st.w, show: (v) => fmt(v, 1) + '°', onInput: (v) => { st.w = v; redraw(); ctx.onState(); } }),
    cr: slider({ label: 'Радиус часов r (в M)', min: 0.2, max: 30, step: 0.1, value: st.cr, show: (v) => fmt(v, 1), onInput: (v) => { st.cr = v; redraw(); ctx.onState(); } }),
    cy: slider({ label: 'Сколько прожить у массы (лет по своим часам)', min: 0.5, max: 50, step: 0.5, value: st.cy, show: (v) => fmt(v, 1), onInput: (v) => { st.cy = v; redraw(); ctx.onState(); } }),
    view: slider({ label: 'Поле зрения (радиус, в M)', min: 5, max: 120, step: 1, value: st.view, show: (v) => fmt(v, 0), onInput: (v) => { st.view = v; redraw(); ctx.onState(); } }),
  };
  const cmpChk = check('показать наш мир рядом (серебром)', st.cmp, (v) => { st.cmp = v; redraw(); ctx.onState(); });
  const presetBox = h('div', { class: 'presets' });
  const PRE = {
    circle: ['Круговая орбита', () => ({ r0: 10, v: G.circularSpeed(1, M, 10), al: 90, view: 16 })],
    ellipse: ['Связанная, не круговая', () => ({ r0: 10, v: 0.25, al: 90, view: 30 })],
    flyby: ['Быстрый близкий пролёт', () => ({ r0: 20, v: 1, al: 172, view: 30 })],
    escape: ['На скорости убегания', () => ({ r0: 6, v: G.escapeSpeed(M, 6), al: 60, view: 60 })],
    nohole: ['Нет чёрных дыр: старт у самой массы', () => ({ r0: 0.4, v: 2.4, al: 10, view: 20 })],
  };
  for (const [id, [t, fn]] of Object.entries(PRE)) presetBox.append(h('button', { 'data-p': id, onclick: () => { Object.assign(st, fn()); st.pr = id; sync(); redraw(); ctx.onState(); } }, t));
  L.left.append(
    h('h2', null, 'Тяготение'),
    h('p', { class: 'lede' }, 'Риманово решение Шварцшильда: $g = (1 + 2M/r)dt^{2} + dr^{2}/(1 + 2M/r) + r^{2}d\\Omega^{2}$. От нашего оно отличается знаком при $2M/r$ и тем, что предела скорости нет — а значит, нет и горизонта.'),
    subSeg, h('div', { class: 'presets-wrap' }, presetBox), ...Object.values(sl), cmpChk,
  );
  L.note.textContent = 'Плоскость орбиты, масса в центре. Расстояния — в единицах M (G = 1). У нашего мира пунктиром — горизонт r = 2M.';

  function sync() {
    subSeg.set(st.sub);
    const use = { orbit: ['r0', 'v', 'al', 'view'], rays: ['b', 'w', 'view'], clocks: ['cr', 'cy'] }[st.sub];
    for (const [k, el] of Object.entries(sl)) { el.hidden = !use.includes(k); el.set(st[k]); }
    L.note.textContent = st.sub === 'clocks' ? 'Неподвижные часы на расстоянии r от массы M (в единицах M, G = 1). Циферблаты идут в темпе своих часов: один оборот дальних — 4 секунды. У нашего мира пунктиром — горизонт r = 2M.'
      : 'Плоскость орбиты, масса в центре. Расстояния — в единицах M (G = 1). У нашего мира пунктиром — горизонт r = 2M.';
    presetBox.hidden = st.sub !== 'orbit'; cmpChk.hidden = st.sub !== 'orbit'; cmpChk.set(st.cmp);
    for (const b of presetBox.children) b.classList.toggle('on', b.dataset.p === st.pr);
  }

  function compute() {
    if (st.sub === 'orbit') {
      const ia = G.initial(1, M, st.r0, st.v, st.al * DEG);
      // связанные орбиты (E > 1) — несколько оборотов; свободные — до ухода за край
      const a = G.orbit(1, M, ia, ia.E > 1 ? { maxTau: 600, rMax: 400 } : { maxTau: 3000, rMax: 400, maxSteps: 120000 });
      const vo = Math.min(0.999, st.v);
      const ok = st.r0 > 2 * M;
      const o = st.cmp && ok ? G.orbit(-1, M, G.initial(-1, M, st.r0, vo, st.al * DEG), { maxTau: 3000, rMax: 400, maxSteps: 120000 }) : null;
      cache = { a, o };
    } else if (st.sub === 'rays') {
      const b = band(st.w * DEG), rays = [];
      const n = 9;
      for (let i = 0; i < n; i++) {
        const phi = b.red + (b.violet - b.red) * i / (n - 1);
        const v = ray(phi).v;
        rays.push({ v, nm: nmOfPhi(phi, b), res: G.flyby(1, M, v, st.b, Math.max(60, st.view * 1.5)) });
      }
      const slow = [0.3, 0.5].map((v) => ({ v, nm: null, res: G.flyby(1, M, v, st.b, Math.max(60, st.view * 1.5)) }));
      cache = { rays, slow };
    } else cache = null;
  }

  function fit() {
    const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    const g = svgOver || canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { g, W, H };
  }

  function draw() {
    const { g, W, H } = fit(), T = themeColors();
    g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
    if (st.sub === 'clocks') return drawClocks(g, W, H, T);
    const R = st.view, s = Math.min(W, H) / (2.1 * R), cx = W / 2, cy = H / 2;
    const X = (x) => cx + x * s, Y = (y) => cy - y * s;
    // сетка кругов
    g.strokeStyle = T.grid; g.lineWidth = 1;
    for (let k = 5; k <= R * 1.5; k += k < 20 ? 5 : 10) { g.beginPath(); g.arc(cx, cy, k * s, 0, 2 * Math.PI); g.stroke(); }
    g.fillStyle = T.ink; g.beginPath(); g.arc(cx, cy, Math.max(3, 0.25 * s), 0, 2 * Math.PI); g.fill();
    if (st.sub === 'orbit' && st.cmp) { g.strokeStyle = T.ours; g.setLineDash([4, 4]); g.beginPath(); g.arc(cx, cy, 2 * M * s, 0, 2 * Math.PI); g.stroke(); g.setLineDash([]); }
    const path = (pts, col, w = 2) => {
      g.strokeStyle = col; g.lineWidth = w; g.beginPath();
      pts.forEach((p, i) => { const x = X(p.r * Math.cos(p.phi)), y = Y(p.r * Math.sin(p.phi)); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      g.stroke();
    };
    if (st.sub === 'orbit' && cache) {
      if (cache.o) path(cache.o.pts, T.ours, 1.6);
      path(cache.a.pts, T.ortho, 2.2);
      const p0 = cache.a.pts[0];
      g.fillStyle = T.accent; g.beginPath(); g.arc(X(p0.r * Math.cos(p0.phi)), Y(p0.r * Math.sin(p0.phi)), 5, 0, 2 * Math.PI); g.fill();
      if (cache.o && cache.o.end === 'horizon') { const z = cache.o.pts[cache.o.pts.length - 1]; g.fillStyle = T.ours; g.font = '13px Spectral, serif'; g.fillText('под горизонт', X(z.r * Math.cos(z.phi)) + 6, Y(z.r * Math.sin(z.phi)) - 6); }
    } else if (st.sub === 'rays' && cache) {
      g.strokeStyle = T.axis; g.setLineDash([3, 5]); g.beginPath(); g.moveTo(X(-R * 1.2), Y(-st.b)); g.lineTo(X(R * 1.2), Y(-st.b)); g.stroke(); g.setLineDash([]);
      for (const r of cache.slow) path(r.res.pts, T.dim, 1.2);
      for (const r of cache.rays) path(r.res.pts, cssOfNm(r.nm), 2);
      g.fillStyle = T.dim; g.font = '13px Spectral, serif';
      g.fillText('пунктир — путь без тяготения; серые — медленные тела v = 0,3 и 0,5', 12, H - 12);
    }
  }

  // Часы у массы: верх — ход неподвижных часов √f(r) в обоих мирах с отметками на выбранном радиусе;
  // низ — три циферблата, идущие с этими скоростями (у массы у них, у массы у нас, вдали), и путешествие
  // «пожить у массы и вернуться»: сколько лет прошло дома.
  let clockRaf = 0, clockT0 = 0;
  function clockLoop(now) {
    cancelAnimationFrame(clockRaf);
    if (L.el.hidden || st.sub !== 'clocks') { clockRaf = 0; return; }
    if (!clockT0) clockT0 = now;
    draw(); clockRaf = requestAnimationFrame(clockLoop);
  }
  function dial(g, T, cx, cy, R, turns, col, title, sub) {
    g.strokeStyle = T.axis; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, R, 0, 2 * Math.PI); g.stroke();
    for (let k = 0; k < 12; k++) { const a = k / 12 * 2 * Math.PI; g.beginPath(); g.moveTo(cx + Math.sin(a) * R * 0.86, cy - Math.cos(a) * R * 0.86); g.lineTo(cx + Math.sin(a) * R, cy - Math.cos(a) * R); g.stroke(); }
    const a = turns * 2 * Math.PI;
    g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * R * 0.8, cy - Math.cos(a) * R * 0.8); g.stroke();
    g.fillStyle = col; g.beginPath(); g.arc(cx, cy, 3.5, 0, 2 * Math.PI); g.fill();
    g.font = '13px Spectral, serif'; g.textAlign = 'center'; g.fillText(title, cx, cy + R + 18);
    g.fillStyle = T.dim; g.fillText(sub, cx, cy + R + 34); g.textAlign = 'left';
  }
  function drawClocks(g, W, H, T) {
    const top = H * 0.58;
    const bx = 60, bw = W - 90, by = 30, bh = top - 60, rMax = 30, yMax = 2.2;
    const X = (r) => bx + r / rMax * bw, Y = (q) => by + bh - q / yMax * bh;
    g.strokeStyle = T.axis; g.lineWidth = 1; g.strokeRect(bx, by, bw, bh);
    g.fillStyle = T.dim; g.font = '13px Spectral, serif';
    g.fillText('r (в M)', bx + bw - 50, by + bh + 18); g.fillText('ход часов на радиусе r относительно часов вдали', bx, by - 10);
    for (let q = 0; q <= 2; q += 0.5) { g.fillText(fmt(q, 1), bx - 30, Y(q) + 4); g.strokeStyle = T.grid; g.beginPath(); g.moveTo(bx, Y(q)); g.lineTo(bx + bw, Y(q)); g.stroke(); }
    for (let r = 0; r <= rMax; r += 5) g.fillText(String(r), X(r) - 4, by + bh + 18);
    const curve = (sg, col) => { g.strokeStyle = col; g.lineWidth = 2.2; g.beginPath(); let pen = false; for (let i = 1; i <= 600; i++) { const r = i / 600 * rMax; const q = G.clockRate(sg, M, r); if (sg < 0 && r < 2) { pen = false; continue; } if (q > yMax) { pen = false; continue; } const x = X(r), y = Y(q); if (pen) g.lineTo(x, y); else { g.moveTo(x, y); pen = true; } } g.stroke(); };
    curve(1, T.ortho); curve(-1, T.ours);
    g.strokeStyle = T.ours; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X(2), by); g.lineTo(X(2), by + bh); g.stroke(); g.setLineDash([]);
    g.fillStyle = T.ours; g.fillText('горизонт (наш мир)', X(2) + 4, by + 16);
    g.strokeStyle = T.accent; g.beginPath(); g.moveTo(X(st.cr), by); g.lineTo(X(st.cr), by + bh); g.stroke();
    const qo = G.clockRate(1, M, st.cr), qu = st.cr > 2 ? G.clockRate(-1, M, st.cr) : 0;
    for (const [q, col] of [[qo, T.ortho], [qu, T.ours]]) if (q <= yMax && q > 0) { g.fillStyle = col; g.beginPath(); g.arc(X(st.cr), Y(q), 5, 0, 2 * Math.PI); g.fill(); g.fillText('×' + fmt(q, 3), X(st.cr) + 8, Y(q) - 6); }
    g.fillStyle = T.ortho; g.fillText('√(1 + 2M/r) — у них', X(14), Y(G.clockRate(1, M, 14)) - 8);
    g.fillStyle = T.ours; g.fillText('√(1 − 2M/r) — у нас', X(14), Y(G.clockRate(-1, M, 14)) + 18);
    // циферблаты: один оборот дальних часов — 4 с
    const tSec = clockT0 ? (performance.now() - clockT0) / 1000 : 0, far = tSec / 4;
    const R = Math.min(60, (H - top) * 0.3), cy = top + 30 + R;
    dial(g, T, W * 0.18, cy, R, far * qo, T.ortho, 'у массы, у них', 'идут ×' + fmt(qo, 3));
    dial(g, T, W * 0.42, cy, R, far * qu, T.ours, 'у массы, у нас', st.cr > 2 ? 'идут ×' + fmt(qu, 3) : 'под горизонтом');
    dial(g, T, W * 0.66, cy, R, far, T.ink, 'вдали', 'идут ×1');
    // путешествие
    const home = st.cy / qo, homeU = st.cr > 2 ? st.cy / qu : Infinity;
    const tx = W * 0.8, ty = top + 40;
    g.font = '14px Spectral, serif'; g.fillStyle = T.ink; g.fillText('Пожить ' + fmt(st.cy, 1) + ' г. у массы', tx, ty);
    g.fillStyle = T.ortho; g.fillText('у них дома пройдёт ' + fmt(home, 2) + ' г.', tx, ty + 22);
    g.fillStyle = T.ours; g.fillText('у нас дома — ' + (isFinite(homeU) ? fmt(homeU, 2) + ' г.' : '∞'), tx, ty + 44);
    g.fillStyle = T.dim; g.font = '12.5px Spectral, serif'; g.fillText('(без дороги туда и обратно)', tx, ty + 64);
    if (!svgOver && !clockRaf) clockRaf = requestAnimationFrame(clockLoop);
  }

  function passport() {
    const kids = [h('h2', null, 'Паспорт')];
    if (st.sub === 'orbit' && cache) {
      const a = cache.a, o = cache.o;
      const name = (r, sg) => r.end === 'escape' ? 'уходит на бесконечность' : r.end === 'horizon' ? 'падает под горизонт' : (sg > 0 ? (r.E > 1 ? 'связана (E > 1)' : 'свободна') : (r.E < 1 ? 'связана (E < 1)' : 'свободна'));
      kids.push(facts([
        ['E (энергия на массу)', fmt(a.E, 4), 'ortho'], ['L (момент на массу)', fmt(a.L, 3), 'ortho'],
        ['судьба', name(a, 1), 'ortho'], ['ближе всего к массе', fmt(a.minR, 3)],
        ['круговая скорость на $r_{0}$', fmt(G.circularSpeed(1, M, st.r0), 4)], ['скорость убегания на $r_{0}$', fmt(G.escapeSpeed(M, st.r0), 4)],
        ['часы на $r_{0}$ относительно дали', '×' + fmt(G.clockRate(1, M, st.r0), 4)],
        o ? ['у нас', name(o, -1), 'ours'] : (st.cmp ? ['у нас', 'r₀ ≤ 2M — внутри горизонта', 'ours'] : null),
      ]));
      kids.push(fx(String.raw`\dot r^2 = \Bigl(1 - \frac{L^2}{r^2}\Bigr)\Bigl(1 + \frac{2M}{r}\Bigr) - E^2`, String.raw`\ddot r = \frac{L^2(r + 3M)}{r^4} - \frac{M}{r^2}`, String.raw`\text{у нас: } \ddot r = \frac{L^2}{r^3} - \frac{3ML^2}{r^4} - \frac{M}{r^2}`));
      kids.push(h('div', { class: 'explain' },
        h('p', null, 'Связанная частица в ортогональном мире имеет большую энергию, чем свободная $(E > 1)$: энергия падает с ростом скорости, и чтобы уйти на бесконечность, нужно её отдать. У нас наоборот.'),
        h('p', null, 'Член $3ML^{2}/r^{4}$ у нас притягивает, и близкий пролёт кончается под горизонтом. У них тот же член отталкивает: быстрая частица, пролетая близко, отбрасывается прочь. Скорость убегания $\\sqrt{2M/r}$ конечна на любом радиусе, а предела скорости нет — из любой ямы можно вылететь, и горизонта не бывает. (Наивный ньютонов счёт с кинетической энергией, не превышающей m, обещал бы ловушку при $r < M$; точное уравнение её не даёт.)'),
        h('p', null, 'Круговые орбиты не бывают быстрее $1/\\sqrt{2}$: $v^{2} = M/(r + 2M)$. Гравитационных волн нет, поэтому орбиты не тают: вечные часы.')));
    } else if (st.sub === 'rays' && cache) {
      const rows = cache.rays.map((r) => [h('span', { style: { color: cssOfNm(r.nm) } }, '■ $v =$ ' + fmt(r.v, 2)), isFinite(r.res.deflection) ? fmt(r.res.deflection / DEG, 3) + '°' : 'не вылетел']);
      for (const r of cache.slow) rows.push(['тело v = ' + fmt(r.v, 1), fmt(r.res.deflection / DEG, 2) + '°']);
      kids.push(h('h3', null, 'Отклонение (+ к массе, − от массы)'), facts(rows));
      kids.push(h('div', { class: 'explain' },
        h('p', null, 'Свет здесь — массивные пакеты разных скоростей, и каждый цвет идёт своей геодезической. Медленный красный свет масса притягивает, быстрый фиолетовый — отталкивает: член, который у нас усиливает отклонение света вдвое, у них его гасит и переворачивает. Пучок белого света, прошедший мимо звезды, расходится радугой.'),
        h('p', null, 'В слабом поле приближённо $\\delta \\approx  2M(1 - v^{2})/(b\\cdot v^{2})$: ноль — у синего света $(v = 1)$, у нас для сравнения $\\delta = 2M(1 + v^{2})/(b\\cdot v^{2})$, у света $4M/b$.')));
    } else {
      const r = st.cr;
      kids.push(facts([['у них: часы на r', '×' + fmt(G.clockRate(1, M, r), 4), 'ortho'], ['у нас', r > 2 ? '×' + fmt(G.clockRate(-1, M, r), 4) : 'внутри горизонта', 'ours'],
        [fmt(st.cy, 1) + ' г. у массы — дома у них проходит', fmt(st.cy / G.clockRate(1, M, r), 3) + ' г.', 'ortho'],
        ['…у нас', r > 2 ? fmt(st.cy / G.clockRate(-1, M, r), 3) + ' г.' : 'вернуться нельзя', 'ours'],
        ['у них за год у массы дома проходит меньше на', fmt((1 - 1 / G.clockRate(1, M, r)) * 365.25, 1) + ' сут.', 'ortho']]));
      kids.push(h('div', { class: 'explain' },
        h('p', null, 'Неподвижные часы на радиусе r идут в $\\sqrt{1 + 2M/r}$ раз быстрее часов вдали. Кто пожил у массы и вернулся, прожил больше домоседа — как и в любом путешествии этого мира. У нас часы у массы отстают и на горизонте останавливаются.'),
        h('p', null, 'Свет, упавший к массе, становится быстрее и короче, а его период растёт: $\\tau(r) = \\tau\\infty \\cdot \\sqrt{1 + 2M/r}$.')));
    }
    kids.push(h('p', { class: 'model' }, 'Метрика и уравнения — из заметок Игана «Riemannian General Relativity»; интегрирование — RK4 по собственному времени.'));
    L.right.replaceChildren(...kids);
  }

  return {
    id: 'gravity', title: 'Тяготение', hint: 'Орбиты, радуга, часы у массы', el: L.el,
    activate() { sync(); compute(); draw(); passport(); if (st.sub === 'clocks') { clockT0 = 0; clockRaf = 0; clockRaf = requestAnimationFrame(clockLoop); } },
    deactivate() { cancelAnimationFrame(clockRaf); clockRaf = 0; },
    redraw() { if (!L.el.hidden) { draw(); passport(); } },
    getState: () => ({ ...st }),
    setState(s) { st = merge(DEF, s); if (!['orbit', 'rays', 'clocks'].includes(st.sub)) st.sub = 'orbit'; },
    exportCanvas: () => canvas,
    exportSvg: () => { const s = new SvgContext(canvas.width, canvas.height); svgOver = s; try { draw(); } finally { svgOver = null; } draw(); return s.toString(); },
  };
}

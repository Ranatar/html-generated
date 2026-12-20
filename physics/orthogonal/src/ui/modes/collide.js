// «Удары»: энергия-импульс как многоугольник. Испускание света, распады, связанная пара, рассеяние, яма.
import { h, seg, slider, facts, fmt, deg } from '../dom.js';
import { instrument, canvasIn, rafThrottle } from '../layout.js';
import { themeColors } from '../../render/plane.js';
import { decay, emission, decayWithPhoton, scatter, wellTrajectory } from '../../core/momentum.js';
import { band, isVisible, nmOfPhi, DEG, ray } from '../../core/light.js';
import { cssOfNm } from '../../core/color.js';
import { merge } from '../state.js';
import { SvgContext } from '../../render/svgctx.js';

const DEF = { sub: 'emit', M: 1.15, m: 1, m1: 0.6, m2: 0.7, mu: 0.8, pg: 40, ph: 50, chi: 60, sm: 0.6, wg: 0.1, wx: 0.3, wv: 0 };

export function createCollide(ctx) {
  const L = instrument('collide');
  let st = { ...DEF };
  const canvas = canvasIn(L.stage);
  const redraw = rafThrottle(() => { draw(); passport(); });
  let svgOver = null; // подмена контекста на время SVG-экспорта
  let sceneRaf = 0;

  const subSeg = seg([['emit', 'испускание'], ['decay', 'распад'], ['bound', 'пара и фотон'], ['scatter', 'рассеяние'], ['well', 'яма']], st.sub, (v) => { st.sub = v; const k = { emit: 0, decay: 0, bound: 1, scatter: 0, well: 0 }[v]; if (k !== undefined) Object.assign(st, PRE[v][k][1]); sync(); redraw(); ctx.onState(); });
  const mk = (key, label, min, max, stp, show) => slider({ label, min, max, step: stp, value: st[key], show: show || ((v) => fmt(v, 2)), onInput: (v) => { st[key] = v; redraw(); ctx.onState(); } });
  const sl = {
    M: mk('M', 'Масса до (M)', 0.2, 2.5, 0.01), m: mk('m', 'Масса излучателя после (m)', 0.2, 2.5, 0.01),
    m1: mk('m1', 'Масса продукта 1 (m₁)', 0.05, 2, 0.01), m2: mk('m2', 'Масса продукта 2 (m₂)', 0.05, 2, 0.01),
    mu: mk('mu', 'Масса фотона (μ)', 0.05, 2, 0.01), pg: mk('pg', 'Угол фотона φ_γ', 1, 89, 0.5, (v) => fmt(v, 1) + '°'),
    ph: mk('ph', 'Угол налетающего фотона φ', 1, 89, 0.5, (v) => fmt(v, 1) + '°'), chi: mk('chi', 'Отклонение фотона χ', 0, 180, 0.5, (v) => fmt(v, 1) + '°'),
    sm: mk('sm', 'Масса частицы вещества (m)', 0.1, 3, 0.01),
    wg: mk('wg', 'Яма: сила излучения γ', 0.005, 0.4, 0.005, (v) => fmt(v, 3)),
    wx: mk('wx', 'Яма: начальное отклонение x₀ (в ширинах ямы)', 0, 2.5, 0.01),
    wv: mk('wv', 'Яма: начальная скорость v₀', 0, 1.2, 0.01),
  };
  const USE = { emit: ['M', 'm', 'mu'], decay: ['M', 'm1', 'm2'], bound: ['M', 'm1', 'm2', 'mu', 'pg'], scatter: ['mu', 'sm', 'ph', 'chi'], well: ['wg', 'wx', 'wv'] };
  const presetBox = h('div', { class: 'presets' });
  L.left.append(
    h('h2', null, 'Удары и распады'),
    h('p', { class: 'lede' }, 'Вектор энергии-импульса тела — стрелка длины m вдоль его мировой линии: $E = m \\cos \\theta, p = m \\sin \\theta$. Законы сохранения — замыкание многоугольника стрелок. В евклидовой геометрии это обычные треугольники.'),
    subSeg, ...Object.values(sl), h('h3', null, 'Готовые случаи'), presetBox,
  );
  const PRE = {
    emit: [['Излучение разгоняет', { M: 1, m: 1, mu: 0.8 }], ['Возбуждённая частица', { M: 1.2, m: 1, mu: 0.6 }]],
    decay: [['Возможен у них, невозможен у нас', { M: 1, m1: 0.6, m2: 0.7 }], ['Возможен у нас, невозможен у них', { M: 1, m1: 0.3, m2: 0.4 }], ['На грани', { M: 1, m1: 0.5, m2: 0.5 }]],
    bound: [['Слишком лёгкий фотон не помогает', { M: 1.15, m1: 0.5, m2: 0.5, mu: 0.1, pg: 40 }], ['Свет освобождает', { M: 1.15, m1: 0.5, m2: 0.5, mu: 0.6, pg: 40 }]],
    scatter: [['Фотон тяжелее частицы', { mu: 1, sm: 0.6, ph: 50 }], ['Фотон легче частицы', { mu: 0.5, sm: 2, ph: 50 }]],
    well: [['Слабое излучение: раскачка долгая', { wg: 0.03, wx: 0.3, wv: 0 }], ['Сильное излучение: вылет за пару качаний', { wg: 0.25, wx: 0.3, wv: 0 }],
      ['Почти покой на дне', { wg: 0.1, wx: 0.02, wv: 0 }], ['Покой точно на дне: ничего', { wg: 0.1, wx: 0, wv: 0 }], ['Толчок со дна', { wg: 0.1, wx: 0, wv: 0.6 }]],
  };
  function sync() {
    subSeg.set(st.sub);
    for (const [k, el] of Object.entries(sl)) { el.hidden = !USE[st.sub].includes(k); el.set(st[k]); }
    presetBox.replaceChildren(...PRE[st.sub].map(([t, p]) => h('button', { onclick: () => { Object.assign(st, p); sync(); redraw(); ctx.onState(); } }, t)));
  }

  function fit() {
    const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    const g = svgOver || canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { g, W, H };
  }
  function arrow(g, x0, y0, x1, y1, col, w = 2.5, label = '') {
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = w;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    const a = Math.atan2(y1 - y0, x1 - x0), L2 = 10;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - L2 * Math.cos(a - 0.35), y1 - L2 * Math.sin(a - 0.35)); g.lineTo(x1 - L2 * Math.cos(a + 0.35), y1 - L2 * Math.sin(a + 0.35)); g.closePath(); g.fill();
    if (label) { g.font = '14px Spectral, serif'; g.fillText(label, (x0 + x1) / 2 + 8, (y0 + y1) / 2); }
  }
  // Многоугольник в плоскости (p, E): начало снизу, суммарный вектор вертикален.
  function polygon(g, box, vecs, total, T, world, title) {
    const { x, y, w, h: hh } = box;
    let maxE = total[1], minP = 0, maxP = 0, cur = [0, 0];
    for (const v of vecs) { cur = [cur[0] + v.P[0], cur[1] + v.P[1]]; minP = Math.min(minP, cur[0]); maxP = Math.max(maxP, cur[0]); maxE = Math.max(maxE, cur[1]); }
    const s = Math.min((hh - 60) / (maxE * 1.15 || 1), (w - 40) / ((maxP - minP) * 1.4 + 0.6));
    const ox = x + w / 2 - (minP + maxP) / 2 * s, oy = y + hh - 30;
    const X = (p) => ox + p * s, Y = (e) => oy - e * s;
    g.fillStyle = T.dim; g.font = '13px Spectral SC, Spectral, serif'; g.fillText(title, x + 8, y + 18);
    g.strokeStyle = T.axis; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 10, oy); g.lineTo(x + w - 10, oy); g.moveTo(ox, oy + 10); g.lineTo(ox, y + 26); g.stroke();
    g.fillStyle = T.dim; g.font = 'italic 13px Spectral, serif'; g.fillText('p', x + w - 20, oy - 4); g.fillText('E', ox + 4, y + 34);
    const col = world > 0 ? T.ortho : T.ours;
    arrow(g, X(0), Y(0), X(total[0]), Y(total[1]), T.dim, 1.6, 'M');
    // «массовые оболочки»: у них — окружности, у нас — гиперболы
    cur = [0, 0];
    for (const v of vecs) {
      const a = [cur[0], cur[1]], b = [cur[0] + v.P[0], cur[1] + v.P[1]];
      g.setLineDash([2, 4]); g.strokeStyle = v.col || col; g.lineWidth = 0.8; g.beginPath();
      if (world > 0) g.arc(X(a[0]), Y(a[1]), v.m * s, -Math.PI, 0);
      else for (let k = -40; k <= 40; k++) { const u = k / 20, px = X(a[0] + v.m * Math.sinh(u)), py = Y(a[1] + v.m * Math.cosh(u)); if (k === -40) g.moveTo(px, py); else g.lineTo(px, py); }
      g.stroke(); g.setLineDash([]);
      arrow(g, X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), v.col || col, 3, v.label);
      cur = b;
    }
  }

  const STRIP = 110;
  function draw() {
    const { g, W, H: Hfull } = fit(), T = themeColors();
    const H = st.sub === 'well' ? Hfull : Hfull - STRIP;
    g.fillStyle = T.bg; g.fillRect(0, 0, W, Hfull);
    const b = band(10 * DEG);
    const photonCol = (phi) => (isVisible(phi, b) ? cssOfNm(nmOfPhi(phi, b)) : T.ink);
    if (st.sub === 'emit') {
      const e = emission(1, st.M, st.m, st.mu);
      if (e.possible) polygon(g, { x: 0, y: 0, w: W * 0.55, h: H }, [{ P: e.P1, m: st.m, label: 'излучатель' }, { P: e.P2, m: st.mu, label: 'фотон', col: photonCol(e.phiGamma) }], [0, st.M], T, 1, 'Ортогональный мир');
      else msg(g, 0, 0, W * 0.55, H, T, 'Испускание невозможно: ' + reasonText(e.reason, 1));
      const o = emission(-1, st.M, st.m, st.mu);
      if (o.possible) polygon(g, { x: W * 0.55, y: 0, w: W * 0.45, h: H }, [{ P: o.P1, m: st.m, label: 'излучатель' }, { P: o.P2, m: st.mu, label: 'частица $\\mu$' }], [0, st.M], T, -1, 'Наш мир (для сравнения)');
      else msg(g, W * 0.55, 0, W * 0.45, H, T, 'У нас невозможно: ' + reasonText(o.reason, -1));
    } else if (st.sub === 'decay') {
      for (const [k, wd] of [[0, 1], [1, -1]]) {
        const d = decay(wd, st.M, st.m1, st.m2), box = { x: k * W / 2, y: 0, w: W / 2, h: H };
        if (d.possible) polygon(g, box, [{ P: d.P1, m: st.m1, label: 'm₁' }, { P: d.P2, m: st.m2, label: 'm₂' }], [0, st.M], T, wd, wd > 0 ? 'Ортогональный мир' : 'Наш мир');
        else msg(g, box.x, 0, box.w, H, T, (wd > 0 ? 'Ортогональный: ' : 'Наш: ') + reasonText(d.reason, wd));
      }
      g.strokeStyle = T.line; g.beginPath(); g.moveTo(W / 2, 10); g.lineTo(W / 2, H - 10); g.stroke();
    } else if (st.sub === 'bound') {
      const two = decay(1, st.M, st.m1, st.m2);
      const t = decayWithPhoton(st.M, st.m1, st.m2, st.mu, st.pg * DEG);
      const box1 = { x: 0, y: 0, w: W / 2, h: H }, box2 = { x: W / 2, y: 0, w: W / 2, h: H };
      if (two.possible) polygon(g, box1, [{ P: two.P1, m: st.m1, label: 'm₁' }, { P: two.P2, m: st.m2, label: 'm₂' }], [0, st.M], T, 1, 'Распад на две части');
      else msg(g, 0, 0, W / 2, H, T, 'На две части не распадается: ' + reasonText(two.reason, 1));
      if (t.possible) polygon(g, box2, [{ P: t.Pg, m: st.mu, label: 'фотон', col: photonCol(st.pg * DEG) }, { P: t.P1, m: st.m1, label: 'm₁' }, { P: t.P2, m: st.m2, label: 'm₂' }], [0, st.M], T, 1, 'С испусканием фотона');
      else msg(g, W / 2, 0, W / 2, H, T, 'С фотоном такого цвета невозможно: ' + reasonText(t.reason, 1));
      g.strokeStyle = T.line; g.beginPath(); g.moveTo(W / 2, 10); g.lineTo(W / 2, H - 10); g.stroke();
    } else if (st.sub === 'scatter') drawScatter(g, W, H, T, photonCol);
    else drawWell(g, W, H, T);
    if (st.sub !== 'well') drawScene(g, 0, H, W, Hfull - H, T, photonCol);
  }

  // Сцена «до / после» в пространстве: скорость каждого тела — p/E его вектора (у фотона это tg φ).
  // Время сцены идёт по кругу: до столкновения — u < 0, после — u > 0.
  const vel = (P) => (P.length === 2 ? [P[0] / P[1], 0] : [P[1] / P[0], P[2] / P[0]]);
  function sceneObjects(photonCol, T) {
    const b = { before: [], after: [], note: '' };
    const body = (P, m, col, label) => ({ v: vel(P), m, col, label });
    if (st.sub === 'emit') {
      const e = emission(1, st.M, st.m, st.mu);
      b.before.push({ v: [0, 0], m: st.M, col: T.ortho, label: 'M' });
      if (e.possible) b.after.push(body(e.P1, st.m, T.ortho, 'излучатель'), { ...body(e.P2, st.mu, photonCol(e.phiGamma), 'фотон'), photon: true });
      else b.note = 'испускания нет';
    } else if (st.sub === 'decay') {
      const d = decay(1, st.M, st.m1, st.m2);
      b.before.push({ v: [0, 0], m: st.M, col: T.ortho, label: 'M' });
      if (d.possible) b.after.push(body(d.P1, st.m1, T.ortho, 'm₁'), body(d.P2, st.m2, T.accent, 'm₂'));
      else b.note = 'у них не распадается';
    } else if (st.sub === 'bound') {
      const t = decayWithPhoton(st.M, st.m1, st.m2, st.mu, st.pg * DEG);
      b.before.push({ v: [0, 0], m: st.M, col: T.ortho, label: 'пара' });
      if (t.possible) b.after.push(body(t.P1, st.m1, T.ortho, 'm₁'), body(t.P2, st.m2, T.accent, 'm₂'), { ...body(t.Pg, st.mu, photonCol(st.pg * DEG), 'фотон'), photon: true });
      else b.note = 'пара держится';
    } else if (st.sub === 'scatter') {
      const sols = scatter(st.mu, st.sm, st.ph * DEG, st.chi * DEG);
      b.before.push({ v: [Math.tan(st.ph * DEG), 0], m: st.mu, col: photonCol(st.ph * DEG), label: 'фотон', photon: true }, { v: [0, 0], m: st.sm, col: T.ortho, label: 'частица' });
      if (sols.length) { const so = sols[0]; b.after.push({ ...body(so.Pg, st.mu, photonCol(so.phi), 'фотон'), photon: true }, body(so.Pm, st.sm, T.ortho, 'частица')); }
      else { b.after.push(...b.before); b.note = 'такого отклонения нет — фотон летит мимо'; }
    }
    return b;
  }
  let phaseT = 0;
  function drawScene(g, x, y, w, hh, T, photonCol) {
    const sc = sceneObjects(photonCol, T);
    g.strokeStyle = T.line; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 8, y + 4); g.lineTo(x + w - 8, y + 4); g.stroke();
    g.fillStyle = T.dim; g.font = '13px Spectral SC, Spectral, serif'; g.fillText('В пространстве: до и после', x + 10, y + 22);
    const u = (phaseT % 4) / 2 - 1; // −1…1
    const all = sc.before.concat(sc.after);
    let vmax = 1; for (const o of all) vmax = Math.max(vmax, Math.hypot(o.v[0], o.v[1]));
    const k = (w * 0.42) / vmax, cx = x + w / 2, cy = y + hh / 2 + 8;
    const list = u < 0 ? sc.before : sc.after;
    for (const o of list) {
      const px = cx + o.v[0] * u * k, py = cy - o.v[1] * u * k * 0.6;
      const r = o.photon ? 4 : 4 + 6 * Math.sqrt(o.m);
      if (o.photon) { g.globalAlpha = 0.35; g.fillStyle = o.col; g.beginPath(); g.arc(px, py, r * 2.6, 0, 2 * Math.PI); g.fill(); g.globalAlpha = 1; }
      g.fillStyle = o.col; g.beginPath(); g.arc(px, py, r, 0, 2 * Math.PI); g.fill();
      g.fillStyle = T.dim; g.font = '12px Spectral, serif'; g.fillText(o.label, px + r + 3, py - r);
    }
    g.fillStyle = T.dim; g.font = '12px Spectral, serif';
    g.fillText(u < 0 ? 'до' : 'после' + (sc.note ? ': ' + sc.note : ''), x + w - 220, y + 22);
  }

  function msg(g, x, y, w, hh, T, text) {
    g.fillStyle = T.warn; g.font = '15px Spectral, serif';
    const words = text.split(' '); let line = '', yy = y + hh / 2 - 20;
    for (const wd of words) { const t2 = line ? line + ' ' + wd : wd; if (g.measureText(t2).width > w - 40) { g.fillText(line, x + 20, yy); line = wd; yy += 20; } else line = t2; }
    g.fillText(line, x + 20, yy);
  }
  function reasonText(r, wd) {
    if (r === 'sum') return wd > 0 ? 'продукты в сумме легче целого — треугольник не замыкается (m₁ + m₂ < M).' : 'продукты в сумме тяжелее целого (m₁ + m₂ > M).';
    if (r === 'diff') return 'одна часть слишком тяжела: |m₁ − m₂| > M.';
    if (r === 'reversed') return 'один из продуктов ушёл бы назад во времени (E < 0).';
    return 'законы сохранения не выполняются.';
  }

  function drawScatter(g, W, H, T, photonCol) {
    // слева — векторы импульса в плоскости (pₓ, p_y); справа — какие отклонения χ возможны
    const sols = scatter(st.mu, st.sm, st.ph * DEG, st.chi * DEG);
    const box = { x: 0, y: 0, w: W * 0.5, h: H };
    g.fillStyle = T.dim; g.font = '13px Spectral SC, Spectral, serif'; g.fillText('Импульсы (pₓ, p_y)', 10, 18);
    const s = Math.min(box.w, H) / (3.2 * Math.max(st.mu, 0.3));
    const ox = box.w * 0.25, oy = H * 0.55;
    const pin = [st.mu * Math.sin(st.ph * DEG), 0];
    arrow(g, ox, oy, ox + pin[0] * s, oy, photonCol(st.ph * DEG), 3, 'фотон до');
    for (const so of sols) {
      const pg = [so.Pg[1], so.Pg[2]], pm = [so.Pm[1], so.Pm[2]];
      arrow(g, ox, oy, ox + pg[0] * s, oy - pg[1] * s, photonCol(so.phi), 2.5, 'фотон после');
      arrow(g, ox + pg[0] * s, oy - pg[1] * s, ox + (pg[0] + pm[0]) * s, oy - (pg[1] + pm[1]) * s, T.ortho, 2.5, 'частица');
    }
    if (!sols.length) msg(g, 0, 0, box.w, H * 0.6, T, 'Отклонение на ' + fmt(st.chi, 1) + '° невозможно при этих массах.');
    // карта: для каждого χ — углы φ′ решений
    const bx = W * 0.52, bw = W * 0.45, by = 30, bh = H - 80;
    g.strokeStyle = T.axis; g.lineWidth = 1; g.strokeRect(bx, by, bw, bh);
    g.fillStyle = T.dim; g.font = '13px Spectral SC, Spectral, serif'; g.fillText('Цвет рассеянного фотона φ′ от угла χ', bx, by - 10);
    g.font = '12px Spectral, serif'; g.fillText('χ: 0° … 180°', bx + bw - 80, by + bh + 16); g.fillText('φ′: 0° … 90°', bx + 4, by + 14);
    for (let k = 0; k <= 360; k++) {
      const chi = k / 2;
      for (const so of scatter(st.mu, st.sm, st.ph * DEG, chi * DEG)) {
        g.fillStyle = photonCol(so.phi);
        g.fillRect(bx + chi / 180 * bw - 1, by + bh - so.phi / (Math.PI / 2) * bh - 1, 2.5, 2.5);
      }
    }
    g.strokeStyle = T.accent; g.beginPath(); g.moveTo(bx + st.chi / 180 * bw, by); g.lineTo(bx + st.chi / 180 * bw, by + bh); g.stroke();
  }

  // Яма: траектории в обоих мирах (кэш по параметрам), справа — сама яма и шарики в текущий момент.
  let wellCache = null;
  const WELL_T = 120;
  function wells() {
    const key = [st.wg, st.wx, st.wv].join();
    if (!wellCache || wellCache.key !== key) {
      const o = { gamma: st.wg, x0: st.wx, v0: st.wv, T: WELL_T, dt: 0.02 };
      wellCache = { key, a: wellTrajectory(1, o), o: wellTrajectory(-1, o) };
    }
    return wellCache;
  }
  const wellU = (x) => -Math.exp(-x * x / 2);
  function drawWell(g, W, H, T) {
    const { a, o } = wells();
    const split = W * 0.68, bx = 50, bw = split - 70, by = 30, bh = H - 70;
    g.strokeStyle = T.axis; g.lineWidth = 1; g.beginPath(); g.moveTo(bx, by + bh / 2); g.lineTo(bx + bw, by + bh / 2); g.moveTo(bx, by); g.lineTo(bx, by + bh); g.stroke();
    g.fillStyle = T.dim; g.font = '13px Spectral, serif'; g.fillText('x (положение)', bx + 4, by + 12); g.fillText('время → ' + WELL_T, bx + bw - 90, by + bh / 2 - 6);
    const xr = 3.5, X = (t) => bx + t / WELL_T * bw, Yx = (x) => by + bh / 2 - Math.max(-xr, Math.min(xr, x)) / xr * bh / 2;
    g.setLineDash([3, 5]); g.strokeStyle = T.line;
    for (const yy of [1, -1]) { g.beginPath(); g.moveTo(bx, Yx(yy)); g.lineTo(bx + bw, Yx(yy)); g.stroke(); }
    g.setLineDash([]);
    const plot = (tr, col) => {
      g.strokeStyle = col; g.lineWidth = 1.8; g.beginPath();
      for (let i = 0; i < tr.xs.length; i++) { const x = tr.xs[i], Xp = X(tr.ts[i]), Yp = Yx(x); if (i === 0) g.moveTo(Xp, Yp); else g.lineTo(Xp, Yp); if (Math.abs(x) > xr) break; }
      g.stroke();
    };
    plot(o, T.ours); plot(a, T.ortho);
    if (a.escaped > 0) {
      const Xe = X(a.escaped);
      g.strokeStyle = T.ortho; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(Xe, by); g.lineTo(Xe, by + bh); g.stroke(); g.setLineDash([]);
      g.fillStyle = T.ortho; g.textAlign = Xe > bx + 160 ? 'right' : 'left'; g.fillText('энергия > 0: вылет', Xe + (Xe > bx + 160 ? -6 : 6), by + 30); g.textAlign = 'left';
    }
    // бегущий момент
    const tEnd = Math.max(a.ts[a.ts.length - 1], o.ts[o.ts.length - 1]), tNow = (phaseT * 8) % (tEnd + 8);
    const at = (tr) => { const i = Math.min(tr.ts.length - 1, Math.max(0, Math.round(tNow / (tr.ts[1] - tr.ts[0] || 1)))); return { x: tr.xs[i], gone: tNow > tr.ts[tr.ts.length - 1] }; };
    g.strokeStyle = T.accent; g.lineWidth = 1; g.beginPath(); g.moveTo(X(Math.min(WELL_T, tNow)), by); g.lineTo(X(Math.min(WELL_T, tNow)), by + bh); g.stroke();
    g.font = '14px Spectral, serif';
    g.fillStyle = T.ortho; g.fillText('— ортогональный мир: излучение раскачивает', bx + 12, by + bh - 28);
    g.fillStyle = T.ours; g.fillText('— наш мир: излучение успокаивает', bx + 12, by + bh - 8);
    // яма и шарики
    const wx0 = split + 10, ww = W - split - 30, wy0 = by + 30, wh = bh * 0.55, xs = 4;
    const PX = (x) => wx0 + (x + xs) / (2 * xs) * ww, PY = (u) => wy0 + 12 + (-u) / 1.05 * (wh - 12);
    g.strokeStyle = T.line; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i <= 200; i++) { const x = -xs + 2 * xs * i / 200; const px = PX(x), py = PY(wellU(x)); if (i) g.lineTo(px, py); else g.moveTo(px, py); }
    g.stroke();
    g.fillStyle = T.dim; g.font = '13px Spectral, serif'; g.fillText('яма U = −D·e^(−x²/2)', wx0, wy0 - 12);
    for (const [tr, col, dy] of [[a, T.ortho, -9], [o, T.ours, -9]]) {
      const q = at(tr); if (q.gone && Math.abs(q.x) > xs) continue;
      const xx = Math.max(-xs, Math.min(xs, q.x));
      g.fillStyle = col; g.beginPath(); g.arc(PX(xx), PY(wellU(xx)) + dy, 7, 0, 2 * Math.PI); g.fill();
    }
    // энергия в текущий момент
    const E = (tr) => { const i = Math.min(tr.ts.length - 1, Math.round(tNow / (tr.ts[1] - tr.ts[0] || 1))); return 0.5 * tr.vs[i] ** 2 + wellU(tr.xs[i]); };
    const ey = wy0 + wh + 40, ebh = bh - wh - 70;
    g.strokeStyle = T.axis; g.strokeRect(wx0, ey, ww, ebh);
    g.fillStyle = T.dim; g.fillText('полная энергия (0 — край ямы)', wx0, ey - 8);
    const EY = (e) => ey + ebh - (e + 1) / 1.4 * ebh;
    g.setLineDash([3, 4]); g.strokeStyle = T.warn; g.beginPath(); g.moveTo(wx0, EY(0)); g.lineTo(wx0 + ww, EY(0)); g.stroke(); g.setLineDash([]);
    [[a, T.ortho, 0.3], [o, T.ours, 0.7]].forEach(([tr, col, fx]) => { const e = Math.max(-1, Math.min(0.4, E(tr))); g.fillStyle = col; g.fillRect(wx0 + ww * fx - 14, Math.min(EY(e), EY(-1)), 28, Math.abs(EY(-1) - EY(e))); });
  }

  function passport() {
    const kids = [h('h2', null, 'Паспорт')];
    if (st.sub === 'emit') {
      const e = emission(1, st.M, st.m, st.mu);
      kids.push(e.possible ? facts([['энергия излучателя после', fmt(e.E1, 3), 'ortho'], ['его скорость', fmt(e.emitterSpeed, 3)], ['его кинетическая энергия $K = m - E$', fmt(e.emitterK, 3)],
        ['энергия фотона', fmt(e.E2, 3)], ['угол фотона $\\varphi_{\\gamma}$', deg(e.phiGamma)], ['скорость фотона', fmt(ray(e.phiGamma).v, 3)]]) : h('p', { class: 'model' }, 'Невозможно: ' + reasonText(e.reason, 1)),
      h('div', { class: 'explain' }, h('p', null, 'Покоящаяся частица массы M испускает фотон массы $\\mu$ и остаётся частицей массы m. Её энергия падает — а в этом мире энергия падает с ростом скорости. Излучатель не тормозит отдачей, а разгоняется: создание света порождает энергию движения.'),
        h('p', null, 'Цвет фотона здесь не выбирается: его задаёт кинематика $(\\cos \\varphi_{\\gamma} = E_{\\gamma}/\\mu)$. У нас частица из покоя ничего испустить без потери массы не может.')));
    } else if (st.sub === 'decay') {
      const o = decay(1, st.M, st.m1, st.m2), u = decay(-1, st.M, st.m1, st.m2);
      kids.push(facts([['$m_{1} + m_{2}$', fmt(st.m1 + st.m2, 3)], ['M', fmt(st.M, 3)],
        ['у них', o.possible ? 'возможен, $v_{1} =$ ' + fmt(o.v1, 3) : 'невозможен', 'ortho'], ['у нас', u.possible ? 'возможен, $v_{1} =$ ' + fmt(u.v1, 3) : 'невозможен', 'ours']]),
      h('div', { class: 'explain' }, h('p', null, 'Энергии продуктов в обоих мирах одни и те же: $E_{1} = (M^{2} + m_{1}^{2} - m_{2}^{2})/2M$. Разница — в импульсе: у них $p^{2} = m_{1}^{2} - E_{1}^{2}$, у нас $p^{2} = E_{1}^{2} - m_{1}^{2}$. Поэтому у них распад требует, чтобы продукты были в сумме тяжелее целого, а у нас — легче.'),
        h('p', null, 'Следствие: связанная система в ортогональном мире тяжелее своих частей, дефект массы работает наоборот.')));
    } else if (st.sub === 'bound') {
      const t = decayWithPhoton(st.M, st.m1, st.m2, st.mu, st.pg * DEG);
      kids.push(facts([['M', fmt(st.M, 3)], ['$m_{1} + m_{2}$', fmt(st.m1 + st.m2, 3)], ['масса остатка после фотона', fmt(t.Mr, 3)], ['распад с фотоном', t.possible ? 'возможен' : 'невозможен', 'ortho']]),
        h('div', { class: 'explain' }, h('p', null, 'Пара тяжелее суммы частей, и на две части сама не распадётся: треугольник не замыкается. Но если она испустит фотон, многоугольник из трёх сторон может замкнуться — свет освобождает связанные части. Так в этом мире вещество, способное светиться, рискует развалиться.')));
    } else if (st.sub === 'scatter') {
      const sols = scatter(st.mu, st.sm, st.ph * DEG, st.chi * DEG);
      kids.push(facts([['решений при этом $\\chi$', String(sols.length)], ...sols.map((s2, i) => ['$\\varphi\'$ решения ' + (i + 1), deg(s2.phi) + ' $\\cdot  v =$ ' + fmt(ray(s2.phi).v, 2)]), ...sols.map((s2, i) => ['скорость частицы ' + (i + 1), fmt(s2.vm, 3)])]),
        h('div', { class: 'explain' }, h('p', null, 'Фотон (масса $\\mu$) налетает на покоящуюся частицу вещества (у Игана — luxagen, масса m) и отклоняется на угол $\\chi$. Векторы $(E, p_{x}, p_{y})$ евклидовы, и условие сохранения сводится к $A \\cos \\varphi\' + B \\sin \\varphi\' = K$. Справа — какие отклонения возможны и какого цвета будет рассеянный свет.'),
          h('p', null, 'Если фотон тяжелее частицы, у отклонения есть предел — как у тяжёлого шара, налетевшего на лёгкий, — и под малыми углами два решения. Если легче, возможен любой угол, вплоть до отражения назад. В романах Игана наблюдаемый предел отклонения означает, что фотон тяжелее частицы вещества (разбор — у М. Уилдона, 2021).')));
    } else {
      const { a, o } = wells(), e0 = 0.5 * st.wv * st.wv + wellU(st.wx);
      const amp = (tr) => { let m = 0; const i0 = Math.floor(tr.xs.length * 0.9); for (let i = i0; i < tr.xs.length; i++) m = Math.max(m, Math.abs(tr.xs[i])); return m; };
      kids.push(facts([['начальная энергия', fmt(e0, 3) + (e0 >= 0 ? ' — уже не связана' : '')], ['у них частица вылетела при t', a.escaped > 0 ? fmt(a.escaped, 1) : (e0 < 0 && st.wx === 0 && st.wv === 0 ? 'никогда: покой на дне — равновесие' : 'не за ' + WELL_T), 'ortho'],
        ['у них: оценка $t \\approx  (2/\\gamma)\\ln(1{,}8/x_{0})$', st.wx > 0 && st.wv === 0 && st.wx < 1.8 ? fmt(Math.log(1.8 / st.wx) * 2 / st.wg, 1) : '—'],
        ['у нас: размах к концу', fmt(amp(o), 4), 'ours']]),
        h('div', { class: 'explain' }, h('p', null, 'Классическая частица качается в потенциальной яме и излучает. У нас излучение уносит энергию — колебания затухают. У них испускание света увеличивает кинетическую энергию — размах растёт, и частица вылетает из ямы.'),
          h('p', null, 'Размах у них растёт как $e^{\\gamma t/2}$ — как и затухает у нас; частица уходит, когда размах дорастает примерно до 1,8 ширины ямы. Поэтому чем сильнее излучение, тем быстрее вылет; а частица, покоящаяся точно на дне, не излучает и остаётся — но это неустойчивое равновесие: любое отклонение растёт. Справа — шарики в яме и их полная энергия: у них она поднимается к краю ямы, у нас опускается ко дну.'),
          h('p', { class: 'model' }, 'Модель: «радиационный» член $\\pm \\gamma\\cdot \\dot x$ вместо настоящей теории излучения, яма гауссова глубины 1 и ширины 1. У Игана твёрдое вещество спасает квантовая механика (вкладка «Вещество»); классика этого не исправляет.')));
    }
    L.right.replaceChildren(...kids);
  }

  return {
    id: 'collide', title: 'Удары', hint: 'Законы сохранения как многоугольники', el: L.el,
    activate() {
      sync(); draw(); passport();
      cancelAnimationFrame(sceneRaf);
      const loop = (now) => { phaseT = now / 1000; draw(); sceneRaf = requestAnimationFrame(loop); };
      sceneRaf = requestAnimationFrame(loop);
    },
    deactivate() { cancelAnimationFrame(sceneRaf); },
    redraw() { if (!L.el.hidden) { draw(); passport(); } },
    getState: () => ({ ...st }),
    setState(s) { st = merge(DEF, s); if (!USE[st.sub]) st.sub = 'emit'; },
    exportCanvas: () => canvas,
    exportSvg: () => { const s = new SvgContext(canvas.width, canvas.height); svgOver = s; try { draw(); } finally { svgOver = null; } draw(); return s.toString(); },
  };
}

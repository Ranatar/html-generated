// «Космос»: однородный мир Игана — форма четырёхмерия, выбор оси времени, пыль и Большой взрыв.
import { fx, tn } from '../tex.js';
import { h, seg, slider, facts, fmt } from '../dom.js';
import { instrument, canvasIn, rafThrottle } from '../layout.js';
import { themeColors } from '../../render/plane.js';
import { SvgContext } from '../../render/svgctx.js';
import { fitCanvas, frame, curve, label } from '../chart.js';
import * as C from '../../core/cosmos.js';
import * as PM from '../../core/pm3d.js';
import { getGL, gpuAllowed, markGpuBroken, gpuBrokenReason } from '../../render/gl.js';
import { createPMGL } from '../../render/pmgl.js';
import { merge } from '../state.js';

const DEF = { sub: 'shape', k: 1, mu: 0.3, lam: 0.25, rh: 0, pole: 0, d0: 0.5, when: 0.15 };
const SUBS = ['shape', 'dust', 'growth', 'sheets', 'pm', 'tides'];
const SHAPE = { S4: 'четырёхсфера S⁴', R4: 'плоское четырёхмерие R⁴', H4: 'гиперболическое четырёхмерие H⁴' };

export function createCosmos(ctx) {
  const L = instrument('cosmos');
  let st = { ...DEF };
  const canvas = canvasIn(L.stage);
  let svgOver = null;
  const redraw = rafThrottle(() => { draw(); passport(); });
  const changed = () => { redraw(); ctx.onState(); };

  const subSeg = seg([['shape', 'форма и ось времени'], ['dust', 'пыль и Большой взрыв'], ['growth', 'рост комков'], ['sheets', 'нелинейные комки'], ['pm', 'трёхмерные структуры'], ['tides', 'приливы и полюса']], st.sub, (v) => { st.sub = v; sync(); changed(); });
  const kSeg = seg([['1', '$k = +1$'], ['0', '$k = 0$'], ['-1', '$k = -1$']], String(st.k), (v) => { st.k = Number(v); changed(); });
  const sl = {
    lam: slider({ label: 'Космологическая постоянная $\\lambda = \\Lambda/3$', min: -0.5, max: 1, step: 0.005, value: st.lam, show: (v) => fmt(v, 3), onInput: (v) => { st.lam = v; changed(); } }),
    rh: slider({ label: 'Изотропное вещество $(8\\pi/3)\\rho_{h}$', min: 0, max: 1, step: 0.005, value: st.rh, show: (v) => fmt(v, 3), onInput: (v) => { st.rh = v; changed(); } }),
    mu: slider({ label: 'Выстроенная пыль $\\mu = (4\\pi/3)\\rho_{0}$', min: 0, max: 1.5, step: 0.005, value: st.mu, show: (v) => fmt(v, 3), onInput: (v) => { st.mu = v; changed(); } }),
    d0: slider({ label: 'Начальный контраст комка $\\delta_{0}$ (линейно при $a = 1$)', min: 0.02, max: 3, step: 0.01, value: st.d0, show: (v) => fmt(v, 2), onInput: (v) => { st.d0 = v; changed(); } }),
    when: slider({ label: 'Момент истории (доля пути)', min: 0.02, max: 0.98, step: 0.01, value: st.when, show: (v) => fmt(v * 100, 0) + ' %', onInput: (v) => { st.when = v; changed(); } }),
    pole: slider({ label: 'Где выбран «полюс» — ось времени', min: -90, max: 90, step: 1, value: st.pole, show: (v) => fmt(v, 0) + '°', onInput: (v) => { st.pole = v; changed(); } }),
  };
  const presetBox = h('div', { class: 'presets' });
  const PRE = [
    ['Четырёхсфера', { sub: 'shape', lam: 0.25, rh: 0 }],
    ['Вещество гасит $\\lambda$: плоско', { sub: 'shape', lam: 0.25, rh: 0.25 }],
    ['Гиперболический мир', { sub: 'shape', lam: 0, rh: 0.2 }],
    ['Пыль: взрыв и сжатие', { sub: 'dust', k: 1, mu: 0.3, lam: 0.25 }],
    ['Пыль без $\\lambda$: вечный разлёт', { sub: 'dust', k: 1, mu: 0.3, lam: 0 }],
    ['Комки в мире с пылью', { sub: 'growth', k: 1, mu: 0.3, lam: 0.25, d0: 0.5 }],
    ['Нелинейные комки', { sub: 'sheets', k: 1, mu: 0.3, lam: 0.25, d0: 0.6, when: 0.8 }],
    ['Трёхмерная сеть', { sub: 'pm', k: 1, mu: 0.3, lam: 0.25, d0: 0.8, when: 0.85 }],
    ['Приливы: пыль и $\\lambda$', { sub: 'tides', k: 1, mu: 0.3, lam: 0.25, when: 0.15 }],
    ['Приливы в четырёхсфере', { sub: 'tides', k: 1, mu: 0, lam: 0.25, when: 0.5 }],
  ];
  for (const [t, p] of PRE) presetBox.append(h('button', { onclick: () => { st = { ...st, ...p }; pushControls(); sync(); changed(); } }, t));
  L.left.append(
    h('h2', null, 'Космос'),
    h('p', { class: 'lede' }, 'Однородный мир: $ds^{2} = d\\tau^{2} + a(\\tau)^{2}\\cdot d\\Sigma^{2}$. У Игана уравнение Фридмана то же, что у нас, но знаки при кривизне k и при $\\Lambda$ обратные: $a\'^{2} = k + (8\\pi/3)\\rho a^{2} - (\\Lambda/3)a^{2}$.'),
    subSeg, presetBox, kSeg, sl.lam, sl.rh, sl.mu, sl.d0, sl.when, sl.pole,
  );
  function pushControls() { subSeg.set(st.sub); kSeg.set(String(st.k)); for (const k of Object.keys(sl)) sl[k].set(st[k]); }

  const params = () => (st.sub === 'shape' ? { k: 1, mu: 0, lam: st.lam, rh: st.rh } : { k: st.k, mu: st.mu, lam: st.lam, rh: 0 });
  const needDust = () => st.sub === 'growth' && !(st.mu > 0);

  function sync() {
    subSeg.set(st.sub);
    const shape = st.sub === 'shape';
    kSeg.hidden = shape; sl.mu.hidden = shape; sl.rh.hidden = !shape; sl.pole.hidden = !shape;
    sl.d0.hidden = !['growth', 'sheets', 'pm'].includes(st.sub); sl.when.hidden = !['tides', 'sheets', 'pm'].includes(st.sub);
    if (st.sub === 'pm') { L.note.textContent = 'Трёхмерная модель «сетка — частицы»: $' + pmN() + '^3$ частиц пыли в периодическом кубе, тяготение через уравнение Пуассона на сетке $' + pmN() + '^3$' + (pmGpu() ? ' (на видеокарте)' : '') + '. Картинки — плотность, спроецированная на плоскость $(x, y)$, в логарифмической шкале; слева — у них, справа — у нас при тех же числах и той же начальной реализации.'; startPM(); return; }
    if (st.sub === 'sheets') { L.note.textContent = 'Одномерная модель: четыре тысячи плоских слоёв пыли («листов»). Вверху — фазовая картина (положение x и скорость) в выбранный момент, внизу — плотность. Слева — у них, справа — у нас при тех же числах. Пересечения листов учтены точно: видно, как комки складываются в «блины» и многопотоковые области.'; return; }
    if (st.sub === 'growth') { L.note.textContent = 'Вверху — линейный рост малого контраста плотности δ (логарифмически) на фоне a(τ): золото — у них, серебро — у нас. Внизу — сферический комок с начальным контрастом δ₀: его радиус R(τ) (сплошная) и размер мира a(τ) (пунктир). Комок схлопывается раньше мира — так рождается структура.'; return; }
    if (st.sub === 'tides') { L.note.textContent = 'Приливная кривизна K для частицы, летящей под углом θ к пыли: K > 0 — соседи сближаются (фокусировка), K < 0 — расходятся. Слева — K(θ) в выбранный момент, справа — K для покоящихся (θ = 0) и бесконечно быстрых (θ = 90°) частиц по всей истории мира у них.'; return; }
    L.note.textContent = shape
      ? 'Без выстроенной пыли. Золото — график a(τ) и его зеркало; для четырёхсферы это большой круг, и «начало времени» — просто полюс выбранной оси. Поверните ось ползунком: сечения «пространство в момент τ» поворачиваются вместе с ней. Серебро — наш мир при тех же числах.'
      : 'Пыль — вещество, мировые линии которого смотрят в одну сторону. Тогда ось времени выделена, и у a = 0 плотность бесконечна: настоящая особенность. Золото — у них, серебро — у нас при тех же k, μ, λ.';
  }

  function draw() {
    const { g, W, H } = fitCanvas(canvas, svgOver), T = themeColors();
    g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
    const p = params();
    const isSphere = st.sub === 'shape' && C.vacuumShape(p) === 'S4';
    if (isSphere) { drawSphere(g, T, W, H, p); return; }
    if (st.sub === 'growth') { if (needDust()) { label(g, T, 'Для комков нужна пыль: поставьте μ > 0.', 30, 40, T.warn); return; } drawGrowth(g, T, W, H, p); return; }
    if (st.sub === 'tides') { drawTides(g, T, W, H, p); return; }
    if (st.sub === 'pm') { drawPM(g, T, W, H); return; }
    if (st.sub === 'sheets') { if (!(st.mu > 0)) { label(g, T, 'Для комков нужна пыль: поставьте μ > 0.', 30, 40, T.warn); return; } drawSheets(g, T, W, H, p); return; }
    const ho = C.history(1, p, { tauMax: 14, aCap: 6 }), hu = C.history(-1, p, { tauMax: 14, aCap: 6 });
    let tmax = 0; for (const q of ho.pts) tmax = Math.max(tmax, q[0]);
    tmax = Math.min(14, Math.max(4, tmax * 1.08));
    let amax = 1; for (const q of ho.pts) amax = Math.max(amax, q[1]); for (const q of hu.pts) if (q[0] <= tmax) amax = Math.max(amax, q[1]);
    amax = Math.min(6, amax * 1.15);
    const bw = W - 110, bh = H - 90, s = Math.min(bw / tmax, bh / (2 * amax));
    const box = { x: 70, y: 40 + (bh - 2 * amax * s) / 2, w: tmax * s, h: 2 * amax * s };
    const ticks = []; for (let t = 0; t <= tmax + 1e-9; t += tmax > 8 ? 2 : 1) ticks.push([t, fmt(t, 0)]);
    const { X, Y } = frame(g, T, box, [0, tmax], [-amax, amax], 'τ — время вдоль выбранной оси', 'a — размер пространства (и зеркально −a)', ticks,
      [[-amax, fmt(-amax, 1)], [0, '0'], [amax, fmt(amax, 1)]]);
    // сечения «пространство в момент τ»
    g.strokeStyle = T.grid; g.lineWidth = 1;
    for (let t = 0.5; t < tmax; t += 0.5) {
      let a = null; for (const q of ho.pts) if (q[0] >= t) { a = q[1]; break; }
      if (a === null || a <= 0) continue;
      g.beginPath(); g.moveTo(X(t), Y(-a)); g.lineTo(X(t), Y(a)); g.stroke();
    }
    if (st.sub === 'dust' && st.mu > 0) {
      // мировые линии пыли: сходятся к особым точкам
      g.strokeStyle = T.dim; g.lineWidth = 1;
      for (let j = -4; j <= 4; j++) { if (!j) continue; curve(g, ho.pts.map((q) => [X(q[0]), Y(q[1] * j / 4.5)]), T.dim, 0.8); }
    }
    // кривые a(τ)
    curve(g, hu.pts.filter((q) => q[0] <= tmax).map((q) => [X(q[0]), Y(q[1])]), T.ours, 1.8);
    curve(g, hu.pts.filter((q) => q[0] <= tmax).map((q) => [X(q[0]), Y(-q[1])]), T.ours, 1.8);
    curve(g, ho.pts.map((q) => [X(q[0]), Y(q[1])]), T.ortho, 2.6);
    curve(g, ho.pts.map((q) => [X(q[0]), Y(-q[1])]), T.ortho, 2.6);
    if (st.sub === 'dust' && st.mu > 0) {
      g.fillStyle = T.warn; g.beginPath(); g.arc(X(0), Y(0), 5, 0, 2 * Math.PI); g.fill();
      if (ho.end === 'crunch') { const q = ho.pts[ho.pts.length - 1]; g.beginPath(); g.arc(X(q[0]), Y(0), 5, 0, 2 * Math.PI); g.fill(); }
      label(g, T, 'особенность: ρ = ∞', X(0) + 8, Y(0) - 10, T.warn);
    }
    label(g, T, 'у них', box.x + box.w - 60, box.y + 16, T.ortho);
    label(g, T, 'у нас', box.x + box.w - 60, box.y + 32, T.ours);
    if (hu.bounce) label(g, T, 'наш мир начинается не с точки: отскок', box.x + 8, box.y + box.h - 10, T.ours);
  }

  // Четырёхсфера: сечение через ось — большой круг в координатах вложения (высота вдоль оси, радиус a).
  function drawSphere(g, T, W, H, p) {
    const R = C.sphereRadius(p);
    const s = Math.min((W - 140) / (2.2 * R), (H - 110) / (2.2 * R));
    const cx = W / 2, cy = H / 2 + 10, rr = R * s, ang = st.pole * Math.PI / 180;
    g.strokeStyle = T.ortho; g.lineWidth = 2.6; g.beginPath(); g.arc(cx, cy, rr, 0, 2 * Math.PI); g.stroke();
    const ux = Math.cos(ang), uy = -Math.sin(ang);
    g.strokeStyle = T.grid; g.lineWidth = 1;
    for (let i = 1; i < 12; i++) {
      const d = -rr + 2 * rr * i / 12, half = Math.sqrt(Math.max(0, rr * rr - d * d));
      const mx = cx + ux * d, my = cy + uy * d;
      g.beginPath(); g.moveTo(mx - uy * half, my + ux * half); g.lineTo(mx + uy * half, my - ux * half); g.stroke();
    }
    g.strokeStyle = T.accent; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(cx - ux * rr * 1.12, cy - uy * rr * 1.12); g.lineTo(cx + ux * rr * 1.12, cy + uy * rr * 1.12); g.stroke(); g.setLineDash([]);
    label(g, T, 'ось времени', cx + ux * rr * 1.12 + 6, cy + uy * rr * 1.12, T.accent);
    g.fillStyle = T.warn;
    for (const sg of [-1, 1]) { g.beginPath(); g.arc(cx + sg * ux * rr, cy + sg * uy * rr, 5, 0, 2 * Math.PI); g.fill(); }
    label(g, T, 'a = 0: полюс, а не начало мира', cx - ux * rr + 8, cy - uy * rr - 10, T.warn);
    const Rn = mulberry(7);
    g.strokeStyle = T.dim; g.lineWidth = 1;
    for (let i = 0; i < 110; i++) {
      const rad = Math.sqrt(Rn()) * rr * 0.93, th = Rn() * 2 * Math.PI, dir = Rn() * Math.PI;
      const px = cx + rad * Math.cos(th), py = cy + rad * Math.sin(th);
      g.beginPath(); g.moveTo(px - 6 * Math.cos(dir), py - 6 * Math.sin(dir)); g.lineTo(px + 6 * Math.cos(dir), py + 6 * Math.sin(dir)); g.stroke();
    }
    label(g, T, 'Сечение четырёхсферы радиуса R = ' + fmt(R, 3) + ' плоскостью через ось времени.', 20, 24);
    label(g, T, 'Серые линии — «пространство в момент τ»; чёрточки — мировые линии изотропного вещества.', 20, 42);
    label(g, T, 'τ — длина дуги от полюса: a = R·sin(τ/R); от полюса до полюса πR = ' + fmt(Math.PI * R, 3) + '.', 20, 60);
  }

  function drawGrowth(g, T, W, H, p) {
    const go = C.growth(1, p, { tauMax: 14, aCap: 8 }), gu = C.growth(-1, p, { tauMax: 14, aCap: 8 });
    let tmax = 1; for (const q of go.pts) tmax = Math.max(tmax, q[0]); for (const q of gu.pts) tmax = Math.max(tmax, q[0]); tmax = Math.min(14, tmax * 1.05);
    const top = { x: 70, y: 34, w: W - 100, h: (H - 120) * 0.45 };
    const { X, Y } = frame(g, T, top, [0, tmax], [1e-3, 1e4], 'τ', 'линейный контраст δ (растущая мода, δ = a у начала)', [[0, '0'], [tmax, fmt(tmax, 1)]],
      [[1e-3, '0,001'], [1, '1'], [1e4, '10⁴']], { y: true });
    const clipY = (v) => Y(Math.min(1e4, Math.max(1e-3, v)));
    curve(g, gu.pts.map((q) => [X(q[0]), clipY(q[2])]), T.ours, 1.8);
    curve(g, go.pts.map((q) => [X(q[0]), clipY(q[2])]), T.ortho, 2.4);
    g.strokeStyle = T.accent; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(top.x, Y(1)); g.lineTo(top.x + top.w, Y(1)); g.stroke(); g.setLineDash([]);
    label(g, T, 'δ = 1: линейная теория кончается', top.x + 6, Y(1) - 5, T.accent);
    const th = { o: C.topHat(1, p, st.d0 * 0.02), u: C.topHat(-1, p, st.d0 * 0.02) };
    const bot = { x: 70, y: top.y + top.h + 60, w: W - 100, h: (H - 120) * 0.45 };
    let am = 0.5; for (const q of th.o.bg) if (q[0] <= tmax) am = Math.max(am, q[1]); for (const q of th.u.bg) if (q[0] <= tmax) am = Math.max(am, q[1]); am = Math.min(8, am * 1.1);
    const fr = frame(g, T, bot, [0, tmax], [0, am], 'τ', 'размер: комок R (сплошная) и мир a (пунктир); радиус комка в тех же единицах', [[0, '0'], [tmax, fmt(tmax, 1)]], [[0, '0'], [am, fmt(am, 1)]]);
    const cut = (pts) => pts.filter((q) => q[0] <= tmax).map((q) => [fr.X(q[0]), fr.Y(Math.min(am, q[1]))]);
    curve(g, cut(th.u.bg), T.ours, 1.4, [5, 4]); curve(g, cut(th.o.bg), T.ortho, 1.4, [5, 4]);
    curve(g, cut(th.u.lump), T.ours, 2); curve(g, cut(th.o.lump), T.ortho, 2.4);
    for (const [t, col] of [[th.o.tLump, T.ortho], [th.u.tLump, T.ours]]) if (isFinite(t) && t <= tmax) { g.fillStyle = col; g.beginPath(); g.arc(fr.X(t), fr.Y(0), 5, 0, 2 * Math.PI); g.fill(); }
  }

  let sheetCache = null;
  function getSheets(p) {
    const key = [p.k, p.mu, p.lam, st.d0].join();
    if (!sheetCache || sheetCache.key !== key) sheetCache = { key, o: C.sheets(1, p, { n: 4000, amp: st.d0 }), u: C.sheets(-1, p, { n: 4000, amp: st.d0 }) };
    return sheetCache;
  }
  const pickSnap = (arr) => arr[Math.min(arr.length - 1, Math.floor(st.when * arr.length))];
  function drawSheets(g, T, W, H, p) {
    const S = getSheets(p);
    const cols = [[S.o, T.ortho, 'у них'], [S.u, T.ours, 'у нас']];
    const pw = (W - 130) / 2;
    cols.forEach(([arr, col, name], c) => {
      if (!arr.length) return;
      const sn = pickSnap(arr), x0 = 60 + c * (pw + 50);
      let vm = 1e-6; for (const v of sn.v) vm = Math.max(vm, Math.abs(v));
      const top = { x: x0, y: 40, w: pw, h: (H - 120) * 0.55 };
      const fr = frame(g, T, top, [0, 1], [-vm * 1.1, vm * 1.1], 'x (сопутствующее)', name + ': τ = ' + fmt(sn.tau, 2) + ', a = ' + fmt(sn.a, 2), [[0, '0'], [1, '1']], [[0, '0']]);
      g.fillStyle = col; for (let i = 0; i < sn.x.length; i++) g.fillRect(fr.X(sn.x[i]) - 1, fr.Y(sn.v[i]) - 1, 2, 2);
      const bot = { x: x0, y: top.y + top.h + 46, w: pw, h: (H - 120) * 0.35 };
      const nb = 100, hist = new Float64Array(nb); for (const q of sn.x) hist[Math.min(nb - 1, Math.floor(q * nb))]++;
      let hm = 1; for (const q of hist) hm = Math.max(hm, q / (sn.x.length / nb));
      const fb = frame(g, T, bot, [0, 1], [0, hm * 1.05], '', 'плотность / средняя', [], [[0, '0'], [1, '1'], [hm, fmt(hm, 1)]]);
      g.fillStyle = col; g.globalAlpha = 0.7;
      for (let i = 0; i < nb; i++) { const v = hist[i] / (sn.x.length / nb); g.fillRect(fb.X(i / nb), fb.Y(v), bot.w / nb, fb.Y(0) - fb.Y(v)); }
      g.globalAlpha = 1;
    });
  }

  // ── трёхмерная модель: считается порциями, чтобы страница не замирала ──
  let pmState = null;
  function pmKey() { return [st.k, st.mu, st.lam, st.d0].join(); }
  // На видеокарте — сетка и частицы 64³, проекция 192²; на процессоре — 32³ и 96².
  let pmgl = null, pmglTried = false, pmglError = '';
  function pmGpu() {
    if (pmgl && !gpuAllowed()) pmgl = null;
    if (pmglTried) return pmgl;
    pmglTried = true;
    if (!gpuAllowed()) return null;
    try { const g = getGL(document.createElement('canvas')); if (g) pmgl = createPMGL(g, 64); } catch (e) { pmgl = null; pmglError = String(e.message || e).slice(0, 120); }
    return pmgl;
  }
  const pmN = () => (pmGpu() ? 64 : 32);
  function startPM() {
    if (!(st.mu > 0)) return;
    if (pmState && pmState.key === pmKey()) return;
    const p = params(), gp = pmGpu();
    let go, gu;
    if (gp) {
      const ini = PM.initial(64, st.d0, 7);
      go = gp.run(1, p, { ini, img: 192 }); gu = gp.run(-1, p, { ini, img: 192 });
    } else { go = PM.runPM(1, p, { N: 32, amp: st.d0, seed: 7 }); gu = PM.runPM(-1, p, { N: 32, amp: st.d0, seed: 7 }); }
    pmState = { key: pmKey(), o: [], u: [], go, gu, done: false, gpu: !!gp };
    const my = pmState;
    const pump = () => {
      if (pmState !== my || L.el.hidden || st.sub !== 'pm') { if (pmState === my && !my.done) my.paused = true; return; }
      const t0 = performance.now();
      while (performance.now() - t0 < 35 && !my.done) {
        let a, b;
        try { a = my.go && my.go.next(); b = my.gu && my.gu.next(); } catch (e) {
          if (!my.gpu) throw e;
          markGpuBroken(e); pmgl = null; pmglError = gpuBrokenReason(); pmState = null; startPM(); return;
        }
        if (a) { if (a.done) my.go = null; else my.o.push(a.value); }
        if (b) { if (b.done) my.gu = null; else my.u.push(b.value); }
        if (!my.go && !my.gu) my.done = true;
      }
      draw(); passport();
      if (!my.done) requestAnimationFrame(pump);
    };
    my.pump = pump;
    requestAnimationFrame(pump);
  }
  function resumePM() { if (pmState && pmState.paused && !pmState.done) { pmState.paused = false; requestAnimationFrame(pmState.pump); } }
  function rgbOf(css) {
    const m = /#([0-9a-f]{6})/i.exec(css); if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
    const r = /rgba?\(([^)]+)\)/.exec(css); if (r) return r[1].split(',').slice(0, 3).map(Number);
    return [200, 200, 200];
  }
  function drawPM(g, T, W, H) {
    if (!(st.mu > 0)) { label(g, T, 'Для структур нужна пыль: поставьте μ > 0.', 30, 40, T.warn); return; }
    startPM(); resumePM();
    const S = pmState; if (!S) return;
    const side = Math.min((W - 90) / 2, H - 90);
    [[S.o, T.ortho, 'у них'], [S.u, T.ours, 'у нас']].forEach(([arr, col, name], c) => {
      const x0 = 30 + c * (side + 30), y0 = 50;
      g.strokeStyle = T.axis; g.strokeRect(x0, y0, side, side);
      if (!arr.length) { label(g, T, name + ': считаю…', x0, y0 - 10, col); return; }
      const sn = arr[Math.min(arr.length - 1, Math.floor(st.when * arr.length))];
      const n = sn.size, cv = document.createElement('canvas'); cv.width = n; cv.height = n;
      const cg = cv.getContext('2d'), im = cg.createImageData(n, n), bg = rgbOf(T.bg), fg = rgbOf(col);
      for (let i = 0; i < n * n; i++) {
        const v = Math.min(1, Math.log1p(sn.img[i] / sn.perCell) / Math.log1p(12));
        im.data[4 * i] = bg[0] + (fg[0] - bg[0]) * v; im.data[4 * i + 1] = bg[1] + (fg[1] - bg[1]) * v; im.data[4 * i + 2] = bg[2] + (fg[2] - bg[2]) * v; im.data[4 * i + 3] = 255;
      }
      cg.putImageData(im, 0, 0); g.drawImage(cv, x0, y0, side, side);
      label(g, T, name + ': τ = ' + fmt(sn.tau, 2) + ', a = ' + fmt(sn.a, 2) + (S.done ? '' : ' (считаю…)'), x0, y0 - 10, col);
    });
  }

  function tideSeries(p) {
    const h = C.history(1, p, { tauMax: 14, aCap: 6 }), out = [];
    for (const [t, a] of h.pts) if (a > 0.15) { const k = C.tides(p, a); out.push([t, k.Kt, k.Ks, a]); }
    return { h, out };
  }
  function drawTides(g, T, W, H, p) {
    const { h, out } = tideSeries(p);
    if (!out.length) { label(g, T, 'У них такой мир не существует при этих числах.', 30, 40, T.warn); return; }
    const pick = out[Math.min(out.length - 1, Math.floor(st.when * out.length))];
    const t = { Kt: pick[1], Ks: pick[2] };
    const mags = out.map((q) => Math.max(Math.abs(q[1]), Math.abs(q[2]))).sort((x, y) => x - y);
    const km = Math.max(0.3, 3 * mags[Math.floor(mags.length / 2)]); // правый график: края у особенностей обрезаны
    const kl = Math.max(0.05, 1.6 * Math.max(Math.abs(t.Kt), Math.abs(t.Ks)));
    const left = { x: 70, y: 40, w: (W - 140) * 0.42, h: H - 110 };
    const { X, Y } = frame(g, T, left, [0, 90], [-kl, kl], 'угол θ к пыли (90° — бесконечная скорость)', 'K(θ) в момент τ = ' + fmt(pick[0], 2) + ', a = ' + fmt(pick[3], 2),
      [[0, '0°'], [45, '45°'], [90, '90°']], [[-kl, fmt(-kl, 2)], [0, '0'], [kl, fmt(kl, 2)]]);
    g.strokeStyle = T.axis; g.beginPath(); g.moveTo(left.x, Y(0)); g.lineTo(left.x + left.w, Y(0)); g.stroke();
    const pts = []; for (let i = 0; i <= 90; i++) pts.push([X(i), Y(C.tideAt(t, i * Math.PI / 180))]);
    curve(g, pts, T.ortho, 2.4);
    if (t.Kt * t.Ks < 0) { const th = Math.atan(Math.sqrt(-t.Kt / t.Ks)) * 180 / Math.PI; g.fillStyle = T.accent; g.beginPath(); g.arc(X(th), Y(0), 5, 0, 2 * Math.PI); g.fill(); label(g, T, 'прилива нет: v = ' + fmt(Math.tan(th * Math.PI / 180), 2), X(th) + 8, Y(0) - 8, T.accent); }
    label(g, T, 'сжимает', left.x + 6, Y(kl) + 16, T.ok); label(g, T, 'растягивает', left.x + 6, Y(-kl) - 6, T.warn);
    const right = { x: left.x + left.w + 70, y: 40, w: (W - 140) * 0.5, h: H - 110 };
    let tm = 0; for (const q of h.pts) tm = Math.max(tm, q[0]);
    const fr = frame(g, T, right, [0, tm], [-km, km], 'τ', 'K по истории мира', [[0, '0'], [tm, fmt(tm, 1)]], [[-km, fmt(-km, 2)], [0, '0'], [km, fmt(km, 2)]]);
    g.strokeStyle = T.axis; g.beginPath(); g.moveTo(right.x, fr.Y(0)); g.lineTo(right.x + right.w, fr.Y(0)); g.stroke();
    curve(g, out.map((q) => [fr.X(q[0]), fr.Y(Math.max(-km, Math.min(km, q[1])))]), T.ortho, 2.2);
    curve(g, out.map((q) => [fr.X(q[0]), fr.Y(Math.max(-km, Math.min(km, q[2])))]), T.ok, 2.2, [6, 4]);
    g.strokeStyle = T.accent; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(fr.X(pick[0]), right.y); g.lineTo(fr.X(pick[0]), right.y + right.h); g.stroke(); g.setLineDash([]);
    label(g, T, 'θ = 0 (с пылью)', right.x + 6, right.y + 16, T.ortho); label(g, T, 'θ = 90° (бесконечно быстрые)', right.x + 6, right.y + 32, T.ok);
  }

  function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function passport() {
    const p = params(), kids = [h('h2', null, 'Паспорт')];
    const ho = C.history(1, p, { tauMax: 40, aCap: 50 }), hu = C.history(-1, p, { tauMax: 40, aCap: 50 });
    const endTxt = (e) => ({ crunch: 'сжимается обратно в точку', open: 'расширяется без предела', time: 'не кончается за 40 единиц τ', none: 'не существует при таких числах' }[e]);
    if (st.sub === 'shape') {
      const sh = C.vacuumShape(p), R = C.sphereRadius(p);
      kids.push(facts([['$8\\pi/3\\cdot \\rho_{h} - \\lambda$', fmt(st.rh - st.lam, 3)], ['форма четырёхмерия', SHAPE[sh], 'ortho'],
        sh === 'S4' ? ['радиус R', fmt(R, 3)] : null, sh === 'S4' ? ['от полюса до полюса', 'πR = ' + fmt(Math.PI * R, 3)] : null,
        ['наш мир при тех же числах', endTxt(hu.end) + (hu.bounce ? ' (после отскока)' : '')]]),
      fx(String.raw`a'^2 = 1 - K^2a^2,\qquad K^2 = \lambda - \tfrac{8\pi}{3}\rho_h`, String.raw`S^4:\ a = R\sin\tfrac{\tau}{R}\qquad R^4:\ a = \tau\qquad H^4:\ a = R\operatorname{sh}\tfrac{\tau}{R}`),
      h('div', { class: 'explain' },
        h('p', null, 'Если мировые линии вещества смотрят во все стороны (вещество с высокой энтропией), оно не выделяет никакого направления, а его плотность постоянна — оно действует как космологическая постоянная с обратным знаком. Тогда весь мир — однородное четырёхмерие: сфера, плоскость или гиперболическое пространство.'),
        h('p', null, 'Точка $a = 0$ — не событие творения, а полюс системы координат: так сходятся к полюсу круги широты. Поверните ось ползунком — «начало времени» переедет в другую точку, а мир останется тем же. Иган поэтому пишет, что Большого взрыва, вероятно, нет.'),
        sh === 'S4' ? h('p', null, 'Четырёхсфера получается только при достаточно большой положительной Λ (у Игана это большая отрицательная энергия вакуума). Мир конечен во всех четырёх направлениях: у него нет ни края, ни первого мгновения.') : null));
    } else if (st.sub === 'growth') {
      if (needDust()) kids.push(h('p', null, 'Для комков нужна пыль: поставьте $\\mu > 0$.'));
      else {
        const th = { o: C.topHat(1, p, st.d0 * 0.02), u: C.topHat(-1, p, st.d0 * 0.02) };
        const tt = (x) => (isFinite(x) ? fmt(x, 3) : 'не сжимается');
        kids.push(facts([['комок у них схлопывается при $\\tau$', tt(th.o.tLump), 'ortho'], ['мир у них сжимается при $\\tau$', tt(th.o.tBg)],
          ['комок у нас', tt(th.u.tLump)], ['мир у нас', tt(th.u.tBg)]]),
        fx(String.raw`\delta'' + 2\frac{a'}{a}\delta' - 4\pi\rho\,\delta = 0,\qquad 4\pi\rho = \frac{3\mu}{a^3}`, String.raw`\text{комок: } R'' = -\frac{\mu(1+\delta_i)}{R^2} - \lambda R\quad(\text{у нас } +\lambda R)`),
        h('div', { class: 'explain' },
          h('p', null, 'В медленном пределе тяготение у Игана ньютоново, поэтому уравнение роста малых комков то же, что у нас. Разница — в фоне: у них $\\lambda$ при положительном знаке тормозит расширение, у нас ускоряет. Где у нас $\\Lambda$ замораживает рост структур, у них мир с пылью сам поворачивает к сжатию, и комки продолжают расти до конца.'),
          h('p', null, 'Сферический комок живёт как отдельный маленький мир с той же начальной скоростью расширения, но с большей плотностью. Он раньше доходит до наибольшего размера и раньше схлопывается — это и есть рождение структуры. Схлопывание здесь условно: в настоящем веществе комок остановится, превратив падение в движение частиц.')));
      }
    } else if (st.sub === 'sheets') {
      if (!(st.mu > 0)) kids.push(h('p', null, 'Для комков нужна пыль: поставьте $\\mu > 0$.'));
      else {
        const S = getSheets(p), so = S.o.length ? pickSnap(S.o) : null, su = S.u.length ? pickSnap(S.u) : null;
        const maxDens = (sn) => { if (!sn) return 0; const nb = 100, hh = new Float64Array(nb); for (const q of sn.x) hh[Math.min(nb - 1, Math.floor(q * nb))]++; let m = 0; for (const q of hh) m = Math.max(m, q / (sn.x.length / nb)); return m; };
        const streams = (sn) => { if (!sn) return 0; // наибольшее число потоков в одной точке: сколько раз листы обгоняют друг друга
          const nb = 200, cnt = new Int32Array(nb); const order = Array.from(sn.x.keys());
          for (let i = 1; i < sn.x.length; i++) { const a = sn.x[order[i - 1]], b = sn.x[order[i]]; if (Math.abs(b - a) > 0.5) continue; const lo = Math.min(a, b), hi = Math.max(a, b); for (let k = Math.floor(lo * nb); k <= Math.floor(hi * nb) && k < nb; k++) cnt[k]++; }
          let m = 0; for (const c of cnt) m = Math.max(m, c); return m; };
        kids.push(facts([['у них: момент', so ? '$\\tau =$ ' + fmt(so.tau, 3) + ', $a =$ ' + fmt(so.a, 3) : '—', 'ortho'], ['у них: наибольшая плотность', fmt(maxDens(so), 2) + ' средней'], ['у них: потоков в точке', String(streams(so))],
          ['у нас: момент', su ? '$\\tau =$ ' + fmt(su.tau, 3) + ', $a =$ ' + fmt(su.a, 3) : '—'], ['у нас: наибольшая плотность', fmt(maxDens(su), 2) + ' средней'], ['у нас: потоков в точке', String(streams(su))]]),
        fx(String.raw`x'' + 2\frac{a'}{a}x' = \frac{3\mu}{a^3}\,(x - x_{\text{ранг}})`, String.raw`\text{линейно: } \psi = x - q,\quad \psi'' + 2\frac{a'}{a}\psi' = 4\pi\rho\,\psi`),
        h('div', { class: 'explain' },
          h('p', null, 'В одном измерении тяготение плоского слоя не зависит от расстояния, и движение листов решается точно: сила на лист пропорциональна тому, насколько он обогнал своё место в равномерной раскладке. Пока листы не пересекаются, это линейная теория (вкладка «рост комков»); после пересечения появляются многопотоковые области — одномерные «блины» Зельдовича.'),
          h('p', null, 'У них мир с пылью и $\\lambda > 0$ сам поворачивает к сжатию, и комки продолжают сгущаться до конца, пока всё не сойдётся в особенность. У нас $\\lambda$ разгоняет расширение и замораживает картину. Двигайте «момент истории» — это одна и та же доля пути в обоих мирах.')));
      }
    } else if (st.sub === 'pm') {
      const S = pmState;
      const pick = (arr) => (arr && arr.length ? arr[Math.min(arr.length - 1, Math.floor(st.when * arr.length))] : null);
      const so = S && pick(S.o), su = S && pick(S.u);
      const maxc = (sn) => { if (!sn) return 0; let m = 0; for (const v of sn.img) m = Math.max(m, v); return m / sn.perCell; };
      kids.push(facts([['у них: момент', so ? '$\\tau =$ ' + fmt(so.tau, 3) + ', $a =$ ' + fmt(so.a, 3) : '—', 'ortho'], ['у них: среднеквадратичный контраст $\\delta$ на сетке', so ? fmt(so.rms, 3) : '—'], ['у них: самая плотная колонка', so ? fmt(maxc(so), 1) + ' средней' : '—'],
        ['у нас: момент', su ? '$\\tau =$ ' + fmt(su.tau, 3) + ', $a =$ ' + fmt(su.a, 3) : '—'], ['у нас: среднеквадратичный контраст $\\delta$ на сетке', su ? fmt(su.rms, 3) : '—'], ['у нас: самая плотная колонка', su ? fmt(maxc(su), 1) + ' средней' : '—'],
        ['счёт', (S && S.done ? 'закончен' : 'идёт') + (S && S.gpu ? ' — видеокарта (WebGL2), 64³' : ' — процессор, 32³' + (pmglError ? ' (WebGL2: ' + pmglError + ')' : ''))]]),
      fx(String.raw`x'' + 2\frac{a'}{a}x' = -\nabla\Phi,\qquad \nabla^2\Phi = \frac{3\mu}{a^3}\,\delta`),
      h('div', { class: 'explain' },
        h('p', null, 'Это та же задача, что у космологов нашего мира: частицы пыли в расширяющемся кубе, сила — из уравнения Пуассона на сетке. Медленная механика у Игана ньютонова, и разница снова только в фоне $a(\\tau)$. Начало — приближение Зельдовича со спектром $P(k) \\propto  1/k$ и срезом вдали от масштаба сетки; в линейном режиме контраст растёт как a — это проверено тестом.'),
        h('p', null, 'В трёх измерениях комки складываются в сеть: блины, нити и узлы. У них мир с пылью и $\\lambda > 0$ поворачивает к сжатию, и сеть продолжает стягиваться до самой особенности; у нас $\\lambda$ замораживает её. Двигайте «момент истории» — это одна и та же доля пути в обоих мирах.')),
      h('p', { class: 'model' }, 'Сетка и частицы $' + pmN() + '^{3}$ (на видеокарте 64, на процессоре 32), облако в ячейке (CIC), шаг 3 % от $a/a\'$, снимки каждые 4 шага. Масштабы меньше двух ячеек не разрешены; столкновений и давления нет.'));
    } else if (st.sub === 'tides') {
      const { out } = tideSeries(p);
      if (out.length) {
        const pick = out[Math.min(out.length - 1, Math.floor(st.when * out.length))], t = { Kt: pick[1], Ks: pick[2] };
        const R = C.sphereRadius(p), pure = !(st.mu > 0) && C.vacuumShape(p) === 'S4';
        kids.push(facts([['момент', '$\\tau =$ ' + fmt(pick[0], 3) + ', $a =$ ' + fmt(pick[3], 3)], ['K для покоящихся (с пылью)', fmt(t.Kt, 4), 'ortho'], ['K для бесконечно быстрых', fmt(t.Ks, 4), 'ok'],
          t.Kt * t.Ks < 0 ? ['без прилива летит частица со скоростью', fmt(Math.sqrt(-t.Kt / t.Ks), 3)] : null,
          pure ? ['параллельный поток сходится в точку через', 'πR/2 = ' + fmt(Math.PI * R / 2, 3)] : null]),
        fx(String.raw`J'' = -K(\theta)\,J,\qquad K(\theta) = \cos^2\theta\,K_{\text{вр}} + \sin^2\theta\,K_{\text{пр}}`, String.raw`K_{\text{вр}} = -\frac{a''}{a} = \frac{\mu}{a^3} + \lambda`, String.raw`K_{\text{пр}} = \frac{k - a'^2}{a^2} = \lambda - \frac{2\mu}{a^3}`),
        h('div', { class: 'explain' },
          h('p', null, 'Иган описывает это так: в мире с пылью и космологической постоянной кривизна положительна в направлении времени и отрицательна в трёх других. Свободно падающие частицы, летящие вместе с пылью, сжимаются, а летящие с бесконечной скоростью относительно неё — расходятся. Между ними есть скорость, при которой прилива нет.'),
          h('p', null, pure ? 'В пустой четырёхсфере кривизна одна во всех плоскостях. Любой параллельный поток частиц сходится в точку через четверть большого круга, а все пути, вышедшие из полюса, снова встречаются на противоположном. Так выглядит судьба вещества у полюсов: оно не исчезает в особенности, а фокусируется и проходит само сквозь себя.'
            : 'Приливы отвечают на вопрос о «полюсах» мира с пылью: у a → 0 кривизна вдоль пыли растёт как μ/a³ — это особенность, и поток пыли сходится в неё. Быстрые относительно пыли частицы, наоборот, разносит: для них «конец мира» выглядит иначе.')));
      }
    } else {
      const A = C.aMax(1, p), life = C.lifetime(1, p), Au = C.aMax(-1, p);
      kids.push(facts([['наибольший размер у них', isFinite(A) ? fmt(A, 4) : '∞', 'ortho'], ['время жизни у них', isFinite(life) ? fmt(life, 4) : '∞', 'ortho'],
        ['у них', endTxt(ho.end)], ['у нас', endTxt(hu.end) + (hu.bounce ? ' (после отскока)' : '')], ['наибольший размер у нас', isFinite(Au) ? fmt(Au, 4) : '∞']]),
      fx(String.raw`\text{у них: } a'^2 = k + \frac{2\mu}{a} - \lambda a^2`, String.raw`\text{у нас: } \dot a^2 = -k + \frac{2\mu}{a} + \lambda a^2`, String.raw`a \to 0:\ a \propto \tau^{2/3}\ \text{— особенность}`),
      h('div', { class: 'explain' },
        h('p', null, 'Пыль — вещество с низкой энтропией: все её мировые линии смотрят примерно в одну сторону. Её плотность растёт как $1/a^{3}$, и у $a = 0$ она бесконечна. Это настоящий Большой взрыв: здесь отказывает сама теория.'),
        h('p', null, 'Иган считает такую картину возможной, но «искусственной и надуманной»: мировые линии всего вещества должны быть выстроены. При $\\lambda > 0$ и $k = 1$ мир с пылью конечен во времени: взрыв, наибольший размер, сжатие. В нашем мире те же числа дают другой ход — сравните серебро.'),
        h('p', null, 'Отсюда связь со стрелой времени: в конечном мире энтропия не может расти «вечно». Если у одного полюса порядок, то к другому она обязана идти навстречу — две стрелы времени встречаются (вкладка «Две стрелы»).')));
    }
    kids.push(h('p', { class: 'model' }, 'Уравнения — из заметок Игана «Riemannian General Relativity [Extra]», раздел о космологии; $G = 1$. Графики — численное решение.'));
    L.right.replaceChildren(...kids);
  }

  return {
    id: 'cosmos', title: 'Космос', hint: 'Форма мира, ось времени, Большой взрыв', el: L.el,
    activate() { sync(); draw(); passport(); },
    redraw() { if (!L.el.hidden) { draw(); passport(); } },
    getState: () => ({ ...st }),
    setState(s) { st = merge(DEF, s); if (!SUBS.includes(st.sub)) st.sub = 'shape'; if (![1, 0, -1].includes(st.k)) st.k = 1; pushControls(); },
    exportCanvas: () => canvas,
    exportSvg: () => { const s = new SvgContext(canvas.width, canvas.height); svgOver = s; try { draw(); } finally { svgOver = null; } draw(); return s.toString(); },
  };
}

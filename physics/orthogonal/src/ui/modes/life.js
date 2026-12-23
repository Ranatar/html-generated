// «Жизнь»: лист, который кормится собственным свечением, и отпечаток события в мирах с разными стрелами.
// Обе модели наши (у Игана — только факты: растения светятся в тёмное небо, чтобы питаться; стрела времени — граничное условие).
import { fx } from '../tex.js';
import { h, seg, slider, facts, fmt } from '../dom.js';
import { instrument, canvasIn, rafThrottle } from '../layout.js';
import { fitCanvas, frame, curve, label } from '../chart.js';
import { themeColors } from '../../render/plane.js';
import { SvgContext } from '../../render/svgctx.js';
import * as Lf from '../../core/life.js';
import * as Fp from '../../core/footprint.js';
import { band, isVisible, nmOfPhi, DEG } from '../../core/light.js';
import { cssOfNm } from '../../core/color.js';
import { merge } from '../state.js';

const DEF = { sub: 'leaf', lph: 45, Td: 1.5, Tn: 0.05, lg: 0.2, x0: 48, t0: 40, fK: 1.2, fc: 0.5, seed: 2 };
const SUBS = ['leaf', 'memory'];
const P = 10, DAYS = 4;
const FP = { L: 96, T: 80, s: 0.02, delta: 1e-9 };

export function createLife(ctx) {
  const L = instrument('life');
  let st = { ...DEF };
  const canvas = canvasIn(L.stage);
  let svgOver = null, raf = 0, t0 = 0;
  const redraw = rafThrottle(() => { draw(); passport(); });
  const changed = () => { cache = null; fcache = null; redraw(); ctx.onState(); };

  const subSeg = seg([['leaf', 'лист, питающийся свечением'], ['memory', 'отпечаток события: память и стрела']], st.sub, (v) => { st.sub = v; sync(); changed(); });
  const mk = (k, label, min, max, step, show) => slider({ label, min, max, step, value: st[k], show: show || ((v) => fmt(v, 2)), onInput: (v) => { st[k] = v; changed(); } });
  const sl = {
    lph: mk('lph', 'Цвет излучения листа: угол φ на окружности дисперсии', 3, 87, 0.5, (v) => fmt(v, 1) + '° (ε = ' + fmt(Math.cos(v * DEG), 3) + ' m_ph)'),
    Td: mk('Td', 'Небо днём: температура света', 0.02, 5, 0.01, (v) => fmt(v, 2)),
    Tn: mk('Tn', 'Небо ночью: температура света', 0.01, 5, 0.01, (v) => fmt(v, 2)),
    lg: mk('lg', 'Расход пищи γ (в долях темпа насоса A)', 0, 3, 0.01, (v) => fmt(v, 2)),
    t0: mk('t0', 'Момент вмешательства t₀', 8, FP.T - 8, 1, (v) => String(v)),
    x0: mk('x0', 'Место вмешательства x₀', 0, FP.L - 1, 1, (v) => String(v)),
    fK: mk('fK', 'Хаотичность K', 0.3, 3, 0.05),
    fc: mk('fc', 'Связь соседей c', 0, 1.5, 0.05),
  };
  const presetBox = h('div', { class: 'presets' });
  const PRE = [
    ['Тёмная ночь, светлый день', { Td: 1.5, Tn: 0.05, lg: 0.2 }],
    ['Белые ночи', { Td: 1.5, Tn: 1.5, lg: 0.2 }],
    ['Вечная ночь', { Td: 0.02, Tn: 0.02, lg: 0.2 }],
    ['Голодный лист: γ > A', { Td: 1.5, Tn: 0.05, lg: 2 }],
    ['Красный свет (почти покой)', { lph: 8 }], ['Бесконечно быстрый свет', { lph: 85 }], ['Лучший цвет', null],
  ];
  for (const [t, p] of PRE) presetBox.append(h('button', { onclick: () => {
    if (p) Object.assign(st, p); else st.lph = Math.acos(Lf.bestEps(1, opts())) / DEG;
    st.lph = Math.round(st.lph * 2) / 2; pushControls(); changed();
  } }, t));
  L.left.append(
    h('h2', null, 'Жизнь'),
    h('p', { class: 'lede' }, 'У Игана растения делают пищу, излучая свет в тёмное ночное небо: рождение света прибавляет веществу энергии. Здесь — наша модель такого листа и опыт о том, в какую сторону времени живое может помнить.'),
    subSeg, sl.lph, sl.Td, sl.Tn, sl.lg, presetBox, sl.t0, sl.x0, sl.fK, sl.fc,
  );
  function pushControls() { for (const k of Object.keys(sl)) sl[k].set(st[k]); subSeg.set(st.sub); }
  function sync() {
    subSeg.set(st.sub);
    const leaf = st.sub === 'leaf';
    for (const k of ['lph', 'Td', 'Tn', 'lg']) sl[k].hidden = !leaf;
    presetBox.hidden = !leaf;
    for (const k of ['t0', 'x0', 'fK', 'fc']) sl[k].hidden = leaf;
    L.note.textContent = leaf
      ? 'Доля «накормленных» насосов листа за четверо суток: золото — ортогональный мир (кормит испускание), серебро — наш (кормит поглощение). Фон — день и ночь. Внизу — суточная пища по цвету излучения. Время — в единицах $1/A$.'
      : 'Слева мир A (порядок в начале истории), справа мир B (порядок в конце). Время идёт вверх. Яркость — насколько история с вмешательством в точке ★ отличается от истории без него (логарифм). Справа от каждой карты — грубая энтропия.';
    if (!raf && !L.el.hidden) { t0 = performance.now(); raf = requestAnimationFrame(loop); }
  }
  function loop() { if (L.el.hidden) { raf = 0; return; } if (st.sub === 'leaf') draw(); raf = requestAnimationFrame(loop); }

  const opts = () => ({ eps: Math.cos(st.lph * DEG), Tday: st.Td, Tnight: st.Tn, gamma: st.lg, A0: 1, P, dayFrac: 0.5 });
  let cache = null;
  function leafData() {
    if (!cache) {
      const o = opts();
      const spec = (sg) => { const a = []; for (let i = 1; i <= 60; i++) { const e = i / 61; a.push([e, Lf.dailyFood(sg, { ...o, eps: e, days: 3 })]); } return a; };
      cache = { o, A: Lf.leafHistory(1, { ...o, days: DAYS }), U: Lf.leafHistory(-1, { ...o, days: DAYS }), sA: spec(1), sU: spec(-1), fA: Lf.dailyFood(1, o), fU: Lf.dailyFood(-1, o) };
    }
    return cache;
  }
  let fcache = null;
  function fpData() {
    if (!fcache) {
      const o = { ...FP, K: st.fK, c: st.fc, seed: st.seed, t0: st.t0, x0: st.x0 };
      const A = Fp.footprint(1, o), B = Fp.footprint(-1, o);
      fcache = { o, A, B, sA: Fp.sides(A, o), sB: Fp.sides(B, o) };
    }
    return fcache;
  }
  const colorOfPhi = (phi) => { const b = band(10 * DEG); return isVisible(phi, b) ? cssOfNm(nmOfPhi(phi, b)) : null; };

  function drawLeaf(g, T, W, H) {
    const d = leafData(), split = W * 0.64;
    const box = { x: 60, y: 30, w: split - 80, h: H * 0.5 - 40 };
    const tEnd = DAYS * P;
    // день и ночь
    const X = (t) => box.x + t / tEnd * box.w;
    for (let i = 0; i < d.A.ts.length; i += 10) { if (d.A.day[i] > 0.5) { g.fillStyle = T.grid; g.fillRect(X(d.A.ts[i]), box.y, box.w / d.A.ts.length * 10 + 1, box.h); } }
    const fr = frame(g, T, box, [0, tEnd], [0, 1], 'время (сутки по ' + P + ')', 'доля накормленных насосов f', [[0, '0'], [P, '1'], [2 * P, '2'], [3 * P, '3'], [4 * P, '4']], [[0, '0'], [0.5, '0,5'], [1, '1']]);
    const pts = (hh) => Array.from(hh.ts, (t, i) => [fr.X(t), fr.Y(hh.f[i])]);
    curve(g, pts(d.U), T.ours, 2); curve(g, pts(d.A), T.ortho, 2.4);
    label(g, T, 'полосы — день', box.x + 6, box.y + 14, T.dim);
    // бегущее время
    const tNow = ((performance.now() - t0) / 1000 * 2) % tEnd;
    g.strokeStyle = T.accent; g.lineWidth = 1; g.beginPath(); g.moveTo(fr.X(tNow), box.y); g.lineTo(fr.X(tNow), box.y + box.h); g.stroke();
    // спектр пользы
    const sb = { x: 60, y: H * 0.5 + 40, w: split - 80, h: H * 0.5 - 90 };
    const mx = Math.max(...d.sA.map((p) => p[1]), ...d.sU.map((p) => p[1]), 1e-9);
    const sf = frame(g, T, sb, [0, 1], [0, mx * 1.1], 'ε = ħω/m_ph  (1 — медленный красный край, 0 — бесконечно быстрый свет)', 'пища за сутки на насос', [[0, '0'], [0.25, '¼'], [0.5, '½'], [Math.SQRT1_2, '1/√2'], [1, '1']], []);
    curve(g, d.sU.map(([e, v]) => [sf.X(e), sf.Y(v)]), T.ours, 1.8); curve(g, d.sA.map(([e, v]) => [sf.X(e), sf.Y(v)]), T.ortho, 2.2);
    const e = d.o.eps;
    g.strokeStyle = T.accent; g.beginPath(); g.moveTo(sf.X(e), sb.y); g.lineTo(sf.X(e), sb.y + sb.h); g.stroke();
    // сцена: небо, лист, уходящий свет
    const sx = split + 10, sw = W - split - 30, sy = 30, sh = H - 60;
    const k = Math.floor(tNow / (d.A.ts[1] - d.A.ts[0])), day = d.A.day[Math.min(k, d.A.day.length - 1)];
    const sky = Lf.skyT(tNow, d.o).T, n = Lf.occupation(e, sky);
    g.fillStyle = T.draft ? (day > 0.5 ? '#e9e4d2' : '#cfd3dc') : (day > 0.5 ? '#2a3550' : '#05070f');
    g.fillRect(sx, sy, sw, sh * 0.7);
    g.fillStyle = T.draft ? '#d9cfae' : '#1b1a12'; g.fillRect(sx, sy + sh * 0.7, sw, sh * 0.3);
    if (day > 0.5) { g.fillStyle = T.draft ? '#c9a227' : '#f2d27a'; g.beginPath(); g.arc(sx + sw * 0.8, sy + sh * 0.12, 16, 0, 2 * Math.PI); g.fill(); }
    else for (let i = 0; i < 30; i++) { g.fillStyle = T.dim; g.fillRect(sx + (i * 73 % 97) / 97 * sw, sy + (i * 41 % 89) / 89 * sh * 0.6, 1.5, 1.5); }
    const lx = sx + sw / 2, ly = sy + sh * 0.7;
    const fA = d.A.f[Math.min(k, d.A.f.length - 1)], fU = d.U.f[Math.min(k, d.U.f.length - 1)];
    const lc = colorOfPhi(st.lph * DEG) || T.accent;
    // лист: заливка — запас пищи у них
    g.fillStyle = T.draft ? '#7a8f4a' : '#3d5a2c'; g.beginPath(); g.ellipse(lx, ly - 30, 60, 22, -0.25, 0, 2 * Math.PI); g.fill();
    g.fillStyle = T.ortho; g.globalAlpha = 0.25 + 0.6 * fA; g.beginPath(); g.ellipse(lx, ly - 30, 60 * fA, 22 * fA, -0.25, 0, 2 * Math.PI); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = T.ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx, ly - 18); g.stroke();
    // фотоны: чистый поток испускания у них A·g(ε)·[(n+1)(1−f) − n·f]
    const net = Lf.modeDensity(1, e) * ((n + 1) * (1 - fA) - n * fA);
    const count = Math.max(0, Math.min(40, Math.round(net * 30)));
    const ph = performance.now() / 1000;
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + ((i * 0.618) % 1 - 0.5) * 2.2, r = ((ph * 0.6 + i * 0.37) % 1) * sh * 0.6;
      g.fillStyle = lc; g.beginPath(); g.arc(lx + Math.cos(a) * r, ly - 30 + Math.sin(a) * r, 2.2, 0, 2 * Math.PI); g.fill();
    }
    label(g, T, day > 0.5 ? 'день' : 'ночь', sx + 8, sy + 18, T.draft ? T.ink : '#ddd');
    label(g, T, 'запас у них ' + fmt(fA, 2) + ', у нас ' + fmt(fU, 2), sx + 8, sy + sh * 0.7 + 22, T.ortho);
    label(g, T, 'заселённость неба n = ' + fmt(n, 3), sx + 8, sy + sh * 0.7 + 42, T.dim);
    label(g, T, 'точки — свет, уходящий из листа (у них)', sx + 8, sy + sh * 0.7 + 62, T.dim);
  }

  function heat(g, T, map, o, box, col) {
    const off = document.createElement('canvas'); off.width = o.L; off.height = o.T + 1;
    const c = off.getContext('2d'), im = c.createImageData(o.L, o.T + 1);
    const rgb = (s) => {
      s = s.trim();
      if (s[0] === '#') { const x = s.length === 4 ? s.slice(1).split('').map((c) => c + c).join('') : s.slice(1, 7); return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16)); }
      const m = s.match(/\d+(\.\d+)?/g); return m ? m.slice(0, 3).map(Number) : [128, 128, 128];
    };
    const bg = rgb(getComputedStyle(document.body).getPropertyValue('--board')), fg = rgb(col);
    for (let t = 0; t <= o.T; t++) for (let i = 0; i < o.L; i++) {
      const v = Math.max(0, Math.min(1, (map[t * o.L + i] + 12) / 12)), j = 4 * ((o.T - t) * o.L + i);
      for (let k = 0; k < 3; k++) im.data[j + k] = bg[k] + (fg[k] - bg[k]) * v;
      im.data[j + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    g.imageSmoothingEnabled = false; g.drawImage(off, box.x, box.y, box.w, box.h); g.imageSmoothingEnabled = true;
    g.strokeStyle = T.axis; g.lineWidth = 1; g.strokeRect(box.x, box.y, box.w, box.h);
  }
  function drawMemory(g, T, W, H) {
    const d = fpData(), o = d.o;
    const pw = (W - 120) / 2 - 70, ph = H - 90;
    [[d.A, 'мир A: порядок в начале', T.ortho, 40], [d.B, 'мир B: порядок в конце', T.ours, 40 + pw + 130]].forEach(([fp, name, col, x]) => {
      const box = { x, y: 40, w: pw, h: ph };
      heat(g, T, fp.map, o, box, col);
      label(g, T, name, x, 28, col);
      const ex = box.x + (o.x0 + 0.5) / o.L * box.w, ey = box.y + box.h - (o.t0 + 0.5) / (o.T + 1) * box.h;
      g.fillStyle = T.accent; g.font = '18px serif'; g.fillText('★', ex - 7, ey + 6);
      g.strokeStyle = T.accent; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(box.x, ey); g.lineTo(box.x + box.w, ey); g.stroke(); g.setLineDash([]);
      label(g, T, 'время ↑', x - 4, box.y + box.h + 18, T.dim); label(g, T, 'узлы →', x + box.w - 44, box.y + box.h + 18, T.dim);
      // энтропия
      const sx = box.x + box.w + 12, sw = 46;
      g.strokeStyle = T.axis; g.strokeRect(sx, box.y, sw, box.h);
      curve(g, Array.from(fp.S, (s, t) => [sx + s * sw, box.y + box.h - (t + 0.5) / (o.T + 1) * box.h]), col, 1.8);
      label(g, T, 'S', sx + sw / 2 - 4, box.y - 4, T.dim);
    });
  }

  function draw() {
    const { g, W, H } = fitCanvas(canvas, svgOver), T = themeColors();
    g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
    if (st.sub === 'leaf') drawLeaf(g, T, W, H); else drawMemory(g, T, W, H);
  }

  function passport() {
    const kids = [h('h2', null, 'Паспорт')];
    if (st.sub === 'leaf') {
      const d = leafData(), o = d.o, nN = Lf.occupation(o.eps, o.Tnight), nD = Lf.occupation(o.eps, o.Tday);
      const best = Lf.bestEps(1, o);
      kids.push(facts([
        ['цвет: $\\varepsilon = \\cos\\varphi$', fmt(o.eps, 3) + ' $m_{\\text{ph}}$'],
        ['плотность световых мод у них $g(\\varepsilon)$', fmt(Lf.modeDensity(1, o.eps), 3)],
        ['запас ночью / днём у них (без расхода)', fmt(Lf.steady(1, o.eps, nN), 3) + ' / ' + fmt(Lf.steady(1, o.eps, nD), 3), 'ortho'],
        ['запас ночью / днём у нас (без расхода)', fmt(Lf.steady(-1, o.eps, nN), 3) + ' / ' + fmt(Lf.steady(-1, o.eps, nD), 3), 'ours'],
        ['пища за сутки у них', fmt(d.fA, 4), 'ortho'], ['пища за сутки у нас', fmt(d.fU, 4), 'ours'],
        ['лучший цвет у них при этом небе', 'ε = ' + fmt(best, 3) + ' (φ = ' + fmt(Math.acos(best) / DEG, 1) + '°)'],
        ['яркое небо', st.lg > 1 ? 'помогает: голодный лист кормит вынужденное испускание' : 'мешает: тянет запас к ½'],
      ]),
      fx(String.raw`\text{у них: } \dot f = A\,g(\varepsilon)\,[(n+1)(1-f) - n f] - \gamma f`, String.raw`\text{у нас: } \dot f = A\,g(\varepsilon)\,[n(1-f) - (n+1) f] - \gamma f`, String.raw`n = \frac{1}{e^{\varepsilon/T_{\text{неба}}}-1},\quad g(\varepsilon) = 2\varepsilon\sqrt{1-\varepsilon^2}`),
      h('div', { class: 'explain' },
        h('p', null, 'Насос листа переходит из «пусто» в «запасено» на $\\varepsilon$. У нас его поднимает поглощённый свет — растение ловит солнце и ночью только тратит. У них поднимает испускание: свет, рождаясь, прибавляет веществу энергии. Поэтому лист ортогонального мира кормится ночью, а днём, когда небо полно света той же частоты, поглощение отнимает запас.'),
        h('p', null, 'Без расхода запас приходит к равновесию с небом: $f/(1 - f) = (n + 1)/n = e^{\\varepsilon/T}$. Это и есть отрицательная температура вещества: верхнее состояние заселено гуще нижнего. Холодное тёмное небо даёт $f \\to 1$, сколь угодно яркое — только ½.'),
        h('p', null, 'Цвет решает дважды: пища с одного фотона — $\\varepsilon$, а темп — плотность световых мод $g(\\varepsilon)$, которая у них обращается в нуль на обоих краях спектра: у медленного красного и у бесконечно быстрого света. Если насос быстр и лист почти всегда сыт, решает $\\varepsilon$ — выгоден свет у красного края. Если насос не поспевает за расходом, пища $\\propto  \\varepsilon\\, g(\\varepsilon) \\propto  \\varepsilon^{2}\\sqrt{1 - \\varepsilon^{2}}$ с максимумом при $\\varepsilon = \\sqrt{2/3}$. Лучший цвет всегда между этими пределами: медленнее синего, но не у самого края — там свету некуда родиться.'),
        h('p', null, 'Яркое небо ускоряет обмен: вынужденное испускание растёт с $n$ так же, как поглощение. Если лист тратит быстрее, чем насос успевает ($\\gamma > A$), это выгодно, и свет неба его подкармливает; если медленнее — вредно.')),
      h('p', { class: 'model' }, 'Модель наша: два уровня, коэффициенты Эйнштейна, небо — фотонный газ при $T > 0$ (эссе, § 22). Плотность мод $g$ — из спектра чёрного тела Игана; у нас для сравнения $g \\propto \\varepsilon^{2}$, нормировки разные, сравнивать стоит форму, а не числа. У Игана только факт: растения светятся в ночное небо, чтобы питаться.'));
    } else {
      const d = fpData();
      kids.push(facts([
        ['мир A: след до события / после', d.sA.before + ' / ' + d.sA.after, 'ortho'],
        ['мир B: след до события / после', d.sB.before + ' / ' + d.sB.after, 'ours'],
        ['энтропия A в начале → в конце', fmt(d.A.S[0], 2) + ' → ' + fmt(d.A.S[FP.T], 2), 'ortho'],
        ['энтропия B в начале → в конце', fmt(d.B.S[0], 2) + ' → ' + fmt(d.B.S[FP.T], 2), 'ours'],
        ['вмешательство', 'δp = 10⁻⁹ в узле ' + st.x0 + ' при t = ' + st.t0],
      ]),
      fx(String.raw`p'_i = p_i + F_i(q),\quad q'_i = q_i + p'_i`, String.raw`2\pi F_i = K\sin 2\pi q_i + c\!\sum_{j=i\pm1}\!\sin 2\pi(q_j-q_i)`),
      h('div', { class: 'explain' },
        h('p', null, 'Динамика одна и та же в обе стороны времени, и она хаотична. Стрелу задаёт только граница: мир A упорядочен в начале истории, мир B — в конце. Историю каждого мира считают от того конца, где задан порядок.'),
        h('p', null, 'Малое вмешательство оставляет след только с одной стороны: у A — после события, у B — до него по нашим часам. Это сторона, где энтропия мира больше, то есть «потом» этого мира. Существо мира B может помнить событие, которое для нас ещё не случилось, и не может помнить того, что для нас уже было.'),
        h('p', null, 'Память — не свойство времени, а свойство следа: запись о событии лежит там, куда расходится влияние, а влияние расходится от упорядоченной границы. Поэтому вопрос «помнит ли он будущее» не имеет смысла без вопроса «чья стрела».')),
      h('p', { class: 'model' }, 'Модель наша: решётка из ' + FP.L + ' связанных стандартных отображений, ' + FP.T + ' шагов. Миры здесь не взаимодействуют — каково им вместе, показывает «Две стрелы». След — разность двух историй с вмешательством и без, порог заметности $10^{-6}$.'));
    }
    L.right.replaceChildren(...kids);
  }

  return {
    id: 'life', title: 'Жизнь', hint: 'Лист, кормящийся свечением; память и стрела', el: L.el,
    activate() { sync(); draw(); passport(); },
    deactivate() { cancelAnimationFrame(raf); raf = 0; },
    redraw() { if (!L.el.hidden) { draw(); passport(); } },
    getState: () => ({ ...st }),
    setState(s) { st = merge(DEF, s); if (!SUBS.includes(st.sub)) st.sub = 'leaf'; cache = fcache = null; pushControls(); },
    exportCanvas: () => canvas,
    exportSvg: () => { const s = new SvgContext(canvas.width, canvas.height); svgOver = s; try { draw(); } finally { svgOver = null; } draw(); return s.toString(); },
  };
}

// «Космос»: однородный мир Игана — форма четырёхмерия, выбор оси времени, пыль и Большой взрыв.
import { h, seg, slider, facts, fmt } from '../dom.js';
import { instrument, canvasIn, rafThrottle } from '../layout.js';
import { themeColors } from '../../render/plane.js';
import { SvgContext } from '../../render/svgctx.js';
import { fitCanvas, frame, curve, label } from '../chart.js';
import * as C from '../../core/cosmos.js';
import { merge } from '../state.js';

const DEF = { sub: 'shape', k: 1, mu: 0.3, lam: 0.25, rh: 0, pole: 0 };
const SHAPE = { S4: 'четырёхсфера S⁴', R4: 'плоское четырёхмерие R⁴', H4: 'гиперболическое четырёхмерие H⁴' };

export function createCosmos(ctx) {
  const L = instrument('cosmos');
  let st = { ...DEF };
  const canvas = canvasIn(L.stage);
  let svgOver = null;
  const redraw = rafThrottle(() => { draw(); passport(); });
  const changed = () => { redraw(); ctx.onState(); };

  const subSeg = seg([['shape', 'форма и ось времени'], ['dust', 'пыль и Большой взрыв']], st.sub, (v) => { st.sub = v; sync(); changed(); });
  const kSeg = seg([['1', 'k = +1'], ['0', 'k = 0'], ['-1', 'k = −1']], String(st.k), (v) => { st.k = Number(v); changed(); });
  const sl = {
    lam: slider({ label: 'Космологическая постоянная λ = Λ/3', min: -0.5, max: 1, step: 0.005, value: st.lam, show: (v) => fmt(v, 3), onInput: (v) => { st.lam = v; changed(); } }),
    rh: slider({ label: 'Изотропное вещество (8π/3)ρ_h', min: 0, max: 1, step: 0.005, value: st.rh, show: (v) => fmt(v, 3), onInput: (v) => { st.rh = v; changed(); } }),
    mu: slider({ label: 'Выстроенная пыль μ = (4π/3)ρ₀', min: 0, max: 1.5, step: 0.005, value: st.mu, show: (v) => fmt(v, 3), onInput: (v) => { st.mu = v; changed(); } }),
    pole: slider({ label: 'Где выбран «полюс» — ось времени', min: -90, max: 90, step: 1, value: st.pole, show: (v) => fmt(v, 0) + '°', onInput: (v) => { st.pole = v; changed(); } }),
  };
  const presetBox = h('div', { class: 'presets' });
  const PRE = [
    ['Четырёхсфера', { sub: 'shape', lam: 0.25, rh: 0 }],
    ['Вещество гасит λ: плоско', { sub: 'shape', lam: 0.25, rh: 0.25 }],
    ['Гиперболический мир', { sub: 'shape', lam: 0, rh: 0.2 }],
    ['Пыль: взрыв и сжатие', { sub: 'dust', k: 1, mu: 0.3, lam: 0.25 }],
    ['Пыль без λ: вечный разлёт', { sub: 'dust', k: 1, mu: 0.3, lam: 0 }],
  ];
  for (const [t, p] of PRE) presetBox.append(h('button', { onclick: () => { st = { ...st, ...p }; pushControls(); sync(); changed(); } }, t));
  L.left.append(
    h('h2', null, 'Космос'),
    h('p', { class: 'lede' }, 'Однородный мир: ds² = dτ² + a(τ)²·dΣ². У Игана уравнение Фридмана то же, что у нас, но знаки при кривизне k и при Λ обратные: a′² = k + (8π/3)ρa² − (Λ/3)a².'),
    subSeg, presetBox, kSeg, sl.lam, sl.rh, sl.mu, sl.pole,
  );
  function pushControls() { subSeg.set(st.sub); kSeg.set(String(st.k)); for (const k of Object.keys(sl)) sl[k].set(st[k]); }

  const params = () => (st.sub === 'shape' ? { k: 1, mu: 0, lam: st.lam, rh: st.rh } : { k: st.k, mu: st.mu, lam: st.lam, rh: 0 });

  function sync() {
    subSeg.set(st.sub);
    const shape = st.sub === 'shape';
    kSeg.hidden = shape; sl.mu.hidden = shape; sl.rh.hidden = !shape; sl.pole.hidden = !shape;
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

  function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function passport() {
    const p = params(), kids = [h('h2', null, 'Паспорт')];
    const ho = C.history(1, p, { tauMax: 40, aCap: 50 }), hu = C.history(-1, p, { tauMax: 40, aCap: 50 });
    const endTxt = (e) => ({ crunch: 'сжимается обратно в точку', open: 'расширяется без предела', time: 'не кончается за 40 единиц τ', none: 'не существует при таких числах' }[e]);
    if (st.sub === 'shape') {
      const sh = C.vacuumShape(p), R = C.sphereRadius(p);
      kids.push(facts([['8π/3·ρ_h − λ', fmt(st.rh - st.lam, 3)], ['форма четырёхмерия', SHAPE[sh], 'ortho'],
        sh === 'S4' ? ['радиус R', fmt(R, 3)] : null, sh === 'S4' ? ['от полюса до полюса', 'πR = ' + fmt(Math.PI * R, 3)] : null,
        ['наш мир при тех же числах', endTxt(hu.end) + (hu.bounce ? ' (после отскока)' : '')]]),
      h('div', { class: 'formula' }, 'a′² = 1 − K²a²,  K² = λ − (8π/3)ρ_h\nS⁴: a = R·sin(τ/R)   R⁴: a = τ   H⁴: a = R·sh(τ/R)'),
      h('div', { class: 'explain' },
        h('p', null, 'Если мировые линии вещества смотрят во все стороны (вещество с высокой энтропией), оно не выделяет никакого направления, а его плотность постоянна — оно действует как космологическая постоянная с обратным знаком. Тогда весь мир — однородное четырёхмерие: сфера, плоскость или гиперболическое пространство.'),
        h('p', null, 'Точка a = 0 — не событие творения, а полюс системы координат: так сходятся к полюсу круги широты. Поверните ось ползунком — «начало времени» переедет в другую точку, а мир останется тем же. Иган поэтому пишет, что Большого взрыва, вероятно, нет.'),
        sh === 'S4' ? h('p', null, 'Четырёхсфера получается только при достаточно большой положительной Λ (у Игана это большая отрицательная энергия вакуума). Мир конечен во всех четырёх направлениях: у него нет ни края, ни первого мгновения.') : null));
    } else {
      const A = C.aMax(1, p), life = C.lifetime(1, p), Au = C.aMax(-1, p);
      kids.push(facts([['наибольший размер у них', isFinite(A) ? fmt(A, 4) : '∞', 'ortho'], ['время жизни у них', isFinite(life) ? fmt(life, 4) : '∞', 'ortho'],
        ['у них', endTxt(ho.end)], ['у нас', endTxt(hu.end) + (hu.bounce ? ' (после отскока)' : '')], ['наибольший размер у нас', isFinite(Au) ? fmt(Au, 4) : '∞']]),
      h('div', { class: 'formula' }, 'у них: a′² = k + 2μ/a − λa²\nу нас: ȧ² = −k + 2μ/a + λa²\nу a → 0: a ∝ τ^{2/3} — особенность'),
      h('div', { class: 'explain' },
        h('p', null, 'Пыль — вещество с низкой энтропией: все её мировые линии смотрят примерно в одну сторону. Её плотность растёт как 1/a³, и у a = 0 она бесконечна. Это настоящий Большой взрыв: здесь отказывает сама теория.'),
        h('p', null, 'Иган считает такую картину возможной, но «искусственной и надуманной»: мировые линии всего вещества должны быть выстроены. При λ > 0 и k = 1 мир с пылью конечен во времени: взрыв, наибольший размер, сжатие. В нашем мире те же числа дают другой ход — сравните серебро.'),
        h('p', null, 'Отсюда связь со стрелой времени: в конечном мире энтропия не может расти «вечно». Если у одного полюса порядок, то к другому она обязана идти навстречу — две стрелы времени встречаются (вкладка «Две стрелы»).')));
    }
    kids.push(h('p', { class: 'model' }, 'Уравнения — из заметок Игана «Riemannian General Relativity [Extra]», раздел о космологии; G = 1. Графики — численное решение.'));
    L.right.replaceChildren(...kids);
  }

  return {
    id: 'cosmos', title: 'Космос', hint: 'Форма мира, ось времени, Большой взрыв', el: L.el,
    activate() { sync(); draw(); passport(); },
    redraw() { if (!L.el.hidden) { draw(); passport(); } },
    getState: () => ({ ...st }),
    setState(s) { st = merge(DEF, s); if (!['shape', 'dust'].includes(st.sub)) st.sub = 'shape'; if (![1, 0, -1].includes(st.k)) st.k = 1; pushControls(); },
    exportCanvas: () => canvas,
    exportSvg: () => { const s = new SvgContext(canvas.width, canvas.height); svgOver = s; try { draw(); } finally { svgOver = null; } draw(); return s.toString(); },
  };
}

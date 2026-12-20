// «Свет»: окружность дисперсии (κ, ν), плоская волна в плоскости (t, x), волновой пакет, доплер как поворот.
import { h, seg, slider, facts, fmt, deg, dial } from '../dom.js';
import { instrument, rafThrottle } from '../layout.js';
import { themeColors } from '../../render/plane.js';
import { band, ray, isVisible, nmOfPhi, dopplerRay, DEG, emissionWeight } from '../../core/light.js';
import { displayRgbOfNm, cssOfNm, toByte } from '../../core/color.js';
import { merge } from '../state.js';
import { SvgContext, joinSvg } from '../../render/svgctx.js';
import { getGL, gpuAllowed, markGpuBroken, gpuBrokenReason } from '../../render/gl.js';
import { createPacketGL } from '../../render/packetgl.js';

const DEF = { sub: 'ray', ph: 45, w: 10, a: 0, sp: 1 };

export function createLight(ctx) {
  const L = instrument('light');
  let st = { ...DEF };
  const split = h('div', { class: 'split' });
  const cc = h('canvas'), wc = h('canvas');
  split.append(h('div', null, cc), h('div', null, wc));
  L.stage.append(split);
  const redraw = rafThrottle(draw);
  let dragging = false;
  const over = new Map(); // подмена контекста на время SVG-экспорта

  const subSeg = seg([['ray', 'луч'], ['packet', 'пакет'], ['doppler', 'доплер']], st.sub, (v) => { st.sub = v; changed(); });
  const phSl = slider({ label: 'Угол луча $\\varphi$ на окружности', min: 0.5, max: 89.5, step: 0.1, value: st.ph, show: (v) => fmt(v, 1) + '°', onInput: (v) => { st.ph = v; changed(); } });
  const wSl = slider({ label: 'Ширина видимой полосы ±', min: 2, max: 30, step: 0.5, value: st.w, show: (v) => fmt(v, 1) + '°', onInput: (v) => { st.w = v; changed(); },
    hint: 'Видимый свет — дуга вокруг синего (45°, скорость 1). По умолчанию ±10°: красный v ≈ 0,70, фиолетовый v ≈ 1,43.' });
  const aSl = slider({ label: 'Наблюдатель: угол мировой линии', min: -120, max: 120, step: 0.5, value: st.a, show: (v) => fmt(v, 1) + '°', onInput: (v) => { st.a = v; changed(); } });
  const spSl = slider({ label: 'Пакет: ширина спектра', min: 0.2, max: 3, step: 0.05, value: st.sp, show: (v) => '×' + fmt(v, 2), onInput: (v) => { st.sp = v; changed(); } });
  L.left.append(
    h('h2', null, 'Свет без единой скорости'),
    h('p', { class: 'lede' }, 'Плоская волна этого мира задаётся точкой на окружности $\\kappa^{2} + \\nu^{2} = 1$: $\\kappa$ — пространственная частота, $\\nu$ — временна́я. Скорость пакета — тангенс угла точки: $v = \\kappa/\\nu$. Свет идёт вдоль своего волнового вектора, как тело вдоль мировой линии.'),
    subSeg, phSl, wSl, aSl, spSl,
  );

  function changed() {
    aSl.hidden = st.sub !== 'doppler'; spSl.hidden = st.sub !== 'packet';
    subSeg.set(st.sub); redraw(); passport(); if (!dragging) ctx.onState();
  }

  // ── окружность ──
  function fitCanvas(c) {
    const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    const g = over.get(c) || c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { g, W, H, dpr };
  }
  const geo = () => {
    const r = cc.getBoundingClientRect();
    const full = st.sub === 'doppler';
    const R = full ? Math.min(r.width * 0.36, r.height * 0.36) : Math.min(r.width * 0.66, r.height * 0.62);
    return full ? { cx: r.width * 0.5, cy: r.height * 0.5, R } : { cx: r.width * 0.16, cy: r.height * 0.5 + R * 0.5, R };
  };

  function drawCircle() {
    const { g, W, H } = fitCanvas(cc), T = themeColors();
    g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
    const { cx, cy, R } = geo(), b = band(st.w * DEG);
    g.strokeStyle = T.axis; g.lineWidth = 1;
    g.beginPath(); g.moveTo(cx - R * 1.15, cy); g.lineTo(cx + R * 1.2, cy); g.moveTo(cx, cy + R * 1.15); g.lineTo(cx, cy - R * 1.2); g.stroke();
    g.fillStyle = T.dim; g.font = 'italic 14px Spectral, serif';
    g.fillText('κ — простр. частота', cx + R * 0.45, cy + 18); g.fillText('ν — врем. частота', cx + 8, cy - R * 1.12 - 14);
    // окружность: видимая дуга — спектром
    g.lineWidth = 2; g.strokeStyle = T.dim; g.setLineDash([3, 4]);
    g.beginPath(); g.arc(cx, cy, R, 0, 2 * Math.PI); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < 300; i++) {
      const p0 = i / 300 * Math.PI / 2, p1 = (i + 1) / 300 * Math.PI / 2;
      const mid = (p0 + p1) / 2;
      g.strokeStyle = isVisible(mid, b) ? cssOfNm(nmOfPhi(mid, b)) : T.ortho;
      g.lineWidth = isVisible(mid, b) ? 7 : 2.5;
      g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2 + p0, -Math.PI / 2 + p1); g.stroke();
    }
    g.fillStyle = T.dim; g.font = '12.5px Spectral, serif';
    g.fillText('инфракрасный предел: v = 0', cx + 6, cy - R - 8);
    g.textAlign = 'right'; g.fillText('фиолетовый предел: v = ∞', cx + R - 6, cy - 8); g.textAlign = 'left';
    const point = (phi, col, big) => {
      const x = cx + R * Math.sin(phi), y = cy - R * Math.cos(phi);
      g.strokeStyle = col; g.lineWidth = big ? 2 : 1.4;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.stroke();
      // тангенс: проекция на касательную ν = 1 — сама скорость
      g.beginPath(); g.arc(x, y, big ? 7 : 5, 0, 2 * Math.PI); g.fillStyle = col; g.fill();
      return [x, y];
    };
    const phi = st.ph * DEG;
    const col = isVisible(phi, b) ? cssOfNm(nmOfPhi(phi, b)) : T.ink;
    // линия «скорость = тангенс»: касательная ν = 1
    g.strokeStyle = T.grid; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, cy - R); g.lineTo(cx + R * 2, cy - R); g.stroke();
    const tv = Math.tan(phi);
    if (tv < 2) { g.setLineDash([2, 3]); g.strokeStyle = col; g.beginPath(); g.moveTo(cx + R * Math.sin(phi), cy - R * Math.cos(phi)); g.lineTo(cx + R * tv, cy - R); g.stroke(); g.setLineDash([]);
      g.fillStyle = col; g.fillText('v = ' + fmt(tv, 2), cx + R * tv + 4, cy - R - 4); }
    point(phi, col, true);
    if (st.sub === 'doppler') {
      // поворот всей окружности на −a; точка уходит по окружности
      const d = dopplerRay(phi, st.a * DEG);
      const q = d.psi;
      const x = cx + R * Math.sin(q), y = cy - R * Math.cos(q);
      const c2 = d.kind === 'normal' && isVisible(d.phi, b) ? cssOfNm(nmOfPhi(d.phi, b)) : d.kind === 'reversed' ? T.warn : T.ink;
      g.strokeStyle = c2; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.stroke(); g.setLineDash([]);
      g.beginPath(); g.arc(x, y, 7, 0, 2 * Math.PI); g.strokeStyle = c2; g.lineWidth = 2.5; g.stroke();
      g.fillStyle = c2; g.fillText('у наблюдателя', x + 10, y + 4);
      g.strokeStyle = T.accent; g.lineWidth = 1.2;
      g.beginPath(); g.arc(cx, cy, R * 0.28, -Math.PI / 2 + phi, -Math.PI / 2 + q, q < phi); g.stroke();
    }
  }

  // ── волна в плоскости (t, x) ──
  // На видеокарте — в полном разрешении, на процессоре — в половинном (61 гармоника на пиксель дорога).
  let img = null, pgl = null, pglTried = false, pglError = '';
  function getPgl() {
    if (pgl && !gpuAllowed()) pgl = null;
    if (pglTried) return pgl;
    pglTried = true;
    if (!gpuAllowed()) return null;
    try { const g = getGL(document.createElement('canvas')); if (g) pgl = createPacketGL(g); } catch (e) { pgl = null; pglError = String(e.message || e).slice(0, 120); }
    return pgl;
  }
  function drawWave() {
    const { g, W, H, dpr } = fitCanvas(wc), T = themeColors();
    const b = band(st.w * DEG);
    // масштаб: 1 единица = s пикселей; начало в центре снизу
    const s = Math.min(W, H) / 9;
    const ox = st.sub === 'doppler' ? W * 0.5 : W * 0.12, oy = st.sub === 'doppler' ? H * 0.55 : H * 0.88;
    const lw = Math.max(1, Math.round(W / 2)), lh = Math.max(1, Math.round(H / 2)); // половинное разрешение
    if (!img || img.width !== lw || img.height !== lh) img = new ImageData(lw, lh);
    const data = img.data;
    const bg = T.draft ? [251, 249, 242] : [7, 9, 20];
    const phi0 = st.ph * DEG;
    let comps;
    if (st.sub === 'packet') {
      comps = [];
      const n = 61, half = 10 * DEG * st.sp;
      for (let j = 0; j < n; j++) {
        const ph = phi0 + (j / (n - 1) - 0.5) * 2 * half;
        if (ph <= 0.001 || ph >= Math.PI / 2 - 0.001) continue;
        const r = ray(ph), gw = Math.exp(-0.5 * ((ph - phi0) / (half / 2.2)) ** 2);
        const rgb = isVisible(ph, b) ? displayRgbOfNm(nmOfPhi(ph, b)) : [0.55, 0.55, 0.55];
        comps.push({ k: 2 * Math.PI * r.kappa * 2.5, n: 2 * Math.PI * r.nu * 2.5, g: gw, rgb });
      }
    } else {
      let ph = phi0;
      if (st.sub === 'doppler') { const d = dopplerRay(phi0, st.a * DEG); ph = d.psi; }
      const rgb0 = (() => { const p = Math.min(Math.abs(ph), Math.PI - Math.abs(ph)); return isVisible(p, b) ? displayRgbOfNm(nmOfPhi(p, b)) : [0.6, 0.6, 0.6]; })();
      comps = [{ k: 2 * Math.PI * Math.sin(ph) * 1.2, n: 2 * Math.PI * Math.cos(ph) * 1.2, g: 1, rgb: rgb0 }];
    }
    const sum = comps.reduce((a, c) => a + c.g, 0) || 1;
    const gp = over.has(wc) ? null : getPgl();
    let onGpu = false;
    if (gp) {
      try {
        const cv = gp.render({ Wd: Math.round(W * dpr), Hd: Math.round(H * dpr), dpr, ox, oy, s, comps, packet: st.sub === 'packet', draft: T.draft, bg: bg.map((v) => v / 255) });
        if (cv.getContext('webgl2').isContextLost()) throw new Error('контекст WebGL2 потерян');
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cv, 0, 0, W * dpr, H * dpr); g.restore(); onGpu = true;
      } catch (e) { markGpuBroken(e); pgl = null; pglError = gpuBrokenReason(); }
    }
    if (!onGpu) {
    for (let py = 0; py < lh; py++) {
      const t = (oy - (py + 0.5) * 2) / s;
      for (let px = 0; px < lw; px++) {
        const x = ((px + 0.5) * 2 - ox) / s;
        let r = 0, gg = 0, bb = 0;
        if (st.sub === 'packet') {
          // огибающая по каналам: |Σ g·rgb·e^{i(κx+νt)}| — фазы гребней видны внутри
          let rr = 0, ri = 0, gr = 0, gi = 0, br = 0, bi = 0, wr = 0;
          for (const c of comps) {
            const ph = c.k * x + c.n * t, co = Math.cos(ph), si = Math.sin(ph);
            rr += c.g * c.rgb[0] * co; ri += c.g * c.rgb[0] * si;
            gr += c.g * c.rgb[1] * co; gi += c.g * c.rgb[1] * si;
            br += c.g * c.rgb[2] * co; bi += c.g * c.rgb[2] * si;
            wr += c.g * co;
          }
          const crest = 0.6 + 0.4 * Math.sign(wr) * Math.min(1, Math.abs(wr) / sum * 3);
          const dimPast = t < 0 ? 0.35 : 1;
          r = Math.hypot(rr, ri) / sum * 1.3 * crest * dimPast; gg = Math.hypot(gr, gi) / sum * 1.3 * crest * dimPast; bb = Math.hypot(br, bi) / sum * 1.3 * crest * dimPast;
        } else {
          const c = comps[0], v = 0.5 + 0.5 * Math.cos(c.k * x + c.n * t);
          r = c.rgb[0] * v * 0.6; gg = c.rgb[1] * v * 0.6; bb = c.rgb[2] * v * 0.6;
        }
        const k = (py * lw + px) * 4;
        if (T.draft) { data[k] = 255 - toByte(Math.min(1, gg * 0.5 + bb * 0.5)); data[k + 1] = 255 - toByte(Math.min(1, r * 0.5 + bb * 0.5)); data[k + 2] = 255 - toByte(Math.min(1, r * 0.5 + gg * 0.5)); }
        else { data[k] = Math.max(bg[0], toByte(Math.min(1, r))); data[k + 1] = Math.max(bg[1], toByte(Math.min(1, gg))); data[k + 2] = Math.max(bg[2], toByte(Math.min(1, bb))); }
        data[k + 3] = 255;
      }
    }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    const tmp = document.createElement('canvas'); tmp.width = lw; tmp.height = lh; tmp.getContext('2d').putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true; g.drawImage(tmp, 0, 0, W * dpr, H * dpr); g.restore();
    }
    // оси и мировая линия пакета
    g.strokeStyle = T.axis; g.lineWidth = 1; g.beginPath(); g.moveTo(0, oy); g.lineTo(W, oy); g.moveTo(ox, 0); g.lineTo(ox, H); g.stroke();
    g.fillStyle = T.dim; g.font = 'italic 14px Spectral, serif'; g.fillText(st.sub === 'doppler' ? 't′ наблюдателя' : 't', ox + 6, 16); g.fillText(st.sub === 'doppler' ? 'x′' : 'x', W - 16, oy - 6);
    let ph = phi0; if (st.sub === 'doppler') ph = dopplerRay(phi0, st.a * DEG).psi;
    g.strokeStyle = T.accent; g.lineWidth = 1.6; g.setLineDash([7, 5]);
    g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + Math.sin(ph) * s * 20, oy - Math.cos(ph) * s * 20); g.stroke(); g.setLineDash([]);
    g.fillStyle = T.accent; g.font = '13px Spectral, serif';
    g.fillText('мировая линия пакета', ox + Math.sin(ph) * s * 3.2 + 8, oy - Math.cos(ph) * s * 3.2);
  }

  function draw() { drawCircle(); drawWave(); }

  // перетаскивание точки на окружности
  cc.addEventListener('pointerdown', (e) => { dragging = true; cc.setPointerCapture(e.pointerId); moveTo(e); });
  cc.addEventListener('pointermove', (e) => { if (dragging) moveTo(e); });
  const up = () => { if (dragging) { dragging = false; ctx.onState(); } };
  cc.addEventListener('pointerup', up); cc.addEventListener('pointercancel', up);
  function moveTo(e) {
    const r = cc.getBoundingClientRect(), { cx, cy } = geo();
    const x = e.clientX - r.left - cx, y = cy - (e.clientY - r.top);
    let phi = Math.atan2(x, y) / DEG;
    phi = Math.max(0.5, Math.min(89.5, phi));
    st.ph = phi; phSl.set(phi); changed();
  }

  function passport() {
    const b = band(st.w * DEG), phi = st.ph * DEG, r = ray(phi);
    const vis = isVisible(phi, b);
    const kids = [h('h2', null, 'Паспорт луча'),
      facts([
        ['угол $\\varphi$', deg(phi)],
        ['скорость пакета $v = \\operatorname{tg} \\varphi$', fmt(r.v, 3), 'ortho'],
        ['длина волны $\\lambda = 1/\\kappa$', fmt(r.lambda, 3)],
        ['период $1/\\nu$', fmt(r.period, 3)],
        ['энергия (доля массы фотона)', fmt(r.E, 3)],
        ['цвет', vis ? h('span', { style: { color: cssOfNm(nmOfPhi(phi, b)) } }, '■ ' + fmt(nmOfPhi(phi, b), 0) + ' нм нашей шкалы') : (phi < b.red ? 'инфракрасный (медленнее красного)' : 'ультрафиолет (быстрее фиолетового)')],
      ])];
    if (st.sub === 'doppler') {
      const d = dopplerRay(phi, st.a * DEG);
      kids.push(h('h3', null, 'У наблюдателя'),
        facts([['угол наблюдателя', deg(st.a * DEG)], ['угол луча', deg(d.psi)],
          ['скорость луча', h('span', null, fmt(d.v, 3), ' ', d.dir < 0 ? '(навстречу)' : '(вдогонку)')],
          ['цвет', d.kind === 'normal' && isVisible(d.phi, b) ? h('span', { style: { color: cssOfNm(nmOfPhi(d.phi, b)) } }, '■ ' + fmt(nmOfPhi(d.phi, b), 0) + ' нм') : d.kind === 'normal' ? 'вне видимой полосы' : '—']]),
        d.kind !== 'normal' ? h('p', null, h('span', { class: 'tag ' + (d.kind === 'infinite' ? 'inf' : 'rev') }, d.kind === 'infinite' ? 'для этого наблюдателя луч бесконечно быстр' : 'луч идёт из будущего наблюдателя: испускание и поглощение поменялись ролями')) : null,
        h('p', { class: 'explain' }, 'Смена отсчёта поворачивает волновой вектор: точка едет по той же окружности. Поэтому доплер меняет у света сразу и цвет, и скорость. Догоняющий наблюдатель видит свет медленнее и краснее, встречный — быстрее и синее.'));
    }
    if (st.sub === 'packet') kids.push(facts([['счёт', getPgl() ? 'видеокарта (WebGL2), полное разрешение' : 'процессор, половинное разрешение' + (pglError ? ' (WebGL2: ' + pglError + ')' : '')]]));
    if (st.sub === 'packet') kids.push(h('p', { class: 'explain' }, 'Пакет из 61 плоской волны. Каждая доля спектра идёт со своей скоростью: красная медленнее, фиолетовая быстрее, и пакет расплывается веером. В евклидовом пространстве-времени расплывание пакета — то же, что дифракция пучка: пакет — это луч в плоскости (t, x), и чем уже его спектр, тем дольше он держится узким. Гребни внутри бегут назад, навстречу пакету: фазовая скорость противоположна групповой. Прошлое (t < 0) притемнено.'));
    else kids.push(h('p', { class: 'explain' }, 'Гребни волны в плоскости (t, x) перпендикулярны мировой линии пакета: в евклидовой геометрии волновой вектор и направление распространения — одна прямая. Сами гребни смещаются назад, со скоростью $\\nu/\\kappa = 1/v$.'));
    // таблица цветов
    const tbl = h('table', { class: 'compare' }, h('tr', null, h('th', null, 'цвет'), h('th', null, 'φ'), h('th', null, 'v'), h('th', null, 'λ')));
    for (const nm of [700, 620, 580, 530, 470, 420, 400]) {
      const p = b.red + (700 - nm) / 300 * (b.violet - b.red), rr = ray(p);
      tbl.append(h('tr', null, h('td', { style: { color: cssOfNm(nm) } }, '■ ' + nm), h('td', null, deg(p)), h('td', null, fmt(rr.v, 3)), h('td', null, fmt(rr.lambda, 3))));
    }
    kids.push(h('h3', null, 'Пределы окружности'), h('table', { class: 'compare' },
      h('tr', null, h('th', null, ''), h('th', null, '$\\varphi \\to  0^\\circ$'), h('th', null, '$\\varphi = 45^\\circ$'), h('th', null, '$\\varphi \\to  90^\\circ$')),
      h('tr', null, h('th', null, 'скорость'), h('td', null, '0'), h('td', null, '1'), h('td', null, '∞')),
      h('tr', null, h('th', null, 'длина волны'), h('td', null, '∞'), h('td', null, '√2'), h('td', null, '1 (наименьшая)')),
      h('tr', null, h('th', null, 'временна́я частота'), h('td', null, '1 (наибольшая)'), h('td', null, '1/√2'), h('td', null, '0')),
      h('tr', null, h('th', null, 'энергия'), h('td', null, 'вся масса'), h('td', null, '0,707'), h('td', null, '0')),
      h('tr', null, h('th', null, 'название'), h('td', null, 'инфракрасный предел'), h('td', null, 'синий'), h('td', null, 'фиолетовый предел'))));
    kids.push(h('h3', null, 'Видимая полоса'), tbl,
      h('p', { class: 'model' }, 'Нанометры — условная привязка к нашей шкале цветов: у ортогонального мира свои единицы. Спектр излучения в других режимах — модель.'));
    L.right.replaceChildren(...kids);
  }

  return {
    id: 'light', title: 'Свет', hint: 'Окружность дисперсии, пакет, доплер', el: L.el,
    activate() { changed(); },
    redraw() { if (!L.el.hidden) { draw(); passport(); } },
    getState: () => ({ ...st }),
    setState(s) { st = merge(DEF, s); if (!['ray', 'packet', 'doppler'].includes(st.sub)) st.sub = 'ray'; phSl.set(st.ph); wSl.set(st.w); aSl.set(st.a); spSl.set(st.sp); },
    exportSvg: () => {
      const a = new SvgContext(cc.width, cc.height), b = new SvgContext(wc.width, wc.height);
      over.set(cc, a); over.set(wc, b);
      try { draw(); } finally { over.clear(); }
      draw();
      return joinSvg([a, b]);
    },
    exportCanvas: () => { const c = document.createElement('canvas'); c.width = cc.width + wc.width; c.height = Math.max(cc.height, wc.height); const g = c.getContext('2d'); g.drawImage(cc, 0, 0); g.drawImage(wc, cc.width, 0); return c; },
  };
}

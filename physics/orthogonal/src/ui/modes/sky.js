// «Небо»: звёздное небо ортогонального мира. Каждая точка — решение задачи о пересечении мировой линии
// источника со световым конусом наблюдателя для своей длины волны. Цветовые следы, двойные изображения,
// зеркальные полосы ортогональных тел — следствия, а не нарисованные эффекты.
import { h, seg, slider, facts, fmt, check } from '../dom.js';
import { instrument, canvasIn, rafThrottle } from '../layout.js';
import { themeColors } from '../../render/plane.js';
import { makeSky, boostSources, samples, traceSky, rasterize, tonemap, project } from '../../core/sky.js';
import { transverseSpeedFromTrail } from '../../core/optics.js';
import { DEG, nmOfPhi } from '../../core/light.js';
import { cssOfNm } from '../../core/color.js';
import { merge } from '../state.js';

const DEF = { n: 1500, vs: 0.15, hb: 0, par: true, a: 0, w: 10, ex: 0, pj: 'eq', fov: 100, seed: 7, pr: 'calm' };

export function createSky(ctx) {
  const L = instrument('sky');
  let st = { ...DEF };
  const canvas = canvasIn(L.stage);
  let sources = null, srcKey = '', threads = [], buf = null, img = null, view = null, picked = null, smp = null;
  // Пока ползунки тянут — грубый проход (меньше длин волн), через 200 мс покоя — полный.
  let fast = false, fineTimer = 0;
  const full = rafThrottle(() => { fast = false; compute(); paint(); passport(); });
  const redraw = rafThrottle(() => {
    compute(); paint(); passport();
    if (fast) { clearTimeout(fineTimer); fineTimer = setTimeout(full, 200); }
  });
  const quick = () => { fast = true; redraw(); };

  const PRESETS = {
    calm: ['Спокойное небо', { n: 1500, vs: 0.15, hb: 0, a: 0 }],
    fast: ['Быстрые звёзды', { n: 1200, vs: 0.6, hb: 0, a: 0 }],
    swarm: ['Рой ортогональных тел', { n: 900, vs: 0.12, hb: 7, par: true, a: 0 }],
    accel: ['Наблюдатель разгоняется', { n: 1500, vs: 0.12, hb: 0, a: 55 }],
  };
  const presetBox = h('div', { class: 'presets' });
  for (const [id, [title, p]] of Object.entries(PRESETS)) presetBox.append(h('button', { 'data-p': id, onclick: () => { Object.assign(st, p); st.pr = id; syncUi(); redraw(); ctx.onState(); } }, title));
  const nSl = slider({ label: 'Звёзд', min: 100, max: 4000, step: 50, value: st.n, show: (v) => String(v), onInput: (v) => { st.n = v; st.pr = ''; quick(); ctx.onState(); } });
  const vsSl = slider({ label: 'Разброс поперечных скоростей', min: 0, max: 1.5, step: 0.01, value: st.vs, show: (v) => fmt(v, 2), onInput: (v) => { st.vs = v; st.pr = ''; quick(); ctx.onState(); } });
  const hbSl = slider({ label: 'Ортогональных тел', min: 0, max: 12, step: 1, value: st.hb, show: (v) => String(v), onInput: (v) => { st.hb = v; st.pr = ''; quick(); ctx.onState(); } });
  const parChk = check('летят одним направлением', st.par, (v) => { st.par = v; redraw(); ctx.onState(); });
  const aSl = slider({ label: 'Наблюдатель: угол мировой линии (вперёд — центр кадра)', min: 0, max: 89.9, step: 0.1, value: st.a, show: (v) => fmt(v, 1) + '° · v = ' + fmt(Math.tan(v * DEG), 2), onInput: (v) => { st.a = v; st.pr = ''; quick(); ctx.onState(); } });
  const wSl = slider({ label: 'Ширина видимой полосы ±', min: 2, max: 30, step: 0.5, value: st.w, show: (v) => fmt(v, 1) + '°', onInput: (v) => { st.w = v; quick(); ctx.onState(); } });
  const exSl = slider({ label: 'Выдержка', min: -3, max: 3, step: 0.05, value: st.ex, show: (v) => '×' + fmt(Math.pow(10, v), 2), onInput: (v) => { st.ex = v; paint(); ctx.onState(); } });
  const pjSeg = seg([['eq', 'всё небо'], ['persp', 'вперёд']], st.pj, (v) => { st.pj = v; redraw(); ctx.onState(); });
  const seedBtn = h('button', { class: 'btn small', onclick: () => { st.seed = (st.seed * 7919 + 13) % 100000; redraw(); ctx.onState(); } }, '⟳ другое небо');
  L.left.append(
    h('h2', null, 'Небо'),
    h('p', { class: 'lede' }, 'Красный свет медленнее фиолетового и приходит от более раннего положения звезды. Движущаяся вбок звезда растягивается в спектр — цветовой след; его угол измеряет её скорость.'),
    presetBox, nSl, vsSl, hbSl, parChk, aSl, wSl, exSl, h('div', { class: 'row' }, pjSeg, seedBtn),
  );
  L.note.textContent = 'Щёлкните по звезде или полосе — справа её паспорт. Положения и цвета вычислены; яркости — модель (спектр × 1/r²).';

  function syncUi() {
    nSl.set(st.n); vsSl.set(st.vs); hbSl.set(st.hb); parChk.set(st.par); aSl.set(st.a); wSl.set(st.w); exSl.set(st.ex); pjSeg.set(st.pj);
    for (const b of presetBox.children) b.classList.toggle('on', b.dataset.p === st.pr);
  }

  function geometry() {
    const r = canvas.getBoundingClientRect();
    const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
    let w = W, hgt = H;
    if (st.pj === 'eq') { if (W / H > 2) w = H * 2; else hgt = W / 2; }
    return { W, H, w: Math.round(w), h: Math.round(hgt), ox: Math.round((W - w) / 2), oy: Math.round((H - hgt) / 2) };
  }

  function compute() {
    const key = [st.n, st.vs, st.hb, st.par, st.seed].join('|');
    if (key !== srcKey) {
      sources = makeSky({ stars: st.n, rMin: 3, rMax: 60, vSpread: st.vs, bodies: st.hb, parallel: st.par, seed: st.seed });
      srcKey = key;
    }
    smp = samples(st.w * DEG, fast ? 20 : 48);
    const boosted = boostSources(sources, st.a * DEG, [0, 0, 1]);
    threads = traceSky(boosted, smp);
    view = geometry();
  }

  function paint() {
    if (!view) return;
    const { W, H, w, h: hh, ox, oy } = view;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const g = canvas.getContext('2d'), T = themeColors();
    g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
    if (!buf || buf.length !== w * hh * 3) buf = new Float32Array(w * hh * 3);
    rasterize(threads, w, hh, st.pj, st.fov * DEG, 40 * Math.pow(10, st.ex), buf);
    if (!img || img.width !== w || img.height !== hh) img = new ImageData(w, hh);
    tonemap(buf, img.data, 1);
    if (T.draft) {
      // на бумаге свет рисуется чернилами того же оттенка: бумага смешивается с цветом в меру яркости
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const m = Math.max(d[i], d[i + 1], d[i + 2]) / 255;
        if (m <= 0) { d[i] = 251; d[i + 1] = 249; d[i + 2] = 242; continue; }
        const k = Math.min(1, m * 1.3);
        for (let c = 0; c < 3; c++) d[i + c] = [251, 249, 242][c] * (1 - k) + (d[i + c] / m) * 0.8 * k;
      }
    }
    g.putImageData(img, ox, oy);
    // сетка координат неба
    g.strokeStyle = T.grid; g.lineWidth = 1; g.globalAlpha = 0.35;
    if (st.pj === 'eq') {
      g.beginPath();
      for (let k = 0; k <= 12; k++) { const x = ox + w * k / 12; g.moveTo(x, oy); g.lineTo(x, oy + hh); }
      for (let k = 0; k <= 6; k++) { const y = oy + hh * k / 6; g.moveTo(ox, y); g.lineTo(ox + w, y); }
      g.stroke();
      g.globalAlpha = 1; g.fillStyle = T.dim; g.font = '12px Spectral, serif';
      g.fillText('вперёд', ox + w / 2 + 4, oy + hh / 2 - 4); g.fillText('назад', ox + 4, oy + hh / 2 - 4);
    }
    g.globalAlpha = 1;
    if (picked) {
      g.strokeStyle = T.accent; g.lineWidth = 1.5;
      for (const th of threads) if (th.src === picked.src || th.src.id === picked.src.id) for (const p of [th.pts[0], th.pts[th.pts.length - 1]]) {
        const P = project(p.e.dir, st.pj, w, hh, st.fov * DEG); if (!P) continue;
        g.beginPath(); g.arc(ox + P[0], oy + P[1], 9, 0, 2 * Math.PI); g.stroke();
      }
    }
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!view) return;
    const r = canvas.getBoundingClientRect();
    const px = e.clientX - r.left - view.ox, py = e.clientY - r.top - view.oy;
    let best = null, bd = 12;
    for (const th of threads) for (const p of th.pts) {
      const P = project(p.e.dir, st.pj, view.w, view.h, st.fov * DEG); if (!P) continue;
      const d = Math.hypot(P[0] - px, P[1] - py);
      if (d < bd) { bd = d; best = th; }
    }
    picked = best; paint(); passport();
  });

  function srcPassport(src) {
    const th = threads.filter((t) => t.src.id === src.id);
    const imgs = th.length;
    const kids = [h('h3', null, src.kind === 'body' ? 'Ортогональное тело (Hurtler)' : 'Звезда №' + (src.id + 1))];
    const rows = [['изображений', String(imgs)]];
    if (src.kind === 'star') {
      rows.push(['расстояние', fmt(src.r, 2) + ' св. г.'], ['поперечная скорость', fmt(src.vt, 3), 'ortho']);
      if (th[0] && th[0].pts.length > 1 && st.a === 0) {
        const p0 = th[0].pts[0], p1 = th[0].pts[th[0].pts.length - 1];
        const ang = Math.acos(Math.max(-1, Math.min(1, p0.e.dir[0] * p1.e.dir[0] + p0.e.dir[1] * p1.e.dir[1] + p0.e.dir[2] * p1.e.dir[2])));
        const est = transverseSpeedFromTrail(ang, p0.sm.v, p1.sm.v);
        rows.push(['длина следа', fmt(ang / DEG, 3) + '°'], ['скорость по следу', fmt(est, 3)]);
      }
    } else {
      rows.push(['ближайшее расстояние', fmt(src.dist, 2)], ['наше время его жизни', 't₀ = ' + fmt(src.t0, 2)],
        ['тёмный центр: не доходят v <', fmt(src.dist / Math.abs(src.t0), 3)]);
    }
    kids.push(facts(rows));
    for (const [k, t] of th.entries()) {
      const a = t.pts[0], b = t.pts[t.pts.length - 1];
      kids.push(h('p', { class: 'explain' }, (imgs > 1 ? `Изображение ${k + 1}: ` : ''),
        h('span', { style: { color: cssOfNm(a.sm.nm) } }, '■'), ` свет испущен при t = ${fmt(a.e.t, 2)}, `,
        h('span', { style: { color: cssOfNm(b.sm.nm) } }, '■'), ` при t = ${fmt(b.e.t, 2)}`));
    }
    kids.push(miniDiagram(src));
    if (src.kind === 'body') kids.push(h('p', { class: 'explain' }, 'Его мировая линия перпендикулярна нашей оси времени: вся его история уместилась в одно наше мгновение t₀. До нас доходят только цвета, достаточно быстрые, чтобы покрыть расстояние за |t₀|; медленные застревают — отсюда тёмная середина. Справа и слева от неё изображения зеркальны.'));
    else if (st.a === 0) kids.push(h('p', { class: 'explain' }, 'Угол между красным и фиолетовым концами α ≈ v⊥·(1/v_кр − 1/v_фиол) — от расстояния не зависит. Так в ортогональном мире меряют скорости звёзд, не зная расстояний.'));
    return kids;
  }

  function miniDiagram(src) {
    const c = h('canvas', { width: 600, height: 360, style: { width: '100%', height: '180px', border: '1px solid var(--line)', borderRadius: '8px', background: 'var(--board)' } });
    const g = c.getContext('2d'), T = themeColors();
    // проекция на плоскость (t, u), где u — положение вдоль направления движения источника
    const U = src.U, sp = Math.hypot(U[1], U[2], U[3]) || 1, n = [U[1] / sp, U[2] / sp, U[3] / sp];
    const th = threads.filter((t) => t.src.id === src.id);
    const evs = th.flatMap((t) => t.pts);
    let t0 = -1, t1 = 1, u0 = -1, u1 = 1;
    const pr = (X) => [X[0], X[1] * n[0] + X[2] * n[1] + X[3] * n[2]];
    for (const p of evs) { const [t, u] = pr([p.e.t, p.e.x, p.e.y, p.e.z]); t0 = Math.min(t0, t); t1 = Math.max(t1, t); u0 = Math.min(u0, u); u1 = Math.max(u1, u); }
    const [ts, us] = pr(src.X0); t0 = Math.min(t0, ts); t1 = Math.max(t1, ts); u0 = Math.min(u0, us); u1 = Math.max(u1, us);
    const pad = 0.15, sx = 600 / ((u1 - u0) * (1 + 2 * pad) || 1), sy = 360 / ((t1 - t0) * (1 + 2 * pad) || 1), s = Math.min(sx, sy);
    const cxp = 300 - (u0 + u1) / 2 * s, cyp = 180 + (t0 + t1) / 2 * s;
    const X = (u) => cxp + u * s, Y = (t) => cyp - t * s;
    g.strokeStyle = T.axis; g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(600, Y(0)); g.moveTo(X(0), 0); g.lineTo(X(0), 360); g.stroke();
    g.strokeStyle = T.ortho; g.lineWidth = 3; g.beginPath();
    for (let k = -1; k <= 1; k += 2) { const L2 = 1e4; const a = pr([src.X0[0] + U[0] * L2 * k, src.X0[1] + U[1] * L2 * k, src.X0[2] + U[2] * L2 * k, src.X0[3] + U[3] * L2 * k]); if (k < 0) g.moveTo(X(a[1]), Y(a[0])); else g.lineTo(X(a[1]), Y(a[0])); }
    g.stroke();
    for (const p of evs) { const [t, u] = pr([p.e.t, p.e.x, p.e.y, p.e.z]); g.fillStyle = cssOfNm(p.sm.nm); g.beginPath(); g.arc(X(u), Y(t), 5, 0, 2 * Math.PI); g.fill();
      g.strokeStyle = cssOfNm(p.sm.nm, 0.25); g.lineWidth = 1; g.beginPath(); g.moveTo(X(u), Y(t)); g.lineTo(X(0), Y(0)); g.stroke(); }
    g.fillStyle = T.ink; g.beginPath(); g.arc(X(0), Y(0), 6, 0, 2 * Math.PI); g.fill();
    g.font = '22px Spectral, serif'; g.fillText('наблюдатель', X(0) + 10, Y(0) - 10);
    return h('div', null, c, h('div', { class: 'lede' }, 'Мировая линия источника в проекции на плоскость (t, направление его движения): цветные точки — события испускания, лучи к наблюдателю.'));
  }

  function passport() {
    const bodies = threads.filter((t) => t.src.kind === 'body');
    const doubles = new Set(); const seen = new Map();
    for (const t of threads) { seen.set(t.src.id, (seen.get(t.src.id) || 0) + 1); if (seen.get(t.src.id) > 1) doubles.add(t.src.id); }
    const kids = [h('h2', null, 'Паспорт неба'),
      facts([['источников', String(sources ? sources.length : 0)], ['нитей-изображений', String(threads.length)],
        ['источников с двумя изображениями', String(doubles.size)],
        ['скорость наблюдателя', fmt(Math.tan(st.a * DEG), 3), 'ortho'],
        ['красный край', 'v = ' + fmt(smp ? smp.list[0].v : 0, 3)], ['фиолетовый край', 'v = ' + fmt(smp ? smp.list[smp.list.length - 1].v : 0, 3)]])];
    if (picked) kids.push(...srcPassport(picked.src));
    else kids.push(h('div', { class: 'explain' },
      h('p', null, st.a > 0 ? 'Наблюдатель летит вперёд (к центру кадра). Переход в его отсчёт — поворот всей сцены в четырёхмерном евклидовом пространстве: аберрация и доплер получаются сами, без отдельных формул. При большой скорости источники позади начинают давать второе изображение, а цвета перестраиваются.'
        : 'Каждая звезда — не точка, а короткий спектр: красный конец там, где звезда была давно, фиолетовый — где недавно.'),
      bodies.length ? h('p', null, 'Яркие зеркальные полосы — ортогональные тела. У Игана это Hurtlers: камни, летящие относительно нас с бесконечной скоростью.') : null,
      h('p', { class: 'model' }, 'Модель: спектр излучения sin²2φ, яркость ∝ 1/r². Положения, цвета и число изображений — расчёт.')));
    L.right.replaceChildren(...kids);
  }

  return {
    id: 'sky', title: 'Небо', hint: 'Цветовые следы и ортогональные тела', el: L.el,
    activate() { syncUi(); redraw(); },
    redraw() { if (!L.el.hidden) redraw(); },
    getState: () => ({ ...st }),
    setState(s) { st = merge(DEF, s); if (!['eq', 'persp'].includes(st.pj)) st.pj = 'eq'; picked = null; syncUi(); },
    exportCanvas: () => canvas,
  };
}

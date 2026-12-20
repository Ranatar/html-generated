// «Небо»: звёздное небо ортогонального мира. Каждая точка — решение задачи о пересечении мировой линии
// источника со световым конусом наблюдателя для своей длины волны. Цветовые следы, двойные изображения,
// зеркальные полосы ортогональных тел — следствия, а не нарисованные эффекты.
// Кадр считает рабочий поток (если он недоступен — та же функция на странице).
import { tn } from '../tex.js';
import { h, seg, slider, facts, fmt, check, toast } from '../dom.js';
import { instrument, canvasIn, rafThrottle } from '../layout.js';
import { themeColors } from '../../render/plane.js';
import { makeSky, boostSources, samples, traceSky, tonemap, project, renderSky, rng } from '../../core/sky.js';
import { transverseSpeedFromTrail } from '../../core/optics.js';
import { DEG } from '../../core/light.js';
import { cssOfNm } from '../../core/color.js';
import { merge } from '../state.js';
import { getGL, gpuAllowed, markGpuBroken, gpuBrokenReason } from '../../render/gl.js';
import { createSkyGL } from '../../render/skygl.js';

/* global __SKY_WORKER_SRC__ */
const DEF = { n: 1500, vs: 0.15, hb: 0, rv: 0, bg: 0.45, par: true, a: 0, w: 10, ex: 0, pj: 'eq', fov: 100, seed: 7, pr: 'calm' };
const RIDDLE_DT = 20; // лет между двумя снимками в загадке

export function createSky(ctx) {
  const L = instrument('sky');
  let st = { ...DEF };
  const canvas = canvasIn(L.stage);
  let frame = null, view = null, picked = null, img = null, fast = false, fineTimer = 0;
  let localCache = {}, localSources = null, localKey = '';
  let riddle = null;

  // ── видеокарта: всё небо считается в шейдерах; рабочий поток тогда нужен только для выбора щелчком и сводки ──
  let gpu = null, gpuTried = false, gpuError = '';
  function getGpu() {
    if (gpu && !gpuAllowed()) { gpu = null; gpuError = gpuBrokenReason(); }
    if (gpuTried) return gpu;
    gpuTried = true;
    if (!gpuAllowed() || st.gpu === false) return null;
    try { const c = document.createElement('canvas'); const g = getGL(c); if (g) gpu = createSkyGL(g); } catch (e) { gpu = null; gpuError = String(e.message || e).slice(0, 120); }
    return gpu;
  }

  // ── рабочий поток ──
  let worker = null, workerFailed = false, seq = 0, busy = false, pending = null;
  function getWorker() {
    if (worker || workerFailed) return worker;
    try {
      const src = typeof __SKY_WORKER_SRC__ !== 'undefined' ? __SKY_WORKER_SRC__ : '';
      if (!src || typeof Worker === 'undefined') { workerFailed = true; return null; }
      worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      worker.onmessage = (e) => { busy = false; if (e.data.seq >= seq - 0) accept(e.data); if (pending) { const p = pending; pending = null; send(p); } };
      worker.onerror = () => { workerFailed = true; worker = null; busy = false; request(); };
    } catch (e) { workerFailed = true; worker = null; }
    return worker;
  }
  function params() {
    view = geometry();
    return { n: st.n, vs: st.vs, hb: st.hb, rev: st.rv, par: st.par, seed: st.seed, a: st.a * DEG, halfWidth: st.w * DEG, fast,
      w: view.w, h: view.h, pj: st.pj, fov: st.fov * DEG };
  }
  function send(p) {
    const w = getWorker();
    if (!w) { accept({ seq: ++seq, ...renderSky(p, localCache) }); return; }
    if (busy) { pending = p; return; }
    busy = true; w.postMessage({ seq: ++seq, p });
  }
  function request() { send(params()); }
  function accept(r) { frame = { ...r, w: view.w, h: view.h, pj: st.pj, fov: st.fov }; paint(); passport(); }

  let workerTimer = 0;
  const redraw = rafThrottle(() => {
    if (getGpu()) { view = geometry(); paint(); clearTimeout(workerTimer); workerTimer = setTimeout(() => { fast = true; request(); }, 250); }
    else request();
  });
  const quick = () => {
    if (getGpu()) { redraw(); return; }
    fast = true; redraw(); clearTimeout(fineTimer); fineTimer = setTimeout(() => { fast = false; request(); }, 220);
  };

  const PRESETS = {
    calm: ['Спокойное небо', { n: 1500, vs: 0.15, hb: 0, rv: 0, a: 0 }],
    fast: ['Быстрые звёзды', { n: 1200, vs: 0.6, hb: 0, rv: 0, a: 0 }],
    swarm: ['Рой ортогональных тел', { n: 900, vs: 0.12, hb: 7, rv: 0, par: true, a: 0 }],
    accel: ['Наблюдатель разгоняется', { n: 1500, vs: 0.12, hb: 0, rv: 0, a: 55 }],
    rev: ['Обращённые звёзды', { n: 600, vs: 0.25, hb: 0, rv: 250, a: 0 }],
  };
  const presetBox = h('div', { class: 'presets' });
  for (const [id, [title, p]] of Object.entries(PRESETS)) presetBox.append(h('button', { 'data-p': id, onclick: () => { Object.assign(st, p); st.pr = id; riddle = null; syncUi(); redraw(); ctx.onState(); } }, title));
  const nSl = slider({ label: 'Звёзд', min: 100, max: 4000, step: 50, value: st.n, show: (v) => String(v), onInput: (v) => { st.n = v; st.pr = ''; riddle = null; quick(); ctx.onState(); } });
  const vsSl = slider({ label: 'Разброс поперечных скоростей', min: 0, max: 1.5, step: 0.01, value: st.vs, show: (v) => fmt(v, 2), onInput: (v) => { st.vs = v; st.pr = ''; riddle = null; quick(); ctx.onState(); } });
  const hbSl = slider({ label: 'Ортогональных тел', min: 0, max: 12, step: 1, value: st.hb, show: (v) => String(v), onInput: (v) => { st.hb = v; st.pr = ''; quick(); ctx.onState(); } });
  const rvSl = slider({ label: 'Обращённых звёзд', min: 0, max: 800, step: 10, value: st.rv, show: (v) => String(v), onInput: (v) => { st.rv = v; st.pr = ''; riddle = null; quick(); ctx.onState(); },
    hint: 'Их стрела времени противоположна нашей: на подсвеченном небе они видны провалами.' });
  const bgSl = slider({ label: 'Подсветка неба (для провалов)', min: 0, max: 1, step: 0.01, value: st.bg, show: (v) => fmt(v, 2), onInput: (v) => { st.bg = v; paint(); ctx.onState(); } });
  const parChk = check('летят одним направлением', st.par, (v) => { st.par = v; redraw(); ctx.onState(); });
  const aSl = slider({ label: 'Наблюдатель: угол мировой линии (вперёд — центр кадра)', min: 0, max: 89.9, step: 0.1, value: st.a, show: (v) => fmt(v, 1) + '° · v = ' + fmt(Math.tan(v * DEG), 2), onInput: (v) => { st.a = v; st.pr = ''; if (v) riddle = null; quick(); ctx.onState(); } });
  const wSl = slider({ label: 'Ширина видимой полосы ±', min: 2, max: 30, step: 0.5, value: st.w, show: (v) => fmt(v, 1) + '°', onInput: (v) => { st.w = v; quick(); ctx.onState(); } });
  const exSl = slider({ label: 'Выдержка', min: -3, max: 3, step: 0.05, value: st.ex, show: (v) => '×' + fmt(Math.pow(10, v), 2), onInput: (v) => { st.ex = v; paint(); ctx.onState(); } });
  const fovSl = slider({ label: 'Поле зрения', min: 30, max: 160, step: 1, value: st.fov, show: (v) => fmt(v, 0) + '°', onInput: (v) => { st.fov = v; quick(); ctx.onState(); } });
  const pjSeg = seg([['eq', 'всё небо'], ['persp', 'вперёд']], st.pj, (v) => { st.pj = v; fovSl.hidden = v !== 'persp'; redraw(); ctx.onState(); });
  const seedBtn = h('button', { class: 'btn small', onclick: () => { st.seed = (st.seed * 7919 + 13) % 100000; riddle = null; redraw(); ctx.onState(); } }, '⟳ другое небо');
  const riddleBtn = h('button', { class: 'btn', onclick: () => newRiddle() }, '? Загадка: скорость и расстояние');
  L.left.append(
    h('h2', null, 'Небо'),
    h('p', { class: 'lede' }, 'Красный свет медленнее фиолетового и приходит от более раннего положения звезды. Движущаяся вбок звезда растягивается в спектр — цветовой след; его угол измеряет её скорость.'),
    presetBox, nSl, vsSl, hbSl, parChk, rvSl, bgSl, aSl, wSl, exSl, h('div', { class: 'row' }, pjSeg, seedBtn), fovSl,
    h('h3', null, 'Загадка'), riddleBtn,
  );
  L.note.textContent = 'Щёлкните по звезде или полосе — справа её паспорт. Положения и цвета вычислены; яркости — модель (спектр × якобиан / r²).';

  function syncUi() {
    nSl.set(st.n); vsSl.set(st.vs); hbSl.set(st.hb); rvSl.set(st.rv); bgSl.set(st.bg); bgSl.hidden = !st.rv; parChk.set(st.par); aSl.set(st.a); wSl.set(st.w); exSl.set(st.ex); pjSeg.set(st.pj); fovSl.set(st.fov);
    fovSl.hidden = st.pj !== 'persp';
    for (const b of presetBox.children) b.classList.toggle('on', b.dataset.p === st.pr);
  }

  function geometry() {
    const r = canvas.getBoundingClientRect();
    const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
    let w = W, hgt = H;
    if (st.pj === 'eq') { if (W / H > 2) w = H * 2; else hgt = W / 2; }
    return { W, H, w: Math.round(w), h: Math.round(hgt), ox: Math.round((W - w) / 2), oy: Math.round((H - hgt) / 2) };
  }

  // Источники на странице — те же, что в потоке (генератор детерминирован): нужны паспорту и загадке.
  function sourcesHere() {
    const key = [st.n, st.vs, st.hb, st.par, st.seed, st.rv].join('|');
    if (key !== localKey) { localSources = makeSky({ stars: st.n, rMin: 3, rMax: 60, vSpread: st.vs, bodies: st.hb, parallel: st.par, seed: st.seed, reversed: st.rv }); localKey = key; }
    return localSources;
  }
  function threadsOf(src, shiftT = 0, nSamples = 48) {
    let s = boostSources([src], st.a * DEG, [0, 0, 1])[0];
    if (shiftT) s = { ...s, X0: [s.X0[0] - shiftT, s.X0[1], s.X0[2], s.X0[3]] };
    return traceSky([s], samples(st.w * DEG, nSamples));
  }

  function paint() {
    if (getGpu()) {
      view = geometry();
      const { W, H, ox, oy, w, h: hh } = view;
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      drawSky(canvas.getContext('2d'), W, H, ox, oy, w, hh); return;
    }
    if (!frame || !view) return;
    const { W, H, ox, oy } = view, w = frame.w, hh = frame.h;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const g = canvas.getContext('2d');
    drawSky(g, W, H, ox, oy, w, hh);
  }
  function drawSky(g, W, H, ox, oy, w, hh) {
    const T = themeColors();
    g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
    const gp = getGpu();
    let done = false;
    if (gp) {
      try {
        const srcs = sourcesHere();
        gp.setSources(srcs, localKey);
        const glc = gp.render({ W: w, H: hh, a: st.a * DEG, smp: samples(st.w * DEG, 48), proj: st.pj, fov: st.fov * DEG, exposure: 40,
          gain: Math.pow(10, st.ex), bg: st.bg, rev: st.rv > 0, draft: T.draft });
        if (glc.getContext('webgl2').isContextLost()) throw new Error('контекст WebGL2 потерян');
        g.drawImage(glc, ox, oy, w, hh); done = true;
      } catch (e) { markGpuBroken(e); gpu = null; gpuError = gpuBrokenReason(); fast = false; request(); return; }
    }
    if (!done) {
    if (!img || img.width !== w || img.height !== hh) img = new ImageData(w, hh);
    tonemap(frame.img, img.data, Math.pow(10, st.ex), frame.neg, frame.neg ? st.bg : 0);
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
    if (g.putImageData && !g.out) g.putImageData(img, ox, oy);
    else { const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = hh; tmp.getContext('2d').putImageData(img, 0, 0); g.drawImage(tmp, ox, oy, w, hh); }
    }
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
    const ring = (src, col, shift = 0) => {
      for (const th of threadsOf(src, shift)) {
        const pts = th.pts.map((p) => project(p.e.dir, st.pj, w, hh, st.fov * DEG)).filter(Boolean);
        if (!pts.length) continue;
        let cx = 0, cy = 0; for (const P of pts) { cx += P[0]; cy += P[1]; } cx /= pts.length; cy /= pts.length;
        let rad = 9; for (const P of pts) rad = Math.max(rad, Math.hypot(P[0] - cx, P[1] - cy) + 6);
        g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath(); g.arc(ox + cx, oy + cy, Math.min(rad, 60), 0, 2 * Math.PI); g.stroke();
      }
    };
    if (picked) ring(picked, T.accent);
    if (riddle) {
      ring(riddle.src, T.accent);
      // тот же источник через RIDDLE_DT лет — тонкой линией
      for (const th of threadsOf(riddle.src, RIDDLE_DT)) {
        g.strokeStyle = T.ok; g.lineWidth = 2; g.beginPath();
        th.pts.forEach((p, i) => { const P = project(p.e.dir, st.pj, w, hh, st.fov * DEG); if (!P) return; if (i) g.lineTo(ox + P[0], oy + P[1]); else g.moveTo(ox + P[0], oy + P[1]); });
        g.stroke();
      }
    }
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!frame || !view) return;
    const r = canvas.getBoundingClientRect();
    const px = e.clientX - r.left - view.ox, py = e.clientY - r.top - view.oy;
    let best = -1, bd = 12;
    const xy = frame.pickXY;
    for (let i = 0; i < frame.pickId.length; i++) { const d = Math.hypot(xy[2 * i] - px, xy[2 * i + 1] - py); if (d < bd) { bd = d; best = frame.pickId[i]; } }
    picked = best >= 0 ? sourcesHere().find((s) => s.id === best) || null : null;
    paint(); passport();
  });

  // ── загадка ──
  function trailStats(src, shift = 0) {
    const th = threadsOf(src, shift)[0];
    if (!th || th.pts.length < 2) return null;
    const a = th.pts[0], b = th.pts[th.pts.length - 1];
    const ang = Math.acos(Math.max(-1, Math.min(1, a.e.dir[0] * b.e.dir[0] + a.e.dir[1] * b.e.dir[1] + a.e.dir[2] * b.e.dir[2])));
    const mid = th.pts[Math.floor(th.pts.length / 2)].e.dir;
    return { ang, mid, vr: a.sm.v, vv: b.sm.v };
  }
  function newRiddle() {
    if (st.a) { st.a = 0; aSl.set(0); }
    const R = rng((Date.now() & 0xffff) + st.seed);
    const cands = sourcesHere().filter((s) => s.kind === 'star' && s.r < 30 && s.vt > 0.05 && s.vt < 0.6);
    if (!cands.length) { toast('На этом небе нет подходящей звезды — возьмите другое небо'); return; }
    const src = cands[Math.floor(R() * cands.length)];
    const now = trailStats(src), later = trailStats(src, RIDDLE_DT);
    if (!now || !later) { newRiddle(); return; }
    const shift = Math.acos(Math.max(-1, Math.min(1, now.mid[0] * later.mid[0] + now.mid[1] * later.mid[1] + now.mid[2] * later.mid[2])));
    riddle = { src, now, shift, answered: null };
    picked = null; paint(); passport(); request();
  }
  function riddlePanel() {
    const r = riddle, vEst = transverseSpeedFromTrail(r.now.ang, r.now.vr, r.now.vv);
    const inV = h('input', { type: 'text', placeholder: 'v⊥', style: { width: '90px' } }), inR = h('input', { type: 'text', placeholder: 'r', style: { width: '90px' } });
    const verdict = h('p', { class: 'explain' }), how = h('div', { class: 'explain', hidden: true },
      h('p', null, `$v\\perp  = \\alpha/(1/v_{\\text{кр}} - 1/v_{\\text{фиол}}) = ${tn(r.now.ang, 5)}/(${tn(1 / r.now.vr, 3)} - ${tn(1 / r.now.vv, 3)}) = ${tn(vEst, 3)}$.`),
      h('p', null, `За ${RIDDLE_DT} лет звезда сместилась на угол $\\delta \\approx  v\\perp \\cdot \\Delta t/r$, откуда $r \\approx  v\\perp \\cdot \\Delta t/\\delta = ${tn(vEst, 3)}\\cdot ${RIDDLE_DT}/${tn(r.shift, 4)} = ${tn(vEst * RIDDLE_DT / r.shift, 2)}$.`),
      h('p', null, `Истинные значения: $v\\perp  = ${tn(r.src.vt, 3)}, r = ${tn(r.src.r, 2)}$ (малые расхождения — от лучевой скорости звезды и малых углов).`));
    const num = (inp) => parseFloat(inp.value.replace(',', '.'));
    const check = () => {
      const v = num(inV), rr = num(inR);
      const okV = Math.abs(v - r.src.vt) <= 0.06 * r.src.vt, okR = Math.abs(rr - r.src.r) <= 0.1 * r.src.r;
      verdict.textContent = (okV ? 'Скорость верна. ' : 'Скорость неверна. ') + (isFinite(rr) ? (okR ? 'Расстояние верно.' : 'Расстояние неверно.') : '');
      verdict.style.color = okV && (!isFinite(rr) || okR) ? 'var(--ok)' : 'var(--warn)';
    };
    return [h('h3', null, 'Загадка'),
      h('p', { class: 'explain' }, 'Обведённая звезда оставила цветовой след; зелёная линия — тот же след через ' + RIDDLE_DT + ' лет. Найдите её поперечную скорость и расстояние.'),
      facts([['длина следа $\\alpha$', fmt(r.now.ang / DEG, 3) + '°'], ['красный край', '$v =$ ' + fmt(r.now.vr, 3)], ['фиолетовый край', '$v =$ ' + fmt(r.now.vv, 3)],
        ['смещение за ' + RIDDLE_DT + ' лет $\\delta$', fmt(r.shift / DEG, 3) + '°']]),
      h('div', { class: 'row' }, inV, inR, h('button', { class: 'btn small', onclick: check }, 'проверить')),
      verdict, h('button', { class: 'btn small', onclick: () => { how.hidden = !how.hidden; } }, 'решение'), how,
      h('p', { class: 'model' }, 'Допуск: 6 % для скорости, 10 % для расстояния.')];
  }

  function srcPassport(src) {
    const th = threadsOf(src);
    const imgs = th.length;
    const kids = [h('h3', null, src.kind === 'body' ? 'Ортогональное тело (Hurtler)' : src.kind === 'rev' ? 'Обращённая звезда №' + (src.id - 19999) : 'Звезда №' + (src.id + 1))];
    const rows = [['изображений', String(imgs)]];
    if (src.kind === 'rev') {
      rows.push(['расстояние', fmt(src.r, 2) + ' св. г.'], ['поперечная скорость', fmt(src.vt, 3), 'ortho'], ['стрела времени', 'обратная нашей']);
    } else if (src.kind === 'star') {
      rows.push(['расстояние', fmt(src.r, 2) + ' св. г.'], ['поперечная скорость', fmt(src.vt, 3), 'ortho']);
      if (th[0] && th[0].pts.length > 1 && st.a === 0) {
        const p0 = th[0].pts[0], p1 = th[0].pts[th[0].pts.length - 1];
        const ang = Math.acos(Math.max(-1, Math.min(1, p0.e.dir[0] * p1.e.dir[0] + p0.e.dir[1] * p1.e.dir[1] + p0.e.dir[2] * p1.e.dir[2])));
        rows.push(['длина следа', fmt(ang / DEG, 3) + '°'], ['скорость по следу', fmt(transverseSpeedFromTrail(ang, p0.sm.v, p1.sm.v), 3)]);
      }
    } else {
      rows.push(['ближайшее расстояние', fmt(src.dist, 2)], ['наше время его жизни', 't₀ = ' + fmt(src.t0, 2)],
        ['тёмный центр: не доходят $v <$', fmt(src.dist / Math.abs(src.t0), 3)]);
    }
    kids.push(facts(rows));
    for (const [k, t] of th.entries()) {
      const a = t.pts[0], b = t.pts[t.pts.length - 1];
      kids.push(h('p', { class: 'explain' }, (imgs > 1 ? `Изображение ${k + 1}: ` : ''),
        h('span', { style: { color: cssOfNm(a.sm.nm) } }, '■'), src.kind === 'rev' ? ` свет будет поглощён при t = +${fmt(a.e.t, 2)}, ` : ` свет испущен при t = ${fmt(a.e.t, 2)}, `,
        h('span', { style: { color: cssOfNm(b.sm.nm) } }, '■'), ` при t = ${src.kind === 'rev' ? '+' : ''}${fmt(b.e.t, 2)}`));
    }
    kids.push(miniDiagram(src, th));
    if (src.kind === 'rev') kids.push(h('p', { class: 'explain' }, 'Стрела времени этой звезды противоположна нашей: свет она испускает в своё будущее — в наше прошлое. Поэтому с нами её связывают события на нашем будущем конусе. По нашей стреле не она светит нам, а наш приёмник испускает свет, который она поглотит: на подсвеченном небе она видна провалом в том цвете, который отдаёт приёмник.'),
      h('p', { class: 'explain' }, 'Её цветовой след показывает не прошлое, а будущее: красный (медленный) конец — место, где звезда будет позже всего, и след вытянут вперёд по её движению. У Игана на этом построена связь с будущим: камеры, глядящие на обращённые звёзды, принимают свет из будущего.'));
    if (src.kind === 'body') kids.push(h('p', { class: 'explain' }, 'Его мировая линия перпендикулярна нашей оси времени: вся его история уместилась в одно наше мгновение t₀. До нас доходят только цвета, достаточно быстрые, чтобы покрыть расстояние за |t₀|; медленные застревают — отсюда тёмная середина. Справа и слева от неё изображения зеркальны.'));
    else if (st.a === 0) kids.push(h('p', { class: 'explain' }, 'Угол между красным и фиолетовым концами $\\alpha \\approx  v\\perp \\cdot (1/v_{\\text{кр}} - 1/v_{\\text{фиол}})$ — от расстояния не зависит. Так в ортогональном мире меряют скорости звёзд, не зная расстояний.'));
    return kids;
  }

  function miniDiagram(src0, th) {
    const src = boostSources([src0], st.a * DEG, [0, 0, 1])[0];
    const c = h('canvas', { width: 600, height: 360, style: { width: '100%', height: '180px', border: '1px solid var(--line)', borderRadius: '8px', background: 'var(--board)' } });
    const g = c.getContext('2d'), T = themeColors();
    const U = src.U, sp = Math.hypot(U[1], U[2], U[3]) || 1, n = [U[1] / sp, U[2] / sp, U[3] / sp];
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
    const S = frame ? frame.stats : { sources: 0, threads: 0, doubles: 0, vRed: 0, vViolet: 0 };
    const kids = [h('h2', null, 'Паспорт неба'),
      facts([['источников', String(S.sources)], ['нитей-изображений', String(S.threads)],
        ['источников с двумя изображениями', String(S.doubles)],
        S.reversed ? ['изображений обращённых', String(S.reversed)] : null,
        ['скорость наблюдателя', fmt(Math.tan(st.a * DEG), 3), 'ortho'],
        ['красный край', '$v =$ ' + fmt(S.vRed, 3)], ['фиолетовый край', '$v =$ ' + fmt(S.vViolet, 3)],
        ['счёт', getGpu() ? 'видеокарта (WebGL2); выбор щелчком — в рабочем потоке' : (workerFailed ? 'на странице' : 'в рабочем потоке') + (gpuError ? ' (WebGL2: ' + gpuError + ')' : '')]])];
    if (riddle) kids.push(...riddlePanel());
    else if (picked) kids.push(...srcPassport(picked));
    else kids.push(h('div', { class: 'explain' },
      h('p', null, st.a > 0 ? 'Наблюдатель летит вперёд (к центру кадра). Переход в его отсчёт — поворот всей сцены в четырёхмерном евклидовом пространстве: аберрация и доплер получаются сами, без отдельных формул. При большой скорости источники позади начинают давать второе изображение, а цвета перестраиваются.'
        : 'Каждая звезда — не точка, а короткий спектр: красный конец там, где звезда была давно, фиолетовый — где недавно.'),
      st.rv ? h('p', null, 'Тёмные провалы на подсвеченном небе — обращённые звёзды: их стрела времени противоположна нашей, и связь с ними идёт через наше будущее. Цвет провала — дополнительный к тому, что они поглощают.') : null,
      st.hb ? h('p', null, 'Яркие зеркальные полосы — ортогональные тела. У Игана это Hurtlers: камни, летящие относительно нас с бесконечной скоростью.') : null,
      h('p', { class: 'model' }, 'Модель яркости: спектр излучения $\\sin ^{2}2\\varphi \\times$ якобиан $ds/dT$ (сколько собственного времени источника приходит в единицу нашего: приближающиеся ярче, на слиянии изображений — каустика) / r². Положения, цвета и число изображений — расчёт.')));
    L.right.replaceChildren(...kids);
  }

  return {
    id: 'sky', title: 'Небо', hint: 'Цветовые следы и ортогональные тела', el: L.el,
    activate() { syncUi(); redraw(); },
    redraw() { if (!L.el.hidden) redraw(); },
    getState: () => ({ ...st }),
    setState(s) { st = merge(DEF, s); if (!['eq', 'persp'].includes(st.pj)) st.pj = 'eq'; picked = null; riddle = null; syncUi(); },
    exportCanvas: () => canvas,
    exportSvg(SvgContext) {
      if (!frame || !view) return null;
      const s = new SvgContext(view.W, view.H);
      drawSky(s, view.W, view.H, view.ox, view.oy, frame.w, frame.h);
      return s.toString();
    },
    _debug: { riddle: () => riddle, newRiddle },
  };
}

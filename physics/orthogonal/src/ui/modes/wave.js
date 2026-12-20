// «Волна»: двумерный бассейн, эволюция в спектре. Цветные кольца: быстрый фиолетовый снаружи, медленный красный внутри.
// Переключатель «снять отсечку» показывает некорректность задачи Коши: высокие частоты растут экспоненциально.
import { fx, tn } from '../tex.js';
import { h, seg, slider, facts, fmt, check } from '../dom.js';
import { instrument, canvasIn } from '../layout.js';
import { themeColors } from '../../render/plane.js';
import * as Wv from '../../core/waves.js';
import { band, DEG, isVisible, nmOfPhi, ray } from '../../core/light.js';
import { displayRgbOfNm } from '../../core/color.js';
import { merge } from '../state.js';
import { getGL, gpuAllowed, markGpuBroken, gpuBrokenReason } from '../../render/gl.js';
import { createWaveGL } from '../../render/wavegl.js';

const WM = 0.42 * Math.PI;
const N_CPU = 256, N_GPU = 512; // на видеокарте бассейн вдвое шире: тот же шаг сетки, вчетверо больше площадь
const DEF = { wd: 'ortho', src: 'kick', w: 10, cut: true, sp: 1, col: 'true', ph: 45, mv: 0.5 };

export function createWave(ctx) {
  const L = instrument('wave');
  let st = { ...DEF };
  const canvas = canvasIn(L.stage);
  let N = N_CPU, LEN = N_CPU, gw = null, glc = null, gpuError = '';
  let pool = null, chans = null, wts = null, scrRe = null, scrIm = null, img = null, tmp = null;
  let running = false, raf = 0, gain = 1, lastE = 0, frame = 0, srcPos = { x: N / 2, y: N / 2 };

  const worldSeg = seg([['ortho', 'ортогональный'], ['ours', 'наш']], st.wd, (v) => { st.wd = v; rebuild(); });
  const srcSeg = seg([['kick', 'импульс'], ['emit', 'излучатель'], ['move', 'бегущий излучатель']], st.src, (v) => { st.src = v; restart(); });
  const wSl = slider({ label: 'Ширина видимой полосы ±', min: 2, max: 30, step: 0.5, value: st.w, show: (v) => fmt(v, 1) + '°', onInput: (v) => { st.w = v; weights(); ctx.onState(); } });
  const phSl = slider({ label: 'Цвет излучателя $\\varphi$', min: 20, max: 70, step: 0.5, value: st.ph, show: (v) => fmt(v, 1) + '° · v = ' + fmt(Math.tan(v * DEG), 2), onInput: (v) => { st.ph = v; ctx.onState(); } });
  const mvSl = slider({ label: 'Скорость излучателя', min: 0, max: 1.5, step: 0.05, value: st.mv, show: (v) => fmt(v, 2), onInput: (v) => { st.mv = v; ctx.onState(); } });
  const spSl = slider({ label: 'Темп', min: 0.25, max: 3, step: 0.05, value: st.sp, show: (v) => '×' + fmt(v, 2), onInput: (v) => { st.sp = v; ctx.onState(); } });
  const colSeg = seg([['true', 'видимое'], ['all', 'весь диапазон (условно)']], st.col, (v) => { st.col = v; weights(); ctx.onState(); });
  const cutChk = check('отсечка высоких частот (k > ωₘ)', st.cut, (v) => { st.cut = v; if (!!gw !== wantGpu()) { rebuild(); ctx.onState(); return; } if (pool) { pool.cutoff = v; if (!v) Wv.seedNoise(pool, 1e-13); else for (let i = 0; i < pool.aRe.length; i++) if (pool.grow[i]) pool.aRe[i] = pool.aIm[i] = pool.bRe[i] = pool.bIm[i] = 0; } ctx.onState(); });
  const playBtn = h('button', { class: 'btn', onclick: () => (running ? stop() : start()) }, '❚❚ пауза');
  L.left.append(
    h('h2', null, 'Бассейн'),
    h('p', { class: 'lede' }, 'Поле на плоскости, уравнение ортогонального мира. Каждая гармоника считается точно: поворот фазы с частотой $\\omega = \\sqrt{\\omega^{2}_{m} - k^{2}}$. Щелчок по бассейну — новый импульс в этом месте.'),
    worldSeg, h('div', { class: 'ctl' }, srcSeg), phSl, mvSl, wSl, spSl,
    h('h3', null, 'Окраска'), colSeg, cutChk,
    h('div', { class: 'row' }, playBtn, h('button', { class: 'btn', onclick: () => restart() }, '↺ заново')),
  );
  L.note.textContent = 'Цвет — длина волны: красное — длинные медленные волны, фиолетовое — короткие быстрые. В нашем мире все длины идут вместе, и кольцо белое.';

  // Видеокарта — при включённой отсечке (без неё нужен float64 процессора: показывается рост шума округления).
  // В нашем мире растущих гармоник нет вовсе, так что там видеокарта годится и без отсечки.
  let gwCache = null;
  function wantGpu() { return (st.cut || st.wd === 'ours') && gpuAllowed(); }
  function rebuild() {
    gw = null;
    if (wantGpu() && !gpuError) {
      try {
        if (!gwCache) {
          glc = document.createElement('canvas');
          const g = getGL(glc);
          if (g) gwCache = createWaveGL(g, N_GPU, N_GPU, WM, st.wd);
          else gpuError = 'нет WebGL2 с плавающими текстурами';
        }
        if (gwCache) { gw = gwCache; gw.world = st.wd; }
      } catch (e) { gw = null; gpuError = String(e.message || e).slice(0, 120); }
    }
    N = gw ? N_GPU : N_CPU; LEN = N; img = null;
    pool = Wv.makePool(N, LEN, WM, st.wd);
    pool.cutoff = st.cut;
    chans = [0, 1, 2].map(() => new Float64Array(N * N));
    scrRe = new Float64Array(N * N); scrIm = new Float64Array(N * N);
    weights(); restart();
  }
  function weights() {
    if (!pool) return;
    const b = band(st.w * DEG);
    const colorOf = (phi) => {
      if (st.col === 'all') return phi >= Math.PI / 2 - 1e-9 ? [0, 0, 0] : displayRgbOfNm(700 - 300 * phi / (Math.PI / 2));
      return isVisible(phi, b) ? displayRgbOfNm(nmOfPhi(phi, b)) : (phi < Math.PI / 2 - 1e-9 ? [0.12, 0.12, 0.12] : [0, 0, 0]);
    };
    if (gw) { gw.setLut(colorOf); return; }
    wts = [0, 1, 2].map(() => new Float64Array(N * N));
    for (let i = 0; i < N * N; i++) {
      const rgb = colorOf(pool.phi[i]);
      for (let c = 0; c < 3; c++) wts[c][i] = rgb[c];
    }
  }
  function whiteKick(x, y) {
    const b = band(st.w * DEG);
    const mid = (b.red + b.violet) / 2, sig = (b.violet - b.red) * 0.35;
    // «белый» импульс: гладкий горб по видимой полосе. Гладкость важна: резкий край спектра
    // дал бы звон по всему бассейну, а быстрый ультрафиолет обежал бы тор.
    if (gw) { gw.kick(x, y, 30, mid, sig); return; }
    Wv.kick(pool, x, y, 30, (phi, k) => {
      const u = (phi - mid) / sig;
      if (k >= WM * 0.995 || Math.abs(u) > 4.5) return 0;
      return Math.exp(-0.5 * u * u);
    });
  }
  function restart() {
    if (!pool) return;
    Wv.clear(pool); if (gw) gw.clear(); gain = 1; frame = 0;
    srcPos = { x: st.src === 'move' ? N * 0.2 : N / 2, y: N / 2 };
    if (st.src === 'kick') whiteKick(N / 2, N / 2);
    if (!st.cut) Wv.seedNoise(pool, 1e-13);
    lastE = gw ? gw.stats().energy : Wv.energy(pool);
    phSl.hidden = st.src === 'kick'; mvSl.hidden = st.src !== 'move';
    srcSeg.set(st.src); worldSeg.set(st.wd); cutChk.set(st.cut); colSeg.set(st.col);
    render(); passport(); ctx.onState();
  }

  const curT = () => (gw ? gw.t : pool.t);
  function stepFrame() {
    const dt = 0.6 * st.sp;
    if (st.src !== 'kick') {
      const sub = 3, dd = dt / sub;
      for (let k = 0; k < sub; k++) {
        if (st.src === 'move') srcPos.x = N * 0.2 + st.mv * curT();
        if (srcPos.x > N * 0.95) srcPos.x = N * 0.95;
        const w0 = st.wd === 'ortho' ? WM * Math.cos(st.ph * DEG) : WM * Math.sin(st.ph * DEG);
        if (gw) { gw.drive(srcPos.x, srcPos.y, 4, w0, WM * 0.025, dd); gw.step(dd); }
        else { Wv.drive(pool, srcPos.x, srcPos.y, 4, w0, WM * 0.025, dd); Wv.step(pool, dd); }
      }
    } else {
      if (gw) gw.step(dt); else Wv.step(pool, dt);
      // кольцо фиолетового края дошло до края бассейна — новый импульс (иначе волны обегут тор)
      const vv = Math.tan(band(st.w * DEG).violet) * (st.wd === 'ortho' ? 1 : 0) || 1;
      if (curT() * vv > N * 0.46) { Wv.clear(pool); if (gw) gw.clear(); if (!st.cut) Wv.seedNoise(pool, 1e-13); whiteKick(N / 2, N / 2); gain = 1; }
    }
    frame++;
  }

  function render() {
    const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    const g = canvas.getContext('2d');
    const T = themeColors();
    if (gw) {
      const cv = gw.render(T.draft);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = T.bg; g.fillRect(0, 0, canvas.width, canvas.height);
      const side = Math.min(canvas.width, canvas.height), ox = (canvas.width - side) / 2, oy = (canvas.height - side) / 2;
      g.imageSmoothingEnabled = true; g.drawImage(cv, ox, oy, side, side);
      canvas._map = { ox: ox / dpr, oy: oy / dpr, side: side / dpr };
      if (st.src !== 'kick') { g.strokeStyle = T.accent; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(ox + srcPos.x / N * side, oy + srcPos.y / N * side, 5 * dpr, 0, 2 * Math.PI); g.stroke(); }
      return;
    }
    Wv.fieldChannels(pool, wts, chans, scrRe, scrIm);
    // автоусиление: по 99-му перцентилю грубо — по максимуму с затуханием
    let mx = 1e-30;
    for (let c = 0; c < 3; c++) { const a = chans[c]; for (let i = 0; i < a.length; i += 7) { const v = Math.abs(a[i]); if (v > mx) mx = v; } }
    gain = Math.max(gain * 0.97, mx);
    if (!img) { img = new ImageData(N, N); tmp = document.createElement('canvas'); tmp.width = N; tmp.height = N; }
    const d = img.data, inv = 1 / gain;
    const draft = T.draft;
    for (let i = 0; i < N * N; i++) {
      let rr = Math.min(1, chans[0][i] * inv * 1.6), gg = Math.min(1, chans[1][i] * inv * 1.6), bb = Math.min(1, chans[2][i] * inv * 1.6);
      rr = Math.pow(rr, 0.8); gg = Math.pow(gg, 0.8); bb = Math.pow(bb, 0.8);
      const k = i * 4;
      if (draft) {
        const m = Math.max(rr, gg, bb), q = Math.min(1, m * 1.2);
        if (m <= 0) { d[k] = 251; d[k + 1] = 249; d[k + 2] = 242; } else { d[k] = 251 * (1 - q) + 204 * rr / m * q; d[k + 1] = 249 * (1 - q) + 204 * gg / m * q; d[k + 2] = 242 * (1 - q) + 204 * bb / m * q; }
      }
      else { d[k] = 7 + 248 * rr; d[k + 1] = 9 + 246 * gg; d[k + 2] = 20 + 235 * bb; }
      d[k + 3] = 255;
    }
    tmp.getContext('2d').putImageData(img, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = T.bg; g.fillRect(0, 0, canvas.width, canvas.height);
    const side = Math.min(canvas.width, canvas.height);
    const ox = (canvas.width - side) / 2, oy = (canvas.height - side) / 2;
    g.imageSmoothingEnabled = true; g.drawImage(tmp, ox, oy, side, side);
    canvas._map = { ox: ox / dpr, oy: oy / dpr, side: side / dpr };
    if (st.src !== 'kick') { g.strokeStyle = T.accent; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(ox + srcPos.x / N * side, oy + srcPos.y / N * side, 5 * dpr, 0, 2 * Math.PI); g.stroke(); }
  }

  // Отказ видеокарты на ходу: выключить её и пересобрать бассейн на процессоре.
  function gpuFailed(e) { markGpuBroken(e); gwCache = null; gw = null; gpuError = gpuBrokenReason(); rebuild(); }
  function loop() {
    if (!running) return;
    if (gw && (!gpuAllowed() || glc.getContext('webgl2').isContextLost())) gpuFailed('контекст WebGL2 потерян');
    try { stepFrame(); render(); } catch (e) { if (gw) gpuFailed(e); else throw e; }
    if (frame % 10 === 0) passport();
    raf = requestAnimationFrame(loop);
  }
  function start() { if (running) return; running = true; playBtn.textContent = '❚❚ пауза'; raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); playBtn.textContent = '▶ пуск'; }

  canvas.addEventListener('pointerdown', (e) => {
    const m = canvas._map; if (!m) return;
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left - m.ox) / m.side * N, y = (e.clientY - r.top - m.oy) / m.side * N;
    if (x < 0 || y < 0 || x > N || y > N) return;
    whiteKick(x, y); render();
  });

  function passport() {
    if (!pool) return;
    const st2 = gw ? gw.stats() : null;
    const E = gw ? st2.energy : Wv.energy(pool), gr = gw ? 0 : Wv.growingNorm(pool);
    const b = band(st.w * DEG);
    const kids = [h('h2', null, 'Паспорт'),
      facts([['мир', st.wd === 'ortho' ? 'ортогональный' : 'наш', st.wd === 'ortho' ? 'ortho' : 'ours'], ['время', fmt(curT(), 1)], ['счёт', gw ? 'видеокарта (WebGL2), ' + N + '²' : 'процессор, ' + N + '²' + (gpuError ? ' (WebGL2: ' + gpuError + ')' : '')],
        ['энергия колебаний', fmt(E, 4)],
        st.wd === 'ortho' ? ['растущие гармоники', fmt(gr, 3)] : null].filter(Boolean)),
    ];
    if (st.wd === 'ortho') {
      kids.push(fx(String.raw`\ddot a = (k^2 - \omega_m^2)\,a`, String.raw`k < \omega_m:\ \ \omega = \sqrt{\omega_m^2 - k^2}\ \ \text{— свет}`, String.raw`k > \omega_m:\ \ \text{рост} \sim e^{\sqrt{k^2-\omega_m^2}\,t}`));
      kids.push(h('div', { class: 'explain' },
        h('p', null, 'Скорость кольца данного цвета — $\\operatorname{tg} \\varphi$: красное ($v \\approx$ ' + fmt(ray(b.red).v, 2) + ') отстаёт, фиолетовое ($v \\approx$ ' + fmt(ray(b.violet).v, 2) + ') убегает. Импульс расслаивается в радугу, а не расходится одним фронтом.'),
        h('p', null, st.cut ? 'Отсечка включена: гармоники с $k > \\omega _{m}$ выброшены. Это не уловка, а следствие самой физики: уравнение эллиптическое, и задача «по начальным данным» корректна только для света.'
          : 'Отсечка снята. Гармоники с k > ωₘ не колеблются, а растут экспоненциально; их запускает шум округления порядка 10⁻¹³ — и через десяток единиц времени он затопляет бассейн. У Игана исправление этой беды входит в сюжет; здесь его заменяет отсечка.')));
      if (st.src === 'move') kids.push(h('p', { class: 'explain' }, 'Бегущий излучатель: впереди волны сжаты (короче, быстрее, синее), позади растянуты (длиннее, медленнее, краснее). Излучатель может обогнать собственный красный свет.'));
    } else kids.push(h('p', { class: 'explain' }, 'Наш мир: $\\ddot a  = -k^{2}a$, все длины волн идут со скоростью 1, импульс расходится одним белым фронтом. Экспоненциальных гармоник нет.'));
    L.right.replaceChildren(...kids);
    lastE = E;
  }

  return {
    id: 'wave', title: 'Волна', hint: 'Бассейн и отсечка высоких частот', el: L.el,
    activate() { if (!pool) rebuild(); else { render(); passport(); } start(); },
    deactivate() { stop(); },
    redraw() { if (!L.el.hidden && pool) { render(); passport(); } },
    getState: () => ({ ...st }),
    setState(s) {
      st = merge(DEF, s);
      if (!['ortho', 'ours'].includes(st.wd)) st.wd = 'ortho';
      if (!['kick', 'emit', 'move'].includes(st.src)) st.src = 'kick';
      wSl.set(st.w); phSl.set(st.ph); mvSl.set(st.mv); spSl.set(st.sp);
      pool = null;
    },
    exportCanvas: () => canvas,
  };
}

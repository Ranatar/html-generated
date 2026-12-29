// Режим «Глаз»: трёхмерная сетчатка четырёхмерца — что он видит, а не что видно в его срезе.
import { h, facts, fmt, check, seg, slider, clearEl } from '../dom.js';
import { instrument } from '../layout.js';
import { fx } from '../tex.js';
import { riddleBox } from '../riddles.js';
import { computeRetina, sceneTesseract, sceneVilla, VILLA, villaVisibility, scenePolytope } from '../../core/retina.js';
import { polytope, POLYTOPES, POLY_ORDER } from '../../core/polytope.js';
import { buildHouse, HOUSES } from '../../core/house.js';
import { tesseractHouse } from '../../core/rooms.js';
import { rot4FromAngles, PLANE_NAMES, qmul, qaxis, rot4FromQuats } from '../../core/rot4.js';
import { matMul, dot } from '../../core/vecn.js';
import { createRetinaRenderer } from '../../render/retina.js';
import { house4, ROOMS4 } from '../../core/house4.js';
import { cssVar, fitCanvas } from '../../render/project.js';
import { orbitControls } from '../touch.js';

function sceneGlomeCube() {
  const R = rot4FromAngles([0.4, 0.3, 0.6, 0.2, 0.5, 0.1]);
  return {
    prims: [
      { kind: 'sphere', c: [-1.2, 0, 0, 0.3], r: 0.9, rgb: [143, 224, 255], name: 'глом' },
      { kind: 'box', lo: [-0.6, -0.6, -0.6, -0.6], hi: [0.6, 0.6, 0.6, 0.6], R, center: [1.1, 0, 0, -0.2], rgb: [255, 210, 122], faceColors: ['#c8963e', '#4a5aa8', '#bcd8e2', '#5a524c', '#7f9a84', '#b8613f', '#d9b25a', '#a9b0bf'].map((s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]), name: 'гиперкуб' },
    ],
  };
}
// Гиперкомната «Восток» дома из «Сечения» изнутри: стены-плиты с проёмами, пол и глом посередине.
// Грани плит окрашены по оси нормали: x — светлее, z — темнее, w — тёплым (ана) и холодным (ката) тоном.
function sceneHyperroom() {
  const H = house4(), lo0 = [0, 0, 0, 0], hi0 = [4, 3.2, 4, 4];
  const touch = (b) => [0, 2, 3].every((k) => b.lo[k] <= hi0[k] + 0.11 && b.hi[k] >= lo0[k] - 0.11);
  const shade = [[196, 190, 182], [196, 190, 182], [90, 84, 78], [150, 146, 140], [150, 140, 132], [150, 140, 132], [120, 150, 210], [230, 180, 110]];
  const prims = H.walls.filter(touch).map((b) => ({ kind: 'box', lo: b.lo.slice(), hi: b.hi.slice(), rgb: [170, 165, 158], faceColors: shade, name: 'стена' }));
  const fl = H.floors[ROOMS4.findIndex((r) => r.name === 'Восток')];
  prims.push({ kind: 'box', lo: fl.lo.slice(), hi: fl.hi.slice(), rgb: [160, 120, 50], name: 'пол' });
  prims.push({ kind: 'sphere', c: [2, 1.25, 2, 2], r: 0.9, rgb: [255, 210, 122], name: 'глом' });
  return { prims };
}
// Любой из шести политопов снаружи; ячейки — цветами комнат его дома (у домов Архитектора — первого варианта).
let eyePoly = '24-cell';
const colorCache = new Map();
function colorsFor(name) {
  if (!colorCache.has(name)) colorCache.set(name, name === 'tesseract' ? tesseractHouse().rooms.map((r) => r.color) : buildHouse(name, Object.keys(HOUSES[name].variants)[0]).rooms.map((r) => r.color));
  return colorCache.get(name);
}
const scenePoly = () => scenePolytope(polytope(eyePoly), colorsFor(eyePoly), POLYTOPES[eyePoly].title);
const SCENES = {
  poly: { title: 'политоп снаружи', make: scenePoly, D: 4.2, fov: 0.95, rot: true },
  tess: { title: 'тессеракт снаружи', make: sceneTesseract, D: 4.2, fov: 0.95, rot: true },
  pair: { title: 'глом и гиперкуб', make: sceneGlomeCube, D: 4.6, fov: 1.0, rot: true },
  room: { title: 'гиперкомната изнутри', make: sceneHyperroom, D: 1.7, fov: 1.35, rot: false, center: [2, 1.6, 2, 2] },
  villa: { title: 'трёхмерный дом', make: sceneVilla, D: 9, fov: 1.2, rot: false, center: [0, 1.2, -1, 0] },
};

export function createEye(ctx) {
  const L = instrument('eye');
  const canvas = h('canvas');
  const sliceCv = h('canvas', { class: 'overlay map', style: { width: '180px', height: '180px' } });
  const lower = h('div', { class: 'lower', hidden: true }, h('canvas'), h('span', { class: 'lower-tag' }, 'ступенью ниже: плоское существо и его одномерная сетчатка'));
  L.stage.append(canvas, sliceCv, lower);
  L.note.textContent = 'Объём в середине — трёхмерная сетчатка глаза, смотрящего вдоль четвёртой оси. Вращай её мышью: это не предмет, а картинка, которую видит четырёхмерец.';
  const st = { scene: 'tess', N: 32, op: 0.18, ang: [0, 0, 0, 0, 0, 0], auto: true, cut: 1, cutOn: false, layer: 16, gpu: true, yaw: 0.6, pitch: 0.4, zoom: 1 };
  let R = null, active = false, raf = 0, last = 0, lowerOn = false, dirty = true, passT = -1e9, passDue = true;
  const autoQ = { l: [1, 0, 0, 0], r: [1, 0, 0, 0] };
  let worker = null, workerBusy = false, lastCpu = null, gpuOk = true;

  const cutCheck = check('разрезать сетчатку плоскостью', false, (v) => { st.cutOn = v; });
  const cutSl = slider({ label: 'где разрез', min: -1, max: 1, step: 0.01, value: 1, show: (v) => fmt(v, 2), onInput: (v) => { st.cut = v; } });
  // в гиперкомнате глаз окружён стенами, и сетчатка сплошь занята ими: открываем её разрезом посередине
  function sceneDefaults(k) { if (k === 'room') { st.cutOn = true; st.cut = 0; } else { st.cutOn = false; st.cut = 1; } cutCheck.set(st.cutOn); cutSl.set(st.cut); passT = -1e9; }
  const sceneSeg = seg(Object.entries(SCENES).map(([k, s]) => [k, s.title]), st.scene, (v) => { st.scene = v; sceneDefaults(v); polyRow.hidden = v !== 'poly'; R && R.setScene(SCENES[v].make()); dirty = true; ctx.onState(); });
  const polySeg = seg(POLY_ORDER.map((p) => [p, POLYTOPES[p].title]), eyePoly, (v) => { eyePoly = v; if (st.scene === 'poly' && R) R.setScene(SCENES.poly.make()); dirty = true; passT = -1e9; ctx.onState(); });
  const polyRow = h('div', { hidden: true }, polySeg);
  const resSeg = seg([['24', '24³'], ['32', '32³'], ['48', '48³'], ['64', '64³']], '32', (v) => { st.N = +v; st.layer = Math.min(st.layer, st.N - 1); layerSl.set(st.layer); dirty = true; ctx.onState(); });
  const sliders = PLANE_NAMES.map((name, k) => slider({ label: 'поворот ' + name, min: -180, max: 180, step: 1, value: 0, show: (v) => fmt(v, 0) + '°', onInput: (v) => { st.ang[k] = v * Math.PI / 180; dirty = true; } }));
  const layerSl = slider({ label: 'слой сетчатки (плоский срез)', min: 0, max: 63, step: 1, value: 16, show: (v) => String(v), onInput: (v) => { st.layer = Math.min(v, st.N - 1); drawSliceView(); } });
  L.left.append(
    h('h2', null, 'Глаз четырёхмерца'),
    h('p', { class: 'lede' }, 'Наш глаз проецирует трёхмерный мир на двумерную сетчатку. Глаз четырёхмерца проецирует четырёхмерный мир на трёхмерную. Видимость честная: из каждого вокселя идёт луч, и виден ближайший предмет.'),
    h('h3', null, 'Что видит'), sceneSeg, polyRow,
    h('h3', null, 'Сетчатка'), resSeg,
    slider({ label: 'прозрачность слоёв', min: 0.04, max: 0.6, step: 0.01, value: st.op, show: (v) => fmt(v, 2), onInput: (v) => { st.op = v; } }),
    cutCheck, cutSl,
    layerSl,
    h('h3', null, 'Поворот предмета в 4D'),
    check('само вращение', true, (v) => { st.auto = v; dirty = true; }),
    ...sliders,
    check('считать на видеокарте (иначе — в отдельном потоке)', true, (v) => { st.gpu = v; dirty = true; }),
    riddleBox([
      { q: 'Сколько ячеек тессеракта видит глаз, смотрящий строго вдоль оси w?', answer: 1, explain: 'Как куб, видимый строго спереди, показывает одну грань.' },
      { q: 'А если смотреть вдоль диагонали (1, 1, 1, 1)?', answer: 4, explain: 'Видны ячейки, повёрнутые к глазу: по одной на каждую ось.' },
    ]),
  );
  const passport = h('div');
  L.right.append(h('h2', null, 'Паспорт'), passport);

  function camera() {
    const S = SCENES[st.scene];
    let Rm = rot4FromAngles(st.ang);
    if (st.auto && S.rot) Rm = matMul(Rm, rot4FromQuats(autoQ.l, autoQ.r));
    const c = S.center || [0, 0, 0, 0];
    // поворачиваем глаз вокруг предмета (обратным поворотом), так что предмет как бы вращается
    const RT = Rm[0].map((_, j) => Rm.map((r) => r[j]));
    const C = [0, 0, 0, -S.D], frame = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
    const rot = (v) => RT.map((row) => dot(row, v));
    return { C: rot(C).map((x, i) => x + c[i]), frame: frame.map(rot), fov: S.fov };
  }
  function ensureWorker() {
    if (worker) return worker;
    try {
      worker = new Worker(new URL('../retina-worker-entry.js', import.meta.url), { type: 'module' });
      worker.onmessage = (e) => { workerBusy = false; lastCpu = e.data; R.showCpu(e.data.rgba, e.data.N); drawSliceView(); updatePassport(); };
    } catch (err) { worker = null; }
    return worker;
  }
  function compute() {
    const cam = camera();
    if (st.gpu && gpuOk) {
      try { R.compute(cam, st.N); lastCpu = null; } catch (e) { gpuOk = false; }
    }
    if (!st.gpu || !gpuOk) {
      const w = ensureWorker();
      if (w && !workerBusy) { workerBusy = true; w.postMessage({ scene: SCENES[st.scene].make(), cam, N: st.N, tag: 1 }); }
      else if (!w) { const r = computeRetina(SCENES[st.scene].make(), cam, st.N); lastCpu = { rgba: r.rgba, id: r.id, N: st.N }; R.showCpu(r.rgba, st.N); }
    }
  }
  function sliceData() {
    if (lastCpu && lastCpu.N === st.N) return lastCpu.rgba;
    if (st.gpu && gpuOk) return R.readback(st.N);
    return null;
  }
  function drawSliceView() {
    const { w, h: hh } = fitCanvas(sliceCv);
    const g = sliceCv.getContext('2d');
    g.fillStyle = cssVar('--board'); g.fillRect(0, 0, w, hh);
    const data = sliceData();
    if (!data) return;
    const N = st.N, k = Math.min(st.layer, N - 1);
    const img = g.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const o = (i + N * (j + N * k)) * 4, d = (i + N * (N - 1 - j)) * 4;
      img.data[d] = data[o]; img.data[d + 1] = data[o + 1]; img.data[d + 2] = data[o + 2]; img.data[d + 3] = data[o + 3] ? 255 : 40;
    }
    const off = document.createElement('canvas'); off.width = N; off.height = N;
    off.getContext('2d').putImageData(img, 0, 0);
    g.imageSmoothingEnabled = false;
    g.drawImage(off, 6, 6, w - 12, hh - 12);
    g.fillStyle = cssVar('--dim'); g.font = 10 * (window.devicePixelRatio || 1) + 'px sans-serif';
    g.fillText('слой ' + k + ' из ' + N, 8, hh - 8);
  }
  function updatePassport() {
    const S = SCENES[st.scene];
    clearEl(passport);
    const rows = [['сетчатка', st.N + '³ = ' + (st.N ** 3).toLocaleString('ru') + ' вокселей'], ['считает', st.gpu && gpuOk ? 'видеокарта' : 'отдельный поток'], ['поле зрения', fmt(S.fov * 180 / Math.PI, 0) + '°']];
    passport.append(facts(rows));
    if (st.scene === 'villa') {
      const v = villaVisibility(32);
      passport.append(h('div', { class: 'explain' }, h('h3', null, 'Всё нутро сразу'), h('p', null, `Глаз стоит в стороне по четвёртой оси и смотрит на трёхмерный дом, как мы — на план этажа. Видны все комнаты и все вещи разом: ${v.visible} из ${v.total} (полы шести комнат и шесть вещей). Ни одна стена ничего не заслоняет: заслонять пришлось бы по ана, а в ана у дома толщины нет.`), h('p', null, 'Комнаты: ' + VILLA.rooms.map((r) => r.name).join(', ') + '. Вещи: ' + VILLA.things.map((t) => t.name).join(', ') + '.')));
    } else if (st.scene === 'poly') {
      // видны ячейки, к которым глаз — с наружной стороны их гиперплоскости
      const P = polytope(eyePoly), sc = SCENES.poly.make(), C = camera().C;
      const vis = sc.prims[0].facets.filter((F) => dot(F.n, C) > F.h).length;
      passport.append(facts([['ячеек', P.cells.length], ['обращены к глазу', vis]]));
      passport.append(h('div', { class: 'explain' }, h('p', null, `${POLYTOPES[eyePoly].title} снаружи: каждая ячейка — трёхмерная «грань» цветом своей комнаты в доме${eyePoly === 'tesseract' ? '' : ' Архитектора'}. Глаз видит обращённые к нему ячейки — ${vis} из ${P.cells.length}; повороты в плоскостях с осью w меняют, какие именно.`)));
    } else if (st.scene === 'tess') {
      passport.append(h('div', { class: 'explain' }, h('p', null, 'Тессеракт снаружи: глаз видит ячейки, обращённые к нему, — трёхмерные «грани». Цвета — те же, что у комнат дома. Строго вдоль оси w видна одна ячейка — куб, как у куба, видимого спереди, видна одна грань.')));
    } else if (st.scene === 'room') {
      passport.append(h('div', { class: 'explain' }, h('p', null, 'Четырёхмерец стоит в гиперкомнате «Восток» дома из «Сечения» и смотрит по ана на глом. Его стены — трёхмерные плиты, и на сетчатке они — объёмы, а не плоскости: светлые — стены по x, тёмные — по z, тёплые и холодные — по ана и ката. Проёмы видны как пустоты в плитах. Посередине — глом: сплошной шар, ничем не заслонённый.')));
    } else passport.append(h('div', { class: 'explain' }, h('p', null, 'Глом на сетчатке — сплошной шар: его видимая «поверхность» трёхмерна. Гиперкуб показывает три-четыре ячейки сразу, в зависимости от поворота.')));
    passport.append(fx('q \\in [-1,1]^3 \\mapsto \\hat v = \\dfrac{d + \\tan\\frac{\\varphi}{2}\\,(q_1 a + q_2 b + q_3 c)}{\\lVert\\cdot\\rVert}'));
    passport.append(h('p', { class: 'model' }, 'Полупрозрачность слоёв — способ показать трёхмерную картинку на плоском экране; сама сетчатка непрозрачна.'));
  }
  function frame(t) {
    if (!active) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    if (lowerOn) { drawLower(dt); return; }
    if (st.auto && SCENES[st.scene].rot) { autoQ.l = qmul(qaxis([0, 0.6, 0.8], dt * 0.3), autoQ.l); autoQ.r = qmul(autoQ.r, qaxis([0.8, 0, 0.6], dt * 0.2)); dirty = true; }
    if (dirty) { dirty = false; compute(); passDue = true; }
    if (passDue && t - passT > 600) { passDue = false; passT = t; drawSliceView(); updatePassport(); }
    R.vu.uOpacity.value = st.op; R.vu.uCut.value = st.cut; R.vu.uCutOn.value = st.cutOn ? 1 : 0;
    R.draw(st, cssVar('--board') || '#070914');
  }
  // мышь и палец: вращение одним, масштаб колесом или щипком двумя
  orbitControls(canvas, { rotate: (dx, dy) => { st.yaw -= dx * 0.006; st.pitch = Math.max(-1.45, Math.min(1.45, st.pitch + dy * 0.006)); }, zoom: (k) => { st.zoom = Math.max(0.4, Math.min(3, st.zoom * k)); } });

  // ── ступенью ниже: плоское существо с одномерной сетчаткой ──
  let flatAng = 0;
  function drawLower(dt) {
    const c = lower.querySelector('canvas');
    const { w, h: hh } = fitCanvas(c);
    const g = c.getContext('2d');
    g.fillStyle = cssVar('--board'); g.fillRect(0, 0, w, hh);
    if (st.auto) flatAng += dt * 0.4;
    const s = Math.min(w, hh) / 9, ox = w * 0.45, oy = hh * 0.42;
    const sq = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x * Math.cos(flatAng) - y * Math.sin(flatAng), x * Math.sin(flatAng) + y * Math.cos(flatAng)]);
    const cols = ['#c8963e', '#7f9a84', '#4a5aa8', '#b8613f'];
    for (let i = 0; i < 4; i++) { const a = sq[i], b = sq[(i + 1) % 4]; g.strokeStyle = cols[i]; g.lineWidth = 4; g.beginPath(); g.moveTo(ox + a[0] * s, oy - a[1] * s); g.lineTo(ox + b[0] * s, oy - b[1] * s); g.stroke(); }
    const eye = [-3.6, 0], N = 120, fov = 1.0, strip = [];
    for (let i = 0; i < N; i++) {
      const ang = -fov / 2 + fov * (i + 0.5) / N, d = [Math.cos(ang), Math.sin(ang)];
      let best = Infinity, col = null;
      for (let k = 0; k < 4; k++) {
        const a = sq[k], b = sq[(k + 1) % 4], e = [b[0] - a[0], b[1] - a[1]];
        const den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-9) continue;
        const ap = [a[0] - eye[0], a[1] - eye[1]];
        const t = (ap[0] * e[1] - ap[1] * e[0]) / den, u = (ap[0] * d[1] - ap[1] * d[0]) / den;
        if (t > 0 && u >= 0 && u <= 1 && t < best) { best = t; col = cols[k]; }
      }
      strip.push(col);
      if (i % 10 === 5) { g.strokeStyle = 'rgba(255,255,255,0.15)'; g.lineWidth = 1; g.beginPath(); g.moveTo(ox + eye[0] * s, oy - eye[1] * s); const L = isFinite(best) ? best : 6; g.lineTo(ox + (eye[0] + d[0] * L) * s, oy - (eye[1] + d[1] * L) * s); g.stroke(); }
    }
    g.fillStyle = cssVar('--accent'); g.beginPath(); g.arc(ox + eye[0] * s, oy - eye[1] * s, 6, 0, 7); g.fill();
    const sx = w * 0.1, sw = w * 0.8, sy = hh * 0.82;
    strip.forEach((col, i) => { g.fillStyle = col || cssVar('--line'); g.fillRect(sx + (sw * i) / N, sy, sw / N + 1, 18); });
    g.fillStyle = cssVar('--dim'); g.font = 13 * (window.devicePixelRatio || 1) + 'px Spectral, serif';
    g.fillText('Сверху — плоский мир. Снизу — всё, что видит плоское существо: одномерная полоска. Мы видим квадрат целиком, вместе с его «нутром»;', sx, sy + 44);
    g.fillText('так же четырёхмерец видит наши комнаты: сетчатка у него трёхмерная.', sx, sy + 64);
  }
  function setLower(on) { lowerOn = !!on; lower.hidden = !lowerOn; sliceCv.hidden = lowerOn; if (!lowerOn) dirty = true; }

  return {
    id: 'eye', title: 'Глаз', hint: 'Трёхмерная сетчатка четырёхмерного глаза', el: L.el,
    activate() {
      if (!R) {
        try { R = createRetinaRenderer(canvas); R.setScene(SCENES[st.scene].make()); } catch (e) { L.stage.append(h('div', { class: 'overlay hud' }, 'Нужен WebGL2: ' + e.message)); return; }
      }
      active = true; dirty = true; last = 0; passT = -1e9; raf = requestAnimationFrame(frame);
    },
    deactivate() { active = false; cancelAnimationFrame(raf); },
    setLower,
    getState() { return { sc: st.scene, ...(st.scene === 'poly' ? { ep: eyePoly } : {}), N: st.N, au: st.auto, a: st.ang.map((x) => Math.round(x * 180 / Math.PI)).join('_') }; },
    setState(s) {
      if (s.ep && POLYTOPES[s.ep] && POLYTOPES[s.ep].dim === 4) { eyePoly = s.ep; polySeg.set(s.ep); }
      if (s.sc && SCENES[s.sc]) { st.scene = s.sc; polyRow.hidden = s.sc !== 'poly'; sceneSeg.set(s.sc); sceneDefaults(s.sc); if (R) R.setScene(SCENES[s.sc].make()); }
      if (typeof s.N === 'number' && [24, 32, 48, 64].includes(s.N)) { st.N = s.N; resSeg.set(String(s.N)); }
      if ('au' in s) st.auto = s.au === 1 || s.au === '1';
      if (typeof s.a === 'string') s.a.split('_').forEach((v, k) => { if (k < 6 && isFinite(+v)) { st.ang[k] = +v * Math.PI / 180; sliders[k].set(+v); } });
      dirty = true;
    },
    redraw() { dirty = true; },
    exportCanvas() { if (lowerOn) return lower.querySelector('canvas'); if (R) R.draw(st, cssVar('--board')); return canvas; },
    _debug: { get R() { return R; }, camera, st, SCENES, computeRetina, lastCpu: () => lastCpu },
  };
}

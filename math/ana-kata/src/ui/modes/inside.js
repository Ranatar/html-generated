// Режим «Изнутри»: прогулка по восьми комнатам поверхности тессеракта.
import { h, facts, fmt, check, seg, slider, clearEl } from '../dom.js';
import { instrument } from '../layout.js';
import { fx } from '../tex.js';
import { riddleBox } from '../riddles.js';
import { tesseractHouse, setGravity, HALF } from '../../core/rooms.js';
import { gravityFromAngles, gravityTable, gravityLabel, support, slideAccel, faceName, FRICTION_DEG, G0 } from '../../core/gravity.js';
import { buildInstruments, INSTRUMENT_TITLES, findPeak } from '../../core/instruments.js';
import { sceneByCell, traceHouse, cameraRay } from '../../core/trace.js';
import {
  createWalker, stepWalker, cameraOf, avatarOf, ladderNear, climb, holonomy, resetFrame, toggleArrow, angleToStand,
  globalPos, EYE,
} from '../../core/walker.js';
import { toGlobal, geodesic } from '../../core/manifold.js';
import { norm, normalize, dot, sub, add, scale, axpy } from '../../core/vecn.js';
import { createInsideRenderer, INST_IDS } from '../../render/inside.js';
import { persp4, view3, fitCanvas, cssVar } from '../../render/project.js';
import { createAnt, stepAnt, drawAntWorld, cubeWorld } from '../../render/flat.js';

const DEG = 180 / Math.PI;
const PRESETS = {
  corridor: { title: 'Длинный коридор', note: 'Смотри вдоль нити: через четыре проёма видна собственная спина.', cell: 'E', p: [-1.4, -HALF + EYE, 0.32], fwd: [1, -0.03, 0] },
  edge: { title: 'У ребра', note: 'Столбы «Аны» видны дважды: свет огибает ребро с двух сторон. Включи «показать лучи» — оба пути (и третий, дальний) появятся на карте.', cell: 'N', p: [-1.1, -HALF + EYE, 1.5], fwd: [-0.24, -0.04, -0.97] },
  loop: { title: 'Обход ребра', note: 'Со стрелкой в руках — три комнаты вокруг ребра. Вернёшься в Юг, а стрелка повёрнута на 90°.', cell: 'S', p: [-2 + 0.3 * Math.SQRT1_2, -HALF + EYE, -0.3 * Math.SQRT1_2], fwd: [Math.SQRT1_2, 0, -Math.SQRT1_2], loop: true },
  downup: { title: 'Вниз и вверх', note: 'По лестнице в невесомый Подпол, насквозь — и снизу в противоположную комнату.', cell: 'E', ladder: true },
  quake: { title: 'Землетрясение', note: 'Развёртка сомкнулась: склейки появляются, и дом открывается проём за проёмом.', cell: 'E', p: [-1.6, -HALF + EYE, 0.2], fwd: [1, 0, -0.1], quake: true },
};

export function createInside(ctx) {
  const H = tesseractHouse(), I = buildInstruments(H), scene = sceneByCell(H, I);
  const L = instrument('inside');
  const canvas = h('canvas', { tabindex: 0 });
  const labels = h('div', { class: 'overlay labels' });
  const map = h('canvas', { class: 'overlay map' });
  const hud = h('div', { class: 'overlay hud' });
  const cross = h('div', { class: 'overlay crosshair' });
  const actions = h('div', { class: 'overlay actions' });
  const lower = h('div', { class: 'lower', hidden: true }, h('canvas'), h('span', { class: 'lower-tag' }, 'ступенью ниже: муравей на поверхности куба'));
  L.stage.append(canvas, labels, cross, map, hud, actions, lower);
  L.note.textContent = 'W A S D — идти, мышь с нажатой кнопкой — смотреть, Shift — быстрее. Нажатие на пол — шаг туда.';

  let W = createWalker(H, I, { cell: H.byKey.E, p: [-1.4, -HALF + EYE, 0], fwd: [1, 0, 0] });
  resetFrame(W);
  const st = { mask: 0x3fe, grid: 'wall', lines: true, body: true, q: 1, fov: 72, maxCross: 32, preset: '', rays: false, trail: false, sel: null, shadows: true };
  const trail = [];
  const INST_ROOM = { line: 'E', ring: 'W', tri: 'N', gyro: 'S', cols: 'A', sphere: 'K', meridian: 'D' };
  // лучи к столбам Аны: сцены из одного столба
  const colScenes = I.caps.map((c, i) => ({ c, i })).filter((o) => o.c.inst === 'cols').map(({ c, i }) => {
    const caps = H.M.cells.map(() => []), sph = H.M.cells.map(() => []);
    caps[c.cell].push({ ...c, id: i });
    return { color: c.color, scene: { caps, sph } };
  });
  let rays = [], raysAt = 0;
  function computeRays() {
    rays = [];
    const N = 1080;
    for (const cs of colScenes) {
      const hit = [];
      for (let k = 0; k < N; k++) {
        const a = (k / N) * 2 * Math.PI, v = [Math.cos(a), 0, Math.sin(a)];
        const r = traceHouse(H, cs.scene, W.cell, W.p, v, { maxCross: 3 });
        hit.push(r && r.kind === 'cap' && r.t < 12 ? r.t : 0);
      }
      // кластеры направлений и их середины
      for (let k = 0; k < N; k++) {
        if (!hit[k] || hit[(k + N - 1) % N]) continue;
        let e = k; while (hit[(e + 1) % N] && e - k < N) e++;
        const mid = ((k + e) / 2) % N, a = (mid / N) * 2 * Math.PI, v = [Math.cos(a), 0, Math.sin(a)];
        const len = hit[Math.round(mid) % N] || hit[k];
        const segs = geodesic(H.M, W.cell, W.p, v, len);
        const pts = [toGlobal(H.M, segs[0].cell, segs[0].a), ...segs.map((s) => toGlobal(H.M, s.cell, s.b))];
        rays.push({ color: cs.color, pts, len, dir: (a * 180) / Math.PI });
      }
    }
  }
  let R = null, raf = 0, active = false, last = 0, quakeT = -1, lowerOn = false;
  const ant = createAnt(cubeWorld().faces.findIndex((f) => f.key === 'x+'));
  const keys = new Set();
  let mouse = null, hover = null;

  // ── пульт ──
  const presetBtns = Object.entries(PRESETS).map(([k, p]) => h('button', { onclick: () => applyPreset(k), title: p.note }, p.title));
  const gridSeg = seg([['wall', 'обои'], ['rays', 'лучи'], ['both', 'оба'], ['off', 'выкл']], 'wall', (v) => { st.grid = v; ctx.onState(); });
  // ── тяготение ──
  const gst = { tilt: 0, az: 0, el: 0 }; // градусы
  const G_PRESETS = [
    ['вдоль −y (как строили)', { tilt: 0, az: 0, el: 0 }],
    ['20° к Востоку', { tilt: 20, az: 0, el: 0 }],
    ['40° к Ане', { tilt: 40, az: 0, el: 90 }],
    ['вдоль −w: дом на боку', { tilt: 90, az: 0, el: -90 }],
    ['по диагонали (−1, −1, −1, −1)', { tilt: 60, az: -135, el: -35.26 }],
    ['вверх по y', { tilt: 180, az: 0, el: 0 }],
  ];
  const gSl = [
    slider({ label: 'наклон от −y', min: 0, max: 180, step: 1, value: 0, show: (v) => fmt(v, 0) + '°', onInput: (v) => setG({ tilt: v }) }),
    slider({ label: 'куда: азимут в плоскости xz', min: -180, max: 180, step: 1, value: 0, show: (v) => fmt(v, 0) + '°', onInput: (v) => setG({ az: v }) }),
    slider({ label: 'куда: подъём к ана (+w)', min: -90, max: 90, step: 1, value: 0, show: (v) => fmt(v, 0) + '°', onInput: (v) => setG({ el: v }) }),
  ];
  const gLine = h('p', { class: 'hint' });
  function applyG() {
    const D = Math.PI / 180;
    const g = gravityFromAngles({ tilt: gst.tilt * D, az: gst.az * D, el: gst.el * D });
    setGravity(H, g);
    const chip = document.getElementById('gchip'); if (chip) chip.textContent = gravityLabel(g);
    gLine.textContent = 'g = (' + g.map((x) => fmt(x, 2)).join('; ') + ') м/с²';
    passKey = ''; tableKey = '';
  }
  function setG(part, silent) {
    Object.assign(gst, part);
    gSl[0].set(gst.tilt); gSl[1].set(gst.az); gSl[2].set(gst.el);
    applyG();
    if (!silent) ctx.onState();
  }
  const instChecks = Object.entries(INST_IDS).filter(([k]) => k !== 'rail' && k !== 'ladder').map(([k, id]) =>
    check(INSTRUMENT_TITLES[k], true, (on) => { st.mask = on ? st.mask | (1 << id) : st.mask & ~(1 << id); ctx.onState(); }));
  L.left.append(
    h('h2', null, 'Кривой дом'),
    h('p', { class: 'lede' }, 'Восемь кубических комнат — поверхность тессеракта. Вокруг каждого ребра сходятся три комнаты, а не четыре; вся кривизна — на рёбрах, в комнатах пространство плоское.'),
    h('h3', null, 'Пресеты'), h('div', { class: 'presets' }, presetBtns),
    h('h3', null, 'Тяготение'),
    h('p', { class: 'lede' }, 'Вектор тяготения в ℝ⁴ можно повернуть. В каждой комнате действует его часть, лежащая в пространстве комнаты; пол — та грань, в которую она давит, и он становится скатом. Круче ' + FRICTION_DEG + '° — скользишь; если «пол» оказался стеной с проёмом — падаешь в соседнюю комнату.'),
    h('div', { class: 'presets' }, G_PRESETS.map(([label, a]) => h('button', { onclick: () => setG(a) }, label))),
    ...gSl, gLine,
    h('h3', null, 'Приборы комнат'), ...instChecks,
    h('h3', null, 'Вид'),
    h('div', { class: 'lab' }, 'Координатная сетка: обои на стенах (линии x, y, z, w через ¼ м) или лучи в пространстве (прямые, где две координаты — целые)'),
    gridSeg,
    check('своё тело (видно сквозь петли)', true, (v) => { st.body = v; }),
    check('показать лучи к столбам Аны (на карте)', false, (v) => { st.rays = v; raysAt = 0; if (v) computeRays(); }),
    check('след пути на карте', false, (v) => { st.trail = v; trail.length = 0; }),
    check('тени от ламп', true, (v) => { st.shadows = v; }),
    check('в невесомости держать горизонт (без крена; поворот — только числом)', false, (v) => { st.hold = v; W.holdHorizon = v; }),
    h('div', { class: 'ctl' }, h('label', null, h('span', null, 'качество')), seg([['1', 'полное'], ['0.75', '¾'], ['0.5', '½']], '1', (v) => { st.q = +v; R && R.setScale(st.q); })),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { resetFrame(W); ctx.toast('Репер обнулён: отсчёт поворота — от этой комнаты'); } }, 'обнулить репер'),
      h('button', { class: 'btn', onclick: () => applyPreset('corridor') }, 'вернуться в Восток')),
    h('h3', null, 'Клавиши'),
    h('div', { class: 'keys', html: '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> идти или плыть · мышь — смотреть · <kbd>Shift</kbd> быстрее<br><kbd>R</kbd> подняться по лестнице в Купол · <kbd>F</kbd> спуститься в Подпол<br>в невесомости: <kbd>Space</kbd>/<kbd>C</kbd> вверх/вниз, <kbd>Q</kbd>/<kbd>E</kbd> крен<br><kbd>E</kbd> или <kbd>G</kbd> — взять или поставить стрелку в Юге<br>в невесомости толкаться можно только от поручня или стены — дальше по инерции' }),
    riddleBox([
      { q: 'Идёшь прямо по нити Востока. Через сколько комнат вернёшься в Восток?', answer: () => I.info.line.roomsCount, explain: 'Прямая обходит «экватор» из четырёх боковых комнат.' },
      { q: 'Куда ведёт люк в полу Востока?', answer: ['Подпол', 'в подпол'], explain: 'Все шесть полов выходят в одну невесомую комнату.' },
      { q: 'Окружность радиуса 1,2 м вокруг ребра: длина в метрах?', answer: () => I.info.ring.length, tol: 0.01, explain: 'Три четверти от 2π·1,2: у ребра 270°.' },
      { q: 'Сколькими путями вокруг ребра — через одну или две комнаты — свет от среднего столба приходит к глазу в точке пресета «У ребра»?', answer: 2, explain: 'По обе стороны ребра. Есть и третье, узкое изображение — свет, прошедший три проёма в обход другого ребра: дом замкнут, и длинных путей в нём много.' },
    ]),
  );

  // ── ввод ──
  const isTyping = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
  window.addEventListener('keydown', (e) => {
    if (!active || isTyping(e)) return;
    const k = e.code;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'Space', 'KeyC', 'ShiftLeft', 'ShiftRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) { keys.add(k); e.preventDefault(); }
    if (k === 'KeyR') doClimb(true);
    if (k === 'KeyF') doClimb(false);
    if (k === 'KeyG') doArrow();
    if (k === 'KeyE' && W.mode === 'walk') doAction();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { canvas.focus(); drag = { x: e.clientX, y: e.clientY, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse = { u: ((e.clientX - r.left) / r.width) * 2 - 1, v: 1 - ((e.clientY - r.top) / r.height) * 2 };
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    drag.x = e.clientX; drag.y = e.clientY;
    look.yaw += dx * 0.0045; look.pitch -= dy * 0.0045;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (drag && drag.moved < 4) clickFloor();
    drag = null;
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* уже отпущен */ }
  });
  canvas.addEventListener('pointerleave', () => { mouse = null; });
  const look = { yaw: 0, pitch: 0 };

  function doClimb(up) {
    if (climb(W, up)) ctx.toast(up ? 'Вверх по лестнице — в Купол' : 'Вниз по лестнице — в Подпол');
    else if (W.mode === 'walk') ctx.toast('Лестница — у люка в полу, подойди ближе');
  }
  function doArrow() {
    const r = toggleArrow(W);
    if (r === 'take') { resetFrame(W); ctx.toast('Стрелка в руках; репер обнулён в Юге'); }
    else if (r === 'put') ctx.toast('Стрелка на подставке: повёрнута на ' + fmt(Math.abs(W.arrowAngle || 0) * DEG, 1) + '°');
    else ctx.toast('Стрелка — на подставке в Юге');
  }
  function doAction() {
    const g = I.info.gyro;
    if (W.cell === g.cell && Math.hypot(W.p[0] - g.pos[0], W.p[2] - g.pos[2]) < 1.6) doArrow();
    else if (ladderNear(W)) ctx.toast('У лестницы: R — вверх в Купол, F — вниз в Подпол');
    else ctx.toast('Здесь нечего взять: E действует у стрелки в Юге');
  }
  function clickFloor() {
    if (!mouse) return;
    const cam = camNow();
    const v = cameraRay(cam, mouse.u, mouse.v);
    const hitAny = traceHouse(H, scene, cam.cell, cam.pos, v, { mask: (k) => (st.mask >> (INST_IDS[k] || 0)) & 1 || !INST_IDS[k] });
    // нажатие на прибор — его расчёт в паспорте
    const instOf = hitAny && (hitAny.kind === 'cap' ? I.caps[hitAny.id].inst : hitAny.kind === 'sphere' ? I.spheres[hitAny.id].inst : null);
    if (instOf && INST_ROOM[instOf]) { st.sel = INST_ROOM[instOf]; passKey = ''; updatePassport(); return; }
    st.sel = null;
    if (W.mode !== 'walk') return;
    const hit = traceHouse(H, scene, cam.cell, cam.pos, v, { mask: () => true });
    if (!hit || hit.kind !== 'wall') return;
    const c = H.M.cells[hit.cell], f = c.faces[hit.face];
    if (Math.abs(f.m[1]) < 0.5 || f.m[1] > 0) return; // только пол
    const hv = [v[0], 0, v[2]], hl = norm(hv);
    if (hl < 1e-6) return;
    const dist = hit.t * hl - 0.4;
    if (dist <= 0.05) return;
    const fwdH = normalize([W.fwd[0], 0, W.fwd[2]]), target = normalize(hv);
    const turn = Math.atan2(fwdH[0] * target[2] - fwdH[2] * target[0], dot(fwdH, target));
    W.auto = [{ turn: -turn }, { walk: dist }];
  }

  function camNow() {
    const c = cameraOf(W);
    return { ...c, fov: st.fov / DEG, aspect: canvas.clientWidth / Math.max(1, canvas.clientHeight) };
  }

  function applyPreset(k) {
    const p = PRESETS[k];
    st.preset = k;
    W = createWalker(H, I, { cell: H.byKey[p.cell], p: p.p || [0, -HALF + EYE, 0], fwd: p.fwd || [1, 0, 0] });
    W.holdHorizon = !!st.hold; trail.length = 0; st.sel = null;
    resetFrame(W);
    quakeT = -1;
    if (p.ladder) {
      const hd = H.rooms[W.cell].hatchDown;
      W.p = [hd.ladder.mid[0] - 0.6, -HALF + EYE, hd.ladder.mid[1] - 0.6];
      W.fwd = normalize([hd.ladder.mid[0] - W.p[0], 0, hd.ladder.mid[1] - W.p[2]]);
      W.auto = [{ wait: 0.6 }, { climb: 'down' }, { fly: 6 }];
    }
    if (p.loop) {
      W.arrow = { v: [1, 0, 0] };
      const Lg = 2 * Math.SQRT2;
      W.auto = [{ wait: 0.8 }, { walk: Lg - 0.3 }, { turn: Math.PI / 2 }, { walk: Lg }, { turn: Math.PI / 2 }, { walk: Lg }, { turn: Math.PI / 2 }, { walk: 0.3 }];
    }
    if (p.quake) quakeT = 0;
    ctx.toast(p.note);
    ctx.onState();
  }

  // ── карта: диаграмма Шлегеля тессеракта ──
  const MAPD = 2.9;
  function drawMap() {
    const { w, h: hh } = fitCanvas(map);
    const g = map.getContext('2d');
    g.clearRect(0, 0, w, hh);
    const cam = { yaw: 0.55, pitch: 0.42, dist: 14, scale: Math.min(w, hh) / 8.2, cx: w / 2, cy: hh / 2 + 4 };
    const P = H.M.P;
    const pr = (X) => { const p = persp4(X, MAPD + 2); return view3(p, cam); };
    const V = H.M.V.map(pr);
    g.lineCap = 'round';
    g.strokeStyle = cssVar('--line'); g.lineWidth = 1;
    for (const [a, b] of P.edges) { g.beginPath(); g.moveTo(V[a][0], V[a][1]); g.lineTo(V[b][0], V[b][1]); g.stroke(); }
    const ci = W.cell, cv = new Set(P.cells[ci].verts);
    g.strokeStyle = H.rooms[ci].color; g.lineWidth = 2.6;
    for (const [a, b] of P.edges) if (cv.has(a) && cv.has(b)) { g.beginPath(); g.moveTo(V[a][0], V[a][1]); g.lineTo(V[b][0], V[b][1]); g.stroke(); }
    if (st.rays) {
      g.lineWidth = 1.6;
      for (const r of rays) {
        g.strokeStyle = r.color; g.beginPath();
        r.pts.forEach((P4, i) => { const s = pr(P4); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); });
        g.stroke();
      }
    }
    if (st.trail && trail.length > 1) {
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.2; g.beginPath();
      trail.forEach((P4, i) => { const s = pr(P4); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); });
      g.stroke();
    }
    const X = globalPos(W);
    const q = pr(X);
    g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1;
    g.beginPath(); g.arc(q[0], q[1], 3.5, 0, 2 * Math.PI); g.fill(); g.stroke();
    // взгляд
    const tip = pr(toGlobal(H.M, W.cell, axpy(W.p, 0.9, W.fwd)));
    g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(tip[0], tip[1]); g.stroke();
    g.fillStyle = cssVar('--dim'); g.font = 10 * (window.devicePixelRatio || 1) + 'px sans-serif';
    g.fillText('карта: Ана снаружи, Ката внутри', 6, hh - 6);
  }

  // ── паспорт ──
  const passport = h('div');
  L.right.append(h('h2', null, 'Паспорт'), passport);
  function instrumentCard(key) {
    const inf = I.info;
    const card = (title, text, ...f) => h('div', { class: 'explain' }, h('h3', null, title), h('p', null, text), f.length ? fx(...f) : null);
    switch (key) {
      case 'E': return card('Замкнутая прямая', `Нить натянута на высоте глаз и идёт прямо — сквозь ${fmt(inf.line.roomsCount, 0)} комнаты: Восток, Север, Запад, Юг — и возвращается в себя.`, `L = ${fmt(inf.line.length, 3).replace(',', '{,}')}\\ \\text{м} = 4 \\cdot 4\\ \\text{м}`);
      case 'W': return card('Окружность у ребра', 'Кольцо вокруг вертикального ребра проходит через Запад, Юг и Ану: в каждой — четверть окружности.', `L = 3 \\cdot \\tfrac{\\pi}{2} r = ${fmt(inf.ring.length, 3).replace(',', '{,}')}\\ \\text{м}`, `2\\pi r = ${fmt(inf.ring.flat, 3).replace(',', '{,}')}\\ \\text{м};\\quad L / 2\\pi r = \\tfrac34`);
      case 'N': return card('Треугольник у ребра', 'Три прямые нити охватывают ребро Севера, Запада и Каты. Углы при вершинах — по транспортирам.', `\\alpha + \\beta + \\gamma = ${inf.tri.angles.map((a) => fmt(a * DEG, 1).replace(',', '{,}') + '^\\circ').join(' + ')} = ${fmt(inf.tri.sum * DEG, 1).replace(',', '{,}')}^\\circ`, '= 180^\\circ + 90^\\circ\\ (\\text{недостаток у ребра})');
      case 'S': return card('Стрелка-гироскоп', 'Возьми стрелку (G) и обойди ребро через три комнаты. Стрелку никто не поворачивает — её переносят параллельно, а вернётся она повёрнутой.', '\\Delta\\varphi = 2\\pi - 3 \\cdot \\tfrac{\\pi}{2} = \\tfrac{\\pi}{2}');
      case 'A': return card('Ряд столбов', 'Столбы стоят у ребра Аны, Запада и Севера. Из соседней комнаты свет приходит к глазу двумя путями — по обе стороны ребра.', '270^\\circ < 360^\\circ \\Rightarrow \\text{два пути при разносе } 90^\\circ\\text{–}180^\\circ');
      case 'K': return card('Сфера у вершины', 'Оболочка радиуса 1,5 м вокруг угла Каты продолжается в Восток, Юг и Подпол: у вершины сходятся четыре куба, а не восемь.', `S = 4 \\cdot \\tfrac{\\pi}{2} r^2 = 2\\pi r^2 = ${fmt(inf.sphere.area, 2).replace(',', '{,}')}\\ \\text{м}^2`, `4\\pi r^2 = ${fmt(inf.sphere.flat, 2).replace(',', '{,}')}\\ \\text{м}^2`);
      case 'D': return card('Полюс и шесть меридианов', 'Из середины Купола вниз через середину каждой боковой комнаты идут шесть прямых. Все сходятся в середине Подпола.', `L = 2 + 4 + 2 = ${fmt(inf.meridian.lens[0].len, 0)}\\ \\text{м} = 2\\cdot\\text{ребро}`);
      case 'P': return card('Противоположный полюс', 'Сюда сходятся меридианы Купола. Дом устроен как трёхмерная сфера: экватор из боковых комнат и два полюса.', '\\text{6 меридианов} \\to \\text{1 точка}');
      default: return null;
    }
  }
  let passKey = '';
  let tableKey = '';
  const gTableBox = h('div');
  function gravityTableEl() {
    const rows = gravityTable(H);
    const tbl = h('table', { class: 'doors-table' });
    tbl.append(h('tr', null, h('td', null, h('b', null, 'комната')), h('td', null, h('b', null, '|g| в ней')), h('td', null, h('b', null, 'пол')), h('td', null, h('b', null, 'уклон'))));
    for (const r of rows) tbl.append(h('tr', null,
      h('td', null, h('span', { class: 'swatch', style: { background: r.color } }), r.name),
      h('td', null, r.weightless ? 'невесомость' : fmt(r.mag, 2)),
      h('td', null, r.weightless ? '—' : r.floor),
      h('td', { class: r.sliding ? 'new' : '' }, r.weightless ? '—' : fmt((r.slope * 180) / Math.PI, 1) + '°' + (r.sliding ? ', скользко' : ''))));
    const nW = rows.filter((r) => r.weightless).length;
    return h('div', null, h('h3', null, 'Тяготение по комнатам'), tbl, h('p', { class: 'explain' }, nW ? `Невесомых комнат: ${nW}. Тяготение в них перпендикулярно всему их пространству.` : 'Невесомых комнат нет: тяготение не перпендикулярно ни одной комнате целиком.'));
  }
  function updatePassport() {
    const room = H.rooms[W.cell];
    const S = W.S || support(H.M, W.cell, H.g);
    const hol = holonomy(W), arr = angleToStand(W);
    const X = globalPos(W);
    const hv = hover;
    const supName = () => (S.weightless ? '—' : faceName(H, H.M.cells[W.cell].faces[S.face], W.cell));
    const rows = [
      ['комната', h('span', null, h('span', { class: 'swatch', style: { background: room.color } }), room.name)],
      ['тяготение', S.weightless ? 'невесомость' : fmt(S.mag, 2) + ' м/с²' + (S.mag < G0 - 1e-6 ? ' (из ' + fmt(G0, 2) + ')' : '')],
      S.weightless ? null : ['опора', supName() + ', уклон ' + fmt((S.slope * 180) / Math.PI, 1) + '°'],
      ['движение', W.mode === 'walk' ? (W.state === 'скользит' ? 'скользишь, ' + fmt(norm(W.slide), 1) + ' м/с' : W.state === 'упёрся' ? 'скатился и упёрся в стену' : 'ходьба') : W.mode === 'float' ? (S.weightless ? (W.grip ? 'полёт, рядом ' + W.grip : 'полёт по инерции, ' + fmt(norm(W.vel), 1) + ' м/с') : 'падение, ' + fmt(norm(W.vel), 1) + ' м/с') : 'лестница'],
      ['точка в ℝ⁴', '(' + X.map((x) => fmt(x, 2)).join('; ') + ')'],
      ['пройдено', fmt(W.distance, 1) + ' м, проёмов ' + W.crossings],
      ['поворот репера', hol === null ? 'вне комнаты отсчёта (' + H.rooms[W.refCell].name + ')' : fmt(hol * DEG, 1) + '°', 'ortho'],
      W.arrow ? ['стрелка', arr === null ? 'в руках' : fmt(Math.abs(arr) * DEG, 1) + '° к подставке', 'ortho'] : (W.cell === I.info.gyro.cell ? ['стрелка на подставке', fmt(Math.abs(Math.atan2(W.standDir[2], W.standDir[0])) * DEG, 1) + '° от исходного', 'ortho'] : null),
      hv ? ['под курсором', hv] : null,
      st.rays ? ['лучей к столбам', rays.length + ' (столбов ' + colScenes.length + ')'] : null,
    ];
    clearEl(passport);
    passport.append(facts(rows));
    if (S.weightless) passport.append(h('p', { class: 'explain' }, 'Тяготение здесь перпендикулярно всему пространству комнаты: оно прижимает её «пол» в четвёртом измерении, а внутри ничего не весит.'));
    else if (slideAccel(S) > 0) passport.append(h('p', { class: 'explain' }, 'Пол круче угла трения (' + FRICTION_DEG + '°): скатываешься, пока не упрёшься в стену.'));
    const card = instrumentCard(st.sel || room.key);
    if (card) passport.append(st.sel && st.sel !== room.key ? h('p', { class: 'stage-note' }, 'Прибор, на который ты нажал (нажми на стену — вернуться к прибору этой комнаты):') : null, card);
    if (st.preset && PRESETS[st.preset]) passport.append(h('p', { class: 'stage-note' }, PRESETS[st.preset].note));
    const tk = H.g.join();
    if (tk !== tableKey) { tableKey = tk; clearEl(gTableBox); gTableBox.append(gravityTableEl()); }
    passport.append(gTableBox);
  }
  function hoverInfo() {
    if (!mouse) { hover = null; return; }
    const cam = camNow();
    const hit = traceHouse(H, scene, cam.cell, cam.pos, cameraRay(cam, mouse.u, mouse.v), { mask: (k) => (st.mask >> (INST_IDS[k] || 0)) & 1 || !INST_IDS[k], avatar: st.body ? avatarOf(W) : null });
    if (!hit) { hover = null; return; }
    const room = H.rooms[hit.cell].name;
    const what = hit.kind === 'wall' ? (Math.abs(H.M.cells[hit.cell].faces[hit.face].m[1]) > 0.5 ? (H.M.cells[hit.cell].faces[hit.face].m[1] < 0 ? 'пол' : 'потолок') : 'стена')
      : hit.kind === 'cap' ? (INSTRUMENT_TITLES[I.caps[hit.id].inst] || 'прибор').toLowerCase()
        : hit.kind === 'sphere' ? (INSTRUMENT_TITLES[I.spheres[hit.id].inst] || 'прибор').toLowerCase() : hit.kind === 'avatar' ? 'ты сам' : 'туман';
    hover = `${what}, ${room}; ${fmt(hit.t, 1)} м, проёмов ${hit.crossings}`;
  }

  // ── подписи приборов текущей комнаты ──
  function drawLabels(cam) {
    clearEl(labels);
    const w = canvas.clientWidth, hh = canvas.clientHeight, tf = Math.tan(cam.fov / 2);
    for (const lb of I.labels) {
      if (lb.cell !== W.cell || !((st.mask >> INST_IDS[lb.inst]) & 1)) continue;
      const d = sub(lb.p, cam.pos), z = dot(d, cam.fwd);
      if (z < 0.3 || z > 9) continue;
      const u = dot(d, cam.right) / (z * tf * cam.aspect), v = dot(d, cam.up) / (z * tf);
      if (Math.abs(u) > 1 || Math.abs(v) > 1) continue;
      labels.append(h('span', { style: { left: ((u + 1) / 2) * w + 'px', top: ((1 - v) / 2) * hh + 'px' } }, lb.text));
    }
  }
  function updateActions() {
    clearEl(actions);
    if (ladderNear(W)) {
      actions.append(h('button', { onclick: () => doClimb(false) }, '↓ в Подпол (F)'), h('button', { onclick: () => doClimb(true) }, '↑ в Купол (R)'));
    }
    const g = I.info.gyro;
    if (W.cell === g.cell && Math.hypot(W.p[0] - g.pos[0], W.p[2] - g.pos[2]) < 1.6) actions.append(h('button', { onclick: doArrow }, W.arrow ? 'поставить стрелку (G)' : 'взять стрелку (G)'));
  }

  // ── кадр ──
  let tPass = 0, tHover = 0;
  function frame(t) {
    if (!active) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    if (lowerOn) { antFrame(dt); return; }
    const k = (c) => keys.has(c);
    const input = {
      fx: (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0),
      sx: (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0),
      ux: (k('Space') ? 1 : 0) - (k('KeyC') ? 1 : 0),
      yaw: look.yaw + ((k('ArrowRight') ? 1 : 0) - (k('ArrowLeft') ? 1 : 0)) * 1.6 * dt,
      pitch: look.pitch, roll: ((k('KeyE') ? 1 : 0) - (k('KeyQ') ? 1 : 0)) * 1.2 * dt,
      run: k('ShiftLeft') || k('ShiftRight'),
    };
    look.yaw = 0; look.pitch = 0;
    if (input.fx || input.sx) W.auto = null;
    stepWalker(W, input, dt);
    ctx.shared.visitor = { X: globalPos(W), cell: W.cell };
    if (st.trail) { const X4 = ctx.shared.visitor.X, lt = trail[trail.length - 1]; if (!lt || Math.hypot(...X4.map((x, i) => x - lt[i])) > 0.15) { trail.push(X4); if (trail.length > 1500) trail.shift(); } }
    if (quakeT >= 0) { quakeT += dt; st.maxCross = Math.min(32, Math.floor(quakeT * 4)); if (quakeT > 8) quakeT = -1; } else st.maxCross = 32;
    const cam = camNow();
    R.uniforms.uMask.value = st.mask; R.uniforms.uLines.value = st.grid === 'wall' || st.grid === 'both' ? 1 : 0; R.uniforms.uRays.value = st.grid === 'rays' || st.grid === 'both' ? 1 : 0; R.uniforms.uMaxCross.value = st.maxCross;
    R.uniforms.uDraft.value = document.body.classList.contains('theme-draft') ? 1 : 0;
    R.uniforms.uFog.value.set(cssVar('--fog') || '#05060d');
    const av = st.body ? avatarOf(W) : null;
    let arrow = null;
    if (W.arrow) { const a = avatarOf(W); arrow = { pos: add(add(a.feet, scale(a.up, 1.15)), scale(a.fwd, 0.45)), dir: normalize(W.arrow.v) }; }
    const gy = I.info.gyro, stand = W.arrow ? null : { cell: gy.cell, pos: gy.pos, dir: W.standDir };
    R.uniforms.uShadows.value = st.shadows ? 1 : 0;
    R.setView(cam, av, arrow, stand);
    R.render();
    drawLabels(cam);
    hud.replaceChildren(h('span', { class: 'swatch', style: { background: H.rooms[W.cell].color } }), H.rooms[W.cell].name + (W.S && W.S.weightless ? ' · невесомость' : W.state && W.state !== 'стоит' ? ' · ' + W.state : ''));
    if (st.rays && t - raysAt > 900) { raysAt = t; computeRays(); }
    if (t - tPass > 200) { tPass = t; drawMap(); updateActions(); if (t - tHover > 250) { tHover = t; hoverInfo(); } updatePassport(); ctx.onState(); }
  }

  // ── ступенью ниже ──
  function antFrame(dt) {
    const k = (c) => keys.has(c);
    stepAnt(ant, (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0), (k('KeyA') ? 1 : 0) - (k('KeyD') ? 1 : 0),
      ((k('KeyQ') || k('ArrowLeft') ? 1 : 0) - (k('KeyE') || k('ArrowRight') ? 1 : 0)) * 1.8 * dt + -look.yaw, dt);
    look.yaw = 0; look.pitch = 0;
    const info = drawAntWorld(lower.querySelector('canvas'), ant, 9, 140);
    hud.replaceChildren('муравей на грани «' + info.faceName + '»');
    if (performance.now() - tPass > 300) {
      tPass = performance.now();
      clearEl(passport);
      const a = Math.atan2(ant.T[0][1], ant.T[0][0]);
      passport.append(facts([
        ['грань', info.faceName], ['поворот репера', ant.face === ant.ref ? fmt(Math.abs(a) * DEG, 1) + '°' : 'вне грани отсчёта', 'ortho'],
      ]), h('div', { class: 'explain' },
        h('p', null, 'Плоский житель поверхности куба. Картинка — его мир: каждая точка — конец прямой, выпущенной из муравья. У вершины сходятся три квадрата (270°), поэтому за вершинами всё двоится, как столбы у ребра в доме.'),
        h('p', null, 'Прямо вперёд — через четыре грани обратно. Обойди вершину: репер повернётся на 90°. Это та же голономия, что у ребра тессеракта, на ступень ниже.'),
        h('p', { class: 'keys', html: '<kbd>W</kbd>/<kbd>S</kbd> вперёд-назад · <kbd>A</kbd>/<kbd>D</kbd> вбок · <kbd>Q</kbd>/<kbd>E</kbd> или мышь — поворот' })));
    }
  }

  function setLower(on) {
    lowerOn = !!on;
    lower.hidden = !lowerOn;
    map.hidden = lowerOn; cross.hidden = lowerOn; labels.hidden = lowerOn; actions.hidden = lowerOn;
  }

  return {
    id: 'inside', title: 'Изнутри', hint: 'Прогулка по восьми комнатам поверхности тессеракта', el: L.el,
    activate() {
      if (!R) {
        try { R = createInsideRenderer(canvas, H, I); R.setScale(st.q); } catch (e) {
          L.stage.append(h('div', { class: 'overlay hud', style: { top: '50%', left: '20%' } }, 'Для вида изнутри нужен WebGL2: ' + e.message));
          return;
        }
      }
      active = true; last = 0; raf = requestAnimationFrame(frame); canvas.focus();
    },
    deactivate() { active = false; cancelAnimationFrame(raf); keys.clear(); },
    setLower,
    getState() {
      const r = (x) => Math.round(x * 1000) / 1000;
      return { c: H.rooms[W.cell].key, px: r(W.p[0]), py: r(W.p[1]), pz: r(W.p[2]), fx: r(W.fwd[0]), fy: r(W.fwd[1]), fz: r(W.fwd[2]), mk: st.mask, ...(st.preset ? { pr: st.preset } : {}), ...(gst.tilt ? { gt: gst.tilt, ga: gst.az, ge: gst.el } : {}), ...(st.grid !== 'wall' ? { gr: st.grid } : {}) };
    },
    setState(s) {
      setG({ tilt: +s.gt || 0, az: +s.ga || 0, el: +s.ge || 0 }, true);
      st.grid = ['wall', 'rays', 'both', 'off'].includes(s.gr) ? s.gr : 'wall'; gridSeg.set(st.grid);
      if (s.pr && PRESETS[s.pr] && s.c === undefined) { applyPreset(s.pr); return; }
      if (s.c && H.byKey[s.c] !== undefined) {
        W = createWalker(H, I, { cell: H.byKey[s.c], p: [+s.px || 0, +s.py || -HALF + EYE, +s.pz || 0], fwd: [+s.fx || 1, +s.fy || 0, +s.fz || 0] });
        resetFrame(W);
      }
      if (typeof s.mk === 'number') st.mask = s.mk;
      if (s.pr && PRESETS[s.pr]) st.preset = s.pr;
      if (s.run && PRESETS[s.run]) applyPreset(s.run);
    },
    redraw() { if (!active) return; drawMap(); },
    exportCanvas() { if (lowerOn) return lower.querySelector('canvas'); if (R) R.render(); return canvas; },
    // для оснастки
    _debug: { H, I, scene, get W() { return W; }, get R() { return R; }, camNow, applyPreset },
  };
}

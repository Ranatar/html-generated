// Режим «Фокусы»: шесть опытов четвёртого измерения, у каждого — проверка расчётом.
import * as THREE from 'three';
import { h, facts, fmt, seg, slider, clearEl } from '../dom.js';
import { instrument } from '../layout.js';
import { md, fx } from '../tex.js';
import { TRICKS, knotCurve, KNOT } from '../../core/tricks.js';
import { sliceBodies } from '../../core/slice.js';
import { villaVisibility, sceneVilla } from '../../core/retina.js';
import { createRetinaRenderer } from '../../render/retina.js';
import { cssVar, fitCanvas, anaKataColor } from '../../render/project.js';
import { riddleBox } from '../riddles.js';

const E0 = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];

export function createTricks(ctx) {
  const L = instrument('tricks');
  const canvas = h('canvas');
  const eyeCanvas = h('canvas', { hidden: true });
  const side = h('canvas', { class: 'overlay map', style: { width: '230px', height: '150px' } });
  const lower = h('div', { class: 'lower', hidden: true }, h('canvas'), h('span', { class: 'lower-tag' }, 'ступенью ниже'));
  L.stage.append(canvas, eyeCanvas, side, lower);
  L.note.textContent = 'Срез w = 0 — то, что видел бы трёхмерный наблюдатель. Вставка справа внизу — вид «сбоку по ана»: горизонталь x, вертикаль w, линия — наш срез.';
  const st = { tr: 'chest', t: 0, play: false, yaw: 0.6, pitch: 0.35, zoom: 1 };
  let R = null, RE = null, active = false, raf = 0, last = 0, dirty = true, lowerOn = false;
  const checks = {};

  const trSeg = seg(TRICKS.map((T) => [T.key, T.title]), st.tr, (v) => { st.tr = v; st.t = 0; tSl.set(0); dirty = true; showTrick(); ctx.onState(); });
  const tSl = slider({ label: 'время опыта', min: 0, max: 1, step: 0.001, value: 0, show: (v) => fmt(v * 100, 0) + ' %', onInput: (v) => { st.t = v; st.play = false; dirty = true; ctx.onState(); } });
  const desc = h('p', { class: 'lede' });
  L.left.append(
    h('h2', null, 'Фокусы'),
    h('p', { class: 'lede' }, 'Что можно сделать, имея лишнее направление. Трёхмерный наблюдатель видит только срез — и для него это чудеса: так в 1877 году медиум Слейд «развязывал» узлы перед Цёлльнером.'),
    trSeg, desc, tSl,
    h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: () => { st.play = true; if (st.t >= 1) st.t = 0; } }, '▶ показать'), h('button', { class: 'btn', onclick: () => { st.play = false; } }, '❚❚')),
    riddleBox([
      { q: 'Глом радиуса 0,7 м: при каком |w| центра (в метрах) срез — шар радиуса 0,42 м?', answer: Math.sqrt(0.49 - 0.42 * 0.42), tol: 0.003, explain: 'w = √(R² − r²) = 0,56.' },
      { q: 'На сколько градусов надо повернуть перчатку в плоскости xw, чтобы получить зеркальную?', answer: 180, explain: 'R_xw(π): x ↦ −x, w ↦ −w; в срезе w = 0 — отражение.' },
    ]),
  );
  const passport = h('div');
  L.right.append(h('h2', null, 'Проверка'), passport);
  const T = () => TRICKS.find((x) => x.key === st.tr);

  function initThree() {
    const gl2 = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true });
    const renderer = new THREE.WebGLRenderer({ canvas, context: gl2 || undefined, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.02, 50);
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const dl = new THREE.DirectionalLight(0xffffff, 0.8); dl.position.set(1, 2, 1.5); scene.add(dl);
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    mesh.frustumCulled = false; scene.add(mesh);
    const grid = new THREE.GridHelper(4, 16, 0x39406a, 0x22284a); grid.position.y = -0.62; scene.add(grid);
    R = { renderer, scene, camera, mesh, grid };
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (!drag) return; st.yaw -= (e.clientX - drag.x) * 0.006; st.pitch = Math.max(-1.4, Math.min(1.4, st.pitch + (e.clientY - drag.y) * 0.006)); drag.x = e.clientX; drag.y = e.clientY; });
    canvas.addEventListener('pointerup', () => { drag = null; });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); st.zoom = Math.max(0.4, Math.min(3, st.zoom * Math.exp(-e.deltaY * 0.001))); }, { passive: false });
  }
  let lastSl = null;
  function sliceNow(t) {
    const tr = T();
    lastSl = sliceBodies(tr.bodies(t), [0, 0, 0, 0], E0);
    return lastSl;
  }
  function setMesh(sl) {
    const n = sl.count, g = R.mesh.geometry;
    const pos = new Float32Array(sl.pos.subarray(0, n * 3)), nrm = new Float32Array(sl.nrm.subarray(0, n * 3)), col = new Float32Array(sl.col.subarray(0, n * 3));
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setDrawRange(0, n);
    const glass = st.tr === 'chest';
    R.mesh.material.transparent = glass; R.mesh.material.opacity = glass ? 0.42 : 1; R.mesh.material.depthWrite = !glass; R.mesh.material.needsUpdate = true;
  }
  function render3() {
    const w = canvas.clientWidth, hh = canvas.clientHeight;
    const sz = R.renderer.getSize(new THREE.Vector2());
    if (sz.x !== w || sz.y !== hh) R.renderer.setSize(w, hh, false);
    R.camera.aspect = w / Math.max(1, hh); R.camera.updateProjectionMatrix();
    const d = 3.6 / st.zoom;
    R.camera.position.set(d * Math.cos(st.pitch) * Math.sin(st.yaw), d * Math.sin(st.pitch) + 0.2, d * Math.cos(st.pitch) * Math.cos(st.yaw));
    R.camera.lookAt(0, 0.1, 0);
    R.grid.position.y = st.tr === 'wall' ? 0 : -0.62;
    R.scene.background = new THREE.Color(cssVar('--board') || '#070914');
    R.renderer.render(R.scene, R.camera);
  }

  // ── вид сбоку по ана: x по горизонтали, w по вертикали ──
  function drawSide() {
    const { w, h: hh } = fitCanvas(side);
    const g = side.getContext('2d');
    g.clearRect(0, 0, w, hh);
    const night = document.body.classList.contains('theme-night');
    const s = Math.min(w / 3.6, hh / 1.6), ox = w / 2, oy = hh / 2;
    const X = (x) => ox + x * s, Y = (wv) => oy - wv * s;
    g.strokeStyle = cssVar('--accent'); g.setLineDash([4, 3]); g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(w, Y(0)); g.stroke(); g.setLineDash([]);
    g.fillStyle = anaKataColor(0.9, night); g.font = 10 * (window.devicePixelRatio || 1) + 'px sans-serif'; g.fillText('ана', 4, 12 * (window.devicePixelRatio || 1));
    g.fillStyle = anaKataColor(-0.9, night); g.fillText('ката', 4, hh - 4);
    const tr = T();
    if (tr.side) {
      const sd = tr.side();
      g.fillStyle = cssVar('--dim');
      for (const o of sd.objects) g.fillRect(X(o.lo[0]), Y(o.hi[3]), (o.hi[0] - o.lo[0]) * s, (o.hi[3] - o.lo[3]) * s);
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.beginPath();
      for (let k = 0; k <= 60; k++) { const p = tr.path(k / 60); k ? g.lineTo(X(p[0]), Y(p[3])) : g.moveTo(X(p[0]), Y(p[3])); }
      g.stroke();
      const p = tr.path(st.t);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(X(p[0]), Y(p[3]), sd.r * s, 0, 7); g.globalAlpha = 0.7; g.fill(); g.globalAlpha = 1;
    } else if (tr.key === 'knot') {
      const P = knotCurve(st.t, 160);
      g.strokeStyle = '#ff9a7a'; g.lineWidth = KNOT.r * s * 2; g.beginPath();
      P.forEach((q, i) => (i ? g.lineTo(X(q[0]), Y(q[3])) : g.moveTo(X(q[0]), Y(q[3]))));
      g.closePath(); g.stroke(); g.lineWidth = 1;
    } else if (tr.key === 'glove') {
      const th = Math.PI * Math.min(1, Math.max(0, st.t));
      g.strokeStyle = '#e88ad8'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(X(-0.45 * Math.cos(th)), Y(-0.45 * Math.sin(th))); g.lineTo(X(0.45 * Math.cos(th)), Y(0.45 * Math.sin(th))); g.stroke(); g.lineWidth = 1;
      g.fillStyle = cssVar('--dim'); g.fillText('тело поворачивается в плоскости xw', 4, hh / 2 - 6);
    } else if (tr.key === 'pass') {
      const wv = -0.95 + 1.9 * st.t;
      g.strokeStyle = '#8fe0ff'; g.beginPath(); g.arc(X(0), Y(wv), 0.7 * s, 0, 7); g.stroke();
    }
  }

  function updatePassport() {
    const tr = T();
    clearEl(passport);
    passport.append(h('h3', null, tr.title), h('p', { class: 'explain' }, tr.short));
    if (tr.key === 'inside') {
      const v = villaVisibility(32);
      passport.append(facts([['видно объектов', v.visible + ' из ' + v.total, v.ok ? 'ortho' : '']]), h('p', { class: v.ok ? 'explain' : 'model' }, (v.ok ? '✓ ' : '✗ ') + 'Каждая комната и каждая вещь видны глазом, стоящим в стороне по ана, и ничто ничего не заслоняет.'));
      return;
    }
    let res = checks[tr.key];
    if (!res) {
      res = tr.key === 'pass' ? tr.check((t) => { const s = sliceBodies(tr.bodies(t), [0, 0, 0, 0], E0); let m = 0; for (let i = 0; i < s.count; i++) m = Math.max(m, Math.hypot(s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2])); return m; }) : tr.check();
      checks[tr.key] = res;
    }
    passport.append(h('div', { class: 'explain' }, h('p', { class: res.ok ? '' : 'model' }, res.ok ? '✓ проверка пройдена' : '✗ проверка не прошла'), h('p', null, md(res.text))));
    if (tr.key === 'pass' && lastSl) {
      let m = 0; for (let i = 0; i < lastSl.count; i++) m = Math.max(m, Math.hypot(lastSl.pos[i * 3], lastSl.pos[i * 3 + 1], lastSl.pos[i * 3 + 2]));
      passport.append(facts([['w центра', fmt(-0.95 + 1.9 * st.t, 3)], ['радиус среза', fmt(m, 3) + ' м'], ['√(R² − w²)', fmt(tr.radius(st.t), 3) + ' м']]), fx('r(w) = \\sqrt{R^2 - w^2}'));
    }
    if (tr.key === 'glove') passport.append(fx('R_{xw}(\\pi):\\ (x, y, z, w) \\mapsto (-x, y, z, -w)'));
    if (tr.key === 'knot') passport.append(fx('f(A) = (-A^3)^{-w(D)}\\,\\langle D \\rangle'), h('p', { class: 'stage-note' }, 'Многочлен Кауфмана (нормированная скобка) — инвариант узла: у тривиального узла он равен 1. Считается по диаграмме — проекции трубки на плоскость (x, y).'));
  }
  function showTrick() {
    const tr = T();
    desc.textContent = tr.short;
    const isEye = !!tr.eye;
    canvas.hidden = isEye; eyeCanvas.hidden = !isEye;
    side.hidden = isEye || lowerOn;
    tSl.hidden = isEye;
    if (isEye && !RE) {
      try { RE = createRetinaRenderer(eyeCanvas); RE.setScene(sceneVilla()); } catch (e) { /* без WebGL2 */ }
    }
    updatePassport();
  }
  function frame(t) {
    if (!active) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    if (st.play) { st.t = Math.min(1, st.t + dt / 6); tSl.set(st.t); dirty = true; if (st.t >= 1) { st.play = false; ctx.onState(); } }
    if (lowerOn) { drawLower(); return; }
    const tr = T();
    if (tr.eye) {
      if (RE) {
        if (dirty) { dirty = false; const v = villaVisibility(8); RE.compute({ ...v.cam }, 48); }
        RE.vu.uOpacity.value = 0.22;
        RE.draw({ yaw: st.yaw, pitch: st.pitch, zoom: st.zoom }, cssVar('--board'));
      }
      return;
    }
    if (dirty) { dirty = false; setMesh(sliceNow(st.t)); drawSide(); if (tr.key === 'pass') updatePassport(); }
    render3();
  }

  // ── ступенью ниже: те же фокусы на плоскости, третья ось — «ана» плоского мира ──
  function drawLower() {
    const c = lower.querySelector('canvas');
    const { w, h: hh } = fitCanvas(c);
    const g = c.getContext('2d');
    g.fillStyle = cssVar('--board'); g.fillRect(0, 0, w, hh);
    const night = document.body.classList.contains('theme-night');
    const s = Math.min(w, hh) / 6, ox = w / 2, oy = hh * 0.6;
    // косоугольная проекция: плоскость (x, y) лежит, третья ось z — вверх
    const P = (x, y, z) => [ox + (x + y * 0.5) * s, oy - (y * 0.35 + z) * s];
    const poly = (pts, fill, stroke) => { g.beginPath(); pts.forEach((p, i) => { const q = P(...p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.stroke(); } };
    poly([[-2.6, -1.6, 0], [2.6, -1.6, 0], [2.6, 1.6, 0], [-2.6, 1.6, 0]], night ? 'rgba(80,90,150,0.18)' : 'rgba(120,110,90,0.12)', cssVar('--line'));
    const ph = (t) => ({ a: Math.min(1, Math.max(0, t * 3)), b: Math.min(1, Math.max(0, t * 3 - 1)), c: Math.min(1, Math.max(0, t * 3 - 2)) });
    const { a, b, c: cc } = ph(st.t);
    const lift = 0.9 * (a - cc);
    const text = [];
    const circle = (x, y, z, r, col) => { g.beginPath(); for (let k = 0; k <= 40; k++) { const ang = k / 40 * 2 * Math.PI; const q = P(x + r * Math.cos(ang), y + r * Math.sin(ang), z); k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.fillStyle = col; g.fill(); };
    switch (st.tr) {
      case 'chest':
        poly([[-0.8, -0.8, 0], [0.8, -0.8, 0], [0.8, 0.8, 0], [-0.8, 0.8, 0]], null, '#9a8a74'); g.lineWidth = 3; poly([[-0.8, -0.8, 0], [0.8, -0.8, 0], [0.8, 0.8, 0], [-0.8, 0.8, 0]], null, '#9a8a74'); g.lineWidth = 1;
        circle(2 * b, 0, lift, 0.3, lift > 0.02 ? anaKataColor(0.8, night) : '#ffd27a');
        text.push('Монета в запертом квадрате: плоскому жителю её не достать. Поднимем её по третьей оси — и опустим снаружи.');
        break;
      case 'knot': {
        circle(0, 0, 0, 0.12, '#ccc');
        g.strokeStyle = '#ff9a7a'; g.lineWidth = 3; g.beginPath();
        for (let k = 0; k <= 60; k++) { const ang = k / 60 * 2 * Math.PI; const q = P(0.7 * Math.cos(ang) + 2 * b, 0.7 * Math.sin(ang), lift); k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }
        g.stroke(); g.lineWidth = 1;
        text.push('Петля вокруг гвоздя: в плоскости её не снять, не порвав. Поднимем по третьей оси — снимется.');
        break;
      }
      case 'glove': {
        const th = Math.PI * Math.min(1, Math.max(0, st.t));
        const G = [[0, 0], [0.9, 0], [0.9, 0.3], [0.3, 0.3], [0.3, 1.2], [0, 1.2]];
        g.beginPath(); G.forEach(([x, y], i) => { const q = P(x * Math.cos(th) - 0.45, y, x * Math.sin(th)); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.fillStyle = '#e88ad8'; g.fill();
        text.push('Буква «Г» повёрнута на 180° вокруг оси в плоскости: она уходит в третье измерение и возвращается зеркальной.');
        break;
      }
      case 'wall': {
        g.strokeStyle = '#8a96b0'; g.lineWidth = 4; const p0 = P(0, -1.5, 0), p1 = P(0, 1.5, 0); g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke(); g.lineWidth = 1;
        circle(-1.4 + 2.8 * b, 0, lift, 0.22, lift > 0.02 ? anaKataColor(0.8, night) : '#9fffc0');
        text.push('Для плоского жителя линия — непреодолимая стена. По третьей оси её просто переступают.');
        break;
      }
      case 'inside': {
        const rooms = [[-2, -1.2, 1.6, 1.2], [-0.4, -1.2, 1.6, 1.2], [1.2, -1.2, 1, 1.2], [-2, 0, 2, 1.4], [0, 0, 2.2, 1.4]];
        const colors = ['#c9b48a', '#b8613f', '#4a5aa8', '#7f9a84', '#c8963e'];
        rooms.forEach(([x, y, ww, hh2], i) => poly([[x, y, 0], [x + ww, y, 0], [x + ww, y + hh2, 0], [x, y + hh2, 0]], colors[i], '#ddd'));
        const eye = P(0, -2.4, 2.4); g.fillStyle = cssVar('--accent'); g.beginPath(); g.arc(eye[0], eye[1], 6, 0, 7); g.fill();
        text.push('Плоский дом сверху: нам видны все его комнаты сразу, со всем содержимым. Так четырёхмерец видит наши дома.');
        break;
      }
      case 'pass': {
        const zc = -1.2 + 2.4 * st.t, r = 0.9;
        g.strokeStyle = anaKataColor(zc / 1.2, night); g.beginPath(); for (let k = 0; k <= 40; k++) { const ang = k / 40 * 2 * Math.PI; const q = P(r * Math.cos(ang) * 0.35, 0, zc + r * Math.sin(ang)); k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke();
        if (Math.abs(zc) < r) circle(0, 0, 0, Math.sqrt(r * r - zc * zc), '#8fe0ff');
        text.push('Шар проходит сквозь Флатландию: житель видит круг, который рождается из точки, растёт и стягивается обратно — как у Абботта.');
        break;
      }
      default:
    }
    g.fillStyle = cssVar('--dim'); g.font = 13 * (window.devicePixelRatio || 1) + 'px Spectral, serif';
    text.forEach((tx, i) => g.fillText(tx, 14, 54 * (window.devicePixelRatio || 1) + i * 20));
  }
  function setLower(on) { lowerOn = !!on; lower.hidden = !lowerOn; side.hidden = lowerOn || !!T().eye; if (!lowerOn) dirty = true; }

  return {
    id: 'tricks', title: 'Фокусы', hint: 'Ларец, узел, перчатка, стена, всё нутро, глом сквозь срез', el: L.el,
    activate() { if (!R) initThree(); showTrick(); active = true; dirty = true; last = 0; raf = requestAnimationFrame(frame); },
    deactivate() { active = false; cancelAnimationFrame(raf); },
    setLower,
    getState() { return { tr: st.tr, t: Math.round(st.t * 1000) / 1000 }; },
    setState(s) {
      if (s.tr && TRICKS.some((x) => x.key === s.tr)) { st.tr = s.tr; trSeg.set(s.tr); }
      if (typeof s.t === 'number') { st.t = Math.max(0, Math.min(1, s.t)); tSl.set(st.t); }
      dirty = true; if (R) showTrick();
    },
    redraw() { dirty = true; },
    exportCanvas() { if (lowerOn) return lower.querySelector('canvas'); if (T().eye) return eyeCanvas; if (R) render3(); return canvas; },
  };
}

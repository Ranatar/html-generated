// Режим «Сечение»: дом из восьми гиперкомнат, посетитель видит трёхмерный срез своей гиперплоскостью.
import * as THREE from 'three';
import { h, facts, fmt, check, slider, clearEl, seg } from '../dom.js';
import { instrument } from '../layout.js';
import { fx } from '../tex.js';
import { riddleBox } from '../riddles.js';
import { house4, nearBodies, room4Of, ROOMS4, H4 } from '../../core/house4.js';
import { createBody4, step4, turn4, frame4, bakeTilt, collide4 } from '../../core/body4.js';
import { honeyHouse, stepHoney, walkProject, chuteNear, doChute, HONEY } from '../../core/honeycomb.js';
import { sliceBodies } from '../../core/slice.js';
import { cssVar, fitCanvas, anaKataColor } from '../../render/project.js';
import { touchPad } from '../touch.js';

const DEG = 180 / Math.PI;

export function createSlice(ctx) {
  const L = instrument('slice');
  const canvas = h('canvas', { tabindex: 0 });
  const map = h('canvas', { class: 'overlay map' });
  const hud = h('div', { class: 'overlay hud' });
  const lower = h('div', { class: 'lower', hidden: true }, h('canvas'), h('span', { class: 'lower-tag' }, 'ступенью ниже: плоский житель в срезе трёхмерного дома'));
  L.stage.append(canvas, map, hud, lower);
  L.note.textContent = 'W A S D — идти в срезе, R / F — шаг ана / ката, Пробел и V — повернуть гиперплоскость на 90° (вперёд ↔ ана, вправо ↔ ана), Z / X — плавно вправо ↔ ана, PgUp / PgDn — по скату вверх и вниз (в сотовых домах), мышь — смотреть.';
  // дома: из гиперкубов (восемь комнат), из 16-ячейников и из 24-ячейников (соты, строятся при выборе)
  const HOUSE_KIND = { t: null, 16: '16-cell', 24: '24-cell' };
  let hs = 't', HS = house4();
  const honey = () => hs !== 't';
  const startBody = () => {
    if (!honey()) return createBody4();
    // в середине средней комнаты, лицом к первому проёму
    const R = HS.rooms[HS.start], p = walkProject(R, [0, 0, 0]);
    const d = R.doors[0], f = [d.n[0], d.n[2], d.n[3]], fl = Math.hypot(...f), fw = f.map((x) => x / fl);
    const tmp = Math.abs(fw[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], k = tmp[0] * fw[0] + tmp[1] * fw[1] + tmp[2] * fw[2];
    let r = tmp.map((x, i) => x - k * fw[i]); const rl = Math.hypot(...r); r = r.map((x) => x / rl);
    const a = [r[1] * fw[2] - r[2] * fw[1], r[2] * fw[0] - r[0] * fw[2], r[0] * fw[1] - r[1] * fw[0]];
    const B0 = createBody4({ P: [p[0], R.floorY + HONEY.eye, p[1], p[2]], Hf: [r, fw, a] });
    B0.room = HS.start; B0.anim = null;
    return B0;
  };
  let B = createBody4();
  const st = { ghosts: true, tiltDeg: 0 };
  let R = null, active = false, raf = 0, last = 0, dirty = true, lowerOn = false;
  const keys = new Set();
  // на телефоне: джойстик — идти в срезе, кнопки — шаг ана и ката, поворот гиперплоскости
  const pad = touchPad(L.stage, keys, [{ label: 'ана ↑', keys: ['KeyR'] }, { label: 'ката ↓', keys: ['KeyF'] }, { label: '⟳ вперёд', onTap: () => (lowerOn ? lowerTurn() : turn90()) }, { label: '⟳ вправо', onTap: () => !lowerOn && roll90() }, { label: 'скат ⇡', onTap: () => chute(1) }, { label: 'скат ⇣', onTap: () => chute(-1) }]);
  let lastSlice = null;

  const tiltSl = slider({ label: 'наклон гиперплоскости (вперёд ↔ ана)', min: -90, max: 90, step: 1, value: 0, show: (v) => fmt(v, 0) + '°', onInput: (v) => { B.tiltTarget = v / DEG; B.tilt = v / DEG; dirty = true; ctx.onState(); }, hint: 'Предметы режутся косо и плавно меняют форму.' });
  const rollSl = slider({ label: 'поворот вправо ↔ ана', min: -90, max: 90, step: 1, value: 0, show: (v) => fmt(v, 0) + '°', onInput: (v) => { B.rollTarget = v / DEG; B.roll = v / DEG; dirty = true; ctx.onState(); }, hint: 'Третья горизонтальная плоскость: «вправо» уходит в ану.' });
  const LEDE = {
    t: 'Восемь гиперкомнат 2×2×2 по осям x, z и w. Стены — трёхмерные плиты, двери — проёмы в них. Мебели нет: у четырёхмерных существ ещё не придумана культура. В каждой комнате — одно четырёхмерное тело.',
    16: 'Соты из 16-ячейников. Тетразалы стоят на тетраэдре, потолок — тетраэдр навыворот, стены наклонены на 60°. Между ними — ячейки, стоящие на вершине: воронки; Архитектор положил в них площадку на высоте пола, под ней — яма. Все проёмы — в наклонных стенах, внизу, где можно пройти.',
    24: 'Соты из 24-ячейников. Октазал стоит на октаэдре, стены над полом расходятся под 60°, на полвысоты — кубооктаэдр. Соседи за наклонными стенами — на полэтажа ниже: дом разноуровневый. Войди в проём — съедешь по скату вниз на 4 м; встань под проёмом в потолке полуэтажа — PgUp поднимет обратно.',
  };
  const lede = h('p', { class: 'lede' }, LEDE.t);
  const houseSeg = seg([['t', 'гиперкубы'], ['16', '16-ячейники'], ['24', '24-ячейники']], 't', (v) => setHouse(v, true));
  const chuteRow = h('div', { class: 'row', hidden: true },
    h('button', { class: 'btn', onclick: () => chute(1) }, '⇡ по скату вверх (PgUp)'),
    h('button', { class: 'btn', onclick: () => chute(-1) }, '⇣ по скату вниз (PgDn)'));
  L.left.append(
    h('h2', null, 'Дом из четырёхмерных комнат'),
    houseSeg, lede, chuteRow,
    h('p', { class: 'model' }, 'Условность: посетитель — четырёхмерное тело, но видит не трёхмерной сетчаткой, а срезом своей гиперплоскостью. Настоящий глаз — в режиме «Глаз».'),
    tiltSl, rollSl,
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: () => turn90() }, '⟲ 90° вперёд↔ана (Пробел)'),
      h('button', { class: 'btn', onclick: () => roll90() }, '⟲ 90° вправо↔ана (V)'),
      h('button', { class: 'btn', onclick: () => { B = startBody(); tiltSl.set(0); rollSl.set(0); dirty = true; } }, 'в начало')),
    check('призраки тел рядом по ана и ката', true, (v) => { st.ghosts = v; dirty = true; }),
    h('p', { class: 'model' }, 'Призраки — срезы на 0,45 м ана (тёплые) и ката (холодные): подсказка, а не то, что видит посетитель.'),
    h('h3', null, 'Клавиши'),
    h('div', { class: 'keys', html: '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> идти · <kbd>R</kbd> ана · <kbd>F</kbd> ката · <kbd>Пробел</kbd> поворот 90° · <kbd>Q</kbd>/<kbd>E</kbd> поворот в срезе (вправо↔вперёд) · <kbd>Z</kbd>/<kbd>X</kbd> поворот вправо↔ана · <kbd>V</kbd> вправо↔ана на 90° · <kbd>PgUp</kbd>/<kbd>PgDn</kbd> по скату (соты 24-ячейников) · мышь — смотреть' }),
    riddleBox([
      { q: 'Глом радиуса 0,9 м: радиус его среза в 0,5 м ана от центра?', answer: Math.sqrt(0.81 - 0.25), tol: 0.002, explain: '√(R² − w²).' },
      { q: 'Сколько гиперкомнат граничит с одной (через стены с проёмами)?', answer: 3, explain: 'По одной соседке вдоль x, z и w.' },
      { q: 'Сколько скатов вниз ведёт из октазала (24-ячейника) — по числу его нижних наклонных стен?', answer: 8, explain: 'У 24-ячейника, стоящего на октаэдре: пол, потолок, 6 вертикальных стен, 8 нижних и 8 верхних наклонных — всего 24.' },
      { q: 'На какой высоте над дном воронки (16-ячейник на вершине, высота 16 м) лежит площадка?', answer: 8, explain: 'Посередине: там сечение — октаэдр, и там же пол соседних тетразалов.' },
    ]),
  );
  const passport = h('div');
  L.right.append(h('h2', null, 'Паспорт'), passport);

  function turn90() { bakeTilt(B); tiltSl.set(0); rollSl.set(0); B.tiltTarget = Math.PI / 2; dirty = true; ctx.toast('Гиперплоскость поворачивается: «вперёд» становится «ана»'); }
  function chute(dir) {
    if (!honey() || lowerOn) return;
    const d = doChute(B, HS, dir);
    if (d) { dirty = true; ctx.toast((dir > 0 ? 'Вверх по скату: ' : 'Вниз по скату: ') + HS.rooms[d.to].name); }
    else ctx.toast(dir > 0 ? (hs === '16' ? 'В доме из 16-ячейников все полы на одной высоте' : 'Подъём — из полуэтажа, под проёмом в наклонном потолке') : (hs === '16' ? 'В доме из 16-ячейников все полы на одной высоте' : 'Спуск — у проёма в нижней наклонной стене октазала'));
  }
  function setHouse(v, reset) {
    if (!(v in HOUSE_KIND)) v = 't';
    if (v !== hs || !HS) {
      hs = v;
      if (honey()) { const t0 = performance.now(); HS = honeyHouse(HOUSE_KIND[v]); if (performance.now() - t0 > 300) ctx.toast('Соты построены за ' + fmt((performance.now() - t0) / 1000, 1) + ' с'); } else HS = house4();
      reset = true;
    }
    houseSeg.set(hs); lede.textContent = LEDE[hs]; chuteRow.hidden = hs !== '24';
    if (reset) { B = startBody(); tiltSl.set(0); rollSl.set(0); }
    dirty = true; ctx.onState();
  }
  function roll90() { bakeTilt(B); tiltSl.set(0); rollSl.set(0); B.rollTarget = Math.PI / 2; dirty = true; ctx.toast('Гиперплоскость поворачивается: «вправо» становится «ана»'); }

  const isTyping = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
  window.addEventListener('keydown', (e) => {
    if (!active || isTyping(e)) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR', 'KeyF', 'KeyQ', 'KeyE', 'KeyZ', 'KeyX', 'ShiftLeft', 'ShiftRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) { keys.add(e.code); e.preventDefault(); }
    if (e.code === 'Space') { e.preventDefault(); if (lowerOn) lowerTurn(); else turn90(); }
    if (e.code === 'KeyV' && !lowerOn) roll90();
    if (e.code === 'PageUp') { e.preventDefault(); chute(1); }
    if (e.code === 'PageDown') { e.preventDefault(); chute(-1); }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  const look = { yaw: 0, pitch: 0 };
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { if (drag) return; if (e.pointerType !== 'touch') canvas.focus({ preventScroll: true }); drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; look.yaw += (e.clientX - drag.x) * 0.0045; look.pitch -= (e.clientY - drag.y) * 0.0045; drag.x = e.clientX; drag.y = e.clientY; });
  canvas.addEventListener('pointerup', (e) => { if (drag && e.pointerId === drag.id) drag = null; });
  canvas.addEventListener('pointercancel', () => { drag = null; });

  // ── three ──
  const meshes = {};
  function initThree() {
    const gl2 = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true });
    const renderer = new THREE.WebGLRenderer({ canvas, context: gl2 || undefined, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1, 0.03, 100);
    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const dl = new THREE.DirectionalLight(0xffffff, 0.75); dl.position.set(0.4, 1, 0.3); scene.add(dl);
    const dl2 = new THREE.DirectionalLight(0xffffff, 0.25); dl2.position.set(-0.5, 0.3, -0.8); scene.add(dl2);
    const mk = (opts) => { const g = new THREE.BufferGeometry(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, ...opts })); m.frustumCulled = false; scene.add(m); return m; };
    meshes.main = mk({});
    meshes.ana = mk({ transparent: true, opacity: 0.16, depthWrite: false });
    meshes.kata = mk({ transparent: true, opacity: 0.16, depthWrite: false });
    R = { renderer, scene, camera };
  }
  function setGeo(mesh, sl, tint) {
    const g = mesh.geometry;
    const n = sl.count;
    const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      // срез (right, up, fwd) → three (x, y, −z)
      pos[i * 3] = sl.pos[i * 3]; pos[i * 3 + 1] = sl.pos[i * 3 + 1] + H4.eye * 0; pos[i * 3 + 2] = -sl.pos[i * 3 + 2];
      nrm[i * 3] = sl.nrm[i * 3]; nrm[i * 3 + 1] = sl.nrm[i * 3 + 1]; nrm[i * 3 + 2] = -sl.nrm[i * 3 + 2];
      if (tint) { col[i * 3] = tint[0]; col[i * 3 + 1] = tint[1]; col[i * 3 + 2] = tint[2]; } else { col[i * 3] = sl.col[i * 3]; col[i * 3 + 1] = sl.col[i * 3 + 1]; col[i * 3 + 2] = sl.col[i * 3 + 2]; }
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setDrawRange(0, n);
  }
  function resliced() {
    const E = frame4(B);
    const near = nearBodies(HS.all, B.P, E[3], 0.02);
    lastSlice = sliceBodies(near, B.P, E);
    setGeo(meshes.main, lastSlice);
    if (st.ghosts) {
      const bodiesNear = nearBodies(HS.bodies, B.P, E[3], 0.5);
      const night = document.body.classList.contains('theme-night');
      const tw = night ? [1, 0.72, 0.3] : [0.7, 0.42, 0.05], tc = night ? [0.42, 0.6, 1] : [0.16, 0.33, 0.7];
      setGeo(meshes.ana, sliceBodies(bodiesNear, B.P, E, {}, 0.45), tw);
      setGeo(meshes.kata, sliceBodies(bodiesNear, B.P, E, {}, -0.45), tc);
    }
    meshes.ana.visible = meshes.kata.visible = st.ghosts;
    return E;
  }
  function render() {
    const w = canvas.clientWidth, hh = canvas.clientHeight;
    const sz = R.renderer.getSize(new THREE.Vector2());
    if (sz.x !== w || sz.y !== hh) R.renderer.setSize(w, hh, false);
    R.camera.aspect = w / Math.max(1, hh); R.camera.updateProjectionMatrix();
    R.camera.position.set(0, 0, 0);
    R.camera.rotation.set(B.pitch, 0, 0);
    R.scene.background = new THREE.Color(cssVar('--board') || '#070914');
    R.renderer.render(R.scene, R.camera);
  }
  function frame(t) {
    if (!active) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    if (lowerOn) { lowerFrame(dt); return; }
    const k = (c) => keys.has(c);
    const input = {
      fx: Math.max(-1, Math.min(1, (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0) + pad.y)),
      sx: Math.max(-1, Math.min(1, (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0) + pad.x)),
      ana: (k('KeyR') ? 1 : 0) - (k('KeyF') ? 1 : 0),
      roll: ((k('KeyX') ? 1 : 0) - (k('KeyZ') ? 1 : 0)) * 1.2 * dt,
      yaw: -look.yaw + ((k('KeyE') || k('ArrowRight') ? 1 : 0) - (k('KeyQ') || k('ArrowLeft') ? 1 : 0)) * -1.5 * dt,
      pitch: look.pitch, run: k('ShiftLeft') || k('ShiftRight'),
    };
    look.yaw = 0; look.pitch = 0;
    const moving = input.fx || input.sx || input.ana || input.yaw || input.roll || B.anim || Math.abs(B.tiltTarget - B.tilt) > 1e-4 || Math.abs(B.rollTarget - B.roll) > 1e-4;
    if (moving) { if (honey()) { const E = turn4(B, input, dt); stepHoney(B, input, dt, HS, E); } else step4(B, input, dt, HS.colliders); dirty = true; if (Math.abs(B.tiltTarget - B.tilt) < 1e-4) tiltSl.set(Math.round(B.tilt * DEG)); if (Math.abs(B.rollTarget - B.roll) < 1e-4) rollSl.set(Math.round(B.roll * DEG)); }
    else if (input.pitch) { B.pitch = Math.max(-1.3, Math.min(1.3, B.pitch + input.pitch)); }
    if (dirty) { dirty = false; resliced(); drawMap(); updatePassport(); ctx.onState(); }
    render();
  }

  // ── карта: два плана (w > 0 и w < 0), шкала w ──
  function drawMap() {
    if (honey()) { drawMapHoney(); return; }
    const { w, h: hh } = fitCanvas(map);
    const g = map.getContext('2d');
    g.clearRect(0, 0, w, hh);
    const pad = 8 * (window.devicePixelRatio || 1), half = (w - 3 * pad) / 2, s = Math.min(half, hh - 3 * pad) / 8.4;
    const E = frame4(B);
    const night = document.body.classList.contains('theme-night');
    [1, -1].forEach((sw, k) => {
      const ox = pad + k * (half + pad) + half / 2, oy = pad + (hh - 2 * pad) / 2;
      g.fillStyle = anaKataColor(sw * 0.8, night); g.font = 10 * (window.devicePixelRatio || 1) + 'px sans-serif';
      g.fillText(sw > 0 ? 'w > 0 (ана)' : 'w < 0 (ката)', ox - half / 2, pad * 1.2);
      ROOMS4.forEach((r) => {
        if (r.s[2] !== sw) return;
        g.fillStyle = r.color; g.globalAlpha = 0.55;
        g.fillRect(ox + Math.min(0, r.s[0]) * 4 * s, oy - Math.max(0, r.s[1]) * 4 * s, 4 * s, 4 * s);
        g.globalAlpha = 1;
      });
      g.strokeStyle = cssVar('--line'); g.strokeRect(ox - 4 * s, oy - 4 * s, 8 * s, 8 * s);
      const mine = (B.P[3] >= 0 ? 1 : -1) === sw;
      g.fillStyle = mine ? '#fff' : 'rgba(255,255,255,0.35)';
      g.beginPath(); g.arc(ox + B.P[0] * s, oy - B.P[2] * s, 3.5, 0, 7); g.fill();
      if (mine) { g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(ox + B.P[0] * s, oy - B.P[2] * s); g.lineTo(ox + (B.P[0] + E[2][0] * 0.9) * s, oy - (B.P[2] + E[2][2] * 0.9) * s); g.stroke(); }
    });
    // шкала w: стены гиперкомнат (w = −4, 0, 4), тела комнаты по ана-протяжённости (в столбце x, z посетителя), посетитель
    const x0 = pad, y0 = hh - pad, x1 = w - pad, WX = (wv) => x0 + (wv + 4.1) / 8.2 * (x1 - x0);
    g.strokeStyle = cssVar('--dim'); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.stroke();
    for (const wv of [-4, 0, 4]) { g.beginPath(); g.moveTo(WX(wv), y0 - 6); g.lineTo(WX(wv), y0 + 3); g.stroke(); }
    const sx = B.P[0] >= 0 ? 1 : -1, sz = B.P[2] >= 0 ? 1 : -1;
    HS.bodies.forEach((b) => {
      const r = ROOMS4[b.room];
      if (r.s[0] !== sx || r.s[1] !== sz) return;
      let lo = Infinity, hi = -Infinity; for (let i = 3; i < b.tets.length; i += 4) { lo = Math.min(lo, b.tets[i]); hi = Math.max(hi, b.tets[i]); }
      g.fillStyle = 'rgb(' + b.rgb.map((x) => Math.round(x * 255)).join(',') + ')'; g.globalAlpha = 0.75;
      g.fillRect(WX(lo), y0 - 5, WX(hi) - WX(lo), 4); g.globalAlpha = 1;
    });
    const wx = WX(B.P[3]);
    g.fillStyle = anaKataColor(B.P[3] / 4, night); g.beginPath(); g.arc(wx, y0, 4, 0, 7); g.fill();
    g.fillStyle = cssVar('--dim'); g.font = 9 * (window.devicePixelRatio || 1) + 'px sans-serif'; g.fillText('w: ката ← → ана; полоски — тела комнат вдоль w', x0, y0 - 9);
  }

  // карта сотового дома: два плана — x–z и x–w; пол каждой комнаты — многоугольник, полуэтаж — пунктиром
  const footCache = new Map();
  function footprint(R) {
    if (footCache.has(R)) return footCache.get(R);
    // сечение комнаты на высоте пола (у воронки — площадка): вершины сечения — по рёбрам ячейки
    const y0 = R.floorY + 1e-6, V = R.verts, pts = [];
    for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) {
      const a = V[i], b = V[j];
      if (Math.abs(a[1] - y0) < 1e-3) pts.push(a);
      if ((a[1] - y0) * (b[1] - y0) < 0) { const k = (y0 - a[1]) / (b[1] - a[1]); pts.push(a.map((x, c) => x + (b[c] - x) * k)); }
    }
    footCache.set(R, pts);
    return pts;
  }
  const hull2 = (P) => {
    const pts = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (const p of pts.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  };
  function drawMapHoney() {
    const { w, h: hh } = fitCanvas(map);
    const g = map.getContext('2d');
    g.clearRect(0, 0, w, hh);
    const dpr = window.devicePixelRatio || 1, pad = 8 * dpr, half = (w - 3 * pad) / 2;
    let ext = 1; for (const R of HS.rooms) for (const v of footprint(R)) ext = Math.max(ext, Math.abs(v[0]), Math.abs(v[2]), Math.abs(v[3]));
    const s = Math.min(half, hh - 3 * pad) / (2 * ext + 1);
    const E = frame4(B);
    const cur = HS.rooms[B.room];
    [[2, 'x–z (север вверх)'], [3, 'x–w (ана вверх)']].forEach(([ax, label], k) => {
      const ox = pad + k * (half + pad) + half / 2, oy = pad + (hh - 2 * pad) / 2 + 4 * dpr;
      g.fillStyle = cssVar('--dim'); g.font = 10 * dpr + 'px sans-serif'; g.fillText(label, ox - half / 2, pad * 1.2);
      const order = HS.rooms.slice().sort((a, b) => a.floorY - b.floorY);
      for (const R of order) {
        const poly = hull2(footprint(R).map((v) => [ox + v[0] * s, oy - v[ax] * s]));
        if (poly.length < 3) continue;
        g.beginPath(); poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
        g.fillStyle = R.color; g.globalAlpha = R === cur ? 0.6 : 0.22; g.fill(); g.globalAlpha = 1;
        g.setLineDash(R.floorY < 0 ? [3 * dpr, 3 * dpr] : []); g.strokeStyle = R === cur ? '#fff' : cssVar('--line'); g.lineWidth = R === cur ? 1.5 * dpr : 1; g.stroke(); g.setLineDash([]);
      }
      // скаты вверх рядом
      for (const d of cur.doors) if (d.kind === 'up') { g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(ox + d.here[0] * s, oy - d.here[ax === 2 ? 1 : 2] * s, 2.5 * dpr, 0, 7); g.fill(); }
      const px = ox + B.P[0] * s, py = oy - B.P[ax] * s;
      g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py, 3.5 * dpr, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(px, py); g.lineTo(px + E[2][0] * 1.6 * s, py - E[2][ax] * 1.6 * s); g.stroke();
    });
    g.fillStyle = cssVar('--dim'); g.font = 9 * dpr + 'px sans-serif';
    g.fillText(hs === '24' ? 'пунктир — полуэтаж (пол на −4 м); жёлтые точки — подъём по скату' : 'тетразалы и воронки — полы на одной высоте', pad, hh - pad / 2);
  }

  function updatePassportHoney() {
    const E = frame4(B);
    const R = HS.rooms[B.room];
    const kindTxt = R.funnel ? 'воронка: 16-ячейник на вершине, площадка посередине' : R.lower ? 'полуэтаж: 24-ячейник на октаэдре, пол на 4 м ниже' : hs === '16' ? 'тетразал: 16-ячейник на тетраэдре' : 'октазал: 24-ячейник на октаэдре';
    const downs = R.doors.filter((d) => d.kind === 'down').length, ups = R.doors.filter((d) => d.kind === 'up').length, same = R.doors.filter((d) => d.kind === 'same').length;
    const rows = [
      ['дом', hs === '16' ? 'соты {3,3,4,3} — из 16-ячейников' : 'соты {3,4,3,3} — из 24-ячейников'],
      ['комната', h('span', null, h('span', { class: 'swatch', style: { background: R.color } }), R.name)],
      ['что это', kindTxt],
      ['пол на высоте', fmt(R.floorY, 1) + ' м'],
      ['проёмы', [same ? same + ' на том же полу' : '', downs ? downs + ' — скатом вниз' : '', ups ? ups + ' — скатом вверх' : ''].filter(Boolean).join(', ') || 'нет'],
      ['точка (x; y; z; w)', '(' + B.P.map((x) => fmt(x, 2)).join('; ') + ')'],
      ['ана — это', '(' + [E[3][0], E[3][2], E[3][3]].map((x) => fmt(x, 2)).join('; ') + ') по (x; z; w)'],
      ['наклон', fmt(B.tilt * DEG, 0) + '°'],
      ['вправо ↔ ана', fmt((B.roll || 0) * DEG, 0) + '°'],
    ];
    if (R.body) { const c = R.body.center; rows.push(['тело комнаты', R.body.info.title], ['до его центра по ана', fmt([0, 1, 2, 3].reduce((s, k) => s + (c[k] - B.P[k]) * E[3][k], 0), 2) + ' м']); }
    rows.push(['треугольников среза', lastSlice ? lastSlice.count / 3 : 0]);
    clearEl(passport);
    passport.append(facts(rows));
    const up = chuteNear(B, HS, 1), dn = chuteNear(B, HS, -1);
    if (B.anim) passport.append(h('p', { class: 'explain' }, 'Скат: тело съезжает (или карабкается) между полуэтажами.'));
    else if (up) passport.append(h('p', { class: 'explain' }, 'Над тобой проём в наклонном потолке — PgUp: наверх, в «' + HS.rooms[up.to].name + '».'));
    else if (dn) passport.append(h('p', { class: 'explain' }, 'Рядом проём в нижней наклонной стене — шагни в него или PgDn: вниз, в «' + HS.rooms[dn.to].name + '».'));
    if (R.body) passport.append(h('div', { class: 'explain' }, h('h3', null, R.body.info.title), h('p', null, R.body.info.note)), fx(R.body.info.formula));
    passport.append(h('p', { class: 'stage-note' }, hs === '16'
      ? 'Соты из 16-ячейников не решётка: соседние ячейки повёрнуты друг к другу, и половина из них стоит на вершине. Пол есть только у тех, что стоят на грани.'
      : 'Соты из 24-ячейников — решётка: все комнаты одинаково повёрнуты. Горизонтальная плоскость пола режет их уровнями через полвысоты.'));
    hud.replaceChildren(h('span', { class: 'swatch', style: { background: R.color } }), R.name + ' · пол ' + fmt(R.floorY, 1) + ' м · w = ' + fmt(B.P[3], 2));
  }
  function updatePassport() {
    if (honey()) { updatePassportHoney(); return; }
    const E = frame4(B);
    const ri = room4Of(B.P);
    const room = ROOMS4[ri];
    const body = HS.bodies[ri];
    const c = body.center;
    const d = [0, 1, 2, 3].reduce((s, k) => s + (c[k] - B.P[k]) * E[3][k], 0);
    clearEl(passport);
    passport.append(facts([
      ['гиперкомната', h('span', null, h('span', { class: 'swatch', style: { background: room.color } }), room.name)],
      ['точка (x; y; z; w)', '(' + B.P.map((x) => fmt(x, 2)).join('; ') + ')'],
      ['ана — это', '(' + [E[3][0], E[3][2], E[3][3]].map((x) => fmt(x, 2)).join('; ') + ') по (x; z; w)'],
      ['наклон', fmt(B.tilt * DEG, 0) + '°'],
      ['вправо ↔ ана', fmt((B.roll || 0) * DEG, 0) + '°'],
      ['тело комнаты', body.info.title],
      ['до его центра по ана', fmt(d, 2) + ' м'],
      ['треугольников среза', lastSlice ? lastSlice.count / 3 : 0],
    ]));
    passport.append(h('div', { class: 'explain' }, h('h3', null, body.info.title), h('p', null, body.info.note)), fx(body.info.formula));
    passport.append(h('p', { class: 'stage-note' }, 'Названия гиперкомнат — те же, что у комнат кривого дома: это рифма, а не тождество. Здесь комнаты — гиперкубы, там — кубы на поверхности тессеракта.'));
    hud.replaceChildren(h('span', { class: 'swatch', style: { background: room.color } }), room.name + ' · w = ' + fmt(B.P[3], 2));
  }

  // ── ступенью ниже: Флатландия в срезе трёхмерного дома ──
  const F = { P: [1.2, 0.6, 2], heading: 0, tilt: 0 };
  const FLAT_BODIES = [
    { kind: 'sphere', c: [2, 1.1, 2], r: 0.8, color: '#ffd27a' },
    { kind: 'cyl', c: [-2, 0, 2], r: 0.7, hgt: 1.8, color: '#ff9a7a' },
    { kind: 'cone', c: [-2, 0, -2], r: 0.9, hgt: 2.2, color: '#e88ad8' },
    { kind: 'cube', c: [2, 0, -2], a: 0.7, rot: 0.5, color: '#9f8bff' },
  ];
  function lowerTurn() { F.heading += Math.PI / 2; }
  function lowerFrame(dt) {
    const k = (c) => keys.has(c);
    const along = Math.max(-1, Math.min(1, (k('KeyD') || k('KeyW') ? 1 : 0) - (k('KeyA') || k('KeyS') ? 1 : 0) + pad.y + pad.x)), ana = (k('KeyR') ? 1 : 0) - (k('KeyF') ? 1 : 0);
    F.heading += ((k('KeyE') ? 1 : 0) - (k('KeyQ') ? 1 : 0)) * -1.2 * dt - look.yaw; look.yaw = 0; look.pitch = 0;
    const dir = [Math.cos(F.heading), Math.sin(F.heading)], nrm = [-dir[1], dir[0]];
    F.P[0] += (dir[0] * along + nrm[0] * ana) * 2 * dt; F.P[2] += (dir[1] * along + nrm[1] * ana) * 2 * dt;
    F.P[0] = Math.max(-3.7, Math.min(3.7, F.P[0])); F.P[2] = Math.max(-3.7, Math.min(3.7, F.P[2]));
    const c = lower.querySelector('canvas');
    const { w, h: hh } = fitCanvas(c);
    const g = c.getContext('2d');
    g.fillStyle = cssVar('--board'); g.fillRect(0, 0, w, hh);
    const s = Math.min(w / 10, hh / 4.5), ox = w / 2, oy = hh * 0.82;
    const X = (u) => ox + u * s, Y = (y) => oy - y * s;
    // плоскость: точки P + u·dir (по горизонтали), y — вертикаль
    const off = (cx, cz) => ({ d: (cx - F.P[0]) * nrm[0] + (cz - F.P[2]) * nrm[1], u: (cx - F.P[0]) * dir[0] + (cz - F.P[2]) * dir[1] });
    // пол и стены 2×2 комнат (стены x = 0, ±4; z = 0, ±4) с проёмами
    g.fillStyle = cssVar('--line'); g.fillRect(X(-6), Y(0), 12 * s, 0.15 * s);
    const wallsAt = [];
    for (const wx of [-4, 0, 4]) wallsAt.push({ ax: 0, v: wx }); for (const wz of [-4, 0, 4]) wallsAt.push({ ax: 2, v: wz });
    for (const wl of wallsAt) {
      // пересечение прямой P + u·dir с прямой x = v (или z = v)
      const dd = wl.ax === 0 ? dir[0] : dir[1];
      if (Math.abs(dd) < 1e-6) continue;
      const u = (wl.v - (wl.ax === 0 ? F.P[0] : F.P[2])) / dd;
      const other = wl.ax === 0 ? F.P[2] + u * dir[1] : F.P[0] + u * dir[0];
      if (Math.abs(other) > 4.05) continue;
      const inner = wl.v === 0, door = inner && Math.abs(Math.abs(other) - 2) < 0.6;
      g.fillStyle = cssVar('--dim');
      const wdt = 0.2 / Math.abs(dd);
      if (door) g.fillRect(X(u - wdt / 2), Y(3.2), wdt * s, (3.2 - 2.4) * s); else g.fillRect(X(u - wdt / 2), Y(3.2), wdt * s, 3.2 * s);
    }
    for (const b of FLAT_BODIES) {
      const o = off(b.c[0], b.c[2]);
      g.fillStyle = b.color;
      if (b.kind === 'sphere') { const r2 = b.r * b.r - o.d * o.d; if (r2 > 0) { g.beginPath(); g.arc(X(o.u), Y(b.c[1]), Math.sqrt(r2) * s, 0, 7); g.fill(); } }
      if (b.kind === 'cyl') { const r2 = b.r * b.r - o.d * o.d; if (r2 > 0) { const hw = Math.sqrt(r2); g.fillRect(X(o.u - hw), Y(b.hgt), 2 * hw * s, b.hgt * s); } }
      if (b.kind === 'cone') {
        g.beginPath(); let started = false;
        const pts = [];
        for (let i = 0; i <= 40; i++) { const y = (i / 40) * b.hgt, r = b.r * (1 - y / b.hgt), r2 = r * r - o.d * o.d; if (r2 > 0) pts.push([y, Math.sqrt(r2)]); }
        if (pts.length > 1) { for (const [y, hw] of pts) { if (!started) { g.moveTo(X(o.u + hw), Y(y)); started = true; } else g.lineTo(X(o.u + hw), Y(y)); } for (const [y, hw] of pts.slice().reverse()) g.lineTo(X(o.u - hw), Y(y)); g.closePath(); g.fill(); }
      }
      if (b.kind === 'cube') {
        // квадрат основания, повёрнутый на rot: пересечение прямой с квадратом
        const ca = Math.cos(b.rot), sa = Math.sin(b.rot);
        const toL = (u) => { const x = F.P[0] + u * dir[0] - b.c[0], z = F.P[2] + u * dir[1] - b.c[2]; return [ca * x + sa * z, -sa * x + ca * z]; };
        let u0 = Infinity, u1 = -Infinity;
        for (let i = -400; i <= 400; i++) { const u = o.u + i * 0.005; const q = toL(u); if (Math.abs(q[0]) <= b.a && Math.abs(q[1]) <= b.a) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); } }
        if (u1 > u0) g.fillRect(X(u0), Y(2 * b.a), (u1 - u0) * s, 2 * b.a * s);
      }
    }
    // житель
    g.fillStyle = cssVar('--accent'); g.beginPath(); g.moveTo(X(0.25), Y(0.35)); g.lineTo(X(-0.15), Y(0.55)); g.lineTo(X(-0.15), Y(0.15)); g.closePath(); g.fill();
    g.fillStyle = cssVar('--dim'); g.font = 13 * (window.devicePixelRatio || 1) + 'px Spectral, serif';
    g.fillText('Плоский житель видит только свою плоскость. Шаг вбок (R / F) — и шар растёт или тает,', 14, 52 * (window.devicePixelRatio || 1));
    g.fillText('конус режется гиперболой, куб — прямоугольником разной ширины. A / D — вдоль плоскости, Q / E — повернуть её.', 14, 72 * (window.devicePixelRatio || 1));
    hud.replaceChildren('плоскость в ' + fmt(F.P[0], 1) + '; ' + fmt(F.P[2], 1) + ', курс ' + fmt(((F.heading * DEG) % 360 + 360) % 360, 0) + '°');
  }
  function setLower(on) { lowerOn = !!on; lower.hidden = !lowerOn; map.hidden = lowerOn; if (!lowerOn) dirty = true; }

  return {
    id: 'slice', title: 'Сечение', hint: 'Дома из гиперкубов, 16- и 24-ячейников: трёхмерный срез, шаг ана и ката', el: L.el,
    activate() { if (!R) initThree(); active = true; dirty = true; last = 0; raf = requestAnimationFrame(frame); canvas.focus(); },
    deactivate() { active = false; cancelAnimationFrame(raf); keys.clear(); },
    setLower,
    getState() { const r = (x) => Math.round(x * 100) / 100; return { ...(honey() ? { hs, rm: B.anim ? B.anim.room : B.room } : {}), x: r(B.P[0]), z: r(B.P[2]), w: r(B.P[3]), h: B.Hf.flat().map((x) => r(x)).join('_'), tl: Math.round(B.tilt * DEG), ...(B.roll ? { rl: Math.round(B.roll * DEG) } : {}) }; },
    setState(s) {
      setHouse(s.hs === undefined ? 't' : String(s.hs), false);
      if (honey()) {
        B.anim = null;
        const rm = Number.isInteger(+s.rm) && HS.rooms[+s.rm] ? +s.rm : HS.start;
        const R = HS.rooms[rm];
        B.room = rm;
        if (typeof s.x === 'number') { const p = walkProject(R, [s.x, +s.z || 0, +s.w || 0]); B.P = [p[0], R.floorY + HONEY.eye, p[1], p[2]]; }
      } else if (typeof s.x === 'number') B.P = collide4([s.x, H4.eye, +s.z || 0, +s.w || 0], HS.colliders);
      if (typeof s.h === 'string') { const v = s.h.split('_').map(Number); if (v.length === 9 && v.every(isFinite)) B.Hf = [v.slice(0, 3), v.slice(3, 6), v.slice(6, 9)]; }
      if (typeof s.tl === 'number') { B.tilt = B.tiltTarget = s.tl / DEG; tiltSl.set(s.tl); }
      B.roll = B.rollTarget = typeof s.rl === 'number' ? s.rl / DEG : 0; rollSl.set(typeof s.rl === 'number' ? s.rl : 0);
      dirty = true;
    },
    redraw() { dirty = true; },
    exportCanvas() { if (lowerOn) return lower.querySelector('canvas'); if (R) render(); return canvas; },
    exportStl() {
      if (!lastSlice) return null;
      // текущий срез тел (стены и полы — тоже, как есть): треугольники в метрах
      let out = 'solid ana_kata_slice\n';
      const p = lastSlice.pos, n = lastSlice.nrm;
      for (let i = 0; i < lastSlice.count; i += 3) {
        out += `facet normal ${n[i * 3].toFixed(5)} ${n[i * 3 + 1].toFixed(5)} ${n[i * 3 + 2].toFixed(5)}\n outer loop\n`;
        for (let k = 0; k < 3; k++) out += `  vertex ${p[(i + k) * 3].toFixed(4)} ${p[(i + k) * 3 + 1].toFixed(4)} ${p[(i + k) * 3 + 2].toFixed(4)}\n`;
        out += ' endloop\nendfacet\n';
      }
      return out + 'endsolid ana_kata_slice\n';
    },
    _debug: { get B() { return B; }, get HS() { return HS; }, setHouse, chute },
  };
}

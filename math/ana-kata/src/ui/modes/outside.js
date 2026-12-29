// Режим «Снаружи»: правильные политопы 4D во вращении, четыре проекции, окраска ячеек.
import * as THREE from 'three';
import { h, facts, fmt, check, seg, slider, clearEl } from '../dom.js';
import { instrument } from '../layout.js';
import { fx } from '../tex.js';
import { riddleBox } from '../riddles.js';
import { polytope, POLY_ORDER, POLYTOPES, schlegelDistance } from '../../core/polytope.js';
import { rot4FromAngles, PLANES4, PLANE_NAMES, qmul, qaxis, rot4FromQuats, alignToW } from '../../core/rot4.js';
import { matVec, matMul, scale, sub, add, centroid, lerp, normalize } from '../../core/vecn.js';
import { tesseractHouse } from '../../core/rooms.js';
import { buildHouse, HOUSES } from '../../core/house.js';
import { projectWith, edgePoly, anaKataColor, cssVar, fitCanvas } from '../../render/project.js';
import { orbitControls } from '../touch.js';


export function createOutside(ctx) {
  const L = instrument('outside');
  const canvas = h('canvas');
  const lower = h('div', { class: 'lower', hidden: true }, h('canvas'), h('span', { class: 'lower-tag' }, 'ступенью ниже: куб в проекции на плоскость'));
  L.stage.append(canvas, lower);
  L.note.textContent = 'Перетаскивай мышью — поворот камеры в трёхмерной проекции; колесо — масштаб. Ползунки поворачивают сам политоп в четырёх измерениях.';
  const st = { poly: 'tesseract', pj: 'persp', ang: [0, 0, 0, 0, 0, 0], auto: true, cells: true, hide: 0, yaw: 0.6, pitch: 0.35, zoom: 1, verts: false };
  let R = null, raf = 0, active = false, last = 0, lowerOn = false, fitR = 0;
  const autoQ = { l: [1, 0, 0, 0], r: [1, 0, 0, 0] };
  let autoR = rot4FromQuats(autoQ.l, autoQ.r);

  // ── пульт ──
  const polySeg = seg(POLY_ORDER.map((p) => [p, POLYTOPES[p].title]), st.poly, (v) => { st.poly = v; st.hide = 0; renderLegend(); rebuild(); ctx.onState(); });
  const pjSeg = seg([['persp', 'перспектива'], ['ortho', 'ортогональная'], ['schlegel', 'Шлегель'], ['stereo', 'стереографическая']], st.pj, (v) => { st.pj = v; ctx.onState(); });
  const sliders = PLANE_NAMES.map((name, k) => slider({ label: 'плоскость ' + name, min: -180, max: 180, step: 1, value: 0, show: (v) => fmt(v, 0) + '°', onInput: (v) => { st.ang[k] = v * Math.PI / 180; ctx.onState(); } }));
  // Ячейки — комнаты дома: у тессеракта по одной, у домов Архитектора — поясами (у 600-ячейника — классами уклона).
  // Цвета и пояса — того варианта, в котором сейчас посетитель, иначе первого.
  const roomChecks = h('div', { class: 'rooms-legend' });
  const legendNote = h('div', { class: 'hint keys' });
  const metaCache = new Map();
  function houseMeta(poly) {
    if (poly === 'tesseract') { const rs = tesseractHouse().rooms; return { colors: rs.map((r) => r.color), groups: rs.map((r, i) => ({ name: r.name, color: r.color, cells: [i] })) }; }
    if (!HOUSES[poly]) return null;
    const vis = ctx.shared.visitor, v = vis && vis.house === poly && vis.variant ? vis.variant : Object.keys(HOUSES[poly].variants)[0];
    const key = poly + ':' + v;
    if (!metaCache.has(key)) {
      const H = buildHouse(poly, v), groups = new Map();
      H.rooms.forEach((r, i) => { const g = r.name.replace(/ · \d+$/, ''); if (!groups.has(r.layer)) groups.set(r.layer, { name: g, color: r.color, cells: [] }); groups.get(r.layer).cells.push(i); });
      metaCache.set(key, { colors: H.rooms.map((r) => r.color), groups: [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([, g]) => g), variant: HOUSES[poly].variants[v].title || v });
    }
    return metaCache.get(key);
  }
  let roomBoxes = [], hiddenCells = new Set();
  function renderLegend() {
    clearEl(roomChecks);
    const M = houseMeta(st.poly);
    if (!M) { roomBoxes = []; legendNote.textContent = ''; return; }
    legendNote.textContent = st.poly === 'tesseract' ? 'У тессеракта ячейки — комнаты дома, цвета те же:' : `Ячейки — комнаты дома Архитектора (${M.variant}), по поясам:`;
    roomBoxes = M.groups.map((g, i) => {
      const c = check(h('span', null, h('span', { class: 'swatch', style: { background: g.color } }), g.name + (g.cells.length > 1 ? ' (' + g.cells.length + ')' : '')), !(st.hide >> i & 1), (on) => { st.hide = on ? st.hide & ~(1 << i) : st.hide | (1 << i); syncHidden(); ctx.onState(); });
      roomChecks.append(c); return c;
    });
    syncHidden();
  }
  function syncHidden() { const M = houseMeta(st.poly); hiddenCells = new Set(); if (M) M.groups.forEach((g, i) => { if (st.hide >> i & 1) g.cells.forEach((c) => hiddenCells.add(c)); }); }
  L.left.append(
    h('h2', null, 'Вид снаружи'),
    h('p', { class: 'lede' }, 'Четырёхмерное тело нельзя увидеть целиком — только его трёхмерную тень. Повороты в плоскостях с осью w выворачивают тень наизнанку: внутренний куб тессеракта становится внешним.'),
    h('h3', null, 'Политоп'), polySeg,
    h('h3', null, 'Проекция'), pjSeg,
    h('h3', null, 'Поворот в 4D'),
    check('само вращение (двойное изоклинное)', true, (v) => { st.auto = v; ctx.onState(); }),
    ...sliders,
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { st.ang = [0, 0, 0, 0, 0, 0]; sliders.forEach((s) => s.set(0)); autoQ.l = [1, 0, 0, 0]; autoQ.r = [1, 0, 0, 0]; autoR = rot4FromQuats(autoQ.l, autoQ.r); ctx.onState(); } }, 'сбросить')),
    h('h3', null, 'Ячейки'),
    check('окрасить ячейки', true, (v) => { st.cells = v; rebuild(); ctx.onState(); }),
    legendNote, roomChecks,
    riddleBox([
      { q: 'Сколько кубов-ячеек у тессеракта?', answer: 8 },
      { q: 'Сколько ячеек сходится у ребра 600-ячейника?', answer: () => polytope('600-cell').peaks[0].cells.length },
      { q: 'Какой недостаток (в градусах) у ребра 24-ячейника?', answer: 360 - 3 * Math.acos(-1 / 3) * 180 / Math.PI, tol: 0.003, explain: 'Три октаэдра по 109,47°.' },
    ]),
  );

  // ── паспорт ──
  const passport = h('div');
  L.right.append(h('h2', null, 'Паспорт'), passport);
  function updatePassport() {
    const P = polytope(st.poly);
    const around = P.peaks[0].cells.length;
    const c0 = P.cells[0].verts.length;
    const cellName = { 4: 'тетраэдр', 8: 'куб', 6: 'октаэдр', 20: 'додекаэдр' }[c0] || '';
    clearEl(passport);
    passport.append(facts([
      ['вершин', P.counts.V], ['рёбер', P.counts.E], ['граней', P.counts.F], ['ячеек', P.counts.C + ' (' + cellName + ')'],
      ['V − E + F − C', P.counts.V - P.counts.E + P.counts.F - P.counts.C],
      ['ячеек у ребра', around],
    ]));
    passport.append(h('div', { class: 'explain' },
      h('p', null, st.pj === 'persp' ? 'Перспектива из точки на оси w: ячейки с w > 0 (ана) ближе и крупнее.' :
        st.pj === 'ortho' ? 'Ортогональная проекция: координата w просто отброшена; ячейки накладываются.' :
          st.pj === 'schlegel' ? 'Диаграмма Шлегеля: точка зрения у самой ячейки. Она становится внешней оболочкой, остальные — внутри неё, без самопересечений.' :
            'Стереографическая: политоп раздут до трёхмерной сферы и спроецирован из её полюса; рёбра — дуги окружностей, углы сохраняются.'),
      h('p', null, 'Цвет рёбер — координата w после поворота: тёплый — ана, холодный — ката.')),
      fx('\\chi = V - E + F - C = 0'));
  }

  // ── сцена three.js ──
  let edgeMesh = null, faceMesh = null, vertMesh = null, markMesh = null, P = null, faceData = null;
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), tmpC = new THREE.Color();
  function initThree() {
    const gl2 = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true });
    const renderer = new THREE.WebGLRenderer({ canvas, context: gl2 || undefined, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 200);
    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const dl = new THREE.DirectionalLight(0xffffff, 0.6); dl.position.set(2, 3, 4); scene.add(dl);
    R = { renderer, scene, camera };
    // мышь: орбита
    // мышь и палец: вращение одним, масштаб колесом или щипком двумя
    orbitControls(canvas, { rotate: (dx, dy) => { st.yaw -= dx * 0.006; st.pitch = Math.max(-1.45, Math.min(1.45, st.pitch + dy * 0.006)); }, zoom: (k) => { st.zoom = Math.max(0.3, Math.min(4, st.zoom * k)); }, end: () => { ctx.onState(); } });
  }
  function rebuild() {
    if (!R) return;
    fitR = 0;
    P = polytope(st.poly);
    for (const m of [edgeMesh, faceMesh, vertMesh, markMesh]) if (m) { R.scene.remove(m); m.geometry !== cyl && m.geometry.dispose(); }
    const segs = 12;
    edgeMesh = new THREE.InstancedMesh(cyl, new THREE.MeshBasicMaterial({ color: 0xffffff }), P.edges.length * segs);
    edgeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    edgeMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(P.edges.length * segs * 3), 3);
    R.scene.add(edgeMesh);
    // грани ячеек: каждая ячейка — свои грани, слегка стянутые к центру ячейки (в 4D)
    faceData = [];
    if (st.cells) {
      const HM = houseMeta(st.poly), colors = HM ? HM.colors : null;
      P.cells.forEach((c, ci) => {
        for (const ri of c.ridges) {
          const r = P.ridges[ri];
          // упорядочить вершины грани по кругу (в плоскости грани)
          const pts = r.verts.map((i) => P.verts[i]);
          const cen = centroid(pts);
          const u = normalize(sub(pts[0], cen));
          let v = sub(pts[1], cen); const d = v.reduce((s, x, k) => s + x * u[k], 0); v = normalize(v.map((x, k) => x - d * u[k]));
          const order = pts.map((p, k) => ({ k, a: Math.atan2(sub(p, cen).reduce((s, x, j) => s + x * v[j], 0), sub(p, cen).reduce((s, x, j) => s + x * u[j], 0)) })).sort((a, b) => a.a - b.a).map((o) => r.verts[o.k]);
          faceData.push({ cell: ci, verts: order, color: colors ? colors[ci] : null });
        }
      });
      const triCount = faceData.reduce((s, f) => s + f.verts.length - 2, 0);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(triCount * 9), 3));
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(triCount * 9), 3));
      faceMesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
      R.scene.add(faceMesh);
    }
    markMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    markMesh.visible = false;
    R.scene.add(markMesh);
    updatePassport();
  }
  function rotation() {
    if (st.pj === 'schlegel') {
      // диаграмма Шлегеля: ячейка с наибольшей w смотрит в точку зрения; разрешены только повороты, не трогающие w
      const best = outerCell();
      const ang3 = st.ang.map((a, k) => (PLANES4[k].includes(3) ? 0 : a));
      return matMul(rot4FromAngles(ang3), alignToW(best.normal));
    }
    let Rm = rot4FromAngles(st.ang);
    if (st.auto) Rm = matMul(Rm, autoR);
    return Rm;
  }
  const circR = () => Math.hypot(...P.verts[0]);
  const outerCell = () => P.cells.reduce((m, c) => (c.normal[3] > m.normal[3] ? c : m), P.cells[0]);
  function D() { return st.pj === 'schlegel' ? schlegelDistance(P, outerCell()) : 3 * circR(); }
  function project(X) { return projectWith(st.pj === 'schlegel' ? 'persp' : st.pj, X, D()); }
  function draw() {
    const Rm = rotation();
    const night = document.body.classList.contains('theme-night');
    const RV = P.verts.map((v) => matVec(Rm, v));
    const segs = 12;
    const kind = st.pj === 'stereo' ? 'stereo' : st.pj === 'ortho' ? 'ortho' : 'persp';
    const rad = (fitR || 2) * (st.poly === '600-cell' || st.poly === '120-cell' ? 0.0035 : 0.007) * (st.poly === 'tesseract' ? 1.4 : 1);
    let k = 0;
    const hiddenVerts = new Set();
    if (hiddenCells.size) { const shown = new Set(); P.cells.forEach((c, ci) => { if (!hiddenCells.has(ci)) c.verts.forEach((v) => shown.add(v)); }); P.verts.forEach((_, i) => { if (!shown.has(i)) hiddenVerts.add(i); }); }
    for (const [a, b] of P.edges) {
      const poly = hiddenVerts.has(a) || hiddenVerts.has(b) ? null : edgePoly(RV[a], RV[b], kind, D(), kind === 'stereo' ? segs : 1);
      for (let s = 0; s < segs; s++) {
        if (!poly || s >= poly.length - 1) { tmpM.makeScale(0, 0, 0); edgeMesh.setMatrixAt(k++, tmpM); continue; }
        const p0 = poly[s], p1 = poly[s + 1];
        const a3 = new THREE.Vector3(p0[0], p0[1], p0[2]), b3 = new THREE.Vector3(p1[0], p1[1], p1[2]);
        const dir = b3.clone().sub(a3), len = dir.length();
        if (len < 1e-9 || len > 50) { tmpM.makeScale(0, 0, 0); edgeMesh.setMatrixAt(k++, tmpM); continue; }
        tmpQ.setFromUnitVectors(Y, dir.normalize());
        tmpV.copy(a3).add(b3).multiplyScalar(0.5);
        tmpM.compose(tmpV, tmpQ, new THREE.Vector3(rad, len, rad));
        edgeMesh.setMatrixAt(k, tmpM);
        const w = (p0[3] + p1[3]) / 2 / Math.max(1, Math.hypot(...P.verts[0]));
        tmpC.set(anaKataColor(w * 1.4, night));
        edgeMesh.setColorAt(k, tmpC);
        k++;
      }
    }
    edgeMesh.instanceMatrix.needsUpdate = true;
    if (edgeMesh.instanceColor) edgeMesh.instanceColor.needsUpdate = true;
    if (faceMesh) faceMesh.visible = st.pj !== 'stereo';
    if (faceMesh && st.pj !== 'stereo') {
      const pos = faceMesh.geometry.attributes.position.array, col = faceMesh.geometry.attributes.color.array;
      let o = 0;
      const shrink = 0.86;
      for (const f of faceData) {
        const hidden = hiddenCells.has(f.cell);
        const cc = matVec(Rm, P.cells[f.cell].center);
        const pts = f.verts.map((vi) => { const X = lerp(cc, RV[vi], shrink); const p = project(X); return p; });
        if (f.color) tmpC.set(f.color); else tmpC.setHSL((f.cell * 0.618) % 1, 0.5, night ? 0.55 : 0.45);
        for (let t = 1; t < pts.length - 1; t++) for (const q of [pts[0], pts[t], pts[t + 1]]) {
          if (!q || hidden || Math.hypot(q[0], q[1], q[2]) > 40) { pos[o] = pos[o + 1] = pos[o + 2] = 0; } else { pos[o] = q[0]; pos[o + 1] = q[1]; pos[o + 2] = q[2]; }
          col[o] = tmpC.r; col[o + 1] = tmpC.g; col[o + 2] = tmpC.b; o += 3;
        }
      }
      faceMesh.geometry.attributes.position.needsUpdate = true;
      faceMesh.geometry.attributes.color.needsUpdate = true;
      faceMesh.material.opacity = st.poly === 'tesseract' ? 0.28 : st.poly === '600-cell' || st.poly === '120-cell' ? 0.12 : 0.2;
    }
    // посетитель дома
    const vis = ctx.shared.visitor;
    if (vis && st.poly === vis.house && (vis.house === 'tesseract' || vis.P)) {
      const X = matVec(Rm, vis.house === 'tesseract' ? scale(vis.X, 1 / 2) : vis.P);
      const p = project(X);
      markMesh.visible = !!p;
      if (p) { markMesh.position.set(p[0], p[1], p[2]); markMesh.scale.setScalar(0.04); }
    } else markMesh.visible = false;
    // камера
    const { w, h: hh } = { w: canvas.clientWidth, h: canvas.clientHeight };
    const sz = R.renderer.getSize(new THREE.Vector2());
    if (sz.x !== w || sz.y !== hh) R.renderer.setSize(w, hh, false);
    R.camera.aspect = w / Math.max(1, hh); R.camera.updateProjectionMatrix();
    // охват: радиус проекции вершин, сглаженный во времени
    let rmax = 0.5;
    for (const v of RV) { const p = project(v); if (p) { const r = Math.hypot(p[0], p[1], p[2]); if (r < 60) rmax = Math.max(rmax, r); } }
    if (st.pj === 'stereo') rmax = Math.min(rmax, 4.5);
    fitR = fitR ? fitR + (rmax - fitR) * 0.08 : rmax;
    const dist = (fitR / Math.tan(20 * Math.PI / 180)) * 1.15 / st.zoom + fitR;
    R.camera.position.set(dist * Math.cos(st.pitch) * Math.sin(st.yaw), dist * Math.sin(st.pitch), dist * Math.cos(st.pitch) * Math.cos(st.yaw));
    R.camera.lookAt(0, 0, 0);
    R.scene.background = new THREE.Color(cssVar('--board') || '#070914');
    R.renderer.render(R.scene, R.camera);
  }
  function frame(t) {
    if (!active) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    if (lowerOn) { drawLower(dt); return; }
    if (st.auto) {
      autoQ.l = qmul(qaxis([0, 0.6, 0.8], dt * 0.35), autoQ.l);
      autoQ.r = qmul(autoQ.r, qaxis([0.8, 0, 0.6], dt * 0.22));
      autoR = rot4FromQuats(autoQ.l, autoQ.r);
    }
    draw();
  }

  // ── ступенью ниже: куб на плоскости ──
  const cubeAng = [0.5, 0.3, 0];
  function drawLower(dt) {
    const c = lower.querySelector('canvas');
    const { w, h: hh } = fitCanvas(c);
    const g = c.getContext('2d');
    g.fillStyle = cssVar('--board'); g.fillRect(0, 0, w, hh);
    if (st.auto) { cubeAng[0] += dt * 0.4; cubeAng[1] += dt * 0.27; }
    const P3 = polytope('cube');
    const rx = (p, a) => [p[0], Math.cos(a) * p[1] - Math.sin(a) * p[2], Math.sin(a) * p[1] + Math.cos(a) * p[2]];
    const ry = (p, a) => [Math.cos(a) * p[0] + Math.sin(a) * p[2], p[1], -Math.sin(a) * p[0] + Math.cos(a) * p[2]];
    const RV = P3.verts.map((v) => ry(rx(v, cubeAng[1]), cubeAng[0]));
    const Dd = 4.5, s = Math.min(w, hh) / 5;
    const pr = (p) => { const k = st.pj === 'ortho' ? 1 : Dd / (Dd - p[2]); return [w / 2 + p[0] * k * s, hh / 2 - p[1] * k * s, p[2]]; };
    const Q = RV.map(pr);
    const night = document.body.classList.contains('theme-night');
    const faces = P3.cells.map((cc, ci) => ({ ci, verts: cc.verts, z: centroid(cc.verts.map((i) => RV[i]))[2] })).sort((a, b) => a.z - b.z);
    const cols = { 0: '#c8963e' };
    for (const f of faces) {
      const cen = centroid(f.verts.map((i) => P3.verts[i]));
      const ang = f.verts.slice().sort((a, b) => {
        const pa = sub(P3.verts[a], cen), pb = sub(P3.verts[b], cen);
        const ax = P3.cells[f.ci].normal.findIndex((x) => Math.abs(x) > 0.5);
        const [i, j] = [0, 1, 2].filter((k) => k !== ax);
        return Math.atan2(pa[j], pa[i]) - Math.atan2(pb[j], pb[i]);
      });
      const n = P3.cells[f.ci].normal, ax = n.findIndex((x) => Math.abs(x) > 0.5);
      const key = 'xyz'[ax] + (n[ax] > 0 ? '+' : '-');
      const palette = { 'x+': '#c8963e', 'x-': '#4a5aa8', 'z+': '#7f9a84', 'z-': '#b8613f', 'y+': '#bcd8e2', 'y-': '#5a524c' };
      g.fillStyle = palette[key]; g.globalAlpha = 0.33;
      g.beginPath(); ang.forEach((i, k) => (k ? g.lineTo(Q[i][0], Q[i][1]) : g.moveTo(Q[i][0], Q[i][1]))); g.closePath(); g.fill();
      g.globalAlpha = 1;
    }
    void cols;
    for (const [a, b] of P3.edges) {
      const z = (RV[a][2] + RV[b][2]) / 2;
      g.strokeStyle = anaKataColor(z / 1.7, night); g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(Q[a][0], Q[a][1]); g.lineTo(Q[b][0], Q[b][1]); g.stroke();
    }
    g.fillStyle = cssVar('--dim'); g.font = 13 * (window.devicePixelRatio || 1) + 'px Spectral, serif';
    g.fillText('Плоское существо видит лишь тень куба: квадрат в квадрате. Цвет рёбер — глубина z, которой у него нет.', 14, hh - 16);
  }

  function setLower(on) { lowerOn = !!on; lower.hidden = !lowerOn; }

  return {
    _debug: { get st() { return st; } },
    id: 'outside', title: 'Снаружи', hint: 'Политопы 4D во вращении и четыре проекции', el: L.el,
    activate() { renderLegend(); if (!R) initThree(); rebuild(); active = true; last = 0; raf = requestAnimationFrame(frame); },
    deactivate() { active = false; cancelAnimationFrame(raf); },
    setLower,
    getState() { return { poly: st.poly, pj: st.pj, a: st.ang.map((x) => Math.round(x * 180 / Math.PI)).join('_'), au: st.auto, hd: st.hide, ce: st.cells }; },
    setState(s) {
      if (s.poly && POLYTOPES[s.poly] && POLYTOPES[s.poly].dim === 4) { st.poly = s.poly; polySeg.set(s.poly); }
      if (s.pj) { st.pj = s.pj; pjSeg.set(s.pj); }
      if (typeof s.a === 'string') { s.a.split('_').forEach((v, k) => { if (k < 6 && isFinite(+v)) { st.ang[k] = (+v) * Math.PI / 180; sliders[k].set(+v); } }); }
      if ('au' in s) st.auto = s.au === 1 || s.au === '1';
      if (typeof s.hd === 'number') st.hide = s.hd;
      if ('ce' in s) st.cells = s.ce === 1 || s.ce === '1';
      renderLegend();
      if (R) rebuild();
    },
    redraw() { if (active && !lowerOn && R && P) draw(); },
    exportCanvas() { if (lowerOn) return lower.querySelector('canvas'); if (R) draw(); return canvas; },
    exportSvg() {
      if (!R || !P) return null;
      const Rm = rotation(), RV = P.verts.map((v) => matVec(Rm, v));
      const w = canvas.clientWidth, hh = canvas.clientHeight, kind = st.pj === 'stereo' ? 'stereo' : st.pj === 'ortho' ? 'ortho' : 'persp';
      const night = document.body.classList.contains('theme-night');
      const toScr = (p) => { const v = new THREE.Vector3(p[0], p[1], p[2]).project(R.camera); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * hh]; };
      let out = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hh}" viewBox="0 0 ${w} ${hh}"><rect width="100%" height="100%" fill="${cssVar('--board')}"/>`;
      for (const [a, b] of P.edges) {
        const poly = edgePoly(RV[a], RV[b], kind, D(), kind === 'stereo' ? 12 : 1);
        if (!poly) continue;
        const pts = poly.map(toScr).map((q) => q.map((x) => x.toFixed(1)).join(',')).join(' ');
        const wv = (poly[0][3] + poly[poly.length - 1][3]) / 2 / Math.max(1, Math.hypot(...P.verts[0]));
        out += `<polyline points="${pts}" fill="none" stroke="${anaKataColor(wv * 1.4, night)}" stroke-width="1.6"/>`;
      }
      return out + '</svg>';
    },
  };
}

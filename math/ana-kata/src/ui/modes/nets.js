// Режим «Развёртка»: 261 развёртка тессеракта (11 у куба ступенью ниже), складывание по шарнирам, новые двери.
import * as THREE from 'three';
import { h, facts, fmt, seg, slider, clearEl } from '../dom.js';
import { instrument } from '../layout.js';
import { fx } from '../tex.js';
import { riddleBox } from '../riddles.js';
import NETS from '../../data/nets.json';
import { netWorld, unfold, foldPlacement, foldSign, newDoors, placedVerts } from '../../core/nets.js';
import { tesseractHouse } from '../../core/rooms.js';
import { CUBE_COLORS, CUBE_NAMES } from '../../render/flat.js';
import { dist, centroid, sub, normalize, dot } from '../../core/vecn.js';
import { anaKataColor, cssVar } from '../../render/project.js';

function worldOf(name) {
  const Wd = netWorld(name);
  const meta = name === 'tesseract'
    ? tesseractHouse().rooms.map((r) => ({ name: r.name, color: r.color }))
    : Wd.M.cells.map((c) => { const i = c.normal.findIndex((x) => Math.abs(x) > 0.5); const k = 'xyz'[i] + (c.normal[i] > 0 ? '+' : '-'); return { name: CUBE_NAMES[k], color: CUBE_COLORS[k] }; });
  // многоугольники и рёбра каждой ячейки в её локальных координатах
  const cells = Wd.M.cells.map((c) => {
    const vs = c.verts, d = Wd.M.d;
    let el = Infinity; for (let i = 1; i < vs.length; i++) el = Math.min(el, dist(vs[0], vs[i]));
    const edges = [];
    for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) if (Math.abs(dist(vs[i], vs[j]) - el) < 1e-6) edges.push([i, j]);
    const ordered = (idx) => {
      const pts = idx.map((i) => vs[i]), cen = centroid(pts);
      const u = normalize(sub(pts[0], cen));
      const nrm = d === 3 ? normalize(sub(centroid(pts), [0, 0, 0])) : null;
      return idx.map((i) => {
        const v = sub(vs[i], cen);
        if (d === 2) return { i, a: Math.atan2(v[1], v[0]) };
        const w = [nrm[1] * u[2] - nrm[2] * u[1], nrm[2] * u[0] - nrm[0] * u[2], nrm[0] * u[1] - nrm[1] * u[0]];
        return { i, a: Math.atan2(dot(v, w), dot(v, u)) };
      }).sort((a, b) => a.a - b.a).map((o) => o.i);
    };
    const polys = d === 3 ? c.faces.map((f) => ordered(f.vertIds.map((id) => c.vertIds.indexOf(id)))) : [ordered(vs.map((_, i) => i))];
    return { edges, polys };
  });
  return { name, Wd, meta, cells, sign: foldSign(Wd), data: NETS[name] };
}

export function createNets(ctx) {
  const L = instrument('nets');
  const canvas = h('canvas');
  const labels = h('div', { class: 'overlay labels' });
  L.stage.append(canvas, labels);
  L.note.textContent = 'Ползунок складывает развёртку: каждый шарнир поворачивается на свой угол в четвёртом измерении. Мышью — вращать вид, колесом — масштаб.';
  const worlds = {};
  const getWorld = (n) => worlds[n] || (worlds[n] = worldOf(n));
  const st = { net: 0, t: 0, filter: 'all', yaw: 0.7, pitch: 0.45, zoom: 1, world: 'tesseract' };
  let R = null, active = false, raf = 0, last = 0, play = null, dirty = true;

  const list = h('div', { class: 'nets-list' });
  const filterSeg = seg([['all', 'все'], ['cross', 'крест'], ['tower', 'башни'], ['spiral', 'спирали'], ['compact', 'компактные']], 'all', (v) => { st.filter = v; fillList(); });
  const tSlider = slider({ label: 'сложить', min: 0, max: 1, step: 0.001, value: 0, show: (v) => fmt(v * 100, 0) + ' %', onInput: (v) => { st.t = v; play = null; dirty = true; ctx.onState(); } });
  const countLine = h('p', { class: 'lede' });
  L.left.append(
    h('h2', null, 'Развёртка'),
    h('p', { class: 'lede' }, 'Тессеракт режется по граням на восемь кубов, связанных деревом шарниров. Разных развёрток — 261; каждую можно сложить обратно — тогда свободные грани сходятся попарно, и появляются новые двери.'),
    countLine,
    filterSeg, list,
    tSlider,
    h('div', { class: 'row' },
      h('button', { class: 'btn primary', onclick: () => { play = { t0: performance.now(), from: st.t < 0.99 ? st.t : 0, shake: true }; } }, 'землетрясение'),
      h('button', { class: 'btn', onclick: () => { play = { t0: performance.now(), from: st.t, back: true }; } }, 'развернуть'),
      h('button', { class: 'btn', onclick: () => ctx.go('inside', { run: 'quake' }) }, 'войти в дом →')),
    riddleBox([
      { q: 'Сколько всего развёрток у тессеракта?', answer: () => getWorld('tesseract').data.nets.length },
      { q: 'А у куба?', answer: () => getWorld('cube').data.nets.length },
      { q: 'Сколько новых дверей появляется при складывании любой развёртки тессеракта?', answer: () => getWorld('tesseract').Wd.edges.length - 7, explain: '24 грани минус 7 шарниров дерева.' },
    ]),
  );
  const passport = h('div');
  L.right.append(h('h2', null, 'Паспорт'), passport);

  function filtered() {
    const W = getWorld(st.world);
    const nets = W.data.nets.map((n, i) => ({ ...n, i }));
    if (st.filter === 'cross') return nets.filter((n) => n.cross);
    if (st.filter === 'tower') return nets.filter((n) => n.line >= (W.Wd.M.d === 3 ? 4 : 4));
    if (st.filter === 'spiral') return nets.filter((n) => n.line <= 2); // нигде трёх кубов в ряд: развёртка вьётся
    if (st.filter === 'compact') { const mv = Math.min(...nets.map((n) => n.volume)); return nets.filter((n) => n.volume === mv); }
    return nets;
  }
  function thumb(W, net) {
    const c = h('canvas', { width: 124, height: 112 });
    const g = c.getContext('2d');
    const U = unfold(W.Wd, net.tree, 0);
    const d = W.Wd.M.d;
    const pts = U.place.map((p) => p.b);
    const iso = (p) => d === 3 ? [p[0] - p[2] * 0.55, -p[1] - p[2] * 0.32 + p[0] * 0.1] : [p[0], -p[1]];
    const P2 = pts.map(iso);
    const xs = P2.map((p) => p[0]), ys = P2.map((p) => p[1]);
    const sc = Math.min(100 / (Math.max(...xs) - Math.min(...xs) + 1.6), 92 / (Math.max(...ys) - Math.min(...ys) + 1.6));
    const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
    const order = pts.map((p, i) => ({ i, z: d === 3 ? p[2] - p[0] * 0.1 + p[1] * 0.1 : 0 })).sort((a, b) => b.z - a.z);
    for (const { i } of order) {
      const [x, y] = P2[i];
      const s = sc * 0.92;
      g.fillStyle = W.meta[i].color; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 1;
      const X = 62 + (x - cx) * sc, Y = 56 + (y - cy) * sc;
      if (d === 3) {
        g.beginPath(); g.rect(X - s / 2, Y - s / 2, s, s); g.fill(); g.stroke();
        g.globalAlpha = 0.55; g.beginPath(); g.moveTo(X - s / 2, Y - s / 2); g.lineTo(X - s / 2 - s * 0.45, Y - s / 2 + s * 0.1 - s * 0.22); g.lineTo(X + s / 2 - s * 0.45, Y - s / 2 - s * 0.32 + s * 0.1); g.lineTo(X + s / 2, Y - s / 2); g.closePath(); g.fill(); g.stroke(); g.globalAlpha = 1;
      } else { g.beginPath(); g.rect(X - s / 2, Y - s / 2, s, s); g.fill(); g.stroke(); }
    }
    return c;
  }
  function fillList() {
    const W = getWorld(st.world);
    clearEl(list);
    for (const n of filtered()) {
      const b = h('button', { class: n.i === st.net ? 'on' : '', title: 'развёртка №' + (n.i + 1) + (n.cross ? ' — крест' : ''), onclick: () => { st.net = n.i; st.t = 0; tSlider.set(0); play = null; dirty = true; for (const x of list.children) x.classList.toggle('on', x === b); ctx.onState(); } }, thumb(W, n), h('span', null, n.i + 1));
      list.append(b);
    }
    countLine.textContent = W.name === 'tesseract'
      ? `Остовных деревьев ${W.data.trees.toLocaleString('ru')}, перекрытий ${W.data.overlaps}, различных развёрток ${W.data.nets.length}.`
      : `Ступенью ниже: у куба ${W.data.trees} остовных деревьев и ${W.data.nets.length} развёрток.`;
  }

  // ── сцена ──
  let meshes = [];
  function initThree() {
    const gl2 = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true });
    const renderer = new THREE.WebGLRenderer({ canvas, context: gl2 || undefined, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.05, 200);
    R = { renderer, scene, camera };
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (!drag) return; st.yaw -= (e.clientX - drag.x) * 0.006; st.pitch = Math.max(-1.45, Math.min(1.45, st.pitch + (e.clientY - drag.y) * 0.006)); drag.x = e.clientX; drag.y = e.clientY; dirty = true; });
    canvas.addEventListener('pointerup', () => { drag = null; });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); st.zoom = Math.max(0.3, Math.min(4, st.zoom * Math.exp(-e.deltaY * 0.001))); dirty = true; }, { passive: false });
  }
  function buildMeshes() {
    for (const m of meshes) { R.scene.remove(m); m.geometry.dispose(); }
    meshes = [];
    const W = getWorld(st.world);
    W.cells.forEach((cl, ci) => {
      const triN = cl.polys.reduce((s, p) => s + p.length - 2, 0);
      const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(triN * 9), 3));
      const fm = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: W.meta[ci].color, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
      const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cl.edges.length * 6), 3));
      const em = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: W.meta[ci].color }));
      fm.userData = { ci, kind: 'f' }; em.userData = { ci, kind: 'e' };
      R.scene.add(fm, em); meshes.push(fm, em);
    });
  }
  let builtFor = '';
  function draw() {
    const W = getWorld(st.world);
    if (builtFor !== st.world) { buildMeshes(); builtFor = st.world; }
    const net = W.data.nets[st.net] || W.data.nets[0];
    const pl = foldPlacement(W.Wd, net.tree, st.t, 0, W.sign);
    const n = W.Wd.M.n;
    const D = 3.2;
    const night = document.body.classList.contains('theme-night');
    const proj = (X) => (n === 4 ? (() => { const k = D / (D - X[3]); return [X[0] * k, X[1] * k, X[2] * k, X[3]]; })() : [X[0], X[1], X[2], X[2]]);
    const all = [];
    W.cells.forEach((cl, ci) => {
      const V = placedVerts(W.Wd, pl, ci).map(proj);
      all.push(...V);
      const fm = meshes[ci * 2], em = meshes[ci * 2 + 1];
      const fp = fm.geometry.attributes.position.array; let o = 0;
      for (const poly of cl.polys) for (let k = 1; k < poly.length - 1; k++) for (const vi of [poly[0], poly[k], poly[k + 1]]) { fp[o++] = V[vi][0]; fp[o++] = V[vi][1]; fp[o++] = V[vi][2]; }
      fm.geometry.attributes.position.needsUpdate = true; fm.geometry.computeBoundingSphere();
      const ep = em.geometry.attributes.position.array; o = 0;
      for (const [a, b] of cl.edges) for (const vi of [a, b]) { ep[o++] = V[vi][0]; ep[o++] = V[vi][1]; ep[o++] = V[vi][2]; }
      em.geometry.attributes.position.needsUpdate = true; em.geometry.computeBoundingSphere();
      // цвет рёбер: глубина в четвёртом измерении
      const wAvg = n === 4 ? V.reduce((s, p) => s + p[3], 0) / V.length : 0;
      em.material.color.set(n === 4 && Math.abs(wAvg) > 0.02 ? anaKataColor(wAvg * 1.6 * W.sign * -1, night) : W.meta[ci].color);
    });
    const cen = centroid(all.map((p) => p.slice(0, 3)));
    let rad = 0.5; for (const p of all) rad = Math.max(rad, dist(p.slice(0, 3), cen));
    const w = canvas.clientWidth, hh = canvas.clientHeight;
    const sz = R.renderer.getSize(new THREE.Vector2());
    if (sz.x !== w || sz.y !== hh) R.renderer.setSize(w, hh, false);
    R.camera.aspect = w / Math.max(1, hh); R.camera.updateProjectionMatrix();
    const dd = (rad / Math.tan(19 * Math.PI / 180)) * 1.1 / st.zoom + rad;
    const shake = play && play.shake && st.t < 0.98 ? Math.sin(performance.now() / 23) * 0.02 * rad * (1 - st.t) : 0;
    R.camera.position.set(cen[0] + dd * Math.cos(st.pitch) * Math.sin(st.yaw) + shake, cen[1] + dd * Math.sin(st.pitch), cen[2] + dd * Math.cos(st.pitch) * Math.cos(st.yaw));
    R.camera.lookAt(cen[0] + shake, cen[1], cen[2]);
    R.scene.background = new THREE.Color(cssVar('--board') || '#070914');
    R.renderer.render(R.scene, R.camera);
    drawLabels(W, pl, proj);
    updatePassport(W, net);
  }
  // Зазор между гранями будущей двери: расстояние в 4D между центрами двух свободных граней при текущем t.
  const faceX = (W, pl, a, b) => { const f = W.Wd.M.cells[a].faces.find((q) => q.nb === b); return pl[a].M.map((row) => row.reduce((s, x, k) => s + x * f.center[k], 0)).map((x, i) => x + pl[a].o[i]); };
  let gaps0 = { key: '', v: [] }, gapsNow = [];
  function doorGaps(W, net, pl) {
    const doors = newDoors(W.Wd, net.tree);
    const key = st.world + ':' + st.net;
    if (gaps0.key !== key) { const p0 = foldPlacement(W.Wd, net.tree, 0, 0, W.sign); gaps0 = { key, v: doors.map(([a, b]) => dist(faceX(W, p0, a, b), faceX(W, p0, b, a))) }; }
    gapsNow = doors.map(([a, b], i) => ({ a, b, gap: dist(faceX(W, pl, a, b), faceX(W, pl, b, a)), gap0: gaps0.v[i] }));
    return gapsNow;
  }
  function drawLabels(W, pl, proj) {
    clearEl(labels);
    const net = W.data.nets[st.net];
    const w = canvas.clientWidth, hh = canvas.clientHeight;
    // метки появляются по ходу складывания, когда грани подходят друг к другу
    for (const d of doorGaps(W, net, pl)) {
      const k = 1 - d.gap / Math.max(1e-9, 0.45 * d.gap0);
      if (k <= 0) continue;
      const X = faceX(W, pl, d.a, d.b).map((x, i) => (x + faceX(W, pl, d.b, d.a)[i]) / 2);
      const p = proj(X);
      const v = new THREE.Vector3(p[0], p[1], p[2]).project(R.camera);
      if (v.z > 1) continue;
      const closed = d.gap < 1e-6;
      labels.append(h('span', { class: closed ? 'door closed' : 'door', style: { left: ((v.x + 1) / 2) * w + 'px', top: ((1 - v.y) / 2) * hh + 'px', fontSize: '10.5px', opacity: String(Math.min(1, 0.25 + k)) } }, (closed ? 'новая дверь: ' : '') + W.meta[d.a].name + ' ↔ ' + W.meta[d.b].name));
    }
  }
  let passKey = '';
  function updatePassport(W, net) {
    const closedN = gapsNow.filter((d) => d.gap < 1e-6).length;
    const key = st.world + st.net + Math.round(st.t * 20) + ':' + closedN;
    if (key === passKey) return; passKey = key;
    const doors = newDoors(W.Wd, net.tree);
    const inTree = net.tree.map((ei) => W.Wd.edges[ei]);
    const ang = Math.acos(dot(W.Wd.M.cells[0].normal, W.Wd.M.cells[inTree[0][0] === 0 ? inTree[0][1] : inTree[0][0]].normal)) * 180 / Math.PI;
    clearEl(passport);
    passport.append(facts([
      ['развёртка', '№ ' + (st.net + 1) + ' из ' + W.data.nets.length + (net.cross ? ' (крест)' : '')],
      ['деревьев этой формы', net.trees], ['габарит', net.box.join(' × ')], ['самая длинная цепочка', net.line],
      ['шарниров', inTree.length], ['новых дверей', doors.length],
      ['угол шарнира', fmt(st.t * ang, 1) + '° из ' + fmt(ang, 0) + '°'],
    ]));
    const tbl = h('table', { class: 'doors-table' });
    tbl.append(h('tr', null, h('td', null, h('b', null, 'шарниры дерева')), h('td')));
    for (const [a, b] of inTree) tbl.append(h('tr', null, h('td', null, W.meta[a].name + ' — ' + W.meta[b].name), h('td', null, 'с начала')));
    tbl.append(h('tr', null, h('td', null, h('b', null, 'новые двери')), h('td')));
    for (const [a, b] of doors) {
      const d = gapsNow.find((q) => q.a === a && q.b === b), closed = d && d.gap < 1e-6;
      tbl.append(h('tr', null, h('td', { class: closed ? 'new' : '' }, W.meta[a].name + ' ↔ ' + W.meta[b].name), h('td', { class: closed ? 'new' : '' }, closed ? 'сошлась' : d ? 'зазор ' + fmt(d.gap, 2) : '—')));
    }
    passport.append(tbl, fx(W.name === 'tesseract' ? '24 - 7 = 17\\ \\text{новых дверей};\\quad 261\\ \\text{развёртка}' : '12 - 5 = 7;\\quad 11\\ \\text{развёрток}'));
    passport.append(h('p', { class: 'explain' }, W.name === 'tesseract'
      ? 'Цвет рёбер при складывании — глубина в четвёртом измерении: кубы уходят «вглубь» гиперплоскости корня (Востока). В конце Восток — внешняя оболочка, остальные кубы внутри: это и есть диаграмма Шлегеля.'
      : 'Ступенью ниже: шесть квадратов, пять шарниров, и семь рёбер сходятся при складывании. Плоское существо видит развёртку, но не может её сложить: для этого нужна третья ось.'));
  }
  function frame(t) {
    if (!active) return;
    raf = requestAnimationFrame(frame);
    last = t;
    if (play) {
      const k = (performance.now() - play.t0) / 2600;
      st.t = play.back ? Math.max(0, play.from * (1 - k)) : Math.min(1, play.from + (1 - play.from) * k);
      tSlider.set(st.t); dirty = true;
      if (k >= 1) { play = null; ctx.onState(); }
    }
    if (dirty || play) { dirty = false; draw(); }
  }
  function setLower(on) {
    const w = on ? 'cube' : 'tesseract';
    if (w === st.world) return;
    st.world = w; if (st.net >= getWorld(w).data.nets.length) st.net = 0; fillList(); dirty = true;
  }
  return {
    id: 'nets', title: 'Развёртка', hint: '261 развёртка тессеракта и её складывание', el: L.el,
    activate() { if (!R) initThree(); if (!list.children.length) fillList(); active = true; dirty = true; raf = requestAnimationFrame(frame); },
    deactivate() { active = false; cancelAnimationFrame(raf); },
    setLower,
    getState() { return { n: st.net + 1, t: Math.round(st.t * 1000) / 1000 }; },
    setState(s) {
      if (typeof s.n === 'number') st.net = Math.max(0, s.n - 1);
      if (typeof s.t === 'number') { st.t = Math.max(0, Math.min(1, s.t)); tSlider.set(st.t); }
      dirty = true; if (list.children.length) fillList();
    },
    redraw() { dirty = true; },
    exportCanvas() { if (R) draw(); return canvas; },
    exportStl() {
      // развёртка при t = 0: внешние грани кубов (внутренние стыки отброшены)
      const W = getWorld(st.world);
      if (W.Wd.M.d !== 3) return null;
      const net = W.data.nets[st.net];
      const U = unfold(W.Wd, net.tree, 0);
      const size = 20; // мм на ребро
      const cubes = U.place.map((p) => p.b.map((x) => Math.round(x)));
      const set = new Set(cubes.map((c) => c.join(',')));
      let out = 'solid ana_kata_net\n';
      const tri = (a, b, c, nrm) => { out += `facet normal ${nrm.join(' ')}\n outer loop\n` + [a, b, c].map((p) => `  vertex ${p.map((x) => (x * size).toFixed(3)).join(' ')}\n`).join('') + ' endloop\nendfacet\n'; };
      for (const c of cubes) for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
        const nb = c.slice(); nb[ax] += s;
        if (set.has(nb.join(','))) continue;
        const [u, v] = [0, 1, 2].filter((k) => k !== ax);
        const corner = (a, b) => { const p = c.map((x) => x); p[ax] += s * 0.5; p[u] += a * 0.5; p[v] += b * 0.5; return p; };
        const nrm = [0, 0, 0]; nrm[ax] = s;
        const q = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
        const flip = ((u + 1) % 3 === v) === (s < 0);
        if (flip) { tri(q[0], q[2], q[1], nrm); tri(q[0], q[3], q[2], nrm); } else { tri(q[0], q[1], q[2], nrm); tri(q[0], q[2], q[3], nrm); }
      }
      return out + 'endsolid ana_kata_net\n';
    },
    svgInLower: true,
    exportSvg() {
      if (!R) return null;
      const W = getWorld(st.world), net = W.data.nets[st.net];
      const pl = foldPlacement(W.Wd, net.tree, st.t, 0, W.sign);
      const n = W.Wd.M.n, D = 3.2;
      const proj = (X) => (n === 4 ? (() => { const k = D / (D - X[3]); return [X[0] * k, X[1] * k, X[2] * k]; })() : X);
      const w = canvas.clientWidth, hh = canvas.clientHeight;
      let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hh}"><rect width="100%" height="100%" fill="${cssVar('--board')}"/>`;
      W.cells.forEach((cl, ci) => {
        const V = placedVerts(W.Wd, pl, ci).map(proj).map((p) => { const v = new THREE.Vector3(p[0], p[1], p[2]).project(R.camera); return [((v.x + 1) / 2 * w).toFixed(1), ((1 - v.y) / 2 * hh).toFixed(1)]; });
        for (const [a, b] of cl.edges) s += `<line x1="${V[a][0]}" y1="${V[a][1]}" x2="${V[b][0]}" y2="${V[b][1]}" stroke="${W.meta[ci].color}" stroke-width="1.5"/>`;
      });
      return s + '</svg>';
    },
  };
}

// Режим «Развёртка»: развёртки всех шести правильных политопов (ступенью ниже — их трёхмерных двойников).
// Где классов немного — все классы (у тессеракта 261, у 16-ячейника 110 912, посчитаны заранее);
// у 24-, 120- и 600-ячейника — случайная развёртка по кнопке и развёртка, выращенная без перекрытий.
// Складывание по шарнирам, новые двери, честная проверка перекрытий, STL.
import * as THREE from 'three';
import { h, facts, fmt, seg, slider, clearEl } from '../dom.js';
import { instrument } from '../layout.js';
import { fx } from '../tex.js';
import { riddleBox } from '../riddles.js';
import NETS from '../../data/nets.js';
import COUNTS from '../../data/net-counts.js';
import { netWorld, unfold, foldPlacement, foldSign, newDoors, placedVerts, enumerateByGroup, randomTree, growNet, netOverlaps } from '../../core/nets.js';
import { POLYTOPES, POLY_ORDER } from '../../core/polytope.js';
import { tesseractHouse } from '../../core/rooms.js';
import { buildHouse, HOUSES } from '../../core/house.js';
import { antWorld, LOWER_OF } from '../../render/flat.js';
import { dist, centroid, sub, normalize, dot, add, matVec } from '../../core/vecn.js';
import { anaKataColor, cssVar } from '../../render/project.js';
import { orbitControls } from '../touch.js';

// Как получены развёртки мира: data — заранее посчитанные классы со статистикой (куб, тессеракт),
// group — все классы перебором прямо на странице (деревьев мало), packed — 110 912 классов 16-ячейника из файла,
// random — классов слишком много: случайная развёртка по кнопке.
const KIND = { tesseract: 'data', cube: 'data', '5-cell': 'group', tetrahedron: 'group', octahedron: 'group', '16-cell': 'packed' };
const kindOf = (name) => KIND[name] || 'random';
// Числа из статьи Buekenhout, Parker (1998), «The number of nets of the regular convex polytopes in dimension ≤ 4».
const PAPER = { '5-cell': '3', tesseract: '261', '16-cell': '110 912', '24-cell': '17 895 697 067 018 274' };
const PAPER_3D = { tetrahedron: '2', cube: '11', octahedron: '11', dodecahedron: '43 380', icosahedron: '43 380' };
const PAGE = 96;
const big = (s) => String(s).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const short = (s) => { s = String(s); return s.length <= 21 ? big(s) : s[0] + ',' + s.slice(1, 4) + ' · 10' + supDigits(s.length - 1); };
const supDigits = (n) => String(n).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('');
const NAME_GEN = { '5-cell': '5-ячейника', tesseract: 'тессеракта', '16-cell': '16-ячейника', '24-cell': '24-ячейника', '120-cell': '120-ячейника', '600-cell': '600-ячейника', tetrahedron: 'тетраэдра', cube: 'куба', octahedron: 'октаэдра', 'rhombic-dodecahedron': 'ромбододекаэдра', dodecahedron: 'додекаэдра', icosahedron: 'икосаэдра' };

function metaOf(name, M) {
  if (name === 'tesseract') return tesseractHouse().rooms.map((r) => ({ name: r.name, color: r.color }));
  if (HOUSES[name]) { const H = buildHouse(name, Object.keys(HOUSES[name].variants)[0]); return H.rooms.map((r) => ({ name: r.name, color: r.color })); }
  if (M.d === 2) return antWorld(name).faces.map((f) => ({ name: f.name, color: f.color }));
  return M.cells.map((_, i) => ({ name: 'ячейка ' + (i + 1), color: '#888' }));
}

function worldOf(name) {
  const Wd = netWorld(name);
  const meta = metaOf(name, Wd.M);
  // многоугольники и рёбра каждой ячейки в её локальных координатах
  const cells = Wd.M.cells.map((c) => {
    const vs = c.verts, d = Wd.M.d;
    let el = Infinity; for (let i = 1; i < vs.length; i++) el = Math.min(el, dist(vs[0], vs[i]));
    for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) el = Math.min(el, dist(vs[i], vs[j]));
    const edges = [];
    for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) if (Math.abs(dist(vs[i], vs[j]) - el) < 1e-6) edges.push([i, j]);
    const ordered = (idx) => {
      const pts = idx.map((i) => vs[i]), cen = centroid(pts);
      const u = normalize(sub(pts[0], cen));
      const nrm = d === 3 ? normalize(sub(cen, centroid(vs))) : null;
      return idx.map((i) => {
        const v = sub(vs[i], cen);
        if (d === 2) return { i, a: Math.atan2(v[1], v[0]) };
        const w = [nrm[1] * u[2] - nrm[2] * u[1], nrm[2] * u[0] - nrm[0] * u[2], nrm[0] * u[1] - nrm[1] * u[0]];
        return { i, a: Math.atan2(dot(v, w), dot(v, u)) };
      }).sort((a, b) => a.a - b.a).map((o) => o.i);
    };
    const polys = d === 3 ? c.faces.map((f) => ordered(f.vertIds.map((id) => c.vertIds.indexOf(id)))) : [ordered(vs.map((_, i) => i))];
    return { edges, polys, el };
  });
  const W = { name, Wd, meta, cells, sign: foldSign(Wd), kind: kindOf(name), nCells: Wd.M.cells.length, nRidges: Wd.edges.length, counts: COUNTS[name] };
  if (W.kind === 'data') W.nets = NETS[name].nets;
  if (W.kind === 'group') W.nets = enumerateByGroup(name).nets.sort((a, b) => b.trees - a.trees);
  return W;
}

// 16-ячейник: маски деревьев и стабилизаторы из упакованного файла; диаметр и наибольшая степень дерева — на месте.
function decode16(D) {
  const bin = atob(D.packed), n = D.classes;
  const masks = new Uint32Array(n), stab = new Uint16Array(n);
  let p = 0, prev = 0;
  for (let i = 0; i < n; i++) {
    let d = 0, mul = 1, b;
    do { b = bin.charCodeAt(p++); d += (b & 127) * mul; mul *= 128; } while (b & 128);
    prev += d; masks[i] = prev; stab[i] = bin.charCodeAt(p++);
  }
  const over = new Set(D.overlapIdx);
  return { masks, stab, over, group: D.group };
}
const treeOfMask = (m) => { const t = []; for (let i = 0; i < 32; i++) if (m >>> i & 1) t.push(i); return t; };
function treeShape(nCells, edges, tree) {
  const adj = Array.from({ length: nCells }, () => []);
  for (const e of tree) { const [a, b] = edges[e]; adj[a].push(b); adj[b].push(a); }
  const far = (s) => { const dd = new Array(nCells).fill(-1); dd[s] = 0; const q = [s]; let last = s; for (let k = 0; k < q.length; k++) for (const v of adj[q[k]]) if (dd[v] < 0) { dd[v] = dd[q[k]] + 1; q.push(v); last = v; } return [last, dd[last]]; };
  const [a] = far(0), [, diam] = far(a);
  return { diam, maxDeg: Math.max(...adj.map((x) => x.length)) };
}

export function createNets(ctx) {
  const L = instrument('nets');
  const canvas = h('canvas');
  const labels = h('div', { class: 'overlay labels' });
  L.stage.append(canvas, labels);
  L.note.textContent = 'Ползунок складывает развёртку: каждый шарнир поворачивается на свой угол в объемлющем пространстве. Мышью — вращать вид, колесом — масштаб.';
  const worlds = {};
  const getWorld = (n) => worlds[n] || (worlds[n] = worldOf(n));
  const st = { poly: 'tesseract', lower: false, net: 0, t: 0, filter: 'all', page: 0, rk: 'grow', rs: 1, yaw: 0.7, pitch: 0.45, zoom: 1 };
  const worldName = () => (st.lower ? LOWER_OF[st.poly] : st.poly);
  let D16 = null, D16loading = null, shapes16 = null;
  let R = null, active = false, raf = 0, play = null, dirty = true;
  const history = [];   // последние случайные развёртки: {name, rk, rs}
  const randCache = new Map();

  const worldSeg = seg(POLY_ORDER.map((p) => [p, POLYTOPES[p].title]), st.poly, (v) => { st.poly = v; st.net = 0; st.page = 0; st.filter = 'all'; st.t = 0; tSlider.set(0); play = null; refreshWorld(); ctx.onState(); });
  const lede = h('p', { class: 'lede' });
  const countLine = h('p', { class: 'lede' });
  const filterBox = h('div');
  const list = h('div', { class: 'nets-list' });
  const pager = h('div', { class: 'row' });
  const randBox = h('div');
  const tSlider = slider({ label: 'сложить', min: 0, max: 1, step: 0.001, value: 0, show: (v) => fmt(v * 100, 0) + ' %', onInput: (v) => { st.t = v; play = null; dirty = true; ctx.onState(); } });
  L.left.append(
    h('h2', null, 'Развёртка'),
    worldSeg, lede, countLine,
    filterBox, list, pager, randBox,
    tSlider,
    h('div', { class: 'row' },
      h('button', { class: 'btn primary', onclick: () => { play = { t0: performance.now(), from: st.t < 0.99 ? st.t : 0, shake: true }; } }, 'землетрясение'),
      h('button', { class: 'btn', onclick: () => { play = { t0: performance.now(), from: st.t, back: true }; } }, 'развернуть'),
      h('button', { class: 'btn', onclick: () => ctx.go('inside', st.poly === 'tesseract' ? { run: 'quake' } : { h: st.poly, run: 'quake' }) }, 'войти в дом →')),
    riddleBox([
      { q: 'Сколько всего развёрток у тессеракта?', answer: () => 261 },
      { q: 'А у куба?', answer: () => 11 },
      { q: 'Сколько новых дверей появляется при складывании любой развёртки тессеракта?', answer: () => 24 - 7, explain: '24 грани минус 7 шарниров дерева.' },
      { q: 'А при складывании развёртки 600-ячейника?', answer: () => 1200 - 599, explain: '1200 треугольных граней минус 599 шарниров: дерево на 600 ячейках. У 120-ячейника столько же: 720 пятиугольников минус 119 шарниров.' },
      { q: 'Сколько из 110 912 развёрток 16-ячейника перекрываются?', answer: () => COUNTS['16-cell'].overlaps, explain: 'Ни одна: это проверено для каждого класса, ячейка с ячейкой, теоремой о разделяющей оси.' },
    ]),
  );
  const passport = h('div');
  L.right.append(h('h2', null, 'Паспорт'), passport);

  // ── выбор развёртки ──
  function ensure16(then) {
    if (D16) return true;
    if (!D16loading) D16loading = import('../../data/nets-16cell.js').then((m) => { D16 = decode16(m.default); D16loading = null; then(); });
    return false;
  }
  function currentNets() {
    const W = getWorld(worldName());
    if (W.kind === 'packed') {
      if (!D16) return null;
      return { length: D16.masks.length, get: (i) => ({ tree: treeOfMask(D16.masks[i]), trees: D16.group / D16.stab[i], overlap: D16.over.has(i) }) };
    }
    if (W.nets) return { length: W.nets.length, get: (i) => W.nets[i] };
    return null;
  }
  function filters(W) {
    if (W.kind === 'data') return [['all', 'все'], ['cross', 'крест'], ['tower', 'башни'], ['spiral', 'спирали'], ['compact', 'компактные']];
    if (W.kind === 'packed') return [['all', 'все'], ['path', 'цепочки'], ['star', 'с узлом на 4'], ['sym', 'симметричные']];
    return null;
  }
  function filteredIdx() {
    const W = getWorld(worldName()), N = currentNets();
    if (!N) return [];
    const all = [...Array(N.length).keys()];
    if (W.kind === 'data') {
      const nets = W.nets;
      if (st.filter === 'cross') return all.filter((i) => nets[i].cross);
      if (st.filter === 'tower') return all.filter((i) => nets[i].line >= 4);
      if (st.filter === 'spiral') return all.filter((i) => nets[i].line <= 2); // нигде трёх кубов в ряд: развёртка вьётся
      if (st.filter === 'compact') { const mv = Math.min(...nets.map((n) => n.volume)); return all.filter((i) => nets[i].volume === mv); }
    }
    if (W.kind === 'packed' && st.filter !== 'all') {
      if (!shapes16) { shapes16 = new Uint8Array(N.length * 2); for (let i = 0; i < N.length; i++) { const s = treeShape(16, W.Wd.edges, treeOfMask(D16.masks[i])); shapes16[2 * i] = s.diam; shapes16[2 * i + 1] = s.maxDeg; } }
      if (st.filter === 'path') return all.filter((i) => shapes16[2 * i] === 15);
      if (st.filter === 'star') return all.filter((i) => shapes16[2 * i + 1] === 4);
      if (st.filter === 'sym') return all.filter((i) => D16.stab[i] > 1);
    }
    return all;
  }
  function currentTree() {
    const W = getWorld(worldName());
    if (W.kind === 'random') return randomNet(W.name, st.rk, st.rs).tree;
    const N = currentNets();
    if (!N) return null;
    return N.get(Math.min(st.net, N.length - 1)).tree;
  }
  function randomNet(name, rk, rs) {
    const key = name + ':' + rk + ':' + rs;
    if (!randCache.has(key)) {
      const Wd = getWorld(name).Wd;
      const g = rk === 'grow' ? growNet(Wd, rs) : null;
      randCache.set(key, g ? { tree: g.tree, tries: g.tries } : { tree: randomTree(Wd, rs), tries: 0, failed: rk === 'grow' });
      if (randCache.size > 60) randCache.delete(randCache.keys().next().value);
    }
    return randCache.get(key);
  }
  const ovCache = new Map();
  function overlapsOf(W, tree) {
    const key = W.name + ':' + tree.join(',');
    if (!ovCache.has(key)) { ovCache.set(key, netOverlaps(W.Wd, tree)); if (ovCache.size > 40) ovCache.delete(ovCache.keys().next().value); }
    return ovCache.get(key);
  }

  function thumb(W, tree, overlap) {
    const c = h('canvas', { width: 124, height: 112 });
    const g = c.getContext('2d');
    const pl = foldPlacement(W.Wd, tree, 0, 0, W.sign);
    const d = W.Wd.M.d;
    const iso = (p) => d === 3 ? [p[0] - p[2] * 0.55, -p[1] - p[2] * 0.32 + p[0] * 0.1] : [p[0], -p[1]];
    const polys = [];
    W.cells.forEach((cl, ci) => {
      const V = placedVerts(W.Wd, pl, ci);
      for (const poly of cl.polys) {
        const pts = poly.map((i) => V[i]);
        polys.push({ ci, P: pts.map(iso), z: d === 3 ? pts.reduce((s, p) => s + p[2] - p[0] * 0.1 + p[1] * 0.1, 0) / pts.length : 0 });
      }
    });
    const xs = polys.flatMap((q) => q.P.map((p) => p[0])), ys = polys.flatMap((q) => q.P.map((p) => p[1]));
    const sc = Math.min(112 / (Math.max(...xs) - Math.min(...xs) + 1e-9), 100 / (Math.max(...ys) - Math.min(...ys) + 1e-9));
    const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
    polys.sort((a, b) => b.z - a.z);
    const thin = W.nCells > 30;
    for (const q of polys) {
      g.beginPath();
      q.P.forEach(([x, y], k) => { const X = 62 + (x - cx) * sc, Y = 56 + (y - cy) * sc; if (k) g.lineTo(X, Y); else g.moveTo(X, Y); });
      g.closePath();
      g.globalAlpha = d === 3 ? (thin ? 0.25 : 0.5) : 0.9; g.fillStyle = W.meta[q.ci].color; g.fill();
      g.globalAlpha = 1; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = thin ? 0.3 : 0.8; g.stroke();
    }
    if (overlap) { g.strokeStyle = '#ff3b4e'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 121, 109); }
    return c;
  }

  function refreshWorld() {
    const W = getWorld(worldName());
    worldSeg.set(st.poly);
    const lowerTxt = st.lower ? ' Ступенью ниже: трёхмерный двойник политопа, его развёртки плоские.' : '';
    const cellWord = W.Wd.M.d === 3 ? 'ячеек' : 'граней';
    const T = W.Wd.P.title[0].toUpperCase() + W.Wd.P.title.slice(1);
    lede.textContent = `${T} режется по ${W.Wd.M.d === 3 ? 'граням' : 'рёбрам'} на ${W.nCells} ${cellWord}, связанных деревом шарниров (их ${W.nCells - 1}). ` +
      `Каждую развёртку можно сложить обратно — тогда свободные ${W.Wd.M.d === 3 ? 'грани' : 'рёбра'} сходятся попарно, и появляются новые двери.` + lowerTxt;
    const C = W.counts;
    if (W.kind === 'random') {
      const known = PAPER[W.name] ? ` Классов по симметрии — ${PAPER[W.name]} (Buekenhout, Parker 1998).` : PAPER_3D[W.name] ? ` Классов по симметрии — ${PAPER_3D[W.name]}.` : C && C.classes ? ` Классов по симметрии — ${big(C.classes)} (перебор на этом сайте).` : ' Числа классов в статье Buekenhout–Parker для него нет, а перебрать столько деревьев нельзя.';
      countLine.textContent = `Остовных деревьев ${short(C ? C.trees : '?')}.${known} ${C && C.classes ? 'Ни одна не перекрывается; здесь' : 'Показать их все нельзя —'} развёртка по кнопке.`;
    } else {
      const ov = C ? (C.overlaps ? `, с перекрытием ${C.overlaps}` : ', ни одна не перекрывается') : '';
      countLine.textContent = `Остовных деревьев ${big(C ? C.trees : '?')}, группа симметрий порядка ${C ? C.group : '?'}, различных развёрток ${big(C ? C.classes : '?')}${ov}.`;
    }
    fillList();
    dirty = true;
  }
  function fillList() {
    const W = getWorld(worldName());
    clearEl(list); clearEl(pager); clearEl(filterBox); clearEl(randBox);
    list.hidden = W.kind === 'random'; pager.hidden = W.kind === 'random'; randBox.hidden = W.kind !== 'random';
    if (W.kind === 'random') { fillRandom(W); return; }
    if (W.kind === 'packed' && !D16) { if (!ensure16(() => { fillList(); dirty = true; })) list.append(h('p', { class: 'hint' }, 'Загружаю 110 912 классов…')); return; }
    const F = filters(W);
    if (F) filterBox.append(seg(F, st.filter, (v) => { st.filter = v; st.page = 0; fillList(); }));
    const N = currentNets(), idx = filteredIdx();
    const pages = Math.max(1, Math.ceil(idx.length / PAGE));
    st.page = Math.max(0, Math.min(st.page, pages - 1));
    for (const i of idx.slice(st.page * PAGE, st.page * PAGE + PAGE)) {
      const n = N.get(i);
      const b = h('button', { class: i === st.net ? 'on' : '', title: 'развёртка №' + (i + 1) + (n.cross ? ' — крест' : '') + (n.overlap ? ' — перекрывается' : ''), onclick: () => { pick(i); for (const x of list.children) x.classList.toggle('on', x === b); } }, thumb(W, n.tree, n.overlap), h('span', null, i + 1));
      list.append(b);
    }
    if (pages > 1 || W.kind === 'packed') {
      const num = h('input', { type: 'number', min: 1, max: N.length, value: st.net + 1, style: { width: '7em' }, onchange: () => { const v = Math.max(1, Math.min(N.length, Math.round(+num.value) || 1)) - 1; pick(v); st.filter = 'all'; st.page = Math.floor(v / PAGE); fillList(); } });
      pager.append(
        h('button', { class: 'btn', disabled: st.page === 0, onclick: () => { st.page--; fillList(); } }, '‹'),
        h('span', { class: 'hint' }, ` стр. ${st.page + 1} из ${pages} (${big(idx.length)}) `),
        h('button', { class: 'btn', disabled: st.page >= pages - 1, onclick: () => { st.page++; fillList(); } }, '›'),
        h('label', { class: 'hint' }, ' № ', num),
        h('button', { class: 'btn', onclick: () => { const v = idx[Math.floor(Math.random() * idx.length)]; pick(v); st.page = Math.floor(idx.indexOf(v) / PAGE); fillList(); } }, 'наугад'));
    }
  }
  function pick(i) { st.net = i; st.t = 0; tSlider.set(0); play = null; dirty = true; ctx.onState(); }
  function fillRandom(W) {
    const seedIn = h('input', { type: 'number', min: 1, value: st.rs, style: { width: '8em' }, onchange: () => { setRandom(st.rk, Math.max(1, Math.round(+seedIn.value) || 1)); } });
    const newSeed = () => 1 + Math.floor(Math.random() * 1e6);
    randBox.append(
      h('div', { class: 'row' },
        h('button', { class: 'btn primary', title: 'дерево растёт ячейка за ячейкой, ближние к корню первыми; ячейка, задевающая уже разложенные, пропускается', onclick: () => setRandom('grow', newSeed()) }, 'вырастить без перекрытий'),
        h('button', { class: 'btn', title: 'равновероятное остовное дерево (алгоритм Уилсона)', onclick: () => setRandom('uniform', newSeed()) }, 'случайное дерево')),
      h('div', { class: 'row' }, h('label', { class: 'hint' }, 'зерно ', seedIn), h('span', { class: 'hint' }, st.rk === 'grow' ? ' выращенная' : ' равновероятная')),
      h('p', { class: 'hint' }, W.counts && W.counts.classes && !W.counts.overlaps
        ? 'Перекрытий у его развёрток нет — проверено для каждого класса; обе кнопки дают честные развёртки.'
        : W.nCells > 24
          ? 'Равновероятное дерево у такого политопа почти всегда даёт развёртку, где ячейки налезают друг на друга (они обведены красным). Выращенная развёртка проверяет каждую ячейку при укладке.'
          : 'Равновероятное дерево изредка (примерно одно из пятидесяти) даёт перекрытие — тогда ячейки обведены красным.'));
    const hist = h('div', { class: 'nets-list' });
    for (const r of history.filter((x) => x.name === W.name)) {
      const R0 = randomNet(r.name, r.rk, r.rs), ov = overlapsOf(W, R0.tree).length > 0;
      const b = h('button', { class: r.rk === st.rk && r.rs === st.rs ? 'on' : '', title: (r.rk === 'grow' ? 'выращенная' : 'равновероятная') + ', зерно ' + r.rs, onclick: () => setRandom(r.rk, r.rs) }, thumb(W, R0.tree, ov), h('span', null, r.rs));
      hist.append(b);
    }
    if (hist.children.length) randBox.append(h('p', { class: 'hint' }, 'Недавние:'), hist);
  }
  function setRandom(rk, rs) {
    st.rk = rk; st.rs = rs;
    const name = worldName();
    if (!history.some((x) => x.name === name && x.rk === rk && x.rs === rs)) { history.unshift({ name, rk, rs }); if (history.length > 24) history.pop(); }
    st.t = 0; tSlider.set(0); play = null; dirty = true;
    fillList(); ctx.onState();
  }

  // ── сцена ──
  let meshes = [];
  function initThree() {
    const gl2 = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true });
    const renderer = new THREE.WebGLRenderer({ canvas, context: gl2 || undefined, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.05, 400);
    R = { renderer, scene, camera };
    // мышь и палец: вращение одним, масштаб колесом или щипком двумя
    orbitControls(canvas, { rotate: (dx, dy) => { st.yaw -= dx * 0.006; st.pitch = Math.max(-1.45, Math.min(1.45, st.pitch + dy * 0.006)); dirty = true; }, zoom: (k) => { st.zoom = Math.max(0.3, Math.min(6, st.zoom * k)); dirty = true; } });
  }
  function buildMeshes(W) {
    for (const m of meshes) { R.scene.remove(m); m.geometry.dispose(); m.material.dispose(); }
    meshes = [];
    const op = W.nCells > 100 ? 0.16 : W.nCells > 24 ? 0.24 : 0.32;
    W.cells.forEach((cl, ci) => {
      const triN = cl.polys.reduce((s, p) => s + p.length - 2, 0);
      const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(triN * 9), 3));
      const fm = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: W.meta[ci].color, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false }));
      const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cl.edges.length * 6), 3));
      const em = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: W.meta[ci].color }));
      fm.userData = { ci, kind: 'f' }; em.userData = { ci, kind: 'e' };
      R.scene.add(fm, em); meshes.push(fm, em);
    });
  }
  let builtFor = '';
  const projOf = (n) => { const D = 3.2; return (X) => (n === 4 ? (() => { const k = D / (D - X[3]); return [X[0] * k, X[1] * k, X[2] * k, X[3]]; })() : [X[0], X[1], X[2], X[2]]); };
  function draw() {
    const W = getWorld(worldName());
    const tree = currentTree();
    if (!tree) return;
    if (builtFor !== W.name) { buildMeshes(W); builtFor = W.name; }
    const pl = foldPlacement(W.Wd, tree, st.t, 0, W.sign);
    const n = W.Wd.M.n;
    const night = document.body.classList.contains('theme-night');
    const proj = projOf(n);
    const ov = overlapsOf(W, tree), ovCells = new Set(ov.flat());
    // глубина в четвёртом измерении — в масштабе ребра
    const el = W.cells[0].el, wk = 1.6 / Math.max(el, 1e-9);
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
      // цвет рёбер: перекрытие (пока развёртка лежит), иначе глубина в четвёртом измерении
      const wAvg = n === 4 ? V.reduce((s, p) => s + p[3], 0) / V.length : 0;
      if (st.t < 0.02 && ovCells.has(ci)) em.material.color.set('#ff3b4e');
      else em.material.color.set(n === 4 && Math.abs(wAvg) > 0.02 * el ? anaKataColor(wAvg * wk * W.sign * -1, night) : W.meta[ci].color);
    });
    const cen = centroid(all.map((p) => p.slice(0, 3)));
    let rad = 0.5 * el; for (const p of all) rad = Math.max(rad, dist(p.slice(0, 3), cen));
    const w = canvas.clientWidth, hh = canvas.clientHeight;
    const sz = R.renderer.getSize(new THREE.Vector2());
    if (sz.x !== w || sz.y !== hh) R.renderer.setSize(w, hh, false);
    R.camera.aspect = w / Math.max(1, hh); R.camera.near = rad * 0.01; R.camera.far = rad * 40; R.camera.updateProjectionMatrix();
    const dd = (rad / Math.tan(19 * Math.PI / 180)) * 1.1 / st.zoom + rad;
    const shake = play && play.shake && st.t < 0.98 ? Math.sin(performance.now() / 23) * 0.02 * rad * (1 - st.t) : 0;
    R.camera.position.set(cen[0] + dd * Math.cos(st.pitch) * Math.sin(st.yaw) + shake, cen[1] + dd * Math.sin(st.pitch), cen[2] + dd * Math.cos(st.pitch) * Math.cos(st.yaw));
    R.camera.lookAt(cen[0] + shake, cen[1], cen[2]);
    R.scene.background = new THREE.Color(cssVar('--board') || '#070914');
    R.renderer.render(R.scene, R.camera);
    doorGaps(W, tree, pl);
    drawLabels(W, pl, proj);
    updatePassport(W, tree, ov);
  }
  // Зазор между гранями будущей двери: расстояние между центрами двух свободных граней при текущем t.
  const faceX = (W, pl, a, b) => { const f = W.Wd.M.cells[a].faces.find((q) => q.nb === b); return pl[a].M.map((row) => row.reduce((s, x, k) => s + x * f.center[k], 0)).map((x, i) => x + pl[a].o[i]); };
  let gaps0 = { key: '', v: [] }, gapsNow = [];
  function doorGaps(W, tree, pl) {
    const doors = newDoors(W.Wd, tree);
    const key = W.name + ':' + tree.join(',');
    if (gaps0.key !== key) { const p0 = foldPlacement(W.Wd, tree, 0, 0, W.sign); gaps0 = { key, v: doors.map(([a, b]) => dist(faceX(W, p0, a, b), faceX(W, p0, b, a))) }; }
    gapsNow = doors.map(([a, b], i) => ({ a, b, gap: dist(faceX(W, pl, a, b), faceX(W, pl, b, a)), gap0: gaps0.v[i] }));
    return gapsNow;
  }
  function drawLabels(W, pl, proj) {
    clearEl(labels);
    if (W.nCells > 24) return;   // у 120- и 600-ячейника дверей сотни: метки только в паспорте
    const w = canvas.clientWidth, hh = canvas.clientHeight;
    const tol = 1e-6 * W.cells[0].el;
    // метки появляются по ходу складывания, когда грани подходят друг к другу
    for (const d of gapsNow) {
      const k = 1 - d.gap / Math.max(1e-9, 0.45 * d.gap0);
      if (k <= 0) continue;
      const X = faceX(W, pl, d.a, d.b).map((x, i) => (x + faceX(W, pl, d.b, d.a)[i]) / 2);
      const p = proj(X);
      const v = new THREE.Vector3(p[0], p[1], p[2]).project(R.camera);
      if (v.z > 1) continue;
      const closed = d.gap < tol;
      labels.append(h('span', { class: closed ? 'door closed' : 'door', style: { left: ((v.x + 1) / 2) * w + 'px', top: ((1 - v.y) / 2) * hh + 'px', fontSize: '10.5px', opacity: String(Math.min(1, 0.25 + k)) } }, (closed ? 'новая дверь: ' : '') + W.meta[d.a].name + ' ↔ ' + W.meta[d.b].name));
    }
  }
  let passKey = '';
  function updatePassport(W, tree, ov) {
    const tol = 1e-6 * W.cells[0].el;
    const closedN = gapsNow.filter((d) => d.gap < tol).length;
    const key = W.name + ':' + tree.join(',') + ':' + Math.round(st.t * 20) + ':' + closedN;
    if (key === passKey) return; passKey = key;
    const doors = newDoors(W.Wd, tree);
    const inTree = tree.map((ei) => W.Wd.edges[ei]);
    const [a0, b0] = inTree[0];
    const ang = Math.acos(Math.max(-1, Math.min(1, dot(W.Wd.M.cells[a0].normal, W.Wd.M.cells[b0].normal)))) * 180 / Math.PI;
    const N = currentNets();
    const net = W.kind !== 'random' && N ? N.get(Math.min(st.net, N.length - 1)) : null;
    const rows = [['политоп', W.Wd.P.title + (st.lower ? ' (ступенью ниже)' : '')]];
    if (net) {
      rows.push(['развёртка', '№ ' + (st.net + 1) + ' из ' + big(N.length) + (net.cross ? ' (крест)' : '')], ['деревьев этой формы', net.trees]);
      if (net.box) rows.push(['габарит', net.box.join(' × ')], ['самая длинная цепочка', net.line]);
    } else {
      const r = randomNet(W.name, st.rk, st.rs);
      rows.push(['развёртка', (st.rk === 'grow' ? 'выращенная' : 'равновероятная') + ', зерно ' + st.rs]);
      if (r.tries > 1) rows.push(['попыток роста', r.tries]);
      if (r.failed) rows.push(['рост', 'не удался — показано случайное дерево']);
    }
    const sh = treeShape(W.nCells, W.Wd.edges, tree);
    rows.push(['ячеек', W.nCells], ['шарниров', inTree.length], ['новых дверей', doors.length], ['диаметр дерева', sh.diam], ['наибольшая степень', sh.maxDeg],
      ['перекрытия', ov.length ? ov.length + ' пар' + (ov.length === 1 ? 'а' : ov.length < 5 ? 'ы' : '') + ' ячеек' : 'нет'],
      ['угол шарнира', fmt(st.t * ang, 1) + '° из ' + fmt(ang, 1) + '°']);
    clearEl(passport);
    passport.append(facts(rows));
    // числа развёрток
    const C = W.counts;
    const cnt = [['остовных деревьев', short(C ? C.trees : '?')], ['группа симметрий', C ? big(C.group) : '?']];
    if (C && C.classes) cnt.push(['классов (перебор здесь)', big(C.classes)], ['из них с перекрытием', C.overlaps]);
    if (PAPER[W.name]) cnt.push(['в статье Buekenhout–Parker', PAPER[W.name]]);
    else if (PAPER_3D[W.name]) cnt.push(['известное число', PAPER_3D[W.name]]);
    else if (!C || !C.classes) cnt.push(['классов', 'перебором не сосчитать']);
    passport.append(h('h3', null, 'Сколько всего'), facts(cnt));
    const tbl = h('table', { class: 'doors-table' });
    const LIM = 40;
    tbl.append(h('tr', null, h('td', null, h('b', null, 'шарниры дерева')), h('td')));
    for (const [a, b] of inTree.slice(0, LIM)) tbl.append(h('tr', null, h('td', null, W.meta[a].name + ' — ' + W.meta[b].name), h('td', null, 'с начала')));
    if (inTree.length > LIM) tbl.append(h('tr', null, h('td', { class: 'hint' }, `… и ещё ${inTree.length - LIM}`), h('td')));
    tbl.append(h('tr', null, h('td', null, h('b', null, 'новые двери')), h('td')));
    doors.slice(0, LIM).forEach(([a, b]) => {
      const d = gapsNow.find((q) => q.a === a && q.b === b), closed = d && d.gap < tol;
      tbl.append(h('tr', null, h('td', { class: closed ? 'new' : '' }, W.meta[a].name + ' ↔ ' + W.meta[b].name), h('td', { class: closed ? 'new' : '' }, closed ? 'сошлась' : d ? 'зазор ' + fmt(d.gap / W.cells[0].el, 2) : '—')));
    });
    if (doors.length > LIM) tbl.append(h('tr', null, h('td', { class: 'hint' }, `… и ещё ${doors.length - LIM}; сошлось ${closedN} из ${doors.length}`), h('td')));
    if (ov.length) {
      tbl.append(h('tr', null, h('td', null, h('b', null, 'перекрываются')), h('td')));
      for (const [a, b] of ov.slice(0, 12)) tbl.append(h('tr', null, h('td', null, W.meta[a].name + ' × ' + W.meta[b].name), h('td', null, 'внутренности пересекаются')));
      if (ov.length > 12) tbl.append(h('tr', null, h('td', { class: 'hint' }, `… и ещё ${ov.length - 12}`), h('td')));
    }
    const known = PAPER[W.name] || PAPER_3D[W.name] || (C && C.classes ? big(C.classes) : null);
    passport.append(tbl, fx(`${W.nRidges} - ${W.nCells - 1} = ${W.nRidges - W.nCells + 1}\\ \\text{новых дверей}` + (known ? `;\\quad ${known.replace(/ /g, '\\,')}\\ \\text{развёрток}` : '')));
    passport.append(h('p', { class: 'explain' }, explain(W, ov)));
  }
  function explain(W, ov) {
    if (W.name === 'tesseract') return 'Цвет рёбер при складывании — глубина в четвёртом измерении: кубы уходят «вглубь» гиперплоскости корня (Востока). В конце Восток — внешняя оболочка, остальные кубы внутри: это и есть диаграмма Шлегеля.';
    if (W.name === 'cube') return 'Ступенью ниже: шесть квадратов, пять шарниров, и семь рёбер сходятся при складывании. Плоское существо видит развёртку, но не может её сложить: для этого нужна третья ось.';
    const s = W.Wd.M.d === 3
      ? `Цвет рёбер при складывании — глубина в четвёртом измерении, ячейки уходят вглубь гиперплоскости корня. В конце корень — внешняя оболочка, остальные ${W.nCells - 1} ячеек внутри (диаграмма Шлегеля).`
      : `Ступенью ниже: ${W.nCells} граней ${NAME_GEN[W.name]}, ${W.nCells - 1} шарниров; плоское существо видит развёртку, но сложить её может лишь третья ось.`;
    return s + (ov.length ? ' Эта развёртка перекрывается: в трёхмерии её ячейки налезают друг на друга, хотя сложенная она — честная поверхность политопа.' : '');
  }
  function frame() {
    if (!active) return;
    raf = requestAnimationFrame(frame);
    if (play) {
      const k = (performance.now() - play.t0) / 2600;
      st.t = play.back ? Math.max(0, play.from * (1 - k)) : Math.min(1, play.from + (1 - play.from) * k);
      tSlider.set(st.t); dirty = true;
      if (k >= 1) { play = null; ctx.onState(); }
    }
    if (dirty || play) { dirty = false; draw(); }
  }
  function setLower(on) {
    if (!!on === st.lower) return;
    st.lower = !!on; st.net = 0; st.page = 0; st.filter = 'all';
    refreshWorld();
  }
  return {
    id: 'nets', title: 'Развёртка', hint: 'Развёртки шести политопов и их складывание', el: L.el,
    activate() { if (!R) initThree(); if (!lede.textContent) refreshWorld(); active = true; dirty = true; raf = requestAnimationFrame(frame); },
    deactivate() { active = false; cancelAnimationFrame(raf); },
    setLower,
    getState() {
      const W = getWorld(worldName());
      return { ...(st.poly !== 'tesseract' ? { nw: st.poly } : {}), ...(W.kind === 'random' ? { rk: st.rk, rs: st.rs } : { n: st.net + 1 }), t: Math.round(st.t * 1000) / 1000 };
    },
    setState(s) {
      const nw = s.nw && POLYTOPES[s.nw] && LOWER_OF[s.nw] ? s.nw : 'tesseract';
      if (nw !== st.poly) { st.poly = nw; st.filter = 'all'; st.page = 0; }
      if (typeof s.n === 'number') { st.net = Math.max(0, s.n - 1); st.page = Math.floor(st.net / PAGE); }
      if (s.rk === 'grow' || s.rk === 'uniform') st.rk = s.rk;
      if (s.rs !== undefined && Number.isFinite(+s.rs)) st.rs = Math.max(1, Math.round(+s.rs));
      if (typeof s.t === 'number') { st.t = Math.max(0, Math.min(1, s.t)); tSlider.set(st.t); }
      if (getWorld(worldName()).kind === 'random' && !history.some((x) => x.name === worldName() && x.rk === st.rk && x.rs === st.rs)) history.unshift({ name: worldName(), rk: st.rk, rs: st.rs });
      refreshWorld();
    },
    redraw() { dirty = true; },
    exportCanvas() { if (R) draw(); return canvas; },
    exportStl() {
      // развёртка при t = 0 как твёрдое тело: грани ячеек, кроме совпадающих (шарниры и случайные стыки); ребро — 20 мм
      const W = getWorld(worldName());
      if (W.Wd.M.d !== 3) return null;
      const tree = currentTree();
      const U = unfold(W.Wd, tree, 0);
      const size = 20 / W.cells[0].el;
      const faces = [];
      W.Wd.M.cells.forEach((c, ci) => {
        const pl = U.place[ci];
        const V = c.verts.map((x) => add(matVec(pl.A, x), pl.b));
        const cc = centroid(V);
        for (const poly of W.cells[ci].polys) {
          const P = poly.map((i) => V[i]), fc = centroid(P);
          faces.push({ P, fc, out: normalize(sub(fc, cc)) });
        }
      });
      const keyOf = (p) => p.map((x) => Math.round(x * 1e4)).join(',');
      const seen = new Map();
      for (const f of faces) { const k = keyOf(f.fc); seen.set(k, (seen.get(k) || 0) + 1); }
      let out = 'solid ana_kata_net\n';
      const tri = (a, b, c, nrm) => { out += `facet normal ${nrm.map((x) => x.toFixed(6)).join(' ')}\n outer loop\n` + [a, b, c].map((p) => `  vertex ${p.map((x) => (x * size).toFixed(3)).join(' ')}\n`).join('') + ' endloop\nendfacet\n'; };
      for (const f of faces) {
        if (seen.get(keyOf(f.fc)) > 1) continue;
        const [p0] = f.P;
        for (let k = 1; k < f.P.length - 1; k++) {
          const a = p0, b = f.P[k], c = f.P[k + 1];
          const u = sub(b, a), v = sub(c, a);
          const nrm = normalize([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
          if (dot(nrm, f.out) >= 0) tri(a, b, c, nrm); else tri(a, c, b, nrm.map((x) => -x));
        }
      }
      return out + 'endsolid ana_kata_net\n';
    },
    svgInLower: true,
    exportSvg() {
      if (!R) return null;
      const W = getWorld(worldName()), tree = currentTree();
      if (!tree) return null;
      const pl = foldPlacement(W.Wd, tree, st.t, 0, W.sign);
      const proj = projOf(W.Wd.M.n);
      const w = canvas.clientWidth, hh = canvas.clientHeight;
      let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hh}"><rect width="100%" height="100%" fill="${cssVar('--board')}"/>`;
      W.cells.forEach((cl, ci) => {
        const V = placedVerts(W.Wd, pl, ci).map(proj).map((p) => { const v = new THREE.Vector3(p[0], p[1], p[2]).project(R.camera); return [((v.x + 1) / 2 * w).toFixed(1), ((1 - v.y) / 2 * hh).toFixed(1)]; });
        for (const [a, b] of cl.edges) s += `<line x1="${V[a][0]}" y1="${V[a][1]}" x2="${V[b][0]}" y2="${V[b][1]}" stroke="${W.meta[ci].color}" stroke-width="${W.nCells > 100 ? 0.6 : 1.5}"/>`;
      });
      return s + '</svg>';
    },
    _debug: { get st() { return st; }, getWorld, currentTree, overlapsOf },
  };
}

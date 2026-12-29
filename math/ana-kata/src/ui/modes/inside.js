// Режим «Изнутри»: прогулка по восьми комнатам поверхности тессеракта.
import { h, facts, fmt, check, seg, slider, clearEl } from '../dom.js';
import { instrument } from '../layout.js';
import { fx } from '../tex.js';
import { riddleBox } from '../riddles.js';
import { tesseractHouse, setGravity, HALF } from '../../core/rooms.js';
import { buildHouse, HOUSES, houseReport, transitions } from '../../core/house.js';
import { buildHouseInstruments, wedge } from '../../core/house-instruments.js';
import { disc, passOpenings } from '../../core/openings.js';
import { touchPad } from '../touch.js';
import { alignToW } from '../../core/rot4.js';
import { schlegelDistance } from '../../core/polytope.js';
import { matVec } from '../../core/vecn.js';
import { gravityFromAngles, gravityTable, gravityLabel, support, slideAccel, faceName, FRICTION_DEG, G0 } from '../../core/gravity.js';
import { buildInstruments, INSTRUMENT_TITLES, findPeak } from '../../core/instruments.js';
import { sceneByCell, traceHouse, cameraRay } from '../../core/trace.js';
import {
  createWalker, stepWalker, cameraOf, avatarOf, ladderNear, ladderDownNear, hatchNear, climb, holonomy, resetFrame, toggleArrow, angleToStand,
  globalPos, EYE,
} from '../../core/walker.js';
import { toGlobal, geodesic } from '../../core/manifold.js';
import { norm, normalize, dot, sub, add, scale, axpy } from '../../core/vecn.js';
import { createInsideRenderer, INST_IDS } from '../../render/inside.js';
import { persp4, view3, fitCanvas, cssVar } from '../../render/project.js';
import { createAnt, stepAnt, drawAntWorld, cubeWorld, antWorld, LOWER_OF } from '../../render/flat.js';

const DEG = 180 / Math.PI;
const PRESETS = {
  corridor: { title: 'Длинный коридор', note: 'Смотри вдоль нити: через четыре проёма видна собственная спина.', cell: 'E', p: [-1.4, -HALF + EYE, 0.32], fwd: [1, -0.03, 0] },
  edge: { title: 'У ребра', note: 'Столбы «Аны» видны дважды: свет огибает ребро с двух сторон. Включи «показать лучи» — оба пути (и третий, дальний) появятся на карте.', cell: 'N', p: [-1.1, -HALF + EYE, 1.5], fwd: [-0.24, -0.04, -0.97] },
  loop: { title: 'Обход ребра', note: 'Со стрелкой в руках — три комнаты вокруг ребра. Вернёшься в Юг, а стрелка повёрнута на 90°.', cell: 'S', p: [-2 + 0.3 * Math.SQRT1_2, -HALF + EYE, -0.3 * Math.SQRT1_2], fwd: [Math.SQRT1_2, 0, -Math.SQRT1_2], loop: true },
  downup: { title: 'Вниз и вверх', note: 'По лестнице в невесомый Подпол, насквозь — и снизу в противоположную комнату.', cell: 'E', ladder: true },
  quake: { title: 'Землетрясение', note: 'Развёртка сомкнулась: склейки появляются, и дом открывается проём за проёмом.', cell: 'E', p: [-1.6, -HALF + EYE, 0.2], fwd: [1, 0, -0.1], quake: true },
};

// Дом по ключу: тессеракт — со своими приборами; остальные — от Архитектора (приборы — следующий этап).
const houseCache = new Map();
function getHouse(id, vk) {
  if (id === 'tesseract' || !HOUSES[id]) { const H = tesseractHouse(); if (!houseCache.has('tesseract')) houseCache.set('tesseract', { H, I: buildInstruments(H) }); return houseCache.get('tesseract'); }
  const spec = HOUSES[id], v = spec.variants[vk] ? vk : Object.keys(spec.variants)[0];
  const orientKey = id + ':' + v; // у вариантов одной ориентации разные лестницы и жёлоба (Архитектор чинит связность под их тяготение)
  if (!houseCache.has(orientKey)) { const H = buildHouse(id, v), I = buildHouseInstruments(H); H.report = houseReport(H); houseCache.set(orientKey, { H, I }); } // окна для нити меняют проёмы — сводка заново
  const rec = houseCache.get(orientKey);
  rec.H.variant = v; rec.H.variantTitle = spec.variants[v].title || ''; rec.H.gScaleDefault = spec.variants[v].gScale ?? 1;
  return rec;
}
// Начальная точка в доме: стоячая комната верхнего слоя, рядом с её люком; если стоячих нет — середина комнаты.
function startPose(H) {
  let best = -1;
  H.rooms.forEach((r, i) => { if (r.stand && (best < 0 || r.layer < H.rooms[best].layer || (r.layer === H.rooms[best].layer && r.ladders.length > H.rooms[best].ladders.length))) best = i; });
  if (best < 0) return { cell: 0, p: [0, 0, 0], fwd: [1, 0, 0] };
  const r = H.rooms[best], c = H.M.cells[best], f = c.faces[r.floor];
  const fh = r.floorHatch;
  let dir = fh ? sub(f.verts[0], fh.c) : [1, 0, 0];
  dir = normalize(axpy(dir, -dot(dir, f.m), f.m));
  const foot = fh ? axpy(fh.c, Math.min(fh.r + 1.0, 0.45 * norm(sub(f.verts[0], fh.c))), dir) : f.center;
  return { cell: best, p: axpy(foot, EYE, [0, 1, 0]), fwd: normalize(axpy(scale(dir, -1), -dot(scale(dir, -1), [0, 1, 0]), [0, 1, 0])) };
}

// Позы пресетов дома: у начала нити, у столбов (откуда видно дважды), у стрелки, у сферы, на полюсе.
function posePoint(H, ci, X, look) {
  const r = H.rooms[ci], fl = r.floor >= 0 ? H.M.cells[ci].faces[r.floor] : null;
  const S = support(H.M, ci, H.g);
  let p = X;
  if (fl && !S.weightless && dot(fl.m, [0, 1, 0]) < -1e-6) p = axpy(axpy(X, -(dot(fl.m, X) - fl.h) / dot(fl.m, [0, 1, 0]), [0, 1, 0]), EYE, [0, 1, 0]);
  let fwd = look ? sub(look, p) : [1, 0, 0];
  if (!S.weightless) fwd = axpy(fwd, -fwd[1], [0, 1, 0]);
  if (norm(fwd) < 1e-6) fwd = [1, 0, 0];
  return { cell: ci, p, fwd: normalize(fwd) };
}
const clamp1 = (x) => Math.max(-1, Math.min(1, x));
const GEN_OF = { cube: 'куба', tetrahedron: 'тетраэдра', octahedron: 'октаэдра', dodecahedron: 'додекаэдра', icosahedron: 'икосаэдра', 'rhombic-dodecahedron': 'ромбододекаэдра' };
function housePresets(H, I) {
  const f = I.info, out = { start: { title: 'Начало', note: 'Стоячая комната верхнего пояса, рядом с люком в полу.', pose: () => startPose(H) } };
  if (f.line) out.line = { title: 'Длинный коридор', note: `Нить замкнутой прямой: ${f.line.roomsCount} комнат и снова сюда. Иди вдоль неё.`, pose: () => { const s = I.caps.find((c) => c.inst === 'line'); const d = normalize(sub(s.b, s.a)); return posePoint(H, s.cell, axpy(s.a, -0.6, d), axpy(s.a, 3, d)); } };
  if (f.cols) out.edge = { title: 'У ребра', note: f.cols.double ? `Отсюда средний столб виден дважды: свет обходит ребро с двух сторон (${f.cols.double.crossings.join(' и ')} проёма).` : (f.cols.view && f.cols.view.ghost ? 'Отсюда столб был бы виден дважды, будь дом без стен: свет огибает ребро с двух сторон. Сквозь проёмы так не выходит. Включи «лучи к столбам»: пунктир на карте — геометрические пути, ✕ — стена, в которую каждый упирается.' : 'Комната у ребра со столбами. Двойного изображения в этом доме не найти даже геометрически из точек у ребра: недостаток мал.'), pose: () => { const c = I.caps.filter((q) => q.inst === 'cols'), mid = c[Math.floor(c.length / 2)]; if (f.cols.double) { const d = f.cols.double; return { cell: d.cell, p: d.p, fwd: d.look }; } if (f.cols.view) { const v = f.cols.view; return { cell: v.cell, p: v.p, fwd: v.look }; } return posePoint(H, mid.cell, axpy(mid.a, 2.2, normalize(scale(mid.a, -1))), mid.a); } };
  if (f.gyro) out.gyro = { title: 'Обход ребра', note: `Стрелка на подставке. E — взять, обойти ребро через ${f.gyro.k} комнаты и вернуть: повернётся на ${(f.gyro.expected * 180 / Math.PI).toFixed(1).replace('.', ',')}°.`, pose: () => { const g = f.gyro; return posePoint(H, g.cell, axpy(g.stand, 1.1, normalize(scale(g.stand, -1))), g.stand); } };
  if (f.sphere) out.sphere = { title: 'Сфера у вершины', note: `Оболочка радиуса ${f.sphere.r.toFixed(1).replace('.', ',')} м вокруг вершины: её площадь — ${(f.sphere.fraction * 100).toFixed(1).replace('.', ',')} % от 4πr².`, pose: () => { const s = I.spheres.find((q) => q.inst === 'sphere' && q.cell === f.sphere.cell); return posePoint(H, s.cell, scale(s.c, 0.35), s.c); } };
  if (f.meridian) {
    // «Вниз и вверх»: сквозь люк — в невесомый нижний полюс, через него насквозь — и снизу в комнату напротив
    const to = f.meridian.to, a = H.rooms.findIndex((r) => r.stand && r.floorHatch && H.M.cells[H.rooms.indexOf(r)].faces[r.floor].nb === to);
    if (a >= 0) out.downup = { title: 'Вниз и вверх', note: `Сквозь люк — в невесомый «${H.rooms[to].name}», насквозь — и из люка в полу комнаты напротив: там «вниз» стало «вверх».`, auto: [{ wait: 0.6 }, { climb: 'down' }, { fly: 9 }], pose: () => { const r = H.rooms[a], fh = r.floorHatch, fl = H.M.cells[a].faces[r.floor]; let d = sub(fl.center, fh.c); if (norm(d) < 1e-6) d = sub(fl.verts[0], fh.c); d = normalize(axpy(d, -dot(d, fl.m), fl.m)); const foot = axpy(fh.c, fh.r + 0.6, d); return posePoint(H, a, axpy(foot, EYE, [0, 1, 0]), fh.c); } };
  }
  // «Землетрясение»: развёртка дома сомкнулась только что — склейки появляются одна за другой (луч взгляда проходит
  // сначала ни одного проёма, потом один, два… — дом открывается вглубь)
  out.quake = { title: 'Землетрясение', note: 'Развёртка сомкнулась: склейки появляются, и дом открывается проём за проёмом.', quake: true, pose: () => (f.line ? out.line.pose() : startPose(H)) };
  if (f.meridian && f.meridian.lens.length) out.poles = { title: 'Полюс', note: `${f.meridian.lens.length} прямых из середины верхней комнаты — все сходятся в нижней.`, pose: () => ({ cell: f.meridian.from, p: [0, 0, 0], fwd: normalize(H.M.cells[f.meridian.from].faces[0].center) }) };
  return out;
}

export function createInside(ctx) {
  let { H, I } = getHouse('tesseract'), scene = sceneByCell(H, I);
  const L = instrument('inside');
  const canvas = h('canvas', { tabindex: 0 });
  const labels = h('div', { class: 'overlay labels' });
  const map = h('canvas', { class: 'overlay map' });
  const hud = h('div', { class: 'overlay hud' });
  const cross = h('div', { class: 'overlay crosshair' });
  const actions = h('div', { class: 'overlay actions' });
  const lower = h('div', { class: 'lower', hidden: true }, h('canvas'), h('span', { class: 'lower-tag' }, 'ступенью ниже: муравей на поверхности куба'));
  L.stage.append(canvas, labels, cross, map, hud, actions, lower);
  L.note.textContent = 'W A S D — идти, мышь с нажатой кнопкой — смотреть, Shift — быстрее. Нажатие на пол — шаг туда. На телефоне: джойстик слева — идти, палец по сцене — смотреть, касание пола — шаг туда.';

  let W = createWalker(H, I, { cell: H.byKey.E, p: [-1.4, -HALF + EYE, 0], fwd: [1, 0, 0] });
  const isTess = () => H.id === undefined;
  const gridDefault = () => (isTess() ? 'wall' : 'both');
  resetFrame(W);
  const st = { house: 'tesseract', variant: '', friction: FRICTION_DEG, gmag: G0, mask: 0x3fe, grid: 'wall', ls: 1, rs: 1, lines: true, body: true, q: 1, fov: 72, maxCross: 32, preset: '', rays: false, trail: false, sel: null, shadows: true };
  const trail = [];
  const INST_ROOM = { line: 'E', ring: 'W', tri: 'N', gyro: 'S', cols: 'A', sphere: 'K', meridian: 'D' };
  // лучи к столбам Аны: сцены из одного столба
  const makeColScenes = () => I.caps.map((c, i) => ({ c, i })).filter((o) => o.c.inst === 'cols').map(({ c, i }) => {
    const caps = H.M.cells.map(() => []), sph = H.M.cells.map(() => []);
    caps[c.cell].push({ ...c, id: i });
    return { color: c.color, scene: { caps, sph } };
  });
  let colScenes = makeColScenes();
  let rays = [], raysAt = 0;
  // Дом без стен (все грани проходимы) — для «геометрических» путей света, когда сквозь проёмы столб виден один раз
  let ghostOf = null;
  const ghostHouse = () => {
    if (ghostOf && ghostOf.src === H) return ghostOf.G;
    const cells = H.M.cells.map((c, ci) => ({ ...c, faces: c.faces.map((f) => ({ ...f, openings: [disc(toGlobal(H.M, ci, f.center), 1e4)] })) }));
    const G = { ...H, M: { ...H.M, cells } };
    ghostOf = { src: H, G };
    return G;
  };
  // плоскость пучка: у тессеракта — горизонталь; в домах, если стоишь у ребра со столбами, — плоскость,
  // перпендикулярная этому ребру (ребро там не вертикально, и свет огибает его в этой плоскости)
  function rayPlane() {
    if (isTess() || !I.info.cols) return { u: [1, 0, 0], w: [0, 0, 1], cross: 3 };
    const Wd = wedge(H, I.info.cols.peak, 0.5, I.info.cols.cell), part = Wd.parts.find((q) => q.cell === W.cell);
    return part ? { u: part.d1, w: part.perp, cross: Wd.k + 1 } : { u: [1, 0, 0], w: [0, 0, 1], cross: 3 };
  }
  function clustersOf(house, cs, N) {
    const hit = [], pl = rayPlane(), dirOf = (a) => add(scale(pl.u, Math.cos(a)), scale(pl.w, Math.sin(a)));
    for (let k = 0; k < N; k++) {
      const a = (k / N) * 2 * Math.PI, v = dirOf(a);
      const r = traceHouse(house, cs.scene, W.cell, W.p, v, { maxCross: pl.cross });
      hit.push(r && r.kind === 'cap' && r.t < 12 ? r.t : 0);
    }
    const out = [];
    for (let k = 0; k < N; k++) {
      if (!hit[k] || hit[(k + N - 1) % N]) continue;
      let e = k; while (hit[(e + 1) % N] && e - k < N) e++;
      const mid = ((k + e) / 2) % N, a = (mid / N) * 2 * Math.PI;
      out.push({ a, v: dirOf(a), len: hit[Math.round(mid) % N] || hit[k] });
    }
    return out;
  }
  function computeRays() {
    rays = [];
    const N = 1080;
    for (const cs of colScenes) {
      const real = clustersOf(H, cs, N);
      for (const c of real) {
        const segs = geodesic(H.M, W.cell, W.p, c.v, c.len);
        const pts = [toGlobal(H.M, segs[0].cell, segs[0].a), ...segs.map((s) => toGlobal(H.M, s.cell, s.b))];
        rays.push({ color: cs.color, pts, len: c.len, dir: (c.a * 180) / Math.PI });
      }
      // §6.3: если сквозь проёмы изображение одно, показываем и геометрические пути — один из них упирается в стену
      if (!isTess() && real.length < 2) {
        for (const c of clustersOf(ghostHouse(), cs, N)) {
          if (real.some((q) => Math.abs(q.a - c.a) < 0.02)) continue;
          const segs = geodesic(H.M, W.cell, W.p, c.v, c.len);
          let wall = null;
          for (let i = 0; i < segs.length - 1 && !wall; i++) {
            const s = segs[i], f = H.M.cells[s.cell].faces.find((q) => q.nb === segs[i + 1].cell && Math.abs(dot(q.m, s.b) - q.h) < 1e-6);
            if (f && !passOpenings(f.openings, toGlobal(H.M, s.cell, s.b))) wall = toGlobal(H.M, s.cell, s.b);
          }
          const pts = [toGlobal(H.M, segs[0].cell, segs[0].a), ...segs.map((s) => toGlobal(H.M, s.cell, s.b))];
          rays.push({ color: cs.color, pts, len: c.len, dir: (c.a * 180) / Math.PI, ghost: true, wall });
        }
      }
    }
  }
  let R = null, raf = 0, active = false, last = 0, quakeT = -1, lowerOn = false;
  let ant = createAnt(cubeWorld().faces.findIndex((f) => f.key === 'x+'));
  const keys = new Set();
  // на телефоне: джойстик — идти, кнопки — вверх/вниз в невесомости и бегом (держат «клавиши» Space, C, Shift)
  const pad = touchPad(L.stage, keys, [{ label: '▲', keys: ['Space'], onDown: () => W && W.mode === 'walk' && doClimb(true), title: 'вверх: лестница или тяга в невесомости' }, { label: '▼', keys: ['KeyC'], onDown: () => W && W.mode === 'walk' && doClimb(false), title: 'вниз: люк, лестница или тяга' }, { label: 'бегом', keys: ['ShiftLeft'] }]);
  let mouse = null, hover = null;

  // ── пульт ──
  const presetBox = h('div', { class: 'presets' });
  let GEN_PRESETS = { start: { title: 'Начало', note: 'Стоячая комната верхнего пояса, рядом с люком в полу.', pose: () => startPose(H) } };
  const presetsOf = () => (isTess() ? PRESETS : GEN_PRESETS);
  function renderPresets() { clearEl(presetBox); presetBox.append(...Object.entries(presetsOf()).map(([k, p]) => h('button', { onclick: () => applyPreset(k), title: p.note }, p.title))); }
  renderPresets();
  const ledeEl = h('p', { class: 'lede' });
  const titleEl = h('h2', null, 'Кривой дом');
  const tessOnly = [], houseOnly = [];
  const STEPS = [['0.25', '¼ м'], ['0.5', '½ м'], ['1', '1 м'], ['2', '2 м']];
  const lineStepSeg = seg(STEPS, '1', (v) => { st.ls = +v; ctx.onState(); });
  const rayStepSeg = seg(STEPS.slice(1), '1', (v) => { st.rs = +v; ctx.onState(); });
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
  // пресеты тяготения дома: «как строили», соседний пояс или верхняя комната — вверх, на боку, по диагонали, вверх ногами
  const gPresetBox = h('div', { class: 'presets' });
  const anglesUp = (n) => { const l = norm(n); n = scale(n, 1 / l); return { tilt: Math.round(Math.acos(Math.max(-1, Math.min(1, n[1]))) * DEG * 100) / 100, az: Math.round(Math.atan2(-n[2], -n[0]) * DEG * 100) / 100, el: Math.round(Math.atan2(-n[3], Math.hypot(n[0], n[2])) * DEG * 100) / 100 }; };
  function gPresetsOf() {
    if (isTess()) return G_PRESETS;
    const cen = (ci) => normalize(H.M.cells[ci].o);
    const by = (L) => H.rooms.map((r, i) => (r.layer === L ? i : -1)).filter((i) => i >= 0);
    const out = [['вдоль −y (как строили)', { tilt: 0, az: 0, el: 0 }]];
    const top = by(0);
    if (top.length === 1 && by(1).length) { const b = by(1)[0]; out.push([`соседний пояс вверх («${H.rooms[b].name}» — полюс)`, anglesUp(cen(b))]); }
    else { const a = top[0]; out.push([`«${H.rooms[a].name}» — полюсом`, anglesUp(cen(a))]); }
    out.push(['вдоль −w: дом на боку', { tilt: 90, az: 0, el: -90 }], ['по диагонали (−1, −1, −1, −1)', { tilt: 60, az: -135, el: -35.26 }], ['вверх по y', { tilt: 180, az: 0, el: 0 }]);
    return out;
  }
  function renderGPresets() { clearEl(gPresetBox); gPresetBox.append(...gPresetsOf().map(([label, a]) => h('button', { onclick: () => setG(a) }, label))); }
  const gSl = [
    slider({ label: 'наклон от −y', min: 0, max: 180, step: 1, value: 0, show: (v) => fmt(v, 0) + '°', onInput: (v) => setG({ tilt: v }) }),
    slider({ label: 'куда: азимут в плоскости xz', min: -180, max: 180, step: 1, value: 0, show: (v) => fmt(v, 0) + '°', onInput: (v) => setG({ az: v }) }),
    slider({ label: 'куда: подъём к ана (+w)', min: -90, max: 90, step: 1, value: 0, show: (v) => fmt(v, 0) + '°', onInput: (v) => setG({ el: v }) }),
  ];
  const gMagSl = slider({ label: '|g| — сила тяготения', min: 0, max: G0, step: 0.01, value: G0, show: (v) => (v < 1e-9 ? '0 — невесомость везде' : fmt(v, 2) + ' м/с²'), onInput: (v) => { st.gmag = v; applyG(); ctx.onState(); } });
  const frSl = slider({ label: 'угол трения', min: 15, max: 60, step: 1, value: FRICTION_DEG, show: (v) => fmt(v, 0) + '°', onInput: (v) => { st.friction = v; applyG(); ctx.onState(); } });
  const gLine = h('p', { class: 'hint' });
  function applyG() {
    const D = Math.PI / 180;
    const g = gravityFromAngles({ tilt: gst.tilt * D, az: gst.az * D, el: gst.el * D }, st.gmag);
    setGravity(H, g);
    H.frictionDeg = st.friction;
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
    titleEl, ledeEl,
    h('h3', null, 'Пресеты'), presetBox,
    h('h3', null, 'Тяготение'),
    h('p', { class: 'lede' }, 'Вектор тяготения в ℝ⁴ можно повернуть. В каждой комнате действует его часть, лежащая в пространстве комнаты; пол — та грань, в которую она давит, и он становится скатом. Круче угла трения (по умолчанию ' + FRICTION_DEG + '°) — скользишь; если «пол» оказался стеной с проёмом — падаешь в соседнюю комнату.'),
    gPresetBox,
    ...gSl, gMagSl, frSl, gLine,
    h('h3', null, 'Приборы комнат'), ...instChecks,
    h('h3', null, 'Вид'),
    h('div', { class: 'lab' }, 'Координатная сетка: обои на стенах (линии постоянных x, y, z, w) или лучи в пространстве (прямые, где две координаты кратны шагу)'),
    gridSeg,
    h('div', { class: 'ctl' }, h('label', null, h('span', null, 'шаг обоев')), lineStepSeg),
    h('div', { class: 'ctl' }, h('label', null, h('span', null, 'шаг лучей')), rayStepSeg),
    check('своё тело (видно сквозь петли)', true, (v) => { st.body = v; }),
    check('показать лучи к столбам (на карте)', false, (v) => { st.rays = v; raysAt = 0; if (v) computeRays(); }),
    check('след пути на карте', false, (v) => { st.trail = v; trail.length = 0; }),
    keepHouse(check('карта: только окрестность (комнаты в двух гранях от тебя)', false, (v) => { st.near = v; })),
    check('тени от ламп', true, (v) => { st.shadows = v; }),
    check('в невесомости держать горизонт (без крена; поворот — только числом)', false, (v) => { st.hold = v; W.holdHorizon = v; }),
    h('div', { class: 'ctl' }, h('label', null, h('span', null, 'качество')), seg([['1', 'полное'], ['0.75', '¾'], ['0.5', '½']], '1', (v) => { st.q = +v; R && R.setScale(st.q); })),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { resetFrame(W); ctx.toast('Репер обнулён: отсчёт поворота — от этой комнаты'); } }, 'обнулить репер'),
      h('button', { class: 'btn', onclick: () => applyPreset(isTess() ? 'corridor' : 'start') }, 'в начало')),
    h('h3', null, 'Клавиши'),
    h('div', { class: 'keys', html: '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> идти или плыть · мышь — смотреть · <kbd>Shift</kbd> быстрее<br><kbd>Space</kbd> вверх · <kbd>C</kbd> вниз: на ногах — по лестнице или сквозь люк, в невесомости — тяга (или <kbd>PgUp</kbd>/<kbd>PgDn</kbd>)<br>в невесомости: <kbd>Q</kbd>/<kbd>E</kbd> крен<br><kbd>E</kbd> или <kbd>G</kbd> — взять или поставить стрелку в Юге<br>в невесомости толкаться можно только от поручня или стены — дальше по инерции' }),
    keepTess(riddleBox([
      { q: 'Идёшь прямо по нити Востока. Через сколько комнат вернёшься в Восток?', answer: () => I.info.line.roomsCount, explain: 'Прямая обходит «экватор» из четырёх боковых комнат.' },
      { q: 'Куда ведёт люк в полу Востока?', answer: ['Подпол', 'в подпол'], explain: 'Все шесть полов выходят в одну невесомую комнату.' },
      { q: 'Окружность радиуса 1,2 м вокруг ребра: длина в метрах?', answer: () => I.info.ring.length, tol: 0.01, explain: 'Три четверти от 2π·1,2: у ребра 270°.' },
      { q: 'Сколькими путями вокруг ребра — через одну или две комнаты — свет от среднего столба приходит к глазу в точке пресета «У ребра»?', answer: 2, explain: 'По обе стороны ребра. Есть и третье, узкое изображение — свет, прошедший три проёма в обход другого ребра: дом замкнут, и длинных путей в нём много.' },
    ])),
  );

  function keepTess(el) { tessOnly.push(el); return el; }
  function keepHouse(el) { houseOnly.push(el); return el; }
  const LEDE_T = 'Восемь кубических комнат — поверхность тессеракта. Вокруг каждого ребра сходятся три комнаты, а не четыре; вся кривизна — на рёбрах, в комнатах пространство плоское.';
  function renderLede() {
    if (isTess()) { titleEl.textContent = 'Кривой дом'; ledeEl.textContent = LEDE_T; }
    else {
      const P = H.M.P, k = P.peaks[0].cells.length;
      titleEl.textContent = H.title + (H.variantTitle ? ' — ' + H.variantTitle : '');
      ledeEl.textContent = `${H.rooms.length} комнат — поверхность ${H.title.replace('ячейник', 'ячейника')}. У каждого ребра сходятся ${k} комнаты; дом сложен из геометрии сам: Архитектор нашёл пол каждой комнаты, пороги, люки и лестницы` + (H.report.connected ? ' так, чтобы из любой комнаты можно было попасть в любую.' : `, но связать все комнаты не смог: дом распадается на ${H.report.components} частей (главная — ${H.rooms.length - H.report.outside} комнат). В полётном варианте связно всё.`);
    }
    for (const el of tessOnly) el.hidden = !isTess();
    for (const el of houseOnly) el.hidden = isTess();
  }
  // выбор дома в шапке
  const houseSel = document.getElementById('houseSel');
  function syncHouseSel() { if (houseSel) houseSel.value = st.house + (st.variant && HOUSES[st.house] && Object.keys(HOUSES[st.house].variants).length > 1 ? ':' + st.variant : ''); }
  if (houseSel) houseSel.addEventListener('change', () => {
    const [id, vk] = houseSel.value.split(':');
    if (!active) { ctx.go('inside', { h: id, hv: vk || '' }); return; }
    loadHouse(id, vk || '');
  });
  function loadHouse(id, vk, silent) {
    const rec = getHouse(id, vk);
    H = rec.H; I = rec.I; scene = sceneByCell(H, I);
    st.house = H.id || 'tesseract'; st.variant = H.variant || '';
    st.gmag = G0 * (H.gScaleDefault ?? 1); gMagSl.set(st.gmag);
    if (R) R.setHouse(H, I);
    colScenes = makeColScenes(); rays = []; trail.length = 0;
    mapProj = null;
    applyG();
    if (isTess()) W = createWalker(H, I, { cell: H.byKey.E, p: [-1.4, -HALF + EYE, 0], fwd: [1, 0, 0] });
    else W = createWalker(H, I, startPose(H));
    W.holdHorizon = !!st.hold; resetFrame(W); st.preset = ''; st.sel = null;
    if (!isTess()) GEN_PRESETS = housePresets(H, I);
    // двойник ступенью ниже — свой многогранник у каждого дома
    { const wn = LOWER_OF[st.house] || 'cube', AW = antWorld(wn); ant = createAnt(wn === 'cube' ? AW.faces.findIndex((f) => f.key === 'x+') : 0, wn); lower.querySelector('.lower-tag').textContent = 'ступенью ниже: муравей на поверхности ' + GEN_OF[wn]; }
    st.grid = gridDefault(); gridSeg.set(st.grid); // Р5: в тессеракте обои, в других домах — обои и лучи
    renderPresets(); renderGPresets(); renderLede(); syncHouseSel(); passKey = ''; tableKey = '';
    if (!silent) { ctx.toast(isTess() ? 'Дом: тессеракт' : 'Дом: ' + H.title + (H.variantTitle ? ' — ' + H.variantTitle : '') + '. ' + reportLine(houseReport(H, { g: H.g, frictionDeg: H.frictionDeg }))); ctx.onState(); }
  }
  function reportLine(r) {
    return `${r.rooms} комнат: стоят ${r.stand}, скользких ${r.slippery}, невесомых ${r.weightless}; порогов ${r.doors}, люков ${r.hatches}, лестниц ${r.ladders}` + (r.connected ? ', дом связен' : `, частей ${r.components} (вне главной — ${r.outside})`);
  }
  renderLede(); renderGPresets();
  // ── ввод ──
  const isTyping = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
  window.addEventListener('keydown', (e) => {
    if (!active || isTyping(e)) return;
    const k = e.code;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'Space', 'KeyC', 'ShiftLeft', 'ShiftRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) { keys.add(k); e.preventDefault(); }
    if (k === 'PageUp' || k === 'PageDown') e.preventDefault();
    // вверх и вниз — одни клавиши на всё: в невесомости тяга, на ногах — лестница вверх, люк или лестница вниз
    // (R и F оставлены «Сечению», где они — ана и ката)
    if (!e.repeat && W && W.mode === 'walk' && (k === 'Space' || k === 'PageUp')) doClimb(true);
    if (!e.repeat && W && W.mode === 'walk' && (k === 'KeyC' || k === 'PageDown')) doClimb(false);
    if (k === 'KeyG') doArrow();
    if (k === 'KeyE' && W.mode === 'walk') doAction();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  let drag = null;
  const setMouse = (e) => { const r = canvas.getBoundingClientRect(); mouse = { u: ((e.clientX - r.left) / r.width) * 2 - 1, v: 1 - ((e.clientY - r.top) / r.height) * 2 }; };
  canvas.addEventListener('pointerdown', (e) => {
    if (drag) return;                       // второй палец — не новое касание
    if (e.pointerType !== 'touch') canvas.focus({ preventScroll: true });
    setMouse(e);                            // у касания не бывает «наведения»: точка — из самого нажатия
    drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId }; canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('pointermove', (e) => {
    if (drag && e.pointerId !== drag.id) return;
    setMouse(e);
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    drag.x = e.clientX; drag.y = e.clientY;
    look.yaw += dx * 0.0045; look.pitch -= dy * 0.0045;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (drag && e.pointerId !== drag.id) return;
    if (drag && drag.moved < (e.pointerType === 'touch' ? 10 : 4)) clickFloor();
    drag = null;
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* уже отпущен */ }
  });
  canvas.addEventListener('pointerleave', () => { mouse = null; });
  const look = { yaw: 0, pitch: 0 };

  const nbName = (fi) => H.rooms[H.M.cells[W.cell].faces[fi].nb].name;
  function doClimb(up) {
    const L = up ? ladderNear(W) : (() => { const a = hatchNear(W), d = ladderDownNear(W); if (a && d) return Math.hypot(W.p[0] - d.stand[0], W.p[2] - d.stand[2]) < Math.hypot(W.p[0] - a.c[0], W.p[2] - a.c[2]) - a.r ? d : a; return a || d; })();
    const target = L ? nbName(L.face) : '';
    if (climb(W, up)) ctx.toast(up ? 'Вверх по лестнице — в ' + target : (L && L.to !== undefined ? 'Вниз по лестнице — в ' : 'Вниз сквозь люк — в ') + target);
    else if (W.mode === 'walk') ctx.toast(up ? 'Лестницы рядом нет' : 'Люк в полу — подойди ближе');
  }
  function doArrow() {
    const r = toggleArrow(W);
    if (r === 'take') { resetFrame(W); ctx.toast('Стрелка в руках; репер обнулён в комнате «' + H.rooms[W.cell].name + '»'); }
    else if (r === 'put') ctx.toast('Стрелка на подставке: повёрнута на ' + fmt(Math.abs(W.arrowAngle || 0) * DEG, 1) + '°');
    else ctx.toast(isTess() ? 'Стрелка — на подставке в Юге' : I.info.gyro ? 'Стрелка — на подставке в комнате «' + H.rooms[I.info.gyro.cell].name + '»' : 'Стрелки в этом доме нет');
  }
  function doAction() {
    const g = I.info.gyro;
    if (g && W.cell === g.cell && Math.hypot(W.p[0] - g.pos[0], W.p[2] - g.pos[2]) < 1.6) doArrow();
    else if (ladderNear(W)) ctx.toast('У лестницы: Пробел — вверх в ' + nbName(ladderNear(W).face));
    else if (hatchNear(W)) ctx.toast('У люка: C — вниз в ' + nbName(hatchNear(W).face));
    else ctx.toast(isTess() ? 'Здесь нечего взять: E действует у стрелки в Юге' : I.info.gyro ? 'Здесь нечего взять: стрелка — в комнате «' + H.rooms[I.info.gyro.cell].name + '» (пресет «Обход ребра»)' : 'Здесь нечего взять');
  }
  function clickFloor() {
    if (!mouse) return;
    const cam = camNow();
    const v = cameraRay(cam, mouse.u, mouse.v);
    const hitAny = traceHouse(H, scene, cam.cell, cam.pos, v, { mask: (k) => (st.mask >> (INST_IDS[k] || 0)) & 1 || !INST_IDS[k] });
    // нажатие на прибор — его расчёт в паспорте
    const instOf = hitAny && (hitAny.kind === 'cap' ? I.caps[hitAny.id].inst : hitAny.kind === 'sphere' ? I.spheres[hitAny.id].inst : null);
    if (instOf && isTess() && INST_ROOM[instOf]) { st.sel = INST_ROOM[instOf]; passKey = ''; updatePassport(); return; }
    if (instOf && !isTess() && I.info.at[instOf] !== undefined) { st.sel = instOf; passKey = ''; updatePassport(); return; }
    st.sel = null;
    if (W.mode !== 'walk') return;
    const hit = traceHouse(H, scene, cam.cell, cam.pos, v, { mask: () => true });
    if (!hit || hit.kind !== 'wall') return;
    if (hit.cell !== W.cell || hit.face !== W.sup) return; // только свой пол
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
    if (!isTess()) {
      st.preset = k;
      const pr = GEN_PRESETS[k] || GEN_PRESETS.start;
      W = createWalker(H, I, pr.pose()); W.holdHorizon = !!st.hold; trail.length = 0; st.sel = null; resetFrame(W); quakeT = -1;
      if (pr.auto) W.auto = pr.auto.map((c) => ({ ...c }));
      if (pr.quake) quakeT = 0;
      ctx.toast(GEN_PRESETS[k] ? GEN_PRESETS[k].note : ''); ctx.onState();
      return;
    }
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
  // карта другого дома: диаграмма Шлегеля, внешняя ячейка — нижняя (или с наименьшим центром по y)
  let mapProj = null;
  function genericMap() {
    if (mapProj) return mapProj;
    const P = H.M.P, k = H.M.k;
    let out = 0; P.cells.forEach((c, i) => { if (c.center[1] < P.cells[out].center[1] - 1e-9) out = i; });
    const Rm = alignToW(P.cells[out].normal), D = schlegelDistance(P, P.cells[out]);
    const raw = H.M.V.map((X) => persp4(matVec(Rm, X.map((x) => x / k)), D));
    let mx = 0; for (const q of raw) if (q) mx = Math.max(mx, Math.hypot(q[0], q[1], q[2]));
    mapProj = { Rm, D, k, mx, out };
    return mapProj;
  }
  function drawMap() {
    if (!isTess()) { drawMapGeneric(); return; }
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
        g.strokeStyle = r.color; g.setLineDash(r.ghost ? [4, 4] : []); g.beginPath();
        r.pts.forEach((P4, i) => { const s = pr(P4); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); });
        g.stroke();
        if (r.wall) { const s = pr(r.wall), d = 4; g.setLineDash([]); g.beginPath(); g.moveTo(s[0] - d, s[1] - d); g.lineTo(s[0] + d, s[1] + d); g.moveTo(s[0] + d, s[1] - d); g.lineTo(s[0] - d, s[1] + d); g.stroke(); }
      }
      g.setLineDash([]);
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

  function drawMapGeneric() {
    const { w, h: hh } = fitCanvas(map);
    const g = map.getContext('2d');
    g.clearRect(0, 0, w, hh);
    const mp = genericMap(), P = H.M.P;
    // окрестность: комнаты не дальше двух граней от текущей (полезно у 600-ячейника, где полная карта — клубок)
    let near = null;
    if (st.near) {
      near = new Set([W.cell]); let front = [W.cell];
      for (let s = 0; s < 2; s++) { const nx = []; for (const c of front) for (const f of H.M.cells[c].faces) if (!near.has(f.nb)) { near.add(f.nb); nx.push(f.nb); } front = nx; }
    }
    const raw = (X) => persp4(matVec(mp.Rm, X.map((x) => x / mp.k)), mp.D);
    let cx3 = [0, 0, 0], ext = mp.mx;
    if (near) {
      const vs = new Set(); for (const c of near) for (const v of P.cells[c].verts) vs.add(v);
      const pts = [...vs].map((v) => raw(H.M.V[v])).filter(Boolean);
      cx3 = [0, 1, 2].map((i) => pts.reduce((s, q) => s + q[i], 0) / pts.length);
      ext = Math.max(...pts.map((q) => Math.hypot(q[0] - cx3[0], q[1] - cx3[1], q[2] - cx3[2]))) || 1;
    }
    const cam = { yaw: 0.55, pitch: 0.42, dist: 14, scale: Math.min(w, hh) / (2.3 * ext), cx: w / 2, cy: hh / 2 + 4 };
    const pr = (X) => { const p = raw(X); return p ? view3([p[0] - cx3[0], p[1] - cx3[1], p[2] - cx3[2]], cam) : [0, 0, 0]; };
    const V = H.M.V.map(pr);
    const inNear = near ? (() => { const vs = new Set(); for (const c of near) for (const v of P.cells[c].verts) vs.add(v); return vs; })() : null;
    g.lineCap = 'round'; g.strokeStyle = cssVar('--line'); g.lineWidth = P.edges.length > 700 && !near ? 0.6 : 1;
    g.beginPath();
    for (const [a, b] of P.edges) { if (inNear && !(inNear.has(a) && inNear.has(b))) continue; g.moveTo(V[a][0], V[a][1]); g.lineTo(V[b][0], V[b][1]); }
    g.stroke();
    const cv = new Set(P.cells[W.cell].verts);
    g.strokeStyle = H.rooms[W.cell].color; g.lineWidth = 2.4;
    for (const [a, b] of P.edges) if (cv.has(a) && cv.has(b)) { g.beginPath(); g.moveTo(V[a][0], V[a][1]); g.lineTo(V[b][0], V[b][1]); g.stroke(); }
    if (st.rays) {
      g.lineWidth = 1.6;
      for (const r of rays) {
        g.strokeStyle = r.color; g.setLineDash(r.ghost ? [4, 4] : []); g.beginPath();
        r.pts.forEach((P4, i) => { const s = pr(P4); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); });
        g.stroke();
        if (r.wall) { const s = pr(r.wall), d = 4; g.setLineDash([]); g.beginPath(); g.moveTo(s[0] - d, s[1] - d); g.lineTo(s[0] + d, s[1] + d); g.moveTo(s[0] + d, s[1] - d); g.lineTo(s[0] - d, s[1] + d); g.stroke(); }
      }
      g.setLineDash([]);
    }
    if (st.trail && trail.length > 1) {
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.2; g.beginPath();
      trail.forEach((P4, i) => { const s = pr(P4); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); });
      g.stroke();
    }
    const q = pr(globalPos(W));
    g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1;
    g.beginPath(); g.arc(q[0], q[1], 3.5, 0, 2 * Math.PI); g.fill(); g.stroke();
    const tip = pr(toGlobal(H.M, W.cell, axpy(W.p, 0.9, W.fwd)));
    g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(tip[0], tip[1]); g.stroke();
    g.fillStyle = cssVar('--dim'); g.font = 10 * (window.devicePixelRatio || 1) + 'px sans-serif';
    // строка пояса и долготы
    const rm = H.rooms[W.cell], belt = rm.name.replace(/ · \d+$/, '');
    g.fillText((near ? 'окрестность' : 'снаружи — ' + H.rooms[mp.out].name) + ' · здесь: ' + belt + (belt !== rm.name ? ', № ' + rm.lon : ''), 6, hh - 6);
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
  // Карточки приборов в домах Архитектора — числа из самого дома, формулы из таблицы шести домов.
  function houseCard2(inst) {
    const f = I.info, D = (x, n = 2) => fmt(x * DEG, n).replace(',', '{,}'), N = (x, n = 3) => fmt(x, n).replace(',', '{,}');
    const card = (title, text, ...fs) => h('div', { class: 'explain' }, h('h3', null, title), h('p', null, text), fs.length ? fx(...fs) : null);
    const a = HOUSES[H.id].edge;
    switch (inst) {
      case 'line': { const L = f.line; if (!L) return null;
        return L.kind === 'helix'
          ? card('Замкнутая прямая', `Нить идёт прямо сквозь ${L.roomsCount} комнат и возвращается в себя с тем же направлением. Это ось тетраспирали Бурдейка–Коксетера: тетраэдры, сложенные грань к грани, в плоском пространстве не замыкаются никогда, а здесь — через ${L.roomsCount}.` + (L.cut ? ` Архитектор прорезал для нити ${L.cut} окон.` : ''), `L = ${L.roomsCount}\\cdot\\tfrac{a}{\\sqrt{10}} = ${N(L.length)}\\ \\text{м}\\quad(a = ${N(a, 1)}\\ \\text{м})`)
          : card('Замкнутая прямая', `Нить идёт из середины комнаты через середину грани — прямо, сквозь ${L.roomsCount} комнат — и возвращается в себя.` + (L.cut ? ` Архитектор прорезал для нити ${L.cut} окон.` : ''), `L = ${L.roomsCount}\\cdot 2\\rho = ${N(L.length)}\\ \\text{м} = ${N(L.length / a)}\\,a`); }
      case 'ring': { const R = f.ring; if (!R) return null;
        return card('Окружность у ребра', `Кольцо радиуса ${fmt(R.r, 1)} м вокруг ребра проходит через ${R.k} комнаты; в каждой — дуга ${fmt(R.alpha * DEG, 2)}°. Лента рядом — длиной 2πr.`, `L = ${R.k}\\cdot ${D(R.alpha)}^\\circ\\cdot\\tfrac{\\pi}{180^\\circ}\\, r = ${N(R.length)}\\ \\text{м}`, `L / 2\\pi r = ${N(R.length / R.flat, 4)}`); }
      case 'tri': { const T = f.tri; if (!T) return null;
        return card('Треугольник у ребра', `Три прямые нити охватывают ребро, у которого сходятся ${T.k} комнаты. Углы при вершинах — в подписях.`, `\\alpha+\\beta+\\gamma = ${T.angles.map((x) => D(x, 1) + '^\\circ').join(' + ')} = ${D(T.sum)}^\\circ`, `= 180^\\circ + \\delta,\\quad \\delta = 360^\\circ - ${T.k}\\cdot\\alpha`); }
      case 'gyro': { const G = f.gyro; if (!G) return null;
        return card('Стрелка-гироскоп', `Возьми стрелку (E) и обойди ребро через ${G.k} комнаты` + (G.doors ? ' — по порогам' : ' (порогов по кругу нет: обход через люки и лестницы)') + '. Её никто не поворачивает, а вернётся она повёрнутой на недостаток у ребра.', `\\Delta\\varphi = 2\\pi - ${G.k}\\alpha = ${D(G.expected)}^\\circ`); }
      case 'cols': { const C = f.cols; if (!C) return null;
        return card('Ряд столбов', C.double ? `Из точки в комнате «${H.rooms[C.double.cell].name}»` + (C.double.height !== null ? ` (на высоте ${fmt(C.double.height, 1)} м над полом)` : '') + ` средний столб виден дважды: свет приходит через ${C.double.crossings.join(' и ')} проёма — по обе стороны ребра. Пресет «У ребра» ставит туда.` : `Двойного изображения через проёмы здесь не найдено (проверено рёбер: ${C.tried}). Свет огибает ребро с двух сторон, только если угол между глазом и столбом вокруг ребра больше ${fmt(C.spread * DEG, 1)}°, а такие пути проходят у самого ребра — проёмы туда не доходят.`, `${C.k}\\alpha = ${D(2 * Math.PI - C.deficit, 1)}^\\circ < 360^\\circ`); }
      case 'sphere': { const S = f.sphere; if (!S) return null;
        return card('Сфера у вершины', `Оболочка радиуса ${fmt(S.r, 2)} м вокруг вершины проходит через ${S.cells.length} комнат — столько сходится у вершины.`, `S = r^2 \\sum \\Omega_i = ${N(S.area, 2)}\\ \\text{м}^2`, `S / 4\\pi r^2 = ${N(S.fraction, 4)}`); }
      case 'meridian': { const Mm = f.meridian; if (!Mm || !Mm.lens.length) return null;
        return card('Полюс и меридианы', `Из середины «${H.rooms[Mm.from].name}» через середину каждой грани идёт прямая. Все ${Mm.lens.length} сходятся в середине «${H.rooms[Mm.to].name}»: дом устроен как трёхмерная сфера с двумя полюсами.`, `L = ${N(Mm.lens[0].len)}\\ \\text{м}`); }
      default: return null;
    }
  }
  let passKey = '';
  let tableKey = '';
  const gTableBox = h('div');
  function gravityTableEl() {
    if (!isTess() && H.rooms.length > 8) return gravityBeltsEl();
    const rows = gravityTable(H);
    const tbl = h('table', { class: 'doors-table' });
    tbl.append(h('tr', null, h('td', null, h('b', null, 'комната')), h('td', null, h('b', null, '|g| в ней')), h('td', null, h('b', null, 'пол')), h('td', null, h('b', null, 'уклон'))));
    for (const r of rows) tbl.append(h('tr', null,
      h('td', null, h('span', { class: 'swatch', style: { background: r.color } }), r.name),
      h('td', null, r.weightless ? 'невесомость' : fmt(r.mag, 2)),
      h('td', null, r.weightless ? '—' : r.floor),
      h('td', { class: r.sliding ? 'new' : '' }, r.weightless ? '—' : fmt(r.slope * DEG < 0.05 ? 0 : r.slope * DEG, 1) + '°' + (r.sliding ? ', скользко' : ''))));
    const nW = rows.filter((r) => r.weightless).length;
    return h('div', null, h('h3', null, 'Тяготение по комнатам'), tbl, h('p', { class: 'explain' }, nW ? `Невесомых комнат: ${nW}. Тяготение в них перпендикулярно всему их пространству.` : 'Невесомых комнат нет: тяготение не перпендикулярно ни одной комнате целиком.'));
  }
  // для больших домов — по поясам (слоям)
  function gravityBeltsEl() {
    const rows = gravityTable(H), belts = new Map();
    rows.forEach((r, i) => {
      const L = H.rooms[i].layer, b = belts.get(L) || { name: H.rooms[i].name.replace(/ · \d+$/, ''), n: 0, mag: [Infinity, -Infinity], slope: [Infinity, -Infinity], w: 0, sl: 0, color: H.rooms[i].color };
      b.n++; if (r.weightless) b.w++; else { b.mag = [Math.min(b.mag[0], r.mag), Math.max(b.mag[1], r.mag)]; b.slope = [Math.min(b.slope[0], r.slope), Math.max(b.slope[1], r.slope)]; if (r.sliding) b.sl++; }
      belts.set(L, b);
    });
    const r0 = (x) => (Math.abs(x) < 0.05 ? 0 : x);
    const rng = (a, f = 1) => (a[0] === Infinity ? '—' : Math.abs(a[1] - a[0]) * f < 0.05 ? fmt(r0(a[0] * f), 1) : fmt(r0(a[0] * f), 1) + '…' + fmt(r0(a[1] * f), 1));
    const tbl = h('table', { class: 'doors-table' });
    tbl.append(h('tr', null, ...['пояс', 'комнат', '|g|', 'уклон', 'скользких'].map((x) => h('td', null, h('b', null, x)))));
    for (const [, b] of [...belts].sort((a, c) => a[0] - c[0])) tbl.append(h('tr', null, h('td', null, h('span', { class: 'swatch', style: { background: b.color } }), b.name), h('td', null, String(b.n)), h('td', null, b.w === b.n ? 'невесомость' : rng(b.mag)), h('td', null, b.w === b.n ? '—' : rng(b.slope, DEG) + '°'), h('td', { class: b.sl ? 'new' : '' }, String(b.sl))));
    return h('div', null, h('h3', null, 'Тяготение по поясам'), tbl);
  }
  let repKey = '', repEl = h('div');
  // при распаде — сколько комнат недостижимо отсюда и из скольких сюда не вернуться (пересчёт при смене комнаты)
  const reachEl = h('p', { class: 'explain' });
  let reachKey = '';
  function updateReach() {
    const k = H.g.join() + '|' + H.frictionDeg + '|' + W.cell;
    if (k === reachKey || isTess()) return;
    reachKey = k;
    const adj = transitions(H, { g: H.g, frictionDeg: H.frictionDeg }), n = adj.length;
    const radj = Array.from({ length: n }, () => []); adj.forEach((s, a) => s.forEach((b) => radj[b].push(a)));
    const bfs = (nb) => { const seen = new Set([W.cell]), q = [W.cell]; for (let i = 0; i < q.length; i++) for (const b of nb(q[i])) if (!seen.has(b)) { seen.add(b); q.push(b); } return seen.size; };
    const fwd = bfs((a) => adj[a]), back = bfs((a) => radj[a]);
    reachEl.textContent = `Отсюда («${H.rooms[W.cell].name}») недостижимо ${n - fwd} комнат; из ${n - back} комнат сюда не вернуться.`;
  }
  function houseCard() {
    updateReach();
    const k = H.g.join() + '|' + H.frictionDeg;
    if (k !== repKey) {
      repKey = k;
      const r = houseReport(H, { g: H.g, frictionDeg: H.frictionDeg }), base = H.report;
      clearEl(repEl);
      repEl.append(h('div', { class: 'explain' }, h('h3', null, 'Дом и Архитектор'),
        facts([
          ['комнат', String(r.rooms)], ['стоят / скользких / невесомых', r.stand + ' / ' + r.slippery + ' / ' + r.weightless],
          ['порогов, люков, окон', base.doors + ', ' + base.hatches + ', ' + base.windows], ['лестниц (из них в ямах)', base.ladders + ' (' + base.pits + ')'],
          ['связность сейчас', r.connected ? 'из любой комнаты — в любую' : `частей ${r.components}; вне главной ${r.outside} комнат`],
          ['комнат «только сверху»', String(r.onlyFromAbove), 'ortho'],
          ['путь между комнатами', `в среднем ${fmt(r.meanPath, 1)}, наибольший ${r.maxPath} переходов`],
        ]),
        r.connected ? null : reachEl,
        h('p', null, r.connected ? 'Пол, пороги, люки и лестницы найдены из геометрии и тяготения «как строили» (угол трения ' + FRICTION_DEG + '°). Граф переходов пересчитывается при каждом повороте тяготения и угле трения.' : !base.connected && r.components <= base.components ? `Архитектор не смог связать этот дом: половина комнат — скользкие горки, и из ${base.components - 1} частей нет пути обратно в главную (лестниц и ям не хватает). Это честный итог перебора, а не недоделка; в полётном варианте дом связен целиком.` : 'При этом тяготении или угле трения часть лестниц стоит на скользком полу или полы стали стенами: дом распался. Верни тяготение «как строили» или увеличь угол трения.')));
    }
    return repEl;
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
      S.weightless ? null : ['опора', supName() + ', уклон ' + fmt(S.slope * DEG < 0.05 ? 0 : S.slope * DEG, 1) + '°'],
      ['движение', W.mode === 'walk' ? (W.state === 'скользит' ? 'скользишь, ' + fmt(norm(W.slide), 1) + ' м/с' : W.state === 'упёрся' ? 'скатился и упёрся в стену' : 'ходьба') : W.mode === 'float' ? (S.weightless ? (W.grip ? 'полёт, рядом ' + W.grip : 'полёт по инерции, ' + fmt(norm(W.vel), 1) + ' м/с') : 'падение, ' + fmt(norm(W.vel), 1) + ' м/с') : 'лестница'],
      ['точка в ℝ⁴', '(' + X.map((x) => fmt(x, 2)).join('; ') + ')'],
      ['пройдено', fmt(W.distance, 1) + ' м, проёмов ' + W.crossings],
      ['поворот репера', hol === null ? 'вне комнаты отсчёта (' + H.rooms[W.refCell].name + ')' : fmt(hol * DEG, 1) + '°', 'ortho'],
      W.arrow ? ['стрелка', arr === null ? 'в руках' : fmt(Math.abs(arr) * DEG, 1) + '° к подставке', 'ortho'] : (I.info.gyro && W.cell === I.info.gyro.cell ? ['стрелка на подставке', fmt(((x) => (x < 1e-3 ? 0 : x))(Math.acos(Math.max(-1, Math.min(1, dot(W.standDir, I.info.gyro.dir)))) * DEG), 1) + '° от исходного', 'ortho'] : null),
      hv ? ['под курсором', hv] : null,
      st.rays ? ['лучей к столбам', rays.filter((r) => !r.ghost).length + ' (столбов ' + colScenes.length + ')' + (rays.some((r) => r.ghost) ? '; пунктир — геометрический путь, упёршийся в стену ✕' : '')] : null,
    ];
    clearEl(passport);
    passport.append(facts(rows));
    if (S.weightless) passport.append(h('p', { class: 'explain' }, 'Тяготение здесь перпендикулярно всему пространству комнаты: оно прижимает её «пол» в четвёртом измерении, а внутри ничего не весит.'));
    else if (slideAccel(S, H.frictionDeg) > 0) passport.append(h('p', { class: 'explain' }, 'Пол круче угла трения (' + fmt(H.frictionDeg, 0) + '°): скатываешься, пока не упрёшься в стену' + (room.pit ? ' — там лестница: Пробел — вверх.' : '.')));
    if (!isTess()) passport.append(houseCard());
    const PRESET_INST = { line: 'line', edge: 'cols', gyro: 'gyro', sphere: 'sphere', poles: 'meridian' };
    const atHere = (k) => I.info.at && I.info.at[k] === W.cell;
    const here = isTess() ? room.key : (PRESET_INST[st.preset] && atHere(PRESET_INST[st.preset]) ? PRESET_INST[st.preset] : Object.keys(I.info.at || {}).find(atHere));
    const card = isTess() ? instrumentCard(st.sel || room.key) : houseCard2(st.sel || here);
    if (card) passport.append(st.sel && st.sel !== here ? h('p', { class: 'stage-note' }, 'Прибор, на который ты нажал (нажми на стену — вернуться к прибору этой комнаты):') : null, card);
    if (st.preset && presetsOf()[st.preset]) passport.append(h('p', { class: 'stage-note' }, presetsOf()[st.preset].note));
    const tk = H.g.join() + '|' + H.frictionDeg + '|' + (H.id || 't');
    if (tk !== tableKey) { tableKey = tk; clearEl(gTableBox); gTableBox.append(gravityTableEl()); }
    passport.append(gTableBox);
  }
  function hoverInfo() {
    if (!mouse) { hover = null; return; }
    const cam = camNow();
    const hit = traceHouse(H, scene, cam.cell, cam.pos, cameraRay(cam, mouse.u, mouse.v), { mask: (k) => (st.mask >> (INST_IDS[k] || 0)) & 1 || !INST_IDS[k], avatar: st.body ? avatarOf(W) : null });
    if (!hit) { hover = null; return; }
    const room = H.rooms[hit.cell].name;
    const fw = hit.kind === 'wall' ? H.M.cells[hit.cell].faces[hit.face] : null;
    const what = hit.kind === 'wall' ? (isTess() ? (Math.abs(fw.m[1]) > 0.5 ? (fw.m[1] < 0 ? 'пол' : 'потолок') : 'стена') : (hit.face === H.rooms[hit.cell].floor ? 'пол' : 'стена'))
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
    let Ln = ladderNear(W), Hn = hatchNear(W), Dn = ladderDownNear(W);
    if (Hn && Dn) { if (Math.hypot(W.p[0] - Dn.stand[0], W.p[2] - Dn.stand[2]) < Math.hypot(W.p[0] - Hn.c[0], W.p[2] - Hn.c[2]) - Hn.r) Hn = null; else Dn = null; }
    if (Hn) actions.append(h('button', { onclick: () => doClimb(false) }, '↓ в ' + nbName(Hn.face) + ' (C)'));
    if (Dn) actions.append(h('button', { onclick: () => doClimb(false) }, '↓ по лестнице в ' + nbName(Dn.face) + ' (C)'));
    if (Ln) actions.append(h('button', { onclick: () => doClimb(true) }, '↑ в ' + nbName(Ln.face) + ' (Space)'));
    const g = I.info.gyro;
    if (g && W.cell === g.cell && Math.hypot(W.p[0] - g.pos[0], W.p[2] - g.pos[2]) < 1.6) actions.append(h('button', { onclick: doArrow }, W.arrow ? 'поставить стрелку (G)' : 'взять стрелку (G)'));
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
      fx: clamp1((k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0) + pad.y),
      sx: clamp1((k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0) + pad.x),
      ux: (k('Space') ? 1 : 0) - (k('KeyC') ? 1 : 0),
      yaw: look.yaw + ((k('ArrowRight') ? 1 : 0) - (k('ArrowLeft') ? 1 : 0)) * 1.6 * dt,
      pitch: look.pitch, roll: ((k('KeyE') ? 1 : 0) - (k('KeyQ') ? 1 : 0)) * 1.2 * dt,
      run: k('ShiftLeft') || k('ShiftRight'),
    };
    look.yaw = 0; look.pitch = 0;
    if (input.fx || input.sx) W.auto = null;
    stepWalker(W, input, dt);
    ctx.shared.visitor = { X: globalPos(W), cell: W.cell, house: H.id || 'tesseract', variant: H.variant, P: H.toPoly ? H.toPoly(globalPos(W)) : null };
    if (st.trail) { const X4 = ctx.shared.visitor.X, lt = trail[trail.length - 1]; if (!lt || Math.hypot(...X4.map((x, i) => x - lt[i])) > 0.15) { trail.push(X4); if (trail.length > 1500) trail.shift(); } }
    if (quakeT >= 0) { quakeT += dt; st.maxCross = Math.min(32, Math.floor(quakeT * 4)); if (quakeT > 8) quakeT = -1; } else st.maxCross = 32;
    const cam = camNow();
    R.uniforms.uMask.value = st.mask; R.uniforms.uLines.value = st.grid === 'wall' || st.grid === 'both' ? 1 : 0; R.uniforms.uRays.value = st.grid === 'rays' || st.grid === 'both' ? 1 : 0; R.uniforms.uMaxCross.value = st.maxCross; R.uniforms.uLineStep.value = st.ls; R.uniforms.uRayStep.value = st.rs;
    R.uniforms.uDraft.value = document.body.classList.contains('theme-draft') ? 1 : 0;
    R.uniforms.uFog.value.set(cssVar('--fog') || '#05060d');
    const av = st.body ? avatarOf(W) : null;
    let arrow = null;
    if (W.arrow) { const a = avatarOf(W); arrow = { pos: add(add(a.feet, scale(a.up, 1.15)), scale(a.fwd, 0.45)), dir: normalize(W.arrow.v) }; }
    const gy = I.info.gyro, stand = W.arrow || !gy ? null : { cell: gy.cell, pos: gy.pos, dir: W.standDir };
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
    stepAnt(ant, clamp1((k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0) + pad.y), clamp1((k('KeyA') ? 1 : 0) - (k('KeyD') ? 1 : 0) - pad.x),
      ((k('KeyQ') || k('ArrowLeft') ? 1 : 0) - (k('KeyE') || k('ArrowRight') ? 1 : 0)) * 1.8 * dt + -look.yaw, dt);
    look.yaw = 0; look.pitch = 0;
    const info = drawAntWorld(lower.querySelector('canvas'), ant, 9, 140);
    hud.replaceChildren('муравей на грани «' + info.faceName + '»');
    if (performance.now() - tPass > 300) {
      tPass = performance.now();
      clearEl(passport);
      const a = Math.atan2(ant.T[0][1], ant.T[0][0]);
      const AW = antWorld(ant.world), D0 = (x) => fmt(x * DEG, 0);
      const gen = GEN_OF[ant.world];
      const poly = ant.world === 'rhombic-dodecahedron' ? 'ромба' : { 3: 'треугольника', 4: 'квадрата', 5: 'пятиугольника' }[antWorld(ant.world).M.cells[0].faces.length];
      passport.append(facts([
        ['грань', info.faceName], ['поворот репера', ant.face === ant.ref ? fmt(Math.abs(a) * DEG, 1) + '°' : 'вне грани отсчёта', 'ortho'],
      ]), h('div', { class: 'explain' },
        h('p', null, `Плоский житель поверхности ${gen}. Картинка — его мир: каждая точка — конец прямой, выпущенной из муравья. У вершины сходятся ${AW.atVertex} ${poly} (${D0(AW.atVertex * AW.faceAngle)}°), поэтому за вершинами всё двоится, как столбы у ребра в доме.`),
        h('p', null, `Обойди вершину: репер повернётся на ${D0(AW.deficit)}° — недостаток у вершины. Это та же голономия, что у ребра ` + (isTess() ? 'тессеракта' : H.title.replace('ячейник', 'ячейника')) + ', на ступень ниже.' + (ant.world === 'rhombic-dodecahedron' ? ` Правильного трёхмерного двойника у 24-ячейника нет. Ромбододекаэдр — ближайший: тупой угол ромба 109,47° равен углу октаэдра у ребра, поэтому у трёхгранных вершин (их 8) недостаток ровно тот же, что у ребра 24-ячейника. У четырёхгранных вершин (их 6) сходятся острые углы по 70,53°, недостаток ${D0(AW.kinds[1].deficit)}° — как у ребра 16-ячейника. И ещё родство: ромбододекаэдры заполняют пространство, как 24-ячейники — четырёхмерное.` : '')),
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
      return { ...(isTess() ? {} : { h: H.id, ...(H.variant && Object.keys(HOUSES[H.id].variants).length > 1 ? { hv: H.variant } : {}) }), ...(st.friction !== FRICTION_DEG ? { mu: st.friction } : {}), ...(Math.abs(st.gmag - G0 * (H.gScaleDefault ?? 1)) > 1e-6 ? { gm: Math.round(st.gmag * 100) / 100 } : {}), c: H.rooms[W.cell].key, px: r(W.p[0]), py: r(W.p[1]), pz: r(W.p[2]), fx: r(W.fwd[0]), fy: r(W.fwd[1]), fz: r(W.fwd[2]), mk: st.mask, ...(st.preset ? { pr: st.preset } : {}), ...(gst.tilt ? { gt: gst.tilt, ga: gst.az, ge: gst.el } : {}), ...(st.grid !== gridDefault() ? { gr: st.grid } : {}), ...(st.ls !== 1 ? { ls: st.ls } : {}), ...(st.rs !== 1 ? { rs: st.rs } : {}) };
    },
    setState(s) {
      const want = s.h && HOUSES[s.h] ? s.h : 'tesseract', wv = s.hv || '';
      if (want !== st.house || (want !== 'tesseract' && wv && wv !== st.variant)) loadHouse(want, wv, true);
      st.friction = s.mu !== undefined && Number.isFinite(+s.mu) ? +s.mu : FRICTION_DEG; frSl.set(st.friction);
      if (s.gm !== undefined && Number.isFinite(+s.gm)) { st.gmag = +s.gm; gMagSl.set(st.gmag); }
      setG({ tilt: +s.gt || 0, az: +s.ga || 0, el: +s.ge || 0 }, true);
      st.grid = ['wall', 'rays', 'both', 'off'].includes(s.gr) ? s.gr : gridDefault(); gridSeg.set(st.grid);
      st.ls = [0.25, 0.5, 1, 2].includes(+s.ls) ? +s.ls : 1; lineStepSeg.set(String(st.ls));
      st.rs = [0.5, 1, 2].includes(+s.rs) ? +s.rs : 1; rayStepSeg.set(String(st.rs));
      if (s.pr && presetsOf()[s.pr] && s.c === undefined) { applyPreset(s.pr); return; }
      if (s.c && H.byKey[s.c] !== undefined) {
        W = createWalker(H, I, { cell: H.byKey[s.c], p: [+s.px || 0, s.py !== undefined ? +s.py : -HALF + EYE, +s.pz || 0], fwd: [+s.fx || 1, +s.fy || 0, +s.fz || 0] });
        W.holdHorizon = !!st.hold;
        resetFrame(W);
      }
      if (typeof s.mk === 'number') st.mask = s.mk;
      if (s.pr && presetsOf()[s.pr]) st.preset = s.pr;
      if (s.run && presetsOf()[s.run]) applyPreset(s.run);
    },
    redraw() { if (!active) return; drawMap(); },
    exportCanvas() { if (lowerOn) return lower.querySelector('canvas'); if (R) R.render(); return canvas; },
    // для оснастки
    _debug: { get H() { return H; }, get I() { return I; }, get scene() { return scene; }, loadHouse, get W() { return W; }, get R() { return R; }, camNow, applyPreset },
  };
}

// Приборы комнат: каждый измеряет одно свойство дома и выходит за пределы своей комнаты.
// Всё строится по многообразию: нити — геодезические, кольцо и сфера — точки на расстоянии r от ребра и вершины.
// Результат — примитивы по ячейкам (капсулы и сферы-оболочки) и числа, посчитанные тут же.
import { geodesic, peakLocal, crossFace, gluePoint, exitFace } from './manifold.js';
import { dot, sub, add, scale, norm, normalize, axpy, cross3, centroid } from './vecn.js';
import { HALF, HATCH_R, hatchOf, hatchCenters } from './rooms.js';

const projOut = (v, n) => axpy(v, -dot(v, n), n);
const len0 = (r) => 0.75 * 2 * Math.PI * r;

// Найти пик (ребро тессеракта) по набору комнат вокруг него.
export function findPeak(H, keys) {
  const ids = keys.map((k) => H.byKey[k]).sort();
  return H.M.P.peaks.findIndex((pk) => pk.cells.length === ids.length && pk.cells.slice().sort().every((c, i) => c === ids[i]));
}
// Вершина тессеракта по набору комнат.
export function findVertex(H, keys) {
  const ids = keys.map((k) => H.byKey[k]);
  return H.M.P.verts.findIndex((_, vi) => ids.every((ci) => H.M.P.cells[ci].verts.includes(vi)));
}

// Дуга вокруг ребра внутри одной ячейки: от одной грани при ребре до другой.
function arcInCell(H, ci, pi, height, r, segs) {
  const c = H.M.cells[ci];
  const [e0, e1] = peakLocal(H.M, ci, pi);
  const e = normalize(sub(e1, e0));
  const t = (height - e0[1]) / (e1[1] - e0[1] || 1);
  const center = axpy(e0, t * norm(sub(e1, e0)), e);
  const fs = c.faces.filter((f) => H.M.P.peaks[pi].verts.every((v) => f.vertIds.includes(v)));
  const [m1, m2] = fs.map((f) => f.m);
  const d1 = normalize(projOut(projOut(scale(m2, -1), e), m1));
  const d2 = normalize(projOut(projOut(scale(m1, -1), e), m2));
  const ang = Math.acos(Math.max(-1, Math.min(1, dot(d1, d2))));
  const perp = normalize(projOut(d2, d1));
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const a = (ang * i) / segs;
    pts.push(add(center, add(scale(d1, r * Math.cos(a)), scale(perp, r * Math.sin(a)))));
  }
  return { pts, ang, center };
}

// Точка «через грань»: координаты точки p ячейки a в разворотке ячейки b (соседней).
function unfoldInto(H, from, p, to) {
  const fi = H.M.cells[from].faces.findIndex((f) => f.nb === to);
  return gluePoint(H.M.cells[from].faces[fi], p);
}

export function buildInstruments(H, opts = {}) {
  const caps = [], spheres = [], labels = [], info = {};
  const cap = (cell, a, b, r, color, inst) => caps.push({ cell, a, b, r, color, inst });
  const polyCaps = (segs, r, color, inst) => segs.forEach((s) => cap(s.cell, s.a, s.b, r, color, inst));
  const K = H.byKey;

  // 1. Восток — замкнутая прямая: геодезическая на уровне 1,6 м над полом.
  {
    const y = -HALF + 1.6, start = [-HALF + 1e-9, y, 0];
    const segs = geodesic(H.M, K.E, start, [1, 0, 0], 64);
    // длина до возвращения: первая точка, где путь снова в Востоке у исходной стены
    let closeLen = 0;
    for (const s of segs) if (s.cell === K.E && s.s0 > 1e-6 && Math.abs(s.a[0] - start[0]) < 1e-6 && Math.abs(s.a[1] - y) < 1e-9 && Math.abs(s.a[2]) < 1e-9) { closeLen = s.s0; break; }
    const loop = segs.filter((s) => s.s0 < closeLen - 1e-9);
    polyCaps(loop, 0.012, '#f3d27a', 'line');
    // бусины через метр и метки комнат
    for (let m = 0; m < closeLen - 1e-6; m += 1) {
      const s = loop.find((q) => q.s0 <= m + 1e-9 && q.s1 >= m + 1e-9) || loop[0];
      const p = axpy(s.a, m - s.s0, normalize(sub(s.b, s.a)));
      const big = Math.abs(m / 4 - Math.round(m / 4)) < 1e-9;
      spheres.push({ cell: s.cell, c: p, r: big ? 0.06 : 0.03, color: big ? '#fff1c0' : '#f3d27a', inst: 'line', solid: true });
      if (big) labels.push({ cell: s.cell, p: add(p, [0, 0.14, 0]), text: String(Math.round(m / 4)), inst: 'line' });
    }
    info.line = { length: closeLen, rooms: [...new Set(loop.map((s) => s.cell))], roomsCount: closeLen / (2 * HALF) };
  }

  // 2. Запад — окружность у вертикального ребра (Запад, Юг, Ана), радиус 1,2 м на высоте 2 м.
  {
    const pi = findPeak(H, ['W', 'S', 'A']);
    const r = opts.ringR || 1.2, y = 0;
    let len = 0, total = 0;
    for (const ci of H.M.P.peaks[pi].cells) {
      const { pts, ang } = arcInCell(H, ci, pi, y, r, 10);
      for (let i = 0; i < pts.length - 1; i++) cap(ci, pts[i], pts[i + 1], 0.02, '#9fb6ff', 'ring');
      len += r * ang; total += ang;
      // радиус-спица до ребра
    }
    // подпись на дуге в Западе и мерная лента длиной 2πr по полу: метка «¾» там, где кончилось бы кольцо
    { const mid = arcInCell(H, K.W, pi, y, r, 2).pts[1]; labels.push({ cell: K.W, p: add(mid, [0, 0.18, 0]), text: 'L = ' + (len0(r)).toFixed(2).replace('.', ',') + ' м = ¾·2πr', inst: 'ring' }); }
    {
      const L2 = 2 * Math.PI * r, start = [-HALF + 0.15, -HALF + 0.03, -1.0];
      const tape = geodesic(H.M, K.W, start, [1, 0, 0], L2);
      polyCaps(tape, 0.03, '#e9e2c8', 'ring');
      const at = (m) => { const s = tape.find((q) => q.s0 <= m + 1e-9 && q.s1 >= m - 1e-9) || tape[tape.length - 1]; return { cell: s.cell, p: axpy(s.a, m - s.s0, normalize(sub(s.b, s.a))) }; };
      for (let m = 0; m <= L2 + 1e-9; m += 0.5) { const q = at(Math.min(m, L2)); spheres.push({ cell: q.cell, c: q.p, r: 0.035, color: '#6f86d8', inst: 'ring', solid: true }); }
      const q34 = at(0.75 * L2), qEnd = at(L2), q0 = at(0);
      spheres.push({ cell: q34.cell, c: q34.p, r: 0.07, color: '#9fb6ff', inst: 'ring', solid: true });
      labels.push({ cell: q0.cell, p: add(q0.p, [0, 0.2, 0]), text: 'лента 2πr', inst: 'ring' });
      labels.push({ cell: q34.cell, p: add(q34.p, [0, 0.2, 0]), text: '¾ — длина кольца', inst: 'ring' });
      labels.push({ cell: qEnd.cell, p: add(qEnd.p, [0, 0.2, 0]), text: '2πr = ' + L2.toFixed(2).replace('.', ','), inst: 'ring' });
    }
    const ci0 = K.W, [e0, e1] = peakLocal(H.M, ci0, pi);
    const eb = e0[1] < e1[1] ? e0 : e1, et = e0[1] < e1[1] ? e1 : e0;
    cap(ci0, eb, et, 0.015, '#6f86d8', 'ring');
    info.ring = { r, length: len, angle: total, flat: 2 * Math.PI * r, peak: pi };
  }

  // 3. Север — треугольник вокруг ребра (Север, Запад, Ката): вершины на биссектрисах, на высоте 2,4 м.
  {
    const pi = findPeak(H, ['N', 'W', 'K']);
    const ids = H.M.peakCycles[pi].seq.map((s) => s.cell);
    const y = 0.4, dist = opts.triD || 2.0;
    const verts = ids.map((ci) => {
      const { pts, center } = arcInCell(H, ci, pi, y, dist, 2);
      return { cell: ci, p: pts[1], center };
    });
    const sides = [], angles = [];
    for (let i = 0; i < 3; i++) {
      const A = verts[i], B = verts[(i + 1) % 3];
      const Bin = unfoldInto(H, B.cell, B.p, A.cell);
      const dir = sub(Bin, A.p);
      const segs = geodesic(H.M, A.cell, A.p, dir, norm(dir));
      polyCaps(segs, 0.016, '#9fe0b0', 'tri');
      sides.push({ from: i, len: norm(dir), dirStart: normalize(dir), segs });
    }
    // углы при вершинах: между стороной «вперёд» и стороной «назад» (её направление в конце, обращённое)
    for (let i = 0; i < 3; i++) {
      const fwd = sides[i].dirStart;
      const prev = sides[(i + 2) % 3];
      const last = prev.segs[prev.segs.length - 1];
      const back = scale(normalize(sub(last.b, last.a)), -1);
      const ang = Math.acos(Math.max(-1, Math.min(1, dot(fwd, back))));
      angles.push(ang);
      // дуга транспортира
      const v = verts[i], perp = normalize(projOut(back, fwd));
      const segsN = 8;
      for (let k = 0; k < segsN; k++) {
        const a0 = (ang * k) / segsN, a1 = (ang * (k + 1)) / segsN, rr = 0.35;
        const p0 = add(v.p, add(scale(fwd, rr * Math.cos(a0)), scale(perp, rr * Math.sin(a0))));
        const p1 = add(v.p, add(scale(fwd, rr * Math.cos(a1)), scale(perp, rr * Math.sin(a1))));
        cap(v.cell, p0, p1, 0.01, '#d8ffe4', 'tri');
      }
      spheres.push({ cell: v.cell, c: v.p, r: 0.05, color: '#d8ffe4', inst: 'tri', solid: true });
      labels.push({ cell: v.cell, p: add(v.p, [0, 0.2, 0]), text: Math.round(ang * 180 / Math.PI) + '°', inst: 'tri' });
    }
    info.tri = { angles, sum: angles.reduce((s, a) => s + a, 0), sides: sides.map((s) => s.len), peak: pi };
  }

  // 4. Юг — стрелка-гироскоп на подставке.
  {
    const base = [-1.0, -HALF, 1.2];
    const top = [-1.0, -HALF + 1.0, 1.2];
    cap(K.S, base, top, 0.05, '#7a5a40', 'gyro');
    spheres.push({ cell: K.S, c: top, r: 0.07, color: '#e0c080', inst: 'gyro', solid: true });
    info.gyro = { cell: K.S, pos: add(top, [0, 0.12, 0]), dir: [1, 0, 0], stand: base };
  }

  // 5. Ана — ряд столбов у ребра (Ана, Запад, Север).
  {
    const pi = findPeak(H, ['A', 'W', 'N']);
    const cols = opts.columns || [[0.2, 1.3], [0.55, 1.3], [0.9, 1.3], [1.25, 1.3], [1.6, 1.3]];
    // столбы — в Ане, на окружностях вокруг ребра: [доля угла, расстояние]
    const ci = K.A;
    const palette = ['#ffcf5a', '#ff8f6a', '#e46ac4', '#8f7bff', '#5ad1ff'];
    const pos = [];
    cols.forEach(([frac, rr], i) => {
      const { pts } = arcInCell(H, ci, pi, -HALF, rr, 64);
      const p = pts[Math.round(frac / 2 * 64)] || pts[pts.length - 1];
      const a = [p[0], -HALF, p[2]], b = [p[0], HALF, p[2]];
      cap(ci, a, b, 0.09, palette[i % palette.length], 'cols');
      pos.push(a);
    });
    info.cols = { peak: pi, pos, palette };
  }

  // 6. Ката — сфера у вершины (Восток, Подпол, Юг, Ката).
  {
    const vi = findVertex(H, ['E', 'P', 'S', 'K']);
    const r = opts.sphereR || 1.5;
    const ids = H.M.P.cells.map((c, i) => (c.verts.includes(vi) ? i : -1)).filter((i) => i >= 0);
    for (const ci of ids) {
      const c = H.M.cells[ci];
      const p = sub(H.M.V[vi], c.o);
      const local = c.B.map((row) => dot(row, p));
      spheres.push({ cell: ci, c: local, r, color: '#c9d2ff', inst: 'sphere', shell: true });
    }
    // доля полного телесного угла: сумма телесных углов ячеек при вершине (у куба — π/2 каждая)
    const solid = ids.length * (Math.PI / 2);
    { const c = H.M.cells[K.K], p = sub(H.M.V[vi], c.o), loc = c.B.map((row) => dot(row, p)); const toC = normalize(scale(loc, -1)); labels.push({ cell: K.K, p: axpy(loc, r + 0.15, toC), text: 'S = 2πr² = ' + (solid * r * r).toFixed(2).replace('.', ',') + ' м²', inst: 'sphere' }); }
    info.sphere = { r, cells: ids, area: solid * r * r, flat: 4 * Math.PI * r * r, vertex: vi };
  }

  // 7–8. Купол и Подпол — полюса и шесть меридианов.
  {
    const lens = [];
    const c = H.M.cells[K.D];
    for (const f of c.faces) {
      const segs = geodesic(H.M, K.D, [0, 0, 0], f.center, 2 * HALF * 2);
      polyCaps(segs, 0.014, '#e8f6ff', 'meridian');
      const end = segs[segs.length - 1];
      lens.push({ len: end.s1, endCell: end.cell, end: end.b });
    }
    spheres.push({ cell: K.D, c: [0, 0, 0], r: 0.1, color: '#ffffff', inst: 'meridian', solid: true });
    labels.push({ cell: K.D, p: [0, 0.3, 0], text: '6 прямых по ' + lens[0].len.toFixed(0) + ' м', inst: 'meridian' });
    labels.push({ cell: K.P, p: [0, 0.3, 0], text: 'все шесть — здесь', inst: 'meridian' });
    spheres.push({ cell: K.P, c: [0, 0, 0], r: 0.1, color: '#ffffff', inst: 'meridian', solid: true });
    info.meridian = { lens, meet: lens.every((l) => l.endCell === K.P && norm(l.end) < 1e-9) };
  }

  // Обстановка боковых комнат: круглое ограждение люка в полу и лестница к люку в потолке.
  const fixtures = [];
  const RAIL_N = 20, GAP = 0.75; // сегменты окружности; полуширина просвета у лестницы, рад
  for (let ci = 0; ci < H.M.cells.length; ci++) {
    if (H.rooms[ci].node) continue;
    const h = hatchOf(H, ci, false);
    if (!h) continue;
    const yr = -HALF + 0.95, col = '#8a7f70', rr = h.r + 0.05;
    // лестница — на стороне люка, обращённой к середине комнаты
    const inA = Math.atan2(-h.cz, -h.cx);
    const at = (a) => [h.cx + rr * Math.cos(a), h.cz + rr * Math.sin(a)];
    for (let k = 0; k < RAIL_N; k++) {
      const a0 = inA + GAP + ((2 * Math.PI - 2 * GAP) * k) / RAIL_N, a1 = inA + GAP + ((2 * Math.PI - 2 * GAP) * (k + 1)) / RAIL_N;
      const p0 = at(a0), p1 = at(a1);
      fixtures.push({ cell: ci, a: [p0[0], yr, p0[1]], b: [p1[0], yr, p1[1]], r: 0.025, color: col, inst: 'rail' });
      if (k % 4 === 0) fixtures.push({ cell: ci, a: [p0[0], -HALF, p0[1]], b: [p0[0], yr, p0[1]], r: 0.02, color: col, inst: 'rail' });
    }
    const pEnd = at(inA - GAP);
    fixtures.push({ cell: ci, a: [pEnd[0], -HALF, pEnd[1]], b: [pEnd[0], yr, pEnd[1]], r: 0.02, color: col, inst: 'rail' });
    const mid = at(inA), dir = [-Math.sin(inA), Math.cos(inA)];
    const r1 = [mid[0] - dir[0] * 0.25, mid[1] - dir[1] * 0.25], r2 = [mid[0] + dir[0] * 0.25, mid[1] + dir[1] * 0.25];
    for (const q of [r1, r2]) fixtures.push({ cell: ci, a: [q[0], -HALF, q[1]], b: [q[0], HALF, q[1]], r: 0.022, color: '#a08a6a', inst: 'ladder' });
    for (let y = -HALF + 0.3; y < HALF - 0.1; y += 0.3) fixtures.push({ cell: ci, a: [r1[0], y, r1[1]], b: [r2[0], y, r2[1]], r: 0.015, color: '#a08a6a', inst: 'ladder' });
    h.ladder = { mid, dir };
    H.rooms[ci].hatchDown = h;
    const hu = hatchOf(H, ci, true);
    H.rooms[ci].hatchUp = hu;
    // общий вид для ходьбы (как у других домов): пол, люк в полу, лестница к люку в потолке
    Object.assign(H.rooms[ci], {
      floor: h.face, stand: true, floorHatch: { face: h.face, c: [h.cx, -HALF, h.cz], r: h.r },
      ladders: [{ face: hu.face, foot: [mid[0], -HALF, mid[1]], top: [mid[0], HALF, mid[1]], disc: [hu.cx, HALF, hu.cz], len: 2 * HALF }],
    });
  }
  // Невесомые комнаты: все шесть граней — круглые люки, вокруг каждого поручень (кольцо в 0,12 м от грани).
  for (const key of ['P', 'D']) {
    const ci = K[key];
    for (const hc of hatchCenters(H, ci)) {
      const n = hc.m, base = axpy(hc.c, -0.12, n);
      const u = normalize(projOut(Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1], n)), v = cross3(n, u);
      const rr = HATCH_R + 0.08;
      const pt = (a) => add(base, add(scale(u, rr * Math.cos(a)), scale(v, rr * Math.sin(a))));
      for (let k = 0; k < 14; k++) fixtures.push({ cell: ci, a: pt((2 * Math.PI * k) / 14), b: pt((2 * Math.PI * (k + 1)) / 14), r: 0.022, color: '#a7a093', inst: 'rail' });
      // две стойки к грани
      for (const a of [0, Math.PI]) fixtures.push({ cell: ci, a: pt(a), b: axpy(pt(a), 0.12, n), r: 0.018, color: '#a7a093', inst: 'rail' });
    }
  }
  // Подпол: поручни вдоль меридианов — параллельно каждой нити, в 0,15 м от неё, от 0,4 до 1,8 м от полюса.
  {
    const ci = K.P;
    for (const hc of hatchCenters(H, ci)) {
      const dir = normalize(H.M.cells[ci].faces[hc.face].center);
      const side = normalize(projOut(Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], dir));
      const a = add(scale(dir, 0.4), scale(side, 0.15)), b = add(scale(dir, 1.8), scale(side, 0.15));
      fixtures.push({ cell: ci, a, b, r: 0.025, color: '#a7a093', inst: 'rail' });
      fixtures.push({ cell: ci, a: scale(dir, 1.8), b, r: 0.015, color: '#a7a093', inst: 'rail' });
    }
  }
  return { caps: [...caps, ...fixtures], spheres, labels, info };
}

export const INSTRUMENT_TITLES = {
  line: 'Замкнутая прямая', ring: 'Окружность у ребра', tri: 'Треугольник у ребра', gyro: 'Стрелка-гироскоп',
  cols: 'Ряд столбов', sphere: 'Сфера у вершины', meridian: 'Полюса и меридианы', rail: 'Ограждение люка', ladder: 'Лестница',
};
export { centroid, crossFace, exitFace, cross3 };

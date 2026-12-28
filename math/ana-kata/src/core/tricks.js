// Шесть фокусов четвёртого измерения: сцены (тела в момент t ∈ [0, 1]) и проверки расчётом.
// Гиперплоскость наблюдения — w = 0; путь в четвёртом измерении считается, а не рисуется.
import { hyperbox, glome, mergeBodies, rotateBody, paramSurface, kuhnTets, makeBody } from './tetmesh.js';
import { crossN } from './vecn.js';
import { planeRot } from './rot4.js';
import { sub, add, scale, norm, dot, normalize, cross3 } from './vecn.js';

const smooth = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
// Три фазы: подъём по ана, перенос, спуск.
const phase = (t) => ({ a: smooth(t * 3), b: smooth(t * 3 - 1), c: smooth(t * 3 - 2) });
// Расстояние от точки до гиперпрямоугольника.
export const boxDist = (p, lo, hi) => Math.hypot(...p.map((x, k) => Math.max(lo[k] - x, 0, x - hi[k])));
const hex = (s) => [parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255];
const colored = (b, c) => { b.rgb = hex(c); return b; };

// ── Ф-1. Запертый ларец ──
const BOX = { a: 0.6, t: 0.06, hw: 0.05 };
function boxWalls() {
  const { a, t, hw } = BOX, out = [];
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
    const lo = [-a, -a, -a, -hw], hi = [a, a, a, hw];
    lo[ax] = s > 0 ? a - t : -a; hi[ax] = s > 0 ? a : -a + t;
    out.push({ lo, hi });
  }
  return out;
}
const chestPath = (t) => { const { a: pa, b: pb, c: pc } = phase(t); return [1.5 * pb, 0, 0, 0.55 * (pa - pc)]; };
const CHEST_R = 0.25;

// ── Ф-2. Узел ──
const KNOT = { k: 0.21, r: 0.055, lift: 0.42, sigma: 0.32 };
const trefoil = (s) => [KNOT.k * (Math.sin(s) + 2 * Math.sin(2 * s)), KNOT.k * (Math.cos(s) - 2 * Math.cos(2 * s)), KNOT.k * -Math.sin(3 * s), 0];
// Перекрёстки проекции на плоскость (x, y) ломаной из N точек: [{sa, sb, over, under, sign}].
export function crossings(pts) {
  const N = pts.length, out = [];
  const seg = (i) => [pts[i], pts[(i + 1) % N]];
  for (let i = 0; i < N; i++) for (let j = i + 2; j < N; j++) {
    if (i === 0 && j === N - 1) continue;
    const [p, p2] = seg(i), [q, q2] = seg(j);
    const r = [p2[0] - p[0], p2[1] - p[1]], s = [q2[0] - q[0], q2[1] - q[1]];
    const den = r[0] * s[1] - r[1] * s[0];
    if (Math.abs(den) < 1e-14) continue;
    const qp = [q[0] - p[0], q[1] - p[1]];
    const t = (qp[0] * s[1] - qp[1] * s[0]) / den, u = (qp[0] * r[1] - qp[1] * r[0]) / den;
    if (t < 0 || t >= 1 || u < 0 || u >= 1) continue;
    const zi = p[2] + (p2[2] - p[2]) * t, zj = q[2] + (q2[2] - q[2]) * u;
    const si = i + t, sj = j + u;
    const overI = zi > zj;
    const o = overI ? r : s, un = overI ? s : r;
    // знак перекрёстка (правило правой руки): (o × u)·z
    const sign = Math.sign(o[0] * un[1] - o[1] * un[0]);
    out.push({ over: overI ? si : sj, under: overI ? sj : si, sign, ov: o, un });
  }
  return out;
}
// Скобка Кауфмана и нормированный многочлен f(A) = (−A³)^(−w)·⟨D⟩ по диаграмме (перекрёстки вдоль параметра).
export function kauffmanF(pts) {
  const X = crossings(pts);
  const n = X.length;
  if (n === 0) return new Map([[0, 1]]);
  // проходы: 2n событий вдоль кривой; дуга k — от прохода k до k+1
  const ev = [];
  X.forEach((c, ci) => { ev.push({ s: c.over, ci, over: true }); ev.push({ s: c.under, ci, over: false }); });
  ev.sort((a, b) => a.s - b.s);
  const m = ev.length;
  const where = X.map(() => ({}));
  ev.forEach((e, k) => { where[e.ci][e.over ? 'o' : 'u'] = k; });
  // концы: in(k) — дуга (k−1), out(k) — дуга k
  const inArc = (k) => (k - 1 + m) % m, outArc = (k) => k;
  const poly = new Map();
  const addTerm = (e, c) => poly.set(e, (poly.get(e) || 0) + c);
  for (let state = 0; state < 1 << n; state++) {
    const par = Array.from({ length: m }, (_, i) => i);
    const find = (x) => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
    const join = (a, b) => { par[find(a)] = find(b); };
    let nA = 0;
    X.forEach((c, ci) => {
      const ko = where[ci].o, ku = where[ci].u;
      const isA = !(state >> ci & 1);
      if (isA) nA++;
      // при (u × o)_z < 0 (то есть sign > 0) A-сглаживание соединяет o_out–u_in и o_in–u_out
      const aPairs = c.sign > 0;
      const pairOut = isA === aPairs;
      if (pairOut) { join(outArc(ko), inArc(ku)); join(inArc(ko), outArc(ku)); }
      else { join(outArc(ko), outArc(ku)); join(inArc(ko), inArc(ku)); }
    });
    const loops = new Set(par.map((_, i) => find(i))).size;
    // A^(nA − nB) · d^(loops − 1), d = −A² − A⁻²
    let term = new Map([[nA - (n - nA), 1]]);
    for (let k = 0; k < loops - 1; k++) {
      const nt = new Map();
      for (const [e, c] of term) { nt.set(e + 2, (nt.get(e + 2) || 0) - c); nt.set(e - 2, (nt.get(e - 2) || 0) - c); }
      term = nt;
    }
    for (const [e, c] of term) addTerm(e, c);
  }
  const w = X.reduce((s, c) => s + c.sign, 0);
  // (−A³)^(−w) = (−1)^w · A^(−3w)
  const out = new Map();
  for (const [e, c] of poly) if (c) out.set(e - 3 * w, c * (w % 2 ? -1 : 1));
  for (const [e, c] of [...out]) if (!c) out.delete(e);
  return out;
}
export const isUnknotPoly = (f) => f.size === 1 && f.get(0) === 1;
export const polyText = (f) => [...f.entries()].sort((a, b) => b[0] - a[0]).map(([e, c]) => (c < 0 ? '−' : '+') + (Math.abs(c) !== 1 || e === 0 ? Math.abs(c) : '') + (e ? 'A^{' + e + '}' : '')).join(' ').replace(/^\+ ?/, '');

// Перекрёсток, который меняем: первый найденный в исходной диаграмме.
const KN = 240;
function knotBase() { return Array.from({ length: KN }, (_, i) => trefoil((i / KN) * 2 * Math.PI)); }
let KNOT_X = null;
function knotCross() {
  if (KNOT_X) return KNOT_X;
  const X = crossings(knotBase());
  KNOT_X = X[0];
  return KNOT_X;
}
const angDist = (s, s0) => { const d = Math.abs(s - s0) % KN; return Math.min(d, KN - d) * (2 * Math.PI / KN); };
// Кривая узла в момент t: верхняя ветвь у перекрёстка поднимается по ана, опускается ниже нижней, возвращается.
export function knotCurve(t, n = KN) {
  const X = knotCross();
  const { a, b, c } = phase(t);
  const base = Array.from({ length: n }, (_, i) => trefoil((i / n) * 2 * Math.PI));
  // глубина перекрёстка: разница высот ветвей
  const zo = base[Math.round(X.over * n / KN) % n][2], zu = base[Math.round(X.under * n / KN) % n][2];
  const dz = zo - zu + 2.6 * KNOT.r;
  return base.map((p, i) => {
    const s = i * KN / n;
    const g = Math.exp(-((angDist(s, X.over) / KNOT.sigma) ** 2));
    return [p[0], p[1], p[2] - dz * b * g, KNOT.lift * g * (a - c)];
  });
}
// Проверка узла: расстояние между далёкими по кривой частями трубки в 4D и в 3D-проекции.
export function knotCheck(steps = 90) {
  let min4 = Infinity, min3 = Infinity;
  for (let k = 0; k <= steps; k++) {
    const P = knotCurve(k / steps, 160);
    const n = P.length;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const gap = Math.min(j - i, n - (j - i)) * (2 * Math.PI / n);
      if (gap < 0.9) continue;
      const d = sub(P[i], P[j]);
      const d4 = norm(d), d3 = Math.hypot(d[0], d[1], d[2]);
      if (d4 < min4) min4 = d4;
      if (d3 < min3) min3 = d3;
    }
  }
  const f0 = kauffmanF(knotCurve(0)), f1 = kauffmanF(knotCurve(1));
  return { min4, min3, tube: 2 * KNOT.r, f0, f1, ok: min4 > 2 * KNOT.r && min3 < 2 * KNOT.r && !isUnknotPoly(f0) && isUnknotPoly(f1) };
}
// Трубка вокруг кривой в 4D: в каждой точке — шар радиуса r в нормальном трёхмерном пространстве кривой.
// Граница — S² × S¹: параметры (s, θ, φ).
export function tubeBody(P, r, color) {
  const n = P.length;
  const frames = P.map((_, i) => {
    const t = normalize(sub(P[(i + 1) % n], P[(i - 1 + n) % n]));
    // базис нормального пространства: Грам–Шмидт для e_w, e_z, e_x, e_y против касательной
    const cand = [[0, 0, 0, 1], [0, 0, 1, 0], [1, 0, 0, 0], [0, 1, 0, 0]];
    const B = [];
    for (const c of cand) {
      let v = sub(c, scale(t, dot(c, t)));
      for (const b of B) v = sub(v, scale(b, dot(v, b)));
      if (norm(v) > 1e-6) B.push(normalize(v));
      if (B.length === 3) break;
    }
    return B;
  });
  const NT = 4, NP = 7;
  const pts = [], dirs = [];
  for (let i = 0; i < n; i++) for (let j = 0; j <= NT; j++) for (let k = 0; k <= NP; k++) {
    const F = frames[i], a = (j / NT) * Math.PI, b = (k / NP) * 2 * Math.PI;
    const dir = add(add(scale(F[0], Math.cos(a)), scale(F[1], Math.sin(a) * Math.cos(b))), scale(F[2], Math.sin(a) * Math.sin(b)));
    pts.push(add(P[i], scale(dir, r))); dirs.push(dir);
  }
  const idx = (i, j, k) => ((i % n) * (NT + 1) + j) * (NP + 1) + k;
  const tl = [], refs = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < NT; j++) for (let k = 0; k < NP; k++) {
    for (const tet of kuhnTets((a, b, c) => idx(i + a, j + b, k + c))) {
      const q = tet.map((m) => pts[m]);
      if (norm(crossN([sub(q[1], q[0]), sub(q[2], q[0]), sub(q[3], q[0])])) < 1e-14) continue;
      tl.push(q); refs.push(tet.reduce((s, m) => add(s, dirs[m]), [0, 0, 0, 0]));
    }
  }
  let ri = 0;
  return makeBody(tl, () => refs[ri++], color);
}

// ── Ф-3. Перчатка (хиральный тетракуб) ──
const GLOVE = { cubes: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 1]], a: 0.28, hw: 0.14 };
const gloveCenter = () => { const c = [0, 0, 0]; GLOVE.cubes.forEach((q) => { for (let k = 0; k < 3; k++) c[k] += (q[k] + 0.5) / 4; }); return c.map((x) => x * GLOVE.a); };
function gloveBoxes(theta) {
  const c = gloveCenter(), R = planeRot(4, 0, 3, theta), cc = [...c, 0];
  return GLOVE.cubes.map((q) => {
    const lo = [...q.map((x) => x * GLOVE.a - 0), -GLOVE.hw].map((x, k) => (k < 3 ? x : x)), hi = [...q.map((x) => (x + 1) * GLOVE.a), GLOVE.hw];
    return { lo, hi, R, cc };
  });
}
export function gloveCheck() {
  // вершины до и после поворота на π в плоскости xw: после — зеркало по x относительно центра
  const c = gloveCenter();
  const verts = (theta) => {
    const R = planeRot(4, 0, 3, theta), pts = [];
    for (const q of GLOVE.cubes) for (let m = 0; m < 16; m++) {
      const p = [0, 1, 2].map((k) => (q[k] + (m >> k & 1)) * GLOVE.a - c[k]);
      p.push((m >> 3 & 1 ? 1 : -1) * GLOVE.hw);
      pts.push(R.map((row) => dot(row, p)));
    }
    return pts;
  };
  const a = verts(0), b = verts(Math.PI);
  const key = (p) => p.map((x) => Math.round(x * 1e6) / 1e6).join(',');
  const mirror = new Set(a.map((p) => key([-p[0], p[1], p[2], -p[3]])));
  const mirrored = b.every((p) => mirror.has(key(p)));
  // хиральность в 3D: ни один из 24 поворотов куба не переводит фигуру в её зеркало
  const cubes = GLOVE.cubes;
  const norm3 = (set) => { const mn = [0, 1, 2].map((k) => Math.min(...set.map((p) => p[k]))); return set.map((p) => p.map((x, k) => x - mn[k]).join(',')).sort().join(';'); };
  const rots = [];
  const perms = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]];
  for (const p of perms) for (let s = 0; s < 8; s++) {
    const sg = [0, 1, 2].map((k) => (s >> k & 1 ? -1 : 1));
    const even = [[0, 1, 2], [1, 2, 0], [2, 0, 1]].some((e) => e.join() === p.join());
    const detSign = (even ? 1 : -1) * sg[0] * sg[1] * sg[2];
    if (detSign === 1) rots.push((v) => p.map((ax, i) => sg[i] * v[ax]));
  }
  const mir = norm3(cubes.map((q) => [-q[0], q[1], q[2]]));
  const chiral = !rots.some((f) => norm3(cubes.map(f)) === mir);
  return { mirrored, chiral, rotations: rots.length, ok: mirrored && chiral };
}

// ── Ф-4. Сквозь стену ──
const WALL = { lo: [-0.05, 0, -1, -0.08], hi: [0.05, 1.3, 1, 0.08] };
const wallPath = (t) => { const { a, b, c } = phase(t); return [-0.8 + 1.6 * b, 0.5, 0, 0.45 * (a - c)]; };
const WALL_R = 0.18;

// ── Ф-6. Глом сквозь срез ──
const PASS = { R: 0.7 };
const passW = (t) => -0.95 + 1.9 * t;

export const TRICKS = [
  {
    key: 'chest', title: 'Запертый ларец', short: 'Шар вынимается из закрытого куба через ана: исчезает изнутри и появляется снаружи.',
    bodies(t) {
      const walls = boxWalls().map((w) => colored(hyperbox(w.lo, w.hi), '#9a8a74'));
      return [...walls, colored(glome(chestPath(t), CHEST_R, null, [6, 14, 14]), '#ffd27a')];
    },
    path: chestPath,
    side: () => ({ objects: boxWalls().map((w) => ({ lo: w.lo, hi: w.hi })), r: CHEST_R }),
    check(steps = 600) {
      let min = Infinity;
      for (let k = 0; k <= steps; k++) { const p = chestPath(k / steps); for (const w of boxWalls()) min = Math.min(min, boxDist(p, w.lo, w.hi) - CHEST_R); }
      const end = chestPath(1);
      const inside = (p) => Math.abs(p[0]) < BOX.a - BOX.t && Math.abs(p[1]) < BOX.a && Math.abs(p[2]) < BOX.a;
      return { ok: min > 0 && inside(chestPath(0)) && !inside(end), clearance: min, text: `Наименьший зазор между шаром и стенками на всём пути в 4D — ${min.toFixed(3)} м > 0; в начале шар внутри, в конце — снаружи.` };
    },
  },
  {
    key: 'knot', title: 'Узел', short: 'Трилистник развязывается: участок поднимается в ана, проходит над другим и опускается.',
    bodies(t) { return [colored(tubeBody(knotCurve(t, 72), KNOT.r), '#ff9a7a')]; },
    curve: knotCurve,
    check() {
      const r = knotCheck(60);
      return { ...r, text: `В 4D части трубки не ближе ${r.min4.toFixed(3)} м (толщина ${r.tube.toFixed(3)}); в 3D-проекции они сходятся до ${r.min3.toFixed(3)} — проходят друг сквозь друга. Многочлен Кауфмана: в начале $${polyText(r.f0)}$ (трилистник), в конце $${polyText(r.f1)}$ (тривиальный узел).` };
    },
  },
  {
    key: 'glove', title: 'Перчатка', short: 'Хиральное тело после поворота на 180° в плоскости xw становится своим зеркальным двойником.',
    bodies(t) {
      const th = Math.PI * smooth(t), c = [...gloveCenter(), 0];
      const R = planeRot(4, 0, 3, th);
      const parts = GLOVE.cubes.map((q) => hyperbox([...q.map((x) => x * GLOVE.a), -GLOVE.hw].map((x, k) => x - c[k]), [...q.map((x) => (x + 1) * GLOVE.a), GLOVE.hw].map((x, k) => x - c[k])));
      return [colored(rotateBody(mergeBodies(parts), R, [0, 0, 0, 0]), '#e88ad8')];
    },
    check() { const r = gloveCheck(); return { ...r, text: `После поворота на 180° в плоскости xw вершины совпадают с отражением исходных: ${r.mirrored ? 'да' : 'нет'}. Ни один из ${r.rotations} поворотов в 3D не совмещает тело с зеркалом: ${r.chiral ? 'да' : 'нет'} — это несовместимые подобия Канта.` }; },
  },
  {
    key: 'wall', title: 'Сквозь стену', short: 'Стену обходят поверху — по ана: в срезе посетитель проходит сквозь неё.',
    bodies(t) { return [colored(hyperbox(WALL.lo, WALL.hi), '#8a96b0'), colored(glome(wallPath(t), WALL_R, null, [6, 14, 14]), '#9fffc0')]; },
    path: wallPath,
    side: () => ({ objects: [WALL], r: WALL_R }),
    check(steps = 600) {
      let min = Infinity;
      for (let k = 0; k <= steps; k++) min = Math.min(min, boxDist(wallPath(k / steps), WALL.lo, WALL.hi) - WALL_R);
      return { ok: min > 0 && wallPath(0)[0] < 0 && wallPath(1)[0] > 0, clearance: min, text: `Путь в 4D не задевает стену: наименьший зазор ${min.toFixed(3)} м. В срезе w = 0 тело проходит сквозь неё.` };
    },
  },
  {
    key: 'inside', title: 'Всё нутро сразу', short: 'Трёхмерный дом глазами четырёхмерца: все комнаты видны одновременно, как нам план этажа.',
    eye: true,
    check: null,
  },
  {
    key: 'pass', title: 'Глом сквозь срез', short: 'Трёхмерная сфера проходит сквозь гиперплоскость: шар рождается из точки, растёт и тает.',
    bodies(t) { return [colored(glome([0, 0, 0, passW(t)], PASS.R, null, [10, 22, 22]), '#8fe0ff')]; },
    radius: (t) => { const w = passW(t); return w * w < PASS.R * PASS.R ? Math.sqrt(PASS.R * PASS.R - w * w) : 0; },
    check(sliceRadius) {
      let worst = 0;
      if (sliceRadius) for (let k = 1; k < 20; k++) { const t = k / 20, w = passW(t); if (Math.abs(w) >= PASS.R * 0.98) continue; const exact = Math.sqrt(PASS.R ** 2 - w * w), got = sliceRadius(t); worst = Math.max(worst, Math.abs(got - exact) / PASS.R); }
      return { ok: worst < 0.03, worst, text: `Радиус среза против √(R² − w²): наибольшее отклонение ${(worst * 100).toFixed(2)} % от R (многогранная сетка глома).` };
    },
  },
];
export { KNOT, BOX, WALL, PASS, chestPath, wallPath, passW, GLOVE };

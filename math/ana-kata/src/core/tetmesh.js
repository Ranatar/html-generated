// Четырёхмерные тела, заданные границей из тетраэдров (аналог треугольной сетки на ступень выше).
// Тело: {tets: Float64Array(16·n) — вершины по 4 координаты, normals: Float64Array(4·n) — внешние нормали, color}.
import { polytope } from './polytope.js';
import { sub, add, scale, dot, normalize, crossN, centroid, norm } from './vecn.js';

// Шесть тетраэдров разбиения Фрейденталя единичного куба: пути по осям в порядке перестановки.
const PERM3 = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
export function kuhnTets(corner) {
  // corner(i,j,k) → точка ℝ⁴ угла куба с битами (i,j,k)
  const out = [];
  for (const p of PERM3) {
    const b = [0, 0, 0];
    const pts = [corner(0, 0, 0)];
    for (const ax of p) { b[ax] = 1; pts.push(corner(b[0], b[1], b[2])); }
    out.push(pts);
  }
  return out;
}

export function makeBody(tetList, normalFn, color, meta = {}) {
  const n = tetList.length;
  const tets = new Float64Array(n * 16), normals = new Float64Array(n * 4);
  tetList.forEach((t, i) => {
    for (let k = 0; k < 4; k++) for (let c = 0; c < 4; c++) tets[i * 16 + k * 4 + c] = t[k][c];
    let nv = normalize(crossN([sub(t[1], t[0]), sub(t[2], t[0]), sub(t[3], t[0])]));
    const ref = normalFn(centroid(t));
    if (dot(nv, ref) < 0) nv = scale(nv, -1);
    if (!isFinite(nv[0])) nv = normalize(ref);
    for (let c = 0; c < 4; c++) normals[i * 4 + c] = nv[c];
  });
  return { tets, normals, count: n, color, ...meta };
}

// Гиперпрямоугольник [lo, hi] (оси выровнены).
export function hyperbox(lo, hi, color, meta) {
  const tl = [];
  for (let k = 0; k < 4; k++) for (const side of [0, 1]) {
    const free = [0, 1, 2, 3].filter((i) => i !== k);
    tl.push(...kuhnTets((a, b, c) => {
      const p = [0, 0, 0, 0];
      p[k] = side ? hi[k] : lo[k];
      [a, b, c].forEach((bit, j) => { p[free[j]] = bit ? hi[free[j]] : lo[free[j]]; });
      return p;
    }));
  }
  const cen = scale(add(lo, hi), 0.5);
  return makeBody(tl, (x) => {
    // нормаль — ось, по которой точка ближе всего к грани
    const d = x.map((v, i) => Math.min(Math.abs(v - lo[i]), Math.abs(v - hi[i])));
    const k = d.indexOf(Math.min(...d));
    const nrm = [0, 0, 0, 0]; nrm[k] = Math.sign(x[k] - cen[k]) || 1;
    return nrm;
  }, color, { kind: 'box', lo, hi, ...meta });
}

// Параметрическая гиперповерхность: f(u, v, w) → ℝ⁴ на сетке; нормаль — функция точки (или центр тела).
export function paramSurface(f, res, normalFn, color, meta) {
  const [nu, nv, nw] = res;
  const tl = [];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) for (let k = 0; k < nw; k++) {
    tl.push(...kuhnTets((a, b, c) => f((i + a) / nu, (j + b) / nv, (k + c) / nw)));
  }
  // выбросить вырожденные тетраэдры (у полюсов параметризации)
  const good = tl.filter((t) => norm(crossN([sub(t[1], t[0]), sub(t[2], t[0]), sub(t[3], t[0])])) > 1e-12);
  return makeBody(good, normalFn, color, meta);
}
const TAU = 2 * Math.PI;

// Трёхмерная сфера (глом) радиуса R с центром c: координаты Хопфа.
export function glome(c, R, color, res = [10, 20, 20]) {
  return paramSurface((u, v, w) => {
    const eta = (u * Math.PI) / 2, a = v * TAU, b = w * TAU;
    return add(c, [R * Math.cos(eta) * Math.cos(a), R * Math.cos(eta) * Math.sin(a), R * Math.sin(eta) * Math.cos(b), R * Math.sin(eta) * Math.sin(b)]);
  }, res, (x) => sub(x, c), color, { kind: 'glome', c, R });
}
// Дуоцилиндр: круг × круг (радиус R) в плоскостях (ax0, ax1) и (ax2, ax3). Граница — два полнотория.
export function duocylinder(c, R, color, res = 18) {
  const tl = [];
  // часть 1: |p01| = R, |p23| ≤ R; часть 2 — наоборот
  const part1 = paramSurface((u, v, w) => {
    const a = u * TAU, r = v * R, b = w * TAU;
    return add(c, [R * Math.cos(a), R * Math.sin(a), r * Math.cos(b), r * Math.sin(b)]);
  }, [res, 4, res], (x) => { const d = sub(x, c); return [d[0], d[1], 0, 0]; }, color);
  const part2 = paramSurface((u, v, w) => {
    const a = u * TAU, r = v * R, b = w * TAU;
    return add(c, [r * Math.cos(b), r * Math.sin(b), R * Math.cos(a), R * Math.sin(a)]);
  }, [res, 4, res], (x) => { const d = sub(x, c); return [0, 0, d[2], d[3]]; }, color);
  return mergeBodies([part1, part2], color, { kind: 'duocylinder', c, R });
  void tl;
}
// Сфероцилиндр: шар радиуса R (оси x, y, z) × отрезок [−h, h] по w.
export function spherocylinder(c, R, hw, color, res = [12, 18]) {
  const side = paramSurface((u, v, w) => {
    const th = u * Math.PI, ph = v * TAU, t = (w * 2 - 1) * hw;
    return add(c, [R * Math.sin(th) * Math.cos(ph), R * Math.cos(th), R * Math.sin(th) * Math.sin(ph), t]);
  }, [res[0], res[1], 3], (x) => { const d = sub(x, c); return [d[0], d[1], d[2], 0]; }, color);
  const caps = [-1, 1].map((s) => paramSurface((u, v, w) => {
    const th = u * Math.PI, ph = v * TAU, r = w * R;
    return add(c, [r * Math.sin(th) * Math.cos(ph), r * Math.cos(th), r * Math.sin(th) * Math.sin(ph), s * hw]);
  }, [res[0], res[1], 3], () => [0, 0, 0, s], color));
  return mergeBodies([side, ...caps], color, { kind: 'spherocylinder', c, R, hw });
}
// Кубоцилиндр: круг радиуса R в плоскости (x, w) × квадрат [−a, a]² по (y, z).
export function cubinder(c, R, a, color, res = 20) {
  const side = paramSurface((u, v, w) => {
    const ph = u * TAU;
    return add(c, [R * Math.cos(ph), (v * 2 - 1) * a, (w * 2 - 1) * a, R * Math.sin(ph)]);
  }, [res, 2, 2], (x) => { const d = sub(x, c); return [d[0], 0, 0, d[3]]; }, color);
  const faces = [];
  for (const ax of [1, 2]) for (const s of [-1, 1]) faces.push(paramSurface((u, v, w) => {
    const ph = u * TAU, r = v * R, t = (w * 2 - 1) * a;
    const p = [r * Math.cos(ph), 0, 0, r * Math.sin(ph)];
    p[ax] = s * a; p[ax === 1 ? 2 : 1] = t;
    return add(c, p);
  }, [res, 3, 2], () => { const nrm = [0, 0, 0, 0]; nrm[ax] = s; return nrm; }, color));
  return mergeBodies([side, ...faces], color, { kind: 'cubinder', c, R, a });
}
// Утолщённый клиффордов тор: тор (cosθ, sinθ, cosφ, sinφ)·R/√2 и трубка радиуса r в его нормальной плоскости.
export function cliffordTorus(c, R, r, color, res = [24, 24, 8]) {
  const k = R / Math.SQRT2;
  const nf = (th, ph, ps) => {
    const rad = [Math.cos(th), Math.sin(th), Math.cos(ph), Math.sin(ph)].map((x) => x / Math.SQRT2);
    const n1 = [Math.cos(th), Math.sin(th), -Math.cos(ph), -Math.sin(ph)].map((x) => x / Math.SQRT2);
    return add(scale(rad, Math.cos(ps)), scale(n1, Math.sin(ps)));
  };
  const body = paramSurface((u, v, w) => {
    const th = u * TAU, ph = v * TAU, ps = w * TAU;
    const core = [k * Math.cos(th), k * Math.sin(th), k * Math.cos(ph), k * Math.sin(ph)];
    return add(c, add(core, scale(nf(th, ph, ps), r)));
  }, res, (x) => {
    const d = sub(x, c);
    const th = Math.atan2(d[1], d[0]), ph = Math.atan2(d[3], d[2]);
    const core = [k * Math.cos(th), k * Math.sin(th), k * Math.cos(ph), k * Math.sin(ph)];
    return sub(d, core);
  }, color, { kind: 'clifford', c, R, r });
  return body;
}
// Выпуклый политоп (из polytope.js) с радиусом R: каждая ячейка — веер тетраэдров от её центра.
export function solidPolytope(name, c, R, color, rot = null) {
  const P = polytope(name);
  const k = R / Math.hypot(...P.verts[0]);
  const V = P.verts.map((v) => { const p = rot ? rot.map((row) => dot(row, v)) : v; return add(c, scale(p, k)); });
  const tl = [];
  P.cells.forEach((cell, ci) => {
    const cc = centroid(cell.verts.map((i) => V[i]));
    for (const ri of cell.ridges) {
      const r = P.ridges[ri];
      const pts = r.verts.map((i) => V[i]);
      const fc = centroid(pts);
      // упорядочить вершины грани по кругу и разбить веером от её центра
      const u = normalize(sub(pts[0], fc));
      let w = sub(pts[1], fc); w = normalize(sub(w, scale(u, dot(w, u))));
      const ord = pts.map((p) => ({ p, a: Math.atan2(dot(sub(p, fc), w), dot(sub(p, fc), u)) })).sort((a, b) => a.a - b.a).map((o) => o.p);
      for (let i = 0; i < ord.length; i++) tl.push([cc, fc, ord[i], ord[(i + 1) % ord.length]]);
    }
    void ci;
  });
  return makeBody(tl, (x) => sub(x, c), color, { kind: 'polytope', name, c, R });
}
// Каркас тессеракта: рёбра — тонкие гиперпрямоугольники.
export function tesseractFrame(c, a, t, color) {
  const parts = [];
  const verts = [];
  for (let i = 0; i < 16; i++) verts.push([0, 1, 2, 3].map((k) => (i >> k & 1 ? a : -a)));
  for (let i = 0; i < 16; i++) for (let k = 0; k < 4; k++) if (!(i >> k & 1)) {
    const j = i | (1 << k);
    const lo = verts[i].map((x, m) => (m === k ? x : x - t)), hi = verts[j].map((x, m) => (m === k ? x : x + t));
    parts.push(hyperbox(add(c, lo), add(c, hi), color));
  }
  return mergeBodies(parts, color, { kind: 'frame', c, a });
}
export function mergeBodies(bodies, color, meta = {}) {
  const n = bodies.reduce((s, b) => s + b.count, 0);
  const tets = new Float64Array(n * 16), normals = new Float64Array(n * 4);
  let o = 0;
  for (const b of bodies) { tets.set(b.tets, o * 16); normals.set(b.normals, o * 4); o += b.count; }
  return { tets, normals, count: n, color, ...meta };
}
// Сдвиг тела.
export function translateBody(b, d) {
  const t = new Float64Array(b.tets);
  for (let i = 0; i < t.length; i += 4) for (let c = 0; c < 4; c++) t[i + c] += d[c];
  return { ...b, tets: t };
}
// Поворот тела матрицей R (4×4) вокруг точки c.
export function rotateBody(b, R, c) {
  const t = new Float64Array(b.tets.length), nn = new Float64Array(b.normals.length);
  for (let i = 0; i < b.tets.length; i += 4) {
    const p = [b.tets[i] - c[0], b.tets[i + 1] - c[1], b.tets[i + 2] - c[2], b.tets[i + 3] - c[3]];
    for (let r = 0; r < 4; r++) t[i + r] = c[r] + R[r][0] * p[0] + R[r][1] * p[1] + R[r][2] * p[2] + R[r][3] * p[3];
  }
  for (let i = 0; i < b.normals.length; i += 4) {
    const p = [b.normals[i], b.normals[i + 1], b.normals[i + 2], b.normals[i + 3]];
    for (let r = 0; r < 4; r++) nn[i + r] = R[r][0] * p[0] + R[r][1] * p[1] + R[r][2] * p[2] + R[r][3] * p[3];
  }
  return { ...b, tets: t, normals: nn };
}
// Объём границы (трёхмерный) — для проверок.
export function boundaryVolume(b) {
  let s = 0;
  for (let i = 0; i < b.count; i++) {
    const o = i * 16, p = (k) => [b.tets[o + k * 4], b.tets[o + k * 4 + 1], b.tets[o + k * 4 + 2], b.tets[o + k * 4 + 3]];
    s += norm(crossN([sub(p(1), p(0)), sub(p(2), p(0)), sub(p(3), p(0))])) / 6;
  }
  return s;
}
// Четырёхмерный объём тела по теореме о дивергенции: Σ (p·n)·|тетраэдр| / 4.
export function bodyVolume4(b) {
  let v = 0;
  for (let i = 0; i < b.count; i++) {
    const o = i * 16, p = (k) => [b.tets[o + k * 4], b.tets[o + k * 4 + 1], b.tets[o + k * 4 + 2], b.tets[o + k * 4 + 3]];
    const vol3 = norm(crossN([sub(p(1), p(0)), sub(p(2), p(0)), sub(p(3), p(0))])) / 6;
    const nn = [b.normals[i * 4], b.normals[i * 4 + 1], b.normals[i * 4 + 2], b.normals[i * 4 + 3]];
    v += dot(p(0), nn) * vol3 / 4;
  }
  return v;
}

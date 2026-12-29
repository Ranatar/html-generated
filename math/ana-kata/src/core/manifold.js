// Поверхность выпуклого политопа как многообразие из плоских ячеек, склеенных по граням.
// У каждой ячейки свой ортонормированный репер в её гиперплоскости; склейка — изометрия ℝⁿ⁻¹ → ℝⁿ⁻¹,
// разворачивающая соседа «в продолжение» текущей ячейки вокруг общей грани. По склейкам ходит посетитель
// и идут лучи. Цикл склеек вокруг пика (ребра в 4D, вершины куба в 3D) даёт голономию — поворот на угол недостатка.
import {
  dot, sub, add, scale, norm, normalize, axpy, centroid, unit, gramSchmidt, det, matVec, matMul, matTVec,
  transpose, identity, rotationAngle,
} from './vecn.js';

const projOut = (v, nrm) => axpy(v, -dot(v, nrm), nrm);

// Репер ячейки: строки B — касательные векторы; локальная ось «вверх» (индекс 1) — против тяготения, если оно касательно.
function cellFrame(nrm, g) {
  const n = nrm.length;
  const up = g ? projOut(scale(g, -1), nrm) : null;
  const hasUp = up && norm(up) > 1e-6 * Math.max(1, norm(g));
  const cand = [];
  if (hasUp) cand.push(normalize(up));
  for (let i = 0; i < n; i++) cand.push(projOut(unit(n, i), nrm));
  const T = gramSchmidt(cand, 1e-6).slice(0, n - 1);
  let B = T;
  if (hasUp && n - 1 >= 2) B = [T[1], T[0], ...T.slice(2)];
  if (det([...B, nrm]) < 0) B[B.length - 1] = scale(B[B.length - 1], -1);
  return { B, hasUp };
}

/**
 * Многообразие поверхности политопа P.
 * @param P политоп из polytope.js
 * @param opts.size  длина ребра ячейки в метрах (масштаб)
 * @param opts.gravity вектор тяготения в ℝⁿ (для выбора «верха» в ячейках)
 */
export function buildManifold(P, opts = {}) {
  const n = P.dim, d = n - 1;
  const k = (opts.size || 1) / P.edgeLength;
  const g = opts.gravity || null;
  const V = P.verts.map((v) => scale(v, k));
  const cells = P.cells.map((c, ci) => {
    const o = scale(c.center, k);
    const { B, hasUp } = cellFrame(c.normal, g);
    const loc = (X) => matVec(B, sub(X, o));
    return { id: ci, o, normal: c.normal, B, hasUp, verts: c.verts.map((i) => loc(V[i])), vertIds: c.verts.slice(), faces: [] };
  });
  // грани ячеек и плоскости граней в локальных координатах
  P.ridges.forEach((r, ri) => {
    const fG = scale(r.center, k);
    // направления самой грани: нормаль грани в ячейке перпендикулярна им (у правильных ячеек это и так верно,
    // у неправильных — ромбы, треугольники с квадратами — линия «центр ячейки → центр грани» к грани наклонена)
    const span = gramSchmidt(r.verts.slice(1).map((i) => sub(V[i], V[r.verts[0]])), 1e-9);
    r.cells.forEach((ci, side) => {
      const c = cells[ci], nb = r.cells[1 - side];
      let w = projOut(sub(fG, c.o), c.normal);
      for (const s of span) w = projOut(w, s);
      const mG = normalize(w);
      const m = matVec(c.B, mG);
      const fc = matVec(c.B, sub(fG, c.o));
      c.faces.push({ nb, ridge: ri, m, h: dot(m, fc), center: fc, centerG: fG, mG, verts: r.verts.map((i) => matVec(c.B, sub(V[i], c.o))), vertIds: r.verts.slice() });
    });
  });
  // склейки
  for (const c of cells) {
    for (const f of c.faces) {
      const nbC = cells[f.nb];
      const back = nbC.faces.findIndex((q) => q.ridge === f.ridge);
      const t = scale(nbC.faces[back].mG, -1);
      const e1 = f.mG, e2 = c.normal;
      const cs = dot(e1, t), sn = dot(e2, t);
      const R = identity(n).map((row, i) => row.map((x, j) =>
        x + (cs - 1) * (e1[i] * e1[j] + e2[i] * e2[j]) + sn * (e2[i] * e1[j] - e1[i] * e2[j])));
      const A = matMul(matMul(nbC.B, R), transpose(c.B));
      const shift = add(f.centerG, matVec(R, sub(c.o, f.centerG)));
      const b = matVec(nbC.B, sub(shift, nbC.o));
      f.back = back; f.A = A; f.b = b; f.R = R;
    }
  }
  const M = { n, d, P, k, cells, V, gravity: g };
  M.peakCycles = P.peaks.map((pk, pi) => peakCycle(M, pi));
  return M;
}

export const toGlobal = (M, ci, x) => add(M.cells[ci].o, matTVec(M.cells[ci].B, x));
export const toLocal = (M, ci, X) => matVec(M.cells[ci].B, sub(X, M.cells[ci].o));
export const gluePoint = (f, x) => add(matVec(f.A, x), f.b);
export const glueDir = (f, v) => matVec(f.A, v);

// Цикл вокруг пика: ячейки по кругу, грани выхода, полная линейная часть обхода и угол голономии.
function peakCycle(M, pi) {
  const pk = M.P.peaks[pi];
  const has = (f) => pk.verts.every((v) => f.vertIds.includes(v));
  const c0 = pk.cells[0];
  const seq = [];
  let cur = c0, entry = -1, H = identity(M.d);
  for (let guard = 0; guard < 64; guard++) {
    const fs = M.cells[cur].faces.map((f, i) => (has(f) && i !== entry ? i : -1)).filter((i) => i >= 0);
    const fi = fs[0];
    const f = M.cells[cur].faces[fi];
    seq.push({ cell: cur, face: fi });
    H = matMul(f.A, H);
    entry = f.back; cur = f.nb;
    if (cur === c0 && entry !== -1) {
      // вернулись: если вошли не через исходную пару граней, всё равно цикл замкнут
      break;
    }
  }
  return { peak: pi, seq, H, angle: rotationAngle(H) };
}

// Перенос точки и векторов через грань fi ячейки ci.
export function crossFace(M, ci, fi, p, vecs = []) {
  const f = M.cells[ci].faces[fi];
  return { cell: f.nb, entry: f.back, p: gluePoint(f, p), vecs: vecs.map((v) => glueDir(f, v)) };
}

// Ближайшая грань выхода луча p + t·v из выпуклой ячейки (t > tmin).
export function exitFace(c, p, v, skip = -1) {
  let best = Infinity, bi = -1;
  for (let i = 0; i < c.faces.length; i++) {
    if (i === skip) continue;
    const f = c.faces[i];
    const den = dot(f.m, v);
    if (den <= 1e-12) continue;
    const t = (f.h - dot(f.m, p)) / den;
    if (t < best) { best = t; bi = i; }
  }
  return { t: Math.max(0, best), face: bi };
}

// Геодезическая (прямая на многообразии) из точки p ячейки ci в направлении v длины len.
// Возвращает куски по ячейкам: [{cell, a, b, s0, s1}] — концы в локальных координатах и путь от начала.
export function geodesic(M, ci, p, v, len) {
  v = normalize(v);
  const out = [];
  let s = 0, cell = ci, entry = -1;
  for (let guard = 0; guard < 4096 && s < len - 1e-12; guard++) {
    const c = M.cells[cell];
    const { t, face } = exitFace(c, p, v, entry);
    const step = Math.min(t, len - s);
    const q = axpy(p, step, v);
    out.push({ cell, a: p, b: q, s0: s, s1: s + step });
    s += step;
    if (step < t || face < 0) break;
    const x = crossFace(M, cell, face, q, [v]);
    cell = x.cell; p = x.p; v = x.vecs[0]; entry = x.entry;
  }
  return out;
}

// Конец геодезической: ячейка, точка и направление.
export function geodesicEnd(M, ci, p, v, len) {
  v = normalize(v);
  let s = 0, cell = ci, entry = -1;
  for (let guard = 0; guard < 4096; guard++) {
    const { t, face } = exitFace(M.cells[cell], p, v, entry);
    if (s + t >= len || face < 0) return { cell, p: axpy(p, len - s, v), v };
    const q = axpy(p, t, v);
    s += t;
    const x = crossFace(M, cell, face, q, [v]);
    cell = x.cell; p = x.p; v = x.vecs[0]; entry = x.entry;
  }
  return { cell, p, v };
}

// Луч с проёмами: passable(cell, face, pointLocal) решает, проходит ли луч сквозь грань.
// Возвращает {cell, face, p, t, crossings, path} — где луч упёрся в стену.
export function traceWalls(M, ci, p, v, passable, maxCross = 32) {
  let cell = ci, entry = -1, total = 0;
  const path = [];
  for (let cross = 0; cross <= maxCross; cross++) {
    const { t, face } = exitFace(M.cells[cell], p, v, entry);
    const q = axpy(p, t, v);
    path.push({ cell, a: p, b: q });
    total += t;
    if (face < 0 || !passable(cell, face, q) || cross === maxCross) return { cell, face, p: q, t: total, crossings: cross, path, v };
    const x = crossFace(M, cell, face, q, [v]);
    cell = x.cell; p = x.p; v = x.vecs[0]; entry = x.entry;
  }
  return null;
}

// Точка внутри ячейки (с запасом eps)?
export const insideCell = (c, p, eps = 1e-9) => c.faces.every((f) => dot(f.m, p) <= f.h + eps);

// Ячейки, к которым прилегает точка пика в ячейке ci: локальные концы пика.
export function peakLocal(M, ci, pi) {
  const pk = M.P.peaks[pi];
  return pk.verts.map((vi) => matVec(M.cells[ci].B, sub(M.V[vi], M.cells[ci].o)));
}
export const peaksOfCell = (M, ci) => M.P.peaks.map((pk, i) => (pk.cells.includes(ci) ? i : -1)).filter((i) => i >= 0);
export { centroid };

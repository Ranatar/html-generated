// Приборы в домах Архитектора — те же семь, что в тессеракте, но найденные по устройству дома, а не расставленные
// руками. Каждое число считается здесь же, из многообразия:
//   замкнутая прямая  — у тетраэдрических домов это ось тетраспирали Бурдейка–Коксетера (5, 8 и 30 комнат),
//                       у 24- и 120-ячейника — прямая из середины комнаты через середину грани (6 и 10 комнат);
//   окружность и треугольник у ребра — в развёртке комнат вокруг ребра: полный угол k·α вместо 360°;
//   стрелка-гироскоп  — у ребра, которое обходится пешком через пороги; поворот = недостаток 2π − k·α;
//   столбы            — у ребра; двойные изображения ищутся пучком лучей (§6.3 плана);
//   сфера у вершины   — оболочки во всех комнатах при вершине, площадь = r²·Σ телесных углов;
//   меридианы         — только там, где у дома есть полюса (ориентация «ячейка вверх»).
// Где нить упирается в стену, Архитектор прорезает для неё окно (круг 0,3 м) — кроме пола стоячей комнаты.
import { exitFace, crossFace, peakLocal, toGlobal, geodesic } from './manifold.js';
import { dot, sub, add, scale, norm, normalize, axpy, lerp, identity, matMul, matVec, inverse, maxAbsDiff } from './vecn.js';
import { passOpenings, disc } from './openings.js';
import { traceHouse } from './trace.js';

const projOut = (v, n) => axpy(v, -dot(v, n), n);
const UP = [0, 1, 0];
const PALETTE = ['#ffcf5a', '#ff8f6a', '#e46ac4', '#8f7bff', '#5ad1ff'];

// ── развёртка вокруг ребра ──
// Ячейки вокруг пика по кругу; в каждой — плоскость, перпендикулярная ребру в точке s (0…1 вдоль ребра),
// полярный угол от грани входа к грани выхода. Полный угол — k·α.
export function wedge(H, pi, s = 0.5, startCell = -1) {
  const M = H.M, seq0 = M.peakCycles[pi].seq, k = seq0.length;
  const j0 = Math.max(0, seq0.findIndex((q) => q.cell === startCell));
  const seq = [...seq0.slice(j0), ...seq0.slice(0, j0)];
  let theta = 0;
  const parts = seq.map(({ cell, face }, j) => {
    const prev = seq[(j + k - 1) % k];
    const entry = M.cells[prev.cell].faces[prev.face].back;
    const [e0, e1] = peakLocal(M, cell, pi);
    const e = normalize(sub(e1, e0)), center = lerp(e0, e1, s);
    const m1 = M.cells[cell].faces[entry].m, m2 = M.cells[cell].faces[face].m;
    const d1 = normalize(projOut(projOut(scale(m2, -1), e), m1));
    const d2 = normalize(projOut(projOut(scale(m1, -1), e), m2));
    const alpha = Math.acos(Math.max(-1, Math.min(1, dot(d1, d2))));
    const perp = normalize(projOut(d2, d1));
    const p = { cell, entry, exit: face, e, e0, e1, center, d1, perp, alpha, t0: theta };
    theta += alpha;
    return p;
  });
  const total = theta;
  const partAt = (th) => { th = ((th % total) + total) % total; let j = parts.findIndex((q) => th < q.t0 + q.alpha - 1e-12); if (j < 0) j = k - 1; return [parts[j], th - parts[j].t0]; };
  const at = (th, rho) => { const [q, a] = partAt(th); return { cell: q.cell, p: add(q.center, add(scale(q.d1, rho * Math.cos(a)), scale(q.perp, rho * Math.sin(a)))) }; };
  return { pi, k, parts, total, deficit: 2 * Math.PI - total, at, partAt };
}

const insideBy = (c, p, m) => c.faces.every((f) => dot(f.m, p) <= f.h - m);

// ── поиск замкнутых прямых ──
function axisOf(R) {
  const a = [R[2][1] - R[1][2], R[0][2] - R[2][0], R[1][0] - R[0][1]];
  if (norm(a) > 1e-9) return normalize(a);
  const P = R.map((r, i) => r.map((x, j) => x + (i === j ? 1 : 0)));
  const cols = [0, 1, 2].map((j) => P.map((r) => r[j])).sort((x, y) => norm(y) - norm(x));
  return norm(cols[0]) > 1e-9 ? normalize(cols[0]) : null;
}
// По последовательности граней выхода: прямая, которая после обхода возвращается в себя (если есть).
function closeBySeq(H, c0, seq) {
  const M = H.M;
  let cell = c0, A = identity(3), b = [0, 0, 0];
  for (const fi of seq) { const f = M.cells[cell].faces[fi]; A = matMul(f.A, A); b = add(matVec(f.A, b), f.b); cell = f.nb; }
  if (cell !== c0) return null;
  const isI = maxAbsDiff(A, identity(3)) < 1e-9;
  let v = isI ? (norm(b) > 1e-9 ? normalize(b) : null) : axisOf(A);
  if (!v) return null;
  // T(x) = A x + b; замкнутость: T(p + L v) = p, A v = v  ⇒  (I − A) p = b + L v, L = −b·v
  let L = -dot(b, v);
  if (L < 0) { v = scale(v, -1); L = -L; }
  if (L < 1e-6) return null;
  const IA = A.map((r, i) => r.map((x, j) => (i === j ? 1 : 0) - x + v[i] * v[j]));
  const x0 = matVec(inverse(IA), axpy(b, L, v));
  return { seq, v, p: axpy(x0, -dot(x0, v), v), L };
}
// Проверка трассировкой: та же последовательность граней и возврат с тем же направлением.
function traceClosed(H, c0, g) {
  const M = H.M;
  if (!insideBy(M.cells[c0], g.p, 0.02)) return null;
  let cell = c0, p = g.p, v = g.v, s = 0, entry = -1, minEdge = Infinity;
  const segs = [], cross = [];
  for (const want of g.seq) {
    const { t, face } = exitFace(M.cells[cell], p, v, entry);
    if (face !== want) return null;
    const q = axpy(p, t, v);
    for (const [k, f] of M.cells[cell].faces.entries()) if (k !== face) minEdge = Math.min(minEdge, f.h - dot(f.m, q));
    segs.push({ cell, a: p, b: q, s0: s, s1: s + t });
    cross.push({ cell, face, q });
    s += t;
    const x = crossFace(M, cell, face, q, [v]); cell = x.cell; p = x.p; v = x.vecs[0]; entry = x.entry;
  }
  // вошли обратно в c0 — до исходной точки по той же прямой
  const back = dot(sub(g.p, p), v);
  const err = norm(axpy(sub(g.p, p), -back, v)) + norm(sub(v, g.v));
  if (cell !== c0 || back < -1e-9 || err > 1e-7 || minEdge < 0.05) return null;
  if (back > 1e-9) segs.push({ cell, a: p, b: g.p, s0: s, s1: s + back });
  return { ...g, L: s + back, segs, cross, minEdge, err };
}
// Тетраспираль: из ячейки c0 с порядком вершин order — выход через грань против самой старой вершины.
function helixSeq(H, c0, order, maxN = 64) {
  const M = H.M, P = M.P;
  let cell = c0, q = order.slice();
  const seq = [];
  for (let n = 0; n < maxN; n++) {
    const fi = M.cells[cell].faces.findIndex((f) => !f.vertIds.includes(q[0]));
    if (fi < 0) return null;
    seq.push(fi);
    const f = M.cells[cell].faces[fi], nb = f.nb;
    q = [...q.slice(1), P.cells[nb].verts.find((v) => !f.vertIds.includes(v))];
    cell = nb;
    if (cell === c0 && q.join() === order.join()) return seq;
  }
  return null;
}
// Прямая из середины ячейки через середину грани fi — до возврата.
function centerSeq(H, c0, fi, maxN = 40) {
  const M = H.M;
  let cell = c0, p = [0, 0, 0], v = normalize(M.cells[c0].faces[fi].center), entry = -1;
  const seq = [];
  for (let n = 0; n < maxN; n++) {
    const { t, face } = exitFace(M.cells[cell], p, v, entry);
    seq.push(face);
    const x = crossFace(M, cell, face, axpy(p, t, v), [v]);
    cell = x.cell; p = x.p; v = x.vecs[0]; entry = x.entry;
    if (cell === c0) return seq;
  }
  return null;
}
const perms = (a) => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])));

export function findClosedLine(H, starts) {
  const M = H.M, tet = M.cells[0].faces.length === 4;
  let best = null;
  for (const c0 of starts) {
    const seqs = tet ? perms(M.P.cells[c0].verts).map((o) => helixSeq(H, c0, o)) : M.cells[c0].faces.map((_, fi) => centerSeq(H, c0, fi));
    for (const seq of seqs) {
      if (!seq) continue;
      const g0 = closeBySeq(H, c0, seq), g = g0 && traceClosed(H, c0, g0);
      if (!g) continue;
      g.pass = g.cross.filter((x) => passOpenings(M.cells[x.cell].faces[x.face].openings, toGlobal(M, x.cell, x.q), 0.05)).length;
      g.floorBlocked = g.cross.filter((x) => !passOpenings(M.cells[x.cell].faces[x.face].openings, toGlobal(M, x.cell, x.q), 0.05) && H.rooms[x.cell].stand && H.rooms[x.cell].floor === x.face).length;
      g.tilt = Math.abs(dot(g.v, UP));
      g.c0 = c0;
      const score = (x) => -x.floorBlocked * 100 + x.pass * 3 - x.tilt;
      if (!best || score(g) > score(best) + 1e-9) best = g;
    }
    if (best && best.pass === best.seq.length && best.tilt < 0.35) break;
  }
  return best;
}

// Телесный угол ячейки при вершине vi: Σ двугранных углов между соседними гранями при вершине − (n − 2)π.
function solidAngle(M, ci, vi) {
  const fs = M.cells[ci].faces.filter((f) => f.vertIds.includes(vi));
  let sum = 0;
  for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) {
    const common = fs[i].vertIds.filter((v) => fs[j].vertIds.includes(v));
    if (common.length >= 2) sum += Math.PI - Math.acos(Math.max(-1, Math.min(1, dot(fs[i].m, fs[j].m))));
  }
  return sum - (fs.length - 2) * Math.PI;
}

// Точки обзора у ребра и поиск двух изображений столба (в house — с проёмами или без стен).
function scanViews(H, house, pi, ci, sc) {
  const M = H.M, rooms = H.rooms, N = 720;
  let double = null, view = null;
    const SS = [0.5, 0.35, 0.65], FR = [0.5, 0.25, 0.75], RH = [1.2, 0.7, 1.8, 2.4];
    outer: for (const s of SS) {
      const Ws = wedge(H, pi, s, ci);
      for (let j = 0; j < Ws.k; j++) for (const fr of FR) for (const rho of RH) {
        const part = Ws.parts[j], th = fr * part.alpha;
        let eye = add(part.center, add(scale(part.d1, rho * Math.cos(th)), scale(part.perp, rho * Math.sin(th))));
        // в стоячей комнате смотреть можно только с высоты глаз над полом
        const rm = rooms[part.cell];
        if (rm.stand) {
          const fl = M.cells[part.cell].faces[rm.floor], ky = dot(fl.m, UP), foot = axpy(eye, -(dot(fl.m, eye) - fl.h) / ky, UP);
          if (rm.floorHatch && norm(sub(foot, rm.floorHatch.c)) < rm.floorHatch.r + 0.4) continue;   // не над люком
          eye = axpy(foot, 1.6, UP);
        }
        else if (rm.slippery) continue;
        if (!insideBy(M.cells[part.cell], eye, 0.2)) continue;
        // точка обзора на случай, если двойного изображения нет: в соседней комнате у ребра, лицом к ребру
        if (!view && j > 0 && rm.stand) view = { cell: part.cell, p: eye, look: normalize(projOut(sub(part.center, eye), UP)) };
        const seen = new Map();
        for (let k = 0; k < N; k++) {
          const a = (2 * Math.PI * k) / N, v = add(scale(part.d1, Math.cos(a)), scale(part.perp, Math.sin(a)));
          const rr = traceHouse(house, sc, part.cell, eye, v, { maxCross: Ws.k + 1 }); // пути вокруг ребра: не длиннее полного обхода
          if (rr && rr.kind === 'cap' && !seen.has(rr.crossings)) seen.set(rr.crossings, a);
        }
        if (seen.size >= 2) {
          const a0 = [...seen.values()][0];
          double = { cell: part.cell, p: eye, count: seen.size, crossings: [...seen.keys()], height: rm.stand ? 1.6 : null, look: add(scale(part.d1, Math.cos(a0)), scale(part.perp, Math.sin(a0))) };
          break outer;
        }
      }
    }
  return { double, view };
}

export function buildHouseInstruments(H) {
  const M = H.M, rooms = H.rooms;
  const caps = [], spheres = [], labels = [], info = { at: {} };
  const cap = (cell, a, b, r, color, inst) => caps.push({ cell, a, b, r, color, inst });
  const label = (cell, p, text, inst) => labels.push({ cell, p, text, inst });
  const used = new Set();
  const standAll = rooms.some((r) => r.stand);
  const ok = (ci) => (standAll ? rooms[ci].stand : true);
  const layerSum = (pi) => M.P.peaks[pi].cells.reduce((s, c) => s + rooms[c].layer, 0) / M.P.peaks[pi].cells.length;
  const vertical = (pi) => { const [e0, e1] = peakLocal(M, M.P.peaks[pi].cells[0], pi); return Math.abs(normalize(sub(e1, e0))[1]); };
  // свободное место у ребра: окружность радиуса r внутри всех его ячеек, мимо люка в полу
  const fitR = (W, r0, margin = 0.08) => {
    for (let r = r0; r > 0.25; r -= 0.05) {
      let fine = true;
      for (let th = 0; th < W.total && fine; th += W.total / 48) {
        const q = W.at(th, r), [part] = W.partAt(th);
        // грани у самого ребра (вход и выход) кольцо пересекает — это и есть его путь в соседнюю комнату
        if (!M.cells[q.cell].faces.every((f, i) => i === part.entry || i === part.exit || dot(f.m, q.p) <= f.h - margin)) fine = false;
      }
      if (fine) return r;
    }
    return 0;
  };
  const pickPeak = (pred, rWant) => {
    let best = null;
    M.P.peaks.forEach((pk, pi) => {
      if (used.has(pi) || !pred(pi)) return;
      for (const host of pk.cells) {
        if (!ok(host)) continue;                                        // прибор стоит в стоячей комнате
        const W = wedge(H, pi, 0.5, host), r = fitR(W, rWant);
        if (r < 0.45) continue;
        const sc = -layerSum(pi) * 2 + vertical(pi) + r + 3 * pk.cells.filter(ok).length / pk.cells.length;
        if (!best || sc > best.sc) best = { pi, W, r, sc };
      }
    });
    if (best) {
      used.add(best.pi);
      // в больших домах приборы разводятся по разным углам: соседние рёбра тоже заняты
      if (rooms.length > 24) for (const q of M.P.peaks.keys()) if (M.P.peaks[q].verts.some((v) => M.P.peaks[best.pi].verts.includes(v))) used.add(q);
    }
    return best;
  };

  // 1. Замкнутая прямая
  {
    const starts = rooms.map((r, i) => i).filter(ok).sort((a, b) => rooms[a].layer - rooms[b].layer).slice(0, 40);
    const g = findClosedLine(H, starts.length ? starts : [0]);
    if (g) {
      // окна для нити там, где она упирается в стену (не в пол стоячей комнаты)
      let cut = 0;
      for (const x of g.cross) {
        const f = M.cells[x.cell].faces[x.face], X = toGlobal(M, x.cell, x.q);
        if (passOpenings(f.openings, X, 0.05) || f.openings.length >= 2) continue;
        if (rooms[x.cell].stand && rooms[x.cell].floor === x.face) continue;
        const nb = M.cells[f.nb].faces[f.back];
        if (rooms[f.nb].stand && rooms[f.nb].floor === f.back) continue;
        f.openings.push(disc(X, 0.3)); if (nb.openings !== f.openings) nb.openings.push(disc(X, 0.3));
        if (f.kind === 'wall') { f.kind = 'window'; nb.kind = 'window'; }
        cut++;
      }
      for (const s of g.segs) cap(s.cell, s.a, s.b, 0.012, '#f3d27a', 'line');
      g.segs.slice(0, g.seq.length).forEach((s, i) => {
        const mid = lerp(s.a, s.b, 0.5);
        spheres.push({ cell: s.cell, c: mid, r: 0.05, color: '#fff1c0', inst: 'line', solid: true });
        label(s.cell, add(mid, [0, 0.14, 0]), String(i + 1), 'line');
      });
      const roomsOn = g.segs.map((s) => s.cell);
      info.line = { length: g.L, rooms: [...new Set(roomsOn)], roomsCount: g.seq.length, closed: true, kind: M.cells[0].faces.length === 4 ? 'helix' : 'center', cut, perRoom: g.L / g.seq.length, edge: M.P.edgeLen || H.edge, start: g.c0, err: g.err };
      info.at.line = g.c0;
    }
  }

  // 2. Окружность у ребра и мерная лента
  {
    const b = pickPeak(() => true, 1.2);
    if (b) {
      const { W, r, pi } = b;
      let len = 0;
      for (const q of W.parts) {
        const n = 10;
        for (let i = 0; i < n; i++) {
          const a0 = (q.alpha * i) / n, a1 = (q.alpha * (i + 1)) / n;
          const P0 = add(q.center, add(scale(q.d1, r * Math.cos(a0)), scale(q.perp, r * Math.sin(a0))));
          const P1 = add(q.center, add(scale(q.d1, r * Math.cos(a1)), scale(q.perp, r * Math.sin(a1))));
          cap(q.cell, P0, P1, 0.02, '#9fb6ff', 'ring');
        }
        len += r * q.alpha;
        cap(q.cell, q.e0, q.e1, 0.015, '#6f86d8', 'ring');
      }
      const q0 = W.parts[0], mid = W.at(q0.alpha / 2, r);
      label(mid.cell, add(mid.p, [0, 0.18, 0]), 'L = ' + len.toFixed(2).replace('.', ',') + ' м', 'ring');
      // лента 2πr: по прямой из точки кольца по касательной — короче? длиннее? (геодезическая, без проёмов)
      {
        const L2 = 2 * Math.PI * r, P = W.at(0.02, r), tan = normalize(W.parts[0].perp);
        const tape = geodesic(M, P.cell, axpy(P.p, -0.05, normalize(sub(P.p, W.parts[0].center))), tan, L2);
        for (const s of tape) cap(s.cell, s.a, s.b, 0.02, '#e9e2c8', 'ring');
        const end = tape[tape.length - 1];
        spheres.push({ cell: end.cell, c: end.b, r: 0.06, color: '#9fb6ff', inst: 'ring', solid: true });
        label(end.cell, add(end.b, [0, 0.18, 0]), '2πr = ' + L2.toFixed(2).replace('.', ','), 'ring');
      }
      info.ring = { r, length: len, angle: W.total, flat: 2 * Math.PI * r, peak: pi, k: W.k, alpha: W.total / W.k, cell: q0.cell };
      info.at.ring = q0.cell;
    }
  }

  // 3. Треугольник у ребра: три вершины в развёртке через треть полного угла, стороны — прямые развёртки
  {
    const b = pickPeak(() => true, 1.6);
    if (b) {
      const { W, pi } = b, d = b.r * 0.95;
      const th = [0, 1, 2, 3].map((i) => W.parts[0].alpha / 2 + (i * W.total) / 3);
      const P = th.map((t) => [d * Math.cos(t), d * Math.sin(t)]);
      const sides = [];
      for (let i = 0; i < 3; i++) {
        // хорда P_i → P_{i+1} в развёртке; разрезаем на границах ячеек (лучи под углами t0 частей)
        const A = P[i], B = P[i + 1], D = [B[0] - A[0], B[1] - A[1]];
        const cuts = [0, 1];
        for (const q of W.parts) for (let w = 0; w < 2; w++) {
          const ang = q.t0 + w * W.total + 0;
          const u = [Math.cos(ang), Math.sin(ang)], den = D[0] * u[1] - D[1] * u[0];
          if (Math.abs(den) < 1e-12) continue;
          const t = -(A[0] * u[1] - A[1] * u[0]) / den;
          const X = [A[0] + t * D[0], A[1] + t * D[1]];
          if (t > 1e-9 && t < 1 - 1e-9 && X[0] * u[0] + X[1] * u[1] > 0) cuts.push(t);
        }
        cuts.sort((x, y) => x - y);
        const pt = (t) => { const X = [A[0] + t * D[0], A[1] + t * D[1]]; let a = Math.atan2(X[1], X[0]); while (a < th[i] - 1e-9) a += 2 * Math.PI; return { a, rho: Math.hypot(X[0], X[1]) }; };
        for (let k = 0; k < cuts.length - 1; k++) {
          const tm = (cuts[k] + cuts[k + 1]) / 2, [part] = W.partAt(pt(tm).a);
          const loc = (t) => { const { a, rho } = pt(t); const aa = a - part.t0 - Math.round((a - part.t0 - part.alpha / 2) / W.total) * W.total; return add(part.center, add(scale(part.d1, rho * Math.cos(aa)), scale(part.perp, rho * Math.sin(aa)))); };
          cap(part.cell, loc(cuts[k]), loc(cuts[k + 1]), 0.016, '#9fe0b0', 'tri');
        }
        sides.push(Math.hypot(D[0], D[1]));
      }
      // углы при вершинах — в развёртке: между хордами к соседям (сосед «назад» повёрнут на полный угол)
      const rot = (X, a) => [X[0] * Math.cos(a) - X[1] * Math.sin(a), X[0] * Math.sin(a) + X[1] * Math.cos(a)];
      const angles = [0, 1, 2].map((i) => {
        const Pi = P[i], Pn = P[i + 1], Pp = i === 0 ? rot(P[2], -W.total) : P[i - 1];
        const u = [Pn[0] - Pi[0], Pn[1] - Pi[1]], w = [Pp[0] - Pi[0], Pp[1] - Pi[1]];
        return Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1]) / (Math.hypot(...u) * Math.hypot(...w)))));
      });
      angles.forEach((a, i) => { const q = W.at(th[i], d); spheres.push({ cell: q.cell, c: q.p, r: 0.05, color: '#d8ffe4', inst: 'tri', solid: true }); label(q.cell, add(q.p, [0, 0.2, 0]), (a * 180 / Math.PI).toFixed(1).replace('.', ',') + '°', 'tri'); });
      info.tri = { angles, sum: angles.reduce((s, a) => s + a, 0), sides, peak: pi, k: W.k, cell: W.parts[0].cell };
      info.at.tri = W.parts[0].cell;
    }
  }

  // 4. Стрелка-гироскоп: ребро, вокруг которого комнаты соединены порогами — обход пешком
  {
    const doorCycle = (pi) => M.peakCycles[pi].seq.every(({ cell, face }) => M.cells[cell].faces[face].kind === 'door' && rooms[cell].stand);
    let b = pickPeak(doorCycle, 0.6);
    if (!b) { // без порогов — хотя бы в стоячей комнате у любого ребра (обход тогда через люки и лестницы)
      b = pickPeak(() => true, 0.6); if (b) b.noDoors = true;
    }
    if (b) {
      const { W, pi } = b, q = W.parts[0], ci = q.cell, r = rooms[ci];
      // место подставки: на полу, между ребром и серединой пола, мимо люка
      const fl = M.cells[ci].faces[r.floor];
      const onFloor = (p) => axpy(p, -(dot(fl.m, p) - fl.h) / dot(fl.m, UP), UP);
      let base = null, bestD = Infinity;
      const vs = fl.verts;
      for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12 - i; j++) {
        // точки треугольников веера пола (барицентрически)
        for (let k = 0; k < vs.length; k++) {
          const P0 = fl.center, P1 = vs[k], P2 = vs[(k + 1) % vs.length];
          const P = onFloor(add(scale(P0, 1 - (i + j) / 12), add(scale(P1, i / 12), scale(P2, j / 12))));
          if (r.floorHatch && norm(sub(P, r.floorHatch.c)) < r.floorHatch.r + 0.55) continue;
          if (!insideBy(M.cells[ci], axpy(P, 0.5, UP), 0.4) || !insideBy(M.cells[ci], axpy(P, 1.2, UP), 0.15)) continue;
          const d = norm(sub(P, onFloor(q.center)));
          if (d < bestD) { bestD = d; base = P; }
        }
      }
      if (base) {
        const top = axpy(base, 1.0, UP);
        cap(ci, base, top, 0.05, '#7a5a40', 'gyro');
        spheres.push({ cell: ci, c: top, r: 0.07, color: '#e0c080', inst: 'gyro', solid: true });
        info.gyro = { cell: ci, pos: add(top, [0, 0.12, 0]), dir: normalize(projOut(q.d1, UP)), stand: base, peak: pi, k: W.k, expected: M.peakCycles[pi].angle, deficit: W.deficit, rooms: M.peakCycles[pi].seq.map((s) => s.cell), doors: !b.noDoors };
        info.at.gyro = ci;
      }
    }
  }

  // 5. Столбы у ребра и поиск двойных изображений: перебираются рёбра-кандидаты, пока одно не покажет столб дважды
  {
    const cands = [];
    M.P.peaks.forEach((pk, pi) => {
      if (used.has(pi)) return;
      for (const host of pk.cells) {
        if (!ok(host)) continue;
        const W = wedge(H, pi, 0.5, host), r = fitR(W, 1.3);
        if (r < 0.45) continue;
        cands.push({ pi, W, r, sc: -layerSum(pi) * 2 + vertical(pi) + r + 3 * pk.cells.filter(ok).length / pk.cells.length });
      }
    });
    cands.sort((x, y) => y.sc - x.sc);
    const place = (b) => {
      const { W, pi } = b, q = W.parts[0], ci = q.cell, r = rooms[ci];
      const cs = [], pos = [];
      [[0.2, 0.75], [0.4, 0.95], [0.6, 1.1], [0.8, 0.95]].forEach(([fr, rr], i) => {
        const rho = Math.min(rr, b.r);
        const P = add(q.center, add(scale(q.d1, rho * Math.cos(fr * q.alpha)), scale(q.perp, rho * Math.sin(fr * q.alpha))));
        // вертикаль через P: от грани снизу до грани сверху
        let lo = -Infinity, hi = Infinity;
        for (const f of M.cells[ci].faces) { const ky = dot(f.m, UP); if (Math.abs(ky) < 1e-9) continue; const lam = (f.h - dot(f.m, P)) / ky; if (ky > 0) hi = Math.min(hi, lam); else lo = Math.max(lo, lam); }
        if (!(hi > lo) || hi - lo < 1) return;
        const a = axpy(P, lo, UP), bb = axpy(P, hi, UP);
        if (r.floorHatch && norm(sub(a, r.floorHatch.c)) < r.floorHatch.r + 0.3) return;
        cs.push({ cell: ci, a, b: bb, r: 0.09, color: PALETTE[i], inst: 'cols' });
        pos.push(a);
      });
      if (!cs.length) return null;
      // свет от столба обходит ребро с двух сторон и приходит разным числом переходов; точки обзора — у ребра,
      // лучи — в плоскости, перпендикулярной ребру (там и идёт обход)
      const sc = { caps: M.cells.map(() => []), sph: M.cells.map(() => []) };
      sc.caps[ci].push({ ...cs[Math.floor(cs.length / 2)], id: 0 });
      const { double, view } = scanViews(H, H, pi, ci, sc);
      return { cs, pos, double, view, b, ci };
    };
    let res = null, tried = 0;
    for (const b of cands.slice(0, rooms.length > 24 ? 4 : 10)) {
      const r = place(b); if (!r) continue; tried++;
      if (!res) res = r;
      if (r.double) { res = r; break; }
    }
    if (res && !res.double) {
      // §6.3: двух изображений сквозь проёмы нет — найдём точку, где их два геометрически (в доме без стен),
      // чтобы «лучи к столбам» показали оба пути и стену, в которую упирается один из них
      const cells = M.cells.map((c, i) => ({ ...c, faces: c.faces.map((f) => ({ ...f, openings: [disc(toGlobal(M, i, f.center), 1e4)] })) }));
      const ghost = { ...H, M: { ...M, cells } };
      const sc = { caps: M.cells.map(() => []), sph: M.cells.map(() => []) };
      sc.caps[res.ci].push({ ...res.cs[Math.floor(res.cs.length / 2)], id: 0 });
      const g = scanViews(H, ghost, res.b.pi, res.ci, sc);
      if (g.double) res.view = { cell: g.double.cell, p: g.double.p, look: g.double.look, ghost: g.double.crossings };
    }
    if (res) {
      caps.push(...res.cs);
      used.add(res.b.pi);
      const { W, pi } = res.b;
      info.cols = { peak: pi, pos: res.pos, palette: PALETTE, cell: res.ci, k: W.k, deficit: W.deficit, double: res.double, view: res.view, tried, spread: Math.PI - W.deficit };
      info.at.cols = res.ci;
    }
  }

  // 6. Сфера у вершины
  {
    let best = null;
    M.P.verts.forEach((_, vi) => {
      const ids = M.P.cells.map((c, i) => (c.verts.includes(vi) ? i : -1)).filter((i) => i >= 0);
      const nStand = ids.filter(ok).length;
      if (!nStand) return;
      const sc = nStand / ids.length * 10 - ids.reduce((s, c) => s + rooms[c].layer, 0) / ids.length;
      if (!best || sc > best.sc) best = { vi, ids, sc };
    });
    if (best) {
      const { vi, ids } = best;
      let r = 1.5;
      for (const ci of ids) {
        const c = M.cells[ci], loc = matVec(c.B, sub(M.V[vi], c.o));
        for (const f of c.faces) if (!f.vertIds.includes(vi)) r = Math.min(r, 0.8 * (f.h - dot(f.m, loc)));
      }
      let solid = 0;
      const host = ids.find(ok) ?? ids[0];
      for (const ci of ids) {
        const c = M.cells[ci], loc = matVec(c.B, sub(M.V[vi], c.o));
        spheres.push({ cell: ci, c: loc, r, color: '#c9d2ff', inst: 'sphere', shell: true });
        solid += solidAngle(M, ci, vi);
      }
      { const c = M.cells[host], loc = matVec(c.B, sub(M.V[vi], c.o)); label(host, axpy(loc, r + 0.15, normalize(scale(loc, -1))), 'S = ' + (solid * r * r).toFixed(2).replace('.', ',') + ' м²', 'sphere'); }
      info.sphere = { r, cells: ids, area: solid * r * r, flat: 4 * Math.PI * r * r, vertex: vi, fraction: solid / (4 * Math.PI), cell: host };
      info.at.sphere = host;
    }
  }

  // 7. Полюса и меридианы — если верх и низ дома заняты одной комнатой каждый
  {
    const layers = Math.max(...rooms.map((r) => r.layer));
    const top = rooms.filter((r) => r.layer === 0), bot = rooms.filter((r) => r.layer === layers);
    if (top.length === 1 && bot.length === 1 && M.cells[0].faces.length !== 4) {
      const t = rooms.indexOf(top[0]), btm = rooms.indexOf(bot[0]);
      const n = info.line && info.line.kind === 'center' ? info.line.roomsCount : 0;
      const inr = norm(M.cells[t].faces[0].center);
      const L = n ? n * inr : 0;
      const lens = [];
      if (L) for (const f of M.cells[t].faces) {
        const segs = geodesic(M, t, [0, 0, 0], f.center, L);
        for (const s of segs) cap(s.cell, s.a, s.b, 0.014, '#e8f6ff', 'meridian');
        const end = segs[segs.length - 1];
        lens.push({ len: end.s1, endCell: end.cell, end: end.b });
      }
      spheres.push({ cell: t, c: [0, 0, 0], r: 0.1, color: '#ffffff', inst: 'meridian', solid: true });
      spheres.push({ cell: btm, c: [0, 0, 0], r: 0.1, color: '#ffffff', inst: 'meridian', solid: true });
      if (lens.length) { label(t, [0, 0.3, 0], lens.length + ' прямых по ' + lens[0].len.toFixed(1).replace('.', ',') + ' м', 'meridian'); label(btm, [0, 0.3, 0], 'все ' + lens.length + ' — здесь', 'meridian'); }
      info.meridian = { lens, meet: lens.length > 0 && lens.every((l) => l.endCell === btm && norm(l.end) < 1e-6), from: t, to: btm };
      info.at.meridian = t;
    }
  }
  return { caps: [...caps, ...H.fixtures], spheres, labels, info };
}

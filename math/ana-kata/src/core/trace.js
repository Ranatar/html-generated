// Процессорный трассировщик дома — эталон для шейдера и выбор «что под курсором».
// Тот же алгоритм, что в шейдере: луч идёт по ячейке до ближайшей грани или примитива; в проёме переносится склейкой.
import { dot, sub, add, scale, axpy, normalize } from './vecn.js';
import { exitFace, crossFace, toGlobal } from './manifold.js';
import { passable } from './rooms.js';

export function rayCapsule(ro, rd, pa, pb, r) {
  const ba = sub(pb, pa), oa = sub(ro, pa);
  const baba = dot(ba, ba), bard = dot(ba, rd), baoa = dot(ba, oa), rdoa = dot(rd, oa), oaoa = dot(oa, oa);
  const a = baba - bard * bard;
  let b = baba * rdoa - baoa * bard;
  let c = baba * oaoa - baoa * baoa - r * r * baba;
  let h = b * b - a * c;
  if (h >= 0 && Math.abs(a) > 1e-12) {
    const t = (-b - Math.sqrt(h)) / a;
    const y = baoa + t * bard;
    if (y > 0 && y < baba) return t;
    const oc = y <= 0 ? oa : sub(ro, pb);
    b = dot(rd, oc); c = dot(oc, oc) - r * r; h = b * b - c;
    if (h > 0) return -b - Math.sqrt(h);
  } else if (Math.abs(a) <= 1e-12) {
    // луч вдоль оси капсулы: проверка торцевых сфер
    let best = -1;
    for (const q of [pa, pb]) { const o = sub(ro, q); const bb = dot(rd, o), cc = dot(o, o) - r * r, hh = bb * bb - cc; if (hh > 0) { const t = -bb - Math.sqrt(hh); if (t > 0 && (best < 0 || t < best)) best = t; } }
    return best;
  }
  return -1;
}
// Пересечения луча со сферой: [t0, t1] или null.
export function raySphere(ro, rd, c, r) {
  const oc = sub(ro, c);
  const b = dot(oc, rd), cc = dot(oc, oc) - r * r, h = b * b - cc;
  if (h < 0) return null;
  const s = Math.sqrt(h);
  return [-b - s, -b + s];
}

// Сцена для трассировки: примитивы по ячейкам.
export function sceneByCell(H, inst) {
  const nC = H.M.cells.length;
  const caps = Array.from({ length: nC }, () => []), sph = Array.from({ length: nC }, () => []);
  inst.caps.forEach((c, i) => caps[c.cell].push({ ...c, id: i }));
  inst.spheres.forEach((s, i) => sph[s.cell].push({ ...s, id: i }));
  return { caps, sph };
}

/**
 * Трасса луча. avatar = {cell, feet, up, r} — тело посетителя (видно, только если луч уже прошёл ≥ minAvatar).
 * Возвращает {kind:'wall'|'cap'|'sphere'|'avatar'|'far', cell, face, id, crossings, t, shells:[{cell,id,t}], p, X}.
 */
export function traceHouse(H, scene, ci, p, v, opts = {}) {
  const maxCross = opts.maxCross ?? 32, mask = opts.mask, minAv = opts.minAvatar ?? 0.6;
  v = normalize(v);
  let cell = ci, entry = -1, total = 0;
  const shells = [];
  for (let cross = 0; cross <= maxCross; cross++) {
    const c = H.M.cells[cell];
    const ex = exitFace(c, p, v, entry);
    let tHit = ex.t, hit = null;
    for (const cp of scene.caps[cell]) {
      if (mask && !mask(cp.inst)) continue;
      const t = rayCapsule(p, v, cp.a, cp.b, cp.r);
      if (t > 1e-6 && t < tHit) { tHit = t; hit = { kind: 'cap', id: cp.id }; }
    }
    for (const s of scene.sph[cell]) {
      if (mask && !mask(s.inst)) continue;
      const tt = raySphere(p, v, s.c, s.r);
      if (!tt) continue;
      if (s.shell) { for (const t of tt) if (t > 1e-6 && t < ex.t) shells.push({ cell, id: s.id, t: total + t }); continue; }
      if (tt[0] > 1e-6 && tt[0] < tHit) { tHit = tt[0]; hit = { kind: 'sphere', id: s.id }; }
    }
    const av = opts.avatar;
    if (av && av.cell === cell) {
      const head = add(av.feet, scale(av.up, 1.7)), sh = add(av.feet, scale(av.up, 1.4));
      for (const [a, b, r] of [[add(av.feet, scale(av.up, 0.25)), sh, 0.25], [head, head, 0.14]]) {
        const t = rayCapsule(p, v, a, b, r);
        if (t > 1e-6 && t < tHit && total + t > minAv) { tHit = t; hit = { kind: 'avatar', id: -1 }; }
      }
    }
    const q = axpy(p, tHit, v);
    if (hit) return { ...hit, cell, crossings: cross, t: total + tHit, shells: shells.filter((s) => s.t < total + tHit), p: q, X: toGlobal(H.M, cell, q) };
    total += ex.t;
    if (ex.face < 0) return { kind: 'far', cell, crossings: cross, t: total, shells, p: q };
    if (!passable(H, cell, ex.face, q) || cross === maxCross) {
      return { kind: cross === maxCross ? 'far' : 'wall', cell, face: ex.face, crossings: cross, t: total, shells, p: q, X: toGlobal(H.M, cell, q) };
    }
    const x = crossFace(H.M, cell, ex.face, q, [v]);
    cell = x.cell; p = x.p; v = x.vecs[0]; entry = x.entry;
  }
  return null;
}

// Луч камеры через пиксель (u, w ∈ [−1, 1]).
export function cameraRay(cam, u, w) {
  const tf = Math.tan(cam.fov / 2);
  return normalize(add(cam.fwd, add(scale(cam.right, u * tf * cam.aspect), scale(cam.up, w * tf))));
}
export { sub };

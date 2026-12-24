// Луч по сетке дома (Мёллер — Трумбор) с сеткой 0,5 м по плану: опоры мест дворца (dev/anchors.mjs) и их проверка в тестах.
/** caster(batches) → cast(o, v, max, minArea): ближайшее пересечение { d, n, mat } или null. Стекло лучу не преграда. */
export function caster(batches) {
  const tris = [];
  for (const b of Object.values(batches)) {
    if (b.layer === 'glass') continue;
    const P = b.pos,
      I = b.idx;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3,
        c = I[i + 1] * 3,
        d = I[i + 2] * 3;
      tris.push([P[a], P[a + 1], P[a + 2], P[c], P[c + 1], P[c + 2], P[d], P[d + 1], P[d + 2], b.mat, b.zone]);
      const t = tris.at(-1),
        u = [t[3] - t[0], t[4] - t[1], t[5] - t[2]],
        w = [t[6] - t[0], t[7] - t[1], t[8] - t[2]];
      t.area = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
    }
  }
  /** Пересечение луча с треугольником (Мёллер — Трумбор): расстояние и нормаль. */
  function hit(o, v, t) {
    const e1 = [t[3] - t[0], t[4] - t[1], t[5] - t[2]],
      e2 = [t[6] - t[0], t[7] - t[1], t[8] - t[2]],
      p = [v[1] * e2[2] - v[2] * e2[1], v[2] * e2[0] - v[0] * e2[2], v[0] * e2[1] - v[1] * e2[0]],
      det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2];
    if (Math.abs(det) < 1e-9) return null;
    const s = [o[0] - t[0], o[1] - t[1], o[2] - t[2]],
      u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det;
    if (u < 0 || u > 1) return null;
    const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]],
      w = (v[0] * q[0] + v[1] * q[1] + v[2] * q[2]) / det;
    if (w < 0 || u + w > 1) return null;
    const d = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det;
    if (d < 1e-4) return null;
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]],
      l = Math.hypot(...n);
    return { d, n: n.map(x => x / l), mat: t[9] };
  }
  // сетка 0,5 м по плану, чтобы луч перебирал только свои клетки
  const CELL = 0.5,
    grid = new Map(),
    key = (i, k) => i * 100003 + k;
  tris.forEach((t, n) => {
    const i0 = Math.floor(Math.min(t[0], t[3], t[6]) / CELL),
      i1 = Math.floor(Math.max(t[0], t[3], t[6]) / CELL),
      k0 = Math.floor(Math.min(t[2], t[5], t[8]) / CELL),
      k1 = Math.floor(Math.max(t[2], t[5], t[8]) / CELL);
    if ((i1 - i0 + 1) * (k1 - k0 + 1) > 60000) return;
    for (let i = i0; i <= i1; i++)
      for (let k = k0; k <= k1; k++) {
        const g = grid.get(key(i, k));
        if (g) g.push(n);
        else grid.set(key(i, k), [n]);
      }
  });
  function cast(o, v, max, minArea = 0) {
    let best = null;
    const seen = new Set(),
      steps = Math.ceil(max / (CELL / 2)) + 1;
    for (let s = 0; s <= steps; s++) {
      const d = Math.min(max, (s * CELL) / 2),
        i = Math.floor((o[0] + v[0] * d) / CELL),
        k = Math.floor((o[2] + v[2] * d) / CELL);
      for (const n of grid.get(key(i, k)) || []) {
        if (seen.has(n)) continue;
        seen.add(n);
        const t = tris[n];
        if (minArea && t.area < minArea) continue;
        const h = hit(o, v, t);
        if (h && h.d <= max && (!best || h.d < best.d)) best = h;
      }
    }
    return best;
  }
  return cast;
}

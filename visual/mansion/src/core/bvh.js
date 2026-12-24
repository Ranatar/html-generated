// Простое дерево объёмов для лучей по треугольникам: нужно проверкам и выбору предметов.
export class Bvh {
  constructor(tris) {
    // tris: Float32Array по 9 чисел
    this.t = tris;
    const n = tris.length / 9,
      c = (this.c = new Float32Array(n * 3)),
      id = (this.id = new Uint32Array(n).map((_, i) => i));
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) c[i * 3 + k] = (tris[i * 9 + k] + tris[i * 9 + 3 + k] + tris[i * 9 + 6 + k]) / 3;
    this.nodes = [];
    this.split(0, n);
    void id;
  }
  split(a, b) {
    const t = this.t,
      lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9],
      cl = [1e9, 1e9, 1e9],
      ch = [-1e9, -1e9, -1e9],
      me = this.nodes.length;
    for (let i = a; i < b; i++) {
      const q = this.id[i];
      for (let k = 0; k < 3; k++) {
        for (let v = 0; v < 3; v++) {
          const p = t[q * 9 + v * 3 + k];
          if (p < lo[k]) lo[k] = p;
          if (p > hi[k]) hi[k] = p;
        }
        const p = this.c[q * 3 + k];
        if (p < cl[k]) cl[k] = p;
        if (p > ch[k]) ch[k] = p;
      }
    }
    const nd = { lo, hi, a, b, l: -1, r: -1 };
    this.nodes.push(nd);
    if (b - a <= 6) return me;
    const ax = [0, 1, 2].reduce((m, k) => (ch[k] - cl[k] > ch[m] - cl[m] ? k : m), 0),
      mid = (cl[ax] + ch[ax]) / 2;
    let i = a,
      j = b - 1;
    while (i <= j) {
      if (this.c[this.id[i] * 3 + ax] < mid) i++;
      else {
        const s = this.id[i];
        this.id[i] = this.id[j];
        this.id[j--] = s;
      }
    }
    if (i === a || i === b) i = (a + b) >> 1;
    nd.l = this.split(a, i);
    nd.r = this.split(i, b);
    return me;
  }
  /** Ближайшее пересечение: { t, tri } или null. */
  hit(o, d, max = 1e9) {
    const stack = [0],
      inv = d.map(v => 1 / (v || 1e-12)),
      T = this.t;
    let best = max,
      tri = -1;
    while (stack.length) {
      const n = this.nodes[stack.pop()];
      let t0 = 0,
        t1 = best;
      for (let k = 0; k < 3; k++) {
        let u = (n.lo[k] - o[k]) * inv[k],
          v = (n.hi[k] - o[k]) * inv[k];
        if (u > v) {
          const w = u;
          u = v;
          v = w;
        }
        if (u > t0) t0 = u;
        if (v < t1) t1 = v;
      }
      if (t0 > t1 + 1e-6) continue;
      if (n.l >= 0) {
        stack.push(n.l, n.r);
        continue;
      }
      for (let i = n.a; i < n.b; i++) {
        const q = this.id[i] * 9,
          ax = T[q],
          ay = T[q + 1],
          az = T[q + 2],
          e1x = T[q + 3] - ax,
          e1y = T[q + 4] - ay,
          e1z = T[q + 5] - az,
          e2x = T[q + 6] - ax,
          e2y = T[q + 7] - ay,
          e2z = T[q + 8] - az;
        const px = d[1] * e2z - d[2] * e2y,
          py = d[2] * e2x - d[0] * e2z,
          pz = d[0] * e2y - d[1] * e2x,
          det = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(det) < 1e-12) continue;
        const f = 1 / det,
          sx = o[0] - ax,
          sy = o[1] - ay,
          sz = o[2] - az,
          u = (sx * px + sy * py + sz * pz) * f;
        if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y,
          qy = sz * e1x - sx * e1z,
          qz = sx * e1y - sy * e1x,
          v = (d[0] * qx + d[1] * qy + d[2] * qz) * f;
        if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * f;
        if (t > 1e-4 && t < best) {
          best = t;
          tri = this.id[i];
        }
      }
    }
    return tri < 0 ? null : { t: best, tri };
  }
}

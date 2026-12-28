// Срез четырёхмерных тел гиперплоскостью посетителя: каждый тетраэдр границы режется на пусто,
// треугольник или четырёхугольник. Нормаль среза — проекция 4D-нормали тетраэдра на гиперплоскость.
// Гиперплоскость: точка P и ортонормированный репер E = [right, up, fwd, ana]; срез — в координатах (right, up, fwd).

export function sliceBodies(bodies, P, E, out = {}, offset = 0) {
  let nTri = 0;
  for (const b of bodies) nTri += b.count * 2;
  const pos = out.pos && out.pos.length >= nTri * 9 ? out.pos : new Float32Array(nTri * 9);
  const nrm = out.nrm && out.nrm.length >= nTri * 9 ? out.nrm : new Float32Array(nTri * 9);
  const col = out.col && out.col.length >= nTri * 9 ? out.col : new Float32Array(nTri * 9);
  const [r, u, f, a] = E;
  let o = 0;
  const s = [0, 0, 0, 0], q = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const pt = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
  for (const b of bodies) {
    const T = b.tets, N = b.normals, c = b.rgb || [0.8, 0.8, 0.8];
    for (let i = 0; i < b.count; i++) {
      const base = i * 16;
      let pos0 = 0, neg = 0;
      for (let k = 0; k < 4; k++) {
        const o4 = base + k * 4;
        const x = T[o4] - P[0], y = T[o4 + 1] - P[1], z = T[o4 + 2] - P[2], w = T[o4 + 3] - P[3];
        pt[k][0] = x; pt[k][1] = y; pt[k][2] = z; pt[k][3] = w;
        s[k] = x * a[0] + y * a[1] + z * a[2] + w * a[3] - offset;
        if (s[k] > 0) pos0++; else neg++;
      }
      if (pos0 === 0 || neg === 0) continue;
      // точки пересечения на рёбрах со сменой знака, в порядке обхода
      let m = 0;
      const cut = (i0, i1) => {
        const t = s[i0] / (s[i0] - s[i1]);
        const X = [0, 1, 2, 3].map((c4) => pt[i0][c4] + (pt[i1][c4] - pt[i0][c4]) * t);
        q[m][0] = X[0] * r[0] + X[1] * r[1] + X[2] * r[2] + X[3] * r[3];
        q[m][1] = X[0] * u[0] + X[1] * u[1] + X[2] * u[2] + X[3] * u[3];
        q[m][2] = X[0] * f[0] + X[1] * f[1] + X[2] * f[2] + X[3] * f[3];
        m++;
      };
      const P1 = [], N1 = [];
      for (let k = 0; k < 4; k++) (s[k] > 0 ? P1 : N1).push(k);
      if (P1.length === 1 || N1.length === 1) {
        const lone = P1.length === 1 ? P1[0] : N1[0], others = P1.length === 1 ? N1 : P1;
        for (const k of others) cut(lone, k);
      } else {
        const [p1, p2] = P1, [n1, n2] = N1;
        cut(p1, n1); cut(p1, n2); cut(p2, n2); cut(p2, n1);
      }
      // нормаль
      const nb = i * 4, nx = N[nb], ny = N[nb + 1], nz = N[nb + 2], nw = N[nb + 3];
      let n0 = nx * r[0] + ny * r[1] + nz * r[2] + nw * r[3], n1 = nx * u[0] + ny * u[1] + nz * u[2] + nw * u[3], n2 = nx * f[0] + ny * f[1] + nz * f[2] + nw * f[3];
      const nl = Math.hypot(n0, n1, n2) || 1; n0 /= nl; n1 /= nl; n2 /= nl;
      const emit = (A, B, C) => {
        // ориентация треугольника по нормали
        const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
        const cx = e1[1] * e2[2] - e1[2] * e2[1], cy = e1[2] * e2[0] - e1[0] * e2[2], cz = e1[0] * e2[1] - e1[1] * e2[0];
        const flip = cx * n0 + cy * n1 + cz * n2 < 0;
        const tri = flip ? [A, C, B] : [A, B, C];
        for (const V of tri) {
          pos[o] = V[0]; pos[o + 1] = V[1]; pos[o + 2] = V[2];
          nrm[o] = n0; nrm[o + 1] = n1; nrm[o + 2] = n2;
          col[o] = c[0]; col[o + 1] = c[1]; col[o + 2] = c[2];
          o += 3;
        }
      };
      if (m === 3) emit(q[0], q[1], q[2]);
      else if (m === 4) { emit(q[0], q[1], q[2]); emit(q[0], q[2], q[3]); }
    }
  }
  return { pos, nrm, col, count: o / 3 };
}

// Объём среза (по теореме о дивергенции): Σ (p·n) · площадь / 3 по треугольникам среза.
export function sliceVolume(sl) {
  let v = 0;
  const p = sl.pos;
  for (let i = 0; i < sl.count; i += 3) {
    const o = i * 3;
    const ax = p[o], ay = p[o + 1], az = p[o + 2], bx = p[o + 3] - ax, by = p[o + 4] - ay, bz = p[o + 5] - az, cx = p[o + 6] - ax, cy = p[o + 7] - ay, cz = p[o + 8] - az;
    // det[a, b, c] / 6 — знаковый объём тетраэдра с вершиной в начале координат
    v += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
  }
  return v;
}

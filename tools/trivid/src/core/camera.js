// Камеры для сетки W×H×D. Обе дают: W, H (кадр), d (направление луча), dirNorm, r/u/f (базис вида),
// origin(px, py, out) — начало луча пикселя, project(p) → [sx, sy].
// free  — произвольный поворот и наклон, ppu пикселей на воксель.
// pixel — восемь ракурсов с целочисленным шагом: диагональ 2:1 (X → (2k, k)), прямой ¾ (X → (2k, 0), Z → (0, k)), h — высота вокселя.

const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const basisFromF = f => {
  const r = norm([-f[2], 0, f[0]]);
  return { r, u: norm([r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]) };
};
const dimsArg = g => typeof g === 'number' ? { W: g, H: g, D: g } : g;

export function freeCamera(dims, rotDeg, pitchDeg, ppu) {
  const { W: GW, H: GH, D: GD } = dimsArg(dims);
  const th = rotDeg * Math.PI / 180, ph = pitchDeg * Math.PI / 180, ct = Math.cos(th), st = Math.sin(th), cp = Math.cos(ph), sp = Math.sin(ph);
  const f = [-st * cp, -sp, -ct * cp], { r, u } = basisFromF(f);
  const S = Math.ceil(Math.hypot(GW, GH, GD) * ppu) + 2, C = [GW / 2, GH / 2, GD / 2], Dd = Math.max(GW, GH, GD) * 2;
  return {
    type: 'free', W: S, H: S, d: f, dirNorm: f, r, u, f, angle: rotDeg,
    origin(px, py, o) {
      const sx = (px + 0.5 - S / 2) / ppu, sy = (S / 2 - py - 0.5) / ppu;
      o[0] = C[0] + r[0] * sx + u[0] * sy - f[0] * Dd; o[1] = C[1] + r[1] * sx + u[1] * sy - f[1] * Dd; o[2] = C[2] + r[2] * sx + u[2] * sy - f[2] * Dd;
    },
    project(p) { const x = p[0] - C[0], y = p[1] - C[1], z = p[2] - C[2]; return [S / 2 + (x * r[0] + y * r[1] + z * r[2]) * ppu, S / 2 - (x * u[0] + y * u[1] + z * u[2]) * ppu]; },
  };
}

// Общий размер кадра пиксельной камеры для всех восьми ракурсов.
export function pixelFrameSize(dims, k, h) {
  const { W, H, D } = dimsArg(dims), n = Math.max(W, D) / 2, ny = H / 2;
  const hw = Math.max(2 * k * 2 * n, 2 * k * n), hh = Math.max(k * 2 * n + h * ny, k * n + h * ny);
  return { W: 2 * Math.ceil(hw + 2), H: 2 * Math.ceil(hh + 2) };
}
export function pixelCamera(dims, dirIndex, k, h) {
  const g = dimsArg(dims), i = ((dirIndex % 8) + 8) % 8, diag = i % 2 === 1, m = ((i - (diag ? 1 : 0)) / 2) % 4;
  const cs = [1, 0, -1, 0][m], sn = [0, 1, 0, -1][m], { W, H } = pixelFrameSize(g, k, h), C = [g.W / 2, g.H / 2, g.D / 2], ox = W / 2, oy = H / 2;
  const du = diag ? [-1, -2 * k / h, -1] : [0, -k / h, -1];
  const toWorld = (x, y, z) => [x * cs + z * sn, y, -x * sn + z * cs], toU = (x, y, z) => [x * cs - z * sn, y, x * sn + z * cs];
  const d = toWorld(du[0], du[1], du[2]), f = norm(d), { r, u } = basisFromF(f);
  return {
    type: 'pixel', W, H, d, dirNorm: f, r, u, f, angle: i * 45, k, h,
    origin(px, py, o) {
      const sx = px + 0.5 - ox, sy = py + 0.5 - oy; let ux, uz;
      if (diag) { const a = sx / (2 * k), b = sy / k; ux = (a + b) / 2; uz = (b - a) / 2; } else { ux = sx / (2 * k); uz = sy / k; }
      const w = toWorld(ux, 0, uz); o[0] = C[0] + w[0]; o[1] = C[1]; o[2] = C[2] + w[2];
    },
    project(p) {
      const q = toU(p[0] - C[0], p[1] - C[1], p[2] - C[2]);
      return diag ? [ox + 2 * k * (q[0] - q[2]), oy + k * (q[0] + q[2]) - h * q[1]] : [ox + 2 * k * q[0], oy + k * q[2] - h * q[1]];
    },
  };
}
export function makeCamera(dims, s, angleOverride) {
  const rot = angleOverride ?? s.rot;
  if (s.cam === 'pixel') return pixelCamera(dims, Math.round(rot / 45), s.k, s.h);
  return freeCamera(dims, rot, s.pitch, s.ppu);
}

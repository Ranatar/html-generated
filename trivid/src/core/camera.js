// Камеры. Обе дают: W, H, d (направление луча в мир), origin(px,py,out), project(p) → [sx,sy],
// r/u/f — базис вида (для карты нормалей и света), dirNorm — нормированное d.
//
// free  — произвольный поворот и наклон, ppu пикселей на воксель.
// pixel — восемь ракурсов с целочисленным шагом: диагональ 2:1 (X → (2k,k)), прямой ¾ (X → (2k,0), Z → (0,k)),
//         высота вокселя h пикселей. Края идут ровными «лесенками», как нарисованные вручную.

const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const basisFromF = f => {
  const r = norm([-f[2], 0, f[0]]);
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return { r, u: norm(u) };
};

export function freeCamera(N, rotDeg, pitchDeg, ppu) {
  const th = rotDeg * Math.PI / 180, ph = pitchDeg * Math.PI / 180;
  const ct = Math.cos(th), st = Math.sin(th), cp = Math.cos(ph), sp = Math.sin(ph);
  const f = [-st * cp, -sp, -ct * cp];
  const { r, u } = basisFromF(f);
  const W = Math.ceil(N * Math.sqrt(3) * ppu) + 2, H = W, C = N / 2, D = N * 2;
  return {
    type: 'free', N, W, H, d: f, dirNorm: f, r, u, f, angle: rotDeg,
    origin(px, py, o) {
      const sx = (px + 0.5 - W / 2) / ppu, sy = (H / 2 - py - 0.5) / ppu;
      o[0] = C + r[0] * sx + u[0] * sy - f[0] * D; o[1] = C + r[1] * sx + u[1] * sy - f[1] * D; o[2] = C + r[2] * sx + u[2] * sy - f[2] * D;
    },
    project(p) {
      const x = p[0] - C, y = p[1] - C, z = p[2] - C;
      return [W / 2 + (x * r[0] + y * r[1] + z * r[2]) * ppu, H / 2 - (x * u[0] + y * u[1] + z * u[2]) * ppu];
    },
  };
}

// Размер кадра пиксельной камеры: общий для всех восьми ракурсов, чтобы лист был ровным.
export function pixelFrameSize(N, k, h) {
  const n = N / 2;
  const diagW = 2 * k * (2 * n), diagH = k * (2 * n) + h * n;
  const axW = 2 * k * n, axH = k * n + h * n;
  const W = 2 * Math.ceil(Math.max(diagW, axW) + 2), H = 2 * Math.ceil(Math.max(diagH, axH) + 2);
  return { W, H };
}

export function pixelCamera(N, dirIndex, k, h) {
  const i = ((dirIndex % 8) + 8) % 8, diag = i % 2 === 1;
  const m = ((i - (diag ? 1 : 0)) / 2) % 4;              // поворот на 90°·m
  const cs = [1, 0, -1, 0][m], sn = [0, 1, 0, -1][m];
  const { W, H } = pixelFrameSize(N, k, h), C = N / 2, ox = W / 2, oy = H / 2;
  // направление в u-пространстве (от зрителя вглубь)
  const du = diag ? [-1, -2 * k / h, -1] : [0, -k / h, -1];
  const toWorld = (x, y, z) => [x * cs + z * sn, y, -x * sn + z * cs];
  const toU = (x, y, z) => [x * cs - z * sn, y, x * sn + z * cs];
  const d = toWorld(du[0], du[1], du[2]);
  const f = norm(d), { r, u } = basisFromF(f);
  return {
    type: 'pixel', N, W, H, d, dirNorm: f, r, u, f, angle: i * 45, k, h,
    origin(px, py, o) {
      const sx = px + 0.5 - ox, sy = py + 0.5 - oy;
      let ux, uz;
      if (diag) { const a = sx / (2 * k), b = sy / k; ux = (a + b) / 2; uz = (b - a) / 2; }
      else { ux = sx / (2 * k); uz = sy / k; }
      const w = toWorld(ux, 0, uz);
      o[0] = C + w[0]; o[1] = C; o[2] = C + w[2];
    },
    project(p) {
      const q = toU(p[0] - C, p[1] - C, p[2] - C);
      if (diag) return [ox + 2 * k * (q[0] - q[2]), oy + k * (q[0] + q[2]) - h * q[1]];
      return [ox + 2 * k * q[0], oy + k * q[2] - h * q[1]];
    },
  };
}

export function makeCamera(N, s, angleOverride) {
  const rot = angleOverride ?? s.rot;
  if (s.cam === 'pixel') return pixelCamera(N, Math.round(rot / 45), s.k, s.h);
  return freeCamera(N, rot, s.pitch, s.ppu);
}

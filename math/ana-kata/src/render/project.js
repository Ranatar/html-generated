// Проекции 4D → 3D и 3D → 2D, общие для «Снаружи», карты, развёртки и «Глаза».
import { normalize, lerp, norm } from '../core/vecn.js';

// Перспектива из точки (0,0,0,D) на гиперплоскость w = 0; за точкой зрения — null.
export function persp4(X, D) {
  const k = D - X[3];
  if (k <= 1e-6) return null;
  const s = D / k;
  return [X[0] * s, X[1] * s, X[2] * s, X[3]];
}
export const ortho4 = (X) => [X[0], X[1], X[2], X[3]];
// Стереографическая: точка на единичной трёхмерной сфере проецируется из полюса (0,0,0,1).
export function stereo4(X) {
  const u = normalize(X);
  const k = 1 - u[3];
  if (k < 1e-4) return null;
  return [u[0] / k, u[1] / k, u[2] / k, u[3]];
}
// Отрезок 4D в виде ломаной для данной проекции (для стереографической — дуга большого круга).
export function edgePoly(a, b, kind, D, segs = 10) {
  const pts = [];
  if (kind === 'stereo') {
    for (let i = 0; i <= segs; i++) { const p = stereo4(lerp(a, b, i / segs)); if (!p) return null; pts.push(p); }
    return pts;
  }
  for (let i = 0; i <= (kind === 'persp' || kind === 'schlegel' ? 1 : 1); i++) {
    const X = i ? b : a;
    const p = kind === 'ortho' ? ortho4(X) : persp4(X, D);
    if (!p) return null;
    pts.push(p);
  }
  return pts;
}
export function projectWith(kind, X, D) {
  if (kind === 'ortho') return ortho4(X);
  if (kind === 'stereo') return stereo4(X);
  return persp4(X, D);
}

// 3D → 2D: поворот камеры (рысканье, тангаж) и перспектива. Возвращает [sx, sy, depth].
export function view3(p, cam) {
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const x1 = cy * p[0] + sy * p[2], z1 = -sy * p[0] + cy * p[2];
  const y2 = cp * p[1] - sp * z1, z2 = sp * p[1] + cp * z1;
  const d = cam.dist - z2;
  const s = cam.dist / Math.max(d, 1e-3);
  return [cam.cx + x1 * s * cam.scale, cam.cy - y2 * s * cam.scale, z2];
}

// Цвет оси ана/ката: тёплый при w > 0, холодный при w < 0 (t ∈ [−1, 1]).
export function anaKataColor(t, night = true) {
  const warm = night ? [240, 180, 74] : [176, 106, 0], cold = night ? [107, 151, 255] : [42, 85, 176], mid = night ? [225, 222, 210] : [40, 34, 28];
  const k = Math.max(-1, Math.min(1, t));
  const c = k >= 0 ? mid.map((m, i) => m + (warm[i] - m) * k) : mid.map((m, i) => m + (cold[i] - m) * -k);
  return `rgb(${c.map(Math.round).join(',')})`;
}
export const cssVar = (name) => getComputedStyle(document.body).getPropertyValue(name).trim();
export function fitCanvas(c) {
  const r = window.devicePixelRatio || 1, w = Math.max(1, Math.round(c.clientWidth * r)), hh = Math.max(1, Math.round(c.clientHeight * r));
  if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; }
  return { w, h: hh, r };
}
export { norm };

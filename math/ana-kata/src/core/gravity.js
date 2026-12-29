// Тяготение. Вектор g в ℝ⁴ задаётся отдельно от архитектуры дома: реперы комнат, проёмы, лестницы и приборы
// построены по «архитектурному верху» (+y), а тяготение можно повернуть как угодно. В каждой комнате действует
// его касательная часть g − (g·n)n; опорная грань — та, в которую оно давит сильнее всего; угол между
// тяготением и нормалью опорной грани — уклон «пола». Невесомость — когда касательная часть равна нулю.
import { dot, axpy, norm, scale, normalize, matVec } from './vecn.js';

export const G0 = 9.81;
export const DOWN = [0, -G0, 0, 0];
export const FRICTION_DEG = 38;                  // угол трения по умолчанию: круче — скольжение (настраивается)
export const MU = Math.tan((FRICTION_DEG * Math.PI) / 180);
const EPS = 1e-6;

// Направление по углам: tilt — отклонение от −y (0…π); направление отклонения — единичный вектор в (x, z, w):
// az — азимут в плоскости xz от +x к +z, el — подъём к +w.
export function gravityFromAngles({ tilt = 0, az = 0, el = 0 } = {}, mag = G0) {
  const s = Math.sin(tilt), ce = Math.cos(el);
  const g = [ce * Math.cos(az) * s, -Math.cos(tilt), ce * Math.sin(az) * s, Math.sin(el) * s].map((x) => x * mag);
  return g.map((x) => (Math.abs(x) < 1e-12 ? 0 : x));
}
export function anglesFromGravity(g) {
  const m = norm(g) || 1, u = g.map((x) => x / m);
  const tilt = Math.acos(Math.max(-1, Math.min(1, -u[1])));
  const h = Math.hypot(u[0], u[2], u[3]);
  if (h < 1e-12) return { tilt, az: 0, el: 0 };
  return { tilt, az: Math.atan2(u[2], u[0]), el: Math.asin(Math.max(-1, Math.min(1, u[3] / h))) };
}

export const tangential = (g, n) => axpy(g, -dot(g, n), n);
// Касательное тяготение ячейки в её локальных координатах.
export function localGravity(M, ci, g) {
  const c = M.cells[ci];
  return matVec(c.B, tangential(g, c.normal));
}
export const isWeightless = (M, ci, g) => norm(localGravity(M, ci, g)) < EPS * Math.max(1, norm(g));

// Опора в ячейке: касательное тяготение, его направление, опорная грань, уклон, направление «под гору».
export function support(M, ci, g) {
  const gl = localGravity(M, ci, g), mag = norm(gl);
  if (mag < EPS * Math.max(1, norm(g))) return { weightless: true, gl, mag: 0, face: -1, slope: 0, up: null, downhill: null, cos: 0 };
  const gh = scale(gl, 1 / mag);
  const c = M.cells[ci];
  let face = -1, cos = -Infinity;
  c.faces.forEach((f, i) => { const k = dot(f.m, gh); if (k > cos + 1e-12) { cos = k; face = i; } });
  const slope = Math.acos(Math.max(-1, Math.min(1, cos)));
  const t = axpy(gh, -cos, c.faces[face].m), tl = norm(t);
  return { weightless: false, gl, mag, ghat: gh, up: scale(gh, -1), face, cos, slope, downhill: tl > 1e-9 ? scale(t, 1 / tl) : null };
}
// Ускорение скольжения вдоль опорной грани (0, если трение держит).
export function slideAccel(S, frictionDeg = FRICTION_DEG) {
  if (S.weightless) return 0;
  const mu = Math.tan((frictionDeg * Math.PI) / 180);
  const a = S.mag * (Math.sin(S.slope) - mu * Math.cos(S.slope));
  return a > 0 ? a : 0;
}

// Как называется грань комнаты по архитектуре: пол, потолок, стена к соседу (в узловой комнате — люк к соседу).
export function faceName(H, f, ci) {
  const me = H.rooms[ci], nb = H.rooms[f.nb];
  if (me.floor >= 0 && H.M.cells[ci].faces[me.floor] === f) return 'пол';
  if (!me.node && nb.node && H.id === undefined) return f.m[1] < 0 ? 'пол' : 'потолок';
  const kind = me.node ? 'люк' : 'стена';
  return nb.to !== nb.name ? kind + ' к ' + nb.to : kind + ' → ' + nb.name;
}
// Сводка по комнатам дома для паспорта и тестов.
export function gravityTable(H, g = H.g) {
  return H.rooms.map((r, ci) => {
    const S = support(H.M, ci, g);
    const f = S.face >= 0 ? H.M.cells[ci].faces[S.face] : null;
    const floor = f ? faceName(H, f, ci) : '—';
    return { key: r.key, name: r.name, color: r.color, mag: S.mag, slope: S.slope, weightless: S.weightless, floor, face: S.face, sliding: slideAccel(S, H.frictionDeg) > 0 };
  });
}

// Подпись для шапки.
export function gravityLabel(g) {
  if (norm(g) < 1e-9) return '0 — невесомость';
  const { tilt } = anglesFromGravity(g);
  const deg = (tilt * 180) / Math.PI;
  if (deg < 0.05) return '↓ y';
  if (deg > 179.95) return '↑ y';
  const u = normalize(g), ax = ['x', 'y', 'z', 'w'];
  const i = u.findIndex((x) => Math.abs(Math.abs(x) - 1) < 1e-9);
  if (i >= 0) return (u[i] < 0 ? '−' : '+') + ax[i];
  return 'наклон ' + deg.toFixed(0) + '°';
}

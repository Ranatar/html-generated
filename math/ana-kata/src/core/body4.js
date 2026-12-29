// Посетитель-четырёхмерец: гипершар радиуса 0,3 м в горизонтальных осях (x, z, w), глаз на высоте 1,6 м.
// Верх — всегда ось y (тяготение вдоль y). Горизонтальный репер — поворот SO(3) пространства (x, z, w):
// строки right, fwd, ana. Видит он трёхмерный срез своей гиперплоскостью (right, up, fwd).
import { H4 } from './house4.js';

export const R4 = 0.3;
export function createBody4(opts = {}) {
  return {
    P: opts.P ? opts.P.slice() : [2.3, H4.eye, 0.3, 2],
    // строки в координатах (x, z, w)
    Hf: opts.Hf ? opts.Hf.map((r) => r.slice()) : [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    pitch: 0, tilt: 0, tiltTarget: 0, roll: 0, rollTarget: 0,
  };
}
const toXZW = (v) => [v[0], v[2], v[3]];
const from3 = (v3, y = 0) => [v3[0], y, v3[1], v3[2]];
// Полный репер 4D: right, up, fwd, ana. Наклон гиперплоскости — поворот в плоскости fwd–ana на угол tilt,
// затем поворот в плоскости right–ana на угол roll (все три горизонтальные плоскости — равноправны).
export function frame4(B) {
  const [r, f, a] = B.Hf;
  const c = Math.cos(B.tilt), s = Math.sin(B.tilt);
  const f2 = f.map((x, i) => c * x + s * a[i]), a2 = a.map((x, i) => -s * f[i] + c * x);
  const cr = Math.cos(B.roll || 0), sr = Math.sin(B.roll || 0);
  const r3 = r.map((x, i) => cr * x + sr * a2[i]), a3 = a2.map((x, i) => -sr * r[i] + cr * x);
  return [from3(r3), [0, 1, 0, 0], from3(f2), from3(a3)];
}
function rot3(Hf, i, j, ang) {
  const c = Math.cos(ang), s = Math.sin(ang);
  const a = Hf[i], b = Hf[j];
  const na = a.map((x, k) => c * x + s * b[k]), nb = b.map((x, k) => -s * a[k] + c * x);
  const out = Hf.map((r) => r.slice()); out[i] = na; out[j] = nb;
  // переортогонализация
  const n = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  out[0] = n(out[0]); out[1] = n(out[1].map((x, k) => x - (out[1][0] * out[0][0] + out[1][1] * out[0][1] + out[1][2] * out[0][2]) * out[0][k]));
  out[2] = [out[0][1] * out[1][2] - out[0][2] * out[1][1], out[0][2] * out[1][0] - out[0][0] * out[1][2], out[0][0] * out[1][1] - out[0][1] * out[1][0]];
  return out;
}
export const yaw4 = (B, ang) => { B.Hf = rot3(B.Hf, 0, 1, ang); };
// Сохранить наклон в базовый репер (после «пробела» поворот становится частью репера).
export function bakeTilt(B) {
  B.Hf = rot3(B.Hf, 1, 2, B.tilt); B.tiltTarget -= B.tilt; B.tilt = 0;
  if (B.roll) { B.Hf = rot3(B.Hf, 0, 2, B.roll); B.rollTarget -= B.roll; B.roll = 0; }
}
// Поворот в плоскости right–ana сразу в репер (клавиши Z/X): «вправо» уходит в ану.
export const roll4 = (B, ang) => { B.Hf = rot3(B.Hf, 0, 2, ang); };

// Столкновения гипершара с ящиками (только горизонтальные оси; ящик должен перекрывать рост тела по y).
export function collide4(P, colliders, r = R4) {
  let p = P.slice();
  for (let it = 0; it < 3; it++) for (const c of colliders) {
    if (c.hi[1] < 0.05 || c.lo[1] > H4.eye + 0.1) continue;
    const q = [0, 2, 3].map((k) => Math.max(c.lo[k], Math.min(c.hi[k], p[k])));
    const d = [p[0] - q[0], p[2] - q[1], p[3] - q[2]];
    const dl = Math.hypot(...d);
    if (dl < r) {
      if (dl < 1e-9) {
        // центр внутри ящика: вытолкнуть по оси наименьшего проникновения
        let best = null;
        [0, 2, 3].forEach((k) => { for (const side of [c.lo[k] - r, c.hi[k] + r]) { const m = Math.abs(side - p[k]); if (!best || m < best.m) best = { k, v: side, m }; } });
        p[best.k] = best.v;
      } else {
        const k = (r - dl) / dl;
        p[0] += d[0] * k; p[2] += d[1] * k; p[3] += d[2] * k;
      }
    }
  }
  return p;
}
// Повороты за шаг: курс, взгляд, плавный наклон и поворот гиперплоскости. Возвращает репер.
export function turn4(B, input, dt) {
  if (input.yaw) yaw4(B, input.yaw);
  if (input.pitch) B.pitch = Math.max(-1.3, Math.min(1.3, B.pitch + input.pitch));
  const d = B.tiltTarget - B.tilt;
  if (Math.abs(d) > 1e-4) B.tilt += Math.sign(d) * Math.min(Math.abs(d), 2.2 * dt);
  const dr = (B.rollTarget || 0) - (B.roll || 0);
  if (Math.abs(dr) > 1e-4) B.roll = (B.roll || 0) + Math.sign(dr) * Math.min(Math.abs(dr), 2.2 * dt);
  if (input.roll) roll4(B, input.roll);
  return frame4(B);
}
export function step4(B, input, dt, colliders) {
  if (input.yaw) yaw4(B, input.yaw);
  if (input.pitch) B.pitch = Math.max(-1.3, Math.min(1.3, B.pitch + input.pitch));
  // плавный наклон гиперплоскости к цели
  const d = B.tiltTarget - B.tilt;
  if (Math.abs(d) > 1e-4) B.tilt += Math.sign(d) * Math.min(Math.abs(d), 2.2 * dt);
  const dr = (B.rollTarget || 0) - (B.roll || 0);
  if (Math.abs(dr) > 1e-4) B.roll = (B.roll || 0) + Math.sign(dr) * Math.min(Math.abs(dr), 2.2 * dt);
  if (input.roll) roll4(B, input.roll);
  const E = frame4(B);
  const sp = (input.run ? 4.2 : 2.2) * dt;
  let move = [0, 0, 0, 0];
  const add4 = (v, k) => { move = move.map((x, i) => x + v[i] * k); };
  add4(E[2], (input.fx || 0) * sp); add4(E[0], (input.sx || 0) * sp); add4(E[3], (input.ana || 0) * sp * 0.8);
  move[1] = 0;
  const n = Math.max(1, Math.ceil(Math.hypot(...move) / 0.08));
  for (let i = 0; i < n; i++) {
    const p = B.P.map((x, k) => x + move[k] / n);
    B.P = colliders ? collide4(p, colliders) : p;
  }
  B.P[1] = H4.eye;
  return E;
}
export { toXZW };

// Вращающийся маяк: импульс виден тому, кто попадает в конус луча. Фаза — функция времени мира.
import { dot, cross, unit, sub } from '../core/vec.js';
const RAD = Math.PI / 180;

export function beamAt(q, t) {
  const axis = [Math.sin(q.tilt * RAD), 0, Math.cos(q.tilt * RAD)],
    u = [Math.cos(q.tilt * RAD), 0, -Math.sin(q.tilt * RAD)],
    w = cross(axis, u);
  const a = 2 * Math.PI * (t / q.period - Math.floor(t / q.period)),
    s = Math.sin(q.beam * RAD),
    c = Math.cos(q.beam * RAD);
  return axis.map((k, i) => k * c + s * (u[i] * Math.cos(a) + w[i] * Math.sin(a)));
}
/** Видит ли наблюдатель в точке at хоть один из двух лучей за оборот. */
export function sees(star, at) {
  const q = star.pulsar,
    axis = [Math.sin(q.tilt * RAD), 0, Math.cos(q.tilt * RAD)],
    angle = Math.acos(Math.max(-1, Math.min(1, dot(axis, unit(sub(at, star.x)))))) / RAD;
  const near = Math.abs(angle - q.beam) <= q.width,
    far = Math.abs(180 - angle - q.beam) <= q.width;
  return { near, far, angle };
}
/** Яркость импульса в направлении наблюдателя: 1 в центре луча, 0 вне конуса. */
export function brightness(star, at, t) {
  const c = Math.abs(dot(beamAt(star.pulsar, t), unit(sub(at, star.x)))),
    a = Math.acos(Math.min(1, c)) / RAD;
  return a >= star.pulsar.width ? 0 : Math.cos(((Math.PI / 2) * a) / star.pulsar.width) ** 2;
}

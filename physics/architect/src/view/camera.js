// Камера: орбитальная (вращение вокруг цели, сдвиг, масштаб), следящая (цель — тело) и свободная: точка обзора летит сама,
// а поворот идёт на месте. Управляет только видом — в мир ничего не пишет.
import { add, sub, scale, dot, cross, unit } from '../core/vec.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const HOME = { theta: -Math.PI / 2, phi: 0.72, distance: 3.4, target: [0, 0, 0] };

export function createCamera() {
  const c = { ...HOME, follow: null, frame: 'center', fly: false };
  let w = 1,
    h = 1,
    f = 1,
    basis = null;
  function update() {
    const s = Math.sin(c.phi),
      back = [s * Math.cos(c.theta), s * Math.sin(c.theta), Math.cos(c.phi)];
    const right = [-Math.sin(c.theta), Math.cos(c.theta), 0],
      up = cross(back, right);
    basis = { back, right, up, eye: add(c.target, scale(back, c.distance)) };
  }
  const api = {
    state: c,
    size(W, H) {
      w = W;
      h = H;
      f = Math.min(W, H) * 1.15;
      update();
    },
    /** Точка мира → экран; z — глубина, k — пикселей на единицу длины. null — за камерой. */
    project(p) {
      const d = sub(p, basis.eye),
        z = -dot(d, basis.back);
      if (z <= c.distance * 1e-3) return null;
      const k = f / z;
      return { x: w / 2 + dot(d, basis.right) * k, y: h / 2 - dot(d, basis.up) * k, z, k };
    },
    /** Точка на плоскости «ось axis = level» под курсором; null — луч идёт вдоль плоскости или мимо. */
    unproject(x, y, level, axis = 2) {
      const ray = unit(
        add(add(scale(basis.right, (x - w / 2) / f), scale(basis.up, (h / 2 - y) / f)), scale(basis.back, -1))
      );
      if (Math.abs(ray[axis]) < 0.02) return null;
      const t = (level - basis.eye[axis]) / ray[axis];
      return t > 0 ? add(basis.eye, scale(ray, t)) : null;
    },
    /** Осмотреться, не сходя с места: сцена идёт за указателем. */
    look(dx, dy) {
      const { eye } = basis;
      c.theta += dx * 0.004;
      c.phi = clamp(c.phi + dy * 0.004, 0.02, Math.PI - 0.02);
      update();
      c.target = sub(eye, scale(basis.back, c.distance));
      update();
    },
    /** Пролететь: вперёд, вправо, вверх — в долях расстояния до цели. */
    move(ahead, side, rise) {
      c.follow = null;
      c.target = add(
        c.target,
        add(
          add(scale(basis.back, -ahead * c.distance), scale(basis.right, side * c.distance)),
          scale(basis.up, rise * c.distance)
        )
      );
      update();
    },
    /** Включить или выключить полёт; вид при этом не сдвигается. */
    fly(on) {
      c.fly = on;
      if (on) c.follow = null;
    },
    rotate(dx, dy) {
      if (c.fly) {
        api.look(dx, dy);
        return;
      }
      c.theta -= dx * 0.006;
      c.phi = clamp(c.phi - dy * 0.006, 0.02, Math.PI - 0.02);
      update();
    },
    pan(dx, dy) {
      c.follow = null;
      const k = c.distance / f;
      c.target = add(c.target, add(scale(basis.right, -dx * k), scale(basis.up, dy * k)));
      update();
    },
    zoom(factor) {
      if (c.fly) {
        api.move(-Math.log(factor), 0, 0);
        return;
      }
      c.distance = clamp(c.distance * factor, 1e-3, 1e9);
      update();
    },
    lookAt(p) {
      c.target = [...p];
      update();
    },
    top() {
      c.theta = HOME.theta;
      c.phi = 0.02;
      update();
    },
    reset(radius = 1.2) {
      Object.assign(c, HOME, { target: [0, 0, 0], distance: radius * 2.9, follow: null, fly: false });
      update();
    },
  };
  update();
  return api;
}

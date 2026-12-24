// Камера без three.js: чистое состояние и время. Три режима: облёт (orbit), прогулка (visit), план (plan).
// Завершение перехода определяет только время — не близость углов, поэтому совпавший ракурс при другом центре доезжает всегда.
import { DIM, SECTIONS } from './house.js';
const lerp = (a, b, t) => a + (b - a) * t,
  lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const wrap = a => {
  a = (a + Math.PI) % (2 * Math.PI);
  return a < 0 ? a + Math.PI : a - Math.PI;
};
export const angleTo = (a, b, t) => a + wrap(b - a) * t;
export const aim = (from, to) => {
  const dx = to[0] - from[0],
    dy = to[1] - from[1],
    dz = to[2] - from[2];
  return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export const ORBITS = {
  front: { title: 'Главный фасад', target: [0, 3.4, 6], az: 0.36, el: 0.13, dist: 34 },
  garden: { title: 'Садовый фасад', target: [0, 3, -8], az: Math.PI - 0.42, el: 0.24, dist: 36 },
  above: { title: 'Весь участок', target: [0, 1, 3], az: 0.7, el: 0.72, dist: 72 },
};
const LIMIT = { el: [0.02, 1.45], dist: [16, 110], target: 24, pitch: [-1.25, 1.15], fov: [32, 74], zoom: [6, 60] };

export class Rig {
  constructor({ reduced = false } = {}) {
    this.mode = 'orbit';
    this.reduced = reduced;
    this.fov = 52;
    this.orbit = { ...ORBITS.front, target: ORBITS.front.target.slice() };
    this.pos = [0, DIM.eye, 0];
    this.yaw = 0;
    this.pitch = 0;
    this.plan = { x: 0, z: 0, size: 24, floor: 0 };
    this.move = null;
    this.fade = 0;
    this.dirty = true;
    this.onArrive = null;
    this.fovLimit = null;
  }
  get busy() {
    return this.move !== null;
  }
  start(m, now) {
    this.move = { t0: now, ...m };
    this.dirty = true;
  }
  // ── команды
  toOrbit(name, now) {
    const to = ORBITS[name];
    if (this.mode !== 'orbit')
      return this.cut(now, () => {
        this.mode = 'orbit';
        Object.assign(this.orbit, to, { target: to.target.slice() });
      });
    const from = { ...this.orbit, target: this.orbit.target.slice() };
    if (this.reduced) return this.cut(now, () => Object.assign(this.orbit, to, { target: to.target.slice() }));
    this.start({ kind: 'orbit', dur: 1500, from, to }, now);
  }
  toPlan(floor, now) {
    const go = () => {
      this.mode = 'plan';
      this.plan = { x: 0, z: 0, size: SECTIONS[floor] ? SECTIONS[floor].size : 24, floor };
    };
    if (this.mode === 'plan' && !this.move) {
      const s = f => typeof f === 'string';
      if (s(floor) || s(this.plan.floor)) go();
      else this.plan.floor = floor;
      this.dirty = true;
    } else this.cut(now, go);
  }
  /** Смена пространства через короткое затемнение. */
  cut(now, apply, done) {
    this.start({ kind: 'cut', dur: this.reduced ? 240 : 620, apply, applied: false, done }, now);
  }
  /** Мгновенный перенос в точку (через затемнение). */
  jump(at, look, now, done) {
    this.cut(
      now,
      () => {
        this.mode = 'visit';
        this.pos = at.slice();
        Object.assign(this, aim(at, look));
        this.fov = 60;
      },
      done
    );
  }
  /** Проход по следу [[x, y, z], …] (высоты пола) с поворотом к look в конце. */
  walk(track, length, look, now, done) {
    const eye = track.map(p => [p[0], p[1] + DIM.eye, p[2]]),
      end = eye[eye.length - 1];
    if (this.reduced || this.mode !== 'visit') return this.jump(end, look, now, done);
    this.start(
      {
        kind: 'walk',
        dur: clamp(length / 1.9, 0.9, 11) * 1000,
        eye,
        end: aim(end, look),
        free: false,
        yaw0: this.yaw,
        pitch0: this.pitch,
        done,
      },
      now
    );
  }
  turn(look, now) {
    const a = aim(this.pos, look);
    this.start({ kind: 'turn', dur: this.reduced ? 1 : 800, yaw0: this.yaw, pitch0: this.pitch, end: a }, now);
  }
  /** Плавно перенести глаз в точку, не считаясь с обстановкой: сесть, встать. */
  glide(to, look, now, done, fov = this.fov) {
    if (this.reduced) return this.jump(to, look, now, done);
    this.start(
      {
        kind: 'glide',
        dur: 1100,
        from: this.pos.slice(),
        to,
        yaw0: this.yaw,
        pitch0: this.pitch,
        end: aim(to, look),
        fov0: this.fov,
        fov1: fov,
        done,
      },
      now
    );
  }
  /** Остановить движение там, где камера сейчас. */
  stop() {
    if (this.move && this.move.kind !== 'cut') {
      this.move = null;
      this.dirty = true;
      return true;
    }
    return false;
  }
  // ── жесты: перехватывают управление взглядом, но не ломают переход
  drag(dx, dy) {
    const m = this.move;
    this.dirty = true;
    if (this.mode === 'orbit') {
      if (m && m.kind === 'orbit') this.move = null;
      this.orbit.az = wrap(this.orbit.az - dx * 0.005);
      this.orbit.el = clamp(this.orbit.el + dy * 0.004, ...LIMIT.el);
    } else if (this.mode === 'visit') {
      if (m && m.kind === 'turn') this.move = null;
      if (m && m.kind === 'walk') m.free = true;
      const k = (this.fov / 60) * 0.0042;
      this.yaw = wrap(this.yaw + dx * k);
      this.pitch = clamp(this.pitch + dy * k, ...LIMIT.pitch);
    } else this.pan(dx, dy);
  }
  pan(dx, dy) {
    this.dirty = true;
    if (this.mode === 'plan') {
      const k = this.plan.size / 700;
      this.plan.x = clamp(this.plan.x - dx * k, -16, 16);
      this.plan.z = clamp(this.plan.z - dy * k, -16, 30);
    } else if (this.mode === 'orbit') {
      if (this.move && this.move.kind === 'orbit') this.move = null;
      const o = this.orbit,
        k = o.dist * 0.0013,
        c = Math.cos(o.az),
        s = Math.sin(o.az);
      o.target = [
        clamp(o.target[0] - (dx * c + dy * s) * k, -LIMIT.target, LIMIT.target),
        o.target[1],
        clamp(o.target[2] + (dx * s - dy * c) * k, -LIMIT.target, LIMIT.target),
      ];
    }
  }
  zoom(f) {
    this.dirty = true;
    if (this.mode === 'orbit') {
      if (this.move && this.move.kind === 'orbit') this.move = null;
      this.orbit.dist = clamp(this.orbit.dist * f, ...LIMIT.dist);
    } else if (this.mode === 'visit') this.fov = clamp(this.fov * f, ...(this.fovLimit || LIMIT.fov));
    else this.plan.size = clamp(this.plan.size * f, ...LIMIT.zoom);
  }
  /** Поворот взгляда с клавиатуры на угол. */
  look(dyaw, dpitch) {
    if (this.mode === 'visit') {
      if (this.move && this.move.kind === 'walk') this.move.free = true;
      else if (this.move && this.move.kind === 'turn') this.move = null;
      this.yaw = wrap(this.yaw + dyaw);
      this.pitch = clamp(this.pitch + dpitch, ...LIMIT.pitch);
      this.dirty = true;
    } else this.drag(-dyaw * 200, -dpitch * 200);
  }
  // ── время
  update(now) {
    const m = this.move;
    if (!m) return;
    this.dirty = true;
    const t = clamp((now - m.t0) / m.dur, 0, 1);
    if (m.kind === 'orbit') {
      const k = ease(t),
        o = this.orbit;
      o.az = angleTo(m.from.az, m.to.az, k);
      o.el = lerp(m.from.el, m.to.el, k);
      o.dist = lerp(m.from.dist, m.to.dist, k);
      o.target = lerp3(m.from.target, m.to.target, k);
    } else if (m.kind === 'cut') {
      this.fade = t < 0.5 ? t * 2 : 2 - t * 2;
      if (t >= 0.5 && !m.applied) {
        m.applied = true;
        m.apply();
      }
    } else if (m.kind === 'glide') {
      const k = ease(t);
      this.pos = lerp3(m.from, m.to, k);
      this.yaw = angleTo(m.yaw0, m.end.yaw, k);
      this.pitch = lerp(m.pitch0, m.end.pitch, k);
      this.fov = lerp(m.fov0, m.fov1, k);
    } else if (m.kind === 'turn') {
      const k = ease(t);
      this.yaw = angleTo(m.yaw0, m.end.yaw, k);
      this.pitch = lerp(m.pitch0, m.end.pitch, k);
    } else if (m.kind === 'walk') {
      const k = t < 0.15 ? (t * t) / 0.255 : t > 0.85 ? 1 - (1 - t) ** 2 / 0.255 : (t - 0.075) / 0.85,
        n = m.eye.length - 1,
        q = clamp(k, 0, 1) * n,
        i = Math.min(n - 1, Math.floor(q));
      this.pos = n > 0 ? lerp3(m.eye[Math.max(0, i)], m.eye[i + 1], q - i) : m.eye[0].slice();
      if (!m.free) {
        const j = Math.min(n, i + 9),
          a = m.eye[Math.max(0, i - 2)],
          b = m.eye[j],
          dir = Math.hypot(b[0] - a[0], b[2] - a[2]) > 0.05 ? aim(a, b) : { yaw: this.yaw, pitch: 0 },
          blendIn = clamp((t * m.dur) / 700, 0, 1),
          blendOut = clamp((t * m.dur - (m.dur - 1400)) / 1400, 0, 1);
        m.dirYaw = m.dirYaw === undefined ? dir.yaw : m.dirYaw + wrap(dir.yaw - m.dirYaw) * 0.12;
        let y = angleTo(m.yaw0, m.dirYaw, ease(blendIn)),
          p = lerp(m.pitch0, dir.pitch * 0.5, ease(blendIn));
        y = angleTo(y, m.end.yaw, ease(blendOut));
        p = lerp(p, m.end.pitch, ease(blendOut));
        this.yaw = wrap(y);
        this.pitch = p;
      }
    }
    if (t >= 1) {
      this.move = null;
      this.fade = 0;
      if (m.kind === 'orbit') Object.assign(this.orbit, m.to, { target: m.to.target.slice() });
      if (m.kind === 'cut' && !m.applied) m.apply();
      if (m.done) m.done();
    }
  }
  /** Итог для рендера. */
  pose() {
    if (this.mode === 'orbit') {
      const o = this.orbit,
        c = Math.cos(o.el);
      const pos = [
        o.target[0] + o.dist * c * Math.sin(o.az),
        o.target[1] + o.dist * Math.sin(o.el),
        o.target[2] + o.dist * c * Math.cos(o.az),
      ];
      pos[1] = Math.max(DIM.ground + 0.5, pos[1]);
      return { mode: 'orbit', pos, ...aim(pos, o.target), fov: 42 };
    }
    if (this.mode === 'plan') return { mode: 'plan', ...this.plan };
    return { mode: 'visit', pos: this.pos, yaw: this.yaw, pitch: this.pitch, fov: this.fov };
  }
}

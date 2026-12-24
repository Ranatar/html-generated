// Ход посетителя: капсула по сетке 0,2 м, поиск A*, спрямление и скругление углов.
import { DIM, SPIRAL, spiralAt } from './house.js';
import { planDistance, supports } from './solids.js';
const STEP = 0.2,
  RISE = 0.3;

export class Walker {
  constructor(solids) {
    this.solids = solids;
    this.lids = () => true;
    this.cell = 2;
    this.map = new Map();
    this.extra = [];
    for (const b of solids) this.put(b);
  }
  /** Добавочные препятствия, которые меняются по ходу (столбы выросших рядов подвала): прежние снимаются. */
  /** Добавочные препятствия по ключу (столбы выросших рядов подвала, вешалка в прихожей): прежние под тем же ключом снимаются. */
  setExtra(list, key = '') {
    this.extraBy = this.extraBy || new Map();
    for (const b of this.extraBy.get(key) || [])
      for (const v of this.map.values()) {
        const i = v.indexOf(b);
        if (i >= 0) v.splice(i, 1);
      }
    this.extraBy.set(key, list);
    this.extra = [...this.extraBy.values()].flat();
    for (const b of list) this.put(b);
  }

  put(b) {
    {
      const r = Math.hypot(b.hx, b.hz) + DIM.radius;
      const ex = Math.min(r, Math.abs(b.c) * b.hx + Math.abs(b.s) * b.hz + DIM.radius + 0.05),
        ez = Math.min(r, Math.abs(b.s) * b.hx + Math.abs(b.c) * b.hz + DIM.radius + 0.05);
      for (let i = Math.floor((b.x - ex) / this.cell); i <= Math.floor((b.x + ex) / this.cell); i++)
        for (let j = Math.floor((b.z - ez) / this.cell); j <= Math.floor((b.z + ez) / this.cell); j++) {
          const k = i + ',' + j;
          if (!this.map.has(k)) this.map.set(k, []);
          this.map.get(k).push(b);
        }
    }
  }
  near(x, z) {
    return this.map.get(Math.floor(x / this.cell) + ',' + Math.floor(z / this.cell)) || [];
  }
  /** Что мешает капсуле стоять здесь (или null). */
  blocker(x, y, z, r = DIM.radius) {
    for (const b of this.near(x, z)) {
      if (b.lid && this.lids && this.lids(b.lid)) continue;
      if (b.y1 <= y + 0.12 || b.y0 >= y + DIM.head) continue;
      if (b.stair && y > 0.004) continue;
      if (b.id === 'slab' && b.y1 <= y + 0.4) continue;
      if (planDistance(b, x, z) < r) return b;
    }
    return null;
  }
  /** Высота опоры, ближайшая к y и достижимая шагом. */
  floor(x, z, y, reach = RISE) {
    let best = null;
    for (const h of supports(x, z))
      if (Math.abs(h - y) <= reach && (best === null || Math.abs(h - y) < Math.abs(best - y))) best = h;
    return best;
  }
  clear(a, b) {
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]),
      n = Math.max(1, Math.ceil(L / 0.08));
    let y = a[1];
    for (let i = 1; i <= n; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / n,
        z = a[2] + ((b[2] - a[2]) * i) / n,
        h = this.floor(x, z, y, 0.1);
      if (h === null || this.blocker(x, h, z)) return false;
      y = h;
    }
    return Math.abs(y - b[1]) < 0.05;
  }
  /** Путь [[x, y, z], …] или null. */
  path(from, to, limit = 90000) {
    const q = v => Math.round(v / STEP),
      key = (i, j, y) => i + ',' + j + ',' + Math.round(y / 0.9);
    const start = { i: q(from[0]), j: q(from[2]), y: from[1], g: 0, p: null },
      heap = [],
      seen = new Map();
    const H = (i, j, y) => Math.hypot(i * STEP - to[0], j * STEP - to[2]) + Math.abs(y - to[1]) * 1.2;
    const push = n => {
      heap.push(n);
      let k = heap.length - 1;
      while (k) {
        const u = (k - 1) >> 1;
        if (heap[u].f <= heap[k].f) break;
        [heap[u], heap[k]] = [heap[k], heap[u]];
        k = u;
      }
    };
    const pop = () => {
      const t = heap[0],
        e = heap.pop();
      if (heap.length) {
        heap[0] = e;
        let k = 0;
        for (;;) {
          let m = k;
          for (const c of [2 * k + 1, 2 * k + 2]) if (c < heap.length && heap[c].f < heap[m].f) m = c;
          if (m === k) break;
          [heap[m], heap[k]] = [heap[k], heap[m]];
          k = m;
        }
      }
      return t;
    };
    start.f = H(start.i, start.j, start.y);
    push(start);
    seen.set(key(start.i, start.j, start.y), 0);
    let end = null,
      count = 0;
    while (heap.length && count++ < limit) {
      const n = pop();
      if (n.dead) continue;
      if (Math.hypot(n.i * STEP - to[0], n.j * STEP - to[2]) < STEP * 0.9 && Math.abs(n.y - to[1]) < 0.3) {
        end = n;
        break;
      }
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++) {
          if (!a && !b) continue;
          const i = n.i + a,
            j = n.j + b,
            x = i * STEP,
            z = j * STEP,
            h = this.floor(x, z, n.y);
          if (h === null) continue;
          const hit = this.blocker(x, h, z);
          if (hit) continue;
          const tight = this.blocker(x, h, z, DIM.radius + 0.22) ? 0.5 : 0,
            g = n.g + Math.hypot(a, b) * STEP * (1 + tight),
            k = key(i, j, h);
          if (seen.has(k) && seen.get(k) <= g + 1e-9) continue;
          seen.set(k, g);
          push({ i, j, y: h, g, f: g + H(i, j, h), p: n });
        }
    }
    if (!end) return null;
    let raw = [];
    for (let n = end; n; n = n.p) raw.unshift([n.i * STEP, n.y, n.j * STEP]);
    raw[0] = from.slice();
    raw.push(to.slice());
    const out = [raw[0]];
    for (let i = 0; i < raw.length - 1;) {
      let k = raw.length - 1;
      while (k > i + 1 && !this.clear(raw[i], raw[k])) k--;
      out.push(raw[k]);
      i = k;
    }
    let r = out;
    for (let pass = 0; pass < 3; pass++) {
      const s = [r[0]];
      for (let i = 0; i + 1 < r.length; i++) {
        const A = r[i],
          B = r[i + 1],
          L = Math.hypot(B[0] - A[0], B[2] - A[2]),
          k = Math.min(0.25, 0.45 / Math.max(L, 0.01)),
          m = t => {
            const x = A[0] + (B[0] - A[0]) * t,
              z = A[2] + (B[2] - A[2]) * t,
              y = A[1] + (B[1] - A[1]) * t;
            return [x, this.floor(x, z, y, 0.9) ?? y, z];
          };
        if (i > 0) s.push(m(k));
        if (i + 2 < r.length) s.push(m(1 - k));
      }
      s.push(r[r.length - 1]);
      r = s;
    }
    return r;
  }
}
/** Шаг свободной ходьбы: сдвиг (dx, dz) из точки pos (глаз) со стопой на высоте foot. Скользит вдоль препятствий. → { x, z, foot } или null. */
export function stroll(walker, x0, z0, foot, dx, dz) {
  const near = walker.floor(x0, z0, foot, 0.6) ?? foot,
    stuck = walker.blocker(x0, near, z0),
    L = Math.hypot(dx, dz);
  if (L < 1e-5) return null;
  for (const a of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.35, -1.35]) {
    const c = Math.cos(a),
      s = Math.sin(a),
      x = x0 + (dx * c - dz * s) * c,
      z = z0 + (dz * c + dx * s) * c,
      h = walker.floor(x, z, near, 0.3);
    if (h === null || (!stuck && walker.blocker(x, h, z))) continue;
    return { x, z, foot: h };
  }
  return null;
}
/** Ход по винтовой лестнице: шаг вперёд или назад вдоль марша, взгляд поворачивается вместе с ним. → { x, z, foot, turn } или null, если лестницы под ногами нет. */
export function spiralStep(x, z, foot, dx, dz) {
  const p = spiralAt(x, z),
    s = SPIRAL;
  if (
    p.u < 1 ||
    p.u > s.turn - 1 ||
    p.r < s.walk[0] - 0.05 ||
    p.r > s.walk[1] + 0.05 ||
    Math.abs(foot - s.y0 - ((s.y1 - s.y0) * p.u) / s.turn) > 0.35
  )
    return null;
  const a = ((s.from - p.u) * Math.PI) / 180,
    tx = Math.sin(a),
    tz = -Math.cos(a),
    along = dx * tx + dz * tz,
    r = p.r + (0.74 - p.r) * 0.06,
    u = p.u + ((along / r) * 180) / Math.PI,
    b = ((s.from - u) * Math.PI) / 180;
  return {
    x: s.x + Math.cos(b) * r,
    z: s.z + Math.sin(b) * r,
    foot: s.y0 + (s.y1 - s.y0) * Math.min(1, Math.max(0, u / s.turn)),
    turn: ((u - p.u) * Math.PI) / 180,
  };
}
/** Расстояние по лучу до тела (или null). pad — запас толщины. */
export function rayBox(b, o, d, pad = 0.03) {
  const lo = [-b.hx - pad, b.y0, -b.hz - pad],
    hi = [b.hx + pad, b.y1, b.hz + pad],
    x = o[0] - b.x,
    z = o[2] - b.z,
    O = [b.c * x - b.s * z, o[1], b.s * x + b.c * z],
    D = [b.c * d[0] - b.s * d[2], d[1], b.s * d[0] + b.c * d[2]];
  let a = 0,
    e = 1e9;
  for (let k = 0; k < 3; k++) {
    if (Math.abs(D[k]) < 1e-9) {
      if (O[k] < lo[k] || O[k] > hi[k]) return null;
      continue;
    }
    const u = (lo[k] - O[k]) / D[k],
      v = (hi[k] - O[k]) / D[k];
    a = Math.max(a, Math.min(u, v));
    e = Math.min(e, Math.max(u, v));
  }
  return a <= e ? a : null;
}
/** Куда указывает луч: первая поверхность под ногами — пол, ступень, площадка, земля. */
export function groundHit(o, d, far = 18) {
  if (d[1] > -0.02) return null;
  let y0 = o[1];
  for (let t = 0.2; t < far; t += 0.05) {
    const x = o[0] + d[0] * t,
      y = o[1] + d[1] * t,
      z = o[2] + d[2] * t;
    for (const h of supports(x, z)) if (y0 + 0.08 > h && y <= h) return { at: [x, h, z], t };
    y0 = y;
  }
  return null;
}
/** Точки пути с шагом ds и высотой по опоре; возвращает ещё и длину. */
export function sampleTrack(walker, pts, ds = 0.1) {
  const out = [pts[0].slice()];
  let y = pts[0][1],
    len = 0;
  for (let i = 1; i < pts.length; i++) {
    const A = pts[i - 1],
      B = pts[i],
      L = Math.hypot(B[0] - A[0], B[2] - A[2]),
      n = Math.max(1, Math.round(L / ds));
    for (let k = 1; k <= n; k++) {
      const x = A[0] + ((B[0] - A[0]) * k) / n,
        z = A[2] + ((B[2] - A[2]) * k) / n;
      y = walker.floor(x, z, y, 0.45) ?? y;
      out.push([x, y, z]);
    }
    len += L;
  }
  for (let pass = 0; pass < 2; pass++) {
    const h = out.map(p => p[1]);
    for (let i = 1; i < out.length - 1; i++) {
      let s = 0,
        c = 0;
      for (let k = Math.max(0, i - 2); k <= Math.min(out.length - 1, i + 2); k++) {
        s += h[k];
        c++;
      }
      out[i][1] = s / c;
    }
  } // походка сглаживает кромки ступеней
  return { points: out, length: len };
}

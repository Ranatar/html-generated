// Построитель сеток без three.js: один и тот же код работает в браузере, в проверках и при запекании света.
// Порядок вершин детерминирован — по нему ложатся запечённые данные (см. bake/).
// Пакет (batch) = зона + слой + материал. UV — в метрах, размер повтора задаёт материал.

const IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const mul = (a, b) => {
  const r = new Array(12);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 4; j++)
      r[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j === 3 ? a[i * 4 + 3] : 0);
  return r;
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const len = a => Math.hypot(a[0], a[1], a[2]);

/** Повторяемый датчик случайных чисел. */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Mesher {
  constructor() {
    this.batches = new Map();
    this.m = IDENT;
    this.zone = 'house';
    this.layer = 'shell';
    this.matId = 'plaster';
    this.tess = 0.28;
  }
  in(zone, layer, fn) {
    const z = this.zone,
      l = this.layer;
    this.zone = zone;
    this.layer = layer;
    fn();
    this.zone = z;
    this.layer = l;
    return this;
  }
  mat(id) {
    this.matId = id;
    return this;
  }
  /** Сдвиг, поворот вокруг Y и необязательный масштаб для вложенных построений. */
  at(x, y, z, ry, fn, sc = 1) {
    const c = Math.cos(ry) * sc,
      s = Math.sin(ry) * sc,
      keep = this.m;
    this.m = mul(keep, [c, 0, s, x, 0, sc, 0, y, -s, 0, c, z]);
    fn();
    this.m = keep;
    return this;
  }
  /** Наклон вокруг X (axis = 0) или Z (axis = 2). */
  tilt(axis, a, fn) {
    const c = Math.cos(a),
      s = Math.sin(a),
      keep = this.m;
    this.m = mul(keep, axis === 0 ? [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0] : [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]);
    fn();
    this.m = keep;
    return this;
  }
  batch() {
    const key = this.zone + '|' + this.layer + '|' + this.matId;
    let b = this.batches.get(key);
    if (!b)
      this.batches.set(
        key,
        (b = { key, zone: this.zone, layer: this.layer, mat: this.matId, pos: [], nor: [], uv: [], idx: [] })
      );
    return b;
  }
  v(b, p, n, u, w) {
    const m = this.m,
      i = b.pos.length / 3;
    b.pos.push(
      m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3],
      m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7],
      m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]
    );
    const q = norm([
      m[0] * n[0] + m[1] * n[1] + m[2] * n[2],
      m[4] * n[0] + m[5] * n[1] + m[6] * n[2],
      m[8] * n[0] + m[9] * n[1] + m[10] * n[2],
    ]);
    b.nor.push(q[0], q[1], q[2]);
    b.uv.push(u, w);
    return i;
  }
  /** Плоская сетка: o + u·us[i] + v·vs[j]; skip(i, j) пропускает ячейку. Лицо — по u × v. */
  grid(o, u, v, us, vs, skip = null, uv0 = [0, 0]) {
    const b = this.batch(),
      n = norm(cross(u, v)),
      id = new Int32Array(us.length * vs.length).fill(-1);
    const at = (i, j) => {
      const k = j * us.length + i;
      if (id[k] >= 0) return id[k];
      const a = us[i],
        c = vs[j];
      return (id[k] = this.v(
        b,
        [o[0] + u[0] * a + v[0] * c, o[1] + u[1] * a + v[1] * c, o[2] + u[2] * a + v[2] * c],
        n,
        a + uv0[0],
        c + uv0[1]
      ));
    };
    for (let j = 0; j + 1 < vs.length; j++)
      for (let i = 0; i + 1 < us.length; i++) {
        if (skip && skip((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2)) continue;
        const A = at(i, j),
          B = at(i + 1, j),
          C = at(i + 1, j + 1),
          D = at(i, j + 1);
        if ((i + j) & 1) b.idx.push(A, B, C, A, C, D);
        else b.idx.push(A, B, D, B, C, D);
      }
    return this;
  }
  /** Деления отрезка не длиннее step, обязательно проходящие через точки breaks. */
  cuts(a, b, breaks = [], step = this.tess) {
    const pts = [a, ...breaks.filter(x => x > a + 1e-4 && x < b - 1e-4).sort((x, y) => x - y), b],
      out = [a];
    for (let i = 1; i < pts.length; i++) {
      if (pts[i] - pts[i - 1] < 1e-5) continue;
      const n = Math.max(1, Math.ceil((pts[i] - pts[i - 1]) / step - 1e-6));
      for (let k = 1; k <= n; k++) out.push(pts[i - 1] + ((pts[i] - pts[i - 1]) * k) / n);
    }
    return out;
  }
  /** Четырёхугольник по углам (обход против часовой стрелки с лица). */
  quad(a, b, c, d, step = this.tess) {
    const U = sub(b, a),
      V = sub(d, a),
      lu = len(U),
      lv = len(V);
    if (lu < 1e-5 || lv < 1e-5) return this;
    const W2 = sub(c, a),
      flat = Math.abs(W2[0] - U[0] - V[0]) + Math.abs(W2[1] - U[1] - V[1]) + Math.abs(W2[2] - U[2] - V[2]) < 1e-5;
    if (flat) return this.grid(a, norm(U), norm(V), this.cuts(0, lu, [], step), this.cuts(0, lv, [], step));
    const bt = this.batch(),
      nu = Math.max(1, Math.ceil(Math.max(lu, len(sub(c, d))) / step)),
      nv = Math.max(1, Math.ceil(Math.max(lv, len(sub(c, b))) / step));
    const n = norm(cross(sub(c, a), sub(d, b))),
      base = bt.pos.length / 3;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const s = i / nu,
          t = j / nv,
          p = [0, 1, 2].map(k => (a[k] * (1 - s) + b[k] * s) * (1 - t) + (d[k] * (1 - s) + c[k] * s) * t);
        this.v(bt, p, n, s * lu, t * lv);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const k = base + j * (nu + 1) + i;
        bt.idx.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1);
      }
    return this;
  }
  /** Четырёхугольник с заданными текстурными координатами вершин. */
  /** Оконное стекло: две грани, развёртка в долях переплёта — nx × ny стёкол, каждое от 0 до 1. */
  pane(w, h, d, x, y, z, nx = 1, ny = 1) {
    const x0 = x - w / 2,
      x1 = x + w / 2,
      y1 = y + h,
      f = z + d / 2,
      k = z - d / 2;
    this.quadUV(
      [x0, y, f],
      [x1, y, f],
      [x1, y1, f],
      [x0, y1, f],
      [[0, 0], [nx, 0], [nx, ny], [0, ny]]
    );
    return this.quadUV(
      [x1, y, k],
      [x0, y, k],
      [x0, y1, k],
      [x1, y1, k],
      [[nx, 0], [0, 0], [0, ny], [nx, ny]]
    );
  }
  quadUV(a, b, c, d, uv) {
    const bt = this.batch(),
      n = norm(cross(sub(b, a), sub(d, a))),
      i = [a, b, c, d].map((p, k) => this.v(bt, p, n, ...uv[k]));
    bt.idx.push(i[0], i[1], i[2], i[0], i[2], i[3]);
    return this;
  }
  tri(a, b, c) {
    const bt = this.batch(),
      n = norm(cross(sub(b, a), sub(c, a))),
      U = norm(sub(b, a)),
      V = cross(n, U);
    const f = p => {
      const d = sub(p, a);
      return [d[0] * U[0] + d[1] * U[1] + d[2] * U[2], d[0] * V[0] + d[1] * V[1] + d[2] * V[2]];
    };
    bt.idx.push(...[a, b, c].map(p => this.v(bt, p, n, ...f(p))));
    return this;
  }
  /** Короб: центр по X и Z, низ на y. faces — строка из l r b t k f (лево, право, низ, верх, зад, перед). */
  box(w, h, d, x = 0, y = 0, z = 0, faces = 'lrbtkf', step = this.tess) {
    const x0 = x - w / 2,
      x1 = x + w / 2,
      y1 = y + h,
      z0 = z - d / 2,
      z1 = z + d / 2;
    const X = this.cuts(0, w, [], step),
      Y = this.cuts(0, h, [], step),
      Z = this.cuts(0, d, [], step);
    if (faces.includes('f')) this.grid([x0, y, z1], [1, 0, 0], [0, 1, 0], X, Y);
    if (faces.includes('k')) this.grid([x1, y, z0], [-1, 0, 0], [0, 1, 0], X, Y);
    if (faces.includes('r')) this.grid([x1, y, z1], [0, 0, -1], [0, 1, 0], Z, Y);
    if (faces.includes('l')) this.grid([x0, y, z0], [0, 0, 1], [0, 1, 0], Z, Y);
    if (faces.includes('t')) this.grid([x0, y1, z1], [1, 0, 0], [0, 0, -1], X, Z);
    if (faces.includes('b')) this.grid([x0, y, z0], [1, 0, 0], [0, 0, 1], X, Z);
    return this;
  }
  /** Тело вращения: profile = [[r, y], …] снизу вверх; изломы круче 35° дают кромку. */
  lathe(profile, seg, x = 0, y = 0, z = 0, a0 = 0, a1 = Math.PI * 2) {
    const b = this.batch(),
      rows = [];
    for (let i = 0; i + 1 < profile.length; i++) {
      const [r0, y0] = profile[i],
        [r1, y1] = profile[i + 1],
        d = Math.hypot(r1 - r0, y1 - y0);
      if (d < 1e-6) continue;
      const n = [(y1 - y0) / d, (r0 - r1) / d],
        last = rows[rows.length - 1];
      if (last && last.n[0] * n[0] + last.n[1] * n[1] > 0.82) {
        last.end = norm([last.n[0] + n[0], last.n[1] + n[1], 0]);
        rows.push({ r0, y0, r1, y1, n, start: last.end });
      } else rows.push({ r0, y0, r1, y1, n });
    }
    let run = 0;
    for (const q of rows) {
      const s = q.start || q.n,
        e = q.end || q.n,
        L = Math.hypot(q.r1 - q.r0, q.y1 - q.y0),
        base = b.pos.length / 3,
        rm = Math.max(q.r0, q.r1);
      for (let i = 0; i <= seg; i++) {
        const a = a0 + ((a1 - a0) * i) / seg,
          c = Math.sin(a),
          k = Math.cos(a);
        this.v(b, [x + q.r0 * c, y + q.y0, z + q.r0 * k], [s[0] * c, s[1], s[0] * k], (a - a0) * rm, run);
        this.v(b, [x + q.r1 * c, y + q.y1, z + q.r1 * k], [e[0] * c, e[1], e[0] * k], (a - a0) * rm, run + L);
      }
      for (let i = 0; i < seg; i++) {
        const k = base + i * 2;
        if (q.r0 > 1e-6) b.idx.push(k, k + 2, k + 1);
        if (q.r1 > 1e-6) b.idx.push(k + 2, k + 3, k + 1);
      }
      run += L;
    }
    return this;
  }
  cyl(r0, r1, h, seg, x = 0, y = 0, z = 0, caps = true) {
    return this.lathe(
      caps
        ? [[0, 0], [r0, 0], [r1, h], [0, h]]
        : [[r0, 0], [r1, h]],
      seg,
      x,
      y,
      z
    );
  }
  ball(r, seg, x = 0, y = 0, z = 0, sy = 1) {
    const p = [],
      n = Math.max(4, seg >> 1);
    for (let i = 0; i <= n; i++) {
      const a = -Math.PI / 2 + (Math.PI * i) / n;
      p.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r * sy]);
    }
    return this.lathe(p, seg, x, y, z);
  }
  /** Труба вдоль ломаной. */
  tube(pts, r, seg = 8, closed = false) {
    const b = this.batch(),
      base = b.pos.length / 3,
      n = pts.length;
    let up = [0, 1, 0],
      run = 0;
    for (let i = 0; i < n; i++) {
      const p = pts[i],
        a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)],
        c = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)],
        t = norm(sub(c, a));
      if (Math.abs(t[0] * up[0] + t[1] * up[1] + t[2] * up[2]) > 0.98)
        up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const s = norm(cross(t, up)),
        w = cross(s, t);
      up = w;
      if (i) run += len(sub(p, pts[i - 1]));
      const rr = Array.isArray(r) ? r[i] : r;
      for (let k = 0; k <= seg; k++) {
        const q = (2 * Math.PI * k) / seg,
          d = [0, 1, 2].map(j => s[j] * Math.cos(q) + w[j] * Math.sin(q));
        this.v(
          b,
          [0, 1, 2].map(j => p[j] + d[j] * rr),
          d,
          run,
          q * rr
        );
      }
    }
    const rows = closed ? n : n - 1;
    for (let i = 0; i < rows; i++)
      for (let k = 0; k < seg; k++) {
        const A = base + i * (seg + 1) + k,
          B = base + ((i + 1) % n) * (seg + 1) + k;
        b.idx.push(A, B, A + 1, B, B + 1, A + 1);
      }
    return this;
  }
  /** Профиль [[вынос, высота], …] вдоль ломаной в плане [[x, z], …]; вынос — вправо по ходу. Углы на ус. */
  molding(profile, path, y, closed = false, step = 0.6) {
    const b = this.batch(),
      n = path.length,
      dir = [];
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = path[i],
        c = path[(i + 1) % n],
        l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      dir.push([(c[0] - a[0]) / l, (c[1] - a[1]) / l, l]);
    }
    const right = d => [-d[1], d[0]];
    const miter = i => {
      const p = closed ? dir[(i - 1 + dir.length) % dir.length] : dir[Math.max(0, i - 1)],
        q = closed ? dir[i % dir.length] : dir[Math.min(dir.length - 1, i)];
      const a = right(p),
        c = right(q),
        s = [a[0] + c[0], a[1] + c[1]],
        k = 2 / (s[0] * s[0] + s[1] * s[1]);
      return [s[0] * k, s[1] * k];
    };
    for (let i = 0; i < dir.length; i++) {
      const A = path[i],
        B = path[(i + 1) % n],
        mA = miter(i),
        mB = miter(i + 1),
        d = dir[i],
        r = right(d),
        cut = this.cuts(0, 1, [], step / d[2]);
      let run = 0;
      for (let k = 0; k + 1 < profile.length; k++) {
        const [o0, h0] = profile[k],
          [o1, h1] = profile[k + 1],
          L = Math.hypot(o1 - o0, h1 - h0);
        if (L < 1e-6) continue;
        // обход профиля снизу вверх: лицо наружу
        const nn = [(h1 - h0) / L, (o0 - o1) / L],
          N = [r[0] * nn[0], nn[1], r[1] * nn[0]],
          base = b.pos.length / 3;
        for (const t of cut)
          for (const [o, h, w] of [[o0, h0, 0], [o1, h1, L]]) {
            const ax = A[0] + mA[0] * o,
              az = A[1] + mA[1] * o,
              bx = B[0] + mB[0] * o,
              bz = B[1] + mB[1] * o;
            this.v(b, [ax + (bx - ax) * t, y + h, az + (bz - az) * t], N, t * d[2], run + w);
          }
        for (let j = 0; j + 1 < cut.length; j++) {
          const q = base + j * 2;
          b.idx.push(q, q + 2, q + 1, q + 2, q + 3, q + 1);
        }
        run += L;
      }
    }
    return this;
  }
  /** Мягкий короб со скруглёнными рёбрами; puff — выпуклость верхней грани (подушки). */
  rbox(w, h, d, r, x = 0, y = 0, z = 0, puff = 0, seg = 3) {
    r = Math.min(r, w / 2, h / 2, d / 2);
    const b = this.batch(),
      hx = w / 2 - r,
      hy = h / 2 - r,
      hz = d / 2 - r,
      cy = y + h / 2;
    const face = (ax, ay, az, U, V) => {
      const axis = L => {
        const o = [],
          e = L.h,
          m = Math.max(1, Math.ceil((2 * e) / Math.max(0.22, e / 30)));
        for (let i = 0; i <= seg; i++) o.push([-e, -Math.PI / 4 + ((Math.PI / 4) * i) / seg]);
        for (let i = 1; i < m; i++) o.push([-e + (2 * e * i) / m, 0]);
        for (let i = 0; i <= seg; i++) o.push([e, ((Math.PI / 4) * i) / seg]);
        return o;
      };
      const us = axis(U),
        vs = axis(V),
        base = b.pos.length / 3;
      for (const [vo, va] of vs)
        for (const [uo, ua] of us) {
          const tu = Math.tan(ua),
            tv = Math.tan(va),
            N = norm([ax + U.d[0] * tu + V.d[0] * tv, ay + U.d[1] * tu + V.d[1] * tv, az + U.d[2] * tu + V.d[2] * tv]);
          const p = [
            ax * hx + U.d[0] * uo + V.d[0] * vo + N[0] * r,
            ay * hy + U.d[1] * uo + V.d[1] * vo + N[1] * r,
            az * hz + U.d[2] * uo + V.d[2] * vo + N[2] * r,
          ];
          if (puff && p[1] > 0) {
            const q = (1 - (p[0] / (w / 2)) ** 2) * (1 - (p[2] / (d / 2)) ** 2);
            p[1] += puff * Math.max(0, q);
          }
          this.v(
            b,
            [x + p[0], cy + p[1], z + p[2]],
            N,
            U.d[0] * p[0] + U.d[1] * p[1] + U.d[2] * p[2],
            V.d[0] * p[0] + V.d[1] * p[1] + V.d[2] * p[2]
          );
        }
      const n = us.length;
      for (let j = 0; j + 1 < vs.length; j++)
        for (let i = 0; i + 1 < n; i++) {
          const k = base + j * n + i;
          b.idx.push(k, k + 1, k + n + 1, k, k + n + 1, k + n);
        }
    };
    const X = { d: [1, 0, 0], h: hx },
      Y = { d: [0, 1, 0], h: hy },
      Z = { d: [0, 0, 1], h: hz },
      nX = { d: [-1, 0, 0], h: hx },
      nZ = { d: [0, 0, -1], h: hz };
    face(0, 0, 1, X, Y);
    face(0, 0, -1, nX, Y);
    face(1, 0, 0, nZ, Y);
    face(-1, 0, 0, Z, Y);
    face(0, 1, 0, X, nZ);
    face(0, -1, 0, X, Z);
    return this;
  }
  /** Произвольная поверхность f(s, t) → [x, y, z], s, t ∈ [0, 1]; нормали по разностям. */
  surface(f, nu, nv, uvw = 1, uvh = 1) {
    const b = this.batch(),
      base = b.pos.length / 3,
      e = 1e-3;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const s = i / nu,
          t = j / nv,
          p = f(s, t),
          at = (s, t) => cross(sub(f(s + e, t), f(s - e, t)), sub(f(s, t + e), f(s, t - e)));
        let c = at(s, t);
        // в полюсе и на стянутом крае касательные вырождены: нормаль берётся чуть внутри поверхности
        if (Math.hypot(...c) < 1e-13) c = at(s + (0.5 - s) * 0.04, t + (0.5 - t) * 0.04);
        this.v(b, p, norm(c), s * uvw, t * uvh);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const k = base + j * (nu + 1) + i;
        b.idx.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1);
      }
    return this;
  }
  finish() {
    const out = [];
    let verts = 0,
      tris = 0;
    for (const b of this.batches.values()) {
      if (!b.idx.length) continue;
      const q = {
        key: b.key,
        zone: b.zone,
        layer: b.layer,
        mat: b.mat,
        first: verts,
        pos: new Float32Array(b.pos),
        nor: new Float32Array(b.nor),
        uv: new Float32Array(b.uv),
        idx: new Uint32Array(b.idx),
      };
      verts += q.pos.length / 3;
      tris += q.idx.length / 3;
      out.push(q);
    }
    return { batches: out, verts, tris };
  }
}

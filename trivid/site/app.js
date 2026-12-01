(() => {
  // src/core/model.js
  var VIEWS = ["front", "side", "top"];
  var SIZES = [16, 24, 32, 48, 64];
  var DEFAULT_PALETTE = ["#000000", "#3b3f46", "#8a8f98", "#d8d4cc", "#8c5a3c", "#c9874e", "#4f7a3a", "#3f6fb0", "#9a3f4a", "#e0c25a", "#ffffff"];
  var uid = 1;
  var newId = () => "p" + Date.now().toString(36) + (uid++).toString(36);
  function emptyViews(N) {
    return { front: new Uint8Array(N * N), side: new Uint8Array(N * N), top: new Uint8Array(N * N) };
  }
  function partData(N) {
    return { off: [0, 0, 0], col: emptyViews(N), ins: emptyViews(N) };
  }
  function cloneData(d) {
    return { off: d.off.slice(), col: mapViews(d.col, (a) => a.slice()), ins: mapViews(d.ins, (a) => a.slice()) };
  }
  function mapViews(v, fn) {
    return { front: fn(v.front, "front"), side: fn(v.side, "side"), top: fn(v.top, "top") };
  }
  function newProject(N = 32) {
    const id = newId();
    return {
      N,
      palette: DEFAULT_PALETTE.slice(),
      fps: 8,
      sym: false,
      parts: [{ id, name: "Основа", mode: "add", kind: "views", visible: true }],
      frames: [{ data: { [id]: partData(N) }, edits: /* @__PURE__ */ new Map() }]
    };
  }
  function cloneFrame(f) {
    const data = {};
    for (const k in f.data) data[k] = cloneData(f.data[k]);
    return { data, edits: new Map(f.edits) };
  }
  function cloneProject(p) {
    return { ...p, palette: p.palette.slice(), parts: p.parts.map((x) => ({ ...x })), frames: p.frames.map(cloneFrame) };
  }
  function addPart(p, opts = {}) {
    const id = newId();
    const meta = { id, name: opts.name || "Часть " + (p.parts.length + 1), mode: opts.mode || "add", kind: opts.kind || "views", visible: true };
    p.parts.push(meta);
    for (const f of p.frames) f.data[id] = opts.from ? cloneData(f.data[opts.from]) : partData(p.N);
    return meta;
  }
  function removePart(p, id) {
    if (p.parts.length < 2) return false;
    p.parts = p.parts.filter((x) => x.id !== id);
    for (const f of p.frames) delete f.data[id];
    return true;
  }
  var nonEmpty = (a) => {
    for (let i = 0; i < a.length; i++) if (a[i]) return true;
    return false;
  };
  function partVoxels(N, kind, d, cb) {
    const F = d.col.front, S2 = d.col.side, T = d.col.top, IF = d.ins.front, IS = d.ins.side, IT = d.ins.top;
    const fe = nonEmpty(F), se = nonEmpty(S2), te = nonEmpty(T);
    if (kind === "lathe") {
      if (!fe) return;
      const h = N / 2;
      for (let y = 0; y < N; y++) {
        const r0 = (N - 1 - y) * N;
        for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
          const r = Math.hypot(x + 0.5 - h, z + 0.5 - h);
          const xr = Math.floor(h + r);
          if (xr >= N) continue;
          const xl = N - 1 - xr;
          const v = F[r0 + xr] || F[r0 + xl];
          if (!v) continue;
          let tv = 0;
          if (te) {
            tv = T[z * N + x];
            if (!tv || y > N - 1 - IT[z * N + x]) continue;
          }
          cb(x, y, z, v, v, te ? tv : v);
        }
      }
      return;
    }
    if (!fe && !se && !te) return;
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) {
      const r0 = (N - 1 - y) * N, si = r0 + N - 1 - z;
      const sv = S2[si];
      if (se && !sv) continue;
      for (let x = 0; x < N; x++) {
        let fv = 0, tv = 0;
        if (fe) {
          fv = F[r0 + x];
          if (!fv || z > N - 1 - IF[r0 + x]) continue;
        }
        if (se && x > N - 1 - IS[si]) continue;
        if (te) {
          tv = T[z * N + x];
          if (!tv || y > N - 1 - IT[z * N + x]) continue;
        }
        const cz = fe ? fv : se ? sv : tv, cx = se ? sv : fe ? fv : tv, cy = te ? tv : fe ? fv : sv;
        cb(x, y, z, cz, cx, cy);
      }
    }
  }
  function buildVolume(p, frameIndex = 0) {
    const N = p.N, M = N * N * N, f = p.frames[frameIndex];
    const occ = new Uint8Array(M), cx = new Uint8Array(M), cy = new Uint8Array(M), cz = new Uint8Array(M), pid = new Uint8Array(M);
    const dead = {};
    p.parts.forEach((meta, pi) => {
      const d = f.data[meta.id];
      if (!d) return;
      const pr = emptyViews(N);
      const [ox, oy, oz] = d.off, add = meta.mode !== "sub";
      partVoxels(N, meta.kind, d, (x, y, z, c0, c1, c2) => {
        pr.front[(N - 1 - y) * N + x] = 1;
        pr.side[(N - 1 - y) * N + N - 1 - z] = 1;
        pr.top[z * N + x] = 1;
        if (!meta.visible) return;
        const X = x + ox, Y = y + oy, Z = z + oz;
        if (X < 0 || Y < 0 || Z < 0 || X >= N || Y >= N || Z >= N) return;
        const i = X + N * (Y + N * Z);
        if (add) {
          occ[i] = c0;
          cz[i] = c0;
          cx[i] = c1;
          cy[i] = c2;
          pid[i] = pi + 1;
        } else {
          occ[i] = 0;
          cx[i] = cy[i] = cz[i] = pid[i] = 0;
        }
      });
      const dm = emptyViews(N);
      for (const q of VIEWS) {
        if (meta.kind === "lathe" && q === "side") continue;
        const c = d.col[q], m = dm[q], P = pr[q];
        for (let i = 0; i < c.length; i++) if (c[i] && !P[i]) m[i] = 1;
      }
      dead[meta.id] = dm;
    });
    for (const [i, v] of f.edits) {
      if (i < 0 || i >= M) continue;
      if (v) {
        occ[i] = cx[i] = cy[i] = cz[i] = v;
        if (!pid[i]) pid[i] = 255;
      } else {
        occ[i] = cx[i] = cy[i] = cz[i] = pid[i] = 0;
      }
    }
    let count = 0, minY = N;
    const proj = emptyViews(N);
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!occ[x + N * (y + N * z)]) continue;
      count++;
      if (y < minY) minY = y;
      proj.front[(N - 1 - y) * N + x] = 1;
      proj.side[(N - 1 - y) * N + N - 1 - z] = 1;
      proj.top[z * N + x] = 1;
    }
    return { N, occ, cx, cy, cz, pid, count, minY: count ? minY : 0, dead, proj };
  }
  function asymmetry(vol2) {
    const { N, occ } = vol2;
    let n = 0;
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N / 2; x++) {
      const a = occ[x + N * (y + N * z)] !== 0, b = occ[N - 1 - x + N * (y + N * z)] !== 0;
      if (a !== b) n++;
    }
    return n;
  }
  function localToWorldProj(N, q, off2, lx, ly) {
    const [ox, oy, oz] = off2;
    let a, b;
    if (q === "front") {
      a = lx + ox;
      b = ly - oy;
    } else if (q === "side") {
      a = lx - oz;
      b = ly - oy;
    } else {
      a = lx + ox;
      b = ly + oz;
    }
    if (a < 0 || b < 0 || a >= N || b >= N) return -1;
    return b * N + a;
  }
  function resampleProject(p, n1) {
    const n0 = p.N;
    const rs = (a) => {
      const o = new Uint8Array(n1 * n1);
      for (let y = 0; y < n1; y++) for (let x = 0; x < n1; x++) o[y * n1 + x] = a[(y * n0 / n1 | 0) * n0 + (x * n0 / n1 | 0)];
      return o;
    };
    const rsIns = (a) => {
      const o = rs(a);
      const k = n1 / n0;
      for (let i = 0; i < o.length; i++) o[i] = Math.min(n1 - 1, Math.round(o[i] * k));
      return o;
    };
    for (const f of p.frames) {
      for (const id in f.data) {
        const d = f.data[id];
        d.col = mapViews(d.col, rs);
        d.ins = mapViews(d.ins, rsIns);
        d.off = d.off.map((v) => Math.round(v * n1 / n0));
      }
      const e = /* @__PURE__ */ new Map();
      for (const [i, v] of f.edits) {
        const x = i % n0, y = (i / n0 | 0) % n0, z = i / (n0 * n0) | 0;
        const X = Math.floor(x * n1 / n0), Y = Math.floor(y * n1 / n0), Z = Math.floor(z * n1 / n0);
        e.set(X + n1 * (Y + n1 * Z), v);
      }
      f.edits = e;
    }
    p.N = n1;
  }
  var hex2rgb = (h) => {
    const n = parseInt(h.slice(1), 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  var rgb2hex = (r, g, b) => "#" + (1 << 24 | r << 16 | g << 8 | b).toString(16).slice(1);
  function nearestColor(prgb, r, g, b) {
    let best = 1, bd = 1e12;
    for (let j = 0; j < prgb.length; j++) {
      const p = prgb[j], d = (p[0] - r) ** 2 * 0.3 + (p[1] - g) ** 2 * 0.59 + (p[2] - b) ** 2 * 0.11;
      if (d < bd) {
        bd = d;
        best = j + 1;
      }
    }
    return best;
  }
  function rect(a, N, x0, y0, x1, y1, v = 1) {
    for (let y = Math.max(0, y0); y <= Math.min(N - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(N - 1, x1); x++) a[y * N + x] = v;
  }
  function ell(a, N, cx, cy, rx, ry, v = 1) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) a[y * N + x] = v;
  }
  function example(name) {
    const p = newProject(32), N = 32, id0 = p.parts[0].id, d0 = p.frames[0].data[id0];
    if (name === "chair") {
      const F = d0.col.front, S2 = d0.col.side, T = d0.col.top;
      rect(F, N, 8, 6, 23, 19);
      rect(F, N, 11, 9, 20, 15, 0);
      rect(F, N, 8, 20, 9, 29);
      rect(F, N, 22, 20, 23, 29);
      rect(S2, N, 22, 6, 23, 29);
      rect(S2, N, 8, 18, 23, 19);
      rect(S2, N, 8, 20, 9, 29);
      rect(T, N, 8, 8, 23, 23);
      p.parts[0].name = "Стул";
    } else if (name === "rotunda") {
      p.parts[0].name = "Стены";
      for (const q of ["front", "side"]) {
        const a = d0.col[q];
        rect(a, N, 4, 10, 27, 26);
        rect(a, N, 3, 8, 28, 9);
        rect(a, N, 9, 16, 22, 26, 0);
        ell(a, N, 16, 16, 6.5, 6.5, 0);
        rect(a, N, 2, 27, 29, 29);
      }
      ell(d0.col.top, N, 16, 16, 13.95, 13.95);
      const dome = addPart(p, { name: "Купол", kind: "lathe" }), dd = p.frames[0].data[dome.id];
      ell(dd.col.front, N, 16, 8, 11, 7);
      rect(dd.col.front, N, 0, 8, 31, 31, 0);
      rect(dd.col.front, N, 15, 0, 16, 1, 1);
      for (let i = 0; i < N * N; i++) if (dd.col.front[i]) dd.col.front[i] = 8;
    } else if (name === "man") {
      p.parts[0].name = "Туловище";
      const F = d0.col.front, S2 = d0.col.side, T = d0.col.top;
      rect(F, N, 11, 10, 20, 20, 8);
      rect(S2, N, 13, 10, 18, 20, 8);
      ell(T, N, 16, 16, 5.2, 3.2, 8);
      const h = [];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const X = (x + 0.5 - 16) / 2.1, Y = -(y + 0.5 - 14.6) / 2.1, a = X * X + Y * Y - 1;
        if (a * a * a - X * X * Y * Y * Y <= 0) F[y * N + x] = 9;
      }
      const head = addPart(p, { name: "Голова", kind: "lathe" }), hd = p.frames[0].data[head.id];
      ell(hd.col.front, N, 16, 5.5, 3.6, 3.8, 4);
      rect(hd.col.front, N, 15, 9, 16, 9, 4);
      const arms = addPart(p, { name: "Руки" }), ad = p.frames[0].data[arms.id];
      rect(ad.col.front, N, 8, 10, 10, 19, 8);
      rect(ad.col.front, N, 21, 10, 23, 19, 8);
      rect(ad.col.side, N, 14, 10, 17, 19, 8);
      const legs = addPart(p, { name: "Ноги" }), ld = p.frames[0].data[legs.id];
      rect(ld.col.front, N, 11, 21, 14, 30, 2);
      rect(ld.col.front, N, 17, 21, 20, 30, 2);
      rect(ld.col.side, N, 13, 21, 18, 30, 2);
      p.sym = true;
    }
    return p;
  }

  // src/core/camera.js
  var norm = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  var basisFromF = (f) => {
    const r = norm([-f[2], 0, f[0]]);
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    return { r, u: norm(u) };
  };
  function freeCamera(N, rotDeg, pitchDeg, ppu) {
    const th = rotDeg * Math.PI / 180, ph = pitchDeg * Math.PI / 180;
    const ct = Math.cos(th), st = Math.sin(th), cp = Math.cos(ph), sp = Math.sin(ph);
    const f = [-st * cp, -sp, -ct * cp];
    const { r, u } = basisFromF(f);
    const W = Math.ceil(N * Math.sqrt(3) * ppu) + 2, H = W, C = N / 2, D = N * 2;
    return {
      type: "free",
      N,
      W,
      H,
      d: f,
      dirNorm: f,
      r,
      u,
      f,
      angle: rotDeg,
      origin(px, py, o) {
        const sx = (px + 0.5 - W / 2) / ppu, sy = (H / 2 - py - 0.5) / ppu;
        o[0] = C + r[0] * sx + u[0] * sy - f[0] * D;
        o[1] = C + r[1] * sx + u[1] * sy - f[1] * D;
        o[2] = C + r[2] * sx + u[2] * sy - f[2] * D;
      },
      project(p) {
        const x = p[0] - C, y = p[1] - C, z = p[2] - C;
        return [W / 2 + (x * r[0] + y * r[1] + z * r[2]) * ppu, H / 2 - (x * u[0] + y * u[1] + z * u[2]) * ppu];
      }
    };
  }
  function pixelFrameSize(N, k, h) {
    const n = N / 2;
    const diagW = 2 * k * (2 * n), diagH = k * (2 * n) + h * n;
    const axW = 2 * k * n, axH = k * n + h * n;
    const W = 2 * Math.ceil(Math.max(diagW, axW) + 2), H = 2 * Math.ceil(Math.max(diagH, axH) + 2);
    return { W, H };
  }
  function pixelCamera(N, dirIndex, k, h) {
    const i = (dirIndex % 8 + 8) % 8, diag = i % 2 === 1;
    const m = (i - (diag ? 1 : 0)) / 2 % 4;
    const cs = [1, 0, -1, 0][m], sn = [0, 1, 0, -1][m];
    const { W, H } = pixelFrameSize(N, k, h), C = N / 2, ox = W / 2, oy = H / 2;
    const du = diag ? [-1, -2 * k / h, -1] : [0, -k / h, -1];
    const toWorld = (x, y, z) => [x * cs + z * sn, y, -x * sn + z * cs];
    const toU = (x, y, z) => [x * cs - z * sn, y, x * sn + z * cs];
    const d = toWorld(du[0], du[1], du[2]);
    const f = norm(d), { r, u } = basisFromF(f);
    return {
      type: "pixel",
      N,
      W,
      H,
      d,
      dirNorm: f,
      r,
      u,
      f,
      angle: i * 45,
      k,
      h,
      origin(px, py, o) {
        const sx = px + 0.5 - ox, sy = py + 0.5 - oy;
        let ux, uz;
        if (diag) {
          const a = sx / (2 * k), b = sy / k;
          ux = (a + b) / 2;
          uz = (b - a) / 2;
        } else {
          ux = sx / (2 * k);
          uz = sy / k;
        }
        const w = toWorld(ux, 0, uz);
        o[0] = C + w[0];
        o[1] = C;
        o[2] = C + w[2];
      },
      project(p) {
        const q = toU(p[0] - C, p[1] - C, p[2] - C);
        if (diag) return [ox + 2 * k * (q[0] - q[2]), oy + k * (q[0] + q[2]) - h * q[1]];
        return [ox + 2 * k * q[0], oy + k * q[2] - h * q[1]];
      }
    };
  }
  function makeCamera(N, s, angleOverride) {
    const rot = angleOverride ?? s.rot;
    if (s.cam === "pixel") return pixelCamera(N, Math.round(rot / 45), s.k, s.h);
    return freeCamera(N, rot, s.pitch, s.ppu);
  }

  // src/core/render.js
  var DEFAULTS = {
    cam: "free",
    rot: 45,
    pitch: 30,
    ppu: 2,
    k: 1,
    h: 2,
    mode: "normal",
    nmode: "face",
    srad: 2,
    laz: -40,
    lel: 45,
    amb: 30,
    steps: 4,
    dither: false,
    snapPal: false,
    mat: "#b9b2a6",
    ao: 0,
    shadow: false,
    floorShadow: false,
    outline: "none",
    outc: "#16141c",
    inner: false,
    cleanup: false,
    flipg: false
  };
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  var MASKC = [[230, 80, 60], [60, 150, 230], [90, 190, 90], [230, 190, 60], [170, 90, 200], [60, 200, 200], [240, 130, 180], [140, 140, 140]];
  function trace(occ, N, ox, oy, oz, dx, dy, dz, tStart, hitOut) {
    let t0 = tStart, t1 = Infinity, ax = -1;
    const o = [ox, oy, oz], d = [dx, dy, dz];
    for (let a = 0; a < 3; a++) {
      if (d[a] === 0) {
        if (o[a] < 0 || o[a] > N) return false;
        continue;
      }
      let ta = -o[a] / d[a], tb = (N - o[a]) / d[a];
      if (ta > tb) {
        const q = ta;
        ta = tb;
        tb = q;
      }
      if (ta > t0) {
        t0 = ta;
        ax = a;
      }
      if (tb < t1) t1 = tb;
    }
    if (t1 <= t0) return false;
    const e = 1e-7;
    let px = ox + dx * (t0 + e), py = oy + dy * (t0 + e), pz = oz + dz * (t0 + e);
    let ix = Math.min(N - 1, Math.max(0, Math.floor(px))), iy = Math.min(N - 1, Math.max(0, Math.floor(py))), iz = Math.min(N - 1, Math.max(0, Math.floor(pz)));
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = dx ? Math.abs(1 / dx) : Infinity, tdy = dy ? Math.abs(1 / dy) : Infinity, tdz = dz ? Math.abs(1 / dz) : Infinity;
    let tmx = dx ? (ix + (dx > 0 ? 1 : 0) - px) / dx : Infinity;
    let tmy = dy ? (iy + (dy > 0 ? 1 : 0) - py) / dy : Infinity;
    let tmz = dz ? (iz + (dz > 0 ? 1 : 0) - pz) / dz : Infinity;
    let tc = 0, last = ax < 0 ? Math.abs(dx) >= Math.abs(dy) && Math.abs(dx) >= Math.abs(dz) ? 0 : Math.abs(dy) >= Math.abs(dz) ? 1 : 2 : ax;
    const NN = N * N;
    for (let s = 0; s < 3 * N + 3; s++) {
      const idx = ix + N * iy + NN * iz;
      if (occ[idx]) {
        hitOut[0] = idx;
        hitOut[1] = last;
        hitOut[2] = last === 0 ? sx : last === 1 ? sy : sz;
        hitOut[3] = t0 + e + tc;
        return true;
      }
      if (tmx < tmy && tmx < tmz) {
        ix += sx;
        if (ix < 0 || ix >= N) return false;
        tc = tmx;
        tmx += tdx;
        last = 0;
      } else if (tmy < tmz) {
        iy += sy;
        if (iy < 0 || iy >= N) return false;
        tc = tmy;
        tmy += tdy;
        last = 1;
      } else {
        iz += sz;
        if (iz < 0 || iz >= N) return false;
        tc = tmz;
        tmz += tdz;
        last = 2;
      }
    }
    return false;
  }
  function render(vol2, cam, s, palette) {
    const { N, occ, cx, cy, cz, pid } = vol2, W = cam.W, H = cam.H, n = W * H;
    const rgba = new Uint8ClampedArray(n * 4), depth = new Float32Array(n).fill(NaN), hitI = new Int32Array(n).fill(-1);
    const face = new Int8Array(n), pidB = new Uint8Array(n), shadowA = new Uint8Array(n);
    const prgb = palette.map(hex2rgb), mat = hex2rgb(s.mat);
    const d = cam.d, dn = cam.dirNorm, r = cam.r, u = cam.u, f = cam.f;
    const dl = Math.hypot(d[0], d[1], d[2]);
    const la = s.laz * Math.PI / 180, le = s.lel * Math.PI / 180;
    const Lv = [Math.cos(le) * Math.sin(la), Math.sin(le), Math.cos(le) * Math.cos(la)];
    const Lw = [r[0] * Lv[0] + u[0] * Lv[1] - f[0] * Lv[2], r[1] * Lv[0] + u[1] * Lv[1] - f[1] * Lv[2], r[2] * Lv[0] + u[2] * Lv[1] - f[2] * Lv[2]];
    const amb = s.amb / 100, steps = s.steps | 0, aoS = (s.ao || 0) / 100, sr = s.srad | 0;
    const C = N / 2, R = N * Math.sqrt(3) / 2, NN = N * N, mode = s.mode;
    const filled = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < N && y < N && z < N && occ[x + N * y + NN * z] !== 0;
    const o = [0, 0, 0], hit = [0, 0, 0, 0], sh = [0, 0, 0, 0];
    const needLight = mode === "lit" || mode === "shadow";
    const floorY = vol2.minY;
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
      const pi = py * W + px, q = pi * 4;
      cam.origin(px, py, o);
      if (!trace(occ, N, o[0], o[1], o[2], d[0], d[1], d[2], -Infinity, hit)) {
        if (s.floorShadow && vol2.count && (mode === "lit" || mode === "flat" || mode === "shadow") && d[1] < 0) {
          const tg = (floorY - o[1]) / d[1];
          const gx = o[0] + d[0] * tg, gz = o[2] + d[2] * tg;
          if (Math.abs(gx - C) < N * 0.8 && Math.abs(gz - C) < N * 0.8 && trace(occ, N, gx, floorY + 1e-3, gz, Lw[0], Lw[1], Lw[2], 1e-4, sh)) shadowA[pi] = 1;
        }
        continue;
      }
      const idx = hit[0], axis = hit[1], sg = hit[2], t = hit[3];
      const vx = idx % N, vy = (idx / N | 0) % N, vz = idx / NN | 0;
      let nx = 0, ny = 0, nz = 0;
      if (axis === 0) nx = -sg;
      else if (axis === 1) ny = -sg;
      else nz = -sg;
      const fnx = nx, fny = ny, fnz = nz;
      if (s.nmode === "slope") {
        let g0 = 0, g1 = 0, g2 = 0;
        for (let a = -sr; a <= sr; a++) for (let b = -sr; b <= sr; b++) for (let c = -sr; c <= sr; c++) {
          if (!(a | b | c) || !filled(vx + a, vy + b, vz + c)) continue;
          const w = 1 / (a * a + b * b + c * c);
          g0 -= a * w;
          g1 -= b * w;
          g2 -= c * w;
        }
        const gl = Math.hypot(g0, g1, g2);
        if (gl > 1e-3) {
          nx = nx * 0.3 + g0 / gl;
          ny = ny * 0.3 + g1 / gl;
          nz = nz * 0.3 + g2 / gl;
          const l = Math.hypot(nx, ny, nz);
          nx /= l;
          ny /= l;
          nz /= l;
        }
      }
      const hx = o[0] + d[0] * t, hy = o[1] + d[1] * t, hz = o[2] + d[2] * t;
      depth[pi] = (hx - C) * -dn[0] + (hy - C) * -dn[1] + (hz - C) * -dn[2];
      hitI[pi] = idx;
      face[pi] = axis * 2 + (sg > 0 ? 1 : 0);
      pidB[pi] = pid[idx];
      let aoF = 1;
      if (aoS > 0 || mode === "ao") {
        const qx = vx + fnx, qy = vy + fny, qz = vz + fnz;
        const b = axis === 0 ? 1 : 0, c = axis === 2 ? 1 : 2;
        const hp = [hx, hy, hz], vp = [vx, vy, vz];
        const fb = Math.min(1, Math.max(0, hp[b] - vp[b])), fc = Math.min(1, Math.max(0, hp[c] - vp[c]));
        const eb = [0, 0, 0], ec = [0, 0, 0];
        let acc = 0;
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
          eb[0] = eb[1] = eb[2] = 0;
          ec[0] = ec[1] = ec[2] = 0;
          eb[b] = 2 * i - 1;
          ec[c] = 2 * j - 1;
          const s1 = filled(qx + eb[0], qy + eb[1], qz + eb[2]), s2 = filled(qx + ec[0], qy + ec[1], qz + ec[2]);
          const cr = filled(qx + eb[0] + ec[0], qy + eb[1] + ec[1], qz + eb[2] + ec[2]);
          const v = s1 && s2 ? 0 : (3 - s1 - s2 - cr) / 3;
          acc += v * (i ? fb : 1 - fb) * (j ? fc : 1 - fc);
        }
        aoF = 1 - (mode === "ao" ? 1 : aoS) * (1 - acc);
      }
      const vnx = nx * r[0] + ny * r[1] + nz * r[2], vny = nx * u[0] + ny * u[1] + nz * u[2], vnz = -(nx * f[0] + ny * f[1] + nz * f[2]);
      let R8 = 0, G8 = 0, B8 = 0, A8 = 255;
      if (mode === "normal") {
        R8 = (vnx + 1) * 127.5;
        G8 = ((s.flipg ? -vny : vny) + 1) * 127.5;
        B8 = (vnz + 1) * 127.5;
      } else if (mode === "depth") {
        const dv = Math.min(1, Math.max(0, 0.5 + depth[pi] / (2 * R)));
        R8 = G8 = B8 = 30 + dv * 225;
      } else if (mode === "ao") {
        R8 = G8 = B8 = 255 * aoF;
      } else if (mode === "mask") {
        const c = pid[idx] === 255 ? [255, 255, 255] : MASKC[(pid[idx] - 1) % MASKC.length];
        R8 = c[0];
        G8 = c[1];
        B8 = c[2];
      } else {
        const ci = axis === 0 ? cx[idx] : axis === 1 ? cy[idx] : cz[idx];
        let c = prgb[(ci || occ[idx]) - 1] || mat;
        if ((c[0] | c[1] | c[2]) === 0) c = mat;
        let I = 1, lit = 1;
        if (needLight) {
          let dif = Math.max(0, nx * Lw[0] + ny * Lw[1] + nz * Lw[2]);
          if (s.shadow && dif > 0 && trace(occ, N, hx + fnx * 1e-3, hy + fny * 1e-3, hz + fnz * 1e-3, Lw[0], Lw[1], Lw[2], 1e-4, sh)) {
            dif = 0;
            lit = 0;
          }
          if (fnx * Lw[0] + fny * Lw[1] + fnz * Lw[2] <= 0) lit = 0;
          I = (amb + (1 - amb) * dif) * aoF;
        } else I = aoF;
        if (mode === "shadow") {
          R8 = G8 = B8 = 0;
          A8 = lit ? 0 : 140;
        } else {
          if (steps && (needLight || aoS > 0)) {
            if (s.dither) I += (BAYER[(py & 3) * 4 + (px & 3)] / 16 - 0.5 + 1 / 32) / steps;
            I = Math.min(1, Math.max(0, Math.round(I * steps) / steps));
          }
          R8 = c[0] * I;
          G8 = c[1] * I;
          B8 = c[2] * I;
        }
      }
      rgba[q] = R8;
      rgba[q + 1] = G8;
      rgba[q + 2] = B8;
      rgba[q + 3] = A8;
    }
    const colorMode = mode === "lit" || mode === "flat";
    const isHit = (i) => hitI[i] >= 0;
    if (s.cleanup) {
      const h0 = hitI.slice();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1].filter((j) => j >= 0);
        const on = nb.filter((j) => h0[j] >= 0);
        if (h0[i] >= 0 && on.length <= 1) {
          hitI[i] = -1;
          depth[i] = NaN;
          rgba[i * 4 + 3] = 0;
        } else if (h0[i] < 0 && on.length >= 3) {
          const j = on[0];
          hitI[i] = h0[j];
          depth[i] = depth[j];
          face[i] = face[j];
          pidB[i] = pidB[j];
          for (let k = 0; k < 4; k++) rgba[i * 4 + k] = rgba[j * 4 + k];
        }
      }
    }
    if (colorMode && s.inner) {
      const src = rgba.slice(), thr = 1.5;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (!isHit(i)) continue;
        for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) {
          if (j < 0 || !isHit(j)) continue;
          if (depth[j] - depth[i] > thr || pidB[j] !== pidB[i] && depth[j] > depth[i]) {
            rgba[i * 4] = src[i * 4] * 0.55;
            rgba[i * 4 + 1] = src[i * 4 + 1] * 0.55;
            rgba[i * 4 + 2] = src[i * 4 + 2] * 0.55;
            break;
          }
        }
      }
    }
    for (let i = 0; i < n; i++) if (!isHit(i) && shadowA[i]) {
      rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = 0;
      rgba[i * 4 + 3] = mode === "shadow" ? 140 : 80;
    }
    if (colorMode && s.outline !== "none") {
      const src = rgba.slice(), oc = hex2rgb(s.outc);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (isHit(i)) continue;
        let j = -1;
        for (const k of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (k >= 0 && isHit(k)) {
          j = k;
          break;
        }
        if (j < 0) continue;
        if (s.outline === "solid") {
          rgba[i * 4] = oc[0];
          rgba[i * 4 + 1] = oc[1];
          rgba[i * 4 + 2] = oc[2];
        } else {
          rgba[i * 4] = src[j * 4] * 0.42;
          rgba[i * 4 + 1] = src[j * 4 + 1] * 0.42;
          rgba[i * 4 + 2] = src[j * 4 + 2] * 0.42;
        }
        rgba[i * 4 + 3] = 255;
      }
    }
    if (colorMode && s.snapPal) {
      for (let i = 0; i < n; i++) {
        if (rgba[i * 4 + 3] !== 255) continue;
        const c = prgb[nearestColor(prgb, rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]) - 1];
        rgba[i * 4] = c[0];
        rgba[i * 4 + 1] = c[1];
        rgba[i * 4 + 2] = c[2];
      }
    }
    return { W, H, rgba, depth, hitI, face, pid: pidB };
  }

  // src/core/io.js
  var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  function b64enc(u8) {
    let s = "";
    for (let i = 0; i < u8.length; i += 3) {
      const a = u8[i], b = u8[i + 1], c = u8[i + 2], n = a << 16 | (b || 0) << 8 | (c || 0);
      s += B64[n >> 18 & 63] + B64[n >> 12 & 63] + (i + 1 < u8.length ? B64[n >> 6 & 63] : "=") + (i + 2 < u8.length ? B64[n & 63] : "=");
    }
    return s;
  }
  function b64dec(s) {
    s = s.replace(/[^A-Za-z0-9+/]/g, "");
    const out = new Uint8Array(Math.floor(s.length * 3 / 4));
    let j = 0;
    for (let i = 0; i < s.length; i += 4) {
      const n = B64.indexOf(s[i]) << 18 | B64.indexOf(s[i + 1]) << 12 | (s[i + 2] ? B64.indexOf(s[i + 2]) : 0) << 6 | (s[i + 3] ? B64.indexOf(s[i + 3]) : 0);
      out[j++] = n >> 16 & 255;
      if (s[i + 2]) out[j++] = n >> 8 & 255;
      if (s[i + 3]) out[j++] = n & 255;
    }
    return out.subarray(0, j);
  }
  function rleEnc(a) {
    const o = [];
    for (let i = 0; i < a.length; ) {
      const v = a[i];
      let k = 1;
      while (i + k < a.length && a[i + k] === v && k < 255) k++;
      o.push(k, v);
      i += k;
    }
    return Uint8Array.from(o);
  }
  function rleDec(b, len) {
    const o = new Uint8Array(len);
    let j = 0;
    for (let i = 0; i + 1 < b.length && j < len; i += 2) {
      o.fill(b[i + 1], j, Math.min(len, j + b[i]));
      j += b[i];
    }
    return o;
  }
  var packA = (a) => b64enc(rleEnc(a));
  var unpackA = (s, len) => rleDec(b64dec(s || ""), len);
  function serialize(p, extra = {}) {
    return {
      format: "trivid",
      version: 2,
      N: p.N,
      palette: p.palette,
      fps: p.fps,
      sym: !!p.sym,
      parts: p.parts.map((m) => ({ id: m.id, name: m.name, mode: m.mode, kind: m.kind, visible: m.visible })),
      frames: p.frames.map((f) => ({
        data: Object.fromEntries(Object.entries(f.data).map(([id, d]) => [id, {
          off: d.off,
          col: Object.fromEntries(VIEWS.map((q) => [q, packA(d.col[q])])),
          ins: Object.fromEntries(VIEWS.map((q) => [q, packA(d.ins[q])]))
        }])),
        edits: [...f.edits]
      })),
      ...extra
    };
  }
  var okHex = (c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);
  function parseProject(o) {
    if (!o || o.format !== "trivid") throw new Error("Это не проект Тривида");
    const N = o.N | 0;
    if (!(N >= 8 && N <= 128 && N % 2 === 0)) throw new Error("Неверный размер сетки");
    const palette = Array.isArray(o.palette) && o.palette.length ? o.palette.slice(0, 64).map((c) => okHex(c) ? c.toLowerCase() : "#000000") : DEFAULT_PALETTE.slice();
    if (o.version === 1 || !o.version) {
      const id = newId(), d = partData(N);
      for (const q of VIEWS) {
        const s = String(o.views?.[q] || "");
        for (let i = 0; i < N * N; i++) d.col[q][i] = parseInt(s[i] || "0", 16) || 0;
      }
      return { project: { N, palette, fps: 8, sym: false, parts: [{ id, name: "Основа", mode: "add", kind: "views", visible: true }], frames: [{ data: { [id]: d }, edits: /* @__PURE__ */ new Map() }] }, view: o.view };
    }
    const parts = (o.parts || []).map((m) => ({ id: String(m.id), name: String(m.name || "Часть").slice(0, 60), mode: m.mode === "sub" ? "sub" : "add", kind: m.kind === "lathe" ? "lathe" : "views", visible: m.visible !== false }));
    if (!parts.length) throw new Error("В проекте нет частей");
    const frames = (o.frames || []).map((f) => {
      const data = {};
      for (const m of parts) {
        const s = f.data?.[m.id], d = partData(N);
        if (s) {
          d.off = Array.isArray(s.off) ? s.off.slice(0, 3).map((v) => Math.max(-N, Math.min(N, v | 0))) : [0, 0, 0];
          for (const q of VIEWS) {
            d.col[q] = unpackA(s.col?.[q], N * N);
            d.ins[q] = unpackA(s.ins?.[q], N * N);
          }
          for (const q of VIEWS) for (let i = 0; i < N * N; i++) {
            if (d.col[q][i] > palette.length) d.col[q][i] = 1;
            if (d.ins[q][i] >= N) d.ins[q][i] = N - 1;
          }
        }
        data[m.id] = d;
      }
      const edits = /* @__PURE__ */ new Map();
      for (const e of Array.isArray(f.edits) ? f.edits : []) {
        const i = e[0] | 0, v = e[1] | 0;
        if (i >= 0 && i < N * N * N && v >= 0 && v <= palette.length) edits.set(i, v);
      }
      return { data, edits };
    });
    if (!frames.length) throw new Error("В проекте нет кадров");
    return { project: { N, palette, fps: Math.max(1, Math.min(60, o.fps | 0 || 8)), sym: !!o.sym, parts, frames }, view: o.view };
  }
  var ORG = { top: [0, 0], front: [0, 1], side: [1, 1] };
  function layoutRGBA(N, d, palette) {
    const W = 2 * N, px = new Uint8ClampedArray(W * W * 4), prgb = palette.map(hex2rgb);
    for (let y = 0; y < N; y++) for (let x = N; x < W; x++) {
      const i = (y * W + x) * 4;
      px[i] = 255;
      px[i + 1] = 0;
      px[i + 2] = 255;
      px[i + 3] = 255;
    }
    for (const q of VIEWS) {
      const [ox, oy] = ORG[q];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const v = d.col[q][y * N + x];
        if (!v) continue;
        const c = prgb[v - 1], i = ((oy * N + y) * W + ox * N + x) * 4;
        px[i] = c[0];
        px[i + 1] = c[1];
        px[i + 2] = c[2];
        px[i + 3] = 255;
      }
    }
    return { w: W, h: W, data: px };
  }
  function layoutFromRGBA(img, palette) {
    const w = img.w;
    if (w !== img.h || w % 2) throw new Error("Нужен квадратный PNG чётного размера 2N×2N");
    const N = w / 2, col = emptyViews(N), prgb = palette.map(hex2rgb), D = img.data;
    for (const q of VIEWS) {
      const [ox, oy] = ORG[q];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const i = ((oy * N + y) * w + ox * N + x) * 4;
        if (D[i + 3] < 128) continue;
        col[q][y * N + x] = nearestColor(prgb, D[i], D[i + 1], D[i + 2]);
      }
    }
    return { N, col };
  }
  var CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(u8, start = 0, end = u8.length, crc = 4294967295) {
    for (let i = start; i < end; i++) crc = CRC[(crc ^ u8[i]) & 255] ^ crc >>> 8;
    return crc;
  }
  var crcDone = (c) => (c ^ 4294967295) >>> 0;
  var enc = (s) => new TextEncoder().encode(s);
  function zip(files) {
    const parts = [], cd = [];
    let off2 = 0;
    for (const f of files) {
      const name = enc(f.name), data = typeof f.data === "string" ? enc(f.data) : f.data, c = crcDone(crc32(data));
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 67324752, true);
      h.setUint16(4, 20, true);
      h.setUint16(6, 2048, true);
      h.setUint16(8, 0, true);
      h.setUint32(14, c, true);
      h.setUint32(18, data.length, true);
      h.setUint32(22, data.length, true);
      h.setUint16(26, name.length, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      const e = new DataView(new ArrayBuffer(46));
      e.setUint32(0, 33639248, true);
      e.setUint16(4, 20, true);
      e.setUint16(6, 20, true);
      e.setUint16(8, 2048, true);
      e.setUint32(16, c, true);
      e.setUint32(20, data.length, true);
      e.setUint32(24, data.length, true);
      e.setUint16(28, name.length, true);
      e.setUint32(42, off2, true);
      cd.push(new Uint8Array(e.buffer), name);
      off2 += 30 + name.length + data.length;
    }
    const cdLen = cd.reduce((a, b) => a + b.length, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 101010256, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, cdLen, true);
    end.setUint32(16, off2, true);
    return concat([...parts, ...cd, new Uint8Array(end.buffer)]);
  }
  function concat(arrs) {
    const n = arrs.reduce((a, b) => a + b.length, 0), o = new Uint8Array(n);
    let j = 0;
    for (const a of arrs) {
      o.set(a, j);
      j += a.length;
    }
    return o;
  }
  function gifEncode(w, h, frames, delayCs) {
    const map = /* @__PURE__ */ new Map(), pal = [[0, 0, 0]];
    let shift = 0;
    const key = (r, g, b2) => r >> shift << 16 | g >> shift << 8 | b2 >> shift;
    for (; ; ) {
      map.clear();
      pal.length = 1;
      let over = false;
      for (const f of frames) {
        const D = f.data;
        for (let i = 0; i < D.length; i += 4) {
          if (D[i + 3] < 128) continue;
          const k = key(D[i], D[i + 1], D[i + 2]);
          if (!map.has(k)) {
            if (pal.length >= 256) {
              over = true;
              break;
            }
            map.set(k, pal.length);
            pal.push([D[i], D[i + 1], D[i + 2]]);
          }
        }
        if (over) break;
      }
      if (!over) break;
      shift++;
    }
    const out = [], b = (v) => out.push(v & 255), w16 = (v) => {
      b(v);
      b(v >> 8);
    };
    for (const c of "GIF89a") b(c.charCodeAt(0));
    w16(w);
    w16(h);
    b(247);
    b(0);
    b(0);
    for (let i = 0; i < 256; i++) {
      const c = pal[i] || [0, 0, 0];
      b(c[0]);
      b(c[1]);
      b(c[2]);
    }
    b(33);
    b(255);
    b(11);
    for (const c of "NETSCAPE2.0") b(c.charCodeAt(0));
    b(3);
    b(1);
    w16(0);
    b(0);
    for (const f of frames) {
      b(33);
      b(249);
      b(4);
      b(9);
      w16(delayCs);
      b(0);
      b(0);
      b(44);
      w16(0);
      w16(0);
      w16(w);
      w16(h);
      b(0);
      const idx = new Uint8Array(w * h), D = f.data;
      for (let i = 0; i < w * h; i++) idx[i] = D[i * 4 + 3] < 128 ? 0 : map.get(key(D[i * 4], D[i * 4 + 1], D[i * 4 + 2]));
      lzw(idx, 8, out);
    }
    b(59);
    return Uint8Array.from(out);
  }
  function lzw(idx, minSize, out) {
    out.push(minSize);
    const clear = 1 << minSize, eoi = clear + 1, bytes = [];
    let size = minSize + 1, next = eoi + 1, dict = /* @__PURE__ */ new Map(), bits = 0, acc = 0;
    const emit = (c) => {
      acc |= c << bits;
      bits += size;
      while (bits >= 8) {
        bytes.push(acc & 255);
        acc >>= 8;
        bits -= 8;
      }
    };
    emit(clear);
    let w = idx[0];
    for (let i = 1; i < idx.length; i++) {
      const k = idx[i], wk = w * 256 + k;
      if (dict.has(wk)) {
        w = dict.get(wk);
        continue;
      }
      emit(w);
      if (next < 4096) {
        dict.set(wk, next++);
        if (next > 1 << size && size < 12) size++;
      } else {
        emit(clear);
        dict = /* @__PURE__ */ new Map();
        size = minSize + 1;
        next = eoi + 1;
      }
      w = k;
    }
    emit(w);
    emit(eoi);
    if (bits) bytes.push(acc & 255);
    for (let i = 0; i < bytes.length; i += 255) {
      const n = Math.min(255, bytes.length - i);
      out.push(n);
      for (let j = 0; j < n; j++) out.push(bytes[i + j]);
    }
    out.push(0);
  }
  function voxWrite(vol2, palette) {
    const { N, occ } = vol2, xyzi = [];
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const v = occ[x + N * (y + N * z)];
      if (v) xyzi.push(x, N - 1 - z, y, Math.min(255, v));
    }
    const prgb = palette.map(hex2rgb);
    const chunk = (id, content) => {
      const h = new DataView(new ArrayBuffer(12));
      for (let i = 0; i < 4; i++) h.setUint8(i, id.charCodeAt(i));
      h.setUint32(4, content.length, true);
      h.setUint32(8, 0, true);
      return concat([new Uint8Array(h.buffer), content]);
    };
    const u32 = (...v) => {
      const b = new DataView(new ArrayBuffer(4 * v.length));
      v.forEach((x, i) => b.setUint32(i * 4, x, true));
      return new Uint8Array(b.buffer);
    };
    const rgba = new Uint8Array(1024);
    for (let i = 0; i < 255; i++) {
      const c = prgb[i] || [200, 200, 200];
      rgba.set([c[0], c[1], c[2], 255], i * 4);
    }
    const kids = concat([chunk("SIZE", u32(N, N, N)), chunk("XYZI", concat([u32(xyzi.length / 4), Uint8Array.from(xyzi)])), chunk("RGBA", rgba)]);
    const main = new DataView(new ArrayBuffer(12));
    "MAIN".split("").forEach((c, i) => main.setUint8(i, c.charCodeAt(0)));
    main.setUint32(4, 0, true);
    main.setUint32(8, kids.length, true);
    const hdr = new DataView(new ArrayBuffer(8));
    "VOX ".split("").forEach((c, i) => hdr.setUint8(i, c.charCodeAt(0)));
    hdr.setUint32(4, 150, true);
    return concat([new Uint8Array(hdr.buffer), new Uint8Array(main.buffer), kids]);
  }
  function voxRead(u8, palette) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    if (String.fromCharCode(...u8.subarray(0, 4)) !== "VOX ") throw new Error("Это не файл .vox");
    let i = 8, sx = 0, sy = 0, sz = 0, pts = null, pal = null;
    const walk = (s, e) => {
      while (s + 12 <= e) {
        const id = String.fromCharCode(...u8.subarray(s, s + 4)), n = dv.getUint32(s + 4, true), m = dv.getUint32(s + 8, true), c = s + 12;
        if (id === "SIZE" && !pts) {
          sx = dv.getUint32(c, true);
          sy = dv.getUint32(c + 4, true);
          sz = dv.getUint32(c + 8, true);
        } else if (id === "XYZI" && !pts) {
          const k = dv.getUint32(c, true);
          pts = u8.subarray(c + 4, c + 4 + k * 4);
        } else if (id === "RGBA") pal = u8.subarray(c, c + 1024);
        if (id === "MAIN") walk(c + n, c + n + m);
        s = c + n + m;
      }
    };
    walk(i, u8.length);
    if (!pts) throw new Error("В .vox нет вокселей");
    const maxD = Math.max(sx, sy, sz), N = SIZES.find((s) => s >= maxD) || 64;
    const prgb = palette.map(hex2rgb), col = emptyViews(N), occ = new Uint8Array(N * N * N), cm = new Uint8Array(N * N * N);
    const offx = N - sx >> 1, offz = N - sy >> 1;
    for (let j = 0; j < pts.length; j += 4) {
      const X = pts[j] + offx, Zm = pts[j + 1], Y = pts[j + 2], Z = N - 1 - (Zm + offz);
      if (X >= N || Y >= N || Z < 0 || Z >= N) continue;
      const ci = pts[j + 3], c = pal ? [pal[(ci - 1) * 4], pal[(ci - 1) * 4 + 1], pal[(ci - 1) * 4 + 2]] : [180, 180, 180];
      const k = X + N * (Y + N * Z);
      occ[k] = 1;
      cm[k] = nearestColor(prgb, c[0], c[1], c[2]);
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let z = N - 1; z >= 0; z--) {
      const k = x + N * (y + N * z);
      if (occ[k]) {
        col.front[(N - 1 - y) * N + x] = cm[k];
        break;
      }
    }
    for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) for (let x = N - 1; x >= 0; x--) {
      const k = x + N * (y + N * z);
      if (occ[k]) {
        col.side[(N - 1 - y) * N + N - 1 - z] = cm[k];
        break;
      }
    }
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) for (let y = N - 1; y >= 0; y--) {
      const k = x + N * (y + N * z);
      if (occ[k]) {
        col.top[z * N + x] = cm[k];
        break;
      }
    }
    return { N, col, count: pts.length / 4 };
  }
  function greedyMesh(vol2) {
    const { N, occ, cx, cy, cz } = vol2, quads = [], at = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= N || y >= N || z >= N ? 0 : occ[x + N * (y + N * z)];
    const colAt = (a, x, y, z) => {
      const i = x + N * (y + N * z);
      return (a === 0 ? cx : a === 1 ? cy : cz)[i] || occ[i];
    };
    for (let a = 0; a < 3; a++) {
      const b = (a + 1) % 3, c = (a + 2) % 3;
      for (const sgn of [1, -1]) {
        for (let s = 0; s < N; s++) {
          const mask = new Int32Array(N * N);
          for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
            const p = [0, 0, 0];
            p[a] = s;
            p[b] = i;
            p[c] = j;
            if (!at(p[0], p[1], p[2])) continue;
            const q = p.slice();
            q[a] += sgn;
            if (at(q[0], q[1], q[2])) continue;
            mask[j * N + i] = colAt(a, p[0], p[1], p[2]);
          }
          for (let j = 0; j < N; j++) for (let i = 0; i < N; ) {
            const m = mask[j * N + i];
            if (!m) {
              i++;
              continue;
            }
            let w = 1;
            while (i + w < N && mask[j * N + i + w] === m) w++;
            let h = 1;
            outer: for (; j + h < N; h++) for (let k = 0; k < w; k++) if (mask[(j + h) * N + i + k] !== m) break outer;
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) mask[(j + y) * N + i + x] = 0;
            const pl = s + (sgn > 0 ? 1 : 0), corner = (di, dj) => {
              const v = [0, 0, 0];
              v[a] = pl;
              v[b] = i + di;
              v[c] = j + dj;
              return v;
            };
            const pts = sgn > 0 ? [corner(0, 0), corner(w, 0), corner(w, h), corner(0, h)] : [corner(0, 0), corner(0, h), corner(w, h), corner(w, 0)];
            const n = [0, 0, 0];
            n[a] = sgn;
            quads.push({ p: pts, n, c: m });
            i += w;
          }
        }
      }
    }
    return quads;
  }
  function objWrite(vol2, palette) {
    const quads = greedyMesh(vol2), prgb = palette.map(hex2rgb), h = vol2.N / 2;
    const v = [], n = [], f = ["# Тривид: сетка из вокселей, цвет в строках v (x y z r g b)", "o trivid"];
    quads.forEach((q, k) => {
      const c = prgb[q.c - 1] || [200, 200, 200];
      for (const p of q.p) v.push(`v ${p[0] - h} ${p[1]} ${p[2] - h} ${(c[0] / 255).toFixed(3)} ${(c[1] / 255).toFixed(3)} ${(c[2] / 255).toFixed(3)}`);
      n.push(`vn ${q.n[0]} ${q.n[1]} ${q.n[2]}`);
      const b = k * 4 + 1;
      f.push(`f ${b}//${k + 1} ${b + 1}//${k + 1} ${b + 2}//${k + 1} ${b + 3}//${k + 1}`);
    });
    return [f[0], f[1], ...v, ...n, ...f.slice(2)].join("\n") + "\n";
  }
  function gltfWrite(vol2, palette) {
    const quads = greedyMesh(vol2), prgb = palette.map(hex2rgb), N = vol2.N, h = N / 2;
    const nv = quads.length * 4, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 4), idx = new Uint32Array(quads.length * 6);
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    const lin = (v) => {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    quads.forEach((q, k) => {
      const c = prgb[q.c - 1] || [200, 200, 200];
      q.p.forEach((p, j) => {
        const v = k * 4 + j, P = [(p[0] - h) / N, p[1] / N, (p[2] - h) / N];
        for (let a = 0; a < 3; a++) {
          pos[v * 3 + a] = P[a];
          nor[v * 3 + a] = q.n[a];
          mn[a] = Math.min(mn[a], P[a]);
          mx[a] = Math.max(mx[a], P[a]);
        }
        col[v * 4] = lin(c[0]);
        col[v * 4 + 1] = lin(c[1]);
        col[v * 4 + 2] = lin(c[2]);
        col[v * 4 + 3] = 1;
      });
      idx.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3], k * 6);
    });
    const bufs = [pos, nor, col, idx].map((a) => new Uint8Array(a.buffer));
    const all = concat(bufs);
    let off2 = 0;
    const views = bufs.map((b, i) => {
      const v = { buffer: 0, byteOffset: off2, byteLength: b.length, target: i === 3 ? 34963 : 34962 };
      off2 += b.length;
      return v;
    });
    return JSON.stringify({
      asset: { version: "2.0", generator: "Trivid" },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ mesh: 0, name: "trivid" }],
      meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }],
      materials: [{ pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 1 } }],
      buffers: [{ byteLength: all.length, uri: "data:application/octet-stream;base64," + b64enc(all) }],
      bufferViews: views,
      accessors: [
        { bufferView: 0, componentType: 5126, count: nv, type: "VEC3", min: mn, max: mx },
        { bufferView: 1, componentType: 5126, count: nv, type: "VEC3" },
        { bufferView: 2, componentType: 5126, count: nv, type: "VEC4" },
        { bufferView: 3, componentType: 5125, count: idx.length, type: "SCALAR" }
      ]
    });
  }
  function sheetJSON({ image, w, h, dirs, frames, fps, pivot, angles }) {
    const fr = [];
    for (let d = 0; d < dirs; d++) for (let a = 0; a < frames; a++) fr.push({ filename: `dir${d}_f${a}`, frame: { x: a * w, y: d * h, w, h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w, h }, sourceSize: { w, h }, duration: Math.round(1e3 / fps) });
    return JSON.stringify({
      frames: fr,
      meta: {
        app: "Trivid",
        version: "2",
        image,
        format: "RGBA8888",
        size: { w: w * frames, h: h * dirs },
        scale: "1",
        frameTags: Array.from({ length: dirs }, (_, d) => ({ name: `dir${d}_${angles[d]}deg`, from: d * frames, to: d * frames + frames - 1, direction: "forward" })),
        pivot: { x: pivot[0], y: pivot[1] }
      }
    }, null, 1);
  }
  function gplParse(text) {
    const out = [];
    for (const line of text.split(/\r?\n/)) {
      const m = line.trim().match(/^(\d+)\s+(\d+)\s+(\d+)/);
      if (m) out.push(rgb2hex(+m[1] & 255, +m[2] & 255, +m[3] & 255));
    }
    return out;
  }
  function gplWrite(palette, name = "Trivid") {
    return "GIMP Palette\nName: " + name + "\nColumns: 8\n#\n" + palette.map((h) => hex2rgb(h).map((v) => String(v).padStart(3)).join(" ") + "	" + h).join("\n") + "\n";
  }
  function paletteFromRGBA(img, max = 64) {
    const set = [];
    const D = img.data;
    for (let i = 0; i < D.length && set.length < max; i += 4) {
      if (D[i + 3] < 128) continue;
      const h = rgb2hex(D[i], D[i + 1], D[i + 2]);
      if (!set.includes(h)) set.push(h);
    }
    return set;
  }

  // src/ui/util.js
  var $ = (id) => document.getElementById(id);
  var esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  function toast(t) {
    const el = $("toast");
    el.textContent = t;
    el.classList.add("on");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.classList.remove("on"), 2600);
  }
  var dlP = null;
  try {
    dlP = window.claude && claude.use ? claude.use("downloads").catch(() => null) : null;
  } catch (e) {
    dlP = null;
  }
  async function saveFile(name, data) {
    const blob = data instanceof Blob ? data : new Blob([data]);
    const dl = dlP ? await dlP : null;
    if (dl) {
      try {
        const r = await dl.save({ filename: name, data: blob });
        if (r.status === "saved") toast("Сохранено: " + name);
      } catch (e) {
        toast(e && e.code === "declined" ? "Сохранение отменено" : "Не удалось сохранить" + (e && e.code ? " (" + e.code + ")" : ""));
      }
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1500);
  }
  function canvasFromRGBA(w, h, rgba, scale = 1) {
    const t = document.createElement("canvas");
    t.width = w;
    t.height = h;
    t.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(rgba), w, h), 0, 0);
    if (scale === 1) return t;
    const c = document.createElement("canvas");
    c.width = w * scale;
    c.height = h * scale;
    const x = c.getContext("2d");
    x.imageSmoothingEnabled = false;
    x.drawImage(t, 0, 0, c.width, c.height);
    return c;
  }
  var toBlob = (c) => new Promise((r) => c.toBlob(r, "image/png"));
  var pngBytes = async (c) => new Uint8Array(await (await toBlob(c)).arrayBuffer());
  async function imageRGBA(file) {
    const bm = await createImageBitmap(file), c = document.createElement("canvas");
    c.width = bm.width;
    c.height = bm.height;
    const x = c.getContext("2d");
    x.drawImage(bm, 0, 0);
    return { w: bm.width, h: bm.height, data: x.getImageData(0, 0, bm.width, bm.height).data, bitmap: bm };
  }
  var dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise((res, rej) => {
      try {
        const r = indexedDB.open("trivid", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("projects", { keyPath: "id" });
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      } catch (e) {
        rej(e);
      }
    });
    return dbP;
  }
  var tx = async (mode, fn) => {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction("projects", mode), s = t.objectStore("projects");
      const r = fn(s);
      t.oncomplete = () => res(r && r.result);
      t.onerror = () => rej(t.error);
    });
  };
  var idb = {
    async list() {
      try {
        const all = await tx("readonly", (s) => s.getAll());
        return (all || []).map(({ id, name, updated, thumb }) => ({ id, name, updated, thumb })).sort((a, b) => b.updated - a.updated);
      } catch (e) {
        return null;
      }
    },
    async get(id) {
      try {
        return await tx("readonly", (s) => s.get(id));
      } catch (e) {
        return null;
      }
    },
    async put(rec) {
      try {
        await tx("readwrite", (s) => s.put(rec));
        return true;
      } catch (e) {
        return false;
      }
    },
    async del(id) {
      try {
        await tx("readwrite", (s) => s.delete(id));
        return true;
      } catch (e) {
        return false;
      }
    }
  };
  var ls = {
    get(k) {
      try {
        return localStorage.getItem(k);
      } catch (e) {
        return null;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, v);
      } catch (e) {
      }
    }
  };

  // src/ui/editor.js
  var ORG2 = { top: [0, 0], front: [0, 1], side: [1, 1] };
  var NAMES = { front: "Спереди", side: "Сбоку", top: "Сверху" };
  var ACC = "#ef6a4c";
  function createEditor({ canvas, sheet, S: S2, hooks }) {
    const ctx = canvas.getContext("2d");
    const bg = document.createElement("canvas"), fg = document.createElement("canvas"), on = document.createElement("canvas");
    let s = 8, ox = 0, oy = 0, fitted = false, dpr = 1;
    let hover = null, drag = null, overlay = null, pan = null, spaceDown = false, lasso = null;
    const pointers = /* @__PURE__ */ new Map();
    let pinch = null, penSeen = false;
    const N = () => S2.proj.N;
    const quad = (gx, gy) => {
      const n = N();
      if (gx < 0 || gy < 0 || gx >= 2 * n || gy >= 2 * n) return null;
      const qx = gx < n ? 0 : 1, qy = gy < n ? 0 : 1;
      return qx === 0 && qy === 0 ? "top" : qx === 0 ? "front" : qy === 1 ? "side" : null;
    };
    const local = (q, gx, gy) => {
      const [a, b] = ORG2[q], n = N();
      return [gx - a * n, gy - b * n];
    };
    const evGrid = (e) => {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr;
      return [(x - ox) / s, (y - oy) / s];
    };
    function resize() {
      dpr = window.devicePixelRatio || 1;
      const b = sheet.getBoundingClientRect(), w = Math.max(50, Math.floor(b.width * dpr)), h = Math.max(50, Math.floor(b.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        canvas.style.width = b.width + "px";
        canvas.style.height = b.height + "px";
        fitted = false;
      }
      if (!fitted) fit(S2.focus || void 0);
    }
    function fit(q) {
      const n = N(), W = canvas.width, H = canvas.height, pad = 12 * dpr;
      if (q) {
        s = Math.max(1, Math.floor(Math.min(W - 2 * pad, H - 2 * pad) / n));
        const [a, b] = ORG2[q];
        ox = (W - n * s) / 2 - a * n * s;
        oy = (H - n * s) / 2 - b * n * s;
      } else {
        s = Math.max(1, Math.floor(Math.min(W - 2 * pad, H - 2 * pad) / (2 * n)));
        ox = Math.round((W - 2 * n * s) / 2);
        oy = Math.round((H - 2 * n * s) / 2);
      }
      fitted = true;
      S2.focus = q || null;
      draw();
    }
    function zoomAt(f, cx, cy) {
      let ns = s * f;
      ns = ns >= 2 ? Math.round(ns) : ns;
      ns = Math.max(0.5, Math.min(96, ns));
      if (ns === s) ns = Math.max(0.5, Math.min(96, s + (f > 1 ? 1 : -1)));
      ox = cx - (cx - ox) * ns / s;
      oy = cy - (cy - oy) * ns / s;
      s = ns;
      draw();
    }
    const inSel = (q, x, y) => !S2.sel || S2.sel.q !== q || S2.sel.mask[y * N() + x];
    function setCell(d, q, x, y, val) {
      const n = N();
      if (x < 0 || y < 0 || x >= n || y >= n || !inSel(q, x, y)) return;
      const i = y * n + x;
      if (S2.layer === "ins") {
        if (d.col[q][i]) d.ins[q][i] = val ? S2.insVal : 0;
      } else {
        d.col[q][i] = val;
        if (!val) d.ins[q][i] = 0;
      }
    }
    function stamp(cells) {
      const out = [], a = S2.brush - 1 >> 1, n = N();
      for (const [x, y] of cells) for (let dy = 0; dy < S2.brush; dy++) for (let dx = 0; dx < S2.brush; dx++) {
        out.push([x + dx - a, y + dy - a]);
        if (S2.mirror) out.push([n - 1 - (x + dx - a), y + dy - a]);
      }
      return out;
    }
    const mirrorAll = (cells) => S2.mirror ? cells.concat(cells.map(([x, y]) => [N() - 1 - x, y])) : cells;
    function lineCells(x0, y0, x1, y1) {
      const o = [], dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let e = dx + dy;
      for (; ; ) {
        o.push([x0, y0]);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * e;
        if (e2 >= dy) {
          e += dy;
          x0 += sx;
        }
        if (e2 <= dx) {
          e += dx;
          y0 += sy;
        }
      }
      return o;
    }
    function snapLine(x0, y0, x1, y1) {
      const dx = x1 - x0, dy = y1 - y0;
      if (!dx && !dy) return [x1, y1];
      let best = null, bc = -2;
      for (const [a, b] of [[1, 0], [2, 1], [1, 1], [1, 2], [0, 1]]) for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const vx = a * sx, vy = b * sy, c = (dx * vx + dy * vy) / (Math.hypot(dx, dy) * Math.hypot(vx, vy));
        if (c > bc) {
          bc = c;
          best = [vx, vy];
        }
      }
      const t = Math.round((dx * best[0] + dy * best[1]) / (best[0] ** 2 + best[1] ** 2));
      return [x0 + t * best[0], y0 + t * best[1]];
    }
    function box(x0, y0, x1, y1, e) {
      let dx = x1 - x0, dy = y1 - y0;
      if (e.shiftKey) {
        const m = Math.max(Math.abs(dx), Math.abs(dy));
        dx = Math.sign(dx || 1) * m;
        dy = Math.sign(dy || 1) * m;
      }
      if (e.altKey) return [x0 - dx, y0 - dy, x0 + dx, y0 + dy];
      return [x0, y0, x0 + dx, y0 + dy];
    }
    function rectCells(x0, y0, x1, y1, f) {
      const o = [], a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), d = Math.max(y0, y1);
      for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) if (f || x === a || x === b || y === c || y === d) o.push([x, y]);
      return o;
    }
    function ellCells(x0, y0, x1, y1, f) {
      const a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), d = Math.max(y0, y1);
      const cx = (a + b + 1) / 2, cy = (c + d + 1) / 2, rx = (b - a + 1) / 2, ry = (d - c + 1) / 2, inE = (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1.0001, o = [];
      for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) if (inE(x, y) && (f || !inE(x - 1, y) || !inE(x + 1, y) || !inE(x, y - 1) || !inE(x, y + 1))) o.push([x, y]);
      return o;
    }
    function flood(d, q, x, y, val) {
      const n = N(), L = S2.layer === "ins" ? d.ins[q] : d.col[q], col = d.col[q], t = L[y * n + x];
      if (S2.layer === "ins" && !col[y * n + x]) return;
      const seen = new Uint8Array(n * n), st = [[x, y]], cells = [];
      while (st.length) {
        const [cx, cy] = st.pop();
        if (cx < 0 || cy < 0 || cx >= n || cy >= n) continue;
        const i = cy * n + cx;
        if (seen[i] || L[i] !== t || S2.layer === "ins" && !col[i] || !inSel(q, cx, cy)) continue;
        seen[i] = 1;
        cells.push([cx, cy]);
        st.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
      }
      for (const [a, b] of cells) setCell(d, q, a, b, val);
      return cells;
    }
    function regionMask(d, q, x, y) {
      const n = N(), A = d.col[q], t = A[y * n + x], m = new Uint8Array(n * n), st = [[x, y]];
      while (st.length) {
        const [cx, cy] = st.pop();
        if (cx < 0 || cy < 0 || cx >= n || cy >= n) continue;
        const i = cy * n + cx;
        if (m[i] || A[i] !== t) continue;
        m[i] = 1;
        st.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
      }
      return m;
    }
    function setSel(q, m, add) {
      const n = N();
      if (add && S2.sel && S2.sel.q === q) for (let i = 0; i < m.length; i++) m[i] |= S2.sel.mask[i];
      let any = false;
      for (let i = 0; i < m.length; i++) if (m[i]) {
        any = true;
        break;
      }
      S2.sel = any ? { q, mask: m } : null;
      hooks.selChanged();
    }
    function selBBox(sel) {
      const n = N();
      let x0 = n, y0 = n, x1 = -1, y1 = -1;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (sel.mask[y * n + x]) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
      return x1 < 0 ? null : [x0, y0, x1, y1];
    }
    function grab(q, cut) {
      const { d } = hooks.part(), n = N(), sel = S2.sel && S2.sel.q === q ? S2.sel : { q, mask: new Uint8Array(n * n).fill(1) };
      const bb = selBBox(sel);
      if (!bb) return null;
      const [x0, y0, x1, y1] = bb, w = x1 - x0 + 1, h = y1 - y0 + 1, col = new Uint8Array(w * h), ins = new Uint8Array(w * h), mask = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y0 + y) * n + x0 + x;
        if (!sel.mask[i]) continue;
        mask[y * w + x] = 1;
        col[y * w + x] = d.col[q][i];
        ins[y * w + x] = d.ins[q][i];
        if (cut) {
          d.col[q][i] = 0;
          d.ins[q][i] = 0;
        }
      }
      return { x: x0, y: y0, w, h, col, ins, mask, q };
    }
    function commitFloat() {
      const F = S2.float;
      if (!F) return;
      const { d } = hooks.part(), n = N();
      for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) {
        const j = y * F.w + x;
        if (!F.mask[j]) continue;
        const X = F.x + x, Y = F.y + y;
        if (X < 0 || Y < 0 || X >= n || Y >= n) continue;
        if (!F.col[j]) continue;
        d.col[F.q][Y * n + X] = F.col[j];
        d.ins[F.q][Y * n + X] = F.ins[j];
      }
      S2.float = null;
      hooks.changed("part");
      draw();
    }
    const api = {
      fit,
      draw,
      resize,
      get scale() {
        return s;
      },
      copy(cut) {
        const q = S2.sel && S2.sel.q || hover && hover.q || "front";
        if (cut) hooks.pushUndo("part");
        const g = grab(q, cut);
        if (!g) return false;
        S2.clip = g;
        if (cut) {
          S2.sel = null;
          hooks.changed("part");
        }
        return true;
      },
      paste() {
        if (!S2.clip) return false;
        commitFloat();
        const q = hover && hover.q || S2.sel && S2.sel.q || S2.clip.q, c = S2.clip, n = N();
        hooks.pushUndo("part");
        S2.float = { ...c, q, col: c.col.slice(), ins: c.ins.slice(), mask: c.mask.slice(), x: c.x + c.w <= n ? c.x : 0, y: c.y + c.h <= n ? c.y : 0 };
        S2.sel = null;
        hooks.selChanged();
        draw();
        return true;
      },
      del() {
        if (!S2.sel) return false;
        const { d } = hooks.part(), q = S2.sel.q;
        hooks.pushUndo("part");
        for (let i = 0; i < S2.sel.mask.length; i++) if (S2.sel.mask[i]) {
          if (S2.layer === "ins") d.ins[q][i] = 0;
          else {
            d.col[q][i] = 0;
            d.ins[q][i] = 0;
          }
        }
        hooks.changed("part");
        return true;
      },
      selectAll() {
        const q = hover && hover.q || S2.sel && S2.sel.q || "front";
        setSel(q, new Uint8Array(N() * N()).fill(1));
        draw();
      },
      deselect() {
        commitFloat();
        S2.sel = null;
        hooks.selChanged();
        draw();
      },
      commitFloat,
      transform(op) {
        let F = S2.float;
        if (!F) {
          const q = S2.sel && S2.sel.q;
          if (!q) return false;
          hooks.pushUndo("part");
          F = grab(q, true);
          if (!F) return false;
          S2.float = F;
          S2.sel = null;
          hooks.selChanged();
        }
        const { w, h } = F, nc = new Uint8Array(w * h), ni = new Uint8Array(w * h), nm = new Uint8Array(w * h);
        let W2 = w, H2 = h;
        if (op === "cw" || op === "ccw") {
          W2 = h;
          H2 = w;
        }
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          let X = x, Y = y;
          if (op === "fh") X = w - 1 - x;
          else if (op === "fv") Y = h - 1 - y;
          else if (op === "cw") {
            X = h - 1 - y;
            Y = x;
          } else if (op === "ccw") {
            X = y;
            Y = w - 1 - x;
          }
          const j = Y * W2 + X, i = y * w + x;
          nc[j] = F.col[i];
          ni[j] = F.ins[i];
          nm[j] = F.mask[i];
        }
        Object.assign(F, { w: W2, h: H2, col: nc, ins: ni, mask: nm });
        hooks.changed("view");
        draw();
        return true;
      },
      moveFloatTo(q) {
        if (S2.float) {
          S2.float.q = q;
          draw();
        }
      },
      hoverView: () => hover && hover.q
    };
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.25 : 0.8, (e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr);
    }, { passive: false });
    canvas.addEventListener("dblclick", (e) => {
      const [gx, gy] = evGrid(e), q = quad(Math.floor(gx), Math.floor(gy));
      if (S2.focus || !q) fit();
      else fit(q);
    });
    window.addEventListener("keydown", (e) => {
      if (e.code === "Space" && !e.target.matches("input,select,textarea")) {
        spaceDown = true;
        canvas.style.cursor = "grab";
        e.preventDefault();
      }
    });
    window.addEventListener("keyup", (e) => {
      if (e.code === "Space") {
        spaceDown = false;
        canvas.style.cursor = "";
      }
    });
    canvas.addEventListener("pointerdown", (e) => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), type: e.pointerType });
      if (e.pointerType === "pen") penSeen = true;
      if (pointers.size === 2) {
        if (drag && drag.undone === false) {
          hooks.cancelStroke();
        }
        drag = null;
        overlay = null;
        lasso = null;
        const [a, b] = [...pointers.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, t: performance.now(), moved: 0 };
        return;
      }
      if (pointers.size > 2) return;
      if (e.pointerType === "touch" && penSeen) {
        pan = { x: e.clientX, y: e.clientY, ox, oy };
        return;
      }
      if (e.button === 1 || spaceDown || S2.tool === "hand") {
        pan = { x: e.clientX, y: e.clientY, ox, oy };
        return;
      }
      const [fx, fy] = evGrid(e), gx = Math.floor(fx), gy = Math.floor(fy);
      const F = S2.float;
      if (F && S2.tool === "move") {
        const q2 = quad(gx, gy) || F.q;
        const [x2, y2] = local(F.q, gx, gy);
        drag = { kind: "float", x0: x2, y0: y2, fx: F.x, fy: F.y, q: q2 };
        return;
      }
      if (F) commitFloat();
      const q = quad(gx, gy);
      if (!q) {
        if (S2.sel) api.deselect();
        return;
      }
      const [x, y] = local(q, gx, gy), { d } = hooks.part(), erase = e.button === 2 || S2.tool === "eraser", val = erase ? 0 : S2.color;
      const t = e.altKey && ["pencil", "eraser", "fill", "replace"].includes(S2.tool) ? "picker" : S2.tool;
      if (t === "picker") {
        const i = y * N() + x;
        if (S2.layer === "ins") {
          S2.insVal = d.ins[q][i];
        } else if (d.col[q][i]) S2.color = d.col[q][i];
        hooks.picked();
        return;
      }
      if (t === "wand") {
        setSel(q, regionMask(d, q, x, y), e.shiftKey);
        draw();
        return;
      }
      if (t === "select") {
        drag = { kind: "select", q, x0: x, y0: y, add: e.shiftKey };
        return;
      }
      if (t === "lasso") {
        lasso = { q, pts: [[fx - ORG2[q][0] * N(), fy - ORG2[q][1] * N()]], add: e.shiftKey };
        return;
      }
      if (t === "move") {
        hooks.pushUndo("part");
        if (S2.sel && S2.sel.q === q) {
          S2.float = grab(q, true);
          S2.sel = null;
          hooks.selChanged();
          hooks.changed("part");
          const F2 = S2.float;
          drag = { kind: "float", x0: x, y0: y, fx: F2.x, fy: F2.y };
          return;
        }
        drag = { kind: "shift", q, x0: x, y0: y, col: d.col[q].slice(), ins: d.ins[q].slice() };
        return;
      }
      hooks.pushUndo("part");
      drag = { kind: "paint", q, x0: x, y0: y, lx: x, ly: y, val, undone: false, e };
      if (t === "pencil" || t === "eraser") {
        for (const [a, b] of stamp([[x, y]])) setCell(d, q, a, b, val);
        hooks.changed("part");
      } else if (t === "fill") {
        flood(d, q, x, y, val);
        if (S2.mirror && N() - 1 - x !== x) flood(d, q, N() - 1 - x, y, val);
        drag = null;
        hooks.changed("part");
      } else if (t === "replace") {
        const from = d.col[q][y * N() + x];
        if (from && !erase) for (const v of VIEWS) {
          const A = d.col[v];
          for (let i = 0; i < A.length; i++) if (A[i] === from) A[i] = S2.color;
        }
        drag = null;
        hooks.changed("part");
      } else shape(x, y, e);
    });
    function shape(x, y, e) {
      const dr = drag, t = S2.tool, f = t.endsWith("f");
      let c = null;
      if (t === "line") {
        const [ex, ey] = e.shiftKey ? snapLine(dr.x0, dr.y0, x, y) : [x, y];
        c = stamp(lineCells(dr.x0, dr.y0, ex, ey));
      } else if (t.startsWith("rect")) {
        const b = box(dr.x0, dr.y0, x, y, e);
        c = mirrorAll(rectCells(...b, f));
      } else if (t.startsWith("ell")) {
        const b = box(dr.x0, dr.y0, x, y, e);
        c = mirrorAll(ellCells(...b, f));
      }
      if (c) {
        overlay = { q: dr.q, cells: c, val: dr.val };
        dr.cells = c;
        draw();
      }
    }
    canvas.addEventListener("pointermove", (e) => {
      if (pointers.has(e.pointerId)) {
        const p = pointers.get(e.pointerId);
        p.x = e.clientX;
        p.y = e.clientY;
      }
      if (pinch && pointers.size === 2) {
        const [a, b] = [...pointers.values()], dd = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        const r = canvas.getBoundingClientRect();
        ox += (mx - pinch.mx) * dpr;
        oy += (my - pinch.my) * dpr;
        pinch.moved += Math.abs(mx - pinch.mx) + Math.abs(my - pinch.my) + Math.abs(dd - pinch.d);
        if (Math.abs(dd - pinch.d) > 6) {
          zoomAt(dd / pinch.d, (mx - r.left) * dpr, (my - r.top) * dpr);
          pinch.d = dd;
        }
        pinch.mx = mx;
        pinch.my = my;
        draw();
        return;
      }
      if (pan) {
        ox = pan.ox + (e.clientX - pan.x) * dpr;
        oy = pan.oy + (e.clientY - pan.y) * dpr;
        draw();
        return;
      }
      const [fx, fy] = evGrid(e), gx = Math.floor(fx), gy = Math.floor(fy), q = quad(gx, gy);
      hover = q ? { q, ...(([a, b]) => ({ lx: a, ly: b }))(local(q, gx, gy)) } : null;
      hooks.hover(hover);
      if (lasso) {
        lasso.pts.push([fx - ORG2[lasso.q][0] * N(), fy - ORG2[lasso.q][1] * N()]);
        draw();
        return;
      }
      if (!drag) {
        draw();
        return;
      }
      const dr = drag, { d } = hooks.part();
      if (dr.kind === "float") {
        const F = S2.float;
        const [x2, y2] = local(F.q, gx, gy);
        F.x = dr.fx + x2 - dr.x0;
        F.y = dr.fy + y2 - dr.y0;
        const nq = quad(gx, gy);
        if (nq && nq !== F.q && e.altKey) {
          F.q = nq;
        }
        draw();
        return;
      }
      const [x, y] = local(dr.q, gx, gy);
      if (dr.kind === "select") {
        const b = box(dr.x0, dr.y0, x, y, e);
        overlay = { q: dr.q, cells: rectCells(...b, true), val: -1, rect: b };
        draw();
        return;
      }
      if (dr.kind === "shift") {
        const n = N(), dx = x - dr.x0, dy = y - dr.y0, C = d.col[dr.q], I = d.ins[dr.q];
        C.fill(0);
        I.fill(0);
        for (let yy = 0; yy < n; yy++) for (let xx = 0; xx < n; xx++) {
          const sx = xx - dx, sy = yy - dy;
          if (sx >= 0 && sy >= 0 && sx < n && sy < n) {
            C[yy * n + xx] = dr.col[sy * n + sx];
            I[yy * n + xx] = dr.ins[sy * n + sx];
          }
        }
        hooks.changed("part");
        return;
      }
      if (S2.tool === "pencil" || S2.tool === "eraser") {
        for (const [a, b] of stamp(lineCells(dr.lx, dr.ly, x, y))) setCell(d, dr.q, a, b, dr.val);
        dr.lx = x;
        dr.ly = y;
        hooks.changed("part");
      } else shape(x, y, e);
    });
    const end = (e) => {
      const p = pointers.get(e.pointerId);
      pointers.delete(e.pointerId);
      if (pinch) {
        if (pointers.size === 0) {
          if (performance.now() - pinch.t < 260 && pinch.moved < 20) hooks.undo();
          pinch = null;
        }
        return;
      }
      if (pan) {
        pan = null;
        return;
      }
      if (lasso) {
        const n = N(), m = new Uint8Array(n * n), P = lasso.pts;
        const inside = (x, y) => {
          let c = false;
          for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
            const [xi, yi] = P[i], [xj, yj] = P[j];
            if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
          }
          return c;
        };
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (inside(x + 0.5, y + 0.5)) m[y * n + x] = 1;
        setSel(lasso.q, m, lasso.add);
        lasso = null;
        draw();
        return;
      }
      if (!drag) return;
      const dr = drag, { d } = hooks.part();
      if (dr.kind === "select" && overlay && overlay.rect) {
        const n = N(), m = new Uint8Array(n * n), [a, b, c2, d2] = overlay.rect;
        for (let y = Math.max(0, Math.min(b, d2)); y <= Math.min(n - 1, Math.max(b, d2)); y++) for (let x = Math.max(0, Math.min(a, c2)); x <= Math.min(n - 1, Math.max(a, c2)); x++) m[y * n + x] = 1;
        setSel(dr.q, m, dr.add);
      } else if (dr.kind === "select") {
        S2.sel = null;
        hooks.selChanged();
      }
      if (dr.kind === "paint" && dr.cells) {
        for (const [a, b] of dr.cells) setCell(d, dr.q, a, b, dr.val);
        hooks.changed("part");
      }
      if (dr.kind === "float") hooks.changed("view");
      overlay = null;
      drag = null;
      draw();
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("pointerleave", () => {
      if (!drag && !pan) {
        hover = null;
        hooks.hover(null);
        draw();
      }
    });
    function draw() {
      const n = N(), W = canvas.width, H = canvas.height;
      if (!W) return;
      const { meta, d } = hooks.part(), vol2 = hooks.vol(), pal = S2.proj.palette.map(hex2rgb), blk = Math.max(2, n / 8 | 0);
      ctx.fillStyle = getComputedStyle(sheet).backgroundColor || "#2a2d33";
      ctx.fillRect(0, 0, W, H);
      bg.width = bg.height = fg.width = fg.height = 2 * n;
      const bx = bg.getContext("2d"), fx = fg.getContext("2d"), bi = bx.createImageData(2 * n, 2 * n), fi = fx.createImageData(2 * n, 2 * n);
      const isLathe = meta.kind === "lathe";
      for (let gy = 0; gy < 2 * n; gy++) for (let gx = 0; gx < 2 * n; gx++) {
        const q = quad(gx, gy), o = (gy * 2 * n + gx) * 4;
        let c;
        if (!q) c = (gx + gy) % 4 < 2 ? [58, 62, 70] : [46, 50, 57];
        else if (isLathe && q === "side") c = (gx + gy) % 4 < 2 ? [70, 72, 78] : [60, 62, 68];
        else c = (gx / blk | 0) + (gy / blk | 0) & 1 ? [140, 140, 140] : [168, 168, 168];
        bi.data[o] = c[0];
        bi.data[o + 1] = c[1];
        bi.data[o + 2] = c[2];
        bi.data[o + 3] = 255;
        if (!q) continue;
        const [a, b] = ORG2[q], i = (gy - b * n) * n + gx - a * n, v = d.col[q][i];
        if (!v) continue;
        let p = pal[v - 1] || [255, 0, 255];
        if (S2.layer === "ins") {
          const k = d.ins[q][i] / Math.max(1, n - 1);
          p = [p[0] * (1 - 0.7 * k) + 40 * k, p[1] * (1 - 0.7 * k) + 90 * k, p[2] * (1 - 0.7 * k) + 200 * k];
        }
        fi.data[o] = p[0];
        fi.data[o + 1] = p[1];
        fi.data[o + 2] = p[2];
        fi.data[o + 3] = 255;
      }
      bx.putImageData(bi, 0, 0);
      fx.putImageData(fi, 0, 0);
      ctx.imageSmoothingEnabled = false;
      const G = 2 * n * s;
      ctx.drawImage(bg, ox, oy, G, G);
      for (const q of VIEWS) {
        const r = S2.refs[q];
        if (!r || !r.bitmap) continue;
        const [a, b] = ORG2[q];
        ctx.globalAlpha = r.opacity;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(r.bitmap, ox + a * n * s, oy + b * n * s, n * s, n * s);
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = 1;
      }
      const prev = S2.onion && hooks.prevData();
      if (prev) {
        on.width = on.height = 2 * n;
        const ox2 = on.getContext("2d"), oi = ox2.createImageData(2 * n, 2 * n);
        for (const q of VIEWS) {
          const [a, b] = ORG2[q];
          for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
            const v = prev.col[q][y * n + x];
            if (!v) continue;
            const o = ((b * n + y) * 2 * n + a * n + x) * 4;
            oi.data[o] = 120;
            oi.data[o + 1] = 200;
            oi.data[o + 2] = 255;
            oi.data[o + 3] = 90;
          }
        }
        ox2.putImageData(oi, 0, 0);
        ctx.drawImage(on, ox, oy, G, G);
      }
      ctx.drawImage(fg, ox, oy, G, G);
      if (vol2) for (const q of VIEWS) {
        if (isLathe && q === "side") continue;
        const [a, b] = ORG2[q], X0 = ox + a * n * s, Y0 = oy + b * n * s, P = vol2.proj[q], dm = vol2.dead[meta.id] && vol2.dead[meta.id][q], C = d.col[q];
        if (S2.ov.proj) {
          ctx.fillStyle = "rgba(90,170,255,.28)";
          for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
            if (C[y * n + x]) continue;
            const j = localToWorldProj(n, q, d.off, x, y);
            if (j >= 0 && P[j]) ctx.fillRect(X0 + x * s, Y0 + y * s, s, s);
          }
        }
        if (S2.ov.dead && dm) {
          ctx.strokeStyle = "rgba(230,40,40,.95)";
          ctx.fillStyle = "rgba(230,40,40,.35)";
          ctx.lineWidth = Math.max(1, s / 8);
          ctx.beginPath();
          for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (dm[y * n + x]) {
            const px = X0 + x * s, py = Y0 + y * s;
            ctx.fillRect(px, py, s, s);
            if (s >= 6) {
              ctx.moveTo(px, py + s);
              ctx.lineTo(px + s, py);
            }
          }
          ctx.stroke();
        }
      }
      if (S2.layer === "ins" && s >= 16) {
        ctx.fillStyle = "#fff";
        ctx.font = `600 ${Math.floor(s * 0.45)}px system-ui,sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (const q of VIEWS) {
          const [a, b] = ORG2[q];
          for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
            const i = y * n + x;
            if (d.col[q][i] && d.ins[q][i]) ctx.fillText(d.ins[q][i], ox + (a * n + x + 0.5) * s, oy + (b * n + y + 0.5) * s);
          }
        }
        ctx.textAlign = "start";
      }
      if (s >= 10 && S2.ov.grid) {
        ctx.strokeStyle = "rgba(0,0,0,.14)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 1; i < 2 * n; i++) {
          const X = Math.round(ox + i * s) + 0.5, Y = Math.round(oy + i * s) + 0.5;
          ctx.moveTo(X, oy);
          ctx.lineTo(X, oy + G);
          ctx.moveTo(ox, Y);
          ctx.lineTo(ox + G, Y);
        }
        ctx.stroke();
      }
      const L = n * s, lx = ox + L, fs = Math.max(11 * dpr, Math.min(28 * dpr, L / 9));
      if (L > 90) {
        ctx.fillStyle = "#d5d2cb";
        ctx.font = `600 ${fs | 0}px "Golos Text",sans-serif`;
        ctx.textBaseline = "middle";
        ctx.fillText(meta.name.slice(0, 18), lx + L * 0.1, oy + L * 0.18);
        ctx.font = `500 ${fs * 0.62 | 0}px "Golos Text",sans-serif`;
        ctx.fillStyle = "#b8b5ae";
        const lines = [isLathe ? "↙ профиль вращения" : "↙ спереди · ↘ сбоку", "↖ сверху", S2.layer === "ins" ? "слой: глубина " + S2.insVal : "слой: цвет", "пустой вид не ограничивает"];
        lines.forEach((t, k) => ctx.fillText(t, lx + L * 0.1, oy + L * (0.36 + k * 0.14)));
      }
      if (hover && S2.ov.guides) {
        const { q, lx: hx, ly: hy } = hover;
        ctx.fillStyle = "rgba(239,106,76,.2)";
        const rowAt = (qq, r) => {
          const [a, b] = ORG2[qq];
          ctx.fillRect(ox + a * L, oy + (b * n + r) * s, L, s);
        };
        const colAt = (qq, c) => {
          const [a, b] = ORG2[qq];
          ctx.fillRect(ox + (a * n + c) * s, oy + b * L, s, L);
        };
        if (q === "front") {
          rowAt("side", hy);
          colAt("top", hx);
        }
        if (q === "side") {
          rowAt("front", hy);
          rowAt("top", n - 1 - hx);
        }
        if (q === "top") {
          colAt("front", hx);
          colAt("side", n - 1 - hy);
        }
      }
      const ants = (q, m, X, Y, w, h) => {
        const [a, b] = ORG2[q], X0 = ox + (a * n + X) * s, Y0 = oy + (b * n + Y) * s;
        ctx.beginPath();
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          if (!m[y * w + x]) continue;
          const px = X0 + x * s, py = Y0 + y * s;
          if (x === 0 || !m[y * w + x - 1]) {
            ctx.moveTo(px, py);
            ctx.lineTo(px, py + s);
          }
          if (x === w - 1 || !m[y * w + x + 1]) {
            ctx.moveTo(px + s, py);
            ctx.lineTo(px + s, py + s);
          }
          if (y === 0 || !m[(y - 1) * w + x]) {
            ctx.moveTo(px, py);
            ctx.lineTo(px + s, py);
          }
          if (y === h - 1 || !m[(y + 1) * w + x]) {
            ctx.moveTo(px, py + s);
            ctx.lineTo(px + s, py + s);
          }
        }
        ctx.lineWidth = Math.max(1, dpr);
        ctx.setLineDash([]);
        ctx.strokeStyle = "#fff";
        ctx.stroke();
        ctx.setLineDash([4 * dpr, 4 * dpr]);
        ctx.strokeStyle = "#000";
        ctx.stroke();
        ctx.setLineDash([]);
      };
      if (S2.sel) ants(S2.sel.q, S2.sel.mask, 0, 0, n, n);
      if (S2.float) {
        const F = S2.float, [a, b] = ORG2[F.q];
        ctx.globalAlpha = 0.9;
        for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) {
          const j = y * F.w + x;
          if (!F.mask[j] || !F.col[j]) continue;
          const X = F.x + x, Y = F.y + y;
          if (X < 0 || Y < 0 || X >= n || Y >= n) continue;
          const p = pal[F.col[j] - 1];
          ctx.fillStyle = `rgb(${p[0]},${p[1]},${p[2]})`;
          ctx.fillRect(ox + (a * n + X) * s, oy + (b * n + Y) * s, s, s);
        }
        ctx.globalAlpha = 1;
        ants(F.q, F.mask, F.x, F.y, F.w, F.h);
      }
      if (lasso && lasso.pts.length > 1) {
        const [a, b] = ORG2[lasso.q];
        ctx.beginPath();
        lasso.pts.forEach(([x, y], i) => {
          const X = ox + (a * n + x) * s, Y = oy + (b * n + y) * s;
          i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
        });
        ctx.strokeStyle = ACC;
        ctx.lineWidth = 1.5 * dpr;
        ctx.stroke();
      }
      if (overlay) {
        const [a, b] = ORG2[overlay.q];
        if (overlay.val < 0) {
          ctx.strokeStyle = ACC;
          ctx.lineWidth = dpr;
          ctx.setLineDash([4 * dpr, 3 * dpr]);
          const r = overlay.rect;
          const x0 = Math.min(r[0], r[2]), y0 = Math.min(r[1], r[3]);
          ctx.strokeRect(ox + (a * n + x0) * s, oy + (b * n + y0) * s, (Math.abs(r[2] - r[0]) + 1) * s, (Math.abs(r[3] - r[1]) + 1) * s);
          ctx.setLineDash([]);
        } else {
          const p = overlay.val ? pal[overlay.val - 1] : [255, 255, 255];
          ctx.fillStyle = `rgba(${p[0]},${p[1]},${p[2]},.7)`;
          for (const [x, y] of overlay.cells) if (x >= 0 && y >= 0 && x < n && y < n) ctx.fillRect(ox + (a * n + x) * s, oy + (b * n + y) * s, s, s);
        }
      }
      if (hover) {
        const [a, b] = ORG2[hover.q];
        ctx.strokeStyle = ACC;
        ctx.lineWidth = Math.max(1, s / 6);
        ctx.strokeRect(ox + (a * n + hover.lx) * s, oy + (b * n + hover.ly) * s, s, s);
      }
      ctx.strokeStyle = ACC;
      ctx.lineWidth = Math.max(2 * dpr, s / 4);
      ctx.beginPath();
      ctx.moveTo(ox + L, oy);
      ctx.lineTo(ox + L, oy + G);
      ctx.moveTo(ox, oy + L);
      ctx.lineTo(ox + G, oy + L);
      ctx.stroke();
      ctx.strokeStyle = "rgba(0,0,0,.4)";
      ctx.lineWidth = dpr;
      ctx.strokeRect(ox - 0.5, oy - 0.5, G + 1, G + 1);
    }
    return api;
  }

  // aseprite/trivid.lua
  var trivid_default = `-- Тривид для Aseprite: объём по трём видам прямо в редакторе.
-- Спрайт 2N×2N в раскладке Тривида: сверху-слева — вид сверху, снизу-слева — спереди, снизу-справа — сбоку;
-- правая верхняя четверть не используется. Пустой вид объём не ограничивает.
-- Ядро (Trivid.build, Trivid.render) не зависит от Aseprite: его же проверяют тесты.

Trivid = Trivid or {}
local T = Trivid

local function rgba(r, g, b, a) return (r & 255) | ((g & 255) << 8) | ((b & 255) << 16) | ((a & 255) << 24) end
local function R(c) return c & 255 end
local function G(c) return (c >> 8) & 255 end
local function B(c) return (c >> 16) & 255 end
local function A(c) return (c >> 24) & 255 end
T.rgba, T.R, T.G, T.B, T.A = rgba, R, G, B, A

-- getPx(x, y) → упакованный RGBA (0 — пусто). Возвращает объём: occ[i] = цвет (по граням: cz, cx, cy).
function T.build(N, getPx)
  local F, S, Tp = {}, {}, {}
  local fe, se, te = false, false, false
  for y = 0, N - 1 do for x = 0, N - 1 do
    local f = getPx(x, N + y); if A(f) < 128 then f = 0 end; F[y * N + x] = f; if f ~= 0 then fe = true end
    local s = getPx(N + x, N + y); if A(s) < 128 then s = 0 end; S[y * N + x] = s; if s ~= 0 then se = true end
    local t = getPx(x, y); if A(t) < 128 then t = 0 end; Tp[y * N + x] = t; if t ~= 0 then te = true end
  end end
  local vol = { N = N, occ = {}, cx = {}, cy = {}, cz = {}, count = 0, minY = N }
  if not (fe or se or te) then vol.minY = 0; return vol end
  for z = 0, N - 1 do for y = 0, N - 1 do
    local r0 = (N - 1 - y) * N
    local sv = S[r0 + N - 1 - z]
    if not (se and sv == 0) then
      for x = 0, N - 1 do
        local fv, tv = F[r0 + x], Tp[z * N + x]
        if not (fe and fv == 0) and not (te and tv == 0) then
          local i = x + N * (y + N * z)
          local cz = fe and fv or (se and sv or tv)
          local cx = se and sv or (fe and fv or tv)
          local cy = te and tv or (fe and fv or sv)
          vol.occ[i] = cz; vol.cz[i] = cz; vol.cx[i] = cx; vol.cy[i] = cy
          vol.count = vol.count + 1
          if y < vol.minY then vol.minY = y end
        end
      end
    end
  end end
  if vol.count == 0 then vol.minY = 0 end
  return vol
end

local function norm(v) local l = math.sqrt(v[1] ^ 2 + v[2] ^ 2 + v[3] ^ 2); if l == 0 then l = 1 end; return { v[1] / l, v[2] / l, v[3] / l } end
local function basis(f)
  local r = norm({ -f[3], 0, f[1] })
  local u = norm({ r[2] * f[3] - r[3] * f[2], r[3] * f[1] - r[1] * f[3], r[1] * f[2] - r[2] * f[1] })
  return r, u
end

-- Камеры: те же формулы, что в camera.js
function T.freeCamera(N, rot, pitch, ppu)
  local th, ph = math.rad(rot), math.rad(pitch)
  local f = { -math.sin(th) * math.cos(ph), -math.sin(ph), -math.cos(th) * math.cos(ph) }
  local r, u = basis(f)
  local W = math.ceil(N * math.sqrt(3) * ppu) + 2
  local C, D = N / 2, N * 2
  return { W = W, H = W, d = f, f = f, r = r, u = u, origin = function(px, py)
    local sx, sy = (px + 0.5 - W / 2) / ppu, (W / 2 - py - 0.5) / ppu
    return C + r[1] * sx + u[1] * sy - f[1] * D, C + r[2] * sx + u[2] * sy - f[2] * D, C + r[3] * sx + u[3] * sy - f[3] * D
  end }
end
function T.pixelCamera(N, dir, k, h)
  local i = dir % 8
  local diag = (i % 2) == 1
  local m = ((i - (diag and 1 or 0)) // 2) % 4
  local cs, sn = ({ 1, 0, -1, 0 })[m + 1], ({ 0, 1, 0, -1 })[m + 1]
  local n = N / 2
  local hw = math.max(2 * k * 2 * n, 2 * k * n)
  local hh = math.max(k * 2 * n + h * n, k * n + h * n)
  local W, H = 2 * math.ceil(hw + 2), 2 * math.ceil(hh + 2)
  local C, ox, oy = N / 2, W / 2, H / 2
  local du = diag and { -1, -2 * k / h, -1 } or { 0, -k / h, -1 }
  local function toWorld(x, y, z) return x * cs + z * sn, y, -x * sn + z * cs end
  local dx, dy, dz = toWorld(du[1], du[2], du[3])
  local f = norm({ dx, dy, dz })
  local r, u = basis(f)
  return { W = W, H = H, d = { dx, dy, dz }, f = f, r = r, u = u, origin = function(px, py)
    local sx, sy = px + 0.5 - ox, py + 0.5 - oy
    local ux, uz
    if diag then local a, b = sx / (2 * k), sy / k; ux = (a + b) / 2; uz = (b - a) / 2
    else ux = sx / (2 * k); uz = sy / k end
    local wx, _, wz = toWorld(ux, 0, uz)
    return C + wx, C, C + wz
  end }
end

local function trace(occ, N, ox, oy, oz, dx, dy, dz)
  local t0, t1, ax = -math.huge, math.huge, -1
  local o, d = { ox, oy, oz }, { dx, dy, dz }
  for a = 1, 3 do
    if d[a] == 0 then
      if o[a] < 0 or o[a] > N then return nil end
    else
      local ta, tb = -o[a] / d[a], (N - o[a]) / d[a]
      if ta > tb then ta, tb = tb, ta end
      if ta > t0 then t0 = ta; ax = a end
      if tb < t1 then t1 = tb end
    end
  end
  if t1 <= t0 then return nil end
  local e = 1e-7
  local px, py, pz = ox + dx * (t0 + e), oy + dy * (t0 + e), oz + dz * (t0 + e)
  local function cl(v) v = math.floor(v); if v < 0 then return 0 elseif v > N - 1 then return N - 1 end; return v end
  local ix, iy, iz = cl(px), cl(py), cl(pz)
  local sx, sy, sz = dx > 0 and 1 or -1, dy > 0 and 1 or -1, dz > 0 and 1 or -1
  local tdx = dx ~= 0 and math.abs(1 / dx) or math.huge
  local tdy = dy ~= 0 and math.abs(1 / dy) or math.huge
  local tdz = dz ~= 0 and math.abs(1 / dz) or math.huge
  local tmx = dx ~= 0 and ((ix + (dx > 0 and 1 or 0)) - px) / dx or math.huge
  local tmy = dy ~= 0 and ((iy + (dy > 0 and 1 or 0)) - py) / dy or math.huge
  local tmz = dz ~= 0 and ((iz + (dz > 0 and 1 or 0)) - pz) / dz or math.huge
  local last = ax
  for _ = 1, 3 * N + 3 do
    local idx = ix + N * iy + N * N * iz
    if occ[idx] then return idx, last, (last == 1 and sx or (last == 2 and sy or sz)) end
    if tmx < tmy and tmx < tmz then ix = ix + sx; if ix < 0 or ix >= N then return nil end; tmx = tmx + tdx; last = 1
    elseif tmy < tmz then iy = iy + sy; if iy < 0 or iy >= N then return nil end; tmy = tmy + tdy; last = 2
    else iz = iz + sz; if iz < 0 or iz >= N then return nil end; tmz = tmz + tdz; last = 3 end
  end
  return nil
end

-- opts: mode ('normal'|'lit'|'flat'), steps, amb (0..1), laz, lel (градусы), outline (bool)
-- putPx(x, y, packedRGBA). Возвращает число закрашенных пикселей.
function T.render(vol, cam, opts, putPx)
  local N, occ, W, H = vol.N, vol.occ, cam.W, cam.H
  local d, r, u, f = cam.d, cam.r, cam.u, cam.f
  local la, le = math.rad(opts.laz or -40), math.rad(opts.lel or 45)
  local Lv = { math.cos(le) * math.sin(la), math.sin(le), math.cos(le) * math.cos(la) }
  local Lw = { r[1] * Lv[1] + u[1] * Lv[2] - f[1] * Lv[3], r[2] * Lv[1] + u[2] * Lv[2] - f[2] * Lv[3], r[3] * Lv[1] + u[3] * Lv[2] - f[3] * Lv[3] }
  local amb, steps, mode = opts.amb or 0.3, opts.steps or 4, opts.mode or 'normal'
  local buf, hit, n = {}, {}, 0
  for py = 0, H - 1 do for px = 0, W - 1 do
    local ox, oy, oz = cam.origin(px, py)
    local idx, axis, sg = trace(occ, N, ox, oy, oz, d[1], d[2], d[3])
    if idx then
      local nv = { 0, 0, 0 }; nv[axis] = -sg
      local c
      if mode == 'normal' then
        local vx = nv[1] * r[1] + nv[2] * r[2] + nv[3] * r[3]
        local vy = nv[1] * u[1] + nv[2] * u[2] + nv[3] * u[3]
        local vz = -(nv[1] * f[1] + nv[2] * f[2] + nv[3] * f[3])
        c = rgba(math.floor((vx + 1) * 127.5), math.floor(((opts.flipg and -vy or vy) + 1) * 127.5), math.floor((vz + 1) * 127.5), 255)
      else
        local base = axis == 1 and vol.cx[idx] or (axis == 2 and vol.cy[idx] or vol.cz[idx])
        local I = 1
        if mode == 'lit' then
          local dif = math.max(0, nv[1] * Lw[1] + nv[2] * Lw[2] + nv[3] * Lw[3])
          I = amb + (1 - amb) * dif
          if steps > 0 then I = math.floor(I * steps + 0.5) / steps end
        end
        c = rgba(math.floor(R(base) * I), math.floor(G(base) * I), math.floor(B(base) * I), 255)
      end
      buf[py * W + px] = c; hit[py * W + px] = true; n = n + 1
    end
  end end
  if opts.outline and mode ~= 'normal' then
    for py = 0, H - 1 do for px = 0, W - 1 do
      local i = py * W + px
      if not hit[i] then
        local j = (px > 0 and hit[i - 1] and i - 1) or (px < W - 1 and hit[i + 1] and i + 1) or (py > 0 and hit[i - W] and i - W) or (py < H - 1 and hit[i + W] and i + W)
        if j then local c = buf[j]; buf[i] = rgba(math.floor(R(c) * 0.42), math.floor(G(c) * 0.42), math.floor(B(c) * 0.42), 255) end
      end
    end end
  end
  for i, c in pairs(buf) do putPx(i % W, i // W, c) end
  return n
end

-- ---------- Aseprite ----------
local function readSprite(spr, frame)
  if spr.width ~= spr.height or spr.width % 2 ~= 0 then return nil, 'Нужен квадратный спрайт 2N×2N (раскладка Тривида)' end
  local img = Image(spr.spec)
  img:drawSprite(spr, type(frame) == "number" and frame or frame.frameNumber)
  local pal = spr.palettes[1]
  local get
  if img.colorMode == ColorMode.INDEXED then
    local tr = spr.transparentColor
    get = function(x, y) local i = img:getPixel(x, y); if i == tr then return 0 end; local c = pal:getColor(i); return rgba(c.red, c.green, c.blue, c.alpha) end
  elseif img.colorMode == ColorMode.GRAY then
    get = function(x, y) local v = img:getPixel(x, y); local g, a = app.pixelColor.grayaV(v), app.pixelColor.grayaA(v); return rgba(g, g, g, a) end
  else
    get = function(x, y) local v = img:getPixel(x, y); return rgba(app.pixelColor.rgbaR(v), app.pixelColor.rgbaG(v), app.pixelColor.rgbaB(v), app.pixelColor.rgbaA(v)) end
  end
  return T.build(spr.width // 2, get)
end
local function toImage(vol, cam, opts)
  local img = Image(cam.W, cam.H, ColorMode.RGB)
  img:clear()
  T.render(vol, cam, opts, function(x, y, c) img:drawPixel(x, y, app.pixelColor.rgba(R(c), G(c), B(c), A(c))) end)
  return img
end

local function camFor(N, st, rot)
  if st.cam == 'Пиксельная 2:1' then return T.pixelCamera(N, math.floor(rot / 45 + 0.5) % 8, st.k, st.k * st.hm) end
  return T.freeCamera(N, rot, st.pitch, st.ppu)
end
local MODES = { ['Нормали'] = 'normal', ['Свет'] = 'lit', ['Цвет'] = 'flat' }

local function openDialog()
  local spr = app.activeSprite
  if not spr then return app.alert('Откройте спрайт в раскладке Тривида (2N×2N)') end
  local vol, err = readSprite(spr, app.activeFrame)
  if not vol then return app.alert(err) end
  local st = { rot = 45, pitch = 30, ppu = 2, cam = 'Свободная', k = 1, hm = 2, mode = 'Нормали', outline = false, zoom = 2 }
  local preview
  local function opts() return { mode = MODES[st.mode], steps = 4, amb = 0.3, outline = st.outline } end
  local function refresh() preview = toImage(vol, camFor(vol.N, st, st.rot), opts()) end
  refresh()
  local dlg = Dialog { title = 'Тривид — объём по трём видам' }
  dlg:canvas { id = 'view', width = 320, height = 320, onpaint = function(ev)
    local gc = ev.context
    gc.antialias = false
    local z = st.zoom
    local w, h = preview.width * z, preview.height * z
    gc:drawImage(preview, Rectangle(0, 0, preview.width, preview.height), Rectangle((gc.width - w) // 2, (gc.height - h) // 2, w, h))
  end }
  local function upd() refresh(); dlg:repaint() end
  dlg:combobox { id = 'cam', label = 'Камера', option = st.cam, options = { 'Свободная', 'Пиксельная 2:1' }, onchange = function() st.cam = dlg.data.cam; upd() end }
  dlg:slider { id = 'rot', label = 'Поворот', min = 0, max = 359, value = st.rot, onchange = function() st.rot = dlg.data.rot; upd() end }
  dlg:slider { id = 'pitch', label = 'Наклон', min = 0, max = 90, value = st.pitch, onchange = function() st.pitch = dlg.data.pitch; upd() end }
  dlg:slider { id = 'k', label = 'Плитка k', min = 1, max = 4, value = st.k, onchange = function() st.k = dlg.data.k; upd() end }
  dlg:combobox { id = 'mode', label = 'Режим', option = st.mode, options = { 'Нормали', 'Свет', 'Цвет' }, onchange = function() st.mode = dlg.data.mode; upd() end }
  dlg:check { id = 'outline', text = 'Контур sel-out', selected = false, onclick = function() st.outline = dlg.data.outline; upd() end }
  dlg:slider { id = 'zoom', label = 'Масштаб', min = 1, max = 6, value = st.zoom, onchange = function() st.zoom = dlg.data.zoom; dlg:repaint() end }
  dlg:number { id = 'dirs', label = 'Направлений', text = '8', decimals = 0 }
  dlg:button { text = 'Перечитать спрайт', onclick = function() local v, e = readSprite(spr, app.activeFrame); if v then vol = v; upd() else app.alert(e) end end }
  dlg:button { text = 'Лист в новый спрайт', onclick = function()
    local D = math.max(1, math.floor(dlg.data.dirs))
    local cam0 = camFor(vol.N, st, 0)
    local out = Sprite(cam0.W, cam0.H, ColorMode.RGB)
    out.filename = 'trivid_sheet'
    local modes = { MODES[st.mode] }
    if modes[1] ~= 'normal' then modes[2] = 'normal' end
    local layers = { out.layers[1] }
    layers[1].name = modes[1]
    if modes[2] then layers[2] = out:newLayer(); layers[2].name = 'normal' end
    for i = 1, D do
      if i > 1 then out:newEmptyFrame() end
      local rot = (i - 1) * 360 / D
      for li, m in ipairs(modes) do
        local o = opts(); o.mode = m
        out:newCel(layers[li], i, toImage(vol, camFor(vol.N, st, rot), o), Point(0, 0))
      end
    end
    app.refresh()
  end }
  dlg:button { text = 'Закрыть' }
  dlg:show { wait = false }
end

function init(plugin)
  plugin:newCommand { id = 'TrividPreview', title = 'Тривид: объём по трём видам…', group = 'edit_fx', onclick = openDialog }
end
function exit(plugin) end

return T
`;

  // aseprite/package.json.txt
  var package_json_default = '{\n  "name": "trivid",\n  "displayName": "Тривид",\n  "description": "Объём по трём видам: предпросмотр поворота и лист направлений из спрайта 2N×2N в раскладке Тривида.",\n  "version": "1.0.0",\n  "author": { "name": "Ranatar" },\n  "categories": ["Scripts"],\n  "contributes": { "scripts": [{ "path": "./trivid.lua" }] }\n}\n';

  // src/ui/main.js
  var S = {
    proj: example("chair"),
    fi: 0,
    pid: null,
    layer: "col",
    insVal: 2,
    color: 1,
    tool: "pencil",
    brush: 1,
    mirror: false,
    sel: null,
    float: null,
    clip: null,
    refs: {},
    ov: { dead: true, proj: true, guides: true, grid: true },
    onion: false,
    focus: null,
    R: { ...DEFAULTS },
    pvZoom: 1,
    voxTool: "off",
    sliceY: 0,
    playing: false,
    pf: 0,
    projectId: null,
    name: "Стул",
    floor: true
  };
  S.pid = S.proj.parts[0].id;
  var part = () => {
    const meta = S.proj.parts.find((p) => p.id === S.pid) || S.proj.parts[0];
    S.pid = meta.id;
    return { meta, d: S.proj.frames[S.fi].data[meta.id] };
  };
  var undo = [];
  var redo = [];
  function snap(kind) {
    if (kind === "part") {
      const { meta, d } = part();
      return { kind, fi: S.fi, pid: meta.id, data: cloneData(d) };
    }
    if (kind === "edits") return { kind, fi: S.fi, edits: new Map(S.proj.frames[S.fi].edits) };
    return { kind: "proj", proj: cloneProject(S.proj), fi: S.fi, pid: S.pid };
  }
  function restore(e) {
    if (e.kind === "part") {
      const f = S.proj.frames[e.fi];
      if (f && f.data[e.pid]) {
        f.data[e.pid] = e.data;
        S.fi = e.fi;
        S.pid = e.pid;
      }
    } else if (e.kind === "edits") {
      const f = S.proj.frames[e.fi];
      if (f) {
        f.edits = e.edits;
        S.fi = e.fi;
      }
    } else {
      S.proj = e.proj;
      S.fi = Math.min(e.fi, S.proj.frames.length - 1);
      S.pid = e.pid;
    }
  }
  var sameTarget = (e) => e.kind === "part" ? snap("part") : e.kind === "edits" ? snap("edits") : snap("proj");
  function pushUndo(kind) {
    undo.push(snap(kind));
    if (undo.length > 150) undo.shift();
    redo = [];
  }
  function undoStep(from, to) {
    if (!from.length) return;
    const e = from.pop();
    const cur = (() => {
      const keep = { fi: S.fi, pid: S.pid };
      S.fi = e.fi ?? S.fi;
      S.pid = e.pid ?? S.pid;
      const c = sameTarget(e);
      S.fi = keep.fi;
      S.pid = keep.pid;
      return c;
    })();
    restore(e);
    to.push(cur);
    S.float = null;
    S.sel = null;
    changed("all");
  }
  var undoFn = () => undoStep(undo, redo);
  var redoFn = () => undoStep(redo, undo);
  var ver = 1;
  var vol = null;
  var volVer = 0;
  var volCache = /* @__PURE__ */ new Map();
  function volFor(fi) {
    const key = fi + ":" + ver;
    if (fi === S.fi && vol && volVer === ver) return vol;
    if (volCache.has(key)) return volCache.get(key);
    const v = buildVolume(S.proj, fi);
    volCache.set(key, v);
    if (volCache.size > 40) volCache.delete(volCache.keys().next().value);
    return v;
  }
  var dirtyEd = true;
  var dirtyPv = true;
  var dirtyPanels = true;
  function changed(kind) {
    ver++;
    dirtyEd = true;
    dirtyPv = true;
    if (kind === "all" || kind === "proj") dirtyPanels = true;
    if (kind !== "view") save();
  }
  var ed = createEditor({
    canvas: $("ed"),
    sheet: $("sheet"),
    S,
    hooks: {
      part,
      vol: () => vol,
      pushUndo,
      undo: undoFn,
      cancelStroke() {
        if (!undo.length) return;
        restore(undo.pop());
        changed("part");
      },
      changed: (k) => changed(k),
      selChanged: () => {
        syncSelBar();
        dirtyEd = true;
      },
      hover: (h) => {
        hoverInfo = h;
        status();
      },
      picked: () => {
        drawPal();
        $("insval").value = S.insVal;
        status();
      },
      prevData: () => {
        const f = S.proj.frames[S.fi - 1];
        return f ? f.data[S.pid] : null;
      }
    }
  });
  var hoverInfo = null;
  var IC = {
    pencil: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
    eraser: '<path d="M8 20h12"/><path d="M4 15l9-9 6 6-7 7H8z"/><path d="M9 10l6 6"/>',
    line: '<path d="M5 19L19 5"/>',
    rect: '<rect x="4.5" y="6.5" width="15" height="11"/>',
    rectf: '<rect x="4.5" y="6.5" width="15" height="11" fill="currentColor"/>',
    ell: '<ellipse cx="12" cy="12" rx="8" ry="6"/>',
    ellf: '<ellipse cx="12" cy="12" rx="8" ry="6" fill="currentColor"/>',
    fill: '<path d="M5 11l7-7 7 7-7 7z"/><path d="M19 15c1.5 2 1.5 3.5 0 4.5"/>',
    replace: '<circle cx="8" cy="8" r="4"/><circle cx="16" cy="16" r="4" fill="currentColor"/><path d="M14 5h4v4M10 19H6v-4"/>',
    picker: '<path d="M14 4l6 6-2 2-6-6z"/><path d="M13 9l-8 8v3h3l8-8"/>',
    move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
    select: '<rect x="4.5" y="4.5" width="15" height="15" stroke-dasharray="3 2.5"/>',
    lasso: '<path d="M7 17c-3-2-3-7 1-9s10-2 11 2-4 6-8 5" stroke-dasharray="3 2.5"/><path d="M7 17l-1 4"/>',
    wand: '<path d="M4 20L15 9"/><path d="M17 3v4M15 5h4M20 9v3M18.5 10.5h3"/>',
    hand: '<path d="M8 12V6a1.5 1.5 0 013 0v5M11 11V4.5a1.5 1.5 0 013 0V11M14 11V6a1.5 1.5 0 013 0v7c0 4-2.5 7-6 7s-5-2-7-5l-1.5-2.5a1.4 1.4 0 012.3-1.6L8 13"/>',
    mirror: '<path d="M12 3v18" stroke-dasharray="2 2"/><path d="M9 7L4 12l5 5zM15 7l5 5-5 5z"/>',
    undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a5 5 0 010 10h-3"/>',
    redo: '<path d="M15 7l5 5-5 5"/><path d="M20 12H10a5 5 0 000 10h3"/>'
  };
  var TOOLS = [["pencil", "Карандаш", "B"], ["eraser", "Ластик", "E"], ["line", "Линия, Shift — 0/45/90° и 2:1", "L"], ["rect", "Прямоугольник, Shift — квадрат, Alt — от центра", "U"], ["rectf", "Залитый прямоугольник", "Shift+U"], ["ell", "Эллипс", "O"], ["ellf", "Залитый эллипс", "Shift+O"], ["fill", "Заливка", "G"], ["replace", "Замена цвета во всех видах части", "R"], ["picker", "Пипетка (или Alt + щелчок)", "I"], ["select", "Выделение прямоугольником", "M"], ["lasso", "Лассо", "Q"], ["wand", "Волшебная палочка", "W"], ["move", "Сдвиг вида или выделенного", "V"], ["hand", "Рука", "H"]];
  var svg = (k) => '<svg viewBox="0 0 24 24">' + IC[k] + "</svg>";
  $("tools").innerHTML = TOOLS.map(([k, t, key]) => `<button class="tb" data-tool="${k}" title="${t} (${key})" aria-label="${t}">${svg(k)}</button>`).join("") + `<hr><button class="tb" id="bsz" title="Размер кисти ([ и ])">1</button><button class="tb" id="mir" title="Зеркало по X (симметрия)" aria-label="Зеркало">${svg("mirror")}</button><hr><button class="tb" id="und" title="Отменить (Ctrl+Z)" aria-label="Отменить">${svg("undo")}</button><button class="tb" id="red" title="Повторить (Ctrl+Y)" aria-label="Повторить">${svg("redo")}</button>`;
  function setTool(t) {
    if (S.float && t !== "move") ed.commitFloat();
    S.tool = t;
    document.querySelectorAll("[data-tool]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tool === t));
  }
  $("tools").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tool]");
    if (b) setTool(b.dataset.tool);
  });
  $("bsz").onclick = () => {
    S.brush = S.brush % 4 + 1;
    $("bsz").textContent = S.brush;
  };
  var setMirror = (v) => {
    S.mirror = v;
    S.proj.sym = v;
    $("mir").setAttribute("aria-pressed", v);
    $("sym").checked = v;
    dirtyPanels = true;
  };
  $("mir").onclick = () => {
    setMirror(!S.mirror);
    save();
  };
  $("und").onclick = undoFn;
  $("red").onclick = redoFn;
  function drawPal() {
    $("pal").innerHTML = S.proj.palette.map((c, i) => `<button class="sw" data-i="${i + 1}" style="background:${c}" aria-pressed="${i + 1 === S.color}" title="${i + 1}: ${c}">${i < 9 ? i + 1 : ""}</button>`).join("");
    $("palcol").value = S.proj.palette[S.color - 1] || "#000000";
  }
  $("pal").addEventListener("click", (e) => {
    const b = e.target.closest(".sw");
    if (!b) return;
    S.color = +b.dataset.i;
    drawPal();
  });
  $("palcol").addEventListener("input", (e) => {
    S.proj.palette[S.color - 1] = e.target.value;
    drawPal();
    changed("view");
    save();
  });
  $("paladd").onclick = () => {
    if (S.proj.palette.length >= 64) return toast("В палитре уже 64 цвета");
    pushUndo("proj");
    S.proj.palette.push(S.proj.palette[S.color - 1] || "#808080");
    S.color = S.proj.palette.length;
    drawPal();
    changed("proj");
  };
  function setLayer(v) {
    S.layer = v;
    $("layer").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === v));
    $("insbox").classList.toggle("hide", v !== "ins");
    dirtyEd = true;
  }
  $("layer").onclick = (e) => {
    const b = e.target.closest("button");
    if (b) setLayer(b.dataset.v);
  };
  $("insval").oninput = (e) => {
    S.insVal = Math.max(0, Math.min(S.proj.N - 1, +e.target.value | 0));
    dirtyEd = true;
  };
  document.querySelectorAll("[data-op]").forEach((b) => b.onclick = () => {
    const q = $("vsel").value, { d } = part(), n = S.proj.N;
    pushUndo("part");
    for (const L of [d.col[q], d.ins[q]]) {
      const B = L.slice();
      if (b.dataset.op === "clear") L.fill(0);
      else for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) L[y * n + x] = b.dataset.op === "fh" ? B[y * n + n - 1 - x] : B[(n - 1 - y) * n + x];
    }
    changed("part");
  });
  $("copyto").onchange = (e) => {
    const t = e.target.value;
    e.target.value = "";
    const s = $("vsel").value;
    if (!t || t === s) return;
    pushUndo("part");
    const { d } = part();
    d.col[t] = d.col[s].slice();
    d.ins[t] = d.ins[s].slice();
    changed("part");
  };
  $("gsize").onchange = (e) => {
    const n = +e.target.value;
    pushUndo("proj");
    resampleProject(S.proj, n);
    S.sel = S.float = null;
    S.sliceY = Math.min(S.sliceY, n - 1);
    ed.fit();
    changed("all");
  };
  $("fitbtn").onclick = () => ed.fit();
  document.querySelectorAll("[data-tr]").forEach((b) => b.onclick = () => {
    if (!ed.transform(b.dataset.tr)) toast("Сначала выделите фрагмент");
    syncSelBar();
  });
  $("floatto").onchange = (e) => {
    const q = e.target.value;
    e.target.value = "";
    if (!q) return;
    if (!S.float && !ed.transform("none")) return toast("Сначала выделите фрагмент");
    ed.moveFloatTo(q);
    syncSelBar();
  };
  $("commit").onclick = () => {
    ed.commitFloat();
    syncSelBar();
  };
  function syncSelBar() {
    const on = !!(S.sel || S.float);
    $("selbar").style.opacity = on ? 1 : 0.55;
    $("selinfo").textContent = S.float ? `плавает в виде «${NAMES[S.float.q]}», ${S.float.w}×${S.float.h} — тяните инструментом сдвига` : S.sel ? `выделено в виде «${NAMES[S.sel.q]}»` : "нет выделения: M, Q, W";
  }
  for (const [id, key] of [["ovdead", "dead"], ["ovproj", "proj"], ["ovguides", "guides"]]) $(id).onchange = (e) => {
    S.ov[key] = e.target.checked;
    dirtyEd = true;
  };
  $("onion").onchange = (e) => {
    S.onion = e.target.checked;
    dirtyEd = true;
  };
  function renderFrames() {
    $("finfo").textContent = `Кадр ${S.fi + 1} / ${S.proj.frames.length}`;
    $("fps").value = S.proj.fps;
    $("fplay").setAttribute("aria-pressed", S.playing);
    $("fplay").textContent = S.playing ? "Стоп" : "Играть";
  }
  var goFrame = (i) => {
    ed.commitFloat();
    S.sel = null;
    S.fi = (i + S.proj.frames.length) % S.proj.frames.length;
    changed("view");
    dirtyPanels = true;
  };
  $("fprev").onclick = () => goFrame(S.fi - 1);
  $("fnext").onclick = () => goFrame(S.fi + 1);
  $("fadd").onclick = () => {
    pushUndo("proj");
    S.proj.frames.splice(S.fi + 1, 0, cloneFrame(S.proj.frames[S.fi]));
    S.fi++;
    changed("all");
  };
  $("fdel").onclick = () => {
    if (S.proj.frames.length < 2) return toast("Это единственный кадр");
    pushUndo("proj");
    S.proj.frames.splice(S.fi, 1);
    S.fi = Math.min(S.fi, S.proj.frames.length - 1);
    changed("all");
  };
  $("fplay").onclick = () => {
    S.playing = !S.playing;
    S.pf = S.fi;
    renderFrames();
    dirtyPv = true;
  };
  $("fps").oninput = (e) => {
    S.proj.fps = Math.max(1, Math.min(30, +e.target.value | 0));
    save();
  };
  function renderParts() {
    const f = S.proj.frames[S.fi];
    $("parts").innerHTML = S.proj.parts.map((m, i) => {
      const d = f.data[m.id];
      return `<div class="part${m.id === S.pid ? " cur" : ""}" data-id="${esc(m.id)}">
      <div class="top"><input type="radio" name="pcur" aria-label="Редактировать" ${m.id === S.pid ? "checked" : ""}><input type="checkbox" data-k="visible" title="Показывать" ${m.visible ? "checked" : ""}>
      <input type="text" data-k="name" value="${esc(m.name)}" aria-label="Название части">
      <button class="mini" data-a="up" title="Выше" ${i ? "" : "disabled"}>↑</button><button class="mini" data-a="down" title="Ниже" ${i < S.proj.parts.length - 1 ? "" : "disabled"}>↓</button><button class="mini" data-a="del" title="Удалить">✕</button></div>
      <div class="mid"><select data-k="mode"><option value="add" ${m.mode === "add" ? "selected" : ""}>Добавить</option><option value="sub" ${m.mode === "sub" ? "selected" : ""}>Вычесть</option></select>
      <select data-k="kind"><option value="views" ${m.kind === "views" ? "selected" : ""}>Три вида</option><option value="lathe" ${m.kind === "lathe" ? "selected" : ""}>Тело вращения</option></select></div>
      <div class="off">Смещение X<input type="number" data-o="0" value="${d.off[0]}" aria-label="Смещение по X">Y<input type="number" data-o="1" value="${d.off[1]}" aria-label="Смещение по Y">Z<input type="number" data-o="2" value="${d.off[2]}" aria-label="Смещение по Z"></div></div>`;
    }).join("");
  }
  $("parts").addEventListener("click", (e) => {
    const row = e.target.closest(".part");
    if (!row) return;
    const id = row.dataset.id, a = e.target.dataset.a;
    if (a) {
      pushUndo("proj");
      const i = S.proj.parts.findIndex((p) => p.id === id);
      if (a === "del") {
        if (!removePart(S.proj, id)) {
          undo.pop();
          return toast("Последнюю часть удалить нельзя");
        }
        if (S.pid === id) S.pid = S.proj.parts[0].id;
      }
      if (a === "up" && i > 0) [S.proj.parts[i - 1], S.proj.parts[i]] = [S.proj.parts[i], S.proj.parts[i - 1]];
      if (a === "down" && i < S.proj.parts.length - 1) [S.proj.parts[i + 1], S.proj.parts[i]] = [S.proj.parts[i], S.proj.parts[i + 1]];
      changed("all");
      return;
    }
    if (e.target.type === "radio" || (e.target === row || e.target.classList.contains("mid") || e.target.classList.contains("top"))) {
      if (S.pid !== id) {
        ed.commitFloat();
        S.sel = null;
        S.pid = id;
        dirtyPanels = true;
        dirtyEd = true;
      }
    }
  });
  $("parts").addEventListener("change", (e) => {
    const row = e.target.closest(".part");
    if (!row) return;
    const m = S.proj.parts.find((p) => p.id === row.dataset.id);
    if (!m) return;
    const k = e.target.dataset.k, o = e.target.dataset.o;
    if (o !== void 0) {
      const prev = S.pid;
      S.pid = m.id;
      pushUndo("part");
      S.pid = prev;
      S.proj.frames[S.fi].data[m.id].off[+o] = Math.max(-S.proj.N, Math.min(S.proj.N, +e.target.value | 0));
      changed("part");
      return;
    }
    pushUndo("proj");
    if (k === "visible") m.visible = e.target.checked;
    else if (k === "name") m.name = e.target.value.slice(0, 60) || "Часть";
    else if (k) m[k] = e.target.value;
    changed("all");
  });
  $("padd").onclick = () => {
    pushUndo("proj");
    const m = addPart(S.proj);
    S.pid = m.id;
    changed("all");
  };
  $("pdup").onclick = () => {
    pushUndo("proj");
    const cur = part().meta, m = addPart(S.proj, { from: cur.id, name: cur.name + " — копия", kind: cur.kind, mode: cur.mode });
    S.pid = m.id;
    changed("all");
  };
  $("sym").onchange = (e) => {
    setMirror(e.target.checked);
    save();
  };
  var sl = $("slice");
  var slx = sl.getContext("2d");
  function drawSlice() {
    const n = S.proj.N, c = 8;
    if (sl.width !== n * c) {
      sl.width = sl.height = n * c;
    }
    const v = vol;
    if (!v) return;
    const pal = S.proj.palette, y = S.sliceY, ed2 = S.proj.frames[S.fi].edits;
    slx.fillStyle = "#9a9a9a";
    slx.fillRect(0, 0, n * c, n * c);
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
      if ((x >> 2) + (z >> 2) & 1) {
        slx.fillStyle = "#a9a9a9";
        slx.fillRect(x * c, z * c, c, c);
      }
      const below = y > 0 ? v.occ[x + n * (y - 1 + n * z)] : 0, here = v.occ[x + n * (y + n * z)];
      if (below && !here) {
        slx.fillStyle = "rgba(40,40,60,.22)";
        slx.fillRect(x * c, z * c, c, c);
      }
      if (here) {
        slx.fillStyle = pal[here - 1] || "#f0f";
        slx.fillRect(x * c, z * c, c, c);
      }
    }
    slx.fillStyle = "#ef6a4c";
    let cnt = 0;
    for (const [i, val] of ed2) {
      cnt++;
      const x = i % n, yy = (i / n | 0) % n, z = i / (n * n) | 0;
      if (yy !== y) continue;
      slx.beginPath();
      slx.arc(x * c + c / 2, z * c + c / 2, val ? 1.6 : 2.4, 0, 7);
      slx.fill();
    }
    slx.strokeStyle = "rgba(0,0,0,.15)";
    slx.beginPath();
    for (let i = 1; i < n; i++) {
      slx.moveTo(i * c + 0.5, 0);
      slx.lineTo(i * c + 0.5, n * c);
      slx.moveTo(0, i * c + 0.5);
      slx.lineTo(n * c, i * c + 0.5);
    }
    slx.stroke();
    slx.fillStyle = "rgba(0,0,0,.55)";
    slx.font = "600 12px system-ui";
    slx.fillText("перед ↓", 4, n * c - 5);
    $("editinfo").textContent = "Правок в кадре: " + cnt;
  }
  var slDrag = null;
  var slCell = (e) => {
    const r = sl.getBoundingClientRect(), n = S.proj.N;
    return [Math.floor((e.clientX - r.left) / r.width * n), Math.floor((e.clientY - r.top) / r.height * n)];
  };
  function slApply(e) {
    const [x, z] = slCell(e), n = S.proj.N;
    if (x < 0 || z < 0 || x >= n || z >= n) return;
    const i = x + n * (S.sliceY + n * z);
    if (slDrag.done.has(i)) return;
    slDrag.done.add(i);
    S.proj.frames[S.fi].edits.set(i, slDrag.val);
    changed("edits");
  }
  sl.addEventListener("contextmenu", (e) => e.preventDefault());
  sl.addEventListener("pointerdown", (e) => {
    sl.setPointerCapture(e.pointerId);
    pushUndo("edits");
    slDrag = { val: e.button === 2 ? 0 : S.color, done: /* @__PURE__ */ new Set() };
    slApply(e);
  });
  sl.addEventListener("pointermove", (e) => {
    if (slDrag) slApply(e);
  });
  sl.addEventListener("pointerup", () => {
    slDrag = null;
  });
  $("sy").oninput = (e) => {
    S.sliceY = +e.target.value;
    $("syv").textContent = S.sliceY;
    drawSlice();
  };
  $("clearedits").onclick = () => {
    pushUndo("edits");
    S.proj.frames[S.fi].edits = /* @__PURE__ */ new Map();
    changed("edits");
  };
  var pv = $("pv");
  var pctx = pv.getContext("2d");
  var pvbg = $("pvbg");
  var pvov = $("pvov");
  var octx = pvov.getContext("2d");
  var worker = null;
  var inflight = false;
  var reqId = 0;
  var lastRes = null;
  var lowres = false;
  var inflightAt = 0;
  var sent = /* @__PURE__ */ new Set();
  try {
    const src = window.TRIVID_WORKER;
    if (window.TRIVID_WORKER_URL) worker = new Worker(window.TRIVID_WORKER_URL);
    else if (src) worker = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
    if (worker) {
      worker.onmessage = (e) => {
        const m = e.data;
        inflight = false;
        if (m.type === "done" && m.req === reqId) {
          lastRes = { ...m, s: pendingS };
          drawPreviewImage();
        } else if (m.type === "miss") {
          sent.clear();
          dirtyPv = true;
        }
      };
      worker.onerror = () => {
        worker = null;
        inflight = false;
        dirtyPv = true;
      };
    }
  } catch (e) {
    worker = null;
  }
  var pendingS = null;
  function previewSettings() {
    const s = { ...S.R, h: S.R.k * S.R.hm };
    if (lowres) {
      if (s.cam === "free") s.ppu = 1;
      s.cleanup = false;
      s.nmode = "face";
      s.shadow = false;
    }
    return s;
  }
  function requestPreview() {
    const fi = S.playing ? S.pf : S.fi, v = volFor(fi), key = fi + ":" + ver;
    const s = previewSettings(), angle = S.R.cam === "pixel" ? Math.round(S.R.rot / 45) * 45 : S.R.rot;
    pendingS = { ...s, angle, fi };
    if (worker) {
      if (!sent.has(key)) {
        worker.postMessage({ type: "vol", key, vol: { N: v.N, occ: v.occ, cx: v.cx, cy: v.cy, cz: v.cz, pid: v.pid, count: v.count, minY: v.minY } });
        sent.add(key);
        if (sent.size > 60) sent.delete(sent.values().next().value);
      }
      inflight = true;
      inflightAt = performance.now();
      reqId++;
      worker.postMessage({ type: "render", req: reqId, key, s, angle, palette: S.proj.palette });
    } else {
      const cam = makeCamera(v.N, s, angle), out = render(v, cam, s, S.proj.palette);
      lastRes = { W: out.W, H: out.H, rgba: out.rgba, hitI: out.hitI, face: out.face, s: pendingS };
      drawPreviewImage();
    }
  }
  var off = document.createElement("canvas");
  var pvGeo = { k: 1, ox: 0, oy: 0 };
  function drawPreviewImage() {
    const r = lastRes;
    if (!r) return;
    off.width = r.W;
    off.height = r.H;
    off.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(r.rgba), r.W, r.H), 0, 0);
    const box = $("pvwrap").getBoundingClientRect(), dpr = window.devicePixelRatio || 1, px = Math.max(10, Math.floor(box.width * dpr));
    if (pv.width !== px) {
      pv.width = pv.height = pvov.width = pvov.height = px;
    }
    const kf = Math.max(1, Math.floor(px / Math.max(r.W, r.H))) * S.pvZoom * (r.s.cam === "free" && lowres ? S.R.ppu || 1 : 1);
    const ox = Math.floor((px - r.W * kf) / 2), oy = Math.floor((px - r.H * kf) / 2);
    pvGeo = { k: kf, ox, oy, W: r.W, H: r.H };
    pctx.imageSmoothingEnabled = false;
    pctx.clearRect(0, 0, px, px);
    pctx.drawImage(off, ox, oy, r.W * kf, r.H * kf);
    if (pvbg.width !== px) {
      pvbg.width = pvbg.height = px;
      const b = pvbg.getContext("2d"), c = Math.max(8, px / 12 | 0);
      for (let y = 0; y < px; y += c) for (let x = 0; x < px; x += c) {
        b.fillStyle = x / c + y / c & 1 ? "#8c8c8c" : "#a8a8a8";
        b.fillRect(x, y, c, c);
      }
    }
    drawPvOverlay();
  }
  function drawPvOverlay() {
    octx.clearRect(0, 0, pvov.width, pvov.height);
    const r = lastRes;
    if (!r || !S.floor) return;
    const v = volFor(r.s.fi ?? S.fi), n = v.N, cam = makeCamera(n, r.s, r.s.angle), { k, ox, oy } = pvGeo;
    const P = (p) => {
      const q = cam.project(p);
      return [ox + q[0] * k, oy + q[1] * k];
    };
    const y0 = v.count ? v.minY : 0, dpr = window.devicePixelRatio || 1;
    octx.lineWidth = dpr;
    octx.strokeStyle = "rgba(30,30,40,.55)";
    octx.setLineDash([4 * dpr, 4 * dpr]);
    octx.beginPath();
    [[0, y0, 0], [n, y0, 0], [n, y0, n], [0, y0, n]].map(P).forEach(([x, y], i) => i ? octx.lineTo(x, y) : octx.moveTo(x, y));
    octx.closePath();
    octx.stroke();
    octx.setLineDash([]);
    const a = P([n / 2, y0, n]), b = P([n / 2, y0, n * 1.3]);
    octx.strokeStyle = "#c8432b";
    octx.fillStyle = "#c8432b";
    octx.lineWidth = 2 * dpr;
    octx.beginPath();
    octx.moveTo(...a);
    octx.lineTo(...b);
    octx.stroke();
    octx.beginPath();
    octx.arc(b[0], b[1], 3 * dpr, 0, 7);
    octx.fill();
    octx.font = `600 ${12 * dpr}px "Golos Text",sans-serif`;
    octx.fillText("перед", b[0] + 6 * dpr, b[1] + 4 * dpr);
    const xa = P([n * 1.15, y0, 0]);
    octx.fillStyle = "rgba(30,30,40,.7)";
    octx.fillText("X", xa[0], xa[1]);
  }
  var pd = null;
  var pvPick = (e) => {
    const r = lastRes;
    if (!r) return null;
    const b = pvov.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const x = Math.floor(((e.clientX - b.left) * dpr - pvGeo.ox) / pvGeo.k), y = Math.floor(((e.clientY - b.top) * dpr - pvGeo.oy) / pvGeo.k);
    if (x < 0 || y < 0 || x >= r.W || y >= r.H) return null;
    const i = y * r.W + x;
    return r.hitI[i] >= 0 ? { idx: r.hitI[i], face: r.face[i] } : null;
  };
  function voxApply(e) {
    const h = pvPick(e);
    if (!h) return;
    const n = S.proj.N, ed2 = S.proj.frames[S.fi].edits;
    let idx = h.idx;
    if (S.voxTool === "add") {
      const ax = h.face >> 1, sg = h.face & 1 ? 1 : -1;
      const c = [idx % n, (idx / n | 0) % n, idx / (n * n) | 0];
      c[ax] -= sg;
      if (c.some((v) => v < 0 || v >= n)) return;
      idx = c[0] + n * (c[1] + n * c[2]);
    }
    const key = idx + ":" + S.voxTool;
    if (pd.done.has(key)) return;
    pd.done.add(key);
    ed2.set(idx, S.voxTool === "del" ? 0 : S.color);
    changed("edits");
  }
  $("pvwrap").addEventListener("contextmenu", (e) => e.preventDefault());
  $("pvwrap").addEventListener("pointerdown", (e) => {
    $("pvwrap").setPointerCapture(e.pointerId);
    if (S.voxTool !== "off") {
      pushUndo("edits");
      pd = { vox: true, done: /* @__PURE__ */ new Set() };
      voxApply(e);
      return;
    }
    pd = { x: e.clientX, y: e.clientY, r: S.R.rot, p: S.R.pitch };
    lowres = true;
  });
  $("pvwrap").addEventListener("pointermove", (e) => {
    if (!pd) return;
    if (pd.vox) {
      voxApply(e);
      return;
    }
    const dx = e.clientX - pd.x;
    if (S.R.cam === "pixel") S.R.rot = (Math.round((pd.r + dx * 0.8) / 45) * 45 % 360 + 360) % 360;
    else {
      S.R.rot = ((pd.r + dx * 0.8) % 360 + 360) % 360;
      S.R.pitch = Math.max(0, Math.min(90, pd.p + (e.clientY - pd.y) * 0.4));
    }
    syncShow();
    dirtyPv = true;
  });
  var pvUp = () => {
    if (pd && !pd.vox) {
      lowres = false;
      dirtyPv = true;
      save();
    }
    pd = null;
  };
  $("pvwrap").addEventListener("pointerup", pvUp);
  $("pvwrap").addEventListener("pointercancel", pvUp);
  $("voxtool").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    S.voxTool = b.dataset.v;
    $("voxtool").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x.dataset.v === S.voxTool));
    $("pvwrap").classList.toggle("vox", S.voxTool !== "off");
  };
  $("zin").onclick = () => {
    S.pvZoom = Math.min(6, S.pvZoom + 1);
    $("zoomv").textContent = S.pvZoom;
    drawPreviewImage();
    save();
  };
  $("zout").onclick = () => {
    S.pvZoom = Math.max(1, S.pvZoom - 1);
    $("zoomv").textContent = S.pvZoom;
    drawPreviewImage();
    save();
  };
  $("pvwrap").addEventListener("wheel", (e) => {
    e.preventDefault();
    S.pvZoom = Math.max(1, Math.min(6, S.pvZoom + (e.deltaY < 0 ? 1 : -1)));
    $("zoomv").textContent = S.pvZoom;
    drawPreviewImage();
  }, { passive: false });
  $("floor").onchange = (e) => {
    S.floor = e.target.checked;
    drawPvOverlay();
  };
  var fmt = { rot: (v) => v + "°", pitch: (v) => v + "°", laz: (v) => (v < 0 ? "−" + -v : v) + "°", lel: (v) => v + "°", amb: (v) => v + "%", ao: (v) => v + "%", steps: (v) => v == 0 ? "нет" : v, srad: (v) => v, ppu: (v) => v, k: (v) => v, hm: (v) => v + "k", xs: (v) => "×" + v, dirsN: (v) => v, dir0: (v) => v + "°", refop: (v) => v + "%" };
  S.R.hm = 2;
  for (const k of ["rot", "pitch", "laz", "lel", "amb", "ao", "steps", "srad", "ppu", "k", "hm"]) {
    $(k).addEventListener("input", (e) => {
      S.R[k] = +e.target.value;
      $(k + "v").textContent = fmt[k](S.R[k]);
      lowres = true;
      dirtyPv = true;
    });
    $(k).addEventListener("change", () => {
      lowres = false;
      dirtyPv = true;
      save();
    });
  }
  for (const k of ["xs", "dirsN", "dir0"]) $(k).addEventListener("input", (e) => {
    $(k + "v").textContent = fmt[k](+e.target.value);
  });
  for (const k of ["mat", "outc"]) $(k).addEventListener("input", (e) => {
    S.R[k] = e.target.value;
    dirtyPv = true;
    save();
  });
  for (const k of ["dither", "snapPal", "shadow", "floorShadow", "inner", "cleanup", "flipg"]) $(k).addEventListener("change", (e) => {
    S.R[k] = e.target.checked;
    dirtyPv = true;
    save();
  });
  for (const [id, key] of [["cam", "cam"], ["mode", "mode"], ["nmode", "nmode"], ["outline", "outline"]]) $(id).addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    S.R[key] = b.dataset.v;
    syncShow();
    dirtyPv = true;
    save();
  });
  var DIRS = [["↖", 135], ["↑", 180], ["↗", 225], ["←", 90], ["·", -1], ["→", 270], ["↙", 45], ["↓", 0], ["↘", 315]];
  $("dirs").innerHTML = DIRS.map(([t, a]) => a < 0 ? "<span></span>" : `<button class="b" data-a="${a}" title="${a}°">${t}</button>`).join("");
  $("dirs").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    S.R.rot = +b.dataset.a;
    syncShow();
    dirtyPv = true;
    save();
  };
  function syncShow() {
    for (const [id, key] of [["cam", "cam"], ["mode", "mode"], ["nmode", "nmode"], ["outline", "outline"]]) $(id).querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === S.R[key]));
    $("freebox").classList.toggle("hide", S.R.cam !== "free");
    $("pixbox").classList.toggle("hide", S.R.cam !== "pixel");
    $("litbox").classList.toggle("hide", !["lit", "flat", "shadow"].includes(S.R.mode));
    $("flipbox").classList.toggle("hide", S.R.mode !== "normal");
    $("srow").classList.toggle("hide", S.R.nmode !== "slope");
    for (const k of ["rot", "pitch", "laz", "lel", "amb", "ao", "steps", "srad", "ppu", "k", "hm"]) {
      const v = Math.round(S.R[k]);
      $(k).value = v;
      $(k + "v").textContent = fmt[k](v);
    }
    for (const k of ["mat", "outc"]) $(k).value = S.R[k];
    for (const k of ["dither", "snapPal", "shadow", "floorShadow", "inner", "cleanup", "flipg"]) $(k).checked = !!S.R[k];
    const ang = Math.round(S.R.rot / 45) * 45 % 360;
    $("dirs").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", S.R.cam === "pixel" && +b.dataset.a === ang));
  }
  document.querySelector(".tabs").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    document.querySelectorAll(".tabs button").forEach((x) => x.setAttribute("aria-selected", x === b));
    document.querySelectorAll("[data-pane]").forEach((p) => p.classList.toggle("hide", p.dataset.pane !== b.dataset.tab));
    if (b.dataset.tab === "vox") drawSlice();
    if (b.dataset.tab === "files") renderProjects();
  };
  function status() {
    const v = vol;
    let s = v ? "Вокселей: " + v.count + " · " + S.proj.N + "³" : "";
    if (S.mirror && v) {
      const a = asymmetry(v);
      s += a ? ` · асимметрия: ${a}` : " · симметрично";
      $("symnote").textContent = a ? `Объём несимметричен по X в ${a} вокселях.` : "Объём симметричен по X.";
    } else $("symnote").textContent = "";
    const { meta } = part();
    s = meta.name + " · " + s;
    if (hoverInfo) {
      s = NAMES[hoverInfo.q] + " " + hoverInfo.lx + ", " + hoverInfo.ly + " · " + s;
      const { d } = part(), i = hoverInfo.ly * S.proj.N + hoverInfo.lx;
      if (d.ins[hoverInfo.q][i]) s += " · глубина " + d.ins[hoverInfo.q][i];
    }
    $("status").textContent = s;
  }
  var saveT = 0;
  var dbOK = true;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(saveNow, 700);
  }
  async function saveNow() {
    const data = serialize(S.proj, { view: { ...S.R, pvZoom: S.pvZoom } });
    let thumb = "";
    try {
      const v = volFor(S.fi), s = { ...S.R, h: S.R.k * S.R.hm, cam: "free", ppu: 1, rot: 45, pitch: 30, mode: S.R.mode === "normal" ? "normal" : "lit", shadow: false, floorShadow: false };
      const o = render(v, makeCamera(v.N, s, 45), s, S.proj.palette);
      thumb = canvasFromRGBA(o.W, o.H, o.rgba).toDataURL();
    } catch (e) {
    }
    const refs = {};
    for (const q in S.refs) if (S.refs[q]) refs[q] = { url: S.refs[q].url, opacity: S.refs[q].opacity };
    if (!S.projectId) S.projectId = newId();
    const ok = dbOK && await idb.put({ id: S.projectId, name: S.name, updated: Date.now(), thumb, data, refs });
    if (!ok) {
      dbOK = false;
      ls.set("trivid-v2", JSON.stringify(data));
    }
    ls.set("trivid-last", S.projectId);
    if (document.querySelector("[data-pane=files]:not(.hide)")) renderProjects();
  }
  async function renderProjects() {
    $("pname").value = S.name;
    const list = await idb.list();
    if (!list) {
      $("projs").innerHTML = '<p class="note">Хранилище браузера недоступно: работа сохраняется только в этой вкладке.</p>';
      return;
    }
    $("projs").innerHTML = list.map((p) => `<button class="proj${p.id === S.projectId ? " cur" : ""}" data-id="${esc(p.id)}">${p.thumb ? `<img alt="" src="${esc(p.thumb)}">` : '<img alt="">'}<span>${esc(p.name)}</span></button>`).join("") || '<p class="note">Пока нет сохранённых проектов.</p>';
  }
  async function openRecord(rec) {
    try {
      const { project, view } = parseProject(rec.data);
      loadProject(project, view, rec.name, rec.id);
      S.refs = {};
      for (const q in rec.refs || {}) {
        const r = rec.refs[q];
        if (!r || !r.url) continue;
        const img = new Image();
        img.onload = async () => {
          S.refs[q] = { bitmap: await createImageBitmap(img), url: r.url, opacity: r.opacity ?? 0.45 };
          dirtyEd = true;
        };
        img.src = r.url;
      }
    } catch (e) {
      toast("Не удалось открыть проект: " + e.message);
    }
  }
  function loadProject(project, view, name, id) {
    S.proj = project;
    S.fi = 0;
    S.pid = project.parts[0].id;
    S.sel = S.float = null;
    S.name = name || "Без названия";
    S.projectId = id || null;
    if (view) {
      for (const k in DEFAULTS) if (k in view && typeof view[k] === typeof DEFAULTS[k]) S.R[k] = view[k];
    }
    if (view && typeof view.hm === "number") S.R.hm = view.hm;
    if (view && view.pvZoom >= 1 && view.pvZoom <= 6) {
      S.pvZoom = view.pvZoom | 0;
      $("zoomv").textContent = S.pvZoom;
    }
    S.mirror = !!project.sym;
    $("mir").setAttribute("aria-pressed", S.mirror);
    $("sym").checked = S.mirror;
    $("gsize").value = project.N;
    if (![...$("gsize").options].some((o) => +o.value === project.N)) {
      const o = document.createElement("option");
      o.textContent = project.N;
      $("gsize").appendChild(o);
      $("gsize").value = project.N;
    }
    $("sy").max = project.N - 1;
    S.sliceY = Math.min(S.sliceY, project.N - 1);
    S.color = Math.min(S.color, project.palette.length);
    undo = [];
    redo = [];
    drawPal();
    syncShow();
    ed.fit();
    changed("all");
  }
  $("projs").onclick = async (e) => {
    const b = e.target.closest(".proj");
    if (!b || b.dataset.id === S.projectId) return;
    await saveNow();
    const rec = await idb.get(b.dataset.id);
    if (rec) {
      await openRecord(rec);
      ls.set("trivid-last", rec.id);
      renderProjects();
    }
  };
  $("pname").onchange = (e) => {
    S.name = e.target.value.slice(0, 80) || "Без названия";
    saveNow();
  };
  $("pnew").onclick = async () => {
    await saveNow();
    loadProject(newProject(32), null, "Новый проект", null);
    await saveNow();
    renderProjects();
  };
  $("pcopy").onclick = async () => {
    await saveNow();
    S.projectId = null;
    S.name += " — копия";
    await saveNow();
    renderProjects();
  };
  $("pdel").onclick = async () => {
    const id = S.projectId;
    await idb.del(id);
    const list = await idb.list();
    if (list && list.length) {
      const rec = await idb.get(list[0].id);
      await openRecord(rec);
    } else {
      loadProject(example("chair"), null, "Стул", null);
      await saveNow();
    }
    toast("Проект удалён");
    renderProjects();
  };
  $("ex").onchange = async (e) => {
    const v = e.target.value;
    e.target.value = "";
    if (!v) return;
    await saveNow();
    const names = { chair: "Стул", rotunda: "Ротонда", man: "Человечек" };
    const p = example(v);
    loadProject(p, v === "rotunda" ? { mode: "lit", ao: 50 } : null, names[v], null);
    await saveNow();
    renderProjects();
  };
  var sheetAngles = () => {
    const D = +$("dirsN").value, a0 = +$("dir0").value, out = [];
    for (let i = 0; i < D; i++) {
      let a = (a0 + i * 360 / D) % 360;
      if (S.R.cam === "pixel") a = Math.round(a / 45) * 45 % 360;
      out.push(a);
    }
    return out;
  };
  var exportS = (over) => ({ ...S.R, h: S.R.k * S.R.hm, flipg: $("preset").value === "dx", ...over });
  function renderAt(fi, angle, over) {
    const v = volFor(fi), s = exportS(over), cam = makeCamera(v.N, s, angle);
    return { out: render(v, cam, s, S.proj.palette), cam, v };
  }
  var base = () => (S.name || "trivid").replace(/[^\p{L}\p{N}_-]+/gu, "_").slice(0, 40) || "trivid";
  $("xframe").onclick = async () => {
    const { out } = renderAt(S.fi, S.R.rot);
    saveFile(`${base()}_${S.R.mode}_${Math.round(S.R.rot)}.png`, new Blob([await pngBytes(canvasFromRGBA(out.W, out.H, out.rgba, +$("xs").value))]));
  };
  $("xsheet").onclick = async () => {
    const angles = sheetAngles(), F = S.proj.frames.length, sc = +$("xs").value, modes = S.R.mode === "normal" ? ["normal"] : [S.R.mode, "normal"];
    const files = [];
    let w = 0, h = 0, piv = [0, 0];
    for (const m of modes) {
      const cells = [];
      for (let d = 0; d < angles.length; d++) for (let f = 0; f < F; f++) {
        const r = renderAt(f, angles[d], { mode: m });
        cells.push({ d, f, o: r.out });
        w = r.out.W;
        h = r.out.H;
        if (!d && !f) piv = r.cam.project([r.v.N / 2, r.v.minY, r.v.N / 2]).map(Math.round);
      }
      const c = document.createElement("canvas");
      c.width = w * F * sc;
      c.height = h * angles.length * sc;
      const x = c.getContext("2d");
      x.imageSmoothingEnabled = false;
      for (const { d, f, o } of cells) x.drawImage(canvasFromRGBA(o.W, o.H, o.rgba), f * w * sc, d * h * sc, w * sc, h * sc);
      files.push({ name: m === "normal" && modes.length > 1 ? "sheet_normal.png" : "sheet.png", data: await pngBytes(c) });
    }
    files.push({ name: "sheet.json", data: sheetJSON({ image: "sheet.png", w: w * sc, h: h * sc, dirs: angles.length, frames: F, fps: S.proj.fps, pivot: [piv[0] * sc, piv[1] * sc], angles }) });
    saveFile(`${base()}_sheet.zip`, new Blob([zip(files)]));
  };
  $("xmaps").onclick = async () => {
    const files = [], sc = +$("xs").value;
    let info = {};
    for (const m of ["lit", "flat", "normal", "depth", "ao", "mask", "shadow"]) {
      const { out, cam, v } = renderAt(S.fi, S.R.rot, { mode: m, ...m === "shadow" ? { shadow: true, floorShadow: true } : {} });
      files.push({ name: `${m}.png`, data: await pngBytes(canvasFromRGBA(out.W, out.H, out.rgba, sc)) });
      info = { w: out.W * sc, h: out.H * sc, angle: Math.round(S.R.rot), pivot: cam.project([v.N / 2, v.minY, v.N / 2]).map((c) => Math.round(c * sc)), normals: $("preset").value === "dx" ? "DirectX Y-" : "OpenGL Y+" };
    }
    files.push({ name: "maps.json", data: JSON.stringify(info, null, 1) });
    saveFile(`${base()}_maps.zip`, new Blob([zip(files)]));
  };
  $("xgif").onclick = () => {
    const angles = S.R.cam === "pixel" ? [0, 45, 90, 135, 180, 225, 270, 315] : Array.from({ length: 36 }, (_, i) => i * 10);
    const frames = angles.map((a) => renderAt(S.fi, a).out), w = frames[0].W, h = frames[0].H;
    saveFile(`${base()}_turn.gif`, new Blob([gifEncode(w, h, frames.map((o) => ({ data: o.rgba })), S.R.cam === "pixel" ? 25 : 8)]));
  };
  $("xanim").onclick = () => {
    const frames = S.proj.frames.map((_, f) => renderAt(f, S.R.rot).out), w = frames[0].W, h = frames[0].H;
    saveFile(`${base()}_anim.gif`, new Blob([gifEncode(w, h, frames.map((o) => ({ data: o.rgba })), Math.max(2, Math.round(100 / S.proj.fps)))]));
  };
  $("xmodel").onclick = () => {
    const v = volFor(S.fi), b = base();
    saveFile(`${b}_model.zip`, new Blob([zip([{ name: b + ".vox", data: voxWrite(v, S.proj.palette) }, { name: b + ".obj", data: objWrite(v, S.proj.palette) }, { name: b + ".gltf", data: gltfWrite(v, S.proj.palette) }])]));
  };
  $("xlay").onclick = async () => {
    const { meta, d } = part(), img = layoutRGBA(S.proj.N, d, S.proj.palette);
    saveFile(`${base()}_${meta.name.replace(/[^\p{L}\p{N}_-]+/gu, "_")}_layout.png`, new Blob([await pngBytes(canvasFromRGBA(img.w, img.h, img.data, +$("xs").value))]));
  };
  $("xjson").onclick = () => saveFile(`${base()}.json`, new Blob([JSON.stringify(serialize(S.proj, { view: S.R }))], { type: "application/json" }));
  $("xpal").onclick = () => saveFile(`${base()}_palette.zip`, new Blob([zip([{ name: base() + ".gpl", data: gplWrite(S.proj.palette, S.name) }])]));
  $("xase").onclick = () => saveFile("trivid.aseprite-extension.zip", new Blob([zip([{ name: "package.json", data: package_json_default }, { name: "trivid.lua", data: trivid_default }])]));
  var importKind = "";
  var pick = (kind, accept) => {
    importKind = kind;
    $("file").accept = accept;
    $("file").click();
  };
  $("iopen").onclick = () => pick("open", ".json,.png,application/json,image/png");
  $("ivox").onclick = () => pick("vox", ".vox");
  $("ipal").onclick = () => pick("pal", ".gpl,.txt,.png,image/png");
  $("iref").onclick = () => pick("ref", "image/*");
  function placeViews(col, n) {
    const P = S.proj.N;
    if (n === P) return col;
    if (n > P) throw new Error(`Модель ${n}³ больше сетки ${P}³ — увеличьте сетку`);
    const o = P - n >> 1, out = emptyViews(P);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      out.front[(y + P - n) * P + x + o] = col.front[y * n + x];
      out.side[(y + P - n) * P + x + o] = col.side[y * n + x];
      out.top[(y + o) * P + x + o] = col.top[y * n + x];
    }
    return out;
  }
  $("file").onchange = async (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      if (importKind === "open") {
        if (/\.json$/i.test(f.name) || f.type === "application/json") {
          const { project, view } = parseProject(JSON.parse(await f.text()));
          await saveNow();
          loadProject(project, view, f.name.replace(/\.json$/i, ""), null);
          await saveNow();
          toast("Проект открыт");
        } else {
          const img = await imageRGBA(f), r = layoutFromRGBA(img, S.proj.palette);
          pushUndo("part");
          const { d } = part();
          const col = placeViews(r.col, r.N);
          for (const q of VIEWS) {
            d.col[q] = col[q];
            d.ins[q] = new Uint8Array(S.proj.N * S.proj.N);
          }
          changed("part");
          toast(`Чертёж ${r.N}×${r.N} — в часть «${part().meta.name}»`);
        }
      } else if (importKind === "vox") {
        const r = voxRead(new Uint8Array(await f.arrayBuffer()), S.proj.palette), col = placeViews(r.col, r.N);
        pushUndo("proj");
        const m = addPart(S.proj, { name: f.name.replace(/\.vox$/i, "") });
        for (const fr of S.proj.frames) fr.data[m.id].col = mapViews(col, (a) => a.slice());
        S.pid = m.id;
        changed("all");
        toast(`Импортировано ${r.count} вокселей как три силуэта`);
      } else if (importKind === "pal") {
        let cols = /\.png$/i.test(f.name) ? paletteFromRGBA(await imageRGBA(f)) : gplParse(await f.text());
        if (!cols.length) throw new Error("В файле нет цветов");
        let used = 0;
        for (const fr of S.proj.frames) for (const id in fr.data) for (const q of VIEWS) for (const v of fr.data[id].col[q]) used = Math.max(used, v);
        while (cols.length < used) cols.push(S.proj.palette[cols.length] || "#808080");
        pushUndo("proj");
        S.proj.palette = cols.slice(0, 64);
        S.color = Math.min(S.color, S.proj.palette.length);
        drawPal();
        changed("proj");
        toast("Палитра: " + S.proj.palette.length + " цветов");
      } else if (importKind === "ref") {
        const q = $("refview").value, url = await new Promise((res) => {
          const r = new FileReader();
          r.onload = () => res(r.result);
          r.readAsDataURL(f);
        });
        S.refs[q] = { bitmap: await createImageBitmap(f), url, opacity: +$("refop").value / 100 };
        dirtyEd = true;
        save();
        toast("Подложка для вида «" + NAMES[q] + "»");
      }
    } catch (err) {
      toast(err.message || "Не удалось прочитать файл");
    }
  };
  $("refop").oninput = (e) => {
    const v = +e.target.value / 100;
    $("refopv").textContent = fmt.refop(e.target.value);
    const r = S.refs[$("refview").value];
    if (r) {
      r.opacity = v;
      dirtyEd = true;
      save();
    }
  };
  $("refclear").onclick = () => {
    delete S.refs[$("refview").value];
    dirtyEd = true;
    save();
  };
  var KEYS = [["B", "карандаш"], ["E", "ластик"], ["L", "линия (Shift — привязка углов, в т. ч. 2:1)"], ["U / Shift+U", "прямоугольник / залитый"], ["O / Shift+O", "эллипс / залитый"], ["G", "заливка"], ["R", "замена цвета"], ["I или Alt+щелчок", "пипетка"], ["M · Q · W", "выделение · лассо · палочка (Shift — добавить)"], ["V", "сдвиг вида или выделенного"], ["H, пробел", "рука"], ["X", "слой: цвет ↔ глубина"], ["[ ]", "размер кисти"], ["1–9", "цвет палитры"], ["Ctrl+C · X · V", "копировать · вырезать · вставить (в вид под курсором)"], ["Delete", "очистить выделенное"], ["Ctrl+A · Ctrl+D", "выделить вид · снять выделение"], ["Enter", "применить плавающий фрагмент"], ["Ctrl+Z · Ctrl+Y", "отменить · повторить"], [", .", "кадр назад · вперёд"], ["F", "вписать холст"], ["?", "эта справка"]];
  $("keys").innerHTML = KEYS.map(([k, t]) => `<kbd>${esc(k)}</kbd><span>${esc(t)}</span>`).join("");
  $("help").onclick = () => $("helpdlg").showModal();
  document.addEventListener("keydown", (e) => {
    if (e.target.matches("input,select,textarea") || $("helpdlg").open) return;
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (e.target.closest("button") && (k === "enter" || k === " ")) return;
    if (mod && k === "z") {
      e.preventDefault();
      e.shiftKey ? redoFn() : undoFn();
      return;
    }
    if (mod && k === "y") {
      e.preventDefault();
      redoFn();
      return;
    }
    if (mod && k === "c") {
      e.preventDefault();
      if (ed.copy(false)) toast("Скопировано");
      return;
    }
    if (mod && k === "x") {
      e.preventDefault();
      ed.copy(true);
      return;
    }
    if (mod && k === "v") {
      e.preventDefault();
      if (!ed.paste()) toast("Буфер пуст");
      else {
        setTool("move");
        syncSelBar();
      }
      return;
    }
    if (mod && k === "a") {
      e.preventDefault();
      ed.selectAll();
      syncSelBar();
      return;
    }
    if (mod && k === "d") {
      e.preventDefault();
      ed.deselect();
      syncSelBar();
      return;
    }
    if (mod || e.altKey) return;
    if (k === "delete" || k === "backspace") {
      if (ed.del()) e.preventDefault();
      return;
    }
    if (k === "enter") {
      ed.commitFloat();
      syncSelBar();
      return;
    }
    if (k === "escape") {
      if (S.float) {
        undoFn();
      } else ed.deselect();
      syncSelBar();
      return;
    }
    const map = { b: "pencil", e: "eraser", l: "line", g: "fill", r: "replace", i: "picker", v: "move", m: "select", q: "lasso", w: "wand", h: "hand" };
    if (map[k]) setTool(map[k]);
    else if (k === "u") setTool(e.shiftKey ? "rectf" : "rect");
    else if (k === "o") setTool(e.shiftKey ? "ellf" : "ell");
    else if (k === "x") setLayer(S.layer === "col" ? "ins" : "col");
    else if (k === "[") {
      S.brush = Math.max(1, S.brush - 1);
      $("bsz").textContent = S.brush;
    } else if (k === "]") {
      S.brush = Math.min(4, S.brush + 1);
      $("bsz").textContent = S.brush;
    } else if (k === ",") goFrame(S.fi - 1);
    else if (k === ".") goFrame(S.fi + 1);
    else if (k === "f") ed.fit();
    else if (e.key === "?") $("helpdlg").showModal();
    else if (/^[1-9]$/.test(k) && +k <= S.proj.palette.length) {
      S.color = +k;
      drawPal();
    }
  });
  var lastT = performance.now();
  var playAcc = 0;
  function frame(t) {
    const dt = (t - lastT) / 1e3;
    lastT = t;
    if ($("spin").checked && !pd) {
      if (S.R.cam === "pixel") {
        playAcc += dt;
        if (playAcc > 0.35) {
          playAcc = 0;
          S.R.rot = (Math.round(S.R.rot / 45) * 45 + 45) % 360;
          syncShow();
          dirtyPv = true;
        }
      } else {
        S.R.rot = (S.R.rot + dt * 60) % 360;
        $("rot").value = S.R.rot | 0;
        $("rotv").textContent = (S.R.rot | 0) + "°";
        dirtyPv = true;
      }
    }
    if (S.playing) {
      S.pt = (S.pt || 0) + dt;
      if (S.pt > 1 / S.proj.fps) {
        S.pt = 0;
        S.pf = (S.pf + 1) % S.proj.frames.length;
        dirtyPv = true;
      }
    }
    if (vol === null || volVer !== ver) {
      vol = buildVolume(S.proj, S.fi);
      volVer = ver;
      volCache.set(S.fi + ":" + ver, vol);
      dirtyEd = true;
      status();
      if (!$("slice").closest(".hide")) drawSlice();
    }
    if (dirtyPanels) {
      renderParts();
      renderFrames();
      drawPal();
      dirtyPanels = false;
    }
    if (dirtyEd) {
      ed.draw();
      dirtyEd = false;
    }
    if (inflight && performance.now() - inflightAt > 4e3) inflight = false;
    if (dirtyPv && !inflight) {
      dirtyPv = false;
      requestPreview();
    }
    requestAnimationFrame(frame);
  }
  var ro = new ResizeObserver(() => {
    ed.resize();
    dirtyEd = true;
    pvbg.width = 0;
    drawPreviewImage();
  });
  ro.observe($("sheet"));
  ro.observe($("pvwrap"));
  (async () => {
    ed.resize();
    drawPal();
    syncShow();
    syncSelBar();
    setTool("pencil");
    setLayer("col");
    const last = ls.get("trivid-last");
    let rec = last ? await idb.get(last) : null;
    if (!rec) {
      const list = await idb.list();
      if (list && list.length) rec = await idb.get(list[0].id);
    }
    if (rec) await openRecord(rec);
    else {
      const loc = ls.get("trivid-v2");
      if (loc) {
        try {
          const { project, view } = parseProject(JSON.parse(loc));
          loadProject(project, view, "Проект", null);
        } catch (e) {
          loadProject(example("chair"), null, "Стул", null);
        }
      } else loadProject(example("chair"), null, "Стул", null);
    }
    requestAnimationFrame(frame);
  })();
})();

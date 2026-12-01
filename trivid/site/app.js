(() => {
  // src/core/model.js
  var VIEWS = ["front", "side", "top"];
  var SIZES = [16, 24, 32, 48, 64, 96, 128];
  var MAXD = 128;
  var DEFAULT_PALETTE = ["#000000", "#3b3f46", "#8a8f98", "#d8d4cc", "#8c5a3c", "#c9874e", "#4f7a3a", "#3f6fb0", "#9a3f4a", "#e0c25a", "#ffffff"];
  var KINDS = ["views", "lathe", "extrude", "prim"];
  var PRIMS = ["box", "cylinder", "sphere", "cone", "wedge"];
  var uid = 1;
  var newId = () => "p" + Date.now().toString(36) + (uid++).toString(36);
  var dimsOf = (p) => ({ W: p.W, H: p.H, D: p.D });
  function viewSize(dims2, q) {
    const { W, H, D } = dims2;
    return q === "front" ? [W, H] : q === "side" ? [D, H] : [W, D];
  }
  function emptyViews(dims2) {
    const o = {};
    for (const q of VIEWS) {
      const [a, b] = viewSize(dims2, q);
      o[q] = new Uint8Array(a * b);
    }
    return o;
  }
  function partData(dims2) {
    return { off: [0, 0, 0], rot: [0, 0, 0], key: true, col: emptyViews(dims2), ins: emptyViews(dims2) };
  }
  function cloneData(d) {
    return { off: d.off.slice(), rot: (d.rot || [0, 0, 0]).slice(), key: d.key !== false, col: mapViews(d.col, (a) => a.slice()), ins: mapViews(d.ins, (a) => a.slice()) };
  }
  function mapViews(v, fn) {
    return { front: fn(v.front, "front"), side: fn(v.side, "side"), top: fn(v.top, "top") };
  }
  function defaultMeta(dims2, o = {}) {
    return {
      id: o.id || newId(),
      name: o.name || "Часть",
      mode: o.mode || "add",
      kind: o.kind || "views",
      visible: true,
      locked: false,
      mirror: false,
      rot90: 0,
      rep: { n: 1, step: [0, 0, 0] },
      pivot: [dims2.W / 2, dims2.H / 2, dims2.D / 2],
      bevel: 0,
      ext: { view: "front", from: 0, to: Math.max(0, Math.round(dims2.D / 4)) },
      prim: { type: "box", size: [Math.round(dims2.W / 2), Math.round(dims2.H / 2), Math.round(dims2.D / 2)], pos: [dims2.W / 2, dims2.H / 4, dims2.D / 2], c: 1 }
    };
  }
  function cloneMeta(m) {
    return JSON.parse(JSON.stringify(m));
  }
  function newProject(W = 32, H = W, D = W) {
    const dims2 = { W, H, D }, meta = defaultMeta(dims2, { name: "Основа" });
    return { W, H, D, palette: DEFAULT_PALETTE.slice(), fps: 8, sym: false, loop: true, ease: "smooth", parts: [meta], frames: [{ data: { [meta.id]: partData(dims2) }, edits: /* @__PURE__ */ new Map() }] };
  }
  function cloneFrame(f) {
    const data = {};
    for (const k in f.data) data[k] = cloneData(f.data[k]);
    return { data, edits: new Map(f.edits) };
  }
  function cloneProject(p) {
    return { ...p, palette: p.palette.slice(), parts: p.parts.map(cloneMeta), frames: p.frames.map(cloneFrame) };
  }
  function addPart(p, opts = {}) {
    const dims2 = dimsOf(p), src = opts.from ? p.parts.find((m) => m.id === opts.from) : null;
    const meta = src ? { ...cloneMeta(src), id: newId(), name: opts.name || src.name + " — копия" } : defaultMeta(dims2, { name: opts.name || "Часть " + (p.parts.length + 1) });
    if (opts.kind) meta.kind = opts.kind;
    if (opts.mode) meta.mode = opts.mode;
    p.parts.push(meta);
    for (const f of p.frames) f.data[meta.id] = src ? cloneData(f.data[src.id]) : partData(dims2);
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
  var easeFn = (t, kind) => kind === "linear" ? t : t * t * (3 - 2 * t);
  function resolveTransform(p, fi, id) {
    const fr = p.frames, d = fr[fi].data[id];
    if (!d || d.key !== false) return { off: d ? d.off : [0, 0, 0], rot: d ? d.rot || [0, 0, 0] : [0, 0, 0] };
    const n = fr.length;
    let a = -1, b = -1;
    for (let k = 1; k < n; k++) {
      const j = p.loop ? (fi - k + n) % n : fi - k;
      if (j < 0) break;
      if (fr[j].data[id] && fr[j].data[id].key !== false) {
        a = j;
        break;
      }
    }
    for (let k = 1; k < n; k++) {
      const j = p.loop ? (fi + k) % n : fi + k;
      if (j >= n) break;
      if (fr[j].data[id] && fr[j].data[id].key !== false) {
        b = j;
        break;
      }
    }
    if (a < 0 && b < 0) return { off: d.off, rot: d.rot || [0, 0, 0] };
    if (a < 0) a = b;
    if (b < 0) b = a;
    const A = fr[a].data[id], B = fr[b].data[id];
    const da = (fi - a + n) % n || n, span = (b - a + n) % n || n, t = a === b ? 0 : easeFn(Math.min(1, da / span), p.ease);
    const lerp = (u, v) => u.map((x, i) => x + (v[i] - x) * t);
    return { off: lerp(A.off, B.off).map(Math.round), rot: lerp(A.rot || [0, 0, 0], B.rot || [0, 0, 0]) };
  }
  function partVoxels(dims2, meta, d, cb) {
    const { W, H, D } = dims2, kind = meta.kind || "views";
    const F = d.col.front, S2 = d.col.side, T = d.col.top, IF = d.ins.front, IS = d.ins.side, IT = d.ins.top;
    if (kind === "prim") {
      const P = meta.prim, [sw, sh, sd] = P.size, [px, py, pz] = P.pos, c = P.c || 1;
      const x0 = Math.max(0, Math.floor(px - sw / 2)), x1 = Math.min(W - 1, Math.ceil(px + sw / 2)), y0 = Math.max(0, Math.floor(py - sh / 2)), y1 = Math.min(H - 1, Math.ceil(py + sh / 2)), z0 = Math.max(0, Math.floor(pz - sd / 2)), z1 = Math.min(D - 1, Math.ceil(pz + sd / 2));
      for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const u = (x + 0.5 - px) / (sw / 2), v = (y + 0.5 - py) / (sh / 2), w = (z + 0.5 - pz) / (sd / 2);
        if (Math.abs(u) > 1 || Math.abs(v) > 1 || Math.abs(w) > 1) continue;
        let ok = true;
        if (P.type === "cylinder") ok = u * u + w * w <= 1;
        else if (P.type === "sphere") ok = u * u + v * v + w * w <= 1;
        else if (P.type === "cone") {
          const r = (1 - v) / 2;
          ok = u * u + w * w <= r * r * 1.0001;
        } else if (P.type === "wedge") ok = (v + 1) / 2 <= Math.max((1 - w) / 2, 1 / sh);
        if (ok) cb(x, y, z, c, c, c);
      }
      return;
    }
    if (kind === "extrude") {
      const E = meta.ext, q = E.view, A = d.col[q], from = Math.max(0, E.from | 0), to = Math.max(from, E.to | 0), [vw, vh] = viewSize(dims2, q);
      for (let r = 0; r < vh; r++) for (let c = 0; c < vw; c++) {
        const v = A[r * vw + c];
        if (!v) continue;
        for (let k = from; k <= to; k++) {
          if (q === "front") {
            const z = D - 1 - k;
            if (z >= 0) cb(c, H - 1 - r, z, v, v, v);
          } else if (q === "side") {
            const x = W - 1 - k;
            if (x >= 0) cb(x, H - 1 - r, D - 1 - c, v, v, v);
          } else {
            const y = H - 1 - k;
            if (y >= 0) cb(c, y, r, v, v, v);
          }
        }
      }
      return;
    }
    const fe = nonEmpty(F), se = nonEmpty(S2), te = nonEmpty(T);
    if (kind === "lathe") {
      if (!fe) return;
      const hx = W / 2, hz = D / 2;
      for (let y = 0; y < H; y++) {
        const r0 = (H - 1 - y) * W;
        for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
          const r = Math.hypot(x + 0.5 - hx, z + 0.5 - hz), xr = Math.floor(hx + r);
          if (xr >= W) continue;
          const v = F[r0 + xr] || F[r0 + W - 1 - xr];
          if (!v) continue;
          let tv = 0;
          if (te) {
            tv = T[z * W + x];
            if (!tv || y > H - 1 - IT[z * W + x]) continue;
          }
          cb(x, y, z, v, v, te ? tv : v);
        }
      }
      return;
    }
    if (!fe && !se && !te) return;
    for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) {
      const rf = (H - 1 - y) * W, si = (H - 1 - y) * D + D - 1 - z, sv = S2[si];
      if (se && !sv) continue;
      for (let x = 0; x < W; x++) {
        let fv = 0, tv = 0;
        if (fe) {
          fv = F[rf + x];
          if (!fv || z > D - 1 - IF[rf + x]) continue;
        }
        if (se && x > W - 1 - IS[si]) continue;
        if (te) {
          tv = T[z * W + x];
          if (!tv || y > H - 1 - IT[z * W + x]) continue;
        }
        cb(x, y, z, fe ? fv : se ? sv : tv, se ? sv : fe ? fv : tv, te ? tv : fe ? fv : sv);
      }
    }
  }
  var LCACHE = /* @__PURE__ */ new WeakMap();
  function viewsHash(d) {
    let h = 2166136261;
    for (const q of VIEWS) for (const a of [d.col[q], d.ins[q]]) {
      for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a[i], 16777619);
      h = Math.imul(h ^ 255, 16777619);
    }
    return h >>> 0;
  }
  function cachedLocal(dims2, meta, d) {
    const key = dims2.W + "x" + dims2.H + "x" + dims2.D + "|" + JSON.stringify([meta.kind, meta.mirror, meta.rot90, meta.bevel, meta.ext, meta.prim]) + "|" + viewsHash(d);
    const c = LCACHE.get(d);
    if (c && c.key === key) return c.L;
    const L = localSet(dims2, meta, d);
    LCACHE.set(d, { key, L });
    return L;
  }
  function localSet(dims2, meta, d) {
    const { W, H, D } = dims2, M = W * H * D, oz = new Uint8Array(M), ox = new Uint8Array(M), oy = new Uint8Array(M);
    const rot = ((meta.rot90 | 0) % 4 + 4) % 4, cx = W / 2, cz = D / 2, pr = emptyViews(dims2);
    partVoxels(dims2, meta, d, (x, y, z, c0, c1, c2) => {
      pr.front[(H - 1 - y) * W + x] = 1;
      pr.side[(H - 1 - y) * D + D - 1 - z] = 1;
      pr.top[z * W + x] = 1;
      if (meta.mirror) x = W - 1 - x;
      let X = x, Z = z, a = c1;
      if (rot) {
        const u = x + 0.5 - cx, w = z + 0.5 - cz;
        const [ru, rw] = rot === 1 ? [w, -u] : rot === 2 ? [-u, -w] : [-w, u];
        X = Math.floor(ru + cx);
        Z = Math.floor(rw + cz);
        if (rot !== 2) {
          a = c0;
          c0 = c1;
        }
        if (X < 0 || Z < 0 || X >= W || Z >= D) return;
      }
      const i = X + W * (y + H * Z);
      oz[i] = c0;
      ox[i] = a;
      oy[i] = c2;
    });
    for (let it = 0; it < (meta.bevel | 0); it++) {
      const rm = [], e = (X, Y, Z) => X < 0 || Y < 0 || Z < 0 || X >= W || Y >= H || Z >= D || !oz[X + W * (Y + H * Z)];
      for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = x + W * (y + H * z);
        if (!oz[i]) continue;
        if ((e(x - 1, y, z) || e(x + 1, y, z)) + (e(x, y - 1, z) || e(x, y + 1, z)) + (e(x, y, z - 1) || e(x, y, z + 1)) >= 2) rm.push(i);
      }
      for (const i of rm) oz[i] = ox[i] = oy[i] = 0;
    }
    const bb = [W, H, D, -1, -1, -1];
    for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) {
      const r = W * (y + H * z);
      for (let x = 0; x < W; x++) if (oz[r + x]) {
        if (x < bb[0]) bb[0] = x;
        if (y < bb[1]) bb[1] = y;
        if (z < bb[2]) bb[2] = z;
        if (x > bb[3]) bb[3] = x;
        if (y > bb[4]) bb[4] = y;
        if (z > bb[5]) bb[5] = z;
      }
    }
    return { oz, ox, oy, pr, bb };
  }
  function rotMatrix(r) {
    const [a, b, c] = r.map((v) => v * Math.PI / 180), cx = Math.cos(a), sx = Math.sin(a), cy = Math.cos(b), sy = Math.sin(b), cz = Math.cos(c), sz = Math.sin(c);
    const Rx = [1, 0, 0, 0, cx, -sx, 0, sx, cx], Ry = [cy, 0, sy, 0, 1, 0, -sy, 0, cy], Rz = [cz, -sz, 0, sz, cz, 0, 0, 0, 1];
    const mul = (A, B) => {
      const o = new Array(9);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j];
      return o;
    };
    return mul(Ry, mul(Rx, Rz));
  }
  function buildVolume(p, frameIndex = 0, opts = {}) {
    const dims2 = dimsOf(p), { W, H, D } = dims2, M = W * H * D, f = p.frames[frameIndex];
    const occ = new Uint8Array(M), cx = new Uint8Array(M), cy = new Uint8Array(M), cz = new Uint8Array(M), pid = new Uint8Array(M), dead = {};
    p.parts.forEach((meta, pi) => {
      const d = f.data[meta.id];
      if (!d) return;
      const L = cachedLocal(dims2, meta, d);
      if (meta.kind === "views" || meta.kind === "lathe") {
        const dm = emptyViews(dims2);
        for (const q of VIEWS) {
          if (meta.kind === "lathe" && q === "side") continue;
          const c = d.col[q], m = dm[q], P = L.pr[q];
          for (let i = 0; i < c.length; i++) if (c[i] && !P[i]) m[i] = 1;
        }
        dead[meta.id] = dm;
      }
      if (!(opts.solo ? opts.solo === meta.id : meta.visible)) return;
      const add = meta.mode !== "sub", { off: off2, rot } = resolveTransform(p, frameIndex, meta.id);
      const n = Math.max(1, Math.min(64, (meta.rep && meta.rep.n) | 0 || 1)), st = meta.rep && meta.rep.step || [0, 0, 0];
      const put = (i, a, b, c) => {
        if (add) {
          occ[i] = a;
          cz[i] = a;
          cx[i] = b;
          cy[i] = c;
          pid[i] = pi + 1;
        } else occ[i] = cx[i] = cy[i] = cz[i] = pid[i] = 0;
      };
      if (!rot.some((v) => Math.abs(v) > 1e-6)) {
        const b = L.bb;
        if (b[3] < 0) return;
        for (let k = 0; k < n; k++) {
          const dx = off2[0] + k * st[0], dy = off2[1] + k * st[1], dz = off2[2] + k * st[2];
          for (let z = b[2]; z <= b[5]; z++) {
            const Z = z + dz;
            if (Z < 0 || Z >= D) continue;
            for (let y = b[1]; y <= b[4]; y++) {
              const Y = y + dy;
              if (Y < 0 || Y >= H) continue;
              for (let x = b[0]; x <= b[3]; x++) {
                const i = x + W * (y + H * z);
                if (!L.oz[i]) continue;
                const X = x + dx;
                if (X < 0 || X >= W) continue;
                put(X + W * (Y + H * Z), L.oz[i], L.ox[i], L.oy[i]);
              }
            }
          }
        }
      } else {
        const R = rotMatrix(rot), pv2 = meta.pivot || [W / 2, H / 2, D / 2];
        const inv = [0, 1, 2];
        for (let a = 0; a < 3; a++) {
          const col = [R[a], R[3 + a], R[6 + a]];
          let b2 = 0;
          for (let j = 1; j < 3; j++) if (Math.abs(col[j]) > Math.abs(col[b2])) b2 = j;
          inv[b2] = a;
        }
        const pick2 = (a, i) => a === 0 ? L.ox[i] : a === 1 ? L.oy[i] : L.oz[i];
        const b = L.bb;
        if (b[3] < 0) return;
        for (let k = 0; k < n; k++) {
          const t = [off2[0] + k * st[0], off2[1] + k * st[1], off2[2] + k * st[2]];
          const wb = [W, H, D, -1, -1, -1];
          for (const cxl of [b[0], b[3] + 1]) for (const cyl of [b[1], b[4] + 1]) for (const czl of [b[2], b[5] + 1]) {
            const u = cxl - pv2[0], v = cyl - pv2[1], w = czl - pv2[2], wp = [R[0] * u + R[1] * v + R[2] * w + pv2[0] + t[0], R[3] * u + R[4] * v + R[5] * w + pv2[1] + t[1], R[6] * u + R[7] * v + R[8] * w + pv2[2] + t[2]];
            for (let a = 0; a < 3; a++) {
              wb[a] = Math.min(wb[a], Math.floor(wp[a]) - 1);
              wb[a + 3] = Math.max(wb[a + 3], Math.ceil(wp[a]) + 1);
            }
          }
          const X0 = Math.max(0, wb[0]), Y0 = Math.max(0, wb[1]), Z0 = Math.max(0, wb[2]), X1 = Math.min(W - 1, wb[3]), Y1 = Math.min(H - 1, wb[4]), Z1 = Math.min(D - 1, wb[5]);
          for (let Z = Z0; Z <= Z1; Z++) for (let Y = Y0; Y <= Y1; Y++) for (let X = X0; X <= X1; X++) {
            const u = X + 0.5 - t[0] - pv2[0], v = Y + 0.5 - t[1] - pv2[1], w = Z + 0.5 - t[2] - pv2[2];
            const lx = Math.floor(R[0] * u + R[3] * v + R[6] * w + pv2[0]), ly = Math.floor(R[1] * u + R[4] * v + R[7] * w + pv2[1]), lz = Math.floor(R[2] * u + R[5] * v + R[8] * w + pv2[2]);
            if (lx < 0 || ly < 0 || lz < 0 || lx >= W || ly >= H || lz >= D) continue;
            const i = lx + W * (ly + H * lz);
            if (!L.oz[i]) continue;
            put(X + W * (Y + H * Z), pick2(inv[2], i), pick2(inv[0], i), pick2(inv[1], i));
          }
        }
      }
    });
    for (const [i, v] of f.edits) {
      if (i < 0 || i >= M) continue;
      if (v) {
        occ[i] = cx[i] = cy[i] = cz[i] = v;
        if (!pid[i]) pid[i] = 255;
      } else occ[i] = cx[i] = cy[i] = cz[i] = pid[i] = 0;
    }
    let count = 0;
    const bb = [W, H, D, -1, -1, -1], proj = emptyViews(dims2);
    for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!occ[x + W * (y + H * z)]) continue;
      count++;
      if (x < bb[0]) bb[0] = x;
      if (y < bb[1]) bb[1] = y;
      if (z < bb[2]) bb[2] = z;
      if (x > bb[3]) bb[3] = x;
      if (y > bb[4]) bb[4] = y;
      if (z > bb[5]) bb[5] = z;
      proj.front[(H - 1 - y) * W + x] = 1;
      proj.side[(H - 1 - y) * D + D - 1 - z] = 1;
      proj.top[z * W + x] = 1;
    }
    return { W, H, D, occ, cx, cy, cz, pid, count, minY: count ? bb[1] : 0, bbox: count ? bb : null, dead, proj };
  }
  function asymmetry(vol2) {
    const { W, H, D, occ } = vol2;
    let n = 0;
    for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) for (let x = 0; x < W / 2; x++) if (occ[x + W * (y + H * z)] !== 0 !== (occ[W - 1 - x + W * (y + H * z)] !== 0)) n++;
    return n;
  }
  function localToWorldProj(dims2, q, off2, lx, ly) {
    const [ox, oy, oz] = off2, [vw, vh] = viewSize(dims2, q);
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
    return a < 0 || b < 0 || a >= vw || b >= vh ? -1 : b * vw + a;
  }
  var DEPTH_AX = { front: 2, side: 0, top: 1 };
  function resampleProject(p, W1, H1 = W1, D1 = W1) {
    const d0 = dimsOf(p), d1 = { W: W1, H: H1, D: D1 }, k = [W1 / d0.W, H1 / d0.H, D1 / d0.D];
    const rs = (a, q, ins) => {
      const [aw, ah] = viewSize(d0, q), [bw, bh] = viewSize(d1, q), o = new Uint8Array(bw * bh), kk = k[DEPTH_AX[q]];
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
        const v = a[(y * ah / bh | 0) * aw + (x * aw / bw | 0)];
        o[y * bw + x] = ins ? Math.min(255, Math.round(v * kk)) : v;
      }
      return o;
    };
    for (const f of p.frames) {
      for (const id in f.data) {
        const d = f.data[id];
        d.col = mapViews(d.col, (a, q) => rs(a, q, false));
        d.ins = mapViews(d.ins, (a, q) => rs(a, q, true));
        d.off = d.off.map((v, i) => Math.round(v * k[i]));
      }
      const e = /* @__PURE__ */ new Map();
      for (const [i, v] of f.edits) {
        const x = i % d0.W, y = (i / d0.W | 0) % d0.H, z = i / (d0.W * d0.H) | 0;
        e.set(Math.floor(x * k[0]) + W1 * (Math.floor(y * k[1]) + H1 * Math.floor(z * k[2])), v);
      }
      f.edits = e;
    }
    for (const m of p.parts) {
      m.pivot = m.pivot.map((v, i) => v * k[i]);
      m.rep.step = m.rep.step.map((v, i) => Math.round(v * k[i]));
      m.prim.size = m.prim.size.map((v, i) => Math.max(1, Math.round(v * k[i])));
      m.prim.pos = m.prim.pos.map((v, i) => v * k[i]);
      const dk = k[DEPTH_AX[m.ext.view]];
      m.ext.from = Math.round(m.ext.from * dk);
      m.ext.to = Math.round(m.ext.to * dk);
    }
    p.W = W1;
    p.H = H1;
    p.D = D1;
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
  var srgb2lin = (v) => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  var lin2srgb = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 31308e-7 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
  function rgb2oklch([r, g, b]) {
    const R = srgb2lin(r), G = srgb2lin(g), B = srgb2lin(b);
    const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return [L, Math.hypot(a, bb), Math.atan2(bb, a) * 180 / Math.PI];
  }
  function oklch2rgb([L, C, h]) {
    const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [lin2srgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), lin2srgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), lin2srgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
  }
  var hueToward = (h, target, t) => h + ((target - h + 540) % 360 - 180) * t;
  function makeRamp(rgb, levels = 5, shift = 25) {
    const [L, C, h] = rgb2oklch(rgb), out = [], mid = Math.round((levels - 1) * 0.65);
    for (let i = 0; i < levels; i++) {
      const t = (i - mid) / Math.max(1, levels - 1);
      const Li = Math.min(0.97, Math.max(0.12, L + t * 0.55));
      const hi = t < 0 ? hueToward(h, 265, Math.min(1, -t * shift / 45)) : hueToward(h, 75, Math.min(1, t * shift / 60));
      const Ci = C * (t < 0 ? 1 + -t * 0.25 : 1 - t * 0.35) + (C < 0.02 ? Math.abs(t) * 0.03 * shift / 25 : 0);
      out.push(i === mid ? rgb.slice() : oklch2rgb([Li, Ci, hi]));
    }
    return out;
  }
  function paletteRamp(prgb, idx) {
    const base2 = rgb2oklch(prgb[idx]);
    const near = prgb.map((c, i) => ({ c, i, o: rgb2oklch(c) })).filter((e) => {
      if (e.o[1] < 0.03 && base2[1] < 0.03) return true;
      if (e.o[1] < 0.03 || base2[1] < 0.03) return false;
      return Math.abs((e.o[2] - base2[2] + 540) % 360 - 180) < 40;
    }).sort((a, b) => a.o[0] - b.o[0]);
    return near.length >= 3 ? near.map((e) => e.c) : null;
  }
  function rect(a, w, x0, y0, x1, y1, v = 1) {
    const h = a.length / w;
    for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) a[y * w + x] = v;
  }
  function ell(a, w, cx, cy, rx, ry, v = 1) {
    const h = a.length / w;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) a[y * w + x] = v;
  }
  var D0 = (p, m) => p.frames[0].data[m.id];
  var EXAMPLES = { chair: "Стул", rotunda: "Ротонда", man: "Человечек из частей", table: "Стол: ножка-повтор", house: "Дом со скатной крышей", walker: "Шагающий: ключевые кадры" };
  function example(name) {
    const p = newProject(32), N = 32, m0 = p.parts[0], d0 = D0(p, m0);
    if (name === "chair") {
      const F = d0.col.front, S2 = d0.col.side, T = d0.col.top;
      m0.name = "Стул";
      rect(F, N, 8, 6, 23, 19, 5);
      rect(F, N, 11, 9, 20, 15, 0);
      rect(F, N, 8, 20, 9, 29, 5);
      rect(F, N, 22, 20, 23, 29, 5);
      rect(S2, N, 22, 6, 23, 29, 5);
      rect(S2, N, 8, 18, 23, 19, 5);
      rect(S2, N, 8, 20, 9, 29, 5);
      rect(T, N, 8, 8, 23, 23, 6);
    } else if (name === "rotunda") {
      m0.name = "Стены";
      for (const q of ["front", "side"]) {
        const a = d0.col[q];
        rect(a, N, 4, 10, 27, 26, 4);
        rect(a, N, 3, 8, 28, 9, 4);
        rect(a, N, 9, 16, 22, 26, 0);
        ell(a, N, 16, 16, 6.5, 6.5, 0);
        rect(a, N, 2, 27, 29, 29, 3);
      }
      ell(d0.col.top, N, 16, 16, 13.95, 13.95, 4);
      const dome = addPart(p, { name: "Купол", kind: "lathe" }), dd = D0(p, dome);
      ell(dd.col.front, N, 16, 8, 11, 7, 8);
      rect(dd.col.front, N, 0, 8, 31, 31, 0);
      rect(dd.col.front, N, 15, 0, 16, 1, 10);
    } else if (name === "man") {
      m0.name = "Туловище";
      const F = d0.col.front, S2 = d0.col.side, T = d0.col.top;
      rect(F, N, 11, 10, 20, 20, 8);
      rect(S2, N, 13, 10, 18, 20, 8);
      ell(T, N, 16, 16, 5.2, 3.2, 8);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const X = (x + 0.5 - 16) / 2.1, Y = -(y + 0.5 - 14.6) / 2.1, a = X * X + Y * Y - 1;
        if (a * a * a - X * X * Y * Y * Y <= 0) F[y * N + x] = 9;
      }
      const head = addPart(p, { name: "Голова", kind: "lathe" }), hd = D0(p, head);
      ell(hd.col.front, N, 16, 5.5, 3.6, 3.8, 4);
      rect(hd.col.front, N, 15, 9, 16, 9, 4);
      const arm = addPart(p, { name: "Левая рука" }), ad = D0(p, arm);
      rect(ad.col.front, N, 8, 10, 10, 19, 8);
      rect(ad.col.side, N, 14, 10, 17, 19, 8);
      const arm2 = addPart(p, { from: arm.id, name: "Правая рука" });
      arm2.mirror = true;
      const legs = addPart(p, { name: "Ноги" }), ld = D0(p, legs);
      rect(ld.col.front, N, 11, 21, 14, 30, 2);
      rect(ld.col.front, N, 17, 21, 20, 30, 2);
      rect(ld.col.side, N, 13, 21, 18, 30, 2);
      p.sym = true;
    } else if (name === "table") {
      m0.name = "Столешница";
      m0.kind = "prim";
      Object.assign(m0.prim, { type: "box", size: [24, 2, 16], pos: [16, 18, 16], c: 5 });
      const leg = addPart(p, { name: "Ножки спереди", kind: "prim" });
      Object.assign(leg.prim, { type: "box", size: [2, 17, 2], pos: [6, 8.5, 22], c: 5 });
      leg.rep = { n: 2, step: [20, 0, 0] };
      const leg2 = addPart(p, { from: leg.id, name: "Ножки сзади" });
      leg2.rep = { n: 2, step: [20, 0, 0] };
      leg2.prim.pos = [6, 8.5, 10];
      const vase = addPart(p, { name: "Ваза", kind: "lathe" }), vd = D0(p, vase);
      ell(vd.col.front, N, 16, 27, 2.6, 3.2, 8);
      rect(vd.col.front, N, 15, 22, 16, 24, 8);
      vd.off = [0, 18, 0];
    } else if (name === "house") {
      m0.name = "Стены";
      const F = d0.col.front, S2 = d0.col.side, T = d0.col.top;
      rect(F, N, 6, 16, 25, 30, 4);
      rect(F, N, 9, 19, 12, 23, 7);
      rect(F, N, 19, 19, 22, 23, 7);
      rect(F, N, 14, 22, 17, 30, 5);
      rect(S2, N, 8, 16, 23, 30, 4);
      rect(S2, N, 13, 19, 18, 23, 7);
      rect(T, N, 6, 8, 25, 23, 4);
      const roof = addPart(p, { name: "Крыша: градиент глубины" }), rd = D0(p, roof);
      rect(rd.col.front, N, 4, 6, 27, 15, 9);
      rect(rd.col.top, N, 4, 5, 27, 26, 9);
      for (let z = 5; z <= 26; z++) {
        const dist = Math.abs(z + 0.5 - 16), ins = 6 + Math.max(0, Math.round(dist - 0.5));
        for (let x = 4; x <= 27; x++) rd.ins.top[z * N + x] = ins;
      }
      const chim = addPart(p, { name: "Труба", kind: "prim" });
      Object.assign(chim.prim, { type: "box", size: [3, 8, 3], pos: [21.5, 24, 12.5], c: 3 });
    } else if (name === "walker") {
      p.fps = 8;
      m0.name = "Тело";
      rect(d0.col.front, N, 12, 9, 19, 19, 7);
      rect(d0.col.side, N, 13, 9, 18, 19, 7);
      ell(d0.col.top, N, 16, 16, 4.2, 3.2, 7);
      const head = addPart(p, { name: "Голова", kind: "prim" });
      Object.assign(head.prim, { type: "sphere", size: [7, 7, 7], pos: [16, 26, 16], c: 4 });
      const leg = addPart(p, { name: "Левая нога" }), ld = D0(p, leg);
      rect(ld.col.front, N, 12, 20, 14, 31, 2);
      rect(ld.col.side, N, 14, 20, 17, 31, 2);
      leg.pivot = [13, 12, 16];
      const leg2 = addPart(p, { from: leg.id, name: "Правая нога" });
      leg2.mirror = true;
      leg2.pivot = [19, 12, 16];
      const arm = addPart(p, { name: "Левая рука" }), ad = D0(p, arm);
      rect(ad.col.front, N, 9, 10, 11, 18, 7);
      rect(ad.col.side, N, 14, 10, 17, 18, 7);
      arm.pivot = [10, 21, 16];
      const arm2 = addPart(p, { from: arm.id, name: "Правая рука" });
      arm2.mirror = true;
      arm2.pivot = [22, 21, 16];
      for (let i = 1; i < 8; i++) p.frames.push(cloneFrame(p.frames[0]));
      const sw = [[leg, 28], [leg2, -28], [arm, -24], [arm2, 24]];
      p.frames.forEach((f, i) => {
        for (const [m, a] of sw) {
          f.data[m.id].key = i === 0 || i === 4;
          f.data[m.id].rot = [i === 4 ? -a : a, 0, 0];
        }
        const bob = i % 4 === 2 ? 1 : 0;
        f.data[m0.id].off = [0, bob, 0];
        f.data[head.id].off = [0, bob, 0];
        for (const m of [arm, arm2]) f.data[m.id].off = [0, bob, 0];
      });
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
    return { r, u: norm([r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]) };
  };
  var dimsArg = (g) => typeof g === "number" ? { W: g, H: g, D: g } : g;
  function freeCamera(dims2, rotDeg, pitchDeg, ppu) {
    const { W: GW, H: GH, D: GD } = dimsArg(dims2);
    const th = rotDeg * Math.PI / 180, ph = pitchDeg * Math.PI / 180, ct = Math.cos(th), st = Math.sin(th), cp = Math.cos(ph), sp = Math.sin(ph);
    const f = [-st * cp, -sp, -ct * cp], { r, u } = basisFromF(f);
    const S2 = Math.ceil(Math.hypot(GW, GH, GD) * ppu) + 2, C = [GW / 2, GH / 2, GD / 2], Dd = Math.max(GW, GH, GD) * 2;
    return {
      type: "free",
      W: S2,
      H: S2,
      d: f,
      dirNorm: f,
      r,
      u,
      f,
      angle: rotDeg,
      origin(px, py, o) {
        const sx = (px + 0.5 - S2 / 2) / ppu, sy = (S2 / 2 - py - 0.5) / ppu;
        o[0] = C[0] + r[0] * sx + u[0] * sy - f[0] * Dd;
        o[1] = C[1] + r[1] * sx + u[1] * sy - f[1] * Dd;
        o[2] = C[2] + r[2] * sx + u[2] * sy - f[2] * Dd;
      },
      project(p) {
        const x = p[0] - C[0], y = p[1] - C[1], z = p[2] - C[2];
        return [S2 / 2 + (x * r[0] + y * r[1] + z * r[2]) * ppu, S2 / 2 - (x * u[0] + y * u[1] + z * u[2]) * ppu];
      }
    };
  }
  function pixelFrameSize(dims2, k, h) {
    const { W, H, D } = dimsArg(dims2), n = Math.max(W, D) / 2, ny = H / 2;
    const hw = Math.max(2 * k * 2 * n, 2 * k * n), hh = Math.max(k * 2 * n + h * ny, k * n + h * ny);
    return { W: 2 * Math.ceil(hw + 2), H: 2 * Math.ceil(hh + 2) };
  }
  function pixelCamera(dims2, dirIndex, k, h) {
    const g = dimsArg(dims2), i = (dirIndex % 8 + 8) % 8, diag = i % 2 === 1, m = (i - (diag ? 1 : 0)) / 2 % 4;
    const cs = [1, 0, -1, 0][m], sn = [0, 1, 0, -1][m], { W, H } = pixelFrameSize(g, k, h), C = [g.W / 2, g.H / 2, g.D / 2], ox = W / 2, oy = H / 2;
    const du = diag ? [-1, -2 * k / h, -1] : [0, -k / h, -1];
    const toWorld = (x, y, z) => [x * cs + z * sn, y, -x * sn + z * cs], toU = (x, y, z) => [x * cs - z * sn, y, x * sn + z * cs];
    const d = toWorld(du[0], du[1], du[2]), f = norm(d), { r, u } = basisFromF(f);
    return {
      type: "pixel",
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
        o[0] = C[0] + w[0];
        o[1] = C[1];
        o[2] = C[2] + w[2];
      },
      project(p) {
        const q = toU(p[0] - C[0], p[1] - C[1], p[2] - C[2]);
        return diag ? [ox + 2 * k * (q[0] - q[2]), oy + k * (q[0] + q[2]) - h * q[1]] : [ox + 2 * k * q[0], oy + k * q[2] - h * q[1]];
      }
    };
  }
  function makeCamera(dims2, s, angleOverride) {
    const rot = angleOverride ?? s.rot;
    if (s.cam === "pixel") return pixelCamera(dims2, Math.round(rot / 45), s.k, s.h);
    return freeCamera(dims2, rot, s.pitch, s.ppu);
  }

  // src/core/render.js
  var DEFAULTS = {
    cam: "pixel",
    rot: 45,
    pitch: 30,
    ppu: 2,
    k: 1,
    h: 2,
    hm: 2,
    aa: false,
    mode: "lit",
    nmode: "face",
    srad: 2,
    laz: -40,
    lel: 45,
    amb: 30,
    steps: 4,
    dither: false,
    snapPal: false,
    ramp: "gen",
    hue: 25,
    clean: true,
    cleanMin: 2,
    mat: "#b9b2a6",
    ao: 40,
    shadow: false,
    floorShadow: true,
    outline: "ramp",
    outc: "#16141c",
    inner: true,
    rim: true,
    cleanup: false,
    flipg: false
  };
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  var MASKC = [[230, 80, 60], [60, 150, 230], [90, 190, 90], [230, 190, 60], [170, 90, 200], [60, 200, 200], [240, 130, 180], [140, 140, 140]];
  function trace(occ, W, H, lo, hi, ox, oy, oz, dx, dy, dz, tStart, hitOut) {
    let t0 = tStart, t1 = Infinity, ax = -1;
    const o = [ox, oy, oz], d = [dx, dy, dz];
    for (let a = 0; a < 3; a++) {
      if (d[a] === 0) {
        if (o[a] < lo[a] || o[a] > hi[a]) return false;
        continue;
      }
      let ta = (lo[a] - o[a]) / d[a], tb = (hi[a] - o[a]) / d[a];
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
    const e = 1e-7, px = ox + dx * (t0 + e), py = oy + dy * (t0 + e), pz = oz + dz * (t0 + e);
    let ix = Math.min(hi[0] - 1, Math.max(lo[0], Math.floor(px))), iy = Math.min(hi[1] - 1, Math.max(lo[1], Math.floor(py))), iz = Math.min(hi[2] - 1, Math.max(lo[2], Math.floor(pz)));
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = dx ? Math.abs(1 / dx) : Infinity, tdy = dy ? Math.abs(1 / dy) : Infinity, tdz = dz ? Math.abs(1 / dz) : Infinity;
    let tmx = dx ? (ix + (dx > 0 ? 1 : 0) - px) / dx : Infinity, tmy = dy ? (iy + (dy > 0 ? 1 : 0) - py) / dy : Infinity, tmz = dz ? (iz + (dz > 0 ? 1 : 0) - pz) / dz : Infinity;
    let tc = 0, last = ax < 0 ? Math.abs(dx) >= Math.abs(dy) && Math.abs(dx) >= Math.abs(dz) ? 0 : Math.abs(dy) >= Math.abs(dz) ? 1 : 2 : ax;
    const WH = W * H, lim = hi[0] - lo[0] + (hi[1] - lo[1]) + (hi[2] - lo[2]) + 3;
    for (let s = 0; s < lim; s++) {
      const idx = ix + W * iy + WH * iz;
      if (occ[idx]) {
        hitOut[0] = idx;
        hitOut[1] = last;
        hitOut[2] = last === 0 ? sx : last === 1 ? sy : sz;
        hitOut[3] = t0 + e + tc;
        return true;
      }
      if (tmx < tmy && tmx < tmz) {
        ix += sx;
        if (ix < lo[0] || ix >= hi[0]) return false;
        tc = tmx;
        tmx += tdx;
        last = 0;
      } else if (tmy < tmz) {
        iy += sy;
        if (iy < lo[1] || iy >= hi[1]) return false;
        tc = tmy;
        tmy += tdy;
        last = 1;
      } else {
        iz += sz;
        if (iz < lo[2] || iz >= hi[2]) return false;
        tc = tmz;
        tmz += tdz;
        last = 2;
      }
    }
    return false;
  }
  function render(vol2, cam, s, palette) {
    const { W: GW, H: GH, D: GD, occ, cx, cy, cz, pid } = vol2, W = cam.W, H = cam.H, n = W * H;
    const rgba = new Uint8ClampedArray(n * 4), depth = new Float32Array(n).fill(NaN), hitI = new Int32Array(n).fill(-1);
    const face = new Int8Array(n), pidB = new Uint8Array(n), shadowA = new Uint8Array(n), lvlB = new Int16Array(n).fill(-1), matB = new Uint8Array(n);
    const wantBuf = !!s.buffers, nrmB = wantBuf ? new Float32Array(n * 3) : null, albB = wantBuf ? new Uint8Array(n * 3) : null;
    const prgb = palette.map(hex2rgb), mat = hex2rgb(s.mat);
    const d = cam.d, dn = cam.dirNorm, r = cam.r, u = cam.u, f = cam.f;
    const la = s.laz * Math.PI / 180, le = s.lel * Math.PI / 180, Lv = [Math.cos(le) * Math.sin(la), Math.sin(le), Math.cos(le) * Math.cos(la)];
    const Lw = [r[0] * Lv[0] + u[0] * Lv[1] - f[0] * Lv[2], r[1] * Lv[0] + u[1] * Lv[1] - f[1] * Lv[2], r[2] * Lv[0] + u[2] * Lv[1] - f[2] * Lv[2]];
    const amb = s.amb / 100, aoS = (s.ao || 0) / 100, sr = s.srad | 0, mode = s.mode;
    const C = [GW / 2, GH / 2, GD / 2], R = Math.hypot(GW, GH, GD) / 2, WH = GW * GH;
    const filled = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < GW && y < GH && z < GD && occ[x + GW * y + WH * z] !== 0;
    const bb = vol2.bbox || [0, 0, 0, -1, -1, -1], lo = [bb[0], bb[1], bb[2]], hi = [bb[3] + 1, bb[4] + 1, bb[5] + 1];
    const o = [0, 0, 0], ob = [0, 0, 0], hp = [0, 0, 0], vp = [0, 0, 0], eb = [0, 0, 0], ec = [0, 0, 0], hit = [0, 0, 0, 0], sh = [0, 0, 0, 0], best = [0, 0, 0, 0];
    const needLight = mode === "lit" || mode === "shadow", colorMode = mode === "lit" || mode === "flat" || mode === "tones";
    const L = Math.max(2, s.steps | 0 || 6), quant = (s.steps | 0) > 0 || s.ramp !== "off";
    const ramps = /* @__PURE__ */ new Map();
    const rampOf = (ci) => {
      if (ramps.has(ci)) return ramps.get(ci);
      let base2 = prgb[ci - 1] || mat;
      if ((base2[0] | base2[1] | base2[2]) === 0) base2 = mat;
      let rp = null;
      if (s.ramp === "pal" && ci > 0 && prgb[ci - 1]) {
        const pr = paletteRamp(prgb, ci - 1);
        if (pr) rp = Array.from({ length: L }, (_, i) => pr[Math.round(i / (L - 1) * (pr.length - 1))]);
      }
      if (!rp && s.ramp !== "off") rp = makeRamp(base2, L, s.hue ?? 25);
      if (!rp) {
        const mid = Math.round((L - 1) * 0.65);
        rp = Array.from({ length: L }, (_, i) => {
          const k = Math.min(1.35, (i + 1) / (mid + 1));
          return [Math.min(255, base2[0] * k), Math.min(255, base2[1] * k), Math.min(255, base2[2] * k)];
        });
      }
      ramps.set(ci, rp);
      return rp;
    };
    const midL = Math.round((L - 1) * 0.65);
    const levelOf = (I) => Math.max(0, Math.min(L - 1, Math.round(I * midL + (I > 1 ? (I - 1) * (L - 1 - midL) * 3 : 0))));
    const floorY = vol2.minY;
    const aa = s.aa && cam.type === "free";
    const subs = aa ? [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]] : [[0, 0]];
    let hx0 = W, hy0 = H, hx1 = -1, hy1 = -1;
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
      const pi = py * W + px, q = pi * 4;
      let hits = 0;
      best[3] = Infinity;
      for (let si = 0; si < subs.length; si++) {
        cam.origin(px + subs[si][0], py + subs[si][1], o);
        if (vol2.count && trace(occ, GW, GH, lo, hi, o[0], o[1], o[2], d[0], d[1], d[2], -Infinity, hit)) {
          hits++;
          if (hit[3] < best[3]) {
            best[0] = hit[0];
            best[1] = hit[1];
            best[2] = hit[2];
            best[3] = hit[3];
            ob[0] = o[0];
            ob[1] = o[1];
            ob[2] = o[2];
          }
        }
      }
      if (aa ? hits < 2 : !hits) {
        if (s.floorShadow && vol2.count && (colorMode || mode === "shadow") && d[1] < 0) {
          cam.origin(px, py, o);
          const tg = (floorY - o[1]) / d[1], gx = o[0] + d[0] * tg, gz = o[2] + d[2] * tg;
          if (Math.abs(gx - C[0]) < GW * 0.8 && Math.abs(gz - C[2]) < GD * 0.8 && trace(occ, GW, GH, lo, hi, gx, floorY + 1e-3, gz, Lw[0], Lw[1], Lw[2], 1e-4, sh)) shadowA[pi] = 1;
        }
        continue;
      }
      const idx = best[0], axis = best[1], sg = best[2], t = best[3];
      const vx = idx % GW, vy = (idx / GW | 0) % GH, vz = idx / WH | 0;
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
      const hx = ob[0] + d[0] * t, hy = ob[1] + d[1] * t, hz = ob[2] + d[2] * t;
      depth[pi] = (hx - C[0]) * -dn[0] + (hy - C[1]) * -dn[1] + (hz - C[2]) * -dn[2];
      if (px < hx0) hx0 = px;
      if (px > hx1) hx1 = px;
      if (py < hy0) hy0 = py;
      if (py > hy1) hy1 = py;
      hitI[pi] = idx;
      face[pi] = axis * 2 + (sg > 0 ? 1 : 0);
      pidB[pi] = pid[idx];
      let aoF = 1;
      if (aoS > 0 || mode === "ao") {
        const qx = vx + fnx, qy = vy + fny, qz = vz + fnz, b = axis === 0 ? 1 : 0, c = axis === 2 ? 1 : 2;
        hp[0] = hx;
        hp[1] = hy;
        hp[2] = hz;
        vp[0] = vx;
        vp[1] = vy;
        vp[2] = vz;
        const fb = Math.min(1, Math.max(0, hp[b] - vp[b])), fc = Math.min(1, Math.max(0, hp[c] - vp[c]));
        let acc = 0;
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
          eb[0] = eb[1] = eb[2] = 0;
          ec[0] = ec[1] = ec[2] = 0;
          eb[b] = 2 * i - 1;
          ec[c] = 2 * j - 1;
          const s1 = filled(qx + eb[0], qy + eb[1], qz + eb[2]), s2 = filled(qx + ec[0], qy + ec[1], qz + ec[2]), cr = filled(qx + eb[0] + ec[0], qy + eb[1] + ec[1], qz + eb[2] + ec[2]);
          acc += (s1 && s2 ? 0 : (3 - s1 - s2 - cr) / 3) * (i ? fb : 1 - fb) * (j ? fc : 1 - fc);
        }
        aoF = 1 - (mode === "ao" ? 1 : aoS) * (1 - acc);
      }
      const vnx = nx * r[0] + ny * r[1] + nz * r[2], vny = nx * u[0] + ny * u[1] + nz * u[2], vnz = -(nx * f[0] + ny * f[1] + nz * f[2]);
      const ci = axis === 0 ? cx[idx] : axis === 1 ? cy[idx] : cz[idx], cidx = ci || occ[idx];
      if (wantBuf) {
        nrmB[pi * 3] = vnx;
        nrmB[pi * 3 + 1] = vny;
        nrmB[pi * 3 + 2] = vnz;
        let c0 = prgb[cidx - 1] || mat;
        if ((c0[0] | c0[1] | c0[2]) === 0) c0 = mat;
        albB[pi * 3] = c0[0];
        albB[pi * 3 + 1] = c0[1];
        albB[pi * 3 + 2] = c0[2];
      }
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
        let I = 1, lit = 1;
        if (needLight) {
          let dif = Math.max(0, nx * Lw[0] + ny * Lw[1] + nz * Lw[2]);
          if (s.shadow && dif > 0 && trace(occ, GW, GH, lo, hi, hx + fnx * 1e-3, hy + fny * 1e-3, hz + fnz * 1e-3, Lw[0], Lw[1], Lw[2], 1e-4, sh)) {
            dif = 0;
            lit = 0;
          }
          if (fnx * Lw[0] + fny * Lw[1] + fnz * Lw[2] <= 0) lit = 0;
          I = (amb + (1 - amb) * dif) * aoF * 1.15;
        } else if (mode === "tones") I = (vny > 0.5 ? 1.12 : vnx < 0 ? 0.86 : 0.62) * aoF;
        else I = aoF;
        if (mode === "shadow") {
          R8 = G8 = B8 = 0;
          A8 = lit ? 0 : 140;
        } else if (quant) {
          if (s.dither) I += (BAYER[(py & 3) * 4 + (px & 3)] / 16 - 0.5 + 1 / 32) / L;
          const lv = levelOf(I);
          lvlB[pi] = lv;
          matB[pi] = cidx;
          const c = rampOf(cidx)[lv];
          R8 = c[0];
          G8 = c[1];
          B8 = c[2];
        } else {
          let c = prgb[cidx - 1] || mat;
          if ((c[0] | c[1] | c[2]) === 0) c = mat;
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
    const isHit = (i) => hitI[i] >= 0;
    const NB = new Int32Array(4), nb4 = (x, y) => {
      NB[0] = x > 0 ? y * W + x - 1 : -1;
      NB[1] = x < W - 1 ? y * W + x + 1 : -1;
      NB[2] = y > 0 ? (y - 1) * W + x : -1;
      NB[3] = y < H - 1 ? (y + 1) * W + x : -1;
      return NB;
    };
    const X0 = Math.max(0, hx0 - 1), X1 = Math.min(W - 1, hx1 + 1), Y0 = Math.max(0, hy0 - 1), Y1 = Math.min(H - 1, hy1 + 1);
    const paint = (i) => {
      const c = rampOf(matB[i])[lvlB[i]];
      rgba[i * 4] = c[0];
      rgba[i * 4 + 1] = c[1];
      rgba[i * 4 + 2] = c[2];
    };
    if (s.cleanup) {
      const h0 = hitI.slice();
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        const i = y * W + x, on = Array.from(nb4(x, y)).filter((j) => j >= 0 && h0[j] >= 0);
        if (h0[i] >= 0 && on.length <= 1) {
          hitI[i] = -1;
          depth[i] = NaN;
          lvlB[i] = -1;
          rgba[i * 4 + 3] = 0;
        } else if (h0[i] < 0 && on.length >= 3) {
          const j = on[0];
          hitI[i] = h0[j];
          depth[i] = depth[j];
          face[i] = face[j];
          pidB[i] = pidB[j];
          lvlB[i] = lvlB[j];
          matB[i] = matB[j];
          for (let k = 0; k < 4; k++) rgba[i * 4 + k] = rgba[j * 4 + k];
        }
      }
    }
    if (colorMode && quant && s.rim) {
      for (let y = Math.max(1, Y0); y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        const i = y * W + x;
        if (lvlB[i] < 0 || face[i] >> 1 !== 1 || isHit(i - W)) continue;
        lvlB[i] = Math.min(L - 1, lvlB[i] + 1);
        paint(i);
      }
    }
    if (colorMode && s.inner) {
      const src = rgba.slice(), lv0 = lvlB.slice(), thr = 1.5;
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        const i = y * W + x;
        if (!isHit(i)) continue;
        for (const j of nb4(x, y)) {
          if (j < 0 || !isHit(j)) continue;
          if (depth[j] - depth[i] > thr || pidB[j] !== pidB[i] && depth[j] > depth[i]) {
            if (quant && lv0[i] >= 0) {
              lvlB[i] = Math.max(0, lv0[i] - 2);
              paint(i);
            } else {
              rgba[i * 4] = src[i * 4] * 0.55;
              rgba[i * 4 + 1] = src[i * 4 + 1] * 0.55;
              rgba[i * 4 + 2] = src[i * 4 + 2] * 0.55;
            }
            break;
          }
        }
      }
    }
    if (colorMode && quant && s.clean) {
      const m = Math.max(2, s.cleanMin | 0);
      for (let pass = 0; pass < 2; pass++) {
        const seen = new Uint8Array(n), stack = [], cl = [];
        for (let yy = Y0; yy <= Y1; yy++) for (let i0 = yy * W + X0; i0 <= yy * W + X1; i0++) {
          if (seen[i0] || lvlB[i0] < 0) continue;
          cl.length = 0;
          stack.push(i0);
          seen[i0] = 1;
          while (stack.length) {
            const i = stack.pop();
            cl.push(i);
            const x = i % W, y = i / W | 0;
            for (const j of nb4(x, y)) if (j >= 0 && !seen[j] && lvlB[j] === lvlB[i0] && matB[j] === matB[i0]) {
              seen[j] = 1;
              stack.push(j);
            }
          }
          if (cl.length >= m) continue;
          const votes = /* @__PURE__ */ new Map();
          for (const i of cl) {
            const x = i % W, y = i / W | 0;
            for (const j of nb4(x, y)) if (j >= 0 && lvlB[j] >= 0 && matB[j] === matB[i0] && lvlB[j] !== lvlB[i0]) votes.set(lvlB[j], (votes.get(lvlB[j]) || 0) + 1);
          }
          if (!votes.size) continue;
          let bl = -1, bv = -1;
          for (const [lv, v] of votes) if (v > bv || v === bv && Math.abs(lv - lvlB[i0]) < Math.abs(bl - lvlB[i0])) {
            bl = lv;
            bv = v;
          }
          for (const i of cl) {
            lvlB[i] = bl;
            paint(i);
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
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        const i = y * W + x;
        if (isHit(i)) continue;
        let j = -1;
        for (const k of nb4(x, y)) if (k >= 0 && isHit(k)) {
          j = k;
          break;
        }
        if (j < 0) continue;
        let c;
        if (s.outline === "solid") c = oc;
        else if (s.outline === "ramp" && quant && lvlB[j] >= 0) c = rampOf(matB[j])[0].map((v) => v * 0.8);
        else c = [src[j * 4] * 0.42, src[j * 4 + 1] * 0.42, src[j * 4 + 2] * 0.42];
        rgba[i * 4] = c[0];
        rgba[i * 4 + 1] = c[1];
        rgba[i * 4 + 2] = c[2];
        rgba[i * 4 + 3] = 255;
      }
    }
    if (colorMode && s.snapPal) for (let i = 0; i < n; i++) {
      if (rgba[i * 4 + 3] !== 255) continue;
      const c = prgb[nearestColor(prgb, rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]) - 1];
      rgba[i * 4] = c[0];
      rgba[i * 4 + 1] = c[1];
      rgba[i * 4 + 2] = c[2];
    }
    return { W, H, rgba, depth, hitI, face, pid: pidB, lvl: lvlB, mat: matB, nrm: nrmB, alb: albB };
  }
  function relight(buf, W, H, light, amb = 0.25, out) {
    const { nrm, alb, hitI } = buf, o = out || new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, q = i * 4;
      if (hitI[i] < 0) {
        o[q + 3] = 0;
        continue;
      }
      let lx = light[0] - x, ly = -(light[1] - y), lz = light[2];
      const l = Math.hypot(lx, ly, lz) || 1;
      lx /= l;
      ly /= l;
      lz /= l;
      const dif = Math.max(0, nrm[i * 3] * lx + nrm[i * 3 + 1] * ly + nrm[i * 3 + 2] * lz), att = 1 / (1 + (l / (light[3] || 120)) ** 2), I = amb + (1 - amb) * dif * att * 1.6;
      o[q] = alb[i * 3] * I;
      o[q + 1] = alb[i * 3 + 1] * I;
      o[q + 2] = alb[i * 3 + 2] * I;
      o[q + 3] = 255;
    }
    return o;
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
      version: 3,
      W: p.W,
      H: p.H,
      D: p.D,
      palette: p.palette,
      fps: p.fps,
      sym: !!p.sym,
      loop: p.loop !== false,
      ease: p.ease || "smooth",
      parts: p.parts.map((m) => JSON.parse(JSON.stringify(m))),
      frames: p.frames.map((f) => ({
        data: Object.fromEntries(Object.entries(f.data).map(([id, d]) => [id, {
          off: d.off,
          rot: d.rot || [0, 0, 0],
          key: d.key !== false,
          col: Object.fromEntries(VIEWS.map((q) => [q, packA(d.col[q])])),
          ins: Object.fromEntries(VIEWS.map((q) => [q, packA(d.ins[q])]))
        }])),
        edits: [...f.edits]
      })),
      ...extra
    };
  }
  var okHex = (c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);
  var num = (v, d, lo, hi) => {
    v = +v;
    return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d;
  };
  var okDim = (v) => (v | 0) >= 8 && (v | 0) <= MAXD && (v | 0) % 2 === 0;
  function parseProject(o) {
    if (!o || o.format !== "trivid") throw new Error("Это не проект Тривида");
    const W = o.W ?? o.N, H = o.H ?? o.N, D = o.D ?? o.N;
    if (!okDim(W) || !okDim(H) || !okDim(D)) throw new Error("Неверный размер сетки");
    const dims2 = { W: W | 0, H: H | 0, D: D | 0 };
    const palette = Array.isArray(o.palette) && o.palette.length ? o.palette.slice(0, 64).map((c) => okHex(c) ? c.toLowerCase() : "#000000") : DEFAULT_PALETTE.slice();
    const base2 = { ...dims2, palette, fps: Math.max(1, Math.min(60, o.fps | 0 || 8)), sym: !!o.sym, loop: o.loop !== false, ease: o.ease === "linear" ? "linear" : "smooth" };
    if (o.version === 1 || !o.version) {
      const meta = defaultMeta(dims2, { name: "Основа" }), d = partData(dims2), N = dims2.W;
      for (const q of VIEWS) {
        const s = String(o.views?.[q] || "");
        for (let i = 0; i < N * N; i++) d.col[q][i] = parseInt(s[i] || "0", 16) || 0;
      }
      return { project: { ...base2, parts: [meta], frames: [{ data: { [meta.id]: d }, edits: /* @__PURE__ */ new Map() }] }, view: o.view };
    }
    const parts = (o.parts || []).map((m) => {
      const dm = defaultMeta(dims2, { id: String(m.id), name: String(m.name || "Часть").slice(0, 60) });
      dm.mode = m.mode === "sub" ? "sub" : "add";
      dm.kind = KINDS.includes(m.kind) ? m.kind : "views";
      dm.visible = m.visible !== false;
      dm.locked = !!m.locked;
      dm.mirror = !!m.mirror;
      dm.rot90 = (m.rot90 | 0) & 3;
      dm.bevel = Math.max(0, Math.min(8, m.bevel | 0));
      if (m.rep) dm.rep = { n: Math.max(1, Math.min(64, m.rep.n | 0 || 1)), step: (m.rep.step || [0, 0, 0]).slice(0, 3).map((v) => num(v, 0, -MAXD, MAXD) | 0) };
      if (m.pivot) dm.pivot = m.pivot.slice(0, 3).map((v, i) => num(v, dm.pivot[i], -MAXD, 2 * MAXD));
      if (m.ext) dm.ext = { view: VIEWS.includes(m.ext.view) ? m.ext.view : "front", from: num(m.ext.from, 0, 0, MAXD) | 0, to: num(m.ext.to, 0, 0, MAXD) | 0 };
      if (m.prim) dm.prim = { type: PRIMS.includes(m.prim.type) ? m.prim.type : "box", size: (m.prim.size || []).slice(0, 3).map((v, i) => num(v, dm.prim.size[i], 1, MAXD)), pos: (m.prim.pos || []).slice(0, 3).map((v, i) => num(v, dm.prim.pos[i], -MAXD, 2 * MAXD)), c: Math.max(1, Math.min(palette.length, m.prim.c | 0 || 1)) };
      return dm;
    });
    if (!parts.length) throw new Error("В проекте нет частей");
    const frames = (o.frames || []).map((f) => {
      const data = {};
      for (const m of parts) {
        const s = f.data?.[m.id], d = partData(dims2);
        if (s) {
          d.off = Array.isArray(s.off) ? s.off.slice(0, 3).map((v) => num(v, 0, -MAXD, MAXD) | 0) : [0, 0, 0];
          d.rot = Array.isArray(s.rot) ? s.rot.slice(0, 3).map((v) => num(v, 0, -720, 720)) : [0, 0, 0];
          d.key = s.key !== false;
          for (const q of VIEWS) {
            const [a, b] = viewSize(dims2, q);
            d.col[q] = unpackA(s.col?.[q], a * b);
            d.ins[q] = unpackA(s.ins?.[q], a * b);
          }
          for (const q of VIEWS) for (let i = 0; i < d.col[q].length; i++) if (d.col[q][i] > palette.length) d.col[q][i] = 1;
        }
        data[m.id] = d;
      }
      const edits = /* @__PURE__ */ new Map(), M = dims2.W * dims2.H * dims2.D;
      for (const e of Array.isArray(f.edits) ? f.edits : []) {
        const i = e[0] | 0, v = e[1] | 0;
        if (i >= 0 && i < M && v >= 0 && v <= palette.length) edits.set(i, v);
      }
      return { data, edits };
    });
    if (!frames.length) throw new Error("В проекте нет кадров");
    return { project: { ...base2, parts, frames }, view: o.view };
  }
  var org = ({ W, D }) => ({ top: [0, 0], front: [0, D], side: [W, D] });
  function layoutRGBA(dims2, d, palette) {
    const { W, H, D } = dims2, w = W + D, h = D + H, px = new Uint8ClampedArray(w * h * 4), prgb = palette.map(hex2rgb), O = org(dims2);
    for (let y = 0; y < D; y++) for (let x = W; x < w; x++) {
      const i = (y * w + x) * 4;
      px[i] = 255;
      px[i + 2] = 255;
      px[i + 3] = 255;
    }
    for (const q of VIEWS) {
      const [ox, oy] = O[q], [vw, vh] = viewSize(dims2, q);
      for (let y = 0; y < vh; y++) for (let x = 0; x < vw; x++) {
        const v = d.col[q][y * vw + x];
        if (!v) continue;
        const c = prgb[v - 1], i = ((oy + y) * w + ox + x) * 4;
        px[i] = c[0];
        px[i + 1] = c[1];
        px[i + 2] = c[2];
        px[i + 3] = 255;
      }
    }
    return { w, h, data: px };
  }
  function layoutFromRGBA(img, palette, dims2) {
    let g = dims2 && img.w === dims2.W + dims2.D && img.h === dims2.D + dims2.H ? dims2 : null;
    if (!g) {
      if (img.w !== img.h || img.w % 2) throw new Error("Размер чертежа не подходит к сетке: нужен (W+D)×(D+H) или квадрат 2N×2N");
      const N = img.w / 2;
      g = { W: N, H: N, D: N };
    }
    const col = emptyViews(g), prgb = palette.map(hex2rgb), A = img.data, O = org(g);
    for (const q of VIEWS) {
      const [ox, oy] = O[q], [vw, vh] = viewSize(g, q);
      for (let y = 0; y < vh; y++) for (let x = 0; x < vw; x++) {
        const i = ((oy + y) * img.w + ox + x) * 4;
        if (A[i + 3] < 128) continue;
        if (A[i] === 255 && A[i + 1] === 0 && A[i + 2] === 255) continue;
        col[q][y * vw + x] = nearestColor(prgb, A[i], A[i + 1], A[i + 2]);
      }
    }
    return { dims: g, col };
  }
  function silhouetteFromRGBA(img, vw, vh, palette, opts = {}) {
    const out = new Uint8Array(vw * vh), prgb = palette.map(hex2rgb), A = img.data;
    let hasAlpha = false;
    for (let i = 3; i < A.length; i += 4) if (A[i] < 250) {
      hasAlpha = true;
      break;
    }
    const s = Math.min(vw / img.w, vh / img.h), ox = Math.floor((vw - img.w * s) / 2), oy = Math.floor(vh - img.h * s);
    for (let y = 0; y < vh; y++) for (let x = 0; x < vw; x++) {
      const sx = Math.floor((x - ox + 0.5) / s), sy = Math.floor((y - oy + 0.5) / s);
      if (sx < 0 || sy < 0 || sx >= img.w || sy >= img.h) continue;
      const i = (sy * img.w + sx) * 4, lum = 0.3 * A[i] + 0.59 * A[i + 1] + 0.11 * A[i + 2];
      if (hasAlpha ? A[i + 3] < 128 : lum > (opts.threshold ?? 200)) continue;
      out[y * vw + x] = opts.color ? opts.color : nearestColor(prgb, A[i], A[i + 1], A[i + 2]);
    }
    return out;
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
  function unzip(u8) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), out = [];
    let i = 0;
    while (i + 30 <= u8.length && dv.getUint32(i, true) === 67324752) {
      const method = dv.getUint16(i + 8, true), size = dv.getUint32(i + 18, true), nl = dv.getUint16(i + 26, true), xl = dv.getUint16(i + 28, true);
      const name = new TextDecoder().decode(u8.subarray(i + 30, i + 30 + nl)), s = i + 30 + nl + xl;
      out.push({ name, method, data: u8.subarray(s, s + size) });
      i = s + size;
    }
    return out;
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
    const { W, H, D, occ } = vol2, xyzi = [];
    for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = occ[x + W * (y + H * z)];
      if (v) xyzi.push(x, D - 1 - z, y, Math.min(255, v));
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
    const kids = concat([chunk("SIZE", u32(W, D, H)), chunk("XYZI", concat([u32(xyzi.length / 4), Uint8Array.from(xyzi)])), chunk("RGBA", rgba)]);
    const main = new DataView(new ArrayBuffer(12));
    "MAIN".split("").forEach((c, i) => main.setUint8(i, c.charCodeAt(0)));
    main.setUint32(8, kids.length, true);
    const hdr = new DataView(new ArrayBuffer(8));
    "VOX ".split("").forEach((c, i) => hdr.setUint8(i, c.charCodeAt(0)));
    hdr.setUint32(4, 150, true);
    return concat([new Uint8Array(hdr.buffer), new Uint8Array(main.buffer), kids]);
  }
  function voxRead(u8, palette) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    if (String.fromCharCode(...u8.subarray(0, 4)) !== "VOX ") throw new Error("Это не файл .vox");
    let sx = 0, sy = 0, sz = 0, pts = null, pal = null;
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
    walk(8, u8.length);
    if (!pts) throw new Error("В .vox нет вокселей");
    const even = (v) => Math.min(MAXD, Math.max(8, v + v % 2));
    const g = { W: even(sx), H: even(sz), D: even(sy) }, { W, H, D } = g;
    const prgb = palette.map(hex2rgb), col = emptyViews(g), occ = new Uint8Array(W * H * D), cm = new Uint8Array(W * H * D);
    for (let j = 0; j < pts.length; j += 4) {
      const X = pts[j], Z = D - 1 - pts[j + 1], Y = pts[j + 2];
      if (X >= W || Y >= H || Z < 0 || Z >= D) continue;
      const ci = pts[j + 3], c = pal ? [pal[(ci - 1) * 4], pal[(ci - 1) * 4 + 1], pal[(ci - 1) * 4 + 2]] : [180, 180, 180];
      const k = X + W * (Y + H * Z);
      occ[k] = 1;
      cm[k] = nearestColor(prgb, c[0], c[1], c[2]);
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let z = D - 1; z >= 0; z--) {
      const k = x + W * (y + H * z);
      if (occ[k]) {
        col.front[(H - 1 - y) * W + x] = cm[k];
        break;
      }
    }
    for (let y = 0; y < H; y++) for (let z = 0; z < D; z++) for (let x = W - 1; x >= 0; x--) {
      const k = x + W * (y + H * z);
      if (occ[k]) {
        col.side[(H - 1 - y) * D + D - 1 - z] = cm[k];
        break;
      }
    }
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) for (let y = H - 1; y >= 0; y--) {
      const k = x + W * (y + H * z);
      if (occ[k]) {
        col.top[z * W + x] = cm[k];
        break;
      }
    }
    return { dims: g, col, count: pts.length / 4 };
  }
  function greedyMesh(vol2) {
    const { W, H, D, occ, cx, cy, cz } = vol2, G = [W, H, D], quads = [], at = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= D ? 0 : occ[x + W * (y + H * z)];
    const colAt = (a, x, y, z) => {
      const i = x + W * (y + H * z);
      return (a === 0 ? cx : a === 1 ? cy : cz)[i] || occ[i];
    };
    for (let a = 0; a < 3; a++) {
      const b = (a + 1) % 3, c = (a + 2) % 3, NB = G[b], NC = G[c];
      for (const sgn of [1, -1]) {
        for (let s = 0; s < G[a]; s++) {
          const mask = new Int32Array(NB * NC);
          for (let j = 0; j < NC; j++) for (let i = 0; i < NB; i++) {
            const p = [0, 0, 0];
            p[a] = s;
            p[b] = i;
            p[c] = j;
            if (!at(p[0], p[1], p[2])) continue;
            const q = p.slice();
            q[a] += sgn;
            if (at(q[0], q[1], q[2])) continue;
            mask[j * NB + i] = colAt(a, p[0], p[1], p[2]);
          }
          for (let j = 0; j < NC; j++) for (let i = 0; i < NB; ) {
            const m = mask[j * NB + i];
            if (!m) {
              i++;
              continue;
            }
            let w = 1;
            while (i + w < NB && mask[j * NB + i + w] === m) w++;
            let h = 1;
            outer: for (; j + h < NC; h++) for (let k = 0; k < w; k++) if (mask[(j + h) * NB + i + k] !== m) break outer;
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) mask[(j + y) * NB + i + x] = 0;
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
    const quads = greedyMesh(vol2), prgb = palette.map(hex2rgb), hx = vol2.W / 2, hz = vol2.D / 2;
    const v = [], n = [], f = ["# Тривид: сетка из вокселей, цвет в строках v (x y z r g b)", "o trivid"];
    quads.forEach((q, k) => {
      const c = prgb[q.c - 1] || [200, 200, 200];
      for (const p of q.p) v.push(`v ${p[0] - hx} ${p[1]} ${p[2] - hz} ${(c[0] / 255).toFixed(3)} ${(c[1] / 255).toFixed(3)} ${(c[2] / 255).toFixed(3)}`);
      n.push(`vn ${q.n[0]} ${q.n[1]} ${q.n[2]}`);
      const b = k * 4 + 1;
      f.push(`f ${b}//${k + 1} ${b + 1}//${k + 1} ${b + 2}//${k + 1} ${b + 3}//${k + 1}`);
    });
    return [f[0], f[1], ...v, ...n, ...f.slice(2)].join("\n") + "\n";
  }
  function gltfWrite(vol2, palette) {
    const quads = greedyMesh(vol2), prgb = palette.map(hex2rgb), N = Math.max(vol2.W, vol2.H, vol2.D), hx = vol2.W / 2, hz = vol2.D / 2;
    const nv = quads.length * 4, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 4), idx = new Uint32Array(quads.length * 6);
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    const lin = (v) => {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    quads.forEach((q, k) => {
      const c = prgb[q.c - 1] || [200, 200, 200];
      q.p.forEach((p, j) => {
        const v = k * 4 + j, P = [(p[0] - hx) / N, p[1] / N, (p[2] - hz) / N];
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
  function sheetCell(layout, d, a, w, h, pad = 0) {
    const [c, r] = layout === "dirCols" ? [d, a] : [a, d];
    return { x: pad + c * (w + pad), y: pad + r * (h + pad), w, h };
  }
  function sheetSize(layout, dirs, frames, w, h, pad = 0) {
    const [cols, rows] = layout === "dirCols" ? [dirs, frames] : [frames, dirs];
    return { w: pad + cols * (w + pad), h: pad + rows * (h + pad) };
  }
  function sheetJSON({ image, w, h, dirs, frames, fps, pivot, angles, layout = "dirRows", pad = 0 }) {
    const fr = [];
    for (let d = 0; d < dirs; d++) for (let a = 0; a < frames; a++) {
      const c = sheetCell(layout, d, a, w, h, pad);
      fr.push({ filename: `dir${d}_f${a}`, frame: c, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w, h }, sourceSize: { w, h }, duration: Math.round(1e3 / fps) });
    }
    const sz = sheetSize(layout, dirs, frames, w, h, pad);
    return JSON.stringify({
      frames: fr,
      meta: {
        app: "Trivid",
        version: "3",
        image,
        format: "RGBA8888",
        size: sz,
        scale: "1",
        layout,
        padding: pad,
        frameTags: Array.from({ length: dirs }, (_, d) => ({ name: `dir${d}_${angles[d]}deg`, from: d * frames, to: d * frames + frames - 1, direction: "forward" })),
        pivot: { x: pivot[0], y: pivot[1] }
      }
    }, null, 1);
  }
  function godotSpriteFrames({ texPath, normalPath, w, h, dirs, frames, fps, angles, layout = "dirRows", pad = 0 }) {
    const ext = [`[ext_resource type="Texture2D" path="${texPath}" id="1_diffuse"]`];
    if (normalPath) ext.push(`[ext_resource type="Texture2D" path="${normalPath}" id="2_normal"]`);
    const subs = [];
    let atlasRef = 'ExtResource("1_diffuse")';
    if (normalPath) {
      subs.push('[sub_resource type="CanvasTexture" id="CanvasTexture_trivid"]\ndiffuse_texture = ExtResource("1_diffuse")\nnormal_texture = ExtResource("2_normal")\ntexture_filter = 1');
      atlasRef = 'SubResource("CanvasTexture_trivid")';
    }
    const anims = [];
    for (let d = 0; d < dirs; d++) {
      const fl = [];
      for (let a = 0; a < frames; a++) {
        const id = `AtlasTexture_d${d}f${a}`, c = sheetCell(layout, d, a, w, h, pad);
        subs.push(`[sub_resource type="AtlasTexture" id="${id}"]
atlas = ${atlasRef}
region = Rect2(${c.x}, ${c.y}, ${c.w}, ${c.h})`);
        fl.push(`{
"duration": 1.0,
"texture": SubResource("${id}")
}`);
      }
      anims.push(`{
"frames": [${fl.join(", ")}],
"loop": true,
"name": &"dir${d}_${angles[d]}",
"speed": ${Number(fps).toFixed(1)}
}`);
    }
    return `[gd_resource type="SpriteFrames" load_steps=${ext.length + subs.length + 1} format=3]

${ext.join("\n")}

${subs.join("\n\n")}

[resource]
animations = [${anims.join(", ")}]
`;
  }
  function riffChunks(u8) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), out = [];
    if (String.fromCharCode(...u8.subarray(0, 4)) !== "RIFF" || String.fromCharCode(...u8.subarray(8, 12)) !== "WEBP") throw new Error("Не WebP");
    for (let i = 12; i + 8 <= u8.length; ) {
      const id = String.fromCharCode(...u8.subarray(i, i + 4)), n = dv.getUint32(i + 4, true);
      out.push({ id, data: u8.subarray(i + 8, i + 8 + n) });
      i += 8 + n + (n & 1);
    }
    return out;
  }
  var chunkBytes = (id, data) => {
    const pad = data.length & 1, b = new Uint8Array(8 + data.length + pad), dv = new DataView(b.buffer);
    for (let i = 0; i < 4; i++) b[i] = id.charCodeAt(i);
    dv.setUint32(4, data.length, true);
    b.set(data, 8);
    return b;
  };
  var u24 = (v) => [v & 255, v >> 8 & 255, v >> 16 & 255];
  function webpAnimate(frames, w, h, durationMs = 100, loop = 0) {
    const anmf = frames.map((f) => {
      const ch = riffChunks(f).filter((c) => c.id === "ALPH" || c.id === "VP8 " || c.id === "VP8L");
      const head = Uint8Array.from([...u24(0), ...u24(0), ...u24(w - 1), ...u24(h - 1), ...u24(durationMs), 3]);
      return chunkBytes("ANMF", concat([head, ...ch.map((c) => chunkBytes(c.id, c.data))]));
    });
    const vp8x = chunkBytes("VP8X", Uint8Array.from([18, 0, 0, 0, ...u24(w - 1), ...u24(h - 1)]));
    const anim = chunkBytes("ANIM", Uint8Array.from([0, 0, 0, 0, loop & 255, loop >> 8]));
    const body = concat([enc("WEBP"), vp8x, anim, ...anmf]), hdr = new Uint8Array(8), dv = new DataView(hdr.buffer);
    hdr.set(enc("RIFF"));
    dv.setUint32(4, body.length, true);
    return concat([hdr, body]);
  }
  async function asepriteRead(u8, inflate) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    if (dv.getUint16(4, true) !== 42464) throw new Error("Это не файл .aseprite");
    const nf = dv.getUint16(6, true), w = dv.getUint16(8, true), h = dv.getUint16(10, true), depth = dv.getUint16(12, true), tr = u8[28];
    const layers = [], frames = [];
    let pal = [], off2 = 128;
    const str = (p) => {
      const n = dv.getUint16(p, true);
      return { s: new TextDecoder().decode(u8.subarray(p + 2, p + 2 + n)), end: p + 2 + n };
    };
    for (let fi = 0; fi < nf; fi++) {
      const fsize = dv.getUint32(off2, true), old = dv.getUint16(off2 + 6, true), dur = dv.getUint16(off2 + 8, true), nn = dv.getUint32(off2 + 12, true);
      const nch = nn || old, frame2 = { duration: dur, images: /* @__PURE__ */ new Map() };
      let p = off2 + 16;
      for (let c = 0; c < nch; c++) {
        const csize = dv.getUint32(p, true), type = dv.getUint16(p + 4, true), d0 = p + 6;
        if (type === 8196) {
          const flags = dv.getUint16(d0, true), lt = dv.getUint16(d0 + 2, true), name = str(d0 + 16).s;
          layers.push({ name, visible: !!(flags & 1), group: lt === 1 });
        } else if (type === 8217) {
          const from = dv.getUint32(d0 + 4, true), to = dv.getUint32(d0 + 8, true);
          let q = d0 + 20;
          for (let k = from; k <= to; k++) {
            const fl = dv.getUint16(q, true);
            pal[k] = [u8[q + 2], u8[q + 3], u8[q + 4], u8[q + 5]];
            q += 6;
            if (fl & 1) q = str(q).end;
          }
        } else if (type === 8197) {
          const li = dv.getUint16(d0, true), x = dv.getInt16(d0 + 2, true), y = dv.getInt16(d0 + 4, true), ct = dv.getUint16(d0 + 7, true), q = d0 + 16;
          let cw = 0, ch = 0, px = null;
          if (ct === 1) {
            const src = frames[dv.getUint16(q, true)];
            if (src && src.images.has(li)) frame2.images.set(li, src.images.get(li));
          } else if (ct === 0 || ct === 2) {
            cw = dv.getUint16(q, true);
            ch = dv.getUint16(q + 2, true);
            const data = u8.subarray(q + 4, p + csize);
            px = ct === 2 ? await inflate(data) : data;
            const img = new Uint8ClampedArray(w * h * 4), bpp = depth / 8;
            for (let yy = 0; yy < ch; yy++) for (let xx = 0; xx < cw; xx++) {
              const X = x + xx, Y = y + yy;
              if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
              const s = (yy * cw + xx) * bpp, o = (Y * w + X) * 4;
              if (depth === 32) {
                img[o] = px[s];
                img[o + 1] = px[s + 1];
                img[o + 2] = px[s + 2];
                img[o + 3] = px[s + 3];
              } else if (depth === 16) {
                img[o] = img[o + 1] = img[o + 2] = px[s];
                img[o + 3] = px[s + 1];
              } else {
                const k = px[s];
                if (k === tr) continue;
                const c2 = pal[k] || [0, 0, 0, 255];
                img[o] = c2[0];
                img[o + 1] = c2[1];
                img[o + 2] = c2[2];
                img[o + 3] = c2[3];
              }
            }
            frame2.images.set(li, img);
          }
        }
        p += csize;
      }
      frames.push(frame2);
      off2 += fsize;
    }
    return { w, h, layers, frames };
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
  var TRANSLIT = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya" };
  function latinName(s) {
    const t = [...String(s).toLowerCase()].map((c) => TRANSLIT[c] ?? c).join("").normalize("NFKD");
    return t.replace(/[^a-z0-9_-]+/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "") || "sprite";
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
  var NAMES = { front: "Спереди", side: "Сбоку", top: "Сверху" };
  var ACC = "#ef6a4c";
  function createEditor({ canvas, sheet, S: S2, hooks }) {
    const ctx = canvas.getContext("2d");
    const bgC = {}, fgC = {}, onC = {};
    for (const q of VIEWS) {
      bgC[q] = document.createElement("canvas");
      fgC[q] = document.createElement("canvas");
      onC[q] = document.createElement("canvas");
    }
    let s = 8, ox = 0, oy = 0, fitted = false, dpr = 1, L = null;
    let hover = null, drag = null, overlay = null, pan = null, spaceDown = false, lasso = null, orbit = null;
    const pointers = /* @__PURE__ */ new Map();
    let pinch = null, penSeen = false;
    const dims2 = () => ({ W: S2.proj.W, H: S2.proj.H, D: S2.proj.D });
    const vs = (q) => viewSize(dims2(), q);
    const G = () => 34 * dpr;
    function layout() {
      const { W, H, D } = dims2();
      if (S2.layout === "big") {
        const q = S2.bigView || "front", [qw, qh] = vs(q), others = VIEWS.filter((v) => v !== q), views = { [q]: { ux: 0, uy: 0, gx: 0, gy: 0, k: 2 } };
        let y = 0, mw = 0;
        others.forEach((o, i) => {
          const [w, h] = vs(o);
          views[o] = { ux: 2 * qw, uy: y, gx: 1, gy: i, k: 1 };
          y += h;
          mw = Math.max(mw, w);
        });
        return { w: 2 * qw + mw, h: Math.max(2 * qh, y), gw: 1, gh: 1, views, three: null };
      }
      return { w: W + D, h: D + H, gw: 1, gh: 1, views: { top: { ux: 0, uy: 0, gx: 0, gy: 0, k: 1 }, front: { ux: 0, uy: D, gx: 0, gy: 1, k: 1 }, side: { ux: W, uy: D, gx: 1, gy: 1, k: 1 } }, three: { ux: W, uy: 0, gx: 1, gy: 0, w: D, h: D } };
    }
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
      if (!fitted) fit();
    }
    function fit() {
      L = layout();
      const W = canvas.width, H = canvas.height, padL = 30 * dpr, padR = 12 * dpr, padT = 24 * dpr, padB = 22 * dpr, g = G();
      s = Math.max(1, Math.floor(Math.min((W - padL - padR - L.gw * g) / L.w, (H - padT - padB - L.gh * g) / L.h)));
      ox = Math.round(padL + (W - padL - padR - L.w * s - L.gw * g) / 2);
      oy = Math.round(padT + (H - padT - padB - L.h * s - L.gh * g) / 2);
      fitted = true;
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
    const R = (q) => {
      const v = L.views[q], [w, h] = vs(q), c = s * v.k;
      return { x: ox + v.ux * s + v.gx * G(), y: oy + v.uy * s + v.gy * G(), c, w, h };
    };
    const R3 = () => {
      const t = L.three;
      return { x: ox + t.ux * s + t.gx * G(), y: oy + t.uy * s + t.gy * G(), w: t.w * s, h: t.h * s };
    };
    const cellRect = (q, x, y) => {
      const r = R(q);
      return [r.x + x * r.c, r.y + y * r.c, r.c];
    };
    function hit(e) {
      const b = canvas.getBoundingClientRect(), X = (e.clientX - b.left) * dpr, Y = (e.clientY - b.top) * dpr;
      for (const q of VIEWS) {
        const r = R(q), fx = (X - r.x) / r.c, fy = (Y - r.y) / r.c;
        if (fx >= 0 && fy >= 0 && fx < r.w && fy < r.h) return { q, x: Math.floor(fx), y: Math.floor(fy), fx, fy };
      }
      if (L.three) {
        const t = R3();
        if (X >= t.x && Y >= t.y && X < t.x + t.w && Y < t.y + t.h) return { three: true };
      }
      return null;
    }
    const localIn = (q, e) => {
      const b = canvas.getBoundingClientRect(), r = R(q), X = (e.clientX - b.left) * dpr, Y = (e.clientY - b.top) * dpr;
      return [Math.floor((X - r.x) / r.c), Math.floor((Y - r.y) / r.c), (X - r.x) / r.c, (Y - r.y) / r.c];
    };
    const inSel = (q, x, y) => !S2.sel || S2.sel.q !== q || S2.sel.mask[y * vs(q)[0] + x];
    function setCell(d, q, x, y, val) {
      const [w, h] = vs(q);
      if (x < 0 || y < 0 || x >= w || y >= h || !inSel(q, x, y)) return;
      const i = y * w + x;
      if (S2.layer === "ins") {
        if (d.col[q][i]) d.ins[q][i] = val ? S2.insVal : 0;
        return;
      }
      if (S2.dither && val && S2.tool === "pencil" && x + y & 1) {
        if (S2.color2) d.col[q][i] = S2.color2;
        return;
      }
      d.col[q][i] = val;
      if (!val) d.ins[q][i] = 0;
    }
    function stamp(q, cells) {
      const out = [], a = S2.brush - 1 >> 1, w = vs(q)[0];
      for (const [x, y] of cells) for (let dy = 0; dy < S2.brush; dy++) for (let dx = 0; dx < S2.brush; dx++) {
        out.push([x + dx - a, y + dy - a]);
        if (S2.mirror && q !== "side") out.push([w - 1 - (x + dx - a), y + dy - a]);
      }
      return out;
    }
    const mirrorAll = (q, cells) => S2.mirror && q !== "side" ? cells.concat(cells.map(([x, y]) => [vs(q)[0] - 1 - x, y])) : cells;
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
      return e.altKey ? [x0 - dx, y0 - dy, x0 + dx, y0 + dy] : [x0, y0, x0 + dx, y0 + dy];
    }
    function rectCells(x0, y0, x1, y1, f) {
      const o = [], a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), d = Math.max(y0, y1);
      for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) if (f || x === a || x === b || y === c || y === d) o.push([x, y]);
      return o;
    }
    function ellCells(x0, y0, x1, y1, f) {
      const a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), d = Math.max(y0, y1), cx = (a + b + 1) / 2, cy = (c + d + 1) / 2, rx = (b - a + 1) / 2, ry = (d - c + 1) / 2;
      const inE = (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1.0001, o = [];
      for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) if (inE(x, y) && (f || !inE(x - 1, y) || !inE(x + 1, y) || !inE(x, y - 1) || !inE(x, y + 1))) o.push([x, y]);
      return o;
    }
    function region(d, q, x, y, useIns) {
      const [w, h] = vs(q), A = useIns ? d.ins[q] : d.col[q], col = d.col[q], t = A[y * w + x], seen = new Uint8Array(w * h), st = [[x, y]], cells = [];
      if (useIns && !col[y * w + x]) return cells;
      while (st.length) {
        const [cx, cy] = st.pop();
        if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue;
        const i = cy * w + cx;
        if (seen[i] || A[i] !== t || useIns && !col[i] || !inSel(q, cx, cy)) continue;
        seen[i] = 1;
        cells.push([cx, cy]);
        st.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
      }
      return cells;
    }
    function setSel(q, m, add) {
      if (add && S2.sel && S2.sel.q === q) for (let i = 0; i < m.length; i++) m[i] |= S2.sel.mask[i];
      S2.sel = m.some((v) => v) ? { q, mask: m } : null;
      hooks.selChanged();
    }
    function selBBox(sel2) {
      const [w, h] = vs(sel2.q);
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (sel2.mask[y * w + x]) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
      return x1 < 0 ? null : [x0, y0, x1, y1];
    }
    function gradient(d, q, a, b) {
      const [w] = vs(q), cells = S2.sel && S2.sel.q === q ? [...S2.sel.mask].map((v, i) => v ? [i % w, i / w | 0] : null).filter(Boolean) : region(d, q, a[0], a[1], false);
      const vx = b[0] - a[0], vy = b[1] - a[1], l2 = vx * vx + vy * vy || 1;
      for (const [x, y] of cells) {
        const i = y * w + x;
        if (!d.col[q][i]) continue;
        const t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / l2));
        d.ins[q][i] = Math.round(S2.insA + (S2.insB - S2.insA) * t);
      }
    }
    function shade(d, q, x, y, dir) {
      const [w, h] = vs(q);
      if (x < 0 || y < 0 || x >= w || y >= h || !inSel(q, x, y)) return;
      const i = y * w + x, c = d.col[q][i];
      if (!c) return;
      const prgb = S2.proj.palette.map(hex2rgb), ramp = paletteRamp(prgb, c - 1);
      if (!ramp) return;
      const pos = ramp.findIndex((rgb) => nearestColor(prgb, rgb[0], rgb[1], rgb[2]) === c), np = pos + dir;
      if (pos < 0 || np < 0 || np >= ramp.length) return;
      d.col[q][i] = nearestColor(prgb, ramp[np][0], ramp[np][1], ramp[np][2]);
    }
    function grab(q, cut) {
      const { d } = hooks.part(), [vw, vh] = vs(q), sel2 = S2.sel && S2.sel.q === q ? S2.sel : { q, mask: new Uint8Array(vw * vh).fill(1) }, bb = selBBox(sel2);
      if (!bb) return null;
      const [x0, y0, x1, y1] = bb, w = x1 - x0 + 1, h = y1 - y0 + 1, col = new Uint8Array(w * h), ins = new Uint8Array(w * h), mask = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y0 + y) * vw + x0 + x;
        if (!sel2.mask[i]) continue;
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
      const { d } = hooks.part(), [vw, vh] = vs(F.q);
      for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) {
        const j = y * F.w + x;
        if (!F.mask[j] || !F.col[j]) continue;
        const X = F.x + x, Y = F.y + y;
        if (X < 0 || Y < 0 || X >= vw || Y >= vh) continue;
        d.col[F.q][Y * vw + X] = F.col[j];
        d.ins[F.q][Y * vw + X] = F.ins[j];
      }
      S2.float = null;
      hooks.changed("part");
      draw();
    }
    const locked = () => {
      const { meta } = hooks.part();
      if (meta.locked) {
        hooks.toast("Часть заперта — снимите замок в списке частей");
        return true;
      }
      if (meta.kind === "prim") {
        hooks.toast("Это примитив: форма задаётся параметрами справа");
        return true;
      }
      return false;
    };
    const api = {
      fit,
      draw,
      resize,
      get scale() {
        return s;
      },
      copy(cut) {
        const q = S2.sel && S2.sel.q || hover && hover.q || "front";
        if (cut) {
          if (locked()) return false;
          hooks.pushUndo("part");
        }
        const g = grab(q, cut);
        if (!g) return false;
        S2.clip = g;
        if (cut) {
          S2.sel = null;
          hooks.changed("part");
        }
        return true;
      },
      paste(q0) {
        if (!S2.clip || locked()) return false;
        commitFloat();
        const q = q0 || hover && hover.q || S2.sel && S2.sel.q || S2.clip.q, c = S2.clip, [vw, vh] = vs(q);
        hooks.pushUndo("part");
        S2.float = { ...c, q, col: c.col.slice(), ins: c.ins.slice(), mask: c.mask.slice(), x: c.x + c.w <= vw ? c.x : 0, y: c.y + c.h <= vh ? c.y : 0 };
        S2.sel = null;
        hooks.selChanged();
        draw();
        return true;
      },
      del() {
        if (!S2.sel || locked()) return false;
        const { d } = hooks.part(), q = S2.sel.q;
        hooks.pushUndo("part");
        for (let i = 0; i < S2.sel.mask.length; i++) if (S2.sel.mask[i]) {
          if (S2.layer === "ins") d.ins[q][i] = 0;
          else d.col[q][i] = d.ins[q][i] = 0;
        }
        hooks.changed("part");
        return true;
      },
      selectAll() {
        const q = hover && hover.q || S2.sel && S2.sel.q || "front", [w, h] = vs(q);
        setSel(q, new Uint8Array(w * h).fill(1));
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
          if (!q || locked()) return false;
          hooks.pushUndo("part");
          F = grab(q, true);
          if (!F) return false;
          S2.float = F;
          S2.sel = null;
          hooks.selChanged();
        }
        const { w, h } = F, nc = new Uint8Array(w * h), ni = new Uint8Array(w * h), nm = new Uint8Array(w * h), W2 = op === "cw" || op === "ccw" ? h : w;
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
        Object.assign(F, { w: W2, h: W2 === w ? h : w, col: nc, ins: ni, mask: nm });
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
      hoverView: () => hover && hover.q,
      placeView(q, arr) {
        if (locked()) return false;
        const { d } = hooks.part();
        hooks.pushUndo("part");
        d.col[q] = arr;
        d.ins[q] = new Uint8Array(arr.length);
        hooks.changed("part");
        return true;
      }
    };
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const b = canvas.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.25 : 0.8, (e.clientX - b.left) * dpr, (e.clientY - b.top) * dpr);
    }, { passive: false });
    canvas.addEventListener("dblclick", (e) => {
      const h = hit(e);
      if (!h || h.three) return;
      if (S2.layout === "big" && S2.bigView === h.q) S2.layout = "2x2";
      else {
        S2.layout = "big";
        S2.bigView = h.q;
      }
      hooks.layoutChanged();
      fit();
    });
    window.addEventListener("keydown", (e) => {
      if (e.code === "Space" && !e.target.matches("input,select,textarea,button")) {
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
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (e.pointerType === "pen") penSeen = true;
      if (pointers.size === 2) {
        if (drag && drag.undoable) hooks.cancelStroke();
        drag = null;
        overlay = null;
        lasso = null;
        const [a, b] = [...pointers.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, t: performance.now(), moved: 0 };
        return;
      }
      if (pointers.size > 2) return;
      if (e.pointerType === "touch" && penSeen || e.button === 1 || spaceDown || S2.tool === "hand") {
        pan = { x: e.clientX, y: e.clientY, ox, oy };
        return;
      }
      const h = hit(e);
      if (h && h.three) {
        orbit = { x: e.clientX, y: e.clientY };
        hooks.orbit(0, 0, "start");
        return;
      }
      const F = S2.float;
      if (F && S2.tool === "move") {
        const [x2, y2] = localIn(F.q, e);
        drag = { kind: "float", x0: x2, y0: y2, fx: F.x, fy: F.y };
        return;
      }
      if (F) commitFloat();
      if (!h) {
        if (S2.sel) api.deselect();
        return;
      }
      hooks.setActiveView(h.q);
      const { q, x, y, fx, fy } = h, { d } = hooks.part(), right = e.button === 2;
      const t = e.altKey && ["pencil", "eraser", "fill", "replace", "shade"].includes(S2.tool) ? "picker" : S2.tool;
      const val = t === "eraser" ? 0 : right ? S2.color2 || 0 : S2.color;
      if (t === "picker") {
        const i = y * vs(q)[0] + x;
        if (S2.layer === "ins") S2.insVal = d.ins[q][i];
        else if (d.col[q][i]) {
          if (right) S2.color2 = d.col[q][i];
          else S2.color = d.col[q][i];
        }
        hooks.picked();
        return;
      }
      if (t === "wand") {
        const [w, hh] = vs(q), m = new Uint8Array(w * hh);
        for (const [a, b] of region(d, q, x, y, false)) m[b * w + a] = 1;
        setSel(q, m, e.shiftKey);
        draw();
        return;
      }
      if (t === "select") {
        drag = { kind: "select", q, x0: x, y0: y, add: e.shiftKey };
        return;
      }
      if (t === "lasso") {
        lasso = { q, pts: [[fx, fy]], add: e.shiftKey };
        return;
      }
      if (t === "grab") {
        hooks.pushUndo("part");
        drag = { kind: "grab", q, x0: x, y0: y, off: hooks.frameOff().slice(), undoable: true };
        return;
      }
      if (locked()) return;
      if (t === "move") {
        hooks.pushUndo("part");
        if (S2.sel && S2.sel.q === q) {
          S2.float = grab(q, true);
          S2.sel = null;
          hooks.selChanged();
          hooks.changed("part");
          drag = { kind: "float", x0: x, y0: y, fx: S2.float.x, fy: S2.float.y };
          return;
        }
        drag = { kind: "shift", q, x0: x, y0: y, col: d.col[q].slice(), ins: d.ins[q].slice() };
        return;
      }
      hooks.pushUndo("part");
      drag = { kind: "paint", q, x0: x, y0: y, lx: x, ly: y, val, undoable: true, right };
      if (t === "pencil" || t === "eraser") {
        for (const [a, b] of stamp(q, [[x, y]])) setCell(d, q, a, b, val);
        hooks.changed("part");
      } else if (t === "shade") {
        drag.seen = /* @__PURE__ */ new Set();
        for (const [a, b] of stamp(q, [[x, y]])) {
          drag.seen.add(b * 1e4 + a);
          shade(d, q, a, b, right ? 1 : -1);
        }
        hooks.changed("part");
      } else if (t === "fill") {
        for (const [a, b] of region(d, q, x, y, S2.layer === "ins")) setCell(d, q, a, b, val);
        if (S2.mirror && q !== "side") for (const [a, b] of region(d, q, vs(q)[0] - 1 - x, y, S2.layer === "ins")) setCell(d, q, a, b, val);
        drag = null;
        hooks.changed("part");
      } else if (t === "replace") {
        const from = d.col[q][y * vs(q)[0] + x];
        if (from && val) for (const v of VIEWS) {
          const A = d.col[v];
          for (let i = 0; i < A.length; i++) if (A[i] === from) A[i] = val;
        }
        drag = null;
        hooks.changed("part");
      } else shape(x, y, e);
    });
    function shape(x, y, e) {
      const dr = drag, t = S2.tool, f = t.endsWith("f");
      let c = null;
      if (t === "line" || t === "grad") {
        const [ex, ey] = e.shiftKey ? snapLine(dr.x0, dr.y0, x, y) : [x, y];
        c = t === "grad" ? lineCells(dr.x0, dr.y0, ex, ey) : stamp(dr.q, lineCells(dr.x0, dr.y0, ex, ey));
        dr.end = [ex, ey];
      } else if (t.startsWith("rect")) c = mirrorAll(dr.q, rectCells(...box(dr.x0, dr.y0, x, y, e), f));
      else if (t.startsWith("ell")) c = mirrorAll(dr.q, ellCells(...box(dr.x0, dr.y0, x, y, e), f));
      if (c) {
        overlay = { q: dr.q, cells: c, val: t === "grad" ? -2 : dr.val };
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
        const [a, b] = [...pointers.values()], dd = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, bb = canvas.getBoundingClientRect();
        ox += (mx - pinch.mx) * dpr;
        oy += (my - pinch.my) * dpr;
        pinch.moved += Math.abs(mx - pinch.mx) + Math.abs(my - pinch.my) + Math.abs(dd - pinch.d);
        if (Math.abs(dd - pinch.d) > 6) {
          zoomAt(dd / pinch.d, (mx - bb.left) * dpr, (my - bb.top) * dpr);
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
      if (orbit) {
        hooks.orbit(e.clientX - orbit.x, e.clientY - orbit.y, "move");
        return;
      }
      const h = hit(e);
      hover = h && !h.three ? { q: h.q, lx: h.x, ly: h.y } : null;
      hooks.hover(hover);
      if (lasso) {
        const [, , fx, fy] = localIn(lasso.q, e);
        lasso.pts.push([fx, fy]);
        draw();
        return;
      }
      if (!drag) {
        draw();
        return;
      }
      const dr = drag, { d } = hooks.part();
      if (dr.kind === "float") {
        const F = S2.float, [x2, y2] = localIn(F.q, e);
        F.x = dr.fx + x2 - dr.x0;
        F.y = dr.fy + y2 - dr.y0;
        draw();
        return;
      }
      const [x, y] = localIn(dr.q, e);
      if (dr.kind === "grab") {
        const dx = x - dr.x0, dy = y - dr.y0, o = dr.off.slice();
        if (dr.q === "front") {
          o[0] += dx;
          o[1] -= dy;
        } else if (dr.q === "side") {
          o[2] -= dx;
          o[1] -= dy;
        } else {
          o[0] += dx;
          o[2] += dy;
        }
        hooks.setFrameOff(o);
        return;
      }
      if (dr.kind === "select") {
        overlay = { q: dr.q, cells: [], val: -1, rect: box(dr.x0, dr.y0, x, y, e) };
        draw();
        return;
      }
      if (dr.kind === "shift") {
        const [w, hh] = vs(dr.q), dx = x - dr.x0, dy = y - dr.y0, C = d.col[dr.q], I = d.ins[dr.q];
        C.fill(0);
        I.fill(0);
        for (let yy = 0; yy < hh; yy++) for (let xx = 0; xx < w; xx++) {
          const sx = xx - dx, sy = yy - dy;
          if (sx >= 0 && sy >= 0 && sx < w && sy < hh) {
            C[yy * w + xx] = dr.col[sy * w + sx];
            I[yy * w + xx] = dr.ins[sy * w + sx];
          }
        }
        hooks.changed("part");
        return;
      }
      if (S2.tool === "pencil" || S2.tool === "eraser") {
        for (const [a, b] of stamp(dr.q, lineCells(dr.lx, dr.ly, x, y))) setCell(d, dr.q, a, b, dr.val);
        dr.lx = x;
        dr.ly = y;
        hooks.changed("part");
      } else if (S2.tool === "shade") {
        for (const [a, b] of stamp(dr.q, lineCells(dr.lx, dr.ly, x, y))) {
          const k = b * 1e4 + a;
          if (dr.seen.has(k)) continue;
          dr.seen.add(k);
          shade(d, dr.q, a, b, dr.right ? 1 : -1);
        }
        dr.lx = x;
        dr.ly = y;
        hooks.changed("part");
      } else shape(x, y, e);
    });
    const end = (e) => {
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
      if (orbit) {
        orbit = null;
        hooks.orbit(0, 0, "end");
        return;
      }
      if (lasso) {
        const [w, h] = vs(lasso.q), m = new Uint8Array(w * h), P = lasso.pts;
        const inside = (x, y) => {
          let c = false;
          for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
            const [xi, yi] = P[i], [xj, yj] = P[j];
            if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
          }
          return c;
        };
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inside(x + 0.5, y + 0.5)) m[y * w + x] = 1;
        setSel(lasso.q, m, lasso.add);
        lasso = null;
        draw();
        return;
      }
      if (!drag) return;
      const dr = drag, { d } = hooks.part();
      if (dr.kind === "select" && overlay && overlay.rect) {
        const [w, h] = vs(dr.q), m = new Uint8Array(w * h), [a, b, c2, d2] = overlay.rect;
        for (let y = Math.max(0, Math.min(b, d2)); y <= Math.min(h - 1, Math.max(b, d2)); y++) for (let x = Math.max(0, Math.min(a, c2)); x <= Math.min(w - 1, Math.max(a, c2)); x++) m[y * w + x] = 1;
        setSel(dr.q, m, dr.add);
      } else if (dr.kind === "select") {
        S2.sel = null;
        hooks.selChanged();
      }
      if (dr.kind === "paint" && dr.cells) {
        if (S2.tool === "grad") gradient(d, dr.q, [dr.x0, dr.y0], dr.end || [dr.x0, dr.y0]);
        else for (const [a, b] of dr.cells) setCell(d, dr.q, a, b, dr.val);
        hooks.changed("part");
      }
      if (dr.kind === "float") hooks.changed("view");
      if (dr.kind === "grab") hooks.changed("part");
      overlay = null;
      drag = null;
      draw();
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("pointerleave", () => {
      if (!drag && !pan && !orbit) {
        hover = null;
        hooks.hover(null);
        draw();
      }
    });
    function viewImages(q, d, meta, pal) {
      const [w, h] = vs(q), blk = Math.max(2, Math.round(Math.max(w, h) / 8)), bg = bgC[q], fg = fgC[q];
      if (bg.width !== w || bg.height !== h) {
        bg.width = fg.width = w;
        bg.height = fg.height = h;
      }
      const bx = bg.getContext("2d"), fx = fg.getContext("2d"), bi = bx.createImageData(w, h), fi = fx.createImageData(w, h);
      const dim = meta.kind === "lathe" && q === "side" || meta.kind === "prim" || meta.kind === "extrude" && meta.ext.view !== q;
      const maxD = Math.max(S2.proj.W, S2.proj.H, S2.proj.D) - 1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 4, ch = (x / blk | 0) + (y / blk | 0) & 1, c = dim ? ch ? [92, 94, 100] : [80, 82, 88] : ch ? [140, 140, 140] : [168, 168, 168];
        bi.data[o] = c[0];
        bi.data[o + 1] = c[1];
        bi.data[o + 2] = c[2];
        bi.data[o + 3] = 255;
        const i = y * w + x, v = d.col[q][i];
        if (!v) continue;
        let p = pal[v - 1] || [255, 0, 255];
        if (S2.layer === "ins") {
          const k = d.ins[q][i] / Math.max(1, maxD);
          p = [p[0] * (1 - 0.7 * k) + 40 * k, p[1] * (1 - 0.7 * k) + 90 * k, p[2] * (1 - 0.7 * k) + 200 * k];
        }
        fi.data[o] = p[0];
        fi.data[o + 1] = p[1];
        fi.data[o + 2] = p[2];
        fi.data[o + 3] = 255;
      }
      bx.putImageData(bi, 0, 0);
      fx.putImageData(fi, 0, 0);
    }
    function onionImage(q, data, rgb) {
      const [w, h] = vs(q), c = onC[q];
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      const x = c.getContext("2d"), im = x.createImageData(w, h);
      for (let i = 0; i < w * h; i++) if (data.col[q][i]) {
        im.data[i * 4] = rgb[0];
        im.data[i * 4 + 1] = rgb[1];
        im.data[i * 4 + 2] = rgb[2];
        im.data[i * 4 + 3] = 110;
      }
      x.putImageData(im, 0, 0);
      return c;
    }
    function draw() {
      if (!canvas.width) return;
      L = layout();
      const W = canvas.width, H = canvas.height, { meta, d } = hooks.part(), vol2 = hooks.vol(), pal = S2.proj.palette.map(hex2rgb), dd = dims2();
      const cs = getComputedStyle(sheet), ink = cs.color || "#ddd";
      ctx.fillStyle = cs.backgroundColor || "#2a2d33";
      ctx.fillRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = false;
      const fsz = Math.max(10, Math.round(11 * dpr)), off2 = hooks.frameOff();
      for (const q of VIEWS) {
        viewImages(q, d, meta, pal);
        const r = R(q), pw = r.w * r.c, ph = r.h * r.c;
        ctx.drawImage(bgC[q], r.x, r.y, pw, ph);
        const ref = S2.refs[q];
        if (ref && ref.bitmap) {
          ctx.globalAlpha = ref.opacity;
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(ref.bitmap, r.x, r.y, pw, ph);
          ctx.imageSmoothingEnabled = false;
          ctx.globalAlpha = 1;
        }
        if (S2.onion) {
          const pv2 = hooks.frameData(-1), nx = hooks.frameData(1);
          if (pv2) ctx.drawImage(onionImage(q, pv2, [230, 80, 70]), r.x, r.y, pw, ph);
          if (nx && nx !== pv2) ctx.drawImage(onionImage(q, nx, [80, 200, 110]), r.x, r.y, pw, ph);
        }
        ctx.drawImage(fgC[q], r.x, r.y, pw, ph);
        if (vol2 && !(meta.kind === "lathe" && q === "side")) {
          const P = vol2.proj[q], dm = vol2.dead[meta.id] && vol2.dead[meta.id][q], C = d.col[q];
          if (S2.ov.proj) {
            ctx.fillStyle = "rgba(90,170,255,.28)";
            for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
              if (C[y * r.w + x]) continue;
              const j = localToWorldProj(dd, q, off2, x, y);
              if (j >= 0 && P[j]) ctx.fillRect(r.x + x * r.c, r.y + y * r.c, r.c, r.c);
            }
          }
          if (S2.ov.dead && dm) {
            ctx.strokeStyle = "rgba(230,40,40,.95)";
            ctx.fillStyle = "rgba(230,40,40,.35)";
            ctx.lineWidth = Math.max(1, r.c / 8);
            ctx.beginPath();
            for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (dm[y * r.w + x]) {
              const px = r.x + x * r.c, py = r.y + y * r.c;
              ctx.fillRect(px, py, r.c, r.c);
              if (r.c >= 6) {
                ctx.moveTo(px, py + r.c);
                ctx.lineTo(px + r.c, py);
              }
            }
            ctx.stroke();
          }
        }
        if (S2.layer === "ins" && r.c >= 16) {
          ctx.fillStyle = "#fff";
          ctx.font = `600 ${Math.floor(r.c * 0.45)}px system-ui,sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
            const i = y * r.w + x;
            if (d.col[q][i] && d.ins[q][i]) ctx.fillText(d.ins[q][i], r.x + (x + 0.5) * r.c, r.y + (y + 0.5) * r.c);
          }
          ctx.textAlign = "start";
        }
        if (r.c >= 10 && S2.ov.grid) {
          ctx.strokeStyle = "rgba(0,0,0,.13)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let i = 1; i < r.w; i++) {
            const X = Math.round(r.x + i * r.c) + 0.5;
            ctx.moveTo(X, r.y);
            ctx.lineTo(X, r.y + ph);
          }
          for (let i = 1; i < r.h; i++) {
            const Y = Math.round(r.y + i * r.c) + 0.5;
            ctx.moveTo(r.x, Y);
            ctx.lineTo(r.x + pw, Y);
          }
          ctx.stroke();
        }
        if (S2.mirror && q !== "side") {
          ctx.strokeStyle = "rgba(239,106,76,.85)";
          ctx.setLineDash([4 * dpr, 4 * dpr]);
          ctx.lineWidth = dpr;
          ctx.beginPath();
          ctx.moveTo(r.x + pw / 2, r.y);
          ctx.lineTo(r.x + pw / 2, r.y + ph);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if (q !== "top") {
          ctx.fillStyle = "rgba(120,96,60,.75)";
          ctx.fillRect(r.x, r.y + ph, pw, Math.max(2, 2 * dpr));
        }
        ctx.font = `600 ${fsz}px "Golos Text",sans-serif`;
        ctx.textBaseline = "bottom";
        ctx.fillStyle = ink;
        ctx.fillText(q === "front" ? "Спереди" : q === "side" ? "Сбоку · перед слева" : "Сверху · перед внизу", r.x, r.y - 4 * dpr);
        if (S2.ov.rulers && r.c >= 3) {
          ctx.font = `500 ${Math.max(9, Math.round(9 * dpr))}px "Golos Text",sans-serif`;
          ctx.fillStyle = "rgba(128,128,128,.95)";
          ctx.textBaseline = "middle";
          ctx.textAlign = "right";
          const step = r.c >= 12 ? 4 : 8;
          for (let y = 0; y <= r.h; y += step) ctx.fillText(q === "top" ? y : r.h - y, r.x - 3 * dpr, r.y + y * r.c);
          ctx.textAlign = "center";
          ctx.textBaseline = "top";
          for (let x = step; x < r.w; x += step) ctx.fillText(q === "side" ? r.w - x : x, r.x + x * r.c, r.y + ph + 4 * dpr);
          ctx.textAlign = "start";
        }
      }
      if (L.three) {
        const { x: X, y: Y, w: w3, h: h3 } = R3();
        ctx.fillStyle = "rgba(0,0,0,.14)";
        ctx.fillRect(X, Y, w3, h3);
        const img = hooks.previewImage();
        if (img) {
          const k = Math.min((w3 - 8 * dpr) / img.width, (h3 - 8 * dpr) / img.height), kk = k >= 1 ? Math.floor(k) : k, iw = img.width * kk, ih = img.height * kk;
          ctx.drawImage(img, X + (w3 - iw) / 2, Y + (h3 - ih) / 2, iw, ih);
        }
        ctx.fillStyle = ink;
        ctx.globalAlpha = 0.7;
        ctx.font = `500 ${fsz}px "Golos Text",sans-serif`;
        ctx.textBaseline = "bottom";
        ctx.fillText("Объём · тяните, чтобы вращать", X, Y - 4 * dpr);
        ctx.globalAlpha = 1;
      }
      if (hover && S2.ov.guides) {
        const { q, lx: hx, ly: hy } = hover;
        ctx.fillStyle = "rgba(239,106,76,.2)";
        const rowAt = (qq, rr) => {
          const r = R(qq);
          if (rr >= 0 && rr < r.h) ctx.fillRect(r.x, r.y + rr * r.c, r.w * r.c, r.c);
        };
        const colAt = (qq, cc) => {
          const r = R(qq);
          if (cc >= 0 && cc < r.w) ctx.fillRect(r.x + cc * r.c, r.y, r.c, r.h * r.c);
        };
        if (q === "front") {
          rowAt("side", hy);
          colAt("top", hx);
        }
        if (q === "side") {
          rowAt("front", hy);
          rowAt("top", dd.D - 1 - hx);
        }
        if (q === "top") {
          colAt("front", hx);
          colAt("side", dd.D - 1 - hy);
        }
      }
      const hv = hooks.hoverVoxel();
      if (hv) {
        const lx = hv.x - off2[0], ly = hv.y - off2[1], lz = hv.z - off2[2];
        ctx.strokeStyle = "#ffd34d";
        ctx.lineWidth = Math.max(2, 2 * dpr);
        for (const [q, x, y] of [["front", lx, dd.H - 1 - ly], ["side", dd.D - 1 - lz, dd.H - 1 - ly], ["top", lx, lz]]) {
          const r = R(q);
          if (x < 0 || y < 0 || x >= r.w || y >= r.h) continue;
          const [X, Y, c] = cellRect(q, x, y);
          ctx.strokeRect(X - 1, Y - 1, c + 2, c + 2);
        }
      }
      const ants = (q, m, X0, Y0, w, h) => {
        ctx.beginPath();
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          if (!m[y * w + x]) continue;
          const [px, py, c] = cellRect(q, X0 + x, Y0 + y);
          if (x === 0 || !m[y * w + x - 1]) {
            ctx.moveTo(px, py);
            ctx.lineTo(px, py + c);
          }
          if (x === w - 1 || !m[y * w + x + 1]) {
            ctx.moveTo(px + c, py);
            ctx.lineTo(px + c, py + c);
          }
          if (y === 0 || !m[(y - 1) * w + x]) {
            ctx.moveTo(px, py);
            ctx.lineTo(px + c, py);
          }
          if (y === h - 1 || !m[(y + 1) * w + x]) {
            ctx.moveTo(px, py + c);
            ctx.lineTo(px + c, py + c);
          }
        }
        ctx.lineWidth = Math.max(1, dpr);
        ctx.strokeStyle = "#fff";
        ctx.stroke();
        ctx.setLineDash([4 * dpr, 4 * dpr]);
        ctx.strokeStyle = "#000";
        ctx.stroke();
        ctx.setLineDash([]);
      };
      if (S2.sel) {
        const [w, h] = vs(S2.sel.q);
        ants(S2.sel.q, S2.sel.mask, 0, 0, w, h);
      }
      if (S2.float) {
        const F = S2.float, [vw, vh] = vs(F.q);
        ctx.globalAlpha = 0.9;
        for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) {
          const j = y * F.w + x;
          if (!F.mask[j] || !F.col[j]) continue;
          const X = F.x + x, Y = F.y + y;
          if (X < 0 || Y < 0 || X >= vw || Y >= vh) continue;
          const p = pal[F.col[j] - 1];
          ctx.fillStyle = `rgb(${p[0]},${p[1]},${p[2]})`;
          const [px, py, c] = cellRect(F.q, X, Y);
          ctx.fillRect(px, py, c, c);
        }
        ctx.globalAlpha = 1;
        ants(F.q, F.mask, F.x, F.y, F.w, F.h);
      }
      if (lasso && lasso.pts.length > 1) {
        const r = R(lasso.q);
        ctx.beginPath();
        lasso.pts.forEach(([x, y], i) => {
          const X = r.x + x * r.c, Y = r.y + y * r.c;
          i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
        });
        ctx.strokeStyle = ACC;
        ctx.lineWidth = 1.5 * dpr;
        ctx.stroke();
      }
      if (overlay) {
        if (overlay.val === -1) {
          const rr = overlay.rect, x0 = Math.min(rr[0], rr[2]), y0 = Math.min(rr[1], rr[3]), [X, Y, c] = cellRect(overlay.q, x0, y0);
          ctx.strokeStyle = ACC;
          ctx.lineWidth = dpr;
          ctx.setLineDash([4 * dpr, 3 * dpr]);
          ctx.strokeRect(X, Y, (Math.abs(rr[2] - rr[0]) + 1) * c, (Math.abs(rr[3] - rr[1]) + 1) * c);
          ctx.setLineDash([]);
        } else {
          const p = overlay.val > 0 ? pal[overlay.val - 1] : overlay.val === -2 ? [80, 140, 255] : [255, 255, 255];
          ctx.fillStyle = `rgba(${p[0]},${p[1]},${p[2]},.7)`;
          const [w, h] = vs(overlay.q);
          for (const [x, y] of overlay.cells) if (x >= 0 && y >= 0 && x < w && y < h) {
            const [X, Y, c] = cellRect(overlay.q, x, y);
            ctx.fillRect(X, Y, c, c);
          }
        }
      }
      if (hover) {
        const [X, Y, c] = cellRect(hover.q, hover.lx, hover.ly);
        ctx.strokeStyle = ACC;
        ctx.lineWidth = Math.max(1, c / 6);
        ctx.strokeRect(X, Y, c, c);
      }
      for (const q of VIEWS) {
        const r = R(q), act = q === hooks.activeView();
        ctx.strokeStyle = act ? ACC : "rgba(0,0,0,.45)";
        ctx.lineWidth = act ? 2 * dpr : dpr;
        ctx.strokeRect(r.x - 0.5, r.y - 0.5, r.w * r.c + 1, r.h * r.c + 1);
      }
    }
    return api;
  }

  // src/ui/main.js
  var S = {
    proj: example("chair"),
    fi: 0,
    pid: null,
    layer: "col",
    insVal: 2,
    insA: 0,
    insB: 8,
    color: 1,
    color2: 0,
    tool: "pencil",
    brush: 1,
    mirror: false,
    dither: false,
    sel: null,
    float: null,
    clip: null,
    refs: {},
    ov: { dead: true, proj: true, guides: true, grid: true, rulers: true },
    onion: false,
    R: { ...DEFAULTS },
    style: "game",
    pvZoom: 1,
    pvMode: "orbit",
    light: null,
    sliceY: 0,
    playing: false,
    pf: 0,
    projectId: null,
    name: "Стул",
    layout: "2x2",
    bigView: "front",
    activeView: "front",
    solo: null
  };
  S.pid = S.proj.parts[0].id;
  var dims = () => dimsOf(S.proj);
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
      const resized = e.proj.W !== S.proj.W || e.proj.H !== S.proj.H || e.proj.D !== S.proj.D;
      S.proj = e.proj;
      S.fi = Math.min(e.fi, S.proj.frames.length - 1);
      S.pid = e.pid;
      if (resized) ed.fit();
    }
  }
  function pushUndo(kind) {
    undo.push(snap(kind));
    if (undo.length > 150) undo.shift();
    redo = [];
  }
  function undoStep(from, to) {
    if (!from.length) return;
    const e = from.pop(), keep = { fi: S.fi, pid: S.pid };
    S.fi = e.fi ?? S.fi;
    S.pid = e.pid ?? S.pid;
    const cur = snap(e.kind);
    S.fi = keep.fi;
    S.pid = keep.pid;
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
  function volFor(fi, solo) {
    const key = fi + ":" + ver + ":" + (solo || "");
    if (fi === S.fi && !solo && vol && volVer === ver && !S.solo) return vol;
    if (volCache.has(key)) return volCache.get(key);
    const v = buildVolume(S.proj, fi, solo ? { solo } : {});
    volCache.set(key, v);
    if (volCache.size > 40) volCache.delete(volCache.keys().next().value);
    return v;
  }
  var dirtyEd = true;
  var dirtyPv = true;
  var dirtyPanels = true;
  var dirtyProps = true;
  var dirtyStrip = true;
  function changed(kind) {
    ver++;
    dirtyEd = true;
    dirtyPv = true;
    dirtyStrip = true;
    dirtyProps = true;
    if (kind === "all" || kind === "proj") dirtyPanels = true;
    if (kind !== "view") save();
  }
  var hoverInfo = null;
  var hoverVox = null;
  var ed = createEditor({
    canvas: $("ed"),
    sheet: $("sheet"),
    S,
    hooks: {
      part,
      vol: () => vol,
      pushUndo,
      undo: undoFn,
      toast,
      cancelStroke() {
        if (!undo.length) return;
        restore(undo.pop());
        changed("part");
      },
      changed: (k) => changed(k),
      selChanged: () => {
        renderCtx();
        dirtyEd = true;
      },
      hover: (h) => {
        hoverInfo = h;
        status();
      },
      picked: () => {
        drawPal();
        renderCtx();
        status();
      },
      frameData(delta) {
        const n = S.proj.frames.length;
        if (n < 2) return null;
        let j = S.fi + delta;
        if (S.proj.loop) j = (j + n) % n;
        const f = S.proj.frames[j];
        return f ? f.data[S.pid] : null;
      },
      frameOff: () => resolveTransform(S.proj, S.fi, S.pid).off,
      setFrameOff(o) {
        const { d } = part();
        if (d.key === false) {
          const r = resolveTransform(S.proj, S.fi, S.pid);
          d.rot = r.rot.slice();
        }
        d.off = o;
        d.key = true;
        changed("part");
      },
      layoutChanged() {
        dirtyEd = true;
        renderCtx();
      },
      orbit(dx, dy, ph) {
        if (ph === "start") {
          orbitBase = { r: S.R.rot, p: S.R.pitch };
          lowres = true;
          return;
        }
        if (ph === "end") {
          lowres = false;
          dirtyPv = true;
          save();
          return;
        }
        rotateBy(orbitBase, dx, dy);
      },
      previewImage: () => lastRes ? off : null,
      hoverVoxel: () => hoverVox,
      activeView: () => S.activeView,
      setActiveView(q) {
        if (S.activeView !== q) {
          S.activeView = q;
          renderCtx();
        }
      }
    }
  });
  var orbitBase = null;
  function rotateBy(base2, dx, dy) {
    if (S.R.cam === "pixel") S.R.rot = (Math.round((base2.r + dx * 0.8) / 45) * 45 % 360 + 360) % 360;
    else {
      S.R.rot = ((base2.r + dx * 0.8) % 360 + 360) % 360;
      S.R.pitch = Math.max(0, Math.min(90, base2.p + dy * 0.4));
    }
    syncShow();
    dirtyPv = true;
  }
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
    shade: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 010 16z" fill="currentColor"/>',
    grad: '<rect x="4.5" y="4.5" width="15" height="15"/><path d="M8 4.5v15M12 4.5v15M16 4.5v15" stroke-opacity=".9"/><path d="M4.5 19.5l15-15"/>',
    picker: '<path d="M14 4l6 6-2 2-6-6z"/><path d="M13 9l-8 8v3h3l8-8"/>',
    move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
    grab: '<rect x="7" y="7" width="10" height="10"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    select: '<rect x="4.5" y="4.5" width="15" height="15" stroke-dasharray="3 2.5"/>',
    lasso: '<path d="M7 17c-3-2-3-7 1-9s10-2 11 2-4 6-8 5" stroke-dasharray="3 2.5"/><path d="M7 17l-1 4"/>',
    wand: '<path d="M4 20L15 9"/><path d="M17 3v4M15 5h4M20 9v3M18.5 10.5h3"/>',
    hand: '<path d="M8 12V6a1.5 1.5 0 013 0v5M11 11V4.5a1.5 1.5 0 013 0V11M14 11V6a1.5 1.5 0 013 0v7c0 4-2.5 7-6 7s-5-2-7-5l-1.5-2.5a1.4 1.4 0 012.3-1.6L8 13"/>',
    undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a5 5 0 010 10h-3"/>',
    redo: '<path d="M15 7l5 5-5 5"/><path d="M20 12H10a5 5 0 000 10h3"/>'
  };
  var TOOLS = [["pencil", "Карандаш", "B"], ["eraser", "Ластик", "E"], ["line", "Линия", "L"], ["fill", "Заливка", "G"], ["rect", "Прямоугольник", "U"], ["rectf", "Залитый прямоугольник", "Shift+U"], ["ell", "Эллипс", "O"], ["ellf", "Залитый эллипс", "Shift+O"], ["shade", "Тонировка по рампе", "S"], ["grad", "Градиент глубины", "D"], ["replace", "Замена цвета", "R"], ["picker", "Пипетка", "I"], ["select", "Выделение", "M"], ["lasso", "Лассо", "Q"], ["wand", "Волшебная палочка", "W"], ["move", "Сдвиг вида или фрагмента", "V"], ["grab", "Перемещение части", "P"], ["hand", "Рука", "H"]];
  var TOOLHINT = {
    pencil: "Левая кнопка — основной цвет, правая — второй. Alt — пипетка.",
    eraser: "Стирает и цвет, и глубину.",
    line: "Shift — привязка к 0°, 45°, 90° и 2:1.",
    rect: "Shift — квадрат, Alt — от центра.",
    rectf: "Shift — квадрат, Alt — от центра.",
    ell: "Shift — круг, Alt — от центра.",
    ellf: "Shift — круг, Alt — от центра.",
    fill: "Заливает связную область одного цвета.",
    replace: "Меняет цвет во всех трёх видах части.",
    shade: "Левая — на ступень темнее по рампе палитры, правая — светлее.",
    grad: "Протяните: глубина плавно меняется от «с» до «до». Действует на выделение или на область под началом.",
    picker: "Левая — основной цвет, правая — второй.",
    select: "Shift — добавить к выделению.",
    lasso: "Shift — добавить к выделению.",
    wand: "Shift — добавить к выделению.",
    move: "Тяните вид целиком или выделенный фрагмент.",
    grab: "Тяните в любом виде: меняется положение части в этом кадре.",
    hand: "Панорама. То же — пробел или средняя кнопка."
  };
  var svg = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + "</svg>";
  $("tools").innerHTML = TOOLS.map(([k, t, key]) => `<button class="tb" data-tool="${k}" title="${t} · ${key}" aria-label="${t}">${svg(k)}</button>`).join("") + `<button class="tb" id="und" title="Отменить · Ctrl+Z" aria-label="Отменить">${svg("undo")}</button><button class="tb" id="red" title="Повторить · Ctrl+Y" aria-label="Повторить">${svg("redo")}</button>`;
  function setTool(t) {
    if (S.float && t !== "move") ed.commitFloat();
    S.tool = t;
    document.querySelectorAll("[data-tool]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tool === t));
    renderCtx();
    status();
  }
  $("tools").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tool]");
    if (b) setTool(b.dataset.tool);
  });
  $("und").onclick = undoFn;
  $("red").onclick = redoFn;
  var setMirror = (v) => {
    S.mirror = v;
    S.proj.sym = v;
    renderCtx();
    dirtyEd = true;
    status();
  };
  function setLayer(v) {
    S.layer = v;
    renderCtx();
    dirtyEd = true;
  }
  var toolName = (t) => (TOOLS.find((x) => x[0] === t) || [, ""])[1];
  function seg(id, items, cur) {
    return `<div class="seg" data-ctx="${id}">${items.map(([v, t, tt]) => `<button data-v="${v}" aria-pressed="${String(v) === String(cur)}"${tt ? ` title="${tt}"` : ""}>${t}</button>`).join("")}</div>`;
  }
  function renderCtx() {
    const t = S.tool, h = [`<span class="lbl">${esc(toolName(t))}</span>`];
    if (["pencil", "eraser", "line", "shade"].includes(t)) h.push(seg("brush", [[1, "1"], [2, "2"], [3, "3"], [4, "4"]], S.brush), '<span class="note" style="margin:0">кисть</span>');
    if (["pencil", "eraser", "line", "rect", "rectf", "ell", "ellf", "fill"].includes(t)) h.push(`<button class="mini" data-ctx="mirror" aria-pressed="${S.mirror}" title="Симметрия по X при рисовании">⇋ зеркало</button>`);
    if (t === "pencil") h.push(`<button class="mini" data-ctx="dither" aria-pressed="${S.dither}" title="Шахматный узор: основной и второй цвет">▚ дизеринг</button>`);
    if (["pencil", "eraser", "line", "rect", "rectf", "ell", "ellf", "fill", "picker"].includes(t)) {
      h.push('<span class="sep"></span>', seg("layer", [["col", "Цвет"], ["ins", "Глубина", "Утопленность пикселя от плоскости вида (X)"]], S.layer));
      if (S.layer === "ins") h.push(`<label class="chk" style="margin:0">на <input type="number" data-ctx="insVal" min="0" max="${MAXD - 1}" value="${S.insVal}"></label>`);
    }
    if (t === "grad") h.push(`<label class="chk" style="margin:0">с <input type="number" data-ctx="insA" min="0" max="${MAXD - 1}" value="${S.insA}"></label><label class="chk" style="margin:0">до <input type="number" data-ctx="insB" min="0" max="${MAXD - 1}" value="${S.insB}"></label>`);
    if (["select", "lasso", "wand", "move"].includes(t) || S.sel || S.float) {
      h.push('<span class="sep"></span>', '<button class="mini" data-tr="cw" title="Повернуть на 90° по часовой">⟳</button><button class="mini" data-tr="ccw" title="Против часовой">⟲</button><button class="mini" data-tr="fh" title="Отразить по горизонтали">⇆</button><button class="mini" data-tr="fv" title="Отразить по вертикали">⇅</button>');
      h.push(`<select data-ctx="floatto" style="height:28px"><option value="">в вид…</option>${VIEWS.map((q) => `<option value="${q}">${NAMES[q].toLowerCase()}</option>`).join("")}</select>`);
      if (S.float) h.push('<button class="mini" data-ctx="commit">Применить ⏎</button>');
    }
    if (t === "grab") {
      const o = resolveTransform(S.proj, S.fi, S.pid).off;
      h.push(`<span class="note" style="margin:0">смещение ${o.join(", ")}</span>`);
    }
    h.push('<span class="grow"></span>', `<span class="note" style="margin:0">${NAMES[S.activeView]}:</span><button class="mini" data-vop="clear" title="Очистить вид">✕</button><button class="mini" data-vop="fh" title="Отразить вид по горизонтали">⇆</button><button class="mini" data-vop="fv" title="Отразить вид по вертикали">⇅</button>`);
    h.push(`<select data-ctx="copyto" style="height:28px" title="Скопировать вид в другой"><option value="">копия в…</option>${VIEWS.filter((q) => q !== S.activeView).map((q) => `<option value="${q}">${NAMES[q].toLowerCase()}</option>`).join("")}</select>`);
    h.push(seg("layout", [["2x2", "▦", "Три вида и объём"], ["big", "◧", "Активный вид крупно"]], S.layout), '<button class="mini" data-ctx="fit" title="Вписать (F)">⤢</button>');
    $("ctx").innerHTML = h.join("");
  }
  $("ctx").addEventListener("click", (e) => {
    const tr = e.target.closest("[data-tr]");
    if (tr) {
      if (!ed.transform(tr.dataset.tr)) toast("Сначала выделите фрагмент");
      renderCtx();
      return;
    }
    const vop = e.target.closest("[data-vop]");
    if (vop) {
      viewOp(vop.dataset.vop);
      return;
    }
    const b = e.target.closest("button");
    if (!b) return;
    const sg = b.closest("[data-ctx]"), k = (sg || b).dataset.ctx;
    if (k === "brush") S.brush = +b.dataset.v;
    else if (k === "layer") setLayer(b.dataset.v);
    else if (k === "mirror") setMirror(!S.mirror);
    else if (k === "dither") S.dither = !S.dither;
    else if (k === "commit") ed.commitFloat();
    else if (k === "fit") ed.fit();
    else if (k === "layout") {
      S.layout = b.dataset.v;
      S.bigView = S.activeView;
      ed.fit();
    }
    renderCtx();
  });
  $("ctx").addEventListener("change", (e) => {
    const k = e.target.dataset.ctx, v = e.target.value;
    if (k === "insVal" || k === "insA" || k === "insB") {
      S[k] = Math.max(0, Math.min(MAXD - 1, +v | 0));
      dirtyEd = true;
    } else if (k === "floatto") {
      if (!v) return;
      if (!S.float && !ed.transform("none")) {
        toast("Сначала выделите фрагмент");
        renderCtx();
        return;
      }
      ed.moveFloatTo(v);
      renderCtx();
    } else if (k === "copyto") {
      if (!v) return;
      const s = S.activeView, { d } = part();
      if (viewSize(dims(), s).join() !== viewSize(dims(), v).join()) {
        toast("Виды разного размера: копия только между видами одной формы");
        renderCtx();
        return;
      }
      pushUndo("part");
      d.col[v] = d.col[s].slice();
      d.ins[v] = d.ins[s].slice();
      changed("part");
      renderCtx();
    }
  });
  function viewOp(op) {
    const q = S.activeView, { d, meta } = part(), [w, h] = viewSize(dims(), q);
    if (meta.locked) return toast("Часть заперта");
    pushUndo("part");
    for (const L of [d.col[q], d.ins[q]]) {
      const B = L.slice();
      if (op === "clear") L.fill(0);
      else for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) L[y * w + x] = op === "fh" ? B[y * w + w - 1 - x] : B[(h - 1 - y) * w + x];
    }
    changed("part");
  }
  function drawPal() {
    $("pal").innerHTML = S.proj.palette.map((c, i) => `<button class="sw${i + 1 === S.color2 ? " c2m" : ""}" data-i="${i + 1}" style="background:${c}" aria-pressed="${i + 1 === S.color}" title="${i + 1}: ${c} · правая кнопка — второй цвет" aria-label="Цвет ${i + 1}"></button>`).join("");
    $("palcol").value = S.proj.palette[S.color - 1] || "#000000";
    $("c1").style.background = S.proj.palette[S.color - 1] || "#000";
    $("c2").classList.toggle("none", !S.color2);
    $("c2").style.background = S.color2 ? S.proj.palette[S.color2 - 1] : "";
  }
  $("pal").addEventListener("click", (e) => {
    const b = e.target.closest(".sw");
    if (!b) return;
    S.color = +b.dataset.i;
    drawPal();
  });
  $("pal").addEventListener("contextmenu", (e) => {
    const b = e.target.closest(".sw");
    if (!b) return;
    e.preventDefault();
    S.color2 = S.color2 === +b.dataset.i ? 0 : +b.dataset.i;
    drawPal();
  });
  $("c2").onclick = $("c1").onclick = () => {
    if (!S.color2) return toast("Второй цвет: правая кнопка по цвету палитры");
    [S.color, S.color2] = [S.color2, S.color];
    drawPal();
  };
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
  $("palramp").onclick = () => {
    const base2 = hex2rgb(S.proj.palette[S.color - 1]), ramp = makeRamp(base2, 5, S.R.hue), add = [];
    for (const c of ramp) {
      const h = rgb2hex(...c.map((v) => Math.round(v)));
      if (!S.proj.palette.includes(h) && !add.includes(h)) add.push(h);
    }
    if (S.proj.palette.length + add.length > 64) return toast("В палитре не хватит места: максимум 64 цвета");
    pushUndo("proj");
    const i0 = S.proj.palette.indexOf(S.proj.palette[S.color - 1]);
    S.proj.palette.splice(i0 + 1, 0, ...add);
    remapAfterInsert(i0 + 1, add.length);
    drawPal();
    changed("all");
    toast(`Рампа: +${add.length} цвета рядом с выбранным`);
  };
  function remapAfterInsert(at, n) {
    if (!n) return;
    const fix = (a) => {
      for (let i = 0; i < a.length; i++) if (a[i] > at) a[i] += n;
    };
    for (const f of S.proj.frames) {
      for (const id in f.data) for (const q of VIEWS) fix(f.data[id].col[q]);
      for (const [i, v] of f.edits) if (v > at) f.edits.set(i, v + n);
    }
    for (const m of S.proj.parts) if (m.prim.c > at) m.prim.c += n;
    if (S.color2 > at) S.color2 += n;
  }
  var STYLES = {
    game: { name: "Игровой спрайт", sub: "рампы, контур, AO", R: { cam: "pixel", mode: "lit", ramp: "gen", outline: "ramp", inner: true, rim: true, clean: true, ao: 40, steps: 4, floorShadow: true, dither: false, snapPal: false, shadow: false, nmode: "face", aa: false } },
    tones: { name: "Три тона граней", sub: "верх, свет, тень", R: { cam: "pixel", mode: "tones", ramp: "gen", outline: "ramp", inner: true, rim: false, clean: true, ao: 0, floorShadow: false, nmode: "face", aa: false } },
    normal: { name: "Карта нормалей", sub: "скаты, без контура", R: { cam: "pixel", mode: "normal", nmode: "slope", outline: "none", inner: false, floorShadow: false, aa: false } },
    draft: { name: "Черновик", sub: "свободная камера", R: { cam: "free", mode: "lit", ramp: "off", outline: "none", inner: false, rim: false, clean: false, ao: 0, steps: 0, floorShadow: false, ppu: 2, aa: true } }
  };
  var myStyles = () => {
    try {
      return JSON.parse(ls.get("trivid-styles") || "[]");
    } catch (e) {
      return [];
    }
  };
  function renderStyles() {
    const mine = myStyles();
    $("styles").innerHTML = Object.entries(STYLES).map(([k, s]) => `<button data-st="${k}" aria-pressed="${S.style === k}"><b>${s.name}</b>${s.sub}</button>`).join("") + mine.map((s, i) => `<button data-my="${i}" aria-pressed="${S.style === "my" + i}" title="Правая кнопка — удалить"><b>${esc(s.name)}</b>свой</button>`).join("");
  }
  function applyStyle(k) {
    if (STYLES[k]) Object.assign(S.R, STYLES[k].R);
    else {
      const s = myStyles()[+k.slice(2)];
      if (!s) return;
      Object.assign(S.R, s.R);
    }
    S.style = k;
    renderStyles();
    syncShow();
    dirtyPv = true;
    dirtyStrip = true;
    save();
  }
  $("styles").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    applyStyle(b.dataset.st || "my" + b.dataset.my);
  };
  $("styles").oncontextmenu = (e) => {
    const b = e.target.closest("[data-my]");
    if (!b) return;
    e.preventDefault();
    const m = myStyles();
    m.splice(+b.dataset.my, 1);
    ls.set("trivid-styles", JSON.stringify(m));
    renderStyles();
  };
  $("stsave").onclick = () => {
    const name = prompt("Название стиля", "Мой стиль");
    if (!name) return;
    const m = myStyles();
    const R = { ...S.R };
    delete R.rot;
    delete R.pitch;
    m.push({ name: name.slice(0, 30), R });
    ls.set("trivid-styles", JSON.stringify(m));
    S.style = "my" + (m.length - 1);
    renderStyles();
  };
  var markCustom = () => {
    if (S.style && !S.style.startsWith("my")) {
      S.style = "";
      renderStyles();
    }
  };
  var fmt = { rot: (v) => v + "°", pitch: (v) => v + "°", laz: (v) => (v < 0 ? "−" + -v : v) + "°", lel: (v) => v + "°", amb: (v) => v + "%", ao: (v) => v + "%", steps: (v) => v == 0 ? "нет" : v, srad: (v) => v, ppu: (v) => v, k: (v) => v, hm: (v) => v + "k", hue: (v) => v + "°", xs: (v) => "×" + v, dirsN: (v) => v, dir0: (v) => v + "°", pad: (v) => v };
  var RANGES = ["rot", "pitch", "laz", "lel", "amb", "ao", "steps", "srad", "ppu", "k", "hm", "hue"];
  var CHECKS = ["dither", "snapPal", "shadow", "floorShadow", "inner", "cleanup", "flipg", "rim", "clean", "aa"];
  var SEGS = ["cam", "mode", "nmode", "outline", "ramp"];
  for (const k of RANGES) {
    $(k).addEventListener("input", (e) => {
      S.R[k] = +e.target.value;
      $(k + "v").textContent = fmt[k](S.R[k]);
      lowres = true;
      dirtyPv = true;
      if (k !== "rot" && k !== "pitch") markCustom();
    });
    $(k).addEventListener("change", () => {
      lowres = false;
      dirtyPv = true;
      dirtyStrip = true;
      save();
    });
  }
  for (const k of ["xs", "dirsN", "dir0", "pad"]) $(k).addEventListener("input", (e) => {
    $(k + "v").textContent = fmt[k](+e.target.value);
  });
  for (const k of ["mat", "outc"]) $(k).addEventListener("input", (e) => {
    S.R[k] = e.target.value;
    dirtyPv = dirtyStrip = true;
    markCustom();
    save();
  });
  $("cleanMin").addEventListener("change", (e) => {
    S.R.cleanMin = Math.max(1, Math.min(6, +e.target.value | 0));
    dirtyPv = dirtyStrip = true;
    markCustom();
    save();
  });
  for (const k of CHECKS) $(k).addEventListener("change", (e) => {
    S.R[k] = e.target.checked;
    dirtyPv = dirtyStrip = true;
    markCustom();
    save();
  });
  for (const k of SEGS) $(k).addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    S.R[k] = b.dataset.v;
    syncShow();
    dirtyPv = dirtyStrip = true;
    markCustom();
    save();
  });
  function syncShow() {
    for (const k of SEGS) $(k).querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === S.R[k]));
    $("freebox").classList.toggle("hide", S.R.cam !== "free");
    $("pixbox").classList.toggle("hide", S.R.cam !== "pixel");
    $("litbox").classList.toggle("hide", !["lit", "flat", "shadow", "tones"].includes(S.R.mode));
    $("flipbox").classList.toggle("hide", S.R.mode !== "normal");
    $("srow").classList.toggle("hide", S.R.nmode !== "slope");
    for (const k of RANGES) {
      const v = Math.round(S.R[k]);
      $(k).value = v;
      $(k + "v").textContent = fmt[k](v);
    }
    for (const k of ["mat", "outc"]) $(k).value = S.R[k];
    for (const k of CHECKS) $(k).checked = !!S.R[k];
    $("cleanMin").value = S.R.cleanMin;
    const ang = Math.round(S.R.rot / 45) * 45 % 360;
    $("strip").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.a === ang));
  }
  function renderFrames() {
    const id = S.pid;
    $("frames").innerHTML = S.proj.frames.map((f, i) => {
      const d2 = f.data[id], key = d2 && d2.key !== false;
      return `<button class="fr${i === S.fi ? " cur" : ""}" data-f="${i}" title="Кадр ${i + 1}${key ? " · ключ" : ""}">${i + 1}<i class="${key ? "k" : ""}"></i></button>`;
    }).join("");
    $("fps").value = S.proj.fps;
    $("fplay").setAttribute("aria-pressed", S.playing);
    $("fplay").textContent = S.playing ? "Стоп" : "Играть";
    const { d } = part();
    $("fkey").checked = d.key !== false;
    $("ease").value = S.proj.ease || "smooth";
    $("loop").checked = S.proj.loop !== false;
    $("onion").checked = S.onion;
  }
  var goFrame = (i) => {
    ed.commitFloat();
    S.sel = null;
    S.fi = (i + S.proj.frames.length) % S.proj.frames.length;
    changed("view");
    dirtyPanels = true;
  };
  $("frames").onclick = (e) => {
    const b = e.target.closest("[data-f]");
    if (b) goFrame(+b.dataset.f);
  };
  var addFrame = () => {
    pushUndo("proj");
    S.proj.frames.splice(S.fi + 1, 0, cloneFrame(S.proj.frames[S.fi]));
    S.fi++;
    changed("all");
  };
  var delFrame = () => {
    if (S.proj.frames.length < 2) return toast("Это единственный кадр");
    pushUndo("proj");
    S.proj.frames.splice(S.fi, 1);
    S.fi = Math.min(S.fi, S.proj.frames.length - 1);
    changed("all");
  };
  var togglePlay = () => {
    S.playing = !S.playing;
    S.pf = S.fi;
    dirtyPanels = true;
    dirtyPv = true;
  };
  $("fadd").onclick = addFrame;
  $("fdel").onclick = delFrame;
  $("fplay").onclick = togglePlay;
  $("fps").oninput = (e) => {
    S.proj.fps = Math.max(1, Math.min(30, +e.target.value | 0));
    save();
  };
  function toggleKey(v) {
    const { d } = part();
    pushUndo("part");
    if (v === void 0) v = d.key === false;
    if (v && d.key === false) {
      const r = resolveTransform(S.proj, S.fi, S.pid);
      d.off = r.off.slice();
      d.rot = r.rot.slice();
    }
    d.key = v;
    changed("part");
    dirtyPanels = true;
  }
  $("fkey").onchange = (e) => toggleKey(e.target.checked);
  $("ease").onchange = (e) => {
    pushUndo("proj");
    S.proj.ease = e.target.value;
    changed("all");
  };
  $("loop").onchange = (e) => {
    pushUndo("proj");
    S.proj.loop = e.target.checked;
    changed("all");
  };
  $("onion").onchange = (e) => {
    S.onion = e.target.checked;
    dirtyEd = true;
  };
  var KINDN = { views: "три вида", lathe: "вращение", extrude: "выдавливание", prim: "примитив" };
  var PRIMN = { box: "коробка", cylinder: "цилиндр", sphere: "шар", cone: "конус", wedge: "клин" };
  var thumbs = /* @__PURE__ */ new Map();
  function renderParts() {
    $("parts").innerHTML = S.proj.parts.map((m, i) => {
      const t = thumbs.get(m.id);
      return `<div class="part${m.id === S.pid ? " cur" : ""}" data-id="${esc(m.id)}" role="button" tabindex="0" aria-label="Часть ${esc(m.name)}">
      ${t ? `<img alt="" src="${t.url}">` : '<span class="ph"></span>'}
      <span class="nm"><b>${esc(m.name)}</b><small>${m.mode === "sub" ? "вычесть · " : ""}${KINDN[m.kind]}${m.rep && m.rep.n > 1 ? " ×" + m.rep.n : ""}${m.mirror ? " · зеркало" : ""}</small></span>
      <span class="ic"><button data-a="vis" aria-pressed="${m.visible}" title="Показывать">👁</button><button data-a="solo" aria-pressed="${S.solo === m.id}" title="Только эта часть">◎</button><button data-a="lock" aria-pressed="${!!m.locked}" title="Запереть от правки">🔒</button><button data-a="up" title="Выше" ${i ? "" : "disabled"}>↑</button><button data-a="del" title="Удалить">✕</button></span></div>`;
    }).join("");
  }
  var selectPart = (id) => {
    if (S.pid === id) return;
    ed.commitFloat();
    S.sel = null;
    S.pid = id;
    dirtyPanels = dirtyProps = dirtyEd = true;
    status();
  };
  $("parts").addEventListener("click", (e) => {
    const row = e.target.closest(".part");
    if (!row) return;
    const id = row.dataset.id, a = e.target.closest("[data-a]") && e.target.closest("[data-a]").dataset.a, m = S.proj.parts.find((p) => p.id === id);
    if (!a) {
      selectPart(id);
      return;
    }
    if (a === "solo") {
      S.solo = S.solo === id ? null : id;
      vol = null;
      changed("view");
      dirtyPanels = true;
      return;
    }
    pushUndo("proj");
    const i = S.proj.parts.indexOf(m);
    if (a === "vis") m.visible = !m.visible;
    else if (a === "lock") m.locked = !m.locked;
    else if (a === "up" && i > 0) [S.proj.parts[i - 1], S.proj.parts[i]] = [S.proj.parts[i], S.proj.parts[i - 1]];
    else if (a === "del") {
      if (!removePart(S.proj, id)) {
        undo.pop();
        return toast("Последнюю часть удалить нельзя");
      }
      if (S.pid === id) S.pid = S.proj.parts[0].id;
      if (S.solo === id) S.solo = null;
    }
    changed("all");
  });
  $("parts").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.classList.contains("part")) selectPart(e.target.dataset.id);
  });
  function newPart(opts) {
    pushUndo("proj");
    const m = addPart(S.proj, opts);
    S.pid = m.id;
    if (opts && opts.kind === "prim") m.prim.c = S.color;
    changed("all");
    showTab("parts");
    return m;
  }
  $("padd").onclick = () => newPart({});
  var dupPart = () => {
    const cur = part().meta;
    newPart({ from: cur.id, name: cur.name + " — копия", kind: cur.kind, mode: cur.mode });
  };
  $("pdup").onclick = dupPart;
  var v3 = (k, v, step = 1) => `<span class="v3">${[0, 1, 2].map((i) => `<input type="number" data-p="${k}" data-i="${i}" step="${step}" value="${Math.round(v[i] * 100) / 100}" aria-label="${k} ${"XYZ"[i]}">`).join("")}</span>`;
  var opt = (list, cur) => Object.entries(list).map(([k, t]) => `<option value="${k}" ${k === String(cur) ? "selected" : ""}>${t}</option>`).join("");
  function renderProps() {
    if ($("pprops").contains(document.activeElement)) return;
    const { meta: m, d } = part(), tr = resolveTransform(S.proj, S.fi, m.id), g = dims(), sizes = Object.fromEntries(SIZES.map((s) => [s, s]));
    const h = [`<h2>«${esc(m.name)}»</h2><div class="prop">
    <span>Название</span><input type="text" data-p="name" value="${esc(m.name)}">
    <span>Действие</span><select data-p="mode">${opt({ add: "добавить объём", sub: "вычесть из собранного" }, m.mode)}</select>
    <span>Форма</span><select data-p="kind">${opt({ views: "по трём видам", lathe: "тело вращения", extrude: "выдавливание вида", prim: "примитив" }, m.kind)}</select>`];
    if (m.kind === "lathe") h.push('<span></span><span class="note" style="margin:0">Профиль — вид спереди (правая половина), вид сверху подрезает.</span>');
    if (m.kind === "extrude") h.push(`<span>Вид</span><select data-p="ext.view">${opt({ front: "спереди", side: "сбоку", top: "сверху" }, m.ext.view)}</select><span>Глубина</span><span class="v3"><input type="number" data-p="ext.from" value="${m.ext.from}" aria-label="от"><input type="number" data-p="ext.to" value="${m.ext.to}" aria-label="до"></span>`);
    if (m.kind === "prim") h.push(`<span>Примитив</span><select data-p="prim.type">${opt(PRIMN, m.prim.type)}</select><span>Размер</span>${v3("prim.size", m.prim.size)}<span>Центр</span>${v3("prim.pos", m.prim.pos, 0.5)}<span>Цвет</span><select data-p="prim.c">${S.proj.palette.map((c, i) => `<option value="${i + 1}" ${i + 1 === m.prim.c ? "selected" : ""}>${i + 1} · ${c}</option>`).join("")}</select>`);
    h.push(`<span>Зеркало</span><label class="chk" style="margin:0"><input type="checkbox" data-p="mirror" ${m.mirror ? "checked" : ""}> отразить по X</label>
    <span>Поворот</span><select data-p="rot90">${opt({ 0: "0°", 1: "90°", 2: "180°", 3: "270°" }, m.rot90 | 0)}</select>
    <span>Фаска</span><select data-p="bevel">${opt({ 0: "нет", 1: "1", 2: "2", 3: "3" }, m.bevel | 0)}</select>
    <span>Повтор</span><input type="number" data-p="rep.n" min="1" max="64" value="${m.rep.n}">
    <span>Шаг повтора</span>${v3("rep.step", m.rep.step)}
    <span>Ось вращения</span>${v3("pivot", m.pivot, 0.5)}
    </div><h2>В кадре ${S.fi + 1}${d.key === false ? " · между ключами" : ""}</h2><div class="prop">
    <span>Смещение</span>${v3("off", tr.off)}
    <span>Поворот, °</span>${v3("rot", tr.rot.map((v) => Math.round(v)), 5)}
    <span></span><label class="chk" style="margin:0"><input type="checkbox" data-p="key" ${d.key !== false ? "checked" : ""}> ключевой кадр</label>
    </div><h2>Сетка проекта</h2><div class="prop"><span>Ш × В × Г</span><span class="v3"><select data-g="W">${opt(sizes, g.W)}</select><select data-g="H">${opt(sizes, g.H)}</select><select data-g="D">${opt(sizes, g.D)}</select></span>
    <span></span><span class="note" style="margin:0">Виды пересчитываются под новый размер.</span></div>`);
    $("pprops").innerHTML = h.join("");
  }
  $("pprops").addEventListener("change", (e) => {
    const t = e.target, p = t.dataset.p, gk = t.dataset.g;
    if (gk) {
      const g = dims();
      g[gk] = +t.value;
      pushUndo("proj");
      resampleProject(S.proj, g.W, g.H, g.D);
      S.sel = S.float = null;
      S.sliceY = Math.min(S.sliceY, g.H - 1);
      ed.fit();
      changed("all");
      t.blur();
      return;
    }
    if (!p) return;
    const { meta: m, d } = part(), num2 = +t.value, i = t.dataset.i !== void 0 ? +t.dataset.i : -1;
    if (p === "off" || p === "rot" || p === "key") {
      pushUndo("part");
      if (d.key === false) {
        const r = resolveTransform(S.proj, S.fi, m.id);
        d.off = r.off.slice();
        d.rot = r.rot.slice();
      }
      if (p === "key") {
        d.key = t.checked;
        dirtyPanels = true;
      } else {
        d[p][i] = p === "off" ? Math.max(-MAXD, Math.min(MAXD, Math.round(num2))) : (num2 % 360 + 360) % 360;
        d.key = true;
      }
      t.blur();
      changed("part");
      return;
    }
    pushUndo("proj");
    const [a, b] = p.split(".");
    if (p === "name") m.name = t.value.slice(0, 60) || "Часть";
    else if (p === "mirror") m.mirror = t.checked;
    else if (p === "mode" || p === "kind") m[p] = t.value;
    else if (p === "ext.view" || p === "prim.type") m[a][b] = t.value;
    else if (i >= 0) {
      const arr = b ? m[a][b] : m[a];
      arr[i] = a === "prim" && b === "size" ? Math.max(1, Math.round(num2)) : num2;
    } else if (b) m[a][b] = a === "rep" ? Math.max(1, Math.min(64, num2 | 0)) : num2 | 0;
    else m[p] = num2 | 0;
    if (p === "kind" && m.kind === "prim" && !m.prim.c) m.prim.c = S.color;
    t.blur();
    changed("all");
  });
  var sl = $("slice");
  var slx = sl.getContext("2d");
  function drawSlice() {
    const { W, H, D } = dims(), c = Math.max(3, Math.floor(512 / Math.max(W, D)));
    if (sl.width !== W * c || sl.height !== D * c) {
      sl.width = W * c;
      sl.height = D * c;
    }
    sl.style.aspectRatio = W + "/" + D;
    $("sy").max = H - 1;
    const v = vol;
    if (!v) return;
    const pal = S.proj.palette, y = Math.min(S.sliceY, H - 1), ed2 = S.proj.frames[S.fi].edits, WH = W * H;
    slx.fillStyle = "#9a9a9a";
    slx.fillRect(0, 0, W * c, D * c);
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      if ((x >> 2) + (z >> 2) & 1) {
        slx.fillStyle = "#a9a9a9";
        slx.fillRect(x * c, z * c, c, c);
      }
      const below = y > 0 ? v.occ[x + W * (y - 1) + WH * z] : 0, here = v.occ[x + W * y + WH * z];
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
      const x = i % W, yy = (i / W | 0) % H, z = i / WH | 0;
      if (yy !== y) continue;
      slx.beginPath();
      slx.arc(x * c + c / 2, z * c + c / 2, val ? c / 5 : c / 3.3, 0, 7);
      slx.fill();
    }
    if (c >= 6) {
      slx.strokeStyle = "rgba(0,0,0,.15)";
      slx.beginPath();
      for (let i = 1; i < W; i++) {
        slx.moveTo(i * c + 0.5, 0);
        slx.lineTo(i * c + 0.5, D * c);
      }
      for (let i = 1; i < D; i++) {
        slx.moveTo(0, i * c + 0.5);
        slx.lineTo(W * c, i * c + 0.5);
      }
      slx.stroke();
    }
    slx.fillStyle = "rgba(0,0,0,.55)";
    slx.font = "600 13px system-ui";
    slx.fillText("перед ↓", 4, D * c - 5);
    $("editinfo").textContent = "Правок в кадре: " + cnt;
  }
  var slDrag = null;
  var slCell = (e) => {
    const r = sl.getBoundingClientRect(), { W, D } = dims();
    return [Math.floor((e.clientX - r.left) / r.width * W), Math.floor((e.clientY - r.top) / r.height * D)];
  };
  function slApply(e) {
    const [x, z] = slCell(e), { W, H, D } = dims();
    if (x < 0 || z < 0 || x >= W || z >= D) return;
    const i = x + W * (S.sliceY + H * z);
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
  var worker = null;
  var busy = null;
  var reqId = 0;
  var lowres = false;
  var lastMs = 0;
  var sent = /* @__PURE__ */ new Set();
  var stripQ = [];
  try {
    if (window.TRIVID_WORKER_URL) worker = new Worker(window.TRIVID_WORKER_URL);
    else if (window.TRIVID_WORKER) worker = new Worker(URL.createObjectURL(new Blob([window.TRIVID_WORKER], { type: "text/javascript" })));
    if (worker) {
      worker.onmessage = (e) => {
        const m = e.data, job = busy;
        if (!job || m.req !== job.req) return;
        busy = null;
        if (m.type === "miss") {
          sent.clear();
          sendJob(job);
          return;
        }
        lastMs = m.ms;
        job.cb(m);
        pump();
      };
      worker.onerror = () => {
        worker = null;
        const j = busy;
        busy = null;
        if (j) sendJob(j);
      };
    }
  } catch (e) {
    worker = null;
  }
  var volMsg = (v) => ({ W: v.W, H: v.H, D: v.D, occ: v.occ, cx: v.cx, cy: v.cy, cz: v.cz, pid: v.pid, count: v.count, minY: v.minY, bbox: v.bbox });
  function sendJob(job) {
    if (worker) {
      if (!sent.has(job.key)) {
        worker.postMessage({ type: "vol", key: job.key, vol: volMsg(job.v) });
        sent.add(job.key);
        if (sent.size > 60) sent.delete(sent.values().next().value);
      }
      job.req = ++reqId;
      job.at = performance.now();
      busy = job;
      worker.postMessage({ type: "render", req: job.req, key: job.key, s: job.s, angle: job.angle, palette: S.proj.palette });
    } else {
      const t0 = performance.now(), out = render(job.v, makeCamera(dims(), job.s, job.angle), job.s, S.proj.palette);
      lastMs = performance.now() - t0;
      job.cb(out);
    }
  }
  function pump() {
    if (busy) {
      if (performance.now() - busy.at > 6e3) busy = null;
      else return;
    }
    if (dirtyPv) {
      dirtyPv = false;
      sendJob(mainJob());
      return;
    }
    if (stripQ.length && !lowres) sendJob(stripQ.shift());
  }
  function previewSettings() {
    const s = { ...S.R, h: S.R.k * S.R.hm };
    if (lowres) {
      if (s.cam === "free") {
        s.ppu = 1;
        s.aa = false;
      }
      s.nmode = "face";
      s.shadow = false;
    }
    if (S.pvMode === "light") s.buffers = true;
    return s;
  }
  var lastRes = null;
  function mainJob() {
    const fi = S.playing ? S.pf : S.fi, v = S.solo ? volFor(fi, S.solo) : volFor(fi), key = fi + ":" + ver + ":" + (S.solo || "");
    const s = previewSettings(), angle = S.R.cam === "pixel" ? Math.round(S.R.rot / 45) * 45 : S.R.rot;
    return { key, v, s, angle, cb: (out) => {
      lastRes = { ...out, s: { ...s, angle, fi }, v };
      drawPreviewImage();
      dirtyEd = true;
      status();
    } };
  }
  var pv = $("pv");
  var pctx = pv.getContext("2d");
  var pvbg = $("pvbg");
  var pvov = $("pvov");
  var octx = pvov.getContext("2d");
  var off = document.createElement("canvas");
  var pvGeo = { k: 1, ox: 0, oy: 0 };
  var relit = null;
  function drawPreviewImage() {
    const r = lastRes;
    if (!r) return;
    off.width = r.W;
    off.height = r.H;
    let px = r.rgba;
    if (S.pvMode === "light" && r.nrm && S.light) {
      relit = relight(r, r.W, r.H, S.light, S.R.amb / 100, relit && relit.length === r.W * r.H * 4 ? relit : void 0);
      px = relit;
    }
    off.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(px), r.W, r.H), 0, 0);
    const box = $("pvwrap").getBoundingClientRect(), dpr = window.devicePixelRatio || 1, sz = Math.max(10, Math.floor(box.width * dpr));
    if (pv.width !== sz) {
      pv.width = pv.height = pvov.width = pvov.height = sz;
    }
    const kf = Math.max(1, Math.floor(sz / Math.max(r.W, r.H))) * S.pvZoom * (r.s.cam === "free" && lowres ? S.R.ppu || 1 : 1);
    const ox = Math.floor((sz - r.W * kf) / 2), oy = Math.floor((sz - r.H * kf) / 2);
    pvGeo = { k: kf, ox, oy, W: r.W, H: r.H };
    pctx.imageSmoothingEnabled = false;
    pctx.clearRect(0, 0, sz, sz);
    pctx.drawImage(off, ox, oy, r.W * kf, r.H * kf);
    if (pvbg.width !== sz) {
      pvbg.width = pvbg.height = sz;
      const b = pvbg.getContext("2d"), c = Math.max(8, sz / 12 | 0);
      for (let y = 0; y < sz; y += c) for (let x = 0; x < sz; x += c) {
        b.fillStyle = x / c + y / c & 1 ? "#8c8c8c" : "#a8a8a8";
        b.fillRect(x, y, c, c);
      }
    }
    drawPvOverlay();
  }
  function drawPvOverlay() {
    octx.clearRect(0, 0, pvov.width, pvov.height);
    const r = lastRes;
    if (!r) return;
    const dpr = window.devicePixelRatio || 1, { k, ox, oy } = pvGeo;
    if (S.pvMode === "light" && S.light) {
      octx.fillStyle = "#ffd34d";
      octx.strokeStyle = "#000";
      octx.lineWidth = dpr;
      octx.beginPath();
      octx.arc(ox + S.light[0] * k, oy + S.light[1] * k, 6 * dpr, 0, 7);
      octx.fill();
      octx.stroke();
      return;
    }
    const v = r.v, g = { W: v.W, H: v.H, D: v.D }, cam = makeCamera(g, r.s, r.s.angle);
    const P = (p) => {
      const q = cam.project(p);
      return [ox + q[0] * k, oy + q[1] * k];
    }, y0 = v.count ? v.minY : 0;
    octx.lineWidth = dpr;
    octx.strokeStyle = "rgba(30,30,40,.5)";
    octx.setLineDash([4 * dpr, 4 * dpr]);
    octx.beginPath();
    [[0, y0, 0], [g.W, y0, 0], [g.W, y0, g.D], [0, y0, g.D]].map(P).forEach(([x, y], i) => i ? octx.lineTo(x, y) : octx.moveTo(x, y));
    octx.closePath();
    octx.stroke();
    octx.setLineDash([]);
    const a = P([g.W / 2, y0, g.D]), b = P([g.W / 2, y0, g.D * 1.25]);
    octx.strokeStyle = octx.fillStyle = "#c8432b";
    octx.lineWidth = 2 * dpr;
    octx.beginPath();
    octx.moveTo(...a);
    octx.lineTo(...b);
    octx.stroke();
    octx.font = `600 ${11 * dpr}px "Golos Text",sans-serif`;
    octx.fillText("перед", b[0] + 5 * dpr, b[1] + 4 * dpr);
    if (hoverVox) {
      const { x, y, z } = hoverVox, pts = [[x, y + 1, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]].map(P);
      octx.strokeStyle = "#ffd34d";
      octx.lineWidth = 2 * dpr;
      octx.beginPath();
      pts.forEach(([X, Y], i) => i ? octx.lineTo(X, Y) : octx.moveTo(X, Y));
      octx.closePath();
      octx.stroke();
    }
  }
  var pvXY = (e) => {
    const b = pvov.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    return [((e.clientX - b.left) * dpr - pvGeo.ox) / pvGeo.k, ((e.clientY - b.top) * dpr - pvGeo.oy) / pvGeo.k];
  };
  var pvPick = (e) => {
    const r = lastRes;
    if (!r) return null;
    const [fx, fy] = pvXY(e), x = Math.floor(fx), y = Math.floor(fy);
    if (x < 0 || y < 0 || x >= r.W || y >= r.H) return null;
    const i = y * r.W + x;
    return r.hitI[i] >= 0 ? { idx: r.hitI[i], face: r.face[i], pid: r.pid ? r.pid[i] : 0 } : null;
  };
  function idxXYZ(idx) {
    const { W, H } = dims();
    return { x: idx % W, y: (idx / W | 0) % H, z: idx / (W * H) | 0 };
  }
  function voxApply(e) {
    const h = pvPick(e);
    if (!h) return;
    const { W, H, D } = dims(), ed2 = S.proj.frames[S.fi].edits;
    let idx = h.idx;
    if (S.pvMode === "add") {
      const ax = h.face >> 1, sg = h.face & 1 ? 1 : -1, c = idxXYZ(idx), arr = [c.x, c.y, c.z];
      arr[ax] -= sg;
      if (arr[0] < 0 || arr[1] < 0 || arr[2] < 0 || arr[0] >= W || arr[1] >= H || arr[2] >= D) return;
      idx = arr[0] + W * (arr[1] + H * arr[2]);
    }
    const key = idx + ":" + S.pvMode;
    if (pd.done.has(key)) return;
    pd.done.add(key);
    ed2.set(idx, S.pvMode === "del" ? 0 : S.color);
    changed("edits");
  }
  var pd = null;
  var pvw = $("pvwrap");
  pvw.addEventListener("contextmenu", (e) => e.preventDefault());
  pvw.addEventListener("pointerdown", (e) => {
    pvw.setPointerCapture(e.pointerId);
    if (S.pvMode === "light") {
      pd = { light: true };
      setLight(e);
      return;
    }
    if (S.pvMode !== "orbit") {
      pushUndo("edits");
      pd = { vox: true, done: /* @__PURE__ */ new Set() };
      voxApply(e);
      return;
    }
    pd = { x: e.clientX, y: e.clientY, base: { r: S.R.rot, p: S.R.pitch }, moved: 0 };
  });
  function setLight(e) {
    const r = lastRes;
    if (!r) return;
    const [x, y] = pvXY(e);
    S.light = [x, y, Math.max(r.W, r.H) * 0.35, Math.max(r.W, r.H) * 1.2];
    drawPreviewImage();
  }
  pvw.addEventListener("pointermove", (e) => {
    if (!pd) {
      if (S.pvMode === "light") return;
      const h = pvPick(e), nv = h ? { ...idxXYZ(h.idx), pid: h.pid } : null;
      if ((nv && nv.x + "," + nv.y + "," + nv.z) !== (hoverVox && hoverVox.x + "," + hoverVox.y + "," + hoverVox.z)) {
        hoverVox = nv;
        dirtyEd = true;
        drawPvOverlay();
        status();
      }
      return;
    }
    if (pd.light) {
      setLight(e);
      return;
    }
    if (pd.vox) {
      voxApply(e);
      return;
    }
    const dx = e.clientX - pd.x, dy = e.clientY - pd.y;
    pd.moved = Math.max(pd.moved, Math.abs(dx) + Math.abs(dy));
    if (pd.moved > 4) {
      if (!lowres) lowres = true;
      rotateBy(pd.base, dx, dy);
    }
  });
  var pvUp = (e) => {
    if (pd && !pd.vox && !pd.light) {
      if (pd.moved <= 4) {
        const h = pvPick(e);
        if (h && h.pid > 0 && h.pid !== 255) {
          const m = S.proj.parts[h.pid - 1];
          if (m) {
            selectPart(m.id);
            toast("Часть: " + m.name);
          }
        }
      } else {
        lowres = false;
        dirtyPv = true;
        dirtyStrip = true;
        save();
      }
    }
    pd = null;
  };
  pvw.addEventListener("pointerup", pvUp);
  pvw.addEventListener("pointercancel", pvUp);
  pvw.addEventListener("pointerleave", () => {
    if (hoverVox) {
      hoverVox = null;
      dirtyEd = true;
      drawPvOverlay();
      status();
    }
  });
  function setPvMode(m) {
    S.pvMode = m;
    $("pvmode").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x.dataset.v === m));
    pvw.classList.toggle("vox", ["add", "del", "paint"].includes(m));
    pvw.classList.toggle("light", m === "light");
    if (m === "light" && !S.light) S.light = null;
    dirtyPv = true;
  }
  $("pvmode").onclick = (e) => {
    const b = e.target.closest("button");
    if (b) setPvMode(b.dataset.v);
  };
  var setZoom = (z) => {
    S.pvZoom = Math.max(1, Math.min(6, z));
    $("zoomv").textContent = S.pvZoom;
    drawPreviewImage();
  };
  $("zin").onclick = () => setZoom(S.pvZoom + 1);
  $("zout").onclick = () => setZoom(S.pvZoom - 1);
  pvw.addEventListener("wheel", (e) => {
    e.preventDefault();
    setZoom(S.pvZoom + (e.deltaY < 0 ? 1 : -1));
  }, { passive: false });
  var DIRS = [[0, "↓"], [45, "↙"], [90, "←"], [135, "↖"], [180, "↑"], [225, "↗"], [270, "→"], [315, "↘"]];
  $("strip").innerHTML = DIRS.map(([a, t]) => `<button data-a="${a}" title="${a}°" aria-label="Направление ${a}°"><canvas width="8" height="8"></canvas><span>${t}</span></button>`).join("");
  $("strip").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    S.R.rot = +b.dataset.a;
    syncShow();
    dirtyPv = true;
    save();
  };
  function queueStrip() {
    stripQ.length = 0;
    const fi = S.fi, v = S.solo ? volFor(fi, S.solo) : volFor(fi), key = fi + ":" + ver + ":" + (S.solo || "");
    const s = { ...S.R, h: S.R.k * S.R.hm, ppu: 1, aa: false, buffers: false };
    DIRS.forEach(([a], i) => stripQ.push({ key, v, s, angle: a, cb: (out) => {
      const c = $("strip").children[i].querySelector("canvas");
      c.width = out.W;
      c.height = out.H;
      c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(out.rgba), out.W, out.H), 0, 0);
    } }));
  }
  var thumbAt = 0;
  function nextThumb() {
    if (document.querySelector("[data-pane=parts].hide")) return;
    const m = S.proj.parts.find((p) => {
      const t = thumbs.get(p.id);
      return !t || t.ver !== ver;
    });
    if (!m) return;
    const v = buildVolume(S.proj, S.fi, { solo: m.id }), g = dims();
    const s = { ...DEFAULTS, ...STYLES.game.R, floorShadow: false, ao: 20, k: 1, h: 2 }, o = render(v, makeCamera(g, s, 45), s, S.proj.palette);
    thumbs.set(m.id, { ver, url: v.count ? cropURL(o) : "" });
    const img = document.querySelector(`.part[data-id="${CSS.escape(m.id)}"] img, .part[data-id="${CSS.escape(m.id)}"] .ph`);
    if (img && v.count) {
      if (img.tagName === "IMG") img.src = thumbs.get(m.id).url;
      else img.outerHTML = `<img alt="" src="${thumbs.get(m.id).url}">`;
    }
  }
  function cropURL(o) {
    let x0 = o.W, y0 = o.H, x1 = -1, y1 = -1;
    for (let y = 0; y < o.H; y++) for (let x = 0; x < o.W; x++) if (o.rgba[(y * o.W + x) * 4 + 3]) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    if (x1 < 0) return "";
    const w = x1 - x0 + 1, h = y1 - y0 + 1, n = Math.max(w, h), c = document.createElement("canvas");
    c.width = c.height = n;
    c.getContext("2d").drawImage(canvasFromRGBA(o.W, o.H, o.rgba), x0, y0, w, h, n - w >> 1, n - h >> 1, w, h);
    return c.toDataURL();
  }
  function showTab(t) {
    document.querySelectorAll(".tabs button").forEach((x) => x.setAttribute("aria-selected", x.dataset.tab === t));
    document.querySelectorAll("[data-pane]").forEach((p) => p.classList.toggle("hide", p.dataset.pane !== t));
    if (t === "vox") drawSlice();
    if (t === "out") renderProjects();
    if (t === "parts") dirtyProps = dirtyPanels = true;
  }
  document.querySelector(".tabs").onclick = (e) => {
    const b = e.target.closest("button");
    if (b) showTab(b.dataset.tab);
  };
  var toggleSide = () => {
    $("app").classList.toggle("collapsed");
    ls.set("trivid-side", $("app").classList.contains("collapsed") ? "0" : "1");
  };
  $("sidebtn").onclick = toggleSide;
  if (ls.get("trivid-side") === "0") $("app").classList.add("collapsed");
  function status() {
    const v = vol, g = dims(), { meta } = part(), out = [`<b>${esc(meta.name)}</b>`];
    if (!hoverInfo && !hoverVox) out.push(esc(TOOLHINT[S.tool] || ""));
    if (hoverInfo) {
      const { d } = part(), [w] = viewSize(g, hoverInfo.q), i = hoverInfo.ly * w + hoverInfo.lx;
      out.push(`${NAMES[hoverInfo.q]} ${hoverInfo.lx}, ${hoverInfo.ly}${d.ins[hoverInfo.q][i] ? " · глубина " + d.ins[hoverInfo.q][i] : ""}`);
    }
    if (hoverVox) {
      const m = hoverVox.pid === 255 ? { name: "ручная правка" } : S.proj.parts[hoverVox.pid - 1];
      out.push(`воксель ${hoverVox.x}, ${hoverVox.y}, ${hoverVox.z}${m ? " · " + esc(m.name) : ""}`);
    }
    if (v) out.push(`вокселей ${v.count} · ${g.W}×${g.H}×${g.D}`);
    if (S.mirror && v) {
      const a = asymmetry(v);
      out.push(a ? `асимметрия ${a}` : "симметрично");
    }
    if (S.solo) out.push("только одна часть");
    if (lastMs) out.push(`рендер ${Math.round(lastMs)} мс`);
    out.push(`кадр ${S.fi + 1}/${S.proj.frames.length}`);
    $("status").innerHTML = out.map((s) => `<span>${s}</span>`).join("");
  }
  var saveT = 0;
  var dbOK = true;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(saveNow, 700);
  }
  async function saveNow() {
    const data = serialize(S.proj, { view: { ...S.R, pvZoom: S.pvZoom, style: S.style, layout: S.layout } });
    let thumb = "";
    try {
      const v = volFor(S.fi), g = dims(), s = { ...S.R, h: S.R.k * S.R.hm, cam: "free", ppu: Math.min(1, 48 / Math.max(g.W, g.H, g.D)), aa: false };
      const o = render(v, freeCamera(g, 45, 30, s.ppu), s, S.proj.palette);
      thumb = canvasFromRGBA(o.W, o.H, o.rgba).toDataURL();
    } catch (e) {
    }
    const refs = {};
    for (const q in S.refs) if (S.refs[q]) refs[q] = { url: S.refs[q].url, opacity: S.refs[q].opacity };
    if (!S.projectId) S.projectId = newId();
    const ok = dbOK && await idb.put({ id: S.projectId, name: S.name, updated: Date.now(), thumb, data, refs });
    if (!ok) {
      dbOK = false;
      ls.set("trivid-v3", JSON.stringify(data));
    }
    ls.set("trivid-last", S.projectId);
    if (document.querySelector("[data-pane=out]:not(.hide)")) renderProjects();
  }
  async function renderProjects() {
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
    S.solo = null;
    S.name = name || "Без названия";
    S.projectId = id || null;
    if (view) {
      for (const k in DEFAULTS) if (k in view && typeof view[k] === typeof DEFAULTS[k]) S.R[k] = view[k];
      if (typeof view.hm === "number") S.R.hm = view.hm;
      if (typeof view.style === "string") S.style = view.style;
      if (view.layout === "big" || view.layout === "2x2") S.layout = view.layout;
      if (view.pvZoom >= 1 && view.pvZoom <= 6) S.pvZoom = view.pvZoom | 0;
    }
    $("zoomv").textContent = S.pvZoom;
    $("pname").value = S.name;
    S.mirror = !!project.sym;
    S.sliceY = Math.min(S.sliceY, project.H - 1);
    thumbs.clear();
    S.color = Math.min(S.color, project.palette.length);
    if (S.color2 > project.palette.length) S.color2 = 0;
    undo = [];
    redo = [];
    drawPal();
    renderStyles();
    syncShow();
    renderCtx();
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
  async function newProject2(W = 32, H = W, D = W) {
    await saveNow();
    loadProject(newProject(W, H, D), null, "Новый проект", null);
    await saveNow();
  }
  async function openExample(k) {
    await saveNow();
    loadProject(example(k), null, EXAMPLES[k], null);
    await saveNow();
  }
  async function delProject() {
    if (!confirm(`Удалить проект «${S.name}»?`)) return;
    await idb.del(S.projectId);
    const list = await idb.list();
    if (list && list.length) await openRecord(await idb.get(list[0].id));
    else {
      loadProject(example("chair"), null, "Стул", null);
      await saveNow();
    }
    toast("Проект удалён");
    renderProjects();
  }
  var base = () => (S.name || "trivid").replace(/[^\p{L}\p{N}_-]+/gu, "_").slice(0, 40) || "trivid";
  var latin = () => latinName(S.name || "trivid");
  var sheetAngles = () => {
    const n = +$("dirsN").value, a0 = +$("dir0").value, out = [];
    for (let i = 0; i < n; i++) {
      let a = (a0 + i * 360 / n) % 360;
      if (S.R.cam === "pixel") a = Math.round(a / 45) * 45 % 360;
      out.push(a);
    }
    return out;
  };
  var exportS = (over) => ({ ...S.R, h: S.R.k * S.R.hm, flipg: $("preset").value === "dx", buffers: false, ...over });
  function renderAt(fi, angle, over) {
    const v = volFor(fi), s = exportS(over), cam = makeCamera(dims(), s, angle);
    return { out: render(v, cam, s, S.proj.palette), cam, v };
  }
  var zipSave = (name, files) => saveFile(name, new Blob([zip(files)]));
  async function buildSheets() {
    const angles = sheetAngles(), F = S.proj.frames.length, sc = +$("xs").value, pad = +$("pad").value, layout = $("slayout").value, trim = $("trim").checked;
    const modes = S.R.mode === "normal" ? ["normal"] : [S.R.mode, "normal"], aoA = $("aoalpha").checked, cells = {};
    let W = 0, H = 0, piv = [0, 0], bb = [1e9, 1e9, -1, -1];
    for (const m of modes) {
      cells[m] = [];
      for (let d = 0; d < angles.length; d++) for (let f = 0; f < F; f++) {
        const r = renderAt(f, angles[d], { mode: m, ...m === "normal" ? { outline: "none", floorShadow: false } : {} }), o = r.out;
        if (m === "normal" && aoA) {
          const ao = renderAt(f, angles[d], { mode: "ao", ao: Math.max(40, S.R.ao), outline: "none", floorShadow: false }).out.rgba, px = o.rgba;
          for (let i = 0; i < px.length; i += 4) if (px[i + 3]) px[i + 3] = Math.max(1, ao[i]);
        }
        cells[m].push({ d, f, o });
        W = o.W;
        H = o.H;
        if (!d && !f) piv = r.cam.project([r.v.W / 2, r.v.minY, r.v.D / 2]).map(Math.round);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (o.rgba[(y * W + x) * 4 + 3]) {
          if (x < bb[0]) bb[0] = x;
          if (y < bb[1]) bb[1] = y;
          if (x > bb[2]) bb[2] = x;
          if (y > bb[3]) bb[3] = y;
        }
        await new Promise((res) => setTimeout(res, 0));
      }
    }
    if (!trim || bb[2] < 0) bb = [0, 0, W - 1, H - 1];
    else bb = [Math.max(0, bb[0] - 1), Math.max(0, bb[1] - 1), Math.min(W - 1, bb[2] + 1), Math.min(H - 1, bb[3] + 1)];
    const cw = bb[2] - bb[0] + 1, ch = bb[3] - bb[1] + 1, imgs = {};
    for (const m of modes) {
      const sz = sheetSize(layout, angles.length, F, cw * sc, ch * sc, pad), c = document.createElement("canvas");
      c.width = sz.w;
      c.height = sz.h;
      const x = c.getContext("2d");
      x.imageSmoothingEnabled = false;
      for (const { d, f, o } of cells[m]) {
        const cell = sheetCell(layout, d, f, cw * sc, ch * sc, pad);
        x.drawImage(canvasFromRGBA(o.W, o.H, o.rgba), bb[0], bb[1], cw, ch, cell.x, cell.y, cell.w, cell.h);
      }
      imgs[m === "normal" && modes.length > 1 ? "normal" : "main"] = await pngBytes(c);
    }
    if (!imgs.normal) imgs.normal = imgs.main;
    return { angles, F, w: cw * sc, h: ch * sc, pad, layout, pivot: [(piv[0] - bb[0]) * sc, (piv[1] - bb[1]) * sc], imgs };
  }
  async function exportSheet() {
    toast("Собираю лист…");
    const r = await buildSheets(), b = latin();
    zipSave(`${b}_sheet.zip`, [{ name: b + ".png", data: r.imgs.main }, { name: b + "_n.png", data: r.imgs.normal }, { name: b + ".json", data: sheetJSON({ image: b + ".png", w: r.w, h: r.h, dirs: r.angles.length, frames: r.F, fps: S.proj.fps, pivot: r.pivot, angles: r.angles, layout: r.layout, pad: r.pad }) }]);
  }
  async function exportGodot() {
    toast("Собираю ресурс Godot…");
    const r = await buildSheets(), b = latin();
    let dir = ($("gdpath").value || "res://").trim();
    if (!dir.endsWith("/")) dir += "/";
    if (!dir.startsWith("res://")) dir = "res://" + dir.replace(/^\/+/, "");
    const tres = godotSpriteFrames({ texPath: dir + b + ".png", normalPath: dir + b + "_n.png", w: r.w, h: r.h, dirs: r.angles.length, frames: r.F, fps: S.proj.fps, angles: r.angles, layout: r.layout, pad: r.pad });
    zipSave(`${b}_godot.zip`, [{ name: b + ".png", data: r.imgs.main }, { name: b + "_n.png", data: r.imgs.normal }, { name: b + ".tres", data: tres }]);
    toast(`Распакуйте в ${dir} — SpriteFrames готов`);
  }
  async function exportFrame() {
    const { out } = renderAt(S.fi, S.R.rot);
    saveFile(`${base()}_${S.R.mode}_${Math.round(S.R.rot)}.png`, new Blob([await pngBytes(canvasFromRGBA(out.W, out.H, out.rgba, +$("xs").value))]));
  }
  async function exportMaps() {
    const files = [], sc = +$("xs").value;
    let info = {};
    for (const m of ["lit", "tones", "flat", "normal", "depth", "ao", "mask", "shadow"]) {
      const { out, cam, v } = renderAt(S.fi, S.R.rot, { mode: m, ...m === "shadow" ? { shadow: true, floorShadow: true } : {} });
      files.push({ name: `${m}.png`, data: await pngBytes(canvasFromRGBA(out.W, out.H, out.rgba, sc)) });
      info = { w: out.W * sc, h: out.H * sc, angle: Math.round(S.R.rot), pivot: cam.project([v.W / 2, v.minY, v.D / 2]).map((c) => Math.round(c * sc)), normals: $("preset").value === "dx" ? "DirectX Y-" : "OpenGL Y+" };
    }
    files.push({ name: "maps.json", data: JSON.stringify(info, null, 1) });
    zipSave(`${base()}_maps.zip`, files);
  }
  function animFrames() {
    return S.proj.frames.map((_, f) => renderAt(f, S.R.rot).out);
  }
  function exportGif() {
    const fr = animFrames();
    saveFile(`${base()}_anim.gif`, new Blob([gifEncode(fr[0].W, fr[0].H, fr.map((o) => ({ data: o.rgba })), Math.max(2, Math.round(100 / S.proj.fps)))]));
  }
  function exportTurn() {
    const angles = S.R.cam === "pixel" ? [0, 45, 90, 135, 180, 225, 270, 315] : Array.from({ length: 36 }, (_, i) => i * 10);
    const fr = angles.map((a) => renderAt(S.fi, a).out);
    saveFile(`${base()}_turn.gif`, new Blob([gifEncode(fr[0].W, fr[0].H, fr.map((o) => ({ data: o.rgba })), S.R.cam === "pixel" ? 25 : 8)]));
  }
  async function exportWebp() {
    const sc = +$("xs").value, fr = animFrames(), w = fr[0].W * sc, h = fr[0].H * sc, parts = [];
    for (const o of fr) {
      const blob = await new Promise((res) => canvasFromRGBA(o.W, o.H, o.rgba, sc).toBlob(res, "image/webp", 1));
      if (!blob || blob.type !== "image/webp") {
        toast("Этот браузер не умеет кодировать WebP — сохраняю GIF");
        exportGif();
        return;
      }
      parts.push(new Uint8Array(await blob.arrayBuffer()));
    }
    saveFile(`${base()}_anim.webp`, new Blob([webpAnimate(parts, w, h, Math.round(1e3 / S.proj.fps), 0)], { type: "image/webp" }));
  }
  function exportModel() {
    const v = volFor(S.fi), b = base();
    zipSave(`${b}_model.zip`, [{ name: b + ".vox", data: voxWrite(v, S.proj.palette) }, { name: b + ".obj", data: objWrite(v, S.proj.palette) }, { name: b + ".gltf", data: gltfWrite(v, S.proj.palette) }]);
  }
  async function exportLayout() {
    const { meta, d } = part(), img = layoutRGBA(dims(), d, S.proj.palette);
    saveFile(`${base()}_${meta.name.replace(/[^\p{L}\p{N}_-]+/gu, "_")}_layout.png`, new Blob([await pngBytes(canvasFromRGBA(img.w, img.h, img.data, +$("xs").value))]));
  }
  var exportJson = () => saveFile(`${base()}.json`, new Blob([JSON.stringify(serialize(S.proj, { view: S.R }))], { type: "application/json" }));
  var exportPal = () => zipSave(`${base()}_palette.zip`, [{ name: base() + ".gpl", data: gplWrite(S.proj.palette, S.name) }]);
  var wrap = (fn) => async () => {
    try {
      await fn();
    } catch (e) {
      console.error(e);
      toast("Ошибка: " + (e.message || e));
    }
  };
  for (const [id, fn] of [["xsheet", exportSheet], ["xgodot", exportGodot], ["xframe", exportFrame], ["xmaps", exportMaps], ["xwebp", exportWebp], ["xgif", exportGif], ["xturn", exportTurn], ["xmodel", exportModel]]) $(id).onclick = wrap(fn);
  var importKind = "";
  var pick = (kind, accept) => {
    importKind = kind;
    $("file").accept = accept;
    $("file").click();
  };
  async function decompress(u8, fmt2) {
    if (typeof DecompressionStream === "undefined") throw new Error("Браузер не умеет распаковывать сжатые данные: нужен Chrome 103+, Firefox 113+ или Safari 16.4+");
    const ds = new DecompressionStream(fmt2), s = new Blob([u8]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  function placeViews(col, g0) {
    const g = dims();
    if (g0.W === g.W && g0.H === g.H && g0.D === g.D) return col;
    if (g0.W > g.W || g0.H > g.H || g0.D > g.D) throw new Error(`Чертёж ${g0.W}×${g0.H}×${g0.D} больше сетки ${g.W}×${g.H}×${g.D} — увеличьте сетку во вкладке «Части»`);
    const out = emptyViews(g), ox = g.W - g0.W >> 1, oz = g.D - g0.D >> 1, oy = g.H - g0.H;
    for (let y = 0; y < g0.H; y++) {
      for (let x = 0; x < g0.W; x++) out.front[(y + oy) * g.W + x + ox] = col.front[y * g0.W + x];
      for (let x = 0; x < g0.D; x++) out.side[(y + oy) * g.D + x + oz] = col.side[y * g0.D + x];
    }
    for (let z = 0; z < g0.D; z++) for (let x = 0; x < g0.W; x++) out.top[(z + oz) * g.W + x + ox] = col.top[z * g0.W + x];
    return out;
  }
  function partFromViews(name, colsByFrame) {
    const m = addPart(S.proj, { name });
    S.proj.frames.forEach((fr, i) => {
      const c = colsByFrame[Math.min(i, colsByFrame.length - 1)];
      fr.data[m.id].col = mapViews(c, (a) => a.slice());
    });
    return m;
  }
  async function importAseprite(f) {
    const a = await asepriteRead(new Uint8Array(await f.arrayBuffer()), (u8) => decompress(u8, "deflate")), g = dims();
    const blue = a.w === g.W + g.D && a.h === g.D + g.H || a.w === a.h && a.w % 2 === 0;
    if (!blue) {
      const flat = flatten(a, 0);
      return openSilhouette({ w: a.w, h: a.h, data: flat });
    }
    pushUndo("proj");
    while (S.proj.frames.length < a.frames.length) S.proj.frames.push(cloneFrame(S.proj.frames[S.proj.frames.length - 1]));
    let n = 0;
    a.layers.forEach((L, li) => {
      if (L.group || !L.visible) return;
      const cols = a.frames.map((fr) => {
        const img = fr.images.get(li);
        if (!img) return emptyViews(g);
        const r = layoutFromRGBA({ w: a.w, h: a.h, data: img }, S.proj.palette, g);
        return placeViews(r.col, r.dims);
      });
      if (cols.length) {
        const m = partFromViews(L.name || "Слой " + (li + 1), cols);
        S.pid = m.id;
        n++;
      }
    });
    changed("all");
    toast(`Из .aseprite: ${n} частей, ${a.frames.length} кадров`);
  }
  function flatten(a, fi) {
    const out = new Uint8ClampedArray(a.w * a.h * 4);
    a.layers.forEach((L, li) => {
      if (L.group || !L.visible) return;
      const img = a.frames[fi].images.get(li);
      if (!img) return;
      for (let i = 0; i < out.length; i += 4) if (img[i + 3] > 127) {
        out[i] = img[i];
        out[i + 1] = img[i + 1];
        out[i + 2] = img[i + 2];
        out[i + 3] = 255;
      }
    });
    return out;
  }
  async function importZip(f) {
    const ents = unzip(new Uint8Array(await f.arrayBuffer())).filter((e) => /\.png$/i.test(e.name) && !/(^|\/)__MACOSX/.test(e.name));
    if (!ents.length) throw new Error("В архиве нет PNG");
    pushUndo("proj");
    let n = 0;
    for (const e of ents) {
      const raw = e.method === 8 ? await decompress(e.data, "deflate-raw") : e.data, img = await imageRGBA(new Blob([raw], { type: "image/png" }));
      const r = layoutFromRGBA(img, S.proj.palette, dims()), m = partFromViews(e.name.replace(/^.*\//, "").replace(/\.png$/i, ""), [placeViews(r.col, r.dims)]);
      S.pid = m.id;
      n++;
    }
    changed("all");
    toast(`Из архива: ${n} частей`);
  }
  var silImg = null;
  function openSilhouette(img) {
    silImg = img;
    $("silview").value = S.activeView;
    $("sildlg").showModal();
    drawSil();
  }
  function silArr() {
    const q = $("silview").value, [w, h] = viewSize(dims(), q);
    return { q, w, h, arr: silhouetteFromRGBA(silImg, w, h, S.proj.palette, { threshold: +$("silthr").value, color: $("silone").checked ? S.color : 0 }) };
  }
  function drawSil() {
    if (!silImg) return;
    const { w, h, arr } = silArr(), c = $("silpv"), pal = S.proj.palette.map(hex2rgb), px = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) if (arr[i]) {
      const p = pal[arr[i] - 1];
      px.set([p[0], p[1], p[2], 255], i * 4);
    }
    c.width = w;
    c.height = h;
    c.getContext("2d").putImageData(new ImageData(px, w, h), 0, 0);
  }
  for (const id of ["silview", "silthr", "silone"]) $(id).addEventListener("input", () => {
    $("silthrv").textContent = $("silthr").value;
    drawSil();
  });
  $("sildlg").addEventListener("close", () => {
    if ($("sildlg").returnValue === "ok" && silImg) {
      const { q, arr } = silArr();
      if (ed.placeView(q, arr)) toast("Силуэт поставлен в вид «" + NAMES[q] + "»");
    }
    silImg = null;
  });
  document.addEventListener("paste", async (e) => {
    if (e.target.matches("input,textarea")) return;
    const it = [...e.clipboardData ? e.clipboardData.items : []].find((i) => i.type.startsWith("image/"));
    if (!it) return;
    e.preventDefault();
    const img = await imageRGBA(it.getAsFile());
    openSilhouette(img);
  });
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
          const img = await imageRGBA(f), r = layoutFromRGBA(img, S.proj.palette, dims()), col = placeViews(r.col, r.dims);
          if (!ed.placeView("front", col.front)) return;
          const { d } = part();
          d.col.side = col.side;
          d.col.top = col.top;
          d.ins.side = new Uint8Array(col.side.length);
          d.ins.top = new Uint8Array(col.top.length);
          changed("part");
          toast(`Чертёж ${r.dims.W}×${r.dims.H}×${r.dims.D} — в часть «${part().meta.name}»`);
        }
      } else if (importKind === "ase") await importAseprite(f);
      else if (importKind === "zip") await importZip(f);
      else if (importKind === "vox") {
        const r = voxRead(new Uint8Array(await f.arrayBuffer()), S.proj.palette), col = placeViews(r.col, r.dims);
        pushUndo("proj");
        const m = partFromViews(f.name.replace(/\.vox$/i, ""), [col]);
        S.pid = m.id;
        changed("all");
        toast(`Импортировано ${r.count} вокселей как три силуэта`);
      } else if (importKind === "sil") openSilhouette(await imageRGBA(f));
      else if (importKind === "pal") {
        const cols = /\.png$/i.test(f.name) ? paletteFromRGBA(await imageRGBA(f)) : gplParse(await f.text());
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
        const q = S.activeView, url = await new Promise((res) => {
          const r = new FileReader();
          r.onload = () => res(r.result);
          r.readAsDataURL(f);
        });
        S.refs[q] = { bitmap: await createImageBitmap(f), url, opacity: 0.45 };
        dirtyEd = true;
        save();
        toast("Подложка для вида «" + NAMES[q] + "». Прозрачность — в меню «Вид»");
      }
    } catch (err) {
      console.error(err);
      toast(err.message || "Не удалось прочитать файл");
    }
  };
  var sel = () => ed.transform.bind(ed);
  var CMDS = [
    ["Файл", "new", "Новый проект 32³", "", () => newProject2(32)],
    ["Файл", "newTall", "Новый проект 32×48×32 (персонаж)", "", () => newProject2(32, 48, 32)],
    ["Файл", "examples", "Примеры и первые шаги…", "", () => openWelcome()],
    ["Файл", "open", "Открыть проект JSON или чертёж PNG…", "Ctrl+O", () => pick("open", ".json,.png,application/json,image/png")],
    ["Файл", "save", "Сохранить проект JSON", "Ctrl+S", exportJson],
    ["Файл", "copyProj", "Сделать копию проекта", "", async () => {
      await saveNow();
      S.projectId = null;
      S.name += " — копия";
      $("pname").value = S.name;
      await saveNow();
      toast("Копия создана");
    }],
    ["Файл", "delProj", "Удалить проект…", "", delProject, true],
    ["Файл", "iase", "Импорт .aseprite: слои → части, кадры → кадры…", "", () => pick("ase", ".aseprite,.ase")],
    ["Файл", "izip", "Импорт ZIP с PNG-чертежами → части…", "", () => pick("zip", ".zip,application/zip")],
    ["Файл", "ivox", "Импорт .vox → новая часть…", "", () => pick("vox", ".vox")],
    ["Файл", "isil", "Силуэт из картинки… (или Ctrl+V с картинкой)", "", () => pick("sil", "image/*")],
    ["Файл", "ipal", "Палитра из .gpl или PNG…", "", () => pick("pal", ".gpl,.txt,.png,image/png"), true],
    ["Файл", "xpal", "Сохранить палитру .gpl", "", exportPal],
    ["Правка", "undo", "Отменить", "Ctrl+Z", undoFn],
    ["Правка", "redo", "Повторить", "Ctrl+Y", redoFn, true],
    ["Правка", "copy", "Копировать", "Ctrl+C", () => {
      if (ed.copy(false)) toast("Скопировано");
    }],
    ["Правка", "cut", "Вырезать", "Ctrl+X", () => ed.copy(true)],
    ["Правка", "paste", "Вставить в вид под курсором", "Ctrl+V", () => {
      if (!ed.paste()) toast("Буфер пуст");
      else setTool("move");
    }],
    ["Правка", "del", "Очистить выделенное", "Delete", () => ed.del()],
    ["Правка", "selall", "Выделить весь вид", "Ctrl+A", () => {
      ed.selectAll();
      renderCtx();
    }],
    ["Правка", "desel", "Снять выделение", "Ctrl+D", () => {
      ed.deselect();
      renderCtx();
    }, true],
    ["Правка", "cw", "Повернуть фрагмент по часовой", "", () => sel()("cw")],
    ["Правка", "fhs", "Отразить фрагмент", "", () => sel()("fh")],
    ["Правка", "clearView", "Очистить активный вид", "", () => viewOp("clear")],
    ["Правка", "flipView", "Отразить активный вид", "", () => viewOp("fh"), true],
    ["Правка", "ramp", "Рампа из выбранного цвета → в палитру", "", () => $("palramp").click()],
    ["Правка", "swap", "Поменять основной и второй цвет", "Shift+X", () => $("c1").click()],
    ["Вид", "fit", "Вписать холст", "F", () => ed.fit()],
    ["Вид", "lay2", "Раскладка: три вида и объём", "", () => {
      S.layout = "2x2";
      ed.fit();
      renderCtx();
    }],
    ["Вид", "layBig", "Раскладка: активный вид крупно", "", () => {
      S.layout = "big";
      S.bigView = S.activeView;
      ed.fit();
      renderCtx();
    }, true],
    ["Вид", "grid", "Сетка пикселей", "", () => {
      S.ov.grid = !S.ov.grid;
      dirtyEd = true;
    }],
    ["Вид", "rulers", "Линейки", "", () => {
      S.ov.rulers = !S.ov.rulers;
      dirtyEd = true;
    }],
    ["Вид", "dead", "Мёртвые пиксели", "", () => {
      S.ov.dead = !S.ov.dead;
      dirtyEd = true;
    }],
    ["Вид", "projo", "Проекция объёма на виды", "", () => {
      S.ov.proj = !S.ov.proj;
      dirtyEd = true;
    }],
    ["Вид", "guides", "Направляющие между видами", "", () => {
      S.ov.guides = !S.ov.guides;
      dirtyEd = true;
    }, true],
    ["Вид", "layer", "Слой: цвет ↔ глубина", "X", () => setLayer(S.layer === "col" ? "ins" : "col")],
    ["Вид", "mirror", "Симметрия по X при рисовании", "", () => setMirror(!S.mirror)],
    ["Вид", "iref", "Подложка для активного вида…", "", () => pick("ref", "image/*")],
    ["Вид", "refop", "Прозрачность подложки: 25 → 45 → 70 %", "", () => {
      const r = S.refs[S.activeView];
      if (!r) return toast("У этого вида нет подложки");
      r.opacity = r.opacity < 0.3 ? 0.45 : r.opacity < 0.6 ? 0.7 : 0.25;
      dirtyEd = true;
      save();
    }],
    ["Вид", "refclear", "Убрать подложку активного вида", "", () => {
      delete S.refs[S.activeView];
      dirtyEd = true;
      save();
    }, true],
    ["Вид", "side", "Свернуть или развернуть правую панель", "Tab", toggleSide],
    ["Вид", "theme", "Тема: светлая / тёмная / как в системе", "", () => {
      const r = document.documentElement, t = r.dataset.theme, n = !t ? "dark" : t === "dark" ? "light" : "";
      if (n) r.dataset.theme = n;
      else delete r.dataset.theme;
      ls.set("trivid-theme", n);
      dirtyEd = true;
    }],
    ["Часть", "padd", "Новая часть по трём видам", "", () => newPart({})],
    ["Часть", "plathe", "Новое тело вращения", "", () => newPart({ kind: "lathe", name: "Тело вращения" })],
    ["Часть", "pext", "Новое выдавливание", "", () => newPart({ kind: "extrude", name: "Выдавливание" })],
    ["Часть", "pbox", "Новый примитив: коробка", "", () => newPart({ kind: "prim", name: "Коробка" })],
    ["Часть", "pcyl", "Новый примитив: цилиндр", "", () => {
      const m = newPart({ kind: "prim", name: "Цилиндр" });
      m.prim.type = "cylinder";
      changed("all");
    }],
    ["Часть", "psph", "Новый примитив: шар", "", () => {
      const m = newPart({ kind: "prim", name: "Шар" });
      m.prim.type = "sphere";
      changed("all");
    }, true],
    ["Часть", "pdup", "Дублировать часть", "Ctrl+J", dupPart],
    ["Часть", "pmirror", "Зеркальная копия части (правая ↔ левая)", "", () => {
      const cur = part().meta, m = newPart({ from: cur.id, name: cur.name + " — зеркало" });
      m.mirror = !cur.mirror;
      changed("all");
    }],
    ["Часть", "psub", "Добавить ↔ вычесть", "", () => {
      pushUndo("proj");
      const m = part().meta;
      m.mode = m.mode === "sub" ? "add" : "sub";
      changed("all");
    }],
    ["Часть", "psolo", "Показывать только эту часть", "", () => {
      S.solo = S.solo ? null : S.pid;
      changed("view");
      dirtyPanels = true;
    }],
    ["Часть", "plock", "Запереть часть", "", () => {
      pushUndo("proj");
      const m = part().meta;
      m.locked = !m.locked;
      changed("all");
    }],
    ["Часть", "grab", "Перемещать часть мышью", "P", () => setTool("grab")],
    ["Кадры", "play", "Играть или остановить", "Пробел×2", togglePlay],
    ["Кадры", "fadd", "Дублировать кадр", "", addFrame],
    ["Кадры", "fdel", "Удалить кадр", "", delFrame],
    ["Кадры", "fprev", "Предыдущий кадр", ",", () => goFrame(S.fi - 1)],
    ["Кадры", "fnext", "Следующий кадр", ".", () => goFrame(S.fi + 1), true],
    ["Кадры", "key", "Ключ части в этом кадре", "K", () => toggleKey()],
    ["Кадры", "onion", "Калька соседних кадров", "", () => {
      S.onion = !S.onion;
      dirtyEd = true;
      dirtyPanels = true;
    }],
    ["Выход", "xsheet", "Лист спрайтов + JSON", "Ctrl+E", wrap(exportSheet)],
    ["Выход", "xgodot", "Godot 4: SpriteFrames с картой нормалей", "", wrap(exportGodot), true],
    ["Выход", "xframe", "Кадр PNG", "", wrap(exportFrame)],
    ["Выход", "xmaps", "Все карты кадра (ZIP)", "", wrap(exportMaps)],
    ["Выход", "xwebp", "WebP анимации", "", wrap(exportWebp)],
    ["Выход", "xgif", "GIF анимации", "", wrap(exportGif)],
    ["Выход", "xturn", "GIF поворота", "", wrap(exportTurn), true],
    ["Выход", "xmodel", "Модель .vox .obj .glTF", "", wrap(exportModel)],
    ["Выход", "xlay", "Чертёж части PNG", "", wrap(exportLayout)],
    ["Справка", "keys", "Клавиши", "?", () => $("helpdlg").showModal()],
    ["Справка", "welcome", "Первые шаги и примеры", "", () => openWelcome()],
    ["Справка", "cmdk", "Палитра команд", "Ctrl+K", () => openCmdk()]
  ].map(([m, id, t, key, run, sep]) => ({ m, id, t, key, run, sep }));
  var CMD = Object.fromEntries(CMDS.map((c) => [c.id, c]));
  var MENUS = [...new Set(CMDS.map((c) => c.m))];
  $("menus").innerHTML = MENUS.map((m) => `<div style="position:relative"><button class="mb" data-menu="${m}" aria-haspopup="true" aria-expanded="false">${m}</button><div class="drop hide" role="menu">${CMDS.filter((c) => c.m === m).map((c) => `<button role="menuitem" data-cmd="${c.id}"><span>${esc(c.t)}</span>${c.key ? `<kbd>${esc(c.key)}</kbd>` : ""}</button>${c.sep ? "<hr>" : ""}`).join("")}</div></div>`).join("");
  var closeMenus = () => document.querySelectorAll("[data-menu]").forEach((b) => {
    b.setAttribute("aria-expanded", "false");
    b.nextElementSibling.classList.add("hide");
  });
  $("menus").addEventListener("click", (e) => {
    const mb = e.target.closest("[data-menu]"), it = e.target.closest("[data-cmd]");
    if (mb) {
      const open = mb.getAttribute("aria-expanded") === "true";
      closeMenus();
      if (!open) {
        mb.setAttribute("aria-expanded", "true");
        mb.nextElementSibling.classList.remove("hide");
        const first = mb.nextElementSibling.querySelector("button");
        if (first && e.detail === 0) first.focus();
      }
      return;
    }
    if (it) {
      closeMenus();
      CMD[it.dataset.cmd].run();
    }
  });
  $("menus").addEventListener("pointerover", (e) => {
    const mb = e.target.closest("[data-menu]");
    if (mb && document.querySelector("[data-menu][aria-expanded=true]") && mb.getAttribute("aria-expanded") !== "true") {
      closeMenus();
      mb.setAttribute("aria-expanded", "true");
      mb.nextElementSibling.classList.remove("hide");
    }
  });
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest("#menus")) closeMenus();
  });
  $("menus").addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeMenus();
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const d = e.target.closest(".drop");
    if (!d) return;
    e.preventDefault();
    const bs = [...d.querySelectorAll("button")], i = bs.indexOf(e.target);
    bs[(i + (e.key === "ArrowDown" ? 1 : -1) + bs.length) % bs.length].focus();
  });
  var cmdSel = 0;
  var cmdHits = [];
  function openCmdk() {
    $("cmdq").value = "";
    cmdFilter();
    $("cmdk").showModal();
    $("cmdq").focus();
  }
  function cmdFilter() {
    const q = $("cmdq").value.toLowerCase().split(/\s+/).filter(Boolean);
    cmdHits = CMDS.filter((c) => q.every((w) => (c.t + " " + c.m).toLowerCase().includes(w))).slice(0, 40);
    cmdSel = 0;
    drawCmd();
  }
  function drawCmd() {
    $("cmdlist").innerHTML = cmdHits.map((c, i) => `<button role="option" data-i="${i}" aria-selected="${i === cmdSel}"><span>${esc(c.t)} <small>· ${c.m}</small></span>${c.key ? `<kbd>${esc(c.key)}</kbd>` : ""}</button>`).join("") || '<p class="note" style="padding:8px 10px">Ничего не нашлось</p>';
    const b = $("cmdlist").children[cmdSel];
    if (b && b.scrollIntoView) b.scrollIntoView({ block: "nearest" });
  }
  var runCmd = (i) => {
    const c = cmdHits[i];
    if (!c) return;
    $("cmdk").close();
    c.run();
  };
  $("cmdq").addEventListener("input", cmdFilter);
  $("cmdq").addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      cmdSel = (cmdSel + (e.key === "ArrowDown" ? 1 : -1) + cmdHits.length) % Math.max(1, cmdHits.length);
      drawCmd();
    } else if (e.key === "Enter") {
      e.preventDefault();
      runCmd(cmdSel);
    }
  });
  $("cmdlist").onclick = (e) => {
    const b = e.target.closest("[data-i]");
    if (b) runCmd(+b.dataset.i);
  };
  $("cmdbtn").onclick = openCmdk;
  var KEYS = [["B · E · L · G", "карандаш · ластик · линия · заливка"], ["U / Shift+U · O / Shift+O", "прямоугольник · эллипс (залитые)"], ["S", "тонировка по рампе"], ["D", "градиент глубины"], ["R", "замена цвета"], ["I или Alt+щелчок", "пипетка"], ["M · Q · W", "выделение · лассо · палочка (Shift — добавить)"], ["V", "сдвиг вида или фрагмента"], ["P", "перемещение части"], ["H, пробел", "рука"], ["Правая кнопка", "второй цвет"], ["Shift+X", "поменять цвета местами"], ["X", "слой: цвет ↔ глубина"], ["[ ]", "размер кисти"], ["1–9", "цвет палитры"], ["Ctrl+C · X · V", "копировать · вырезать · вставить"], ["Ctrl+V с картинкой", "силуэт из буфера"], ["Delete", "очистить выделенное"], ["Ctrl+A · Ctrl+D", "выделить вид · снять"], ["Enter · Esc", "применить · отменить фрагмент"], ["Ctrl+Z · Ctrl+Y", "отменить · повторить"], [", .", "кадр назад · вперёд"], ["K", "ключ части в кадре"], ["F", "вписать холст"], ["Двойной щелчок по виду", "вид крупно"], ["Tab", "правая панель"], ["Ctrl+K", "палитра команд"], ["Ctrl+E", "лист спрайтов"], ["?", "эта справка"]];
  $("keys").innerHTML = KEYS.map(([k, t]) => `<kbd>${esc(k)}</kbd><span>${esc(t)}</span>`).join("");
  var anyDialog = () => document.querySelector("dialog[open]");
  document.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (mod && k === "k") {
      e.preventDefault();
      if ($("cmdk").open) $("cmdk").close();
      else if (!anyDialog()) openCmdk();
      return;
    }
    if (e.target.matches("input,select,textarea") || anyDialog()) return;
    if (e.target.closest("button") && (k === "enter" || k === " ")) return;
    if (mod) {
      const m = { z: e.shiftKey ? "redo" : "undo", y: "redo", c: "copy", x: "cut", v: null, a: "selall", d: "desel", s: "save", o: "open", e: "xsheet", j: "pdup" };
      if (k in m) {
        if (k === "v") return;
        e.preventDefault();
        CMD[m[k]].run();
      }
      return;
    }
    if (e.altKey) return;
    if (k === "delete" || k === "backspace") {
      if (ed.del()) e.preventDefault();
      return;
    }
    if (k === "enter") {
      ed.commitFloat();
      renderCtx();
      return;
    }
    if (k === "escape") {
      if (S.float) undoFn();
      else ed.deselect();
      renderCtx();
      return;
    }
    if (k === "tab") {
      e.preventDefault();
      toggleSide();
      return;
    }
    if (e.shiftKey && k === "x") {
      $("c1").click();
      return;
    }
    const map = { b: "pencil", e: "eraser", l: "line", g: "fill", r: "replace", i: "picker", v: "move", m: "select", q: "lasso", w: "wand", h: "hand", s: "shade", d: "grad", p: "grab" };
    if (map[k]) setTool(map[k]);
    else if (k === "u") setTool(e.shiftKey ? "rectf" : "rect");
    else if (k === "o") setTool(e.shiftKey ? "ellf" : "ell");
    else if (k === "x") setLayer(S.layer === "col" ? "ins" : "col");
    else if (k === "[") {
      S.brush = Math.max(1, S.brush - 1);
      renderCtx();
    } else if (k === "]") {
      S.brush = Math.min(4, S.brush + 1);
      renderCtx();
    } else if (k === ",") goFrame(S.fi - 1);
    else if (k === ".") goFrame(S.fi + 1);
    else if (k === "k") toggleKey();
    else if (k === "f") ed.fit();
    else if (e.key === "?") $("helpdlg").showModal();
    else if (/^[1-9]$/.test(k) && +k <= S.proj.palette.length) {
      S.color = +k;
      drawPal();
    }
  });
  document.addEventListener("paste", (e) => {
    if (e.defaultPrevented || e.target.matches("input,textarea") || anyDialog()) return;
    e.preventDefault();
    CMD.paste.run();
  });
  function openWelcome() {
    const g = $("gal");
    g.innerHTML = "";
    for (const [k, name] of Object.entries(EXAMPLES)) {
      const b = document.createElement("button"), c = document.createElement("canvas");
      b.dataset.ex = k;
      b.appendChild(c);
      b.append(name);
      g.appendChild(b);
      setTimeout(() => {
        const p = example(k), v = buildVolume(p, 0), s = { ...DEFAULTS, ...STYLES.game.R, h: 2, k: 1, rot: 45 }, o = render(v, makeCamera(dimsOf(p), s, 45), s, p.palette);
        c.width = o.W;
        c.height = o.H;
        c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(o.rgba), o.W, o.H), 0, 0);
      }, 30);
    }
    $("welcome").showModal();
  }
  $("gal").onclick = (e) => {
    const b = e.target.closest("[data-ex]");
    if (!b) return;
    $("welcome").close("ex");
    openExample(b.dataset.ex);
  };
  $("welcome").addEventListener("close", () => {
    ls.set("trivid-seen", "1");
    if ($("welcome").returnValue === "blank") newProject2(32);
  });
  var lastT = performance.now();
  var playAcc = 0;
  var stripAt = 0;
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
      volCache.set(S.fi + ":" + ver + ":", vol);
      dirtyEd = true;
      status();
      if (!document.querySelector("[data-pane=vox].hide")) drawSlice();
    }
    if (dirtyPanels) {
      renderParts();
      renderFrames();
      drawPal();
      dirtyPanels = false;
      dirtyProps = true;
    }
    if (dirtyProps && !document.querySelector("[data-pane=parts].hide")) {
      renderProps();
      dirtyProps = false;
    }
    if (S.tool === "grab" && dirtyProps) renderCtx();
    if (dirtyEd) {
      ed.draw();
      dirtyEd = false;
    }
    if (dirtyStrip && !lowres && !S.playing && t - stripAt > 250 && !busy) {
      dirtyStrip = false;
      stripAt = t;
      queueStrip();
    }
    if (t - thumbAt > 200 && !pd) {
      thumbAt = t;
      nextThumb();
    }
    pump();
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
    const th = ls.get("trivid-theme");
    if (th) document.documentElement.dataset.theme = th;
    ed.resize();
    drawPal();
    renderStyles();
    syncShow();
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
      const loc = ls.get("trivid-v3");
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
    if (!ls.get("trivid-seen")) openWelcome();
  })();
})();

// Machina Administrati: every frame is a pure function of its number
const TILE = 96,
  W = 384,
  H = 384,
  STEP = 24,
  STAY = 98,
  LAP = STAY * 12,
  LOOP = STEP * 7,
  SHEETS = LAP / STEP,
  HERO = 3,
  BURN = 0;
const PAL = {
  _: '#000000',
  k0: '#0d0a0b',
  k1: '#1a1413',
  k2: '#2a201c',
  k3: '#3d2f27',
  k4: '#574236',
  k5: '#7a5f4a',
  s1: '#23262b',
  s2: '#3a4048',
  s3: '#59626c',
  s4: '#87929b',
  s5: '#b9c3c7',
  b1: '#4a3210',
  b2: '#7d5a1c',
  b3: '#b58a2f',
  b4: '#e2bd5a',
  b5: '#fbe9a6',
  p1: '#b89a68',
  p2: '#dcc48f',
  p3: '#f4e6bd',
  p4: '#fffbe8',
  r0: '#2a0a0c',
  r1: '#4a0f10',
  r2: '#8a1a18',
  r3: '#cf2f22',
  r4: '#ff6a3c',
  f1: '#ff9a2e',
  f2: '#ffd84a',
  v0: '#150a26',
  v1: '#22103a',
  v2: '#47206e',
  v3: '#7d3bb0',
  v4: '#c070e8',
  v5: '#f3c4ff',
  t0: '#08191d',
  t1: '#0e2b2f',
  t2: '#1b5057',
  t3: '#359194',
  t4: '#7fe0d4',
  g1: '#1d2a17',
  g2: '#3a4f26',
  g3: '#65803a',
  g4: '#9fc055',
  n1: '#c9906a',
  n2: '#e8bd93',
  q1: '#7f8a78',
  q2: '#aab59c',
  m1: '#33291b',
  m2: '#51422a',
  m3: '#6f5c3a',
  h1: '#2346ff',
  h2: '#9db2ff',
  u0: '#07080f',
  u1: '#10142a',
  w: '#ffffff',
};
const NAMES = Object.keys(PAL),
  C = {};
NAMES.forEach((n, i) => (C[n] = i));
const buf = new Uint8Array(W * H),
  still = new Uint8Array(W * H);
let out = buf,
  ox = 0,
  oy = 0,
  clip = null;
const R = Math.round,
  TAU = Math.PI * 2,
  mod = (a, b) => ((a % b) + b) % b;
const hash = (a, b = 0) => {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function px(x, y, c) {
  x = R(x) + ox;
  y = R(y) + oy;
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  if (clip && (x < clip[0] || y < clip[1] || x >= clip[2] || y >= clip[3])) return;
  out[y * W + x] = C[c];
}
function box(x, y, w, h, c) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c);
}
function frame(x, y, w, h, c) {
  box(x, y, w, 1, c);
  box(x, y + h - 1, w, 1, c);
  box(x, y, 1, h, c);
  box(x + w - 1, y, 1, h, c);
}
function plate(x, y, w, h, a, b, c) {
  box(x, y, w, h, b);
  box(x, y, w, 1, a);
  box(x, y, 1, h, a);
  box(x, y + h - 1, w, 1, c);
  box(x + w - 1, y, 1, h, c);
}
function line(x0, y0, x1, y1, c, th = 1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n,
      y = y0 + ((y1 - y0) * i) / n;
    th > 1 ? box(R(x - (th - 1) / 2), R(y - (th - 1) / 2), th, th, c) : px(x, y, c);
  }
}
function disc(x, y, r, c) {
  for (let j = -Math.ceil(r); j <= r; j++)
    for (let i = -Math.ceil(r); i <= r; i++) if (i * i + j * j <= r * r + 0.3 * r) px(x + i, y + j, c);
}
function ring(x, y, r, c, a0 = 0, a1 = TAU) {
  const n = Math.ceil(r * 8);
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    px(x + Math.cos(a) * r, y + Math.sin(a) * r, c);
  }
}
function shade(x, y, w, h, a, b, f) {
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(j & 3) * 4 + (i & 3)] / 16;
      px(x + i, y + j, f(i / w, j / h) > B ? b : a);
    }
}
const GL =
  'A:25755 B:65656 C:34443 D:65556 E:74647 F:74644 G:34553 H:55755 I:72227 L:44447 M:57755 N:65555 O:25552 P:65644 Q:25563 R:65655 S:34216 T:72222 V:55552 X:55255 Y:55222 Z:71247 K:55655 0:75557 1:26227 2:61247 3:61216 4:55711 5:74616 6:34757 7:71222 8:75757 9:75716 .:00002 -:00700 !:22202'
    .split(' ')
    .reduce((o, s) => {
      o[s[0]] = [...s.slice(2)].map(Number);
      return o;
    }, {});
const textW = s => s.length * 4 - 1;
function text(s, x, y, c) {
  for (const ch of s) {
    const g = GL[ch];
    if (g)
      g.forEach((r, j) => {
        for (let i = 0; i < 3; i++) if ((r >> (2 - i)) & 1) px(x + i, y + j, c);
      });
    x += 4;
  }
}
function sign(s, cx, y, bg = 'b1', fg = 'b4', ed = 'b2') {
  const w = textW(s) + 6,
    x = R(cx - w / 2);
  box(x, y, w, 9, bg);
  frame(x, y, w, 9, ed);
  text(s, x + 3, y + 2, fg);
}
function gear(x, y, r, n, a, c, d, hub = 'k1') {
  for (let j = -r - 3; j <= r + 3; j++)
    for (let i = -r - 3; i <= r + 3; i++) {
      const q = Math.hypot(i, j),
        t = Math.cos((Math.atan2(j, i) - a) * n);
      if (q < r || (q < r + 2.6 && t > 0.1)) {
        let k = q > r - 1.5 ? d : c;
        if (q > r * 0.35 && q < r * 0.72 && Math.cos((Math.atan2(j, i) - a) * 4) < 0.45) k = hub;
        if (q < r * 0.18) k = hub;
        px(x + i, y + j, k);
      }
    }
}
function flame(x, y, h, f, s = 0) {
  for (let j = 0; j < h; j++) {
    const v = j / h,
      w = Math.max(0, (1 - v) * h * 0.32 * (v < 0.2 ? 0.7 + v : 1)),
      d = Math.sin((f * TAU) / 12 + j * 0.7 + s * 2) * v * 1.8;
    for (let i = -w; i <= w; i++)
      px(x + d + i, y - j, Math.abs(i) < w * 0.45 && v < 0.6 ? 'f2' : v > 0.7 ? 'r4' : 'f1');
  }
}
function candle(x, y, h, f, s) {
  box(x, y - h, 2, h, 'p2');
  px(x + 1, y - 1, 'p1');
  const k = mod(f + s * 5, 8) < 4;
  px(x, y - h - 1, 'f2');
  px(x + 1, y - h - 1, 'f1');
  px(x + (k ? 0 : 1), y - h - 2, 'f2');
  if (mod(f + s * 7, 24) < 16) px(x + (k ? 1 : 0), y - h - 3, 'r4');
}
function skull(x, y, c = 'p2', d = 'k0') {
  box(x - 3, y - 3, 7, 5, c);
  box(x - 2, y - 4, 5, 1, c);
  box(x - 2, y + 2, 5, 2, c);
  box(x - 2, y - 1, 2, 2, d);
  box(x + 1, y - 1, 2, 2, d);
  px(x, y + 1, d);
  px(x - 1, y + 3, d);
  px(x + 1, y + 3, d);
}
function belt(x, y, w, f, dir = 1) {
  box(x, y, w, 5, 's1');
  box(x, y, w, 1, 's4');
  box(x, y + 4, w, 1, 's2');
  for (let i = -8; i < w + 8; i++)
    if (mod(i - dir * f * 1.0, 6) < 1 && i >= 0 && i < w) {
      px(x + i, y, 's2');
      px(x + i, y + 4, 's4');
    }
  for (let i = 5; i < w; i += 14) {
    disc(x + i, y + 2, 1, 's3');
  }
}
// clerk: feet at y, ~18 px tall
function clerk(x, y, o = {}) {
  const r = o.robe || 'k4',
    d = o.dark || 'k2',
    b = o.bob || 0;
  y = R(y);
  for (let j = 0; j < 11; j++) {
    const w = 2 + j * 0.28;
    box(R(x - w), y - 11 + j + (j < 4 ? b : 0), R(w * 2) + 1, 1, j > 9 ? d : r);
  }
  box(x - 1, y - 10 + b, 1, 9, d);
  const hy = y - 15 + b;
  box(x - 3, hy - 1, 7, 5, r);
  box(x - 2, hy - 2, 5, 1, r);
  box(x - 1 + (o.face || 0), hy, 3, 3, o.skin || 'n1');
  if (o.face !== undefined) {
    px(x + (o.face > 0 ? 1 : -1) + (o.face || 0), hy + 1, o.eye || 'k0');
  } else {
    px(x - 1, hy + 1, o.eye || 'k0');
    px(x + 1, hy + 1, o.eye || 'k0');
  }
  if (o.arm) {
    line(x + (o.arm[0] > x ? 2 : -2), y - 9 + b, o.arm[0], o.arm[1], r, 2);
    px(o.arm[0], o.arm[1], o.skin || 'n1');
  }
}
function quill(x, y, f) {
  line(x, y, x + 3, y - 6, 'p4');
  px(x + 4, y - 6, 's5');
  px(x + 4, y - 5, 's5');
  px(x, y, 'k0');
}
function bolt(x0, y0, x1, y1, s, c) {
  let x = x0,
    y = y0;
  for (let i = 1; i <= 6; i++) {
    const m = i < 6 ? 1 : 0,
      nx = x0 + ((x1 - x0) * i) / 6 + (hash(s, i) - 0.5) * 12 * m,
      ny = y0 + ((y1 - y0) * i) / 6 + (hash(i, s) - 0.5) * 12 * m;
    line(x, y, nx, ny, c);
    x = nx;
    y = ny;
  }
}
function bricks(c, d) {
  box(0, 0, 96, 96, c);
  for (let y = 0; y < 96; y += 8) {
    box(0, y, 96, 1, d);
    for (let x = ((y / 8) % 2) * 8; x < 96; x += 16) box(x, y, 1, 8, d);
  }
}
function arch(x, y, w, h, c, e) {
  for (let j = 0; j < h; j++) {
    const k = Math.min(1, Math.sqrt(j / (w * 0.75))),
      q = (w / 2) * k;
    box(R(x - q), y + j, R(q * 2) + 1, 1, c);
    if (e) {
      px(x - q - 1, y + j, e);
      px(x + q + 1, y + j, e);
    }
  }
}
function web(x, y, s, c = 's4') {
  const a = s < 0 ? -1 : 1,
    n = Math.abs(s);
  line(x, y, x + a * n, y, c);
  line(x, y, x, y + n, c);
  line(x, y, x + a * n * 0.7, y + n * 0.7, c);
  line(x + a * n * 0.6, y, x + a * n * 0.4, y + n * 0.4, c);
  line(x + a * n * 0.4, y + n * 0.4, x, y + n * 0.6, c);
}

// --- the document -------------------------------------------------------
const cache = {};
function grid(w, h) {
  return { w, h, d: new Uint8Array(w * h) };
}
function draw(g, fn) {
  const s = [out, ox, oy, clip];
  const t = new Uint8Array(W * H);
  out = t;
  ox = 0;
  oy = 0;
  clip = null;
  fn();
  for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) g.d[j * g.w + i] = t[j * W + i];
  [out, ox, oy, clip] = s;
  return g;
}
function paper(s) {
  const key = JSON.stringify(s);
  if (cache[key]) return cache[key];
  if (s.crate)
    return (cache[key] = draw(grid(15, 13), () => {
      box(1, 1, 13, 11, 'm3');
      frame(1, 1, 13, 11, 'm1');
      box(2, 4, 11, 1, 'm2');
      box(2, 8, 11, 1, 'm2');
      line(3, 2, 11, 10, 'k5');
      box(6, 1, 2, 11, 's3');
      if (s.hero) {
        disc(7, 6, 2, 'h1');
        px(6, 5, 'h2');
      } else {
        box(5, 5, 5, 3, 'p2');
        px(7, 6, 'r3');
      }
    }));
  if (s.roll)
    return (cache[key] = draw(grid(13, 7), () => {
      box(1, 1, 11, 5, 'p2');
      box(1, 1, 11, 2, 'p4');
      box(1, 5, 11, 1, 'p1');
      box(0, 1, 1, 5, 'b3');
      box(12, 1, 1, 5, 'b3');
      box(5, 1, 2, 5, s.hero ? 'h1' : 'r3');
      if (s.hero) box(4, 2, 4, 3, 'h1');
    }));
  return (cache[key] = draw(grid(17, 19), () => {
    const th = s.thick || 0;
    for (let i = th; i > 0; i--) {
      box(3 + i, 4 - i, 10, 13, i % 2 ? 'p1' : 'p2');
      box(12 + i, 4 - i, 1, 13, i % 2 ? 'k5' : 'p1');
    }
    const a = s.cert ? 's5' : s.dust ? 'p2' : 'p3';
    box(3, 4, 10, 13, a);
    box(3, 4, 10, 1, s.dust ? 'p3' : 'p4');
    box(3, 16, 10, 1, 'p1');
    box(12, 5, 1, 12, 'p1');
    if (!s.thick) px(12, 4, '_');
    const ink = s.cert ? 'k0' : s.psy ? 't3' : 'k4',
      n = s.lines || 0;
    for (let i = 0; i < n; i++) box(5, 6 + i * 2, i % 3 == 2 ? 4 : 6, 1, ink);
    if (s.cert) {
      frame(3, 4, 10, 13, 'k0');
      box(7, 6, 2, 6, 'k0');
      box(5, 8, 6, 1, 'k0');
    }
    if (s.psy && !s.cert) {
      px(5, 7, 'v3');
      px(9, 9, 'v3');
      px(7, 11, 't3');
    }
    if (s.holes)
      for (const [x, y] of [
        [5, 7],
        [8, 7],
        [10, 9],
        [6, 11],
        [9, 13],
        [5, 13],
      ])
        px(x, y, 'k0');
    if (s.seals > 0) {
      disc(10, 14, 1.6, 'r3');
      px(10, 14, 'r1');
    }
    if (s.seals > 1) {
      disc(5, 14, 1.6, 'r3');
      px(5, 14, 'r4');
    }
    if (s.seals > 2) {
      disc(8, 8, 1.8, 'r3');
      px(8, 8, 'r1');
      px(7, 10, 'r2');
      px(9, 10, 'r2');
      px(7, 11, 'r2');
      px(9, 11, 'r2');
    }
    if (s.dust) {
      px(4, 5, 's4');
      px(11, 10, 's4');
      px(6, 15, 's4');
    }
    if (s.hero) {
      disc(8, 11, 2.6, 'h1');
      px(7, 10, 'h2');
      px(8, 9, 'h2');
    }
  }));
}
function blit(g, cx, cy, a = 0, sc = 1) {
  cx = R(cx);
  cy = R(cy);
  const r = Math.ceil((Math.hypot(g.w, g.h) / 2) * sc),
    ca = Math.cos(-a),
    sa = Math.sin(-a);
  for (let j = -r; j <= r; j++)
    for (let i = -r; i <= r; i++) {
      const x = Math.round((i * ca - j * sa) / sc + (g.w - 1) / 2),
        y = Math.round((i * sa + j * ca) / sc + (g.h - 1) / 2);
      if (x < 0 || y < 0 || x >= g.w || y >= g.h) continue;
      const v = g.d[y * g.w + x];
      if (v) px(cx + i, cy + j, NAMES[v]);
    }
}
// tracks: [t,x,y,{hop,a,sc}] ; the options describe the way TO that key
function along(tr, t) {
  if (t < tr[0][0] || t > tr[tr.length - 1][0]) return null;
  let i = 1;
  while (i < tr.length - 1 && t > tr[i][0]) i++;
  const p = tr[i - 1],
    q = tr[i],
    u = q[0] == p[0] ? 1 : (t - p[0]) / (q[0] - p[0]),
    o = q[3] || {},
    po = p[3] || {};
  const a0 = po.a || 0,
    a1 = o.a || 0,
    s0 = po.sc ?? 1,
    s1 = o.sc ?? 1;
  return {
    x: p[1] + (q[1] - p[1]) * u,
    y: p[2] + (q[2] - p[2]) * u - (o.hop || 0) * 4 * u * (1 - u),
    a: a0 + (a1 - a0) * u + (o.sway ? Math.sin(u * TAU * o.sway) * 0.45 : 0),
    sc: s0 + (s1 - s0) * u,
    dx: q[1] - p[1],
    dy: q[2] - p[2],
  };
}
const byLength = (pts, T) => {
  let L = [0];
  for (let i = 1; i < pts.length; i++)
    L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return pts.map((p, i) => [(L[i] / L[L.length - 1]) * T, p[0], p[1]]);
};
const TUBE = [
  [48, 98],
  [48, 82],
  [16, 82],
  [16, 58],
  [80, 58],
  [80, 34],
  [32, 34],
  [32, 14],
  [48, 14],
  [48, -2],
];

// since(a): frames since some sheet was at local time a; who(a): its class mod 7
let F = 0,
  G = 0,
  I = 0;
const since = a => mod(F - I * STAY - a, STEP);
const whoK = a => mod(Math.floor((F - I * STAY - a) / STEP), SHEETS);
const who = a => whoK(a) % 7;
const wave = (n, s = 0) => Math.sin(TAU * ((F * n) / LOOP + s));
const bump = (t, a, b, c, d) => (t < a || t > d ? 0 : t < b ? (t - a) / (b - a) : t <= c ? 1 : (d - t) / (d - c));

const TILES = [
  {
    at: [0, 3],
    name: 'FRONS',
    ru: 'Фронт',
    say: 'Вместо патронов пришёл ящик пуговиц. Солдат пишет новое прошение.',
    tracks: [
      [
        [0, 97, 48],
        [24, 70, 69, { a: 0 }],
        [44, 70, 69],
      ],
      [
        [56, 27, 70, { sc: 0.35 }],
        [66, 27, 68],
        [76, 27, 66],
        [84, 30, 58],
        [98, 48, -1, { a: 0.5 }],
      ],
    ],
    bg() {
      shade(0, 0, 96, 64, 'g1', 'g2', (x, y) => y * 0.9);
      shade(0, 40, 96, 24, 'g2', 'g3', (x, y) => y * 0.55);
      for (const [x, h, w] of [
        [8, 30, 7],
        [18, 20, 10],
        [84, 26, 8],
        [72, 15, 12],
      ]) {
        box(x - w / 2, 62 - h, w, h, 'g1');
        for (let j = 0; j < 5; j++) box(x - w / 2 + (j * w) / 5, 60 - h - hash(x, j) * 6, 2, 7, 'g1');
      }
      arch(8, 45, 4, 9, 'g3');
      arch(84, 46, 4, 8, 'g3');
      box(0, 62, 96, 34, 'm2');
      for (let x = 0; x < 96; x++) {
        const h = R(2 + 2 * Math.sin(x * 0.3) + hash(x) * 2);
        box(x, 62 - h, 1, h + 1, 'm3');
      }
      box(6, 76, 84, 20, 'm1');
      box(6, 76, 84, 2, 'k1');
      for (let x = 8; x < 90; x += 11) {
        box(x, 76, 2, 20, 'm2');
      }
      box(6, 82, 84, 1, 'm2');
      box(6, 89, 84, 1, 'm2');
      for (let i = 0; i < 70; i++) px(hash(i) * 96, 64 + hash(i, 2) * 31, i % 2 ? 'm3' : 'm1');
      for (let i = 0; i < 7; i++) {
        const x = i * 6 + 52;
        box(x, 62, 6, 4, 'k5');
        box(x, 62, 6, 1, 'p1');
      }
      for (let i = 0; i < 60; i++) {
        const x = 78 + hash(i, 7) * 16 - 8 * hash(i, 8),
          y = 94 - hash(i, 9) * Math.max(1, 16 - Math.abs(x - 84) * 1.1);
        px(x, y, 'b4');
        px(x + 1, y, 'b2');
      }
      line(0, 60, 20, 54, 's3');
      line(4, 56, 8, 61, 's3');
      line(13, 54, 17, 59, 's3');
      line(5, 61, 8, 55, 's4');
      line(14, 59, 17, 53, 's4');
      sign('FRONS', 76, 3, 'g1', 'g4', 'g2');
    },
    back() {
      const a = mod(F, 56),
        k = Math.floor(mod(F, LOOP) / 56);
      if (a < 9) {
        const x = [14, 78, 44][k],
          y = [40, 38, 46][k];
        disc(x, y, 2 + a * 0.8, a < 4 ? 'f2' : 'r4');
        if (a < 5) disc(x, y, 2, 'w');
      }
      const open = since(36);
      if (open < 18) {
        for (let i = 0; i < 9; i++) {
          const u = open,
            vx = (hash(i, 3) - 0.35) * 1.9,
            x = 70 + vx * u,
            y = 64 - (1.2 + hash(i, 4) * 1.3) * u + 0.12 * u * u;
          if (y < 78) {
            px(x, y, 'b5');
            px(x + 1, y, 'b3');
          }
        }
      }
      clerk(56, 92, {
        robe: 'g2',
        dark: 'g1',
        skin: 'n2',
        face: 1,
        bob: open < 8 ? -1 : 0,
        arm: [61, R(78 - (open < 12 ? 5 : 0))],
      });
      box(52, 73, 9, 2, 'g3');
      box(51, 75, 11, 1, 'g1');
    },
    front() {
      const t = since(56);
      clerk(24, 92, {
        robe: 'g2',
        dark: 'g1',
        skin: 'n2',
        face: 1,
        arm: [31, R(t < 10 ? 75 + wave(28) * 1.5 : t < 20 ? 74 : 66)],
      });
      box(20, 73, 9, 2, 'g3');
      box(19, 75, 11, 1, 'g1');
      if (t < 12) quill(31, 74, F);
    },
  },
  {
    at: [0, 2],
    name: 'VOX',
    ru: 'Пневмопочта',
    say: 'Прошение свёрнуто в капсулу и пущено по трубам. Трубы проложены по утверждённому, а не по короткому пути.',
    tracks: [byLength(TUBE, 98)],
    roll: true,
    bg() {
      bricks('t1', 't0');
      box(0, 90, 96, 6, 'k1');
      for (let i = 1; i < TUBE.length; i++) {
        const [a, b] = [TUBE[i - 1], TUBE[i]];
        line(a[0], a[1], b[0], b[1], 's1', 13);
      }
      for (let i = 1; i < TUBE.length; i++) {
        const [a, b] = [TUBE[i - 1], TUBE[i]];
        line(a[0], a[1], b[0], b[1], 't2', 11);
      }
      for (let i = 1; i < TUBE.length; i++) {
        const [a, b] = [TUBE[i - 1], TUBE[i]];
        line(a[0], a[1], b[0], b[1], 't1', 7);
      }
      plate(54, 66, 34, 24, 'b4', 'b2', 'b1');
      sign('VOX', 70, 79);
      for (const [x, y] of [
        [62, 73],
        [78, 73],
      ]) {
        disc(x, y, 5, 'p3');
        ring(x, y, 5, 'b1');
      }
    },
    back() {
      for (const [x, y, s] of [
        [62, 73, 0],
        [78, 73, 0.4],
      ]) {
        const a = -2.4 + 1.6 * (0.5 + 0.5 * wave(7, s)) + (since(38) < 5 ? 0.8 : 0);
        line(x, y, x + Math.cos(a) * 4, y + Math.sin(a) * 4, 'r3');
      }
    },
    front() {
      for (let i = 1; i < TUBE.length; i++) {
        const [a, b] = [TUBE[i - 1], TUBE[i]];
        if (a[0] == b[0]) {
          line(a[0] - 3, a[1], b[0] - 3, b[1], 't4');
          line(a[0] + 5, a[1], b[0] + 5, b[1], 't2');
        } else {
          line(a[0], a[1] - 3, b[0], b[1] - 3, 't4');
          line(a[0], a[1] + 5, b[0], b[1] + 5, 't2');
        }
      }
      for (const p of TUBE.slice(1, -1)) {
        plate(p[0] - 7, p[1] - 7, 15, 15, 'b4', 'b3', 'b1');
        disc(p[0], p[1], 3, 'b2');
        const q = since(0);
        px(p[0] - 5, p[1] - 5, 'b1');
        px(p[0] + 5, p[1] + 5, 'b1');
      }
      const a = (F * TAU) / 24;
      clerk(35, 90, {
        robe: 't2',
        dark: 't0',
        face: 1,
        bob: Math.sin(a) > 0 ? 0 : 1,
        arm: [R(44 + Math.cos(a) * 3), R(78 + Math.sin(a) * 3)],
      });
      ring(44, 78, 4, 's4');
      disc(44, 78, 1, 's5');
      line(44, 78, 54, 78, 's3');
      const b = since(6);
      for (let i = 0; i < 3; i++) {
        const u = mod(b + i * 8, 24);
        disc(60 + i * 4 - u * 0.2, 22 - u * 0.5, 1 + u * 0.1, u < 14 ? 's5' : 's3');
      }
      plate(56, 20, 14, 6, 's4', 's2', 's1');
    },
  },
  {
    at: [0, 1],
    name: 'IMMATERIVM',
    ru: 'Варп',
    say: 'Лист ныряет в разлом и выходит из другого раньше, чем вошёл. Канцелярия фиксирует опережение графика.',
    tracks: [
      [
        [0, 48, 97],
        [22, 40, 80, { a: -0.4 }],
        [44, 30, 62, { a: -5, sc: 0.15 }],
      ],
      [
        [28, 67, 32, { sc: 0.15, a: 4 }],
        [52, 60, 20, { a: 0.5, sway: 0 }],
        [74, 40, 18, { a: -0.3 }],
        [98, 48, -1],
      ],
    ],
    bg() {
      box(0, 0, 96, 96, 'v0');
    },
    back() {
      const a = (F * TAU) / LOOP;
      for (let y = 0; y < 96; y += 1)
        for (let x = 0; x < 96; x += 1) {
          const d1 = Math.hypot(x - 30, y - 62),
            d2 = Math.hypot(x - 67, y - 32);
          const v =
            Math.sin(Math.atan2(y - 62, x - 30) * 3 + d1 * 0.28 - a * 7) +
            Math.sin(-Math.atan2(y - 32, x - 67) * 3 + d2 * 0.28 - a * 7);
          const z = v + (((x + y * 2) & 3) - 1.5) * 0.22;
          if (z > 1.15) px(x, y, 'v3');
          else if (z > 0.35) px(x, y, 'v2');
          else if (z > -0.7) px(x, y, 'v1');
        }
      for (const [x, y, s] of [
        [30, 62, 1],
        [67, 32, -1],
      ]) {
        const q = s > 0 ? since(44) : since(28),
          r = 9 + (q < 8 ? 4 - q / 2 : 0) + wave(7) * 0.7;
        disc(x, y, r + 2, 'v3');
        disc(x, y, r, 'v4');
        disc(x, y, r - 2, 'v0');
        for (let i = 0; i < 10; i++) {
          const g = (i * TAU) / 10 + s * a * 7;
          px(x + Math.cos(g) * (r - 4), y + Math.sin(g) * (r - 4), 'v5');
        }
        ring(x, y, r + 1, 'v5', a * 7 * s, a * 7 * s + 2);
      }
      for (const [x, y, n] of [
        [14, 20, 0],
        [82, 66, 2],
        [70, 84, 4],
        [14, 40, 5],
      ]) {
        const o = mod(F + n * 24, LOOP),
          w = bump(o, 10, 16, 70, 78);
        if (w > 0) {
          const h = R(3 * w);
          for (let i = -5; i <= 5; i++) {
            const g = R(h * (1 - Math.abs(i) / 5.5));
            box(x + i, y - g, 1, g * 2 + 1, 'f2');
          }
          if (h > 1) {
            box(x - 1 + R(wave(3, n / 7) * 2), y - h + 1, 2, h * 2 - 1, 'k0');
          }
        }
      }
    },
    front() {
      for (let j = 0; j < 2; j++) {
        const X = j ? 96 : 0,
          d = j ? -1 : 1;
        for (let i = 0; i < 18; i++) {
          const t = i / 18;
          disc(
            X + d * i * 1.2,
            86 - i * 1.1 + Math.sin(i * 0.35 - (F * TAU) / 42 + j * 2) * (2 + i * 0.2),
            3.2 * (1 - t) + 0.8,
            i % 4 == 1 ? 'v5' : 'v3'
          );
        }
      }
      sign('IMMATERIVM', 73, 85, 'v1', 'v5', 'v3');
    },
  },
  {
    at: [0, 0],
    name: 'SCRIPTORIVM',
    ru: 'Скрипторий',
    say: 'Сервиторы переписывают прошение начисто. «Патроны» в копии читаются уже не так уверенно.',
    tracks: [
      [
        [0, 48, 97],
        [10, 48, 80],
        [22, 14, 80],
        [38, 14, 50],
        [58, 42, 50],
        [66, 42, 50],
        [80, 70, 50],
        [88, 72, 50],
        [98, 97, 48],
      ],
    ],
    bg() {
      bricks('k2', 'k1');
      arch(48, 4, 20, 26, 'r1', 'k4');
      arch(48, 8, 12, 22, 'r3');
      box(47, 6, 2, 24, 'k2');
      box(40, 18, 17, 1, 'k2');
      disc(48, 16, 3, 'f2');
      for (const x of [3, 67]) {
        box(x, 8, 26, 24, 'k1');
        for (let r = 0; r < 2; r++) {
          for (let i = 0; i < 11; i++) {
            const h = 6 + R(hash(i, x + r) * 3);
            box(x + 2 + i * 2, 19 + r * 12 - h, 2, h, ['r2', 'k5', 'g2', 'b2', 't2'][R(hash(i, r + x) * 4)]);
            px(x + 2 + i * 2, 20 + r * 12 - h, 'b4');
          }
          box(x, 19 + r * 12, 26, 1, 'k4');
        }
      }
      box(0, 90, 96, 6, 'k0');
      plate(7, 42, 3, 46, 's4', 's2', 's1');
      plate(19, 42, 3, 46, 's4', 's2', 's1');
      sign('SCRIPTORIVM', 66, 63);
    },
    back() {
      for (let i = 0; i < 5; i++) box(10, R(46 + mod(i * 9 - F * 0.75, 42)), 9, 1, 's3');
      belt(22, 57, 74, F);
      belt(20, 87, 36, F, -1);
      for (const [x, t, s] of [
        [34, 58, 0],
        [62, 82, 1],
      ]) {
        const q = since(t),
          w = q < 9;
        clerk(x, 57, { robe: s ? 'k5' : 'k4', skin: 'q2', eye: 'r3', face: 1, bob: w ? (mod(F, 4) < 2 ? 0 : 1) : 0 });
      }
    },
    front() {
      for (const [x, t, s] of [
        [34, 58, 0],
        [62, 82, 1],
      ]) {
        const q = since(t),
          w = q < 9,
          hx = w ? x + 8 + Math.sin((F * TAU) / 4 + s) * 3 : x + 9,
          hy = w ? 50 + q * 0.3 : 41;
        line(x + 3, 48, x + 7, 44, 's4', 2);
        line(x + 7, 44, hx, hy - 2, 's5');
        quill(hx, hy, F);
      }
      candle(26, 57, 5, F, 1);
      candle(90, 79, 7, F, 3);
      candle(4, 42, 5, F, 2);
      for (let i = 0; i < 3; i++) {
        const u = mod(F + i * 56, LOOP) / LOOP;
        px(70 + wave(2, i / 3) * 9 + i * 6, 74 - u * 14, 'b2');
      }
    },
  },
  {
    at: [1, 0],
    name: 'SIGILLVM',
    ru: 'Печати',
    say: 'Одна печать удостоверяет прошение, вторая удостоверяет первую, третья закрывает текст.',
    tracks: [
      [
        [0, -1, 48],
        [13, 20, 48],
        [23, 20, 48],
        [41, 48, 48],
        [54, 48, 48],
        [72, 76, 48],
        [86, 76, 48],
        [98, 97, 48],
      ],
    ],
    bg() {
      bricks('r1', 'r0');
      for (let x = 10; x < 96; x += 28) {
        box(x - 1, 0, 20, 1, 'b3');
      }
      box(0, 0, 96, 7, 's1');
      box(0, 6, 96, 1, 's4');
      for (let x = 4; x < 96; x += 8) px(x, 3, 's4');
      box(0, 88, 96, 8, 'k0');
      plate(6, 66, 26, 22, 'b4', 'b2', 'b1');
      sign('SIGILLVM', 68, 76, 'r0', 'f2', 'r2');
      disc(19, 77, 7, 'k1');
    },
    back() {
      belt(0, 57, 96, F);
      gear(40, 20, 8, 10, (F * TAU) / 56, 'b3', 'b2', 'r0');
      gear(61, 20, 8, 10, (-F * TAU) / 56 + 0.3, 's4', 's3', 'r0');
    },
    front() {
      [
        [20, 12, 1],
        [48, 44, 2],
        [76, 76, 1],
      ].forEach(([x, t, w], i) => {
        const q = since(t),
          d = q < 4 ? q / 4 : q < 7 ? 1 : Math.max(0, 1 - (q - 7) / 9),
          y = 12 + d * (i == 1 ? 20 : 22),
          s = w > 1 ? 8 : 5;
        box(x - 2, 7, 5, R(y - 3), 's4');
        box(x - 2, 7, 1, R(y - 3), 's5');
        plate(x - s, y + 1, s * 2 + 1, 7, 'b5', 'b3', 'b1');
        if (i == 1) skull(x, y + 4, 'p3');
        box(x - s + 2, y + 8, s * 2 - 3, 2, 'r3');
        if (q >= 4 && q < 8) {
          for (let k = 0; k < 6; k++) px(x + (k - 2.5) * (q - 2) * 0.9, 44 - hash(k, i) * 6 - (q - 4), 'r4');
        }
      });
      const b = mod(F, 24);
      flame(19, 82, 9 + wave(14) * 1, F, 1);
      disc(14 + wave(14), 70 - b * 0.0, 1, 'r3');
      for (let i = 0; i < 3; i++) {
        const u = mod(b + i * 8, 24);
        ring(13 + i * 6, 67 - u * 0.25, 1 + u * 0.07, u < 16 ? 'r3' : 'r2');
      }
      clerk(41, 88, { robe: 'r2', dark: 'r0', face: -1, arm: [33, R(77 + wave(7) * 2)] });
    },
  },
  {
    at: [2, 0],
    name: 'ORDO',
    ru: 'Лестница резолюций',
    say: 'Первый стол, второй стол, вернуть на доработку, снова второй. С каждым шагом дело толще.',
    tracks: [
      [
        [0, -1, 48],
        [10, 17, 52],
        [16, 17, 52],
        [26, 48, 28, { hop: 10 }],
        [34, 48, 28],
        [46, 17, 52, { hop: 13, a: 0 }],
        [52, 17, 52],
        [66, 48, 28, { hop: 10 }],
        [70, 48, 28],
        [82, 79, 52, { hop: 10 }],
        [88, 79, 52],
        [98, 97, 48],
      ],
    ],
    bg() {
      shade(0, 0, 96, 96, 'k1', 'k2', (x, y) => 0.9 - y);
      for (const x of [16, 48, 80]) {
        arch(x, 4, 18, 38, 'k3', 'k4');
        box(x, 6, 1, 36, 'k1');
      }
      for (let i = 0; i < 5; i++) plate(25 + i * 4, 86 - i * 9 + 1, 46 - i * 8 + 1, 9 * (i + 1), 'k5', 'k4', 'k2');
      plate(6, 60, 24, 36, 'k5', 'k3', 'k1');
      plate(67, 60, 24, 36, 'k5', 'k3', 'k1');
      plate(36, 36, 25, 60, 'b3', 'k4', 'k2');
      for (const x of [18, 79]) {
        box(x - 8, 65, 16, 6, 'k2');
        px(x, 68, 'b4');
        box(x - 8, 74, 16, 6, 'k2');
        px(x, 77, 'b4');
      }
      sign('ORDO', 48, 46);
      disc(48, 70, 7, 'p3');
      ring(48, 70, 7, 'b3');
      ring(48, 70, 8, 'b1');
    },
    back() {
      const h = (F * TAU) / LOOP;
      line(48, 70, 48 + Math.sin(h * 7) * 5, 70 - Math.cos(h * 7) * 5, 'k0');
      line(48, 70, 48 + Math.sin(-h) * 3, 70 - Math.cos(h) * 3, 'r2');
      clerk(9, 61, { robe: 't2', dark: 't1', face: 1, bob: since(10) < 4 || since(46) < 4 ? 1 : 0 });
      clerk(89, 61, { robe: 'g2', dark: 'g1', face: -1, bob: since(82) < 4 ? 1 : 0 });
      const s = since(34) < 6 ? R(wave(28) * 1) : 0;
      clerk(48 + s * 0, 37, { robe: 'r2', dark: 'r1' });
      box(44 + s, 17, 9, 2, 'b4');
      box(46 + s, 13, 5, 4, 'b4');
      px(48 + s, 14, 'r3');
    },
    front() {
      const st = (x, y, t) => {
        const q = since(t),
          d = q < 3 ? q * 3 : Math.max(0, 9 - (q - 3) * 1.5);
        box(x, y - 12 + d, 2, 4, 'k5');
        box(x - 2, y - 8 + d, 6, 2, 'b4');
      };
      st(13, 50, 11);
      st(84, 50, 83);
      box(3, 60, 29, 2, 'k5');
      box(65, 60, 28, 2, 'k5');
      box(34, 36, 29, 2, 'b4');
      for (const [x, n] of [
        [4, 5],
        [88, 7],
      ])
        for (let i = 0; i < n; i++) box(x + (i % 2), 58 - i * 2, 6, 2, i % 2 ? 'p2' : 'p1');
    },
  },
  {
    at: [3, 0],
    name: 'INQVISITIO',
    ru: 'Инквизиция',
    say: 'Каждый седьмой лист сжигают, а взамен выдают справку о сожжении.',
    tracks: [
      [
        [0, -1, 48],
        [28, 46, 48],
        [60, 46, 48],
        [70, 48, 62, { a: 0.3 }],
        [98, 48, 98],
      ],
    ],
    bg() {
      bricks('k2', 'k0');
      arch(18, 62, 24, 30, 'r0', 'k5');
      box(5, 90, 27, 6, 'k5');
      arch(74, 4, 26, 40, 'r1', 'k4');
      for (const a of [0, 1, 2, 3, 4, 5]) {
        const g = (a * TAU) / 6;
        line(74, 22, 74 + Math.cos(g) * 9, 22 + Math.sin(g) * 9, 'r3');
      }
      disc(74, 22, 3, 'f1');
      box(38, 62, 22, 34, 'k0');
      box(37, 60, 2, 36, 's3');
      box(59, 60, 2, 36, 's3');
      sign('INQVISITIO', 28, 6, 'r0', 'r4', 'r2');
      line(62, 92, 96, 92, 'k5');
    },
    back() {
      belt(0, 57, 38, F);
      for (const x of [10, 16, 22, 27]) flame(x, 90, 13 + hash(x) * 7, F, x);
      box(6, 88, 25, 1, 'k0');
      const q = since(36),
        b = who(36) == BURN;
      const X = 76,
        Y = 92;
      clerk(X, Y, { robe: 'k1', dark: 'k0', face: -1, skin: 'n1' });
      for (let j = 0; j < 26; j++) {
        const w = 3 + j * 0.28;
        box(R(X - w), Y - 26 + j, R(w * 2) + 1, 1, j % 9 == 8 ? 'r1' : 'k1');
      }
      box(X - 1, Y - 24, 1, 22, 'r2');
      box(X - 3, Y - 34, 7, 8, 'n1');
      box(X - 3, Y - 31, 2, 1, 'k0');
      box(X - 3, Y - 28, 5, 2, 'k4');
      box(X - 9, Y - 36, 19, 2, 'k0');
      box(X - 5, Y - 41, 11, 5, 'k0');
      box(X - 5, Y - 37, 11, 1, 'r3');
      px(X, Y - 20, 'b4');
      box(X - 1, Y - 19, 3, 3, 'b4');
      line(X - 4, Y - 23, 62, 64, 'k3', 3);
      plate(54, 58, 10, 4, 's5', 's3', 's1');
    },
    front() {
      const q = since(36),
        b = who(36) == BURN;
      if (b && q < 20) {
        for (let i = 0; i < 34; i++) {
          const u = hash(i, G),
            x = 54 - u * 26,
            y = 58 - u * 9 + (hash(G, i) - 0.5) * (4 + u * 16);
          disc(x, y, 1 + u * 2.4, u < 0.3 ? 'f2' : hash(i, G + 9) < 0.5 ? 'f1' : 'r4');
        }
      } else {
        px(54, 59, mod(F, 6) < 3 ? 'f2' : 'r4');
        if (q < 14) {
          const y = 40 + q * 1.2;
          line(70, 59 - 1, 52, y, 'r3');
          line(40, y, 53, y, 'r4');
        }
      }
      if ((b && q >= 12) || (who(36 + 24) == BURN && q < 4)) {
        for (let i = 0; i < 8; i++) px(40 + hash(i) * 14, 56 - hash(i, 2) * 3, 's2');
      }
    },
  },
  {
    at: [3, 1],
    name: 'ASTROPATHICA',
    ru: 'Астропат',
    say: 'Слепой псайкер кричит текст сквозь звёзды. На том конце записали как расслышали.',
    tracks: [
      [
        [0, 48, -1],
        [26, 48, 22],
        [34, 48, 26, { sc: 0.3 }],
      ],
      [
        [52, 48, 67, { sc: 0.2 }],
        [62, 48, 69],
        [72, 48, 74],
        [98, 48, 98],
      ],
    ],
    bg() {
      box(0, 0, 96, 96, 't0');
      for (let i = 0; i < 40; i++) px(hash(i, 5) * 96, hash(i, 6) * 50, i % 4 ? 't2' : 't4');
      for (const r of [44, 36])
        for (let a = Math.PI; a < TAU; a += 0.02) {
          px(48 + Math.cos(a) * r, 56 + Math.sin(a) * r, 't2');
        }
      box(0, 86, 96, 10, 't1');
      box(36, 40, 25, 48, 't1');
      plate(34, 38, 5, 50, 's4', 's2', 's1');
      plate(58, 38, 5, 50, 's4', 's2', 's1');
      box(38, 64, 21, 5, 's2');
      for (const x of [9, 87]) {
        plate(x - 3, 48, 7, 40, 'b4', 'b2', 'b1');
        for (let j = 0; j < 7; j++) box(x - 5, 50 + j * 5, 11, 2, 'b3');
      }
      sign('CHORVS', 17, 4, 't0', 't4', 't2');
    },
    back() {
      const q = since(34),
        on = q < 14;
      for (let j = 0; j < 16; j++) {
        const w = 5 + j * 0.3;
        box(R(48 - w), 52 + j, R(w * 2) + 1, 1, 't2');
      }
      box(44, 41, 9, 11, 'q2');
      box(43, 43, 11, 6, 'q2');
      box(44, 45, 9, 2, on ? 'w' : 's2');
      box(46, 49, 5, on ? 3 : 1, 'k0');
      box(42, 39, 13, 3, 't2');
      line(40, 55, 34, 62, 't2', 3);
      line(56, 55, 62, 62, 't2', 3);
      for (const [x, s] of [
        [9, 0],
        [87, 1],
      ]) {
        disc(x, 44, 4, on ? 't4' : 't3');
        px(x - 1, 43, 'w');
      }
      for (const [x, s] of [
        [22, 0],
        [74, 1],
      ]) {
        const b = on ? -1 : 0;
        clerk(x, 86, { robe: 't2', dark: 't1', skin: 'q2', bob: b });
        px(x, 73 + b, on ? 'k0' : 'q1');
      }
    },
    front() {
      const q = since(34);
      if (q < 14) {
        const w = q < 4 ? q : q > 10 ? 14 - q : 4;
        for (const x of [45, 51])
          for (let y = 0; y < 45; y++)
            for (let i = -w / 2; i <= w / 2; i++)
              px(x + (x - 48) * (45 - y) * 0.05 * (x < 48 ? 1 : 1) + i, y, Math.abs(i) < 1 ? 'w' : 't4');
        bolt(9, 42, 42, 40, G >> 1, 't4');
        bolt(87, 42, 54, 40, (G >> 1) + 50, 'w');
      }
      const r = mod(F, 24) * 2;
      ring(48, 44, 10 + r, r < 18 ? 't4' : r < 34 ? 't3' : 't2', Math.PI * 1.1, Math.PI * 1.9);
    },
  },
  {
    at: [3, 2],
    name: 'ARCHIVVM',
    ru: 'Архив',
    say: 'Дело сдано на хранение. Архивариус скончался триста лет назад, но смену не сдал.',
    tracks: [
      [
        [0, 48, -1],
        [14, 40, 16, { sway: 1 }],
        [28, 46, 36, { sway: 1, a: 0.6 }],
        [36, 46, 50, { a: 1.2 }],
      ],
      [
        [72, 48, 80, { sc: 0.5 }],
        [80, 48, 82],
        [98, 48, 98],
      ],
    ],
    bg() {
      shade(0, 0, 96, 96, 'k1', 'k3', (x, y) => 0.55 - y * 0.5);
      for (let s = 0; s < 2; s++)
        for (let r = 0; r < 6; r++)
          for (let i = 0; i < 8; i++) {
            const x = s ? 66 + i * 4 : -2 + i * 4,
              y = 4 + r * 9;
            box(x, y + 8, 4, 1, 'k5');
            disc(x + 2, y + 5, 1.6, hash(i, r + s * 9) < 0.2 ? 'k1' : 'p1');
            px(x + 2, y + 5, 'k4');
          }
      web(0, 0, 15);
      web(95, 0, -13);
      sign('ARCHIVVM', 20, 4);
    },
    back() {
      clerk(76, 52, { robe: 'k5', dark: 'k4', skin: 'p3', face: -1 });
      skull(75, 36, 'p3');
      const q = mod(F - 2, 24),
        d = q < 10 ? q / 10 : 1 - (q - 10) / 14;
      line(72, 43, 62 - d * 3, 50 - d * 9, 'k5');
      line(72, 43, 72 - 4, 45, 'p3', 2);
      box(59 - d * 3, 48 - d * 9, 5, 4, 's4');
      const s = mod(F, 56);
      if (s > 8 && s < 36) {
        const u = s - 8;
        blit(paper({ roll: 1 }), 60 - u * 1.7, 42 - u * 1.7 + u * u * 0.075, u * 0.3);
      }
    },
    front() {
      for (let y = 40; y < 96; y++) {
        const w = Math.min(48, (y - 38) * 1.15 + 5 * Math.sin(y * 0.5));
        box(R(48 - w), y, R(w * 2), 1, 'k4');
      }
      for (let i = 0; i < 230; i++) {
        const v = Math.sqrt(hash(i, 11)),
          y = 42 + v * 56,
          w = Math.min(47, (y - 38) * 1.1),
          x = 48 + (hash(i, 12) * 2 - 1) * w,
          c = hash(i, 13);
        if (Math.abs(x - 48) < 13 && y > 68) continue;
        if (c < 0.55) {
          const a = hash(i, 14) < 0.5;
          box(x - 4, y, 8, 3, 'p2');
          box(x - 4, y + 2, 8, 1, 'k5');
          px(x - 4, y + 1, 'k4');
          px(x + 3, y + 1, 'k4');
        } else {
          box(x - 3, y - 2, 6, 5, c < 0.8 ? 'p1' : 'p2');
          box(x - 2, y, 4, 1, 'k4');
          box(x - 3, y + 2, 6, 1, 'k3');
        }
      }
      const bump = since(36);
      if (bump < 6) for (let i = 0; i < 7; i++) px(46 + (i - 3) * (2 + bump), 46 - bump * 0.8 - hash(i) * 3, 'p1');
      arch(48, 64, 24, 32, 'k0', 'b3');
      candle(6, 94, 8, F, 2);
      candle(88, 92, 9, F, 5);
    },
  },
  {
    at: [3, 3],
    name: 'COGITATOR',
    ru: 'Когитатор',
    say: 'Машинный дух пробивает в деле отверстия. Значение отверстий утрачено, пробивать обязательно.',
    tracks: [
      [
        [0, 48, -1],
        [22, 48, 18],
        [36, 48, 38],
      ],
      [
        [60, 24, 48, { sc: 0.9 }],
        [98, -1, 48],
      ],
    ],
    bg() {
      box(0, 0, 96, 96, 'k1');
      for (let i = 0; i < 7; i++) box(i * 14 + 4, 0, 3, 96, 'r0');
      box(0, 88, 96, 8, 'r1');
      for (let x = 0; x < 96; x += 8) box(x, 88, 4, 2, 'k0');
      plate(72, 0, 6, 50, 's4', 's2', 's1');
      plate(84, 0, 6, 70, 'b4', 'b2', 'b1');
    },
    back() {
      gear(82, 22, 11, 12, (F * TAU) / 84, 'b3', 'b2', 'k1');
      gear(66, 10, 7, 8, (-F * TAU) / 56, 's4', 's3', 'k1');
      gear(14, 18, 12, 12, (F * TAU) / 84, 's4', 's2', 'k1');
      gear(20, 76, 9, 10, (-F * TAU) / 56, 'b3', 'b1', 'k1');
      belt(0, 57, 32, F, -1);
    },
    front() {
      plate(26, 30, 46, 44, 's5', 's3', 's1');
      box(36, 28, 25, 5, 'k0');
      box(26, 40, 5, 18, 'k0');
      const sh = since(46) < 8 ? mod(F, 2) : 0;
      for (const [x, d] of [
        [39, 1],
        [57, -1],
      ]) {
        disc(x, 27, 4, 's4');
        const a = ((F * TAU) / 24) * d;
        line(x, 27, x + Math.cos(a) * 3, 27 + Math.sin(a) * 3, 'k0');
      }
      box(36, 37, 31, 15, 'k0');
      const on = since(38) < 16;
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 3; j++) {
          const l = hash(i + j * 6, Math.floor(G / 6)) < (on ? 0.75 : 0.3);
          box(38 + i * 5, 39 + j * 4, 3, 2, l ? (on ? 'r4' : 'g4') : 'g1');
        }
      sign('COGITATOR', 49, 55, 's1', 'g4', 's2');
      for (let i = 0; i < 4; i++) box(33 + i * 9, 67, 5, 3 + (since(46) < 12 && mod(F + i, 4) < 2 ? 2 : 0), 'b3');
      clerk(82, 90, { robe: 'r3', dark: 'r1', skin: 's4', eye: 'g4', face: -1, bob: wave(7) > 0 ? 0 : 1 });
      gear(82, 82, 2, 8, 0, 's5', 's4', 'r1');
      for (let i = 0; i < 3; i++) {
        let x = 84,
          y = 78;
        for (let j = 0; j < 8; j++) {
          const nx = x - 2.4 + i * 1.2,
            ny = y - 2 + Math.sin((F * TAU) / 42 + j * 0.6 + i * 2) * 1.6;
          line(x, y, nx, ny, 's4');
          x = nx;
          y = ny;
        }
        px(x, y, 'r4');
      }
      const u = (F * TAU) / 42,
        cx = 88 + Math.sin(u) * 4;
      line(86, 76, cx, 86, 'b3');
      disc(cx, 87, 1.6, 'b4');
      for (let i = 0; i < 4; i++) {
        const k = mod(F + i * 6, 24);
        px(cx + Math.sin(k * 0.5) * 2, 84 - k * 0.7, 's4');
      }
    },
  },
  {
    at: [2, 3],
    name: 'MVNITORVM',
    ru: 'Муниторум',
    say: 'Отверстие прочитано как «пуговицы». Полка патронов полна, но на неё нет заявки.',
    tracks: [
      [
        [0, 97, 48],
        [6, 91, 46],
        [24, 67, 13, { hop: 5, a: -0.25 }],
        [38, 67, 32, { a: 0.1 }],
      ],
      [
        [54, 46, 50],
        [98, -1, 48],
      ],
    ],
    bg() {
      bricks('m1', 'k1');
      for (let r = 0; r < 2; r++) {
        box(2, 20 + r * 13, 42, 1, 'k5');
        for (let i = 0; i < 5; i++) {
          const x = 4 + i * 8,
            y = 10 + r * 13;
          plate(x, y, 7, 10, 'g3', 'g2', 'g1');
          box(x + 2, y + 3, 1, 4, 'b4');
          box(x + 4, y + 3, 1, 4, 'b4');
        }
      }
      web(2, 8, 10);
      web(44, 8, -9);
      text('BOLTER', 12, 2, 'p1');
      box(0, 90, 96, 6, 'k0');
      sign('MVNITORVM', 48, 80);
    },
    back() {
      belt(0, 57, 96, F, -1);
      clerk(14, 90, { robe: 'm3', dark: 'm2', face: 1, arm: [21, 82] });
      box(20, 78, 6, 8, 'p2');
      for (let i = 0; i < 3; i++) box(21, 80 + i * 2, 4, 1, 'k4');
      blit(paper({ crate: 1 }), 84, 83);
      blit(paper({ crate: 1 }), 82, 72);
    },
    front() {
      const q = since(40),
        s = q < 10 ? mod(F, 2) : 0;
      for (let j = 0; j < 12; j++) box(60 + R(j * 0.5) - 4 + s, 22 + j, 33 - j, 1, j % 3 ? 's3' : 's4');
      box(56, 21, 34, 2, 's5');
      plate(56 + s, 34, 34, 23, 'b4', 'b2', 'b1');
      box(56, 44, 2, 13, 'k0');
      box(63, 38, 20, 8, 'k0');
      for (let i = 0; i < 5; i++) {
        const x = 65 + mod(i * 3 - F * 0.5, 14);
        px(x, 41 + ((i * 7) % 4), 'b5');
        px(x + 1, 41 + ((i * 7) % 4), 'b3');
      }
      for (let i = 0; i < 4; i++) px(62 + i * 7, 52, mod(Math.floor(F / 6) + i, 4) ? 'r2' : 'f2');
      plate(78, 4, 14, 10, 'b5', 'b3', 'b1');
      text('BVT', 80, 7, 'k0');
      for (let i = 0; i < 4; i++) {
        const u = mod(F + i * 6, 24);
        px(84 + ((i * 5) % 3), 14 + u * 0.35, 'b5');
      }
      const t = since(46);
      if (t < 14) for (let i = 0; i < 4; i++) disc(54 - t * 0.5 - i, 54 - i * 3 - t * 0.3, 2 - t * 0.1, 's4');
      plate(44, 22, 8, 5, 's5', 's3', 's1');
      const d = q < 8 ? q * 2.2 : Math.max(0, 18 - (q - 8) * 1.6);
      box(47, 27, 2, R(d), 's4');
      box(43, 27 + d, 10, 2, 's5');
    },
  },
  {
    at: [1, 3],
    name: 'CLASSIS',
    ru: 'Флот',
    say: 'Ящик доставлен с опозданием в одиннадцать лет, что признано досрочным исполнением.',
    tracks: [
      [
        [0, 97, 48],
        [16, 82, 47, { a: 0.3 }],
        [22, 76, 47, { sc: 0.5 }],
      ],
      [
        [62, 20, 50, { sc: 0.5 }],
        [70, 13, 49, { a: -0.2 }],
        [98, -1, 48],
      ],
    ],
    bg() {
      shade(0, 0, 96, 96, 'u0', 'u1', (x, y) => 0.7 - Math.abs(x + y - 1) * 1.2);
      for (let i = 0; i < 70; i++) px(hash(i, 21) * 96, hash(i, 22) * 96, ['s3', 's5', 's2', 'b4'][i % 4]);
      disc(78, 84, 20, 'r1');
      for (let j = -20; j < 20; j++)
        for (let i = -20; i < 20; i++)
          if (i * i + j * j < 400 && Math.sin(j * 0.7 + Math.sin(i * 0.2)) + ((i + j) & 1) * 0.5 > 0.7 && i + j < 8)
            px(78 + i, 84 + j, 'r2');
      ring(78, 84, 20, 'r3', Math.PI, Math.PI * 1.6);
      sign('CLASSIS', 30, 82, 'u1', 's5', 's2');
    },
    back() {
      for (let i = 0; i < 4; i++) {
        const u = mod(F * 2 + i * 42, LOOP * 2) % 168;
        const y = 8 + i * 21;
        line(96 - u, y, 100 - u, y, 's2');
      }
    },
    front() {
      const y = wave(1) * 1.5;
      const s = [out];
      oy += R(y);
      for (let i = 0; i < 3; i++) {
        const l = 7 + hash(i, G >> 1) * 7;
        for (let k = 0; k < l; k++)
          box(85 + k, 41 + i * 6, 1, Math.max(1, 3 - k * 0.25), k < 3 ? 'w' : k < 7 ? 't4' : 't3');
      }
      for (let x = 20; x < 86; x++) {
        const h = x < 34 ? (x - 20) * 0.55 + 3 : x > 76 ? 13 : 11 + ((x >> 2) % 2);
        box(x, R(49 - h), 1, R(h + 9 - (x < 34 ? (34 - x) * 0.35 : 0)), 's2');
      }
      box(22, 48, 63, 2, 'b3');
      box(30, 52, 55, 1, 's1');
      for (let x = 10; x < 24; x++) box(x, R(50 - (x - 10) * 0.25), 1, R(2 + (x - 10) * 0.35), 'b3');
      for (const [x, h] of [
        [46, 10],
        [54, 16],
        [62, 22],
        [70, 15],
        [78, 9],
      ]) {
        box(x - 2, 38 - h + 4, 5, h, 's3');
        box(x - 2, 38 - h + 4, 1, h, 's4');
        for (let k = 0; k < 5; k++) box(x - R(k * 0.4), 38 - h - 1 + k, R(k * 0.8) + 1, 1, 's4');
        px(x, 38 - h - 2, 'b4');
      }
      for (let i = 0; i < 13; i++) {
        const on = i == 12 - Math.floor(mod(since(22) * 0.55, 13)) || hash(i, 3) < 0.45;
        px(32 + i * 4, 44, on ? 'f2' : 's1');
        px(32 + i * 4, 45, on ? 'f1' : 's1');
      }
      skull(38, 50, 'b4');
      plate(74, 40, 4, 14, 's5', 's1', 's1');
      oy -= R(y);
      const u = (F * TAU) / LOOP,
        sx = 18 + Math.sin(u) * 8,
        sy = 22 + Math.sin(u * 2) * 4;
      skull(sx, sy, 'p2');
      px(sx + 2, sy, 'r4');
      line(sx, sy + 4, sx + 2, sy + 8, 's4');
    },
  },
];
const THRONE = {
  bg() {
    box(0, 0, 192, 192, 'k0');
    const cx = 96,
      cy = 74;
    for (let y = 0; y < 192; y++)
      for (let x = 0; x < 192; x++) {
        const a = Math.atan2(y - cy, x - cx),
          d = Math.hypot(x - cx, y - cy),
          v = (Math.cos(a * 24) > 0.2 ? 1 : 0.45) * Math.max(0, 1 - d / 112),
          B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(y & 3) * 4 + (x & 3)] / 16;
        if (v > B * 0.9 + 0.05) px(x, y, d < 40 && v > 0.55 ? 'b3' : v > 0.45 ? 'b2' : 'b1');
      }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = cx + s * (34 + i * 13),
          h = 112 - i * 12;
        plate(x - 4, 166 - h, 9, h, i % 2 ? 's4' : 'b4', i % 2 ? 's2' : 'b2', i % 2 ? 's1' : 'b1');
        for (let k = 0; k < 5; k++) box(x - k, 166 - h - 5 + k, k * 2 + 1, 1, i % 2 ? 's4' : 'b3');
        for (let j = 12; j < h; j += 14) {
          box(x - 4, 166 - h + j, 9, 2, 'k1');
        }
      }
      for (let i = 0; i < 4; i++) {
        const y = 100 + i * 12;
        line(cx + s * 26, y, cx + s * 70, y + 8, 's1', 5);
        line(cx + s * 26, y - 1, cx + s * 70, y + 7, 's3', 2);
        line(cx + s * 70, y + 8, cx + s * 95, y + 8, 's1', 5);
        line(cx + s * 70, y + 7, cx + s * 95, y + 7, 's3', 2);
      }
    }
    for (let i = 0; i < 7; i++) plate(cx - 24 - i * 11, 136 + i * 6, 49 + i * 22, 8, 'b4', i % 2 ? 'k4' : 'k5', 'k2');
    for (let j = 0; j < 82; j++) {
      const w = j < 18 ? j * 0.9 + 6 : 22 + Math.max(0, j - 50) * 0.25;
      box(R(cx - w), 54 + j, R(w * 2) + 1, 1, 'b2');
      px(cx - w, 54 + j, 'b4');
      px(cx + w, 54 + j, 'b1');
    }
    for (let j = 0; j < 56; j++) {
      const w = Math.min(14, 5 + j * 0.7);
      box(R(cx - w), 62 + j, R(w * 2) + 1, 1, 'r1');
    }
    for (const s of [-1, 1]) {
      plate(cx + s * 19 - 4, 104, 9, 30, 'b5', 'b3', 'b1');
      skull(cx + s * 19, 102, 'b5');
    }
    box(cx - 10, 108, 21, 18, 'k3');
    box(cx - 9, 92, 19, 20, 'b3');
    for (let j = 0; j < 5; j++) box(cx - 7, 94 + j * 3, 15, 1, 'b1');
    box(cx - 13, 92, 5, 6, 'b4');
    box(cx + 9, 92, 5, 6, 'b4');
    line(cx - 12, 98, cx - 17, 106, 'p2', 2);
    line(cx + 12, 98, cx + 17, 106, 'p2', 2);
    line(cx - 6, 110, cx - 7, 128, 'b3', 4);
    line(cx + 6, 110, cx + 7, 128, 'b3', 4);
    skull(cx, 85, 'p3');
    box(cx - 5, 79, 11, 2, 'b4');
    for (let i = -2; i <= 2; i++) box(cx + i * 2, 75 + Math.abs(i), 1, 5, 'b5');
    skull(cx, 52, 'b5');
    sign('IMPERIVM', cx, 16, 'r1', 'b5', 'b4');
    for (const s of [-1, 1]) {
      const x = cx + s * 50;
      box(x - 4, 128, 9, 32, 'b3');
      box(x - 6, 126, 13, 10, 'b4');
      box(x - 5, 140, 11, 1, 'r3');
      box(x - 4, 128, 1, 32, 'b5');
      box(x - 3, 114, 7, 12, 'b4');
      box(x - 1, 108, 3, 8, 'r3');
      box(x - 2, 119, 5, 2, 'k0');
      box(x - 5, 136, 2, 20, 'r2');
      const g = x + s * 9;
      box(g, 98, 2, 62, 'k5');
      box(g - 1, 92, 4, 10, 's5');
      box(g, 88, 2, 4, 's5');
      box(g - 2, 102, 6, 3, 'b4');
    }
    plate(104, 174, 44, 18, 'k5', 'k3', 'k1');
    plate(56, 166, 36, 13, 'k5', 'k4', 'k2');
    box(59, 169, 30, 7, 'k0');
    text('PRECES', 62, 182, 'b4');
    web(59, 169, 7, 's5');
    web(88, 169, -7, 's5');
    web(56, 179, 6, 's3');
  },
  back() {},
  front() {
    const cx = 96,
      q = mod(F, 42);
    ring(cx, 82, 15 + (wave(2) + 1), 'b5');
    ring(cx, 82, 17 + (wave(2) + 1) * 1.5, 'b4', 0.3 + (F * TAU) / LOOP, 2.2 + (F * TAU) / LOOP);
    ring(cx, 82, 17 + (wave(2) + 1) * 1.5, 'b4', 3.4 + (F * TAU) / LOOP, 5.3 + (F * TAU) / LOOP);
    for (let i = 0; i < 7; i++)
      for (const s of [-1, 1])
        if (i != 2 || 1) candle(R(cx + s * (28 + i * 9)), 136 + i * 6, 4 + ((i * 3) % 4), F, i + (s > 0 ? 9 : 0));
    const b = wave(2) > 0 ? 1 : 0;
    clerk(126, 181 + b * 0, { robe: 'k5', dark: 'k4', face: -1, bob: 3 + b });
    box(104, 174, 44, 3, 'k5');
    box(106, 172, 9, 2, 'p1');
    for (let i = 0; i < 3; i++) {
      const u = mod(F + i * 28, 84);
      if (u < 66) text('Z', R(130 + u * 0.25 + Math.sin(u * 0.12) * 2), R(160 - u * 0.35), u < 45 ? 's5' : 's3');
    }
    box(118, 180, 27, 9, 'k0');
    text('000000', 120, 182, 'r4');
    const u = (F * TAU) / LOOP;
    for (const s of [0, Math.PI]) {
      const x = cx + Math.cos(u + s) * 78,
        y = 42 + Math.sin(2 * (u + s)) * 9;
      skull(x, y, 'p2');
      px(x - 2, y, 't4');
      px(x + 2, y, 't4');
      for (const d of [-1, 1]) line(x + d * 4, y, x + d * 8, y - 3 - (mod(F, 6) < 3 ? 2 : 0), 'p1');
    }
  },
};

function state(i, t, k) {
  const h = k === HERO || (loopMode && k % 7 === HERO),
    s = {};
  if (h) s.hero = 1;
  const after = (j, a) => i > j || (i === j && t >= a);
  if ((i === 0 && t < 50) || (i === 10 && t >= 48) || i === 11) {
    s.crate = 1;
    return s;
  }
  if (i === 1) {
    s.roll = 1;
    return s;
  }
  s.lines = after(3, 80) ? 5 : after(3, 58) ? 4 : i === 0 ? Math.max(0, Math.min(3, Math.floor((t - 56) / 5))) : 3;
  s.seals = after(4, 80) ? 3 : after(4, 48) ? 2 : after(4, 16) ? 1 : 0;
  s.thick = after(5, 82) ? 4 : after(5, 66) ? 3 : after(5, 26) ? 1 : 0;
  if (k % 7 === BURN && after(6, 50)) {
    s.cert = 1;
    s.seals = 0;
    s.thick = 0;
  }
  if (after(7, 50)) s.psy = 1;
  if (after(8, 70)) s.dust = 1;
  if (after(9, 50)) s.holes = 1;
  return s;
}
// strikes of every office in local frames: [frame, what]; (2*office + frame) % 24 is the place in the 3/4 bar
const STRIKES = [
  [
    [24, 'crate'],
    [36, 'burst'],
  ],
  [
    [6, 'puff'],
    [14, 'puff'],
    [22, 'puff'],
    [38, 'gauge'],
  ],
  [
    [28, 'emerge'],
    [44, 'gulp'],
  ],
  [
    [58, 'pen'],
    [82, 'pen'],
  ],
  [
    [16, 'press1'],
    [48, 'press2'],
    [80, 'press3'],
  ],
  [
    [14, 'stamp1'],
    [26, 'hop'],
    [46, 'hop'],
    [66, 'hop'],
    [82, 'hop'],
    [86, 'stamp2'],
  ],
  [
    [36, 'scan'],
    [60, 'drop'],
  ],
  [
    [34, 'scream'],
    [54, 'return'],
  ],
  [
    [28, 'land'],
    [36, 'sink'],
    [20, 'shovel'],
  ],
  [
    [38, 'think'],
    [46, 'punch'],
  ],
  [
    [48, 'press'],
    [38, 'hopper'],
  ],
  [[62, 'launch']],
];
let ready = false,
  loopMode = false,
  heroAt = { x: 0, y: 0, i: 0 };
function enter(t) {
  I = TILES.indexOf(t);
  const p = t === THRONE ? [1, 1] : t.at;
  ox = p[0] * TILE;
  oy = p[1] * TILE;
  const s = t === THRONE ? 2 : 1;
  clip = [ox, oy, ox + TILE * s, oy + TILE * s];
}
function leave() {
  ox = oy = 0;
  clip = null;
}
function sheets(only) {
  for (let k = 0; k < SHEETS; k++) {
    const u = mod(F - k * STEP, LAP),
      i = Math.floor(u / STAY),
      t = u - i * STAY,
      T = TILES[i];
    T.tracks.forEach((tr, n) => {
      const over = i === 8 && n === 1;
      if (over !== only) return;
      const p = along(tr, t);
      if (!p) return;
      const gx = T.at[0] * TILE + p.x,
        gy = T.at[1] * TILE + p.y;
      if (k === HERO) heroAt = { x: gx, y: gy, i };
      const s = state(i, t, k);
      if (i === 6 && k % 7 === BURN && t >= 46 && t < 60) return;
      let a = p.a;
      if (s.roll) a = Math.abs(p.dy) > Math.abs(p.dx) ? Math.PI / 2 : 0;
      ox = oy = 0;
      if (over) clip = [288, 256 + 2, 384, 384];
      if ((i === 11 && t > 62) || (i === 0 && t < 26)) {
        const X = R(gx),
          Y = R(gy);
        for (let j = 0; j < 5; j++) box(R(X - 3 - j), Y - 19 + j, 7 + j * 2, 1, j % 2 ? 'p1' : 'p3');
        line(X - 7, Y - 15, X - 4, Y - 6, 's5');
        line(X + 7, Y - 15, X + 4, Y - 6, 's5');
      }
      blit(paper(s), gx, gy, a, p.sc);
      clip = null;
    });
  }
}
function render(f, loop = false) {
  F = mod(f, LAP);
  G = F % LOOP;
  loopMode = loop;
  const all = [...TILES, THRONE];
  if (!ready) {
    out = still;
    for (const t of all) {
      enter(t);
      t.bg();
    }
    leave();
    ready = true;
  }
  out = buf;
  buf.set(still);
  const full = F;
  F = G;
  for (const t of all) {
    enter(t);
    t.back();
  }
  leave();
  F = full;
  sheets(false);
  F = G;
  for (const t of all) {
    enter(t);
    t.front();
  }
  leave();
  F = full;
  sheets(true);
  for (let i = 1; i < 4; i++)
    for (let p = 0; p < W; p++) {
      if (p >= 96 && p < 288 && i == 2) continue;
      for (const [x, y] of [
        [i * 96, p],
        [p, i * 96],
      ]) {
        const m = mod(p, 96);
        if (m < 40 || m > 56) buf[y * W + x] = C.k0;
      }
    }
  return buf;
}
if (typeof module !== 'undefined')
  module.exports = {
    STRIKES,
    SHEETS,
    HERO,
    BURN,
    render,
    PAL,
    NAMES,
    W,
    H,
    LAP,
    LOOP,
    STAY,
    STEP,
    TILES,
    hero: () => heroAt,
  };

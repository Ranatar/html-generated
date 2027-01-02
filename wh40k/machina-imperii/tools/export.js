const m = require('../machine.js'),
  fs = require('fs'),
  { spawn } = require('child_process');
const pal = m.NAMES.map(n => [1, 3, 5].map(i => parseInt(m.PAL[n].slice(i, i + 2), 16)));
// 1. the short loop must close, and the long one must not jump
for (let f = 0; f < m.LOOP; f += 1) {
  const a = Uint8Array.from(m.render(f, true)),
    b = m.render(f + m.LOOP, true);
  let d = 0;
  a.forEach((v, i) => (d += v !== b[i]));
  if (d) console.log('loop diff @' + f, d);
}
const diff = (a, b, l) => {
  const p = Uint8Array.from(m.render(a, l)),
    q = m.render(b, l);
  let d = 0;
  p.forEach((v, i) => (d += v !== q[i]));
  return d;
};
console.log(
  'seam 167>0',
  diff(167, 0, true),
  'usual',
  diff(80, 81, true),
  diff(100, 101, true),
  '| lap 1175>0',
  diff(1175, 0),
  'usual',
  diff(167, 168)
);
function lzw(px, min) {
  const out = [];
  let acc = 0,
    n = 0;
  const put = (c, s) => {
    acc |= c << n;
    n += s;
    while (n >= 8) {
      out.push(acc & 255);
      acc >>>= 8;
      n -= 8;
    }
  };
  const clr = 1 << min,
    eoi = clr + 1;
  let size = min + 1,
    next = eoi + 1,
    d = new Map();
  put(clr, size);
  let p = px[0];
  for (let i = 1; i < px.length; i++) {
    const k = px[i],
      key = (p << 8) | k,
      e = d.get(key);
    if (e !== undefined) {
      p = e;
      continue;
    }
    put(p, size);
    if (next < 4096) {
      d.set(key, next);
      if (next === 1 << size) size++;
      next++;
    } else {
      put(clr, size);
      d = new Map();
      size = min + 1;
      next = eoi + 1;
    }
    p = k;
  }
  put(p, size);
  put(eoi, size);
  if (n) out.push(acc & 255);
  return Buffer.from(out);
}
const Z = 2,
  W = m.W * Z,
  H = m.H * Z,
  u16 = v => [v & 255, v >> 8],
  T = 127;
const ct = Buffer.alloc(384);
pal.forEach((c, i) => ct.set(c, i * 3));
const parts = [
  Buffer.from('GIF89a'),
  Buffer.from([...u16(W), ...u16(H), 0xf6, 0, 0]),
  ct,
  Buffer.from([0x21, 0xff, 11]),
  Buffer.from('NETSCAPE2.0'),
  Buffer.from([3, 1, 0, 0, 0]),
];
let prev = null;
for (let f = 0; f < m.LOOP; f++) {
  const b = m.render(f, true);
  let x0 = m.W,
    y0 = m.H,
    x1 = 0,
    y1 = 0;
  for (let i = 0; i < b.length; i++)
    if (!prev || b[i] !== prev[i]) {
      const x = i % m.W,
        y = (i / m.W) | 0;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  const w = x1 - x0 + 1,
    h = y1 - y0 + 1,
    px = new Uint8Array(w * h * Z * Z);
  for (let y = 0; y < h * Z; y++)
    for (let x = 0; x < w * Z; x++) {
      const i = (y0 + ((y / Z) | 0)) * m.W + x0 + ((x / Z) | 0);
      px[y * w * Z + x] = prev && b[i] === prev[i] ? T : b[i];
    }
  const d = lzw(px, 7);
  parts.push(
    Buffer.from([
      0x21,
      0xf9,
      4,
      prev ? 5 : 4,
      ...u16(5),
      T,
      0,
      0x2c,
      ...u16(x0 * Z),
      ...u16(y0 * Z),
      ...u16(w * Z),
      ...u16(h * Z),
      0,
      7,
    ])
  );
  for (let i = 0; i < d.length; i += 255) {
    const s = d.subarray(i, i + 255);
    parts.push(Buffer.from([s.length]), s);
  }
  parts.push(Buffer.from([0]));
  prev = Uint8Array.from(b);
}
parts.push(Buffer.from([0x3b]));
fs.writeFileSync('machina-imperii.gif', Buffer.concat(parts));
(async () => {
  const ff = spawn(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgb24',
      '-s',
      '384x384',
      '-r',
      '20',
      '-i',
      '-',
      '-vf',
      'scale=768:768:flags=neighbor',
      '-c:v',
      'libx264',
      '-crf',
      '21',
      '-preset',
      'medium',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      'silent.mp4',
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  );
  for (let f = 0; f < m.LAP; f++) {
    const b = m.render(f + 120),
      r = Buffer.alloc(b.length * 3);
    for (let i = 0; i < b.length; i++) {
      const c = pal[b[i]];
      r[i * 3] = c[0];
      r[i * 3 + 1] = c[1];
      r[i * 3 + 2] = c[2];
    }
    if (!ff.stdin.write(r)) await new Promise(k => ff.stdin.once('drain', k));
  }
  ff.stdin.end();
  ff.on('close', () => console.log('mp4 done'));
})();

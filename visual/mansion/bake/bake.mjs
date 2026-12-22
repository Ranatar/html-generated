// Собирает сцену, запекает свет программой bake.c и кладёт сжатые части в bake/light-*.bin.
// npm run bake -- [лучей] [проходов] [части: all | eq | win | sum, через запятую]; нужен gcc.
// eq — равноденствие: небо, лампы по группам и отскок солнца в пять опорных часов; win — зимнее солнцестояние со снегом; sum — летнее.
import { buildHouse } from '../src/build/index.js';
import { MATERIALS } from '../src/core/materials.js';
import { LAMPS, GROUPS } from '../src/rooms/index.js';
import { SUN, DATES, bakeHours, sunAt, SKY, LAMP_TINT, RANGE } from '../src/core/light.js';
import { signature } from '../src/build/signature.js';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), rays = process.argv[2] || '1024', passes = process.argv[3] || '4', which = (process.argv[4] || 'all').replace('all', 'eq,win,sum').split(',');
const H = buildHouse(), ids = Object.keys(MATERIALS), F = a => Buffer.from(new Float32Array(a).buffer), I = a => Buffer.from(new Int32Array(a).buffer), n = H.verts, sig = signature(H);
const OUT = new Set(['court', 'terrace', 'garden', 'side', 'balcony-front', 'balcony-garden']), SNOW = [0.82, 0.84, 0.88];
// створка двери видна светом, но сама его не заслоняет: её закрывают, и стена за ней не должна остаться чёрной
const leafMat = b => b.layer.startsWith('part:door') ? ids.length : 0;
const bk = new Uint8Array(n), tri = [], snowy = [];
for (const b of H.batches) {
  const m = MATERIALS[b.mat], mi = ids.indexOf(b.mat) + leafMat(b), c = b.pos.length / 3, p = b.pos;
  for (let i = 0; i < c; i++) { const far = Math.max(Math.abs(p[i * 3]) - 30, Math.abs(p[i * 3 + 2]) - 46) > 0; bk[b.first + i] = m.nobake || m.glow && m.glow !== 'shade' ? 0 : far || b.layer === 'roof' || b.zone === 'court' || b.zone === 'terrace' ? 2 : 1; }
  if (b.mat === 'glass' || b.mat === 'pane' || b.mat === 'hills' || b.mat === 'crystal' || b.mat === 'bulb') continue;
  const open = OUT.has(b.zone) || b.layer === 'roof';
  for (let i = 0; i < b.idx.length; i += 3) {
    const [q, r, s] = [0, 1, 2].map(k => b.idx[i + k] * 3), u = [0, 1, 2].map(k => p[r + k] - p[q + k]), v = [0, 1, 2].map(k => p[s + k] - p[q + k]), ny = u[2] * v[0] - u[0] * v[2], len = Math.hypot(u[1] * v[2] - u[2] * v[1], ny, u[0] * v[1] - u[1] * v[0]);
    tri.push(b.first + b.idx[i], b.first + b.idx[i + 1], b.first + b.idx[i + 2], mi); snowy.push(open && !m.through && len > 0 && ny / len > 0.6);
  }
}
const lamps = LAMPS.filter(l => l.group), tint = 0.2126 * LAMP_TINT[0] + 0.7152 * LAMP_TINT[1] + 0.0722 * LAMP_TINT[2];
const q8 = (x, m) => Math.max(0, Math.min(255, Math.round(255 * Math.sqrt(Math.max(0, x) / m))));
/** Сжатие: разности соседних вершин по каждой плоскости, затем gzip. */
const pack = planes => { const raw = Buffer.alloc(n * planes.length); planes.forEach((p, k) => { let last = 0; for (let i = 0; i < n; i++) { raw[k * n + i] = (p[i] - last) & 255; last = p[i]; } }); return zlib.gzipSync(raw, { level: 9 }); };
const metaPath = here + '/light.json', old = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath, 'utf8')) : {};
const meta = old.signature === sig && old.verts === n && old.chunks ? old : { verts: n, signature: sig, chunks: {} }; meta.groups = GROUPS;
const KS = 10, KEEP = 8;
for (const part of which) {
  const day = DATES[part], hours = bakeHours(day), withLamps = part === 'eq', tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'villa-bake-')), mats = [0, 1].flatMap(leaf => ids.flatMap(k => { const m = MATERIALS[k]; return [...m.albedo, leaf || (m.cut ? 0.45 : m.through || 0), m.double ? 1 : 0]; }));
  if (part === 'win') mats.push(...SNOW, 0, 0);
  const T = part === 'win' ? tri.map((v, i) => i % 4 === 3 && snowy[(i - 3) / 4] ? ids.length * 2 : v) : tri;
  const parts = [I([n, T.length / 4, ids.length * 2 + (part === 'win' ? 1 : 0), withLamps ? lamps.length : 0, hours.length, withLamps ? 1 : 0]), F([...hours.flatMap(h => sunAt(h, day).dir), ...SUN.color, ...SKY.zenith, ...SKY.horizon, ...SKY.ground])];
  for (const k of ['pos', 'nor']) for (const b of H.batches) parts.push(Buffer.from(b[k].buffer));
  parts.push(Buffer.from(bk.buffer), I(T), F(mats)); if (withLamps) parts.push(F(lamps.flatMap(l => [...l.pos, ...l.color.map(c => c * l.power), l.r, GROUPS.indexOf(l.group)])));
  fs.writeFileSync(tmp + '/scene.bin', Buffer.concat(parts));
  execFileSync('gcc', ['-O3', '-march=native', '-ffast-math', '-w', '-o', tmp + '/bake', here + '/bake.c', '-lm', '-lpthread']);
  const t0 = Date.now(); execFileSync(tmp + '/bake', [tmp + '/scene.bin', tmp + '/out.bin', rays, passes, String(os.cpus().length)], { stdio: 'inherit' });
  const buf = fs.readFileSync(tmp + '/out.bin'), f32 = (off, len) => new Float32Array(buf.buffer.slice(buf.byteOffset + off, buf.byteOffset + off + len * 4)), lum = (A, i) => 0.2126 * A[i * 3] + 0.7152 * A[i * 3 + 1] + 0.0722 * A[i * 3 + 2];
  let off = 0; const sky = f32(off, n * 3); off += n * 12; let lampIds = null, lampV = null, rem = null; if (withLamps) { lampIds = new Uint8Array(buf.buffer.slice(buf.byteOffset + off, buf.byteOffset + off + n * KS)); off += n * KS; lampV = f32(off, n * KS * 3); off += n * KS * 12; rem = f32(off, n); off += n * 4; }
  const suns = hours.map(() => { const a = f32(off, n * 3); off += n * 12; return a; });
  // 7 байт на вершину: корень яркости неба, теплота дневного света (красное к синему), корни отскока солнца в опорные часы
  const planes = Array.from({ length: 2 + hours.length }, () => new Uint8Array(n)), warm = suns[3], max = [0, 0];
  for (let i = 0; i < n; i++) { const s = lum(sky, i); max[0] = Math.max(max[0], s); planes[0][i] = q8(s, RANGE.sky); const r = sky[i * 3] + warm[i * 3], bl = sky[i * 3 + 2] + warm[i * 3 + 2]; planes[1][i] = Math.max(0, Math.min(255, Math.round(128 + 64 * Math.log2((r + 1e-4) / (bl + 1e-4))))); suns.forEach((a, k) => { const b = lum(a, i); max[1] = Math.max(max[1], b); planes[2 + k][i] = q8(b, RANGE.sun); }); }
  const gz = pack(planes); fs.writeFileSync(here + `/light-${part}.bin`, gz); meta.chunks[part] = { planes: planes.length, day, hours, rays: +rays, passes: +passes, kb: Math.round(gz.length / 1024) };
  let note = '';
  if (withLamps) {
    // 16 байт: корни света восьми сильнейших групп и их номера; свет остальных групп сложен в восьмую
    const L = Array.from({ length: KEEP * 2 }, () => new Uint8Array(n)), worst = []; let lmax = 0;
    for (let i = 0; i < n; i++) { const v = [], o = i * KS; let tot = rem[i]; for (let k = 0; k < KS; k++) { const l = lum(lampV, o + k) / tint; v.push(l); tot += l; } let kept = 0; for (let k = 0; k < KEEP - 1; k++) kept += v[k]; const last = tot - kept; for (let k = 0; k < KEEP; k++) { const val = k < KEEP - 1 ? v[k] : last; L[k][i] = q8(val, RANGE.lamp); L[KEEP + k][i] = lampIds[o + (val > 0 ? k : 0)]; } lmax = Math.max(lmax, tot); if (tot > 0.03) worst.push((last - v[KEEP - 1]) / tot); }
    worst.sort((a, b) => a - b); const err = { p999: +(worst[Math.floor(worst.length * 0.999)] || 0).toFixed(4), p99: +(worst[Math.floor(worst.length * 0.99)] || 0).toFixed(4), max: +(worst[worst.length - 1] || 0).toFixed(4) };
    const lg = pack(L); fs.writeFileSync(here + '/light-lamp.bin', lg); meta.chunks.lamp = { planes: KEEP * 2, slots: KEEP, kb: Math.round(lg.length / 1024), err, max: +lmax.toFixed(2) }; note = `; лампы ${meta.chunks.lamp.kb} КБ, ошибка приписывания 99,9% ≤ ${(err.p999 * 100).toFixed(2)}%`;
  }
  meta.verts = n; meta.signature = sig; fs.writeFileSync(metaPath, JSON.stringify(meta) + '\n'); fs.rmSync(tmp, { recursive: true });
  console.log(`${part}: ${n} вершин, ${T.length / 4} треугольников, ${((Date.now() - t0) / 1000).toFixed(0)} с; light-${part}.bin ${(gz.length / 1024).toFixed(0)} КБ${note}; максимумы`, max.map(x => x.toFixed(2)));
}

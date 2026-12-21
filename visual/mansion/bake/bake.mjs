// Собирает сцену, запекает свет программой bake.c и кладёт сжатый результат в bake/light.bin.
// npm run bake -- [лучей] [проходов]; нужен gcc.
import { buildHouse } from '../src/build/index.js';
import { MATERIALS } from '../src/core/materials.js';
import { LAMPS } from '../src/rooms/index.js';
import { SUN, BAKE_HOURS, sunAt, SKY, LAMP_TINT, RANGE } from '../src/core/light.js';
import { DAY } from '../src/core/sun.js';
import { signature } from '../src/build/signature.js';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), rays = process.argv[2] || '768', passes = process.argv[3] || '4', tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'villa-bake-'));
const H = buildHouse(), ids = Object.keys(MATERIALS), parts = [], F = a => Buffer.from(new Float32Array(a).buffer), I = a => Buffer.from(new Int32Array(a).buffer);
// створка двери видна светом, но сама его не заслоняет: её закрывают, и стена за ней не должна остаться чёрной
const leafMat = b => b.layer.startsWith('part:door') ? ids.length : 0;
const bk = new Uint8Array(H.verts), tri = [];
for (const b of H.batches) {
  const m = MATERIALS[b.mat], mi = ids.indexOf(b.mat) + leafMat(b), n = b.pos.length / 3;
  for (let i = 0; i < n; i++) { const p = b.pos, far = Math.max(Math.abs(p[i * 3]) - 30, Math.abs(p[i * 3 + 2]) - 46) > 0; bk[b.first + i] = m.nobake || m.glow && m.glow !== 'shade' ? 0 : far || b.layer === 'roof' || b.zone === 'court' || b.zone === 'terrace' ? 2 : 1; }
  if (b.mat === 'glass' || b.mat === 'hills' || b.mat === 'crystal' || b.mat === 'bulb') continue;
  for (let i = 0; i < b.idx.length; i += 3) tri.push(b.first + b.idx[i], b.first + b.idx[i + 1], b.first + b.idx[i + 2], mi);
}
const lamps = LAMPS.filter(l => !l.fire);
parts.push(I([H.verts, tri.length / 4, ids.length * 2, lamps.length, 0]), F([...BAKE_HOURS.flatMap(h => sunAt(h).dir), ...SUN.color, ...SKY.zenith, ...SKY.horizon, ...SKY.ground]));
for (const k of ['pos', 'nor']) for (const b of H.batches) parts.push(Buffer.from(b[k].buffer));
parts.push(Buffer.from(bk.buffer), I(tri), F([0, 1].flatMap(leaf => ids.flatMap(k => { const m = MATERIALS[k]; return [...m.albedo, leaf || (m.cut ? 0.45 : m.through || 0), m.double ? 1 : 0]; }))), F(lamps.flatMap(l => [...l.pos, ...l.color.map(c => c * l.power), l.r])));
fs.writeFileSync(tmp + '/scene.bin', Buffer.concat(parts));
execFileSync('gcc', ['-O3', '-march=native', '-ffast-math', '-w', '-o', tmp + '/bake', here + '/bake.c', '-lm', '-lpthread']);
const t0 = Date.now(); execFileSync(tmp + '/bake', [tmp + '/scene.bin', tmp + '/out.bin', rays, passes, String(os.cpus().length)], { stdio: 'inherit' });
const E = new Float32Array(new Uint8Array(fs.readFileSync(tmp + '/out.bin')).buffer), n = H.verts, lum = (o, i) => 0.2126 * E[o + i * 3] + 0.7152 * E[o + i * 3 + 1] + 0.0722 * E[o + i * 3 + 2];
// 7 байт на вершину: корни яркостей неба и ламп, теплота дневного света (красное к синему), корни отскока солнца в опорные часы
const P = 3 + BAKE_HOURS.length, planes = Array.from({ length: P }, () => new Uint8Array(n)), q = (x, m) => Math.max(0, Math.min(255, Math.round(255 * Math.sqrt(Math.max(0, x) / m)))), O = k => k * n * 3, max = [0, 0, 0], day = BAKE_HOURS.indexOf(DAY.hour), tint = 0.2126 * LAMP_TINT[0] + 0.7152 * LAMP_TINT[1] + 0.0722 * LAMP_TINT[2];
for (let i = 0; i < n; i++) {
  const s = lum(O(0), i), l = lum(O(1), i) / tint; max[0] = Math.max(max[0], s); max[1] = Math.max(max[1], l); planes[0][i] = q(s, RANGE.sky); planes[1][i] = q(l, RANGE.lamp);
  const r = E[O(0) + i * 3] + E[O(2 + day) + i * 3], bl = E[O(0) + i * 3 + 2] + E[O(2 + day) + i * 3 + 2]; planes[2][i] = Math.max(0, Math.min(255, Math.round(128 + 64 * Math.log2((r + 1e-4) / (bl + 1e-4)))));
  for (let k = 0; k < BAKE_HOURS.length; k++) { const b = lum(O(2 + k), i); max[2] = Math.max(max[2], b); planes[3 + k][i] = q(b, RANGE.sun); }
}
// разности соседних вершин сжимаются лучше
const raw = Buffer.alloc(n * P); planes.forEach((p, k) => { let last = 0; for (let i = 0; i < n; i++) { raw[k * n + i] = (p[i] - last) & 255; last = p[i]; } });
const gz = zlib.gzipSync(raw, { level: 9 }); fs.writeFileSync(here + '/light.bin', gz); fs.writeFileSync(here + '/light.json', JSON.stringify({ verts: n, signature: signature(H), rays: +rays, passes: +passes, planes: P }) + '\n');
fs.rmSync(tmp, { recursive: true }); console.log(`${n} вершин, ${tri.length / 4} треугольников, ${((Date.now() - t0) / 1000).toFixed(0)} с; light.bin ${(gz.length / 1024).toFixed(0)} КБ; максимумы`, max.map(x => x.toFixed(2)));

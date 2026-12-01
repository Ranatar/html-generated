import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import * as M from '../src/core/model.js';
import { freeCamera, pixelCamera, pixelFrameSize } from '../src/core/camera.js';
import { render, DEFAULTS } from '../src/core/render.js';
import * as IO from '../src/core/io.js';

const N = 16;
const one = () => { const p = M.newProject(N); return { p, d: p.frames[0].data[p.parts[0].id] }; };
const V = (vol, x, y, z) => vol.occ[x + vol.N * (y + vol.N * z)];

test('пустой проект — пустой объём', () => { const { p } = one(); assert.equal(M.buildVolume(p).count, 0); });

test('пустой вид не ограничивает', () => {
  const { p, d } = one(); d.col.front[0] = 1; // верхний левый пиксель спереди
  const v = M.buildVolume(p); assert.equal(v.count, N); // столбик по всей глубине
  assert.ok(V(v, 0, N - 1, 0) && V(v, 0, N - 1, N - 1));
});

test('ориентация видов', () => {
  const { p, d } = one();
  d.col.front[(N - 1) * N + (N - 1)] = 1;   // спереди: правый нижний → X = N-1, Y = 0
  d.col.side[(N - 1) * N + 0] = 1;          // сбоку: левый нижний → Z = N-1 (перед), Y = 0
  d.col.top[(N - 1) * N + (N - 1)] = 1;     // сверху: нижний правый → Z = N-1, X = N-1
  const v = M.buildVolume(p); assert.equal(v.count, 1); assert.ok(V(v, N - 1, 0, N - 1));
});

test('утопленность: глубина вида спереди', () => {
  const { p, d } = one(); d.col.front.fill(1); d.ins.front[0] = 3;
  const v = M.buildVolume(p); assert.equal(V(v, 0, N - 1, N - 1), 0); assert.equal(V(v, 0, N - 1, N - 4), 1); assert.equal(V(v, 0, N - 1, N - 5), 1);
  assert.equal(v.count, N * N * N - 3);
});

test('раскраска по граням', () => {
  const { p, d } = one(); d.col.front.fill(2); d.col.side.fill(3); d.col.top.fill(4);
  const v = M.buildVolume(p), i = 5 + N * (5 + N * 5);
  assert.deepEqual([v.cz[i], v.cx[i], v.cy[i]], [2, 3, 4]);
});

test('части: сложение, вычитание, смещение, мёртвые пиксели', () => {
  const { p, d } = one(); d.col.front.fill(1);
  const s = M.addPart(p, { mode: 'sub' }), sd = p.frames[0].data[s.id]; sd.col.top[0] = 1; sd.off = [0, 0, 0];
  let v = M.buildVolume(p); assert.equal(v.count, N * N * N - N);
  sd.off = [2, 0, 0]; v = M.buildVolume(p); assert.equal(V(v, 0, 0, 0), 1); assert.equal(V(v, 2, 0, 0), 0);
  // мёртвый пиксель: вид сбоку закрывает часть вида спереди
  const { p: p2, d: d2 } = one(); d2.col.front[0] = 1; d2.col.front[N - 1] = 1; d2.col.side[0] = 1;
  const v2 = M.buildVolume(p2), dm = v2.dead[p2.parts[0].id];
  assert.equal(dm.front[0], 0); assert.equal(dm.front[N - 1], 0); assert.equal(dm.side[0], 0);
  d2.col.front[(N - 1) * N] = 1; const v3 = M.buildVolume(p2); assert.equal(v3.dead[p2.parts[0].id].front[(N - 1) * N], 1);
});

test('тело вращения симметрично', () => {
  const { p, d } = one(); p.parts[0].kind = 'lathe';
  for (let y = 4; y < 12; y++) for (let x = 4; x < 12; x++) d.col.front[y * N + x] = 1;
  const v = M.buildVolume(p); assert.ok(v.count > 0); assert.equal(M.asymmetry(v), 0);
  assert.equal(V(v, 8, 8, 8), 1); assert.equal(V(v, 8, 8, 0), 0);
});

test('правки вокселей поверх видов', () => {
  const { p, d } = one(); d.col.front.fill(1);
  p.frames[0].edits.set(0, 0); p.frames[0].edits.set(1, 5);
  const v = M.buildVolume(p); assert.equal(v.occ[0], 0); assert.equal(v.occ[1], 5);
});

test('JSON v2: круговой обмен', () => {
  const ex = M.example('man'); ex.frames[0].edits.set(7, 2);
  const s = JSON.parse(JSON.stringify(IO.serialize(ex))), { project: q } = IO.parseProject(s);
  assert.equal(q.parts.length, ex.parts.length);
  assert.deepEqual(M.buildVolume(q).occ, M.buildVolume(ex).occ);
});

test('JSON v1 открывается как одна часть', () => {
  const views = { front: '1'.repeat(N * N), side: '', top: '' };
  const { project } = IO.parseProject({ format: 'trivid', version: 1, N, palette: ['#000000'], views });
  assert.equal(project.parts.length, 1); assert.equal(M.buildVolume(project).count, N * N * N);
});

test('PNG-чертёж: круговой обмен', () => {
  const ex = M.example('chair'), d = ex.frames[0].data[ex.parts[0].id];
  const img = IO.layoutRGBA(32, d, ex.palette);
  const png = IO.pngEncode(img.w, img.h, img.data, b => zlib.deflateSync(b));
  const back = IO.pngDecode(png, b => zlib.inflateSync(b));
  const r = IO.layoutFromRGBA(back, ex.palette);
  for (const q of M.VIEWS) assert.deepEqual(r.col[q], d.col[q]);
});

test('ZIP читается обратно', () => {
  const z = IO.zip([{ name: 'a.txt', data: 'привет' }, { name: 'b.bin', data: Uint8Array.from([1, 2, 3]) }]);
  const u = IO.unzip(z); assert.equal(u.length, 2); assert.equal(new TextDecoder().decode(u[0].data), 'привет');
});

test('.vox: запись и чтение', () => {
  const ex = M.example('chair'), v = M.buildVolume(ex), b = IO.voxWrite(v, ex.palette);
  const r = IO.voxRead(b, ex.palette); assert.equal(r.N, 32); assert.equal(r.count, v.count);
  const d = ex.frames[0].data[ex.parts[0].id];
  for (const q of M.VIEWS) for (let i = 0; i < 32 * 32; i++) assert.equal(!!r.col[q][i], !!v.proj[q][i], q + i);
});

test('сетка: замкнута, площадь граней совпадает', () => {
  const ex = M.example('chair'), v = M.buildVolume(ex), quads = IO.greedyMesh(v);
  let area = 0; for (const q of quads) { const a = q.p[0], c = q.p[2]; area += Math.abs((c[0] - a[0]) || 1) * Math.abs((c[1] - a[1]) || 1) * Math.abs((c[2] - a[2]) || 1); }
  let faces = 0; const N2 = v.N;
  for (let i = 0; i < v.occ.length; i++) if (v.occ[i]) { const x = i % N2, y = (i / N2 | 0) % N2, z = i / N2 / N2 | 0; for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const X = x + dx, Y = y + dy, Z = z + dz; if (X < 0 || Y < 0 || Z < 0 || X >= N2 || Y >= N2 || Z >= N2 || !v.occ[X + N2 * (Y + N2 * Z)]) faces++; } }
  assert.equal(area, faces);
  const g = JSON.parse(IO.gltfWrite(v, ex.palette)); assert.equal(g.accessors[0].count, quads.length * 4);
  assert.ok(IO.objWrite(v, ex.palette).includes('\nf '));
});

test('GIF: заголовок и окончание', () => {
  const w = 4, h = 4, data = new Uint8ClampedArray(w * h * 4); data.fill(255);
  const g = IO.gifEncode(w, h, [{ data }, { data }], 10);
  assert.equal(String.fromCharCode(...g.subarray(0, 6)), 'GIF89a'); assert.equal(g[g.length - 1], 0x3B);
});

test('рендер: куб в свободной камере, перед светится к зрителю', () => {
  const { p, d } = one(); for (let y = 4; y < 12; y++) for (let x = 4; x < 12; x++) d.col.front[y * N + x] = 1;
  for (let y = 4; y < 12; y++) for (let x = 4; x < 12; x++) { d.col.side[y * N + x] = 1; d.col.top[y * N + x] = 1; }
  const v = M.buildVolume(p), s = { ...DEFAULTS, mode: 'normal' };
  const cam = freeCamera(N, 0, 0, 2), out = render(v, cam, s, p.palette);
  const c = (out.H / 2 | 0) * out.W + (out.W / 2 | 0);
  assert.ok(out.hitI[c] >= 0); assert.ok(out.rgba[c * 4 + 2] > 250); // нормаль к зрителю: синий канал ≈ 255
  // поворот на 90°: в центре видна правая грань (+X)
  const o2 = render(v, freeCamera(N, 90, 0, 2), s, p.palette), i2 = out.face[c];
  assert.equal(o2.face[c] >> 1, 0); assert.equal(i2 >> 1, 2);
});

test('пиксельная камера: ровные «лесенки» 2:1 и одинаковый размер кадров', () => {
  const { p, d } = one(); d.col.front.fill(1);
  const v = M.buildVolume(p), s = { ...DEFAULTS, mode: 'flat' };
  const sz = pixelFrameSize(N, 1, 2);
  for (let i = 0; i < 8; i++) { const c = pixelCamera(N, i, 1, 2); assert.equal(c.W, sz.W); assert.equal(c.H, sz.H); }
  const out = render(v, pixelCamera(N, 1, 1, 2), s, p.palette);
  // верхняя кромка куба: для каждого столбца — первая заполненная строка; шаг между соседними парами столбцов — ровно 1
  const topRow = x => { for (let y = 0; y < out.H; y++) if (out.hitI[y * out.W + x] >= 0) return y; return -1; };
  const cxm = out.W / 2, seq = [];
  for (let x = cxm; x < cxm + 2 * N; x += 2) seq.push(topRow(x));
  const diffs = seq.slice(1).map((v2, i) => v2 - seq[i]);
  assert.ok(diffs.every(x => x === 1), 'кромка ' + diffs.join(','));
  // проекция центра основания попадает в кадр
  const pv = pixelCamera(N, 1, 1, 2).project([N / 2, 0, N / 2]); assert.ok(pv[0] > 0 && pv[1] < out.H);
});

test('рендер: затенение углов и тень', () => {
  const ex = M.example('chair'), v = M.buildVolume(ex);
  const a = render(v, freeCamera(32, 45, 30, 1), { ...DEFAULTS, mode: 'ao' }, ex.palette);
  let dark = 0; for (let i = 0; i < a.W * a.H; i++) if (a.hitI[i] >= 0 && a.rgba[i * 4] < 250) dark++;
  assert.ok(dark > 0);
  const b = render(v, freeCamera(32, 45, 30, 1), { ...DEFAULTS, mode: 'lit', floorShadow: true, lel: 60 }, ex.palette);
  let sh = 0; for (let i = 0; i < b.W * b.H; i++) if (b.hitI[i] < 0 && b.rgba[i * 4 + 3] > 0) sh++;
  assert.ok(sh > 0, 'тень на полу');
});

test('палитра .gpl', () => {
  const t = IO.gplWrite(['#ff0000', '#00ff00']); assert.deepEqual(IO.gplParse(t), ['#ff0000', '#00ff00']);
});

test('пересэмплирование сетки', () => {
  const ex = M.example('chair'); const c0 = M.buildVolume(ex).count; M.resampleProject(ex, 64);
  assert.equal(ex.N, 64); assert.equal(M.buildVolume(ex).count, c0 * 8);
});

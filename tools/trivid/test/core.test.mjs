import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import * as M from '../src/core/model.js';
import { freeCamera, pixelCamera, pixelFrameSize } from '../src/core/camera.js';
import { render, DEFAULTS, isolatedTonePixels, relight } from '../src/core/render.js';
import * as IO from '../src/core/io.js';

const N = 16;
const one = (W = N, H = W, D = W) => { const p = M.newProject(W, H, D); return { p, m: p.parts[0], d: p.frames[0].data[p.parts[0].id] }; };
const V = (vol, x, y, z) => vol.occ[x + vol.W * (y + vol.H * z)];
const fill = a => a.fill(1);

test('пустой проект — пустой объём', () => { const { p } = one(); assert.equal(M.buildVolume(p).count, 0); });
test('пустой вид не ограничивает', () => {
  const { p, d } = one(); d.col.front[0] = 1; const v = M.buildVolume(p); assert.equal(v.count, N); assert.ok(V(v, 0, N - 1, 0) && V(v, 0, N - 1, N - 1));
});
test('ориентация видов в кубе', () => {
  const { p, d } = one(); d.col.front[(N - 1) * N + (N - 1)] = 1; d.col.side[(N - 1) * N] = 1; d.col.top[(N - 1) * N + (N - 1)] = 1;
  const v = M.buildVolume(p); assert.equal(v.count, 1); assert.ok(V(v, N - 1, 0, N - 1));
});
test('сетка не кубом: размеры видов и ориентация', () => {
  const W = 20, H = 12, D = 8, { p, d } = one(W, H, D);
  assert.equal(d.col.front.length, W * H); assert.equal(d.col.side.length, D * H); assert.equal(d.col.top.length, W * D);
  d.col.front[(H - 1) * W + (W - 1)] = 1; d.col.side[(H - 1) * D] = 1; d.col.top[(D - 1) * W + (W - 1)] = 1;
  const v = M.buildVolume(p); assert.equal(v.count, 1); assert.ok(V(v, W - 1, 0, D - 1));
  fill(d.col.front); fill(d.col.side); fill(d.col.top); assert.equal(M.buildVolume(p).count, W * H * D);
});
test('утопленность вида спереди', () => {
  const { p, d } = one(); fill(d.col.front); d.ins.front[0] = 3; const v = M.buildVolume(p);
  assert.equal(V(v, 0, N - 1, N - 1), 0); assert.equal(V(v, 0, N - 1, N - 4), 1); assert.equal(v.count, N * N * N - 3);
});
test('раскраска по граням', () => {
  const { p, d } = one(); d.col.front.fill(2); d.col.side.fill(3); d.col.top.fill(4);
  const v = M.buildVolume(p), i = 5 + N * (5 + N * 5); assert.deepEqual([v.cz[i], v.cx[i], v.cy[i]], [2, 3, 4]);
});
test('части: вычитание, смещение, мёртвые пиксели', () => {
  const { p, d } = one(); fill(d.col.front);
  const s = M.addPart(p, { mode: 'sub' }), sd = p.frames[0].data[s.id]; sd.col.top[0] = 1;
  assert.equal(M.buildVolume(p).count, N * N * N - N);
  sd.off = [2, 0, 0]; const v = M.buildVolume(p); assert.equal(V(v, 0, 0, 0), 1); assert.equal(V(v, 2, 0, 0), 0);
  const q = one(); q.d.col.front[0] = 1; q.d.col.side[0] = 1; q.d.col.front[(N - 1) * N] = 1;
  assert.equal(M.buildVolume(q.p).dead[q.m.id].front[(N - 1) * N], 1);
});
test('зеркало, поворот на 90°, повтор', () => {
  const { p, m, d } = one(); d.col.front[(N - 1) * N] = 1; d.col.side[(N - 1) * N] = 1; // воксель (0,0,N-1)
  m.mirror = true; assert.ok(V(M.buildVolume(p), N - 1, 0, N - 1)); m.mirror = false;
  m.rot90 = 2; assert.ok(V(M.buildVolume(p), N - 1, 0, 0)); m.rot90 = 0;
  m.rep = { n: 3, step: [2, 0, 0] }; const v = M.buildVolume(p); assert.equal(v.count, 3); assert.ok(V(v, 4, 0, N - 1));
});
test('поворот части вокруг точки и ключевые кадры', () => {
  const { p, m, d } = one(); d.col.front[(N - 1) * N + 8] = 1; d.col.side[(N - 1) * N] = 1; // (8,0,N-1)
  m.pivot = [8.5, 0.5, 8.5]; d.rot = [0, 180, 0];
  const v = M.buildVolume(p); assert.equal(v.count, 1); assert.ok(V(v, 8, 0, 1));
  d.rot = [0, 0, 0]; p.frames.push(M.cloneFrame(p.frames[0]), M.cloneFrame(p.frames[0]));
  p.frames[2].data[m.id].off = [4, 0, 0]; p.frames[1].data[m.id].key = false; p.ease = 'linear'; p.loop = false;
  assert.deepEqual(M.resolveTransform(p, 1, m.id).off, [2, 0, 0]);
});
test('тело вращения симметрично; выдавливание; примитивы', () => {
  const { p, m, d } = one(); m.kind = 'lathe'; for (let y = 4; y < 12; y++) for (let x = 4; x < 12; x++) d.col.front[y * N + x] = 1;
  const v = M.buildVolume(p); assert.ok(v.count > 0); assert.equal(M.asymmetry(v), 0);
  const e = one(); e.m.kind = 'extrude'; e.m.ext = { view: 'front', from: 0, to: 2 }; e.d.col.front[0] = 1;
  const ve = M.buildVolume(e.p); assert.equal(ve.count, 3); assert.ok(V(ve, 0, N - 1, N - 1) && V(ve, 0, N - 1, N - 3));
  const b = one(); b.m.kind = 'prim'; Object.assign(b.m.prim, { type: 'box', size: [4, 4, 4], pos: [8, 8, 8], c: 2 });
  assert.equal(M.buildVolume(b.p).count, 64);
  for (const t of M.PRIMS) { b.m.prim.type = t; b.m.prim.size = [8, 8, 8]; assert.ok(M.buildVolume(b.p).count > 0, t); }
});
test('фаска срезает рёбра', () => {
  const { p, m } = one(); m.kind = 'prim'; Object.assign(m.prim, { type: 'box', size: [8, 8, 8], pos: [8, 8, 8] });
  const c0 = M.buildVolume(p).count; m.bevel = 1; const c1 = M.buildVolume(p).count; assert.ok(c1 < c0 && c1 > c0 * 0.6);
});
test('правки вокселей поверх видов', () => {
  const { p, d } = one(); fill(d.col.front); p.frames[0].edits.set(0, 0); p.frames[0].edits.set(1, 5);
  const v = M.buildVolume(p); assert.equal(v.occ[0], 0); assert.equal(v.occ[1], 5);
});
test('примеры строятся', () => { for (const k of Object.keys(M.EXAMPLES)) { const p = M.example(k); for (let f = 0; f < p.frames.length; f++) assert.ok(M.buildVolume(p, f).count > 0, k); } });
test('шагающий: ноги качаются между ключами', () => {
  const p = M.example('walker'), leg = p.parts.find(m => m.name === 'Левая нога');
  const r = [0, 1, 2, 3, 4].map(i => M.resolveTransform(p, i, leg.id).rot[0]);
  assert.equal(r[0], 28); assert.equal(r[4], -28); assert.ok(r[1] < 28 && r[1] > r[3]);
});
test('JSON v3: круговой обмен; v1 и v2 открываются', () => {
  for (const k of Object.keys(M.EXAMPLES)) {
    const ex = M.example(k); ex.frames[0].edits.set(7, 2);
    const { project: q } = IO.parseProject(JSON.parse(JSON.stringify(IO.serialize(ex))));
    for (let f = 0; f < ex.frames.length; f++) assert.deepEqual(M.buildVolume(q, f).occ, M.buildVolume(ex, f).occ, k);
  }
  const v1 = IO.parseProject({ format: 'trivid', version: 1, N, palette: ['#000000'], views: { front: '1'.repeat(N * N) } });
  assert.equal(M.buildVolume(v1.project).count, N * N * N);
  const v2 = IO.parseProject({ format: 'trivid', version: 2, N, palette: ['#000000'], parts: [{ id: 'a', name: 'A', mode: 'add', kind: 'views', visible: true }], frames: [{ data: { a: { off: [0, 0, 0], col: { front: IO.b64enc(IO.rleEnc(new Uint8Array(N * N).fill(1))) }, ins: {} } }, edits: [] }] });
  assert.equal(M.buildVolume(v2.project).count, N * N * N);
});
test('чертёж: круговой обмен для куба и не куба', () => {
  for (const [W, H, D] of [[32, 32, 32], [20, 12, 8]]) {
    const { p, d } = one(W, H, D); d.col.front[3] = 2; d.col.side[5] = 3; d.col.top[7] = 4;
    const img = IO.layoutRGBA(M.dimsOf(p), d, p.palette), png = IO.pngEncode(img.w, img.h, img.data, b => zlib.deflateSync(b));
    const r = IO.layoutFromRGBA(IO.pngDecode(png, b => zlib.inflateSync(b)), p.palette, M.dimsOf(p));
    for (const q of M.VIEWS) assert.deepEqual(r.col[q], d.col[q]);
  }
});
test('ZIP, GIF, .vox, сетка', () => {
  const z = IO.unzip(IO.zip([{ name: 'a.txt', data: 'привет' }])); assert.equal(new TextDecoder().decode(z[0].data), 'привет');
  const g = IO.gifEncode(4, 4, [{ data: new Uint8ClampedArray(64).fill(255) }], 10); assert.equal(g[g.length - 1], 0x3B);
  const ex = M.example('table'), v = M.buildVolume(ex), r = IO.voxRead(IO.voxWrite(v, ex.palette), ex.palette);
  assert.equal(r.count, v.count); for (const q of M.VIEWS) for (let i = 0; i < r.col[q].length; i++) assert.equal(!!r.col[q][i], !!v.proj[q][i]);
  const quads = IO.greedyMesh(v); let area = 0; for (const q of quads) { const a = q.p[0], c = q.p[2]; area += Math.abs((c[0] - a[0]) || 1) * Math.abs((c[1] - a[1]) || 1) * Math.abs((c[2] - a[2]) || 1); }
  let faces = 0; const { W, H, D } = v;
  for (let i = 0; i < v.occ.length; i++) if (v.occ[i]) { const x = i % W, y = (i / W | 0) % H, z = i / (W * H) | 0; for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const X = x + dx, Y = y + dy, Z = z + dz; if (X < 0 || Y < 0 || Z < 0 || X >= W || Y >= H || Z >= D || !v.occ[X + W * (Y + H * Z)]) faces++; } }
  assert.equal(area, faces);
});
test('рендер: свободная камера, перед смотрит на зрителя', () => {
  const { p, d } = one(); for (const q of M.VIEWS) for (let y = 4; y < 12; y++) for (let x = 4; x < 12; x++) d.col[q][y * N + x] = 1;
  const v = M.buildVolume(p), s = { ...DEFAULTS, mode: 'normal' }, out = render(v, freeCamera(M.dimsOf(p), 0, 0, 2), s, p.palette);
  const c = (out.H / 2 | 0) * out.W + (out.W / 2 | 0); assert.ok(out.hitI[c] >= 0); assert.ok(out.rgba[c * 4 + 2] > 250);
  assert.equal(render(v, freeCamera(M.dimsOf(p), 90, 0, 2), s, p.palette).face[c] >> 1, 0);
});
test('пиксельная камера: ровные лесенки 2:1, общий размер кадров, не куб', () => {
  const { p, d } = one(); fill(d.col.front);
  const v = M.buildVolume(p), s = { ...DEFAULTS, mode: 'flat', outline: 'none', floorShadow: false }, sz = pixelFrameSize(M.dimsOf(p), 1, 2);
  for (let i = 0; i < 8; i++) { const c = pixelCamera(M.dimsOf(p), i, 1, 2); assert.equal(c.W, sz.W); assert.equal(c.H, sz.H); }
  const out = render(v, pixelCamera(M.dimsOf(p), 1, 1, 2), s, p.palette);
  const topRow = x => { for (let y = 0; y < out.H; y++) if (out.hitI[y * out.W + x] >= 0) return y; return -1; }, seq = [];
  for (let x = out.W / 2; x < out.W / 2 + 2 * N; x += 2) seq.push(topRow(x));
  assert.ok(seq.slice(1).every((v2, i) => v2 - seq[i] === 1), seq.join(','));
  const g = one(20, 12, 8); fill(g.d.col.front); const og = render(M.buildVolume(g.p), pixelCamera(M.dimsOf(g.p), 3, 1, 2), s, g.p.palette);
  assert.ok(og.hitI.some(i => i >= 0));
});
test('рампы: тени холоднее и темнее, свет теплее и светлее', () => {
  const base = [190, 120, 60], r = M.makeRamp(base, 5, 30), o = r.map(M.rgb2oklch);
  for (let i = 1; i < 5; i++) assert.ok(o[i][0] > o[i - 1][0], 'светлота растёт');
  assert.deepEqual(r[3], base);
});
test('правила пиксель-арта: в примерах нет одиночных пикселей тона', () => {
  for (const k of ['chair', 'rotunda', 'man', 'table', 'house']) {
    const ex = M.example(k), v = M.buildVolume(ex);
    for (const a of [1, 3, 5, 7]) {
      const out = render(v, pixelCamera(M.dimsOf(ex), a, 1, 2), { ...DEFAULTS, mode: 'lit', dither: false }, ex.palette);
      assert.equal(isolatedTonePixels(out), 0, `${k} ${a * 45}°`);
    }
  }
});
test('свет мышью по буферам нормалей', () => {
  const ex = M.example('chair'), v = M.buildVolume(ex), out = render(v, pixelCamera(M.dimsOf(ex), 1, 1, 2), { ...DEFAULTS, mode: 'normal', buffers: true }, ex.palette);
  const img = relight(out, out.W, out.H, [0, 0, 40, 200]); let lit = 0; for (let i = 3; i < img.length; i += 4) if (img[i]) lit++;
  assert.ok(lit > 100);
});
test('лист: раскладки, JSON и SpriteFrames для Godot', () => {
  assert.deepEqual(IO.sheetCell('dirRows', 2, 1, 10, 20, 1), { x: 12, y: 43, w: 10, h: 20 });
  assert.deepEqual(IO.sheetCell('dirCols', 2, 1, 10, 20, 0), { x: 20, y: 20, w: 10, h: 20 });
  const t = IO.godotSpriteFrames({ texPath: 'res://a.png', normalPath: 'res://n.png', w: 8, h: 8, dirs: 2, frames: 3, fps: 8, angles: [0, 45] });
  assert.ok(t.startsWith('[gd_resource type="SpriteFrames" load_steps=10 format=3]'));
  assert.equal((t.match(/AtlasTexture_d/g) || []).length, 12);
});
test('.aseprite: чтение слоёв и кадров', async () => {
  // собираем минимальный файл: 4×4, 32 бита, два слоя, один кадр, сжатые ячейки
  const w = 4, h = 4, parts = [];
  const u16 = v => [v & 255, v >> 8 & 255], u32 = v => [v & 255, v >> 8 & 255, v >> 16 & 255, v >>> 24 & 255];
  const layer = name => { const nm = [...new TextEncoder().encode(name)]; return [...u16(1), ...u16(0), ...u16(0), 0, 0, 0, 0, 0, 0, 255, 0, 0, 0, ...u16(nm.length), ...nm]; };
  const cel = (li, rgba) => { const z = [...zlib.deflateSync(Buffer.from(rgba))]; return [...u16(li), ...u16(0), ...u16(0), 255, ...u16(2), ...u16(0), 0, 0, 0, 0, 0, ...u16(w), ...u16(h), ...z]; };
  const chunk = (type, data) => [...u32(data.length + 6), ...u16(type), ...data];
  const red = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) red.set([255, 0, 0, 255], i * 4);
  const half = new Uint8Array(w * h * 4); half.set([0, 0, 255, 255], 0);
  parts.push(chunk(0x2004, layer('A')), chunk(0x2004, layer('B')), chunk(0x2005, cel(0, red)), chunk(0x2005, cel(1, half)));
  const body = parts.flat(), frame = [...u32(16 + body.length), ...u16(0xF1FA), ...u16(4), ...u16(100), 0, 0, ...u32(4), ...body];
  const head = new Array(128).fill(0); const hb = [...u32(128 + frame.length), ...u16(0xA5E0), ...u16(1), ...u16(w), ...u16(h), ...u16(32)]; hb.forEach((b, i) => { head[i] = b; });
  const file = Uint8Array.from([...head, ...frame]);
  const a = await IO.asepriteRead(file, b => zlib.inflateSync(b));
  assert.equal(a.layers.length, 2); assert.equal(a.layers[1].name, 'B'); assert.equal(a.frames[0].images.get(0)[0], 255); assert.equal(a.frames[0].images.get(1)[2], 255);
});
test('палитра .gpl и пересэмплирование', () => {
  assert.deepEqual(IO.gplParse(IO.gplWrite(['#ff0000', '#00ff00'])), ['#ff0000', '#00ff00']);
  const ex = M.example('chair'), c0 = M.buildVolume(ex).count; M.resampleProject(ex, 64, 64, 64); assert.equal(M.buildVolume(ex).count, c0 * 8);
});

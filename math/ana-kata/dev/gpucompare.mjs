// Сверка шейдера «Изнутри» с процессорным эталоном: 20 точек взгляда, в каждом пикселе — ячейка, вид попадания,
// грань или примитив, число переходов. node dev/gpucompare.mjs  (страницу отдаёт dev/serve.mjs)
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';
import path from 'node:path';
import { tesseractHouse } from '../src/core/rooms.js';
import { buildInstruments } from '../src/core/instruments.js';
import { sceneByCell, traceHouse, cameraRay } from '../src/core/trace.js';
import { normalize, cross3 } from '../src/core/vecn.js';

const W = 120, Hh = 80;
const H = tesseractHouse(), I = buildInstruments(H), S = sceneByCell(H, I);
// упакованный индекс капсулы в шейдере (по ячейкам, в порядке добавления)
const packed = new Map();
{ let k = 0; for (let c = 0; c < H.M.cells.length; c++) I.caps.forEach((cp, i) => { if (cp.cell === c) packed.set(i, k++); }); }
const packedS = new Map();
{ let k = 0; for (let c = 0; c < H.M.cells.length; c++) I.spheres.forEach((s, i) => { if (s.cell === c) packedS.set(i, k++); }); }

// точки взгляда: детерминированный генератор
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const views = [];
for (let i = 0; i < 20; i++) {
  const cell = i % 8;
  const p = [rnd() * 3 - 1.5, rnd() * 3 - 1.5, rnd() * 3 - 1.5];
  const fwd = normalize([rnd() * 2 - 1, (rnd() * 2 - 1) * 0.6, rnd() * 2 - 1]);
  let up = [0, 1, 0];
  up = normalize(cross3(cross3(fwd, up), fwd));
  const right = normalize(cross3(fwd, up));
  views.push({ cell, pos: p, fwd, up, right, fov: 1.25 });
}

const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: 900, height: 600 } });
const server = await serve();
await page.goto(server.url + '#m=inside');
await page.waitForTimeout(1500);
const gpu = await page.evaluate(({ views, W, Hh }) => {
  const m = window.anaKata.modes.inside._debug;
  const R = m.R;
  return views.map((v) => {
    R.setView(v, null, null);
    R.uniforms.uMask.value = 0x3fe;
    return Array.from(R.renderIds(W, Hh));
  });
}, { views, W, Hh });
await b.close();
await server.close();

let total = 0, bad = 0, worst = 0;
const kinds = { wall: 1, cap: 2, sphere: 3, avatar: 4, far: 5 };
views.forEach((v, vi) => {
  const img = gpu[vi];
  let vb = 0;
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) {
    const u = ((i + 0.5) / W) * 2 - 1, w = ((j + 0.5) / Hh) * 2 - 1;
    const cam = { ...v, aspect: W / Hh };
    const r = traceHouse(H, S, v.cell, v.pos, cameraRay(cam, u, w), { mask: (k) => k !== undefined });
    const o = (j * W + i) * 4;
    const g = { cell: img[o], kind: img[o + 1], id: img[o + 2], cr: img[o + 3] };
    const kind = kinds[r.kind];
    let id = r.kind === 'wall' ? r.face : r.kind === 'cap' ? packed.get(r.id) % 256 : r.kind === 'sphere' ? packedS.get(r.id) % 256 : 0;
    const same = g.kind === kind && (kind === 5 || (g.cell === r.cell && g.cr === r.crossings && (kind > 3 || g.id === id)));
    total++;
    if (!same) { bad++; vb++; }
  }
  worst = Math.max(worst, vb / (W * Hh));
  console.log('вид', vi, H.rooms[v.cell].name, 'расхождений', vb, 'из', W * Hh);
});
console.log('итого совпадает', ((1 - bad / total) * 100).toFixed(3) + ' %', 'худший вид', (worst * 100).toFixed(2) + ' %');
process.exit(bad / total < 0.005 ? 0 : 1);

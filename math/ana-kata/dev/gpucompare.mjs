// Сверка шейдера «Изнутри» с процессорным эталоном: 20 точек взгляда, в каждом пикселе — ячейка, вид попадания,
// грань или примитив, число переходов. node dev/gpucompare.mjs [дом[:вариант] …]  (страницу отдаёт dev/serve.mjs)
// Без аргументов — тессеракт; «all» — все дома каталога.
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';
import path from 'node:path';
import { tesseractHouse } from '../src/core/rooms.js';
import { buildHouse, HOUSES, HOUSE_ORDER } from '../src/core/house.js';
import { buildHouseInstruments } from '../src/core/house-instruments.js';
import { dot } from '../src/core/vecn.js';
import { buildInstruments } from '../src/core/instruments.js';
import { sceneByCell, traceHouse, cameraRay } from '../src/core/trace.js';
import { normalize, cross3 } from '../src/core/vecn.js';

const W = 120, Hh = 80;
let list = process.argv.slice(2);
if (list[0] === 'all') list = ['tesseract', ...HOUSE_ORDER.slice(1).flatMap((id) => Object.keys(HOUSES[id].variants).map((v) => id + ':' + v))];
if (!list.length) list = ['tesseract'];
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: 900, height: 600 } });
const server = await serve();
await page.goto(server.url + '#m=inside');
await page.waitForTimeout(1500);
let fail = false;
for (const item of list) { const r = await compare(item); console.log('──', item, 'совпадает', ((1 - r) * 100).toFixed(3) + ' %'); if (r >= 0.005) fail = true; }
await b.close();
await server.close();
process.exit(fail ? 1 : 0);

async function compare(item) {
const [hid, hv] = item.split(':');
const tess = hid === 'tesseract';
const H = tess ? tesseractHouse() : buildHouse(hid, hv), I = tess ? buildInstruments(H) : buildHouseInstruments(H), S = sceneByCell(H, I);
if (!tess) await page.evaluate(([id, v]) => window.anaKata.modes.inside._debug.loadHouse(id, v, true), [hid, hv]);
await page.waitForTimeout(300);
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
  const cell = tess ? i % 8 : Math.floor(rnd() * H.M.cells.length);
  // точка внутри ячейки: на 0,4 пути от центра к случайной точке, у тессеракта — как прежде
  let p = [rnd() * 3 - 1.5, rnd() * 3 - 1.5, rnd() * 3 - 1.5];
  if (!tess) { const c = H.M.cells[cell]; let k = 1; for (const f of c.faces) { const s = dot(f.m, p); if (s > 0) k = Math.min(k, (0.5 * f.h) / s); } p = p.map((x) => x * k); }
  const fwd = normalize([rnd() * 2 - 1, (rnd() * 2 - 1) * 0.6, rnd() * 2 - 1]);
  let up = [0, 1, 0];
  up = normalize(cross3(cross3(fwd, up), fwd));
  const right = normalize(cross3(fwd, up));
  views.push({ cell, pos: p, fwd, up, right, fov: 1.25 });
}

const gpu = await page.evaluate(({ views, W, Hh }) => {
  const m = window.anaKata.modes.inside._debug;
  const R = m.R;
  return views.map((v) => {
    R.setView(v, null, null);
    R.uniforms.uMask.value = 0x3fe;
    return Array.from(R.renderIds(W, Hh));
  });
}, { views, W, Hh });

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
    const same = g.kind === kind && (kind === 5 || (g.cell === r.cell % 256 && g.cr === r.crossings && (kind > 3 || g.id === id)));
    total++;
    if (!same) { bad++; vb++; }
  }
  worst = Math.max(worst, vb / (W * Hh));
  if (vb) console.log('вид', vi, H.rooms[v.cell].name, 'расхождений', vb, 'из', W * Hh);
});
console.log('итого совпадает', ((1 - bad / total) * 100).toFixed(3) + ' %', 'худший вид', (worst * 100).toFixed(2) + ' %');
return bad / total;
}

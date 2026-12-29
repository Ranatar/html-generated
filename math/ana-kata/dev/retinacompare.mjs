// Сверка сетчатки «Глаза»: шейдер против процессорного эталона по маске видимости и номеру примитива.
// node dev/retinacompare.mjs  (страницу отдаёт dev/serve.mjs)
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';
import path from 'node:path';
import { computeRetina } from '../src/core/retina.js';
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: 900, height: 600 } });
const server = await serve();
await page.goto(server.url + '#m=eye&au=0');
await page.waitForTimeout(1500);
const N = 40;
let worst = 1;
const cases = [];
for (const sc of ['tess', 'pair', 'room', 'villa']) cases.push({ sc });
for (const ep of ['5-cell', 'tesseract', '16-cell', '24-cell', '120-cell', '600-cell']) cases.push({ sc: 'poly', ep });
for (const { sc, ep } of cases) for (const ang of ['0_0_0_0_0_0', '30_-20_40_10_25_-15']) {
  const res = await page.evaluate(({ sc, ep, ang, N }) => {
    const m = window.anaKata.modes.eye;
    m.setState(ep ? { sc, ep, a: ang, au: 0 } : { sc, a: ang, au: 0 });
    const d = m._debug;
    const cam = d.camera();
    const scene = d.SCENES[sc].make();
    d.R.setScene(scene);
    d.R.compute(cam, N);
    return { cam, scene, gpu: Array.from(d.R.readback(N)), map: d.R.map };
  }, { sc, ep, ang, N });
  const cpu = computeRetina(res.scene, res.cam, N);
  let same = 0, hits = 0;
  for (let i = 0; i < N * N * N; i++) {
    const a = res.gpu[i * 4 + 3];
    const g = a ? res.map[a - 1] : -1;
    if (g === cpu.id[i]) same++;
    if (cpu.id[i] >= 0) hits++;
  }
  const frac = same / (N * N * N);
  worst = Math.min(worst, frac);
  console.log(sc + (ep ? ':' + ep : ''), ang, 'совпадает', (frac * 100).toFixed(3) + ' %', 'занятых вокселей', hits);
}
await b.close();
await server.close();
console.log('худший случай', (worst * 100).toFixed(3) + ' %');
process.exit(worst >= 0.99 ? 0 : 1);

// Сверка трёхмерной модели на видеокарте (render/pmgl.js) с процессорной (core/pm3d.js) на одной сетке N = 32:
// одинаковые начальные условия, снимки после каждого шага — rms δ и проекция плотности. (Процессор берёт rms
// по сетке, наложенной в начале шага, то есть на шаг раньше положений снимка; видеокарта — по текущим
// положениям. Поэтому rms видеокарты на шаге i сравнивается с процессорным на шаге i + 1.)
// Затем на видеокарте N = 64: линейный рост rms δ ∝ a в начале. Запуск: node dev/pmcheck.mjs.
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
const entry = `
import * as PM from '../src/core/pm3d.js';
import { getGL } from '../src/render/gl.js';
import { createPMGL } from '../src/render/pmgl.js';
const p = { k: 1, mu: 0.3, lam: 0.25 };
window.cmp = (N, steps) => {
  const g = getGL(document.createElement('canvas')), gp = createPMGL(g, N);
  const opts = { N, amp: 0.6, seed: 7, img: 64, every: 1, maxSteps: steps };
  const t0 = performance.now(); const cpu = [...PM.runPM(1, p, opts)]; const tc = performance.now() - t0;
  const t1 = performance.now(); const gpu = [...gp.run(1, p, opts)]; const tg = performance.now() - t1;
  const out = [];
  for (let i = 0; i < Math.min(cpu.length, gpu.length) - 1; i += Math.max(1, Math.floor(cpu.length / 6))) {
    let num = 0, den = 0; for (let k = 0; k < cpu[i].img.length; k++) { num += (cpu[i].img[k] - gpu[i].img[k]) ** 2; den += cpu[i].img[k] ** 2; }
    out.push({ a: cpu[i].a, rc: cpu[i + 1].rms, rg: gpu[i].rms, img: Math.sqrt(num / den) });
  }
  return { out, tc, tg, blend: gp.blendFmt };
};
window.growth = () => {
  const g = getGL(document.createElement('canvas')), gp = createPMGL(g, 64);
  const s = [...gp.run(1, p, { amp: 0.6, seed: 7, img: 64, every: 2, maxSteps: 30 })];
  return s.map((q) => [q.a, q.rms]);
};`;
const r = await build({ stdin: { contents: entry, resolveDir: new URL('.', import.meta.url).pathname }, bundle: true, write: false, format: 'iife' });
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const pg = await b.newPage(); await pg.setContent('<body></body>'); await pg.addScriptTag({ content: r.outputFiles[0].text });
let bad = 0;
const c = await pg.evaluate(() => window.cmp(32, 60));
console.log('смешение во float-текстуре:', c.blend, '; время N = 32: процессор', c.tc.toFixed(0), 'мс, видеокарта', c.tg.toFixed(0), 'мс');
for (const q of c.out) {
  const ok = Math.abs(q.rg / q.rc - 1) < 2e-3 && q.img < 0.05; if (!ok) bad++;
  console.log((ok ? '✓' : '✗') + ` a = ${q.a.toFixed(3)}: rms δ ${q.rc.toFixed(5)} / ${q.rg.toFixed(5)}, проекция расходится на ${(q.img * 100).toFixed(2)} %`);
}
const gr = await pg.evaluate(() => window.growth());
const [a0, r0] = gr[0], [a1, r1] = gr[gr.length - 1], lin = (r1 / r0) / (a1 / a0);
const okg = Math.abs(lin - 1) < 0.05; if (!okg) bad++;
console.log((okg ? '✓' : '✗') + ` N = 64 на видеокарте: rms δ вырос в ${(r1 / r0).toFixed(3)} раза при росте a в ${(a1 / a0).toFixed(3)} (линейная теория — равны; на той же сетке процессор отстаёт так же, ≈ 5 %: сглаживание облаком)`);
await b.close(); process.exit(bad ? 1 : 0);

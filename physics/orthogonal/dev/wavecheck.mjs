// Сверка бассейна на видеокарте с процессорным (core/waves.js) на одной сетке: состояние после толчка
// и шагов, затем модули окрасок после обратного БПФ. Запуск: node dev/wavecheck.mjs (нужен Chrome с WebGL2).
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
const entry = `
import * as Wv from '../src/core/waves.js';
import { getGL } from '../src/render/gl.js';
import { createWaveGL } from '../src/render/wavegl.js';
window.check = (N, world) => {
  const WM = 0.42 * Math.PI, g = getGL(document.createElement('canvas'));
  const gw = createWaveGL(g, N, N, WM, world), pool = Wv.makePool(N, N, WM, world);
  const mid = 0.6, sig = 0.25, col = (phi) => [Math.max(0, 1 - phi), Math.exp(-((phi - 0.7) ** 2) * 8), Math.min(1, phi)];
  gw.setLut(col);
  gw.kick(N / 2, N / 3, 30, mid, sig);
  Wv.kick(pool, N / 2, N / 3, 30, (phi, k) => { const u = (phi - mid) / sig; return k >= WM * 0.995 || Math.abs(u) > 4.5 ? 0 : Math.exp(-0.5 * u * u); });
  for (let i = 0; i < 40; i++) { gw.drive(N / 3, N / 2, 4, WM * 0.7, WM * 0.025, 0.5); gw.step(0.5); Wv.drive(pool, N / 3, N / 2, 4, WM * 0.7, WM * 0.025, 0.5); Wv.step(pool, 0.5); }
  const d = gw.read(); let es = 0, ns = 0;
  for (let i = 0; i < N * N; i++) { const c = [pool.aRe[i], pool.aIm[i], pool.bRe[i], pool.bIm[i]]; for (let j = 0; j < 4; j++) { es += (d[4 * i + j] - c[j]) ** 2; ns += c[j] ** 2; } }
  gw.render(false); const m = gw.readMag();
  const wts = [0, 1, 2].map((c) => Float64Array.from(pool.phi, (phi) => col(Math.PI / 2 * Math.min(1023, Math.floor(phi / (Math.PI / 2) * 1023)) / 1023)[c]));
  const out = [0, 1, 2].map(() => new Float64Array(N * N));
  Wv.fieldChannels(pool, wts, out, new Float64Array(N * N), new Float64Array(N * N));
  let em = 0, nm = 0;
  for (let i = 0; i < N * N; i++) for (let c = 0; c < 3; c++) { em += (m[4 * i + c] - out[c][i]) ** 2; nm += out[c][i] ** 2; }
  return { state: Math.sqrt(es / ns), field: Math.sqrt(em / nm), E: [gw.stats().energy, Wv.energy(pool)] };
};`;
const r = await build({ stdin: { contents: entry, resolveDir: new URL('.', import.meta.url).pathname }, bundle: true, write: false, format: 'iife' });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage(); await p.setContent('<body></body>'); await p.addScriptTag({ content: r.outputFiles[0].text });
let bad = 0;
for (const [N, w] of [[64, 'ortho'], [256, 'ortho'], [256, 'ours']]) {
  const o = await p.evaluate(([N, w]) => window.check(N, w), [N, w]);
  const ok = o.state < 2e-3 && o.field < 2e-3 && Math.abs(o.E[0] / o.E[1] - 1) < 1e-4;
  if (!ok) bad++;
  console.log((ok ? '✓' : '✗') + ` N=${N} ${w}: состояние ${o.state.toExponential(1)}, огибающая ${o.field.toExponential(1)}, энергия ${o.E[0].toPrecision(7)} / ${o.E[1].toPrecision(7)}`);
}
await b.close(); process.exit(bad ? 1 : 0);

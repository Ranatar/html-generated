// Снимки режимов для проверки глазами: node dev/shots.mjs [night|draft] [режим#состояние …]
// Без режимов снимает все. Снимки — в /tmp/ak-<тема>-<режим>.png; ошибки консоли печатаются.
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';
import path from 'node:path';
const [theme = 'night', ...specs] = process.argv.slice(2);
const server = await serve();
const file = server.url;
const all = ['about', 'nets', 'nets#t=0.5', 'outside', 'outside#pj=stereo&poly=24-cell', 'inside', 'inside#pr=corridor', 'inside#pr=edge', 'inside#run=downup', 'slice', 'tricks', 'tricks#tr=knot&t=0.5', 'eye', 'inside#lo=1', 'nets#lo=1', 'slice#lo=1',
  'inside#h=5-cell&pr=edge', 'inside#h=24-cell&pr=poles', 'inside#h=16-cell&pr=gyro', 'inside#h=120-cell&hv=globe&pr=line', 'inside#h=120-cell&hv=flat', 'inside#h=600-cell&hv=flight&pr=line', 'inside#h=600-cell&hv=slippery', 'inside#h=120-cell&lo=1', 'about'];
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +(process.env.W || 1500), height: +(process.env.H || 900) } });
const errors = [];
p.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/Failed to load resource: net::ERR_/.test(m.text())) errors.push(m.text()); });
p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
await p.goto(file);
await p.evaluate((t) => localStorage.setItem('ak-theme', t), theme);
for (const spec of specs.length ? specs : all) {
  const [mode, rest] = spec.split('#');
  const t0 = Date.now();
  await p.goto('about:blank'); await p.goto(file + '#m=' + mode + (rest ? '&' + rest : ''));
  await p.waitForTimeout(+(process.env.WAIT || 1500));
  const name = spec.replace(/[^\w-]/g, '_').slice(0, 40);
  await p.screenshot({ path: `/tmp/ak-${theme}-${name}.png` });
  console.log(spec, (Date.now() - t0) + ' мс');
}
if (errors.length) console.log('ОШИБКИ:\n' + [...new Set(errors)].join('\n'));
await b.close();
await server.close();

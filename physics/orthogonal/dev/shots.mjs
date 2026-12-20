// Снимки режимов для проверки глазами: node dev/shots.mjs [night|draft] [режим#состояние …]
// Без режимов снимает все. Снимки — в /tmp/mo-<тема>-<режим>.png; ошибки консоли печатаются.
import { chromium } from 'playwright-core';
import path from 'node:path';
const [theme = 'night', ...specs] = process.argv.slice(2);
const file = 'file://' + path.resolve('../orthogonal.html');
const all = ['about', 'sign', 'lines', 'path', 'light', 'light#sub=packet', 'light#sub=doppler&a=-60', 'wave', 'sky', 'sky#hb=7', 'collide', 'collide#sub=scatter', 'collide#sub=bound', 'collide#sub=well', 'riddles'];
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: +(process.env.W || 1500), height: +(process.env.H || 900) } });
const errors = [];
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
await p.goto(file);
await p.evaluate((t) => localStorage.setItem('mo-theme', t), theme);
for (const spec of specs.length ? specs : all) {
  const [mode, rest] = spec.split('#');
  const t0 = Date.now();
  await p.goto('about:blank'); await p.goto(file + '#m=' + mode + (rest ? '&' + rest : ''));
  await p.waitForTimeout(+(process.env.WAIT || 900));
  const name = spec.replace(/[^\w-]/g, '_').slice(0, 40);
  await p.screenshot({ path: `/tmp/mo-${theme}-${name}.png` });
  console.log(spec, (Date.now() - t0) + ' мс');
}
if (errors.length) console.log('ОШИБКИ:\n' + [...new Set(errors)].join('\n'));
await b.close();

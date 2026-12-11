// Прогон галереи в безголовом Chrome: PNG в dev/gallery/out/ (вне репозитория) и замер кадра.
// node dev/gallery/run.mjs [выходной каталог]
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const out = process.argv[2] || 'dev/gallery/out';
fs.mkdirSync(out, { recursive: true });
const js = (await build({ entryPoints: ['dev/gallery/entry.js'], bundle: true, format: 'iife', globalName: 'G', write: false, charset: 'utf8', target: ['chrome100'] })).outputFiles[0].text;
const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#222"><canvas id="c"></canvas><script>${js}</script>`;
const page_ = path.resolve(out, 'gallery.html');
fs.writeFileSync(page_, html);
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1700, height: 1200 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('file://' + page_);
const THEME = process.env.THEME || 'night';
await page.evaluate((t) => G.setTheme(t), THEME);
const shot = async (name) => { const el = await page.$('#c'); await el.screenshot({ path: path.join(out, name + '.png') }); };
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
for (const g of await page.evaluate(() => Object.keys(G.GALLERIES))) {
  if (only && !only.includes(g)) continue;
  await page.evaluate((g) => G.GALLERIES[g](document.getElementById('c')), g);
  await shot('g-' + g + (THEME === 'night' ? '' : '-' + THEME));
}
const report = [];
for (const id of await page.evaluate(() => G.SAMPLE_IDS)) {
  if (only && !only.includes(id)) continue;
  const m = await page.evaluate((id) => G.drawSample(document.getElementById('c'), id, { still: true }), id);
  report.push({ id, ...m });
  await shot('s-' + id + (THEME === 'night' ? '' : '-' + THEME));
}
await browser.close();
for (const r of report) console.log(r.id.padEnd(14), `полей ${String(r.fields).padStart(3)}  сборка ${r.build.toFixed(1)} мс  первый кадр ${r.first.toFixed(1)} мс  кадр: медиана ${r.median.toFixed(1)}, p90 ${r.p90.toFixed(1)} мс`);
if (errors.length) { console.log('ОШИБКИ СТРАНИЦЫ:\n' + errors.join('\n')); process.exitCode = 1; }

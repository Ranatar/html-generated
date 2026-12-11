// Снимки листа по образцам в заданном виде и письме: node dev/shots.mjs <вид> <письмо> <образец…>
// вид: sheet | h | v; письмо: night | engraving | ink | pencil. Снимки — в /tmp/shot-<вид>-<письмо>-<образец>.png
import { chromium } from 'playwright-core';
import path from 'node:path';
import { SAMPLES } from '../src/data/texts.js';
const [view, theme, ...ids] = process.argv.slice(2);
const file = 'file://' + path.resolve('../chromalangva.html');
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: +(process.env.W || 1500), height: +(process.env.H || 950) } });
await p.goto(file);
await p.evaluate(([v, t]) => { localStorage.setItem('chromalangva.view', v); localStorage.setItem('chromalangva.theme', t); }, [view, theme]);
for (const id of ids) {
  const s = SAMPLES.find((x) => x.id === id) || { text: id };
  await p.goto('about:blank'); await p.goto(file + '#t=' + encodeURIComponent(s.text)); await p.waitForTimeout(700);
  await p.locator('.sheet-wrap').screenshot({ path: `/tmp/shot-${view}-${theme}-${id.replace(/[^\w-]/g, '_').slice(0, 30)}.png` });
}
await b.close();

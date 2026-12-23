// Лист кадров дворца: дворец на весь дом, у каждого места — кадр с вещью и ярлыком. node dev/loci.mjs [папка] [первое] [последнее]
import { launch, serve } from './browser.mjs';
import fs from 'node:fs';
const dir = process.argv[2] || '/tmp/loci', from = +(process.argv[3] || 0), to = +(process.argv[4] || 999); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const { browser } = await launch(), page = await (await browser.newContext({ viewport: { width: 640, height: 400 } })).newPage(), bad = [];
page.on('pageerror', e => bad.push(e.message));
await serve(page, { '/': '../mansion.html' }); await page.goto('http://villa.test/?manual&q=eco&light=day'); await page.waitForFunction(() => document.body.dataset.state !== 'loading', null, { timeout: 100000 });
await page.evaluate(() => { window.T = performance.now(); performance.now = () => window.T; window.run = (s, d = 0.05) => { for (let i = 0; i < s / d; i++) { window.T += d * 1000; villa.draw(window.T, d); } }; const E = villa.engine, draw = E.render.bind(E); window.real = false; E.render = (t, dt) => window.real ? draw(t, dt) : (E.moveParts(dt), E.stepLamps(dt, t)); const t = villa.time; t.setMode('stand'); t.setSky('clear'); villa.setHour(14, true); run(1); });
const n = await page.evaluate(() => { document.getElementById('b-palace').click(); const P = villa.palace; P.place(villa.LOCI_N ? '' : Array.from({ length: 72 }, (_, i) => 'пункт ' + (i + 1)).join('\n')); return P.P.items.length; });
for (let i = from; i < Math.min(n, to + 1); i++) {
  await page.evaluate(i => { villa.palace.pick(i); run(8); const it = villa.palace.P.items[i], a = it.locus.anchor; villa.rig.turn([a[0], a[1] + 0.1, a[2]], window.T); run(1.5); }, i);
  await page.evaluate(() => { document.getElementById('palace').hidden = true; window.T += 40; window.real = true; villa.rig.dirty = true; villa.draw(window.T, 0.04); window.real = false; });
  await page.screenshot({ path: `${dir}/${String(i + 1).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 78 }); await page.evaluate(() => { document.getElementById('palace').hidden = false; });
}
console.log(bad.length ? 'ошибки: ' + bad.join('; ') : 'ошибок нет', n); await browser.close();

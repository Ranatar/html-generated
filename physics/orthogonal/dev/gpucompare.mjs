// Сравнение видеокарты и процессора: один и тот же опыт с ?gpu и ?cpu; снимки и средняя разница яркости.
import { chromium } from 'playwright-core';
import path from 'node:path';
const file = 'file://' + path.resolve('../orthogonal.html');
const specs = process.argv.slice(2).length ? process.argv.slice(2) : ['m=sky&n=1500', 'm=sky&n=1500&a=50', 'm=sky&hb=7&n=900', 'm=sky&rv=150&n=600'];
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1500, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
for (const s of specs) {
  const mode = s.match(/m=(\w+)/)[1], out = {};
  for (const q of ['?gpu', '?cpu']) {
    await p.goto('about:blank'); await p.goto(file + q + '#' + s); await p.waitForTimeout(+(process.env.WAIT || 2500));
    out[q === '?gpu' ? 'gpu' : q] = await p.evaluate((m) => { const c = document.querySelector('#mode-' + m + ' .stage canvas'); const g = c.getContext('2d'); const d = g.getImageData(0, 0, c.width, c.height).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2]; return { w: c.width, h: c.height, mean: sum / (d.length / 4) / 3, url: c.toDataURL() }; }, mode);
    const name = '/tmp/gpu-' + (q === '?cpu' ? 'cpu' : 'gpu') + '-' + s.replace(/[^\w]/g, '_') + '.png';
    await p.locator('#mode-' + mode + ' .stage canvas').screenshot({ path: name });
    out[q === '?gpu' ? 'gpu' : q].file = name;
  }
  console.log(s, 'средняя яркость: видеокарта', out.gpu.mean.toFixed(2), 'процессор', out['?cpu'].mean.toFixed(2));
}
if (errs.length) console.log('ОШИБКИ:', [...new Set(errs)].filter((e) => !/fonts|TUNNEL/.test(e)).slice(0, 5));
await b.close();

import { chromium } from 'playwright-core';
import path from 'node:path';
const file = 'file://' + path.resolve('../orthogonal.html');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1500, height: 900 } });
for (const q of ['m=sky&n=1500', 'm=sky&n=4000&a=55', 'm=sky&n=1500&hb=12']) {
  await p.goto('about:blank'); await p.goto(file + '#' + q); await p.waitForTimeout(800);
  const t = await p.evaluate(async () => {
    const sl = document.querySelectorAll('#mode-sky input[type=range]')[4];
    const t0 = performance.now(); let n = 0;
    for (const v of [10, 20, 30, 40, 50]) { sl.value = v; sl.dispatchEvent(new Event('input')); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); n++; }
    return (performance.now() - t0) / n;
  });
  console.log(q, 'мс на кадр при движении наблюдателя ≈', t.toFixed(0));
}
await p.goto('about:blank'); await p.goto(file + '#m=wave'); await p.waitForTimeout(500);
const fps = await p.evaluate(async () => { let n = 0; const t0 = performance.now(); await new Promise((r) => { const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); }); return n / 2; });
console.log('волна: кадров/с ≈', fps.toFixed(0));
await b.close();

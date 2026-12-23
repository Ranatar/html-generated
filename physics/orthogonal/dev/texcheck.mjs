// Проверка формул: во всех режимах и подрежимах нет ошибок KaTeX и неотрисованных «$…$».
import { chromium } from 'playwright-core';
import path from 'node:path';
const file = 'file://' + path.resolve('../orthogonal.html');
const specs = ['about', 'sign', 'lines', 'path', 'light', 'light#sub=packet', 'light#sub=doppler', 'wave', 'sky', 'sky#rv=50',
  'collide', 'collide#sub=decay', 'collide#sub=photon', 'collide#sub=scatter', 'collide#sub=bound', 'collide#sub=well',
  'gravity', 'gravity#sub=rays', 'gravity#sub=clocks', 'heat', 'heat#sub=gas', 'heat#sub=contact', 'heat#sub=glow',
  'cosmos', 'cosmos#sub=dust', 'cosmos#sub=growth', 'cosmos#sub=sheets', 'cosmos#sub=tides', 'cosmos#lam=0&rh=0.2',
  'matter', 'matter#sub=levels', 'matter#sub=map', 'matter#sub=mol', 'matter#sub=mol&mk=sheet&ms=6', 'polar', 'polar#sub=filters', 'polar#sub=fields',
  'particles', 'particles#sub=rates', 'particles#sub=spin', 'arrows', 'arrows#sub=field', 'arrows#sub=gas', 'life', 'life#sub=memory', 'riddles'];
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1500, height: 900 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
let bad = 0;
for (const s of specs) {
  const [m, rest] = s.split('#');
  await p.goto('about:blank'); await p.goto(file + '#m=' + m + (rest ? '&' + rest : '')); await p.waitForTimeout(500);
  if (m === 'riddles') await p.evaluate(() => document.querySelectorAll('#mode-riddles .btn.small').forEach((x) => x.click()));
  const r = await p.evaluate((mode) => {
    const root = document.getElementById('mode-' + mode);
    const errs = [...root.querySelectorAll('.katex-error')].map((e) => e.getAttribute('title') || e.textContent);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const dollars = [];
    while (walker.nextNode()) { const n = walker.currentNode; if (n.parentElement.closest('.katex')) continue; if (/\$/.test(n.textContent)) dollars.push(n.textContent.slice(0, 80)); }
    return { errs, dollars, n: root.querySelectorAll('.katex').length };
  }, m);
  if (r.errs.length || r.dollars.length) { bad++; console.log('✗', s, r.errs.slice(0, 3), r.dollars.slice(0, 3)); } else console.log('✓', s, r.n + ' формул');
}
if (errors.length) console.log('ОШИБКИ СТРАНИЦЫ:', errors);
console.log(bad ? 'есть ошибки: ' + bad : 'формулы в порядке');
await b.close();

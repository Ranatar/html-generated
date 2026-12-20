// Сквозная проверка в браузере: режимы открываются без ошибок, перетаскивание и щелчки меняют паспорт,
// адрес хранит опыт, загадки проверяются, тема переключается. node dev/e2e.mjs
import { chromium } from 'playwright-core';
import path from 'node:path';
import assert from 'node:assert/strict';
const file = 'file://' + path.resolve('../orthogonal.html');
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1500, height: 900 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => { if (m.type() === 'error' && !/ERR_TUNNEL|fonts/.test(m.text())) errors.push(m.text()); });
const ok = (name) => console.log('✓ ' + name);

await p.goto(file);
await p.waitForTimeout(400);
assert.match(await p.textContent('#mode-about'), /Mundus Orthogonalis/); ok('открывается «О мире»');

// все вкладки
for (const id of ['sign', 'lines', 'path', 'light', 'wave', 'sky', 'collide', 'riddles', 'about']) {
  await p.click(`.tabs button[data-mode="${id}"]`); await p.waitForTimeout(250);
  assert.equal(await p.getAttribute(`.tabs button[data-mode="${id}"]`, 'aria-selected'), 'true');
}
ok('все вкладки переключаются');

// «Знак»: перетаскивание ручки меняет скорость
await p.click('.tabs button[data-mode="sign"]'); await p.waitForTimeout(300);
const before = await p.textContent('#mode-sign .right');
const box = await p.locator('#mode-sign .stage canvas').boundingBox();
// ручка — на 3 годах вдоль линии; найдём её через состояние: перетащим из точки ручки
const tip = await p.evaluate(() => { const st = new URLSearchParams(location.hash.slice(1)); return Number(st.get('a') || 0.5); });
const sc = 55, ox = box.x + box.width * 0.5, oy = box.y + box.height * 0.55;
const hx = ox + Math.sin(tip) * 3 * sc, hy = oy - Math.cos(tip) * 3 * sc;
await p.mouse.move(hx, hy); await p.mouse.down(); await p.mouse.move(ox + 150, oy - 60, { steps: 5 }); await p.mouse.up();
await p.waitForTimeout(400);
assert.notEqual(await p.textContent('#mode-sign .right'), before); ok('«Знак»: ручка тянется, паспорт меняется');
assert.match(await p.evaluate(() => location.hash), /m=sign.*a=/); ok('адрес хранит состояние');

// «Линии»: опыт «сложение до бесконечности» даёт ∞
await p.click('.tabs button[data-mode="lines"]'); await p.waitForTimeout(200);
await p.click('#mode-lines .presets button[data-p="add"]'); await p.waitForTimeout(300);
assert.match(await p.textContent('#mode-lines .right'), /∞/); ok('«Линии»: 45° + 45° = ∞');
await p.click('#mode-lines .row button:nth-child(2)'); await p.waitForTimeout(900);
assert.match(await p.textContent('#mode-lines .right'), /покоится/); ok('«Линии»: переход в отсчёт А');

// «Путь»: 6,4 года
await p.click('.tabs button[data-mode="path"]'); await p.waitForTimeout(200);
await p.click('#mode-path .presets button:first-child'); await p.waitForTimeout(300);
assert.match(await p.textContent('#mode-path .right'), /6,4 г\./); ok('«Путь»: 6,4 года на борту');

// восстановление из адреса
await p.goto('about:blank'); await p.goto(file + '#m=path&pr=twins&sg=-1'); await p.waitForTimeout(500);
assert.match(await p.textContent('#mode-path .right'), /моложе/); ok('адрес открывает опыт (близнецы у нас)');

// «Небо»: щелчок по звезде открывает паспорт
await p.goto('about:blank'); await p.goto(file + '#m=sky&n=600&hb=3'); await p.waitForTimeout(900);
const pt = await p.evaluate(() => {
  const c = document.querySelector('#mode-sky .stage canvas'); const g = c.getContext('2d');
  const d = g.getImageData(0, 0, c.width, c.height).data; let best = null, bv = 0;
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) { const k = (y * c.width + x) * 4; const v = d[k] + d[k + 1] + d[k + 2]; if (v > bv) { bv = v; best = [x, y]; } }
  const r = c.getBoundingClientRect(); return [r.left + best[0] * r.width / c.width, r.top + best[1] * r.height / c.height];
});
await p.mouse.click(pt[0], pt[1]); await p.waitForTimeout(400);
assert.match(await p.textContent('#mode-sky .right'), /Звезда №|Ортогональное тело/); ok('«Небо»: паспорт источника по щелчку');

// «Удары»: подрежимы
await p.click('.tabs button[data-mode="collide"]');
for (const s of ['decay', 'bound', 'scatter', 'well', 'emit']) { await p.click(`#mode-collide .seg button[data-v="${s}"]`); await p.waitForTimeout(150); }
assert.match(await p.textContent('#mode-collide .right'), /скорость/); ok('«Удары»: все подрежимы');

// «Загадки»: верный ответ принимается
await p.click('.tabs button[data-mode="riddles"]'); await p.waitForTimeout(200);
const card = p.locator('.riddle').nth(3);
await card.locator('button', { hasText: 'решение' }).click();
const how = await card.locator('.explain').textContent();
const val = how.match(/= ([\d,]+)\. В движении/)[1].replace(',', '.');
await card.locator('input').fill(val); await card.locator('button', { hasText: 'проверить' }).click();
assert.equal((await card.locator('.verdict').textContent()).trim(), 'Верно.'); ok('«Загадки»: ответ проверяется');

// тема
await p.click('#themeBtn'); await p.waitForTimeout(200);
assert.ok(await p.evaluate(() => document.body.classList.contains('theme-draft'))); ok('тема «чертёж»');

// «Волна»: идёт время
await p.click('.tabs button[data-mode="wave"]'); await p.waitForTimeout(1500);
assert.match(await p.textContent('#mode-wave .right'), /время/); ok('«Волна» считается');

if (errors.length) { console.log('ОШИБКИ:\n' + errors.join('\n')); process.exitCode = 1; } else ok('ошибок в консоли нет');
await b.close();

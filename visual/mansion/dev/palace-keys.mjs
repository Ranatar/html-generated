// Панель дворцов с клавиатуры и для экранного чтеца: у всего, до чего доходит Tab, есть имя; дворец создаётся и вспоминается без мыши.
// node dev/palace-keys.mjs
import { launch, serve } from './browser.mjs';
const { browser } = await launch(),
  page = await (await browser.newContext({ viewport: { width: 1100, height: 760 } })).newPage(),
  bad = [];
page.on('pageerror', e => bad.push('исключение: ' + e.message));
const ok = (t, v, d = '') => {
  console.log((v ? '✓ ' : '✗ ') + t + (d ? ' — ' + d : ''));
  if (!v) bad.push(t);
};
await serve(page, { '/': '../mansion.html' });
await page.goto('http://villa.test/?manual&q=eco&light=day');
await page.waitForFunction(() => document.body.dataset.state !== 'loading', null, { timeout: 100000 });
const name = () =>
  page.evaluate(() => {
    const e = document.activeElement;
    if (!e || e === document.body) return null;
    const inPal = !!e.closest('#palace');
    const lab =
      e.getAttribute('aria-label') ||
      (e.labels && e.labels[0] && e.labels[0].textContent.trim()) ||
      e.textContent.trim() ||
      e.placeholder ||
      '';
    return { inPal, tag: e.tagName, lab, pressed: e.getAttribute('aria-pressed') };
  });
const walk = async n => {
  const out = [];
  for (let i = 0; i < n; i++) {
    await page.keyboard.press('Tab');
    const q = await name();
    if (q && q.inPal) out.push(q);
  }
  return out;
};
await page.keyboard.press('KeyJ');
await page.waitForTimeout(300);
let seen = await walk(30);
ok(
  'форма нового дворца: у каждого элемента есть имя',
  seen.length > 5 && seen.every(q => q.lab),
  seen
    .filter(q => !q.lab)
    .map(q => q.tag)
    .join(',')
);
ok(
  'маршрут — переключатели с состоянием',
  seen.filter(q => q.pressed !== null).length === 3,
  seen
    .filter(q => q.pressed !== null)
    .map(q => q.lab + ':' + q.pressed)
    .join(' ')
);
// список и раскладка с клавиатуры
await page.focus('#palace textarea');
await page.keyboard.type('ёлка\nхлеб\nписьмо');
ok('Enter в списке — новая строка, а не раскладка', await page.evaluate(() => !villa.palace.P));
await page.evaluate(() => {
  const b = [...document.querySelectorAll('#palace button')].find(q => q.textContent === 'Комнаты');
  b.focus();
});
await page.keyboard.press('Enter');
await page.evaluate(() => {
  const c = [...document.querySelectorAll('#palace .rooms-pick label')].find(l => l.textContent.includes('Гостиная'));
  c.querySelector('input').focus();
});
await page.keyboard.press('Space');
ok(
  'комната отмечается пробелом',
  await page.evaluate(
    () => [...document.querySelectorAll('#palace .rooms-pick input')].filter(i => i.checked).length === 1
  )
);
await page.evaluate(() => {
  [...document.querySelectorAll('#palace button')].find(q => q.textContent === 'Разложить по дому').focus();
});
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
ok(
  'дворец разложен с клавиатуры по выбранной комнате',
  await page.evaluate(
    () =>
      villa.palace.P && villa.palace.P.items.length === 3 && villa.palace.P.items.every(i => i.locus.zone === 'living')
  )
);
seen = await walk(25);
ok(
  'в обходе у каждого элемента есть имя',
  seen.length > 4 && seen.every(q => q.lab),
  seen.map(q => q.lab.slice(0, 20)).join(' | ')
);
// вспоминание: фокус в поле ответа, Enter отвечает
await page.evaluate(() =>
  [...document.querySelectorAll('#palace button')].find(q => q.textContent === 'С начала').focus()
);
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
for (const a of ['ёлка', 'хлеб', 'письмо']) {
  await page.focus('#palace .body > input[type=text]');
  const lab = await name();
  if (!lab.lab) bad.push('поле ответа без имени');
  await page.keyboard.type(a);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  const nx = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#palace button')].find(q => q.textContent === 'Дальше');
    if (b) b.focus();
    return !!b;
  });
  if (nx) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
  }
}
ok('вспоминание с клавиатуры: 3 из 3', (await page.textContent('#palace .body')).includes('Вспомнено 3 из 3'));
await page.keyboard.press('Escape');
ok('Esc закрывает панель', await page.evaluate(() => document.querySelector('#palace').hidden));
console.log(bad.length ? 'Не прошло: ' + bad.join('; ') : 'Всё прошло');
await browser.close();
process.exit(bad.length ? 1 : 0);

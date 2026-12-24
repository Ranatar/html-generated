// Контрольные кадры: node dev/shots.mjs [папка] [виды через запятую] [day|evening|час] [ширина×высота] [high|eco] [доп. параметры адреса: date=2026-12-21&lamps=all]
import { launch, serve } from './browser.mjs';
import fs from 'node:fs';
const [dir = '/tmp/shots', list, mood = 'day', size = '1120x630', q = 'high', extra = ''] = process.argv.slice(2),
  [w, h] = size.split('x').map(Number);
const { browser } = await launch(),
  page = await browser.newPage({ viewport: { width: w, height: h } });
page.on('console', m => {
  if (m.type() !== 'log') console.log(m.type(), m.text().slice(0, 1500));
});
page.on('pageerror', e => console.log('ОШИБКА', e.message, e.stack.slice(0, 400)));
await serve(page, { '/': '../mansion.html' });
const t0 = Date.now();
await page.goto(`http://villa.test/?manual&fix&still&q=${q}&light=${mood}${extra ? '&' + extra : ''}`);
await page.waitForFunction(() => document.body.dataset.state !== 'loading', null, { timeout: 240000 });
console.log('готово за', Date.now() - t0, 'мс', await page.evaluate(() => document.body.dataset.state));
fs.mkdirSync(dir, { recursive: true });
const all = await page.evaluate(() => [
  'front',
  'garden~',
  'above',
  'plan0',
  'plan1',
  'planlong',
  'plancross',
  ...villa.VIEWS.map(v => v.id),
]);
if (process.env.PRE) await page.evaluate(process.env.PRE);
for (const v of list ? list.split(',') : all) {
  const url = await page.evaluate(v => {
    let t = performance.now();
    if (v.startsWith('plan')) villa.plan(v.slice(4).length > 1 ? v.slice(4) : +v[4]);
    else if (['front', 'garden~', 'above'].includes(v)) villa.orbit(v.replace('~', ''));
    else if (v.includes(':')) {
      const p = v.split(':').slice(1).map(Number);
      villa.goTo('foyer');
      villa.draw((t += 200), 0.1);
      villa.draw((t += 200), 0.1);
      villa.draw((t += 200), 0.1);
      villa.rig.move = null;
      villa.rig.fade = 0;
      villa.rig.pos = p.slice(0, 3);
      const d = [p[3] - p[0], p[4] - p[1], p[5] - p[2]];
      villa.rig.yaw = Math.atan2(-d[0], -d[2]);
      villa.rig.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
      if (p[6]) villa.rig.fov = p[6];
    } else villa.goTo(v);
    for (let i = 0; i < 4; i++) villa.draw((t += 200), 0.1);
    const e = villa.engine;
    e.snapDoors();
    villa.rig.dirty = true;
    villa.draw((t += 200), 0.1);
    return document.getElementById('stage').toDataURL('image/jpeg', 0.88);
  }, v);
  fs.writeFileSync(`${dir}/${v.replace(/[:~]/g, '_').slice(0, 40)}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
}
console.log(JSON.stringify(await page.evaluate(() => villa.stats())));
await browser.close();

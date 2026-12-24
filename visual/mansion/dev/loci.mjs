// Лист кадров дворца: дворец на весь дом, у каждого места — кадр вблизи (вещь, ладонь, ярлык) и, по желанию, от точки обзора.
// node dev/loci.mjs [папка] [первое] [последнее] [час] [view]
import { launch, serve } from './browser.mjs';
import fs from 'node:fs';
const dir = process.argv[2] || '/tmp/loci',
  from = +(process.argv[3] || 0),
  to = +(process.argv[4] || 999),
  hour = +(process.argv[5] || 14),
  fromView = process.argv[6] === 'view';
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
const { browser } = await launch(),
  page = await (await browser.newContext({ viewport: { width: 640, height: 400 } })).newPage(),
  bad = [];
page.on('pageerror', e => bad.push(e.message));
await serve(page, { '/': '../mansion.html' });
await page.goto('http://villa.test/?manual&q=eco&light=day');
await page.waitForFunction(() => document.body.dataset.state !== 'loading', null, { timeout: 100000 });
await page.evaluate(h => {
  window.T = performance.now();
  performance.now = () => window.T;
  window.run = (s, d = 0.05) => {
    for (let i = 0; i < s / d; i++) {
      window.T += d * 1000;
      villa.draw(window.T, d);
    }
  };
  const E = villa.engine,
    draw = E.render.bind(E);
  window.real = false;
  E.render = (t, dt) => (window.real ? draw(t, dt) : (E.moveParts(dt), E.stepLamps(dt, t)));
  const t = villa.time;
  t.setMode('stand');
  t.setSky('clear');
  villa.setHour(h, true);
  run(1);
}, hour);
const n = await page.evaluate(() => {
  document.getElementById('b-palace').click();
  villa.palace.place(Array.from({ length: 72 }, (_, i) => 'пункт ' + (i + 1)).join('\n'));
  return villa.palace.P.items.length;
});
for (let i = from; i < Math.min(n, to + 1); i++) {
  await page.evaluate(
    ([i, fromView]) => {
      const it = villa.palace.P.items[i],
        a = it.locus.anchor,
        at = it.locus.at;
      if (fromView) {
        villa.palace.pick(i);
        run(8);
        villa.rig.turn([a[0], a[1] + 0.1, a[2]], window.T);
        run(1.5);
        return;
      }
      const v = villa.VIEWS.find(q => q.id === it.locus.view),
        nrm = it.locus.normal;
      let d = nrm ? [nrm[0], nrm[1]] : [v.at[0] - a[0], v.at[1] - a[2]];
      const l = Math.hypot(...d) || 1;
      d = [d[0] / l, d[1] / l];
      const eye = [a[0] + d[0] * 1.3, a[1] + 0.75, a[2] + d[1] * 1.3];
      villa.palace.P.index = i;
      villa.palace.draw();
      villa.S.view = null;
      villa.rig.jump(eye, [a[0], a[1] + 0.05, a[2]], window.T, () => {});
      run(1.2);
      villa.S.target = null;
      villa.S.zone = it.locus.zone;
      run(0.3);
    },
    [i, fromView]
  );
  await page.evaluate(() => {
    document.getElementById('palace').hidden = true;
    window.T += 40;
    window.real = true;
    villa.rig.dirty = true;
    villa.draw(window.T, 0.04);
    window.real = false;
  });
  const id = await page.evaluate(
    i =>
      villa.palace.P.items[i].locus.id +
      ' ' +
      villa.palace.P.items[i].locus.surface +
      ' ' +
      villa.palace.P.items[i].token +
      (villa.engine.palace.children[i].visible ? '' : ' (бирка скрыта)'),
    i
  );
  await page.screenshot({ path: `${dir}/${String(i + 1).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 78 });
  fs.writeFileSync(`${dir}/${String(i + 1).padStart(2, '0')}.txt`, id);
  await page.evaluate(() => {
    document.getElementById('palace').hidden = false;
  });
}
console.log(bad.length ? 'ошибки: ' + bad.join('; ') : 'ошибок нет', n);
await browser.close();

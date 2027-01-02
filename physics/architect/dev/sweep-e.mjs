// Сценарии браузера проверки E: чего не хватало T06 и T14. Запуск из корня: node dev/sweep-E.mjs
import { chromium } from 'playwright-core';
import { testSite } from './site.mjs';
import path from 'node:path';
import assert from 'node:assert/strict';
const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  }),
  file = await testSite();
let bad = 0;
const open = async () => {
  const p = await (await b.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
  p.errors = [];
  p.on('pageerror', e => p.errors.push(e.message));
  await p.goto(file);
  await p.waitForSelector('[data-scenario]');
  await p.click('[data-scenario=orbit]');
  await p.waitForFunction(
    () => architect.app.frame && !architect.app.frame.empty && !document.querySelector('#work').hidden
  );
  return p;
};
const F = (p, f) =>
    p.evaluate(`(async () => { await architect.app.client.ask('batch.plan'); return (${f})(architect.app.frame); })()`),
  hash = p => p.evaluate(async () => (await architect.ask('hash')).hash);
const check = async (name, f) => {
  try {
    await f();
    console.log('✓ ' + name);
  } catch (e) {
    bad++;
    console.log('✗ ' + name + '\n  ' + e.message.slice(0, 600));
  }
};
await check(
  'T06 черновик тела открыт: ввод числа, закрытие панели и выбор другого тела не сбивают инструмент и не трогают мир',
  async () => {
    const p = await open(),
      h = await hash(p);
    await p.keyboard.press('n');
    await p.waitForSelector('#draft:not([hidden])');
    const box = p.locator('#draft input').first();
    await box.click();
    for (const k of ['Space', 'Delete', 'Period', 'KeyN']) await p.keyboard.press(k);
    assert.equal(await hash(p), h, 'клавиши во время ввода изменили мир');
    assert.equal(await F(p, '(f) => f.running'), false);
    await p.click('.bodies button >> nth=1');
    assert.ok(await p.locator('#draft:not([hidden])').count(), 'выбор тела закрыл инструмент');
    assert.equal(await p.evaluate(() => architect.app.selected), 'b0002');
    assert.equal(await hash(p), h);
    assert.deepEqual(p.errors, []);
  }
);
await check('T06 вкладка и слой сохраняются, когда окно открыли и закрыли, а затем выбрали тело', async () => {
  const p = await open();
  await p.click('[data-tab=table]');
  await p.click('[data-layer=grid]');
  const on = () =>
      p.evaluate(() => [
        document.querySelector('[data-tab=table]').getAttribute('aria-selected'),
        architect.app.layers.grid,
      ]),
    a = await on(),
    h = await hash(p);
  await p.click('#series');
  await p.waitForSelector('dialog');
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => !document.querySelector('dialog'));
  await p.click('.bodies button >> nth=1');
  assert.deepEqual(await on(), a);
  assert.equal(await hash(p), h);
  assert.deepEqual(p.errors, []);
});
await check(
  'T14 смена качества между тридцатью сбросами и потеря контекста холста: хеш прежний, картинка возвращается',
  async () => {
    const p = await open(),
      h = await hash(p);
    for (let i = 0; i < 30; i++) {
      await p.evaluate(
        q => {
          architect.app.quality.choose(q);
          architect.app.paint();
        },
        ['low', 'medium', 'high'][i % 3]
      );
      await p.click('.brand');
      await p.click('[data-scenario=orbit]');
      await p.waitForFunction(() => !document.querySelector('#work').hidden);
    }
    assert.equal(await hash(p), h);
    const lit = () =>
      p.evaluate(() => {
        const c = document.querySelector('#view'),
          d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i] > 200) n++;
        return n;
      });
    await p.waitForTimeout(300);
    assert.ok((await lit()) > 50);
    // то, что делает браузер при потере контекста 2D: холст очищен, события contextlost и contextrestored
    await p.evaluate(() => {
      const c = document.querySelector('#view');
      c.dispatchEvent(new Event('contextlost', { cancelable: true }));
      c.getContext('2d').reset();
      c.dispatchEvent(new Event('contextrestored'));
    });
    await p.waitForTimeout(600);
    assert.ok((await lit()) > 50, 'после восстановления контекста сцена пуста');
    assert.equal(await hash(p), h);
    assert.deepEqual(p.errors, []);
  }
);
await check(
  'T12 слежение за добавленным на ходу телом: выбрано мышью, удалено — слежение снято, мир идёт',
  async () => {
    const p = await open();
    await p.keyboard.press('Space');
    await p.keyboard.press('n');
    await p.waitForSelector('#draft:not([hidden])');
    const box = await p.locator('#view').boundingBox();
    await p.mouse.click(box.x + box.width * 0.85, box.y + box.height * 0.4);
    await p.click('#draft .primary');
    await p.waitForFunction(() => architect.app.frame.bodies.length === 3);
    if ((await p.evaluate(() => architect.app.selected)) !== 'b0003') await p.click('.bodies button >> nth=2');
    await p.click('#inspector >> text=Следить');
    assert.equal(await p.evaluate(() => architect.app.camera.state.follow), 'b0003');
    await p.click('#inspector .danger');
    await p.click('dialog .primary');
    await p.waitForFunction(
      () => architect.app.frame.bodies.length === 2 && architect.app.camera.state.follow === null
    );
    assert.ok(await F(p, '(f) => f.running'));
    assert.deepEqual(p.errors, []);
  }
);
await b.close();
process.exit(bad ? 1 : 0);

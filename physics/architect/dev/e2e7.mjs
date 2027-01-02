// Сквозные проверки 0.7: вторая сцена, точки, перевод профиля, правка приборов, регуляторы, исследование, поле.
import assert from 'node:assert/strict';

export async function suite7({ open, begin, until, F, hash, check, shot }) {
  const step = (p, n) => p.evaluate(k => architect.ask('step', { n: k }), n),
    close = async p => {
      assert.deepEqual(p.errors, []);
      await p.close();
    };
  await check(
    '§13.1 две ветви рядом: вторая сцена рисует другую ветвь; своя камера первую не трогает; мир прежний',
    async () => {
      const p = await open();
      await begin(p);
      await p.evaluate(() => architect.ask('pairSpeed', { factor: 0.8, inCopy: true, from: 'main', tick: 0 }));
      await step(p, 200);
      await p.evaluate(() => architect.ask('select', { branch: 'main' }));
      await step(p, 200);
      const a = await hash(p);
      await p.selectOption('#beside', 'v01');
      await p.waitForTimeout(500);
      const ink = () =>
        p.evaluate(() => {
          const c = document.querySelector('#view2'),
            d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          let n = 0;
          for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
          return n;
        });
      assert.ok((await ink()) > 2000);
      assert.match(await p.innerText('#note2'), /0,8/);
      await shot(p, 'beside');
      const squeeze = await p.evaluate(() =>
        ['#view', '#view2'].map(q => {
          const c = document.querySelector(q),
            r = c.getBoundingClientRect();
          return c.width / c.height / (r.width / r.height);
        })
      );
      for (const k of squeeze) assert.ok(Math.abs(k - 1) < 0.02, `картинка сжата: ${squeeze}`);
      const cam = () => p.evaluate(() => architect.app.camera.state.theta),
        r = await p.locator('#view2').boundingBox(),
        drag = async () => {
          await p.mouse.move(r.x + 200, r.y + 100);
          await p.mouse.down();
          await p.mouse.move(r.x + 300, r.y + 120, { steps: 4 });
          await p.mouse.up();
        },
        one = await cam();
      await drag();
      const two = await cam();
      assert.notEqual(one, two, 'общая камера');
      await p.click('#sharedCamera');
      await drag();
      assert.equal(await cam(), two, 'своя камера');
      assert.equal(await hash(p), a);
      await p.selectOption('#beside', '');
      await p.waitForTimeout(200);
      assert.ok(!(await p.locator('#view2').isVisible()));
      await close(p);
    }
  );
  await check(
    '§14.4 точка в браузере: сохраняется, открывается после перезагрузки с тем же взглядом, удаляется',
    async () => {
      const p = await open();
      await begin(p, 'binary');
      await step(p, 120);
      await p.evaluate(() => {
        architect.app.selected = 'b0003';
        architect.app.dockTab = 'table';
        architect.app.camera.zoom(0.5);
      });
      const a = await hash(p),
        d = await p.evaluate(() => architect.app.camera.state.distance);
      await p.keyboard.press('e');
      await p.click('[data-export=point]');
      await p.waitForFunction(() => /Точка/.test(architect.app.toast?.message ?? ''));
      await p.reload();
      await p.click('#points button >> nth=0');
      await until(p, '(f) => f && !f.empty');
      await p.waitForTimeout(300);
      assert.equal(await hash(p), a);
      assert.deepEqual(await p.evaluate(() => [architect.app.selected, architect.app.dockTab]), ['b0003', 'table']);
      assert.ok(Math.abs((await p.evaluate(() => architect.app.camera.state.distance)) - d) < 1e-9);
      await p.click('.brand');
      await p.click('#points .icon');
      await p.click('dialog .primary');
      await p.waitForFunction(() => !document.querySelector('#points'));
      await close(p);
    }
  );
  await check(
    '§6.1 перевод профиля на экране: таблица, новый мир в годах, прежний мир не тронут до подтверждения',
    async () => {
      const p = await open();
      await begin(p);
      await step(p, 50);
      const a = await hash(p);
      await p.click('#translate');
      await p.waitForSelector('dialog table');
      assert.match(await p.innerText('dialog'), /0,15915/);
      assert.equal(await hash(p), a);
      await shot(p, 'translate');
      await p.click('dialog .primary');
      await until(p, "(f) => f.profile === 'planetary.v1' && f.tick === f.rootTick && f.tick > 0");
      assert.match(await p.innerText('#pair'), /0,9995 г\./);
      await close(p);
    }
  );
  await check('§10.1 прибор: настройка из списка, неисправность видна', async () => {
    const p = await open();
    await begin(p, 'merger');
    await p.click('.tools-list .plain >> nth=0');
    await p.fill('dialog input >> nth=2', '2');
    await p.check('dialog input[type=checkbox]');
    await p.click('dialog .primary');
    await until(p, '(f) => f.instruments[0].broken === true && f.instruments[0].gain === 2');
    await p.waitForSelector('.tools-list >> text=неисправен');
    await close(p);
  });
  await check('§13.2 регулятор рядом с числом меняет закон; §7.4 доли: итог показан до подтверждения', async () => {
    const p = await open();
    await begin(p);
    await p.evaluate(() => {
      const e = document.querySelector('input[aria-label="Гравитационная постоянная: регулятор"]');
      e.value = '0.75';
      e.dispatchEvent(new Event('input'));
      e.dispatchEvent(new Event('change'));
    });
    await until(p, '(f) => f.params.G > 2');
    await close(p);
    const q = await open();
    await begin(q, 'lambda');
    const box = q.locator('#laws .law', { hasText: 'Доля вещества' }).locator('input[type=text]');
    await box.fill('0,5');
    assert.match(await q.innerText('#laws'), /ΩΛ = 0,5/);
    await box.press('Enter');
    await q.waitForSelector('dialog >> text=ΩΛ');
    assert.equal(await F(q, f => f.params.omegaM), 0.8);
    await q.click('dialog .primary');
    await until(q, '(f) => f.params.omegaM === 0.5');
    await close(q);
  });
  await check(
    '§11.1 «Исследование» ведёт к ролям; §13.3 поле и линзы — только картинка; преемник предлагается',
    async () => {
      const p = await open();
      await p.click('#research');
      await p.click('[data-research=researcher]');
      await until(p, "(f) => f && !f.empty && f.role === 'researcher'");
      await close(p);
      const q = await open();
      await begin(q, 'merger');
      const a = await hash(q);
      await q.click('[data-layer=field]');
      await shot(q, 'field');
      assert.equal(await hash(q), a);
      await q.evaluate(() => {
        architect.app.selected = 'b0002';
      });
      await q.keyboard.press('f');
      await q.evaluate(() => architect.ask('until', { kinds: ['compact.merged'] }));
      await until(q, "(f) => !f.running && f.events.some((e) => e.kind === 'compact.merged')", 30000);
      await q.waitForSelector('#heir:visible');
      assert.equal(await q.evaluate(() => architect.app.camera.state.follow), null);
      await q.click('#heir');
      assert.ok(await q.evaluate(() => architect.app.camera.state.follow));
      await close(q);
    }
  );
  await check(
    '§11.4 «Соберите двойную звезду»: без решения игрока пара падает, со скоростью 1 — держится',
    async () => {
      const p = await open();
      await begin(p, 'binarystart');
      await p.evaluate(() => architect.ask('until', { kinds: ['task.done', 'task.failed'] }));
      await until(p, "(f) => f.tasks[0].status !== 'active'", 30000);
      assert.equal(await F(p, f => f.tasks[0].status), 'failed');
      await p.evaluate(() => architect.ask('seek', { tick: 0 }));
      await p.waitForSelector('#factor:visible');
      await p.fill('#factor', '1');
      await p.click('#copyFactor');
      await until(p, "(f) => f.branch !== 'main'");
      await p.evaluate(() => architect.ask('until', { kinds: ['task.done', 'task.failed'] }));
      await until(p, "(f) => f.tasks[0].status !== 'active'", 60000);
      assert.equal(await F(p, f => f.tasks[0].status), 'done');
      await close(p);
    }
  );
  await check('§11.4 конструктор: прицельное расстояние и газ галактик перестраивают начало', async () => {
    const p = await open();
    await p.click('#construct');
    await p.click('[data-base=galaxies]');
    await p.click('[data-step-tab="3"]');
    const x = p.locator('dialog .field', { hasText: 'Прицельное расстояние' }).locator('input');
    await x.fill('5');
    await x.press('Enter');
    await p.waitForSelector('dialog >> text=Прицельное расстояние: 1,5 → 5');
    await p.click('#buildWorld');
    await until(p, "(f) => f && !f.empty && f.profile === 'galactic.v1'");
    assert.equal(await F(p, f => f.bodies[1].x[1] - f.bodies[0].x[1]), 5);
    await close(p);
  });
  await check('§12.1 длинная хроника: в кадре последние события, остальное — по кнопке', async () => {
    const p = await open();
    await begin(p, 'lastlight');
    await step(p, 12000);
    const n = await F(p, f => [f.eventCount, f.events.length]);
    await p.click('[data-tab=log]');
    if (n[0] > n[1]) {
      await p.click('.journal >> text=Показать все');
      await p.waitForSelector('.journal >> text=Показана вся хроника');
    } else throw new Error(`событий мало: ${n}`);
    await shot(p, 'log');
    await close(p);
  });
}

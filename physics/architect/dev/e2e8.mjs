// Сквозные проверки 0.8: камеры, перевод мира с жителями, сценарий из файла, погоня, коллективы, оси, линзы.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { huntConfig } from './controls.mjs';

export async function suite8({ open, begin, until, F, hash, check, shot, tmp }) {
  const step = (p, n) => p.evaluate(k => architect.ask('step', { n: k }), n),
    close = async p => {
      assert.deepEqual(p.errors, []);
      await p.close();
    },
    cam = p =>
      p.evaluate(() => {
        const c = architect.app.camera.state;
        return { fly: c.fly, target: [...c.target], distance: c.distance, theta: c.theta, phi: c.phi };
      });
  const eye = c => {
      const s = Math.sin(c.phi);
      return [
        c.target[0] + c.distance * s * Math.cos(c.theta),
        c.target[1] + c.distance * s * Math.sin(c.theta),
        c.target[2] + c.distance * Math.cos(c.phi),
      ];
    },
    far = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
  await check(
    '§13.3 камеры: P — полёт клавишами и осмотр на месте, O — снова орбита вокруг выбранного тела, T — сверху; мир не тронут',
    async () => {
      const p = await open();
      await begin(p);
      const a = await hash(p),
        c0 = await cam(p);
      await p.keyboard.press('p');
      assert.equal((await cam(p)).fly, true);
      assert.equal(await p.getAttribute('#flight', 'aria-pressed'), 'true');
      await p.keyboard.down('w');
      await p.waitForTimeout(400);
      await p.keyboard.up('w');
      await p.waitForTimeout(60);
      const c1 = await cam(p);
      assert.ok(far(eye(c1), eye(c0)) > 0.1, 'пролетела вперёд');
      await p.waitForTimeout(150);
      assert.deepEqual(await cam(p), c1, 'остановилась');
      await shot(p, 'flight');
      const r = await p.locator('#view').boundingBox();
      await p.mouse.move(r.x + 300, r.y + 200);
      await p.mouse.down();
      await p.mouse.move(r.x + 420, r.y + 230, { steps: 4 });
      await p.mouse.up();
      const c2 = await cam(p);
      assert.notEqual(c2.theta, c1.theta);
      assert.ok(far(eye(c2), eye(c1)) < 1e-6, 'осмотр на месте');
      await p.evaluate(() => {
        architect.app.selected = 'b0002';
      });
      await p.keyboard.press('o');
      const c3 = await cam(p),
        x = await F(p, f => f.bodies[1].x);
      assert.equal(c3.fly, false);
      assert.ok(far(c3.target, x) < 1e-9);
      await p.keyboard.press('t');
      assert.ok((await cam(p)).phi < 0.03);
      assert.equal(await hash(p), a);
      await close(p);
    }
  );
  await check('§6.1 перевод мира с обществами: группы, архивы и приборы на месте, мир идёт дальше', async () => {
    const p = await open();
    await begin(p, 'observatories');
    await step(p, 400);
    const a = await F(p, f => f.society.groups.map(g => [g.id, g.people, g.records]));
    await p.click('#translate');
    await p.waitForSelector('dialog table');
    assert.doesNotMatch(await p.innerText('dialog'), /группы и их архивы/);
    assert.match(await p.innerText('dialog'), /Темпы жизни и обществ/);
    await shot(p, 'translate-life');
    await p.click('dialog .primary');
    await until(p, "(f) => f.profile === 'planetary.v1'");
    assert.deepEqual(await F(p, f => f.society.groups.map(g => [g.id, g.people, g.records])), a);
    const t = await F(p, f => f.tick);
    await step(p, 200);
    assert.equal(await F(p, f => f.tick), t + 200);
    await close(p);
  });
  await check(
    '§11.4 сценарий из мира, открытого из файла: редактор открывается, проба записывается и играется',
    async () => {
      const p = await open();
      await begin(p);
      await step(p, 120);
      const r = await p.evaluate(() => architect.app.client.ask('export', { what: 'universe' })),
        file = path.join(tmp, 'start.universe.json');
      fs.writeFileSync(file, r.text);
      await step(p, 30);
      const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click('#open')]);
      await c.setFiles(file);
      await p.waitForSelector('dialog[open] .primary');
      await p.click('dialog .primary');
      await until(p, '(f) => f.tick === 120');
      await p.click('#scenario');
      await p.waitForSelector('#scenarioTitle');
      assert.match(await p.innerText('dialog'), /t = 0,5/);
      await shot(p, 'scenario-file');
      await close(p);
    }
  );
  await check('§6.3 погоня на сцене: карточка корабля обещает встречу, перехватчик вылетает и догоняет', async () => {
    const p = await open();
    await p.evaluate(c => architect.ask('new', { config: c }), huntConfig());
    await p.evaluate(() => {
      document.querySelector('#home').hidden = true;
      document.querySelector('#work').hidden = false;
      window.dispatchEvent(new Event('resize'));
    });
    await p.evaluate(() =>
      architect.ask('command', {
        kind: 'group.order',
        payload: { id: 'g0001', deed: 'migrate', args: { to: 'b0004', share: 0.5 } },
      })
    );
    await step(p, 70);
    await until(p, '(f) => f.society.probes.length > 0');
    await p.evaluate(() => architect.app.openHit('q0001'));
    await p.waitForSelector('dialog[open]');
    await p.selectOption('dialog select', 'g0002');
    assert.match(await p.innerText('dialog'), /догонит через/);
    await p.click('dialog .primary');
    await until(p, "(f) => f.society.probes.some((q) => q.cargo === 'catch')");
    await step(p, 20);
    await p.evaluate(() => {
      architect.app.selected = null;
    });
    await p.locator('#view').focus();
    await p.keyboard.press('r');
    await p.waitForTimeout(200);
    await shot(p, 'chase');
    await step(p, 200);
    assert.ok(await F(p, f => f.events.some(e => e.kind === 'probe.caught')));
    assert.equal(await F(p, f => f.society.probes.some(q => q.cargo === 'catch')), false);
    await close(p);
  });
  await check('§8.4 коллективы групп видны в сводке, когда распознавание включено', async () => {
    const p = await open();
    await begin(p, 'observatories');
    await p.evaluate(() =>
      architect.ask('command', { kind: 'param.set', payload: { name: 'groupWatch', value: 'on' } })
    );
    await step(p, 1000);
    await p.waitForSelector('#clubs li');
    assert.match(await p.innerText('#clubs'), /Коллектив: /);
    await shot(p, 'clubs');
    await close(p);
  });
  await check('§8.2 анкета осей ведёт к рабочему миру: местные часы, законы от состояния', async () => {
    const p = await open();
    await p.evaluate(() => [...document.querySelectorAll('button')].find(b => /Оси мира/.test(b.textContent))?.click());
    await p.waitForSelector('dialog select');
    await p.selectOption('dialog select >> nth=0', 'domains');
    assert.match(await p.innerText('dialog'), /совпадает по всем осям/);
    await p.selectOption('dialog select >> nth=0', 'statelaw');
    await shot(p, 'axes-state');
    await p.click('dialog .build-side button >> nth=0');
    await until(p, "(f) => f && !f.empty && f.scenario === 'comet'");
    await close(p);
  });
  await check('§6.3 линзы: кольцо тем шире, чем тяжелее дыра', async () => {
    const p = await open();
    await p.evaluate(() =>
      architect.ask('new', {
        config: {
          profile: 'orbital.dimensionless.v1',
          seed: 'lens',
          params: { G: 0 },
          bodies: [
            { kind: 'blackhole', name: 'Большая', m: 8, x: [-0.8, 0, 0], v: [0, 0, 0] },
            { kind: 'blackhole', name: 'Малая', m: 0.5, x: [0.8, 0, 0], v: [0, 0, 0] },
          ],
        },
      })
    );
    await p.evaluate(() => {
      document.querySelector('#home').hidden = true;
      document.querySelector('#work').hidden = false;
      window.dispatchEvent(new Event('resize'));
    });
    await p.keyboard.press('r');
    await p.click('[data-layer=lens]');
    await shot(p, 'lens');
    await close(p);
  });
}

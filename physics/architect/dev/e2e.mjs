// Сквозная проверка готовой страницы в браузере. Итог — docs/e2e.json, по нему строится docs/status.md.
// CHROME=путь или FIREFOX=путь; SHOTS=папка — снимки экрана.
import { chromium, firefox } from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { isAlien, pageHash, ROOT, testSite } from './site.mjs';
import { suite5 } from './e2e5.mjs';
import { suite6 } from './e2e6.mjs';
import { suite7 } from './e2e7.mjs';
import { suite8 } from './e2e8.mjs';
import { spawnSync } from 'node:child_process';
const file = await testSite();
const useFox = !!process.env.FIREFOX;
const b = useFox
  ? await firefox.launch({ executablePath: process.env.FIREFOX })
  : await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const environment = {
  node: process.version,
  platform: `${os.platform()} ${os.release()}`,
  openMode: 'по HTTP, модули из src/ без сборки',
};
const checks = [],
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'architect-'));
const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, acceptDownloads: true });
const shot = (p, n) => (process.env.SHOTS ? p.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }) : null);

async function open(opts = {}) {
  const c = opts.fresh
    ? await b.newContext({ viewport: opts.viewport ?? { width: 1366, height: 768 }, ...opts.context })
    : ctx;
  const p = await c.newPage();
  p.errors = [];
  p.requests = [];
  p.on('pageerror', e => p.errors.push(e.message));
  p.on('console', m => {
    if (m.type() === 'error') p.errors.push(m.text());
  });
  p.on('request', r => {
    if (isAlien(r.url(), file)) p.requests.push(r.url());
  });
  if (opts.init) await p.addInitScript(opts.init);
  await p.goto(opts.at ?? file);
  await p.waitForSelector('[data-scenario]');
  return p;
}
// кадр приходит следом за ответом: лишний запрос гарантирует, что кадры всех прежних запросов уже здесь
const F = (p, f = x => x) =>
  p.evaluate(`(async () => { await architect.app.client.ask('batch.plan'); return (${f})(architect.app.frame); })()`);
const until = (p, f, ms = 15000) => p.waitForFunction(`(${f})(architect.app.frame)`, null, { timeout: ms });
const hash = p => p.evaluate(async () => (await architect.ask('hash')).hash);
const begin = async (p, k = 'orbit') => {
  await p.click(`[data-scenario=${k}]`);
  await p.waitForFunction(
    () => architect.app.frame && !architect.app.frame.empty && !document.querySelector('#work').hidden
  );
};
async function check(name, f) {
  if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) return;
  try {
    await f();
    checks.push({ name, ok: true });
    console.log('✓ ' + name);
  } catch (e) {
    checks.push({ name, ok: false, error: String(e.message).slice(0, 400) });
    console.log('✗ ' + name + '\n  ' + e.message);
  }
}

await check('T01 открывается на своих файлах, без чужих адресов; рабочий поток запущен', async () => {
  const p = await open();
  await begin(p);
  assert.equal(await p.evaluate(() => architect.app.mode), 'worker');
  assert.deepEqual(p.requests, []);
  assert.deepEqual(p.errors, []);
  await p.close();
});
await check('T01 автономный файл (npm run single) открывается с диска двойным щелчком', async () => {
  const made = spawnSync(process.execPath, ['build.mjs'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(made.status, 0, made.stderr);
  const p = await open({ at: 'file://' + path.join(ROOT, 'dist/architect.html') });
  await begin(p);
  assert.equal(await p.evaluate(() => architect.app.mode), 'worker');
  assert.deepEqual(p.requests, []);
  assert.deepEqual(p.errors, []);
  await p.close();
  const q = await ctx.newPage(); // сама страница с диска модулей не получит и обязана сказать об этом
  await q.goto('file://' + path.join(ROOT, 'index.html'));
  assert.match(await q.innerText('#home'), /http\.server/);
  await q.close();
});
await check('T01 без WebGL и без рабочего потока: считает в основном, сцена рисуется', async () => {
  const p = await open({
    init: () => {
      window.Worker = class {
        constructor() {
          throw new Error('нет потоков');
        }
      };
      const g = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (k, ...a) {
        return /webgl/.test(k) ? null : g.call(this, k, ...a);
      };
    },
  });
  await begin(p);
  assert.equal(await p.evaluate(() => architect.app.mode), 'main');
  await p.keyboard.press('Space');
  await until(p, '(f) => f.tick > 100');
  await p.keyboard.press('Space');
  assert.ok(
    await p.evaluate(() => {
      const c = document.querySelector('#view'),
        d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] > 200) n++;
      return n > 200;
    }),
    'на сцене нет звезды'
  );
  await p.close();
});
const jump = async (p, kinds, ms = 30000) => {
  await p.evaluate(k => architect.ask('until', { kinds: k }), kinds);
  await until(p, '(f) => !f.running', ms);
  return F(p, f => f.notice?.event ?? null);
};
await check(
  'T25 самозарождение на экране: условия, событие, линии, родословная, график; причина — в карточке',
  async () => {
    const p = await open();
    await begin(p, 'genesis');
    await p.waitForSelector('#living');
    assert.match(await p.innerText('#living'), /Жизни нет/);
    await shot(p, 'genesis-start');
    const e = await jump(p, ['life.origin']);
    assert.equal(e.kind, 'life.origin');
    assert.match(await p.innerText('#notice'), /Возникла жизнь/);
    await p.click('#notice button');
    await p.waitForSelector('.card-pane .facts');
    assert.match(await p.innerText('.card-pane'), /Темп/);
    await p.click('[data-tab=chart]');
    await p.evaluate(() => architect.ask('step', { n: 4800 }));
    await until(p, '(f) => f.t > 20');
    await p.waitForFunction(() => /светоядные/.test(document.querySelector('#living').innerText));
    assert.ok(
      await p.evaluate(() => {
        const r = document.querySelector('#right');
        return r.scrollWidth <= r.clientWidth;
      }),
      'правая панель шире своего места'
    );
    await shot(p, 'genesis-later');
    await p.click('[data-act=tree]');
    assert.ok((await p.locator('dialog svg.tree line').count()) > 0);
    await shot(p, 'genesis-tree');
    await p.keyboard.press('Escape');
    await p.click('[data-act=implant]');
    await p.click('dialog .primary');
    await until(p, "(f) => f.events.some((x) => x.kind === 'life.implanted')");
    assert.equal(await F(p, f => f.tasks[0].status), 'done');
    assert.deepEqual(p.errors, []);
    await p.close();
  }
);
await check('T26 разделённый разум на экране: соединить, записать, разделить; критерии по названиям', async () => {
  const p = await open();
  await begin(p, 'splitmind');
  await p.waitForSelector('#minds .group');
  assert.equal(await p.locator('#minds .group').count(), 2);
  await p.evaluate(() => architect.ask('stops', { on: false }));
  const bond = async v => {
    await p.click('#minds [data-act=bond]');
    await p.selectOption('dialog select >> nth=0', 'c0003');
    await p.selectOption('dialog select >> nth=1', 'c0004');
    await p.fill('dialog input', v);
    await p.click('dialog .primary');
    await p.waitForFunction(() => !document.querySelector('dialog'));
  };
  await bond('1');
  await p.evaluate(() => architect.ask('step', { n: 200 }));
  await p.waitForFunction(() => document.querySelectorAll('#minds .group').length === 1);
  await p.click('#minds button:has-text("Запись")');
  await p.fill('dialog input[type=text]', 'Общий закат');
  await p.click('dialog .primary');
  await p.waitForFunction(() => !document.querySelector('dialog'));
  await shot(p, 'mind-one');
  await bond('0');
  await p.evaluate(() => architect.ask('step', { n: 200 }));
  await until(p, "(f) => f.tasks[0].status === 'done'");
  const t = await p.innerText('#minds');
  for (const w of ['непрерывность носителей', 'непрерывность процесса', 'непрерывность памяти'])
    assert.ok(t.includes(w), w);
  await shot(p, 'mind-two');
  assert.deepEqual(p.errors, []);
  await p.close();
});
await check(
  'T27 две обсерватории: архив глазами группы, просьба, обрыв канала в копии меняет судьбу колонии',
  async () => {
    const p = await open();
    await begin(p, 'observatories');
    await p.waitForSelector('#groups .group');
    await p.evaluate(() => architect.ask('stops', { on: false }));
    const main = await F(p, f => f.branch);
    await p.evaluate(() =>
      architect.ask('fork', {
        from: 'main',
        tick: 0,
        name: 'Без канала',
        commands: [{ kind: 'group.link', payload: { a: 'g0001', b: 'g0002', on: false } }],
      })
    );
    for (const b of ['v01', main]) {
      await p.evaluate(k => architect.ask('select', { branch: k }), b);
      await p.evaluate(() => architect.ask('step', { n: 720 }));
    }
    const fate = async b => {
      await p.evaluate(k => architect.ask('select', { branch: k }), b);
      await p.waitForFunction(k => architect.app.frame.branch === k, b);
      return F(p, f => f.events.find(e => e.kind === 'front.hit' && e.participants[0] === 'g0002').facts);
    };
    assert.equal((await fate('v01')).sheltered, false);
    assert.equal((await fate(main)).sheltered, true);
    assert.equal(await F(p, f => f.tasks[0].status), 'done');
    await shot(p, 'observatories');
    await p.click('[data-act^=archive]');
    await p.waitForSelector('dialog table');
    assert.match(await p.innerText('dialog'), /вспышка/);
    assert.match(await p.innerText('dialog'), /из передачи, измерила Ближняя обсерватория/);
    await shot(p, 'archive');
    await p.keyboard.press('Escape');
    await p.click('[data-act^=order]');
    await p.click('dialog .primary');
    await until(p, "(f) => f.events.some((e) => e.kind === 'group.ordered')");
    await p.click('[data-tab=log]');
    await p.selectOption('.journal select >> nth=0', 'society');
    assert.match(await p.innerText('.journal'), /просят: наблюдать/);
    assert.deepEqual(p.errors, []);
    await p.close();
  }
);
await check('§12.3 серия опытов: план, ход, пауза, интервалы, CSV; мир на экране не тронут', async () => {
  const p = await open();
  await begin(p, 'genesis');
  const a = await hash(p);
  await p.click('#series');
  await p.waitForSelector('dialog select');
  await shot(p, 'series-plan');
  await p.fill('dialog input[type=text] >> nth=0', '0; 1');
  await p.fill('dialog input[type=text] >> nth=1', '8');
  await p.fill('dialog input[type=text] >> nth=2', '6');
  await p.click('dialog .row.end .primary');
  await until(p, '(f) => f.batch?.finished', 60000);
  await p.waitForFunction(() => /не наблюдалось до 6/.test(document.querySelector('dialog')?.innerText));
  const s = await F(p, f => f.batch.summary);
  assert.equal(s[0].hits, 0);
  assert.ok(s[1].hits >= 7);
  await shot(p, 'series-done');
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('dialog button:text-is("Таблица CSV")')]);
  const text = fs.readFileSync(await d.path(), 'utf8');
  assert.equal(text.trim().split('\r\n').length, 17);
  assert.equal(await hash(p), a);
  assert.deepEqual(p.errors, []);
  await p.close();
});
await check('§11.4 последний свет: корабли и передачи на сцене, вывоз соседей, задание выполнено', async () => {
  const p = await open();
  await begin(p, 'lastlight');
  await p.evaluate(() => architect.ask('stops', { on: false }));
  await p.evaluate(() => architect.ask('step', { n: 120 }));
  await p.waitForSelector('#groups [data-act=orderg0001]');
  await p.click('[data-act=orderg0001]');
  await p.selectOption('dialog select >> nth=0', 'migrate');
  await p.selectOption('dialog label:has-text("Кого") select', 'g0002');
  await shot(p, 'order');
  await p.click('dialog .primary');
  await p.evaluate(() => architect.ask('step', { n: 300 }));
  await p.waitForTimeout(300);
  assert.ok(await F(p, f => f.society.probes.length > 0));
  await shot(p, 'lastlight');
  await p.evaluate(() => architect.ask('step', { n: 4500 }));
  await until(p, "(f) => f.tasks[0].status !== 'active'", 30000);
  assert.equal(await F(p, f => f.tasks[0].status), 'done');
  await shot(p, 'lastlight-end');
  assert.deepEqual(p.errors, []);
  await p.close();
});
await check('T02 под приветствием и на паузе мир стоит: 600 кадров с вращением камеры', async () => {
  const p = await open();
  assert.equal(await F(p, f => f === null || !!f.empty), true);
  await begin(p);
  const a = await hash(p),
    q = await F(p, f => JSON.stringify([f.tick, f.bodies, f.tasks, f.eventCount]));
  await p.evaluate(
    () =>
      new Promise(ok => {
        let n = 0;
        const go = () => {
          architect.app.camera.rotate(3, 1);
          if (++n < 600) requestAnimationFrame(go);
          else ok();
        };
        go();
      })
  );
  assert.equal(await hash(p), a);
  assert.equal(await F(p, f => JSON.stringify([f.tick, f.bodies, f.tasks, f.eventCount])), q);
  await p.close();
});
await check('T06 ввод числа не запускает клавиши; запятая принимается; инструменты независимы', async () => {
  const p = await open();
  await begin(p);
  await p.click('.bodies button >> nth=1');
  const m = p.locator('#inspector input').nth(1);
  await m.fill('');
  await m.pressSequentially('0,002');
  await p.keyboard.press('Delete');
  await p.keyboard.press('Enter');
  await until(p, '(f) => f.bodies[1].m === 0.002');
  assert.equal(await F(p, f => f.bodies.length), 2);
  await m.fill('абв');
  await p.keyboard.press('Enter');
  assert.equal(await m.getAttribute('aria-invalid'), 'true');
  assert.equal(await F(p, f => f.bodies[1].m), 0.002);
  await m.press('Escape');
  await p.click('[data-tab=table]');
  await p.click('[data-layer=grid]');
  assert.equal(await p.evaluate(() => architect.app.selected), 'b0002');
  assert.equal(await p.getAttribute('[data-tab=table]', 'aria-selected'), 'true');
  assert.deepEqual(p.errors, []);
  await p.close();
});
let saved = null;
await check('T10 сквозной опыт §11.2: круг, ×0,8, ×1,5, сравнение', async () => {
  const p = await open();
  await begin(p);
  await p.selectOption('.transport select', '16');
  await p.click('[data-step=circle]');
  await until(p, "(f) => f.tasks[0].status === 'done'");
  assert.equal(await F(p, f => f.tick), 3015);
  await p.click('[data-step=ellipse]');
  await until(p, '(f) => f.branches.length === 2 && f.tick > 1200');
  await p.click('#play');
  const e = await F(p, f => ({ ...f.orbit, done: f.tasks[0].status }));
  assert.ok(Math.abs(e.e - 0.36) < 1e-3, `e = ${e.e}`);
  assert.ok(Math.abs(e.periapsis - 0.47059) < 1e-4);
  assert.equal(e.done, 'active');
  await p.click('[data-step=escape]');
  await until(p, '(f) => f.branches.length === 3 && f.tick > 1200');
  await p.click('#play');
  const x = await F(p, f => f.orbit);
  assert.equal(x.bound, false);
  assert.ok(x.energy > 0);
  await p.click('[data-step=compare]');
  await p.waitForSelector('table.data tbody tr:nth-child(3)');
  await shot(p, 'compare');
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#save')]);
  saved = path.join(tmp, 'opyt.experiment.json');
  await d.saveAs(saved);
  assert.deepEqual(p.errors, []);
  await p.close();
});
await check('T11 файл открывается в новом браузере, повтор сходится', async () => {
  const p = await open({ fresh: true });
  const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click('#home >> text=Открыть файл')]);
  await c.setFiles(saved);
  await p.waitForSelector('dialog[open] td.good');
  assert.equal(await p.locator('dialog td.good').count(), 3);
  await shot(p, 'import');
  await p.click('dialog .primary');
  await until(p, '(f) => f && f.branches?.length === 3');
  await p.locator('.steps li.done').nth(5).waitFor();
  await p.close();
});
await check('T05 испорченный файл отвергнут, открытый мир на месте', async () => {
  const p = await open();
  await begin(p);
  const a = await hash(p);
  const bad = path.join(tmp, 'bad.json');
  fs.writeFileSync(bad, fs.readFileSync(saved, 'utf8').replace('"tick":3015', '"tick":3016'));
  const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click('#open')]);
  await c.setFiles(bad);
  await p.waitForSelector('dialog .diags .error');
  await p.keyboard.press('Escape');
  assert.equal(await hash(p), a);
  await p.close();
});
await check('T12 тело добавляется и удаляется на ходу; слежение за исчезнувшим телом', async () => {
  const p = await open();
  await begin(p, 'binary');
  await p.evaluate(() => architect.ask('stops', { on: false }));
  await p.keyboard.press('Space');
  await p.keyboard.press('n');
  await p.waitForSelector('#draft:not([hidden])');
  assert.equal(await F(p, f => f.bodies.length), 3);
  const box = await p.locator('#view').boundingBox();
  await p.mouse.click(box.x + box.width * 0.82, box.y + box.height * 0.5);
  await shot(p, 'draft');
  await p.click('#draft .primary');
  await until(p, '(f) => f.bodies.length === 4');
  await p.locator('#left .filters + .bodies button').nth(3).click();
  assert.equal(await p.evaluate(() => architect.app.selected), 'b0004');
  await p.click('#inspector >> text=Следить');
  await p.click('#inspector .danger');
  await p.click('dialog .primary');
  await until(p, '(f) => f.bodies.length === 3');
  await p.waitForFunction(() => architect.app.camera.state.follow === null);
  assert.ok(await F(p, f => f.running));
  assert.deepEqual(p.errors, []);
  await p.close();
});
await check('T14 тридцать сбросов: нет лишних узлов и слушателей, хеш начала тот же', async () => {
  const p = await open();
  await begin(p);
  const a = await hash(p);
  const count = () =>
    p.evaluate(() => [document.querySelectorAll('*').length, architect.app.listeners.size, architect.app.series.size]);
  await p.waitForTimeout(400);
  const before = await count();
  for (let i = 0; i < 30; i++) {
    await p.click('.brand');
    await p.click('[data-scenario=orbit]');
    await until(p, "(f) => f.tick === 0 && !document.querySelector('#work').hidden");
    await p.keyboard.press('Period');
    await until(p, '(f) => f.tick === 1');
  }
  await p.click('.brand');
  await p.click('[data-scenario=orbit]');
  await until(p, '(f) => f.tick === 0');
  await p.waitForTimeout(400);
  assert.equal(await hash(p), a);
  const after = await count();
  assert.ok(Math.abs(after[0] - before[0]) < 40, `${before} → ${after}`);
  assert.equal(after[1], before[1]);
  assert.equal(after[2], 1);
  await p.click('.brand');
  await p.keyboard.press('Space');
  await p.waitForTimeout(200);
  assert.equal(await F(p, f => f.tick), 0, 'клавиша сдвинула мир под главным экраном');
  await p.close();
});
await check('автосохранение переживает перезагрузку страницы', async () => {
  const p = await open({ fresh: true });
  await begin(p);
  await p.keyboard.press('Period');
  await until(p, '(f) => f.tick === 1');
  await p.click('.brand');
  await p.click('[data-scenario=binary]');
  await until(p, "(f) => f.scenario === 'binary'");
  await p.reload();
  await p.click('.slots button');
  await until(p, "(f) => f && f.scenario === 'orbit' && f.tick === 1");
  await p.close();
});
await check('просмотр прошлого и правка в нём создают ветвь; отмена — тоже ветвь', async () => {
  const p = await open();
  await begin(p);
  await p.evaluate(() => architect.ask('step', { n: 1000 }));
  await p.evaluate(() => architect.ask('seek', { tick: 500 }));
  await until(p, '(f) => f.past && f.tick === 500');
  await p.fill('#factor', '0,9');
  await p.click('#pair button:last-child');
  await until(p, '(f) => f.branches.length === 2 && f.branches[1].forkTick === 500 && !f.past');
  await p.click('#stage', { position: { x: 30, y: 60 } });
  await p.keyboard.press('Control+z');
  await until(p, '(f) => f.branches.length === 3');
  assert.ok(await F(p, f => Math.abs(f.orbit.e) < 1e-3));
  assert.deepEqual(p.errors, []);
  await p.close();
});
const SCENES = [
  'orbit',
  'sandbox',
  'solar',
  'binary',
  'binarystart',
  'comet',
  'current',
  'wormhole',
  'string',
  'nova',
  'collapse',
  'cloud',
  'merger',
  'galaxies',
  'flyby',
  'rotation',
  'cluster',
  'bigbang',
  'starless',
  'steady',
  'cyclic',
  'inflation',
  'lambda',
  'ages',
  'multiverse',
  'branes',
  'quantum',
  'genesis',
  'waste',
  'ladder',
  'lastlight',
  'observatories',
  'question',
  'theseus',
  'splitmind',
  'nested',
  'carriers',
  'trace',
  'hidden',
  'inner',
  'idealism',
  'panpsychism',
  'process',
  'information',
  'emergentism',
  'holography',
  'twolevel',
  'agent',
];
await check('§6, §7 все начала открываются, считаются и рисуются; качество и слои мир не меняют', async () => {
  const p = await open();
  assert.deepEqual(await p.$$eval('[data-scenario]', x => x.map(e => e.dataset.scenario)), SCENES);
  for (const k of SCENES) {
    await begin(p, k);
    await until(p, `(f) => f.scenario === '${k}' && f.tick === 0`);
    await p.evaluate(() => architect.ask('stops', { on: false }));
    await p.keyboard.press('Space');
    await until(p, '(f) => f.tick > 30');
    await p.keyboard.press('Space');
    await until(p, '(f) => !f.running');
    const flat = await F(p, f => !!f.net || !!f.sealed),
      look = async () =>
        (await F(p, f => !!f.sealed)) ? F(p, f => JSON.stringify([f.tick, f.revision, f.eventCount])) : hash(p),
      a = await look(); // закрытая роль хеша не видит
    for (const q of ['low', 'medium', 'high'])
      (await p.evaluate(level => {
        architect.app.quality.choose(level);
        architect.app.paint();
      }, q),
        assert.equal(
          await p.evaluate(
            () =>
              Math.round((document.querySelector('#view').width / document.querySelector('#view').clientWidth) * 100) /
              100
          ),
          1,
          'плотность пикселей не выше плотности экрана'
        ));
    for (const l of await p.$$('#viewtools [data-layer]'))
      if (await l.isVisible()) {
        await l.click();
        await l.click();
      }
    const space = await F(p, f => !!f.cosmos);
    if (space) {
      if (await p.locator('#comoving').isVisible()) {
        await p.click('#comoving');
        await p.click('#comoving');
      }
    } else if (!flat) {
      await p.selectOption('#origin', 'center');
      await p.waitForTimeout(60);
      await p.selectOption('#origin', 'inertial');
    }
    if (!flat)
      for (const d of space ? ['shares', 'masses'] : ['hr', 'rotation', 'pulses', 'masses']) {
        await p.click('[data-tab=diagram]');
        await p.selectOption('select[aria-label=Диаграмма]', d);
      }
    await p.click('[data-tab=chart]');
    if (await p.locator('select[aria-label=Величина]').isVisible())
      for (const m of await p.$$eval('select[aria-label=Величина] option', o => o.map(x => x.value)))
        await p.selectOption('select[aria-label=Величина]', m);
    assert.equal(await look(), a, k);
    assert.equal(await F(p, f => f.halted), null, k);
    assert.deepEqual(p.errors, [], k);
    await p.click('.brand');
  }
  await p.close();
});
await check(
  'T16 «считать до» останавливает на вспышке; карточка объясняет причину; ветвь до события; файл этого такта открывается',
  async () => {
    const p = await open({ fresh: true });
    await begin(p, 'nova');
    await p.selectOption('#until', 'star');
    await until(p, "(f) => !f.running && f.events.some((e) => e.kind === 'star.giant')");
    await p.selectOption('#until', 'star');
    await until(p, "(f) => !f.running && f.events.some((e) => e.kind === 'star.supernova')");
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#save')]),
      f = path.join(tmp, 'nova.json');
    await d.saveAs(f);
    await p.click('[data-tab=log]');
    await p.click('.journal .log button >> text=Сверхновая');
    await p.waitForSelector('.card-pane >> text=исчерпала водород');
    await shot(p, 'card');
    await p.click('.card-pane >> text=Ветвь до события');
    await until(p, "(f) => f.branches.length === 2 && !f.events.some((e) => e.kind === 'star.supernova')");
    const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click('#open')]);
    await c.setFiles(f);
    await p.waitForSelector('dialog[open] td.good');
    await p.click('dialog .primary');
    await until(p, "(f) => f.branches.length === 1 && f.bodies.some((b) => b.kind === 'neutronstar')");
    assert.deepEqual(p.errors, []);
    await p.close();
  }
);
await check('§14 выгрузка: таблицы, отчёт, картинки; всё скачивается и читается', async () => {
  const p = await open();
  await begin(p, 'merger');
  await p.evaluate(() => architect.ask('stops', { on: false }));
  await p.evaluate(() => architect.ask('step', { n: 3600 }));
  const get = async k => {
    await p.click('#exports');
    const [d] = await Promise.all([p.waitForEvent('download'), p.click(`[data-export=${k}]`)]);
    const f = path.join(tmp, d.suggestedFilename());
    await d.saveAs(f);
    return fs.readFileSync(f);
  };
  const csv = (await get('metrics')).toString();
  assert.ok(csv.startsWith('\uFEFFbranch_id,'));
  assert.ok(csv.split('\r\n').length > 50);
  const obs = (await get('observations')).toString().trim().split('\r\n');
  assert.equal(obs.length, 3);
  assert.match((await get('report')).toString(), /Слияние|стали одним телом/);
  assert.match((await get('chartSvg')).toString(), /^<svg[\s\S]*<path/);
  for (const k of ['scene', 'chartPng']) assert.equal((await get(k)).subarray(1, 4).toString(), 'PNG');
  assert.equal(JSON.parse(await get('universe')).format, 'architect.universe');
  assert.deepEqual(p.errors, []);
  await p.close();
});
await check('§14 долгая сверка показывает ход и прерывается', async () => {
  const p = await open({ fresh: true });
  await begin(p, 'solar');
  await p.evaluate(() => architect.ask('stops', { on: false }));
  await p.evaluate(async () => {
    for (let i = 0; i < 8; i++) await architect.ask('step', { n: 25000 });
  });
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#save')]),
    f = path.join(tmp, 'long.json');
  await d.saveAs(f);
  const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click('#open')]);
  await c.setFiles(f);
  await p.click('dialog >> text=Прервать');
  await p.waitForSelector('dialog >> text=не проверен');
  await shot(p, 'long');
  await p.click('dialog .primary');
  await until(p, '(f) => f.tick === 200000');
  assert.deepEqual(p.errors, []);
  await p.close();
});
await check('T19 прибор, задание и свойства тела задаются в окнах', async () => {
  const p = await open();
  await begin(p, 'solar');
  await p.click('#left >> text=Поставить прибор');
  await p.selectOption('dialog select >> nth=0', 'optical');
  await shot(p, 'instrument');
  await p.click('dialog .primary');
  await until(p, '(f) => f.instruments.length === 1');
  await p.click('#left >> text=Выбрать задание');
  await p.selectOption('dialog select >> nth=0', 'pair.bound');
  await shot(p, 'task');
  await p.click('dialog .primary');
  await until(p, "(f) => f.tasks.some((t) => t.status === 'active')");
  await p.click('.bodies button >> text=Марс');
  await p.click('#inspector summary >> text=Климат');
  const a = p
    .locator('#inspector label:has-text("Альбедо") input, #inspector .field:has-text("Альбедо") input')
    .first();
  await a.fill('0,9');
  await p.keyboard.press('Enter');
  await until(p, "(f) => f.bodies.find((b) => b.name === 'Марс').climate.albedo === 0.9");
  await shot(p, 'climate');
  assert.deepEqual(p.errors, []);
  await p.close();
});
await check(
  '§7 несколько тел под курсором: список с расстояниями; спокойный режим и выбор качества сохраняются',
  async () => {
    const p = await open({ fresh: true });
    await begin(p, 'solar');
    await p.evaluate(() => {
      architect.app.camera.zoom(40);
    });
    await p.waitForTimeout(100);
    const box = await p.locator('#view').boundingBox(),
      at = await p.evaluate(() => architect.app.camera.project(architect.app.frame.bodies[0].x));
    await p.mouse.click(box.x + at.x, box.y + at.y);
    await p.waitForSelector('#picker button >> nth=1');
    await shot(p, 'picker');
    await p.click('#picker button >> nth=1');
    assert.ok(await p.evaluate(() => architect.app.selected));
    await p.click('#look');
    await p.selectOption('dialog label:has-text("Качество") select', 'low');
    await p.click('dialog >> text=Спокойный режим');
    await p.keyboard.press('Escape');
    await p.reload();
    await p.waitForSelector('[data-scenario]');
    assert.deepEqual(
      await p.evaluate(() => [architect.app.calm, architect.app.quality.level, architect.app.quality.auto]),
      [true, 'low', false]
    );
    assert.deepEqual(p.errors, []);
    await p.close();
  }
);
await check(
  'T21 область открывается на сцене, правка внутри неё не видна соседней, посылка приходит по каналу',
  async () => {
    const p = await open();
    await begin(p, 'multiverse');
    await p.click('#domains button >> nth=0');
    if (!(await p.locator('#enterDomain').isVisible())) await p.click('#domains button >> nth=0');
    await p.click('#enterDomain');
    await until(p, "(f) => f.domain === 'd1' && f.bodies.length === 2");
    await p.click('.bodies button >> text=Планета');
    await p.locator('#mass').fill('0,01');
    await p.keyboard.press('Enter');
    await until(p, '(f) => f.bodies[1].m === 0.01');
    await p.click('#leave');
    await until(p, '(f) => f.domain === null && f.bodies.length === 0');
    await p.click('[data-send=k1]');
    await p.click('dialog .primary');
    await until(p, '(f) => f.cosmos.parcels.length === 1');
    await p.selectOption('#until', 'parcel');
    await until(p, "(f) => !f.running && f.events.some((e) => e.kind === 'channel.delivered')");
    await p.click('[data-tab=log]');
    await p.click('.journal .log button >> text=дошло до');
    await p.waitForSelector('.card-pane >> text=отправлено');
    await shot(p, 'parcel');
    await p.keyboard.press('n');
    await shot(p, 'domain-new');
    await p.click('dialog .primary');
    await until(p, '(f) => f.cosmos.domains.length === 4');
    assert.deepEqual(p.errors, []);
    await p.close();
  }
);
await check('§7.4 правка ΩΛ сначала показывает остальные доли, потом меняет их пакетом', async () => {
  const p = await open();
  await begin(p, 'lambda');
  await p.fill('#lambda', '0,9');
  await p.keyboard.press('Enter');
  await p.waitForSelector('#shares >> text=Ωₘ = 0,1');
  assert.equal(await F(p, f => f.params.omegaM), 0.8);
  await p.click('#applyLambda');
  await until(p, '(f) => Math.abs(f.params.omegaM - 0.1) < 1e-12');
  assert.deepEqual(p.errors, []);
  await p.close();
});
await check('T24 конструктор: шаги, отличия от образца, несовместимость блокирует создание', async () => {
  const p = await open();
  await p.click('#construct');
  await p.click('[data-base=lambda]');
  await p.click('[data-step-tab="1"]');
  const f = t => p.locator(`dialog .field:has-text("${t}") input`).first();
  await f('Доля излучения').fill('0,9');
  await p.keyboard.press('Enter');
  await p.waitForSelector('dialog .diags .error >> text=больше единицы');
  assert.ok(await p.locator('#buildWorld').isDisabled());
  await shot(p, 'build-bad');
  await f('Доля излучения').fill('0,1');
  await p.keyboard.press('Enter');
  await p.waitForSelector('dialog .build-side >> text=Доля излучения Ωᵣ: 0 → 0,1');
  await p.click('[data-step-tab="4"]');
  await p.click('[data-role=architect]');
  await p.waitForTimeout(400);
  await p.click('#buildWorld');
  await until(p, "(f) => f && f.params?.omegaR === 0.1 && f.role === 'architect'");
  await p.keyboard.press('Period');
  await until(p, '(f) => f.tick === 1');
  const r = await p.evaluate(() =>
    architect.ask('command', { kind: 'param.set', payload: { name: 'hubble', value: 1 } })
  );
  assert.equal(r.restarted, true);
  await until(p, '(f) => f.branches.length === 2 && f.tick === 0');
  assert.deepEqual(p.errors, []);
  await p.close();
});
await check(
  'T22, T23 «Двойники»: страница не выдаёт скрытого, вывод проверяется, опыт сохраняется и открывается',
  async () => {
    const p = await open({ fresh: true }),
      page = async pair => {
        await p.click('#twins');
        await p.click(`[data-pair="${pair}"]`);
        for (const a of [1, 0, 1, 1]) await p.click(`[data-act="${a}"]`);
        const t = await p.evaluate(() => document.querySelector('#lab').innerHTML + JSON.stringify(architect.app.lab));
        await p.click('.lab-top .brand');
        return t;
      };
    const t = await page('materialism.plain|dualism.epiphenomenal');
    for (const w of ['переживание', 'Дуализм', "m' =", 'epiphenomenal']) assert.ok(!t.includes(w), w);
    await p.click('#twins');
    await p.click('[data-pair="materialism.plain|dualism.epiphenomenal"]');
    await p.click('[data-act="1"]');
    await p.click('[data-claim=distinguished]');
    await p.waitForSelector('#toast >> text=Расхождения в протоколе нет');
    assert.equal(await p.locator('#verdict').count(), 0);
    await p.click('[data-claim=equivalent]');
    await p.waitForSelector('#verdict.good');
    await p.click('#labProbe');
    await p.waitForSelector('.hiddenrow');
    await shot(p, 'twins');
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#labSave')]),
      f = path.join(tmp, 'twins.json');
    await d.saveAs(f);
    await p.click('#labSensor');
    await p.click('[data-act="0"]');
    await p.waitForSelector('.strip .differ');
    await p.click('.lab-top .brand');
    const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click('#home >> text=Открыть файл')]);
    await c.setFiles(f);
    await p.waitForSelector('#verdict.good');
    await p.click('.lab-top .brand');
    await p.click('#twins');
    await p.click('#blind');
    await p.click('[data-act="0"]');
    await p.waitForSelector('.strip td.k >> nth=1');
    assert.deepEqual(p.errors, []);
    await p.close();
  }
);
for (const [w, hh] of [[360, 740], [740, 360], [768, 1024], [1366, 768]]) {
  await check(`ширина ${w}: нет прокрутки вбок, сцена видна, панели открываются`, async () => {
    const p = await open({
      fresh: true,
      viewport: { width: w, height: hh },
      context: w < 800 ? { hasTouch: true } : {},
    });
    await shot(p, `home-${w}`);
    await begin(p);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (w !== 740) {
      await p.click('.brand');
      const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      await p.click('#construct');
      await p.click('[data-base=starless]');
      await p.click('[data-step-tab="3"]');
      await shot(p, `build-${w}`);
      assert.ok(await fits(), 'конструктор шире экрана');
      await p.click('dialog .icon');
      await p.click('#twins');
      await p.click('[data-pair="materialism.plain|dualism.interactive"]');
      await p.click('[data-act="1"]');
      await p.click('[data-claim=distinguished]');
      await p.waitForSelector('#verdict');
      await shot(p, `twins-${w}`);
      assert.ok(await fits(), '«Двойники» шире экрана');
      await p.click('.lab-top .brand');
      await begin(p, 'starless');
      await p.waitForTimeout(200);
      await shot(p, `space-${w}`);
      await p.click('.brand');
      await begin(p);
    }
    if (w <= 860)
      for (const t of ['Опыт', 'Свойства', 'История']) {
        await p.click(`#tabs >> text=${t}`);
        await p.waitForTimeout(150);
        await shot(p, `${w}-${t}`);
        const r = await p.locator('#view').boundingBox();
        assert.ok(r.height >= 120, `сцена ${r.height}`);
        await p.click(`#tabs >> text=${t}`);
      }
    assert.deepEqual(p.errors, []);
    await p.close();
  });
}
{
  const p = await open();
  Object.assign(
    environment,
    await p.evaluate(async () => {
      const gl = document.createElement('canvas').getContext('webgl');
      const store = await new Promise(ok => {
        try {
          const r = indexedDB.open('probe');
          r.onsuccess = () => ok('доступно');
          r.onerror = () => ok('недоступно');
        } catch {
          ok('недоступно');
        }
      });
      return {
        graphicsMode: 'canvas 2d',
        webgl: gl ? 'есть, игре не нужен' : 'нет, игре не нужен',
        storage: store,
        calcMode: architect.app.mode,
        screen: `${innerWidth} × ${innerHeight} пикс, плотность ${devicePixelRatio}`,
      };
    })
  );
  await p.close();
}
await suite5({ open, begin, until, F, hash, check, shot, tmp });
await suite6({ open, begin, until, F, hash, check, shot, tmp });
await suite7({ open, begin, until, F, hash, check, shot, tmp });
await suite8({ open, begin, until, F, hash, check, shot, tmp });
// сценарии пяти проверяющих: у каждого свой браузер, результаты идут в общий список
for (const k of ['a', 'b', 'c', 'd', 'e']) {
  const r = spawnSync(process.execPath, [`dev/sweep-${k}.mjs`], {
      encoding: 'utf8',
      timeout: 300000,
      env: process.env,
    }),
    lines = r.stdout.split('\n').filter(l => /^[✓✗] /.test(l));
  for (const l of lines) {
    const ok = l[0] === '✓';
    checks.push({ name: l.slice(2), ok });
    console.log(l);
  }
  if (!lines.length && !process.env.ONLY) checks.push({ name: `§16 сценарии sweep-${k} запускаются`, ok: false });
}
await b.close();
fs.rmSync(tmp, { recursive: true });
if (process.env.ONLY) process.exit(checks.some(c => !c.ok) ? 1 : 0); // частичный прогон статус не обновляет
fs.writeFileSync(
  'docs/e2e.json',
  JSON.stringify(
    {
      ...environment,
      browser: (useFox ? 'Firefox ' : 'Chromium ') + b.version(),
      page: pageHash(),
      checks,
    },
    null,
    1
  ) + '\n'
);
if (checks.some(c => !c.ok)) process.exitCode = 1;

// Независимая проверка C: §4.2, §12, §14, D-реестр на готовой странице. CHROME=путь node dev/sweep-C.mjs; ONLY='…' — часть.
import { chromium } from 'playwright-core';
import { testSite } from './site.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { hashOf } from '../src/core/canon.js';
const file = await testSite(),
  b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] }),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-c-'));
let failed = 0;
const ctxOf = () => b.newContext({ viewport: { width: 1366, height: 768 }, acceptDownloads: true });
async function open({ init, ctx } = {}) {
  const c = ctx ?? (await ctxOf()),
    p = await c.newPage();
  p.errors = [];
  p.on('pageerror', e => p.errors.push(e.message));
  if (init) await p.addInitScript(init);
  await p.goto(file);
  await p.waitForSelector('[data-scenario]');
  return p;
}
const begin = async (p, k = 'orbit') => {
  await p.click(`[data-scenario=${k}]`);
  await p.waitForFunction(
    () => architect.app.frame && !architect.app.frame.empty && !document.querySelector('#work').hidden
  );
};
const give = async (p, name, v, from = '#open') => {
  const f = path.join(tmp, name);
  fs.writeFileSync(f, typeof v === 'string' ? v : JSON.stringify(v));
  const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click(from)]);
  await c.setFiles(f);
};
async function check(name, f) {
  if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) return;
  try {
    await f();
    console.log('✓ ' + name);
  } catch (e) {
    failed++;
    console.log('✗ ' + name + '\n  ' + String(e.message).slice(0, 500));
  }
}

await check('§4.2 сбой рабочего потока: предложено восстановление и выгрузка диагностики', async () => {
  const p = await open({
    init: () => {
      const W = window.Worker;
      window.Worker = class extends W {
        constructor(...a) {
          super(...a);
          window.theWorker = this;
        }
      };
    },
  });
  await begin(p);
  await p.evaluate(() => {
    const w = window.theWorker;
    w.onerror?.(new ErrorEvent('error', { message: 'проба сбоя' }));
    w.terminate();
  });
  await p.waitForTimeout(700);
  const t = await p.innerText('body');
  assert.equal(await p.evaluate(() => architect.app.mode), 'failed');
  assert.match(t, /сбой|остановил|восстанов|диагностик/i, 'страница молчит: о сбое потока видно лишь по клавише M');
});
await check('§14.4 сценарий из файла с негодным полем view не ломает страницу', async () => {
  const p = await open();
  await begin(p);
  const d = JSON.parse(fs.readFileSync('examples/heat.scenario.json', 'utf8')),
    { contentHash, createdAt, ...rest } = d;
  rest.scenario.view = { diagram: 'нет', tab: 'нет', metric: 'constructor', speed: 'быстро' };
  void contentHash;
  void createdAt;
  await p.click('.brand');
  await give(
    p,
    'bad.scenario.json',
    { ...rest, contentHash: hashOf(rest), createdAt: '' },
    '#home button:text-is("Открыть файл")'
  );
  await p.waitForSelector('dialog .primary, dialog .diags');
  if (await p.locator('dialog .diags li').count()) return;
  await p.click('dialog .primary');
  await p.waitForTimeout(500);
  if (await p.locator('#shelf .card').count()) {
    await p.locator('#shelf .card').first().click();
    await p.waitForTimeout(1200);
  }
  assert.deepEqual([...new Set(p.errors)], []);
});
const old = {
  version: '1.0',
  cosmology: 'bigbang',
  philosophy: 'idealism',
  parameters: { gravityConstant: 1, speedOfLight: 5 },
  statistics: { totalTime: 13.37 },
  objects: [
    { type: 'star', position: [0, 0, 0], velocity: [0, 0, 0], mass: 10 },
    { type: 'planet', position: [30, 0, 0], velocity: [0, 1, 0], mass: 1 },
    { type: 'wormhole', position: [1, 1, 1], mass: 2, secret: 'метка-записи' },
  ],
};
await check('§14.3 п. 6: исходное время прототипа показано, а не потеряно молча', async () => {
  const p = await open();
  await begin(p);
  await give(p, 'old.json', old);
  await p.waitForSelector('dialog .primary');
  assert.match(await p.innerText('dialog'), /13[,.]37/);
});
await check('§14.3 п. 7: три режима — только просмотр, создать реконструкцию, отмена', async () => {
  const p = await open();
  await begin(p);
  await give(p, 'old.json', old);
  await p.waitForSelector('dialog .primary');
  const t = await p.innerText('dialog');
  assert.match(t, /Создать реконструкцию/);
  assert.match(t, /Отмена/);
  assert.match(t, /просмотр/i);
});
await check('§14.3 п. 3: непереносимая запись показана игроку целиком', async () => {
  const p = await open();
  await begin(p);
  await give(p, 'old.json', old);
  await p.waitForSelector('dialog .primary');
  assert.match(await p.innerText('dialog'), /метка-записи/);
});
await check('§14.4 старый ключ universe_autosave предлагается как источник переноса', async () => {
  const ctx = await ctxOf();
  await ctx.addInitScript(t => localStorage.setItem('universe_autosave', t), JSON.stringify(old));
  const p = await open({ ctx });
  assert.match(await p.innerText('#home'), /прежн\S* (верси|автосохран)|автосохранени\S* прототип|universe_autosave/i);
});
await check('§12.1 хроника: отбор по правилу, источнику и наблюдателю', async () => {
  const p = await open();
  await begin(p, 'observatories');
  await p.click('[data-tab=log]');
  const names = await p.$$eval('.journal .filters select, .journal .filters input', l =>
    l.map(x => x.getAttribute('aria-label') ?? '')
  );
  assert.ok(
    names.some(x => /правил/i.test(x)) &&
      names.some(x => /источник|происхожд/i.test(x)) &&
      names.some(x => /наблюдател/i.test(x)),
    names.join(', ')
  );
});
await check('§12.1 хроника: отбор «ошибки»', async () => {
  const p = await open();
  await begin(p);
  await p.click('[data-tab=log]');
  const o = await p.$$eval('.journal select >> nth=0', l => [...l[0].options].map(x => x.textContent));
  assert.ok(
    o.some(x => /ошиб|сбо/i.test(x)),
    o.join(', ')
  );
});
await check('§12.2 сравнение ветвей можно совместить по выбранному событию', async () => {
  const p = await open();
  await begin(p);
  await p.evaluate(() => architect.ask('fork', { tick: 0 }));
  await p.click('[data-tab=table]');
  await p.waitForTimeout(600);
  assert.match(await p.innerText('#dock'), /по событию|от события|совместить/i);
});
await check('§14.1 отчёт серии попадает в отчёт архива', async () => {
  const p = await open();
  await begin(p);
  await p.evaluate(() =>
    architect.ask('batch.start', {
      axes: [{ name: 'G', values: [1, 2] }],
      seeds: 2,
      horizon: 0.1,
      event: 'body.merged',
      threads: 0,
    })
  );
  await p.waitForFunction(() => architect.app.frame.batch?.finished);
  await p.keyboard.press('e');
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-export=report]')]),
    f = path.join(tmp, 'r.md');
  await d.saveAs(f);
  assert.match(fs.readFileSync(f, 'utf8'), /Сери|Уилсон/);
});
await check('D20, D24 режим и инструменты независимы; ввод цифр не удаляет тела; D21 удаляется выбранное', async () => {
  const p = await open();
  await begin(p, 'binary');
  const n = await p.evaluate(() => architect.app.frame.total);
  await p.evaluate(() => {
    architect.app.selected = 'b0002';
  });
  await p.click('#factor');
  await p.keyboard.type('12');
  await p.keyboard.press('Delete');
  assert.equal(await p.locator('dialog[open]').count(), 0);
  assert.equal(await p.evaluate(() => architect.app.frame.total), n);
  await p.focus('#view');
  await p.keyboard.press('Delete');
  await p.click('dialog .primary');
  await p.waitForFunction(k => architect.app.frame.total === k - 1, n);
  assert.equal(await p.evaluate(() => architect.app.frame.bodies.some(x => x.id === 'b0002')), false);
  await p.keyboard.press('Control+z');
  await p.waitForFunction(k => architect.app.frame.total === k, n);
  assert.deepEqual(p.errors, []);
});
await check(
  'D22 автосохранение открывается после перезагрузки тем же миром; D15, D23 тема и качество хеш не меняют',
  async () => {
    const ctx = await ctxOf(),
      p = await open({ ctx });
    await begin(p);
    await p.evaluate(() => architect.ask('step', { n: 500 }));
    const h = () => p.evaluate(async () => (await architect.ask('hash')).hash),
      a = await h();
    for (const t of ['idealism', 'holography']) {
      await p.keyboard.press('v');
      await p.selectOption('#theme', { index: t === 'idealism' ? 1 : 2 });
      await p.keyboard.press('Escape');
    }
    await p.evaluate(() => architect.app.quality.choose('low'));
    assert.equal(await h(), a);
    await p.click('.brand');
    await p.click('[data-scenario=binary]');
    await p.waitForFunction(() => architect.app.frame.scenario === 'binary');
    await p.reload();
    await p.waitForSelector('.slots button');
    await p.locator('.slots button').first().click();
    await p.waitForFunction(() => architect.app.frame && !architect.app.frame.empty);
    assert.equal(await h(), a);
  }
);
await check(
  '§14.4 текст из файла выводится как текст: разметка в именах, названиях и заметках не исполняется',
  async () => {
    const p = await open();
    await begin(p);
    const evil = '<img src=x onerror="window.hacked=1">';
    await p.evaluate(async e => {
      await architect.ask('command', { kind: 'body.edit', payload: { id: 'b0001', set: { name: e } } });
      await architect.ask('fork', { tick: 0, name: e });
      architect.app.title = e;
      architect.app.prediction = e;
    }, evil);
    const r = await p.evaluate(e => architect.ask('export', { what: 'experiment', title: e, note: e }), evil);
    const q = await open();
    await begin(q);
    await give(q, 'evil.json', r.text);
    await q.waitForSelector('dialog .primary');
    await q.click('dialog .primary');
    await q.waitForTimeout(500);
    for (const t of ['log', 'table', 'diagram', 'chart']) {
      await q.click(`[data-tab=${t}]`);
      await q.waitForTimeout(200);
    }
    assert.equal(await q.evaluate(() => window.hacked), undefined);
    assert.equal(await q.locator('#work img').count(), 0);
  }
);
await b.close();
process.exitCode = failed ? 1 : 0;

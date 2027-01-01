// Сквозная проверка готовой страницы в браузере. Итог — docs/e2e.json, по нему строится docs/status.md.
// CHROME=путь или FIREFOX=путь; SHOTS=папка — снимки экрана.
import { chromium, firefox } from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { hashOf } from '../src/core/canon.js';
const file = 'file://' + path.resolve('../architect.html');
const useFox = !!process.env.FIREFOX;
const b = useFox ? await firefox.launch({ executablePath: process.env.FIREFOX }) : await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const checks = [], tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'architect-'));
const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, acceptDownloads: true });
const shot = (p, n) => (process.env.SHOTS ? p.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }) : null);

async function open(opts = {}) {
  const c = opts.fresh ? await b.newContext({ viewport: opts.viewport ?? { width: 1366, height: 768 }, ...opts.context }) : ctx;
  const p = await c.newPage();
  p.errors = []; p.requests = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') p.errors.push(m.text()); });
  p.on('request', (r) => { if (/^https?:/.test(r.url())) p.requests.push(r.url()); });
  if (opts.init) await p.addInitScript(opts.init);
  await p.goto(file);
  await p.waitForSelector('[data-scenario]');
  return p;
}
const F = (p, f = (x) => x) => p.evaluate(`(${f})(architect.app.frame)`);
const until = (p, f, ms = 15000) => p.waitForFunction(`(${f})(architect.app.frame)`, null, { timeout: ms });
const hash = (p) => p.evaluate(async () => (await architect.ask('hash')).hash);
const begin = async (p, k = 'orbit') => { await p.click(`[data-scenario=${k}]`); await until(p, '(f) => f && !f.empty'); };
async function check(name, f) {
  try { await f(); checks.push({ name, ok: true }); console.log('✓ ' + name); }
  catch (e) { checks.push({ name, ok: false, error: String(e.message).slice(0, 400) }); console.log('✗ ' + name + '\n  ' + e.message); }
}

await check('T01 открывается с диска без сети; рабочий поток запущен', async () => {
  const p = await open(); await begin(p);
  assert.equal(await p.evaluate(() => architect.app.mode), 'worker');
  assert.deepEqual(p.requests, []); assert.deepEqual(p.errors, []);
  await p.close();
});
await check('T01 без WebGL и без рабочего потока: считает в основном, сцена рисуется', async () => {
  const p = await open({ init: () => { window.Worker = class { constructor() { throw new Error('нет потоков'); } }; const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; } });
  await begin(p);
  assert.equal(await p.evaluate(() => architect.app.mode), 'main');
  await p.keyboard.press('Space'); await until(p, '(f) => f.tick > 100');
  await p.keyboard.press('Space');
  assert.ok(await p.evaluate(() => { const c = document.querySelector('#view'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 200) n++; return n > 200; }), 'на сцене нет звезды');
  await p.close();
});
await check('T02 под приветствием и на паузе мир стоит: 600 кадров с вращением камеры', async () => {
  const p = await open();
  assert.equal(await F(p, (f) => f === null || !!f.empty), true);
  await begin(p);
  const a = await hash(p), q = await F(p, (f) => JSON.stringify([f.tick, f.bodies, f.tasks, f.eventCount]));
  await p.evaluate(() => new Promise((ok) => { let n = 0; const go = () => { architect.app.camera.rotate(3, 1); if (++n < 600) requestAnimationFrame(go); else ok(); }; go(); }));
  assert.equal(await hash(p), a); assert.equal(await F(p, (f) => JSON.stringify([f.tick, f.bodies, f.tasks, f.eventCount])), q);
  await p.close();
});
await check('T06 ввод числа не запускает клавиши; запятая принимается; инструменты независимы', async () => {
  const p = await open(); await begin(p);
  await p.click('.bodies button >> nth=1');
  const m = p.locator('#inspector input').nth(1);
  await m.fill(''); await m.pressSequentially('0,002'); await p.keyboard.press('Delete'); await p.keyboard.press('Enter');
  await until(p, '(f) => f.bodies[1].m === 0.002');
  assert.equal(await F(p, (f) => f.bodies.length), 2);
  await m.fill('абв'); await p.keyboard.press('Enter');
  assert.equal(await m.getAttribute('aria-invalid'), 'true'); assert.equal(await F(p, (f) => f.bodies[1].m), 0.002);
  await m.press('Escape');
  await p.click('[data-tab=table]'); await p.click('[data-layer=grid]');
  assert.equal(await p.evaluate(() => architect.app.selected), 'b0002'); assert.equal(await p.getAttribute('[data-tab=table]', 'aria-selected'), 'true');
  assert.deepEqual(p.errors, []); await p.close();
});
let saved = null;
await check('T10 сквозной опыт §11.2: круг, ×0,8, ×1,5, сравнение', async () => {
  const p = await open(); await begin(p);
  await p.selectOption('.transport select', '16');
  await p.click('[data-step=circle]'); await until(p, "(f) => f.tasks[0].status === 'done'");
  assert.equal(await F(p, (f) => f.tick), 3015);
  await p.click('[data-step=ellipse]'); await until(p, '(f) => f.branches.length === 2 && f.tick > 1200'); await p.click('#play');
  const e = await F(p, (f) => ({ ...f.orbit, done: f.tasks[0].status }));
  assert.ok(Math.abs(e.e - 0.36) < 1e-3, `e = ${e.e}`); assert.ok(Math.abs(e.periapsis - 0.47059) < 1e-4); assert.equal(e.done, 'active');
  await p.click('[data-step=escape]'); await until(p, '(f) => f.branches.length === 3 && f.tick > 1200'); await p.click('#play');
  const x = await F(p, (f) => f.orbit); assert.equal(x.bound, false); assert.ok(x.energy > 0);
  await p.click('[data-step=compare]'); await p.waitForSelector('table.data tbody tr:nth-child(3)');
  await shot(p, 'compare');
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#save')]);
  saved = path.join(tmp, 'opyt.experiment.json'); await d.saveAs(saved);
  assert.deepEqual(p.errors, []); await p.close();
});
await check('T11 файл открывается в новом браузере, повтор сходится', async () => {
  const p = await open({ fresh: true }); const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click('#home >> text=Открыть файл')]); await c.setFiles(saved);
  await p.waitForSelector('dialog[open] td.good'); assert.equal(await p.locator('dialog td.good').count(), 3);
  await shot(p, 'import');
  await p.click('dialog .primary'); await until(p, '(f) => f && f.branches?.length === 3');
  await p.locator('.steps li.done').nth(5).waitFor();
  await p.close();
});
await check('T05 испорченный файл отвергнут, открытый мир на месте', async () => {
  const p = await open(); await begin(p); const a = await hash(p);
  const bad = path.join(tmp, 'bad.json'); fs.writeFileSync(bad, fs.readFileSync(saved, 'utf8').replace('"tick":3015', '"tick":3016'));
  const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click('#open')]); await c.setFiles(bad);
  await p.waitForSelector('dialog .diags .error'); await p.keyboard.press('Escape');
  assert.equal(await hash(p), a); await p.close();
});
await check('T12 тело добавляется и удаляется на ходу; слежение за исчезнувшим телом', async () => {
  const p = await open(); await begin(p, 'binary'); await p.keyboard.press('Space');
  await p.keyboard.press('n'); await p.waitForSelector('#draft:not([hidden])'); assert.equal(await F(p, (f) => f.bodies.length), 2);
  const box = await p.locator('#view').boundingBox(); await p.mouse.click(box.x + box.width * 0.82, box.y + box.height * 0.5);
  await shot(p, 'draft');
  await p.click('#draft .primary'); await until(p, '(f) => f.bodies.length === 3');
  await p.click('.bodies button >> nth=2'); await p.click('#inspector >> text=Следить');
  await p.click('#inspector .danger'); await p.click('dialog .primary'); await until(p, '(f) => f.bodies.length === 2');
  await p.waitForFunction(() => architect.app.camera.state.follow === null);
  assert.ok(await F(p, (f) => f.running)); assert.deepEqual(p.errors, []); await p.close();
});
await check('T14 тридцать сбросов: нет лишних узлов и слушателей, хеш начала тот же', async () => {
  const p = await open(); await begin(p); const a = await hash(p);
  const count = () => p.evaluate(() => [document.querySelectorAll('*').length, architect.app.listeners.size, architect.app.series.size]);
  await p.waitForTimeout(400); const before = await count();
  for (let i = 0; i < 30; i++) { await p.click('.brand'); await p.click('[data-scenario=orbit]'); await until(p, "(f) => f.tick === 0 && !document.querySelector('#work').hidden"); await p.keyboard.press('Period'); await until(p, '(f) => f.tick === 1'); }
  await p.click('.brand'); await p.click('[data-scenario=orbit]'); await until(p, '(f) => f.tick === 0'); await p.waitForTimeout(400);
  assert.equal(await hash(p), a); const after = await count();
  assert.ok(Math.abs(after[0] - before[0]) < 40, `${before} → ${after}`); assert.equal(after[1], before[1]); assert.equal(after[2], 1);
  await p.click('.brand'); await p.keyboard.press('Space'); await p.waitForTimeout(200); assert.equal(await F(p, (f) => f.tick), 0, 'клавиша сдвинула мир под главным экраном');
  await p.close();
});
await check('автосохранение переживает перезагрузку страницы', async () => {
  const p = await open({ fresh: true }); await begin(p); await p.keyboard.press('Period'); await until(p, '(f) => f.tick === 1');
  await p.click('.brand'); await p.click('[data-scenario=binary]'); await until(p, "(f) => f.scenario === 'binary'");
  await p.reload(); await p.click('.slots button'); await until(p, "(f) => f && f.scenario === 'orbit' && f.tick === 1");
  await p.close();
});
await check('просмотр прошлого и правка в нём создают ветвь; отмена — тоже ветвь', async () => {
  const p = await open(); await begin(p); await p.evaluate(() => architect.ask('step', { n: 1000 }));
  await p.evaluate(() => architect.ask('seek', { tick: 500 })); await until(p, '(f) => f.past && f.tick === 500');
  await p.fill('#factor', '0,9'); await p.click('#pair button:last-child'); await until(p, '(f) => f.branches.length === 2 && f.branches[1].forkTick === 500 && !f.past');
  await p.click('#stage', { position: { x: 30, y: 60 } }); await p.keyboard.press('Control+z'); await until(p, '(f) => f.branches.length === 3');
  assert.ok(await F(p, (f) => Math.abs(f.orbit.e) < 1e-3)); assert.deepEqual(p.errors, []); await p.close();
});
for (const [w, hh] of [[360, 740], [740, 360], [768, 1024], [1366, 768]]) {
  await check(`ширина ${w}: нет прокрутки вбок, сцена видна, панели открываются`, async () => {
    const p = await open({ fresh: true, viewport: { width: w, height: hh }, context: w < 800 ? { hasTouch: true } : {} });
    await shot(p, `home-${w}`); await begin(p);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (w <= 860) for (const t of ['Опыт', 'Свойства', 'История']) { await p.click(`#tabs >> text=${t}`); await p.waitForTimeout(150); await shot(p, `${w}-${t}`); const r = await p.locator('#view').boundingBox(); assert.ok(r.height >= 120, `сцена ${r.height}`); await p.click(`#tabs >> text=${t}`); }
    assert.deepEqual(p.errors, []); await p.close();
  });
}
await b.close(); fs.rmSync(tmp, { recursive: true });
fs.writeFileSync('docs/e2e.json', JSON.stringify({ browser: (useFox ? 'Firefox ' : 'Chromium ') + b.version(), page: hashOf(fs.readFileSync('../architect.html', 'utf8')), checks }, null, 1) + '\n');
if (checks.some((c) => !c.ok)) process.exitCode = 1;

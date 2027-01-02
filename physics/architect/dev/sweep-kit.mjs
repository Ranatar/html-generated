// Общие помощники сценариев проверки D.
import { chromium } from 'playwright-core';
import path from 'node:path';
export const file = 'file://' + path.resolve(new URL('../../architect.html', import.meta.url).pathname);
export const launch = () =>
  chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
export async function open(b, { viewport = { width: 1366, height: 768 }, init, ...context } = {}) {
  const c = await b.newContext({ viewport, acceptDownloads: true, ...context }),
    p = await c.newPage();
  p.errors = [];
  p.requests = [];
  p.on('pageerror', e => p.errors.push(e.message));
  p.on('console', m => {
    if (m.type() === 'error') p.errors.push(m.text());
  });
  p.on('request', r => {
    if (/^https?:/.test(r.url())) p.requests.push(r.url());
  });
  if (init) await p.addInitScript(init);
  await p.goto(file);
  await p.waitForSelector('[data-scenario]');
  return p;
}
export const begin = async (p, k = 'orbit') => {
  await p.click(`[data-scenario=${k}]`);
  await p.waitForFunction(
    () => architect.app.frame && !architect.app.frame.empty && !document.querySelector('#work').hidden
  );
};
export const F = (p, f = x => x) =>
  p.evaluate(`(async () => { await architect.app.client.ask('batch.plan'); return (${f})(architect.app.frame); })()`);
export const until = (p, f, ms = 15000) => p.waitForFunction(`(${f})(architect.app.frame)`, null, { timeout: ms });
export const step = (p, n) => p.evaluate(k => architect.ask('step', { n: k }), n);
export const shot = (p, n) => p.screenshot({ path: `/tmp/D/${n}.png` });

// Проверка A: §5.1, 7.1, 7.4, 15.2 в браузере. SEC=длительность замера кадров в секундах. Падающие пункты — найденные расхождения.
import { chromium } from 'playwright-core';
import { testSite } from './site.mjs';
import path from 'node:path';
import assert from 'node:assert/strict';
const SEC = Number(process.env.SEC ?? 10),
  file = await testSite(),
  b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
let bad = 0;
const check = async (name, f) => {
  if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) return;
  await p.goto(file);
  await p.waitForSelector('[data-scenario]');
  try {
    const s = await f();
    console.log('✓ ' + name + (s ? ` — ${s}` : ''));
  } catch (e) {
    bad++;
    console.log('✗ ' + name + '\n  ' + String(e.message).split('\n')[0]);
  }
};
const begin = async k => {
    await p.click(`[data-scenario=${k}]`);
    await p.waitForFunction(
      () => architect.app.frame && !architect.app.frame.empty && !document.querySelector('#work').hidden
    );
  },
  ask = (t, d = {}) => p.evaluate(([t, d]) => architect.ask(t, d), [t, d]),
  frame = f => p.evaluate(`(${f})(architect.app.frame)`),
  q = (a, k) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * k))];

await check('§5.1 скрытая вкладка останавливает мир, возвращение его не запускает и время не догоняет', async () => {
  await begin('orbit');
  await ask('speed', { value: 2 });
  await ask('play', { on: true });
  await p.waitForTimeout(500);
  const hide = v =>
    p.evaluate(v => {
      Object.defineProperty(document, 'hidden', { value: v, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, v);
  await hide(true);
  await p.waitForTimeout(400);
  const a = await frame('(f) => [f.tick, f.running]');
  await p.waitForTimeout(1200);
  await hide(false);
  await p.waitForTimeout(400);
  assert.deepEqual(await frame('(f) => [f.tick, f.running]'), a);
  assert.equal(a[1], false);
  await ask('play', { on: true });
  assert.equal(await frame('(f) => f.speed'), 2);
});
await check('§5.1 кнопки паузы и одиночного шага видны; при перегрузке показана достигнутая скорость', async () => {
  await begin('cluster');
  await ask('speed', { value: 50 });
  await ask('play', { on: true });
  await p.waitForFunction(() => /успеваю [\d,.]+/.test(document.body.innerText), null, { timeout: 15000 });
  const t = await p.innerText('body');
  const acc = await p.evaluate(() =>
    ['play', 'step'].map(k =>
      [...document.querySelectorAll('#dock button')].some(
        x =>
          x.offsetParent &&
          !x.disabled &&
          (k === 'play' ? /пауза|пуск/i : /такт|шаг/i).test(
            [x.title, x.textContent, x.getAttribute('aria-label')].join()
          )
      )
    )
  );
  assert.deepEqual(acc, [true, true]);
  return /успеваю [^\n]+/.exec(t)[0];
});
await check('§7.4 при G = 0 подсказка круговой орбиты отключена', async () => {
  await begin('orbit');
  await ask('command', { kind: 'param.set', payload: { name: 'G', value: 0 } });
  await p.evaluate(() => {
    architect.app.selected = null;
  });
  await p.waitForTimeout(300);
  const copy = await p.evaluate(() => {
    const x = document.querySelector('#copyFactor');
    return !!x.offsetParent && !x.disabled;
  });
  await p.evaluate(() => {
    architect.app.draft = {
      kind: 'planet',
      m: 1e-5,
      r: 0.005,
      x: [2, 0, 0],
      v: [0, 0, 0],
      motion: 'circular',
      anchor: 'b0001',
      tilt: 0,
      parts: {},
    };
    architect.app.listeners.forEach(f => f());
  });
  const opt = await p.evaluate(() => {
    const o = [...document.querySelectorAll('#draft option')].find(x => x.value === 'circular');
    return !o.disabled && !o.hidden;
  });
  assert.deepEqual(
    { copy, opt },
    { copy: false, opt: false },
    `кнопка «Скорость ×» доступна: ${copy}; «По кругу вокруг опорного тела» доступно: ${opt}`
  );
});
await check('§7.1 конструктор показывает последовательность фаз расширения', async () => {
  await p.evaluate(() => {
    [...document.querySelectorAll('button')].find(x => /конструктор|свой мир|собрать/i.test(x.textContent)).click();
  });
  await p.click('[data-base=inflation]');
  await p.click('[data-step-tab="1"]');
  await p.waitForTimeout(400);
  const t = await p.innerText('dialog[open]');
  assert.match(
    t,
    /инфляция[^]{0,40}(→|затем|до t)[^]{0,60}горяч[^]{0,80}(t ?=|при|с )/i,
    'в окне есть кривая ln a, но перечня фаз с моментами нет'
  );
});
await check('§15.2 два тела, следы и график: кадры', async () => {
  await begin('orbit');
  await p.click('[data-tab=chart]');
  await ask('play', { on: true });
  await p.waitForTimeout(3000);
  const r = await p.evaluate(
    ms =>
      new Promise(ok => {
        const d = [],
          t0 = performance.now(),
          k0 = architect.app.frame.tick;
        let was = t0;
        const f = t => {
          const n = performance.now();
          d.push(n - was);
          was = n;
          n - t0 < ms ? requestAnimationFrame(f) : ok({ d, ticks: architect.app.frame.tick - k0, ms: n - t0 });
        };
        requestAnimationFrame(f);
      }),
    SEC * 1000
  );
  const fps = 1000 / q(r.d, 0.5);
  assert.ok(fps >= 50, `медиана ${fps}`);
  return `медиана ${fps.toFixed(0)} кадров/с, p95 кадра ${q(r.d, 0.95).toFixed(1)} мс, ${((r.ticks / r.ms) * 1000).toFixed(0)} тактов/с`;
});
for (const [n, method] of [
  [128, 'direct'],
  [2000, 'tree'],
])
  await check(
    n > 128
      ? '§15.2 2000 тел: управление сохраняется (ответ на команду быстрее 0,5 с)'
      : '§15.2 128 тел: отклик управления p95 до 150 мс, команды не теряются',
    async () => {
      await begin('cluster');
      const src = await import('../src/scenarios/catalog.js');
      await ask('new', { config: src.clusterConfig({ n, method }) });
      await ask('speed', { value: 5 });
      await ask('stops', { on: false });
      await ask('play', { on: true });
      await p.waitForTimeout(1500);
      const r = await p.evaluate(
        async count => {
          const d = [];
          let ok = 0;
          for (let i = 0; i < count; i++) {
            const t = performance.now(),
              x = await architect.ask('command', {
                kind: 'param.set',
                payload: { name: 'noiseSigma', value: i % 2 ? 1e-6 : 0 },
              });
            d.push(performance.now() - t);
            ok += x.ok;
            await new Promise(z => setTimeout(z, 60));
          }
          return { d, ok, rate: architect.app.frame.rate, tick: architect.app.frame.tick };
        },
        n > 128 ? 8 : 40
      );
      const s = `p95 ${q(r.d, 0.95).toFixed(0)} мс, медиана ${q(r.d, 0.5).toFixed(0)} мс, скорость ${r.rate.toFixed(2)} T/с`;
      assert.equal(r.ok, r.d.length);
      assert.ok(q(r.d, n > 128 ? 0.5 : 0.95) <= (n > 128 ? 500 : 150), s);
      return s;
    }
  );
console.log(bad ? `расхождений: ${bad}` : 'всё сошлось');
await b.close();
process.exit(bad ? 1 : 0);

// Проверка §8–10 на экране. Запуск из каталога architect после сборки: node dev/sweep-B.mjs
import { chromium } from 'playwright-core';
import { testSite } from './site.mjs';
import path from 'node:path';
import assert from 'node:assert/strict';
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
});
let bad = 0;
const open = async () => {
  const p = await (await b.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
  await p.goto(await testSite());
  await p.waitForSelector('[data-scenario]');
  return p;
};
const check = async (name, f) => {
  const p = await open();
  try {
    await f(p);
    console.log('✓ ' + name);
  } catch (e) {
    bad++;
    console.log(`✗ ${name}\n  ${String(e.message).split('\n').slice(0, 12).join('\n  ')}`);
  }
  await p.close();
};
const begin = async (p, k) => {
  await p.evaluate(q => document.querySelector(`[data-scenario=${q}]`).click(), k);
  await p.waitForFunction(
    () => architect.app.frame && !architect.app.frame.empty && !document.querySelector('#work').hidden
  );
};

await check('§8.4 мир со струной не показывает ложного конфликта законов', async p => {
  await begin(p, 'string');
  await p.waitForTimeout(500);
  assert.doesNotMatch(await p.evaluate(() => document.body.innerText), /независимо пишут/);
});
await check('§10.3 при прерванном обходе игра не утверждает, что различающий опыт есть', async p => {
  const counter = ["x' = x ⊕ u", "a' = a + 1", "b' = b + 1", "c' = c + 1", "d' = d + 1"],
    def = {
      label: 'Счётчики',
      vars: [
        { id: 'x', label: 'x', size: 2, init: 0, open: true },
        ...[64, 63, 61, 59].map((size, i) => ({ id: 'abcd'[i], label: '', size, init: 0, open: false })),
      ],
      rules: counter,
    };
  await p
    .click('#lab-open, [data-open=lab], #openLab', { timeout: 1500 })
    .catch(() => p.getByText('Двойники').first().click());
  await p.click('#ownWorlds');
  for (const k of [0, 1]) {
    const side = p.locator('.lab-world').nth(k);
    if (k === 1) await side.locator('select').selectOption('materialism.plain');
    for (let i = 1; i < def.vars.length; i++) {
      await p.locator('.lab-world').nth(k).getByText('Добавить переменную').click();
      const row = p.locator('.lab-world').nth(k).locator('tbody tr').nth(i);
      await row.getByLabel('Имя переменной').fill(def.vars[i].id);
      await row.getByLabel('Имя переменной').blur();
      await row.getByLabel('Число значений').fill(String(def.vars[i].size));
      await row.getByLabel('Число значений').blur();
    }
    await p.locator('.lab-world').nth(k).locator('textarea').fill(counter.join('\n'));
  }
  await p.click('#labStart');
  await p.click('[data-act="1"]');
  await p.click('[data-claim=equivalent]');
  await p.waitForSelector('#verdict', { timeout: 30000 });
  const text = await p.innerText('#verdict');
  assert.match(text, /не уместился в предел/);
  assert.doesNotMatch(text, /различающий опыт существует/);
});
await check('§9.3 журнал при распаде выводит ответ каждого критерия тождества с его названием', async p => {
  await begin(p, 'splitmind');
  await p.evaluate(async () => {
    const { ask } = architect;
    await ask('stops', { on: false });
    await ask('command', { kind: 'mind.link', payload: { a: 'c0003', b: 'c0004', strength: 1 } });
    await ask('step', { n: 300 });
    await ask('command', { kind: 'mind.link', payload: { a: 'c0003', b: 'c0004', strength: 0 } });
    await ask('step', { n: 300 });
  });
  const e = await p.evaluate(() => architect.app.frame.events.findLast(x => x.kind === 'mind.parted'));
  assert.ok(e, 'распад был');
  assert.equal(e.facts.identity.length, 2, 'ответы посчитаны');
  await p.click('[data-tab=log]');
  await p.locator('.journal button.plain', { hasText: 'распался' }).first().click();
  await p.waitForSelector('.card-pane .card-head');
  const page = await p.innerText('.journal');
  for (const k of ['непрерывность носителей', 'непрерывность процесса', 'непрерывность памяти'])
    assert.ok(page.toLowerCase().includes(k), `нет «${k}»`);
});
await check('§9.4 просьба «запустить вложенный мир»: каждый предложенный в окне мир группа принимает', async p => {
  await begin(p, 'nested');
  const keys = await p.evaluate(async () => {
      await architect.ask('command', { kind: 'param.set', payload: { name: 'nestDepth', value: 2 } }).catch(() => null);
      return ['pair', 'climate', 'people', 'thinkers'];
    }),
    refused = [];
  for (const template of keys) {
    const r = await p.evaluate(
      t =>
        architect.ask('command', {
          kind: 'group.order',
          payload: { id: 'g0001', deed: 'nest', args: { template: t } },
        }),
      template
    );
    if (!r.ok) refused.push(template);
  }
  assert.deepEqual(refused, []);
});
await b.close();
process.exitCode = bad ? 1 : 0;

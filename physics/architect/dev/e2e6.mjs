// Сквозные проверки R6: вложенные миры, формы на других носителях, расширения, досье тезисов и обмен с Philosynth.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { exampleGauge, exampleLaw } from './examples6.mjs';

/** @param k помощники из e2e.mjs: open, begin, until, F, hash, check, shot, tmp */
export async function suite6({ open, begin, until, F, hash, check, shot, tmp }) {
  const save = async (p, run, name) => {
      const [d] = await Promise.all([p.waitForEvent('download'), run()]),
        f = path.join(tmp, name);
      await d.saveAs(f);
      return f;
    },
    give = async (p, f, from = '#open') => {
      const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click(from)]);
      await c.setFiles(f);
    };
  const step = (p, n) => p.evaluate(k => architect.ask('step', { n: k }), n),
    close = async p => {
      assert.deepEqual(p.errors, []);
      await p.close();
    },
    put = (name, v) => {
      const f = path.join(tmp, name);
      fs.writeFileSync(f, typeof v === 'string' ? v : JSON.stringify(v));
      return f;
    };
  const begin2 = async (p, k) => {
    await p.click('.brand');
    await begin(p, k);
    await until(p, `(f) => f.scenario === '${k}'`);
  };

  await check(
    '§11.4 «Мир в мире»: просьба ждать, темп, сообщение — и задание выполнено; вход внутрь и обратно',
    async () => {
      const p = await open();
      await begin(p, 'nested');
      await p.waitForSelector('#nested [data-sim=n0001]');
      await step(p, 20);
      await shot(p, 'nested-start');
      await p.click('[data-act=orderg0001]');
      await p.selectOption('dialog select >> nth=0', 'rest');
      await p.click('dialog .primary');
      await p.click('[data-act=pacen0001]');
      await p.fill('dialog .field:has-text("Темп") input', '2');
      await p.click('dialog .primary');
      await until(p, '(f) => f.nested.sims[0].rate === 2');
      await p.click('[data-act=hailn0001]');
      await p.click('dialog .primary');
      await until(p, '(f) => f.nested.sims[0].sent === 1');
      await p.selectOption('#until', 'answer');
      await until(p, '(f) => !f.running && f.nested.sims[0].heard === 1');
      await p.waitForSelector('[data-act=mailn0001]');
      await p.click('[data-act=mailn0001]');
      assert.match(await p.innerText('dialog'), /слышим вас/);
      await p.keyboard.press('Escape');
      await p.click('[data-act=inn0001]');
      await until(p, "(f) => f.domain === 'n0001'");
      assert.match(await p.innerText('#top'), /Малый мир/);
      await p.waitForSelector('#inside >> text=Вложенный мир');
      assert.ok(await F(p, f => f.bodies.some(b => b.name === 'Малая планета')));
      await shot(p, 'nested-inside');
      const no = await p.evaluate(() =>
        architect.ask('command', { kind: 'body.edit', payload: { id: 'b0001', set: { m: 2 } } })
      );
      assert.equal(no.diagnostics[0].code, 'nest.closed');
      await p.click('#leave');
      await until(p, '(f) => f.domain === null');
      await p.evaluate(() => architect.ask('until', { kinds: ['task.done', 'task.failed'] }));
      await until(p, "(f) => f.tasks[0].status !== 'active'", 30000);
      assert.equal(await F(p, f => f.tasks[0].status), 'done');
      await close(p);
    }
  );
  await check('T33 на экране: копия у соседей, гибель хоста, причина остановки, продолжение из копии', async () => {
    const p = await open({ fresh: true });
    await begin(p, 'nested');
    const c = await p.evaluate(async () => {
      const c = structuredClone(architect.app.config);
      delete c.rules;
      c.society.groups.forEach(g => {
        g.energy = 300;
      });
      return (await architect.ask('new', { config: c })).ok;
    });
    assert.ok(c);
    await until(p, '(f) => f.tick === 0 && !f.party.rules');
    await step(p, 120);
    await p.click('[data-act=copyn0001]');
    assert.ok((await p.locator('dialog select option').count()) === 2);
    await p.click('dialog .primary');
    await until(p, '(f) => f.nested.copies.length === 1');
    await step(p, 120);
    assert.equal(await F(p, f => f.nested.copies[0].way), null);
    await p.evaluate(() => architect.ask('command', { kind: 'group.remove', payload: { id: 'g0001' } }));
    await step(p, 2);
    await until(p, "(f) => f.nested.sims[0].phase === 'ended'");
    await p.click('summary:has-text("Прекращённые")');
    assert.match(await p.innerText('#nested'), /Хост погиб/);
    await p.click('[data-tab=log]');
    await p
      .waitForSelector('.log-list >> text=хост погиб', { timeout: 3000 })
      .catch(async () => assert.match(await p.innerText('#dock'), /хост погиб/));
    await shot(p, 'nested-ended');
    await p.click('[data-act=backy0001]');
    await until(p, '(f) => f.nested.sims.length === 2');
    await step(p, 60);
    assert.ok(await F(p, f => f.nested.sims[1].ticks > f.nested.copies[0].tick));
    await close(p);
  });
  await check('§9.4 другие носители на сцене: паспорт, разрыв связи, гибель роя, своя форма', async () => {
    const p = await open();
    await begin(p, 'carriers');
    await p.waitForSelector('#forms [data-form=x0003]');
    await step(p, 60);
    await shot(p, 'carriers');
    await p.click('[data-act=rulesx0002]');
    for (const t of ['Носитель', 'Устойчивость', 'Обмен', 'Копирование', 'Среда', 'Гибель'])
      assert.ok(await p.locator(`dialog dt:text-is("${t}")`).count(), t);
    await p.keyboard.press('Escape');
    await p.click('[data-act=linksx0002]');
    await p.click('dialog .primary');
    await until(p, "(f) => f.events.some((e) => e.kind === 'form.cut' || e.kind === 'form.linked')");
    await p.click('[data-act=newForm]');
    await p.selectOption('#formKind', 'plasma');
    await p.click('dialog .primary');
    await until(p, '(f) => f.exotic.length === 4');
    await step(p, 3900);
    assert.ok(await F(p, f => f.events.some(e => e.kind === 'form.lost' && /обменяться/.test(e.facts.why))));
    await close(p);
  });
  await check(
    '§15.3 расширения: закон из файла ставится новой ветвью, прибор пишет журнал; кольцо отключается без потери измерений',
    async () => {
      const p = await open({ fresh: true });
      await begin(p);
      await step(p, 100);
      const a = await hash(p);
      await give(p, put('drag.extension.json', exampleLaw));
      await p.waitForSelector('#installExtension');
      await shot(p, 'extension-card');
      await p.click('#installExtension');
      await until(p, '(f) => f.branches.length === 2 && f.laws.length === 1');
      await step(p, 480);
      assert.ok(await F(p, f => f.orbit.distance < 0.99));
      await give(p, put('kinetic.extension.json', exampleGauge));
      await p.click('#installExtension');
      await until(p, '(f) => f.gauges.length === 1');
      await step(p, 240);
      await p.click('[data-act=gaugej001]');
      assert.ok((await p.locator('dialog tbody tr').count()) >= 3);
      const csv = await save(p, () => p.click('dialog >> text=Таблица CSV'), 'g.csv');
      assert.match(fs.readFileSync(csv, 'utf8'), /event,received,value,error/);
      await p.click('dialog .primary');
      await p.evaluate(() => architect.ask('select', { branch: 'main' }));
      assert.equal(await hash(p), a, 'прежняя ветвь при своих законах');
      await p.click('[data-act=ext]');
      await p.waitForSelector('dialog >> text=Гравитационный детектор');
      await p.click('dialog >> text=Описать закон');
      await p.fill('textarea.code', JSON.stringify({ ...exampleLaw, writes: [{ to: 'acceleration', value: 'v' }] }));
      await p.waitForSelector('.preview.bad >> text=нужно «L/T²»');
      await shot(p, 'extension-edit');
      await p.keyboard.press('Escape');
      await p.keyboard.press('Escape');
      await begin2(p, 'merger');
      await p.evaluate(() => architect.app.extensions.enable('wavefronts', false));
      await p.evaluate(() => architect.ask('until', { kinds: ['signal.received'] }));
      await until(p, '(f) => !f.running && f.instruments.some((i) => i.log.length)', 30000);
      assert.equal(await p.evaluate(() => architect.app.waves.length), 0);
      await close(p);
    }
  );
  await check('§15.3 файл из чужой сборки: только просмотр, расчёт не идёт, подмены закона нет', async () => {
    const p = await open({ fresh: true });
    await begin(p);
    await give(p, path.resolve('test/fixtures/alien.universe.json'));
    await p.waitForSelector('dialog >> text=только для просмотра');
    await shot(p, 'snapshot');
    await p.click('dialog .primary');
    await until(p, '(f) => !!f.frozen');
    await p.keyboard.press('Period');
    await p.waitForSelector('#toast, #notice >> text=в сборке нет нужного');
    assert.equal(await F(p, f => f.tick), 0);
    await close(p);
  });
  await check(
    'T34 тезис из Philosynth: чтение документа, две формализации, опыты, сравнение, досье и возврат в документ',
    async () => {
      const p = await open({ fresh: true });
      await begin(p);
      const src = path.resolve('test/fixtures/philosynth-v2.html');
      await give(p, src);
      await p.waitForSelector('#takeDossier');
      assert.match(await p.innerText('dialog'), /PS-6933-6RIK/);
      await p.click('#takeDossier');
      await p.waitForSelector('.thesis-view');
      assert.equal(await p.locator('[data-thesis]').count(), 10);
      await p.click('[data-thesis="О-4"]');
      const add = async (title, meaning) => {
        await p.click('#newFormalization');
        const f = t => p.locator(`dialog >> nth=-1 >> .field:has-text("${t}") input`).first();
        await f('Название').fill(title);
        await f('Что здесь чему').fill(meaning);
        await p.locator('dialog >> nth=-1 >> .field:has-text("Величина") select').selectOption('e');
        await p.locator('dialog >> nth=-1 >> .field:has-text("Знак") select').selectOption('<=');
        await f('Число').fill('0,02');
        await f('В момент').fill('3');
        await p.locator('dialog >> nth=-1 >> .primary').click();
        await p.waitForSelector(`[data-formalization] h3:has-text("${title}")`);
      };
      await add('Круг', 'Первое толкование');
      await add('Тот же мир', 'Второе толкование');
      await p.click('[data-run=f1]');
      await p.waitForSelector('[data-formalization=f1] .good');
      await shot(p, 'thesis');
      await p.click('#compareForms');
      await p.locator('dialog >> nth=-1 >> .primary').click();
      await p.waitForSelector('.thesis-view >> text=совпадают');
      await p.click('[data-formalization=f2] >> text=Открыть мир');
      await until(p, "(f) => f.thesis?.now?.form === 'f2'");
      await step(p, 800);
      await p.click('#recordThesis');
      await p.waitForSelector('[data-formalization=f2] .good');
      const out = await save(p, () => p.click('#saveDossier'), 'd.json'),
        d = JSON.parse(fs.readFileSync(out, 'utf8')).dossier,
        t = d.theses.find(x => x.id === 'О-4');
      assert.deepEqual(
        t.forms.map(x => x.interpretation),
        ['Первое толкование', 'Второе толкование']
      );
      assert.equal(d.experiments.length, 2);
      assert.equal(t.limits.length, 0);
      assert.match(t.interpretation, /Ограничения, преодолеваемые тезисом/);
      await p.click('#giveBack');
      const [dl] = await Promise.all([p.waitForEvent('download'), p.setInputFiles('#philosynthBack', src)]),
        back = path.join(tmp, 'back.html');
      await dl.saveAs(back);
      const text = fs.readFileSync(back, 'utf8');
      assert.ok(text.includes('architect-dossier'));
      await p.click('dialog .icon');
      await p.evaluate(() => architect.ask('thesis.drop'));
      await give(p, back);
      await p.waitForSelector('#takeDossier');
      assert.match(await p.innerText('dialog'), /опытов 2/);
      await close(p);
    }
  );
  await check(
    '§9.4, 13.1 конструктор: вложенный мир и формы в начальном состоянии; внутренний наблюдатель заводит свой мир',
    async () => {
      const p = await open({ fresh: true });
      await p.click('#construct');
      await p.click('[data-base=carriers]');
      await p.click('[data-step-tab="3"]');
      await p.waitForSelector('#carrierPane');
      await shot(p, 'build-carriers');
      await p.locator('#carrierPane button:text-is("Убрать")').first().click();
      assert.equal(await p.locator('#carrierPane li').count(), 2);
      await p.click('[data-step-tab="0"]');
      await p.click('[data-base=nested]');
      await p.click('[data-step-tab="3"]');
      await p.waitForSelector('#nestPane li');
      await p.click('[data-step-tab="4"]');
      await p.click('[data-role=inner]');
      await p.click('#buildWorld');
      await until(p, '(f) => f?.inner?.nested?.sims.length === 1');
      await step(p, 48);
      assert.match(await p.innerText('#inner'), /Ваш вложенный мир/);
      await shot(p, 'inner-nested');
      await close(p);
    }
  );
  for (const [w, h_] of [[360, 740], [768, 1024], [683, 384]])
    await check(
      `ширина ${w}: вложенный мир, формы, расширения и досье помещаются${w === 683 ? ' (200 % на экране 1366)' : ''}`,
      async () => {
        const p = await open({ fresh: true, viewport: { width: w, height: h_ } }),
          fits = () =>
            p.evaluate(
              () =>
                document.documentElement.scrollWidth <= innerWidth &&
                [...document.querySelectorAll('dialog[open]')].every(d => {
                  const r = d.getBoundingClientRect();
                  return r.left >= 0 && r.right <= innerWidth + 1 && d.scrollWidth <= d.clientWidth + 1;
                })
            ),
          look = async n => {
            await p.waitForTimeout(150);
            await shot(p, `${n}-${w}`);
            assert.ok(await fits(), n);
          };
        await begin(p, 'nested');
        await step(p, 60);
        await p.click('#tabs >> text=Свойства');
        await p.locator('#nested').scrollIntoViewIfNeeded();
        await look('nested-panel');
        for (const a of ['copyn0001', 'pacen0001', 'hailn0001', 'newNest', 'ext']) {
          await p.click(`[data-act=${a}]`);
          await look(a);
          await p.keyboard.press('Escape');
        }
        await p.click('[data-act=inn0001]');
        await until(p, '(f) => !!f.domain');
        await look('nested-inside');
        await p.click('.brand');
        await begin(p, 'carriers');
        await until(p, "(f) => f.scenario === 'carriers'");
        if (!(await p.locator('[data-act=rulesx0002]').isVisible())) await p.click('#tabs >> text=Свойства');
        for (const a of ['rulesx0002', 'linksx0002', 'newForm']) {
          await p.click(`[data-act=${a}]`);
          await look(a);
          await p.keyboard.press('Escape');
        }
        await give(p, path.resolve('examples/fracture.thesis.json'));
        await p.click('#takeDossier');
        await p.waitForSelector('.thesis-view');
        await p.locator('[data-thesis]').first().click();
        await look('thesis');
        if (w < 860) {
          const r = await p.locator('.thesis-view .build-pane').boundingBox();
          assert.ok(r.width > w * 0.75, `тезису тесно: ${r.width}`);
        }
        await p.click('#newFormalization');
        await look('formalization');
        await close(p);
      }
    );
}

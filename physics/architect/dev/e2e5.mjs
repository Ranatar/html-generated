// Сквозные проверки R5: событийные миры, роли, червоточина, серии с потоками, редактор сценария, архив, оси и судьба прототипа.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

/** @param k помощники из e2e.mjs: open, begin, until, F, hash, check, shot, tmp */
export async function suite5({ open, begin, until, F, hash, check, shot, tmp }) {
  const file = async (p, run, name) => {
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
    built = async p => {
      if (!(await p.locator('button:text-is("Местный закон")').first().isVisible()))
        await p.click('summary:has-text("Сооружения")');
    },
    close = async p => {
      assert.deepEqual(p.errors, []);
      await p.close();
    };

  const begin2 = async (p, k) => {
    await p.click('.brand');
    await begin(p, k);
    await until(p, `(f) => f.scenario === '${k}'`);
  };
  await check(
    '§6.3, T29 червоточина на странице: два этапа, отмена и смена инструмента сбрасывают точку, груз в пути учтён один раз, разрушение выхода возвращает его',
    async () => {
      const p = await open();
      await begin(p);
      await built(p);
      const draft = () => p.evaluate(() => architect.app.gateDraft),
        a = await hash(p),
        box = await p.locator('#view').boundingBox(),
        put = (x, y) => p.mouse.click(box.x + box.width * x, box.y + box.height * y),
        start = () => p.click('button:text-is("Червоточина")');
      await start();
      await put(0.3, 0.4);
      assert.equal((await draft()).stage, 'b');
      await p.keyboard.press('Escape');
      assert.equal(await draft(), null);
      await start();
      await put(0.3, 0.4);
      await p.click('button:text-is("Добавить тело")');
      await p.waitForFunction(() => architect.app.gateDraft === null);
      await p.keyboard.press('Escape');
      assert.equal(await hash(p), a);
      await start();
      await put(0.3, 0.4);
      await put(0.7, 0.6);
      await shot(p, 'gate-draft');
      await p.click('#openGate');
      await until(p, '(f) => f.structures?.gates.length === 1');
      await start();
      await put(0.3, 0.4);
      await begin2(p, 'wormhole');
      assert.equal(await draft(), null);
      await p.evaluate(() => architect.ask('until', { kinds: ['gate.entered'] }));
      await until(p, '(f) => !f.running && f.structures.transit.length === 1');
      assert.equal(await F(p, f => f.bodies.some(b => b.id === 'b0002')), false);
      await shot(p, 'gate-transit');
      await built(p);
      await p.click('#structures button:text-is("Разрушить Б")');
      await until(
        p,
        "(f) => f.events.some((e) => e.kind === 'gate.returned') && f.bodies.some((b) => b.id === 'b0002')"
      );
      assert.equal(await F(p, f => f.structures.transit.length), 0);
      await close(p);
    }
  );
  await check('§6.3 струна и карта возмущения; украшение карты не даёт; местный закон виден и снимается', async () => {
    const p = await open();
    await begin(p);
    await built(p);
    await p.click('button:text-is("Струна")');
    await p.click('dialog .primary');
    await until(p, '(f) => f.structures?.strings.length === 1');
    await p.click('#map');
    await p.waitForFunction(() => architect.app.map?.cells.some(c => c.share > 0.2));
    await shot(p, 'string-map');
    await p.click('#structures button:text-is("Изменить")');
    await p.selectOption('dialog select', 'decor');
    await p.click('dialog .primary');
    await p.waitForFunction(() => architect.app.map === null && document.querySelector('#map').hidden);
    await p.click('button:text-is("Местный закон")');
    await p.click('dialog .primary');
    await until(p, '(f) => f.structures.zones.length === 1');
    await p.click('#structures button:text-is("Убрать") >> nth=-1');
    await p.click('dialog .primary');
    await until(p, '(f) => f.structures.zones.length === 0');
    await close(p);
  });
  await check(
    '§8.3 событийные миры на экране: сообщение, связь, правка, метка в объёме, агент, остановка субъекта',
    async () => {
      const p = await open();
      await begin(p, 'information');
      await p.click('#nodes button >> nth=0');
      await p.click('#node button:text-is("Отправить сообщение")');
      await p.selectOption('dialog select', 'n0003');
      await p.click('dialog .primary');
      await until(p, "(f) => f.events.some((e) => e.kind === 'packet.sent')");
      await p.selectOption('#until', 'packet');
      await until(p, "(f) => !f.running && f.events.some((e) => e.kind === 'packet.delivered')");
      await shot(p, 'net-information');
      await p.click('#node button:text-is("Связать с другим")');
      await p.selectOption('dialog select', 'n0005');
      await p.click('dialog .primary');
      await until(p, "(f) => f.net.edges.some((e) => e.a === 'n0001' && e.b === 'n0005')");
      await p.click('#node button:text-is("Изменить")');
      await p.selectOption('dialog select', 'xor');
      await p.click('dialog .primary');
      await until(p, "(f) => f.net.raw.n0001.rule === 'xor'");
      await begin2(p, 'holography');
      const at = await p.evaluate(() => {
        const c = document.querySelector('#view').getBoundingClientRect(),
          q = architect.app.frame.net.grid;
        return [c.left + c.width / 4, c.top + c.height / 2, q.marks.length];
      });
      await p.mouse.click(at[0] + 9, at[1] + 9);
      await until(p, `(f) => f.net.grid.marks.length !== ${at[2]}`);
      await shot(p, 'net-holography');
      await begin2(p, 'agent');
      await p.click('#nodes button >> nth=5');
      await p.click('#node button:text-is("Поставить агента")');
      await p.click('dialog .primary');
      await until(p, '(f) => f.net.agents.length === 2');
      await begin2(p, 'panpsychism');
      await p.click('#nodes button >> nth=2');
      await p.click('#node button:text-is("Остановить субъекта")');
      await until(p, '(f) => f.net.subjects[0].running === false');
      await p.waitForSelector('#node button:text-is("Возобновить субъекта")');
      await close(p);
    }
  );
  await check(
    '§8.4 смена парадигмы: новая ветвь, отчёт о потерях, прежняя ветвь цела; в ветвях разные модели',
    async () => {
      const p = await open();
      await begin(p, 'idealism');
      await step(p, 50);
      const a = await hash(p);
      await p.click('#reform');
      await p.selectOption('dialog select', 'information');
      await p.click('dialog .primary');
      await p.waitForSelector('dialog >> text=Потеряно');
      await shot(p, 'net-reform');
      assert.ok((await p.locator('dialog li').count()) > 1);
      await p.keyboard.press('Escape');
      assert.equal(await F(p, f => f.net.kind), 'information');
      await p.evaluate(() => architect.ask('select', { branch: 'main' }));
      await until(p, "(f) => f.net.kind === 'idealism'");
      assert.equal(await hash(p), a);
      await close(p);
    }
  );
  await check(
    '§7.2 браны и квантовая геометрия: запасы сходятся, негодная матрица не принимается, газ возмущается',
    async () => {
      const p = await open();
      await begin(p, 'branes');
      await p.selectOption('#until', 'brane');
      await until(p, '(f) => !f.running && f.cosmos.branes.touches === 1', 30000);
      const [x, y] = await F(p, f => f.cosmos.branes.layers.map(l => l.stock));
      assert.ok(Math.abs(x + y - 12) < 1e-9 && x !== 10);
      await shot(p, 'branes');
      await begin2(p, 'quantum');
      await p.click('#quantum button');
      await p.fill('dialog td input >> nth=0', '0,9');
      await p.waitForSelector('dialog .preview >> text=нужна 1');
      await p.click('dialog .primary');
      await p.waitForSelector('#toast >> text=Сумма');
      await p.fill('dialog td input >> nth=1', '0,1');
      await p.click('dialog .primary');
      await until(p, '(f) => f.cosmos.quantum.matrix[0][0] === 0.9');
      await shot(p, 'quantum');
      await begin2(p, 'starless');
      await p.click('#disturb');
      await p.click('dialog .primary');
      await until(p, "(f) => f.events.some((e) => e.kind === 'grid.disturbed')");
      await p.click('#spectrum');
      await p.waitForSelector('dialog canvas');
      await p.keyboard.press('Escape');
      await close(p);
    }
  );
  await check(
    '§11.1, T32 демиург: предпросмотр цены, списание один раз, запрет лишнего, сравнение без вмешательств',
    async () => {
      const p = await open();
      await begin(p, 'trace');
      await step(p, 300);
      await p.click('.bodies button:has-text("Камень")');
      await p.click('#party button:text-is("Импульс")');
      await p.fill('dialog .vec input >> nth=2', '0,00001');
      await p.waitForSelector('dialog .preview >> text=Цена 1, в запасе 10');
      await p.click('dialog .primary');
      await until(p, '(f) => f.party.left === 9 && f.party.acts === 1');
      const a = await hash(p),
        r = await p.evaluate(() => architect.ask('command', { kind: 'body.remove', payload: { id: 'b0003' } }));
      assert.equal(r.ok, false);
      assert.equal(await hash(p), a);
      await p.click('#party button:text-is("Местный закон")');
      await p.waitForSelector('dialog .preview >> text=Цена 5');
      await p.click('dialog .primary');
      await until(p, '(f) => f.party.left === 4');
      await p.click('#party button:text-is("Местный закон")');
      await p.waitForSelector('dialog .preview >> text=Не хватает запаса');
      await p.keyboard.press('Escape');
      await p.click('#party button:has-text("Чем кончилось")');
      await p.waitForSelector('dialog table');
      await shot(p, 'demiurge');
      await p.keyboard.press('Escape');
      await p.click('#party button:has-text("След в архивах")');
      await p.waitForSelector('dialog >> text=σ');
      await p.keyboard.press('Escape');
      await close(p);
    }
  );
  await check(
    '§10.1, T26 исследователь: страница, подписи, хранилище и файл не выдают тёмного тела до раскрытия',
    async () => {
      const p = await open({ fresh: true });
      await begin(p, 'hidden');
      await p.click('button:text-is("Запустить пробу")');
      await until(p, '(f) => f.study.probes.length === 1');
      await step(p, 400);
      const leak = async () => {
        const t = await p.evaluate(
          () =>
            document.documentElement.outerHTML.replace(/<script[\s\S]*?<\/script>/g, '') +
            JSON.stringify(architect.app.frame) +
            JSON.stringify([...architect.app.raw])
        );
        for (const w of ['Тёмное тело"', 'b0002', 'b0001', 'hidden-0001']) assert.ok(!t.includes(w), w);
      };
      await p.waitForTimeout(300);
      await leak();
      await p.click('[data-tab=log]');
      await p.waitForTimeout(150);
      await leak();
      const f = await file(p, () => p.click('#save'), 'protocol.json');
      assert.ok(!/b0002|Тёмное|hidden-0001/.test(fs.readFileSync(f, 'utf8')));
      await p.click('#exports');
      assert.deepEqual(await p.$$eval('[data-export]', x => x.map(e => e.dataset.export)), ['protocol', 'scene']);
      await p.keyboard.press('Escape');
      await p.click('button:text-is("Сравнить с данными")');
      await p.waitForSelector('#study .preview >> text=χ²');
      await shot(p, 'researcher');
      await p.click('button:text-is("Проверить на новой пробе")');
      await p.click('dialog .primary');
      await p.waitForSelector('#study >> text=Отложенные опыты');
      await leak();
      await p.click('#party button:text-is("Раскрыть мир")');
      await p.click('dialog .primary');
      await until(p, "(f) => !f.sealed && f.bodies.some((b) => b.name === 'Тёмное тело')");
      await p.waitForSelector('#study >> text=Что было скрыто');
      await close(p);
    }
  );
  await check(
    '§11.1, T26 внутренний наблюдатель: только знания группы, просьба выполняется, чужих имён нет',
    async () => {
      const p = await open({ fresh: true });
      await begin(p, 'inner');
      await step(p, 900);
      await p.waitForTimeout(300);
      const t = await p.evaluate(() => document.querySelector('#work').innerText + JSON.stringify(architect.app.frame));
      for (const w of ['Дальнее поселение', 'g0002', 'inner-0001', 'Солнце']) assert.ok(!t.includes(w), w);
      await p.click('button:text-is("Попросить сделать")');
      await p.selectOption('dialog select >> nth=0', 'publish');
      await p.click('dialog .primary');
      await until(p, "(f) => f.inner.order?.deed === 'publish' || f.inner.order === null");
      await p.click('#inner button:text-is("Архив")');
      await p.waitForSelector('dialog table');
      await shot(p, 'inner');
      await p.keyboard.press('Escape');
      await close(p);
    }
  );
  await check('§11.1 архитектор: правка после старта начинает новую ветвь с нуля, прежняя не меняется', async () => {
    const p = await open();
    await p.click('#construct');
    await p.click('[data-step-tab="4"]');
    await p.click('[data-role=architect]');
    await p.waitForTimeout(400);
    await p.click('#buildWorld');
    await until(p, "(f) => f && f.role === 'architect'");
    await step(p, 50);
    const a = await hash(p);
    await p.evaluate(() => architect.ask('command', { kind: 'param.set', payload: { name: 'G', value: 2 } }));
    await until(p, '(f) => f.branches.length === 2 && f.tick === 0 && f.params.G === 2');
    await p.evaluate(() => architect.ask('select', { branch: 'main' }));
    assert.equal(await hash(p), a);
    await close(p);
  });
  await check(
    'T30 на странице: серия в двух потоках, пауза, продолжение в другом числе потоков, строки равны счёту в одном',
    async () => {
      const p = await open();
      await begin(p, 'genesis');
      const q = {
          axes: [
            { name: 'lambda0', values: [0, 0.3] },
            { name: 'c', values: [5, 10] },
          ],
          seeds: 6,
          horizon: 4,
          event: 'life.origin',
        },
        rows = () => p.evaluate(async () => (await architect.ask('batch.rows')).rows);
      await p.evaluate(x => architect.ask('batch.start', { ...x, threads: 0 }), q);
      await until(p, '(f) => !!f.batch?.finished', 60000);
      const one = await rows();
      assert.equal(one.length, 24);
      await p.evaluate(() => architect.ask('batch.stop'));
      await p.click('#series');
      await p.fill('dialog fieldset input', '0; 0,3');
      await p.click('button:text-is("Ещё один параметр")');
      await p.selectOption('dialog select[aria-label="Параметр 2"]', 'c');
      await p.fill('dialog fieldset >> nth=1 >> input', '5; 10');
      await p.fill('dialog label:has-text("Зёрен на сочетание") input', '6');
      await p.fill('dialog label:has-text("Считать до") input', '4');
      await p.click('summary:has-text("Потоки и пределы")');
      await p.fill('dialog label:has-text("Потоков") input', '2');
      await p.waitForSelector('dialog .preview >> text=Опытов 24');
      await shot(p, 'series-plan5');
      await p.click('dialog .row.end .primary');
      await p.click('dialog button:text-is("Пауза")');
      await p.waitForTimeout(400);
      const k = await F(p, f => f.batch.done);
      await p.evaluate(() => architect.ask('batch.threads', { threads: 1 }));
      await p.click('dialog button:text-is("Продолжить")');
      await until(p, '(f) => !!f.batch?.finished', 60000);
      assert.ok(k < 24, 'серия кончилась раньше паузы');
      assert.deepEqual(await rows(), one);
      await p.click('summary:has-text("попарно")');
      await p.waitForSelector('dialog >> text=Второе минус первое');
      await p.waitForTimeout(200);
      await shot(p, 'series5');
      const f = await file(p, () => p.click('button:text-is("Файл серии")'), 'set.series.json');
      await p.keyboard.press('Escape');
      await give(p, f);
      await p.waitForSelector('dialog >> text=Готово: 24');
      await p.keyboard.press('Escape');
      await close(p);
    }
  );
  await check(
    '§12.3 сравнение попарно, раскрытое после конца серии, показывает итог, а не «опытов пока нет»',
    async () => {
      const p = await open();
      await begin(p, 'genesis');
      await p.evaluate(() =>
        architect.ask('batch.start', {
          axes: [{ name: 'c', values: [5, 10] }],
          seeds: 3,
          horizon: 1,
          event: 'life.origin',
          threads: 2,
        })
      );
      await until(p, '(f) => !!f.batch');
      await p.click('#series');
      await p.waitForSelector('dialog summary:has-text("попарно")');
      await p.waitForTimeout(200);
      assert.equal(await F(p, f => f.batch.done), 0);
      await p.evaluate(() => architect.ask('batch.threads', { threads: 0 }));
      await until(p, '(f) => !!f.batch?.finished', 60000);
      await p.click('summary:has-text("попарно")');
      await p.waitForSelector('dialog >> text=Второе минус первое', { timeout: 5000 });
      await close(p);
    }
  );
  await check('§14.1 архив опыта: всё внутри, открывается и повторяется; испорченный отвергнут, мир цел', async () => {
    const p = await open();
    await begin(p);
    await step(p, 200);
    await p.evaluate(() => architect.ask('pairSpeed', { factor: 0.8, inCopy: true, from: 'main', tick: 0 }));
    await step(p, 100);
    const a = await hash(p);
    await p.click('#exports');
    const f = await file(p, () => p.click('[data-export=archive]'), 'x.experiment.zip'),
      bytes = fs.readFileSync(f);
    for (const n of [
      'manifest.json',
      'experiment.json',
      'log.json',
      'report.md',
      'metrics.csv',
      'observations.csv',
      'chart.svg',
    ])
      assert.ok(bytes.includes(n), n);
    await give(p, f);
    await p.waitForSelector('dialog >> text=все контрольные хеши совпали');
    await p.click('dialog .primary');
    await until(p, '(f) => f.branches.length === 2');
    assert.equal(await hash(p), a);
    const bad = Buffer.from(bytes);
    bad[Math.floor(bad.length / 2)] ^= 255;
    fs.writeFileSync(path.join(tmp, 'bad.experiment.zip'), bad);
    await give(p, path.join(tmp, 'bad.experiment.zip'));
    await p.waitForSelector('dialog >> text=Архив не открыт');
    await p.keyboard.press('Escape');
    assert.equal(await hash(p), a);
    await close(p);
  });
  await check(
    '§11.4 редактор сценария: условие, ограничение, три пробы из ветвей, каталог переживает перезагрузку, задача без решений',
    async () => {
      const p = await open({ fresh: true });
      await begin(p);
      await p.click('#scenario');
      await p.fill('#scenarioTitle', 'Вытянуть орбиту');
      await p.keyboard.press('Tab');
      await p.click('[data-add=done]');
      await p.click('[data-condition=interval]');
      const last = s => p.locator('dialog[open]').last().locator(s);
      await last('select').first().selectOption('e');
      await last('label:has-text("Порог") input').fill('0,3');
      await last('label:has-text("Сколько держаться") input').fill('0,5');
      await last('.primary').click();
      await p.waitForSelector('dialog >> text=«Эксцентриситет» не меньше 0,3');
      await p.fill('dialog label:has-text("Вмешательств не больше") input', '2');
      await p.keyboard.press('Tab');
      await p.fill('dialog label:has-text("Срок") input', '3');
      await p.keyboard.press('Tab');
      await p.click('dialog button:text-is("Сыграть")');
      await until(p, "(f) => f.tasks[0]?.kind === 'scenario.goal' && f.party.rules?.max === 2");
      await p.evaluate(() => architect.ask('stops', { on: false }));
      const play = async (factor, kind) => {
        if (factor)
          await p.evaluate(x => architect.ask('pairSpeed', { factor: x, inCopy: true, from: 'main', tick: 0 }), factor);
        await step(p, 800);
        await p.click('#scenario');
        await p.click(`[data-trial=${kind}]`);
        await p.keyboard.press('Escape');
      };
      await play(0.8, 'success');
      await play(0.9, 'near');
      await p.evaluate(() => architect.ask('select', { branch: 'main' }));
      await play(null, 'bypass');
      await p.click('#scenario');
      await p.click('#verifyScenario');
      await p.waitForSelector('dialog .diags li');
      assert.match(await p.innerText('dialog .diags'), /Все три пробы прошли/);
      await shot(p, 'editor');
      const f = await file(p, () => p.click('button:text-is("Задача без ответов")'), 'z.scenario.json');
      assert.equal(JSON.parse(fs.readFileSync(f, 'utf8')).scenario.trials, undefined);
      await p.click('button:text-is("В каталог")');
      await p.waitForSelector('#toast >> text=каталоге');
      await p.reload();
      await p.click('#shelf .card >> text=Вытянуть орбиту');
      await until(p, "(f) => f && f.tasks?.[0]?.label === 'Новая цель'");
      await p.click('.brand');
      await give(p, f, '#home >> text=Открыть файл');
      await p.waitForSelector('dialog >> text=решения в файле нет');
      await p.click('dialog .primary');
      await until(p, "(f) => f.tasks[0]?.kind === 'scenario.goal' && f.tick === 0");
      await close(p);
    }
  );
  await check('§8.2, 8.4 оси мира: противоречие названо, ближайшая модель открывается', async () => {
    const p = await open();
    await p.click('#axes');
    await p.selectOption('dialog [data-axis=arrows]', 'both');
    await p.waitForSelector('dialog .diags .error >> text=физический счёт закрыт');
    await p.selectOption('dialog select >> nth=0', 'process');
    await p.waitForSelector('dialog .diags .good');
    await shot(p, 'axes');
    await p.click('dialog button:text-is("Процессуальная философия")');
    await until(p, "(f) => f?.net?.kind === 'process'");
    await close(p);
  });
  await check(
    '§16.3 возможности прототипа: у каждого пункта есть судьба, все ссылки ведут в работающие миры',
    async () => {
      const p = await open();
      const go = async () => {
        await p.click('text=Справка');
        await p.click('#fates');
      };
      await go();
      const n = await p.locator('.fates li').count();
      assert.equal(await p.locator('.fates .fate').count(), n);
      assert.ok(n >= 55);
      await shot(p, 'prototype');
      const links = await p.locator('.fates .link').count(),
        seen = new Set();
      for (let i = 0; i < links; i++) {
        await p.locator('.fates .link').nth(i).click();
        await p.waitForFunction(
          () => !document.querySelector('#work').hidden || !document.querySelector('#lab').hidden
        );
        seen.add(
          await p.evaluate(() => (document.querySelector('#lab').hidden ? architect.app.frame.scenario : 'lab'))
        );
        await p.keyboard.press('Escape');
        await p.evaluate(() => {
          [...document.querySelectorAll('dialog')].forEach(d => d.close());
        });
        await p.click(
          await p.evaluate(() => (document.querySelector('#lab').hidden ? '#top .brand' : '.lab-top .brand'))
        );
        await go();
      }
      assert.ok(seen.size > 20);
      await close(p);
    }
  );
  await check('§8.2 тема меняет только страницу и запоминается; паспорта всех шестнадцати пресетов', async () => {
    const p = await open({ fresh: true });
    await begin(p);
    await step(p, 10);
    const a = await hash(p);
    await p.click('#look');
    await p.selectOption('#theme', 'panpsychism');
    assert.equal(
      await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--brass')),
      '#90ff90'
    );
    await p.keyboard.press('Escape');
    assert.equal(await hash(p), a);
    await shot(p, 'theme');
    await p.reload();
    await p.waitForSelector('[data-scenario]');
    assert.equal(await p.evaluate(() => architect.app.theme), 'panpsychism');
    await p.click('text=Справка');
    await p.click('dialog button:text-is("Паспорта моделей")');
    assert.ok((await p.locator('dialog .passport').count()) >= 16);
    await close(p);
  });
  for (const [w, h_] of [[360, 740], [768, 1024], [683, 384]])
    await check(
      `ширина ${w}: событийный мир, роль и серия помещаются${w === 683 ? ' (200 % на экране 1366)' : ''}`,
      async () => {
        const p = await open({ fresh: true, viewport: { width: w, height: h_ } }),
          fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          box = async n => {
            assert.ok(await fits(), n);
            const r = await p.locator('dialog[open]').last().boundingBox();
            assert.ok(r.x >= 0 && r.x + r.width <= w + 1, n);
          };
        for (const k of ['information', 'trace', 'hidden']) {
          if (k !== 'information') await p.click('.brand');
          await begin(p, k);
          await until(p, `(f) => f.scenario === '${k}'`);
          assert.ok(await fits(), k);
          await p.waitForTimeout(150);
          await shot(p, `${k}-${w}`);
          for (const t of ['Опыт', 'Свойства']) {
            await p.click(`#tabs >> text=${t}`);
            await p.waitForTimeout(120);
            await shot(p, `${k}-${w}-${t}`);
            assert.ok(await fits(), `${k} ${t}`);
            await p.click(`#tabs >> text=${t}`);
          }
        }
        await p.click('.brand');
        await begin(p);
        await until(p, "(f) => f.scenario === 'orbit'");
        await p.click('#tabs >> text=Опыт');
        await p.click('#series');
        await p.waitForTimeout(150);
        await shot(p, `series-${w}`);
        await box('серия');
        await p.keyboard.press('Escape');
        await p.click('#scenario');
        await shot(p, `editor-${w}`);
        await box('редактор');
        await p.keyboard.press('Escape');
        await p.click('.brand');
        await p.click('#axes');
        await shot(p, `axes-${w}`);
        await box('оси');
        await close(p);
      }
    );
}

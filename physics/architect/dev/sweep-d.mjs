// Независимая проверка D в браузере: §11.1, 11.2, 11.4, 13, 16.2. Падающие строки — расхождения с планом.
// Запуск: node dev/sweep-D.mjs; часть — ONLY='регулярное выражение'.
import assert from 'node:assert/strict';
import path from 'node:path';
import { launch, open, begin, F, until, step } from './sweep-kit.mjs';
const b = await launch();
let bad = 0,
  n = 0;
async function check(name, opts, f) {
  if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) return;
  n++;
  const p = await open(b, opts);
  p.setDefaultTimeout(8000);
  try {
    await f(p);
    console.log('✓ ' + name);
  } catch (e) {
    bad++;
    console.log(`✗ ${name}\n    ${e.message.replace(/\s+/g, ' ').slice(0, 420)}`);
  }
  await p.context().close();
}
const pick = (p, id) =>
  p.evaluate(k => {
    architect.app.selected = k;
    architect.app.listeners.forEach(g => g());
  }, id);
const phone = { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true };
const seen = (p, s) =>
  p.evaluate(
    q =>
      [...document.querySelectorAll(q)].some(e => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1;
      }),
    s
  );

// ---------- открытие ----------
await check(
  '§13.1 файл, открытый первым делом, входит без ошибки: камера охватывает мир, фокус на сцене',
  {},
  async p => {
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('#home button:has-text("Открыть файл")')]);
    await fc.setFiles(path.resolve(new URL('../examples/solar.universe.json', import.meta.url).pathname));
    await p.waitForSelector('dialog .primary');
    await p.click('dialog .primary');
    await until(p, '(f) => f && !f.empty');
    await p.waitForTimeout(400);
    assert.deepEqual(p.errors, []);
    assert.equal(await p.evaluate(() => document.activeElement.id), 'view');
  }
);
await check('§13.1 «Продолжить» после перезагрузки показывает мир, а не пустую сцену', {}, async p => {
  await begin(p, 'galaxies');
  await step(p, 20);
  await p.evaluate(() => document.querySelector('.brand').click());
  await p.waitForTimeout(200);
  await begin(p, 'orbit');
  await p.reload();
  await p.click('.slots button');
  await until(p, '(f) => f && !f.empty');
  await p.waitForTimeout(600);
  assert.deepEqual(p.errors, []);
  assert.ok(
    await p.evaluate(() =>
      architect.app.frame.bodies
        .filter(q => q.galaxy)
        .every(q => {
          const s = architect.app.camera.project(q.x),
            r = document.querySelector('#view').getBoundingClientRect();
          return s && s.x > 0 && s.x < r.width && s.y > 0 && s.y < r.height;
        })
    ),
    'галактики за краем сцены'
  );
});
await check('§13.1 у сохранения видны дата, версия, такт и состояние совместимости', {}, async p => {
  await begin(p);
  await step(p, 5);
  await p.evaluate(() => document.querySelector('.brand').click());
  await p.waitForTimeout(200);
  await begin(p, 'nova');
  await p.reload();
  await p.waitForSelector('.slots button');
  const t = await p.innerText('.slots');
  assert.match(t, /\d\d\.\d\d\.\d{4}.*такт \d+.*сборка \d/);
  assert.match(t, /совмест/i);
});

// ---------- §11.2 ----------
await check('§11.2 стрелки скоростей видны у обоих тел', {}, async p => {
  await begin(p);
  assert.equal(
    await p.evaluate(() => {
      let k = 0;
      const P = CanvasRenderingContext2D.prototype,
        old = P.stroke;
      P.stroke = function (...a) {
        if (Math.abs(this.lineWidth - 1.6) < 0.01) k++;
        return old.apply(this, a);
      };
      architect.app.paint();
      P.stroke = old;
      return k;
    }),
    2
  );
});
await check('§11.2 подсказка даёт число: круговая скорость ≈ 1,0005', {}, async p => {
  await begin(p);
  for (let i = 0; i < 3; i++) await p.click('.task button:has-text("Подсказка")');
  assert.match(await p.innerText('#work'), /1,000[45]/);
});
await check('§11.2 показана фаза обращения', {}, async p => {
  await begin(p);
  await step(p, 300);
  assert.match(await p.innerText('#work'), /Фаза|фаза|Истинная аномалия/);
});
await check('§11.2 помощь можно скрыть', {}, async p => {
  await begin(p);
  await p.click('.task button:has-text("Подсказка")');
  assert.ok((await p.locator('#left button:visible', { hasText: /скрыть|убрать/i }).count()) > 0);
});

// ---------- роли и каталог ----------
await check('§11.1 демиург до подтверждения видит цену нового тела и кого оно затронет', {}, async p => {
  await begin(p, 'trace');
  await step(p, 300);
  await p.locator('#view').focus();
  await p.keyboard.press('n');
  await p.waitForTimeout(300);
  assert.match(await p.innerText('#draft'), /Цена 3/);
});
await check('§11.4 Солнечная система: у выбранной планеты виден период обращения', {}, async p => {
  await begin(p, 'solar');
  await pick(p, 'b0005');
  assert.match(await p.innerText('#right'), /Период\s+1,88/);
});
await check('§13.1 экран пары не пишет бессмыслицу, когда тела совпали (после сверхновой)', {}, async p => {
  await begin(p, 'nova');
  await p.evaluate(() => architect.ask('until', { kinds: ['star.supernova'] }));
  await until(p, "(f) => !f.running && f.tasks[0].status === 'done'");
  await p.waitForTimeout(300);
  assert.ok(
    !(await p.locator('#pair').isVisible()) || !/почти круг/.test(await p.innerText('#pair')),
    'пара на нулевом расстоянии: «почти круг», период 0, энергия ∞'
  );
});
await check('§13.1 итог задания: рядом повтор, ветвь и выгрузка', {}, async p => {
  await begin(p, 'nova');
  await step(p, 340);
  await until(p, "(f) => f.tasks[0].status === 'done'");
  await p.waitForTimeout(200);
  const t = await p.evaluate(
    () => document.querySelector('.task').innerText + document.querySelector('#notice').innerText
  );
  assert.match(t, /Повтор|Ещё раз|Заново/i);
});
await check('§13.1 сравнение ветвей называет, какой параметр изменён', {}, async p => {
  await begin(p);
  await p.evaluate(() =>
    architect.ask('fork', {
      from: 'main',
      tick: 0,
      name: 'Копия',
      commands: [{ kind: 'param.set', payload: { name: 'G', value: 2 } }],
    })
  );
  await step(p, 50);
  await p.click('[data-tab=table]');
  await p.waitForTimeout(500);
  assert.match(await p.innerText('#dock table'), /Гравитационная|G/);
});
await check('§13.1 два мира показаны рядом, камера общая или независимая', {}, async p => {
  await begin(p);
  await p.evaluate(() => architect.ask('fork', { from: 'main', tick: 0, name: 'Копия' }));
  await p.click('[data-tab=table]');
  await p.waitForTimeout(300);
  assert.ok(
    await p.evaluate(() =>
      [...document.querySelectorAll('#work button,#work select,#work label')].some(e =>
        /рядом|две сцены|камер/i.test(e.innerText)
      )
    ),
    'нет ни второй сцены, ни выбора камеры'
  );
});

// ---------- редактор ----------
await check('§13.2 недопустимая масса нового тела отмечена до подтверждения', {}, async p => {
  await begin(p);
  await p.locator('#view').focus();
  await p.keyboard.press('n');
  const m = p.locator('#draft .two input').first();
  await m.fill('-5');
  await m.press('Enter');
  await p.waitForTimeout(150);
  assert.ok(
    await p.evaluate(
      () => !!document.querySelector('#draft [aria-invalid=true]') || /масс/i.test(architect.app.toast?.message ?? '')
    ),
    'поле приняло −5 молча'
  );
});
await check('§13.2 отказ по отрицательной массе говорит о массе', {}, async p => {
  await begin(p);
  await p.locator('#view').focus();
  await p.keyboard.press('n');
  const m = p.locator('#draft .two input').first();
  await m.fill('-5');
  await m.press('Enter');
  await p.click('#draft .primary');
  await p.waitForTimeout(200);
  assert.match(await p.evaluate(() => architect.app.toast?.message ?? ''), /масс/i);
});
await check('§13.2 параллельный луч: предложено изменить плоскость', {}, async p => {
  await begin(p);
  await p.locator('#view').focus();
  await p.keyboard.press('n');
  await p.evaluate(() => {
    const c = architect.app.camera;
    c.state.phi = Math.PI / 2;
    c.rotate(0, 0);
    architect.app.toast = null;
  });
  const r = await p.locator('#view').boundingBox();
  await p.mouse.click(r.x + r.width * 0.5, r.y + r.height * 0.5);
  await p.waitForTimeout(150);
  assert.match(
    await p.evaluate(() => (architect.app.toast?.message ?? '') + document.querySelector('#draft').innerText),
    /плоскост[ьи].*(измен|выбер|друг)|парал|ребр/i
  );
});
await check('§13.2 удаление обитаемой планеты называет последствия', {}, async p => {
  await begin(p, 'lastlight');
  await pick(p, 'b0003');
  await p.locator('#view').focus();
  await p.keyboard.press('Delete');
  await p.waitForSelector('dialog');
  assert.match(await p.innerText('dialog'), /групп|люд|погиб/i);
});
await check('§13.2 подсказка об отмене называет существующую кнопку', {}, async p => {
  await begin(p);
  await pick(p, 'b0002');
  await p.locator('#view').focus();
  await p.keyboard.press('Delete');
  await p.waitForSelector('dialog');
  const said = /кнопкой «Вернуть»/.test(await p.innerText('dialog'));
  await p.click('dialog .primary');
  await p.waitForTimeout(200);
  assert.ok(
    !said ||
      (await p.evaluate(() => [...document.querySelectorAll('button')].some(e => /^Вернуть$/.test(e.innerText)))),
    'кнопки «Вернуть» на странице нет'
  );
});
await check('§13.2 перетаскивание камеры не ставит тело', {}, async p => {
  await begin(p);
  await p.locator('#view').focus();
  await p.keyboard.press('n');
  const a = await p.evaluate(() => JSON.stringify(architect.app.draft.x)),
    r = await p.locator('#view').boundingBox();
  await p.mouse.move(r.x + 200, r.y + 200);
  await p.mouse.down();
  await p.mouse.move(r.x + 320, r.y + 240, { steps: 5 });
  await p.mouse.up();
  assert.equal(await p.evaluate(() => JSON.stringify(architect.app.draft.x)), a);
  assert.equal(await F(p, f => f.total), 2);
});

// ---------- клавиатура и чтение с экрана ----------
await check('§13.3 пробел на заголовке раздела раскрывает его, а не запускает мир', {}, async p => {
  await begin(p);
  const s = p.locator('#right details > summary').last(),
    o = await s.evaluate(e => e.parentNode.open);
  await s.focus();
  await p.keyboard.press('Space');
  await p.waitForTimeout(200);
  assert.equal(await F(p, f => f.running), false, 'мир запущен');
  assert.equal(await s.evaluate(e => e.parentNode.open), !o);
});
await check('§13.3 клавиши 1–9 и 0 что-нибудь выбирают', {}, async p => {
  await begin(p);
  await pick(p, 'b0002');
  const state = () =>
      p.evaluate(() =>
        JSON.stringify([
          architect.app.dockTab,
          architect.app.draft,
          architect.app.selected,
          architect.app.gateDraft,
          document.querySelectorAll('dialog').length,
        ])
      ),
    dead = [];
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']) {
    await p.locator('#view').focus();
    const a = await state();
    await p.keyboard.press(k);
    await p.waitForTimeout(60);
    if ((await state()) === a && k !== '1') dead.push(k);
    if (await p.locator('dialog[open]').count()) {
      await p.keyboard.press('Escape');
      await p.waitForTimeout(60);
    }
  }
  assert.deepEqual(dead, []);
});
await check('§13.3 после H видна кнопка возврата', {}, async p => {
  await begin(p);
  await p.keyboard.press('h');
  await p.waitForTimeout(100);
  assert.ok((await p.locator('button:visible', { hasText: /панел|вернуть вид/i }).count()) > 0);
});
await check('§13.3 часы мира не объявляются вслух на каждом кадре', {}, async p => {
  await begin(p);
  const c = await p.context().newCDPSession(p),
    { root } = await c.send('DOM.getDocument'),
    { nodeId } = await c.send('DOM.querySelector', { nodeId: root.nodeId, selector: '.clock' }),
    { nodes } = await c.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false });
  assert.notEqual(
    nodes[0].properties?.find(q => q.name === 'live')?.value.value,
    'polite',
    '<output> — живая область, меняется 6–8 раз в секунду'
  );
});
await check('§13.3 ветви на графике различимы не только цветом', {}, async p => {
  await begin(p);
  for (const v of [0.8, 1.5])
    await p.evaluate(k => architect.ask('pairSpeed', { factor: k, inCopy: true, from: 'main', tick: 0 }), v);
  await step(p, 200);
  await p.click('[data-tab=chart]');
  await p.waitForTimeout(500);
  const d = await p.evaluate(() => {
    const out = [],
      P = CanvasRenderingContext2D.prototype,
      old = P.stroke;
    P.stroke = function (...a) {
      if (this.canvas.className === 'chart' && (this.lineWidth === 2 || Math.abs(this.lineWidth - 1.4) < 0.01))
        out.push(this.getLineDash().join());
      return old.apply(this, a);
    };
    architect.app.listeners.forEach(g => g());
    P.stroke = old;
    return out;
  });
  assert.equal(d.length, 3);
  assert.equal(new Set(d).size, 3, 'штрихи: ' + d.map(x => x || 'сплошная').join(' | '));
});
await check('§13.3 справка составлена из реестра и закрывается с возвратом фокуса', {}, async p => {
  await begin(p);
  await p.locator('#taskNew').focus();
  await p.keyboard.press('F1');
  await p.waitForSelector('dialog .keys');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(100);
  assert.equal(await p.evaluate(() => document.activeElement.id), 'taskNew');
});

// ---------- телефон ----------
await check('§13.1 на 360 px постоянно видны пауза, шаг, скорость, время и ветвь', phone, async p => {
  await begin(p);
  const miss = [];
  for (const [k, s] of [
    ['пауза', '#tabs .primary'],
    ['скорость', '[aria-label="Скорость просмотра"]'],
    ['время', '.clock'],
    ['ветвь', '.names .on, .branch-now'],
    ['роль', '.role'],
  ])
    if (!(await seen(p, s))) miss.push(k);
  if (!(await p.locator('button:visible', { hasText: /^Такт$/ }).count())) miss.push('шаг');
  assert.deepEqual(miss, []);
});
await check('§13.3 на сенсорном экране есть кнопка возврата правки', phone, async p => {
  await begin(p);
  await p.evaluate(() => architect.ask('command', { kind: 'body.edit', payload: { id: 'b0002', set: { m: 0.002 } } }));
  for (const k of ['left', 'right', 'dock']) {
    await p.evaluate(q => {
      architect.app.panel = q;
      architect.app.listeners.forEach(g => g());
    }, k);
    if (await p.locator('button:visible', { hasText: /^(Вернуть|Отменить правку|Возврат)/ }).count()) return;
  }
  throw new Error('возврат есть только на Ctrl+Z');
});
await check('§13.3 на сенсорном экране доступны диагностика и скрытие панелей', phone, async p => {
  await begin(p);
  await p.click('#look');
  assert.match(await p.innerText('dialog'), /диагност|панел/i);
});
await check('§13.3 цели не меньше 44×44', phone, async p => {
  await begin(p);
  const out = new Set();
  for (const k of [null, 'left', 'right', 'dock']) {
    await p.evaluate(q => {
      architect.app.panel = q;
      architect.app.listeners.forEach(g => g());
    }, k);
    for (const s of await p.evaluate(() =>
      [...document.querySelectorAll('button,select,input[type=checkbox]')]
        .filter(e => e.offsetParent && getComputedStyle(e).opacity !== '0')
        .map(e => [e, (e.closest('label') ?? e).getBoundingClientRect()])
        .filter(([, r]) => r.width && (r.width < 43.5 || r.height < 43.5))
        .map(([e, r]) => `${e.innerText || e.type} ${Math.round(r.width)}×${Math.round(r.height)}`)
    ))
      out.add(s);
  }
  assert.deepEqual([...out], []);
});
await check('§13.3 щипок меняет масштаб, два пальца сдвигают, один вращает', phone, async p => {
  await begin(p);
  const c = await p.context().newCDPSession(p),
    cam = () => p.evaluate(() => ({ ...architect.app.camera.state })),
    t = (type, pts) =>
      c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const a = await cam();
  await t('touchStart', [[150, 300]]);
  for (let i = 1; i < 6; i++) await t('touchMove', [[150 + 12 * i, 300]]);
  await t('touchEnd', []);
  const q = await cam();
  assert.notEqual(a.theta, q.theta);
  assert.equal(a.distance, q.distance);
  await t('touchStart', [[120, 300], [200, 300]]);
  for (let i = 1; i < 6; i++)
    await t('touchMove', [[120 - 8 * i, 300], [200 + 8 * i, 300]]);
  await t('touchEnd', []);
  const r = await cam();
  assert.ok(r.distance < q.distance);
  await t('touchStart', [[120, 300], [200, 300]]);
  for (let i = 1; i < 6; i++)
    await t('touchMove', [[120, 300 + 8 * i], [200, 300 + 8 * i]]);
  await t('touchEnd', []);
  assert.notDeepEqual((await cam()).target, r.target);
  assert.equal(await F(p, f => f.total), 2);
});
await check(
  '§16.2 масштаб 200 %: вкладки истории помещаются',
  { viewport: { width: 683, height: 384 }, deviceScaleFactor: 2 },
  async p => {
    await begin(p);
    await p.locator('#tabs button', { hasText: 'История' }).click();
    await p.waitForTimeout(150);
    const [s, c] = await p.evaluate(() => {
      const d = document.querySelector('#dock');
      return [d.scrollWidth, d.clientWidth];
    });
    assert.ok(s <= c, `содержимое ${s} px в панели ${c} px`);
  }
);
await check('§13.3 спокойный режим гасит вспышку', {}, async p => {
  await begin(p, 'nova');
  await step(p, 340);
  await until(p, "(f) => f.tasks[0].status === 'done'");
  await p.waitForTimeout(200);
  const glow = () =>
    p.evaluate(() => {
      architect.app.paint();
      const c = document.querySelector('#view'),
        d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let s = 0;
      for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2];
      return s;
    });
  const loud = await glow();
  await p.evaluate(() => {
    architect.app.calm = true;
  });
  assert.ok((await glow()) < loud);
});
console.log(`\n${n - bad} из ${n} прошли`);
await b.close();
process.exitCode = bad ? 1 : 0;

// Сквозная проверка собранной страницы в Chromium: запуск с диска без сети, маршрут, ввод, экраны, отказы, дворец памяти.
import { launch, serve } from './browser.mjs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';
const page0 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../mansion.html'),
  out = process.argv[2] || '/tmp/e2e';
fs.mkdirSync(out, { recursive: true });
let bad = 0;
const ok = (n, c, d = '') => {
  console.log((c ? '✓ ' : '✗ ') + n + (d !== '' ? ` — ${d}` : ''));
  if (!c) bad++;
};
const { browser } = await launch();
const ready = p =>
  p.waitForFunction(() => document.body.dataset.state === 'ready' || document.body.dataset.state === 'fallback', null, {
    timeout: 240000,
  });
const watch = p => {
  const e = [];
  p.on('pageerror', x => e.push(x.message));
  p.on('console', m => {
    if (m.type() === 'error') e.push(m.text());
  });
  return e;
};
const idle = p => p.waitForFunction(() => !villa.rig.busy && !villa.S.target, null, { timeout: 240000, polling: 100 });
{
  // 1. с диска, без единого сетевого запроса
  const p = await browser.newPage({ viewport: { width: 640, height: 400 } }),
    e = watch(p),
    net = [];
  p.on('request', r => {
    if (/^https?:/.test(r.url())) net.push(r.url());
  });
  const t = Date.now();
  await p.goto(pathToFileURL(page0) + '?q=eco&dpr=0.5&fix');
  await ready(p);
  ok(
    'страница открывается с диска',
    (await p.evaluate(() => document.body.dataset.state)) === 'ready',
    `${Date.now() - t} мс до первого кадра`
  );
  ok('сеть не нужна', net.length === 0, net[0] || '');
  ok('запечённый свет подошёл к сетке', await p.evaluate(() => villa.stats().baked));
  ok(
    'шрифт встроен',
    await p.evaluate(() => document.fonts.load('600 20px Cormorant', 'Дворец').then(f => f.length > 0))
  );
  // 2. маршрут кнопкой «Дальше»: каждый шаг доходит, соседние — пешком
  const seen = [];
  let walked = 0;
  await p.click('[data-mode=visit]');
  await idle(p);
  const n = await p.evaluate(() => villa.ROUTE.length);
  for (let i = 1; i < n; i++) {
    await p.click('#b-next');
    if (await p.evaluate(() => villa.rig.move && villa.rig.move.kind === 'walk')) walked++;
    await p.evaluate(() => {
      const m = villa.rig.move;
      if (m) m.dur = Math.min(m.dur, 700);
    });
    await idle(p);
    seen.push(await p.evaluate(() => villa.S.view));
  }
  ok(
    'маршрут проходится кнопкой «Дальше»',
    JSON.stringify(seen) === JSON.stringify((await p.evaluate(() => villa.ROUTE)).slice(1)),
    seen.join(' → ')
  );
  ok('соседние точки соединены ходьбой', walked === n - 1, `${walked} из ${n - 1}`);
  // 3. восемь прежних видов с клавиатуры
  const got = [];
  for (let k = 1; k <= 8; k++) {
    await p.keyboard.press(String(k));
    await p.evaluate(() => {
      const m = villa.rig.move;
      if (m) m.dur = Math.min(m.dur, 700);
    });
    await idle(p);
    got.push(await p.evaluate(() => (villa.S.mode === 'orbit' ? 'front' : villa.S.view)));
  }
  ok(
    'клавиши 1–8 открывают прежние виды',
    got.join() === 'front,foyer,living,dining,kitchen,bedroom,bath,garden',
    got.join(' ')
  );
  // 4. быстрые команды и повтор
  await p.evaluate(() => {
    villa.goTo('living');
    villa.goTo('foyer');
    villa.goTo('bedroom');
  });
  await idle(p);
  ok('A → B → C кончается в C', await p.evaluate(() => villa.S.view === 'bedroom' && villa.rig.pos[1] > 4));
  await p.evaluate(() => villa.goTo('bedroom'));
  await idle(p);
  ok(
    'повторный выбор не ломает камеру',
    await p.evaluate(() => villa.S.view === 'bedroom' && Number.isFinite(villa.rig.yaw))
  );
  await p.keyboard.press('m');
  await idle(p);
  ok(
    'план открывается клавишей',
    await p.evaluate(() => villa.S.mode === 'plan' && villa.S.floor === 1 && villa.engine.G.uCut.value < 10)
  );
  await p.keyboard.press('v');
  await idle(p);
  ok(
    'возврат из плана восстанавливает оболочку и точку',
    await p.evaluate(
      () => villa.S.view === 'bedroom' && villa.engine.G.uCut.value > 1e6 && !villa.engine.sections.visible
    )
  );
  await p.keyboard.press('ArrowLeft');
  const y = await p.evaluate(() => villa.rig.yaw);
  await p.keyboard.press('ArrowLeft');
  ok('стрелки поворачивают взгляд', await p.evaluate(v => villa.rig.yaw !== v, y));
  await p.evaluate(() => {
    villa.time.setMode('stand');
    villa.setHour(12, true);
  });
  await p.keyboard.press('l');
  ok('вечер включается', await p.evaluate(() => villa.S.hour === 20.5 && villa.engine.air.sun === 0));
  await p.keyboard.press('l');
  await p.click('#b-light');
  await p.locator('#hour').fill('9');
  await p.waitForTimeout(900);
  ok(
    'ползунок часа двигает солнце на восток и обновляет отражения',
    await p.evaluate(
      () =>
        villa.engine.sun.position.x > 20 &&
        !villa.engine.stale &&
        document.querySelector('#b-light').textContent === '9:00'
    )
  );
  await p.click('[data-hour="15.2"]');
  await p.keyboard.press('Escape');
  await p.keyboard.press('o');
  await idle(p);
  for (const k of ['long', 'cross']) {
    await p.evaluate(k => villa.plan(k), k);
    await idle(p);
    await p.waitForTimeout(600);
  }
  ok(
    'вертикальные разрезы открываются',
    await p
      .waitForFunction(() => villa.engine.G.uCutN.value.z !== 0 && villa.engine.sections.visible, null, {
        timeout: 15000,
      })
      .then(
        () => true,
        () => false
      ),
    await p.evaluate(() => JSON.stringify([villa.S.floor, villa.rig.plan.floor, villa.rig.mode]))
  );
  await p.evaluate(() => villa.goTo('foyer'));
  await idle(p);
  // 5. остановка на полпути
  await p.evaluate(() => {
    villa.goTo('foyer');
  });
  await idle(p);
  await p.evaluate(() => {
    villa.goTo('landing');
  });
  await p.waitForTimeout(1500);
  await p.keyboard.press('Escape');
  const st = await p.evaluate(() => ({ b: villa.rig.busy, y: villa.rig.pos[1], v: villa.S.zone }));
  ok('Esc останавливает на полпути, дальше можно идти', !st.b && !!st.v, `высота ${st.y.toFixed(2)}`);
  await p.evaluate(() => villa.goTo('landing'));
  await p.evaluate(() => {
    const m = villa.rig.move;
    if (m) m.dur = 700;
  });
  await idle(p);
  ok('после остановки путь продолжается', await p.evaluate(() => villa.S.view === 'landing'));
  // 6. щипок → один палец, затем отмена
  const g = await p.evaluate(() => {
    villa.orbit();
    const c = document.getElementById('stage');
    c.setPointerCapture = () => {};
    villa.rig.move = null;
    const f = (t, id, x, y) =>
        c.dispatchEvent(
          new PointerEvent(t, {
            pointerId: id,
            clientX: x,
            clientY: y,
            buttons: 1,
            bubbles: true,
            pointerType: 'touch',
          })
        ),
      r = villa.rig,
      o = [];
    r.mode = 'orbit';
    const d0 = r.orbit.dist;
    f('pointerdown', 1, 100, 200);
    f('pointerdown', 2, 200, 200);
    f('pointermove', 2, 300, 200);
    o.push(r.orbit.dist < d0);
    f('pointerup', 2, 300, 200);
    const a = r.orbit.az;
    f('pointermove', 1, 140, 200);
    o.push(r.orbit.az !== a);
    f('pointercancel', 1, 140, 200);
    const b = r.orbit.az;
    f('pointermove', 1, 240, 200);
    o.push(r.orbit.az === b);
    return o;
  });
  ok('щипок, продолжение одним пальцем и отмена жеста', g.every(Boolean), g.join(' '));
  await p.waitForTimeout(100);
  // 7. дворец памяти целиком
  await p.evaluate(() => villa.orbit());
  await idle(p);
  await p.click('#b-palace');
  await p.fill('#palace textarea', '1. ёлка\n2. письмо Марку\n3. билеты на четверг\n4. хлеб');
  await p.click('#palace .primary');
  const quick = () =>
    p.evaluate(() => {
      const m = villa.rig.move;
      if (m) m.dur = Math.min(m.dur, 700);
    });
  await quick();
  await idle(p);
  ok(
    'список лёг на места, знаки в кадре',
    await p.evaluate(
      () => villa.palace.P.items.length === 4 && villa.engine.palace.children.length === 4 && villa.S.zone === 'court'
    )
  );
  for (let i = 0; i < 3; i++) {
    await p.click('#palace .acts button:has-text("Следующее")');
    await quick();
    await idle(p);
  }
  await p.click('#palace button:has-text("С конца")');
  await quick();
  await idle(p);
  ok(
    'ответы скрыты и в сцене, и в списке',
    await p.evaluate(() => !document.querySelector('#palace').textContent.includes('хлеб'))
  );
  for (const a of ['хлеб', 'билеты на четверк', 'не помню', 'елка']) {
    await p.fill('#palace input', a);
    await p.keyboard.press('Enter');
    const nx = p.locator('#palace button:has-text("Дальше")');
    if (await nx.count()) {
      await nx.click();
      await quick();
      await idle(p);
    }
  }
  ok('обратный обход: счёт 3 из 4', (await p.textContent('#palace .body')).includes('Вспомнено 3 из 4'));
  await p.keyboard.press('Escape');
  ok(
    'Esc закрывает панель и возвращает фокус',
    await p.evaluate(() => document.querySelector('#palace').hidden && document.activeElement.id === 'b-palace')
  );
  await p.reload();
  await ready(p);
  ok(
    'список пережил перезагрузку',
    await p.evaluate(() => villa.palace.P.items.map(i => i.text).join() === 'ёлка,письмо Марку,билеты на четверг,хлеб')
  );
  // 8. экраны
  for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1366, 768], [844, 390]]) {
    await p.setViewportSize({ width: w, height: h });
    await p.evaluate(() => {
      villa.goTo('foyer');
    });
    await quick();
    await idle(p);
    await p.waitForTimeout(200);
    const r = await p.evaluate(() => {
      const vis = b => {
          const s = getComputedStyle(b);
          return b.offsetParent !== null && s.visibility !== 'hidden';
        },
        q = [...document.querySelectorAll('#modes button, #tools button, #bar .row button')].filter(vis),
        R = b => b.getBoundingClientRect(),
        o = [];
      for (const b of q) {
        const k = R(b);
        if (k.left < 0 || k.right > innerWidth + 0.5 || k.top < 0 || k.bottom > innerHeight)
          o.push('за краем: ' + b.textContent);
        if (k.width < 44 || k.height < 44) o.push('мала: ' + b.textContent);
      }
      for (let i = 0; i < q.length; i++)
        for (let j = i + 1; j < q.length; j++) {
          const a = R(q[i]),
            c = R(q[j]);
          if (a.left < c.right - 2 && c.left < a.right - 2 && a.top < c.bottom - 2 && c.top < a.bottom - 2)
            o.push(`наложены: ${q[i].textContent} / ${q[j].textContent}`);
        }
      const hd = document.querySelector('#where').getBoundingClientRect(),
        rg = document.createRange();
      rg.selectNodeContents(document.querySelector('#head'));
      const t = rg.getBoundingClientRect();
      void hd;
      for (const b of q) {
        const a = R(b);
        if (a.left < t.right && t.left < a.right && a.top < t.bottom && t.top < a.bottom)
          o.push('заголовок под кнопкой ' + b.textContent);
      }
      if (document.documentElement.scrollWidth > innerWidth) o.push('горизонтальная прокрутка');
      return { o, n: q.length };
    });
    ok(
      `экран ${w}×${h}: кнопки видны, не меньше 44 px, без наложений`,
      r.o.length === 0 && r.n >= 10 && r.n <= 11,
      r.o.join('; ') || `${r.n} кнопок`
    );
    await p.screenshot({ path: `${out}/ui-${w}x${h}.jpg`, type: 'jpeg', quality: 85 });
    for (const s of ['rooms', 'palace', 'light', 'help']) {
      await p.click('#b-' + s);
      const k = await p.evaluate(s => {
        const b = document.querySelector('#' + s).getBoundingClientRect(),
          c = document.querySelector('#' + s + ' .close').getBoundingClientRect();
        return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight + 0.5 && c.width >= 44;
      }, s);
      if (!k) ok(`экран ${w}×${h}: панель ${s} помещается`, false);
      if (w === 390 || w === 1366) await p.screenshot({ path: `${out}/${s}-${w}.jpg`, type: 'jpeg', quality: 85 });
      await p.keyboard.press('Escape');
    }
  }
  ok('ошибок в консоли нет', e.length === 0, e[0] || '');
  await p.close();
}
{
  // 9. прямая ссылка на комнату и файловая сборка
  const p = await browser.newPage({ viewport: { width: 480, height: 320 } }),
    e = watch(p);
  await serve(p, { '/': 'site/index.html', '/s/': 'site/' });
  await p.goto('http://villa.test/s/index.html?q=eco&dpr=0.5&fix#living');
  await ready(p);
  ok(
    'site/: работает по HTTP с относительными путями, ссылка #living',
    await p.evaluate(() => villa.S.view === 'living' && villa.stats().baked),
    e[0] || ''
  );
  // 10. потеря контекста
  await p.evaluate(() => {
    const g = villa.engine.renderer.getContext();
    window.__x = g.getExtension('WEBGL_lose_context');
    window.__x.loseContext();
  });
  await p.waitForFunction(() => document.body.dataset.state === 'loading', null, { timeout: 10000 });
  ok('потеря контекста: понятный статус', (await p.textContent('#load-text')).includes('Видеокарта'));
  const nav = p.waitForEvent('load', { timeout: 60000 });
  await p.evaluate(() => window.__x.restoreContext());
  await nav;
  await ready(p);
  ok(
    'после возврата контекста дом собран заново',
    await p.evaluate(() => document.body.dataset.state === 'ready' && villa.S.view === 'living')
  );
  await p.close();
}
{
  // 11. без WebGL
  const p = await browser.newPage({ viewport: { width: 1000, height: 760 } });
  await p.addInitScript(() => {
    const o = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...a) {
      return /webgl/.test(t) ? null : o.call(this, t, ...a);
    };
  });
  await p.goto(pathToFileURL(page0).href);
  await ready(p);
  ok(
    'без WebGL: планы, список комнат и снимки',
    await p.evaluate(
      () =>
        document.querySelectorAll('#fallback svg').length === 3 &&
        document.querySelectorAll('#fall-list article').length >= 10 &&
        document.querySelectorAll('#fall-list img').length >= 5
    )
  );
  await p.screenshot({ path: `${out}/fallback.jpg`, type: 'jpeg', quality: 80 });
  await p.close();
}
{
  // 12. испорченный свет не мешает запуску
  const p = await browser.newPage({ viewport: { width: 480, height: 320 } });
  await p.route('**/light-*.bin', r => r.fulfill({ status: 404, body: '' }));
  await p.route('http://villa.test/s/**', r => {
    const f = path.resolve(path.dirname(page0), 'mansion/site', new URL(r.request().url()).pathname.slice(3));
    return /light-[a-z]+\.bin/.test(r.request().url()) ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ path: f });
  });
  await p.goto('http://villa.test/s/index.html?q=eco&dpr=0.5&fix');
  await ready(p);
  ok(
    'без файла света страница всё равно открывается',
    await p.evaluate(() => document.body.dataset.state === 'ready' && !villa.stats().baked)
  );
  await p.close();
}
{
  // 12б. подвал: прямая ссылка ведёт к приямку, ?cellar — вход для проверки
  const p = await browser.newPage({ viewport: { width: 480, height: 320 } });
  await p.goto(pathToFileURL(page0) + '?q=eco&dpr=0.5#cellar-edge');
  await ready(p);
  const a = await p.evaluate(() => [villa.S.view, villa.S.zone, location.hash]);
  await p.goto(pathToFileURL(page0) + '?q=eco&dpr=0.5&cellar');
  await ready(p);
  const b = await p.evaluate(() => [villa.S.zone, villa.engine.lidOpen('cellar-door')]);
  ok(
    'подвал: ссылка #cellar-edge ведёт к приямку, ?cellar — прямо в подвал',
    a[0] === 'side-area' && a[1] === 'side' && a[2] === '#side-area' && b[0] === 'cellar' && b[1]
  );
  await p.close();
}
{
  // 13. уменьшенное движение
  const p = await browser.newPage({ viewport: { width: 480, height: 320 }, reducedMotion: 'reduce' });
  await p.goto(pathToFileURL(page0) + '?q=eco&dpr=0.5&fix#foyer');
  await ready(p);
  const k = await p.evaluate(() => {
    villa.goTo('foyer-west');
    return villa.rig.move && villa.rig.move.kind;
  });
  await idle(p);
  await p.waitForFunction(
    () => [...villa.engine.byEnv.keys()].every(z => z === 'out' || villa.engine.envMood(z) === villa.engine.hour),
    null,
    { timeout: 120000 }
  );
  await p.waitForTimeout(500);
  const a = await p.evaluate(() => villa.stats().rendered);
  await p.waitForTimeout(700);
  ok(
    'уменьшенное движение: смена кадра вместо ходьбы, покой без перерисовки',
    k === 'cut' && (await p.evaluate(() => villa.stats().rendered)) - a <= 1
  );
  await p.close();
}
await browser.close();
console.log(bad ? `Не прошло: ${bad}` : 'Всё прошло');
process.exit(bad ? 1 : 0);

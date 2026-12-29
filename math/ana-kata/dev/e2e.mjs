// Сквозной прогон страницы: все режимы, «ступенью ниже», темы, пресеты, клавиши, экспорт, адрес.
// node dev/e2e.mjs  (страницу отдаёт dev/serve.mjs)
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';
import path from 'node:path';
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
const server = await serve();
const file = server.url;
const ok = [], bad = [];
const check = (name, cond, info = '') => { (cond ? ok : bad).push(name + (info ? ' — ' + info : '')); };
await p.goto(file);
await p.waitForTimeout(800);
const modes = ['about', 'nets', 'outside', 'inside', 'slice', 'tricks', 'eye'];
for (const m of modes) {
  await p.click(`.tabs button[data-mode="${m}"]`);
  await p.waitForTimeout(900);
  const vis = await p.evaluate((m) => !document.getElementById('mode-' + m)?.hidden || !!document.querySelector('main.doc:not([hidden])'), m);
  check('режим ' + m + ' открывается', vis);
  // ступенью ниже
  const can = await p.evaluate(() => !document.getElementById('lowerBtn').disabled);
  if (can) {
    await p.click('#lowerBtn'); await p.waitForTimeout(700);
    const shown = await p.evaluate((m) => { const el = document.querySelector('#mode-' + m + ' .lower'); return el ? !el.hidden : null; }, m);
    check('ступенью ниже: ' + m, shown !== false, String(shown));
    await p.click('#lowerBtn'); await p.waitForTimeout(400);
  }
  // экспорт
  const ex = await p.evaluate(() => {
    const cur = window.anaKata.current;
    const out = {};
    try { const c = cur.exportCanvas && cur.exportCanvas(); out.png = c ? c.toDataURL('image/png').length : 0; } catch (e) { out.png = 'ошибка ' + e.message; }
    try { const s = cur.exportSvg && cur.exportSvg(); out.svg = s ? s.length : 0; } catch (e) { out.svg = 'ошибка ' + e.message; }
    try { const s = cur.exportStl && cur.exportStl(); out.stl = s ? s.length : 0; } catch (e) { out.stl = 'ошибка ' + e.message; }
    return out;
  });
  if (m !== 'about') check('PNG: ' + m, typeof ex.png === 'number' && ex.png > 1000, String(ex.png));
  if (['nets', 'outside'].includes(m)) check('SVG: ' + m, typeof ex.svg === 'number' && ex.svg > 500, String(ex.svg));
  if (m !== 'about') {
    const sv = await p.evaluate(() => { const s = window.anaKata.svgText(); return s ? (s.includes('<image') ? 'image:' : 'vector:') + s.length : 'нет'; });
    check('SVG-кнопка: ' + m, /^(vector|image):\d{4,}/.test(sv), sv);
  }
  if (['nets', 'slice'].includes(m)) check('STL: ' + m, typeof ex.stl === 'number' && ex.stl > 500, String(ex.stl));
}
// Изнутри: ходьба, пресеты, лестница
await p.click('.tabs button[data-mode="inside"]'); await p.waitForTimeout(600);
const before = await p.evaluate(() => window.anaKata.modes.inside._debug.W.cell);
await p.focus('#mode-inside canvas');
await p.keyboard.down('KeyW'); await p.waitForTimeout(3500); await p.keyboard.up('KeyW');
const after = await p.evaluate(() => { const W = window.anaKata.modes.inside._debug.W; return { cell: W.cell, d: W.distance }; });
check('Изнутри: W ведёт вперёд', after.d > 0.3, JSON.stringify(after) + ' из ' + before);
for (const pr of ['corridor', 'edge', 'loop', 'downup', 'quake']) {
  await p.evaluate((pr) => window.anaKata.modes.inside._debug.applyPreset(pr), pr);
  await p.waitForTimeout(500);
  check('пресет ' + pr, await p.evaluate(() => !!window.anaKata.modes.inside._debug.W));
}
// лестница: R/F рядом с лестницей Востока
const climbed = await p.evaluate(async () => {
  const d = window.anaKata.modes.inside._debug;
  d.applyPreset('corridor');
  const W = d.W, hd = d.H.rooms[W.cell].hatchDown;
  W.p = [hd.ladder.mid[0] - 0.5, W.p[1], hd.ladder.mid[1] - 0.5];
  return true;
});
await p.evaluate(() => window.anaKata.modes.inside._debug.R.setScale(0.25)); // программный WebGL медленный: кадры реже
await p.keyboard.press('KeyC');
let room = '';
for (let i = 0; i < 40; i++) { await p.waitForTimeout(500); room = await p.evaluate(() => { const d = window.anaKata.modes.inside._debug; return d.H.rooms[d.W.cell].name + '/' + d.W.mode; }); if (room.startsWith('Подпол')) break; }
check('Изнутри: C — вниз в Подпол', climbed && room.startsWith('Подпол'), room);
// Сечение: пробел и R
await p.click('.tabs button[data-mode="slice"]'); await p.waitForTimeout(600);
await p.focus('#mode-slice canvas');
const w0 = await p.evaluate(() => window.anaKata.modes.slice._debug.B.P[3]);
await p.keyboard.down('KeyF'); await p.waitForTimeout(1500); await p.keyboard.up('KeyF');
const w1 = await p.evaluate(() => window.anaKata.modes.slice._debug.B.P[3]);
check('Сечение: F — шаг ката', w1 < w0 - 0.1, w0 + ' → ' + w1);
await p.keyboard.press('Space'); await p.waitForTimeout(2500);
const tilt = await p.evaluate(() => window.anaKata.modes.slice._debug.B.tilt);
check('Сечение: пробел поворачивает гиперплоскость', Math.abs(tilt - Math.PI / 2) < 0.05, String(tilt));
await p.keyboard.press('KeyV'); await p.waitForTimeout(2500);
const roll = await p.evaluate(() => ({ r: window.anaKata.modes.slice._debug.B.roll, hash: location.hash }));
check('Сечение: V поворачивает вправо ↔ ана', Math.abs(roll.r - Math.PI / 2) < 0.05 && roll.hash.includes('rl=90'), JSON.stringify(roll));
// Снаружи: дом 24-ячейника — пояса в легенде, скрытие пояса
await p.evaluate(() => window.anaKata.go('outside', { poly: '24-cell' })); await p.waitForTimeout(1200);
const leg = {}; leg.n0 = await p.evaluate(() => { const boxes = [...document.querySelectorAll('#mode-outside .rooms-legend input[type=checkbox]')]; const n0 = boxes.length; boxes[0]?.click(); return n0; }); await p.waitForTimeout(800); const legH = await p.evaluate(() => location.hash); Object.assign(leg, { hash: legH });
check('Снаружи: 24-ячейник — пояса дома в легенде, скрытие в адресе', leg.n0 >= 3 && /hd=[1-9]/.test(leg.hash), JSON.stringify(leg));
// Глаз: политоп снаружи
await p.evaluate(() => window.anaKata.go('eye', { sc: 'poly', ep: '600-cell' })); await p.waitForTimeout(1500);
const ep = await p.evaluate(() => document.querySelector('#mode-eye .right').innerText);
check('Глаз: 600-ячейник снаружи — паспорт', /600/.test(ep) && /обращены к глазу/.test(ep), ep.slice(0, 80).replace(/\n/g, ' '));
// Развёртка: 16-ячейник из файла, 600-ячейник выращенный, STL без дыр
await p.evaluate(() => window.anaKata.go('nets', { nw: '16-cell', n: 777, t: 0, lo: 0 })); await p.waitForTimeout(3000);
const n16 = await p.evaluate(() => document.querySelector('#mode-nets .right').innerText);
check('Развёртка: 16-ячейник — № 777 из 110 912, без перекрытий', /777 из 110 912/.test(n16) && /перекрытия\s+нет/.test(n16), n16.slice(0, 90).replace(/\n/g, ' '));
const stl16 = await p.evaluate(() => { const stl = window.anaKata.modes.nets.exportStl(); const E = new Map(); for (const m of stl.matchAll(/outer loop\n([\s\S]*?) endloop/g)) { const v = m[1].trim().split('\n').map((l) => l.trim().split(/\s+/).slice(1).map((x) => Math.round(+x * 100)).join(',')); for (let k = 0; k < 3; k++) { const a = v[k], c = v[(k + 1) % 3]; const e = a < c ? a + '|' + c : c + '|' + a; E.set(e, (E.get(e) || 0) + 1); } } return [...E.values()].every((x) => x === 2) ? E.size : -1; });
check('Развёртка: STL 16-ячейника — замкнутая поверхность', stl16 === 51, String(stl16));
await p.evaluate(() => window.anaKata.go('nets', { nw: '600-cell', rk: 'grow', rs: 7, t: 1, lo: 0 })); await p.waitForTimeout(3000);
const n600 = await p.evaluate(() => document.querySelector('#mode-nets .right').innerText);
check('Развёртка: 600-ячейник выращен без перекрытий и сложен — 601 дверь', /перекрытия\s+нет/.test(n600) && /сошлось 601 из 601/.test(n600), n600.match(/сошлось \d+ из \d+/)?.[0]);
// Сечение: сотовые дома — проход в воронку, спуск по скату и подъём
{
  await p.evaluate(() => window.anaKata.go('slice', { hs: '16' })); await p.waitForTimeout(2500);
  const ok16 = await p.evaluate(async () => {
    const m = window.anaKata.modes.slice, { stepHoney } = await import('/src/core/honeycomb.js'), { frame4 } = await import('/src/core/body4.js');
    const B = m._debug.B, HS = m._debug.HS; for (let i = 0; i < 600 && B.room === HS.start; i++) stepHoney(B, { fx: 1 }, 1 / 60, HS, frame4(B));
    return HS.rooms[B.room].funnel ? HS.rooms[B.room].name : 'комната ' + B.room;
  });
  check('Сечение: соты 16-ячейников — проход в воронку на том же полу', /^воронка/.test(ok16), ok16);
  await p.evaluate(() => window.anaKata.go('slice', { hs: '24' })); await p.waitForTimeout(2500);
  const r24 = await p.evaluate(async () => {
    const m = window.anaKata.modes.slice, { stepHoney, doChute } = await import('/src/core/honeycomb.js'), { frame4 } = await import('/src/core/body4.js');
    const B = m._debug.B, HS = m._debug.HS; let i = 0;
    for (; i < 900 && (B.room === HS.start || B.anim); i++) stepHoney(B, { fx: 1 }, 1 / 60, HS, frame4(B));
    const down = { room: HS.rooms[B.room].name, y: B.P[1] };
    const up = HS.rooms[B.room].doors.find((d) => d.kind === 'up'); B.P = [up.here[0], B.P[1], up.here[1], up.here[2]];
    doChute(B, HS, 1); for (i = 0; i < 600 && B.anim; i++) stepHoney(B, {}, 1 / 60, HS, frame4(B));
    return { down, upRoom: HS.rooms[B.room].name, y: B.P[1], hash: location.hash };
  });
  check('Сечение: соты 24-ячейников — скат вниз на полуэтаж и подъём', /^полуэтаж/.test(r24.down.room) && Math.abs(r24.down.y + 2.4) < 1e-6 && /^октазал/.test(r24.upRoom) && Math.abs(r24.y - 1.6) < 1e-6, JSON.stringify(r24));
  await p.waitForTimeout(800);
  check('Сечение: дом в адресе', (await p.evaluate(() => location.hash)).includes('hs=24'));
}
// Фокусы: все шесть
await p.click('.tabs button[data-mode="tricks"]'); await p.waitForTimeout(500);
for (const tr of ['chest', 'knot', 'glove', 'wall', 'inside', 'pass']) {
  await p.evaluate((tr) => window.anaKata.go('tricks', { tr, t: 0.5 }), tr);
  await p.waitForTimeout(tr === 'knot' ? 2500 : 1200);
  const txt = await p.evaluate(() => document.querySelector('#mode-tricks .right').innerText);
  check('фокус ' + tr + ': проверка пройдена', /проверка пройдена|✓/.test(txt), txt.slice(0, 80).replace(/\n/g, ' '));
}
// Развёртка: складывание до конца и новые двери
await p.evaluate(() => window.anaKata.go('nets', { n: 1, t: 1 })); await p.waitForTimeout(1200);
const doors = await p.evaluate(() => document.querySelectorAll('#mode-nets .doors-table td.new').length);
check('Развёртка: при t = 1 новые двери сошлись', doors === 34, String(doors));
// фильтр спиралей: 27 развёрток, ни одной цепочки из трёх кубов
await p.evaluate(() => window.anaKata.go('nets', { n: 0, t: 0 })); await p.waitForTimeout(600);
await p.evaluate(() => { for (const b of document.querySelectorAll('#mode-nets .seg button')) if (b.textContent === 'спирали') b.click(); });
await p.waitForTimeout(400);
const spir = await p.evaluate(() => document.querySelectorAll('#mode-nets .nets-list > button').length);
check('Развёртка: фильтр «спирали» — 27', spir === 27, String(spir));
// лучи к столбам Аны в пресете «у ребра»
await p.evaluate(() => window.anaKata.go('inside', { pr: 'edge' })); await p.waitForTimeout(1500);
await p.evaluate(() => { for (const l of document.querySelectorAll('#mode-inside label.check')) if (l.textContent.includes('лучи')) l.querySelector('input').click(); });
await p.waitForTimeout(2500);
const rayTxt = await p.evaluate(() => document.querySelector('#mode-inside .right').innerText.match(/лучей к столбам\s*(\d+)/));
check('Изнутри: лучи — столбы видны дважды', rayTxt && +rayTxt[1] >= 8, String(rayTxt && rayTxt[1]));
// нажатие на прибор — его расчёт в паспорте; E у подставки — стрелка в руках
await p.evaluate(() => window.anaKata.go('inside', { pr: 'edge' })); await p.waitForTimeout(1200);
{
  const bb = await (await p.$('#mode-inside .stage canvas')).boundingBox();
  await p.mouse.move(bb.x + bb.width * 0.665, bb.y + bb.height * 0.4); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(500);
  const txt = await p.evaluate(() => document.querySelector('#mode-inside .right').innerText);
  check('Изнутри: нажатие на столб — его расчёт', /Прибор, на который ты нажал[\s\S]*Ряд столбов/.test(txt), txt.slice(0, 60).replace(/\n/g, ' '));
}
await p.evaluate(() => window.anaKata.go('inside', { c: 'S', px: -0.4, py: -0.4, pz: 0.6, fx: -1, fy: 0, fz: 0 })); await p.waitForTimeout(800);
await p.keyboard.press('KeyE'); await p.waitForTimeout(300);
check('Изнутри: E у подставки — стрелка в руках', await p.evaluate(() => !!window.anaKata.modes.inside._debug.W.arrow));
// глаз в гиперкомнате: сетчатка разрезана, паспорт заполнен
await p.evaluate(() => window.anaKata.go('eye', { sc: 'room' })); await p.waitForTimeout(1500);
check('Глаз: гиперкомната изнутри', await p.evaluate(() => /гиперкомнате «Восток»/.test(document.querySelector('#mode-eye .right').innerText)));
// тяготение: дом на боку — две невесомые комнаты, значок в шапке, адрес хранит угол
await p.goto('about:blank'); await p.goto(file + '#m=inside&c=E&px=-0.5&py=-0.4&pz=0&fx=1&fy=0&fz=0&gt=90&ga=0&ge=-90'); await p.waitForTimeout(2500);
{
  const chip = await p.evaluate(() => document.getElementById('gchip').textContent);
  const txt = await p.evaluate(() => document.querySelector('#mode-inside .right').innerText);
  check('тяготение вдоль −w: значок и таблица', chip === '−w' && /Невесомых комнат: 2/.test(txt), chip);
  await p.evaluate(() => { for (const b of document.querySelectorAll('#mode-inside .presets button')) if (b.textContent.startsWith('вдоль −y')) b.click(); });
  await p.waitForTimeout(800);
  check('тяготение: пресет «вдоль −y» возвращает невесомость Подпола и Купола', await p.evaluate(() => document.getElementById('gchip').textContent === '↓ y' && !location.hash.includes('gt=')));
}
// световая сетка: адрес → переключатель, шейдер включает лучи
await p.goto('about:blank'); await p.goto(file + '#m=inside&pr=edge&gr=both'); await p.waitForTimeout(2000);
check('световая сетка: «оба» из адреса', await p.evaluate(() => { const R = window.anaKata.modes.inside._debug.R; return R.uniforms.uRays.value === 1 && R.uniforms.uLines.value === 1 && document.querySelector('#mode-inside .seg button[data-v="both"]').getAttribute('aria-pressed') === 'true'; }));
// дома Архитектора: выбор в шапке, паспорт, ползунки трения и силы, адрес туда и обратно
{
  await p.evaluate(() => window.anaKata.go('inside')); await p.waitForTimeout(600);
  await p.selectOption('#houseSel', '24-cell'); await p.waitForTimeout(2500);
  const txt = await p.evaluate(() => document.querySelector('#mode-inside .right').innerText);
  check('дом: 24-ячейник из шапки — паспорт Архитектора', /комнат\s+24/.test(txt) && /из любой комнаты/.test(txt) && (await p.evaluate(() => location.hash)).includes('h=24-cell'), txt.match(/комнат\s+\d+/)?.[0]);
  const walk = await p.evaluate(() => { const W = window.anaKata.modes.inside._debug.W; return W.mode + ' ' + W.state; });
  check('дом: посетитель стоит в комнате', /walk стоит/.test(walk), walk);
  // трение 15°: комнаты с уклоном больше начинают скользить, связность пересчитывается
  await p.evaluate(() => { const r = [...document.querySelectorAll('#mode-inside input[type=range]')].find((x) => x.closest('label, div').textContent.includes('угол трения')); r.value = 15; r.dispatchEvent(new Event('input', { bubbles: true })); });
  const muOk = await p.waitForFunction(() => location.hash.includes('mu=15'), null, { timeout: 10000 }).then(() => true, () => false);
  check('дом: угол трения в адресе', muOk, await p.evaluate(() => location.hash.slice(0, 80)));
  await p.selectOption('#houseSel', '600-cell:flight'); await p.waitForTimeout(3000);
  const fl = await p.evaluate(() => ({ hash: location.hash, g: window.anaKata.modes.inside._debug.H.g, st: window.anaKata.modes.inside._debug.W.state }));
  check('дом: 600-ячейник полётный — невесомость по умолчанию', fl.g.every((x) => Math.abs(x) < 1e-9) && fl.st === 'парит' && fl.hash.includes('hv=flight'), fl.st);
  const h1 = await p.evaluate(() => location.hash);
  await p.goto('about:blank'); await p.goto(file + '#m=inside&h=120-cell&hv=flat'); await p.waitForTimeout(3000);
  check('дом: адрес открывает 120-ячейник «гребень вверх»', await p.evaluate(() => document.getElementById('houseSel').value === '120-cell:flat' && window.anaKata.modes.inside._debug.H.rooms.length === 120));
  await p.goto('about:blank'); await p.goto(file + h1); await p.waitForTimeout(3000);
  check('дом: адрес сохраняет полётный 600-ячейник', await p.evaluate(() => document.getElementById('houseSel').value === '600-cell:flight' && window.anaKata.modes.inside._debug.H.rooms.length === 600));
  // приборы дома: пресет «Обход ребра» и карточка стрелки с недостатком 148,4° у 5-ячейника
  await p.selectOption('#houseSel', '5-cell'); await p.waitForTimeout(2000);
  await p.evaluate(() => { for (const b of document.querySelectorAll('#mode-inside .presets button')) if (b.textContent === 'Обход ребра') b.click(); });
  await p.waitForTimeout(1200);
  const gy = await p.evaluate(() => document.querySelector('#mode-inside .right').innerText);
  check('дом: стрелка-гироскоп у 5-ячейника — 148,4°', /Стрелка-гироскоп/.test(gy) && /148,4/.test(gy), gy.match(/148[,.]\d/)?.[0]);
  await p.evaluate(() => { for (const b of document.querySelectorAll('#mode-inside .presets button')) if (b.textContent === 'Длинный коридор') b.click(); });
  await p.waitForTimeout(1200);
  check('дом: замкнутая прямая 5-ячейника — тетраспираль из 5 комнат', await p.evaluate(() => /тетраспирали/.test(document.querySelector('#mode-inside .right').innerText) && window.anaKata.modes.inside._debug.I.info.line.roomsCount === 5));
  // все дома: вход, каждый пресет, второй пресет тяготения, карта, ступень ниже — без ошибок
  for (const hv of ['5-cell', '24-cell', '16-cell', '120-cell:globe', '120-cell:flat', '600-cell:flight', '600-cell:slippery']) {
    await p.selectOption('#houseSel', hv); await p.waitForTimeout(2500);
    const res = await p.evaluate(async () => {
      const d = window.anaKata.modes.inside._debug, out = [];
      const btns = [...document.querySelectorAll('#mode-inside .presets')];
      for (const b of [...btns[0].querySelectorAll('button')]) { b.click(); await new Promise((r) => setTimeout(r, 250)); out.push(b.textContent + ':' + (d.W && d.H.rooms[d.W.cell] ? 'ок' : 'нет')); }
      const g = btns[1].querySelectorAll('button'); g[1].click(); await new Promise((r) => setTimeout(r, 400));
      const gOk = document.getElementById('gchip').textContent !== '↓ y'; g[0].click();
      const mc = document.querySelector('#mode-inside canvas.map'), ctx = mc.getContext('2d'), px = ctx.getImageData(0, 0, mc.width, mc.height).data;
      let ink = 0; for (let i = 3; i < px.length; i += 4) if (px[i]) ink++;
      return { presets: out, gOk, ink };
    });
    check(`дом ${hv}: пресеты (${res.presets.length}), тяготение, карта`, res.presets.every((s) => s.endsWith(':ок')) && res.gOk && res.ink > 100, JSON.stringify(res.presets.filter((s) => !s.endsWith(':ок'))) + ' карта ' + res.ink);
  }
  await p.selectOption('#houseSel', 'tesseract'); await p.waitForTimeout(1500);
  check('дом: обратно в тессеракт — приборы на месте', await p.evaluate(() => window.anaKata.modes.inside._debug.H.id === undefined && !location.hash.includes('h=')));
}
// Глаз в отдельном потоке (модульный поток): сетчатка приходит и показывается
await p.evaluate(() => window.anaKata.go('eye', { sc: 'tess' })); await p.waitForTimeout(1000);
await p.evaluate(() => { for (const l of document.querySelectorAll('#mode-eye label.check')) if (l.textContent.includes('видеокарте')) l.querySelector('input').click(); });
await p.waitForTimeout(3000);
check('Глаз: сетчатка в отдельном потоке', await p.evaluate(() => /отдельный поток/.test(document.querySelector('#mode-eye .right').innerText) && !!window.anaKata.modes.eye._debug?.lastCpu?.()), '');
// темы и адрес
await p.click('#themeBtn'); await p.waitForTimeout(500);
check('тема чертёж', await p.evaluate(() => document.body.classList.contains('theme-draft')));
await p.click('#themeBtn');
await p.goto('about:blank'); await p.goto(file + '#m=outside&poly=24-cell&pj=stereo'); await p.waitForTimeout(1200);
check('адрес открывает опыт', await p.evaluate(() => window.anaKata.current.id === 'outside' && location.hash.includes('24-cell')));
// шаг сетки — из адреса
await p.goto('about:blank'); await p.goto(file + '#m=inside&gr=both&ls=0.25&rs=2'); await p.waitForTimeout(2000);
check('сетка: шаг обоев ¼ м и лучей 2 м из адреса', await p.evaluate(() => { const R = window.anaKata.modes.inside._debug.R; return R.uniforms.uLineStep.value === 0.25 && R.uniforms.uRayStep.value === 2; }));
// телефон: сцена первой, джойстик ведёт, палец поворачивает взгляд, щипок меняет масштаб
{
  const { devices } = await import('playwright-core');
  const tc = await b.newContext({ ...devices['Pixel 7'] }), tp = await tc.newPage(), cdp = await tc.newCDPSession(tp);
  tp.on('pageerror', (e) => errors.push('телефон: ' + e.message));
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
  await tp.goto(file + '#m=inside'); await tp.waitForTimeout(3000);
  const lay = await tp.evaluate(() => { const c = document.querySelector('#mode-inside .stage').getBoundingClientRect(), l = document.querySelector('#mode-inside .left').getBoundingClientRect(); return { stage: c.top, left: l.top, joy: getComputedStyle(document.querySelector('#mode-inside .joy')).display }; });
  check('телефон: сцена над пультом, джойстик виден', lay.stage < lay.left && lay.joy === 'flex', JSON.stringify(lay));
  const jb = await tp.evaluate(() => { const r = document.querySelector('#mode-inside .joy').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  const d0 = await tp.evaluate(() => window.anaKata.modes.inside._debug.W.distance);
  await touch('touchStart', [jb]); for (let i = 1; i < 10; i++) { await touch('touchMove', [[jb[0], jb[1] - 4 * i]]); await tp.waitForTimeout(30); }
  await tp.waitForTimeout(1200); await touch('touchEnd', []);
  check('телефон: джойстик ведёт посетителя', (await tp.evaluate(() => window.anaKata.modes.inside._debug.W.distance)) - d0 > 0.3);
  const r = await tp.evaluate(() => { const c = document.querySelector('#mode-inside .stage canvas').getBoundingClientRect(); return [c.left, c.top, c.width, c.height]; });
  const f0 = await tp.evaluate(() => window.anaKata.modes.inside._debug.W.fwd.slice());
  await touch('touchStart', [[r[0] + r[2] * 0.6, r[1] + r[3] * 0.3]]); for (let i = 1; i < 10; i++) { await touch('touchMove', [[r[0] + r[2] * 0.6 + 12 * i, r[1] + r[3] * 0.3]]); await tp.waitForTimeout(20); } await touch('touchEnd', []);
  await tp.waitForTimeout(300);
  check('телефон: палец поворачивает взгляд', await tp.evaluate((f0) => { const f = window.anaKata.modes.inside._debug.W.fwd; return f.reduce((s, x, i) => s + x * f0[i], 0) < 0.99; }, f0));
  await tp.goto('about:blank'); await tp.goto(file + '#m=outside'); await tp.waitForTimeout(2000);
  const o = await tp.evaluate(() => { const c = document.querySelector('#mode-outside .stage canvas').getBoundingClientRect(); return [c.left + c.width / 2, c.top + c.height / 2]; });
  await touch('touchStart', [[o[0] - 30, o[1]], [o[0] + 30, o[1]]]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [[o[0] - 30 - 10 * i, o[1]], [o[0] + 30 + 10 * i, o[1]]]); await tp.waitForTimeout(30); } await touch('touchEnd', []);
  await tp.waitForTimeout(300);
  check('телефон: щипок приближает политоп', (await tp.evaluate(() => window.anaKata.current._debug.st.zoom)) > 2);
  await tc.close();
}
await b.close();
await server.close();
console.log('пройдено:', ok.length); ok.forEach((s) => console.log('  ✓ ' + s));
if (bad.length) { console.log('не пройдено:', bad.length); bad.forEach((s) => console.log('  ✗ ' + s)); }
const errs = [...new Set(errors)].filter((e) => !/GPU stall|GL Driver|Failed to load resource: net::ERR_/.test(e)); // внешние шрифты в песочнице недоступны
if (errs.length) console.log('ошибки консоли:\n' + errs.join('\n'));
process.exit(bad.length || errs.length ? 1 : 0);

// Сквозная проверка в браузере: режимы открываются без ошибок, перетаскивание и щелчки меняют паспорт,
// адрес хранит опыт, загадки проверяются, тема переключается. node dev/e2e.mjs
import { chromium } from 'playwright-core';
import path from 'node:path';
import assert from 'node:assert/strict';
const file = 'file://' + path.resolve('../orthogonal.html');
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1500, height: 900 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => { if (m.type() === 'error' && !/ERR_TUNNEL|fonts/.test(m.text())) errors.push(m.text()); });
const ok = (name) => console.log('✓ ' + name);
const norm = (s) => s.replace(/\s+/g, ' ');

await p.goto(file);
await p.waitForTimeout(400);
assert.match(await p.textContent('#mode-about'), /Mundus Orthogonalis/); ok('открывается «О мире»');

// все вкладки
for (const id of ['sign', 'lines', 'path', 'light', 'wave', 'sky', 'collide', 'gravity', 'heat', 'cosmos', 'matter', 'polar', 'particles', 'arrows', 'life', 'riddles', 'about']) {
  await p.click(`.tabs button[data-mode="${id}"]`); await p.waitForTimeout(250);
  assert.equal(await p.getAttribute(`.tabs button[data-mode="${id}"]`, 'aria-selected'), 'true');
}
ok('все вкладки переключаются');

// «Знак»: перетаскивание ручки меняет скорость
await p.click('.tabs button[data-mode="sign"]'); await p.waitForTimeout(300);
const before = await p.textContent('#mode-sign .right');
const box = await p.locator('#mode-sign .stage canvas').boundingBox();
// ручка — на 3 годах вдоль линии; найдём её через состояние: перетащим из точки ручки
const tip = await p.evaluate(() => { const st = new URLSearchParams(location.hash.slice(1)); return Number(st.get('a') || 0.5); });
const sc = 55, ox = box.x + box.width * 0.5, oy = box.y + box.height * 0.55;
const hx = ox + Math.sin(tip) * 3 * sc, hy = oy - Math.cos(tip) * 3 * sc;
await p.mouse.move(hx, hy); await p.mouse.down(); await p.mouse.move(ox + 150, oy - 60, { steps: 5 }); await p.mouse.up();
await p.waitForTimeout(400);
assert.notEqual(await p.textContent('#mode-sign .right'), before); ok('«Знак»: ручка тянется, паспорт меняется');
assert.match(await p.evaluate(() => location.hash), /m=sign.*a=/); ok('адрес хранит состояние');

// «Линии»: опыт «сложение до бесконечности» даёт ∞
await p.click('.tabs button[data-mode="lines"]'); await p.waitForTimeout(200);
await p.click('#mode-lines .presets button[data-p="add"]'); await p.waitForTimeout(300);
assert.match(await p.textContent('#mode-lines .right'), /∞/); ok('«Линии»: 45° + 45° = ∞');
await p.click('#mode-lines .row button:nth-child(2)'); await p.waitForTimeout(900);
assert.match(await p.textContent('#mode-lines .right'), /покоится/); ok('«Линии»: переход в отсчёт А');

// «Путь»: 6,4 года
await p.click('.tabs button[data-mode="path"]'); await p.waitForTimeout(200);
await p.click('#mode-path .presets button:first-child'); await p.waitForTimeout(300);
assert.match(await p.textContent('#mode-path .right'), /6,4 г\./); ok('«Путь»: 6,4 года на борту');

// восстановление из адреса
await p.goto('about:blank'); await p.goto(file + '#m=path&pr=twins&sg=-1'); await p.waitForTimeout(500);
assert.match(await p.textContent('#mode-path .right'), /моложе/); ok('адрес открывает опыт (близнецы у нас)');

// «Небо»: щелчок по звезде открывает паспорт
await p.goto('about:blank'); await p.goto(file + '#m=sky&n=600&hb=3'); await p.waitForTimeout(900);
const pt = await p.evaluate(() => {
  const c = document.querySelector('#mode-sky .stage canvas'); const g = c.getContext('2d');
  const d = g.getImageData(0, 0, c.width, c.height).data; let best = null, bv = 0;
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) { const k = (y * c.width + x) * 4; const v = d[k] + d[k + 1] + d[k + 2]; if (v > bv) { bv = v; best = [x, y]; } }
  const r = c.getBoundingClientRect(); return [r.left + best[0] * r.width / c.width, r.top + best[1] * r.height / c.height];
});
await p.mouse.click(pt[0], pt[1]); await p.waitForTimeout(400);
assert.match(await p.textContent('#mode-sky .right'), /Звезда №|Ортогональное тело/); ok('«Небо»: паспорт источника по щелчку');

// «Удары»: подрежимы
await p.click('.tabs button[data-mode="collide"]');
for (const s of ['decay', 'bound', 'scatter', 'well', 'emit']) { await p.click(`#mode-collide .seg button[data-v="${s}"]`); await p.waitForTimeout(150); }
assert.match(await p.textContent('#mode-collide .right'), /скорость/); ok('«Удары»: все подрежимы');

// «Загадки»: верный ответ принимается
await p.click('.tabs button[data-mode="riddles"]'); await p.waitForTimeout(200);
const card = p.locator('.riddle').nth(3);
await card.locator('button', { hasText: 'решение' }).click();
const how = (await card.locator('.explain').textContent()).replace(/\s+/g, '');
const val = how.match(/=([\d,]+)\.Вдвижении/)[1].replace(',', '.');
await card.locator('input').fill(val); await card.locator('button', { hasText: 'проверить' }).click();
assert.equal((await card.locator('.verdict').textContent()).trim(), 'Верно.'); ok('«Загадки»: ответ проверяется');

// тема
await p.click('#themeBtn'); await p.waitForTimeout(200);
assert.ok(await p.evaluate(() => document.body.classList.contains('theme-draft'))); ok('тема «чертёж»');

// «Волна»: идёт время
await p.click('.tabs button[data-mode="wave"]'); await p.waitForTimeout(1500);
assert.match(await p.textContent('#mode-wave .right'), /время/); ok('«Волна» считается');

// SVG-экспорт: каждый режим отдаёт непустой SVG
const svgs = await p.evaluate(async () => {
  const out = {};
  for (const id of ['sign', 'lines', 'path', 'light', 'sky', 'collide', 'wave', 'gravity', 'heat', 'cosmos', 'matter', 'polar', 'particles', 'arrows', 'life']) {
    document.querySelector(`.tabs button[data-mode="${id}"]`).click();
    await new Promise((r) => setTimeout(r, 700));
    let got = null;
    const orig = URL.createObjectURL;
    URL.createObjectURL = (b) => { got = b; return 'blob:x'; };
    const click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () {};
    document.getElementById('svgBtn').click();
    URL.createObjectURL = orig; HTMLAnchorElement.prototype.click = click;
    out[id] = got ? await got.text() : '';
  }
  return out;
});
for (const [id, t] of Object.entries(svgs)) {
  assert.match(t, /^<svg[\s\S]*<\/svg>\s*$/, 'SVG ' + id);
  assert.ok(t.length > 2000, 'SVG ' + id + ' не пустой');
  if (['sign', 'lines', 'path', 'collide', 'gravity', 'heat', 'cosmos', 'matter', 'polar', 'particles', 'arrows'].includes(id)) assert.match(t, /<path /, 'SVG ' + id + ' векторный');
}
ok('SVG-экспорт во всех режимах (векторный в диаграммах)');

// «Небо»: счёт в рабочем потоке; загадка
await p.goto('about:blank'); await p.goto(file + '#m=sky&n=800'); await p.waitForTimeout(1200);
assert.match(await p.textContent('#mode-sky .right'), /в рабочем потоке/); ok('«Небо» считает рабочий поток');
await p.click('#mode-sky .left button:has-text("Загадка")'); await p.waitForTimeout(800);
const rtxt = await p.textContent('#mode-sky .right');
assert.match(rtxt, /Загадка/);
await p.click('#mode-sky .right button:has-text("решение")');
const sol = (await p.textContent('#mode-sky .right')).replace(/[\s\u200b]+/g, '');
const vt = sol.match(/Истинныезначения:v⊥=([\d,]+),r=([\d,]+)/);
const inputs = p.locator('#mode-sky .right input');
await inputs.nth(0).fill(vt[1]); await inputs.nth(1).fill(vt[2]);
await p.click('#mode-sky .right button:has-text("проверить")');
assert.match(await p.textContent('#mode-sky .right'), /Скорость верна\. Расстояние верно\./); ok('«Небо»: загадка о скорости и расстоянии');
const est = sol.match(/v⊥=α\/\(1\/vкр−1\/vфиол\)=[^=]+=([\d,]+)/)[1];
assert.ok(Math.abs(parseFloat(est.replace(',', '.')) - parseFloat(vt[1].replace(',', '.'))) / parseFloat(vt[1].replace(',', '.')) < 0.06); ok('«Небо»: скорость по следу совпадает с истинной в пределах 6 %');

// «Путь»: отсчёт корабля
await p.goto('about:blank'); await p.goto(file + '#m=path&pr=twins&u=0.3'); await p.waitForTimeout(500);
await p.click('#mode-path .seg button[data-v="ship"]'); await p.waitForTimeout(900);
assert.match(await p.evaluate(() => location.hash), /fr=ship/); ok('«Путь»: отсчёт корабля');

// «Удары»: сцена до/после анимируется (картинка меняется во времени)
await p.goto('about:blank'); await p.goto(file + '#m=collide&sub=decay&M=1&m1=0.6&m2=0.7'); await p.waitForTimeout(400);
const snap = () => p.evaluate(() => document.querySelector('#mode-collide .stage canvas').toDataURL());
// до распада частица покоится (до 2 с), поэтому снимки берутся через полцикла
const shots = []; for (let i = 0; i < 5; i++) { shots.push(await snap()); await p.waitForTimeout(600); }
assert.ok(new Set(shots).size > 1); ok('«Удары»: сцена до/после движется');

// «Тяготение»: нет чёрных дыр; радуга с обоими знаками
await p.goto('about:blank'); await p.goto(file + '#m=gravity'); await p.waitForTimeout(400);
await p.click('#mode-gravity .presets button[data-p="nohole"]'); await p.waitForTimeout(500);
assert.match(await p.textContent('#mode-gravity .right'), /уходит на бесконечность/); ok('«Тяготение»: со старта у самой массы частица уходит');
await p.click('#mode-gravity .presets button[data-p="flyby"]'); await p.waitForTimeout(500);
assert.match(await p.textContent('#mode-gravity .right'), /у нас.*падает под горизонт/s); ok('«Тяготение»: у нас тот же пролёт падает под горизонт');
await p.click('#mode-gravity .seg button[data-v="rays"]'); await p.waitForTimeout(600);
const rtx = await p.textContent('#mode-gravity .right');
assert.ok(/v\s*=\s*0,7\s*[\d,]+°/.test(rtx) && /v\s*=\s*1,43\s*−[\d,]+°/.test(rtx)); ok('«Тяготение»: красный к массе, фиолетовый от массы');

// «Тепло»: в контакте медленный газ теряет полную энергию
await p.goto('about:blank'); await p.goto(file + '#m=heat&sub=contact'); await p.waitForTimeout(3500);
const ht = await p.textContent('#mode-heat .right');
const ea = ht.match(/газ А: ⟨E⟩([\d,]+) \(было ([\d,]+)\)/);
assert.ok(parseFloat(ea[1].replace(',', '.')) < parseFloat(ea[2].replace(',', '.')) - 0.1); ok('«Тепло»: медленный газ (T < 0) отдаёт полную энергию и разгоняется');

// «Небо»: обращённые звёзды
await p.goto('about:blank'); await p.goto(file + '#m=sky&n=300&rv=120'); await p.waitForTimeout(1200);
assert.match(await p.textContent('#mode-sky .right'), /изображений обращённых120/); ok('«Небо»: обращённые звёзды видны');

// «Космос»: четырёхсфера и пыль
await p.goto('about:blank'); await p.goto(file + '#m=cosmos&lam=0.25'); await p.waitForTimeout(500);
assert.match(await p.textContent('#mode-cosmos .right'), /четырёхсфера S⁴.*πR = 6,283/s); ok('«Космос»: четырёхсфера, πR');
await p.goto('about:blank'); await p.goto(file + '#m=cosmos&sub=dust&mu=0.3&lam=0.25'); await p.waitForTimeout(500);
assert.match(await p.textContent('#mode-cosmos .right'), /у нихсжимается обратно в точку/); ok('«Космос»: пыль — взрыв и сжатие');

// «Вещество»: мелкая яма — вылет, глубокая — заперто
await p.goto('about:blank'); await p.goto(file + '#m=matter&sub=levels&lD=0.3'); await p.waitForTimeout(500);
assert.match(await p.textContent('#mode-matter .right'), /этот путьвылет/); ok('«Вещество»: мелкая яма — вылет');
await p.goto('about:blank'); await p.goto(file + '#m=matter&sub=levels&lD=2'); await p.waitForTimeout(500);
assert.match(await p.textContent('#mode-matter .right'), /этот путьзаперто/); ok('«Вещество»: глубокая яма — заперто');

// «Поляризация»: скрещённые поляроиды пропускают треть
await p.goto('about:blank'); await p.goto(file + '#m=polar&sub=filters&n=2&t1=90&p1=0&t2=90&p2=90'); await p.waitForTimeout(500);
assert.match(await p.textContent('#mode-polar .right'), /прошло у них0,3333.*прошло у нас0/s); ok('«Поляризация»: скрещённые — 1/3 у них, 0 у нас');

// «Две стрелы»: без связи конфликтов нет, при сильной — есть
await p.goto('about:blank'); await p.goto(file + '#m=arrows&g=0'); await p.waitForTimeout(500);
assert.match(await p.textContent('#mode-arrows .right'), /в конфликте0 /); ok('«Две стрелы»: без связи конфликтов нет');
await p.goto('about:blank'); await p.goto(file + '#m=arrows&g=0.05'); await p.waitForTimeout(500);
assert.ok(+((await p.textContent('#mode-arrows .right')).match(/в конфликте(\d+)/)[1]) > 20); ok('«Две стрелы»: сильная связь даёт конфликты');

// v4: вероятность вылета, рост комков, приливы, рассказы вершины, спинор, поле с условиями в двух моментах
await p.goto('about:blank'); await p.goto(file + '#m=matter&sub=levels&lD=0.3'); await p.waitForTimeout(600);
assert.match(await p.textContent('#mode-matter .right'), /вероятность вылета со старта100 %/); ok('«Вещество»: из мелкой ямы вылет наверняка');
await p.goto('about:blank'); await p.goto(file + '#m=matter&sub=levels&lD=2'); await p.waitForTimeout(600);
assert.match(await p.textContent('#mode-matter .right'), /выбраться можнос 167-го снизу.*вероятность вылета со старта0 %/s); ok('«Вещество»: глубокая яма — выбраться можно лишь сверху');
await p.goto('about:blank'); await p.goto(file + '#m=cosmos&sub=growth'); await p.waitForTimeout(600);
const gtx = await p.textContent('#mode-cosmos .right');
const tl = +gtx.match(/комок у них схлопывается при τ([\d,]+)/)[1].replace(',', '.'), tb = +gtx.match(/мир у них сжимается при τ([\d,]+)/)[1].replace(',', '.');
assert.ok(tl < tb); ok('«Космос»: комок схлопывается раньше мира');
await p.goto('about:blank'); await p.goto(file + '#m=cosmos&sub=tides&when=0.15'); await p.waitForTimeout(600);
assert.match(await p.textContent('#mode-cosmos .right'), /без прилива летит частица со скоростью/); ok('«Космос»: приливы меняют знак со скоростью');
await p.goto('about:blank'); await p.goto(file + '#m=particles&a=0'); await p.waitForTimeout(500);
const r0 = await p.textContent('#mode-particles .right');
await p.goto('about:blank'); await p.goto(file + '#m=particles&a=120'); await p.waitForTimeout(500);
const r1 = await p.textContent('#mode-particles .right');
assert.match(r0, /рассказов при всех осях6/); assert.notEqual(r0.match(/наблюдателя(.+?)до/)[1], r1.match(/наблюдателя(.+?)до/)[1]); ok('«Частицы»: другая ось — другой рассказ');
await p.goto('about:blank'); await p.goto(file + '#m=particles&sub=spin&al=360'); await p.waitForTimeout(500);
assert.match(await p.textContent('#mode-particles .right'), /сменили знак: −1/); ok('«Частицы»: поворот на 360° меняет знак спинора');
await p.goto('about:blank'); await p.goto(file + '#m=arrows&sub=field'); await p.waitForTimeout(800);
assert.match(await p.textContent('#mode-arrows .right'), /у них при 256\s*\/\s*4096\s*\/\s*65536 гармониках([\d,]+) \/ \1 \/ \1/); ok('«Две стрелы»: у них усиление не растёт с разрешением');

// v5: распад в пару, нелинейные комки, газ с двумя стрелами, формулы KaTeX
await p.goto('about:blank'); await p.goto(file + '#m=particles&sub=rates&mm=0.8'); await p.waitForTimeout(500);
assert.match(await p.textContent('#mode-particles .right'), /у нас Γ\/\(αM\)\s*0 — распада нет/); ok('«Частицы»: у них пара рождается при m > M/2, у нас нет');
await p.goto('about:blank'); await p.goto(file + '#m=cosmos&sub=sheets&when=0.8&d0=0.6'); await p.waitForTimeout(1200);
assert.ok(+(await p.textContent('#mode-cosmos .right')).match(/у них: потоков в точке(\d+)/)[1] > 2); ok('«Космос»: листы пересекаются — многопотоковые области');
await p.goto('about:blank'); await p.goto(file + '#m=arrows&sub=gas&ge=-4&gT=3'); await p.waitForTimeout(1500);
assert.match(await p.textContent('#mode-arrows .right'), /история найдена\s*да/); ok('«Две стрелы»: газ — слабая связь, история найдена');
await p.goto('about:blank'); await p.goto(file + '#m=arrows&sub=gas&ge=-2&gT=4'); await p.waitForTimeout(2000);
assert.match(await p.textContent('#mode-arrows .right'), /история найдена\s*нет/); ok('«Две стрелы»: газ — сильная связь, истории нет');
await p.goto('about:blank'); await p.goto(file + '#m=about'); await p.waitForTimeout(500);
assert.ok(await p.evaluate(() => document.querySelectorAll('#mode-about .katex').length > 30 && !document.querySelector('.katex-error'))); ok('формулы KaTeX отрисованы без ошибок');

// v6: нормировка пар, трёхмерные структуры, карта сходимости
await p.goto('about:blank'); await p.goto(file + '#m=particles&sub=rates&mm=0.7'); await p.waitForTimeout(500);
assert.match(await p.textContent('#mode-particles .right'), /у них Γ\/\(αM\)\s*0,6467/); ok('«Частицы»: абсолютный темп распада в пару');
await p.goto('about:blank'); await p.goto(file + '#m=cosmos&sub=pm&d0=0.8'); await p.waitForTimeout(16000);
assert.match(await p.textContent('#mode-cosmos .right'), /счётзакончен/); ok('«Космос»: трёхмерная модель досчитана');
await p.goto('about:blank'); await p.goto(file + '#m=arrows&sub=gasmap'); await p.waitForTimeout(16000);
assert.match(await p.textContent('#mode-arrows .right'), /посчитано клеток64 из 64/); ok('«Две стрелы»: карта сходимости досчитана');

if (errors.length) { console.log('ОШИБКИ:\n' + errors.join('\n')); process.exitCode = 1; } else ok('ошибок в консоли нет');
// v7: видеокарта. В безголовом Chrome WebGL2 программный (SwiftShader) — по умолчанию путь процессорный,
// ?gpu включает видеокарту принудительно. Небо и бассейн должны считаться обоими путями без ошибок.
const gpuErr = []; p.on('pageerror', (e) => gpuErr.push(e.message));
await p.goto('about:blank'); await p.goto(file + '#m=wave'); await p.waitForTimeout(1200);
assert.match(norm(await p.textContent('#mode-wave .right')), /процессор, 256²/); ok('без ?gpu на программном WebGL2 бассейн считает процессор');
await p.goto('about:blank'); await p.goto(file + '?gpu#m=wave'); await p.waitForTimeout(2500);
assert.match(norm(await p.textContent('#mode-wave .right')), /видеокарта \(WebGL2\), 512²/); ok('?gpu: бассейн 512² на видеокарте');
{ const lit = await p.evaluate(() => { const c = document.querySelector('#mode-wave .stage canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1]; return s / (d.length / 4); });
  assert.ok(lit > 15, 'бассейн на видеокарте пуст: ' + lit); ok('бассейн на видеокарте рисует волну'); }
await p.goto('about:blank'); await p.goto(file + '?gpu#m=wave&cut=0'); await p.waitForTimeout(1200);
assert.match(norm(await p.textContent('#mode-wave .right')), /процессор/); ok('без отсечки бассейн уходит на процессор (нужен float64)');
await p.goto('about:blank'); await p.goto(file + '?gpu#m=sky&n=800'); await p.waitForTimeout(2500);
assert.match(norm(await p.textContent('#mode-sky .right')), /видеокарта \(WebGL2\)/); ok('?gpu: небо на видеокарте');
assert.deepEqual(gpuErr, []); ok('пути видеокарты без ошибок страницы');
// v7.1: интерактивность и новые пути счёта.
const txt = async (m) => norm(await p.textContent('#mode-' + m + ' .right'));
await p.goto('about:blank'); await p.goto(file + '#m=collide&sub=well'); await p.waitForTimeout(600);
assert.equal(await p.locator('#mode-collide .presets button').count(), 5); ok('«Удары → яма»: готовые случаи есть');
await p.locator('#mode-collide .presets button', { hasText: 'Сильное излучение' }).click(); await p.waitForTimeout(300);
{ const t1 = Number((await txt('collide')).match(/вылетела при t\s*([\d,]+)/)[1].replace(',', '.'));
  await p.locator('#mode-collide .presets button', { hasText: 'Слабое излучение' }).click(); await p.waitForTimeout(300);
  const t2 = Number((await txt('collide')).match(/вылетела при t\s*([\d,]+)/)[1].replace(',', '.'));
  assert.ok(t2 > 3 * t1, t1 + ' ' + t2); ok('«Удары → яма»: слабое излучение — вылет позже (' + t1 + ' и ' + t2 + ')'); }
await p.locator('#mode-collide .presets button', { hasText: 'Покой точно на дне' }).click(); await p.waitForTimeout(300);
assert.match(await txt('collide'), /никогда: покой на дне/); ok('«Удары → яма»: покой на дне — равновесие');
await p.goto('about:blank'); await p.goto(file + '#m=gravity&sub=clocks&cr=2&cy=10'); await p.waitForTimeout(600);
assert.match(await txt('gravity'), /дома у них проходит\s*7,07/); ok('«Тяготение → часы»: 10 лет у массы на r = 2M — дома 7,07');
await p.goto('about:blank'); await p.goto(file + '#m=heat&sub=particle&th=60'); await p.waitForTimeout(500);
assert.match(await txt('heat'), /её температура T у них\s*0,75/); ok('«Тепло → частица»: T при θ = 60° равна 0,75');
await p.goto('about:blank'); await p.goto(file + '#m=heat&sub=gas&be=0'); await p.waitForTimeout(500);
assert.match(await txt('heat'), /при этой β\s*0,589/); ok('«Тепло → газ»: при β = 0 ⟨E⟩ = 3π/16');
await p.goto('about:blank'); await p.goto(file + '#m=matter&sub=map&lD=0&lm=0'); await p.waitForTimeout(800);
{ const box = await p.locator('#mode-matter .stage canvas').boundingBox();
  await p.mouse.click(box.x + 80 + (box.width - 360) * 0.95, box.y + 40); await p.waitForTimeout(500);
  assert.match(await txt('matter'), /основное состояние\s*устойчиво/); ok('«Вещество → карта»: щелчок в угол «тяжёлая частица, глубокая яма» — устойчиво'); }
await p.goto('about:blank'); await p.goto(file + '#m=polar&sub=fields&ph=45'); await p.waitForTimeout(500);
assert.match(await txt('polar'), /∣B∣\/∣E∣\s*1 =v/); ok('«Поляризация → поля»: у синего света |B| = |E|');
await p.goto('about:blank'); await p.goto(file + '#m=particles&sub=rates&m=0.8'); await p.waitForTimeout(500);
assert.match(await txt('particles'), /у них 1,249/); ok('«Частицы → пары»: скорость продуктов 2q/M');
await p.goto('about:blank'); await p.goto(file + '#m=arrows&sub=gasmap'); await p.waitForTimeout(800);
assert.match(await txt('arrows'), /рабочих потоков/); ok('«Две стрелы → карта»: клетки считают рабочие потоки');
await p.goto('about:blank'); await p.goto(file + '?gpu#m=light&sub=packet'); await p.waitForTimeout(800);
assert.match(await txt('light'), /видеокарта \(WebGL2\), полное разрешение/); ok('?gpu: пакет «Света» на видеокарте');
await p.goto('about:blank'); await p.goto(file + '?gpu#m=wave'); await p.waitForTimeout(1500);
await p.evaluate(() => window.MO_loseGL()); await p.waitForTimeout(1500);
assert.match(await txt('wave'), /процессор, 256² \(WebGL2: контекст WebGL2 потерян\)/); ok('потеря контекста WebGL2: бассейн сам перешёл на процессор');
await p.goto('about:blank'); await p.goto(file + '?gpu#m=cosmos&sub=pm'); await p.waitForTimeout(2500);
assert.match(await txt('cosmos'), /видеокарта \(WebGL2\), 64³/); ok('?gpu: трёхмерная модель 64³ на видеокарте запущена');
await p.goto('about:blank');
assert.deepEqual(gpuErr, []); ok('новые пути без ошибок страницы');
// v8: жизнь и макромолекулы.
await p.goto('about:blank'); await p.goto(file + '#m=life&sub=leaf&Td=1.5&Tn=0.05&lph=45'); await p.waitForTimeout(800);
assert.match(await txt('life'), /запас ночью \/ днём у них \(без расхода\)\s*1 \/ 0,616/); ok('«Жизнь → лист»: у них ночью запас полон, днём 0,616');
await p.locator('#mode-life .presets button', { hasText: 'Белые ночи' }).click(); await p.waitForTimeout(400);
assert.match(await txt('life'), /у них \(без расхода\)\s*0,616 \/ 0,616/); ok('«Жизнь → лист»: в белые ночи кормиться нечем');
await p.goto('about:blank'); await p.goto(file + '#m=life&sub=memory'); await p.waitForTimeout(800);
{ const t = await txt('life'); const a = t.match(/мир A: след до события \/ после\s*(\d+) \/ (\d+)/), b = t.match(/мир B: след до события \/ после\s*(\d+) \/ (\d+)/);
  assert.ok(+a[1] === 0 && +a[2] > 50 && +b[1] > 50 && +b[2] === 0, t.slice(0, 200)); ok('«Жизнь → отпечаток»: у A след после события, у B — до'); }
await p.goto('about:blank'); await p.goto(file + '#m=matter&sub=mol'); await p.waitForTimeout(600);
await p.locator('#mode-matter .presets button', { hasText: 'Цепь у предела' }).click(); await p.waitForTimeout(300);
assert.match(await txt('matter'), /основное состояние\s*устойчиво/);
await p.locator('#mode-matter .presets button', { hasText: 'Та же цепь чуть длиннее' }).click(); await p.waitForTimeout(300);
assert.match(await txt('matter'), /основное состояние\s*излучает/); ok('«Вещество → макромолекула»: цепь длиннее предела излучает');
await p.locator('#mode-matter .presets button', { hasText: 'Лист 9×9' }).click(); await p.waitForTimeout(300);
assert.match(await txt('matter'), /основное состояние\s*устойчиво/); ok('«Вещество → макромолекула»: лист 9×9 держит при связях, где цепь — только 9');
assert.deepEqual(gpuErr, []); ok('новые режимы без ошибок страницы');
await b.close();

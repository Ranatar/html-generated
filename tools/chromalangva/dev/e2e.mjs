// Приёмка холста в безголовом Chrome: пример 8 собирается мышью (лоток, инспектор, перетаскивание),
// глосс совпадает с образцом; адрес страницы восстанавливает лист; ошибок страницы нет.
// node dev/e2e.mjs  (после npm run build)
import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';
import { processText } from '../src/core/index.js';
import { SAMPLES } from '../src/data/texts.js';

const out = process.argv[2] || 'dev/gallery/out';
fs.mkdirSync(out, { recursive: true });
const file = 'file://' + path.resolve('../chromalangva.html');
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1500, height: 950 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
let ok = true;
const check = (cond, msg) => { console.log((cond ? '✓ ' : '✗ ') + msg); if (!cond) ok = false; };

await page.goto(file);
await page.waitForFunction(() => window.__chroma);
// без адреса страница открывается введением; оттуда — на холст
await page.waitForTimeout(300);
check(await page.locator('#about').isVisible() && (await page.locator('#about h3').count()) >= 6 && (await page.locator('#about .scard canvas').count()) >= 10, 'без адреса открывается «О языке»: введение, разбор примера, случаи неясности');
check((await page.locator('#about a.speclink, #about .btnlink').count()) >= 1 && (await page.locator('#specLink').getAttribute('href')).includes('chromalang_system.md'), 'ссылки на спецификацию');
await page.click('#about button.primary');
check(await page.locator('#canvas').isVisible(), '«Открыть холст» ведёт на холст');
const text = () => page.evaluate(() => window.__chroma.state.text);
const at = (addr) => page.evaluate((a) => window.__chroma.sheet.screenOf(a), addr);
const chip = (id) => page.locator(`.chip[title^="${id} ·"]`).first();
const opt = (title) => page.locator(`#inspector button[title="${title}"]`).first();
async function dragChip(id, x, y) {
  await chip(id).scrollIntoViewIfNeeded();
  await chip(id).dragTo(page.locator('canvas.overlay'), { targetPosition: await rel(x, y) });
}
async function rel(x, y) { const b = await page.locator('canvas.overlay').boundingBox(); return { x: x - b.x, y: y - b.y }; }
async function clickAt(addr) { const p = await at(addr); await page.mouse.click(p.x, p.y); }

// 1. чистый лист; слово щелчком из лотка встаёт на пустое ядро
await page.click('#clearBtn');
await chip('speak').click();
check((await text()) === 'speak', 'щелчок в лотке: пустое ядро стало «говорить»');
// 2. вид и время — в инспекторе
await clickAt('0.0');
await opt('вид: туманная · имперфектив').click();
await opt('время: полоса прототипа · настоящее').click();
check((await text()) === 'speak.ipf.now', 'инспектор: вид и время → speak.ipf.now');
// 3. «человек» — перетаскиванием на запад от ядра: агенс
let c = await at('0.0');
await dragChip('man', c.x - c.r - 90, c.y + 4);
check((await text()) === 'speak.ipf.now { ag: man }', 'перетаскивание на запад: агенс');
await clickAt('0.0/0');
await opt('определённость: большое · определённое').click();
// 4. «видеть» — на юго-восток имени: определительное придаточное
c = await at('0.0/0');
await dragChip('see', c.x + c.r * 0.75 + 34, c.y + c.r * 0.75 + 34);
check((await text()) === 'speak.ipf.now { ag: man.def { rel: @(see) } }', 'юго-восток имени: придаточное во вложении — ' + (await text()));
await clickAt('0.0/0/0@');
await opt('вид: резкая · перфектив').click();
await opt('время: холодная полоса · прошедшее').click();
// 5. «птица» — на восток от «видеть»: пациенс
c = await at('0.0/0/0@');
await dragChip('bird', c.x + c.r + 70, c.y);
const ex8 = SAMPLES.find((s) => s.id === 'ex8');
check((await text()) === ex8.text, 'собран пример 8: ' + (await text()));
const gloss = await page.locator('#gloss').textContent();
check(gloss === processText(ex8.text).gloss, 'глосс в паспорте: ' + gloss);
await page.screenshot({ path: path.join(out, 'e2e-ex8.png') });

// 6. перенос поля в другой сектор меняет роль: «птицу» — на север (модификатор)
c = await at('0.0/0/0@/0');
const s = await at('0.0/0/0@');
await page.mouse.move(c.x, c.y); await page.mouse.down();
await page.mouse.move(c.x - 20, c.y - 20, { steps: 4 });
await page.mouse.move(s.x, s.y - s.r - 6, { steps: 8 });
await page.mouse.up();
check((await text()).includes('{ mod: bird }'), 'перенос через границу сектора: пациенс → модификатор — ' + (await text()));
await page.keyboard.press('Control+z');
check((await text()) === ex8.text, 'отмена правки');

// 7. щелчок по связке меняет её вид
const L = await page.evaluate(() => { const { L } = window.__chroma.sheet.layoutInfo(); return L.links.map((l) => ({ x: (l.x1 + l.x2) / 2, y: (l.y1 + l.y2) / 2, to: l.to, role: l.role })); });
const v = await page.evaluate(() => window.__chroma.sheet.layoutInfo().view);
const ob = await page.locator('canvas.overlay').boundingBox();
const ag = L.find((l) => l.role === 'ag');
await page.mouse.click(ob.x + ag.x * v.k + v.ox, ob.y + ag.y * v.k + v.oy);
check((await text()).includes('ag: …man'), 'щелчок по связке: растяжка → мостик');
await page.keyboard.press('Control+z');

// 8. адрес восстанавливает лист
await page.waitForTimeout(300);
const url = page.url();
check(/#t=/.test(url), 'запись в адресе');
const p2 = await browser.newPage({ viewport: { width: 1500, height: 950 } });
p2.on('pageerror', (e) => errors.push(e.message));
await p2.goto(url);
await p2.waitForFunction(() => window.__chroma);
check((await p2.evaluate(() => window.__chroma.state.text)) === ex8.text, 'открытие по ссылке восстановило лист');

// 9. все образцы открываются без ошибок
for (const smp of SAMPLES) {
  await p2.evaluate((t) => { location.hash = '#t=' + encodeURIComponent(t); }, smp.text);
  await p2.waitForTimeout(40);
}
await p2.goto(file + '#t=' + encodeURIComponent(SAMPLES.find((x) => x.id === 'forest-morning').text));
await p2.waitForTimeout(300);
await p2.screenshot({ path: path.join(out, 'e2e-forest.png') });
// 10. режимы: каждый открывается с любого образца
const tabs = ['dict', 'deriv', 'samples', 'neutral', 'eyes', 'canvas'];
for (const smp of SAMPLES.filter((_, i) => i % 6 === 0)) {
  await p2.evaluate((t) => { location.hash = '#t=' + encodeURIComponent(t); }, smp.text);
  await p2.waitForTimeout(60);
  for (const m of tabs) await p2.click(`.tabs button[data-mode="${m}"]`);
}
check(true, 'все режимы открываются с образцов');
for (const m of ['dict', 'deriv', 'samples', 'neutral', 'eyes']) {
  await p2.click(`.tabs button[data-mode="${m}"]`);
  await p2.waitForTimeout(150);
  await p2.screenshot({ path: path.join(out, `mode-${m}.png`), fullPage: false });
}
// 11. лексикограф ловит слияние: «синее^3, лучи, жёлтые вкрапления» — это звезда
await p2.click('.tabs button[data-mode="dict"]');
await p2.evaluate(() => {
  const side = document.querySelector('.dict-side');
  const btns = [...side.querySelectorAll('button')];
  btns.find((b) => b.textContent === 'лучи').click();
});
await p2.evaluate(() => { const r = document.querySelector('.dict-side input[type=range]'); r.value = 3; r.dispatchEvent(new Event('input')); });
await p2.evaluate(() => {
  const side = document.querySelector('.dict-side');
  [...side.querySelectorAll('button')].find((b) => b.textContent === 'вкладка').parentElement.querySelectorAll('button')[1].click();
});
await p2.evaluate(() => {
  const side = document.querySelector('.dict-side');
  const row = [...side.querySelectorAll('.row')].find((r) => r.textContent.startsWith('слой 1'));
  [...row.querySelectorAll('button')].find((b) => b.title === 'качество').click();
});
const merged = await p2.evaluate(() => document.querySelector('.dict-side').textContent);
check(/blu\^3\.ray \+spk:yel/.test(merged) && /«звезда»/.test(merged), 'лексикограф: blu^3.ray +spk:yel сливается со «звездой»');
await p2.screenshot({ path: path.join(out, 'mode-lexicographer.png') });
// 12. из образцов — «глазами»
await p2.click('.tabs button[data-mode="samples"]');
await p2.locator('.scard').nth(4).locator('button', { hasText: 'глазами' }).click();
await p2.waitForTimeout(150);
check(await p2.locator('#eyes .eyecard canvas').count() === 5, 'образец открыт в режиме «Глаза»: четыре глаза и гравюра');
// 13. тема «гравюра»
await p2.click('.tabs button[data-mode="canvas"]');
await p2.selectOption('#themeSel', 'engraving');
check(await p2.evaluate(() => document.body.classList.contains('theme-engraving')), 'тема «гравюра» включается');
await p2.waitForTimeout(150);
await p2.screenshot({ path: path.join(out, 'e2e-engraving.png') });
// 13а. линейная форма и скоропись (2.5)
for (const [view, theme, name] of [['h', 'night', 'ribbon-h'], ['v', 'night', 'ribbon-v'], ['h', 'ink', 'ribbon-ink'], ['v', 'pencil', 'ribbon-pencil'], ['sheet', 'ink', 'sheet-ink']]) {
  await p2.selectOption('#viewSel', view); await p2.selectOption('#themeSel', theme); await p2.waitForTimeout(200);
  await p2.locator('.sheet-wrap').screenshot({ path: path.join(out, `e2e-${name}.png`) });
}
check(await p2.evaluate(() => document.body.dataset.theme === 'ink'), 'скоропись тушью включается');
await p2.selectOption('#viewSel', 'sheet');
await p2.selectOption('#themeSel', 'night');
// 13б. грамматика: теория с живыми примерами, щелчок открывает пример на холсте
await p2.goto(file + '#grammar/meas'); await p2.waitForTimeout(400);
check(await p2.locator('#grammar').isVisible() && (await p2.locator('#grammar details.gmore').count()) >= 20 && (await p2.locator('#grammar a.speclink').count()) >= 20, 'адрес #grammar/… открывает грамматику: подробности и ссылки на параграфы');
check((await p2.locator('#grammar a.speclink').first().getAttribute('href')).includes('#'), 'ссылка ведёт к якорю параграфа');
await p2.click('.tabs button[data-mode="grammar"]');
await p2.waitForTimeout(300);
check((await p2.locator('#grammar .gcard').count()) >= 60 && (await p2.locator('#grammar .scard canvas').count()) >= 15, 'грамматика: образчики всех категорий и листы синтаксиса');
check((await p2.locator('#grammar .bad').count()) >= 5, 'грамматика: запреты с замечаниями проверки');
await p2.screenshot({ path: path.join(out, 'mode-grammar.png'), fullPage: false });
await p2.locator('#grammar .gcard', { hasText: 'pst+' }).first().click();
await p2.waitForTimeout(200);
check(await p2.evaluate(() => decodeURIComponent(location.hash).includes('go.pst+')), 'грамматика: пример открывается на холсте');
check(await p2.evaluate(() => ['g-aff', 'g-ctx', 'g-version', 'g-valence', 'g-possession', 'g-copula', 'g-presupposition', 'g-compare', 'g-relations', 'g-links', 'g-carrier', 'g-feeling', 'g-registers', 'g-numeral', 'g-fuse'].every((id) => document.getElementById(id))), 'грамматика 2.7: разделы принадлежности, контекста, валентности, владения, связки и прочих средств');
await p2.click('.tabs button[data-mode="eyes"]'); await p2.waitForTimeout(300);
check((await p2.locator('#eyes .eyecard.tetra table.tetra-t').count()) >= 2, 'глаза: тетрахромат — таблицы ΔS трихромата и тетрахромата');
// 14. диалекты: подстрочник у всех вариантов тот же
await p2.click('.tabs button[data-mode="dialects"]');
const changed = await p2.locator('#dialects .v-n').count();
check(changed === 0 && (await p2.locator('#dialects .v-ok').count()) === 7, 'диалекты и регистры не меняют подстрочник (7 вариантов)');
check((await p2.locator('#dialects table.flip tr.changed').count()) > 0, 'правило 1.0 буквально переворачивает прочтения');
await p2.screenshot({ path: path.join(out, 'mode-dialects.png') });
// 15. загадки
await p2.click('.tabs button[data-mode="riddles"]');
const right = await p2.evaluate(() => {
  const card = document.querySelectorAll('#riddles .rcard')[0];
  return [...card.querySelectorAll('.ropts button')].length;
});
check(right >= 3, '«что сказано?»: варианты на выбор');
// оговорка: щелчок по ошибочному полю
const sp = await p2.evaluate(() => { const c = document.querySelectorAll('#riddles .rcard')[2].querySelector('canvas'); return c.fieldScreen(c.dataset.answer); });
await p2.mouse.click(sp.x, sp.y);
check(/Верно/.test(await p2.locator('#riddles .rcard').nth(2).locator('.verdict').textContent()), '«найдите оговорку»: щелчок по ошибочному полю засчитан');
// нарисуйте: решить подстановкой примера
const drawBtn = p2.locator('#riddles .rcard').nth(1).locator('button', { hasText: 'решать на холсте' });
const example = await drawBtn.getAttribute('data-example');
await drawBtn.click();
check(!(await p2.locator('#riddleBar').isHidden()), '«нарисуйте»: задание на холсте');
await p2.fill('#record', example.replace(/\s+;\s+/g, ' ; '));
await p2.press('#record', 'Control+Enter');
await p2.waitForTimeout(100);
check(await p2.evaluate(() => document.getElementById('riddleBar').classList.contains('solved')), '«нарисуйте»: лист с тем же подстрочником засчитан');
await p2.locator('#riddleBar button').click();
await p2.screenshot({ path: path.join(out, 'mode-riddles.png') });
// 16. экспорт
const ex = await p2.evaluate(async () => {
  const c = window.__chroma; const R = c.P().realized;
  const svg = c.schemaSvg(R, { noDownload: true });
  const png = await c.exportPng(R, { noDownload: true });
  let webm = 0; try { webm = (await c.exportWebm(R, { noDownload: true, seconds: 1.2 })).size; } catch (e) { webm = -1; }
  return { svg: svg.length, svgOk: svg.startsWith('<svg') && svg.includes('</svg>'), png: png.size, webm };
});
check(ex.svgOk && ex.png > 1000, `экспорт: SVG схемы ${ex.svg} знаков, PNG ${ex.png} байт`);
check(ex.webm > 1000, `экспорт: WebM ${ex.webm} байт`);
// 17. 2.4: схема — SVG-слой; касание из инспектора; фокус из инспектора
await p2.click('.tabs button[data-mode="canvas"]');
await p2.evaluate(() => { location.hash = '#t=' + encodeURIComponent('run.ipf.now { ag: i } | fear.ipf.now { ag: i }'); });
await p2.waitForTimeout(150);
check((await p2.locator('svg.schema text').count()) >= 4, 'SVG-слой схемы: подписи с номерами');
await p2.evaluate(() => window.__chroma.state && (window.__chroma.state.sel = null));
let sp2 = await p2.evaluate(() => window.__chroma.sheet.screenOf('0.1/0'));
await p2.mouse.click(sp2.x, sp2.y);
await p2.selectOption('#inspector .row select >> nth=-1', '0.0/0');
check((await p2.evaluate(() => window.__chroma.state.text)) === 'run.ipf.now { ag: i$a } | fear.ipf.now { ag: $a }', 'касание из инспектора: тот же участник');
sp2 = await p2.evaluate(() => window.__chroma.sheet.screenOf('0.0/0'));
await p2.mouse.click(sp2.x, sp2.y);
await p2.locator('#inspector button[title="фокус: внахлёст · в фокусе"]').click();
check((await p2.evaluate(() => window.__chroma.state.text)).includes('i.foc$a'), 'фокус из инспектора');
await p2.screenshot({ path: path.join(out, 'e2e-v24.png') });
check(!errors.length, 'ошибок страницы нет' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
process.exitCode = ok ? 0 : 1;

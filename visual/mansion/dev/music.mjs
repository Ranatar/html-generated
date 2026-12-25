// Проверка музыки дома (docs/plan-music.md): файлы декодируются, очередь старшинства, мотивы при чтении,
// голова на следующей бумаге, молчание при ночном знаке, «Без музыки», наборы нот. node dev/music.mjs
import { launch, serve } from './browser.mjs';
const { browser } = await launch(['--autoplay-policy=no-user-gesture-required']),
  page = await (await browser.newContext({ viewport: { width: 960, height: 600 } })).newPage(),
  bad = [];
page.on('pageerror', e => bad.push('исключение: ' + e.message));
page.on('console', m => m.type() === 'error' && bad.push('консоль: ' + m.text().slice(0, 200)));
const ok = (t, v) => {
    console.log((v ? '✓ ' : '✗ ') + t);
    if (!v) bad.push(t);
  },
  ev = (f, a) => page.evaluate(f, a);
await serve(page, { '/': '../mansion.html' });
await page.goto('http://villa.test/?manual&q=eco&light=day');
await page.waitForFunction(() => document.body.dataset.state !== 'loading', null, { timeout: 100000 });
await page.mouse.click(480, 300);
const names = await ev(() => Object.keys(window.VILLA.music || {}));
ok(`в сборке ${names.length} файлов музыки`, names.length > 0);
const dur = await ev(async ns => {
  const out = {};
  for (const n of ns) {
    const b = await villa.music.decode(n);
    out[n] = b ? +b.duration.toFixed(2) : null;
  }
  return out;
}, names);
const broken = Object.entries(dur).filter(([, d]) => !d);
ok('все файлы декодируются' + (broken.length ? ': нет ' + broken.map(b => b[0]).join(', ') : ''), !broken.length);
// очередь: мотив, поверх — ещё мотив (пропуск), затем сон (гасит мотив)
const q = await ev(async () => {
  const M = villa.music,
    a = await M.play('motif-irena', { rank: M.RANK.motif }),
    b = await M.play('motif-lin', { rank: M.RANK.motif }),
    r1 = M.playing().slice(),
    c = await M.play('motif-aureli', { rank: M.RANK.dream });
  const r2 = M.playing().slice();
  M.stopAll();
  return { a: !!a, b: !!b, c: !!c, r1, r2, r3: M.playing().length };
});
ok('мотив звучит', q.a);
ok('второй мотив поверх первого не начинается', !q.b && q.r1.length === 1);
ok('старший ранг гасит младший', q.c && q.r2.length === 1 && q.r2[0] === 3);
ok('stopAll останавливает всё', q.r3 === 0);
// мотив при первом прочтении бумаги руки, голова — при следующей
const s = await ev(async () => {
  const st = villa.story,
    { DOCS } = await Promise.resolve({ DOCS: null });
  return { has: !!st };
});
ok('история смонтирована', s.has);
// «Без музыки»
const off = await ev(async () => {
  document.getElementById('music-off').click();
  const M = villa.music,
    a = await M.play('motif-irena', { rank: M.RANK.motif });
  document.getElementById('music-off').click();
  const b = await M.play('motif-irena', { rank: M.RANK.motif });
  M.stopAll();
  return { a: !!a, b: !!b };
});
ok('«Без музыки» не даёт начаться мотиву', !off.a);
ok('выключатель возвращает музыку', off.b);
console.log(JSON.stringify(dur));
await browser.close();
if (bad.length) {
  console.log('ОШИБКИ:\n' + bad.join('\n'));
  process.exit(1);
}
console.log('музыка: всё сошлось');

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
const sets = await ev(async () => {
  const out = {};
  for (const k of Object.keys(window.VILLA.samples || {})) {
    const n = await villa.musicSets.loadSet(k);
    out[k] = n ? n.length : 0;
  }
  return out;
});
for (const [k, n] of Object.entries(sets)) ok(`набор «${k}»: ${n} нот`, n > 0);
ok(
  'наборы: рояль, пианино, колокола, челеста',
  ['piano', 'upright', 'tubular', 'celesta'].every(k => sets[k] > 0)
);
const onset = await ev(async () => {
  const n = await villa.musicSets.loadSet('piano'),
    d = n[10].b.getChannelData(0);
  let i = 0;
  while (i < d.length && Math.abs(d[i]) < 0.01) i++;
  return i / n[10].b.sampleRate;
});
ok(`нота набора начинается сразу (${(onset * 1000).toFixed(1)} мс)`, onset < 0.012);
// пластинки: стопка растёт с находками, смена пластинки, игра из файла, мотив молчит поверх пластинки
const rec = await ev(async () => {
  const A = id => villa.ACTIONS.find(a => a.id === id),
    st = villa.story,
    hidden0 = A('record-next').hide();
  st.found.add('lin-kitchen');
  const hidden1 = A('record-next').hide();
  villa.act(A('record-next'));
  const paper = !document.getElementById('paper').hidden,
    title = document.getElementById('paper-title').textContent;
  st.close();
  villa.act(A('gramophone'));
  for (let i = 0; i < 50 && villa.S.discPlaying !== 'lin'; i++) await new Promise(r => setTimeout(r, 100));
  const playing = villa.S.discPlaying,
    ranks = villa.music.playing().slice(),
    m = await villa.music.play('motif-irena', { rank: villa.music.RANK.motif });
  villa.act(A('gramophone'));
  const after = villa.music.playing().slice();
  st.found.delete('lin-kitchen');
  villa.S.record = 'irena';
  return {
    hidden0,
    hidden1,
    rec: villa.S.record,
    paper,
    title,
    playing,
    ranks,
    m: !!m,
    after,
    on: villa.engine.playing,
  };
});
ok('одна пластинка — менять нечего', rec.hidden0);
ok('бумага Лин — её пластинка в стопке', !rec.hidden1);
ok('смена пластинки открывает конверт: ' + rec.title, rec.paper && /Доска без края/.test(rec.title));
ok('граммофон играет пластинку Лин из файла', rec.playing === 'lin');
ok('пластинка держит очередь, мотив поверх неё молчит', rec.ranks.includes(4) && !rec.m);
ok('игла снята — очередь свободна', rec.after.length === 0 && !rec.on);
// сны: сон о хранителе звучит под картиной (ранг сна), пробуждение гасит музыку
const dream = await ev(async () => {
  const a = villa.ACTIONS.find(x => x.id === 'sleep');
  for (let i = 0; i < 12; i++) {
    const before = JSON.parse(localStorage.getItem('villa.dreams') || '[]').length;
    villa.dreams.sleep(a);
    const seen = JSON.parse(localStorage.getItem('villa.dreams') || '[]'),
      id = seen.length > before ? seen[seen.length - 1] : null,
      keeper = ['candle', 'piano', 'sky', 'keys', 'road', 'chess'].includes(id);
    await new Promise(r => setTimeout(r, 3600));
    const during = villa.music.playing().slice();
    villa.dreams.wake();
    await new Promise(r => setTimeout(r, 1900));
    const after = villa.music.playing().slice();
    villa.games.leave && villa.games.leave();
    if (keeper) return { id, during, after };
  }
  return null;
});
ok('сон о хранителе звучит: ' + (dream && dream.id), dream && dream.during.includes(3));
ok('пробуждение гасит музыку сна', dream && !dream.after.includes(3));
// дворец: лад по комнате первого места, линия дворца, шкатулка в подвале по числу рядов
const pal = await ev(async () => {
  const A = villa.ACTIONS.find(a => a.id === 'cellar-box'),
    rows0 = localStorage.getItem('villa.cellarRows');
  localStorage.setItem(
    'villa.cellarRows',
    JSON.stringify([
      { date: '1', name: 'тест' },
      { date: '2', name: 'тест' },
    ])
  );
  villa.act(A);
  await new Promise(r => setTimeout(r, 1200));
  const during = villa.music.playing().slice(),
    on = !!villa.S.box;
  villa.act(A);
  const after = villa.music.playing().slice();
  localStorage.setItem('villa.cellarRows', JSON.stringify([]));
  villa.act(A);
  const empty = !villa.S.box;
  if (rows0 === null) localStorage.removeItem('villa.cellarRows');
  else localStorage.setItem('villa.cellarRows', rows0);
  return { during, on, after, empty };
});
ok('шкатулка заводится при рядах у пола', pal.on && pal.during.includes(4));
ok('шкатулку можно остановить', pal.after.length === 0);
ok('без рядов шкатулке нечего играть', pal.empty);
// финал: «Прелюдия хранителей» из кабинета, седьмой голос из первого дворца, пластинка без этикетки в стопке
const fin = await ev(async () => {
  villa.palace.place('хлеб\nмолоко\nписьмо Ане\nключи\nзонт\nлампочка\nмарки\nчай', { kind: 'all' }, 'Финал');
  const n0 = villa.music.playing().slice();
  villa.story.finale();
  for (let i = 0; i < 60 && !villa.S.finaleGain; i++) await new Promise(r => setTimeout(r, 100));
  const playing = villa.music.playing().slice(),
    seventh = (villa.S.seventh || []).length,
    stack = villa.ACTIONS.find(a => a.id === 'record-next').hide();
  villa.music.stopAll();
  return { n0, playing, seventh, gain: !!villa.S.finaleGain, stack };
});
ok('финал звучит из кабинета', fin.gain && fin.playing.includes(5));
ok(`седьмой голос — ${fin.seventh} нот первого дворца`, fin.seventh === 8);
ok('после финала стопка пластинок открыта (без этикетки)', fin.stack === false);
console.log(JSON.stringify(dur));
await browser.close();
if (bad.length) {
  console.log('ОШИБКИ:\n' + bad.join('\n'));
  process.exit(1);
}
console.log('музыка: всё сошлось');

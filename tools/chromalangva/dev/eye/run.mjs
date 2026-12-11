// Прогон глаза машины в безголовом Chrome: отчёт о восстановимости каналов.
// node dev/eye/run.mjs [выходной каталог]
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const out = process.argv[2] || 'dev/eye/out';
fs.mkdirSync(out, { recursive: true });
const js = (await build({ entryPoints: ['dev/eye/entry.js'], bundle: true, format: 'iife', globalName: 'EYE', write: false, charset: 'utf8', target: ['chrome100'] })).outputFiles[0].text;
const page_ = path.resolve(out, 'eye.html');
fs.writeFileSync(page_, `<!doctype html><meta charset="utf-8"><body><script>${js}</script>`);
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.goto('file://' + page_);
const res = await page.evaluate(() => EYE.runAll());
await browser.close();
fs.writeFileSync(path.join(out, 'eye.json'), JSON.stringify(res, null, 1));

// сводка: по каждому каналу — доля верных и путаница
const channels = { root: 'категория (корень) — по кодовой книге', hueRoot: 'категория — только по тону', row: 'строка (абстрактность)', mod: 'модальность', aspect: 'вид (кромка)', sep: 'отделённость', num: 'число', person: 'лицо', evid: 'способ явления' };
const lines = [];
const summary = {};
for (const [ch, name] of Object.entries(channels)) {
  const tch = ch === 'hueRoot' ? 'root' : ch;
  const items = res.filter((r) => r.truth[tch] != null);
  if (!items.length) continue;
  const ok = items.filter((r) => r.got[ch] === r.truth[tch]);
  const conf = {};
  for (const r of items) if (r.got[ch] !== r.truth[tch]) { const k = `${r.truth[tch]}→${r.got[ch]}`; conf[k] = (conf[k] || 0) + 1; }
  summary[ch] = { name, n: items.length, ok: ok.length, conf };
  lines.push(`${name.padEnd(40)} ${String(ok.length).padStart(3)}/${String(items.length).padEnd(3)} ${(100 * ok.length / items.length).toFixed(0).padStart(3)}%  ${Object.entries(conf).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k}×${v}`).join(', ')}`);
}
// модальность — отдельно по строкам и в ирреалисе
const body = res.filter((r) => r.set === 'тело');
for (const row of ['abs', 'neu', 'con']) {
  const s = body.filter((r) => r.truth.row === row);
  lines.push(`  тело, строка ${row}: корень ${s.filter((r) => r.got.root === r.truth.root).length}/${s.length}, модальность ${s.filter((r) => r.got.mod === r.truth.mod).length}/${s.length}`);
}
for (const m of ['re', 'pot', 'opt', 'dub', 'irr']) {
  const s = body.filter((r) => r.truth.mod === m);
  lines.push(`  тело, модальность ${m}: корень ${s.filter((r) => r.got.root === r.truth.root).length}/${s.length}, сама модальность ${s.filter((r) => r.got.mod === r.truth.mod).length}/${s.length}`);
}
// глаз с порогом: к медиане тела — шум на уровне порога различения (σ = 0,01 по осям OKLab, ΔE ≈ 0,02)
const { bodyLab, ROOTS } = await import('../../src/data/phonology.js');
const { deltaE } = await import('../../src/core/color.js');
const BOOK = [];
for (const r of ROOTS) for (const row of ['abs', 'neu', 'con']) for (const m of ['re', 'pot', 'opt', 'dub', 'irr']) BOOK.push({ root: r.id, row, mod: m, lab: bodyLab(r.id, 1, row, m) });
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
const noisy = {};
const T = 60;
lines.push('', 'Глаз с порогом (шум ΔE ≈ 0,02), доля верных из ' + T + ' прочтений каждого поля:');
for (const m of ['re', 'pot', 'opt', 'dub', 'irr']) for (const row of ['abs', 'neu', 'con']) {
  const s = body.filter((r) => r.truth.mod === m && r.truth.row === row);
  let rootOk = 0, modOk = 0, n = 0;
  for (const r of s) for (let k = 0; k < T; k++) {
    const q = r.med.map((v) => v + gauss() * 0.01);
    let b = null; for (const x of BOOK) { const d = deltaE(q, x.lab); if (!b || d < b.d) b = { ...x, d }; }
    n++; if (b.root === r.truth.root) rootOk++; if (b.mod === r.truth.mod) modOk++;
  }
  noisy[m + ':' + row] = { root: rootOk / n, mod: modOk / n };
}
lines.push('  модальность    строка: abs        neu        con   (категория / модальность)');
for (const m of ['re', 'pot', 'opt', 'dub', 'irr']) lines.push('  ' + m.padEnd(13) + ['abs', 'neu', 'con'].map((row) => { const v = noisy[m + ':' + row]; return `${(100 * v.root).toFixed(0).padStart(3)}% / ${(100 * v.mod).toFixed(0).padStart(3)}%`; }).join('   '));
summary.noisy = noisy;
fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify(summary, null, 1));
console.log(lines.join('\n'));

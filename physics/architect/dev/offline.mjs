// npm run verify:offline — страница обходится своими файлами: в index.html, стилях и модулях нет чужих адресов,
// сетевых вызовов и имён пакетов, а всё подключённое лежит в папке. Тем же правилам отвечает автономный файл.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pageFiles, ROOT } from './site.mjs';

const bad = [],
  files = new Set(pageFiles()),
  OWN = /^https:\/\/ranatar\.github\.io\/html-generated\/|^http:\/\/(www\.w3\.org|localhost:8000)\//;
const around = (text, m) => `…${text.slice(Math.max(0, m.index - 30), m.index + 50).replace(/\s+/g, ' ')}…`;
/** Чего не должно быть ни в одном файле. */
function calls(name, text) {
  for (const [re, what] of [
    [/@import\b/, '@import в стилях'],
    [/url\(\s*["']?(?!data:|#)[^)"']+/, 'url() в стилях'],
    [/\bfetch\s*\(/, 'fetch'],
    [/XMLHttpRequest/, 'XMLHttpRequest'],
    [/\bWebSocket\b/, 'WebSocket'],
    [/sendBeacon/, 'sendBeacon'],
    [/\bimport\s*\(/, 'динамический import'],
    [/\beval\s*\(/, 'eval'],
  ]) {
    const m = text.match(re);
    if (m) bad.push(`${name}: ${what}: ${around(text, m)}`);
  }
  for (const m of text.matchAll(/https?:\/\/[^\s"'`<>)]+/g)) if (!OWN.test(m[0])) bad.push(`${name}: адрес ${m[0]}`);
}
const LINK = /<(script|link|img|iframe|audio|video|source)\b[^>]*?\b(src|href)=["']?([^"'\s>]+)/gi;
const head = (name, html) => {
  if (!/<html[^>]*\blang="ru"/.test(html) || !/charset="?utf-8/i.test(html))
    bad.push(`${name}: нет языка или кодировки`);
};

for (const f of files) {
  const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
  calls(f, text);
  if (f.endsWith('.js'))
    for (const m of text.matchAll(/^(?:import|export)\b[^;]*?from\s+'([^']+)'|^import\s+'([^']+)'/gm)) {
      const to = m[1] ?? m[2];
      if (!/^\.\.?\//.test(to) || !files.has(path.posix.join(path.posix.dirname(f), to)))
        bad.push(`${f}: модуль «${to}»`);
    }
}
const page = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
head('index.html', page);
for (const m of page.matchAll(LINK)) if (!/^(data:|#)/.test(m[3]) && !files.has(m[3])) bad.push(`index.html: ${m[0]}`);

const made = spawnSync(process.execPath, ['build.mjs'], { cwd: ROOT, encoding: 'utf8' });
if (made.status) bad.push('автономный файл не собрался: ' + made.stderr.slice(0, 400));
else {
  const one = fs.readFileSync(path.join(ROOT, 'dist/architect.html'), 'utf8');
  calls('dist/architect.html', one);
  head('dist/architect.html', one);
  for (const m of one.matchAll(LINK))
    if (!/^(data:|#)/.test(m[3])) bad.push(`dist/architect.html: ${m[0].slice(0, 120)}`);
}
if (bad.length) {
  console.error(bad.join('\n'));
  process.exit(1);
}
console.log(`Чужих адресов нет: файлов ${files.size}. Автономный файл самодостаточен.`);

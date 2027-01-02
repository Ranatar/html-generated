// npm run verify:offline — готовая страница самодостаточна: нет внешних адресов, импортов и сетевых вызовов.
import fs from 'node:fs';
const html = fs.readFileSync('../architect.html', 'utf8'),
  bad = [];
for (const m of html.matchAll(/<(script|link|img|iframe|audio|video|source)\b[^>]*?\b(src|href)=["']?([^"'\s>]+)/gi))
  if (!/^(data:|#)/.test(m[3])) bad.push(`внешний файл: ${m[0].slice(0, 120)}`);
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
  const m = html.match(re);
  if (m) bad.push(`${what}: …${html.slice(Math.max(0, m.index - 30), m.index + 50).replace(/\s+/g, ' ')}…`);
}
for (const m of html.matchAll(/https?:\/\/[^\s"'`<>)]+/g))
  if (!/^http:\/\/www\.w3\.org\//.test(m[0])) bad.push('адрес: ' + m[0]);
if (!/<html[^>]*\blang="ru"/.test(html) || !/charset="?utf-8/i.test(html)) bad.push('нет языка или кодировки');
if (bad.length) {
  console.error(bad.join('\n'));
  process.exit(1);
}
console.log(`Страница самодостаточна: ${Math.round(html.length / 1024)} КБ, внешних ссылок нет.`);

// Запуск: node dev/essaymath.mjs ../../../synthesises-of-concepts/essays/mundus-orthogonalis.md
// На GitHub формулы пишутся как $`…`$: внутри обратных кавычек Markdown не трогает _ и *.
// Формулы эссе в виде $`…`$: разбор KaTeX и запрет макросов, которых нет на GitHub.
import fs from 'node:fs';
import katex from 'katex';
const src = fs.readFileSync(process.argv[2], 'utf8');
const re = /\$`([^`]*)`\$/g; let m, n = 0, bad = 0;
const banned = /\\(operatorname|href|url|html|require|class|cssId|style)\b/;
while ((m = re.exec(src))) { n++; const f = m[1];
  if (banned.test(f)) { bad++; console.log('✗ запрещённый на GitHub макрос:', f); continue; }
  try { katex.renderToString(f, { throwOnError: true, strict: 'ignore' }); } catch (e) { bad++; console.log('✗', f, e.message.slice(0, 60)); } }
const rest = src.replace(/\$`[^`]*`\$/g, '').replace(/`[^`\n]*`/g, '');
const loose = (rest.match(/\$/g) || []).length;
console.log('формул:', n, 'ошибок:', bad, 'голых $:', loose);
process.exit(bad || loose ? 1 : 0);

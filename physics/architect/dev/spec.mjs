// Печатает только нужную часть плана: node dev/spec.mjs 9 | 6.4 | T18 T19 | D11
import fs from 'node:fs';
const text = fs.readFileSync(new URL('../docs/spec.md', import.meta.url), 'utf8');
const args = process.argv.slice(2);
const heads = [...text.matchAll(/^(#{2,3}) (\d+(?:\.\d+)?)\.? (.*)$/gm)].map(m => ({
  level: m[1].length,
  n: m[2],
  title: m[3],
  at: m.index,
}));
if (!args.length) {
  heads.forEach(h => console.log((h.level === 3 ? '  ' : '') + h.n + ' ' + h.title));
  process.exit();
}
for (const a of args) {
  if (/^[TD]\d+$/i.test(a)) {
    console.log(text.split('\n').find(l => l.startsWith(`| ${a.toUpperCase()} |`)) ?? `нет ${a}`);
    continue;
  }
  const i = heads.findIndex(h => h.n === a);
  if (i < 0) {
    console.log(`нет раздела ${a}`);
    continue;
  }
  const end = heads.slice(i + 1).find(h => h.level <= heads[i].level);
  console.log(
    text
      .slice(heads[i].at, end?.at)
      .replace(/<a id=.*?<\/a>\n?/g, '')
      .trim() + '\n'
  );
}

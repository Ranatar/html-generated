// Собирает docs/status.md прогоном: тесты ядра (node --test) и последняя сквозная проверка (docs/e2e.json).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { hashOf } from '../src/core/canon.js';
const spec = fs.readFileSync('docs/spec.md', 'utf8');
const files = fs
  .readdirSync('test')
  .filter(f => f.endsWith('.test.mjs'))
  .map(f => 'test/' + f);
const out = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...files], {
  encoding: 'utf8',
  maxBuffer: 1 << 26,
}).stdout;
const runs = [...out.matchAll(/^\s*(not ok|ok) \d+ - (.*)$/gm)]
  .filter(m => !m[2].endsWith('.mjs'))
  .map(m => ({ ok: m[1] === 'ok', name: m[2], where: 'ядро' }));
const page = fs.existsSync('../architect.html') ? hashOf(fs.readFileSync('../architect.html', 'utf8')) : null;
const e2e = fs.existsSync('docs/e2e.json') ? JSON.parse(fs.readFileSync('docs/e2e.json', 'utf8')) : null;
const fresh = e2e && e2e.page === page;
if (e2e) runs.push(...e2e.checks.map(c => ({ ...c, where: 'браузер' })));
// что без браузера не считается проверенным
const NEED_BROWSER = new Set(['T01', 'T02', 'T06', 'T12', 'T14']);
const rows = [...spec.matchAll(/^\| (T\d\d) \| (R\d) \| (.*?) \|/gm)].map(([, id, rel, title]) => {
  const mine = runs.filter(r => new RegExp(`\\b${id}\\b`).test(r.name));
  const bad = mine.filter(r => !r.ok),
    browser = mine.some(r => r.where === 'браузер');
  const s = !mine.length
    ? 'не запускался'
    : bad.length
      ? '**ошибка**: ' + bad.map(r => r.name).join('; ')
      : NEED_BROWSER.has(id) && !browser
        ? 'частично: без браузера'
        : NEED_BROWSER.has(id) && !fresh
          ? 'устарел: страница пересобрана после проверки'
          : `пройден (${mine.length})`;
  return `| ${id} | ${rel} | ${title} | ${s} |`;
});
const failed = runs.filter(r => !r.ok);
fs.writeFileSync(
  'docs/status.md',
  `# Статус проверок\n\nФайл собирает \`npm run status\`, руками не правится. Тестов ядра: ${runs.filter(r => r.where === 'ядро').length}, проверок в браузере: ${e2e?.checks.length ?? 0}${e2e ? ` (${e2e.browser})` : ''}, ошибок: ${failed.length}.\n\n| ID | Выпуск | Проверка | Итог |\n|---|---|---|---|\n${rows.join('\n')}\n`
);
console.log(
  rows
    .filter(r => /\| R[0-5] \|/.test(r))
    .map(r =>
      r
        .split('|')
        .filter(Boolean)
        .map(x => x.trim().slice(0, 60))
        .join(' · ')
    )
    .join('\n')
);
if (failed.length) {
  console.log(
    'Ошибки:',
    failed.map(f => f.name)
  );
  process.exitCode = 1;
}

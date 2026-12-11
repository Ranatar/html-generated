// Синхронизация образцов §9 спецификации с ядром:
// строки «Глосс:» и «Опись:» порождаются кодом; из образцов собирается src/data/texts.js.
// Запуск: node dev/spec/sync-examples.mjs [--check]  (с --check только сверяет и падает при расхождении)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { processText } from '../../src/core/index.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(here, 'chromalang_system.src.md');
const TEXTS = path.join(here, '..', '..', 'src', 'data', 'texts.js');
const checkOnly = process.argv.includes('--check');

const src = fs.readFileSync(SRC, 'utf8');
const a = src.indexOf('## 9. Образцы');
const b = src.indexOf('## 10.');
const head = src.slice(0, a);
let sec = src.slice(a, b);
const tail = src.slice(b);

const flat = (s) => s.replace(/\s*\n\s*/g, ' ').trim();
const run = (code) => {
  const r = processText(code);
  if (r.errors.length || r.problems.length) throw new Error('образец не проходит: ' + code.split('\n')[0] + ' — ' + [...r.errors, ...r.problems].join('; '));
  return r;
};

const samples = [];
// Пример N: заголовок, блоки кода, Глосс, Опись, Перевод — до следующего примера или подраздела
const parts = sec.split(/(?=\*\*Пример \d+\.)|(?=### )/);
const rebuilt = parts.map((p) => {
  const m = /^\*\*Пример (\d+)\. (.+?)\*\*/.exec(p);
  if (!m) return p;
  const blocks = [...p.matchAll(/```\n([\s\S]*?)```/g)].map((x) => x[1]);
  const rs = blocks.map(run);
  let out = p.replace(/^Глосс: .*$/m, 'Глосс: ' + rs.map((r) => r.gloss).join(' / '));
  out = out.replace(/^Опись: .*$/m, 'Опись: ' + rs.map((r) => flat(r.description)).join(' — '));
  const tr = /^Перевод: (.*)$/m.exec(out);
  blocks.forEach((code, i) => samples.push({
    id: 'ex' + m[1] + (blocks.length > 1 ? String.fromCharCode(97 + i) : ''),
    title: m[2].replace(/^«|»$/g, ''),
    text: code.trim(),
    translation: tr ? tr[1].split(' — ')[i] || tr[1] : '',
  }));
  return out;
});
sec = rebuilt.join('');

// Связный текст: «Глосс по строкам» — по физическим строкам записи
{
  const m = /(### 9\.6[\s\S]*?```\n)([\s\S]*?)(```)/.exec(sec);
  const code = m[2];
  const r = run(code);
  const lines = r.gloss.split(/ \/ | ‹[^›]+› /);
  const list = lines.map((l, i) => `${i + 1}. ${l}`).join('\n');
  sec = sec.replace(/(Глосс по строкам:\n)([\s\S]*?)(\n\nЗамечания:)/, (_, x, __, z) => x + list + z);
  const story = /> \*(.+)\*/.exec(sec);
  samples.push({ id: 'forest-morning', title: 'Утро в лесу', text: code.trim(), translation: story ? story[1] : '' });
}

const next = head + sec + tail;
if (checkOnly) {
  if (next !== src) { console.error('образцы спецификации расходятся с ядром: запустите без --check'); process.exit(1); }
  console.log('образцы спецификации согласованы с ядром');
} else {
  fs.writeFileSync(SRC, next);
  const js = '// Образцы из §9 спецификации. Порождается dev/spec/sync-examples.mjs — не править руками.\nexport const SAMPLES = ' + JSON.stringify(samples, null, 2) + ';\n';
  fs.writeFileSync(TEXTS, js);
  console.log(`образцов: ${samples.length}; глоссы и описи обновлены`);
}

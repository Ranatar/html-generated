// Форматирование кода: prettier (.prettierrc.json), затем свёртка «таблиц» — массивов коротких числовых
// пар и троек (профили lathe, пути tube, координаты), которые prettier разворачивает по строке на элемент.
// node tools/format.mjs [--check] [файлы…]; без файлов — src, dev, test, bake, tools и build.mjs.
import fs from 'node:fs';
import path from 'node:path';
import * as prettier from 'prettier';

const root = path.dirname(path.dirname(new URL(import.meta.url).pathname)),
  check = process.argv.includes('--check');
const width = JSON.parse(fs.readFileSync(path.join(root, '.prettierrc.json'), 'utf8')).printWidth;
// элемент таблицы: [скаляр, скаляр, …] без вложенных скобок, вызовов и строк
const ROW = /^(\s*)(\[[^[\]()'"`{}]{1,48}\]),$/;

/** Свернуть подряд идущие строки-элементы внутри «X[» … «]» в строки по ширине. */
export function collapse(text) {
  const L = text.split('\n'),
    out = [];
  for (let i = 0; i < L.length; i++) {
    const open = L[i],
      m = /^(.*)\[$/.exec(open);
    if (m) {
      let j = i + 1;
      const rows = [];
      while (j < L.length && ROW.test(L[j])) {
        rows.push(ROW.exec(L[j])[2]);
        j++;
      }
      const close = j < L.length ? /^(\s*)\](.*)$/.exec(L[j]) : null;
      if (rows.length >= 2 && close) {
        const pad = close[1],
          one = m[1] + '[' + rows.join(', ') + ']' + close[2];
        if (one.length <= width) {
          out.push(one);
          i = j;
          continue;
        }
        const inner = pad + '  ',
          lines = [];
        let cur = '';
        for (const r of rows) {
          const t = cur ? cur + ' ' + r + ',' : inner + r + ',';
          if (t.length > width && cur) {
            lines.push(cur);
            cur = inner + r + ',';
          } else cur = t;
        }
        if (cur) lines.push(cur);
        out.push(open, ...lines, L[j]);
        i = j;
        continue;
      }
    }
    out.push(open);
  }
  return joinCalls(out).join('\n');
}
// простой аргумент: число, имя, короткое выражение без скобок и строк — или уже свёрнутая таблица в одну строку
const SCALAR = /^\s*[\w.+\-*/ ]{1,28},?$/,
  TABLE = /^\s*\[\[[^'"`{}()]*\]\],?$/;
/** Вызов, разбитый prettier по аргументу на строку, где все аргументы простые: в одну строку, если влезает; иначе простые аргументы — одной строкой. */
function joinCalls(L) {
  const out = [];
  for (let i = 0; i < L.length; i++) {
    const m = /^(.*\()$/.exec(L[i]);
    if (m && !/^\s*\/\//.test(L[i])) {
      let j = i + 1;
      const args = [];
      while (j < L.length && !/\/[/*]/.test(L[j]) && (SCALAR.test(L[j]) || TABLE.test(L[j]))) {
        args.push(L[j].trim());
        j++;
      }
      const close = j < L.length ? /^(\s*)\)(.*)$/.exec(L[j]) : null;
      if (args.length >= 2 && close && args.some(a => TABLE.test(a))) {
        const one = m[1] + args.join(' ') + ')' + close[2];
        if (one.length <= width) {
          out.push(one);
          i = j;
          continue;
        }
        const pad = close[1] + '  ',
          lines = [];
        let cur = '';
        for (const a of args) {
          if (TABLE.test(a)) {
            if (cur) lines.push(cur);
            lines.push(pad + a);
            cur = '';
            continue;
          }
          const t = cur ? cur + ' ' + a : pad + a;
          if (t.length > width && cur) {
            lines.push(cur);
            cur = pad + a;
          } else cur = t;
        }
        if (cur) lines.push(cur);
        out.push(L[i], ...lines, L[j]);
        i = j;
        continue;
      }
    }
    out.push(L[i]);
  }
  return out;
}

const pick = () => {
  const all = [];
  const walk = d => {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) {
        if (!['vendor', 'node_modules'].includes(f.name)) walk(p);
      } else if (/\.(m?js)$/.test(f.name)) all.push(p);
    }
  };
  for (const d of ['src', 'dev', 'test', 'bake', 'tools'])
    if (fs.existsSync(path.join(root, d))) walk(path.join(root, d));
  all.push(path.join(root, 'build.mjs'));
  return all;
};
const files = process.argv
    .slice(2)
    .filter(a => !a.startsWith('--'))
    .map(f => path.resolve(f)),
  list = files.length ? files : pick();
let bad = 0,
  changed = 0;
for (const f of list) {
  const info = await prettier.getFileInfo(f, { ignorePath: path.join(root, '.prettierignore') });
  if (info.ignored) continue;
  const src = fs.readFileSync(f, 'utf8'),
    opts = await prettier.resolveConfig(f),
    out = collapse(await prettier.format(src, { ...opts, filepath: f }));
  if (out === src) continue;
  if (check) {
    bad++;
    console.log('не отформатирован: ' + path.relative(root, f));
  } else {
    fs.writeFileSync(f, out);
    changed++;
  }
}
if (check) {
  console.log(bad ? `${bad} файл(ов) не отформатировано — npm run format` : 'всё отформатировано');
  process.exit(bad ? 1 : 0);
}
console.log('отформатировано файлов: ' + changed);

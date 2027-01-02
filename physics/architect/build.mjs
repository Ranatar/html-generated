// npm run single — необязательный автономный файл dist/architect.html: открывается с диска двойным щелчком, без сервера.
// Сама страница — index.html — сборки не требует: она подключает модули из src/ как есть.
import { build } from 'esbuild';
import fs from 'node:fs';
const target = ['chrome100', 'firefox100', 'safari15'];
const bundle = async (entry, define = {}) =>
  (
    await build({
      entryPoints: [entry],
      bundle: true,
      format: 'iife',
      write: false,
      charset: 'utf8',
      target,
      minify: !process.argv.includes('--dev'),
      legalComments: 'none',
      define,
    })
  ).outputFiles[0].text;
const swap = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`В index.html нет строки ${from}`);
  return text.replace(from, () => to);
};
const worker = await bundle('src/runtime/worker-entry.js');
const js = (
  await bundle('src/ui/main.js', { __WORKER_SRC__: JSON.stringify(worker), 'import.meta.url': '""' })
).replace(/<\/script/gi, '<\\/script');
let html = fs.readFileSync('index.html', 'utf8').replace(/^<link rel="modulepreload".*\n/gm, '');
html = swap(
  html,
  '<link rel="stylesheet" href="src/styles/base.css">',
  `<style>\n${fs.readFileSync('src/styles/base.css', 'utf8')}</style>`
);
html = swap(html, /<script id="disk">[\s\S]*?<\/script>\n/.exec(html)?.[0] ?? '<script id="disk">', '');
html = swap(html, '<script type="module" src="src/ui/main.js"></script>', `<script>${js}</script>`);
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/architect.html', html);
console.log(`dist/architect.html — ${Math.round(Buffer.byteLength(html) / 1024)} КБ`);

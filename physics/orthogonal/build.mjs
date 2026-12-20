// Сборка: ../orthogonal.html — вся страница одним файлом (открывается с диска двойным щелчком);
//         site/ — та же страница файлами (index.html, app.js, app.css) для GitHub Pages.
import { build } from 'esbuild';
import fs from 'node:fs';

// Chrome 100 / Firefox 100: страница должна работать в Chrome 109 на Windows 7 и в Firefox 115 ESR.
// Рабочие потоки (небо, карта сходимости газа) собираются отдельно и встраиваются строками: из Blob они запускаются и с диска.
const workerOf = async (entry) => (await build({
  entryPoints: [entry], bundle: true, format: 'iife', write: false, charset: 'utf8',
  target: ['chrome100', 'firefox100', 'safari15'], minify: true, legalComments: 'none',
})).outputFiles[0].text;
const workerCode = await workerOf('src/ui/sky-worker-entry.js');
const gasWorkerCode = await workerOf('src/ui/gas-worker-entry.js');
const res = await build({
  entryPoints: ['src/ui/main.js'], bundle: true, format: 'iife', write: false, charset: 'utf8',
  target: ['chrome100', 'firefox100', 'safari15'], minify: process.argv.includes('--min'), legalComments: 'none',
  define: { __SKY_WORKER_SRC__: JSON.stringify(workerCode), __GAS_WORKER_SRC__: JSON.stringify(gasWorkerCode) },
});
const js = res.outputFiles[0].text;
// Стили KaTeX: шрифты встраиваются как data:URI (только woff2 — его понимают Chrome 109 и Firefox 115).
const kDir = 'node_modules/katex/dist/';
const katexCss = fs.readFileSync(kDir + 'katex.min.css', 'utf8').replace(/src:([^;}]+)/g, (m, list) => {
  const w = /url\(fonts\/([^)]+\.woff2)\)/.exec(list);
  return w ? 'src:url(data:font/woff2;base64,' + fs.readFileSync(kDir + 'fonts/' + w[1]).toString('base64') + ') format("woff2")' : m;
});
const css = [katexCss, ...['src/styles/base.css', 'src/styles/themes.css'].map((f) => fs.readFileSync(f, 'utf8'))].join('\n');
const safe = (s) => s.replace(/<\/script/gi, '<\\/script');
const tpl = fs.readFileSync('src/index.html', 'utf8');
const single = tpl.replace('<style>/*CSS*/</style>', () => '<style>\n' + css + '\n</style>').replace('<script>/*APP*/</script>', () => '<script>\n' + safe(js) + '\n</script>');
const site = tpl.replace('<style>/*CSS*/</style>', () => '<link rel="stylesheet" href="app.css">').replace('<script>/*APP*/</script>', () => '<script src="app.js"></script>');
fs.mkdirSync('site', { recursive: true });
fs.writeFileSync('../orthogonal.html', single);
fs.writeFileSync('site/index.html', site);
fs.writeFileSync('site/app.js', js);
fs.writeFileSync('site/app.css', css);
console.log('../orthogonal.html', (single.length / 1024).toFixed(0) + ' КБ (из них потоки неба и газа ' + (workerCode.length / 1024).toFixed(0) + ' и ' + (gasWorkerCode.length / 1024).toFixed(0) + ' КБ); site/: index.html, app.js, app.css');

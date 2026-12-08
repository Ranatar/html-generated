// Сборка: dist/trivid.html — один самостоятельный файл;
//         site/ — та же страница файлами (index.html, app.js, worker.js) для GitHub Pages.
import { build } from 'esbuild';
import fs from 'node:fs';

// Chrome 100 / Firefox 100: страница должна работать и в Chrome 109 на Windows 7, и в Firefox 115 ESR.
const common = { bundle: true, format: 'iife', write: false, target: ['chrome100', 'firefox100', 'safari15'], minify: process.argv.includes('--min'), charset: 'utf8', legalComments: 'none' };
const [app, worker] = await Promise.all([
  build({ ...common, entryPoints: ['src/ui/main.js'], loader: { '.lua': 'text', '.txt': 'text' } }),
  build({ ...common, entryPoints: ['src/worker.js'] }),
]);
const appJs = app.outputFiles[0].text, workerJs = worker.outputFiles[0].text;
const safe = s => s.replace(/<\/script/gi, '<\\/script');
const tpl = fs.readFileSync('src/index.html', 'utf8');
const single = tpl
  .replace('<script>/*WORKER*/</script>', () => '<script>window.TRIVID_WORKER = ' + safe(JSON.stringify(workerJs)) + ';</script>')
  .replace('<script>/*APP*/</script>', () => '<script>\n' + safe(appJs) + '\n</script>');
const site = tpl
  .replace('<script>/*WORKER*/</script>', () => "<script>window.TRIVID_WORKER_URL = 'worker.js';</script>")
  .replace('<script>/*APP*/</script>', () => '<script src="app.js"></script>');
fs.mkdirSync('dist', { recursive: true }); fs.mkdirSync('site', { recursive: true });
fs.writeFileSync('dist/trivid.html', single);
fs.writeFileSync('site/index.html', site);
fs.writeFileSync('site/app.js', appJs);
fs.writeFileSync('site/worker.js', workerJs);
console.log('dist/trivid.html', (single.length / 1024).toFixed(0) + ' КБ; site/: index.html, app.js, worker.js');

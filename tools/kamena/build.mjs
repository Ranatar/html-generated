// Сборка: ../kamena.html — вся страница одним файлом (открывается с диска двойным щелчком);
//         site/ — та же страница файлами (index.html, app.js, app.css) для GitHub Pages.
import { build } from 'esbuild';
import fs from 'node:fs';

// Chrome 100 / Firefox 100: страница должна работать в Chrome 109 на Windows 7 и в Firefox 115 ESR.
const res = await build({
  entryPoints: ['src/ui/main.js'], bundle: true, format: 'iife', write: false, charset: 'utf8',
  target: ['chrome100', 'firefox100', 'safari15'], minify: process.argv.includes('--min'), legalComments: 'none',
});
const js = res.outputFiles[0].text;
// Three.js — отдельной минифицированной сборкой (глобальное имя KamenaThree): код наборщика остаётся читаемым.
const three = (await build({
  entryPoints: ['src/vendor/three-entry.js'], bundle: true, format: 'iife', globalName: 'KamenaThree', write: false, charset: 'utf8',
  target: ['chrome100', 'firefox100', 'safari15'], minify: true, legalComments: 'none',
})).outputFiles[0].text;
const threeHead = '/* three.js r128 — MIT License, Copyright © 2010-2021 three.js authors (см. three-LICENSE) */\n';
const css = ['src/styles/base.css', 'src/styles/themes.css'].map(f => fs.readFileSync(f, 'utf8')).join('\n');
const safe = s => s.replace(/<\/script/gi, '<\\/script');
const tpl = fs.readFileSync('src/index.html', 'utf8');
const single = tpl.replace('<style>/*CSS*/</style>', () => '<style>\n' + css + '\n</style>').replace('<script>/*APP*/</script>', () => '<script>\n' + threeHead + safe(three) + '\n</script>\n<script>\n' + safe(js) + '\n</script>');
const site = tpl.replace('<style>/*CSS*/</style>', () => '<link rel="stylesheet" href="app.css">').replace('<script>/*APP*/</script>', () => '<script src="three.js"></script>\n<script src="app.js"></script>');
fs.mkdirSync('site', { recursive: true });
fs.writeFileSync('../kamena.html', single);
fs.writeFileSync('site/index.html', site);
fs.writeFileSync('site/app.js', js);
fs.writeFileSync('site/app.css', css);
fs.writeFileSync('site/three.js', threeHead + three);
fs.copyFileSync('src/vendor/three-LICENSE', 'site/three-LICENSE');
console.log('../kamena.html', (single.length / 1024).toFixed(0) + ' КБ (из них three.js ' + (three.length / 1024).toFixed(0) + ' КБ); site/: index.html, app.js, app.css, three.js');

// Обновить библиотеки в src/vendor из node_modules: three r128 (модуль) и KaTeX (модуль, стили, шрифты woff2).
import fs from 'node:fs';
fs.mkdirSync('src/vendor/katex/fonts', { recursive: true });
fs.copyFileSync('node_modules/three/build/three.module.js', 'src/vendor/three.module.js');
fs.copyFileSync('node_modules/three/LICENSE', 'src/vendor/three.LICENSE');
const k = 'node_modules/katex/';
fs.copyFileSync(k + 'dist/katex.mjs', 'src/vendor/katex/katex.mjs');
fs.copyFileSync(k + 'LICENSE', 'src/vendor/katex/LICENSE');
// в стилях оставить только woff2 — остальных шрифтов в папке нет
const css = fs.readFileSync(k + 'dist/katex.min.css', 'utf8').replace(/src:([^;}]+)/g, (m, list) => 'src:' + /url\(fonts\/[^)]+\.woff2\) format\("woff2"\)/.exec(list)[0]);
fs.writeFileSync('src/vendor/katex/katex.min.css', css);
for (const f of fs.readdirSync(k + 'dist/fonts')) if (f.endsWith('.woff2')) fs.copyFileSync(k + 'dist/fonts/' + f, 'src/vendor/katex/fonts/' + f);
console.log('src/vendor обновлён');

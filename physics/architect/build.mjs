// Сборка: ../architect.html — вся игра одним файлом, открывается с диска двойным щелчком.
import { build } from 'esbuild';
import fs from 'node:fs';
const target = ['chrome100', 'firefox100', 'safari15'];
const bundle = async (entry, define = {}) => (await build({ entryPoints: [entry], bundle: true, format: 'iife', write: false, charset: 'utf8', target, minify: !process.argv.includes('--dev'), legalComments: 'none', define })).outputFiles[0].text;
const worker = await bundle('src/runtime/worker-entry.js');
const js = (await bundle('src/ui/main.js', { __WORKER_SRC__: JSON.stringify(worker) })).replace(/<\/script/gi, '<\\/script');
const css = fs.readFileSync('src/styles/base.css', 'utf8');
const html = fs.readFileSync('src/index.html', 'utf8').replace('/*CSS*/', () => '\n' + css).replace('/*APP*/', () => js);
fs.writeFileSync('../architect.html', html);
console.log(`../architect.html — ${Math.round(Buffer.byteLength(html) / 1024)} КБ (рабочий поток ${Math.round(Buffer.byteLength(worker) / 1024)} КБ)`);

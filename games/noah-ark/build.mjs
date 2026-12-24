// Сборка ../noah-ark.html: разметка, стили и скрипты — в одном файле, шрифты — ссылками на ../fonts/.
// Без сторонних пакетов: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FONTS = path.join(HERE, '../../fonts');
const RAW = 'https://raw.githubusercontent.com/Ranatar/html-generated/refs/heads/main/fonts/';
export const ORDER = ['core', 'selftest', 'yard', 'story', 'voyage', 'view', 'sound', 'guide', 'game'];
const read = f => fs.readFileSync(path.join(HERE, 'src', f), 'utf8');

const RANGE = {
  cyrillic: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116',
  latin:
    'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215',
};
const FACES = [
  ['vollkorn', 'Vollkorn', [400, 600]],
  ['alegreya-sans', 'Alegreya Sans', [400, 500, 700]],
];

// Первый адрес — для Pages. Второй нужен файлу, открытому с диска: Firefox не берёт шрифты
// из соседних папок по file://, и скачанной отдельно странице взять их больше неоткуда.
const faces = [];
for (const [file, family, weights] of FACES)
  for (const weight of weights)
    for (const [subset, range] of Object.entries(RANGE)) {
      const name = `${file}-${subset}-${weight}-normal.woff2`;
      if (!fs.existsSync(path.join(FONTS, name))) throw new Error('нет шрифта: fonts/' + name);
      faces.push(
        `@font-face{font-family:"${family}";font-weight:${weight};font-style:normal;font-display:swap;` +
          `src:url("../fonts/${name}") format("woff2"),url("${RAW}${name}") format("woff2");unicode-range:${range}}`
      );
    }

const code = ORDER.map(f => read(f + '.js')).join('\n');

// Метка, которую поставили и нигде не читают, — обещание без отзвука.
const unread = [...new Set([...code.matchAll(/marks\.(\w+)\s*=(?!=)/g)].map(m => m[1]))].filter(
  m => !new RegExp(`(?:marks|\\bm)\\.${m}\\b(?!\\s*=(?!=))`).test(code)
);
const mute = [...new Set([...code.matchAll(/up\(g, ['"](\w+)['"]/g)].map(m => m[1]))].filter(
  k => !new RegExp(`rel\\.${k}\\b`).test(code)
);
if (unread.length || mute.length) throw new Error('метки без отзвука: ' + [...unread, ...mute].join(', '));

const page = read('page.html')
  .replace('/*FONTS*/', () => faces.join('\n'))
  .replace('/*SCRIPT*/', () => code.replace(/<\/script/gi, '<\\/script'));
fs.writeFileSync(path.join(HERE, '../noah-ark.html'), page);
console.log(`../noah-ark.html: ${Math.round(Buffer.byteLength(page) / 1024)} КБ`);

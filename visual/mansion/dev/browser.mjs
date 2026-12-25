// Общая оснастка: Chromium с программным WebGL и раздача файлов без сети.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const req = (() => {
  for (const b of [root + '/', '/opt/npm-tools/']) {
    try {
      const r = createRequire(b);
      r.resolve('playwright');
      return r;
    } catch {
      /* дальше */
    }
  }
  throw new Error('Нужен playwright: npm i -D playwright');
})();
export async function launch(args = []) {
  const { chromium } = req('playwright');
  const browser = await chromium.launch({
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      ...args,
    ],
  });
  return { browser, version: browser.version() };
}
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.json': 'application/json',
};
/** Страница villa.test/v/ — папка проекта как есть (index.html + исходные модули), как на GitHub Pages. */
export const URL0 = 'http://villa.test/v/index.html';
export const house = (page, blocked) => serve(page, { '/v/': '.' }, blocked);
export async function serve(page, map, blocked = []) {
  await page.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.pathname.includes('three.js/r128'))
      return r.fulfill({
        contentType: 'text/javascript',
        body: fs.readFileSync(root + '/node_modules/three/build/three.min.js'),
      });
    if (u.host !== 'villa.test') {
      blocked.push(u.href);
      return r.abort();
    }
    for (const [k, v] of Object.entries(map))
      if (u.pathname === k || (k.endsWith('/') && k !== '/' && u.pathname.startsWith(k))) {
        let f = path.resolve(root, v, k.endsWith('/') && k !== '/' ? u.pathname.slice(k.length) || 'index.html' : '.');
        if (k === '/') f = path.resolve(root, v);
        if (fs.existsSync(f))
          return r.fulfill({
            contentType: TYPES[path.extname(f)] || 'application/octet-stream',
            body: fs.readFileSync(f),
          });
      }
    return r.fulfill({ status: 404, body: '' });
  });
}

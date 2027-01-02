// Раздача папки проекта по HTTP для проверок: так же, как её отдаёт GitHub Pages.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashOf } from '../src/core/canon.js';

export const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

/** Поднять сервер. port 0 — любой свободный. @returns {{url, close}} */
export async function serveSite({ port = 0 } = {}) {
  const server = http.createServer((q, r) => {
    const name = decodeURIComponent(new URL(q.url, 'http://x').pathname),
      file = path.join(ROOT, name.endsWith('/') ? name + 'index.html' : name);
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      r.writeHead(404).end();
      return;
    }
    r.writeHead(200, {
      'content-type': (TYPES[path.extname(file)] ?? 'application/octet-stream') + '; charset=utf-8',
      'cache-control': 'no-cache',
    });
    fs.createReadStream(file).pipe(r);
  });
  await new Promise((ok, no) => server.once('error', no).listen(port, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${server.address().port}/`, server, close: () => server.close() };
}
/** Сервер на время проверок: сам он процесс не держит. */
export async function testSite() {
  const s = await serveSite();
  s.server.unref();
  return s.url;
}
/** Запрос к чужому адресу: страница обязана обходиться своими файлами. */
export const isAlien = (url, home) => /^https?:/.test(url) && !url.startsWith(home);

/** Файлы, из которых состоит страница. */
export function pageFiles() {
  const out = ['index.html'],
    walk = d => {
      for (const f of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }))
        if (f.isDirectory()) walk(`${d}/${f.name}`);
        else out.push(`${d}/${f.name}`);
    };
  walk('src');
  return out.sort();
}
/** Хеш страницы: меняется вместе с любым её файлом. */
export const pageHash = () => hashOf(pageFiles().map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));

// npm run dev — открыть страницу у себя: node dev/site.mjs [порт]
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { url } = await serveSite({ port: Number(process.argv[2] ?? 8000) });
  console.log(`${url} — правьте src/ и обновляйте страницу. Ctrl+C — выход.`);
}

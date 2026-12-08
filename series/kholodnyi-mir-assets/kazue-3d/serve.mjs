// Локальный веб-сервер для просмотрщика модели — на Node.js, без зависимостей.
//
// Браузер не загружает ES-модули и файлы модели со страницы, открытой с file://,
// поэтому просмотрщик нужно открывать через http://.
//
// Запуск из папки просмотрщика:
//   node serve.mjs          порт 8000
//   node serve.mjs 8080     другой порт
//
// Написан так, чтобы работать и на старых Node (12.17+/13.x — последние для Windows 7):
// без префикса node:, без ?. и ??, без top-level await.
// Сервер слушает только этот компьютер (127.0.0.1) и раздаёт папку, где лежит этот файл.

import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const HOST = '127.0.0.1';
const DEFAULT_PORT = 8000;
const ROOT = path.dirname(fileURLToPath(import.meta.url));

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.gltf': 'model/gltf+json',
  '.glb': 'model/gltf-binary',
  '.bin': 'application/octet-stream',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ktx2': 'image/ktx2',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

function send(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}

/** Путь запроса → путь на диске внутри ROOT, либо null при попытке выйти наружу. */
function resolvePath(requestUrl) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(requestUrl, 'http://localhost').pathname);
  } catch (err) {
    return null;
  }
  const filePath = path.normalize(path.join(ROOT, pathname));
  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) return null;
  return filePath;
}

function handle(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    send(res, 405, 'Метод не поддерживается');
    return;
  }
  let filePath = resolvePath(req.url);
  if (filePath === null) {
    send(res, 403, 'Доступ запрещён');
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (!err && stat.isDirectory()) {
      // Каталог без косой черты в конце — перенаправляем, чтобы относительные пути работали.
      const queryStart = req.url.indexOf('?');
      const pathPart = queryStart === -1 ? req.url : req.url.slice(0, queryStart);
      const query = queryStart === -1 ? '' : req.url.slice(queryStart);
      if (!pathPart.endsWith('/')) {
        res.writeHead(301, { Location: pathPart + '/' + query });
        res.end();
        return;
      }
      filePath = path.join(filePath, 'index.html');
    }
    fs.stat(filePath, (err2, stat2) => {
      if (err2 || !stat2.isFile()) {
        send(res, 404, 'Не найдено: ' + req.url);
        log(req, 404);
        return;
      }
      const type = MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, {
        'Content-Type': type,
        'Content-Length': stat2.size,
        // Модель часто пересобирается — пусть браузер каждый раз сверяется с диском.
        'Cache-Control': 'no-cache'
      });
      if (req.method === 'HEAD') {
        res.end();
      } else {
        fs.createReadStream(filePath).pipe(res);
      }
      log(req, 200);
    });
  });
}

function log(req, status) {
  console.log('  ' + req.method + ' ' + req.url + ' ' + status);
}

const portArg = process.argv[2];
const port = portArg ? Number(portArg) : DEFAULT_PORT;
if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  console.log('Порт должен быть числом, например: node serve.mjs 8080');
  process.exit(2);
}

const server = http.createServer(handle);
server.on('error', (err) => {
  console.log('Не удалось занять порт ' + port + ': ' + err.message);
  console.log('Возможно, сервер уже запущен. Другой порт: node serve.mjs 8080');
  process.exit(1);
});
server.listen(port, HOST, () => {
  console.log('Просмотрщик доступен по адресу:  http://localhost:' + port + '/   (или http://127.0.0.1:' + port + '/)');
  console.log('Папка: ' + ROOT);
  console.log('Остановить сервер: Ctrl+C');
});

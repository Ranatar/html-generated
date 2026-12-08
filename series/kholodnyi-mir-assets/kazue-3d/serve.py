#!/usr/bin/env python3
"""Локальный веб-сервер для просмотрщика модели.

Браузер не загружает ES-модули и файлы модели со страницы, открытой с file://,
поэтому просмотрщик нужно открывать через http://.

Запуск из папки просмотрщика:
    python serve.py            порт 8000
    python serve.py 8080       другой порт

Работает на Python 3.7+ (в том числе 3.8 — последнем для Windows 7).
Сервер слушает только этот компьютер (127.0.0.1) и раздаёт папку, где лежит этот файл.
"""

import functools
import http.server
import os
import sys

HOST = "127.0.0.1"
DEFAULT_PORT = 8000

# Правильные типы для всего, что грузит просмотрщик (на Windows реестр
# иногда отдаёт text/plain для .js — тогда модули не запускаются).
EXTRA_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".gltf": "model/gltf+json",
    ".glb": "model/gltf-binary",
    ".bin": "application/octet-stream",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".ktx2": "image/ktx2",
    ".md": "text/plain; charset=utf-8",
}


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = dict(http.server.SimpleHTTPRequestHandler.extensions_map, **EXTRA_TYPES)

    def end_headers(self):
        # Модель часто пересобирается — пусть браузер каждый раз сверяется с диском.
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        # Короткий журнал: метод, путь, код ответа.
        sys.stderr.write("  %s\n" % (fmt % args))


def main():
    port = DEFAULT_PORT
    if len(sys.argv) > 1:
        try:
            port = int(sys.argv[1])
        except ValueError:
            print("Порт должен быть числом, например: python serve.py 8080")
            sys.exit(2)

    root = os.path.dirname(os.path.abspath(__file__))
    handler = functools.partial(Handler, directory=root)

    try:
        server = http.server.ThreadingHTTPServer((HOST, port), handler)
    except OSError as err:
        print("Не удалось занять порт %d: %s" % (port, err))
        print("Возможно, сервер уже запущен. Другой порт: python serve.py 8080")
        sys.exit(1)

    print("Просмотрщик доступен по адресу:  http://localhost:%d/   (или http://127.0.0.1:%d/)" % (port, port))
    print("Папка: %s" % root)
    print("Остановить сервер: Ctrl+C")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nСервер остановлен.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()

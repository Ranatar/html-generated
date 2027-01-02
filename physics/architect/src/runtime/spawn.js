// Запуск рабочего потока. Страница на модулях берёт worker-entry.js рядом; в автономном файле (npm run single)
// текст потока вшит в страницу, потому что с диска браузер отдельный файл потоку не отдаёт.
/* global __WORKER_SRC__ */
/** Сколько ждать первого ответа: по медленной сети модули потока грузятся не сразу. */
export const PATIENCE = 10000;
/** @returns {{worker: Worker, free: () => void}} free — отпустить память после остановки потока */
export function startWorker() {
  if (typeof __WORKER_SRC__ === 'string') {
    const url = URL.createObjectURL(new Blob([__WORKER_SRC__], { type: 'text/javascript' }));
    return { worker: new Worker(url), free: () => URL.revokeObjectURL(url) };
  }
  return { worker: new Worker(new URL('./worker-entry.js', import.meta.url), { type: 'module' }), free() {} };
}

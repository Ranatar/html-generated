// Вызов рабочего потока. В однофайловой сборке его код встроен строкой (__WORKER_SRC__) и запускается из Blob —
// так он работает и при открытии страницы с диска. Если поток не создаётся, считаем в главном потоке.
import { skyFor } from '../core/analyze.js';

let worker = null, failed = false, seq = 0;
const pending = new Map();

function getWorker() {
  if (worker || failed) return worker;
  try {
    // eslint-disable-next-line no-undef
    const src = typeof __WORKER_SRC__ !== 'undefined' ? __WORKER_SRC__ : null;
    if (!src || typeof Worker === 'undefined') { failed = true; return null; }
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    worker = new Worker(url);
    worker.onmessage = (e) => {
      const p = pending.get(e.data.id);
      if (!p) return;
      pending.delete(e.data.id);
      if (e.data.error) p.reject(new Error(e.data.error)); else p.resolve(e.data.ok);
    };
    worker.onerror = () => {
      failed = true;
      worker = null;
      for (const [, p] of pending) p.fallback();
      pending.clear();
    };
  } catch (e) {
    failed = true;
    worker = null;
  }
  return worker;
}

export function computeSky(d, logics, userSpecs) {
  const sync = () => skyFor(d, logics, { userSpecs });
  const w = getWorker();
  if (!w) return Promise.resolve().then(sync);
  return new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject, fallback: () => { try { resolve(sync()); } catch (e) { reject(e); } } });
    w.postMessage({ id, task: 'sky', d, logics, userSpecs });
  });
}

export const workerState = () => (worker ? 'поток' : failed ? 'главный поток' : 'ещё не запущен');

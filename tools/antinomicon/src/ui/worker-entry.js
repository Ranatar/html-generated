// Рабочий поток: тяжёлые расчёты (небо следствий) идут здесь, чтобы страница не замирала.
import { skyFor } from '../core/analyze.js';

self.onmessage = (e) => {
  const { id, task, d, logics, userSpecs } = e.data;
  try {
    if (task === 'sky') self.postMessage({ id, ok: skyFor(d, logics, { userSpecs }) });
    else self.postMessage({ id, error: 'неизвестная задача ' + task });
  } catch (err) {
    self.postMessage({ id, error: String(err && err.message || err) });
  }
};

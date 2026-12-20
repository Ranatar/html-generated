// Рабочий поток карты сходимости газа с двумя стрелами: одна клетка (ε, T) — один самосогласованный поиск.
import { solveTwoArrows } from '../core/gasbvp.js';
import { rng } from '../core/sky.js';
self.onmessage = (e) => {
  const { job, i, j, eps, T, relax, seed, n, iters } = e.data;
  const r = solveTwoArrows({ n, eps, T, iters, relax, R: rng(seed * 97 + 3) });
  self.postMessage({ job, i, j, converged: r.converged, iters: r.res.length, last: r.res[r.res.length - 1], grow: r.lyap });
};

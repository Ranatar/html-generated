// Свет как функция часа. Те же числа идут в запекание и в рендер.
import { DAY, sunDirection } from './sun.js';
export const sunAt = hour => sunDirection({ dayOfYear: DAY.dayOfYear, hour });
/** Часы, для которых запечён отскок солнца; между ними — смесь двух соседних. DAY.hour обязан быть в списке. */
export const BAKE_HOURS = [8.5, 12, DAY.hour, 17.2];
const s = sunAt(DAY.hour);
export const SUN = { dir: s.dir, elevation: s.elevation, color: [3.6, 3.0, 2.25] };
// Небо — яркость, видимая глазом; в тех же единицах, что и E вершины.
export const SKY = { zenith: [0.34, 0.52, 0.86], horizon: [0.98, 0.95, 0.88], ground: [0.2, 0.19, 0.14] };
export const LAMP_TINT = [1, 0.66, 0.38];
export const RANGE = { sky: 1.2, sun: 1.2, lamp: 2.4 };   // верх шкалы 8-битного канала (корень из доли)
/** Опорные состояния неба по высоте солнца в градусах. tint — цвет солнца относительно полуденного. */
const KEYS = [
  { el: -11, sky: [0.05, 0.075, 0.14], sun: 0, tint: [1, 0.5, 0.25], lamp: 1, fire: 1.4, out: 1.7, in: 1.2, plan: 1.3, planOut: 1.4, zenith: [0.012, 0.022, 0.065], horizon: [0.17, 0.105, 0.1], fog: [0.05, 0.045, 0.06], stars: 1, jet: [0.09, 0.09, 0.12] },
  { el: -3, sky: [0.17, 0.19, 0.3], sun: 0, tint: [1, 0.42, 0.2], lamp: 0.75, fire: 1.2, out: 1.5, in: 1.5, plan: 1.7, planOut: 0.9, zenith: [0.05, 0.085, 0.22], horizon: [0.62, 0.34, 0.22], fog: [0.26, 0.19, 0.19], stars: 0.25, jet: [0.25, 0.25, 0.3] },
  { el: 3, sky: [0.42, 0.42, 0.5], sun: 0.32, tint: [1, 0.5, 0.24], lamp: 0.42, fire: 0.9, out: 1.12, in: 2.1, plan: 2.6, planOut: 0.45, zenith: [0.12, 0.22, 0.46], horizon: [0.95, 0.62, 0.38], fog: [0.62, 0.5, 0.42], stars: 0, jet: [0.6, 0.55, 0.52] },
  { el: 13, sky: [0.8, 0.8, 0.84], sun: 0.78, tint: [1, 0.76, 0.54], lamp: 0.22, fire: 0.7, out: 0.84, in: 2.5, plan: 3.6, planOut: 0.22, zenith: [0.17, 0.35, 0.7], horizon: [0.97, 0.82, 0.62], fog: [0.78, 0.74, 0.67], stars: 0, jet: [0.78, 0.8, 0.8] },
  { el: 28, sky: [1, 1.02, 1.06], sun: 1, tint: [1, 1, 1], lamp: 0.16, fire: 0.6, out: 0.74, in: 2.7, plan: 4.2, planOut: 0.17, zenith: [0.2, 0.4, 0.8], horizon: [0.96, 0.9, 0.78], fog: [0.8, 0.81, 0.78], stars: 0, jet: [0.8, 0.86, 0.9] },
];
const mix = (a, b, t) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;
/** Состояние света в час hour: небо, солнце, лампы, экспозиции и веса запечённых отскоков. */
export function atmosphere(hour) {
  const sun = sunAt(hour), e = sun.elevation; let i = 1; while (i < KEYS.length - 1 && e > KEYS[i].el) i++; const A = KEYS[i - 1], B = KEYS[i], t = Math.max(0, Math.min(1, (e - A.el) / (B.el - A.el))), o = { hour, elevation: e, dir: sun.dir };
  for (const k in A) if (k !== 'el') o[k] = mix(A[k], B[k], t);
  const H = BAKE_HOURS, w = H.map(() => 0); if (hour <= H[0]) w[0] = 1; else if (hour >= H[H.length - 1]) w[H.length - 1] = 1; else { let j = 0; while (hour > H[j + 1]) j++; const f = (hour - H[j]) / (H[j + 1] - H[j]); w[j] = 1 - f; w[j + 1] = f; }
  o.weights = w; o.bounce = o.sun * 0.85; return o;
}
export const HOURS = { min: 6, max: 22, day: DAY.hour, evening: 20.5 };
export const clockText = h => { const m = Math.round(h * 60 / 5) * 5; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };

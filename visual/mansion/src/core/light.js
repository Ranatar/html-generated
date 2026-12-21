// Дневной и вечерний свет. Те же числа идут в запекание и в рендер.
import { DAY, sunDirection } from './sun.js';
const s = sunDirection(DAY);
export const SUN = { dir: s.dir, elevation: s.elevation, color: [3.6, 3.0, 2.25] };
// Небо — яркость, видимая глазом; в тех же единицах, что и E вершины.
export const SKY = { zenith: [0.34, 0.52, 0.86], horizon: [0.98, 0.95, 0.88], ground: [0.2, 0.19, 0.14] };
export const LAMP_TINT = [1, 0.66, 0.38];
export const RANGE = { sky: 1.2, sun: 1.2, lamp: 2.4 };   // верх шкалы 8-битного канала (корень из доли)
/** Сцены света: веса каналов, солнце, экспозиция. */
export const MOODS = {
  day: { title: 'День', sky: [1, 1.02, 1.06], bounce: 0.85, sun: 1, lamp: 0.16, fire: 0.6, exposure: { out: 0.74, in: 2.7, plan: 4.2 }, planOut: 0.17, zenith: [0.2, 0.4, 0.8], horizon: [0.96, 0.9, 0.78], fog: [0.80, 0.81, 0.78] },
  evening: { title: 'Вечер', sky: [0.05, 0.075, 0.14], bounce: 0, sun: 0, lamp: 1, fire: 1.4, exposure: { out: 1.7, in: 1.2, plan: 1.3 }, planOut: 1.4, zenith: [0.012, 0.022, 0.065], horizon: [0.17, 0.105, 0.1], fog: [0.05, 0.045, 0.06] },
};

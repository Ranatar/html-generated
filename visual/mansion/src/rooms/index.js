// Реестр модулей зон. Новая комната фазы Б — одна строка здесь и один файл рядом.
import foyer from './foyer.js';
import landing from './landing.js';
import living from './living.js';
import { court, portico } from './outdoors.js';

import { zoneById, FLOORS } from '../core/house.js';
import { chandelier } from '../build/parts.js';

/** Точки для зон без обстановки, чтобы дом был связным уже сейчас. */
const shellOnly = [
  { zone: 'dining', text: 'Обстановка появится в следующей фазе.', views: [{ id: 'dining', title: 'Столовая', at: [5.0, 6.4], look: [11, 1.3, 2.6], sees: null }] },
  { zone: 'kitchen', text: 'Обстановка появится в следующей фазе.', views: [{ id: 'kitchen', title: 'Кухня', at: [5.4, -1.4], look: [11, 1.3, -7], sees: null }] },
  { zone: 'gallery', text: 'Отсюда выход на террасу и служебные двери.', views: [{ id: 'gallery', title: 'Садовая галерея', at: [1.4, -5.4], look: [-0.4, 1.5, -9.2], sees: 'door-terrace' }] },
  { zone: 'library', text: 'Комната для расширения тура.', views: [{ id: 'library', title: 'Библиотека', at: [-5.2, -1.4], look: [-11, 1.3, -6.5], sees: null }] },
  { zone: 'bedroom', text: 'Обстановка появится в следующей фазе.', views: [{ id: 'bedroom', title: 'Спальня', at: [-4.8, 3.2], look: [-11, 4.9, 6.5], sees: null }] },
  { zone: 'bath', text: 'Обстановка появится в следующей фазе.', views: [{ id: 'bath', title: 'Ванная', at: [4.8, -5.2], look: [11, 4.9, -3.4], sees: null }] },
  { zone: 'dressing', text: 'Комната для расширения тура.', views: [{ id: 'dressing', title: 'Гардеробная', at: [-4.8, -5.2], look: [-11, 4.9, -3.4], sees: null }] },
  { zone: 'study', text: 'Комната для расширения тура.', views: [{ id: 'study', title: 'Кабинет', at: [4.8, 3.2], look: [11, 4.9, 6.5], sees: null }] },
  { zone: 'terrace', text: 'Каменная терраса со ступенями к саду.', views: [{ id: 'terrace', title: 'Терраса', at: [0, -10.4], look: [0, 0.6, -24], sees: 'steps-garden' }] },
  { zone: 'garden', text: 'Беседка и бассейн появятся в следующей фазе.', views: [{ id: 'garden', title: 'Сад', at: [3.6, -23], look: [0, 2.6, -9.4], sees: 'door-terrace' }] },
  { zone: 'side', text: 'Дорожка вдоль восточной стены связывает двор и сад.', views: [{ id: 'side', title: 'Боковая дорожка', at: [16.6, 9.6], look: [15, 1.2, -6], sees: null }] },
].map(r => {   // пока комната пуста, в ней висит простая люстра: вечером светятся все окна
  const z = zoneById[r.zone], f = z.floor === null ? null : FLOORS[z.floor], x = (z.rect[0] + z.rect[2]) / 2, c = (z.rect[1] + z.rect[3]) / 2;
  return { loci: [], build: { lantern(M) { M.at(0, 1.2, 0, 0, () => chandelier(M, 0.42, 6, 0.55)); } }, items: f ? [{ id: r.zone + '-lantern', type: 'lantern', x, z: c, y: 2.1, w: 0.9, d: 0.9, h: 1.2, solid: false }] : [], lamps: f ? [{ id: r.zone + '-lantern', pos: [x, f.y + 2.8, c], color: [1, 0.76, 0.48], power: r.zone === 'gallery' ? 2.6 : 5.5, r: 0.36 }] : [], ...r };
});

export const ROOMS = [court, portico, foyer, living, landing, ...shellOnly];
export const roomByZone = Object.fromEntries(ROOMS.map(r => [r.zone, r]));
export const VIEWS = ROOMS.flatMap(r => r.views.map(v => ({ ...v, zone: r.zone })));
export const viewById = Object.fromEntries(VIEWS.map(v => [v.id, v]));
export const LOCI = ROOMS.flatMap(r => r.loci.map(l => ({ ...l, zone: r.zone })));
export const LAMPS = ROOMS.flatMap(r => r.lamps);
export const ITEMS = ROOMS.flatMap(r => r.items.map(i => ({ ...i, zone: r.zone })));
/** Порядок пешего маршрута тура. */
export const ROUTE = ['court', 'court-axis', 'portico', 'foyer', 'foyer-west', 'living', 'living-hearth', 'living-window', 'foyer-stairfoot', 'landing', 'landing-front', 'landing-garden'];

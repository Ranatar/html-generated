// Реестр модулей зон. Новая комната фазы Б — одна строка здесь и один файл рядом.
import foyer from './foyer.js';
import landing from './landing.js';
import living from './living.js';
import { court, portico } from './outdoors.js';

import { emptyRoom } from './empty.js';
import dining from './dining.js';
import kitchen from './kitchen.js';
import bedroom from './bedroom.js';
import bath from './bath.js';
import gallery from './gallery.js';
import terrace from './terrace.js';
import garden from './garden.js';
import side from './side.js';

/** Комнаты на будущее: пока без обстановки. */
const later = [
  { zone: 'library', text: 'Комната для расширения тура.', views: [{ id: 'library', title: 'Библиотека', at: [-5.2, -1.4], look: [-11, 1.3, -6.5], sees: null }] },
  { zone: 'dressing', text: 'Комната для расширения тура.', views: [{ id: 'dressing', title: 'Гардеробная', at: [-4.8, -5.2], look: [-11, 4.9, -3.4], sees: null }] },
  { zone: 'study', text: 'Комната для расширения тура.', views: [{ id: 'study', title: 'Кабинет', at: [4.8, 3.2], look: [11, 4.9, 6.5], sees: null }] },
].map(emptyRoom);

export const ROOMS = [court, portico, foyer, living, landing, bedroom, bath, dining, kitchen, gallery, terrace, garden, side, ...later];
export const roomByZone = Object.fromEntries(ROOMS.map(r => [r.zone, r]));
export const VIEWS = ROOMS.flatMap(r => r.views.map(v => ({ ...v, zone: r.zone })));
export const viewById = Object.fromEntries(VIEWS.map(v => [v.id, v]));
export const LOCI = ROOMS.flatMap(r => r.loci.map(l => ({ ...l, zone: r.zone })));
export const LAMPS = ROOMS.flatMap(r => r.lamps);
export const ITEMS = ROOMS.flatMap(r => r.items.map(i => ({ ...i, zone: r.zone })));
/** Порядок пешего маршрута: двор → парадные комнаты → второй этаж → столовая и кухня → сад → вокруг дома снова ко двору. */
export const ROUTE = ['court', 'court-axis', 'portico', 'foyer', 'foyer-west', 'living', 'living-hearth', 'living-window', 'foyer-stairfoot', 'landing-front', 'bedroom', 'landing-garden', 'bath', 'landing', 'foyer-east', 'dining', 'kitchen', 'gallery', 'terrace', 'garden-pool', 'garden', 'garden-gazebo', 'side'];

// Реестр модулей зон. Новая комната фазы Б — одна строка здесь и один файл рядом.
import foyer from './foyer.js';
import landing from './landing.js';
import living from './living.js';
import { court, portico } from './outdoors.js';

import library from './library.js';
import dressing from './dressing.js';
import study from './study.js';
import dining from './dining.js';
import kitchen from './kitchen.js';
import bedroom from './bedroom.js';
import bath from './bath.js';
import gallery from './gallery.js';
import terrace from './terrace.js';
import garden from './garden.js';
import side from './side.js';
import attic from './attic.js';
import { balconyFront, balconyGarden } from './balconies.js';
import cellar from './cellar.js';

export const ROOMS = [
  court,
  portico,
  foyer,
  living,
  library,
  landing,
  balconyFront,
  study,
  attic,
  bedroom,
  dressing,
  balconyGarden,
  bath,
  dining,
  kitchen,
  gallery,
  terrace,
  garden,
  side,
  cellar,
];
export const roomByZone = Object.fromEntries(ROOMS.map(r => [r.zone, r]));
export const VIEWS = ROOMS.flatMap(r => r.views.map(v => ({ ...v, zone: r.zone })));
export const viewById = Object.fromEntries(VIEWS.map(v => [v.id, v]));
import ANCHORS from './anchors.js';
/** Места дворца. anchor — где лежит вещь (dev/anchors.mjs), surface — на чём: стол, полка, вода… */
export const LOCI = ROOMS.flatMap(r =>
  r.loci.map(l => {
    const a = ANCHORS[l.id] || { p: l.at, surface: 'table' };
    return {
      ...l,
      zone: r.zone,
      anchor: a.p,
      surface: a.surface,
      normal: a.n || null,
      yaw: a.yaw || 0,
      hand: a.h || null,
      card: a.c || null,
    };
  })
);
/** Лампы с группой: группа — зона комнаты или своя (свеча). Огонь камина в группы не входит. */
export const LAMPS = ROOMS.flatMap(r =>
  r.lamps.map(l => ({ ...l, zone: r.zone, group: l.fire ? null : l.group || r.zone }))
);
/** Группы ламп по порядку: номер группы — индекс в этом списке, он же номер в запечённом свете. */
export const GROUPS = [...new Set(LAMPS.filter(l => l.group).map(l => l.group))];
export const groupOf = id => GROUPS.indexOf(id);
export const ITEMS = ROOMS.flatMap(r => r.items.map(i => ({ ...i, zone: r.zone })));
/** Порядок пешего маршрута: двор → парадные комнаты → второй этаж → столовая и кухня → сад → вокруг дома снова ко двору. */
export const ROUTE = [
  'court',
  'court-axis',
  'portico',
  'foyer',
  'foyer-west',
  'living',
  'living-hearth',
  'living-window',
  'library',
  'library-window',
  'foyer-stairfoot',
  'landing-front',
  'balcony-front',
  'study',
  'study-window',
  'attic',
  'attic-west',
  'attic-window',
  'study-chess',
  'bedroom',
  'dressing',
  'landing-garden',
  'balcony-garden',
  'bath',
  'landing',
  'foyer-east',
  'dining',
  'kitchen',
  'gallery',
  'terrace',
  'garden-pool',
  'garden',
  'garden-gazebo',
  'side',
];

// Данные дома. Единица — метр. +Z — парадный подъезд, −Z — сад, X — ширина, Y — вверх; чистый пол первого этажа — 0.
// Прежняя сцена была в условных единицах: 1 м ≈ 1,6 единицы, отсюда 25 × 18,75 м вместо 40 × 30.
// Из этих данных строится всё: сетка, план, список переходов, столкновения и проверки.

export const DIM = {
  halfX: 12.5,
  halfZ: 9.375, // наружные грани
  wall: 0.45,
  part: 0.2, // толщина наружной стены и перегородки
  storey: 3.6,
  slab: 0.3, // шаг этажа и перекрытие: в чистоте 3,3 м
  ground: -0.75, // отметка земли
  cornice: 7.2,
  eaves: 7.62, // верх стен и низ кровельного ската
  overhang: 0.55,
  ridge: 11.2, // свес и конёк
  eye: 1.62,
  radius: 0.24,
  head: 1.9,
};
const { halfX: HX, halfZ: HZ, wall: W, part: P, storey: S, slab: SL } = DIM;
const IX = HX - W,
  IZ = HZ - W; // внутренние грани: 12.05 и 8.925
const BAY = 3.5; // полуширина средней оси (вестибюль)

export const FLOORS = [
  { id: 'ground', index: 0, title: 'Первый этаж', y: 0, ceiling: S - SL },
  { id: 'upper', index: 1, title: 'Второй этаж', y: S, ceiling: 2 * S - SL },
  { id: 'attic', index: 2, title: 'Чердак', y: 2 * S, ceiling: 2 * S + 3.5 },
  // подвал на планах не показан: о нём узнают, спустившись
  { id: 'cellar', index: 3, title: 'Подвал', y: -3.9, ceiling: -0.5, hidden: true },
];

// Прямоугольник зоны: [x0, z0, x1, z1]. stage: A — готово, later — пустая комната на будущее.
export const ZONES = [
  {
    id: 'court',
    title: 'Парадный двор',
    floor: null,
    rect: [-27, 14.1, 27, 45],
    stage: 'A',
    accent: 'фонтан на оси подъезда',
  },
  {
    id: 'portico',
    title: 'Портик',
    floor: null,
    rect: [-4.7, HZ, 4.7, 14.1],
    stage: 'A',
    accent: 'четыре колонны и дверь',
  },
  { id: 'foyer', title: 'Фойе', floor: 0, rect: [-BAY, -4.4, BAY, IZ], stage: 'A', accent: 'лестница и свет сверху' },
  { id: 'living', title: 'Гостиная', floor: 0, rect: [-IX, 0.1, -BAY - P, IZ], stage: 'A', accent: 'камин' },
  { id: 'dining', title: 'Столовая', floor: 0, rect: [BAY + P, 0.1, IX, IZ], stage: 'A', accent: 'стол на оси люстры' },
  { id: 'kitchen', title: 'Кухня', floor: 0, rect: [BAY + P, -IZ, IX, -0.1], stage: 'A', accent: 'остров' },
  {
    id: 'library',
    title: 'Библиотека',
    floor: 0,
    rect: [-IX, -IZ, -BAY - P, -0.1],
    stage: 'A',
    accent: 'книжные стены',
  },
  {
    id: 'gallery',
    title: 'Садовая галерея',
    floor: 0,
    rect: [-BAY, -IZ, BAY, -4.6],
    stage: 'A',
    accent: 'выход на террасу',
  },
  {
    id: 'landing',
    title: 'Верхняя галерея',
    floor: 1,
    rect: [-BAY, -IZ, BAY, IZ],
    stage: 'A',
    accent: 'взгляд на фойе сверху',
  },
  { id: 'bedroom', title: 'Спальня', floor: 1, rect: [-IX, 0.1, -BAY - P, IZ], stage: 'A', accent: 'кровать у окна' },
  {
    id: 'bath',
    title: 'Ванная',
    floor: 1,
    rect: [BAY + P, -IZ, IX, -0.1],
    stage: 'A',
    accent: 'ванна с открытой чашей',
  },
  { id: 'dressing', title: 'Гардеробная', floor: 1, rect: [-IX, -IZ, -BAY - P, -0.1], stage: 'A', accent: 'зеркало' },
  { id: 'study', title: 'Кабинет', floor: 1, rect: [BAY + P, 0.1, IX, IZ], stage: 'A', accent: 'стол у окна' },
  // открытые площадки второго этажа: out — под небом, хотя и на этаже
  {
    id: 'balcony-front',
    title: 'Балкон над входом',
    floor: 1,
    out: true,
    rect: [-2.3, HZ, 2.3, HZ + 1.5],
    stage: 'A',
    accent: 'двор между колоннами',
  },
  {
    id: 'balcony-garden',
    title: 'Садовый балкон',
    floor: 1,
    out: true,
    rect: [-2.3, -HZ - 1.5, 2.3, -HZ],
    stage: 'A',
    accent: 'ось сада',
  },
  {
    id: 'attic',
    title: 'Чердак',
    floor: 2,
    rect: [-7.5, -5.5, 7.5, 7.42],
    stage: 'A',
    accent: 'телескоп у слухового окна',
  },
  { id: 'terrace', title: 'Терраса', floor: null, rect: [-9, -14.4, 9, -HZ], stage: 'A', accent: 'балюстрада к саду' },
  { id: 'garden', title: 'Сад', floor: null, rect: [-27, -40, 27, -14.4], stage: 'A', accent: 'беседка и бассейн' },
  {
    id: 'side',
    title: 'Боковая дорожка',
    floor: null,
    rect: [HX, -14.4, 27, 14.1],
    stage: 'A',
    accent: 'проход между двором и садом',
  },
  {
    id: 'cellar',
    title: 'Подвал',
    floor: 3,
    rect: [4.0, -IZ, IX, -1.0],
    stage: 'A',
    accent: 'своды и край',
    hidden: true,
  },
];
export const zoneById = Object.fromEntries(ZONES.map(z => [z.id, z]));
/** Под крышей ли зона: со стенами, потолком и своим светом. */
export const indoor = id => {
  const z = zoneById[id];
  return !!z && z.floor !== null && !z.out;
};
/** Чердак: колено стен, ниши двух слуховых окон. */
export const ATTIC = { x: 7.5, z: 5.5, niches: [-5.9, 5.9], nicheHalf: 0.6, nicheZ: 7.42 };

// Проём в полу второго этажа над фойе и лестницей.
export const VOID = { x0: -2.1, x1: 2.1, z0: -3.6, z1: 6.9 };

// Парадный марш: 22 подступенка по 163,6 мм, проступь 300 мм, посередине площадка.
export const STAIR = {
  halfWidth: 1.2,
  risers: 22,
  rise: S / 22,
  tread: 0.3,
  startZ: 3.6,
  landingFrom: 0.6,
  landingTo: -0.6,
  endZ: -3.6,
  from: 'foyer',
  to: 'landing',
};
/** Высота «пандуса» марша в точке z (для шага и камеры) или null вне марша. */
export function stairHeight(z) {
  const s = STAIR,
    half = (s.rise * s.risers) / 2;
  if (z > s.startZ + s.tread || z < s.endZ) return null;
  if (z >= s.landingFrom)
    return Math.min(half, ((s.startZ + s.tread - z) / (s.startZ + s.tread - s.landingFrom)) * half);
  if (z >= s.landingTo) return half;
  return half + Math.min(half, ((s.landingTo - z) / (s.landingTo - s.endZ)) * half);
}

// Винтовая лестница из кабинета на чердак. u — угол подъёма в градусах от первой ступени, площадка наверху обращена к −X.
export const SPIRAL = {
  x: 5.0,
  z: 1.9,
  r: 1.12,
  hole: 1.2,
  risers: 20,
  from: 100,
  turn: 280,
  top: [280, 325],
  y0: S,
  y1: 2 * S,
  walk: [0.45, 0.98],
};
export function spiralAt(x, z) {
  const s = SPIRAL,
    dx = x - s.x,
    dz = z - s.z;
  return {
    r: Math.hypot(dx, dz),
    u: (((s.from - (Math.atan2(dz, dx) * 180) / Math.PI) % 360) + 360) % 360,
    box: Math.max(Math.abs(dx), Math.abs(dz)) < s.hole,
  };
}

// Наружные ступени: ряд подступенков от верхней площадки к земле.
export const STEPS = [
  { id: 'front', x0: -3.6, x1: 3.6, zTop: 12.4, dir: 1, risers: 5, tread: 0.34, yTop: 0 },
  { id: 'garden', x0: -2.2, x1: 2.2, zTop: -12.7, dir: -1, risers: 5, tread: 0.34, yTop: 0 },
];
export const PLATFORMS = [
  { id: 'portico', x0: -4.7, x1: 4.7, z0: HZ, z1: 12.4, y: 0 },
  { id: 'terrace', x0: -9, x1: 9, z0: -12.7, z1: -HZ, y: 0 },
];
export const COLUMNS = { z: 11.75, xs: [-3.7, -1.35, 1.35, 3.7], r: 0.34, height: 6.55 };
export const FOUNTAIN = { x: 0, z: 27, r: 2.7, ring: 6.4 };
export const SITE = { x0: -27, x1: 27, z0: -40, z1: 45, gate: 2.4 };
// Котлованы в газоне (бассейн): здесь нет ни земли, ни опоры для ног. { id, x0, z0, x1, z1 }
export const PITS = [
  { id: 'pool', x0: -17.5, z0: -31, x1: -7.5, z1: -26 },
  { id: 'cellar', x0: HX, z0: -8.35 - 0.16, x1: HX + 1.3 + 0.16, z1: -1.0 },
];
// Спуск в подвал: приямок вдоль восточной стены, марш от земли на юг, площадка и дверь в фундаменте.
// Обычно марш возвращает идущего вниз наверх; в ночь, когда часы в столовой идут верно, он доводит до двери.
export const CELLAR = {
  x0: HX + 0.06,
  x1: HX + 1.3,
  wall: 0.16,
  zTop: -1.0,
  zBot: -6.95,
  landing: -8.35,
  yTop: -0.75,
  yBot: -3.9,
  risers: 19,
  door: { z: -7.65, w: 1.0, h: 2.15 },
  base: 4.0,
  rows: 0,
  loop: -2.5,
  /** Край пола: запечённый край минус выросшие ряды по 0,6 м. */
  get edge() {
    return this.base - 0.6 * this.rows;
  },
};
/** Пол подвала вырос на n рядов: край, прямоугольник зоны и опора меняются вместе. */
export function growCellar(n) {
  CELLAR.rows = Math.max(0, Math.min(8, n | 0));
  zoneById.cellar.rect[0] = CELLAR.edge;
  return CELLAR.edge;
}
/** Высота марша в приямке или null. */
export function cellarHeight(x, z) {
  const c = CELLAR;
  if (x < c.x0 || x > c.x1 || z > c.zTop || z < c.landing) return null;
  if (z <= c.zBot) return c.yBot;
  return c.yTop + ((c.yBot - c.yTop) * (c.zTop - z)) / (c.zTop - c.zBot);
}
export const CHIMNEY = { x: -11.55, z: 4.5, w: 1.5, d: 0.95, top: 10.1 };

// Стены: axis 'x' — идёт вдоль X при z = at; axis 'z' — вдоль Z при x = at.
export const WALLS = [];
const wall = (id, floor, axis, at, from, to, t, outer = false) =>
  WALLS.push({ id, floor, axis, at, from, to, t, outer });
for (const f of [0, 1]) {
  wall(`front${f}`, f, 'x', HZ - W / 2, -HX, HX, W, true);
  wall(`back${f}`, f, 'x', -HZ + W / 2, -HX, HX, W, true);
  wall(`west${f}`, f, 'z', -HX + W / 2, -HZ, HZ, W, true);
  wall(`east${f}`, f, 'z', HX - W / 2, -HZ, HZ, W, true);
  wall(`hallW${f}`, f, 'z', -BAY - P / 2, -IZ, IZ, P);
  wall(`hallE${f}`, f, 'z', BAY + P / 2, -IZ, IZ, P);
  wall(`crossW${f}`, f, 'x', 0, -IX, -BAY - P, P);
  wall(`crossE${f}`, f, 'x', 0, BAY + P, IX, P);
}
for (const [id, axis, at, a, b] of [
  ['atticN', 'x', -5.56, -7.62, 7.62],
  ['atticS1', 'x', 5.56, -7.62, -6.5],
  ['atticS2', 'x', 5.56, -5.3, 5.3],
  ['atticS3', 'x', 5.56, 6.5, 7.62],
  ['atticW', 'z', -7.56, -5.62, 5.62],
  ['atticE', 'z', 7.56, -5.62, 5.62],
  ...[-5.9, 5.9].flatMap((x, i) => [
    [`niche${i}a`, 'z', x - 0.66, 5.5, 7.42],
    [`niche${i}b`, 'z', x + 0.66, 5.5, 7.42],
    [`niche${i}c`, 'x', 7.48, x - 0.72, x + 0.72],
  ]),
])
  wall(id, 2, axis, at, a, b, 0.12);
wall('hallBack', 0, 'x', -4.5, -BAY, BAY, P);
export const wallById = Object.fromEntries(WALLS.map(w => [w.id, w]));

// Проёмы. at — координата середины вдоль стены; sill — от чистого пола своего этажа.
export const OPENINGS = [];
const opening = (id, type, wallId, at, w, h, sill, sides, extra = {}) =>
  OPENINGS.push({ id, type, wall: wallId, at, w, h, sill, sides, ...extra });
const win = (wallId, at, zone, outside, w = 1.3) => {
  const up = wallId.endsWith('1');
  opening(`win-${wallId}-${at}`, 'window', wallId, at, w, up ? 1.95 : 2.2, up ? 0.75 : 0.65, [zone, outside]);
};

opening('door-main', 'door', 'front0', 0, 1.9, 3.05, 0, ['portico', 'foyer'], { leafH: 2.45, leaves: 2, main: true });
for (const s of [-1, 1]) {
  win('front0', s * 2.4, 'foyer', 'portico', 1.0);
  win('front0', s * 5.9, s < 0 ? 'living' : 'dining', 'court');
  win('front0', s * 9.9, s < 0 ? 'living' : 'dining', 'court');
  win('front1', s * 2.4, 'landing', 'court', 1.0);
  win('front1', s * 5.9, s < 0 ? 'bedroom' : 'study', 'court');
  win('front1', s * 9.9, s < 0 ? 'bedroom' : 'study', 'court');
  win('back0', s * 2.4, 'gallery', 'terrace', 1.0);
  win('back0', s * 5.9, s < 0 ? 'library' : 'kitchen', 'terrace');
  win('back0', s * 9.9, s < 0 ? 'library' : 'kitchen', 'garden');
  win('back1', s * 2.4, 'landing', 'garden', 1.0);
  win('back1', s * 5.9, s < 0 ? 'dressing' : 'bath', 'garden');
  win('back1', s * 9.9, s < 0 ? 'dressing' : 'bath', 'garden');
}
opening('door-balcony-front', 'french', 'front1', 0, 1.4, 2.7, 0, ['balcony-front', 'landing'], {
  leafH: 2.2,
  leaves: 2,
});
opening('door-balcony-garden', 'french', 'back1', 0, 1.4, 2.7, 0, ['balcony-garden', 'landing'], {
  leafH: 2.2,
  leaves: 2,
});
for (const z of [1.9, 7.1]) {
  win('west0', z, 'living', 'court');
  win('west1', z, 'bedroom', 'court');
  win('east0', z, 'dining', 'side');
  win('east1', z, 'study', 'side');
}
for (const z of [-2.6, -6.4]) {
  win('west0', z, 'library', 'garden');
  win('west1', z, 'dressing', 'garden');
  win('east0', z, 'kitchen', 'side');
  win('east1', z, 'bath', 'side');
}
opening('door-terrace', 'french', 'back0', 0, 1.7, 2.85, 0, ['terrace', 'gallery'], { leafH: 2.35, leaves: 2 });
opening('door-living', 'door', 'hallW0', 5.4, 1.6, 2.5, 0, ['foyer', 'living'], { leaves: 2, into: 'living' });
opening('door-dining', 'door', 'hallE0', 5.4, 1.6, 2.5, 0, ['foyer', 'dining'], { leaves: 2, into: 'dining' });
opening('arch-west', 'arch', 'hallBack', -2.35, 1.5, 2.55, 0, ['foyer', 'gallery']);
opening('arch-east', 'arch', 'hallBack', 2.35, 1.5, 2.55, 0, ['foyer', 'gallery']);
opening('door-library', 'door', 'hallW0', -6.8, 1.0, 2.3, 0, ['gallery', 'library'], { leaves: 1, into: 'library' });
opening('door-kitchen', 'door', 'hallE0', -6.8, 1.0, 2.3, 0, ['gallery', 'kitchen'], { leaves: 1, into: 'kitchen' });
opening('door-living-library', 'door', 'crossW0', -5.2, 1.0, 2.3, 0, ['living', 'library'], {
  leaves: 1,
  into: 'library',
});
opening('door-dining-kitchen', 'door', 'crossE0', 5.2, 1.0, 2.3, 0, ['dining', 'kitchen'], {
  leaves: 1,
  into: 'kitchen',
});
opening('door-bedroom', 'door', 'hallW1', 4.5, 1.0, 2.3, 0, ['landing', 'bedroom'], { leaves: 1, into: 'bedroom' });
opening('door-study', 'door', 'hallE1', 4.5, 1.0, 2.3, 0, ['landing', 'study'], { leaves: 1, into: 'study' });
opening('door-dressing', 'door', 'hallW1', -6.4, 1.0, 2.3, 0, ['landing', 'dressing'], { leaves: 1, into: 'dressing' });
opening('door-bath', 'door', 'hallE1', -6.4, 1.0, 2.3, 0, ['landing', 'bath'], { leaves: 1, into: 'bath' });
opening('door-bedroom-dressing', 'door', 'crossW1', -5.2, 1.0, 2.3, 0, ['bedroom', 'dressing'], {
  leaves: 1,
  into: 'dressing',
});
export const openingById = Object.fromEntries(OPENINGS.map(o => [o.id, o]));

// Переходы: через проём, по лестнице, по ступеням или по открытой дорожке. at — точка перехода.
const passable = OPENINGS.filter(o => o.type !== 'window');
export const LINKS = passable.map(o => ({
  id: o.id,
  kind: o.type,
  a: o.sides[0],
  b: o.sides[1],
  at: openingCenter(o),
}));
LINKS.push(
  { id: 'steps-front', kind: 'steps', a: 'court', b: 'portico', at: [0, 13.2] },
  { id: 'stair-main', kind: 'stair', a: 'foyer', b: 'landing', at: [0, 0] },
  { id: 'stair-attic', kind: 'spiral', a: 'study', b: 'attic', at: [SPIRAL.x - 0.8, SPIRAL.z + 0.9] },
  { id: 'steps-garden', kind: 'steps', a: 'terrace', b: 'garden', at: [0, -13.5] },
  { id: 'path-court-side', kind: 'path', a: 'court', b: 'side', at: [16, 14.1] },
  { id: 'path-side-garden', kind: 'path', a: 'side', b: 'garden', at: [16, -14.4] },
  { id: 'stair-cellar', kind: 'cellar', a: 'side', b: 'cellar', at: [HX + 0.2, -7.65] }
);
export function openingCenter(o) {
  const w = wallById[o.wall];
  return w.axis === 'x' ? [o.at, w.at] : [w.at, o.at];
}
export function openingFloorY(o) {
  return FLOORS[wallById[o.wall].floor].y;
}
export function neighbours(zoneId) {
  return LINKS.filter(l => l.a === zoneId || l.b === zoneId).map(l => ({ link: l, zone: l.a === zoneId ? l.b : l.a }));
}

/** Какой зоне принадлежит точка. */
export function zoneAt(x, y, z) {
  const f = y < -1.9 ? 3 : y > 2 * S + 0.55 ? 2 : y > S - 0.9 ? 1 : 0;
  for (const q of ZONES) {
    if (q.floor !== null && q.floor !== f) continue;
    if (q.floor === null && f > 0 && f < 3) continue;
    const [x0, z0, x1, z1] = q.rect;
    if (x >= x0 - 0.12 && x <= x1 + 0.12 && z >= z0 - 0.12 && z <= z1 + 0.12) return q.id;
  }
  return null;
}
/** Вертикальные разрезы: плоскость, сторона взгляда и то, что она рассекает (прямоугольники в координатах [вдоль, высота]). */
export const SECTIONS = {
  long: { title: 'Разрез по оси', axis: 'x', at: 0, look: -1, center: [1.2, 4.2], size: 15 }, // смотрим на запад
  cross: { title: 'Разрез по гостиной', axis: 'z', at: 3.15, look: 1, center: [0, 4.2], size: 15 }, // смотрим на юг
};
export function sectionRects(id) {
  const s = SECTIONS[id],
    run = s.axis === 'x' ? 'x' : 'z',
    out = [],
    add = (a, b, y0, y1, kind = 'ink') => {
      if (b - a > 1e-3 && y1 - y0 > 1e-3) out.push({ a, b, y0, y1, kind });
    };
  for (const w of WALLS.filter(q => q.floor < 2)) {
    // рассечены стены, идущие поперёк плоскости
    if (w.axis !== run || s.at < w.from || s.at > w.to) continue;
    const y = FLOORS[w.floor].y,
      a = w.at - w.t / 2,
      b = w.at + w.t / 2,
      o = OPENINGS.find(q => q.wall === w.id && Math.abs(q.at - s.at) < q.w / 2);
    if (!o) {
      add(a, b, y, y + S);
      continue;
    }
    add(a, b, y, y + o.sill);
    add(a, b, y + o.sill + o.h, y + S);
    if (o.type === 'window') add(w.at - 0.03, w.at + 0.03, y + o.sill, y + o.sill + o.h, 'pane');
  }
  const L = run === 'x' ? HZ : HX,
    v = run === 'x' ? [VOID.z0, VOID.z1] : [VOID.x0, VOID.x1];
  add(-L, L, -0.3, 0);
  add(-L, v[0], S - SL, S);
  add(v[1], L, S - SL, S);
  add(-L, L, 2 * S - SL, 2 * S);
  add(-L, -L + W, DIM.ground - 0.6, -0.3);
  add(L - W, L, DIM.ground - 0.6, -0.3);
  if (run === 'x') {
    add(COLUMNS.z + 0.05, COLUMNS.z + 0.45, COLUMNS.height, 9.12);
    add(5.3, COLUMNS.z + 0.8, 9.12, 9.24);
    for (const p of PLATFORMS) add(p.z0, p.z1, -0.3, p.y);
    let y = 0;
    for (let i = 0; i < 21; i++) {
      y = (i + 1) * STAIR.rise;
      const zf = i < 11 ? STAIR.startZ - i * STAIR.tread : STAIR.landingTo - (i - 11) * STAIR.tread;
      add(i === 10 ? STAIR.landingTo : zf - STAIR.tread, zf, 0, y - 0.04, 'solid');
    }
  }
  // чердак: пол, колена стен, вход винтовой лестницы разрезы не задевают
  add(-(run === 'x' ? ATTIC.z : ATTIC.x) - 0.12, -(run === 'x' ? ATTIC.z : ATTIC.x), 2 * S, 2 * S + 1.86);
  add(run === 'x' ? ATTIC.z : ATTIC.x, (run === 'x' ? ATTIC.z : ATTIC.x) + 0.12, 2 * S, 2 * S + 1.86);
  return out;
}
/** Кратчайшая цепочка зон. */
export function zonePath(from, to) {
  const prev = { [from]: null },
    queue = [from];
  while (queue.length) {
    const z = queue.shift();
    if (z === to) break;
    for (const n of neighbours(z))
      if (!(n.zone in prev)) {
        prev[n.zone] = z;
        queue.push(n.zone);
      }
  }
  if (!(to in prev)) return null;
  const out = [];
  for (let z = to; z; z = prev[z]) out.unshift(z);
  return out;
}

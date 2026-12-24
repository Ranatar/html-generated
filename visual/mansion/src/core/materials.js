// Каталог материалов. albedo — средний цвет в линейном пространстве (для запекания), tex — имя процедурной текстуры,
// size — размер повтора в метрах, rough / metal — параметры, bump — сила рельефа.
import dining from './materials/dining-kitchen.js';
import bedroom from './materials/bedroom-bath.js';
import garden from './materials/garden.js';
const hex = h =>
  [16, 8, 0].map(s => {
    const c = ((h >> s) & 255) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
const M = (color, rough, o = {}) => ({ color, albedo: hex(color), rough, metal: 0, ...o });
export const MATERIALS = {
  ...dining(M),
  ...bedroom(M),
  ...garden(M),
  // оболочка
  stucco: M(0xe9dcc3, 0.92, { tex: 'stucco', size: 2.4, bump: 0.5 }),
  limestone: M(0xe2d8c4, 0.78, { tex: 'limestone', size: 1.6, bump: 0.5 }),
  plinth: M(0xb3a894, 0.85, { tex: 'ashlar', size: 1.8, bump: 1 }),
  plaster: M(0xefe7d8, 0.9, { tex: 'stucco', size: 3.2, bump: 0.12 }),
  wallHall: M(0xe6d9be, 0.88, { tex: 'stucco', size: 3.2, bump: 0.12 }),
  wallLiving: M(0x7f927f, 0.86, { tex: 'damask', size: 0.9, bump: 0.15 }),
  ceiling: M(0xf4efe4, 0.95),
  trim: M(0xf1ebdd, 0.55),
  roof: M(0x9a5f45, 0.85, { tex: 'rooftile', size: 1.2, bump: 1.4, double: true }),
  brick: M(0x8d5a45, 0.92, { tex: 'brick', size: 1.0, bump: 1 }),
  // подвал: старый кирпич сводов, каменный пол, мел хранителей на полу, пустота за краем
  cellarBrick: M(0x6f4a3a, 0.95, { tex: 'brick', size: 0.9, bump: 1.2 }),
  cellarFloor: M(0x6b645b, 0.9, { tex: 'ashlar', size: 1.2, bump: 1 }),
  rubble: M(0x4a4038, 1, { tex: 'ashlar', size: 0.5, bump: 1.4 }),
  ...Object.fromEntries(
    Array.from({ length: 8 }, (_, k) => [
      'chalkV' + k,
      M(0xe8e4d8, 0.95, { tex: 'chalkV' + k, size: 1, cut: true, nobake: true }),
    ])
  ),
  chalk0: M(0xe8e4d8, 0.95, { tex: 'chalk0', size: 1, cut: true }),
  chalk1: M(0xe8e4d8, 0.95, { tex: 'chalk1', size: 1, cut: true }),
  chalk2: M(0xe8e4d8, 0.95, { tex: 'chalk2', size: 1, cut: true }),
  chalk3: M(0xe8e4d8, 0.95, { tex: 'chalk3', size: 1, cut: true }),
  chalk4: M(0xe8e4d8, 0.95, { tex: 'chalk4', size: 1, cut: true }),
  rope: M(0x9a8258, 0.95, { tex: 'weave', size: 0.05, bump: 0.6 }),
  void: M(0x020306, 1, { nobake: true, void: true }), // ровная темнота; точки в ней — Engine.buildVoid
  soot: M(0x2a2320, 1, { tex: 'brick', size: 0.8, bump: 1 }),
  wallLibrary: M(0xa8584a, 0.86, { tex: 'damask', size: 0.9, bump: 0.15 }),
  wallDressing: M(0xe6d3c8, 0.88, { tex: 'stucco', size: 3.2, bump: 0.12 }),
  wallStudy: M(0xd6b67c, 0.88, { tex: 'damask', size: 1.1, bump: 0.12 }),
  // полы
  marbleTile: M(0xb9b2a6, 0.16, { tex: 'checker', size: 1.0, bump: 0.05, env: 1 }),
  marbleBand: M(0x57504a, 0.18, { tex: 'marbleDark', size: 1.5, env: 1 }),
  marble: M(0xe9e4da, 0.2, { tex: 'marble', size: 1.6, env: 1 }),
  parquet: M(0x8a5a34, 0.36, { tex: 'parquet', size: 1.92, bump: 0.25, env: 0.8 }),
  boards: M(0x9b6f45, 0.45, { tex: 'boards', size: 1.6, bump: 0.3, env: 0.6 }),
  tile: M(0xd8d3c6, 0.3, { tex: 'tile', size: 1.2, bump: 0.3, env: 0.7 }),
  // дерево и металл
  wood: M(0x6e4326, 0.42, { tex: 'wood', size: 0.9, bump: 0.12, env: 0.6 }),
  woodDark: M(0x3d2416, 0.4, { tex: 'wood', size: 0.9, bump: 0.12, env: 0.7 }),
  ivory: M(0xf2ecdc, 0.22, { env: 0.8 }),
  ebony: M(0x14110f, 0.12, { env: 1 }),
  globe: M(0x9a8a62, 0.35, { tex: 'globe', size: 1, env: 0.5 }),
  gold: M(0xcfa04a, 0.28, { metal: 1, env: 1 }),
  iron: M(0x2b2a29, 0.55, { metal: 0.7, env: 0.7 }),
  mirror: M(0xdadcdc, 0.02, { metal: 1, env: 1 }),
  // стекло, вода, свет
  glass: M(0xdfeaea, 0.04, { opacity: 0.14, through: 0.9, env: 1 }),
  ice: M(0xdbe8f0, 0.08, { opacity: 0.72, through: 1, nobake: true, env: 1 }), // сосульки
  portrait0: M(0x6b5a4a, 0.55, { tex: 'portrait0', size: 1 }),
  portrait1: M(0x6b5a4a, 0.55, { tex: 'portrait1', size: 1 }),
  portrait2: M(0x6b5a4a, 0.55, { tex: 'portrait2', size: 1 }),
  portrait3: M(0x6b5a4a, 0.55, { tex: 'portrait3', size: 1 }),
  portrait4: M(0x6b5a4a, 0.55, { tex: 'portrait4', size: 1 }),
  estateMap: M(0xd8c9a4, 0.85, { tex: 'estateMap', size: 1 }),
  pane: M(0xdfeaea, 0.04, { opacity: 0.14, through: 0.9, env: 1 }), // оконное стекло: на нём дождь и иней
  crystal: M(0xffffff, 0.05, { opacity: 0.45, through: 0.8, env: 1 }),
  water: M(0x3b5f63, 0.06, { opacity: 0.82, tex: null, env: 1, water: true }),
  bulb: M(0xffe2b0, 1, { glow: 'lamp', through: 1 }),
  ember: M(0xff6a20, 1, { glow: 'fire' }),
  shade: M(0xe9d7b0, 0.9, { glow: 'shade', through: 0.6, double: true }),
  // ткани
  leather: M(0x8a4c2c, 0.5, { tex: 'limestone', size: 0.8, bump: 0.35, env: 0.5 }),
  felt: M(0x3f7352, 0.95, { tex: 'weave', size: 0.2, bump: 0.2 }),
  clothA: M(0x34455c, 0.92, { tex: 'weave', size: 0.2, bump: 0.3 }),
  clothB: M(0x8a5a58, 0.9, { tex: 'weave', size: 0.2, bump: 0.3 }),
  clothC: M(0xcdbb98, 0.92, { tex: 'weave', size: 0.2, bump: 0.3 }),
  clothD: M(0x4d5a45, 0.92, { tex: 'weave', size: 0.2, bump: 0.3 }),
  clothE: M(0xeae4d8, 0.9, { tex: 'weave', size: 0.2, bump: 0.3 }),
  linen: M(0xd9ccb2, 0.95, { tex: 'weave', size: 0.35, bump: 0.5 }),
  velvetBlue: M(0x2c3f5e, 0.85, { tex: 'weave', size: 0.25, bump: 0.25, sheen: 0.5 }),
  velvetRed: M(0x7a2322, 0.85, { tex: 'weave', size: 0.25, bump: 0.25, sheen: 0.4 }),
  curtain: M(0xb58f56, 0.8, { tex: 'weave', size: 0.3, bump: 0.3, double: true, through: 0.3 }),
  runner: M(0x74201f, 0.96, { tex: 'runner', size: 1.5, bump: 0.3 }),
  rug: M(0x7b3a30, 0.96, { tex: 'rug', size: 1, bump: 0.25 }),
  // предметы
  book1: M(0x6f2320, 0.7, { tex: 'spine', size: 0.3 }),
  book2: M(0x2c4a35, 0.7, { tex: 'spine', size: 0.3 }),
  book3: M(0x2b3a5c, 0.7, { tex: 'spine', size: 0.3 }),
  book4: M(0x7b5a34, 0.7, { tex: 'spine', size: 0.3 }),
  book5: M(0xc9b994, 0.75, { tex: 'spine', size: 0.3 }),
  paper: M(0xe6dcc2, 0.9),
  pages: M(0xd9cdb0, 0.92),
  spines: M(0x5e3f30, 0.62, { tex: 'spines', size: 1 }),
  folio: M(0xe2d6ba, 0.88, { tex: 'folio', size: 1 }),
  typeKeys: M(0xe2dac4, 0.45, { tex: 'typeKeys', size: 1 }),
  porcelain: M(0xf2f0ea, 0.14, { env: 0.8 }),
  cobalt: M(0x27466f, 0.18, { tex: 'cobalt', size: 0.5, env: 0.8 }),
  painting: M(0x6b6a4e, 0.6, { tex: 'painting', size: 1 }),
  paintingB: M(0x7b6a4e, 0.6, { tex: 'paintingB', size: 1 }),
  chessLight: M(0xe6d5ae, 0.34, { env: 0.35 }),
  chessDark: M(0x6a3020, 0.36, { env: 0.35 }),
  paintingC: M(0x3f4a5a, 0.6, { tex: 'paintingC', size: 1 }),
  paintingD: M(0x9a8f70, 0.6, { tex: 'paintingD', size: 1 }),
  paintingE: M(0x8a7458, 0.6, { tex: 'paintingE', size: 1 }),
  tapestryA: M(0x4a5540, 0.96, { tex: 'paintingTapA', size: 1 }),
  tapestryB: M(0x7a3a34, 0.96, { tex: 'paintingTapB', size: 1 }),
  goldIn: M(0x7a4a2a, 0.3, { metal: 0.8, env: 0.8 }),
  // двор
  grass: M(0x71803f, 1, { tex: 'grass', size: 3.5, bump: 0.8 }),
  gravel: M(0xcbb994, 1, { tex: 'gravel', size: 1.5, bump: 1.2 }),
  paving: M(0xc7bba4, 0.85, { tex: 'paving', size: 2.4, bump: 0.8 }),
  soil: M(0x4c3a2a, 1),
  bark: M(0x64513d, 1, { tex: 'bark', size: 0.8, bump: 1 }),
  hedge: M(0x40592b, 1, { tex: 'hedge', size: 0.9, bump: 1.6 }),
  leaf: M(0x5c7536, 0.9, { tex: 'leaf', size: 1, cut: true, double: true, through: 0.45, nobake: true }),
  leafOlive: M(0x7d8a5c, 0.9, { tex: 'leaf', size: 1, cut: true, double: true, through: 0.5, nobake: true }),
  cypress: M(0x34492b, 1, { tex: 'leaf', size: 1, cut: true, double: true, through: 0.2, nobake: true }),
  petalA: M(0xc9433c, 0.8, { nobake: true }),
  petalB: M(0xe8dcc6, 0.8, { nobake: true }),
  petalC: M(0xa35a86, 0.8, { nobake: true }),
  hills: M(0x7f8f6b, 1, { nobake: true, through: 1 }),
};

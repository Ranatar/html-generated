// Материалы сада, террасы и садовой галереи. M(цвет, шероховатость, параметры) — как в ../materials.js.
const cut = { tex: 'leaf', size: 1, cut: true, double: true, nobake: true };
const petal = { double: true, through: 0.4, nobake: true };
export default M => ({
  // бассейн: смальта чаши, тёмный фриз у ватерлинии, прозрачная вода
  poolTile: M(0x9fd0cc, 0.35, { tex: 'mosaic', size: 1, bump: 0.2, env: 0.4 }),
  poolBand: M(0x2f6f86, 0.3, { tex: 'mosaic', size: 1, bump: 0.2, env: 0.4 }),
  poolWater: M(0x3fa3ab, 0.05, { opacity: 0.42, through: 0.8, env: 1, water: true }),
  travertine: M(0xe0d5bf, 0.8, { tex: 'paving', size: 2.4, bump: 0.5 }),
  // постройки и утварь
  patina: M(0x86ab9a, 0.62, { tex: 'patina', size: 2.2, bump: 0.2, env: 0.4 }),
  domeSky: M(0xa9c4cf, 0.9),
  bronze: M(0x7a6237, 0.42, { metal: 0.8, env: 0.8 }),
  terracottaPot: M(0xbf6f47, 0.88, { tex: 'stucco', size: 0.9, bump: 0.4 }),
  ironWhite: M(0xeceae2, 0.5),
  teak: M(0xae8052, 0.62, { tex: 'wood', size: 0.9, bump: 0.15 }),
  lime: M(0xd3c4a4, 0.85, { tex: 'wood', size: 1.1, bump: 0.2 }),
  wickerPale: M(0xbd9660, 0.8, { tex: 'wicker', size: 0.16, bump: 1.2 }),
  canvas: M(0xf3ebda, 0.92, { tex: 'weave', size: 0.3, bump: 0.3 }),
  canvasStripe: M(0x3d7f86, 0.92, { tex: 'stripe', size: 0.5, bump: 0.2 }),
  canvasCoral: M(0xd8694e, 0.92, { tex: 'weave', size: 0.3, bump: 0.3 }),
  parasol: M(0xf6eedd, 0.9, { double: true, through: 0.35 }),
  parasolB: M(0x3d7f86, 0.9, { double: true, through: 0.3 }),
  // галерея
  cotto: M(0xc58a68, 0.5, { tex: 'cotto', size: 1.2, bump: 0.2, env: 0.5 }),
  wallGarden: M(0xdbe8dc, 0.88, { tex: 'stucco', size: 3.2, bump: 0.12 }),
  // зелень
  boxwood: M(0x5b7a35, 1, { tex: 'hedge', size: 0.55, bump: 1.6 }),
  gravelPale: M(0xe0d2b2, 1, { tex: 'gravel', size: 1.1, bump: 0.8 }),
  leafCitrus: M(0x4f8038, 0.7, { ...cut, through: 0.4 }),
  leafRose: M(0x6f9048, 0.9, { ...cut, through: 0.45 }),
  lath: M(0xf1ebdd, 0.55, { through: 0.85 }), // рейки почти не заслоняют стену при запекании
  frond: M(0x35591f, 0.6, { double: true, through: 0.4, nobake: true }),
  frondB: M(0x5c8436, 0.6, { double: true, through: 0.4, nobake: true }),
  bloomRose: M(0xf0869f, 0.75, petal),
  bloomWhite: M(0xfbf6e6, 0.75, petal),
  bloomCoral: M(0xe8573c, 0.75, petal),
  bloomLilac: M(0xa184dc, 0.75, petal),
  bloomBlue: M(0x8fb0ea, 0.75, petal),
  orange: M(0xf2901f, 0.55, { nobake: true }),
});

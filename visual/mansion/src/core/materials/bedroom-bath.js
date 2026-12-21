// Материалы спальни и ванной. M(цвет, шероховатость, параметры) — как в ../materials.js.
export default M => ({
  // спальня: дымчато-голубые стены, слоновая кость, увядшая роза
  wallBedroom: M(0xaab8c3, 0.88, { tex: 'stripe', size: 0.56, bump: 0.08 }),
  bedFloor: M(0xb48f68, 0.42, { tex: 'boards', size: 1.6, bump: 0.25, env: 0.6 }),
  bedPaint: M(0xd8d1c2, 0.5, { env: 0.6 }),
  bedSilk: M(0xddd3c2, 0.72, { tex: 'weave', size: 0.3, bump: 0.25, double: true, through: 0.35 }),
  bedSheet: M(0xf1ece2, 0.95, { tex: 'weave', size: 0.2, bump: 0.15 }),
  bedQuilt: M(0xece6da, 0.92, { tex: 'quilt', size: 0.56, bump: 1.1 }),
  bedRose: M(0xb58580, 0.85, { tex: 'weave', size: 0.25, bump: 0.25, sheen: 0.45 }),
  bedSmoke: M(0x8095a6, 0.85, { tex: 'weave', size: 0.25, bump: 0.25, sheen: 0.45 }),
  rugBedroom: M(0xb7b0a2, 0.97, { tex: 'rugBedroom', size: 1, bump: 0.25 }),
  rugRound: M(0x9aa3a8, 0.97, { tex: 'rugRound', size: 1, bump: 0.25 }),
  artSea: M(0x8b979c, 0.6, { tex: 'artSea', size: 1 }),
  artFern: M(0xd9d0b8, 0.8, { tex: 'artFern', size: 1 }),
  // ванная: светлый мрамор и один акцент — тёмная морская волна
  bathFloor: M(0xd3cec4, 0.2, { tex: 'octagon', size: 1.6, bump: 0.12, env: 1 }),
  wallBath: M(0xe6e9e6, 0.88, { tex: 'stucco', size: 3.2, bump: 0.12 }),
  bathTile: M(0xe9e9e6, 0.18, { tex: 'marbleTiles', size: 1.2, bump: 0.25, env: 1 }),
  zellige: M(0x2c5f61, 0.16, { tex: 'zellige', size: 0.8, bump: 0.35, env: 1 }),
  bathWater: M(0x2f8488, 0.05, { opacity: 0.55, env: 1, water: true, through: 0.8 }),
  petrol: M(0x24494d, 0.32, { env: 0.8 }),
  enamelTub: M(0x1f454a, 0.14, { env: 1 }),
  terry: M(0xece7dc, 1, { tex: 'terry', size: 0.3, bump: 1.2 }),
  terryPetrol: M(0x2f5f63, 1, { tex: 'terry', size: 0.3, bump: 1.2 }),
  wickerBath: M(0xa9855a, 0.85, { tex: 'wicker', size: 0.3, bump: 1.2 }),
});

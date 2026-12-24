(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // g:three
  var require_three = __commonJS({
    "g:three"(exports, module) {
      module.exports = VillaThree;
    }
  });

  // src/core/house.js
  var DIM = {
    halfX: 12.5,
    halfZ: 9.375,
    // наружные грани
    wall: 0.45,
    part: 0.2,
    // толщина наружной стены и перегородки
    storey: 3.6,
    slab: 0.3,
    // шаг этажа и перекрытие: в чистоте 3,3 м
    ground: -0.75,
    // отметка земли
    cornice: 7.2,
    eaves: 7.62,
    // верх стен и низ кровельного ската
    overhang: 0.55,
    ridge: 11.2,
    // свес и конёк
    eye: 1.62,
    radius: 0.24,
    head: 1.9
  };
  var { halfX: HX, halfZ: HZ, wall: W, part: P, storey: S, slab: SL } = DIM;
  var IX = HX - W;
  var IZ = HZ - W;
  var BAY = 3.5;
  var FLOORS = [
    { id: "ground", index: 0, title: "Первый этаж", y: 0, ceiling: S - SL },
    { id: "upper", index: 1, title: "Второй этаж", y: S, ceiling: 2 * S - SL },
    { id: "attic", index: 2, title: "Чердак", y: 2 * S, ceiling: 2 * S + 3.5 },
    // подвал на планах не показан: о нём узнают, спустившись
    { id: "cellar", index: 3, title: "Подвал", y: -3.9, ceiling: -0.5, hidden: true }
  ];
  var ZONES = [
    {
      id: "court",
      title: "Парадный двор",
      floor: null,
      rect: [-27, 14.1, 27, 45],
      stage: "A",
      accent: "фонтан на оси подъезда"
    },
    {
      id: "portico",
      title: "Портик",
      floor: null,
      rect: [-4.7, HZ, 4.7, 14.1],
      stage: "A",
      accent: "четыре колонны и дверь"
    },
    { id: "foyer", title: "Фойе", floor: 0, rect: [-BAY, -4.4, BAY, IZ], stage: "A", accent: "лестница и свет сверху" },
    { id: "living", title: "Гостиная", floor: 0, rect: [-IX, 0.1, -BAY - P, IZ], stage: "A", accent: "камин" },
    { id: "dining", title: "Столовая", floor: 0, rect: [BAY + P, 0.1, IX, IZ], stage: "A", accent: "стол на оси люстры" },
    { id: "kitchen", title: "Кухня", floor: 0, rect: [BAY + P, -IZ, IX, -0.1], stage: "A", accent: "остров" },
    {
      id: "library",
      title: "Библиотека",
      floor: 0,
      rect: [-IX, -IZ, -BAY - P, -0.1],
      stage: "A",
      accent: "книжные стены"
    },
    {
      id: "gallery",
      title: "Садовая галерея",
      floor: 0,
      rect: [-BAY, -IZ, BAY, -4.6],
      stage: "A",
      accent: "выход на террасу"
    },
    {
      id: "landing",
      title: "Верхняя галерея",
      floor: 1,
      rect: [-BAY, -IZ, BAY, IZ],
      stage: "A",
      accent: "взгляд на фойе сверху"
    },
    { id: "bedroom", title: "Спальня", floor: 1, rect: [-IX, 0.1, -BAY - P, IZ], stage: "A", accent: "кровать у окна" },
    {
      id: "bath",
      title: "Ванная",
      floor: 1,
      rect: [BAY + P, -IZ, IX, -0.1],
      stage: "A",
      accent: "ванна с открытой чашей"
    },
    { id: "dressing", title: "Гардеробная", floor: 1, rect: [-IX, -IZ, -BAY - P, -0.1], stage: "A", accent: "зеркало" },
    { id: "study", title: "Кабинет", floor: 1, rect: [BAY + P, 0.1, IX, IZ], stage: "A", accent: "стол у окна" },
    // открытые площадки второго этажа: out — под небом, хотя и на этаже
    {
      id: "balcony-front",
      title: "Балкон над входом",
      floor: 1,
      out: true,
      rect: [-2.3, HZ, 2.3, HZ + 1.5],
      stage: "A",
      accent: "двор между колоннами"
    },
    {
      id: "balcony-garden",
      title: "Садовый балкон",
      floor: 1,
      out: true,
      rect: [-2.3, -HZ - 1.5, 2.3, -HZ],
      stage: "A",
      accent: "ось сада"
    },
    {
      id: "attic",
      title: "Чердак",
      floor: 2,
      rect: [-7.5, -5.5, 7.5, 7.42],
      stage: "A",
      accent: "телескоп у слухового окна"
    },
    { id: "terrace", title: "Терраса", floor: null, rect: [-9, -14.4, 9, -HZ], stage: "A", accent: "балюстрада к саду" },
    { id: "garden", title: "Сад", floor: null, rect: [-27, -40, 27, -14.4], stage: "A", accent: "беседка и бассейн" },
    {
      id: "side",
      title: "Боковая дорожка",
      floor: null,
      rect: [HX, -14.4, 27, 14.1],
      stage: "A",
      accent: "проход между двором и садом"
    },
    {
      id: "cellar",
      title: "Подвал",
      floor: 3,
      rect: [4, -IZ, IX, -1],
      stage: "A",
      accent: "своды и край",
      hidden: true
    }
  ];
  var zoneById = Object.fromEntries(ZONES.map((z) => [z.id, z]));
  var indoor = (id) => {
    const z = zoneById[id];
    return !!z && z.floor !== null && !z.out;
  };
  var ATTIC = { x: 7.5, z: 5.5, niches: [-5.9, 5.9], nicheHalf: 0.6, nicheZ: 7.42 };
  var VOID = { x0: -2.1, x1: 2.1, z0: -3.6, z1: 6.9 };
  var STAIR = {
    halfWidth: 1.2,
    risers: 22,
    rise: S / 22,
    tread: 0.3,
    startZ: 3.6,
    landingFrom: 0.6,
    landingTo: -0.6,
    endZ: -3.6,
    from: "foyer",
    to: "landing"
  };
  function stairHeight(z) {
    const s2 = STAIR, half = s2.rise * s2.risers / 2;
    if (z > s2.startZ + s2.tread || z < s2.endZ) return null;
    if (z >= s2.landingFrom)
      return Math.min(half, (s2.startZ + s2.tread - z) / (s2.startZ + s2.tread - s2.landingFrom) * half);
    if (z >= s2.landingTo) return half;
    return half + Math.min(half, (s2.landingTo - z) / (s2.landingTo - s2.endZ) * half);
  }
  var SPIRAL = {
    x: 5,
    z: 1.9,
    r: 1.12,
    hole: 1.2,
    risers: 20,
    from: 100,
    turn: 280,
    top: [280, 325],
    y0: S,
    y1: 2 * S,
    walk: [0.45, 0.98]
  };
  function spiralAt(x, z) {
    const s2 = SPIRAL, dx = x - s2.x, dz = z - s2.z;
    return {
      r: Math.hypot(dx, dz),
      u: ((s2.from - Math.atan2(dz, dx) * 180 / Math.PI) % 360 + 360) % 360,
      box: Math.max(Math.abs(dx), Math.abs(dz)) < s2.hole
    };
  }
  var STEPS = [
    { id: "front", x0: -3.6, x1: 3.6, zTop: 12.4, dir: 1, risers: 5, tread: 0.34, yTop: 0 },
    { id: "garden", x0: -2.2, x1: 2.2, zTop: -12.7, dir: -1, risers: 5, tread: 0.34, yTop: 0 }
  ];
  var PLATFORMS = [
    { id: "portico", x0: -4.7, x1: 4.7, z0: HZ, z1: 12.4, y: 0 },
    { id: "terrace", x0: -9, x1: 9, z0: -12.7, z1: -HZ, y: 0 }
  ];
  var COLUMNS = { z: 11.75, xs: [-3.7, -1.35, 1.35, 3.7], r: 0.34, height: 6.55 };
  var FOUNTAIN = { x: 0, z: 27, r: 2.7, ring: 6.4 };
  var SITE = { x0: -27, x1: 27, z0: -40, z1: 45, gate: 2.4 };
  var PITS = [
    { id: "pool", x0: -17.5, z0: -31, x1: -7.5, z1: -26 },
    { id: "cellar", x0: HX, z0: -8.35 - 0.16, x1: HX + 1.3 + 0.16, z1: -1 }
  ];
  var CELLAR = {
    x0: HX + 0.06,
    x1: HX + 1.3,
    wall: 0.16,
    zTop: -1,
    zBot: -6.95,
    landing: -8.35,
    yTop: -0.75,
    yBot: -3.9,
    risers: 19,
    door: { z: -7.65, w: 1, h: 2.15 },
    base: 4,
    rows: 0,
    loop: -2.5,
    /** Край пола: запечённый край минус выросшие ряды по 0,6 м. */
    get edge() {
      return this.base - 0.6 * this.rows;
    }
  };
  function growCellar(n2) {
    CELLAR.rows = Math.max(0, Math.min(8, n2 | 0));
    zoneById.cellar.rect[0] = CELLAR.edge;
    return CELLAR.edge;
  }
  function cellarHeight(x, z) {
    const c = CELLAR;
    if (x < c.x0 || x > c.x1 || z > c.zTop || z < c.landing) return null;
    if (z <= c.zBot) return c.yBot;
    return c.yTop + (c.yBot - c.yTop) * (c.zTop - z) / (c.zTop - c.zBot);
  }
  var CHIMNEY = { x: -11.55, z: 4.5, w: 1.5, d: 0.95, top: 10.1 };
  var WALLS = [];
  var wall = (id, floor, axis, at, from, to, t, outer = false) => WALLS.push({ id, floor, axis, at, from, to, t, outer });
  for (const f of [0, 1]) {
    wall(`front${f}`, f, "x", HZ - W / 2, -HX, HX, W, true);
    wall(`back${f}`, f, "x", -HZ + W / 2, -HX, HX, W, true);
    wall(`west${f}`, f, "z", -HX + W / 2, -HZ, HZ, W, true);
    wall(`east${f}`, f, "z", HX - W / 2, -HZ, HZ, W, true);
    wall(`hallW${f}`, f, "z", -BAY - P / 2, -IZ, IZ, P);
    wall(`hallE${f}`, f, "z", BAY + P / 2, -IZ, IZ, P);
    wall(`crossW${f}`, f, "x", 0, -IX, -BAY - P, P);
    wall(`crossE${f}`, f, "x", 0, BAY + P, IX, P);
  }
  for (const [id, axis, at, a, b2] of [
    ["atticN", "x", -5.56, -7.62, 7.62],
    ["atticS1", "x", 5.56, -7.62, -6.5],
    ["atticS2", "x", 5.56, -5.3, 5.3],
    ["atticS3", "x", 5.56, 6.5, 7.62],
    ["atticW", "z", -7.56, -5.62, 5.62],
    ["atticE", "z", 7.56, -5.62, 5.62],
    ...[-5.9, 5.9].flatMap((x, i) => [
      [`niche${i}a`, "z", x - 0.66, 5.5, 7.42],
      [`niche${i}b`, "z", x + 0.66, 5.5, 7.42],
      [`niche${i}c`, "x", 7.48, x - 0.72, x + 0.72]
    ])
  ])
    wall(id, 2, axis, at, a, b2, 0.12);
  wall("hallBack", 0, "x", -4.5, -BAY, BAY, P);
  var wallById = Object.fromEntries(WALLS.map((w) => [w.id, w]));
  var OPENINGS = [];
  var opening = (id, type, wallId, at, w, h, sill, sides, extra = {}) => OPENINGS.push({ id, type, wall: wallId, at, w, h, sill, sides, ...extra });
  var win = (wallId, at, zone, outside, w = 1.3) => {
    const up = wallId.endsWith("1");
    opening(`win-${wallId}-${at}`, "window", wallId, at, w, up ? 1.95 : 2.2, up ? 0.75 : 0.65, [zone, outside]);
  };
  opening("door-main", "door", "front0", 0, 1.9, 3.05, 0, ["portico", "foyer"], { leafH: 2.45, leaves: 2, main: true });
  for (const s2 of [-1, 1]) {
    win("front0", s2 * 2.4, "foyer", "portico", 1);
    win("front0", s2 * 5.9, s2 < 0 ? "living" : "dining", "court");
    win("front0", s2 * 9.9, s2 < 0 ? "living" : "dining", "court");
    win("front1", s2 * 2.4, "landing", "court", 1);
    win("front1", s2 * 5.9, s2 < 0 ? "bedroom" : "study", "court");
    win("front1", s2 * 9.9, s2 < 0 ? "bedroom" : "study", "court");
    win("back0", s2 * 2.4, "gallery", "terrace", 1);
    win("back0", s2 * 5.9, s2 < 0 ? "library" : "kitchen", "terrace");
    win("back0", s2 * 9.9, s2 < 0 ? "library" : "kitchen", "garden");
    win("back1", s2 * 2.4, "landing", "garden", 1);
    win("back1", s2 * 5.9, s2 < 0 ? "dressing" : "bath", "garden");
    win("back1", s2 * 9.9, s2 < 0 ? "dressing" : "bath", "garden");
  }
  opening("door-balcony-front", "french", "front1", 0, 1.4, 2.7, 0, ["balcony-front", "landing"], {
    leafH: 2.2,
    leaves: 2
  });
  opening("door-balcony-garden", "french", "back1", 0, 1.4, 2.7, 0, ["balcony-garden", "landing"], {
    leafH: 2.2,
    leaves: 2
  });
  for (const z of [1.9, 7.1]) {
    win("west0", z, "living", "court");
    win("west1", z, "bedroom", "court");
    win("east0", z, "dining", "side");
    win("east1", z, "study", "side");
  }
  for (const z of [-2.6, -6.4]) {
    win("west0", z, "library", "garden");
    win("west1", z, "dressing", "garden");
    win("east0", z, "kitchen", "side");
    win("east1", z, "bath", "side");
  }
  opening("door-terrace", "french", "back0", 0, 1.7, 2.85, 0, ["terrace", "gallery"], { leafH: 2.35, leaves: 2 });
  opening("door-living", "door", "hallW0", 5.4, 1.6, 2.5, 0, ["foyer", "living"], { leaves: 2, into: "living" });
  opening("door-dining", "door", "hallE0", 5.4, 1.6, 2.5, 0, ["foyer", "dining"], { leaves: 2, into: "dining" });
  opening("arch-west", "arch", "hallBack", -2.35, 1.5, 2.55, 0, ["foyer", "gallery"]);
  opening("arch-east", "arch", "hallBack", 2.35, 1.5, 2.55, 0, ["foyer", "gallery"]);
  opening("door-library", "door", "hallW0", -6.8, 1, 2.3, 0, ["gallery", "library"], { leaves: 1, into: "library" });
  opening("door-kitchen", "door", "hallE0", -6.8, 1, 2.3, 0, ["gallery", "kitchen"], { leaves: 1, into: "kitchen" });
  opening("door-living-library", "door", "crossW0", -5.2, 1, 2.3, 0, ["living", "library"], {
    leaves: 1,
    into: "library"
  });
  opening("door-dining-kitchen", "door", "crossE0", 5.2, 1, 2.3, 0, ["dining", "kitchen"], {
    leaves: 1,
    into: "kitchen"
  });
  opening("door-bedroom", "door", "hallW1", 4.5, 1, 2.3, 0, ["landing", "bedroom"], { leaves: 1, into: "bedroom" });
  opening("door-study", "door", "hallE1", 4.5, 1, 2.3, 0, ["landing", "study"], { leaves: 1, into: "study" });
  opening("door-dressing", "door", "hallW1", -6.4, 1, 2.3, 0, ["landing", "dressing"], { leaves: 1, into: "dressing" });
  opening("door-bath", "door", "hallE1", -6.4, 1, 2.3, 0, ["landing", "bath"], { leaves: 1, into: "bath" });
  opening("door-bedroom-dressing", "door", "crossW1", -5.2, 1, 2.3, 0, ["bedroom", "dressing"], {
    leaves: 1,
    into: "dressing"
  });
  var openingById = Object.fromEntries(OPENINGS.map((o) => [o.id, o]));
  var passable = OPENINGS.filter((o) => o.type !== "window");
  var LINKS = passable.map((o) => ({
    id: o.id,
    kind: o.type,
    a: o.sides[0],
    b: o.sides[1],
    at: openingCenter(o)
  }));
  LINKS.push(
    { id: "steps-front", kind: "steps", a: "court", b: "portico", at: [0, 13.2] },
    { id: "stair-main", kind: "stair", a: "foyer", b: "landing", at: [0, 0] },
    { id: "stair-attic", kind: "spiral", a: "study", b: "attic", at: [SPIRAL.x - 0.8, SPIRAL.z + 0.9] },
    { id: "steps-garden", kind: "steps", a: "terrace", b: "garden", at: [0, -13.5] },
    { id: "path-court-side", kind: "path", a: "court", b: "side", at: [16, 14.1] },
    { id: "path-side-garden", kind: "path", a: "side", b: "garden", at: [16, -14.4] },
    { id: "stair-cellar", kind: "cellar", a: "side", b: "cellar", at: [HX + 0.2, -7.65] }
  );
  function openingCenter(o) {
    const w = wallById[o.wall];
    return w.axis === "x" ? [o.at, w.at] : [w.at, o.at];
  }
  function openingFloorY(o) {
    return FLOORS[wallById[o.wall].floor].y;
  }
  function neighbours(zoneId) {
    return LINKS.filter((l) => l.a === zoneId || l.b === zoneId).map((l) => ({ link: l, zone: l.a === zoneId ? l.b : l.a }));
  }
  function zoneAt(x, y, z) {
    const f = y < -1.9 ? 3 : y > 2 * S + 0.55 ? 2 : y > S - 0.9 ? 1 : 0;
    for (const q of ZONES) {
      if (q.floor !== null && q.floor !== f) continue;
      if (q.floor === null && f > 0 && f < 3) continue;
      const [x0, z0, x1, z1] = q.rect;
      if (x >= x0 - 0.12 && x <= x1 + 0.12 && z >= z0 - 0.12 && z <= z1 + 0.12) return q.id;
    }
    return null;
  }
  var SECTIONS = {
    long: { title: "Разрез по оси", axis: "x", at: 0, look: -1, center: [1.2, 4.2], size: 15 },
    // смотрим на запад
    cross: { title: "Разрез по гостиной", axis: "z", at: 3.15, look: 1, center: [0, 4.2], size: 15 }
    // смотрим на юг
  };
  function sectionRects(id) {
    const s2 = SECTIONS[id], run = s2.axis === "x" ? "x" : "z", out2 = [], add = (a, b2, y0, y1, kind = "ink") => {
      if (b2 - a > 1e-3 && y1 - y0 > 1e-3) out2.push({ a, b: b2, y0, y1, kind });
    };
    for (const w of WALLS.filter((q) => q.floor < 2)) {
      if (w.axis !== run || s2.at < w.from || s2.at > w.to) continue;
      const y = FLOORS[w.floor].y, a = w.at - w.t / 2, b2 = w.at + w.t / 2, o = OPENINGS.find((q) => q.wall === w.id && Math.abs(q.at - s2.at) < q.w / 2);
      if (!o) {
        add(a, b2, y, y + S);
        continue;
      }
      add(a, b2, y, y + o.sill);
      add(a, b2, y + o.sill + o.h, y + S);
      if (o.type === "window") add(w.at - 0.03, w.at + 0.03, y + o.sill, y + o.sill + o.h, "pane");
    }
    const L = run === "x" ? HZ : HX, v = run === "x" ? [VOID.z0, VOID.z1] : [VOID.x0, VOID.x1];
    add(-L, L, -0.3, 0);
    add(-L, v[0], S - SL, S);
    add(v[1], L, S - SL, S);
    add(-L, L, 2 * S - SL, 2 * S);
    add(-L, -L + W, DIM.ground - 0.6, -0.3);
    add(L - W, L, DIM.ground - 0.6, -0.3);
    if (run === "x") {
      add(COLUMNS.z + 0.05, COLUMNS.z + 0.45, COLUMNS.height, 9.12);
      add(5.3, COLUMNS.z + 0.8, 9.12, 9.24);
      for (const p of PLATFORMS) add(p.z0, p.z1, -0.3, p.y);
      let y = 0;
      for (let i = 0; i < 21; i++) {
        y = (i + 1) * STAIR.rise;
        const zf = i < 11 ? STAIR.startZ - i * STAIR.tread : STAIR.landingTo - (i - 11) * STAIR.tread;
        add(i === 10 ? STAIR.landingTo : zf - STAIR.tread, zf, 0, y - 0.04, "solid");
      }
    }
    add(-(run === "x" ? ATTIC.z : ATTIC.x) - 0.12, -(run === "x" ? ATTIC.z : ATTIC.x), 2 * S, 2 * S + 1.86);
    add(run === "x" ? ATTIC.z : ATTIC.x, (run === "x" ? ATTIC.z : ATTIC.x) + 0.12, 2 * S, 2 * S + 1.86);
    return out2;
  }
  function zonePath(from, to) {
    const prev = { [from]: null }, queue = [from];
    while (queue.length) {
      const z = queue.shift();
      if (z === to) break;
      for (const n2 of neighbours(z))
        if (!(n2.zone in prev)) {
          prev[n2.zone] = z;
          queue.push(n2.zone);
        }
    }
    if (!(to in prev)) return null;
    const out2 = [];
    for (let z = to; z; z = prev[z]) out2.unshift(z);
    return out2;
  }

  // src/core/rig.js
  var lerp = (a, b2, t) => a + (b2 - a) * t;
  var lerp3 = (a, b2, t) => a.map((v, i) => lerp(v, b2[i], t));
  var ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  var wrap = (a) => {
    a = (a + Math.PI) % (2 * Math.PI);
    return a < 0 ? a + Math.PI : a - Math.PI;
  };
  var angleTo = (a, b2, t) => a + wrap(b2 - a) * t;
  var aim = (from, to) => {
    const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
    return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
  };
  var clamp = (x, a, b2) => Math.min(b2, Math.max(a, x));
  var ORBITS = {
    front: { title: "Главный фасад", target: [0, 3.4, 6], az: 0.36, el: 0.13, dist: 34 },
    garden: { title: "Садовый фасад", target: [0, 3, -8], az: Math.PI - 0.42, el: 0.24, dist: 36 },
    above: { title: "Весь участок", target: [0, 1, 3], az: 0.7, el: 0.72, dist: 72 }
  };
  var LIMIT = { el: [0.02, 1.45], dist: [16, 110], target: 24, pitch: [-1.25, 1.15], fov: [32, 74], zoom: [6, 60] };
  var Rig = class {
    constructor({ reduced: reduced2 = false } = {}) {
      this.mode = "orbit";
      this.reduced = reduced2;
      this.fov = 52;
      this.orbit = { ...ORBITS.front, target: ORBITS.front.target.slice() };
      this.pos = [0, DIM.eye, 0];
      this.yaw = 0;
      this.pitch = 0;
      this.plan = { x: 0, z: 0, size: 24, floor: 0 };
      this.move = null;
      this.fade = 0;
      this.dirty = true;
      this.onArrive = null;
      this.fovLimit = null;
    }
    get busy() {
      return this.move !== null;
    }
    start(m, now2) {
      this.move = { t0: now2, ...m };
      this.dirty = true;
    }
    // ── команды
    toOrbit(name, now2) {
      const to = ORBITS[name];
      if (this.mode !== "orbit")
        return this.cut(now2, () => {
          this.mode = "orbit";
          Object.assign(this.orbit, to, { target: to.target.slice() });
        });
      const from = { ...this.orbit, target: this.orbit.target.slice() };
      if (this.reduced) return this.cut(now2, () => Object.assign(this.orbit, to, { target: to.target.slice() }));
      this.start({ kind: "orbit", dur: 1500, from, to }, now2);
    }
    toPlan(floor, now2) {
      const go = () => {
        this.mode = "plan";
        this.plan = { x: 0, z: 0, size: SECTIONS[floor] ? SECTIONS[floor].size : 24, floor };
      };
      if (this.mode === "plan" && !this.move) {
        const s2 = (f) => typeof f === "string";
        if (s2(floor) || s2(this.plan.floor)) go();
        else this.plan.floor = floor;
        this.dirty = true;
      } else this.cut(now2, go);
    }
    /** Смена пространства через короткое затемнение. */
    cut(now2, apply, done) {
      this.start({ kind: "cut", dur: this.reduced ? 240 : 620, apply, applied: false, done }, now2);
    }
    /** Мгновенный перенос в точку (через затемнение). */
    jump(at, look, now2, done) {
      this.cut(
        now2,
        () => {
          this.mode = "visit";
          this.pos = at.slice();
          Object.assign(this, aim(at, look));
          this.fov = 60;
        },
        done
      );
    }
    /** Проход по следу [[x, y, z], …] (высоты пола) с поворотом к look в конце. */
    walk(track, length, look, now2, done) {
      const eye = track.map((p) => [p[0], p[1] + DIM.eye, p[2]]), end = eye[eye.length - 1];
      if (this.reduced || this.mode !== "visit") return this.jump(end, look, now2, done);
      this.start(
        {
          kind: "walk",
          dur: clamp(length / 1.9, 0.9, 11) * 1e3,
          eye,
          end: aim(end, look),
          free: false,
          yaw0: this.yaw,
          pitch0: this.pitch,
          done
        },
        now2
      );
    }
    turn(look, now2) {
      const a = aim(this.pos, look);
      this.start({ kind: "turn", dur: this.reduced ? 1 : 800, yaw0: this.yaw, pitch0: this.pitch, end: a }, now2);
    }
    /** Плавно перенести глаз в точку, не считаясь с обстановкой: сесть, встать. */
    glide(to, look, now2, done, fov = this.fov) {
      if (this.reduced) return this.jump(to, look, now2, done);
      this.start(
        {
          kind: "glide",
          dur: 1100,
          from: this.pos.slice(),
          to,
          yaw0: this.yaw,
          pitch0: this.pitch,
          end: aim(to, look),
          fov0: this.fov,
          fov1: fov,
          done
        },
        now2
      );
    }
    /** Остановить движение там, где камера сейчас. */
    stop() {
      if (this.move && this.move.kind !== "cut") {
        this.move = null;
        this.dirty = true;
        return true;
      }
      return false;
    }
    // ── жесты: перехватывают управление взглядом, но не ломают переход
    drag(dx, dy) {
      const m = this.move;
      this.dirty = true;
      if (this.mode === "orbit") {
        if (m && m.kind === "orbit") this.move = null;
        this.orbit.az = wrap(this.orbit.az - dx * 5e-3);
        this.orbit.el = clamp(this.orbit.el + dy * 4e-3, ...LIMIT.el);
      } else if (this.mode === "visit") {
        if (m && m.kind === "turn") this.move = null;
        if (m && m.kind === "walk") m.free = true;
        const k = this.fov / 60 * 42e-4;
        this.yaw = wrap(this.yaw + dx * k);
        this.pitch = clamp(this.pitch + dy * k, ...LIMIT.pitch);
      } else this.pan(dx, dy);
    }
    pan(dx, dy) {
      this.dirty = true;
      if (this.mode === "plan") {
        const k = this.plan.size / 700;
        this.plan.x = clamp(this.plan.x - dx * k, -16, 16);
        this.plan.z = clamp(this.plan.z - dy * k, -16, 30);
      } else if (this.mode === "orbit") {
        if (this.move && this.move.kind === "orbit") this.move = null;
        const o = this.orbit, k = o.dist * 13e-4, c = Math.cos(o.az), s2 = Math.sin(o.az);
        o.target = [
          clamp(o.target[0] - (dx * c + dy * s2) * k, -LIMIT.target, LIMIT.target),
          o.target[1],
          clamp(o.target[2] + (dx * s2 - dy * c) * k, -LIMIT.target, LIMIT.target)
        ];
      }
    }
    zoom(f) {
      this.dirty = true;
      if (this.mode === "orbit") {
        if (this.move && this.move.kind === "orbit") this.move = null;
        this.orbit.dist = clamp(this.orbit.dist * f, ...LIMIT.dist);
      } else if (this.mode === "visit") this.fov = clamp(this.fov * f, ...this.fovLimit || LIMIT.fov);
      else this.plan.size = clamp(this.plan.size * f, ...LIMIT.zoom);
    }
    /** Поворот взгляда с клавиатуры на угол. */
    look(dyaw, dpitch) {
      if (this.mode === "visit") {
        if (this.move && this.move.kind === "walk") this.move.free = true;
        else if (this.move && this.move.kind === "turn") this.move = null;
        this.yaw = wrap(this.yaw + dyaw);
        this.pitch = clamp(this.pitch + dpitch, ...LIMIT.pitch);
        this.dirty = true;
      } else this.drag(-dyaw * 200, -dpitch * 200);
    }
    // ── время
    update(now2) {
      const m = this.move;
      if (!m) return;
      this.dirty = true;
      const t = clamp((now2 - m.t0) / m.dur, 0, 1);
      if (m.kind === "orbit") {
        const k = ease(t), o = this.orbit;
        o.az = angleTo(m.from.az, m.to.az, k);
        o.el = lerp(m.from.el, m.to.el, k);
        o.dist = lerp(m.from.dist, m.to.dist, k);
        o.target = lerp3(m.from.target, m.to.target, k);
      } else if (m.kind === "cut") {
        this.fade = t < 0.5 ? t * 2 : 2 - t * 2;
        if (t >= 0.5 && !m.applied) {
          m.applied = true;
          m.apply();
        }
      } else if (m.kind === "glide") {
        const k = ease(t);
        this.pos = lerp3(m.from, m.to, k);
        this.yaw = angleTo(m.yaw0, m.end.yaw, k);
        this.pitch = lerp(m.pitch0, m.end.pitch, k);
        this.fov = lerp(m.fov0, m.fov1, k);
      } else if (m.kind === "turn") {
        const k = ease(t);
        this.yaw = angleTo(m.yaw0, m.end.yaw, k);
        this.pitch = lerp(m.pitch0, m.end.pitch, k);
      } else if (m.kind === "walk") {
        const k = t < 0.15 ? t * t / 0.255 : t > 0.85 ? 1 - (1 - t) ** 2 / 0.255 : (t - 0.075) / 0.85, n2 = m.eye.length - 1, q = clamp(k, 0, 1) * n2, i = Math.min(n2 - 1, Math.floor(q));
        this.pos = n2 > 0 ? lerp3(m.eye[Math.max(0, i)], m.eye[i + 1], q - i) : m.eye[0].slice();
        if (!m.free) {
          const j = Math.min(n2, i + 9), a = m.eye[Math.max(0, i - 2)], b2 = m.eye[j], dir = Math.hypot(b2[0] - a[0], b2[2] - a[2]) > 0.05 ? aim(a, b2) : { yaw: this.yaw, pitch: 0 }, blendIn = clamp(t * m.dur / 700, 0, 1), blendOut = clamp((t * m.dur - (m.dur - 1400)) / 1400, 0, 1);
          m.dirYaw = m.dirYaw === void 0 ? dir.yaw : m.dirYaw + wrap(dir.yaw - m.dirYaw) * 0.12;
          let y = angleTo(m.yaw0, m.dirYaw, ease(blendIn)), p = lerp(m.pitch0, dir.pitch * 0.5, ease(blendIn));
          y = angleTo(y, m.end.yaw, ease(blendOut));
          p = lerp(p, m.end.pitch, ease(blendOut));
          this.yaw = wrap(y);
          this.pitch = p;
        }
      }
      if (t >= 1) {
        this.move = null;
        this.fade = 0;
        if (m.kind === "orbit") Object.assign(this.orbit, m.to, { target: m.to.target.slice() });
        if (m.kind === "cut" && !m.applied) m.apply();
        if (m.done) m.done();
      }
    }
    /** Итог для рендера. */
    pose() {
      if (this.mode === "orbit") {
        const o = this.orbit, c = Math.cos(o.el);
        const pos = [
          o.target[0] + o.dist * c * Math.sin(o.az),
          o.target[1] + o.dist * Math.sin(o.el),
          o.target[2] + o.dist * c * Math.cos(o.az)
        ];
        pos[1] = Math.max(DIM.ground + 0.5, pos[1]);
        return { mode: "orbit", pos, ...aim(pos, o.target), fov: 42 };
      }
      if (this.mode === "plan") return { mode: "plan", ...this.plan };
      return { mode: "visit", pos: this.pos, yaw: this.yaw, pitch: this.pitch, fov: this.fov };
    }
  };

  // src/core/solids.js
  var { halfX: HX2, halfZ: HZ2, ground: G, storey: S2 } = DIM;
  var OPEN_ANGLE = { door: 2.85, french: 1.62 };
  var solid = (id, x, z, hx, hz, y0, y1, ry = 0, extra = {}) => ({
    id,
    x,
    z,
    hx,
    hz,
    y0,
    y1,
    ry,
    c: Math.cos(ry),
    s: Math.sin(ry),
    ...extra
  });
  function wallSolids() {
    const out2 = [];
    for (const w of WALLS) {
      const y = FLOORS[w.floor].y, top2 = y + S2, holes = OPENINGS.filter((o) => o.wall === w.id && o.type !== "window").sort((a, b2) => a.at - b2.at);
      const seg = (a, b2, y0, y1, id) => {
        if (b2 - a < 1e-3) return;
        const m = (a + b2) / 2, h = (b2 - a) / 2;
        out2.push(
          w.axis === "x" ? solid(id, m, w.at, h, w.t / 2, y0, y1, 0, { wall: true }) : solid(id, w.at, m, w.t / 2, h, y0, y1, 0, { wall: true })
        );
      };
      let c = w.from;
      for (const o of holes) {
        seg(c, o.at - o.w / 2, y, top2, w.id);
        seg(o.at - o.w / 2, o.at + o.w / 2, y + (o.leafH || o.h), top2, w.id);
        c = o.at + o.w / 2;
      }
      seg(c, w.to, y, top2, w.id);
    }
    return out2;
  }
  function leafSolids() {
    const out2 = [];
    for (const o of OPENINGS) {
      if (o.type !== "door" && o.type !== "french") continue;
      const w = wallById[o.wall], y = FLOORS[w.floor].y, room = o.main ? "foyer" : w.outer ? o.sides.find(indoor) : o.into, [x0, z0, x1, z1] = zoneById[room].rect;
      const mid = w.axis === "x" ? (z0 + z1) / 2 : (x0 + x1) / 2, sg = Math.sign(mid - w.at), ry = w.axis === "x" ? sg > 0 ? 0 : Math.PI : sg > 0 ? Math.PI / 2 : -Math.PI / 2;
      const pos = w.axis === "x" ? [o.at, w.at] : [w.at, o.at], a = o.w / 2, L = o.w / o.leaves, open = o.main ? 1.62 : OPEN_ANGLE[o.type], tz = w.t / 2 + 0.03, c = Math.cos(ry), s2 = Math.sin(ry);
      for (const q of o.leaves === 2 ? [-1, 1] : [-1]) {
        const an = q < 0 ? -open : open + Math.PI, cx = q * a + Math.cos(an) * L / 2, cz = tz - Math.sin(an) * L / 2;
        out2.push(
          solid(
            "leaf:" + o.id,
            pos[0] + c * cx + s2 * cz,
            pos[1] - s2 * cx + c * cz,
            L / 2,
            0.025,
            y,
            y + (o.leafH || o.h),
            ry + an,
            { leaf: true }
          )
        );
      }
    }
    return out2;
  }
  function itemSolids(items2, floorOf3) {
    return items2.filter((i) => i.solid !== false).map((i) => {
      const y = floorOf3(i.zone) + (i.y || 0);
      return solid(i.id, i.x, i.z, i.w / 2, i.d / 2, y, y + i.h, i.ry || 0, {
        item: true,
        zone: i.zone,
        round: i.round
      });
    });
  }
  function fixedSolids() {
    const V = VOID, y = S2, h = 1, t = 0.06, o = 0.07, out2 = [];
    out2.push(
      solid("rail", V.x0 - o, (V.z0 + V.z1) / 2, t, (V.z1 - V.z0) / 2 + o, y, y + h),
      solid("rail", V.x1 + o, (V.z0 + V.z1) / 2, t, (V.z1 - V.z0) / 2 + o, y, y + h),
      solid("rail", 0, V.z1 + o, V.x1 + o, t, y, y + h)
    );
    for (const q of [-1, 1]) out2.push(solid("rail", q * (V.x1 + 1.2) / 2, V.z0 - o, (V.x1 - 1.2) / 2, t, y, y + h));
    const s2 = STAIR;
    out2.push(
      solid("stair", 0, (s2.startZ + s2.endZ) / 2, s2.halfWidth, (s2.startZ - s2.endZ) / 2, 0, S2 - DIM.slab, 0, {
        stair: true
      })
    );
    for (const q of [-1, 1]) {
      const zf = q * (HZ2 + 1.42);
      out2.push(
        solid("balcony", 0, zf, 2.3, 0.05, S2, S2 + 1),
        solid("balcony", -2.25, q * (HZ2 + 0.72), 0.05, 0.74, S2, S2 + 1),
        solid("balcony", 2.25, q * (HZ2 + 0.72), 0.05, 0.74, S2, S2 + 1)
      );
    }
    {
      const p = SPIRAL, h2 = p.hole + 0.03, y2 = p.y1;
      for (const [x, z, a, b2] of [
        [p.x, p.z - h2, h2, 0.03],
        [p.x, p.z + h2, h2, 0.03],
        [p.x + h2, p.z, 0.03, h2],
        [p.x - h2, p.z - h2 / 2, 0.03, h2 / 2]
      ])
        out2.push(solid("hatch", x, z, a, b2, y2, y2 + 0.95));
    }
    for (const x of COLUMNS.xs) out2.push(solid("column", x, COLUMNS.z, COLUMNS.r * 1.35, COLUMNS.r * 1.35, 0, 7));
    for (const q of [-1, 1]) {
      out2.push(solid("cheek", q * 4.12, 13.3, 0.5, 1, G, 0.05));
      out2.push(solid("balustrade", q * 5.6, PLATFORMS[1].z0 + 0.2, 3.4, 0.17, 0, 1));
      out2.push(solid("balustrade", q * 8.8, -11.1, 0.17, 1.55, 0, 1));
    }
    for (const q of [-1, 1]) out2.push(solid("hedge", q * 26.6, 2.4, 0.5, 42, G, 1));
    out2.push(solid("hedge", 0, -39.6, 27, 0.5, G, 1));
    out2.push(solid("gate", 0, SITE.z1 - 0.4, 27, 0.5, G, 1));
    out2.push(...cellarSolids());
    return out2;
  }
  function grownSolids(piers) {
    const y0 = CELLAR.yBot, y1 = FLOORS[3].ceiling;
    return piers.map((p, i) => solid("cellar-grown-" + i, (p.x0 + p.x1) / 2, p.z, (p.x1 - p.x0) / 2, p.hz, y0, y1));
  }
  function cellarSolids() {
    const c = CELLAR, zone = zoneById.cellar, [x0, z0, x1, z1] = zone.rect, y0 = c.yBot, y1 = FLOORS[3].ceiling, d = c.door, out2 = [];
    out2.push(
      solid(
        "cellar",
        c.x1 + c.wall / 2,
        (c.zTop + c.landing) / 2 - c.wall / 2,
        c.wall / 2,
        (c.zTop - c.landing + c.wall) / 2,
        y0,
        G + 0.95
      )
    );
    out2.push(
      solid("cellar", (c.x0 + c.x1) / 2, c.landing - c.wall / 2, (c.x1 - c.x0) / 2 + 0.1, c.wall / 2, y0, G + 0.95)
    );
    const fx = (HX2 + x1) / 2, fh = (HX2 - x1) / 2;
    out2.push(solid("cellar-door", fx - 0.15, d.z, 0.06, d.w / 2, y0, y0 + d.h, 0, { lid: "cellar-door" }));
    out2.push(
      solid("cellar", fx, (z0 + d.z - d.w / 2) / 2, fh, (d.z - d.w / 2 - z0) / 2, y0, 0),
      solid("cellar", fx, (d.z + d.w / 2 + HZ2) / 2, fh, (HZ2 - d.z - d.w / 2) / 2, y0, 0),
      solid("cellar", fx, d.z, fh, d.w / 2, y0 + d.h, 0)
    );
    out2.push(
      solid("cellar", (x0 + x1) / 2, z1 + 0.15, (x1 - x0) / 2, 0.15, y0, y1),
      solid("cellar", (x0 + x1) / 2, z0 - 0.15, (x1 - x0) / 2, 0.15, y0, y1),
      solid("slab", (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, y1, 0)
    );
    return out2;
  }
  function around(x, z, h) {
    const y0 = 2 * S2 - DIM.slab, y1 = 2 * S2, box = (a, b2, c, d) => solid("slab", (a + c) / 2, (b2 + d) / 2, (c - a) / 2, (d - b2) / 2, y0, y1);
    return [
      box(-HX2, -HZ2, x - h, HZ2),
      box(x + h, -HZ2, HX2, HZ2),
      box(x - h, -HZ2, x + h, z - h),
      box(x - h, z + h, x + h, HZ2)
    ];
  }
  function slabSolids() {
    const V = VOID, y0 = S2 - DIM.slab, y1 = S2, out2 = [
      solid("slab", -(HX2 + V.x1) / 2, 0, (HX2 - V.x1) / 2, HZ2, y0, y1),
      solid("slab", (HX2 + V.x1) / 2, 0, (HX2 - V.x1) / 2, HZ2, y0, y1)
    ];
    out2.push(
      solid("slab", 0, (V.z1 + HZ2) / 2, V.x1, (HZ2 - V.z1) / 2, y0, y1),
      solid("slab", 0, (V.z0 - HZ2) / 2, V.x1, (HZ2 + V.z0) / 2, y0, y1),
      ...around(SPIRAL.x, SPIRAL.z, SPIRAL.hole)
    );
    return out2;
  }
  function planDistance(b2, x, z) {
    const dx = x - b2.x, dz = z - b2.z;
    if (b2.round) return Math.max(0, Math.hypot(dx, dz) - b2.hx);
    const u = Math.abs(b2.c * dx - b2.s * dz) - b2.hx, v = Math.abs(b2.s * dx + b2.c * dz) - b2.hz;
    return Math.hypot(Math.max(0, u), Math.max(0, v));
  }
  function supports(x, z) {
    const out2 = [];
    const st = Math.abs(x) <= STAIR.halfWidth - 0.13 ? stairHeight(z) : null;
    if (st !== null) out2.push(st);
    {
      const [x0, z0, x1, z1] = zoneById.cellar.rect, d = CELLAR.door;
      if (x >= CELLAR.edge && x <= x1 && z >= z0 && z <= z1 || x > x1 && x < CELLAR.x0 + 0.01 && Math.abs(z - d.z) < d.w / 2 - 0.05)
        out2.push(CELLAR.yBot);
      const h = cellarHeight(x, z);
      if (h !== null) out2.push(h);
    }
    if (Math.abs(x) < HX2 && Math.abs(z) < HZ2) {
      if (!(Math.abs(x) < STAIR.halfWidth + 0.02 && z < STAIR.startZ + STAIR.tread && z > STAIR.endZ)) out2.push(0);
      if (!(x > VOID.x0 && x < VOID.x1 && z > VOID.z0 && z < VOID.z1)) {
        const p = spiralAt(x, z);
        if (p.r > SPIRAL.r + 0.06 || p.u >= 290) out2.push(S2);
      }
      {
        const p = spiralAt(x, z), s2 = SPIRAL;
        if (p.r < s2.r + 0.06 && p.u <= s2.turn && p.r >= s2.walk[0] && p.r <= s2.walk[1])
          out2.push(s2.y0 + (s2.y1 - s2.y0) * p.u / s2.turn);
        const top2 = p.box && p.u >= s2.top[0] && p.u <= s2.top[1] && p.r > 0.3, ax = Math.abs(x), az = Math.abs(z);
        if (top2 || !p.box && (ax < ATTIC.x && az < ATTIC.z || z > 0 && z < ATTIC.nicheZ && ATTIC.niches.some((n2) => Math.abs(x - n2) < ATTIC.nicheHalf)))
          out2.push(2 * S2);
      }
      return out2;
    }
    if (Math.abs(x) < 2.3 && Math.abs(z) < HZ2 + 1.5) out2.push(S2);
    for (const p of PLATFORMS)
      if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) {
        out2.push(p.y);
        return out2;
      }
    for (const s2 of STEPS) {
      const t = (z - s2.zTop) * s2.dir, L = s2.risers * s2.tread;
      if (x >= s2.x0 && x <= s2.x1 && t >= 0 && t <= L) {
        out2.push(s2.yTop + (G - s2.yTop) * t / L);
        return out2;
      }
    }
    if (PITS.some((p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1)) return out2;
    if (x > SITE.x0 && x < SITE.x1 && z > SITE.z0 && z < SITE.z1) out2.push(G);
    return out2;
  }

  // src/core/walk.js
  var STEP = 0.2;
  var RISE = 0.3;
  var Walker = class {
    constructor(solids) {
      this.solids = solids;
      this.lids = () => true;
      this.cell = 2;
      this.map = /* @__PURE__ */ new Map();
      this.extra = [];
      for (const b2 of solids) this.put(b2);
    }
    /** Добавочные препятствия, которые меняются по ходу (столбы выросших рядов подвала): прежние снимаются. */
    setExtra(list) {
      for (const b2 of this.extra)
        for (const v of this.map.values()) {
          const i = v.indexOf(b2);
          if (i >= 0) v.splice(i, 1);
        }
      this.extra = list;
      for (const b2 of list) this.put(b2);
    }
    put(b2) {
      {
        const r = Math.hypot(b2.hx, b2.hz) + DIM.radius;
        const ex = Math.min(r, Math.abs(b2.c) * b2.hx + Math.abs(b2.s) * b2.hz + DIM.radius + 0.05), ez = Math.min(r, Math.abs(b2.s) * b2.hx + Math.abs(b2.c) * b2.hz + DIM.radius + 0.05);
        for (let i = Math.floor((b2.x - ex) / this.cell); i <= Math.floor((b2.x + ex) / this.cell); i++)
          for (let j = Math.floor((b2.z - ez) / this.cell); j <= Math.floor((b2.z + ez) / this.cell); j++) {
            const k = i + "," + j;
            if (!this.map.has(k)) this.map.set(k, []);
            this.map.get(k).push(b2);
          }
      }
    }
    near(x, z) {
      return this.map.get(Math.floor(x / this.cell) + "," + Math.floor(z / this.cell)) || [];
    }
    /** Что мешает капсуле стоять здесь (или null). */
    blocker(x, y, z, r = DIM.radius) {
      for (const b2 of this.near(x, z)) {
        if (b2.lid && this.lids && this.lids(b2.lid)) continue;
        if (b2.y1 <= y + 0.12 || b2.y0 >= y + DIM.head) continue;
        if (b2.stair && y > 4e-3) continue;
        if (b2.id === "slab" && b2.y1 <= y + 0.4) continue;
        if (planDistance(b2, x, z) < r) return b2;
      }
      return null;
    }
    /** Высота опоры, ближайшая к y и достижимая шагом. */
    floor(x, z, y, reach = RISE) {
      let best = null;
      for (const h of supports(x, z))
        if (Math.abs(h - y) <= reach && (best === null || Math.abs(h - y) < Math.abs(best - y))) best = h;
      return best;
    }
    clear(a, b2) {
      const L = Math.hypot(b2[0] - a[0], b2[2] - a[2]), n2 = Math.max(1, Math.ceil(L / 0.08));
      let y = a[1];
      for (let i = 1; i <= n2; i++) {
        const x = a[0] + (b2[0] - a[0]) * i / n2, z = a[2] + (b2[2] - a[2]) * i / n2, h = this.floor(x, z, y, 0.1);
        if (h === null || this.blocker(x, h, z)) return false;
        y = h;
      }
      return Math.abs(y - b2[1]) < 0.05;
    }
    /** Путь [[x, y, z], …] или null. */
    path(from, to, limit = 9e4) {
      const q = (v) => Math.round(v / STEP), key = (i, j, y) => i + "," + j + "," + Math.round(y / 0.9);
      const start3 = { i: q(from[0]), j: q(from[2]), y: from[1], g: 0, p: null }, heap = [], seen = /* @__PURE__ */ new Map();
      const H3 = (i, j, y) => Math.hypot(i * STEP - to[0], j * STEP - to[2]) + Math.abs(y - to[1]) * 1.2;
      const push = (n2) => {
        heap.push(n2);
        let k = heap.length - 1;
        while (k) {
          const u = k - 1 >> 1;
          if (heap[u].f <= heap[k].f) break;
          [heap[u], heap[k]] = [heap[k], heap[u]];
          k = u;
        }
      };
      const pop = () => {
        const t = heap[0], e = heap.pop();
        if (heap.length) {
          heap[0] = e;
          let k = 0;
          for (; ; ) {
            let m = k;
            for (const c of [2 * k + 1, 2 * k + 2]) if (c < heap.length && heap[c].f < heap[m].f) m = c;
            if (m === k) break;
            [heap[m], heap[k]] = [heap[k], heap[m]];
            k = m;
          }
        }
        return t;
      };
      start3.f = H3(start3.i, start3.j, start3.y);
      push(start3);
      seen.set(key(start3.i, start3.j, start3.y), 0);
      let end = null, count2 = 0;
      while (heap.length && count2++ < limit) {
        const n2 = pop();
        if (n2.dead) continue;
        if (Math.hypot(n2.i * STEP - to[0], n2.j * STEP - to[2]) < STEP * 0.9 && Math.abs(n2.y - to[1]) < 0.3) {
          end = n2;
          break;
        }
        for (let a = -1; a <= 1; a++)
          for (let b2 = -1; b2 <= 1; b2++) {
            if (!a && !b2) continue;
            const i = n2.i + a, j = n2.j + b2, x = i * STEP, z = j * STEP, h = this.floor(x, z, n2.y);
            if (h === null) continue;
            const hit = this.blocker(x, h, z);
            if (hit) continue;
            const tight = this.blocker(x, h, z, DIM.radius + 0.22) ? 0.5 : 0, g2 = n2.g + Math.hypot(a, b2) * STEP * (1 + tight), k = key(i, j, h);
            if (seen.has(k) && seen.get(k) <= g2 + 1e-9) continue;
            seen.set(k, g2);
            push({ i, j, y: h, g: g2, f: g2 + H3(i, j, h), p: n2 });
          }
      }
      if (!end) return null;
      let raw = [];
      for (let n2 = end; n2; n2 = n2.p) raw.unshift([n2.i * STEP, n2.y, n2.j * STEP]);
      raw[0] = from.slice();
      raw.push(to.slice());
      const out2 = [raw[0]];
      for (let i = 0; i < raw.length - 1; ) {
        let k = raw.length - 1;
        while (k > i + 1 && !this.clear(raw[i], raw[k])) k--;
        out2.push(raw[k]);
        i = k;
      }
      let r = out2;
      for (let pass = 0; pass < 3; pass++) {
        const s2 = [r[0]];
        for (let i = 0; i + 1 < r.length; i++) {
          const A = r[i], B3 = r[i + 1], L = Math.hypot(B3[0] - A[0], B3[2] - A[2]), k = Math.min(0.25, 0.45 / Math.max(L, 0.01)), m = (t) => {
            const x = A[0] + (B3[0] - A[0]) * t, z = A[2] + (B3[2] - A[2]) * t, y = A[1] + (B3[1] - A[1]) * t;
            return [x, this.floor(x, z, y, 0.9) ?? y, z];
          };
          if (i > 0) s2.push(m(k));
          if (i + 2 < r.length) s2.push(m(1 - k));
        }
        s2.push(r[r.length - 1]);
        r = s2;
      }
      return r;
    }
  };
  function stroll(walker2, x0, z0, foot3, dx, dz) {
    const near = walker2.floor(x0, z0, foot3, 0.6) ?? foot3, stuck = walker2.blocker(x0, near, z0), L = Math.hypot(dx, dz);
    if (L < 1e-5) return null;
    for (const a of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.35, -1.35]) {
      const c = Math.cos(a), s2 = Math.sin(a), x = x0 + (dx * c - dz * s2) * c, z = z0 + (dz * c + dx * s2) * c, h = walker2.floor(x, z, near, 0.3);
      if (h === null || !stuck && walker2.blocker(x, h, z)) continue;
      return { x, z, foot: h };
    }
    return null;
  }
  function spiralStep(x, z, foot3, dx, dz) {
    const p = spiralAt(x, z), s2 = SPIRAL;
    if (p.u < 1 || p.u > s2.turn - 1 || p.r < s2.walk[0] - 0.05 || p.r > s2.walk[1] + 0.05 || Math.abs(foot3 - s2.y0 - (s2.y1 - s2.y0) * p.u / s2.turn) > 0.35)
      return null;
    const a = (s2.from - p.u) * Math.PI / 180, tx = Math.sin(a), tz = -Math.cos(a), along = dx * tx + dz * tz, r = p.r + (0.74 - p.r) * 0.06, u = p.u + along / r * 180 / Math.PI, b2 = (s2.from - u) * Math.PI / 180;
    return {
      x: s2.x + Math.cos(b2) * r,
      z: s2.z + Math.sin(b2) * r,
      foot: s2.y0 + (s2.y1 - s2.y0) * Math.min(1, Math.max(0, u / s2.turn)),
      turn: (u - p.u) * Math.PI / 180
    };
  }
  function rayBox(b2, o, d, pad = 0.03) {
    const lo = [-b2.hx - pad, b2.y0, -b2.hz - pad], hi = [b2.hx + pad, b2.y1, b2.hz + pad], x = o[0] - b2.x, z = o[2] - b2.z, O = [b2.c * x - b2.s * z, o[1], b2.s * x + b2.c * z], D3 = [b2.c * d[0] - b2.s * d[2], d[1], b2.s * d[0] + b2.c * d[2]];
    let a = 0, e = 1e9;
    for (let k = 0; k < 3; k++) {
      if (Math.abs(D3[k]) < 1e-9) {
        if (O[k] < lo[k] || O[k] > hi[k]) return null;
        continue;
      }
      const u = (lo[k] - O[k]) / D3[k], v = (hi[k] - O[k]) / D3[k];
      a = Math.max(a, Math.min(u, v));
      e = Math.min(e, Math.max(u, v));
    }
    return a <= e ? a : null;
  }
  function groundHit(o, d, far = 18) {
    if (d[1] > -0.02) return null;
    let y0 = o[1];
    for (let t = 0.2; t < far; t += 0.05) {
      const x = o[0] + d[0] * t, y = o[1] + d[1] * t, z = o[2] + d[2] * t;
      for (const h of supports(x, z)) if (y0 + 0.08 > h && y <= h) return { at: [x, h, z], t };
      y0 = y;
    }
    return null;
  }
  function sampleTrack(walker2, pts, ds = 0.1) {
    const out2 = [pts[0].slice()];
    let y = pts[0][1], len2 = 0;
    for (let i = 1; i < pts.length; i++) {
      const A = pts[i - 1], B3 = pts[i], L = Math.hypot(B3[0] - A[0], B3[2] - A[2]), n2 = Math.max(1, Math.round(L / ds));
      for (let k = 1; k <= n2; k++) {
        const x = A[0] + (B3[0] - A[0]) * k / n2, z = A[2] + (B3[2] - A[2]) * k / n2;
        y = walker2.floor(x, z, y, 0.45) ?? y;
        out2.push([x, y, z]);
      }
      len2 += L;
    }
    for (let pass = 0; pass < 2; pass++) {
      const h = out2.map((p) => p[1]);
      for (let i = 1; i < out2.length - 1; i++) {
        let s2 = 0, c = 0;
        for (let k = Math.max(0, i - 2); k <= Math.min(out2.length - 1, i + 2); k++) {
          s2 += h[k];
          c++;
        }
        out2[i][1] = s2 / c;
      }
    }
    return { points: out2, length: len2 };
  }

  // src/build/parts-moving.js
  var MOVING = /* @__PURE__ */ new Map();
  function part(M2, def, fn) {
    MOVING.set(def.id, def);
    const l = M2.layer;
    M2.layer = "part:" + def.id;
    fn();
    M2.layer = l;
  }

  // src/build/mesher.js
  var IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  var mul = (a, b2) => {
    const r = new Array(12);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 4; j++)
        r[i * 4 + j] = a[i * 4] * b2[j] + a[i * 4 + 1] * b2[4 + j] + a[i * 4 + 2] * b2[8 + j] + (j === 3 ? a[i * 4 + 3] : 0);
    return r;
  };
  var sub = (a, b2) => [a[0] - b2[0], a[1] - b2[1], a[2] - b2[2]];
  var cross = (a, b2) => [a[1] * b2[2] - a[2] * b2[1], a[2] * b2[0] - a[0] * b2[2], a[0] * b2[1] - a[1] * b2[0]];
  var norm = (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
  var len = (a) => Math.hypot(a[0], a[1], a[2]);
  function seeded(seed) {
    let s2 = seed >>> 0;
    return () => {
      s2 = s2 + 1831565813 >>> 0;
      let t = Math.imul(s2 ^ s2 >>> 15, 1 | s2);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var Mesher = class {
    constructor() {
      this.batches = /* @__PURE__ */ new Map();
      this.m = IDENT;
      this.zone = "house";
      this.layer = "shell";
      this.matId = "plaster";
      this.tess = 0.28;
    }
    in(zone, layer, fn) {
      const z = this.zone, l = this.layer;
      this.zone = zone;
      this.layer = layer;
      fn();
      this.zone = z;
      this.layer = l;
      return this;
    }
    mat(id) {
      this.matId = id;
      return this;
    }
    /** Сдвиг, поворот вокруг Y и необязательный масштаб для вложенных построений. */
    at(x, y, z, ry, fn, sc = 1) {
      const c = Math.cos(ry) * sc, s2 = Math.sin(ry) * sc, keep = this.m;
      this.m = mul(keep, [c, 0, s2, x, 0, sc, 0, y, -s2, 0, c, z]);
      fn();
      this.m = keep;
      return this;
    }
    /** Наклон вокруг X (axis = 0) или Z (axis = 2). */
    tilt(axis, a, fn) {
      const c = Math.cos(a), s2 = Math.sin(a), keep = this.m;
      this.m = mul(keep, axis === 0 ? [1, 0, 0, 0, 0, c, -s2, 0, 0, s2, c, 0] : [c, -s2, 0, 0, s2, c, 0, 0, 0, 0, 1, 0]);
      fn();
      this.m = keep;
      return this;
    }
    batch() {
      const key = this.zone + "|" + this.layer + "|" + this.matId;
      let b2 = this.batches.get(key);
      if (!b2)
        this.batches.set(
          key,
          b2 = { key, zone: this.zone, layer: this.layer, mat: this.matId, pos: [], nor: [], uv: [], idx: [] }
        );
      return b2;
    }
    v(b2, p, n2, u, w) {
      const m = this.m, i = b2.pos.length / 3;
      b2.pos.push(
        m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3],
        m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7],
        m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]
      );
      const q = norm([
        m[0] * n2[0] + m[1] * n2[1] + m[2] * n2[2],
        m[4] * n2[0] + m[5] * n2[1] + m[6] * n2[2],
        m[8] * n2[0] + m[9] * n2[1] + m[10] * n2[2]
      ]);
      b2.nor.push(q[0], q[1], q[2]);
      b2.uv.push(u, w);
      return i;
    }
    /** Плоская сетка: o + u·us[i] + v·vs[j]; skip(i, j) пропускает ячейку. Лицо — по u × v. */
    grid(o, u, v, us, vs, skip = null, uv0 = [0, 0]) {
      const b2 = this.batch(), n2 = norm(cross(u, v)), id = new Int32Array(us.length * vs.length).fill(-1);
      const at = (i, j) => {
        const k = j * us.length + i;
        if (id[k] >= 0) return id[k];
        const a = us[i], c = vs[j];
        return id[k] = this.v(
          b2,
          [o[0] + u[0] * a + v[0] * c, o[1] + u[1] * a + v[1] * c, o[2] + u[2] * a + v[2] * c],
          n2,
          a + uv0[0],
          c + uv0[1]
        );
      };
      for (let j = 0; j + 1 < vs.length; j++)
        for (let i = 0; i + 1 < us.length; i++) {
          if (skip && skip((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2)) continue;
          const A = at(i, j), B3 = at(i + 1, j), C2 = at(i + 1, j + 1), D3 = at(i, j + 1);
          if (i + j & 1) b2.idx.push(A, B3, C2, A, C2, D3);
          else b2.idx.push(A, B3, D3, B3, C2, D3);
        }
      return this;
    }
    /** Деления отрезка не длиннее step, обязательно проходящие через точки breaks. */
    cuts(a, b2, breaks = [], step3 = this.tess) {
      const pts = [a, ...breaks.filter((x) => x > a + 1e-4 && x < b2 - 1e-4).sort((x, y) => x - y), b2], out2 = [a];
      for (let i = 1; i < pts.length; i++) {
        if (pts[i] - pts[i - 1] < 1e-5) continue;
        const n2 = Math.max(1, Math.ceil((pts[i] - pts[i - 1]) / step3 - 1e-6));
        for (let k = 1; k <= n2; k++) out2.push(pts[i - 1] + (pts[i] - pts[i - 1]) * k / n2);
      }
      return out2;
    }
    /** Четырёхугольник по углам (обход против часовой стрелки с лица). */
    quad(a, b2, c, d, step3 = this.tess) {
      const U = sub(b2, a), V = sub(d, a), lu = len(U), lv = len(V);
      if (lu < 1e-5 || lv < 1e-5) return this;
      const W22 = sub(c, a), flat3 = Math.abs(W22[0] - U[0] - V[0]) + Math.abs(W22[1] - U[1] - V[1]) + Math.abs(W22[2] - U[2] - V[2]) < 1e-5;
      if (flat3) return this.grid(a, norm(U), norm(V), this.cuts(0, lu, [], step3), this.cuts(0, lv, [], step3));
      const bt = this.batch(), nu = Math.max(1, Math.ceil(Math.max(lu, len(sub(c, d))) / step3)), nv = Math.max(1, Math.ceil(Math.max(lv, len(sub(c, b2))) / step3));
      const n2 = norm(cross(sub(c, a), sub(d, b2))), base3 = bt.pos.length / 3;
      for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) {
          const s2 = i / nu, t = j / nv, p = [0, 1, 2].map((k) => (a[k] * (1 - s2) + b2[k] * s2) * (1 - t) + (d[k] * (1 - s2) + c[k] * s2) * t);
          this.v(bt, p, n2, s2 * lu, t * lv);
        }
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
          const k = base3 + j * (nu + 1) + i;
          bt.idx.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1);
        }
      return this;
    }
    /** Четырёхугольник с заданными текстурными координатами вершин. */
    /** Оконное стекло: две грани, развёртка в долях переплёта — nx × ny стёкол, каждое от 0 до 1. */
    pane(w, h, d, x, y, z, nx = 1, ny = 1) {
      const x0 = x - w / 2, x1 = x + w / 2, y1 = y + h, f = z + d / 2, k = z - d / 2;
      this.quadUV(
        [x0, y, f],
        [x1, y, f],
        [x1, y1, f],
        [x0, y1, f],
        [[0, 0], [nx, 0], [nx, ny], [0, ny]]
      );
      return this.quadUV(
        [x1, y, k],
        [x0, y, k],
        [x0, y1, k],
        [x1, y1, k],
        [[nx, 0], [0, 0], [0, ny], [nx, ny]]
      );
    }
    quadUV(a, b2, c, d, uv) {
      const bt = this.batch(), n2 = norm(cross(sub(b2, a), sub(d, a))), i = [a, b2, c, d].map((p, k) => this.v(bt, p, n2, ...uv[k]));
      bt.idx.push(i[0], i[1], i[2], i[0], i[2], i[3]);
      return this;
    }
    tri(a, b2, c) {
      const bt = this.batch(), n2 = norm(cross(sub(b2, a), sub(c, a))), U = norm(sub(b2, a)), V = cross(n2, U);
      const f = (p) => {
        const d = sub(p, a);
        return [d[0] * U[0] + d[1] * U[1] + d[2] * U[2], d[0] * V[0] + d[1] * V[1] + d[2] * V[2]];
      };
      bt.idx.push(...[a, b2, c].map((p) => this.v(bt, p, n2, ...f(p))));
      return this;
    }
    /** Короб: центр по X и Z, низ на y. faces — строка из l r b t k f (лево, право, низ, верх, зад, перед). */
    box(w, h, d, x = 0, y = 0, z = 0, faces = "lrbtkf", step3 = this.tess) {
      const x0 = x - w / 2, x1 = x + w / 2, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2;
      const X = this.cuts(0, w, [], step3), Y = this.cuts(0, h, [], step3), Z2 = this.cuts(0, d, [], step3);
      if (faces.includes("f")) this.grid([x0, y, z1], [1, 0, 0], [0, 1, 0], X, Y);
      if (faces.includes("k")) this.grid([x1, y, z0], [-1, 0, 0], [0, 1, 0], X, Y);
      if (faces.includes("r")) this.grid([x1, y, z1], [0, 0, -1], [0, 1, 0], Z2, Y);
      if (faces.includes("l")) this.grid([x0, y, z0], [0, 0, 1], [0, 1, 0], Z2, Y);
      if (faces.includes("t")) this.grid([x0, y1, z1], [1, 0, 0], [0, 0, -1], X, Z2);
      if (faces.includes("b")) this.grid([x0, y, z0], [1, 0, 0], [0, 0, 1], X, Z2);
      return this;
    }
    /** Тело вращения: profile = [[r, y], …] снизу вверх; изломы круче 35° дают кромку. */
    lathe(profile, seg, x = 0, y = 0, z = 0, a0 = 0, a1 = Math.PI * 2) {
      const b2 = this.batch(), rows = [];
      for (let i = 0; i + 1 < profile.length; i++) {
        const [r0, y0] = profile[i], [r1, y1] = profile[i + 1], d = Math.hypot(r1 - r0, y1 - y0);
        if (d < 1e-6) continue;
        const n2 = [(y1 - y0) / d, (r0 - r1) / d], last2 = rows[rows.length - 1];
        if (last2 && last2.n[0] * n2[0] + last2.n[1] * n2[1] > 0.82) {
          last2.end = norm([last2.n[0] + n2[0], last2.n[1] + n2[1], 0]);
          rows.push({ r0, y0, r1, y1, n: n2, start: last2.end });
        } else rows.push({ r0, y0, r1, y1, n: n2 });
      }
      let run = 0;
      for (const q of rows) {
        const s2 = q.start || q.n, e = q.end || q.n, L = Math.hypot(q.r1 - q.r0, q.y1 - q.y0), base3 = b2.pos.length / 3, rm = Math.max(q.r0, q.r1);
        for (let i = 0; i <= seg; i++) {
          const a = a0 + (a1 - a0) * i / seg, c = Math.sin(a), k = Math.cos(a);
          this.v(b2, [x + q.r0 * c, y + q.y0, z + q.r0 * k], [s2[0] * c, s2[1], s2[0] * k], (a - a0) * rm, run);
          this.v(b2, [x + q.r1 * c, y + q.y1, z + q.r1 * k], [e[0] * c, e[1], e[0] * k], (a - a0) * rm, run + L);
        }
        for (let i = 0; i < seg; i++) {
          const k = base3 + i * 2;
          if (q.r0 > 1e-6) b2.idx.push(k, k + 2, k + 1);
          if (q.r1 > 1e-6) b2.idx.push(k + 2, k + 3, k + 1);
        }
        run += L;
      }
      return this;
    }
    cyl(r0, r1, h, seg, x = 0, y = 0, z = 0, caps = true) {
      return this.lathe(
        caps ? [[0, 0], [r0, 0], [r1, h], [0, h]] : [[r0, 0], [r1, h]],
        seg,
        x,
        y,
        z
      );
    }
    ball(r, seg, x = 0, y = 0, z = 0, sy = 1) {
      const p = [], n2 = Math.max(4, seg >> 1);
      for (let i = 0; i <= n2; i++) {
        const a = -Math.PI / 2 + Math.PI * i / n2;
        p.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r * sy]);
      }
      return this.lathe(p, seg, x, y, z);
    }
    /** Труба вдоль ломаной. */
    tube(pts, r, seg = 8, closed = false) {
      const b2 = this.batch(), base3 = b2.pos.length / 3, n2 = pts.length;
      let up = [0, 1, 0], run = 0;
      for (let i = 0; i < n2; i++) {
        const p = pts[i], a = pts[closed ? (i - 1 + n2) % n2 : Math.max(0, i - 1)], c = pts[closed ? (i + 1) % n2 : Math.min(n2 - 1, i + 1)], t = norm(sub(c, a));
        if (Math.abs(t[0] * up[0] + t[1] * up[1] + t[2] * up[2]) > 0.98)
          up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
        const s2 = norm(cross(t, up)), w = cross(s2, t);
        up = w;
        if (i) run += len(sub(p, pts[i - 1]));
        const rr = Array.isArray(r) ? r[i] : r;
        for (let k = 0; k <= seg; k++) {
          const q = 2 * Math.PI * k / seg, d = [0, 1, 2].map((j) => s2[j] * Math.cos(q) + w[j] * Math.sin(q));
          this.v(
            b2,
            [0, 1, 2].map((j) => p[j] + d[j] * rr),
            d,
            run,
            q * rr
          );
        }
      }
      const rows = closed ? n2 : n2 - 1;
      for (let i = 0; i < rows; i++)
        for (let k = 0; k < seg; k++) {
          const A = base3 + i * (seg + 1) + k, B3 = base3 + (i + 1) % n2 * (seg + 1) + k;
          b2.idx.push(A, B3, A + 1, B3, B3 + 1, A + 1);
        }
      return this;
    }
    /** Профиль [[вынос, высота], …] вдоль ломаной в плане [[x, z], …]; вынос — вправо по ходу. Углы на ус. */
    molding(profile, path, y, closed = false, step3 = 0.6) {
      const b2 = this.batch(), n2 = path.length, dir = [];
      for (let i = 0; i < (closed ? n2 : n2 - 1); i++) {
        const a = path[i], c = path[(i + 1) % n2], l = Math.hypot(c[0] - a[0], c[1] - a[1]);
        dir.push([(c[0] - a[0]) / l, (c[1] - a[1]) / l, l]);
      }
      const right = (d) => [-d[1], d[0]];
      const miter = (i) => {
        const p = closed ? dir[(i - 1 + dir.length) % dir.length] : dir[Math.max(0, i - 1)], q = closed ? dir[i % dir.length] : dir[Math.min(dir.length - 1, i)];
        const a = right(p), c = right(q), s2 = [a[0] + c[0], a[1] + c[1]], k = 2 / (s2[0] * s2[0] + s2[1] * s2[1]);
        return [s2[0] * k, s2[1] * k];
      };
      for (let i = 0; i < dir.length; i++) {
        const A = path[i], B3 = path[(i + 1) % n2], mA = miter(i), mB = miter(i + 1), d = dir[i], r = right(d), cut2 = this.cuts(0, 1, [], step3 / d[2]);
        let run = 0;
        for (let k = 0; k + 1 < profile.length; k++) {
          const [o0, h0] = profile[k], [o1, h1] = profile[k + 1], L = Math.hypot(o1 - o0, h1 - h0);
          if (L < 1e-6) continue;
          const nn = [(h1 - h0) / L, (o0 - o1) / L], N2 = [r[0] * nn[0], nn[1], r[1] * nn[0]], base3 = b2.pos.length / 3;
          for (const t of cut2)
            for (const [o, h, w] of [[o0, h0, 0], [o1, h1, L]]) {
              const ax = A[0] + mA[0] * o, az = A[1] + mA[1] * o, bx = B3[0] + mB[0] * o, bz = B3[1] + mB[1] * o;
              this.v(b2, [ax + (bx - ax) * t, y + h, az + (bz - az) * t], N2, t * d[2], run + w);
            }
          for (let j = 0; j + 1 < cut2.length; j++) {
            const q = base3 + j * 2;
            b2.idx.push(q, q + 2, q + 1, q + 2, q + 3, q + 1);
          }
          run += L;
        }
      }
      return this;
    }
    /** Мягкий короб со скруглёнными рёбрами; puff — выпуклость верхней грани (подушки). */
    rbox(w, h, d, r, x = 0, y = 0, z = 0, puff = 0, seg = 3) {
      r = Math.min(r, w / 2, h / 2, d / 2);
      const b2 = this.batch(), hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, cy = y + h / 2;
      const face = (ax, ay, az, U, V) => {
        const axis = (L) => {
          const o = [], e = L.h, m = Math.max(1, Math.ceil(2 * e / Math.max(0.22, e / 30)));
          for (let i = 0; i <= seg; i++) o.push([-e, -Math.PI / 4 + Math.PI / 4 * i / seg]);
          for (let i = 1; i < m; i++) o.push([-e + 2 * e * i / m, 0]);
          for (let i = 0; i <= seg; i++) o.push([e, Math.PI / 4 * i / seg]);
          return o;
        };
        const us = axis(U), vs = axis(V), base3 = b2.pos.length / 3;
        for (const [vo, va] of vs)
          for (const [uo, ua] of us) {
            const tu = Math.tan(ua), tv = Math.tan(va), N2 = norm([ax + U.d[0] * tu + V.d[0] * tv, ay + U.d[1] * tu + V.d[1] * tv, az + U.d[2] * tu + V.d[2] * tv]);
            const p = [
              ax * hx + U.d[0] * uo + V.d[0] * vo + N2[0] * r,
              ay * hy + U.d[1] * uo + V.d[1] * vo + N2[1] * r,
              az * hz + U.d[2] * uo + V.d[2] * vo + N2[2] * r
            ];
            if (puff && p[1] > 0) {
              const q = (1 - (p[0] / (w / 2)) ** 2) * (1 - (p[2] / (d / 2)) ** 2);
              p[1] += puff * Math.max(0, q);
            }
            this.v(
              b2,
              [x + p[0], cy + p[1], z + p[2]],
              N2,
              U.d[0] * p[0] + U.d[1] * p[1] + U.d[2] * p[2],
              V.d[0] * p[0] + V.d[1] * p[1] + V.d[2] * p[2]
            );
          }
        const n2 = us.length;
        for (let j = 0; j + 1 < vs.length; j++)
          for (let i = 0; i + 1 < n2; i++) {
            const k = base3 + j * n2 + i;
            b2.idx.push(k, k + 1, k + n2 + 1, k, k + n2 + 1, k + n2);
          }
      };
      const X = { d: [1, 0, 0], h: hx }, Y = { d: [0, 1, 0], h: hy }, Z2 = { d: [0, 0, 1], h: hz }, nX = { d: [-1, 0, 0], h: hx }, nZ = { d: [0, 0, -1], h: hz };
      face(0, 0, 1, X, Y);
      face(0, 0, -1, nX, Y);
      face(1, 0, 0, nZ, Y);
      face(-1, 0, 0, Z2, Y);
      face(0, 1, 0, X, nZ);
      face(0, -1, 0, X, Z2);
      return this;
    }
    /** Произвольная поверхность f(s, t) → [x, y, z], s, t ∈ [0, 1]; нормали по разностям. */
    surface(f, nu, nv, uvw = 1, uvh = 1) {
      const b2 = this.batch(), base3 = b2.pos.length / 3, e = 1e-3;
      for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) {
          const s2 = i / nu, t = j / nv, p = f(s2, t), at = (s3, t2) => cross(sub(f(s3 + e, t2), f(s3 - e, t2)), sub(f(s3, t2 + e), f(s3, t2 - e)));
          let c = at(s2, t);
          if (Math.hypot(...c) < 1e-13) c = at(s2 + (0.5 - s2) * 0.04, t + (0.5 - t) * 0.04);
          this.v(b2, p, norm(c), s2 * uvw, t * uvh);
        }
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
          const k = base3 + j * (nu + 1) + i;
          b2.idx.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1);
        }
      return this;
    }
    finish() {
      const out2 = [];
      let verts = 0, tris = 0;
      for (const b2 of this.batches.values()) {
        if (!b2.idx.length) continue;
        const q = {
          key: b2.key,
          zone: b2.zone,
          layer: b2.layer,
          mat: b2.mat,
          first: verts,
          pos: new Float32Array(b2.pos),
          nor: new Float32Array(b2.nor),
          uv: new Float32Array(b2.uv),
          idx: new Uint32Array(b2.idx)
        };
        verts += q.pos.length / 3;
        tris += q.idx.length / 3;
        out2.push(q);
      }
      return { batches: out2, verts, tris };
    }
  };

  // src/rooms/cellar.js
  var PI = Math.PI;
  var [X0r, ZS, X1, ZN] = zoneById.cellar.rect;
  var X0 = CELLAR.edge;
  var FY = FLOORS[3].y;
  var H = FLOORS[3].ceiling - FY;
  var D = CELLAR.door;
  var ZC = (ZN + ZS) / 2;
  var AR = 0.25;
  var SPR = 2.5;
  var IMP = 1.6;
  var PIERS = [4.25, 6, 8, 10];
  var PW = 0.25;
  var MARKS = [10.3, 8.9, 7.3, 5.9, 4.75];
  var OPEN = 1.5;
  function vault(M2, za, zb, x0, x1) {
    const half = (zb - za) / 2, rise = H - SPR, R3 = (half * half + rise * rise) / (2 * rise), zc = (za + zb) / 2, yc = H - R3, a = Math.asin(half / R3), arc = 2 * a * R3;
    M2.surface(
      (s2, t) => {
        const q = -a + 2 * a * t;
        return [x0 + (x1 - x0) * s2, yc + R3 * Math.cos(q), zc + R3 * Math.sin(q)];
      },
      Math.ceil((x1 - x0) / 0.3),
      Math.ceil(arc / 0.28),
      x1 - x0,
      arc
    );
    return { R: R3, yc, zc, a };
  }
  var vaultY = (v, z) => v.yc + Math.sqrt(Math.max(0, v.R * v.R - (z - v.zc) ** 2));
  var cellar_default = {
    zone: "cellar",
    hidden: true,
    eye: 1.55,
    text: "Подвал под кухней: два кирпичных свода, у двери — полки с вареньем и ящики яблок. Дальше пол голый, на нём меловые черты с инициалами и годами. За последней — край.",
    items: [
      { id: "cellar-vaults", type: "vaults", x: 0, z: 0, w: 0.1, d: 0.1, h: 0.1, solid: false },
      { id: "cellar-void", type: "void", x: 0, z: 0, w: 0.1, d: 0.1, h: 0.1, solid: false },
      { id: "cellar-door", type: "door", x: 0, z: 0, w: 0.1, d: 0.1, h: 0.1, solid: false },
      ...PIERS.map((x, i) => ({ id: "cellar-pier-" + i, x, z: ZC, w: 0.5, d: 0.5, h: SPR })),
      {
        id: "cellar-shelves",
        title: "Полки с вареньем",
        type: "shelves",
        x: 11,
        z: ZN - 0.22,
        ry: PI,
        w: 1.7,
        d: 0.42,
        h: 2.05
      },
      {
        id: "cellar-apples",
        title: "Ящики с яблоками",
        type: "apples",
        x: 11.45,
        z: -5.85,
        ry: -PI / 2,
        w: 1.25,
        d: 0.55,
        h: 0.62
      },
      { id: "cellar-barrels", title: "Бочки", type: "barrels", x: 10.55, z: ZS + 0.45, w: 1.9, d: 0.75, h: 1 },
      { id: "cellar-chair", title: "Стул у края", type: "chair", x: 4.75, z: -3.1, ry: -PI / 2, w: 0.5, d: 0.5, h: 0.95 },
      { id: "cellar-lantern", title: "Фонарь", type: "lantern", x: 4.85, z: -2.45, w: 0.24, d: 0.24, h: 0.42 },
      {
        id: "cellar-hang",
        title: "Фонарь под сводом",
        type: "hang",
        x: 8.9,
        z: -2.86,
        w: 0.2,
        d: 0.2,
        h: 0.1,
        solid: false
      },
      { id: "cellar-rope", title: "Бухта верёвки", type: "rope", x: 4.6, z: -3.85, w: 0.6, d: 0.6, h: 0.2, solid: false },
      ...MARKS.map((mx, k) => ({
        id: "cellar-mark-" + k,
        type: "mark",
        k,
        mx,
        x: 0,
        z: 0,
        w: 0.1,
        d: 0.1,
        h: 0.01,
        solid: false
      }))
      // координаты мировые: предмет стоит в нуле
    ],
    build: {
      vaults(M2) {
        M2.in("cellar", "shell", () => {
          M2.mat("cellarFloor").grid(
            [X0, 0, ZN],
            [1, 0, 0],
            [0, 0, -1],
            M2.cuts(0, X1 - X0, [], 0.32),
            M2.cuts(0, ZN - ZS, [], 0.32),
            null,
            [-X0, 0]
          );
          M2.mat("rubble").quad([X0, -0.7, ZS], [X0, -0.7, ZN], [X0, 0, ZN], [X0, 0, ZS]);
          const r = /* @__PURE__ */ ((k) => () => {
            k = k * 16807 % 2147483647;
            return k / 2147483647;
          })(7301);
          for (let i = 0; i < 22; i++) {
            const z = ZS + 0.2 + (ZN - ZS - 0.4) * r(), w = 0.12 + 0.25 * r();
            M2.mat(i % 3 ? "cellarFloor" : "rubble").box(
              0.08 + 0.18 * r(),
              0.06 + 0.12 * r(),
              w,
              X0 - 0.05 - 0.08 * r(),
              -0.12 - 0.3 * r(),
              z
            );
          }
          M2.mat("cellarBrick");
          M2.quad([X1, 0, ZN], [X0, 0, ZN], [X0, SPR, ZN], [X1, SPR, ZN], 0.3);
          M2.quad([X0, 0, ZS], [X1, 0, ZS], [X1, SPR, ZS], [X0, SPR, ZS], 0.3);
          M2.at(X1, 0, 0, -PI / 2, () => {
            const us = M2.cuts(ZS, ZN, [D.z - D.w / 2, D.z + D.w / 2], 0.3), vs = M2.cuts(0, SPR, [D.h], 0.3);
            M2.grid([0, 0, 0], [1, 0, 0], [0, 1, 0], us, vs, (u, v) => Math.abs(u - D.z) < D.w / 2 && v < D.h);
          });
          const vN = vault(M2.mat("cellarBrick"), ZC + AR, ZN, X0, X1), vS = vault(M2, ZS, ZC - AR, X0, X1);
          for (const v of [vN, vS]) {
            const za2 = v.zc - v.R * Math.sin(v.a), zb2 = v.zc + v.R * Math.sin(v.a), n2 = 14;
            for (let i = 0; i < n2; i++) {
              const z0 = za2 + (zb2 - za2) * i / n2, z1 = za2 + (zb2 - za2) * (i + 1) / n2;
              M2.quad([X1, SPR, z0], [X1, SPR, z1], [X1, vaultY(v, z1), z1], [X1, vaultY(v, z0), z0], 0.5);
            }
          }
          const T13 = 0.38;
          M2.mat("rubble");
          for (const v of [vN, vS])
            M2.surface(
              (s2, t) => {
                const q = -v.a + 2 * v.a * s2, rr = v.R + T13 * t;
                return [X0, v.yc + rr * Math.cos(q), v.zc + rr * Math.sin(q)];
              },
              12,
              2,
              1,
              1
            );
          M2.quad([X0, 0, ZN + T13], [X0, 0, ZN], [X0, SPR, ZN], [X0, SPR, ZN + T13]);
          M2.quad([X0, 0, ZS], [X0, 0, ZS - T13], [X0, SPR, ZS - T13], [X0, SPR, ZS]);
          const bays = [
            [PIERS[0] + PW, PIERS[1] - PW],
            [PIERS[1] + PW, PIERS[2] - PW],
            [PIERS[2] + PW, PIERS[3] - PW],
            [PIERS[3] + PW, X1 - 0.35]
          ];
          for (const x of PIERS) {
            M2.mat("cellarBrick").box(2 * PW, IMP, 2 * AR, x, 0, ZC, "lrkf");
            M2.mat("limestone").box(2 * PW + 0.12, 0.1, 2 * AR + 0.12, x, IMP, ZC, "lrkfb");
          }
          M2.mat("cellarBrick").box(0.35, IMP, 2 * AR, X1 - 0.175, 0, ZC, "lkf");
          M2.mat("limestone").box(0.41, 0.1, 2 * AR + 0.12, X1 - 0.205, IMP, ZC, "lkfb");
          M2.mat("cellarBrick").box(0.35, SPR - IMP - 0.1, 2 * AR, X1 - 0.175, IMP + 0.1, ZC, "lkf");
          M2.mat("cellarBrick").box(2 * PW, SPR - IMP - 0.1, 2 * AR, PIERS[0], IMP + 0.1, ZC, "lkf");
          for (const [a, b2] of bays) {
            const c = (a + b2) / 2, rr = (b2 - a) / 2, y0 = IMP + 0.1, ay = (x) => y0 + Math.sqrt(Math.max(0, rr * rr - (x - c) ** 2));
            for (const [sz, side] of [[ZC + AR, 1], [ZC - AR, -1]])
              M2.surface(
                (s2, t) => {
                  const x = side > 0 ? a + (b2 - a) * s2 : b2 - (b2 - a) * s2, yA = Math.min(ay(x), SPR);
                  return [x, yA + (SPR - yA) * t, sz];
                },
                12,
                3,
                b2 - a,
                1
              );
            M2.surface(
              (s2, t) => {
                const q = PI * s2, x = c + rr * Math.cos(q);
                return [x, Math.min(SPR, y0 + rr * Math.sin(q)), ZC + AR - 2 * AR * t];
              },
              14,
              2,
              PI * rr,
              2 * AR
            );
          }
          M2.mat("plinth");
          const za = D.z - D.w / 2, zb = D.z + D.w / 2, xo = DIM.halfX;
          M2.quad([xo, 0, zb], [X1, 0, zb], [X1, D.h, zb], [xo, D.h, zb]);
          M2.quad([X1, 0, za], [xo, 0, za], [xo, D.h, za], [X1, D.h, za]);
          M2.quad([X1, D.h, zb], [X1, D.h, za], [xo, D.h, za], [xo, D.h, zb]);
          M2.mat("cellarFloor").quad([X1, 1e-3, zb], [xo, 1e-3, zb], [xo, 1e-3, za], [X1, 1e-3, za]);
          M2.mat("iron").box(0.04, 0.04, 0.22, X1 - 0.11, 2.05, D.z + 0.78);
          M2.tube([[X1 - 0.02, 2, D.z + 0.78], [X1 - 0.22, 2.04, D.z + 0.78]], 0.012, 5);
          lanternBody(M2, X1 - 0.22, 1.78, D.z + 0.78, 0.2);
        });
      },
      // за краем: ящик без восточной грани, изнутри — почти чёрная даль с редкими точками
      void(M2) {
        M2.in("cellar", "void", () => {
          const a = -11.5, b2 = X0 - 2e-3, y0 = -26 - FY, y1 = -0.46 - FY, z0 = -9.2, z1 = 9.2;
          M2.mat("void");
          M2.quad([a, y0, z1], [a, y0, z0], [a, y1, z0], [a, y1, z1], 2);
          M2.quad([b2, y0, z1], [a, y0, z1], [a, y1, z1], [b2, y1, z1], 2);
          M2.quad([a, y0, z0], [b2, y0, z0], [b2, y1, z0], [a, y1, z0], 2);
          M2.quad([a, y0, z1], [b2, y0, z1], [b2, y0, z0], [a, y0, z0], 2);
          M2.quad([a, y1, z0], [b2, y1, z0], [b2, y1, z1], [a, y1, z1], 2);
        });
      },
      door(M2) {
        const hz = D.z + D.w / 2 - 0.02, hx = X1 + 0.06;
        part(
          M2,
          {
            id: "cellar-door:0",
            zone: "cellar",
            kind: "door",
            door: "cellar-door",
            pivot: [hx, FY, hz],
            axis: [0, 1, 0],
            closed: -OPEN
          },
          () => M2.at(hx, 0, hz, OPEN, () => {
            const w = D.w - 0.04, h = D.h - 0.02;
            M2.mat("woodDark");
            for (let i = 0; i < 6; i++) M2.box(0.045, h, w / 6 - 4e-3, 0, 0, -w / 12 - i * w / 6);
            for (const y of [0.3, h - 0.35]) M2.box(0.06, 0.12, w - 0.04, -0.045, y, -w / 2);
            M2.tube([[-0.06, 0.45, -0.05], [-0.06, h - 0.5, -w + 0.08]], 0.02, 5);
            M2.mat("iron");
            for (const y of [0.25, h - 0.3]) M2.box(0.012, 0.04, 0.42, 0.03, y, -0.21);
            M2.cyl(0.03, 0.03, 0.02, 10, 0.04, 1.05, -w + 0.1);
            M2.tube([[0.05, 1.08, -w + 0.1], [0.12, 1, -w + 0.1], [0.05, 0.92, -w + 0.1]], 8e-3, 5);
          })
        );
      },
      shelves(M2, it) {
        const w = it.w, d = it.d;
        M2.mat("oak");
        for (const s2 of [-1, 1]) M2.box(0.04, it.h, d, s2 * (w / 2 - 0.02), 0, 0);
        const ys = [0.12, 0.6, 1.08, 1.56, 2], r = /* @__PURE__ */ ((k) => () => {
          k = k * 48271 % 2147483647;
          return k / 2147483647;
        })(919);
        for (const y of ys) M2.box(w - 0.08, 0.03, d, 0, y, 0);
        const fills = ["velvetRed", "lemon", "bread", "leafRose", "velvetRed", "clothB"];
        for (let row = 0; row < 4; row++)
          for (let i = 0; i < 9; i++) {
            if (r() < 0.12) continue;
            const x = -w / 2 + 0.14 + i * (w - 0.28) / 8, z = (r() - 0.5) * 0.12, y = ys[row] + 0.03, hh = 0.16 + 0.06 * (row % 2), f = fills[Math.floor(r() * fills.length)];
            M2.mat(f).cyl(0.048, 0.048, hh * 0.82, 10, x, y + 4e-3, z);
            M2.mat("glass").cyl(0.055, 0.055, hh, 12, x, y, z);
            M2.mat(r() < 0.5 ? "linen" : "paper").cyl(0.062, 0.062, 0.03, 12, x, y + hh, z);
          }
      },
      apples(M2) {
        const r = /* @__PURE__ */ ((k) => () => {
          k = k * 16807 % 2147483647;
          return k / 2147483647;
        })(311);
        for (const [x, y] of [[-0.32, 0], [0.32, 0], [0, 0.31]])
          M2.at(x, y, 0, 0, () => {
            M2.mat("oak");
            M2.box(0.6, 0.02, 0.5, 0, 0, 0);
            for (const s2 of [-1, 1]) {
              M2.box(0.02, 0.3, 0.5, s2 * 0.29, 0, 0);
              for (const yy of [0.04, 0.17]) M2.box(0.58, 0.08, 0.02, 0, yy, s2 * 0.24);
            }
            for (let i = 0; i < 26; i++)
              M2.mat(r() < 0.7 ? "velvetRed" : "lemon").ball(
                0.04,
                8,
                (r() - 0.5) * 0.48,
                0.24 + r() * 0.05,
                (r() - 0.5) * 0.38
              );
          });
      },
      barrels(M2) {
        for (const x of [-0.5, 0.5])
          M2.at(x, 0, 0, 0, () => {
            M2.mat("woodDark");
            M2.box(0.08, 0.16, 0.7, -0.28, 0, 0);
            M2.box(0.08, 0.16, 0.7, 0.28, 0, 0);
            M2.at(
              0,
              0.48,
              0,
              0,
              () => M2.tilt(0, PI / 2, () => {
                M2.mat("oak").lathe(
                  [[0, -0.42], [0.27, -0.42], [0.31, -0.2], [0.33, 0], [0.31, 0.2], [0.27, 0.42], [0, 0.42]],
                  18
                );
                M2.mat("iron");
                for (const y of [-0.34, -0.1, 0.1, 0.34])
                  M2.cyl(
                    0.31 + 0.02 * (1 - Math.abs(y) * 2),
                    0.31 + 0.02 * (1 - Math.abs(y) * 2),
                    0.03,
                    18,
                    0,
                    y - 0.015,
                    0
                  );
              })
            );
          });
      },
      chair(M2) {
        M2.mat("oak");
        for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]])
          M2.box(0.035, 0.45, 0.035, x, 0, z);
        M2.box(0.46, 0.035, 0.44, 0, 0.45, 0);
        for (const x of [-0.2, 0.2]) M2.box(0.035, 0.48, 0.035, x, 0.48, -0.2);
        for (const y of [0.62, 0.78, 0.92]) M2.box(0.42, 0.05, 0.022, 0, y, -0.2);
        M2.box(0.42, 0.025, 0.025, 0, 0.14, 0.2);
        M2.box(0.42, 0.025, 0.025, 0, 0.14, -0.2);
      },
      lantern(M2) {
        lanternBody(M2, 0, 0, 0, 0.32);
      },
      hang(M2) {
        M2.mat("iron");
        for (let i = 0; i < 9; i++)
          M2.at(0, 2.42 + i * 0.1, 0, i % 2 ? PI / 2 : 0, () => {
            M2.box(0.036, 0.1, 8e-3, 0, 0, 0, "lrkf");
          });
        lanternBody(M2, 0, 2.06, 0, 0.36);
      },
      rope(M2) {
        M2.mat("rope");
        for (let i = 0; i < 6; i++)
          M2.tube(
            Array.from({ length: 24 }, (_, k) => {
              const a = k / 24 * 2 * PI, rr = 0.17 + 0.012 * i + 0.01 * Math.sin(a * 3);
              return [Math.cos(a) * rr, 0.018 + 0.026 * (i % 3) + 4e-3 * Math.sin(a * 2 + i), Math.sin(a) * rr];
            }),
            0.014,
            5,
            true
          );
        M2.tube([[0.2, 0.03, 0], [0.32, 0.02, 0.08], [0.45, 0.015, 0.05], [0.55, 0.015, 0.12]], 0.014, 5);
        M2.mat("linen").ball(0.016, 6, 0.55, 0.016, 0.12);
      },
      mark(M2, it) {
        M2.in("cellar", "shell", () => {
          const x = it.mx, w = 0.42, h = 4e-3;
          M2.mat("chalk" + it.k).quadUV(
            [x - w / 2, h, ZN - 0.1],
            [x + w / 2, h, ZN - 0.1],
            [x + w / 2, h, ZC + AR + 0.15],
            [x - w / 2, h, ZC + AR + 0.15],
            [[0, 1], [0, 0], [1, 0], [1, 1]]
          );
        });
      }
    },
    lamps: [
      { id: "cellar-lamp", pos: [4.85, FY + 0.12, -2.45], color: [1, 0.72, 0.42], power: 3.4, r: 0.06 },
      { id: "cellar-lamp-mid", pos: [8.9, FY + 2.17, -2.86], color: [1, 0.72, 0.42], power: 4.2, r: 0.07 },
      { id: "cellar-lamp-door", pos: [X1 - 0.22, FY + 1.9, D.z + 0.78], color: [1, 0.72, 0.42], power: 4.6, r: 0.07 }
    ],
    views: [
      { id: "cellar", title: "Подвал", at: [10.5, -7.4], look: [4.2, FY + 1, -3.4] },
      { id: "cellar-edge", title: "Край", at: [5.6, -3.3], look: [-2, FY - 1.2, -3.4] }
    ],
    loci: []
  };
  function lanternBody(M2, x, y, z, h) {
    const w = h * 0.42;
    M2.at(x, y, z, 0, () => {
      M2.mat("iron").box(w + 0.02, 0.02, w + 0.02, 0, 0, 0);
      M2.box(w + 0.02, 0.02, w + 0.02, 0, h * 0.74, 0);
      M2.cyl(w * 0.5, 0.01, h * 0.18, 4, 0, h * 0.76, 0);
      M2.tube([[0, h * 0.94, 0], [0, h * 1.02, 0]], 6e-3, 4);
      for (const [a, b2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
        M2.box(0.012, h * 0.74, 0.012, a * w / 2, 0, b2 * w / 2, "lrkf");
      M2.mat("glass").box(w, h * 0.72, w, 0, 0.02, 0, "lrkf");
      M2.mat("bulb").ball(h * 0.06, 8, 0, h * 0.3, 0, 1.6);
      M2.mat("ivory").cyl(h * 0.06, h * 0.06, h * 0.22, 10, 0, 0.02, 0);
    });
  }
  var ROW = 0.6;
  var grownPiers = (n2) => [PIERS[0] - 2, PIERS[0] - 4].filter((x) => x + PW > X0 - ROW * n2).map((x) => ({ x0: Math.max(X0 - ROW * n2, x - PW), x1: x + PW, z: ZC, hz: AR }));
  function cellarRows(n2) {
    const M2 = new Mesher(), a = X0 - ROW * n2, b2 = X0 + 1e-3;
    if (n2 <= 0) return [];
    M2.in("cellar", "grown", () => {
      M2.mat("cellarFloor").grid(
        [a, 0, ZN],
        [1, 0, 0],
        [0, 0, -1],
        M2.cuts(0, b2 - a, [], 0.32),
        M2.cuts(0, ZN - ZS, [], 0.32),
        null,
        [-a, 0]
      );
      M2.mat("cellarBrick");
      M2.quad([b2, 0, ZN], [a, 0, ZN], [a, SPR, ZN], [b2, SPR, ZN], 0.3);
      M2.quad([a, 0, ZS], [b2, 0, ZS], [b2, SPR, ZS], [a, SPR, ZS], 0.3);
      const vN = vault(M2, ZC + AR, ZN, a, b2), vS = vault(M2, ZS, ZC - AR, a, b2);
      const E2 = a, piers = [PIERS[0], PIERS[0] - 2, PIERS[0] - 4], y0 = IMP + 0.1;
      for (const x of piers.slice(1)) {
        const l = Math.max(E2, x - PW), r2 = x + PW;
        if (r2 <= E2) continue;
        M2.mat("cellarBrick").box(r2 - l, IMP, 2 * AR, (l + r2) / 2, 0, ZC, "lrkf");
        M2.mat("limestone").box(
          r2 - l + (l > x - PW ? 0.06 : 0.12),
          0.1,
          2 * AR + 0.12,
          (l + r2) / 2 + (l > x - PW ? 0.03 : 0),
          IMP,
          ZC,
          "lrkfb"
        );
        if (l > x - PW) {
          M2.mat("cellarBrick").box(r2 - l, SPR - y0, 2 * AR, (l + r2) / 2, y0, ZC, "kf");
          M2.mat("rubble").quad([l, 0, ZC - AR], [l, 0, ZC + AR], [l, SPR, ZC + AR], [l, SPR, ZC - AR]);
        }
      }
      for (let k = 0; k < piers.length - 1; k++) {
        const pa = piers[k + 1] + PW, pb = piers[k] - PW;
        if (pb <= E2) continue;
        const c = (pa + pb) / 2, rr = (pb - pa) / 2, xa = Math.max(E2, pa), ay = (x) => y0 + Math.sqrt(Math.max(0, rr * rr - (x - c) ** 2));
        M2.mat("cellarBrick");
        for (const [sz, side] of [[ZC + AR, 1], [ZC - AR, -1]])
          M2.surface(
            (s2, t) => {
              const x = side > 0 ? xa + (pb - xa) * s2 : pb - (pb - xa) * s2, yA = Math.min(ay(x), SPR);
              return [x, yA + (SPR - yA) * t, sz];
            },
            12,
            3,
            pb - xa,
            1
          );
        const qm = Math.acos(Math.max(-1, Math.min(1, (xa - c) / rr)));
        M2.surface(
          (s2, t) => {
            const q = qm * s2, x = c + rr * Math.cos(q);
            return [x, Math.min(SPR, y0 + rr * Math.sin(q)), ZC + AR - 2 * AR * t];
          },
          14,
          2,
          qm * rr,
          2 * AR
        );
        if (xa > pa) {
          const yc = Math.min(SPR, ay(xa));
          M2.mat("rubble").quad([xa, yc, ZC - AR], [xa, yc, ZC + AR], [xa, SPR, ZC + AR], [xa, SPR, ZC - AR]);
        }
      }
      M2.mat("rubble").quad([a, -0.7, ZS], [a, -0.7, ZN], [a, 0, ZN], [a, 0, ZS]);
      const T13 = 0.38;
      for (const v of [vN, vS])
        M2.surface(
          (s2, t) => {
            const q = -v.a + 2 * v.a * s2, rr = v.R + T13 * t;
            return [a, v.yc + rr * Math.cos(q), v.zc + rr * Math.sin(q)];
          },
          12,
          2,
          1,
          1
        );
      M2.quad([a, 0, ZN + T13], [a, 0, ZN], [a, SPR, ZN], [a, SPR, ZN + T13]);
      M2.quad([a, 0, ZS], [a, 0, ZS - T13], [a, SPR, ZS - T13], [a, SPR, ZS]);
      const r = /* @__PURE__ */ ((k) => () => {
        k = k * 16807 % 2147483647;
        return k / 2147483647;
      })(7301 + n2);
      for (let i = 0; i < 16; i++) {
        const z = ZS + 0.2 + (ZN - ZS - 0.4) * r();
        M2.mat(i % 3 ? "cellarFloor" : "rubble").box(
          0.08 + 0.18 * r(),
          0.06 + 0.12 * r(),
          0.12 + 0.25 * r(),
          a - 0.05 - 0.08 * r(),
          -0.12 - 0.3 * r(),
          z
        );
      }
    });
    return M2.finish().batches;
  }
  var rowMark = (k) => ({ x: X0 - ROW * (k + 0.5), z0: ZC + AR + 0.15, z1: ZN - 0.1, y: FY + 4e-3 });

  // src/core/chess.js
  var N = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  var B = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  var R = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  var K = [...B, ...R];
  var SYM = " PNBRQK";
  var COST = [0, 100, 320, 330, 500, 900, 0];
  var on = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
  var START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  var square = (i) => "abcdefgh"[i & 7] + ((i >> 3) + 1);
  function parse(fen2) {
    const [p, s2, c, e, h] = fen2.split(" "), b2 = new Int8Array(64);
    p.split("/").forEach((row, k) => {
      let f = 0;
      for (const q of row) {
        if (q >= "1" && q <= "8") f += +q;
        else {
          const v = SYM.indexOf(q.toUpperCase());
          b2[(7 - k) * 8 + f++] = q === q.toUpperCase() ? v : -v;
        }
      }
    });
    return {
      b: b2,
      side: s2 === "w" ? 1 : -1,
      castle: (c.includes("K") ? 1 : 0) | (c.includes("Q") ? 2 : 0) | (c.includes("k") ? 4 : 0) | (c.includes("q") ? 8 : 0),
      ep: e === "-" ? -1 : "abcdefgh".indexOf(e[0]) + 8 * (+e[1] - 1),
      half: +h || 0
    };
  }
  function fen(s2) {
    let o = "";
    for (let r = 7; r >= 0; r--) {
      let n2 = 0;
      for (let f = 0; f < 8; f++) {
        const v = s2.b[r * 8 + f];
        if (!v) {
          n2++;
          continue;
        }
        if (n2) o += n2;
        n2 = 0;
        o += v > 0 ? SYM[v] : SYM[-v].toLowerCase();
      }
      if (n2) o += n2;
      if (r) o += "/";
    }
    const c = "KQkq".split("").filter((_, i) => s2.castle >> i & 1).join("");
    return `${o} ${s2.side > 0 ? "w" : "b"} ${c || "-"} ${s2.ep < 0 ? "-" : square(s2.ep)} ${s2.half} 1`;
  }
  function attacked(b2, i, by) {
    const f = i & 7, r = i >> 3;
    for (const d of [-1, 1]) if (on(f + d, r - by) && b2[(r - by) * 8 + f + d] === by) return true;
    for (const [x, y] of N) if (on(f + x, r + y) && b2[(r + y) * 8 + f + x] === 2 * by) return true;
    for (const [x, y] of K) if (on(f + x, r + y) && b2[(r + y) * 8 + f + x] === 6 * by) return true;
    for (const [set, t] of [[B, 3], [R, 4]])
      for (const [x, y] of set)
        for (let a = f + x, c = r + y; on(a, c); a += x, c += y) {
          const v = b2[c * 8 + a];
          if (v) {
            if (v === t * by || v === 5 * by) return true;
            break;
          }
        }
    return false;
  }
  var inCheck = (s2, side = s2.side) => attacked(s2.b, s2.b.indexOf(6 * side), -side);
  function make(s2, m) {
    const b2 = s2.b.slice(), v = b2[m.from], t = Math.abs(v), cap = b2[m.to];
    b2[m.to] = m.promo ? m.promo * s2.side : v;
    b2[m.from] = 0;
    let ep = -1, castle = s2.castle;
    if (t === 1) {
      if (m.to === s2.ep) b2[m.to - 8 * s2.side] = 0;
      if (Math.abs(m.to - m.from) === 16) ep = (m.from + m.to) / 2;
    }
    if (t === 6 && Math.abs(m.to - m.from) === 2) {
      const k = m.to > m.from;
      b2[m.to + (k ? 1 : -2)] = 0;
      b2[m.to + (k ? -1 : 1)] = 4 * s2.side;
    }
    for (const [q, bit] of [[4, 3], [60, 12], [0, 2], [7, 1], [56, 8], [63, 4]])
      if (m.from === q || m.to === q) castle &= ~bit;
    return { b: b2, side: -s2.side, castle, ep, half: t === 1 || cap ? 0 : s2.half + 1 };
  }
  function pseudo(s2, caps = false) {
    const b2 = s2.b, w = s2.side, out2 = [], put = (from, to) => {
      const r = to >> 3;
      if (Math.abs(b2[from]) === 1 && (r === 0 || r === 7))
        for (const p of caps ? [5] : [5, 4, 3, 2]) out2.push({ from, to, promo: p });
      else out2.push({ from, to });
    };
    for (let i = 0; i < 64; i++) {
      const v = b2[i] * w;
      if (v <= 0) continue;
      const f = i & 7, r = i >> 3;
      if (v === 1) {
        const n2 = i + 8 * w;
        if (!b2[n2] && (!caps || (n2 >> 3) % 7 === 0)) {
          put(i, n2);
          if (!caps && r === (w > 0 ? 1 : 6) && !b2[n2 + 8 * w]) put(i, n2 + 8 * w);
        }
        for (const d of [-1, 1])
          if (on(f + d, r + w)) {
            const t = n2 + d;
            if (b2[t] * w < 0 || t === s2.ep) put(i, t);
          }
        continue;
      }
      const set = v === 2 ? N : v === 3 ? B : v === 4 ? R : K, far = v >= 3 && v <= 5;
      for (const [x, y] of set)
        for (let a = f + x, c = r + y; on(a, c); a += x, c += y) {
          const t = c * 8 + a, q = b2[t] * w;
          if (q > 0) break;
          if (q < 0 || !caps) put(i, t);
          if (q < 0 || !far) break;
        }
      if (v === 6 && !caps) {
        const h = w > 0 ? 0 : 56, bit = w > 0 ? 1 : 4;
        if (i === h + 4 && !attacked(b2, i, -w)) {
          if (s2.castle & bit && !b2[h + 5] && !b2[h + 6] && !attacked(b2, h + 5, -w)) put(i, h + 6);
          if (s2.castle & bit * 2 && !b2[h + 3] && !b2[h + 2] && !b2[h + 1] && !attacked(b2, h + 3, -w)) put(i, h + 2);
        }
      }
    }
    return out2;
  }
  var moves = (s2) => pseudo(s2).filter((m) => !inCheck(make(s2, m), s2.side));
  function result(s2) {
    if (!moves(s2).length) return inCheck(s2) ? "mate" : "draw";
    if (s2.half >= 100) return "draw";
    const v = [...s2.b].map(Math.abs).filter((q) => q && q !== 6);
    return v.length === 0 || v.length === 1 && (v[0] === 2 || v[0] === 3) ? "draw" : "";
  }
  function score(s2) {
    let e = 0, heavy = 0;
    for (let i = 0; i < 64; i++) heavy += Math.abs(s2.b[i]) >= 2 && Math.abs(s2.b[i]) < 6 ? COST[Math.abs(s2.b[i])] : 0;
    for (let i = 0; i < 64; i++) {
      const v = s2.b[i];
      if (!v) continue;
      const w = Math.sign(v), t = Math.abs(v), f = i & 7, r = w > 0 ? i >> 3 : 7 - (i >> 3), c = 3.5 - Math.max(Math.abs(f - 3.5), Math.abs((i >> 3) - 3.5));
      let q = COST[t];
      if (t === 1) q += [0, 0, 4, 10, 22, 45, 80, 0][r] + (c > 2 ? 12 : 0);
      else if (t === 2) q += 13 * c - 22;
      else if (t === 3) q += 8 * c - 8 + (r === 0 ? -9 : 0);
      else if (t === 4) q += r === 6 ? 18 : 0;
      else if (t === 5) q += 3 * c;
      else q += heavy > 2600 ? r === 0 ? f > 5 || f < 3 ? 32 : 0 : -26 * r : 12 * c;
      e += w * q;
    }
    return e * s2.side;
  }
  var order = (s2, L) => L.map((m) => [
    m,
    (s2.b[m.to] ? 10 * COST[Math.abs(s2.b[m.to])] - COST[Math.abs(s2.b[m.from])] + 1e4 : 0) + (m.promo ? COST[m.promo] : 0)
  ]).sort((a, b2) => b2[1] - a[1]).map((q) => q[0]);
  function think(s2, { depth = 3, ms = 900, slack = 12, rnd = Math.random } = {}) {
    const t0 = Date.now();
    let nodes = 0, stop = false;
    const calm = (q, a, b2, d) => {
      const e = score(q);
      if (e >= b2 || d === 0) return e;
      a = Math.max(a, e);
      for (const m of order(q, pseudo(q, true))) {
        if (q.b[m.to] * q.side === -6) return 9e5;
        const n2 = make(q, m);
        if (inCheck(n2, q.side)) continue;
        const v = -calm(n2, -b2, -a, d - 1);
        if (v >= b2) return v;
        if (v > a) a = v;
      }
      return a;
    };
    const dive = (q, d, a, b2, ply) => {
      if ((++nodes & 511) === 0 && Date.now() - t0 > ms) stop = true;
      if (stop) return 0;
      if (d === 0) return calm(q, a, b2, 6);
      let any = false;
      for (const m of order(q, pseudo(q))) {
        const n2 = make(q, m);
        if (inCheck(n2, q.side)) continue;
        any = true;
        const v = -dive(n2, d - 1, -b2, -a, ply + 1);
        if (v >= b2) return v;
        if (v > a) a = v;
      }
      return any ? a : inCheck(q) ? -1e6 + ply : 0;
    };
    let L = order(s2, moves(s2)).map((m) => ({ m, v: 0 })), best = L[0];
    if (!best) return null;
    for (let d = 1; d <= depth; d++) {
      const got = [];
      let a = -1e9;
      for (const q of L) {
        const v = -dive(make(s2, q.m), d - 1, -1e9, -(a - slack - 1), 1);
        if (stop) break;
        got.push({ m: q.m, v });
        if (v > a) a = v;
      }
      if (stop) break;
      L = got.sort((x, y) => y.v - x.v);
      best = L[0];
      if (best.v > 9e5) break;
    }
    const near = L.filter((q) => q.v >= L[0].v - slack);
    return stop || best.v > 9e5 ? best.m : near[Math.floor(rnd() * near.length)].m;
  }

  // src/render/games.js
  var THREE2 = __toESM(require_three(), 1);

  // src/render/lightattrs.js
  var THREE = __toESM(require_three(), 1);
  var LIGHT_ATTRS = ["aLight", "aSun", "aLamp", "aLamp2", "aGroup", "aGroup2"];
  var IDS = /* @__PURE__ */ new Set(["aGroup", "aGroup2"]);
  function blankLight(g2, n2) {
    for (const k of LIGHT_ATTRS) g2.setAttribute(k, new THREE.BufferAttribute(new Uint8Array(n2 * 4), 4, !IDS.has(k)));
  }
  var lightRecord = (g2, i) => LIGHT_ATTRS.flatMap((k) => Array.from(g2.attributes[k].array.subarray(i * 4, i * 4 + 4)));
  function shadeLight(g2, record, f) {
    const n2 = g2.attributes.position.count, A = Object.fromEntries(LIGHT_ATTRS.map((k) => [k, new Uint8Array(n2 * 4)]));
    for (let i = 0; i < n2; i++) {
      const k = f(i);
      LIGHT_ATTRS.forEach((a, j) => {
        for (let c = 0; c < 4; c++) {
          const v = record[j * 4 + c];
          A[a][i * 4 + c] = IDS.has(a) || a === "aLight" && c === 1 ? v : Math.min(255, v * k);
        }
      });
    }
    for (const k of LIGHT_ATTRS) g2.setAttribute(k, new THREE.BufferAttribute(A[k], 4, !IDS.has(k)));
  }

  // src/build/chessmen.js
  var CELL = 0.058;
  var foot = (k) => [[0, 0], [k, 0], [k, 4e-3], [k * 0.82, 8e-3], [k * 0.86, 0.013], [k * 0.5, 0.02]];
  var SHAPE = {
    1: (M2) => {
      M2.lathe([...foot(0.0135), [52e-4, 0.03], [95e-4, 0.033], [95e-4, 0.036], [5e-3, 0.038]], 14);
      M2.ball(92e-4, 12, 0, 0.0445, 0);
    },
    2: (M2) => {
      M2.lathe([...foot(0.0165), [0.012, 0.024], [0, 0.025]], 14);
      M2.tube(
        [[0, 0.02, -4e-3], [0, 0.036, -8e-3], [0, 0.052, -4e-3], [0, 0.063, 2e-3]],
        [0.0125, 0.0115, 0.0105, 75e-4],
        10
      );
      M2.tube(
        [[0, 0.061, -2e-3], [0, 0.056, 9e-3], [0, 0.049, 0.018], [0, 0.047, 0.0205]],
        [85e-4, 78e-4, 55e-4, 3e-3],
        9
      );
      for (const s2 of [-1, 1])
        M2.tube(
          [[s2 * 35e-4, 0.064, -3e-3], [s2 * 42e-4, 0.0735, -4e-3]],
          [26e-4, 4e-4],
          5
        );
    },
    3: (M2) => {
      M2.lathe(
        [
          ...foot(0.0165),
          [58e-4, 0.045],
          [0.0115, 0.049],
          [0.0115, 0.052],
          [6e-3, 0.054],
          [98e-4, 0.061],
          [88e-4, 0.069],
          [3e-3, 0.077],
          [0, 0.078]
        ],
        16
      );
      M2.ball(32e-4, 8, 0, 0.079, 0);
    },
    4: (M2) => {
      M2.lathe(
        [...foot(0.017), [88e-4, 0.042], [0.013, 0.046], [0.0135, 0.06], [98e-4, 0.06], [98e-4, 0.054], [0, 0.054]],
        16
      );
      for (let i = 0; i < 4; i++)
        M2.at(0, 0.06, 0, i * Math.PI / 2, () => M2.box(8e-3, 45e-4, 36e-4, 0, 0, 0.0116, "lrtkf", 1));
    },
    5: (M2) => {
      M2.lathe(
        [
          ...foot(0.0185),
          [68e-4, 0.056],
          [0.0125, 0.061],
          [0.0125, 0.0645],
          [72e-4, 0.067],
          [0.0128, 0.083],
          [98e-4, 0.084],
          [4e-3, 0.087],
          [0, 0.0875]
        ],
        18
      );
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        M2.ball(22e-4, 6, Math.sin(a) * 0.0115, 0.085, Math.cos(a) * 0.0115);
      }
      M2.ball(35e-4, 8, 0, 0.0905, 0);
    },
    6: (M2) => {
      M2.lathe(
        [
          ...foot(0.0185),
          [72e-4, 0.06],
          [0.0135, 0.065],
          [0.0135, 0.069],
          [78e-4, 0.072],
          [0.0125, 0.089],
          [85e-4, 0.093],
          [0, 0.0945]
        ],
        18
      );
      M2.box(34e-4, 0.016, 34e-4, 0, 0.094, 0, "lrtkf", 1);
      M2.box(0.0115, 34e-4, 34e-4, 0, 0.1015, 0, "lrtbkf", 1);
    }
  };
  function chessman(type) {
    const M2 = new Mesher();
    M2.mat("ebony");
    SHAPE[type](M2);
    return M2.finish().batches[0];
  }
  var cellAt = (i) => [(3.5 - (i & 7)) * CELL, ((i >> 3) - 3.5) * CELL];
  function cellUnder(x, z) {
    const f = Math.floor(4 - x / CELL), r = Math.floor(z / CELL + 4);
    return f >= 0 && f < 8 && r >= 0 && r < 8 ? r * 8 + f : -1;
  }

  // src/build/parts.js
  function baluster(M2, h, k = 1, seg = 7) {
    const p = [
      [0.022, 0],
      [0.022, 0.08],
      [0.012, 0.11],
      [0.02, 0.2],
      [0.027, 0.32],
      [0.016, 0.55],
      [0.011, 0.8],
      [0.018, 0.86],
      [0.018, 1]
    ];
    M2.lathe(
      p.map(([r, y]) => [r * k, y * h]),
      seg
    );
  }
  function handrail(M2, pts) {
    M2.mat("woodDark").tube(
      pts.map((p) => [p[0], p[1] + 0.03, p[2]]),
      0.034,
      10
    );
  }
  function balustrade(M2, a, b2, y, h = 0.95, gap = 0.15) {
    const L = Math.hypot(b2[0] - a[0], b2[1] - a[1]), n2 = Math.max(1, Math.round(L / gap));
    M2.mat("trim");
    for (let i = 1; i < n2; i++) {
      const t = i / n2;
      M2.at(a[0] + (b2[0] - a[0]) * t, y, a[1] + (b2[1] - a[1]) * t, 0, () => baluster(M2, h));
    }
    handrail(M2, [
      [a[0], y + h, a[1]],
      [(a[0] + b2[0]) / 2, y + h, (a[1] + b2[1]) / 2],
      [b2[0], y + h, b2[1]]
    ]);
  }
  function newel(M2, x, y, z, h = 1.08, ball = true) {
    M2.at(x, y, z, 0, () => {
      M2.mat("woodDark").box(0.15, 0.16, 0.15);
      M2.box(0.115, h - 0.24, 0.115, 0, 0.16, 0, "lrkf");
      M2.box(0.15, 0.08, 0.15, 0, h - 0.08, 0);
      if (ball) {
        M2.mat("gold").lathe([[0.05, 0], [0.05, 0.012], [0.024, 0.024], [0.024, 0.04]], 18, 0, h, 0);
        M2.ball(0.07, 20, 0, h + 0.1, 0);
      }
    });
  }
  function stoneBalustrade(M2, a, b2, y, h = 0.9) {
    const L = Math.hypot(b2[0] - a[0], b2[1] - a[1]), ry = Math.atan2(-(b2[1] - a[1]), b2[0] - a[0]);
    M2.at((a[0] + b2[0]) / 2, y, (a[1] + b2[1]) / 2, ry, () => {
      M2.mat("limestone").box(L, 0.12, 0.26);
      M2.box(L, 0.12, 0.3, 0, h - 0.12, 0);
      for (const s2 of [-1, 1]) M2.box(0.34, h + 0.06, 0.34, s2 * L / 2, 0, 0);
      const n2 = Math.round(L / 0.27);
      for (let i = 1; i < n2; i++) M2.at(-L / 2 + L * i / n2, 0.12, 0, 0, () => baluster(M2, h - 0.24, 3, 8));
    });
  }
  function panelFrame(M2, x0, y0, x1, y1, z, w = 0.045, t = 0.018) {
    const P2 = [[0, 0], [w * 0.35, t], [w * 0.7, t * 0.75], [w, 0]];
    const ring2 = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], sx = [1, -1, -1, 1], sy = [1, 1, -1, -1];
    for (let e = 0; e < 4; e++)
      for (let k = 0; k + 1 < P2.length; k++) {
        const f = (e + 1) % 4, q = (i, o, h) => [ring2[i][0] + sx[i] * o, ring2[i][1] + sy[i] * o, z + h];
        M2.quad(
          q(e, P2[k][0], P2[k][1]),
          q(f, P2[k][0], P2[k][1]),
          q(f, P2[k + 1][0], P2[k + 1][1]),
          q(e, P2[k + 1][0], P2[k + 1][1]),
          0.8
        );
      }
  }
  function leaf(M2, w, h, mat = "trim", glazed = false, knob = 1) {
    const t = 0.045;
    M2.mat(mat);
    if (glazed) {
      M2.box(0.11, h, t, 0.055, 0, -t / 2);
      M2.box(0.11, h, t, w - 0.055, 0, -t / 2);
      M2.box(w - 0.22, 0.32, t, w / 2, 0, -t / 2);
      M2.box(w - 0.22, 0.12, t, w / 2, h - 0.12, -t / 2);
      for (let i = 1; i < 4; i++) M2.box(w - 0.22, 0.03, 0.03, w / 2, 0.32 + (h - 0.44) * i / 4, -t / 2);
      M2.mat("pane").pane(w - 0.22, h - 0.44, 6e-3, w / 2, 0.32, -t / 2, 1, 4);
      M2.mat(mat);
    } else {
      M2.box(w, h, t, w / 2, 0, -t / 2);
      const rows = [[0.14, h * 0.3], [h * 0.34, h * 0.62], [h * 0.66, h - 0.13]], m = 0.11;
      for (const [a, b2] of rows) {
        panelFrame(M2, m, a, w - m, b2, 0);
        M2.at(w, 0, -t, Math.PI, () => panelFrame(M2, m, a, w - m, b2, 0));
      }
    }
    M2.mat("gold");
    for (const [z, s2] of [[0, 1], [-t, -1]])
      M2.at(w - 0.065, h * 0.42, z, 0, () => {
        M2.tilt(
          0,
          s2 * Math.PI / 2,
          () => M2.lathe(
            [
              [0, 0],
              [0.032, 0],
              [0.03, 8e-3],
              [0.011, 0.014],
              [0.011, 0.04],
              [0.028, 0.055],
              [0.03, 0.07],
              [0.016, 0.085],
              [0, 0.087]
            ],
            12
          )
        );
      });
  }
  function casing(M2, w, h, y0 = 0, full = false, cw = 0.12) {
    const t = 0.028, H3 = h + (full ? 0 : 0);
    for (const s2 of [-1, 1]) {
      M2.box(cw, H3, t, s2 * (w / 2 + cw / 2), y0, t / 2, "lrf");
      M2.box(0.03, H3, t + 0.014, s2 * (w / 2 + cw - 0.015), y0, (t + 0.014) / 2, "lrf");
    }
    M2.box(w + 2 * cw, cw, t, 0, y0 + H3, t / 2, "lrtf");
    M2.box(w + 2 * cw + 0.06, 0.035, t + 0.03, 0, y0 + H3 + cw, (t + 0.03) / 2);
  }
  function chandelier(M2, r, arms, drop) {
    M2.mat("gold").cyl(0.075, 0.05, 0.035, 14, 0, -0.035, 0);
    M2.tube([[0, -0.03, 0], [0, -drop / 2, 0], [0, -drop, 0]], 0.011, 6);
    const y = -drop;
    M2.lathe(
      [
        [0, -0.42],
        [0.03, -0.41],
        [0.055, -0.36],
        [0.03, -0.31],
        [0.1, -0.24],
        [0.13, -0.17],
        [0.05, -0.1],
        [0.035, 0.02],
        [0.06, 0.08],
        [0.02, 0.14],
        [0, 0.15]
      ],
      16,
      0,
      y,
      0
    );
    for (let i = 0; i < arms; i++)
      M2.at(0, y, 0, i / arms * Math.PI * 2, () => {
        const pts = [];
        for (let k = 0; k <= 9; k++) {
          const t = k / 9;
          pts.push([0, -0.2 - 0.16 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 0.2 * t * t, 0.08 + (r - 0.08) * t]);
        }
        M2.mat("gold").tube(pts, 0.012, 6);
        const e = pts[9];
        M2.lathe(
          [[0, 0], [0.05, 0.012], [0.055, 0.025], [0.02, 0.03], [0.016, 0.05], [0, 0.05]],
          10,
          e[0],
          e[1],
          e[2]
        );
        M2.mat("porcelain").cyl(0.012, 0.012, 0.075, 8, e[0], e[1] + 0.045, e[2]);
        M2.mat("bulb").lathe(
          [[0, 0], [0.014, 0.014], [0.016, 0.03], [6e-3, 0.055], [0, 0.066]],
          8,
          e[0],
          e[1] + 0.12,
          e[2]
        );
        M2.mat("crystal");
        for (const [q, d] of [[0.55, 0.05], [0.8, 0.05], [1, 0.03]]) {
          const p = pts[Math.round(q * 9)];
          M2.lathe(
            [[0, -0.07], [0.014, -0.045], [0, 0]],
            6,
            p[0],
            p[1] - d + 0.02,
            p[2]
          );
        }
      });
    M2.mat("crystal").lathe([[0, -0.1], [0.026, -0.05], [0.012, 0]], 8, 0, y - 0.42, 0);
  }
  function framed(M2, w, h, mat, frame3 = "gold", fw = 0.09) {
    const b2 = [[0, 0], [0, 0.035], [fw * 0.3, 0.06], [fw * 0.65, 0.04], [fw * 0.8, 0.045], [fw, 0.018], [fw, 0]];
    M2.mat(frame3);
    const W4 = w / 2 + fw, H3 = h / 2 + fw, ring2 = [[-W4, -H3], [W4, -H3], [W4, H3], [-W4, H3]], sx = [1, -1, -1, 1], sy = [1, 1, -1, -1];
    for (let e = 0; e < 4; e++)
      for (let k2 = 0; k2 + 1 < b2.length; k2++) {
        const f = (e + 1) % 4, q = (i, o, z) => [ring2[i][0] + sx[i] * o, ring2[i][1] + sy[i] * o, z];
        M2.quad(
          q(e, b2[k2][0], b2[k2][1]),
          q(f, b2[k2][0], b2[k2][1]),
          q(f, b2[k2 + 1][0], b2[k2 + 1][1]),
          q(e, b2[k2 + 1][0], b2[k2 + 1][1]),
          0.5
        );
      }
    M2.mat(mat);
    const B3 = M2.batch(), k = B3.uv.length;
    M2.grid([-w / 2, -h / 2, 0.012], [1, 0, 0], [0, 1, 0], M2.cuts(0, w), M2.cuts(0, h));
    for (let i = k; i < B3.uv.length; i += 2) {
      B3.uv[i] /= w;
      B3.uv[i + 1] /= h;
    }
  }
  function curtains(M2, w, h, z = 0.13, cloth2 = "curtain") {
    M2.mat("gold").tube([[-w / 2 - 0.5, h + 0.03, z], [0, h + 0.03, z], [w / 2 + 0.5, h + 0.03, z]], 0.016, 8);
    for (const s2 of [-1, 1]) {
      M2.ball(0.035, 10, s2 * (w / 2 + 0.53), h + 0.03, z);
    }
    M2.mat(cloth2);
    for (const s2 of [-1, 1])
      M2.surface(
        (a, t) => {
          const tie = Math.exp(-(((t * h - h * 0.36) / 0.42) ** 2)), wd = 0.55 * (1 - 0.5 * tie), u = s2 > 0 ? a : 1 - a;
          return [
            s2 * (w / 2 + 0.46 - (1 - u) * wd),
            0.02 + t * h,
            z + 0.032 * Math.sin(u * 6 * 2 * Math.PI) * (1 - 0.35 * tie) + 0.01 * Math.sin(u * 23 + t * 5)
          ];
        },
        44,
        9,
        0.6,
        h
      );
    for (const s2 of [-1, 1]) M2.mat("gold").at(s2 * (w / 2 + 0.3), h * 0.36, z, 0, () => M2.box(0.34, 0.05, 0.13));
  }

  // src/core/book.js
  var BOOK = [
    [
      "II, 1",
      "С утра сказать себе: встречу навязчивого, неблагодарного, заносчивого, коварного, завистливого, нелюдимого. Всё это сошлось в них от неведения добра и зла."
    ],
    [
      "IV, 3",
      "Ищут себе уединения: деревню, взморье, горы. А ведь можно в любой час уйти в себя. Нигде человеку не укрыться тише и спокойнее, чем в собственной душе."
    ],
    [
      "IV, 43",
      "Век — словно река из всего, что случается, и стремительный поток. Едва что-то показалось, его уже унесло, мимо несёт другое, унесёт и его."
    ],
    ["V, 1", "Поутру, когда не хочется вставать, держи наготове: я просыпаюсь для человеческого дела."],
    ["V, 16", "Какие представления у тебя часты, таким будет и твой разум: душа окрашивается представлениями."],
    ["VI, 6", "Лучший способ защититься — не уподобляться обидчику."],
    ["VII, 59", "Смотри внутрь. Внутри источник добра, и он всегда может забить, если всегда копать."],
    ["X, 16", "Хватит рассуждать, каким должен быть хороший человек. Пора им быть."]
  ];
  var SPREADS = BOOK.length / 2;

  // src/render/textures/books.js
  var SERIF = 'Georgia, "Times New Roman", "Liberation Serif", serif';
  var SPINE = { cols: 32, rows: 4, singles: 96, sets: 4, vols: 8 };
  var TITLES = [
    ["ГОМЕР", "Илиада"],
    ["ГОМЕР", "Одиссея"],
    ["ГЕСИОД", "Труды и дни"],
    ["ЭСХИЛ", "Орестея"],
    ["СОФОКЛ", "Царь Эдип"],
    ["ЕВРИПИД", "Медея"],
    ["АРИСТОФАН", "Облака"],
    ["ГЕРОДОТ", "История"],
    ["ФУКИДИД", "История войны"],
    ["КСЕНОФОНТ", "Анабасис"],
    ["ПЛАТОН", "Государство"],
    ["ПЛАТОН", "Пир"],
    ["АРИСТОТЕЛЬ", "Метафизика"],
    ["АРИСТОТЕЛЬ", "Никомахова этика"],
    ["АРИСТОТЕЛЬ", "Поэтика"],
    ["ЭПИКТЕТ", "Беседы"],
    ["СЕНЕКА", "Письма к Луцилию"],
    ["ЦИЦЕРОН", "Об обязанностях"],
    ["ЛУКРЕЦИЙ", "О природе вещей"],
    ["VERGILIVS", "AENEIS"],
    ["HORATIVS", "CARMINA"],
    ["ОВИДИЙ", "Метаморфозы"],
    ["ТАЦИТ", "Анналы"],
    ["СВЕТОНИЙ", "Жизнь двенадцати цезарей"],
    ["ПЛИНИЙ", "Естественная история"],
    ["МАРК АВРЕЛИЙ", "К себе"],
    ["АВГУСТИН", "Исповедь"],
    ["БОЭЦИЙ", "Утешение философией"],
    ["ДАНТЕ", "Божественная комедия"],
    ["ПЕТРАРКА", "Канцоньере"],
    ["БОККАЧЧО", "Декамерон"],
    ["МАКИАВЕЛЛИ", "Государь"],
    ["ЭРАЗМ", "Похвала глупости"],
    ["МОР", "Утопия"],
    ["МОНТЕНЬ", "Опыты"],
    ["СЕРВАНТЕС", "Дон Кихот"],
    ["ШЕКСПИР", "Гамлет"],
    ["ШЕКСПИР", "Буря"],
    ["БЭКОН", "Новый Органон"],
    ["ГАЛИЛЕЙ", "Диалог"],
    ["ДЕКАРТ", "Рассуждение о методе"],
    ["ПАСКАЛЬ", "Мысли"],
    ["СПИНОЗА", "Этика"],
    ["ГОББС", "Левиафан"],
    ["МИЛЬТОН", "Потерянный рай"],
    ["ЛОКК", "Опыт о разумении"],
    ["НЬЮТОН", "Начала"],
    ["ЛЕЙБНИЦ", "Монадология"],
    ["СВИФТ", "Путешествия Гулливера"],
    ["ДЕФО", "Робинзон Крузо"],
    ["ВОЛЬТЕР", "Кандид"],
    ["РУССО", "Общественный договор"],
    ["ЮМ", "Трактат о природе"],
    ["СМИТ", "Богатство народов"],
    ["КАНТ", "Критика чистого разума"],
    ["ГЁТЕ", "Фауст"],
    ["ШИЛЛЕР", "Разбойники"],
    ["ГЕГЕЛЬ", "Феноменология духа"],
    ["ШОПЕНГАУЭР", "Мир как воля"],
    ["ОСТИН", "Гордость и предубеждение"],
    ["БАЙРОН", "Дон Жуан"],
    ["ГЮГО", "Отверженные"],
    ["БАЛЬЗАК", "Отец Горио"],
    ["СТЕНДАЛЬ", "Красное и чёрное"],
    ["ФЛОБЕР", "Госпожа Бовари"],
    ["ДИККЕНС", "Холодный дом"],
    ["ДАРВИН", "Происхождение видов"],
    ["ГУМБОЛЬДТ", "Космос"],
    ["КАРАМЗИН", "История государства"],
    ["КРЫЛОВ", "Басни"],
    ["ГРИБОЕДОВ", "Горе от ума"],
    ["ПУШКИН", "Евгений Онегин"],
    ["ЛЕРМОНТОВ", "Герой нашего времени"],
    ["ГОГОЛЬ", "Мёртвые души"],
    ["ТУРГЕНЕВ", "Записки охотника"],
    ["ГОНЧАРОВ", "Обломов"],
    ["ТЮТЧЕВ", "Стихотворения"],
    ["ТОЛСТОЙ", "Война и мир"],
    ["ТОЛСТОЙ", "Анна Каренина"],
    ["ДОСТОЕВСКИЙ", "Братья Карамазовы"],
    ["ДОСТОЕВСКИЙ", "Идиот"],
    ["ЧЕХОВ", "Рассказы"],
    ["ЛЕСКОВ", "Очарованный странник"],
    ["СОЛОВЬЁВ", "Оправдание добра"],
    ["ДАЛЬ", "Толковый словарь"],
    ["ЕВКЛИД", "Начала"],
    ["ПТОЛЕМЕЙ", "Альмагест"],
    ["КОПЕРНИК", "О вращениях"],
    ["КЕПЛЕР", "Новая астрономия"],
    ["VITRVVIVS", "DE ARCHITECTVRA"],
    ["ПАЛЛАДИО", "Четыре книги об архитектуре"],
    ["LIVIVS", "AB VRBE CONDITA"],
    ["CAESAR", "DE BELLO GALLICO"],
    ["ЖУКОВСКИЙ", "Баллады"],
    ["БАТЮШКОВ", "Опыты"],
    ["ГЕРЦЕН", "Былое и думы"]
  ];
  var SETS = [
    ["ЭНЦИКЛОПЕДИЯ", "Словарь", "#3a2a22"],
    ["ПЛУТАРХ", "Жизнеописания", "#2f4a3a"],
    ["ПУШКИН", "Сочинения", "#5e2320"],
    ["ГИББОН", "Упадок Рима", "#283a5a"]
  ];
  var ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
  var BASE = [[111, 35, 32], [44, 74, 53], [43, 58, 92], [123, 90, 52], [201, 185, 148]];
  var spineBase = (cell) => cell >= SPINE.singles ? [0, 1, 0, 2][Math.floor((cell - SPINE.singles) / SPINE.vols)] : cell % 5;
  var rgb = (c, k = 1) => `rgb(${c.map((v) => Math.max(0, Math.min(255, v * k)) | 0).join(",")})`;
  function spines(cv) {
    const W4 = 64, H3 = 512, cv2 = cv;
    cv2.width = W4 * SPINE.cols;
    cv2.height = H3 * SPINE.rows;
    const x = cv2.getContext("2d"), r = seeded(1847);
    const gold = (y0, y1) => {
      const g2 = x.createLinearGradient(0, y0, 0, y1);
      g2.addColorStop(0, "#f3d98f");
      g2.addColorStop(0.5, "#c79a45");
      g2.addColorStop(1, "#8a6528");
      return g2;
    };
    const fit = (t, w, h, max) => {
      let s2 = max;
      x.font = `${s2}px ${SERIF}`;
      const m = x.measureText(t).width;
      if (m > w) s2 = Math.max(8, s2 * w / m);
      return Math.min(s2, h);
    };
    for (let c = 0; c < SPINE.cols * SPINE.rows; c++) {
      const X02 = c % SPINE.cols * W4, Y0 = Math.floor(c / SPINE.cols) * H3, set = c >= SPINE.singles ? SETS[Math.floor((c - SPINE.singles) / SPINE.vols)] : null, vol = (c - SPINE.singles) % SPINE.vols, [au, ti] = set ? [set[0], set[1]] : TITLES[c % TITLES.length], kind = set ? 4 : Math.floor(r() * 4);
      const base3 = set ? set[2].match(/\w\w/g).map((h) => parseInt(h, 16)) : BASE[c % 5].map((v) => v * (0.78 + 0.42 * r())), light = base3[0] + base3[1] + base3[2] > 420, ink = light ? "#2a1d14" : null;
      x.save();
      x.translate(X02, Y0);
      x.beginPath();
      x.rect(0, 0, W4, H3);
      x.clip();
      x.fillStyle = rgb(base3);
      x.fillRect(0, 0, W4, H3);
      for (let i = 0; i < 260; i++) {
        x.globalAlpha = 0.06 + 0.06 * r();
        x.fillStyle = r() < 0.5 ? "#000" : "#fff";
        x.fillRect(r() * W4, r() * H3, 1 + r() * 3, 1 + r() * (kind === 1 ? 1 : 6));
      }
      x.globalAlpha = 1;
      const sh = x.createLinearGradient(0, 0, W4, 0);
      sh.addColorStop(0, "rgba(0,0,0,.45)");
      sh.addColorStop(0.22, "rgba(0,0,0,0)");
      sh.addColorStop(0.55, "rgba(255,255,255,.08)");
      sh.addColorStop(0.8, "rgba(0,0,0,0)");
      sh.addColorStop(1, "rgba(0,0,0,.5)");
      x.fillStyle = sh;
      x.fillRect(0, 0, W4, H3);
      const rule = (y, h = 3) => {
        x.fillStyle = ink || gold(y, y + h);
        x.fillRect(4, y, W4 - 8, h);
      }, band = (y) => {
        x.fillStyle = "rgba(0,0,0,.45)";
        x.fillRect(0, y + 7, W4, 4);
        x.fillStyle = "rgba(255,255,255,.22)";
        x.fillRect(0, y, W4, 3);
        rule(y - 5, 2);
        rule(y + 13, 2);
      };
      let t0 = 120, t1 = 440;
      if (kind === 0) {
        for (const y of [40, 470]) band(y);
        x.fillStyle = "#1c1210";
        x.fillRect(5, 112, W4 - 10, 300);
        x.strokeStyle = "#b08a44";
        x.lineWidth = 2;
        x.strokeRect(8, 116, W4 - 16, 292);
        t0 = 124;
        t1 = 404;
      } else if (kind === 1) {
        for (const y of [18, 26, 486, 494]) rule(y, 2);
      } else if (kind === 2) {
        x.fillStyle = light ? "#5c2a20" : "#e8dcbc";
        x.fillRect(0, 22, W4, 70);
        rule(18, 2);
        rule(94, 2);
        x.fillStyle = light ? "#e8dcbc" : "#2a1d14";
        const s3 = fit(au, W4 - 12, 22, 18);
        x.font = `${s3}px ${SERIF}`;
        x.textAlign = "center";
        x.fillText(au.length > 7 ? au.slice(0, 6) + "." : au, W4 / 2, 62);
        t0 = 110;
      } else {
        for (const y of [30, 468]) {
          rule(y, 3);
          rule(y + 7, 1);
          for (const q of [-1, 1]) {
            x.fillStyle = ink || gold(y, y + 30);
            x.beginPath();
            x.ellipse(W4 / 2 + q * 9, y + (y < 100 ? 20 : -14), 5, 3, q * 0.6, 0, 7);
            x.fill();
          }
        }
      }
      if (set) {
        for (const y of [24, 488]) rule(y, 3);
        x.fillStyle = "#1c1210";
        x.fillRect(4, 60, W4 - 8, 58);
        x.fillStyle = gold(60, 118);
        x.textAlign = "center";
        x.font = `bold 30px ${SERIF}`;
        x.fillText(ROMAN[vol], W4 / 2, 102);
        x.font = `13px ${SERIF}`;
        x.fillText(au.slice(0, 7), W4 / 2, 50);
        t0 = 140;
        t1 = 470;
      }
      const latin = /^[A-Z]/.test(ti), text = set ? ti : ti, len2 = t1 - t0;
      x.save();
      x.translate(W4 / 2, latin ? t0 : t1);
      x.rotate(latin ? Math.PI / 2 : -Math.PI / 2);
      x.textAlign = "left";
      x.textBaseline = "middle";
      let s2 = fit(text, len2, 30, 30), L = [text];
      if (s2 < 17 && text.includes(" ")) {
        const w = text.split(" "), m = Math.ceil(w.length / 2);
        L = [w.slice(0, m).join(" "), w.slice(m).join(" ")];
        s2 = Math.min(...L.map((t) => fit(t, len2, 22, 22)));
      }
      x.fillStyle = ink || gold(-20, 20);
      x.font = `${s2}px ${SERIF}`;
      L.forEach((t, i) => {
        const w = x.measureText(t).width;
        x.fillText(t, (len2 - w) / 2, (i - (L.length - 1) / 2) * s2 * 1.05);
      });
      if (kind !== 2 && !set) {
        x.font = `${Math.min(14, s2 * 0.6)}px ${SERIF}`;
        x.globalAlpha = 0.85;
        const a = au.length > 12 ? au.split(" ").pop() : au;
      }
      x.restore();
      x.restore();
    }
    return cv2;
  }
  function folio(cv, spread = 0) {
    const W4 = cv.width = 2048, H3 = cv.height = 1418, x = cv.getContext("2d"), r = seeded(31 + spread);
    x.fillStyle = "#e9dfc4";
    x.fillRect(0, 0, W4, H3);
    for (let i = 0; i < 1600; i++) {
      x.globalAlpha = 0.035;
      x.fillStyle = r() < 0.6 ? "#8a6a3a" : "#fff";
      x.beginPath();
      x.arc(r() * W4, r() * H3, 2 + r() * 22, 0, 7);
      x.fill();
    }
    x.globalAlpha = 1;
    const gut = x.createLinearGradient(W4 / 2 - 170, 0, W4 / 2 + 170, 0);
    gut.addColorStop(0, "rgba(90,60,30,0)");
    gut.addColorStop(0.47, "rgba(90,60,30,.28)");
    gut.addColorStop(0.5, "rgba(60,40,20,.42)");
    gut.addColorStop(0.53, "rgba(90,60,30,.28)");
    gut.addColorStop(1, "rgba(90,60,30,0)");
    x.fillStyle = gut;
    x.fillRect(W4 / 2 - 170, 0, 340, H3);
    for (const side of [0, 1]) {
      const [no, text] = BOOK[spread % SPREADS * 2 + side], L = side ? W4 / 2 + 140 : 120, R3 = side ? W4 - 120 : W4 / 2 - 140, w = R3 - L, ink = "#2b2119";
      x.fillStyle = "#6d4c30";
      x.textAlign = "center";
      x.font = `italic 40px ${SERIF}`;
      x.fillText(side ? "Книга " + no.split(",")[0] : "К себе", (L + R3) / 2, 130);
      x.fillRect(L + w * 0.3, 154, w * 0.4, 2);
      x.fillStyle = "#8b2a1e";
      x.font = `600 54px ${SERIF}`;
      x.fillText(no, (L + R3) / 2, 262);
      const size = 66, lh = 96, cap = text[0], rest = text.slice(1);
      x.font = `${size}px ${SERIF}`;
      x.textAlign = "left";
      const words = rest.split(" "), lines = [];
      let line = "", y = 380, first = true, indent = 150;
      for (const word of words) {
        const max = w - (lines.length < 2 ? indent : 0), t = line ? line + " " + word : word;
        if (x.measureText(t).width > max && line) {
          lines.push(line);
          line = word;
        } else line = t;
      }
      lines.push(line);
      x.fillStyle = "#8b2a1e";
      x.font = `600 190px ${SERIF}`;
      x.fillText(cap, L, y + 106);
      x.font = `${size}px ${SERIF}`;
      x.fillStyle = ink;
      lines.forEach((t, i) => {
        const left = L + (i < 2 ? indent : 0), max = R3 - left, ws = t.split(" ");
        if (i < lines.length - 1 && ws.length > 1) {
          const sp = (max - ws.reduce((s2, q) => s2 + x.measureText(q).width, 0)) / (ws.length - 1);
          let px = left;
          for (const q of ws) {
            x.fillText(q, px, y + i * lh);
            px += x.measureText(q).width + sp;
          }
        } else x.fillText(t, left, y + i * lh);
      });
      x.fillStyle = "#6d4c30";
      x.textAlign = "center";
      x.font = `32px ${SERIF}`;
      x.fillText(String(17 + spread * 2 + side), (L + R3) / 2, H3 - 90);
      x.font = `54px ${SERIF}`;
      x.fillText("❧", (L + R3) / 2, Math.min(H3 - 190, y + lines.length * lh + 70));
    }
    return cv;
  }
  var KEYS = ["ЯЧСМИТЬБЮ,", "ФЫВАПРОЛДЖ", "ЙЦУКЕНГШЩЗ", "1234567890"];
  function typeKeys(cv) {
    const S5 = 128, W4 = cv.width = S5 * 10, H3 = cv.height = S5 * 4, x = cv.getContext("2d");
    x.fillStyle = "#e9e1cb";
    x.fillRect(0, 0, W4, H3);
    KEYS.forEach(
      (row, j) => [...row].forEach((ch, i) => {
        const cx = i * S5 + S5 / 2, cy = j * S5 + S5 / 2, g2 = x.createRadialGradient(cx - 14, cy - 18, 6, cx, cy, S5 / 2);
        g2.addColorStop(0, "#fbf6e8");
        g2.addColorStop(0.8, "#e5dcc2");
        g2.addColorStop(1, "#b9ad8e");
        x.fillStyle = g2;
        x.beginPath();
        x.arc(cx, cy, S5 / 2, 0, 7);
        x.fill();
        x.strokeStyle = "#1c1612";
        x.lineWidth = 7;
        x.beginPath();
        x.arc(cx, cy, S5 * 0.42, 0, 7);
        x.stroke();
        x.fillStyle = "#1c1612";
        x.textAlign = "center";
        x.textBaseline = "middle";
        x.font = `bold ${ch === "," ? 72 : 60}px ${SERIF}`;
        x.fillText(ch, cx, cy + 3);
      })
    );
    return cv;
  }

  // src/rooms/bedroom.js
  var T = Math.PI / 2;
  var UP = 3.6;
  var windowsOf = [[-9.9, 8.925, Math.PI], [-5.9, 8.925, Math.PI], [-12.05, 1.9, T], [-12.05, 7.1, T]];
  var sm = (t) => {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  };
  var mix = (a, b2, t) => a + (b2 - a) * t;
  var soft = (M2, w, h, d, r, x = 0, y = 0, z = 0, puff = 0, seg = Math.min(w, h, d) < 0.07 ? 1 : 2) => M2.rbox(w, h, d, r, x, y, z, puff, seg);
  function cloth(M2, hx, z0, z1, top2, drop, { nu = 60, nv = 50, foot: foot3 = true, amp = 1, wave = 6e-3, seed = 0 } = {}) {
    const R3 = 0.055;
    M2.surface(
      (s2, t) => {
        const u = (0.5 - s2) * 2 * (hx + drop), v = z0 + t * (z1 - z0 + (foot3 ? drop : 0)), qx = Math.max(-hx, Math.min(hx, u)), qz = Math.min(z1, v), dx = u - qx, dz = v - qz, d = Math.hypot(dx, dz);
        if (d < 1e-6) return [u, top2 + wave * (Math.sin(u * 5 + v * 3 + seed) + Math.sin(v * 9 - u * 4 + seed * 2)), v];
        const a = Math.min(d / R3, T), k = sm(d / drop), p = qx * Math.sign(dz || 1) + qz * Math.sign(dx || 1) + Math.atan2(dz, Math.abs(dx)) * 0.16, o = R3 * Math.sin(a) + amp * k * (0.022 + 0.02 * Math.sin(p * 21 + seed) + 0.012 * Math.sin(p * 38 + 1 + seed));
        return [
          qx + dx / d * o,
          Math.max(
            0.03,
            top2 + wave * (Math.sin(qx * 5 + qz * 3 + seed) + Math.sin(qz * 9 - qx * 4 + seed * 2)) * (1 - k) - R3 * (1 - Math.cos(a)) - Math.max(0, d - R3 * T)
          ),
          qz + dz / d * o
        ];
      },
      nu,
      nv,
      2 * (hx + drop),
      z1 - z0 + drop
    );
  }
  function pillow(M2, mat, w, h, th, n2 = 9) {
    M2.mat(mat);
    for (const q of [1, -1])
      M2.surface(
        (s2, t) => {
          const X = (s2 * 2 - 1) * q, Y = t * 2 - 1, k = Math.max(0, (1 - X * X) * (1 - Y * Y));
          return [
            X * w / 2 * (1 - 0.07 * (1 - Y * Y)),
            h / 2 + Y * h / 2 * (1 - 0.07 * (1 - X * X)),
            q * th / 2 * k ** 0.42
          ];
        },
        n2,
        n2,
        w,
        h
      );
  }
  function rail(M2, path, height, th, y0, nu) {
    M2.surface(
      (s2, t) => {
        const e = 1e-3, p = path(s2), a = path(s2 - e), b2 = path(s2 + e), l = Math.hypot(b2[0] - a[0], b2[1] - a[1]) || 1, n2 = [-(b2[1] - a[1]) / l, (b2[0] - a[0]) / l], H3 = height(s2), r = th / 2;
        let o, y;
        if (t < 0.35) {
          o = r;
          y = mix(y0, H3 - r, t / 0.35);
        } else if (t < 0.65) {
          const q = (t - 0.35) / 0.3 * Math.PI;
          o = r * Math.cos(q);
          y = H3 - r + r * Math.sin(q);
        } else {
          o = -r;
          y = mix(H3 - r, y0, (t - 0.65) / 0.35);
        }
        return [p[0] + n2[0] * o, y, p[1] + n2[1] * o];
      },
      nu,
      16,
      1.4,
      1.2
    );
  }
  var legs = (M2, xs, zs, h, r = 0.024, mat = "woodDark") => {
    M2.mat(mat);
    for (const x of xs)
      for (const z of zs)
        M2.lathe([[r * 0.55, 0], [r * 0.75, h * 0.12], [r, h * 0.85], [r * 1.25, h * 0.9], [r * 1.25, h]], 8, x, 0, z);
  };
  function book(M2, mat, w, h, d) {
    M2.mat(mat).box(w, 4e-3, d);
    M2.box(w, 4e-3, d, 0, h - 4e-3, 0);
    M2.box(5e-3, h, d, -w / 2 + 25e-4, 0, 0);
    M2.mat("paper").box(w - 0.012, h - 8e-3, d - 0.01, 2e-3, 4e-3, 0, "rkf");
  }
  function front(M2, mat, x, y, z, w, h, knobs = [0], ky = 0.5) {
    M2.mat(mat).box(w, h, 0.016, x, y, z + 8e-3, "lrtbf", 0.6);
    const m = Math.min(0.045, h * 0.2);
    panelFrame(M2, x - w / 2 + m, y + m, x + w / 2 - m, y + h - m, z + 0.016, 0.022, 8e-3);
    M2.mat("gold");
    for (const k of knobs)
      M2.at(
        x + k,
        y + h * ky,
        z + 0.016,
        0,
        () => M2.tilt(
          0,
          T,
          () => M2.lathe([[6e-3, 0], [6e-3, 0.012], [0.014, 0.02], [0.012, 0.03], [0, 0.034]], 9)
        )
      );
  }
  function dado(M2, a, b2, wins, { mat = "trim", cap = "trim", h = 0.9, low = 0.622, frames: frames2 = true } = {}) {
    const part2 = (u, v, H3, full) => {
      if (v - u < 0.04) return;
      const w = v - u, c2 = (u + v) / 2;
      M2.mat(mat).box(w, H3 - 0.02, 0.012, c2, 0, 6e-3, "lrtf", 0.42);
      M2.mat(cap);
      if (full) {
        M2.box(w, 0.045, 0.045, c2, H3 - 0.02, 0.0225, "lrtbf", 0.42);
        M2.box(w, 0.02, 0.028, c2, H3 - 0.04, 0.014, "lrbf", 0.42);
      }
      M2.box(w, 0.16, 0.028, c2, 0, 0.014, "lrtf", 0.42);
      if (frames2 && w > 0.3) {
        const n2 = Math.max(1, Math.round(w / 1.15)), q = w / n2;
        for (let i = 0; i < n2; i++)
          panelFrame(M2, u + i * q + 0.07, 0.23, u + (i + 1) * q - 0.07, H3 - 0.1, 0.012, 0.035, 0.014);
      }
    };
    let c = a;
    for (const x of [...wins].sort((p, q) => p - q)) {
      part2(c, x - 0.83, h, true);
      part2(x - 0.83, x + 0.83, low, false);
      c = x + 0.83;
    }
    part2(c, b2, h, true);
  }
  function lampShade(M2, y, r0, r1, h) {
    M2.mat("shade").lathe([[r0, y], [r1, y + h]], 24);
    M2.mat("bulb").ball(0.026, 10, 0, y + h * 0.35, 0);
  }
  var bedroom_default = {
    zone: "bedroom",
    text: "Кровать под лёгким балдахином стоит на оси двери: проснувшись, видишь всю комнату. Утро проводят у туалетного столика, вечер — на кушетке у южного окна.",
    items: [
      {
        id: "bedroom-breast",
        title: "Выступ дымохода",
        type: "breast",
        x: -11.825,
        z: 4.5,
        ry: T,
        w: 2,
        d: 0.45,
        h: 3.3
      },
      {
        id: "bedroom-canopy",
        title: "Балдахин",
        type: "canopy",
        x: -11.6,
        z: 4.5,
        ry: T,
        w: 2.2,
        d: 0.9,
        h: 2.8,
        solid: false
      },
      { id: "bed", title: "Кровать", type: "bed", x: -10.49, z: 4.5, ry: T, w: 1.92, d: 2.2, h: 1.36 },
      { id: "nightstand-n", title: "Тумба", type: "nightstand", x: -11.53, z: 3.17, ry: T, w: 0.48, d: 0.42, h: 0.62 },
      { id: "nightstand-s", title: "Тумба", type: "nightstand", x: -11.53, z: 5.83, ry: T, w: 0.48, d: 0.42, h: 0.62 },
      { id: "bed-bench", title: "Банкетка", type: "bench", x: -9.02, z: 4.5, ry: T, w: 1.4, d: 0.46, h: 0.5 },
      { id: "bedroom-rug", title: "Ковёр", type: "rug", x: -9.6, z: 4.5, ry: T, w: 4.2, d: 3.6, h: 0.012, solid: false },
      { id: "wardrobe", title: "Платяной шкаф", type: "wardrobe", x: -8.5, z: 0.43, w: 2.5, d: 0.62, h: 2.6 },
      { id: "dresser", title: "Комод", type: "dresser", x: -4, z: 1.75, ry: -T, w: 1.5, d: 0.52, h: 0.9 },
      {
        id: "dresser-mirror",
        title: "Зеркало над комодом",
        type: "mirror",
        x: -3.74,
        z: 1.75,
        y: 1.12,
        ry: -T,
        w: 1.1,
        d: 0.07,
        h: 1.4
      },
      { id: "vanity", title: "Туалетный столик", type: "vanity", x: -7.9, z: 8.6, ry: Math.PI, w: 1.2, d: 0.52, h: 1.62 },
      {
        id: "vanity-stool",
        title: "Пуф у столика",
        type: "stool",
        x: -7.9,
        z: 7.95,
        w: 0.5,
        d: 0.5,
        h: 0.46,
        round: true
      },
      { id: "chaise", title: "Кушетка", type: "chaise", x: -5.75, z: 7.85, ry: Math.PI, w: 1.8, d: 0.8, h: 0.86 },
      {
        id: "bedroom-chair",
        title: "Кресло",
        type: "chair",
        x: -4.6,
        z: 6.25,
        ry: -2,
        w: 0.84,
        d: 0.84,
        h: 0.84,
        round: true
      },
      {
        id: "bedroom-table",
        title: "Столик",
        type: "sidetable",
        x: -5.85,
        z: 6.72,
        w: 0.5,
        d: 0.5,
        h: 0.56,
        round: true
      },
      { id: "bedroom-lamp", title: "Торшер", type: "floorlamp", x: -4.25, z: 8.35, w: 0.4, d: 0.4, h: 1.65, round: true },
      { id: "bedroom-rug-small", type: "ruground", x: -5.6, z: 7, w: 2.7, d: 2.7, h: 0.012, solid: false },
      { id: "bedroom-urn", title: "Ваза на колонне", type: "urn", x: -11.45, z: 8.4, w: 0.42, d: 0.42, h: 1.9 },
      { id: "bedroom-plant", title: "Олива", type: "plant", x: -11.45, z: 0.72, w: 0.6, d: 0.6, h: 2.1, round: true },
      {
        id: "bedroom-art",
        title: "Море после дождя",
        type: "sea",
        x: -3.735,
        z: 6.75,
        y: 1.2,
        ry: -T,
        w: 1.6,
        d: 0.07,
        h: 1.15
      },
      { id: "bedroom-print", title: "Папоротник", type: "fern", x: -6.5, z: 0.135, y: 1.25, w: 0.62, d: 0.06, h: 0.82 },
      {
        id: "bedroom-chandelier",
        title: "Люстра",
        type: "chandelier",
        x: -7.6,
        z: 4.5,
        y: 2.05,
        w: 0.95,
        d: 0.95,
        h: 1.25,
        solid: false
      },
      { id: "bedroom-curtains", type: "curtains", x: 0, z: 0, w: 8, d: 9, h: 2.98, solid: false },
      { id: "bedroom-panels", type: "panels", x: 0, z: 0, w: 8, d: 9, h: 0.9, solid: false }
    ],
    build: {
      // Дымоход гостиной проходит за изголовьем: короб с карнизом, плинтусом и рамкой молдинга.
      breast(M2, it) {
        const w = it.w, d = it.d, H3 = it.h;
        M2.mat("wallBedroom").box(w, H3, d, 0, 0, 0, "lrf");
        const path = [[-w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2]];
        M2.mat("trim").molding(
          [
            [0, -0.2],
            [0.018, -0.2],
            [0.018, -0.165],
            [0.045, -0.14],
            [0.06, -0.09],
            [0.1, -0.055],
            [0.13, -0.045],
            [0.13, -0.015],
            [0.15, -0.015],
            [0.15, 0]
          ],
          path,
          H3,
          false,
          0.5
        );
        M2.molding([[0.022, 0], [0.022, 0.13], [0.012, 0.15], [0.012, 0.165], [0, 0.175]], path, 0, false, 0.6);
      },
      // Полукруглая корона и полотнища, подхваченные у изголовья.
      canopy(M2) {
        const y = 2.66, r = 0.4, edge2 = (Y) => mix(0.9, 0.35, Math.max(0, (Y - 1.5) / (y - 1.5)) ** 1.2);
        M2.mat("gold").lathe(
          [
            [0, 0.012],
            [r - 0.05, 0.012],
            [r - 0.05, 0],
            [r - 0.02, 0],
            [r, 0.02],
            [r - 0.012, 0.045],
            [r - 0.012, 0.095],
            [r + 0.02, 0.115],
            [r + 0.035, 0.14],
            [r + 0.035, 0.155],
            [0, 0.165]
          ],
          20,
          0,
          y,
          5e-3,
          -T,
          T
        );
        for (let i = 0; i < 7; i++) {
          const a = -1.35 + i * 0.45;
          M2.at(
            Math.sin(a) * (r + 0.02),
            y + 0.15,
            Math.cos(a) * (r + 0.02),
            a,
            () => M2.lathe([[0, 0], [0.018, 6e-3], [0.026, 0.03], [0.012, 0.065], [0, 0.085]], 6)
          );
        }
        M2.mat("bedSilk");
        M2.surface(
          (a, t) => {
            const x = (a - 0.5) * 2, Y = 1.15 + t * (y - 1.14);
            return [x * edge2(Y), Y, 0.024 + 0.014 * Math.sin(a * 60)];
          },
          50,
          7,
          1.4,
          1.5
        );
        for (const s2 of [-1, 1]) {
          M2.mat("bedSilk").surface(
            (a, t) => {
              const u = s2 > 0 ? a : 1 - a, Y = 0.02 + t * (y - 0.01), tie = 1.5, up = sm((Y - tie) / (y - tie)), lo = sm((tie - Y) / 0.9), ph = mix(0.5, 1.5, u), top2 = [Math.sin(ph) * (r - 0.055), Math.cos(ph) * (r - 0.055)], g2 = [mix(0.78, 0.98, u), 0.1 - 0.03 * u], bot = [mix(0.94, 1.08, u), 0.12 - 0.05 * u];
              const sag = 0.1 * Math.sin(Math.PI * up) * (1 - u * 0.5), f = 0.02 * Math.sin(u * 4.5 * 2 * Math.PI) * (0.5 + 0.7 * up + 0.4 * lo), b2 = Y > tie ? [mix(g2[0], top2[0], up ** 1.2), mix(g2[1], top2[1], up)] : [mix(g2[0], bot[0], lo), mix(g2[1], bot[1], lo)];
              return [s2 * (b2[0] + f * 0.35), Y - sag * 0.4 * Math.sin(Math.PI * u), b2[1] + f + sag * 0.35];
            },
            28,
            14,
            0.8,
            y
          );
          M2.mat("gold").at(s2 * 0.93, 1.5, 0.075, 0, () => {
            M2.tube(
              Array.from({ length: 14 }, (_, i) => {
                const a = i / 14 * 2 * Math.PI;
                return [Math.cos(a) * 0.075, 0.012 * Math.cos(a), Math.sin(a) * 0.05];
              }),
              0.011,
              6,
              true
            );
            M2.at(
              s2 * 0.03,
              0,
              0.055,
              0,
              () => M2.tilt(
                0,
                T,
                () => M2.lathe([[0.012, -0.02], [0.034, 0], [0.028, 0.012], [0, 0.02]], 14)
              )
            );
          });
        }
      },
      // Кровать 1,8 × 2,1: рама, матрас, простёганное покрывало, плед, подушки в три ряда.
      bed(M2, it) {
        const zb = -it.d / 2, zf = it.d / 2 - 0.05, hx = 0.88;
        M2.mat("woodDark").box(1.72, 0.2, 2.02, 0, 0.12, 0.04);
        for (const x of [-0.82, 0.82])
          for (const z of [-0.9, 1])
            M2.lathe([[0.022, 0], [0.036, 0.05], [0.03, 0.12]], 10, x, 0, z);
        const W4 = 1.84, top2 = (x) => 1.16 + 0.18 * Math.cos(Math.min(1, Math.abs(x) / 0.86) * T) ** 0.8, zh = zb + 0.05;
        M2.mat("bedSmoke").surface(
          (s2, t) => {
            const x = (s2 - 0.5) * (W4 - 0.12), H3 = top2(x) - 0.05, y = 0.28 + t * (H3 - 0.28), e = Math.min(1, Math.min(0.5 - Math.abs(s2 - 0.5), (1 - t) * 0.5) * 14), gx = x / 0.23, gy = (y - 0.42) / 0.2, a = Math.abs(Math.sin((gx + gy) * T)), b2 = Math.abs(Math.sin((gx - gy) * T));
            return [x, y, zh + 0.01 + 0.055 * Math.sqrt(Math.max(0, e)) * (0.45 + 0.55 * Math.sqrt(Math.min(a, b2)))];
          },
          56,
          22,
          W4,
          1
        );
        M2.mat("bedSmoke").box(W4 - 0.04, 0.9, 0.05, 0, 0.2, zh - 0.02, "lrk");
        M2.mat("gold").tube(
          [
            [-W4 / 2 + 0.03, 0.2, zh + 0.012],
            [-W4 / 2 + 0.03, 0.7, zh + 0.012],
            ...Array.from({ length: 19 }, (_, i) => {
              const x = -W4 / 2 + 0.03 + (W4 - 0.06) * i / 18;
              return [x, top2(x), zh + 0.012];
            }),
            [W4 / 2 - 0.03, 0.7, zh + 0.012],
            [W4 / 2 - 0.03, 0.2, zh + 0.012]
          ],
          0.022,
          6
        );
        M2.mat("bedSmoke").surface(
          (s2, t) => {
            const x = (0.5 - s2) * (W4 - 0.08);
            return [x, 0.2 + t * (top2(x) - 0.2), zh - 0.012];
          },
          18,
          4,
          W4,
          1
        );
        const z0 = zb + 0.16;
        soft(M2.mat("bedSheet"), 1.78, 0.28, 2.02, 0.07, 0, 0.31, z0 + 1, 0.012);
        M2.mat("bedQuilt");
        cloth(M2, hx + 0.015, z0 + 0.62, z0 + 1.96, 0.615, 0.4, { nu: 50, nv: 34, seed: 1 });
        M2.mat("bedSheet");
        cloth(M2, hx + 0.03, z0 + 0.52, z0 + 0.8, 0.632, 0.3, { nu: 44, nv: 5, foot: false, amp: 0.8, seed: 1 });
        soft(M2.mat("bedSheet"), 1.76, 0.05, 0.1, 0.024, 0, 0.594, z0 + 0.54);
        M2.mat("bedRose");
        cloth(M2, hx + 0.04, z0 + 1.28, z0 + 1.72, 0.636, 0.33, { nu: 46, nv: 7, foot: false, amp: 1.1, seed: 1 });
        const P2 = (mat, x, z, y, w, h, th, lean, ry = 0) => M2.at(x, y, z, ry, () => M2.tilt(0, lean, () => pillow(M2, mat, w, h, th)));
        for (const s2 of [-1, 1]) {
          P2("bedQuilt", s2 * 0.43, z0 + 0.13, 0.59, 0.76, 0.62, 0.2, -0.2, 0);
          P2("bedSheet", s2 * 0.42, z0 + 0.32, 0.585, 0.7, 0.44, 0.19, -0.5, s2 * -0.04);
          P2("bedRose", s2 * 0.3, z0 + 0.5, 0.6, 0.42, 0.4, 0.15, -0.5, s2 * -0.14);
        }
        P2("bedSmoke", 0, z0 + 0.64, 0.61, 0.5, 0.28, 0.14, -0.45);
      },
      nightstand(M2, it) {
        const w = it.w, d = it.d;
        legs(M2, [-0.2, 0.2], [-0.17, 0.17], 0.16, 0.02, "gold");
        M2.mat("wood").box(w - 0.03, 0.03, d - 0.03, 0, 0.16, 0);
        M2.box(0.025, 0.4, d - 0.04, -w / 2 + 0.03, 0.18, 0);
        M2.box(0.025, 0.4, d - 0.04, w / 2 - 0.03, 0.18, 0);
        M2.box(w - 0.06, 0.4, 0.012, 0, 0.18, -d / 2 + 0.03);
        M2.box(w - 0.06, 0.17, d - 0.05, 0, 0.41, -5e-3, "bf");
        front(M2, "wood", 0, 0.42, d / 2 - 0.028, w - 0.09, 0.15);
        soft(M2.mat("marble"), w, 0.026, d, 0.01, 0, 0.594, 0);
        const n2 = it.id.endsWith("-n");
        M2.at(-0.02, 0.19, 0, 0.1, () => {
          book(M2, "book3", 0.24, 0.035, 0.3);
          M2.at(0, 0.035, 0, 0.12, () => book(M2, "book5", 0.22, 0.03, 0.27));
        });
        M2.at(n2 ? -0.06 : 0.06, 0.62, -0.06, 0, () => {
          M2.mat("porcelain").lathe(
            [
              [0, 0],
              [0.055, 0],
              [0.055, 0.012],
              [0.03, 0.03],
              [0.07, 0.1],
              [0.075, 0.15],
              [0.03, 0.22],
              [0.018, 0.25],
              [0, 0.25]
            ],
            18
          );
          M2.mat("gold").cyl(7e-3, 7e-3, 0.14, 6, 0, 0.25, 0);
          lampShade(M2, 0.32, 0.165, 0.11, 0.21);
        });
        if (n2) M2.at(0.13, 0.62, 0.09, 0.4, () => book(M2, "book1", 0.13, 0.025, 0.19));
        else {
          M2.mat("crystal").lathe(
            [[0, 4e-3], [0.03, 4e-3], [0.034, 0.1], [0.031, 0.1], [0.028, 0.012], [0, 0.012]],
            14,
            -0.13,
            0.62,
            0.08
          );
          M2.mat("gold").lathe([[0, 0], [0.045, 0], [0.05, 6e-3], [0, 6e-3]], 16, -0.13, 0.616, 0.08);
        }
      },
      bench(M2) {
        M2.mat("woodDark");
        for (const x of [-0.6, 0.6])
          for (const z of [-1, 1])
            M2.tube(
              [[x, 0, z * 0.2], [x, 0.14, z * 0.1], [x, 0.24, 0], [x, 0.36, -z * 0.17]],
              [0.015, 0.019, 0.022, 0.018],
              8
            );
        for (const x of [-0.6, 0.6]) {
          M2.at(
            x,
            0.24,
            0,
            T,
            () => M2.tilt(
              0,
              T,
              () => M2.mat("gold").lathe([[0, -0.026], [0.024, -0.024], [0.024, 0.024], [0, 0.026]], 12)
            )
          );
        }
        M2.mat("woodDark").tube([[-0.6, 0.24, 0], [0, 0.24, 0], [0.6, 0.24, 0]], 0.012, 8);
        M2.box(1.34, 0.035, 0.42, 0, 0.35, 0);
        soft(M2.mat("bedRose"), 1.38, 0.12, 0.45, 0.045, 0, 0.375, 0, 0.015);
        M2.mat("bedSheet").at(
          0.38,
          0,
          0,
          0,
          () => M2.surface(
            (s2, t) => {
              const q = (0.5 - t) * 2, a = Math.abs(q), z = 0.238 * Math.min(1, a * 1.7) * Math.sign(q), y = 0.516 - Math.max(0, a - 0.59) * 0.75 + 6e-3 * Math.sin(s2 * 9);
              return [(s2 - 0.5) * 0.36, y, z];
            },
            8,
            24,
            0.36,
            0.9
          )
        );
      },
      rug(M2, it) {
        const k = M2.mat("rugBedroom").batch(), a = k.uv.length;
        M2.box(it.w, 0.012, it.d, 0, 0, 0, "lrtkf");
        for (let i = a; i < k.uv.length; i += 2) {
          k.uv[i] /= it.w;
          k.uv[i + 1] /= it.d;
        }
      },
      ruground(M2, it) {
        const r = it.w / 2, k = M2.mat("rugRound").batch(), p0 = k.pos.length;
        for (let i = 0; i < 5; i++)
          M2.lathe(
            [
              [r * (i + 1) / 5, 0.011],
              [r * i / 5, 0.0111]
            ],
            34
          );
        M2.lathe([[r, 0], [r, 0.011]], 34);
        const n2 = (k.pos.length - p0) / 3, b2 = p0 / 3;
        for (let i = 0; i < n2; i++) {
          k.uv[(b2 + i) * 2] = 0.5 + (k.pos[p0 + i * 3] - it.x) / it.w;
          k.uv[(b2 + i) * 2 + 1] = 0.5 + (k.pos[p0 + i * 3 + 2] - it.z) / it.w;
        }
      },
      wardrobe(M2, it) {
        const w = it.w, h = it.h, d = it.d, f = d / 2 - 0.05;
        M2.mat("bedPaint").box(w - 0.06, 0.12, d - 0.07, 0, 0, -0.01, "lrf");
        M2.box(w - 0.02, h - 0.3, d - 0.05, 0, 0.12, -0.025, "lrf");
        const prof = [
          [-0.02, 0],
          [0.012, 0],
          [0.012, 0.05],
          [0.03, 0.07],
          [0.055, 0.12],
          [0.055, 0.15],
          [0.075, 0.165],
          [0.075, 0.18]
        ];
        M2.molding(
          prof,
          [
            [-w / 2 + 0.075, -d / 2],
            [-w / 2 + 0.075, d / 2 - 0.075],
            [w / 2 - 0.075, d / 2 - 0.075],
            [w / 2 - 0.075, -d / 2]
          ],
          h - 0.18,
          false,
          0.5
        );
        M2.box(w, 2e-3, d, 0, h - 2e-3, 0, "t");
        const q = (w - 0.1) / 4;
        for (let i = 0; i < 4; i++) {
          const x = -w / 2 + 0.05 + q * (i + 0.5), k = i % 2 ? -1 : 1;
          M2.mat("bedPaint").box(q - 0.012, h - 0.72, 0.02, x, 0.5, f + 0.01, "lrtbf");
          for (const [a, b2] of [[0.54, 1.02], [1.08, h - 0.28]])
            panelFrame(M2, x - q / 2 + 0.06, a, x + q / 2 - 0.06, b2, f + 0.02, 0.03, 0.012);
          M2.mat("gold").tube(
            [
              [x + k * (q / 2 - 0.035), 1, f + 0.02],
              [x + k * (q / 2 - 0.035), 1.01, f + 0.045],
              [x + k * (q / 2 - 0.035), 1.11, f + 0.045],
              [x + k * (q / 2 - 0.035), 1.12, f + 0.02]
            ],
            6e-3,
            6
          );
        }
        for (const s2 of [-1, 1]) front(M2, "bedPaint", s2 * (w / 4 - 0.025), 0.16, f, w / 2 - 0.07, 0.31, [-0.28, 0.28]);
        M2.mat("wickerBath").at(-0.55, h, -0.02, 0, () => {
          soft(M2, 0.62, 0.22, 0.4, 0.03);
          soft(M2, 0.64, 0.05, 0.42, 0.02, 0, 0.21, 0);
        });
        M2.at(0.62, h, -0.02, 0, () => {
          M2.mat("bedSmoke").cyl(0.19, 0.19, 0.2, 18);
          M2.cyl(0.2, 0.2, 0.05, 18, 0, 0.17, 0);
        });
      },
      // Комод с выпуклым фасадом из трёх рядов ящиков.
      dresser(M2, it) {
        const w = it.w, d = it.d, f = d / 2 - 0.04;
        legs(M2, [-0.68, 0.68], [-0.2, 0.19], 0.14, 0.03, "bedPaint");
        M2.mat("bedPaint").box(w - 0.04, 0.73, d - 0.04, 0, 0.14, -0.02, "lrkfb");
        M2.box(w, 0.03, d - 0.01, 0, 0.13, -5e-3);
        soft(M2.mat("marble"), w, 0.032, d, 0.012, 0, 0.868, 0);
        for (const [y, h] of [[0.18, 0.25], [0.445, 0.22], [0.68, 0.165]]) {
          if (h < 0.17) for (const s2 of [-1, 1]) front(M2, "bedPaint", s2 * 0.355, y, f, 0.69, h, [0]);
          else front(M2, "bedPaint", 0, y, f, 1.4, h, [-0.42, 0.42]);
        }
        M2.at(-0.52, 0.9, 0, 0, () => {
          M2.mat("cobalt").lathe(
            [
              [0, 0],
              [0.05, 0],
              [0.045, 0.015],
              [0.085, 0.09],
              [0.09, 0.15],
              [0.05, 0.22],
              [0.045, 0.25],
              [0.06, 0.27],
              [0.052, 0.27],
              [0, 0.24]
            ],
            18
          );
          const r = seeded(91);
          for (let i = 0; i < 11; i++) {
            const a = i * 2.4, q = 0.035 + 0.11 * Math.sqrt(i / 11), y = 0.42 - q * 0.7 + r() * 0.05;
            M2.mat("hedge").tube(
              [
                [Math.cos(a) * 0.02, 0.22, Math.sin(a) * 0.02],
                [Math.cos(a) * q * 0.6, 0.33, Math.sin(a) * q * 0.6],
                [Math.cos(a) * q, y, Math.sin(a) * q]
              ],
              35e-4,
              4
            );
            M2.mat(i % 3 ? "petalB" : "bedRose").ball(
              0.036 + r() * 0.012,
              6,
              Math.cos(a) * q,
              y + 0.015,
              Math.sin(a) * q,
              0.8
            );
          }
        });
        M2.at(0.34, 0.9, 0.04, 0.25, () => {
          soft(M2.mat("wood"), 0.28, 0.12, 0.19, 0.012, 0, 0, 0);
          M2.mat("gold").box(0.03, 0.035, 6e-3, 0, 0.055, 0.096);
          M2.mat("gold").tube([[-0.05, 0.121, 0], [-0.03, 0.142, 0], [0.03, 0.142, 0], [0.05, 0.121, 0]], 5e-3, 6);
        });
        M2.at(-0.12, 0.9, 0.1, 0.1, () => {
          soft(M2.mat("gold"), 0.3, 0.012, 0.18, 5e-3, 0, 0, 0);
          M2.mat("crystal").lathe(
            [[0, 0], [0.028, 0], [0.034, 0.03], [0.026, 0.065], [9e-3, 0.075], [9e-3, 0.09], [0, 0.09]],
            12,
            -0.07,
            0.013,
            -0.01
          );
          M2.mat("gold").ball(0.014, 8, -0.07, 0.112, -0.01);
          soft(M2.mat("crystal"), 0.045, 0.075, 0.03, 6e-3, 0.03, 0.013, 0.02);
          M2.mat("gold").cyl(9e-3, 9e-3, 0.02, 8, 0.03, 0.088, 0.02);
        });
      },
      mirror(M2, it) {
        M2.at(0, it.h / 2, -0.033, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, "mirror"));
      },
      sea(M2, it) {
        M2.at(0, it.h / 2, -0.033, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, "artSea"));
      },
      fern(M2, it) {
        M2.at(0, it.h / 2, -0.03, 0, () => framed(M2, it.w - 0.1, it.h - 0.1, "artFern", "woodDark", 0.05));
      },
      vanity(M2, it) {
        const w = it.w, d = it.d;
        legs(M2, [-w / 2 + 0.05, w / 2 - 0.05], [-d / 2 + 0.05, d / 2 - 0.05], 0.6, 0.026, "bedPaint");
        M2.mat("bedPaint").box(w - 0.05, 0.13, d - 0.05, 0, 0.6, 0, "lrkfb");
        soft(M2, w, 0.026, d, 0.01, 0, 0.73, 0);
        for (const x of [-0.39, 0.39]) front(M2, "bedPaint", x, 0.612, d / 2 - 0.025, 0.32, 0.105);
        front(M2, "bedPaint", 0, 0.612, d / 2 - 0.025, 0.42, 0.105, []);
        M2.at(0, 1.2, -d / 2 + 0.075, 0, () => {
          const E2 = (n3, a, b3, z) => Array.from({ length: n3 }, (_, i) => {
            const t = i / n3 * 2 * Math.PI;
            return [Math.sin(t) * a, Math.cos(t) * b3, z];
          });
          M2.mat("gold").tube(E2(28, 0.27, 0.36, 0), 0.017, 7, true);
          M2.mat("mirror");
          const b2 = M2.batch(), c = M2.v(b2, [0, 0, 4e-3], [0, 0, 1], 0.5, 0.5), n2 = 40, ids = E2(n2, 0.262, 0.352, 4e-3).map((p) => M2.v(b2, p, [0, 0, 1], 0.5 + p[0], 0.5 + p[1]));
          for (let i = 0; i < n2; i++) b2.idx.push(c, ids[(i + 1) % n2], ids[i]);
          M2.mat("bedPaint").surface(
            (s2, t) => {
              const a = s2 * 2 * Math.PI;
              return [-Math.sin(a) * 0.27 * t, Math.cos(a) * 0.36 * t, -0.012];
            },
            32,
            1
          );
          M2.mat("gold");
          for (const s2 of [-1, 1]) {
            M2.tube(
              [[s2 * 0.32, -0.44, 0], [s2 * 0.315, -0.2, 0], [s2 * 0.305, 0.02, 0]],
              [0.014, 0.01, 9e-3],
              8
            );
            M2.ball(0.017, 10, s2 * 0.305, 0.03, 0);
            M2.tube([[s2 * 0.305, 0, 0], [s2 * 0.28, 0, 0], [s2 * 0.265, 0, 0]], 6e-3, 6);
            M2.lathe([[0, 0], [0.05, 0], [0.045, 0.012], [0.015, 0.02]], 14, s2 * 0.32, -0.444, 0);
          }
          M2.lathe([[0, 0], [0.02, 0.012], [0.028, 0.04], [0.01, 0.07], [0, 0.085]], 10, 0, 0.37, 0);
        });
        M2.at(-0.43, 0.756, 0, 0, () => {
          M2.mat("crystal").lathe([[0, 0], [0.03, 0], [0.038, 0.035], [0.02, 0.075], [9e-3, 0.085], [0, 0.085]], 12);
          M2.mat("gold").ball(0.014, 8, 0, 0.097, 0);
          soft(M2.mat("bedRose"), 0.05, 0.05, 0.05, 8e-3, 0.1, 0, 0.06);
          soft(M2.mat("gold"), 0.054, 0.016, 0.054, 5e-3, 0.1, 0.05, 0.06);
        });
        M2.at(0.42, 0.756, 0.06, 0.5, () => {
          M2.mat("gold").lathe([[0, 4e-3], [0.034, 4e-3], [0.036, 0.012], [0, 0.018]], 14);
          M2.tube(
            [[0, 0.01, 0.03], [0, 0.012, 0.08], [0, 0.01, 0.15]],
            [6e-3, 8e-3, 6e-3],
            6
          );
          M2.mat("porcelain").lathe([[0, 0], [0.035, 0], [0.04, 0.03], [0.03, 0.05], [0, 0.056]], 14, 0.02, 0, -0.14);
        });
      },
      stool(M2) {
        M2.mat("woodDark");
        for (let i = 0; i < 4; i++)
          M2.at(
            0,
            0,
            0,
            i * T + 0.785,
            () => M2.lathe([[0.012, 0], [0.017, 0.05], [0.022, 0.32]], 8, 0, 0, 0.17)
          );
        M2.mat("gold").lathe([[0.2, 0.3], [0.222, 0.3], [0.222, 0.335], [0.2, 0.335]], 28);
        M2.mat("bedRose").lathe(
          [[0.215, 0.33], [0.235, 0.35], [0.24, 0.385], [0.225, 0.42], [0.17, 0.445], [0.08, 0.458], [0, 0.46]],
          28
        );
        M2.mat("gold").ball(0.012, 8, 0, 0.46, 0);
      },
      // Кушетка: длинное сиденье, пологая спинка сходит на нет к ногам.
      chaise(M2) {
        legs(M2, [-0.78, 0.78], [-0.29, 0.29], 0.17, 0.024);
        soft(M2.mat("bedRose"), 1.76, 0.17, 0.74, 0.05, 0, 0.16, 0);
        soft(M2, 1.6, 0.15, 0.64, 0.06, 0.06, 0.31, 0.04, 0.03);
        const path = (s2) => s2 < 0.3 ? [-0.8 + 0.12 * Math.max(0, 1 - s2 / 0.18) ** 2 * 0, mix(0.34, -0.2, s2 / 0.3)] : s2 < 0.42 ? [-0.8 + 0.12 * (1 - Math.cos((s2 - 0.3) / 0.12 * T)), -0.2 - 0.12 * Math.sin((s2 - 0.3) / 0.12 * T)] : [mix(-0.68, 0.72, (s2 - 0.42) / 0.58), -0.32];
        rail(
          M2,
          path,
          (s2) => s2 < 0.42 ? 0.86 - 0.16 * sm((0.12 - s2) / 0.12) : mix(0.86, 0.46, sm((s2 - 0.42) / 0.55)),
          0.13,
          0.2,
          34
        );
        for (const [x, z, h] of [[-0.8, 0.34, 0.7], [0.72, -0.32, 0.46]]) {
          M2.cyl(0.064, 0.064, h - 0.264, 14, x, 0.2, z, false);
          M2.ball(0.064, 14, x, h - 0.066, z);
        }
        M2.at(-0.6, 0.44, 0.02, T, () => M2.tilt(0, -0.35, () => pillow(M2, "bedQuilt", 0.5, 0.46, 0.17)));
        M2.at(-0.44, 0.45, 0.08, T - 0.15, () => M2.tilt(0, -0.45, () => pillow(M2, "bedSmoke", 0.4, 0.32, 0.13)));
        M2.mat("bedSheet").surface(
          (s2, t) => {
            const q = t * 1.05, z = Math.min(0.37, -0.24 + q * 0.72), over = Math.max(0, q - 0.85);
            return [
              0.38 + (0.5 - s2) * 0.5 + 0.02 * Math.sin(t * 7),
              0.502 - 0.045 * sm((q - 0.7) / 0.16) - over * 1.25 + 8e-3 * Math.sin(s2 * 14 + t * 4),
              z + (over ? 0.02 + 0.012 * Math.sin(s2 * 22) : 0)
            ];
          },
          22,
          18,
          0.5,
          1
        );
      },
      chair(M2) {
        legs(M2, [-0.24, 0.24], [-0.22, 0.24], 0.17, 0.022);
        M2.mat("bedSmoke").lathe([[0, 0.16], [0.34, 0.16], [0.37, 0.19], [0.37, 0.32], [0, 0.32]], 28);
        M2.lathe([[0.27, 0.31], [0.305, 0.34], [0.31, 0.4], [0.29, 0.44], [0.2, 0.465], [0, 0.475]], 28, 0, 0, 0.02);
        const a0 = 0.85;
        rail(
          M2,
          (s2) => {
            const a = a0 + s2 * 2 * (Math.PI - a0);
            return [Math.sin(a) * 0.355, Math.cos(a) * 0.355];
          },
          (s2) => 0.6 + 0.24 * sm(1 - Math.abs(s2 - 0.5) * 2.5),
          0.11,
          0.18,
          30
        );
        for (const s2 of [-1, 1]) {
          const x = s2 * Math.sin(a0) * 0.355, z = Math.cos(a0) * 0.355;
          M2.cyl(0.055, 0.055, 0.365, 12, x, 0.18, z, false);
          M2.ball(0.055, 12, x, 0.545, z);
        }
        M2.at(0.02, 0.45, -0.12, 0.1, () => M2.tilt(0, -0.3, () => pillow(M2, "bedQuilt", 0.42, 0.36, 0.14)));
      },
      sidetable(M2) {
        M2.mat("marble").lathe([[0, 0.53], [0.235, 0.53], [0.25, 0.54], [0.25, 0.552], [0.24, 0.56], [0, 0.56]], 26);
        M2.mat("gold").lathe(
          [[0, 0], [0.15, 0], [0.145, 0.015], [0.03, 0.035], [0.016, 0.08], [0.02, 0.26], [0.014, 0.45], [0.06, 0.53]],
          18
        );
        M2.at(-0.06, 0.56, 0.03, 0.5, () => {
          book(M2, "book2", 0.2, 0.03, 0.15);
          M2.at(0.01, 0.03, 0, 0.4, () => book(M2, "book4", 0.18, 0.022, 0.13));
        });
        M2.at(0.13, 0.56, -0.04, 0, () => {
          M2.mat("porcelain").lathe(
            [
              [0, 0],
              [0.06, 6e-3],
              [0.065, 0.012],
              [0.03, 0.01],
              [0.022, 0.012],
              [0.04, 0.045],
              [0.042, 0.065],
              [0.038, 0.065],
              [0.02, 0.02],
              [0, 0.018]
            ],
            18
          );
        });
      },
      floorlamp(M2) {
        M2.mat("gold").lathe(
          [
            [0, 0],
            [0.15, 0],
            [0.145, 0.018],
            [0.03, 0.035],
            [0.012, 0.06],
            [0.01, 0.7],
            [0.02, 0.72],
            [0.01, 0.75],
            [9e-3, 1.38]
          ],
          16
        );
        lampShade(M2, 1.32, 0.2, 0.13, 0.3);
        M2.mat("gold").lathe([[4e-3, 1.38], [4e-3, 1.63], [0.012, 1.64], [0, 1.655]], 8);
      },
      urn(M2) {
        M2.mat("marble").box(0.4, 0.07, 0.4);
        M2.lathe(
          [
            [0.19, 0.07],
            [0.19, 0.1],
            [0.155, 0.12],
            [0.145, 0.15],
            [0.13, 0.85],
            [0.15, 0.87],
            [0.165, 0.9],
            [0.165, 0.92]
          ],
          18
        );
        M2.box(0.36, 0.05, 0.36, 0, 0.92, 0);
        M2.at(0, 0.97, 0, 0, () => {
          M2.mat("porcelain").lathe(
            [
              [0, 0],
              [0.075, 0],
              [0.07, 0.02],
              [0.03, 0.04],
              [0.035, 0.07],
              [0.12, 0.16],
              [0.14, 0.24],
              [0.11, 0.31],
              [0.13, 0.34],
              [0.115, 0.34],
              [0.09, 0.3],
              [0, 0.29]
            ],
            16
          );
          const r = seeded(23);
          for (let i = 0; i < 10; i++) {
            const a = i * 2.4, q = 0.26 * Math.sqrt((i + 0.5) / 10), y = 0.86 - q * 0.95 + r() * 0.08, c = Math.cos(a), s2 = Math.sin(a);
            M2.mat("hedge").tube(
              [
                [c * 0.03, 0.29, s2 * 0.03],
                [c * q * 0.55, 0.3 + (y - 0.3) * 0.6, s2 * q * 0.55],
                [c * q, y, s2 * q]
              ],
              4e-3,
              4
            );
            M2.mat(["bedRose", "petalB", "petalB"][i % 3]).lathe(
              [[0, -0.03], [0.03, -0.022], [0.05, 0.012], [0.044, 0.028], [0.028, 0.03], [0.02, 0.012], [0, 0.01]],
              6,
              c * q,
              y,
              s2 * q
            );
          }
          for (let i = 0; i < 9; i++) {
            const a = i * 1.7, q = 0.1 + r() * 0.12, y = 0.42 + r() * 0.24, c = Math.cos(a), s2 = Math.sin(a), l = 0.09;
            M2.mat("hedge");
            const A = [c * q, y, s2 * q], D3 = [c * (q + l), y + 0.05, s2 * (q + l)], B3 = [c * (q + l * 0.5) - s2 * 0.028, y + 0.045, s2 * (q + l * 0.5) + c * 0.028], C2 = [c * (q + l * 0.5) + s2 * 0.028, y + 0.045, s2 * (q + l * 0.5) - c * 0.028];
            M2.tri(A, B3, D3);
            M2.tri(A, D3, C2);
            M2.tri(A, D3, B3);
            M2.tri(A, C2, D3);
          }
        });
      },
      plant(M2) {
        M2.mat("porcelain").lathe(
          [[0, 0], [0.16, 0], [0.19, 0.03], [0.24, 0.32], [0.26, 0.35], [0.26, 0.38], [0.225, 0.38], [0.22, 0.34]],
          20
        );
        M2.mat("soil").lathe([[0.222, 0.35], [0, 0.352]], 14);
        M2.mat("bark").tube(
          [[0, 0.34, 0], [-0.03, 0.75, 0.02], [0.03, 1.1, 0], [0, 1.55, 0.02]],
          [0.026, 0.022, 0.016, 9e-3],
          6
        );
        crown(M2, "leafOlive", [0, 1.55, 0], [0.4, 0.5, 0.4], 170, 0.2, 27);
      },
      chandelier(M2) {
        M2.at(0, 1.25, 0, 0, () => chandelier(M2, 0.42, 6, 0.6));
      },
      // Занавеси из общего построителя, но своей ткани: материал подменяется на входе.
      curtains(M2) {
        const P2 = Object.create(M2);
        P2.mat = (id) => {
          P2.matId = id === "curtain" ? "bedSilk" : id;
          return P2;
        };
        for (const [x, z, ry] of windowsOf) P2.at(x, 0, z, ry, () => curtains(P2, 1.3, 2.94));
      },
      panels(M2) {
        M2.at(0, 0, 0.1, 0, () => {
          dado(M2, -12.05, -5.83, []);
          dado(M2, -4.57, -3.7, []);
        });
        M2.at(0, 0, 8.925, Math.PI, () => dado(M2, 3.7, 12.05, [5.9, 9.9]));
        M2.at(-12.05, 0, 0, T, () => {
          dado(M2, -8.925, -5.5, [-7.1]);
          dado(M2, -3.5, -0.1, [-1.9]);
        });
        M2.at(-3.7, 0, 0, -T, () => {
          dado(M2, 0.1, 3.87, []);
          dado(M2, 5.13, 8.925, []);
        });
      }
    },
    lamps: [
      { id: "bedroom-chandelier", pos: [-7.6, UP + 2.78, 4.5], color: [1, 0.76, 0.48], power: 5.2, r: 0.38 },
      { id: "bedroom-lamp-n", pos: [-11.59, UP + 1.03, 3.23], color: [1, 0.7, 0.4], power: 1.2, r: 0.06 },
      { id: "bedroom-lamp-s", pos: [-11.59, UP + 1.03, 5.77], color: [1, 0.7, 0.4], power: 1.2, r: 0.06 },
      { id: "bedroom-floorlamp", pos: [-4.25, UP + 1.46, 8.35], color: [1, 0.7, 0.4], power: 1.4, r: 0.07 }
    ],
    views: [
      { id: "bedroom", title: "Спальня", at: [-5.1, 3.3], look: [-10.6, UP + 1, 5.4], sees: "bed" },
      { id: "bedroom-window", title: "Уголок у окна", at: [-8.6, 6], look: [-5, UP + 0.95, 7.4], sees: "chaise" },
      {
        id: "bedroom-bed",
        title: "От изголовья к двери",
        at: [-11.2, 1.6],
        look: [-5.6, UP + 1, 3.7],
        sees: "dresser"
      }
    ],
    loci: [
      { id: "bedroom-1", title: "Комод с зеркалом", at: [-4.1, UP + 1.3, 1.75], view: "bedroom-bed" },
      { id: "bedroom-2", title: "Платяной шкаф", at: [-8.5, UP + 1.5, 0.95], view: "bedroom" },
      { id: "bedroom-3", title: "Изголовье кровати", at: [-11.1, UP + 1.6, 4.5], view: "bedroom" },
      { id: "bedroom-4", title: "Туалетный столик", at: [-7.9, UP + 1.25, 8.2], view: "bedroom-window" },
      { id: "bedroom-5", title: "Кушетка у окна", at: [-5.7, UP + 1, 7.6], view: "bedroom-window" }
    ]
  };

  // src/rooms/cases.js
  function recolor(M2, map, fn) {
    const was2 = M2.mat;
    M2.mat = function(id) {
      return was2.call(this, map[id] || id);
    };
    try {
      fn();
    } finally {
      M2.mat = was2;
    }
  }
  var borrow = (type, map = {}) => (M2, it) => recolor(M2, map, () => living_default.build[type](M2, it));
  function bookWall(M2, { w, h, d }, seed, wood = "wood") {
    const t = 0.045, n2 = Math.max(2, Math.round(w / 0.95)), bw = (w - t * (n2 + 1)) / n2, r = seeded(seed), base3 = 0.72, zb = -d / 2;
    M2.mat(wood).box(w - 0.04, 0.09, d - 0.04, 0, 0, -0.01, "lrf");
    M2.box(w, base3 - 0.13, d, 0, 0.09, 0, "lrf");
    M2.box(w + 0.04, 0.04, d + 0.03, 0, base3 - 0.04, 5e-3);
    M2.box(w, h - base3 - 0.12, 0.012, 0, base3, zb + 6e-3, "f");
    for (let i = 0; i <= n2; i++) M2.box(t, h - base3 - 0.12, d - 0.05, -w / 2 + t / 2 + i * (bw + t), base3, -0.025, "lrf");
    for (let i = 0; i < n2; i++) {
      const x = -w / 2 + t + i * (bw + t) + bw / 2;
      for (const s2 of [-1, 1]) {
        const u = x + s2 * bw / 4;
        M2.mat(wood);
        frameFlat(M2, u - bw / 4 + 0.03, 0.14, u + bw / 4 - 0.03, base3 - 0.09, d / 2 + 1e-3);
        M2.mat("gold").ball(0.012, 7, x + s2 * 0.035, 0.42, d / 2 + 0.012);
      }
    }
    M2.mat(wood).molding(
      [[0, 0], [0.012, 0], [0.012, 0.03], [0.055, 0.085], [0.055, 0.11], [0.075, 0.13], [0, 0.13]],
      [[-w / 2, zb], [-w / 2, d / 2 - 0.05], [w / 2, d / 2 - 0.05], [w / 2, zb]],
      h - 0.13,
      false,
      0.8
    );
    M2.box(w, 2e-3, d - 0.05, 0, h - 2e-3, -0.025, "t");
    const k = Math.max(4, Math.round((h - base3 - 0.16) / 0.34)), gap = (h - base3 - 0.16) / k;
    for (let j = 0; j <= k; j++)
      M2.mat(wood).box(w - 2 * t, 0.026, d - 0.06, 0, base3 + j * gap - (j ? 0.026 : 0.02), -0.03, "tbf");
    let last2 = -1;
    for (let i = 0; i < n2; i++)
      for (let j = 0; j < k; j++) {
        const x0 = -w / 2 + t + i * (bw + t), y = base3 + j * gap + 4e-3, room = gap - 0.036;
        let x = x0 + 0.012;
        const gapEnd = r() < 0.22, end = x0 + bw * (gapEnd ? 0.66 : 0.985), set = r() < 0.3 ? 1 + Math.floor(r() * 5) : 0;
        let hh = room * (0.74 + 0.2 * r());
        const group = set ? (set + i * 3 + j) % SPINE.sets : 0;
        let vol = 0;
        while (x < end) {
          const th = set ? 0.036 : 0.02 + r() * 0.032;
          if (!set) hh = room * (0.66 + r() * 0.31);
          if (x + th > x0 + bw) break;
          const dp = 0.15 + r() * 0.06, back = r() < 0.4 ? 3e-3 + r() * 0.014 : 0;
          let cell = set ? SPINE.singles + group * SPINE.vols + vol++ % SPINE.vols : Math.floor(r() * SPINE.singles);
          if (cell === last2) cell = (cell + 7) % SPINE.singles;
          last2 = cell;
          spineBook(M2, x + th / 2, y, d / 2 - 0.09 - back, th * 0.95, hh, dp, cell, back > 0);
          x += th;
        }
        if (gapEnd) {
          const c = x0 + bw * 0.83;
          if ((i + j) % 2)
            M2.at(c, y, 0.02, 0.1, () => {
              book(M2, "book4", 0.19, 0.04, 0.16);
              M2.at(5e-3, 0.04, 0, 0.2, () => book(M2, "book2", 0.17, 0.035, 0.15));
            });
          else
            M2.mat((i + j) % 4 ? "cobalt" : "limestone").lathe(
              [[0, 0], [0.045, 0], [0.03, 0.02], [0.07, 0.09], [0.035, 0.18], [0.045, 0.2], [0, 0.19]],
              12,
              c,
              y,
              0.03
            );
        }
      }
  }
  function spineBook(M2, x, y, z, w, h, d, cell, sides) {
    const c = cell % SPINE.cols, r = Math.floor(cell / SPINE.cols), u0 = (c + 0.05) / SPINE.cols, u1 = (c + 0.95) / SPINE.cols, v0 = 1 - (r + 1) / SPINE.rows + 4e-3, v1 = 1 - r / SPINE.rows - 4e-3, x0 = x - w / 2, x1 = x + w / 2;
    M2.mat("spines").quadUV(
      [x0, y, z],
      [x1, y, z],
      [x1, y + h, z],
      [x0, y + h, z],
      [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]
    );
    M2.mat("pages").box(w - 4e-3, 1e-3, d - 6e-3, x, y + h - 1e-3, z - d / 2 - 3e-3, "t", 1);
    M2.mat("book" + (1 + spineBase(cell))).box(w, 2e-3, 6e-3, x, y + h - 2e-3, z - 3e-3, "t", 1);
    if (sides) M2.box(w, h, d, x, y, z - d / 2, "lr", 1);
  }
  function frameFlat(M2, x0, y0, x1, y1, z) {
    const w = 0.018, t = 6e-3;
    M2.box(x1 - x0, w, t, (x0 + x1) / 2, y0, z + t / 2, "tbf", 1);
    M2.box(x1 - x0, w, t, (x0 + x1) / 2, y1 - w, z + t / 2, "tbf", 1);
    for (const x of [x0 + w / 2, x1 - w / 2]) M2.box(w, y1 - y0 - 2 * w, t, x, y0 + w, z + t / 2, "lrf", 1);
  }

  // src/rooms/living.js
  var T2 = Math.PI / 2;
  var windowsOf2 = [[-9.9, 8.925, Math.PI], [-5.9, 8.925, Math.PI], [-12.05, 1.9, T2], [-12.05, 7.1, T2]];
  function cushion(M2, mat, x, y, z, s2 = 0.44, ry = 0, lean = -0.28) {
    M2.mat(mat).at(
      x,
      y,
      z,
      ry,
      () => M2.tilt(
        0,
        lean,
        () => M2.surface(
          (a, t) => {
            const u = a * 2 * Math.PI, v = (t - 0.5) * Math.PI, sq = (q) => Math.sign(q) * Math.abs(q) ** 0.45;
            return [
              sq(Math.cos(u)) * Math.max(0, Math.cos(v)) ** 0.5 * s2 / 2,
              s2 / 2 + sq(Math.sin(u)) * Math.max(0, Math.cos(v)) ** 0.5 * s2 / 2,
              Math.sin(v) * 0.075
            ];
          },
          28,
          8,
          1.4,
          0.4
        )
      )
    );
  }
  var living_default = {
    zone: "living",
    text: "Комната собрана вокруг камина, у южных окон стоит рояль. Солнце входит с запада после полудня, вечером главный свет — огонь и люстра.",
    items: [
      { id: "fireplace", title: "Камин", type: "fireplace", x: -11.75, z: 4.5, ry: T2, w: 2.2, d: 0.6, h: 3.3 },
      { id: "hearth", type: "hearth", x: -11.2, z: 4.5, ry: T2, w: 1.9, d: 0.5, h: 0.03, solid: false },
      {
        id: "overmantel",
        title: "Зеркало над камином",
        type: "mirror",
        x: -11.42,
        z: 4.5,
        y: 1.5,
        ry: T2,
        w: 1.3,
        d: 0.08,
        h: 1.45,
        solid: false
      },
      { id: "living-rug", title: "Ковёр", type: "rug", x: -9.35, z: 4.5, ry: T2, w: 4.4, d: 3.4, h: 0.012, solid: false },
      { id: "sofa", title: "Диван", type: "sofa", x: -8, z: 4.5, ry: -T2, w: 2.3, d: 0.95, h: 0.86 },
      { id: "armchair-n", title: "Кресло", type: "armchair", x: -9.75, z: 2.45, ry: -0.35, w: 0.84, d: 0.86, h: 1.02 },
      {
        id: "armchair-s",
        title: "Кресло",
        type: "armchair",
        x: -9.75,
        z: 6.55,
        ry: Math.PI + 0.35,
        w: 0.84,
        d: 0.86,
        h: 1.02
      },
      { id: "coffee-table", title: "Столик с книгами", type: "table", x: -9.5, z: 4.5, ry: T2, w: 1.2, d: 0.7, h: 0.44 },
      { id: "bookcase", title: "Книжный шкаф", type: "bookcase", x: -8.6, z: 0.3, w: 2.6, d: 0.38, h: 2.75 },
      { id: "lamp-table", title: "Лампа", type: "lamptable", x: -8.05, z: 6.1, w: 0.5, d: 0.5, h: 1.3 },
      { id: "living-desk", title: "Письменный стол", type: "desk", x: -4.12, z: 2.2, ry: -T2, w: 1.3, d: 0.6, h: 0.78 },
      { id: "desk-chair", title: "Стул у стола", type: "chair", x: -4.78, z: 2.2, ry: T2, w: 0.46, d: 0.5, h: 0.94 },
      {
        id: "sofa-table",
        title: "Консоль за диваном",
        type: "sofatable",
        x: -7.24,
        z: 4.5,
        ry: T2,
        w: 1.7,
        d: 0.36,
        h: 0.76
      },
      { id: "piano", title: "Рояль", type: "piano", x: -6.75, z: 7.4, ry: T2, w: 1.48, d: 1.7, h: 1 },
      { id: "piano-bench", title: "Банкетка", type: "pianobench", x: -5.45, z: 7.4, ry: T2, w: 0.76, d: 0.36, h: 0.5 },
      { id: "living-globe", title: "Глобус", type: "globe", x: -6.75, z: 0.62, w: 0.62, d: 0.62, h: 1.05, round: true },
      {
        id: "living-art-south",
        title: "Вечерние холмы",
        type: "artb",
        x: -7.9,
        z: 8.89,
        y: 1.3,
        ry: Math.PI,
        w: 1.2,
        d: 0.07,
        h: 0.9
      },
      { id: "living-art", title: "Пейзаж", type: "art", x: -3.74, z: 2.2, y: 1.2, ry: -T2, w: 1.5, d: 0.07, h: 1.1 },
      { id: "living-olive", title: "Олива в кадке", type: "olive", x: -4.3, z: 8.35, w: 0.7, d: 0.7, h: 2 },
      {
        id: "living-chandelier",
        title: "Люстра",
        type: "chandelier",
        x: -8.6,
        z: 4.5,
        y: 2,
        w: 1.1,
        d: 1.1,
        h: 1.3,
        solid: false
      },
      { id: "living-curtains", type: "curtains", x: 0, z: 0, w: 8, d: 9, h: 2.98, solid: false },
      { id: "living-panels", type: "panels", x: 0, z: 0, w: 8, d: 9, h: 0.9, solid: false }
    ],
    build: {
      // Настоящая топка: полость с кладкой, портал вокруг неё, выступ дымохода до потолка.
      fireplace(M2) {
        const w = 2.2, d = 0.6, H3 = 3.3, ow = 1, oh = 0.86, fz = d / 2, bz = fz - 0.48;
        M2.mat("wallLiving");
        const us = M2.cuts(-w / 2, w / 2, [-ow / 2, ow / 2]), vs = M2.cuts(0, H3, [oh]);
        M2.grid([0, 0, fz], [1, 0, 0], [0, 1, 0], us, vs, (u, v) => Math.abs(u) < ow / 2 && v < oh);
        for (const s2 of [-1, 1]) M2.box(1e-4, H3, d, s2 * w / 2, 0, 0, s2 > 0 ? "r" : "l");
        M2.mat("soot");
        const e = 0.36;
        M2.quad([-ow / 2, 0, fz], [-e, 0, bz], [-e, oh + 0.25, bz], [-ow / 2, oh, fz], 0.12);
        M2.quad([e, 0, bz], [ow / 2, 0, fz], [ow / 2, oh, fz], [e, oh + 0.25, bz], 0.12);
        M2.quad([-e, 0, bz], [e, 0, bz], [e, oh + 0.25, bz], [-e, oh + 0.25, bz], 0.12);
        M2.quad([-ow / 2, 0.012, fz], [ow / 2, 0.012, fz], [e, 0.012, bz], [-e, 0.012, bz], 0.12);
        M2.quad([-e, oh + 0.25, bz], [e, oh + 0.25, bz], [ow / 2, oh, fz], [-ow / 2, oh, fz], 0.12);
        M2.mat("marble");
        for (const s2 of [-1, 1]) {
          M2.box(0.26, 0.14, 0.13, s2 * 0.66, 0, fz + 0.065);
          M2.box(0.21, 0.88, 0.1, s2 * 0.66, 0.14, fz + 0.05);
          M2.box(0.26, 0.1, 0.14, s2 * 0.66, 1.02, fz + 0.07);
          panelAt(M2, s2 * 0.66, fz + 0.1);
          M2.box(0.055, oh, 0.05, s2 * (ow / 2 + 0.0275), 0, fz + 0.025);
        }
        M2.box(1.13, 0.055, 0.05, 0, oh, fz + 0.025);
        M2.box(1.58, 0.2, 0.11, 0, 1 - 0.085, fz + 0.055, "f");
        M2.box(1.58, 0.2, 0.11, 0, 0.94, fz + 0.055);
        M2.mat("gold").at(
          0,
          1.04,
          fz + 0.11,
          0,
          () => M2.tilt(
            0,
            T2,
            () => M2.lathe([[0, 0], [0.07, 0], [0.075, 0.012], [0.05, 0.02], [0.03, 0.03], [0, 0.034]], 20)
          )
        );
        M2.mat("marble").molding(
          [[0, 1.14], [0.04, 1.14], [0.05, 1.17], [0.1, 1.19], [0.13, 1.215], [0.16, 1.22], [0.16, 1.265], [0, 1.265]],
          [[-0.79, fz], [-0.79, fz + 0.11], [0.79, fz + 0.11], [0.79, fz]],
          0,
          false,
          0.3
        );
        M2.box(1.58, 2e-3, 0.11, 0, 1.263, fz + 0.055, "t");
        M2.at(0, 0, fz - 0.24, 0, () => {
          M2.mat("iron");
          for (const s2 of [-1, 1]) {
            M2.tube([[s2 * 0.24, 0.02, 0.16], [s2 * 0.24, 0.1, 0.13], [s2 * 0.24, 0.1, -0.16]], 0.012, 6);
            M2.lathe([[0.012, 0], [0.012, 0.22], [0.03, 0.25], [0, 0.28]], 8, s2 * 0.24, 0.02, 0.17);
          }
          for (let i = 0; i < 6; i++)
            M2.tube(
              [[-0.26, 0.1, -0.12 + i * 0.045], [0, 0.095, -0.12 + i * 0.045], [0.26, 0.1, -0.12 + i * 0.045]],
              7e-3,
              5
            );
          M2.mat("bark");
          for (const [x0, z0, x1, z1, y, r] of [
            [-0.3, -0.06, 0.28, -0.02, 0.15, 0.048],
            [-0.27, 0.07, 0.3, 0.04, 0.15, 0.045],
            [-0.2, -0.02, 0.24, 0.05, 0.235, 0.042]
          ])
            M2.tube(
              [
                [x0, y, z0],
                [x0 * 0.5 + x1 * 0.5, y + 8e-3, (z0 + z1) / 2],
                [x1, y, z1]
              ],
              [r, r * 1.08, r * 0.94],
              9
            );
          M2.mat("ember");
          const rnd = seeded(7);
          for (let i = 0; i < 26; i++)
            M2.ball(0.016 + rnd() * 0.02, 6, (rnd() - 0.5) * 0.46, 0.1 + rnd() * 0.03, (rnd() - 0.5) * 0.2, 0.6);
        });
        for (const s2 of [-1, 1]) {
          M2.mat("gold").lathe(
            [[0, 0], [0.055, 0], [0.05, 0.015], [0.014, 0.035], [0.02, 0.1], [0.011, 0.16], [0.028, 0.2], [0, 0.2]],
            14,
            s2 * 0.62,
            1.265,
            fz + 0.04
          );
          M2.mat("paper").cyl(0.011, 0.01, 0.16, 8, s2 * 0.62, 1.465, fz + 0.04);
        }
        M2.mat("cobalt").lathe(
          [[0, 0], [0.035, 0], [0.07, 0.06], [0.06, 0.13], [0.025, 0.17], [0.032, 0.19], [0, 0.18]],
          16,
          -0.36,
          1.265,
          fz + 0.04
        );
      },
      hearth(M2, it) {
        M2.mat("marbleBand").box(it.w, 0.03, it.d);
      },
      mirror(M2, it) {
        M2.at(0, it.h / 2, -0.04, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, "mirror"));
      },
      art(M2, it) {
        M2.at(0, it.h / 2, -0.03, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, "painting"));
      },
      rug(M2, it) {
        const k = M2.mat("rug").batch(), a = k.uv.length;
        M2.box(it.w, 0.012, it.d, 0, 0, 0, "lrtkf");
        for (let i = a; i < k.uv.length; i += 2) {
          k.uv[i] /= it.w;
          k.uv[i + 1] /= it.d;
        }
      },
      sofa(M2) {
        M2.mat("woodDark");
        for (const x of [-1.02, 1.02])
          for (const z of [-0.36, 0.36])
            M2.lathe([[0.018, 0], [0.034, 0.1], [0.034, 0.13]], 8, x, 0, z);
        M2.mat("linen").rbox(2.2, 0.2, 0.86, 0.05, 0, 0.12, 0);
        for (const s2 of [-0.49, 0, 0.49]) M2.rbox(s2 ? 0.61 : 0.6, 0.17, 0.66, 0.05, s2 * 1.27, 0.3, 0.08, 0.035);
        M2.at(
          0,
          0.3,
          -0.33,
          0,
          () => M2.tilt(0, -0.14, () => {
            M2.rbox(2.12, 0.55, 0.2, 0.08);
            for (const s2 of [-1, 0, 1]) M2.rbox(0.62, 0.4, 0.15, 0.065, s2 * 0.625, 0.14, 0.14, 0.01);
          })
        );
        for (const s2 of [-1, 1]) {
          M2.rbox(0.2, 0.34, 0.86, 0.06, s2 * 1.03, 0.22, 0);
          M2.at(
            s2 * 1.05,
            0.56,
            -0.43,
            0,
            () => M2.tilt(
              0,
              T2,
              () => M2.lathe([[0, 0], [0.095, 4e-3], [0.11, 0.03], [0.11, 0.84], [0.095, 0.866], [0, 0.87]], 16)
            )
          );
        }
        cushion(M2, "velvetBlue", -0.72, 0.47, 0.03, 0.44, 0.25);
        cushion(M2, "velvetRed", 0.7, 0.47, 0.03, 0.42, -0.3);
      },
      armchair(M2) {
        M2.mat("woodDark");
        for (const x of [-0.32, 0.32])
          for (const z of [-0.32, 0.32])
            M2.lathe([[0.016, 0], [0.03, 0.12], [0.03, 0.16]], 8, x, 0, z);
        M2.mat("velvetBlue").rbox(0.78, 0.18, 0.78, 0.05, 0, 0.15, 0);
        M2.rbox(0.54, 0.17, 0.62, 0.06, 0, 0.32, 0.07, 0.035);
        M2.at(
          0,
          0.33,
          -0.3,
          0,
          () => M2.tilt(0, -0.17, () => {
            M2.rbox(0.7, 0.68, 0.17, 0.08);
            M2.rbox(0.5, 0.5, 0.1, 0.05, 0, 0.12, 0.09, 0);
          })
        );
        for (const s2 of [-1, 1]) {
          M2.rbox(0.15, 0.36, 0.74, 0.055, s2 * 0.335, 0.26, 0.02);
        }
      },
      table(M2) {
        M2.mat("marble").rbox(1.2, 0.035, 0.7, 0.014, 0, 0.405, 0);
        M2.mat("woodDark").box(1.06, 0.07, 0.56, 0, 0.335, 0);
        for (const x of [-0.48, 0.48])
          for (const z of [-0.23, 0.23])
            M2.lathe([[0.014, 0], [0.018, 0.03], [0.03, 0.25], [0.03, 0.335]], 8, x, 0, z);
        M2.at(-0.28, 0.44, 0.04, 0.3, () => {
          book2(M2, "book1", 0.3, 0.035, 0.21);
          M2.at(0.01, 0.035, 0, -0.2, () => book2(M2, "book2", 0.27, 0.03, 0.19));
          M2.at(0, 0.065, 0, 0.25, () => book2(M2, "book5", 0.24, 0.025, 0.17));
        });
        M2.at(0.3, 0.44, 0, 0, () => {
          M2.mat("porcelain").lathe(
            [[0, 0], [0.05, 0], [0.055, 0.015], [0.13, 0.05], [0.155, 0.075], [0.15, 0.075], [0.12, 0.05], [0, 0.025]],
            24
          );
          const r = seeded(3);
          for (let i = 0; i < 7; i++) {
            const a = i * 2.4, q = i ? 0.07 : 0;
            M2.mat(i % 3 ? "petalA" : "leafOlive");
            M2.mat(i % 3 ? "petalA" : "curtain").ball(
              0.036 + r() * 6e-3,
              10,
              Math.cos(a) * q,
              0.075 + (i ? 0 : 0.03),
              Math.sin(a) * q
            );
          }
        });
      },
      // Открытый шкаф: стойки, полки, задник и книги, стоящие в полости.
      bookcase(M2, it) {
        const w = it.w, h = it.h, d = it.d, t = 0.04, r = seeded(41), n2 = 3, bw = (w - t * (n2 + 1)) / n2;
        M2.mat("wood").box(w - 0.06, 0.1, d - 0.05, 0, 0, -0.01);
        M2.box(w, h - 0.22, 0.012, 0, 0.1, -d / 2 + 6e-3, "f");
        for (let i = 0; i <= n2; i++) M2.box(t, h - 0.22, d, -w / 2 + t / 2 + i * (bw + t), 0.1, 0);
        M2.molding(
          [[0, 0], [0.012, 0], [0.012, 0.03], [0.05, 0.075], [0.05, 0.1], [0.07, 0.12], [0, 0.12]],
          [[-w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2]],
          h - 0.12,
          false,
          0.5
        );
        M2.box(w, 2e-3, d, 0, h - 2e-3, 0, "t");
        const shelves = [0.1, 0.62, 1.03, 1.42, 1.8, 2.16, h - 0.16];
        for (const y of shelves) M2.box(w - 2 * t, 0.03, d - 0.02, 0, y, -5e-3);
        let last2 = -1;
        for (let i = 0; i < n2; i++)
          for (let k = 0; k < 6; k++) {
            const x0 = -w / 2 + t + i * (bw + t), y = shelves[k] + 0.03, room = shelves[k + 1] - y - 0.03;
            let x = x0 + 0.015;
            const end = x0 + bw * (r() < 0.3 ? 0.62 : 0.97);
            while (x < end) {
              const th = 0.018 + r() * 0.03, bh = room * (0.68 + r() * 0.3), dp = 0.17 + r() * 0.07;
              if (x + th > x0 + bw) break;
              const back = r() < 0.4 ? 3e-3 + r() * 0.012 : 0;
              let cell = Math.floor(r() * SPINE.singles);
              if (cell === last2) cell = (cell + 11) % SPINE.singles;
              last2 = cell;
              spineBook(M2, x + th / 2, y, -d / 2 + 0.05 + dp - back, th * 0.94, bh, dp, cell, true);
              x += th;
            }
            if (end < x0 + bw * 0.9) {
              const c = x0 + bw * 0.83;
              M2.at(
                c,
                y,
                0,
                0,
                () => (k + i) % 2 ? M2.mat("cobalt").lathe([[0, 0], [0.04, 0], [0.065, 0.07], [0.03, 0.16], [0.04, 0.18], [0, 0.17]], 14) : book2(M2, "book4", 0.15, 0.04, 0.2)
              );
            }
          }
      },
      lamptable(M2) {
        M2.mat("woodDark").cyl(0.25, 0.25, 0.03, 24, 0, 0.57, 0);
        M2.lathe([[0.03, 0.05], [0.022, 0.2], [0.04, 0.35], [0.02, 0.5], [0.05, 0.57]], 12);
        M2.lathe([[0, 0], [0.16, 0], [0.15, 0.025], [0.04, 0.06], [0, 0.06]], 16);
        M2.at(0, 0.6, 0, 0, () => {
          M2.mat("cobalt").lathe(
            [[0, 0], [0.06, 0], [0.06, 0.015], [0.09, 0.1], [0.07, 0.2], [0.025, 0.27], [0.02, 0.29], [0, 0.29]],
            18
          );
          M2.mat("gold").cyl(8e-3, 8e-3, 0.18, 6, 0, 0.29, 0);
          M2.mat("shade").lathe([[0.2, 0.4], [0.13, 0.66]], 24);
          M2.mat("bulb").ball(0.03, 10, 0, 0.5, 0);
        });
      },
      desk(M2) {
        M2.mat("woodDark").rbox(1.3, 0.03, 0.6, 0.01, 0, 0.75, 0);
        M2.box(1.2, 0.12, 0.5, 0, 0.63, 0);
        for (const x of [-0.55, 0.55])
          for (const z of [-0.2, 0.2])
            M2.lathe([[0.013, 0], [0.018, 0.04], [0.026, 0.63]], 8, x, 0, z);
        M2.mat("gold");
        for (const x of [-0.4, 0, 0.4]) {
          M2.mat("wood").box(0.36, 0.08, 0.012, x, 0.65, 0.256);
          M2.mat("gold").ball(0.011, 8, x, 0.69, 0.27);
        }
        M2.at(-0.05, 0.78, 0.06, 0.12, () => {
          M2.mat("paper").box(0.3, 4e-3, 0.21);
          M2.at(0.02, 4e-3, 0.01, 0.2, () => M2.box(0.3, 3e-3, 0.21));
        });
        M2.at(0.42, 0.78, -0.1, 0.2, () => {
          book2(M2, "book3", 0.24, 0.04, 0.17);
          M2.at(0, 0.04, 0, 0.3, () => book2(M2, "book4", 0.22, 0.03, 0.16));
        });
        M2.mat("gold").lathe([[0, 0], [0.04, 0], [0.04, 0.03], [0.02, 0.045], [0, 0.045]], 14, -0.4, 0.78, -0.05);
      },
      artb(M2, it) {
        M2.at(0, it.h / 2, -0.03, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, "paintingB"));
      },
      chair(M2) {
        M2.mat("woodDark");
        for (const x of [-0.19, 0.19]) {
          M2.lathe([[0.012, 0], [0.018, 0.05], [0.024, 0.42]], 8, x, 0, 0.2);
          M2.tube(
            [[x, 0, -0.23], [x, 0.22, -0.2], [x, 0.45, -0.2], [x * 0.98, 0.7, -0.225], [x * 0.92, 0.93, -0.26]],
            [0.015, 0.02, 0.021, 0.018, 0.015],
            8
          );
        }
        M2.box(0.42, 0.05, 0.42, 0, 0.4, 0);
        M2.mat("velvetRed").rbox(0.42, 0.055, 0.42, 0.025, 0, 0.445, 5e-3, 0.015);
        M2.mat("woodDark");
        M2.surface(
          (a, t) => [
            (a - 0.5) * 0.37,
            0.8 + 0.12 * t + 0.02 * Math.sin(Math.PI * a) * t,
            -0.24 - 0.02 * t - 0.025 * Math.sin(Math.PI * a)
          ],
          10,
          3
        );
        M2.surface(
          (a, t) => [
            (0.5 - a) * 0.37,
            0.8 + 0.12 * t + 0.02 * Math.sin(Math.PI * a) * t,
            -0.262 - 0.02 * t - 0.025 * Math.sin(Math.PI * a)
          ],
          10,
          3
        );
        for (const x of [-0.09, 0, 0.09])
          M2.tube([[x, 0.45, -0.2], [x, 0.63, -0.235], [x, 0.82, -0.265]], 9e-3, 6);
      },
      // Узкая консоль закрывает спинку дивана от входа: лампа, книги, чаша.
      sofatable(M2) {
        M2.mat("woodDark").rbox(1.7, 0.03, 0.36, 0.01, 0, 0.73, 0);
        M2.box(1.6, 0.09, 0.28, 0, 0.64, 0);
        M2.box(1.56, 0.025, 0.26, 0, 0.16, 0);
        for (const x of [-0.77, 0.77])
          for (const z of [-0.12, 0.12])
            M2.lathe([[0.013, 0], [0.018, 0.05], [0.02, 0.16], [0.026, 0.64]], 8, x, 0, z);
        M2.at(0.56, 0.76, 0, 0, () => {
          M2.mat("porcelain").lathe(
            [
              [0, 0],
              [0.055, 0],
              [0.055, 0.012],
              [0.035, 0.03],
              [0.075, 0.12],
              [0.07, 0.19],
              [0.025, 0.25],
              [0.02, 0.27],
              [0, 0.27]
            ],
            18
          );
          M2.mat("gold").cyl(7e-3, 7e-3, 0.16, 6, 0, 0.27, 0);
          M2.mat("shade").lathe([[0.165, 0.36], [0.11, 0.58]], 22);
          M2.mat("bulb").ball(0.026, 10, 0, 0.44, 0);
        });
        M2.at(-0.5, 0.76, 0, 0.15, () => {
          book2(M2, "book2", 0.28, 0.035, 0.2);
          M2.at(0.01, 0.035, 0, -0.25, () => book2(M2, "book3", 0.25, 0.03, 0.18));
        });
        M2.mat("cobalt").lathe(
          [[0, 0], [0.05, 0], [0.045, 0.015], [0.11, 0.06], [0.135, 0.1], [0.13, 0.1], [0.1, 0.06], [0, 0.025]],
          24,
          0.02,
          0.76,
          0
        );
        const r = seeded(77);
        for (let i = 0; i < 6; i++)
          M2.mat("book" + (1 + i % 5)).box(0.05, 0.22 + r() * 0.05, 0.18, -0.3 + i * 0.052, 0.185, 0, "lrtkf", 0.5);
      },
      // Кабинетный рояль: клавиатура со стороны +z, хвост к −z, крышка поднята в сторону комнаты.
      piano(M2, it) {
        const L = it.d, W4 = it.w, zf = L / 2, y0 = 0.62, y1 = 0.92, out2 = [];
        const curve = (t) => {
          const u = t, x = W4 / 2 - 0.62 * (3 * u * u - 2 * u * u * u), z = zf - 0.3 - (L - 0.34) * u + 0.05 * Math.sin(Math.PI * 2 * u);
          return [x, z];
        };
        out2.push([-W4 / 2, -zf + 0.22], [-W4 / 2, zf - 0.3], [W4 / 2, zf - 0.3]);
        for (let i = 1; i <= 16; i++) out2.push(curve(i / 16));
        const e = out2[out2.length - 1];
        out2.push([(e[0] - W4 / 2) / 2 + 0.02, -zf + 0], [-W4 / 2 + 0.12, -zf + 0.06]);
        const n2 = out2.length, side = (a, b2, h0, h1) => M2.quad([a[0], h0, a[1]], [b2[0], h0, b2[1]], [b2[0], h1, b2[1]], [a[0], h1, a[1]], 0.3);
        M2.mat("ebony");
        for (let i = 0; i < n2; i++) side(out2[i], out2[(i + 1) % n2], y0, y1);
        const c = [-0.2, 0.05], fan = (y, up, k = 1) => {
          for (let i = 0; i < n2; i++) {
            const a = out2[i], b2 = out2[(i + 1) % n2], A = [c[0] + (a[0] - c[0]) * k, y, c[1] + (a[1] - c[1]) * k], B3 = [c[0] + (b2[0] - c[0]) * k, y, c[1] + (b2[1] - c[1]) * k], C2 = [c[0], y, c[1]];
            up ? M2.tri(C2, A, B3) : M2.tri(C2, B3, A);
          }
        };
        fan(y0, false);
        M2.mat("gold");
        fan(y1 - 0.07, true, 0.955);
        M2.mat("ebony");
        for (let i = 0; i < n2; i++) {
          const a = out2[i], b2 = out2[(i + 1) % n2], q = (p) => [c[0] + (p[0] - c[0]) * 0.955, c[1] + (p[1] - c[1]) * 0.955], A = q(a), B3 = q(b2);
          M2.quad([a[0], y1, a[1]], [b2[0], y1, b2[1]], [B3[0], y1, B3[1]], [A[0], y1, A[1]], 0.4);
          M2.quad([B3[0], y1 - 0.07, B3[1]], [A[0], y1 - 0.07, A[1]], [A[0], y1, A[1]], [B3[0], y1, B3[1]], 0.4);
        }
        M2.mat("iron");
        for (let i = 0; i < 22; i++) {
          const x = -0.6 + i * 0.05, s2 = Math.max(-zf + 0.2, -zf + 0.25 + Math.max(0, x + 0.05) * 1.35);
          M2.tube(
            [
              [x, y1 - 0.055, zf - 0.42],
              [x - 0.02, y1 - 0.055, (zf - 0.42 + s2) / 2],
              [x - 0.05, y1 - 0.055, s2]
            ],
            22e-4,
            3
          );
        }
        M2.mat("ebony").box(W4, 0.1, 0.3, 0, y0, zf - 0.15);
        for (const s2 of [-1, 1]) M2.box(0.09, 0.14, 0.3, s2 * (W4 / 2 - 0.045), y0 + 0.1, zf - 0.15);
        M2.box(W4 - 0.18, 0.13, 0.03, 0, y0 + 0.1, zf - 0.285);
        M2.box(W4 - 0.18, 0.03, 0.025, 0, y0 + 0.1, zf - 0.013);
        M2.at(
          0,
          y1 + 5e-3,
          zf - 0.42,
          0,
          () => M2.tilt(0, -0.3, () => {
            M2.box(0.66, 0.23, 0.014);
            M2.mat("paper").box(0.4, 0.27, 4e-3, 0, 0.012, 0.014);
            M2.mat("ebony");
          })
        );
        const la = 0.62, hx = -W4 / 2, lid2 = (p, d) => [
          hx + (p[0] - hx) * Math.cos(la) - Math.sin(la) * d,
          y1 + 0.012 + (p[0] - hx) * Math.sin(la) + Math.cos(la) * d,
          p[1]
        ], back = out2.filter((p) => p[1] <= zf - 0.3 + 1e-6).map((p) => [p[0], Math.min(p[1], zf - 0.5)]), m = back.length, lc = [-0.2, -0.05];
        for (let i = 0; i < m; i++) {
          const a = back[i], b2 = back[(i + 1) % m];
          if (Math.hypot(a[0] - b2[0], a[1] - b2[1]) < 1e-4) continue;
          M2.tri(lid2(lc, 0.02), lid2(a, 0.02), lid2(b2, 0.02));
          M2.tri(lid2(lc, 0), lid2(b2, 0), lid2(a, 0));
          M2.quad(lid2(a, 0), lid2(b2, 0), lid2(b2, 0.02), lid2(a, 0.02), 1);
        }
        const pr = lid2([W4 / 2 - 0.22, 0.12], 0);
        M2.tube([[W4 / 2 - 0.09, y1 - 0.02, 0.2], [(W4 / 2 - 0.09 + pr[0]) / 2, (y1 + pr[1]) / 2, 0.16], pr], 0.011, 6);
        for (const [x, z] of [[-W4 / 2 + 0.16, zf - 0.32], [W4 / 2 - 0.16, zf - 0.32], [-W4 / 2 + 0.34, -zf + 0.32]]) {
          M2.lathe([[0.03, 0.05], [0.036, 0.09], [0.028, 0.14], [0.05, 0.42], [0.062, 0.58], [0.07, y0]], 14, x, 0, z);
          M2.mat("gold").ball(0.027, 12, x, 0.027, z);
          M2.mat("ebony");
        }
        for (const s2 of [-1, 1])
          M2.tube([[s2 * 0.09, 0.12, zf - 0.4], [s2 * 0.08, 0.36, zf - 0.4], [s2 * 0.07, y0, zf - 0.4]], 0.012, 6);
        M2.box(0.28, 0.06, 0.09, 0, 0.09, zf - 0.4);
        M2.mat("gold");
        for (const x of [-0.07, 0, 0.07]) M2.rbox(0.022, 0.012, 0.1, 5e-3, x, 0.085, zf - 0.32);
      },
      pianobench(M2) {
        M2.mat("ebony");
        for (const x of [-0.32, 0.32])
          for (const z of [-0.13, 0.13])
            M2.lathe([[0.014, 0], [0.024, 0.38]], 8, x, 0, z);
        M2.box(0.74, 0.06, 0.34, 0, 0.38, 0);
        M2.mat("velvetBlue").rbox(0.72, 0.075, 0.33, 0.03, 0, 0.42, 0, 0.015);
      },
      globe(M2, it) {
        M2.mat("woodDark");
        for (let i = 0; i < 3; i++)
          M2.at(
            0,
            0,
            0,
            i * 2.094,
            () => M2.tube(
              [[0, 0.42, 0.03], [0, 0.22, 0.09], [0, 0.03, 0.25]],
              [0.026, 0.02, 0.016],
              8
            )
          );
        M2.lathe([[0.02, 0.2], [0.035, 0.32], [0.028, 0.45], [0.04, 0.5]], 12);
        M2.lathe([[0.268, 0.74], [0.305, 0.74], [0.305, 0.765], [0.268, 0.765], [0.268, 0.74]], 32);
        for (let i = 0; i < 4; i++) {
          const a = i * 1.571 + 0.785;
          M2.tube(
            [
              [Math.cos(a) * 0.03, 0.47, Math.sin(a) * 0.03],
              [Math.cos(a) * 0.2, 0.56, Math.sin(a) * 0.2],
              [Math.cos(a) * 0.285, 0.74, Math.sin(a) * 0.285]
            ],
            0.011,
            6
          );
        }
        part(
          M2,
          {
            id: "living-globe",
            zone: "living",
            kind: "spin",
            pivot: [it.x, 0.755, it.z],
            axis: [-Math.sin(0.41) * Math.cos(0.5), Math.cos(0.41), Math.sin(0.41) * Math.sin(0.5)],
            title: "Повернуть глобус"
          },
          () => M2.at(
            0,
            0.755,
            0,
            0.5,
            () => M2.tilt(2, 0.41, () => {
              const g2 = M2.mat("globe").batch(), k = g2.uv.length;
              M2.lathe(
                Array.from({ length: 25 }, (_, i) => {
                  const a = -Math.PI / 2 + Math.PI * i / 24;
                  return [Math.max(0, Math.cos(a) * 0.245), Math.sin(a) * 0.245];
                }),
                40
              );
              const p = g2.pos, base3 = p.length / 3 - (g2.uv.length - k) / 2;
              let q = base3;
              for (let i = 0; i < 24; i++)
                for (let j = 0; j <= 40; j++)
                  for (const d of [0, 1]) {
                    g2.uv[q * 2] = j / 40;
                    g2.uv[q * 2 + 1] = (i + d) / 24;
                    q++;
                  }
              M2.mat("gold").tube(
                Array.from({ length: 32 }, (_, i) => {
                  const a = i / 32 * 2 * Math.PI;
                  return [Math.cos(a) * 0.258, Math.sin(a) * 0.258, 0];
                }),
                6e-3,
                6,
                true
              );
            })
          )
        );
      },
      olive(M2) {
        M2.mat("limestone").lathe(
          [[0, 0], [0.18, 0], [0.2, 0.04], [0.24, 0.36], [0.28, 0.4], [0.28, 0.45], [0.24, 0.45], [0.23, 0.4], [0, 0.4]],
          20
        );
        M2.mat("bark").tube(
          [[0, 0.38, 0], [0.03, 0.75, 0.01], [-0.02, 1.1, 0], [0.02, 1.35, 0.02]],
          [0.03, 0.026, 0.02, 0.012],
          7
        );
        crown(M2, "leafOlive", [0, 1.5, 0], [0.42, 0.45, 0.42], 150, 0.2, 5);
      },
      chandelier(M2) {
        M2.at(0, 1.3, 0, 0, () => chandelier(M2, 0.5, 8, 0.62));
      },
      curtains(M2) {
        for (const [x, z, ry] of windowsOf2) M2.at(x, 0, z, ry, () => curtains(M2, 1.3, 2.94, 0.19));
      },
      panels(M2) {
        const cols = [
          [
            -T2,
            -3.7,
            (z) => z,
            [[6.45, 8.8], [0.3, 4.4]]
          ],
          [
            T2,
            -12.05,
            (z) => -z,
            [[5.75, 8.8], [0.3, 3.25]]
          ]
        ];
        for (const [ry, x, L, runs] of cols)
          M2.at(
            x,
            0,
            0,
            ry,
            () => runs.forEach(
              ([a, b2]) => aroundWindows(M2, Math.min(L(a), L(b2)), Math.max(L(a), L(b2)), x < -12 ? [-1.9, -7.1] : [])
            )
          );
        M2.at(0, 0, 8.925, Math.PI, () => aroundWindows(M2, 3.8, 11.95, [5.9, 9.9]));
        M2.at(0, 0, 0.1, 0, () => {
          wainscot(M2, -11.95, -9.95);
          wainscot(M2, -4.45, -3.8);
        });
      }
    },
    lamps: [
      { id: "living-chandelier", pos: [-8.6, 2.75, 4.5], color: [1, 0.76, 0.48], power: 6.5, r: 0.42 },
      { id: "living-lamp", pos: [-8.05, 1.12, 6.1], color: [1, 0.7, 0.4], power: 1.3, r: 0.07 },
      { id: "living-sofa-lamp", pos: [-7.24, 1.2, 3.94], color: [1, 0.7, 0.4], power: 1.1, r: 0.06 },
      { id: "living-fire", pos: [-11.55, 0.32, 4.5], color: [1, 0.42, 0.13], power: 4.2, r: 0.14, fire: true }
    ],
    views: [
      { id: "living", title: "Гостиная", at: [-4.5, 5.7], look: [-10.6, 1.15, 4.95], sees: "fireplace" },
      { id: "living-hearth", title: "У камина", at: [-8.95, 6.6], look: [-11.7, 0.95, 4.35], sees: "fireplace" },
      { id: "living-window", title: "От камина к двери", at: [-10.9, 6.1], look: [-6.2, 1.2, 2.3], sees: "bookcase" }
    ],
    loci: [
      { id: "living-1", title: "Книжный шкаф", at: [-8.6, 1.75, 0.62], view: "living" },
      { id: "living-2", title: "Спинка дивана", at: [-7.7, 1.25, 4.3], view: "living" },
      { id: "living-3", title: "Каминная полка", at: [-11.25, 1.72, 4.5], view: "living" },
      { id: "living-4", title: "Лампа у окна", at: [-8.05, 1.72, 6.1], view: "living" },
      { id: "living-5", title: "Письменный стол", at: [-4.2, 1.25, 2.2], view: "living-window" },
      { id: "living-6", title: "Рояль", at: [-6.6, 1.95, 7.2], view: "living-window" }
    ]
  };
  function panelAt(M2, x, z) {
    M2.at(x, 0, 0, 0, () => panelFrame(M2, -0.07, 0.22, 0.07, 0.94, z, 0.02, 8e-3));
  }
  function book2(M2, mat, w, h, d) {
    M2.mat(mat).box(w, 4e-3, d, 0, 0, 0);
    M2.box(w, 4e-3, d, 0, h - 4e-3, 0);
    M2.box(5e-3, h, d, -w / 2 + 25e-4, 0, 0);
    M2.mat("paper").box(w - 0.012, h - 8e-3, d - 0.01, 2e-3, 4e-3, 0, "rkf");
  }
  function aroundWindows(M2, a, b2, windows) {
    const g2 = 0.78;
    let c = a;
    for (const w of windows.filter((q) => q > a && q < b2).sort((p, q) => p - q)) {
      if (w - g2 - c > 0.05) wainscot(M2, c, w - g2);
      M2.mat("trim").box(2 * g2, 0.5, 0.012, w, 0, 6e-3, "lrf");
      M2.box(2 * g2, 0.16, 0.026, w, 0, 0.013, "lrtf");
      panelFrame(M2, w - g2 + 0.09, 0.21, w + g2 - 0.09, 0.46, 0.012, 0.035, 0.014);
      c = w + g2;
    }
    if (b2 - c > 0.05) wainscot(M2, c, b2);
  }
  function wainscot(M2, a, b2) {
    M2.mat("trim").box(b2 - a, 0.88, 0.012, (a + b2) / 2, 0, 6e-3, "lrtf");
    M2.box(b2 - a, 0.045, 0.045, (a + b2) / 2, 0.88, 0.0225);
    M2.box(b2 - a, 0.16, 0.026, (a + b2) / 2, 0, 0.013, "lrtf");
    const n2 = Math.max(1, Math.round((b2 - a) / 0.75)), w = (b2 - a) / n2;
    for (let i = 0; i < n2; i++) panelFrame(M2, a + i * w + 0.07, 0.24, a + (i + 1) * w - 0.07, 0.8, 0.012, 0.035, 0.014);
  }
  function crown(M2, mat, c, r, n2, size, seed) {
    const rnd = seeded(seed);
    M2.mat(mat);
    const b2 = M2.batch();
    for (let i = 0; i < n2; i++) {
      const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, k = Math.cbrt(0.35 + 0.65 * rnd()), s2 = Math.sqrt(1 - u * u), dir = [s2 * Math.cos(a), u, s2 * Math.sin(a)], p = [c[0] + dir[0] * r[0] * k, c[1] + dir[1] * r[1] * k, c[2] + dir[2] * r[2] * k];
      const q = rnd() * Math.PI * 2, e = rnd() * 1.4 - 0.7, U = [Math.cos(q), Math.sin(e) * 0.6, Math.sin(q)], V = [-Math.sin(q) * Math.sin(e), Math.cos(e), Math.cos(q) * Math.sin(e)], h = size * (0.7 + 0.6 * rnd()), base3 = [];
      const nn = [dir[0] / r[0], dir[1] / r[1] + 0.3, dir[2] / r[2]];
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
        base3.push(
          M2.v(
            b2,
            [0, 1, 2].map((j) => p[j] + (U[j] * x + V[j] * y) * h / 2),
            nn,
            (x + 1) / 2,
            (y + 1) / 2
          )
        );
      b2.idx.push(base3[0], base3[1], base3[2], base3[0], base3[2], base3[3]);
    }
  }

  // src/rooms/garden.js
  var PI2 = Math.PI;
  var CZ = -28.5;
  var GX = 12.5;
  var OB = -35.4;
  var G2 = -0.75;
  var POOL = PITS.find((p) => p.id === "pool");
  var PW2 = POOL.x1 - POOL.x0;
  var PD = POOL.z1 - POOL.z0;
  var PX = (POOL.x0 + POOL.x1) / 2;
  var DEEP = -1.45;
  var WATER = -0.1;
  var DECK = { x0: -19.3, x1: -5.4, z0: -34.3, z1: -24.9 };
  var POOL_LIGHTS = [[POOL.x0, CZ, PI2 / 2], [PX - 2, POOL.z0, 0], [PX + 2, POOL.z0, 0]];
  var COL_R = 2.45;
  var polar = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];
  function hedgeRun(M2, path, w, h, y = 0, closed = false, mat = "boxwood") {
    const a = w / 2, k = Math.min(0.07, w * 0.22);
    M2.mat(mat).molding(
      [[a, 0], [a + 0.01, h * 0.5], [a, h - k], [a - k, h], [k - a, h], [-a, h - k], [-a - 0.01, h * 0.5], [-a, 0]],
      path,
      y,
      closed,
      0.5
    );
    if (!closed)
      for (const [p, q] of [
        [path[0], path[1]],
        [path[path.length - 1], path[path.length - 2]]
      ]) {
        const d = [p[0] - q[0], p[1] - q[1]], l = Math.hypot(...d), s2 = [-d[1] / l * a, d[0] / l * a];
        M2.quad(
          [p[0] - s2[0], y, p[1] - s2[1]],
          [p[0] - s2[0], y + h - k * 0.5, p[1] - s2[1]],
          [p[0] + s2[0], y + h - k * 0.5, p[1] + s2[1]],
          [p[0] + s2[0], y, p[1] + s2[1]]
        );
      }
  }
  function coarse(M2, fn, step3 = 0.8) {
    const t = M2.tess;
    M2.tess = step3;
    fn();
    M2.tess = t;
  }
  function card(M2, c, U, V, s2, N2) {
    const b2 = M2.batch(), at = (x, y, n2 = N2) => M2.v(
      b2,
      c.map((v, j) => v + (U[j] * x + V[j] * y) * s2),
      n2,
      (x + 1) / 2,
      (y + 1) / 2
    );
    if (!M2.matId.startsWith("bloom")) {
      const i = at(-1, -1), j = at(1, -1), k = at(1, 1), l = at(-1, 1);
      b2.idx.push(i, j, k, i, k, l);
      return;
    }
    const o = at(0, 0), rim = [0, 1, 2, 3, 4].map((i) => {
      const x = Math.sin(i * 1.2566), y = Math.cos(i * 1.2566);
      return at(
        x * 0.6,
        y * 0.6,
        N2.map((v, j) => v * 0.5 + (U[j] * x + V[j] * y) * 1.2)
      );
    });
    const up = N2[0] * (U[1] * V[2] - U[2] * V[1]) + N2[1] * (U[2] * V[0] - U[0] * V[2]) + N2[2] * (U[0] * V[1] - U[1] * V[0]) > 0 ? 1 : 0;
    for (let i = 0; i < 5; i++) b2.idx.push(o, rim[(i + up) % 5], rim[(i + 1 - up) % 5]);
  }
  function shell(M2, mat, c, r, n2, size, seed, low = -0.15) {
    const rnd = seeded(seed);
    M2.mat(mat);
    if (mat.startsWith("bloom")) n2 = Math.round(n2 * 1.25);
    for (let i = 0; i < n2; i++) {
      const u = low + (1 - low) * rnd(), a = rnd() * 6.283, s2 = Math.sqrt(1 - u * u), k = 0.82 + 0.2 * rnd(), d = [s2 * Math.cos(a), u, s2 * Math.sin(a)], p = d.map((v, j) => c[j] + v * r[j] * k), h = size * (0.7 + 0.6 * rnd()) / 2;
      const q = rnd() * 6.283, e = rnd() * 1.2 - 0.6, U = [Math.cos(q), 0, Math.sin(q)], V = [-Math.sin(q) * Math.sin(e), Math.cos(e), Math.cos(q) * Math.sin(e)], N2 = [d[0] / r[0], d[1] / r[1] + 0.4, d[2] / r[2]];
      card(M2, p, U, V, h, N2);
    }
  }
  function shrub(M2, x, z, r, h, leaf2, bloom, seed, nl = 70, nb = 34, y = 0) {
    shell(M2, leaf2, [x, y + h * 0.42, z], [r, h * 0.5, r], nl, 0.26, seed, -0.7);
    if (bloom) shell(M2, bloom, [x, y + h * 0.44, z], [r * 1.04, h * 0.53, r * 1.04], nb, 0.15, seed + 1, -0.2);
  }
  function flowers(M2, at, n2, h, blooms, seed, size = 0.17, leaf2 = "leafRose") {
    const rnd = seeded(seed);
    for (let i = 0; i < n2; i++) {
      const [x, z] = at(rnd), q = rnd() * 6.283, k = h * (0.75 + 0.5 * rnd()), c = Math.cos(q), t = Math.sin(q);
      M2.mat(leaf2);
      card(M2, [x, k * 0.42, z], [c, 0, t], [0, 1, 0], k * 0.42, [0.35 * t, 1, 0.35 * c]);
      M2.mat(blooms[Math.floor(rnd() * blooms.length)]);
      for (let j = 0; j < 2; j++) {
        const w = rnd() * 6.283, e = rnd() * 0.9 - 0.45;
        card(
          M2,
          [x + (rnd() - 0.5) * 0.14, k * (0.85 + 0.2 * rnd()), z + (rnd() - 0.5) * 0.14],
          [Math.cos(w), e, Math.sin(w)],
          [-Math.sin(w) * 0.8, 0.6, Math.cos(w) * 0.8],
          size * (0.3 + 0.2 * rnd()),
          [0, 1, 0]
        );
      }
    }
  }
  function pot(M2, r, h, mat = "terracottaPot") {
    M2.mat(mat).lathe(
      [
        [0, 0],
        [r * 0.66, 0],
        [r * 0.7, 0.03],
        [r * 0.7, 0.05],
        [r * 0.64, 0.06],
        [r * 0.86, h * 0.68],
        [r * 0.93, h * 0.7],
        [r * 0.93, h * 0.75],
        [r * 0.88, h * 0.77],
        [r * 0.9, h - 0.06],
        [r, h - 0.05],
        [r, h],
        [r * 0.86, h],
        [r * 0.84, h - 0.05]
      ],
      16
    );
    M2.mat("soil").lathe([[r * 0.85, h - 0.05], [0, h - 0.035]], 14);
    return h - 0.05;
  }
  function citrus(M2, seed, H3 = 1.95, r = 0.3, fruit = "orange") {
    const y = pot(M2, r, 0.5), c = H3 - 0.46, R3 = 0.43;
    M2.mat("bark").tube(
      [
        [0, y - 0.02, 0],
        [0.02, (y + c) / 2, 0.01],
        [0, c - 0.1, 0]
      ],
      [0.028, 0.024, 0.018],
      7
    );
    crown(M2, "leafCitrus", [0, c, 0], [R3 * 0.86, R3 * 0.86, R3 * 0.86], 130, 0.2, seed);
    const q = seeded(seed + 5);
    M2.mat(fruit);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + q(), v = -0.5 + 1.2 * q(), s2 = Math.sqrt(1 - v * v) * R3 * 0.98;
      M2.ball(0.036, 6, Math.cos(a) * s2, c + v * R3 * 0.95, Math.sin(a) * s2);
    }
  }
  function lampPost(M2, h = 1.95) {
    M2.mat("limestone").box(0.3, 0.12, 0.3);
    M2.mat("iron").lathe(
      [
        [0.09, 0.12],
        [0.08, 0.2],
        [0.045, 0.26],
        [0.055, 0.42],
        [0.034, 0.5],
        [0.026, h - 0.22],
        [0.05, h - 0.16],
        [0.03, h - 0.1],
        [0.075, h],
        [0, h]
      ],
      12
    );
    M2.at(0, h, 0, 0, () => lantern(M2));
  }
  function lantern(M2, k = 1) {
    const v = (r, i, y) => {
      const a = i * PI2 / 3;
      return [Math.sin(a) * r * k, y * k, Math.cos(a) * r * k];
    };
    M2.mat("iron");
    for (let i = 0; i < 6; i++) {
      M2.tube([v(0.078, i, 0.01), v(0.095, i, 0.14), v(0.112, i, 0.27)], 6e-3 * k, 4);
      M2.quad(v(0.13, i, 0.27), v(0.13, i + 1, 0.27), v(0.03, i + 1, 0.36), v(0.03, i, 0.36));
      M2.quad(v(0.13, i + 1, 0.27), v(0.13, i, 0.27), v(0, i, 0.27), v(0, i + 1, 0.2701));
    }
    M2.cyl(0.085 * k, 0.085 * k, 0.015 * k, 6, 0, 0, 0);
    M2.ball(0.022 * k, 8, 0, 0.385 * k, 0);
    M2.mat("bulb").lathe(
      [[0, 0.03], [0.026, 0.07], [0.03, 0.13], [0.012, 0.2], [0, 0.22]].map((p) => p.map((q) => q * k)),
      10
    );
  }
  function stoneBench(M2, w = 1.5) {
    M2.mat("limestone").rbox(w, 0.08, 0.44, 0.02, 0, 0.38, 0);
    for (const s2 of [-1, 1]) {
      M2.at(s2 * (w / 2 - 0.24), 0, 0, 0, () => {
        M2.box(0.16, 0.07, 0.4);
        M2.box(0.12, 0.24, 0.3, 0, 0.07, 0, "lrkf");
        M2.box(0.15, 0.07, 0.38, 0, 0.31, 0);
      });
    }
  }
  function urnPlanter(M2, seed, blooms = ["bloomRose", "bloomWhite"], k = 1) {
    M2.mat("limestone").lathe(
      [
        [0, 0],
        [0.17, 0],
        [0.17, 0.05],
        [0.08, 0.1],
        [0.075, 0.16],
        [0.13, 0.19],
        [0.23, 0.26],
        [0.27, 0.36],
        [0.255, 0.44],
        [0.32, 0.47],
        [0.33, 0.5],
        [0.28, 0.5],
        [0.25, 0.45],
        [0, 0.45]
      ].map((p) => p.map((q) => q * k)),
      16
    );
    shell(M2, "leafRose", [0, 0.52 * k, 0], [0.27 * k, 0.2 * k, 0.27 * k], 46, 0.17 * k, seed, -0.35);
    blooms.forEach(
      (b2, i) => shell(M2, b2, [0, 0.55 * k, 0], [0.3 * k, 0.24 * k, 0.3 * k], 22, 0.12 * k, seed + 1 + i, -0.25)
    );
  }
  var columns = Array.from({ length: 8 }, (_, i) => {
    const [x, z] = polar(COL_R, (i + 0.5) * PI2 / 4);
    return { id: "gazebo-col-" + i, x: GX + x, z: CZ + z, w: 0.4, d: 0.4, h: 3.2, round: true };
  });
  var seats = [0, 1, 2].map((i) => {
    const a = (90 + 45 * i) * PI2 / 180, [x, z] = polar(1.88, a);
    return { id: "gazebo-seat-" + i, x: GX + x, z: CZ + z, ry: a, w: 1.36, d: 0.46, h: 0.56 };
  });
  var exedra = Array.from({ length: 9 }, (_, i) => {
    const a = PI2 + (i - 4) * 0.4, [x, z] = polar(3.75, a);
    return { id: "exedra-" + i, x, z: OB + z, ry: a, w: 1.32, d: 0.6, h: 2.2 };
  });
  var PARTERRE = { w: 6.6, d: 5.4, x: 5.35, z: -21.6 };
  var garden_default = {
    zone: "garden",
    text: "Ось от террасы идёт через партер к солнечным часам и обелиску. На запад от часов — бассейн, на восток — беседка под медным куполом.",
    items: [
      // партер
      ...[-1, 1].map((s2) => ({
        id: "parterre-" + (s2 < 0 ? "w" : "e"),
        title: "Партер",
        type: "parterre",
        x: s2 * PARTERRE.x,
        z: PARTERRE.z,
        w: PARTERRE.w,
        d: PARTERRE.d,
        h: 0.5,
        side: s2
      })),
      ...[-1, 1].map((s2) => ({
        id: "garden-urn-" + (s2 < 0 ? "w" : "e"),
        title: "Ваза на тумбе",
        type: "pedestal",
        x: s2 * 1.72,
        z: -18.25,
        w: 0.62,
        d: 0.62,
        h: 1.65,
        seed: 300 + s2 * 9
      })),
      // круг
      { id: "sundial", title: "Солнечные часы", type: "sundial", x: 0, z: CZ, w: 2.1, d: 2.1, h: 1.2, round: true },
      ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b2], i) => ({
        id: "garden-citrus-" + i,
        title: "Апельсин в кадке",
        type: "citrus",
        x: a * 2.35,
        z: CZ + b2 * 2.35,
        w: 0.62,
        d: 0.62,
        h: 1.95,
        round: true,
        seed: 320 + i
      })),
      // бассейн
      { id: "pool", title: "Бассейн", type: "pool", x: PX, z: CZ, w: PW2, d: PD, h: 0.08, solid: false },
      {
        id: "pool-deck",
        type: "deck",
        x: (DECK.x0 + DECK.x1) / 2,
        z: (DECK.z0 + DECK.z1) / 2,
        w: DECK.x1 - DECK.x0,
        d: DECK.z1 - DECK.z0,
        h: 0.04,
        solid: false
      },
      ...[-1, 1].map((s2) => ({
        id: "lounger-" + (s2 < 0 ? "w" : "e"),
        title: "Шезлонг",
        type: "lounger",
        x: PX + s2 * 1.35,
        z: -32.75,
        w: 0.74,
        d: 2,
        h: 0.95,
        y: 0.04
      })),
      { id: "parasol", title: "Зонт", type: "parasol", x: PX, z: -33.35, y: 0.04, w: 0.5, d: 0.5, h: 2.75, round: true },
      {
        id: "pool-table",
        title: "Столик у бассейна",
        type: "pooltable",
        x: PX,
        z: -32.45,
        y: 0.04,
        w: 0.5,
        d: 0.5,
        h: 0.7,
        round: true
      },
      { id: "pool-ring", title: "Каменное кольцо", type: "ring", x: -20.4, z: CZ, ry: PI2 / 2, w: 1.5, d: 0.6, h: 2.35 },
      { id: "pool-hedge-w", type: "screen", x: -21.7, z: CZ, ry: PI2 / 2, w: 9.4, d: 0.7, h: 1.9 },
      { id: "pool-hedge-n", type: "screen", x: PX - 0.6, z: -35.2, w: 12.2, d: 0.6, h: 1.15 },
      // беседка
      { id: "gazebo", title: "Беседка", type: "gazebo", x: GX, z: CZ, w: 6.4, d: 6.4, h: 6, solid: false },
      ...columns,
      ...seats,
      { id: "gazebo-beds", type: "gazebobeds", x: GX, z: CZ, w: 9, d: 9, h: 1, solid: false },
      // конец оси
      { id: "obelisk", title: "Обелиск", type: "obelisk", x: 0, z: OB, w: 1.15, d: 1.15, h: 4.9 },
      { id: "exedra", type: "exedra", x: 0, z: OB, w: 8, d: 8, h: 2.2, solid: false },
      ...exedra,
      ...[-1, 1].map((s2) => ({
        id: "garden-bench-" + (s2 < 0 ? "w" : "e"),
        title: "Скамья у обелиска",
        type: "bench",
        x: s2 * 2.35,
        z: OB - 1.35,
        ry: -s2 * 1.05,
        w: 1.5,
        d: 0.46,
        h: 0.47
      })),
      // фонари и цветники у дома
      ...[
        [-1.85, -25.2],
        [1.85, -25.2],
        [-6, -31.9],
        [9.3, -30.2],
        [-14.1, -18.3],
        [14.1, -18.3]
      ].map(([x, z], i) => ({ id: "garden-lamp-" + i, title: "Фонарь", type: "post", x, z, w: 0.3, d: 0.3, h: 2.4 })),
      ...[-1, 1].map((s2) => ({
        id: "house-bed-" + (s2 < 0 ? "w" : "e"),
        title: "Гортензии",
        type: "housebed",
        x: s2 * 10.75,
        z: -10.25,
        w: 3.2,
        d: 1.2,
        h: 1.1,
        seed: 360 + s2 * 10
      })),
      ...[-1, 1].map((s2) => ({
        id: "rose-bed-" + (s2 < 0 ? "w" : "e"),
        title: "Розы у террасы",
        type: "rosebed",
        x: s2 * 5.7,
        z: -13.4,
        w: 6.2,
        d: 0.95,
        h: 0.9,
        seed: 380 + s2 * 10
      }))
    ],
    build: {
      // Квадрат в самшитовой раме: четыре треугольника цветов вокруг стриженого конуса.
      parterre(M2, it) {
        const a = it.w / 2, b2 = it.d / 2, i0 = a - 0.18, k0 = b2 - 0.18, R3 = 1.02, s2 = it.side;
        M2.tess = 0.6;
        M2.mat("gravelPale").box(it.w, 0.03, it.d, 0, 0, 0, "t");
        M2.tess = 0.28;
        hedgeRun(M2, [[-i0, -k0], [i0, -k0], [i0, k0], [-i0, k0]], 0.34, 0.4, 0, true);
        hedgeRun(
          M2,
          Array.from({ length: 20 }, (_, i) => polar(R3, i / 20 * 2 * PI2)),
          0.3,
          0.36,
          0,
          true
        );
        for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const l = Math.hypot(i0, k0), r = (R3 + 0.12) / l;
          hedgeRun(
            M2,
            [
              [x * i0 * r, z * k0 * r],
              [x * (i0 - 0.12), z * (k0 - 0.1)]
            ],
            0.28,
            0.34
          );
          M2.mat("boxwood").ball(0.34, 16, x * i0, 0.52, z * k0);
        }
        M2.mat("boxwood").lathe([[0.62, 0.06], [0.66, 0.16], [0.5, 0.75], [0.2, 1.62], [0.1, 1.74]], 18);
        M2.ball(0.23, 14, 0, 1.92, 0);
        for (const [q, blooms] of [
          [0, ["bloomRose", "bloomRose", "bloomWhite"]],
          [1, ["bloomWhite", "bloomLilac"]],
          [2, ["bloomRose", "bloomWhite", "bloomWhite"]],
          [3, ["bloomLilac", "bloomWhite"]]
        ])
          flowers(
            M2,
            (r) => {
              for (; ; ) {
                const x = (r() * 2 - 1) * (i0 - 0.34), z = (r() * 2 - 1) * (k0 - 0.34), u = x / i0, v = z / k0, side = Math.abs(u) > Math.abs(v) ? u > 0 ? 0 : 2 : v > 0 ? 1 : 3;
                if (side === q && Math.hypot(x, z) > R3 + 0.32 && Math.abs(Math.abs(u) - Math.abs(v)) > 0.13)
                  return [x, z];
              }
            },
            95,
            0.42,
            blooms,
            400 + q * 7 + s2 * 40
          );
      },
      pedestal(M2, it) {
        M2.mat("limestone").box(0.6, 0.12, 0.6);
        M2.box(0.52, 0.05, 0.52, 0, 0.12, 0, "lrtkf");
        M2.box(0.44, 0.66, 0.44, 0, 0.17, 0, "lrkf");
        M2.box(0.5, 0.05, 0.5, 0, 0.83, 0);
        M2.box(0.58, 0.07, 0.58, 0, 0.88, 0);
        M2.at(0, 0.95, 0, 0, () => urnPlanter(M2, it.seed, ["bloomCoral", "bloomWhite"]));
      },
      sundial(M2) {
        M2.mat("limestone").lathe([[1.05, 0], [1.05, 0.14], [0.99, 0.16], [0.86, 0.16], [0.86, 0.08]], 40);
        M2.mat("soil").lathe([[0.86, 0.09], [0.3, 0.09]], 24);
        flowers(M2, (r) => polar(0.4 + 0.42 * r(), r() * 6.283), 120, 0.34, ["bloomLilac"], 440, 0.13, "leafOlive");
        M2.mat("limestone").lathe(
          [
            [0.3, 0.08],
            [0.3, 0.2],
            [0.24, 0.23],
            [0.15, 0.3],
            [0.12, 0.42],
            [0.17, 0.62],
            [0.16, 0.7],
            [0.1, 0.82],
            [0.11, 0.88],
            [0.2, 0.92],
            [0.24, 0.96],
            [0.24, 1.02],
            [0, 1.02]
          ],
          24
        );
        M2.at(0, 1.02, 0, 0, () => {
          M2.mat("bronze").lathe([[0.2, 0], [0.2, 0.012], [0.17, 0.016], [0, 0.016]], 30);
          for (let i = 0; i < 12; i++)
            M2.at(0, 0.016, 0, i * PI2 / 6, () => M2.box(6e-3, 4e-3, 0.035, 0, 0, 0.15, "lrtkf"));
          for (const s2 of [-1, 1]) {
            const p = [[s2 * 4e-3, 0.016, 0.12], [s2 * 4e-3, 0.016, -0.12], [s2 * 4e-3, 0.17, -0.12]];
            s2 < 0 ? M2.tri(p[1], p[0], p[2]) : M2.tri(...p);
          }
          M2.tube([[0, 0.016, 0.12], [0, 0.093, 0], [0, 0.17, -0.12]], 6e-3, 5);
        });
      },
      citrus(M2, it) {
        citrus(M2, it.seed);
      },
      // Чаша: дно и стенки смальтой, римские ступени с востока, бортик, вода на 16 см ниже бортика.
      pool(M2) {
        const a = PW2 / 2, b2 = PD / 2, t = 0.55, X = M2.cuts(-a, a, [], t), Z2 = M2.cuts(-b2, b2, [], t), low = -0.32;
        M2.tess = t;
        const wall3 = (p, q) => {
          M2.mat("poolTile").quad([p[0], DEEP, p[1]], [q[0], DEEP, q[1]], [q[0], low, q[1]], [p[0], low, p[1]]);
          M2.mat("poolBand").quad([p[0], low, p[1]], [q[0], low, q[1]], [q[0], 0.02, q[1]], [p[0], 0.02, p[1]]);
        };
        wall3([-a, -b2], [a, -b2]);
        wall3([a, -b2], [a, b2]);
        wall3([a, b2], [-a, b2]);
        wall3([-a, b2], [-a, -b2]);
        M2.mat("poolTile").grid([0, DEEP, 0], [1, 0, 0], [0, 0, -1], X, Z2);
        M2.mat("poolBand");
        const e = 0.6, f = 0.12;
        for (const s2 of [-1, 1]) {
          M2.box(2 * (a - e), 4e-3, f, 0, DEEP, s2 * (b2 - e), "t");
          M2.box(f, 4e-3, 2 * (b2 - e) - f, s2 * (a - e), DEEP, 0, "t");
        }
        for (let i = 0; i < 4; i++) {
          const w = 0.32 * (4 - i), y2 = -0.36 - 0.27 * (3 - i), d = 2.6 + 0.5 * (3 - i);
          M2.mat("poolTile").box(w, y2 - DEEP, d, a - w / 2, DEEP, 0, "lkft");
          M2.mat("poolBand").box(0.05, 4e-3, d, a - w + 0.03, y2, 0, "t");
        }
        M2.mat("limestone");
        const c = 0.36, o = 0.05, h = 0.06, y = 0.02;
        for (const s2 of [-1, 1]) {
          M2.box(PW2 + 2 * (c - o), h, c, 0, y, s2 * (b2 + c / 2 - o));
          M2.box(c, h, PD - 2 * o, s2 * (a + c / 2 - o), y, 0, "lrbt");
        }
        M2.mat("bronze");
        for (const s2 of [-1, 1])
          M2.tube(
            [
              [a + 0.22, 0.06, s2 * 0.95],
              [a + 0.2, 0.5, s2 * 0.95],
              [a + 0.12, 0.62, s2 * 0.95],
              [a - 0.04, 0.66, s2 * 0.95],
              [a - 0.24, 0.58, s2 * 0.95],
              [a - 1, 0.1, s2 * 0.95],
              [a - 1.12, -0.12, s2 * 0.95],
              [a - 1.12, -1.2, s2 * 0.95]
            ],
            0.016,
            8
          );
        for (const [x, z, q] of POOL_LIGHTS)
          M2.at(
            x - PX,
            -0.62,
            z - CZ,
            q,
            () => M2.tilt(0, PI2 / 2, () => {
              M2.mat("bronze").lathe([[0.13, 0], [0.13, 0.02], [0.095, 0.03]], 18);
              M2.mat("bulb").lathe([[0.095, 0.022], [0.05, 0.034], [0, 0.036]], 16);
            })
          );
        M2.mat("poolWater").grid([0, WATER, 0], [1, 0, 0], [0, 0, -1], X, Z2);
        M2.tess = 0.28;
      },
      deck(M2, it) {
        const x0 = it.x - it.w / 2, z1 = it.z + it.d / 2, y = 0.035;
        const us = M2.cuts(0, it.w, [POOL.x0 - x0, POOL.x1 - x0], 0.7), vs = M2.cuts(0, it.d, [z1 - POOL.z1, z1 - POOL.z0], 0.7);
        M2.mat("travertine").grid([-it.w / 2, y, it.d / 2], [1, 0, 0], [0, 0, -1], us, vs, (u, v) => {
          const x = x0 + u, z = z1 - v;
          return x > POOL.x0 && x < POOL.x1 && z > POOL.z0 && z < POOL.z1;
        });
        M2.mat("limestone").molding(
          [[0, 0], [0, 0.05], [-0.14, 0.05], [-0.14, 0.03]],
          [[it.w / 2, it.d / 2], [it.w / 2, -it.d / 2], [-it.w / 2, -it.d / 2], [-it.w / 2, it.d / 2]].reverse(),
          0,
          true,
          0.8
        );
      },
      lounger(M2) {
        M2.mat("teak");
        for (const s2 of [-1, 1]) {
          M2.box(0.06, 0.07, 1.96, s2 * 0.33, 0.24, 0);
          for (const z of [-0.8, 0.8]) M2.box(0.055, 0.24, 0.055, s2 * 0.33, 0, z);
        }
        for (let i = 0; i < 9; i++) M2.box(0.6, 0.025, 0.085, 0, 0.275, 0.92 - i * 0.145, "lrtkf");
        M2.mat("canvas").rbox(0.62, 0.09, 1.3, 0.035, 0, 0.3, 0.32, 0.01, 2);
        M2.at(
          0,
          0.32,
          -0.3,
          0,
          () => M2.tilt(0, -0.98, () => {
            M2.mat("teak").box(0.62, 0.74, 0.03, 0, 0, -0.06);
            M2.mat("canvas").rbox(0.62, 0.76, 0.09, 0.035, 0, 0, 0, 0, 2);
            M2.mat("canvasStripe").rbox(0.46, 0.2, 0.1, 0.045, 0, 0.5, 0.07, 0, 2);
          })
        );
        M2.mat("teak").tube([[0, 0.26, -0.72], [0, 0.45, -0.74], [0, 0.62, -0.76]], 0.02, 6);
        M2.mat("canvasStripe").rbox(0.63, 0.03, 0.42, 0.012, 0, 0.385, 0.7);
      },
      parasol(M2) {
        M2.mat("limestone").lathe([[0.25, 0], [0.25, 0.06], [0.1, 0.1], [0.05, 0.16], [0, 0.16]], 20);
        M2.mat("teak").cyl(0.024, 0.02, 2.6, 10, 0, 0.1, 0);
        M2.ball(0.035, 10, 0, 2.72, 0);
        for (let i = 0; i < 8; i++) {
          const a = i * PI2 / 4;
          M2.mat(i & 1 ? "parasolB" : "parasol").lathe(
            [[1.5, 2], [1.52, 2.14], [0.8, 2.44], [0.05, 2.68]],
            3,
            0,
            0,
            0,
            a,
            a + PI2 / 4
          );
          M2.mat("teak");
          const [x, z] = polar(1, a);
          M2.tube([[x * 0.03, 2.62, z * 0.03], [x * 0.8, 2.41, z * 0.8], [x * 1.48, 2.12, z * 1.48]], 8e-3, 4);
        }
      },
      pooltable(M2) {
        M2.mat("teak").cyl(0.25, 0.25, 0.03, 22, 0, 0.42, 0);
        for (let i = 0; i < 3; i++) {
          const [x, z] = polar(1, i * 2.094);
          M2.tube([[x * 0.2, 0, z * 0.2], [x * 0.09, 0.22, z * 0.09], [x * 0.17, 0.42, z * 0.17]], 0.013, 6);
        }
        M2.mat("crystal").lathe([[0, 0], [0.045, 0], [0.05, 0.12], [0.03, 0.17], [0.034, 0.21]], 14, -0.07, 0.45, 0.03);
        for (const [x, z] of [[0.08, 0.1], [0.12, -0.05]])
          M2.lathe([[0, 0], [0.026, 0], [0.032, 0.1]], 10, x, 0.45, z);
        M2.mat("canvasCoral").box(0.17, 0.025, 0.12, -0.02, 0.45, -0.14);
      },
      // Кольцо из тёсаного камня: сквозь него с дорожки виден кусок изгороди.
      ring(M2) {
        M2.mat("limestone").box(1, 0.5, 0.56);
        M2.box(1.12, 0.08, 0.62, 0, 0.5, 0);
        M2.box(0.5, 0.1, 0.34, 0, 0.58, 0);
        M2.mat("marble").tube(
          Array.from({ length: 36 }, (_, i) => {
            const a = i / 36 * 2 * PI2;
            return [Math.sin(a) * 0.62, 1.48 + Math.cos(a) * 0.62 + 0, 0.05 * Math.sin(2 * a)];
          }),
          Array.from({ length: 36 }, (_, i) => 0.15 + 0.045 * Math.cos(i / 36 * 2 * PI2 + PI2)),
          14,
          true
        );
      },
      screen(M2, it) {
        hedgeRun(
          M2,
          [[-it.w / 2 + 0.05, 0], [it.w / 2 - 0.05, 0]],
          it.d - 0.06,
          it.h,
          0,
          false,
          "hedge"
        );
      },
      // Ротонда: восемь тосканских колонн, антаблемент и медный купол, сходящийся к шишке.
      gazebo(M2) {
        const H3 = 2.75, y0 = 0.1, yt = y0 + H3;
        M2.mat("limestone").lathe([[3.2, 0], [3.2, 0.05], [2.95, 0.05], [2.95, y0], [2.2, y0]], 48);
        M2.mat("marbleBand").lathe([[2.2, y0], [2.06, y0]], 48);
        M2.mat("travertine").lathe([[2.06, y0], [1.4, y0], [0.72, y0]], 40);
        M2.mat("marbleBand").lathe([[0.72, y0], [0.62, y0]], 36);
        M2.mat("marble").lathe([[0.62, y0], [0, y0]], 32);
        M2.mat("limestone");
        for (const c of columns)
          M2.at(c.x - GX, y0, c.z - CZ, Math.atan2(c.x - GX, c.z - CZ), () => {
            M2.box(0.46, 0.08, 0.46);
            M2.lathe(
              [
                [0.215, 0.08],
                [0.225, 0.12],
                [0.2, 0.16],
                [0.175, 0.19],
                [0.17, 0.95],
                [0.145, H3 - 0.26],
                [0.16, H3 - 0.24],
                [0.145, H3 - 0.2],
                [0.145, H3 - 0.15],
                [0.2, H3 - 0.08]
              ],
              18
            );
            M2.box(0.44, 0.08, 0.44, 0, H3 - 0.08, 0);
          });
        M2.lathe(
          [
            [2.2, yt + 0.62],
            [2.2, yt],
            [2.7, yt],
            [2.7, yt + 0.16],
            [2.73, yt + 0.18],
            [2.73, yt + 0.38],
            [2.8, yt + 0.42],
            [2.96, yt + 0.48],
            [2.96, yt + 0.55],
            [3.02, yt + 0.62],
            [2.72, yt + 0.66],
            [2.72, yt + 0.76],
            [2.6, yt + 0.76]
          ],
          56
        );
        const yd = yt + 0.74, D3 = (t) => [2.62 * Math.cos(t * PI2 / 2) ** 0.92, yd + 1.85 * Math.sin(t * PI2 / 2)];
        M2.mat("patina").lathe([...Array.from({ length: 12 }, (_, i) => D3(i / 12)), [0.2, yd + 1.85]], 48);
        for (let i = 0; i < 16; i++) {
          const [x, z] = polar(1, i * PI2 / 8);
          M2.tube(
            [0, 0.2, 0.4, 0.6, 0.8, 0.94].map((t) => {
              const [r, y] = D3(t);
              return [x * (r + 0.01), y + 0.01, z * (r + 0.01)];
            }),
            0.026,
            5
          );
        }
        M2.mat("limestone").lathe(
          [
            [0.27, yd + 1.79],
            [0.29, yd + 1.87],
            [0.14, yd + 1.91],
            [0.1, yd + 1.99],
            [0.17, yd + 2.09],
            [0.16, yd + 2.21],
            [0.05, yd + 2.35],
            [0, yd + 2.37]
          ],
          18
        );
        M2.mat("domeSky").lathe(
          [
            ...Array.from({ length: 9 }, (_, i) => [
              2.2 * Math.sin(i / 8 * PI2 / 2),
              yt + 0.5 + 1.25 * Math.cos(i / 8 * PI2 / 2)
            ])
          ],
          40
        );
        M2.mat("gold").lathe(
          [[0.3, yt + 1.71], [0.24, yt + 1.68], [0, yt + 1.66]].reverse(),
          20
        );
        M2.mat("iron").tube([[0, yt + 1.7, 0], [0, yt + 0.9, 0], [0, yt + 0.02, 0]], 8e-3, 5);
        M2.at(0, yt - 0.42, 0, 0, () => lantern(M2, 1.1));
        const a0 = 68 * PI2 / 180, a1 = 202 * PI2 / 180;
        M2.mat("limestone").lathe(
          [
            [1.68, 0.46],
            [2.08, 0.46],
            [2.1, 0.48],
            [2.1, 0.52],
            [2.08, 0.54],
            [1.66, 0.54],
            [1.64, 0.52],
            [1.64, 0.48],
            [1.68, 0.46]
          ],
          28,
          0,
          0,
          0,
          a0,
          a1
        );
        for (let i = 0; i < 7; i++) {
          const a = a0 + 0.06 + (a1 - a0 - 0.12) * i / 6, [x, z] = polar(1.87, a);
          M2.at(x, y0, z, a, () => M2.box(0.14, 0.38, 0.34, 0, 0, 0, "lrkf"));
        }
        for (const a of [a0, a1]) {
          const [x, z] = polar(1.87, a);
          M2.at(x, 0.462, z, a, () => M2.box(0.03, 0.08, 0.44));
        }
        M2.at(...[polar(1.86, 1.9)].map(([x, z]) => [x, 0.54, z])[0], 1.9 + PI2, () => cushions(M2));
        M2.at(...[polar(1.86, 2.9)].map(([x, z]) => [x, 0.54, z])[0], 2.9 + PI2, () => cushions(M2, "canvasCoral"));
      },
      gazebobeds(M2) {
        let k = 0;
        for (const [a, b2] of [[24, 243], [297, 336]]) {
          const A = a * PI2 / 180, B3 = b2 * PI2 / 180, n2 = Math.round((B3 - A) * 3.95 / 0.95), p = Array.from(
            { length: Math.round((B3 - A) * 8) + 1 },
            (_, i, q) => polar(4.45, A + (B3 - A) * i / Math.round((B3 - A) * 8))
          );
          hedgeRun(M2, p, 0.26, 0.32);
          M2.mat("soil").lathe(
            [[4.36, 0.03], [3.3, 0.03]],
            Math.round((B3 - A) * 10),
            0,
            0,
            0,
            A,
            B3
          );
          for (let i = 0; i < n2; i++) {
            const t = A + (B3 - A) * (i + 0.5) / n2, [x, z] = polar(3.88, t);
            shrub(
              M2,
              x,
              z,
              0.46,
              i % 3 ? 0.72 : 0.95,
              "leafRose",
              ["bloomWhite", "bloomRose", "bloomWhite", "bloomLilac"][k++ % 4],
              500 + k * 3,
              34,
              22
            );
          }
        }
        for (const i of [0, 5]) {
          const [x, z] = polar(COL_R, (i + 0.5) * PI2 / 4), r = seeded(560 + i);
          for (let j = 0; j < 7; j++)
            shell(
              M2,
              "leafRose",
              [x + Math.cos(j * 1.9) * 0.16, 0.5 + j * 0.42, z + Math.sin(j * 1.9) * 0.16],
              [0.22, 0.28, 0.22],
              16,
              0.2,
              570 + i * 10 + j,
              -0.9
            );
          for (let j = 0; j < 7; j++)
            shell(
              M2,
              "bloomRose",
              [x + Math.cos(j * 1.9) * 0.17, 0.55 + j * 0.42 + r() * 0.1, z + Math.sin(j * 1.9) * 0.17],
              [0.25, 0.28, 0.25],
              9,
              0.13,
              640 + i * 10 + j,
              -0.9
            );
        }
      },
      obelisk(M2) {
        M2.mat("limestone").box(1.15, 0.16, 1.15);
        M2.box(1, 0.08, 1, 0, 0.16, 0, "lrtkf");
        M2.box(0.82, 0.82, 0.82, 0, 0.24, 0, "lrkf");
        M2.box(0.92, 0.06, 0.92, 0, 1.06, 0);
        M2.box(1.02, 0.07, 1.02, 0, 1.12, 0);
        M2.mat("bronze");
        for (const x of [-1, 1]) for (const z of [-1, 1]) M2.ball(0.07, 12, x * 0.24, 1.25, z * 0.24, 0.85);
        M2.mat("limestone");
        const v = (r, y, i) => {
          const a = i * PI2 / 2 + PI2 / 4;
          return [Math.sin(a) * r * 1.4142, y, Math.cos(a) * r * 1.4142];
        };
        M2.box(0.66, 0.06, 0.66, 0, 1.31, 0);
        for (let i = 0; i < 4; i++) {
          M2.quad(v(0.29, 1.37, i - 1), v(0.29, 1.37, i), v(0.19, 4.5, i), v(0.19, 4.5, i - 1));
          M2.quad(v(0.19, 4.5, i - 1), v(0.19, 4.5, i), v(2e-3, 4.86, i), v(2e-3, 4.86, i - 1));
        }
        M2.mat("bronze").at(
          0,
          0.62,
          0.41,
          0,
          () => M2.tilt(
            0,
            PI2 / 2,
            () => M2.lathe([[0.24, 0], [0.24, 0.02], [0.19, 0.03], [0.17, 0.015], [0.05, 0.015], [0, 0.04]], 28)
          )
        );
      },
      exedra(M2) {
        hedgeRun(
          M2,
          Array.from({ length: 29 }, (_, i) => polar(3.75, PI2 + (i / 14 - 1) * 1.78)),
          0.62,
          2.2,
          0,
          false,
          "hedge"
        );
        for (const s2 of [-1, 1]) {
          const [x, z] = polar(3.75, PI2 + s2 * 1.86);
          M2.mat("boxwood").ball(0.5, 18, x, 2.45, z * 1);
          M2.mat("hedge").box(0.8, 2.1, 0.8, x, 0, z, "lrtkf");
        }
      },
      bench(M2) {
        stoneBench(M2);
      },
      post(M2) {
        lampPost(M2);
      },
      housebed(M2, it) {
        const r = seeded(it.seed);
        M2.mat("soil").box(it.w, 0.05, it.d, 0, 0, 0, "lrtkf");
        for (let i = 0; i < 4; i++)
          shrub(
            M2,
            -1.2 + i * 0.8,
            0.12 * (r() - 0.5),
            0.5,
            0.9 + 0.15 * r(),
            "leafRose",
            i % 2 ? "bloomWhite" : "bloomBlue",
            it.seed + i * 3,
            60,
            34
          );
        hedgeRun(M2, [[-it.w / 2 + 0.1, -it.d / 2 + 0.1], [it.w / 2 - 0.1, -it.d / 2 + 0.1]], 0.2, 0.26);
      },
      rosebed(M2, it) {
        M2.mat("soil").box(it.w, 0.05, it.d, 0, 0, 0, "lrtkf");
        hedgeRun(M2, [[-it.w / 2 + 0.1, -it.d / 2 + 0.12], [it.w / 2 - 0.1, -it.d / 2 + 0.12]], 0.22, 0.28);
        for (let i = 0; i < 8; i++)
          shrub(
            M2,
            -2.7 + i * 0.77,
            0.12,
            0.4,
            i % 2 ? 0.62 : 0.8,
            "leafRose",
            ["bloomWhite", "bloomRose"][i % 2],
            it.seed + i * 3,
            38,
            26
          );
      }
    },
    lamps: [
      ...[[-1.85, -25.2], [1.85, -25.2], [-6, -31.9], [9.3, -30.2], [-14.1, -18.3], [14.1, -18.3]].map(([x, z], i) => ({
        id: "garden-lamp-" + i,
        pos: [x, G2 + 2.08, z],
        color: [1, 0.74, 0.44],
        power: 1.1,
        r: 0.05
      })),
      ...POOL_LIGHTS.map(([x, z, q], i) => ({
        id: "pool-light-" + i,
        pos: [x + Math.sin(q) * 0.2, G2 - 0.62, z + Math.cos(q) * 0.2],
        color: [1, 0.86, 0.66],
        power: 1,
        r: 0.07
      })),
      { id: "gazebo-lantern", pos: [GX, G2 + 2.6, CZ], color: [1, 0.76, 0.48], power: 1.2, r: 0.06 }
    ],
    views: [
      { id: "garden", title: "Сад", at: [0, -34.1], look: [0, 1.5, -12], sees: "sundial" },
      { id: "garden-pool", title: "У бассейна", at: [-6.4, -24.75], look: [-13.3, -0.75, -30.4], sees: "pool" },
      { id: "garden-gazebo", title: "Перед беседкой", at: [5, -26.2], look: [12.4, 1.5, -28.7], sees: "gazebo" }
    ],
    loci: [
      { id: "garden-1", title: "Солнечные часы", at: [0, 0.65, CZ], view: "garden" },
      { id: "garden-2", title: "Ступени бассейна", at: [-8, 0.35, CZ], view: "garden-pool" },
      { id: "garden-3", title: "Шезлонг под зонтом", at: [PX + 1.35, 0.45, -32.6], view: "garden-pool" },
      { id: "garden-4", title: "Каменное кольцо", at: [-20.35, 0.75, CZ], view: "garden-pool" },
      { id: "garden-5", title: "Скамья в беседке", at: [14.1, 0.3, -29.3], view: "garden-gazebo" }
    ]
  };
  function cushions(M2, mat = "canvasStripe") {
    M2.mat(mat).rbox(0.5, 0.07, 0.38, 0.03, 0, 0, 0, 0.01);
  }

  // src/rooms/terrace.js
  var PI3 = Math.PI;
  var W2 = -9.375;
  var TX = -5.75;
  var TZ = -11;
  var seat = [0, 1, 2, 3].map((i) => {
    const a = PI3 / 4 + i * PI3 / 2;
    return {
      id: "terrace-chair-" + i,
      title: "Садовый стул",
      type: "chair",
      x: TX + Math.sin(a) * 1.07,
      z: TZ + Math.cos(a) * 1.07,
      ry: a + PI3,
      w: 0.44,
      d: 0.48,
      h: 0.88
    };
  });
  function wickerSeat(M2, w, cushion2 = "canvas", pillows = ["canvasStripe"], d = 0.8) {
    const a = w / 2, b2 = d / 2, r = 0.2, path = [
      [-a, b2],
      [-a, -b2 + r],
      [-a + r * 0.3, -b2 + r * 0.3],
      [-a + r, -b2],
      [a - r, -b2],
      [a - r * 0.3, -b2 + r * 0.3],
      [a, -b2 + r],
      [a, b2]
    ], L = [0];
    for (let i = 1; i < path.length; i++)
      L.push(L[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const T13 = L[L.length - 1], at = (t) => {
      const q = Math.min(1, Math.max(0, t)) * T13;
      let i = 0;
      while (i < L.length - 2 && L[i + 1] < q) i++;
      const k = (q - L[i]) / (L[i + 1] - L[i]);
      return [path[i][0] + (path[i + 1][0] - path[i][0]) * k, path[i][1] + (path[i + 1][1] - path[i][1]) * k];
    };
    const top2 = (t) => {
      const z = at(t)[1], k = Math.min(1, Math.max(0, (b2 - z) / (d * 0.95)));
      return 0.56 + 0.22 * k * k * (3 - 2 * k);
    }, n2 = Math.round(T13 / 0.16);
    M2.mat("wickerPale");
    M2.surface(
      (s2, t) => {
        const [x, z] = at(1 - s2);
        return [x, 0.06 + (top2(1 - s2) - 0.06) * t, z];
      },
      n2,
      3,
      T13,
      0.8
    );
    M2.surface(
      (s2, t) => {
        const [x, z] = at(s2), k = 0.94;
        return [x * k, 0.3 + (top2(s2) - 0.3) * t, z * k + 0.01];
      },
      n2,
      2,
      T13,
      0.8
    );
    M2.tube(
      Array.from({ length: n2 + 1 }, (_, i) => {
        const [x, z] = at(i / n2);
        return [x * 0.97, top2(i / n2), z * 0.97];
      }),
      0.028,
      5
    );
    for (const s2 of [-1, 1]) {
      M2.tube([[s2 * a * 0.97, 0, b2 - 0.01], [s2 * a * 0.97, 0.3, b2 - 0.01], [s2 * a * 0.97, 0.57, b2 - 0.01]], 0.024, 5);
      M2.ball(0.03, 8, s2 * a * 0.97, 0.565, b2 - 0.01);
    }
    M2.box(w - 0.08, 0.2, 0.03, 0, 0.1, b2 - 0.05, "fk");
    M2.box(w - 0.08, 0.03, d - 0.08, 0, 0.29, 0, "t");
    const m = Math.max(1, Math.round((w - 0.14) / 0.68)), cw = (w - 0.14) / m;
    for (let i = 0; i < m; i++) {
      const x = -(w - 0.14) / 2 + cw * (i + 0.5);
      M2.mat(cushion2).rbox(cw - 0.015, 0.13, d - 0.12, 0.045, x, 0.31, 0.03, 0.025, 2);
      M2.at(x, 0.42, -b2 + 0.13, 0, () => M2.tilt(0, -0.2, () => M2.rbox(cw - 0.04, 0.4, 0.13, 0.055, 0, 0, 0, 0, 2)));
    }
    pillows.forEach(
      (p, i) => M2.mat(p).at(
        pillows.length > 1 ? (i ? 1 : -1) * (a - 0.33) : 0.08,
        0.45,
        -b2 + 0.27,
        i ? -0.25 : 0.2,
        () => M2.tilt(0, -0.32, () => M2.rbox(0.38, 0.36, 0.12, 0.055, 0, 0, 0, 0, 2))
      )
    );
  }
  function climber(M2, w, h, seed, bloom = "bloomRose", nl = 190, nb = 170) {
    M2.mat("lath");
    const n2 = Math.round(w / 0.3), k = Math.round(h / 0.34);
    for (let i = 0; i <= n2; i++) M2.box(0.025, h, 0.02, -w / 2 + w * i / n2, 0, 0.035, "lrf", 1.4);
    for (let i = 0; i <= k; i++) M2.box(w + 0.06, 0.025, 0.018, 0, 0.12 + (h - 0.2) * i / k, 0.054, "tf", 1);
    const r = seeded(seed);
    M2.mat("bark");
    for (const s2 of [-1, 0, 1])
      M2.tube(
        [
          [s2 * 0.06, 0, 0.09],
          [s2 * w * 0.16, h * 0.3, 0.075],
          [s2 * w * 0.3 + 0.05, h * 0.62, 0.07],
          [s2 * w * 0.36, h * 0.92, 0.07]
        ],
        [0.02, 0.014, 0.01, 5e-3],
        5
      );
    const put = (mat, m, size, z) => {
      M2.mat(mat);
      for (let i = 0; i < m; i++) {
        const v = r() ** 0.72, x = (r() - 0.5) * w * (0.35 + 0.75 * v), y = 0.15 + v * (h - 0.1) + 0.06 * r(), s2 = size * (0.35 + 0.3 * r()), a = r() * 6.283, e = (r() - 0.5) * 0.9, U = [Math.cos(a), Math.sin(a), e * 0.5], V = [-Math.sin(a), Math.cos(a), e];
        card(M2, [x, y, z + 0.1 * r()], U, V, s2, [0, 0.35, 1]);
      }
    };
    put("leafRose", nl, 0.24, 0.08);
    put(bloom, nb, 0.115, 0.12);
  }
  var terrace_default = {
    zone: "terrace",
    text: "Каменная терраса продолжает садовую галерею: слева накрыт стол, справа плетёный диван. Со ступеней видна вся ось сада.",
    items: [
      {
        id: "terrace-table",
        title: "Накрытый стол",
        type: "table",
        x: TX,
        z: TZ,
        w: 1.16,
        d: 1.16,
        h: 0.74,
        round: true
      },
      ...seat,
      { id: "terrace-sofa", title: "Плетёный диван", type: "sofa", x: 5.9, z: -10.27, ry: PI3, w: 1.95, d: 0.84, h: 0.86 },
      {
        id: "terrace-armchair-w",
        title: "Плетёное кресло",
        type: "armchair",
        x: 4.15,
        z: -11.45,
        ry: PI3 / 2 + 0.12,
        w: 0.8,
        d: 0.8,
        h: 0.86
      },
      {
        id: "terrace-armchair-e",
        title: "Плетёное кресло",
        type: "armchair",
        x: 7.38,
        z: -11.2,
        ry: -PI3 / 2,
        w: 0.8,
        d: 0.8,
        h: 0.86
      },
      { id: "terrace-low", title: "Низкий столик", type: "low", x: 5.85, z: -11.45, w: 1.05, d: 0.56, h: 0.4 },
      ...[-1, 1].map((s2) => ({
        id: "terrace-ball-" + (s2 < 0 ? "w" : "e"),
        title: "Самшит в кадке",
        type: "ball",
        x: s2 * 1.375,
        z: -9.8,
        w: 0.52,
        d: 0.52,
        h: 1.12,
        round: true
      })),
      ...[-1, 1].map((s2) => ({
        id: "terrace-olive-" + (s2 < 0 ? "w" : "e"),
        title: "Олива",
        type: "olive",
        x: s2 * 8.18,
        z: -11.85,
        w: 0.66,
        d: 0.66,
        h: 2.2,
        round: true,
        seed: 700 + s2
      })),
      ...[-2.4, 2.4, -8.8, 8.8].map((x, i) => ({
        id: "terrace-urn-" + i,
        title: "Ваза с пеларгонией",
        type: "urn",
        x,
        z: -12.5,
        y: 0.96,
        w: 0.5,
        d: 0.5,
        h: 0.62,
        solid: false,
        seed: 710 + i * 5
      })),
      ...[
        [-4.15, 1.4, "bloomRose"],
        [4.15, 1.4, "bloomRose"],
        [-7.9, 1.7, "bloomWhite"],
        [7.9, 1.7, "bloomWhite"]
      ].map(([x, w, bloom], i) => ({
        id: "terrace-roses-" + i,
        title: "Плетистая роза",
        type: "climber",
        x,
        z: W2 - 0.08,
        ry: PI3,
        w,
        d: 0.14,
        h: 2.9,
        bloom,
        seed: 740 + i * 3
      })),
      ...[-1, 1].map((s2) => ({
        id: "terrace-lantern-" + (s2 < 0 ? "w" : "e"),
        title: "Фонарь у двери",
        type: "sconce",
        x: s2 * 1.375,
        z: W2,
        y: 1.95,
        ry: PI3,
        w: 0.3,
        d: 0.3,
        h: 0.6,
        solid: false
      }))
    ],
    build: {
      table(M2) {
        M2.mat("marble").lathe([[0.56, 0.705], [0.58, 0.715], [0.58, 0.73], [0.565, 0.74], [0, 0.74]], 36);
        M2.lathe([[0, 0.705], [0.56, 0.705]], 36);
        M2.mat("ironWhite").lathe([[0.05, 0.06], [0.03, 0.2], [0.045, 0.34], [0.028, 0.5], [0.06, 0.66], [0.2, 0.7]], 14);
        for (let i = 0; i < 4; i++)
          M2.at(
            0,
            0,
            0,
            i * PI3 / 2,
            () => M2.tube(
              [[0, 0.3, 0.03], [0, 0.2, 0.14], [0, 0.07, 0.24], [0, 0.02, 0.34]],
              [0.02, 0.018, 0.016, 0.02],
              6
            )
          );
        for (let i = 0; i < 4; i++)
          M2.at(0, 0.74, 0, PI3 / 4 + i * PI3 / 2, () => {
            M2.mat("canvasStripe").box(0.36, 3e-3, 0.27, 0, 0, 0.37, "lrtkf");
            M2.mat("porcelain").lathe(
              [[0, 4e-3], [0.06, 4e-3], [0.1, 0.018], [0.098, 0.021], [0.06, 9e-3], [0, 9e-3]],
              14,
              0,
              0,
              0.36
            );
            M2.lathe([[0, 0], [0.022, 0], [0.036, 0.05], [0.034, 0.05], [0.02, 6e-3], [0, 6e-3]], 9, 0.02, 0.012, 0.36);
            M2.mat("gold").box(0.012, 3e-3, 0.16, 0.125, 4e-3, 0.36, "lrtkf");
            M2.mat("crystal").lathe([[0, 0], [0.025, 0], [0.03, 0.09]], 8, -0.13, 3e-3, 0.27);
          });
        M2.mat("porcelain").lathe(
          [[0, 0.74], [0.05, 0.74], [0.055, 0.755], [0.12, 0.79], [0.14, 0.82], [0.135, 0.82], [0.11, 0.79], [0, 0.765]],
          22
        );
        M2.mat("orange");
        for (let i = 0; i < 6; i++) {
          const a = i * 1.257, q = i < 5 ? 0.066 : 0;
          M2.ball(0.036, 8, Math.cos(a) * q, i < 5 ? 0.81 : 0.855, Math.sin(a) * q);
        }
      },
      // Кованый стул с круглой спинкой.
      chair(M2) {
        M2.mat("ironWhite");
        for (const x of [-1, 1]) {
          M2.tube([[x * 0.17, 0, 0.2], [x * 0.15, 0.22, 0.16], [x * 0.17, 0.44, 0.15]], 0.011, 5);
          M2.tube(
            [
              [x * 0.19, 0, -0.22],
              [x * 0.16, 0.24, -0.17],
              [x * 0.17, 0.45, -0.17],
              [x * 0.185, 0.66, -0.2],
              [x * 0.13, 0.83, -0.22],
              [0, 0.88, -0.225]
            ],
            0.011,
            5
          );
        }
        M2.tube(
          Array.from({ length: 14 }, (_, i) => {
            const a = i / 14 * 2 * PI3;
            return [Math.sin(a) * 0.105, 0.68 + Math.cos(a) * 0.105, -0.205];
          }),
          8e-3,
          4,
          true
        );
        for (const s2 of [-1, 1])
          M2.tube([[s2 * 0.1, 0.45, -0.17], [s2 * 0.05, 0.52, -0.19], [s2 * 0.075, 0.6, -0.2]], 8e-3, 5);
        M2.lathe([[0, 0.43], [0.2, 0.43], [0.21, 0.44], [0.2, 0.452], [0, 0.452]], 14);
        M2.mat("canvas").lathe([[0.19, 0.452], [0.205, 0.475], [0.185, 0.5], [0.1, 0.508], [0, 0.51]], 14);
      },
      sofa(M2, it) {
        wickerSeat(M2, it.w, "canvas", ["canvasStripe", "canvasCoral"], it.d);
      },
      armchair(M2, it) {
        wickerSeat(M2, it.w, "canvas", [it.x < 5 ? "canvasStripe" : "canvasCoral"], it.d);
      },
      low(M2) {
        coarse(M2, () => {
          M2.mat("teak").rbox(1.05, 0.035, 0.56, 0.012, 0, 0.365, 0);
          for (const x of [-0.46, 0.46]) for (const z of [-0.22, 0.22]) M2.box(0.05, 0.365, 0.05, x, 0, z, "lrkf");
          M2.box(0.9, 0.02, 0.42, 0, 0.12, 0);
          M2.at(0.28, 0.4, 0, 0.4, () => lantern(M2, 0.75));
          M2.mat("book3").box(0.24, 0.03, 0.17, -0.3, 0.4, 0.05);
          M2.mat("book5").at(-0.3, 0.43, 0.05, 0.3, () => M2.box(0.21, 0.022, 0.15));
          M2.mat("porcelain").lathe(
            [[0, 0], [0.05, 0], [0.09, 0.03], [0.1, 0.06], [0.094, 0.06], [0, 0.02]],
            18,
            0.02,
            0.4,
            -0.08
          );
          M2.mat("leafOlive");
          shell(M2, "bloomWhite", [0.02, 0.47, -0.08], [0.09, 0.07, 0.09], 16, 0.08, 731);
        });
      },
      ball(M2) {
        M2.mat("limestone").box(0.5, 0.05, 0.5);
        M2.box(0.44, 0.44, 0.44, 0, 0.05, 0, "lrkf");
        M2.box(0.5, 0.06, 0.5, 0, 0.47, 0);
        M2.mat("boxwood").ball(0.3, 16, 0, 0.81, 0);
      },
      olive(M2, it) {
        const y = pot(M2, 0.32, 0.52);
        M2.mat("bark").tube(
          [[0, y - 0.03, 0], [0.04, 0.85, 0.02], [-0.03, 1.2, 0], [0.02, 1.5, 0.02]],
          [0.036, 0.03, 0.024, 0.014],
          7
        );
        crown(M2, "leafOlive", [0, 1.68, 0], [0.48, 0.48, 0.48], 170, 0.22, it.seed);
      },
      urn(M2, it) {
        urnPlanter(M2, it.seed, ["bloomCoral", "bloomCoral"], 0.76);
      },
      climber(M2, it) {
        M2.mat("terracottaPot").box(it.w * 0.7, 0.34, 0.24, 0, 0, 0.08);
        M2.at(0, 0.3, -0.07, 0, () => climber(M2, it.w, 2.6, it.seed, it.bloom));
      },
      sconce(M2) {
        M2.mat("iron").box(0.09, 0.2, 0.02, 0, 0.3, 0.01);
        M2.tube([[0, 0.42, 0.02], [0, 0.54, 0.08], [0, 0.54, 0.16], [0, 0.42, 0.17]], 9e-3, 6);
        M2.at(0, 0, 0.17, 0, () => lantern(M2, 1.05));
      }
    },
    lamps: [
      ...[-1, 1].map((s2) => ({
        id: "terrace-lantern-" + (s2 < 0 ? "w" : "e"),
        pos: [s2 * 1.375, 2.08, W2 - 0.17],
        color: [1, 0.74, 0.44],
        power: 1,
        r: 0.05
      })),
      {
        id: "terrace-candle",
        group: "terrace-candle",
        pos: [6.13, 0.5, -11.45],
        color: [1, 0.68, 0.36],
        power: 0.25,
        r: 0.03
      }
    ],
    views: [
      { id: "terrace", title: "Терраса", at: [0, -9.9], look: [0, 0.35, -24], sees: "steps-garden" },
      {
        id: "terrace-table",
        title: "У накрытого стола",
        at: [-2.5, -11.55],
        look: [-6.5, 0.7, -10.6],
        sees: "terrace-table"
      }
    ],
    loci: [
      { id: "terrace-1", title: "Накрытый стол", at: [TX, 1, TZ], view: "terrace-table" },
      { id: "terrace-2", title: "Ваза на балюстраде", at: [2.4, 1.68, -12.5], view: "terrace" }
    ]
  };

  // src/rooms/gallery.js
  var PI4 = Math.PI;
  var gallery_default = {
    zone: "gallery",
    text: "Переход из дома в сад: глазурованные вставки в полу, пальмы у окон и мраморная голова на консоли. Отсюда же двери в библиотеку и кухню.",
    items: [
      { id: "gallery-console", title: "Консоль", type: "console", x: 0, z: -4.84, ry: PI4, w: 1.5, d: 0.42, h: 0.84 },
      {
        id: "gallery-head",
        title: "Мраморная голова",
        type: "head",
        x: 0,
        z: -4.86,
        y: 0.84,
        ry: PI4,
        w: 0.3,
        d: 0.26,
        h: 0.56
      },
      {
        id: "gallery-mirror",
        title: "Зеркало",
        type: "mirror",
        x: 0,
        z: -4.64,
        y: 1.28,
        ry: PI4,
        w: 1.26,
        d: 0.08,
        h: 1.5,
        solid: false
      },
      ...[-1, 1].map((s2) => ({
        id: "gallery-vase-" + (s2 < 0 ? "w" : "e"),
        title: "Напольная ваза",
        type: "vase",
        x: s2 * 1.13,
        z: -4.84,
        w: 0.36,
        d: 0.36,
        h: 1.5,
        round: true,
        seed: 950 + s2 * 7
      })),
      ...[-1, 1].map((s2) => ({
        id: "gallery-chair-" + (s2 < 0 ? "w" : "e"),
        title: "Плетёное кресло",
        type: "chair",
        x: s2 * 2.42,
        z: -7.97,
        ry: -s2 * 0.5,
        w: 0.74,
        d: 0.72,
        h: 0.86
      })),
      ...[-1, 1].map((s2) => ({
        id: "gallery-palm-" + (s2 < 0 ? "w" : "e"),
        title: "Кентия",
        type: "palm",
        x: s2 * 3.17,
        z: -8.6,
        w: 0.44,
        d: 0.44,
        h: 2.3,
        round: true,
        seed: 960 + s2 * 7
      })),
      {
        id: "gallery-stand",
        title: "Столик с орхидеей",
        type: "stand",
        x: 1.6,
        z: -8.62,
        w: 0.36,
        d: 0.36,
        h: 1.05,
        round: true
      },
      {
        id: "gallery-lantern",
        title: "Фонарь галереи",
        type: "lantern",
        x: 0,
        z: -6.75,
        y: 2.05,
        w: 0.6,
        d: 0.6,
        h: 1.25,
        solid: false
      },
      { id: "gallery-trellis", type: "trellis", x: 0, z: 0, w: 7, d: 4.3, h: 2.9, solid: false },
      { id: "gallery-medallion", type: "medallion", x: 0, z: -6.75, w: 1.9, d: 1.9, h: 6e-3, solid: false }
    ],
    build: {
      console(M2) {
        coarse(M2, () => {
          M2.mat("marble").rbox(1.5, 0.035, 0.42, 0.012, 0, 0.805, 0);
          M2.mat("ironWhite").box(1.38, 0.07, 0.34, 0, 0.735, 0);
          for (const x of [-0.6, 0.6])
            for (const s2 of [-1, 1])
              M2.tube(
                [[x, 0.735, s2 * 0.13], [x * 1.04, 0.5, s2 * 0.17], [x * 0.94, 0.2, s2 * 0.07], [x, 0, s2 * 0.14]],
                [0.022, 0.018, 0.015, 0.02],
                8
              );
          M2.tube([[-0.58, 0.24, 0], [0, 0.18, 0], [0.58, 0.24, 0]], 0.012, 6);
          for (const x of [-0.58, 0.58])
            M2.tube([[x, 0.24, -0.09], [x, 0.24, 0], [x, 0.24, 0.09]], 0.012, 6);
          M2.mat("book2").box(0.27, 0.035, 0.2, -0.46, 0.84, 0);
          M2.mat("book5").at(-0.45, 0.875, 0, 0.3, () => M2.box(0.22, 0.03, 0.16));
          M2.mat("porcelain").lathe(
            [[0, 0], [0.05, 0], [0.11, 0.03], [0.13, 0.055], [0.125, 0.055], [0, 0.018]],
            20,
            0.47,
            0.84,
            0
          );
          M2.mat("orange");
          for (let i = 0; i < 3; i++)
            M2.ball(0.034, 8, 0.47 + Math.cos(i * 2.1) * 0.042, 0.895, Math.sin(i * 2.1) * 0.042);
        });
      },
      // Обобщённая голова: яйцо с гребнем носа на тонкой шее.
      head(M2) {
        M2.mat("marbleBand").box(0.2, 0.1, 0.18);
        M2.mat("marble");
        M2.surface(
          (s2, t) => {
            const a = -s2 * 2 * PI4, y = t, q = 0.045 + 0.012 * Math.cos(2 * PI4 * (y - 0.1));
            return [Math.sin(-a) * q, 0.1 + 0.13 * y, Math.cos(a) * q - 0.012 * y];
          },
          18,
          5,
          0.3,
          0.13
        );
        M2.at(
          0,
          0.36,
          0,
          0,
          () => M2.tilt(
            0,
            0.1,
            () => M2.surface(
              (s2, t) => {
                const a = s2 * 2 * PI4, v = -PI4 / 2 + Math.min(1, Math.max(0, t)) * PI4, c = Math.max(1e-4, Math.cos(v)), y = Math.sin(v), w = 0.105 * (1 - 0.16 * Math.max(0, -y)), nose = 0.026 * Math.exp(-((Math.atan2(Math.sin(a), Math.cos(a)) / 0.2) ** 2)) * Math.exp(-(((y + 0.12) / 0.36) ** 2));
                return [Math.sin(a) * c * w * 0.86, y * 0.165, Math.cos(a) * c * (w * 1.02) + nose];
              },
              32,
              17,
              0.6,
              0.5
            )
          )
        );
      },
      mirror(M2, it) {
        M2.at(0, it.h / 2, -0.03, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, "mirror", "trim"));
      },
      vase(M2, it) {
        M2.mat("cobalt").lathe(
          [
            [0, 0],
            [0.1, 0],
            [0.105, 0.025],
            [0.09, 0.05],
            [0.15, 0.22],
            [0.172, 0.38],
            [0.15, 0.54],
            [0.075, 0.66],
            [0.065, 0.72],
            [0.09, 0.76],
            [0.08, 0.76],
            [0.055, 0.7]
          ],
          20
        );
        const r = seeded(it.seed);
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4 + r(), q = 0.1 + 0.16 * r(), h = 1.12 + 0.3 * r(), e = [Math.cos(a) * q, h, Math.sin(a) * q * 0.7 + 0.03];
          M2.mat("bark").tube([[0, 0.7, 0], [e[0] * 0.4, 0.95, e[2] * 0.4], e], 4e-3, 4);
          shell(M2, "leafOlive", [e[0] * 0.85, h - 0.1, e[2] * 0.85], [0.08, 0.2, 0.08], 9, 0.13, it.seed + 20 + i, -0.9);
        }
      },
      chair(M2, it) {
        wickerSeat(M2, it.w, "canvas", [it.x < 0 ? "canvasStripe" : "canvasCoral"], it.d);
      },
      palm(M2, it) {
        const y = pot(M2, 0.22, 0.4), r = seeded(it.seed), s2 = it.x < 0 ? 1 : -1;
        for (let i = 0; i < 12; i++) {
          const a = r() * 6.283, ex = Math.cos(a) * 0.3 + s2 * 0.24, ez = Math.sin(a) * 0.34 + 0.16, m = Math.max(1, 0.3 / Math.hypot(ex, ez)), dx = ex * m, dz = ez * m, H3 = 1.35 + 0.65 * r(), P2 = (t) => [
            dx * t * t * 1.25,
            y + (H3 - y + 0.25) * Math.sin(t * 1.9) / Math.sin(1.9) - 0.25 * t ** 3,
            dz * t * t * 1.25
          ];
          M2.mat(i % 3 ? "frond" : "frondB").tube(
            [0, 0.25, 0.45, 0.6, 0.72, 0.82, 0.91, 1].map(P2),
            [9e-3, 7e-3, 6e-3, 5e-3, 4e-3, 4e-3, 3e-3, 2e-3],
            3
          );
          const l = Math.hypot(dx, dz), px = -dz / l, pz = dx / l;
          for (let k = 0; k < 13; k++) {
            const t = 0.42 + 0.58 * k / 12, p = P2(t), q = P2(Math.min(1, t + 0.05)), L = 0.27 * Math.sin(PI4 * (0.18 + 0.72 * k / 12));
            for (const e of [-1, 1]) {
              const tip = [p[0] + px * e * L + dx * 0.22, p[1] - 0.1 - 0.25 * L, p[2] + pz * e * L + dz * 0.22];
              e > 0 ? M2.tri(p, tip, [q[0], q[1] - 4e-3, q[2]]) : M2.tri(p, [q[0], q[1] - 4e-3, q[2]], tip);
            }
          }
        }
      },
      stand(M2) {
        M2.mat("ironWhite").cyl(0.17, 0.17, 0.02, 22, 0, 0.58, 0);
        for (let i = 0; i < 3; i++) {
          const a = i * 2.094;
          M2.tube(
            [
              [Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16],
              [Math.cos(a) * 0.05, 0.3, Math.sin(a) * 0.05],
              [Math.cos(a) * 0.13, 0.58, Math.sin(a) * 0.13]
            ],
            9e-3,
            6
          );
        }
        M2.mat("porcelain").lathe([[0, 0.6], [0.05, 0.6], [0.075, 0.7], [0.08, 0.72], [0.07, 0.72], [0, 0.7]], 16);
        M2.mat("frond");
        for (let i = 0; i < 5; i++)
          M2.at(
            0,
            0.71,
            0,
            i * 1.26,
            () => M2.surface(
              (a, t) => [(a - 0.5) * 0.06 * Math.sin(PI4 * (0.12 + 0.88 * t)), 0.09 * Math.sin(t * 2.4), 0.02 + 0.17 * t],
              2,
              6
            )
          );
        for (const s2 of [-1, 1]) {
          M2.mat("frond").tube(
            [[0, 0.7, 0], [s2 * 0.03, 0.9, 0.01], [s2 * 0.1, 1.02, 0.03], [s2 * 0.17, 1, 0.05]],
            4e-3,
            4
          );
          for (let i = 0; i < 4; i++) {
            const t = i / 3;
            shell(
              M2,
              "bloomRose",
              [s2 * (0.05 + 0.12 * t), 0.96 + 0.05 * Math.sin(t * 2.6), 0.02 + 0.03 * t],
              [0.018, 0.018, 0.018],
              4,
              0.075,
              980 + i + s2 * 10,
              -0.6
            );
          }
        }
      },
      lantern(M2) {
        const h = 1.25, v = (r, i, y) => {
          const a = (i + 0.5) * PI4 / 3;
          return [Math.sin(a) * r, y, Math.cos(a) * r];
        };
        M2.mat("iron").cyl(0.06, 0.045, 0.03, 14, 0, h - 0.03, 0);
        M2.tube([[0, h - 0.02, 0], [0, 0.95, 0], [0, 0.72, 0]], 9e-3, 6);
        for (let i = 0; i < 6; i++) {
          M2.tube([v(0.17, i, 0.03), v(0.22, i, 0.3), v(0.25, i, 0.52)], 9e-3, 5);
          M2.tube([v(0.25, i, 0.52), v(0.14, i, 0.64), v(0.02, i, 0.73)], 8e-3, 4);
          M2.tube(
            [v(0.25, i, 0.52), v(0.25, i + 0.5, 0.52).map((q, k) => k === 1 ? q : q * 0.866), v(0.25, i + 1, 0.52)],
            0.01,
            4
          );
          M2.tube(
            [v(0.17, i, 0.03), v(0.17, i + 0.5, 0.03).map((q, k) => k === 1 ? q : q * 0.866), v(0.17, i + 1, 0.03)],
            0.01,
            4
          );
        }
        M2.mat("glass");
        for (let i = 0; i < 6; i++)
          M2.quad(v(0.17, i, 0.04), v(0.17, i + 1, 0.04), v(0.25, i + 1, 0.51), v(0.25, i, 0.51), 1);
        M2.mat("gold").lathe([[0, -0.02], [0.03, 0], [0.018, 0.03], [0.018, 0.12], [0.05, 0.14], [0, 0.15]], 12);
        for (let i = 0; i < 3; i++) {
          const a = i * 2.094, x = Math.cos(a) * 0.065, z = Math.sin(a) * 0.065;
          M2.mat("gold").tube([[0, 0.13, 0], [x * 0.7, 0.11, z * 0.7], [x, 0.15, z]], 6e-3, 5);
          M2.mat("porcelain").cyl(0.011, 0.011, 0.09, 8, x, 0.15, z);
          M2.mat("bulb").lathe([[0, 0], [0.014, 0.014], [0.016, 0.03], [6e-3, 0.055], [0, 0.066]], 8, x, 0.24, z);
        }
      },
      // Трельяж: рамка и решётка в простенках боковых стен и по сторонам зеркала.
      trellis(M2) {
        const lat = (x0, x1, y0 = 0.32, y1 = 2.85) => {
          const w = x1 - x0, n2 = Math.max(2, Math.round(w / 0.2)), k = Math.round((y1 - y0) / 0.2);
          M2.mat("lath");
          for (let i = 0; i <= n2; i++)
            M2.box(i && i < n2 ? 0.018 : 0.04, y1 - y0, 0.02, x0 + w * i / n2, y0, 0.018, "lrf", 1.3);
          for (let i = 0; i <= k; i++)
            M2.box(w, i && i < k ? 0.018 : 0.04, 0.012, (x0 + x1) / 2, y0 + (y1 - y0) * i / k - 0.01, 0.026, "tf", 0.7);
        };
        for (const s2 of [-1, 1])
          M2.at(s2 * 3.5, 0, 0, -s2 * PI4 / 2, () => {
            const L = (z) => s2 < 0 ? -z : z;
            for (const [a, b2] of [[-6.02, -4.85], [-8.7, -7.58]])
              lat(Math.min(L(a), L(b2)), Math.max(L(a), L(b2)));
          });
        M2.at(0, 0, -4.6, PI4, () => {
          for (const s2 of [-1, 1]) lat(s2 < 0 ? -1.4 : 0.72, s2 < 0 ? -0.72 : 1.4);
        });
      },
      medallion(M2) {
        M2.mat("marble").lathe([[0.95, 4e-3], [0.86, 4e-3]], 44);
        M2.mat("marbleBand").lathe([[0.86, 4e-3], [0.74, 4e-3]], 44);
        M2.mat("marble").lathe([[0.74, 4e-3], [0, 4e-3]], 40);
        M2.mat("marbleBand");
        for (let i = 0; i < 16; i++) {
          const a = i * PI4 / 8, q = i & 1 ? 0.42 : 0.68, p = (r, d) => [Math.sin(a + d) * r, 6e-3, Math.cos(a + d) * r];
          M2.tri([0, 6e-3, 0], p(0.2, -PI4 / 16), p(q, 0));
        }
      }
    },
    lamps: [{ id: "gallery-lantern", pos: [0, 2.32, -6.75], color: [1, 0.78, 0.5], power: 2.8, r: 0.14 }],
    views: [
      { id: "gallery", title: "Садовая галерея", at: [-1.9, -5.15], look: [1, 1.25, -9], sees: "door-terrace" },
      {
        id: "gallery-console",
        title: "Зеркало и консоль",
        at: [-0.55, -8],
        look: [0.25, 1.2, -4.8],
        sees: "gallery-console"
      }
    ],
    loci: [
      { id: "gallery-1", title: "Мраморная голова", at: [0, 1.25, -5.12], view: "gallery-console" },
      { id: "gallery-2", title: "Кресло у кухни", at: [2.35, 0.75, -7.95], view: "gallery" },
      { id: "gallery-3", title: "Пальма у западного окна", at: [-3, 1.15, -8.4], view: "gallery" }
    ]
  };

  // src/rooms/decor.js
  var PI5 = Math.PI;
  function figure(M2, h, mat = "marble", turn = 0.35, arm = 1, fine = 1) {
    M2.at(
      0,
      0,
      0,
      0,
      () => {
        M2.mat(mat);
        const body = [
          [0, 0.17, 0.15],
          [0.1, 0.165, 0.145],
          [0.3, 0.15, 0.125],
          [0.46, 0.16, 0.12],
          [0.52, 0.155, 0.115],
          [0.62, 0.115, 0.09],
          [0.72, 0.14, 0.1],
          [0.79, 0.165, 0.085],
          [0.825, 0.13, 0.07],
          [0.845, 0.045, 0.045],
          [0.88, 0.04, 0.042]
        ], at = (t) => {
          const y = t * 0.88;
          let i = 0;
          while (i < body.length - 2 && body[i + 1][0] < y) i++;
          const [a, b2] = [body[i], body[i + 1]], f = Math.min(1, Math.max(0, (y - a[0]) / (b2[0] - a[0]))), q = f * f * (3 - 2 * f);
          return [y, a[1] + (b2[1] - a[1]) * q, a[2] + (b2[2] - a[2]) * q];
        };
        M2.surface(
          (s2, t) => {
            const a = s2 * 2 * PI5, [y, w, d] = at(Math.min(1, Math.max(0, t))), k = Math.max(0, 1 - y / 0.6), fold2 = 1 + 0.075 * k ** 0.7 * Math.sin(a * 15 + 2.2 * Math.sin(y * 5)) + (y > 0.5 && y < 0.62 ? 0.03 * Math.sin(a * 22) : 0), sway = 0.018 * Math.sin(y * 4.4), knee = 0.035 * Math.exp(-(((y - 0.3) / 0.12) ** 2)) * Math.exp(-((Math.atan2(Math.sin(a - 0.5), Math.cos(a - 0.5)) / 0.45) ** 2));
            return [Math.sin(a) * (w + knee) * fold2 + sway, y, Math.cos(a) * (d + knee) * fold2];
          },
          Math.round(48 * fine),
          Math.round(26 * fine),
          0.5,
          1
        );
        M2.box(0.4, 0.03, 0.36, 0, -0.03, 0);
        M2.surface(
          (s2, t) => {
            const a = -0.9 + 2.3 * t, y = 0.8 - 0.36 * t, [, w, d] = at((y - 0.03) / 0.88), e = 1.13 + 0.012 * Math.sin(s2 * 9);
            return [Math.sin(a) * w * e, y - 0.085 * (1 - s2), Math.cos(a) * d * e];
          },
          6,
          14,
          0.3,
          0.6
        );
        const side = (s2) => [[s2 * 0.15, 0.79, 0], [s2 * 0.185, 0.68, 0], [s2 * 0.175, 0.57, 0.03]], up = [[arm * 0.15, 0.79, 0], [arm * 0.2, 0.69, 0.03], [arm * 0.13, 0.63, 0.12], [arm * 0.05, 0.66, 0.14]], down = [...side(-arm), [-arm * 0.165, 0.47, 0.05], [-arm * 0.16, 0.42, 0.055]];
        M2.tube(up, [0.036, 0.032, 0.026, 0.018], 8);
        M2.tube(down, [0.036, 0.032, 0.029, 0.023, 0.014], 8);
        M2.ball(0.024, 8, arm * 0.045, 0.665, 0.142);
        M2.ball(0.022, 8, -arm * 0.16, 0.41, 0.056);
        M2.at(0, 0.935, 5e-3, turn, () => {
          M2.surface(
            (s2, t) => {
              const a = s2 * 2 * PI5, v = -PI5 / 2 + Math.min(1, Math.max(0, t)) * PI5, c = Math.max(1e-4, Math.cos(v)), y = Math.sin(v), w = 0.047 * (1 - 0.18 * Math.max(0, -y)), nose = 0.012 * Math.exp(-((Math.atan2(Math.sin(a), Math.cos(a)) / 0.2) ** 2)) * Math.exp(-(((y + 0.12) / 0.36) ** 2));
              return [Math.sin(a) * c * w * 0.88, y * 0.066, Math.cos(a) * c * w + nose];
            },
            Math.round(20 * fine),
            Math.round(12 * fine)
          );
          M2.surface(
            (s2, t) => {
              const a = s2 * 2 * PI5, v = 0.07 + t * PI5 * 0.53, r = 0.052 * (1 + 0.03 * Math.sin(a * 14));
              return [Math.sin(a) * Math.sin(v) * r, 0.012 + Math.cos(v) * 0.06, -8e-3 - Math.cos(-a) * Math.sin(v) * r];
            },
            Math.round(28 * fine),
            6
          );
          M2.ball(0.024, 8, 0, 0.012, -0.062);
        });
      },
      h
    );
  }
  function pedestal(M2, w, h, mat = "limestone") {
    M2.mat(mat).box(w, 0.07, w);
    M2.box(w * 0.92, 0.03, w * 0.92, 0, 0.07, 0, "lrkft");
    M2.box(w * 0.78, h - 0.19, w * 0.78, 0, 0.1, 0, "lrkf");
    M2.box(w * 0.88, 0.03, w * 0.88, 0, h - 0.09, 0);
    M2.box(w, 0.06, w, 0, h - 0.06, 0);
  }
  var VASE = {
    amphora: (h) => [
      [0, 0],
      [0.13, 0],
      [0.12, 0.03],
      [0.05, 0.06],
      [0.2, 0.3],
      [0.26, 0.5],
      [0.22, 0.68],
      [0.09, 0.78],
      [0.08, 0.92],
      [0.15, 0.98],
      [0.13, 1],
      [0.05, 0.94]
    ].map((p) => [p[0] * h, p[1] * h]),
    krater: (h) => [
      [0, 0],
      [0.24, 0],
      [0.22, 0.05],
      [0.09, 0.1],
      [0.08, 0.2],
      [0.26, 0.36],
      [0.31, 0.55],
      [0.3, 0.8],
      [0.38, 0.97],
      [0.36, 1],
      [0.27, 0.8],
      [0, 0.4]
    ].map((p) => [p[0] * h, p[1] * h]),
    bottle: (h) => [
      [0, 0],
      [0.16, 0],
      [0.24, 0.12],
      [0.25, 0.25],
      [0.12, 0.45],
      [0.055, 0.6],
      [0.05, 0.92],
      [0.085, 1],
      [0.03, 0.95]
    ].map((p) => [p[0] * h, p[1] * h]),
    bowl: (h) => [
      [0, 0],
      [0.4, 0],
      [0.38, 0.1],
      [0.3, 0.16],
      [0.75, 0.6],
      [1, 0.98],
      [0.95, 1],
      [0.6, 0.5],
      [0, 0.25]
    ].map((p) => [p[0] * h, p[1] * h]),
    jar: (h) => [
      [0, 0],
      [0.22, 0],
      [0.33, 0.25],
      [0.36, 0.5],
      [0.28, 0.75],
      [0.2, 0.8],
      [0.22, 0.84],
      [0.1, 0.94],
      [0.05, 0.97],
      [0.06, 1.02],
      [0, 1.06]
    ].map((p) => [p[0] * h, p[1] * h])
  };
  function vase(M2, kind, mat, h, x, y, z) {
    M2.at(x, y, z, 0, () => {
      M2.mat(mat).lathe(VASE[kind](h), 18);
      if (kind === "amphora")
        for (const s2 of [-1, 1])
          M2.tube(
            [
              [s2 * 0.08 * h, 0.9 * h, 0],
              [s2 * 0.2 * h, 0.9 * h, 0],
              [s2 * 0.25 * h, 0.76 * h, 0],
              [s2 * 0.22 * h, 0.64 * h, 0]
            ],
            0.018 * h,
            6
          );
      if (kind === "krater")
        for (const s2 of [-1, 1])
          M2.tube(
            [
              [s2 * 0.28 * h, 0.4 * h, 0],
              [s2 * 0.42 * h, 0.46 * h, 0],
              [s2 * 0.42 * h, 0.62 * h, 0],
              [s2 * 0.3 * h, 0.6 * h, 0]
            ],
            0.022 * h,
            6
          );
    });
  }
  function owl(M2, mat, h, x, y, z) {
    M2.at(
      x,
      y,
      z,
      0,
      () => {
        M2.mat(mat).lathe([[0, 0], [0.24, 0], [0.24, 0.06], [0.2, 0.08], [0.29, 0.3], [0.27, 0.55], [0.2, 0.68]], 14);
        M2.ball(0.25, 14, 0, 0.78, 0, 0.85);
        for (const s2 of [-1, 1]) {
          M2.ball(0.075, 8, s2 * 0.1, 0.82, 0.2);
          M2.tube(
            [[s2 * 0.12, 0.95, 0.02], [s2 * 0.19, 1.05, 0.03]],
            [0.06, 8e-3],
            6
          );
        }
        M2.tube(
          [[0, 0.78, 0.23], [0, 0.7, 0.29]],
          [0.035, 5e-3],
          6
        );
      },
      h
    );
  }
  function horse(M2, mat, h, x, y, z, ry = 0, seg = 8) {
    M2.at(
      x,
      y,
      z,
      ry,
      () => {
        M2.mat(mat);
        M2.tube(
          [[-0.42, 0.62, 0], [-0.3, 0.66, 0], [0, 0.6, 0], [0.26, 0.66, 0], [0.36, 0.72, 0]],
          [0.1, 0.17, 0.155, 0.17, 0.1],
          seg + 2
        );
        M2.tube(
          [[0.28, 0.72, 0], [0.42, 0.9, 0], [0.5, 1.02, 0]],
          [0.13, 0.085, 0.07],
          seg
        );
        M2.tube(
          [[0.44, 1.05, 0], [0.55, 1, 0], [0.68, 0.88, 0], [0.71, 0.85, 0]],
          [0.06, 0.08, 0.05, 0.03],
          seg
        );
        for (const s2 of [-1, 1]) {
          M2.tube(
            [[0.47, 1.08, s2 * 0.04], [0.47, 1.16, s2 * 0.05]],
            [0.025, 4e-3],
            5
          );
          for (const [a, b2, c] of [[0.27, 0.3, 0.29], [-0.33, -0.4, -0.35]])
            M2.tube(
              [[a, 0.58, s2 * 0.09], [b2, 0.32, s2 * 0.1], [c, 0.04, s2 * 0.1], [c + 0.02, 0, s2 * 0.1]],
              [0.075, 0.042, 0.03, 0.045],
              6
            );
        }
        M2.tube(
          [[-0.42, 0.68, 0], [-0.55, 0.6, 0], [-0.56, 0.36, 0]],
          [0.03, 0.05, 0.015],
          6
        );
      },
      h
    );
  }
  function vitrine(M2, { w, d, h }, set) {
    const b2 = 0.62, t = 0.03;
    M2.mat("woodDark").box(w, 0.08, d - 0.03);
    M2.box(w - 0.04, b2 - 0.12, d - 0.04, 0, 0.08, 0, "lrf");
    M2.box(w + 0.03, 0.04, d + 0.02, 0, b2 - 0.04, 0);
    for (const s2 of [-1, 1]) {
      M2.box(w / 2 - 0.1, b2 - 0.24, 0.012, s2 * w / 4, 0.14, d / 2 - 0.018, "lrtbf", 1);
      M2.mat("gold").ball(0.013, 8, s2 * 0.04, 0.36, d / 2 + 2e-3);
      M2.mat("woodDark");
    }
    for (const x of [-1, 1])
      for (const z of [-1, 1]) M2.box(t, h - b2 - 0.05, t, x * (w - t) / 2, b2, z * (d - t) / 2, "lrkf");
    M2.box(w + 0.03, 0.05, d + 0.02, 0, h - 0.05, 0);
    M2.mat("clothE").box(w - 0.06, h - b2 - 0.06, 4e-3, 0, b2, -d / 2 + 0.012, "f");
    const ys = [b2 + 2e-3, b2 + (h - b2) * 0.36, b2 + (h - b2) * 0.69];
    M2.mat("glass");
    for (const y of ys.slice(1)) M2.box(w - 0.06, 8e-3, d - 0.07, 0, y - 8e-3, 0, "tbf", 1);
    M2.quad(
      [-w / 2 + t, b2, d / 2 - 0.012],
      [w / 2 - t, b2, d / 2 - 0.012],
      [w / 2 - t, h - 0.05, d / 2 - 0.012],
      [-w / 2 + t, h - 0.05, d / 2 - 0.012],
      1
    );
    for (const s2 of [-1, 1])
      s2 > 0 ? M2.quad(
        [w / 2 - 0.012, b2, d / 2 - t],
        [w / 2 - 0.012, b2, -d / 2 + t],
        [w / 2 - 0.012, h - 0.05, -d / 2 + t],
        [w / 2 - 0.012, h - 0.05, d / 2 - t],
        1
      ) : M2.quad(
        [-w / 2 + 0.012, b2, -d / 2 + t],
        [-w / 2 + 0.012, b2, d / 2 - t],
        [-w / 2 + 0.012, h - 0.05, d / 2 - t],
        [-w / 2 + 0.012, h - 0.05, -d / 2 + t],
        1
      );
    if (set === "vases")
      for (const [k, m, q, x, i] of [
        ["amphora", "terracottaPot", 0.36, -0.32, 0],
        ["krater", "ebony", 0.31, 0.04, 0],
        ["jar", "cobalt", 0.3, 0.37, 0],
        ["bottle", "patina", 0.33, -0.36, 1],
        ["bowl", "porcelain", 0.11, -0.06, 1],
        ["amphora", "ebony", 0.33, 0.24, 1],
        ["jar", "porcelain", 0.25, -0.28, 2],
        ["bottle", "cobalt", 0.3, 0.02, 2],
        ["krater", "terracottaPot", 0.27, 0.32, 2]
      ])
        vase(M2, k, m, q, x * w, ys[i], 0);
    else {
      M2.at(-0.32 * w, ys[0], 0, 0.2, () => figure(M2, 0.36, "marble", 0.3, 1, 0.45));
      horse(M2, "patina", 0.27, 0.02, ys[0], 0, -0.2, 6);
      M2.at(0.36 * w, ys[0], 0, -0.2, () => figure(M2, 0.36, "ebony", -0.4, -1, 0.45));
      owl(M2, "terracottaPot", 0.2, -0.33 * w, ys[1], 0);
      owl(M2, "marble", 0.24, -0.02, ys[1], 0);
      horse(M2, "gold", 0.2, 0.3 * w, ys[1], 0, 0.3, 6);
      M2.at(-0.25 * w, ys[2], 0, 0, () => figure(M2, 0.33, "patina", 0.2, -1, 0.45));
      vase(M2, "bowl", "cobalt", 0.1, 0.08 * w, ys[2], 0);
      owl(M2, "gold", 0.17, 0.36 * w, ys[2], 0);
    }
  }
  function tapestry(M2, w, h, mat) {
    M2.mat("gold").tube([[-w / 2 - 0.09, h, 0.045], [0, h, 0.045], [w / 2 + 0.09, h, 0.045]], 0.016, 8);
    for (const s2 of [-1, 1]) {
      M2.ball(0.032, 10, s2 * (w / 2 + 0.11), h, 0.045);
      M2.box(0.03, 0.05, 0.04, s2 * w * 0.38, h - 0.025, 0.02);
    }
    M2.mat(mat).surface(
      (s2, t) => [(s2 - 0.5) * w, 0.05 + t * (h - 0.06), 0.03 + 9e-3 * Math.sin(s2 * 21) * (1 - 0.7 * t)],
      30,
      10,
      1,
      1
    );
    M2.mat("gold");
    const n2 = Math.round(w / 0.045);
    for (let i = 0; i < n2; i++)
      M2.box(
        0.012,
        0.055,
        6e-3,
        -w / 2 + w * (i + 0.5) / n2,
        0,
        0.032 + 9e-3 * Math.sin((i + 0.5) / n2 * 21),
        "lrf",
        1
      );
  }
  var palm = (M2, it) => gallery_default.build.palm(M2, it);

  // src/rooms/foyer.js
  var foyer_default = {
    zone: "foyer",
    text: "Двусветный вестибюль. Марш ведёт на верхнюю галерею, по сторонам — гостиная и столовая, за аркой — выход к саду.",
    items: [
      {
        id: "foyer-console",
        title: "Консоль",
        type: "console",
        x: 3.24,
        z: 2.6,
        ry: -Math.PI / 2,
        w: 1.5,
        d: 0.44,
        h: 0.86
      },
      {
        id: "foyer-mirror",
        title: "Зеркало",
        type: "mirror",
        x: 3.46,
        z: 2.6,
        y: 1.12,
        ry: -Math.PI / 2,
        w: 1.1,
        d: 0.08,
        h: 1.55
      },
      {
        id: "foyer-vase",
        title: "Синяя ваза",
        type: "vase",
        x: 3.24,
        z: 2.6,
        y: 0.86,
        ry: -Math.PI / 2,
        w: 0.3,
        d: 0.3,
        h: 0.75
      },
      { id: "foyer-bench", title: "Скамья", type: "bench", x: -3.22, z: 2.6, ry: Math.PI / 2, w: 1.4, d: 0.44, h: 0.48 },
      {
        id: "foyer-art",
        title: "Пейзаж с кипарисами",
        type: "art",
        x: -3.46,
        z: 2.6,
        y: 1.25,
        ry: Math.PI / 2,
        w: 1.5,
        d: 0.07,
        h: 1.1
      },
      {
        id: "foyer-art-n",
        title: "Гавань с колоннадой",
        type: "art",
        mat: "paintingD",
        x: -3.46,
        z: -2.85,
        y: 1.3,
        ry: Math.PI / 2,
        w: 1.5,
        d: 0.07,
        h: 1.1
      },
      {
        id: "foyer-art-e",
        title: "Вечерние холмы",
        type: "art",
        mat: "paintingB",
        x: 3.46,
        z: -2.85,
        y: 1.3,
        ry: -Math.PI / 2,
        w: 1.5,
        d: 0.07,
        h: 1.1
      },
      ...[-1, 1].map((s2) => ({
        id: "foyer-palm-" + (s2 < 0 ? "w" : "e"),
        title: "Кентия",
        type: "palm",
        x: s2 * 3.17,
        z: 7.85,
        w: 0.44,
        d: 0.44,
        h: 2.3,
        round: true,
        seed: 1010 + s2 * 7
      })),
      {
        id: "foyer-chandelier",
        title: "Большая люстра",
        type: "chandelier",
        x: 0,
        z: 5.1,
        y: 4.05,
        w: 1.7,
        d: 1.7,
        h: 2.85,
        solid: false
      },
      { id: "foyer-band", type: "band", x: 0, z: 0, w: 7, d: 13.3, h: 4e-3, solid: false },
      { id: "foyer-panels", type: "panels", x: 0, z: 0, w: 7, d: 13.3, h: 0.02, solid: false }
    ],
    build: {
      console(M2) {
        M2.mat("marble").rbox(1.5, 0.035, 0.44, 0.012, 0, 0.825, 0);
        M2.mat("gold").box(1.4, 0.09, 0.38, 0, 0.735, 0);
        for (const s2 of [-1, 1])
          M2.at(s2 * 0.6, 0, 0, 0, () => {
            M2.surface(
              (a, t) => {
                const w = 0.05 + 0.03 * Math.sin(t * Math.PI), z = 0.13 * Math.sin(t * Math.PI * 1.5) - 0.02, q = a * 2 * Math.PI;
                return [Math.cos(q) * w * 0.7, 0.735 * t, z + Math.sin(q) * -w];
              },
              10,
              14
            );
            M2.box(0.14, 0.05, 0.2, 0, 0, 0);
          });
        M2.box(1.1, 0.03, 0.05, 0, 0.12, -0.02);
      },
      mirror(M2, it) {
        M2.at(0, it.h / 2, -0.03, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, "mirror"));
      },
      art(M2, it) {
        M2.at(0, it.h / 2, -0.03, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, it.mat || "painting"));
      },
      palm,
      vase(M2) {
        M2.mat("cobalt").lathe(
          [
            [0, 0],
            [0.07, 0],
            [0.075, 0.02],
            [0.06, 0.04],
            [0.12, 0.14],
            [0.135, 0.22],
            [0.11, 0.31],
            [0.05, 0.37],
            [0.045, 0.41],
            [0.065, 0.43],
            [0.055, 0.43],
            [0.035, 0.4]
          ],
          24
        );
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4, r = 0.05 + 0.016 * i;
          const e = [Math.cos(a) * r, 0.6 + i % 3 * 0.05, Math.sin(a) * r];
          M2.mat("hedge");
          M2.tube([[0, 0.4, 0], [e[0] * 0.4, 0.5, e[2] * 0.4], e], 4e-3, 4);
          M2.mat(["petalA", "petalB", "petalC"][i % 3]).ball(0.036, 8, e[0], e[1], e[2], 0.8);
        }
      },
      bench(M2) {
        M2.mat("woodDark");
        for (const x of [-0.6, 0.6])
          for (const z of [-0.15, 0.15])
            M2.lathe([[0.02, 0], [0.028, 0.06], [0.018, 0.1], [0.032, 0.32]], 8, x, 0, z);
        M2.box(1.36, 0.07, 0.4, 0, 0.31, 0);
        M2.mat("velvetRed").rbox(1.36, 0.11, 0.42, 0.04, 0, 0.37, 0, 0.02);
      },
      chandelier(M2) {
        M2.at(0, 2.85, 0, 0, () => chandelier(M2, 0.78, 10, 1.75));
      },
      band(M2) {
        M2.mat("marbleBand");
        const y = 4e-3, q = [[-3.5, 8.925], [3.5, 8.925], [3.5, -4.4], [-3.5, -4.4]], o = 0.28, w = 0.14;
        M2.box(7 - 2 * o, 0, w, 0, y, 8.925 - o - w / 2, "t");
        M2.box(7 - 2 * o, 0, w, 0, y, -4.4 + o + w / 2, "t");
        for (const s2 of [-1, 1]) M2.box(w, 0, 13.325 - 2 * o - 2 * w, s2 * (3.5 - o - w / 2), y, 2.2625, "t");
      },
      panels(M2) {
        M2.mat("trim");
        for (const s2 of [-1, 1])
          M2.at(s2 * 3.5, 0, 0, -s2 * Math.PI / 2, () => {
            const L = (z) => s2 < 0 ? -z : z;
            for (const [a, b2] of [[7, 8.6], [0.9, 4.2], [-1.3, 0.6], [-4.1, -1.6]]) {
              const x0 = Math.min(L(a), L(b2)), x1 = Math.max(L(a), L(b2));
              panelFrame(M2, x0, 0.28, x1, 0.92, 1e-3);
              panelFrame(M2, x0, 1.04, x1, 2.95, 1e-3);
            }
          });
      }
    },
    lamps: [
      { id: "foyer-chandelier", pos: [0, 5, 5.1], color: [1, 0.76, 0.48], power: 13, r: 0.7 },
      { id: "foyer-back", pos: [0, 5.9, -5.6], color: [1, 0.76, 0.48], power: 4, r: 0.2 }
    ],
    views: [
      { id: "foyer", title: "Фойе", at: [0, 7.7], look: [0, 2, 0], sees: "stair-main" },
      { id: "foyer-west", title: "Перед гостиной", at: [-1.9, 5.4], look: [-6.5, 1.35, 5], sees: "door-living" },
      { id: "foyer-east", title: "Перед столовой", at: [1.9, 5.4], look: [6.5, 1.35, 5], sees: "door-dining" },
      {
        id: "foyer-stairfoot",
        title: "У подножия лестницы",
        at: [1.9, 4.3],
        look: [3.4, 1.55, 2.5],
        sees: "foyer-mirror"
      }
    ],
    loci: [
      { id: "foyer-1", title: "Скамья слева", at: [-2.7, 1.15, 2.75], view: "foyer" },
      { id: "foyer-2", title: "Тумба лестницы", at: [-1.13, 1.75, 3.62], view: "foyer" },
      { id: "foyer-3", title: "Под люстрой", at: [0, 3.35, 5.1], view: "foyer" },
      { id: "foyer-4", title: "Консоль с зеркалом", at: [3.05, 1.75, 2.6], view: "foyer" }
    ]
  };

  // src/rooms/landing.js
  var T3 = Math.PI / 2;
  var landing_default = {
    zone: "landing",
    text: "Кольцо галереи вокруг проёма. Отсюда фойе видно сверху. По стенам — шпалеры, витрины и две статуи; стеклянные двери выходят на балконы.",
    items: [
      { id: "landing-settee", title: "Канапе", type: "settee", x: -2.35, z: -8.5, w: 1.6, d: 0.7, h: 0.73 },
      {
        id: "landing-art",
        title: "Вечерние холмы",
        type: "art",
        mat: "paintingB",
        x: -3.46,
        z: 2.95,
        y: 1.3,
        ry: T3,
        w: 1.3,
        d: 0.07,
        h: 0.98
      },
      {
        id: "landing-art-e",
        title: "Руины при луне",
        type: "art",
        mat: "paintingC",
        x: 3.46,
        z: 2.95,
        y: 1.3,
        ry: -T3,
        w: 1.3,
        d: 0.07,
        h: 0.98
      },
      {
        id: "landing-tapestry-w",
        title: "Шпалера «Древо»",
        type: "tapestry",
        mat: "tapestryA",
        x: -3.46,
        z: 0.68,
        y: 0.98,
        ry: T3,
        w: 2.2,
        d: 0.08,
        h: 1.95
      },
      {
        id: "landing-tapestry-e",
        title: "Шпалера «Единорог в саду»",
        type: "tapestry",
        mat: "tapestryB",
        x: 3.46,
        z: 0.68,
        y: 0.98,
        ry: -T3,
        w: 2.2,
        d: 0.08,
        h: 1.95
      },
      {
        id: "landing-vitrine-w",
        title: "Витрина с вазами",
        type: "vitrine",
        set: "vases",
        x: -3.3,
        z: -2.05,
        ry: T3,
        w: 1.2,
        d: 0.36,
        h: 1.95
      },
      {
        id: "landing-vitrine-e",
        title: "Витрина со статуэтками",
        type: "vitrine",
        set: "figures",
        x: 3.3,
        z: -2.05,
        ry: -T3,
        w: 1.2,
        d: 0.36,
        h: 1.95
      },
      {
        id: "landing-statue-w",
        title: "Статуя с венком",
        type: "statue",
        side: 1,
        x: -3.2,
        z: -4.6,
        ry: T3,
        w: 0.5,
        d: 0.5,
        h: 2.15
      },
      {
        id: "landing-statue-e",
        title: "Статуя в плаще",
        type: "statue",
        side: -1,
        x: 3.2,
        z: -4.6,
        ry: -T3,
        w: 0.5,
        d: 0.5,
        h: 2.15
      },
      ...[-1, 1].map((s2) => ({
        id: "landing-palm-" + (s2 < 0 ? "w" : "e"),
        title: "Кентия",
        type: "palm",
        x: s2 * 3.2,
        z: 7.9,
        w: 0.44,
        d: 0.44,
        h: 2.3,
        round: true,
        seed: 970 + s2 * 7
      })),
      {
        id: "landing-palm-n",
        title: "Кентия",
        type: "palm",
        x: 3.2,
        z: -8.55,
        w: 0.44,
        d: 0.44,
        h: 2.3,
        round: true,
        seed: 991
      },
      {
        id: "landing-lantern",
        title: "Фонарь",
        type: "lantern",
        x: 0,
        z: -5.9,
        y: 1.9,
        w: 0.5,
        d: 0.5,
        h: 1.4,
        solid: false
      },
      { id: "landing-panels", type: "panels", x: 0, z: 0, w: 7, d: 17.8, h: 0.02, solid: false }
    ],
    build: {
      settee(M2) {
        M2.mat("woodDark");
        for (const x of [-0.75, 0.75])
          for (const z of [-0.24, 0.24])
            M2.lathe([[0.018, 0], [0.03, 0.2], [0.03, 0.24]], 8, x, 0, z);
        M2.box(1.66, 0.06, 0.62, 0, 0.24, 0);
        M2.mat("velvetBlue").rbox(1.56, 0.17, 0.62, 0.06, 0, 0.29, 0.03, 0.02);
        M2.at(0, 0.4, -0.25, 0, () => M2.tilt(0, -0.16, () => M2.rbox(1.56, 0.3, 0.12, 0.05)));
        for (const s2 of [-1, 1]) M2.rbox(0.1, 0.24, 0.6, 0.045, s2 * 0.79, 0.34, 0.02);
      },
      art(M2, it) {
        M2.at(0, it.h / 2, -0.03, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, it.mat));
      },
      tapestry(M2, it) {
        M2.at(0, 0, -0.04, 0, () => tapestry(M2, it.w, it.h, it.mat));
      },
      vitrine(M2, it) {
        vitrine(M2, it, it.set);
      },
      palm,
      statue(M2, it) {
        pedestal(M2, 0.5, 0.75, "marbleBand");
        M2.at(0, 0.78, 0, 0, () => figure(M2, 1.36, "marble", it.side * 0.4, it.side));
      },
      lantern(M2) {
        M2.at(0, 1.4, 0, 0, () => chandelier(M2, 0.3, 4, 0.7));
      },
      panels(M2) {
        M2.mat("trim");
        for (const s2 of [-1, 1])
          M2.at(s2 * 3.5, 0, 0, -s2 * Math.PI / 2, () => {
            const L = (z) => s2 < 0 ? -z : z;
            for (const [a, b2] of [[5.3, 8.6], [2.2, 3.7], [-0.6, 1.95], [-3.2, -0.9], [-5.6, -3.5], [-8.6, -7.2]]) {
              const x0 = Math.min(L(a), L(b2)), x1 = Math.max(L(a), L(b2));
              panelFrame(M2, x0, 0.28, x1, 0.92, 1e-3);
              panelFrame(M2, x0, 1.04, x1, 2.95, 1e-3);
            }
          });
      }
    },
    lamps: [],
    views: [
      { id: "landing", title: "Верхняя галерея", at: [-0.3, -4.7], look: [0, 3.1, 5.5], sees: "stair-main" },
      { id: "landing-front", title: "Над входом", at: [0, 7.9], look: [0, 3.4, -2.5], sees: "foyer-chandelier" },
      { id: "landing-garden", title: "Садовые окна", at: [0, -5.1], look: [0.4, 4.6, -9.1], sees: "door-balcony-garden" },
      {
        id: "landing-west",
        title: "Шпалера и витрина",
        at: [-2.6, 3.4],
        look: [-3.35, 4.95, -1.2],
        sees: "landing-tapestry-w"
      },
      { id: "landing-east", title: "Статуэтки", at: [2.6, -0.4], look: [3.35, 4.9, -3.2], sees: "landing-vitrine-e" }
    ],
    loci: [
      { id: "landing-1", title: "Канапе у садовых окон", at: [-2.35, 4.6, -8.35], view: "landing-garden" },
      { id: "landing-2", title: "Дверь спальни", at: [-3.2, 5.2, 4.5], view: "landing-front" },
      { id: "landing-3", title: "Перила над фойе", at: [1.25, 4.95, 6.95], view: "landing" },
      { id: "landing-4", title: "Витрина с вазами", at: [-3.15, 5.75, -2.05], view: "landing-west" },
      { id: "landing-5", title: "Статуя в плаще", at: [3, 6, -4.6], view: "landing-east" }
    ]
  };

  // src/rooms/outdoors.js
  var G3 = DIM.ground;
  var F = FOUNTAIN;
  function twigs(M2, r, seed) {
    const rnd = seeded(seed + 900), c = [0, 3.2 + r * 0.72, 0];
    M2.mat("bark");
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * 6.283 + rnd() * 0.6, up = 0.35 + rnd() * 0.5, y0 = 2.6 + rnd() * 1.4, L = r * (0.75 + rnd() * 0.25), d = [Math.cos(a), up, Math.sin(a)];
      const p0 = [0.05 * d[0], y0, 0.05 * d[2]], p1 = [d[0] * L * 0.45, y0 + up * L * 0.55, d[2] * L * 0.45], p2 = [d[0] * L * 0.95, Math.min(c[1] + r * 0.7, y0 + up * L * 1.1 + 0.3), d[2] * L * 0.95];
      M2.tube([p0, p1, p2], [0.1, 0.06, 0.025], 6);
      for (let k = 0; k < 4; k++) {
        const t = 0.35 + k * 0.17, b2 = [0, 1, 2].map((j) => p1[j] + (p2[j] - p1[j]) * (t - 0.35) / 0.65), q = a + (rnd() - 0.5) * 1.8, l = r * (0.25 + rnd() * 0.25), e = [b2[0] + Math.cos(q) * l, b2[1] + l * (0.3 + rnd() * 0.6), b2[2] + Math.sin(q) * l];
        M2.tube([b2, [(b2[0] + e[0]) / 2, (b2[1] + e[1]) / 2 + 0.08, (b2[2] + e[2]) / 2], e], [0.03, 0.02, 8e-3], 4);
      }
    }
  }
  var TREES = [
    [-17, 18, 3.4, 11],
    [17.5, 17.5, 3.1, 12],
    [-19, 31, 3.6, 13],
    [19, 32, 3.8, 14],
    [-22.8, -17, 3.2, 15],
    [22, -20.5, 3.2, 16],
    [-22, -36.4, 3, 17],
    [21, -35.6, 3.4, 18]
  ];
  var CYPRESS = [];
  for (const s2 of [-1, 1]) for (const z of [35.5, 38.5, 41.5]) CYPRESS.push([s2 * 4.6, z, 6.2 + z % 2]);
  for (const s2 of [-1, 1]) for (const z of [11.2, -12]) CYPRESS.push([s2 * 14.6, z, 8.4]);
  for (const s2 of [-1, 1]) for (const z of [-34.3, -37.6]) CYPRESS.push([s2 * 5.3, z, 6.6 + (z < -36 ? 0.8 : 0)]);
  var items = [
    { id: "fountain", title: "Фонтан", type: "fountain", x: F.x, z: F.z, w: 2 * F.r, d: 2 * F.r, h: 2.6, round: true },
    ...TREES.map(([x, z, r], i) => ({
      id: "tree-" + i,
      type: "tree",
      x,
      z,
      w: 0.7,
      d: 0.7,
      h: 8,
      r,
      seed: TREES[i][3],
      round: true
    })),
    ...CYPRESS.map(([x, z, h], i) => ({
      id: "cypress-" + i,
      type: "cypress",
      x,
      z,
      w: 1.9,
      d: 1.9,
      h,
      seed: 40 + i,
      round: true
    })),
    ...[-1, 1].flatMap((s2) => [
      {
        id: `urn-${s2}`,
        title: "Ваза у ступеней",
        type: "urn",
        x: s2 * 4.12,
        z: 13.6,
        y: 0.8,
        w: 0.7,
        d: 0.7,
        h: 1.1,
        round: true
      },
      { id: `bed-${s2}`, type: "bed", x: s2 * 8.6, z: 11.6, w: 6.4, d: 1.8, h: 0.7 }
    ]),
    { id: "gate", title: "Ворота", type: "gate", x: 0, z: SITE.z1 - 0.4, w: 54, d: 0.8, h: 3, solid: false }
  ];
  var court = {
    zone: "court",
    text: "Подъезд огибает фонтан и выходит к ступеням. Ось «фонтан — дверь — лестница» собрана на одной линии.",
    items,
    build: {
      fountain(M2) {
        M2.tess = 0.35;
        M2.mat("limestone").lathe(
          [
            [2.72, 0],
            [2.72, 0.1],
            [2.62, 0.14],
            [2.58, 0.4],
            [2.7, 0.46],
            [2.72, 0.52],
            [2.72, 0.58],
            [2.4, 0.58],
            [2.38, 0.52],
            [2.38, 0.1],
            [0, 0.1]
          ],
          56
        );
        M2.mat("water").lathe(
          [[0, 0.44], [2.38, 0.44]].reverse().map(([r, y]) => [r, y]),
          48
        );
        M2.mat("limestone").lathe(
          [
            [0.55, 0.1],
            [0.5, 0.45],
            [0.36, 0.55],
            [0.22, 0.75],
            [0.2, 0.95],
            [0.28, 1.15],
            [0.6, 1.25],
            [1.1, 1.42],
            [1.2, 1.5],
            [1.2, 1.55],
            [1.1, 1.55],
            [0.9, 1.45],
            [0.2, 1.4]
          ],
          40
        );
        M2.mat("water").lathe([[1.1, 1.51], [0, 1.51]], 36);
        M2.mat("limestone").lathe(
          [
            [0.2, 1.4],
            [0.13, 1.6],
            [0.1, 1.85],
            [0.18, 1.95],
            [0.42, 2.08],
            [0.46, 2.14],
            [0.4, 2.14],
            [0.1, 2.06],
            [0.06, 2.2],
            [0.1, 2.28],
            [0.05, 2.38],
            [0, 2.4]
          ],
          28
        );
        M2.tess = 0.28;
      },
      tree(M2, it) {
        const r = it.r;
        M2.mat("bark").tube(
          [[0, -0.1, 0], [0.12, 1.3, 0.05], [0.02, 2.6, 0], [0.1, 3.9, 0.05]],
          [0.3, 0.2, 0.17, 0.1],
          9
        );
        for (const [x, z] of [[1.1, 0.5], [-1, 0.7], [0.2, -1.2]])
          M2.tube(
            [[0.05, 2.5, 0], [x * 0.6, 3.5, z * 0.6], [x * 1.3, 4.4, z * 1.3]],
            [0.12, 0.08, 0.04],
            6
          );
        twigs(M2, r, it.seed);
        crown(M2, "leaf", [0, 3.2 + r * 0.72, 0], [r, r * 0.78, r], 1150, 0.62, it.seed);
      },
      cypress(M2, it) {
        M2.mat("bark").cyl(0.12, 0.09, 0.6, 7, 0, 0, 0, false);
        M2.mat("cypress");
        const b2 = M2.batch(), rnd = seeded(it.seed), n2 = 620;
        for (let i = 0; i < n2; i++) {
          const t = rnd() ** 1.25, y = 0.3 + t * (it.h - 0.4), rad = 0.72 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84) ** 0.8) ** 0.8 * (1 - t * 0.45) * (0.75 + 0.3 * rnd()), a = rnd() * 6.283, c = Math.cos(a), s2 = Math.sin(a), w = 0.2 + 0.16 * rnd(), q = a + 1.57 + (rnd() - 0.5), N2 = [c, 0.25, s2], base3 = [];
          for (const [x, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
            base3.push(
              M2.v(
                b2,
                [c * rad + Math.cos(q) * x * w, y + v * w * 1.6, s2 * rad + Math.sin(q) * x * w],
                N2,
                (x + 1) / 2,
                (v + 1) / 2
              )
            );
          b2.idx.push(base3[0], base3[1], base3[2], base3[0], base3[2], base3[3]);
        }
      },
      urn(M2) {
        M2.mat("limestone").lathe(
          [
            [0, 0],
            [0.18, 0],
            [0.18, 0.06],
            [0.08, 0.12],
            [0.09, 0.18],
            [0.24, 0.3],
            [0.29, 0.45],
            [0.27, 0.55],
            [0.33, 0.58],
            [0.33, 0.62],
            [0.27, 0.62],
            [0.25, 0.56],
            [0, 0.56]
          ],
          24
        );
        M2.mat("hedge").ball(0.36, 20, 0, 0.82, 0);
      },
      bed(M2, it) {
        const r = seeded(Math.round(it.x * 10) + 200);
        M2.mat("soil").box(it.w - 0.4, 0.06, it.d - 0.4, 0, 0, 0, "lrtkf");
        for (const s2 of [-1, 1]) {
          bumpyHedge(M2, it.w, 0.42, 0.36, 0, s2 * (it.d / 2 - 0.18));
          bumpyHedge(M2, 0.36, 0.42, it.d - 0.72, s2 * (it.w / 2 - 0.18), 0);
        }
        for (const x of [-it.w / 2 + 0.2, it.w / 2 - 0.2])
          for (const z of [-0.7, 0.7]) M2.mat("hedge").ball(0.32, 16, x, 0.45, z);
        for (let i = 0; i < 150; i++) {
          const x = (r() - 0.5) * (it.w - 1), z = (r() - 0.5) * (it.d - 0.95), h = 0.16 + r() * 0.16;
          M2.mat("leaf").quad(
            [x - 0.09, 0.04, z],
            [x + 0.09, 0.04, z],
            [x + 0.09, 0.04 + h, z],
            [x - 0.09, 0.04 + h, z],
            9
          );
          M2.mat(["petalA", "petalB", "petalC"][Math.floor(r() * 3)]).ball(0.045, 5, x, 0.06 + h, z, 0.7);
        }
      },
      gate(M2) {
        const L = SITE.x1, g2 = SITE.gate;
        for (const s2 of [-1, 1]) {
          M2.at(s2 * (g2 + 0.45), 0, 0, 0, () => {
            M2.mat("stucco").box(0.8, 2.3, 0.8);
            M2.mat("limestone").box(0.92, 0.25, 0.92);
            M2.box(1, 0.14, 1, 0, 2.3, 0);
            M2.box(0.86, 0.08, 0.86, 0, 2.44, 0);
            M2.lathe([[0, 0], [0.12, 0], [0.09, 0.08], [0.24, 0.26], [0.24, 0.34], [0.1, 0.5], [0, 0.52]], 18, 0, 2.52, 0);
          });
          const w = L - g2 - 0.9;
          M2.mat("stucco").box(w, 1.1, 0.4, s2 * (g2 + 0.9 + w / 2), 0, 0, "lrtkf", 1.2);
          M2.mat("limestone").box(w, 0.1, 0.52, s2 * (g2 + 0.9 + w / 2), 1.1, 0, "lrbtkf", 2);
          M2.at(s2 * g2, 0, -0.1, s2 > 0 ? 1.9 : Math.PI - 1.9, () => {
            M2.mat("iron").box(2.2, 0.05, 0.04, 1.1, 0.12, 0);
            M2.box(2.2, 0.05, 0.04, 1.1, 1.6, 0);
            for (let i = 0; i <= 14; i++)
              M2.lathe(
                [
                  [0.012, 0.08],
                  [0.012, 1.95 + 0.2 * Math.sin(i / 14 * Math.PI)],
                  [0.026, 2 + 0.2 * Math.sin(i / 14 * Math.PI)],
                  [0, 2.12 + 0.2 * Math.sin(i / 14 * Math.PI)]
                ],
                5,
                i * 2.2 / 14,
                0,
                0
              );
          });
        }
      }
    },
    lamps: [],
    views: [
      { id: "court", title: "Двор у фонтана", at: [5.1, 31.2], look: [0.2, 3.2, 9.4], sees: "fountain" },
      { id: "court-axis", title: "Перед ступенями", at: [0, 18.6], look: [0, 3, 9.4], sees: "door-main" }
    ],
    loci: [
      { id: "court-1", title: "Чаша фонтана", at: [0.9, 1.5, 28.6], view: "court" },
      { id: "court-2", title: "Левая ваза у ступеней", at: [-4.12, 1.75, 13.6], view: "court-axis" },
      { id: "court-3", title: "Нижняя ступень", at: [0, 0.2, 13.9], view: "court-axis" }
    ]
  };
  var portico = {
    zone: "portico",
    text: "Четыре тосканские колонны несут фронтон. Дверь открывается, когда вы подходите.",
    items: [],
    build: {},
    lamps: [{ id: "portico-lamp", pos: [0, 4.6, 10.7], color: [1, 0.76, 0.48], power: 1.7, r: 0.15 }],
    views: [{ id: "portico", title: "Портик", at: [0, 12], look: [0, 1.9, 9.2], sees: "door-main" }],
    loci: [
      { id: "portico-1", title: "Левая колонна", at: [-1.35, 2.35, 12.25], view: "court-axis" },
      { id: "portico-2", title: "Фрамуга над дверью", at: [0, 2.72, 9.75], view: "portico" }
    ]
  };
  function bumpyHedge(M2, w, h, d, x, z) {
    M2.mat("hedge").rbox(w, h, d, 0.06, x, 0, z, 0, 2);
  }
  function buildSite(M2) {
    M2.in("court", "ground", () => {
      const P2 = PLATFORMS, hx = DIM.halfX, hz = DIM.halfZ;
      const inside = (x, z) => Math.abs(x) < hx && Math.abs(z) < hz || PITS.some((p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) || P2.some((p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1);
      const xs = M2.cuts(-34, 34, [-hx, hx, ...[...P2, ...PITS].flatMap((p) => [p.x0, p.x1])], 0.8), zs = M2.cuts(-44, 50, [-hz, hz, ...[...P2, ...PITS].flatMap((p) => [p.z0, p.z1])], 0.8);
      M2.mat("grass").grid([0, G3, 0], [1, 0, 0], [0, 0, -1], xs, zs.map((q) => -q).reverse(), (u, v) => inside(u, -v));
      const far = 260;
      for (const [a, b2, c, d] of [[-far, -far, far, -44], [-far, 50, far, far], [-far, -44, -34, 50], [34, -44, far, 50]])
        M2.grid([a, G3, d], [1, 0, 0], [0, 0, -1], M2.cuts(0, c - a, [], 26), M2.cuts(0, d - b2, [], 26));
      const y = G3 + 0.02;
      M2.mat("gravel");
      M2.at(
        0,
        y,
        F.z,
        0,
        () => M2.surface(
          (s2, t) => {
            const a = s2 * 2 * Math.PI, r = 2.6 + (F.ring - 2.6) * (1 - t);
            return [Math.sin(a) * r, 0, Math.cos(a) * r];
          },
          72,
          6,
          2 * Math.PI * 4.5,
          3.8
        )
      );
      const strip = (x0, z0, x1, z1, h = y) => M2.grid([x0, h, z1], [1, 0, 0], [0, 0, -1], M2.cuts(0, x1 - x0, [], 0.7), M2.cuts(0, z1 - z0, [], 0.7));
      strip(-2.3, 13.7, 2.3, 21.2);
      strip(-2.3, 32.8, 2.3, 47);
      strip(2.3, 15.2, 17.4, 16.8, y - 4e-3);
      strip(15.8, -17.6, 17.4, 15.2, y - 4e-3);
      strip(-1.2, -34, 1.2, -14, y);
      strip(-13.3, -17.6, -1.2, -16, y - 4e-3);
      strip(1.2, -17.6, 15.8, -16, y - 4e-3);
      strip(-13.3, -25, -11.7, -17.6, y - 4e-3);
      strip(11.7, -25.4, 13.3, -17.6, y - 4e-3);
      strip(-5.5, -29.3, -1.2, -27.7, y - 4e-3);
      strip(1.2, -29.3, 9.5, -27.7, y - 4e-3);
      const disc3 = (z, r) => M2.at(
        0,
        y + 4e-3,
        z,
        0,
        () => M2.surface(
          (s2, t) => {
            const a = s2 * 2 * Math.PI, q = r * Math.max(1e-3, 1 - t);
            return [Math.sin(a) * q, 0, Math.cos(a) * q];
          },
          48,
          6,
          2 * Math.PI * r * 0.6,
          r
        )
      );
      disc3(-28.5, 3.5);
      disc3(-35.4, 3.4);
      M2.mat("limestone");
      const kerb = (x, z, w, d) => M2.box(w, 0.07, d, x, G3, z, "lrtkf", 0.8);
      for (const s2 of [-1, 1]) {
        kerb(s2 * 2.36, 14.45, 0.12, 1.5);
        kerb(s2 * 2.36, 18.95, 0.12, s2 > 0 ? 4.2 : 4.2);
        kerb(s2 * 2.36, 40, 0.12, 14);
      }
      const kx = (x0, x1, z) => kerb((x0 + x1) / 2, z, x1 - x0, 0.12), kz = (x, z0, z1) => kerb(x, (z0 + z1) / 2, 0.12, z1 - z0);
      for (const s2 of [-1, 1]) {
        const h = (a, b2, z) => kx(Math.min(s2 * a, s2 * b2), Math.max(s2 * a, s2 * b2), z);
        kz(s2 * 1.26, -25.1, -17.6);
        kz(s2 * 1.26, -16, -14.5);
        h(1.32, 13.3, -15.94);
        h(1.32, 11.58, -17.66);
        kz(s2 * 11.64, -24.9, -17.6);
        kz(s2 * 13.36, -24.9, s2 < 0 ? -15.88 : -17.6);
        h(3.6, s2 < 0 ? 5.3 : 9.2, -27.64);
        h(3.6, s2 < 0 ? 5.3 : 9.2, -29.36);
      }
      kx(13.3, 15.8, -15.94);
      kx(13.42, 17.52, -17.66);
      kz(15.74, -15.88, 15.14);
      kz(17.46, -17.6, 16.8);
      for (const s2 of [-1, 1]) M2.at(s2 * 26.6, G3, 2.4, 0, () => M2.mat("hedge").rbox(0.9, 1.7, 84, 0.12, 0, 0, 0, 0, 2));
      M2.at(0, G3, -39.6, 0, () => M2.mat("hedge").rbox(54, 1.7, 0.9, 0.12, 0, 0, 0, 0, 2));
      M2.mat("hills");
      for (const [r, h, p, q] of [[190, 13, 0.3, 5], [236, 24, 2.1, 3]])
        M2.surface(
          (s2, t) => {
            const a = -s2 * 2 * Math.PI, e = 0.55 + 0.25 * Math.sin(a * q + p) + 0.14 * Math.sin(a * (2 * q + 1) + 2 * p) + 0.06 * Math.sin(a * 23 + p);
            return [Math.sin(a) * (r + 30 * t), G3 - 2 + h * e * t, Math.cos(a) * (r + 30 * t)];
          },
          160,
          3,
          40,
          3
        );
    });
  }

  // src/rooms/dining.js
  var T4 = Math.PI / 2;
  var CX = 7.875;
  var CZ2 = 4.5;
  var TW = 3;
  var TD = 1.2;
  var TOP = 0.76;
  var windowsOf3 = [[5.9, 8.925, Math.PI], [9.9, 8.925, Math.PI], [12.05, 1.9, -T4], [12.05, 7.1, -T4]];
  var SEATS = [
    ...[-0.94, 0, 0.94].flatMap((x) => [[x, -TD / 2, 0], [x, TD / 2, Math.PI]]),
    [-TW / 2, 0, T4],
    [TW / 2, 0, -T4]
  ];
  var CHAIR = { w: 0.5, d: 0.56, h: 1, tuck: 0.15 };
  var chairs = SEATS.map(([x, z, ry], i) => {
    const k = CHAIR.d / 2 - CHAIR.tuck;
    return {
      id: "dining-chair-" + (i + 1),
      title: "Стул",
      type: "chair",
      x: CX + x - Math.sin(ry) * k,
      z: CZ2 + z - Math.cos(ry) * k,
      ry,
      w: CHAIR.w,
      d: CHAIR.d,
      h: CHAIR.h
    };
  });
  function roundRect(w, d, r, seg = 4, step3 = 0.3) {
    const out2 = [], c = [[1, 1, T4], [1, -1, 0], [-1, -1, -T4], [-1, 1, -2 * T4]];
    for (let k = 0; k < 4; k++) {
      const [sx, sz, a0] = c[k];
      for (let i = 0; i <= seg; i++) {
        const a = a0 - T4 * i / seg;
        out2.push([sx * (w / 2 - r) + Math.cos(a) * r, sz * (d / 2 - r) + Math.sin(a) * r]);
      }
      const p = out2[out2.length - 1], L = k % 2 ? w - 2 * r : d - 2 * r, n2 = Math.ceil(L / step3), e = [[0, -1], [-1, 0], [0, 1], [1, 0]][k];
      for (let i = 1; i < n2; i++) out2.push([p[0] + e[0] * L * i / n2, p[1] + e[1] * L * i / n2]);
    }
    return out2;
  }
  var circle = (r, n2) => Array.from({ length: n2 }, (_, i) => {
    const a = -i / n2 * 2 * Math.PI;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  function lid(M2, path, y, rings = 3, up = 1) {
    const b2 = M2.batch(), n2 = path.length, at = (k, i) => M2.v(b2, [path[i][0] * k, y, path[i][1] * k], [0, up, 0], path[i][0] * k, path[i][1] * k), c = M2.v(b2, [0, y, 0], [0, up, 0], 0, 0), rows = [];
    for (let j = 1; j <= rings; j++) rows.push(path.map((_, i) => at(j / rings, i)));
    const t = (p, q, r) => up > 0 ? b2.idx.push(p, q, r) : b2.idx.push(p, r, q);
    for (let i = 0; i < n2; i++) {
      const k = (i + 1) % n2;
      t(c, rows[0][i], rows[0][k]);
      for (let j = 1; j < rings; j++) {
        t(rows[j - 1][i], rows[j][i], rows[j][k]);
        t(rows[j - 1][i], rows[j][k], rows[j - 1][k]);
      }
    }
  }
  function tabletop(M2, path, y0, y1, rings = 3) {
    const t = y1 - y0, inner = path.map(([x, z]) => {
      const l = Math.hypot(x, z);
      return [x * (1 - 8e-3 / l), z * (1 - 8e-3 / l)];
    });
    lid(M2, inner, y1, rings);
    M2.molding([[-0.012, 0], [0, t * 0.5], [-8e-3, t]], path, y0, true, 1);
    lid(
      M2,
      path.map(([x, z]) => {
        const l = Math.hypot(x, z);
        return [x * (1 - 0.012 / l), z * (1 - 0.012 / l)];
      }),
      y0,
      1,
      -1
    );
  }
  function slab(M2, w, d, y1, t = 0.035, x = 0, z = 0) {
    const X = w / 2 - 6e-3, zb = z - d / 2, zf = z + d / 2 - 6e-3;
    M2.box(2 * X, t, d - 6e-3, x, y1 - t, z - 3e-3, "tb", 0.32);
    M2.molding(
      [[0, 0], [6e-3, 6e-3], [6e-3, t - 6e-3], [0, t]],
      [[x - X, zb], [x - X, zf], [x + X, zf], [x + X, zb]],
      y1 - t,
      false,
      0.7
    );
  }
  function sheet(M2, mat, w, h, z = 0) {
    M2.mat(mat);
    const B3 = M2.batch(), k = B3.uv.length;
    M2.grid([-w / 2, 0, z], [1, 0, 0], [0, 1, 0], M2.cuts(0, w), M2.cuts(0, h));
    for (let i = k; i < B3.uv.length; i += 2) {
      B3.uv[i] /= w;
      B3.uv[i + 1] /= h;
    }
  }
  function plate(M2, r, x = 0, y = 0, z = 0, seg = 18, mat = "porcelain") {
    M2.mat(mat).lathe([[r * 0.55, 0], [r, 0.022], [r * 0.7, 0.01], [0, 7e-3]], seg, x, y, z);
  }
  function stack(M2, r, n2, x, y, z, seg = 14, mat = "porcelain") {
    const p = [[r * 0.6, 0]];
    for (let i = 0; i < n2; i++) p.push([r, 0.018 + i * 0.012], [r * 0.96, 0.021 + i * 0.012]);
    p.push([r * 0.7, 0.01 + (n2 - 1) * 0.012], [0, 7e-3 + (n2 - 1) * 0.012]);
    M2.mat(mat).lathe(p, seg, x, y, z);
  }
  function plateUp(M2, r, x, y, z, rim = "porcelain") {
    M2.at(
      x,
      y + r * 0.99,
      z,
      0,
      () => M2.tilt(0, T4 - 0.2, () => {
        M2.mat("porcelain").lathe([[r * 0.8, 0.013], [0, 8e-3]], 13);
        M2.mat(rim).lathe([[r, 0.022], [r * 0.8, 0.013]], 13);
      })
    );
  }
  function goblet(M2, x, y, z, h = 0.2, r = 0.036, seg = 10) {
    M2.mat("wineglass").lathe(
      [[r * 0.9, 1e-3], [4e-3, 0.01], [4e-3, h * 0.45], [r * 0.8, h * 0.57], [r, h * 0.74], [r * 0.86, h]],
      seg,
      x,
      y,
      z
    );
  }
  function lampVase(M2, x, y, z, mat) {
    M2.at(x, y, z, 0, () => {
      M2.mat("gold").cyl(0.075, 0.07, 0.02, 16);
      M2.mat(mat).lathe(
        [[0.05, 0.02], [0.085, 0.1], [0.09, 0.16], [0.076, 0.215], [0.05, 0.255], [0.024, 0.29], [0, 0.31]],
        13
      );
      M2.mat("gold").cyl(7e-3, 7e-3, 0.14, 6, 0, 0.31, 0);
      M2.mat("shade").lathe([[0.18, 0.4], [0.115, 0.63]], 18);
      M2.mat("bulb").ball(0.028, 8, 0, 0.48, 0);
    });
  }
  function dado2(M2, a, b2, h = 0.9) {
    const w = b2 - a, c = (a + b2) / 2;
    if (w < 0.12) return;
    M2.mat("trim").box(w, h - 0.02, 0.012, c, 0, 6e-3, "lrtf", 0.45);
    if (h > 0.8) {
      M2.box(w, 0.045, 0.045, c, h - 0.02, 0.0225, "lrbtf", 0.5);
      M2.box(w, 0.03, 0.028, c, h - 0.05, 0.014, "bf", 0.5);
    }
    const n2 = Math.max(1, Math.round(w / 0.98)), q = w / n2;
    if (q > 0.3)
      for (let i = 0; i < n2; i++)
        panelFrame(M2, a + i * q + 0.08, 0.24, a + (i + 1) * q - 0.08, h - 0.11, 0.012, 0.035, 0.014);
  }
  var flat = "lrtkf";
  var dining_default = {
    zone: "dining",
    text: "Стол накрыт на восемь мест под люстрой, за ним между окнами — открытая горка с посудой. Северную стену занимает панорама с озером и храмом, рядом дверь на кухню.",
    items: [
      { id: "dining-rug", title: "Ковёр", type: "rug", x: CX, z: CZ2, w: 5.2, d: 3.7, h: 0.012, solid: false },
      { id: "dining-table", title: "Обеденный стол", type: "table", x: CX, z: CZ2, w: TW, d: TD, h: 1.2, solid: false },
      { id: "dining-table-core", x: CX, z: CZ2, w: TW - 0.34, d: TD - 0.34, h: TOP },
      // стулья задвинуты под край, поэтому тело стола меньше столешницы
      ...chairs,
      { id: "dining-china", title: "Горка с посудой", type: "china", x: 11.77, z: CZ2, ry: -T4, w: 2.5, d: 0.46, h: 2.62 },
      { id: "dining-sideboard", title: "Буфет", type: "sideboard", x: 9, z: 0.42, w: 2.3, d: 0.5, h: 0.92 },
      {
        id: "dining-scenic",
        title: "Панорама с озером",
        type: "scenic",
        x: 9,
        z: 0.1,
        y: 0.93,
        w: 5.6,
        d: 0.05,
        h: 2.11,
        solid: false
      },
      { id: "dining-clock", title: "Напольные часы", type: "clock", x: 3.93, z: 1.95, ry: T4, w: 0.56, d: 0.34, h: 2.35 },
      {
        id: "dining-cart",
        title: "Столик с графинами",
        type: "cart",
        x: 7.9,
        z: 8.58,
        ry: Math.PI,
        w: 0.95,
        d: 0.46,
        h: 0.82
      },
      {
        id: "dining-still-life",
        title: "Натюрморт",
        type: "art",
        x: 7.9,
        z: 8.89,
        y: 1.28,
        ry: Math.PI,
        w: 1.3,
        d: 0.07,
        h: 1.02,
        solid: false
      },
      { id: "dining-tea", title: "Чайный столик", type: "tea", x: 10.42, z: 7.42, w: 0.8, d: 0.8, h: 0.72, round: true },
      {
        id: "dining-bergere-w",
        title: "Кресло у окна",
        type: "bergere",
        x: 9.38,
        z: 7.62,
        ry: 1.75,
        w: 0.7,
        d: 0.7,
        h: 0.84
      },
      {
        id: "dining-bergere-e",
        title: "Кресло у окна",
        type: "bergere",
        x: 11.02,
        z: 6.52,
        ry: -0.6,
        w: 0.7,
        d: 0.7,
        h: 0.84
      },
      {
        id: "dining-lemon",
        title: "Лимон в кадке",
        type: "lemontree",
        x: 4.35,
        z: 8.25,
        w: 0.8,
        d: 0.8,
        h: 2.05,
        round: true
      },
      {
        id: "dining-chandelier",
        title: "Люстра",
        type: "chandelier",
        x: CX,
        z: CZ2,
        y: 1.95,
        w: 1.3,
        d: 1.3,
        h: 1.35,
        solid: false
      },
      { id: "dining-curtains", type: "curtains", x: 0, z: 0, w: 8, d: 9, h: 2.98, solid: false },
      { id: "dining-panels", type: "panels", x: 0, z: 0, w: 8, d: 9, h: 0.92, solid: false }
    ],
    build: {
      rug(M2, it) {
        const k = M2.mat("rugDining").batch(), a = k.uv.length;
        M2.box(it.w, 0.012, it.d, 0, 0, 0, flat);
        for (let i = a; i < k.uv.length; i += 2) {
          k.uv[i] /= it.w;
          k.uv[i + 1] /= it.d;
        }
      },
      // Две точёные опоры вместо ножек по углам: коленям и стульям ничто не мешает.
      table(M2) {
        M2.mat("mahogany");
        tabletop(M2, roundRect(TW, TD, 0.22, 5), TOP - 0.038, TOP, 4);
        M2.box(TW - 0.36, 0.07, TD - 0.42, 0, TOP - 0.108, 0, "lrbkf");
        for (const s2 of [-1, 1])
          M2.at(s2 * 0.86, 0, 0, 0, () => {
            M2.mat("mahogany").lathe(
              [
                [0.03, 0.16],
                [0.09, 0.19],
                [0.1, 0.24],
                [0.06, 0.29],
                [0.055, 0.32],
                [0.1, 0.43],
                [0.05, 0.54],
                [0.12, 0.655]
              ],
              14
            );
            for (let i = 0; i < 4; i++)
              M2.at(0, 0, 0, T4 / 2 + i * T4, () => {
                M2.mat("mahogany").tube(
                  [[0, 0.25, 0.05], [0, 0.26, 0.16], [0, 0.17, 0.3], [0, 0.06, 0.4], [0, 0.045, 0.43]],
                  [0.036, 0.036, 0.03, 0.024, 0.02],
                  7
                );
                M2.mat("gold").lathe([[0.022, 0], [0.027, 0.03], [0.024, 0.06], [0, 0.066]], 8, 0, 4e-3, 0.43);
              });
          });
        M2.at(0, TOP, 0, 0, () => {
          M2.mat("linen").box(2.02, 3e-3, 0.34, 0, 0, 0, flat);
          for (const [x, z, ry] of SEATS) M2.at(x, 0, z, ry, () => setting(M2));
          M2.mat("porcelain").lathe(
            [
              [0, 3e-3],
              [0.07, 3e-3],
              [0.075, 0.015],
              [0.03, 0.035],
              [0.03, 0.05],
              [0.11, 0.08],
              [0.15, 0.13],
              [0.144, 0.13],
              [0.1, 0.09],
              [0, 0.085]
            ],
            22
          );
          crown(M2, "herb", [0, 0.16, 0], [0.17, 0.09, 0.15], 24, 0.13, 12);
          const r = seeded(21);
          for (let i = 0; i < 11; i++) {
            const a = i * 2.4, q = 0.04 * Math.sqrt(i) * 1.05, k = 0.03 + r() * 0.012;
            M2.mat(["petalB", "petalB", "petalA"][i % 3]).ball(
              k,
              6,
              Math.cos(a) * q,
              0.245 - q * 0.6 + r() * 0.02,
              Math.sin(a) * q,
              0.8
            );
          }
          for (const s2 of [-1, 1])
            M2.at(s2 * 0.55, 3e-3, 0, 0, () => {
              M2.mat("silver").lathe(
                [
                  [0, 0],
                  [0.06, 0],
                  [0.062, 0.012],
                  [0.03, 0.03],
                  [0.012, 0.05],
                  [0.02, 0.09],
                  [0.01, 0.13],
                  [0.026, 0.25],
                  [0, 0.25]
                ],
                11
              );
              M2.tube(
                [
                  [-0.13, 0.25, 0],
                  [-0.1, 0.19, 0],
                  [-0.03, 0.2, 0],
                  [0, 0.215, 0],
                  [0.03, 0.2, 0],
                  [0.1, 0.19, 0],
                  [0.13, 0.25, 0]
                ],
                6e-3,
                6
              );
              for (const [x, y] of [[-0.13, 0.25], [0, 0.25], [0.13, 0.25]]) {
                M2.mat("silver").lathe([[0, 0], [0.024, 8e-3], [0.014, 0.012], [0.014, 0.028]], 8, x, y, 0);
                M2.mat("paper").cyl(95e-4, 9e-3, 0.15, 6, x, y + 0.026, 0);
                M2.mat("bulb").lathe([[0, 0], [7e-3, 0.01], [0, 0.034]], 6, x, y + 0.178, 0);
              }
            });
        });
      },
      // Стул с овальной спинкой (Людовик XVI); сиденье обращено к +z.
      chair(M2) {
        M2.mat("mahogany");
        for (const x of [-0.195, 0.195]) {
          M2.lathe([[0.011, 0], [0.024, 0.33], [0.032, 0.35], [0.03, 0.4]], 7, x, 0, 0.235);
          M2.tube(
            [[x * 0.9, 0, -0.26], [x * 0.9, 0.2, -0.22], [x * 0.9, 0.42, -0.2], [x * 0.7, 0.56, -0.215]],
            [0.013, 0.019, 0.021, 0.014],
            6
          );
        }
        M2.box(0.46, 0.055, 0.46, 0, 0.385, 0.015, "lrbkf");
        M2.mat("chairRust").rbox(0.47, 0.075, 0.47, 0.03, 0, 0.432, 0.018, 0.02, 1);
        M2.at(
          0,
          0.76,
          -0.235,
          0,
          () => M2.tilt(0, -0.15, () => {
            const e = (r, a) => [Math.cos(a) * 0.205 * r, Math.sin(a) * 0.225 * r];
            M2.mat("mahogany").tube(
              Array.from({ length: 20 }, (_, i) => [...e(1, i / 20 * 2 * Math.PI), 0]),
              0.017,
              6,
              true
            );
            for (const s2 of [1, -1])
              M2.mat("chairRust").surface(
                (a, t) => {
                  const r = 1 - 0.995 * t, p = e(r * 0.97, s2 * a * 2 * Math.PI);
                  return [p[0], p[1], s2 * (6e-3 + 0.026 * Math.sqrt(1 - 0.92 * r * r))];
                },
                16,
                3,
                1.2,
                0.2
              );
          })
        );
      },
      // Горка: внизу шкаф с филёнками, вверху настоящие полки с посудой.
      china(M2, it) {
        const w = it.w, d = it.d, h = it.h, zb = -d / 2, ud = 0.33, t = 0.04, n2 = 3, bw = (w - 0.08 - t * (n2 + 1)) / n2, r = seeded(63);
        M2.mat("trim").box(w - 0.06, 0.09, d - 0.05, 0, 0, -0.01, "lrkf");
        M2.box(w - 0.04, 0.78, d - 0.03, 0, 0.09, -0.01, "lrkf");
        for (let i = 0; i < 4; i++) {
          const q = (w - 0.08) / 4, x0 = -w / 2 + 0.04 + i * q;
          M2.mat("trim").box(q - 0.012, 0.7, 0.018, x0 + q / 2, 0.13, d / 2 - 0.016, "lrtbf");
          panelFrame(M2, x0 + 0.065, 0.19, x0 + q - 0.065, 0.77, d / 2 - 7e-3, 0.03, 0.01);
          M2.mat("gold").ball(0.013, 6, x0 + (i % 2 ? 0.035 : q - 0.035), 0.5, d / 2 + 8e-3);
        }
        M2.mat("mahogany");
        slab(M2, w, d, 0.905);
        const y0 = 0.905, y1 = h - 0.13, zc = zb + ud / 2;
        M2.mat("chinaBack").box(w - 0.1, y1 - y0, 0.01, 0, y0, zb + 8e-3, "f");
        M2.mat("trim");
        for (let i = 0; i <= n2; i++)
          M2.box(
            t,
            y1 - y0,
            i % n2 ? ud - 0.02 : ud,
            -w / 2 + 0.04 + t / 2 + i * (bw + t),
            y0,
            zc - (i % n2 ? 0.01 : 0),
            "lrkf"
          );
        const shelves = [y0, 1.33, 1.73, 2.1];
        for (const y of shelves.slice(1)) M2.box(w - 0.12, 0.026, ud - 0.03, 0, y, zc - 0.012, "btf");
        M2.box(w - 0.08, 0.09, 0.02, 0, y1 - 0.09, zb + ud - 0.01, "bf");
        M2.box(w - 0.08, 0.02, ud, 0, y1, zc, "b");
        M2.molding(
          [[0, 0], [0.012, 0], [0.012, 0.03], [0.045, 0.07], [0.045, 0.09], [0.065, 0.11], [0.065, 0.13], [0, 0.13]],
          [[-w / 2 + 0.04, zb], [-w / 2 + 0.04, zb + ud], [w / 2 - 0.04, zb + ud], [w / 2 - 0.04, zb]],
          h - 0.13,
          false,
          0.6
        );
        M2.box(w - 0.08, 2e-3, ud, 0, h - 2e-3, zc, "t");
        for (let i = 0; i < n2; i++)
          for (let k = 0; k < 4; k++) {
            const c = -w / 2 + 0.04 + t + bw / 2 + i * (bw + t), y = shelves[k] + (k ? 0.026 : 0), zp = zb + 0.05, zf = zb + ud - 0.1;
            if (k === 0 && i === 1) {
              tureen(M2, c, y, zc, 1.15);
              continue;
            }
            if (k === 0) {
              for (const s2 of [-1, 1]) stack(M2, 0.12, 4, c + s2 * 0.18, y, zc, 12);
              jug(M2, c, y, zc + 0.02, 0.27, "cobalt");
              continue;
            }
            if (k === 3) {
              if (i === 1) {
                for (const x of [-0.24, 0, 0.24]) plateUp(M2, 0.13, c + x, y, zp, "cobalt");
              } else {
                M2.mat("porcelain").lathe(
                  [[0, 0], [0.05, 0], [0.1, 0.05], [0.13, 0.12], [0.125, 0.12], [0, 0.04]],
                  16,
                  c - 0.14,
                  y,
                  zc
                );
                jug(M2, c + 0.16, y, zc, 0.22, "porcelain");
              }
              continue;
            }
            const m = 3;
            for (let j = 0; j < m; j++)
              plateUp(M2, 0.128, c + (j - 1) * 0.235, y, zp, (i + k) % 2 ? "cobalt" : "porcelain");
            if ((i + k) % 2)
              for (let j = 0; j < 3; j++) {
                const x = c + (j - 1) * 0.235;
                M2.mat("porcelain").lathe([[0.024, 0], [0.042, 0.03], [0.045, 0.058], [0, 0.035]], 8, x, y, zf);
              }
            else for (let j = 0; j < 4; j++) goblet(M2, c + (j - 1.5) * 0.17 + (r() - 0.5) * 0.02, y, zf, 0.17, 0.032, 7);
          }
      },
      sideboard(M2, it) {
        const w = it.w, d = it.d;
        M2.mat("mahogany");
        slab(M2, w, d, it.h);
        M2.box(w - 0.08, 0.36, d - 0.06, 0, it.h - 0.395, 0, "lrbkf");
        for (const x of [-w / 2 + 0.08, -0.42, 0.42, w / 2 - 0.08])
          for (const z of [-d / 2 + 0.07, d / 2 - 0.07])
            M2.lathe([[0.013, 0], [0.03, 0.48], [0.034, 0.5], [0.034, 0.53]], 7, x, 0, z);
        const fz = d / 2 - 0.03;
        for (const [x, q, a, b2] of [
          [-0.75, 0.6, 0.55, 0.86],
          [0, 0.78, 0.72, 0.86],
          [0, 0.78, 0.55, 0.7],
          [0.75, 0.6, 0.55, 0.86]
        ]) {
          M2.mat("mahogany").box(q, b2 - a, 0.012, x, a, fz + 6e-3, "lrtbf");
          M2.mat("gold");
          panelFrame(M2, x - q / 2 + 0.03, a + 0.025, x + q / 2 - 0.03, b2 - 0.025, fz + 0.012, 8e-3, 4e-3);
          if (q > 0.7)
            for (const s2 of [-0.22, 0.22])
              M2.tube(
                [
                  [x + s2 - 0.035, (a + b2) / 2, fz + 0.014],
                  [x + s2 - 0.028, (a + b2) / 2 - 0.014, fz + 0.03],
                  [x + s2 + 0.028, (a + b2) / 2 - 0.014, fz + 0.03],
                  [x + s2 + 0.035, (a + b2) / 2, fz + 0.014]
                ],
                4e-3,
                5
              );
          else M2.ball(0.012, 6, x + (x < 0 ? 0.24 : -0.24), (a + b2) / 2, fz + 0.022);
        }
        for (const s2 of [-1, 1]) lampVase(M2, s2 * 0.88, it.h, -0.02, "porcelain");
        M2.at(0, it.h, 0, 0, () => {
          M2.mat("silver").lathe([[0, 0], [0.24, 0], [0.25, 0.012], [0.21, 6e-3], [0, 6e-3]], 24);
          M2.at(-0.07, 8e-3, -0.02, 0, () => decanter(M2, 0.26));
          M2.at(0.08, 8e-3, -0.06, 0, () => decanter(M2, 0.22));
          for (let i = 0; i < 2; i++) goblet(M2, 0 + i * 0.08, 8e-3, 0.09, 0.13, 0.03, 8);
        });
        stack(M2, 0.125, 5, 0.46, it.h, 0.02, 18);
        M2.mat("linen").box(0.2, 0.05, 0.26, -0.48, it.h, 0.02, flat);
      },
      // Обойная панорама в тонкой раме: занимает всю стену между дверью и углом.
      scenic(M2, it) {
        const w = it.w - 0.12, h = it.h - 0.12;
        M2.at(0, 0.06, 0, 0, () => sheet(M2, "scenic", w, h, 6e-3));
        M2.mat("trim");
        panelFrame(M2, -it.w / 2, 0, it.w / 2, it.h, 1e-3, 0.07, 0.024);
        M2.mat("gold");
        panelFrame(M2, -it.w / 2 + 0.062, 0.062, it.w / 2 - 0.062, it.h - 0.062, 2e-3, 0.02, 0.012);
      },
      clock(M2, it) {
        const w = it.w, d = it.d;
        M2.mat("mahogany").box(w - 0.02, 0.1, d - 0.02, 0, 0, 0, "lrkf");
        M2.box(w - 0.06, 0.4, d - 0.05, 0, 0.1, 0, "lrtkf");
        panelFrame(M2, -0.19, 0.16, 0.19, 0.44, d / 2 - 0.025, 0.03, 0.01);
        M2.box(0.38, 1.04, d - 0.1, 0, 0.5, -0.02, "lrkf");
        const fz = d / 2 - 0.07;
        panelFrame(M2, -0.15, 0.6, 0.15, 1.46, fz, 0.035, 0.014);
        M2.mat("ebony").box(0.23, 0.8, 2e-3, 0, 0.63, fz + 1e-3, "f", 1);
        M2.mat("gold").box(8e-3, 0.5, 4e-3, 0, 0.86, fz + 5e-3, "lrf", 1);
        M2.at(
          0,
          0.84,
          fz + 6e-3,
          0,
          () => M2.tilt(
            0,
            T4,
            () => M2.lathe([[0.062, 0], [0.05, 7e-3], [0, 9e-3]], 18)
          )
        );
        for (const s2 of [-1, 1]) M2.cyl(0.018, 0.018, 0.15, 8, s2 * 0.066, 1.1, fz + 0.019);
        M2.mat("mahogany").molding(
          [[0, 0], [0.05, 0.04], [0.05, 0.06], [0, 0.06]],
          [[-0.19, -d / 2], [-0.19, fz], [0.19, fz], [0.19, -d / 2]],
          1.52
        );
        M2.box(w - 0.07, 0.52, d - 0.04, 0, 1.58, 0, "lrbkf");
        const hz = d / 2 - 0.02, cy = 1.84;
        M2.at(0, cy, hz, 0, () => {
          M2.tilt(0, T4, () => {
            M2.mat("gold").lathe([[0.205, 0], [0.205, 0.014], [0.185, 0.018], [0.18, 6e-3]], 32);
            M2.mat("paper").lathe([[0.182, 6e-3], [0, 6e-3]], 32);
          });
          M2.mat("ebony");
          for (let i = 0; i < 12; i++)
            M2.tilt(
              2,
              i * Math.PI / 6,
              () => M2.box(i % 3 ? 7e-3 : 0.014, i % 3 ? 0.026 : 0.034, 2e-3, 0, 0.13, 75e-4, "f", 1)
            );
          const hand = (id, f) => part(M2, { id, zone: "dining", kind: "hand", pivot: [it.x, cy, it.z], axis: [1, 0, 0] }, f);
          hand("clock-hour", () => M2.box(0.011, 0.1, 3e-3, 0, -0.015, 95e-4, "f", 1));
          hand("clock-minute", () => M2.box(7e-3, 0.15, 3e-3, 0, -0.02, 0.0115, "f", 1));
          M2.mat("gold").at(0, 0, 0.012, 0, () => M2.tilt(0, T4, () => M2.cyl(0.01, 8e-3, 4e-3, 10)));
        });
        M2.mat("mahogany").molding(
          [[0, 0], [0.015, 0], [0.045, 0.05], [0.045, 0.075], [0, 0.075]],
          [[-w / 2 + 0.035, -d / 2], [-w / 2 + 0.035, hz], [w / 2 - 0.035, hz], [w / 2 - 0.035, -d / 2]],
          2.1
        );
        M2.box(w - 0.07, 2e-3, d - 0.04, 0, 2.173, 0, "t");
        const arc = (i) => [-0.2 + 0.4 * i / 10, 2.175 + 0.11 * Math.sin(Math.PI * i / 10)];
        for (let i = 0; i < 10; i++) {
          const a = arc(i), b2 = arc(i + 1), z0 = -d / 2 + 0.03, z1 = hz - 0.02;
          M2.quad([a[0], 2.174, z1], [b2[0], 2.174, z1], [b2[0], b2[1], z1], [a[0], a[1], z1], 1);
          M2.quad([a[0], a[1], z1], [b2[0], b2[1], z1], [b2[0], b2[1], z0], [a[0], a[1], z0], 1);
        }
        M2.mat("gold").ball(0.028, 10, 0, 2.312, 0.06);
      },
      cart(M2, it) {
        const w = it.w, d = it.d;
        M2.mat("gold");
        for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) {
          for (const z of [-d / 2 + 0.03, d / 2 - 0.03]) {
            M2.cyl(0.011, 0.011, 0.72, 7, x, 0.08, z, false);
            M2.at(
              x,
              0.04,
              z,
              0,
              () => M2.tilt(
                2,
                T4,
                () => M2.lathe([[0, -0.012], [0.04, -0.012], [0.04, 0.012], [0, 0.012]], 10)
              )
            );
          }
          M2.tube([[x, 0.8, -d / 2 + 0.03], [x, 0.8, d / 2 - 0.03]], 0.011, 7);
        }
        for (const y of [0.24, 0.68]) {
          M2.mat("mahogany").box(w - 0.07, 0.018, d - 0.07, 0, y, 0);
          M2.mat("gold");
          for (const z of [-d / 2 + 0.03, d / 2 - 0.03])
            M2.tube([[-w / 2 + 0.03, y + 0.055, z], [0, y + 0.055, z], [w / 2 - 0.03, y + 0.055, z]], 6e-3, 6);
        }
        M2.at(-0.26, 0.698, -0.04, 0, () => decanter(M2, 0.27));
        M2.at(-0.1, 0.698, -0.08, 0, () => decanter(M2, 0.23));
        M2.at(0.27, 0.698, -0.04, 0, () => {
          M2.mat("silver").lathe(
            [[0, 0], [0.07, 0], [0.075, 0.01], [0.106, 0.19], [0.094, 0.18], [0.066, 0.02], [0, 0.02]],
            16
          );
          M2.at(0.02, 0.05, 0, 0.4, () => M2.tilt(2, -0.3, () => bottle(M2, 0.3)));
        });
        for (let i = 0; i < 3; i++) goblet(M2, -0.03 + i * 0.08, 0.698, 0.1, 0.15, 0.032, 8);
        for (let i = 0; i < 3; i++)
          M2.at(-0.3 + i * 0.13, 0.258, -0.03 + 0.03 * (i % 2), 0, () => bottle(M2, 0.29 + 0.015 * (i % 3)));
      },
      art(M2, it) {
        M2.at(0, it.h / 2, -0.03, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, "stillLife"));
      },
      tea(M2, it) {
        M2.mat("mahogany");
        tabletop(M2, circle(0.4, 32), it.h - 0.03, it.h, 2);
        M2.lathe([[0.03, 0.14], [0.05, 0.18], [0.03, 0.26], [0.045, 0.38], [0.024, 0.5], [0.05, 0.64], [0.13, 0.69]], 14);
        for (let i = 0; i < 3; i++)
          M2.at(
            0,
            0,
            0,
            i * 2.094,
            () => M2.tube(
              [[0, 0.2, 0.02], [0, 0.18, 0.12], [0, 0.06, 0.24], [0, 0.016, 0.31]],
              [0.024, 0.022, 0.017, 0.016],
              7
            )
          );
        M2.at(0, it.h, 0, 0, () => {
          M2.at(0.03, 0, -0.08, -0.6, () => {
            M2.mat("porcelain").lathe(
              [
                [0, 0],
                [0.045, 0],
                [0.05, 0.01],
                [0.085, 0.05],
                [0.085, 0.085],
                [0.045, 0.125],
                [0.012, 0.145],
                [0.014, 0.16],
                [0, 0.165]
              ],
              14
            );
            M2.tube(
              [[0.075, 0.05, 0], [0.12, 0.075, 0], [0.145, 0.125, 0]],
              [0.016, 0.011, 8e-3],
              7
            );
            M2.tube([[-0.07, 0.1, 0], [-0.125, 0.105, 0], [-0.13, 0.06, 0], [-0.08, 0.035, 0]], 6e-3, 6);
          });
          for (const [x, z] of [[-0.24, 0.05], [0.16, 0.2]]) {
            plate(M2, 0.07, x, 0, z, 16);
            M2.mat("porcelain").lathe(
              [[0.02, 8e-3], [0.026, 0.016], [0.042, 0.04], [0.045, 0.066], [0.041, 0.066], [0.036, 0.04], [0, 0.022]],
              14,
              x,
              0,
              z
            );
          }
        });
      },
      bergere(M2) {
        M2.mat("mahogany");
        for (const x of [-0.27, 0.27])
          for (const z of [-0.25, 0.27])
            M2.lathe([[0.013, 0], [0.024, 0.14], [0.03, 0.2]], 8, x, 0, z);
        M2.mat("linen").rbox(0.64, 0.12, 0.62, 0.04, 0, 0.18, 0.01, 0, 1);
        M2.rbox(0.5, 0.15, 0.54, 0.055, 0, 0.29, 0.06, 0.03, 2);
        const wall3 = (r, s2) => M2.surface(
          (a, t) => {
            const q = Math.PI * (s2 > 0 ? 1 - a : a) * 1.24 - Math.PI * 0.12, k = Math.max(0, Math.sin(q)) ** 1.4, top2 = 0.6 + 0.23 * k;
            return [Math.cos(q) * (r + 0.02 * t), 0.24 + (top2 - 0.24) * t, -Math.sin(q) * (r + 0.02 * t) * 0.98 + 0.03];
          },
          20,
          3,
          1.6,
          0.5
        );
        wall3(0.335, -1);
        wall3(0.255, 1);
        M2.tube(
          Array.from({ length: 19 }, (_, i) => {
            const q = Math.PI * i / 18 * 1.24 - Math.PI * 0.12, k = Math.max(0, Math.sin(q)) ** 1.4;
            return [Math.cos(q) * 0.315, 0.605 + 0.23 * k, -Math.sin(q) * 0.31 + 0.03];
          }),
          0.042,
          6
        );
        for (const s2 of [0, 1]) {
          const q = s2 ? Math.PI * 1.12 : -Math.PI * 0.12;
          M2.rbox(0.095, 0.42, 0.07, 0.03, Math.cos(q) * 0.303, 0.2, -Math.sin(q) * 0.3 + 0.035, 0, 1);
        }
      },
      lemontree(M2) {
        M2.mat("terracotta").lathe(
          [
            [0, 0],
            [0.2, 0],
            [0.215, 0.03],
            [0.27, 0.4],
            [0.31, 0.42],
            [0.31, 0.49],
            [0.27, 0.49],
            [0.26, 0.45],
            [0, 0.44]
          ],
          24
        );
        M2.mat("soil").lathe([[0.265, 0.45], [0, 0.46]], 16);
        M2.mat("bark").tube(
          [[0, 0.44, 0], [-0.02, 0.8, 0.02], [0.02, 1.12, 0], [0, 1.4, 0]],
          [0.028, 0.024, 0.02, 0.012],
          7
        );
        for (let i = 0; i < 4; i++)
          M2.at(
            0,
            1.05 + 0.05 * i,
            0,
            i * 1.7,
            () => M2.tube(
              [[0, 0, 0], [0, 0.14, 0.12], [0, 0.32, 0.24]],
              [0.012, 9e-3, 5e-3],
              5
            )
          );
        crown(M2, "herb", [0, 1.55, 0], [0.42, 0.42, 0.42], 125, 0.22, 31);
        const r = seeded(9);
        for (let i = 0; i < 11; i++) {
          const a = i * 2.4, y = -0.75 + 1.4 * (i + 0.5) / 11, s2 = Math.sqrt(1 - y * y);
          M2.mat("lemon").ball(
            0.034,
            6,
            Math.cos(a) * s2 * 0.41,
            1.55 + y * 0.4 - r() * 0.03,
            Math.sin(a) * s2 * 0.41,
            1.25
          );
        }
      },
      chandelier(M2, it) {
        M2.at(0, it.h, 0, 0, () => chandelier(M2, 0.6, 8, 0.78));
      },
      curtains(M2) {
        for (const [x, z, ry] of windowsOf3) M2.at(x, 0, z, ry, () => curtains(M2, 1.3, 2.94, 0.19));
      },
      panels(M2) {
        const c = 0.65 + 0.17, side = (x, z, ry, from, to, wins) => M2.at(x, 0, z, ry, () => {
          let a = from;
          for (const w of wins) {
            dado2(M2, a, w - c);
            dado2(M2, w - c, w + c, 0.537);
            a = w + c;
          }
          dado2(M2, a, to);
        });
        side(0, 8.925, Math.PI, -12.038, -3.712, [-9.9, -5.9]);
        side(12.05, 0, -T4, 0.112, 8.913, [1.9, 7.1]);
        side(0, 0.1, 0, 5.85, 12.038, []);
        side(0, 0.1, 0, 3.712, 4.55, []);
        side(3.7, 0, T4, -4.45, -0.112, []);
        side(3.7, 0, T4, -8.913, -6.35, []);
      }
    },
    lamps: [
      { id: "dining-chandelier", pos: [CX, 2.62, CZ2], color: [1, 0.76, 0.48], power: 6.5, r: 0.45 },
      { id: "dining-lamp-w", pos: [8.12, 1.4, 0.4], color: [1, 0.7, 0.4], power: 1.1, r: 0.06 },
      { id: "dining-lamp-e", pos: [9.88, 1.4, 0.4], color: [1, 0.7, 0.4], power: 1.1, r: 0.06 }
    ],
    views: [
      { id: "dining", title: "Столовая", at: [4.45, 6.35], look: [9.6, 1.1, 3.2], sees: "dining-china" },
      { id: "dining-table", title: "У накрытого стола", at: [6.1, 6.6], look: [8.9, 0.9, 3], sees: "dining-sideboard" },
      {
        id: "dining-window",
        title: "От окна к двери на кухню",
        at: [10.9, 5.75],
        look: [4.9, 1.1, 1.9],
        sees: "dining-clock"
      }
    ],
    loci: [
      { id: "dining-1", title: "Часы у двери", at: [4.12, 1.84, 1.95], view: "dining-window" },
      { id: "dining-2", title: "Буфет под панорамой", at: [9, 1.4, 0.5], view: "dining" },
      { id: "dining-3", title: "Букет на столе", at: [CX, 1.18, CZ2], view: "dining" },
      { id: "dining-4", title: "Горка с посудой", at: [11.45, 1.62, CZ2], view: "dining" },
      { id: "dining-5", title: "Чайный столик у окна", at: [10.42, 1.08, 7.42], view: "dining" }
    ]
  };
  function setting(M2) {
    M2.mat("porcelain").lathe([[0.08, 0], [0.142, 0.021], [0.1, 0.01]], 24, 0, 0, 0.18);
    M2.lathe([[0.097, 0.0275], [0.07, 0.019], [0, 0.017]], 18, 0, 0, 0.18);
    M2.mat("blueRim").lathe([[0.068, 0.012], [0.105, 0.03], [0.097, 0.0275]], 18, 0, 0, 0.18);
    M2.mat("napkin").at(0, 0.024, 0.18, 0.08, () => {
      M2.box(0.085, 7e-3, 0.16, 0, 0, 0, flat, 1);
      M2.box(0.085, 7e-3, 0.1, 4e-3, 7e-3, -0.025, flat, 1);
    });
    M2.mat("silver");
    const b2 = (w, l, x, z) => M2.box(w, 4e-3, l, x, 1e-3, z, "lrt", 1);
    b2(9e-3, 0.12, 0.178, 0.13);
    b2(0.022, 0.03, 0.178, 0.205);
    for (const q of [-85e-4, 0, 85e-4]) b2(4e-3, 0.035, 0.178 + q, 0.237);
    b2(0.012, 0.09, -0.175, 0.115);
    b2(0.018, 0.13, -0.175, 0.225);
    b2(8e-3, 0.13, -0.207, 0.135);
    M2.lathe([[0.017, 3e-3], [0, 6e-3]], 6, -0.207, 0, 0.215);
    goblet(M2, -0.15, 0, 0.36, 0.21, 0.04);
    goblet(M2, -0.235, 0, 0.325, 0.15, 0.034, 8);
  }
  function jug(M2, x, y, z, h, mat) {
    M2.at(x, y, z, 0.7, () => {
      M2.mat(mat).lathe(
        [
          [h * 0.22, 0],
          [h * 0.36, h * 0.25],
          [h * 0.34, h * 0.48],
          [h * 0.18, h * 0.76],
          [h * 0.23, h],
          [h * 0.14, h * 0.78]
        ],
        14
      );
      M2.tube(
        [[h * 0.2, h * 0.92, 0], [h * 0.42, h * 0.9, 0], [h * 0.48, h * 0.62, 0], [h * 0.34, h * 0.4, 0]],
        h * 0.032,
        5
      );
    });
  }
  function tureen(M2, x, y, z, k) {
    M2.at(
      x,
      y,
      z,
      0,
      () => {
        M2.mat("porcelain").lathe([[0, 0], [0.07, 0], [0.04, 0.035], [0.12, 0.08], [0.14, 0.13], [0.145, 0.135]], 18);
        M2.mat("cobalt").lathe([[0.146, 0.135], [0.146, 0.148]], 18);
        M2.mat("porcelain").lathe(
          [[0.143, 0.148], [0.12, 0.18], [0.05, 0.21], [0.016, 0.215], [0.022, 0.235], [0, 0.25]],
          18
        );
        for (const s2 of [-1, 1])
          M2.tube(
            [
              [s2 * 0.135, 0.125, 0],
              [s2 * 0.165, 0.134, 0],
              [s2 * 0.186, 0.113, 0],
              [s2 * 0.168, 0.09, 0],
              [s2 * 0.125, 0.082, 0]
            ],
            7e-3,
            5
          );
      },
      k
    );
  }
  function decanter(M2, h) {
    M2.mat("liquor").lathe([[0, 4e-3], [h * 0.2, 4e-3], [h * 0.25, h * 0.12], [h * 0.22, h * 0.32], [0, h * 0.32]], 11);
    M2.mat("wineglass").lathe(
      [[h * 0.22, 0], [h * 0.27, h * 0.12], [h * 0.23, h * 0.4], [h * 0.07, h * 0.62], [h * 0.09, h * 0.82]],
      11
    );
    M2.mat("crystal").ball(h * 0.09, 6, 0, h * 0.91, 0);
  }
  function bottle(M2, h) {
    M2.mat("bottle").lathe([[0.036, 0], [0.037, h * 0.6], [0.014, h * 0.75], [0.014, h]], 9);
    M2.mat("paper").lathe([[0.0376, h * 0.2], [0.0376, h * 0.46]], 9);
  }

  // src/rooms/library.js
  var windowsOf4 = [[-9.9, -8.925, 0], [-5.9, -8.925, 0], [-12.05, -2.6, Math.PI / 2], [-12.05, -6.4, Math.PI / 2]];
  var T5 = Math.PI / 2;
  var wall2 = (id, x, z, ry, w, seed) => ({
    id: "library-case-" + id,
    title: "Книжная стена",
    type: "case",
    x,
    z,
    ry,
    w,
    d: 0.4,
    h: 3.02,
    seed
  });
  var library_default = {
    zone: "library",
    eye: 1.45,
    text: "Книжные стены от пола до карниза и длинный стол под лампами. У окна сидят с одной книгой, у стола — с десятью.",
    items: [
      wall2("s1", -10.55, -0.31, Math.PI, 2.9, 11),
      wall2("s2", -7.6, -0.31, Math.PI, 2.9, 12),
      wall2("e1", -3.91, -2.35, -T5, 2.55, 13),
      wall2("e2", -3.91, -4.95, -T5, 2.55, 14),
      wall2("n", -7.9, -8.71, 0, 2.3, 15),
      wall2("w", -11.84, -4.5, T5, 2.1, 16),
      { id: "library-rug", type: "rug", x: -7.9, z: -4, w: 4.4, d: 3, h: 0.012, solid: false },
      {
        id: "library-table",
        title: "Стол для чтения",
        type: "table",
        x: -7.9,
        z: -4,
        w: 2.8,
        d: 1.15,
        h: 0.78,
        solid: false
      },
      { id: "library-table-core", x: -7.9, z: -4, w: 2.5, d: 0.75, h: 0.78 },
      ...[[-8.7, -4.75, 0], [-7.1, -4.75, 0], [-8.7, -3.25, Math.PI], [-7.1, -3.25, Math.PI]].map(([x, z, ry], i) => ({
        id: "library-chair-" + (i + 1),
        title: "Стул",
        type: "chair",
        x,
        z,
        ry,
        w: 0.46,
        d: 0.5,
        h: 0.94
      })),
      {
        id: "library-wing-w",
        title: "Кожаное кресло",
        type: "wing",
        x: -10.95,
        z: -7,
        ry: T5 - 0.25,
        w: 0.84,
        d: 0.86,
        h: 1.02
      },
      {
        id: "library-wing-e",
        title: "Кожаное кресло",
        type: "wing",
        x: -9.45,
        z: -7.55,
        ry: -T5 + 0.5,
        w: 0.84,
        d: 0.86,
        h: 1.02
      },
      { id: "library-lamp", title: "Столик с лампой", type: "lamp", x: -10.15, z: -6.35, w: 0.5, d: 0.5, h: 1.3 },
      {
        id: "library-sphere",
        title: "Армиллярная сфера",
        type: "sphere",
        x: -5.75,
        z: -7.55,
        w: 0.72,
        d: 0.72,
        h: 1.55,
        round: true
      },
      {
        id: "library-steps",
        title: "Стремянка",
        type: "steps",
        x: -10.7,
        z: -1,
        ry: Math.PI,
        w: 0.5,
        d: 0.72,
        h: 1.35
      },
      {
        id: "library-lectern",
        title: "Пюпитр с фолиантом",
        type: "lectern",
        x: -5.55,
        z: -5,
        ry: -T5,
        w: 0.6,
        d: 0.5,
        h: 1.2
      },
      {
        id: "library-chandelier",
        title: "Люстра",
        type: "chandelier",
        x: -7.9,
        z: -4,
        y: 2.05,
        w: 1.2,
        d: 1.2,
        h: 1.25,
        solid: false
      },
      { id: "library-curtains", type: "curtains", x: 0, z: 0, w: 8, d: 9, h: 2.98, solid: false }
    ],
    build: {
      case(M2, it) {
        bookWall(M2, it, it.seed);
      },
      rug: borrow("rug"),
      chair: borrow("chair", { velvetRed: "felt" }),
      wing: borrow("armchair", { velvetBlue: "leather" }),
      lamp: borrow("lamptable", { cobalt: "gold" }),
      table(M2) {
        M2.mat("woodDark");
        slab(M2, 2.8, 1.15, 0.78, 0.04);
        M2.mat("felt").box(2.44, 1e-3, 0.82, 0, 0.7805, 0, "t");
        M2.mat("woodDark").box(2.6, 0.09, 0.95, 0, 0.65, 0, "lrkf");
        for (const x of [-1.2, 1.2]) {
          M2.box(0.12, 0.05, 0.9, x, 0, 0);
          for (const z of [-0.3, 0.3])
            M2.lathe(
              [[0.045, 0.05], [0.055, 0.1], [0.035, 0.16], [0.06, 0.36], [0.035, 0.56], [0.055, 0.65]],
              12,
              x,
              0,
              z
            );
        }
        M2.box(2.3, 0.05, 0.07, 0, 0.12, 0);
        for (const x of [-0.85, 0.85])
          M2.at(x, 0.781, 0, 0, () => {
            M2.mat("gold").lathe([[0, 0], [0.09, 0], [0.085, 0.015], [0.018, 0.035], [0.013, 0.3], [0, 0.3]], 18);
            lampShade(M2, 0.27, 0.17, 0.1, 0.14);
          });
        M2.at(-0.05, 0.781, 0.18, 0.08, () => openBook(M2, 0.52, 0.36));
        M2.at(0.35, 0.781, -0.24, 0.5, () => {
          book(M2, "book1", 0.27, 0.045, 0.2);
          M2.at(0.01, 0.045, 0, -0.3, () => book(M2, "book3", 0.25, 0.035, 0.18));
          M2.at(0, 0.08, 0, 0.15, () => book(M2, "book5", 0.22, 0.03, 0.16));
        });
        M2.at(-0.45, 0.781, -0.25, -0.35, () => openBook(M2, 0.36, 0.25));
        M2.mat("paper").at(1.05, 0.781, 0.28, 0.3, () => M2.box(0.21, 2e-3, 0.3));
        M2.mat("gold").tube([[1.1, 0.786, 0.2], [1.12, 0.787, 0.28], [1.14, 0.786, 0.36]], 4e-3, 5);
      },
      lectern(M2) {
        M2.mat("woodDark").lathe(
          [[0, 0], [0.2, 0], [0.19, 0.03], [0.05, 0.08], [0.035, 0.3], [0.05, 0.55], [0.03, 0.85], [0.045, 1]],
          16
        );
        M2.at(
          0,
          1.02,
          0,
          0,
          () => M2.tilt(0, 0.42, () => {
            M2.box(0.6, 0.025, 0.44);
            M2.box(0.6, 0.03, 0.02, 0, 0.025, 0.21);
            M2.at(0, 0.026, -0.01, 0, () => openBook(M2, 0.52, 0.36, true));
          })
        );
      },
      // Кольца на постаменте; внутренняя часть вращается по нажатию.
      sphere(M2, it) {
        const cy = 1.13, R3 = 0.34, ring2 = (r, n2 = 36) => Array.from({ length: n2 }, (_, i) => {
          const a = i / n2 * 2 * Math.PI;
          return [Math.cos(a) * r, Math.sin(a) * r, 0];
        }), flat3 = (r, n2 = 36) => ring2(r, n2).map((p) => [p[0], 0, p[1]]);
        M2.mat("woodDark").lathe(
          [
            [0, 0],
            [0.24, 0],
            [0.235, 0.03],
            [0.06, 0.09],
            [0.04, 0.3],
            [0.06, 0.45],
            [0.035, 0.6],
            [0.06, 0.72],
            [0, 0.73]
          ],
          18
        );
        M2.mat("gold").lathe([[0.02, 0.72], [0.012, 0.78], [0, 0.78]], 10);
        M2.at(0, cy, 0, 0, () => {
          M2.tube(flat3(R3 + 0.025), 0.011, 6, true);
          M2.tube(ring2(R3 + 5e-3), 8e-3, 6, true);
          for (const a of [0.5, 2.6, 4.7])
            M2.tube(
              [
                [Math.cos(a) * (R3 + 0.02), 0, Math.sin(a) * (R3 + 0.02)],
                [Math.cos(a) * 0.22, -0.26, Math.sin(a) * 0.22],
                [0, -0.36, 0]
              ],
              8e-3,
              6
            );
        });
        part(
          M2,
          {
            id: "library-sphere",
            zone: "library",
            kind: "spin",
            pivot: [it.x, cy, it.z],
            axis: [Math.sin(0.41), Math.cos(0.41), 0],
            title: "Повернуть небесную сферу"
          },
          () => M2.at(
            0,
            cy,
            0,
            0,
            () => M2.tilt(2, -0.41, () => {
              M2.mat("gold");
              for (const a of [0, 1.05, 2.09]) M2.at(0, 0, 0, a, () => M2.tube(ring2(R3 - 0.03), 5e-3, 5, true));
              M2.tube(flat3(R3 - 0.03), 7e-3, 5, true);
              for (const s2 of [-1, 1]) M2.at(0, s2 * 0.125, 0, 0, () => M2.tube(flat3(0.284), 5e-3, 5, true));
              M2.tilt(0, 0.41, () => M2.tube(flat3(R3 - 0.022), 0.012, 5, true));
              M2.tube([[0, -R3, 0], [0, 0, 0], [0, R3, 0]], 5e-3, 6);
              M2.mat("globe").ball(0.062, 18);
            })
          )
        );
      },
      steps(M2) {
        M2.mat("wood");
        for (let i = 0; i < 4; i++) M2.box(0.46, 0.03, 0.17, 0, 0.24 + i * 0.24, 0.24 - i * 0.16);
        for (const s2 of [-1, 1]) {
          M2.tube(
            [[s2 * 0.24, 0, 0.36], [s2 * 0.24, 0.5, 0.08], [s2 * 0.24, 1.32, -0.36]].map((p) => p),
            0.018,
            7
          );
          M2.tube([[s2 * 0.24, 0, -0.34], [s2 * 0.24, 0.6, -0.335], [s2 * 0.24, 1.32, -0.33]], 0.016, 7);
        }
        M2.tube([[-0.24, 1.32, -0.33], [0, 1.32, -0.33], [0.24, 1.32, -0.33]], 0.014, 7);
      },
      curtains(M2) {
        for (const [x, z, ry] of windowsOf4)
          M2.at(x, 0, z, ry, () => recolor(M2, { curtain: "clothC" }, () => curtains(M2, 1.3, 2.94, 0.19)));
      },
      chandelier(M2) {
        M2.at(0, 1.25, 0, 0, () => chandelier(M2, 0.55, 8, 0.6));
      }
    },
    lamps: [
      { id: "library-chandelier", pos: [-7.9, 2.72, -4], color: [1, 0.76, 0.48], power: 6, r: 0.44 },
      ...[-8.75, -7.05].map((x, i) => ({
        id: "library-lamp-" + i,
        pos: [x, 1.14, -4],
        color: [1, 0.7, 0.4],
        power: 1.1,
        r: 0.06
      })),
      { id: "library-reading", pos: [-10.15, 1.12, -6.35], color: [1, 0.7, 0.4], power: 1.3, r: 0.07 }
    ],
    views: [
      { id: "library", title: "Библиотека", at: [-4.9, -1.35], look: [-9.6, 1.15, -5.6], sees: "library-table" },
      {
        id: "library-window",
        title: "Чтение у окна",
        at: [-8, -5.9],
        look: [-11, 1, -7.2],
        sees: "library-wing-w"
      },
      {
        id: "library-sphere",
        title: "Армиллярная сфера",
        at: [-6.6, -6.3],
        look: [-5.5, 1.2, -7.8],
        sees: "library-sphere"
      }
    ],
    loci: [
      { id: "library-1", title: "Раскрытая книга на столе", at: [-7.9, 1.3, -3.85], view: "library" },
      { id: "library-2", title: "Стремянка у книжной стены", at: [-10.6, 1.75, -1.15], view: "library" },
      { id: "library-3", title: "Кожаное кресло у окна", at: [-10.8, 1.3, -6.95], view: "library-window" },
      { id: "library-4", title: "Армиллярная сфера", at: [-5.75, 1.78, -7.5], view: "library-sphere" }
    ]
  };
  var pageY = (u) => 8e-3 + 0.028 * Math.sin(Math.PI * Math.min(1, u * 1.05 + 0.04)) * (1 - 0.35 * u);
  function openBook(M2, w, d, text = false) {
    M2.mat("book1").box(w + 0.02, 6e-3, d + 0.02);
    M2.mat(text ? "folio" : "paper");
    for (const s2 of [-1, 1]) {
      const B3 = M2.batch(), k = B3.uv.length;
      M2.surface(
        (a, t) => {
          const u = s2 > 0 ? a : 1 - a;
          return [s2 * u * w / 2, pageY(u), d / 2 - t * d];
        },
        text ? 16 : 8,
        text ? 4 : 2
      );
      if (text) for (let i = k; i < B3.uv.length; i += 2) B3.uv[i] = s2 > 0 ? 0.5 + B3.uv[i] * 0.5 : B3.uv[i] * 0.5;
    }
    if (text) return;
    M2.mat("soot");
    for (const s2 of [-1, 1])
      for (let i = 0; i < 9; i++)
        M2.box(w * 0.34, 6e-4, 4e-3, s2 * w * 0.27, 0.0345 - Math.abs(0), -d * 0.38 + i * d * 0.09, "t", 1);
  }

  // src/rooms/dressing.js
  var T6 = Math.PI / 2;
  var UP2 = 3.6;
  var IV = "bedPaint";
  var windowsOf5 = [[-9.9, -8.925, 0], [-5.9, -8.925, 0], [-12.05, -2.6, T6], [-12.05, -6.4, T6]];
  function frame(M2, { w, h, d }, n2) {
    const t = 0.04, bw = (w - t * (n2 + 1)) / n2;
    M2.mat(IV).box(w - 0.04, 0.09, d - 0.05, 0, 0, -0.01, "lrf");
    M2.box(w, 0.03, d - 0.02, 0, 0.09, -0.01);
    M2.box(w, h - 0.24, 0.012, 0, 0.12, -d / 2 + 6e-3, "f");
    for (let i = 0; i <= n2; i++) M2.box(t, h - 0.24, d, -w / 2 + t / 2 + i * (bw + t), 0.12, 0, "lrf");
    M2.box(w, 0.03, d - 0.02, 0, h - 0.15, -0.01, "bf");
    M2.molding(
      [[0, 0], [0.012, 0], [0.012, 0.03], [0.055, 0.08], [0.055, 0.12], [0, 0.12]],
      [[-w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2]],
      h - 0.12,
      false,
      0.8
    );
    M2.box(w, 2e-3, d, 0, h - 2e-3, 0, "t");
    return Array.from({ length: n2 }, (_, i) => [-w / 2 + t + i * (bw + t), bw]);
  }
  function hang(M2, x0, w, y, len2, seed) {
    const r = seeded(seed);
    M2.mat("gold").tube([[x0, y, 0], [x0 + w / 2, y, 0], [x0 + w, y, 0]], 0.012, 7);
    for (let x = x0 + 0.07; x < x0 + w - 0.05; ) {
      const th = 0.04 + r() * 0.03, L = len2 * (0.72 + 0.28 * r()), W4 = 0.4 + 0.05 * r();
      M2.mat("gold").tube([[x, y + 0.012, 0], [x, y - 0.03, 0], [x, y - 0.06, 0]], 3e-3, 4);
      M2.mat("cloth" + "ABCDE"[Math.floor(r() * 5)]);
      const f = r() * 6;
      M2.surface(
        (s2, t) => {
          const a = s2 * 2 * Math.PI, top2 = Math.min(1, (1 - t) / 0.12), k = t > 0.88 ? Math.sqrt(Math.max(0, top2)) : 1, e = 1 + 0.12 * (1 - t);
          return [
            x + Math.sin(a) * th / 2 * (0.6 + 0.4 * k) * (1 + 0.25 * Math.sin(t * 5 + f)),
            y - 0.05 - L * (1 - t),
            Math.cos(a) * W4 / 2 * k * e + 0.012 * Math.sin(t * 9 + f)
          ];
        },
        10,
        6,
        0.9,
        L
      );
      x += th + 0.012 + r() * 0.02;
    }
  }
  function fold(M2, x, y, z, w, n2, seed) {
    const r = seeded(seed);
    for (let i = 0; i < n2; i++)
      soft(
        M2.mat("cloth" + "ABCDE"[Math.floor(r() * 5)]),
        w * (0.94 + 0.06 * r()),
        0.045,
        0.3,
        0.018,
        x,
        y + i * 0.046,
        z
      );
  }
  function shoes(M2, x, y, z, m) {
    for (const s2 of [-1, 1])
      M2.at(x + s2 * 0.052, y, z, 0, () => {
        M2.mat(m);
        M2.surface(
          (a, t) => {
            const q = a * 2 * Math.PI, u = 0.036 * (1 - 0.35 * Math.abs(t - 0.35)), h = 0.03 + 0.045 * (t < 0.42 ? 1 : Math.max(0.25, 1 - (t - 0.42) * 1.7));
            return [Math.cos(q) * u * (t > 0.96 ? 0.4 : 1), h / 2 + Math.sin(q) * h / 2, -0.125 + t * 0.25];
          },
          7,
          5
        );
      });
  }
  function hatbox(M2, x, y, z, r, h, m) {
    M2.mat(m).lathe([[0, 0], [r, 0], [r, h * 0.72]], 20, x, y, z);
    M2.mat("bedRose").lathe([[r + 6e-3, h * 0.72], [r + 6e-3, h], [0, h]], 20, x, y, z);
  }
  var dressing_default = {
    zone: "dressing",
    eye: 1.45,
    text: "Открытые шкафы по двум стенам, посередине комод-остров с перчатками и духами. Большое зеркало стоит между западными окнами.",
    items: [
      {
        id: "dressing-ward-1",
        title: "Платья",
        type: "gowns",
        x: -10.5,
        z: -0.42,
        ry: Math.PI,
        w: 2.9,
        d: 0.62,
        h: 2.75,
        seed: 21
      },
      {
        id: "dressing-ward-2",
        title: "Костюмы",
        type: "suits",
        x: -7.55,
        z: -0.42,
        ry: Math.PI,
        w: 2.9,
        d: 0.62,
        h: 2.75,
        seed: 22
      },
      {
        id: "dressing-shoes",
        title: "Обувь и шляпы",
        type: "shoewall",
        x: -3.92,
        z: -2.25,
        ry: -T6,
        w: 2.6,
        d: 0.42,
        h: 2.75
      },
      {
        id: "dressing-linen",
        title: "Полки с бельём",
        type: "linenwall",
        x: -3.92,
        z: -4.68,
        ry: -T6,
        w: 2,
        d: 0.42,
        h: 2.75
      },
      { id: "dressing-rug", type: "rug", x: -7.9, z: -4.3, w: 4.6, d: 3.1, h: 0.012, solid: false },
      { id: "dressing-island", title: "Комод-остров", type: "island", x: -7.7, z: -4.3, w: 1.9, d: 0.95, h: 0.92 },
      {
        id: "dressing-mirror",
        title: "Большое зеркало",
        type: "mirror",
        x: -11.93,
        z: -4.5,
        ry: T6,
        w: 1.3,
        d: 0.2,
        h: 2.3
      },
      { id: "dressing-pouf", title: "Пуф", type: "pouf", x: -10.4, z: -4.5, w: 0.8, d: 0.8, h: 0.46, round: true },
      {
        id: "dressing-form",
        title: "Портновский манекен",
        type: "form",
        x: -10.95,
        z: -7.65,
        ry: 0.9,
        w: 0.5,
        d: 0.5,
        h: 1.6,
        round: true
      },
      { id: "dressing-settee", title: "Канапе", type: "settee", x: -7.9, z: -8.2, w: 1.7, d: 0.7, h: 0.73 },
      { id: "dressing-art", title: "Марина", type: "art", x: -7.9, z: -8.89, y: 1.25, w: 1.3, d: 0.07, h: 0.95 },
      {
        id: "dressing-chandelier",
        title: "Люстра",
        type: "chandelier",
        x: -7.7,
        z: -4.3,
        y: 2.05,
        w: 1,
        d: 1,
        h: 1.25,
        solid: false
      },
      { id: "dressing-curtains", type: "curtains", x: 0, z: 0, w: 8, d: 9, h: 2.98, solid: false }
    ],
    build: {
      gowns(M2, it) {
        const b2 = frame(M2, it, 3);
        b2.forEach(([x, w], i) => {
          hang(M2, x, w, 2.3, 1.62, it.seed + i * 7);
          M2.mat(IV).box(w, 0.02, 0.56, x + w / 2, 2.38, -0.01, "tbf");
          shoes(M2, x + w * 0.3, 0.12, 0.08, "clothB");
          shoes(M2, x + w * 0.7, 0.12, 0.08, "clothE");
        });
      },
      suits(M2, it) {
        const b2 = frame(M2, it, 3);
        b2.forEach(([x, w], i) => {
          if (i === 1) {
            for (let k = 0; k < 4; k++)
              front(M2, IV, x + w / 2, 0.14 + k * 0.22, it.d / 2 - 0.03, w - 0.02, 0.2, [-0.2, 0.2]);
            M2.mat(IV).box(w, 0.025, 0.56, x + w / 2, 1.03, -0.01, "tbf");
            for (const [y, n2] of [[1.06, 4], [1.5, 5], [1.94, 3]]) {
              M2.mat(IV).box(w, 0.022, 0.52, x + w / 2, y - 0.022, -0.02, "tbf");
              fold(M2, x + w * 0.27, y, 0.05, 0.34, n2, y * 100 | 0);
              fold(M2, x + w * 0.73, y, 0.05, 0.34, n2 - 1, y * 77 | 0);
            }
          } else {
            hang(M2, x, w, 2.3, 0.92, it.seed + i * 5);
            hang(M2, x, w, 1.22, 0.92, it.seed + i * 9 + 1);
          }
          M2.mat(IV).box(w, 0.02, 0.56, x + w / 2, 2.38, -0.01, "tbf");
        });
      },
      shoewall(M2, it) {
        const b2 = frame(M2, it, 3), c = ["clothA", "clothB", "leather", "ebony", "clothC", "clothE"];
        b2.forEach(([x, w], i) => {
          for (let k = 0; k < 7; k++) {
            const y = 0.13 + k * 0.24;
            if (k) M2.mat(IV).box(w, 0.02, 0.38, x + w / 2, y - 0.02, 0, "tbf");
            for (let q = 0; q < 3; q++) shoes(M2, x + w * (0.2 + 0.3 * q), y, 0.02, c[(i * 2 + k + q * 3) % 6]);
          }
          M2.mat(IV).box(w, 0.02, 0.38, x + w / 2, 1.81, 0, "tbf");
          hatbox(M2, x + w * 0.3, 1.83, 0, 0.16, 0.2, i % 2 ? "bedSmoke" : "clothE");
          hatbox(M2, x + w * 0.3, 2.03, 0, 0.13, 0.16, "bedQuilt");
          hatbox(M2, x + w * 0.76, 1.83, 0.02, 0.13, 0.26, i % 2 ? "clothC" : "bedSmoke");
        });
      },
      linenwall(M2, it) {
        const b2 = frame(M2, it, 2);
        b2.forEach(([x, w], i) => {
          for (let k = 0; k < 3; k++) front(M2, IV, x + w / 2, 0.14 + k * 0.26, it.d / 2 - 0.03, w - 0.02, 0.24, [0]);
          for (let k = 0; k < 5; k++) {
            const y = 0.95 + k * 0.32;
            M2.mat(IV).box(w, 0.022, 0.38, x + w / 2, y - 0.022, 0, "tbf");
            if ((i + k) % 4 === 3) hatbox(M2, x + w / 2, y, 0, 0.14, 0.22, "bedSmoke");
            else {
              fold(M2, x + w * 0.27, y, 0.02, 0.34, 2 + (i * 3 + k) % 4, i * 10 + k);
              fold(M2, x + w * 0.73, y, 0.02, 0.34, 2 + (i + k * 3) % 4, i * 13 + k + 5);
            }
          }
        });
      },
      rug(M2, it) {
        const k = M2.mat("rugBedroom").batch(), a = k.uv.length;
        M2.box(it.w, 0.012, it.d, 0, 0, 0, "lrtkf");
        for (let i = a; i < k.uv.length; i += 2) {
          k.uv[i] /= it.w;
          k.uv[i + 1] /= it.d;
        }
      },
      island(M2, it) {
        const { w, d } = it;
        M2.mat(IV).box(w - 0.08, 0.09, d - 0.08, 0, 0, 0, "lrkf");
        M2.box(w - 0.02, 0.79, d - 0.02, 0, 0.09, 0, "lrkf");
        M2.mat("marble");
        slab(M2, w + 0.04, d + 0.04, 0.92, 0.04);
        for (const s2 of [0, Math.PI])
          M2.at(0, 0, 0, s2, () => {
            for (const x of [-0.62, 0, 0.62])
              for (let k = 0; k < 3; k++) front(M2, IV, x, 0.12 + k * 0.25, d / 2 - 0.01, 0.6, 0.23, [-0.13, 0.13]);
          });
        M2.at(-0.5, 0.92, 0.05, 0.1, () => {
          M2.mat("gold").box(0.44, 0.012, 0.28);
          for (const [x, z, m, h] of [
            [-0.14, 0, "crystal", 0.12],
            [-0.05, 0.06, "porcelain", 0.09],
            [0.04, -0.04, "crystal", 0.15],
            [0.14, 0.03, "cobalt", 0.1]
          ]) {
            M2.mat(m).lathe([[0, 0], [0.03, 0], [0.033, h * 0.6], [0.012, h * 0.72], [0.012, h * 0.8]], 12, x, 0.012, z);
            M2.mat("gold").ball(0.014, 9, x, 0.012 + h * 0.86, z);
          }
        });
        M2.at(0.35, 0.92, 0, -0.2, () => {
          for (const s2 of [-1, 1]) soft(M2.mat("leather"), 0.09, 0.02, 0.25, 8e-3, s2 * 0.055, 0, 0);
          hatbox(M2, 0.35, 0, -0.05, 0.12, 0.13, "bedSmoke");
        });
      },
      mirror(M2) {
        M2.mat("woodDark").box(1.3, 0.08, 0.2);
        M2.at(0, 1.2, 0, 0, () => framed(M2, 1.1, 2.02, "mirror", "gold", 0.1));
        M2.mat("woodDark").box(1.3, 2.2, 0.02, 0, 0.08, -0.012, "lrtk");
      },
      pouf(M2) {
        M2.mat("bedRose").lathe(
          [[0, 0.05], [0.37, 0.05], [0.4, 0.09], [0.4, 0.36], [0.36, 0.43], [0.2, 0.46], [0, 0.45]],
          28
        );
        M2.mat("gold").lathe([[0.36, 0], [0.38, 0.05]], 28);
        M2.ball(0.018, 9, 0, 0.455, 0);
      },
      form(M2) {
        M2.mat("woodDark");
        for (let i = 0; i < 3; i++)
          M2.at(
            0,
            0,
            0,
            i * 2.094,
            () => M2.tube([[0, 0.2, 0.02], [0, 0.1, 0.12], [0, 0.015, 0.24]], 0.014, 7)
          );
        M2.cyl(0.016, 0.016, 0.75, 9, 0, 0.18, 0);
        M2.mat("clothC");
        M2.surface(
          (s2, t) => {
            const a = s2 * 2 * Math.PI, w = [0.15, 0.175, 0.13, 0.115, 0.15, 0.17, 0.165, 0.075, 0.052], u = t * 8, i = Math.max(0, Math.min(7, Math.floor(u))), f = u - i, k = f * f * (3 - 2 * f), r = w[i] * (1 - k) + w[i + 1] * k;
            return [Math.cos(a) * r, 0.82 + t * 0.68, Math.sin(a) * -r * (0.68 + 0.1 * Math.sin(t * 9))];
          },
          26,
          20
        );
        M2.mat("woodDark").lathe([[0.055, 1.5], [0.05, 1.515], [0.015, 1.54], [0.02, 1.57], [0, 1.6]], 14);
        M2.mat("bedRose").tube(
          Array.from({ length: 13 }, (_, i) => {
            const a = -0.4 + i / 12 * 3.9;
            return [Math.cos(a) * 0.17, 1.33 - 4e-3 * i, Math.sin(a) * 0.125];
          }),
          0.012,
          6
        );
      },
      settee(M2, it) {
        recolor(M2, { velvetBlue: "bedRose" }, () => landing_default.build.settee(M2, it));
      },
      art(M2, it) {
        M2.at(0, it.h / 2, -0.03, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, "artSea"));
      },
      chandelier(M2) {
        M2.at(0, 1.25, 0, 0, () => chandelier(M2, 0.45, 6, 0.6));
      },
      curtains(M2) {
        for (const [x, z, ry] of windowsOf5) M2.at(x, 0, z, ry, () => curtains(M2, 1.3, 2.94, 0.19, "bedSilk"));
      }
    },
    lamps: [{ id: "dressing-chandelier", pos: [-7.7, UP2 + 2.72, -4.3], color: [1, 0.78, 0.52], power: 6.5, r: 0.38 }],
    views: [
      { id: "dressing", title: "Гардеробная", at: [-4.75, -6.3], look: [-9.4, UP2 + 1.1, -2.6], sees: "dressing-island" },
      {
        id: "dressing-mirror",
        title: "Перед зеркалом",
        at: [-9.55, -5.35],
        look: [-12, UP2 + 1.25, -4.4],
        sees: "dressing-mirror"
      }
    ],
    loci: [
      { id: "dressing-1", title: "Комод с духами", at: [-7.7, UP2 + 1.45, -4.3], view: "dressing" },
      { id: "dressing-2", title: "Шкаф с костюмами", at: [-7.6, UP2 + 1.75, -0.95], view: "dressing" },
      { id: "dressing-3", title: "Портновский манекен", at: [-10.9, UP2 + 1.95, -7.5], view: "dressing" },
      { id: "dressing-4", title: "Большое зеркало", at: [-11.6, UP2 + 1.45, -4.5], view: "dressing-mirror" }
    ]
  };

  // src/rooms/study.js
  var T7 = Math.PI / 2;
  var UP3 = 3.6;
  var windowsOf6 = [[9.9, 8.925, Math.PI], [5.9, 8.925, Math.PI], [12.05, 1.9, -T7], [12.05, 7.1, -T7]];
  function keyCap(M2, x, y, z, R3, col, row) {
    const b2 = M2.mat("typeKeys").batch(), n2 = [0, 1, 0], cu = (col + 0.5) / 10, cv = 1 - (row + 0.5) / 4, c = M2.v(b2, [x, y, z], n2, cu, cv), ring2 = [];
    for (let k = 0; k <= 12; k++) {
      const a = k / 12 * 2 * Math.PI;
      ring2.push(
        M2.v(
          b2,
          [x + Math.cos(a) * R3, y, z - Math.sin(a) * R3],
          n2,
          cu + Math.cos(a) * 0.48 / 10,
          cv + Math.sin(a) * 0.48 / 4
        )
      );
    }
    for (let k = 0; k < 12; k++) b2.idx.push(c, ring2[k], ring2[k + 1]);
  }
  var study_default = {
    zone: "study",
    eye: 1.4,
    text: "Стол стоит лицом к двери, за спиной хозяина — старая карта. У южных окон чертят и печатают на машинке, у восточного играют в шахматы, а винтовая лестница ведёт на чердак.",
    items: [
      { id: "study-case-1", title: "Книжный шкаф", type: "case", x: 6.75, z: 0.31, w: 2.7, d: 0.4, h: 2.9, seed: 31 },
      { id: "study-case-2", title: "Книжный шкаф", type: "case", x: 9.5, z: 0.31, w: 2.7, d: 0.4, h: 2.9, seed: 32 },
      { id: "study-rug", type: "rug", x: 8.3, z: 4.5, w: 4.4, d: 3.2, h: 0.012, solid: false },
      { id: "study-desk", title: "Письменный стол", type: "desk", x: 8.7, z: 4.5, ry: T7, w: 1.9, d: 0.95, h: 0.78 },
      { id: "study-seat", title: "Рабочее кресло", type: "seat", x: 9.75, z: 4.5, ry: -T7, w: 0.84, d: 0.86, h: 1.02 },
      ...[3.75, 5.25].map((z, i) => ({
        id: "study-guest-" + i,
        title: "Стул посетителя",
        type: "chair",
        x: 7.55,
        z,
        ry: T7,
        w: 0.46,
        d: 0.5,
        h: 0.94
      })),
      {
        id: "study-map",
        title: "Карта полушария",
        type: "map",
        x: 12.01,
        z: 4.5,
        y: 1.15,
        ry: -T7,
        w: 2,
        d: 0.07,
        h: 1.35
      },
      { id: "study-sofa", title: "Кожаный диван", type: "sofa", x: 4.32, z: 7.2, ry: T7, w: 2.2, d: 0.95, h: 0.86 },
      { id: "study-lamp", title: "Лампа", type: "lamp", x: 4.12, z: 8.6, w: 0.5, d: 0.5, h: 1.3 },
      { id: "study-chess", title: "Шахматный столик", type: "chess", x: 10.75, z: 2, w: 0.62, d: 0.62, h: 0.72 },
      { id: "study-chess-n", title: "Стул", type: "chair", x: 10.75, z: 1.28, w: 0.46, d: 0.5, h: 0.94 },
      { id: "study-chess-s", title: "Стул", type: "chair", x: 10.75, z: 2.72, ry: Math.PI, w: 0.46, d: 0.5, h: 0.94 },
      {
        id: "study-draft",
        title: "Чертёжный стол",
        type: "draft",
        x: 9.9,
        z: 7.75,
        ry: Math.PI,
        w: 1.4,
        d: 0.8,
        h: 1.12
      },
      {
        id: "study-typist",
        title: "Столик с машинкой",
        type: "typewriter",
        x: 7.9,
        z: 8.55,
        ry: Math.PI,
        w: 1,
        d: 0.55,
        h: 0.95
      },
      { id: "study-typist-chair", title: "Стул", type: "chair", x: 7.9, z: 7.95, ry: 0, w: 0.46, d: 0.5, h: 0.94 },
      {
        id: "study-chandelier",
        title: "Люстра",
        type: "chandelier",
        x: 8.3,
        z: 4.5,
        y: 2.05,
        w: 1,
        d: 1,
        h: 1.25,
        solid: false
      },
      { id: "study-curtains", type: "curtains", x: 0, z: 0, w: 8, d: 9, h: 2.98, solid: false },
      { id: "study-dado", type: "panels", x: 0, z: 0, w: 8, d: 9, h: 0.9, solid: false }
    ],
    build: {
      case(M2, it) {
        bookWall(M2, it, it.seed, "woodDark");
      },
      chair: borrow("chair", { velvetRed: "leather" }),
      seat: borrow("armchair", { velvetBlue: "leather" }),
      sofa: borrow("sofa", { linen: "leather", velvetBlue: "clothD", velvetRed: "clothC" }),
      lamp: borrow("lamptable", { cobalt: "leather" }),
      rug(M2, it) {
        const k = M2.mat("rugDining").batch(), a = k.uv.length;
        M2.box(it.w, 0.012, it.d, 0, 0, 0, "lrtkf");
        for (let i = a; i < k.uv.length; i += 2) {
          k.uv[i] /= it.w;
          k.uv[i + 1] /= it.d;
        }
      },
      // Тумбовый стол; лицо хозяина — со стороны +z.
      desk(M2, it) {
        const { w, d } = it;
        M2.mat("woodDark");
        slab(M2, w, d, 0.78, 0.04);
        M2.mat("felt").box(w - 0.3, 1e-3, d - 0.3, 0, 0.7805, 0, "t");
        for (const s2 of [-1, 1]) {
          M2.mat("wood").box(0.5, 0.67, d - 0.12, s2 * (w / 2 - 0.29), 0.07, 0, "lrkf");
          M2.mat("woodDark").box(0.54, 0.07, d - 0.08, s2 * (w / 2 - 0.29));
          for (let k = 0; k < 3; k++) {
            M2.mat("woodDark").box(0.44, 0.19, 0.012, s2 * (w / 2 - 0.29), 0.1 + k * 0.21, d / 2 - 0.054, "lrtbf", 1);
            M2.mat("gold").ball(0.014, 8, s2 * (w / 2 - 0.29), 0.195 + k * 0.21, d / 2 - 0.036);
          }
        }
        M2.mat("wood").box(w - 1.1, 0.5, 0.02, 0, 0.2, -d / 2 + 0.12, "kf");
        M2.box(w - 1.1, 0.09, 0.02, 0, 0.65, d / 2 - 0.07, "f");
        M2.at(-0.62, 0.781, -0.2, 0, () => {
          M2.mat("gold").lathe([[0, 0], [0.1, 0], [0.095, 0.015], [0.018, 0.035], [0.013, 0.32], [0, 0.32]], 18);
          lampShade(M2, 0.29, 0.18, 0.11, 0.15);
        });
        M2.at(0.02, 0.782, 0.14, 0.05, () => {
          M2.mat("paper").box(0.32, 4e-3, 0.23);
          M2.at(0.03, 4e-3, 0.01, 0.12, () => M2.box(0.21, 2e-3, 0.29));
        });
        M2.at(0.6, 0.782, -0.18, 0.3, () => {
          book(M2, "book3", 0.28, 0.05, 0.2);
          M2.at(0, 0.05, 0, -0.2, () => book(M2, "book1", 0.26, 0.04, 0.19));
        });
        M2.at(0.36, 0.782, 0.2, -0.2, () => openBook(M2, 0.34, 0.24));
        M2.mat("ebony").lathe([[0, 0], [0.035, 0], [0.035, 0.035], [0.012, 0.045], [0, 0.04]], 14, -0.22, 0.782, -0.24);
        M2.mat("gold").tube([[-0.22, 0.82, -0.24], [-0.2, 0.9, -0.23], [-0.17, 0.99, -0.21]], 3e-3, 5);
      },
      map(M2, it) {
        M2.at(0, it.h / 2, -0.03, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, "globe", "woodDark"));
      },
      chess(M2) {
        M2.mat("woodDark").lathe(
          [[0, 0], [0.22, 0], [0.2, 0.03], [0.05, 0.08], [0.035, 0.3], [0.06, 0.5], [0.04, 0.66]],
          14
        );
        slab(M2, 0.62, 0.62, 0.72, 0.035);
        const c = 0.058, at = (f, r) => [(f - 3.5) * c, (r - 3.5) * c];
        for (const p of [0, 1]) {
          M2.mat(p ? "oak" : "ebony");
          for (let f = 0; f < 8; f++)
            for (let r = 0; r < 8; r++)
              if ((f + r & 1) !== p) M2.box(c, 1e-3, c, at(f, r)[0], 0.7205, at(f, r)[1], "t", 1);
        }
      },
      draft(M2) {
        M2.mat("oak");
        for (const s2 of [-1, 1]) {
          M2.box(0.05, 0.05, 0.7, s2 * 0.6, 0, 0);
          M2.box(0.05, 0.86, 0.05, s2 * 0.6, 0.05, 0);
        }
        M2.box(1.2, 0.05, 0.03, 0, 0.3, 0);
        M2.at(
          0,
          0.9,
          0,
          0,
          () => M2.tilt(0, 0.42, () => {
            M2.box(1.4, 0.03, 0.82);
            M2.mat("paper").box(1, 2e-3, 0.64, 0.02, 0.03, -0.02, "t");
            M2.mat("clothA");
            const L = (a, b2, c, d) => M2.box(Math.max(3e-3, c - a), 8e-4, Math.max(3e-3, d - b2), (a + c) / 2, 0.0325, (b2 + d) / 2, "t", 1);
            for (const [a, b2, c, d] of [
              [-0.36, 0.1, 0.36, 0.1],
              [-0.36, -0.12, 0.36, -0.12],
              [-0.36, -0.12, -0.36, 0.1],
              [0.36, -0.12, 0.36, 0.1],
              [-0.11, -0.12, -0.11, 0.1],
              [0.11, -0.12, 0.11, 0.1],
              [-0.4, -0.12, 0.4, -0.12],
              [-0.12, 0.13, 0.12, 0.13]
            ])
              L(a, b2, c, d);
            for (const s2 of [-1, 1])
              for (let i = 0; i < 6; i++)
                M2.at(
                  s2 * (0.4 - (i + 0.5) * 0.4 / 6),
                  0,
                  -0.12 - (i + 0.5) * 0.1 / 6,
                  s2 * 0.245,
                  () => M2.box(0.07, 8e-4, 3e-3, 0, 0.0325, 0, "t", 1)
                );
            M2.mat("wood").box(1.05, 6e-3, 0.05, 0, 0.033, 0.24);
            M2.box(0.05, 7e-3, 0.5, -0.5, 0.034, 0.02);
            M2.mat("oak").box(1.3, 0.025, 0.02, 0, 0.03, 0.4);
          })
        );
      },
      typewriter(M2) {
        M2.mat("oak");
        slab(M2, 1, 0.55, 0.7, 0.03);
        for (const x of [-0.44, 0.44])
          for (const z of [-0.2, 0.2])
            M2.lathe([[0.012, 0], [0.018, 0.04], [0.025, 0.67]], 8, x, 0, z);
        M2.box(0.9, 0.08, 0.46, 0, 0.59, 0, "lrkf");
        M2.at(0, 0.7, 0, 0, () => {
          soft(M2.mat("ebony"), 0.32, 0.05, 0.32, 0.015, 0, 0, 0);
          soft(M2, 0.3, 0.1, 0.17, 0.02, 0, 0.04, -0.07);
          for (let r = 0; r < 4; r++)
            for (let i = 0; i < 10; i++) {
              const x = -0.126 + i * 0.027 + r * 4e-3, z = 0.135 - r * 0.032, y = 0.052 + r * 0.013;
              M2.mat("gold").cyl(95e-4, 95e-4, 4e-3, 8, x, y, z);
              keyCap(M2, x, y + 5e-3, z, 82e-4, i, r);
            }
          M2.mat("gold").box(0.13, 8e-3, 0.016, 0, 0.05, 0.158);
          M2.mat("ebony").tube([[-0.19, 0.165, -0.08], [0, 0.165, -0.08], [0.19, 0.165, -0.08]], 0.022, 12);
          for (const s2 of [-1, 1]) M2.ball(0.024, 10, s2 * 0.2, 0.165, -0.08);
          M2.mat("gold").tube([[-0.18, 0.18, -0.06], [-0.22, 0.2, -0.02], [-0.23, 0.2, 0.03]], 4e-3, 5);
        });
        M2.at(-0.37, 0.7, -0.07, 0, () => {
          M2.mat("gold").lathe([[0, 0], [0.07, 0], [0.066, 0.012], [0.012, 0.028], [9e-3, 0.26], [0, 0.26]], 14);
          lampShade(M2, 0.24, 0.12, 0.07, 0.12);
        });
        M2.at(0.36, 0.7, 0.02, 0.1, () => {
          M2.mat("paper").box(0.21, 0.035, 0.29);
        });
      },
      telescope(M2) {
        M2.mat("woodDark");
        for (let i = 0; i < 3; i++)
          M2.at(
            0,
            0,
            0,
            i * 2.094 + 0.5,
            () => M2.tube(
              [[0, 1.12, 0.03], [0, 0.6, 0.19], [0, 0, 0.38]],
              [0.017, 0.016, 0.012],
              7
            )
          );
        M2.mat("gold").lathe([[0, 1.1], [0.05, 1.1], [0.05, 1.15], [0.02, 1.17], [0.02, 1.24], [0, 1.24]], 14);
        M2.at(
          0,
          1.28,
          0,
          0,
          () => M2.tilt(0, T7 - 0.42, () => {
            M2.mat("woodDark").lathe([[0.046, -0.32], [0.046, 0.22]], 18);
            M2.mat("gold").lathe(
              [
                [0, -0.52],
                [0.018, -0.52],
                [0.018, -0.46],
                [0.028, -0.46],
                [0.028, -0.33],
                [0.049, -0.33],
                [0.049, -0.29]
              ],
              16
            );
            M2.lathe([[0.049, 0.18], [0.05, 0.24], [0.055, 0.24], [0.055, 0.42], [0.048, 0.42]], 18);
            M2.mat("glass").lathe([[0.048, 0.4], [0, 0.405]], 16);
          })
        );
      },
      chandelier(M2) {
        M2.at(0, 1.25, 0, 0, () => chandelier(M2, 0.45, 6, 0.6));
      },
      curtains(M2) {
        for (const [x, z, ry] of windowsOf6)
          M2.at(x, 0, z, ry, () => recolor(M2, { curtain: "clothD" }, () => curtains(M2, 1.3, 2.94, 0.19)));
      },
      panels(M2) {
        const o = { mat: "wood", cap: "woodDark" };
        M2.at(12.05, 0, 0, -T7, () => dado(M2, 0.15, 8.9, [1.9, 7.1], o));
        M2.at(0, 0, 8.925, Math.PI, () => dado(M2, -12, -3.75, [-9.9, -5.9], o));
        M2.at(3.7, 0, 0, T7, () => {
          dado(M2, -8.9, -5.15, [], o);
          dado(M2, -3.85, -0.15, [], o);
        });
      }
    },
    lamps: [
      { id: "study-chandelier", pos: [8.3, UP3 + 2.72, 4.5], color: [1, 0.76, 0.48], power: 7, r: 0.38 },
      { id: "study-typist-lamp", pos: [8.27, UP3 + 1.08, 8.62], color: [1, 0.7, 0.4], power: 1.1, r: 0.06 },
      { id: "study-desk-lamp", pos: [8.5, UP3 + 1.16, 5.12], color: [1, 0.7, 0.4], power: 1.2, r: 0.06 },
      { id: "study-side-lamp", pos: [4.12, UP3 + 1.12, 8.6], color: [1, 0.7, 0.4], power: 1.2, r: 0.07 }
    ],
    views: [
      { id: "study", title: "Кабинет", at: [4.6, 4.45], look: [10.2, UP3 + 1.15, 4.7], sees: "study-desk" },
      { id: "study-window", title: "Южные окна", at: [6.9, 6.35], look: [8.5, UP3 + 1, 8.9], sees: "study-typist" },
      { id: "study-chess", title: "Партия у окна", at: [9, 2.5], look: [11.3, UP3 + 0.75, 1.9], sees: "study-chess" },
      {
        id: "study-sofa",
        title: "Диван и винтовая лестница",
        at: [7, 6.5],
        look: [4.6, UP3 + 1.3, 3.4],
        sees: "stair-attic"
      }
    ],
    loci: [
      { id: "study-1", title: "Письменный стол", at: [8.7, UP3 + 1.45, 4.5], view: "study" },
      { id: "study-2", title: "Карта полушария", at: [11.8, UP3 + 1.75, 4.5], view: "study" },
      { id: "study-3", title: "Кожаный диван", at: [4.45, UP3 + 1.25, 7.2], view: "study-sofa" },
      { id: "study-4", title: "Шахматная партия", at: [10.75, UP3 + 1.15, 2], view: "study-chess" },
      { id: "study-5", title: "Пишущая машинка", at: [7.9, UP3 + 1.4, 8.5], view: "study-window" }
    ]
  };

  // src/rooms/kitchen.js
  var T8 = Math.PI / 2;
  var CH = 0.92;
  var flat2 = "lrtkf";
  var BT = [8.95, -3.1];
  var stools = [0.5, 2.07, 3.64, 5.21].map((a, i) => ({
    id: "kitchen-chair-" + (i + 1),
    title: "Стул",
    type: "chair",
    x: BT[0] - Math.sin(a) * 0.8,
    z: BT[1] - Math.cos(a) * 0.8,
    ry: a,
    w: 0.44,
    d: 0.46,
    h: 0.9
  }));
  function front2(M2, mat, x0, y0, x1, y1, z, pull, hy = null) {
    const g2 = 2e-3, w = x1 - x0 - 2 * g2, h = y1 - y0 - 2 * g2, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, f = Math.min(0.055, h * 0.22);
    M2.mat(mat).box(w, h, 0.02, cx, y0 + g2, z + 0.01, "lrtbf");
    panelFrame(M2, x0 + f, y0 + f, x1 - f, y1 - f, z + 0.02, 0.022, 9e-3);
    if (!pull) return;
    M2.mat("gold");
    if (pull === "c")
      M2.tube(
        [[cx - 0.055, cy, z + 0.02], [cx - 0.05, cy, z + 0.045], [cx + 0.05, cy, z + 0.045], [cx + 0.055, cy, z + 0.02]],
        5e-3,
        4
      );
    else {
      const y = hy ?? cy;
      M2.at(
        pull === "l" ? x0 + 0.035 : x1 - 0.035,
        y,
        z + 0.02,
        0,
        () => M2.tilt(
          0,
          T8,
          () => M2.lathe([[5e-3, 0], [6e-3, 0.012], [0.015, 0.018], [0, 0.03]], 7)
        )
      );
    }
  }
  function kettle(M2) {
    M2.mat("copper").lathe([[0, 0], [0.1, 0], [0.115, 0.05], [0.11, 0.12], [0.07, 0.17], [0.03, 0.19], [0, 0.19]], 18);
    M2.tube(
      [[0.1, 0.05, 0], [0.16, 0.12, 0], [0.2, 0.17, 0]],
      [0.022, 0.016, 0.01],
      7
    );
    M2.mat("ebony").tube([[-0.06, 0.18, 0], [-0.05, 0.27, 0], [0.05, 0.27, 0], [0.06, 0.18, 0]], 0.012, 6);
    M2.mat("gold").ball(0.014, 8, 0, 0.2, 0);
  }
  function grip(M2, a, b2, z0, z1, r, seg = 6) {
    M2.tube([[...a, z1], [...b2, z1]], r, seg);
    for (const p of [a, b2])
      M2.tube([[...p, z0], [...p, z1]], r * 0.8, seg - 1);
  }
  function base(M2, mat, x0, d, cols, h = CH - 0.04) {
    let x = x0;
    const w = cols.reduce((s2, c) => s2 + c[0], 0), cx = x0 + w / 2, fz = d / 2 - 0.03;
    M2.mat("iron").box(w - 0.02, 0.1, d - 0.12, cx, 0, -0.03, "lrf");
    M2.mat(mat).box(w, h - 0.1, d - 0.03, cx, 0.1, -0.015, "lrbkf");
    for (const [cw, kind] of cols) {
      const a = x + 4e-3, b2 = x + cw - 4e-3, y0 = 0.105, y1 = h - 8e-3;
      if (kind === "drawers") {
        const q = [y0, 0.4, 0.66, y1];
        for (let i = 0; i < 3; i++) front2(M2, mat, a, q[i], b2, q[i + 1], fz, "c");
      } else {
        const top2 = kind === "mix" ? 0.68 : y1;
        if (kind === "mix") front2(M2, mat, a, 0.68, b2, y1, fz, "c");
        if (cw > 0.62) {
          const m = (a + b2) / 2;
          front2(M2, mat, a, y0, m, top2, fz, "r", top2 - 0.12);
          front2(M2, mat, m, y0, b2, top2, fz, "l", top2 - 0.12);
        } else front2(M2, mat, a, y0, b2, top2, fz, x - x0 < w / 2 ? "r" : "l", top2 - 0.12);
      }
      x += cw;
    }
  }
  function top(M2, w, d, y = CH, mat = "marble", x = 0, z = 0) {
    M2.mat(mat);
    slab(M2, w, d, y, 0.04, x, z);
  }
  function jar(M2, x, y, z, h, r, fill2) {
    M2.mat(fill2).lathe([[r * 0.9, 4e-3], [r * 0.9, h * 0.62], [0, h * 0.62]], 7, x, y, z);
    M2.mat("wineglass").lathe([[r, 0], [r, h * 0.8], [r * 0.8, h * 0.88]], 8, x, y, z);
    M2.mat("oak").lathe([[r * 0.82, h * 0.86], [r * 0.82, h], [0, h]], 8, x, y, z);
  }
  function cup(M2, x, y, z, r, h, seg = 8) {
    M2.mat("porcelain").lathe([[r * 0.65, 0], [r * 0.92, h * 0.35], [r, h], [0, h * 0.6]], seg, x, y, z);
  }
  function pot2(M2, x, y, z, r, h, mat = "copper") {
    M2.at(x, y, z, 0, () => {
      M2.mat(mat).lathe([[r * 0.96, 0], [r, 0.012], [r, h], [r * 1.05, h + 6e-3], [0, h + 0.034]], 13);
      M2.mat("gold").lathe([[8e-3, h + 0.034], [0.018, h + 0.056], [0, h + 0.066]], 7);
      for (const s2 of [-1, 1])
        M2.tube(
          [
            [s2 * r * 0.98, h * 0.72, -0.035],
            [s2 * (r + 0.035), h * 0.76, -0.03],
            [s2 * (r + 0.035), h * 0.76, 0.03],
            [s2 * r * 0.98, h * 0.72, 0.035]
          ],
          6e-3,
          5
        );
    });
  }
  function hungPan(M2, x, y, z, r) {
    M2.at(x, y, z, 0, () => {
      M2.mat("iron").tube(
        [[0, 0, 0.012], [0, -0.09, 0.016], [0, -0.2, 0.03]],
        [7e-3, 8e-3, 0.01],
        6
      );
      M2.at(
        0,
        -0.2 - r,
        8e-3,
        0,
        () => M2.tilt(
          0,
          T8,
          () => M2.mat("copper").lathe([[r * 0.98, 0.03], [r, 0.045], [r * 0.86, 6e-3], [0, 6e-3]], 20)
        )
      );
    });
  }
  function herbPot(M2, x, y, z, seed, k = 1) {
    M2.at(
      x,
      y,
      z,
      0,
      () => {
        M2.mat("terracotta").lathe([[0.045, 0], [0.06, 0.085], [0.068, 0.087], [0.068, 0.11], [0, 0.1]], 11);
        crown(M2, "herb", [0, 0.17, 0], [0.075, 0.08, 0.075], 20, 0.09, seed);
      },
      k
    );
  }
  function basket(M2, w, h, d, x, y, z) {
    M2.mat("wicker").box(w, h, d, x, y, z, "lrkf");
    M2.box(w - 0.05, 4e-3, d - 0.05, x, y + h - 0.05, z, "t");
    M2.tube(
      [
        [x - w / 2, y + h, z - d / 2],
        [x + w / 2, y + h, z - d / 2],
        [x + w / 2, y + h, z + d / 2],
        [x - w / 2, y + h, z + d / 2]
      ],
      0.014,
      5,
      true
    );
  }
  function pendant(M2, drop, r) {
    M2.mat("gold").cyl(0.055, 0.045, 0.025, 16, 0, -0.025, 0);
    M2.cyl(7e-3, 7e-3, drop - 0.12, 6, 0, -drop + 0.1, 0, false);
    M2.lathe([[0.05, 0], [0.055, 0.04], [0.02, 0.1], [0, 0.11]], 14, 0, -drop, 0);
    M2.mat("shade").lathe(
      [
        [r * 0.35, -r * 1.36],
        [r * 0.7, -r * 1.24],
        [r * 0.93, -r * 1],
        [r, -r * 0.72],
        [r * 0.93, -r * 0.42],
        [r * 0.7, -r * 0.16],
        [0.055, 0.012]
      ],
      18,
      0,
      -drop,
      0
    );
    M2.mat("bulb").ball(0.032, 6, 0, -drop - r * 0.7, 0);
  }
  var kitchen_default = {
    zone: "kitchen",
    text: "Плита под белёной вытяжкой, мойка между восточными окнами и остров образуют рабочий треугольник. Дверь у южной стены ведёт прямо в столовую, западная — в садовую галерею.",
    items: [
      { id: "kitchen-range", title: "Плита", type: "range", x: 7.9, z: -8.575, w: 1.1, d: 0.7, h: 0.94 },
      {
        id: "kitchen-base-l",
        title: "Рабочий стол слева от плиты",
        type: "baseL",
        x: 7.015,
        z: -8.6,
        w: 0.65,
        d: 0.65,
        h: CH
      },
      {
        id: "kitchen-base-r",
        title: "Рабочий стол справа от плиты",
        type: "baseR",
        x: 8.785,
        z: -8.6,
        w: 0.65,
        d: 0.65,
        h: CH
      },
      {
        id: "kitchen-splash",
        title: "Фартук",
        type: "splash",
        x: 7.9,
        z: -8.925,
        y: 0.9,
        w: 2.42,
        d: 0.02,
        h: 0.92,
        solid: false
      },
      { id: "kitchen-hood", title: "Вытяжка", type: "hood", x: 7.9, z: -8.625, y: 1.72, w: 1.36, d: 0.6, h: 1.58 },
      { id: "kitchen-shelf-l", type: "spiceshelf", x: 6.97, z: -8.835, y: 1.42, w: 0.5, d: 0.18, h: 0.5, solid: false },
      { id: "kitchen-shelf-r", type: "panrail", x: 8.86, z: -8.87, y: 1.12, w: 0.5, d: 0.1, h: 0.75, solid: false },
      { id: "kitchen-fridge", title: "Холодильный шкаф", type: "fridge", x: 11.36, z: -8.565, w: 1.34, d: 0.72, h: 2.3 },
      { id: "kitchen-sink", title: "Мойка", type: "sink", x: 11.725, z: -4.5, ry: -T8, w: 2.24, d: 0.65, h: CH },
      {
        id: "kitchen-sink-splash",
        type: "sinksplash",
        x: 12.05,
        z: -4.5,
        y: 0.9,
        ry: -T8,
        w: 2.24,
        d: 0.02,
        h: 0.62,
        solid: false
      },
      {
        id: "kitchen-rack",
        title: "Полка для посуды",
        type: "platerack",
        x: 11.93,
        z: -4.5,
        y: 1.56,
        ry: -T8,
        w: 2,
        d: 0.24,
        h: 0.66
      },
      { id: "kitchen-island", title: "Остров", type: "island", x: 7.9, z: -6.1, w: 3, d: 1.15, h: CH },
      {
        id: "kitchen-island-things",
        type: "islandthings",
        x: 7.9,
        z: -6.1,
        y: CH,
        w: 2.8,
        d: 0.9,
        h: 0.45,
        solid: false
      },
      {
        id: "kitchen-table",
        title: "Дубовый столик",
        type: "table",
        x: BT[0],
        z: BT[1],
        w: 1.4,
        d: 1.4,
        h: 0.76,
        round: true,
        solid: false
      },
      { id: "kitchen-table-core", x: BT[0], z: BT[1], w: 0.6, d: 0.6, h: 0.76, round: true },
      ...stools,
      {
        id: "kitchen-pantry",
        title: "Кладовой шкаф",
        type: "tallL",
        x: 7.38,
        z: -0.42,
        ry: Math.PI,
        w: 1.14,
        d: 0.64,
        h: 2.5
      },
      {
        id: "kitchen-coffee",
        title: "Стойка для кофе",
        type: "coffee",
        x: 9.4,
        z: -0.42,
        ry: Math.PI,
        w: 2.88,
        d: 0.64,
        h: CH
      },
      {
        id: "kitchen-uppers",
        title: "Стеклянные шкафчики",
        type: "uppers",
        x: 9.4,
        z: -0.28,
        y: 1.5,
        ry: Math.PI,
        w: 2.88,
        d: 0.36,
        h: 1
      },
      {
        id: "kitchen-ovens",
        title: "Духовые шкафы",
        type: "tallR",
        x: 11.42,
        z: -0.42,
        ry: Math.PI,
        w: 1.14,
        d: 0.64,
        h: 2.5
      },
      {
        id: "kitchen-dresser",
        title: "Полки с припасами",
        type: "dresser",
        x: 3.93,
        z: -2.75,
        ry: T8,
        w: 2.5,
        d: 0.44,
        h: 2.3
      },
      { id: "kitchen-wine", title: "Винная стойка", type: "wine", x: 4.42, z: -8.72, w: 1, d: 0.36, h: 1 },
      {
        id: "kitchen-herbs-w",
        title: "Травы на подоконнике",
        type: "herbs",
        x: 5.9,
        z: -9.05,
        y: 0.65,
        w: 1.2,
        d: 0.2,
        h: 0.32,
        solid: false
      },
      { id: "kitchen-herbs-e", type: "herbs", x: 9.9, z: -9.05, y: 0.65, w: 1.2, d: 0.2, h: 0.32, solid: false },
      { id: "kitchen-radiator-w", type: "radiator", x: 5.9, z: -8.83, w: 1.1, d: 0.16, h: 0.52 },
      { id: "kitchen-radiator-e", type: "radiator", x: 9.9, z: -8.83, w: 1.1, d: 0.16, h: 0.52 },
      ...[[5.9, -8.925, 0], [9.9, -8.925, 0], [12.05, -2.6, -T8], [12.05, -6.4, -T8]].map(([x, z, ry], i) => ({
        id: "kitchen-blind-" + (i + 1),
        type: "blind",
        x,
        z,
        ry,
        y: 2.32,
        w: 1.44,
        d: 0.1,
        h: 0.6,
        solid: false
      })),
      ...[6.9, 7.9, 8.9].map((x, i) => ({
        id: "kitchen-pendant-" + (i + 1),
        title: "Подвес",
        type: "pendant",
        x,
        z: -6.1,
        y: 1.95,
        w: 0.32,
        d: 0.32,
        h: 1.35,
        solid: false
      })),
      {
        id: "kitchen-pendant-table",
        title: "Лампа над столиком",
        type: "pendantBig",
        x: BT[0],
        z: BT[1],
        y: 1.75,
        w: 0.5,
        d: 0.5,
        h: 1.55,
        solid: false
      }
    ],
    build: {
      baseL(M2, it) {
        base(M2, "cabinet", -it.w / 2, it.d, [[it.w, "drawers"]]);
        top(M2, it.w, it.d);
        M2.at(-0.05, CH, -0.12, 0, () => {
          M2.mat("porcelain").lathe(
            [[0, 0], [0.055, 0], [0.065, 0.02], [0.06, 0.15], [0.066, 0.16], [0.056, 0.15], [0.052, 0.05]],
            14
          );
          M2.mat("oak");
          for (const [a, l] of [[0.2, 0.3], [2.3, 0.28], [4.2, 0.32]])
            M2.at(
              Math.cos(a) * 0.02,
              0.03,
              Math.sin(a) * 0.02,
              a,
              () => M2.tilt(2, -0.14, () => {
                M2.cyl(6e-3, 6e-3, l - 0.06, 5, 0, 0, 0, false);
                M2.lathe([[0, 0], [0.02, 0.02], [0.022, 0.045], [0, 0.07]], 6, 0, l - 0.07, 0);
              })
            );
        });
        bottle0(M2, 0.16, -0.16, 0.27, "liquor");
      },
      baseR(M2, it) {
        base(M2, "cabinet", -it.w / 2, it.d, [[it.w, "mix"]]);
        top(M2, it.w, it.d);
        M2.at(0.02, CH, -0.14, 0, () => {
          M2.mat("butcher");
          M2.tilt(0, -0.2, () => M2.rbox(0.36, 0.44, 0.025, 0.012, 0, 0, -0.03, 0, 1));
        });
        M2.mat("porcelain").lathe(
          [[0, 0], [0.05, 0], [0.1, 0.06], [0.115, 0.1], [0.09, 0.06], [0, 0.02]],
          16,
          -0.14,
          CH,
          0.02
        );
        for (let i = 0; i < 4; i++)
          M2.mat("paper").ball(
            0.026,
            7,
            -0.14 + 0.045 * Math.cos(i * 1.6),
            CH + 0.065,
            0.02 + 0.045 * Math.sin(i * 1.6),
            1.2
          );
      },
      splash(M2, it) {
        M2.mat("glazeTile").box(it.w, 0.68, 0.014, 0, 0, 7e-3, "lrtf", 0.18);
        M2.box(1.2, 0.86, 0.016, 0, 0, 8e-3, "f", 0.18);
        M2.mat("trim").box((it.w - 1.36) / 2, 0.03, 0.03, -0.945, 0.68, 0.015);
        M2.box((it.w - 1.36) / 2, 0.03, 0.03, 0.945, 0.68, 0.015);
      },
      // Плита: две духовки, шесть ручек, чугунные решётки с настоящими горелками под ними.
      range(M2, it) {
        const w = it.w - 0.012, d = it.d, fz = d / 2 - 0.05;
        M2.mat("iron").box(w - 0.06, 0.1, d - 0.16, 0, 0, -0.03, "lrf");
        M2.mat("enamelDark").box(w, 0.78, d - 0.05, 0, 0.1, -0.025, "lrbkf");
        M2.box(w, 0.035, d - 0.02, 0, 0.88, -0.01, "lrbkf");
        M2.mat("steel").box(w - 0.03, 2e-3, d - 0.05, 0, 0.913, -0.012, "t");
        for (const [x, q] of [[-0.2, 0.66], [0.345, 0.38]]) {
          M2.mat("enamelDark").rbox(q, 0.46, 0.035, 0.01, x, 0.23, fz + 0.012, 0, 1);
          M2.mat("ovenGlass").box(q - 0.17, 0.2, 4e-3, x, 0.32, fz + 0.031, "f", 1);
          M2.mat("gold");
          panelFrame(M2, x - q / 2 + 0.075, 0.31, x + q / 2 - 0.075, 0.53, fz + 0.03, 0.012, 6e-3);
          M2.tube(
            [
              [x - q / 2 + 0.05, 0.63, fz + 0.03],
              [x - q / 2 + 0.05, 0.63, fz + 0.075],
              [x + q / 2 - 0.05, 0.63, fz + 0.075],
              [x + q / 2 - 0.05, 0.63, fz + 0.03]
            ],
            0.01,
            8
          );
        }
        M2.mat("enamelDark").box(w - 0.04, 0.07, 0.02, 0, 0.135, fz + 0.01, "lrtbf");
        M2.mat("gold").box(w - 0.02, 0.012, 0.012, 0, 0.71, fz + 6e-3, "lrtbf");
        for (let i = 0; i < 6; i++)
          M2.at(
            -0.42 + i * 0.168,
            0.8,
            fz,
            0,
            () => M2.tilt(0, T8, () => {
              M2.mat("gold").lathe([[0.033, 0], [0, 7e-3]], 12);
              M2.mat("ebony").lathe([[0.022, 4e-3], [0.019, 0.036], [0, 0.038]], 9);
            })
          );
        M2.mat("gold");
        grip(M2, [-w / 2 + 0.03, 0.85], [w / 2 - 0.03, 0.85], fz, d / 2 - 0.012, 9e-3);
        for (const x of [-0.36, 0, 0.36])
          for (const z of [-0.17, 0.13]) {
            M2.mat("iron").lathe([[0.05, 0], [0.05, 0.01], [0, 0.016]], 12, x, 0.914, z);
            for (const s2 of [-1, 1]) {
              M2.box(0.31, 0.02, 0.01, x, 0.928, z + s2 * 0.135, "tf", 1);
              M2.box(0.01, 0.02, 0.27, x + s2 * 0.15, 0.928, z, "lrt", 1);
              M2.box(0.1, 0.012, 0.01, x + s2 * 0.1, 0.936, z, "tf", 1);
              M2.box(0.01, 0.012, 0.09, x, 0.936, z + s2 * 0.09, "lrt", 1);
            }
          }
        pot2(M2, -0.36, 0.948, -0.15, 0.115, 0.15);
        M2.at(0, 0.948, 0.13, 0.6, () => kettle(M2));
        pot2(M2, 0.36, 0.948, 0.1, 0.1, 0.09, "enamel");
      },
      // Вытяжка: белёный колпак своим объёмом до потолка; снизу открытая полость с фильтром и светом.
      hood(M2, it) {
        const w = it.w, d = it.d, H3 = it.h, zb = -d / 2, h0 = 0.2;
        M2.mat("plaster");
        const lvl = Array.from({ length: 9 }, (_, i) => {
          const t = i / 8, k = (1 - t) ** 2.2;
          return [h0 + (0.86 - h0) * t, 0.4 + (w / 2 - 0.05 - 0.4) * k, zb + 0.34 + (d - 0.05 - 0.34) * k];
        });
        lvl.push([H3, 0.4, zb + 0.34]);
        for (let i = 0; i + 1 < lvl.length; i++) {
          const [y0, x0, z0] = lvl[i], [y1, x1, z1] = lvl[i + 1];
          M2.quad([-x0, y0, z0], [x0, y0, z0], [x1, y1, z1], [-x1, y1, z1]);
          M2.quad([x0, y0, z0], [x0, y0, zb], [x1, y1, zb], [x1, y1, z1]);
          M2.quad([-x0, y0, zb], [-x0, y0, z0], [-x1, y1, z1], [-x1, y1, zb]);
        }
        M2.mat("trim");
        for (const s2 of [-1, 1]) M2.box(0.03, h0, d - 0.03, s2 * (w / 2 - 0.045), 0, -0.015, "lrtbf");
        M2.box(w - 0.06, h0, 0.03, 0, 0, d / 2 - 0.045, "tbkf");
        const P2 = [[-w / 2 + 0.03, zb], [-w / 2 + 0.03, d / 2 - 0.03], [w / 2 - 0.03, d / 2 - 0.03], [w / 2 - 0.03, zb]];
        M2.molding([[0, 0], [0.02, 0], [0.02, 0.025], [0, 0.035]], P2, 0);
        M2.molding([[0, 0.13], [0.012, 0.14], [0.03, 0.175], [0.03, 0.2], [0, 0.2]], P2, 0);
        M2.molding(
          [[0, 0], [0.02, 0], [0.05, 0.05], [0.05, 0.07], [0, 0.07]],
          [[-0.4, zb], [-0.4, zb + 0.34], [0.4, zb + 0.34], [0.4, zb]],
          0.86
        );
        M2.mat("steel").box(w - 0.1, 0.01, d - 0.06, 0, 0.1, -0.02, "b");
        M2.mat("iron");
        for (let i = 0; i < 9; i++) M2.box(0.9, 6e-3, 0.012, 0, 0.094, -0.2 + i * 0.045, "lrbkf", 1);
        M2.mat("bulb");
        for (const s2 of [-1, 1])
          M2.lathe([[0, 0], [0.04, 4e-3], [0.04, 0.012]], 14, s2 * 0.54, 0.088, 0.02);
      },
      spiceshelf(M2, it) {
        M2.mat("oak");
        for (const y of [0.02, 0.26]) M2.box(it.w, 0.022, it.d, 0, y, 0);
        for (const s2 of [-1, 1])
          M2.mat("gold").tube([[s2 * 0.2, 0.02, 0.05], [s2 * 0.2, -0.09, -0.085]], 5e-3, 5);
        const f = ["spice", "grain", "lemon", "bark", "grain", "spice", "herbDry", "grain"];
        for (let i = 0; i < 8; i++)
          jar(
            M2,
            -0.18 + i % 4 * 0.12,
            i < 4 ? 0.042 : 0.282,
            0,
            0.13 + 0.02 * (i * 5 % 3),
            0.042,
            f[i] === "herbDry" ? "wicker" : f[i]
          );
      },
      panrail(M2) {
        M2.mat("gold").tube([[-0.24, 0.7, 0.03], [0, 0.7, 0.03], [0.24, 0.7, 0.03]], 8e-3, 7);
        for (const s2 of [-1, 1])
          M2.tube([[s2 * 0.22, 0.7, -0.05], [s2 * 0.22, 0.7, 0.03]], 7e-3, 6);
        for (const [x, r] of [[-0.14, 0.088], [0.1, 0.115]])
          hungPan(M2, x, 0.69, 0, r);
      },
      fridge(M2, it) {
        const w = it.w, d = it.d, h = it.h, fz = d / 2 - 0.05, bk = -d / 2 + 0.03, L = -w / 2 + 0.02, R3 = L + 0.92, m = (L + R3) / 2, OPEN2 = 1.5, PULL = 0.55;
        M2.mat("iron").box(w - 0.04, 0.09, d - 0.1, 0, 0, -0.03, "lrf");
        M2.mat("cabinet").box(w, h - 0.18, d - 0.06, 0, 0.09, -0.03, "lrk");
        M2.molding(
          [[0, 0], [0.015, 0], [0.05, 0.05], [0.05, 0.07], [0, 0.09]],
          [[-w / 2, -d / 2], [-w / 2, fz], [w / 2, fz], [w / 2, -d / 2]],
          h - 0.09,
          false,
          0.5
        );
        M2.box(w, 2e-3, d - 0.05, 0, h - 2e-3, -0.025, "t");
        M2.mat("cabinet").box(0.02, h - 0.18, 0.02, -w / 2 + 0.01, 0.09, fz, "f");
        M2.box(R3 - L, 0.03, 0.02, m, 0.09, fz, "f");
        M2.box(R3 - L, 0.02, 0.02, m, 0.725, fz, "f");
        M2.box(R3 - L, h - 0.18 - 2.18 + 0.09, 0.02, m, 2.18, fz, "f");
        M2.box(w / 2 - R3 - 0.02, h - 0.18, 0.02, (R3 + 0.02 + w / 2) / 2, 0.09, fz, "f");
        {
          const H3 = 2.17 - 0.75, D3 = fz - bk, zc = (fz + bk) / 2;
          M2.mat("enamel").box(R3 - L, H3, 0.01, m, 0.75, bk, "f").box(0.01, H3, D3, L, 0.75, zc, "r").box(0.01, H3, D3, R3, 0.75, zc, "l").box(R3 - L, 0.01, D3, m, 0.74, zc, "t").box(R3 - L, 0.01, D3, m, 2.17, zc, "b");
        }
        for (const y of [1.12, 1.5, 1.86])
          M2.mat("glass").box(R3 - L - 0.04, 8e-3, fz - bk - 0.04, m, y, (fz + bk) / 2 - 0.01);
        for (let k = 0; k < 3; k++)
          M2.at(L + 0.16 + k * 0.12, 1.128, bk + 0.12 + k % 2 * 0.06, 0, () => {
            M2.mat("milk").lathe(
              [[0, 0], [0.036, 0], [0.038, 0.13], [0.024, 0.19], [0.017, 0.215], [0.017, 0.24], [0, 0.24]],
              14
            );
            M2.mat("gold").cyl(0.019, 0.019, 0.012, 10, 0, 0.236, 0);
          });
        M2.mat("bread").ball(0.07, 10, m + 0.22, 1.56, bk + 0.18, 1, 0.55, 1);
        M2.mat("porcelain").box(0.16, 0.05, 0.1, m + 0.2, 1.888, bk + 0.16);
        M2.mat("lemon").box(0.12, 0.04, 0.07, m + 0.2, 1.938, bk + 0.16);
        M2.mat("ivory").box(0.12, 0.06, 0.08, m - 0.05, 1.508, bk + 0.14);
        M2.mat("copper").lathe(
          [[0, 0], [0.06, 0], [0.065, 0.11], [0.05, 0.13], [0, 0.13]],
          14,
          m - 0.25,
          1.868,
          bk + 0.13
        );
        const leaf2 = (q, x0, x1) => part(
          M2,
          {
            id: "fridge:" + q,
            zone: "kitchen",
            kind: "door",
            door: "fridge",
            pivot: [it.x + (q ? x1 : x0), 0, it.z + fz + 0.022],
            axis: [0, 1, 0],
            closed: q ? -OPEN2 : OPEN2
          },
          () => M2.at(q ? x1 : x0, 0, fz + 0.022, q ? OPEN2 : -OPEN2, () => {
            const W4 = x1 - x0, cx = q ? -W4 / 2 : W4 / 2;
            M2.mat("enamel").rbox(W4, 2.18 - 0.74, 0.05, 0.016, cx, 0.74, 0, 0, 1);
            M2.mat("gold");
            grip(
              M2,
              [cx + (q ? -1 : 1) * (W4 / 2 - 0.05), 1.2],
              [cx + (q ? -1 : 1) * (W4 / 2 - 0.05), 1.66],
              0.023,
              0.058,
              0.01
            );
            for (const y of [0.9, 2.02]) M2.cyl(8e-3, 8e-3, 0.1, 7, 0, y - 0.05, 8e-3);
          })
        );
        leaf2(0, L, m - 4e-3);
        leaf2(1, m + 4e-3, R3);
        part(
          M2,
          {
            id: "fridge:drawer",
            zone: "kitchen",
            kind: "drawer",
            door: "fridge-drawer",
            dir: [0, 0, 1],
            closed: -PULL,
            pivot: [0, 0, 0],
            axis: [0, 1, 0]
          },
          () => M2.at(0, 0, PULL, 0, () => {
            M2.mat("enamel").rbox(R3 - L, 0.6, 0.05, 0.016, m, 0.12, fz + 0.022, 0, 1);
            M2.mat("gold");
            grip(M2, [m - 0.22, 0.62], [m + 0.22, 0.62], fz + 0.045, fz + 0.08, 0.01);
            {
              const W4 = R3 - L - 0.06, D3 = fz - bk - 0.08, zc = (fz + bk) / 2 - 0.02;
              M2.mat("oak").box(W4, 0.37, 0.015, m, 0.32, zc - D3 / 2, "fkt").box(0.015, 0.37, D3, m - W4 / 2, 0.32, zc, "lrt").box(0.015, 0.37, D3, m + W4 / 2, 0.32, zc, "lrt").box(W4, 0.01, D3, m, 0.32, zc, "tb");
            }
            M2.mat("linen").box(R3 - L - 0.1, 4e-3, fz - bk - 0.12, m, 0.33, (fz + bk) / 2 - 0.02, "t");
            M2.mat("bread").lathe(
              [[0, 0], [0.12, 0], [0.135, 0.03], [0.13, 0.07], [0.105, 0.12], [0.055, 0.15], [0, 0.155]],
              20,
              m - 0.17,
              0.334,
              -0.04
            );
            for (const [x, z] of [[0.1, -0.1], [0.22, -0.02], [0.28, -0.14]])
              M2.mat("bread").lathe(
                [[0, 0], [0.028, 6e-3], [0.04, 0.04], [0.041, 0.3], [0.03, 0.34], [0, 0.35]],
                12,
                m + x,
                0.334,
                z
              );
          })
        );
      },
      // Мойка: в мраморе вырез, под ним керамическая чаша с видимым дном и сливом.
      sink(M2, it) {
        const w = it.w, d = it.d, bw = 0.78, bz0 = -d / 2 + 0.13, bz1 = d / 2 + 5e-3, dep = 0.23, y1 = CH - 0.012;
        base(M2, "cabinet", -w / 2, d, [[(w - 0.84) / 2, "mix"]]);
        base(M2, "cabinet", 0.42, d, [[(w - 0.84) / 2, "drawers"]]);
        M2.mat("iron").box(0.84, 0.1, d - 0.12, 0, 0, -0.03, "f");
        M2.mat("cabinet").box(0.84, 0.54, d - 0.03, 0, 0.1, -0.015, "f");
        front2(M2, "cabinet", -0.416, 0.105, 0, 0.635, d / 2 - 0.03, "r", 0.55);
        front2(M2, "cabinet", 0, 0.105, 0.416, 0.635, d / 2 - 0.03, "l", 0.55);
        const sw = (w - bw) / 2;
        for (const s2 of [-1, 1]) top(M2, sw, d, CH, "marble", s2 * (w / 2 - sw / 2));
        top(M2, bw, bz0 + d / 2, CH, "marble", 0, -d / 2 + (bz0 + d / 2) / 2);
        const e = 0.03, X = bw / 2, x = X - e, z0 = bz0 + e, z1 = bz1 - 0.045, yb = y1 - dep;
        M2.mat("porcelain");
        M2.box(bw, dep + 0.03, 1e-3, 0, yb - 0.03, bz1, "f");
        M2.box(1e-3, dep + 0.03, bz1 - bz0, X, yb - 0.03, (bz0 + bz1) / 2, "r");
        M2.box(1e-3, dep + 0.03, bz1 - bz0, -X, yb - 0.03, (bz0 + bz1) / 2, "l");
        M2.box(bw, 1e-3, bz1 - z1, 0, y1 - 1e-3, (z1 + bz1) / 2, "t");
        M2.box(bw, 1e-3, e, 0, y1 - 1e-3, bz0 + e / 2, "t");
        for (const s2 of [-1, 1]) M2.box(e, 1e-3, z1 - z0, s2 * (X - e / 2), y1 - 1e-3, (z0 + z1) / 2, "t");
        const q = 0.03, st = 0.1;
        M2.quad([-x, y1, z0], [-x + q, yb, z0 + q], [x - q, yb, z0 + q], [x, y1, z0], st);
        M2.quad([x, y1, z1], [x - q, yb, z1 - q], [-x + q, yb, z1 - q], [-x, y1, z1], st);
        M2.quad([-x, y1, z1], [-x + q, yb, z1 - q], [-x + q, yb, z0 + q], [-x, y1, z0], st);
        M2.quad([x, y1, z0], [x - q, yb, z0 + q], [x - q, yb, z1 - q], [x, y1, z1], st);
        M2.quad([-x + q, yb, z1 - q], [x - q, yb, z1 - q], [x - q, yb, z0 + q], [-x + q, yb, z0 + q], st);
        M2.mat("gold").lathe(
          [[0.042, 0], [0.042, 4e-3], [0.03, 2e-3], [0, 2e-3]],
          18,
          0,
          yb,
          (z0 + z1) / 2
        );
        const fz = -d / 2 + 0.07;
        for (const s2 of [-1, 1]) {
          M2.lathe(
            [[0.026, 0], [0.026, 8e-3], [0.013, 0.014], [0.013, 0.1], [0.018, 0.105], [0.018, 0.12], [0, 0.125]],
            12,
            s2 * 0.1,
            CH,
            fz
          );
          M2.tube(
            [[s2 * 0.1, CH + 0.135, fz - 0.035], [s2 * 0.1, CH + 0.135, fz], [s2 * 0.1, CH + 0.135, fz + 0.035]],
            7e-3,
            6
          );
          M2.mat("porcelain").ball(0.011, 8, s2 * 0.1, CH + 0.135, fz + 0.04);
          M2.mat("gold");
        }
        M2.tube([[-0.1, CH + 0.08, fz], [0, CH + 0.08, fz], [0.1, CH + 0.08, fz]], 0.011, 8);
        M2.tube(
          Array.from({ length: 13 }, (_, i) => {
            const t = i / 12;
            if (t < 0.4) return [0, CH + 0.08 + 0.2 * t / 0.4, fz];
            const a = (t - 0.4) / 0.6 * Math.PI * 1.05;
            return [0, CH + 0.28 + 0.095 * Math.sin(a), fz + 0.095 * (1 - Math.cos(a))];
          }),
          0.011,
          9
        );
        M2.at(-0.75, CH, -0.05, 0, () => {
          M2.mat("butcher").rbox(0.4, 0.025, 0.3, 8e-3, 0, 0, 0, 0, 1);
          for (const [x2, z, r] of [[-0.08, 0, 0.042], [0.02, 0.04, 0.045], [0.07, -0.05, 0.04]])
            M2.mat("tomato").ball(r, 9, x2, 0.025 + r * 0.85, z, 0.86);
        });
        M2.at(0.62, CH, -0.14, 0.4, () => {
          M2.mat("bottle").lathe([[0, 0], [0.036, 0], [0.036, 0.13], [0.014, 0.16], [0.014, 0.18], [0, 0.18]], 12);
          M2.mat("gold").tube([[0, 0.18, 0], [0, 0.215, 0], [0.045, 0.21, 0]], 5e-3, 5);
        });
        M2.mat("linen").rbox(0.24, 0.045, 0.16, 0.015, 0.86, CH, -0.02, 0, 1);
        M2.mat("wicker").lathe([[0, 0], [0.03, 0], [0.035, 0.04], [0, 0.05]], 10, 0.62, CH, 0.02);
      },
      sinksplash(M2, it) {
        M2.mat("glazeTile").box(it.w, it.h - 0.03, 0.014, 0, 0, 7e-3, "lrtf", 0.18);
        M2.mat("trim").box(it.w, 0.03, 0.03, 0, it.h - 0.03, 0.015);
      },
      platerack(M2, it) {
        const w = it.w, d = it.d;
        M2.mat("oak");
        for (const y of [0, 0.3]) M2.box(w, 0.025, d, 0, y, 0);
        for (const x of [-w / 2 + 0.012, -0.36, 0.36, w / 2 - 0.012]) M2.box(0.024, 0.58, d, x, 0, 0);
        M2.box(w, 0.024, d, 0, 0.58, 0);
        M2.molding(
          [[0, 0], [0.03, 0.04], [0.03, 0.055], [0, 0.055]],
          [[-w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2]],
          0.6,
          false,
          0.5
        );
        M2.box(w, 2e-3, d, 0, 0.652, 0, "t");
        for (let i = 0; i < 9; i++) {
          const x = -0.29 + i * 0.073;
          M2.mat("oak").cyl(5e-3, 5e-3, 0.275, 5, x - 0.036, 0.025, 0.08, false);
          M2.at(
            x,
            0.15,
            -0.01,
            0,
            () => M2.tilt(
              2,
              -T8 + 0.12,
              () => M2.mat(i % 4 === 2 ? "cobalt" : "porcelain").lathe([[0.07, 0], [0.12, 0.016], [0, 8e-3]], 12)
            )
          );
        }
        for (const s2 of [-1, 1])
          for (let i = 0; i < 3; i++) {
            const x = s2 * 0.68 + (i - 1) * 0.17;
            cup(M2, x, 0.025, 0.02, 0.04, 0.08);
            M2.tube(
              [[x + 0.034, 0.065, 0.02], [x + 0.062, 0.06, 0.02], [x + 0.058, 0.03, 0.02], [x + 0.032, 0.026, 0.02]],
              5e-3,
              4
            );
          }
        for (let i = 0; i < 3; i++)
          M2.mat("porcelain").lathe([[0.045, 0], [0.1, 0.06], [0.09, 0.055], [0, 0.02]], 14, -0.68, 0.325 + i * 0.026, 0);
        jug(M2, 0.6, 0.325, 0, 0.21, "cobalt");
        jug(M2, 0.82, 0.325, 0, 0.17, "porcelain");
        pot2(M2, 0, 0.325, 0, 0.1, 0.11);
      },
      // Остров: по бокам тумбы, посередине сквозная для взгляда ниша с корзинами.
      island(M2, it) {
        const d = it.d, mat = "cabinetBlue", bd = d - 0.1;
        top(M2, it.w, d, CH, "butcher");
        for (const s2 of [-1, 1])
          for (const [ry, kind] of [
            [0, "mix"],
            [Math.PI, "drawers"]
          ])
            M2.at(s2 * 0.98, 0, 0, ry, () => M2.at(0, 0, bd / 4, 0, () => base(M2, mat, -0.44, bd / 2, [[0.88, kind]])));
        for (const s2 of [-1, 1])
          M2.at(s2 * 1.42, 0, 0, s2 * T8, () => {
            for (const x of [-0.26, 0.26]) {
              M2.mat(mat);
              panelFrame(M2, x - 0.2, 0.18, x + 0.2, CH - 0.12, 1e-3, 0.03, 0.012);
            }
          });
        M2.mat("iron").box(1.08, 0.1, bd - 0.14, 0, 0, 0, "kf");
        M2.mat(mat).box(1.08, 0.03, bd - 0.04, 0, 0.1, 0, "tkf");
        M2.box(1.08, 0.78, 0.02, 0, 0.1, 0, "kf");
        M2.mat("oak").box(1.08, 0.025, bd - 0.06, 0, 0.48, 0, "tbkf");
        M2.mat(mat);
        for (const s2 of [-1, 1]) M2.box(1.08, 0.05, 0.02, 0, CH - 0.09, s2 * (bd / 2 - 0.02), "bkf");
        for (const q of [-1, 1])
          M2.at(0, 0, 0, q > 0 ? 0 : Math.PI, () => {
            basket(M2, 0.44, 0.24, 0.32, -0.27, 0.13, 0.27);
            basket(M2, 0.44, 0.24, 0.32, 0.27, 0.13, 0.27);
            pot2(M2, -0.32, 0.505, 0.26, 0.13, 0.13);
            if (q > 0) pot2(M2, 0.03, 0.505, 0.26, 0.11, 0.1, "enamel");
            for (let i = 0; i < 3; i++)
              M2.mat("porcelain").lathe(
                [[0.06, 0], [0.13, 0.07], [0.12, 0.062], [0, 0.012]],
                14,
                0.35,
                0.505 + i * 0.03,
                0.26
              );
          });
      },
      islandthings(M2) {
        M2.at(-0.95, 0, 0.12, 0.15, () => {
          M2.mat("oak").rbox(0.52, 0.028, 0.32, 0.01, 0, 0, 0, 0, 1);
          M2.at(-0.05, 0.028, 0, 0.35, () => {
            M2.mat("bread").surface(
              (a, t) => {
                const u = 0.985 * (2 * t - 1), k = Math.sqrt(1 - u * u) ** 0.7, q = a * 2 * Math.PI;
                return [u * 0.17, Math.max(0, 0.03 + 0.055 * k * Math.sin(q)), -0.06 * k * Math.cos(q)];
              },
              14,
              9,
              0.3,
              0.3
            );
            M2.mat("grain");
            for (const x of [-0.08, -0.03, 0.02, 0.07])
              M2.tube([[x - 0.012, 0.076, -0.032], [x, 0.086, 0], [x + 0.012, 0.076, 0.032]], 5e-3, 5);
          });
          M2.at(0.18, 0.028, 0.03, -0.1, () => {
            M2.mat("steel").box(0.028, 3e-3, 0.19, 0, 2e-3, -0.04, flat2, 1);
            M2.mat("ebony").box(0.024, 0.014, 0.11, 0, 0, 0.11, flat2, 1);
          });
        });
        M2.at(0.02, 0, -0.05, 0, () => {
          M2.mat("enamel").lathe(
            [[0, 0], [0.07, 0], [0.15, 0.06], [0.185, 0.115], [0.176, 0.112], [0.14, 0.065], [0, 0.03]],
            22
          );
          for (let i = 0; i < 7; i++) {
            const a = i * 1.257, q = i < 5 ? 0.08 : 0.03;
            M2.mat("lemon").ball(0.036, 7, Math.cos(a) * q, i < 5 ? 0.09 : 0.135, Math.sin(a) * q, 0.9);
          }
        });
        herbPot(M2, 1.16, 0, -0.18, 41, 1.45);
        herbPot(M2, 0.98, 0, -0.26, 42, 1.25);
        M2.at(0.75, 0, 0.12, 0, () => {
          M2.mat("marble").lathe(
            [[0, 0], [0.05, 0], [0.05, 0.02], [0.075, 0.09], [0.066, 0.09], [0.045, 0.03], [0, 0.026]],
            18
          );
          M2.tilt(
            2,
            -0.5,
            () => M2.lathe([[0, 0.03], [0.016, 0.035], [0.01, 0.07], [0.012, 0.15], [0, 0.16]], 10)
          );
        });
      },
      table(M2, it) {
        M2.mat("oak");
        tabletop(M2, circle(0.7, 36), it.h - 0.035, it.h, 3);
        M2.lathe(
          [[0.05, 0.14], [0.085, 0.18], [0.085, 0.24], [0.045, 0.32], [0.07, 0.48], [0.04, 0.58], [0.2, 0.725]],
          13
        );
        for (let i = 0; i < 4; i++)
          M2.at(
            0,
            0,
            0,
            i * T8,
            () => M2.tube(
              [[0, 0.2, 0.04], [0, 0.17, 0.16], [0, 0.07, 0.3], [0, 0.026, 0.38]],
              [0.036, 0.034, 0.028, 0.026],
              8
            )
          );
        M2.at(0, it.h, 0, 0, () => {
          jug(M2, 0.03, 0, -0.02, 0.2, "cobalt");
          crown(M2, "herb", [0.03, 0.29, -0.02], [0.13, 0.11, 0.13], 24, 0.12, 55);
          const r = seeded(8);
          for (let i = 0; i < 8; i++) {
            const a = i * 2.4;
            M2.mat(i % 2 ? "petalB" : "petalC").ball(
              0.02 + r() * 8e-3,
              7,
              0.03 + Math.cos(a) * 0.09,
              0.3 + r() * 0.09,
              -0.02 + Math.sin(a) * 0.09
            );
          }
          for (const a of [0.5, 3.64])
            M2.at(-Math.sin(a) * 0.48, 0, -Math.cos(a) * 0.48, a, () => {
              plate(M2, 0.11, 0, 0, 0, 18);
              M2.mat("porcelain").lathe(
                [[0, 0], [0.026, 0], [0.042, 0.03], [0.045, 0.07], [0.041, 0.07], [0.036, 0.03], [0, 0.014]],
                14,
                -0.19,
                0,
                0.05
              );
            });
        });
      },
      // Дубовый стул с решётчатой спинкой; лицо — к +z.
      chair(M2) {
        M2.mat("oak");
        for (const x of [-0.17, 0.17]) {
          M2.lathe([[0.013, 0], [0.019, 0.12], [0.016, 0.24], [0.02, 0.43]], 6, x, 0, 0.17);
          M2.tube(
            [[x, 0, -0.21], [x, 0.44, -0.17], [x, 0.66, -0.185], [x * 0.96, 0.89, -0.22]],
            [0.014, 0.018, 0.016, 0.012],
            6
          );
          M2.tube([[x, 0.2, 0.17], [x, 0.2, -0.19]], 9e-3, 5);
        }
        M2.tube([[-0.17, 0.2, 0], [0.17, 0.2, 0]], 9e-3, 5);
        M2.rbox(0.42, 0.035, 0.4, 0.014, 0, 0.43, 5e-3, 0, 1);
        M2.mat("wicker").box(0.32, 2e-3, 0.3, 0, 0.4645, 0.01, "t");
        M2.mat("oak");
        const rail2 = (y, h) => {
          for (const q of [1, -1])
            M2.surface(
              (a, t) => {
                const u = q > 0 ? a : 1 - a;
                return [
                  (u - 0.5) * 0.33,
                  y + h * t,
                  -0.19 - (y - 0.6) * 0.12 - 0.028 * Math.sin(Math.PI * u) + q * 7e-3 - h * t * 0.12
                ];
              },
              8,
              1,
              0.33,
              h
            );
        };
        rail2(0.8, 0.075);
        rail2(0.56, 0.045);
        for (const x of [-0.09, -0.03, 0.03, 0.09])
          M2.tube([[x, 0.6, -0.215], [x, 0.7, -0.225], [x, 0.81, -0.24]], 7e-3, 4);
      },
      tallL(M2, it) {
        tall(M2, it);
        const w = it.w, z = it.d / 2 - 0.03;
        for (const s2 of [-1, 1]) {
          const a = s2 < 0 ? -w / 2 + 0.01 : 0, b2 = a + w / 2 - 0.01;
          front2(M2, "cabinet", a, 0.11, b2, 0.9, z, s2 < 0 ? "r" : "l", 0.8);
          front2(M2, "cabinet", a, 0.91, b2, 2.36, z, s2 < 0 ? "r" : "l", 1.06);
        }
      },
      tallR(M2, it) {
        tall(M2, it);
        const w = it.w, z = it.d / 2 - 0.03;
        front2(M2, "cabinet", -w / 2 + 0.01, 0.11, 0, 0.6, z, "r", 0.5);
        front2(M2, "cabinet", 0, 0.11, w / 2 - 0.01, 0.6, z, "l", 0.5);
        for (const s2 of [-1, 1])
          front2(
            M2,
            "cabinet",
            s2 < 0 ? -w / 2 + 0.01 : 0,
            1.84,
            s2 < 0 ? 0 : w / 2 - 0.01,
            2.36,
            z,
            s2 < 0 ? "r" : "l",
            1.94
          );
        for (const s2 of [-1, 1]) M2.mat("cabinet").box(0.2, 1.22, 0.02, s2 * (w / 2 - 0.11), 0.61, z + 0.01, "lrtbf");
        for (const [y0, h] of [[0.62, 0.62], [1.26, 0.56]]) {
          M2.mat("steel").box(0.7, h - 0.02, 0.024, 0, y0, z + 0.012, "lrtbf");
          M2.mat("ovenGlass").box(0.6, h - 0.24, 4e-3, 0, y0 + 0.05, z + 0.025, "lrtf", 1);
          M2.box(0.66, 0.09, 4e-3, 0, y0 + h - 0.125, z + 0.025, "f", 1);
          M2.mat("gold").tube(
            [
              [-0.27, y0 + h - 0.16, z + 0.026],
              [-0.27, y0 + h - 0.16, z + 0.07],
              [0.27, y0 + h - 0.16, z + 0.07],
              [0.27, y0 + h - 0.16, z + 0.026]
            ],
            9e-3,
            7
          );
          for (const x of [-0.2, 0.2])
            M2.at(
              x,
              y0 + h - 0.08,
              z + 0.028,
              0,
              () => M2.tilt(
                0,
                T8,
                () => M2.lathe([[0.022, 0], [0.019, 0.022], [0, 0.024]], 12)
              )
            );
        }
      },
      coffee(M2, it) {
        const w = it.w;
        base(M2, "cabinet", -w / 2, it.d, [
          [0.72, "mix"],
          [0.48, "drawers"],
          [0.48, "drawers"],
          [0.48, "drawers"],
          [0.72, "mix"]
        ]);
        top(M2, w, it.d);
        M2.mat("glazeTile").box(w, 0.58, 0.014, 0, CH, -it.d / 2 + 7e-3, "f", 0.18);
        M2.at(-0.1, CH, -0.06, 0, () => {
          M2.mat("steel").rbox(0.52, 0.05, 0.36, 0.015, 0, 0.02, 0, 0, 1);
          M2.mat("gold").rbox(0.56, 0.16, 0.24, 0.05, 0, 0.27, -0.04, 0, 2);
          M2.mat("steel").box(0.46, 0.21, 0.12, 0, 0.065, -0.1, "lrf");
          M2.mat("gold").box(0.5, 0.012, 0.22, 0, 0.44, -0.04);
          for (const s2 of [-1, 1]) {
            M2.mat("steel").cyl(0.036, 0.036, 0.09, 14, s2 * 0.13, 0.2, 0.07);
            M2.tube(
              [[s2 * 0.13, 0.215, 0.1], [s2 * 0.13, 0.205, 0.2]],
              [0.01, 0.014],
              7
            );
            M2.mat("ebony").tube(
              [[s2 * 0.13, 0.29, 0.08], [s2 * 0.13, 0.4, 0.13], [s2 * 0.13, 0.48, 0.14]],
              [8e-3, 9e-3, 0.014],
              7
            );
            cup(M2, s2 * 0.13, 0.071, 0.09, 0.034, 0.05);
            cup(M2, s2 * 0.06, 0.452, -0.03, 0.034, 0.05);
          }
        });
        M2.at(0.5, CH, -0.1, 0, () => {
          M2.mat("iron").lathe([[0, 0], [0.06, 0], [0.055, 0.17], [0.04, 0.2], [0, 0.2]], 16);
          M2.mat("wineglass").lathe([[0.04, 0.2], [0.07, 0.34]], 16);
          M2.mat("bark").lathe([[0.038, 0.205], [0.058, 0.29], [0, 0.295]], 14);
        });
        M2.at(-0.95, CH, -0.06, 0, () => {
          M2.mat("oak").rbox(0.42, 0.21, 0.25, 0.03, 0, 0, 0, 0, 1);
          M2.mat("oak").box(0.36, 0.14, 8e-3, 0, 0.03, 0.127, "lrtbf");
          M2.mat("gold").ball(0.012, 8, 0, 0.13, 0.138);
        });
        for (const [i, x] of [0.84, 0.97, 1.1, 1.23].entries())
          jar(M2, x, CH, -0.12, 0.26 - i * 0.035, 0.056, ["grain", "spice", "grain", "bark"][i]);
      },
      // Навесные шкафчики: рамы без глухих филёнок, за стеклом настоящие полки.
      uppers(M2, it) {
        const w = it.w, d = it.d, h = it.h, n2 = 4, q = w / n2, zb = -d / 2;
        M2.mat("cabinet").box(w, 0.02, d, 0, 0, 0, "btf");
        M2.box(w, 0.02, d, 0, h - 0.1, 0, "btf");
        M2.box(w, h - 0.1, 0.01, 0, 0, zb + 5e-3, "f");
        for (let i = 0; i <= n2; i++)
          M2.box(0.02, h - 0.1, d - 0.02, -w / 2 + 0.01 + i * (w - 0.02) / n2, 0, -0.01, "lrf");
        M2.box(w - 0.02, 0.018, d - 0.06, 0, 0.42, -0.02, "btf");
        M2.molding(
          [[0, 0], [0.015, 0], [0.045, 0.055], [0.045, 0.08], [0, 0.1]],
          [[-w / 2, d / 2], [w / 2, d / 2]].reverse(),
          h - 0.1,
          false,
          0.5
        );
        for (let i = 0; i < n2; i++) {
          const a = -w / 2 + i * q + 3e-3, b2 = a + q - 6e-3, z = d / 2 + 8e-3, f = 0.055, m = (a + b2) / 2;
          M2.mat("cabinet");
          for (const x of [a + f / 2, b2 - f / 2]) M2.box(f, h - 0.11, 0.02, x, 5e-3, z, "lrkf");
          for (const y of [5e-3, h - 0.105 - f]) M2.box(q - 2 * f, f, 0.02, m, y, z, "btkf");
          M2.box(0.018, h - 0.22, 0.014, m, 0.06, z, "lrf");
          M2.box(q - 2 * f, 0.018, 0.014, m, 0.42, z, "btf");
          M2.mat("glass").box(q - 2 * f, h - 0.22, 3e-3, m, 0.06, z, "f", 1);
          M2.mat("gold").ball(0.012, 6, i % 2 ? a + 0.028 : b2 - 0.028, 0.13, z + 0.022);
          for (const y of [0.02, 0.438]) {
            const k = (i + (y > 0.1 ? 1 : 0)) % 3;
            if (k === 0) for (const s2 of [-1, 1]) stack(M2, 0.11, 2, m + s2 * 0.15, y, -0.02, 11);
            else if (k === 1)
              for (let j = 0; j < 4; j++) cup(M2, m - 0.23 + j * 0.15, y, j % 2 ? 0.05 : -0.04, 0.045, 0.09, 8);
            else {
              M2.mat("porcelain").lathe([[0.06, 0], [0.13, 0.09], [0.12, 0.085], [0, 0.02]], 14, m - 0.12, y, 0);
              jug(M2, m + 0.15, y, 0, 0.23, i % 2 ? "cobalt" : "porcelain");
            }
          }
        }
      },
      dresser(M2, it) {
        const w = it.w, d = it.d, h = it.h, r = seeded(88), t = 0.035, n2 = 3, bw = (w - t * (n2 + 1)) / n2, zb = -d / 2;
        base(
          M2,
          "cabinet",
          -w / 2,
          d,
          [
            [w / 3, "mix"],
            [w / 3, "mix"],
            [w / 3, "mix"]
          ],
          0.8
        );
        M2.mat("oak");
        slab(M2, w, d, 0.835);
        const ud = 0.3, zc = zb + ud / 2;
        M2.mat("oak");
        M2.box(w - 0.02, h - 0.9, 0.012, 0, 0.835, zb + 6e-3, "f");
        for (let i = 0; i <= n2; i++) M2.box(t, h - 0.835 - 0.07, ud, -w / 2 + t / 2 + i * (bw + t), 0.835, zc, "lrkf");
        const S5 = [0.835, 1.25, 1.6, 1.93];
        for (const y of S5.slice(1)) M2.box(w - 2 * t, 0.025, ud - 0.02, 0, y, zc - 5e-3, "btf");
        M2.box(w, 0.02, ud, 0, h - 0.07, zc, "btf");
        M2.molding(
          [[0, 0], [0.035, 0.04], [0.035, 0.05], [0, 0.05]],
          [[-w / 2, zb], [-w / 2, zb + ud], [w / 2, zb + ud], [w / 2, zb]],
          h - 0.05,
          false,
          0.6
        );
        M2.box(w, 2e-3, ud, 0, h - 2e-3, zc, "t");
        const fills = ["grain", "spice", "bark", "lemon", "grain"];
        for (let i = 0; i < n2; i++)
          for (let k = 0; k < 4; k++) {
            const c = -w / 2 + t + bw / 2 + i * (bw + t), y = S5[k] + (k ? 0.025 : 0), kind = (i * 2 + k) % 4;
            if (kind === 0) {
              for (let j = 0; j < 4; j++)
                jar(
                  M2,
                  c - 0.27 + j * 0.18,
                  y,
                  zc - 0.01,
                  0.2 + 0.045 * ((j * 2 + i) % 3) * (k ? 0.6 : 1),
                  0.056,
                  fills[(j + i + k) % 5]
                );
            } else if (kind === 1) {
              basket(M2, 0.32, 0.19, 0.22, c - 0.19, y, zc);
              basket(M2, 0.32, 0.19, 0.22, c + 0.19, y, zc);
            } else if (kind === 2) {
              let x = c - bw / 2 + 0.03;
              while (x < c + 0.06) {
                const th = 0.022 + r() * 0.025;
                M2.mat("book" + (1 + Math.floor(r() * 5))).box(
                  th * 0.94,
                  0.2 + r() * 0.05,
                  0.18,
                  x + th / 2,
                  y,
                  zc - 0.03,
                  "lrtf",
                  0.5
                );
                x += th;
              }
              pot2(M2, c + 0.23, y, zc, 0.095, 0.1);
            } else {
              for (let j = 0; j < 2; j++)
                M2.mat("enamel").lathe(
                  [[0.06, 0], [0.12, 0.07], [0.11, 0.065], [0, 0.02]],
                  13,
                  c - 0.2,
                  y + j * 0.026,
                  zc
                );
              for (const x of [0.17]) {
                M2.mat("copper").lathe([[0.07, 0], [0.085, 0.02], [0.05, 0.14], [0, 0.15]], 13, c + x, y, zc);
              }
            }
          }
      },
      wine(M2, it) {
        const w = it.w, d = it.d, h = it.h;
        M2.mat("oak").box(w, 0.06, d - 0.03, 0, 0, 0, "lrkf");
        for (const s2 of [-1, 1]) M2.box(0.03, h - 0.06, d, s2 * (w / 2 - 0.015), 0.06, 0, "lrkf");
        slab(M2, w, d, h);
        M2.box(w - 0.04, h - 0.1, 0.01, 0, 0.06, -d / 2 + 0.01, "f");
        const nx = 6, ny = 6, cw = (w - 0.06) / nx, ch = (h - 0.1) / ny;
        for (let j = 0; j < ny; j++) M2.box(w - 0.06, 0.014, d - 0.02, 0, 0.06 + j * ch, 0, "tf", 0.6);
        for (let i = 1; i < nx; i++) M2.box(0.012, h - 0.1, d - 0.03, -w / 2 + 0.03 + i * cw, 0.06, -0.01, "lrf", 0.6);
        const r = seeded(17);
        for (let j = 0; j < ny; j++)
          for (let i = 0; i < nx; i++) {
            if (r() < 0.38) continue;
            const x = -w / 2 + 0.03 + (i + 0.5) * cw, y = 0.076 + j * ch + 0.04;
            M2.at(
              x,
              y,
              0.024,
              0,
              () => M2.tilt(0, T8, () => {
                M2.mat("bottle").lathe([[0.039, 0.04], [0.015, 0.09]], 6);
                M2.mat(r() < 0.5 ? "gold" : "velvetRed").lathe([[0.0155, 0.085], [0.0155, 0.15], [0, 0.152]], 5);
              })
            );
          }
      },
      herbs(M2) {
        for (const [i, x] of [-0.34, 0, 0.34].entries()) herbPot(M2, x, 0, 0, 60 + i, 1.1 + 0.15 * (i % 2));
      },
      radiator(M2, it) {
        const n2 = 11;
        M2.mat("trim");
        for (let i = 0; i < n2; i++) {
          const x = -it.w / 2 + 0.05 + i * (it.w - 0.1) / (n2 - 1);
          for (const z of [-0.035, 0.035])
            M2.lathe([[0.025, 0.06], [0.025, it.h - 0.05]], 6, x, 0, z);
        }
        M2.rbox(it.w - 0.02, 0.07, 0.13, 0.03, 0, it.h - 0.08, 0, 0, 1);
        M2.rbox(it.w - 0.02, 0.06, 0.13, 0.025, 0, 0.06, 0, 0, 1);
        for (const s2 of [-1, 1]) M2.box(0.03, 0.07, 0.1, s2 * (it.w / 2 - 0.12), 0, 0);
        M2.mat("gold").lathe([[0, 0], [0.02, 0], [0.02, 0.04], [0, 0.05]], 10, it.w / 2 - 0.01, 0.12, 0);
      },
      // Римская штора, поднятая складками под карниз.
      blind(M2, it) {
        const w = it.w, h = it.h;
        M2.mat("trim").box(w + 0.04, 0.04, 0.07, 0, h - 0.04, 0.065);
        M2.mat("linen").surface(
          (a, t) => [
            (a - 0.5) * w,
            (h - 0.04) * t + 0.012 * Math.sin(Math.PI * a) * (t - 1),
            0.06 + 0.045 * (1 - t * 0.6) * Math.abs(Math.sin(t * Math.PI * 4))
          ],
          3,
          18,
          w,
          h * 1.4
        );
      },
      pendant(M2, it) {
        M2.at(0, it.h, 0, 0, () => pendant(M2, it.h - 0.21, 0.155));
      },
      pendantBig(M2, it) {
        M2.at(0, it.h, 0, 0, () => pendant(M2, it.h - 0.33, 0.24));
      }
    },
    lamps: [
      ...[6.9, 7.9, 8.9].map((x, i) => ({
        id: "kitchen-pendant-" + (i + 1),
        pos: [x, 2.05, -6.1],
        color: [1, 0.78, 0.52],
        power: 1.7,
        r: 0.1
      })),
      { id: "kitchen-pendant-table", pos: [BT[0], 1.9, BT[1]], color: [1, 0.78, 0.52], power: 2.2, r: 0.14 },
      { id: "kitchen-hood-light", pos: [7.9, 1.74, -8.6], color: [1, 0.82, 0.6], power: 0.9, r: 0.05 },
      { id: "kitchen-counter-light", pos: [9.4, 1.46, -0.36], color: [1, 0.82, 0.6], power: 0.8, r: 0.05 }
    ],
    views: [
      { id: "kitchen", title: "Кухня", at: [5, -1.45], look: [9.2, 1.12, -6.3], sees: "kitchen-island" },
      { id: "kitchen-stove", title: "У плиты", at: [9.95, -4.75], look: [7.7, 1.25, -8.6], sees: "kitchen-hood" },
      {
        id: "kitchen-table",
        title: "От сада к столовой",
        at: [5.7, -7.3],
        look: [9.7, 1.05, -2],
        sees: "kitchen-coffee"
      }
    ],
    loci: [
      { id: "kitchen-1", title: "Полки с припасами", at: [4.3, 1.45, -3.3], view: "kitchen-table" },
      { id: "kitchen-2", title: "Плита под вытяжкой", at: [7.9, 1.35, -8.3], view: "kitchen" },
      { id: "kitchen-3", title: "Чаша с лимонами на острове", at: [7.92, 1.22, -6.15], view: "kitchen" },
      { id: "kitchen-4", title: "Мойка между окнами", at: [11.55, 1.42, -4.5], view: "kitchen" },
      { id: "kitchen-5", title: "Столик у окна", at: [BT[0], 1.3, BT[1]], view: "kitchen" }
    ]
  };
  function bottle0(M2, x, z, h, mat) {
    M2.mat(mat).lathe(
      [[0, 0], [0.032, 0], [0.033, h * 0.62], [0.012, h * 0.78], [0.012, h * 0.94], [0, h * 0.94]],
      12,
      x,
      CH,
      z
    );
    M2.mat("oak").cyl(9e-3, 0.011, h * 0.07, 8, x, CH + h * 0.94, z);
  }
  function tall(M2, it) {
    const w = it.w, d = it.d, h = it.h, z = d / 2 - 0.03;
    M2.mat("iron").box(w - 0.02, 0.1, d - 0.12, 0, 0, -0.03, "lrf");
    M2.mat("cabinet").box(w, h - 0.2, d - 0.03, 0, 0.1, -0.015, "lrkf");
    M2.molding(
      [[0, 0], [0.015, 0], [0.045, 0.055], [0.045, 0.08], [0, 0.1]],
      [[-w / 2, -d / 2], [-w / 2, z], [w / 2, z], [w / 2, -d / 2]],
      h - 0.1,
      false,
      0.5
    );
    M2.box(w, 2e-3, d - 0.03, 0, h - 2e-3, -0.015, "t");
  }

  // src/rooms/bath.js
  var T9 = Math.PI / 2;
  var UP4 = 3.6;
  var windowsOf7 = [[5.9, -8.925, 0], [9.9, -8.925, 0], [12.05, -2.6, -T9], [12.05, -6.4, -T9]];
  var sm2 = (t) => {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  };
  var oval = (a, n2) => {
    const s2 = Math.sin(a), c = Math.cos(a);
    return [Math.sign(s2) * Math.abs(s2) ** (2 / n2), Math.sign(c) * Math.abs(c) ** (2 / n2)];
  };
  function shell2(M2, rows, nu, nv, n2 = 2.3) {
    const at = (t, k) => {
      const x = Math.max(0, Math.min(1, t)) * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(x)), f = x - i, g2 = (j) => rows[Math.max(0, Math.min(rows.length - 1, j))][k] || 0, a = g2(i - 1), b2 = g2(i), c = g2(i + 1), d = g2(i + 2);
      return b2 + 0.5 * f * (c - a + f * (2 * a - 5 * b2 + 4 * c - d + f * (3 * (b2 - c) + d - a)));
    };
    M2.surface(
      (s2, t) => {
        const a = s2 * 2 * Math.PI, o = oval(a, n2);
        return [o[0] * at(t, 0), at(t, 2) + at(t, 4) * Math.abs(Math.cos(a)) ** 4, o[1] * at(t, 1) + at(t, 3)];
      },
      nu,
      nv,
      2,
      1
    );
  }
  function disc(M2, rx, rz, y, nu = 40, n2 = 2.3) {
    const b2 = M2.batch(), k = 4;
    for (let j = 0; j < k; j++) {
      const base3 = b2.pos.length / 3;
      for (let i = 0; i <= nu; i++) {
        const o = oval(i / nu * 2 * Math.PI, n2);
        for (const q of [j / k, (j + 1) / k])
          M2.v(b2, [o[0] * rx * q, y, o[1] * rz * q], [0, 1, 0], o[0] * rx * q, o[1] * rz * q);
      }
      for (let i = 0; i < nu; i++) {
        const a = base3 + i * 2;
        if (j) b2.idx.push(a, a + 1, a + 2);
        b2.idx.push(a + 2, a + 1, a + 3);
      }
    }
  }
  function towel(M2, mat, w, a, b2, r = 0.02) {
    const L = a + b2 + Math.PI * r;
    M2.mat(mat).surface(
      (s2, t) => {
        const q = t * L, x = (s2 - 0.5) * w;
        if (q < a) return [x, -a + q, r + 4e-3 * Math.sin(s2 * 17 + q * 6) * (1 - q / a)];
        if (q > a + Math.PI * r) return [x, -(q - a - Math.PI * r), -r];
        const h = (q - a) / r;
        return [x, r * Math.sin(h), r * Math.cos(h)];
      },
      10,
      22,
      w,
      L
    );
  }
  var roll = (M2, mat, x, y, z, r, L) => M2.mat(mat).at(
    x,
    y + r,
    z - L / 2,
    0,
    () => M2.tilt(
      0,
      T9,
      () => M2.at(
        0,
        0,
        0,
        0,
        () => M2.lathe(
          [
            [0, 0],
            [r * 0.9, 0],
            [r, 0.012],
            [r, L - 0.012],
            [r * 0.9, L],
            [r * 0.62, L - 6e-3],
            [r * 0.5, L],
            [r * 0.2, L - 6e-3],
            [0, L - 2e-3]
          ],
          14
        )
      )
    )
  );
  var stack2 = (M2, mats, x, y, z, w, d) => mats.forEach((m, i) => soft(M2.mat(m), w - i * 8e-3, 0.055, d, 0.024, x, y + i * 0.056, z));
  var candle = (M2, x, y, z, h = 0.09) => {
    M2.mat("petrol").lathe([[0, 0], [0.034, 0], [0.036, h * 0.75], [0.033, h * 0.75], [0.031, 0.01]], 14, x, y, z);
    M2.mat("paper").cyl(0.029, 0.029, h * 0.55, 12, x, y + 0.01, z);
  };
  var bath_default = {
    zone: "bath",
    text: "Ванна стоит там, где сходятся оси двери и двух окон. У западной стены раковины под большим зеркалом, у южной — душевая из тёмной плитки.",
    items: [
      { id: "bath-circle", type: "circle", x: 9.9, z: -6.4, w: 3.3, d: 3.3, h: 0.012, solid: false },
      { id: "bath-tub", title: "Ванна", type: "tub", x: 9.9, z: -6.4, w: 0.88, d: 1.82, h: 0.77 },
      {
        id: "bath-filler",
        title: "Напольный смеситель",
        type: "filler",
        x: 10.62,
        z: -6.4,
        ry: -T9,
        w: 0.3,
        d: 0.16,
        h: 1.05
      },
      {
        id: "bath-side",
        title: "Мраморный столик",
        type: "side",
        x: 9.02,
        z: -7.45,
        w: 0.4,
        d: 0.4,
        h: 0.5,
        round: true
      },
      { id: "bath-bench", title: "Банкетка у окон", type: "bench", x: 7.9, z: -8.62, w: 1.5, d: 0.48, h: 0.48 },
      { id: "bath-print-a", title: "Папоротники", type: "fern", x: 7.48, z: -8.89, y: 1.42, w: 0.64, d: 0.06, h: 0.86 },
      { id: "bath-print-b", title: "Папоротники", type: "fern", x: 8.32, z: -8.89, y: 1.42, w: 0.64, d: 0.06, h: 0.86 },
      { id: "bath-plant", title: "Фикус", type: "plant", x: 11.45, z: -8.32, w: 0.6, d: 0.6, h: 2.2, round: true },
      {
        id: "bath-chair",
        title: "Плетёное кресло",
        type: "chair",
        x: 11.2,
        z: -4.15,
        ry: -1.9,
        w: 0.84,
        d: 0.84,
        h: 0.82,
        round: true
      },
      { id: "shower", title: "Душевая", type: "shower", x: 11.25, z: -0.91, w: 1.6, d: 1.62, h: 2.4, solid: false },
      { id: "shower-glass-w", x: 10.45, z: -0.91, w: 0.05, d: 1.62, h: 2.1 },
      { id: "shower-glass-n", x: 11.61, z: -1.7, w: 0.88, d: 0.05, h: 2.1 },
      {
        id: "towel-rail",
        title: "Полотенцесушитель",
        type: "towelrail",
        x: 9.83,
        z: -0.17,
        y: 0.35,
        ry: Math.PI,
        w: 0.62,
        d: 0.14,
        h: 1.35
      },
      { id: "wc-screen-w", title: "Перегородка", type: "screen", x: 7.4, z: -0.96, w: 0.16, d: 1.72, h: 1.2 },
      { id: "wc-screen-n", title: "Перегородка", type: "screen", x: 7.86, z: -1.9, w: 1.08, d: 0.16, h: 1.2 },
      { id: "wc-screen-e", title: "Перегородка", type: "screen", x: 9.2, z: -1.04, w: 0.16, d: 1.88, h: 1.2 },
      { id: "wc-wall", type: "cistern", x: 8.3, z: -0.21, ry: Math.PI, w: 1.64, d: 0.22, h: 1.2 },
      { id: "wc", title: "Унитаз", type: "wc", x: 8.3, z: -0.61, ry: Math.PI, w: 0.38, d: 0.56, h: 0.46 },
      {
        id: "linen-shelf",
        title: "Стеллаж с полотенцами",
        type: "shelf",
        x: 5.75,
        z: -0.31,
        ry: Math.PI,
        w: 1.6,
        d: 0.4,
        h: 2.2
      },
      {
        id: "hamper",
        title: "Корзина для белья",
        type: "hamper",
        x: 4.2,
        z: -0.55,
        w: 0.48,
        d: 0.48,
        h: 0.62,
        round: true
      },
      {
        id: "washstand",
        title: "Тумба с двумя раковинами",
        type: "washstand",
        x: 4,
        z: -2.75,
        ry: T9,
        w: 2.2,
        d: 0.56,
        h: 1.02
      },
      {
        id: "bath-mirror",
        title: "Зеркало над раковинами",
        type: "mirror",
        x: 3.74,
        z: -2.75,
        y: 1.26,
        ry: T9,
        w: 1.9,
        d: 0.07,
        h: 1.3
      },
      { id: "bath-sconce-s", type: "sconce", x: 3.78, z: -1.55, y: 1.55, ry: T9, w: 0.16, d: 0.2, h: 0.5, solid: false },
      { id: "bath-sconce-n", type: "sconce", x: 3.78, z: -3.95, y: 1.55, ry: T9, w: 0.16, d: 0.2, h: 0.5, solid: false },
      { id: "bath-mat", type: "mat", x: 4.85, z: -2.75, ry: T9, w: 1.7, d: 0.7, h: 0.02, solid: false },
      {
        id: "bath-ottoman",
        title: "Круглый пуф",
        type: "ottoman",
        x: 7.4,
        z: -4.35,
        w: 1.1,
        d: 1.1,
        h: 0.46,
        round: true
      },
      {
        id: "bath-chandelier",
        title: "Люстра",
        type: "chandelier",
        x: 7.4,
        z: -4.35,
        y: 2.1,
        w: 0.95,
        d: 0.95,
        h: 1.2,
        solid: false
      },
      { id: "bath-blinds", type: "blinds", x: 0, z: 0, w: 8, d: 9, h: 2.85, solid: false },
      { id: "bath-panels", type: "panels", x: 0, z: 0, w: 8, d: 9, h: 1.2, solid: false }
    ],
    build: {
      // Мраморный круг в полу: место ванны читается ещё от двери.
      circle(M2, it) {
        const r = it.w / 2;
        M2.mat("enamelTub").lathe([[r, 0], [r, 8e-3], [r - 0.09, 81e-4]], 56);
        M2.mat("marble");
        const b2 = M2.batch(), base3 = b2.pos.length / 3, R3 = [1.56, 1.35, 1.15, 0.98, 0.84, 0.7, 0.56, 0.42, 0.25, 1e-3], N2 = 56;
        for (const q of R3)
          for (let i = 0; i <= N2; i++) {
            const a = i / N2 * 2 * Math.PI, x = Math.sin(a) * q, z = Math.cos(a) * q;
            M2.v(b2, [x, 8e-3, z], [0, 1, 0], x, -z);
          }
        for (let j = 0; j + 1 < R3.length; j++)
          for (let i = 0; i < N2; i++) {
            const k = base3 + j * (N2 + 1) + i;
            b2.idx.push(k, k + 1, k + N2 + 1, k + 1, k + N2 + 2, k + N2 + 1);
          }
      },
      // Ванна: внешняя эмаль, скруглённый борт и внутренняя чаша — разные поверхности, вода отдельно внутри.
      tub(M2) {
        M2.mat("gold");
        shell2(M2, [[0.262, 0.64, 0], [0.262, 0.64, 0.03], [0.245, 0.62, 0.05]], 40, 3);
        M2.mat("enamelTub");
        shell2(
          M2,
          [
            [0.24, 0.6, 0.045],
            [0.3, 0.69, 0.085],
            [0.36, 0.775, 0.2],
            [0.385, 0.825, 0.36],
            [0.392, 0.855, 0.5, 0, 0.09],
            [0.4, 0.872, 0.585, 0, 0.13]
          ],
          52,
          12
        );
        M2.mat("porcelain");
        shell2(
          M2,
          [
            [0.4, 0.872, 0.583, 0, 0.13],
            [0.426, 0.898, 0.588, 0, 0.13],
            [0.438, 0.91, 0.606, 0, 0.13],
            [0.43, 0.902, 0.626, 0, 0.13],
            [0.405, 0.877, 0.632, 0, 0.13],
            [0.382, 0.852, 0.616, 0, 0.13],
            [0.37, 0.832, 0.56, 0, 0.1],
            [0.355, 0.78, 0.42],
            [0.325, 0.69, 0.27],
            [0.25, 0.55, 0.185],
            [0.12, 0.3, 0.165],
            [0, 0, 0.162]
          ],
          52,
          30
        );
        M2.mat("bathWater");
        disc(M2, 0.364, 0.81, 0.485);
        M2.mat("gold").lathe([[0, 0], [0.03, 0], [0.028, 5e-3], [0, 7e-3]], 16, 0, 0.163, 0.1);
        M2.at(0, 0.638, 0.36, 0, () => {
          M2.mat("wood");
          for (const z of [-0.075, 0, 0.075]) soft(M2, 0.9, 0.018, 0.066, 6e-3, 0, 0, z);
          for (const x of [-0.3, 0.3]) M2.box(0.03, 0.012, 0.2, x, -0.012, 0);
          M2.at(0.06, 0.018, 0, 0.12, () => book(M2, "book3", 0.15, 0.022, 0.2));
          candle(M2, -0.22, 0.018, 0);
          soft(M2.mat("terry"), 0.1, 0.03, 0.17, 0.012, 0.27, 0.018, 0);
        });
        M2.at(0.418, 0.632, -0.28, T9, () => towel(M2, "terry", 0.42, 0.42, 0.16, 0.026));
      },
      // Напольный смеситель: две стойки, излив над водой, ручная лейка.
      filler(M2) {
        M2.mat("gold");
        for (const x of [-0.08, 0.08]) {
          M2.lathe(
            [[0, 0], [0.04, 0], [0.036, 0.012], [0.014, 0.022], [0.012, 0.74], [0.02, 0.76], [0.02, 0.8]],
            12,
            x,
            0,
            0
          );
          M2.tube(
            [[x, 0.79, 0], [x, 0.79, 0], [x, 0.84, 0]].slice(1),
            0.012,
            8
          );
          M2.at(x, 0.86, 0, 0.785, () => {
            M2.tube([[-0.035, 0, 0], [0, 0, 0], [0.035, 0, 0]], 7e-3, 6);
            M2.tube([[0, 0, -0.035], [0, 0, 0], [0, 0, 0.035]], 7e-3, 6);
            M2.ball(0.013, 8);
          });
        }
        M2.tube([[-0.1, 0.78, 0], [0, 0.78, 0], [0.1, 0.78, 0]], 0.018, 10);
        M2.tube(
          Array.from({ length: 12 }, (_, i) => {
            const a = i / 11 * Math.PI * 0.92;
            return [0, 0.8 + 0.17 * Math.sin(a) + 0.05 * Math.min(1, i / 3), 0.16 - 0.16 * Math.cos(a)];
          }),
          0.015,
          10
        );
        M2.tube(
          [
            [0.08, 0.76, -0.02],
            [0.085, 0.5, -0.04],
            [0.095, 0.38, -0.04],
            [0.115, 0.33, -0.035],
            [0.135, 0.38, -0.025],
            [0.145, 0.55, -0.01],
            [0.145, 0.86, 0]
          ],
          6e-3,
          6
        );
        M2.tube(
          [[0.145, 0.84, 0], [0.145, 0.95, 0.01], [0.145, 1, 0.03]],
          [9e-3, 0.01, 0.012],
          8
        );
        M2.at(
          0.145,
          1,
          0.04,
          0,
          () => M2.tilt(
            0,
            1,
            () => M2.lathe([[0, -0.012], [0.012, -0.012], [0.032, 0.02], [0.03, 0.026], [0, 0.026]], 14)
          )
        );
        M2.tube([[0.08, 0.86, 0], [0.11, 0.87, 0], [0.145, 0.87, 0]], 6e-3, 6);
      },
      side(M2) {
        M2.mat("marble").lathe(
          [
            [0, 0],
            [0.14, 0],
            [0.15, 0.02],
            [0.11, 0.07],
            [0.09, 0.22],
            [0.12, 0.42],
            [0.2, 0.47],
            [0.2, 0.49],
            [0.19, 0.5],
            [0, 0.5]
          ],
          26
        );
        candle(M2, 0.07, 0.5, 0.05, 0.11);
        candle(M2, 0.1, 0.5, -0.05, 0.07);
        M2.mat("porcelain").lathe(
          [[0, 0], [0.04, 0], [0.075, 0.03], [0.07, 0.03], [0.038, 8e-3], [0, 6e-3]],
          18,
          -0.07,
          0.5,
          0
        );
        M2.mat("terry").ball(0.034, 10, -0.07, 0.53, 0);
      },
      bench(M2) {
        M2.mat("woodDark");
        for (const x of [-0.66, 0.66])
          for (const z of [-0.18, 0.18])
            M2.lathe([[0.012, 0], [0.018, 0.05], [0.025, 0.34]], 8, x, 0, z);
        M2.box(1.42, 0.05, 0.42, 0, 0.32, 0);
        soft(M2.mat("linen"), 1.48, 0.12, 0.46, 0.045, 0, 0.36, 0, 0.012);
        stack2(M2, ["terry", "terryPetrol", "terry"], -0.42, 0.478, 0, 0.44, 0.32);
        M2.at(0.42, 0.48, -0.08, -0.15, () => M2.tilt(0, -0.35, () => pillow(M2, "terryPetrol", 0.42, 0.36, 0.13, 10)));
      },
      fern(M2, it) {
        M2.at(0, it.h / 2, -0.03, 0, () => framed(M2, it.w - 0.1, it.h - 0.1, "artFern", "gold", 0.05));
      },
      plant(M2) {
        M2.mat("porcelain").lathe(
          [
            [0, 0],
            [0.17, 0],
            [0.2, 0.03],
            [0.255, 0.25],
            [0.25, 0.4],
            [0.27, 0.42],
            [0.27, 0.45],
            [0.235, 0.45],
            [0.23, 0.4]
          ],
          24
        );
        M2.mat("soil").lathe([[0.232, 0.41], [0, 0.412]], 18);
        M2.mat("bark").tube(
          [[0, 0.4, 0], [0.03, 0.8, 0.02], [-0.03, 1.15, 0], [0, 1.6, 0.02]],
          [0.026, 0.022, 0.017, 0.01],
          7
        );
        M2.tube(
          [[0.02, 0.7, 0.01], [0.14, 1.05, -0.05], [0.2, 1.4, -0.06]],
          [0.014, 0.011, 7e-3],
          6
        );
        crown(M2, "leafOlive", [-0.02, 1.62, 0], [0.42, 0.52, 0.42], 190, 0.2, 15);
        crown(M2, "leafOlive", [0.16, 1.15, -0.04], [0.25, 0.25, 0.25], 50, 0.18, 16);
      },
      chair(M2) {
        M2.mat("woodDark");
        for (const x of [-0.22, 0.22])
          for (const z of [-0.2, 0.24])
            M2.lathe([[0.014, 0], [0.02, 0.18]], 8, x, 0, z);
        const a0 = 0.95;
        M2.mat("wickerBath").lathe([[0, 0.16], [0.36, 0.16], [0.37, 0.18], [0.37, 0.33], [0, 0.33]], 28);
        rail(
          M2,
          (s2) => {
            const a = a0 + s2 * 2 * (Math.PI - a0);
            return [Math.sin(a) * 0.37, Math.cos(a) * 0.37];
          },
          (s2) => 0.58 + 0.24 * sm2(1 - Math.abs(s2 - 0.5) * 2.4),
          0.06,
          0.18,
          40
        );
        for (const s2 of [-1, 1]) M2.cyl(0.031, 0.031, 0.375, 10, s2 * Math.sin(a0) * 0.37, 0.18, Math.cos(a0) * 0.37);
        M2.mat("linen").lathe([[0.28, 0.32], [0.315, 0.35], [0.31, 0.42], [0.2, 0.455], [0, 0.465]], 26);
        M2.at(0, 0.45, -0.16, 0.1, () => M2.tilt(0, -0.28, () => pillow(M2, "terryPetrol", 0.44, 0.34, 0.13, 10)));
      },
      // Душевая: поддон с бортиком, две стены тёмной плитки, стекло в латунной рамке; вход — слева от северного стекла.
      shower(M2, it) {
        const w = it.w, d = it.d, hx = w / 2, hz = d / 2, H3 = 2.4;
        M2.mat("marble").box(w, 0.03, d, 0, 0, 0, "lkt");
        M2.mat("zellige").box(w, H3, 0.02, 0, 0, hz - 0.01, "kt");
        M2.box(0.02, H3, d, hx - 0.01, 0, 0, "lt");
        M2.mat("gold").box(0.012, H3, 0.024, -hx + 0, 0, hz - 0.012, "lkf");
        M2.box(0.024, H3, 0.012, hx - 0.012, 0, -hz, "lk");
        M2.mat("iron").box(0.6, 4e-3, 0.05, 0.05, 0.029, hz - 0.12, "t");
        M2.mat("gold").box(0.62, 5e-3, 0.07, 0.05, 0.027, hz - 0.12, "lrkf");
        const pane = (L, h) => {
          M2.mat("glass").box(L - 0.04, h - 0.04, 0.01, 0, 0.03, 0, "kf", 0.6);
          M2.mat("gold");
          for (const s2 of [-1, 1]) M2.box(0.022, h, 0.026, s2 * (L / 2 - 0.011), 0.02, 0);
          M2.box(L, 0.022, 0.026, 0, h, 0);
          M2.box(L, 0.022, 0.026, 0, 0.02, 0);
        };
        M2.at(-hx, 0, 0, T9, () => pane(d - 0.03, 2.08));
        M2.at(hx - 0.45, 0, -hz + 0.02, 0, () => pane(0.88, 2.08));
        M2.tube([[-hx, 2.09, -hz + 0.02], [-hx + 0.35, 2.09, -hz + 0.02], [hx - 0.88, 2.09, -hz + 0.02]], 0.011, 8);
        M2.at(0.05, 0, hz - 0.02, Math.PI, () => {
          M2.mat("gold").at(
            0,
            2.2,
            0,
            0,
            () => M2.tilt(
              0,
              T9,
              () => M2.lathe([[0, 0], [0.035, 0], [0.035, 0.01], [0.012, 0.014]], 14)
            )
          );
          M2.tube([[0, 2.2, 0.01], [0, 2.21, 0.3], [0, 2.2, 0.5], [0, 2.14, 0.53]], 0.012, 8);
          M2.lathe(
            [[0, 0], [0.14, 0], [0.145, 6e-3], [0.14, 0.014], [0.03, 0.022], [0.014, 0.05], [0, 0.05]],
            28,
            0,
            2.09,
            0.53
          );
          M2.box(0.3, 0.05, 0.045, 0, 1.1, 0.03);
          for (const s2 of [-1, 1])
            M2.at(
              s2 * 0.17,
              1.125,
              0.03,
              0,
              () => M2.tilt(
                2,
                s2 * -T9,
                () => M2.lathe([[0, -0.02], [0.026, -0.02], [0.028, 0.03], [0, 0.034]], 12)
              )
            );
          M2.tube([[-0.3, 0.95, 0.045], [-0.3, 1.4, 0.045], [-0.3, 1.8, 0.045]], 9e-3, 8);
          for (const y of [0.97, 1.78])
            M2.tube([[-0.3, y, 0], [-0.3, y, 0.02], [-0.3, y, 0.045]], 9e-3, 6);
          M2.tube(
            [[-0.3, 1.52, 0.07], [-0.3, 1.63, 0.1], [-0.3, 1.7, 0.13]],
            [0.01, 0.011, 0.013],
            8
          );
          M2.at(
            -0.3,
            1.71,
            0.14,
            0,
            () => M2.tilt(
              0,
              0.9,
              () => M2.lathe(
                [[0, -0.02], [0.05, -0.012], [0.05, 0], [0.02, 0.016], [0, 0.018]].map(([r, y]) => [r, y]),
                16
              )
            )
          );
          M2.tube(
            [
              [-0.3, 1.52, 0.07],
              [-0.28, 1.1, 0.11],
              [-0.25, 0.88, 0.11],
              [-0.2, 0.8, 0.1],
              [-0.15, 0.85, 0.08],
              [-0.12, 0.95, 0.06],
              [-0.1, 1.1, 0.04]
            ],
            6e-3,
            6
          );
          soft(M2.mat("marble"), 0.42, 0.025, 0.13, 8e-3, -0.46 + 0.92, 1.05, 0.065);
          for (const [x, m, h] of [
            [0.36, "porcelain", 0.15],
            [0.46, "petrol", 0.17],
            [0.56, "porcelain", 0.12]
          ]) {
            M2.mat(m).lathe(
              [[0, 0], [0.028, 0], [0.03, 0.01], [0.03, h * 0.75], [0.012, h * 0.85], [0.012, h]],
              14,
              x,
              1.075,
              0.06
            );
            M2.mat("gold").cyl(0.013, 0.013, 0.02, 10, x, 1.075 + h, 0.06);
          }
        });
        M2.at(hx - 0.24, 0.03, hz - 0.3, 0, () => {
          M2.mat("wood");
          for (let i = 0; i < 4; i++) soft(M2, 0.34, 0.022, 0.07, 6e-3, 0, 0.4, -0.117 + i * 0.078);
          for (const x of [-0.14, 0.14]) {
            for (const z of [-0.11, 0.11]) M2.box(0.03, 0.4, 0.03, x, 0, z);
            M2.box(0.025, 0.03, 0.2, x, 0.12, 0);
          }
          roll(M2, "terry", 0.04, 0.422, 0, 0.05, 0.22);
        });
      },
      towelrail(M2, it) {
        const w = it.w, h = it.h;
        M2.mat("gold");
        for (const s2 of [-1, 1]) {
          M2.tube(
            [
              [s2 * w / 2, 0, 0.02],
              [s2 * w / 2, h / 2, 0.02],
              [s2 * w / 2, h, 0.02]
            ],
            0.014,
            8
          );
          for (const y of [0.1, h - 0.1])
            M2.tube(
              [
                [s2 * w / 2, y, -0.07],
                [s2 * w / 2, y, -0.02],
                [s2 * w / 2, y, 0.02]
              ],
              0.01,
              6
            );
          M2.ball(0.018, 8, s2 * w / 2, h, 0.02);
        }
        for (let i = 0; i < 7; i++) {
          const y = 0.1 + i * (h - 0.2) / 6;
          M2.tube([[-w / 2, y, 0.02], [0, y, 0.02], [w / 2, y, 0.02]], 9e-3, 7);
        }
        M2.at(-0.02, 0.1 + 5 * (h - 0.2) / 6, 0.02, 0, () => towel(M2, "terry", 0.46, 0.52, 0.4, 0.017));
        M2.at(0.03, 0.1 + 2 * (h - 0.2) / 6, 0.02, 0, () => towel(M2, "terryPetrol", 0.4, 0.34, 0.2, 0.017));
      },
      // Перегородка чуть выше пояса: плитка со швами и мраморная крышка.
      screen(M2, it) {
        const { w, d, h } = it;
        M2.mat("bathTile").box(w, h - 0.04, d);
        soft(M2.mat("marbleBand"), w + 0.04, 0.04, d + 0.04, 0.012, 0, h - 0.04, 0);
        if (it.id === "wc-screen-w") {
          M2.mat("gold").tube([[0.08, 0.72, 0.2], [0.13, 0.72, 0.2], [0.13, 0.72, 0.36]], 7e-3, 6);
          M2.mat("paper").at(0.135, 0.7, 0.21, 0, () => M2.tilt(0, T9, () => M2.cyl(0.05, 0.05, 0.11, 16)));
        }
        if (it.id === "wc-screen-n") {
          M2.at(-0.2, h, 0, 0, () => {
            M2.mat("petrol").lathe(
              [[0, 0], [0.06, 0], [0.075, 0.09], [0.08, 0.12], [0.07, 0.12], [0.065, 0.1], [0, 0.1]],
              18
            );
            crown(M2, "leafOlive", [0, 0.2, 0], [0.13, 0.13, 0.13], 60, 0.1, 31);
          });
        }
      },
      cistern(M2, it) {
        M2.mat("bathTile").box(it.w, it.h - 0.03, it.d, 0, 0, 0, "lrf");
        M2.mat("marbleBand").box(it.w, 0.03, it.d + 0.02, 0, it.h - 0.03, 0.01);
        soft(M2.mat("gold"), 0.22, 0.15, 0.012, 4e-3, 0, 0.84, it.d / 2 + 4e-3);
        M2.mat("porcelain");
        for (const s2 of [-1, 1]) soft(M2, 0.08, 0.1, 0.01, 4e-3, s2 * 0.047, 0.865, it.d / 2 + 0.012);
        stack2(M2, ["terry", "terryPetrol"], -0.5, it.h, 0, 0.3, 0.2);
        candle(M2, 0.5, it.h, 0);
      },
      wc(M2) {
        M2.mat("porcelain");
        shell2(
          M2,
          [
            [0.11, 0.2, 0, -0.03],
            [0.112, 0.2, 0.06, -0.03],
            [0.12, 0.205, 0.18, -0.02],
            [0.16, 0.24, 0.3, -5e-3],
            [0.182, 0.262, 0.385, 0.01],
            [0.184, 0.265, 0.4, 0.01]
          ],
          32,
          10,
          2.5
        );
        M2.box(0.24, 0.32, 0.12, 0, 0.08, -0.22);
        shell2(
          M2,
          [
            [0.188, 0.27, 0.402, 0.01],
            [0.19, 0.272, 0.412, 0.01],
            [0.19, 0.272, 0.432, 0.01],
            [0.182, 0.264, 0.444, 0.01],
            [0.1, 0.15, 0.45, 5e-3],
            [0, 0, 0.452, 0]
          ],
          32,
          10,
          2.5
        );
        M2.mat("gold");
        for (const s2 of [-1, 1])
          M2.tube([[s2 * 0.06, 0.43, -0.262], [s2 * 0.08, 0.43, -0.262], [s2 * 0.1, 0.43, -0.262]], 0.012, 8);
      },
      // Открытый стеллаж: полотенца стопками и валиками, корзины внизу.
      shelf(M2, it) {
        const { w, h, d } = it, t = 0.04;
        M2.mat("petrol");
        for (const x of [-w / 2 + t / 2, 0, w / 2 - t / 2]) M2.box(t, h - 0.16, d - 0.03, x, 0.08, -0.01);
        M2.box(w, h - 0.16, 0.015, 0, 0.08, -d / 2 + 0.01, "f");
        M2.box(w - 0.04, 0.08, d - 0.06, 0, 0, -0.02, "lrf");
        const ys = [0.08, 0.56, 0.98, 1.36, 1.72, h - 0.12];
        for (const y of ys) M2.box(w - 0.01, 0.03, d - 0.03, 0, y, -0.01);
        M2.molding(
          [[0, 0], [0.012, 0], [0.012, 0.02], [0.035, 0.05], [0.035, 0.09]],
          [
            [-w / 2 + 0.03, -d / 2],
            [-w / 2 + 0.03, d / 2 - 0.035],
            [w / 2 - 0.03, d / 2 - 0.035],
            [w / 2 - 0.03, -d / 2]
          ],
          h - 0.09,
          false,
          0.5
        );
        M2.box(w, 2e-3, d, 0, h - 2e-3, 0, "t");
        const L = -w / 4, R3 = w / 4;
        for (const x of [L, R3]) {
          soft(M2.mat("wickerBath"), 0.62, 0.3, 0.32, 0.03, x, 0.112, 0);
          soft(M2, 0.64, 0.045, 0.335, 0.02, x, 0.39, 0);
        }
        for (let i = 0; i < 4; i++) roll(M2, i % 2 ? "terry" : "terryPetrol", L - 0.225 + i * 0.15, 0.59, 0, 0.07, 0.3);
        for (let i = 0; i < 3; i++) roll(M2, "terry", L - 0.15 + i * 0.15, 0.71, 0, 0.07, 0.3);
        stack2(M2, ["terry", "terry", "terryPetrol", "terry", "terry"], R3, 0.59, 0, 0.5, 0.3);
        stack2(M2, ["terryPetrol", "terry", "terry", "terryPetrol"], L, 1.01, 0, 0.48, 0.3);
        M2.at(R3, 1.01, 0, 0, () => {
          M2.mat("porcelain").lathe(
            [[0, 0], [0.06, 0], [0.09, 0.06], [0.085, 0.16], [0.04, 0.22], [0.05, 0.25], [0.042, 0.25], [0, 0.2]],
            18,
            -0.14,
            0,
            0
          );
          M2.mat("crystal").lathe(
            [[0, 3e-3], [0.06, 3e-3], [0.062, 0.2], [0.057, 0.2], [0.054, 0.012]],
            16,
            0.16,
            0,
            0.02
          );
          M2.mat("terry");
          const r = seeded(9);
          for (let i = 0; i < 9; i++)
            M2.ball(0.024, 7, 0.16 + (r() - 0.5) * 0.05, 0.035 + i * 0.015, 0.02 + (r() - 0.5) * 0.05);
        });
        stack2(M2, ["terry", "terry", "terry"], R3, 1.39, 0, 0.46, 0.3);
        for (let i = 0; i < 3; i++)
          M2.mat(["porcelain", "petrol", "porcelain"][i]).lathe(
            [[0, 0], [0.032, 0], [0.034, 0.012], [0.034, 0.12], [0.014, 0.14], [0.014, 0.16], [0, 0.16]],
            14,
            L - 0.18 + i * 0.09,
            1.39,
            0.03
          );
        M2.mat("porcelain").lathe(
          [[0, 0], [0.05, 0], [0.11, 0.05], [0.105, 0.05], [0.045, 8e-3], [0, 8e-3]],
          20,
          L + 0.18,
          1.39,
          0.02
        );
        soft(M2.mat("wickerBath"), 0.44, 0.2, 0.28, 0.03, L, 1.75, 0);
        stack2(M2, ["terryPetrol", "terry"], R3, 1.75, 0, 0.44, 0.3);
      },
      hamper(M2) {
        M2.mat("wickerBath").lathe(
          [[0, 0], [0.19, 0], [0.2, 0.02], [0.23, 0.5], [0.24, 0.51], [0.24, 0.55], [0.22, 0.575], [0.05, 0.6], [0, 0.6]],
          26
        );
        M2.mat("woodDark").ball(0.024, 10, 0, 0.612, 0);
      },
      washstand(M2, it) {
        const w = it.w, d = it.d, f = d / 2 - 0.04, y0 = 0.2;
        M2.mat("gold");
        for (const x of [-1.02, 0, 1.02])
          for (const z of [-0.2, 0.2])
            M2.lathe([[0.012, 0], [0.018, 0.02], [0.022, y0]], 8, x, 0, z);
        M2.mat("petrol").box(w - 0.06, 0.6, d - 0.06, 0, y0, -0.01);
        soft(M2.mat("marble"), w, 0.04, d, 0.012, 0, 0.8, 0);
        M2.box(w, 0.1, 0.02, 0, 0.84, -d / 2 + 0.01);
        for (const s2 of [-1, 1]) {
          for (const q of [-1, 1])
            front(M2, "petrol", s2 * 0.74 + q * 0.165, y0 + 0.03, f - 0.01, 0.32, 0.54, [-q * 0.12], 0.8);
        }
        for (const [y, h] of [[0.23, 0.17], [0.41, 0.17], [0.59, 0.18]])
          front(M2, "petrol", 0, y, f - 0.01, 0.78, h, [-0.2, 0.2]);
        for (const s2 of [-1, 1])
          M2.at(s2 * 0.6, 0.84, 0.03, 0, () => {
            M2.mat("porcelain").lathe(
              [
                [0, 0],
                [0.09, 0],
                [0.1, 0.01],
                [0.15, 0.05],
                [0.19, 0.11],
                [0.205, 0.165],
                [0.2, 0.172],
                [0.192, 0.165],
                [0.175, 0.11],
                [0.135, 0.055],
                [0.08, 0.03],
                [0, 0.024]
              ],
              32
            );
            M2.mat("gold").lathe([[0, 0.025], [0.022, 0.025], [0.02, 0.031], [0, 0.031]], 12);
            M2.lathe([[0, 0], [0.028, 0], [0.026, 0.01], [0.014, 0.016], [0.013, 0.24]], 12, 0, 0, -0.235);
            M2.tube(
              [[0, 0.23, -0.235], [0, 0.27, -0.225], [0, 0.285, -0.18], [0, 0.28, -0.12], [0, 0.25, -0.09]],
              0.012,
              8
            );
            M2.tube([[0.012, 0.2, -0.235], [0.035, 0.205, -0.235], [0.07, 0.225, -0.235]], 7e-3, 6);
          });
        M2.at(0, 0.84, 0.04, 0, () => {
          soft(M2.mat("marbleBand"), 0.34, 0.014, 0.17, 6e-3, 0, 0, 0);
          M2.mat("porcelain").lathe([[0, 0], [0.03, 0], [0.034, 0.012], [0.034, 0.12], [0.014, 0.14]], 14, -0.1, 0.014, 0);
          M2.mat("gold").cyl(0.014, 0.012, 0.025, 10, -0.1, 0.154, 0);
          M2.tube([[-0.1, 0.18, 0], [-0.1, 0.19, 0.02], [-0.1, 0.185, 0.05]], 5e-3, 6);
          M2.mat("porcelain").lathe([[0, 0], [0.03, 0], [0.034, 0.08], [0.03, 0.08], [0.027, 0.01]], 14, 0, 0.014, 0.02);
          M2.mat("wood").tube([[0, 0.03, 0.02], [5e-3, 0.1, 0.03], [0.012, 0.19, 0.045]], 5e-3, 6);
          soft(M2.mat("terryPetrol"), 0.1, 0.05, 0.13, 0.02, 0.1, 0.014, 0);
        });
        for (const s2 of [-1, 1])
          M2.at(s2 * (w / 2 - 5e-3), 0.66, 0.02, s2 * T9, () => {
            M2.mat("gold");
            for (const x of [-0.17, 0.17])
              M2.tube([[x, 0, -0.025], [x, 0, 0], [x, 0, 0.03]], 7e-3, 6);
            M2.tube([[-0.19, 0, 0.03], [0, 0, 0.03], [0.19, 0, 0.03]], 8e-3, 8);
            M2.at(0, 0, 0.03, 0, () => towel(M2, "terry", 0.28, 0.32, 0.26, 0.014));
          });
      },
      mirror(M2, it) {
        M2.at(0, it.h / 2, -0.033, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, "mirror"));
      },
      sconce(M2) {
        M2.at(0, 0.12, -0.08, 0, () => {
          M2.mat("gold").at(
            0,
            0,
            0,
            0,
            () => M2.tilt(
              0,
              T9,
              () => M2.lathe([[0, 0], [0.05, 0], [0.048, 0.012], [0.02, 0.02], [0, 0.022]], 18)
            )
          );
          M2.tube([[0, 0, 0.01], [0, -0.03, 0.06], [0, 0, 0.1], [0, 0.07, 0.1]], 9e-3, 8);
          M2.lathe([[0, 0], [0.03, 5e-3], [0.03, 0.012], [0.01, 0.02]], 12, 0, 0.065, 0.1);
          M2.at(0, 0, 0.1, 0, () => lampShade(M2, 0.1, 0.075, 0.05, 0.16));
        });
      },
      mat(M2, it) {
        soft(M2.mat("terry"), it.w, 0.02, it.d, 0.01, 0, 0, 0);
        M2.mat("terryPetrol");
        for (const s2 of [-1, 1]) M2.box(it.w - 0.1, 1e-3, 0.03, 0, 0.0203, s2 * (it.d / 2 - 0.07), "t");
      },
      ottoman(M2) {
        M2.mat("woodDark").lathe([[0.42, 0], [0.45, 0], [0.45, 0.06], [0.42, 0.06]], 36);
        M2.mat("terryPetrol");
        M2.mat("linen").lathe(
          [
            [0.45, 0.05],
            [0.5, 0.07],
            [0.515, 0.12],
            [0.515, 0.33],
            [0.53, 0.35],
            [0.53, 0.38],
            [0.49, 0.43],
            [0.36, 0.455],
            [0.16, 0.465],
            [0, 0.465]
          ],
          40
        );
        M2.mat("gold").lathe([[0.517, 0.327], [0.527, 0.334], [0.517, 0.341]], 40);
        soft(M2.mat("gold"), 0.44, 0.014, 0.3, 6e-3, -0.05, 0.466, 0.02);
        candle(M2, 0.06, 0.48, 0.08, 0.1);
        M2.at(-0.14, 0.48, 0, 0.3, () => book(M2, "book5", 0.17, 0.025, 0.23));
        M2.mat("porcelain").lathe(
          [[0, 0], [0.03, 0], [0.045, 0.05], [0.03, 0.11], [0.017, 0.14], [0.024, 0.155], [0.014, 0.14]],
          14,
          0.07,
          0.48,
          -0.06
        );
        M2.mat("hedge").tube([[0.07, 0.6, -0.06], [0.075, 0.72, -0.055], [0.1, 0.82, -0.04]], 3e-3, 4);
        M2.mat("petalB");
        for (const [x, y, z] of [[0.1, 0.82, -0.04], [0.082, 0.76, -0.05], [0.07, 0.71, -0.075]])
          M2.ball(0.022, 8, x, y, z, 0.8);
      },
      chandelier(M2) {
        M2.at(0, 1.2, 0, 0, () => chandelier(M2, 0.42, 6, 0.52));
      },
      // Римские шторы, подобранные к верху окна.
      blinds(M2) {
        for (const [x, z, ry] of windowsOf7)
          M2.at(x, 0, z, ry, () => {
            M2.mat("trim").box(1.42, 0.05, 0.05, 0, 2.7, 0.055);
            M2.mat("bedSilk").surface(
              (s2, t) => {
                const y = 2.72 - (1 - t) * 0.6, q = (1 - t) * 3.4, f = q > 1 ? (q - 1) % 1 : 0;
                return [
                  (s2 - 0.5) * 1.38,
                  y - 0.012 * Math.sin(s2 * Math.PI) * (1 - t),
                  0.075 + 0.05 * Math.sin(Math.PI * f) * Math.min(1, q - 0.5)
                ];
              },
              6,
              36,
              1.38,
              0.6
            );
            M2.mat("bedSilk").box(1.38, 0.02, 0.02, 0, 2.105, 0.075);
          });
      },
      panels(M2) {
        const o = { mat: "bathTile", cap: "marbleBand", h: 1.2, low: 0.622, frames: false };
        M2.at(0, 0, -8.925, 0, () => dado(M2, 3.7, 12.05, [5.9, 9.9], o));
        M2.at(0, 0, -0.1, Math.PI, () => dado(M2, -10.44, -3.7, [], o));
        M2.at(12.05, 0, 0, -T9, () => dado(M2, -8.925, -1.74, [-6.4, -2.6], o));
        M2.at(3.7, 0, 0, T9, () => {
          dado(M2, 0.1, 5.77, [], o);
          dado(M2, 7.03, 8.925, [], o);
        });
      }
    },
    lamps: [
      { id: "bath-chandelier", pos: [7.4, UP4 + 2.82, -4.35], color: [1, 0.78, 0.52], power: 5.6, r: 0.38 },
      { id: "bath-sconce-s", pos: [3.8, UP4 + 1.84, -1.55], color: [1, 0.74, 0.46], power: 1.2, r: 0.05 },
      { id: "bath-sconce-n", pos: [3.8, UP4 + 1.84, -3.95], color: [1, 0.74, 0.46], power: 1.2, r: 0.05 },
      { id: "bath-shower", pos: [11.2, UP4 + 3, -1], color: [1, 0.8, 0.58], power: 1.3, r: 0.08 }
    ],
    views: [
      { id: "bath", title: "Ванная", at: [4.6, -7.4], look: [10.4, UP4 + 0.85, -4.2], sees: "bath-tub" },
      { id: "bath-water", title: "У ванны", at: [8.75, -5.35], look: [10.2, UP4 + 0.35, -6.65], sees: "bath-tub" },
      {
        id: "bath-basins",
        title: "Раковины и зеркало",
        at: [6.3, -4.4],
        look: [4, UP4 + 1.15, -1.9],
        sees: "washstand"
      }
    ],
    loci: [
      { id: "bath-1", title: "Банкетка у окон", at: [7.9, UP4 + 0.95, -8.4], view: "bath" },
      { id: "bath-2", title: "Ванна", at: [9.9, UP4 + 1, -6.1], view: "bath" },
      { id: "bath-3", title: "Душевая", at: [10.8, UP4 + 1.55, -1.9], view: "bath" },
      { id: "bath-4", title: "Стеллаж с полотенцами", at: [5.75, UP4 + 1.5, -0.75], view: "bath-basins" },
      { id: "bath-5", title: "Раковины", at: [4.35, UP4 + 1.3, -2.75], view: "bath-basins" }
    ]
  };

  // src/rooms/side.js
  var PI6 = Math.PI;
  var PXC = 16.6;
  var POSTS = [-9.4, -6.7, -4, -1.3];
  var HX3 = 1.42;
  var posts = POSTS.flatMap(
    (z, i) => [-1, 1].map((s2) => ({
      id: `pergola-col-${i}${s2 < 0 ? "w" : "e"}`,
      x: PXC + s2 * HX3,
      z,
      w: 0.36,
      d: 0.36,
      h: 2.6,
      round: true
    }))
  );
  var side_default = {
    zone: "side",
    text: "Дорожка вдоль восточной стены связывает двор и сад. Середина пути — под глицинией, в тени дома.",
    items: [
      {
        id: "pergola",
        title: "Пергола",
        type: "pergola",
        x: PXC,
        z: (POSTS[0] + POSTS[3]) / 2,
        w: 3.6,
        d: 9.3,
        h: 3,
        solid: false
      },
      ...posts,
      {
        id: "side-bench",
        title: "Скамья под глицинией",
        type: "bench",
        x: 17.86,
        z: -5.35,
        ry: -PI6 / 2,
        w: 1.55,
        d: 0.56,
        h: 0.92
      },
      // у южной половины стены — приямок со спуском в подвал (CELLAR в house.js), у северной — цветник и шпалера
      {
        id: "side-bed-1",
        title: "Тенистый цветник",
        type: "bed",
        x: 13.3,
        z: 4.5,
        ry: PI6 / 2,
        w: 7.4,
        d: 1.25,
        h: 0.85,
        seed: 840
      },
      {
        id: "espalier-1",
        title: "Шпалерная груша",
        type: "espalier",
        x: 12.56,
        z: 4.5,
        ry: PI6 / 2,
        y: 0.1,
        w: 2.3,
        d: 0.16,
        h: 2.5,
        solid: false,
        seed: 887
      },
      { id: "cellar-area", title: "Приямок", type: "area", x: 0, z: 0, w: 0.1, d: 0.1, h: 0.1, solid: false },
      // велосипед Хавьера: прислонён к столбу перголы, на нём он одиннадцать раз уезжал по дороге за ворота
      { id: "side-bicycle", title: "Велосипед", type: "bicycle", x: PXC + HX3 + 0.3, z: -0.25, w: 0.5, d: 1.75, h: 1.05 },
      { id: "bird-bath", title: "Птичья купальня", type: "bath", x: 20.6, z: 4.4, w: 0.9, d: 0.9, h: 1, round: true },
      { id: "bath-ring", type: "ringbed", x: 20.6, z: 4.4, w: 3.4, d: 3.4, h: 0.4, solid: false },
      {
        id: "side-border",
        title: "Кустарники у изгороди",
        type: "border",
        x: 25.3,
        z: 0.5,
        ry: -PI6 / 2,
        w: 17,
        d: 1.3,
        h: 1.4,
        seed: 900
      },
      ...[
        [15.35, 0.3],
        [15.35, -13.2]
      ].map(([x, z], i) => ({ id: "side-lamp-" + i, title: "Фонарь", type: "post", x, z, w: 0.3, d: 0.3, h: 2.4 }))
    ],
    build: {
      pergola(M2, it) {
        const z0 = POSTS[0] - it.z, z1 = POSTS[3] - it.z;
        M2.mat("limestone");
        for (const z of POSTS)
          for (const s2 of [-1, 1])
            M2.at(s2 * HX3, 0, z - it.z, 0, () => {
              M2.box(0.38, 0.12, 0.38);
              M2.lathe(
                [
                  [0.165, 0.12],
                  [0.175, 0.16],
                  [0.14, 0.2],
                  [0.135, 0.9],
                  [0.115, 2.3],
                  [0.13, 2.32],
                  [0.115, 2.36],
                  [0.16, 2.44]
                ],
                11
              );
              M2.box(0.34, 0.08, 0.34, 0, 2.44, 0);
            });
        M2.mat("lime");
        const keep = M2.tess;
        M2.tess = 1.2;
        for (const s2 of [-1, 1]) M2.box(0.12, 0.17, z1 - z0 + 0.7, s2 * HX3, 2.52, 0);
        const n2 = 16;
        for (let i = 0; i <= n2; i++) {
          const z = z0 - 0.2 + (z1 - z0 + 0.4) * i / n2;
          M2.box(3.55, 0.13, 0.06, 0, 2.67, z);
        }
        M2.tess = keep;
        const r = seeded(860), vine = M2.mat("bark");
        for (const [i, s2] of [[0, 1], [1, -1], [2, 1], [3, -1]]) {
          const z = POSTS[i] - it.z, d = i < 2 ? 1 : -1;
          vine.mat("bark").tube(
            Array.from({ length: 22 }, (_, k) => [
              s2 * HX3 + Math.cos(k * 0.6) * 0.165,
              k * 0.125,
              z + Math.sin(k * 0.6) * 0.165
            ]).concat([[s2 * 1.22, 2.84, z + d * 0.1], [s2 * 0.9, 2.9, z + d * 0.5], [s2 * 0.2, 2.88, z + d * 1.3]]),
            Array.from({ length: 25 }, (_, k) => 0.042 - k * 13e-4),
            5
          );
        }
        for (let i = 0; i < 9; i++)
          crown(
            M2,
            "leafRose",
            [(r() - 0.5) * 2.2, 2.92, z0 + (z1 - z0) * (i + 0.5) / 9],
            [1.25, 0.22, 0.85],
            62,
            0.34,
            861 + i
          );
        for (let i = 0; i < 84; i++) {
          const x = (r() - 0.5) * 3.2, z = z0 - 0.3 + (z1 - z0 + 0.6) * r(), L = 0.3 + 0.26 * r();
          M2.mat(i % 5 ? "bloomLilac" : "bloomWhite");
          for (let k = 0; k < 9; k++) {
            const t = k / 9, a = r() * 6.283, w = 0.085 * (1 - t * 0.8);
            card(
              M2,
              [x + Math.cos(a) * w, 2.66 - L * t, z + Math.sin(a) * w],
              [Math.sin(a), 0, -Math.cos(a)],
              [0.5 * Math.cos(a), 0.85, 0.5 * Math.sin(a)],
              0.062 - 0.03 * t,
              [Math.cos(a), 0.6, Math.sin(a)]
            );
          }
        }
        M2.mat("iron").tube([[0, 2.68, 0], [0, 2.6, 0], [0, 2.52, 0]], 7e-3, 5);
        M2.at(0, 2.12, 0, 0, () => lantern(M2, 1.05));
      },
      // Приямок: марш из известняка, подпорные стены с парапетом и решёткой, фундамент дома с дверью внизу. y — от земли.
      area(M2) {
        const c = CELLAR, G5 = DIM.ground, y0 = c.yBot - G5, n2 = c.risers, t = (c.zTop - c.zBot) / n2, rise = (c.yTop - c.yBot) / n2, w = c.wall, xm = (c.x0 + c.x1) / 2, W4 = c.x1 - c.x0, HX5 = DIM.halfX, d = c.door;
        M2.mat("limestone");
        for (let i = 0; i < n2; i++) {
          const top2 = -(i + 1) * rise, z12 = c.zTop - i * t;
          M2.box(W4, top2 - y0 + 0.1, t, xm, y0 - 0.1, z12 - t / 2, "tk");
          M2.box(W4, 0.035, 0.03, xm, top2 - 0.035, z12 - t + 0.015, "tk");
        }
        M2.mat("cellarFloor").box(W4, 0.1, c.zBot - c.landing, xm, y0 - 0.1, (c.zBot + c.landing) / 2, "t");
        M2.mat("plinth");
        M2.quad([c.x1, y0, c.landing], [c.x1, y0, c.zTop], [c.x1, 0.12, c.zTop], [c.x1, 0.12, c.landing], 0.4);
        M2.quad(
          [c.x1 + w, 0, c.zTop],
          [c.x1 + w, 0, c.landing - w],
          [c.x1 + w, 0.12, c.landing - w],
          [c.x1 + w, 0.12, c.zTop],
          0.4
        );
        M2.quad([HX5, y0, c.landing], [c.x1, y0, c.landing], [c.x1, 0.12, c.landing], [HX5, 0.12, c.landing], 0.4);
        M2.quad(
          [c.x1 + w, 0, c.landing - w],
          [HX5, 0, c.landing - w],
          [HX5, 0.12, c.landing - w],
          [c.x1 + w, 0.12, c.landing - w],
          0.4
        );
        M2.quad([c.x1, 0, c.zTop], [c.x1 + w, 0, c.zTop], [c.x1 + w, 0.12, c.zTop], [c.x1, 0.12, c.zTop]);
        M2.quad([c.x1, -rise - 0.02, c.zTop], [HX5, -rise - 0.02, c.zTop], [HX5, 0, c.zTop], [c.x1, 0, c.zTop]);
        M2.mat("limestone").box(
          w + 0.1,
          0.07,
          c.zTop - c.landing + w + 0.05,
          c.x1 + w / 2,
          0.12,
          (c.zTop + c.landing - w) / 2
        );
        M2.box(c.x1 + w - HX5 + 0.05, 0.07, w + 0.1, (HX5 + c.x1 + w) / 2, 0.12, c.landing - w / 2);
        M2.mat("plinth");
        M2.at(
          HX5,
          0,
          0,
          -PI6 / 2,
          () => M2.at(0, 0, 0, PI6, () => {
            const us = M2.cuts(-c.zTop, -c.landing, [-(d.z + d.w / 2), -(d.z - d.w / 2)], 0.4), vs = M2.cuts(y0, 0, [y0 + d.h], 0.4);
            M2.grid([0, 0, 0], [1, 0, 0], [0, 1, 0], us, vs, (u, v) => Math.abs(-u - d.z) < d.w / 2 && v < y0 + d.h);
          })
        );
        M2.mat("limestone");
        for (const s2 of [-1, 1]) M2.box(0.06, d.h + 0.14, 0.16, HX5 + 0.03, y0, d.z + s2 * (d.w / 2 + 0.08));
        M2.box(0.08, 0.16, d.w + 0.48, HX5 + 0.04, y0 + d.h, d.z);
        M2.mat("iron");
        const z0 = c.zTop - 0.1, z1 = c.landing - w / 2;
        for (let k = 0; k <= 22; k++) {
          const z = z0 + (z1 - z0) * k / 22;
          M2.box(0.018, 0.82, 0.018, c.x1 + w / 2, 0.19, z, "lrkf");
        }
        M2.box(0.04, 0.03, z0 - z1 + 0.04, c.x1 + w / 2, 1, (z0 + z1) / 2);
        M2.box(0.03, 0.02, z0 - z1, c.x1 + w / 2, 0.3, (z0 + z1) / 2);
        for (let k = 0; k <= 6; k++) {
          const x = HX5 + 0.15 + (c.x1 + w / 2 - HX5 - 0.15) * k / 6;
          M2.box(0.018, 0.82, 0.018, x, 0.19, c.landing - w / 2, "lrkf");
        }
        M2.box(c.x1 + w / 2 - HX5 - 0.1, 0.03, 0.04, (HX5 + 0.1 + c.x1 + w / 2) / 2, 1, c.landing - w / 2);
        M2.tube(
          [
            [c.x1 - 0.06, 0.92, c.zTop + 0.05],
            [c.x1 - 0.06, y0 + 0.92, c.zBot],
            [c.x1 - 0.06, y0 + 0.92, c.landing + 0.12]
          ],
          0.022,
          6
        );
        for (const z of [c.zTop - 0.6, (c.zTop + c.zBot) / 2, c.zBot + 0.4]) {
          const yy = 0.92 + y0 * (c.zTop - z) / (c.zTop - c.zBot);
          M2.box(0.06, 0.02, 0.02, c.x1 - 0.03, yy - 0.01, z);
        }
        M2.mat("iron").box(0.4, 0.015, 0.25, xm, y0 + 2e-3, c.landing + 0.3, "t");
      },
      bicycle(M2) {
        M2.at(
          0,
          0,
          0,
          0,
          () => M2.tilt(2, 0.13, () => {
            const R3 = 0.34, wheel = (z) => {
              const c = Array.from({ length: 33 }, (_, i) => {
                const a = i / 32 * 2 * PI6;
                return [0, R3 + Math.sin(a) * (R3 - 0.02), z + Math.cos(a) * (R3 - 0.02)];
              });
              M2.mat("ebony").tube(c, 0.02, 6);
              M2.mat("steel").tube(
                c.map(([x, y, q]) => [x, R3 + (y - R3) * 0.9, z + (q - z) * 0.9]),
                8e-3,
                4
              );
              for (let i = 0; i < 12; i++) {
                const a = i / 12 * 2 * PI6;
                M2.tube(
                  [
                    [i % 2 ? 0.02 : -0.02, R3, z],
                    [0, R3 + Math.sin(a) * 0.3, z + Math.cos(a) * 0.3]
                  ],
                  18e-4,
                  3
                );
              }
              M2.cyl(0.025, 0.025, 0.1, 8, 0, R3 - 0.05, z);
            };
            wheel(-0.54);
            wheel(0.54);
            const bb = [0, 0.32, -0.04], seat2 = [0, 0.9, -0.2], head = [0, 0.86, 0.36];
            M2.mat("enamelDark");
            for (const [a, b2] of [
              [bb, seat2],
              [seat2, head],
              [bb, [0, 0.72, 0.39]],
              [bb, [0, R3, -0.54]],
              [[0, 0.84, -0.19], [0, R3, -0.54]]
            ])
              M2.tube([a, b2], 0.016, 7);
            M2.tube([[0, 0.95, 0.35], [0, 0.72, 0.4], [0, 0.5, 0.48], [0, R3, 0.54]], 0.014, 7);
            M2.mat("steel").tube([[0, 0.95, 0.35], [0, 1.02, 0.33]], 0.012, 6);
            M2.tube(
              [[-0.25, 1, 0.24], [-0.2, 1.03, 0.31], [0, 1.03, 0.34], [0.2, 1.03, 0.31], [0.25, 1, 0.24]],
              0.011,
              6
            );
            M2.mat("leather");
            for (const s2 of [-1, 1])
              M2.tube([[s2 * 0.25, 1, 0.24], [s2 * 0.27, 0.99, 0.19]], 0.016, 6);
            M2.rbox(0.13, 0.05, 0.25, 0.02, 0, 0.93, -0.22, 0, 1);
            M2.mat("steel").tube([[0, 0.9, -0.2], [0, 0.93, -0.2]], 0.012, 5);
            M2.cyl(0.09, 0.09, 0.012, 16, 0.04, 0.32, -0.04);
            M2.mat("ebony").tube([[0.08, 0.32, -0.04], [0.08, 0.2, 0.05], [0.12, 0.2, 0.05]], 9e-3, 5);
            M2.mat("steel").ball(0.035, 8, 0.05, 0.98, 0.31);
          })
        );
      },
      bench(M2) {
        coarse(M2, () => {
          M2.mat("teak");
          for (const x of [-0.72, 0.72]) {
            M2.box(0.06, 0.62, 0.06, x, 0, 0.22);
            M2.at(x, 0, -0.22, 0, () => {
              M2.box(0.06, 0.42, 0.06);
              M2.at(0, 0.42, 0, 0, () => M2.tilt(0, -0.14, () => M2.box(0.06, 0.5, 0.05)));
            });
            M2.box(0.07, 0.035, 0.56, x, 0.62, 0);
            M2.box(0.05, 0.06, 0.4, x, 0.34, 0);
          }
          for (let i = 0; i < 5; i++) M2.box(1.42, 0.028, 0.08, 0, 0.4, 0.21 - i * 0.098);
          M2.at(
            0,
            0.44,
            -0.23,
            0,
            () => M2.tilt(0, -0.14, () => {
              M2.box(1.42, 0.07, 0.035, 0, 0.4, 0);
              M2.box(1.42, 0.05, 0.03, 0, 0.06, 0);
              for (let i = 0; i < 13; i++) M2.box(0.045, 0.29, 0.02, -0.63 + i * 0.105, 0.11, 0, "lrkf");
            })
          );
          M2.mat("canvasStripe").at(-0.42, 0.44, -0.06, 0.2, () => M2.tilt(0, -0.3, () => M2.rbox(0.38, 0.36, 0.12, 0.055)));
        });
      },
      // Цветник: лицо в +z (к дорожке).
      bed(M2, it) {
        const r = seeded(it.seed);
        M2.mat("soil").box(it.w, 0.05, it.d, 0, 0, 0, "lrtkf");
        hedgeRun(M2, [[-it.w / 2 + 0.12, it.d / 2 - 0.13], [it.w / 2 - 0.12, it.d / 2 - 0.13]], 0.24, 0.3);
        const n2 = Math.round(it.w / 0.85);
        for (let i = 0; i < n2; i++)
          shrub(
            M2,
            -it.w / 2 + it.w * (i + 0.5) / n2,
            -0.2 + 0.1 * r(),
            0.46,
            0.66 + 0.2 * r(),
            "leafRose",
            ["bloomWhite", "bloomBlue", "bloomWhite", "bloomRose"][i % 4],
            it.seed + 3 + i * 3,
            44,
            30
          );
        flowers(
          M2,
          (q) => [(q() - 0.5) * (it.w - 0.5), 0.27 + 0.1 * q()],
          60,
          0.26,
          ["bloomWhite", "bloomLilac"],
          it.seed + 1,
          0.13
        );
      },
      espalier(M2, it) {
        M2.mat("bark").tube(
          [[0, 0, 0.1], [0, 1.2, 0.08], [0, 2.35, 0.08]],
          [0.03, 0.022, 0.012],
          7
        );
        const r = seeded(it.seed);
        for (const y of [0.85, 1.35, 1.85, 2.3])
          for (const s2 of [-1, 1]) {
            M2.mat("bark").tube(
              [
                [0, y - 0.12, 0.08],
                [s2 * 0.3, y, 0.08],
                [s2 * it.w / 2, y + 0.02, 0.08]
              ],
              [0.016, 0.013, 7e-3],
              5
            );
            crown(
              M2,
              "leafCitrus",
              [s2 * 0.6, y + 0.05, 0.11],
              [0.56, 0.13, 0.07],
              30,
              0.17,
              it.seed + 20 + Math.round(y * 10) + s2
            );
            M2.mat("orange");
            for (let i = 0; i < 2; i++) M2.ball(0.035, 6, s2 * (0.3 + 0.75 * r()), y - 0.03, 0.15, 1.2);
          }
      },
      bath(M2) {
        M2.mat("limestone").lathe(
          [
            [0.3, 0],
            [0.3, 0.07],
            [0.22, 0.1],
            [0.12, 0.18],
            [0.09, 0.45],
            [0.12, 0.7],
            [0.2, 0.78],
            [0.38, 0.86],
            [0.45, 0.93],
            [0.45, 0.97],
            [0.41, 0.97],
            [0.3, 0.9],
            [0, 0.88]
          ],
          30
        );
        M2.mat("poolWater").lathe([[0.385, 0.945], [0, 0.945]], 24);
      },
      ringbed(M2) {
        const p = (r) => Array.from({ length: 22 }, (_, i) => [Math.sin(i / 22 * 2 * PI6) * r, Math.cos(i / 22 * 2 * PI6) * r]);
        hedgeRun(M2, p(1.6), 0.24, 0.28, 0, true);
        M2.mat("soil").lathe([[1.5, 0.03], [0.6, 0.03]], 30);
        M2.mat("gravelPale").lathe([[0.62, 0.032], [0.28, 0.032]], 24);
        flowers(
          M2,
          (r) => {
            const a = r() * 6.283, q = 0.75 + 0.68 * r();
            return [Math.sin(a) * q, Math.cos(a) * q];
          },
          130,
          0.34,
          ["bloomLilac", "bloomWhite", "bloomRose"],
          890,
          0.15
        );
      },
      border(M2, it) {
        const n2 = 15, r = seeded(it.seed);
        for (let i = 0; i < n2; i++) {
          const h = 0.8 + 0.5 * r();
          shrub(
            M2,
            -it.w / 2 + it.w * (i + 0.5) / n2,
            0.1 - 0.25 * (i & 1),
            0.62,
            h,
            i % 3 ? "leafRose" : "leafCitrus",
            [null, "bloomRose", "bloomWhite", "bloomCoral", "bloomWhite"][i % 5],
            it.seed + 5 + i * 3,
            46,
            26
          );
        }
      },
      post(M2) {
        lampPost(M2);
      }
    },
    lamps: [
      { id: "pergola-lantern", pos: [PXC, 1.5, (POSTS[0] + POSTS[3]) / 2], color: [1, 0.76, 0.48], power: 1, r: 0.05 },
      ...[
        [15.35, 0.3],
        [15.35, -13.2]
      ].map(([x, z], i) => ({ id: "side-lamp-" + i, pos: [x, 1.33, z], color: [1, 0.74, 0.44], power: 0.9, r: 0.05 }))
    ],
    views: [
      { id: "side", title: "Боковая дорожка", at: [16.6, 8.2], look: [16.1, 0.9, -8], sees: "pergola" },
      { id: "side-pergola", title: "Под перголой", at: [16.35, -9], look: [17.2, 0.7, -2], sees: "side-bench" },
      { id: "side-area", title: "Приямок", at: [13.18, 0.4], look: [13.18, -2.9, -6.2] }
    ],
    loci: [
      { id: "side-1", title: "Скамья под глицинией", at: [17.7, 0.25, -5.35], view: "side-pergola" },
      { id: "side-2", title: "Птичья купальня", at: [20.6, 0.55, 4.4], view: "side" }
    ]
  };

  // src/rooms/attic.js
  var PI7 = Math.PI;
  var T10 = PI7 / 2;
  var UP5 = 7.2;
  var attic_default = {
    zone: "attic",
    eye: 1.3,
    text: "Стропила, сундуки и вещи, с которыми не решились расстаться. В нише правого слухового окна стоит телескоп, у левого можно читать. Граммофон ещё играет.",
    items: [
      {
        id: "attic-telescope",
        title: "Телескоп",
        type: "telescope",
        x: 5.9,
        z: 6.55,
        ry: 0,
        w: 0.8,
        d: 0.9,
        h: 1.65,
        round: true
      },
      {
        id: "attic-armchair",
        title: "Кресло у слухового окна",
        type: "armchair",
        x: -5.9,
        z: 6.55,
        ry: PI7,
        w: 0.84,
        d: 0.86,
        h: 1.02
      },
      { id: "attic-rug", type: "rug", x: -1.6, z: 0.9, w: 3.9, d: 2.9, h: 0.012, solid: false },
      { id: "attic-rocker", title: "Кресло-качалка", type: "rocker", x: -2.7, z: 1.5, ry: 2.1, w: 0.62, d: 0.95, h: 1.1 },
      {
        id: "attic-gramophone",
        title: "Граммофон",
        type: "gramophone",
        x: -0.9,
        z: 2.35,
        ry: PI7 + 0.5,
        w: 0.62,
        d: 0.62,
        h: 1.5,
        round: true
      },
      { id: "attic-books", title: "Старые книги", type: "case", x: 0.2, z: -5.28, w: 2.8, d: 0.38, h: 1.72, seed: 77 },
      {
        id: "attic-trunk-a",
        title: "Большой сундук",
        type: "trunk",
        x: -6.85,
        z: -2.6,
        ry: T10,
        w: 1.15,
        d: 0.62,
        h: 0.62
      },
      {
        id: "attic-trunk-b",
        title: "Дорожные чемоданы",
        type: "cases",
        x: -6.9,
        z: -4.35,
        ry: T10,
        w: 0.95,
        d: 0.6,
        h: 0.85
      },
      {
        id: "attic-horse",
        title: "Конь на полозьях",
        type: "rockhorse",
        x: -3.9,
        z: -3.6,
        ry: -0.5,
        w: 1.25,
        d: 0.44,
        h: 1.25
      },
      { id: "attic-model", title: "Макет виллы", type: "model", x: 1.9, z: -2.3, ry: 0, w: 1.5, d: 1.15, h: 1.45 },
      {
        id: "attic-ghost",
        title: "Кресло под чехлом",
        type: "covered",
        x: 6.3,
        z: -4.2,
        ry: -0.6,
        w: 0.95,
        d: 0.95,
        h: 1.05
      },
      { id: "attic-frames", title: "Картины у стены", type: "frames", x: 3.3, z: -5.25, w: 1.4, d: 0.4, h: 1.1 },
      { id: "attic-easel", title: "Мольберт", type: "easel", x: -4.3, z: 4.35, ry: PI7 - 0.5, w: 0.75, d: 0.7, h: 1.72 },
      { id: "attic-crates", title: "Ящики", type: "crates", x: 6.75, z: -1.5, ry: -T10, w: 1.5, d: 0.75, h: 1.12 },
      { id: "attic-rolls", title: "Свёрнутые ковры", type: "rolls", x: -2.6, z: -5.1, w: 1.9, d: 0.6, h: 0.55 },
      {
        id: "attic-cage",
        title: "Птичья клетка на столике",
        type: "cage",
        x: -6.95,
        z: 0.6,
        w: 0.56,
        d: 0.56,
        h: 1.45,
        round: true
      },
      { id: "attic-screen", title: "Ширма", type: "screen", x: -6.2, z: 3.9, ry: 1.1, w: 1.5, d: 0.4, h: 1.65 },
      {
        id: "attic-lantern-w",
        title: "Фонарь у кресла",
        type: "lantern",
        x: -5.2,
        z: 2.4,
        y: 1.2,
        w: 0.6,
        d: 0.6,
        h: 1.1,
        solid: false
      },
      {
        id: "attic-lantern",
        title: "Фонарь",
        type: "lantern",
        x: -1,
        z: 0,
        y: 1.5,
        w: 0.6,
        d: 0.6,
        h: 1.75,
        solid: false
      },
      {
        id: "attic-lantern-e",
        title: "Фонарь у телескопа",
        type: "lantern",
        x: 3.12,
        z: 3.6,
        y: 1.35,
        w: 0.6,
        d: 0.6,
        h: 1.1,
        solid: false
      }
    ],
    build: {
      telescope: study_default.build.telescope,
      armchair: borrow("armchair", { velvetBlue: "clothB" }),
      rug: study_default.build.rug,
      case(M2, it) {
        bookWall(M2, it, it.seed, "wood");
      },
      rocker(M2) {
        M2.mat("oak");
        for (const s2 of [-1, 1]) {
          const x = s2 * 0.25;
          M2.tube(
            Array.from({ length: 9 }, (_, i) => {
              const t = i / 8 * 2 - 1;
              return [x, 0.02 + 0.09 * t * t, 0.03 + t * 0.44];
            }),
            0.017,
            6
          );
          for (const [z, y] of [[0.22, 0.4], [-0.2, 0.4]])
            M2.tube([[x, 0.05, z * 1.1], [x, y, z]], 0.016, 6);
          M2.tube(
            [[x, 0.42, -0.2], [x * 0.96, 0.8, -0.33], [x * 0.9, 1.08, -0.42]],
            [0.018, 0.016, 0.014],
            6
          );
          M2.tube(
            [[x * 0.98, 0.64, -0.27], [x * 1.1, 0.65, 0], [x * 1.1, 0.63, 0.2]],
            [0.014, 0.02, 0.022],
            6
          );
          M2.tube([[x * 1.08, 0.63, 0.15], [x, 0.42, 0.2]], 0.012, 6);
        }
        M2.mat("wickerPale").box(0.5, 0.03, 0.46, 0, 0.4, 0);
        M2.at(0, 0.45, -0.22, 0, () => M2.tilt(0, -0.32, () => M2.box(0.45, 0.6, 0.02)));
        M2.mat("oak").tube([[-0.24, 1.08, -0.42], [0, 1.11, -0.43], [0.24, 1.08, -0.42]], 0.02, 6);
        recolor(M2, {}, () => soft(M2.mat("clothB"), 0.44, 0.06, 0.4, 0.025, 0, 0.43, 0.02, 0.015));
      },
      // Ящик с пластинкой и рупором; диск — подвижная деталь.
      gramophone(M2, it) {
        M2.mat("woodDark").lathe([[0, 0], [0.2, 0], [0.18, 0.03], [0.035, 0.07], [0.03, 0.55], [0.06, 0.62]], 14);
        slab(M2, 0.6, 0.6, 0.66, 0.03);
        M2.box(0.42, 0.15, 0.42, 0, 0.66, 0);
        M2.box(0.45, 0.02, 0.45, 0, 0.81, 0);
        M2.mat("gold").tube([[0.21, 0.74, 0], [0.27, 0.74, 0], [0.27, 0.8, 0], [0.31, 0.8, 0]], 7e-3, 6);
        part(
          M2,
          { id: "gramophone-disc", zone: "attic", kind: "disc", pivot: [it.x, UP5 + 0.84, it.z], axis: [0, 1, 0] },
          () => {
            M2.mat("ebony").lathe(
              [[0.02, 0.012], [0.15, 0.012], [0.15, 6e-3], [0, 6e-3]].reverse(),
              30,
              0,
              0.83,
              0
            );
            M2.mat("velvetRed").lathe([[0.05, 0.0135], [0, 0.0135]], 18, 0, 0.83, 0);
            M2.mat("paper").box(0.03, 8e-4, 6e-3, 0.03, 0.8438, 0, "t", 1);
          }
        );
        M2.mat("gold");
        M2.tube([[0.12, 0.9, 0.1], [0.15, 0.9, -0.05], [0.1, 0.92, -0.16], [0, 0.95, -0.19]], 0.011, 7);
        M2.cyl(0.026, 0.026, 0.02, 12, 0.11, 0.85, 0.11);
        M2.at(
          0,
          0.94,
          -0.19,
          0,
          () => M2.tilt(
            0,
            0.62,
            () => M2.surface(
              (s2, t) => {
                const a = s2 * 2 * PI7, r = 0.02 + 0.27 * Math.max(0, t) ** 2.4 * (1 + 0.05 * Math.cos(a * 8) * t), y = 0.52 * t;
                return [Math.sin(a) * r, y, -Math.cos(a) * r];
              },
              40,
              12
            )
          )
        );
        M2.mat("goldIn").at(
          0,
          0.94,
          -0.19,
          0,
          () => M2.tilt(
            0,
            0.62,
            () => M2.surface(
              (s2, t) => {
                const a = s2 * 2 * PI7, r = 0.017 + 0.27 * Math.max(0, t) ** 2.4 * (1 + 0.05 * Math.cos(a * 8) * t), y = 0.52 * t;
                return [Math.sin(a) * r, y, Math.cos(a) * r];
              },
              40,
              12
            )
          )
        );
      },
      trunk(M2, { w, d }) {
        M2.mat("leather").box(w, 0.4, d, 0, 0.03, 0);
        M2.surface(
          (s2, t) => {
            const a = PI7 * t;
            return [(s2 - 0.5) * w, 0.43 + 0.19 * Math.sin(a), d / 2 * Math.cos(a)];
          },
          4,
          10,
          w,
          1
        );
        for (const s2 of [-1, 1])
          M2.surface(
            (a, t) => {
              const q = PI7 * (s2 > 0 ? 1 - a : a);
              return [s2 * w / 2, 0.43 + 0.19 * Math.sin(q) * t, -d / 2 * Math.cos(q) * t];
            },
            12,
            2
          );
        M2.mat("wood");
        for (const x of [-0.36, 0, 0.36]) {
          M2.box(0.05, 0.4, 0.012, x * w, 0.03, d / 2 + 5e-3, "lrf");
          M2.surface(
            (s2, t) => {
              const a = PI7 * t;
              return [x * w + (s2 - 0.5) * 0.05, 0.43 + 0.202 * Math.sin(a), (d / 2 + 0.012) * Math.cos(a)];
            },
            1,
            10
          );
        }
        M2.mat("gold").box(0.09, 0.1, 0.02, 0, 0.36, d / 2 + 0.012);
        for (const s2 of [-1, 1])
          M2.tube(
            [
              [s2 * (w / 2 + 5e-3), 0.3, -0.08],
              [s2 * (w / 2 + 0.04), 0.25, 0],
              [s2 * (w / 2 + 5e-3), 0.3, 0.08]
            ],
            9e-3,
            5
          );
      },
      cases(M2) {
        for (const [w, h, d, y, r, m] of [
          [0.9, 0.24, 0.55, 0, 0.03, "clothD"],
          [0.8, 0.2, 0.48, 0.24, -0.08, "leather"],
          [0.62, 0.17, 0.4, 0.44, 0.12, "clothA"]
        ])
          M2.at(0, y, 0, r, () => {
            soft(M2.mat(m), w, h - 0.01, d, 0.02);
            M2.mat("woodDark");
            for (const x of [-0.28, 0.28]) M2.box(0.035, h - 4e-3, 6e-3, x * w, 0, d / 2, "lrf", 1);
            M2.mat("gold");
            for (const x of [-0.28, 0.28]) M2.box(0.045, 0.03, 0.01, x * w, h * 0.5, d / 2 + 3e-3);
            M2.tube([[-0.07, h * 0.62, d / 2], [0, h * 0.55, d / 2 + 0.03], [0.07, h * 0.62, d / 2]], 7e-3, 5);
          });
        M2.at(0.02, 0.61, 0, -0.2, () => {
          M2.mat("clothC").lathe([[0.17, 0], [0.18, 0.01], [0.17, 0.02], [0.1, 0.022]], 24);
          M2.lathe([[0.1, 0.02], [0.095, 0.12], [0.06, 0.13], [0, 0.125]], 20);
          M2.mat("clothA").lathe([[0.102, 0.022], [0.1, 0.05]], 20);
        });
      },
      rockhorse(M2, it) {
        part(
          M2,
          {
            id: "rockhorse",
            zone: "attic",
            kind: "rock",
            pivot: [it.x, UP5 + 0.9, it.z],
            axis: [-Math.sin(-it.ry), 0, Math.cos(it.ry)]
          },
          () => {
            horse(M2, "oak", 0.92, 0, 0.14, 0);
            M2.mat("velvetRed");
            M2.surface(
              (s2, t) => {
                const a = -1.5 + 3 * t;
                return [(s2 - 0.5) * 0.26 - 0.02, 0.69 + 0.155 * Math.cos(a), 0.155 * Math.sin(a)];
              },
              4,
              12
            );
            M2.mat("clothE");
            for (let i = 0; i < 9; i++) {
              const t = i / 8;
              M2.tube(
                [
                  [0.24 + 0.2 * t, 0.86 + 0.26 * t, 0],
                  [0.18 + 0.19 * t, 0.86 + 0.24 * t, 0.05 * (i % 2 ? 1 : -1)],
                  [0.16 + 0.19 * t, 0.77 + 0.24 * t, 0.07 * (i % 2 ? 1 : -1)]
                ],
                [0.03, 0.026, 8e-3],
                5
              );
            }
            M2.mat("woodDark");
            for (const s2 of [-1, 1]) {
              M2.tube(
                Array.from({ length: 11 }, (_, i) => {
                  const t = i / 10 * 2 - 1;
                  return [t * 0.6, 0.025 + 0.13 * t * t, s2 * 0.13];
                }),
                0.022,
                6
              );
            }
            for (const x of [-0.33, 0.28]) M2.box(0.05, 0.03, 0.3, x, 0.09, 0);
          }
        );
      },
      // Макет: 1 : 24, та же раскладка окон, фронтон и вальма.
      model(M2) {
        M2.mat("oak");
        slab(M2, 1.5, 1.15, 0.72, 0.04);
        for (const x of [-0.66, 0.66]) for (const z of [-0.48, 0.48]) M2.box(0.06, 0.68, 0.06, x, 0, z, "lrkf");
        M2.mat("felt").box(1.42, 4e-3, 1.07, 0, 0.72, 0, "t");
        M2.at(0, 0.755, 0, 0, () => {
          M2.mat("stucco").box(1.04, 0.3, 0.78);
          M2.mat("limestone").box(1.06, 0.03, 0.8, 0, -0.03, 0);
          M2.box(1.08, 0.02, 0.82, 0, 0.298, 0);
          M2.mat("roof");
          const X = 0.545, Z2 = 0.415, y = 0.318, r = 0.15, q = X - Z2;
          M2.quad([-X, y, Z2], [X, y, Z2], [q, y + r, 0], [-q, y + r, 0]);
          M2.quad([X, y, -Z2], [-X, y, -Z2], [-q, y + r, 0], [q, y + r, 0]);
          M2.tri([X, y, Z2], [X, y, -Z2], [q, y + r, 0]);
          M2.tri([-X, y, -Z2], [-X, y, Z2], [-q, y + r, 0]);
          M2.mat("ebony");
          for (const f of [0, 1])
            for (const x of [-9.9, -5.9, -2.4, 2.4, 5.9, 9.9])
              for (const s2 of [-1, 1])
                M2.box(0.052, 0.085, 3e-3, x / 24, 0.035 + f * 0.145, s2 * 0.391, s2 > 0 ? "f" : "k", 1);
          for (const f of [0, 1])
            for (const z of [-6.4, -2.6, 1.9, 7.1])
              for (const s2 of [-1, 1])
                M2.box(3e-3, 0.085, 0.052, s2 * 0.521, 0.035 + f * 0.145, z / 24, s2 > 0 ? "r" : "l", 1);
          M2.mat("woodDark").box(0.08, 0.1, 4e-3, 0, 0, 0.391, "f", 1);
          M2.mat("limestone");
          for (const x of [-3.7, -1.35, 1.35, 3.7]) M2.cyl(0.014, 0.012, 0.273, 9, x / 24, 0, 0.49);
          M2.box(0.36, 0.045, 0.12, 0, 0.273, 0.45);
          M2.box(0.39, 0.02, 0.15, 0, -0.03, 0.46);
          M2.mat("stucco").tri([-0.18, 0.318, 0.505], [0.18, 0.318, 0.505], [0, 0.382, 0.505]);
          M2.mat("roof");
          M2.quad([0.19, 0.316, 0.515], [0.19, 0.316, 0.36], [0, 0.388, 0.25], [0, 0.388, 0.515], 1);
          M2.quad([-0.19, 0.316, 0.36], [-0.19, 0.316, 0.515], [0, 0.388, 0.515], [0, 0.388, 0.25], 1);
        });
      },
      easel(M2) {
        M2.mat("oak");
        for (const s2 of [-1, 1])
          M2.tube([[s2 * 0.34, 0, 0.18], [s2 * 0.2, 0.9, 0.02], [s2 * 0.07, 1.7, -0.1]], 0.016, 6);
        M2.tube([[0, 0, -0.33], [0, 0.85, -0.2], [0, 1.62, -0.1]], 0.015, 6);
        M2.box(0.66, 0.03, 0.06, 0, 0.72, 0.08);
        M2.at(
          0,
          0.75,
          0.075,
          0,
          () => M2.tilt(0, -0.15, () => {
            M2.mat("paintingE");
            const B3 = M2.batch(), k = B3.uv.length;
            M2.grid([-0.36, 0, 0.012], [1, 0, 0], [0, 1, 0], M2.cuts(0, 0.72), M2.cuts(0, 0.51));
            for (let i = k; i < B3.uv.length; i += 2) {
              B3.uv[i] /= 0.72;
              B3.uv[i + 1] /= 0.51;
            }
            M2.mat("linen").box(0.72, 0.51, 0.02, 0, 0, 0, "lrtbk");
          })
        );
      },
      crates(M2) {
        const crate = (w, h, d) => {
          M2.mat("oak").box(w - 0.02, h - 0.02, d - 0.02, 0, 0.01, 0);
          for (const x of [-1, 1])
            for (const s2 of [-1, 1])
              M2.box(0.06, h, 0.012, x * (w / 2 - 0.03), 0, s2 * (d / 2 - 4e-3), s2 > 0 ? "lrtf" : "lrtk", 1);
          for (const y of [0, h - 0.06])
            for (const s2 of [-1, 1]) M2.box(w - 0.12, 0.06, 0.012, 0, y, s2 * (d / 2 - 4e-3), s2 > 0 ? "tbf" : "tbk", 1);
        };
        M2.at(-0.36, 0, 0, 0.05, () => crate(0.7, 0.56, 0.6));
        M2.at(0.38, 0, 0.02, -0.06, () => crate(0.66, 0.46, 0.58));
        M2.at(-0.3, 0.56, 0, -0.12, () => crate(0.56, 0.42, 0.5));
        M2.mat("clothE");
        M2.at(0.38, 0.46, 0.02, 0.2, () => {
          soft(M2, 0.44, 0.09, 0.36, 0.03);
          soft(M2.mat("clothB"), 0.4, 0.07, 0.34, 0.03, 0.01, 0.09, 0);
        });
        M2.at(-0.3, 0.98, 0, 0.5, () => {
          M2.mat("gold").lathe(
            [[0, 0], [0.06, 0], [0.055, 0.015], [0.015, 0.03], [0.013, 0.11], [0.03, 0.13], [0, 0.13]],
            14
          );
        });
      },
      rolls(M2) {
        for (const [m, r, y, z, L] of [
          ["clothB", 0.14, 0.14, -0.13, 1.8],
          ["clothD", 0.13, 0.13, 0.15, 1.65],
          ["clothC", 0.12, 0.35, 0, 1.5]
        ]) {
          M2.mat(m).at(
            -L / 2,
            y,
            z,
            0,
            () => M2.tilt(
              2,
              -T10,
              () => M2.lathe([[0, 0], [r * 0.3, 1e-3], [r, 0], [r, L], [r * 0.3, L - 1e-3], [0, L]], 18)
            )
          );
          M2.mat("oak");
          for (const s2 of [-0.3, 0.3])
            M2.tube(
              Array.from({ length: 13 }, (_, i) => {
                const a = i / 12 * 2 * PI7;
                return [s2 * L, y + Math.cos(a) * (r + 4e-3), z + Math.sin(a) * (r + 4e-3)];
              }),
              6e-3,
              4
            );
        }
      },
      cage(M2) {
        M2.mat("woodDark").lathe(
          [[0, 0], [0.17, 0], [0.15, 0.03], [0.03, 0.07], [0.028, 0.6], [0.26, 0.66], [0.26, 0.69], [0, 0.69]],
          20
        );
        M2.mat("gold").lathe([[0, 0.7], [0.22, 0.7], [0.22, 0.75], [0.21, 0.75], [0.21, 0.715], [0, 0.715]], 24);
        for (let i = 0; i < 18; i++) {
          const a = i / 18 * 2 * PI7, c = Math.sin(a), s2 = Math.cos(a);
          M2.tube(
            [
              [c * 0.215, 0.74, s2 * 0.215],
              [c * 0.215, 1.12, s2 * 0.215],
              [c * 0.17, 1.27, s2 * 0.17],
              [c * 0.07, 1.36, s2 * 0.07],
              [0, 1.38, 0]
            ],
            28e-4,
            4
          );
        }
        for (const y of [0.92, 1.12])
          M2.tube(
            Array.from({ length: 19 }, (_, i) => {
              const a = i / 18 * 2 * PI7;
              return [Math.sin(a) * 0.216, y, Math.cos(a) * 0.216];
            }),
            4e-3,
            4
          );
        M2.tube([[-0.21, 0.98, 0], [0, 0.96, 0], [0.21, 0.98, 0]], 5e-3, 5);
        M2.ball(0.018, 8, 0, 1.395, 0);
        M2.tube(
          Array.from({ length: 11 }, (_, i) => {
            const a = i / 10 * 2 * PI7;
            return [Math.sin(a) * 0.028, 1.44 + Math.cos(a) * 0.028, 0];
          }),
          35e-4,
          4
        );
      },
      screen(M2) {
        for (let i = 0; i < 3; i++)
          M2.at(-0.47 + i * 0.47, 0, 0, i % 2 ? 0.5 : -0.5, () => {
            M2.mat("woodDark");
            for (const s2 of [-1, 1]) M2.box(0.03, 1.63, 0.03, s2 * 0.235, 0, 0, "lrtkf");
            for (const y of [0.1, 0.78, 1.56]) M2.box(0.44, 0.04, 0.026, 0, y, 0);
            M2.mat("canvasStripe").box(0.44, 0.64, 8e-3, 0, 0.14, 0, "kf");
            M2.box(0.44, 0.74, 8e-3, 0, 0.82, 0, "kf");
          });
      },
      covered(M2) {
        M2.mat("bedSheet").surface(
          (s2, t) => {
            const a = s2 * 2 * PI7, q = 1 - t, back = Math.max(0, -Math.cos(a)) ** 0.7, H3 = 0.62 + 0.4 * back, r0 = 0.42 * Math.min(1, q * 1.9), drop = Math.max(0, q - 0.52) / 0.48, f = 1 + 0.07 * drop * Math.sin(a * 11 + 1) + 0.05 * drop * Math.sin(a * 5);
            return [
              Math.sin(a) * Math.max(5e-4, r0 + 0.045 * drop) * f,
              0.015 + (H3 + 0.02 * Math.sin(a * 3)) * (1 - drop) * (q < 0.52 ? 1 - 0.12 * (1 - q / 0.52) * back : 1),
              Math.cos(a) * Math.max(5e-4, r0 + 0.045 * drop) * f
            ];
          },
          60,
          22,
          1.4,
          1.2
        );
      },
      frames(M2) {
        for (const [w, h, z, x, m, r] of [
          [0.9, 0.66, -0.06, -0.12, "paintingB", 0.16],
          [0.6, 0.78, 0.06, 0.32, "painting", 0.2]
        ])
          M2.at(
            x,
            0,
            z,
            0,
            () => M2.tilt(0, -r, () => {
              M2.at(0, h / 2 + 0.09, 0, 0, () => framed(M2, w, h, m, "wood", 0.07));
            })
          );
        M2.at(-0.45, 0, 0.12, 0.3, () => {
          for (let i = 0; i < 4; i++)
            M2.at(0, i * 0.045, 0, i * 0.4 - 0.5, () => book(M2, "book" + (1 + i), 0.24, 0.043, 0.17));
        });
      },
      lantern(M2, it) {
        M2.at(0, it.h, 0, 0, () => chandelier(M2, 0.26, 4, it.h - 0.62));
      }
    },
    lamps: [
      { id: "attic-lamp", pos: [-1, UP5 + 2.02, 0], color: [1, 0.74, 0.46], power: 6.5, r: 0.25 },
      { id: "attic-lamp-e", pos: [3.12, UP5 + 1.88, 3.6], color: [1, 0.74, 0.46], power: 5, r: 0.2 },
      { id: "attic-lamp-w", pos: [-5.2, UP5 + 1.72, 2.4], color: [1, 0.74, 0.46], power: 4, r: 0.2 }
    ],
    views: [
      { id: "attic", title: "Чердак", at: [3.2, 1], look: [-3.6, UP5 + 1, -0.6], sees: "attic-gramophone" },
      { id: "attic-window", title: "Телескоп", at: [5.75, 4.1], look: [5.95, UP5 + 1.45, 7.4], sees: "attic-telescope" },
      { id: "attic-west", title: "Сундуки и конь", at: [-3.4, 0], look: [-5.9, UP5 + 0.6, -4.2], sees: "attic-trunk-a" }
    ],
    loci: [
      { id: "attic-1", title: "Макет виллы", at: [1.9, UP5 + 1.55, -2.3], view: "attic" },
      { id: "attic-2", title: "Телескоп", at: [5.9, UP5 + 1.85, 6.2], view: "attic-window" },
      { id: "attic-3", title: "Граммофон", at: [-0.9, UP5 + 1.65, 2.2], view: "attic" },
      { id: "attic-4", title: "Конь на полозьях", at: [-3.9, UP5 + 1.45, -3.5], view: "attic-west" },
      { id: "attic-5", title: "Большой сундук", at: [-6.7, UP5 + 0.95, -2.6], view: "attic-west" }
    ]
  };

  // src/rooms/balconies.js
  var b = terrace_default.build;
  var balconyFront = {
    zone: "balcony-front",
    text: "Плита на консолях под сенью портика. Отсюда видны фонтан, аллея и ворота, а колонны стоят на расстоянии вытянутой руки.",
    items: [
      ...[-1, 1].map((s2) => ({
        id: "balcony-front-ball-" + (s2 < 0 ? "w" : "e"),
        title: "Самшит в кадке",
        type: "ball",
        x: s2 * 1.88,
        z: 10.44,
        w: 0.52,
        d: 0.52,
        h: 1.12
      })),
      {
        id: "balcony-front-chair",
        title: "Кованый стул",
        type: "chair",
        x: 1.2,
        z: 10.2,
        ry: 0.15,
        w: 0.44,
        d: 0.48,
        h: 0.88
      }
    ],
    build: { ball: b.ball, chair: b.chair },
    lamps: [],
    views: [
      { id: "balcony-front", title: "Балкон над входом", at: [-0.5, 10.15], look: [0.6, 1.6, 27], sees: "fountain" }
    ],
    loci: [{ id: "balcony-front-1", title: "Перила над двором", at: [0.35, 4.75, 10.8], view: "balcony-front" }]
  };
  var balconyGarden = {
    zone: "balcony-garden",
    text: "Садовый балкон стоит на оси партера: внизу терраса, дальше солнечные часы и обелиск.",
    items: [
      ...[-1, 1].map((s2) => ({
        id: "balcony-garden-ball-" + (s2 < 0 ? "w" : "e"),
        title: "Самшит в кадке",
        type: "ball",
        x: s2 * 1.88,
        z: -10.44,
        w: 0.52,
        d: 0.52,
        h: 1.12
      })),
      {
        id: "balcony-garden-chair",
        title: "Кованый стул",
        type: "chair",
        x: -1.2,
        z: -10.2,
        ry: Math.PI,
        w: 0.44,
        d: 0.48,
        h: 0.88
      }
    ],
    build: { ball: b.ball, chair: b.chair },
    lamps: [],
    views: [{ id: "balcony-garden", title: "Садовый балкон", at: [0.5, -10.15], look: [0, 1, -26], sees: "sundial" }],
    loci: [{ id: "balcony-garden-1", title: "Перила над террасой", at: [0.3, 4.75, -10.8], view: "balcony-garden" }]
  };

  // src/rooms/anchors.js
  var anchors_default = {
    "court-1": { "p": [0.9, 0.445, 28.35], "surface": "water", "yaw": 0.975 },
    "court-2": { "p": [-4.12, 1.123, 13.85], "surface": "stone", "yaw": 0.714 },
    "court-3": { "p": [0, -0.565, 13.78], "surface": "stone", "yaw": 0 },
    "portico-1": { "p": [-1.35, 2.1, 12.088], "surface": "wall", "n": [0, 1] },
    "portico-2": { "p": [0, 2.47, 9.319], "surface": "wall", "n": [0, 1], "h": { "p": [-0.938, 0.25, 9.202], "n": [1, 0] } },
    "foyer-1": { "p": [-3.06, 0.507, 2.75], "surface": "seat", "yaw": 0.554, "h": { "p": [-3.488, 1.25, 2.75], "n": [1, 0] } },
    "foyer-2": { "p": [-1.13, 1.368, 3.62], "surface": "table", "yaw": 0.27 },
    "foyer-3": { "p": [0, 0, 5.6], "surface": "floor", "yaw": 0 },
    "foyer-4": { "p": [3.474, 1.5, 2.6], "surface": "wall", "n": [-1, 0], "h": { "p": [3.466, 1.25, 2.6], "n": [-1, 0] } },
    "living-1": { "p": [-8.72, 1.83, 0.412], "surface": "shelf", "yaw": 0.674, "h": { "p": [-8.669, 1.25, 0.317], "n": [1, 0] } },
    "living-2": { "p": [-7.34, 0.78, 4.3], "surface": "seat", "yaw": 1.113 },
    "living-3": { "p": [-11.25, 1.265, 4.5], "surface": "mantel", "yaw": 1.395, "h": { "p": [-11.438, 1.25, 4.5], "n": [1, 0] } },
    "living-4": { "p": [-8.05, 1.13, 6.1], "surface": "table", "yaw": 1.683 },
    "living-5": { "p": [-4.2, 0.787, 2.2], "surface": "table", "yaw": -1.044, "h": { "p": [-3.712, 1.25, 2.2], "n": [-1, 0] } },
    "living-6": { "p": [-6.72, 0.85, 6.992], "surface": "instrument", "yaw": -1.781 },
    "library-1": { "p": [-7.9, 0.807, -3.85], "surface": "table", "yaw": 0.876 },
    "library-2": { "p": [-10.6, 0.99, -0.79], "surface": "shelf", "yaw": 1.669, "h": { "p": [-10.991, 1.25, -0.451], "n": [1, 0] } },
    "library-3": { "p": [-10.8, 0.541, -6.95], "surface": "seat", "yaw": 1.212, "h": { "p": [-12.038, 1.25, -7.285], "n": [1, 0] } },
    "library-4": { "p": [-5.75, 1.165, -7.5], "surface": "floor", "yaw": -0.616, "h": { "p": [-4.927, 1.25, -8.913], "n": [0, 1] } },
    "landing-1": { "p": [-2.35, 4.096, -8.35], "surface": "seat", "yaw": 0.626, "h": { "p": [-1.775, 4.85, -8.913], "n": [0, 1] } },
    "landing-2": { "p": [-3.697, 4.95, 4.997], "surface": "wall", "n": [0.707, -0.707], "h": { "p": [-3.488, 4.85, 3.98], "n": [1, 0] } },
    "landing-3": { "p": [1.25, 4.605, 6.95], "surface": "rail", "yaw": -3.009, "h": { "p": [1.25, 4.85, 8.913], "n": [0, -1] } },
    "landing-4": { "p": [-3.15, 5.55, -2.05], "surface": "shelf", "yaw": 0.101, "h": { "p": [-3.144, 4.85, -2.05], "n": [-1, 0] } },
    "landing-5": { "p": [2.901, 3.6, -4.206], "surface": "floor", "yaw": -0.079, "h": { "p": [3.488, 4.85, -4.6], "n": [-1, 0] } },
    "balcony-front-1": { "p": [0.35, 4.604, 10.8], "surface": "rail", "yaw": -2.224, "h": { "p": [0.724, 4.85, 9.415], "n": [0, 1] } },
    "study-1": { "p": [8.7, 4.381, 4.5], "surface": "table", "yaw": -1.583 },
    "study-2": { "p": [12.024, 5.1, 4.5], "surface": "wall", "n": [-1, 0], "h": { "p": [12.016, 4.85, 4.5], "n": [-1, 0] } },
    "study-3": { "p": [4.45, 4.12, 7.2], "surface": "seat", "yaw": 1.839, "h": { "p": [3.712, 4.85, 7.2], "n": [1, 0] } },
    "study-4": { "p": [10.75, 4.321, 2], "surface": "table", "yaw": -1.292, "h": { "p": [12.038, 4.85, 2.751], "n": [-1, 0] } },
    "study-5": { "p": [7.9, 4.35, 8.5], "surface": "table", "yaw": -2.706, "h": { "p": [7.9, 4.85, 8.913], "n": [0, -1] } },
    "attic-1": { "p": [1.9, 8.423, -2.3], "surface": "table", "yaw": 0.375 },
    "attic-2": { "p": [5.9, 8.354, 6.2], "surface": "floor", "yaw": -3.07, "h": { "p": [5.312, 8.45, 6.2], "n": [1, 0] } },
    "attic-3": { "p": [-0.9, 8.03, 2.2], "surface": "instrument", "yaw": 1.856 },
    "attic-4": { "p": [-3.827, 7.2, -2.885], "surface": "floor", "yaw": 0.147, "h": { "p": [-3.9, 8.45, -5.488], "n": [0, 1] } },
    "attic-5": { "p": [-6.079, 7.2, -2.276], "surface": "floor", "yaw": 0.867, "h": { "p": [-7.488, 8.45, -2.6], "n": [1, 0] } },
    "bedroom-1": { "p": [-4.241, 4.15, 1.747], "surface": "drawer", "n": [-1, 0], "h": { "p": [-3.731, 4.85, 1.75], "n": [-1, 0] } },
    "bedroom-2": { "p": [-8.089, 3.6, 1.234], "surface": "floor", "yaw": 0.966, "h": { "p": [-8.436, 4.85, 0.722], "n": [0, 1] } },
    "bedroom-3": { "p": [-11.1, 4.217, 4.5], "surface": "bed", "yaw": 1.768, "h": { "p": [-11.588, 4.85, 4.5], "n": [1, 0] } },
    "bedroom-4": { "p": [-7.78, 4.356, 8.408], "surface": "table", "yaw": -2.813, "h": { "p": [-7.9, 4.85, 8.913], "n": [0, -1] } },
    "bedroom-5": { "p": [-5.7, 4.095, 7.6], "surface": "seat", "yaw": -2.075, "h": { "p": [-4.935, 4.85, 8.913], "n": [0, -1] } },
    "dressing-1": { "p": [-6.986, 4.15, -4.784], "surface": "drawer", "n": [0, -1] },
    "dressing-2": { "p": [-7.42, 5.54, -0.638], "surface": "shelf", "yaw": 2.701, "h": { "p": [-7.995, 4.85, -0.715], "n": [1, 0] } },
    "dressing-3": { "p": [-10.409, 3.6, -7.404], "surface": "floor", "yaw": 1.378, "h": { "p": [-12.038, 4.85, -7.5], "n": [1, 0] } },
    "dressing-4": { "p": [-11.914, 4.8, -4.5], "surface": "wall", "n": [1, 0], "h": { "p": [-11.906, 4.85, -4.5], "n": [1, 0] } },
    "balcony-garden-1": { "p": [0.3, 4.604, -10.8], "surface": "rail", "yaw": 0.298, "h": { "p": [0.688, 4.85, -9.307], "n": [-1, 0] } },
    "bath-1": { "p": [7.6, 4.845, -8.92], "surface": "seat", "yaw": -1.102, "h": { "p": [7.9, 4.85, -8.913], "n": [0, 1] } },
    "bath-2": { "p": [9.588, 4.085, -6.28], "surface": "water", "yaw": -1.792 },
    "bath-3": { "p": [10.426, 3.6, -2.232], "surface": "floor", "yaw": -2.296, "h": { "p": [10.467, 4.85, -1.555], "n": [1, 0] } },
    "bath-4": { "p": [5.93, 5.35, -0.438], "surface": "shelf", "yaw": 3.048, "h": { "p": [5.75, 4.85, -0.139], "n": [0, -1] } },
    "bath-5": { "p": [4.246, 4.44, -2.69], "surface": "table", "yaw": 2.265, "h": { "p": [3.712, 4.85, -2.75], "n": [1, 0] } },
    "dining-1": { "p": [4.084, 1.59, 1.95], "surface": "wall", "n": [1, 0], "h": { "p": [4.044, 1.25, 1.95], "n": [1, 0] } },
    "dining-2": { "p": [8.888, 0.55, 0.644], "surface": "drawer", "n": [0, 1], "h": { "p": [9, 1.25, 0.118], "n": [0, 1] } },
    "dining-3": { "p": [7.875, 1.042, 4.5], "surface": "table", "yaw": -1.076 },
    "dining-4": { "p": [11.81, 1.811, 4.5], "surface": "shelf", "yaw": -1.325, "h": { "p": [11.691, 1.25, 4.905], "n": [0, -1] } },
    "dining-5": { "p": [10.66, 0.72, 7.42], "surface": "table", "yaw": -1.741, "h": { "p": [10.823, 1.25, 8.913], "n": [0, -1] } },
    "kitchen-1": { "p": [3.988, 1.625, -3.12], "surface": "shelf", "yaw": 2.753, "h": { "p": [3.846, 1.25, -3.19], "n": [0, -1] } },
    "kitchen-2": { "p": [7.9, 0.915, -8.3], "surface": "table", "yaw": -0.4, "h": { "p": [7.9, 1.25, -8.913], "n": [0, 1] } },
    "kitchen-3": { "p": [7.92, 0.92, -5.75], "surface": "table", "yaw": -0.597 },
    "kitchen-4": { "p": [11.91, 1.585, -4.5], "surface": "table", "yaw": -1.155, "h": { "p": [12.038, 1.25, -4.5], "n": [-1, 0] } },
    "kitchen-5": { "p": [8.742, 0.764, -2.98], "surface": "table", "yaw": -1.183 },
    "gallery-1": { "p": [0, 1.363, -4.88], "surface": "stone", "yaw": -2.967, "h": { "p": [0, 1.25, -4.612], "n": [0, -1] } },
    "gallery-2": { "p": [2.35, 0.481, -7.95], "surface": "seat", "yaw": -0.988, "h": { "p": [2.913, 1.25, -8.913], "n": [0, 1] } },
    "gallery-3": { "p": [-2.84, 0, -7.926], "surface": "floor", "yaw": 0.326, "h": { "p": [-3.488, 1.25, -8.4], "n": [1, 0] } },
    "terrace-1": { "p": [-5.75, 0.891, -11], "surface": "table", "yaw": 1.738, "h": { "p": [-5.75, 0.25, -9.387], "n": [0, -1] } },
    "terrace-2": { "p": [2.52, 1.302, -12.5], "surface": "rail", "yaw": -0.77, "h": { "p": [2.558, 0.25, -12.5], "n": [-1, 0] } },
    "garden-1": { "p": [0, 0.369, -28.5], "surface": "stone", "yaw": 3.142 },
    "garden-2": { "p": [-8, -0.85, -28.5], "surface": "stone", "yaw": 0.403 },
    "garden-3": { "p": [-11.15, -0.292, -32.6], "surface": "seat", "yaw": 0.544 },
    "garden-4": { "p": [-20.35, 0.298, -28.5], "surface": "stone", "yaw": 1.308, "h": { "p": [-21.359, 0.25, -28.5], "n": [1, 0] } },
    "garden-5": { "p": [14.1, -0.127, -29.3], "surface": "seat", "yaw": -1.242, "h": { "p": [14.582, 0.25, -29.434], "n": [-0.991, -0.131] } },
    "side-1": { "p": [17.82, -0.302, -5.35], "surface": "seat", "yaw": -2.759, "h": { "p": [18.03, 0.25, -6.557], "n": [0.282, 0.959] } },
    "side-2": { "p": [20.6, 0.195, 4.4], "surface": "water", "yaw": -0.811 }
  };

  // src/rooms/index.js
  var ROOMS = [
    court,
    portico,
    foyer_default,
    living_default,
    library_default,
    landing_default,
    balconyFront,
    study_default,
    attic_default,
    bedroom_default,
    dressing_default,
    balconyGarden,
    bath_default,
    dining_default,
    kitchen_default,
    gallery_default,
    terrace_default,
    garden_default,
    side_default,
    cellar_default
  ];
  var roomByZone = Object.fromEntries(ROOMS.map((r) => [r.zone, r]));
  var VIEWS = ROOMS.flatMap((r) => r.views.map((v) => ({ ...v, zone: r.zone })));
  var viewById = Object.fromEntries(VIEWS.map((v) => [v.id, v]));
  var LOCI = ROOMS.flatMap(
    (r) => r.loci.map((l) => {
      const a = anchors_default[l.id] || { p: l.at, surface: "table" };
      return {
        ...l,
        zone: r.zone,
        anchor: a.p,
        surface: a.surface,
        normal: a.n || null,
        yaw: a.yaw || 0,
        hand: a.h || null
      };
    })
  );
  var LAMPS = ROOMS.flatMap(
    (r) => r.lamps.map((l) => ({ ...l, zone: r.zone, group: l.fire ? null : l.group || r.zone }))
  );
  var GROUPS = [...new Set(LAMPS.filter((l) => l.group).map((l) => l.group))];
  var groupOf = (id) => GROUPS.indexOf(id);
  var ITEMS = ROOMS.flatMap((r) => r.items.map((i) => ({ ...i, zone: r.zone })));
  var ROUTE = [
    "court",
    "court-axis",
    "portico",
    "foyer",
    "foyer-west",
    "living",
    "living-hearth",
    "living-window",
    "library",
    "library-window",
    "foyer-stairfoot",
    "landing-front",
    "balcony-front",
    "study",
    "study-window",
    "attic",
    "attic-west",
    "attic-window",
    "study-chess",
    "bedroom",
    "dressing",
    "landing-garden",
    "balcony-garden",
    "bath",
    "landing",
    "foyer-east",
    "dining",
    "kitchen",
    "gallery",
    "terrace",
    "garden-pool",
    "garden",
    "garden-gazebo",
    "side"
  ];

  // src/build/shell.js
  var { halfX: HX4, halfZ: HZ3, wall: W3, storey: S3, ground: G4, cornice: C, eaves: E, overhang: OV, ridge: R2 } = DIM;
  var FINISH = {
    foyer: ["marbleTile", "wallHall"],
    gallery: ["cotto", "wallGarden"],
    living: ["parquet", "wallLiving"],
    dining: ["parquet", "wallDining"],
    kitchen: ["floorKitchen", "wallKitchen"],
    library: ["parquet", "wallLibrary"],
    landing: ["boards", "wallHall"],
    bedroom: ["bedFloor", "wallBedroom"],
    bath: ["bathFloor", "wallBath"],
    dressing: ["boards", "wallDressing"],
    study: ["boards", "wallStudy"]
  };
  function roomSides(z) {
    const [x0, z0, x1, z1] = z.rect, f = z.floor;
    const sides = [
      { n: [0, 1], ry: 0, axis: "x", at: z0, from: x0, to: x1 },
      { n: [0, -1], ry: Math.PI, axis: "x", at: z1, from: x0, to: x1 },
      { n: [1, 0], ry: Math.PI / 2, axis: "z", at: x0, from: z0, to: z1 },
      { n: [-1, 0], ry: -Math.PI / 2, axis: "z", at: x1, from: z0, to: z1 }
    ];
    for (const s2 of sides)
      s2.openings = OPENINGS.filter((o) => {
        const w = wallById[o.wall];
        if (w.floor !== f || w.axis !== s2.axis || !o.sides.includes(z.id)) return false;
        return Math.abs(Math.abs(w.at - s2.at) - w.t / 2) < 0.01 && o.at > s2.from && o.at < s2.to;
      });
    return sides;
  }
  var sideOrigin = (s2, y) => s2.axis === "x" ? [0, y, s2.at] : [s2.at, y, 0];
  var sideLocal = (s2, a) => s2.axis === "x" ? s2.n[1] > 0 ? a : -a : s2.n[0] > 0 ? -a : a;
  function wallFace(M2, from, to, y0, y1, holes) {
    const us = M2.cuts(
      from,
      to,
      holes.flatMap((h) => [h.x - h.w / 2, h.x + h.w / 2])
    ), vs = M2.cuts(
      y0,
      y1,
      holes.flatMap((h) => [h.y0, h.y1])
    );
    M2.grid(
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      us,
      vs,
      (u, v) => holes.some((h) => Math.abs(u - h.x) < h.w / 2 && v > h.y0 && v < h.y1)
    );
  }
  var PROFILE = {
    base: [[0, 0], [0.022, 0], [0.022, 0.13], [0.012, 0.15], [0.012, 0.165], [0, 0.175]].slice(1),
    crown: [
      [0, -0.2],
      [0.018, -0.2],
      [0.018, -0.165],
      [0.045, -0.14],
      [0.06, -0.09],
      [0.1, -0.055],
      [0.13, -0.045],
      [0.13, -0.015],
      [0.15, -0.015],
      [0.15, 0]
    ]
  };
  function rooms(M2) {
    for (const z of ZONES) {
      if (!indoor(z.id) || z.floor === 2 || z.floor === 3) continue;
      const F2 = FLOORS[z.floor], [x0, z0, x1, z1] = z.rect, [floorMat, wallMat] = FINISH[z.id], upper = z.floor === 1;
      const inVoid = (x, zz) => x > VOID.x0 && x < VOID.x1 && zz > VOID.z0 && zz < VOID.z1;
      const vx = [VOID.x0 - x0, VOID.x1 - x0], vz = [VOID.z0 - z0, VOID.z1 - z0], hasVoid = z.id === "landing" || z.id === "foyer";
      M2.in(z.id, "shell", () => {
        const us = M2.cuts(0, x1 - x0, hasVoid ? vx : []), vs = M2.cuts(0, z1 - z0, hasVoid ? vz : []), mx = (x1 - x0) / 2, mz = (z1 - z0) / 2;
        M2.mat(floorMat).grid(
          [x0, F2.y, z1],
          [1, 0, 0],
          [0, 0, -1],
          us,
          M2.cuts(0, z1 - z0, hasVoid ? vz.map((q) => z1 - z0 - q) : []),
          z.id === "landing" ? (u, v) => inVoid(x0 + u, z1 - v) : null,
          [-mx, -mz]
        );
        const P2 = SPIRAL, st = z.id === "study", H3 = P2.hole;
        M2.mat("ceiling").grid(
          [x0, F2.ceiling, z0],
          [1, 0, 0],
          [0, 0, 1],
          st ? M2.cuts(0, x1 - x0, [P2.x - H3 - x0, P2.x + H3 - x0]) : us,
          st ? M2.cuts(0, z1 - z0, [P2.z - H3 - z0, P2.z + H3 - z0]) : vs,
          z.id === "foyer" ? (u, v) => inVoid(x0 + u, z0 + v) : st ? (u, v) => Math.abs(x0 + u - P2.x) < H3 && Math.abs(z0 + v - P2.z) < H3 : null
        );
        if (st) {
          const a = [P2.x - H3, P2.z - H3, P2.x + H3, P2.z + H3], y0 = F2.ceiling, y1 = 2 * S3;
          M2.mat("trim");
          M2.quad([a[0], y0, a[1]], [a[2], y0, a[1]], [a[2], y1, a[1]], [a[0], y1, a[1]]);
          M2.quad([a[2], y0, a[3]], [a[0], y0, a[3]], [a[0], y1, a[3]], [a[2], y1, a[3]]);
          M2.quad([a[0], y0, a[3]], [a[0], y0, a[1]], [a[0], y1, a[1]], [a[0], y1, a[3]]);
          M2.quad([a[2], y0, a[1]], [a[2], y0, a[3]], [a[2], y1, a[3]], [a[2], y1, a[1]]);
          M2.molding(
            [[0, 0], [0.04, 0], [0.04, 0.05], [0, 0.07]].slice(1),
            [
              [a[0], a[1]],
              [a[2], a[1]],
              [a[2], a[3]],
              [a[0], a[3]]
            ],
            y0 - 0.02,
            true
          );
        }
        for (const s2 of roomSides(z)) {
          const a = sideLocal(s2, s2.from), b2 = sideLocal(s2, s2.to), from = Math.min(a, b2), to = Math.max(a, b2);
          const holes = s2.openings.map((o) => ({ o, x: sideLocal(s2, o.at), w: o.w, y0: o.sill, y1: o.sill + o.h }));
          M2.at(...sideOrigin(s2, F2.y), s2.ry, () => {
            M2.mat(wallMat);
            wallFace(M2, from, to, 0, F2.ceiling - F2.y, holes);
            M2.mat("trim");
            const doors = holes.filter((h) => h.o.type !== "window").sort((p, q) => p.x - q.x), cw = 0.12;
            let c = from;
            for (const d of [...doors, null]) {
              const e = d ? d.x - d.w / 2 - cw : to;
              if (e - c > 0.02)
                M2.molding(PROFILE.base, [[c, 0], [e, 0]], 0);
              if (d) c = d.x + d.w / 2 + cw;
            }
            for (const h of holes)
              M2.at(h.x, 0, 0, 0, () => {
                M2.mat("trim");
                if (h.o.type === "window") {
                  casing(M2, h.w, h.y1 - h.y0, h.y0);
                  M2.box(h.w + 0.34, 0.045, 0.16, 0, h.y0 - 0.045, 0.06);
                  M2.box(h.w + 0.24, 0.09, 0.03, 0, h.y0 - 0.135, 0.015);
                } else casing(M2, h.w, h.y1);
              });
          });
        }
        M2.mat("trim").molding(PROFILE.crown, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], F2.ceiling, true);
        if (z.id === "foyer") {
          const y0 = S3 - DIM.slab, y1 = S3, V = VOID;
          M2.mat("trim");
          M2.quad([V.x0, y0, V.z0], [V.x1, y0, V.z0], [V.x1, y1, V.z0], [V.x0, y1, V.z0]);
          M2.quad([V.x1, y0, V.z1], [V.x0, y0, V.z1], [V.x0, y1, V.z1], [V.x1, y1, V.z1]);
          M2.quad([V.x0, y0, V.z1], [V.x0, y0, V.z0], [V.x0, y1, V.z0], [V.x0, y1, V.z1]);
          M2.quad([V.x1, y0, V.z0], [V.x1, y0, V.z1], [V.x1, y1, V.z1], [V.x1, y1, V.z0]);
          M2.molding(
            [[0, 0], [0.05, 0], [0.05, 0.06], [0.03, 0.09], [0.03, 0.2], [0.05, 0.22], [0.05, 0.31], [0, 0.31]].slice(1),
            [[V.x0, V.z0], [V.x1, V.z0], [V.x1, V.z1], [V.x0, V.z1]],
            y0 - 0.01,
            true
          );
        }
      });
      if (upper) continue;
    }
  }
  function openings(M2) {
    for (const o of OPENINGS) {
      const w = wallById[o.wall], y = FLOORS[w.floor].y, inner = o.type === "window" ? o.sides[0] : w.outer ? o.sides.find(indoor) : o.into || o.sides[0];
      const [x0, z0, x1, z1] = zoneById[inner].rect, mid = w.axis === "x" ? (z0 + z1) / 2 : (x0 + x1) / 2, sgn = Math.sign(mid - w.at);
      const ry = w.axis === "x" ? sgn > 0 ? 0 : Math.PI : sgn > 0 ? Math.PI / 2 : -Math.PI / 2, t = w.t / 2, a = o.w / 2, h0 = o.sill, h1 = o.sill + o.h;
      const pos = w.axis === "x" ? [o.at, y, w.at] : [w.at, y, o.at];
      M2.in(
        inner,
        w.outer ? "windows" : "shell",
        () => M2.at(...pos, ry, () => {
          M2.mat("trim");
          M2.quad([-a, h0, t], [-a, h0, -t], [-a, h1, -t], [-a, h1, t]);
          M2.quad([a, h0, -t], [a, h0, t], [a, h1, t], [a, h1, -t]);
          M2.quad([-a, h1, t], [-a, h1, -t], [a, h1, -t], [a, h1, t]);
          M2.mat(o.type === "window" ? "trim" : "marble");
          M2.quad([-a, h0, t], [a, h0, t], [a, h0, -t], [-a, h0, -t]);
          if (o.type === "window") sashWindow(M2, o, inner, h0, h1, -t + 0.13);
          else if (o.type === "arch") {
          } else {
            const lw = o.w / o.leaves, lh = o.leafH || o.h, glazed = o.type === "french";
            if (lh < o.h) {
              M2.mat(o.main ? "woodDark" : "trim").box(o.w, 0.07, 0.12, 0, lh, -t + 0.12);
              sash(M2, o.w, lh + 0.07, h1, -t + 0.12, true);
            }
            if (!o.main) {
              const open = glazed ? 1.62 : 2.85;
              M2.mat("trim");
              const c = Math.cos(ry), s2 = Math.sin(ry), hinge = (q) => ({
                id: `${o.id}:${q < 0 ? 0 : 1}`,
                zone: inner,
                kind: "door",
                door: o.id,
                pivot: [pos[0] + c * q * a + s2 * (t + 0.03), 0, pos[2] - s2 * q * a + c * (t + 0.03)],
                axis: [0, 1, 0],
                closed: -q * open
              });
              if (o.leaves === 2) {
                part(
                  M2,
                  hinge(-1),
                  () => M2.at(-a, 0, t + 0.03, -open, () => leaf(M2, lw - 4e-3, lh - 0.01, "trim", glazed))
                );
                part(
                  M2,
                  hinge(1),
                  () => M2.at(a, 0, t + 0.03, open + Math.PI, () => mirroredLeaf(M2, lw - 4e-3, lh - 0.01, glazed))
                );
              } else
                part(
                  M2,
                  hinge(-1),
                  () => M2.at(-a, 0, t + 0.03, -open, () => leaf(M2, lw - 0.01, lh - 0.01, "trim", glazed))
                );
            }
          }
        })
      );
      if (w.outer)
        M2.in(
          "facade",
          "shell",
          () => M2.at(...w.axis === "x" ? [o.at, y, w.at - sgn * t] : [w.at - sgn * t, y, o.at], ry + Math.PI, () => {
            M2.mat("limestone");
            const cw = 0.17;
            casing(M2, o.w, o.h, o.sill, false, cw);
            if (o.type === "window") {
              M2.box(o.w + 0.5, 0.1, 0.2, 0, o.sill - 0.1, 0.09);
              for (const s2 of [-1, 1]) M2.box(0.1, 0.16, 0.12, s2 * (o.w / 2 + 0.1), o.sill - 0.26, 0.06);
              if (w.floor === 0) {
                M2.box(o.w + 0.4, 0.12, 0.035, 0, h1 + cw + 0.03, 0.017);
                M2.box(o.w + 0.62, 0.07, 0.17, 0, h1 + cw + 0.15, 0.085);
              }
            }
          })
        );
    }
  }
  function mirroredLeaf(M2, w, h, glazed) {
    M2.at(0, 0, 0.045, 0, () => leaf(M2, w, h, "trim", glazed));
  }
  function sash(M2, w, y0, y1, z, fan = false) {
    const f = 0.055, h = y1 - y0;
    M2.mat("trim");
    for (const s2 of [-1, 1]) M2.box(f, h, 0.07, s2 * (w / 2 - f / 2), y0, z);
    M2.box(w - 2 * f, f, 0.07, 0, y0, z);
    M2.box(w - 2 * f, f, 0.07, 0, y1 - f, z);
    if (fan) {
      for (const x of [-w / 4, 0, w / 4]) M2.box(0.028, h - 2 * f, 0.035, x, y0 + f, z);
    } else {
      M2.box(0.05, h - 2 * f, 0.06, 0, y0 + f, z);
      for (const k of [1, 2, 3]) M2.box(w - 2 * f, k === 2 ? 0.045 : 0.026, 0.045, 0, y0 + h * k / 4, z);
    }
    M2.mat("pane").pane(w - 2 * f, h - 2 * f, 6e-3, 0, y0 + f, z, fan ? 4 : 2, fan ? 1 : 4);
  }
  function sashWindow(M2, o, zone, y0, y1, z) {
    const f = 0.055, w = o.w, m = (y0 + y1) / 2, iw = w - 2 * f, half = (a, b2, d) => {
      M2.mat("trim");
      M2.box(iw, 0.045, 0.04, 0, a, d);
      M2.box(iw, 0.045, 0.04, 0, b2 - 0.045, d);
      for (const s2 of [-1, 1]) M2.box(0.04, b2 - a - 0.09, 0.04, s2 * (iw / 2 - 0.02), a + 0.045, d, "lrkf");
      M2.box(0.028, b2 - a - 0.09, 0.03, 0, a + 0.045, d, "lrkf");
      M2.box(iw - 0.08, 0.026, 0.03, 0, (a + b2) / 2 - 0.013, d);
      M2.mat("pane").pane(iw - 0.08, b2 - a - 0.09, 6e-3, 0, a + 0.045, d, 2, 2);
    };
    M2.mat("trim");
    for (const s2 of [-1, 1]) M2.box(f, y1 - y0, 0.11, s2 * (w / 2 - f / 2), y0, z);
    M2.box(iw, f, 0.11, 0, y1 - f, z);
    M2.box(iw, 0.03, 0.11, 0, y0, z);
    half(m - 0.022, y1 - f, z - 0.024);
    part(M2, { id: "sash:" + o.id, zone, kind: "slide", open: m - y0 - 0.12 }, () => {
      half(y0 + 0.03, m + 0.022, z + 0.024);
      M2.mat("gold").box(0.09, 0.012, 0.03, 0, y0 + 0.05, z + 0.055);
    });
  }
  function facades(M2) {
    M2.in("facade", "shell", () => {
      const face = (id, ry, half, off) => M2.at(
        ...ry === 0 ? [0, 0, off] : ry === Math.PI ? [0, 0, -off] : ry > 0 ? [off, 0, 0] : [-off, 0, 0],
        ry,
        () => {
          const holes = OPENINGS.filter((o) => o.wall === id + 0 || o.wall === id + 1).map((o) => {
            const y = FLOORS[wallById[o.wall].floor].y + o.sill, x = ry === 0 ? o.at : ry === Math.PI ? -o.at : ry > 0 ? -o.at : o.at;
            return { x, w: o.w, y0: y, y1: y + o.h };
          });
          M2.mat("stucco");
          wallFace(M2, -half, half, 0, C, holes);
        }
      );
      M2.tess = 0.4;
      face("front", 0, HX4, HZ3);
      face("back", Math.PI, HX4, HZ3);
      face("east", Math.PI / 2, HZ3, HX4);
      face("west", -Math.PI / 2, HZ3, HX4);
      const around2 = (d = 0) => [[-HX4 - d, HZ3 + d], [HX4 + d, HZ3 + d], [HX4 + d, -HZ3 - d], [-HX4 - d, -HZ3 - d]];
      M2.mat("plinth").molding(
        [[0.09, G4], [0.09, -0.1], [0.05, -0.04], [0.02, 4e-3], [0, 4e-3]],
        around2(),
        0,
        true,
        0.5
      );
      M2.mat("limestone").molding(
        [[0, 3.3], [0.05, 3.3], [0.05, 3.4], [0.09, 3.43], [0.09, 3.5], [0, 3.55]],
        breakPath(),
        0,
        false,
        0.6
      );
      M2.molding(
        [
          [0, 6.72],
          [0.05, 6.72],
          [0.05, 6.86],
          [0.09, 6.9],
          [0.09, 7.12],
          [0.26, 7.14],
          [0.26, 7.2],
          [0.46, 7.24],
          [0.46, 7.38],
          [0.55, 7.5],
          [0.55, E]
        ],
        around2(),
        0,
        true,
        0.6
      );
      const t0 = M2.tess;
      M2.tess = 1;
      for (const [ry, half, off] of [[0, HX4, HZ3], [Math.PI, HX4, HZ3], [Math.PI / 2, HZ3, HX4], [-Math.PI / 2, HZ3, HX4]])
        M2.at(
          ...ry === 0 ? [0, 0, off] : ry === Math.PI ? [0, 0, -off] : ry > 0 ? [off, 0, 0] : [-off, 0, 0],
          ry,
          () => {
            const n2 = Math.floor(2 * half / 0.3);
            for (let i = 0; i <= n2; i++) {
              const x = -half + 2 * half * i / n2;
              if (ry === 0 && Math.abs(x) < 4.4) continue;
              M2.box(0.15, 0.12, 0.13, x, 7, 0.15, "lrbf");
            }
            for (const s2 of [-1, 1])
              for (let k = 0; k * 0.42 < 6.6; k++) {
                const wd = k % 2 ? 0.42 : 0.66;
                if (k * 0.42 + 0.39 > 3.28 && k * 0.42 < 3.56) continue;
                M2.box(wd, 0.39, 0.045, s2 * (half - wd / 2 + 0.022), k * 0.42 + 0.02, 0.022);
              }
          }
        );
      M2.tess = t0;
    });
  }
  function breakPath() {
    return [[4.35, HZ3], [HX4, HZ3], [HX4, -HZ3], [-HX4, -HZ3], [-HX4, HZ3], [-4.35, HZ3]];
  }
  var roofY = (x, z) => {
    const k = (R2 - E) / (HZ3 + OV), dx = HX4 + OV - Math.abs(x), dz = HZ3 + OV - Math.abs(z);
    return E + k * Math.min(dx, dz);
  };
  function roof(M2) {
    M2.in("roof", "roof", () => {
      const X = HX4 + OV, Z2 = HZ3 + OV, rx = X - Z2, k = (R2 - E) / Z2, st = 0.9;
      const slope = (l0, r0, z0, l1, r1, z1) => {
        const b2 = M2.batch(), nu = Math.max(1, Math.ceil(Math.max(r0 - l0, r1 - l1) / st)), nv = Math.max(1, Math.ceil((z0 - z1) * 1.07 / st)), n2 = [0, 1 / Math.hypot(1, k), k / Math.hypot(1, k)], id = b2.pos.length / 3;
        for (let j = 0; j <= nv; j++)
          for (let i = 0; i <= nu; i++) {
            const t = j / nv, s2 = i / nu, z = z0 + (z1 - z0) * t, x = (l0 + (l1 - l0) * t) * (1 - s2) + (r0 + (r1 - r0) * t) * s2;
            M2.v(b2, [x, E + k * (Z2 - z), z], n2, x + X, (Z2 - z) * Math.hypot(1, k));
          }
        for (let j = 0; j < nv; j++)
          for (let i = 0; i < nu; i++) {
            const q = id + j * (nu + 1) + i;
            b2.idx.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1);
          }
      };
      M2.mat("roof");
      {
        const h = (z) => rx + z, za = 7.45, zb = 5.3, d = 0.62;
        slope(-X, X, Z2, -h(za), h(za), za);
        slope(-h(zb), h(zb), zb, -rx, rx, 0);
        slope(-h(za), -5.9 - d, za, -h(zb), -5.9 - d, zb);
        slope(-5.9 + d, 5.9 - d, za, -5.9 + d, 5.9 - d, zb);
        slope(5.9 + d, h(za), za, 5.9 + d, h(zb), zb);
      }
      M2.quad([X, E, -Z2], [-X, E, -Z2], [-rx, R2, 0], [rx, R2, 0], st);
      M2.quad([X, E, Z2], [X, E, -Z2], [rx, R2, 0], [rx, R2, 1e-4], st);
      M2.quad([-X, E, -Z2], [-X, E, Z2], [-rx, R2, 1e-4], [-rx, R2, 0], st);
      M2.tube([[-rx, R2 + 0.03, 0], [0, R2 + 0.03, 0], [rx, R2 + 0.03, 0]], 0.11, 8);
      for (const a of [-1, 1])
        for (const b2 of [-1, 1])
          M2.tube(
            [
              [a * X, E + 0.03, b2 * Z2],
              [a * (X + rx) / 2, (E + R2) / 2 + 0.03, b2 * Z2 / 2],
              [a * rx, R2 + 0.03, 0]
            ],
            0.1,
            8
          );
      M2.mat("iron");
      M2.molding(
        [[-0.02, -0.02], [0.09, -0.02], [0.12, 0.05], [0.12, 0.08]],
        [[-X, Z2], [X, Z2], [X, -Z2], [-X, -Z2]],
        E - 0.02,
        true,
        2
      );
      M2.in("roof", "ice", () => {
        M2.mat("ice");
        const rnd = seeded(77), edge2 = (a, b2) => {
          const L = Math.hypot(b2[0] - a[0], b2[1] - a[1]);
          for (let t = 0.2; t < L - 0.2; t += 0.12 + rnd() * 0.3) {
            if (rnd() < 0.3) continue;
            const f = t / L, x = a[0] + (b2[0] - a[0]) * f, z = a[1] + (b2[1] - a[1]) * f, n2 = [
              Math.sign(x) * (Math.abs(Math.abs(x) - X) < 0.01 ? 1 : 0),
              Math.sign(z) * (Math.abs(Math.abs(z) - Z2) < 0.01 ? 1 : 0)
            ], h = 0.08 + rnd() ** 2 * 0.62, r = 0.018 + rnd() * 0.025;
            M2.lathe(
              [[0, -h], [r * 0.25, -h * 0.75], [r * 0.7, -h * 0.35], [r, -0.01], [0, 0]],
              7,
              x + n2[0] * 0.1,
              E - 0.05,
              z + n2[1] * 0.1
            );
          }
        };
        edge2([-X, Z2], [X, Z2]);
        edge2([X, Z2], [X, -Z2]);
        edge2([X, -Z2], [-X, -Z2]);
        edge2([-X, -Z2], [-X, Z2]);
      });
      for (const a of [-1, 1])
        for (const b2 of [-1, 1])
          M2.tube(
            [
              [a * (HX4 - 0.85), E - 0.03, b2 * (Z2 + 0.02)],
              [a * (HX4 - 0.85), 6.6, b2 * (HZ3 + 0.09)],
              [a * (HX4 - 0.85), 3.4, b2 * (HZ3 + 0.13)],
              [a * (HX4 - 0.85), G4 + 0.1, b2 * (HZ3 + 0.14)]
            ],
            0.05,
            8
          );
      for (const s2 of [-1, 1])
        M2.at(s2 * 5.9, 0, 7.5, 0, () => {
          const w = 0.72, y0 = roofY(0, 7.5) - 0.15, y1 = 9.42, ap = 9.82, zb = (y) => 9.925 - (y - E) / k - 7.5;
          M2.mat("stucco");
          for (const q of [-1, 1]) {
            const A = [q * w, y0, 0], B3 = [q * w, y1, 0], D3 = [q * w, y1, zb(y1) - 0.1], F2 = [q * w, y0, Math.min(-0.02, zb(y0) - 0.1)];
            q > 0 ? M2.quad(A, F2, D3, B3) : M2.quad(F2, A, B3, D3);
          }
          M2.mat("limestone").box(2 * w, 0.32, 0.06, 0, y0, -0.03, "f");
          M2.box(0.24, 0.72, 0.08, -w + 0.12, y0 + 0.32, -0.02);
          M2.box(0.24, 0.72, 0.08, w - 0.12, y0 + 0.32, -0.02);
          M2.box(2 * w, y1 - y0 - 1.04, 0.08, 0, y0 + 1.04, -0.02);
          M2.tri([-w - 0.06, y1, 0.02], [w + 0.06, y1, 0.02], [0, ap, 0.02]);
          M2.box(2 * w + 0.36, 0.06, 0.2, 0, y1 - 0.05, 0.03);
          M2.at(0, 0, -0.03, 0, () => sash(M2, 2 * w - 0.48, y0 + 0.32, y0 + 1.04, 0, true));
          M2.mat("roof");
          const e = w + 0.2, ye = y1 - 0.06;
          M2.quad([e, ye, 0.18], [e, ye, zb(ye) - 0.15], [0, ap + 0.05, zb(ap) - 0.15], [0, ap + 0.05, 0.18]);
          M2.quad([-e, ye, zb(ye) - 0.15], [-e, ye, 0.18], [0, ap + 0.05, 0.18], [0, ap + 0.05, zb(ap) - 0.15]);
          M2.mat("limestone");
          M2.quad([-e, ye - 0.08, 0.18], [0, ap - 0.04, 0.18], [0, ap + 0.05, 0.18], [-e, ye, 0.18]);
          M2.quad([0, ap - 0.04, 0.18], [e, ye - 0.08, 0.18], [e, ye, 0.18], [0, ap + 0.05, 0.18]);
        });
      const c = CHIMNEY, yb = 7.4;
      M2.mat("brick").box(c.d, c.top - yb - 0.4, c.w, c.x, yb, c.z, "lrkf");
      M2.mat("limestone").box(c.d + 0.16, 0.12, c.w + 0.16, c.x, c.top - 1, c.z);
      M2.box(c.d + 0.12, 0.1, c.w + 0.12, c.x, c.top - 0.5, c.z);
      M2.box(c.d + 0.26, 0.14, c.w + 0.26, c.x, c.top - 0.4, c.z);
      M2.mat("brick");
      for (const q of [-0.4, 0.4])
        M2.lathe(
          [[0.17, 0], [0.13, 0.32], [0.17, 0.36], [0.17, 0.42], [0.12, 0.42], [0.1, 0.05], [0, 0.05]],
          14,
          c.x,
          c.top - 0.26,
          c.z + q
        );
    });
  }
  function portico2(M2) {
    M2.in("portico", "shell", () => {
      M2.tess = 0.4;
      const P2 = PLATFORMS[0], cz = COLUMNS.z, H3 = COLUMNS.height, hw = 4.25, zf = cz + 0.45;
      M2.mat("paving").grid([P2.x0, 0, P2.z1], [1, 0, 0], [0, 0, -1], M2.cuts(0, P2.x1 - P2.x0), M2.cuts(0, P2.z1 - P2.z0));
      M2.mat("plinth");
      M2.quad([P2.x0, G4, P2.z1], [P2.x1, G4, P2.z1], [P2.x1, 0, P2.z1], [P2.x0, 0, P2.z1]);
      M2.quad([P2.x1, G4, P2.z1], [P2.x1, G4, P2.z0], [P2.x1, 0, P2.z0], [P2.x1, 0, P2.z1]);
      M2.quad([P2.x0, G4, P2.z0], [P2.x0, G4, P2.z1], [P2.x0, 0, P2.z1], [P2.x0, 0, P2.z0]);
      outerSteps(M2, STEPS[0]);
      for (const s2 of [-1, 1]) {
        M2.mat("limestone").box(0.9, 0.7, 1.9, s2 * 4.12, G4, 13.3);
        M2.box(1, 0.1, 2, s2 * 4.12, G4 + 0.7, 13.3);
      }
      M2.mat("limestone");
      for (const x of COLUMNS.xs)
        M2.at(x, 0, cz, 0, () => {
          const r = COLUMNS.r;
          M2.box(r * 2.7, 0.13, r * 2.7);
          const p = [
            [r * 1.3, 0.13],
            [r * 1.36, 0.18],
            [r * 1.3, 0.25],
            [r * 1.12, 0.28],
            [r * 1.1, 0.33],
            [r * 1.2, 0.37],
            [r * 1.1, 0.41],
            [r, 0.45]
          ];
          for (let i = 1; i <= 12; i++) {
            const t = i / 12;
            p.push([r * (1 - 0.16 * t ** 1.8), 0.45 + (H3 - 0.95) * t]);
          }
          p.push(
            [r * 0.9, H3 - 0.47],
            [r * 0.9, H3 - 0.42],
            [r * 0.84, H3 - 0.4],
            [r * 0.84, H3 - 0.28],
            [r * 1, H3 - 0.2],
            [r * 1.12, H3 - 0.14]
          );
          M2.lathe(p, 28);
          M2.box(r * 2.5, 0.14, r * 2.5, 0, H3 - 0.14, 0);
        });
      for (const x of [-3.7, 3.7])
        M2.at(x, 0, HZ3, 0, () => {
          M2.box(0.66, 0.3, 0.14, 0, 0, 0.07);
          M2.box(0.56, H3 - 0.55, 0.1, 0, 0.3, 0.05);
          M2.box(0.7, 0.25, 0.16, 0, H3 - 0.25, 0.08);
        });
      const y0 = H3, prof = [
        [0, y0],
        [0, y0 + 0.3],
        [0.05, y0 + 0.32],
        [0.05, y0 + 0.4],
        [0.02, y0 + 0.42],
        [0.02, y0 + 0.68],
        [0.1, y0 + 0.72],
        [0.28, y0 + 0.78],
        [0.28, y0 + 0.92],
        [0.36, y0 + 1],
        [0.36, E]
      ];
      M2.molding(prof, [[-hw, HZ3], [-hw, zf], [hw, zf], [hw, HZ3]], 0, false, 0.5);
      M2.mat("trim");
      const cu = M2.cuts(0, 2 * hw), cv = M2.cuts(0, zf - HZ3);
      M2.grid([-hw, y0 + 0.12, HZ3], [1, 0, 0], [0, 0, 1], cu, cv);
      M2.box(2 * hw, 0.12, 0.8, 0, y0, zf - 0.4, "bkf");
      for (const x of COLUMNS.xs) M2.box(0.5, 0.12, zf - HZ3 - 0.8, x, y0, HZ3 + (zf - HZ3 - 0.8) / 2, "lrb");
      const e = hw + 0.36, zr = zf + 0.36, ap = E + 1.62, k = (R2 - E) / (HZ3 + OV), zEnd = HZ3 + OV - (ap - E) / k, tz = zf + 0.03;
      M2.mat("stucco").tri([-hw, E, tz], [hw, E, tz], [0, E + 1.5, tz]);
      M2.mat("limestone");
      const sl = Math.atan2(ap - E, e), len2 = Math.hypot(e, ap - E);
      for (const s2 of [-1, 1])
        M2.at(
          s2 * e,
          E,
          zf,
          0,
          () => M2.tilt(2, s2 > 0 ? Math.PI - sl : sl, () => M2.box(len2, 0.24, 0.36, len2 / 2, s2 > 0 ? 0 : -0.24, 0.18))
        );
      M2.box(2 * e, 0.05, 0.4, 0, E - 0.05, zf + 0.18, "t");
      M2.at(0, E + 0.72, tz, 0, () => {
        M2.tilt(
          0,
          Math.PI / 2,
          () => M2.lathe(
            [[0, 0.05], [0.3, 0.05], [0.34, 0.09], [0.42, 0.09], [0.46, 0.04], [0.46, 0]].reverse(),
            28
          )
        );
      });
      M2.mat("roof");
      M2.quad([e, E, zr], [e, E, HZ3 + OV - 0.05], [0, ap, zEnd - 0.05], [0, ap, zr], 0.8);
      M2.quad([-e, E, HZ3 + OV - 0.05], [-e, E, zr], [0, ap, zr], [0, ap, zEnd - 0.05], 0.8);
      M2.tess = 0.28;
    });
  }
  function outerSteps(M2, s2) {
    const rise = (s2.yTop - G4) / s2.risers;
    M2.mat("limestone");
    for (let i = 0; i < s2.risers - 1; i++) {
      const y = s2.yTop - (i + 1) * rise, z = s2.zTop + s2.dir * (i + 0.5) * s2.tread;
      M2.box(s2.x1 - s2.x0, y - G4, s2.tread, (s2.x0 + s2.x1) / 2, G4, z, s2.dir > 0 ? "lrtf" : "lrtk", 0.5);
      M2.box(s2.x1 - s2.x0 + 0.04, 0.04, s2.tread + 0.03, (s2.x0 + s2.x1) / 2, y - 5e-3, z + s2.dir * 0.015, "lrtfk", 0.5);
    }
  }
  function stair(M2) {
    M2.in("foyer", "stair", () => {
      const s2 = STAIR, hw = s2.halfWidth, tops = [];
      for (let i = 0; i < 10; i++) tops.push([s2.startZ - i * s2.tread, s2.startZ - (i + 1) * s2.tread, (i + 1) * s2.rise]);
      tops.push([s2.landingFrom, s2.landingTo, 11 * s2.rise]);
      for (let i = 0; i < 10; i++)
        tops.push([s2.landingTo - i * s2.tread, s2.landingTo - (i + 1) * s2.tread, (12 + i) * s2.rise]);
      let prev = 0;
      for (const [zf, zb, y] of tops) {
        M2.mat("trim").quad([-hw, prev, zf], [hw, prev, zf], [hw, y - 0.04, zf], [-hw, y - 0.04, zf]);
        M2.mat("wood").box(2 * hw + 0.05, 0.04, zf - zb + 0.03, 0, y - 0.04, (zf + zb) / 2 + 0.015);
        M2.mat("runner");
        const b2 = 0.72;
        runnerQuad(M2, b2, [prev + 3e-3, zf + 0.012], [y - 0.045, zf + 0.012]);
        runnerQuad(M2, b2, [y - 0.045, zf + 0.045], [y + 8e-3, zf + 0.045]);
        runnerQuad(M2, b2, [y + 8e-3, zf + 0.045], [y + 8e-3, zb]);
        M2.mat("trim");
        M2.quad([-hw, 0, zb], [-hw, 0, zf], [-hw, y - 0.04, zf], [-hw, y - 0.04, zb]);
        M2.quad([hw, 0, zf], [hw, 0, zb], [hw, y - 0.04, zb], [hw, y - 0.04, zf]);
        prev = y;
      }
      M2.mat("trim").quad([-hw, prev, s2.endZ], [hw, prev, s2.endZ], [hw, S3, s2.endZ], [-hw, S3, s2.endZ]);
      M2.mat("runner");
      runnerQuad(M2, 0.72, [prev, s2.endZ + 0.012], [S3 + 8e-3, s2.endZ + 0.012]);
      M2.mat("trim").quad([hw, 0, s2.endZ], [-hw, 0, s2.endZ], [-hw, S3 - DIM.slab, s2.endZ], [hw, S3 - DIM.slab, s2.endZ]);
      for (const q of [-1, 1])
        M2.at(q * hw, 0, 0, q * Math.PI / 2, () => {
          for (const [a, b2, h] of [[-0.5, 0.5, 1.5], [0.8, 1.8, 1.9], [2, 3.3, 2.5]])
            panelFrame(M2, q > 0 ? a : -b2, 0.3, q > 0 ? b2 : -a, h, 2e-3, 0.05);
        });
      const H3 = 0.92;
      for (const q of [-1, 1]) {
        const x = q * (hw - 0.07), line = [];
        for (const [i, [zf, zb, y]] of tops.entries()) {
          const n2 = i === 10 ? 8 : 2;
          for (let k = 0; k < n2; k++) {
            if (i === 0 && k === 0) continue;
            const z = zf + (zb - zf) * (k + 0.5) / n2, slope = i === 10 ? 0 : (k + 0.5) / n2 * s2.rise;
            M2.mat("trim").at(x, y, z, 0, () => baluster(M2, H3 + slope));
          }
        }
        const r1 = 11 * s2.rise;
        line.push(
          [x, s2.rise + H3, s2.startZ - 0.02],
          [x, (s2.rise + r1) / 2 + H3, (s2.startZ + s2.landingFrom) / 2],
          [x, r1 + H3, s2.landingFrom],
          [x, r1 + H3, 0],
          [x, r1 + H3, s2.landingTo],
          [x, (r1 + S3) / 2 + H3, (s2.landingTo + s2.endZ) / 2],
          [x, S3 + H3, s2.endZ]
        );
        handrail(M2, line);
        newel(M2, x, 0, s2.startZ + 0.03, 1.2);
        newel(M2, x, S3, s2.endZ - 0.06, 1.06);
      }
    });
    M2.in("landing", "stair", () => {
      const V = VOID, y = S3, o = 0.07;
      balustrade(M2, [V.x0 - o, V.z0 - o], [V.x0 - o, V.z1 + o], y);
      balustrade(M2, [V.x1 + o, V.z0 - o], [V.x1 + o, V.z1 + o], y);
      balustrade(M2, [V.x0 - o, V.z1 + o], [V.x1 + o, V.z1 + o], y);
      for (const q of [-1, 1]) {
        balustrade(M2, [q * (V.x1 + o), V.z0 - o], [q * 1.2, V.z0 - o], y);
        newel(M2, q * (V.x1 + o), y, V.z1 + o, 1.06);
        newel(M2, q * (V.x1 + o), y, V.z0 - o, 1.06);
        newel(M2, q * (V.x1 + o), y, 1.65, 1.06, false);
      }
    });
  }
  function runnerQuad(M2, b2, [y0, z0], [y1, z1]) {
    M2.quad([-b2, y0, z0], [b2, y0, z0], [b2, y1, z1], [-b2, y1, z1]);
  }
  function spiral(M2) {
    const s2 = SPIRAL, rise = (s2.y1 - s2.y0) / s2.risers, A = (u) => (s2.from - u) * Math.PI / 180, P2 = (r, u, y) => [s2.x + Math.cos(A(u)) * r, y, s2.z + Math.sin(A(u)) * r];
    M2.in("study", "stair", () => {
      M2.mat("iron").cyl(0.05, 0.05, s2.y1 - s2.y0 + 0.98, 12, s2.x, s2.y0, s2.z);
      M2.mat("gold").ball(0.075, 14, s2.x, s2.y1 + 1.04, s2.z);
      M2.mat("iron").cyl(0.16, 0.16, 0.02, 18, s2.x, s2.y0, s2.z);
      const du = s2.turn / s2.risers;
      for (let i = 0; i < s2.risers - 1; i++) {
        const y = s2.y0 + (i + 1) * rise, u0 = i * du - 1.5, u1 = (i + 1) * du, n2 = 3, U = Array.from({ length: n2 + 1 }, (_, k) => u0 + (u1 - u0) * k / n2);
        M2.mat("oak");
        for (let k = 0; k < n2; k++) {
          M2.quad(P2(0.05, U[k], y), P2(s2.r, U[k], y), P2(s2.r, U[k + 1], y), P2(0.05, U[k + 1], y));
          M2.quad(
            P2(0.05, U[k + 1], y - 0.045),
            P2(s2.r, U[k + 1], y - 0.045),
            P2(s2.r, U[k], y - 0.045),
            P2(0.05, U[k], y - 0.045)
          );
          M2.quad(P2(s2.r, U[k], y - 0.045), P2(s2.r, U[k + 1], y - 0.045), P2(s2.r, U[k + 1], y), P2(s2.r, U[k], y));
        }
        M2.quad(P2(0.05, u0, y - 0.045), P2(s2.r, u0, y - 0.045), P2(s2.r, u0, y), P2(0.05, u0, y));
        M2.quad(P2(s2.r, u1, y - 0.045), P2(0.05, u1, y - 0.045), P2(0.05, u1, y), P2(s2.r, u1, y));
        M2.mat("iron");
        for (const q of [0.25, 0.75]) {
          const u = i * du + du * q, b3 = P2(s2.r - 0.045, u, 0), top2 = s2.y0 + u / du * rise + 0.95;
          M2.tube(
            [
              [b3[0], y, b3[2]],
              [b3[0], (y + top2) / 2, b3[2]],
              [b3[0], top2, b3[2]]
            ],
            9e-3,
            5
          );
          if (q === 0.25) M2.ball(0.02, 7, b3[0], y + 0.42, b3[2]);
        }
      }
      const rail2 = [];
      for (let u = du * 0.25; u <= s2.turn; u += 7) rail2.push(P2(s2.r - 0.045, u, s2.y0 + u / du * rise + 0.95));
      M2.mat("woodDark").tube(rail2, 0.026, 8);
      const c = [s2.x, s2.y1, s2.z], a = [s2.x - s2.hole, s2.y1, s2.z], b2 = [s2.x - s2.hole, s2.y1, s2.z + s2.hole], dn = (p) => [p[0], p[1] - 0.05, p[2]];
      M2.mat("boards").tri(c, a, b2);
      M2.tri(dn(c), dn(b2), dn(a));
      M2.quad(dn(c), dn(b2), b2, c);
      M2.quad(dn(a), dn(c), c, a);
    });
  }
  function attic(M2) {
    const A = ATTIC, y = 2 * S3, H3 = SPIRAL.hole, top2 = (x, z) => roofY(x, z) - 0.17, rx = HX4 - HZ3, X = A.x, Z2 = A.z, zc = X - rx, P2 = (x, z) => [x, top2(x, z), z];
    M2.in("attic", "shell", () => {
      const hole = (x, z) => Math.abs(x - SPIRAL.x) < H3 && Math.abs(z - SPIRAL.z) < H3;
      M2.mat("boards").grid(
        [-X, y, Z2],
        [1, 0, 0],
        [0, 0, -1],
        M2.cuts(0, 2 * X, [SPIRAL.x - H3 + X, SPIRAL.x + H3 + X]),
        M2.cuts(0, 2 * Z2, [Z2 - SPIRAL.z - H3, Z2 - SPIRAL.z + H3]),
        (u, v) => hole(u - X, Z2 - v)
      );
      const wallUp = (x0, z0, x1, z1) => {
        const L = Math.hypot(x1 - x0, z1 - z0);
        M2.surface(
          (s2, t) => {
            const x = x0 + (x1 - x0) * s2, z = z0 + (z1 - z0) * s2;
            return [x, y + (top2(x, z) - y) * t, z];
          },
          Math.max(1, Math.round(L / 0.35)),
          6,
          L,
          2
        );
      };
      M2.mat("plaster");
      wallUp(-X, -Z2, X, -Z2);
      wallUp(X, -Z2, X, Z2);
      wallUp(-X, Z2, -X, -Z2);
      const N2 = [[X, 6.5], [5.3, -5.3], [-6.5, -X]];
      for (const [a, b2] of N2) wallUp(a, Z2, b2, Z2);
      M2.mat("ceiling");
      const q = (a, b2, c2, d) => M2.quad(P2(...a), P2(...b2), P2(...c2), P2(...d), 0.5);
      q([-X, zc], [X, zc], [X, Z2], [-X, Z2]);
      q([-rx, 0], [rx, 0], [X, zc], [-X, zc]);
      q([X, -zc], [-X, -zc], [-X, -Z2], [X, -Z2]);
      q([rx, 0], [-rx, 0], [-X, -zc], [X, -zc]);
      for (const s2 of [-1, 1]) {
        const n2 = 6;
        for (let i = 0; i < n2; i++) {
          const z0 = -zc + 2 * zc * i / n2, z1 = -zc + 2 * zc * (i + 1) / n2, in0 = [s2 * (rx + Math.abs(z0)), z0], in1 = [s2 * (rx + Math.abs(z1)), z1], o0 = [s2 * X, z0], o1 = [s2 * X, z1];
          const poly = [in0, o0, o1, in1].filter(
            (p, k, L) => k === 0 || Math.hypot(p[0] - L[k - 1][0], p[1] - L[k - 1][1]) > 1e-4
          );
          const t = poly.length === 3 ? (a, b2, c2) => M2.surface(
            (u, v) => {
              const p = [a[0] + (b2[0] - a[0]) * u, a[1] + (b2[1] - a[1]) * u], q2 = [p[0] + (c2[0] - p[0]) * v, p[1] + (c2[1] - p[1]) * v];
              return P2(...q2);
            },
            6,
            6
          ) : (a, b2, c2, d) => M2.quad(P2(...a), P2(...b2), P2(...c2), P2(...d), 0.5);
          t(...s2 > 0 ? poly : poly.slice().reverse());
        }
      }
      for (const n2 of A.niches) {
        const w = A.nicheHalf, z1 = A.nicheZ, y1 = 9.3, ap = 9.74, x0 = n2 - w, x1 = n2 + w, yk = top2(n2, Z2);
        M2.mat("boards").quad([x0, y, z1], [x1, y, z1], [x1, y, Z2], [x0, y, Z2]);
        M2.mat("plaster");
        M2.quad([x0, y, z1], [x0, y, Z2], [x0, y1, Z2], [x0, y1, z1]);
        M2.quad([x1, y, Z2], [x1, y, z1], [x1, y1, z1], [x1, y1, Z2]);
        const f = (a, b2, c2, d) => M2.quad([x1 - a, c2, z1], [x1 - b2, c2, z1], [x1 - b2, d, z1], [x1 - a, d, z1]);
        f(0, 2 * w, y, 8.665);
        f(0, w - 0.48, 8.665, 9.385);
        f(w + 0.48, 2 * w, 8.665, 9.385);
        M2.tri([x1, y1, z1], [x0, y1, z1], [n2, ap, z1]);
        M2.quad([x0, yk, Z2], [x1, yk, Z2], [x1, y1, Z2], [x0, y1, Z2]);
        M2.tri([x0, y1, Z2], [x1, y1, Z2], [n2, ap, Z2]);
        M2.mat("ceiling");
        M2.quad([x0, y1, z1], [x0, y1, Z2], [n2, ap, Z2], [n2, ap, z1]);
        M2.quad([x1, y1, Z2], [x1, y1, z1], [n2, ap, z1], [n2, ap, Z2]);
        M2.mat("oak").box(2 * w, 0.045, 0.2, n2, 8.62, z1 - 0.09);
        for (const s2 of [-1, 1]) M2.box(0.14, yk - y, 0.16, n2 + s2 * (w + 0.05), y, Z2 - 0.02);
      }
      M2.mat("oak");
      const bar = (a, b2, w = 0.1, h2 = 0.14) => {
        const d = [b2[0] - a[0], b2[1] - a[1], b2[2] - a[2]], L = Math.hypot(...d), yaw = Math.atan2(-d[2], d[0]), pitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
        M2.at(...a, yaw, () => M2.tilt(2, pitch, () => M2.box(L, h2, w, L / 2, -h2, 0, "lrbkf", 0.6)));
      };
      bar(P2(-rx, 0), P2(rx, 0), 0.16, 0.22);
      for (const a of [-1, 1]) for (const b2 of [-1, 1]) bar(P2(a * X, b2 * zc), P2(a * rx, 0), 0.13, 0.18);
      for (let i = -3; i <= 3; i++) {
        const x = i * 1.04;
        for (const b2 of [-1, 1]) bar(P2(x, b2 * Z2), P2(x, 0));
        if (i % 3 === 0) bar([x, 10.15, -3.1], [x, 10.15, 3.1], 0.12, 0.16);
      }
      for (const x of [4.6, 5.9, 7.1])
        for (const a of [-1, 1])
          for (const b2 of [-1, 1]) {
            if (b2 > 0 && x === 5.9) continue;
            bar(P2(a * x, b2 * Z2), P2(a * x, b2 * (x - rx)));
          }
      for (const z of [-2.6, -1.3, 0, 1.3, 2.6]) for (const a of [-1, 1]) bar(P2(a * X, z), P2(a * (rx + Math.abs(z)), z));
      M2.mat("trim").molding(PROFILE.base, [[-X, -Z2], [X, -Z2], [X, Z2], [6.62, Z2]], y);
      M2.molding(PROFILE.base, [[5.18, Z2], [-5.18, Z2]], y);
      M2.molding(PROFILE.base, [[-6.62, Z2], [-X, Z2], [-X, -Z2]], y);
      const h = H3 + 0.03, sx = SPIRAL.x, sz = SPIRAL.z, c = [[sx - h, sz], [sx - h, sz - h], [sx + h, sz - h], [sx + h, sz + h], [sx - h, sz + h]];
      for (let i = 0; i < 4; i++) balustrade(M2, c[i], c[i + 1], y, 0.9, 0.16);
      for (const p of c) newel(M2, p[0], y, p[1], 1.02, p === c[0] || p === c[4]);
    });
    M2.in("attic", "loft", () => {
      const y0 = y - 0.01, t = M2.tess;
      M2.tess = 3;
      M2.mat("stucco");
      for (const [a, b2, c, d] of [
        [-HX4, -HZ3, HX4, -Z2 - 0.12],
        [-HX4, Z2 + 0.12, HX4, HZ3],
        [-HX4, -Z2 - 0.12, -X - 0.12, Z2 + 0.12],
        [X + 0.12, -Z2 - 0.12, HX4, Z2 + 0.12]
      ])
        M2.grid([a, y0, d], [1, 0, 0], [0, 0, -1], M2.cuts(0, c - a), M2.cuts(0, d - b2));
      M2.tess = t;
    });
  }
  function balconies(M2) {
    for (const [zone, ry] of [
      ["balcony-front", 0],
      ["balcony-garden", Math.PI]
    ])
      M2.in(
        zone,
        "shell",
        () => M2.at(0, 0, ry ? -HZ3 : HZ3, ry, () => {
          const D3 = 1.5, W22 = 2.3;
          M2.mat("paving").box(2 * W22, 1e-3, D3, 0, S3 - 1e-3, D3 / 2, "t");
          M2.mat("limestone").box(2 * W22, 0.1, D3, 0, S3 - 0.101, D3 / 2, "lrbf");
          M2.molding(
            [[0, 0], [0.05, 0], [0.05, 0.03], [0.02, 0.05], [0, 0.07]].slice(1),
            [[-W22, 0], [-W22, D3], [W22, D3], [W22, 0]],
            S3 - 0.08
          );
          for (const x of [-1.42, 1.42])
            M2.surface(
              (a, t) => {
                const q = 1.15 * (1 - t), h2 = 0.1 + 0.46 * Math.max(0, 1 - q / 1.15) ** 1.5;
                return [x + (0.5 - a) * 0.2, S3 - 0.1 - h2, q];
              },
              2,
              10
            );
          for (const x of [-1.42, 1.42])
            for (const s2 of [-1, 1])
              for (let i = 0; i < 8; i++) {
                const f = (i2) => {
                  const q = 1.15 * i2 / 8;
                  return [q, S3 - 0.1 - (0.1 + 0.46 * (1 - q / 1.15) ** 1.5)];
                }, [a, ya] = f(i), [b2, yb] = f(i + 1), X = x + s2 * 0.1;
                s2 > 0 ? M2.quad([X, ya, a], [X, S3 - 0.1, a], [X, S3 - 0.1, b2], [X, yb, b2], 1) : M2.quad([X, ya, a], [X, yb, b2], [X, S3 - 0.1, b2], [X, S3 - 0.1, a], 1);
              }
          for (const x of [-2.1, 2.1]) M2.box(0.16, 0.14, 1.3, x, S3 - 0.24, 0.65, "lrbf");
          const y0 = S3, h = 0.98, path = [[-2.25, 0.02], [-2.25, 1.42], [2.25, 1.42], [2.25, 0.02]];
          M2.mat("iron");
          for (const yy of [0.09, 0.8])
            for (let i = 0; i < 3; i++)
              M2.tube(
                [path[i], [(path[i][0] + path[i + 1][0]) / 2, (path[i][1] + path[i + 1][1]) / 2], path[i + 1]].map((p) => [
                  p[0],
                  y0 + yy,
                  p[1]
                ]),
                0.011,
                5
              );
          for (let i = 0; i < 3; i++) {
            const [a, b2] = [path[i], path[i + 1]], L = Math.hypot(b2[0] - a[0], b2[1] - a[1]), n2 = Math.round(L / 0.125);
            for (let k = 0; k < n2; k++) {
              const t = k / n2, x = a[0] + (b2[0] - a[0]) * t, z = a[1] + (b2[1] - a[1]) * t;
              M2.box(k % 4 ? 0.012 : 0.022, h, k % 4 ? 0.012 : 0.022, x, y0, z, "lrkf", 1);
              if (k % 4 === 2) {
                const g2 = 2 * Math.PI, w = 0.05, dx = (b2[0] - a[0]) / L, dz = (b2[1] - a[1]) / L;
                M2.tube(
                  Array.from({ length: 11 }, (_, j) => [
                    x + dx * w * Math.cos(j / 10 * g2),
                    y0 + 0.45 + w * 1.5 * Math.sin(j / 10 * g2),
                    z + dz * w * Math.cos(j / 10 * g2)
                  ]),
                  6e-3,
                  4
                );
              }
            }
          }
          M2.mat("woodDark");
          for (let i = 0; i < 3; i++)
            M2.tube(
              [path[i], [(path[i][0] + path[i + 1][0]) / 2, (path[i][1] + path[i + 1][1]) / 2], path[i + 1]].map((p) => [
                p[0],
                y0 + h,
                p[1]
              ]),
              0.026,
              8
            );
        })
      );
  }
  function terrace(M2) {
    M2.in("terrace", "shell", () => {
      M2.tess = 0.5;
      const P2 = PLATFORMS[1];
      M2.mat("paving").grid([P2.x0, 0, P2.z1], [1, 0, 0], [0, 0, -1], M2.cuts(0, P2.x1 - P2.x0), M2.cuts(0, P2.z1 - P2.z0));
      M2.mat("plinth");
      M2.quad([P2.x1, G4, P2.z0], [P2.x0, G4, P2.z0], [P2.x0, 0, P2.z0], [P2.x1, 0, P2.z0]);
      M2.quad([P2.x1, G4, P2.z1], [P2.x1, G4, P2.z0], [P2.x1, 0, P2.z0], [P2.x1, 0, P2.z1]);
      M2.quad([P2.x0, G4, P2.z0], [P2.x0, G4, P2.z1], [P2.x0, 0, P2.z1], [P2.x0, 0, P2.z0]);
      outerSteps(M2, STEPS[1]);
      const z = P2.z0 + 0.2;
      stoneBalustrade(M2, [-8.8, z], [-2.4, z], 0);
      stoneBalustrade(M2, [2.4, z], [8.8, z], 0);
      stoneBalustrade(M2, [-8.8, z], [-8.8, -HZ3 - 0.3], 0);
      stoneBalustrade(M2, [8.8, z], [8.8, -HZ3 - 0.3], 0);
      M2.tess = 0.28;
    });
  }
  function mainDoorLeaf(M2, side) {
    M2.in(
      "dynamic",
      side > 0 ? "leafR" : "leafL",
      () => M2.at(0, 0, 0, side > 0 ? Math.PI : 0, () => leaf(M2, 0.948, 2.44, "woodDark"))
    );
  }
  function buildShell(M2) {
    rooms(M2);
    openings(M2);
    facades(M2);
    roof(M2);
    portico2(M2);
    stair(M2);
    spiral(M2);
    attic(M2);
    balconies(M2);
    terrace(M2);
  }

  // src/rooms/switches.js
  var LEAVES = leafSolids();
  var underLeaf = (x, z) => LEAVES.some((b2) => {
    const dx = x - b2.x, dz = z - b2.z, u = b2.c * dx - b2.s * dz, v = b2.s * dx + b2.c * dz;
    return Math.abs(u) < b2.hx + 0.14 && Math.abs(v) < b2.hz + 0.14;
  });
  var DOOR = {
    foyer: "door-main",
    gallery: "door-terrace",
    living: "door-living",
    dining: "door-dining",
    library: "door-library",
    kitchen: "door-kitchen",
    bedroom: "door-bedroom",
    study: "door-study",
    dressing: "door-dressing",
    bath: "door-bath"
  };
  var crowd = (zone, x, z) => ITEMS.filter((i) => i.zone === zone && Math.hypot(i.x - x, i.z - z) < Math.max(i.w || 0.5, i.d || 0.5) / 2 + 0.45).length;
  var SWITCHES = Object.entries(DOOR).map(([zone, door]) => {
    const o = OPENINGS.find((q) => q.id === door), w = wallById[o.wall], [cx, cz] = openingCenter(o), r = zoneById[zone].rect, mid = w.axis === "x" ? (r[1] + r[3]) / 2 : (r[0] + r[2]) / 2, side = Math.sign(mid - w.at), off = w.t / 2 + 0.012;
    const cand = [0.32, 0.6, 1, 1.35, 1.75].flatMap(
      (d) => [-1, 1].map((q) => {
        const along = (w.axis === "x" ? cx : cz) + q * (o.w / 2 + d);
        return w.axis === "x" ? [along, w.at + side * off] : [w.at + side * off, along];
      })
    ).filter((p) => !underLeaf(...p));
    const [x, z] = cand.map((p, i) => [p, crowd(zone, ...p) * 10 + i]).sort((a, b2) => a[1] - b2[1])[0][0], y = openingFloorY(o) + 1.32;
    const ry = w.axis === "x" ? side > 0 ? 0 : Math.PI : side > 0 ? Math.PI / 2 : -Math.PI / 2;
    return {
      id: "switch-" + zone,
      zone,
      group: groupOf(zone),
      at: [x, y, z],
      ry,
      normal: w.axis === "x" ? [0, 0, side] : [side, 0, 0]
    };
  });
  var attic2 = LAMPS.find((l) => l.id === "attic-lamp");
  var CORDS = [
    {
      id: "switch-attic",
      zone: "attic",
      group: groupOf("attic"),
      at: [attic2.pos[0] + 0.18, attic2.pos[1] - 0.75, attic2.pos[2]]
    }
  ];
  function switchPlate(M2) {
    M2.tilt(0, Math.PI / 2, () => {
      M2.mat("gold").cyl(0.05, 0.044, 8e-3, 20, 0, 0, 0);
      M2.mat("ivory").cyl(0.017, 0.015, 0.03, 12, 0, 8e-3, 0);
    });
    M2.mat("ivory").box(0.012, 0.05, 0.012, 0, 0, 0.032);
  }
  function cord(M2, top2, len2) {
    M2.mat("linen").cyl(3e-3, 3e-3, len2, 5, top2[0], top2[1] - len2, top2[2], false);
    M2.mat("gold").ball(0.014, 8, top2[0], top2[1] - len2 - 0.01, top2[2]);
  }

  // src/rooms/story.js
  var UP6 = FLOORS[1].y;
  var ATT = FLOORS[2].y;
  function sheet2(M2, w, d, mat = "paper") {
    M2.mat(mat).box(w, 2e-3, d, 0, 0, 0, "lrbtkf", 1);
  }
  function envelope(M2, w = 0.2, d = 0.11) {
    sheet2(M2, w, d);
    M2.mat("paper").tri([-w / 2, 22e-4, -d / 2], [0, 22e-4, d * 0.1], [w / 2, 22e-4, -d / 2]);
  }
  var BUILD = {
    mailbox(M2) {
      M2.mat("iron").box(0.34, 0.42, 0.2, 0, 0, 0);
      M2.box(0.38, 0.04, 0.24, 0, 0.42, 0);
      M2.mat("gold").box(0.22, 0.018, 0.01, 0, 0.31, 0.105);
      M2.box(0.03, 0.05, 0.01, 0, 0.16, 0.105);
    },
    estateMap(M2) {
      M2.mat("estateMap").box(0.84, 2e-3, 0.6, 0, 0, 0, "lrbtkf", 1);
      M2.mat("book3").box(0.05, 0.03, 0.62, -0.42, 0, 0);
    },
    note(M2) {
      sheet2(M2, 0.15, 0.2);
      M2.mat("ivory").cyl(0.03, 0.035, 0.09, 12, 0.13, 0, -0.04);
    },
    card(M2) {
      M2.tilt(0, Math.PI / 2, () => sheet2(M2, 0.12, 0.17));
      M2.mat("gold").cyl(6e-3, 6e-3, 0.012, 6, 0, 0.07, 3e-3);
    },
    letter(M2) {
      envelope(M2);
      M2.at(0.03, 3e-3, 0.02, 0.25, () => envelope(M2, 0.19, 0.1));
    },
    bundle(M2) {
      for (let i = 0; i < 7; i++) M2.at(0, i * 4e-3, 0, i % 2 ? 0.04 : -0.03, () => envelope(M2));
      M2.mat("velvetRed").box(0.012, 0.034, 0.122, 0, -2e-3, 0);
      M2.box(0.212, 0.034, 0.012, 0, -2e-3, 0);
    },
    keepersBook(M2) {
      M2.mat("leather").box(0.36, 0.08, 0.27, 0, 0, 0);
      M2.mat("paper").box(0.34, 0.07, 0.255, 8e-3, 5e-3, 0, "rtkf");
      M2.mat("gold").box(0.1, 2e-3, 0.06, 0, 0.08, 0);
    },
    journal(M2) {
      M2.mat("woodDark").cyl(0.17, 0.17, 0.03, 18, 0, 0.42, 0);
      for (const a of [0, 2.1, 4.2])
        M2.tube(
          [
            [Math.cos(a) * 0.12, 0.42, Math.sin(a) * 0.12],
            [Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17]
          ],
          0.015,
          5
        );
      M2.mat("book2").box(0.16, 0.02, 0.22, 0, 0.45, 0);
      M2.mat("paper").box(0.15, 0.018, 0.21, 4e-3, 0.451, 0, "rkf");
    },
    portrait(M2, it) {
      const a = 0.27, b2 = 0.36, n2 = 40, bt = (M2.mat("portrait" + it.k), M2.batch()), c = M2.v(bt, [0, 0, 0.012], [0, 0, 1], 0.5, 0.5), ring2 = [];
      for (let i = 0; i < n2; i++) {
        const t = i / n2 * Math.PI * 2;
        ring2.push(
          M2.v(bt, [Math.cos(t) * a, Math.sin(t) * b2, 0.012], [0, 0, 1], 0.5 + Math.cos(t) * 0.5, 0.5 + Math.sin(t) * 0.5)
        );
      }
      for (let i = 0; i < n2; i++) bt.idx.push(c, ring2[i], ring2[(i + 1) % n2]);
      M2.mat("gold").tube(
        Array.from({ length: n2 }, (_, i) => {
          const t = i / n2 * Math.PI * 2;
          return [Math.cos(t) * (a + 0.03), Math.sin(t) * (b2 + 0.03), 0.03];
        }),
        0.032,
        7,
        true
      );
      M2.mat("woodDark").box(2 * a + 0.04, 0.01, 0.02, 0, -b2 - 0.07, 0.01);
      M2.mat("gold").box(0.2, 0.045, 8e-3, 0, -b2 - 0.12, 0.012);
    }
  };
  var g = SITE.gate;
  var Z = SITE.z1 - 0.4;
  var STORY_ITEMS = [
    {
      id: "mailbox",
      zone: "court",
      at: [g + 0.45, DIM.ground + 1.05, Z - 0.52],
      ry: Math.PI,
      build: "mailbox",
      title: "Почтовый ящик у ворот"
    },
    { id: "estate-map", zone: "library", at: [-7.25, 0.782, -4.1], ry: 0.12, build: "estateMap", title: "Карта усадьбы" },
    {
      id: "kitchen-note",
      zone: "kitchen",
      at: [8.72, 0.762, -2.92],
      ry: 0.5,
      build: "note",
      title: "Записка на кухонном столе"
    },
    {
      id: "portico-note",
      zone: "portico",
      at: [1.32, 1.42, DIM.halfZ + 4e-3],
      ry: 0,
      build: "card",
      title: "Карточка у двери"
    },
    {
      id: "bed-letter",
      zone: "bedroom",
      at: [-11.5, UP6 + 0.622, 3.08],
      ry: 1.3,
      build: "letter",
      title: "Письмо на тумбочке"
    },
    {
      id: "desk-letters",
      zone: "study",
      at: [8.55, UP6 + 0.782, 4.05],
      ry: 1.1,
      build: "bundle",
      title: "Пачка писем на столе"
    },
    {
      id: "keepers-book",
      zone: "attic",
      at: [-6.85, ATT + 0.622, -2.55],
      ry: 1.75,
      build: "keepersBook",
      title: "Книга хранителей"
    },
    { id: "scope-journal", zone: "attic", at: [6.75, ATT, 6.05], ry: 0.4, build: "journal", title: "Журнал наблюдений" },
    {
      id: "cellar-note",
      zone: "cellar",
      at: [4.78, FLOORS[3].y + 0.487, -3.08],
      ry: -1.2,
      build: "note",
      title: "Листы на стуле"
    },
    ...[
      [-3.47, -5.45, Math.PI / 2],
      [-3.47, -7.85, Math.PI / 2],
      [3.47, -5.45, -Math.PI / 2],
      [3.47, -7.85, -Math.PI / 2],
      [1.32, -8.9, 0]
    ].map(([x, z, ry], k) => ({
      id: "portrait-" + k,
      zone: "gallery",
      at: [x, 1.78, z],
      ry,
      build: "portrait",
      k,
      title: "Портрет"
    }))
  ];
  function buildStory(M2) {
    for (const s2 of STORY_ITEMS)
      M2.in(s2.zone, "items", () => M2.at(s2.at[0], s2.at[1], s2.at[2], s2.ry, () => BUILD[s2.build](M2, s2)));
  }

  // src/build/index.js
  function floorOf(zoneId) {
    const f = zoneById[zoneId].floor;
    return f === null ? zoneId === "portico" || zoneId === "terrace" ? 0 : DIM.ground : FLOORS[f].y;
  }
  function buildHouse() {
    const M2 = new Mesher();
    buildShell(M2);
    buildSite(M2);
    for (const r of ROOMS)
      M2.in(r.zone, "items", () => {
        for (const it of r.items)
          if (it.type) M2.at(it.x, floorOf(r.zone) + (it.y || 0), it.z, it.ry || 0, () => r.build[it.type](M2, it));
      });
    for (const w of SWITCHES) M2.in(w.zone, "items", () => M2.at(w.at[0], w.at[1], w.at[2], w.ry, () => switchPlate(M2)));
    buildStory(M2);
    for (const c of CORDS) M2.in(c.zone, "items", () => cord(M2, [c.at[0], c.at[1] + 0.75, c.at[2]], 0.72));
    return M2.finish();
  }
  function buildDynamic() {
    const M2 = new Mesher();
    mainDoorLeaf(M2, -1);
    mainDoorLeaf(M2, 1);
    return M2.finish();
  }

  // src/rooms/actions.js
  var item = (id) => ITEMS.find((i) => i.id === id);
  function world(id, [x, y, z]) {
    const i = item(id), a = i.ry || 0, c = Math.cos(a), s2 = Math.sin(a);
    return [i.x + c * x + s2 * z, floorOf(i.zone) + (i.y || 0) + y, i.z - s2 * x + c * z];
  }
  var tap = (id, itemId, title, zone, from, bottom, n2 = 1, spread = 0, r = 0.22) => ({
    id,
    kind: "tap",
    zone,
    at: world(itemId, from),
    r,
    on: `Открыть ${title}`,
    off: `Закрыть ${title}`,
    from: world(itemId, from),
    bottom: world(itemId, [0, bottom, 0])[1],
    n: n2,
    spread
  });
  var PIANO = {
    item: "piano",
    width: 1.48 - 0.18,
    top: 0.62 + 0.122,
    front: 0.85,
    seat: world("piano", [0, 1.16, 1.42]),
    look: world("piano", [0, 0.72, 0.82])
  };
  var itemById = item;
  var jamb = (o, q) => {
    const [x, z] = openingCenter(o), k = q * (o.w / 2 + 0.12);
    return wallById[o.wall].axis === "x" ? [x + k, z] : [x, z + k];
  };
  var SEAT = {
    chair: [1.16, 0.02],
    armchair: [1.12, 0.08],
    seat: [1.14, 0.08],
    wing: [1.12, 0.08],
    bergere: [1.1, 0.05],
    sofa: [1.1, 0.1],
    settee: [1.12, 0.05],
    bench: [1.16, 0.02],
    stool: [1.12, 0],
    pouf: [1.12, 0],
    ottoman: [1.12, 0],
    chaise: [1.06, 0.05],
    rocker: [1.12, 0.05],
    lounger: [0.86, -0.35, "Прилечь"],
    bed: [1, -0.45, "Прилечь"],
    tub: [0.8, -0.45, "Лечь в ванну"]
  };
  var BUSY = /* @__PURE__ */ new Set(["study-chess-n", "study-typist-chair"]);
  var place = (i, h, dz, on2) => {
    const lie = !!on2, up = i.type === "bed" ? 1.7 : h + (lie ? 0.05 : -0.1);
    return {
      id: "sit:" + i.id,
      kind: "seat",
      zone: i.zone,
      at: world(i.id, [0, Math.min(0.62, i.h * 0.7), 0]),
      r: Math.min(0.55, Math.max(0.3, Math.max(i.w, i.d) * 0.36)),
      on: on2 || "Сесть",
      off: "Встать",
      eye: world(i.id, [0, h, dz]),
      look: world(i.id, [0, up, 4])
    };
  };
  var SEATS2 = ITEMS.flatMap((i) => {
    if (BUSY.has(i.id) || i.type === "bed" && i.zone !== "bedroom") return [];
    const s2 = SEAT[i.type];
    if (s2) return [place(i, ...s2)];
    return /^(gazebo-seat|exedra)-\d$/.test(i.id) ? [place(i, 1.16, 0.05)] : [];
  });
  var WINDOWS = OPENINGS.filter((o) => o.type === "window").map((o) => {
    const w = wallById[o.wall], [x, z] = openingCenter(o), k = w.t / 2 * -Math.sign(w.at), y = openingFloorY(o) + o.sill;
    return {
      id: "win:" + o.id,
      kind: "window",
      sash: "sash:" + o.id,
      zone: o.sides[0],
      at: [w.axis === "x" ? x : x + k, y + 0.5, w.axis === "x" ? z + k : z],
      r: 0.62,
      on: "Открыть окно",
      off: "Закрыть окно"
    };
  });
  var candle2 = LAMPS.find((l) => l.id === "terrace-candle");
  var LIGHTS = [
    ...SWITCHES.map((w) => ({
      id: w.id,
      kind: "lamp",
      zone: w.zone,
      group: w.zone,
      at: w.at.map((v, i) => v + w.normal[i] * 0.06),
      r: 0.3,
      on: "Включить свет",
      off: "Погасить свет"
    })),
    ...CORDS.map((c) => ({
      id: c.id,
      kind: "lamp",
      zone: c.zone,
      group: c.zone,
      at: c.at,
      r: 0.35,
      on: "Зажечь фонари",
      off: "Погасить фонари"
    })),
    {
      id: "candle",
      kind: "lamp",
      zone: "terrace",
      group: "terrace-candle",
      at: [candle2.pos[0], candle2.pos[1] + 0.05, candle2.pos[2]],
      r: 0.3,
      on: "Зажечь свечу",
      off: "Задуть свечу"
    }
  ];
  var FRONT = {
    id: "door-main",
    kind: "front",
    zone: null,
    sides: ["portico", "foyer"],
    at: [0, 1.25, 8.92],
    jambs: [[-1.45, 1.1, 8.6], [1.45, 1.1, 9.7]],
    r: 0.9,
    on: "Закрыть парадную дверь",
    off: "Открыть парадную дверь"
  };
  var ACTIONS = [
    ...LIGHTS,
    FRONT,
    // ледник: верхний шкаф с молоком и нижний ящик с хлебом — как в записке Лин
    {
      id: "fridge",
      kind: "lid",
      zone: "kitchen",
      at: world("kitchen-fridge", [-0.19, 1.45, 0.42]),
      r: 0.32,
      on: "Открыть ледник",
      off: "Закрыть ледник"
    },
    {
      id: "fridge-drawer",
      kind: "lid",
      zone: "kitchen",
      at: world("kitchen-fridge", [-0.19, 0.62, 0.42]),
      r: 0.28,
      on: "Выдвинуть ящик с хлебом",
      off: "Задвинуть ящик"
    },
    // ворота открыты; дорога за ними ведёт к ним же
    {
      id: "gate",
      kind: "gate",
      zone: "court",
      at: [0, 1.3, SITE.z1 - 0.4],
      r: 1.4,
      on: "Выйти за ворота",
      eye: [0, 1.62, SITE.z1 - 2.2],
      look: [0, 3.2, 9.4]
    },
    // дверь подвала внизу приямка: открывается изнутри и снаружи
    {
      id: "cellar-door",
      kind: "lid",
      zone: "cellar",
      at: [DIM.halfX - 0.4, CELLAR.yBot + 1.1, CELLAR.door.z],
      r: 0.8,
      on: "Открыть дверь",
      off: "Закрыть дверь"
    },
    {
      id: "sleep",
      kind: "sleep",
      zone: "bedroom",
      at: world("bed", [0, 0.75, -0.55]),
      r: 0.6,
      on: "Уснуть",
      eye: world("bed", [0, 1.02, -0.6]),
      look: world("bed", [0, 2.6, 0.9])
    },
    ...OPENINGS.filter((o) => o.type !== "window" && o.type !== "arch" && !o.main).map((o) => {
      const [x, z] = openingCenter(o), y = openingFloorY(o), side = (q) => {
        const [a, b2] = jamb(o, q);
        return [a, y + 1.05, b2];
      };
      return {
        id: o.id,
        kind: "door",
        zone: null,
        sides: o.sides,
        at: [x, y + 1.15, z],
        jambs: [side(-1), side(1)],
        r: 0.7,
        on: "Открыть дверь",
        off: "Закрыть дверь"
      };
    }),
    tap("tap-kitchen", "kitchen-sink", "кран", "kitchen", [0, 0.92 + 0.262, -0.066], 0.69),
    tap("tap-tub", "bath-filler", "воду в ванной", "bath", [0, 0.888, 0.315], 0.5),
    tap("tap-basin-l", "washstand", "левый кран", "bath", [-0.6, 0.84 + 0.246, 0.03 - 0.088], 0.875),
    tap("tap-basin-r", "washstand", "правый кран", "bath", [0.6, 0.84 + 0.246, 0.03 - 0.088], 0.875),
    {
      ...tap("tap-shower", "shower", "душ", "bath", [0.05, 2.085, 0.79 - 0.53], 0.035, 22, 0.115, 0.5),
      at: world("shower", [0.05, 1.3, 0.4])
    },
    {
      id: "piano",
      kind: "piano",
      zone: "living",
      at: world("piano", [0, 0.85, 0.65]),
      r: 0.75,
      on: "Сесть за рояль",
      off: "Встать"
    },
    {
      id: "fire",
      kind: "fire",
      zone: "living",
      at: world("fireplace", [0, 0.45, 0.2]),
      r: 0.55,
      on: "Разжечь камин",
      off: "Погасить камин"
    },
    {
      id: "living-globe",
      kind: "spin",
      zone: "living",
      at: world("living-globe", [0, 0.76, 0]),
      r: 0.34,
      on: "Повернуть глобус",
      off: "Повернуть глобус"
    },
    {
      id: "library-sphere",
      kind: "spin",
      zone: "library",
      at: world("library-sphere", [0, 1.13, 0]),
      r: 0.42,
      on: "Повернуть небесную сферу",
      off: "Повернуть небесную сферу"
    },
    {
      id: "chess",
      kind: "chess",
      zone: "study",
      at: world("study-chess", [0, 0.76, 0]),
      r: 0.4,
      on: "Сыграть в шахматы",
      off: "Встать",
      eye: world("study-chess", [0, 1.29, -0.42]),
      look: world("study-chess", [0, 0.7, -0.02])
    },
    {
      id: "typewriter",
      kind: "type",
      zone: "study",
      at: world("study-typist", [0, 0.85, 0]),
      r: 0.32,
      on: "Сесть за машинку",
      off: "Встать",
      eye: world("study-typist", [0, 1.1, 0.4]),
      look: world("study-typist", [0, 0.63, -0.06])
    },
    {
      id: "draft",
      kind: "plan",
      zone: "study",
      at: world("study-draft", [0, 1, 0]),
      r: 0.5,
      on: "Развернуть план дома"
    },
    {
      id: "scope",
      kind: "scope",
      zone: "attic",
      at: world("attic-telescope", [0, 1.3, 0]),
      r: 0.42,
      on: "Посмотреть в телескоп",
      eye: [5.9, 9, 7.75]
    },
    {
      id: "gramophone",
      kind: "disc",
      zone: "attic",
      at: world("attic-gramophone", [0, 1, 0]),
      r: 0.42,
      on: "Завести граммофон",
      off: "Снять иглу"
    },
    { id: "rockhorse", kind: "rock", zone: "attic", at: world("attic-horse", [0, 0.75, 0]), r: 0.5, on: "Качнуть коня" },
    {
      id: "model",
      kind: "orbit",
      zone: "attic",
      at: world("attic-model", [0, 1, 0]),
      r: 0.55,
      on: "Осмотреть виллу снаружи"
    },
    {
      id: "clock",
      kind: "chime",
      zone: "dining",
      at: world("dining-clock", [0, 1.8, 0.1]),
      r: 0.4,
      on: "Послушать бой часов"
    },
    { id: "sundial", kind: "hour", zone: "garden", at: world("sundial", [0, 1.05, 0]), r: 0.6, on: "Сдвинуть солнце" },
    {
      id: "lectern",
      kind: "book",
      zone: "library",
      at: world("library-lectern", [0, 1.05, 0]),
      r: 0.42,
      on: "Читать раскрытую книгу",
      off: "Встать",
      eye: world("library-lectern", [0, 1.6, 0.25]),
      look: world("library-lectern", [0, 1.075, 0.014])
    },
    {
      id: "burner",
      kind: "burner",
      zone: "kitchen",
      at: world("kitchen-range", [0, 0.95, 0.13]),
      r: 0.3,
      on: "Зажечь конфорку",
      off: "Погасить конфорку",
      ring: world("kitchen-range", [0, 0.931, 0.13])
    },
    { id: "flush", kind: "flush", zone: "bath", at: world("wc", [0, 0.7, -0.1]), r: 0.3, on: "Смыть" },
    ...WINDOWS,
    ...SEATS2
  ];
  var actionById = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));

  // src/render/games.js
  var TOP2 = 0.7212;
  function lightAt(engine2, p, mats, zone = "study") {
    let best = 9, L = null;
    for (const m of engine2.scene.children) {
      if (!m.userData || m.userData.zone !== zone || m.userData.layer !== "items" || !mats.some((k) => m.name.endsWith("|" + k)))
        continue;
      const a = m.geometry.attributes.position, N2 = m.geometry.attributes.normal;
      for (let i = 0; i < a.count; i++) {
        if (N2.getY(i) < 0.8) continue;
        const d = Math.hypot(a.getX(i) - p[0], a.getY(i) - p[1], a.getZ(i) - p[2]);
        if (d < best) {
          best = d;
          L = lightRecord(m.geometry, i);
        }
      }
    }
    return L || [120, 128, 60, 0, 60, 60, 60, 60, 60, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  }
  function shade(g2, L, toWindow, y1 = 0) {
    const N2 = g2.attributes.normal, P2 = g2.attributes.position;
    shadeLight(
      g2,
      L,
      (i) => Math.sqrt(
        (0.34 + 0.34 * (N2.getY(i) * 0.5 + 0.5) + 0.62 * Math.max(0, N2.getX(i) * toWindow[0] + N2.getZ(i) * toWindow[1])) * (y1 ? 0.55 + 0.45 * Math.min(1, P2.getY(i) / y1) : 1)
      )
    );
  }
  var COLS = 34;
  var LINE = 88e-4;
  function wrapText(text, cols = COLS) {
    const out2 = [];
    for (const p of text.split("\n")) {
      let s2 = "";
      for (const w of p.split(/(?<= )/)) {
        if (s2.length + w.trimEnd().length > cols && s2) {
          out2.push(s2.trimEnd());
          s2 = "";
        }
        s2 += w;
        while (s2.length > cols && s2.trimEnd().length > cols) {
          out2.push(s2.slice(0, cols));
          s2 = s2.slice(cols);
        }
      }
      out2.push(s2);
    }
    return out2;
  }
  var Games = class {
    constructor(engine2) {
      this.E = engine2;
      this.anim = [];
      const it = itemById("study-chess"), g2 = this.board = new THREE2.Group();
      g2.position.set(...world("study-chess", [0, 0, 0]));
      g2.rotation.y = it.ry || 0;
      engine2.scene.add(g2);
      const L = lightAt(engine2, world("study-chess", [0, TOP2, 0]), ["oak", "ebony"]);
      this.geo = {};
      for (let t = 1; t <= 6; t++) {
        const b2 = chessman(t), q = new THREE2.BufferGeometry(), n2 = b2.pos.length / 3;
        q.setAttribute("position", new THREE2.BufferAttribute(b2.pos, 3));
        q.setAttribute("normal", new THREE2.BufferAttribute(b2.nor, 3));
        q.setAttribute("uv", new THREE2.BufferAttribute(b2.uv, 2));
        q.setIndex(new THREE2.BufferAttribute(b2.idx, 1));
        shade(q, L, [0.95, 0.3], 0.03);
        this.geo[t] = q;
        const w = this.geo[-t] = q.clone();
        shade(w, L, [-0.95, -0.3], 0.03);
      }
      this.men = /* @__PURE__ */ new Map();
      this.marks = [];
      const tone = (c2, o) => new THREE2.MeshBasicMaterial({ color: c2, transparent: true, opacity: o, depthWrite: false });
      this.tone = {
        sel: tone(14715466, 0.85),
        to: tone(8368234, 0.75),
        last: tone(13214282, 0.5),
        check: tone(13124911, 0.8)
      };
      this.cell = new THREE2.PlaneGeometry(CELL * 0.96, CELL * 0.96);
      this.cell.rotateX(-Math.PI / 2);
      const c = this.canvas = document.createElement("canvas");
      c.width = 640;
      c.height = 880;
      this.tex = new THREE2.CanvasTexture(c);
      this.tex.encoding = THREE2.sRGBEncoding;
      this.tex.anisotropy = 4;
      const p = this.sheet = new THREE2.Group(), base3 = itemById("study-typist");
      p.position.set(...world("study-typist", [0, 0, 0]));
      p.rotation.y = base3.ry;
      engine2.scene.add(p);
      this.buildLeaf();
      this.paper = null;
      this.lit = lightAt(engine2, world("study-typist", [0, 0.72, 0.1]), ["oak", "paper"]);
      this.type("");
    }
    put(b2) {
      for (const m of this.men.values()) this.board.remove(m);
      this.men.clear();
      this.anim = [];
      for (let i = 0; i < 64; i++) if (b2[i]) this.add(i, b2[i]);
      this.E.renderer.shadowMap.needsUpdate = true;
    }
    add(i, v) {
      const m = new THREE2.Mesh(this.geo[v], this.E.material(v > 0 ? "chessLight" : "chessDark", "study", false)), [x, z] = cellAt(i);
      m.position.set(x, TOP2, z);
      m.rotation.y = v > 0 ? 0 : Math.PI;
      m.castShadow = m.receiveShadow = true;
      m.scale.setScalar(1.12);
      this.board.add(m);
      this.men.set(i, m);
    }
    /** Показать ход: фигура переносится по дуге, взятая исчезает. next — доска после хода. */
    move(m, next) {
      const go = (from, to) => {
        const q = this.men.get(from), old = this.men.get(to);
        if (!q) return;
        if (old) this.board.remove(old);
        this.men.delete(from);
        this.men.set(to, q);
        const [x1, z1] = cellAt(to);
        this.anim.push({
          m: q,
          t: 0,
          a: [q.position.x, q.position.z],
          b: [x1, z1],
          done: () => {
            for (let i = 0; i < 64; i++) {
              const have = this.men.get(i);
              if (!next[i] && have && !this.anim.some((k) => k.m === have)) {
                this.board.remove(have);
                this.men.delete(i);
              }
            }
            if (m.promo) {
              this.board.remove(q);
              this.men.delete(to);
              this.add(to, next[to]);
            }
          }
        });
      };
      go(m.from, m.to);
      if (Math.abs(next[m.to]) === 6 && Math.abs(m.to - m.from) === 2)
        m.to > m.from ? go(m.to + 1, m.to - 1) : go(m.to - 2, m.to + 1);
    }
    paint({ sel = -1, to = [], last: last2 = [], check = -1 } = {}) {
      for (const m of this.marks) this.board.remove(m);
      this.marks = [];
      const add = (i, t) => {
        const m = new THREE2.Mesh(this.cell, this.tone[t]), [x, z] = cellAt(i);
        m.position.set(x, TOP2 + 6e-4, z);
        m.renderOrder = 1;
        this.board.add(m);
        this.marks.push(m);
      };
      last2.forEach((i) => add(i, "last"));
      if (check >= 0) add(check, "check");
      if (sel >= 0) add(sel, "sel");
      to.forEach((i) => add(i, "to"));
    }
    /** Клетка под точкой экрана: сперва сами фигуры, затем доска. */
    pick(x, y) {
      const r = this.E.ray(x, y), g2 = this.board, c = Math.cos(-g2.rotation.y), s2 = Math.sin(-g2.rotation.y), loc = (p) => [c * p[0] + s2 * p[2], p[1], -s2 * p[0] + c * p[2]], o = loc([r.o[0] - g2.position.x, r.o[1] - g2.position.y, r.o[2] - g2.position.z]), d = loc(r.d);
      let best = -1, bt = 9;
      for (const [i, m] of this.men) {
        const p = [m.position.x, TOP2 + 0.03, m.position.z], q = p.map((v, k) => v - o[k]), t2 = q[0] * d[0] + q[1] * d[1] + q[2] * d[2];
        if (t2 < bt && Math.hypot(q[0] - d[0] * t2, (q[1] - d[1] * t2) * 0.6, q[2] - d[2] * t2) < 0.018) {
          bt = t2;
          best = i;
        }
      }
      const t = (TOP2 - o[1]) / d[1];
      if (best < 0 && t > 0 && t < 3) best = cellUnder(o[0] + d[0] * t, o[2] + d[2] * t);
      return best;
    }
    /** Напечатанный текст: лист выезжает из-за валика строка за строкой. */
    type(text) {
      const R3 = this.reply ? wrapText(this.reply) : [], L0 = wrapText(text), L = R3.length ? [...L0, "", ...R3] : L0, own = L0.length, c = this.canvas, x = c.getContext("2d"), px = c.width / 0.21, top2 = 0.02, now2 = top2 + L.length * LINE, H3 = 880 / px, scroll = Math.max(0, now2 + 0.02 - H3);
      x.fillStyle = "#d9cfb6";
      x.fillRect(0, 0, c.width, c.height);
      x.fillStyle = "#120e0b";
      x.font = `bold ${LINE * px * 0.95}px "Courier New", Courier, monospace`;
      x.textBaseline = "alphabetic";
      L.forEach((s2, i) => {
        const nina = i > own;
        x.fillStyle = nina ? "#2c2a3a" : "#120e0b";
        [...s2].forEach((ch, k) => {
          const j = Math.sin(i * 91 + k * 37) * 0.7 - (nina && ch === "Т" ? LINE * px * 0.12 : 0);
          x.globalAlpha = nina ? 0.72 + 0.1 * Math.sin(k * 5) : 0.9 + 0.1 * Math.sin(i * 13 + k * 7);
          x.fillText(ch, 0.014 * px + k * 54e-4 * px, (top2 + (i + 0.8) * LINE - scroll) * px + j);
        });
      });
      x.globalAlpha = 1;
      x.fillStyle = "#120e0b";
      this.tex.needsUpdate = true;
      const shown = Math.min(0.24, now2 + 4e-3), n2 = 10, pos = [], uv = [], idx = [], end = now2 - scroll;
      for (let i = 0; i <= n2; i++) {
        const h = shown * i / n2, y = 0.875 + h, z = -0.1 - 0.9 * h * h;
        for (const s2 of [0, 1]) {
          pos.push((s2 - 0.5) * 0.21, y, z);
          uv.push(s2, 1 - Math.max(0, end - h) / H3);
        }
        if (i < n2) {
          const q = i * 2;
          idx.push(q, q + 1, q + 3, q, q + 3, q + 2);
        }
      }
      const g2 = new THREE2.BufferGeometry();
      g2.setAttribute("position", new THREE2.BufferAttribute(new Float32Array(pos), 3));
      g2.setAttribute("uv", new THREE2.BufferAttribute(new Float32Array(uv), 2));
      g2.setIndex(idx);
      g2.computeVertexNormals();
      shade(g2, this.lit, [0, 0.55]);
      if (this.paper) {
        this.paper.geometry.dispose();
        this.paper.geometry = g2;
        return;
      }
      const m = this.E.material("paper", "study", false, null, "sheet");
      m.map = this.tex;
      m.color.set(16777215);
      m.side = THREE2.DoubleSide;
      m.needsUpdate = true;
      this.paper = new THREE2.Mesh(g2, m);
      this.paper.frustumCulled = false;
      this.sheet.add(this.paper);
    }
    /** Перелистываемый лист фолианта: в системе книги на пюпитре, ось — корешок. */
    buildLeaf() {
      const it = itemById("library-lectern"), a = new THREE2.Group(), b2 = new THREE2.Group(), c = new THREE2.Group();
      a.position.set(...world("library-lectern", [0, 1.02, 0]));
      a.rotation.y = it.ry || 0;
      b2.rotation.x = 0.42;
      c.position.set(0, 0.026, -0.01);
      a.add(b2);
      b2.add(c);
      this.E.scene.add(a);
      const nu = 12, g2 = new THREE2.BufferGeometry();
      g2.setAttribute("position", new THREE2.BufferAttribute(new Float32Array((nu + 1) * 2 * 3), 3));
      g2.setAttribute("normal", new THREE2.BufferAttribute(new Float32Array((nu + 1) * 2 * 3).fill(0.5), 3));
      g2.setAttribute("uv", new THREE2.BufferAttribute(new Float32Array((nu + 1) * 2 * 2), 2));
      const idx = [];
      for (let i = 0; i < nu; i++) {
        const q = i * 2;
        idx.push(q, q + 1, q + 3, q, q + 3, q + 2);
      }
      g2.setIndex(idx);
      shade(g2, lightAt(this.E, world("library-lectern", [0, 1.06, 0]), ["folio", "paper"], "library"), [0, 1]);
      const m = this.E.material("paper", "library", false, null, "leaf");
      m.side = THREE2.DoubleSide;
      this.leaf = new THREE2.Mesh(g2, m);
      this.leaf.visible = false;
      this.leaf.frustumCulled = false;
      c.add(this.leaf);
      this.flip = null;
      this.spread = 0;
    }
    /** Перевернуть: dir = 1 — вперёд, −1 — назад; текст сменится, когда лист встанет вертикально. */
    turn(dir, spread) {
      if (this.flip) this.setSpread(this.flip.to);
      this.flip = { t: 0, dir, to: spread, swapped: false };
      this.leaf.visible = true;
    }
    setSpread(n2) {
      const t = this.E.textures("folio").map;
      folio(t.image, n2);
      t.needsUpdate = true;
      this.spread = n2;
    }
    stepLeaf(dt) {
      const f = this.flip;
      if (!f) return false;
      f.t = Math.min(1, f.t + dt / 0.7);
      const k = f.t * f.t * (3 - 2 * f.t), w = 0.26, d = 0.36, P2 = this.leaf.geometry.attributes.position, nu = 12;
      for (let i = 0; i <= nu; i++) {
        const u = i / nu, ang = Math.PI * (f.dir > 0 ? k : 1 - k) - 0.55 * Math.sin(Math.PI * k) * u * f.dir, rho = u * w;
        for (const s2 of [0, 1]) {
          const j = i * 2 + s2;
          P2.setXYZ(
            j,
            Math.cos(ang) * rho,
            pageY(0) + 2e-3 + Math.sin(ang) * rho + (1 - Math.sin(Math.PI * k)) * pageY(u),
            d / 2 - s2 * d
          );
        }
      }
      P2.needsUpdate = true;
      this.leaf.geometry.computeVertexNormals();
      if (!f.swapped && f.t >= 0.5) {
        f.swapped = true;
        this.setSpread(f.to);
      }
      if (f.t >= 1) {
        this.flip = null;
        this.leaf.visible = false;
      }
      return true;
    }
    step(dt) {
      const leaf2 = this.stepLeaf(dt);
      if (!this.anim.length) return leaf2;
      for (const a of [...this.anim]) {
        a.t = Math.min(1, a.t + dt / 0.42);
        const k = a.t * a.t * (3 - 2 * a.t);
        a.m.position.set(
          a.a[0] + (a.b[0] - a.a[0]) * k,
          TOP2 + 0.07 * Math.sin(Math.PI * k),
          a.a[1] + (a.b[1] - a.a[1]) * k
        );
        if (a.t >= 1) {
          a.m.position.y = TOP2;
          this.anim.splice(this.anim.indexOf(a), 1);
          a.done();
          this.E.renderer.shadowMap.needsUpdate = true;
        }
      }
      return true;
    }
  };

  // src/ui/sound.js
  var ctx = null;
  var out = null;
  var wet = null;
  var noise = null;
  var master = null;
  var volume = 1;
  var notes = /* @__PURE__ */ new Map();
  var water = /* @__PURE__ */ new Map();
  function start() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    ctx = new A();
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
    out = ctx.createDynamicsCompressor();
    out.threshold.value = -16;
    out.connect(master);
    const sr = ctx.sampleRate, n2 = sr * 1.6 | 0, ir = ctx.createBuffer(2, n2, sr);
    for (let c = 0; c < 2; c++) {
      const d2 = ir.getChannelData(c);
      for (let i = 0; i < n2; i++) d2[i] = (Math.random() * 2 - 1) * (1 - i / n2) ** 3.2;
    }
    const cv = ctx.createConvolver();
    cv.buffer = ir;
    wet = ctx.createGain();
    wet.gain.value = 0.16;
    wet.connect(cv);
    cv.connect(out);
    noise = ctx.createBuffer(1, sr * 2, sr);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  function pianoSamples(midi, sr) {
    const f0 = 440 * 2 ** ((midi - 69) / 12), T13 = Math.min(7, 1.6 + 5.2 * 2 ** (-(midi - 45) / 18)), n2 = sr * T13 | 0, out2 = new Float32Array(n2), B3 = 35e-5 * 2 ** ((midi - 60) / 14);
    let peak = 0;
    for (let k = 1; k <= 14; k++) {
      const f = f0 * k * Math.sqrt(1 + B3 * k * k);
      if (f > sr * 0.42 || f > 11e3) break;
      const a = Math.abs(Math.sin(Math.PI * k * 0.121)) / k ** (0.95 + (midi - 60) * 8e-3), t1 = T13 * 0.42 / (1 + 0.32 * (k - 1)), t2 = t1 * 0.22;
      for (const det of [0.9996, 1.0005]) {
        const w = 2 * Math.PI * f * det / sr;
        const c = 2 * Math.cos(w), e1 = Math.exp(-1 / (t1 * sr)), e2 = Math.exp(-1 / (t2 * sr));
        let s0 = 0, s1 = Math.sin(w), A1 = a * 0.55, A2 = a * 0.45;
        for (let i = 0; i < n2; i++) {
          out2[i] += s0 * (A1 + A2);
          A1 *= e1;
          A2 *= e2;
          const s2 = c * s1 - s0;
          s0 = s1;
          s1 = s2;
        }
      }
    }
    let lp = 0;
    for (let i = 0; i < sr * 0.03; i++) {
      lp += 0.25 * (Math.sin(i * 12.9898) * 43758.5453 % 1 - lp);
      out2[i] += lp * 0.12 * (1 - i / (sr * 0.03));
    }
    const at = sr * 25e-4;
    for (let i = 0; i < at; i++) out2[i] *= i / at;
    const tail = sr * 0.12;
    for (let i = 0; i < tail; i++) out2[n2 - 1 - i] *= i / tail;
    for (let i = 0; i < n2; i++) peak = Math.max(peak, Math.abs(out2[i]));
    for (let i = 0; i < n2; i++) out2[i] *= 0.8 / peak;
    return out2;
  }
  function noteOn(midi, vel2 = 0.8) {
    const c = start();
    if (!c) return null;
    if (!notes.has(midi)) {
      const s3 = pianoSamples(midi, c.sampleRate), b2 = c.createBuffer(1, s3.length, c.sampleRate);
      b2.copyToChannel(s3, 0);
      notes.set(midi, b2);
    }
    const s2 = c.createBufferSource(), g2 = c.createGain();
    s2.buffer = notes.get(midi);
    g2.gain.value = 0.5 * vel2;
    s2.connect(g2);
    g2.connect(out);
    g2.connect(wet);
    s2.start();
    return {
      stop: (soft2 = 0.22) => {
        const t = c.currentTime;
        g2.gain.cancelScheduledValues(t);
        g2.gain.setValueAtTime(g2.gain.value, t);
        g2.gain.exponentialRampToValueAtTime(8e-4, t + soft2);
        s2.stop(t + soft2 + 0.05);
      }
    };
  }
  function waterOn(id, big = false) {
    const c = start();
    if (!c || water.has(id)) return;
    const s2 = c.createBufferSource(), f = c.createBiquadFilter(), g2 = c.createGain();
    s2.buffer = noise;
    s2.loop = true;
    s2.loopStart = Math.random();
    f.type = "bandpass";
    f.frequency.value = big ? 2600 : 1500;
    f.Q.value = 0.5;
    g2.gain.value = 0;
    g2.gain.linearRampToValueAtTime(big ? 0.12 : 0.07, c.currentTime + 0.4);
    s2.connect(f);
    f.connect(g2);
    g2.connect(out);
    s2.start();
    water.set(id, { s: s2, g: g2, big });
  }
  function waterOff(id) {
    const w = water.get(id);
    if (!w) return;
    water.delete(id);
    w.g.gain.cancelScheduledValues(ctx.currentTime);
    w.g.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    w.s.stop(ctx.currentTime + 0.8);
  }
  function waterDistance(id, d) {
    const w = water.get(id);
    if (w && ctx) w.g.gain.setTargetAtTime((w.big ? 0.12 : 0.07) / (1 + (d / 2.2) ** 2), ctx.currentTime, 0.2);
  }
  function thud(k = 1) {
    const c = start();
    if (!c) return;
    const s2 = c.createBufferSource(), f = c.createBiquadFilter(), g2 = c.createGain(), t = c.currentTime;
    s2.buffer = noise;
    f.type = "lowpass";
    f.frequency.value = 260 * k;
    g2.gain.setValueAtTime(0.35, t);
    g2.gain.exponentialRampToValueAtTime(1e-3, t + 0.16);
    s2.connect(f);
    f.connect(g2);
    g2.connect(out);
    g2.connect(wet);
    s2.start(t, Math.random());
    s2.stop(t + 0.2);
  }
  var quiet = () => {
    for (const id of [...water.keys()]) waterOff(id);
  };
  function bell(f = 420, vel2 = 0.3, at = 0) {
    const c = start();
    if (!c) return;
    const t = c.currentTime + at;
    for (const [k, a, d] of [
      [0.5, 0.5, 3.2],
      [1, 1, 2.6],
      [1.19, 0.5, 1.9],
      [1.5, 0.35, 1.4],
      [2, 0.5, 1.1],
      [2.74, 0.25, 0.6],
      [3.76, 0.15, 0.35]
    ]) {
      const o = c.createOscillator(), g2 = c.createGain();
      o.frequency.value = f * k;
      g2.gain.setValueAtTime(0, t);
      g2.gain.linearRampToValueAtTime(vel2 * a * 0.3, t + 4e-3);
      g2.gain.exponentialRampToValueAtTime(4e-4, t + d);
      o.connect(g2);
      g2.connect(out);
      g2.connect(wet);
      o.start(t);
      o.stop(t + d + 0.05);
    }
  }
  function click(k = 1, vel2 = 0.3) {
    const c = start();
    if (!c) return;
    const t = c.currentTime, s2 = c.createBufferSource(), f = c.createBiquadFilter(), g2 = c.createGain();
    s2.buffer = noise;
    f.type = "bandpass";
    f.frequency.value = 1900 * k;
    f.Q.value = 1.3;
    g2.gain.setValueAtTime(vel2, t);
    g2.gain.exponentialRampToValueAtTime(1e-3, t + 0.045);
    s2.connect(f);
    f.connect(g2);
    g2.connect(out);
    g2.connect(wet);
    s2.start(t, Math.random());
    s2.stop(t + 0.06);
  }
  var air = null;
  function outdoors(level, night) {
    if (!ctx && level <= 0) return;
    const c = start();
    if (!c) return;
    if (!air) {
      const s2 = c.createBufferSource(), f = c.createBiquadFilter(), g2 = c.createGain();
      s2.buffer = noise;
      s2.loop = true;
      f.type = "lowpass";
      f.frequency.value = 420;
      g2.gain.value = 0;
      s2.connect(f);
      f.connect(g2);
      g2.connect(out);
      s2.start();
      air = { g: g2, level: 0, next: 0 };
    }
    if (Math.abs(level - air.level) > 0.01) {
      air.level = level;
      air.g.gain.setTargetAtTime(0.09 * level, c.currentTime, 0.5);
    }
    if (level <= 0.02 || c.currentTime < air.next) return;
    const t = c.currentTime + 0.03, pan = c.createStereoPanner ? c.createStereoPanner() : null, bus = c.createGain();
    bus.gain.value = level;
    if (pan) {
      pan.pan.value = Math.random() * 1.6 - 0.8;
      bus.connect(pan);
      pan.connect(out);
    } else bus.connect(out);
    const tone = (at, f0, f1, d, a) => {
      const o = c.createOscillator(), g2 = c.createGain();
      o.frequency.setValueAtTime(f0, at);
      o.frequency.exponentialRampToValueAtTime(f1, at + d);
      g2.gain.setValueAtTime(0, at);
      g2.gain.linearRampToValueAtTime(a, at + d * 0.25);
      g2.gain.linearRampToValueAtTime(0, at + d);
      o.connect(g2);
      g2.connect(bus);
      o.start(at);
      o.stop(at + d + 0.02);
    };
    if (night) {
      for (let i = 0; i < 7; i++) tone(t + i * 0.062, 4300, 4250, 0.035, 0.03);
      air.next = c.currentTime + 0.7 + Math.random() * 0.7;
    } else {
      const n2 = 2 + Math.floor(Math.random() * 5), f = 2300 + Math.random() * 1900;
      for (let i = 0; i < n2; i++)
        tone(
          t + i * (0.1 + 0.05 * Math.random()),
          f * (0.9 + 0.3 * Math.random()),
          f * (0.8 + 0.5 * Math.random()),
          0.07 + 0.05 * Math.random(),
          0.05
        );
      air.next = c.currentTime + 0.8 + Math.random() * 3.4;
    }
  }
  var PRELUDE = "60 64 67 72 76|60 62 69 74 77|59 62 67 74 77|60 64 67 72 76|60 64 69 76 81|60 62 66 69 74|59 62 67 74 79|59 60 64 67 72|57 60 64 67 72|50 57 62 66 72|55 59 62 67 71|55 58 64 67 73|53 57 62 69 74|53 56 62 65 71|52 55 60 67 72|52 53 57 60 65|50 53 57 60 65|43 50 55 59 65|48 52 55 60 64|48 55 58 60 64|41 53 57 60 64|42 48 57 60 64|44 53 59 60 62|43 53 55 59 62|43 52 55 60 64|43 50 55 60 65|43 50 55 59 65|43 51 57 60 66|43 52 55 60 67|43 50 55 60 65|43 50 55 59 65|36 48 55 58 64".split("|").map((s2) => s2.split(" ").map(Number));
  var disc2 = null;
  function gramophone(on2) {
    if (!on2) {
      if (disc2) {
        clearInterval(disc2.timer);
        disc2.g.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
        disc2.hiss.stop(ctx.currentTime + 1);
        disc2 = null;
      }
      return;
    }
    const c = start();
    if (!c || disc2) return;
    const g2 = c.createGain(), hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), hiss = c.createBufferSource(), hg = c.createGain();
    hp.type = "highpass";
    hp.frequency.value = 320;
    lp.type = "lowpass";
    lp.frequency.value = 2700;
    g2.gain.value = 0.9;
    hp.connect(lp);
    lp.connect(g2);
    g2.connect(out);
    g2.connect(wet);
    hiss.buffer = noise;
    hiss.loop = true;
    hg.gain.value = 0.012;
    hiss.connect(hg);
    hg.connect(hp);
    hiss.start();
    const seq = PRELUDE.flatMap((b2) => [0, 1, 2, 3, 4, 2, 3, 4, 0, 1, 2, 3, 4, 2, 3, 4].map((i) => [b2[i], i])), dt = 0.215, end = [[36, 0], [48, 0], [55, 0], [64, 0], [72, 0]];
    disc2 = { g: g2, hiss, i: 0, t: c.currentTime + 0.9 };
    const me = disc2, note = (m, t, v, d) => {
      if (!notes.has(m)) {
        const s3 = pianoSamples(m, c.sampleRate), b2 = c.createBuffer(1, s3.length, c.sampleRate);
        b2.copyToChannel(s3, 0);
        notes.set(m, b2);
      }
      const s2 = c.createBufferSource(), q = c.createGain();
      s2.buffer = notes.get(m);
      s2.playbackRate.value = 1 + 25e-4 * Math.sin(t * 3.5);
      q.gain.setValueAtTime(v, t);
      q.gain.setValueAtTime(v, t + d);
      q.gain.exponentialRampToValueAtTime(8e-4, t + d + 0.5);
      s2.connect(q);
      q.connect(hp);
      s2.start(t);
      s2.stop(t + d + 0.6);
    };
    me.timer = setInterval(() => {
      while (me.t < c.currentTime + 0.35) {
        if (me.i >= seq.length) {
          if (me.i === seq.length) for (const [m2] of end) note(m2, me.t, 0.32, 3.5);
          me.i++;
          me.t += 0.5;
          if (me.i > seq.length + 10) {
            me.i = 0;
          }
          continue;
        }
        const [m, k] = seq[me.i++];
        note(m, me.t, k ? 0.26 : 0.36, k < 2 ? dt * 7 : dt * 2.2);
        me.t += dt * (1 + 0.02 * Math.sin(me.i / 9));
      }
    }, 90);
  }
  var discDistance = (d) => {
    if (disc2) disc2.g.gain.setTargetAtTime(1.5 / (1 + (d / 3) ** 2), ctx.currentTime, 0.2);
  };
  function setVolume(v) {
    volume = v;
    if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
  }
  var amb = null;
  function loop(c, type, freq, q = 0.7) {
    const s2 = c.createBufferSource(), f = c.createBiquadFilter(), g2 = c.createGain();
    s2.buffer = noise;
    s2.loop = true;
    s2.loopStart = Math.random();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    g2.gain.value = 0;
    s2.connect(f);
    f.connect(g2);
    g2.connect(out);
    s2.start();
    return { f, g: g2 };
  }
  function ambience(L) {
    if (!ctx && !Object.values(L).some((v) => v > 0)) return;
    const c = start();
    if (!c) return;
    if (!amb)
      amb = {
        hiss: loop(c, "bandpass", 4200, 0.45),
        roof: loop(c, "lowpass", 520, 0.9),
        wind: loop(c, "lowpass", 380, 1.2),
        next: 0,
        gust: 0,
        crack: 0,
        tickAt: 0
      };
    const t = c.currentTime, set = (n2, v) => amb[n2].g.gain.setTargetAtTime(v, t, 0.6);
    set("hiss", 0.11 * L.hiss);
    set("roof", 0.2 * L.roof);
    amb.gust += (Math.random() - 0.5) * 0.3;
    amb.gust *= 0.96;
    set("wind", 0.12 * L.wind * (0.7 + 0.5 * Math.max(-0.6, Math.min(0.6, amb.gust))));
    amb.wind.f.frequency.setTargetAtTime(280 + 420 * L.wind + 160 * amb.gust, t, 0.8);
    if (L.tick > 0.02 && t > amb.tickAt) {
      amb.tickAt = Math.floor(t) + 1;
      const s2 = c.createBufferSource(), f = c.createBiquadFilter(), g2 = c.createGain(), at = amb.tickAt;
      s2.buffer = noise;
      f.type = "bandpass";
      f.frequency.value = Math.floor(at) % 2 ? 2600 : 2200;
      f.Q.value = 6;
      g2.gain.setValueAtTime(0.18 * L.tick, at);
      g2.gain.exponentialRampToValueAtTime(5e-4, at + 0.03);
      s2.connect(f);
      f.connect(g2);
      g2.connect(out);
      s2.start(at, Math.random());
      s2.stop(at + 0.05);
    }
    if (L.fire > 0.02 && t > amb.crack) {
      amb.crack = t + 0.08 + Math.random() * 0.7;
      const s2 = c.createBufferSource(), f = c.createBiquadFilter(), g2 = c.createGain();
      s2.buffer = noise;
      f.type = "highpass";
      f.frequency.value = 900 + Math.random() * 2500;
      g2.gain.setValueAtTime(0.25 * L.fire * Math.random(), t);
      g2.gain.exponentialRampToValueAtTime(5e-4, t + 0.02 + Math.random() * 0.05);
      s2.connect(f);
      f.connect(g2);
      g2.connect(out);
      g2.connect(wet);
      s2.start(t, Math.random());
      s2.stop(t + 0.1);
    }
  }
  function thunder(delay = 2, k = 1) {
    const c = start();
    if (!c) return;
    const t = c.currentTime + delay, d = 3 + Math.random() * 3, s2 = c.createBufferSource(), f = c.createBiquadFilter(), g2 = c.createGain();
    s2.buffer = noise;
    s2.loop = true;
    f.type = "lowpass";
    f.frequency.setValueAtTime(220, t);
    f.frequency.exponentialRampToValueAtTime(70, t + d);
    g2.gain.setValueAtTime(0, t);
    g2.gain.linearRampToValueAtTime(0.5 * k, t + 0.15);
    for (let i = 1; i < 6; i++)
      g2.gain.linearRampToValueAtTime(0.5 * k * (0.3 + 0.7 * Math.random()) * (1 - i / 6), t + d * i / 6);
    g2.gain.linearRampToValueAtTime(0, t + d);
    s2.connect(f);
    f.connect(g2);
    g2.connect(out);
    g2.connect(wet);
    s2.start(t, Math.random());
    s2.stop(t + d + 0.1);
  }
  function step(kind) {
    const c = start();
    if (!c) return;
    const t = c.currentTime;
    if (kind === "snow") {
      for (let i = 0; i < 6; i++) {
        const s2 = c.createBufferSource(), f = c.createBiquadFilter(), g2 = c.createGain(), at = t + i * 0.018 + Math.random() * 0.01;
        s2.buffer = noise;
        f.type = "bandpass";
        f.frequency.value = 1400 + Math.random() * 1800;
        f.Q.value = 2;
        g2.gain.setValueAtTime(0.07, at);
        g2.gain.exponentialRampToValueAtTime(5e-4, at + 0.03);
        s2.connect(f);
        f.connect(g2);
        g2.connect(out);
        s2.start(at, Math.random());
        s2.stop(at + 0.05);
      }
    }
    if (kind === "creak") {
      const o = c.createOscillator(), g2 = c.createGain(), f0 = 180 + Math.random() * 160;
      o.type = "sawtooth";
      o.frequency.setValueAtTime(f0, t);
      o.frequency.linearRampToValueAtTime(f0 * (0.8 + Math.random() * 0.5), t + 0.35);
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 900;
      bp.Q.value = 4;
      g2.gain.setValueAtTime(0, t);
      g2.gain.linearRampToValueAtTime(0.02, t + 0.06);
      g2.gain.linearRampToValueAtTime(0, t + 0.38);
      o.connect(bp);
      bp.connect(g2);
      g2.connect(out);
      g2.connect(wet);
      o.start(t);
      o.stop(t + 0.4);
    }
  }
  function drip(k = 1) {
    const c = start();
    if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g2 = c.createGain(), f0 = 1250 + Math.random() * 500;
    o.type = "sine";
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f0 * 2.1, t + 0.05);
    g2.gain.setValueAtTime(1e-4, t);
    g2.gain.exponentialRampToValueAtTime(0.09 * k, t + 4e-3);
    g2.gain.exponentialRampToValueAtTime(1e-4, t + 0.11);
    o.connect(g2);
    g2.connect(out);
    g2.connect(wet);
    o.start(t);
    o.stop(t + 0.13);
    click(2.2, 0.05 * k);
  }
  var kettleNode = null;
  function whistle(on2, k = 1) {
    const c = start();
    if (!c) return;
    const t = c.currentTime;
    if (!on2) {
      if (kettleNode) {
        const n2 = kettleNode;
        kettleNode = null;
        n2.g.gain.cancelScheduledValues(t);
        n2.g.gain.setTargetAtTime(0, t, 0.25);
        setTimeout(() => n2.os.forEach((o) => o.stop()), 1600);
      }
      return;
    }
    if (kettleNode) {
      kettleNode.g.gain.setTargetAtTime(0.05 * k, t, 0.3);
      return;
    }
    const g2 = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(), os = [2010, 2034].map((f) => {
      const o = c.createOscillator();
      o.type = "sine";
      o.frequency.value = f;
      lg.connect(o.frequency);
      o.connect(g2);
      o.start(t);
      return o;
    }), s2 = c.createBufferSource(), bf = c.createBiquadFilter();
    lfo.frequency.value = 6.5;
    lg.gain.value = 22;
    lfo.connect(lg);
    lfo.start(t);
    s2.buffer = noise;
    s2.loop = true;
    bf.type = "bandpass";
    bf.frequency.value = 2400;
    bf.Q.value = 4;
    s2.connect(bf);
    bf.connect(g2);
    s2.start(t);
    g2.gain.setValueAtTime(0, t);
    g2.gain.linearRampToValueAtTime(0.05 * k, t + 3.5);
    g2.connect(out);
    g2.connect(wet);
    kettleNode = { g: g2, os: [...os, lfo, s2] };
  }

  // src/ui/play.js
  function mountPlay({
    S: S5,
    rig: rig2,
    engine: engine2,
    $: $2,
    el: el3,
    store: store2,
    now: now2,
    refresh: refresh2,
    loose: loose2,
    toPalace,
    evening,
    sheet: sheet4,
    stopWalk,
    dark
  }) {
    const btn = (t, f, c = "") => el3("button", { textContent: t, onclick: f, className: c }), text = (t) => {
      $2("d-text").textContent = t;
    };
    let onLeave = null;
    const panel = (acts, body = []) => {
      $2("d-acts").replaceChildren(...acts);
      $2("d-body").replaceChildren(...body);
      $2("desk").hidden = false;
    };
    function enter(kind, a, { fov = 60, cut: cut2 = false } = {}) {
      if (!S5.play) {
        S5.home = rig2.pos.slice();
        S5.homeLook = [rig2.yaw, rig2.pitch];
      } else if (onLeave) {
        onLeave();
        onLeave = null;
      }
      stopWalk();
      S5.play = kind;
      S5.seat = a;
      S5.view = null;
      S5.target = null;
      if (kind !== "seat") sheet4(null);
      document.body.dataset.play = kind;
      refresh2();
      if (cut2) {
        const d = a.look.map((v, i) => v - a.eye[i]);
        rig2.cut(now2(), () => {
          rig2.pos = a.eye.slice();
          rig2.yaw = Math.atan2(-d[0], -d[2]);
          rig2.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
          rig2.fov = fov;
        });
      } else rig2.glide(a.eye, a.look, now2(), null, fov);
    }
    function leave(quick = false) {
      if (!S5.play) return;
      if (onLeave) onLeave();
      onLeave = null;
      const was2 = S5.play;
      S5.play = null;
      S5.seat = null;
      document.body.dataset.play = "";
      $2("desk").hidden = true;
      $2("scope").hidden = true;
      $2("paper").hidden = true;
      rig2.fovLimit = null;
      const p = S5.home;
      S5.home = null;
      if (quick) {
        rig2.fov = 60;
        rig2.pos = p;
        if (was2 === "scope") S5.zone = "attic";
        return;
      }
      const [y, q] = S5.homeLook, look = [p[0] - Math.sin(y) * Math.cos(q), p[1] + Math.sin(q), p[2] - Math.cos(y) * Math.cos(q)];
      if (was2 === "scope") rig2.jump(p, look, now2(), loose2);
      else rig2.glide(p, look, now2(), loose2, 60);
      $2("stage").focus({ preventScroll: true });
    }
    const up = () => btn("Встать", () => leave(), "primary");
    function sit(a) {
      enter("seat", a);
      text(a.on === "Сесть" ? "Можно осмотреться. Встать — Esc или шаг." : "Можно осмотреться, не вставая.");
      panel([up()]);
    }
    const LEVEL = [
      ["Лёгкий", { depth: 1, ms: 200, slack: 60 }],
      ["Средний", { depth: 2, ms: 600, slack: 20 }],
      ["Сильный", { depth: 4, ms: 1500, slack: 6 }]
    ];
    let G5 = null, past = [], sel = -1, last2 = [], busy = 0, level = +(store2.get("chess-level") || 1);
    const board2 = () => {
      const E2 = engine2();
      if (!G5) {
        let f = store2.get("chess");
        try {
          G5 = parse(f || START);
          if (!G5.b.includes(6) || !G5.b.includes(-6)) throw 0;
        } catch {
          G5 = parse(START);
        }
      }
      return E2;
    };
    const setup = () => {
      const E2 = board2();
      E2.games.put(G5.b);
      if (G5.side < 0 && !result(G5)) {
        G5.side = -1;
      }
    };
    function state(t) {
      const r = result(G5), c = inCheck(G5);
      text(
        t || (r === "mate" ? G5.side > 0 ? "Мат. Дом выиграл." : "Мат. Вы выиграли." : r === "draw" ? "Ничья." : busy ? "Дом думает…" : c ? "Шах. Ваш ход." : "Ваш ход, вы играете белыми.")
      );
      engine2().games.paint({
        sel,
        last: last2,
        to: sel >= 0 ? moves(G5).filter((m) => m.from === sel).map((m) => m.to) : [],
        check: c ? G5.b.indexOf(6 * G5.side) : -1
      });
      rig2.dirty = true;
      $2("d-back") && ($2("d-back").disabled = !past.length || busy);
    }
    function play(m) {
      const next = make(G5, m);
      engine2().games.move(m, next.b);
      G5 = next;
      last2 = [m.from, m.to];
      sel = -1;
      store2.set("chess", fen(G5));
      setTimeout(() => click(0.55, 0.4), 330);
    }
    let worker = null;
    try {
      if (window.Worker) {
        worker = new Worker(URL.createObjectURL(new Blob(['(()=>{var O=[[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]],B=[[1,1],[1,-1],[-1,-1],[-1,1]],N=[[1,0],[-1,0],[0,1],[0,-1]],S=[...B,...N],D=" PNBRQK",g=[0,100,320,330,500,900,0],k=(o,n)=>o>=0&&o<8&&n>=0&&n<8;function T(o){let[n,t,e,a,c]=o.split(" "),r=new Int8Array(64);return n.split("/").forEach((i,l)=>{let u=0;for(let s of i)if(s>="1"&&s<="8")u+=+s;else{let v=D.indexOf(s.toUpperCase());r[(7-l)*8+u++]=s===s.toUpperCase()?v:-v}}),{b:r,side:t==="w"?1:-1,castle:(e.includes("K")?1:0)|(e.includes("Q")?2:0)|(e.includes("k")?4:0)|(e.includes("q")?8:0),ep:a==="-"?-1:"abcdefgh".indexOf(a[0])+8*(+a[1]-1),half:+c||0}}function K(o,n,t){let e=n&7,a=n>>3;for(let c of[-1,1])if(k(e+c,a-t)&&o[(a-t)*8+e+c]===t)return!0;for(let[c,r]of O)if(k(e+c,a+r)&&o[(a+r)*8+e+c]===2*t)return!0;for(let[c,r]of S)if(k(e+c,a+r)&&o[(a+r)*8+e+c]===6*t)return!0;for(let[c,r]of[[B,3],[N,4]])for(let[i,l]of c)for(let u=e+i,s=a+l;k(u,s);u+=i,s+=l){let v=o[s*8+u];if(v){if(v===r*t||v===5*t)return!0;break}}return!1}var C=(o,n=o.side)=>K(o.b,o.b.indexOf(6*n),-n);function Q(o,n){let t=o.b.slice(),e=t[n.from],a=Math.abs(e),c=t[n.to];t[n.to]=n.promo?n.promo*o.side:e,t[n.from]=0;let r=-1,i=o.castle;if(a===1&&(n.to===o.ep&&(t[n.to-8*o.side]=0),Math.abs(n.to-n.from)===16&&(r=(n.from+n.to)/2)),a===6&&Math.abs(n.to-n.from)===2){let l=n.to>n.from;t[n.to+(l?1:-2)]=0,t[n.to+(l?-1:1)]=4*o.side}for(let[l,u]of[[4,3],[60,12],[0,2],[7,1],[56,8],[63,4]])(n.from===l||n.to===l)&&(i&=~u);return{b:t,side:-o.side,castle:i,ep:r,half:a===1||c?0:o.half+1}}function $(o,n=!1){let t=o.b,e=o.side,a=[],c=(r,i)=>{let l=i>>3;if(Math.abs(t[r])===1&&(l===0||l===7))for(let u of n?[5]:[5,4,3,2])a.push({from:r,to:i,promo:u});else a.push({from:r,to:i})};for(let r=0;r<64;r++){let i=t[r]*e;if(i<=0)continue;let l=r&7,u=r>>3;if(i===1){let p=r+8*e;!t[p]&&(!n||(p>>3)%7===0)&&(c(r,p),!n&&u===(e>0?1:6)&&!t[p+8*e]&&c(r,p+8*e));for(let f of[-1,1])if(k(l+f,u+e)){let h=p+f;(t[h]*e<0||h===o.ep)&&c(r,h)}continue}let s=i===2?O:i===3?B:i===4?N:S,v=i>=3&&i<=5;for(let[p,f]of s)for(let h=l+p,d=u+f;k(h,d);h+=p,d+=f){let M=d*8+h,b=t[M]*e;if(b>0||((b<0||!n)&&c(r,M),b<0||!v))break}if(i===6&&!n){let p=e>0?0:56,f=e>0?1:4;r===p+4&&!K(t,r,-e)&&(o.castle&f&&!t[p+5]&&!t[p+6]&&!K(t,p+5,-e)&&c(r,p+6),o.castle&f*2&&!t[p+3]&&!t[p+2]&&!t[p+1]&&!K(t,p+3,-e)&&c(r,p+2))}}return a}var L=o=>$(o).filter(n=>!C(Q(o,n),o.side));function U(o){let n=0,t=0;for(let e=0;e<64;e++)t+=Math.abs(o.b[e])>=2&&Math.abs(o.b[e])<6?g[Math.abs(o.b[e])]:0;for(let e=0;e<64;e++){let a=o.b[e];if(!a)continue;let c=Math.sign(a),r=Math.abs(a),i=e&7,l=c>0?e>>3:7-(e>>3),u=3.5-Math.max(Math.abs(i-3.5),Math.abs((e>>3)-3.5)),s=g[r];r===1?s+=[0,0,4,10,22,45,80,0][l]+(u>2?12:0):r===2?s+=13*u-22:r===3?s+=8*u-8+(l===0?-9:0):r===4?s+=l===6?18:0:r===5?s+=3*u:s+=t>2600?l===0?i>5||i<3?32:0:-26*l:12*u,n+=c*s}return n*o.side}var R=(o,n)=>n.map(t=>[t,(o.b[t.to]?10*g[Math.abs(o.b[t.to])]-g[Math.abs(o.b[t.from])]+1e4:0)+(t.promo?g[t.promo]:0)]).sort((t,e)=>e[1]-t[1]).map(t=>t[0]);function A(o,{depth:n=3,ms:t=900,slack:e=12,rnd:a=Math.random}={}){let c=Date.now(),r=0,i=!1,l=(f,h,d,M)=>{let b=U(f);if(b>=d||M===0)return b;h=Math.max(h,b);for(let w of R(f,$(f,!0))){if(f.b[w.to]*f.side===-6)return 9e5;let m=Q(f,w);if(C(m,f.side))continue;let x=-l(m,-d,-h,M-1);if(x>=d)return x;x>h&&(h=x)}return h},u=(f,h,d,M,b)=>{if(!(++r&511)&&Date.now()-c>t&&(i=!0),i)return 0;if(h===0)return l(f,d,M,6);let w=!1;for(let m of R(f,$(f))){let x=Q(f,m);if(C(x,f.side))continue;w=!0;let P=-u(x,h-1,-M,-d,b+1);if(P>=M)return P;P>d&&(d=P)}return w?d:C(f)?-1e6+b:0},s=R(o,L(o)).map(f=>({m:f,v:0})),v=s[0];if(!v)return null;for(let f=1;f<=n;f++){let h=[],d=-1e9;for(let M of s){let b=-u(Q(o,M.m),f-1,-1e9,-(d-e-1),1);if(i)break;h.push({m:M.m,v:b}),b>d&&(d=b)}if(i||(s=h.sort((M,b)=>b.v-M.v),v=s[0],v.v>9e5))break}let p=s.filter(f=>f.v>=s[0].v-e);return i||v.v>9e5?v.m:p[Math.floor(a()*p.length)].m}self.onmessage=o=>{let{id:n,fen:t,opt:e}=o.data;self.postMessage({id:n,move:A(T(t),e)})};})();\n'], { type: "text/javascript" })));
        worker.onerror = () => {
          worker = null;
        };
      }
    } catch {
      worker = null;
    }
    const ask = (pos, opt) => new Promise((done) => {
      if (!worker) return done(think(pos, opt));
      const id = Math.random(), fall = setTimeout(() => {
        worker = null;
        done(think(pos, opt));
      }, opt.ms + 4e3);
      worker.onmessage = (e) => {
        if (e.data.id !== id) return;
        clearTimeout(fall);
        done(e.data.move);
      };
      worker.postMessage({ id, fen: fen(pos), opt });
    });
    function answer() {
      if (result(G5)) return state();
      const id = busy = now2();
      state();
      const opt = LEVEL[level][1], t0 = performance.now();
      ask(G5, opt).then(
        (m) => setTimeout(
          () => {
            if (busy !== id) return;
            busy = 0;
            if (m) play(m);
            state();
          },
          Math.max(0, 520 - (performance.now() - t0))
        )
      );
    }
    function chessTap(x, y) {
      if (busy || result(G5) || G5.side < 0) return;
      const i = engine2().games.pick(x, y);
      if (i < 0) {
        sel = -1;
        return state();
      }
      const L = moves(G5).filter((m) => m.from === sel && m.to === i);
      if (L.length) {
        past.push(fen(G5));
        play(L[0]);
        answer();
      } else {
        sel = G5.b[i] > 0 && i !== sel ? i : -1;
        if (sel >= 0) click(0.8, 0.12);
        state();
      }
    }
    function chess(a) {
      enter("chess", a, { fov: innerHeight > innerWidth ? 63 : 46 });
      const lv = btn("Соперник: " + LEVEL[level][0].toLowerCase(), () => {
        level = (level + 1) % 3;
        store2.set("chess-level", level);
        lv.textContent = "Соперник: " + LEVEL[level][0].toLowerCase();
      });
      const back = btn("Вернуть ход", () => {
        if (busy || !past.length) return;
        G5 = parse(past.pop());
        last2 = [];
        sel = -1;
        store2.set("chess", fen(G5));
        engine2().games.put(G5.b);
        state();
      });
      back.id = "d-back";
      panel([
        btn("Новая партия", () => {
          busy = 0;
          G5 = parse(START);
          past = [];
          last2 = [];
          sel = -1;
          store2.set("chess", fen(G5));
          engine2().games.put(G5.b);
          state();
        }),
        back,
        lv,
        up()
      ]);
      onLeave = () => {
        sel = -1;
        engine2().games.paint({ last: last2 });
      };
      state();
      if (G5.side < 0) answer();
    }
    const typed = () => store2.get("typed") || "";
    function typewriter(a) {
      enter("type", a, { fov: 48 });
      const t = el3("textarea", {
        value: typed(),
        placeholder: "Печатайте. Каждая строка может стать пунктом дворца памяти.",
        spellcheck: false,
        rows: 3
      });
      t.setAttribute("aria-label", "Лист в машинке");
      let prev = t.value, rows = wrapText(prev).length;
      t.oninput = () => {
        const v = t.value, n2 = wrapText(v).length;
        if (v.length > prev.length) {
          click(0.9 + 0.3 * Math.random(), 0.28);
          if (n2 > rows) {
            thud(1.6);
          } else {
            const L = wrapText(v), c = L[L.length - 1].length;
            if (c === 29) bell(1900, 0.18);
          }
        } else click(0.6, 0.12);
        prev = v;
        rows = n2;
        store2.set("typed", v);
        engine2().games.type(v);
        rig2.dirty = true;
      };
      const copy = btn("Скопировать", async () => {
        try {
          await navigator.clipboard.writeText(t.value);
          copy.textContent = "Скопировано";
        } catch {
          t.select();
          copy.textContent = "Выделено, скопируйте";
        }
        setTimeout(() => {
          copy.textContent = "Скопировать";
        }, 1600);
      });
      text("Лист в машинке");
      panel(
        [
          btn("В дворец памяти", () => {
            if (!t.value.trim()) {
              t.focus();
              return;
            }
            const v = t.value;
            leave(true);
            toPalace(v);
          }),
          copy,
          btn("Новый лист", () => {
            t.value = prev = "";
            rows = 1;
            store2.set("typed", "");
            store2.set("ninaOn", "");
            engine2().games.reply = null;
            engine2().games.type("");
            thud(1.6);
            rig2.dirty = true;
            t.focus();
          }),
          up()
        ],
        [t]
      );
      setTimeout(() => t.focus({ preventScroll: true }), 60);
    }
    const SATURN = [-0.12, 0.4, 0.91], HILLS = [0.34, -0.012, 0.94], YARD2 = [0.02, -0.2, 1];
    function scope(a) {
      const at = (d) => a.eye.map((v, i) => v + d[i] * 40), moon = () => {
        const v = engine2().skyU.uMoonDir.value;
        return [v.x, v.y, v.z];
      }, risen = () => moon()[1] > 0.03;
      const turned = store2.get("scopeEast") === "1";
      if (turned) store2.set("scopeEast", "seen");
      const first = turned ? HILLS : dark() ? risen() ? moon() : SATURN : [0.02, -0.16, 1];
      S5.zone = "balcony-front";
      enter("scope", { ...a, look: at(first) }, { fov: turned ? 4 : dark() ? 2.6 : 9, cut: true });
      S5.zone = "balcony-front";
      rig2.fovLimit = [0.5, 24];
      $2("scope").hidden = false;
      engine2().scope.value = 1;
      onLeave = () => {
        engine2().scope.value = 0;
      };
      const go = (d, f) => {
        rig2.glide(rig2.pos.slice(), at(d), now2(), null, f);
      };
      const list = (note) => {
        const n2 = dark();
        text(
          note || (n2 ? "Тяните кадр, колесо или щипок меняют увеличение." : "Днём видны двор и горы, ночью — Луна и Сатурн.")
        );
        panel([
          ...n2 ? [
            btn("Луна", () => risen() ? go(moon(), 1.5) : text("Луна сейчас за горизонтом.")),
            btn("Сатурн", () => go(SATURN, 0.9))
          ] : [
            btn("Дождаться ночи", () => {
              evening();
              list();
              go(risen() ? moon() : SATURN, 2.6);
            })
          ],
          btn("Горы", () => go(HILLS, 5)),
          btn("Двор", () => go(YARD2, 14)),
          btn("Отойти", () => leave(), "primary")
        ]);
      };
      list(
        turned ? "Труба повёрнута к горам — не туда, где её оставили. Горы в окуляре такие же смутные, как без него." : null
      );
    }
    const page = (n2) => {
      const E2 = engine2(), to = (n2 + SPREADS) % SPREADS, dir = n2 > E2.games.spread ? 1 : -1;
      if (to === E2.games.spread) return;
      E2.games.turn(dir, to);
      click(0.35, 0.18);
      setTimeout(() => click(0.3, 0.1), 380);
      rig2.dirty = true;
      say(to);
    };
    const say = (n2) => {
      const a = BOOK[n2 * 2], b2 = BOOK[n2 * 2 + 1];
      text(`Марк Аврелий, «К себе». Разворот ${n2 + 1} из ${SPREADS}`);
      $2("d-sr").textContent = `${a[0]}. ${a[1]} ${b2[0]}. ${b2[1]}`;
    };
    function read(a) {
      enter("book", a, { fov: innerHeight > innerWidth ? 58 : 40 });
      panel(
        [
          btn("← Назад", () => page(engine2().games.spread - 1)),
          btn("Перевернуть →", () => page(engine2().games.spread + 1)),
          up()
        ],
        [
          el3("p", { className: "fine", textContent: "Перевод с греческого сделан для этой виллы. Стрелки ← → листают." }),
          el3("p", { id: "d-sr", className: "sr" })
        ]
      );
      say(engine2().games.spread);
    }
    const bookKey = (e) => {
      if (e.code === "ArrowRight" || e.code === "ArrowLeft") {
        page(engine2().games.spread + (e.code === "ArrowRight" ? 1 : -1));
        e.preventDefault();
        return true;
      }
      return false;
    };
    return {
      enter,
      leave,
      sit,
      chess,
      chessTap,
      typewriter,
      scope,
      read,
      bookKey,
      setup,
      get G() {
        return G5;
      },
      set G(v) {
        G5 = v;
        engine2().games.put(G5.b);
      },
      typed
    };
  }

  // src/core/materials/dining-kitchen.js
  var dining_kitchen_default = (M2) => ({
    // столовая
    wallDining: M2(6587036, 0.86, { tex: "pinstripe", size: 0.72, bump: 0.12 }),
    scenic: M2(11120804, 0.88, { tex: "scenic", size: 1 }),
    stillLife: M2(5915440, 0.55, { tex: "stillLife", size: 1 }),
    rugDining: M2(11774096, 0.96, { tex: "rugDining", size: 1, bump: 0.25 }),
    mahogany: M2(6635562, 0.24, { tex: "wood", size: 1.1, bump: 0.06, env: 0.9 }),
    chairRust: M2(10117699, 0.88, { tex: "weave", size: 0.22, bump: 0.25, sheen: 0.4 }),
    chinaBack: M2(3493998, 0.7),
    silver: M2(14276303, 0.24, { metal: 1, env: 1 }),
    wineglass: M2(15923190, 0.04, { opacity: 0.26, through: 0.9, env: 1 }),
    liquor: M2(8010256, 0.1, { env: 1 }),
    // кухня
    wallKitchen: M2(15525332, 0.88, { tex: "stucco", size: 3.2, bump: 0.12 }),
    floorKitchen: M2(13616043, 0.3, { tex: "cabochon", size: 1.2, bump: 0.25, env: 0.7 }),
    cabinet: M2(9149060, 0.5, { env: 0.5 }),
    cabinetBlue: M2(3560046, 0.48, { env: 0.5 }),
    glazeTile: M2(14673375, 0.14, { tex: "glaze", size: 0.6, bump: 0.35, env: 0.9 }),
    oak: M2(10648142, 0.48, { tex: "wood", size: 1, bump: 0.12, env: 0.5 }),
    butcher: M2(10123864, 0.42, { tex: "butcher", size: 0.8, bump: 0.12, env: 0.5 }),
    enamel: M2(15525072, 0.2, { env: 0.9 }),
    enamelDark: M2(2240571, 0.2, { env: 1 }),
    copper: M2(12875338, 0.26, { metal: 1, env: 1 }),
    steel: M2(11843253, 0.32, { metal: 1, env: 1 }),
    ovenGlass: M2(1513755, 0.08, { env: 1 }),
    wicker: M2(11108686, 0.95, { tex: "wicker", size: 0.24, bump: 1 }),
    terracotta: M2(11561023, 0.9, { tex: "stucco", size: 1, bump: 0.2 }),
    blueRim: M2(3429756, 0.16, { env: 0.8 }),
    napkin: M2(15789023, 0.95),
    tomato: M2(12071455, 0.35, { env: 0.6 }),
    bottle: M2(3820843, 0.12, { env: 1 }),
    lemon: M2(13802004, 0.55),
    milk: M2(15986920, 0.45, { env: 0.25 }),
    bread: M2(12089918, 0.9),
    grain: M2(13875076, 0.95),
    spice: M2(10111524, 0.95),
    herb: M2(6259776, 0.9, { tex: "leaf", size: 1, cut: true, double: true, through: 0.45, nobake: true })
  });

  // src/core/materials/bedroom-bath.js
  var bedroom_bath_default = (M2) => ({
    // спальня: дымчато-голубые стены, слоновая кость, увядшая роза
    wallBedroom: M2(11188419, 0.88, { tex: "stripe", size: 0.56, bump: 0.08 }),
    bedFloor: M2(11833192, 0.42, { tex: "boards", size: 1.6, bump: 0.25, env: 0.6 }),
    bedPaint: M2(14209474, 0.5, { env: 0.6 }),
    bedSilk: M2(14537666, 0.72, { tex: "weave", size: 0.3, bump: 0.25, double: true, through: 0.35 }),
    bedSheet: M2(15854818, 0.95, { tex: "weave", size: 0.2, bump: 0.15 }),
    bedQuilt: M2(15525594, 0.92, { tex: "quilt", size: 0.56, bump: 1.1 }),
    bedRose: M2(11896192, 0.85, { tex: "weave", size: 0.25, bump: 0.25, sheen: 0.45 }),
    bedSmoke: M2(8426918, 0.85, { tex: "weave", size: 0.25, bump: 0.25, sheen: 0.45 }),
    rugBedroom: M2(12038306, 0.97, { tex: "rugBedroom", size: 1, bump: 0.25 }),
    rugRound: M2(10134440, 0.97, { tex: "rugRound", size: 1, bump: 0.25 }),
    artSea: M2(9148316, 0.6, { tex: "artSea", size: 1 }),
    artFern: M2(14274744, 0.8, { tex: "artFern", size: 1 }),
    // ванная: светлый мрамор и один акцент — тёмная морская волна
    bathFloor: M2(13881028, 0.2, { tex: "octagon", size: 1.6, bump: 0.12, env: 1 }),
    wallBath: M2(15133158, 0.88, { tex: "stucco", size: 3.2, bump: 0.12 }),
    bathTile: M2(15329766, 0.18, { tex: "marbleTiles", size: 1.2, bump: 0.25, env: 1 }),
    zellige: M2(2908001, 0.16, { tex: "zellige", size: 0.8, bump: 0.35, env: 1 }),
    bathWater: M2(3114120, 0.05, { opacity: 0.55, env: 1, water: true, through: 0.8 }),
    petrol: M2(2378061, 0.32, { env: 0.8 }),
    enamelTub: M2(2049354, 0.14, { env: 1 }),
    terry: M2(15525852, 1, { tex: "terry", size: 0.3, bump: 1.2 }),
    terryPetrol: M2(3104611, 1, { tex: "terry", size: 0.3, bump: 1.2 }),
    wickerBath: M2(11109722, 0.85, { tex: "wicker", size: 0.3, bump: 1.2 })
  });

  // src/core/materials/garden.js
  var cut = { tex: "leaf", size: 1, cut: true, double: true, nobake: true };
  var petal = { double: true, through: 0.4, nobake: true };
  var garden_default2 = (M2) => ({
    // бассейн: смальта чаши, тёмный фриз у ватерлинии, прозрачная вода
    poolTile: M2(10473676, 0.35, { tex: "mosaic", size: 1, bump: 0.2, env: 0.4 }),
    poolBand: M2(3108742, 0.3, { tex: "mosaic", size: 1, bump: 0.2, env: 0.4 }),
    poolWater: M2(4170667, 0.05, { opacity: 0.42, through: 0.8, env: 1, water: true }),
    travertine: M2(14734783, 0.8, { tex: "paving", size: 2.4, bump: 0.5 }),
    // постройки и утварь
    patina: M2(8825754, 0.62, { tex: "patina", size: 2.2, bump: 0.2, env: 0.4 }),
    domeSky: M2(11125967, 0.9),
    bronze: M2(8020535, 0.42, { metal: 0.8, env: 0.8 }),
    terracottaPot: M2(12545863, 0.88, { tex: "stucco", size: 0.9, bump: 0.4 }),
    ironWhite: M2(15526626, 0.5),
    teak: M2(11436114, 0.62, { tex: "wood", size: 0.9, bump: 0.15 }),
    lime: M2(13878436, 0.85, { tex: "wood", size: 1.1, bump: 0.2 }),
    wickerPale: M2(12424800, 0.8, { tex: "wicker", size: 0.16, bump: 1.2 }),
    canvas: M2(15985626, 0.92, { tex: "weave", size: 0.3, bump: 0.3 }),
    canvasStripe: M2(4030342, 0.92, { tex: "stripe", size: 0.5, bump: 0.2 }),
    canvasCoral: M2(14182734, 0.92, { tex: "weave", size: 0.3, bump: 0.3 }),
    parasol: M2(16183005, 0.9, { double: true, through: 0.35 }),
    parasolB: M2(4030342, 0.9, { double: true, through: 0.3 }),
    // галерея
    cotto: M2(12946024, 0.5, { tex: "cotto", size: 1.2, bump: 0.2, env: 0.5 }),
    wallGarden: M2(14411996, 0.88, { tex: "stucco", size: 3.2, bump: 0.12 }),
    // зелень
    boxwood: M2(5995061, 1, { tex: "hedge", size: 0.55, bump: 1.6 }),
    gravelPale: M2(14734002, 1, { tex: "gravel", size: 1.1, bump: 0.8 }),
    leafCitrus: M2(5210168, 0.7, { ...cut, through: 0.4 }),
    leafRose: M2(7311432, 0.9, { ...cut, through: 0.45 }),
    lath: M2(15854557, 0.55, { through: 0.85 }),
    // рейки почти не заслоняют стену при запекании
    frond: M2(3496223, 0.6, { double: true, through: 0.4, nobake: true }),
    frondB: M2(6063158, 0.6, { double: true, through: 0.4, nobake: true }),
    bloomRose: M2(15763103, 0.75, petal),
    bloomWhite: M2(16512742, 0.75, petal),
    bloomCoral: M2(15226684, 0.75, petal),
    bloomLilac: M2(10585308, 0.75, petal),
    bloomBlue: M2(9416938, 0.75, petal),
    orange: M2(15896607, 0.55, { nobake: true })
  });

  // src/core/materials.js
  var hex = (h) => [16, 8, 0].map((s2) => {
    const c = (h >> s2 & 255) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  var M = (color, rough, o = {}) => ({ color, albedo: hex(color), rough, metal: 0, ...o });
  var MATERIALS = {
    ...dining_kitchen_default(M),
    ...bedroom_bath_default(M),
    ...garden_default2(M),
    // оболочка
    stucco: M(15326403, 0.92, { tex: "stucco", size: 2.4, bump: 0.5 }),
    limestone: M(14866628, 0.78, { tex: "limestone", size: 1.6, bump: 0.5 }),
    plinth: M(11774100, 0.85, { tex: "ashlar", size: 1.8, bump: 1 }),
    plaster: M(15722456, 0.9, { tex: "stucco", size: 3.2, bump: 0.12 }),
    wallHall: M(15129022, 0.88, { tex: "stucco", size: 3.2, bump: 0.12 }),
    wallLiving: M(8360575, 0.86, { tex: "damask", size: 0.9, bump: 0.15 }),
    ceiling: M(16052196, 0.95),
    trim: M(15854557, 0.55),
    roof: M(10116933, 0.85, { tex: "rooftile", size: 1.2, bump: 1.4, double: true }),
    brick: M(9263685, 0.92, { tex: "brick", size: 1, bump: 1 }),
    // подвал: старый кирпич сводов, каменный пол, мел хранителей на полу, пустота за краем
    cellarBrick: M(7293498, 0.95, { tex: "brick", size: 0.9, bump: 1.2 }),
    cellarFloor: M(7038043, 0.9, { tex: "ashlar", size: 1.2, bump: 1 }),
    rubble: M(4866104, 1, { tex: "ashlar", size: 0.5, bump: 1.4 }),
    ...Object.fromEntries(
      Array.from({ length: 8 }, (_, k) => [
        "chalkV" + k,
        M(15262936, 0.95, { tex: "chalkV" + k, size: 1, cut: true, nobake: true })
      ])
    ),
    chalk0: M(15262936, 0.95, { tex: "chalk0", size: 1, cut: true }),
    chalk1: M(15262936, 0.95, { tex: "chalk1", size: 1, cut: true }),
    chalk2: M(15262936, 0.95, { tex: "chalk2", size: 1, cut: true }),
    chalk3: M(15262936, 0.95, { tex: "chalk3", size: 1, cut: true }),
    chalk4: M(15262936, 0.95, { tex: "chalk4", size: 1, cut: true }),
    rope: M(10125912, 0.95, { tex: "weave", size: 0.05, bump: 0.6 }),
    void: M(131846, 1, { nobake: true, void: true }),
    // ровная темнота; точки в ней — Engine.buildVoid
    soot: M(2761504, 1, { tex: "brick", size: 0.8, bump: 1 }),
    wallLibrary: M(11032650, 0.86, { tex: "damask", size: 0.9, bump: 0.15 }),
    wallDressing: M(15127496, 0.88, { tex: "stucco", size: 3.2, bump: 0.12 }),
    wallStudy: M(14071420, 0.88, { tex: "damask", size: 1.1, bump: 0.12 }),
    // полы
    marbleTile: M(12169894, 0.16, { tex: "checker", size: 1, bump: 0.05, env: 1 }),
    marbleBand: M(5722186, 0.18, { tex: "marbleDark", size: 1.5, env: 1 }),
    marble: M(15328474, 0.2, { tex: "marble", size: 1.6, env: 1 }),
    parquet: M(9067060, 0.36, { tex: "parquet", size: 1.92, bump: 0.25, env: 0.8 }),
    boards: M(10186565, 0.45, { tex: "boards", size: 1.6, bump: 0.3, env: 0.6 }),
    tile: M(14209990, 0.3, { tex: "tile", size: 1.2, bump: 0.3, env: 0.7 }),
    // дерево и металл
    wood: M(7226150, 0.42, { tex: "wood", size: 0.9, bump: 0.12, env: 0.6 }),
    woodDark: M(4006934, 0.4, { tex: "wood", size: 0.9, bump: 0.12, env: 0.7 }),
    ivory: M(15920348, 0.22, { env: 0.8 }),
    ebony: M(1315087, 0.12, { env: 1 }),
    globe: M(10127970, 0.35, { tex: "globe", size: 1, env: 0.5 }),
    gold: M(13606986, 0.28, { metal: 1, env: 1 }),
    iron: M(2828841, 0.55, { metal: 0.7, env: 0.7 }),
    mirror: M(14343388, 0.02, { metal: 1, env: 1 }),
    // стекло, вода, свет
    glass: M(14674666, 0.04, { opacity: 0.14, through: 0.9, env: 1 }),
    ice: M(14412016, 0.08, { opacity: 0.72, through: 1, nobake: true, env: 1 }),
    // сосульки
    portrait0: M(7035466, 0.55, { tex: "portrait0", size: 1 }),
    portrait1: M(7035466, 0.55, { tex: "portrait1", size: 1 }),
    portrait2: M(7035466, 0.55, { tex: "portrait2", size: 1 }),
    portrait3: M(7035466, 0.55, { tex: "portrait3", size: 1 }),
    portrait4: M(7035466, 0.55, { tex: "portrait4", size: 1 }),
    estateMap: M(14207396, 0.85, { tex: "estateMap", size: 1 }),
    pane: M(14674666, 0.04, { opacity: 0.14, through: 0.9, env: 1 }),
    // оконное стекло: на нём дождь и иней
    crystal: M(16777215, 0.05, { opacity: 0.45, through: 0.8, env: 1 }),
    water: M(3891043, 0.06, { opacity: 0.82, tex: null, env: 1, water: true }),
    bulb: M(16769712, 1, { glow: "lamp", through: 1 }),
    ember: M(16738848, 1, { glow: "fire" }),
    shade: M(15325104, 0.9, { glow: "shade", through: 0.6, double: true }),
    // ткани
    leather: M(9063468, 0.5, { tex: "limestone", size: 0.8, bump: 0.35, env: 0.5 }),
    felt: M(4158290, 0.95, { tex: "weave", size: 0.2, bump: 0.2 }),
    clothA: M(3425628, 0.92, { tex: "weave", size: 0.2, bump: 0.3 }),
    clothB: M(9067096, 0.9, { tex: "weave", size: 0.2, bump: 0.3 }),
    clothC: M(13482904, 0.92, { tex: "weave", size: 0.2, bump: 0.3 }),
    clothD: M(5069381, 0.92, { tex: "weave", size: 0.2, bump: 0.3 }),
    clothE: M(15394008, 0.9, { tex: "weave", size: 0.2, bump: 0.3 }),
    linen: M(14273714, 0.95, { tex: "weave", size: 0.35, bump: 0.5 }),
    velvetBlue: M(2899806, 0.85, { tex: "weave", size: 0.25, bump: 0.25, sheen: 0.5 }),
    velvetRed: M(8004386, 0.85, { tex: "weave", size: 0.25, bump: 0.25, sheen: 0.4 }),
    curtain: M(11898710, 0.8, { tex: "weave", size: 0.3, bump: 0.3, double: true, through: 0.3 }),
    runner: M(7610399, 0.96, { tex: "runner", size: 1.5, bump: 0.3 }),
    rug: M(8075824, 0.96, { tex: "rug", size: 1, bump: 0.25 }),
    // предметы
    book1: M(7283488, 0.7, { tex: "spine", size: 0.3 }),
    book2: M(2902581, 0.7, { tex: "spine", size: 0.3 }),
    book3: M(2832988, 0.7, { tex: "spine", size: 0.3 }),
    book4: M(8084020, 0.7, { tex: "spine", size: 0.3 }),
    book5: M(13220244, 0.75, { tex: "spine", size: 0.3 }),
    paper: M(15129794, 0.9),
    pages: M(14273968, 0.92),
    spines: M(6176560, 0.62, { tex: "spines", size: 1 }),
    folio: M(14866106, 0.88, { tex: "folio", size: 1 }),
    typeKeys: M(14867140, 0.45, { tex: "typeKeys", size: 1 }),
    porcelain: M(15921386, 0.14, { env: 0.8 }),
    cobalt: M(2573935, 0.18, { tex: "cobalt", size: 0.5, env: 0.8 }),
    painting: M(7039566, 0.6, { tex: "painting", size: 1 }),
    paintingB: M(8088142, 0.6, { tex: "paintingB", size: 1 }),
    chessLight: M(15127982, 0.34, { env: 0.35 }),
    chessDark: M(6959136, 0.36, { env: 0.35 }),
    paintingC: M(4147802, 0.6, { tex: "paintingC", size: 1 }),
    paintingD: M(10129264, 0.6, { tex: "paintingD", size: 1 }),
    paintingE: M(9073752, 0.6, { tex: "paintingE", size: 1 }),
    tapestryA: M(4871488, 0.96, { tex: "paintingTapA", size: 1 }),
    tapestryB: M(8010292, 0.96, { tex: "paintingTapB", size: 1 }),
    goldIn: M(8014378, 0.3, { metal: 0.8, env: 0.8 }),
    // двор
    grass: M(7438399, 1, { tex: "grass", size: 3.5, bump: 0.8 }),
    gravel: M(13351316, 1, { tex: "gravel", size: 1.5, bump: 1.2 }),
    paving: M(13089700, 0.85, { tex: "paving", size: 2.4, bump: 0.8 }),
    soil: M(4995626, 1),
    bark: M(6574397, 1, { tex: "bark", size: 0.8, bump: 1 }),
    hedge: M(4217131, 1, { tex: "hedge", size: 0.9, bump: 1.6 }),
    leaf: M(6059318, 0.9, { tex: "leaf", size: 1, cut: true, double: true, through: 0.45, nobake: true }),
    leafOlive: M(8227420, 0.9, { tex: "leaf", size: 1, cut: true, double: true, through: 0.5, nobake: true }),
    cypress: M(3426603, 1, { tex: "leaf", size: 1, cut: true, double: true, through: 0.2, nobake: true }),
    petalA: M(13189948, 0.8, { nobake: true }),
    petalB: M(15260870, 0.8, { nobake: true }),
    petalC: M(10705542, 0.8, { nobake: true }),
    hills: M(8359787, 1, { nobake: true, through: 1 })
  };

  // src/core/validate.js
  function makeWalker(rooms2, floorOf3) {
    return new Walker([
      ...wallSolids(),
      ...leafSolids(),
      ...fixedSolids(),
      ...slabSolids(),
      ...itemSolids(
        rooms2.flatMap((r) => r.items.map((i) => ({ ...i, zone: r.zone }))),
        floorOf3
      )
    ]);
  }
  function eyeOf(view, floorOf3) {
    const y = floorOf3(view.zone), h = supports(view.at[0], view.at[1]).reduce((b2, v) => Math.abs(v - y) < Math.abs(b2 - y) ? v : b2, 1e9);
    return [view.at[0], h + DIM.eye, view.at[1]];
  }

  // src/core/sun.js
  var PLACE = { lat: 42, facadeAzimuth: 205 };
  var DAY = { dayOfYear: 262, hour: 15.2 };
  var declination = (dayOfYear2) => 23.44 * Math.sin(2 * Math.PI * (dayOfYear2 - 81) / 365.25);
  function sunDirection({ lat = PLACE.lat, facadeAzimuth = PLACE.facadeAzimuth, dayOfYear: dayOfYear2, hour }) {
    return skyDirection(declination(dayOfYear2), (hour - 12) * 15, lat, facadeAzimuth);
  }
  function skyDirection(declDeg, hourAngleDeg, lat = PLACE.lat, facadeAzimuth = PLACE.facadeAzimuth) {
    const R3 = Math.PI / 180, decl = declDeg * R3;
    const H3 = hourAngleDeg * R3, p = lat * R3;
    const sinEl = Math.sin(p) * Math.sin(decl) + Math.cos(p) * Math.cos(decl) * Math.cos(H3), el3 = Math.asin(sinEl);
    const az = Math.atan2(Math.sin(H3), Math.cos(H3) * Math.sin(p) - Math.tan(decl) * Math.cos(p)) + Math.PI;
    const rel = az - facadeAzimuth * R3;
    return {
      dir: [-Math.sin(rel) * Math.cos(el3), sinEl, Math.cos(rel) * Math.cos(el3)],
      elevation: el3 / R3,
      azimuth: az / R3
    };
  }

  // src/core/light.js
  var DATES = { eq: DAY.dayOfYear, win: 355, sum: 172 };
  var EQ = DATES.eq;
  var sunAt = (hour, day = EQ) => sunDirection({ dayOfYear: day, hour });
  function bakeHours(day) {
    const R3 = Math.PI / 180, d = declination(day) * R3, p = PLACE.lat * R3, H0 = Math.acos(Math.max(-1, Math.min(1, -Math.tan(p) * Math.tan(d)))) / R3 / 15, rise = 12 - H0;
    return [rise + 0.55, (rise + 12) / 2, 12, (36 - rise) / 2, 24 - rise - 0.55].map((h) => Math.round(h * 1e3) / 1e3);
  }
  function datePair(day) {
    const d = declination(day), w = declination(DATES.win), e = declination(DATES.eq), s2 = declination(DATES.sum);
    return d <= e ? { a: "win", b: "eq", t: Math.max(0, Math.min(1, (d - w) / (e - w))) } : { a: "eq", b: "sum", t: Math.max(0, Math.min(1, (d - e) / (s2 - e))) };
  }
  function blendHours(day) {
    const { a, b: b2, t } = datePair(day), A = bakeHours(DATES[a]), B3 = bakeHours(DATES[b2]);
    return A.map((h, i) => h + (B3[i] - h) * t);
  }
  var s = sunAt(DAY.hour);
  var SUN = { dir: s.dir, elevation: s.elevation, color: [3.6, 3, 2.25] };
  var MOON = { color: [0.62, 0.7, 0.92], power: 0.011 };
  var LAMP_TINT = [1, 0.66, 0.38];
  var RANGE = { sky: 1.2, sun: 1.2, lamp: 2.4 };
  var KEYS2 = [
    {
      el: -24,
      sky: [0.03, 0.042, 0.085],
      sun: 0,
      tint: [1, 0.5, 0.25],
      lamp: 1,
      fire: 1.45,
      out: 1.9,
      in: 1.15,
      plan: 1.3,
      planOut: 1.5,
      zenith: [4e-3, 7e-3, 0.022],
      horizon: [0.03, 0.035, 0.06],
      fog: [0.025, 0.028, 0.04],
      stars: 1.25,
      jet: [0.07, 0.075, 0.1]
    },
    {
      el: -11,
      sky: [0.05, 0.075, 0.14],
      sun: 0,
      tint: [1, 0.5, 0.25],
      lamp: 1,
      fire: 1.4,
      out: 1.7,
      in: 1.2,
      plan: 1.3,
      planOut: 1.4,
      zenith: [0.012, 0.022, 0.065],
      horizon: [0.17, 0.105, 0.1],
      fog: [0.05, 0.045, 0.06],
      stars: 1,
      jet: [0.09, 0.09, 0.12]
    },
    {
      el: -3,
      sky: [0.17, 0.19, 0.3],
      sun: 0,
      tint: [1, 0.42, 0.2],
      lamp: 0.75,
      fire: 1.2,
      out: 1.5,
      in: 1.5,
      plan: 1.7,
      planOut: 0.9,
      zenith: [0.05, 0.085, 0.22],
      horizon: [0.62, 0.34, 0.22],
      fog: [0.26, 0.19, 0.19],
      stars: 0.25,
      jet: [0.25, 0.25, 0.3]
    },
    {
      el: 3,
      sky: [0.42, 0.42, 0.5],
      sun: 0.32,
      tint: [1, 0.5, 0.24],
      lamp: 0.42,
      fire: 0.9,
      out: 1.12,
      in: 2.1,
      plan: 2.6,
      planOut: 0.45,
      zenith: [0.12, 0.22, 0.46],
      horizon: [0.95, 0.62, 0.38],
      fog: [0.62, 0.5, 0.42],
      stars: 0,
      jet: [0.6, 0.55, 0.52]
    },
    {
      el: 13,
      sky: [0.8, 0.8, 0.84],
      sun: 0.78,
      tint: [1, 0.76, 0.54],
      lamp: 0.22,
      fire: 0.7,
      out: 0.84,
      in: 2.5,
      plan: 3.6,
      planOut: 0.22,
      zenith: [0.17, 0.35, 0.7],
      horizon: [0.97, 0.82, 0.62],
      fog: [0.78, 0.74, 0.67],
      stars: 0,
      jet: [0.78, 0.8, 0.8]
    },
    {
      el: 28,
      sky: [1, 1.02, 1.06],
      sun: 1,
      tint: [1, 1, 1],
      lamp: 0.16,
      fire: 0.6,
      out: 0.74,
      in: 2.7,
      plan: 4.2,
      planOut: 0.17,
      zenith: [0.2, 0.4, 0.8],
      horizon: [0.96, 0.9, 0.78],
      fog: [0.8, 0.81, 0.78],
      stars: 0,
      jet: [0.8, 0.86, 0.9]
    }
  ];
  var mix2 = (a, b2, t) => Array.isArray(a) ? a.map((v, i) => v + (b2[i] - v) * t) : a + (b2 - a) * t;
  function moonPhase(date2) {
    const ms = (date2 instanceof Date ? date2 : new Date(date2)).getTime(), d = (ms - Date.UTC(2e3, 0, 6, 18, 14)) / 864e5, m = 29.530588853;
    return (d / m % 1 + 1) % 1;
  }
  function moonAt(hour, day, phase) {
    const lon = 2 * Math.PI * (day - 81) / 365.25 + phase * 2 * Math.PI, decl = 23.44 * Math.sin(lon) + 5.1 * Math.sin(lon * 1.0749), H3 = (hour - 12) * 15 - phase * 360;
    const m = skyDirection(decl, H3), lit = (1 - Math.cos(phase * 2 * Math.PI)) / 2;
    return { ...m, lit, waxing: phase < 0.5 };
  }
  function atmosphere(hour, day = EQ, phase = 0.5, hours = null) {
    const sun = sunAt(hour, day), e = sun.elevation;
    let i = 1;
    while (i < KEYS2.length - 1 && e > KEYS2[i].el) i++;
    const A = KEYS2[i - 1], B3 = KEYS2[i], t = Math.max(0, Math.min(1, (e - A.el) / (B3.el - A.el))), o = { hour, day, elevation: e, dir: sun.dir };
    for (const k in A) if (k !== "el") o[k] = mix2(A[k], B3[k], t);
    const H3 = hours || blendHours(day), w = H3.map(() => 0);
    if (hour <= H3[0]) w[0] = 1;
    else if (hour >= H3[H3.length - 1]) w[H3.length - 1] = 1;
    else {
      let j = 0;
      while (hour > H3[j + 1]) j++;
      const f = (hour - H3[j]) / (H3[j + 1] - H3[j]);
      w[j] = 1 - f;
      w[j + 1] = f;
    }
    o.weights = w;
    o.bounce = o.sun * 0.85;
    const moon = moonAt(hour, day, phase), night = Math.max(0, Math.min(1, (-e - 4) / 8)), up = Math.max(0, Math.min(1, moon.elevation / 8));
    o.moon = { ...moon, k: night * up * moon.lit };
    o.sky = o.sky.map((v, k) => v + o.moon.k * 0.09 * MOON.color[k]);
    return o;
  }
  var HOURS = { min: 0, max: 24, day: DAY.hour, evening: 20.5 };
  var clockText = (h) => {
    const m = Math.round((h % 24 + 24) % 24 * 60) % 1440;
    return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
  };
  var dayOfYear = (d) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5);
  var TRUE_DATES = [[3, 7], [6, 13], [9, 18]];
  var trueDate = (year, day) => {
    const d = new Date(year, 0, day);
    return TRUE_DATES.some(([m, n2]) => d.getMonth() === m && d.getDate() === n2);
  };
  var clockTrue = (day, year, hour) => hour >= 12 ? trueDate(year, day + 1) : trueDate(year, day);
  var clockHour = (hour, day = 0, year = 2027) => {
    if (clockTrue(day, year, hour)) return hour;
    const k = (day * 7919 + year * 31) % 97 / 97;
    return hour - 2 - 7.6 * k;
  };
  var clockStrikes = (hour, day, year) => {
    const h = (Math.round(clockHour(hour, day, year)) % 12 + 12) % 12;
    return h === 0 ? 12 : h;
  };

  // src/render/engine.js
  var THREE4 = __toESM(require_three(), 1);

  // src/render/precip.js
  var THREE3 = __toESM(require_three(), 1);
  var BOX = [34, 18, 34];
  var INSIDE = `bool villaInside(vec3 p) { return (abs(p.x) < ${(DIM.halfX + 0.15).toFixed(2)} && abs(p.z) < ${(DIM.halfZ + 0.15).toFixed(2)} && p.y < 12.6) || (abs(p.x) < 4.4 && p.z > 8.8 && p.z < 12.7 && p.y < 6.5) || p.y < ${DIM.ground.toFixed(2)}; }`;
  var VERT = `${INSIDE}
attribute vec4 aSeed; uniform vec3 uCam, uBox; uniform float uTime, uK, uWind, uSnow; varying float vA; varying vec3 vP;
void main() { if (aSeed.w > uK) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vA = 0.0; return; }
  float t = uTime, fall = mix(8.5, 0.9, uSnow); vec3 p = aSeed.xyz * uBox - vec3(uWind * mix(2.2, 0.8, uSnow) * t, t * fall, uWind * 0.6 * t);
  p += uSnow * vec3(0.35 * sin(t * 0.9 + aSeed.x * 40.0), 0.0, 0.35 * cos(t * 0.7 + aSeed.z * 40.0)); p = mod(p - uCam + uBox * 0.5, uBox) + uCam - uBox * 0.5;
  #ifdef RAIN
  p += vec3(uWind * 0.06, -0.34, uWind * 0.02) * position.x;
  #endif
  vP = p; vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; float d = -v.z; vA = smoothstep(0.3, 1.5, d) * (1.0 - smoothstep(10.0, 17.0, d));
  #ifndef RAIN
  gl_PointSize = clamp(42.0 / d, 1.5, 9.0);
  #endif
}`;
  var FRAG = `${INSIDE}
uniform vec3 uCol; uniform float uK; varying float vA; varying vec3 vP;
void main() { if (vA <= 0.0 || villaInside(vP)) discard;
  #ifdef RAIN
  gl_FragColor = vec4(uCol, 0.32 * vA);
  #else
  vec2 q = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.2, length(q)); gl_FragColor = vec4(uCol, 0.85 * a * vA);
  #endif
}`;
  var Precip = class {
    constructor(scene) {
      this.U = {
        uCam: { value: new THREE3.Vector3() },
        uBox: { value: new THREE3.Vector3(...BOX) },
        uTime: { value: 0 },
        uK: { value: 0 },
        uWind: { value: 0 },
        uSnow: { value: 0 },
        uCol: { value: new THREE3.Color(0.7, 0.75, 0.8) }
      };
      const make2 = (n2, rain) => {
        const g2 = new THREE3.BufferGeometry(), k = rain ? 2 : 1, a = new Float32Array(n2 * k * 4);
        for (let i = 0; i < n2; i++) {
          const s2 = [Math.random(), Math.random(), Math.random(), Math.random()];
          for (let j = 0; j < k; j++) a.set(s2, (i * k + j) * 4);
        }
        const e = new Float32Array(n2 * k * 3);
        if (rain) for (let i = 0; i < n2; i++) e[(i * 2 + 1) * 3] = 1;
        g2.setAttribute("aSeed", new THREE3.BufferAttribute(a, 4));
        g2.setAttribute("position", new THREE3.BufferAttribute(e, 3));
        const m = new THREE3.ShaderMaterial({
          uniforms: this.U,
          vertexShader: VERT,
          fragmentShader: FRAG,
          transparent: true,
          depthWrite: false,
          defines: rain ? { RAIN: "" } : {}
        });
        const o = rain ? new THREE3.LineSegments(g2, m) : new THREE3.Points(g2, m);
        o.frustumCulled = false;
        o.renderOrder = 5;
        o.visible = false;
        scene.add(o);
        return o;
      };
      this.rain = make2(9e3, true);
      this.snow = make2(9e3, false);
      this.before();
    }
    /** Дождь и снег по погоде; light — яркость неба для цвета капель. */
    set(w, light) {
      const r = w.rain, s2 = w.snow;
      this.rain.visible = r > 0.01;
      this.snow.visible = s2 > 0.01;
      this.U.uWind.value = w.wind;
      this.rainK = r;
      this.snowK = s2;
      const l = Math.min(1, 0.25 + light);
      this.col = [0.55 * l + 0.1, 0.6 * l + 0.1, 0.68 * l + 0.12];
      this.white = [0.95 * l + 0.05, 0.96 * l + 0.05, l];
    }
    step(time2, cam) {
      this.U.uTime.value = time2;
      this.U.uCam.value.copy(cam);
    }
    /** Перед отрисовкой каждого вида свой множитель числа частиц. */
    before() {
      this.rain.onBeforeRender = () => {
        this.U.uK.value = this.rainK;
        this.U.uSnow.value = 0;
        this.U.uCol.value.setRGB(...this.col);
      };
      this.snow.onBeforeRender = () => {
        this.U.uK.value = this.snowK;
        this.U.uSnow.value = 1;
        this.U.uCol.value.setRGB(...this.white);
      };
    }
  };

  // src/core/weather.js
  var KINDS = ["clear", "cloudy", "rain", "storm", "fog", "snow"];
  var KIND_TITLE = {
    auto: "Сама",
    clear: "Ясно",
    cloudy: "Облачно",
    rain: "Дождь",
    storm: "Гроза",
    fog: "Туман",
    snow: "Снег"
  };
  var LOOK = {
    clear: { cloud: 0.05, rain: 0, storm: 0, fog: 0, snow: 0, wind: 0.15 },
    cloudy: { cloud: 0.75, rain: 0, storm: 0, fog: 0.1, snow: 0, wind: 0.35 },
    rain: { cloud: 0.95, rain: 0.8, storm: 0, fog: 0.25, snow: 0, wind: 0.5 },
    storm: { cloud: 1, rain: 1, storm: 1, fog: 0.2, snow: 0, wind: 0.95 },
    fog: { cloud: 0.6, rain: 0, storm: 0, fog: 1, snow: 0, wind: 0.05 },
    snow: { cloud: 0.9, rain: 0, storm: 0, fog: 0.35, snow: 1, wind: 0.3 }
  };
  var FIELDS = Object.keys(LOOK.clear);
  var ODDS = {
    winter: { clear: 0.32, cloudy: 0.3, rain: 0.04, storm: 0, fog: 0.12, snow: 0.22 },
    spring: { clear: 0.4, cloudy: 0.3, rain: 0.2, storm: 0.05, fog: 0.05, snow: 0 },
    summer: { clear: 0.58, cloudy: 0.18, rain: 0.08, storm: 0.16, fog: 0, snow: 0 },
    autumn: { clear: 0.34, cloudy: 0.3, rain: 0.2, storm: 0.03, fog: 0.13, snow: 0 }
  };
  var season = (day) => day < 80 || day >= 355 ? "winter" : day < 172 ? "spring" : day < 266 ? "summer" : "autumn";
  var hash = (a, b2) => {
    let h = a * 374761393 + b2 * 668265263 | 0;
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  };
  var BLOCK = 3;
  function blockKind(year, n2) {
    const day = Math.floor(n2 * BLOCK / 24) + 1, o = ODDS[season(day)], stay = hash(year * 7 + 1, n2) < 0.55 && n2 > 0;
    if (stay) return blockKind(year, n2 - 1);
    let r = hash(year, n2), k = "clear";
    for (const q of KINDS) {
      if (r < o[q]) {
        k = q;
        break;
      }
      r -= o[q];
    }
    return k;
  }
  var smooth = (t) => t * t * (3 - 2 * t);
  function weatherAt(year, day, hour) {
    const t = (day - 1) * 24 + hour, n2 = Math.floor(t / BLOCK), f = t / BLOCK - n2, a = LOOK[blockKind(year, n2)], b2 = LOOK[blockKind(year, n2 + 1)], k = smooth(Math.max(0, (f - 0.8) / 0.2)), o = {};
    for (const q of FIELDS) o[q] = a[q] + (b2[q] - a[q]) * k;
    o.kind = k < 0.5 ? blockKind(year, n2) : blockKind(year, n2 + 1);
    return o;
  }
  var fixedWeather = (kind) => ({ ...LOOK[kind], kind });
  function wetness(year, day, hour, fixed = null) {
    if (fixed) return fixed === "rain" || fixed === "storm" ? 1 : 0;
    let w = 0;
    for (let k = 12; k >= 0; k--) {
      const h = hour - k * 0.5, d = day + Math.floor(h / 24), r = weatherAt(year, d, (h % 24 + 24) % 24).rain;
      w = Math.max(r, w * Math.exp(-0.5 / 3.5));
    }
    return Math.min(1, w);
  }
  function snowCover(year, day, hour, fixed = null) {
    const base3 = day >= 340 || day < 45 ? 1 : day >= 320 ? (day - 320) / 20 : day < 75 ? (75 - day) / 30 : 0;
    const falling = fixed ? fixed === "snow" ? 1 : 0 : weatherAt(year, day, hour).snow;
    return Math.min(1, Math.max(base3, falling * 0.8));
  }
  function foliage(day) {
    const leaf2 = day < 85 ? 0 : day < 125 ? (day - 85) / 40 : day < 300 ? 1 : day < 335 ? 1 - (day - 300) / 35 : 0;
    const autumn = day < 250 ? 0 : day < 300 ? (day - 250) / 50 : 1, spring = day > 85 && day < 150 ? 1 - Math.abs(day - 115) / 35 : 0;
    const bloom = day < 110 ? 0 : day < 140 ? (day - 110) / 30 : day < 280 ? 1 : day < 310 ? 1 - (day - 280) / 30 : 0;
    return {
      leaf: Math.max(0, Math.min(1, leaf2)),
      autumn: Math.max(0, Math.min(1, autumn)),
      spring: Math.max(0, spring),
      bloom
    };
  }
  function frost(day, hour) {
    const cold = day >= 330 || day < 60 ? 1 : day >= 305 ? (day - 305) / 25 : day < 85 ? (85 - day) / 25 : 0, h = (hour + 24 - 4) % 24, night = h < 6 ? 1 : h < 10 ? 1 - (h - 6) / 4 * 0.6 : h > 14 ? Math.min(1, 0.4 + (h - 14) / 6 * 0.6) : 0.4;
    return Math.max(0, Math.min(1, cold * night));
  }
  function weatherAir(m, w, flash = 0) {
    const c = w.cloud, grey = (v) => v.reduce((a, b2) => a + b2, 0) / 3;
    m.sun *= Math.max(0, Math.min(1, 1 - 1.15 * c));
    m.bounce *= 1 - 0.85 * c;
    const g2 = grey(m.sky);
    m.sky = m.sky.map((v) => (v + (g2 - v) * 0.7 * c) * (1 - 0.35 * c) * (1 + 6 * flash));
    m.zenith = m.zenith.map((v) => {
      const q = grey(m.zenith);
      return (v + (q * 1.3 - v) * 0.8 * c) * (1 - 0.25 * c);
    });
    m.horizon = m.horizon.map((v) => {
      const q = grey(m.horizon);
      return (v + (q - v) * 0.75 * c) * (1 - 0.2 * c);
    });
    m.fog = m.fog.map((v) => {
      const q = grey(m.fog);
      return v + (q * 1.05 - v) * 0.7 * Math.max(c, w.fog);
    });
    m.fogK = 1 + 4.5 * w.fog * w.fog + 0.7 * w.rain + 0.9 * w.snow;
    m.stars *= 1 - c;
    m.out *= 1 + 0.35 * c;
    m.in *= 1 + 0.2 * c;
    return m;
  }

  // src/render/keys.js
  var LOW = 21;
  var HIGH = 108;
  var BLACK = [1, 3, 6, 8, 10];
  var isBlack = (m) => BLACK.includes(m % 12);
  function layout(width) {
    const kw = width / 52, out2 = [];
    let i = 0;
    for (let m = LOW; m <= HIGH; m++) {
      if (isBlack(m)) out2.push({ midi: m, black: true, x: -width / 2 + i * kw, w: kw * 0.56 });
      else {
        out2.push({ midi: m, black: false, x: -width / 2 + (i + 0.5) * kw, w: kw * 0.95 });
        i++;
      }
    }
    return out2;
  }
  function keyAt(keys, x, z, front3) {
    if (z > front3 + 0.02 || z < front3 - 0.18) return null;
    if (z < front3 - 0.075) {
      const b2 = keys.find((k) => k.black && Math.abs(k.x - x) < k.w * 0.62);
      if (b2) return b2.midi;
    }
    const w = keys.find((k) => !k.black && Math.abs(k.x - x) <= k.w * 0.53);
    return w ? w.midi : null;
  }
  function keyMesh(keys, y, front3) {
    const pos = [], nor = [], idx = { white: [], black: [] }, first = /* @__PURE__ */ new Map();
    for (const k of keys) {
      const h = k.black ? 0.024 : 0.02, y1 = k.black ? y + 0.012 : y, z1 = k.black ? front3 - 0.082 : front3 - 0.03, d = k.black ? 0.088 : 0.142, X = [k.x - k.w / 2, k.x + k.w / 2], Y = [y1 - h, y1], Z2 = [z1 - d, z1], L = idx[k.black ? "black" : "white"];
      first.set(k.midi, pos.length / 3);
      const f = (a, b2, c, e, n2) => {
        const q = pos.length / 3;
        for (const p of [a, b2, c, e]) {
          pos.push(...p);
          nor.push(...n2);
        }
        L.push(q, q + 1, q + 2, q, q + 2, q + 3);
      };
      f([X[0], Y[1], Z2[1]], [X[1], Y[1], Z2[1]], [X[1], Y[1], Z2[0]], [X[0], Y[1], Z2[0]], [0, 1, 0]);
      f([X[0], Y[0], Z2[1]], [X[1], Y[0], Z2[1]], [X[1], Y[1], Z2[1]], [X[0], Y[1], Z2[1]], [0, 0, 1]);
      f([X[0], Y[0], Z2[0]], [X[0], Y[0], Z2[1]], [X[0], Y[1], Z2[1]], [X[0], Y[1], Z2[0]], [-1, 0, 0]);
      f([X[1], Y[0], Z2[1]], [X[1], Y[0], Z2[0]], [X[1], Y[1], Z2[0]], [X[1], Y[1], Z2[1]], [1, 0, 0]);
    }
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx, first };
  }

  // src/build/tokens.js
  var T11 = 2 * Math.PI;
  var ring = (r, n2, y = 0) => Array.from({ length: n2 }, (_, i) => [Math.cos(i / n2 * T11) * r, y, Math.sin(i / n2 * T11) * r]);
  var flatRing = (r, n2, y = 0, z = 0) => Array.from({ length: n2 }, (_, i) => [Math.cos(i / n2 * T11) * r, y + Math.sin(i / n2 * T11) * r, z]);
  var lump = (M2, x, y, z, r, mat) => {
    M2.mat(mat).ball(r, 12, x, y + r, z);
  };
  var B2 = {
    book: (M2) => {
      M2.mat("leather").box(0.16, 8e-3, 0.22, -0.085, 0, 0);
      M2.box(0.16, 8e-3, 0.22, 0.085, 0, 0);
      M2.mat("pages").tilt(2, 0.05, () => M2.box(0.15, 0.018, 0.205, -0.078, 8e-3, 0));
      M2.tilt(2, -0.05, () => M2.box(0.15, 0.018, 0.205, 0.078, 8e-3, 0));
      M2.mat("velvetRed").box(8e-3, 2e-3, 0.12, 0.01, 0.027, 0.06);
    },
    envelope: (M2) => {
      M2.mat("paper").box(0.2, 6e-3, 0.12, 0, 0, 0);
      M2.mat("pages").tri([-0.1, 62e-4, -0.06], [0.1, 62e-4, -0.06], [0, 62e-4, 0.012]);
      M2.mat("velvetRed").cyl(0.016, 0.016, 6e-3, 16, 0, 6e-3, 6e-3);
    },
    cup: (M2) => {
      M2.mat("porcelain").lathe([[0, 0], [0.075, 0], [0.078, 8e-3], [0.055, 0.012], [0, 0.012]], 28);
      M2.lathe([[0, 0.012], [0.03, 0.012], [0.045, 0.03], [0.048, 0.075], [0.043, 0.075], [0.04, 0.032], [0, 0.03]], 28);
      M2.tube([[0.046, 0.065, 0], [0.072, 0.06, 0], [0.072, 0.035, 0], [0.044, 0.03, 0]], 6e-3, 8);
      M2.mat("cobalt").cyl(0.0485, 0.0485, 5e-3, 28, 0, 0.068, 0, false);
    },
    candle: (M2) => {
      M2.mat("gold").lathe(
        [[0, 0], [0.06, 0], [0.058, 0.012], [0.018, 0.03], [0.014, 0.1], [0.035, 0.11], [0.03, 0.12], [0, 0.12]],
        24
      );
      M2.mat("ivory").cyl(0.016, 0.016, 0.15, 16, 0, 0.12, 0);
      M2.mat("ebony").cyl(2e-3, 2e-3, 0.012, 6, 0, 0.27, 0);
    },
    watch: (M2) => {
      M2.mat("gold").cyl(0.03, 0.03, 0.011, 28, 0, 0, 0);
      M2.mat("ivory").cyl(0.026, 0.026, 0.0125, 28, 0, 0, 0);
      M2.mat("gold").tube(
        ring(7e-3, 12, 6e-3).map(([x, y, z]) => [x, y, z + 0.039]),
        2e-3,
        6,
        true
      );
      M2.tube([[4e-3, 9e-3, 0.047], [0.04, 3e-3, 0.12], [0.08, 2e-3, 0.16]], 15e-4, 5);
    },
    glasses: (M2) => {
      for (const s2 of [-1, 1]) {
        M2.mat("gold").tube(
          flatRing(0.026, 20, 0.03, 0).map(([x, y]) => [x + s2 * 0.034, y, 0]),
          18e-4,
          6,
          true
        );
        M2.mat("glass").cyl(0.025, 0.025, 2e-3, 20, s2 * 0.034, 0.029, 0);
        M2.mat("gold").tube([[s2 * 0.06, 0.035, 0], [s2 * 0.066, 0.034, -0.06], [s2 * 0.064, 2e-3, -0.11]], 16e-4, 5);
      }
      M2.tube([[-9e-3, 0.036, 0], [0, 0.042, 0], [9e-3, 0.036, 0]], 16e-4, 5);
    },
    inkwell: (M2) => {
      M2.mat("crystal").lathe([[0, 0], [0.045, 0], [0.045, 0.05], [0.02, 0.058], [0.016, 0.065], [0, 0.065]], 8);
      M2.mat("ebony").cyl(0.018, 0.018, 0.012, 16, 0, 0.065, 0);
      M2.mat("paper").tube(
        [[0, 0.07, 0], [0.03, 0.15, -0.01], [0.06, 0.24, -0.02]],
        [2e-3, 0.012, 4e-3],
        6
      );
    },
    books: (M2) => {
      [
        [0.18, 0.035, 0.24, "book1", 0],
        [0.17, 0.03, 0.23, "book3", 0.18],
        [0.15, 0.04, 0.21, "book5", -0.12],
        [0.14, 0.028, 0.19, "book2", 0.3]
      ].reduce((y, [w, h, d, m, r]) => {
        M2.mat(m).at(0, y, 0, r, () => M2.box(w, h, d, 0, 0, 0));
        return y + h;
      }, 0);
    },
    jar: (M2) => {
      M2.mat("glass").lathe([[0, 0], [0.045, 0], [0.048, 0.08], [0.036, 0.1], [0, 0.1]], 24);
      M2.mat("orange").cyl(0.043, 0.043, 0.075, 24, 0, 3e-3, 0);
      M2.mat("linen").lathe([[0, 0.112], [0.05, 0.106], [0.048, 0.09], [0.038, 0.096]], 20);
      M2.mat("rope").tube(ring(0.039, 20, 0.098), 3e-3, 5, true);
    },
    casket: (M2) => {
      M2.mat("mahogany").box(0.18, 0.07, 0.11, 0, 0, 0);
      M2.rbox(0.184, 0.035, 0.114, 0.015, 0, 0.07, 0);
      M2.mat("gold").box(0.02, 0.025, 4e-3, 0, 0.055, 0.057);
      for (const x of [-0.09, 0.09]) M2.box(6e-3, 0.105, 0.116, x, 0, 0);
    },
    figurine: (M2) => {
      M2.mat("porcelain").cyl(0.045, 0.05, 0.02, 24, 0, 0, 0);
      M2.lathe([[0, 0.02], [0.05, 0.02], [0.04, 0.06], [0.022, 0.13], [0.018, 0.16], [0, 0.16]], 20);
      M2.ball(0.022, 14, 0, 0.18, 0);
      M2.mat("cobalt").lathe([[0.041, 0.055], [0.044, 0.045]], 20);
    },
    hourglass: (M2) => {
      M2.mat("wood").cyl(0.06, 0.06, 0.014, 6, 0, 0, 0);
      M2.cyl(0.06, 0.06, 0.014, 6, 0, 0.2, 0);
      for (let i = 0; i < 3; i++)
        M2.cyl(6e-3, 6e-3, 0.19, 6, Math.cos(i / 3 * T11) * 0.05, 0.012, Math.sin(i / 3 * T11) * 0.05);
      M2.mat("glass").lathe(
        [[0, 0.014], [0.038, 0.014], [0.035, 0.06], [6e-3, 0.107], [0.035, 0.155], [0.038, 0.2], [0, 0.2]],
        20
      );
      M2.mat("grain").lathe([[0, 0.016], [0.036, 0.016], [0.03, 0.045], [0, 0.06]], 16);
    },
    letters: (M2) => {
      for (let i = 0; i < 6; i++)
        M2.mat(i % 2 ? "pages" : "paper").at(
          0,
          i * 5e-3,
          0,
          (i * 37 % 9 - 4) * 0.02,
          () => M2.box(0.19, 5e-3, 0.12, 0, 0, 0)
        );
      M2.mat("rope").box(6e-3, 0.033, 0.124, 0, -1e-3, 0);
      M2.box(0.194, 0.033, 6e-3, 0, -1e-3, 0);
    },
    keys: (M2) => {
      M2.mat("iron").tube(ring(0.035, 24, 4e-3), 3e-3, 6, true);
      for (let i = 0; i < 3; i++)
        M2.at(0, 0, 0, i * 0.9 - 0.6, () => {
          M2.mat("bronze").tube([[0.035, 5e-3, 0], [0.12, 5e-3, 0]], 4e-3, 6);
          M2.tube(
            ring(0.012, 14, 5e-3).map(([x, y, z]) => [x + 0.045, y, z]),
            3e-3,
            5,
            true
          );
          M2.box(0.01, 6e-3, 0.02, 0.112, 2e-3, 0.012);
        });
    },
    clock: (M2) => {
      M2.mat("woodDark").box(0.15, 0.02, 0.08, 0, 0, 0);
      M2.rbox(0.13, 0.14, 0.07, 0.02, 0, 0.02, 0);
      M2.mat("gold").tube(flatRing(0.048, 24, 0.09, 0.037), 4e-3, 6, true);
      M2.mat("ivory").box(0.088, 0.088, 3e-3, 0, 0.046, 0.0355);
      M2.mat("ebony").box(4e-3, 0.03, 2e-3, 0, 0.09, 0.0375);
      M2.box(0.022, 3e-3, 2e-3, 0.01, 0.089, 0.0375);
    },
    shell: (M2) => {
      M2.mat("porcelain").surface(
        (u, v) => {
          const a = (u - 0.5) * 2.6, r = 0.1 * v;
          return [Math.sin(a) * r, 0.035 * Math.sin(Math.PI * v) * (1 + 0.15 * Math.cos(a * 9)), -0.05 + Math.cos(a) * r];
        },
        24,
        8
      );
    },
    hat: (M2) => {
      M2.mat("felt").lathe([[0, 0], [0.17, 0], [0.175, 8e-3], [0.1, 0.012], [0.095, 0.1], [0.085, 0.12], [0, 0.125]], 32);
      M2.mat("velvetRed").cyl(0.097, 0.097, 0.022, 32, 0, 0.014, 0, false);
    },
    shawl: (M2) => {
      M2.mat("clothB").surface(
        (u, v) => [
          (u - 0.5) * 0.42,
          0.01 + 0.03 * Math.sin(u * 9 + v * 4) ** 2 * (1 - Math.abs(u - 0.5)),
          (v - 0.5) * 0.3
        ],
        18,
        12
      );
    },
    bag: (M2) => {
      M2.mat("leather").rbox(0.36, 0.22, 0.16, 0.05);
      M2.mat("gold").box(0.33, 0.012, 0.15, 0, 0.215, 0);
      M2.mat("leather").tube([[-0.07, 0.226, 0], [-0.05, 0.31, 0], [0.05, 0.31, 0], [0.07, 0.226, 0]], 8e-3, 6);
    },
    basket: (M2) => {
      M2.mat("wicker").lathe(
        [[0, 0], [0.12, 0], [0.15, 0.11], [0.155, 0.115], [0.14, 0.115], [0.11, 0.015], [0, 0.015]],
        28
      );
      M2.tube([[-0.14, 0.11, 0], [-0.11, 0.25, 0], [0.11, 0.25, 0], [0.14, 0.11, 0]], 8e-3, 6);
      for (const [x, z] of [[0, 0], [0.06, 0.03], [-0.06, 0.02], [0.02, -0.06], [-0.04, -0.05], [0.07, -0.04]])
        lump(M2, x, 0.06, z, 0.038, "tomato");
    },
    umbrella: (M2) => {
      M2.at(
        -0.36,
        0.025,
        0,
        0,
        () => M2.mat("clothB").tilt(2, -1.5, () => {
          M2.lathe([[0, 0], [0.03, 0.08], [0.04, 0.5], [6e-3, 0.62], [0, 0.62]], 8);
          M2.mat("woodDark").cyl(7e-3, 7e-3, 0.78, 8, 0, -0.06, 0);
          M2.tube([[0, 0.72, 0], [0, 0.78, 0], [0.04, 0.8, 0], [0.06, 0.77, 0]], 0.01, 6);
        })
      );
    },
    globe: (M2) => {
      M2.mat("woodDark").lathe([[0, 0], [0.08, 0], [0.08, 0.015], [0.02, 0.03], [0.012, 0.1], [0, 0.1]], 20);
      M2.mat("globe").ball(0.11, 24, 0, 0.2, 0);
      M2.mat("gold").tube(flatRing(0.122, 32, 0.2, 0), 4e-3, 6, true);
    },
    hookkey: (M2) => {
      M2.mat("iron").box(0.05, 0.08, 0.01, 0, 0, 0);
      M2.tube([[0, 0.03, 5e-3], [0, 0.03, 0.04], [0, 0.05, 0.05]], 5e-3, 6);
      M2.mat("bronze").tube(flatRing(0.02, 16, 0, 0.04), 4e-3, 6, true);
      M2.tube([[0, -0.02, 0.04], [0, -0.14, 0.04]], 5e-3, 6);
      M2.box(0.026, 0.02, 8e-3, 0.012, -0.145, 0.036);
    },
    postcard: (M2) => {
      M2.mat("paper").box(0.15, 0.1, 4e-3, 0, -5e-3, 3e-3);
      M2.mat("cobalt").box(0.07, 0.05, 2e-3, -0.03, 0.01, 55e-4);
      M2.mat("velvetRed").box(0.022, 0.026, 2e-3, 0.05, 0.055, 55e-4);
      M2.mat("gold").ball(8e-3, 10, 0, 0.09, 0.01);
    },
    scarf: (M2) => {
      M2.mat("clothD").tube(
        [
          [-0.12, -0.25, 0.03],
          [-0.1, -0.05, 0.03],
          [-0.05, 0.03, 0.02],
          [0, 0.04, 0],
          [0.05, 0.03, -0.02],
          [0.08, -0.12, -0.03],
          [0.09, -0.3, -0.03]
        ],
        0.028,
        8
      );
    },
    gloves: (M2) => {
      for (const s2 of [-1, 1])
        M2.at(s2 * 0.045, 0, 0, s2 * 0.25, () => {
          M2.mat("felt").rbox(0.075, 0.02, 0.14, 0.01, 0, 0, 0);
          for (let f = 0; f < 4; f++) M2.box(0.014, 0.014, 0.06, -0.026 + f * 0.017, 2e-3, 0.095);
          M2.box(0.016, 0.014, 0.05, s2 * 0.045, 2e-3, 0.03);
        });
    },
    boat: (M2) => {
      M2.mat("paper").tri([-0.11, 0.04, 0], [0.11, 0.04, 0], [0, 0, 0]);
      M2.tri([0.11, 0.04, 0], [-0.11, 0.04, 0], [0, 0, 0]);
      for (const z of [-0.035, 0.035]) {
        M2.tri([-0.09, 0, 0], [0.09, 0, 0], [0.11, 0.045, z]);
        M2.tri([-0.09, 0, 0], [0.11, 0.045, z], [-0.11, 0.045, z]);
        M2.tri([0.09, 0, 0], [-0.09, 0, 0], [-0.11, 0.045, z]);
        M2.tri([0.09, 0, 0], [-0.11, 0.045, z], [0.11, 0.045, z]);
      }
      M2.tri([-0.05, 0.045, 0], [0.05, 0.045, 0], [0, 0.14, 0]);
      M2.tri([0.05, 0.045, 0], [-0.05, 0.045, 0], [0, 0.14, 0]);
    },
    coin: (M2) => {
      M2.mat("copper").cyl(0.022, 0.022, 4e-3, 24, 0, 0, 0);
      M2.cyl(0.022, 0.022, 4e-3, 24, 0.03, 0, 0.012);
      M2.at(-0.02, 4e-3, -0.015, 0, () => M2.cyl(0.022, 0.022, 4e-3, 24));
    },
    wreath: (M2) => {
      M2.mat("leaf").tube(ring(0.1, 28, 0.015), 0.018, 6, true);
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * T11;
        lump(M2, Math.cos(a) * 0.1, 0.018, Math.sin(a) * 0.1, 0.014, i % 3 ? "bloomWhite" : "bloomRose");
      }
    },
    // ящик комода, выдвинутый наполовину: задник у z = 0 (фасад мебели), ящик выходит к +z; внутри — пункт
    drawerLetters: (M2) => {
      drawer(M2);
      for (let i = 0; i < 5; i++)
        M2.mat(i % 2 ? "pages" : "paper").at(
          0,
          0.022 + i * 6e-3,
          0.12,
          (i * 37 % 9 - 4) * 0.03,
          () => M2.box(0.2, 6e-3, 0.13, 0, 0, 0)
        );
      M2.mat("rope").box(6e-3, 0.034, 0.134, 0, 0.02, 0.12);
    },
    drawerKeys: (M2) => {
      drawer(M2);
      M2.at(0, 0.022, 0.12, 0.3, () => B2.keys(M2));
    },
    drawerCase: (M2) => {
      drawer(M2);
      M2.at(0, 0.022, 0.12, 0.2, () => B2.case(M2));
    },
    case: (M2) => {
      M2.mat("leather").rbox(0.2, 0.05, 0.08, 0.02, 0, 0, 0);
      M2.mat("gold").box(0.016, 0.02, 4e-3, 0.06, 0.02, 0.041);
      M2.box(0.016, 0.02, 4e-3, -0.06, 0.02, 0.041);
      M2.mat("velvetRed").box(0.19, 4e-3, 0.07, 0, 0.05, 0);
    },
    cuckoo: (M2) => {
      M2.mat("woodDark").box(0.14, 0.13, 0.07, 0, 0, 0);
      M2.tri([-0.09, 0.13, 0.04], [0.09, 0.13, 0.04], [0, 0.21, 0.04]);
      M2.tri([0.09, 0.13, -0.04], [-0.09, 0.13, -0.04], [0, 0.21, -0.04]);
      for (const sx of [-1, 1]) M2.at(0, 0, 0, 0, () => M2.tilt(2, sx * 0.72, () => M2.box(0.13, 8e-3, 0.1, 0, 0.13, 0)));
      M2.mat("ivory").cyl(0.035, 0.035, 4e-3, 20, 0, 0, 0);
      M2.at(0, 0.065, 0.036, 0, () => M2.tilt(0, Math.PI / 2, () => M2.mat("ivory").cyl(0.035, 0.035, 4e-3, 20)));
      M2.mat("ebony").box(0.022, 0.026, 4e-3, 0, 0.13, 0.036);
      M2.mat("leaf").box(0.03, 0.012, 4e-3, -0.04, 0.12, 0.037);
      M2.box(0.03, 0.012, 4e-3, 0.04, 0.12, 0.037);
      M2.mat("iron").tube([[0.02, 0, 0], [0.02, -2e-3, 0]], 1e-3, 4);
    },
    fork: (M2) => {
      M2.mat("steel").cyl(6e-3, 6e-3, 0.06, 10, 0, 0, 0);
      M2.tube([[-0.012, 0.06, 0], [-0.012, 0.16, 0]], 4e-3, 6);
      M2.tube([[0.012, 0.06, 0], [0.012, 0.16, 0]], 4e-3, 6);
      M2.tube([[-0.012, 0.062, 0], [0, 0.056, 0], [0.012, 0.062, 0]], 4e-3, 6);
      M2.mat("woodDark").box(0.06, 0.012, 0.06, 0, -0.012, 0);
    },
    wallGloves: (M2) => {
      M2.mat("iron").box(0.04, 0.03, 0.01, 0, 0, 0);
      M2.tube([[0, 0, 5e-3], [0, 0, 0.035], [0, 0.015, 0.04]], 4e-3, 6);
      for (const s2 of [-1, 1])
        M2.at(
          s2 * 0.03,
          -0.01,
          0.03,
          0,
          () => M2.tilt(
            0,
            -Math.PI / 2,
            () => M2.tilt(2, s2 * 0.25, () => {
              M2.mat("felt").rbox(0.065, 0.016, 0.12, 8e-3, 0, 0, -0.06);
              for (let f = 0; f < 4; f++) M2.box(0.012, 0.012, 0.05, -0.022 + f * 0.015, 2e-3, -0.14);
            })
          )
        );
    },
    score: (M2) => {
      M2.mat("pages").tilt(0, -1.2, () => M2.box(0.22, 3e-3, 0.3, 0, 0, 0.15));
      M2.mat("ebony").box(0.22, 0.01, 0.01, 0, 0, 4e-3);
    }
  };
  function drawer(M2) {
    const w = 0.34, d = 0.26, h = 0.09;
    M2.mat("oak").box(w, 0.012, d, 0, 0.01, d / 2);
    for (const x of [-w / 2 + 6e-3, w / 2 - 6e-3]) M2.box(0.012, h, d, x, 0.01, d / 2);
    M2.mat("mahogany").box(w + 0.03, h + 0.04, 0.018, 0, -5e-3, d);
    M2.mat("gold").tube(
      [[-0.04, 0.05, d + 0.012], [-0.03, 0.05, d + 0.03], [0.03, 0.05, d + 0.03], [0.04, 0.05, d + 0.012]],
      4e-3,
      6
    );
  }
  var HAND = (M2) => {
    M2.mat("bronze").rbox(0.09, 0.025, 0.1, 0.012, 0, 0, 0);
    for (let f = 0; f < 4; f++)
      M2.tube(
        [
          [-0.033 + f * 0.022, 0.014, 0.045],
          [-0.035 + f * 0.023, 0.016, 0.09 + (f === 1 || f === 2 ? 0.015 : 0)],
          [-0.037 + f * 0.024, 0.012, 0.118 + (f === 1 || f === 2 ? 0.015 : 0) - (f === 3 ? 0.02 : 0)]
        ],
        9e-3,
        7
      );
    M2.tube([[0.04, 0.012, -0.01], [0.075, 0.014, 0.03], [0.09, 0.012, 0.06]], 0.011, 7);
    M2.cyl(0.032, 0.036, 0.022, 16, 0, -4e-3, -0.07);
  };
  var TOKEN_IDS = Object.keys(B2);
  var TOKEN_SCALE = 1.5;
  function tokenMesh(id) {
    const M2 = new Mesher();
    M2.tess = 1;
    M2.in("palace", id, () => M2.at(0, 0, 0, 0, () => (id === "hand" ? HAND : B2[id] || B2.book)(M2), TOKEN_SCALE));
    return M2.finish().batches;
  }
  var tokenHeight = (id) => TOKEN_SCALE * ({
    book: 0.04,
    envelope: 0.02,
    cup: 0.08,
    candle: 0.28,
    watch: 0.02,
    glasses: 0.06,
    inkwell: 0.2,
    books: 0.14,
    jar: 0.12,
    casket: 0.11,
    figurine: 0.2,
    hourglass: 0.22,
    letters: 0.04,
    keys: 0.02,
    clock: 0.17,
    shell: 0.04,
    hat: 0.13,
    shawl: 0.04,
    bag: 0.32,
    basket: 0.26,
    umbrella: 0.1,
    globe: 0.32,
    hookkey: 0.06,
    postcard: 0.1,
    scarf: 0.05,
    gloves: 0.03,
    boat: 0.14,
    coin: 0.01,
    wreath: 0.04,
    score: 0.28,
    hand: 0.03,
    drawerLetters: 0.12,
    drawerKeys: 0.12,
    drawerCase: 0.12,
    case: 0.06,
    cuckoo: 0.21,
    fork: 0.16,
    wallGloves: 0.1
  }[id] ?? 0.1);

  // src/render/textures/story.js
  var KEEPERS = [
    {
      bg: ["#2a1d14", "#4a3423"],
      coat: "#1a1411",
      collar: "#d9d0bd",
      hair: "#b9b2a6",
      beard: true,
      skin: "#c99c78",
      light: -1,
      hairShape: "old"
    },
    {
      bg: ["#1f3433", "#3d5552"],
      coat: "#221a20",
      collar: null,
      hair: "#2a1a12",
      beard: false,
      skin: "#d8b090",
      light: 1,
      hairShape: "bun",
      pearl: true
    },
    {
      bg: ["#2f3528", "#566048"],
      coat: "#5a4630",
      collar: "#e4dccb",
      hair: "#6b5a48",
      beard: false,
      skin: "#d2a684",
      light: -1,
      hairShape: "thin",
      glasses: true
    },
    {
      bg: ["#4b3a1e", "#8a6b3a"],
      coat: "#5d5e62",
      collar: "#e8e2d6",
      hair: "#3a2a20",
      beard: false,
      skin: "#e0b896",
      light: 1,
      hairShape: "short"
    },
    {
      bg: ["#1d2a3a", "#3d5470"],
      coat: "#e8e4da",
      collar: null,
      hair: "#1c1612",
      beard: "stubble",
      skin: "#c08a64",
      light: -1,
      hairShape: "modern"
    }
  ];
  function strokes(x, W4, H3, r, cols, n2, len2, alpha) {
    for (let i = 0; i < n2; i++) {
      x.globalAlpha = alpha * (0.4 + 0.6 * r());
      x.strokeStyle = cols[Math.floor(r() * cols.length)];
      x.lineWidth = 2 + r() * 6;
      const px = r() * W4, py = r() * H3, a = r() * 6.28;
      x.beginPath();
      x.moveTo(px, py);
      x.quadraticCurveTo(
        px + Math.cos(a) * len2 * 0.5 + (r() - 0.5) * 10,
        py + Math.sin(a) * len2 * 0.5,
        px + Math.cos(a) * len2,
        py + Math.sin(a) * len2
      );
      x.stroke();
    }
    x.globalAlpha = 1;
  }
  function portrait(cv, k) {
    const W4 = cv.width = 384, H3 = cv.height = 512, x = cv.getContext("2d"), p = KEEPERS[k], r = seeded(700 + k), cx = W4 / 2 + (r() - 0.5) * 16;
    const bg = x.createRadialGradient(cx - p.light * 80, H3 * 0.35, 20, W4 / 2, H3 / 2, H3 * 0.7);
    bg.addColorStop(0, p.bg[1]);
    bg.addColorStop(1, p.bg[0]);
    x.fillStyle = bg;
    x.fillRect(0, 0, W4, H3);
    strokes(x, W4, H3, r, p.bg, 260, 40, 0.18);
    x.fillStyle = p.coat;
    x.beginPath();
    x.moveTo(cx - 175, H3);
    x.bezierCurveTo(cx - 170, H3 * 0.72, cx - 90, H3 * 0.66, cx - 40, H3 * 0.63);
    x.lineTo(cx + 40, H3 * 0.63);
    x.bezierCurveTo(cx + 90, H3 * 0.66, cx + 170, H3 * 0.72, cx + 175, H3);
    x.closePath();
    x.fill();
    if (p.collar) {
      x.fillStyle = p.collar;
      x.beginPath();
      x.moveTo(cx - 42, H3 * 0.63);
      x.lineTo(cx, H3 * 0.75);
      x.lineTo(cx + 42, H3 * 0.63);
      x.lineTo(cx + 26, H3 * 0.62);
      x.lineTo(cx, H3 * 0.7);
      x.lineTo(cx - 26, H3 * 0.62);
      x.closePath();
      x.fill();
    }
    strokes(x, W4, H3, r, [p.coat, "#000", p.bg[1]], 120, 30, 0.12);
    x.fillStyle = p.skin;
    x.fillRect(cx - 22, H3 * 0.52, 44, H3 * 0.12);
    x.beginPath();
    x.ellipse(cx, H3 * 0.42, 58, 76, 0, 0, 7);
    x.fill();
    const sh = x.createLinearGradient(cx - 70 * p.light, 0, cx + 70 * p.light, 0);
    sh.addColorStop(0, "rgba(255,240,220,0.18)");
    sh.addColorStop(0.55, "rgba(0,0,0,0)");
    sh.addColorStop(1, "rgba(20,10,5,0.55)");
    x.fillStyle = sh;
    x.beginPath();
    x.ellipse(cx, H3 * 0.42, 58, 76, 0, 0, 7);
    x.fill();
    x.fillStyle = "rgba(40,22,14,0.45)";
    for (const s2 of [-1, 1]) {
      x.beginPath();
      x.ellipse(cx + s2 * 22, H3 * 0.405, 13, 6, 0, 0, 7);
      x.fill();
    }
    x.fillStyle = "rgba(40,22,14,0.25)";
    x.beginPath();
    x.moveTo(cx + 4 * p.light, H3 * 0.42);
    x.lineTo(cx + 12 * p.light, H3 * 0.47);
    x.lineTo(cx, H3 * 0.475);
    x.fill();
    x.fillStyle = "rgba(90,40,35,0.35)";
    x.fillRect(cx - 14, H3 * 0.505, 28, 4);
    if (p.glasses) {
      x.strokeStyle = "rgba(210,200,170,0.55)";
      x.lineWidth = 2;
      for (const s2 of [-1, 1]) {
        x.beginPath();
        x.ellipse(cx + s2 * 22, H3 * 0.405, 16, 11, 0, 0, 7);
        x.stroke();
      }
      x.beginPath();
      x.moveTo(cx - 6, H3 * 0.4);
      x.lineTo(cx + 6, H3 * 0.4);
      x.stroke();
    }
    x.fillStyle = p.hair;
    x.beginPath();
    if (p.hairShape === "bun") {
      x.ellipse(cx, H3 * 0.35, 62, 48, 0, Math.PI, 0);
      x.fill();
      x.beginPath();
      x.ellipse(cx + 40 * p.light, H3 * 0.3, 26, 22, 0, 0, 7);
      x.fill();
    } else if (p.hairShape === "short") {
      x.ellipse(cx, H3 * 0.36, 64, 52, 0, Math.PI * 0.95, Math.PI * 2.05);
      x.fill();
      x.fillRect(cx - 64, H3 * 0.36, 16, 50);
      x.fillRect(cx + 48, H3 * 0.36, 16, 50);
    } else if (p.hairShape === "thin") {
      x.ellipse(cx, H3 * 0.33, 58, 30, 0, Math.PI * 1.15, Math.PI * 1.85);
      x.fill();
      x.fillRect(cx - 60, H3 * 0.36, 10, 30);
      x.fillRect(cx + 50, H3 * 0.36, 10, 30);
    } else if (p.hairShape === "old") {
      x.ellipse(cx, H3 * 0.34, 62, 42, 0, Math.PI, 0);
      x.fill();
      x.fillRect(cx - 62, H3 * 0.34, 12, 40);
      x.fillRect(cx + 50, H3 * 0.34, 12, 40);
    } else {
      x.ellipse(cx, H3 * 0.34, 62, 44, 0, Math.PI * 0.98, Math.PI * 2.02);
      x.fill();
    }
    if (p.beard === true) {
      x.fillStyle = p.hair;
      x.beginPath();
      x.moveTo(cx - 50, H3 * 0.45);
      x.quadraticCurveTo(cx, H3 * 0.66, cx + 50, H3 * 0.45);
      x.quadraticCurveTo(cx, H3 * 0.53, cx - 50, H3 * 0.45);
      x.fill();
    }
    if (p.beard === "stubble") {
      x.fillStyle = "rgba(30,22,18,0.3)";
      x.beginPath();
      x.ellipse(cx, H3 * 0.49, 50, 30, 0, 0, Math.PI);
      x.fill();
    }
    if (p.pearl) {
      x.fillStyle = "#efe8dc";
      for (let i = -5; i <= 5; i++) {
        x.beginPath();
        x.arc(cx + i * 9, H3 * 0.64 + Math.abs(i) * -1.2 + 8, 3.4, 0, 7);
        x.fill();
      }
    }
    strokes(x, W4, H3, r, [p.skin, p.hair, p.bg[0]], 90, 18, 0.1);
    x.globalAlpha = 0.12;
    x.fillStyle = "#c8a060";
    x.fillRect(0, 0, W4, H3);
    x.globalAlpha = 0.18;
    x.strokeStyle = "#000";
    x.lineWidth = 0.6;
    for (let i = 0; i < 140; i++) {
      let px = r() * W4, py = r() * H3;
      x.beginPath();
      x.moveTo(px, py);
      for (let j = 0; j < 4; j++) {
        px += (r() - 0.5) * 30;
        py += (r() - 0.5) * 30;
        x.lineTo(px, py);
      }
      x.stroke();
    }
    x.globalAlpha = 1;
    const v = x.createRadialGradient(W4 / 2, H3 / 2, H3 * 0.3, W4 / 2, H3 / 2, H3 * 0.55);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,0.55)");
    x.fillStyle = v;
    x.fillRect(0, 0, W4, H3);
    return cv;
  }
  function estateMap(cv) {
    const W4 = cv.width = 1024, H3 = cv.height = 732, x = cv.getContext("2d"), r = seeded(1957);
    x.fillStyle = "#dccca4";
    x.fillRect(0, 0, W4, H3);
    for (let i = 0; i < 2600; i++) {
      x.globalAlpha = 0.05 + r() * 0.05;
      x.fillStyle = r() < 0.5 ? "#b9a479" : "#efe2c0";
      x.fillRect(r() * W4, r() * H3, 2 + r() * 14, 1 + r() * 3);
    }
    x.globalAlpha = 1;
    const v = x.createRadialGradient(W4 / 2, H3 / 2, H3 * 0.3, W4 / 2, H3 / 2, W4 * 0.62);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(90,60,20,0.35)");
    x.fillStyle = v;
    x.fillRect(0, 0, W4, H3);
    const S5 = 6.6, X = (q) => W4 / 2 + q * S5, Z2 = (q) => H3 * 0.47 + q * S5 * 0.9;
    x.strokeStyle = "#3a2a1a";
    x.fillStyle = "#3a2a1a";
    x.lineWidth = 2;
    x.strokeRect(X(-12.5), Z2(-9.4), 25 * S5, 18.8 * S5 * 0.9);
    x.globalAlpha = 0.25;
    x.fillRect(X(-12.5), Z2(-9.4), 25 * S5, 18.8 * S5 * 0.9);
    x.globalAlpha = 1;
    x.beginPath();
    x.ellipse(X(0), Z2(28), 2.7 * S5, 2.7 * S5 * 0.9, 0, 0, 7);
    x.stroke();
    x.beginPath();
    x.ellipse(X(0), Z2(28), 9 * S5, 9 * S5 * 0.9, 0, 0, 7);
    x.stroke();
    x.strokeRect(X(-14), Z2(-38), 28 * S5, 26 * S5 * 0.9);
    x.beginPath();
    x.moveTo(X(-27), Z2(44.6));
    x.lineTo(X(-2.4), Z2(44.6));
    x.moveTo(X(2.4), Z2(44.6));
    x.lineTo(X(27), Z2(44.6));
    x.stroke();
    for (const [px, pz] of [
      [-17, 18],
      [17.5, 17.5],
      [-19, 31],
      [19, 32],
      [-22.8, -17],
      [22, -20.5],
      [-22, -36.4],
      [21, -35.6]
    ]) {
      x.beginPath();
      x.arc(X(px), Z2(pz), 3.2 * S5 * 0.5, 0, 7);
      x.stroke();
    }
    x.setLineDash([10, 8]);
    x.lineWidth = 2.4;
    x.strokeStyle = "#6a2c1a";
    x.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = i / 64 * Math.PI * 2, rr = 1 + 0.06 * Math.sin(a * 5 + 1) + 0.04 * Math.sin(a * 11), px = X(Math.cos(a) * 36 * rr), pz = Z2(Math.sin(a) * 46 * rr + 2);
      i ? x.lineTo(px, pz) : x.moveTo(px, pz);
    }
    x.stroke();
    x.setLineDash([]);
    const hand = (t, px, py, size = 26, rot = 0, col = "#3a2a1a") => {
      x.save();
      x.translate(px, py);
      x.rotate(rot);
      x.fillStyle = col;
      x.font = `${size}px "Bad Script", "Caveat", cursive`;
      x.fillText(t, 0, 0);
      x.restore();
    };
    hand("План усадьбы", 40, 64, 40);
    hand("снято шагами, 1957. С. Х.", 44, 100, 24);
    hand("дом", X(-2), Z2(0.5), 26);
    hand("фонтан", X(3.4), Z2(27), 22);
    hand("сад", X(-3), Z2(-24), 26);
    hand("ворота", X(-4.5), Z2(48.5), 22);
    hand("дальше — туман", X(24), Z2(-30), 24, -0.5, "#6a2c1a");
    hand("шёл 2 часа на север —", X(-36), Z2(-46), 22, 0.15, "#6a2c1a");
    hand("вышел к воротам с юга", X(-34), Z2(-42.6), 22, 0.15, "#6a2c1a");
    hand("горы не ближе", X(26), Z2(22), 22, 0.6, "#6a2c1a");
    x.strokeStyle = "#3a2a1a";
    x.lineWidth = 1.5;
    const cx = W4 - 90, cy = 96;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, l = i % 2 ? 28 : 52;
      x.beginPath();
      x.moveTo(cx, cy);
      x.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l);
      x.stroke();
    }
    hand("С", cx - 8, cy - 60, 24);
    return cv;
  }
  var MARKS2 = [
    { t: "И. В.  1938", font: '"Bad Script", cursive', tilt: -0.02 },
    { t: "С. Х.  1959", font: '"Caveat", cursive', tilt: 0.03 },
    { t: "Н. Е.  1977", font: '"Courier New", monospace', tilt: 0 },
    { t: "Х. С.  1999", font: '"Neucha", cursive', tilt: -0.04 },
    { t: "Л. М.  2019", font: '"Caveat", cursive', tilt: 0.02 }
  ];
  var VISITOR_MARKS = [];
  var visitorChalk = (cv, k) => chalk(
    cv,
    100 + k,
    VISITOR_MARKS[k] ? { t: VISITOR_MARKS[k], font: '"Caveat", cursive', tilt: [0.02, -0.03, 0.01, -0.02][k % 4], size: 62 } : { t: "", font: "serif", tilt: 0 }
  );
  function chalk(cv, k, mark = null) {
    const W4 = cv.width = 1024, H3 = cv.height = 192, x = cv.getContext("2d"), r = seeded(930 + k * 17), m = mark || MARKS2[k];
    x.clearRect(0, 0, W4, H3);
    x.strokeStyle = "rgba(236,232,222,1)";
    x.lineCap = "round";
    for (let p = 0; p < 3; p++) {
      x.lineWidth = 5 + r() * 4;
      x.beginPath();
      let y = H3 * 0.72 + (r() - 0.5) * 6;
      x.moveTo(16 + r() * 20, y);
      for (let i = 1; i <= 24; i++) {
        y += (r() - 0.5) * 3;
        x.lineTo(16 + (W4 - 40) * i / 24, y);
      }
      x.stroke();
    }
    x.save();
    x.translate(W4 * 0.08, H3 * 0.48);
    x.rotate(m.tilt);
    x.fillStyle = "rgba(236,232,222,1)";
    x.font = `${m.size || (k === 2 ? 64 : 86)}px ${m.font}`;
    x.fillText(m.t, 0, 0);
    x.restore();
    x.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 2600; i++) {
      x.globalAlpha = 0.3 + r() * 0.7;
      x.fillRect(r() * W4, r() * H3, 1 + r() * 3, 1 + r() * 2);
    }
    x.globalCompositeOperation = "source-over";
    x.globalAlpha = 1;
    return cv;
  }
  function voidSky(cv) {
    const S5 = cv.width = cv.height = 1024, x = cv.getContext("2d"), r = seeded(4242);
    x.fillStyle = "#04060c";
    x.fillRect(0, 0, S5, S5);
    for (let i = 0; i < 26; i++) {
      const px = r() * S5, py = r() * S5, rad = 60 + r() * 220, col = `rgba(${18 + r() * 14 | 0},${20 + r() * 16 | 0},${40 + r() * 30 | 0},0.22)`;
      for (const dx of [-S5, 0, S5])
        for (const dy of [-S5, 0, S5]) {
          const cx = px + dx, cy = py + dy, g2 = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
          g2.addColorStop(0, col);
          g2.addColorStop(1, "rgba(0,0,0,0)");
          x.fillStyle = g2;
          x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
        }
    }
    for (let i = 0; i < 260; i++) {
      const b2 = r(), px = r() * S5, py = r() * S5, rad = 2 + 7 * b2 * b2 * b2, col = `${200 + r() * 55 | 0},${210 + r() * 45 | 0},255`;
      for (const dx of [-S5, 0, S5])
        for (const dy of [-S5, 0, S5]) {
          const cx = px + dx, cy = py + dy;
          if (cx < -12 || cx > S5 + 12 || cy < -12 || cy > S5 + 12) continue;
          const g2 = x.createRadialGradient(cx, cy, 0, cx, cy, rad * 2.2);
          g2.addColorStop(0, `rgba(${col},${0.55 + 0.45 * b2})`);
          g2.addColorStop(0.35, `rgba(${col},${0.25 + 0.3 * b2})`);
          g2.addColorStop(1, `rgba(${col},0)`);
          x.fillStyle = g2;
          x.fillRect(cx - rad * 2.2, cy - rad * 2.2, rad * 4.4, rad * 4.4);
        }
    }
    return cv;
  }

  // src/build/signature.js
  function signature(house) {
    let h = 2166136261;
    const mix4 = (n2) => {
      h = Math.imul(h ^ (n2 | 0), 16777619) >>> 0;
    };
    for (const b2 of house.batches) {
      for (let i = 0; i < b2.key.length; i++) mix4(b2.key.charCodeAt(i));
      mix4(b2.pos.length);
      mix4(b2.idx.length);
      for (let i = 0; i < b2.pos.length; i += 303) mix4(Math.round(b2.pos[i] * 100));
    }
    return h.toString(16);
  }

  // src/render/textures/canvases.js
  var grad = (x, y0, y1, cs) => {
    const g2 = x.createLinearGradient(0, y0, 0, y1);
    cs.forEach((c, i) => g2.addColorStop(i / (cs.length - 1), c));
    return g2;
  };
  function strokes2(x, W4, H3, r, n2 = 2600, k = 0.055) {
    for (let i = 0; i < n2; i++) {
      x.globalAlpha = k;
      x.fillStyle = r() < 0.5 ? "#fff3d0" : "#1a140e";
      x.fillRect(r() * W4, r() * H3, 3 + r() * 14, 1 + r() * 2.4);
    }
    x.globalAlpha = 1;
  }
  function tree(x, r, X, Y, h, c) {
    x.strokeStyle = c[0];
    x.lineWidth = h * 0.05;
    x.beginPath();
    x.moveTo(X, Y);
    x.quadraticCurveTo(X + h * 0.05, Y - h * 0.4, X - h * 0.03, Y - h * 0.7);
    x.stroke();
    for (let i = 0; i < 60; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * h * 0.3;
      x.fillStyle = c[1 + Math.floor(r() * (c.length - 1))];
      x.beginPath();
      x.ellipse(X + Math.cos(a) * d * 1.2, Y - h * 0.8 + Math.sin(a) * d * 0.7, h * 0.07, h * 0.045, r() * 3, 0, 7);
      x.fill();
    }
  }
  function ruins(cv) {
    const W4 = cv.width = 768, H3 = cv.height = 540, x = cv.getContext("2d"), r = seeded(404);
    x.fillStyle = grad(x, 0, H3 * 0.66, ["#141d30", "#2b3a52", "#6f7f86"]);
    x.fillRect(0, 0, W4, H3);
    for (let i = 0; i < 26; i++) {
      x.globalAlpha = 0.07;
      x.fillStyle = "#c9d2cf";
      x.beginPath();
      x.ellipse(r() * W4, H3 * (0.1 + 0.4 * r()), 60 + 130 * r(), 6 + 12 * r(), 0, 0, 7);
      x.fill();
    }
    x.globalAlpha = 1;
    const g2 = x.createRadialGradient(W4 * 0.64, H3 * 0.25, 4, W4 * 0.64, H3 * 0.25, 150);
    g2.addColorStop(0, "rgba(244,238,214,.95)");
    g2.addColorStop(0.13, "rgba(244,238,214,.9)");
    g2.addColorStop(0.17, "rgba(190,200,200,.35)");
    g2.addColorStop(1, "rgba(120,140,150,0)");
    x.fillStyle = g2;
    x.fillRect(0, 0, W4, H3);
    x.fillStyle = "#33434a";
    x.beginPath();
    x.moveTo(0, H3 * 0.62);
    for (let i = 0; i <= W4; i += 8) x.lineTo(i, H3 * (0.57 + 0.035 * Math.sin(i / 90) + 0.02 * Math.sin(i / 37)));
    x.lineTo(W4, H3);
    x.lineTo(0, H3);
    x.fill();
    x.fillStyle = grad(x, H3 * 0.62, H3 * 0.86, ["#4c5c63", "#1f2a35"]);
    x.fillRect(0, H3 * 0.63, W4, H3 * 0.24);
    for (let i = 0; i < 90; i++) {
      x.globalAlpha = 0.5 * r();
      x.fillStyle = "#dfe2cf";
      const y = H3 * (0.635 + 0.22 * r() ** 1.3);
      x.fillRect(W4 * 0.64 - 45 + (r() - 0.5) * 60 * (1 + y / H3), y, 20 + r() * 50, 1.6);
    }
    x.globalAlpha = 1;
    const col = (X, h, w, lit) => {
      const y0 = H3 * 0.86, q = x.createLinearGradient(X, 0, X + w, 0);
      q.addColorStop(0, "#3a3f45");
      q.addColorStop(0.7, lit);
      q.addColorStop(1, "#6d746f");
      x.fillStyle = q;
      x.fillRect(X, y0 - h, w, h);
      x.fillRect(X - w * 0.25, y0 - w * 0.3, w * 1.5, w * 0.3);
      x.strokeStyle = "rgba(20,22,26,.35)";
      for (let k = 1; k < 5; k++) {
        x.beginPath();
        x.moveTo(X + w * k / 5, y0 - h);
        x.lineTo(X + w * k / 5, y0);
        x.stroke();
      }
    };
    for (const [X, h] of [[96, 292], [172, 292], [248, 292], [330, 168], [406, 96]]) {
      col(X, h, 30, "#a9ab9b");
      if (h > 200) {
        x.fillStyle = "#8f9486";
        x.fillRect(X - 8, H3 * 0.86 - h - 14, 46, 14);
      }
    }
    x.fillStyle = "#7b8078";
    x.fillRect(78, H3 * 0.86 - 340, 226, 34);
    x.fillStyle = "#a3a594";
    x.fillRect(72, H3 * 0.86 - 350, 238, 11);
    x.fillStyle = "#161c1b";
    x.beginPath();
    x.moveTo(0, H3);
    x.lineTo(0, H3 * 0.84);
    for (let i = 0; i <= W4; i += 6) x.lineTo(i, H3 * (0.865 + 0.014 * Math.sin(i / 23) + 0.02 * Math.sin(i / 71)));
    x.lineTo(W4, H3);
    x.fill();
    tree(x, r, 668, H3 * 0.9, 250, ["#101614", "#16201b", "#1e2b24", "#27362c"]);
    tree(x, r, 40, H3 * 0.93, 160, ["#101614", "#16201b", "#1e2b24"]);
    strokes2(x, W4, H3, r);
    return cv;
  }
  function harbour(cv) {
    const W4 = cv.width = 768, H3 = cv.height = 540, x = cv.getContext("2d"), r = seeded(808), hz = H3 * 0.6;
    x.fillStyle = grad(x, 0, hz, ["#7a9bb4", "#d8cfae", "#f4d692"]);
    x.fillRect(0, 0, W4, hz);
    const g2 = x.createRadialGradient(W4 * 0.52, hz - 34, 5, W4 * 0.52, hz - 34, 260);
    g2.addColorStop(0, "rgba(255,246,206,1)");
    g2.addColorStop(0.09, "rgba(255,238,180,.95)");
    g2.addColorStop(1, "rgba(250,215,140,0)");
    x.fillStyle = g2;
    x.fillRect(0, 0, W4, hz);
    x.fillStyle = grad(x, hz, H3, ["#e6c987", "#7d9a92", "#3f5f62"]);
    x.fillRect(0, hz, W4, H3 - hz);
    for (let i = 0; i < 420; i++) {
      const y = hz + (H3 - hz) * r() ** 1.4, d = (y - hz) / (H3 - hz);
      x.globalAlpha = 0.35;
      x.fillStyle = r() < 0.55 ? "#fbe7b0" : "#35535a";
      const c = r() < 0.5 ? W4 * 0.52 + (r() - 0.5) * (60 + 260 * d) : r() * W4;
      x.fillRect(c, y, 8 + 34 * d, 1 + 2.4 * d);
    }
    x.globalAlpha = 1;
    const hall = (X02, n2, w, h, y, a, b2, dir) => {
      for (let i = 0; i < n2; i++) {
        const k = 1 - i * 0.11, X = X02 + dir * i * w * 0.92, H1 = h * k;
        x.fillStyle = b2;
        x.fillRect(X - w * 0.5 * k, y - H1 - 40 * k, w * k * 1.02, 40 * k);
        x.fillStyle = a;
        x.fillRect(X - w * 0.52 * k, y - H1 - 46 * k, w * k * 1.05, 9 * k);
        const q = x.createLinearGradient(X - 12 * k, 0, X + 12 * k, 0);
        q.addColorStop(dir > 0 ? 0 : 1, b2);
        q.addColorStop(dir > 0 ? 1 : 0, a);
        x.fillStyle = q;
        x.fillRect(X - 11 * k, y - H1, 22 * k, H1);
        x.fillRect(X - 16 * k, y - H1, 32 * k, 8 * k);
        x.fillRect(X - 16 * k, y - 8 * k, 32 * k, 8 * k);
      }
    };
    hall(46, 5, 66, 300, H3 * 0.8, "#f0dcae", "#8d7756", 1);
    x.fillStyle = "#6f6350";
    x.fillRect(0, H3 * 0.8, 330, 26);
    x.fillStyle = "#54493a";
    x.fillRect(0, H3 * 0.8 + 26, 330, 60);
    hall(740, 4, 58, 210, H3 * 0.72, "#ead2a0", "#7f6d52", -1);
    x.fillStyle = "#6a5f4e";
    x.fillRect(560, H3 * 0.72, 210, 40);
    const ship = (X, Y, s2) => {
      x.fillStyle = "#4a382a";
      x.beginPath();
      x.moveTo(X - 46 * s2, Y - 12 * s2);
      x.quadraticCurveTo(X, Y + 16 * s2, X + 50 * s2, Y - 18 * s2);
      x.lineTo(X + 40 * s2, Y + 6 * s2);
      x.lineTo(X - 36 * s2, Y + 6 * s2);
      x.fill();
      x.strokeStyle = "#4a382a";
      x.lineWidth = 2.4 * s2;
      for (const [m, h] of [[-18, 92], [12, 108], [34, 70]]) {
        x.beginPath();
        x.moveTo(X + m * s2, Y);
        x.lineTo(X + m * s2, Y - h * s2);
        x.stroke();
        x.fillStyle = "rgba(246,232,196,.92)";
        for (const q of [0.42, 0.78]) {
          x.beginPath();
          x.moveTo(X + (m - 15) * s2, Y - h * q * s2);
          x.quadraticCurveTo(X + (m + 6) * s2, Y - h * (q - 0.12) * s2, X + (m - 15) * s2, Y - h * (q - 0.28) * s2);
          x.lineTo(X + (m + 15) * s2, Y - h * (q - 0.28) * s2);
          x.quadraticCurveTo(X + (m + 24) * s2, Y - h * (q - 0.12) * s2, X + (m + 15) * s2, Y - h * q * s2);
          x.fill();
        }
      }
    };
    ship(476, hz + 30, 1);
    ship(385, hz + 8, 0.45);
    ship(560, hz + 6, 0.35);
    strokes2(x, W4, H3, r);
    return cv;
  }
  function millefleurs(cv, unicorn) {
    const W4 = cv.width = 900, H3 = cv.height = 800, x = cv.getContext("2d"), r = seeded(unicorn ? 61 : 23), ground = unicorn ? "#6b2a2a" : "#223228";
    x.fillStyle = ground;
    x.fillRect(0, 0, W4, H3);
    const pal = ["#e6d6a8", "#d98f72", "#c8a44f", "#9fb6b0", "#e9e2cf", "#b4594c"], leaf2 = unicorn ? ["#5f7048", "#7d8a55", "#3f5238"] : ["#5b7350", "#83935c", "#46603f"];
    for (let i = 0; i < 330; i++) {
      const X = 70 + r() * (W4 - 140), Y = 70 + r() * (H3 - 140), s2 = 7 + 8 * r();
      x.strokeStyle = leaf2[i % 3];
      x.lineWidth = 2;
      x.beginPath();
      x.moveTo(X, Y + s2 * 2.2);
      x.lineTo(X, Y);
      x.stroke();
      x.fillStyle = leaf2[(i + 1) % 3];
      for (const q of [-1, 1]) {
        x.beginPath();
        x.ellipse(X + q * s2 * 0.7, Y + s2 * 1.4, s2 * 0.7, s2 * 0.26, q * 0.6, 0, 7);
        x.fill();
      }
      x.fillStyle = pal[Math.floor(r() * pal.length)];
      for (let k = 0; k < 5; k++) {
        const a = k * 1.257;
        x.beginPath();
        x.arc(X + Math.cos(a) * s2 * 0.46, Y + Math.sin(a) * s2 * 0.46, s2 * 0.34, 0, 7);
        x.fill();
      }
      x.fillStyle = "#c8a44f";
      x.beginPath();
      x.arc(X, Y, s2 * 0.24, 0, 7);
      x.fill();
    }
    const bough = (X02, Y0, X12, Y1, w) => {
      x.strokeStyle = "#8a6a45";
      x.lineWidth = w;
      x.lineCap = "round";
      x.beginPath();
      x.moveTo(X02, Y0);
      x.quadraticCurveTo((X02 + X12) / 2 + (Y1 - Y0) * 0.18, (Y0 + Y1) / 2, X12, Y1);
      x.stroke();
    }, crown2 = (X, Y, R3, n2) => {
      for (let i = 0; i < n2; i++) {
        const a = r() * 6.283, d = Math.sqrt(r()) * R3;
        x.fillStyle = ["#7f955c", "#9aa968", "#5f7a4e", "#b3b878"][i % 4];
        x.beginPath();
        x.ellipse(X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.8, 15, 7.5, r() * 3, 0, 7);
        x.fill();
      }
    };
    if (!unicorn) {
      bough(450, 690, 450, 330, 34);
      for (const [a, b2] of [[250, 300], [650, 290], [340, 190], [570, 180], [450, 150]]) {
        bough(450, 440, a, b2, 13);
        crown2(a, b2, 105, 100);
      }
      for (let i = 0; i < 24; i++) {
        x.fillStyle = "#c65a3c";
        x.beginPath();
        x.arc(250 + r() * 400, 110 + r() * 260, 10, 0, 7);
        x.fill();
        x.fillStyle = "#e9b45c";
        x.beginPath();
        x.arc(250 + r() * 400, 110 + r() * 260, 8, 0, 7);
        x.fill();
      }
      const bird = (X, Y, d, c) => {
        x.fillStyle = c;
        x.beginPath();
        x.ellipse(X, Y, 34, 19, -0.3 * d, 0, 7);
        x.fill();
        x.beginPath();
        x.arc(X + d * 30, Y - 20, 12, 0, 7);
        x.fill();
        x.beginPath();
        x.moveTo(X - d * 26, Y + 2);
        x.lineTo(X - d * 82, Y + 30);
        x.lineTo(X - d * 70, Y + 8);
        x.fill();
        x.fillStyle = "#e9b45c";
        x.beginPath();
        x.moveTo(X + d * 40, Y - 24);
        x.lineTo(X + d * 56, Y - 18);
        x.lineTo(X + d * 40, Y - 15);
        x.fill();
        x.fillStyle = "#171310";
        x.beginPath();
        x.arc(X + d * 33, Y - 22, 2.4, 0, 7);
        x.fill();
      };
      bird(330, 520, 1, "#8fb0b4");
      bird(590, 545, -1, "#d39a62");
      bird(230, 250, 1, "#e6d6a8");
      bird(680, 240, -1, "#a35a4a");
      x.fillStyle = "#6f7f4c";
      x.beginPath();
      x.ellipse(450, 712, 190, 34, 0, 0, 7);
      x.fill();
    } else {
      x.fillStyle = "#4e6140";
      x.beginPath();
      x.ellipse(450, 610, 275, 92, 0, 0, 7);
      x.fill();
      bough(560, 600, 575, 230, 22);
      crown2(575, 210, 130, 170);
      for (let i = 0; i < 14; i++) {
        x.fillStyle = "#d98f3c";
        x.beginPath();
        x.arc(480 + r() * 190, 130 + r() * 160, 11, 0, 7);
        x.fill();
      }
      const c = "#f1eada", sh = "#cfc3ab";
      x.fillStyle = c;
      x.beginPath();
      x.ellipse(430, 545, 135, 62, -0.06, 0, 7);
      x.fill();
      x.beginPath();
      x.ellipse(330, 520, 66, 58, 0, 0, 7);
      x.fill();
      x.lineWidth = 58;
      x.strokeStyle = c;
      x.lineCap = "round";
      x.beginPath();
      x.moveTo(318, 510);
      x.quadraticCurveTo(282, 440, 300, 378);
      x.stroke();
      x.beginPath();
      x.ellipse(276, 372, 50, 26, 0.42, 0, 7);
      x.fill();
      x.beginPath();
      x.ellipse(240, 392, 22, 16, 0.5, 0, 7);
      x.fill();
      x.beginPath();
      x.moveTo(306, 350);
      x.lineTo(318, 318);
      x.lineTo(328, 356);
      x.fill();
      x.strokeStyle = c;
      x.lineWidth = 24;
      x.beginPath();
      x.moveTo(320, 566);
      x.quadraticCurveTo(250, 590, 262, 618);
      x.quadraticCurveTo(290, 626, 350, 612);
      x.stroke();
      x.beginPath();
      x.moveTo(520, 580);
      x.quadraticCurveTo(590, 606, 520, 626);
      x.lineTo(440, 622);
      x.stroke();
      x.lineWidth = 13;
      x.beginPath();
      x.moveTo(556, 530);
      x.quadraticCurveTo(636, 500, 640, 580);
      x.stroke();
      x.strokeStyle = "#e9d9a8";
      x.lineWidth = 9;
      x.beginPath();
      x.moveTo(280, 350);
      x.lineTo(238, 232);
      x.stroke();
      x.strokeStyle = "#a88f55";
      x.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        x.beginPath();
        x.moveTo(284 - i * 4.7 - 7, 344 - i * 13);
        x.lineTo(284 - i * 4.7 + 5, 338 - i * 13);
        x.stroke();
      }
      x.strokeStyle = sh;
      x.lineWidth = 7;
      for (let i = 0; i < 11; i++) {
        const t = i / 10;
        x.beginPath();
        x.moveTo(322 + 10 * t, 362 + 130 * t);
        x.quadraticCurveTo(364, 380 + 130 * t, 352 + 10 * Math.sin(i), 412 + 128 * t);
        x.stroke();
      }
      x.fillStyle = "#1b1612";
      x.beginPath();
      x.arc(272, 364, 4.2, 0, 7);
      x.fill();
      x.strokeStyle = "#b8862f";
      x.lineWidth = 9;
      x.beginPath();
      x.moveTo(276, 446);
      x.quadraticCurveTo(300, 466, 334, 452);
      x.stroke();
      x.strokeStyle = "#a07a48";
      x.lineWidth = 9;
      for (const [dy, k] of [[0, 1], [34, 1]]) {
        x.beginPath();
        x.ellipse(450, 612 + dy, 330, 96, 0, 0.06, Math.PI - 0.06);
        x.stroke();
      }
      for (let i = 0; i <= 14; i++) {
        const a = Math.PI * i / 14, X = 450 + Math.cos(a) * 330, Y = 612 + Math.sin(a) * 96;
        x.lineWidth = 8;
        x.beginPath();
        x.moveTo(X, Y - 26);
        x.lineTo(X, Y + 52);
        x.stroke();
      }
    }
    x.lineWidth = 46;
    x.strokeStyle = unicorn ? "#243a4a" : "#6b2a2a";
    x.strokeRect(23, 23, W4 - 46, H3 - 46);
    x.lineWidth = 5;
    x.strokeStyle = "#c8a44f";
    x.strokeRect(48, 48, W4 - 96, H3 - 96);
    x.strokeRect(5, 5, W4 - 10, H3 - 10);
    const dots = [];
    for (let i = 0; i < 19; i++) dots.push([23 + (W4 - 46) * i / 18, 24], [23 + (W4 - 46) * i / 18, H3 - 24]);
    for (let i = 1; i < 16; i++) dots.push([24, 23 + (H3 - 46) * i / 16], [W4 - 24, 23 + (H3 - 46) * i / 16]);
    dots.forEach(([X, Y], i) => {
      x.fillStyle = pal[i % pal.length];
      x.beginPath();
      x.arc(X, Y, 9, 0, 7);
      x.fill();
      x.fillStyle = "#c8a44f";
      x.beginPath();
      x.arc(X, Y, 3.5, 0, 7);
      x.fill();
    });
    for (let y = 0; y < H3; y += 3) {
      x.globalAlpha = 0.09;
      x.fillStyle = y % 2 ? "#000" : "#fff";
      x.fillRect(0, y, W4, 1.4);
    }
    for (let i = 0; i < 9e3; i++) {
      x.globalAlpha = 0.07;
      x.fillStyle = r() < 0.5 ? "#fff" : "#000";
      x.fillRect(r() * W4, r() * H3, 6 + 10 * r(), 2);
    }
    x.globalAlpha = 1;
    return cv;
  }
  var EASEL = { figure: false };
  function easelFoyer(cv) {
    const W4 = cv.width = 768, H3 = cv.height = 540, x = cv.getContext("2d"), r = seeded(1921);
    x.fillStyle = grad(x, 0, H3, ["#3a2e24", "#5c4936", "#2a2119"]);
    x.fillRect(0, 0, W4, H3);
    const g2 = x.createRadialGradient(W4 * 0.5, H3 * 0.34, 10, W4 * 0.5, H3 * 0.4, 420);
    g2.addColorStop(0, "rgba(250,226,170,.55)");
    g2.addColorStop(1, "rgba(250,226,170,0)");
    x.fillStyle = g2;
    x.fillRect(0, 0, W4, H3);
    x.fillStyle = "#f3e3b8";
    x.beginPath();
    x.arc(W4 * 0.5, H3 * 0.17, 52, Math.PI, 0);
    x.lineTo(W4 * 0.5 + 52, H3 * 0.25);
    x.lineTo(W4 * 0.5 - 52, H3 * 0.25);
    x.fill();
    for (const s2 of [-1, 1]) x.fillRect(W4 * 0.5 + s2 * 120 - 18, H3 * 0.1, 36, H3 * 0.15);
    x.strokeStyle = "#4a3a2a";
    x.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      x.beginPath();
      x.moveTo(W4 * 0.5, H3 * 0.25);
      x.lineTo(W4 * 0.5 + i * 24, H3 * 0.17 - Math.sqrt(Math.max(0, 52 * 52 - (i * 24) ** 2)));
      x.stroke();
    }
    for (let i = 0; i < 9; i++) {
      x.globalAlpha = 0.05;
      x.fillStyle = "#fff1c8";
      x.beginPath();
      x.moveTo(W4 * 0.5 - 40, H3 * 0.22);
      x.lineTo(W4 * 0.5 + 40, H3 * 0.22);
      x.lineTo(W4 * (0.62 + 0.03 * i), H3 * 0.95);
      x.lineTo(W4 * (0.38 - 0.03 * i), H3 * 0.95);
      x.fill();
    }
    x.globalAlpha = 1;
    const hz = H3 * 0.62;
    for (let row = 0; row < 9; row++) {
      const y0 = hz + (H3 - hz) * (row / 9) ** 1.5, y1 = hz + (H3 - hz) * ((row + 1) / 9) ** 1.5;
      for (let c = -9; c <= 9; c++) {
        const k0 = 0.25 + 0.75 * (row / 9) ** 1.5, k1 = 0.25 + 0.75 * ((row + 1) / 9) ** 1.5, w = 70;
        x.fillStyle = (row + c) % 2 ? "#2b231c" : "#a89474";
        x.beginPath();
        x.moveTo(W4 / 2 + c * w * k0, y0);
        x.lineTo(W4 / 2 + (c + 1) * w * k0, y0);
        x.lineTo(W4 / 2 + (c + 1) * w * k1, y1);
        x.lineTo(W4 / 2 + c * w * k1, y1);
        x.fill();
      }
    }
    const steps = 11;
    for (let i = 0; i < steps; i++) {
      const t = i / steps, y = hz - t * H3 * 0.3, w = (1 - t * 0.45) * W4 * 0.4;
      x.fillStyle = i % 2 ? "#cdb58c" : "#e3cfa6";
      x.fillRect(W4 / 2 - w / 2, y - H3 * 0.03, w, H3 * 0.03);
      x.fillStyle = "rgba(40,28,18,.35)";
      x.fillRect(W4 / 2 - w / 2, y - 2, w, 2);
    }
    x.strokeStyle = "#3c2a1c";
    x.lineWidth = 7;
    for (const s2 of [-1, 1]) {
      x.beginPath();
      x.moveTo(W4 / 2 + s2 * W4 * 0.2, hz - 4);
      x.lineTo(W4 / 2 + s2 * W4 * 0.11, hz - H3 * 0.3);
      x.stroke();
      x.lineWidth = 3;
      for (let i = 0; i < 12; i++) {
        const t = i / 11, X = W4 / 2 + s2 * W4 * (0.2 - 0.09 * t), Y = hz - 4 - t * H3 * 0.3;
        x.beginPath();
        x.moveTo(X, Y);
        x.lineTo(X, Y + 30 * (1 - t * 0.4));
        x.stroke();
      }
      x.lineWidth = 7;
    }
    for (const s2 of [-1, 1]) {
      const X = W4 / 2 + s2 * W4 * 0.36;
      x.fillStyle = grad(x, 0, H3, ["#d8c7a2", "#b19c78"]);
      x.fillRect(X - 26, H3 * 0.06, 52, hz - H3 * 0.06 + 10);
      x.fillStyle = "rgba(30,20,12,.35)";
      x.fillRect(X + (s2 > 0 ? 8 : -26), H3 * 0.06, 18, hz - H3 * 0.06 + 10);
    }
    for (const s2 of [0, 1]) {
      const q = x.createLinearGradient(s2 ? W4 : 0, 0, s2 ? W4 - 170 : 170, 0);
      q.addColorStop(0, "rgba(15,10,6,.75)");
      q.addColorStop(1, "rgba(15,10,6,0)");
      x.fillStyle = q;
      x.fillRect(s2 ? W4 - 170 : 0, 0, 170, H3);
    }
    strokes2(x, W4, H3, r, 2200, 0.05);
    x.globalAlpha = 0.9;
    x.fillStyle = "#cbbd9e";
    x.beginPath();
    x.moveTo(W4, 0);
    x.lineTo(W4 * 0.72, 0);
    x.quadraticCurveTo(W4 * 0.8, H3 * 0.12, W4, H3 * 0.2);
    x.fill();
    x.beginPath();
    x.moveTo(0, H3);
    x.lineTo(0, H3 * 0.86);
    x.quadraticCurveTo(W4 * 0.12, H3 * 0.9, W4 * 0.22, H3);
    x.fill();
    x.globalAlpha = 1;
    x.strokeStyle = "rgba(70,50,30,.5)";
    x.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      x.beginPath();
      const X = W4 * 0.76 + r() * W4 * 0.22, Y = r() * H3 * 0.18;
      x.moveTo(X, Y);
      x.lineTo(X + 30 * r(), Y + 20 * r());
      x.stroke();
    }
    if (EASEL.figure) {
      const X = W4 * 0.5, Y = hz - H3 * 0.015;
      x.fillStyle = "#1d1712";
      x.strokeStyle = "#1d1712";
      x.lineCap = "round";
      x.lineJoin = "round";
      x.beginPath();
      x.moveTo(X - 15, Y - 92);
      x.quadraticCurveTo(X - 19, Y - 60, X - 21, Y - 24);
      x.lineTo(X + 21, Y - 24);
      x.quadraticCurveTo(X + 19, Y - 60, X + 15, Y - 92);
      x.quadraticCurveTo(X, Y - 98, X - 15, Y - 92);
      x.fill();
      x.lineWidth = 7;
      for (const s2 of [-1, 1]) {
        x.beginPath();
        x.moveTo(X + s2 * 7, Y - 26);
        x.lineTo(X + s2 * 8, Y);
        x.stroke();
        x.beginPath();
        x.moveTo(X + s2 * 15, Y - 88);
        x.quadraticCurveTo(X + s2 * 21, Y - 66, X + s2 * 18, Y - 46);
        x.stroke();
      }
      x.lineWidth = 8;
      x.beginPath();
      x.moveTo(X, Y - 96);
      x.lineTo(X - 1, Y - 103);
      x.stroke();
      x.beginPath();
      x.ellipse(X - 2, Y - 112, 9, 11, -0.35, 0, 7);
      x.fill();
      x.strokeStyle = "rgba(255,240,205,.55)";
      x.lineWidth = 2.2;
      x.beginPath();
      x.moveTo(X + 13, Y - 86);
      x.quadraticCurveTo(X + 17, Y - 56, X + 19, Y - 28);
      x.stroke();
      x.beginPath();
      x.arc(X + 1, Y - 115, 5, -1.6, 0.2);
      x.stroke();
      x.fillStyle = "rgba(29,23,18,.35)";
      x.beginPath();
      x.ellipse(X + 18, Y + 4, 30, 6, 0, 0, 7);
      x.fill();
    }
    return cv;
  }

  // src/render/textures/dining-kitchen.js
  var dining_kitchen_default2 = (H3) => {
    const { noise: noise3, fbm: fbm2, courses: courses2, shade: shade3, blend: blend2, smooth: smooth3, clamp: clamp3, hash: hash4 } = H3;
    const st = (a, b2, x) => smooth3(clamp3((x - a) / (b2 - a)));
    const W4 = 5.4, HH = 1.95, TREES2 = [];
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < [11, 10, 5][k]; i++) {
        const a = hash4(i * 7 + 3, k * 31 + 5), b2 = hash4(i * 13 + 1, k * 17 + 9), c = hash4(i * 5 + 11, k * 23 + 2);
        TREES2.push([
          (i + 0.15 + 0.7 * a) / [11, 10, 5][k] * W4,
          k,
          [0.17, 0.34, 0.95][k] * (0.75 + 0.5 * b2),
          k === 2 ? i % 2 ? 1 : 0 : c < 0.45 ? 0 : c < 0.75 ? 1 : 2
        ]);
      }
    const ridge = (x, k) => [
      1.02 + 0.13 * Math.sin(x * 1.1 + 0.6) + 0.07 * Math.sin(x * 2.7),
      0.72 + 0.07 * Math.sin(x * 1.6 + 2.2) + 0.03 * Math.sin(x * 4.1),
      0.52 + 0.08 * Math.sin(x * 1.25 + 4) + 0.02 * Math.sin(x * 5.3),
      0.2 + 0.09 * Math.cos(x * 1.16) + 0.02 * Math.sin(x * 6)
    ][k];
    const INK = [[0.47, 0.57, 0.6], [0.33, 0.44, 0.45], [0.2, 0.3, 0.31]];
    const FRUIT = [
      // натюрморт: cx, cy, rx, ry, цвет
      [0.3, 0.36, 0.105, 0.12, [0.72, 0.5, 0.13]],
      [0.47, 0.33, 0.1, 0.115, [0.66, 0.2, 0.12]],
      [0.385, 0.47, 0.095, 0.11, [0.75, 0.36, 0.14]],
      [0.2, 0.3, 0.075, 0.085, [0.42, 0.45, 0.16]],
      ...Array.from({ length: 13 }, (_, i) => [
        0.56 + 0.032 * (i % 4) + 0.014 * (i >> 2),
        0.265 + 0.044 * (i >> 2) - 6e-3 * (i % 4),
        0.024,
        0.031,
        [0.24, 0.12, 0.26]
      ])
    ];
    return {
      pinstripe: (u, v, c) => {
        const n2 = fbm2(u, v, 24, 3, 3), a = Math.abs(u * 6 % 1 - 0.5) * 2, s2 = st(0.42, 0.5, a), l = st(0.05, 0, Math.abs(a - 0.62));
        return [...blend2(shade3(c, (0.95 + 0.08 * s2) * (0.96 + 0.07 * n2)), shade3(c, 1.28), 0.5 * l), 0.5 + 0.3 * s2];
      },
      scenic: (u, v) => {
        const x = u * W4, y = v * HH, paper = 0.95 + 0.08 * fbm2(u, v, 12, 4, 6), cl = fbm2(u, v, 5, 5, 3, 7);
        let c = blend2([0.9, 0.86, 0.74], [0.5, 0.65, 0.76], st(0.95, 1.95, y));
        c = blend2(c, [0.96, 0.92, 0.83], 0.75 * st(0.5, 0.72, cl) * st(0.95, 1.35, y));
        const e = 0.012, far = ridge(x, 0) + 0.05 * (fbm2(u, 0.3, 12, 4, 5) - 0.5);
        if (y < far) c = blend2([0.68, 0.74, 0.74], [0.86, 0.82, 0.7], st(far, 0.6, y));
        const water2 = y < 0.74 && y > 0.4;
        if (water2) c = shade3([0.78, 0.8, 0.74], 0.95 + 0.1 * noise3(u, v, 20, 200, 2));
        for (let k = 0; k < 3; k++) {
          const wob = 0.02 * (fbm2(u, v, 40, 3, k) - 0.5);
          for (const [tx, p, h, t] of TREES2) {
            if (p !== k) continue;
            const dx = x - tx;
            if (Math.abs(dx) > h * 0.6) continue;
            const yb = ridge(tx, k + 1) - 0.02, q = (y - yb) / h;
            if (q < 0 || q > 1.1) continue;
            let m = 0;
            const jag = 0.35 * (fbm2(u, v, 60, 3, p + 4) - 0.5);
            if (t === 0)
              m = st(
                4e-3,
                -0.018,
                Math.abs(dx) / h - 0.105 * Math.sin(Math.PI * Math.min(1, q * 0.86 + 0.14)) * (1 + jag)
              );
            else if (t === 1) {
              const e1 = Math.hypot(dx / (h * 0.42), (q - 0.82) / 0.17) + jag, e2 = Math.hypot((dx + h * 0.12) / (h * 0.26), (q - 0.68) / 0.1) + jag;
              m = Math.max(
                st(1.02, 0.96, Math.min(e1, e2)),
                Math.abs(dx - 0.03 * h * Math.sin(q * 5)) < h * 0.018 && q < 0.8 ? 1 : 0
              );
            } else {
              const e1 = Math.hypot(dx / (h * 0.36), (q - 0.5) / 0.46) + jag * 1.2;
              m = st(1.02, 0.97, e1);
            }
            if (m > 0)
              c = blend2(
                c,
                shade3(
                  blend2(INK[k], [0.72, 0.62, 0.38], 0.42 * st(0.45, 0.7, fbm2(u, v, 48, 3, 8)) * (dx < 0 ? 1 : 0.35)),
                  0.9 + 0.2 * q
                ),
                m
              );
          }
          if (k === 1) {
            const tx = 3.55, yb = ridge(tx, 2) - 0.01, dx = (x - tx) / 0.24, q = (y - yb) / 0.46;
            if (Math.abs(dx) < 1.15 && q > 0 && q < 1.05) {
              let m = 0, s2 = 1;
              if (q < 0.08) m = Math.abs(dx) < 1.1 ? 1 : 0;
              else if (q < 0.56) {
                m = Math.abs(dx) < 0.92 ? 1 : 0;
                const z = Math.sin(Math.asin(clamp3(dx, -1, 1)) * 6.2);
                s2 = z > -0.25 ? 1 : 0.55;
              } else if (q < 0.66) m = Math.abs(dx) < 1.02 ? 1 : 0;
              else m = dx * dx + ((q - 0.66) / 0.33) ** 2 < 0.8 ? 1 : 0;
              if (m) c = shade3([0.95, 0.9, 0.78], s2 * (0.98 - 0.22 * clamp3(dx * 0.6 + 0.3)));
            }
          }
          const r = ridge(x, k + 1) + wob;
          if (y < r && !(k === 0 && y < 0.6 && false)) {
            const g2 = [[0.6, 0.66, 0.58], [0.47, 0.54, 0.45], [0.27, 0.36, 0.33]][k], f = fbm2(u, v, 30, 4, k + 2, 60);
            const d = clamp3((r - y) / 0.3);
            if (k === 0 && y < r - 0.09 - 0.02 * Math.sin(x * 3)) {
              c = shade3([0.8, 0.81, 0.73], 0.94 + 0.12 * noise3(u, v, 16, 220, 2));
            } else c = blend2(shade3(g2, 0.78 + 0.45 * f), [0.8, 0.7, 0.46], 0.3 * (1 - d) * f + e);
          }
        }
        return [...shade3(blend2(c, [0.88, 0.8, 0.64], 0.1), paper), 0.5];
      },
      stillLife: (u, v) => {
        let c = blend2([0.13, 0.1, 0.08], [0.3, 0.24, 0.17], st(1, 0.1, Math.hypot(u - 0.2, v - 0.75)));
        const n2 = fbm2(u, v, 20, 4, 2);
        if (v < 0.26) c = shade3(blend2([0.38, 0.22, 0.12], [0.52, 0.34, 0.18], st(0.02, 0.24, v)), v < 0.05 ? 0.5 : 1);
        const jug2 = (x, y) => {
          const h = (y - 0.24) / 0.52;
          if (h < 0 || h > 1) return 9;
          const w = h < 0.5 ? 0.075 + 0.055 * Math.sin(h * 2 * Math.PI * 0.62 + 0.35) : 0.045 + 0.05 * Math.cos((h - 0.5) * Math.PI);
          return (x - 0.78) / (h > 0.92 ? w * 1.25 : w);
        };
        const j = jug2(u, v);
        if (Math.abs(j) < 1) {
          const l = clamp3(0.55 - 0.75 * j) ** 1.3;
          c = shade3([0.62, 0.66, 0.68], 0.16 + 0.95 * l);
          if (Math.abs(j + 0.45) < 0.07) c = blend2(c, [1, 0.97, 0.9], 0.6);
          if (Math.abs(v - 0.5) < 0.012 || Math.abs(v - 0.47) < 5e-3) c = shade3([0.16, 0.25, 0.42], 0.4 + l);
        }
        const hx = Math.hypot((u - 0.905) / 0.06, (v - 0.58) / 0.12);
        if (hx > 0.75 && hx < 1.05 && u > 0.88) c = shade3([0.62, 0.66, 0.68], 0.3);
        for (const [cx, cy, rx, ry, col] of FRUIT) {
          const sh = Math.hypot((u - cx - rx * 0.5) / (rx * 1.3), (v - (cy - ry * 0.95)) / (ry * 0.24));
          if (sh < 1 && v < 0.27) c = shade3(c, 0.45 + 0.55 * sh);
        }
        for (const [cx, cy, rx, ry, col] of FRUIT) {
          const dx = (u - cx) / rx, dy = (v - cy) / ry, r = dx * dx + dy * dy;
          if (r < 1) {
            const nz = Math.sqrt(1 - r), l = clamp3(-0.55 * dx + 0.55 * dy + 0.62 * nz);
            c = shade3(col, 0.18 + 1.15 * l + 0.12 * (n2 - 0.5));
            if (l > 0.965) c = blend2(c, [1, 0.95, 0.82], (l - 0.965) * 22);
          }
        }
        return [...shade3(c, 0.88 + 0.24 * n2), n2];
      },
      rugDining: (u, v) => {
        const n2 = noise3(u, v, 256, 256, 2), x = u * 5.2, y = v * 3.7, e = Math.min(x, 5.2 - x, y, 3.7 - y), ivory = [0.8, 0.74, 0.61], blue = [0.24, 0.34, 0.45], pale = [0.54, 0.61, 0.62], rust = [0.6, 0.31, 0.18];
        let c;
        const ros = (a, b2, k) => {
          a = (a / k % 1 + 1) % 1 - 0.5;
          b2 = (b2 / k % 1 + 1) % 1 - 0.5;
          const r = Math.hypot(a, b2), t = Math.atan2(b2, a);
          return r < 0.07 ? 2 : r < 0.15 + 0.1 * Math.abs(Math.cos(3 * t)) ? 1 : 0;
        };
        if (e < 0.05) c = blue;
        else if (e < 0.08) c = ivory;
        else if (e < 0.42) {
          const along = Math.min(x, 5.2 - x) < Math.min(y, 3.7 - y) ? y : x, w = Math.abs(e - 0.25 - 0.07 * Math.sin(along * 2 * Math.PI / 0.37)), q = ros(x, y - 0.06, 0.37);
          c = w < 0.012 ? pale : q === 2 ? rust : q ? ivory : blue;
        } else if (e < 0.45) c = ivory;
        else if (e < 0.5) c = rust;
        else if (e < 0.52) c = ivory;
        else {
          const a = (x + y) / 0.52, b2 = (x - y) / 0.52, l = Math.min(Math.abs((a % 1 + 1) % 1 - 0.5), Math.abs((b2 % 1 + 1) % 1 - 0.5)), q = ros(a + 0.5, b2 + 0.5, 1);
          c = q === 2 ? rust : q ? pale : l < 0.022 ? pale : ivory;
        }
        return [...shade3(c, 0.84 + 0.26 * n2), n2];
      },
      cabochon: (u, v, c) => {
        const i = Math.floor(u * 2), j = Math.floor(v * 2), a = Math.abs(u * 2 - i - 0.5), b2 = Math.abs(v * 2 - j - 0.5), d = 1 - a - b2 - 0.13, m = clamp3(Math.min(d < 0 ? -d / 1.41 : Math.min(0.5 - a, 0.5 - b2, d / 1.41)) / 6e-3), n2 = fbm2(u, v, 8, 5, 3), p = noise3(u, v, 70, 70, 4) > 0.88 ? 0.94 : 1;
        const q = d < 0 ? shade3([0.27, 0.33, 0.38], 0.8 + 0.4 * n2) : shade3(blend2(c, [0.76, 0.67, 0.53], 0.45 * hash4(i + 3, j + 8)), (0.88 + 0.22 * n2) * p);
        return [...blend2([0.55, 0.5, 0.42], q, m), m * (0.9 + 0.1 * n2)];
      },
      glaze: (u, v, c) => {
        const [m, id] = courses2(u, v, 4, 8, 6e-3), n2 = fbm2(u, v, 10, 3, 5);
        return [
          ...blend2(
            [0.74, 0.71, 0.64],
            shade3(blend2(c, [0.62, 0.73, 0.74], 0.55 * id * id), 0.9 + 0.12 * n2 + 0.05 * (id - 0.5)),
            m
          ),
          m * (0.8 + 0.2 * n2)
        ];
      },
      butcher: (u, v, c) => {
        const N2 = 14, y = v * N2, r = Math.floor(y), f = y - r, a = (u * 2 + hash4(r, 5)) % 1, k = Math.floor(u * 2 + hash4(r, 5)) % 2, id = hash4(r * 3 + k, 21), e = Math.min(Math.min(f, 1 - f) * 0.057, Math.min(a, 1 - a) * 0.5), m = clamp3(e / 16e-4), g2 = fbm2(u, v, 4, 4, r % 7, 96);
        return [
          ...shade3(blend2(c, [0.72, 0.58, 0.41], 0.55 * id), (0.8 + 0.2 * id + 0.3 * (g2 - 0.5)) * (0.72 + 0.28 * m)),
          m * 0.7 + 0.3 * g2
        ];
      },
      wicker: (u, v, c) => {
        const x = u * 12, y = v * 16, i = Math.floor(x), j = Math.floor(y), o = i + j & 1, fx = x - i, fy = y - j, h = o ? Math.sin(fx * Math.PI) * Math.sqrt(Math.sin(fy * Math.PI)) : 0.45 * Math.sin(fy * Math.PI);
        return [...shade3(c, 0.4 + 0.75 * h + 0.1 * hash4(i, j)), h];
      }
    };
  };
  var SIZE = {
    scenic: 1024,
    stillLife: 512,
    rugDining: 1024,
    cabochon: 768,
    glaze: 512,
    butcher: 512,
    pinstripe: 256,
    wicker: 256
  };

  // src/render/textures/bedroom-bath.js
  var bedroom_bath_default2 = ({ noise: noise3, fbm: fbm2, courses: courses2, marble: marble2, shade: shade3, blend: blend2, smooth: smooth3, clamp: clamp3, mix: mix4, hash: hash4 }) => ({
    // обои в тихую полосу двух тонов с тонкой светлой нитью
    stripe: (u, v, c) => {
      const x = u * 2 % 1, wide = smooth3(clamp3((0.25 - Math.abs(x - 0.5)) * 60)), line = smooth3(clamp3((7e-3 - Math.abs(Math.abs(x - 0.5) - 0.3)) * 260)), n2 = fbm2(u, v, 24, 3, 3);
      return [...blend2(shade3(c, 0.96 + 0.05 * n2 + 0.055 * wide), [0.8, 0.79, 0.74], 0.3 * line), 0.5 + 0.3 * wide];
    },
    quilt: (u, v, c) => {
      const N2 = 4, a = Math.abs(Math.sin((u + v) * N2 * Math.PI)), b2 = Math.abs(Math.sin((u - v) * N2 * Math.PI)), h = Math.sqrt(Math.min(a, b2));
      return [...shade3(c, 0.86 + 0.13 * h + 0.05 * (noise3(u, v, 90, 90, 2) - 0.5)), h];
    },
    rugBedroom: (u, v) => {
      const W4 = 4.2, Hh = 3.6, x = u * W4, y = v * Hh, e = Math.min(x, W4 - x, y, Hh - y), n2 = noise3(u, v, 256, 256, 2), blue = [0.5, 0.58, 0.65], ivory = [0.84, 0.8, 0.71], grey = [0.72, 0.71, 0.67], rose = [0.72, 0.55, 0.52];
      let c = ivory;
      const cell = (k, r) => {
        const a = (x / k % 1 + 1) % 1 - 0.5, b2 = (y / k % 1 + 1) % 1 - 0.5;
        return Math.abs(a) + Math.abs(b2) < r;
      };
      if (e < 0.05) c = ivory;
      else if (e < 0.36) c = cell(0.18, 0.16) ? ivory : cell(0.18, 0.24) ? rose : blue;
      else if (e < 0.4) c = ivory;
      else if (e < 0.425) c = blue;
      else
        c = blend2(
          grey,
          ivory,
          cell(0.3, 0.13) ? 0.9 : Math.abs(((x + y) / 0.3 % 1 + 1) % 1 - 0.5) > 0.47 || Math.abs(((x - y) / 0.3 % 1 + 1) % 1 - 0.5) > 0.47 ? 0.75 : 0.15
        );
      return [...shade3(c, 0.84 + 0.26 * n2), n2];
    },
    rugRound: (u, v) => {
      const X = u - 0.5, Y = v - 0.5, r = Math.hypot(X, Y) * 2, t = Math.atan2(Y, X), n2 = noise3(u, v, 200, 200, 4), blue = [0.54, 0.62, 0.68], ivory = [0.85, 0.81, 0.73];
      const c = r > 0.94 ? ivory : r > 0.8 ? blue : r > 0.76 ? ivory : r < 0.5 + 0.07 * Math.cos(t * 16) ? blend2(blue, ivory, 0.55 + 0.25 * Math.cos(r * 50)) : [0.74, 0.73, 0.69];
      return [...shade3(c, 0.84 + 0.26 * n2), n2];
    },
    artSea: (u, v) => {
      const n2 = fbm2(u, v, 4, 5, 3, 10), hz = 0.4, s2 = Math.exp(-(((u - 0.62) / 0.22) ** 2));
      let c;
      if (v > hz) {
        const t = (v - hz) / (1 - hz), cl = smooth3(clamp3((fbm2(u, v, 3, 5, 8, 7) - 0.42) * 5));
        c = blend2(blend2([0.9, 0.83, 0.7], [0.42, 0.52, 0.62], smooth3(clamp3(t * 1.5))), [0.78, 0.76, 0.75], cl * 0.75);
        c = blend2(c, [0.98, 0.9, 0.74], 0.5 * s2 * Math.exp(-t * 5));
      } else {
        const t = (hz - v) / hz, w = noise3(u, v, 12, 150, 5);
        c = blend2([0.45, 0.55, 0.6], [0.16, 0.26, 0.33], smooth3(clamp3(t * 1.3)));
        c = shade3(c, 0.8 + 0.42 * w);
        c = blend2(c, [0.95, 0.88, 0.74], s2 * clamp3((w - 0.52) * 3) * (1 - 0.6 * t));
        if (t > 0.86 + 0.08 * n2) c = shade3([0.56, 0.5, 0.42], 0.8 + 0.4 * n2);
      }
      const sail = Math.abs(u - 0.33) < 0.018 * (1 - (v - 0.4) / 0.13) && v > 0.4 && v < 0.53;
      if (sail) c = [0.9, 0.87, 0.8];
      if (Math.abs(u - 0.333) < 0.024 && Math.abs(v - 0.396) < 8e-3) c = [0.2, 0.17, 0.16];
      return [...shade3(c, 0.92 + 0.16 * n2), 0.5];
    },
    artFern: (u, v) => {
      const n2 = fbm2(u, v, 6, 4, 6);
      let c = shade3([0.9, 0.86, 0.76], 0.95 + 0.08 * n2);
      const m = Math.min(u, 1 - u, v, 1 - v);
      if (m < 0.11) return [0.94, 0.92, 0.86, 0.5];
      if (m < 0.116) return [0.62, 0.55, 0.42, 0.5];
      const t = (v - 0.18) / 0.66, x = u - 0.5 - 0.05 * Math.sin(t * 2.6), a = Math.abs(x), L = t > 0 && t < 1 ? 0.27 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)) ** 0.7 : 0, q = t * 15 - a * 14, f = Math.abs(q - Math.floor(q) - 0.5);
      if (t > -0.06 && t < 0.99 && a < 5e-3 || a < L && f < 0.36 * Math.sqrt(1 - a / L))
        c = shade3([0.29, 0.41, 0.3], 0.75 + 0.5 * n2 + 0.3 * f);
      return [...c, 0.5];
    },
    octagon: (u, v) => {
      const N2 = 4, x = u * N2, y = v * N2, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ax = Math.min(fx, 1 - fx), ay = Math.min(fy, 1 - fy), k = 0.2, dd = ax + ay - k, dot = dd < 0, d = dot ? -dd * 0.7 : Math.min(ax, ay, dd * 0.7), m = smooth3(clamp3(d / 9e-3)), id = hash4(i + 3, j * 5 + 1);
      const c = dot ? shade3([0.15, 0.29, 0.3], 0.9 + 0.3 * fbm2(u, v, 16, 3, 2)) : shade3(marble2(u + id * 0.37, v + id * 0.61, [0.92, 0.92, 0.9], [0.6, 0.63, 0.63], 2), 0.96 + 0.05 * id);
      return [...blend2([0.62, 0.6, 0.55], c, m), m];
    },
    marbleTiles: (u, v, c) => {
      const [m, id] = courses2(u, v, 2, 4, 35e-4, 0.5), q = marble2(u + id * 0.43, v + id * 0.71, c, [0.62, 0.65, 0.66], 5);
      return [...blend2([0.66, 0.64, 0.59], shade3(q, 0.95 + 0.06 * id), m), m];
    },
    zellige: (u, v, c) => {
      const [m, id] = courses2(u, v, 8, 8, 6e-3, 0), n2 = fbm2(u, v, 14, 3, 4);
      return [
        ...blend2([0.72, 0.71, 0.66], shade3(blend2(c, [0.3, 0.52, 0.5], 0.5 * id), 0.72 + 0.4 * id + 0.3 * (n2 - 0.5)), m),
        m * (0.75 + 0.25 * n2)
      ];
    },
    terry: (u, v, c) => {
      const a = noise3(u, v, 70, 70, 1), b2 = noise3(u, v, 120, 120, 2), h = 0.6 * a + 0.4 * b2;
      return [...shade3(c, 0.8 + 0.26 * h), h];
    },
    wicker: (u, v, c) => {
      const N2 = 14, x = u * N2, y = v * N2, i = Math.floor(x), j = Math.floor(y), over = i + j & 1, h = Math.abs(Math.sin(Math.PI * (over ? y : x))) * (0.55 + 0.45 * Math.abs(Math.sin(Math.PI * (over ? x : y))));
      return [...shade3(c, 0.5 + 0.6 * h + 0.14 * (hash4(i, j) - 0.5)), h];
    }
  });
  var SIZE2 = {
    rugBedroom: 1024,
    rugRound: 512,
    artSea: 768,
    artFern: 512,
    octagon: 1024,
    marbleTiles: 768,
    stripe: 256,
    quilt: 512,
    terry: 256,
    wicker: 256
  };

  // src/render/textures/garden.js
  var garden_default3 = (H3) => ({
    /** Смальта 4 см: светлый шов, тон гуляет от кубика к кубику. */
    mosaic: (u, v, c) => {
      const [m, id] = H3.courses(u, v, 24, 24, 5e-3, 0);
      return [...H3.blend([0.8, 0.85, 0.82], H3.shade(c, 0.84 + 0.3 * id), m), m];
    },
    /** Котто 24 см с глазурованными вставками на стыках. */
    cotto: (u, v, c) => {
      const N2 = 5, [m, id, fx, fy] = H3.courses(u, v, N2, N2, 35e-4, 0), k = Math.min(fx, 1 - fx) + Math.min(fy, 1 - fy), n2 = H3.fbm(u, v, 9, 4, 2);
      if (k < 0.17) return [...H3.shade([0.2, 0.36, 0.38], 0.85 + 0.3 * n2), 0.9];
      if (k < 0.2) return [0.6, 0.52, 0.42, 0.2];
      return [...H3.blend([0.6, 0.52, 0.42], H3.shade(H3.blend(c, [0.84, 0.66, 0.48], 0.5 * id), 0.82 + 0.3 * n2), m), m];
    },
    /** Патина с бурыми потёками вдоль ската. */
    patina: (u, v, c) => {
      const s2 = H3.fbm(u, v, 9, 4, 5, 5), n2 = H3.fbm(u, v, 6, 4, 1);
      return [...H3.blend(H3.shade(c, 0.85 + 0.3 * n2), [0.42, 0.36, 0.26], 0.4 * H3.smooth(H3.clamp((s2 - 0.5) * 3))), n2];
    },
    /** Плетение: прутья через один. */
    wicker: (u, v, c) => {
      const x = u * 6, y = v * 6, i = Math.floor(x), j = Math.floor(y), a = x - i, b2 = y - j, over = i + j & 1, h = over ? Math.sin(a * Math.PI) * (0.6 + 0.4 * Math.abs(Math.sin(b2 * 3 * Math.PI))) : Math.sin(b2 * Math.PI) * (0.6 + 0.4 * Math.abs(Math.sin(a * 3 * Math.PI)));
      return [...H3.shade(c, 0.45 + 0.62 * h), h];
    },
    stripe: (u, v, c) => {
      const s2 = u * 4 % 1 < 0.5, n2 = H3.noise(u, v, 120, 120, 3);
      return [...H3.shade(s2 ? c : [0.95, 0.91, 0.83], 0.88 + 0.16 * n2), n2];
    }
  });
  var SIZE3 = { mosaic: 512, cotto: 512, wicker: 128, stripe: 128, patina: 256 };

  // src/render/textures.js
  var PERM = (() => {
    const r = seeded(20261221), p = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [p[i], p[j]] = [p[j], p[i]];
    }
    return Uint8Array.from([...p, ...p]);
  })();
  var hash2 = (i, j) => PERM[PERM[i & 255] + (j & 255)] / 255;
  var smooth2 = (t) => t * t * (3 - 2 * t);
  var mix3 = (a, b2, t) => a + (b2 - a) * t;
  var clamp2 = (x, a = 0, b2 = 1) => x < a ? a : x > b2 ? b2 : x;
  function noise2(u, v, p, q = p, s2 = 0) {
    const x = u * p, y = v * q, i = Math.floor(x), j = Math.floor(y), a = smooth2(x - i), b2 = smooth2(y - j), m = (k, n2) => (k % n2 + n2) % n2, i0 = m(i, p) + s2 * 17, i1 = m(i + 1, p) + s2 * 17, j0 = m(j, q) + s2 * 31, j1 = m(j + 1, q) + s2 * 31;
    return mix3(mix3(hash2(i0, j0), hash2(i1, j0), a), mix3(hash2(i0, j1), hash2(i1, j1), a), b2);
  }
  function fbm(u, v, p, oct = 4, s2 = 0, q = p) {
    let f = 0, a = 0.5, t = 0;
    for (let k = 0; k < oct; k++) {
      f += a * noise2(u, v, p << k, q << k, s2 + k);
      t += a;
      a *= 0.5;
    }
    return f / t;
  }
  var shade2 = (c, k) => [clamp2(c[0] * k), clamp2(c[1] * k), clamp2(c[2] * k)];
  var blend = (a, b2, t) => [mix3(a[0], b2[0], t), mix3(a[1], b2[1], t), mix3(a[2], b2[2], t)];
  var vein = (u, v, p, s2, w) => {
    const d = fbm(u, v, p, 5, s2) - 0.5;
    return Math.exp(-(d * d) / (w * w));
  };
  function marble(u, v, base3, veinC, s2) {
    const a = vein(u, v, 3, s2, 0.014) * 0.55 * smooth2(noise2(u, v, 4, 4, s2 + 9)) + vein(u, v, 5, s2 + 4, 8e-3) * 0.3;
    return blend(shade2(base3, 0.94 + 0.12 * fbm(u, v, 4, 3, s2 + 2)), veinC, clamp2(a));
  }
  function courses(u, v, cols, rows, j, shift2 = 0.5) {
    const y = v * rows, r = Math.floor(y), x = u * cols + (r & 1) * shift2, c = Math.floor(x), fx = x - c, fy = y - r, d = Math.min(Math.min(fx, 1 - fx) / cols, Math.min(fy, 1 - fy) / rows);
    return [smooth2(clamp2(d / j)), hash2((c % cols + cols) % cols + r * 13, r * 7 + 3), fx, fy];
  }
  var T12 = {
    stucco: (u, v, c) => {
      const n2 = fbm(u, v, 8, 5), g2 = fbm(u, v, 3, 3, 7);
      return [...shade2(c, 0.95 + 0.06 * n2 + 0.05 * (g2 - 0.5)), n2];
    },
    limestone: (u, v, c) => {
      const n2 = fbm(u, v, 6, 5, 2), p = noise2(u, v, 60, 60, 4) > 0.86 ? 0.93 : 1;
      return [...blend(shade2(c, (0.9 + 0.18 * n2) * p), [0.72, 0.66, 0.55], 0.16 * fbm(u, v, 3, 2, 5)), n2 * p];
    },
    ashlar: (u, v, c) => {
      const [m, id] = courses(u, v, 2, 3, 0.012), n2 = fbm(u, v, 10, 4, 3);
      return [...shade2(c, (0.82 + 0.2 * n2 + 0.12 * (id - 0.5)) * mix3(0.6, 1, m)), m * (0.75 + 0.25 * n2)];
    },
    brick: (u, v, c) => {
      const [m, id] = courses(u, v, 4, 12, 7e-3), n2 = fbm(u, v, 16, 3, 1);
      return [
        ...blend([c[0] * 1.1, c[0] * 1.02, c[0] * 0.95], shade2(c, 0.72 + 0.5 * id + 0.25 * (n2 - 0.5)), m),
        m * (0.8 + 0.2 * n2)
      ];
    },
    rooftile: (u, v, c) => {
      const cols = 5, rows = 3, y = v * rows, r = Math.floor(y), fy = y - r, x = u * cols, k = Math.floor(x), fx = x - k, id = hash2(k + 5 * r, r + 11), arc = Math.sqrt(Math.max(0, 1 - (2 * fx - 1) ** 2)), n2 = fbm(u, v, 12, 3, 2);
      const h = arc * 0.75 + 0.25 * (1 - fy);
      return [
        ...shade2(blend(c, [0.72, 0.52, 0.38], 0.5 * id), (0.55 + 0.45 * arc) * (0.75 + 0.3 * n2) * (fy > 0.93 ? 0.6 : 1)),
        h
      ];
    },
    checker: (u, v) => {
      const i = Math.floor(u * 2), j = Math.floor(v * 2), d = Math.min(Math.min(u * 2 - i, 1 - (u * 2 - i)), Math.min(v * 2 - j, 1 - (v * 2 - j))), dark = i + j & 1, m = clamp2(d / 6e-3), s2 = i * 3 + j * 5;
      const c = dark ? marble(u, v, [0.2, 0.19, 0.19], [0.66, 0.6, 0.52], s2 + 1) : marble(u, v, [0.93, 0.9, 0.85], [0.58, 0.53, 0.47], s2 + 2);
      return [...blend([0.45, 0.42, 0.38], c, m), m];
    },
    marble: (u, v, c) => [...marble(u, v, c, [0.6, 0.56, 0.5], 3), 1],
    marbleDark: (u, v, c) => [...marble(u, v, c, [0.8, 0.7, 0.55], 6), 1],
    parquet: (u, v, c) => {
      const N2 = 16, x = u * N2, y = v * N2, i = Math.floor(x), j = Math.floor(y), k = ((i - j) % 8 + 8) % 8, horiz = k < 4;
      let a, b2, id;
      if (horiz) {
        a = (k + x - i) / 4;
        b2 = y - j;
        id = hash2(((i - k) % N2 + N2) % N2, j);
      } else {
        const q = ((j - i) % 8 + 8) % 8;
        a = (q - 1 + y - j) / 4;
        b2 = x - i;
        id = hash2(((j - (q - 1)) % N2 + N2) % N2 + 40, i + 9);
      }
      const e = Math.min(Math.min(a, 1 - a) * 4, Math.min(b2, 1 - b2)), m = smooth2(clamp2(e / 0.045)), g2 = horiz ? fbm(u, v, 4, 4, 2, 64) : fbm(u, v, 64, 4, 2, 4);
      return [
        ...shade2(blend(c, [0.72, 0.5, 0.3], 0.35 * id), (0.72 + 0.36 * id + 0.35 * (g2 - 0.5)) * mix3(0.55, 1, m)),
        m * 0.8 + 0.2 * g2
      ];
    },
    boards: (u, v, c) => {
      const N2 = 10, y = u * N2, r = Math.floor(y), f = y - r, sh = hash2(r, 3), a = (v + sh) % 1, e = Math.min(Math.min(f, 1 - f), Math.min(a, 1 - a) * 12), m = smooth2(clamp2(e / 0.05)), g2 = fbm(u, v, 80, 3, r % 5, 4), id = hash2(r, 8);
      return [
        ...shade2(blend(c, [0.76, 0.58, 0.38], 0.4 * id), (0.78 + 0.25 * id + 0.35 * (g2 - 0.5)) * mix3(0.5, 1, m)),
        m * 0.8 + 0.2 * g2
      ];
    },
    tile: (u, v, c) => {
      const [m, id] = courses(u, v, 4, 4, 4e-3, 0), n2 = fbm(u, v, 8, 4, 3);
      return [...blend([0.55, 0.52, 0.47], shade2(c, 0.93 + 0.06 * id + 0.08 * (n2 - 0.5)), m), m];
    },
    wood: (u, v, c) => {
      const w = fbm(u, v, 2, 3, 4), g2 = fbm(u + 0.02 * w, v, 3, 4, 2, 48), r = 0.5 + 0.5 * Math.sin((v * 9 + w * 2.2) * 2 * Math.PI);
      return [...shade2(c, 0.72 + 0.34 * g2 + 0.22 * r), g2];
    },
    damask: (u, v, c) => {
      const f = (a, b2) => {
        a = (a % 1 + 1) % 1 - 0.5;
        b2 = (b2 % 1 + 1) % 1 - 0.5;
        const r = Math.hypot(a * 1.55, b2), t = Math.atan2(b2 + 0.08, Math.abs(a) * 1.5), p = 0.19 + 0.13 * Math.abs(Math.sin(t * 3 + 0.6)) * (0.55 + 0.6 * Math.max(0, Math.sin(t))), q = Math.abs(r - 0.43 - 0.03 * Math.cos(t * 4));
        return Math.max(
          smooth2(clamp2((p - r) * 40)) * (1 - 0.85 * smooth2(clamp2((p * 0.55 - r) * 40))),
          smooth2(clamp2((0.011 - q) * 110)) * 0.8
        );
      };
      const m = Math.max(
        f(u, v),
        f(u + 0.5, v + 0.5) * (Math.hypot((u + 0.5) % 1 - 0.5, (v + 0.5) % 1 - 0.5) < 0.36 ? 1 : 0)
      ), n2 = fbm(u, v, 32, 3, 3);
      return [...blend(shade2(c, 0.97 + 0.05 * n2), shade2(c, 1.14), m * 0.5), m];
    },
    weave: (u, v, c) => {
      const N2 = 40, a = Math.sin(u * N2 * 2 * Math.PI), b2 = Math.sin(v * N2 * 2 * Math.PI), h = 0.5 + 0.25 * (a * b2 + Math.abs(a) - Math.abs(b2)), n2 = fbm(u, v, 6, 3, 2);
      return [...shade2(c, 0.86 + 0.16 * h + 0.16 * (n2 - 0.5)), h];
    },
    runner: (u, v, c) => {
      const w = Math.abs((u * 1.5 - 0.72 + 10) % 1.5 - 0), x = u * 1.5 - 0.72, e = Math.abs(x);
      const n2 = noise2(u, v, 200, 200, 1), band = e > 0.56 && e < 0.62, line = e > 0.65 && e < 0.665;
      let q = shade2(c, 0.88 + 0.22 * n2);
      if (band || line) q = shade2([0.78, 0.6, 0.32], 0.85 + 0.2 * n2);
      return [...q, n2];
    },
    rug: (u, v) => {
      const n2 = noise2(u, v, 256, 256, 2), W4 = 4.4, H3 = 3.4, x = u * W4, y = v * H3, e = Math.min(Math.min(x, W4 - x), Math.min(y, H3 - y)), red = [0.5, 0.17, 0.14], navy = [0.13, 0.16, 0.27], sand = [0.83, 0.72, 0.52], och = [0.72, 0.5, 0.24];
      const X = Math.abs(x - W4 / 2), Y = Math.abs(y - H3 / 2);
      let c;
      const ros = (a, b2, k) => {
        a = (a / k % 1 + 1) % 1 - 0.5;
        b2 = (b2 / k % 1 + 1) % 1 - 0.5;
        const r = Math.hypot(a, b2), t = Math.atan2(b2, a);
        return r < 0.2 + 0.14 * Math.abs(Math.cos(4 * t)) ? r < 0.09 ? 2 : 1 : 0;
      };
      if (e < 0.07) c = navy;
      else if (e < 0.1) c = sand;
      else if (e < 0.44) {
        const q = ros(x, y, 0.34);
        c = q === 2 ? och : q ? sand : navy;
      } else if (e < 0.47) c = sand;
      else if (e < 0.55) c = Math.floor(x / 0.08) + Math.floor(y / 0.08) & 1 ? red : och;
      else if (e < 0.57) c = sand;
      else {
        const m = X / 1.15 + Y / 0.82 + 0.05 * Math.cos(Math.atan2(Y, X) * 16);
        if (m < 1) {
          const k = Math.floor(m * 7);
          c = [och, navy, sand, red, navy, och, sand][clamp2(k, 0, 6)];
          if (k > 1 && ros(X + 0.07, Y + 0.07, 0.14)) c = shade2(c, 1.25);
        } else {
          const q = ros(x + 0.1, y + 0.1, 0.27);
          c = q === 2 ? sand : q ? och : red;
        }
      }
      return [...shade2(c, 0.82 + 0.28 * n2), n2];
    },
    spine: (u, v, c) => {
      const b2 = v * 0.3 * 100 % 6, l = b2 > 4.6 && b2 < 5.2;
      return [...l ? [0.76, 0.6, 0.33] : shade2(c, 0.85 + 0.25 * noise2(u, v, 30, 30, 5)), 0.5];
    },
    cobalt: (u, v, c) => {
      const a = Math.sin(u * 2 * Math.PI * 6) * Math.sin(v * 2 * Math.PI * 5), l = Math.abs(a) < 0.09;
      return [...l ? [0.85, 0.78, 0.6] : shade2(c, 0.95 + 0.15 * a), 0.5];
    },
    globe: (u, v) => {
      const n2 = fbm(u, v, 4, 5, 11, 3), pole = Math.abs(v - 0.5) * 2, land = n2 - 0.06 * pole > 0.52, g2 = Math.min(Math.abs(u * 24 % 1 - 0.5), Math.abs(v * 12 % 1 - 0.5)) > 0.485, coast = Math.abs(n2 - 0.06 * pole - 0.52) < 7e-3;
      let c = land ? blend([0.74, 0.6, 0.36], [0.55, 0.52, 0.3], clamp2((n2 - 0.52) * 7)) : [0.42, 0.53, 0.5];
      if (pole > 0.86) c = [0.86, 0.82, 0.7];
      if (coast) c = [0.3, 0.22, 0.14];
      else if (g2) c = shade2(c, 0.82);
      return [...shade2(c, 0.93 + 0.12 * noise2(u, v, 60, 60, 2)), 0.5];
    },
    grass: (u, v, c) => {
      const n2 = fbm(u, v, 24, 4, 1), f = noise2(u, v, 170, 170, 3), g2 = noise2(u, v, 90, 90, 5), l = fbm(u, v, 3, 3, 6);
      return [
        ...blend(shade2(c, 0.52 + 0.34 * n2 + 0.5 * f * g2 + 0.22 * l), [0.62, 0.57, 0.33], 0.32 * g2),
        0.3 * n2 + 0.7 * f
      ];
    },
    gravel: (u, v, c) => {
      const N2 = 46;
      let d1 = 9, id = 0;
      const x = u * N2, y = v * N2, i = Math.floor(x), j = Math.floor(y);
      for (let a = -1; a <= 1; a++)
        for (let b2 = -1; b2 <= 1; b2++) {
          const p = ((i + a) % N2 + N2) % N2, q = ((j + b2) % N2 + N2) % N2, dx = i + a + 0.2 + 0.6 * hash2(p, q) - x, dy = j + b2 + 0.2 + 0.6 * hash2(p + 71, q + 13) - y, d = dx * dx + dy * dy;
          if (d < d1) {
            d1 = d;
            id = hash2(p + 9, q + 40);
          }
        }
      const h = 1 - Math.sqrt(d1);
      return [...shade2(blend(c, [0.62, 0.56, 0.48], id * 0.6), 0.6 + 0.5 * h), h];
    },
    paving: (u, v, c) => {
      const [m, id] = courses(u, v, 3, 4, 7e-3), n2 = fbm(u, v, 9, 5, 4);
      return [...shade2(c, (0.84 + 0.16 * id + 0.22 * (n2 - 0.5)) * mix3(0.55, 1, m)), m * (0.85 + 0.15 * n2)];
    },
    bark: (u, v, c) => {
      const n2 = fbm(u, v, 14, 4, 2, 4);
      return [...shade2(c, 0.5 + 0.95 * n2), n2];
    },
    hedge: (u, v, c) => {
      const a = noise2(u, v, 26, 26, 1), b2 = noise2(u, v, 57, 57, 2), h = Math.max(a, b2 * 0.95);
      return [...shade2(blend(c, [0.5, 0.58, 0.25], 0.4 * b2), 0.35 + 0.9 * h), h];
    }
  };
  var H2 = { noise: noise2, fbm, courses, marble, shade: shade2, blend, smooth: smooth2, clamp: clamp2, mix: mix3, hash: hash2 };
  Object.assign(T12, dining_kitchen_default2(H2), bedroom_bath_default2(H2), garden_default3(H2));
  function landscape(ctx2, W4, H3, dusk) {
    const r = seeded(dusk ? 91 : 17), sky = ctx2.createLinearGradient(0, 0, 0, H3 * 0.62);
    (dusk ? ["#33415f", "#8c6a72", "#e2a35e"] : ["#7fa3bd", "#c4d0c8", "#efdcae"]).forEach(
      (c, i) => sky.addColorStop(i / 2, c)
    );
    ctx2.fillStyle = sky;
    ctx2.fillRect(0, 0, W4, H3);
    ctx2.globalAlpha = 0.9;
    ctx2.fillStyle = dusk ? "#f6d28a" : "#fbf0cd";
    ctx2.beginPath();
    ctx2.arc(W4 * (dusk ? 0.68 : 0.27), H3 * (dusk ? 0.5 : 0.24), H3 * 0.05, 0, 7);
    ctx2.fill();
    ctx2.globalAlpha = 1;
    const pal = dusk ? ["#75606f", "#5a5162", "#474a4c", "#343c33", "#232a20"] : ["#9fb0a6", "#8a9f7e", "#79894f", "#6d7434", "#4d5426"];
    pal.forEach((c, k) => {
      const y0 = H3 * (0.5 + 0.1 * k), a = r() * 6, f = 1.2 + k * 0.5;
      ctx2.fillStyle = c;
      ctx2.beginPath();
      ctx2.moveTo(0, H3);
      const Y = (x) => y0 + H3 * 0.055 * (Math.sin(x / W4 * f * 5 + a) + 0.5 * Math.sin(x / W4 * f * 11 + a * 2));
      for (let x = 0; x <= W4; x += 4) ctx2.lineTo(x, Y(x));
      ctx2.lineTo(W4, H3);
      ctx2.fill();
      if (k > 0)
        for (let i = 0; i < 3 + k * 2; i++) {
          const x = r() * W4, h = H3 * (0.035 + 0.045 * k) * (0.7 + 0.6 * r()), w = h * 0.17;
          ctx2.fillStyle = dusk ? "#1d2420" : ["#4c5c3c", "#3f5130", "#354526", "#2a381c", "#22301a"][k];
          ctx2.beginPath();
          ctx2.ellipse(x, Y(x) - h * 0.45, w, h * 0.55, 0, 0, 7);
          ctx2.fill();
        }
    });
    for (let i = 0; i < 2600; i++) {
      const x = r() * W4, y = r() * H3, d = ctx2.getImageData ? 0 : 0;
      ctx2.globalAlpha = 0.05;
      ctx2.fillStyle = r() < 0.5 ? "#fff3d0" : "#2a2018";
      ctx2.fillRect(x, y, 3 + r() * 14, 1 + r() * 2.4);
    }
    ctx2.globalAlpha = 1;
  }
  function leafCard(ctx2, S5) {
    ctx2.clearRect(0, 0, S5, S5);
    const r = seeded(5);
    for (let i = 0; i < 46; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * S5 * 0.38, x = S5 / 2 + Math.cos(a) * d, y = S5 / 2 + Math.sin(a) * d, k = 0.7 + r() * 0.5, t = 150 + r() * 80;
      ctx2.save();
      ctx2.translate(x, y);
      ctx2.rotate(r() * 6.283);
      ctx2.fillStyle = `rgb(${t * k | 0},${(t + 12) * k | 0},${t * 0.82 * k | 0})`;
      ctx2.beginPath();
      ctx2.ellipse(0, 0, S5 * 0.085, S5 * 0.036, 0, 0, 7);
      ctx2.fill();
      ctx2.restore();
    }
  }
  var SIZE4 = {
    ...SIZE,
    ...SIZE2,
    ...SIZE3,
    parquet: 1024,
    checker: 1024,
    rug: 1024,
    rooftile: 512,
    runner: 512,
    damask: 512,
    gravel: 512,
    grass: 512,
    ashlar: 512,
    paving: 512,
    brick: 512,
    marble: 512,
    marbleDark: 512,
    hedge: 256,
    weave: 256,
    spine: 128,
    cobalt: 256,
    globe: 512,
    bark: 256
  };
  function paint(name, color, scale = 1) {
    if (name === "painting" || name === "paintingB") {
      const c = document.createElement("canvas");
      c.width = 768;
      c.height = 540;
      landscape(c.getContext("2d"), 768, 540, name === "paintingB");
      return { canvas: c };
    }
    const art = {
      paintingC: ruins,
      paintingD: harbour,
      paintingE: easelFoyer,
      paintingTapA: (c) => millefleurs(c, false),
      paintingTapB: (c) => millefleurs(c, true),
      spines,
      folio: (c) => folio(c, 0),
      typeKeys,
      estateMap,
      portrait0: (c) => portrait(c, 0),
      portrait1: (c) => portrait(c, 1),
      portrait2: (c) => portrait(c, 2),
      portrait3: (c) => portrait(c, 3),
      portrait4: (c) => portrait(c, 4),
      ...Object.fromEntries(Array.from({ length: 8 }, (_, k) => ["chalkV" + k, (c) => visitorChalk(c, k)])),
      chalk0: (c) => chalk(c, 0),
      chalk1: (c) => chalk(c, 1),
      chalk2: (c) => chalk(c, 2),
      chalk3: (c) => chalk(c, 3),
      chalk4: (c) => chalk(c, 4),
      void: voidSky
    }[name];
    if (art) return { canvas: art(document.createElement("canvas")) };
    if (name === "leaf") {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      leafCard(c.getContext("2d"), 128);
      return { canvas: c, cut: true };
    }
    const f = T12[name], S5 = Math.max(64, (SIZE4[name] || 384) * scale | 0), rgb2 = [16, 8, 0].map((s2) => (color >> s2 & 255) / 255), out2 = new Uint8Array(S5 * S5 * 4), h = new Uint8Array(S5 * S5 * 4);
    for (let j = 0, k = 0; j < S5; j++)
      for (let i = 0; i < S5; i++, k += 4) {
        const p = f(i / S5, j / S5, rgb2);
        out2[k] = p[0] * 255;
        out2[k + 1] = p[1] * 255;
        out2[k + 2] = p[2] * 255;
        out2[k + 3] = 255;
        h[k] = h[k + 1] = h[k + 2] = clamp2(p[3]) * 255;
        h[k + 3] = 255;
      }
    return { data: out2, height: h, S: S5 };
  }

  // src/render/shaders.js
  var import_three = __toESM(require_three(), 1);
  var COMMON = (
    /* glsl */
    `
uniform float uTone; uniform float uExposure; uniform vec3 uFog; uniform float uFogDensity;
float vh2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(vh2(i), vh2(i + vec2(1, 0)), f.x), mix(vh2(i + vec2(0, 1)), vh2(i + vec2(1, 1)), f.x), f.y); }
vec3 villaTone(vec3 c) { c *= uExposure; const mat3 A = mat3(0.59719, 0.076, 0.0284, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777), B = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  c = A * c; c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081); return clamp(B * c, 0.0, 1.0); }
vec3 villaOut(vec3 c) { if (uTone < 0.5) return c; c = villaTone(c); return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 villaFog(vec3 c, float d) { return mix(c, uFog, 1.0 - exp(-d * d * uFogDensity * uFogDensity)); }
`
  );
  var LIGHTS_BEGIN = import_three.ShaderChunk.lights_fragment_begin.replace(
    "getPointDirectLightIrradiance( pointLight, geometry, directLight );",
    "getPointDirectLightIrradiance( pointLight, geometry, directLight ); directLight.color *= uFireK;"
  );
  function patch(material, U, opt) {
    material.onBeforeCompile = (s2) => {
      Object.assign(s2.uniforms, U);
      s2.vertexShader = s2.vertexShader.replace(
        "#include <common>",
        `#include <common>
      attribute vec4 aLight; attribute vec4 aSun; attribute vec4 aLamp; attribute vec4 aLamp2; attribute vec4 aGroup; attribute vec4 aGroup2; uniform vec4 uSunW; uniform float uSunW5; uniform float uGroup[24]; varying vec4 vBake; varying vec3 vWorldP; uniform vec3 uRange; uniform vec4 uFlat; uniform float uFlatG; uniform float uTime, uWind;
      ${opt.dust ? "varying float vDustUp;" : ""}
      float villaLamp() { vec4 a = aLamp * aLamp, b = aLamp2 * aLamp2; return a.x * uGroup[int(aGroup.x + 0.5)] + a.y * uGroup[int(aGroup.y + 0.5)] + a.z * uGroup[int(aGroup.z + 0.5)] + a.w * uGroup[int(aGroup.w + 0.5)] + b.x * uGroup[int(aGroup2.x + 0.5)] + b.y * uGroup[int(aGroup2.y + 0.5)] + b.z * uGroup[int(aGroup2.z + 0.5)] + b.w * uGroup[int(aGroup2.w + 0.5)]; }`
      ).replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
      vWorldP = (modelMatrix * vec4(transformed, 1.0)).xyz;
      vBake = uFlat.w > 0.5 ? vec4(uFlat.xy, uFlat.z * uGroup[int(uFlatG + 0.5)], 0.0) : vec4(aLight.x * aLight.x * uRange.x, (dot(aSun * aSun, uSunW) + aLight.z * aLight.z * uSunW5) * uRange.y, villaLamp() * uRange.z, (aLight.y * 255.0 - 128.0) / 64.0);${opt.dust ? "\n      vDustUp = normal.y;" : ""}`
      );
      let f = s2.fragmentShader.replace(
        "#include <common>",
        `#include <common>
      ${COMMON}
      varying vec4 vBake; varying vec3 vWorldP; uniform vec3 uBounceC, uSky, uLampTint, uCutN, uBoxMin, uBoxMax, uEnvPos; uniform float uOutK, uLamp, uGlow, uCut, uTime, uEnvK, uBoxOn, uFireK, uRain, uWet, uSnow, uFrost, uLeaf, uAutumn, uSpring, uBloom, uIce;
      ${opt.pane ? "uniform sampler2D uFrostTex;" : ""}
      ${opt.mirror ? "uniform samplerCube uCube;" : ""}
      vec3 villaBox(vec3 d) { if (uBoxOn < 0.5) return d; vec3 a = (uBoxMax - vWorldP) / d, b = (uBoxMin - vWorldP) / d, m = max(a, b); float t = max(min(min(m.x, m.y), m.z), 0.0); return vWorldP + d * t - uEnvPos; }`
      ).replace("#include <clipping_planes_fragment>", "if (dot(vWorldP, uCutN) > uCut) discard;").replace(
        "#include <lights_fragment_begin>",
        `${LIGHTS_BEGIN}
      float bw = exp2(vBake.w * 0.28); vec3 btint = vec3(bw, 1.0, 1.0 / bw); btint /= dot(btint, vec3(0.2126, 0.7152, 0.0722));
      vec3 bakeE = btint * (uSky * vBake.x + uBounceC * vBake.y) + uLampTint * vBake.z;
      irradiance += bakeE * PI;`
      ).replace(
        "#include <lights_fragment_maps>",
        `
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
      { vec3 rv = reflect(-geometry.viewDir, geometry.normal); rv = inverseTransformDirection(normalize(mix(rv, geometry.normal, material.specularRoughness * material.specularRoughness)), viewMatrix); rv = villaBox(rv);
        ${opt.mirror ? "radiance += textureCube(uCube, rv).rgb;" : `float occ = clamp(dot(bakeE, vec3(0.333)) * 3.2 + 0.25, 0.0, 1.0); radiance += textureCubeUV(envMap, normalize(rv), material.specularRoughness).rgb * uEnvK * ${opt.outdoor ? "1.0" : "mix(1.0, occ, 0.7)"};`} }
      #endif`
      ).replace(
        "#include <tonemapping_fragment>",
        opt.outdoor ? "gl_FragColor.rgb = villaFog(gl_FragColor.rgb, length(vViewPosition)) * uOutK;" : ""
      ).replace("#include <encodings_fragment>", "gl_FragColor.rgb = villaOut(gl_FragColor.rgb);");
      if (opt.dust) {
        f = f.replace("#include <common>", "#include <common>\nvarying float vDustUp;").replace(
          "#include <color_fragment>",
          `#include <color_fragment>
      { float g = vh2(floor(vWorldP.xz * 260.0) + floor(vWorldP.y * 260.0) * 3.1), k = 0.35 + 0.5 * smoothstep(-0.3, 0.9, vDustUp) + 0.15 * g, l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(l), vec3(0.6, 0.58, 0.54), 0.55) * (0.85 + 0.3 * g), k * 0.8); }`
        ).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n      roughnessFactor = 1.0;").replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n      metalnessFactor *= 0.2;");
      }
      if (opt.glow)
        f = f.replace(
          "#include <emissivemap_fragment>",
          `totalEmissiveRadiance *= ${opt.glow === "fire" ? "(0.75 + 0.25 * sin(uTime * 7.0 + vWorldP.x * 90.0) * sin(uTime * 4.3 + vWorldP.z * 70.0))" : "uGlow"};`
        );
      if (opt.sheen)
        f = f.replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
      diffuseColor.rgb *= 1.0 + ${opt.sheen.toFixed(2)} * 3.0 * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);`
        );
      if (opt.water)
        f = f.replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
      { vec2 p = vWorldP.xz * 7.0; float t = uTime; vec2 g = vec2(sin(p.x * 1.3 + p.y * 0.7 + t * 1.7) + 0.7 * sin(p.x * 2.9 - p.y * 2.1 - t * 2.3) + 0.5 * sin(p.y * 5.1 + p.x * 3.7 + t * 3.1), cos(p.y * 1.5 - p.x * 0.6 + t * 1.9) + 0.7 * sin(p.y * 3.1 + p.x * 1.9 - t * 2.1)); vec3 wn = normalize(vec3(g.x * 0.045 * (1.0 - uIce) * (1.0 + 1.5 * uRain), 1.0, g.y * 0.045 * (1.0 - uIce) * (1.0 + 1.5 * uRain))); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }`
        );
      if (opt.sway)
        s2.vertexShader = s2.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
      { float hgt = clamp((position.y + 0.7) / 7.0, 0.0, 1.0); vec3 w = vec3(sin(uTime * 1.9 + position.x * 0.8 + position.z * 0.3) + 0.5 * sin(uTime * 3.7 + position.z * 1.7), 0.15 * sin(uTime * 2.3 + position.x), cos(uTime * 1.4 + position.x * 0.5) + 0.4 * sin(uTime * 4.1 + position.y)); transformed += w * hgt * (0.012 + 0.085 * uWind * uWind); }`
        );
      if (opt.cloth)
        s2.vertexShader = s2.vertexShader.replace("#include <common>", "#include <common>\n uniform float uDraft, uFloorY;").replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
      { float k = clamp((uFloorY + 2.95 - position.y) / 2.95, 0.0, 1.0); transformed.xz += vec2(sin(uTime * 2.1 + position.x * 3.0 + position.z * 2.0 + position.y * 1.3), cos(uTime * 1.7 + position.z * 3.0 + position.y)) * 0.045 * uDraft * k * k; }`
        );
      if (opt.decid)
        f = f.replace(
          "#include <alphatest_fragment>",
          `#include <alphatest_fragment>
      { float h = vh2(floor(vWorldP.xz * 3.0) + floor(vWorldP.y * 3.0) * 7.13); if (h > uLeaf) discard;
        float k = vh2(floor(vWorldP.xz * 1.3) + 3.1), lum = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); vec3 au = mix(mix(vec3(0.95, 0.62, 0.12), vec3(0.85, 0.3, 0.08), k), vec3(0.55, 0.42, 0.16), step(0.8, k)) * lum * 2.6;
        diffuseColor.rgb = mix(diffuseColor.rgb, au, uAutumn * smoothstep(0.0, 0.6, uAutumn * 1.3 - h * 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.15, 1.25, 0.75), uSpring); }`
        );
      if (opt.bloom)
        f = f.replace(
          "#include <alphatest_fragment>",
          `#include <alphatest_fragment>
      if (vh2(floor(vWorldP.xz * 6.0) + floor(vWorldP.y * 6.0) * 3.7) > uBloom) discard;`
        );
      if (opt.outdoor && !opt.pane && !opt.water)
        f = f.replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
      { float up = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)); bool cover = abs(vWorldP.x) < 4.4 && vWorldP.z > 8.8 && vWorldP.z < 12.7 && vWorldP.y < 6.5;
        if (!cover) { float wet = uWet * smoothstep(0.3, 0.9, up); diffuseColor.rgb *= 1.0 - 0.42 * wet; roughnessFactor = mix(roughnessFactor, 0.14, wet * 0.85);
          float n = vn2(vWorldP.xz * 1.7 + vWorldP.y) * 0.6 + vn2(vWorldP.xz * 7.0) * 0.4, sn = uSnow * smoothstep(0.2, 0.65, up) * smoothstep(0.3, 0.5, n + uSnow * 0.42);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.92, 0.96), sn); roughnessFactor = mix(roughnessFactor, 0.85, sn); } }`
        );
      if (opt.pane)
        f = f.replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
      { vec2 cell = fract(vUv), id = floor(vUv); float edge = min(min(cell.x, 1.0 - cell.x), min(cell.y, 1.0 - cell.y)) * 2.0, fr = 0.0;
        if (uFrost > 0.0) { vec2 fq = vUv * vec2(0.71, 0.53) + vec2(vWorldP.x + vWorldP.z, vWorldP.y) * 0.42 + id * 0.37; vec4 ft = texture2D(uFrostTex, fq); float v = step(0.5, vh2(id + floor(vWorldP.xz * 0.5))); float dens = mix(ft.r, ft.b, v), age = mix(ft.g, ft.a, v);
          float reach = uFrost * 1.05 - edge * 0.95 - cell.y * 0.28; fr = max(dens * smoothstep(0.0, 0.06, reach - age), 0.55 * smoothstep(-0.05, 0.25, reach - 0.25) * (0.7 + 0.3 * vn2(vUv * 9.0))); }
        vec2 p = vec2(vWorldP.x + vWorldP.z, vWorldP.y); float d = 0.0;
        if (uRain > 0.0) { const vec2 e = vec2(0.004, 0.0); float h0 = villaDrop(p, uTime), hx = villaDrop(p + e, uTime) - h0, hy = villaDrop(p + e.yx, uTime) - h0; d = h0 * uRain;
          vec3 wn = inverseTransformDirection(normal, viewMatrix), ua = abs(wn.x) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0); wn = normalize(wn - (ua * hx + vec3(0.0, 1.0, 0.0) * hy) * 60.0 * uRain); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }
        diffuseColor.a = mix(diffuseColor.a, 0.2, d); diffuseColor.rgb *= 1.0 - 0.35 * d; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.95, 1.0), fr); diffuseColor.a = mix(diffuseColor.a, 0.82, fr); roughnessFactor = mix(roughnessFactor, 0.75, fr); }`
        ).replace(
          "vec3 villaBox(vec3 d)",
          `float villaDrop(vec2 p, float t) { vec2 g = p * vec2(9.0, 3.2), i = floor(g), f = fract(g) - 0.5; float h = vh2(i), y = fract(h * 13.7 - t * (0.12 + h * 0.2)); vec2 c = vec2((h - 0.5) * 0.5, 0.5 - y), q = (f - c) * vec2(1.0, 0.5);
        float drop = smoothstep(0.16, 0.05, length(q)), dy = f.y - c.y, trail = smoothstep(0.05, 0.0, abs(f.x - c.x - 0.03 * sin(dy * 9.0))) * smoothstep(0.0, 0.03, dy) * (1.0 - smoothstep(0.0, 0.6, dy)) * 0.45;
        vec2 g2 = p * 24.0, i2 = floor(g2), f2 = fract(g2) - 0.5; float st = step(0.6, vh2(i2 + 17.0)) * smoothstep(0.3, 0.1, length(f2 - (vec2(vh2(i2), vh2(i2 + 3.0)) - 0.5) * 0.5)) * 0.8; return max(drop, max(trail, st)); }
      vec3 villaBox(vec3 d)`
        );
      if (opt.water)
        f = f.replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
      { if (uRain > 0.0 && uIce < 0.5) { vec2 g = vWorldP.xz * 3.0, i = floor(g), q = fract(g) - 0.5 - (vec2(vh2(i + 5.0), vh2(i + 9.0)) - 0.5) * 0.4; float ph = fract(uTime * 0.8 + vh2(i)), r = length(q); diffuseColor.rgb += vec3(0.25) * uRain * smoothstep(0.03, 0.0, abs(r - ph * 0.45)) * (1.0 - ph); }
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.8, 0.84) + 0.08 * vn2(vWorldP.xz * 5.0), uIce); diffuseColor.a = mix(diffuseColor.a, 0.97, uIce);
        float sn = uSnow * uIce * smoothstep(0.35, 0.6, vn2(vWorldP.xz * 2.3) * 0.7 + 0.3 * uSnow); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.92, 0.96), sn); }`
        );
      s2.fragmentShader = f;
    };
    const key = JSON.stringify(opt);
    material.customProgramCacheKey = () => key;
    return material;
  }
  var SKY_VERT = "varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }";
  var SKY_FRAG = `${COMMON}
varying vec3 vD; uniform vec3 uZenith, uHorizon, uSunDir, uSunCol, uMoonDir; uniform float uStars, uSunOn, uScope, uCloud, uTime, uFlash;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
void main() { vec3 d = normalize(vD); float y = max(d.y, 0.0), k = pow(1.0 - y, 4.0); vec3 c = mix(uZenith, uHorizon, k);
  float s = max(dot(d, uSunDir), 0.0); c += uSunCol * uSunOn * (1.0 - uCloud) * (0.035 * pow(s, 6.0) + 0.12 * pow(s, 60.0) + 6.0 * smoothstep(0.99985, 0.99995, s));
  if (d.y > 0.02) { vec2 q = d.xz / (d.y + 0.16) * 1.4; float f = smoothstep(0.52 - 0.5 * uCloud, 0.86 - 0.36 * uCloud, fb(q + vec2(3.0, 1.0) + vec2(uTime * 0.004, 0.0))); vec3 cl = mix(uHorizon * 1.05, vec3(dot(uHorizon, vec3(0.4))) * 1.4, 0.3) ; c = mix(c, cl * (1.0 - 0.45 * uCloud), f * (0.55 + 0.4 * uCloud) * smoothstep(0.02, 0.2, d.y)); }
  if (uStars > 0.0 && d.y > 0.0) { vec2 g = vec2(atan(d.x, d.z) * 70.0, asin(d.y) * 110.0), i = floor(g); float r = h2(i); if (r > 0.965) { vec2 o = fract(g) - 0.5; c += uStars * (r - 0.965) * 26.0 * exp(-dot(o, o) * 90.0) * smoothstep(0.0, 0.25, d.y); } }
  if (uStars > 0.0 && d.y > 0.0) {
    if (uScope > 0.5) { vec2 g = vec2(atan(d.x, d.z), asin(d.y)) * 420.0, i = floor(g); float r = h2(i + 3.0); if (r > 0.93) { vec2 o = fract(g) - 0.5 - 0.3 * (vec2(h2(i + 9.0), h2(i + 17.0)) - 0.5); c += uStars * (r - 0.93) * 6.0 * mix(vec3(0.75, 0.85, 1.2), vec3(1.2, 1.0, 0.75), h2(i + 5.0)) * exp(-dot(o, o) * 160.0); } }
    // луна: шар с терминатором, моря и кратеры
    vec3 m = normalize(uMoonDir), t = normalize(cross(vec3(0.0, 1.0, 0.0), m)), b = cross(m, t); vec3 sl = vec3(dot(t, uSunDir), dot(b, uSunDir), -dot(m, uSunDir)); float md = dot(d, m); vec2 p = vec2(dot(d, t), dot(d, b)) / 0.0085; float rr = dot(p, p);
    if (md > 0.0) { c += uStars * vec3(0.5, 0.52, 0.5) * 0.10 * (0.5 - 0.5 * dot(m, uSunDir)) * exp(-max(0.0, sqrt(rr) - 1.0) * 0.55);
      if (rr < 1.0) { vec3 n = vec3(p, sqrt(1.0 - rr)); float lit = max(0.0, dot(n, normalize(sl))); vec2 q = n.xy / (0.6 + n.z); float sea = smoothstep(0.46, 0.62, fb(q * 2.1 + 4.0)), k = 1.0; for (int a = 0; a < 3; a++) { float s = a == 0 ? 5.0 : a == 1 ? 11.0 : 23.0; vec2 g = q * s + 3.7, i = floor(g), f = fract(g) - 0.5 - 0.25 * (vec2(h2(i), h2(i + 7.0)) - 0.5); float e = length(f) / (0.16 + 0.2 * h2(i + 13.0)); k += (h2(i + 29.0) > 0.45 ? 1.0 : 0.0) * (0.22 * exp(-(e - 1.0) * (e - 1.0) * 26.0) - 0.2 * smoothstep(1.0, 0.5, e) + 0.25 * smoothstep(1.0, 0.7, e) * dot(normalize(f + 1e-4), vec2(-0.9, -0.2))); } c = mix(c, uStars * vec3(1.05, 1.0, 0.9) * (0.62 - 0.27 * sea) * k * pow(lit, 0.75) * 1.5 + c * 0.85, smoothstep(1.0, 0.97, rr)); } }
    // Сатурн с кольцом: без телескопа — жёлтая звезда
    vec3 sm = normalize(vec3(-0.12, 0.40, 0.91)), st = normalize(cross(vec3(0.0, 1.0, 0.0), sm)), sb = cross(sm, st); vec2 w = vec2(dot(d, st), dot(d, sb)) / 0.0020; if (dot(d, sm) > 0.0) { if (uScope < 0.5) c += uStars * vec3(1.0, 0.85, 0.55) * exp(-dot(w, w) * 1.6) * 0.9; else { w = mat2(0.94, 0.34, -0.34, 0.94) * w; float ring = length(vec2(w.x, w.y / 0.32)), band = smoothstep(1.32, 1.4, ring) * smoothstep(2.3, 2.22, ring) * (1.0 - 0.8 * smoothstep(0.05, 0.02, abs(ring - 1.95))), ball = smoothstep(1.0, 0.94, length(w * vec2(1.0, 1.08))); vec3 col = vec3(1.0, 0.84, 0.56) * (0.55 + 0.45 * sqrt(max(0.0, 1.0 - dot(w, w)))) * (0.92 + 0.08 * sin(w.y * 17.0)); c = mix(c, uStars * 0.62 * vec3(0.95, 0.85, 0.66), band * (w.y < 0.0 ? 1.0 : 1.0 - ball)); c = mix(c, uStars * 0.78 * col, ball * (w.y < 0.0 ? 1.0 - band : 1.0)); } }
    // Юпитер на градус южнее Сатурна — великое соединение 14 сентября 1921 года, только ночью, как его запомнил строитель
    vec3 jm = normalize(sm - sb * 0.0181), jt = normalize(cross(vec3(0.0, 1.0, 0.0), jm)), jb = cross(jm, jt); vec2 jw = vec2(dot(d, jt), dot(d, jb)) / 0.0020; if (dot(d, jm) > 0.0) { if (uScope < 0.5) c += uStars * vec3(1.0, 0.95, 0.86) * exp(-dot(jw, jw) * 1.3) * 1.4; else { jw /= 2.1; float r2 = dot(jw, jw); if (r2 < 1.0) { float band = 0.5 + 0.5 * sin(jw.y * 9.0 + 0.8 * sin(jw.x * 3.0)), limb = sqrt(1.0 - r2); vec3 col = mix(vec3(0.82, 0.68, 0.52), vec3(0.98, 0.94, 0.86), band) * (0.45 + 0.55 * limb); col = mix(col, vec3(0.78, 0.45, 0.32), smoothstep(0.05, 0.0, length(jw - vec2(0.35, -0.38))) * 0.8); c = mix(c, uStars * 0.85 * col, smoothstep(1.0, 0.96, r2)); }
      for (int q = 0; q < 4; q++) { float fq = float(q), xo = (fq < 2.0 ? -1.0 : 1.0) * (1.7 + fq * 1.3); vec2 mo = jw - vec2(xo, 0.02 * fq); c += uStars * vec3(0.95, 0.92, 0.85) * exp(-dot(mo, mo) * 90.0) * 0.8; } } }
  }
  c += uFlash * vec3(0.8, 0.85, 1.0) * (0.6 + 0.4 * d.y); gl_FragColor = vec4(villaOut(c), 1.0); }`;
  var FIRE_VERT = "varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
  var FIRE_FRAG = `${COMMON}
varying vec2 vU; uniform float uTime, uSeed, uPower;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() { float t = uTime * 1.5 + uSeed * 9.0; vec2 p = vec2((vU.x - 0.5) * 2.0, vU.y); float n = n2(vec2(p.x * 3.0 + uSeed * 5.0, p.y * 2.6 - t * 1.7)) * 0.65 + n2(vec2(p.x * 7.0, p.y * 6.0 - t * 3.1)) * 0.35;
  float w = 0.82 * pow(1.0 - p.y, 0.7) * (0.55 + 0.75 * n2(vec2(p.x * 2.4 + uSeed * 3.0, t * 0.8))); float a = smoothstep(0.0, 0.5, w - abs(p.x) - p.y * 0.32 + (n - 0.5) * 0.75) * smoothstep(0.0, 0.08, p.y);
  vec3 c = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.72, 0.28), smoothstep(0.25, 0.95, a)) * a * uPower * 1.6; gl_FragColor = vec4(uTone > 0.5 ? villaOut(c) : c, 1.0); }`;
  var JET_VERT = "varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
  var JET_FRAG = `${COMMON}
varying vec2 vU; uniform float uTime; uniform vec3 uJet; float h1(float x) { return fract(sin(x * 91.7) * 4375.5); }
void main() { float q = vU.x * 34.0 - uTime * 15.0, i = floor(q), f = fract(q), n = mix(h1(i), h1(i + 1.0), f * f * (3.0 - 2.0 * f)), e = 1.0 - abs(vU.y * 2.0 - 1.0); float a = (0.25 + 0.6 * n) * smoothstep(0.0, 0.5, e) * (1.0 - 0.5 * vU.x); gl_FragColor = vec4(villaOut(uJet), a * 0.7); }`;

  // src/render/engine.js
  var V3 = (a) => new THREE4.Vector3(...a);
  var C3 = (a) => new THREE4.Color(...a);
  function undelta(b2, n2) {
    const k = b2.length / n2;
    for (let j = 0; j < k; j++) {
      let v = 0;
      for (let i = j * n2; i < (j + 1) * n2; i++) b2[i] = v = v + b2[i] & 255;
    }
  }
  var YARD = LAMPS.filter((l) => l.group && (Math.abs(l.pos[0]) > DIM.halfX || Math.abs(l.pos[2]) > DIM.halfZ));
  function lampAt(x, y, z) {
    const s2 = /* @__PURE__ */ new Map();
    for (const l of YARD) {
      const d = (x - l.pos[0]) ** 2 + (y - l.pos[1]) ** 2 + (z - l.pos[2]) ** 2;
      if (d < 90) s2.set(l.group, (s2.get(l.group) || 0) + 0.45 * l.power / (d + 0.4));
    }
    return [...s2].sort((a, b2) => b2[1] - a[1]).slice(0, 2).map(([g2, v]) => [groupOf(g2), Math.min(255, 255 * Math.sqrt(v / RANGE.lamp))]);
  }
  var CLOTH = /* @__PURE__ */ new Set(["curtain", "clothC", "clothD", "bedSilk"]);
  var DECID = /* @__PURE__ */ new Set(["leaf", "leafRose"]);
  var BLOOM = (id) => /^(bloom|petal)/.test(id);
  var OUT = /* @__PURE__ */ new Set([
    "court",
    "portico",
    "terrace",
    "garden",
    "side",
    "facade",
    "roof",
    "balcony-front",
    "balcony-garden"
  ]);
  var ENV_AT = {
    out: [3, 2.2, 19],
    foyer: [2.75, 1.6, 3.4],
    landing: [0.6, 5.3, -4.9],
    living: [-6, 1.6, 4.6],
    bedroom: [-7, 5.2, 6],
    bath: [6.6, 5.2, -5.6],
    attic: [0.6, 8.9, 0.4],
    study: [8.3, 5.3, 6.4]
  };
  var QUALITY = {
    high: { shadow: 4096, dpr: 2, env: 256, tex: 1, bump: true, aniso: 8 },
    eco: { shadow: 2048, dpr: 1, env: 128, tex: 0.5, bump: false, aniso: 2 }
  };
  var Engine = class {
    constructor(canvas, quality2) {
      this.q = QUALITY[quality2];
      this.quality = quality2;
      const r = this.renderer = new THREE4.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: "high-performance"
      });
      r.toneMapping = THREE4.NoToneMapping;
      r.outputEncoding = THREE4.LinearEncoding;
      r.shadowMap.enabled = true;
      r.shadowMap.type = THREE4.PCFSoftShadowMap;
      r.shadowMap.autoUpdate = false;
      r.setClearColor(2761244, 1);
      this.dpr = Math.min(window.devicePixelRatio || 1, this.q.dpr);
      this.scene = new THREE4.Scene();
      this.cam = new THREE4.PerspectiveCamera(52, 1, 0.08, 700);
      this.cam.rotation.order = "YXZ";
      this.top = new THREE4.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
      this.G = {
        uTone: { value: 1 },
        uExposure: { value: 1 },
        uOutK: { value: 1 },
        uFog: { value: new THREE4.Color() },
        uFogDensity: { value: 45e-4 },
        uRange: { value: new THREE4.Vector3(RANGE.sky, RANGE.sun, RANGE.lamp) },
        uSky: { value: new THREE4.Vector3(1, 1, 1) },
        uBounceC: { value: new THREE4.Vector3(1, 1, 1) },
        uSunW: { value: new THREE4.Vector4() },
        uSunW5: { value: 0 },
        uGroup: { value: new Float32Array(24) },
        uLamp: { value: 0 },
        uRain: { value: 0 },
        uWet: { value: 0 },
        uSnow: { value: 0 },
        uWind: { value: 0.15 },
        uFrost: { value: 0 },
        uLeaf: { value: 1 },
        uAutumn: { value: 0 },
        uSpring: { value: 0 },
        uBloom: { value: 1 },
        uIce: { value: 0 },
        uLampTint: { value: V3(LAMP_TINT) },
        uCut: { value: 1e9 },
        uCutN: { value: new THREE4.Vector3(0, 1, 0) },
        uTime: { value: 0 },
        uEnvK: { value: 1 }
      };
      this.envs = /* @__PURE__ */ new Map();
      this.byEnv = /* @__PURE__ */ new Map();
      this.tex = /* @__PURE__ */ new Map();
      this.doors = 0;
      this.doorGoal = 0;
      this.hour = HOURS.day;
      this.day = EQ;
      this.phase = moonPhase(/* @__PURE__ */ new Date());
      this.air = atmosphere(this.hour);
      this.lampOn = new Float32Array(GROUPS.length).fill(1);
      this.lampLvl = new Float32Array(GROUPS.length).fill(1);
      this.glowU = GROUPS.map(() => ({ value: 1 }));
      this.flicker = /* @__PURE__ */ new Set([groupOf("terrace-candle")]);
      for (const g2 of this.flicker) this.lampOn[g2] = this.lampLvl[g2] = 0;
    }
    /** Загрузка по шагам: progress(доля, подпись) вызывается после действительно сделанной работы. */
    async load(light, progress, pause) {
      const house = this.house = buildHouse();
      progress(0.12, "стены и кровля");
      await pause();
      const n2 = house.verts, meta = light && light.meta;
      this.baked = !!(meta && meta.verts === n2 && meta.signature === signature(house) && light.chunks && light.chunks.eq && light.chunks.lamp);
      this.chunks = this.baked ? light.chunks : {};
      this.lightMeta = meta;
      for (const b2 of Object.values(this.chunks)) undelta(b2, n2);
      const planes = this.chunks.eq || null, LP = this.chunks.lamp || null, SLOTS = LP ? LP.length / n2 / 2 : 0;
      this.lit = [];
      progress(0.2, "свет");
      await pause();
      const need = new Set(house.batches.map((b2) => b2.mat));
      let k = 0;
      for (const id of need) {
        this.textures(id);
        progress(0.2 + 0.45 * ++k / need.size, "мрамор и паркет");
        await pause();
      }
      for (const b2 of house.batches) {
        const g2 = new THREE4.BufferGeometry(), c = b2.pos.length / 3, m = MATERIALS[b2.mat], A = Object.fromEntries(LIGHT_ATTRS.map((k2) => [k2, new Uint8Array(c * 4)])), zg = groupOf(b2.zone), inside = !OUT.has(b2.zone);
        g2.setAttribute("position", new THREE4.BufferAttribute(b2.pos, 3));
        const N2 = new Int8Array(c * 4);
        for (let i = 0; i < c; i++) for (let j = 0; j < 3; j++) N2[i * 4 + j] = Math.round(b2.nor[i * 3 + j] * 127);
        g2.setAttribute("normal", new THREE4.BufferAttribute(N2, 4, true));
        g2.setAttribute("uv", new THREE4.BufferAttribute(b2.uv, 2));
        for (let i = 0; i < c; i++) {
          const v = b2.first + i;
          if (planes) for (let j = 0; j < 4; j++) A.aSun[i * 4 + j] = planes[(2 + j) * n2 + v];
          else {
            A.aLight[i * 4] = 120;
            A.aLight[i * 4 + 1] = 128;
            A.aSun.fill(60, i * 4, i * 4 + 4);
          }
          if (planes) {
            A.aLight[i * 4] = planes[v];
            A.aLight[i * 4 + 1] = planes[n2 + v];
            A.aLight[i * 4 + 2] = planes[6 * n2 + v];
          }
          if (LP)
            for (let k2 = 0; k2 < SLOTS; k2++) {
              const at = k2 < 4 ? ["aLamp", "aGroup", k2] : ["aLamp2", "aGroup2", k2 - 4];
              A[at[0]][i * 4 + at[2]] = LP[k2 * n2 + v];
              A[at[1]][i * 4 + at[2]] = LP[(SLOTS + k2) * n2 + v];
            }
          else if (zg >= 0) {
            A.aLamp[i * 4] = 60;
            A.aGroup[i * 4] = zg;
          }
        }
        if (m.nobake)
          for (let i = 0; i < c; i++) {
            const y = b2.pos[i * 3 + 1], d = m.cut ? 0.62 + 0.3 * Math.min(1, Math.max(0, (y + 0.7) / 6)) : 0.85;
            A.aLight[i * 4] = 255 * d * (inside ? 0.35 : 0.66);
            A.aLight[i * 4 + 1] = 128;
            A.aLight[i * 4 + 2] = inside ? 60 : 105;
            A.aSun.fill(inside ? 60 : 105, i * 4, i * 4 + 4);
            A.aLamp.fill(0, i * 4, i * 4 + 4);
            A.aLamp2.fill(0, i * 4, i * 4 + 4);
            if (inside) {
              if (zg >= 0) {
                A.aLamp[i * 4] = 110;
                A.aGroup[i * 4] = zg;
              }
            } else
              lampAt(b2.pos[i * 3], y, b2.pos[i * 3 + 2]).forEach(([q, val], k2) => {
                A.aLamp[i * 4 + k2] = val;
                A.aGroup[i * 4 + k2] = q;
              });
          }
        for (const k2 of LIGHT_ATTRS) g2.setAttribute(k2, new THREE4.BufferAttribute(A[k2], 4, !IDS.has(k2)));
        g2.setIndex(new THREE4.BufferAttribute(b2.idx, 1));
        this.lit.push({
          first: b2.first,
          count: c,
          L: g2.attributes.aLight,
          Q: g2.attributes.aSun,
          nobake: !!m.nobake,
          zone: b2.zone,
          shell: b2.layer === "shell"
        });
        const env = (b2.layer === "windows" || b2.layer.startsWith("part:sash")) && (b2.mat === "glass" || b2.mat === "pane") || OUT.has(b2.zone) ? "out" : b2.zone, mesh = new THREE4.Mesh(
          g2,
          this.material(
            b2.mat,
            env,
            OUT.has(b2.zone) || b2.mat === "glass" || b2.mat === "pane",
            null,
            m.glow && m.glow !== "fire" ? "|g" + zg : ""
          )
        );
        mesh.name = b2.key;
        mesh.matrixAutoUpdate = false;
        mesh.userData = { zone: b2.zone, layer: b2.layer };
        const solid2 = !m.opacity && b2.mat !== "hills" && !m.glow && !m.void;
        mesh.castShadow = solid2 && b2.layer !== "ground" && b2.layer !== "loft";
        mesh.receiveShadow = !m.opacity;
        if (m.cut) mesh.customDepthMaterial = this.cutDepth(b2.mat);
        if (m.opacity) mesh.renderOrder = m.water ? 1 : 2;
        if (b2.layer === "ice") {
          mesh.castShadow = false;
          mesh.userData.hidden = true;
          mesh.visible = false;
          (this.ice = this.ice || []).push(mesh);
        }
        this.scene.add(mesh);
      }
      this.lampMean = {};
      if (LP) {
        for (const r of this.lit)
          if (r.shell && roomByZone[r.zone]) {
            const m = this.lampMean[r.zone] = this.lampMean[r.zone] || { s: new Float64Array(GROUPS.length), c: 0 };
            for (let i = 0; i < r.count; i += 3) {
              const v = r.first + i;
              for (let k2 = 0; k2 < SLOTS; k2++) m.s[LP[(SLOTS + k2) * n2 + v]] += (LP[k2 * n2 + v] / 255) ** 2 * RANGE.lamp;
              m.c++;
            }
          }
      }
      for (const m of Object.values(this.lampMean)) m.s = m.s.map((x) => x / Math.max(1, m.c));
      this.buildDoors();
      this.buildParts();
      this.buildTaps();
      this.buildKeys();
      this.games = new Games(this);
      this.buildBurner();
      this.buildLights();
      this.buildSky();
      this.precip = new Precip(this.scene);
      this.buildWater();
      this.buildFire();
      this.buildVoid();
      this.buildSections();
      this.palace = new THREE4.Group();
      this.palaceTokens = new THREE4.Group();
      this.palaceRoot = new THREE4.Group();
      this.palaceRoot.add(this.palace, this.palaceTokens);
      this.scene.add(this.palaceRoot);
      progress(0.72, "материалы");
      await pause();
      const pm = this.pmrem = new THREE4.PMREMGenerator(this.renderer);
      this.setDate(this.day, true);
      this.applyHour(HOURS.day);
      this.renderer.shadowMap.needsUpdate = true;
      this.capture("out");
      this.envs.get("out").mood = this.hour;
      this.stale = false;
      progress(0.86, "отражения");
      await pause();
      for (const z of ["foyer", "living"]) {
        this.capture(z);
        await pause();
      }
      progress(0.97, "первый кадр");
      await pause();
    }
    textures(id) {
      const m = MATERIALS[id];
      if (!m.tex) return {};
      const key = m.tex + (m.cut || m.tex.startsWith("painting") ? "" : m.color);
      if (this.tex.has(key)) return this.tex.get(key);
      const p = paint(m.tex, m.color, this.q.tex), an = Math.min(this.q.aniso, this.renderer.capabilities.getMaxAnisotropy()), out2 = {};
      const set = (t, srgb) => {
        t.wrapS = t.wrapT = p.canvas ? THREE4.ClampToEdgeWrapping : THREE4.RepeatWrapping;
        t.encoding = srgb ? THREE4.sRGBEncoding : THREE4.LinearEncoding;
        t.generateMipmaps = true;
        t.minFilter = THREE4.LinearMipmapLinearFilter;
        t.magFilter = THREE4.LinearFilter;
        t.anisotropy = an;
        t.repeat.set(1 / m.size, 1 / m.size);
        t.needsUpdate = true;
        return t;
      };
      if (p.canvas) out2.map = set(new THREE4.CanvasTexture(p.canvas), true);
      else {
        out2.map = set(new THREE4.DataTexture(p.data, p.S, p.S, THREE4.RGBAFormat), true);
        if (m.bump && this.q.bump) out2.bump = set(new THREE4.DataTexture(p.height, p.S, p.S, THREE4.RGBAFormat), false);
      }
      this.tex.set(key, out2);
      return out2;
    }
    material(id, env, outdoor, flat3 = null, own1 = "") {
      const key = id + "|" + env + "|" + (flat3 ? "flat" : "") + own1;
      this.mats = this.mats || /* @__PURE__ */ new Map();
      if (this.mats.has(key)) return this.mats.get(key);
      const m = MATERIALS[id], t = this.textures(id), o = { color: t.map && !m.cut ? 16777215 : m.color, roughness: m.rough, metalness: m.metal };
      if (m.void) {
        this.voidMat = this.voidMat || new THREE4.MeshBasicMaterial({
          map: t.map || null,
          color: t.map ? 16777215 : m.color,
          fog: false,
          side: THREE4.DoubleSide,
          toneMapped: false
        });
        return this.voidMat;
      }
      if (t.map) o.map = t.map;
      if (t.bump) {
        o.bumpMap = t.bump;
        o.bumpScale = 7e-3 * m.bump;
      }
      if (m.cut) o.alphaTest = 0.45;
      if (m.double) o.side = THREE4.DoubleSide;
      if (m.opacity) {
        o.transparent = true;
        o.opacity = m.opacity;
        o.depthWrite = !!m.water;
      }
      if (m.glow) {
        const k = { lamp: 7, shade: 0.75, fire: 3 }[m.glow];
        o.emissive = m.glow === "fire" ? new THREE4.Color(1, 0.22, 0.04) : C3(LAMP_TINT);
        o.emissiveIntensity = k;
      }
      const gi = own1.startsWith("|g") ? +own1.slice(2) : -1, mat = new THREE4.MeshStandardMaterial(o), z = zoneById[env], own = {
        uFireK: { value: env === "living" ? 1 : 0 },
        uGlow: gi >= 0 ? this.glowU[gi] : this.G.uLamp,
        uFlatG: { value: groupOf(env) >= 0 ? groupOf(env) : 0 },
        uBoxOn: { value: 0 },
        uBoxMin: { value: new THREE4.Vector3() },
        uBoxMax: { value: new THREE4.Vector3() },
        uEnvPos: { value: new THREE4.Vector3() },
        uFlat: { value: flat3 || new THREE4.Vector4(0, 0, 0, 0) },
        uCube: { value: null }
      };
      if (!m.cut) mat.shadowSide = THREE4.DoubleSide;
      if (z && z.floor !== null) {
        const hall = env === "foyer" || env === "landing", y0 = hall ? 0 : FLOORS[z.floor].y, y1 = hall ? FLOORS[1].ceiling : FLOORS[z.floor].ceiling, r = hall ? zoneById.landing.rect : z.rect;
        own.uBoxOn.value = 1;
        own.uBoxMin.value.set(r[0], y0, r[1]);
        own.uBoxMax.value.set(r[2], y1, r[3]);
        own.uEnvPos.value.set(...this.envAt(env));
      }
      if (CLOTH.has(id) && z && z.floor !== null) {
        this.drafts = this.drafts || {};
        own.uDraft = this.drafts[env] = this.drafts[env] || { value: 0 };
        own.uFloorY = { value: FLOORS[z.floor].y };
      }
      if (id === "pane") {
        mat.defines = { USE_UV: "" };
        own.uFrostTex = this.frostTex = this.frostTex || { value: null };
      }
      patch(
        mat,
        { ...this.G, ...own },
        {
          mirror: id === "mirror" || void 0,
          outdoor: outdoor || void 0,
          glow: m.glow,
          sheen: m.sheen,
          water: m.water,
          pane: id === "pane" || void 0,
          cloth: !!own.uDraft || void 0,
          sway: outdoor && m.cut && m.nobake || void 0,
          decid: DECID.has(id) || void 0,
          bloom: BLOOM(id) || void 0,
          dust: own1.includes("|dust") || void 0
        }
      );
      mat.userData.own = own;
      this.mats.set(key, mat);
      if (!this.byEnv.has(env)) this.byEnv.set(env, []);
      this.byEnv.get(env).push(mat);
      return mat;
    }
    envAt(z) {
      if (ENV_AT[z]) return ENV_AT[z];
      const r = zoneById[z].rect;
      return [(r[0] + r[2]) / 2, FLOORS[zoneById[z].floor].y + 1.6, (r[1] + r[3]) / 2];
    }
    /** Снимок окружения из зоны: одна и та же сцена, тон выключен. */
    capture(zone) {
      const old = this.envs.get(zone), size = zone === "out" ? 256 : this.q.env;
      const rt = old ? old.rt : new THREE4.WebGLCubeRenderTarget(size, {
        format: THREE4.RGBAFormat,
        type: THREE4.HalfFloatType,
        generateMipmaps: true,
        minFilter: THREE4.LinearMipmapLinearFilter
      });
      const cc = new THREE4.CubeCamera(0.05, 700, rt), g2 = this.G, keep = [g2.uCut.value, this.palaceRoot && this.palaceRoot.visible];
      cc.position.set(...this.envAt(zone));
      cc.updateMatrixWorld(true);
      if (!this.first) {
        this.first = this.pmrem.fromCubemap(this.blank());
        for (const m of this.mats.values()) {
          m.envMap = this.first.texture;
          m.userData.own.uCube.value = rt.texture;
        }
      }
      g2.uTone.value = 0;
      g2.uCut.value = 1e9;
      if (this.palaceRoot) this.palaceRoot.visible = false;
      this.sections.visible = false;
      const mirrors = [...this.mats.entries()].filter(([k]) => k.startsWith("mirror")).map((e) => e[1]);
      mirrors.forEach((m) => {
        m.visible = false;
      });
      const was2 = this.culled;
      this.cull(null);
      cc.update(this.renderer, this.scene);
      this.cull(was2);
      mirrors.forEach((m) => {
        m.visible = true;
      });
      g2.uTone.value = 1;
      g2.uCut.value = keep[0];
      if (this.palaceRoot) this.palaceRoot.visible = keep[1];
      const pm = this.pmrem.fromCubemap(rt.texture);
      this.envs.set(zone, { rt, pm });
      if (old) old.pm.dispose();
      for (const m of this.byEnv.get(zone) || []) {
        m.envMap = pm.texture;
        m.userData.own.uCube.value = rt.texture;
      }
      if (zone === "out" || zone === "foyer") {
        for (const [z, list] of this.byEnv)
          if (z !== "out" && !this.envs.has(z))
            for (const m of list) {
              m.envMap = pm.texture;
            }
      }
    }
    blank() {
      const rt = new THREE4.WebGLCubeRenderTarget(16, { format: THREE4.RGBAFormat, type: THREE4.HalfFloatType });
      const cc = new THREE4.CubeCamera(0.1, 10, rt), s2 = new THREE4.Scene();
      this.renderer.setClearColor(7170658, 1);
      cc.update(this.renderer, s2);
      this.renderer.setClearColor(2761244, 1);
      return rt.texture;
    }
    /** Отражения зоны готовятся при первом входе и после смены света. */
    ready(zone) {
      if (zone && indoor(zone) && !this.stale && this.envMood(zone) !== this.hour) {
        this.capture(zone);
        this.envs.get(zone).mood = this.hour;
        return true;
      }
      return false;
    }
    /** Снять в свободную минуту одну из комнат, чьи отражения не готовы. Возвращает true, если что-то снято. */
    idleCapture() {
      if (this.stale) return false;
      for (const z of this.byEnv.keys()) if (z !== "out" && this.envMood(z) !== this.hour) return this.ready(z);
      return false;
    }
    envMood(z) {
      const e = this.envs.get(z);
      return e ? e.mood : null;
    }
    cutDepth(id) {
      const m = new THREE4.MeshDepthMaterial({
        depthPacking: THREE4.RGBADepthPacking,
        map: this.textures(id).map,
        alphaTest: 0.45
      });
      m.side = THREE4.DoubleSide;
      if (DECID.has(id)) {
        m.onBeforeCompile = (s2) => {
          s2.uniforms.uLeaf = this.G.uLeaf;
          s2.vertexShader = s2.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;").replace(
            "#include <project_vertex>",
            "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;"
          );
          s2.fragmentShader = s2.fragmentShader.replace(
            "#include <common>",
            "#include <common>\nvarying vec3 vWP; uniform float uLeaf; float vh2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }"
          ).replace(
            "#include <alphatest_fragment>",
            "#include <alphatest_fragment>\nif (vh2(floor(vWP.xz * 3.0) + floor(vWP.y * 3.0) * 7.13) > uLeaf) discard;"
          );
        };
        m.customProgramCacheKey = () => "decid-depth";
      }
      return m;
    }
    buildDoors() {
      const d = buildDynamic();
      this.leaves = [-1, 1].map((s2) => {
        const g2 = new THREE4.Group();
        g2.position.set(s2 * 0.95, 0, 8.96);
        this.scene.add(g2);
        return g2;
      });
      const flat3 = new THREE4.Vector4(0.2, 0.08, 0.22, 1);
      for (const b2 of d.batches) {
        const g2 = new THREE4.BufferGeometry(), c = b2.pos.length / 3;
        g2.setAttribute("position", new THREE4.BufferAttribute(b2.pos, 3));
        g2.setAttribute("normal", new THREE4.BufferAttribute(b2.nor, 3));
        g2.setAttribute("uv", new THREE4.BufferAttribute(b2.uv, 2));
        blankLight(g2, c);
        g2.setIndex(new THREE4.BufferAttribute(b2.idx, 1));
        const m = new THREE4.Mesh(g2, this.material(b2.mat, "foyer", false, flat3));
        m.castShadow = m.receiveShadow = true;
        this.leaves[b2.layer === "leafR" ? 1 : 0].add(m);
      }
    }
    buildLights() {
      const s2 = this.sun = new THREE4.DirectionalLight(16777215, 1);
      s2.color.setRGB(...SUN.color);
      const c = [0, 2, 9];
      s2.target.position.set(...c);
      s2.position.set(...c.map((v, i) => v + SUN.dir[i] * 90));
      s2.castShadow = true;
      s2.shadow.mapSize.set(this.q.shadow, this.q.shadow);
      Object.assign(s2.shadow.camera, { left: -38, right: 38, top: 30, bottom: -30, near: 10, far: 170 });
      s2.shadow.bias = -3e-4;
      s2.shadow.normalBias = 0.025;
      s2.shadow.radius = 1.2;
      this.scene.add(s2, s2.target);
      const f = this.fire = new THREE4.PointLight(16777215, 1, 6.5, 1.6);
      f.color.setRGB(1, 0.42, 0.13);
      f.position.set(-11, 0.55, 4.5);
      this.scene.add(f);
    }
    buildSky() {
      const U = this.skyU = {
        ...this.G,
        uZenith: { value: new THREE4.Color() },
        uHorizon: { value: new THREE4.Color() },
        uSunDir: { value: V3(SUN.dir) },
        uSunCol: { value: C3(SUN.color) },
        uMoonDir: { value: new THREE4.Vector3(0.2, 0.46, 0.86) },
        uCloud: { value: 0 },
        uFlash: { value: 0 },
        uStars: { value: 0 },
        uScope: this.scope = { value: 0 },
        uSunOn: { value: 1 }
      };
      const m = new THREE4.Mesh(
        new THREE4.SphereGeometry(400, 48, 24),
        new THREE4.ShaderMaterial({
          uniforms: U,
          vertexShader: SKY_VERT,
          fragmentShader: SKY_FRAG,
          side: THREE4.BackSide,
          depthWrite: false
        })
      );
      m.renderOrder = -1;
      m.frustumCulled = false;
      this.sky = m;
      this.scene.add(m);
    }
    buildWater() {
      const U = { ...this.G, uJet: { value: new THREE4.Color(0.75, 0.82, 0.85) } }, mat = new THREE4.ShaderMaterial({
        uniforms: U,
        vertexShader: JET_VERT,
        fragmentShader: JET_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE4.DoubleSide
      });
      this.jetU = U;
      const pos = [], uv = [], idx = [], y0 = DIM.ground;
      const ribbon = (f, w, n2 = 14) => {
        for (const turn of [0, Math.PI / 2]) {
          const b2 = pos.length / 3;
          for (let i = 0; i <= n2; i++) {
            const p = f(i / n2), k = w * (1 + 0.8 * i / n2);
            for (const s2 of [-1, 1]) {
              pos.push(p[0] + Math.cos(turn) * p[3] * k * s2, p[1], p[2] + Math.cos(turn) * p[4] * k * s2);
              if (turn) {
                pos[pos.length - 3] += -p[4] * k * s2;
                pos[pos.length - 1] += p[3] * k * s2;
              }
              uv.push(i / n2, (s2 + 1) / 2);
            }
          }
          for (let i = 0; i < n2; i++) {
            const q = b2 + i * 2;
            idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3);
          }
        }
      };
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * 2 * Math.PI, c = Math.cos(a), s2 = Math.sin(a);
        ribbon(
          (t) => [
            FOUNTAIN.x + c * (0.44 + 0.42 * t),
            y0 + 2.12 + 0.22 * t - 0.84 * t * t,
            FOUNTAIN.z + s2 * (0.44 + 0.42 * t),
            -s2,
            c
          ],
          0.012
        );
      }
      for (let i = 0; i < 16; i++) {
        const a = (i + 0.5) / 16 * 2 * Math.PI, c = Math.cos(a), s2 = Math.sin(a);
        ribbon(
          (t) => [
            FOUNTAIN.x + c * (1.18 + 0.5 * t),
            y0 + 1.53 + 0.12 * t - 1.2 * t * t,
            FOUNTAIN.z + s2 * (1.18 + 0.5 * t),
            -s2,
            c
          ],
          0.014
        );
      }
      const g2 = new THREE4.BufferGeometry();
      g2.setAttribute("position", new THREE4.BufferAttribute(new Float32Array(pos), 3));
      g2.setAttribute("uv", new THREE4.BufferAttribute(new Float32Array(uv), 2));
      g2.setIndex(idx);
      this.jets = new THREE4.Mesh(g2, mat);
      this.jets.renderOrder = 3;
      this.jets.userData.zone = "court";
      this.scene.add(this.jets);
    }
    /** Подвижные детали: сетки слоя part:<id>, повёрнутые вокруг своей оси. */
    buildParts() {
      this.parts = /* @__PURE__ */ new Map();
      this.shut = /* @__PURE__ */ new Set();
      for (const m of this.scene.children) {
        const l = m.userData.layer;
        if (!l || !l.startsWith("part:")) continue;
        const id = l.slice(5);
        if (!this.parts.has(id)) this.parts.set(id, { def: MOVING.get(id), meshes: [], angle: 0, goal: 0, spin: 0 });
        this.parts.get(id).meshes.push(m);
        m.frustumCulled = false;
      }
      for (const p of this.parts.values()) if (p.def.kind === "door" && this.baked) this.twoLights(p);
    }
    /** Свет запечён для открытой створки, и её сторона у стены тёмная. Для закрытой каждая вершина берёт свет той стороны полотна, что светлее. */
    twoLights(p) {
      const [px, , pz] = p.def.pivot, c = Math.cos(p.def.closed), s2 = Math.sin(p.def.closed), P2 = [], lo = [1e9, 1e9], hi = [-1e9, -1e9];
      for (const m of p.meshes) {
        const a = m.geometry.attributes.position;
        for (let i = 0; i < a.count; i++) {
          const x = a.getX(i) - px, z = a.getZ(i) - pz, q = [c * x + s2 * z, -s2 * x + c * z];
          for (const k of [0, 1]) {
            lo[k] = Math.min(lo[k], q[k]);
            hi[k] = Math.max(hi[k], q[k]);
          }
          P2.push([m, i, q, a.getY(i)]);
        }
      }
      const n2 = hi[0] - lo[0] < hi[1] - lo[1] ? 0 : 1, mid = (lo[n2] + hi[n2]) / 2, key = (u, y, d) => `${Math.round(u * 80)},${Math.round(y * 80)},${d > 0 ? 1 : 0}`, rec = (m, i) => LIGHT_ATTRS.flatMap((k) => Array.from(m.geometry.attributes[k].array.subarray(i * 4, i * 4 + 4))), lum = (r) => r.slice(0, 16).reduce((x, y) => x + y, 0), best = /* @__PURE__ */ new Map();
      for (const [m, i, q, y] of P2) {
        const k = key(q[1 - n2], y, q[n2] - mid), r = rec(m, i), w = best.get(k);
        if (!w || lum(r) > lum(w)) best.set(k, r);
      }
      p.light = p.meshes.map(
        (m) => LIGHT_ATTRS.map((k) => {
          const a = m.geometry.attributes[k];
          return { a, ids: IDS.has(k), open: a.array.slice(), shut: a.array.slice() };
        })
      );
      for (const [m, i, q, y] of P2) {
        const w = best.get(key(q[1 - n2], y, mid - q[n2])), own = rec(m, i);
        if (!w || lum(w) <= lum(own)) continue;
        const g2 = p.light[p.meshes.indexOf(m)];
        for (let j = 0; j < 24; j++) g2[j >> 2].shut[i * 4 + (j & 3)] = w[j];
      }
    }
    turnPart(id, angle) {
      const p = this.parts.get(id);
      if (!p) return;
      p.angle = angle;
      if (p.def.kind === "slide" || p.def.kind === "drawer") {
        const [dx, dy, dz] = p.def.kind === "drawer" ? p.def.dir.map((v) => v * angle) : [0, angle, 0];
        for (const m of p.meshes) {
          m.matrix.makeTranslation(dx, dy, dz);
          m.matrixWorldNeedsUpdate = true;
        }
        return;
      }
      const [x, y, z] = p.def.pivot, M2 = new THREE4.Matrix4().makeTranslation(x, y, z).multiply(new THREE4.Matrix4().makeRotationAxis(V3(p.def.axis).normalize(), angle)).multiply(new THREE4.Matrix4().makeTranslation(-x, -y, -z));
      for (const m of p.meshes) {
        m.matrix.copy(M2);
        m.matrixWorldNeedsUpdate = true;
      }
      if (p.light) {
        const k = Math.min(1, Math.abs(angle / p.def.closed));
        for (const { a, ids, open, shut } of p.light.flat()) {
          if (ids) a.array.set(k > 0.5 ? shut : open);
          else for (let i = 0; i < open.length; i++) a.array[i] = open[i] + (shut[i] - open[i]) * k;
          a.needsUpdate = true;
        }
      }
    }
    /** Дверь комнаты: закрыть или открыть обе створки. */
    /** За краем подвала: редкие холодные точки в глубине пустоты — с параллаксом, чтобы стены ящика не читались. */
    buildVoid() {
      const r = seeded(4242), n2 = 2600, p = new Float32Array(n2 * 3), c = new Float32Array(n2 * 3);
      const box = [[-11.4, 3.9], [-25.9, -0.56], [-9.1, 9.1]], face = () => {
        const k = Math.floor(r() * 5), q = [
          box[0][0] + (box[0][1] - box[0][0]) * r(),
          box[1][0] + (box[1][1] - box[1][0]) * r(),
          box[2][0] + (box[2][1] - box[2][0]) * r()
        ];
        if (k === 0) q[0] = box[0][0] + 0.05;
        else if (k === 1) q[1] = box[1][0] + 0.05;
        else if (k === 2) q[0] = box[0][0] + 0.05 + 2 * r();
        else q[2] = box[2][k === 3 ? 0 : 1] + (k === 3 ? 0.05 : -0.05);
        return q;
      };
      for (let i = 0; i < n2; i++) {
        p.set(i % 10 < 7 ? face() : [-11.2 + 14.4 * r(), -25.5 + 24.6 * r(), -9 + 18 * r()], i * 3);
        const b2 = 0.35 + 0.65 * r() ** 3;
        c.set([b2 * (0.8 + 0.2 * r()), b2 * (0.85 + 0.15 * r()), b2], i * 3);
      }
      const g2 = new THREE4.BufferGeometry();
      g2.setAttribute("position", new THREE4.BufferAttribute(p, 3));
      g2.setAttribute("color", new THREE4.BufferAttribute(c, 3));
      const pts = new THREE4.Points(
        g2,
        new THREE4.PointsMaterial({
          size: 2.2,
          sizeAttenuation: false,
          vertexColors: true,
          fog: false,
          toneMapped: false,
          depthWrite: false
        })
      );
      pts.matrixAutoUpdate = false;
      pts.userData = { zone: "cellar", layer: "void" };
      this.scene.add(pts);
      this.voidPts = pts;
    }
    /** Запотевшее зеркало в ванной со словом, написанным пальцем; dryMirror — высыхает от краёв к середине. */
    setMirrorFog(k) {
      if (!this.fog) {
        const it = itemById("bath-mirror"), c = document.createElement("canvas");
        c.width = 512;
        c.height = 334;
        const t = new THREE4.CanvasTexture(c);
        t.encoding = THREE4.sRGBEncoding;
        const m = new THREE4.Mesh(
          new THREE4.PlaneGeometry(it.w - 0.2, it.h - 0.2),
          new THREE4.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false })
        );
        m.position.set(...world("bath-mirror", [0, it.h / 2, -0.0165]));
        m.rotation.y = it.ry || 0;
        m.renderOrder = 2;
        m.userData = { zone: "bath", layer: "items" };
        m.visible = false;
        this.scene.add(m);
        this.fog = { m, c, t, dry: 0, t0: 0 };
      }
      this.fog.dry = 0;
      this.fog.t0 = 0;
      this.fog.m.visible = k > 0;
      if (k > 0) this.paintFog(0);
    }
    paintFog(dry) {
      const { c, t } = this.fog, x = c.getContext("2d"), W4 = c.width, H3 = c.height, r = seeded(77);
      x.globalCompositeOperation = "source-over";
      x.clearRect(0, 0, W4, H3);
      x.fillStyle = "rgba(222,226,228,0.66)";
      x.fillRect(0, 0, W4, H3);
      for (let i = 0; i < 900; i++) {
        x.fillStyle = `rgba(255,255,255,${0.05 + 0.1 * r()})`;
        x.beginPath();
        x.arc(r() * W4, r() * H3, 1 + 3 * r(), 0, 7);
        x.fill();
      }
      x.globalCompositeOperation = "destination-out";
      x.font = 'bold 128px "Caveat", "Neucha", cursive';
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.lineWidth = 9;
      x.strokeStyle = x.fillStyle = "rgba(0,0,0,0.92)";
      x.save();
      x.translate(W4 / 2, H3 / 2);
      x.rotate(-0.05);
      x.fillText("ПОМНИ", 0, 0);
      x.strokeText("ПОМНИ", 0, 0);
      x.restore();
      for (let i = 0; i < 7; i++) {
        const X = W4 * (0.24 + 0.09 * i + 0.02 * r()), Y = H3 * 0.62;
        x.fillStyle = "rgba(0,0,0,0.85)";
        x.fillRect(X, Y, 3, 24 + 60 * r());
      }
      if (dry > 0) {
        x.globalCompositeOperation = "destination-in";
        const R3 = Math.hypot(W4, H3) * 0.62 * (1 - dry), g2 = x.createRadialGradient(W4 / 2, H3 / 2, R3 * 0.55, W4 / 2, H3 / 2, Math.max(1, R3));
        g2.addColorStop(0, "rgba(0,0,0,1)");
        g2.addColorStop(1, "rgba(0,0,0,0)");
        x.fillStyle = g2;
        x.fillRect(0, 0, W4, H3);
      }
      x.globalCompositeOperation = "source-over";
      t.needsUpdate = true;
    }
    dryMirror() {
      if (this.fog && this.fog.m.visible) this.fog.t0 = performance.now();
    }
    /** Шаг высыхания; true, пока идёт. */
    stepFog() {
      const f = this.fog;
      if (!f || !f.t0 || !f.m.visible) return false;
      const k = Math.min(1, (performance.now() - f.t0) / 9e3);
      if (k - f.dry < 0.02 && k < 1) return true;
      f.dry = k;
      this.paintFog(k);
      if (k >= 1) {
        f.m.visible = false;
        f.t0 = 0;
      }
      return true;
    }
    /** Картина на мольберте: дописать фигуру у подножия лестницы (или стереть её). */
    setEaselFigure(on2) {
      if (EASEL.figure === on2) return;
      EASEL.figure = on2;
      const t = this.textures("paintingE").map;
      if (t) {
        t.image = paint("paintingE").canvas;
        t.needsUpdate = true;
      }
    }
    /** Дверцы и ящики шкафов: закрыть или открыть; snap — сразу, без хода. */
    setLid(id, shut, snap = false) {
      this.lids = this.lids || /* @__PURE__ */ new Set();
      shut ? this.lids.add(id) : this.lids.delete(id);
      for (const [k, p] of this.parts)
        if (p.def.door === id) {
          p.goal = shut ? p.def.closed : 0;
          if (snap) this.turnPart(k, p.goal);
        }
      this.renderer.shadowMap.needsUpdate = true;
    }
    lidOpen(id) {
      return !(this.lids && this.lids.has(id));
    }
    setDoor(id, shut) {
      shut ? this.shut.add(id) : this.shut.delete(id);
      for (const [k, p] of this.parts) if (p.def.door === id) p.goal = shut ? p.def.closed : 0;
    }
    /** Нижняя створка окна: поднять или опустить. */
    setSash(id, open) {
      const p = this.parts.get(id);
      p.goal = open ? p.def.open : 0;
    }
    rock(id) {
      const p = this.parts.get(id);
      p.swing = Math.min(0.2, (p.swing || 0) + 0.13);
    }
    buildBurner() {
      const a = ACTIONS.find((q) => q.id === "burner").ring, pos = [], uv = [], idx = [];
      for (let i = 0; i < 14; i++) {
        const t = i / 14 * 2 * Math.PI, x = a[0] + Math.sin(t) * 0.052, z = a[2] + Math.cos(t) * 0.052, w = 9e-3, b2 = pos.length / 3;
        for (const [s2, h] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
          pos.push(
            x + Math.cos(t) * w * s2 + Math.sin(t) * h * 0.012,
            a[1] + h * 0.03,
            z - Math.sin(t) * w * s2 + Math.cos(t) * h * 0.012
          );
          uv.push((s2 + 1) / 2, h);
        }
        idx.push(b2, b2 + 1, b2 + 2, b2, b2 + 2, b2 + 3);
      }
      const g2 = new THREE4.BufferGeometry();
      g2.setAttribute("position", new THREE4.BufferAttribute(new Float32Array(pos), 3));
      g2.setAttribute("uv", new THREE4.BufferAttribute(new Float32Array(uv), 2));
      g2.setIndex(idx);
      this.burner = new THREE4.Mesh(
        g2,
        new THREE4.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE4.DoubleSide,
          blending: THREE4.AdditiveBlending,
          vertexShader: "varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
          fragmentShader: "varying vec2 vU; void main() { float a = (1.0 - abs(vU.x * 2.0 - 1.0) - vU.y * 0.75) * 2.0; gl_FragColor = vec4(mix(vec3(0.12, 0.3, 1.0), vec3(0.5, 0.75, 1.0), 1.0 - vU.y) * clamp(a, 0.0, 1.0), 1.0); }"
        })
      );
      this.burner.visible = false;
      this.burner.renderOrder = 4;
      this.scene.add(this.burner);
    }
    spin(id) {
      const p = this.parts.get(id);
      if (p) p.spin = Math.min(9, p.spin + 4.5);
    }
    /** Шаг движения деталей; true — что-то ещё движется. */
    moveParts(dt) {
      let busy = false;
      for (const [id, p] of this.parts) {
        if (p.goal !== p.angle && p.def.kind === "door") {
          const d = p.goal - p.angle, s2 = Math.sign(d) * dt * (1.4 + 2.2 * Math.min(1, Math.abs(d)));
          this.turnPart(id, Math.abs(d) <= Math.abs(s2) ? p.goal : p.angle + s2);
          this.renderer.shadowMap.needsUpdate = true;
          busy = true;
        }
        if ((p.def.kind === "slide" || p.def.kind === "drawer") && p.goal !== p.angle) {
          const d = p.goal - p.angle, s2 = Math.sign(d) * dt * (0.25 + 1.1 * Math.min(1, Math.abs(d) * 2));
          this.turnPart(id, Math.abs(d) <= Math.abs(s2) ? p.goal : p.angle + s2);
          this.renderer.shadowMap.needsUpdate = true;
          busy = true;
        }
        if (p.def.kind === "disc" && this.playing) {
          this.turnPart(id, (p.angle - dt * 8.2) % (2 * Math.PI));
          busy = true;
        }
        if (p.swing) {
          p.phase = (p.phase || 0) + dt * 3.4;
          p.swing *= Math.exp(-dt * 0.28);
          if (p.swing < 4e-3) p.swing = 0;
          this.turnPart(id, p.swing * Math.sin(p.phase));
          busy = true;
        }
        if (p.spin > 0.01) {
          this.turnPart(id, (p.angle + p.spin * dt) % (2 * Math.PI));
          p.spin *= Math.exp(-dt * 0.55);
          if (p.spin < 0.03) p.spin = 0;
          busy = true;
        }
      }
      return busy;
    }
    /** Струи воды из кранов — скрыты, пока кран закрыт. */
    buildTaps() {
      this.taps = /* @__PURE__ */ new Map();
      for (const a of ACTIONS) {
        if (a.kind !== "tap") continue;
        const pos = [], uv = [], idx = [], [x, y, z] = a.from, H3 = y - a.bottom;
        for (let k = 0; k < a.n; k++) {
          const q = k * 2.39996, r = a.spread * Math.sqrt((k + 0.5) / a.n), X = x + (a.n > 1 ? Math.cos(q) * r : 0), Z2 = z + (a.n > 1 ? Math.sin(q) * r : 0), w = a.n > 1 ? 28e-4 : 85e-4, off = k * 0.37;
          for (const t of [0, Math.PI / 2]) {
            const b2 = pos.length / 3;
            for (let i = 0; i <= 8; i++)
              for (const s2 of [-1, 1]) {
                const f = i / 8, ww = w * (1 - 0.25 * f);
                pos.push(X + Math.cos(t) * ww * s2, y - H3 * f, Z2 + Math.sin(t) * ww * s2);
                uv.push(off + f * H3 * 0.9, (s2 + 1) / 2);
              }
            for (let i = 0; i < 8; i++) {
              const q2 = b2 + i * 2;
              idx.push(q2, q2 + 1, q2 + 2, q2 + 2, q2 + 1, q2 + 3);
            }
          }
        }
        const g2 = new THREE4.BufferGeometry();
        g2.setAttribute("position", new THREE4.BufferAttribute(new Float32Array(pos), 3));
        g2.setAttribute("uv", new THREE4.BufferAttribute(new Float32Array(uv), 2));
        g2.setIndex(idx);
        const U = { ...this.G, uJet: { value: new THREE4.Color(0.3, 0.33, 0.34) } }, m = new THREE4.Mesh(
          g2,
          new THREE4.ShaderMaterial({
            uniforms: U,
            vertexShader: JET_VERT,
            fragmentShader: JET_FRAG.replace("* (1.0 - 0.5 * vU.x)", ""),
            transparent: true,
            depthWrite: false,
            side: THREE4.DoubleSide
          })
        );
        m.visible = false;
        m.renderOrder = 3;
        this.taps.set(a.id, { mesh: m, on: false, U });
        this.scene.add(m);
      }
    }
    /** Капля из закрытого кухонного крана: раз в 2–3 с срывается и падает в мойку. Дом её не чинит. Возвращает true, пока капля в пути. */
    drip(dt, here2) {
      const t = this.taps.get("tap-kitchen");
      if (!t) return false;
      const D3 = this.dropState || (this.dropState = { wait: 1.2, y: null, mesh: null });
      if (!D3.mesh) {
        const a = ACTIONS.find((x) => x.id === "tap-kitchen");
        D3.from = a.from;
        D3.bottom = a.bottom;
        D3.mesh = new THREE4.Mesh(
          new THREE4.SphereGeometry(55e-4, 8, 6),
          new THREE4.MeshBasicMaterial({ color: 10135210, transparent: true, opacity: 0.85 })
        );
        D3.mesh.scale.y = 1.35;
        D3.mesh.visible = false;
        this.scene.add(D3.mesh);
      }
      if (!here2 || t.on) {
        D3.mesh.visible = false;
        D3.y = null;
        return false;
      }
      if (D3.y === null) {
        D3.wait -= dt;
        if (D3.wait > 0.35) return false;
        const k = Math.max(0, D3.wait / 0.35);
        D3.mesh.visible = true;
        D3.mesh.scale.setScalar(1 - 0.5 * k);
        D3.mesh.scale.y *= 1.35;
        D3.mesh.position.set(D3.from[0], D3.from[1] - 4e-3, D3.from[2]);
        if (D3.wait <= 0) {
          D3.y = D3.from[1];
          D3.v = 0;
        }
        return true;
      }
      D3.v += 9.8 * dt;
      D3.y -= D3.v * dt;
      D3.mesh.position.y = D3.y;
      if (D3.y <= D3.bottom + 0.01) {
        D3.y = null;
        D3.mesh.visible = false;
        D3.wait = 2.1 + Math.random() * 1.1;
        if (this.onDrip) this.onDrip();
      }
      return true;
    }
    setTap(id, on2) {
      const t = this.taps.get(id);
      t.on = on2;
      t.mesh.visible = on2;
    }
    buildKeys() {
      const it = roomByZone.living.items.find((i) => i.id === "piano");
      this.keyLayout = layout(PIANO.width);
      const k = this.keyGeo = keyMesh(this.keyLayout, PIANO.top, PIANO.front), n2 = k.pos.length / 3, P2 = new THREE4.BufferAttribute(k.pos, 3), N2 = new THREE4.BufferAttribute(k.nor, 3), uv = new THREE4.BufferAttribute(new Float32Array(n2 * 2), 2), flat3 = new THREE4.Vector4(0.2, 0.1, 0.32, 1);
      const g2 = this.keys = new THREE4.Group();
      g2.position.set(it.x, 0, it.z);
      g2.rotation.y = it.ry;
      for (const [c, mat] of [
        ["white", "ivory"],
        ["black", "ebony"]
      ]) {
        const q = new THREE4.BufferGeometry();
        q.setAttribute("position", P2);
        q.setAttribute("normal", N2);
        q.setAttribute("uv", uv);
        blankLight(q, n2);
        q.setIndex(k.idx[c]);
        const m = new THREE4.Mesh(q, this.material(mat, "living", false, flat3));
        m.receiveShadow = true;
        m.frustumCulled = false;
        g2.add(m);
      }
      this.keyPos = P2;
      this.keyDown = /* @__PURE__ */ new Set();
      this.scene.add(g2);
    }
    pressKey(midi, down) {
      const i = this.keyGeo.first.get(midi);
      if (i === void 0 || this.keyDown.has(midi) === down) return;
      down ? this.keyDown.add(midi) : this.keyDown.delete(midi);
      const a = this.keyPos.array;
      for (let k = i; k < i + 16; k++) a[k * 3 + 1] += down ? -85e-4 : 85e-4;
      this.keyPos.needsUpdate = true;
    }
    /** Клавиша под точкой экрана. */
    keyUnder(x, y) {
      const r = this.ray(x, y), it = this.keys, c = Math.cos(-it.rotation.y), s2 = Math.sin(-it.rotation.y), t = (PIANO.top - r.o[1]) / r.d[1];
      if (t <= 0 || t > 4) return null;
      const dx = r.o[0] + r.d[0] * t - it.position.x, dz = r.o[2] + r.d[2] * t - it.position.z;
      return keyAt(this.keyLayout, c * dx + s2 * dz, -s2 * dx + c * dz, PIANO.front);
    }
    /** Луч из точки экрана. */
    ray(x, y) {
      const o = this.camera.position, v = new THREE4.Vector3(x / this.w * 2 - 1, 1 - y / this.h * 2, 0.5).unproject(this.camera).sub(o).normalize();
      return { o: [o.x, o.y, o.z], d: [v.x, v.y, v.z] };
    }
    buildFire() {
      this.flames = new THREE4.Group();
      const it = roomByZone.living.items.find((i) => i.id === "fireplace");
      this.fireU = [];
      for (let i = 0; i < 4; i++) {
        const U = { ...this.G, uSeed: { value: i * 1.37 }, uPower: { value: 1 } };
        this.fireU.push(U);
        const m = new THREE4.Mesh(
          new THREE4.PlaneGeometry(i === 3 ? 0.62 : 0.5, i % 2 ? 0.48 : 0.6),
          new THREE4.ShaderMaterial({
            uniforms: U,
            vertexShader: FIRE_VERT,
            fragmentShader: FIRE_FRAG,
            transparent: true,
            depthWrite: false,
            blending: THREE4.AdditiveBlending,
            side: THREE4.DoubleSide
          })
        );
        m.position.set(
          it.x + 0.06 + [0.02, -0.06, 0.08, -0.12][i],
          0.38 + (i % 2 ? -0.03 : 0.02),
          it.z + [0, 0.1, -0.1, 0][i]
        );
        m.rotation.y = Math.PI / 2 + [0.1, 0.5, -0.5, 0][i];
        m.renderOrder = 4;
        this.flames.add(m);
      }
      this.scene.add(this.flames);
    }
    /** Заливка разрезанных стен для плана: отрезки стен без проёмов, окна — тонкой линией. */
    buildSections() {
      this.sections = new THREE4.Group();
      const ink = new THREE4.MeshBasicMaterial({ color: 3089952 }), pane = new THREE4.MeshBasicMaterial({ color: 10467003 });
      for (const f of FLOORS) {
        const g2 = new THREE4.Group(), y = f.y + 1.31;
        const add = (w, a, b2, t, m) => {
          if (b2 - a < 0.01) return;
          const q = new THREE4.Mesh(new THREE4.PlaneGeometry(1, 1), m);
          q.rotation.x = -Math.PI / 2;
          const mid = (a + b2) / 2;
          if (w.axis === "x") {
            q.position.set(mid, y, w.at);
            q.scale.set(b2 - a, t, 1);
          } else {
            q.position.set(w.at, y, mid);
            q.scale.set(t, b2 - a, 1);
          }
          g2.add(q);
        };
        for (const w of WALLS.filter((q) => q.floor === f.index)) {
          let c = w.from;
          for (const o of OPENINGS.filter((q) => q.wall === w.id).sort((a, b2) => a.at - b2.at)) {
            add(w, c, o.at - o.w / 2, w.t, ink);
            if (o.type === "window") add(w, o.at - o.w / 2, o.at + o.w / 2, 0.08, pane);
            c = o.at + o.w / 2;
          }
          add(w, c, w.to, w.t, ink);
        }
        if (f.index === 2) {
          g2.userData.floor = 2;
          this.sections.add(g2);
          continue;
        }
        const up = f.index === 1, flat3 = new THREE4.MeshBasicMaterial({ color: 10127988 }), z0 = STAIR.endZ, z1 = up ? STAIR.startZ : STAIR.startZ - 7 * STAIR.tread, bar = (a, b2, m, h) => {
          const q = new THREE4.Mesh(new THREE4.PlaneGeometry(1, 1), m);
          q.rotation.x = -Math.PI / 2;
          q.position.set(0, h, (a + b2) / 2);
          q.scale.set(2 * STAIR.halfWidth, b2 - a, 1);
          g2.add(q);
        };
        if (!up) {
          bar(z0, z1, flat3, y - 4e-3);
          for (let i = 7; i <= 21; i++) {
            const z = i <= 10 ? STAIR.startZ - i * STAIR.tread : STAIR.landingTo - (i - 11) * STAIR.tread;
            bar(z - 0.015, z + 0.015, ink, y - 2e-3);
          }
        }
        g2.userData.floor = f.index;
        this.sections.add(g2);
      }
      const tone = { ink, pane, solid: new THREE4.MeshBasicMaterial({ color: 7035464 }) }, two = Object.values(tone);
      two.forEach((m) => {
        m.side = THREE4.DoubleSide;
      });
      for (const [id, s2] of Object.entries(SECTIONS)) {
        const g2 = new THREE4.Group(), long = s2.axis === "x", e = s2.at - s2.look * 4e-3;
        const put = (a2, y, w, h, m, r = 0) => {
          const q = new THREE4.Mesh(new THREE4.PlaneGeometry(w, h), m);
          if (long) {
            q.position.set(e, y, a2);
            q.rotation.set(0, Math.PI / 2, 0);
            q.rotateZ(-r);
          } else {
            q.position.set(a2, y, e);
            q.rotation.z = r;
          }
          g2.add(q);
        };
        for (const r of sectionRects(id)) put((r.a + r.b) / 2, (r.y0 + r.y1) / 2, r.b - r.a, r.y1 - r.y0, tone[r.kind]);
        const k = (DIM.ridge - DIM.eaves) / (DIM.halfZ + DIM.overhang), E2 = (long ? DIM.halfZ : DIM.halfX) + DIM.overhang, flat3 = long ? 0 : Math.min(DIM.ridge, DIM.eaves + k * (DIM.halfZ + DIM.overhang - Math.abs(s2.at))), top2 = long ? DIM.ridge : flat3, run = (top2 - DIM.eaves) / k, a = Math.atan(k), len2 = Math.hypot(run, top2 - DIM.eaves);
        for (const q of [-1, 1]) put(q * (E2 - run / 2), (DIM.eaves + top2) / 2 - 0.08, len2, 0.16, ink, -q * a);
        if (!long) put(0, top2 - 0.08, 2 * (E2 - run), 0.16, ink);
        g2.userData.floor = id;
        this.sections.add(g2);
      }
      this.sections.visible = false;
      this.scene.add(this.sections);
    }
    /** Перевести часы: солнце, небо, лампы. Отражения обновляет settle() — это дороже. */
    applyHour(hour) {
      const m = this.air = atmosphere(hour, this.day, this.phase, this.hours), g2 = this.G;
      this.hour = hour;
      if (this.wx) {
        weatherAir(m, this.wx);
        m.moon.k *= 1 - 0.92 * this.wx.cloud;
      }
      g2.uFogDensity.value = 45e-4 * (m.fogK || 1);
      this.skyBase = m.sky.slice();
      g2.uSky.value.set(...m.sky);
      g2.uBounceC.value.set(...m.tint.map((v) => v * m.bounce));
      g2.uSunW.value.set(...m.weights.slice(0, 4));
      g2.uSunW5.value = m.weights[4];
      g2.uLamp.value = m.lamp;
      this.updateLamps();
      g2.uFog.value.setRGB(...m.fog);
      this.fire.userData.k = m.fire * (this.fireOff ? 0 : 1);
      const c = [0, 2, 9], moon = m.sun < 1e-3 && m.moon.k > 1e-3;
      this.sun.intensity = moon ? m.moon.k * MOON.power * 90 : m.sun;
      this.sun.color.setRGB(...moon ? MOON.color.map((v) => v / 90 * 3.6) : SUN.color.map((v, i) => v * m.tint[i]));
      this.sun.visible = moon || m.sun > 1e-3;
      const dir = moon ? m.moon.dir : m.dir;
      if (this.sun.visible) {
        this.sun.position.set(...c.map((v, i) => v + dir[i] * 90));
        this.renderer.shadowMap.needsUpdate = true;
      }
      const own = clockHour(hour, this.day, this.year || (/* @__PURE__ */ new Date()).getFullYear());
      this.turnPart("clock-hour", -own * Math.PI / 6 + 1.72);
      this.turnPart("clock-minute", -(own % 1) * 2 * Math.PI - 0.95);
      const S5 = this.skyU;
      S5.uZenith.value.setRGB(...m.zenith);
      S5.uHorizon.value.setRGB(...m.horizon);
      S5.uSunOn.value = m.sun;
      S5.uStars.value = m.stars;
      S5.uCloud.value = this.wx ? this.wx.cloud : 0;
      S5.uSunDir.value.set(...m.dir);
      S5.uMoonDir.value.set(...m.moon.dir);
      S5.uSunCol.value.copy(this.sun.color);
      this.jetU.uJet.value.setRGB(...m.jet);
      this.stale = true;
      if (this.wx && this.precip) this.precip.set(this.wx, m.sky[1] * 4);
    }
    settle(zone) {
      if (!this.stale) return false;
      this.stale = false;
      this.capture("out");
      this.envs.get("out").mood = this.hour;
      this.ready(zone);
      return true;
    }
    /** Во сколько раз комната темнее гостиной в этот час. */
    gain(zone) {
      const M2 = this.zoneMean, a = this.air;
      if (!M2) return 1;
      const U = this.G.uGroup.value, f = (z, ref) => {
        const m = M2[z], l = this.lampMean[z];
        if (!m) return 0;
        let s2 = m[0] * a.sky[1] + a.weights.reduce((q, w, k) => q + w * m[1 + k], 0) * a.bounce;
        if (l) for (let g2 = 0; g2 < GROUPS.length; g2++) s2 += 0.6 * (ref ? Math.max(a.lamp, 0.42) : U[g2]) * l.s[g2];
        if (z === "living" && !ref && !this.fireOff) s2 += 0.03 * a.fire;
        return s2;
      }, x = f(zone), y = f("living", true);
      const day = Math.min(
        1,
        a.weights.reduce((s2, w) => s2 + w, 0)
      ), eye = 1 + ((roomByZone[zone] || {}).eye - 1 || 0) * day;
      return x > 0 && y > 0 ? Math.min(11, Math.max(0.8, (y / x) ** 0.95)) * eye : 1;
    }
    /** Дата: смесь запечённых отскоков двух опорных дат; окна с часами и привыкание глаза — по ней же. */
    setDate(day, quiet2 = false) {
      this.day = day;
      const pr = datePair(day), full = !!(this.chunks[pr.a] && this.chunks[pr.b]);
      this.hours = full ? blendHours(day) : bakeHours(EQ);
      if (!this.baked) {
        if (!quiet2) this.applyHour(this.hour);
        return;
      }
      const { a, b: b2, t } = full ? pr : { a: "eq", b: "eq", t: 0 }, A = this.chunks[a], B3 = this.chunks[b2], n2 = this.house.verts, mx = (k, v) => A[k * n2 + v] + (B3[k * n2 + v] - A[k * n2 + v]) * t + 0.5 | 0;
      const doors = this.parts ? [...this.parts].filter(([, p]) => p.light).map(([id, p]) => {
        const k = p.angle;
        for (const g2 of p.light) for (const q of g2) q.a.array.set(q.open);
        return [id, p, k];
      }) : [];
      this.zoneMean = {};
      const acc = {};
      for (const r of this.lit) {
        if (r.nobake) continue;
        const L = r.L.array, Q = r.Q.array, z = r.shell && roomByZone[r.zone] ? acc[r.zone] = acc[r.zone] || { m: new Float64Array(6), c: 0 } : null;
        for (let i = 0; i < r.count; i++) {
          const v = r.first + i;
          L[i * 4] = mx(0, v);
          L[i * 4 + 1] = mx(1, v);
          L[i * 4 + 2] = mx(6, v);
          for (let j = 0; j < 4; j++) Q[i * 4 + j] = mx(2 + j, v);
          if (z && i % 3 === 0) {
            z.m[0] += (L[i * 4] / 255) ** 2 * RANGE.sky;
            for (let j = 0; j < 4; j++) z.m[1 + j] += (Q[i * 4 + j] / 255) ** 2 * RANGE.sun;
            z.m[5] += (L[i * 4 + 2] / 255) ** 2 * RANGE.sun;
            z.c++;
          }
        }
        r.L.needsUpdate = r.Q.needsUpdate = true;
      }
      for (const [zn, o] of Object.entries(acc)) this.zoneMean[zn] = o.m.map((v) => v / Math.max(1, o.c));
      for (const [id, p, k] of doors) {
        this.twoLights(p);
        this.turnPart(id, k);
      }
      if (!quiet2) {
        this.applyHour(this.hour);
        this.stale = true;
      }
    }
    /** Погода и время года: облака, дождь, снег, иней, листва. w — из core/weather.js плюс wet, cover, frost, leaf, autumn, spring, ice. */
    setWeather(w) {
      this.wx = w;
      const g2 = this.G;
      g2.uRain.value = w.rain;
      g2.uWet.value = w.wet;
      g2.uSnow.value = w.cover;
      g2.uWind.value = w.wind;
      g2.uFrost.value = w.frost;
      g2.uLeaf.value = w.leaf;
      g2.uAutumn.value = w.autumn;
      g2.uSpring.value = w.spring;
      g2.uBloom.value = w.bloom;
      g2.uIce.value = w.ice;
      this.jets.visible = !w.ice;
      for (const m of this.ice || []) {
        m.userData.hidden = !(w.ice && w.cover > 0.4);
        m.visible = !m.userData.hidden;
      }
      this.applyHour(this.hour);
      this.precip.set(w, this.air.sky[1] * 4);
      this.stale = true;
    }
    /** Иней: бесшовный рисунок из tools/frost.c; картинка приходит после загрузки. */
    setFrost(img) {
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      c.getContext("2d").drawImage(img, 0, 0);
      const t = new THREE4.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE4.RepeatWrapping;
      t.generateMipmaps = true;
      t.minFilter = THREE4.LinearMipmapLinearFilter;
      t.needsUpdate = true;
      this.frostTex = this.frostTex || { value: null };
      this.frostTex.value = t;
    }
    /** Сквозняк: занавески в комнате с открытым окном колышутся по ветру. */
    setDraft(zone, v) {
      const d = this.drafts && this.drafts[zone];
      if (d) d.value = v;
    }
    /** Часть света, распакованная позже (дата, далёкая от сегодняшней). */
    addChunk(k, bytes) {
      if (!this.baked || this.chunks[k]) return;
      undelta(bytes, this.house.verts);
      this.chunks[k] = bytes;
      this.setDate(this.day);
    }
    /** Включить или погасить группу ламп (номер или имя). */
    setLamp(group, on2, instant = false) {
      const g2 = typeof group === "number" ? group : groupOf(group);
      if (g2 < 0) return;
      this.lampOn[g2] = on2 ? 1 : 0;
      if (instant) {
        this.lampLvl[g2] = this.lampOn[g2];
        this.updateLamps();
      }
      this.lampBusy = true;
    }
    lampState(group) {
      const g2 = typeof group === "number" ? group : groupOf(group);
      return g2 >= 0 && this.lampOn[g2] > 0.5;
    }
    updateLamps(time2 = 0) {
      const U = this.G.uGroup.value, k = this.air.lamp;
      for (let g2 = 0; g2 < GROUPS.length; g2++) {
        const f = this.flicker.has(g2) ? 0.88 + 0.12 * Math.sin(time2 * 11.3 + g2) * Math.sin(time2 * 6.1) : 1;
        U[g2] = this.lampLvl[g2] * k * f;
        this.glowU[g2].value = U[g2];
      }
    }
    /** Плавное включение ламп; отражения комнат переснимаются, когда свет в них изменился. */
    stepLamps(dt, time2) {
      let busy = false;
      for (let g2 = 0; g2 < GROUPS.length; g2++) {
        const d = this.lampOn[g2] - this.lampLvl[g2];
        if (!d) continue;
        const s2 = Math.sign(d) * dt / 0.6;
        this.lampLvl[g2] = Math.abs(d) <= Math.abs(s2) ? this.lampOn[g2] : this.lampLvl[g2] + s2;
        busy = true;
        if (this.lampLvl[g2] === this.lampOn[g2]) {
          const e = this.envs.get(GROUPS[g2]);
          if (e) e.mood = null;
        }
      }
      this.lampBusy = busy || [...this.flicker].some((g2) => this.lampLvl[g2] > 0);
      this.updateLamps(time2);
    }
    resize(w, h) {
      this.w = w;
      this.h = h;
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(w, h, false);
      this.cam.aspect = w / h;
      this.cam.updateProjectionMatrix();
    }
    /** Свет у опоры места: ближайшая запечённая вершина своей зоны, смотрящая туда же, куда поверхность. Запоминается по месту. */
    lightNear(key, p, zone, n2) {
      this.nearLight = this.nearLight || /* @__PURE__ */ new Map();
      if (this.nearLight.has(key)) return this.nearLight.get(key);
      let best = 0.9, L = null;
      const up = !n2 ? [0, 1, 0] : n2.length === 3 ? n2 : [n2[0], 0, n2[1]];
      for (const reach of [0.9, 3.5]) {
        best = reach;
        for (const m of this.scene.children) {
          if (!m.isMesh || m.userData.zone !== zone || !m.geometry.attributes.aLight) continue;
          const a = m.geometry.attributes.position, N2 = m.geometry.attributes.normal;
          for (let i = 0; i < a.count; i++) {
            const dx = a.getX(i) - p[0], dy = a.getY(i) - p[1], dz = a.getZ(i) - p[2];
            if (Math.abs(dx) > best || Math.abs(dz) > best || Math.abs(dy) > best) continue;
            if (N2.getX(i) * up[0] + N2.getY(i) * up[1] + N2.getZ(i) * up[2] < 0.7) continue;
            const d = Math.hypot(dx, dy, dz);
            if (d >= best) continue;
            const r = lightRecord(m.geometry, i);
            if (r[0] + r[2] + r[4] + r[5] + r[6] + r[7] + r[8] + r[9] + r[10] + r[11] < 24) continue;
            best = d;
            L = r;
          }
        }
        if (L) break;
      }
      L = L || [120, 128, 60, 0, 60, 60, 60, 60, 60, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      this.nearLight.set(key, L);
      return L;
    }
    /** Вещи дворца — экземпляры: одна сетка на тип вещи и материал, у каждого экземпляра свой запечённый свет места.
     * Ярлык — бумажная бирка на нитке, текст почерком; при вспоминании бирка пуста, у забытого дворца выцветает. */
    setPalace(list, { dust = false, fade = false } = {}) {
      for (const o of [...this.palace.children]) {
        this.palace.remove(o);
        o.traverse((q) => {
          if (q.isLine) q.geometry.dispose();
        });
      }
      for (const m of [...this.palaceTokens.children]) {
        this.palaceTokens.remove(m);
        m.geometry.dispose();
        m.dispose && m.dispose();
      }
      this.tokenGeo = this.tokenGeo || /* @__PURE__ */ new Map();
      this.tags = this.tags || /* @__PURE__ */ new Map();
      const keep = /* @__PURE__ */ new Set(), Y = new THREE4.Vector3(0, 1, 0), X = new THREE4.Vector3(1, 0, 0);
      const kinds = /* @__PURE__ */ new Map(), add = (token, rec, matrix, out2) => {
        const k = token + "|" + (out2 ? 1 : 0);
        if (!kinds.has(k)) kinds.set(k, { token, out: out2, rec: [], mx: [] });
        const q = kinds.get(k);
        q.rec.push(rec);
        q.mx.push(matrix);
      };
      const place2 = (pos, yaw, tilt = 0) => {
        const m = new THREE4.Matrix4(), q = new THREE4.Quaternion().setFromAxisAngle(Y, yaw);
        if (tilt) q.multiply(new THREE4.Quaternion().setFromAxisAngle(X, tilt));
        return m.compose(new THREE4.Vector3(...pos), q, new THREE4.Vector3(1, 1, 1));
      };
      for (const p of list) {
        const a = p.anchor || p.at, onWall = !!p.normal, out2 = !zoneById[p.zone] || zoneById[p.zone].floor === null, h = onWall ? 0.16 : tokenHeight(p.token), g2 = new THREE4.Group();
        const tag = onWall ? [a[0] + p.normal[0] * 0.2, a[1] + 0.34, a[2] + p.normal[1] * 0.2] : [a[0], a[1] + h + 0.26, a[2]];
        g2.userData = { at: tag, zone: p.zone, phase: a[0] + a[2] };
        if (p.token) {
          const yaw = onWall ? Math.atan2(p.normal[0], p.normal[1]) : p.yaw || 0;
          add(p.token, this.lightNear(p.id, a, p.zone, p.normal), place2(a, yaw), out2);
        }
        if (p.hand) {
          const hp = p.hand.p, hn = p.hand.n;
          add(
            "hand",
            this.lightNear(p.id + "|hand", hp, p.zone, hn),
            hn ? place2(hp, Math.atan2(hn[0], hn[1]), -Math.PI / 2) : place2(hp, (p.yaw || 0) + 0.5),
            out2
          );
        }
        const key = `tag|${p.shown ? p.label : ""}|${!!p.current}|${p.hue}|${fade}`;
        keep.add(key);
        if (!this.tags.has(key))
          this.tags.set(
            key,
            new THREE4.SpriteMaterial({
              map: paperTag(p.shown ? p.label : "", p.current, p.hue, fade),
              transparent: true,
              depthWrite: false,
              depthTest: false
            })
          );
        const s2 = new THREE4.Sprite(this.tags.get(key)), k = p.current ? 1.12 : 1;
        s2.userData = { w: 0.44 * k, h: 0.172 * k };
        s2.scale.set(s2.userData.w, s2.userData.h, 1);
        s2.center.set(0.5, 0.15);
        s2.position.set(...tag);
        s2.renderOrder = 6;
        s2.name = "tag";
        g2.add(s2);
        const top2 = onWall ? [a[0] + p.normal[0] * 0.04, a[1] + 0.06, a[2] + p.normal[1] * 0.04] : [a[0], a[1] + h * 0.9, a[2]], lg = new THREE4.BufferGeometry().setFromPoints([
          new THREE4.Vector3(...top2),
          new THREE4.Vector3(tag[0], tag[1] + 0.01, tag[2])
        ]);
        const line = new THREE4.Line(
          lg,
          this.thread || (this.thread = new THREE4.LineBasicMaterial({
            color: 5917240,
            transparent: true,
            opacity: 0.8,
            depthTest: false
          }))
        );
        line.name = "thread";
        line.renderOrder = 5;
        g2.add(line);
        this.palace.add(g2);
      }
      const bright = list.length ? list[0].bright ?? 1 : 1, suffix = dust ? "|dust" : "";
      const merged = /* @__PURE__ */ new Map(), nm = new THREE4.Matrix3(), v = new THREE4.Vector3();
      for (const { token, out: out2, rec, mx } of kinds.values()) {
        if (!this.tokenGeo.has(token)) this.tokenGeo.set(token, tokenMesh(token));
        for (const b2 of this.tokenGeo.get(token)) {
          const k = b2.mat + "|" + (out2 ? 1 : 0);
          if (!merged.has(k)) merged.set(k, { mat: b2.mat, out: out2, parts: [] });
          for (let i = 0; i < rec.length; i++) merged.get(k).parts.push({ b: b2, rec: rec[i], M: mx[i] });
        }
      }
      this.palaceStats = { tokens: list.filter((p) => p.token).length, hands: list.filter((p) => p.hand).length };
      for (const { mat, out: out2, parts } of merged.values()) {
        let nv = 0, ni = 0;
        for (const { b: b2 } of parts) {
          nv += b2.pos.length / 3;
          ni += b2.idx.length;
        }
        const P2 = new Float32Array(nv * 3), N2 = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni), A = Object.fromEntries(LIGHT_ATTRS.map((k) => [k, new Uint8Array(nv * 4)]));
        let o = 0, oi = 0;
        for (const { b: b2, rec, M: M2 } of parts) {
          nm.getNormalMatrix(M2);
          const c = b2.pos.length / 3;
          for (let i = 0; i < c; i++) {
            v.set(b2.pos[i * 3], b2.pos[i * 3 + 1], b2.pos[i * 3 + 2]).applyMatrix4(M2);
            P2.set([v.x, v.y, v.z], (o + i) * 3);
            v.set(b2.nor[i * 3], b2.nor[i * 3 + 1], b2.nor[i * 3 + 2]).applyMatrix3(nm).normalize();
            N2.set([v.x, v.y, v.z], (o + i) * 3);
            U[(o + i) * 2] = b2.uv[i * 2];
            U[(o + i) * 2 + 1] = b2.uv[i * 2 + 1];
            const f = bright * Math.sqrt(0.62 + 0.38 * (v.y * 0.5 + 0.5));
            LIGHT_ATTRS.forEach((name, j) => {
              for (let ch = 0; ch < 4; ch++) {
                const x = rec[j * 4 + ch];
                A[name][(o + i) * 4 + ch] = IDS.has(name) || name === "aLight" && ch === 1 ? x : Math.min(255, x * f);
              }
            });
          }
          for (let i = 0; i < b2.idx.length; i++) I[oi + i] = b2.idx[i] + o;
          o += c;
          oi += b2.idx.length;
        }
        const q = new THREE4.BufferGeometry();
        q.setAttribute("position", new THREE4.BufferAttribute(P2, 3));
        q.setAttribute("normal", new THREE4.BufferAttribute(N2, 3));
        q.setAttribute("uv", new THREE4.BufferAttribute(U, 2));
        q.setIndex(new THREE4.BufferAttribute(I, 1));
        for (const k of LIGHT_ATTRS) q.setAttribute(k, new THREE4.BufferAttribute(A[k], 4, !IDS.has(k)));
        const m = new THREE4.Mesh(q, this.material(mat, out2 ? "palaceOut" : "palace", out2, null, suffix));
        m.receiveShadow = true;
        m.name = parts.every((p) => p.b.key.includes("|hand|")) ? "hand" : "token";
        this.palaceTokens.add(m);
      }
      for (const [k, t] of this.tags)
        if (!keep.has(k)) {
          t.map.dispose();
          t.dispose();
          this.tags.delete(k);
        }
    }
    /** Пол подвала вырос на n рядов (дворцы, вспомненные целиком). marks — подписи черт посетителя по рядам.
     * Свет рядов — с последнего запечённого: пол, северная и южная стены, свод; дальше от фонаря — темнее. */
    setCellarRows(n2, marks2 = []) {
      if (this.grown) {
        this.scene.remove(this.grown);
        this.grown.traverse((q) => {
          if (q.isMesh) q.geometry.dispose();
        });
        this.grown = null;
      }
      if (n2 <= 0) return;
      const g2 = this.grown = new THREE4.Group(), fy = FLOORS[3].y, x0 = 4, at = (y, z) => [x0 + 0.35, fy + y, z];
      const ref = { up: at(0, -2.2), down: at(2.9, -2), north: at(1.2, -1.02), south: at(1.2, -6.93) }, L = {
        up: this.lightNear("cellar|up", ref.up, "cellar", [0, 1, 0]),
        down: this.lightNear("cellar|down", ref.down, "cellar", [0, -1, 0]),
        north: this.lightNear("cellar|n", ref.north, "cellar", [0, 0, -1]),
        south: this.lightNear("cellar|s", ref.south, "cellar", [0, 0, 1])
      };
      const lamp = [4.85, fy + 0.3, -2.45], dist = (p) => Math.hypot(p[0] - lamp[0], p[1] - lamp[1], p[2] - lamp[2]), fall = (p, r) => Math.min(1, ((dist(r) + 2) / (dist(p) + 2)) ** 2);
      for (const b2 of cellarRows(n2)) {
        const q = new THREE4.BufferGeometry(), N2 = b2.nor, P2 = b2.pos, c = P2.length / 3;
        q.setAttribute("position", new THREE4.BufferAttribute(b2.pos, 3));
        q.setAttribute("normal", new THREE4.BufferAttribute(b2.nor, 3));
        q.setAttribute("uv", new THREE4.BufferAttribute(b2.uv, 2));
        q.setIndex(new THREE4.BufferAttribute(b2.idx, 1));
        const A = Object.fromEntries(LIGHT_ATTRS.map((k) => [k, new Uint8Array(c * 4)]));
        for (let i = 0; i < c; i++) {
          const ny = N2[i * 3 + 1], nz = N2[i * 3 + 2], side = ny > 0.5 ? "up" : ny < -0.5 ? "down" : nz < -0.5 ? "north" : nz > 0.5 ? "south" : "up", rec = L[side], k = Math.sqrt(fall([P2[i * 3], P2[i * 3 + 1] + fy, P2[i * 3 + 2]], ref[side])) * (side !== "up" || ny > 0.5 ? 1 : 0.55);
          LIGHT_ATTRS.forEach((a, j) => {
            for (let ch = 0; ch < 4; ch++) {
              const v = rec[j * 4 + ch];
              A[a][i * 4 + ch] = IDS.has(a) || a === "aLight" && ch === 1 ? v : Math.min(255, v * k);
            }
          });
        }
        for (const k of LIGHT_ATTRS) q.setAttribute(k, new THREE4.BufferAttribute(A[k], 4, !IDS.has(k)));
        const m = new THREE4.Mesh(q, this.material(b2.mat, "cellar", false));
        m.position.y = fy;
        m.receiveShadow = true;
        g2.add(m);
      }
      for (let k = 0; k < n2; k++) {
        VISITOR_MARKS[k] = marks2[k] || "";
        const t = this.textures("chalkV" + k);
        if (t.map && t.map.image && t.map.image.getContext) {
          visitorChalk(t.map.image, k);
          t.map.needsUpdate = true;
        }
        const r = rowMark(k), w = 0.42, q = new THREE4.PlaneGeometry(r.z1 - r.z0, w);
        q.rotateX(-Math.PI / 2);
        q.rotateY(Math.PI / 2);
        shadeLight(q, L.up, () => Math.sqrt(fall([r.x, r.y, (r.z0 + r.z1) / 2], ref.up)));
        const m = new THREE4.Mesh(q, this.material("chalkV" + k, "cellar", false));
        m.position.set(r.x, r.y, (r.z0 + r.z1) / 2);
        m.name = "mark";
        g2.add(m);
      }
      this.scene.add(g2);
      this.renderer.shadowMap.needsUpdate = true;
    }
    /** Видна ли зона из нынешней (для вещей дворца). */
    sees(zone) {
      return !this.seen || this.seen.has(zone + "|items") || this.seen.has(zone + "|shell");
    }
    /** Пол под точкой: для ладони у настенной вещи. */
    floorUnder(a, zone) {
      const z = zoneById[zone];
      return z && z.floor !== null ? FLOORS[z.floor].y : 0;
    }
    /** Глаз привыкает к свету: снаружи и внутри разная экспозиция; snap — без привыкания. */
    adapt(pose, zone, dt, snap) {
      const m = this.air, k = pose.mode === "plan" ? "plan" : pose.mode === "visit" && zone && indoor(zone) ? "in" : "out", e = this.G.uExposure;
      this.G.uOutK.value = k === "plan" ? m.planOut : 1;
      const goal = m[k] * (k === "in" ? this.gain(zone) : 1);
      if (Math.abs(e.value / goal - 1) < 4e-3) {
        e.value = goal;
        return false;
      }
      e.value = snap ? goal : e.value * (goal / e.value) ** (1 - Math.exp(-dt * 2.6));
      return true;
    }
    /** Скрыть слои зон, которых из зоны посетителя не видно ни через один проём (bake/pvs.json). */
    cull(zone) {
      const key = this.pvs && zone && this.pvs[zone] ? zone : null;
      if (key === this.culled) return;
      this.culled = key;
      const set = this.seen = key ? new Set(this.pvs[key]) : null;
      for (const m of this.scene.children)
        if (m.isMesh && m.userData.layer)
          m.visible = !m.userData.hidden && (!set || set.has(m.userData.zone + "|" + m.userData.layer) || m.userData.layer === "ice");
      this.keys.visible = !set || set.has("living|items");
      this.games.board.visible = this.games.sheet.visible = !set || set.has("study|items");
    }
    setView(pose) {
      const S5 = this.sections, plan2 = pose.mode === "plan", cut2 = plan2 ? SECTIONS[pose.floor] : null, floor = plan2 ? pose.floor : -1;
      this.camera = pose.mode === "plan" ? this.top : this.cam;
      S5.visible = plan2;
      if (plan2)
        S5.children.forEach((g2) => {
          g2.visible = g2.userData.floor === floor;
        });
      this.sky.visible = !plan2;
      this.flames.visible = (!plan2 || !!cut2) && !this.fireOff;
      const N2 = this.G.uCutN.value;
      if (cut2) {
        N2.set(cut2.axis === "x" ? -cut2.look : 0, 0, cut2.axis === "z" ? -cut2.look : 0);
        this.G.uCut.value = -cut2.look * cut2.at;
      } else {
        N2.set(0, 1, 0);
        this.G.uCut.value = plan2 ? FLOORS[floor].y + 1.3 : 1e9;
      }
      if (plan2) {
        const a = this.w / this.h, h = Math.max(pose.size, pose.size * (cut2 ? 2.15 : 1.22) / a) / 2, t = this.top;
        t.left = -h * a;
        t.right = h * a;
        t.top = h;
        t.bottom = -h;
        if (cut2) {
          const c = cut2.center, y = c[1] - pose.z;
          if (cut2.axis === "x") {
            t.position.set(cut2.at - cut2.look * 20, y, c[0] - pose.x);
            t.rotation.set(0, Math.PI / 2, 0);
          } else {
            t.position.set(c[0] - pose.x, y, cut2.at - cut2.look * 20);
            t.rotation.set(0, Math.PI, 0);
          }
        } else {
          t.position.set(pose.x, 30, pose.z);
          t.rotation.set(-Math.PI / 2, 0, 0);
        }
        t.updateProjectionMatrix();
      } else {
        const c = this.cam;
        c.position.set(...pose.pos);
        c.rotation.set(pose.pitch, pose.yaw, 0);
        const portrait2 = this.h > this.w ? Math.min(82, pose.fov * 1.28) : pose.fov;
        if (c.fov !== portrait2 || c.near !== (pose.mode === "orbit" ? 1 : 0.08)) {
          c.fov = portrait2;
          c.near = pose.mode === "orbit" ? 1 : 0.08;
          c.updateProjectionMatrix();
        }
        this.sky.position.set(...pose.pos);
        if (this.shift) c.setViewOffset(this.w, this.h, 0, this.h * this.shift, this.w, this.h);
        else if (c.view) {
          c.clearViewOffset();
        }
      }
      this.camera.updateMatrixWorld(true);
    }
    snapDoors() {
      this.doors = this.doorGoal;
      this.leaves[0].rotation.y = this.doors * 1.62;
      this.leaves[1].rotation.y = -this.doors * 1.62;
      this.renderer.shadowMap.needsUpdate = true;
    }
    /** Экранная точка для метки: { x, y, front }. */
    project(p) {
      const v = V3(p).project(this.camera), d = V3(p).applyMatrix4(this.camera.matrixWorldInverse).z;
      return {
        x: (v.x + 1) / 2 * this.w,
        y: (1 - v.y) / 2 * this.h,
        front: d < -0.05 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1,
        dist: -d
      };
    }
    /** Нужен ли постоянный рендер: видны вода, огонь или движется дверь. */
    live(pose, zone) {
      if (pose.mode === "plan") return !!SECTIONS[pose.floor] || this.lampBusy;
      if (this.lampBusy || Object.values(this.drafts || {}).some((d) => d.value > 0) || this.precip.rain.visible || this.precip.snow.visible || this.wx && (this.wx.storm > 0.3 || this.wx.wind > 0.3))
        return true;
      if (this.doors !== this.doorGoal || this.palaceOn && this.palace.children.length || [...this.taps.values()].some((t) => t.on))
        return true;
      for (const p of this.parts.values())
        if (p.spin || p.swing || p.goal !== p.angle && (p.def.kind === "door" || p.def.kind === "slide")) return true;
      if (this.games.anim.length || this.games.flip || this.playing && zone === "attic") return true;
      if (pose.mode === "orbit") return Math.cos(pose.yaw) > -0.2;
      return zone === "court" || zone === "portico" || zone === "living" || zone === "bath" || zone === "garden" || zone === "terrace" || zone === "side" || zone === "balcony-front" || zone === "foyer" && pose.pos[0] < 0;
    }
    render(time2, dt) {
      this.moveParts(dt);
      this.games.step(dt);
      this.G.uTime.value = time2;
      if (this.doors !== this.doorGoal) {
        const d = Math.sign(this.doorGoal - this.doors) * dt * 0.9;
        this.doors = Math.abs(this.doorGoal - this.doors) <= Math.abs(d) ? this.doorGoal : this.doors + d;
        const a = this.doors * this.doors * (3 - 2 * this.doors) * 1.62;
        this.leaves[0].rotation.y = a;
        this.leaves[1].rotation.y = -a;
        this.renderer.shadowMap.needsUpdate = true;
      }
      this.stepLamps(dt, time2);
      this.stepStorm(dt, time2);
      this.precip.step(time2, this.camera.position);
      const k = this.fire.userData.k;
      this.fire.intensity = k * (1.5 + 0.18 * Math.sin(time2 * 9.1) + 0.14 * Math.sin(time2 * 14.7 + 1) + 0.1 * Math.sin(time2 * 5.3));
      this.palace.children.forEach((g2) => {
        const t = g2.children[0];
        if (t && t.isSprite) {
          const k2 = Math.min(2.6, Math.max(1, t.position.distanceTo(this.camera.position) / 3.5));
          t.scale.set(t.userData.w * k2, t.userData.h * k2, 1);
          g2.userData.k = k2;
        }
      });
      this.renderer.render(this.scene, this.camera);
    }
    /** Гроза: редкие вспышки, небо и комнаты на миг светлеют; onThunder(задержка) — для звука. */
    stepStorm(dt, time2) {
      const w = this.wx, S5 = this.skyU;
      if (!w || w.storm < 0.3) {
        if (this.flash) {
          this.flash = 0;
          S5.uFlash.value = 0;
          this.G.uSky.value.set(...this.skyBase);
        }
        return;
      }
      if (!this.flash && Math.random() < dt * 0.09 * w.storm) {
        this.flash = 1;
        this.flashT = time2;
        if (this.onThunder) this.onThunder(0.8 + Math.random() * 3);
      }
      if (this.flash) {
        const a = time2 - this.flashT, k = a < 0.08 ? 1 : a < 0.16 ? 0.3 : a < 0.24 ? 0.9 : Math.max(0, 1 - (a - 0.24) / 0.25);
        S5.uFlash.value = k * 0.9;
        this.G.uSky.value.set(...this.skyBase.map((v) => v * (1 + 7 * k)));
        if (a > 0.5) {
          this.flash = 0;
          S5.uFlash.value = 0;
          this.G.uSky.value.set(...this.skyBase);
        }
      }
    }
    stats() {
      const i = this.renderer.info;
      return {
        calls: i.render.calls,
        triangles: i.render.triangles,
        geometries: i.memory.geometries,
        textures: i.memory.textures,
        vertices: this.house.verts,
        baked: this.baked,
        quality: this.quality,
        dpr: this.dpr
      };
    }
  };
  function paperTag(text, current, hue, fade) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 200;
    const x = c.getContext("2d"), r = 22, W4 = 500, H3 = 140, y0 = 50;
    x.save();
    x.translate(6, y0);
    x.beginPath();
    x.moveTo(40, 0);
    x.lineTo(W4 - r, 0);
    x.arcTo(W4, 0, W4, r, r);
    x.lineTo(W4, H3 - r);
    x.arcTo(W4, H3, W4 - r, H3, r);
    x.lineTo(40, H3);
    x.lineTo(0, H3 - 40);
    x.lineTo(0, 40);
    x.closePath();
    x.shadowColor = "rgba(0,0,0,.35)";
    x.shadowBlur = 8;
    x.fillStyle = fade ? "#cfc8b8" : "#efe5cf";
    x.fill();
    x.shadowBlur = 0;
    x.lineWidth = current ? 7 : 2;
    x.strokeStyle = current ? `hsl(${hue} 60% 42%)` : "rgba(120,96,70,.6)";
    x.stroke();
    x.beginPath();
    x.arc(30, H3 / 2, 9, 0, 7);
    x.fillStyle = "#6a5a48";
    x.fill();
    x.restore();
    if (text) {
      x.fillStyle = fade ? "rgba(60,48,36,.38)" : "#2b2118";
      x.textBaseline = "middle";
      let size = 74;
      const fit = () => {
        x.font = `${size}px "Caveat", "Neucha", cursive`;
        return x.measureText(text).width;
      };
      while (fit() > 430 && size > 36) size -= 4;
      if (fit() > 430) {
        const words = text.split(" "), lines = [""];
        for (const w of words) {
          const t = lines[lines.length - 1] ? lines[lines.length - 1] + " " + w : w;
          if (x.measureText(t).width <= 430 || !lines[lines.length - 1]) lines[lines.length - 1] = t;
          else lines.push(w);
        }
        lines.slice(0, 2).forEach(
          (t, i) => x.fillText(t + (i === 1 && lines.length > 2 ? "…" : ""), 66, y0 + H3 / 2 + (i - 0.5) * size * 0.95, 430)
        );
      } else x.fillText(text, 66, y0 + H3 / 2 + 4, 430);
    }
    const q = new THREE4.CanvasTexture(c);
    q.anisotropy = 4;
    return q;
  }

  // src/ui/plan.js
  var n = (v) => +v.toFixed(2);
  var rect = (x0, z0, x1, z1, c, a = "") => `<rect class="${c}" x="${n(x0)}" y="${n(z0)}" width="${n(x1 - x0)}" height="${n(z1 - z0)}" ${a}/>`;
  function planSvg(floor, { interactive = true, labels = true } = {}) {
    let s2 = "";
    const zones = ZONES.filter(
      (z) => z.floor === floor || floor === 0 && z.floor === null && z.id !== "garden" && z.id !== "court" && z.id !== "side"
    );
    if (floor === 0) {
      s2 += rect(-9, -12.7, 9, -9.375, "p-out") + rect(-4.7, 9.375, 4.7, 12.4, "p-out");
      for (let i = 0; i < 5; i++)
        s2 += `<path class="p-step" d="M-3.6 ${12.4 + i * 0.34}H3.6M-2.2 ${-12.7 - i * 0.34}H2.2"/>`;
      for (const x of COLUMNS.xs) s2 += `<circle class="p-ink" cx="${x}" cy="${COLUMNS.z}" r=".34"/>`;
    }
    for (const z of zones) {
      const [x0, z0, x1, z1] = z.rect, r = z.id === "portico" ? [x0, z0, x1, 12.4] : z.id === "terrace" ? [x0, -12.7, x1, z1] : [x0, z0, x1, z1];
      s2 += rect(...r, "p-zone", `data-zone="${z.id}" data-stage="${z.stage}"${interactive ? "" : ""}`);
    }
    if (floor === 1) s2 += rect(VOID.x0, VOID.z0, VOID.x1, VOID.z1, "p-void");
    if (floor < 2) {
      const st = STAIR;
      for (let i = 0; i <= 21; i++) {
        const z = i <= 10 ? st.startZ - i * st.tread : st.landingTo - (i - 11) * st.tread;
        s2 += `<path class="p-step" d="M-1.2 ${n(z)}H1.2"/>`;
      }
      s2 += `<path class="p-arrow" d="M0 ${st.startZ - 0.2}V${st.endZ + 0.5}m-.35 .5l.35 -.5l.35 .5"/>`;
    }
    if (floor > 0) {
      const p = SPIRAL;
      s2 += `<circle class="p-void" cx="${p.x}" cy="${p.z}" r="${p.r}"/>`;
      for (let i = 0; i <= 12; i++) {
        const a = (p.from - p.turn * i / 12) * Math.PI / 180;
        s2 += `<path class="p-step" d="M${p.x} ${p.z}L${n(p.x + Math.cos(a) * p.r)} ${n(p.z + Math.sin(a) * p.r)}"/>`;
      }
    }
    for (const w of WALLS.filter((q) => q.floor === floor)) {
      const seg = (a, b2, c2, t = w.t) => w.axis === "x" ? rect(a, w.at - t / 2, b2, w.at + t / 2, c2) : rect(w.at - t / 2, a, w.at + t / 2, b2, c2);
      let c = w.from;
      for (const o of OPENINGS.filter((q) => q.wall === w.id).sort((a, b2) => a.at - b2.at)) {
        if (o.at - o.w / 2 > c) s2 += seg(c, o.at - o.w / 2, "p-ink");
        if (o.type === "window") s2 += seg(o.at - o.w / 2, o.at + o.w / 2, "p-win", 0.12);
        c = o.at + o.w / 2;
      }
      s2 += seg(c, w.to, "p-ink");
    }
    if (labels)
      for (const z of zones) {
        if (z.id === "portico" || z.id === "terrace" || z.out) continue;
        const [x0, z0, x1, z1] = z.rect;
        const y = z.id === "landing" ? -6.4 : z.id === "foyer" ? 7.6 : (z0 + z1) / 2;
        s2 += `<text x="${(x0 + x1) / 2}" y="${y}">${z.title.split(" ").map((w, i, a) => a.length > 1 ? `<tspan x="${(x0 + x1) / 2}" dy="${i ? 1.1 : -0.3}">${w}</tspan>` : w).join("")}</text>`;
      }
    return `<svg class="plan" data-floor="${floor}" viewBox="-13.4 -15 26.8 30" role="img" aria-label="План: ${FLOORS[floor].title}">${s2}<g class="p-you" hidden><path d="M0 0L-1.6 -3.4A3.8 3.8 0 0 1 1.6 -3.4Z"/><circle r=".55"/></g></svg>`;
  }
  function placeYou(svg, pos, yaw, on2) {
    const g2 = svg.querySelector(".p-you");
    if (!g2) return;
    g2.toggleAttribute("hidden", !on2);
    if (on2)
      g2.setAttribute(
        "transform",
        `translate(${n(Math.max(-13, Math.min(13, pos[0])))} ${n(Math.max(-14.5, Math.min(14.5, pos[2])))}) rotate(${n(-yaw * 180 / Math.PI)})`
      );
  }

  // src/story/texts.js
  var HANDS = {
    aureli: {
      name: "Теодоро Аурели",
      font: '"Marck Script", cursive',
      size: 27,
      ink: "#2a1a10",
      paper: "#eee2c4",
      years: "строитель, 1921"
    },
    irena: {
      name: "Ирена Вальд",
      font: '"Bad Script", cursive',
      size: 24,
      ink: "#24203a",
      paper: "#efe7d2",
      years: "1934–1951"
    },
    hartley: {
      name: "Сэмюэл Хартли",
      font: '"Caveat", cursive',
      size: 30,
      ink: "#1f2b3c",
      paper: "#e9e4d0",
      years: "1951–1966"
    },
    nina: {
      name: "Нина Ершова",
      font: '"Courier New", Courier, monospace',
      size: 20,
      ink: "#1d1b1a",
      paper: "#f1ede2",
      years: "1966–1989",
      typed: true
    },
    javier: {
      name: "Хавьер Сольер",
      font: '"Neucha", cursive',
      size: 27,
      ink: "#14243a",
      paper: "#f3f0e6",
      years: "1989–2008"
    },
    lin: { name: "Лин Мэй", font: '"Caveat", cursive', size: 31, ink: "#173a6a", paper: "#f6f2e8", years: "2008–2025" },
    house: {
      name: "без подписи",
      font: '"Marck Script", cursive',
      size: 28,
      ink: "#3a2614",
      paper: "#ece0c2",
      years: ""
    }
  };
  var DOCS = [
    // ── I. «Будто хозяин вышел»
    {
      id: "lin-kitchen",
      item: "kitchen-note",
      hand: "lin",
      title: "Записка на кухонном столе",
      act: 1,
      text: `Молоко в леднике. То есть в холодильнике — но Хавьер упорно звал его ледником, и теперь я тоже.

Хлеб в нижнем ящике. Он не черствеет. Не спрашивай почему, я перестала спрашивать на второй год.

Кран над мойкой капает. Это не поломка.

Чайник свистит громко — не пугайся.

За ворота ночью не ходи. Днём можно, только смысла нет.

Л.`
    },
    {
      id: "javier-repairs",
      item: "kitchen-pantry",
      hand: "javier",
      title: "Журнал починок на дверце кладовой",
      act: 1,
      text: `Журнал починок. Х. С.

1991, март. Кухонный кран — сменил прокладку. Капает.
1991, апрель. Кран — новая прокладка, своя, вырезал из сапога. Капает.
1994. Кран — заменил целиком, нашёл новый в кладовой, хотя вчера его там не было. Капает.
1996. Проводка на чердаке — сделал. Работает.
1999. Кран — сдаюсь. Он не сломан. Он так помнит.
2003. Новая плита. Где взял — не скажу, сам не знаю.
2006. Лампочка в фойе. Перегорела в 1934 году, если верить Ирене. Заменил.`
    },
    {
      id: "irena-record",
      item: "attic-gramophone",
      hand: "irena",
      title: "Надпись на конверте пластинки",
      act: 1,
      text: `И. С. Бах. Прелюдия до мажор, «Хорошо темперированный клавир», том I.

Не ставить больше трёх раз подряд: на четвёртый она начинает играть сама, и тогда её не остановить до утра.

Игла новая. Пластинки не царапаются. Здесь вообще ничего не стирается, кроме того, что забыто.

И. В.`
    },
    {
      id: "clock-face",
      item: "dining-clock",
      hand: "aureli",
      title: "Гравировка на циферблате",
      act: 1,
      text: `Под цифрой XII, мелко, гравёрскими буквами:

HORA EST QVAM MEMORIA TENET

Ниже, карандашом, по краю циферблата:

«Час — тот, что удерживает память». Перевела как могла. И не сверяйтесь с ними: они идут верно, но показывают какой-то свой час, каждый день другой. — Н. Е.`
    },
    {
      id: "sundial",
      item: "sundial",
      hand: "aureli",
      title: "Надпись на солнечных часах",
      act: 1,
      text: `По краю бронзового круга:

SERENAS TANTVM NVMERO — «Считаю только ясные часы».

А ниже, гвоздём по зелёной патине, кто-то нацарапал:

«Здесь все часы ясные. Кроме тех, что в столовой».`
    },
    {
      id: "nina-manuscript-1",
      item: "study-typist",
      hand: "nina",
      title: "Рукопись у машинки, лист первый",
      act: 1,
      text: `ГЛАВА ПЕРВАЯ

Я приехала сюда в октябре шестьдесят шестого — то есть не приехала. Я заснула в электричке на Зеленогорск, с книжкой на коленях. Книжка была английская, по работе: я переводила тогда для «Прогресса» скучнейший трактат об устройстве памяти. Сорок страниц о методе мест.

Проснулась я в кресле, в доме, где пахло воском и яблоками. На столике горела лампа. Рядом лежала записка английским почерком, только написана она была по-русски. Я прочла её дважды, а потом заплакала — не от страха, а потому что в записке было моё имя, а я его ещё никому не называла.

Записки той больше нет. Я её помню. Здесь этого достаточно.`
    },
    // ── II. «Слишком много почерков»
    {
      id: "irena-rules",
      item: "piano",
      hand: "irena",
      title: "Правила хранителя",
      act: 2,
      text: `Правила — для того, кто будет после меня.

1. Каждый вечер обходи комнаты. Не обязательно все, но одну и ту же не пропускай два вечера подряд. В комнате, где давно никого не было, дом гасит свет: он не держит его там, где не знает, есть ли кто-нибудь. Если не входить ещё дольше, она начинает себя забывать — до этого я ни одну не доводила.

2. Зажигай свет там, где ты есть. Так дому легче понять, где ты.

3. Не считай дни по часам в столовой. Они идут верно, но не всегда в одну сторону.

4. Играй. Неважно, хорошо ли. Дом слушает — в этом я уверена так же, как в том, что «ля» первой октавы — четыреста сорок колебаний.

5. Если найдёшь то, чего вчера не было, не удивляйся. То есть удивляйся, но недолго.

6. Пиши. Тот, кто придёт после тебя, будет так же растерян, как ты сейчас.

И. В. Вена — здесь. 1936`
    },
    {
      id: "hartley-map",
      item: "estate-map",
      hand: "hartley",
      title: "Пометки на карте усадьбы",
      act: 2,
      text: `План снят шагами, 1957. Мой шаг — 0,78 м, проверен по длине фасада.

Граница тумана не стоит на месте. В ясные дни она отступает шагов на тридцать. В дни, когда в доме никто не ходит по комнатам, — подступает. Неделю после ухода Ирены туман стоял у самой беседки, и я впервые испугался всерьёз.

Горы на востоке не становятся ближе, сколько ни иди. На карте я их не нанёс: не знаю, где они.

Дорога за воротами — см. записку Х. С. (это пишу я, Н. Е., в 1974 году, поверх Хартли: записки Х. С. ещё нет, но я уверена, что она будет. Здесь бывает и так).`
    },
    {
      id: "hartley-sky",
      item: "scope-journal",
      hand: "hartley",
      title: "Журнал наблюдений, 14 ноября 1952",
      act: 2,
      night: true,
      text: `14 ноября 1952. Ясно, ветер слабый.

Сатурн высоко над садом, кольцо раскрыто. Юпитер на градус южнее. Всё в точности как в записи Т. А. от 18 сентября 1921 года.

Проверил по альманаху, который чудом нашёлся в моём саквояже. В сентябре 1921 года Юпитер и Сатурн действительно сошлись в Деве — но стояли в шести градусах от Солнца. Ночью их нельзя было увидеть ни из Виченцы, ни откуда угодно.

А здесь они светят всю ночь. И не сдвигаются: ни в 23:40, ни в 3:10, ни через год. Небо над домом не вращается.

Луна при этом ходит исправно: восходит, заходит, меняет фазы. Солнце тоже. Как будто кто-то помнил ту ночь целиком, а дни — по отдельности.

Вывод для себя: небо здесь не настоящее. Оно запомненное. И запомнил его человек, который очень хотел увидеть то, чего увидеть не мог.

Записывать ли это? Записываю. С. Х.`
    },
    {
      id: "hartley-moon",
      item: "scope-journal",
      hand: "hartley",
      title: "Журнал наблюдений, 3 марта 1958",
      act: 2,
      night: true,
      after: ["hartley-sky"],
      text: `3 марта 1958. Луна в первой четверти, у края — гора Пико, отчётливо.

Сверил фазу с календарём в моей записной книжке — английским, лондонским. Совпадает. С календарём дома — нет: в доме сегодня, если верить часам в столовой, осень.

Отсюда гипотеза: Луна и Солнце здесь идут по времени того, кто держит дом. По моему. Небо — по времени того, кто его построил. Дом, значит, — место, где два времени сходятся и не мешают друг другу.

Миссис Вальд сказала бы, что это два голоса в фуге. Я не музыкант. Я учитель географии из Хаддерсфилда. Но фугу я, кажется, понял.`
    },
    {
      id: "javier-road",
      item: "portico-note",
      hand: "javier",
      title: "Карточка у двери",
      act: 2,
      text: `Тому, кто найдёт.

Дорога за воротами ведёт к воротам. Я проверил это одиннадцать раз: пешком, бегом, на велосипеде (он и сейчас стоит у перголы на боковой дорожке) и с клубком бечёвки. Бечёвка вернулась ко мне с другой стороны, натянутая, без единого узла.

Горы не становятся ближе. Я шёл к ним два дня.

Это не тюрьма: ворота не заперты. Просто снаружи нет ничего, кроме дороги обратно.

Х. С., инженер.

P. S. Свет на чердаке провёл я. Розетки тоже. Не благодари.`
    },
    {
      id: "nina-margins",
      item: "library-lectern",
      hand: "nina",
      title: "Пометки на полях фолианта",
      act: 2,
      text: `На полях, карандашом, мелко:

ПЕРЕВОД МОЙ, С ГРЕЧЕСКОГО. СЛОВАРЬ ВЕЙСМАНА НАШЁЛСЯ НА ВТОРОЙ ПОЛКЕ, ХОТЯ Я ЕГО СЮДА НЕ ПРИНОСИЛА.

МАРК АВРЕЛИЙ ПИСАЛ «К СЕБЕ». МЫ ЗДЕСЬ ВСЕ ПИШЕМ К СЕБЕ — И ЕЩЁ К ТОМУ, КТО ПРИДЁТ. НЕ УВЕРЕНА, ЧТО ЭТО РАЗНЫЕ ЛЮДИ.

Т. А. ПОДЧЕРКНУЛ В КНИГЕ ВТОРОЙ: «ВСЁ, ЧТО СЛУЧАЕТСЯ, СЛУЧАЕТСЯ СПРАВЕДЛИВО». А РЯДОМ ДОПИСАЛ ЧЕРНИЛАМИ: «И ВСЁ, ЧТО ПОМНЯТ, — ЕСТЬ».

Н. Е., 1971`
    },
    {
      id: "nina-manuscript-2",
      item: "study-typist",
      hand: "nina",
      title: "Рукопись у машинки, лист второй",
      act: 2,
      after: ["nina-manuscript-1"],
      text: `ГЛАВА ВТОРАЯ

Машинку я нашла на третий день. «Москва-4», с моей собственной царапиной на каретке — я поставила её в шестьдесят втором, уронив на машинку чайную ложку. То есть это была не похожая машинка. Это была моя.

Я долго думала, что это значит, и придумала так. Дом не даёт новых вещей. Он даёт те, которые ты хорошо помнишь. Если вещь здесь появилась, значит, кто-то держал её в памяти так крепко, что она стала настоящей.

Хавьер потом скажет, что плита появилась сама. Я ему не поверю, а потом вспомню машинку и поверю.

(Хавьера ещё нет. Он будет. Я это знаю так же, как знаю, что перевод мой хорош.)`
    },
    {
      id: "lin-chess",
      item: "study-chess",
      hand: "lin",
      title: "Карточка под шахматной доской",
      act: 2,
      text: `Партия по переписке. Одна партия на всех, один ход в год.

1. e4 — Т. А., 1922. 1… c5 — И. В., 1934.
2. Кf3 — И. В., 1935 (играла за обоих, пока никого не было).
Потом Хартли, потом Нина: у Нины получились очень упрямые чёрные.
Хавьер сделал три хода, а в четвёртый год сказал, что шахматы — это тот же кран, только честнее.

Мой последний ход — 26… Фd7, январь 2025.

Доска на столе — для тебя, там играет дом. Наша партия записана здесь и продолжается здесь. Ход белых. Не спеши.

Л. М.`
    },
    // ── письма в почтовом ящике: по одному на каждый новый день посещения
    {
      id: "mail-hartley",
      item: "mailbox",
      hand: "hartley",
      title: "Открытка из почтового ящика",
      act: 2,
      visit: 1,
      text: `Дорогой незнакомец!

Пишу на открытке, потому что в столе их сотня — все с видом Хаддерсфилда, которого здесь нет, — а адресатов ни одного. Одну отдаю тебе.

Почтовый ящик у ворот работает. Не спрашивай, как: я сорок раз заглядывал в него пустым, а на сорок первый нашёл письмо от миссис Вальд, которая к тому времени уже ушла. Письма здесь приходят не по адресу, а по времени: тогда, когда их пора прочесть.

Загляни сюда завтра. И послезавтра.

С наилучшими пожеланиями, С. Хартли, 1953`
    },
    {
      id: "mail-irena",
      item: "mailbox",
      hand: "irena",
      title: "Письмо из почтового ящика",
      act: 2,
      visit: 2,
      text: `Тому, кто будет.

Я пришла сюда в марте тридцать четвёртого — заснула за роялем в пустом зале консерватории, после урока, на третьей части сонаты. Проснулась за этим роялем.

Иногда мне кажется, что дом спас меня от чего-то, чего я так никогда и не узнаю. Что-то там, снаружи, должно было случиться — с городом, с моими учениками, со мной. Я не спрашиваю. Если спрошу, дом, может быть, ответит, а я не уверена, что хочу знать.

Не бойся тишины. Тишина здесь — это не пустота. Это пауза, а паузу я всегда считала частью музыки.

И. В., 1940`
    },
    {
      id: "mail-javier",
      item: "mailbox",
      hand: "javier",
      title: "Письмо из почтового ящика",
      act: 2,
      visit: 3,
      text: `Как не сойти с ума. Инструкция. Х. С., 1997.

1. Режим. Вставай в одно и то же время, даже если часы в столовой показывают другое.
2. Работа руками. Что-нибудь чини. Сломанного здесь мало, зато всё можно сделать лучше.
3. Не пытайся выйти, пока не прочтёшь всё, что тут лежит. Потом можешь. Потом не захочешь.
4. Ешь горячее. Хлеб не черствеет, но горячий суп всё равно лучше.
5. Разговаривай вслух. Дом не отвечает, но слушает. Ирена права.
6. Если очень тоскливо — открой окно в библиотеке. Там всегда пахнет дождём, даже когда его нет.`
    },
    {
      id: "mail-nina",
      item: "mailbox",
      hand: "nina",
      title: "Письмо из почтового ящика",
      act: 2,
      visit: 4,
      text: `ВЫ, НАВЕРНОЕ, ЗАМЕТИЛИ, ЧТО ВСЕ БУМАГИ ЗДЕСЬ ПО-РУССКИ.

КОГДА Я ПРИШЛА, БЫЛО ТАК ЖЕ. ХАРТЛИ ПИСАЛ ПО-АНГЛИЙСКИ, ИРЕНА ПО-НЕМЕЦКИ, Т. А. ПО-ИТАЛЬЯНСКИ И НЕМНОГО ПО-ЛАТЫНИ. Я ЭТО ЗНАЮ ТОЧНО: В ПЕРВЫЙ ДЕНЬ, КОГДА Я ОТКРЫЛА ЖУРНАЛ НАБЛЮДЕНИЙ, БУКВЫ НА МОИХ ГЛАЗАХ ПЕРЕСТРАИВАЛИСЬ, КАК СТРОЙ ПТИЦ.

ДОМ ГОВОРИТ НА ЯЗЫКЕ ТОГО, КТО ЕГО ДЕРЖИТ. ДЛЯ ПЕРЕВОДЧИКА ЭТО ОДНОВРЕМЕННО ЛУЧШЕЕ И ХУДШЕЕ, ЧТО МОЖНО УЗНАТЬ О МИРЕ.

ЕСЛИ ВЫ ЧИТАЕТЕ ЭТО ПО-РУССКИ — ЗДРАВСТВУЙТЕ. ЕСЛИ НЕТ — ВСЁ РАВНО ЗДРАВСТВУЙТЕ.

Н. ЕРШОВА`
    },
    // ── ночные события
    {
      id: "irena-night",
      item: "piano",
      hand: "irena",
      title: "Новый листок на пюпитре",
      act: 2,
      event: "piano",
      text: `Чернила ещё свежие:

Вы слышали? Не пугайтесь. Это не призрак и не сквозняк. Это то, что от меня осталось в рояле, — тактов шесть, не больше. Больше, кажется, никто не остаётся.

Сыграйте мне что-нибудь в ответ. Неважно что.

И.`
    },
    {
      id: "nina-line",
      item: "study-typist",
      hand: "nina",
      title: "Строка на листе в машинке",
      act: 2,
      event: "typewriter",
      text: `На листе, который вы оставили в машинке, ниже вашего текста, новая строка:

ТЫ ЗДЕСЬ НЕ ОДИН. ЭТО ХОРОШАЯ НОВОСТЬ.

Литера «Т» в этой строке чуть выше остальных — как на машинке Нины Ершовой.`
    },
    {
      id: "lin-move",
      figure: "d7",
      item: "study-chess",
      hand: "lin",
      title: "Записка у сдвинутой фигуры",
      act: 2,
      event: "chess",
      after: ["lin-chess"],
      text: `На карточке партии, под последней записью, — свежие чернила: «26… Фd7» и маленький рисунок доски с чёрным ферзём на d7. На столе с вами по-прежнему играет дом; эта партия — та, что в записи.

Под карточкой сложенный вчетверо листок:

Это мой ход, а не дом балуется. Я его сделала давно — просто он дошёл только сейчас. Твой — когда захочешь. Можно через год.

Л.`
    },
    {
      id: "hartley-turned",
      item: "scope-journal",
      hand: "hartley",
      title: "Последняя запись в журнале",
      act: 2,
      event: "scope",
      night: true,
      after: ["hartley-sky"],
      text: `Телескоп повёрнут не туда, где его оставили, — к горам.

В журнале свежая запись, карандаш затуплен:

«Горы видны в трубу так же смутно, как без неё. Увеличение бессильно против того, что плохо запомнено. Это, пожалуй, единственное открытие, которое я сделал здесь сам. С. Х., последняя ночь».`
    },
    {
      id: "javier-drip",
      item: "kitchen-pantry",
      hand: "javier",
      title: "Новая строка в журнале починок",
      act: 2,
      event: "tap",
      after: ["javier-repairs"],
      text: `Последняя строка, другими чернилами, чем все остальные:

Сегодня — опять капает. Это я. Привет.

Х.`
    },
    {
      id: "mirror-word",
      item: "bath-mirror",
      hand: "house",
      title: "Слово на запотевшем зеркале",
      act: 2,
      event: "mirror",
      text: `На запотевшем зеркале, пальцем, крупно:

ПОМНИ

Пока вы смотрите, стекло высыхает от краёв к середине, и к последней букве слова уже нет.`
    },
    {
      id: "easel",
      item: "attic-easel",
      hand: "house",
      title: "Картина на мольберте",
      act: 2,
      need: 6,
      text: `Незаконченная картина маслом: фойе, парадная лестница, свет из окон над дверью.

На первой ступени — фигура, набросанная в несколько мазков: человек стоит, запрокинув голову, как стоят все, кто входит в этот дом впервые. Вы узнаёте себя.

Краска на фигуре ещё не высохла. Остальная картина — давно.`
    },
    // ── III. «Тебя ждали»
    {
      id: "aureli-1917",
      item: "desk-letters",
      hand: "aureli",
      title: "Из дневника, ноябрь 1917",
      act: 3,
      need: 8,
      text: `Ноябрь 1917.

Виллу заняли под штаб. Меня просили уехать «на время», и я уехал, потому что спорить с полковником в моём возрасте — то же, что спорить с погодой.

Вчера мне сказали, что её больше нет. Сгорела не от снаряда, а от печки, которую не умели топить. Тридцать лет я строил её и двадцать лет в ней жил, а сгорела она за одну ночь из-за чужой небрежности.

Я не плакал. Я сел и закрыл глаза и обошёл её — от фонтана до чердака. Всё было на месте. Тогда я понял, что у меня осталось.`
    },
    {
      id: "aureli-1920",
      item: "desk-letters",
      hand: "aureli",
      title: "Из дневника, март 1920",
      act: 3,
      after: ["aureli-1917"],
      text: `Март 1920.

Перечитываю Камилло и «К Гереннию». Древние строили в уме дома, чтобы положить в их комнаты речи, которые нужно запомнить. Я делаю наоборот: кладу в память дом, чтобы он не забылся.

Каждое утро — одна комната. Не просто вид: запах, звук двери, холод ручки, трещина в третьей ступени. Если хоть одна мелочь неверна, комната не держится, плывёт, как отражение в воде.

Вчера у меня наконец получилась библиотека. Я стоял в ней и слышал, как в камине оседают угли. Мне шестьдесят девять лет, и я никогда не был так счастлив работой.`
    },
    {
      id: "aureli-18",
      item: "desk-letters",
      hand: "aureli",
      title: "Из дневника, 18 сентября 1921",
      act: 3,
      after: ["aureli-1920"],
      text: `18 сентября 1921.

Сегодня я поставил на место последнюю вещь: серебряный подсвечник, что стоял у матушки на клавесине. Я помню его тяжесть в руке, холод основания и вмятину на ободе — в тот год маленький Джулио уронил его с лестницы. Без вмятины это был бы другой подсвечник, и дом бы его не принял.

Я обошёл все места трижды, от фонтана до чердака, как учил Камилло: каждая комната — ящик, каждая вещь — знак. Ни разу не сбился.

Газеты пишут, что Юпитер и Сатурн сошлись в Деве. Я их не вижу: они ушли за Солнце. Но я помню, как они должны стоять, и сегодня ночью поставлю их над садом.

Если завтра я проснусь там же, где засыпаю, — значит, я просто старик, который хорошо запомнил свой дом. Если нет —

Т. А.`
    },
    {
      id: "keepers-book",
      item: "keepers-book",
      hand: "aureli",
      title: "Книга хранителей",
      act: 3,
      need: 10,
      text: `Книга хранителей.

Теодоро Аурели — строитель. 19 сентября 1921.
Ирена Вальд — 3 марта 1934 — 1951.
Сэмюэл Хартли — 11 ноября 1951 — 1966.
Нина Ершова — 14 октября 1966 — 1989.
Хавьер Сольер — 2 июня 1989 — 2008.
Лин Мэй — 30 января 2008 — 2025.

{keeper}`
    },
    {
      id: "lin-letter",
      item: "bed-letter",
      hand: "lin",
      title: "Письмо «тому, кто придёт после меня»",
      act: 3,
      after: ["keepers-book"],
      text: `Тому, кто придёт после меня.

Я не знаю, когда ты придёшь, — Хартли считал, что дом зовёт следующего, когда прежний готов уйти, а я, кажется, готова. Не грусти по мне. Уйти здесь — не значит исчезнуть. Ирена в рояле. Хавьер в кране. Нина иногда печатает по ночам. Я, наверное, останусь в шахматах — у нас с ними давние счёты.

Тебя позвали не случайно. Дом зовёт тех, кто в эту минуту держит в уме какое-нибудь место — дом, комнату, дорогу. Значит, ты тоже так умеешь. Значит, сможешь.

Обходи комнаты. Зажигай свет там, где ты. Пиши — хотя бы список покупок. Дом любит списки, он и сам список.

И загляни в почтовый ящик. Там для тебя есть письмо — без подписи. Мы все получили такое.

Лин`
    },
    {
      id: "house-today",
      item: "mailbox",
      hand: "house",
      title: "Письмо без подписи",
      act: 3,
      after: ["lin-letter"],
      text: `{date}

Ты пришёл {weekday}, в {time}. Я знаю: ты ничего не ждал. Никто из вас не ждал.

Не ищи, кто это пишет. Ищи тех, кто писал до тебя. Их бумаги лежат по всему дому, и каждая написана тебе, хотя никто из них не знал твоего имени.

Обойди комнаты. Зажги свет там, где ты есть.

Дом помнит всех, кто его помнил.`
    },
    {
      id: "aureli-19",
      item: "desk-letters",
      hand: "aureli",
      title: "Из дневника, 19 сентября 1921",
      act: 3,
      after: ["aureli-18", "house-today"],
      text: `19 сентября 1921.

Сегодня я вошёл и закрыл за собой дверь.`
    },
    {
      id: "aureli-last",
      item: "study-desk",
      hand: "aureli",
      title: "Новая страница на столе в кабинете",
      act: 3,
      finale: true,
      text: `Тому, кто придёт через сто лет, — или через сколько придётся.

Я не умер и не жив. Я там же, где все, кто держал этот дом: в его вещах, в его свете, в том, как скрипит третья ступень. Это не печально. Печально было бы, если бы дом забыли.

Ты спросишь, что тебе делать. То же, что делали мы. Обходи комнаты. Разложи в них своё: то, что боишься забыть, — по местам, как раскладывают речь древние, от фонтана до чердака. Дом примет твоё, как принял мой подсвечник, и будет держать, пока держишь его ты.

Ты свободен уйти: ворота не заперты. Но если останешься хоть на вечер — зажги в кабинете свет. Я увижу.

Т. А.`
    },
    // ── Подвал: подсказка на обороте карты и бумаги на стуле у края
    {
      id: "hartley-cellar",
      item: "estate-map",
      hand: "hartley",
      title: "На обороте карты",
      act: 2,
      after: ["hartley-map"],
      text: `На обороте, карандашом, мелко:

Приямок у восточной стены, под кухонными окнами. Девятнадцать ступеней вниз. Я спускался двадцать три раза и двадцать три раза оказывался на верхней ступени, ни разу не повернув назад. Ни головокружения, ни провала: просто снова наверху, будто лестница передумала.

В ночь на 13 июля 1959 года я дошёл до двери. Перед тем я сверил часы в столовой по звёздам — в ту ночь они не врали ни на минуту. Так бывает трижды в год, я проверял пять лет подряд: в ночь на 7 апреля, на 13 июля и на 18 октября — с вечера накануне до рассвета. Бой в такую ночь совпадает со звёздами. В остальные ночи не трать сил.

Ирена знала. Она говорила «погреб» и больше ничего не говорила.

С. Х.`
    },
    {
      id: "cellar-floor",
      item: "cellar-note",
      hand: "javier",
      title: "Листы на стуле у края",
      act: 3,
      text: `Подвал. Х. С., октябрь 1999.

Это не раскопки. Пол здесь не находят — его докладывают.

Ирена спустилась в 1938 году и нашла полки с вареньем, ящики яблок и темноту сразу за ними. Темноту она называла стеной, чтобы не бояться, и провела мелом черту. Хартли через двадцать лет дошёл до второй арки. Нина — до третьей. Мои — ещё полтора метра.

Я долго не понимал, откуда берётся пол. Потом спросил себя, что я помню о погребах. Отцовский погреб в Террасе: кирпич, пахнет землёй и яблоками, бочка с капустой, холод от пола через подошвы. Я сидел здесь и вспоминал его, пока не закоченел. Утром черту пришлось проводить на шаг дальше.

Аурели в подвал не спускался — это делала кухарка. Он помнил только дверь, запах яблок и холод ступеней. Дом стоит ровно на этом. Остальное доложили мы.

Верёвку я опускал за край на сорок метров, с гирькой. Вытянул чистый срез — без узла и без гирьки. Больше не опускаю.

Х. С.

Ниже, синими чернилами:

Мой край — 2019. Я вспоминала бабушкин подпол в Цзилине: банки с бобами, лестница без перил, лампочка на шнуре. Полки здесь стали глубже на ладонь, а фонарь на полу — мой.

Сядь на стул. Подумай о любом месте, где тебя ждали. Потом посмотри под ноги: черты ещё нет, а пол уже есть. Проведи её сам.

Л.`
    }
  ];
  var WEEKDAYS = ["в воскресенье", "в понедельник", "во вторник", "в среду", "в четверг", "в пятницу", "в субботу"];
  var MONTHS = [
    "января",
    "февраля",
    "марта",
    "апреля",
    "мая",
    "июня",
    "июля",
    "августа",
    "сентября",
    "октября",
    "ноября",
    "декабря"
  ];
  function fill(text, came, done = null) {
    const d = new Date(came), f = done ? new Date(done) : null;
    return text.replace(
      "{keeper}",
      f ? `Ты — ${f.getDate()} ${MONTHS[f.getMonth()]} ${f.getFullYear()} —` : "______________________ —"
    ).replace("{date}", `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`).replace("{weekday}", WEEKDAYS[d.getDay()]).replace("{time}", `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`);
  }

  // src/ui/story.js
  var byItem = {};
  for (const d of DOCS) (byItem[d.item] = byItem[d.item] || []).push(d);
  var WALL = /* @__PURE__ */ new Set(["portrait", "card", "mailbox"]);
  var PORTRAITS = ["aureli", "irena", "hartley", "nina", "javier"];
  var EXTRA = {
    "kitchen-pantry": [[0, 1.3, 0.34], "Прочитать журнал починок", true],
    "attic-gramophone": [[0.25, 0.85, 0], "Посмотреть конверт пластинки"],
    "dining-clock": [[0, 1.85, 0.2], "Рассмотреть циферблат", true],
    sundial: [[0, 1, 0.25], "Прочитать надпись"],
    "study-typist": [[0.32, 0.85, 0.05], "Взять рукопись"],
    "library-lectern": [[0, 1.12, 0.1], "Прочитать пометки на полях"],
    "study-chess": [[0.2, 0.74, 0.25], "Взять карточку из-под доски"],
    "bath-mirror": [[0, 0, 0.15], "Посмотреть в зеркало", true],
    "attic-easel": [[0, 1.2, 0.3], "Рассмотреть картину", true],
    "study-desk": [[0, 0.8, 0], "Прочитать новую страницу"]
  };
  var TITLES2 = {
    "kitchen-pantry": "журнал починок на кладовой",
    "attic-gramophone": "конверт пластинки у граммофона",
    "dining-clock": "циферблат часов",
    sundial: "солнечные часы",
    "study-typist": "рукопись у машинки",
    "library-lectern": "поля фолианта",
    "study-chess": "карточка под шахматной доской",
    "bath-mirror": "зеркало",
    "attic-easel": "картина на мольберте",
    "study-desk": "стол в кабинете",
    piano: "пюпитр рояля"
  };
  var STORY_ACTS = [
    ...STORY_ITEMS.filter((s2) => byItem[s2.id] || s2.build === "portrait").map((s2) => {
      const wall3 = WALL.has(s2.build), n2 = [Math.sin(s2.ry), 0, Math.cos(s2.ry)], up = s2.build === "journal" ? 0.48 : 0.06;
      return {
        id: "doc:" + s2.id,
        kind: "doc",
        item: s2.id,
        zone: s2.zone,
        at: wall3 ? s2.at.map((v, i) => v + n2[i] * 0.1) : [s2.at[0], s2.at[1] + up, s2.at[2]],
        r: wall3 ? 0.45 : 0.35,
        on: s2.build === "portrait" ? "Рассмотреть портрет" : s2.build === "mailbox" ? "Открыть почтовый ящик" : "Прочитать",
        wall: wall3,
        normal: n2,
        portrait: s2.build === "portrait" ? PORTRAITS[s2.k] : null
      };
    }),
    {
      id: "doc:piano",
      kind: "doc",
      item: "piano",
      zone: "living",
      at: [PIANO.look[0], PIANO.look[1] + 0.4, PIANO.look[2]],
      r: 0.3,
      on: "Взять листок с пюпитра",
      wall: false,
      normal: [0, 0, 1]
    },
    ...Object.entries(EXTRA).map(([id, [p, on2, wall3]]) => {
      const it = itemById(id), ry = it.ry || 0;
      return {
        id: "doc:" + id,
        kind: "doc",
        item: id,
        zone: it.zone,
        at: world(id, p),
        r: 0.35,
        on: on2,
        wall: !!wall3,
        normal: [Math.sin(ry), 0, Math.cos(ry)],
        finale: id === "study-desk" || void 0
      };
    })
  ];
  var EVENTS = [
    { id: "piano", zone: "living", at: () => PIANO.look },
    { id: "typewriter", zone: "study", at: () => world("study-typist", [0, 0.8, 0]) },
    { id: "chess", zone: "study", at: () => world("study-chess", [0, 0.75, 0]) },
    { id: "scope", zone: "attic", at: () => world("attic-telescope", [0, 1.3, 0]) },
    { id: "tap", zone: "kitchen", at: () => world("kitchen-sink", [0, 0.9, 0]) },
    { id: "mirror", zone: "bath", at: () => world("bath-mirror", [0, 0, 0]), morning: true }
  ];
  var NINA = "ТЫ ЗДЕСЬ НЕ ОДИН. ЭТО ХОРОШАЯ НОВОСТЬ.";
  var FIGURES = {
    d7: () => {
      let q = "";
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 8; c++)
          q += `<rect x="${c * 12}" y="${r * 12}" width="12" height="12" fill="${(r + c) % 2 ? "#8a7356" : "#e8dcc0"}"/>`;
      return `<svg viewBox="-10 -2 108 108" width="150" height="150" role="img" aria-label="Чёрный ферзь на поле d7">${q}<circle cx="42" cy="18" r="4.4" fill="#1d1712"/><path d="M36.5 22 L47.5 22 L46 15 L44 18 L42 13 L40 18 L38 15 Z" fill="#1d1712"/><text x="42" y="104" font-size="7" text-anchor="middle" fill="#3a2e22">a b c d e f g h</text></svg>`;
    }
  };
  var where = (item2) => {
    const s2 = STORY_ITEMS.find((q) => q.id === item2), z = s2 ? s2.zone : (itemById(item2) || { zone: "living" }).zone;
    return `${zoneById[z].title.toLowerCase()}, ${s2 ? s2.title.toLowerCase() : TITLES2[item2] || item2}`;
  };
  function mountStory({ S: S5, rig: rig2, $: $2, el: el3, store: store2, games: games2, sheet: sheet4, engine: engine2, toast: toast2, dark, palaces = () => null }) {
    const load = (k, d) => {
      try {
        return JSON.parse(store2.get(k) || d);
      } catch {
        return JSON.parse(d);
      }
    };
    const came = +(store2.get("came") || 0) || Date.now(), found = new Set(load("found", "[]")), events = new Set(load("events", "[]")), visits = load("visits", "[]"), dreamt = load("dreamt", "[]"), nights = load("nights", "{}");
    let done = load("finale", "null"), cur = null;
    if (!store2.get("came")) store2.set("came", String(came));
    {
      const today = (/* @__PURE__ */ new Date()).toDateString();
      if (visits[visits.length - 1] !== today) {
        visits.push(today);
        store2.set("visits", JSON.stringify(visits.slice(-60)));
      }
    }
    const save = () => store2.set("found", JSON.stringify([...found]));
    const night = () => dark();
    const open = (d) => (d.after || []).every((a) => found.has(a)) && (!d.need || found.size >= d.need) && (!d.visit || visits.length >= d.visit) && (!d.event || events.has(d.event)) && (!d.night || night()) && (!d.finale || !!done);
    function addDream(d) {
      if (!dreamt.some((q) => q.id === d.id)) {
        dreamt.push({ id: d.id, lines: d.lines });
        store2.set("dreamt", JSON.stringify(dreamt));
        renderList();
      }
    }
    function show(d, list = null) {
      const h = HANDS[d.hand], p = $2("paper"), P2 = palaces(), extra = d.id === "keepers-book" && P2 && P2.lines().length ? "\n\n" + P2.lines().join("\n") : "", body = (fill(d.text, came, done) + extra).split(/\n\n+/);
      p.style.setProperty("--paper", h.paper);
      p.style.setProperty("--ink", h.ink);
      p.style.setProperty("--hand", h.font);
      p.style.setProperty("--size", h.size + "px");
      p.classList.toggle("typed", !!h.typed);
      $2("paper-text").replaceChildren(...body.map((t) => el3("p", { textContent: t })));
      if (d.figure && FIGURES[d.figure]) {
        const f = el3("div", { className: "figure" });
        f.innerHTML = FIGURES[d.figure]();
        $2("paper-text").append(f);
      }
      $2("paper-title").textContent = d.title;
      $2("paper-who").textContent = `${h.name}${h.years ? ", " + h.years : ""}`;
      const nav = $2("paper-nav");
      nav.replaceChildren();
      if (list && list.length > 1) {
        const i = list.indexOf(d);
        nav.append(
          el3("button", { textContent: "←", disabled: i <= 0, onclick: () => show(list[i - 1], list) }),
          el3("span", { textContent: `${i + 1} из ${list.length}` }),
          el3("button", { textContent: "→", disabled: i >= list.length - 1, onclick: () => show(list[i + 1], list) })
        );
      }
      p.hidden = false;
      p.scrollTop = 0;
      p.tabIndex = -1;
      p.focus({ preventScroll: true });
      if (!d.loose && !found.has(d.id)) {
        found.add(d.id);
        save();
        store2.set("lastNew", String(visits.length));
        if (d.id === "aureli-19" && !done) finale();
      }
      cur = d;
      renderList();
      if (d.id === "mirror-word" && store2.get("fog") === "1") {
        store2.set("fog", "dry");
        engine2().dryMirror();
      }
    }
    function read(a) {
      const docs = byItem[a.item] || [];
      if (a.portrait) {
        const h = HANDS[a.portrait];
        return note(
          `Овальный портрет в золочёной раме. Лицо в тени, как будто художник писал по памяти. На табличке: «${h.name}». Годы в доме: ${h.years}.`,
          a
        );
      }
      const avail = docs.filter(open), fresh = avail.find((d) => d.event && !found.has(d.id)) || avail.find((d) => !found.has(d.id)), P2 = a.item === "mailbox" && !fresh && palaces(), letter = P2 && P2.mail();
      if (letter) {
        approach(a);
        show(letter);
        return;
      }
      const next = fresh || avail[avail.length - 1];
      if (!next) {
        const d = docs.find((q) => q.night && !q.event);
        return note(
          d && !night() ? "Журнал раскрыт на странице с пометкой «читать при звёздах». Сейчас слишком светло, чтобы читать то, что тут записано про небо." : a.item === "mailbox" ? "Ящик пуст. Загляните завтра." : "Здесь пока ничего нет.",
          a
        );
      }
      approach(a);
      show(next, avail);
    }
    function approach(a) {
      const fy = floorOf(a.zone), at = a.at;
      let eye;
      if (a.wall) eye = [at[0] + a.normal[0] * 0.95, Math.max(at[1], fy + 1.45), at[2] + a.normal[2] * 0.95];
      else {
        const d = [rig2.pos[0] - at[0], rig2.pos[2] - at[2]], l = Math.hypot(...d) || 1;
        eye = [at[0] + d[0] / l * 0.55, at[1] + 0.62, at[2] + d[1] / l * 0.55];
      }
      games2.enter("paper", { eye, look: at }, { fov: 50 });
    }
    function note(t, a) {
      approach(a);
      $2("paper-title").textContent = "";
      $2("paper-who").textContent = "";
      $2("paper-nav").replaceChildren();
      $2("paper-text").replaceChildren(el3("p", { textContent: t }));
      const p = $2("paper");
      p.style.setProperty("--paper", "#2a221c");
      p.style.setProperty("--ink", "#f3ead9");
      p.style.setProperty("--hand", "Cormorant, Georgia, serif");
      p.style.setProperty("--size", "21px");
      p.classList.remove("typed");
      p.hidden = false;
      cur = null;
    }
    function close() {
      $2("paper").hidden = true;
      cur = null;
      if (S5.play === "paper") games2.leave();
    }
    function finale() {
      done = Date.now();
      store2.set("finale", String(done));
      const E2 = engine2(), i = GROUPS.indexOf("study"), lit = E2.lampState(i);
      S5.finaleLamp = "study";
      if (lit) {
        E2.setLamp(i, false, true);
        S5.finaleFlicker = setTimeout(() => {
          S5.finaleFlicker = null;
          E2.setLamp(i, true);
        }, 380);
      } else E2.setLamp(i, true);
      toast2(
        lit ? "Свет в кабинете мигнул и разгорелся снова. На столе, рядом с письмами, лежит страница, которой не было." : "Щёлкнул выключатель, хотя вы его не трогали: в кабинете зажёгся свет. На столе, рядом с письмами, лежит страница, которой не было."
      );
      renderList();
    }
    function renderList() {
      engine2().setEaselFigure(found.size >= 6);
      const box = $2("found").querySelector(".body"), list = DOCS.filter((d) => found.has(d.id));
      $2("b-found").textContent = `Найдено ${list.length}`;
      $2("b-found").dataset.n = `✉ ${list.length}`;
      if ($2("help-found")) $2("help-found").textContent = `Записная книжка: найдено ${list.length}`;
      const stale = visits.length - +(store2.get("lastNew") || 1) >= 2, hint = stale && DOCS.find((d) => !found.has(d.id) && open(d) && d.item !== "cellar-note");
      box.replaceChildren(
        el3("p", {
          className: "fine",
          textContent: `${list.length} из ${DOCS.length}. Бумаги хранителей лежат по всему дому; часть появляется не сразу — ночью, на другой день или после того, как прочитано прежнее.`
        }),
        el3(
          "ol",
          { className: "docs" },
          ...list.map(
            (d) => el3(
              "li",
              {},
              el3("button", {
                onclick: () => {
                  sheet4(null);
                  show(d, list);
                },
                textContent: d.title
              }),
              el3("small", { textContent: HANDS[d.hand].name })
            )
          )
        ),
        ...dreamt.length ? [
          el3("h3", { textContent: "Сны" }),
          el3(
            "ol",
            { className: "docs" },
            ...dreamt.map((q) => el3("li", {}, el3("p", { className: "fine", textContent: q.lines.join(" ") })))
          )
        ] : [],
        ...hint ? [el3("p", { className: "fine", textContent: `Подсказка: ${where(hint.item)}.` })] : []
      );
    }
    let stay = { ev: null, t: 0 };
    const dayKey = (back) => {
      const d = new Date(S5.year || (/* @__PURE__ */ new Date()).getFullYear(), 0, S5.day - back);
      return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    };
    function tick(t) {
      const z = S5.mode === "visit" && !S5.play ? S5.zone : null, p = rig2.pos, morning = S5.hour >= 6 && S5.hour < 9.5, nk = "n|" + dayKey(S5.hour < 12 ? 1 : 0), mk = "m|" + dayKey(0), prev = nights["n|" + dayKey(1)];
      const near = (q) => {
        const a = q.at();
        return Math.hypot(a[0] - p[0], a[2] - p[2]) < 2.6 && Math.abs(a[1] - p[1]) < 2.2;
      };
      const ev = z && EVENTS.find(
        (q) => q.zone === z && !events.has(q.id) && near(q) && (q.morning ? morning && !nights[mk] && prev && prev !== "mirror" : night() && !nights[nk] && (q.id !== "typewriter" || games2.typed().trim()))
      );
      if (!ev) {
        stay = { ev: null, t };
        return;
      }
      if (stay.ev !== ev.id) {
        stay = { ev: ev.id, t };
        return;
      }
      if (t - stay.t < 2e4) return;
      nights[ev.morning ? mk : nk] = ev.id;
      store2.set("nights", JSON.stringify(nights));
      events.add(ev.id);
      store2.set("events", JSON.stringify([...events]));
      stay = { ev: null, t };
      play(ev.id);
      renderList();
    }
    function play(id) {
      if (id === "piano")
        PRELUDE.slice(0, 2).flat().forEach(
          (m, i) => setTimeout(() => {
            const n2 = noteOn(m, 0.45);
            if (n2) setTimeout(() => n2.stop(0.6), 900);
          }, i * 260)
        );
      if (id === "typewriter") {
        reply();
        for (let i = 0; i < NINA.length; i++) setTimeout(() => click(1.1, 0.25), 400 + i * 120 + Math.random() * 60);
      }
      if (id === "chess") click(1.1, 0.25);
      if (id === "tap") [0, 0.5, 0.75, 1, 1.5, 2.5, 3].forEach((s2) => setTimeout(() => drip(1.4), 600 + s2 * 520));
      if (id === "scope") {
        click(0.3, 0.15);
        setTimeout(() => click(0.25, 0.12), 260);
        store2.set("scopeEast", "1");
      }
      if (id === "mirror") {
        store2.set("fog", "1");
        engine2().setMirrorFog(1);
        toast2("Зеркало в ванной запотело, хотя воду никто не включал.");
      }
    }
    function reply() {
      const E2 = engine2();
      store2.set("ninaOn", "1");
      E2.games.reply = NINA;
      E2.games.type(games2.typed());
      rig2.dirty = true;
    }
    function mount() {
      if (store2.get("ninaOn") === "1" || events.has("typewriter") && store2.get("ninaOn") === null) reply();
      if (store2.get("fog") === "1") engine2().setMirrorFog(1);
      engine2().setEaselFigure(found.size >= 6);
      $2("paper-close").onclick = close;
      $2("paper-book").onclick = () => {
        close();
        sheet4("found");
      };
      renderList();
    }
    return {
      read,
      close,
      mount,
      renderList,
      addDream,
      tick,
      play,
      get open() {
        return !!cur || !$2("paper").hidden;
      },
      found,
      events,
      get done() {
        return done;
      }
    };
  }

  // src/core/palace.js
  var MAX_ITEMS = 72;
  var MAX_PALACES = 12;
  var STAGES = [1, 3, 7, 21, 60];
  var parseList = (text) => text.split(/\n|;/).map((s2) => s2.replace(/^\s*(\d+[.)]|[-–—•*])\s*/, "").trim()).filter(Boolean).slice(0, MAX_ITEMS);
  var normal = (s2) => s2.toLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  function distance(a, b2) {
    const p = Array.from({ length: b2.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let d = p[0];
      p[0] = i;
      for (let j = 1; j <= b2.length; j++) {
        const t = p[j];
        p[j] = Math.min(p[j] + 1, p[j - 1] + 1, d + (a[i - 1] === b2[j - 1] ? 0 : 1));
        d = t;
      }
    }
    return p[b2.length];
  }
  function matches(answer, text) {
    const a = normal(answer), b2 = normal(text);
    if (a.length > 0 && distance(a, b2) <= Math.floor(b2.length / 5)) return true;
    const words = b2.split(" "), key = (w) => w.length >= 5;
    return words.length >= 3 && a.split(" ").some((w) => key(w) && words.some((v) => key(v) && distance(w, v) <= Math.floor(v.length / 5)));
  }
  var TOKENS = {
    book: "раскрытая книга",
    envelope: "конверт с сургучом",
    cup: "чашка на блюдце",
    candle: "свеча в подсвечнике",
    watch: "карманные часы",
    glasses: "очки",
    inkwell: "чернильница с пером",
    books: "стопка книг",
    jar: "банка варенья",
    casket: "шкатулка",
    figurine: "фарфоровая фигурка",
    hourglass: "песочные часы",
    letters: "пачка писем",
    keys: "связка ключей",
    clock: "маленькие часы",
    shell: "раковина",
    hat: "шляпа",
    shawl: "шаль",
    bag: "саквояж",
    basket: "корзина яблок",
    umbrella: "зонт",
    globe: "маленький глобус",
    hookkey: "ключ на крючке",
    drawerLetters: "пачка писем в выдвинутом ящике",
    drawerKeys: "связка ключей в выдвинутом ящике",
    drawerCase: "футляр в выдвинутом ящике",
    case: "футляр",
    cuckoo: "маленькие часы с кукушкой",
    fork: "камертон",
    wallGloves: "перчатки на крючке",
    postcard: "открытка",
    scarf: "шарф",
    gloves: "перчатки",
    boat: "бумажный кораблик",
    coin: "медная монета",
    wreath: "венок",
    score: "ноты"
  };
  var SURFACES = {
    table: ["book", "envelope", "cup", "candle", "watch", "glasses", "inkwell", "letters", "keys", "hourglass", "case"],
    shelf: ["books", "jar", "casket", "figurine", "hourglass", "clock", "shell", "candle", "case"],
    drawer: ["drawerLetters", "drawerKeys", "drawerCase"],
    bed: ["hat", "shawl", "book", "letters", "gloves"],
    mantel: ["candle", "cuckoo", "clock", "shell", "figurine", "casket", "hourglass"],
    seat: ["hat", "shawl", "book", "gloves", "letters"],
    floor: ["bag", "basket", "umbrella", "globe"],
    wall: ["hookkey", "postcard", "wallGloves"],
    rail: ["scarf"],
    water: ["boat", "wreath"],
    stone: ["wreath", "basket", "shell", "umbrella"],
    instrument: ["score", "fork", "candle", "watch"]
  };
  var hash3 = (t) => {
    let h = 7;
    for (const c of t) h = h * 31 + c.codePointAt(0) >>> 0;
    return h;
  };
  function pickToken(surface, text, prev) {
    const set = SURFACES[surface] || SURFACES.table;
    let k = set[hash3(text) % set.length];
    if (k === prev && set.length > 1) k = set[(set.indexOf(k) + 1) % set.length];
    return k;
  }
  function routeLoci(loci, route = { kind: "all" }, floorOf3 = () => 0) {
    if (route.kind === "floor") return loci.filter((l) => floorOf3(l.zone) === route.floor);
    if (route.kind === "rooms") {
      const z = new Set(route.zones || []);
      return loci.filter((l) => z.has(l.zone));
    }
    return loci.slice();
  }
  var Palace = class {
    constructor(loci, data = {}) {
      this.loci = loci;
      this.id = data.id || "p" + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
      this.name = data.name || "Дворец";
      this.route = data.route || { kind: "all" };
      this.items = [];
      this.phase = "empty";
      this.index = 0;
      this.order = 1;
      this.seq = [];
      this.pos = 0;
      this.mode = "back";
      this.level = data.level || 0;
      this.last = data.last ?? null;
      this.due = data.due ?? null;
      this.placed = data.placed || null;
      this.reviews = data.reviews || [];
      this.grew = !!data.grew;
      if (data.items) {
        const byId2 = new Map(loci.map((l) => [l.id, l]));
        this.items = data.items.map((x, i) => ({ text: x.text, locus: byId2.get(x.locus) || loci[i], token: x.token, own: !!x.own })).filter((x) => x.locus);
        this.phase = this.items.length ? "placed" : "empty";
      }
    }
    get capacity() {
      return this.loci.length;
    }
    /** Раскладка: по одному пункту на место, в порядке обхода. Лишнее возвращается, а не теряется молча. */
    place(texts, when2 = null) {
      const used = texts.slice(0, Math.min(this.capacity, MAX_ITEMS));
      let prev = null;
      this.items = used.map((text, i) => {
        const locus = this.loci[i], token = pickToken(locus.surface, text, prev);
        prev = token;
        return { text, locus, token };
      });
      this.phase = used.length ? "placed" : "empty";
      this.index = 0;
      this.order = 1;
      this.walking = null;
      this.placed = when2;
      this.level = 0;
      this.reviews = [];
      this.last = when2 ? when2.day : null;
      this.due = this.last === null ? null : this.last + STAGES[0];
      return texts.slice(used.length);
    }
    /** Сменить вещь на месте i на следующую из подходящих поверхности. */
    retoken(i) {
      const it = this.items[i];
      if (!it) return null;
      const set = SURFACES[it.locus.surface] || SURFACES.table;
      it.token = set[(set.indexOf(it.token) + 1) % set.length];
      it.own = true;
      return it.token;
    }
    /** Вспоминание. mode: 'back' (с последнего места), 'forward', 'random' (вразбивку), 'hand' (от ладони: пятёрка мест с номера start). Число −1/1 — старый вызов. */
    recall(mode = "back", start3 = 0) {
      this.walking = null;
      if (mode === -1) mode = "back";
      if (mode === 1) mode = "forward";
      const n2 = this.items.length, all = [...Array(n2).keys()];
      for (const i of this.items) i.state = "hidden";
      this.phase = "recall";
      this.mode = mode;
      this.order = mode === "back" ? -1 : 1;
      if (mode === "back") this.seq = all.reverse();
      else if (mode === "random") {
        this.seq = all;
        for (let i = n2 - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [this.seq[i], this.seq[j]] = [this.seq[j], this.seq[i]];
        }
      } else if (mode === "hand") {
        const s2 = Math.max(0, Math.min(n2 - 1, start3));
        this.seq = all.slice(s2, s2 + 5);
        for (const i of this.items.keys()) if (!this.seq.includes(i)) this.items[i].state = "skip";
      } else this.seq = all;
      this.pos = 0;
      this.index = this.seq[0] ?? 0;
    }
    get current() {
      return this.items[this.index] || null;
    }
    /** Пройти заново только места из списка (ошибки последнего вспоминания), с открытыми пунктами. */
    walk(list) {
      const seq = list.filter((i) => i >= 0 && i < this.items.length);
      if (!seq.length) return false;
      this.phase = "placed";
      this.walking = seq;
      this.pos = 0;
      this.index = seq[0];
      return true;
    }
    /** Места, которые в последнем вспоминании промолчали: ответ неверный или подсмотрен. */
    get missed() {
      return this.items.map((it, i) => it.state === "wrong" || it.state === "shown" ? i : -1).filter((i) => i >= 0);
    }
    step(d = 1) {
      if (this.phase !== "recall" && this.walking) {
        const p2 = this.pos + d;
        if (p2 < 0 || p2 >= this.walking.length) return false;
        this.pos = p2;
        this.index = this.walking[p2];
        return true;
      }
      if (this.phase !== "recall") {
        const n2 = this.index + d;
        if (n2 < 0 || n2 >= this.items.length) return false;
        this.index = n2;
        return true;
      }
      const p = this.pos + d;
      if (p < 0 || p >= this.seq.length) return false;
      this.pos = p;
      this.index = this.seq[p];
      return true;
    }
    /** Перейти к месту i (в раскладке — любое; при вспоминании — если оно в нынешнем обходе). */
    go(i) {
      if (this.phase === "recall") {
        const p = this.seq.indexOf(i);
        if (p < 0) return false;
        this.pos = p;
      }
      this.index = i;
      return true;
    }
    answer(text) {
      const c = this.current;
      if (!c || c.state !== "hidden") return null;
      c.state = matches(text, c.text) ? "right" : "wrong";
      return c.state === "right";
    }
    reveal() {
      const c = this.current;
      if (c && c.state === "hidden") c.state = "shown";
    }
    get asked() {
      return this.items.filter((i) => i.state && i.state !== "skip");
    }
    get finished() {
      return this.phase === "recall" && this.asked.every((i) => i.state !== "hidden");
    }
    get score() {
      return this.items.filter((i) => i.state === "right").length;
    }
    /** Номер места в маршруте, начиная с единицы; у каждого пятого — бронзовая ладонь. */
    number(i) {
      return i + 1;
    }
    hand(i) {
      return (i + 1) % 5 === 0;
    }
    visible(i) {
      return this.phase === "placed" || this.items[i].state === "right" || this.items[i].state === "wrong" || this.items[i].state === "shown" || this.items[i].state === "skip";
    }
    /** Итог вспоминания в день посещения day: ступень выше, если верно не меньше 80 %, иначе ниже. Возвращает true при полном успехе. */
    review(day, date2 = null) {
      const asked = this.asked, right = asked.filter((i) => i.state === "right").length, total = asked.length;
      if (!total) return false;
      this.reviews.push({ day, date: date2, mode: this.mode, right, total });
      this.reviews = this.reviews.slice(-40);
      const full = this.mode !== "hand" && right === total && total === this.items.length;
      if (this.mode !== "hand") {
        this.level = right / total >= 0.8 ? Math.min(STAGES.length - 1, this.level + 1) : Math.max(0, this.level - 1);
        this.last = day;
        this.due = day + STAGES[this.level];
      }
      return full;
    }
    /** Состояние в день посещения day: свежий, пора повторить, тускнеет (просрочен вдвое и более). */
    state(day) {
      if (this.due === null || this.last === null) return "fresh";
      if (day < this.due) return "fresh";
      return day - this.last >= 2 * STAGES[this.level] ? "dusty" : "due";
    }
    /** Насколько светлы вещи: 1 — свежий, 0.6 — пора, 0.5 — тускнеет (и в пыли). */
    bright(day) {
      return { fresh: 1, due: 0.6, dusty: 0.5 }[this.state(day)];
    }
    /** Строка для книги хранителей. */
    line() {
      const n2 = this.items.length, r = [...this.reviews].reverse().find((q) => q.right === q.total && q.date), w = n2 % 10 === 1 && n2 % 100 !== 11 ? "место" : [2, 3, 4].includes(n2 % 10) && ![12, 13, 14].includes(n2 % 100) ? "места" : "мест";
      return `${this.name} — ${n2} ${w}, разложено ${this.placed && this.placed.date || "—"}` + (r ? `, вспомнено ${r.date}.` : ", ещё не вспомнено.");
    }
    /** Комнаты дворца, где больше всего его мест — первыми. */
    zones() {
      const c = /* @__PURE__ */ new Map();
      for (const i of this.items) c.set(i.locus.zone, (c.get(i.locus.zone) || 0) + 1);
      return [...c.entries()].sort((a, b2) => b2[1] - a[1]).map((e) => e[0]);
    }
    toJSON() {
      return {
        id: this.id,
        name: this.name,
        route: this.route,
        items: this.items.map((i) => ({ text: i.text, locus: i.locus.id, token: i.token, own: i.own || void 0 })),
        level: this.level,
        last: this.last,
        due: this.due,
        placed: this.placed,
        reviews: this.reviews,
        grew: this.grew || void 0
      };
    }
    save() {
      return JSON.stringify({ v: 1, items: this.items.map((i) => i.text) });
    }
    static texts(json) {
      try {
        const d = JSON.parse(json);
        return d && d.v === 1 && Array.isArray(d.items) ? d.items.filter((x) => typeof x === "string").slice(0, MAX_ITEMS) : [];
      } catch {
        return [];
      }
    }
  };
  var Book = class {
    constructor(loci, floorOf3) {
      this.all = loci;
      this.floorOf = floorOf3;
      this.list = [];
      this.active = null;
    }
    lociOf(route) {
      return routeLoci(this.all, route, this.floorOf);
    }
    get(id) {
      return this.list.find((p) => p.id === id) || null;
    }
    get current() {
      return this.get(this.active);
    }
    add(name, route, texts, when2) {
      if (this.list.length >= MAX_PALACES) return null;
      const p = new Palace(this.lociOf(route), { name, route });
      const rest = p.place(texts, when2);
      this.list.push(p);
      this.active = p.id;
      return { palace: p, rest };
    }
    remove(id) {
      this.list = this.list.filter((p) => p.id !== id);
      if (this.active === id) this.active = this.list[0] ? this.list[0].id : null;
    }
    serialize() {
      return JSON.stringify({ v: 2, active: this.active, list: this.list.map((p) => p.toJSON()) });
    }
    load(json, legacy, when2) {
      try {
        const d = JSON.parse(json || "null");
        if (d && d.v === 2 && Array.isArray(d.list)) {
          this.list = d.list.slice(0, MAX_PALACES).map((x) => new Palace(this.lociOf(x.route || { kind: "all" }), x)).filter((p) => p.items.length);
          this.active = this.get(d.active) ? d.active : this.list[0] ? this.list[0].id : null;
          return this;
        }
      } catch {
      }
      const texts = Palace.texts(legacy);
      if (texts.length) {
        const r = this.add("Первый", { kind: "all" }, texts, when2);
      }
      return this;
    }
  };
  var UNITS = ["", "первое", "второе", "третье", "четвёртое", "пятое", "шестое", "седьмое", "восьмое", "девятое"];
  var TEENS = [
    "десятое",
    "одиннадцатое",
    "двенадцатое",
    "тринадцатое",
    "четырнадцатое",
    "пятнадцатое",
    "шестнадцатое",
    "семнадцатое",
    "восемнадцатое",
    "девятнадцатое"
  ];
  var TENS = [
    "",
    "",
    "двадцать",
    "тридцать",
    "сорок",
    "пятьдесят",
    "шестьдесят",
    "семьдесят",
    "восемьдесят",
    "девяносто"
  ];
  var TENTHS = [
    "",
    "",
    "двадцатое",
    "тридцатое",
    "сороковое",
    "пятидесятое",
    "шестидесятое",
    "семидесятое",
    "восьмидесятое",
    "девяностое"
  ];
  function ordinal(n2) {
    if (n2 < 10) return UNITS[n2];
    if (n2 < 20) return TEENS[n2 - 10];
    const t = Math.floor(n2 / 10), u = n2 % 10;
    return u ? TENS[t] + " " + UNITS[u] : TENTHS[t];
  }

  // src/ui/palace-panel.js
  var el = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids.filter((k) => k !== null && k !== void 0 && k !== false));
    return e;
  };
  var floorOf2 = (z) => zoneById[z].floor ?? 0;
  var FLOOR_NAMES = ["Первый этаж и сад", "Второй этаж", "Чердак"];
  var STATE = { fresh: "свежий", due: "пора повторить", dusty: "тускнеет" };
  var MODES = [
    ["back", "С конца", "с последнего места к первому"],
    ["forward", "С начала", "с первого места к последнему"],
    ["random", "Вразбивку", "дом называет номер места, вы находите его по ладоням"],
    ["hand", "От ладони", "пятёрка мест у ближайшей ладони"]
  ];
  var when = (S5, engine2) => {
    const h = S5.hour ?? 12, hm = `в ${Math.floor(h)}:${String(Math.floor(h % 1 * 60)).padStart(2, "0")}`, p = engine2.precip || {}, part2 = h < 5 ? "ночью" : h < 11 ? "утром" : h < 17 ? "днём" : h < 22 ? "вечером" : "ночью", sky = p.snow && p.snow.visible ? ", в снег" : p.rain && p.rain.visible ? ", в дождь" : "";
    return hm + ", " + part2 + sky;
  };
  var places = (n2) => n2 + " " + (n2 % 10 === 1 && n2 % 100 !== 11 ? "место" : [2, 3, 4].includes(n2 % 10) && ![12, 13, 14].includes(n2 % 100) ? "места" : "мест");
  var date = () => (/* @__PURE__ */ new Date()).toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
  function mountPalace({
    box,
    loci,
    viewById: viewById2,
    goTo: goTo2,
    engine: engine2,
    rig: rig2,
    store: store2,
    view,
    onFull = () => false,
    initials = () => {
    }
  }) {
    box.setAttribute("aria-live", "polite");
    const book3 = new Book(loci, floorOf2), today = () => {
      try {
        return Math.max(1, JSON.parse(store2.get("visits") || "[]").length);
      } catch {
        return 1;
      }
    };
    let screen2 = "work", extra = [], draft = null, mode = "back", grewNow = false;
    const P2 = () => book3.current, save = () => store2.set("palaces", book3.serialize());
    const hue = (p) => (30 + 47 * Math.max(0, book3.list.indexOf(p))) % 360;
    const draw2 = () => {
      const p = P2();
      dusty();
      if (!p) {
        engine2.setPalace([]);
        rig2.dirty = true;
        return;
      }
      const b2 = p.bright(today()), h = hue(p);
      const st = p.state(today());
      engine2.setPalace(
        p.items.map((it, i) => {
          const show = p.visible(i) && it.state !== "skip", l = it.locus;
          return {
            id: l.id,
            anchor: l.anchor,
            normal: l.normal,
            yaw: l.yaw,
            zone: l.zone,
            at: l.at,
            token: it.token,
            hand: p.hand(i) ? l.hand || { p: [l.anchor[0] + 0.25, l.anchor[1], l.anchor[2]] } : null,
            hue: h,
            bright: b2,
            shown: show,
            current: i === p.index && !(p.phase === "recall" && p.mode === "random" && it.state === "hidden"),
            label: show ? it.text : ""
          };
        }),
        { dust: st === "dusty", fade: st === "dusty" }
      );
      rig2.dirty = true;
    };
    const visit2 = (force = false) => {
      const p = P2(), c = p && p.current;
      if (!c) return;
      draw2();
      if (p.phase === "recall" && p.mode === "random" && !force) {
        render();
        return;
      }
      const v = viewById2[c.locus.view], s2 = view();
      if (s2.view === v.id && !s2.target && s2.mode === "visit") rig2.turn(c.locus.at, performance.now());
      else goTo2(v.id, c.locus.at);
      render();
    };
    const dusty = () => {
      const d = today();
      view().dusty = new Set(book3.list.filter((p) => p.state(d) === "dusty").flatMap((p) => p.zones()));
    };
    const mail = () => {
      const d = today();
      if (+(store2.get("palaceMail") || 0) >= d) return null;
      const due = book3.list.filter((p2) => p2.state(d) !== "fresh").sort((a, b2) => (b2.state(d) === "dusty") - (a.state(d) === "dusty"));
      if (!due.length) return null;
      const p = due[0], z = p.zones().slice(0, 2).map((q) => zoneById[q].title.toLowerCase());
      store2.set("palaceMail", String(d));
      const text = p.state(d) === "dusty" ? `Давно никто не заходил — ${z.join(", ")}. Кое-что там начинает себя забывать. Вещи «${p.name}» лежат, но уже не уверены, что их положили нарочно.` : `${z[0][0].toUpperCase() + z[0].slice(1)} тускнеет. Вещи «${p.name}» ждут, когда их спросят. Срок подошёл; если пройти их сегодня, они вспомнят, зачем лежат.`;
      return { id: "house-palace", item: "mailbox", hand: "house", title: "Письмо без подписи", loose: true, text };
    };
    const lines = () => book3.list.map((p) => p.line());
    const pick = (i) => {
      const p = P2();
      if (!p || i < 0 || i >= p.items.length) return;
      if (p.go(i)) visit2(true);
    };
    const where2 = (it) => `${zoneById[it.locus.zone].title}, ${it.locus.title.toLowerCase()}`;
    const acts = (...b2) => el("div", { className: "acts" }, ...b2), btn = (t, f, c = "") => el("button", { textContent: t, onclick: f, className: c });
    const list = (p) => {
      const o = el("ol", { className: "loci" });
      p.items.forEach((it, i) => {
        const show = p.visible(i) && it.state !== "skip", li = el(
          "li",
          { className: (i === p.index ? "now " : "") + (p.phase === "recall" ? it.state || "" : "") },
          el(
            "button",
            { onclick: () => pick(i), title: "Пойти к этому месту" },
            el("span", { textContent: (p.hand(i) ? "✋" : "") + (i + 1) }),
            el(
              "div",
              {},
              el("b", { textContent: show ? it.text : "…" }),
              el("small", { textContent: where2(it) + (show && p.phase === "placed" ? ` — ${TOKENS[it.token]}` : "") })
            )
          )
        );
        o.append(li);
      });
      return o;
    };
    function render() {
      paint3();
      box.scrollTop = 0;
    }
    function finish() {
      const p = P2(), full = p.review(today(), date());
      grewNow = false;
      if (full && !p.grew && p.items.length >= 7) {
        p.grew = true;
        grewNow = !!onFull(p);
      }
      save();
      draw2();
    }
    function shelf() {
      box.append(el("p", { textContent: "Дворцов может быть несколько; в доме разложен один — активный." }));
      const ul = el("ol", { className: "loci" });
      for (const p of book3.list) {
        const st = p.state(today());
        ul.append(
          el(
            "li",
            { className: p.id === book3.active ? "now" : "" },
            el(
              "div",
              { className: "palace-row" },
              el(
                "div",
                {},
                el("b", { textContent: p.name }),
                el("small", {
                  textContent: `${places(p.items.length)} · ${STATE[st]}${p.placed ? " · разложено " + p.placed.date + ", " + p.placed.when : ""}`
                })
              ),
              acts(
                p.id !== book3.active ? btn("Сделать активным", () => {
                  book3.active = p.id;
                  save();
                  screen2 = "work";
                  p.phase = "placed";
                  p.index = 0;
                  draw2();
                  render();
                }) : null,
                btn(
                  "Вспомнить",
                  () => {
                    book3.active = p.id;
                    save();
                    screen2 = "work";
                    start3(mode);
                  },
                  st === "fresh" ? "" : "primary"
                ),
                btn("Разложить заново", () => {
                  draft = { name: p.name, route: p.route, text: p.items.map((i) => i.text).join("\n"), replace: p.id };
                  screen2 = "new";
                  render();
                }),
                btn(
                  "Удалить",
                  () => {
                    if (confirmDel === p.id) {
                      book3.remove(p.id);
                      confirmDel = null;
                      save();
                      draw2();
                    } else confirmDel = p.id;
                    render();
                  },
                  confirmDel === p.id ? "primary" : ""
                )
              )
            )
          )
        );
      }
      box.append(
        ul,
        acts(
          book3.list.length < MAX_PALACES ? btn(
            "Новый дворец",
            () => {
              draft = null;
              screen2 = "new";
              render();
            },
            book3.list.length ? "" : "primary"
          ) : el("span", { className: "fine", textContent: `Не больше ${MAX_PALACES} дворцов.` }),
          P2() ? btn("К активному", () => {
            screen2 = "work";
            render();
          }) : null
        )
      );
      if (confirmDel)
        box.append(el("p", { className: "fine", textContent: "Нажмите «Удалить» ещё раз, чтобы стереть дворец." }));
    }
    let confirmDel = null;
    function form() {
      const d = draft || {
        name: book3.list.length ? "Дворец " + (book3.list.length + 1) : "Первый",
        route: { kind: "all" },
        text: ""
      };
      draft = d;
      const name = el("input", {
        type: "text",
        value: d.name,
        maxLength: 40,
        oninput: () => {
          d.name = name.value;
        }
      });
      name.setAttribute("aria-label", "Имя дворца");
      const count2 = el("p", { className: "fine" }), recount = () => {
        const n2 = book3.lociOf(d.route).length;
        count2.textContent = `Мест на маршруте: ${n2}.`;
      };
      const kinds = el("div", { className: "seg", role: "radiogroup" }), rooms2 = el("div", { className: "rooms-pick" }), floorSel = el("select", {
        onchange: () => {
          d.route = { kind: "floor", floor: +floorSel.value };
          recount();
        }
      });
      FLOOR_NAMES.forEach(
        (t2, i) => floorSel.append(el("option", { value: i, textContent: t2, selected: d.route.floor === i }))
      );
      floorSel.setAttribute("aria-label", "Этаж");
      const zones = ZONES.filter((z) => loci.some((l) => l.zone === z.id)), picked = new Set(d.route.kind === "rooms" ? d.route.zones : []);
      for (const f of [0, 1, 2]) {
        const g2 = zones.filter((z) => floorOf2(z.id) === f);
        if (!g2.length) continue;
        rooms2.append(el("small", { textContent: FLOOR_NAMES[f] }));
        for (const z of g2) {
          const c = el("input", {
            type: "checkbox",
            checked: picked.has(z.id),
            onchange: () => {
              if (c.checked) picked.add(z.id);
              else picked.delete(z.id);
              d.route = { kind: "rooms", zones: zones.map((q) => q.id).filter((q) => picked.has(q)) };
              recount();
            }
          });
          rooms2.append(el("label", {}, c, " " + z.title + ` (${loci.filter((l) => l.zone === z.id).length})`));
        }
      }
      const setKind = (k) => {
        d.route = k === "all" ? { kind: "all" } : k === "floor" ? { kind: "floor", floor: +floorSel.value } : { kind: "rooms", zones: zones.map((q) => q.id).filter((q) => picked.has(q)) };
        for (const b2 of kinds.children) b2.setAttribute("aria-pressed", String(b2.dataset.k === k));
        floorSel.hidden = k !== "floor";
        rooms2.hidden = k !== "rooms";
        recount();
      };
      for (const [k, t2] of [
        ["all", "Весь дом"],
        ["floor", "Этаж"],
        ["rooms", "Комнаты"]
      ])
        kinds.append(el("button", { textContent: t2, onclick: () => setKind(k), type: "button" })), kinds.lastChild.dataset.k = k;
      const t = el("textarea", {
        value: d.text,
        placeholder: "Например:\nпозвонить в архив\nхлеб\nписьмо Марку\nбилеты на четверг",
        oninput: () => {
          d.text = t.value;
        }
      });
      t.setAttribute("aria-label", "Список, по одному пункту на строку");
      const ol = el("ol", { className: "steps" });
      for (const q of [
        "Впишите, что хотите запомнить: дела, покупки, тезисы, имена.",
        "Дом положит на каждое место маршрута свою вещь и пункт к ней.",
        "Обойдите места. У каждого свяжите пункт с вещью и комнатой в одну нелепую картину.",
        "Потом вспомните: с конца, с начала, вразбивку или от ладони."
      ])
        ol.append(el("li", { textContent: q }));
      box.append(
        el("p", { textContent: "Старый приём ораторов: легче запомнить путь по дому, чем список." }),
        ol,
        el("label", { className: "field" }, "Имя ", name),
        el("p", { className: "fine", textContent: "Маршрут" }),
        kinds,
        floorSel,
        rooms2,
        count2,
        t,
        acts(
          btn(
            "Разложить по дому",
            () => {
              const l = parseList(t.value);
              if (!l.length) {
                t.focus();
                return;
              }
              if (d.route.kind === "rooms" && !d.route.zones.length) return;
              create(d, l);
            },
            "primary"
          ),
          !d.text ? btn("Подставить пример", () => {
            t.value = d.text = "позвонить в архив\nхлеб\nписьмо Марку\nбилеты на четверг\nлампочка в прихожую\nдочитать Спинозу";
            t.focus();
          }) : null,
          book3.list.length ? btn("Отмена", () => {
            draft = null;
            screen2 = book3.current ? "work" : "shelf";
            render();
          }) : null
        )
      );
      setKind(d.route.kind);
    }
    function create(d, texts) {
      if (d.replace) book3.remove(d.replace);
      const r = book3.add(d.name.trim() || "Дворец", d.route, texts, {
        day: today(),
        date: date(),
        when: when(view(), engine2)
      });
      if (!r) return;
      extra = r.rest;
      draft = null;
      screen2 = "work";
      save();
      visit2();
    }
    function chalkName() {
      const has = store2.get("initials"), i = el("input", { type: "text", maxLength: 12, value: has || "", placeholder: "Н. Я." });
      i.setAttribute("aria-label", "Инициалы для меловой черты");
      const go = () => {
        if (!i.value.trim()) return;
        initials(i.value);
        grewNow = false;
        render();
      };
      i.onkeydown = (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          go();
        }
      };
      return el(
        "div",
        { className: "chalk-name" },
        el("p", {
          textContent: has ? "Внизу, у края, легла новая плита, и на ней ваша черта." : "Внизу, у края, легла новая плита. Чем подписать черту на ней?"
        }),
        has ? null : i,
        has ? null : acts(btn("Подписать", go, "primary"))
      );
    }
    function start3(m) {
      const p = P2();
      mode = m;
      let s2 = 0;
      if (m === "hand") {
        const pos = rig2.pos || [0, 0, 0];
        let best = 1e9;
        p.items.forEach((it, i) => {
          if (!p.hand(i)) return;
          const a = it.locus.at, d = Math.hypot(a[0] - pos[0], a[1] - pos[1], a[2] - pos[2]);
          if (d < best) {
            best = d;
            s2 = i - 4;
          }
        });
        if (best === 1e9) s2 = 0;
      }
      p.recall(m, s2);
      visit2();
    }
    const modes = () => el(
      "div",
      { className: "acts" },
      ...MODES.map(([k, t, tip]) => btn(t, () => start3(k), k === mode ? "primary" : "")).map((b2, i) => {
        b2.title = MODES[i][2];
        if (MODES[i][0] === "hand" && P2().items.length < 5) b2.disabled = true;
        return b2;
      })
    );
    function paint3() {
      box.replaceChildren();
      const p = P2();
      if (screen2 === "new" || !book3.list.length) {
        form();
        return;
      }
      if (screen2 === "shelf" || !p) {
        shelf();
        return;
      }
      const head = el(
        "p",
        { className: "palace-head" },
        el("b", { textContent: p.name }),
        ` · ${places(p.items.length)} · ${STATE[p.state(today())]} `,
        btn("Все дворцы", () => {
          screen2 = "shelf";
          render();
        })
      );
      const c = p.current;
      box.append(head);
      if (p.phase !== "recall") {
        box.append(
          p.walking ? el("p", { className: "fine", textContent: `Промолчавшее место ${p.pos + 1} из ${p.walking.length}.` }) : null,
          el("p", {}, el("b", { textContent: c.text }), ` — ${where2(c)}. Здесь лежит ${TOKENS[c.token]}.`),
          el("p", {
            className: "fine",
            textContent: "Представьте пункт вместе с вещью и комнатой — чем нелепее, тем крепче. Нажмите пункт ниже или вещь в доме, чтобы пойти к ней."
          })
        );
        if (extra.length)
          box.append(
            el("p", { className: "fine", textContent: `Не поместилось: ${extra.join(", ")}. Выберите маршрут длиннее.` })
          );
        box.append(
          acts(
            btn("← Предыдущее", () => {
              if (p.step(-1)) visit2();
            }),
            (p.walking ? p.pos < p.walking.length - 1 : p.index < p.items.length - 1) ? btn(
              "Следующее место",
              () => {
                if (p.step(1)) visit2();
              },
              "primary"
            ) : null,
            btn("Другая вещь", () => {
              p.retoken(p.index);
              save();
              draw2();
              render();
            })
          ),
          el("p", { className: "fine", textContent: "Вспомнить:" }),
          modes(),
          acts(
            btn("Разложить заново", () => {
              draft = { name: p.name, route: p.route, text: p.items.map((i) => i.text).join("\n"), replace: p.id };
              screen2 = "new";
              render();
            })
          ),
          list(p)
        );
        return;
      }
      if (p.finished) {
        const all = p.asked.length, sc = p.asked.filter((i) => i.state === "right").length;
        box.append(
          el(
            "p",
            {},
            el("b", { textContent: `Вспомнено ${sc} из ${all}.` }),
            sc === all ? " Дом держит этот список." : " Вернитесь к местам, которые промолчали, и сделайте их картины резче."
          ),
          grewNow ? chalkName() : null,
          acts(
            p.missed.length ? btn(
              `Пройти промолчавшие (${p.missed.length})`,
              () => {
                p.walk(p.missed);
                visit2(true);
              },
              "primary"
            ) : null,
            btn(
              "Пройти места заново",
              () => {
                p.phase = "placed";
                p.walking = null;
                p.index = 0;
                visit2();
              },
              p.missed.length ? "" : "primary"
            )
          ),
          el("p", { className: "fine", textContent: "Вспомнить ещё раз:" }),
          modes(),
          list(p)
        );
        return;
      }
      const n2 = p.seq.length, k = p.pos + 1, label = p.mode === "random" ? `${((t) => t[0].toUpperCase() + t.slice(1))(ordinal(p.index + 1))} место. Найдите его по ладоням — они у каждого пятого места.` : `${where2(c)}. Что здесь лежало?`;
      if (c.state === "hidden") {
        const i = el("input", { type: "text", autocomplete: "off" });
        i.setAttribute("aria-label", "Что лежало на этом месте");
        const go = () => {
          if (!i.value.trim()) return;
          p.answer(i.value);
          if (p.finished) finish();
          else draw2();
          render();
        };
        i.onkeydown = (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            go();
          }
        };
        box.append(
          el("p", { className: "fine", textContent: `${k} из ${n2}` }),
          el("p", { textContent: label }),
          i,
          acts(
            btn("Ответить", go, "primary"),
            btn("Показать", () => {
              p.reveal();
              if (p.finished) finish();
              else draw2();
              render();
            }),
            p.mode === "random" ? btn("Где это?", () => visit2(true)) : null
          ),
          list(p)
        );
      } else
        box.append(
          el("p", {}, c.state === "right" ? "Верно: " : "Здесь было: ", el("b", { textContent: c.text })),
          acts(
            btn(
              "Дальше",
              () => {
                if (p.step(1)) visit2();
              },
              "primary"
            )
          ),
          list(p)
        );
    }
    book3.load(store2.get("palaces"), store2.get("palace"), { day: today(), date: date(), when: "до перестройки дома" });
    if (book3.list.length) save();
    screen2 = book3.current ? "work" : "new";
    if (book3.current) draw2();
    render();
    return {
      get P() {
        return P2();
      },
      book: book3,
      pick,
      visit: visit2,
      render,
      draw: draw2,
      today,
      mail,
      lines,
      /** Текст с машинки: открыть форму нового дворца с этим списком. */
      fill: (t) => {
        draft = { name: "С машинки", route: { kind: "all" }, text: parseList(t).join("\n") };
        screen2 = "new";
        render();
      },
      /** Сразу разложить список (проверки): новый дворец по всему дому. */
      place: (t, route = { kind: "all" }, name = "Проверка") => create({ name, route }, parseList(t)),
      start: start3
    };
  }

  // src/ui/time.js
  var OUTSIDE = /* @__PURE__ */ new Set(["portico", "garden", "terrace", "side"]);
  var CANDLE = "terrace-candle";
  var MONTHS2 = [
    "января",
    "февраля",
    "марта",
    "апреля",
    "мая",
    "июня",
    "июля",
    "августа",
    "сентября",
    "октября",
    "ноября",
    "декабря"
  ];
  var localHour = (d) => d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  var iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  function sunEdge(day, rising) {
    let lo = rising ? 0 : 12, hi = rising ? 12 : 24;
    for (let i = 0; i < 40; i++) {
      const m = (lo + hi) / 2, up = sunAt(m, day).elevation > 0;
      if (up === rising) hi = m;
      else lo = m;
    }
    return (lo + hi) / 2;
  }
  function moonWords(p) {
    return p < 0.03 || p > 0.97 ? "новолуние" : p < 0.22 ? "молодая Луна" : p < 0.28 ? "первая четверть" : p < 0.47 ? "растущая Луна" : p < 0.53 ? "полнолуние" : p < 0.72 ? "убывающая Луна" : p < 0.78 ? "последняя четверть" : "старая Луна";
  }
  function seasonOf(day) {
    return day < 80 || day >= 355 ? "зима" : day < 172 ? "весна" : day < 266 ? "лето" : "осень";
  }
  function mountTime({ S: S5, engine: engine2, $: $2, store: store2, rig: rig2, now: now2, setHour: setHour2 }) {
    const E2 = () => engine2();
    let seasonDoors = null, mode = store2.get("time") || "clock", lamps = store2.get("lamps") || "auto", sky = store2.get("weather") || "auto", wxAt = null, date2 = /* @__PURE__ */ new Date(), userDate = false, next = 0, drift = 0, stamp = 0;
    const seen = {}, override = /* @__PURE__ */ new Map();
    const press2 = (box, v) => {
      for (const b2 of $2(box).children) b2.setAttribute("aria-pressed", b2.dataset.v === v);
    };
    function setMode(v) {
      mode = v;
      store2.set("time", v);
      press2("time-mode", v);
      if (v === "clock") {
        if (!userDate) setDate(/* @__PURE__ */ new Date());
        setHour2(localHour(/* @__PURE__ */ new Date()), true);
      }
    }
    function setLamps(v) {
      lamps = v;
      store2.set("lamps", v);
      press2("lamp-mode", v);
      override.clear();
      tickLamps(true);
    }
    function setDate(d, user = false) {
      date2 = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
      userDate = user;
      const e = E2(), day = dayOfYear(date2);
      e.year = S5.year = date2.getFullYear();
      e.phase = moonPhase(
        new Date(date2.getFullYear(), date2.getMonth(), date2.getDate(), Math.floor(S5.hour), S5.hour % 1 * 60)
      );
      e.setDate(day);
      S5.day = day;
      $2("date").value = iso(date2);
      weather(true);
      if (seasonDoors !== (day >= 90 && day < 300)) {
        seasonDoors = day >= 90 && day < 300;
        S5.front = seasonDoors;
        e.doorGoal = S5.front ? 1 : 0;
        const t = "door-terrace";
        if (e.parts && [...e.parts.values()].some((p) => p.def.door === t)) e.setDoor(t, !seasonDoors);
      }
      $2("date-text").textContent = `${date2.getDate()} ${MONTHS2[date2.getMonth()]}: ${seasonOf(day)}, ${moonWords(e.phase)}. Восход в ${clockText(sunEdge(day, true))}, закат в ${clockText(sunEdge(day, false))}.`;
      rig2.dirty = true;
    }
    function weather(force = false) {
      const key = `${date2.getFullYear()}|${S5.day}|${Math.round(S5.hour * 20)}|${sky}`;
      if (!force && key === wxAt) return;
      wxAt = key;
      const y = date2.getFullYear(), d = S5.day, h = S5.hour, fixed = sky === "auto" ? null : sky;
      const w = fixed ? fixedWeather(fixed) : weatherAt(y, d, h), f = foliage(d);
      const o = {
        ...w,
        wet: wetness(y, d, h, fixed),
        cover: snowCover(y, d, h, fixed),
        frost: frost(d, h),
        leaf: f.leaf,
        autumn: f.autumn,
        spring: f.spring,
        bloom: f.bloom,
        ice: d >= 345 || d < 50 ? 1 : 0
      };
      E2().setWeather(o);
      S5.weather = o;
      const words = { clear: "ясно", cloudy: "облачно", rain: "дождь", storm: "гроза", fog: "туман", snow: "снегопад" };
      $2("weather-text").textContent = `${sky === "auto" ? "Сейчас " : ""}${words[w.kind]}${o.cover > 0.5 ? ", лежит снег" : ""}${o.wet > 0.3 && !w.rain ? ", после дождя мокро" : ""}${o.frost > 0.3 ? ", на стёклах иней" : ""}. ${sky === "auto" ? "Погода меняется сама, раз в несколько часов." : "Погода выбрана: " + KIND_TITLE[sky].toLowerCase() + "."}`;
      rig2.dirty = true;
    }
    function setSky(v) {
      sky = v;
      store2.set("weather", v);
      press2("weather-mode", v);
      weather(true);
    }
    const preset = (v) => v === "dawn" ? sunEdge(S5.day, true) + 0.25 : v === "dusk" ? sunEdge(S5.day, false) - 0.2 : +v;
    let lastCur = null, arrived = 0;
    function tickLamps(instant = false) {
      const e = E2(), t = now2(), cur = S5.mode === "visit" ? S5.zone : null, dark = e.air.elevation < 3 + 9 * (S5.weather ? S5.weather.cloud * S5.weather.cloud : 0);
      if (cur) seen[cur] = t;
      if (cur !== lastCur) {
        lastCur = cur;
        arrived = t;
      }
      const near = new Set(
        cur ? LINKS.filter((l) => (l.a === cur || l.b === cur) && !e.shut.has(l.id)).map((l) => l.a === cur ? l.b : l.a) : []
      );
      for (const [g2, o] of override) if (o.zone !== cur && !near.has(o.zone)) override.delete(g2);
      GROUPS.forEach((g2, i) => {
        if (g2 === CANDLE) return;
        if (lamps === "manual") return;
        let on3;
        if (S5.finaleLamp && S5.finaleLamp !== cur && cur) S5.finaleLamp = null;
        if (lamps === "all") on3 = true;
        else if (override.has(g2)) on3 = override.get(g2).on;
        else if (S5.finaleLamp === g2 || S5.keepOn && S5.keepOn.has(g2) && dark) on3 = true;
        else if (OUTSIDE.has(g2)) on3 = dark;
        else
          on3 = dark && (g2 === cur || near.has(g2) || t - (seen[g2] || -1e9) < (cur ? 2e4 : 6e4) || !cur && g2 === "foyer");
        if (on3 && g2 === cur && lamps === "auto" && S5.dusty && S5.dusty.has(g2) && t - arrived < 2600 && !override.has(g2))
          on3 = false;
        if (e.lampState(i) !== on3) e.setLamp(i, on3, instant);
      });
      const lit = GROUPS.filter((g2, i) => e.lampState(i) && g2 !== CANDLE && indoor(g2)).length;
      const on2 = new Set(GROUPS.filter((g2, i) => e.lampState(i)));
      for (const r of document.querySelectorAll(".plan .p-zone"))
        r.classList.toggle("lit", on2.has(r.dataset.zone) && e.air.elevation < 8);
      $2("lamp-text").textContent = lamps === "auto" ? `В сумерках свет зажигается там, где вы, и в соседних комнатах за открытой дверью. Сейчас горит в комнатах: ${lit}.` : lamps === "manual" ? `Выключатели у дверей и шнурок на чердаке. Сейчас горит в комнатах: ${lit}.` : "Горит весь дом — так виллу видно из сада.";
    }
    function toggle(a) {
      const name = typeof a.group === "number" ? GROUPS[a.group] : a.group;
      if (S5.finaleFlicker && name === "study") {
        clearTimeout(S5.finaleFlicker);
        S5.finaleFlicker = null;
      }
      if (S5.finaleLamp === name) S5.finaleLamp = null;
      const e = E2(), on2 = !e.lampState(a.group);
      e.setLamp(a.group, on2);
      if (lamps === "auto" && a.group !== CANDLE) override.set(a.group, { on: on2, zone: a.zone });
      rig2.dirty = true;
      tickLamps();
    }
    function tick(t, dt) {
      if (mode === "clock" && t > next) {
        next = t + 1e3;
        const d = /* @__PURE__ */ new Date();
        if (!userDate && (d.getDate() !== date2.getDate() || d.getMonth() !== date2.getMonth())) setDate(d);
        const h = localHour(d);
        if (Math.abs(h - S5.hour) > 0.4 / 60) setHour2(h, false, true);
      }
      if (mode === "fast" && dt > 0) {
        drift += dt / 60;
        if (t - stamp > 100) {
          stamp = t;
          let h = S5.hour + drift;
          drift = 0;
          if (h >= 24) {
            h -= 24;
            setDate(new Date(date2.getTime() + 864e5), userDate);
          }
          setHour2(h, false, true);
        }
      }
      if (t > (tickLamps.at || 0)) {
        tickLamps.at = t + 400;
        tickLamps();
        weather();
      }
    }
    function mount() {
      for (const b2 of $2("time-mode").children) b2.onclick = () => setMode(b2.dataset.v);
      for (const b2 of $2("lamp-mode").children) b2.onclick = () => setLamps(b2.dataset.v);
      for (const b2 of $2("weather-mode").children) b2.onclick = () => setSky(b2.dataset.v);
      document.querySelectorAll("[data-hour]").forEach((b2) => {
        b2.onclick = () => {
          if (mode === "clock") setMode("stand");
          setHour2(preset(b2.dataset.hour), true);
        };
      });
      $2("hour").addEventListener("input", () => {
        if (mode === "clock") setMode("stand");
      });
      $2("date").onchange = (e) => {
        const [y, m2, d] = e.target.value.split("-").map(Number);
        if (y) setDate(new Date(y, m2 - 1, d), true);
      };
      $2("today").onclick = () => setDate(/* @__PURE__ */ new Date(), false);
      const v = $2("volume"), m = $2("mute"), apply = (x) => {
        store2.set("volume", x);
        setVolume(x);
        v.value = x;
        m.setAttribute("aria-pressed", x === 0);
      };
      v.value = +(store2.get("volume") ?? 1);
      m.setAttribute("aria-pressed", +v.value === 0);
      v.oninput = () => apply(+v.value);
      m.onclick = () => apply(+v.value > 0 ? 0 : 1);
      press2("time-mode", mode);
      press2("lamp-mode", lamps);
      press2("weather-mode", sky);
    }
    function start3(fixedHour) {
      mount();
      setDate(/* @__PURE__ */ new Date());
      if (fixedHour !== null) {
        mode = "stand";
        press2("time-mode", "stand");
        setHour2(fixedHour, true);
      } else if (mode === "clock") setHour2(localHour(/* @__PURE__ */ new Date()), true);
      else setHour2(+(store2.get("hour") || HOURS.day), true);
      tickLamps(true);
    }
    const lampAct = LIGHTS.map((a) => a.id);
    return {
      nextDay: () => setDate(new Date(date2.getTime() + 864e5), true),
      tick,
      start: start3,
      toggle,
      setDate,
      setMode,
      setLamps,
      setSky,
      weather,
      tickLamps,
      get mode() {
        return mode;
      },
      get lamps() {
        return lamps;
      },
      lampAct,
      preset,
      bakeHours
    };
  }

  // src/story/dreams.js
  var DREAMS = [
    {
      id: "candle",
      keeper: "aureli",
      scene: "stairs",
      lines: [
        "Ты несёшь по лестнице серебряный подсвечник.",
        "Он тяжелее, чем должен быть.",
        "На ободе вмятина. Ты помнишь, откуда она, хотя помнить этого не можешь.",
        "Кто-то внизу говорит по-итальянски: «Поставь на место. Иначе дом его не узнает»."
      ]
    },
    {
      id: "piano",
      keeper: "irena",
      scene: "piano",
      lines: [
        "Рояль играет сам.",
        "Ты узнаёшь пьесу, но не можешь вспомнить, как она называется.",
        "Женщина в тёмном платье переворачивает тебе ноты, хотя играешь не ты.",
        "«Ля — четыреста сорок, — говорит она. — Об остальном договоримся»."
      ]
    },
    {
      id: "sky",
      keeper: "hartley",
      after: ["hartley-sky"],
      scene: "sky",
      lines: [
        "Ты лежишь на траве и считаешь звёзды.",
        "Каждый раз выходит одно и то же число.",
        "Рядом кто-то чиркает карандашом в тетради.",
        "«Запомненное небо нельзя проверить, — говорит он. — Его можно только помнить дальше»."
      ]
    },
    {
      id: "keys",
      keeper: "nina",
      scene: "keys",
      lines: [
        "Ты печатаешь письмо, но на клавишах не буквы, а комнаты.",
        "Нажимаешь «библиотеку» — и в соседней комнате загорается свет.",
        "Лист выходит из машинки исписанным. Не тобой."
      ]
    },
    {
      id: "road",
      keeper: "javier",
      after: ["javier-road"],
      scene: "road",
      lines: [
        "Ты идёшь по дороге к горам.",
        "Горы не приближаются, а за спиной всё слышнее фонтан.",
        "Оборачиваешься — ворота уже впереди, открытые настежь.",
        "Кто-то смеётся: «Одиннадцать раз»"
      ]
    },
    {
      id: "chess",
      keeper: "lin",
      scene: "chess",
      lines: [
        "Шахматная доска без края.",
        "Фигуры ходят сами, по одной в год.",
        "Тебе протягивают белого коня.",
        "«Твой ход. Не спеши. Времени у всех нас было много»."
      ]
    },
    {
      id: "window",
      keeper: "house",
      scene: "window",
      lines: [
        "Ты в комнате, которой нет на плане.",
        "В ней ничего нет, кроме окна, а за окном — та же комната, и в ней ты.",
        "Ты поднимаешь руку. Тот, второй, поднимает её чуть позже."
      ]
    },
    {
      id: "indoor-snow",
      keeper: "house",
      season: "winter",
      scene: "snow",
      lines: [
        "Снег идёт внутри дома, мягко и без холода.",
        "Он ложится на ступени и на страницы раскрытых книг.",
        "Утром не найдёшь ни снежинки. Только страницы будут чуть влажными."
      ]
    },
    {
      id: "edge",
      keeper: "house",
      scene: "fog",
      lines: [
        "Ты стоишь у границы тумана.",
        "За ней нет ничего, даже темноты.",
        "Туман дышит, как спящий. И ты понимаешь: это дом спит, а ты — внутри его сна."
      ]
    },
    {
      id: "sea",
      scene: "sea",
      lines: [
        "Море, совсем спокойное.",
        "Ты стоишь в воде по колено и не чувствуешь холода.",
        "Откуда-то пахнет свежим хлебом."
      ]
    },
    {
      id: "train",
      scene: "field",
      lines: [
        "Поезд идёт через поле подсолнухов.",
        "Проводник проверяет билеты, и у всех они на завтра.",
        "Ты хочешь спросить, куда мы едем, но вагон уже пуст."
      ]
    },
    {
      id: "exam",
      scene: "corridor",
      lines: [
        "Ты опаздываешь на экзамен по предмету, который никогда не учил.",
        "Аудитория пуста. На доске одно слово: «помни».",
        "Мел крошится у тебя в пальцах."
      ]
    },
    {
      id: "cranes",
      scene: "sky",
      lines: [
        "Над городом медленно летят журавли.",
        "Ты считаешь: двенадцать, тринадцать…",
        "Один отстаёт и садится тебе на плечо, лёгкий, как лист бумаги."
      ]
    },
    {
      id: "coat",
      scene: "corridor",
      lines: [
        "Ты ищешь ключ в карманах чужого пальто.",
        "Карманов всё больше и больше.",
        "В последнем — записка твоим почерком: «не ищи»."
      ]
    }
  ];
  var EMPTY = "Сна не было: только темнота и ровное дыхание дома.";
  function pickDream(seen, found, season2, rnd = Math.random) {
    if (rnd() < 0.15) return null;
    const ok = (d) => (d.after || []).every((a) => found.has(a)) && (!d.season || d.season === season2);
    const story2 = DREAMS.filter((d) => d.keeper && ok(d) && !seen.has(d.id)), loose2 = DREAMS.filter((d) => !d.keeper && ok(d)), all = DREAMS.filter(ok);
    const pool = story2.length && rnd() < 0.6 ? story2 : loose2.length && rnd() < 0.7 ? loose2 : all;
    return pool[Math.floor(rnd() * pool.length)];
  }

  // src/ui/dreams.js
  var seeded2 = (s2) => () => {
    s2 = s2 * 16807 % 2147483647;
    return s2 / 2147483647;
  };
  var PAL = {
    stairs: ["#140e0a", "#3b2a1c", "#c9a46a"],
    piano: ["#0b0a0e", "#2b2230", "#e8dcc2"],
    sky: ["#05070f", "#16213d", "#dfe6ff"],
    keys: ["#0d0b09", "#3a3129", "#e8e0cc"],
    road: ["#1a1612", "#5a5042", "#d6c7a6"],
    chess: ["#0c0c0c", "#3c3630", "#efe6d2"],
    window: ["#0b0d12", "#2a3140", "#bcc8d8"],
    snow: ["#0b0e14", "#2e3746", "#f2f5fa"],
    fog: ["#2c2f33", "#6e737a", "#c9ccd0"],
    sea: ["#0a1420", "#2a4a62", "#e9dcc0"],
    field: ["#1b1406", "#7a5a18", "#f2c84a"],
    corridor: ["#0c0b0a", "#36302a", "#cfc4b0"]
  };
  function paint2(x, W4, H3, scene, t, seed) {
    const [a, b2, c] = PAL[scene] || PAL.fog, r = seeded2(seed), g2 = x.createLinearGradient(0, 0, 0, H3);
    g2.addColorStop(0, a);
    g2.addColorStop(1, b2);
    x.fillStyle = g2;
    x.fillRect(0, 0, W4, H3);
    const glow = (px, py, rad, col, al) => {
      const q = x.createRadialGradient(px, py, 0, px, py, rad);
      q.addColorStop(0, col);
      q.addColorStop(1, "rgba(0,0,0,0)");
      x.globalAlpha = al;
      x.fillStyle = q;
      x.fillRect(px - rad, py - rad, rad * 2, rad * 2);
      x.globalAlpha = 1;
    };
    const drift = Math.sin(t * 0.13) * 12;
    x.strokeStyle = c;
    x.fillStyle = c;
    x.lineWidth = 2;
    if (scene === "stairs") {
      for (let i = 0; i < 14; i++) {
        const y = H3 * 0.9 - i * H3 * 0.055, w = W4 * (0.7 - i * 0.04);
        x.globalAlpha = 0.12 + i * 0.02;
        x.fillRect(W4 / 2 - w / 2 + drift, y, w, 6);
      }
      glow(W4 / 2 + drift, H3 * 0.28, H3 * 0.2, c, 0.55);
    }
    if (scene === "piano") {
      x.globalAlpha = 0.25;
      for (let i = 0; i < 36; i++) x.fillRect(W4 * 0.1 + i * W4 * 0.022, H3 * 0.62, W4 * 0.018, H3 * 0.2);
      x.globalAlpha = 0.6;
      x.fillStyle = a;
      for (let i = 0; i < 36; i++)
        if ([1, 3, 6, 8, 10].includes(i % 12))
          x.fillRect(W4 * 0.1 + i * W4 * 0.022 + W4 * 0.011, H3 * 0.62, W4 * 0.012, H3 * 0.12);
      x.fillStyle = c;
      for (let i = 0; i < 12; i++) {
        const k = (t * 0.5 + i * 0.7) % 6;
        glow(W4 * (0.2 + 0.05 * i), H3 * 0.55 - k * 30, 30, c, Math.max(0, 0.4 - k * 0.07));
      }
    }
    if (scene === "sky" || scene === "snow") {
      for (let i = 0; i < 260; i++) {
        const px = r() * W4, py = r() * H3, s2 = r() * 2 + 0.4;
        x.globalAlpha = 0.25 + 0.6 * r() * (0.6 + 0.4 * Math.sin(t * 2 + i));
        if (scene === "snow") {
          x.beginPath();
          x.arc(px + Math.sin(t * 0.4 + i) * 10, (py + t * 18 * (0.5 + s2)) % H3, s2 * 1.6, 0, 7);
          x.fill();
        } else x.fillRect(px, py, s2, s2);
      }
      x.globalAlpha = 1;
      if (scene === "sky") glow(W4 * 0.7, H3 * 0.22, 40, "#ffe9b0", 0.8);
    }
    if (scene === "keys") {
      for (let row = 0; row < 3; row++)
        for (let i = 0; i < 10 - row; i++) {
          const px = W4 * 0.2 + i * W4 * 0.062 + row * W4 * 0.03, py = H3 * 0.45 + row * H3 * 0.1;
          x.globalAlpha = 0.3;
          x.beginPath();
          x.arc(px, py, W4 * 0.024, 0, 7);
          x.stroke();
          if ((i + row * 3 + Math.floor(t)) % 11 === 0) glow(px, py, 40, c, 0.6);
        }
    }
    if (scene === "road") {
      x.globalAlpha = 0.35;
      x.beginPath();
      x.moveTo(W4 * 0.1, H3);
      x.lineTo(W4 * 0.48, H3 * 0.55);
      x.lineTo(W4 * 0.52, H3 * 0.55);
      x.lineTo(W4 * 0.9, H3);
      x.fill();
      x.globalAlpha = 0.25;
      x.beginPath();
      x.moveTo(0, H3 * 0.55);
      for (let i = 0; i <= 10; i++) x.lineTo(i * W4 / 10, H3 * (0.5 - 0.08 * Math.abs(Math.sin(i * 1.7 + 0.3))));
      x.lineTo(W4, H3 * 0.55);
      x.fill();
    }
    if (scene === "chess") {
      const s2 = W4 * 0.07;
      for (let i = -8; i < 8; i++)
        for (let j = 0; j < 6; j++)
          if ((i + j) % 2 === 0) {
            const p = 1 + j * 0.25;
            x.globalAlpha = 0.08 + j * 0.03;
            x.fillRect(W4 / 2 + i * s2 * p + drift, H3 * 0.5 + j * j * 9 + j * 20, s2 * p, 10 + j * 7);
          }
      glow(W4 / 2, H3 * 0.45, 60, c, 0.5);
    }
    if (scene === "window") {
      x.globalAlpha = 0.4;
      x.strokeRect(W4 * 0.38, H3 * 0.25, W4 * 0.24, H3 * 0.45);
      x.beginPath();
      x.moveTo(W4 / 2, H3 * 0.25);
      x.lineTo(W4 / 2, H3 * 0.7);
      x.moveTo(W4 * 0.38, H3 * 0.47);
      x.lineTo(W4 * 0.62, H3 * 0.47);
      x.stroke();
      x.globalAlpha = 0.25;
      x.strokeRect(W4 * 0.44, H3 * 0.36, W4 * 0.12, H3 * 0.22);
      glow(W4 / 2, H3 * 0.47, 90, c, 0.25);
    }
    if (scene === "sea") {
      for (let i = 0; i < 22; i++) {
        const y = H3 * 0.55 + i * i * 0.9;
        x.globalAlpha = 0.06 + i * 0.01;
        x.beginPath();
        for (let k = 0; k <= 40; k++) x.lineTo(k * W4 / 40, y + Math.sin(k * 0.6 + t * 0.7 + i) * (2 + i * 0.4));
        x.stroke();
      }
      glow(W4 * 0.5, H3 * 0.5, H3 * 0.3, c, 0.35);
    }
    if (scene === "field") {
      for (let i = 0; i < 180; i++) {
        const px = r() * W4, py = H3 * 0.6 + r() * H3 * 0.4, s2 = 3 + (py - H3 * 0.6) * 0.06;
        x.globalAlpha = 0.35;
        x.beginPath();
        x.arc(px + Math.sin(t + i) * 3, py, s2, 0, 7);
        x.fill();
      }
      x.globalAlpha = 0.3;
      x.fillRect(0, H3 * 0.5 + drift * 0.3, W4, 8);
    }
    if (scene === "corridor") {
      x.globalAlpha = 0.25;
      for (let i = 1; i < 9; i++) {
        const k = i / 9, w = W4 * (1 - k * 0.85), h = H3 * (1 - k * 0.8);
        x.strokeRect(W4 / 2 - w / 2, H3 / 2 - h / 2, w, h);
      }
      glow(W4 / 2, H3 / 2, 50, c, 0.6);
    }
    if (scene === "fog") {
      for (let i = 0; i < 14; i++) {
        x.globalAlpha = 0.08;
        x.beginPath();
        x.ellipse(
          W4 * (0.5 + 0.4 * Math.sin(i * 2.1 + t * 0.05)),
          H3 * (0.4 + 0.3 * Math.sin(i * 1.3)),
          W4 * 0.4,
          H3 * 0.12,
          0,
          0,
          7
        );
        x.fill();
      }
    }
    x.globalAlpha = 1;
    const v = x.createRadialGradient(W4 / 2, H3 / 2, H3 * 0.2, W4 / 2, H3 / 2, W4 * 0.75);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,0.85)");
    x.fillStyle = v;
    x.fillRect(0, 0, W4, H3);
  }
  function mountDreams({ S: S5, $: $2, el: el3, store: store2, engine: engine2, games: games2, rig: rig2, now: now2, setHour: setHour2, time: time2, story: story2, toast: toast2 }) {
    const seen = new Set(
      (() => {
        try {
          return JSON.parse(store2.get("dreams") || "[]");
        } catch {
          return [];
        }
      })()
    );
    let run = null;
    function sleep(a) {
      if (run) return;
      games2.enter("seat", { ...a, id: "sit:bed", eye: a.eye, look: a.look }, { fov: 60 });
      const E2 = engine2(), night = S5.hour >= 19 || S5.hour < 6, d = pickDream(seen, story2.found, season(S5.day));
      const box = $2("dream"), cv = $2("dream-canvas"), tx = $2("dream-text");
      box.hidden = false;
      box.classList.remove("wake");
      const sc = Math.min(1, 640 / innerWidth);
      cv.width = Math.round(innerWidth * sc);
      cv.height = Math.round(innerHeight * sc);
      tx.replaceChildren();
      const lines = d ? d.lines : [EMPTY], dur = 3 + lines.length * 4.6 + 3, t0 = now2(), seed = 1 + Math.floor(Math.random() * 1e6), x = cv.getContext("2d");
      let shown = 0;
      E2.setLamp("bedroom", false);
      if (d) {
        seen.add(d.id);
        store2.set("dreams", JSON.stringify([...seen]));
        if (d.keeper) story2.addDream(d);
      }
      let last2 = -1;
      const frame3 = () => {
        if (!run) return;
        const t = (now2() - t0) / 1e3;
        if (t - last2 < 0.06) {
          run.raf = requestAnimationFrame(frame3);
          return;
        }
        last2 = t;
        const fade = Math.min(1, t / 3, Math.max(0, (dur - t) / 2.5));
        if (d) {
          paint2(x, cv.width, cv.height, d.scene, t, seed);
          cv.style.opacity = (0.15 + 0.85 * fade) * Math.min(1, t / 6);
        } else cv.style.opacity = 0;
        const k = Math.min(lines.length, Math.floor((t - 2.5) / 4.6) + 1);
        while (shown < k && t > 2.5) {
          tx.append(el3("p", { textContent: lines[shown++] }));
        }
        if (t >= dur) return wake();
        run.raf = requestAnimationFrame(frame3);
      };
      run = { raf: requestAnimationFrame(frame3), night };
      box.onclick = () => wake();
      box.focus({ preventScroll: true });
    }
    function wake() {
      if (!run) return;
      cancelAnimationFrame(run.raf);
      const night = run.night;
      run = null;
      const box = $2("dream");
      box.classList.add("wake");
      setTimeout(() => {
        box.hidden = true;
      }, 900);
      if (time2.mode !== "stand") time2.setMode("stand");
      let h = night ? 7.2 + Math.random() * 1.2 : S5.hour + 1.5;
      if (night && S5.hour >= 19) time2.nextDay();
      if (h >= 24) h -= 24;
      setHour2(h, true);
      toast2(
        `Вы проснулись в ${Math.floor(h)}:${String(Math.round(h % 1 * 60)).padStart(2, "0")}. Во сне часы не шли: время теперь стоит, вернуть ход — в панели «Свет и время».`
      );
      rig2.dirty = true;
    }
    return {
      sleep,
      wake,
      get on() {
        return !!run;
      }
    };
  }

  // src/ui/main.js
  var ACTIONS2 = [...ACTIONS, ...STORY_ACTS];
  var $ = (id) => document.getElementById(id);
  var D2 = window.VILLA || {};
  var params = new URLSearchParams(location.search);
  var store = {
    get(k) {
      try {
        return localStorage.getItem("villa." + k);
      } catch {
        return null;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem("villa." + k, v);
      } catch {
      }
    }
  };
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches || params.has("still");
  var small = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 700;
  var quality = params.get("q") || store.get("quality") || (small ? "eco" : "high");
  var SHEETS = ["rooms", "palace", "found", "light", "help"];
  var S4 = { mode: "orbit", view: null, zone: null, hour: HOURS.day, floor: 0, target: null, front: true };
  var rig = new Rig({ reduced });
  var walker = makeWalker(ROOMS, floorOf);
  var engine = null;
  var palace = null;
  var games = null;
  var time = null;
  var story = null;
  var dreams = null;
  var minis = [];
  var MAIN = ["front", "foyer", "living", "dining", "kitchen", "bedroom", "bath", "garden"];
  var now = () => performance.now();
  var lookOf = (v) => v.look;
  var foot2 = (v) => {
    const e = eyeOf(v, floorOf);
    return [e[0], e[1] - DIM.eye, e[2]];
  };
  function goTo(id, look = null, done = null) {
    const v = viewById[id];
    if (!v) return false;
    if (S4.play) games.leave(true);
    const to = foot2(v), aimAt = look || lookOf(v), from = S4.mode === "visit" && !rig.fade ? [rig.pos[0], rig.pos[1] - DIM.eye, rig.pos[2]] : null;
    const same = from && Math.hypot(from[0] - to[0], from[2] - to[2]) < 0.15 && Math.abs(from[1] - to[1]) < 0.2, near = from && S4.zone && (zonePath(S4.zone, v.zone) || []).length <= 3;
    S4.target = id;
    const arrive = () => {
      S4.view = id;
      S4.target = null;
      S4.zone = v.zone;
      refresh();
      if (done) done();
    };
    const e = [to[0], to[1] + DIM.eye, to[2]];
    if (same) {
      rig.turn(aimAt, now());
      rig.move.done = arrive;
    } else {
      const y = from && walker.floor(from[0], from[2], from[1], 0.6), p = near && y !== null ? walker.path([from[0], y, from[2]], to) : null;
      if (p) {
        const t = sampleTrack(walker, p);
        rig.walk(t.points, t.length, aimAt, now(), arrive);
      } else rig.jump(e, aimAt, now(), arrive);
    }
    if (S4.mode !== "visit") {
      S4.mode = "visit";
    }
    refresh();
    return true;
  }
  function orbit(name = "front") {
    if (S4.play) games.leave(true);
    S4.mode = "orbit";
    S4.view = null;
    S4.zone = null;
    S4.target = null;
    S4.orbit = name;
    rig.toOrbit(name, now());
    refresh();
  }
  function plan(floor = S4.zone && zoneById[S4.zone].floor || 0) {
    if (S4.play) games.leave(true);
    if (S4.mode === "visit") S4.back = S4.view || S4.zone && roomByZone[S4.zone].views[0].id;
    S4.mode = "plan";
    S4.floor = floor;
    S4.target = null;
    rig.toPlan(floor, now());
    refresh();
  }
  function visit() {
    if (S4.mode !== "visit") goTo(S4.back || S4.view || ROUTE[0]);
  }
  function step2(d) {
    if (S4.mode !== "visit") return goTo(S4.back || ROUTE[0]);
    const cur = S4.target || S4.view;
    let i = ROUTE.indexOf(cur);
    if (i < 0) i = ROUTE.findIndex((r) => viewById[r].zone === (S4.zone || "court")) - (d > 0 ? 1 : 0);
    return goTo(ROUTE[(i + d + ROUTE.length) % ROUTE.length]);
  }
  function reset() {
    if (S4.mode === "orbit") orbit(S4.orbit || "front");
    else if (S4.mode === "plan") {
      rig.mode = "visit";
      rig.toPlan(S4.floor, now());
    } else {
      rig.fov = 60;
      goTo(S4.view || S4.target || S4.zone && roomByZone[S4.zone].views[0].id || ROUTE[0]);
    }
  }
  var settleAt = 0;
  var idleAt = 0;
  var hearAt = 0;
  function setHour(h, instant = false, drift = false) {
    h = (h % 24 + 24) % 24;
    engine.applyHour(h);
    S4.hour = h;
    if (drift) {
      if (settleAt <= now()) settleAt = now() + 6e3;
    } else settleAt = instant ? 0 : now() + 260;
    if (!drift && time && time.mode === "stand") store.set("hour", h.toFixed(2));
    if (instant) engine.settle(S4.zone);
    const e = engine.air.elevation;
    $("b-light").textContent = clockText(h);
    $("hour").value = h;
    $("hour-text").textContent = clockText(h);
    const mo = engine.air.moon;
    $("hour-sun").textContent = e > 0 ? `солнце на ${Math.round(e)}° над горизонтом` : mo.elevation > 0 ? `Луна на ${Math.round(mo.elevation)}°, освещена на ${Math.round(mo.lit * 100)}%` : e > -6 ? "сумерки" : "ночь, Луна за горизонтом";
    document.querySelectorAll("[data-hour]").forEach((b2) => b2.setAttribute("aria-pressed", !!time && Math.abs(time.preset(b2.dataset.hour) - h) < 0.05));
    rig.dirty = true;
  }
  function mood(m = S4.hour > 18 || S4.hour < 6 ? "day" : "evening") {
    if (time && time.mode === "clock") time.setMode("stand");
    setHour(HOURS[m], true);
  }
  var toastAt = 0;
  function rowsSaved() {
    try {
      const r = JSON.parse(store.get("cellarRows") || "[]");
      return Array.isArray(r) ? r.slice(0, 8) : [];
    } catch {
      return [];
    }
  }
  function cellarRows2() {
    const r = rowsSaved(), ini = store.get("initials") || "";
    growCellar(r.length);
    walker.setExtra(grownSolids(grownPiers(r.length)));
    engine.setCellarRows(
      r.length,
      r.map((q) => [ini, q.date, "«" + q.name + "»"].filter(Boolean).join("  "))
    );
  }
  function grow(p) {
    const r = rowsSaved();
    if (r.length >= 8) return false;
    r.push({ date: (/* @__PURE__ */ new Date()).toLocaleDateString("ru-RU"), name: p.name });
    store.set("cellarRows", JSON.stringify(r));
    cellarRows2();
    toast(
      r.length === 1 ? "Внизу, у края, пол стал длиннее на одну плиту." : "Внизу, у края, прибавилась ещё одна плита."
    );
    return true;
  }
  function setInitials(t) {
    store.set("initials", t.trim().slice(0, 12));
    cellarRows2();
  }
  function toast(t) {
    const b2 = $("toast");
    b2.textContent = t;
    b2.hidden = false;
    clearTimeout(toastAt);
    toastAt = setTimeout(() => {
      b2.hidden = true;
    }, 9e3);
  }
  var el2 = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  };
  function refresh() {
    document.body.dataset.mode = S4.mode;
    for (const b2 of $("modes").children) b2.setAttribute("aria-current", b2.dataset.mode === S4.mode);
    const v = viewById[S4.target || S4.view], z = v ? zoneById[v.zone] : S4.mode === "visit" && S4.zone ? zoneById[S4.zone] : null;
    $("where").textContent = S4.play === "scope" ? "Телескоп" : S4.mode === "orbit" ? ORBITS[S4.orbit || "front"].title : S4.mode === "plan" ? (SECTIONS[S4.floor] || FLOORS[S4.floor]).title : v ? z.title === v.title || innerWidth <= 860 ? v.title : `${z.title}: ${v.title.toLowerCase()}` : z ? z.title : "";
    const nx = $("next");
    nx.replaceChildren();
    const add = (t, f2, cur) => {
      const b2 = el2("button", { textContent: t, onclick: f2 });
      if (cur) b2.setAttribute("aria-current", "true");
      nx.append(b2);
    };
    if (S4.mode === "orbit")
      for (const [k, o] of Object.entries(ORBITS)) add(o.title, () => orbit(k), k === (S4.orbit || "front"));
    else if (S4.mode === "plan") {
      FLOORS.filter((f2) => !f2.hidden).forEach((f2) => add(f2.title, () => plan(f2.index), f2.index === S4.floor));
      for (const [k, s2] of Object.entries(SECTIONS)) add(s2.title, () => plan(k), k === S4.floor);
    } else if (z) {
      for (const n2 of neighbours(z.id).filter(
        (q, i, a) => !zoneById[q.zone].hidden && a.findIndex((r) => r.zone === q.zone) === i
      ))
        add(zoneById[n2.zone].title, () => goTo(roomByZone[n2.zone].views[0].id));
      add("Наружу, к фасаду", () => orbit());
    }
    const on2 = nx.querySelector('[aria-current="true"]');
    if (on2) nx.scrollLeft = on2.offsetLeft - nx.offsetLeft - 20;
    edge();
    document.querySelectorAll(".p-zone").forEach((r) => r.classList.toggle("here", !!z && S4.mode === "visit" && r.dataset.zone === z.id));
    const f = z && z.floor !== null ? z.floor : S4.mode === "plan" && !SECTIONS[S4.floor] ? S4.floor : 0;
    minis.forEach((m, i) => {
      m.style.display = i === f ? "" : "none";
    });
    $("mini").style.visibility = S4.mode === "plan" ? "hidden" : "";
    $("rooms").querySelectorAll("[data-view]").forEach((b2) => b2.setAttribute("aria-current", b2.dataset.view === (S4.target || S4.view) && S4.mode === "visit"));
    if (engine) engine.doorGoal = S4.front ? 1 : 0;
    if (S4.mode === "visit" && v) history.replaceState(null, "", "#" + v.id);
    else history.replaceState(null, "", location.pathname + location.search);
    buildMarks();
    rig.dirty = true;
  }
  function edge() {
    const n2 = $("next");
    n2.classList.toggle("more", n2.scrollWidth - n2.clientWidth - n2.scrollLeft > 6);
    n2.classList.toggle("less", n2.scrollLeft > 6);
  }
  var marks = [];
  function buildMarks() {
    const box = $("marks");
    box.replaceChildren();
    marks = [];
    if (S4.mode === "plan" && !SECTIONS[S4.floor])
      for (const q of ZONES.filter((q2) => q2.floor === S4.floor)) {
        const [x0, z0, x1, z1] = q.rect, b2 = el2("button", {
          className: "room",
          textContent: q.title,
          onclick: () => goTo(roomByZone[q.id].views[0].id)
        });
        box.append(b2);
        marks.push({
          b: b2,
          at: [
            (x0 + x1) / 2,
            FLOORS[S4.floor].y + 1.3,
            q.id === "landing" ? -6.4 : q.id === "foyer" ? 7.4 : (z0 + z1) / 2 + (z1 > 5 ? 2.2 : -2.2) * (q.id === "gallery" ? 0 : 1)
          ],
          plan: true
        });
      }
    if (S4.mode !== "visit" || S4.target || !S4.zone) return;
    const z = S4.zone;
    for (const n2 of neighbours(z).filter((q) => !zoneById[q.zone].hidden || zoneById[z].hidden)) {
      const fy = n2.link.kind === "stair" ? zoneById[z].floor === 1 ? 4.6 : 1.7 : n2.link.kind === "steps" || n2.link.kind === "path" ? floorOf(z) + 1 : FLOORS[zoneById[z].floor ?? zoneById[n2.zone].floor ?? 0].y + 1.55;
      const at = n2.link.kind === "spiral" ? [
        SPIRAL.x - (z === "attic" ? 0.9 : 0.2),
        z === "attic" ? 2 * DIM.storey + 1.2 : DIM.storey + 1.5,
        SPIRAL.z + 0.9
      ] : n2.link.kind === "stair" ? [0, fy, zoneById[z].floor === 1 ? -3.4 : 3.3] : [n2.link.at[0], fy, n2.link.at[1]];
      const b2 = el2("button", {
        textContent: zoneById[n2.zone].title,
        onclick: () => goTo(roomByZone[n2.zone].views[0].id)
      });
      box.append(b2);
      marks.push({ b: b2, at });
    }
    for (const v of VIEWS.filter((q) => q.zone === z))
      if (v.id !== S4.view) {
        const p = foot2(v), b2 = el2("button", { className: "dot", onclick: () => goTo(v.id) }, el2("span", { textContent: v.title }));
        b2.setAttribute("aria-label", v.title);
        box.append(b2);
        marks.push({ b: b2, at: [p[0], p[1] + 0.05, p[2]] });
      }
  }
  function sight(a, b2) {
    const L = Math.hypot(b2[0] - a[0], b2[1] - a[1], b2[2] - a[2]), n2 = Math.ceil(L / 0.12);
    for (let i = 1; i < n2 - 3; i++) {
      const t = i / n2, x = a[0] + (b2[0] - a[0]) * t, y = a[1] + (b2[1] - a[1]) * t, z = a[2] + (b2[2] - a[2]) * t;
      for (const s2 of walker.near(x, z))
        if ((s2.wall || s2.id === "slab") && y > s2.y0 && y < s2.y1 && Math.abs(x - s2.x) < s2.hx && Math.abs(z - s2.z) < s2.hz)
          return false;
    }
    return true;
  }
  function placeMarks() {
    engine.palaceOn = !!S4.palaceOn;
    const visit2 = S4.mode === "visit";
    for (const g2 of engine.palace.children)
      g2.visible = S4.palaceOn && engine.sees(g2.userData.zone) && (!visit2 || sight(rig.pos, g2.userData.at));
    const used = [];
    for (const m of marks) {
      const p = engine.project(m.at);
      let ok = m.plan ? p.x > 0 && p.x < innerWidth && p.y > 60 && p.y < innerHeight - 90 : p.front && p.x > 30 && p.x < innerWidth - 30 && p.y > 110 && p.y < innerHeight - 120 && sight(rig.pos, m.at);
      let y = p.y;
      if (ok && !m.plan) {
        for (const u of used) if (Math.abs(u[0] - p.x) < 130 && Math.abs(u[1] - y) < 46) y = u[1] - 48;
        used.push([p.x, y]);
      }
      m.b.style.visibility = ok && !rig.busy ? "visible" : "hidden";
      m.box = ok && !rig.busy && !m.plan ? [p.x, y, m.w = m.w || m.b.offsetWidth] : null;
      m.b.style.transform = `translate(-50%, -50%) translate(${p.x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  }
  function sheet3(id, open) {
    if (id === "palace" && open !== false) {
      S4.palaceOn = true;
      rig.dirty = true;
    }
    queueMicrotask(() => {
      document.body.dataset.sheet = SHEETS.find((s2) => !$(s2).hidden) || "";
      if (engine) {
        engine.shift = document.body.dataset.sheet === "palace" && innerWidth <= 860 && innerHeight > innerWidth ? 0.27 : 0;
        rig.dirty = true;
      }
    });
    for (const s2 of SHEETS) {
      const on2 = s2 === id ? open ?? $(s2).hidden : false;
      if ($(s2).hidden === !on2) continue;
      $(s2).hidden = !on2;
      const tab = $("b-" + s2);
      if (tab) tab.setAttribute("aria-expanded", on2);
      if (on2) {
        const f = $(s2).querySelector(".body button, .body textarea, .body input") || $(s2).querySelector(".close");
        if (f && !small) f.focus();
      } else if ($(s2).contains(document.activeElement) || document.activeElement === document.body)
        (tab || $("stage")).focus();
    }
  }
  function buildRooms() {
    const col = (title, f, zones, extra) => {
      const c2 = el2("div", {}, el2("h3", { textContent: title }));
      if (f !== null) c2.insertAdjacentHTML("beforeend", planSvg(f));
      const l = el2("div", { className: "places" });
      for (const z of zones)
        for (const v of roomByZone[z.id].views) {
          const b2 = el2(
            "button",
            {
              onclick: () => {
                sheet3("rooms", false);
                goTo(v.id);
              }
            },
            v.title
          );
          b2.dataset.view = v.id;
          if (z.stage !== "A")
            b2.append(el2("small", { textContent: z.stage === "B" ? "обстановка в работе" : "комната на будущее" }));
          l.append(b2);
        }
      c2.append(l);
      if (extra) c2.append(extra);
      return c2;
    };
    const c = el2(
      "div",
      { className: "cols" },
      col(
        "Двор и сад",
        null,
        ZONES.filter((z) => z.floor === null)
      ),
      col(
        "Первый этаж",
        0,
        ZONES.filter((z) => z.floor === 0)
      ),
      col(
        "Второй этаж",
        1,
        ZONES.filter((z) => z.floor === 1),
        col(
          "Чердак",
          null,
          ZONES.filter((z) => z.floor === 2)
        )
      )
    );
    $("rooms").querySelector(".body").append(c);
    $("mini").innerHTML = planSvg(0, { labels: false }) + planSvg(1, { labels: false }) + planSvg(2, { labels: false });
    minis = [...$("mini").children];
    document.addEventListener("click", (e) => {
      const z = e.target.closest && e.target.closest(".p-zone");
      if (z && !$("fallback").contains(z)) {
        sheet3("rooms", false);
        goTo(roomByZone[z.dataset.zone].views[0].id);
      }
    });
  }
  var MOVE = /* @__PURE__ */ new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight"]);
  var held = /* @__PURE__ */ new Set();
  var vel = [0, 0];
  var was = null;
  function loose() {
    S4.view = null;
    S4.target = null;
    S4.zone = zoneAt(rig.pos[0], rig.pos[1], rig.pos[2]) || S4.zone;
    refresh();
  }
  function roam(dt) {
    const k = (c2) => held.has(c2) ? 1 : 0, f = k("KeyW") - k("KeyS"), r = k("KeyD") - k("KeyA"), L = Math.hypot(f, r) || 1, v = f || r ? k("ShiftLeft") || k("ShiftRight") ? 4.2 : 2.1 : 0, s2 = Math.sin(rig.yaw), c = Math.cos(rig.yaw), a = 1 - Math.exp(-dt * 9);
    vel[0] += ((-s2 * f + c * r) / L * v - vel[0]) * a;
    vel[1] += ((-c * f - s2 * r) / L * v - vel[1]) * a;
    if (v && (rig.busy ? rig.move.kind !== "cut" : true) && (S4.view || S4.target)) {
      rig.stop();
      loose();
    }
    if (Math.hypot(vel[0], vel[1]) > 0.02 && !rig.busy) {
      const y = rig.foot ?? rig.pos[1] - DIM.eye, dx = vel[0] * dt, dz = vel[1] * dt, q = spiralStep(rig.pos[0], rig.pos[2], y, dx, dz) || stroll(walker, rig.pos[0], rig.pos[2], y, dx, dz);
      if (q) {
        rig.pos = [q.x, rig.pos[1], q.z];
        rig.foot = q.foot;
        if (q.turn) rig.yaw += q.turn;
      }
      rig.dirty = true;
      const z = zoneAt(rig.pos[0], rig.pos[1], rig.pos[2]);
      if (z && z !== S4.zone) loose();
    } else if (rig.busy) rig.foot = null;
    if (rig.foot !== null && rig.foot !== void 0 && !rig.busy) {
      const g2 = rig.foot + DIM.eye - rig.pos[1];
      if (Math.abs(g2) > 2e-3) {
        rig.pos[1] += g2 * (1 - Math.exp(-dt * 11));
        rig.dirty = true;
      }
    }
    if (was) {
      const mx = rig.pos[0] - was[0], mz = rig.pos[2] - was[2];
      if (Math.hypot(mx, mz) > 1e-3 && !(rig.busy && rig.move.kind === "cut"))
        for (const id of [...engine.shut, ...S4.front ? [] : ["door-main"]]) {
          const d = byId[id], ex = d.at[0] - rig.pos[0], ez = d.at[2] - rig.pos[2];
          if (Math.abs(d.at[1] - rig.pos[1]) < 1.2 && Math.hypot(ex, ez) < 1.8 && ex * mx + ez * mz > 0) act(d, false);
        }
    }
    was = rig.pos.slice();
  }
  var cellarOpen = () => !!engine && clockTrue(engine.day, engine.year, S4.hour) && engine.air.sun === 0;
  function stairLoop() {
    const c = CELLAR, [x, y, z] = rig.pos, foot3 = y - DIM.eye;
    if (S4.looping || x < c.x0 - 0.1 || x > c.x1 + 0.1 || z > c.zTop || z < c.landing || foot3 > c.loop || cellarOpen())
      return;
    const n2 = (+store.get("stairs") || 0) + 1;
    store.set("stairs", n2);
    S4.looping = true;
    const at = [x, c.yTop + DIM.eye, c.zTop + 0.35], d = [-Math.sin(rig.yaw) * Math.cos(rig.pitch), Math.sin(rig.pitch), -Math.cos(rig.yaw) * Math.cos(rig.pitch)], look = at.map((v, k) => v + d[k]);
    const say = n2 === 1 ? "Лестница вывела наверх." : n2 === 3 ? "Ступени те же. Верх тот же." : n2 === 7 ? "Сколько ни спускайся — наверху." : null;
    rig.jump(at, look, now(), () => {
      S4.looping = false;
      rig.foot = c.yTop;
      loose();
      if (say) toast(say);
    });
  }
  function discMorning() {
    const d = S4.discSelf;
    if (!d) return;
    const t = (S4.year || 0) * 400 * 24 + S4.day * 24 + S4.hour, dawn = d.t - d.h + (d.h < 6 ? 6 : 30);
    if (t >= dawn || t < d.t - 0.01) {
      S4.discSelf = null;
      engine.playing = false;
      gramophone(false);
      if (S4.zone === "attic") toast("Утро. Пластинка остановилась сама.");
    }
  }
  function kettle2() {
    if (!S4.kettleAt || !engine.burner.visible) return;
    const k = S4.zone === "kitchen" ? 1 : S4.zone && indoor(S4.zone) ? 0.35 : 0.12;
    if (now() >= S4.kettleAt) {
      if (!S4.kettleOn) {
        S4.kettleOn = true;
        if (S4.zone === "kitchen") toast("Чайник закипел и свистит.");
      }
      if (Math.abs((S4.kettleK || 0) - k) > 0.01) {
        S4.kettleK = k;
        whistle(true, k);
      }
    }
  }
  function passGate(a) {
    const n2 = (+store.get("road") || 0) + 1;
    store.set("road", n2);
    const say = [
      "Дорога за воротами шла прямо, не сворачивая, — и вывела к воротам.",
      "Вы шли дольше. Горы не приблизились. Снова ворота.",
      "Дорога ведёт к воротам. Как и было написано.",
      "Ворота не заперты. Дорога за ними ведёт сюда же."
    ][Math.min(n2, 4) - 1];
    rig.jump(a.eye, a.look, now(), () => {
      loose();
      toast(say);
    });
    step("gravel");
  }
  function listen() {
    const far = (p) => Math.hypot(p[0] - rig.pos[0], (p[1] - rig.pos[1]) * 2.5, p[2] - rig.pos[2]);
    for (const [id, t] of engine.taps) if (t.on) waterDistance(id, far(byId[id].at));
    if (engine.playing)
      discDistance(
        S4.mode === "visit" ? S4.discSelf ? Math.min(far(byId.gramophone.at), 13) : far(byId.gramophone.at) : 30
      );
    if (S4.zone !== "attic") S4.discRuns = 0;
    discMorning();
    let o = 0;
    if (S4.mode === "visit") {
      for (const w2 of WINDOWS)
        if (opened.has(w2.id)) {
          const d = far(w2.at);
          if (d < 9) o = Math.max(o, 1 / (1 + (d / 2.4) ** 2));
        }
    }
    {
      const wd = (S4.weather || { wind: 0.1 }).wind, by = {};
      for (const q of WINDOWS) if (opened.has(q.id)) by[q.zone] = 1;
      for (const zz of Object.keys(engine.drafts || {})) engine.setDraft(zz, by[zz] ? 0.35 + wd : 0);
    }
    const w = S4.weather || { rain: 0, wind: 0.1, snow: 0, cover: 0 }, z = S4.mode === "visit" ? S4.zone : null, inside = !!z && indoor(z), upper = inside && (zoneById[z].floor || 0) >= 1, near = (q) => z === q || neighbours(z || "").some((n2) => n2.zone === q && !engine.shut.has(n2.link.id));
    const outLevel = S4.mode !== "visit" ? 0.5 : inside ? o : 1, winter = S4.weather && S4.weather.cover > 0.5, night = S4.hour > 18.4 || S4.hour < 5.5;
    outdoors(outLevel * (w.rain > 0.3 ? 0.15 : 1) * (winter ? night ? 0 : 0.35 : 1), night);
    ambience({
      hiss: w.rain * (inside ? 0.12 + 0.6 * o : 1) * (S4.mode === "visit" ? 1 : 0.6),
      roof: w.rain * (z === "attic" ? 1 : upper ? 0.35 : inside ? 0.15 : 0),
      wind: w.wind * (inside ? z === "attic" ? 0.45 : 0.1 + 0.5 * o : S4.mode === "visit" ? 1 : 0.5),
      tick: near("dining") ? (z === "dining" ? 1 : 0.3) / (1 + (far(byId.clock.at) / 3) ** 2) * 1.6 : 0,
      fire: z === "living" && !engine.fireOff ? 1 / (1 + (far(byId.fire.at) / 3) ** 2) : 0
    });
    if (S4.mode === "visit" && !S4.play) {
      const d = Math.hypot(rig.pos[0] - (listen.p || rig.pos)[0], rig.pos[2] - (listen.p || rig.pos)[2]);
      listen.walk = (listen.walk || 0) + Math.min(d, 1);
      if (listen.walk > 0.7) {
        listen.walk = 0;
        if (!inside && w.cover > 0.5) step("snow");
        else if ((z === "attic" || z === "landing" || z === "gallery") && Math.random() < 0.12) step("creak");
      }
    }
    listen.p = rig.pos.slice();
  }
  function tapAt(x, y) {
    if (S4.mode !== "visit") return;
    if (S4.play === "chess") return games.chessTap(x, y);
    if (S4.play && S4.play !== "seat") return;
    const { o, d } = engine.ray(x, y);
    let best = null, bt = 6;
    const along = (p2, r, far) => {
      const q = p2.map((v, i) => v - o[i]), t = q[0] * d[0] + q[1] * d[1] + q[2] * d[2];
      return t > 0.2 && t < far && Math.hypot(q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t) < r ? t : 1e9;
    };
    for (const g2 of engine.palace.children)
      if (g2.visible && along(g2.userData.at, 0.3 * (g2.userData.k || 1), 12) < 1e9) {
        palace.pick(engine.palace.children.indexOf(g2));
        return;
      }
    for (const a2 of ACTIONS2)
      if (here(a2) && a2 !== S4.seat) {
        let t = 1e9;
        if (a2.kind === "door" && isOn(a2)) {
          for (const b2 of LEAVES2[a2.id] || []) {
            const q = rayBox(b2, o, d);
            if (q !== null && q < 4.2 && Math.abs(b2.y0 - (rig.pos[1] - DIM.eye)) < 1.5) t = Math.min(t, q);
          }
        } else t = along(a2.at, a2.r, 4.2);
        if (t < bt && sight(rig.pos, a2.at)) {
          bt = t;
          best = a2;
        }
      }
    const hit = groundHit(o, d);
    if (best && bt < (hit ? hit.t + (best.kind === "seat" ? 0.1 : 0.4) : 9)) return act(best);
    if (S4.play || !hit || hit.t > 16 || !sight(rig.pos, [hit.at[0], hit.at[1] + 0.05, hit.at[2]])) return;
    const p = hit.at, y0 = rig.pos[1] - DIM.eye, f = walker.floor(rig.pos[0], rig.pos[2], y0, 0.6);
    if (f === null || walker.blocker(...p)) return;
    const path = walker.path([rig.pos[0], f, rig.pos[2]], p, 3e4);
    if (!path) return;
    const T13 = sampleTrack(walker, path), a = path[path.length - 2], L = Math.hypot(p[0] - a[0], p[2] - a[2]) || 1;
    rig.walk(
      T13.points,
      T13.length,
      [p[0] + (p[0] - a[0]) / L * 5, p[1] + DIM.eye - 0.35, p[2] + (p[2] - a[2]) / L * 5],
      now(),
      loose
    );
    S4.view = null;
    rig.foot = null;
    refresh();
  }
  var byId = Object.fromEntries(ACTIONS2.map((a) => [a.id, a]));
  var LEAVES2 = {};
  var opened = /* @__PURE__ */ new Set();
  for (const b2 of leafSolids()) (LEAVES2[b2.id.slice(5)] = LEAVES2[b2.id.slice(5)] || []).push(b2);
  var here = (a) => a.sides ? a.sides.includes(S4.zone) : a.zone === S4.zone;
  var isOn = (a) => a.kind === "front" ? !!S4.front : a.kind === "lamp" ? engine.lampState(a.group) : a.kind === "door" ? !engine.shut.has(a.id) : a.kind === "tap" ? engine.taps.get(a.id).on : a.kind === "fire" ? !engine.fireOff : a.kind === "window" ? opened.has(a.id) : a.kind === "disc" ? !!engine.playing : a.kind === "burner" ? engine.burner.visible : a.kind === "lid" ? engine.lidOpen(a.id) : a === S4.seat;
  var DO = {
    lid: (a, on2) => {
      engine.setLid(a.id, on2);
      rig.dirty = true;
      on2 ? thud(a.id === "fridge" ? 0.9 : 0.7) : click(0.55, 0.25);
    },
    gate: (a) => passGate(a),
    sleep: (a) => dreams.sleep(a),
    doc: (a) => story.read(a),
    lamp: (a) => {
      time.toggle(a);
      click(0.6, 0.15);
    },
    front: (a, on2, sound) => {
      S4.front = !on2;
      engine.doorGoal = S4.front ? 1 : 0;
      if (sound) thud(on2 ? 0.7 : 1.2);
    },
    door: (a, on2, sound) => {
      engine.setDoor(a.id, on2);
      if (sound) thud(on2 ? 0.8 : 1.3);
    },
    tap: (a, on2) => {
      engine.setTap(a.id, !on2);
      on2 ? waterOff(a.id) : waterOn(a.id, a.n > 1);
    },
    spin: (a) => engine.spin(a.id),
    window: (a, on2) => {
      on2 ? opened.delete(a.id) : opened.add(a.id);
      engine.setSash(a.sash, !on2);
      click(0.7, 0.25);
      thud(1.5);
    },
    fire: (a, on2) => {
      engine.fireOff = on2;
      engine.fire.userData.k = on2 ? 0 : engine.air.fire;
    },
    piano: () => sitDown(),
    seat: (a) => a === S4.seat ? games.leave() : games.sit(a),
    chess: (a) => games.chess(a),
    type: (a) => games.typewriter(a),
    scope: (a) => games.scope(a),
    book: (a) => games.read(a),
    plan: () => plan(zoneById[S4.zone].floor || 0),
    orbit: () => orbit(),
    hour: () => sheet3("light"),
    disc: (a, on2) => {
      if (on2) {
        if (S4.discSelf) {
          toast("Игла не поднимается: пластинка играет сама. До утра её не остановить.");
          return;
        }
        engine.playing = false;
        gramophone(false);
        return;
      }
      S4.discRuns = (S4.discRuns || 0) + 1;
      engine.playing = true;
      gramophone(true);
      if (S4.discRuns >= 4) {
        S4.discRuns = 0;
        S4.discSelf = { t: (S4.year || 0) * 400 * 24 + S4.day * 24 + S4.hour, h: S4.hour };
        toast(
          "Игла опустилась сама, раньше, чем вы отпустили рычаг. Теперь прелюдию слышно по всему дому — и до утра её не снять."
        );
      }
    },
    rock: (a) => {
      engine.rock(a.id);
      thud(0.7);
    },
    burner: (a, on2) => {
      S4.kettleAt = on2 ? 0 : now() + 26e3;
      if (on2) {
        whistle(false);
        S4.kettleOn = false;
        S4.kettleK = 0;
      }
      engine.burner.visible = !on2;
      on2 ? waterOff("burner") : (click(1.3, 0.3), waterOn("burner", true));
      if (!on2) waterDistance("burner", 4);
    },
    flush: () => {
      waterOn("flush", true);
      setTimeout(() => waterOff("flush"), 3200);
    },
    chime: () => {
      const h = clockStrikes(S4.hour, engine.day, engine.year);
      for (let i = 0; i < h; i++) bell(330, 0.32, 0.1 + i * 1.25);
    }
  };
  function act(a, sound = true) {
    rig.dirty = true;
    DO[a.kind](a, isOn(a), sound);
  }
  var actBtn = /* @__PURE__ */ new Map();
  var REACH = { piano: 3.4, chess: 3, seat: 1.9, window: 2.1, type: 2.4 };
  var MINOR = { seat: 150, window: 130, lamp: 170 };
  function besideDoor(a) {
    const L = a.jambs.map((p) => [p, engine.project(p)]).filter(([, p]) => p.front && p.x > 74 && p.x < innerWidth - 74).sort((p, q) => Math.abs(p[1].x - innerWidth / 2) - Math.abs(q[1].x - innerWidth / 2));
    return L.length ? L[0][0] : a.at;
  }
  function placeActs() {
    const show = S4.mode === "visit" && (!S4.play || S4.play === "seat") && !rig.fade ? ACTIONS2.filter(
      (a) => here(a) && a !== S4.seat && (!a.finale || story && story.done) && !(S4.play && (a.kind === "seat" || a.kind === "door"))
    ).map((a) => {
      const at = a.kind === "door" && isOn(a) ? besideDoor(a) : a.at;
      return { a, at, d: Math.hypot(at[0] - rig.pos[0], at[2] - rig.pos[2]) };
    }).filter((q) => q.d < (REACH[q.a.kind] || 2.7)).map((q) => ({ ...q, p: engine.project(q.at) })).filter(
      (q) => q.p.front && q.p.x > 70 && q.p.x < innerWidth - 70 && q.p.y > 100 && q.p.y < innerHeight - 110 && sight(rig.pos, q.at)
    ).map((q) => ({
      ...q,
      k: Math.abs(q.p.x - innerWidth / 2) + (MINOR[q.a.kind] || 0) + (q.a.kind === "door" && isOn(q.a) ? 140 : 0)
    })).sort((p, q) => p.k - q.k).slice(0, 2) : [];
    S4.near = show[0] ? show[0].a : null;
    const ids = new Set(show.map((q) => q.a.id)), taken = marks.filter((m) => m.box).map((m) => m.box);
    for (const [id, b2] of actBtn)
      if (!ids.has(id)) {
        b2.remove();
        actBtn.delete(id);
      }
    show.forEach((q, i) => {
      let b2 = actBtn.get(q.a.id);
      const t = isOn(q.a) ? q.a.off : q.a.on, key = t + i;
      if (!b2) {
        b2 = el2("button", { onclick: () => act(q.a) });
        actBtn.set(q.a.id, b2);
        $("acts").append(b2);
      }
      if (b2.dataset.t !== key) {
        b2.dataset.t = key;
        b2.textContent = t;
        if (!i) b2.append(el2("kbd", { textContent: "E" }));
        b2.w = b2.offsetWidth;
      }
      let y = q.p.y + 34;
      for (let n2 = 0; n2 < 6; n2++) {
        const c = taken.find((c2) => Math.abs(c2[0] - q.p.x) < (c2[2] + b2.w) / 2 + 6 && Math.abs(c2[1] - y) < 50);
        if (!c) break;
        y = c[1] + 51;
      }
      taken.push([q.p.x, y, b2.w]);
      b2.style.visibility = y < innerHeight - 90 ? "" : "hidden";
      b2.style.transform = `translate(-50%, -50%) translate(${q.p.x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });
  }
  function useNearest() {
    if (S4.near) act(S4.near);
    else if (S4.play === "seat") games.leave();
  }
  var sounding = /* @__PURE__ */ new Map();
  var PC = {};
  "KeyZ KeyS KeyX KeyD KeyC KeyV KeyG KeyB KeyH KeyN KeyJ KeyM Comma KeyL Period Semicolon Slash".split(" ").forEach((c, i) => {
    PC[c] = i;
  });
  "KeyQ Digit2 KeyW Digit3 KeyE KeyR Digit5 KeyT Digit6 KeyY Digit7 KeyU KeyI Digit9 KeyO Digit0 KeyP".split(" ").forEach((c, i) => {
    PC[c] = 12 + i;
  });
  var NAMES = ["до", "", "ре", "", "ми", "фа", "", "соль", "", "ля", "", "си"];
  var OCT = [
    "субконтроктава",
    "контроктава",
    "большая октава",
    "малая октава",
    "первая октава",
    "вторая октава",
    "третья октава",
    "четвёртая октава",
    "пятая октава"
  ];
  var base2 = 48;
  function press(m, down) {
    if (m < LOW || m > HIGH) return;
    const b2 = $("k-board").querySelector(`[data-m="${m}"]`);
    if (b2) b2.classList.toggle("on", down);
    engine.pressKey(m, down);
    rig.dirty = true;
    const old = sounding.get(m);
    if (old) {
      old.stop(down ? 0.05 : 0.22);
      sounding.delete(m);
    }
    if (down) {
      const n2 = noteOn(m, 0.85);
      if (n2) sounding.set(m, n2);
    }
  }
  function pianoKey(e, down) {
    if (e.code === "Escape" || !(e.code in PC)) {
      if (down && (e.code === "ArrowLeft" || e.code === "ArrowRight")) {
        shift(e.code === "ArrowRight" ? 12 : -12);
        return true;
      }
      return false;
    }
    if (!(e.repeat && down)) press(base2 + PC[e.code], down);
    e.preventDefault();
    return true;
  }
  function shift(d) {
    for (const m of [...sounding.keys()]) press(m, false);
    base2 = Math.max(24, Math.min(84, base2 + d));
    board();
  }
  function board() {
    const n2 = innerWidth < 600 ? 12 : 24, box = $("k-board"), w = [];
    box.replaceChildren();
    for (let m = base2; m <= base2 + n2; m++) if (NAMES[m % 12]) w.push(m);
    const W4 = 100 / w.length;
    for (let m = base2; m <= base2 + n2; m++) {
      const white = !!NAMES[m % 12], i = w.filter((q) => q < m).length, k = el2("i", { className: white ? "w" : "b" });
      k.dataset.m = m;
      k.dataset.n = NAMES[m % 12];
      k.style.left = (white ? i * W4 : i * W4 - W4 * 0.3) + "%";
      k.style.width = (white ? W4 : W4 * 0.6) + "%";
      box.append(k);
    }
    $("k-name").textContent = OCT[Math.floor(base2 / 12) - 1] || "";
  }
  function mountKeys() {
    const box = $("k-board"), P2 = /* @__PURE__ */ new Map(), at = (e) => {
      const q = document.elementFromPoint(e.clientX, e.clientY);
      return q && q.dataset && q.dataset.m ? +q.dataset.m : null;
    };
    box.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      box.setPointerCapture(e.pointerId);
      const m = at(e);
      P2.set(e.pointerId, m);
      if (m) press(m, true);
    });
    box.addEventListener("pointermove", (e) => {
      if (!P2.has(e.pointerId)) return;
      const m = at(e), o = P2.get(e.pointerId);
      if (m === o) return;
      if (o) press(o, false);
      if (m) press(m, true);
      P2.set(e.pointerId, m);
    });
    const up = (e) => {
      const m = P2.get(e.pointerId);
      if (m) press(m, false);
      P2.delete(e.pointerId);
    };
    for (const t of ["pointerup", "pointercancel"]) box.addEventListener(t, up);
    $("k-down").onclick = () => shift(-12);
    $("k-up").onclick = () => shift(12);
    $("k-close").onclick = () => leavePiano();
    addEventListener("resize", () => {
      if (S4.play === "piano") board();
    });
  }
  function sitDown() {
    games.enter("piano", { eye: PIANO.seat, look: PIANO.look });
    $("keys").hidden = false;
    board();
  }
  function leavePiano() {
    games.leave();
  }
  new MutationObserver(() => {
    if (document.body.dataset.play !== "piano" && !$("keys").hidden) {
      for (const m of [...sounding.keys()]) press(m, false);
      $("keys").hidden = true;
    }
  }).observe(document.body, { attributes: true, attributeFilter: ["data-play"] });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      quiet();
      outdoors(0, false);
      if (engine && engine.taps) {
        for (const [id, t] of engine.taps) if (t.on) engine.setTap(id, false);
        whistle(false);
        S4.kettleOn = false;
        S4.kettleK = 0;
        S4.kettleAt = 0;
        engine.burner.visible = false;
        if (engine.playing) {
          engine.playing = false;
          gramophone(false);
          S4.discSelf = null;
        }
      }
    }
  });
  function bindInput() {
    const c = $("stage"), P2 = /* @__PURE__ */ new Map();
    let pinch = null, moved = 0, downAt = 0;
    const two = () => {
      const [a, b2] = [...P2.values()];
      return { d: Math.hypot(a.x - b2.x, a.y - b2.y), x: (a.x + b2.x) / 2, y: (a.y + b2.y) / 2 };
    };
    c.addEventListener("pointerdown", (e) => {
      c.setPointerCapture(e.pointerId);
      P2.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (P2.size === 2) pinch = two();
      moved = P2.size > 1 ? 99 : 0;
      downAt = now();
      if (S4.play === "piano") {
        const k = engine.keyUnder(e.clientX, e.clientY);
        if (k) {
          P2.get(e.pointerId).key = k;
          press(k, true);
        }
      }
    });
    c.addEventListener("pointermove", (e) => {
      const p = P2.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (p.key) {
        const k = engine.keyUnder(e.clientX, e.clientY);
        if (k !== p.key) {
          press(p.key, false);
          p.key = k || -1;
          if (k) press(k, true);
        }
        return;
      }
      if (P2.size === 1) {
        if (e.buttons & 2 || e.shiftKey) rig.pan(dx, dy);
        else rig.drag(dx, dy);
      } else if (P2.size === 2 && pinch) {
        const q2 = two();
        if (q2.d > 10 && pinch.d > 10) rig.zoom(pinch.d / q2.d);
        rig.pan(q2.x - pinch.x, q2.y - pinch.y);
        pinch = q2;
      }
    });
    const up = (e) => {
      const p = P2.get(e.pointerId);
      if (p && p.key) {
        press(p.key, false);
        moved = 99;
      }
      if (p && e.type === "pointerup" && P2.size === 1 && moved < 9 && now() - downAt < 420) tapAt(e.clientX, e.clientY);
      P2.delete(e.pointerId);
      pinch = P2.size === 2 ? two() : null;
    };
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) c.addEventListener(t, up);
    c.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        rig.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * 18e-4));
      },
      { passive: false }
    );
    c.addEventListener("contextmenu", (e) => e.preventDefault());
    c.addEventListener("dblclick", () => {
      if (S4.mode === "plan") {
      }
    });
    addEventListener("keydown", (e) => {
      if (dreams && dreams.on) {
        if (e.key === "Escape" || e.key === " " || e.key === "Enter" || e.code === "KeyE") {
          e.preventDefault();
          dreams.wake();
        }
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (S4.play === "piano" && pianoKey(e, true)) return;
      if (S4.play === "book" && games.bookKey(e)) return;
      const t = e.target, typing = t.matches && t.matches("input:not([type=range]), textarea");
      if (e.key === "Escape") {
        if (S4.play && !SHEETS.some((k) => !$(k).hidden)) return games.leave();
        if (SHEETS.some((s2) => !$(s2).hidden)) sheet3(null);
        else if (rig.stop()) loose();
        return;
      }
      if (typing) return;
      if (MOVE.has(e.code) && S4.mode === "visit" && (!S4.play || S4.play === "seat")) {
        if (S4.play && !e.code.startsWith("Shift")) games.leave();
        held.add(e.code);
        rig.dirty = true;
        e.preventDefault();
        return;
      }
      const a = 0.09, K2 = {
        ArrowLeft: () => rig.look(a, 0),
        ArrowRight: () => rig.look(-a, 0),
        ArrowUp: () => rig.look(0, a * 0.7),
        ArrowDown: () => rig.look(0, -a * 0.7),
        "+": () => rig.zoom(0.9),
        "=": () => rig.zoom(0.9),
        "-": () => rig.zoom(1.11)
      };
      if (K2[e.key]) {
        if (t.closest && t.closest(".sheet")) return;
        e.preventDefault();
        return K2[e.key]();
      }
      if (e.repeat) return;
      const C2 = {
        KeyN: () => step2(1),
        KeyP: () => step2(-1),
        PageDown: () => step2(1),
        PageUp: () => step2(-1),
        KeyO: () => orbit(),
        KeyM: () => plan(),
        KeyV: visit,
        KeyL: () => mood(),
        BracketLeft: () => {
          if (time.mode === "clock") time.setMode("stand");
          setHour(S4.hour - 1, true);
        },
        BracketRight: () => {
          if (time.mode === "clock") time.setMode("stand");
          setHour(S4.hour + 1, true);
        },
        KeyK: () => sheet3("rooms"),
        KeyJ: () => sheet3("palace"),
        KeyE: useNearest,
        KeyH: () => sheet3("help"),
        KeyR: reset
      };
      if (C2[e.code]) {
        e.preventDefault();
        return C2[e.code]();
      }
      if (/^[1-8]$/.test(e.key)) {
        const m = MAIN[+e.key - 1];
        if (m === "front") orbit("front");
        else goTo(m);
      }
    });
    addEventListener("keyup", (e) => {
      held.delete(e.code);
      if (S4.play === "piano") pianoKey(e, false);
    });
    addEventListener("blur", () => held.clear());
    for (const b2 of $("modes").children)
      b2.onclick = () => ({ orbit, plan: () => plan(), visit })[b2.dataset.mode](b2.dataset.mode === "orbit" ? void 0 : void 0);
    $("b-prev").onclick = () => step2(-1);
    $("b-next").onclick = () => step2(1);
    $("b-reset").onclick = reset;
    $("hour").oninput = (e) => setHour(+e.target.value);
    for (const s2 of SHEETS) {
      if ($("b-" + s2)) $("b-" + s2).onclick = () => sheet3(s2);
      $(s2).querySelector(".close").onclick = () => sheet3(s2, false);
    }
    const q = $("b-quality");
    q.textContent = quality === "high" ? "Включить экономный режим" : "Включить высокое качество";
    q.onclick = () => {
      store.set("quality", quality === "high" ? "eco" : "high");
      const u = new URL(location.href);
      u.searchParams.delete("q");
      location.replace(u.href);
      location.reload();
    };
  }
  var last = 0;
  var slow = 0;
  var frames = 0;
  var count = 0;
  var times = [];
  function resize() {
    engine.resize(innerWidth, innerHeight);
    rig.dirty = true;
  }
  function frame2(t) {
    requestAnimationFrame(frame2);
    if (document.hidden || !engine || engine.lost) {
      last = t;
      return;
    }
    const dt = Math.min(0.1, (t - last) / 1e3);
    last = t;
    draw(t, dt);
  }
  function draw(t, dt) {
    if (time) time.tick(t, dt);
    if (story) story.tick(t);
    rig.update(t);
    if (S4.mode === "visit" && !S4.play) {
      roam(dt);
      stairLoop();
      if (S4.zone === "cellar" && !params.has("cellar") && !store.get("cellarPassed")) store.set("cellarPassed", "1");
    }
    if (t > hearAt) {
      hearAt = t + 160;
      listen();
    }
    const pose = rig.pose();
    if (pose.mode === "visit" && !S4.target) {
    }
    const inZone = pose.mode === "visit" ? zoneAt(pose.pos[0], pose.pos[1], pose.pos[2]) : null;
    if (engine.stale && t >= settleAt) {
      engine.settle(inZone);
      rig.dirty = true;
    }
    if (inZone && engine.ready(inZone)) rig.dirty = true;
    else if (!rig.busy && t > idleAt) {
      idleAt = t + 350;
      if (engine.idleCapture()) rig.dirty = true;
    }
    if (engine.drip(dt, pose.mode === "visit" && inZone === "kitchen")) rig.dirty = true;
    if (engine.stepFog()) rig.dirty = true;
    kettle2();
    const live = engine.live(pose, inZone) && !reduced;
    if (!rig.dirty && !live) return false;
    rig.dirty = false;
    const snap = reduced || rig.busy && rig.move.kind === "cut" || dt === 0;
    if (engine.adapt(pose, inZone, dt, snap)) rig.dirty = true;
    engine.cull(pose.mode === "visit" && !engine.renderer.shadowMap.needsUpdate ? inZone : null);
    engine.setView(pose);
    placeMarks();
    placeActs();
    const a = now();
    engine.render(reduced ? 1.3 : t / 1e3, dt);
    $("veil").style.opacity = rig.fade;
    count++;
    const you = pose.mode === "visit";
    for (const s2 of document.querySelectorAll(".plan"))
      if (s2.offsetParent !== null)
        placeYou(
          s2,
          pose.pos || [0, 0, 0],
          pose.yaw || 0,
          you && +s2.dataset.floor === (pose.pos[1] > 7.9 ? 2 : pose.pos[1] > 3.4 ? 1 : 0)
        );
    if (dt > 0 && dt < 0.099) {
      times.push(dt * 1e3);
      if (times.length > 600) times.shift();
    }
    if (live && !params.has("fix")) {
      frames++;
      if (dt > 0.036) slow++;
      if (frames >= 45) {
        if (slow > 30 && engine.dpr > 0.6) {
          engine.dpr = Math.max(0.6, engine.dpr * 0.8);
          resize();
        }
        frames = slow = 0;
      }
    }
    return true;
  }
  function fallback(reason) {
    document.body.dataset.state = "fallback";
    $("splash").hidden = true;
    $("splash").style.display = "none";
    $("fallback").hidden = false;
    $("fall-text").textContent = reason + " Ниже — планы этажей и снимки комнат.";
    $("fall-plans").innerHTML = FLOORS.filter((f) => !f.hidden).map((f) => `<div><h2>${f.title}</h2>${planSvg(f.index, { interactive: false })}</div>`).join("");
    $("fall-list").replaceChildren(
      ...ROOMS.filter((r) => zoneById[r.zone].stage !== "later" && !zoneById[r.zone].hidden).map((r) => {
        const src = (D2.stills || {})[r.views[0].id], a = el2("article");
        if (src) a.append(el2("img", { src, alt: zoneById[r.zone].title, loading: "lazy", width: 640, height: 360 }));
        a.append(el2("h2", { textContent: zoneById[r.zone].title }), el2("p", { textContent: r.text }));
        return a;
      })
    );
  }
  var lightKeys = () => Object.keys(D2.light && (D2.light.data || D2.light.url) || {});
  async function lightChunk(k) {
    const L = D2.light, src = L.data ? Uint8Array.from(atob(L.data[k]), (c) => c.charCodeAt(0)) : new Uint8Array(await (await fetch(L.url[k])).arrayBuffer());
    const s2 = new Response(new Blob([src]).stream().pipeThrough(new DecompressionStream("gzip")));
    return new Uint8Array(await s2.arrayBuffer());
  }
  async function readLight(first) {
    if (!D2.light) return null;
    const chunks = {};
    await Promise.all(
      lightKeys().filter((k) => first.has(k)).map(async (k) => {
        chunks[k] = await lightChunk(k);
      })
    );
    return { meta: D2.light.meta, chunks };
  }
  async function start2() {
    const bar = (p, text) => {
      $("load-bar").style.width = Math.round(p * 100) + "%";
      $("load-text").textContent = "Готовим " + text;
    }, pause = () => new Promise((r) => setTimeout(r, 0));
    buildRooms();
    try {
      engine = new Engine($("stage"), quality === "eco" ? "eco" : "high");
    } catch (e) {
      console.warn(e);
      return fallback("Браузер не смог включить трёхмерную графику (WebGL).");
    }
    if (params.has("dpr")) engine.dpr = +params.get("dpr");
    $("stage").addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      engine.lost = true;
      document.body.dataset.state = "loading";
      $("load-text").textContent = "Видеокарта прервала работу, восстанавливаем";
    });
    $("stage").addEventListener("webglcontextrestored", () => location.reload());
    try {
      try {
        await Promise.race([
          Promise.all(
            ["Caveat", "Bad Script", "Marck Script", "Neucha"].map((f) => document.fonts.load(`24px "${f}"`, "Аа"))
          ),
          new Promise((r) => setTimeout(r, 2500))
        ]);
      } catch {
      }
      const pr = datePair(dayOfYear(/* @__PURE__ */ new Date())), first = /* @__PURE__ */ new Set(["lamp", "eq", pr.a, pr.b]);
      let light = null;
      try {
        light = await readLight(first);
      } catch (e) {
        console.warn("Запечённый свет не прочитан", e);
      }
      await engine.load(light, bar, pause);
      engine.pvs = D2.pvs;
      setTimeout(async () => {
        for (const k of lightKeys().filter((q) => !first.has(q))) {
          try {
            engine.addChunk(k, await lightChunk(k));
            rig.dirty = true;
          } catch (e) {
            console.warn("часть света не прочитана", k, e);
          }
        }
      }, 1500);
      if (D2.frost) {
        const img = new Image();
        img.onload = () => {
          engine.setFrost(img);
          rig.dirty = true;
        };
        img.src = D2.frost;
      }
      resize();
      addEventListener("resize", resize);
      bindInput();
      $("next").addEventListener("scroll", edge);
      addEventListener("resize", edge);
      mountKeys();
      games = mountPlay({
        S: S4,
        rig,
        engine: () => engine,
        $,
        el: el2,
        store,
        now,
        refresh,
        loose,
        toPalace: (t) => {
          sheet3("palace", true);
          palace.fill(t);
        },
        evening: () => {
          let h2 = HOURS.evening;
          while (h2 < 23.75 && sunAt(h2, engine.day).elevation > -3) h2 += 0.25;
          setHour(h2, true);
        },
        dark: () => engine.air.sun === 0,
        sheet: (id) => sheet3(id),
        stopWalk: () => {
          held.clear();
          vel[0] = vel[1] = 0;
          rig.foot = null;
        }
      });
      games.setup();
      if (games.typed()) engine.games.type(games.typed());
      palace = mountPalace({
        box: $("palace").querySelector(".body"),
        loci: LOCI,
        viewById,
        goTo,
        engine,
        rig,
        store,
        refresh,
        view: () => S4,
        onFull: grow,
        initials: setInitials
      });
      cellarRows2();
      let h = params.has("cellar") ? "cellar" : location.hash.slice(1) || (params.has("orbit") || params.has("manual") ? "" : "court");
      if (viewById[h] && zoneById[viewById[h].zone].hidden && !params.has("cellar") && !store.get("cellarPassed")) {
        h = "side-area";
        if (location.hash) history.replaceState(null, "", location.pathname + location.search + "#side-area");
      }
      if (viewById[h]) {
        const v = viewById[h], e = eyeOf(v, floorOf);
        rig.mode = "visit";
        rig.pos = e;
        rig.fov = 60;
        Object.assign(rig, { yaw: 0 });
        const d = v.look.map((x, i) => x - e[i]);
        rig.yaw = Math.atan2(-d[0], -d[2]);
        rig.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
        S4.mode = "visit";
        S4.view = h;
        S4.zone = v.zone;
      }
      engine.setLid("fridge", true, true);
      engine.setLid("fridge-drawer", true, true);
      engine.setLid("cellar-door", !params.has("cellar"), true);
      walker.lids = (id) => engine.lidOpen(id);
      engine.onDrip = () => drip(S4.zone === "kitchen" ? 1 : 0.4);
      engine.onThunder = (d) => thunder(d, S4.mode === "visit" && S4.zone && indoor(S4.zone) ? 0.6 : 1);
      setVolume(+(store.get("volume") ?? 1));
      story = mountStory({
        S: S4,
        rig,
        $,
        el: el2,
        store,
        games,
        sheet: (id) => sheet3(id),
        engine: () => engine,
        toast,
        dark: () => engine.air.sun === 0,
        palaces: () => palace
      });
      story.mount();
      $("help-found").onclick = () => sheet3("found");
      refresh();
      engine.snapDoors();
      time = mountTime({ S: S4, engine: () => engine, $, store, rig, now, setHour });
      dreams = mountDreams({ S: S4, $, el: el2, store, engine: () => engine, games, rig, now, setHour, time, story, toast });
      {
        const l = params.get("light"), d = params.get("date");
        time.start(l ? l in HOURS ? HOURS[l] : +l || HOURS.day : null);
        if (d) {
          const [y, m, q] = d.split("-").map(Number);
          if (y) time.setDate(new Date(y, m - 1, q), true);
        }
        if (params.get("sky")) time.setSky(params.get("sky"));
        if (params.get("lamps")) time.setLamps(params.get("lamps"));
        engine.snapDoors();
        if (params.has("lit")) {
          time.setLamps("manual");
          const on2 = new Set(params.get("lit").split(","));
          GROUPS.forEach((g2, i) => engine.setLamp(i, on2.has(g2), true));
        }
      }
      draw(now(), 0);
      document.body.dataset.state = "ready";
      if (!params.has("manual"))
        requestAnimationFrame((t) => {
          last = t;
          frame2(t);
        });
    } catch (e) {
      console.error(e);
      fallback("Дом не удалось собрать: " + e.message + ".");
    }
  }
  window.villa = {
    ACTIONS: ACTIONS2,
    opened,
    get story() {
      return story;
    },
    get dreams() {
      return dreams;
    },
    get time() {
      return time;
    },
    get games() {
      return games;
    },
    zoneAt,
    act,
    tapAt,
    held,
    press,
    leavePiano,
    S: S4,
    rig,
    goTo,
    orbit,
    plan,
    step: step2,
    mood,
    setHour,
    draw,
    VIEWS,
    ROUTE,
    get engine() {
      return engine;
    },
    get palace() {
      return palace;
    },
    stats: () => ({ ...engine.stats(), rendered: count, frame: pct() })
  };
  function pct() {
    const s2 = [...times].sort((a, b2) => a - b2);
    return s2.length ? { n: s2.length, p50: +s2[s2.length >> 1].toFixed(1), p95: +s2[Math.floor(s2.length * 0.95)].toFixed(1) } : null;
  }
  start2();
})();

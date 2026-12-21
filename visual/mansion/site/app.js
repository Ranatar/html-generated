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
    { id: "upper", index: 1, title: "Второй этаж", y: S, ceiling: 2 * S - SL }
  ];
  var ZONES = [
    { id: "court", title: "Парадный двор", floor: null, rect: [-27, 14.1, 27, 45], stage: "A", accent: "фонтан на оси подъезда" },
    { id: "portico", title: "Портик", floor: null, rect: [-4.7, HZ, 4.7, 14.1], stage: "A", accent: "четыре колонны и дверь" },
    { id: "foyer", title: "Фойе", floor: 0, rect: [-BAY, -4.4, BAY, IZ], stage: "A", accent: "лестница и свет сверху" },
    { id: "living", title: "Гостиная", floor: 0, rect: [-IX, 0.1, -BAY - P, IZ], stage: "A", accent: "камин" },
    { id: "dining", title: "Столовая", floor: 0, rect: [BAY + P, 0.1, IX, IZ], stage: "A", accent: "стол на оси люстры" },
    { id: "kitchen", title: "Кухня", floor: 0, rect: [BAY + P, -IZ, IX, -0.1], stage: "A", accent: "остров" },
    { id: "library", title: "Библиотека", floor: 0, rect: [-IX, -IZ, -BAY - P, -0.1], stage: "A", accent: "книжные стены" },
    { id: "gallery", title: "Садовая галерея", floor: 0, rect: [-BAY, -IZ, BAY, -4.6], stage: "A", accent: "выход на террасу" },
    { id: "landing", title: "Верхняя галерея", floor: 1, rect: [-BAY, -IZ, BAY, IZ], stage: "A", accent: "взгляд на фойе сверху" },
    { id: "bedroom", title: "Спальня", floor: 1, rect: [-IX, 0.1, -BAY - P, IZ], stage: "A", accent: "кровать у окна" },
    { id: "bath", title: "Ванная", floor: 1, rect: [BAY + P, -IZ, IX, -0.1], stage: "A", accent: "ванна с открытой чашей" },
    { id: "dressing", title: "Гардеробная", floor: 1, rect: [-IX, -IZ, -BAY - P, -0.1], stage: "A", accent: "зеркало" },
    { id: "study", title: "Кабинет", floor: 1, rect: [BAY + P, 0.1, IX, IZ], stage: "A", accent: "стол у окна" },
    { id: "terrace", title: "Терраса", floor: null, rect: [-9, -14.4, 9, -HZ], stage: "A", accent: "балюстрада к саду" },
    { id: "garden", title: "Сад", floor: null, rect: [-27, -40, 27, -14.4], stage: "A", accent: "беседка и бассейн" },
    { id: "side", title: "Боковая дорожка", floor: null, rect: [HX, -14.4, 27, 14.1], stage: "A", accent: "проход между двором и садом" }
  ];
  var zoneById = Object.fromEntries(ZONES.map((z) => [z.id, z]));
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
    if (z >= s2.landingFrom) return Math.min(half, (s2.startZ + s2.tread - z) / (s2.startZ + s2.tread - s2.landingFrom) * half);
    if (z >= s2.landingTo) return half;
    return half + Math.min(half, (s2.landingTo - z) / (s2.landingTo - s2.endZ) * half);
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
  var PITS = [{ id: "pool", x0: -17.5, z0: -31, x1: -7.5, z1: -26 }];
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
  win("front1", 0, "landing", "court");
  win("back1", 0, "landing", "garden");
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
  opening("door-living-library", "door", "crossW0", -5.2, 1, 2.3, 0, ["living", "library"], { leaves: 1, into: "library" });
  opening("door-dining-kitchen", "door", "crossE0", 5.2, 1, 2.3, 0, ["dining", "kitchen"], { leaves: 1, into: "kitchen" });
  opening("door-bedroom", "door", "hallW1", 4.5, 1, 2.3, 0, ["landing", "bedroom"], { leaves: 1, into: "bedroom" });
  opening("door-study", "door", "hallE1", 4.5, 1, 2.3, 0, ["landing", "study"], { leaves: 1, into: "study" });
  opening("door-dressing", "door", "hallW1", -6.4, 1, 2.3, 0, ["landing", "dressing"], { leaves: 1, into: "dressing" });
  opening("door-bath", "door", "hallE1", -6.4, 1, 2.3, 0, ["landing", "bath"], { leaves: 1, into: "bath" });
  opening("door-bedroom-dressing", "door", "crossW1", -5.2, 1, 2.3, 0, ["bedroom", "dressing"], { leaves: 1, into: "dressing" });
  var openingById = Object.fromEntries(OPENINGS.map((o) => [o.id, o]));
  var passable = OPENINGS.filter((o) => o.type !== "window");
  var LINKS = passable.map((o) => ({ id: o.id, kind: o.type, a: o.sides[0], b: o.sides[1], at: openingCenter(o) }));
  LINKS.push(
    { id: "steps-front", kind: "steps", a: "court", b: "portico", at: [0, 13.2] },
    { id: "stair-main", kind: "stair", a: "foyer", b: "landing", at: [0, 0] },
    { id: "steps-garden", kind: "steps", a: "terrace", b: "garden", at: [0, -13.5] },
    { id: "path-court-side", kind: "path", a: "court", b: "side", at: [16, 14.1] },
    { id: "path-side-garden", kind: "path", a: "side", b: "garden", at: [16, -14.4] }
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
    const f = y > S - 0.9 ? 1 : 0;
    for (const q of ZONES) {
      if (q.floor !== null && q.floor !== f) continue;
      if (q.floor === null && f === 1) continue;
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
    const s2 = SECTIONS[id], run = s2.axis === "x" ? "x" : "z", out2 = [], add = (a, b, y0, y1, kind = "ink") => {
      if (b - a > 1e-3 && y1 - y0 > 1e-3) out2.push({ a, b, y0, y1, kind });
    };
    for (const w of WALLS) {
      if (w.axis !== run || s2.at < w.from || s2.at > w.to) continue;
      const y = FLOORS[w.floor].y, a = w.at - w.t / 2, b = w.at + w.t / 2, o = OPENINGS.find((q) => q.wall === w.id && Math.abs(q.at - s2.at) < q.w / 2);
      if (!o) {
        add(a, b, y, y + S);
        continue;
      }
      add(a, b, y, y + o.sill);
      add(a, b, y + o.sill + o.h, y + S);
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
    return out2;
  }
  function zonePath(from, to) {
    const prev = { [from]: null }, queue = [from];
    while (queue.length) {
      const z = queue.shift();
      if (z === to) break;
      for (const n2 of neighbours(z)) if (!(n2.zone in prev)) {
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
  var lerp = (a, b, t) => a + (b - a) * t;
  var lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  var ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  var wrap = (a) => {
    a = (a + Math.PI) % (2 * Math.PI);
    return a < 0 ? a + Math.PI : a - Math.PI;
  };
  var angleTo = (a, b, t) => a + wrap(b - a) * t;
  var aim = (from, to) => {
    const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
    return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
  };
  var clamp = (x, a, b) => Math.min(b, Math.max(a, x));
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
      if (this.mode !== "orbit") return this.cut(now2, () => {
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
      this.cut(now2, () => {
        this.mode = "visit";
        this.pos = at.slice();
        Object.assign(this, aim(at, look));
        this.fov = 60;
      }, done);
    }
    /** Проход по следу [[x, y, z], …] (высоты пола) с поворотом к look в конце. */
    walk(track, length, look, now2, done) {
      const eye = track.map((p) => [p[0], p[1] + DIM.eye, p[2]]), end = eye[eye.length - 1];
      if (this.reduced || this.mode !== "visit") return this.jump(end, look, now2, done);
      this.start({ kind: "walk", dur: clamp(length / 1.9, 0.9, 11) * 1e3, eye, end: aim(end, look), free: false, yaw0: this.yaw, pitch0: this.pitch, done }, now2);
    }
    turn(look, now2) {
      const a = aim(this.pos, look);
      this.start({ kind: "turn", dur: this.reduced ? 1 : 800, yaw0: this.yaw, pitch0: this.pitch, end: a }, now2);
    }
    /** Плавно перенести глаз в точку, не считаясь с обстановкой: сесть, встать. */
    glide(to, look, now2, done) {
      if (this.reduced) return this.jump(to, look, now2, done);
      this.start({ kind: "glide", dur: 1100, from: this.pos.slice(), to, yaw0: this.yaw, pitch0: this.pitch, end: aim(to, look), done }, now2);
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
        o.target = [clamp(o.target[0] - (dx * c + dy * s2) * k, -LIMIT.target, LIMIT.target), o.target[1], clamp(o.target[2] + (dx * s2 - dy * c) * k, -LIMIT.target, LIMIT.target)];
      }
    }
    zoom(f) {
      this.dirty = true;
      if (this.mode === "orbit") {
        if (this.move && this.move.kind === "orbit") this.move = null;
        this.orbit.dist = clamp(this.orbit.dist * f, ...LIMIT.dist);
      } else if (this.mode === "visit") this.fov = clamp(this.fov * f, ...LIMIT.fov);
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
      } else if (m.kind === "turn") {
        const k = ease(t);
        this.yaw = angleTo(m.yaw0, m.end.yaw, k);
        this.pitch = lerp(m.pitch0, m.end.pitch, k);
      } else if (m.kind === "walk") {
        const k = t < 0.15 ? t * t / 0.255 : t > 0.85 ? 1 - (1 - t) ** 2 / 0.255 : (t - 0.075) / 0.85, n2 = m.eye.length - 1, q = clamp(k, 0, 1) * n2, i = Math.min(n2 - 1, Math.floor(q));
        this.pos = n2 > 0 ? lerp3(m.eye[Math.max(0, i)], m.eye[i + 1], q - i) : m.eye[0].slice();
        if (!m.free) {
          const j = Math.min(n2, i + 9), a = m.eye[Math.max(0, i - 2)], b = m.eye[j], dir = Math.hypot(b[0] - a[0], b[2] - a[2]) > 0.05 ? aim(a, b) : { yaw: this.yaw, pitch: 0 }, blendIn = clamp(t * m.dur / 700, 0, 1), blendOut = clamp((t * m.dur - (m.dur - 1400)) / 1400, 0, 1);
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
        const pos = [o.target[0] + o.dist * c * Math.sin(o.az), o.target[1] + o.dist * Math.sin(o.el), o.target[2] + o.dist * c * Math.cos(o.az)];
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
  var solid = (id, x, z, hx, hz, y0, y1, ry = 0, extra = {}) => ({ id, x, z, hx, hz, y0, y1, ry, c: Math.cos(ry), s: Math.sin(ry), ...extra });
  function wallSolids() {
    const out2 = [];
    for (const w of WALLS) {
      const y = FLOORS[w.floor].y, top2 = y + S2, holes = OPENINGS.filter((o) => o.wall === w.id && o.type !== "window").sort((a, b) => a.at - b.at);
      const seg = (a, b, y0, y1, id) => {
        if (b - a < 1e-3) return;
        const m = (a + b) / 2, h = (b - a) / 2;
        out2.push(w.axis === "x" ? solid(id, m, w.at, h, w.t / 2, y0, y1, 0, { wall: true }) : solid(id, w.at, m, w.t / 2, h, y0, y1, 0, { wall: true }));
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
      const w = wallById[o.wall], y = FLOORS[w.floor].y, room = o.main ? "foyer" : w.outer ? o.sides.find((q) => zoneById[q].floor !== null) : o.into, [x0, z0, x1, z1] = zoneById[room].rect;
      const mid = w.axis === "x" ? (z0 + z1) / 2 : (x0 + x1) / 2, sg = Math.sign(mid - w.at), ry = w.axis === "x" ? sg > 0 ? 0 : Math.PI : sg > 0 ? Math.PI / 2 : -Math.PI / 2;
      const pos = w.axis === "x" ? [o.at, w.at] : [w.at, o.at], a = o.w / 2, L = o.w / o.leaves, open = o.main ? 1.62 : OPEN_ANGLE[o.type], tz = w.t / 2 + 0.03, c = Math.cos(ry), s2 = Math.sin(ry);
      for (const q of o.leaves === 2 ? [-1, 1] : [-1]) {
        const an = q < 0 ? -open : open + Math.PI, cx = q * a + Math.cos(an) * L / 2, cz = tz - Math.sin(an) * L / 2;
        out2.push(solid("leaf:" + o.id, pos[0] + c * cx + s2 * cz, pos[1] - s2 * cx + c * cz, L / 2, 0.025, y, y + (o.leafH || o.h), ry + an, { leaf: true }));
      }
    }
    return out2;
  }
  function itemSolids(items2, floorOf2) {
    return items2.filter((i) => i.solid !== false).map((i) => {
      const y = floorOf2(i.zone) + (i.y || 0);
      return solid(i.id, i.x, i.z, i.w / 2, i.d / 2, y, y + i.h, i.ry || 0, { item: true, zone: i.zone, round: i.round });
    });
  }
  function fixedSolids() {
    const V = VOID, y = S2, h = 1, t = 0.06, o = 0.07, out2 = [];
    out2.push(solid("rail", V.x0 - o, (V.z0 + V.z1) / 2, t, (V.z1 - V.z0) / 2 + o, y, y + h), solid("rail", V.x1 + o, (V.z0 + V.z1) / 2, t, (V.z1 - V.z0) / 2 + o, y, y + h), solid("rail", 0, V.z1 + o, V.x1 + o, t, y, y + h));
    for (const q of [-1, 1]) out2.push(solid("rail", q * (V.x1 + 1.2) / 2, V.z0 - o, (V.x1 - 1.2) / 2, t, y, y + h));
    const s2 = STAIR;
    out2.push(solid("stair", 0, (s2.startZ + s2.endZ) / 2, s2.halfWidth, (s2.startZ - s2.endZ) / 2, 0, S2 - DIM.slab, 0, { stair: true }));
    for (const x of COLUMNS.xs) out2.push(solid("column", x, COLUMNS.z, COLUMNS.r * 1.35, COLUMNS.r * 1.35, 0, 7));
    for (const q of [-1, 1]) {
      out2.push(solid("cheek", q * 4.12, 13.3, 0.5, 1, G, 0.05));
      out2.push(solid("balustrade", q * 5.6, PLATFORMS[1].z0 + 0.2, 3.4, 0.17, 0, 1));
      out2.push(solid("balustrade", q * 8.8, -11.1, 0.17, 1.55, 0, 1));
    }
    for (const q of [-1, 1]) out2.push(solid("hedge", q * 26.6, 2.4, 0.5, 42, G, 1));
    out2.push(solid("hedge", 0, -39.6, 27, 0.5, G, 1));
    out2.push(solid("gate", 0, SITE.z1 - 0.4, 27, 0.5, G, 1));
    return out2;
  }
  function slabSolids() {
    const V = VOID, y0 = S2 - DIM.slab, y1 = S2, out2 = [solid("slab", -(HX2 + V.x1) / 2, 0, (HX2 - V.x1) / 2, HZ2, y0, y1), solid("slab", (HX2 + V.x1) / 2, 0, (HX2 - V.x1) / 2, HZ2, y0, y1)];
    out2.push(solid("slab", 0, (V.z1 + HZ2) / 2, V.x1, (HZ2 - V.z1) / 2, y0, y1), solid("slab", 0, (V.z0 - HZ2) / 2, V.x1, (HZ2 + V.z0) / 2, y0, y1), solid("slab", 0, 0, HX2, HZ2, 2 * S2 - DIM.slab, 2 * S2));
    return out2;
  }
  function planDistance(b, x, z) {
    const dx = x - b.x, dz = z - b.z;
    if (b.round) return Math.max(0, Math.hypot(dx, dz) - b.hx);
    const u = Math.abs(b.c * dx - b.s * dz) - b.hx, v = Math.abs(b.s * dx + b.c * dz) - b.hz;
    return Math.hypot(Math.max(0, u), Math.max(0, v));
  }
  function supports(x, z) {
    const out2 = [];
    const st = Math.abs(x) <= STAIR.halfWidth - 0.13 ? stairHeight(z) : null;
    if (st !== null) out2.push(st);
    if (Math.abs(x) < HX2 && Math.abs(z) < HZ2) {
      if (!(Math.abs(x) < STAIR.halfWidth + 0.02 && z < STAIR.startZ + STAIR.tread && z > STAIR.endZ)) out2.push(0);
      if (!(x > VOID.x0 && x < VOID.x1 && z > VOID.z0 && z < VOID.z1)) out2.push(S2);
      return out2;
    }
    for (const p of PLATFORMS) if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) {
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
      this.cell = 2;
      this.map = /* @__PURE__ */ new Map();
      for (const b of solids) {
        const r = Math.hypot(b.hx, b.hz) + DIM.radius;
        const ex = Math.min(r, Math.abs(b.c) * b.hx + Math.abs(b.s) * b.hz + DIM.radius + 0.05), ez = Math.min(r, Math.abs(b.s) * b.hx + Math.abs(b.c) * b.hz + DIM.radius + 0.05);
        for (let i = Math.floor((b.x - ex) / this.cell); i <= Math.floor((b.x + ex) / this.cell); i++) for (let j = Math.floor((b.z - ez) / this.cell); j <= Math.floor((b.z + ez) / this.cell); j++) {
          const k = i + "," + j;
          if (!this.map.has(k)) this.map.set(k, []);
          this.map.get(k).push(b);
        }
      }
    }
    near(x, z) {
      return this.map.get(Math.floor(x / this.cell) + "," + Math.floor(z / this.cell)) || [];
    }
    /** Что мешает капсуле стоять здесь (или null). */
    blocker(x, y, z, r = DIM.radius) {
      for (const b of this.near(x, z)) {
        if (b.y1 <= y + 0.12 || b.y0 >= y + DIM.head) continue;
        if (b.stair && y > 4e-3) continue;
        if (b.id === "slab" && b.y1 <= y + 0.4) continue;
        if (planDistance(b, x, z) < r) return b;
      }
      return null;
    }
    /** Высота опоры, ближайшая к y и достижимая шагом. */
    floor(x, z, y, reach = RISE) {
      let best = null;
      for (const h of supports(x, z)) if (Math.abs(h - y) <= reach && (best === null || Math.abs(h - y) < Math.abs(best - y))) best = h;
      return best;
    }
    clear(a, b) {
      const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n2 = Math.max(1, Math.ceil(L / 0.08));
      let y = a[1];
      for (let i = 1; i <= n2; i++) {
        const x = a[0] + (b[0] - a[0]) * i / n2, z = a[2] + (b[2] - a[2]) * i / n2, h = this.floor(x, z, y, 0.1);
        if (h === null || this.blocker(x, h, z)) return false;
        y = h;
      }
      return Math.abs(y - b[1]) < 0.05;
    }
    /** Путь [[x, y, z], …] или null. */
    path(from, to, limit = 9e4) {
      const q = (v) => Math.round(v / STEP), key = (i, j, y) => i + "," + j + "," + Math.round(y / 0.9);
      const start3 = { i: q(from[0]), j: q(from[2]), y: from[1], g: 0, p: null }, heap = [], seen = /* @__PURE__ */ new Map();
      const H2 = (i, j, y) => Math.hypot(i * STEP - to[0], j * STEP - to[2]) + Math.abs(y - to[1]) * 1.2;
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
      start3.f = H2(start3.i, start3.j, start3.y);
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
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
          if (!a && !b) continue;
          const i = n2.i + a, j = n2.j + b, x = i * STEP, z = j * STEP, h = this.floor(x, z, n2.y);
          if (h === null) continue;
          const hit = this.blocker(x, h, z);
          if (hit) continue;
          const tight = this.blocker(x, h, z, DIM.radius + 0.22) ? 0.5 : 0, g = n2.g + Math.hypot(a, b) * STEP * (1 + tight), k = key(i, j, h);
          if (seen.has(k) && seen.get(k) <= g + 1e-9) continue;
          seen.set(k, g);
          push({ i, j, y: h, g, f: g + H2(i, j, h), p: n2 });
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
          const A = r[i], B = r[i + 1], L = Math.hypot(B[0] - A[0], B[2] - A[2]), k = Math.min(0.25, 0.45 / Math.max(L, 0.01)), m = (t) => {
            const x = A[0] + (B[0] - A[0]) * t, z = A[2] + (B[2] - A[2]) * t, y = A[1] + (B[1] - A[1]) * t;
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
  function sampleTrack(walker2, pts, ds = 0.1) {
    const out2 = [pts[0].slice()];
    let y = pts[0][1], len2 = 0;
    for (let i = 1; i < pts.length; i++) {
      const A = pts[i - 1], B = pts[i], L = Math.hypot(B[0] - A[0], B[2] - A[2]), n2 = Math.max(1, Math.round(L / ds));
      for (let k = 1; k <= n2; k++) {
        const x = A[0] + (B[0] - A[0]) * k / n2, z = A[2] + (B[2] - A[2]) * k / n2;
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
  var garden_default = (M2) => ({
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
    ...garden_default(M),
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
    porcelain: M(15921386, 0.14, { env: 0.8 }),
    cobalt: M(2573935, 0.18, { tex: "cobalt", size: 0.5, env: 0.8 }),
    painting: M(7039566, 0.6, { tex: "painting", size: 1 }),
    paintingB: M(8088142, 0.6, { tex: "paintingB", size: 1 }),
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
  function makeWalker(rooms2, floorOf2) {
    return new Walker([...wallSolids(), ...leafSolids(), ...fixedSolids(), ...slabSolids(), ...itemSolids(rooms2.flatMap((r) => r.items.map((i) => ({ ...i, zone: r.zone }))), floorOf2)]);
  }
  function eyeOf(view, floorOf2) {
    const y = floorOf2(view.zone), h = supports(view.at[0], view.at[1]).reduce((b, v) => Math.abs(v - y) < Math.abs(b - y) ? v : b, 1e9);
    return [view.at[0], h + DIM.eye, view.at[1]];
  }

  // src/core/sun.js
  var PLACE = { lat: 42, facadeAzimuth: 205 };
  var DAY = { dayOfYear: 262, hour: 15.2 };
  function sunDirection({ lat = PLACE.lat, facadeAzimuth = PLACE.facadeAzimuth, dayOfYear, hour }) {
    const R2 = Math.PI / 180, decl = 23.44 * R2 * Math.sin(2 * Math.PI * (dayOfYear - 81) / 365.25);
    const H2 = (hour - 12) * 15 * R2, p = lat * R2;
    const sinEl = Math.sin(p) * Math.sin(decl) + Math.cos(p) * Math.cos(decl) * Math.cos(H2), el3 = Math.asin(sinEl);
    const az = Math.atan2(Math.sin(H2), Math.cos(H2) * Math.sin(p) - Math.tan(decl) * Math.cos(p)) + Math.PI;
    const rel = az - facadeAzimuth * R2;
    return { dir: [-Math.sin(rel) * Math.cos(el3), sinEl, Math.cos(rel) * Math.cos(el3)], elevation: el3 / R2, azimuth: az / R2 };
  }

  // src/core/light.js
  var sunAt = (hour) => sunDirection({ dayOfYear: DAY.dayOfYear, hour });
  var BAKE_HOURS = [8.5, 12, DAY.hour, 17.2];
  var s = sunAt(DAY.hour);
  var SUN = { dir: s.dir, elevation: s.elevation, color: [3.6, 3, 2.25] };
  var LAMP_TINT = [1, 0.66, 0.38];
  var RANGE = { sky: 1.2, sun: 1.2, lamp: 2.4 };
  var KEYS = [
    { el: -11, sky: [0.05, 0.075, 0.14], sun: 0, tint: [1, 0.5, 0.25], lamp: 1, fire: 1.4, out: 1.7, in: 1.2, plan: 1.3, planOut: 1.4, zenith: [0.012, 0.022, 0.065], horizon: [0.17, 0.105, 0.1], fog: [0.05, 0.045, 0.06], stars: 1, jet: [0.09, 0.09, 0.12] },
    { el: -3, sky: [0.17, 0.19, 0.3], sun: 0, tint: [1, 0.42, 0.2], lamp: 0.75, fire: 1.2, out: 1.5, in: 1.5, plan: 1.7, planOut: 0.9, zenith: [0.05, 0.085, 0.22], horizon: [0.62, 0.34, 0.22], fog: [0.26, 0.19, 0.19], stars: 0.25, jet: [0.25, 0.25, 0.3] },
    { el: 3, sky: [0.42, 0.42, 0.5], sun: 0.32, tint: [1, 0.5, 0.24], lamp: 0.42, fire: 0.9, out: 1.12, in: 2.1, plan: 2.6, planOut: 0.45, zenith: [0.12, 0.22, 0.46], horizon: [0.95, 0.62, 0.38], fog: [0.62, 0.5, 0.42], stars: 0, jet: [0.6, 0.55, 0.52] },
    { el: 13, sky: [0.8, 0.8, 0.84], sun: 0.78, tint: [1, 0.76, 0.54], lamp: 0.22, fire: 0.7, out: 0.84, in: 2.5, plan: 3.6, planOut: 0.22, zenith: [0.17, 0.35, 0.7], horizon: [0.97, 0.82, 0.62], fog: [0.78, 0.74, 0.67], stars: 0, jet: [0.78, 0.8, 0.8] },
    { el: 28, sky: [1, 1.02, 1.06], sun: 1, tint: [1, 1, 1], lamp: 0.16, fire: 0.6, out: 0.74, in: 2.7, plan: 4.2, planOut: 0.17, zenith: [0.2, 0.4, 0.8], horizon: [0.96, 0.9, 0.78], fog: [0.8, 0.81, 0.78], stars: 0, jet: [0.8, 0.86, 0.9] }
  ];
  var mix = (a, b, t) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;
  function atmosphere(hour) {
    const sun = sunAt(hour), e = sun.elevation;
    let i = 1;
    while (i < KEYS.length - 1 && e > KEYS[i].el) i++;
    const A = KEYS[i - 1], B = KEYS[i], t = Math.max(0, Math.min(1, (e - A.el) / (B.el - A.el))), o = { hour, elevation: e, dir: sun.dir };
    for (const k in A) if (k !== "el") o[k] = mix(A[k], B[k], t);
    const H2 = BAKE_HOURS, w = H2.map(() => 0);
    if (hour <= H2[0]) w[0] = 1;
    else if (hour >= H2[H2.length - 1]) w[H2.length - 1] = 1;
    else {
      let j = 0;
      while (hour > H2[j + 1]) j++;
      const f = (hour - H2[j]) / (H2[j + 1] - H2[j]);
      w[j] = 1 - f;
      w[j + 1] = f;
    }
    o.weights = w;
    o.bounce = o.sun * 0.85;
    return o;
  }
  var HOURS = { min: 6, max: 22, day: DAY.hour, evening: 20.5 };
  var clockText = (h) => {
    const m = Math.round(h * 60);
    return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
  };

  // src/build/parts.js
  function baluster(M2, h, k = 1, seg = 7) {
    const p = [[0.022, 0], [0.022, 0.08], [0.012, 0.11], [0.02, 0.2], [0.027, 0.32], [0.016, 0.55], [0.011, 0.8], [0.018, 0.86], [0.018, 1]];
    M2.lathe(p.map(([r, y]) => [r * k, y * h]), seg);
  }
  function handrail(M2, pts) {
    M2.mat("woodDark").tube(pts.map((p) => [p[0], p[1] + 0.03, p[2]]), 0.034, 10);
  }
  function balustrade(M2, a, b, y, h = 0.95, gap = 0.15) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n2 = Math.max(1, Math.round(L / gap));
    M2.mat("trim");
    for (let i = 1; i < n2; i++) {
      const t = i / n2;
      M2.at(a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t, 0, () => baluster(M2, h));
    }
    handrail(M2, [[a[0], y + h, a[1]], [(a[0] + b[0]) / 2, y + h, (a[1] + b[1]) / 2], [b[0], y + h, b[1]]]);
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
  function stoneBalustrade(M2, a, b, y, h = 0.9) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    M2.at((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, ry, () => {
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
    for (let e = 0; e < 4; e++) for (let k = 0; k + 1 < P2.length; k++) {
      const f = (e + 1) % 4, q = (i, o, h) => [ring2[i][0] + sx[i] * o, ring2[i][1] + sy[i] * o, z + h];
      M2.quad(q(e, P2[k][0], P2[k][1]), q(f, P2[k][0], P2[k][1]), q(f, P2[k + 1][0], P2[k + 1][1]), q(e, P2[k + 1][0], P2[k + 1][1]), 0.8);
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
      M2.mat("glass").box(w - 0.22, h - 0.44, 6e-3, w / 2, 0.32, -t / 2, "kf", 2);
      M2.mat(mat);
    } else {
      M2.box(w, h, t, w / 2, 0, -t / 2);
      const rows = [[0.14, h * 0.3], [h * 0.34, h * 0.62], [h * 0.66, h - 0.13]], m = 0.11;
      for (const [a, b] of rows) {
        panelFrame(M2, m, a, w - m, b, 0);
        M2.at(w, 0, -t, Math.PI, () => panelFrame(M2, m, a, w - m, b, 0));
      }
    }
    M2.mat("gold");
    for (const [z, s2] of [[0, 1], [-t, -1]]) M2.at(w - 0.065, h * 0.42, z, 0, () => {
      M2.tilt(0, s2 * Math.PI / 2, () => M2.lathe([[0, 0], [0.032, 0], [0.03, 8e-3], [0.011, 0.014], [0.011, 0.04], [0.028, 0.055], [0.03, 0.07], [0.016, 0.085], [0, 0.087]], 12));
    });
  }
  function casing(M2, w, h, y0 = 0, full = false, cw = 0.12) {
    const t = 0.028, H2 = h + (full ? 0 : 0);
    for (const s2 of [-1, 1]) {
      M2.box(cw, H2, t, s2 * (w / 2 + cw / 2), y0, t / 2, "lrf");
      M2.box(0.03, H2, t + 0.014, s2 * (w / 2 + cw - 0.015), y0, (t + 0.014) / 2, "lrf");
    }
    M2.box(w + 2 * cw, cw, t, 0, y0 + H2, t / 2, "lrtf");
    M2.box(w + 2 * cw + 0.06, 0.035, t + 0.03, 0, y0 + H2 + cw, (t + 0.03) / 2);
  }
  function chandelier(M2, r, arms, drop) {
    M2.mat("gold").cyl(0.075, 0.05, 0.035, 14, 0, -0.035, 0);
    M2.tube([[0, -0.03, 0], [0, -drop / 2, 0], [0, -drop, 0]], 0.011, 6);
    const y = -drop;
    M2.lathe([[0, -0.42], [0.03, -0.41], [0.055, -0.36], [0.03, -0.31], [0.1, -0.24], [0.13, -0.17], [0.05, -0.1], [0.035, 0.02], [0.06, 0.08], [0.02, 0.14], [0, 0.15]], 16, 0, y, 0);
    for (let i = 0; i < arms; i++) M2.at(0, y, 0, i / arms * Math.PI * 2, () => {
      const pts = [];
      for (let k = 0; k <= 9; k++) {
        const t = k / 9;
        pts.push([0, -0.2 - 0.16 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 0.2 * t * t, 0.08 + (r - 0.08) * t]);
      }
      M2.mat("gold").tube(pts, 0.012, 6);
      const e = pts[9];
      M2.lathe([[0, 0], [0.05, 0.012], [0.055, 0.025], [0.02, 0.03], [0.016, 0.05], [0, 0.05]], 10, e[0], e[1], e[2]);
      M2.mat("porcelain").cyl(0.012, 0.012, 0.075, 8, e[0], e[1] + 0.045, e[2]);
      M2.mat("bulb").lathe([[0, 0], [0.014, 0.014], [0.016, 0.03], [6e-3, 0.055], [0, 0.066]], 8, e[0], e[1] + 0.12, e[2]);
      M2.mat("crystal");
      for (const [q, d] of [[0.55, 0.05], [0.8, 0.05], [1, 0.03]]) {
        const p = pts[Math.round(q * 9)];
        M2.lathe([[0, -0.07], [0.014, -0.045], [0, 0]], 6, p[0], p[1] - d + 0.02, p[2]);
      }
    });
    M2.mat("crystal").lathe([[0, -0.1], [0.026, -0.05], [0.012, 0]], 8, 0, y - 0.42, 0);
  }
  function framed(M2, w, h, mat, frame3 = "gold", fw = 0.09) {
    const b = [[0, 0], [0, 0.035], [fw * 0.3, 0.06], [fw * 0.65, 0.04], [fw * 0.8, 0.045], [fw, 0.018], [fw, 0]];
    M2.mat(frame3);
    const W4 = w / 2 + fw, H2 = h / 2 + fw, ring2 = [[-W4, -H2], [W4, -H2], [W4, H2], [-W4, H2]], sx = [1, -1, -1, 1], sy = [1, 1, -1, -1];
    for (let e = 0; e < 4; e++) for (let k2 = 0; k2 + 1 < b.length; k2++) {
      const f = (e + 1) % 4, q = (i, o, z) => [ring2[i][0] + sx[i] * o, ring2[i][1] + sy[i] * o, z];
      M2.quad(q(e, b[k2][0], b[k2][1]), q(f, b[k2][0], b[k2][1]), q(f, b[k2 + 1][0], b[k2 + 1][1]), q(e, b[k2 + 1][0], b[k2 + 1][1]), 0.5);
    }
    M2.mat(mat);
    const B = M2.batch(), k = B.uv.length;
    M2.grid([-w / 2, -h / 2, 0.012], [1, 0, 0], [0, 1, 0], M2.cuts(0, w), M2.cuts(0, h));
    for (let i = k; i < B.uv.length; i += 2) {
      B.uv[i] /= w;
      B.uv[i + 1] /= h;
    }
  }
  function curtains(M2, w, h, z = 0.13, cloth2 = "curtain") {
    M2.mat("gold").tube([[-w / 2 - 0.5, h + 0.03, z], [0, h + 0.03, z], [w / 2 + 0.5, h + 0.03, z]], 0.016, 8);
    for (const s2 of [-1, 1]) {
      M2.ball(0.035, 10, s2 * (w / 2 + 0.53), h + 0.03, z);
    }
    M2.mat(cloth2);
    for (const s2 of [-1, 1]) M2.surface((a, t) => {
      const tie = Math.exp(-(((t * h - h * 0.36) / 0.42) ** 2)), wd = 0.55 * (1 - 0.5 * tie), u = s2 > 0 ? a : 1 - a;
      return [s2 * (w / 2 + 0.46 - (1 - u) * wd), 0.02 + t * h, z + 0.032 * Math.sin(u * 6 * 2 * Math.PI) * (1 - 0.35 * tie) + 0.01 * Math.sin(u * 23 + t * 5)];
    }, 44, 9, 0.6, h);
    for (const s2 of [-1, 1]) M2.mat("gold").at(s2 * (w / 2 + 0.3), h * 0.36, z, 0, () => M2.box(0.34, 0.05, 0.13));
  }

  // src/rooms/foyer.js
  var foyer_default = {
    zone: "foyer",
    text: "Двусветный вестибюль. Марш ведёт на верхнюю галерею, по сторонам — гостиная и столовая, за аркой — выход к саду.",
    items: [
      { id: "foyer-console", title: "Консоль", type: "console", x: 3.24, z: 2.6, ry: -Math.PI / 2, w: 1.5, d: 0.44, h: 0.86 },
      { id: "foyer-mirror", title: "Зеркало", type: "mirror", x: 3.46, z: 2.6, y: 1.12, ry: -Math.PI / 2, w: 1.1, d: 0.08, h: 1.55 },
      { id: "foyer-vase", title: "Синяя ваза", type: "vase", x: 3.24, z: 2.6, y: 0.86, ry: -Math.PI / 2, w: 0.3, d: 0.3, h: 0.75 },
      { id: "foyer-bench", title: "Скамья", type: "bench", x: -3.22, z: 2.6, ry: Math.PI / 2, w: 1.4, d: 0.44, h: 0.48 },
      { id: "foyer-art", title: "Пейзаж с кипарисами", type: "art", x: -3.46, z: 2.6, y: 1.25, ry: Math.PI / 2, w: 1.5, d: 0.07, h: 1.1 },
      { id: "foyer-chandelier", title: "Большая люстра", type: "chandelier", x: 0, z: 5.1, y: 4.05, w: 1.7, d: 1.7, h: 2.85, solid: false },
      { id: "foyer-band", type: "band", x: 0, z: 0, w: 7, d: 13.3, h: 4e-3, solid: false },
      { id: "foyer-panels", type: "panels", x: 0, z: 0, w: 7, d: 13.3, h: 0.02, solid: false }
    ],
    build: {
      console(M2) {
        M2.mat("marble").rbox(1.5, 0.035, 0.44, 0.012, 0, 0.825, 0);
        M2.mat("gold").box(1.4, 0.09, 0.38, 0, 0.735, 0);
        for (const s2 of [-1, 1]) M2.at(s2 * 0.6, 0, 0, 0, () => {
          M2.surface((a, t) => {
            const w = 0.05 + 0.03 * Math.sin(t * Math.PI), z = 0.13 * Math.sin(t * Math.PI * 1.5) - 0.02, q = a * 2 * Math.PI;
            return [Math.cos(q) * w * 0.7, 0.735 * t, z + Math.sin(q) * -w];
          }, 10, 14);
          M2.box(0.14, 0.05, 0.2, 0, 0, 0);
        });
        M2.box(1.1, 0.03, 0.05, 0, 0.12, -0.02);
      },
      mirror(M2, it) {
        M2.at(0, it.h / 2, -0.03, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, "mirror"));
      },
      art(M2, it) {
        M2.at(0, it.h / 2, -0.03, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, "painting"));
      },
      vase(M2) {
        M2.mat("cobalt").lathe([[0, 0], [0.07, 0], [0.075, 0.02], [0.06, 0.04], [0.12, 0.14], [0.135, 0.22], [0.11, 0.31], [0.05, 0.37], [0.045, 0.41], [0.065, 0.43], [0.055, 0.43], [0.035, 0.4]], 24);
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
        for (const x of [-0.6, 0.6]) for (const z of [-0.15, 0.15]) M2.lathe([[0.02, 0], [0.028, 0.06], [0.018, 0.1], [0.032, 0.32]], 8, x, 0, z);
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
        for (const s2 of [-1, 1]) M2.at(s2 * 3.5, 0, 0, -s2 * Math.PI / 2, () => {
          const L = (z) => s2 < 0 ? -z : z;
          for (const [a, b] of [[7, 8.6], [0.9, 4.2], [-1.3, 0.6], [-4.1, -1.6]]) {
            const x0 = Math.min(L(a), L(b)), x1 = Math.max(L(a), L(b));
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
      { id: "foyer-stairfoot", title: "У подножия лестницы", at: [1.9, 4.3], look: [3.4, 1.55, 2.5], sees: "foyer-mirror" }
    ],
    loci: [
      { id: "foyer-1", title: "Скамья слева", at: [-2.7, 1.15, 2.75], view: "foyer" },
      { id: "foyer-2", title: "Тумба лестницы", at: [-1.13, 1.75, 3.62], view: "foyer" },
      { id: "foyer-3", title: "Под люстрой", at: [0, 3.35, 5.1], view: "foyer" },
      { id: "foyer-4", title: "Консоль с зеркалом", at: [3.05, 1.75, 2.6], view: "foyer" }
    ]
  };

  // src/rooms/landing.js
  var landing_default = {
    zone: "landing",
    text: "Кольцо галереи вокруг проёма. Отсюда фойе видно сверху, а двери ведут в спальню и ванную.",
    items: [
      { id: "landing-settee", title: "Канапе", type: "settee", x: 0, z: -8.35, w: 1.7, d: 0.7, h: 0.73 },
      { id: "landing-art", title: "Вечерние холмы", type: "art", x: -3.46, z: 0.8, y: 1.25, ry: Math.PI / 2, w: 1.5, d: 0.07, h: 1.1 },
      { id: "landing-lantern", title: "Фонарь", type: "lantern", x: 0, z: -5.9, y: 1.9, w: 0.5, d: 0.5, h: 1.4, solid: false },
      { id: "landing-panels", type: "panels", x: 0, z: 0, w: 7, d: 17.8, h: 0.02, solid: false }
    ],
    build: {
      settee(M2) {
        M2.mat("woodDark");
        for (const x of [-0.75, 0.75]) for (const z of [-0.24, 0.24]) M2.lathe([[0.018, 0], [0.03, 0.2], [0.03, 0.24]], 8, x, 0, z);
        M2.box(1.66, 0.06, 0.62, 0, 0.24, 0);
        M2.mat("velvetBlue").rbox(1.56, 0.17, 0.62, 0.06, 0, 0.29, 0.03, 0.02);
        M2.at(0, 0.4, -0.25, 0, () => M2.tilt(0, -0.16, () => M2.rbox(1.56, 0.3, 0.12, 0.05)));
        for (const s2 of [-1, 1]) M2.rbox(0.1, 0.24, 0.6, 0.045, s2 * 0.79, 0.34, 0.02);
      },
      art(M2, it) {
        M2.at(0, it.h / 2, -0.03, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, "paintingB"));
      },
      lantern(M2) {
        M2.at(0, 1.4, 0, 0, () => chandelier(M2, 0.3, 4, 0.7));
      },
      panels(M2) {
        M2.mat("trim");
        for (const s2 of [-1, 1]) M2.at(s2 * 3.5, 0, 0, -s2 * Math.PI / 2, () => {
          const L = (z) => s2 < 0 ? -z : z;
          for (const [a, b] of [[5.3, 8.6], [2.2, 3.7], [-0.6, 1.95], [-3.2, -0.9], [-5.6, -3.5], [-8.6, -7.2]]) {
            const x0 = Math.min(L(a), L(b)), x1 = Math.max(L(a), L(b));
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
      { id: "landing-garden", title: "Садовые окна", at: [0, -5.1], look: [0.4, 4.6, -9.1], sees: "landing-settee" }
    ],
    loci: [
      { id: "landing-1", title: "Канапе у садовых окон", at: [0, 4.75, -8.2], view: "landing-garden" },
      { id: "landing-2", title: "Дверь спальни", at: [-3.2, 5.2, 4.5], view: "landing-front" },
      { id: "landing-3", title: "Перила над фойе", at: [1.25, 4.95, 6.95], view: "landing" }
    ]
  };

  // src/build/mesher.js
  var IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  var mul = (a, b) => {
    const r = new Array(12);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++)
      r[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j === 3 ? a[i * 4 + 3] : 0);
    return r;
  };
  var sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  var cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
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
      let b = this.batches.get(key);
      if (!b) this.batches.set(key, b = { key, zone: this.zone, layer: this.layer, mat: this.matId, pos: [], nor: [], uv: [], idx: [] });
      return b;
    }
    v(b, p, n2, u, w) {
      const m = this.m, i = b.pos.length / 3;
      b.pos.push(m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]);
      const q = norm([m[0] * n2[0] + m[1] * n2[1] + m[2] * n2[2], m[4] * n2[0] + m[5] * n2[1] + m[6] * n2[2], m[8] * n2[0] + m[9] * n2[1] + m[10] * n2[2]]);
      b.nor.push(q[0], q[1], q[2]);
      b.uv.push(u, w);
      return i;
    }
    /** Плоская сетка: o + u·us[i] + v·vs[j]; skip(i, j) пропускает ячейку. Лицо — по u × v. */
    grid(o, u, v, us, vs, skip = null, uv0 = [0, 0]) {
      const b = this.batch(), n2 = norm(cross(u, v)), id = new Int32Array(us.length * vs.length).fill(-1);
      const at = (i, j) => {
        const k = j * us.length + i;
        if (id[k] >= 0) return id[k];
        const a = us[i], c = vs[j];
        return id[k] = this.v(b, [o[0] + u[0] * a + v[0] * c, o[1] + u[1] * a + v[1] * c, o[2] + u[2] * a + v[2] * c], n2, a + uv0[0], c + uv0[1]);
      };
      for (let j = 0; j + 1 < vs.length; j++) for (let i = 0; i + 1 < us.length; i++) {
        if (skip && skip((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2)) continue;
        const A = at(i, j), B = at(i + 1, j), C2 = at(i + 1, j + 1), D2 = at(i, j + 1);
        if (i + j & 1) b.idx.push(A, B, C2, A, C2, D2);
        else b.idx.push(A, B, D2, B, C2, D2);
      }
      return this;
    }
    /** Деления отрезка не длиннее step, обязательно проходящие через точки breaks. */
    cuts(a, b, breaks = [], step2 = this.tess) {
      const pts = [a, ...breaks.filter((x) => x > a + 1e-4 && x < b - 1e-4).sort((x, y) => x - y), b], out2 = [a];
      for (let i = 1; i < pts.length; i++) {
        if (pts[i] - pts[i - 1] < 1e-5) continue;
        const n2 = Math.max(1, Math.ceil((pts[i] - pts[i - 1]) / step2 - 1e-6));
        for (let k = 1; k <= n2; k++) out2.push(pts[i - 1] + (pts[i] - pts[i - 1]) * k / n2);
      }
      return out2;
    }
    /** Четырёхугольник по углам (обход против часовой стрелки с лица). */
    quad(a, b, c, d, step2 = this.tess) {
      const U = sub(b, a), V = sub(d, a), lu = len(U), lv = len(V);
      if (lu < 1e-5 || lv < 1e-5) return this;
      const W22 = sub(c, a), flat3 = Math.abs(W22[0] - U[0] - V[0]) + Math.abs(W22[1] - U[1] - V[1]) + Math.abs(W22[2] - U[2] - V[2]) < 1e-5;
      if (flat3) return this.grid(a, norm(U), norm(V), this.cuts(0, lu, [], step2), this.cuts(0, lv, [], step2));
      const bt = this.batch(), nu = Math.max(1, Math.ceil(Math.max(lu, len(sub(c, d))) / step2)), nv = Math.max(1, Math.ceil(Math.max(lv, len(sub(c, b))) / step2));
      const n2 = norm(cross(sub(c, a), sub(d, b))), base3 = bt.pos.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const s2 = i / nu, t = j / nv, p = [0, 1, 2].map((k) => (a[k] * (1 - s2) + b[k] * s2) * (1 - t) + (d[k] * (1 - s2) + c[k] * s2) * t);
        this.v(bt, p, n2, s2 * lu, t * lv);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const k = base3 + j * (nu + 1) + i;
        bt.idx.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1);
      }
      return this;
    }
    tri(a, b, c) {
      const bt = this.batch(), n2 = norm(cross(sub(b, a), sub(c, a))), U = norm(sub(b, a)), V = cross(n2, U);
      const f = (p) => {
        const d = sub(p, a);
        return [d[0] * U[0] + d[1] * U[1] + d[2] * U[2], d[0] * V[0] + d[1] * V[1] + d[2] * V[2]];
      };
      bt.idx.push(...[a, b, c].map((p) => this.v(bt, p, n2, ...f(p))));
      return this;
    }
    /** Короб: центр по X и Z, низ на y. faces — строка из l r b t k f (лево, право, низ, верх, зад, перед). */
    box(w, h, d, x = 0, y = 0, z = 0, faces = "lrbtkf", step2 = this.tess) {
      const x0 = x - w / 2, x1 = x + w / 2, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2;
      const X = this.cuts(0, w, [], step2), Y = this.cuts(0, h, [], step2), Z = this.cuts(0, d, [], step2);
      if (faces.includes("f")) this.grid([x0, y, z1], [1, 0, 0], [0, 1, 0], X, Y);
      if (faces.includes("k")) this.grid([x1, y, z0], [-1, 0, 0], [0, 1, 0], X, Y);
      if (faces.includes("r")) this.grid([x1, y, z1], [0, 0, -1], [0, 1, 0], Z, Y);
      if (faces.includes("l")) this.grid([x0, y, z0], [0, 0, 1], [0, 1, 0], Z, Y);
      if (faces.includes("t")) this.grid([x0, y1, z1], [1, 0, 0], [0, 0, -1], X, Z);
      if (faces.includes("b")) this.grid([x0, y, z0], [1, 0, 0], [0, 0, 1], X, Z);
      return this;
    }
    /** Тело вращения: profile = [[r, y], …] снизу вверх; изломы круче 35° дают кромку. */
    lathe(profile, seg, x = 0, y = 0, z = 0, a0 = 0, a1 = Math.PI * 2) {
      const b = this.batch(), rows = [];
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
        const s2 = q.start || q.n, e = q.end || q.n, L = Math.hypot(q.r1 - q.r0, q.y1 - q.y0), base3 = b.pos.length / 3, rm = Math.max(q.r0, q.r1);
        for (let i = 0; i <= seg; i++) {
          const a = a0 + (a1 - a0) * i / seg, c = Math.sin(a), k = Math.cos(a);
          this.v(b, [x + q.r0 * c, y + q.y0, z + q.r0 * k], [s2[0] * c, s2[1], s2[0] * k], (a - a0) * rm, run);
          this.v(b, [x + q.r1 * c, y + q.y1, z + q.r1 * k], [e[0] * c, e[1], e[0] * k], (a - a0) * rm, run + L);
        }
        for (let i = 0; i < seg; i++) {
          const k = base3 + i * 2;
          if (q.r0 > 1e-6) b.idx.push(k, k + 2, k + 1);
          if (q.r1 > 1e-6) b.idx.push(k + 2, k + 3, k + 1);
        }
        run += L;
      }
      return this;
    }
    cyl(r0, r1, h, seg, x = 0, y = 0, z = 0, caps = true) {
      return this.lathe(caps ? [[0, 0], [r0, 0], [r1, h], [0, h]] : [[r0, 0], [r1, h]], seg, x, y, z);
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
      const b = this.batch(), base3 = b.pos.length / 3, n2 = pts.length;
      let up = [0, 1, 0], run = 0;
      for (let i = 0; i < n2; i++) {
        const p = pts[i], a = pts[closed ? (i - 1 + n2) % n2 : Math.max(0, i - 1)], c = pts[closed ? (i + 1) % n2 : Math.min(n2 - 1, i + 1)], t = norm(sub(c, a));
        if (Math.abs(t[0] * up[0] + t[1] * up[1] + t[2] * up[2]) > 0.98) up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
        const s2 = norm(cross(t, up)), w = cross(s2, t);
        up = w;
        if (i) run += len(sub(p, pts[i - 1]));
        const rr = Array.isArray(r) ? r[i] : r;
        for (let k = 0; k <= seg; k++) {
          const q = 2 * Math.PI * k / seg, d = [0, 1, 2].map((j) => s2[j] * Math.cos(q) + w[j] * Math.sin(q));
          this.v(b, [0, 1, 2].map((j) => p[j] + d[j] * rr), d, run, q * rr);
        }
      }
      const rows = closed ? n2 : n2 - 1;
      for (let i = 0; i < rows; i++) for (let k = 0; k < seg; k++) {
        const A = base3 + i * (seg + 1) + k, B = base3 + (i + 1) % n2 * (seg + 1) + k;
        b.idx.push(A, B, A + 1, B, B + 1, A + 1);
      }
      return this;
    }
    /** Профиль [[вынос, высота], …] вдоль ломаной в плане [[x, z], …]; вынос — вправо по ходу. Углы на ус. */
    molding(profile, path, y, closed = false, step2 = 0.6) {
      const b = this.batch(), n2 = path.length, dir = [];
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
        const A = path[i], B = path[(i + 1) % n2], mA = miter(i), mB = miter(i + 1), d = dir[i], r = right(d), cut2 = this.cuts(0, 1, [], step2 / d[2]);
        let run = 0;
        for (let k = 0; k + 1 < profile.length; k++) {
          const [o0, h0] = profile[k], [o1, h1] = profile[k + 1], L = Math.hypot(o1 - o0, h1 - h0);
          if (L < 1e-6) continue;
          const nn = [(h1 - h0) / L, (o0 - o1) / L], N = [r[0] * nn[0], nn[1], r[1] * nn[0]], base3 = b.pos.length / 3;
          for (const t of cut2) for (const [o, h, w] of [[o0, h0, 0], [o1, h1, L]]) {
            const ax = A[0] + mA[0] * o, az = A[1] + mA[1] * o, bx = B[0] + mB[0] * o, bz = B[1] + mB[1] * o;
            this.v(b, [ax + (bx - ax) * t, y + h, az + (bz - az) * t], N, t * d[2], run + w);
          }
          for (let j = 0; j + 1 < cut2.length; j++) {
            const q = base3 + j * 2;
            b.idx.push(q, q + 2, q + 1, q + 2, q + 3, q + 1);
          }
          run += L;
        }
      }
      return this;
    }
    /** Мягкий короб со скруглёнными рёбрами; puff — выпуклость верхней грани (подушки). */
    rbox(w, h, d, r, x = 0, y = 0, z = 0, puff = 0, seg = 3) {
      r = Math.min(r, w / 2, h / 2, d / 2);
      const b = this.batch(), hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, cy = y + h / 2;
      const face2 = (ax, ay, az, U, V) => {
        const axis = (L) => {
          const o = [], e = L.h, m = Math.max(1, Math.ceil(2 * e / Math.max(0.22, e / 30)));
          for (let i = 0; i <= seg; i++) o.push([-e, -Math.PI / 4 + Math.PI / 4 * i / seg]);
          for (let i = 1; i < m; i++) o.push([-e + 2 * e * i / m, 0]);
          for (let i = 0; i <= seg; i++) o.push([e, Math.PI / 4 * i / seg]);
          return o;
        };
        const us = axis(U), vs = axis(V), base3 = b.pos.length / 3;
        for (const [vo, va] of vs) for (const [uo, ua] of us) {
          const tu = Math.tan(ua), tv = Math.tan(va), N = norm([ax + U.d[0] * tu + V.d[0] * tv, ay + U.d[1] * tu + V.d[1] * tv, az + U.d[2] * tu + V.d[2] * tv]);
          const p = [ax * hx + U.d[0] * uo + V.d[0] * vo + N[0] * r, ay * hy + U.d[1] * uo + V.d[1] * vo + N[1] * r, az * hz + U.d[2] * uo + V.d[2] * vo + N[2] * r];
          if (puff && p[1] > 0) {
            const q = (1 - (p[0] / (w / 2)) ** 2) * (1 - (p[2] / (d / 2)) ** 2);
            p[1] += puff * Math.max(0, q);
          }
          this.v(b, [x + p[0], cy + p[1], z + p[2]], N, U.d[0] * p[0] + U.d[1] * p[1] + U.d[2] * p[2], V.d[0] * p[0] + V.d[1] * p[1] + V.d[2] * p[2]);
        }
        const n2 = us.length;
        for (let j = 0; j + 1 < vs.length; j++) for (let i = 0; i + 1 < n2; i++) {
          const k = base3 + j * n2 + i;
          b.idx.push(k, k + 1, k + n2 + 1, k, k + n2 + 1, k + n2);
        }
      };
      const X = { d: [1, 0, 0], h: hx }, Y = { d: [0, 1, 0], h: hy }, Z = { d: [0, 0, 1], h: hz }, nX = { d: [-1, 0, 0], h: hx }, nZ = { d: [0, 0, -1], h: hz };
      face2(0, 0, 1, X, Y);
      face2(0, 0, -1, nX, Y);
      face2(1, 0, 0, nZ, Y);
      face2(-1, 0, 0, Z, Y);
      face2(0, 1, 0, X, nZ);
      face2(0, -1, 0, X, Z);
      return this;
    }
    /** Произвольная поверхность f(s, t) → [x, y, z], s, t ∈ [0, 1]; нормали по разностям. */
    surface(f, nu, nv, uvw = 1, uvh = 1) {
      const b = this.batch(), base3 = b.pos.length / 3, e = 1e-3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const s2 = i / nu, t = j / nv, p = f(s2, t), at = (s3, t2) => cross(sub(f(s3 + e, t2), f(s3 - e, t2)), sub(f(s3, t2 + e), f(s3, t2 - e)));
        let c = at(s2, t);
        if (Math.hypot(...c) < 1e-13) c = at(s2 + (0.5 - s2) * 0.04, t + (0.5 - t) * 0.04);
        this.v(b, p, norm(c), s2 * uvw, t * uvh);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const k = base3 + j * (nu + 1) + i;
        b.idx.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1);
      }
      return this;
    }
    finish() {
      const out2 = [];
      let verts = 0, tris = 0;
      for (const b of this.batches.values()) {
        if (!b.idx.length) continue;
        const q = { key: b.key, zone: b.zone, layer: b.layer, mat: b.mat, first: verts, pos: new Float32Array(b.pos), nor: new Float32Array(b.nor), uv: new Float32Array(b.uv), idx: new Uint32Array(b.idx) };
        verts += q.pos.length / 3;
        tris += q.idx.length / 3;
        out2.push(q);
      }
      return { batches: out2, verts, tris };
    }
  };

  // src/build/parts-moving.js
  var MOVING = /* @__PURE__ */ new Map();
  function part(M2, def, fn) {
    MOVING.set(def.id, def);
    const l = M2.layer;
    M2.layer = "part:" + def.id;
    fn();
    M2.layer = l;
  }

  // src/rooms/living.js
  var T = Math.PI / 2;
  var windowsOf = [[-9.9, 8.925, Math.PI], [-5.9, 8.925, Math.PI], [-12.05, 1.9, T], [-12.05, 7.1, T]];
  function cushion(M2, mat, x, y, z, s2 = 0.44, ry = 0, lean = -0.28) {
    M2.mat(mat).at(x, y, z, ry, () => M2.tilt(0, lean, () => M2.surface((a, t) => {
      const u = a * 2 * Math.PI, v = (t - 0.5) * Math.PI, sq = (q) => Math.sign(q) * Math.abs(q) ** 0.45;
      return [sq(Math.cos(u)) * Math.max(0, Math.cos(v)) ** 0.5 * s2 / 2, s2 / 2 + sq(Math.sin(u)) * Math.max(0, Math.cos(v)) ** 0.5 * s2 / 2, Math.sin(v) * 0.075];
    }, 28, 8, 1.4, 0.4)));
  }
  var living_default = {
    zone: "living",
    text: "Комната собрана вокруг камина, у южных окон стоит рояль. Солнце входит с запада после полудня, вечером главный свет — огонь и люстра.",
    items: [
      { id: "fireplace", title: "Камин", type: "fireplace", x: -11.75, z: 4.5, ry: T, w: 2.2, d: 0.6, h: 3.3 },
      { id: "hearth", type: "hearth", x: -11.2, z: 4.5, ry: T, w: 1.9, d: 0.5, h: 0.03, solid: false },
      { id: "overmantel", title: "Зеркало над камином", type: "mirror", x: -11.42, z: 4.5, y: 1.5, ry: T, w: 1.3, d: 0.08, h: 1.45, solid: false },
      { id: "living-rug", title: "Ковёр", type: "rug", x: -9.35, z: 4.5, ry: T, w: 4.4, d: 3.4, h: 0.012, solid: false },
      { id: "sofa", title: "Диван", type: "sofa", x: -8, z: 4.5, ry: -T, w: 2.3, d: 0.95, h: 0.86 },
      { id: "armchair-n", title: "Кресло", type: "armchair", x: -9.75, z: 2.45, ry: -0.35, w: 0.84, d: 0.86, h: 1.02 },
      { id: "armchair-s", title: "Кресло", type: "armchair", x: -9.75, z: 6.55, ry: Math.PI + 0.35, w: 0.84, d: 0.86, h: 1.02 },
      { id: "coffee-table", title: "Столик с книгами", type: "table", x: -9.5, z: 4.5, ry: T, w: 1.2, d: 0.7, h: 0.44 },
      { id: "bookcase", title: "Книжный шкаф", type: "bookcase", x: -8.6, z: 0.3, w: 2.6, d: 0.38, h: 2.75 },
      { id: "lamp-table", title: "Лампа", type: "lamptable", x: -8.05, z: 6.1, w: 0.5, d: 0.5, h: 1.3 },
      { id: "living-desk", title: "Письменный стол", type: "desk", x: -4.12, z: 2.2, ry: -T, w: 1.3, d: 0.6, h: 0.78 },
      { id: "desk-chair", title: "Стул у стола", type: "chair", x: -4.78, z: 2.2, ry: T, w: 0.46, d: 0.5, h: 0.94 },
      { id: "sofa-table", title: "Консоль за диваном", type: "sofatable", x: -7.24, z: 4.5, ry: T, w: 1.7, d: 0.36, h: 0.76 },
      { id: "piano", title: "Рояль", type: "piano", x: -6.75, z: 7.4, ry: T, w: 1.48, d: 1.7, h: 1 },
      { id: "piano-bench", title: "Банкетка", type: "pianobench", x: -5.45, z: 7.4, ry: T, w: 0.76, d: 0.36, h: 0.5 },
      { id: "living-globe", title: "Глобус", type: "globe", x: -6.75, z: 0.62, w: 0.62, d: 0.62, h: 1.05, round: true },
      { id: "living-art-south", title: "Вечерние холмы", type: "artb", x: -7.9, z: 8.89, y: 1.3, ry: Math.PI, w: 1.2, d: 0.07, h: 0.9 },
      { id: "living-art", title: "Пейзаж", type: "art", x: -3.74, z: 2.2, y: 1.2, ry: -T, w: 1.5, d: 0.07, h: 1.1 },
      { id: "living-olive", title: "Олива в кадке", type: "olive", x: -4.3, z: 8.35, w: 0.7, d: 0.7, h: 2 },
      { id: "living-chandelier", title: "Люстра", type: "chandelier", x: -8.6, z: 4.5, y: 2, w: 1.1, d: 1.1, h: 1.3, solid: false },
      { id: "living-curtains", type: "curtains", x: 0, z: 0, w: 8, d: 9, h: 2.98, solid: false },
      { id: "living-panels", type: "panels", x: 0, z: 0, w: 8, d: 9, h: 0.9, solid: false }
    ],
    build: {
      // Настоящая топка: полость с кладкой, портал вокруг неё, выступ дымохода до потолка.
      fireplace(M2) {
        const w = 2.2, d = 0.6, H2 = 3.3, ow = 1, oh = 0.86, fz = d / 2, bz = fz - 0.48;
        M2.mat("wallLiving");
        const us = M2.cuts(-w / 2, w / 2, [-ow / 2, ow / 2]), vs = M2.cuts(0, H2, [oh]);
        M2.grid([0, 0, fz], [1, 0, 0], [0, 1, 0], us, vs, (u, v) => Math.abs(u) < ow / 2 && v < oh);
        for (const s2 of [-1, 1]) M2.box(1e-4, H2, d, s2 * w / 2, 0, 0, s2 > 0 ? "r" : "l");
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
        M2.mat("gold").at(0, 1.04, fz + 0.11, 0, () => M2.tilt(0, T, () => M2.lathe([[0, 0], [0.07, 0], [0.075, 0.012], [0.05, 0.02], [0.03, 0.03], [0, 0.034]], 20)));
        M2.mat("marble").molding([[0, 1.14], [0.04, 1.14], [0.05, 1.17], [0.1, 1.19], [0.13, 1.215], [0.16, 1.22], [0.16, 1.265], [0, 1.265]], [[-0.79, fz], [-0.79, fz + 0.11], [0.79, fz + 0.11], [0.79, fz]], 0, false, 0.3);
        M2.box(1.58, 2e-3, 0.11, 0, 1.263, fz + 0.055, "t");
        M2.at(0, 0, fz - 0.24, 0, () => {
          M2.mat("iron");
          for (const s2 of [-1, 1]) {
            M2.tube([[s2 * 0.24, 0.02, 0.16], [s2 * 0.24, 0.1, 0.13], [s2 * 0.24, 0.1, -0.16]], 0.012, 6);
            M2.lathe([[0.012, 0], [0.012, 0.22], [0.03, 0.25], [0, 0.28]], 8, s2 * 0.24, 0.02, 0.17);
          }
          for (let i = 0; i < 6; i++) M2.tube([[-0.26, 0.1, -0.12 + i * 0.045], [0, 0.095, -0.12 + i * 0.045], [0.26, 0.1, -0.12 + i * 0.045]], 7e-3, 5);
          M2.mat("bark");
          for (const [x0, z0, x1, z1, y, r] of [[-0.3, -0.06, 0.28, -0.02, 0.15, 0.048], [-0.27, 0.07, 0.3, 0.04, 0.15, 0.045], [-0.2, -0.02, 0.24, 0.05, 0.235, 0.042]]) M2.tube([[x0, y, z0], [x0 * 0.5 + x1 * 0.5, y + 8e-3, (z0 + z1) / 2], [x1, y, z1]], [r, r * 1.08, r * 0.94], 9);
          M2.mat("ember");
          const rnd = seeded(7);
          for (let i = 0; i < 26; i++) M2.ball(0.016 + rnd() * 0.02, 6, (rnd() - 0.5) * 0.46, 0.1 + rnd() * 0.03, (rnd() - 0.5) * 0.2, 0.6);
        });
        for (const s2 of [-1, 1]) {
          M2.mat("gold").lathe([[0, 0], [0.055, 0], [0.05, 0.015], [0.014, 0.035], [0.02, 0.1], [0.011, 0.16], [0.028, 0.2], [0, 0.2]], 14, s2 * 0.62, 1.265, fz + 0.04);
          M2.mat("paper").cyl(0.011, 0.01, 0.16, 8, s2 * 0.62, 1.465, fz + 0.04);
        }
        M2.mat("cobalt").lathe([[0, 0], [0.035, 0], [0.07, 0.06], [0.06, 0.13], [0.025, 0.17], [0.032, 0.19], [0, 0.18]], 16, -0.36, 1.265, fz + 0.04);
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
        for (const x of [-1.02, 1.02]) for (const z of [-0.36, 0.36]) M2.lathe([[0.018, 0], [0.034, 0.1], [0.034, 0.13]], 8, x, 0, z);
        M2.mat("linen").rbox(2.2, 0.2, 0.86, 0.05, 0, 0.12, 0);
        for (const s2 of [-0.49, 0, 0.49]) M2.rbox(s2 ? 0.61 : 0.6, 0.17, 0.66, 0.05, s2 * 1.27, 0.3, 0.08, 0.035);
        M2.at(0, 0.3, -0.33, 0, () => M2.tilt(0, -0.14, () => {
          M2.rbox(2.12, 0.55, 0.2, 0.08);
          for (const s2 of [-1, 0, 1]) M2.rbox(0.62, 0.4, 0.15, 0.065, s2 * 0.625, 0.14, 0.14, 0.01);
        }));
        for (const s2 of [-1, 1]) {
          M2.rbox(0.2, 0.34, 0.86, 0.06, s2 * 1.03, 0.22, 0);
          M2.at(s2 * 1.05, 0.56, -0.43, 0, () => M2.tilt(0, T, () => M2.lathe([[0, 0], [0.095, 4e-3], [0.11, 0.03], [0.11, 0.84], [0.095, 0.866], [0, 0.87]], 16)));
        }
        cushion(M2, "velvetBlue", -0.72, 0.47, 0.03, 0.44, 0.25);
        cushion(M2, "velvetRed", 0.7, 0.47, 0.03, 0.42, -0.3);
      },
      armchair(M2) {
        M2.mat("woodDark");
        for (const x of [-0.32, 0.32]) for (const z of [-0.32, 0.32]) M2.lathe([[0.016, 0], [0.03, 0.12], [0.03, 0.16]], 8, x, 0, z);
        M2.mat("velvetBlue").rbox(0.78, 0.18, 0.78, 0.05, 0, 0.15, 0);
        M2.rbox(0.54, 0.17, 0.62, 0.06, 0, 0.32, 0.07, 0.035);
        M2.at(0, 0.33, -0.3, 0, () => M2.tilt(0, -0.17, () => {
          M2.rbox(0.7, 0.68, 0.17, 0.08);
          M2.rbox(0.5, 0.5, 0.1, 0.05, 0, 0.12, 0.09, 0);
        }));
        for (const s2 of [-1, 1]) {
          M2.rbox(0.15, 0.36, 0.74, 0.055, s2 * 0.335, 0.26, 0.02);
        }
      },
      table(M2) {
        M2.mat("marble").rbox(1.2, 0.035, 0.7, 0.014, 0, 0.405, 0);
        M2.mat("woodDark").box(1.06, 0.07, 0.56, 0, 0.335, 0);
        for (const x of [-0.48, 0.48]) for (const z of [-0.23, 0.23]) M2.lathe([[0.014, 0], [0.018, 0.03], [0.03, 0.25], [0.03, 0.335]], 8, x, 0, z);
        M2.at(-0.28, 0.44, 0.04, 0.3, () => {
          book(M2, "book1", 0.3, 0.035, 0.21);
          M2.at(0.01, 0.035, 0, -0.2, () => book(M2, "book2", 0.27, 0.03, 0.19));
          M2.at(0, 0.065, 0, 0.25, () => book(M2, "book5", 0.24, 0.025, 0.17));
        });
        M2.at(0.3, 0.44, 0, 0, () => {
          M2.mat("porcelain").lathe([[0, 0], [0.05, 0], [0.055, 0.015], [0.13, 0.05], [0.155, 0.075], [0.15, 0.075], [0.12, 0.05], [0, 0.025]], 24);
          const r = seeded(3);
          for (let i = 0; i < 7; i++) {
            const a = i * 2.4, q = i ? 0.07 : 0;
            M2.mat(i % 3 ? "petalA" : "leafOlive");
            M2.mat(i % 3 ? "petalA" : "curtain").ball(0.036 + r() * 6e-3, 10, Math.cos(a) * q, 0.075 + (i ? 0 : 0.03), Math.sin(a) * q);
          }
        });
      },
      // Открытый шкаф: стойки, полки, задник и книги, стоящие в полости.
      bookcase(M2, it) {
        const w = it.w, h = it.h, d = it.d, t = 0.04, r = seeded(41), n2 = 3, bw = (w - t * (n2 + 1)) / n2;
        M2.mat("wood").box(w - 0.06, 0.1, d - 0.05, 0, 0, -0.01);
        M2.box(w, h - 0.22, 0.012, 0, 0.1, -d / 2 + 6e-3, "f");
        for (let i = 0; i <= n2; i++) M2.box(t, h - 0.22, d, -w / 2 + t / 2 + i * (bw + t), 0.1, 0);
        M2.molding([[0, 0], [0.012, 0], [0.012, 0.03], [0.05, 0.075], [0.05, 0.1], [0.07, 0.12], [0, 0.12]], [[-w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2]], h - 0.12, false, 0.5);
        M2.box(w, 2e-3, d, 0, h - 2e-3, 0, "t");
        const shelves = [0.1, 0.62, 1.03, 1.42, 1.8, 2.16, h - 0.16];
        for (const y of shelves) M2.box(w - 2 * t, 0.03, d - 0.02, 0, y, -5e-3);
        for (let i = 0; i < n2; i++) for (let k = 0; k < 6; k++) {
          const x0 = -w / 2 + t + i * (bw + t), y = shelves[k] + 0.03, room = shelves[k + 1] - y - 0.03;
          let x = x0 + 0.015;
          const end = x0 + bw * (r() < 0.3 ? 0.62 : 0.97);
          while (x < end) {
            const th = 0.018 + r() * 0.03, bh = room * (0.68 + r() * 0.3), dp = 0.17 + r() * 0.07;
            if (x + th > x0 + bw) break;
            M2.mat("book" + (1 + Math.floor(r() * 5))).box(th * 0.94, bh, dp, x + th / 2, y, -d / 2 + 0.05 + dp / 2, "lrtf", 0.5);
            x += th;
          }
          if (end < x0 + bw * 0.9) {
            const c = x0 + bw * 0.83;
            M2.at(c, y, 0, 0, () => (k + i) % 2 ? M2.mat("cobalt").lathe([[0, 0], [0.04, 0], [0.065, 0.07], [0.03, 0.16], [0.04, 0.18], [0, 0.17]], 14) : book(M2, "book4", 0.15, 0.04, 0.2));
          }
        }
      },
      lamptable(M2) {
        M2.mat("woodDark").cyl(0.25, 0.25, 0.03, 24, 0, 0.57, 0);
        M2.lathe([[0.03, 0.05], [0.022, 0.2], [0.04, 0.35], [0.02, 0.5], [0.05, 0.57]], 12);
        M2.lathe([[0, 0], [0.16, 0], [0.15, 0.025], [0.04, 0.06], [0, 0.06]], 16);
        M2.at(0, 0.6, 0, 0, () => {
          M2.mat("cobalt").lathe([[0, 0], [0.06, 0], [0.06, 0.015], [0.09, 0.1], [0.07, 0.2], [0.025, 0.27], [0.02, 0.29], [0, 0.29]], 18);
          M2.mat("gold").cyl(8e-3, 8e-3, 0.18, 6, 0, 0.29, 0);
          M2.mat("shade").lathe([[0.2, 0.4], [0.13, 0.66]], 24);
          M2.mat("bulb").ball(0.03, 10, 0, 0.5, 0);
        });
      },
      desk(M2) {
        M2.mat("woodDark").rbox(1.3, 0.03, 0.6, 0.01, 0, 0.75, 0);
        M2.box(1.2, 0.12, 0.5, 0, 0.63, 0);
        for (const x of [-0.55, 0.55]) for (const z of [-0.2, 0.2]) M2.lathe([[0.013, 0], [0.018, 0.04], [0.026, 0.63]], 8, x, 0, z);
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
          book(M2, "book3", 0.24, 0.04, 0.17);
          M2.at(0, 0.04, 0, 0.3, () => book(M2, "book4", 0.22, 0.03, 0.16));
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
          M2.tube([[x, 0, -0.23], [x, 0.22, -0.2], [x, 0.45, -0.2], [x * 0.98, 0.7, -0.225], [x * 0.92, 0.93, -0.26]], [0.015, 0.02, 0.021, 0.018, 0.015], 8);
        }
        M2.box(0.42, 0.05, 0.42, 0, 0.4, 0);
        M2.mat("velvetRed").rbox(0.42, 0.055, 0.42, 0.025, 0, 0.445, 5e-3, 0.015);
        M2.mat("woodDark");
        M2.surface((a, t) => [(a - 0.5) * 0.37, 0.8 + 0.12 * t + 0.02 * Math.sin(Math.PI * a) * t, -0.24 - 0.02 * t - 0.025 * Math.sin(Math.PI * a)], 10, 3);
        M2.surface((a, t) => [(0.5 - a) * 0.37, 0.8 + 0.12 * t + 0.02 * Math.sin(Math.PI * a) * t, -0.262 - 0.02 * t - 0.025 * Math.sin(Math.PI * a)], 10, 3);
        for (const x of [-0.09, 0, 0.09]) M2.tube([[x, 0.45, -0.2], [x, 0.63, -0.235], [x, 0.82, -0.265]], 9e-3, 6);
      },
      // Узкая консоль закрывает спинку дивана от входа: лампа, книги, чаша.
      sofatable(M2) {
        M2.mat("woodDark").rbox(1.7, 0.03, 0.36, 0.01, 0, 0.73, 0);
        M2.box(1.6, 0.09, 0.28, 0, 0.64, 0);
        M2.box(1.56, 0.025, 0.26, 0, 0.16, 0);
        for (const x of [-0.77, 0.77]) for (const z of [-0.12, 0.12]) M2.lathe([[0.013, 0], [0.018, 0.05], [0.02, 0.16], [0.026, 0.64]], 8, x, 0, z);
        M2.at(0.56, 0.76, 0, 0, () => {
          M2.mat("porcelain").lathe([[0, 0], [0.055, 0], [0.055, 0.012], [0.035, 0.03], [0.075, 0.12], [0.07, 0.19], [0.025, 0.25], [0.02, 0.27], [0, 0.27]], 18);
          M2.mat("gold").cyl(7e-3, 7e-3, 0.16, 6, 0, 0.27, 0);
          M2.mat("shade").lathe([[0.165, 0.36], [0.11, 0.58]], 22);
          M2.mat("bulb").ball(0.026, 10, 0, 0.44, 0);
        });
        M2.at(-0.5, 0.76, 0, 0.15, () => {
          book(M2, "book2", 0.28, 0.035, 0.2);
          M2.at(0.01, 0.035, 0, -0.25, () => book(M2, "book3", 0.25, 0.03, 0.18));
        });
        M2.mat("cobalt").lathe([[0, 0], [0.05, 0], [0.045, 0.015], [0.11, 0.06], [0.135, 0.1], [0.13, 0.1], [0.1, 0.06], [0, 0.025]], 24, 0.02, 0.76, 0);
        const r = seeded(77);
        for (let i = 0; i < 6; i++) M2.mat("book" + (1 + i % 5)).box(0.05, 0.22 + r() * 0.05, 0.18, -0.3 + i * 0.052, 0.185, 0, "lrtkf", 0.5);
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
        const n2 = out2.length, side = (a, b, h0, h1) => M2.quad([a[0], h0, a[1]], [b[0], h0, b[1]], [b[0], h1, b[1]], [a[0], h1, a[1]], 0.3);
        M2.mat("ebony");
        for (let i = 0; i < n2; i++) side(out2[i], out2[(i + 1) % n2], y0, y1);
        const c = [-0.2, 0.05], fan = (y, up, k = 1) => {
          for (let i = 0; i < n2; i++) {
            const a = out2[i], b = out2[(i + 1) % n2], A = [c[0] + (a[0] - c[0]) * k, y, c[1] + (a[1] - c[1]) * k], B = [c[0] + (b[0] - c[0]) * k, y, c[1] + (b[1] - c[1]) * k], C2 = [c[0], y, c[1]];
            up ? M2.tri(C2, A, B) : M2.tri(C2, B, A);
          }
        };
        fan(y0, false);
        M2.mat("gold");
        fan(y1 - 0.07, true, 0.955);
        M2.mat("ebony");
        for (let i = 0; i < n2; i++) {
          const a = out2[i], b = out2[(i + 1) % n2], q = (p) => [c[0] + (p[0] - c[0]) * 0.955, c[1] + (p[1] - c[1]) * 0.955], A = q(a), B = q(b);
          M2.quad([a[0], y1, a[1]], [b[0], y1, b[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], 0.4);
          M2.quad([B[0], y1 - 0.07, B[1]], [A[0], y1 - 0.07, A[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], 0.4);
        }
        M2.mat("iron");
        for (let i = 0; i < 22; i++) {
          const x = -0.6 + i * 0.05, s2 = Math.max(-zf + 0.2, -zf + 0.25 + Math.max(0, x + 0.05) * 1.35);
          M2.tube([[x, y1 - 0.055, zf - 0.42], [x - 0.02, y1 - 0.055, (zf - 0.42 + s2) / 2], [x - 0.05, y1 - 0.055, s2]], 22e-4, 3);
        }
        M2.mat("ebony").box(W4, 0.1, 0.3, 0, y0, zf - 0.15);
        for (const s2 of [-1, 1]) M2.box(0.09, 0.14, 0.3, s2 * (W4 / 2 - 0.045), y0 + 0.1, zf - 0.15);
        M2.box(W4 - 0.18, 0.13, 0.03, 0, y0 + 0.1, zf - 0.285);
        M2.box(W4 - 0.18, 0.03, 0.025, 0, y0 + 0.1, zf - 0.013);
        M2.at(0, y1 + 5e-3, zf - 0.42, 0, () => M2.tilt(0, -0.3, () => {
          M2.box(0.66, 0.23, 0.014);
          M2.mat("paper").box(0.4, 0.27, 4e-3, 0, 0.012, 0.014);
          M2.mat("ebony");
        }));
        const la = 0.62, hx = -W4 / 2, lid2 = (p, d) => [hx + (p[0] - hx) * Math.cos(la) - Math.sin(la) * d, y1 + 0.012 + (p[0] - hx) * Math.sin(la) + Math.cos(la) * d, p[1]], back = out2.filter((p) => p[1] <= zf - 0.3 + 1e-6).map((p) => [p[0], Math.min(p[1], zf - 0.5)]), m = back.length, lc = [-0.2, -0.05];
        for (let i = 0; i < m; i++) {
          const a = back[i], b = back[(i + 1) % m];
          if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-4) continue;
          M2.tri(lid2(lc, 0.02), lid2(a, 0.02), lid2(b, 0.02));
          M2.tri(lid2(lc, 0), lid2(b, 0), lid2(a, 0));
          M2.quad(lid2(a, 0), lid2(b, 0), lid2(b, 0.02), lid2(a, 0.02), 1);
        }
        const pr = lid2([W4 / 2 - 0.22, 0.12], 0);
        M2.tube([[W4 / 2 - 0.09, y1 - 0.02, 0.2], [(W4 / 2 - 0.09 + pr[0]) / 2, (y1 + pr[1]) / 2, 0.16], pr], 0.011, 6);
        for (const [x, z] of [[-W4 / 2 + 0.16, zf - 0.32], [W4 / 2 - 0.16, zf - 0.32], [-W4 / 2 + 0.34, -zf + 0.32]]) {
          M2.lathe([[0.03, 0.05], [0.036, 0.09], [0.028, 0.14], [0.05, 0.42], [0.062, 0.58], [0.07, y0]], 14, x, 0, z);
          M2.mat("gold").ball(0.027, 12, x, 0.027, z);
          M2.mat("ebony");
        }
        for (const s2 of [-1, 1]) M2.tube([[s2 * 0.09, 0.12, zf - 0.4], [s2 * 0.08, 0.36, zf - 0.4], [s2 * 0.07, y0, zf - 0.4]], 0.012, 6);
        M2.box(0.28, 0.06, 0.09, 0, 0.09, zf - 0.4);
        M2.mat("gold");
        for (const x of [-0.07, 0, 0.07]) M2.rbox(0.022, 0.012, 0.1, 5e-3, x, 0.085, zf - 0.32);
      },
      pianobench(M2) {
        M2.mat("ebony");
        for (const x of [-0.32, 0.32]) for (const z of [-0.13, 0.13]) M2.lathe([[0.014, 0], [0.024, 0.38]], 8, x, 0, z);
        M2.box(0.74, 0.06, 0.34, 0, 0.38, 0);
        M2.mat("velvetBlue").rbox(0.72, 0.075, 0.33, 0.03, 0, 0.42, 0, 0.015);
      },
      globe(M2, it) {
        M2.mat("woodDark");
        for (let i = 0; i < 3; i++) M2.at(0, 0, 0, i * 2.094, () => M2.tube([[0, 0.42, 0.03], [0, 0.22, 0.09], [0, 0.03, 0.25]], [0.026, 0.02, 0.016], 8));
        M2.lathe([[0.02, 0.2], [0.035, 0.32], [0.028, 0.45], [0.04, 0.5]], 12);
        M2.lathe([[0.268, 0.74], [0.305, 0.74], [0.305, 0.765], [0.268, 0.765], [0.268, 0.74]], 32);
        for (let i = 0; i < 4; i++) {
          const a = i * 1.571 + 0.785;
          M2.tube([[Math.cos(a) * 0.03, 0.47, Math.sin(a) * 0.03], [Math.cos(a) * 0.2, 0.56, Math.sin(a) * 0.2], [Math.cos(a) * 0.285, 0.74, Math.sin(a) * 0.285]], 0.011, 6);
        }
        part(M2, { id: "living-globe", zone: "living", kind: "spin", pivot: [it.x, 0.755, it.z], axis: [-Math.sin(0.41) * Math.cos(0.5), Math.cos(0.41), Math.sin(0.41) * Math.sin(0.5)], title: "Повернуть глобус" }, () => M2.at(0, 0.755, 0, 0.5, () => M2.tilt(2, 0.41, () => {
          const g = M2.mat("globe").batch(), k = g.uv.length;
          M2.lathe(Array.from({ length: 25 }, (_, i) => {
            const a = -Math.PI / 2 + Math.PI * i / 24;
            return [Math.max(0, Math.cos(a) * 0.245), Math.sin(a) * 0.245];
          }), 40);
          const p = g.pos, base3 = p.length / 3 - (g.uv.length - k) / 2;
          let q = base3;
          for (let i = 0; i < 24; i++) for (let j = 0; j <= 40; j++) for (const d of [0, 1]) {
            g.uv[q * 2] = j / 40;
            g.uv[q * 2 + 1] = (i + d) / 24;
            q++;
          }
          M2.mat("gold").tube(Array.from({ length: 32 }, (_, i) => {
            const a = i / 32 * 2 * Math.PI;
            return [Math.cos(a) * 0.258, Math.sin(a) * 0.258, 0];
          }), 6e-3, 6, true);
        })));
      },
      olive(M2) {
        M2.mat("limestone").lathe([[0, 0], [0.18, 0], [0.2, 0.04], [0.24, 0.36], [0.28, 0.4], [0.28, 0.45], [0.24, 0.45], [0.23, 0.4], [0, 0.4]], 20);
        M2.mat("bark").tube([[0, 0.38, 0], [0.03, 0.75, 0.01], [-0.02, 1.1, 0], [0.02, 1.35, 0.02]], [0.03, 0.026, 0.02, 0.012], 7);
        crown(M2, "leafOlive", [0, 1.5, 0], [0.42, 0.45, 0.42], 150, 0.2, 5);
      },
      chandelier(M2) {
        M2.at(0, 1.3, 0, 0, () => chandelier(M2, 0.5, 8, 0.62));
      },
      curtains(M2) {
        for (const [x, z, ry] of windowsOf) M2.at(x, 0, z, ry, () => curtains(M2, 1.3, 2.94, 0.19));
      },
      panels(M2) {
        const cols = [[-T, -3.7, (z) => z, [[6.45, 8.8], [0.3, 4.4]]], [T, -12.05, (z) => -z, [[5.75, 8.8], [0.3, 3.25]]]];
        for (const [ry, x, L, runs] of cols) M2.at(x, 0, 0, ry, () => runs.forEach(([a, b]) => aroundWindows(M2, Math.min(L(a), L(b)), Math.max(L(a), L(b)), x < -12 ? [-1.9, -7.1] : [])));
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
  function book(M2, mat, w, h, d) {
    M2.mat(mat).box(w, 4e-3, d, 0, 0, 0);
    M2.box(w, 4e-3, d, 0, h - 4e-3, 0);
    M2.box(5e-3, h, d, -w / 2 + 25e-4, 0, 0);
    M2.mat("paper").box(w - 0.012, h - 8e-3, d - 0.01, 2e-3, 4e-3, 0, "rkf");
  }
  function aroundWindows(M2, a, b, windows) {
    const g = 0.78;
    let c = a;
    for (const w of windows.filter((q) => q > a && q < b).sort((p, q) => p - q)) {
      if (w - g - c > 0.05) wainscot(M2, c, w - g);
      M2.mat("trim").box(2 * g, 0.5, 0.012, w, 0, 6e-3, "lrf");
      M2.box(2 * g, 0.16, 0.026, w, 0, 0.013, "lrtf");
      panelFrame(M2, w - g + 0.09, 0.21, w + g - 0.09, 0.46, 0.012, 0.035, 0.014);
      c = w + g;
    }
    if (b - c > 0.05) wainscot(M2, c, b);
  }
  function wainscot(M2, a, b) {
    M2.mat("trim").box(b - a, 0.88, 0.012, (a + b) / 2, 0, 6e-3, "lrtf");
    M2.box(b - a, 0.045, 0.045, (a + b) / 2, 0.88, 0.0225);
    M2.box(b - a, 0.16, 0.026, (a + b) / 2, 0, 0.013, "lrtf");
    const n2 = Math.max(1, Math.round((b - a) / 0.75)), w = (b - a) / n2;
    for (let i = 0; i < n2; i++) panelFrame(M2, a + i * w + 0.07, 0.24, a + (i + 1) * w - 0.07, 0.8, 0.012, 0.035, 0.014);
  }
  function crown(M2, mat, c, r, n2, size, seed) {
    const rnd = seeded(seed);
    M2.mat(mat);
    const b = M2.batch();
    for (let i = 0; i < n2; i++) {
      const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, k = Math.cbrt(0.35 + 0.65 * rnd()), s2 = Math.sqrt(1 - u * u), dir = [s2 * Math.cos(a), u, s2 * Math.sin(a)], p = [c[0] + dir[0] * r[0] * k, c[1] + dir[1] * r[1] * k, c[2] + dir[2] * r[2] * k];
      const q = rnd() * Math.PI * 2, e = rnd() * 1.4 - 0.7, U = [Math.cos(q), Math.sin(e) * 0.6, Math.sin(q)], V = [-Math.sin(q) * Math.sin(e), Math.cos(e), Math.cos(q) * Math.sin(e)], h = size * (0.7 + 0.6 * rnd()), base3 = [];
      const nn = [dir[0] / r[0], dir[1] / r[1] + 0.3, dir[2] / r[2]];
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) base3.push(M2.v(b, [0, 1, 2].map((j) => p[j] + (U[j] * x + V[j] * y) * h / 2), nn, (x + 1) / 2, (y + 1) / 2));
      b.idx.push(base3[0], base3[1], base3[2], base3[0], base3[2], base3[3]);
    }
  }

  // src/rooms/outdoors.js
  var G2 = DIM.ground;
  var F = FOUNTAIN;
  var TREES = [[-17, 18, 3.4, 11], [17.5, 17.5, 3.1, 12], [-19, 31, 3.6, 13], [19, 32, 3.8, 14], [-22.8, -17, 3.2, 15], [22, -20.5, 3.2, 16], [-22, -36.4, 3, 17], [21, -35.6, 3.4, 18]];
  var CYPRESS = [];
  for (const s2 of [-1, 1]) for (const z of [35.5, 38.5, 41.5]) CYPRESS.push([s2 * 4.6, z, 6.2 + z % 2]);
  for (const s2 of [-1, 1]) for (const z of [11.2, -12]) CYPRESS.push([s2 * 14.6, z, 8.4]);
  for (const s2 of [-1, 1]) for (const z of [-34.3, -37.6]) CYPRESS.push([s2 * 5.3, z, 6.6 + (z < -36 ? 0.8 : 0)]);
  var items = [
    { id: "fountain", title: "Фонтан", type: "fountain", x: F.x, z: F.z, w: 2 * F.r, d: 2 * F.r, h: 2.6, round: true },
    ...TREES.map(([x, z, r], i) => ({ id: "tree-" + i, type: "tree", x, z, w: 0.7, d: 0.7, h: 8, r, seed: TREES[i][3], round: true })),
    ...CYPRESS.map(([x, z, h], i) => ({ id: "cypress-" + i, type: "cypress", x, z, w: 1.9, d: 1.9, h, seed: 40 + i, round: true })),
    ...[-1, 1].flatMap((s2) => [{ id: `urn-${s2}`, title: "Ваза у ступеней", type: "urn", x: s2 * 4.12, z: 13.6, y: 0.8, w: 0.7, d: 0.7, h: 1.1, round: true }, { id: `bed-${s2}`, type: "bed", x: s2 * 8.6, z: 11.6, w: 6.4, d: 1.8, h: 0.7 }]),
    { id: "gate", title: "Ворота", type: "gate", x: 0, z: SITE.z1 - 0.4, w: 54, d: 0.8, h: 3, solid: false }
  ];
  var court = {
    zone: "court",
    text: "Подъезд огибает фонтан и выходит к ступеням. Ось «фонтан — дверь — лестница» собрана на одной линии.",
    items,
    build: {
      fountain(M2) {
        M2.tess = 0.35;
        M2.mat("limestone").lathe([[2.72, 0], [2.72, 0.1], [2.62, 0.14], [2.58, 0.4], [2.7, 0.46], [2.72, 0.52], [2.72, 0.58], [2.4, 0.58], [2.38, 0.52], [2.38, 0.1], [0, 0.1]], 56);
        M2.mat("water").lathe([[0, 0.44], [2.38, 0.44]].reverse().map(([r, y]) => [r, y]), 48);
        M2.mat("limestone").lathe([[0.55, 0.1], [0.5, 0.45], [0.36, 0.55], [0.22, 0.75], [0.2, 0.95], [0.28, 1.15], [0.6, 1.25], [1.1, 1.42], [1.2, 1.5], [1.2, 1.55], [1.1, 1.55], [0.9, 1.45], [0.2, 1.4]], 40);
        M2.mat("water").lathe([[1.1, 1.51], [0, 1.51]], 36);
        M2.mat("limestone").lathe([[0.2, 1.4], [0.13, 1.6], [0.1, 1.85], [0.18, 1.95], [0.42, 2.08], [0.46, 2.14], [0.4, 2.14], [0.1, 2.06], [0.06, 2.2], [0.1, 2.28], [0.05, 2.38], [0, 2.4]], 28);
        M2.tess = 0.28;
      },
      tree(M2, it) {
        const r = it.r;
        M2.mat("bark").tube([[0, -0.1, 0], [0.12, 1.3, 0.05], [0.02, 2.6, 0], [0.1, 3.9, 0.05]], [0.3, 0.2, 0.17, 0.1], 9);
        for (const [x, z] of [[1.1, 0.5], [-1, 0.7], [0.2, -1.2]]) M2.tube([[0.05, 2.5, 0], [x * 0.6, 3.5, z * 0.6], [x * 1.3, 4.4, z * 1.3]], [0.12, 0.08, 0.04], 6);
        crown(M2, "leaf", [0, 3.2 + r * 0.72, 0], [r, r * 0.78, r], 1150, 0.62, it.seed);
      },
      cypress(M2, it) {
        M2.mat("bark").cyl(0.12, 0.09, 0.6, 7, 0, 0, 0, false);
        M2.mat("cypress");
        const b = M2.batch(), rnd = seeded(it.seed), n2 = 620;
        for (let i = 0; i < n2; i++) {
          const t = rnd() ** 1.25, y = 0.3 + t * (it.h - 0.4), rad = 0.72 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84) ** 0.8) ** 0.8 * (1 - t * 0.45) * (0.75 + 0.3 * rnd()), a = rnd() * 6.283, c = Math.cos(a), s2 = Math.sin(a), w = 0.2 + 0.16 * rnd(), q = a + 1.57 + (rnd() - 0.5), N = [c, 0.25, s2], base3 = [];
          for (const [x, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) base3.push(M2.v(b, [c * rad + Math.cos(q) * x * w, y + v * w * 1.6, s2 * rad + Math.sin(q) * x * w], N, (x + 1) / 2, (v + 1) / 2));
          b.idx.push(base3[0], base3[1], base3[2], base3[0], base3[2], base3[3]);
        }
      },
      urn(M2) {
        M2.mat("limestone").lathe([[0, 0], [0.18, 0], [0.18, 0.06], [0.08, 0.12], [0.09, 0.18], [0.24, 0.3], [0.29, 0.45], [0.27, 0.55], [0.33, 0.58], [0.33, 0.62], [0.27, 0.62], [0.25, 0.56], [0, 0.56]], 24);
        M2.mat("hedge").ball(0.36, 20, 0, 0.82, 0);
      },
      bed(M2, it) {
        const r = seeded(Math.round(it.x * 10) + 200);
        M2.mat("soil").box(it.w - 0.4, 0.06, it.d - 0.4, 0, 0, 0, "lrtkf");
        for (const s2 of [-1, 1]) {
          bumpyHedge(M2, it.w, 0.42, 0.36, 0, s2 * (it.d / 2 - 0.18));
          bumpyHedge(M2, 0.36, 0.42, it.d - 0.72, s2 * (it.w / 2 - 0.18), 0);
        }
        for (const x of [-it.w / 2 + 0.2, it.w / 2 - 0.2]) for (const z of [-0.7, 0.7]) M2.mat("hedge").ball(0.32, 16, x, 0.45, z);
        for (let i = 0; i < 150; i++) {
          const x = (r() - 0.5) * (it.w - 1), z = (r() - 0.5) * (it.d - 0.95), h = 0.16 + r() * 0.16;
          M2.mat("leaf").quad([x - 0.09, 0.04, z], [x + 0.09, 0.04, z], [x + 0.09, 0.04 + h, z], [x - 0.09, 0.04 + h, z], 9);
          M2.mat(["petalA", "petalB", "petalC"][Math.floor(r() * 3)]).ball(0.045, 5, x, 0.06 + h, z, 0.7);
        }
      },
      gate(M2) {
        const L = SITE.x1, g = SITE.gate;
        for (const s2 of [-1, 1]) {
          M2.at(s2 * (g + 0.45), 0, 0, 0, () => {
            M2.mat("stucco").box(0.8, 2.3, 0.8);
            M2.mat("limestone").box(0.92, 0.25, 0.92);
            M2.box(1, 0.14, 1, 0, 2.3, 0);
            M2.box(0.86, 0.08, 0.86, 0, 2.44, 0);
            M2.lathe([[0, 0], [0.12, 0], [0.09, 0.08], [0.24, 0.26], [0.24, 0.34], [0.1, 0.5], [0, 0.52]], 18, 0, 2.52, 0);
          });
          const w = L - g - 0.9;
          M2.mat("stucco").box(w, 1.1, 0.4, s2 * (g + 0.9 + w / 2), 0, 0, "lrtkf", 1.2);
          M2.mat("limestone").box(w, 0.1, 0.52, s2 * (g + 0.9 + w / 2), 1.1, 0, "lrbtkf", 2);
          M2.at(s2 * g, 0, -0.1, s2 > 0 ? 1.9 : Math.PI - 1.9, () => {
            M2.mat("iron").box(2.2, 0.05, 0.04, 1.1, 0.12, 0);
            M2.box(2.2, 0.05, 0.04, 1.1, 1.6, 0);
            for (let i = 0; i <= 14; i++) M2.lathe([[0.012, 0.08], [0.012, 1.95 + 0.2 * Math.sin(i / 14 * Math.PI)], [0.026, 2 + 0.2 * Math.sin(i / 14 * Math.PI)], [0, 2.12 + 0.2 * Math.sin(i / 14 * Math.PI)]], 5, i * 2.2 / 14, 0, 0);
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
    loci: [{ id: "portico-1", title: "Левая колонна", at: [-1.35, 2.35, 12.25], view: "court-axis" }, { id: "portico-2", title: "Фрамуга над дверью", at: [0, 2.72, 9.75], view: "portico" }]
  };
  function bumpyHedge(M2, w, h, d, x, z) {
    M2.mat("hedge").rbox(w, h, d, 0.06, x, 0, z, 0, 2);
  }
  function buildSite(M2) {
    M2.in("court", "ground", () => {
      const P2 = PLATFORMS, hx = DIM.halfX, hz = DIM.halfZ;
      const inside = (x, z) => Math.abs(x) < hx && Math.abs(z) < hz || PITS.some((p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) || P2.some((p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1);
      const xs = M2.cuts(-34, 34, [-hx, hx, ...[...P2, ...PITS].flatMap((p) => [p.x0, p.x1])], 0.8), zs = M2.cuts(-44, 50, [-hz, hz, ...[...P2, ...PITS].flatMap((p) => [p.z0, p.z1])], 0.8);
      M2.mat("grass").grid([0, G2, 0], [1, 0, 0], [0, 0, -1], xs, zs.map((q) => -q).reverse(), (u, v) => inside(u, -v));
      const far = 260;
      for (const [a, b, c, d] of [[-far, -far, far, -44], [-far, 50, far, far], [-far, -44, -34, 50], [34, -44, far, 50]]) M2.grid([a, G2, d], [1, 0, 0], [0, 0, -1], M2.cuts(0, c - a, [], 26), M2.cuts(0, d - b, [], 26));
      const y = G2 + 0.02;
      M2.mat("gravel");
      M2.at(0, y, F.z, 0, () => M2.surface((s2, t) => {
        const a = s2 * 2 * Math.PI, r = 2.6 + (F.ring - 2.6) * (1 - t);
        return [Math.sin(a) * r, 0, Math.cos(a) * r];
      }, 72, 6, 2 * Math.PI * 4.5, 3.8));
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
      const disc2 = (z, r) => M2.at(0, y + 4e-3, z, 0, () => M2.surface((s2, t) => {
        const a = s2 * 2 * Math.PI, q = r * Math.max(1e-3, 1 - t);
        return [Math.sin(a) * q, 0, Math.cos(a) * q];
      }, 48, 6, 2 * Math.PI * r * 0.6, r));
      disc2(-28.5, 3.5);
      disc2(-35.4, 3.4);
      M2.mat("limestone");
      const kerb = (x, z, w, d) => M2.box(w, 0.07, d, x, G2, z, "lrtkf", 0.8);
      for (const s2 of [-1, 1]) {
        kerb(s2 * 2.36, 14.45, 0.12, 1.5);
        kerb(s2 * 2.36, 18.95, 0.12, s2 > 0 ? 4.2 : 4.2);
        kerb(s2 * 2.36, 40, 0.12, 14);
      }
      const kx = (x0, x1, z) => kerb((x0 + x1) / 2, z, x1 - x0, 0.12), kz = (x, z0, z1) => kerb(x, (z0 + z1) / 2, 0.12, z1 - z0);
      for (const s2 of [-1, 1]) {
        const h = (a, b, z) => kx(Math.min(s2 * a, s2 * b), Math.max(s2 * a, s2 * b), z);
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
      for (const s2 of [-1, 1]) M2.at(s2 * 26.6, G2, 2.4, 0, () => M2.mat("hedge").rbox(0.9, 1.7, 84, 0.12, 0, 0, 0, 0, 2));
      M2.at(0, G2, -39.6, 0, () => M2.mat("hedge").rbox(54, 1.7, 0.9, 0.12, 0, 0, 0, 0, 2));
      M2.mat("hills");
      for (const [r, h, p, q] of [[190, 13, 0.3, 5], [236, 24, 2.1, 3]]) M2.surface((s2, t) => {
        const a = -s2 * 2 * Math.PI, e = 0.55 + 0.25 * Math.sin(a * q + p) + 0.14 * Math.sin(a * (2 * q + 1) + 2 * p) + 0.06 * Math.sin(a * 23 + p);
        return [Math.sin(a) * (r + 30 * t), G2 - 2 + h * e * t, Math.cos(a) * (r + 30 * t)];
      }, 160, 3, 40, 3);
    });
  }

  // src/rooms/bedroom.js
  var T2 = Math.PI / 2;
  var UP = 3.6;
  var windowsOf2 = [[-9.9, 8.925, Math.PI], [-5.9, 8.925, Math.PI], [-12.05, 1.9, T2], [-12.05, 7.1, T2]];
  var sm = (t) => {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  };
  var mix2 = (a, b, t) => a + (b - a) * t;
  var soft = (M2, w, h, d, r, x = 0, y = 0, z = 0, puff = 0, seg = Math.min(w, h, d) < 0.07 ? 1 : 2) => M2.rbox(w, h, d, r, x, y, z, puff, seg);
  function cloth(M2, hx, z0, z1, top2, drop, { nu = 60, nv = 50, foot: foot2 = true, amp = 1, wave = 6e-3, seed = 0 } = {}) {
    const R2 = 0.055;
    M2.surface((s2, t) => {
      const u = (0.5 - s2) * 2 * (hx + drop), v = z0 + t * (z1 - z0 + (foot2 ? drop : 0)), qx = Math.max(-hx, Math.min(hx, u)), qz = Math.min(z1, v), dx = u - qx, dz = v - qz, d = Math.hypot(dx, dz);
      if (d < 1e-6) return [u, top2 + wave * (Math.sin(u * 5 + v * 3 + seed) + Math.sin(v * 9 - u * 4 + seed * 2)), v];
      const a = Math.min(d / R2, T2), k = sm(d / drop), p = qx * Math.sign(dz || 1) + qz * Math.sign(dx || 1) + Math.atan2(dz, Math.abs(dx)) * 0.16, o = R2 * Math.sin(a) + amp * k * (0.022 + 0.02 * Math.sin(p * 21 + seed) + 0.012 * Math.sin(p * 38 + 1 + seed));
      return [qx + dx / d * o, Math.max(0.03, top2 + wave * (Math.sin(qx * 5 + qz * 3 + seed) + Math.sin(qz * 9 - qx * 4 + seed * 2)) * (1 - k) - R2 * (1 - Math.cos(a)) - Math.max(0, d - R2 * T2)), qz + dz / d * o];
    }, nu, nv, 2 * (hx + drop), z1 - z0 + drop);
  }
  function pillow(M2, mat, w, h, th, n2 = 9) {
    M2.mat(mat);
    for (const q of [1, -1]) M2.surface((s2, t) => {
      const X = (s2 * 2 - 1) * q, Y = t * 2 - 1, k = Math.max(0, (1 - X * X) * (1 - Y * Y));
      return [X * w / 2 * (1 - 0.07 * (1 - Y * Y)), h / 2 + Y * h / 2 * (1 - 0.07 * (1 - X * X)), q * th / 2 * k ** 0.42];
    }, n2, n2, w, h);
  }
  function rail(M2, path, height, th, y0, nu) {
    M2.surface((s2, t) => {
      const e = 1e-3, p = path(s2), a = path(s2 - e), b = path(s2 + e), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], H2 = height(s2), r = th / 2;
      let o, y;
      if (t < 0.35) {
        o = r;
        y = mix2(y0, H2 - r, t / 0.35);
      } else if (t < 0.65) {
        const q = (t - 0.35) / 0.3 * Math.PI;
        o = r * Math.cos(q);
        y = H2 - r + r * Math.sin(q);
      } else {
        o = -r;
        y = mix2(H2 - r, y0, (t - 0.65) / 0.35);
      }
      return [p[0] + n2[0] * o, y, p[1] + n2[1] * o];
    }, nu, 16, 1.4, 1.2);
  }
  var legs = (M2, xs, zs, h, r = 0.024, mat = "woodDark") => {
    M2.mat(mat);
    for (const x of xs) for (const z of zs) M2.lathe([[r * 0.55, 0], [r * 0.75, h * 0.12], [r, h * 0.85], [r * 1.25, h * 0.9], [r * 1.25, h]], 8, x, 0, z);
  };
  function book2(M2, mat, w, h, d) {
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
    for (const k of knobs) M2.at(x + k, y + h * ky, z + 0.016, 0, () => M2.tilt(0, T2, () => M2.lathe([[6e-3, 0], [6e-3, 0.012], [0.014, 0.02], [0.012, 0.03], [0, 0.034]], 9)));
  }
  function dado(M2, a, b, wins, { mat = "trim", cap = "trim", h = 0.9, low = 0.622, frames: frames2 = true } = {}) {
    const part2 = (u, v, H2, full) => {
      if (v - u < 0.04) return;
      const w = v - u, c2 = (u + v) / 2;
      M2.mat(mat).box(w, H2 - 0.02, 0.012, c2, 0, 6e-3, "lrtf", 0.42);
      M2.mat(cap);
      if (full) {
        M2.box(w, 0.045, 0.045, c2, H2 - 0.02, 0.0225, "lrtbf", 0.42);
        M2.box(w, 0.02, 0.028, c2, H2 - 0.04, 0.014, "lrbf", 0.42);
      }
      M2.box(w, 0.16, 0.028, c2, 0, 0.014, "lrtf", 0.42);
      if (frames2 && w > 0.3) {
        const n2 = Math.max(1, Math.round(w / 1.15)), q = w / n2;
        for (let i = 0; i < n2; i++) panelFrame(M2, u + i * q + 0.07, 0.23, u + (i + 1) * q - 0.07, H2 - 0.1, 0.012, 0.035, 0.014);
      }
    };
    let c = a;
    for (const x of [...wins].sort((p, q) => p - q)) {
      part2(c, x - 0.83, h, true);
      part2(x - 0.83, x + 0.83, low, false);
      c = x + 0.83;
    }
    part2(c, b, h, true);
  }
  function lampShade(M2, y, r0, r1, h) {
    M2.mat("shade").lathe([[r0, y], [r1, y + h]], 24);
    M2.mat("bulb").ball(0.026, 10, 0, y + h * 0.35, 0);
  }
  var bedroom_default = {
    zone: "bedroom",
    text: "Кровать под лёгким балдахином стоит на оси двери: проснувшись, видишь всю комнату. Утро проводят у туалетного столика, вечер — на кушетке у южного окна.",
    items: [
      { id: "bedroom-breast", title: "Выступ дымохода", type: "breast", x: -11.825, z: 4.5, ry: T2, w: 2, d: 0.45, h: 3.3 },
      { id: "bedroom-canopy", title: "Балдахин", type: "canopy", x: -11.6, z: 4.5, ry: T2, w: 2.2, d: 0.9, h: 2.8, solid: false },
      { id: "bed", title: "Кровать", type: "bed", x: -10.49, z: 4.5, ry: T2, w: 1.92, d: 2.2, h: 1.36 },
      { id: "nightstand-n", title: "Тумба", type: "nightstand", x: -11.53, z: 3.17, ry: T2, w: 0.48, d: 0.42, h: 0.62 },
      { id: "nightstand-s", title: "Тумба", type: "nightstand", x: -11.53, z: 5.83, ry: T2, w: 0.48, d: 0.42, h: 0.62 },
      { id: "bed-bench", title: "Банкетка", type: "bench", x: -9.02, z: 4.5, ry: T2, w: 1.4, d: 0.46, h: 0.5 },
      { id: "bedroom-rug", title: "Ковёр", type: "rug", x: -9.6, z: 4.5, ry: T2, w: 4.2, d: 3.6, h: 0.012, solid: false },
      { id: "wardrobe", title: "Платяной шкаф", type: "wardrobe", x: -8.5, z: 0.43, w: 2.5, d: 0.62, h: 2.6 },
      { id: "dresser", title: "Комод", type: "dresser", x: -4, z: 1.75, ry: -T2, w: 1.5, d: 0.52, h: 0.9 },
      { id: "dresser-mirror", title: "Зеркало над комодом", type: "mirror", x: -3.74, z: 1.75, y: 1.12, ry: -T2, w: 1.1, d: 0.07, h: 1.4 },
      { id: "vanity", title: "Туалетный столик", type: "vanity", x: -7.9, z: 8.6, ry: Math.PI, w: 1.2, d: 0.52, h: 1.62 },
      { id: "vanity-stool", title: "Пуф у столика", type: "stool", x: -7.9, z: 7.95, w: 0.5, d: 0.5, h: 0.46, round: true },
      { id: "chaise", title: "Кушетка", type: "chaise", x: -5.75, z: 7.85, ry: Math.PI, w: 1.8, d: 0.8, h: 0.86 },
      { id: "bedroom-chair", title: "Кресло", type: "chair", x: -4.6, z: 6.25, ry: -2, w: 0.84, d: 0.84, h: 0.84, round: true },
      { id: "bedroom-table", title: "Столик", type: "sidetable", x: -5.85, z: 6.72, w: 0.5, d: 0.5, h: 0.56, round: true },
      { id: "bedroom-lamp", title: "Торшер", type: "floorlamp", x: -4.25, z: 8.35, w: 0.4, d: 0.4, h: 1.65, round: true },
      { id: "bedroom-rug-small", type: "ruground", x: -5.6, z: 7, w: 2.7, d: 2.7, h: 0.012, solid: false },
      { id: "bedroom-urn", title: "Ваза на колонне", type: "urn", x: -11.45, z: 8.4, w: 0.42, d: 0.42, h: 1.9 },
      { id: "bedroom-plant", title: "Олива", type: "plant", x: -11.45, z: 0.72, w: 0.6, d: 0.6, h: 2.1, round: true },
      { id: "bedroom-art", title: "Море после дождя", type: "sea", x: -3.735, z: 6.75, y: 1.2, ry: -T2, w: 1.6, d: 0.07, h: 1.15 },
      { id: "bedroom-print", title: "Папоротник", type: "fern", x: -6.5, z: 0.135, y: 1.25, w: 0.62, d: 0.06, h: 0.82 },
      { id: "bedroom-chandelier", title: "Люстра", type: "chandelier", x: -7.6, z: 4.5, y: 2.05, w: 0.95, d: 0.95, h: 1.25, solid: false },
      { id: "bedroom-curtains", type: "curtains", x: 0, z: 0, w: 8, d: 9, h: 2.98, solid: false },
      { id: "bedroom-panels", type: "panels", x: 0, z: 0, w: 8, d: 9, h: 0.9, solid: false }
    ],
    build: {
      // Дымоход гостиной проходит за изголовьем: короб с карнизом, плинтусом и рамкой молдинга.
      breast(M2, it) {
        const w = it.w, d = it.d, H2 = it.h;
        M2.mat("wallBedroom").box(w, H2, d, 0, 0, 0, "lrf");
        const path = [[-w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2]];
        M2.mat("trim").molding([[0, -0.2], [0.018, -0.2], [0.018, -0.165], [0.045, -0.14], [0.06, -0.09], [0.1, -0.055], [0.13, -0.045], [0.13, -0.015], [0.15, -0.015], [0.15, 0]], path, H2, false, 0.5);
        M2.molding([[0.022, 0], [0.022, 0.13], [0.012, 0.15], [0.012, 0.165], [0, 0.175]], path, 0, false, 0.6);
      },
      // Полукруглая корона и полотнища, подхваченные у изголовья.
      canopy(M2) {
        const y = 2.66, r = 0.4, edge2 = (Y) => mix2(0.9, 0.35, Math.max(0, (Y - 1.5) / (y - 1.5)) ** 1.2);
        M2.mat("gold").lathe([[0, 0.012], [r - 0.05, 0.012], [r - 0.05, 0], [r - 0.02, 0], [r, 0.02], [r - 0.012, 0.045], [r - 0.012, 0.095], [r + 0.02, 0.115], [r + 0.035, 0.14], [r + 0.035, 0.155], [0, 0.165]], 20, 0, y, 5e-3, -T2, T2);
        for (let i = 0; i < 7; i++) {
          const a = -1.35 + i * 0.45;
          M2.at(Math.sin(a) * (r + 0.02), y + 0.15, Math.cos(a) * (r + 0.02), a, () => M2.lathe([[0, 0], [0.018, 6e-3], [0.026, 0.03], [0.012, 0.065], [0, 0.085]], 6));
        }
        M2.mat("bedSilk");
        M2.surface((a, t) => {
          const x = (a - 0.5) * 2, Y = 1.15 + t * (y - 1.14);
          return [x * edge2(Y), Y, 0.024 + 0.014 * Math.sin(a * 60)];
        }, 50, 7, 1.4, 1.5);
        for (const s2 of [-1, 1]) {
          M2.mat("bedSilk").surface((a, t) => {
            const u = s2 > 0 ? a : 1 - a, Y = 0.02 + t * (y - 0.01), tie = 1.5, up = sm((Y - tie) / (y - tie)), lo = sm((tie - Y) / 0.9), ph = mix2(0.5, 1.5, u), top2 = [Math.sin(ph) * (r - 0.055), Math.cos(ph) * (r - 0.055)], g = [mix2(0.78, 0.98, u), 0.1 - 0.03 * u], bot = [mix2(0.94, 1.08, u), 0.12 - 0.05 * u];
            const sag = 0.1 * Math.sin(Math.PI * up) * (1 - u * 0.5), f = 0.02 * Math.sin(u * 4.5 * 2 * Math.PI) * (0.5 + 0.7 * up + 0.4 * lo), b = Y > tie ? [mix2(g[0], top2[0], up ** 1.2), mix2(g[1], top2[1], up)] : [mix2(g[0], bot[0], lo), mix2(g[1], bot[1], lo)];
            return [s2 * (b[0] + f * 0.35), Y - sag * 0.4 * Math.sin(Math.PI * u), b[1] + f + sag * 0.35];
          }, 28, 14, 0.8, y);
          M2.mat("gold").at(s2 * 0.93, 1.5, 0.075, 0, () => {
            M2.tube(Array.from({ length: 14 }, (_, i) => {
              const a = i / 14 * 2 * Math.PI;
              return [Math.cos(a) * 0.075, 0.012 * Math.cos(a), Math.sin(a) * 0.05];
            }), 0.011, 6, true);
            M2.at(s2 * 0.03, 0, 0.055, 0, () => M2.tilt(0, T2, () => M2.lathe([[0.012, -0.02], [0.034, 0], [0.028, 0.012], [0, 0.02]], 14)));
          });
        }
      },
      // Кровать 1,8 × 2,1: рама, матрас, простёганное покрывало, плед, подушки в три ряда.
      bed(M2, it) {
        const zb = -it.d / 2, zf = it.d / 2 - 0.05, hx = 0.88;
        M2.mat("woodDark").box(1.72, 0.2, 2.02, 0, 0.12, 0.04);
        for (const x of [-0.82, 0.82]) for (const z of [-0.9, 1]) M2.lathe([[0.022, 0], [0.036, 0.05], [0.03, 0.12]], 10, x, 0, z);
        const W4 = 1.84, top2 = (x) => 1.16 + 0.18 * Math.cos(Math.min(1, Math.abs(x) / 0.86) * T2) ** 0.8, zh = zb + 0.05;
        M2.mat("bedSmoke").surface((s2, t) => {
          const x = (s2 - 0.5) * (W4 - 0.12), H2 = top2(x) - 0.05, y = 0.28 + t * (H2 - 0.28), e = Math.min(1, Math.min(0.5 - Math.abs(s2 - 0.5), (1 - t) * 0.5) * 14), gx = x / 0.23, gy = (y - 0.42) / 0.2, a = Math.abs(Math.sin((gx + gy) * T2)), b = Math.abs(Math.sin((gx - gy) * T2));
          return [x, y, zh + 0.01 + 0.055 * Math.sqrt(Math.max(0, e)) * (0.45 + 0.55 * Math.sqrt(Math.min(a, b)))];
        }, 56, 22, W4, 1);
        M2.mat("bedSmoke").box(W4 - 0.04, 0.9, 0.05, 0, 0.2, zh - 0.02, "lrk");
        M2.mat("gold").tube([[-W4 / 2 + 0.03, 0.2, zh + 0.012], [-W4 / 2 + 0.03, 0.7, zh + 0.012], ...Array.from({ length: 19 }, (_, i) => {
          const x = -W4 / 2 + 0.03 + (W4 - 0.06) * i / 18;
          return [x, top2(x), zh + 0.012];
        }), [W4 / 2 - 0.03, 0.7, zh + 0.012], [W4 / 2 - 0.03, 0.2, zh + 0.012]], 0.022, 6);
        M2.mat("bedSmoke").surface((s2, t) => {
          const x = (0.5 - s2) * (W4 - 0.08);
          return [x, 0.2 + t * (top2(x) - 0.2), zh - 0.012];
        }, 18, 4, W4, 1);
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
          book2(M2, "book3", 0.24, 0.035, 0.3);
          M2.at(0, 0.035, 0, 0.12, () => book2(M2, "book5", 0.22, 0.03, 0.27));
        });
        M2.at(n2 ? -0.06 : 0.06, 0.62, -0.06, 0, () => {
          M2.mat("porcelain").lathe([[0, 0], [0.055, 0], [0.055, 0.012], [0.03, 0.03], [0.07, 0.1], [0.075, 0.15], [0.03, 0.22], [0.018, 0.25], [0, 0.25]], 18);
          M2.mat("gold").cyl(7e-3, 7e-3, 0.14, 6, 0, 0.25, 0);
          lampShade(M2, 0.32, 0.165, 0.11, 0.21);
        });
        if (n2) M2.at(0.13, 0.62, 0.09, 0.4, () => book2(M2, "book1", 0.13, 0.025, 0.19));
        else {
          M2.mat("crystal").lathe([[0, 4e-3], [0.03, 4e-3], [0.034, 0.1], [0.031, 0.1], [0.028, 0.012], [0, 0.012]], 14, -0.13, 0.62, 0.08);
          M2.mat("gold").lathe([[0, 0], [0.045, 0], [0.05, 6e-3], [0, 6e-3]], 16, -0.13, 0.616, 0.08);
        }
      },
      bench(M2) {
        M2.mat("woodDark");
        for (const x of [-0.6, 0.6]) for (const z of [-1, 1]) M2.tube([[x, 0, z * 0.2], [x, 0.14, z * 0.1], [x, 0.24, 0], [x, 0.36, -z * 0.17]], [0.015, 0.019, 0.022, 0.018], 8);
        for (const x of [-0.6, 0.6]) {
          M2.at(x, 0.24, 0, T2, () => M2.tilt(0, T2, () => M2.mat("gold").lathe([[0, -0.026], [0.024, -0.024], [0.024, 0.024], [0, 0.026]], 12)));
        }
        M2.mat("woodDark").tube([[-0.6, 0.24, 0], [0, 0.24, 0], [0.6, 0.24, 0]], 0.012, 8);
        M2.box(1.34, 0.035, 0.42, 0, 0.35, 0);
        soft(M2.mat("bedRose"), 1.38, 0.12, 0.45, 0.045, 0, 0.375, 0, 0.015);
        M2.mat("bedSheet").at(0.38, 0, 0, 0, () => M2.surface((s2, t) => {
          const q = (0.5 - t) * 2, a = Math.abs(q), z = 0.238 * Math.min(1, a * 1.7) * Math.sign(q), y = 0.516 - Math.max(0, a - 0.59) * 0.75 + 6e-3 * Math.sin(s2 * 9);
          return [(s2 - 0.5) * 0.36, y, z];
        }, 8, 24, 0.36, 0.9));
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
        for (let i = 0; i < 5; i++) M2.lathe([[r * (i + 1) / 5, 0.011], [r * i / 5, 0.0111]], 34);
        M2.lathe([[r, 0], [r, 0.011]], 34);
        const n2 = (k.pos.length - p0) / 3, b = p0 / 3;
        for (let i = 0; i < n2; i++) {
          k.uv[(b + i) * 2] = 0.5 + (k.pos[p0 + i * 3] - it.x) / it.w;
          k.uv[(b + i) * 2 + 1] = 0.5 + (k.pos[p0 + i * 3 + 2] - it.z) / it.w;
        }
      },
      wardrobe(M2, it) {
        const w = it.w, h = it.h, d = it.d, f = d / 2 - 0.05;
        M2.mat("bedPaint").box(w - 0.06, 0.12, d - 0.07, 0, 0, -0.01, "lrf");
        M2.box(w - 0.02, h - 0.3, d - 0.05, 0, 0.12, -0.025, "lrf");
        const prof = [[-0.02, 0], [0.012, 0], [0.012, 0.05], [0.03, 0.07], [0.055, 0.12], [0.055, 0.15], [0.075, 0.165], [0.075, 0.18]];
        M2.molding(prof, [[-w / 2 + 0.075, -d / 2], [-w / 2 + 0.075, d / 2 - 0.075], [w / 2 - 0.075, d / 2 - 0.075], [w / 2 - 0.075, -d / 2]], h - 0.18, false, 0.5);
        M2.box(w, 2e-3, d, 0, h - 2e-3, 0, "t");
        const q = (w - 0.1) / 4;
        for (let i = 0; i < 4; i++) {
          const x = -w / 2 + 0.05 + q * (i + 0.5), k = i % 2 ? -1 : 1;
          M2.mat("bedPaint").box(q - 0.012, h - 0.72, 0.02, x, 0.5, f + 0.01, "lrtbf");
          for (const [a, b] of [[0.54, 1.02], [1.08, h - 0.28]]) panelFrame(M2, x - q / 2 + 0.06, a, x + q / 2 - 0.06, b, f + 0.02, 0.03, 0.012);
          M2.mat("gold").tube([[x + k * (q / 2 - 0.035), 1, f + 0.02], [x + k * (q / 2 - 0.035), 1.01, f + 0.045], [x + k * (q / 2 - 0.035), 1.11, f + 0.045], [x + k * (q / 2 - 0.035), 1.12, f + 0.02]], 6e-3, 6);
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
          M2.mat("cobalt").lathe([[0, 0], [0.05, 0], [0.045, 0.015], [0.085, 0.09], [0.09, 0.15], [0.05, 0.22], [0.045, 0.25], [0.06, 0.27], [0.052, 0.27], [0, 0.24]], 18);
          const r = seeded(91);
          for (let i = 0; i < 11; i++) {
            const a = i * 2.4, q = 0.035 + 0.11 * Math.sqrt(i / 11), y = 0.42 - q * 0.7 + r() * 0.05;
            M2.mat("hedge").tube([[Math.cos(a) * 0.02, 0.22, Math.sin(a) * 0.02], [Math.cos(a) * q * 0.6, 0.33, Math.sin(a) * q * 0.6], [Math.cos(a) * q, y, Math.sin(a) * q]], 35e-4, 4);
            M2.mat(i % 3 ? "petalB" : "bedRose").ball(0.036 + r() * 0.012, 6, Math.cos(a) * q, y + 0.015, Math.sin(a) * q, 0.8);
          }
        });
        M2.at(0.34, 0.9, 0.04, 0.25, () => {
          soft(M2.mat("wood"), 0.28, 0.12, 0.19, 0.012, 0, 0, 0);
          M2.mat("gold").box(0.03, 0.035, 6e-3, 0, 0.055, 0.096);
          M2.mat("gold").tube([[-0.05, 0.121, 0], [-0.03, 0.142, 0], [0.03, 0.142, 0], [0.05, 0.121, 0]], 5e-3, 6);
        });
        M2.at(-0.12, 0.9, 0.1, 0.1, () => {
          soft(M2.mat("gold"), 0.3, 0.012, 0.18, 5e-3, 0, 0, 0);
          M2.mat("crystal").lathe([[0, 0], [0.028, 0], [0.034, 0.03], [0.026, 0.065], [9e-3, 0.075], [9e-3, 0.09], [0, 0.09]], 12, -0.07, 0.013, -0.01);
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
          const E2 = (n3, a, b2, z) => Array.from({ length: n3 }, (_, i) => {
            const t = i / n3 * 2 * Math.PI;
            return [Math.sin(t) * a, Math.cos(t) * b2, z];
          });
          M2.mat("gold").tube(E2(28, 0.27, 0.36, 0), 0.017, 7, true);
          M2.mat("mirror");
          const b = M2.batch(), c = M2.v(b, [0, 0, 4e-3], [0, 0, 1], 0.5, 0.5), n2 = 40, ids = E2(n2, 0.262, 0.352, 4e-3).map((p) => M2.v(b, p, [0, 0, 1], 0.5 + p[0], 0.5 + p[1]));
          for (let i = 0; i < n2; i++) b.idx.push(c, ids[(i + 1) % n2], ids[i]);
          M2.mat("bedPaint").surface((s2, t) => {
            const a = s2 * 2 * Math.PI;
            return [-Math.sin(a) * 0.27 * t, Math.cos(a) * 0.36 * t, -0.012];
          }, 32, 1);
          M2.mat("gold");
          for (const s2 of [-1, 1]) {
            M2.tube([[s2 * 0.32, -0.44, 0], [s2 * 0.315, -0.2, 0], [s2 * 0.305, 0.02, 0]], [0.014, 0.01, 9e-3], 8);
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
          M2.tube([[0, 0.01, 0.03], [0, 0.012, 0.08], [0, 0.01, 0.15]], [6e-3, 8e-3, 6e-3], 6);
          M2.mat("porcelain").lathe([[0, 0], [0.035, 0], [0.04, 0.03], [0.03, 0.05], [0, 0.056]], 14, 0.02, 0, -0.14);
        });
      },
      stool(M2) {
        M2.mat("woodDark");
        for (let i = 0; i < 4; i++) M2.at(0, 0, 0, i * T2 + 0.785, () => M2.lathe([[0.012, 0], [0.017, 0.05], [0.022, 0.32]], 8, 0, 0, 0.17));
        M2.mat("gold").lathe([[0.2, 0.3], [0.222, 0.3], [0.222, 0.335], [0.2, 0.335]], 28);
        M2.mat("bedRose").lathe([[0.215, 0.33], [0.235, 0.35], [0.24, 0.385], [0.225, 0.42], [0.17, 0.445], [0.08, 0.458], [0, 0.46]], 28);
        M2.mat("gold").ball(0.012, 8, 0, 0.46, 0);
      },
      // Кушетка: длинное сиденье, пологая спинка сходит на нет к ногам.
      chaise(M2) {
        legs(M2, [-0.78, 0.78], [-0.29, 0.29], 0.17, 0.024);
        soft(M2.mat("bedRose"), 1.76, 0.17, 0.74, 0.05, 0, 0.16, 0);
        soft(M2, 1.6, 0.15, 0.64, 0.06, 0.06, 0.31, 0.04, 0.03);
        const path = (s2) => s2 < 0.3 ? [-0.8 + 0.12 * Math.max(0, 1 - s2 / 0.18) ** 2 * 0, mix2(0.34, -0.2, s2 / 0.3)] : s2 < 0.42 ? [-0.8 + 0.12 * (1 - Math.cos((s2 - 0.3) / 0.12 * T2)), -0.2 - 0.12 * Math.sin((s2 - 0.3) / 0.12 * T2)] : [mix2(-0.68, 0.72, (s2 - 0.42) / 0.58), -0.32];
        rail(M2, path, (s2) => s2 < 0.42 ? 0.86 - 0.16 * sm((0.12 - s2) / 0.12) : mix2(0.86, 0.46, sm((s2 - 0.42) / 0.55)), 0.13, 0.2, 34);
        for (const [x, z, h] of [[-0.8, 0.34, 0.7], [0.72, -0.32, 0.46]]) {
          M2.cyl(0.064, 0.064, h - 0.264, 14, x, 0.2, z, false);
          M2.ball(0.064, 14, x, h - 0.066, z);
        }
        M2.at(-0.6, 0.44, 0.02, T2, () => M2.tilt(0, -0.35, () => pillow(M2, "bedQuilt", 0.5, 0.46, 0.17)));
        M2.at(-0.44, 0.45, 0.08, T2 - 0.15, () => M2.tilt(0, -0.45, () => pillow(M2, "bedSmoke", 0.4, 0.32, 0.13)));
        M2.mat("bedSheet").surface((s2, t) => {
          const q = t * 1.05, z = Math.min(0.37, -0.24 + q * 0.72), over = Math.max(0, q - 0.85);
          return [0.38 + (0.5 - s2) * 0.5 + 0.02 * Math.sin(t * 7), 0.502 - 0.045 * sm((q - 0.7) / 0.16) - over * 1.25 + 8e-3 * Math.sin(s2 * 14 + t * 4), z + (over ? 0.02 + 0.012 * Math.sin(s2 * 22) : 0)];
        }, 22, 18, 0.5, 1);
      },
      chair(M2) {
        legs(M2, [-0.24, 0.24], [-0.22, 0.24], 0.17, 0.022);
        M2.mat("bedSmoke").lathe([[0, 0.16], [0.34, 0.16], [0.37, 0.19], [0.37, 0.32], [0, 0.32]], 28);
        M2.lathe([[0.27, 0.31], [0.305, 0.34], [0.31, 0.4], [0.29, 0.44], [0.2, 0.465], [0, 0.475]], 28, 0, 0, 0.02);
        const a0 = 0.85;
        rail(M2, (s2) => {
          const a = a0 + s2 * 2 * (Math.PI - a0);
          return [Math.sin(a) * 0.355, Math.cos(a) * 0.355];
        }, (s2) => 0.6 + 0.24 * sm(1 - Math.abs(s2 - 0.5) * 2.5), 0.11, 0.18, 30);
        for (const s2 of [-1, 1]) {
          const x = s2 * Math.sin(a0) * 0.355, z = Math.cos(a0) * 0.355;
          M2.cyl(0.055, 0.055, 0.365, 12, x, 0.18, z, false);
          M2.ball(0.055, 12, x, 0.545, z);
        }
        M2.at(0.02, 0.45, -0.12, 0.1, () => M2.tilt(0, -0.3, () => pillow(M2, "bedQuilt", 0.42, 0.36, 0.14)));
      },
      sidetable(M2) {
        M2.mat("marble").lathe([[0, 0.53], [0.235, 0.53], [0.25, 0.54], [0.25, 0.552], [0.24, 0.56], [0, 0.56]], 26);
        M2.mat("gold").lathe([[0, 0], [0.15, 0], [0.145, 0.015], [0.03, 0.035], [0.016, 0.08], [0.02, 0.26], [0.014, 0.45], [0.06, 0.53]], 18);
        M2.at(-0.06, 0.56, 0.03, 0.5, () => {
          book2(M2, "book2", 0.2, 0.03, 0.15);
          M2.at(0.01, 0.03, 0, 0.4, () => book2(M2, "book4", 0.18, 0.022, 0.13));
        });
        M2.at(0.13, 0.56, -0.04, 0, () => {
          M2.mat("porcelain").lathe([[0, 0], [0.06, 6e-3], [0.065, 0.012], [0.03, 0.01], [0.022, 0.012], [0.04, 0.045], [0.042, 0.065], [0.038, 0.065], [0.02, 0.02], [0, 0.018]], 18);
        });
      },
      floorlamp(M2) {
        M2.mat("gold").lathe([[0, 0], [0.15, 0], [0.145, 0.018], [0.03, 0.035], [0.012, 0.06], [0.01, 0.7], [0.02, 0.72], [0.01, 0.75], [9e-3, 1.38]], 16);
        lampShade(M2, 1.32, 0.2, 0.13, 0.3);
        M2.mat("gold").lathe([[4e-3, 1.38], [4e-3, 1.63], [0.012, 1.64], [0, 1.655]], 8);
      },
      urn(M2) {
        M2.mat("marble").box(0.4, 0.07, 0.4);
        M2.lathe([[0.19, 0.07], [0.19, 0.1], [0.155, 0.12], [0.145, 0.15], [0.13, 0.85], [0.15, 0.87], [0.165, 0.9], [0.165, 0.92]], 18);
        M2.box(0.36, 0.05, 0.36, 0, 0.92, 0);
        M2.at(0, 0.97, 0, 0, () => {
          M2.mat("porcelain").lathe([[0, 0], [0.075, 0], [0.07, 0.02], [0.03, 0.04], [0.035, 0.07], [0.12, 0.16], [0.14, 0.24], [0.11, 0.31], [0.13, 0.34], [0.115, 0.34], [0.09, 0.3], [0, 0.29]], 16);
          const r = seeded(23);
          for (let i = 0; i < 10; i++) {
            const a = i * 2.4, q = 0.26 * Math.sqrt((i + 0.5) / 10), y = 0.86 - q * 0.95 + r() * 0.08, c = Math.cos(a), s2 = Math.sin(a);
            M2.mat("hedge").tube([[c * 0.03, 0.29, s2 * 0.03], [c * q * 0.55, 0.3 + (y - 0.3) * 0.6, s2 * q * 0.55], [c * q, y, s2 * q]], 4e-3, 4);
            M2.mat(["bedRose", "petalB", "petalB"][i % 3]).lathe([[0, -0.03], [0.03, -0.022], [0.05, 0.012], [0.044, 0.028], [0.028, 0.03], [0.02, 0.012], [0, 0.01]], 6, c * q, y, s2 * q);
          }
          for (let i = 0; i < 9; i++) {
            const a = i * 1.7, q = 0.1 + r() * 0.12, y = 0.42 + r() * 0.24, c = Math.cos(a), s2 = Math.sin(a), l = 0.09;
            M2.mat("hedge");
            const A = [c * q, y, s2 * q], D2 = [c * (q + l), y + 0.05, s2 * (q + l)], B = [c * (q + l * 0.5) - s2 * 0.028, y + 0.045, s2 * (q + l * 0.5) + c * 0.028], C2 = [c * (q + l * 0.5) + s2 * 0.028, y + 0.045, s2 * (q + l * 0.5) - c * 0.028];
            M2.tri(A, B, D2);
            M2.tri(A, D2, C2);
            M2.tri(A, D2, B);
            M2.tri(A, C2, D2);
          }
        });
      },
      plant(M2) {
        M2.mat("porcelain").lathe([[0, 0], [0.16, 0], [0.19, 0.03], [0.24, 0.32], [0.26, 0.35], [0.26, 0.38], [0.225, 0.38], [0.22, 0.34]], 20);
        M2.mat("soil").lathe([[0.222, 0.35], [0, 0.352]], 14);
        M2.mat("bark").tube([[0, 0.34, 0], [-0.03, 0.75, 0.02], [0.03, 1.1, 0], [0, 1.55, 0.02]], [0.026, 0.022, 0.016, 9e-3], 6);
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
        for (const [x, z, ry] of windowsOf2) P2.at(x, 0, z, ry, () => curtains(P2, 1.3, 2.94));
      },
      panels(M2) {
        M2.at(0, 0, 0.1, 0, () => {
          dado(M2, -12.05, -5.83, []);
          dado(M2, -4.57, -3.7, []);
        });
        M2.at(0, 0, 8.925, Math.PI, () => dado(M2, 3.7, 12.05, [5.9, 9.9]));
        M2.at(-12.05, 0, 0, T2, () => {
          dado(M2, -8.925, -5.5, [-7.1]);
          dado(M2, -3.5, -0.1, [-1.9]);
        });
        M2.at(-3.7, 0, 0, -T2, () => {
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
      { id: "bedroom-bed", title: "От изголовья к двери", at: [-11.2, 1.6], look: [-5.6, UP + 1, 3.7], sees: "dresser" }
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
    M2.mat(wood).molding([[0, 0], [0.012, 0], [0.012, 0.03], [0.055, 0.085], [0.055, 0.11], [0.075, 0.13], [0, 0.13]], [[-w / 2, zb], [-w / 2, d / 2 - 0.05], [w / 2, d / 2 - 0.05], [w / 2, zb]], h - 0.13, false, 0.8);
    M2.box(w, 2e-3, d - 0.05, 0, h - 2e-3, -0.025, "t");
    const k = Math.max(4, Math.round((h - base3 - 0.16) / 0.34)), gap = (h - base3 - 0.16) / k;
    for (let j = 0; j <= k; j++) M2.mat(wood).box(w - 2 * t, 0.026, d - 0.06, 0, base3 + j * gap - (j ? 0.026 : 0.02), -0.03, "tbf");
    for (let i = 0; i < n2; i++) for (let j = 0; j < k; j++) {
      const x0 = -w / 2 + t + i * (bw + t), y = base3 + j * gap + 4e-3, room = gap - 0.036;
      let x = x0 + 0.012;
      const gapEnd = r() < 0.22, end = x0 + bw * (gapEnd ? 0.66 : 0.985), set = r() < 0.3 ? 1 + Math.floor(r() * 5) : 0;
      let hh = room * (0.74 + 0.2 * r());
      while (x < end) {
        const th = set ? 0.036 : 0.02 + r() * 0.032;
        if (!set) hh = room * (0.66 + r() * 0.31);
        if (x + th > x0 + bw) break;
        const dp = 0.15 + r() * 0.06;
        M2.mat("book" + (set || 1 + Math.floor(r() * 5))).box(th * 0.95, hh, dp, x + th / 2, y, d / 2 - 0.09 - dp / 2, "tf", 0.6);
        x += th;
      }
      if (gapEnd) {
        const c = x0 + bw * 0.83;
        if ((i + j) % 2) M2.at(c, y, 0.02, 0.1, () => {
          book2(M2, "book4", 0.19, 0.04, 0.16);
          M2.at(5e-3, 0.04, 0, 0.2, () => book2(M2, "book2", 0.17, 0.035, 0.15));
        });
        else M2.mat((i + j) % 4 ? "cobalt" : "limestone").lathe([[0, 0], [0.045, 0], [0.03, 0.02], [0.07, 0.09], [0.035, 0.18], [0.045, 0.2], [0, 0.19]], 12, c, y, 0.03);
      }
    }
  }
  function frameFlat(M2, x0, y0, x1, y1, z) {
    const w = 0.018, t = 6e-3;
    M2.box(x1 - x0, w, t, (x0 + x1) / 2, y0, z + t / 2, "tbf", 1);
    M2.box(x1 - x0, w, t, (x0 + x1) / 2, y1 - w, z + t / 2, "tbf", 1);
    for (const x of [x0 + w / 2, x1 - w / 2]) M2.box(w, y1 - y0 - 2 * w, t, x, y0 + w, z + t / 2, "lrf", 1);
  }

  // src/rooms/dining.js
  var T3 = Math.PI / 2;
  var CX = 7.875;
  var CZ = 4.5;
  var TW = 3;
  var TD = 1.2;
  var TOP = 0.76;
  var windowsOf3 = [[5.9, 8.925, Math.PI], [9.9, 8.925, Math.PI], [12.05, 1.9, -T3], [12.05, 7.1, -T3]];
  var SEATS = [...[-0.94, 0, 0.94].flatMap((x) => [[x, -TD / 2, 0], [x, TD / 2, Math.PI]]), [-TW / 2, 0, T3], [TW / 2, 0, -T3]];
  var CHAIR = { w: 0.5, d: 0.56, h: 1, tuck: 0.15 };
  var chairs = SEATS.map(([x, z, ry], i) => {
    const k = CHAIR.d / 2 - CHAIR.tuck;
    return { id: "dining-chair-" + (i + 1), title: "Стул", type: "chair", x: CX + x - Math.sin(ry) * k, z: CZ + z - Math.cos(ry) * k, ry, w: CHAIR.w, d: CHAIR.d, h: CHAIR.h };
  });
  function roundRect(w, d, r, seg = 4, step2 = 0.3) {
    const out2 = [], c = [[1, 1, T3], [1, -1, 0], [-1, -1, -T3], [-1, 1, -2 * T3]];
    for (let k = 0; k < 4; k++) {
      const [sx, sz, a0] = c[k];
      for (let i = 0; i <= seg; i++) {
        const a = a0 - T3 * i / seg;
        out2.push([sx * (w / 2 - r) + Math.cos(a) * r, sz * (d / 2 - r) + Math.sin(a) * r]);
      }
      const p = out2[out2.length - 1], L = k % 2 ? w - 2 * r : d - 2 * r, n2 = Math.ceil(L / step2), e = [[0, -1], [-1, 0], [0, 1], [1, 0]][k];
      for (let i = 1; i < n2; i++) out2.push([p[0] + e[0] * L * i / n2, p[1] + e[1] * L * i / n2]);
    }
    return out2;
  }
  var circle = (r, n2) => Array.from({ length: n2 }, (_, i) => {
    const a = -i / n2 * 2 * Math.PI;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  function lid(M2, path, y, rings = 3, up = 1) {
    const b = M2.batch(), n2 = path.length, at = (k, i) => M2.v(b, [path[i][0] * k, y, path[i][1] * k], [0, up, 0], path[i][0] * k, path[i][1] * k), c = M2.v(b, [0, y, 0], [0, up, 0], 0, 0), rows = [];
    for (let j = 1; j <= rings; j++) rows.push(path.map((_, i) => at(j / rings, i)));
    const t = (p, q, r) => up > 0 ? b.idx.push(p, q, r) : b.idx.push(p, r, q);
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
    lid(M2, path.map(([x, z]) => {
      const l = Math.hypot(x, z);
      return [x * (1 - 0.012 / l), z * (1 - 0.012 / l)];
    }), y0, 1, -1);
  }
  function slab(M2, w, d, y1, t = 0.035, x = 0, z = 0) {
    const X = w / 2 - 6e-3, zb = z - d / 2, zf = z + d / 2 - 6e-3;
    M2.box(2 * X, t, d - 6e-3, x, y1 - t, z - 3e-3, "tb", 0.32);
    M2.molding([[0, 0], [6e-3, 6e-3], [6e-3, t - 6e-3], [0, t]], [[x - X, zb], [x - X, zf], [x + X, zf], [x + X, zb]], y1 - t, false, 0.7);
  }
  function sheet(M2, mat, w, h, z = 0) {
    M2.mat(mat);
    const B = M2.batch(), k = B.uv.length;
    M2.grid([-w / 2, 0, z], [1, 0, 0], [0, 1, 0], M2.cuts(0, w), M2.cuts(0, h));
    for (let i = k; i < B.uv.length; i += 2) {
      B.uv[i] /= w;
      B.uv[i + 1] /= h;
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
    M2.at(x, y + r * 0.99, z, 0, () => M2.tilt(0, T3 - 0.2, () => {
      M2.mat("porcelain").lathe([[r * 0.8, 0.013], [0, 8e-3]], 13);
      M2.mat(rim).lathe([[r, 0.022], [r * 0.8, 0.013]], 13);
    }));
  }
  function goblet(M2, x, y, z, h = 0.2, r = 0.036, seg = 10) {
    M2.mat("wineglass").lathe([[r * 0.9, 1e-3], [4e-3, 0.01], [4e-3, h * 0.45], [r * 0.8, h * 0.57], [r, h * 0.74], [r * 0.86, h]], seg, x, y, z);
  }
  function lampVase(M2, x, y, z, mat) {
    M2.at(x, y, z, 0, () => {
      M2.mat("gold").cyl(0.075, 0.07, 0.02, 16);
      M2.mat(mat).lathe([[0.05, 0.02], [0.085, 0.1], [0.09, 0.16], [0.076, 0.215], [0.05, 0.255], [0.024, 0.29], [0, 0.31]], 13);
      M2.mat("gold").cyl(7e-3, 7e-3, 0.14, 6, 0, 0.31, 0);
      M2.mat("shade").lathe([[0.18, 0.4], [0.115, 0.63]], 18);
      M2.mat("bulb").ball(0.028, 8, 0, 0.48, 0);
    });
  }
  function dado2(M2, a, b, h = 0.9) {
    const w = b - a, c = (a + b) / 2;
    if (w < 0.12) return;
    M2.mat("trim").box(w, h - 0.02, 0.012, c, 0, 6e-3, "lrtf", 0.45);
    if (h > 0.8) {
      M2.box(w, 0.045, 0.045, c, h - 0.02, 0.0225, "lrbtf", 0.5);
      M2.box(w, 0.03, 0.028, c, h - 0.05, 0.014, "bf", 0.5);
    }
    const n2 = Math.max(1, Math.round(w / 0.98)), q = w / n2;
    if (q > 0.3) for (let i = 0; i < n2; i++) panelFrame(M2, a + i * q + 0.08, 0.24, a + (i + 1) * q - 0.08, h - 0.11, 0.012, 0.035, 0.014);
  }
  var flat = "lrtkf";
  var dining_default = {
    zone: "dining",
    text: "Стол накрыт на восемь мест под люстрой, за ним между окнами — открытая горка с посудой. Северную стену занимает панорама с озером и храмом, рядом дверь на кухню.",
    items: [
      { id: "dining-rug", title: "Ковёр", type: "rug", x: CX, z: CZ, w: 5.2, d: 3.7, h: 0.012, solid: false },
      { id: "dining-table", title: "Обеденный стол", type: "table", x: CX, z: CZ, w: TW, d: TD, h: 1.2, solid: false },
      { id: "dining-table-core", x: CX, z: CZ, w: TW - 0.34, d: TD - 0.34, h: TOP },
      // стулья задвинуты под край, поэтому тело стола меньше столешницы
      ...chairs,
      { id: "dining-china", title: "Горка с посудой", type: "china", x: 11.77, z: CZ, ry: -T3, w: 2.5, d: 0.46, h: 2.62 },
      { id: "dining-sideboard", title: "Буфет", type: "sideboard", x: 9, z: 0.42, w: 2.3, d: 0.5, h: 0.92 },
      { id: "dining-scenic", title: "Панорама с озером", type: "scenic", x: 9, z: 0.1, y: 0.93, w: 5.6, d: 0.05, h: 2.11, solid: false },
      { id: "dining-clock", title: "Напольные часы", type: "clock", x: 3.93, z: 1.95, ry: T3, w: 0.56, d: 0.34, h: 2.35 },
      { id: "dining-cart", title: "Столик с графинами", type: "cart", x: 7.9, z: 8.58, ry: Math.PI, w: 0.95, d: 0.46, h: 0.82 },
      { id: "dining-still-life", title: "Натюрморт", type: "art", x: 7.9, z: 8.89, y: 1.28, ry: Math.PI, w: 1.3, d: 0.07, h: 1.02, solid: false },
      { id: "dining-tea", title: "Чайный столик", type: "tea", x: 10.42, z: 7.42, w: 0.8, d: 0.8, h: 0.72, round: true },
      { id: "dining-bergere-w", title: "Кресло у окна", type: "bergere", x: 9.38, z: 7.62, ry: 1.75, w: 0.7, d: 0.7, h: 0.84 },
      { id: "dining-bergere-e", title: "Кресло у окна", type: "bergere", x: 11.02, z: 6.52, ry: -0.6, w: 0.7, d: 0.7, h: 0.84 },
      { id: "dining-lemon", title: "Лимон в кадке", type: "lemontree", x: 4.35, z: 8.25, w: 0.8, d: 0.8, h: 2.05, round: true },
      { id: "dining-chandelier", title: "Люстра", type: "chandelier", x: CX, z: CZ, y: 1.95, w: 1.3, d: 1.3, h: 1.35, solid: false },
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
        for (const s2 of [-1, 1]) M2.at(s2 * 0.86, 0, 0, 0, () => {
          M2.mat("mahogany").lathe([[0.03, 0.16], [0.09, 0.19], [0.1, 0.24], [0.06, 0.29], [0.055, 0.32], [0.1, 0.43], [0.05, 0.54], [0.12, 0.655]], 14);
          for (let i = 0; i < 4; i++) M2.at(0, 0, 0, T3 / 2 + i * T3, () => {
            M2.mat("mahogany").tube([[0, 0.25, 0.05], [0, 0.26, 0.16], [0, 0.17, 0.3], [0, 0.06, 0.4], [0, 0.045, 0.43]], [0.036, 0.036, 0.03, 0.024, 0.02], 7);
            M2.mat("gold").lathe([[0.022, 0], [0.027, 0.03], [0.024, 0.06], [0, 0.066]], 8, 0, 4e-3, 0.43);
          });
        });
        M2.at(0, TOP, 0, 0, () => {
          M2.mat("linen").box(2.02, 3e-3, 0.34, 0, 0, 0, flat);
          for (const [x, z, ry] of SEATS) M2.at(x, 0, z, ry, () => setting(M2));
          M2.mat("porcelain").lathe([[0, 3e-3], [0.07, 3e-3], [0.075, 0.015], [0.03, 0.035], [0.03, 0.05], [0.11, 0.08], [0.15, 0.13], [0.144, 0.13], [0.1, 0.09], [0, 0.085]], 22);
          crown(M2, "herb", [0, 0.16, 0], [0.17, 0.09, 0.15], 24, 0.13, 12);
          const r = seeded(21);
          for (let i = 0; i < 11; i++) {
            const a = i * 2.4, q = 0.04 * Math.sqrt(i) * 1.05, k = 0.03 + r() * 0.012;
            M2.mat(["petalB", "petalB", "petalA"][i % 3]).ball(k, 6, Math.cos(a) * q, 0.245 - q * 0.6 + r() * 0.02, Math.sin(a) * q, 0.8);
          }
          for (const s2 of [-1, 1]) M2.at(s2 * 0.55, 3e-3, 0, 0, () => {
            M2.mat("silver").lathe([[0, 0], [0.06, 0], [0.062, 0.012], [0.03, 0.03], [0.012, 0.05], [0.02, 0.09], [0.01, 0.13], [0.026, 0.25], [0, 0.25]], 11);
            M2.tube([[-0.13, 0.25, 0], [-0.1, 0.19, 0], [-0.03, 0.2, 0], [0, 0.215, 0], [0.03, 0.2, 0], [0.1, 0.19, 0], [0.13, 0.25, 0]], 6e-3, 6);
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
          M2.tube([[x * 0.9, 0, -0.26], [x * 0.9, 0.2, -0.22], [x * 0.9, 0.42, -0.2], [x * 0.7, 0.56, -0.215]], [0.013, 0.019, 0.021, 0.014], 6);
        }
        M2.box(0.46, 0.055, 0.46, 0, 0.385, 0.015, "lrbkf");
        M2.mat("chairRust").rbox(0.47, 0.075, 0.47, 0.03, 0, 0.432, 0.018, 0.02, 1);
        M2.at(0, 0.76, -0.235, 0, () => M2.tilt(0, -0.15, () => {
          const e = (r, a) => [Math.cos(a) * 0.205 * r, Math.sin(a) * 0.225 * r];
          M2.mat("mahogany").tube(Array.from({ length: 20 }, (_, i) => [...e(1, i / 20 * 2 * Math.PI), 0]), 0.017, 6, true);
          for (const s2 of [1, -1]) M2.mat("chairRust").surface((a, t) => {
            const r = 1 - 0.995 * t, p = e(r * 0.97, s2 * a * 2 * Math.PI);
            return [p[0], p[1], s2 * (6e-3 + 0.026 * Math.sqrt(1 - 0.92 * r * r))];
          }, 16, 3, 1.2, 0.2);
        }));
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
        for (let i = 0; i <= n2; i++) M2.box(t, y1 - y0, i % n2 ? ud - 0.02 : ud, -w / 2 + 0.04 + t / 2 + i * (bw + t), y0, zc - (i % n2 ? 0.01 : 0), "lrkf");
        const shelves = [y0, 1.33, 1.73, 2.1];
        for (const y of shelves.slice(1)) M2.box(w - 0.12, 0.026, ud - 0.03, 0, y, zc - 0.012, "btf");
        M2.box(w - 0.08, 0.09, 0.02, 0, y1 - 0.09, zb + ud - 0.01, "bf");
        M2.box(w - 0.08, 0.02, ud, 0, y1, zc, "b");
        M2.molding([[0, 0], [0.012, 0], [0.012, 0.03], [0.045, 0.07], [0.045, 0.09], [0.065, 0.11], [0.065, 0.13], [0, 0.13]], [[-w / 2 + 0.04, zb], [-w / 2 + 0.04, zb + ud], [w / 2 - 0.04, zb + ud], [w / 2 - 0.04, zb]], h - 0.13, false, 0.6);
        M2.box(w - 0.08, 2e-3, ud, 0, h - 2e-3, zc, "t");
        for (let i = 0; i < n2; i++) for (let k = 0; k < 4; k++) {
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
              M2.mat("porcelain").lathe([[0, 0], [0.05, 0], [0.1, 0.05], [0.13, 0.12], [0.125, 0.12], [0, 0.04]], 16, c - 0.14, y, zc);
              jug(M2, c + 0.16, y, zc, 0.22, "porcelain");
            }
            continue;
          }
          const m = 3;
          for (let j = 0; j < m; j++) plateUp(M2, 0.128, c + (j - 1) * 0.235, y, zp, (i + k) % 2 ? "cobalt" : "porcelain");
          if ((i + k) % 2) for (let j = 0; j < 3; j++) {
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
        for (const x of [-w / 2 + 0.08, -0.42, 0.42, w / 2 - 0.08]) for (const z of [-d / 2 + 0.07, d / 2 - 0.07]) M2.lathe([[0.013, 0], [0.03, 0.48], [0.034, 0.5], [0.034, 0.53]], 7, x, 0, z);
        const fz = d / 2 - 0.03;
        for (const [x, q, a, b] of [[-0.75, 0.6, 0.55, 0.86], [0, 0.78, 0.72, 0.86], [0, 0.78, 0.55, 0.7], [0.75, 0.6, 0.55, 0.86]]) {
          M2.mat("mahogany").box(q, b - a, 0.012, x, a, fz + 6e-3, "lrtbf");
          M2.mat("gold");
          panelFrame(M2, x - q / 2 + 0.03, a + 0.025, x + q / 2 - 0.03, b - 0.025, fz + 0.012, 8e-3, 4e-3);
          if (q > 0.7) for (const s2 of [-0.22, 0.22]) M2.tube([[x + s2 - 0.035, (a + b) / 2, fz + 0.014], [x + s2 - 0.028, (a + b) / 2 - 0.014, fz + 0.03], [x + s2 + 0.028, (a + b) / 2 - 0.014, fz + 0.03], [x + s2 + 0.035, (a + b) / 2, fz + 0.014]], 4e-3, 5);
          else M2.ball(0.012, 6, x + (x < 0 ? 0.24 : -0.24), (a + b) / 2, fz + 0.022);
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
        M2.at(0, 0.84, fz + 6e-3, 0, () => M2.tilt(0, T3, () => M2.lathe([[0.062, 0], [0.05, 7e-3], [0, 9e-3]], 18)));
        for (const s2 of [-1, 1]) M2.cyl(0.018, 0.018, 0.15, 8, s2 * 0.066, 1.1, fz + 0.019);
        M2.mat("mahogany").molding([[0, 0], [0.05, 0.04], [0.05, 0.06], [0, 0.06]], [[-0.19, -d / 2], [-0.19, fz], [0.19, fz], [0.19, -d / 2]], 1.52);
        M2.box(w - 0.07, 0.52, d - 0.04, 0, 1.58, 0, "lrbkf");
        const hz = d / 2 - 0.02, cy = 1.84;
        M2.at(0, cy, hz, 0, () => {
          M2.tilt(0, T3, () => {
            M2.mat("gold").lathe([[0.205, 0], [0.205, 0.014], [0.185, 0.018], [0.18, 6e-3]], 32);
            M2.mat("paper").lathe([[0.182, 6e-3], [0, 6e-3]], 32);
          });
          M2.mat("ebony");
          for (let i = 0; i < 12; i++) M2.tilt(2, i * Math.PI / 6, () => M2.box(i % 3 ? 7e-3 : 0.014, i % 3 ? 0.026 : 0.034, 2e-3, 0, 0.13, 75e-4, "f", 1));
          const hand = (id, f) => part(M2, { id, zone: "dining", kind: "hand", pivot: [it.x, cy, it.z], axis: [1, 0, 0] }, f);
          hand("clock-hour", () => M2.box(0.011, 0.1, 3e-3, 0, -0.015, 95e-4, "f", 1));
          hand("clock-minute", () => M2.box(7e-3, 0.15, 3e-3, 0, -0.02, 0.0115, "f", 1));
          M2.mat("gold").at(0, 0, 0.012, 0, () => M2.tilt(0, T3, () => M2.cyl(0.01, 8e-3, 4e-3, 10)));
        });
        M2.mat("mahogany").molding([[0, 0], [0.015, 0], [0.045, 0.05], [0.045, 0.075], [0, 0.075]], [[-w / 2 + 0.035, -d / 2], [-w / 2 + 0.035, hz], [w / 2 - 0.035, hz], [w / 2 - 0.035, -d / 2]], 2.1);
        M2.box(w - 0.07, 2e-3, d - 0.04, 0, 2.173, 0, "t");
        const arc = (i) => [-0.2 + 0.4 * i / 10, 2.175 + 0.11 * Math.sin(Math.PI * i / 10)];
        for (let i = 0; i < 10; i++) {
          const a = arc(i), b = arc(i + 1), z0 = -d / 2 + 0.03, z1 = hz - 0.02;
          M2.quad([a[0], 2.174, z1], [b[0], 2.174, z1], [b[0], b[1], z1], [a[0], a[1], z1], 1);
          M2.quad([a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0], [a[0], a[1], z0], 1);
        }
        M2.mat("gold").ball(0.028, 10, 0, 2.312, 0.06);
      },
      cart(M2, it) {
        const w = it.w, d = it.d;
        M2.mat("gold");
        for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) {
          for (const z of [-d / 2 + 0.03, d / 2 - 0.03]) {
            M2.cyl(0.011, 0.011, 0.72, 7, x, 0.08, z, false);
            M2.at(x, 0.04, z, 0, () => M2.tilt(2, T3, () => M2.lathe([[0, -0.012], [0.04, -0.012], [0.04, 0.012], [0, 0.012]], 10)));
          }
          M2.tube([[x, 0.8, -d / 2 + 0.03], [x, 0.8, d / 2 - 0.03]], 0.011, 7);
        }
        for (const y of [0.24, 0.68]) {
          M2.mat("mahogany").box(w - 0.07, 0.018, d - 0.07, 0, y, 0);
          M2.mat("gold");
          for (const z of [-d / 2 + 0.03, d / 2 - 0.03]) M2.tube([[-w / 2 + 0.03, y + 0.055, z], [0, y + 0.055, z], [w / 2 - 0.03, y + 0.055, z]], 6e-3, 6);
        }
        M2.at(-0.26, 0.698, -0.04, 0, () => decanter(M2, 0.27));
        M2.at(-0.1, 0.698, -0.08, 0, () => decanter(M2, 0.23));
        M2.at(0.27, 0.698, -0.04, 0, () => {
          M2.mat("silver").lathe([[0, 0], [0.07, 0], [0.075, 0.01], [0.106, 0.19], [0.094, 0.18], [0.066, 0.02], [0, 0.02]], 16);
          M2.at(0.02, 0.05, 0, 0.4, () => M2.tilt(2, -0.3, () => bottle(M2, 0.3)));
        });
        for (let i = 0; i < 3; i++) goblet(M2, -0.03 + i * 0.08, 0.698, 0.1, 0.15, 0.032, 8);
        for (let i = 0; i < 3; i++) M2.at(-0.3 + i * 0.13, 0.258, -0.03 + 0.03 * (i % 2), 0, () => bottle(M2, 0.29 + 0.015 * (i % 3)));
      },
      art(M2, it) {
        M2.at(0, it.h / 2, -0.03, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, "stillLife"));
      },
      tea(M2, it) {
        M2.mat("mahogany");
        tabletop(M2, circle(0.4, 32), it.h - 0.03, it.h, 2);
        M2.lathe([[0.03, 0.14], [0.05, 0.18], [0.03, 0.26], [0.045, 0.38], [0.024, 0.5], [0.05, 0.64], [0.13, 0.69]], 14);
        for (let i = 0; i < 3; i++) M2.at(0, 0, 0, i * 2.094, () => M2.tube([[0, 0.2, 0.02], [0, 0.18, 0.12], [0, 0.06, 0.24], [0, 0.016, 0.31]], [0.024, 0.022, 0.017, 0.016], 7));
        M2.at(0, it.h, 0, 0, () => {
          M2.at(0.03, 0, -0.08, -0.6, () => {
            M2.mat("porcelain").lathe([[0, 0], [0.045, 0], [0.05, 0.01], [0.085, 0.05], [0.085, 0.085], [0.045, 0.125], [0.012, 0.145], [0.014, 0.16], [0, 0.165]], 14);
            M2.tube([[0.075, 0.05, 0], [0.12, 0.075, 0], [0.145, 0.125, 0]], [0.016, 0.011, 8e-3], 7);
            M2.tube([[-0.07, 0.1, 0], [-0.125, 0.105, 0], [-0.13, 0.06, 0], [-0.08, 0.035, 0]], 6e-3, 6);
          });
          for (const [x, z] of [[-0.24, 0.05], [0.16, 0.2]]) {
            plate(M2, 0.07, x, 0, z, 16);
            M2.mat("porcelain").lathe([[0.02, 8e-3], [0.026, 0.016], [0.042, 0.04], [0.045, 0.066], [0.041, 0.066], [0.036, 0.04], [0, 0.022]], 14, x, 0, z);
          }
        });
      },
      bergere(M2) {
        M2.mat("mahogany");
        for (const x of [-0.27, 0.27]) for (const z of [-0.25, 0.27]) M2.lathe([[0.013, 0], [0.024, 0.14], [0.03, 0.2]], 8, x, 0, z);
        M2.mat("linen").rbox(0.64, 0.12, 0.62, 0.04, 0, 0.18, 0.01, 0, 1);
        M2.rbox(0.5, 0.15, 0.54, 0.055, 0, 0.29, 0.06, 0.03, 2);
        const wall3 = (r, s2) => M2.surface((a, t) => {
          const q = Math.PI * (s2 > 0 ? 1 - a : a) * 1.24 - Math.PI * 0.12, k = Math.max(0, Math.sin(q)) ** 1.4, top2 = 0.6 + 0.23 * k;
          return [Math.cos(q) * (r + 0.02 * t), 0.24 + (top2 - 0.24) * t, -Math.sin(q) * (r + 0.02 * t) * 0.98 + 0.03];
        }, 20, 3, 1.6, 0.5);
        wall3(0.335, -1);
        wall3(0.255, 1);
        M2.tube(Array.from({ length: 19 }, (_, i) => {
          const q = Math.PI * i / 18 * 1.24 - Math.PI * 0.12, k = Math.max(0, Math.sin(q)) ** 1.4;
          return [Math.cos(q) * 0.315, 0.605 + 0.23 * k, -Math.sin(q) * 0.31 + 0.03];
        }), 0.042, 6);
        for (const s2 of [0, 1]) {
          const q = s2 ? Math.PI * 1.12 : -Math.PI * 0.12;
          M2.rbox(0.095, 0.42, 0.07, 0.03, Math.cos(q) * 0.303, 0.2, -Math.sin(q) * 0.3 + 0.035, 0, 1);
        }
      },
      lemontree(M2) {
        M2.mat("terracotta").lathe([[0, 0], [0.2, 0], [0.215, 0.03], [0.27, 0.4], [0.31, 0.42], [0.31, 0.49], [0.27, 0.49], [0.26, 0.45], [0, 0.44]], 24);
        M2.mat("soil").lathe([[0.265, 0.45], [0, 0.46]], 16);
        M2.mat("bark").tube([[0, 0.44, 0], [-0.02, 0.8, 0.02], [0.02, 1.12, 0], [0, 1.4, 0]], [0.028, 0.024, 0.02, 0.012], 7);
        for (let i = 0; i < 4; i++) M2.at(0, 1.05 + 0.05 * i, 0, i * 1.7, () => M2.tube([[0, 0, 0], [0, 0.14, 0.12], [0, 0.32, 0.24]], [0.012, 9e-3, 5e-3], 5));
        crown(M2, "herb", [0, 1.55, 0], [0.42, 0.42, 0.42], 125, 0.22, 31);
        const r = seeded(9);
        for (let i = 0; i < 11; i++) {
          const a = i * 2.4, y = -0.75 + 1.4 * (i + 0.5) / 11, s2 = Math.sqrt(1 - y * y);
          M2.mat("lemon").ball(0.034, 6, Math.cos(a) * s2 * 0.41, 1.55 + y * 0.4 - r() * 0.03, Math.sin(a) * s2 * 0.41, 1.25);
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
        side(12.05, 0, -T3, 0.112, 8.913, [1.9, 7.1]);
        side(0, 0.1, 0, 5.85, 12.038, []);
        side(0, 0.1, 0, 3.712, 4.55, []);
        side(3.7, 0, T3, -4.45, -0.112, []);
        side(3.7, 0, T3, -8.913, -6.35, []);
      }
    },
    lamps: [
      { id: "dining-chandelier", pos: [CX, 2.62, CZ], color: [1, 0.76, 0.48], power: 6.5, r: 0.45 },
      { id: "dining-lamp-w", pos: [8.12, 1.4, 0.4], color: [1, 0.7, 0.4], power: 1.1, r: 0.06 },
      { id: "dining-lamp-e", pos: [9.88, 1.4, 0.4], color: [1, 0.7, 0.4], power: 1.1, r: 0.06 }
    ],
    views: [
      { id: "dining", title: "Столовая", at: [4.45, 6.35], look: [9.6, 1.1, 3.2], sees: "dining-china" },
      { id: "dining-table", title: "У накрытого стола", at: [6.1, 6.6], look: [8.9, 0.9, 3], sees: "dining-sideboard" },
      { id: "dining-window", title: "От окна к двери на кухню", at: [10.9, 5.75], look: [4.9, 1.1, 1.9], sees: "dining-clock" }
    ],
    loci: [
      { id: "dining-1", title: "Часы у двери", at: [4.12, 1.84, 1.95], view: "dining-window" },
      { id: "dining-2", title: "Буфет под панорамой", at: [9, 1.4, 0.5], view: "dining" },
      { id: "dining-3", title: "Букет на столе", at: [CX, 1.18, CZ], view: "dining" },
      { id: "dining-4", title: "Горка с посудой", at: [11.45, 1.62, CZ], view: "dining" },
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
    const b = (w, l, x, z) => M2.box(w, 4e-3, l, x, 1e-3, z, "lrt", 1);
    b(9e-3, 0.12, 0.178, 0.13);
    b(0.022, 0.03, 0.178, 0.205);
    for (const q of [-85e-4, 0, 85e-4]) b(4e-3, 0.035, 0.178 + q, 0.237);
    b(0.012, 0.09, -0.175, 0.115);
    b(0.018, 0.13, -0.175, 0.225);
    b(8e-3, 0.13, -0.207, 0.135);
    M2.lathe([[0.017, 3e-3], [0, 6e-3]], 6, -0.207, 0, 0.215);
    goblet(M2, -0.15, 0, 0.36, 0.21, 0.04);
    goblet(M2, -0.235, 0, 0.325, 0.15, 0.034, 8);
  }
  function jug(M2, x, y, z, h, mat) {
    M2.at(x, y, z, 0.7, () => {
      M2.mat(mat).lathe([[h * 0.22, 0], [h * 0.36, h * 0.25], [h * 0.34, h * 0.48], [h * 0.18, h * 0.76], [h * 0.23, h], [h * 0.14, h * 0.78]], 14);
      M2.tube([[h * 0.2, h * 0.92, 0], [h * 0.42, h * 0.9, 0], [h * 0.48, h * 0.62, 0], [h * 0.34, h * 0.4, 0]], h * 0.032, 5);
    });
  }
  function tureen(M2, x, y, z, k) {
    M2.at(x, y, z, 0, () => {
      M2.mat("porcelain").lathe([[0, 0], [0.07, 0], [0.04, 0.035], [0.12, 0.08], [0.14, 0.13], [0.145, 0.135]], 18);
      M2.mat("cobalt").lathe([[0.146, 0.135], [0.146, 0.148]], 18);
      M2.mat("porcelain").lathe([[0.143, 0.148], [0.12, 0.18], [0.05, 0.21], [0.016, 0.215], [0.022, 0.235], [0, 0.25]], 18);
      for (const s2 of [-1, 1]) M2.tube([[s2 * 0.135, 0.125, 0], [s2 * 0.165, 0.134, 0], [s2 * 0.186, 0.113, 0], [s2 * 0.168, 0.09, 0], [s2 * 0.125, 0.082, 0]], 7e-3, 5);
    }, k);
  }
  function decanter(M2, h) {
    M2.mat("liquor").lathe([[0, 4e-3], [h * 0.2, 4e-3], [h * 0.25, h * 0.12], [h * 0.22, h * 0.32], [0, h * 0.32]], 11);
    M2.mat("wineglass").lathe([[h * 0.22, 0], [h * 0.27, h * 0.12], [h * 0.23, h * 0.4], [h * 0.07, h * 0.62], [h * 0.09, h * 0.82]], 11);
    M2.mat("crystal").ball(h * 0.09, 6, 0, h * 0.91, 0);
  }
  function bottle(M2, h) {
    M2.mat("bottle").lathe([[0.036, 0], [0.037, h * 0.6], [0.014, h * 0.75], [0.014, h]], 9);
    M2.mat("paper").lathe([[0.0376, h * 0.2], [0.0376, h * 0.46]], 9);
  }

  // src/rooms/library.js
  var windowsOf4 = [[-9.9, -8.925, 0], [-5.9, -8.925, 0], [-12.05, -2.6, Math.PI / 2], [-12.05, -6.4, Math.PI / 2]];
  var T4 = Math.PI / 2;
  var wall2 = (id, x, z, ry, w, seed) => ({ id: "library-case-" + id, title: "Книжная стена", type: "case", x, z, ry, w, d: 0.4, h: 3.02, seed });
  var library_default = {
    zone: "library",
    eye: 1.45,
    text: "Книжные стены от пола до карниза и длинный стол под лампами. У окна сидят с одной книгой, у стола — с десятью.",
    items: [
      wall2("s1", -10.55, -0.31, Math.PI, 2.9, 11),
      wall2("s2", -7.6, -0.31, Math.PI, 2.9, 12),
      wall2("e1", -3.91, -2.35, -T4, 2.55, 13),
      wall2("e2", -3.91, -4.95, -T4, 2.55, 14),
      wall2("n", -7.9, -8.71, 0, 2.3, 15),
      wall2("w", -11.84, -4.5, T4, 2.1, 16),
      { id: "library-rug", type: "rug", x: -7.9, z: -4, w: 4.4, d: 3, h: 0.012, solid: false },
      { id: "library-table", title: "Стол для чтения", type: "table", x: -7.9, z: -4, w: 2.8, d: 1.15, h: 0.78, solid: false },
      { id: "library-table-core", x: -7.9, z: -4, w: 2.5, d: 0.75, h: 0.78 },
      ...[[-8.7, -4.75, 0], [-7.1, -4.75, 0], [-8.7, -3.25, Math.PI], [-7.1, -3.25, Math.PI]].map(([x, z, ry], i) => ({ id: "library-chair-" + (i + 1), title: "Стул", type: "chair", x, z, ry, w: 0.46, d: 0.5, h: 0.94 })),
      { id: "library-wing-w", title: "Кожаное кресло", type: "wing", x: -10.95, z: -7, ry: T4 - 0.25, w: 0.84, d: 0.86, h: 1.02 },
      { id: "library-wing-e", title: "Кожаное кресло", type: "wing", x: -9.45, z: -7.55, ry: -T4 + 0.5, w: 0.84, d: 0.86, h: 1.02 },
      { id: "library-lamp", title: "Столик с лампой", type: "lamp", x: -10.15, z: -6.35, w: 0.5, d: 0.5, h: 1.3 },
      { id: "library-sphere", title: "Армиллярная сфера", type: "sphere", x: -5.75, z: -7.55, w: 0.72, d: 0.72, h: 1.55, round: true },
      { id: "library-steps", title: "Стремянка", type: "steps", x: -10.7, z: -1, ry: Math.PI, w: 0.5, d: 0.72, h: 1.35 },
      { id: "library-lectern", title: "Пюпитр с фолиантом", type: "lectern", x: -5.55, z: -5, ry: -T4, w: 0.6, d: 0.5, h: 1.2 },
      { id: "library-chandelier", title: "Люстра", type: "chandelier", x: -7.9, z: -4, y: 2.05, w: 1.2, d: 1.2, h: 1.25, solid: false },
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
          for (const z of [-0.3, 0.3]) M2.lathe([[0.045, 0.05], [0.055, 0.1], [0.035, 0.16], [0.06, 0.36], [0.035, 0.56], [0.055, 0.65]], 12, x, 0, z);
        }
        M2.box(2.3, 0.05, 0.07, 0, 0.12, 0);
        for (const x of [-0.85, 0.85]) M2.at(x, 0.781, 0, 0, () => {
          M2.mat("gold").lathe([[0, 0], [0.09, 0], [0.085, 0.015], [0.018, 0.035], [0.013, 0.3], [0, 0.3]], 18);
          lampShade(M2, 0.27, 0.17, 0.1, 0.14);
        });
        M2.at(-0.05, 0.781, 0.18, 0.08, () => openBook(M2, 0.52, 0.36));
        M2.at(0.35, 0.781, -0.24, 0.5, () => {
          book2(M2, "book1", 0.27, 0.045, 0.2);
          M2.at(0.01, 0.045, 0, -0.3, () => book2(M2, "book3", 0.25, 0.035, 0.18));
          M2.at(0, 0.08, 0, 0.15, () => book2(M2, "book5", 0.22, 0.03, 0.16));
        });
        M2.at(-0.45, 0.781, -0.25, -0.35, () => openBook(M2, 0.36, 0.25));
        M2.mat("paper").at(1.05, 0.781, 0.28, 0.3, () => M2.box(0.21, 2e-3, 0.3));
        M2.mat("gold").tube([[1.1, 0.786, 0.2], [1.12, 0.787, 0.28], [1.14, 0.786, 0.36]], 4e-3, 5);
      },
      lectern(M2) {
        M2.mat("woodDark").lathe([[0, 0], [0.2, 0], [0.19, 0.03], [0.05, 0.08], [0.035, 0.3], [0.05, 0.55], [0.03, 0.85], [0.045, 1]], 16);
        M2.at(0, 1.02, 0, 0, () => M2.tilt(0, 0.42, () => {
          M2.box(0.6, 0.025, 0.44);
          M2.box(0.6, 0.03, 0.02, 0, 0.025, 0.21);
          M2.at(0, 0.026, -0.01, 0, () => openBook(M2, 0.52, 0.36));
        }));
      },
      // Кольца на постаменте; внутренняя часть вращается по нажатию.
      sphere(M2, it) {
        const cy = 1.13, R2 = 0.34, ring2 = (r, n2 = 36) => Array.from({ length: n2 }, (_, i) => {
          const a = i / n2 * 2 * Math.PI;
          return [Math.cos(a) * r, Math.sin(a) * r, 0];
        }), flat3 = (r, n2 = 36) => ring2(r, n2).map((p) => [p[0], 0, p[1]]);
        M2.mat("woodDark").lathe([[0, 0], [0.24, 0], [0.235, 0.03], [0.06, 0.09], [0.04, 0.3], [0.06, 0.45], [0.035, 0.6], [0.06, 0.72], [0, 0.73]], 18);
        M2.mat("gold").lathe([[0.02, 0.72], [0.012, 0.78], [0, 0.78]], 10);
        M2.at(0, cy, 0, 0, () => {
          M2.tube(flat3(R2 + 0.025), 0.011, 6, true);
          M2.tube(ring2(R2 + 5e-3), 8e-3, 6, true);
          for (const a of [0.5, 2.6, 4.7]) M2.tube([[Math.cos(a) * (R2 + 0.02), 0, Math.sin(a) * (R2 + 0.02)], [Math.cos(a) * 0.22, -0.26, Math.sin(a) * 0.22], [0, -0.36, 0]], 8e-3, 6);
        });
        part(M2, { id: "library-sphere", zone: "library", kind: "spin", pivot: [it.x, cy, it.z], axis: [Math.sin(0.41), Math.cos(0.41), 0], title: "Повернуть небесную сферу" }, () => M2.at(0, cy, 0, 0, () => M2.tilt(2, -0.41, () => {
          M2.mat("gold");
          for (const a of [0, 1.05, 2.09]) M2.at(0, 0, 0, a, () => M2.tube(ring2(R2 - 0.03), 5e-3, 5, true));
          M2.tube(flat3(R2 - 0.03), 7e-3, 5, true);
          for (const s2 of [-1, 1]) M2.at(0, s2 * 0.125, 0, 0, () => M2.tube(flat3(0.284), 5e-3, 5, true));
          M2.tilt(0, 0.41, () => M2.tube(flat3(R2 - 0.022), 0.012, 5, true));
          M2.tube([[0, -R2, 0], [0, 0, 0], [0, R2, 0]], 5e-3, 6);
          M2.mat("globe").ball(0.062, 18);
        })));
      },
      steps(M2) {
        M2.mat("wood");
        for (let i = 0; i < 4; i++) M2.box(0.46, 0.03, 0.17, 0, 0.24 + i * 0.24, 0.24 - i * 0.16);
        for (const s2 of [-1, 1]) {
          M2.tube([[s2 * 0.24, 0, 0.36], [s2 * 0.24, 0.5, 0.08], [s2 * 0.24, 1.32, -0.36]].map((p) => p), 0.018, 7);
          M2.tube([[s2 * 0.24, 0, -0.34], [s2 * 0.24, 0.6, -0.335], [s2 * 0.24, 1.32, -0.33]], 0.016, 7);
        }
        M2.tube([[-0.24, 1.32, -0.33], [0, 1.32, -0.33], [0.24, 1.32, -0.33]], 0.014, 7);
      },
      curtains(M2) {
        for (const [x, z, ry] of windowsOf4) M2.at(x, 0, z, ry, () => recolor(M2, { curtain: "clothC" }, () => curtains(M2, 1.3, 2.94, 0.19)));
      },
      chandelier(M2) {
        M2.at(0, 1.25, 0, 0, () => chandelier(M2, 0.55, 8, 0.6));
      }
    },
    lamps: [
      { id: "library-chandelier", pos: [-7.9, 2.72, -4], color: [1, 0.76, 0.48], power: 6, r: 0.44 },
      ...[-8.75, -7.05].map((x, i) => ({ id: "library-lamp-" + i, pos: [x, 1.14, -4], color: [1, 0.7, 0.4], power: 1.1, r: 0.06 })),
      { id: "library-reading", pos: [-10.15, 1.12, -6.35], color: [1, 0.7, 0.4], power: 1.3, r: 0.07 }
    ],
    views: [
      { id: "library", title: "Библиотека", at: [-4.9, -1.35], look: [-9.6, 1.15, -5.6], sees: "library-table" },
      { id: "library-window", title: "Чтение у окна", at: [-8, -5.9], look: [-11, 1, -7.2], sees: "library-wing-w" },
      { id: "library-sphere", title: "Армиллярная сфера", at: [-6.6, -6.3], look: [-5.5, 1.2, -7.8], sees: "library-sphere" }
    ],
    loci: [
      { id: "library-1", title: "Раскрытая книга на столе", at: [-7.9, 1.3, -3.85], view: "library" },
      { id: "library-2", title: "Стремянка у книжной стены", at: [-10.6, 1.75, -1.15], view: "library" },
      { id: "library-3", title: "Кожаное кресло у окна", at: [-10.8, 1.3, -6.95], view: "library-window" },
      { id: "library-4", title: "Армиллярная сфера", at: [-5.75, 1.78, -7.5], view: "library-sphere" }
    ]
  };
  function openBook(M2, w, d) {
    M2.mat("book1").box(w + 0.02, 6e-3, d + 0.02);
    M2.mat("paper");
    for (const s2 of [-1, 1]) M2.surface((a, t) => {
      const u = s2 > 0 ? a : 1 - a;
      return [s2 * u * w / 2, 8e-3 + 0.028 * Math.sin(Math.PI * Math.min(1, u * 1.05 + 0.04)) * (1 - 0.35 * u), d / 2 - t * d];
    }, 8, 2);
    M2.mat("soot");
    for (const s2 of [-1, 1]) for (let i = 0; i < 9; i++) M2.box(w * 0.34, 6e-4, 4e-3, s2 * w * 0.27, 0.0345 - Math.abs(0), -d * 0.38 + i * d * 0.09, "t", 1);
  }

  // src/rooms/dressing.js
  var T5 = Math.PI / 2;
  var UP2 = 3.6;
  var IV = "bedPaint";
  var windowsOf5 = [[-9.9, -8.925, 0], [-5.9, -8.925, 0], [-12.05, -2.6, T5], [-12.05, -6.4, T5]];
  function frame(M2, { w, h, d }, n2) {
    const t = 0.04, bw = (w - t * (n2 + 1)) / n2;
    M2.mat(IV).box(w - 0.04, 0.09, d - 0.05, 0, 0, -0.01, "lrf");
    M2.box(w, 0.03, d - 0.02, 0, 0.09, -0.01);
    M2.box(w, h - 0.24, 0.012, 0, 0.12, -d / 2 + 6e-3, "f");
    for (let i = 0; i <= n2; i++) M2.box(t, h - 0.24, d, -w / 2 + t / 2 + i * (bw + t), 0.12, 0, "lrf");
    M2.box(w, 0.03, d - 0.02, 0, h - 0.15, -0.01, "bf");
    M2.molding([[0, 0], [0.012, 0], [0.012, 0.03], [0.055, 0.08], [0.055, 0.12], [0, 0.12]], [[-w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2]], h - 0.12, false, 0.8);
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
      M2.surface((s2, t) => {
        const a = s2 * 2 * Math.PI, top2 = Math.min(1, (1 - t) / 0.12), k = t > 0.88 ? Math.sqrt(Math.max(0, top2)) : 1, e = 1 + 0.12 * (1 - t);
        return [x + Math.sin(a) * th / 2 * (0.6 + 0.4 * k) * (1 + 0.25 * Math.sin(t * 5 + f)), y - 0.05 - L * (1 - t), Math.cos(a) * W4 / 2 * k * e + 0.012 * Math.sin(t * 9 + f)];
      }, 10, 6, 0.9, L);
      x += th + 0.012 + r() * 0.02;
    }
  }
  function fold(M2, x, y, z, w, n2, seed) {
    const r = seeded(seed);
    for (let i = 0; i < n2; i++) soft(M2.mat("cloth" + "ABCDE"[Math.floor(r() * 5)]), w * (0.94 + 0.06 * r()), 0.045, 0.3, 0.018, x, y + i * 0.046, z);
  }
  function shoes(M2, x, y, z, m) {
    for (const s2 of [-1, 1]) M2.at(x + s2 * 0.052, y, z, 0, () => {
      M2.mat(m);
      M2.surface((a, t) => {
        const q = a * 2 * Math.PI, u = 0.036 * (1 - 0.35 * Math.abs(t - 0.35)), h = 0.03 + 0.045 * (t < 0.42 ? 1 : Math.max(0.25, 1 - (t - 0.42) * 1.7));
        return [Math.cos(q) * u * (t > 0.96 ? 0.4 : 1), h / 2 + Math.sin(q) * h / 2, -0.125 + t * 0.25];
      }, 7, 5);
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
      { id: "dressing-ward-1", title: "Платья", type: "gowns", x: -10.5, z: -0.42, ry: Math.PI, w: 2.9, d: 0.62, h: 2.75, seed: 21 },
      { id: "dressing-ward-2", title: "Костюмы", type: "suits", x: -7.55, z: -0.42, ry: Math.PI, w: 2.9, d: 0.62, h: 2.75, seed: 22 },
      { id: "dressing-shoes", title: "Обувь и шляпы", type: "shoewall", x: -3.92, z: -2.25, ry: -T5, w: 2.6, d: 0.42, h: 2.75 },
      { id: "dressing-linen", title: "Полки с бельём", type: "linenwall", x: -3.92, z: -4.68, ry: -T5, w: 2, d: 0.42, h: 2.75 },
      { id: "dressing-rug", type: "rug", x: -7.9, z: -4.3, w: 4.6, d: 3.1, h: 0.012, solid: false },
      { id: "dressing-island", title: "Комод-остров", type: "island", x: -7.7, z: -4.3, w: 1.9, d: 0.95, h: 0.92 },
      { id: "dressing-mirror", title: "Большое зеркало", type: "mirror", x: -11.93, z: -4.5, ry: T5, w: 1.3, d: 0.2, h: 2.3 },
      { id: "dressing-pouf", title: "Пуф", type: "pouf", x: -10.4, z: -4.5, w: 0.8, d: 0.8, h: 0.46, round: true },
      { id: "dressing-form", title: "Портновский манекен", type: "form", x: -10.95, z: -7.65, ry: 0.9, w: 0.5, d: 0.5, h: 1.6, round: true },
      { id: "dressing-settee", title: "Канапе", type: "settee", x: -7.9, z: -8.2, w: 1.7, d: 0.7, h: 0.73 },
      { id: "dressing-art", title: "Марина", type: "art", x: -7.9, z: -8.89, y: 1.25, w: 1.3, d: 0.07, h: 0.95 },
      { id: "dressing-chandelier", title: "Люстра", type: "chandelier", x: -7.7, z: -4.3, y: 2.05, w: 1, d: 1, h: 1.25, solid: false },
      { id: "dressing-curtains", type: "curtains", x: 0, z: 0, w: 8, d: 9, h: 2.98, solid: false }
    ],
    build: {
      gowns(M2, it) {
        const b = frame(M2, it, 3);
        b.forEach(([x, w], i) => {
          hang(M2, x, w, 2.3, 1.62, it.seed + i * 7);
          M2.mat(IV).box(w, 0.02, 0.56, x + w / 2, 2.38, -0.01, "tbf");
          shoes(M2, x + w * 0.3, 0.12, 0.08, "clothB");
          shoes(M2, x + w * 0.7, 0.12, 0.08, "clothE");
        });
      },
      suits(M2, it) {
        const b = frame(M2, it, 3);
        b.forEach(([x, w], i) => {
          if (i === 1) {
            for (let k = 0; k < 4; k++) front(M2, IV, x + w / 2, 0.14 + k * 0.22, it.d / 2 - 0.03, w - 0.02, 0.2, [-0.2, 0.2]);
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
        const b = frame(M2, it, 3), c = ["clothA", "clothB", "leather", "ebony", "clothC", "clothE"];
        b.forEach(([x, w], i) => {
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
        const b = frame(M2, it, 2);
        b.forEach(([x, w], i) => {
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
        for (const s2 of [0, Math.PI]) M2.at(0, 0, 0, s2, () => {
          for (const x of [-0.62, 0, 0.62]) for (let k = 0; k < 3; k++) front(M2, IV, x, 0.12 + k * 0.25, d / 2 - 0.01, 0.6, 0.23, [-0.13, 0.13]);
        });
        M2.at(-0.5, 0.92, 0.05, 0.1, () => {
          M2.mat("gold").box(0.44, 0.012, 0.28);
          for (const [x, z, m, h] of [[-0.14, 0, "crystal", 0.12], [-0.05, 0.06, "porcelain", 0.09], [0.04, -0.04, "crystal", 0.15], [0.14, 0.03, "cobalt", 0.1]]) {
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
        M2.mat("bedRose").lathe([[0, 0.05], [0.37, 0.05], [0.4, 0.09], [0.4, 0.36], [0.36, 0.43], [0.2, 0.46], [0, 0.45]], 28);
        M2.mat("gold").lathe([[0.36, 0], [0.38, 0.05]], 28);
        M2.ball(0.018, 9, 0, 0.455, 0);
      },
      form(M2) {
        M2.mat("woodDark");
        for (let i = 0; i < 3; i++) M2.at(0, 0, 0, i * 2.094, () => M2.tube([[0, 0.2, 0.02], [0, 0.1, 0.12], [0, 0.015, 0.24]], 0.014, 7));
        M2.cyl(0.016, 0.016, 0.75, 9, 0, 0.18, 0);
        M2.mat("clothC");
        M2.surface((s2, t) => {
          const a = s2 * 2 * Math.PI, w = [0.15, 0.175, 0.13, 0.115, 0.15, 0.17, 0.165, 0.075, 0.052], u = t * 8, i = Math.max(0, Math.min(7, Math.floor(u))), f = u - i, k = f * f * (3 - 2 * f), r = w[i] * (1 - k) + w[i + 1] * k;
          return [Math.cos(a) * r, 0.82 + t * 0.68, Math.sin(a) * -r * (0.68 + 0.1 * Math.sin(t * 9))];
        }, 26, 20);
        M2.mat("woodDark").lathe([[0.055, 1.5], [0.05, 1.515], [0.015, 1.54], [0.02, 1.57], [0, 1.6]], 14);
        M2.mat("bedRose").tube(Array.from({ length: 13 }, (_, i) => {
          const a = -0.4 + i / 12 * 3.9;
          return [Math.cos(a) * 0.17, 1.33 - 4e-3 * i, Math.sin(a) * 0.125];
        }), 0.012, 6);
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
      { id: "dressing-mirror", title: "Перед зеркалом", at: [-9.55, -5.35], look: [-12, UP2 + 1.25, -4.4], sees: "dressing-mirror" }
    ],
    loci: [
      { id: "dressing-1", title: "Комод с духами", at: [-7.7, UP2 + 1.45, -4.3], view: "dressing" },
      { id: "dressing-2", title: "Шкаф с костюмами", at: [-7.6, UP2 + 1.75, -0.95], view: "dressing" },
      { id: "dressing-3", title: "Портновский манекен", at: [-10.9, UP2 + 1.95, -7.5], view: "dressing" },
      { id: "dressing-4", title: "Большое зеркало", at: [-11.6, UP2 + 1.45, -4.5], view: "dressing-mirror" }
    ]
  };

  // src/rooms/study.js
  var T6 = Math.PI / 2;
  var UP3 = 3.6;
  var windowsOf6 = [[9.9, 8.925, Math.PI], [5.9, 8.925, Math.PI], [12.05, 1.9, -T6], [12.05, 7.1, -T6]];
  var PIECES = { k: 0.095, q: 0.088, b: 0.074, n: 0.068, r: 0.058, p: 0.05 };
  var study_default = {
    zone: "study",
    eye: 1.4,
    text: "Стол стоит лицом к двери, за спиной хозяина — старая карта. У южных окон чертят, печатают на машинке и смотрят в телескоп.",
    items: [
      { id: "study-case-1", title: "Книжный шкаф", type: "case", x: 6.75, z: 0.31, w: 2.7, d: 0.4, h: 2.9, seed: 31 },
      { id: "study-case-2", title: "Книжный шкаф", type: "case", x: 9.5, z: 0.31, w: 2.7, d: 0.4, h: 2.9, seed: 32 },
      { id: "study-rug", type: "rug", x: 8.3, z: 4.5, w: 4.4, d: 3.2, h: 0.012, solid: false },
      { id: "study-desk", title: "Письменный стол", type: "desk", x: 8.7, z: 4.5, ry: T6, w: 1.9, d: 0.95, h: 0.78 },
      { id: "study-seat", title: "Рабочее кресло", type: "seat", x: 9.75, z: 4.5, ry: -T6, w: 0.84, d: 0.86, h: 1.02 },
      ...[3.75, 5.25].map((z, i) => ({ id: "study-guest-" + i, title: "Стул посетителя", type: "chair", x: 7.55, z, ry: T6, w: 0.46, d: 0.5, h: 0.94 })),
      { id: "study-map", title: "Карта полушария", type: "map", x: 12.01, z: 4.5, y: 1.15, ry: -T6, w: 2, d: 0.07, h: 1.35 },
      { id: "study-sofa", title: "Кожаный диван", type: "sofa", x: 4.32, z: 2.3, ry: T6, w: 2.3, d: 0.95, h: 0.86 },
      { id: "study-lamp", title: "Лампа", type: "lamp", x: 4.12, z: 0.72, w: 0.5, d: 0.5, h: 1.3 },
      { id: "study-chess", title: "Шахматный столик", type: "chess", x: 10.75, z: 2, w: 0.62, d: 0.62, h: 0.72 },
      { id: "study-chess-n", title: "Стул", type: "chair", x: 10.75, z: 1.28, w: 0.46, d: 0.5, h: 0.94 },
      { id: "study-chess-s", title: "Стул", type: "chair", x: 10.75, z: 2.72, ry: Math.PI, w: 0.46, d: 0.5, h: 0.94 },
      { id: "study-draft", title: "Чертёжный стол", type: "draft", x: 9.9, z: 7.75, ry: Math.PI, w: 1.4, d: 0.8, h: 1.12 },
      { id: "study-typist", title: "Столик с машинкой", type: "typewriter", x: 7.9, z: 8.55, ry: Math.PI, w: 1, d: 0.55, h: 0.95 },
      { id: "study-typist-chair", title: "Стул", type: "chair", x: 7.9, z: 7.95, ry: 0, w: 0.46, d: 0.5, h: 0.94 },
      { id: "study-telescope", title: "Телескоп", type: "telescope", x: 5.75, z: 7.65, ry: 0.25, w: 0.8, d: 0.9, h: 1.65, round: true },
      { id: "study-chandelier", title: "Люстра", type: "chandelier", x: 8.3, z: 4.5, y: 2.05, w: 1, d: 1, h: 1.25, solid: false },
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
          book2(M2, "book3", 0.28, 0.05, 0.2);
          M2.at(0, 0.05, 0, -0.2, () => book2(M2, "book1", 0.26, 0.04, 0.19));
        });
        M2.at(0.36, 0.782, 0.2, -0.2, () => openBook(M2, 0.34, 0.24));
        M2.mat("ebony").lathe([[0, 0], [0.035, 0], [0.035, 0.035], [0.012, 0.045], [0, 0.04]], 14, -0.22, 0.782, -0.24);
        M2.mat("gold").tube([[-0.22, 0.82, -0.24], [-0.2, 0.9, -0.23], [-0.17, 0.99, -0.21]], 3e-3, 5);
      },
      map(M2, it) {
        M2.at(0, it.h / 2, -0.03, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, "globe", "woodDark"));
      },
      // Партия в середине игры.
      chess(M2) {
        M2.mat("woodDark").lathe([[0, 0], [0.22, 0], [0.2, 0.03], [0.05, 0.08], [0.035, 0.3], [0.06, 0.5], [0.04, 0.66]], 14);
        slab(M2, 0.62, 0.62, 0.72, 0.035);
        const c = 0.058, at = (f, r) => [(f - 3.5) * c, (r - 3.5) * c];
        for (const p of [0, 1]) {
          M2.mat(p ? "oak" : "ebony");
          for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) if ((f + r & 1) === p) M2.box(c, 1e-3, c, at(f, r)[0], 0.7205, at(f, r)[1], "t", 1);
        }
        const put = (m, t, f, r) => {
          const h = PIECES[t], k = t === "p" ? 0.013 : 0.017, [x, z] = at(f, r);
          M2.mat(m).lathe([[0, 0], [k, 0], [k * 0.95, h * 0.12], [k * 0.45, h * 0.3], [k * 0.4, h * 0.62], [k * (t === "r" ? 0.8 : 0.62), h * 0.7], [k * (t === "q" ? 0.85 : 0.6), h * 0.88], [k * 0.2, h], [0, h]], 8, x, 0.7215, z);
          if (t === "k") M2.box(4e-3, 0.018, 4e-3, x, 0.72 + h, z, "lrkf", 1);
        };
        for (const [t, f, r] of [["r", 0, 0], ["b", 2, 0], ["q", 3, 0], ["r", 5, 0], ["k", 6, 0], ["p", 0, 1], ["p", 1, 1], ["n", 2, 2], ["p", 3, 3], ["p", 4, 3], ["n", 5, 2], ["p", 5, 1], ["p", 6, 1], ["p", 7, 1]]) put("bedSheet", t, f, r);
        for (const [t, f, r] of [["r", 0, 7], ["b", 1, 6], ["q", 3, 7], ["k", 6, 7], ["r", 5, 7], ["p", 0, 6], ["p", 1, 5], ["p", 4, 5], ["n", 5, 5], ["p", 3, 4], ["p", 5, 6], ["p", 6, 6], ["p", 7, 6], ["b", 4, 6]]) put("ebony", t, f, r);
      },
      draft(M2) {
        M2.mat("oak");
        for (const s2 of [-1, 1]) {
          M2.box(0.05, 0.05, 0.7, s2 * 0.6, 0, 0);
          M2.box(0.05, 0.86, 0.05, s2 * 0.6, 0.05, 0);
        }
        M2.box(1.2, 0.05, 0.03, 0, 0.3, 0);
        M2.at(0, 0.9, 0, 0, () => M2.tilt(0, 0.42, () => {
          M2.box(1.4, 0.03, 0.82);
          M2.mat("paper").box(1, 2e-3, 0.64, 0.02, 0.03, -0.02, "t");
          M2.mat("clothA");
          const L = (a, b, c, d) => M2.box(Math.max(3e-3, c - a), 8e-4, Math.max(3e-3, d - b), (a + c) / 2, 0.0325, (b + d) / 2, "t", 1);
          for (const [a, b, c, d] of [[-0.36, 0.1, 0.36, 0.1], [-0.36, -0.12, 0.36, -0.12], [-0.36, -0.12, -0.36, 0.1], [0.36, -0.12, 0.36, 0.1], [-0.11, -0.12, -0.11, 0.1], [0.11, -0.12, 0.11, 0.1], [-0.4, -0.12, 0.4, -0.12], [-0.12, 0.13, 0.12, 0.13]]) L(a, b, c, d);
          for (const s2 of [-1, 1]) for (let i = 0; i < 6; i++) M2.at(s2 * (0.4 - (i + 0.5) * 0.4 / 6), 0, -0.12 - (i + 0.5) * 0.1 / 6, s2 * 0.245, () => M2.box(0.07, 8e-4, 3e-3, 0, 0.0325, 0, "t", 1));
          M2.mat("wood").box(1.05, 6e-3, 0.05, 0, 0.033, 0.24);
          M2.box(0.05, 7e-3, 0.5, -0.5, 0.034, 0.02);
          M2.mat("oak").box(1.3, 0.025, 0.02, 0, 0.03, 0.4);
        }));
      },
      typewriter(M2) {
        M2.mat("oak");
        slab(M2, 1, 0.55, 0.7, 0.03);
        for (const x of [-0.44, 0.44]) for (const z of [-0.2, 0.2]) M2.lathe([[0.012, 0], [0.018, 0.04], [0.025, 0.67]], 8, x, 0, z);
        M2.box(0.9, 0.08, 0.46, 0, 0.59, 0, "lrkf");
        M2.at(0, 0.7, 0, 0, () => {
          soft(M2.mat("ebony"), 0.32, 0.05, 0.32, 0.015, 0, 0, 0);
          soft(M2, 0.3, 0.1, 0.17, 0.02, 0, 0.04, -0.07);
          for (let r = 0; r < 4; r++) for (let i = 0; i < 10; i++) {
            const x = -0.126 + i * 0.027 + r * 4e-3, z = 0.135 - r * 0.032, y = 0.052 + r * 0.013;
            M2.mat("gold").cyl(95e-4, 95e-4, 4e-3, 8, x, y, z);
            M2.mat("paper").lathe([[8e-3, 45e-4], [0, 5e-3]], 8, x, y, z);
          }
          M2.mat("gold").box(0.13, 8e-3, 0.016, 0, 0.05, 0.158);
          M2.mat("ebony").tube([[-0.19, 0.165, -0.08], [0, 0.165, -0.08], [0.19, 0.165, -0.08]], 0.022, 12);
          for (const s2 of [-1, 1]) M2.ball(0.024, 10, s2 * 0.2, 0.165, -0.08);
          M2.mat("gold").tube([[-0.18, 0.18, -0.06], [-0.22, 0.2, -0.02], [-0.23, 0.2, 0.03]], 4e-3, 5);
          M2.mat("paper").surface((s2, t) => [(s2 - 0.5) * 0.21, 0.17 + t * 0.2, -0.1 - 0.05 * t * t], 2, 5);
          M2.surface((s2, t) => [(0.5 - s2) * 0.21, 0.17 + t * 0.2, -0.101 - 0.05 * t * t], 2, 5);
        });
        M2.at(0.36, 0.7, 0.02, 0.1, () => {
          M2.mat("paper").box(0.21, 0.035, 0.29);
        });
      },
      telescope(M2) {
        M2.mat("woodDark");
        for (let i = 0; i < 3; i++) M2.at(0, 0, 0, i * 2.094 + 0.5, () => M2.tube([[0, 1.12, 0.03], [0, 0.6, 0.19], [0, 0, 0.38]], [0.017, 0.016, 0.012], 7));
        M2.mat("gold").lathe([[0, 1.1], [0.05, 1.1], [0.05, 1.15], [0.02, 1.17], [0.02, 1.24], [0, 1.24]], 14);
        M2.at(0, 1.28, 0, 0, () => M2.tilt(0, T6 - 0.42, () => {
          M2.mat("woodDark").lathe([[0.046, -0.32], [0.046, 0.22]], 18);
          M2.mat("gold").lathe([[0, -0.52], [0.018, -0.52], [0.018, -0.46], [0.028, -0.46], [0.028, -0.33], [0.049, -0.33], [0.049, -0.29]], 16);
          M2.lathe([[0.049, 0.18], [0.05, 0.24], [0.055, 0.24], [0.055, 0.42], [0.048, 0.42]], 18);
          M2.mat("glass").lathe([[0.048, 0.4], [0, 0.405]], 16);
        }));
      },
      chandelier(M2) {
        M2.at(0, 1.25, 0, 0, () => chandelier(M2, 0.45, 6, 0.6));
      },
      curtains(M2) {
        for (const [x, z, ry] of windowsOf6) M2.at(x, 0, z, ry, () => recolor(M2, { curtain: "clothD" }, () => curtains(M2, 1.3, 2.94, 0.19)));
      },
      panels(M2) {
        const o = { mat: "wood", cap: "woodDark" };
        M2.at(12.05, 0, 0, -T6, () => dado(M2, 0.15, 8.9, [1.9, 7.1], o));
        M2.at(0, 0, 8.925, Math.PI, () => dado(M2, -12, -3.75, [-9.9, -5.9], o));
        M2.at(3.7, 0, 0, T6, () => {
          dado(M2, -8.9, -5.15, [], o);
          dado(M2, -3.85, -0.15, [], o);
        });
      }
    },
    lamps: [
      { id: "study-chandelier", pos: [8.3, UP3 + 2.72, 4.5], color: [1, 0.76, 0.48], power: 5, r: 0.38 },
      { id: "study-desk-lamp", pos: [8.5, UP3 + 1.16, 5.12], color: [1, 0.7, 0.4], power: 1.2, r: 0.06 },
      { id: "study-side-lamp", pos: [4.12, UP3 + 1.12, 0.72], color: [1, 0.7, 0.4], power: 1.2, r: 0.07 }
    ],
    views: [
      { id: "study", title: "Кабинет", at: [4.6, 4.45], look: [10.2, UP3 + 1.15, 4.7], sees: "study-desk" },
      { id: "study-window", title: "Южные окна", at: [6.9, 6.35], look: [8.5, UP3 + 1, 8.9], sees: "study-typist" },
      { id: "study-chess", title: "Партия у окна", at: [9, 2.5], look: [11.3, UP3 + 0.75, 1.9], sees: "study-chess" }
    ],
    loci: [
      { id: "study-1", title: "Письменный стол", at: [8.7, UP3 + 1.45, 4.5], view: "study" },
      { id: "study-2", title: "Карта полушария", at: [11.8, UP3 + 1.75, 4.5], view: "study" },
      { id: "study-3", title: "Кожаный диван", at: [4.4, UP3 + 1.25, 2.3], view: "study-chess" },
      { id: "study-4", title: "Шахматная партия", at: [10.75, UP3 + 1.15, 2], view: "study-chess" },
      { id: "study-5", title: "Пишущая машинка", at: [7.9, UP3 + 1.4, 8.5], view: "study-window" }
    ]
  };

  // src/rooms/kitchen.js
  var T7 = Math.PI / 2;
  var CH = 0.92;
  var flat2 = "lrtkf";
  var BT = [8.95, -3.1];
  var stools = [0.5, 2.07, 3.64, 5.21].map((a, i) => ({ id: "kitchen-chair-" + (i + 1), title: "Стул", type: "chair", x: BT[0] - Math.sin(a) * 0.8, z: BT[1] - Math.cos(a) * 0.8, ry: a, w: 0.44, d: 0.46, h: 0.9 }));
  function front2(M2, mat, x0, y0, x1, y1, z, pull, hy = null) {
    const g = 2e-3, w = x1 - x0 - 2 * g, h = y1 - y0 - 2 * g, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, f = Math.min(0.055, h * 0.22);
    M2.mat(mat).box(w, h, 0.02, cx, y0 + g, z + 0.01, "lrtbf");
    panelFrame(M2, x0 + f, y0 + f, x1 - f, y1 - f, z + 0.02, 0.022, 9e-3);
    if (!pull) return;
    M2.mat("gold");
    if (pull === "c") M2.tube([[cx - 0.055, cy, z + 0.02], [cx - 0.05, cy, z + 0.045], [cx + 0.05, cy, z + 0.045], [cx + 0.055, cy, z + 0.02]], 5e-3, 4);
    else {
      const y = hy ?? cy;
      M2.at(pull === "l" ? x0 + 0.035 : x1 - 0.035, y, z + 0.02, 0, () => M2.tilt(0, T7, () => M2.lathe([[5e-3, 0], [6e-3, 0.012], [0.015, 0.018], [0, 0.03]], 7)));
    }
  }
  function grip(M2, a, b, z0, z1, r, seg = 6) {
    M2.tube([[...a, z1], [...b, z1]], r, seg);
    for (const p of [a, b]) M2.tube([[...p, z0], [...p, z1]], r * 0.8, seg - 1);
  }
  function base(M2, mat, x0, d, cols, h = CH - 0.04) {
    let x = x0;
    const w = cols.reduce((s2, c) => s2 + c[0], 0), cx = x0 + w / 2, fz = d / 2 - 0.03;
    M2.mat("iron").box(w - 0.02, 0.1, d - 0.12, cx, 0, -0.03, "lrf");
    M2.mat(mat).box(w, h - 0.1, d - 0.03, cx, 0.1, -0.015, "lrbkf");
    for (const [cw, kind] of cols) {
      const a = x + 4e-3, b = x + cw - 4e-3, y0 = 0.105, y1 = h - 8e-3;
      if (kind === "drawers") {
        const q = [y0, 0.4, 0.66, y1];
        for (let i = 0; i < 3; i++) front2(M2, mat, a, q[i], b, q[i + 1], fz, "c");
      } else {
        const top2 = kind === "mix" ? 0.68 : y1;
        if (kind === "mix") front2(M2, mat, a, 0.68, b, y1, fz, "c");
        if (cw > 0.62) {
          const m = (a + b) / 2;
          front2(M2, mat, a, y0, m, top2, fz, "r", top2 - 0.12);
          front2(M2, mat, m, y0, b, top2, fz, "l", top2 - 0.12);
        } else front2(M2, mat, a, y0, b, top2, fz, x - x0 < w / 2 ? "r" : "l", top2 - 0.12);
      }
      x += cw;
    }
  }
  function top(M2, w, d, y = CH, mat = "marble", x = 0, z = 0) {
    M2.mat(mat);
    slab(M2, w, d, y, 0.04, x, z);
  }
  function jar(M2, x, y, z, h, r, fill) {
    M2.mat(fill).lathe([[r * 0.9, 4e-3], [r * 0.9, h * 0.62], [0, h * 0.62]], 7, x, y, z);
    M2.mat("wineglass").lathe([[r, 0], [r, h * 0.8], [r * 0.8, h * 0.88]], 8, x, y, z);
    M2.mat("oak").lathe([[r * 0.82, h * 0.86], [r * 0.82, h], [0, h]], 8, x, y, z);
  }
  function cup(M2, x, y, z, r, h, seg = 8) {
    M2.mat("porcelain").lathe([[r * 0.65, 0], [r * 0.92, h * 0.35], [r, h], [0, h * 0.6]], seg, x, y, z);
  }
  function pot(M2, x, y, z, r, h, mat = "copper") {
    M2.at(x, y, z, 0, () => {
      M2.mat(mat).lathe([[r * 0.96, 0], [r, 0.012], [r, h], [r * 1.05, h + 6e-3], [0, h + 0.034]], 13);
      M2.mat("gold").lathe([[8e-3, h + 0.034], [0.018, h + 0.056], [0, h + 0.066]], 7);
      for (const s2 of [-1, 1]) M2.tube([[s2 * r * 0.98, h * 0.72, -0.035], [s2 * (r + 0.035), h * 0.76, -0.03], [s2 * (r + 0.035), h * 0.76, 0.03], [s2 * r * 0.98, h * 0.72, 0.035]], 6e-3, 5);
    });
  }
  function hungPan(M2, x, y, z, r) {
    M2.at(x, y, z, 0, () => {
      M2.mat("iron").tube([[0, 0, 0.012], [0, -0.09, 0.016], [0, -0.2, 0.03]], [7e-3, 8e-3, 0.01], 6);
      M2.at(0, -0.2 - r, 8e-3, 0, () => M2.tilt(0, T7, () => M2.mat("copper").lathe([[r * 0.98, 0.03], [r, 0.045], [r * 0.86, 6e-3], [0, 6e-3]], 20)));
    });
  }
  function herbPot(M2, x, y, z, seed, k = 1) {
    M2.at(x, y, z, 0, () => {
      M2.mat("terracotta").lathe([[0.045, 0], [0.06, 0.085], [0.068, 0.087], [0.068, 0.11], [0, 0.1]], 11);
      crown(M2, "herb", [0, 0.17, 0], [0.075, 0.08, 0.075], 20, 0.09, seed);
    }, k);
  }
  function basket(M2, w, h, d, x, y, z) {
    M2.mat("wicker").box(w, h, d, x, y, z, "lrkf");
    M2.box(w - 0.05, 4e-3, d - 0.05, x, y + h - 0.05, z, "t");
    M2.tube([[x - w / 2, y + h, z - d / 2], [x + w / 2, y + h, z - d / 2], [x + w / 2, y + h, z + d / 2], [x - w / 2, y + h, z + d / 2]], 0.014, 5, true);
  }
  function pendant(M2, drop, r) {
    M2.mat("gold").cyl(0.055, 0.045, 0.025, 16, 0, -0.025, 0);
    M2.cyl(7e-3, 7e-3, drop - 0.12, 6, 0, -drop + 0.1, 0, false);
    M2.lathe([[0.05, 0], [0.055, 0.04], [0.02, 0.1], [0, 0.11]], 14, 0, -drop, 0);
    M2.mat("shade").lathe([[r * 0.35, -r * 1.36], [r * 0.7, -r * 1.24], [r * 0.93, -r * 1], [r, -r * 0.72], [r * 0.93, -r * 0.42], [r * 0.7, -r * 0.16], [0.055, 0.012]], 18, 0, -drop, 0);
    M2.mat("bulb").ball(0.032, 6, 0, -drop - r * 0.7, 0);
  }
  var kitchen_default = {
    zone: "kitchen",
    text: "Плита под белёной вытяжкой, мойка между восточными окнами и остров образуют рабочий треугольник. Дверь у южной стены ведёт прямо в столовую, западная — в садовую галерею.",
    items: [
      { id: "kitchen-range", title: "Плита", type: "range", x: 7.9, z: -8.575, w: 1.1, d: 0.7, h: 0.94 },
      { id: "kitchen-base-l", title: "Рабочий стол слева от плиты", type: "baseL", x: 7.015, z: -8.6, w: 0.65, d: 0.65, h: CH },
      { id: "kitchen-base-r", title: "Рабочий стол справа от плиты", type: "baseR", x: 8.785, z: -8.6, w: 0.65, d: 0.65, h: CH },
      { id: "kitchen-splash", title: "Фартук", type: "splash", x: 7.9, z: -8.925, y: 0.9, w: 2.42, d: 0.02, h: 0.92, solid: false },
      { id: "kitchen-hood", title: "Вытяжка", type: "hood", x: 7.9, z: -8.625, y: 1.72, w: 1.36, d: 0.6, h: 1.58 },
      { id: "kitchen-shelf-l", type: "spiceshelf", x: 6.97, z: -8.835, y: 1.42, w: 0.5, d: 0.18, h: 0.5, solid: false },
      { id: "kitchen-shelf-r", type: "panrail", x: 8.86, z: -8.87, y: 1.12, w: 0.5, d: 0.1, h: 0.75, solid: false },
      { id: "kitchen-fridge", title: "Холодильный шкаф", type: "fridge", x: 11.36, z: -8.565, w: 1.34, d: 0.72, h: 2.3 },
      { id: "kitchen-sink", title: "Мойка", type: "sink", x: 11.725, z: -4.5, ry: -T7, w: 2.24, d: 0.65, h: CH },
      { id: "kitchen-sink-splash", type: "sinksplash", x: 12.05, z: -4.5, y: 0.9, ry: -T7, w: 2.24, d: 0.02, h: 0.62, solid: false },
      { id: "kitchen-rack", title: "Полка для посуды", type: "platerack", x: 11.93, z: -4.5, y: 1.56, ry: -T7, w: 2, d: 0.24, h: 0.66 },
      { id: "kitchen-island", title: "Остров", type: "island", x: 7.9, z: -6.1, w: 3, d: 1.15, h: CH },
      { id: "kitchen-island-things", type: "islandthings", x: 7.9, z: -6.1, y: CH, w: 2.8, d: 0.9, h: 0.45, solid: false },
      { id: "kitchen-table", title: "Дубовый столик", type: "table", x: BT[0], z: BT[1], w: 1.4, d: 1.4, h: 0.76, round: true, solid: false },
      { id: "kitchen-table-core", x: BT[0], z: BT[1], w: 0.6, d: 0.6, h: 0.76, round: true },
      ...stools,
      { id: "kitchen-pantry", title: "Кладовой шкаф", type: "tallL", x: 7.38, z: -0.42, ry: Math.PI, w: 1.14, d: 0.64, h: 2.5 },
      { id: "kitchen-coffee", title: "Стойка для кофе", type: "coffee", x: 9.4, z: -0.42, ry: Math.PI, w: 2.88, d: 0.64, h: CH },
      { id: "kitchen-uppers", title: "Стеклянные шкафчики", type: "uppers", x: 9.4, z: -0.28, y: 1.5, ry: Math.PI, w: 2.88, d: 0.36, h: 1 },
      { id: "kitchen-ovens", title: "Духовые шкафы", type: "tallR", x: 11.42, z: -0.42, ry: Math.PI, w: 1.14, d: 0.64, h: 2.5 },
      { id: "kitchen-dresser", title: "Полки с припасами", type: "dresser", x: 3.93, z: -2.75, ry: T7, w: 2.5, d: 0.44, h: 2.3 },
      { id: "kitchen-wine", title: "Винная стойка", type: "wine", x: 4.42, z: -8.72, w: 1, d: 0.36, h: 1 },
      { id: "kitchen-herbs-w", title: "Травы на подоконнике", type: "herbs", x: 5.9, z: -9.05, y: 0.65, w: 1.2, d: 0.2, h: 0.32, solid: false },
      { id: "kitchen-herbs-e", type: "herbs", x: 9.9, z: -9.05, y: 0.65, w: 1.2, d: 0.2, h: 0.32, solid: false },
      { id: "kitchen-radiator-w", type: "radiator", x: 5.9, z: -8.83, w: 1.1, d: 0.16, h: 0.52 },
      { id: "kitchen-radiator-e", type: "radiator", x: 9.9, z: -8.83, w: 1.1, d: 0.16, h: 0.52 },
      ...[[5.9, -8.925, 0], [9.9, -8.925, 0], [12.05, -2.6, -T7], [12.05, -6.4, -T7]].map(([x, z, ry], i) => ({ id: "kitchen-blind-" + (i + 1), type: "blind", x, z, ry, y: 2.32, w: 1.44, d: 0.1, h: 0.6, solid: false })),
      ...[6.9, 7.9, 8.9].map((x, i) => ({ id: "kitchen-pendant-" + (i + 1), title: "Подвес", type: "pendant", x, z: -6.1, y: 1.95, w: 0.32, d: 0.32, h: 1.35, solid: false })),
      { id: "kitchen-pendant-table", title: "Лампа над столиком", type: "pendantBig", x: BT[0], z: BT[1], y: 1.75, w: 0.5, d: 0.5, h: 1.55, solid: false }
    ],
    build: {
      baseL(M2, it) {
        base(M2, "cabinet", -it.w / 2, it.d, [[it.w, "drawers"]]);
        top(M2, it.w, it.d);
        M2.at(-0.05, CH, -0.12, 0, () => {
          M2.mat("porcelain").lathe([[0, 0], [0.055, 0], [0.065, 0.02], [0.06, 0.15], [0.066, 0.16], [0.056, 0.15], [0.052, 0.05]], 14);
          M2.mat("oak");
          for (const [a, l] of [[0.2, 0.3], [2.3, 0.28], [4.2, 0.32]]) M2.at(Math.cos(a) * 0.02, 0.03, Math.sin(a) * 0.02, a, () => M2.tilt(2, -0.14, () => {
            M2.cyl(6e-3, 6e-3, l - 0.06, 5, 0, 0, 0, false);
            M2.lathe([[0, 0], [0.02, 0.02], [0.022, 0.045], [0, 0.07]], 6, 0, l - 0.07, 0);
          }));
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
        M2.mat("porcelain").lathe([[0, 0], [0.05, 0], [0.1, 0.06], [0.115, 0.1], [0.09, 0.06], [0, 0.02]], 16, -0.14, CH, 0.02);
        for (let i = 0; i < 4; i++) M2.mat("paper").ball(0.026, 7, -0.14 + 0.045 * Math.cos(i * 1.6), CH + 0.065, 0.02 + 0.045 * Math.sin(i * 1.6), 1.2);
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
          M2.tube([[x - q / 2 + 0.05, 0.63, fz + 0.03], [x - q / 2 + 0.05, 0.63, fz + 0.075], [x + q / 2 - 0.05, 0.63, fz + 0.075], [x + q / 2 - 0.05, 0.63, fz + 0.03]], 0.01, 8);
        }
        M2.mat("enamelDark").box(w - 0.04, 0.07, 0.02, 0, 0.135, fz + 0.01, "lrtbf");
        M2.mat("gold").box(w - 0.02, 0.012, 0.012, 0, 0.71, fz + 6e-3, "lrtbf");
        for (let i = 0; i < 6; i++) M2.at(-0.42 + i * 0.168, 0.8, fz, 0, () => M2.tilt(0, T7, () => {
          M2.mat("gold").lathe([[0.033, 0], [0, 7e-3]], 12);
          M2.mat("ebony").lathe([[0.022, 4e-3], [0.019, 0.036], [0, 0.038]], 9);
        }));
        M2.mat("gold");
        grip(M2, [-w / 2 + 0.03, 0.85], [w / 2 - 0.03, 0.85], fz, d / 2 - 0.012, 9e-3);
        for (const x of [-0.36, 0, 0.36]) for (const z of [-0.17, 0.13]) {
          M2.mat("iron").lathe([[0.05, 0], [0.05, 0.01], [0, 0.016]], 12, x, 0.914, z);
          for (const s2 of [-1, 1]) {
            M2.box(0.31, 0.02, 0.01, x, 0.928, z + s2 * 0.135, "tf", 1);
            M2.box(0.01, 0.02, 0.27, x + s2 * 0.15, 0.928, z, "lrt", 1);
            M2.box(0.1, 0.012, 0.01, x + s2 * 0.1, 0.936, z, "tf", 1);
            M2.box(0.01, 0.012, 0.09, x, 0.936, z + s2 * 0.09, "lrt", 1);
          }
        }
        pot(M2, -0.36, 0.948, -0.15, 0.115, 0.15);
        pot(M2, 0.36, 0.948, 0.1, 0.1, 0.09, "enamel");
      },
      // Вытяжка: белёный колпак своим объёмом до потолка; снизу открытая полость с фильтром и светом.
      hood(M2, it) {
        const w = it.w, d = it.d, H2 = it.h, zb = -d / 2, h0 = 0.2;
        M2.mat("plaster");
        const lvl = Array.from({ length: 9 }, (_, i) => {
          const t = i / 8, k = (1 - t) ** 2.2;
          return [h0 + (0.86 - h0) * t, 0.4 + (w / 2 - 0.05 - 0.4) * k, zb + 0.34 + (d - 0.05 - 0.34) * k];
        });
        lvl.push([H2, 0.4, zb + 0.34]);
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
        M2.molding([[0, 0], [0.02, 0], [0.05, 0.05], [0.05, 0.07], [0, 0.07]], [[-0.4, zb], [-0.4, zb + 0.34], [0.4, zb + 0.34], [0.4, zb]], 0.86);
        M2.mat("steel").box(w - 0.1, 0.01, d - 0.06, 0, 0.1, -0.02, "b");
        M2.mat("iron");
        for (let i = 0; i < 9; i++) M2.box(0.9, 6e-3, 0.012, 0, 0.094, -0.2 + i * 0.045, "lrbkf", 1);
        M2.mat("bulb");
        for (const s2 of [-1, 1]) M2.lathe([[0, 0], [0.04, 4e-3], [0.04, 0.012]], 14, s2 * 0.54, 0.088, 0.02);
      },
      spiceshelf(M2, it) {
        M2.mat("oak");
        for (const y of [0.02, 0.26]) M2.box(it.w, 0.022, it.d, 0, y, 0);
        for (const s2 of [-1, 1]) M2.mat("gold").tube([[s2 * 0.2, 0.02, 0.05], [s2 * 0.2, -0.09, -0.085]], 5e-3, 5);
        const f = ["spice", "grain", "lemon", "bark", "grain", "spice", "herbDry", "grain"];
        for (let i = 0; i < 8; i++) jar(M2, -0.18 + i % 4 * 0.12, i < 4 ? 0.042 : 0.282, 0, 0.13 + 0.02 * (i * 5 % 3), 0.042, f[i] === "herbDry" ? "wicker" : f[i]);
      },
      panrail(M2) {
        M2.mat("gold").tube([[-0.24, 0.7, 0.03], [0, 0.7, 0.03], [0.24, 0.7, 0.03]], 8e-3, 7);
        for (const s2 of [-1, 1]) M2.tube([[s2 * 0.22, 0.7, -0.05], [s2 * 0.22, 0.7, 0.03]], 7e-3, 6);
        for (const [x, r] of [[-0.14, 0.088], [0.1, 0.115]]) hungPan(M2, x, 0.69, 0, r);
      },
      fridge(M2, it) {
        const w = it.w, d = it.d, h = it.h, fz = d / 2 - 0.05;
        M2.mat("iron").box(w - 0.04, 0.09, d - 0.1, 0, 0, -0.03, "lrf");
        M2.mat("cabinet").box(w, h - 0.18, d - 0.06, 0, 0.09, -0.03, "lrkf");
        M2.molding([[0, 0], [0.015, 0], [0.05, 0.05], [0.05, 0.07], [0, 0.09]], [[-w / 2, -d / 2], [-w / 2, fz], [w / 2, fz], [w / 2, -d / 2]], h - 0.09, false, 0.5);
        M2.box(w, 2e-3, d - 0.05, 0, h - 2e-3, -0.025, "t");
        const L = -w / 2 + 0.02, R2 = L + 0.92;
        M2.mat("enamel");
        for (const [x0, y0, x1, y1] of [[L, 0.12, R2, 0.72], [L, 0.74, (L + R2) / 2 - 4e-3, 2.18], [(L + R2) / 2 + 4e-3, 0.74, R2, 2.18]]) M2.mat("enamel").rbox(x1 - x0, y1 - y0, 0.05, 0.016, (x0 + x1) / 2, y0, fz + 0.022, 0, 1);
        M2.mat("gold");
        const m = (L + R2) / 2;
        for (const s2 of [-1, 1]) grip(M2, [m + s2 * 0.05, 1.2], [m + s2 * 0.05, 1.66], fz + 0.045, fz + 0.08, 0.01);
        grip(M2, [m - 0.22, 0.62], [m + 0.22, 0.62], fz + 0.045, fz + 0.08, 0.01);
        for (const [x, y] of [[L + 0.03, 0.9], [L + 0.03, 2.02], [R2 - 0.03, 0.9], [R2 - 0.03, 2.02]]) M2.cyl(8e-3, 8e-3, 0.1, 7, x - Math.sign(x - m) * -0.03, y - 0.05, fz + 0.03);
        M2.rbox(0.16, 0.04, 8e-3, 3e-3, m, 2.09, fz + 0.047, 0, 1);
        front2(M2, "cabinet", R2 + 0.02, 0.12, w / 2 - 0.01, 1.16, fz, "l", 1);
        front2(M2, "cabinet", R2 + 0.02, 1.17, w / 2 - 0.01, 2.18, fz, "l", 1.33);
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
        M2.mat("gold").lathe([[0.042, 0], [0.042, 4e-3], [0.03, 2e-3], [0, 2e-3]], 18, 0, yb, (z0 + z1) / 2);
        const fz = -d / 2 + 0.07;
        for (const s2 of [-1, 1]) {
          M2.lathe([[0.026, 0], [0.026, 8e-3], [0.013, 0.014], [0.013, 0.1], [0.018, 0.105], [0.018, 0.12], [0, 0.125]], 12, s2 * 0.1, CH, fz);
          M2.tube([[s2 * 0.1, CH + 0.135, fz - 0.035], [s2 * 0.1, CH + 0.135, fz], [s2 * 0.1, CH + 0.135, fz + 0.035]], 7e-3, 6);
          M2.mat("porcelain").ball(0.011, 8, s2 * 0.1, CH + 0.135, fz + 0.04);
          M2.mat("gold");
        }
        M2.tube([[-0.1, CH + 0.08, fz], [0, CH + 0.08, fz], [0.1, CH + 0.08, fz]], 0.011, 8);
        M2.tube(Array.from({ length: 13 }, (_, i) => {
          const t = i / 12;
          if (t < 0.4) return [0, CH + 0.08 + 0.2 * t / 0.4, fz];
          const a = (t - 0.4) / 0.6 * Math.PI * 1.05;
          return [0, CH + 0.28 + 0.095 * Math.sin(a), fz + 0.095 * (1 - Math.cos(a))];
        }), 0.011, 9);
        M2.at(-0.75, CH, -0.05, 0, () => {
          M2.mat("butcher").rbox(0.4, 0.025, 0.3, 8e-3, 0, 0, 0, 0, 1);
          for (const [x2, z, r] of [[-0.08, 0, 0.042], [0.02, 0.04, 0.045], [0.07, -0.05, 0.04]]) M2.mat("tomato").ball(r, 9, x2, 0.025 + r * 0.85, z, 0.86);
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
        M2.molding([[0, 0], [0.03, 0.04], [0.03, 0.055], [0, 0.055]], [[-w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2]], 0.6, false, 0.5);
        M2.box(w, 2e-3, d, 0, 0.652, 0, "t");
        for (let i = 0; i < 9; i++) {
          const x = -0.29 + i * 0.073;
          M2.mat("oak").cyl(5e-3, 5e-3, 0.275, 5, x - 0.036, 0.025, 0.08, false);
          M2.at(x, 0.15, -0.01, 0, () => M2.tilt(2, -T7 + 0.12, () => M2.mat(i % 4 === 2 ? "cobalt" : "porcelain").lathe([[0.07, 0], [0.12, 0.016], [0, 8e-3]], 12)));
        }
        for (const s2 of [-1, 1]) for (let i = 0; i < 3; i++) {
          const x = s2 * 0.68 + (i - 1) * 0.17;
          cup(M2, x, 0.025, 0.02, 0.04, 0.08);
          M2.tube([[x + 0.034, 0.065, 0.02], [x + 0.062, 0.06, 0.02], [x + 0.058, 0.03, 0.02], [x + 0.032, 0.026, 0.02]], 5e-3, 4);
        }
        for (let i = 0; i < 3; i++) M2.mat("porcelain").lathe([[0.045, 0], [0.1, 0.06], [0.09, 0.055], [0, 0.02]], 14, -0.68, 0.325 + i * 0.026, 0);
        jug(M2, 0.6, 0.325, 0, 0.21, "cobalt");
        jug(M2, 0.82, 0.325, 0, 0.17, "porcelain");
        pot(M2, 0, 0.325, 0, 0.1, 0.11);
      },
      // Остров: по бокам тумбы, посередине сквозная для взгляда ниша с корзинами.
      island(M2, it) {
        const d = it.d, mat = "cabinetBlue", bd = d - 0.1;
        top(M2, it.w, d, CH, "butcher");
        for (const s2 of [-1, 1]) for (const [ry, kind] of [[0, "mix"], [Math.PI, "drawers"]]) M2.at(s2 * 0.98, 0, 0, ry, () => M2.at(0, 0, bd / 4, 0, () => base(M2, mat, -0.44, bd / 2, [[0.88, kind]])));
        for (const s2 of [-1, 1]) M2.at(s2 * 1.42, 0, 0, s2 * T7, () => {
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
        for (const q of [-1, 1]) M2.at(0, 0, 0, q > 0 ? 0 : Math.PI, () => {
          basket(M2, 0.44, 0.24, 0.32, -0.27, 0.13, 0.27);
          basket(M2, 0.44, 0.24, 0.32, 0.27, 0.13, 0.27);
          pot(M2, -0.32, 0.505, 0.26, 0.13, 0.13);
          if (q > 0) pot(M2, 0.03, 0.505, 0.26, 0.11, 0.1, "enamel");
          for (let i = 0; i < 3; i++) M2.mat("porcelain").lathe([[0.06, 0], [0.13, 0.07], [0.12, 0.062], [0, 0.012]], 14, 0.35, 0.505 + i * 0.03, 0.26);
        });
      },
      islandthings(M2) {
        M2.at(-0.95, 0, 0.12, 0.15, () => {
          M2.mat("oak").rbox(0.52, 0.028, 0.32, 0.01, 0, 0, 0, 0, 1);
          M2.at(-0.05, 0.028, 0, 0.35, () => {
            M2.mat("bread").surface((a, t) => {
              const u = 0.985 * (2 * t - 1), k = Math.sqrt(1 - u * u) ** 0.7, q = a * 2 * Math.PI;
              return [u * 0.17, Math.max(0, 0.03 + 0.055 * k * Math.sin(q)), -0.06 * k * Math.cos(q)];
            }, 14, 9, 0.3, 0.3);
            M2.mat("grain");
            for (const x of [-0.08, -0.03, 0.02, 0.07]) M2.tube([[x - 0.012, 0.076, -0.032], [x, 0.086, 0], [x + 0.012, 0.076, 0.032]], 5e-3, 5);
          });
          M2.at(0.18, 0.028, 0.03, -0.1, () => {
            M2.mat("steel").box(0.028, 3e-3, 0.19, 0, 2e-3, -0.04, flat2, 1);
            M2.mat("ebony").box(0.024, 0.014, 0.11, 0, 0, 0.11, flat2, 1);
          });
        });
        M2.at(0.02, 0, -0.05, 0, () => {
          M2.mat("enamel").lathe([[0, 0], [0.07, 0], [0.15, 0.06], [0.185, 0.115], [0.176, 0.112], [0.14, 0.065], [0, 0.03]], 22);
          for (let i = 0; i < 7; i++) {
            const a = i * 1.257, q = i < 5 ? 0.08 : 0.03;
            M2.mat("lemon").ball(0.036, 7, Math.cos(a) * q, i < 5 ? 0.09 : 0.135, Math.sin(a) * q, 0.9);
          }
        });
        herbPot(M2, 1.16, 0, -0.18, 41, 1.45);
        herbPot(M2, 0.98, 0, -0.26, 42, 1.25);
        M2.at(0.75, 0, 0.12, 0, () => {
          M2.mat("marble").lathe([[0, 0], [0.05, 0], [0.05, 0.02], [0.075, 0.09], [0.066, 0.09], [0.045, 0.03], [0, 0.026]], 18);
          M2.tilt(2, -0.5, () => M2.lathe([[0, 0.03], [0.016, 0.035], [0.01, 0.07], [0.012, 0.15], [0, 0.16]], 10));
        });
      },
      table(M2, it) {
        M2.mat("oak");
        tabletop(M2, circle(0.7, 36), it.h - 0.035, it.h, 3);
        M2.lathe([[0.05, 0.14], [0.085, 0.18], [0.085, 0.24], [0.045, 0.32], [0.07, 0.48], [0.04, 0.58], [0.2, 0.725]], 13);
        for (let i = 0; i < 4; i++) M2.at(0, 0, 0, i * T7, () => M2.tube([[0, 0.2, 0.04], [0, 0.17, 0.16], [0, 0.07, 0.3], [0, 0.026, 0.38]], [0.036, 0.034, 0.028, 0.026], 8));
        M2.at(0, it.h, 0, 0, () => {
          jug(M2, 0.03, 0, -0.02, 0.2, "cobalt");
          crown(M2, "herb", [0.03, 0.29, -0.02], [0.13, 0.11, 0.13], 24, 0.12, 55);
          const r = seeded(8);
          for (let i = 0; i < 8; i++) {
            const a = i * 2.4;
            M2.mat(i % 2 ? "petalB" : "petalC").ball(0.02 + r() * 8e-3, 7, 0.03 + Math.cos(a) * 0.09, 0.3 + r() * 0.09, -0.02 + Math.sin(a) * 0.09);
          }
          for (const a of [0.5, 3.64]) M2.at(-Math.sin(a) * 0.48, 0, -Math.cos(a) * 0.48, a, () => {
            plate(M2, 0.11, 0, 0, 0, 18);
            M2.mat("porcelain").lathe([[0, 0], [0.026, 0], [0.042, 0.03], [0.045, 0.07], [0.041, 0.07], [0.036, 0.03], [0, 0.014]], 14, -0.19, 0, 0.05);
          });
        });
      },
      // Дубовый стул с решётчатой спинкой; лицо — к +z.
      chair(M2) {
        M2.mat("oak");
        for (const x of [-0.17, 0.17]) {
          M2.lathe([[0.013, 0], [0.019, 0.12], [0.016, 0.24], [0.02, 0.43]], 6, x, 0, 0.17);
          M2.tube([[x, 0, -0.21], [x, 0.44, -0.17], [x, 0.66, -0.185], [x * 0.96, 0.89, -0.22]], [0.014, 0.018, 0.016, 0.012], 6);
          M2.tube([[x, 0.2, 0.17], [x, 0.2, -0.19]], 9e-3, 5);
        }
        M2.tube([[-0.17, 0.2, 0], [0.17, 0.2, 0]], 9e-3, 5);
        M2.rbox(0.42, 0.035, 0.4, 0.014, 0, 0.43, 5e-3, 0, 1);
        M2.mat("wicker").box(0.32, 2e-3, 0.3, 0, 0.4645, 0.01, "t");
        M2.mat("oak");
        const rail2 = (y, h) => {
          for (const q of [1, -1]) M2.surface((a, t) => {
            const u = q > 0 ? a : 1 - a;
            return [(u - 0.5) * 0.33, y + h * t, -0.19 - (y - 0.6) * 0.12 - 0.028 * Math.sin(Math.PI * u) + q * 7e-3 - h * t * 0.12];
          }, 8, 1, 0.33, h);
        };
        rail2(0.8, 0.075);
        rail2(0.56, 0.045);
        for (const x of [-0.09, -0.03, 0.03, 0.09]) M2.tube([[x, 0.6, -0.215], [x, 0.7, -0.225], [x, 0.81, -0.24]], 7e-3, 4);
      },
      tallL(M2, it) {
        tall(M2, it);
        const w = it.w, z = it.d / 2 - 0.03;
        for (const s2 of [-1, 1]) {
          const a = s2 < 0 ? -w / 2 + 0.01 : 0, b = a + w / 2 - 0.01;
          front2(M2, "cabinet", a, 0.11, b, 0.9, z, s2 < 0 ? "r" : "l", 0.8);
          front2(M2, "cabinet", a, 0.91, b, 2.36, z, s2 < 0 ? "r" : "l", 1.06);
        }
      },
      tallR(M2, it) {
        tall(M2, it);
        const w = it.w, z = it.d / 2 - 0.03;
        front2(M2, "cabinet", -w / 2 + 0.01, 0.11, 0, 0.6, z, "r", 0.5);
        front2(M2, "cabinet", 0, 0.11, w / 2 - 0.01, 0.6, z, "l", 0.5);
        for (const s2 of [-1, 1]) front2(M2, "cabinet", s2 < 0 ? -w / 2 + 0.01 : 0, 1.84, s2 < 0 ? 0 : w / 2 - 0.01, 2.36, z, s2 < 0 ? "r" : "l", 1.94);
        for (const s2 of [-1, 1]) M2.mat("cabinet").box(0.2, 1.22, 0.02, s2 * (w / 2 - 0.11), 0.61, z + 0.01, "lrtbf");
        for (const [y0, h] of [[0.62, 0.62], [1.26, 0.56]]) {
          M2.mat("steel").box(0.7, h - 0.02, 0.024, 0, y0, z + 0.012, "lrtbf");
          M2.mat("ovenGlass").box(0.6, h - 0.24, 4e-3, 0, y0 + 0.05, z + 0.025, "lrtf", 1);
          M2.box(0.66, 0.09, 4e-3, 0, y0 + h - 0.125, z + 0.025, "f", 1);
          M2.mat("gold").tube([[-0.27, y0 + h - 0.16, z + 0.026], [-0.27, y0 + h - 0.16, z + 0.07], [0.27, y0 + h - 0.16, z + 0.07], [0.27, y0 + h - 0.16, z + 0.026]], 9e-3, 7);
          for (const x of [-0.2, 0.2]) M2.at(x, y0 + h - 0.08, z + 0.028, 0, () => M2.tilt(0, T7, () => M2.lathe([[0.022, 0], [0.019, 0.022], [0, 0.024]], 12)));
        }
      },
      coffee(M2, it) {
        const w = it.w;
        base(M2, "cabinet", -w / 2, it.d, [[0.72, "mix"], [0.48, "drawers"], [0.48, "drawers"], [0.48, "drawers"], [0.72, "mix"]]);
        top(M2, w, it.d);
        M2.mat("glazeTile").box(w, 0.58, 0.014, 0, CH, -it.d / 2 + 7e-3, "f", 0.18);
        M2.at(-0.1, CH, -0.06, 0, () => {
          M2.mat("steel").rbox(0.52, 0.05, 0.36, 0.015, 0, 0.02, 0, 0, 1);
          M2.mat("gold").rbox(0.56, 0.16, 0.24, 0.05, 0, 0.27, -0.04, 0, 2);
          M2.mat("steel").box(0.46, 0.21, 0.12, 0, 0.065, -0.1, "lrf");
          M2.mat("gold").box(0.5, 0.012, 0.22, 0, 0.44, -0.04);
          for (const s2 of [-1, 1]) {
            M2.mat("steel").cyl(0.036, 0.036, 0.09, 14, s2 * 0.13, 0.2, 0.07);
            M2.tube([[s2 * 0.13, 0.215, 0.1], [s2 * 0.13, 0.205, 0.2]], [0.01, 0.014], 7);
            M2.mat("ebony").tube([[s2 * 0.13, 0.29, 0.08], [s2 * 0.13, 0.4, 0.13], [s2 * 0.13, 0.48, 0.14]], [8e-3, 9e-3, 0.014], 7);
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
        for (const [i, x] of [0.84, 0.97, 1.1, 1.23].entries()) jar(M2, x, CH, -0.12, 0.26 - i * 0.035, 0.056, ["grain", "spice", "grain", "bark"][i]);
      },
      // Навесные шкафчики: рамы без глухих филёнок, за стеклом настоящие полки.
      uppers(M2, it) {
        const w = it.w, d = it.d, h = it.h, n2 = 4, q = w / n2, zb = -d / 2;
        M2.mat("cabinet").box(w, 0.02, d, 0, 0, 0, "btf");
        M2.box(w, 0.02, d, 0, h - 0.1, 0, "btf");
        M2.box(w, h - 0.1, 0.01, 0, 0, zb + 5e-3, "f");
        for (let i = 0; i <= n2; i++) M2.box(0.02, h - 0.1, d - 0.02, -w / 2 + 0.01 + i * (w - 0.02) / n2, 0, -0.01, "lrf");
        M2.box(w - 0.02, 0.018, d - 0.06, 0, 0.42, -0.02, "btf");
        M2.molding([[0, 0], [0.015, 0], [0.045, 0.055], [0.045, 0.08], [0, 0.1]], [[-w / 2, d / 2], [w / 2, d / 2]].reverse(), h - 0.1, false, 0.5);
        for (let i = 0; i < n2; i++) {
          const a = -w / 2 + i * q + 3e-3, b = a + q - 6e-3, z = d / 2 + 8e-3, f = 0.055, m = (a + b) / 2;
          M2.mat("cabinet");
          for (const x of [a + f / 2, b - f / 2]) M2.box(f, h - 0.11, 0.02, x, 5e-3, z, "lrkf");
          for (const y of [5e-3, h - 0.105 - f]) M2.box(q - 2 * f, f, 0.02, m, y, z, "btkf");
          M2.box(0.018, h - 0.22, 0.014, m, 0.06, z, "lrf");
          M2.box(q - 2 * f, 0.018, 0.014, m, 0.42, z, "btf");
          M2.mat("glass").box(q - 2 * f, h - 0.22, 3e-3, m, 0.06, z, "f", 1);
          M2.mat("gold").ball(0.012, 6, i % 2 ? a + 0.028 : b - 0.028, 0.13, z + 0.022);
          for (const y of [0.02, 0.438]) {
            const k = (i + (y > 0.1 ? 1 : 0)) % 3;
            if (k === 0) for (const s2 of [-1, 1]) stack(M2, 0.11, 2, m + s2 * 0.15, y, -0.02, 11);
            else if (k === 1) for (let j = 0; j < 4; j++) cup(M2, m - 0.23 + j * 0.15, y, j % 2 ? 0.05 : -0.04, 0.045, 0.09, 8);
            else {
              M2.mat("porcelain").lathe([[0.06, 0], [0.13, 0.09], [0.12, 0.085], [0, 0.02]], 14, m - 0.12, y, 0);
              jug(M2, m + 0.15, y, 0, 0.23, i % 2 ? "cobalt" : "porcelain");
            }
          }
        }
      },
      dresser(M2, it) {
        const w = it.w, d = it.d, h = it.h, r = seeded(88), t = 0.035, n2 = 3, bw = (w - t * (n2 + 1)) / n2, zb = -d / 2;
        base(M2, "cabinet", -w / 2, d, [[w / 3, "mix"], [w / 3, "mix"], [w / 3, "mix"]], 0.8);
        M2.mat("oak");
        slab(M2, w, d, 0.835);
        const ud = 0.3, zc = zb + ud / 2;
        M2.mat("oak");
        M2.box(w - 0.02, h - 0.9, 0.012, 0, 0.835, zb + 6e-3, "f");
        for (let i = 0; i <= n2; i++) M2.box(t, h - 0.835 - 0.07, ud, -w / 2 + t / 2 + i * (bw + t), 0.835, zc, "lrkf");
        const S6 = [0.835, 1.25, 1.6, 1.93];
        for (const y of S6.slice(1)) M2.box(w - 2 * t, 0.025, ud - 0.02, 0, y, zc - 5e-3, "btf");
        M2.box(w, 0.02, ud, 0, h - 0.07, zc, "btf");
        M2.molding([[0, 0], [0.035, 0.04], [0.035, 0.05], [0, 0.05]], [[-w / 2, zb], [-w / 2, zb + ud], [w / 2, zb + ud], [w / 2, zb]], h - 0.05, false, 0.6);
        M2.box(w, 2e-3, ud, 0, h - 2e-3, zc, "t");
        const fills = ["grain", "spice", "bark", "lemon", "grain"];
        for (let i = 0; i < n2; i++) for (let k = 0; k < 4; k++) {
          const c = -w / 2 + t + bw / 2 + i * (bw + t), y = S6[k] + (k ? 0.025 : 0), kind = (i * 2 + k) % 4;
          if (kind === 0) {
            for (let j = 0; j < 4; j++) jar(M2, c - 0.27 + j * 0.18, y, zc - 0.01, 0.2 + 0.045 * ((j * 2 + i) % 3) * (k ? 0.6 : 1), 0.056, fills[(j + i + k) % 5]);
          } else if (kind === 1) {
            basket(M2, 0.32, 0.19, 0.22, c - 0.19, y, zc);
            basket(M2, 0.32, 0.19, 0.22, c + 0.19, y, zc);
          } else if (kind === 2) {
            let x = c - bw / 2 + 0.03;
            while (x < c + 0.06) {
              const th = 0.022 + r() * 0.025;
              M2.mat("book" + (1 + Math.floor(r() * 5))).box(th * 0.94, 0.2 + r() * 0.05, 0.18, x + th / 2, y, zc - 0.03, "lrtf", 0.5);
              x += th;
            }
            pot(M2, c + 0.23, y, zc, 0.095, 0.1);
          } else {
            for (let j = 0; j < 2; j++) M2.mat("enamel").lathe([[0.06, 0], [0.12, 0.07], [0.11, 0.065], [0, 0.02]], 13, c - 0.2, y + j * 0.026, zc);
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
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          if (r() < 0.38) continue;
          const x = -w / 2 + 0.03 + (i + 0.5) * cw, y = 0.076 + j * ch + 0.04;
          M2.at(x, y, 0.024, 0, () => M2.tilt(0, T7, () => {
            M2.mat("bottle").lathe([[0.039, 0.04], [0.015, 0.09]], 6);
            M2.mat(r() < 0.5 ? "gold" : "velvetRed").lathe([[0.0155, 0.085], [0.0155, 0.15], [0, 0.152]], 5);
          }));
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
          for (const z of [-0.035, 0.035]) M2.lathe([[0.025, 0.06], [0.025, it.h - 0.05]], 6, x, 0, z);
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
        M2.mat("linen").surface((a, t) => [(a - 0.5) * w, (h - 0.04) * t + 0.012 * Math.sin(Math.PI * a) * (t - 1), 0.06 + 0.045 * (1 - t * 0.6) * Math.abs(Math.sin(t * Math.PI * 4))], 3, 18, w, h * 1.4);
      },
      pendant(M2, it) {
        M2.at(0, it.h, 0, 0, () => pendant(M2, it.h - 0.21, 0.155));
      },
      pendantBig(M2, it) {
        M2.at(0, it.h, 0, 0, () => pendant(M2, it.h - 0.33, 0.24));
      }
    },
    lamps: [
      ...[6.9, 7.9, 8.9].map((x, i) => ({ id: "kitchen-pendant-" + (i + 1), pos: [x, 2.05, -6.1], color: [1, 0.78, 0.52], power: 1.7, r: 0.1 })),
      { id: "kitchen-pendant-table", pos: [BT[0], 1.9, BT[1]], color: [1, 0.78, 0.52], power: 2.2, r: 0.14 },
      { id: "kitchen-hood-light", pos: [7.9, 1.74, -8.6], color: [1, 0.82, 0.6], power: 0.9, r: 0.05 },
      { id: "kitchen-counter-light", pos: [9.4, 1.46, -0.36], color: [1, 0.82, 0.6], power: 0.8, r: 0.05 }
    ],
    views: [
      { id: "kitchen", title: "Кухня", at: [5, -1.45], look: [9.2, 1.12, -6.3], sees: "kitchen-island" },
      { id: "kitchen-stove", title: "У плиты", at: [9.95, -4.75], look: [7.7, 1.25, -8.6], sees: "kitchen-hood" },
      { id: "kitchen-table", title: "От сада к столовой", at: [5.7, -7.3], look: [9.7, 1.05, -2], sees: "kitchen-coffee" }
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
    M2.mat(mat).lathe([[0, 0], [0.032, 0], [0.033, h * 0.62], [0.012, h * 0.78], [0.012, h * 0.94], [0, h * 0.94]], 12, x, CH, z);
    M2.mat("oak").cyl(9e-3, 0.011, h * 0.07, 8, x, CH + h * 0.94, z);
  }
  function tall(M2, it) {
    const w = it.w, d = it.d, h = it.h, z = d / 2 - 0.03;
    M2.mat("iron").box(w - 0.02, 0.1, d - 0.12, 0, 0, -0.03, "lrf");
    M2.mat("cabinet").box(w, h - 0.2, d - 0.03, 0, 0.1, -0.015, "lrkf");
    M2.molding([[0, 0], [0.015, 0], [0.045, 0.055], [0.045, 0.08], [0, 0.1]], [[-w / 2, -d / 2], [-w / 2, z], [w / 2, z], [w / 2, -d / 2]], h - 0.1, false, 0.5);
    M2.box(w, 2e-3, d - 0.03, 0, h - 2e-3, -0.015, "t");
  }

  // src/rooms/bath.js
  var T8 = Math.PI / 2;
  var UP4 = 3.6;
  var windowsOf7 = [[5.9, -8.925, 0], [9.9, -8.925, 0], [12.05, -2.6, -T8], [12.05, -6.4, -T8]];
  var sm2 = (t) => {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  };
  var oval = (a, n2) => {
    const s2 = Math.sin(a), c = Math.cos(a);
    return [Math.sign(s2) * Math.abs(s2) ** (2 / n2), Math.sign(c) * Math.abs(c) ** (2 / n2)];
  };
  function shell(M2, rows, nu, nv, n2 = 2.3) {
    const at = (t, k) => {
      const x = Math.max(0, Math.min(1, t)) * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(x)), f = x - i, g = (j) => rows[Math.max(0, Math.min(rows.length - 1, j))][k] || 0, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
      return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
    };
    M2.surface((s2, t) => {
      const a = s2 * 2 * Math.PI, o = oval(a, n2);
      return [o[0] * at(t, 0), at(t, 2) + at(t, 4) * Math.abs(Math.cos(a)) ** 4, o[1] * at(t, 1) + at(t, 3)];
    }, nu, nv, 2, 1);
  }
  function disc(M2, rx, rz, y, nu = 40, n2 = 2.3) {
    const b = M2.batch(), k = 4;
    for (let j = 0; j < k; j++) {
      const base3 = b.pos.length / 3;
      for (let i = 0; i <= nu; i++) {
        const o = oval(i / nu * 2 * Math.PI, n2);
        for (const q of [j / k, (j + 1) / k]) M2.v(b, [o[0] * rx * q, y, o[1] * rz * q], [0, 1, 0], o[0] * rx * q, o[1] * rz * q);
      }
      for (let i = 0; i < nu; i++) {
        const a = base3 + i * 2;
        if (j) b.idx.push(a, a + 1, a + 2);
        b.idx.push(a + 2, a + 1, a + 3);
      }
    }
  }
  function towel(M2, mat, w, a, b, r = 0.02) {
    const L = a + b + Math.PI * r;
    M2.mat(mat).surface((s2, t) => {
      const q = t * L, x = (s2 - 0.5) * w;
      if (q < a) return [x, -a + q, r + 4e-3 * Math.sin(s2 * 17 + q * 6) * (1 - q / a)];
      if (q > a + Math.PI * r) return [x, -(q - a - Math.PI * r), -r];
      const h = (q - a) / r;
      return [x, r * Math.sin(h), r * Math.cos(h)];
    }, 10, 22, w, L);
  }
  var roll = (M2, mat, x, y, z, r, L) => M2.mat(mat).at(x, y + r, z - L / 2, 0, () => M2.tilt(0, T8, () => M2.at(0, 0, 0, 0, () => M2.lathe([[0, 0], [r * 0.9, 0], [r, 0.012], [r, L - 0.012], [r * 0.9, L], [r * 0.62, L - 6e-3], [r * 0.5, L], [r * 0.2, L - 6e-3], [0, L - 2e-3]], 14))));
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
      { id: "bath-filler", title: "Напольный смеситель", type: "filler", x: 10.62, z: -6.4, ry: -T8, w: 0.3, d: 0.16, h: 1.05 },
      { id: "bath-side", title: "Мраморный столик", type: "side", x: 9.02, z: -7.45, w: 0.4, d: 0.4, h: 0.5, round: true },
      { id: "bath-bench", title: "Банкетка у окон", type: "bench", x: 7.9, z: -8.62, w: 1.5, d: 0.48, h: 0.48 },
      { id: "bath-print-a", title: "Папоротники", type: "fern", x: 7.48, z: -8.89, y: 1.42, w: 0.64, d: 0.06, h: 0.86 },
      { id: "bath-print-b", title: "Папоротники", type: "fern", x: 8.32, z: -8.89, y: 1.42, w: 0.64, d: 0.06, h: 0.86 },
      { id: "bath-plant", title: "Фикус", type: "plant", x: 11.45, z: -8.32, w: 0.6, d: 0.6, h: 2.2, round: true },
      { id: "bath-chair", title: "Плетёное кресло", type: "chair", x: 11.2, z: -4.15, ry: -1.9, w: 0.84, d: 0.84, h: 0.82, round: true },
      { id: "shower", title: "Душевая", type: "shower", x: 11.25, z: -0.91, w: 1.6, d: 1.62, h: 2.4, solid: false },
      { id: "shower-glass-w", x: 10.45, z: -0.91, w: 0.05, d: 1.62, h: 2.1 },
      { id: "shower-glass-n", x: 11.61, z: -1.7, w: 0.88, d: 0.05, h: 2.1 },
      { id: "towel-rail", title: "Полотенцесушитель", type: "towelrail", x: 9.83, z: -0.17, y: 0.35, ry: Math.PI, w: 0.62, d: 0.14, h: 1.35 },
      { id: "wc-screen-w", title: "Перегородка", type: "screen", x: 7.4, z: -0.96, w: 0.16, d: 1.72, h: 1.2 },
      { id: "wc-screen-n", title: "Перегородка", type: "screen", x: 7.86, z: -1.9, w: 1.08, d: 0.16, h: 1.2 },
      { id: "wc-screen-e", title: "Перегородка", type: "screen", x: 9.2, z: -1.04, w: 0.16, d: 1.88, h: 1.2 },
      { id: "wc-wall", type: "cistern", x: 8.3, z: -0.21, ry: Math.PI, w: 1.64, d: 0.22, h: 1.2 },
      { id: "wc", title: "Унитаз", type: "wc", x: 8.3, z: -0.61, ry: Math.PI, w: 0.38, d: 0.56, h: 0.46 },
      { id: "linen-shelf", title: "Стеллаж с полотенцами", type: "shelf", x: 5.75, z: -0.31, ry: Math.PI, w: 1.6, d: 0.4, h: 2.2 },
      { id: "hamper", title: "Корзина для белья", type: "hamper", x: 4.2, z: -0.55, w: 0.48, d: 0.48, h: 0.62, round: true },
      { id: "washstand", title: "Тумба с двумя раковинами", type: "washstand", x: 4, z: -2.75, ry: T8, w: 2.2, d: 0.56, h: 1.02 },
      { id: "bath-mirror", title: "Зеркало над раковинами", type: "mirror", x: 3.74, z: -2.75, y: 1.26, ry: T8, w: 1.9, d: 0.07, h: 1.3 },
      { id: "bath-sconce-s", type: "sconce", x: 3.78, z: -1.55, y: 1.55, ry: T8, w: 0.16, d: 0.2, h: 0.5, solid: false },
      { id: "bath-sconce-n", type: "sconce", x: 3.78, z: -3.95, y: 1.55, ry: T8, w: 0.16, d: 0.2, h: 0.5, solid: false },
      { id: "bath-mat", type: "mat", x: 4.85, z: -2.75, ry: T8, w: 1.7, d: 0.7, h: 0.02, solid: false },
      { id: "bath-ottoman", title: "Круглый пуф", type: "ottoman", x: 7.4, z: -4.35, w: 1.1, d: 1.1, h: 0.46, round: true },
      { id: "bath-chandelier", title: "Люстра", type: "chandelier", x: 7.4, z: -4.35, y: 2.1, w: 0.95, d: 0.95, h: 1.2, solid: false },
      { id: "bath-blinds", type: "blinds", x: 0, z: 0, w: 8, d: 9, h: 2.85, solid: false },
      { id: "bath-panels", type: "panels", x: 0, z: 0, w: 8, d: 9, h: 1.2, solid: false }
    ],
    build: {
      // Мраморный круг в полу: место ванны читается ещё от двери.
      circle(M2, it) {
        const r = it.w / 2;
        M2.mat("enamelTub").lathe([[r, 0], [r, 8e-3], [r - 0.09, 81e-4]], 56);
        M2.mat("marble");
        const b = M2.batch(), base3 = b.pos.length / 3, R2 = [1.56, 1.35, 1.15, 0.98, 0.84, 0.7, 0.56, 0.42, 0.25, 1e-3], N = 56;
        for (const q of R2) for (let i = 0; i <= N; i++) {
          const a = i / N * 2 * Math.PI, x = Math.sin(a) * q, z = Math.cos(a) * q;
          M2.v(b, [x, 8e-3, z], [0, 1, 0], x, -z);
        }
        for (let j = 0; j + 1 < R2.length; j++) for (let i = 0; i < N; i++) {
          const k = base3 + j * (N + 1) + i;
          b.idx.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1);
        }
      },
      // Ванна: внешняя эмаль, скруглённый борт и внутренняя чаша — разные поверхности, вода отдельно внутри.
      tub(M2) {
        M2.mat("gold");
        shell(M2, [[0.262, 0.64, 0], [0.262, 0.64, 0.03], [0.245, 0.62, 0.05]], 40, 3);
        M2.mat("enamelTub");
        shell(M2, [[0.24, 0.6, 0.045], [0.3, 0.69, 0.085], [0.36, 0.775, 0.2], [0.385, 0.825, 0.36], [0.392, 0.855, 0.5, 0, 0.09], [0.4, 0.872, 0.585, 0, 0.13]], 52, 12);
        M2.mat("porcelain");
        shell(M2, [[0.4, 0.872, 0.583, 0, 0.13], [0.426, 0.898, 0.588, 0, 0.13], [0.438, 0.91, 0.606, 0, 0.13], [0.43, 0.902, 0.626, 0, 0.13], [0.405, 0.877, 0.632, 0, 0.13], [0.382, 0.852, 0.616, 0, 0.13], [0.37, 0.832, 0.56, 0, 0.1], [0.355, 0.78, 0.42], [0.325, 0.69, 0.27], [0.25, 0.55, 0.185], [0.12, 0.3, 0.165], [0, 0, 0.162]], 52, 30);
        M2.mat("bathWater");
        disc(M2, 0.364, 0.81, 0.485);
        M2.mat("gold").lathe([[0, 0], [0.03, 0], [0.028, 5e-3], [0, 7e-3]], 16, 0, 0.163, 0.1);
        M2.at(0, 0.638, 0.36, 0, () => {
          M2.mat("wood");
          for (const z of [-0.075, 0, 0.075]) soft(M2, 0.9, 0.018, 0.066, 6e-3, 0, 0, z);
          for (const x of [-0.3, 0.3]) M2.box(0.03, 0.012, 0.2, x, -0.012, 0);
          M2.at(0.06, 0.018, 0, 0.12, () => book2(M2, "book3", 0.15, 0.022, 0.2));
          candle(M2, -0.22, 0.018, 0);
          soft(M2.mat("terry"), 0.1, 0.03, 0.17, 0.012, 0.27, 0.018, 0);
        });
        M2.at(0.418, 0.632, -0.28, T8, () => towel(M2, "terry", 0.42, 0.42, 0.16, 0.026));
      },
      // Напольный смеситель: две стойки, излив над водой, ручная лейка.
      filler(M2) {
        M2.mat("gold");
        for (const x of [-0.08, 0.08]) {
          M2.lathe([[0, 0], [0.04, 0], [0.036, 0.012], [0.014, 0.022], [0.012, 0.74], [0.02, 0.76], [0.02, 0.8]], 12, x, 0, 0);
          M2.tube([[x, 0.79, 0], [x, 0.79, 0], [x, 0.84, 0]].slice(1), 0.012, 8);
          M2.at(x, 0.86, 0, 0.785, () => {
            M2.tube([[-0.035, 0, 0], [0, 0, 0], [0.035, 0, 0]], 7e-3, 6);
            M2.tube([[0, 0, -0.035], [0, 0, 0], [0, 0, 0.035]], 7e-3, 6);
            M2.ball(0.013, 8);
          });
        }
        M2.tube([[-0.1, 0.78, 0], [0, 0.78, 0], [0.1, 0.78, 0]], 0.018, 10);
        M2.tube(Array.from({ length: 12 }, (_, i) => {
          const a = i / 11 * Math.PI * 0.92;
          return [0, 0.8 + 0.17 * Math.sin(a) + 0.05 * Math.min(1, i / 3), 0.16 - 0.16 * Math.cos(a)];
        }), 0.015, 10);
        M2.tube([[0.08, 0.76, -0.02], [0.085, 0.5, -0.04], [0.095, 0.38, -0.04], [0.115, 0.33, -0.035], [0.135, 0.38, -0.025], [0.145, 0.55, -0.01], [0.145, 0.86, 0]], 6e-3, 6);
        M2.tube([[0.145, 0.84, 0], [0.145, 0.95, 0.01], [0.145, 1, 0.03]], [9e-3, 0.01, 0.012], 8);
        M2.at(0.145, 1, 0.04, 0, () => M2.tilt(0, 1, () => M2.lathe([[0, -0.012], [0.012, -0.012], [0.032, 0.02], [0.03, 0.026], [0, 0.026]], 14)));
        M2.tube([[0.08, 0.86, 0], [0.11, 0.87, 0], [0.145, 0.87, 0]], 6e-3, 6);
      },
      side(M2) {
        M2.mat("marble").lathe([[0, 0], [0.14, 0], [0.15, 0.02], [0.11, 0.07], [0.09, 0.22], [0.12, 0.42], [0.2, 0.47], [0.2, 0.49], [0.19, 0.5], [0, 0.5]], 26);
        candle(M2, 0.07, 0.5, 0.05, 0.11);
        candle(M2, 0.1, 0.5, -0.05, 0.07);
        M2.mat("porcelain").lathe([[0, 0], [0.04, 0], [0.075, 0.03], [0.07, 0.03], [0.038, 8e-3], [0, 6e-3]], 18, -0.07, 0.5, 0);
        M2.mat("terry").ball(0.034, 10, -0.07, 0.53, 0);
      },
      bench(M2) {
        M2.mat("woodDark");
        for (const x of [-0.66, 0.66]) for (const z of [-0.18, 0.18]) M2.lathe([[0.012, 0], [0.018, 0.05], [0.025, 0.34]], 8, x, 0, z);
        M2.box(1.42, 0.05, 0.42, 0, 0.32, 0);
        soft(M2.mat("linen"), 1.48, 0.12, 0.46, 0.045, 0, 0.36, 0, 0.012);
        stack2(M2, ["terry", "terryPetrol", "terry"], -0.42, 0.478, 0, 0.44, 0.32);
        M2.at(0.42, 0.48, -0.08, -0.15, () => M2.tilt(0, -0.35, () => pillow(M2, "terryPetrol", 0.42, 0.36, 0.13, 10)));
      },
      fern(M2, it) {
        M2.at(0, it.h / 2, -0.03, 0, () => framed(M2, it.w - 0.1, it.h - 0.1, "artFern", "gold", 0.05));
      },
      plant(M2) {
        M2.mat("porcelain").lathe([[0, 0], [0.17, 0], [0.2, 0.03], [0.255, 0.25], [0.25, 0.4], [0.27, 0.42], [0.27, 0.45], [0.235, 0.45], [0.23, 0.4]], 24);
        M2.mat("soil").lathe([[0.232, 0.41], [0, 0.412]], 18);
        M2.mat("bark").tube([[0, 0.4, 0], [0.03, 0.8, 0.02], [-0.03, 1.15, 0], [0, 1.6, 0.02]], [0.026, 0.022, 0.017, 0.01], 7);
        M2.tube([[0.02, 0.7, 0.01], [0.14, 1.05, -0.05], [0.2, 1.4, -0.06]], [0.014, 0.011, 7e-3], 6);
        crown(M2, "leafOlive", [-0.02, 1.62, 0], [0.42, 0.52, 0.42], 190, 0.2, 15);
        crown(M2, "leafOlive", [0.16, 1.15, -0.04], [0.25, 0.25, 0.25], 50, 0.18, 16);
      },
      chair(M2) {
        M2.mat("woodDark");
        for (const x of [-0.22, 0.22]) for (const z of [-0.2, 0.24]) M2.lathe([[0.014, 0], [0.02, 0.18]], 8, x, 0, z);
        const a0 = 0.95;
        M2.mat("wickerBath").lathe([[0, 0.16], [0.36, 0.16], [0.37, 0.18], [0.37, 0.33], [0, 0.33]], 28);
        rail(M2, (s2) => {
          const a = a0 + s2 * 2 * (Math.PI - a0);
          return [Math.sin(a) * 0.37, Math.cos(a) * 0.37];
        }, (s2) => 0.58 + 0.24 * sm2(1 - Math.abs(s2 - 0.5) * 2.4), 0.06, 0.18, 40);
        for (const s2 of [-1, 1]) M2.cyl(0.031, 0.031, 0.375, 10, s2 * Math.sin(a0) * 0.37, 0.18, Math.cos(a0) * 0.37);
        M2.mat("linen").lathe([[0.28, 0.32], [0.315, 0.35], [0.31, 0.42], [0.2, 0.455], [0, 0.465]], 26);
        M2.at(0, 0.45, -0.16, 0.1, () => M2.tilt(0, -0.28, () => pillow(M2, "terryPetrol", 0.44, 0.34, 0.13, 10)));
      },
      // Душевая: поддон с бортиком, две стены тёмной плитки, стекло в латунной рамке; вход — слева от северного стекла.
      shower(M2, it) {
        const w = it.w, d = it.d, hx = w / 2, hz = d / 2, H2 = 2.4;
        M2.mat("marble").box(w, 0.03, d, 0, 0, 0, "lkt");
        M2.mat("zellige").box(w, H2, 0.02, 0, 0, hz - 0.01, "kt");
        M2.box(0.02, H2, d, hx - 0.01, 0, 0, "lt");
        M2.mat("gold").box(0.012, H2, 0.024, -hx + 0, 0, hz - 0.012, "lkf");
        M2.box(0.024, H2, 0.012, hx - 0.012, 0, -hz, "lk");
        M2.mat("iron").box(0.6, 4e-3, 0.05, 0.05, 0.029, hz - 0.12, "t");
        M2.mat("gold").box(0.62, 5e-3, 0.07, 0.05, 0.027, hz - 0.12, "lrkf");
        const pane = (L, h) => {
          M2.mat("glass").box(L - 0.04, h - 0.04, 0.01, 0, 0.03, 0, "kf", 0.6);
          M2.mat("gold");
          for (const s2 of [-1, 1]) M2.box(0.022, h, 0.026, s2 * (L / 2 - 0.011), 0.02, 0);
          M2.box(L, 0.022, 0.026, 0, h, 0);
          M2.box(L, 0.022, 0.026, 0, 0.02, 0);
        };
        M2.at(-hx, 0, 0, T8, () => pane(d - 0.03, 2.08));
        M2.at(hx - 0.45, 0, -hz + 0.02, 0, () => pane(0.88, 2.08));
        M2.tube([[-hx, 2.09, -hz + 0.02], [-hx + 0.35, 2.09, -hz + 0.02], [hx - 0.88, 2.09, -hz + 0.02]], 0.011, 8);
        M2.at(0.05, 0, hz - 0.02, Math.PI, () => {
          M2.mat("gold").at(0, 2.2, 0, 0, () => M2.tilt(0, T8, () => M2.lathe([[0, 0], [0.035, 0], [0.035, 0.01], [0.012, 0.014]], 14)));
          M2.tube([[0, 2.2, 0.01], [0, 2.21, 0.3], [0, 2.2, 0.5], [0, 2.14, 0.53]], 0.012, 8);
          M2.lathe([[0, 0], [0.14, 0], [0.145, 6e-3], [0.14, 0.014], [0.03, 0.022], [0.014, 0.05], [0, 0.05]], 28, 0, 2.09, 0.53);
          M2.box(0.3, 0.05, 0.045, 0, 1.1, 0.03);
          for (const s2 of [-1, 1]) M2.at(s2 * 0.17, 1.125, 0.03, 0, () => M2.tilt(2, s2 * -T8, () => M2.lathe([[0, -0.02], [0.026, -0.02], [0.028, 0.03], [0, 0.034]], 12)));
          M2.tube([[-0.3, 0.95, 0.045], [-0.3, 1.4, 0.045], [-0.3, 1.8, 0.045]], 9e-3, 8);
          for (const y of [0.97, 1.78]) M2.tube([[-0.3, y, 0], [-0.3, y, 0.02], [-0.3, y, 0.045]], 9e-3, 6);
          M2.tube([[-0.3, 1.52, 0.07], [-0.3, 1.63, 0.1], [-0.3, 1.7, 0.13]], [0.01, 0.011, 0.013], 8);
          M2.at(-0.3, 1.71, 0.14, 0, () => M2.tilt(0, 0.9, () => M2.lathe([[0, -0.02], [0.05, -0.012], [0.05, 0], [0.02, 0.016], [0, 0.018]].map(([r, y]) => [r, y]), 16)));
          M2.tube([[-0.3, 1.52, 0.07], [-0.28, 1.1, 0.11], [-0.25, 0.88, 0.11], [-0.2, 0.8, 0.1], [-0.15, 0.85, 0.08], [-0.12, 0.95, 0.06], [-0.1, 1.1, 0.04]], 6e-3, 6);
          soft(M2.mat("marble"), 0.42, 0.025, 0.13, 8e-3, -0.46 + 0.92, 1.05, 0.065);
          for (const [x, m, h] of [[0.36, "porcelain", 0.15], [0.46, "petrol", 0.17], [0.56, "porcelain", 0.12]]) {
            M2.mat(m).lathe([[0, 0], [0.028, 0], [0.03, 0.01], [0.03, h * 0.75], [0.012, h * 0.85], [0.012, h]], 14, x, 1.075, 0.06);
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
          M2.tube([[s2 * w / 2, 0, 0.02], [s2 * w / 2, h / 2, 0.02], [s2 * w / 2, h, 0.02]], 0.014, 8);
          for (const y of [0.1, h - 0.1]) M2.tube([[s2 * w / 2, y, -0.07], [s2 * w / 2, y, -0.02], [s2 * w / 2, y, 0.02]], 0.01, 6);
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
          M2.mat("paper").at(0.135, 0.7, 0.21, 0, () => M2.tilt(0, T8, () => M2.cyl(0.05, 0.05, 0.11, 16)));
        }
        if (it.id === "wc-screen-n") {
          M2.at(-0.2, h, 0, 0, () => {
            M2.mat("petrol").lathe([[0, 0], [0.06, 0], [0.075, 0.09], [0.08, 0.12], [0.07, 0.12], [0.065, 0.1], [0, 0.1]], 18);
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
        shell(M2, [[0.11, 0.2, 0, -0.03], [0.112, 0.2, 0.06, -0.03], [0.12, 0.205, 0.18, -0.02], [0.16, 0.24, 0.3, -5e-3], [0.182, 0.262, 0.385, 0.01], [0.184, 0.265, 0.4, 0.01]], 32, 10, 2.5);
        M2.box(0.24, 0.32, 0.12, 0, 0.08, -0.22);
        shell(M2, [[0.188, 0.27, 0.402, 0.01], [0.19, 0.272, 0.412, 0.01], [0.19, 0.272, 0.432, 0.01], [0.182, 0.264, 0.444, 0.01], [0.1, 0.15, 0.45, 5e-3], [0, 0, 0.452, 0]], 32, 10, 2.5);
        M2.mat("gold");
        for (const s2 of [-1, 1]) M2.tube([[s2 * 0.06, 0.43, -0.262], [s2 * 0.08, 0.43, -0.262], [s2 * 0.1, 0.43, -0.262]], 0.012, 8);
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
        M2.molding([[0, 0], [0.012, 0], [0.012, 0.02], [0.035, 0.05], [0.035, 0.09]], [[-w / 2 + 0.03, -d / 2], [-w / 2 + 0.03, d / 2 - 0.035], [w / 2 - 0.03, d / 2 - 0.035], [w / 2 - 0.03, -d / 2]], h - 0.09, false, 0.5);
        M2.box(w, 2e-3, d, 0, h - 2e-3, 0, "t");
        const L = -w / 4, R2 = w / 4;
        for (const x of [L, R2]) {
          soft(M2.mat("wickerBath"), 0.62, 0.3, 0.32, 0.03, x, 0.112, 0);
          soft(M2, 0.64, 0.045, 0.335, 0.02, x, 0.39, 0);
        }
        for (let i = 0; i < 4; i++) roll(M2, i % 2 ? "terry" : "terryPetrol", L - 0.225 + i * 0.15, 0.59, 0, 0.07, 0.3);
        for (let i = 0; i < 3; i++) roll(M2, "terry", L - 0.15 + i * 0.15, 0.71, 0, 0.07, 0.3);
        stack2(M2, ["terry", "terry", "terryPetrol", "terry", "terry"], R2, 0.59, 0, 0.5, 0.3);
        stack2(M2, ["terryPetrol", "terry", "terry", "terryPetrol"], L, 1.01, 0, 0.48, 0.3);
        M2.at(R2, 1.01, 0, 0, () => {
          M2.mat("porcelain").lathe([[0, 0], [0.06, 0], [0.09, 0.06], [0.085, 0.16], [0.04, 0.22], [0.05, 0.25], [0.042, 0.25], [0, 0.2]], 18, -0.14, 0, 0);
          M2.mat("crystal").lathe([[0, 3e-3], [0.06, 3e-3], [0.062, 0.2], [0.057, 0.2], [0.054, 0.012]], 16, 0.16, 0, 0.02);
          M2.mat("terry");
          const r = seeded(9);
          for (let i = 0; i < 9; i++) M2.ball(0.024, 7, 0.16 + (r() - 0.5) * 0.05, 0.035 + i * 0.015, 0.02 + (r() - 0.5) * 0.05);
        });
        stack2(M2, ["terry", "terry", "terry"], R2, 1.39, 0, 0.46, 0.3);
        for (let i = 0; i < 3; i++) M2.mat(["porcelain", "petrol", "porcelain"][i]).lathe([[0, 0], [0.032, 0], [0.034, 0.012], [0.034, 0.12], [0.014, 0.14], [0.014, 0.16], [0, 0.16]], 14, L - 0.18 + i * 0.09, 1.39, 0.03);
        M2.mat("porcelain").lathe([[0, 0], [0.05, 0], [0.11, 0.05], [0.105, 0.05], [0.045, 8e-3], [0, 8e-3]], 20, L + 0.18, 1.39, 0.02);
        soft(M2.mat("wickerBath"), 0.44, 0.2, 0.28, 0.03, L, 1.75, 0);
        stack2(M2, ["terryPetrol", "terry"], R2, 1.75, 0, 0.44, 0.3);
      },
      hamper(M2) {
        M2.mat("wickerBath").lathe([[0, 0], [0.19, 0], [0.2, 0.02], [0.23, 0.5], [0.24, 0.51], [0.24, 0.55], [0.22, 0.575], [0.05, 0.6], [0, 0.6]], 26);
        M2.mat("woodDark").ball(0.024, 10, 0, 0.612, 0);
      },
      washstand(M2, it) {
        const w = it.w, d = it.d, f = d / 2 - 0.04, y0 = 0.2;
        M2.mat("gold");
        for (const x of [-1.02, 0, 1.02]) for (const z of [-0.2, 0.2]) M2.lathe([[0.012, 0], [0.018, 0.02], [0.022, y0]], 8, x, 0, z);
        M2.mat("petrol").box(w - 0.06, 0.6, d - 0.06, 0, y0, -0.01);
        soft(M2.mat("marble"), w, 0.04, d, 0.012, 0, 0.8, 0);
        M2.box(w, 0.1, 0.02, 0, 0.84, -d / 2 + 0.01);
        for (const s2 of [-1, 1]) {
          for (const q of [-1, 1]) front(M2, "petrol", s2 * 0.74 + q * 0.165, y0 + 0.03, f - 0.01, 0.32, 0.54, [-q * 0.12], 0.8);
        }
        for (const [y, h] of [[0.23, 0.17], [0.41, 0.17], [0.59, 0.18]]) front(M2, "petrol", 0, y, f - 0.01, 0.78, h, [-0.2, 0.2]);
        for (const s2 of [-1, 1]) M2.at(s2 * 0.6, 0.84, 0.03, 0, () => {
          M2.mat("porcelain").lathe([[0, 0], [0.09, 0], [0.1, 0.01], [0.15, 0.05], [0.19, 0.11], [0.205, 0.165], [0.2, 0.172], [0.192, 0.165], [0.175, 0.11], [0.135, 0.055], [0.08, 0.03], [0, 0.024]], 32);
          M2.mat("gold").lathe([[0, 0.025], [0.022, 0.025], [0.02, 0.031], [0, 0.031]], 12);
          M2.lathe([[0, 0], [0.028, 0], [0.026, 0.01], [0.014, 0.016], [0.013, 0.24]], 12, 0, 0, -0.235);
          M2.tube([[0, 0.23, -0.235], [0, 0.27, -0.225], [0, 0.285, -0.18], [0, 0.28, -0.12], [0, 0.25, -0.09]], 0.012, 8);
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
        for (const s2 of [-1, 1]) M2.at(s2 * (w / 2 - 5e-3), 0.66, 0.02, s2 * T8, () => {
          M2.mat("gold");
          for (const x of [-0.17, 0.17]) M2.tube([[x, 0, -0.025], [x, 0, 0], [x, 0, 0.03]], 7e-3, 6);
          M2.tube([[-0.19, 0, 0.03], [0, 0, 0.03], [0.19, 0, 0.03]], 8e-3, 8);
          M2.at(0, 0, 0.03, 0, () => towel(M2, "terry", 0.28, 0.32, 0.26, 0.014));
        });
      },
      mirror(M2, it) {
        M2.at(0, it.h / 2, -0.033, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, "mirror"));
      },
      sconce(M2) {
        M2.at(0, 0.12, -0.08, 0, () => {
          M2.mat("gold").at(0, 0, 0, 0, () => M2.tilt(0, T8, () => M2.lathe([[0, 0], [0.05, 0], [0.048, 0.012], [0.02, 0.02], [0, 0.022]], 18)));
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
        M2.mat("linen").lathe([[0.45, 0.05], [0.5, 0.07], [0.515, 0.12], [0.515, 0.33], [0.53, 0.35], [0.53, 0.38], [0.49, 0.43], [0.36, 0.455], [0.16, 0.465], [0, 0.465]], 40);
        M2.mat("gold").lathe([[0.517, 0.327], [0.527, 0.334], [0.517, 0.341]], 40);
        soft(M2.mat("gold"), 0.44, 0.014, 0.3, 6e-3, -0.05, 0.466, 0.02);
        candle(M2, 0.06, 0.48, 0.08, 0.1);
        M2.at(-0.14, 0.48, 0, 0.3, () => book2(M2, "book5", 0.17, 0.025, 0.23));
        M2.mat("porcelain").lathe([[0, 0], [0.03, 0], [0.045, 0.05], [0.03, 0.11], [0.017, 0.14], [0.024, 0.155], [0.014, 0.14]], 14, 0.07, 0.48, -0.06);
        M2.mat("hedge").tube([[0.07, 0.6, -0.06], [0.075, 0.72, -0.055], [0.1, 0.82, -0.04]], 3e-3, 4);
        M2.mat("petalB");
        for (const [x, y, z] of [[0.1, 0.82, -0.04], [0.082, 0.76, -0.05], [0.07, 0.71, -0.075]]) M2.ball(0.022, 8, x, y, z, 0.8);
      },
      chandelier(M2) {
        M2.at(0, 1.2, 0, 0, () => chandelier(M2, 0.42, 6, 0.52));
      },
      // Римские шторы, подобранные к верху окна.
      blinds(M2) {
        for (const [x, z, ry] of windowsOf7) M2.at(x, 0, z, ry, () => {
          M2.mat("trim").box(1.42, 0.05, 0.05, 0, 2.7, 0.055);
          M2.mat("bedSilk").surface((s2, t) => {
            const y = 2.72 - (1 - t) * 0.6, q = (1 - t) * 3.4, f = q > 1 ? (q - 1) % 1 : 0;
            return [(s2 - 0.5) * 1.38, y - 0.012 * Math.sin(s2 * Math.PI) * (1 - t), 0.075 + 0.05 * Math.sin(Math.PI * f) * Math.min(1, q - 0.5)];
          }, 6, 36, 1.38, 0.6);
          M2.mat("bedSilk").box(1.38, 0.02, 0.02, 0, 2.105, 0.075);
        });
      },
      panels(M2) {
        const o = { mat: "bathTile", cap: "marbleBand", h: 1.2, low: 0.622, frames: false };
        M2.at(0, 0, -8.925, 0, () => dado(M2, 3.7, 12.05, [5.9, 9.9], o));
        M2.at(0, 0, -0.1, Math.PI, () => dado(M2, -10.44, -3.7, [], o));
        M2.at(12.05, 0, 0, -T8, () => dado(M2, -8.925, -1.74, [-6.4, -2.6], o));
        M2.at(3.7, 0, 0, T8, () => {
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
      { id: "bath-basins", title: "Раковины и зеркало", at: [6.3, -4.4], look: [4, UP4 + 1.15, -1.9], sees: "washstand" }
    ],
    loci: [
      { id: "bath-1", title: "Банкетка у окон", at: [7.9, UP4 + 0.95, -8.4], view: "bath" },
      { id: "bath-2", title: "Ванна", at: [9.9, UP4 + 1, -6.1], view: "bath" },
      { id: "bath-3", title: "Душевая", at: [10.8, UP4 + 1.55, -1.9], view: "bath" },
      { id: "bath-4", title: "Стеллаж с полотенцами", at: [5.75, UP4 + 1.5, -0.75], view: "bath-basins" },
      { id: "bath-5", title: "Раковины", at: [4.35, UP4 + 1.3, -2.75], view: "bath-basins" }
    ]
  };

  // src/rooms/garden.js
  var PI = Math.PI;
  var CZ2 = -28.5;
  var GX = 12.5;
  var OB = -35.4;
  var G3 = -0.75;
  var POOL = PITS.find((p) => p.id === "pool");
  var PW = POOL.x1 - POOL.x0;
  var PD = POOL.z1 - POOL.z0;
  var PX = (POOL.x0 + POOL.x1) / 2;
  var DEEP = -1.45;
  var WATER = -0.1;
  var DECK = { x0: -19.3, x1: -5.4, z0: -34.3, z1: -24.9 };
  var POOL_LIGHTS = [[POOL.x0, CZ2, PI / 2], [PX - 2, POOL.z0, 0], [PX + 2, POOL.z0, 0]];
  var COL_R = 2.45;
  var polar = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];
  function hedgeRun(M2, path, w, h, y = 0, closed = false, mat = "boxwood") {
    const a = w / 2, k = Math.min(0.07, w * 0.22);
    M2.mat(mat).molding([[a, 0], [a + 0.01, h * 0.5], [a, h - k], [a - k, h], [k - a, h], [-a, h - k], [-a - 0.01, h * 0.5], [-a, 0]], path, y, closed, 0.5);
    if (!closed) for (const [p, q] of [[path[0], path[1]], [path[path.length - 1], path[path.length - 2]]]) {
      const d = [p[0] - q[0], p[1] - q[1]], l = Math.hypot(...d), s2 = [-d[1] / l * a, d[0] / l * a];
      M2.quad([p[0] - s2[0], y, p[1] - s2[1]], [p[0] - s2[0], y + h - k * 0.5, p[1] - s2[1]], [p[0] + s2[0], y + h - k * 0.5, p[1] + s2[1]], [p[0] + s2[0], y, p[1] + s2[1]]);
    }
  }
  function coarse(M2, fn, step2 = 0.8) {
    const t = M2.tess;
    M2.tess = step2;
    fn();
    M2.tess = t;
  }
  function card(M2, c, U, V, s2, N) {
    const b = M2.batch(), at = (x, y, n2 = N) => M2.v(b, c.map((v, j) => v + (U[j] * x + V[j] * y) * s2), n2, (x + 1) / 2, (y + 1) / 2);
    if (!M2.matId.startsWith("bloom")) {
      const i = at(-1, -1), j = at(1, -1), k = at(1, 1), l = at(-1, 1);
      b.idx.push(i, j, k, i, k, l);
      return;
    }
    const o = at(0, 0), rim = [0, 1, 2, 3, 4].map((i) => {
      const x = Math.sin(i * 1.2566), y = Math.cos(i * 1.2566);
      return at(x * 0.6, y * 0.6, N.map((v, j) => v * 0.5 + (U[j] * x + V[j] * y) * 1.2));
    });
    const up = N[0] * (U[1] * V[2] - U[2] * V[1]) + N[1] * (U[2] * V[0] - U[0] * V[2]) + N[2] * (U[0] * V[1] - U[1] * V[0]) > 0 ? 1 : 0;
    for (let i = 0; i < 5; i++) b.idx.push(o, rim[(i + up) % 5], rim[(i + 1 - up) % 5]);
  }
  function shell2(M2, mat, c, r, n2, size, seed, low = -0.15) {
    const rnd = seeded(seed);
    M2.mat(mat);
    if (mat.startsWith("bloom")) n2 = Math.round(n2 * 1.25);
    for (let i = 0; i < n2; i++) {
      const u = low + (1 - low) * rnd(), a = rnd() * 6.283, s2 = Math.sqrt(1 - u * u), k = 0.82 + 0.2 * rnd(), d = [s2 * Math.cos(a), u, s2 * Math.sin(a)], p = d.map((v, j) => c[j] + v * r[j] * k), h = size * (0.7 + 0.6 * rnd()) / 2;
      const q = rnd() * 6.283, e = rnd() * 1.2 - 0.6, U = [Math.cos(q), 0, Math.sin(q)], V = [-Math.sin(q) * Math.sin(e), Math.cos(e), Math.cos(q) * Math.sin(e)], N = [d[0] / r[0], d[1] / r[1] + 0.4, d[2] / r[2]];
      card(M2, p, U, V, h, N);
    }
  }
  function shrub(M2, x, z, r, h, leaf2, bloom, seed, nl = 70, nb = 34, y = 0) {
    shell2(M2, leaf2, [x, y + h * 0.42, z], [r, h * 0.5, r], nl, 0.26, seed, -0.7);
    if (bloom) shell2(M2, bloom, [x, y + h * 0.44, z], [r * 1.04, h * 0.53, r * 1.04], nb, 0.15, seed + 1, -0.2);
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
        card(M2, [x + (rnd() - 0.5) * 0.14, k * (0.85 + 0.2 * rnd()), z + (rnd() - 0.5) * 0.14], [Math.cos(w), e, Math.sin(w)], [-Math.sin(w) * 0.8, 0.6, Math.cos(w) * 0.8], size * (0.3 + 0.2 * rnd()), [0, 1, 0]);
      }
    }
  }
  function pot2(M2, r, h, mat = "terracottaPot") {
    M2.mat(mat).lathe([[0, 0], [r * 0.66, 0], [r * 0.7, 0.03], [r * 0.7, 0.05], [r * 0.64, 0.06], [r * 0.86, h * 0.68], [r * 0.93, h * 0.7], [r * 0.93, h * 0.75], [r * 0.88, h * 0.77], [r * 0.9, h - 0.06], [r, h - 0.05], [r, h], [r * 0.86, h], [r * 0.84, h - 0.05]], 16);
    M2.mat("soil").lathe([[r * 0.85, h - 0.05], [0, h - 0.035]], 14);
    return h - 0.05;
  }
  function citrus(M2, seed, H2 = 1.95, r = 0.3, fruit = "orange") {
    const y = pot2(M2, r, 0.5), c = H2 - 0.46, R2 = 0.43;
    M2.mat("bark").tube([[0, y - 0.02, 0], [0.02, (y + c) / 2, 0.01], [0, c - 0.1, 0]], [0.028, 0.024, 0.018], 7);
    crown(M2, "leafCitrus", [0, c, 0], [R2 * 0.86, R2 * 0.86, R2 * 0.86], 130, 0.2, seed);
    const q = seeded(seed + 5);
    M2.mat(fruit);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + q(), v = -0.5 + 1.2 * q(), s2 = Math.sqrt(1 - v * v) * R2 * 0.98;
      M2.ball(0.036, 6, Math.cos(a) * s2, c + v * R2 * 0.95, Math.sin(a) * s2);
    }
  }
  function lampPost(M2, h = 1.95) {
    M2.mat("limestone").box(0.3, 0.12, 0.3);
    M2.mat("iron").lathe([[0.09, 0.12], [0.08, 0.2], [0.045, 0.26], [0.055, 0.42], [0.034, 0.5], [0.026, h - 0.22], [0.05, h - 0.16], [0.03, h - 0.1], [0.075, h], [0, h]], 12);
    M2.at(0, h, 0, 0, () => lantern(M2));
  }
  function lantern(M2, k = 1) {
    const v = (r, i, y) => {
      const a = i * PI / 3;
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
    M2.mat("bulb").lathe([[0, 0.03], [0.026, 0.07], [0.03, 0.13], [0.012, 0.2], [0, 0.22]].map((p) => p.map((q) => q * k)), 10);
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
    M2.mat("limestone").lathe([[0, 0], [0.17, 0], [0.17, 0.05], [0.08, 0.1], [0.075, 0.16], [0.13, 0.19], [0.23, 0.26], [0.27, 0.36], [0.255, 0.44], [0.32, 0.47], [0.33, 0.5], [0.28, 0.5], [0.25, 0.45], [0, 0.45]].map((p) => p.map((q) => q * k)), 16);
    shell2(M2, "leafRose", [0, 0.52 * k, 0], [0.27 * k, 0.2 * k, 0.27 * k], 46, 0.17 * k, seed, -0.35);
    blooms.forEach((b, i) => shell2(M2, b, [0, 0.55 * k, 0], [0.3 * k, 0.24 * k, 0.3 * k], 22, 0.12 * k, seed + 1 + i, -0.25));
  }
  var columns = Array.from({ length: 8 }, (_, i) => {
    const [x, z] = polar(COL_R, (i + 0.5) * PI / 4);
    return { id: "gazebo-col-" + i, x: GX + x, z: CZ2 + z, w: 0.4, d: 0.4, h: 3.2, round: true };
  });
  var seats = [0, 1, 2].map((i) => {
    const a = (90 + 45 * i) * PI / 180, [x, z] = polar(1.88, a);
    return { id: "gazebo-seat-" + i, x: GX + x, z: CZ2 + z, ry: a, w: 1.36, d: 0.46, h: 0.56 };
  });
  var exedra = Array.from({ length: 9 }, (_, i) => {
    const a = PI + (i - 4) * 0.4, [x, z] = polar(3.75, a);
    return { id: "exedra-" + i, x, z: OB + z, ry: a, w: 1.32, d: 0.6, h: 2.2 };
  });
  var PARTERRE = { w: 6.6, d: 5.4, x: 5.35, z: -21.6 };
  var garden_default2 = {
    zone: "garden",
    text: "Ось от террасы идёт через партер к солнечным часам и обелиску. На запад от часов — бассейн, на восток — беседка под медным куполом.",
    items: [
      // партер
      ...[-1, 1].map((s2) => ({ id: "parterre-" + (s2 < 0 ? "w" : "e"), title: "Партер", type: "parterre", x: s2 * PARTERRE.x, z: PARTERRE.z, w: PARTERRE.w, d: PARTERRE.d, h: 0.5, side: s2 })),
      ...[-1, 1].map((s2) => ({ id: "garden-urn-" + (s2 < 0 ? "w" : "e"), title: "Ваза на тумбе", type: "pedestal", x: s2 * 1.72, z: -18.25, w: 0.62, d: 0.62, h: 1.65, seed: 300 + s2 * 9 })),
      // круг
      { id: "sundial", title: "Солнечные часы", type: "sundial", x: 0, z: CZ2, w: 2.1, d: 2.1, h: 1.2, round: true },
      ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b], i) => ({ id: "garden-citrus-" + i, title: "Апельсин в кадке", type: "citrus", x: a * 2.35, z: CZ2 + b * 2.35, w: 0.62, d: 0.62, h: 1.95, round: true, seed: 320 + i })),
      // бассейн
      { id: "pool", title: "Бассейн", type: "pool", x: PX, z: CZ2, w: PW, d: PD, h: 0.08, solid: false },
      { id: "pool-deck", type: "deck", x: (DECK.x0 + DECK.x1) / 2, z: (DECK.z0 + DECK.z1) / 2, w: DECK.x1 - DECK.x0, d: DECK.z1 - DECK.z0, h: 0.04, solid: false },
      ...[-1, 1].map((s2) => ({ id: "lounger-" + (s2 < 0 ? "w" : "e"), title: "Шезлонг", type: "lounger", x: PX + s2 * 1.35, z: -32.75, w: 0.74, d: 2, h: 0.95, y: 0.04 })),
      { id: "parasol", title: "Зонт", type: "parasol", x: PX, z: -33.35, y: 0.04, w: 0.5, d: 0.5, h: 2.75, round: true },
      { id: "pool-table", title: "Столик у бассейна", type: "pooltable", x: PX, z: -32.45, y: 0.04, w: 0.5, d: 0.5, h: 0.7, round: true },
      { id: "pool-ring", title: "Каменное кольцо", type: "ring", x: -20.4, z: CZ2, ry: PI / 2, w: 1.5, d: 0.6, h: 2.35 },
      { id: "pool-hedge-w", type: "screen", x: -21.7, z: CZ2, ry: PI / 2, w: 9.4, d: 0.7, h: 1.9 },
      { id: "pool-hedge-n", type: "screen", x: PX - 0.6, z: -35.2, w: 12.2, d: 0.6, h: 1.15 },
      // беседка
      { id: "gazebo", title: "Беседка", type: "gazebo", x: GX, z: CZ2, w: 6.4, d: 6.4, h: 6, solid: false },
      ...columns,
      ...seats,
      { id: "gazebo-beds", type: "gazebobeds", x: GX, z: CZ2, w: 9, d: 9, h: 1, solid: false },
      // конец оси
      { id: "obelisk", title: "Обелиск", type: "obelisk", x: 0, z: OB, w: 1.15, d: 1.15, h: 4.9 },
      { id: "exedra", type: "exedra", x: 0, z: OB, w: 8, d: 8, h: 2.2, solid: false },
      ...exedra,
      ...[-1, 1].map((s2) => ({ id: "garden-bench-" + (s2 < 0 ? "w" : "e"), title: "Скамья у обелиска", type: "bench", x: s2 * 2.35, z: OB - 1.35, ry: -s2 * 1.05, w: 1.5, d: 0.46, h: 0.47 })),
      // фонари и цветники у дома
      ...[[-1.85, -25.2], [1.85, -25.2], [-6, -31.9], [9.3, -30.2], [-14.1, -18.3], [14.1, -18.3]].map(([x, z], i) => ({ id: "garden-lamp-" + i, title: "Фонарь", type: "post", x, z, w: 0.3, d: 0.3, h: 2.4 })),
      ...[-1, 1].map((s2) => ({ id: "house-bed-" + (s2 < 0 ? "w" : "e"), title: "Гортензии", type: "housebed", x: s2 * 10.75, z: -10.25, w: 3.2, d: 1.2, h: 1.1, seed: 360 + s2 * 10 })),
      ...[-1, 1].map((s2) => ({ id: "rose-bed-" + (s2 < 0 ? "w" : "e"), title: "Розы у террасы", type: "rosebed", x: s2 * 5.7, z: -13.4, w: 6.2, d: 0.95, h: 0.9, seed: 380 + s2 * 10 }))
    ],
    build: {
      // Квадрат в самшитовой раме: четыре треугольника цветов вокруг стриженого конуса.
      parterre(M2, it) {
        const a = it.w / 2, b = it.d / 2, i0 = a - 0.18, k0 = b - 0.18, R2 = 1.02, s2 = it.side;
        M2.tess = 0.6;
        M2.mat("gravelPale").box(it.w, 0.03, it.d, 0, 0, 0, "t");
        M2.tess = 0.28;
        hedgeRun(M2, [[-i0, -k0], [i0, -k0], [i0, k0], [-i0, k0]], 0.34, 0.4, 0, true);
        hedgeRun(M2, Array.from({ length: 20 }, (_, i) => polar(R2, i / 20 * 2 * PI)), 0.3, 0.36, 0, true);
        for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const l = Math.hypot(i0, k0), r = (R2 + 0.12) / l;
          hedgeRun(M2, [[x * i0 * r, z * k0 * r], [x * (i0 - 0.12), z * (k0 - 0.1)]], 0.28, 0.34);
          M2.mat("boxwood").ball(0.34, 16, x * i0, 0.52, z * k0);
        }
        M2.mat("boxwood").lathe([[0.62, 0.06], [0.66, 0.16], [0.5, 0.75], [0.2, 1.62], [0.1, 1.74]], 18);
        M2.ball(0.23, 14, 0, 1.92, 0);
        for (const [q, blooms] of [[0, ["bloomRose", "bloomRose", "bloomWhite"]], [1, ["bloomWhite", "bloomLilac"]], [2, ["bloomRose", "bloomWhite", "bloomWhite"]], [3, ["bloomLilac", "bloomWhite"]]]) flowers(M2, (r) => {
          for (; ; ) {
            const x = (r() * 2 - 1) * (i0 - 0.34), z = (r() * 2 - 1) * (k0 - 0.34), u = x / i0, v = z / k0, side = Math.abs(u) > Math.abs(v) ? u > 0 ? 0 : 2 : v > 0 ? 1 : 3;
            if (side === q && Math.hypot(x, z) > R2 + 0.32 && Math.abs(Math.abs(u) - Math.abs(v)) > 0.13) return [x, z];
          }
        }, 95, 0.42, blooms, 400 + q * 7 + s2 * 40);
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
        M2.mat("limestone").lathe([[0.3, 0.08], [0.3, 0.2], [0.24, 0.23], [0.15, 0.3], [0.12, 0.42], [0.17, 0.62], [0.16, 0.7], [0.1, 0.82], [0.11, 0.88], [0.2, 0.92], [0.24, 0.96], [0.24, 1.02], [0, 1.02]], 24);
        M2.at(0, 1.02, 0, 0, () => {
          M2.mat("bronze").lathe([[0.2, 0], [0.2, 0.012], [0.17, 0.016], [0, 0.016]], 30);
          for (let i = 0; i < 12; i++) M2.at(0, 0.016, 0, i * PI / 6, () => M2.box(6e-3, 4e-3, 0.035, 0, 0, 0.15, "lrtkf"));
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
        const a = PW / 2, b = PD / 2, t = 0.55, X = M2.cuts(-a, a, [], t), Z = M2.cuts(-b, b, [], t), low = -0.32;
        M2.tess = t;
        const wall3 = (p, q) => {
          M2.mat("poolTile").quad([p[0], DEEP, p[1]], [q[0], DEEP, q[1]], [q[0], low, q[1]], [p[0], low, p[1]]);
          M2.mat("poolBand").quad([p[0], low, p[1]], [q[0], low, q[1]], [q[0], 0.02, q[1]], [p[0], 0.02, p[1]]);
        };
        wall3([-a, -b], [a, -b]);
        wall3([a, -b], [a, b]);
        wall3([a, b], [-a, b]);
        wall3([-a, b], [-a, -b]);
        M2.mat("poolTile").grid([0, DEEP, 0], [1, 0, 0], [0, 0, -1], X, Z);
        M2.mat("poolBand");
        const e = 0.6, f = 0.12;
        for (const s2 of [-1, 1]) {
          M2.box(2 * (a - e), 4e-3, f, 0, DEEP, s2 * (b - e), "t");
          M2.box(f, 4e-3, 2 * (b - e) - f, s2 * (a - e), DEEP, 0, "t");
        }
        for (let i = 0; i < 4; i++) {
          const w = 0.32 * (4 - i), y2 = -0.36 - 0.27 * (3 - i), d = 2.6 + 0.5 * (3 - i);
          M2.mat("poolTile").box(w, y2 - DEEP, d, a - w / 2, DEEP, 0, "lkft");
          M2.mat("poolBand").box(0.05, 4e-3, d, a - w + 0.03, y2, 0, "t");
        }
        M2.mat("limestone");
        const c = 0.36, o = 0.05, h = 0.06, y = 0.02;
        for (const s2 of [-1, 1]) {
          M2.box(PW + 2 * (c - o), h, c, 0, y, s2 * (b + c / 2 - o));
          M2.box(c, h, PD - 2 * o, s2 * (a + c / 2 - o), y, 0, "lrbt");
        }
        M2.mat("bronze");
        for (const s2 of [-1, 1]) M2.tube([[a + 0.22, 0.06, s2 * 0.95], [a + 0.2, 0.5, s2 * 0.95], [a + 0.12, 0.62, s2 * 0.95], [a - 0.04, 0.66, s2 * 0.95], [a - 0.24, 0.58, s2 * 0.95], [a - 1, 0.1, s2 * 0.95], [a - 1.12, -0.12, s2 * 0.95], [a - 1.12, -1.2, s2 * 0.95]], 0.016, 8);
        for (const [x, z, q] of POOL_LIGHTS) M2.at(x - PX, -0.62, z - CZ2, q, () => M2.tilt(0, PI / 2, () => {
          M2.mat("bronze").lathe([[0.13, 0], [0.13, 0.02], [0.095, 0.03]], 18);
          M2.mat("bulb").lathe([[0.095, 0.022], [0.05, 0.034], [0, 0.036]], 16);
        }));
        M2.mat("poolWater").grid([0, WATER, 0], [1, 0, 0], [0, 0, -1], X, Z);
        M2.tess = 0.28;
      },
      deck(M2, it) {
        const x0 = it.x - it.w / 2, z1 = it.z + it.d / 2, y = 0.035;
        const us = M2.cuts(0, it.w, [POOL.x0 - x0, POOL.x1 - x0], 0.7), vs = M2.cuts(0, it.d, [z1 - POOL.z1, z1 - POOL.z0], 0.7);
        M2.mat("travertine").grid([-it.w / 2, y, it.d / 2], [1, 0, 0], [0, 0, -1], us, vs, (u, v) => {
          const x = x0 + u, z = z1 - v;
          return x > POOL.x0 && x < POOL.x1 && z > POOL.z0 && z < POOL.z1;
        });
        M2.mat("limestone").molding([[0, 0], [0, 0.05], [-0.14, 0.05], [-0.14, 0.03]], [[it.w / 2, it.d / 2], [it.w / 2, -it.d / 2], [-it.w / 2, -it.d / 2], [-it.w / 2, it.d / 2]].reverse(), 0, true, 0.8);
      },
      lounger(M2) {
        M2.mat("teak");
        for (const s2 of [-1, 1]) {
          M2.box(0.06, 0.07, 1.96, s2 * 0.33, 0.24, 0);
          for (const z of [-0.8, 0.8]) M2.box(0.055, 0.24, 0.055, s2 * 0.33, 0, z);
        }
        for (let i = 0; i < 9; i++) M2.box(0.6, 0.025, 0.085, 0, 0.275, 0.92 - i * 0.145, "lrtkf");
        M2.mat("canvas").rbox(0.62, 0.09, 1.3, 0.035, 0, 0.3, 0.32, 0.01, 2);
        M2.at(0, 0.32, -0.3, 0, () => M2.tilt(0, -0.98, () => {
          M2.mat("teak").box(0.62, 0.74, 0.03, 0, 0, -0.06);
          M2.mat("canvas").rbox(0.62, 0.76, 0.09, 0.035, 0, 0, 0, 0, 2);
          M2.mat("canvasStripe").rbox(0.46, 0.2, 0.1, 0.045, 0, 0.5, 0.07, 0, 2);
        }));
        M2.mat("teak").tube([[0, 0.26, -0.72], [0, 0.45, -0.74], [0, 0.62, -0.76]], 0.02, 6);
        M2.mat("canvasStripe").rbox(0.63, 0.03, 0.42, 0.012, 0, 0.385, 0.7);
      },
      parasol(M2) {
        M2.mat("limestone").lathe([[0.25, 0], [0.25, 0.06], [0.1, 0.1], [0.05, 0.16], [0, 0.16]], 20);
        M2.mat("teak").cyl(0.024, 0.02, 2.6, 10, 0, 0.1, 0);
        M2.ball(0.035, 10, 0, 2.72, 0);
        for (let i = 0; i < 8; i++) {
          const a = i * PI / 4;
          M2.mat(i & 1 ? "parasolB" : "parasol").lathe([[1.5, 2], [1.52, 2.14], [0.8, 2.44], [0.05, 2.68]], 3, 0, 0, 0, a, a + PI / 4);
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
        for (const [x, z] of [[0.08, 0.1], [0.12, -0.05]]) M2.lathe([[0, 0], [0.026, 0], [0.032, 0.1]], 10, x, 0.45, z);
        M2.mat("canvasCoral").box(0.17, 0.025, 0.12, -0.02, 0.45, -0.14);
      },
      // Кольцо из тёсаного камня: сквозь него с дорожки виден кусок изгороди.
      ring(M2) {
        M2.mat("limestone").box(1, 0.5, 0.56);
        M2.box(1.12, 0.08, 0.62, 0, 0.5, 0);
        M2.box(0.5, 0.1, 0.34, 0, 0.58, 0);
        M2.mat("marble").tube(Array.from({ length: 36 }, (_, i) => {
          const a = i / 36 * 2 * PI;
          return [Math.sin(a) * 0.62, 1.48 + Math.cos(a) * 0.62 + 0, 0.05 * Math.sin(2 * a)];
        }), Array.from({ length: 36 }, (_, i) => 0.15 + 0.045 * Math.cos(i / 36 * 2 * PI + PI)), 14, true);
      },
      screen(M2, it) {
        hedgeRun(M2, [[-it.w / 2 + 0.05, 0], [it.w / 2 - 0.05, 0]], it.d - 0.06, it.h, 0, false, "hedge");
      },
      // Ротонда: восемь тосканских колонн, антаблемент и медный купол, сходящийся к шишке.
      gazebo(M2) {
        const H2 = 2.75, y0 = 0.1, yt = y0 + H2;
        M2.mat("limestone").lathe([[3.2, 0], [3.2, 0.05], [2.95, 0.05], [2.95, y0], [2.2, y0]], 48);
        M2.mat("marbleBand").lathe([[2.2, y0], [2.06, y0]], 48);
        M2.mat("travertine").lathe([[2.06, y0], [1.4, y0], [0.72, y0]], 40);
        M2.mat("marbleBand").lathe([[0.72, y0], [0.62, y0]], 36);
        M2.mat("marble").lathe([[0.62, y0], [0, y0]], 32);
        M2.mat("limestone");
        for (const c of columns) M2.at(c.x - GX, y0, c.z - CZ2, Math.atan2(c.x - GX, c.z - CZ2), () => {
          M2.box(0.46, 0.08, 0.46);
          M2.lathe([[0.215, 0.08], [0.225, 0.12], [0.2, 0.16], [0.175, 0.19], [0.17, 0.95], [0.145, H2 - 0.26], [0.16, H2 - 0.24], [0.145, H2 - 0.2], [0.145, H2 - 0.15], [0.2, H2 - 0.08]], 18);
          M2.box(0.44, 0.08, 0.44, 0, H2 - 0.08, 0);
        });
        M2.lathe([[2.2, yt + 0.62], [2.2, yt], [2.7, yt], [2.7, yt + 0.16], [2.73, yt + 0.18], [2.73, yt + 0.38], [2.8, yt + 0.42], [2.96, yt + 0.48], [2.96, yt + 0.55], [3.02, yt + 0.62], [2.72, yt + 0.66], [2.72, yt + 0.76], [2.6, yt + 0.76]], 56);
        const yd = yt + 0.74, D2 = (t) => [2.62 * Math.cos(t * PI / 2) ** 0.92, yd + 1.85 * Math.sin(t * PI / 2)];
        M2.mat("patina").lathe([...Array.from({ length: 12 }, (_, i) => D2(i / 12)), [0.2, yd + 1.85]], 48);
        for (let i = 0; i < 16; i++) {
          const [x, z] = polar(1, i * PI / 8);
          M2.tube([0, 0.2, 0.4, 0.6, 0.8, 0.94].map((t) => {
            const [r, y] = D2(t);
            return [x * (r + 0.01), y + 0.01, z * (r + 0.01)];
          }), 0.026, 5);
        }
        M2.mat("limestone").lathe([[0.27, yd + 1.79], [0.29, yd + 1.87], [0.14, yd + 1.91], [0.1, yd + 1.99], [0.17, yd + 2.09], [0.16, yd + 2.21], [0.05, yd + 2.35], [0, yd + 2.37]], 18);
        M2.mat("domeSky").lathe([...Array.from({ length: 9 }, (_, i) => [2.2 * Math.sin(i / 8 * PI / 2), yt + 0.5 + 1.25 * Math.cos(i / 8 * PI / 2)])], 40);
        M2.mat("gold").lathe([[0.3, yt + 1.71], [0.24, yt + 1.68], [0, yt + 1.66]].reverse(), 20);
        M2.mat("iron").tube([[0, yt + 1.7, 0], [0, yt + 0.9, 0], [0, yt + 0.02, 0]], 8e-3, 5);
        M2.at(0, yt - 0.42, 0, 0, () => lantern(M2, 1.1));
        const a0 = 68 * PI / 180, a1 = 202 * PI / 180;
        M2.mat("limestone").lathe([[1.68, 0.46], [2.08, 0.46], [2.1, 0.48], [2.1, 0.52], [2.08, 0.54], [1.66, 0.54], [1.64, 0.52], [1.64, 0.48], [1.68, 0.46]], 28, 0, 0, 0, a0, a1);
        for (let i = 0; i < 7; i++) {
          const a = a0 + 0.06 + (a1 - a0 - 0.12) * i / 6, [x, z] = polar(1.87, a);
          M2.at(x, y0, z, a, () => M2.box(0.14, 0.38, 0.34, 0, 0, 0, "lrkf"));
        }
        for (const a of [a0, a1]) {
          const [x, z] = polar(1.87, a);
          M2.at(x, 0.462, z, a, () => M2.box(0.03, 0.08, 0.44));
        }
        M2.at(...[polar(1.86, 1.9)].map(([x, z]) => [x, 0.54, z])[0], 1.9 + PI, () => cushions(M2));
        M2.at(...[polar(1.86, 2.9)].map(([x, z]) => [x, 0.54, z])[0], 2.9 + PI, () => cushions(M2, "canvasCoral"));
      },
      gazebobeds(M2) {
        let k = 0;
        for (const [a, b] of [[24, 243], [297, 336]]) {
          const A = a * PI / 180, B = b * PI / 180, n2 = Math.round((B - A) * 3.95 / 0.95), p = Array.from({ length: Math.round((B - A) * 8) + 1 }, (_, i, q) => polar(4.45, A + (B - A) * i / Math.round((B - A) * 8)));
          hedgeRun(M2, p, 0.26, 0.32);
          M2.mat("soil").lathe([[4.36, 0.03], [3.3, 0.03]], Math.round((B - A) * 10), 0, 0, 0, A, B);
          for (let i = 0; i < n2; i++) {
            const t = A + (B - A) * (i + 0.5) / n2, [x, z] = polar(3.88, t);
            shrub(M2, x, z, 0.46, i % 3 ? 0.72 : 0.95, "leafRose", ["bloomWhite", "bloomRose", "bloomWhite", "bloomLilac"][k++ % 4], 500 + k * 3, 34, 22);
          }
        }
        for (const i of [0, 5]) {
          const [x, z] = polar(COL_R, (i + 0.5) * PI / 4), r = seeded(560 + i);
          for (let j = 0; j < 7; j++) shell2(M2, "leafRose", [x + Math.cos(j * 1.9) * 0.16, 0.5 + j * 0.42, z + Math.sin(j * 1.9) * 0.16], [0.22, 0.28, 0.22], 16, 0.2, 570 + i * 10 + j, -0.9);
          for (let j = 0; j < 7; j++) shell2(M2, "bloomRose", [x + Math.cos(j * 1.9) * 0.17, 0.55 + j * 0.42 + r() * 0.1, z + Math.sin(j * 1.9) * 0.17], [0.25, 0.28, 0.25], 9, 0.13, 640 + i * 10 + j, -0.9);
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
          const a = i * PI / 2 + PI / 4;
          return [Math.sin(a) * r * 1.4142, y, Math.cos(a) * r * 1.4142];
        };
        M2.box(0.66, 0.06, 0.66, 0, 1.31, 0);
        for (let i = 0; i < 4; i++) {
          M2.quad(v(0.29, 1.37, i - 1), v(0.29, 1.37, i), v(0.19, 4.5, i), v(0.19, 4.5, i - 1));
          M2.quad(v(0.19, 4.5, i - 1), v(0.19, 4.5, i), v(2e-3, 4.86, i), v(2e-3, 4.86, i - 1));
        }
        M2.mat("bronze").at(0, 0.62, 0.41, 0, () => M2.tilt(0, PI / 2, () => M2.lathe([[0.24, 0], [0.24, 0.02], [0.19, 0.03], [0.17, 0.015], [0.05, 0.015], [0, 0.04]], 28)));
      },
      exedra(M2) {
        hedgeRun(M2, Array.from({ length: 29 }, (_, i) => polar(3.75, PI + (i / 14 - 1) * 1.78)), 0.62, 2.2, 0, false, "hedge");
        for (const s2 of [-1, 1]) {
          const [x, z] = polar(3.75, PI + s2 * 1.86);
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
        for (let i = 0; i < 4; i++) shrub(M2, -1.2 + i * 0.8, 0.12 * (r() - 0.5), 0.5, 0.9 + 0.15 * r(), "leafRose", i % 2 ? "bloomWhite" : "bloomBlue", it.seed + i * 3, 60, 34);
        hedgeRun(M2, [[-it.w / 2 + 0.1, -it.d / 2 + 0.1], [it.w / 2 - 0.1, -it.d / 2 + 0.1]], 0.2, 0.26);
      },
      rosebed(M2, it) {
        M2.mat("soil").box(it.w, 0.05, it.d, 0, 0, 0, "lrtkf");
        hedgeRun(M2, [[-it.w / 2 + 0.1, -it.d / 2 + 0.12], [it.w / 2 - 0.1, -it.d / 2 + 0.12]], 0.22, 0.28);
        for (let i = 0; i < 8; i++) shrub(M2, -2.7 + i * 0.77, 0.12, 0.4, i % 2 ? 0.62 : 0.8, "leafRose", ["bloomWhite", "bloomRose"][i % 2], it.seed + i * 3, 38, 26);
      }
    },
    lamps: [
      ...[[-1.85, -25.2], [1.85, -25.2], [-6, -31.9], [9.3, -30.2], [-14.1, -18.3], [14.1, -18.3]].map(([x, z], i) => ({ id: "garden-lamp-" + i, pos: [x, G3 + 2.08, z], color: [1, 0.74, 0.44], power: 1.1, r: 0.05 })),
      ...POOL_LIGHTS.map(([x, z, q], i) => ({ id: "pool-light-" + i, pos: [x + Math.sin(q) * 0.2, G3 - 0.62, z + Math.cos(q) * 0.2], color: [1, 0.86, 0.66], power: 1, r: 0.07 })),
      { id: "gazebo-lantern", pos: [GX, G3 + 2.6, CZ2], color: [1, 0.76, 0.48], power: 1.2, r: 0.06 }
    ],
    views: [
      { id: "garden", title: "Сад", at: [0, -34.1], look: [0, 1.5, -12], sees: "sundial" },
      { id: "garden-pool", title: "У бассейна", at: [-6.4, -24.75], look: [-13.3, -0.75, -30.4], sees: "pool" },
      { id: "garden-gazebo", title: "Перед беседкой", at: [5, -26.2], look: [12.4, 1.5, -28.7], sees: "gazebo" }
    ],
    loci: [
      { id: "garden-1", title: "Солнечные часы", at: [0, 0.65, CZ2], view: "garden" },
      { id: "garden-2", title: "Ступени бассейна", at: [-8, 0.35, CZ2], view: "garden-pool" },
      { id: "garden-3", title: "Шезлонг под зонтом", at: [PX + 1.35, 0.45, -32.6], view: "garden-pool" },
      { id: "garden-4", title: "Каменное кольцо", at: [-20.35, 0.75, CZ2], view: "garden-pool" },
      { id: "garden-5", title: "Скамья в беседке", at: [14.1, 0.3, -29.3], view: "garden-gazebo" }
    ]
  };
  function cushions(M2, mat = "canvasStripe") {
    M2.mat(mat).rbox(0.5, 0.07, 0.38, 0.03, 0, 0, 0, 0.01);
  }

  // src/rooms/terrace.js
  var PI2 = Math.PI;
  var W2 = -9.375;
  var TX = -5.75;
  var TZ = -11;
  var seat = [0, 1, 2, 3].map((i) => {
    const a = PI2 / 4 + i * PI2 / 2;
    return { id: "terrace-chair-" + i, title: "Садовый стул", type: "chair", x: TX + Math.sin(a) * 1.07, z: TZ + Math.cos(a) * 1.07, ry: a + PI2, w: 0.44, d: 0.48, h: 0.88 };
  });
  function wickerSeat(M2, w, cushion2 = "canvas", pillows = ["canvasStripe"], d = 0.8) {
    const a = w / 2, b = d / 2, r = 0.2, path = [[-a, b], [-a, -b + r], [-a + r * 0.3, -b + r * 0.3], [-a + r, -b], [a - r, -b], [a - r * 0.3, -b + r * 0.3], [a, -b + r], [a, b]], L = [0];
    for (let i = 1; i < path.length; i++) L.push(L[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const T11 = L[L.length - 1], at = (t) => {
      const q = Math.min(1, Math.max(0, t)) * T11;
      let i = 0;
      while (i < L.length - 2 && L[i + 1] < q) i++;
      const k = (q - L[i]) / (L[i + 1] - L[i]);
      return [path[i][0] + (path[i + 1][0] - path[i][0]) * k, path[i][1] + (path[i + 1][1] - path[i][1]) * k];
    };
    const top2 = (t) => {
      const z = at(t)[1], k = Math.min(1, Math.max(0, (b - z) / (d * 0.95)));
      return 0.56 + 0.22 * k * k * (3 - 2 * k);
    }, n2 = Math.round(T11 / 0.16);
    M2.mat("wickerPale");
    M2.surface((s2, t) => {
      const [x, z] = at(1 - s2);
      return [x, 0.06 + (top2(1 - s2) - 0.06) * t, z];
    }, n2, 3, T11, 0.8);
    M2.surface((s2, t) => {
      const [x, z] = at(s2), k = 0.94;
      return [x * k, 0.3 + (top2(s2) - 0.3) * t, z * k + 0.01];
    }, n2, 2, T11, 0.8);
    M2.tube(Array.from({ length: n2 + 1 }, (_, i) => {
      const [x, z] = at(i / n2);
      return [x * 0.97, top2(i / n2), z * 0.97];
    }), 0.028, 5);
    for (const s2 of [-1, 1]) {
      M2.tube([[s2 * a * 0.97, 0, b - 0.01], [s2 * a * 0.97, 0.3, b - 0.01], [s2 * a * 0.97, 0.57, b - 0.01]], 0.024, 5);
      M2.ball(0.03, 8, s2 * a * 0.97, 0.565, b - 0.01);
    }
    M2.box(w - 0.08, 0.2, 0.03, 0, 0.1, b - 0.05, "fk");
    M2.box(w - 0.08, 0.03, d - 0.08, 0, 0.29, 0, "t");
    const m = Math.max(1, Math.round((w - 0.14) / 0.68)), cw = (w - 0.14) / m;
    for (let i = 0; i < m; i++) {
      const x = -(w - 0.14) / 2 + cw * (i + 0.5);
      M2.mat(cushion2).rbox(cw - 0.015, 0.13, d - 0.12, 0.045, x, 0.31, 0.03, 0.025, 2);
      M2.at(x, 0.42, -b + 0.13, 0, () => M2.tilt(0, -0.2, () => M2.rbox(cw - 0.04, 0.4, 0.13, 0.055, 0, 0, 0, 0, 2)));
    }
    pillows.forEach((p, i) => M2.mat(p).at(pillows.length > 1 ? (i ? 1 : -1) * (a - 0.33) : 0.08, 0.45, -b + 0.27, i ? -0.25 : 0.2, () => M2.tilt(0, -0.32, () => M2.rbox(0.38, 0.36, 0.12, 0.055, 0, 0, 0, 0, 2))));
  }
  function climber(M2, w, h, seed, bloom = "bloomRose", nl = 190, nb = 170) {
    M2.mat("lath");
    const n2 = Math.round(w / 0.3), k = Math.round(h / 0.34);
    for (let i = 0; i <= n2; i++) M2.box(0.025, h, 0.02, -w / 2 + w * i / n2, 0, 0.035, "lrf", 1.4);
    for (let i = 0; i <= k; i++) M2.box(w + 0.06, 0.025, 0.018, 0, 0.12 + (h - 0.2) * i / k, 0.054, "tf", 1);
    const r = seeded(seed);
    M2.mat("bark");
    for (const s2 of [-1, 0, 1]) M2.tube([[s2 * 0.06, 0, 0.09], [s2 * w * 0.16, h * 0.3, 0.075], [s2 * w * 0.3 + 0.05, h * 0.62, 0.07], [s2 * w * 0.36, h * 0.92, 0.07]], [0.02, 0.014, 0.01, 5e-3], 5);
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
      { id: "terrace-table", title: "Накрытый стол", type: "table", x: TX, z: TZ, w: 1.16, d: 1.16, h: 0.74, round: true },
      ...seat,
      { id: "terrace-sofa", title: "Плетёный диван", type: "sofa", x: 5.9, z: -10.27, ry: PI2, w: 1.95, d: 0.84, h: 0.86 },
      { id: "terrace-armchair-w", title: "Плетёное кресло", type: "armchair", x: 4.15, z: -11.45, ry: PI2 / 2 + 0.12, w: 0.8, d: 0.8, h: 0.86 },
      { id: "terrace-armchair-e", title: "Плетёное кресло", type: "armchair", x: 7.38, z: -11.2, ry: -PI2 / 2, w: 0.8, d: 0.8, h: 0.86 },
      { id: "terrace-low", title: "Низкий столик", type: "low", x: 5.85, z: -11.45, w: 1.05, d: 0.56, h: 0.4 },
      ...[-1, 1].map((s2) => ({ id: "terrace-ball-" + (s2 < 0 ? "w" : "e"), title: "Самшит в кадке", type: "ball", x: s2 * 1.375, z: -9.8, w: 0.52, d: 0.52, h: 1.12, round: true })),
      ...[-1, 1].map((s2) => ({ id: "terrace-olive-" + (s2 < 0 ? "w" : "e"), title: "Олива", type: "olive", x: s2 * 8.18, z: -11.85, w: 0.66, d: 0.66, h: 2.2, round: true, seed: 700 + s2 })),
      ...[-2.4, 2.4, -8.8, 8.8].map((x, i) => ({ id: "terrace-urn-" + i, title: "Ваза с пеларгонией", type: "urn", x, z: -12.5, y: 0.96, w: 0.5, d: 0.5, h: 0.62, solid: false, seed: 710 + i * 5 })),
      ...[[-4.15, 1.4, "bloomRose"], [4.15, 1.4, "bloomRose"], [-7.9, 1.7, "bloomWhite"], [7.9, 1.7, "bloomWhite"]].map(([x, w, bloom], i) => ({ id: "terrace-roses-" + i, title: "Плетистая роза", type: "climber", x, z: W2 - 0.08, ry: PI2, w, d: 0.14, h: 2.9, bloom, seed: 740 + i * 3 })),
      ...[-1, 1].map((s2) => ({ id: "terrace-lantern-" + (s2 < 0 ? "w" : "e"), title: "Фонарь у двери", type: "sconce", x: s2 * 1.375, z: W2, y: 1.95, ry: PI2, w: 0.3, d: 0.3, h: 0.6, solid: false }))
    ],
    build: {
      table(M2) {
        M2.mat("marble").lathe([[0.56, 0.705], [0.58, 0.715], [0.58, 0.73], [0.565, 0.74], [0, 0.74]], 36);
        M2.lathe([[0, 0.705], [0.56, 0.705]], 36);
        M2.mat("ironWhite").lathe([[0.05, 0.06], [0.03, 0.2], [0.045, 0.34], [0.028, 0.5], [0.06, 0.66], [0.2, 0.7]], 14);
        for (let i = 0; i < 4; i++) M2.at(0, 0, 0, i * PI2 / 2, () => M2.tube([[0, 0.3, 0.03], [0, 0.2, 0.14], [0, 0.07, 0.24], [0, 0.02, 0.34]], [0.02, 0.018, 0.016, 0.02], 6));
        for (let i = 0; i < 4; i++) M2.at(0, 0.74, 0, PI2 / 4 + i * PI2 / 2, () => {
          M2.mat("canvasStripe").box(0.36, 3e-3, 0.27, 0, 0, 0.37, "lrtkf");
          M2.mat("porcelain").lathe([[0, 4e-3], [0.06, 4e-3], [0.1, 0.018], [0.098, 0.021], [0.06, 9e-3], [0, 9e-3]], 14, 0, 0, 0.36);
          M2.lathe([[0, 0], [0.022, 0], [0.036, 0.05], [0.034, 0.05], [0.02, 6e-3], [0, 6e-3]], 9, 0.02, 0.012, 0.36);
          M2.mat("gold").box(0.012, 3e-3, 0.16, 0.125, 4e-3, 0.36, "lrtkf");
          M2.mat("crystal").lathe([[0, 0], [0.025, 0], [0.03, 0.09]], 8, -0.13, 3e-3, 0.27);
        });
        M2.mat("porcelain").lathe([[0, 0.74], [0.05, 0.74], [0.055, 0.755], [0.12, 0.79], [0.14, 0.82], [0.135, 0.82], [0.11, 0.79], [0, 0.765]], 22);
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
          M2.tube([[x * 0.19, 0, -0.22], [x * 0.16, 0.24, -0.17], [x * 0.17, 0.45, -0.17], [x * 0.185, 0.66, -0.2], [x * 0.13, 0.83, -0.22], [0, 0.88, -0.225]], 0.011, 5);
        }
        M2.tube(Array.from({ length: 14 }, (_, i) => {
          const a = i / 14 * 2 * PI2;
          return [Math.sin(a) * 0.105, 0.68 + Math.cos(a) * 0.105, -0.205];
        }), 8e-3, 4, true);
        for (const s2 of [-1, 1]) M2.tube([[s2 * 0.1, 0.45, -0.17], [s2 * 0.05, 0.52, -0.19], [s2 * 0.075, 0.6, -0.2]], 8e-3, 5);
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
          M2.mat("porcelain").lathe([[0, 0], [0.05, 0], [0.09, 0.03], [0.1, 0.06], [0.094, 0.06], [0, 0.02]], 18, 0.02, 0.4, -0.08);
          M2.mat("leafOlive");
          shell2(M2, "bloomWhite", [0.02, 0.47, -0.08], [0.09, 0.07, 0.09], 16, 0.08, 731);
        });
      },
      ball(M2) {
        M2.mat("limestone").box(0.5, 0.05, 0.5);
        M2.box(0.44, 0.44, 0.44, 0, 0.05, 0, "lrkf");
        M2.box(0.5, 0.06, 0.5, 0, 0.47, 0);
        M2.mat("boxwood").ball(0.3, 16, 0, 0.81, 0);
      },
      olive(M2, it) {
        const y = pot2(M2, 0.32, 0.52);
        M2.mat("bark").tube([[0, y - 0.03, 0], [0.04, 0.85, 0.02], [-0.03, 1.2, 0], [0.02, 1.5, 0.02]], [0.036, 0.03, 0.024, 0.014], 7);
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
    lamps: [...[-1, 1].map((s2) => ({ id: "terrace-lantern-" + (s2 < 0 ? "w" : "e"), pos: [s2 * 1.375, 2.08, W2 - 0.17], color: [1, 0.74, 0.44], power: 1, r: 0.05 })), { id: "terrace-candle", pos: [6.13, 0.5, -11.45], color: [1, 0.68, 0.36], power: 0.25, r: 0.03 }],
    views: [
      { id: "terrace", title: "Терраса", at: [0, -9.9], look: [0, 0.35, -24], sees: "steps-garden" },
      { id: "terrace-table", title: "У накрытого стола", at: [-2.5, -11.55], look: [-6.5, 0.7, -10.6], sees: "terrace-table" }
    ],
    loci: [
      { id: "terrace-1", title: "Накрытый стол", at: [TX, 1, TZ], view: "terrace-table" },
      { id: "terrace-2", title: "Ваза на балюстраде", at: [2.4, 1.68, -12.5], view: "terrace" }
    ]
  };

  // src/rooms/gallery.js
  var PI3 = Math.PI;
  var gallery_default = {
    zone: "gallery",
    text: "Переход из дома в сад: глазурованные вставки в полу, пальмы у окон и мраморная голова на консоли. Отсюда же двери в библиотеку и кухню.",
    items: [
      { id: "gallery-console", title: "Консоль", type: "console", x: 0, z: -4.84, ry: PI3, w: 1.5, d: 0.42, h: 0.84 },
      { id: "gallery-head", title: "Мраморная голова", type: "head", x: 0, z: -4.86, y: 0.84, ry: PI3, w: 0.3, d: 0.26, h: 0.56 },
      { id: "gallery-mirror", title: "Зеркало", type: "mirror", x: 0, z: -4.64, y: 1.28, ry: PI3, w: 1.26, d: 0.08, h: 1.5, solid: false },
      ...[-1, 1].map((s2) => ({ id: "gallery-vase-" + (s2 < 0 ? "w" : "e"), title: "Напольная ваза", type: "vase", x: s2 * 1.13, z: -4.84, w: 0.36, d: 0.36, h: 1.5, round: true, seed: 950 + s2 * 7 })),
      ...[-1, 1].map((s2) => ({ id: "gallery-chair-" + (s2 < 0 ? "w" : "e"), title: "Плетёное кресло", type: "chair", x: s2 * 2.42, z: -7.97, ry: -s2 * 0.5, w: 0.74, d: 0.72, h: 0.86 })),
      ...[-1, 1].map((s2) => ({ id: "gallery-palm-" + (s2 < 0 ? "w" : "e"), title: "Кентия", type: "palm", x: s2 * 3.17, z: -8.6, w: 0.44, d: 0.44, h: 2.3, round: true, seed: 960 + s2 * 7 })),
      { id: "gallery-stand", title: "Столик с орхидеей", type: "stand", x: 1.6, z: -8.62, w: 0.36, d: 0.36, h: 1.05, round: true },
      { id: "gallery-lantern", title: "Фонарь галереи", type: "lantern", x: 0, z: -6.75, y: 2.05, w: 0.6, d: 0.6, h: 1.25, solid: false },
      { id: "gallery-trellis", type: "trellis", x: 0, z: 0, w: 7, d: 4.3, h: 2.9, solid: false },
      { id: "gallery-medallion", type: "medallion", x: 0, z: -6.75, w: 1.9, d: 1.9, h: 6e-3, solid: false }
    ],
    build: {
      console(M2) {
        coarse(M2, () => {
          M2.mat("marble").rbox(1.5, 0.035, 0.42, 0.012, 0, 0.805, 0);
          M2.mat("ironWhite").box(1.38, 0.07, 0.34, 0, 0.735, 0);
          for (const x of [-0.6, 0.6]) for (const s2 of [-1, 1]) M2.tube([[x, 0.735, s2 * 0.13], [x * 1.04, 0.5, s2 * 0.17], [x * 0.94, 0.2, s2 * 0.07], [x, 0, s2 * 0.14]], [0.022, 0.018, 0.015, 0.02], 8);
          M2.tube([[-0.58, 0.24, 0], [0, 0.18, 0], [0.58, 0.24, 0]], 0.012, 6);
          for (const x of [-0.58, 0.58]) M2.tube([[x, 0.24, -0.09], [x, 0.24, 0], [x, 0.24, 0.09]], 0.012, 6);
          M2.mat("book2").box(0.27, 0.035, 0.2, -0.46, 0.84, 0);
          M2.mat("book5").at(-0.45, 0.875, 0, 0.3, () => M2.box(0.22, 0.03, 0.16));
          M2.mat("porcelain").lathe([[0, 0], [0.05, 0], [0.11, 0.03], [0.13, 0.055], [0.125, 0.055], [0, 0.018]], 20, 0.47, 0.84, 0);
          M2.mat("orange");
          for (let i = 0; i < 3; i++) M2.ball(0.034, 8, 0.47 + Math.cos(i * 2.1) * 0.042, 0.895, Math.sin(i * 2.1) * 0.042);
        });
      },
      // Обобщённая голова: яйцо с гребнем носа на тонкой шее.
      head(M2) {
        M2.mat("marbleBand").box(0.2, 0.1, 0.18);
        M2.mat("marble");
        M2.surface((s2, t) => {
          const a = -s2 * 2 * PI3, y = t, q = 0.045 + 0.012 * Math.cos(2 * PI3 * (y - 0.1));
          return [Math.sin(-a) * q, 0.1 + 0.13 * y, Math.cos(a) * q - 0.012 * y];
        }, 18, 5, 0.3, 0.13);
        M2.at(0, 0.36, 0, 0, () => M2.tilt(0, 0.1, () => M2.surface((s2, t) => {
          const a = s2 * 2 * PI3, v = -PI3 / 2 + Math.min(1, Math.max(0, t)) * PI3, c = Math.max(1e-4, Math.cos(v)), y = Math.sin(v), w = 0.105 * (1 - 0.16 * Math.max(0, -y)), nose = 0.026 * Math.exp(-((Math.atan2(Math.sin(a), Math.cos(a)) / 0.2) ** 2)) * Math.exp(-(((y + 0.12) / 0.36) ** 2));
          return [Math.sin(a) * c * w * 0.86, y * 0.165, Math.cos(a) * c * (w * 1.02) + nose];
        }, 32, 17, 0.6, 0.5)));
      },
      mirror(M2, it) {
        M2.at(0, it.h / 2, -0.03, 0, () => framed(M2, it.w - 0.18, it.h - 0.18, "mirror", "trim"));
      },
      vase(M2, it) {
        M2.mat("cobalt").lathe([[0, 0], [0.1, 0], [0.105, 0.025], [0.09, 0.05], [0.15, 0.22], [0.172, 0.38], [0.15, 0.54], [0.075, 0.66], [0.065, 0.72], [0.09, 0.76], [0.08, 0.76], [0.055, 0.7]], 20);
        const r = seeded(it.seed);
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4 + r(), q = 0.1 + 0.16 * r(), h = 1.12 + 0.3 * r(), e = [Math.cos(a) * q, h, Math.sin(a) * q * 0.7 + 0.03];
          M2.mat("bark").tube([[0, 0.7, 0], [e[0] * 0.4, 0.95, e[2] * 0.4], e], 4e-3, 4);
          shell2(M2, "leafOlive", [e[0] * 0.85, h - 0.1, e[2] * 0.85], [0.08, 0.2, 0.08], 9, 0.13, it.seed + 20 + i, -0.9);
        }
      },
      chair(M2, it) {
        wickerSeat(M2, it.w, "canvas", [it.x < 0 ? "canvasStripe" : "canvasCoral"], it.d);
      },
      palm(M2, it) {
        const y = pot2(M2, 0.22, 0.4), r = seeded(it.seed), s2 = it.x < 0 ? 1 : -1;
        for (let i = 0; i < 12; i++) {
          const a = r() * 6.283, ex = Math.cos(a) * 0.3 + s2 * 0.24, ez = Math.sin(a) * 0.34 + 0.16, m = Math.max(1, 0.3 / Math.hypot(ex, ez)), dx = ex * m, dz = ez * m, H2 = 1.35 + 0.65 * r(), P2 = (t) => [dx * t * t * 1.25, y + (H2 - y + 0.25) * Math.sin(t * 1.9) / Math.sin(1.9) - 0.25 * t ** 3, dz * t * t * 1.25];
          M2.mat(i % 3 ? "frond" : "frondB").tube([0, 0.25, 0.45, 0.6, 0.72, 0.82, 0.91, 1].map(P2), [9e-3, 7e-3, 6e-3, 5e-3, 4e-3, 4e-3, 3e-3, 2e-3], 3);
          const l = Math.hypot(dx, dz), px = -dz / l, pz = dx / l;
          for (let k = 0; k < 13; k++) {
            const t = 0.42 + 0.58 * k / 12, p = P2(t), q = P2(Math.min(1, t + 0.05)), L = 0.27 * Math.sin(PI3 * (0.18 + 0.72 * k / 12));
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
          M2.tube([[Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16], [Math.cos(a) * 0.05, 0.3, Math.sin(a) * 0.05], [Math.cos(a) * 0.13, 0.58, Math.sin(a) * 0.13]], 9e-3, 6);
        }
        M2.mat("porcelain").lathe([[0, 0.6], [0.05, 0.6], [0.075, 0.7], [0.08, 0.72], [0.07, 0.72], [0, 0.7]], 16);
        M2.mat("frond");
        for (let i = 0; i < 5; i++) M2.at(0, 0.71, 0, i * 1.26, () => M2.surface((a, t) => [(a - 0.5) * 0.06 * Math.sin(PI3 * (0.12 + 0.88 * t)), 0.09 * Math.sin(t * 2.4), 0.02 + 0.17 * t], 2, 6));
        for (const s2 of [-1, 1]) {
          M2.mat("frond").tube([[0, 0.7, 0], [s2 * 0.03, 0.9, 0.01], [s2 * 0.1, 1.02, 0.03], [s2 * 0.17, 1, 0.05]], 4e-3, 4);
          for (let i = 0; i < 4; i++) {
            const t = i / 3;
            shell2(M2, "bloomRose", [s2 * (0.05 + 0.12 * t), 0.96 + 0.05 * Math.sin(t * 2.6), 0.02 + 0.03 * t], [0.018, 0.018, 0.018], 4, 0.075, 980 + i + s2 * 10, -0.6);
          }
        }
      },
      lantern(M2) {
        const h = 1.25, v = (r, i, y) => {
          const a = (i + 0.5) * PI3 / 3;
          return [Math.sin(a) * r, y, Math.cos(a) * r];
        };
        M2.mat("iron").cyl(0.06, 0.045, 0.03, 14, 0, h - 0.03, 0);
        M2.tube([[0, h - 0.02, 0], [0, 0.95, 0], [0, 0.72, 0]], 9e-3, 6);
        for (let i = 0; i < 6; i++) {
          M2.tube([v(0.17, i, 0.03), v(0.22, i, 0.3), v(0.25, i, 0.52)], 9e-3, 5);
          M2.tube([v(0.25, i, 0.52), v(0.14, i, 0.64), v(0.02, i, 0.73)], 8e-3, 4);
          M2.tube([v(0.25, i, 0.52), v(0.25, i + 0.5, 0.52).map((q, k) => k === 1 ? q : q * 0.866), v(0.25, i + 1, 0.52)], 0.01, 4);
          M2.tube([v(0.17, i, 0.03), v(0.17, i + 0.5, 0.03).map((q, k) => k === 1 ? q : q * 0.866), v(0.17, i + 1, 0.03)], 0.01, 4);
        }
        M2.mat("glass");
        for (let i = 0; i < 6; i++) M2.quad(v(0.17, i, 0.04), v(0.17, i + 1, 0.04), v(0.25, i + 1, 0.51), v(0.25, i, 0.51), 1);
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
          for (let i = 0; i <= n2; i++) M2.box(i && i < n2 ? 0.018 : 0.04, y1 - y0, 0.02, x0 + w * i / n2, y0, 0.018, "lrf", 1.3);
          for (let i = 0; i <= k; i++) M2.box(w, i && i < k ? 0.018 : 0.04, 0.012, (x0 + x1) / 2, y0 + (y1 - y0) * i / k - 0.01, 0.026, "tf", 0.7);
        };
        for (const s2 of [-1, 1]) M2.at(s2 * 3.5, 0, 0, -s2 * PI3 / 2, () => {
          const L = (z) => s2 < 0 ? -z : z;
          for (const [a, b] of [[-6.02, -4.85], [-8.7, -7.58]]) lat(Math.min(L(a), L(b)), Math.max(L(a), L(b)));
        });
        M2.at(0, 0, -4.6, PI3, () => {
          for (const s2 of [-1, 1]) lat(s2 < 0 ? -1.4 : 0.72, s2 < 0 ? -0.72 : 1.4);
        });
      },
      medallion(M2) {
        M2.mat("marble").lathe([[0.95, 4e-3], [0.86, 4e-3]], 44);
        M2.mat("marbleBand").lathe([[0.86, 4e-3], [0.74, 4e-3]], 44);
        M2.mat("marble").lathe([[0.74, 4e-3], [0, 4e-3]], 40);
        M2.mat("marbleBand");
        for (let i = 0; i < 16; i++) {
          const a = i * PI3 / 8, q = i & 1 ? 0.42 : 0.68, p = (r, d) => [Math.sin(a + d) * r, 6e-3, Math.cos(a + d) * r];
          M2.tri([0, 6e-3, 0], p(0.2, -PI3 / 16), p(q, 0));
        }
      }
    },
    lamps: [{ id: "gallery-lantern", pos: [0, 2.32, -6.75], color: [1, 0.78, 0.5], power: 2.8, r: 0.14 }],
    views: [
      { id: "gallery", title: "Садовая галерея", at: [-1.9, -5.15], look: [1, 1.25, -9], sees: "door-terrace" },
      { id: "gallery-console", title: "Зеркало и консоль", at: [-0.55, -8], look: [0.25, 1.2, -4.8], sees: "gallery-console" }
    ],
    loci: [
      { id: "gallery-1", title: "Мраморная голова", at: [0, 1.25, -5.12], view: "gallery-console" },
      { id: "gallery-2", title: "Кресло у кухни", at: [2.35, 0.75, -7.95], view: "gallery" },
      { id: "gallery-3", title: "Пальма у западного окна", at: [-3, 1.15, -8.4], view: "gallery" }
    ]
  };

  // src/rooms/side.js
  var PI4 = Math.PI;
  var PXC = 16.6;
  var POSTS = [-9.4, -6.7, -4, -1.3];
  var HX3 = 1.42;
  var posts = POSTS.flatMap((z, i) => [-1, 1].map((s2) => ({ id: `pergola-col-${i}${s2 < 0 ? "w" : "e"}`, x: PXC + s2 * HX3, z, w: 0.36, d: 0.36, h: 2.6, round: true })));
  var side_default = {
    zone: "side",
    text: "Дорожка вдоль восточной стены связывает двор и сад. Середина пути — под глицинией, в тени дома.",
    items: [
      { id: "pergola", title: "Пергола", type: "pergola", x: PXC, z: (POSTS[0] + POSTS[3]) / 2, w: 3.6, d: 9.3, h: 3, solid: false },
      ...posts,
      { id: "side-bench", title: "Скамья под глицинией", type: "bench", x: 17.86, z: -5.35, ry: -PI4 / 2, w: 1.55, d: 0.56, h: 0.92 },
      ...[[-4.5, 7.4, 0], [4.5, 7.4, 1]].map(([z, w, i]) => ({ id: "side-bed-" + i, title: "Тенистый цветник", type: "bed", x: 13.3, z, ry: PI4 / 2, w, d: 1.25, h: 0.85, seed: 800 + i * 40 })),
      ...[-4.5, 4.5].map((z, i) => ({ id: "espalier-" + i, title: "Шпалерная груша", type: "espalier", x: 12.56, z, ry: PI4 / 2, y: 0.1, w: 2.3, d: 0.16, h: 2.5, solid: false, seed: 880 + i * 7 })),
      { id: "bird-bath", title: "Птичья купальня", type: "bath", x: 20.6, z: 4.4, w: 0.9, d: 0.9, h: 1, round: true },
      { id: "bath-ring", type: "ringbed", x: 20.6, z: 4.4, w: 3.4, d: 3.4, h: 0.4, solid: false },
      { id: "side-border", title: "Кустарники у изгороди", type: "border", x: 25.3, z: 0.5, ry: -PI4 / 2, w: 17, d: 1.3, h: 1.4, seed: 900 },
      ...[[15.35, 0.3], [15.35, -13.2]].map(([x, z], i) => ({ id: "side-lamp-" + i, title: "Фонарь", type: "post", x, z, w: 0.3, d: 0.3, h: 2.4 }))
    ],
    build: {
      pergola(M2, it) {
        const z0 = POSTS[0] - it.z, z1 = POSTS[3] - it.z;
        M2.mat("limestone");
        for (const z of POSTS) for (const s2 of [-1, 1]) M2.at(s2 * HX3, 0, z - it.z, 0, () => {
          M2.box(0.38, 0.12, 0.38);
          M2.lathe([[0.165, 0.12], [0.175, 0.16], [0.14, 0.2], [0.135, 0.9], [0.115, 2.3], [0.13, 2.32], [0.115, 2.36], [0.16, 2.44]], 11);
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
          vine.mat("bark").tube(Array.from({ length: 22 }, (_, k) => [s2 * HX3 + Math.cos(k * 0.6) * 0.165, k * 0.125, z + Math.sin(k * 0.6) * 0.165]).concat([[s2 * 1.22, 2.84, z + d * 0.1], [s2 * 0.9, 2.9, z + d * 0.5], [s2 * 0.2, 2.88, z + d * 1.3]]), Array.from({ length: 25 }, (_, k) => 0.042 - k * 13e-4), 5);
        }
        for (let i = 0; i < 9; i++) crown(M2, "leafRose", [(r() - 0.5) * 2.2, 2.92, z0 + (z1 - z0) * (i + 0.5) / 9], [1.25, 0.22, 0.85], 62, 0.34, 861 + i);
        for (let i = 0; i < 84; i++) {
          const x = (r() - 0.5) * 3.2, z = z0 - 0.3 + (z1 - z0 + 0.6) * r(), L = 0.3 + 0.26 * r();
          M2.mat(i % 5 ? "bloomLilac" : "bloomWhite");
          for (let k = 0; k < 9; k++) {
            const t = k / 9, a = r() * 6.283, w = 0.085 * (1 - t * 0.8);
            card(M2, [x + Math.cos(a) * w, 2.66 - L * t, z + Math.sin(a) * w], [Math.sin(a), 0, -Math.cos(a)], [0.5 * Math.cos(a), 0.85, 0.5 * Math.sin(a)], 0.062 - 0.03 * t, [Math.cos(a), 0.6, Math.sin(a)]);
          }
        }
        M2.mat("iron").tube([[0, 2.68, 0], [0, 2.6, 0], [0, 2.52, 0]], 7e-3, 5);
        M2.at(0, 2.12, 0, 0, () => lantern(M2, 1.05));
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
          M2.at(0, 0.44, -0.23, 0, () => M2.tilt(0, -0.14, () => {
            M2.box(1.42, 0.07, 0.035, 0, 0.4, 0);
            M2.box(1.42, 0.05, 0.03, 0, 0.06, 0);
            for (let i = 0; i < 13; i++) M2.box(0.045, 0.29, 0.02, -0.63 + i * 0.105, 0.11, 0, "lrkf");
          }));
          M2.mat("canvasStripe").at(-0.42, 0.44, -0.06, 0.2, () => M2.tilt(0, -0.3, () => M2.rbox(0.38, 0.36, 0.12, 0.055)));
        });
      },
      // Цветник: лицо в +z (к дорожке).
      bed(M2, it) {
        const r = seeded(it.seed);
        M2.mat("soil").box(it.w, 0.05, it.d, 0, 0, 0, "lrtkf");
        hedgeRun(M2, [[-it.w / 2 + 0.12, it.d / 2 - 0.13], [it.w / 2 - 0.12, it.d / 2 - 0.13]], 0.24, 0.3);
        const n2 = Math.round(it.w / 0.85);
        for (let i = 0; i < n2; i++) shrub(M2, -it.w / 2 + it.w * (i + 0.5) / n2, -0.2 + 0.1 * r(), 0.46, 0.66 + 0.2 * r(), "leafRose", ["bloomWhite", "bloomBlue", "bloomWhite", "bloomRose"][i % 4], it.seed + 3 + i * 3, 44, 30);
        flowers(M2, (q) => [(q() - 0.5) * (it.w - 0.5), 0.27 + 0.1 * q()], 60, 0.26, ["bloomWhite", "bloomLilac"], it.seed + 1, 0.13);
      },
      espalier(M2, it) {
        M2.mat("bark").tube([[0, 0, 0.1], [0, 1.2, 0.08], [0, 2.35, 0.08]], [0.03, 0.022, 0.012], 7);
        const r = seeded(it.seed);
        for (const y of [0.85, 1.35, 1.85, 2.3]) for (const s2 of [-1, 1]) {
          M2.mat("bark").tube([[0, y - 0.12, 0.08], [s2 * 0.3, y, 0.08], [s2 * it.w / 2, y + 0.02, 0.08]], [0.016, 0.013, 7e-3], 5);
          crown(M2, "leafCitrus", [s2 * 0.6, y + 0.05, 0.11], [0.56, 0.13, 0.07], 30, 0.17, it.seed + 20 + Math.round(y * 10) + s2);
          M2.mat("orange");
          for (let i = 0; i < 2; i++) M2.ball(0.035, 6, s2 * (0.3 + 0.75 * r()), y - 0.03, 0.15, 1.2);
        }
      },
      bath(M2) {
        M2.mat("limestone").lathe([[0.3, 0], [0.3, 0.07], [0.22, 0.1], [0.12, 0.18], [0.09, 0.45], [0.12, 0.7], [0.2, 0.78], [0.38, 0.86], [0.45, 0.93], [0.45, 0.97], [0.41, 0.97], [0.3, 0.9], [0, 0.88]], 30);
        M2.mat("poolWater").lathe([[0.385, 0.945], [0, 0.945]], 24);
      },
      ringbed(M2) {
        const p = (r) => Array.from({ length: 22 }, (_, i) => [Math.sin(i / 22 * 2 * PI4) * r, Math.cos(i / 22 * 2 * PI4) * r]);
        hedgeRun(M2, p(1.6), 0.24, 0.28, 0, true);
        M2.mat("soil").lathe([[1.5, 0.03], [0.6, 0.03]], 30);
        M2.mat("gravelPale").lathe([[0.62, 0.032], [0.28, 0.032]], 24);
        flowers(M2, (r) => {
          const a = r() * 6.283, q = 0.75 + 0.68 * r();
          return [Math.sin(a) * q, Math.cos(a) * q];
        }, 130, 0.34, ["bloomLilac", "bloomWhite", "bloomRose"], 890, 0.15);
      },
      border(M2, it) {
        const n2 = 15, r = seeded(it.seed);
        for (let i = 0; i < n2; i++) {
          const h = 0.8 + 0.5 * r();
          shrub(M2, -it.w / 2 + it.w * (i + 0.5) / n2, 0.1 - 0.25 * (i & 1), 0.62, h, i % 3 ? "leafRose" : "leafCitrus", [null, "bloomRose", "bloomWhite", "bloomCoral", "bloomWhite"][i % 5], it.seed + 5 + i * 3, 46, 26);
        }
      },
      post(M2) {
        lampPost(M2);
      }
    },
    lamps: [
      { id: "pergola-lantern", pos: [PXC, 1.5, (POSTS[0] + POSTS[3]) / 2], color: [1, 0.76, 0.48], power: 1, r: 0.05 },
      ...[[15.35, 0.3], [15.35, -13.2]].map(([x, z], i) => ({ id: "side-lamp-" + i, pos: [x, 1.33, z], color: [1, 0.74, 0.44], power: 0.9, r: 0.05 }))
    ],
    views: [
      { id: "side", title: "Боковая дорожка", at: [16.6, 8.2], look: [16.1, 0.9, -8], sees: "pergola" },
      { id: "side-pergola", title: "Под перголой", at: [16.35, -9], look: [17.2, 0.7, -2], sees: "side-bench" }
    ],
    loci: [
      { id: "side-1", title: "Скамья под глицинией", at: [17.7, 0.25, -5.35], view: "side-pergola" },
      { id: "side-2", title: "Птичья купальня", at: [20.6, 0.55, 4.4], view: "side" }
    ]
  };

  // src/rooms/index.js
  var ROOMS = [court, portico, foyer_default, living_default, library_default, landing_default, study_default, bedroom_default, dressing_default, bath_default, dining_default, kitchen_default, gallery_default, terrace_default, garden_default2, side_default];
  var roomByZone = Object.fromEntries(ROOMS.map((r) => [r.zone, r]));
  var VIEWS = ROOMS.flatMap((r) => r.views.map((v) => ({ ...v, zone: r.zone })));
  var viewById = Object.fromEntries(VIEWS.map((v) => [v.id, v]));
  var LOCI = ROOMS.flatMap((r) => r.loci.map((l) => ({ ...l, zone: r.zone })));
  var LAMPS = ROOMS.flatMap((r) => r.lamps);
  var ITEMS = ROOMS.flatMap((r) => r.items.map((i) => ({ ...i, zone: r.zone })));
  var ROUTE = ["court", "court-axis", "portico", "foyer", "foyer-west", "living", "living-hearth", "living-window", "library", "library-window", "foyer-stairfoot", "landing-front", "study", "study-window", "bedroom", "dressing", "landing-garden", "bath", "landing", "foyer-east", "dining", "kitchen", "gallery", "terrace", "garden-pool", "garden", "garden-gazebo", "side"];

  // src/build/shell.js
  var { halfX: HX4, halfZ: HZ3, wall: W3, storey: S3, ground: G4, cornice: C, eaves: E, overhang: OV, ridge: R } = DIM;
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
    for (const s2 of sides) s2.openings = OPENINGS.filter((o) => {
      const w = wallById[o.wall];
      if (w.floor !== f || w.axis !== s2.axis || !o.sides.includes(z.id)) return false;
      return Math.abs(Math.abs(w.at - s2.at) - w.t / 2) < 0.01 && o.at > s2.from && o.at < s2.to;
    });
    return sides;
  }
  var sideOrigin = (s2, y) => s2.axis === "x" ? [0, y, s2.at] : [s2.at, y, 0];
  var sideLocal = (s2, a) => s2.axis === "x" ? s2.n[1] > 0 ? a : -a : s2.n[0] > 0 ? -a : a;
  function wallFace(M2, from, to, y0, y1, holes) {
    const us = M2.cuts(from, to, holes.flatMap((h) => [h.x - h.w / 2, h.x + h.w / 2])), vs = M2.cuts(y0, y1, holes.flatMap((h) => [h.y0, h.y1]));
    M2.grid([0, 0, 0], [1, 0, 0], [0, 1, 0], us, vs, (u, v) => holes.some((h) => Math.abs(u - h.x) < h.w / 2 && v > h.y0 && v < h.y1));
  }
  var PROFILE = {
    base: [[0, 0], [0.022, 0], [0.022, 0.13], [0.012, 0.15], [0.012, 0.165], [0, 0.175]].slice(1),
    crown: [[0, -0.2], [0.018, -0.2], [0.018, -0.165], [0.045, -0.14], [0.06, -0.09], [0.1, -0.055], [0.13, -0.045], [0.13, -0.015], [0.15, -0.015], [0.15, 0]]
  };
  function rooms(M2) {
    for (const z of ZONES) {
      if (z.floor === null) continue;
      const F2 = FLOORS[z.floor], [x0, z0, x1, z1] = z.rect, [floorMat, wallMat] = FINISH[z.id], upper = z.floor === 1;
      const inVoid = (x, zz) => x > VOID.x0 && x < VOID.x1 && zz > VOID.z0 && zz < VOID.z1;
      const vx = [VOID.x0 - x0, VOID.x1 - x0], vz = [VOID.z0 - z0, VOID.z1 - z0], hasVoid = z.id === "landing" || z.id === "foyer";
      M2.in(z.id, "shell", () => {
        const us = M2.cuts(0, x1 - x0, hasVoid ? vx : []), vs = M2.cuts(0, z1 - z0, hasVoid ? vz : []), mx = (x1 - x0) / 2, mz = (z1 - z0) / 2;
        M2.mat(floorMat).grid([x0, F2.y, z1], [1, 0, 0], [0, 0, -1], us, M2.cuts(0, z1 - z0, hasVoid ? vz.map((q) => z1 - z0 - q) : []), z.id === "landing" ? (u, v) => inVoid(x0 + u, z1 - v) : null, [-mx, -mz]);
        M2.mat("ceiling").grid([x0, F2.ceiling, z0], [1, 0, 0], [0, 0, 1], us, vs, z.id === "foyer" ? (u, v) => inVoid(x0 + u, z0 + v) : null);
        for (const s2 of roomSides(z)) {
          const a = sideLocal(s2, s2.from), b = sideLocal(s2, s2.to), from = Math.min(a, b), to = Math.max(a, b);
          const holes = s2.openings.map((o) => ({ o, x: sideLocal(s2, o.at), w: o.w, y0: o.sill, y1: o.sill + o.h }));
          M2.at(...sideOrigin(s2, F2.y), s2.ry, () => {
            M2.mat(wallMat);
            wallFace(M2, from, to, 0, F2.ceiling - F2.y, holes);
            M2.mat("trim");
            const doors = holes.filter((h) => h.o.type !== "window").sort((p, q) => p.x - q.x), cw = 0.12;
            let c = from;
            for (const d of [...doors, null]) {
              const e = d ? d.x - d.w / 2 - cw : to;
              if (e - c > 0.02) M2.molding(PROFILE.base, [[c, 0], [e, 0]], 0);
              if (d) c = d.x + d.w / 2 + cw;
            }
            for (const h of holes) M2.at(h.x, 0, 0, 0, () => {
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
          M2.molding([[0, 0], [0.05, 0], [0.05, 0.06], [0.03, 0.09], [0.03, 0.2], [0.05, 0.22], [0.05, 0.31], [0, 0.31]].slice(1), [[V.x0, V.z0], [V.x1, V.z0], [V.x1, V.z1], [V.x0, V.z1]], y0 - 0.01, true);
        }
      });
      if (upper) continue;
    }
  }
  function openings(M2) {
    for (const o of OPENINGS) {
      const w = wallById[o.wall], y = FLOORS[w.floor].y, inner = o.type === "window" ? o.sides[0] : w.outer ? o.sides.find((q) => zoneById[q].floor !== null) : o.into || o.sides[0];
      const [x0, z0, x1, z1] = zoneById[inner].rect, mid = w.axis === "x" ? (z0 + z1) / 2 : (x0 + x1) / 2, sgn = Math.sign(mid - w.at);
      const ry = w.axis === "x" ? sgn > 0 ? 0 : Math.PI : sgn > 0 ? Math.PI / 2 : -Math.PI / 2, t = w.t / 2, a = o.w / 2, h0 = o.sill, h1 = o.sill + o.h;
      const pos = w.axis === "x" ? [o.at, y, w.at] : [w.at, y, o.at];
      M2.in(inner, w.outer ? "windows" : "shell", () => M2.at(...pos, ry, () => {
        M2.mat("trim");
        M2.quad([-a, h0, t], [-a, h0, -t], [-a, h1, -t], [-a, h1, t]);
        M2.quad([a, h0, -t], [a, h0, t], [a, h1, t], [a, h1, -t]);
        M2.quad([-a, h1, t], [-a, h1, -t], [a, h1, -t], [a, h1, t]);
        M2.mat(o.type === "window" ? "trim" : "marble");
        M2.quad([-a, h0, t], [a, h0, t], [a, h0, -t], [-a, h0, -t]);
        if (o.type === "window") sash(M2, o.w, h0, h1, -t + 0.13);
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
            const c = Math.cos(ry), s2 = Math.sin(ry), hinge = (q) => ({ id: `${o.id}:${q < 0 ? 0 : 1}`, zone: inner, kind: "door", door: o.id, pivot: [pos[0] + c * q * a + s2 * (t + 0.03), 0, pos[2] - s2 * q * a + c * (t + 0.03)], axis: [0, 1, 0], closed: -q * open });
            if (o.leaves === 2) {
              part(M2, hinge(-1), () => M2.at(-a, 0, t + 0.03, -open, () => leaf(M2, lw - 4e-3, lh - 0.01, "trim", glazed)));
              part(M2, hinge(1), () => M2.at(a, 0, t + 0.03, open + Math.PI, () => mirroredLeaf(M2, lw - 4e-3, lh - 0.01, glazed)));
            } else part(M2, hinge(-1), () => M2.at(-a, 0, t + 0.03, -open, () => leaf(M2, lw - 0.01, lh - 0.01, "trim", glazed)));
          }
        }
      }));
      if (w.outer) M2.in("facade", "shell", () => M2.at(...w.axis === "x" ? [o.at, y, w.at - sgn * t] : [w.at - sgn * t, y, o.at], ry + Math.PI, () => {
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
      }));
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
    M2.mat("glass").box(w - 2 * f, h - 2 * f, 6e-3, 0, y0 + f, z, "kf", 4);
  }
  function facades(M2) {
    M2.in("facade", "shell", () => {
      const face2 = (id, ry, half, off) => M2.at(...ry === 0 ? [0, 0, off] : ry === Math.PI ? [0, 0, -off] : ry > 0 ? [off, 0, 0] : [-off, 0, 0], ry, () => {
        const holes = OPENINGS.filter((o) => o.wall === id + 0 || o.wall === id + 1).map((o) => {
          const y = FLOORS[wallById[o.wall].floor].y + o.sill, x = ry === 0 ? o.at : ry === Math.PI ? -o.at : ry > 0 ? -o.at : o.at;
          return { x, w: o.w, y0: y, y1: y + o.h };
        });
        M2.mat("stucco");
        wallFace(M2, -half, half, 0, C, holes);
      });
      M2.tess = 0.4;
      face2("front", 0, HX4, HZ3);
      face2("back", Math.PI, HX4, HZ3);
      face2("east", Math.PI / 2, HZ3, HX4);
      face2("west", -Math.PI / 2, HZ3, HX4);
      const around = (d = 0) => [[-HX4 - d, HZ3 + d], [HX4 + d, HZ3 + d], [HX4 + d, -HZ3 - d], [-HX4 - d, -HZ3 - d]];
      M2.mat("plinth").molding([[0.09, G4], [0.09, -0.1], [0.05, -0.04], [0.02, 4e-3], [0, 4e-3]], around(), 0, true, 0.5);
      M2.mat("limestone").molding([[0, 3.3], [0.05, 3.3], [0.05, 3.4], [0.09, 3.43], [0.09, 3.5], [0, 3.55]], breakPath(), 0, false, 0.6);
      M2.molding([[0, 6.72], [0.05, 6.72], [0.05, 6.86], [0.09, 6.9], [0.09, 7.12], [0.26, 7.14], [0.26, 7.2], [0.46, 7.24], [0.46, 7.38], [0.55, 7.5], [0.55, E]], around(), 0, true, 0.6);
      const t0 = M2.tess;
      M2.tess = 1;
      for (const [ry, half, off] of [[0, HX4, HZ3], [Math.PI, HX4, HZ3], [Math.PI / 2, HZ3, HX4], [-Math.PI / 2, HZ3, HX4]]) M2.at(...ry === 0 ? [0, 0, off] : ry === Math.PI ? [0, 0, -off] : ry > 0 ? [off, 0, 0] : [-off, 0, 0], ry, () => {
        const n2 = Math.floor(2 * half / 0.3);
        for (let i = 0; i <= n2; i++) {
          const x = -half + 2 * half * i / n2;
          if (ry === 0 && Math.abs(x) < 4.4) continue;
          M2.box(0.15, 0.12, 0.13, x, 7, 0.15, "lrbf");
        }
        for (const s2 of [-1, 1]) for (let k = 0; k * 0.42 < 6.6; k++) {
          const wd = k % 2 ? 0.42 : 0.66;
          if (k * 0.42 + 0.39 > 3.28 && k * 0.42 < 3.56) continue;
          M2.box(wd, 0.39, 0.045, s2 * (half - wd / 2 + 0.022), k * 0.42 + 0.02, 0.022);
        }
      });
      M2.tess = t0;
    });
  }
  function breakPath() {
    return [[4.35, HZ3], [HX4, HZ3], [HX4, -HZ3], [-HX4, -HZ3], [-HX4, HZ3], [-4.35, HZ3]];
  }
  var roofY = (x, z) => {
    const k = (R - E) / (HZ3 + OV), dx = HX4 + OV - Math.abs(x), dz = HZ3 + OV - Math.abs(z);
    return E + k * Math.min(dx, dz);
  };
  function roof(M2) {
    M2.in("roof", "roof", () => {
      const X = HX4 + OV, Z = HZ3 + OV, rx = X - Z, k = (R - E) / Z, st = 0.9;
      M2.mat("roof");
      M2.quad([-X, E, Z], [X, E, Z], [rx, R, 0], [-rx, R, 0], st);
      M2.quad([X, E, -Z], [-X, E, -Z], [-rx, R, 0], [rx, R, 0], st);
      M2.quad([X, E, Z], [X, E, -Z], [rx, R, 0], [rx, R, 1e-4], st);
      M2.quad([-X, E, -Z], [-X, E, Z], [-rx, R, 1e-4], [-rx, R, 0], st);
      M2.tube([[-rx, R + 0.03, 0], [0, R + 0.03, 0], [rx, R + 0.03, 0]], 0.11, 8);
      for (const a of [-1, 1]) for (const b of [-1, 1]) M2.tube([[a * X, E + 0.03, b * Z], [a * (X + rx) / 2, (E + R) / 2 + 0.03, b * Z / 2], [a * rx, R + 0.03, 0]], 0.1, 8);
      M2.mat("iron");
      M2.molding([[-0.02, -0.02], [0.09, -0.02], [0.12, 0.05], [0.12, 0.08]], [[-X, Z], [X, Z], [X, -Z], [-X, -Z]], E - 0.02, true, 2);
      for (const a of [-1, 1]) for (const b of [-1, 1]) M2.tube([[a * (HX4 - 0.85), E - 0.03, b * (Z + 0.02)], [a * (HX4 - 0.85), 6.6, b * (HZ3 + 0.09)], [a * (HX4 - 0.85), 3.4, b * (HZ3 + 0.13)], [a * (HX4 - 0.85), G4 + 0.1, b * (HZ3 + 0.14)]], 0.05, 8);
      for (const s2 of [-1, 1]) M2.at(s2 * 5.9, 0, 7.5, 0, () => {
        const w = 0.72, y0 = roofY(0, 7.5) - 0.15, y1 = 9.42, ap = 9.82, zb = (y) => 9.925 - (y - E) / k - 7.5;
        M2.mat("stucco");
        for (const q of [-1, 1]) {
          const A = [q * w, y0, 0], B = [q * w, y1, 0], D2 = [q * w, y1, zb(y1) - 0.1], F2 = [q * w, y0, Math.min(-0.02, zb(y0) - 0.1)];
          q > 0 ? M2.quad(A, F2, D2, B) : M2.quad(F2, A, B, D2);
        }
        M2.mat("limestone").box(2 * w, 0.32, 0.06, 0, y0, -0.03, "f");
        M2.box(0.24, 0.92, 0.08, -w + 0.12, y0 + 0.32, -0.02);
        M2.box(0.24, 0.92, 0.08, w - 0.12, y0 + 0.32, -0.02);
        M2.box(2 * w, y1 - y0 - 1.24, 0.08, 0, y0 + 1.24, -0.02);
        M2.tri([-w - 0.06, y1, 0.02], [w + 0.06, y1, 0.02], [0, ap, 0.02]);
        M2.box(2 * w + 0.36, 0.06, 0.2, 0, y1 - 0.05, 0.03);
        M2.at(0, 0, -0.03, 0, () => sash(M2, 2 * w - 0.48, y0 + 0.32, y0 + 1.24, 0, true));
        M2.mat("soot").quad([-w + 0.24, y0 + 0.32, -0.1], [w - 0.24, y0 + 0.32, -0.1], [w - 0.24, y0 + 1.24, -0.1], [-w + 0.24, y0 + 1.24, -0.1]);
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
      for (const q of [-0.4, 0.4]) M2.lathe([[0.17, 0], [0.13, 0.32], [0.17, 0.36], [0.17, 0.42], [0.12, 0.42], [0.1, 0.05], [0, 0.05]], 14, c.x, c.top - 0.26, c.z + q);
    });
  }
  function portico2(M2) {
    M2.in("portico", "shell", () => {
      M2.tess = 0.4;
      const P2 = PLATFORMS[0], cz = COLUMNS.z, H2 = COLUMNS.height, hw = 4.25, zf = cz + 0.45;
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
      for (const x of COLUMNS.xs) M2.at(x, 0, cz, 0, () => {
        const r = COLUMNS.r;
        M2.box(r * 2.7, 0.13, r * 2.7);
        const p = [[r * 1.3, 0.13], [r * 1.36, 0.18], [r * 1.3, 0.25], [r * 1.12, 0.28], [r * 1.1, 0.33], [r * 1.2, 0.37], [r * 1.1, 0.41], [r, 0.45]];
        for (let i = 1; i <= 12; i++) {
          const t = i / 12;
          p.push([r * (1 - 0.16 * t ** 1.8), 0.45 + (H2 - 0.95) * t]);
        }
        p.push([r * 0.9, H2 - 0.47], [r * 0.9, H2 - 0.42], [r * 0.84, H2 - 0.4], [r * 0.84, H2 - 0.28], [r * 1, H2 - 0.2], [r * 1.12, H2 - 0.14]);
        M2.lathe(p, 28);
        M2.box(r * 2.5, 0.14, r * 2.5, 0, H2 - 0.14, 0);
      });
      for (const x of [-3.7, 3.7]) M2.at(x, 0, HZ3, 0, () => {
        M2.box(0.66, 0.3, 0.14, 0, 0, 0.07);
        M2.box(0.56, H2 - 0.55, 0.1, 0, 0.3, 0.05);
        M2.box(0.7, 0.25, 0.16, 0, H2 - 0.25, 0.08);
      });
      const y0 = H2, prof = [[0, y0], [0, y0 + 0.3], [0.05, y0 + 0.32], [0.05, y0 + 0.4], [0.02, y0 + 0.42], [0.02, y0 + 0.68], [0.1, y0 + 0.72], [0.28, y0 + 0.78], [0.28, y0 + 0.92], [0.36, y0 + 1], [0.36, E]];
      M2.molding(prof, [[-hw, HZ3], [-hw, zf], [hw, zf], [hw, HZ3]], 0, false, 0.5);
      M2.mat("trim");
      const cu = M2.cuts(0, 2 * hw), cv = M2.cuts(0, zf - HZ3);
      M2.grid([-hw, y0 + 0.12, HZ3], [1, 0, 0], [0, 0, 1], cu, cv);
      M2.box(2 * hw, 0.12, 0.8, 0, y0, zf - 0.4, "bkf");
      for (const x of COLUMNS.xs) M2.box(0.5, 0.12, zf - HZ3 - 0.8, x, y0, HZ3 + (zf - HZ3 - 0.8) / 2, "lrb");
      const e = hw + 0.36, zr = zf + 0.36, ap = E + 1.62, k = (R - E) / (HZ3 + OV), zEnd = HZ3 + OV - (ap - E) / k, tz = zf + 0.03;
      M2.mat("stucco").tri([-hw, E, tz], [hw, E, tz], [0, E + 1.5, tz]);
      M2.mat("limestone");
      const sl = Math.atan2(ap - E, e), len2 = Math.hypot(e, ap - E);
      for (const s2 of [-1, 1]) M2.at(s2 * e, E, zf, 0, () => M2.tilt(2, s2 > 0 ? Math.PI - sl : sl, () => M2.box(len2, 0.24, 0.36, len2 / 2, s2 > 0 ? 0 : -0.24, 0.18)));
      M2.box(2 * e, 0.05, 0.4, 0, E - 0.05, zf + 0.18, "t");
      M2.at(0, E + 0.72, tz, 0, () => {
        M2.tilt(0, Math.PI / 2, () => M2.lathe([[0, 0.05], [0.3, 0.05], [0.34, 0.09], [0.42, 0.09], [0.46, 0.04], [0.46, 0]].reverse(), 28));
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
      for (let i = 0; i < 10; i++) tops.push([s2.landingTo - i * s2.tread, s2.landingTo - (i + 1) * s2.tread, (12 + i) * s2.rise]);
      let prev = 0;
      for (const [zf, zb, y] of tops) {
        M2.mat("trim").quad([-hw, prev, zf], [hw, prev, zf], [hw, y - 0.04, zf], [-hw, y - 0.04, zf]);
        M2.mat("wood").box(2 * hw + 0.05, 0.04, zf - zb + 0.03, 0, y - 0.04, (zf + zb) / 2 + 0.015);
        M2.mat("runner");
        const b = 0.72;
        runnerQuad(M2, b, [prev + 3e-3, zf + 0.012], [y - 0.045, zf + 0.012]);
        runnerQuad(M2, b, [y - 0.045, zf + 0.045], [y + 8e-3, zf + 0.045]);
        runnerQuad(M2, b, [y + 8e-3, zf + 0.045], [y + 8e-3, zb]);
        M2.mat("trim");
        M2.quad([-hw, 0, zb], [-hw, 0, zf], [-hw, y - 0.04, zf], [-hw, y - 0.04, zb]);
        M2.quad([hw, 0, zf], [hw, 0, zb], [hw, y - 0.04, zb], [hw, y - 0.04, zf]);
        prev = y;
      }
      M2.mat("trim").quad([-hw, prev, s2.endZ], [hw, prev, s2.endZ], [hw, S3, s2.endZ], [-hw, S3, s2.endZ]);
      M2.mat("runner");
      runnerQuad(M2, 0.72, [prev, s2.endZ + 0.012], [S3 + 8e-3, s2.endZ + 0.012]);
      M2.mat("trim").quad([hw, 0, s2.endZ], [-hw, 0, s2.endZ], [-hw, S3 - DIM.slab, s2.endZ], [hw, S3 - DIM.slab, s2.endZ]);
      for (const q of [-1, 1]) M2.at(q * hw, 0, 0, q * Math.PI / 2, () => {
        for (const [a, b, h] of [[-0.5, 0.5, 1.5], [0.8, 1.8, 1.9], [2, 3.3, 2.5]]) panelFrame(M2, q > 0 ? a : -b, 0.3, q > 0 ? b : -a, h, 2e-3, 0.05);
      });
      const H2 = 0.92;
      for (const q of [-1, 1]) {
        const x = q * (hw - 0.07), line = [];
        for (const [i, [zf, zb, y]] of tops.entries()) {
          const n2 = i === 10 ? 8 : 2;
          for (let k = 0; k < n2; k++) {
            if (i === 0 && k === 0) continue;
            const z = zf + (zb - zf) * (k + 0.5) / n2, slope = i === 10 ? 0 : (k + 0.5) / n2 * s2.rise;
            M2.mat("trim").at(x, y, z, 0, () => baluster(M2, H2 + slope));
          }
        }
        const r1 = 11 * s2.rise;
        line.push([x, s2.rise + H2, s2.startZ - 0.02], [x, (s2.rise + r1) / 2 + H2, (s2.startZ + s2.landingFrom) / 2], [x, r1 + H2, s2.landingFrom], [x, r1 + H2, 0], [x, r1 + H2, s2.landingTo], [x, (r1 + S3) / 2 + H2, (s2.landingTo + s2.endZ) / 2], [x, S3 + H2, s2.endZ]);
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
  function runnerQuad(M2, b, [y0, z0], [y1, z1]) {
    M2.quad([-b, y0, z0], [b, y0, z0], [b, y1, z1], [-b, y1, z1]);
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
    M2.in("dynamic", side > 0 ? "leafR" : "leafL", () => M2.at(0, 0, 0, side > 0 ? Math.PI : 0, () => leaf(M2, 0.948, 2.44, "woodDark")));
  }
  function buildShell(M2) {
    rooms(M2);
    openings(M2);
    facades(M2);
    roof(M2);
    portico2(M2);
    stair(M2);
    terrace(M2);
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
    for (const r of ROOMS) M2.in(r.zone, "items", () => {
      for (const it of r.items) if (it.type) M2.at(it.x, floorOf(r.zone) + (it.y || 0), it.z, it.ry || 0, () => r.build[it.type](M2, it));
    });
    return M2.finish();
  }
  function buildDynamic() {
    const M2 = new Mesher();
    mainDoorLeaf(M2, -1);
    mainDoorLeaf(M2, 1);
    return M2.finish();
  }

  // src/render/engine.js
  var THREE = __toESM(require_three(), 1);

  // src/rooms/actions.js
  var item = (id) => ITEMS.find((i) => i.id === id);
  function world(id, [x, y, z]) {
    const i = item(id), a = i.ry || 0, c = Math.cos(a), s2 = Math.sin(a);
    return [i.x + c * x + s2 * z, floorOf(i.zone) + (i.y || 0) + y, i.z - s2 * x + c * z];
  }
  var tap = (id, itemId, title, zone, from, bottom, n2 = 1, spread = 0, r = 0.22) => ({ id, kind: "tap", zone, at: world(itemId, from), r, on: `Открыть ${title}`, off: `Закрыть ${title}`, from: world(itemId, from), bottom: world(itemId, [0, bottom, 0])[1], n: n2, spread });
  var PIANO = { item: "piano", width: 1.48 - 0.18, top: 0.62 + 0.122, front: 0.85, seat: world("piano", [0, 1.16, 1.42]), look: world("piano", [0, 0.72, 0.82]) };
  var ACTIONS = [
    ...OPENINGS.filter((o) => o.type !== "window" && o.type !== "arch" && !o.main).map((o) => {
      const [x, z] = openingCenter(o), names = o.sides.filter((q) => zoneById[q]).map((q) => zoneById[q].title.toLowerCase());
      return { id: o.id, kind: "door", zone: null, sides: o.sides, at: [x, openingFloorY(o) + 1.15, z], r: 0.75, on: "Открыть дверь", off: "Закрыть дверь", names };
    }),
    tap("tap-kitchen", "kitchen-sink", "кран", "kitchen", [0, 0.92 + 0.262, -0.066], 0.69),
    tap("tap-tub", "bath-filler", "воду в ванной", "bath", [0, 0.888, 0.315], 0.5),
    tap("tap-basin-l", "washstand", "левый кран", "bath", [-0.6, 0.84 + 0.246, 0.03 - 0.088], 0.875),
    tap("tap-basin-r", "washstand", "правый кран", "bath", [0.6, 0.84 + 0.246, 0.03 - 0.088], 0.875),
    { ...tap("tap-shower", "shower", "душ", "bath", [0.05, 2.085, 0.79 - 0.53], 0.035, 22, 0.115, 0.5), at: world("shower", [0.05, 1.3, 0.4]) },
    { id: "piano", kind: "piano", zone: "living", at: world("piano", [0, 0.85, 0.65]), r: 0.75, on: "Сесть за рояль", off: "Встать" },
    { id: "fire", kind: "fire", zone: "living", at: world("fireplace", [0, 0.45, 0.2]), r: 0.55, on: "Разжечь камин", off: "Погасить камин" },
    { id: "living-globe", kind: "spin", zone: "living", at: world("living-globe", [0, 0.76, 0]), r: 0.34, on: "Повернуть глобус", off: "Повернуть глобус" },
    { id: "library-sphere", kind: "spin", zone: "library", at: world("library-sphere", [0, 1.13, 0]), r: 0.42, on: "Повернуть небесную сферу", off: "Повернуть небесную сферу" }
  ];
  var actionById = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));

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
      const b = keys.find((k) => k.black && Math.abs(k.x - x) < k.w * 0.62);
      if (b) return b.midi;
    }
    const w = keys.find((k) => !k.black && Math.abs(k.x - x) <= k.w * 0.53);
    return w ? w.midi : null;
  }
  function keyMesh(keys, y, front3) {
    const pos = [], nor = [], idx = { white: [], black: [] }, first = /* @__PURE__ */ new Map();
    for (const k of keys) {
      const h = k.black ? 0.024 : 0.02, y1 = k.black ? y + 0.012 : y, z1 = k.black ? front3 - 0.082 : front3 - 0.03, d = k.black ? 0.088 : 0.142, X = [k.x - k.w / 2, k.x + k.w / 2], Y = [y1 - h, y1], Z = [z1 - d, z1], L = idx[k.black ? "black" : "white"];
      first.set(k.midi, pos.length / 3);
      const f = (a, b, c, e, n2) => {
        const q = pos.length / 3;
        for (const p of [a, b, c, e]) {
          pos.push(...p);
          nor.push(...n2);
        }
        L.push(q, q + 1, q + 2, q, q + 2, q + 3);
      };
      f([X[0], Y[1], Z[1]], [X[1], Y[1], Z[1]], [X[1], Y[1], Z[0]], [X[0], Y[1], Z[0]], [0, 1, 0]);
      f([X[0], Y[0], Z[1]], [X[1], Y[0], Z[1]], [X[1], Y[1], Z[1]], [X[0], Y[1], Z[1]], [0, 0, 1]);
      f([X[0], Y[0], Z[0]], [X[0], Y[0], Z[1]], [X[0], Y[1], Z[1]], [X[0], Y[1], Z[0]], [-1, 0, 0]);
      f([X[1], Y[0], Z[1]], [X[1], Y[0], Z[0]], [X[1], Y[1], Z[0]], [X[1], Y[1], Z[1]], [1, 0, 0]);
    }
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx, first };
  }

  // src/build/emblems.js
  var T9 = 2 * Math.PI;
  var ring = (r, n2 = 28, y = 0) => Array.from({ length: n2 }, (_, i) => [Math.cos(i / n2 * T9) * r, y, Math.sin(i / n2 * T9) * r]);
  var face = (r, n2 = 24, c = 0) => Array.from({ length: n2 }, (_, i) => [Math.cos(i / n2 * T9) * r, c + Math.sin(i / n2 * T9) * r, 0]);
  var S4 = {
    amphora: (M2) => {
      M2.lathe([[0, 0], [0.03, 0], [0.025, 0.02], [0.09, 0.14], [0.08, 0.2], [0.03, 0.24], [0.028, 0.29], [0.045, 0.3], [0, 0.3]], 24);
      for (const s2 of [-1, 1]) M2.tube([[s2 * 0.03, 0.28, 0], [s2 * 0.09, 0.27, 0], [s2 * 0.1, 0.22, 0], [s2 * 0.075, 0.19, 0]], 9e-3, 8);
    },
    bell: (M2) => {
      M2.lathe([[0.13, 0], [0.12, 0.02], [0.09, 0.08], [0.075, 0.17], [0.04, 0.22], [0, 0.23]], 28);
      M2.lathe([[0, 0.02], [0.128, 5e-3]], 28);
      M2.tube([[0, 0.22, 0], [0.03, 0.26, 0], [0, 0.295, 0], [-0.03, 0.26, 0], [0, 0.22, 0]], 9e-3, 8);
      M2.ball(0.028, 14, 0, -5e-3, 0);
    },
    crown: (M2) => {
      M2.tube(ring(0.12, 32, 0.04), 0.02, 8, true);
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * T9, c = Math.cos(a) * 0.12, s2 = Math.sin(a) * 0.12;
        M2.tube([[c, 0.05, s2], [c * 1.12, 0.14, s2 * 1.12], [c * 1.2, 0.21, s2 * 1.2]], [0.022, 0.014, 4e-3], 8);
        M2.ball(0.017, 10, c * 1.2, 0.225, s2 * 1.2);
      }
    },
    key: (M2) => {
      M2.tube(face(0.055, 24, 0.24), 0.014, 8, true);
      M2.tube([[0, 0.185, 0], [0, 0.1, 0], [0, 0, 0]], 0.014, 10);
      M2.box(0.07, 0.022, 0.018, 0.04, 0.01, 0);
      M2.box(0.055, 0.022, 0.018, 0.032, 0.05, 0);
    },
    hourglass: (M2) => {
      M2.lathe([[0, 0], [0.1, 0], [0.1, 0.02], [0.08, 0.02], [0.075, 0.07], [0.012, 0.15], [0.075, 0.23], [0.08, 0.28], [0.1, 0.28], [0.1, 0.3], [0, 0.3]], 28);
      for (let i = 0; i < 3; i++) M2.cyl(7e-3, 7e-3, 0.26, 8, Math.cos(i / 3 * T9) * 0.088, 0.02, Math.sin(i / 3 * T9) * 0.088);
    },
    egg: (M2) => {
      const p = [];
      for (let i = 0; i <= 16; i++) {
        const a = Math.PI * i / 16;
        p.push([0.095 * Math.sin(a) * (1 + 0.16 * Math.cos(a)), 0.15 - 0.145 * Math.cos(a)]);
      }
      M2.lathe(p, 28);
    },
    star: (M2) => {
      const P2 = Array.from({ length: 10 }, (_, i) => {
        const a = i / 10 * T9 + Math.PI / 2, r = i % 2 ? 0.065 : 0.155;
        return [Math.cos(a) * r, 0.155 + Math.sin(a) * r, 0];
      });
      for (let i = 0; i < 10; i++) {
        M2.tri([0, 0.155, 0.045], P2[i], P2[(i + 1) % 10]);
        M2.tri([0, 0.155, -0.045], P2[(i + 1) % 10], P2[i]);
      }
    },
    anchor: (M2) => {
      M2.tube([[0, 0.02, 0], [0, 0.12, 0], [0, 0.24, 0]], 0.014, 8);
      M2.tube(face(0.028, 16, 0.27), 9e-3, 8, true);
      M2.tube([[-0.07, 0.21, 0], [0, 0.21, 0], [0.07, 0.21, 0]], 0.01, 8);
      M2.tube(Array.from({ length: 13 }, (_, i) => {
        const a = Math.PI * (1.08 + 0.84 * i / 12);
        return [Math.cos(a) * 0.12, 0.14 + Math.sin(a) * 0.12, 0];
      }), Array.from({ length: 13 }, (_, i) => 5e-3 + 0.011 * Math.sin(Math.PI * i / 12)), 8);
    },
    chalice: (M2) => M2.lathe([[0, 0], [0.075, 0], [0.07, 0.015], [0.018, 0.04], [0.016, 0.1], [0.028, 0.12], [0.016, 0.14], [0.06, 0.17], [0.09, 0.22], [0.095, 0.3], [0.087, 0.3], [0.08, 0.23], [0, 0.18]], 28),
    ladder: (M2) => {
      for (const s2 of [-1, 1]) M2.box(0.018, 0.31, 0.018, s2 * 0.055, 0, 0);
      for (let i = 0; i < 6; i++) M2.box(0.11, 0.013, 0.014, 0, 0.025 + i * 0.05, 0);
    },
    shell: (M2) => {
      const p = [], r = [];
      for (let i = 0; i <= 70; i++) {
        const t = i / 70, a = t * T9 * 3.1, q = 0.012 + 0.072 * t * t;
        p.push([Math.cos(a) * q * 1.25, 0.27 - 0.2 * t ** 1.4, Math.sin(a) * q * 1.25]);
        r.push(4e-3 + 0.05 * t * t);
      }
      M2.tube(p, r, 12);
    },
    torch: (M2) => {
      M2.lathe([[0, 0], [0.012, 0], [0.024, 0.15], [0.045, 0.17], [0.045, 0.19], [0, 0.19]], 16);
      M2.lathe([[0, 0.185], [0.036, 0.205], [0.04, 0.23], [0.02, 0.275], [0, 0.31]], 14);
    }
  };
  function emblemMesh(id) {
    const M2 = new Mesher();
    M2.tess = 1;
    M2.in("palace", id, () => {
      M2.mat("gold");
      S4[id](M2);
    });
    return M2.finish().batches[0];
  }

  // src/build/signature.js
  function signature(house) {
    let h = 2166136261;
    const mix4 = (n2) => {
      h = Math.imul(h ^ (n2 | 0), 16777619) >>> 0;
    };
    for (const b of house.batches) {
      for (let i = 0; i < b.key.length; i++) mix4(b.key.charCodeAt(i));
      mix4(b.pos.length);
      mix4(b.idx.length);
      for (let i = 0; i < b.pos.length; i += 303) mix4(Math.round(b.pos[i] * 100));
    }
    return h.toString(16);
  }

  // src/render/textures/dining-kitchen.js
  var dining_kitchen_default2 = (H2) => {
    const { noise: noise3, fbm: fbm2, courses: courses2, shade: shade2, blend: blend2, smooth: smooth2, clamp: clamp3, hash: hash2 } = H2;
    const st = (a, b, x) => smooth2(clamp3((x - a) / (b - a)));
    const W4 = 5.4, HH = 1.95, TREES2 = [];
    for (let k = 0; k < 3; k++) for (let i = 0; i < [11, 10, 5][k]; i++) {
      const a = hash2(i * 7 + 3, k * 31 + 5), b = hash2(i * 13 + 1, k * 17 + 9), c = hash2(i * 5 + 11, k * 23 + 2);
      TREES2.push([(i + 0.15 + 0.7 * a) / [11, 10, 5][k] * W4, k, [0.17, 0.34, 0.95][k] * (0.75 + 0.5 * b), k === 2 ? i % 2 ? 1 : 0 : c < 0.45 ? 0 : c < 0.75 ? 1 : 2]);
    }
    const ridge = (x, k) => [1.02 + 0.13 * Math.sin(x * 1.1 + 0.6) + 0.07 * Math.sin(x * 2.7), 0.72 + 0.07 * Math.sin(x * 1.6 + 2.2) + 0.03 * Math.sin(x * 4.1), 0.52 + 0.08 * Math.sin(x * 1.25 + 4) + 0.02 * Math.sin(x * 5.3), 0.2 + 0.09 * Math.cos(x * 1.16) + 0.02 * Math.sin(x * 6)][k];
    const INK = [[0.47, 0.57, 0.6], [0.33, 0.44, 0.45], [0.2, 0.3, 0.31]];
    const FRUIT = [
      // натюрморт: cx, cy, rx, ry, цвет
      [0.3, 0.36, 0.105, 0.12, [0.72, 0.5, 0.13]],
      [0.47, 0.33, 0.1, 0.115, [0.66, 0.2, 0.12]],
      [0.385, 0.47, 0.095, 0.11, [0.75, 0.36, 0.14]],
      [0.2, 0.3, 0.075, 0.085, [0.42, 0.45, 0.16]],
      ...Array.from({ length: 13 }, (_, i) => [0.56 + 0.032 * (i % 4) + 0.014 * (i >> 2), 0.265 + 0.044 * (i >> 2) - 6e-3 * (i % 4), 0.024, 0.031, [0.24, 0.12, 0.26]])
    ];
    return {
      pinstripe: (u, v, c) => {
        const n2 = fbm2(u, v, 24, 3, 3), a = Math.abs(u * 6 % 1 - 0.5) * 2, s2 = st(0.42, 0.5, a), l = st(0.05, 0, Math.abs(a - 0.62));
        return [...blend2(shade2(c, (0.95 + 0.08 * s2) * (0.96 + 0.07 * n2)), shade2(c, 1.28), 0.5 * l), 0.5 + 0.3 * s2];
      },
      scenic: (u, v) => {
        const x = u * W4, y = v * HH, paper = 0.95 + 0.08 * fbm2(u, v, 12, 4, 6), cl = fbm2(u, v, 5, 5, 3, 7);
        let c = blend2([0.9, 0.86, 0.74], [0.5, 0.65, 0.76], st(0.95, 1.95, y));
        c = blend2(c, [0.96, 0.92, 0.83], 0.75 * st(0.5, 0.72, cl) * st(0.95, 1.35, y));
        const e = 0.012, far = ridge(x, 0) + 0.05 * (fbm2(u, 0.3, 12, 4, 5) - 0.5);
        if (y < far) c = blend2([0.68, 0.74, 0.74], [0.86, 0.82, 0.7], st(far, 0.6, y));
        const water2 = y < 0.74 && y > 0.4;
        if (water2) c = shade2([0.78, 0.8, 0.74], 0.95 + 0.1 * noise3(u, v, 20, 200, 2));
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
            if (t === 0) m = st(4e-3, -0.018, Math.abs(dx) / h - 0.105 * Math.sin(Math.PI * Math.min(1, q * 0.86 + 0.14)) * (1 + jag));
            else if (t === 1) {
              const e1 = Math.hypot(dx / (h * 0.42), (q - 0.82) / 0.17) + jag, e2 = Math.hypot((dx + h * 0.12) / (h * 0.26), (q - 0.68) / 0.1) + jag;
              m = Math.max(st(1.02, 0.96, Math.min(e1, e2)), Math.abs(dx - 0.03 * h * Math.sin(q * 5)) < h * 0.018 && q < 0.8 ? 1 : 0);
            } else {
              const e1 = Math.hypot(dx / (h * 0.36), (q - 0.5) / 0.46) + jag * 1.2;
              m = st(1.02, 0.97, e1);
            }
            if (m > 0) c = blend2(c, shade2(blend2(INK[k], [0.72, 0.62, 0.38], 0.42 * st(0.45, 0.7, fbm2(u, v, 48, 3, 8)) * (dx < 0 ? 1 : 0.35)), 0.9 + 0.2 * q), m);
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
              if (m) c = shade2([0.95, 0.9, 0.78], s2 * (0.98 - 0.22 * clamp3(dx * 0.6 + 0.3)));
            }
          }
          const r = ridge(x, k + 1) + wob;
          if (y < r && !(k === 0 && y < 0.6 && false)) {
            const g = [[0.6, 0.66, 0.58], [0.47, 0.54, 0.45], [0.27, 0.36, 0.33]][k], f = fbm2(u, v, 30, 4, k + 2, 60);
            const d = clamp3((r - y) / 0.3);
            if (k === 0 && y < r - 0.09 - 0.02 * Math.sin(x * 3)) {
              c = shade2([0.8, 0.81, 0.73], 0.94 + 0.12 * noise3(u, v, 16, 220, 2));
            } else c = blend2(shade2(g, 0.78 + 0.45 * f), [0.8, 0.7, 0.46], 0.3 * (1 - d) * f + e);
          }
        }
        return [...shade2(blend2(c, [0.88, 0.8, 0.64], 0.1), paper), 0.5];
      },
      stillLife: (u, v) => {
        let c = blend2([0.13, 0.1, 0.08], [0.3, 0.24, 0.17], st(1, 0.1, Math.hypot(u - 0.2, v - 0.75)));
        const n2 = fbm2(u, v, 20, 4, 2);
        if (v < 0.26) c = shade2(blend2([0.38, 0.22, 0.12], [0.52, 0.34, 0.18], st(0.02, 0.24, v)), v < 0.05 ? 0.5 : 1);
        const jug2 = (x, y) => {
          const h = (y - 0.24) / 0.52;
          if (h < 0 || h > 1) return 9;
          const w = h < 0.5 ? 0.075 + 0.055 * Math.sin(h * 2 * Math.PI * 0.62 + 0.35) : 0.045 + 0.05 * Math.cos((h - 0.5) * Math.PI);
          return (x - 0.78) / (h > 0.92 ? w * 1.25 : w);
        };
        const j = jug2(u, v);
        if (Math.abs(j) < 1) {
          const l = clamp3(0.55 - 0.75 * j) ** 1.3;
          c = shade2([0.62, 0.66, 0.68], 0.16 + 0.95 * l);
          if (Math.abs(j + 0.45) < 0.07) c = blend2(c, [1, 0.97, 0.9], 0.6);
          if (Math.abs(v - 0.5) < 0.012 || Math.abs(v - 0.47) < 5e-3) c = shade2([0.16, 0.25, 0.42], 0.4 + l);
        }
        const hx = Math.hypot((u - 0.905) / 0.06, (v - 0.58) / 0.12);
        if (hx > 0.75 && hx < 1.05 && u > 0.88) c = shade2([0.62, 0.66, 0.68], 0.3);
        for (const [cx, cy, rx, ry, col] of FRUIT) {
          const sh = Math.hypot((u - cx - rx * 0.5) / (rx * 1.3), (v - (cy - ry * 0.95)) / (ry * 0.24));
          if (sh < 1 && v < 0.27) c = shade2(c, 0.45 + 0.55 * sh);
        }
        for (const [cx, cy, rx, ry, col] of FRUIT) {
          const dx = (u - cx) / rx, dy = (v - cy) / ry, r = dx * dx + dy * dy;
          if (r < 1) {
            const nz = Math.sqrt(1 - r), l = clamp3(-0.55 * dx + 0.55 * dy + 0.62 * nz);
            c = shade2(col, 0.18 + 1.15 * l + 0.12 * (n2 - 0.5));
            if (l > 0.965) c = blend2(c, [1, 0.95, 0.82], (l - 0.965) * 22);
          }
        }
        return [...shade2(c, 0.88 + 0.24 * n2), n2];
      },
      rugDining: (u, v) => {
        const n2 = noise3(u, v, 256, 256, 2), x = u * 5.2, y = v * 3.7, e = Math.min(x, 5.2 - x, y, 3.7 - y), ivory = [0.8, 0.74, 0.61], blue = [0.24, 0.34, 0.45], pale = [0.54, 0.61, 0.62], rust = [0.6, 0.31, 0.18];
        let c;
        const ros = (a, b, k) => {
          a = (a / k % 1 + 1) % 1 - 0.5;
          b = (b / k % 1 + 1) % 1 - 0.5;
          const r = Math.hypot(a, b), t = Math.atan2(b, a);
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
          const a = (x + y) / 0.52, b = (x - y) / 0.52, l = Math.min(Math.abs((a % 1 + 1) % 1 - 0.5), Math.abs((b % 1 + 1) % 1 - 0.5)), q = ros(a + 0.5, b + 0.5, 1);
          c = q === 2 ? rust : q ? pale : l < 0.022 ? pale : ivory;
        }
        return [...shade2(c, 0.84 + 0.26 * n2), n2];
      },
      cabochon: (u, v, c) => {
        const i = Math.floor(u * 2), j = Math.floor(v * 2), a = Math.abs(u * 2 - i - 0.5), b = Math.abs(v * 2 - j - 0.5), d = 1 - a - b - 0.13, m = clamp3(Math.min(d < 0 ? -d / 1.41 : Math.min(0.5 - a, 0.5 - b, d / 1.41)) / 6e-3), n2 = fbm2(u, v, 8, 5, 3), p = noise3(u, v, 70, 70, 4) > 0.88 ? 0.94 : 1;
        const q = d < 0 ? shade2([0.27, 0.33, 0.38], 0.8 + 0.4 * n2) : shade2(blend2(c, [0.76, 0.67, 0.53], 0.45 * hash2(i + 3, j + 8)), (0.88 + 0.22 * n2) * p);
        return [...blend2([0.55, 0.5, 0.42], q, m), m * (0.9 + 0.1 * n2)];
      },
      glaze: (u, v, c) => {
        const [m, id] = courses2(u, v, 4, 8, 6e-3), n2 = fbm2(u, v, 10, 3, 5);
        return [...blend2([0.74, 0.71, 0.64], shade2(blend2(c, [0.62, 0.73, 0.74], 0.55 * id * id), 0.9 + 0.12 * n2 + 0.05 * (id - 0.5)), m), m * (0.8 + 0.2 * n2)];
      },
      butcher: (u, v, c) => {
        const N = 14, y = v * N, r = Math.floor(y), f = y - r, a = (u * 2 + hash2(r, 5)) % 1, k = Math.floor(u * 2 + hash2(r, 5)) % 2, id = hash2(r * 3 + k, 21), e = Math.min(Math.min(f, 1 - f) * 0.057, Math.min(a, 1 - a) * 0.5), m = clamp3(e / 16e-4), g = fbm2(u, v, 4, 4, r % 7, 96);
        return [...shade2(blend2(c, [0.72, 0.58, 0.41], 0.55 * id), (0.8 + 0.2 * id + 0.3 * (g - 0.5)) * (0.72 + 0.28 * m)), m * 0.7 + 0.3 * g];
      },
      wicker: (u, v, c) => {
        const x = u * 12, y = v * 16, i = Math.floor(x), j = Math.floor(y), o = i + j & 1, fx = x - i, fy = y - j, h = o ? Math.sin(fx * Math.PI) * Math.sqrt(Math.sin(fy * Math.PI)) : 0.45 * Math.sin(fy * Math.PI);
        return [...shade2(c, 0.4 + 0.75 * h + 0.1 * hash2(i, j)), h];
      }
    };
  };
  var SIZE = { scenic: 1024, stillLife: 512, rugDining: 1024, cabochon: 768, glaze: 512, butcher: 512, pinstripe: 256, wicker: 256 };

  // src/render/textures/bedroom-bath.js
  var bedroom_bath_default2 = ({ noise: noise3, fbm: fbm2, courses: courses2, marble: marble2, shade: shade2, blend: blend2, smooth: smooth2, clamp: clamp3, mix: mix4, hash: hash2 }) => ({
    // обои в тихую полосу двух тонов с тонкой светлой нитью
    stripe: (u, v, c) => {
      const x = u * 2 % 1, wide = smooth2(clamp3((0.25 - Math.abs(x - 0.5)) * 60)), line = smooth2(clamp3((7e-3 - Math.abs(Math.abs(x - 0.5) - 0.3)) * 260)), n2 = fbm2(u, v, 24, 3, 3);
      return [...blend2(shade2(c, 0.96 + 0.05 * n2 + 0.055 * wide), [0.8, 0.79, 0.74], 0.3 * line), 0.5 + 0.3 * wide];
    },
    quilt: (u, v, c) => {
      const N = 4, a = Math.abs(Math.sin((u + v) * N * Math.PI)), b = Math.abs(Math.sin((u - v) * N * Math.PI)), h = Math.sqrt(Math.min(a, b));
      return [...shade2(c, 0.86 + 0.13 * h + 0.05 * (noise3(u, v, 90, 90, 2) - 0.5)), h];
    },
    rugBedroom: (u, v) => {
      const W4 = 4.2, Hh = 3.6, x = u * W4, y = v * Hh, e = Math.min(x, W4 - x, y, Hh - y), n2 = noise3(u, v, 256, 256, 2), blue = [0.5, 0.58, 0.65], ivory = [0.84, 0.8, 0.71], grey = [0.72, 0.71, 0.67], rose = [0.72, 0.55, 0.52];
      let c = ivory;
      const cell = (k, r) => {
        const a = (x / k % 1 + 1) % 1 - 0.5, b = (y / k % 1 + 1) % 1 - 0.5;
        return Math.abs(a) + Math.abs(b) < r;
      };
      if (e < 0.05) c = ivory;
      else if (e < 0.36) c = cell(0.18, 0.16) ? ivory : cell(0.18, 0.24) ? rose : blue;
      else if (e < 0.4) c = ivory;
      else if (e < 0.425) c = blue;
      else c = blend2(grey, ivory, cell(0.3, 0.13) ? 0.9 : Math.abs(((x + y) / 0.3 % 1 + 1) % 1 - 0.5) > 0.47 || Math.abs(((x - y) / 0.3 % 1 + 1) % 1 - 0.5) > 0.47 ? 0.75 : 0.15);
      return [...shade2(c, 0.84 + 0.26 * n2), n2];
    },
    rugRound: (u, v) => {
      const X = u - 0.5, Y = v - 0.5, r = Math.hypot(X, Y) * 2, t = Math.atan2(Y, X), n2 = noise3(u, v, 200, 200, 4), blue = [0.54, 0.62, 0.68], ivory = [0.85, 0.81, 0.73];
      const c = r > 0.94 ? ivory : r > 0.8 ? blue : r > 0.76 ? ivory : r < 0.5 + 0.07 * Math.cos(t * 16) ? blend2(blue, ivory, 0.55 + 0.25 * Math.cos(r * 50)) : [0.74, 0.73, 0.69];
      return [...shade2(c, 0.84 + 0.26 * n2), n2];
    },
    artSea: (u, v) => {
      const n2 = fbm2(u, v, 4, 5, 3, 10), hz = 0.4, s2 = Math.exp(-(((u - 0.62) / 0.22) ** 2));
      let c;
      if (v > hz) {
        const t = (v - hz) / (1 - hz), cl = smooth2(clamp3((fbm2(u, v, 3, 5, 8, 7) - 0.42) * 5));
        c = blend2(blend2([0.9, 0.83, 0.7], [0.42, 0.52, 0.62], smooth2(clamp3(t * 1.5))), [0.78, 0.76, 0.75], cl * 0.75);
        c = blend2(c, [0.98, 0.9, 0.74], 0.5 * s2 * Math.exp(-t * 5));
      } else {
        const t = (hz - v) / hz, w = noise3(u, v, 12, 150, 5);
        c = blend2([0.45, 0.55, 0.6], [0.16, 0.26, 0.33], smooth2(clamp3(t * 1.3)));
        c = shade2(c, 0.8 + 0.42 * w);
        c = blend2(c, [0.95, 0.88, 0.74], s2 * clamp3((w - 0.52) * 3) * (1 - 0.6 * t));
        if (t > 0.86 + 0.08 * n2) c = shade2([0.56, 0.5, 0.42], 0.8 + 0.4 * n2);
      }
      const sail = Math.abs(u - 0.33) < 0.018 * (1 - (v - 0.4) / 0.13) && v > 0.4 && v < 0.53;
      if (sail) c = [0.9, 0.87, 0.8];
      if (Math.abs(u - 0.333) < 0.024 && Math.abs(v - 0.396) < 8e-3) c = [0.2, 0.17, 0.16];
      return [...shade2(c, 0.92 + 0.16 * n2), 0.5];
    },
    artFern: (u, v) => {
      const n2 = fbm2(u, v, 6, 4, 6);
      let c = shade2([0.9, 0.86, 0.76], 0.95 + 0.08 * n2);
      const m = Math.min(u, 1 - u, v, 1 - v);
      if (m < 0.11) return [0.94, 0.92, 0.86, 0.5];
      if (m < 0.116) return [0.62, 0.55, 0.42, 0.5];
      const t = (v - 0.18) / 0.66, x = u - 0.5 - 0.05 * Math.sin(t * 2.6), a = Math.abs(x), L = t > 0 && t < 1 ? 0.27 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)) ** 0.7 : 0, q = t * 15 - a * 14, f = Math.abs(q - Math.floor(q) - 0.5);
      if (t > -0.06 && t < 0.99 && a < 5e-3 || a < L && f < 0.36 * Math.sqrt(1 - a / L)) c = shade2([0.29, 0.41, 0.3], 0.75 + 0.5 * n2 + 0.3 * f);
      return [...c, 0.5];
    },
    octagon: (u, v) => {
      const N = 4, x = u * N, y = v * N, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ax = Math.min(fx, 1 - fx), ay = Math.min(fy, 1 - fy), k = 0.2, dd = ax + ay - k, dot = dd < 0, d = dot ? -dd * 0.7 : Math.min(ax, ay, dd * 0.7), m = smooth2(clamp3(d / 9e-3)), id = hash2(i + 3, j * 5 + 1);
      const c = dot ? shade2([0.15, 0.29, 0.3], 0.9 + 0.3 * fbm2(u, v, 16, 3, 2)) : shade2(marble2(u + id * 0.37, v + id * 0.61, [0.92, 0.92, 0.9], [0.6, 0.63, 0.63], 2), 0.96 + 0.05 * id);
      return [...blend2([0.62, 0.6, 0.55], c, m), m];
    },
    marbleTiles: (u, v, c) => {
      const [m, id] = courses2(u, v, 2, 4, 35e-4, 0.5), q = marble2(u + id * 0.43, v + id * 0.71, c, [0.62, 0.65, 0.66], 5);
      return [...blend2([0.66, 0.64, 0.59], shade2(q, 0.95 + 0.06 * id), m), m];
    },
    zellige: (u, v, c) => {
      const [m, id] = courses2(u, v, 8, 8, 6e-3, 0), n2 = fbm2(u, v, 14, 3, 4);
      return [...blend2([0.72, 0.71, 0.66], shade2(blend2(c, [0.3, 0.52, 0.5], 0.5 * id), 0.72 + 0.4 * id + 0.3 * (n2 - 0.5)), m), m * (0.75 + 0.25 * n2)];
    },
    terry: (u, v, c) => {
      const a = noise3(u, v, 70, 70, 1), b = noise3(u, v, 120, 120, 2), h = 0.6 * a + 0.4 * b;
      return [...shade2(c, 0.8 + 0.26 * h), h];
    },
    wicker: (u, v, c) => {
      const N = 14, x = u * N, y = v * N, i = Math.floor(x), j = Math.floor(y), over = i + j & 1, h = Math.abs(Math.sin(Math.PI * (over ? y : x))) * (0.55 + 0.45 * Math.abs(Math.sin(Math.PI * (over ? x : y))));
      return [...shade2(c, 0.5 + 0.6 * h + 0.14 * (hash2(i, j) - 0.5)), h];
    }
  });
  var SIZE2 = { rugBedroom: 1024, rugRound: 512, artSea: 768, artFern: 512, octagon: 1024, marbleTiles: 768, stripe: 256, quilt: 512, terry: 256, wicker: 256 };

  // src/render/textures/garden.js
  var garden_default3 = (H2) => ({
    /** Смальта 4 см: светлый шов, тон гуляет от кубика к кубику. */
    mosaic: (u, v, c) => {
      const [m, id] = H2.courses(u, v, 24, 24, 5e-3, 0);
      return [...H2.blend([0.8, 0.85, 0.82], H2.shade(c, 0.84 + 0.3 * id), m), m];
    },
    /** Котто 24 см с глазурованными вставками на стыках. */
    cotto: (u, v, c) => {
      const N = 5, [m, id, fx, fy] = H2.courses(u, v, N, N, 35e-4, 0), k = Math.min(fx, 1 - fx) + Math.min(fy, 1 - fy), n2 = H2.fbm(u, v, 9, 4, 2);
      if (k < 0.17) return [...H2.shade([0.2, 0.36, 0.38], 0.85 + 0.3 * n2), 0.9];
      if (k < 0.2) return [0.6, 0.52, 0.42, 0.2];
      return [...H2.blend([0.6, 0.52, 0.42], H2.shade(H2.blend(c, [0.84, 0.66, 0.48], 0.5 * id), 0.82 + 0.3 * n2), m), m];
    },
    /** Патина с бурыми потёками вдоль ската. */
    patina: (u, v, c) => {
      const s2 = H2.fbm(u, v, 9, 4, 5, 5), n2 = H2.fbm(u, v, 6, 4, 1);
      return [...H2.blend(H2.shade(c, 0.85 + 0.3 * n2), [0.42, 0.36, 0.26], 0.4 * H2.smooth(H2.clamp((s2 - 0.5) * 3))), n2];
    },
    /** Плетение: прутья через один. */
    wicker: (u, v, c) => {
      const x = u * 6, y = v * 6, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, over = i + j & 1, h = over ? Math.sin(a * Math.PI) * (0.6 + 0.4 * Math.abs(Math.sin(b * 3 * Math.PI))) : Math.sin(b * Math.PI) * (0.6 + 0.4 * Math.abs(Math.sin(a * 3 * Math.PI)));
      return [...H2.shade(c, 0.45 + 0.62 * h), h];
    },
    stripe: (u, v, c) => {
      const s2 = u * 4 % 1 < 0.5, n2 = H2.noise(u, v, 120, 120, 3);
      return [...H2.shade(s2 ? c : [0.95, 0.91, 0.83], 0.88 + 0.16 * n2), n2];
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
  var hash = (i, j) => PERM[PERM[i & 255] + (j & 255)] / 255;
  var smooth = (t) => t * t * (3 - 2 * t);
  var mix3 = (a, b, t) => a + (b - a) * t;
  var clamp2 = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  function noise(u, v, p, q = p, s2 = 0) {
    const x = u * p, y = v * q, i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), m = (k, n2) => (k % n2 + n2) % n2, i0 = m(i, p) + s2 * 17, i1 = m(i + 1, p) + s2 * 17, j0 = m(j, q) + s2 * 31, j1 = m(j + 1, q) + s2 * 31;
    return mix3(mix3(hash(i0, j0), hash(i1, j0), a), mix3(hash(i0, j1), hash(i1, j1), a), b);
  }
  function fbm(u, v, p, oct = 4, s2 = 0, q = p) {
    let f = 0, a = 0.5, t = 0;
    for (let k = 0; k < oct; k++) {
      f += a * noise(u, v, p << k, q << k, s2 + k);
      t += a;
      a *= 0.5;
    }
    return f / t;
  }
  var shade = (c, k) => [clamp2(c[0] * k), clamp2(c[1] * k), clamp2(c[2] * k)];
  var blend = (a, b, t) => [mix3(a[0], b[0], t), mix3(a[1], b[1], t), mix3(a[2], b[2], t)];
  var vein = (u, v, p, s2, w) => {
    const d = fbm(u, v, p, 5, s2) - 0.5;
    return Math.exp(-(d * d) / (w * w));
  };
  function marble(u, v, base3, veinC, s2) {
    const a = vein(u, v, 3, s2, 0.014) * 0.55 * smooth(noise(u, v, 4, 4, s2 + 9)) + vein(u, v, 5, s2 + 4, 8e-3) * 0.3;
    return blend(shade(base3, 0.94 + 0.12 * fbm(u, v, 4, 3, s2 + 2)), veinC, clamp2(a));
  }
  function courses(u, v, cols, rows, j, shift2 = 0.5) {
    const y = v * rows, r = Math.floor(y), x = u * cols + (r & 1) * shift2, c = Math.floor(x), fx = x - c, fy = y - r, d = Math.min(Math.min(fx, 1 - fx) / cols, Math.min(fy, 1 - fy) / rows);
    return [smooth(clamp2(d / j)), hash((c % cols + cols) % cols + r * 13, r * 7 + 3), fx, fy];
  }
  var T10 = {
    stucco: (u, v, c) => {
      const n2 = fbm(u, v, 8, 5), g = fbm(u, v, 3, 3, 7);
      return [...shade(c, 0.95 + 0.06 * n2 + 0.05 * (g - 0.5)), n2];
    },
    limestone: (u, v, c) => {
      const n2 = fbm(u, v, 6, 5, 2), p = noise(u, v, 60, 60, 4) > 0.86 ? 0.93 : 1;
      return [...blend(shade(c, (0.9 + 0.18 * n2) * p), [0.72, 0.66, 0.55], 0.16 * fbm(u, v, 3, 2, 5)), n2 * p];
    },
    ashlar: (u, v, c) => {
      const [m, id] = courses(u, v, 2, 3, 0.012), n2 = fbm(u, v, 10, 4, 3);
      return [...shade(c, (0.82 + 0.2 * n2 + 0.12 * (id - 0.5)) * mix3(0.6, 1, m)), m * (0.75 + 0.25 * n2)];
    },
    brick: (u, v, c) => {
      const [m, id] = courses(u, v, 4, 12, 7e-3), n2 = fbm(u, v, 16, 3, 1);
      return [...blend([c[0] * 1.1, c[0] * 1.02, c[0] * 0.95], shade(c, 0.72 + 0.5 * id + 0.25 * (n2 - 0.5)), m), m * (0.8 + 0.2 * n2)];
    },
    rooftile: (u, v, c) => {
      const cols = 5, rows = 3, y = v * rows, r = Math.floor(y), fy = y - r, x = u * cols, k = Math.floor(x), fx = x - k, id = hash(k + 5 * r, r + 11), arc = Math.sqrt(Math.max(0, 1 - (2 * fx - 1) ** 2)), n2 = fbm(u, v, 12, 3, 2);
      const h = arc * 0.75 + 0.25 * (1 - fy);
      return [...shade(blend(c, [0.72, 0.52, 0.38], 0.5 * id), (0.55 + 0.45 * arc) * (0.75 + 0.3 * n2) * (fy > 0.93 ? 0.6 : 1)), h];
    },
    checker: (u, v) => {
      const i = Math.floor(u * 2), j = Math.floor(v * 2), d = Math.min(Math.min(u * 2 - i, 1 - (u * 2 - i)), Math.min(v * 2 - j, 1 - (v * 2 - j))), dark = i + j & 1, m = clamp2(d / 6e-3), s2 = i * 3 + j * 5;
      const c = dark ? marble(u, v, [0.2, 0.19, 0.19], [0.66, 0.6, 0.52], s2 + 1) : marble(u, v, [0.93, 0.9, 0.85], [0.58, 0.53, 0.47], s2 + 2);
      return [...blend([0.45, 0.42, 0.38], c, m), m];
    },
    marble: (u, v, c) => [...marble(u, v, c, [0.6, 0.56, 0.5], 3), 1],
    marbleDark: (u, v, c) => [...marble(u, v, c, [0.8, 0.7, 0.55], 6), 1],
    parquet: (u, v, c) => {
      const N = 16, x = u * N, y = v * N, i = Math.floor(x), j = Math.floor(y), k = ((i - j) % 8 + 8) % 8, horiz = k < 4;
      let a, b, id;
      if (horiz) {
        a = (k + x - i) / 4;
        b = y - j;
        id = hash(((i - k) % N + N) % N, j);
      } else {
        const q = ((j - i) % 8 + 8) % 8;
        a = (q - 1 + y - j) / 4;
        b = x - i;
        id = hash(((j - (q - 1)) % N + N) % N + 40, i + 9);
      }
      const e = Math.min(Math.min(a, 1 - a) * 4, Math.min(b, 1 - b)), m = smooth(clamp2(e / 0.045)), g = horiz ? fbm(u, v, 4, 4, 2, 64) : fbm(u, v, 64, 4, 2, 4);
      return [...shade(blend(c, [0.72, 0.5, 0.3], 0.35 * id), (0.72 + 0.36 * id + 0.35 * (g - 0.5)) * mix3(0.55, 1, m)), m * 0.8 + 0.2 * g];
    },
    boards: (u, v, c) => {
      const N = 10, y = u * N, r = Math.floor(y), f = y - r, sh = hash(r, 3), a = (v + sh) % 1, e = Math.min(Math.min(f, 1 - f), Math.min(a, 1 - a) * 12), m = smooth(clamp2(e / 0.05)), g = fbm(u, v, 80, 3, r % 5, 4), id = hash(r, 8);
      return [...shade(blend(c, [0.76, 0.58, 0.38], 0.4 * id), (0.78 + 0.25 * id + 0.35 * (g - 0.5)) * mix3(0.5, 1, m)), m * 0.8 + 0.2 * g];
    },
    tile: (u, v, c) => {
      const [m, id] = courses(u, v, 4, 4, 4e-3, 0), n2 = fbm(u, v, 8, 4, 3);
      return [...blend([0.55, 0.52, 0.47], shade(c, 0.93 + 0.06 * id + 0.08 * (n2 - 0.5)), m), m];
    },
    wood: (u, v, c) => {
      const w = fbm(u, v, 2, 3, 4), g = fbm(u + 0.02 * w, v, 3, 4, 2, 48), r = 0.5 + 0.5 * Math.sin((v * 9 + w * 2.2) * 2 * Math.PI);
      return [...shade(c, 0.72 + 0.34 * g + 0.22 * r), g];
    },
    damask: (u, v, c) => {
      const f = (a, b) => {
        a = (a % 1 + 1) % 1 - 0.5;
        b = (b % 1 + 1) % 1 - 0.5;
        const r = Math.hypot(a * 1.55, b), t = Math.atan2(b + 0.08, Math.abs(a) * 1.5), p = 0.19 + 0.13 * Math.abs(Math.sin(t * 3 + 0.6)) * (0.55 + 0.6 * Math.max(0, Math.sin(t))), q = Math.abs(r - 0.43 - 0.03 * Math.cos(t * 4));
        return Math.max(smooth(clamp2((p - r) * 40)) * (1 - 0.85 * smooth(clamp2((p * 0.55 - r) * 40))), smooth(clamp2((0.011 - q) * 110)) * 0.8);
      };
      const m = Math.max(f(u, v), f(u + 0.5, v + 0.5) * (Math.hypot((u + 0.5) % 1 - 0.5, (v + 0.5) % 1 - 0.5) < 0.36 ? 1 : 0)), n2 = fbm(u, v, 32, 3, 3);
      return [...blend(shade(c, 0.97 + 0.05 * n2), shade(c, 1.14), m * 0.5), m];
    },
    weave: (u, v, c) => {
      const N = 40, a = Math.sin(u * N * 2 * Math.PI), b = Math.sin(v * N * 2 * Math.PI), h = 0.5 + 0.25 * (a * b + Math.abs(a) - Math.abs(b)), n2 = fbm(u, v, 6, 3, 2);
      return [...shade(c, 0.86 + 0.16 * h + 0.16 * (n2 - 0.5)), h];
    },
    runner: (u, v, c) => {
      const w = Math.abs((u * 1.5 - 0.72 + 10) % 1.5 - 0), x = u * 1.5 - 0.72, e = Math.abs(x);
      const n2 = noise(u, v, 200, 200, 1), band = e > 0.56 && e < 0.62, line = e > 0.65 && e < 0.665;
      let q = shade(c, 0.88 + 0.22 * n2);
      if (band || line) q = shade([0.78, 0.6, 0.32], 0.85 + 0.2 * n2);
      return [...q, n2];
    },
    rug: (u, v) => {
      const n2 = noise(u, v, 256, 256, 2), W4 = 4.4, H2 = 3.4, x = u * W4, y = v * H2, e = Math.min(Math.min(x, W4 - x), Math.min(y, H2 - y)), red = [0.5, 0.17, 0.14], navy = [0.13, 0.16, 0.27], sand = [0.83, 0.72, 0.52], och = [0.72, 0.5, 0.24];
      const X = Math.abs(x - W4 / 2), Y = Math.abs(y - H2 / 2);
      let c;
      const ros = (a, b, k) => {
        a = (a / k % 1 + 1) % 1 - 0.5;
        b = (b / k % 1 + 1) % 1 - 0.5;
        const r = Math.hypot(a, b), t = Math.atan2(b, a);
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
          if (k > 1 && ros(X + 0.07, Y + 0.07, 0.14)) c = shade(c, 1.25);
        } else {
          const q = ros(x + 0.1, y + 0.1, 0.27);
          c = q === 2 ? sand : q ? och : red;
        }
      }
      return [...shade(c, 0.82 + 0.28 * n2), n2];
    },
    spine: (u, v, c) => {
      const b = v * 0.3 * 100 % 6, l = b > 4.6 && b < 5.2;
      return [...l ? [0.76, 0.6, 0.33] : shade(c, 0.85 + 0.25 * noise(u, v, 30, 30, 5)), 0.5];
    },
    cobalt: (u, v, c) => {
      const a = Math.sin(u * 2 * Math.PI * 6) * Math.sin(v * 2 * Math.PI * 5), l = Math.abs(a) < 0.09;
      return [...l ? [0.85, 0.78, 0.6] : shade(c, 0.95 + 0.15 * a), 0.5];
    },
    globe: (u, v) => {
      const n2 = fbm(u, v, 4, 5, 11, 3), pole = Math.abs(v - 0.5) * 2, land = n2 - 0.06 * pole > 0.52, g = Math.min(Math.abs(u * 24 % 1 - 0.5), Math.abs(v * 12 % 1 - 0.5)) > 0.485, coast = Math.abs(n2 - 0.06 * pole - 0.52) < 7e-3;
      let c = land ? blend([0.74, 0.6, 0.36], [0.55, 0.52, 0.3], clamp2((n2 - 0.52) * 7)) : [0.42, 0.53, 0.5];
      if (pole > 0.86) c = [0.86, 0.82, 0.7];
      if (coast) c = [0.3, 0.22, 0.14];
      else if (g) c = shade(c, 0.82);
      return [...shade(c, 0.93 + 0.12 * noise(u, v, 60, 60, 2)), 0.5];
    },
    grass: (u, v, c) => {
      const n2 = fbm(u, v, 24, 4, 1), f = noise(u, v, 170, 170, 3), g = noise(u, v, 90, 90, 5), l = fbm(u, v, 3, 3, 6);
      return [...blend(shade(c, 0.52 + 0.34 * n2 + 0.5 * f * g + 0.22 * l), [0.62, 0.57, 0.33], 0.32 * g), 0.3 * n2 + 0.7 * f];
    },
    gravel: (u, v, c) => {
      const N = 46;
      let d1 = 9, id = 0;
      const x = u * N, y = v * N, i = Math.floor(x), j = Math.floor(y);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const p = ((i + a) % N + N) % N, q = ((j + b) % N + N) % N, dx = i + a + 0.2 + 0.6 * hash(p, q) - x, dy = j + b + 0.2 + 0.6 * hash(p + 71, q + 13) - y, d = dx * dx + dy * dy;
        if (d < d1) {
          d1 = d;
          id = hash(p + 9, q + 40);
        }
      }
      const h = 1 - Math.sqrt(d1);
      return [...shade(blend(c, [0.62, 0.56, 0.48], id * 0.6), 0.6 + 0.5 * h), h];
    },
    paving: (u, v, c) => {
      const [m, id] = courses(u, v, 3, 4, 7e-3), n2 = fbm(u, v, 9, 5, 4);
      return [...shade(c, (0.84 + 0.16 * id + 0.22 * (n2 - 0.5)) * mix3(0.55, 1, m)), m * (0.85 + 0.15 * n2)];
    },
    bark: (u, v, c) => {
      const n2 = fbm(u, v, 14, 4, 2, 4);
      return [...shade(c, 0.5 + 0.95 * n2), n2];
    },
    hedge: (u, v, c) => {
      const a = noise(u, v, 26, 26, 1), b = noise(u, v, 57, 57, 2), h = Math.max(a, b * 0.95);
      return [...shade(blend(c, [0.5, 0.58, 0.25], 0.4 * b), 0.35 + 0.9 * h), h];
    }
  };
  var H = { noise, fbm, courses, marble, shade, blend, smooth, clamp: clamp2, mix: mix3, hash };
  Object.assign(T10, dining_kitchen_default2(H), bedroom_bath_default2(H), garden_default3(H));
  function landscape(ctx2, W4, H2, dusk) {
    const r = seeded(dusk ? 91 : 17), sky = ctx2.createLinearGradient(0, 0, 0, H2 * 0.62);
    (dusk ? ["#33415f", "#8c6a72", "#e2a35e"] : ["#7fa3bd", "#c4d0c8", "#efdcae"]).forEach((c, i) => sky.addColorStop(i / 2, c));
    ctx2.fillStyle = sky;
    ctx2.fillRect(0, 0, W4, H2);
    ctx2.globalAlpha = 0.9;
    ctx2.fillStyle = dusk ? "#f6d28a" : "#fbf0cd";
    ctx2.beginPath();
    ctx2.arc(W4 * (dusk ? 0.68 : 0.27), H2 * (dusk ? 0.5 : 0.24), H2 * 0.05, 0, 7);
    ctx2.fill();
    ctx2.globalAlpha = 1;
    const pal = dusk ? ["#75606f", "#5a5162", "#474a4c", "#343c33", "#232a20"] : ["#9fb0a6", "#8a9f7e", "#79894f", "#6d7434", "#4d5426"];
    pal.forEach((c, k) => {
      const y0 = H2 * (0.5 + 0.1 * k), a = r() * 6, f = 1.2 + k * 0.5;
      ctx2.fillStyle = c;
      ctx2.beginPath();
      ctx2.moveTo(0, H2);
      const Y = (x) => y0 + H2 * 0.055 * (Math.sin(x / W4 * f * 5 + a) + 0.5 * Math.sin(x / W4 * f * 11 + a * 2));
      for (let x = 0; x <= W4; x += 4) ctx2.lineTo(x, Y(x));
      ctx2.lineTo(W4, H2);
      ctx2.fill();
      if (k > 0) for (let i = 0; i < 3 + k * 2; i++) {
        const x = r() * W4, h = H2 * (0.035 + 0.045 * k) * (0.7 + 0.6 * r()), w = h * 0.17;
        ctx2.fillStyle = dusk ? "#1d2420" : ["#4c5c3c", "#3f5130", "#354526", "#2a381c", "#22301a"][k];
        ctx2.beginPath();
        ctx2.ellipse(x, Y(x) - h * 0.45, w, h * 0.55, 0, 0, 7);
        ctx2.fill();
      }
    });
    for (let i = 0; i < 2600; i++) {
      const x = r() * W4, y = r() * H2, d = ctx2.getImageData ? 0 : 0;
      ctx2.globalAlpha = 0.05;
      ctx2.fillStyle = r() < 0.5 ? "#fff3d0" : "#2a2018";
      ctx2.fillRect(x, y, 3 + r() * 14, 1 + r() * 2.4);
    }
    ctx2.globalAlpha = 1;
  }
  function leafCard(ctx2, S6) {
    ctx2.clearRect(0, 0, S6, S6);
    const r = seeded(5);
    for (let i = 0; i < 46; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * S6 * 0.38, x = S6 / 2 + Math.cos(a) * d, y = S6 / 2 + Math.sin(a) * d, k = 0.7 + r() * 0.5, t = 150 + r() * 80;
      ctx2.save();
      ctx2.translate(x, y);
      ctx2.rotate(r() * 6.283);
      ctx2.fillStyle = `rgb(${t * k | 0},${(t + 12) * k | 0},${t * 0.82 * k | 0})`;
      ctx2.beginPath();
      ctx2.ellipse(0, 0, S6 * 0.085, S6 * 0.036, 0, 0, 7);
      ctx2.fill();
      ctx2.restore();
    }
  }
  var SIZE4 = { ...SIZE, ...SIZE2, ...SIZE3, parquet: 1024, checker: 1024, rug: 1024, rooftile: 512, runner: 512, damask: 512, gravel: 512, grass: 512, ashlar: 512, paving: 512, brick: 512, marble: 512, marbleDark: 512, hedge: 256, weave: 256, spine: 128, cobalt: 256, globe: 512, bark: 256 };
  function paint(name, color, scale = 1) {
    if (name === "painting" || name === "paintingB") {
      const c = document.createElement("canvas");
      c.width = 768;
      c.height = 540;
      landscape(c.getContext("2d"), 768, 540, name === "paintingB");
      return { canvas: c };
    }
    if (name === "leaf") {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      leafCard(c.getContext("2d"), 128);
      return { canvas: c, cut: true };
    }
    const f = T10[name], S6 = Math.max(64, (SIZE4[name] || 384) * scale | 0), rgb = [16, 8, 0].map((s2) => (color >> s2 & 255) / 255), out2 = new Uint8Array(S6 * S6 * 4), h = new Uint8Array(S6 * S6 * 4);
    for (let j = 0, k = 0; j < S6; j++) for (let i = 0; i < S6; i++, k += 4) {
      const p = f(i / S6, j / S6, rgb);
      out2[k] = p[0] * 255;
      out2[k + 1] = p[1] * 255;
      out2[k + 2] = p[2] * 255;
      out2[k + 3] = 255;
      h[k] = h[k + 1] = h[k + 2] = clamp2(p[3]) * 255;
      h[k + 3] = 255;
    }
    return { data: out2, height: h, S: S6 };
  }

  // src/render/shaders.js
  var COMMON = (
    /* glsl */
    `
uniform float uTone; uniform float uExposure; uniform vec3 uFog; uniform float uFogDensity;
vec3 villaTone(vec3 c) { c *= uExposure; const mat3 A = mat3(0.59719, 0.076, 0.0284, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777), B = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  c = A * c; c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081); return clamp(B * c, 0.0, 1.0); }
vec3 villaOut(vec3 c) { if (uTone < 0.5) return c; c = villaTone(c); return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 villaFog(vec3 c, float d) { return mix(c, uFog, 1.0 - exp(-d * d * uFogDensity * uFogDensity)); }
`
  );
  function patch(material, U, opt) {
    material.onBeforeCompile = (s2) => {
      Object.assign(s2.uniforms, U);
      s2.vertexShader = s2.vertexShader.replace("#include <common>", `#include <common>
      attribute vec4 aLight; attribute vec4 aSun; uniform vec4 uSunW; varying vec4 vBake; varying vec3 vWorldP; uniform vec3 uRange; uniform vec4 uFlat;`).replace("#include <worldpos_vertex>", `#include <worldpos_vertex>
      vWorldP = (modelMatrix * vec4(transformed, 1.0)).xyz;
      vBake = uFlat.w > 0.5 ? vec4(uFlat.xyz, 0.0) : vec4(aLight.x * aLight.x * uRange.x, dot(aSun * aSun, uSunW) * uRange.y, aLight.y * aLight.y * uRange.z, (aLight.z * 255.0 - 128.0) / 64.0);`);
      let f = s2.fragmentShader.replace("#include <common>", `#include <common>
      ${COMMON}
      varying vec4 vBake; varying vec3 vWorldP; uniform vec3 uBounceC, uSky, uLampTint, uCutN, uBoxMin, uBoxMax, uEnvPos; uniform float uOutK, uLamp, uCut, uTime, uEnvK, uBoxOn;
      ${opt.mirror ? "uniform samplerCube uCube;" : ""}
      vec3 villaBox(vec3 d) { if (uBoxOn < 0.5) return d; vec3 a = (uBoxMax - vWorldP) / d, b = (uBoxMin - vWorldP) / d, m = max(a, b); float t = max(min(min(m.x, m.y), m.z), 0.0); return vWorldP + d * t - uEnvPos; }`).replace("#include <clipping_planes_fragment>", "if (dot(vWorldP, uCutN) > uCut) discard;").replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>
      float bw = exp2(vBake.w * 0.28); vec3 btint = vec3(bw, 1.0, 1.0 / bw); btint /= dot(btint, vec3(0.2126, 0.7152, 0.0722));
      vec3 bakeE = btint * (uSky * vBake.x + uBounceC * vBake.y) + uLampTint * uLamp * vBake.z;
      irradiance += bakeE * PI;`).replace("#include <lights_fragment_maps>", `
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
      { vec3 rv = reflect(-geometry.viewDir, geometry.normal); rv = inverseTransformDirection(normalize(mix(rv, geometry.normal, material.specularRoughness * material.specularRoughness)), viewMatrix); rv = villaBox(rv);
        ${opt.mirror ? "radiance += textureCube(uCube, rv).rgb;" : `float occ = clamp(dot(bakeE, vec3(0.333)) * 3.2 + 0.25, 0.0, 1.0); radiance += textureCubeUV(envMap, normalize(rv), material.specularRoughness).rgb * uEnvK * ${opt.outdoor ? "1.0" : "mix(1.0, occ, 0.7)"};`} }
      #endif`).replace("#include <tonemapping_fragment>", opt.outdoor ? "gl_FragColor.rgb = villaFog(gl_FragColor.rgb, length(vViewPosition)) * uOutK;" : "").replace("#include <encodings_fragment>", "gl_FragColor.rgb = villaOut(gl_FragColor.rgb);");
      if (opt.glow) f = f.replace("#include <emissivemap_fragment>", `totalEmissiveRadiance *= ${opt.glow === "fire" ? "(0.75 + 0.25 * sin(uTime * 7.0 + vWorldP.x * 90.0) * sin(uTime * 4.3 + vWorldP.z * 70.0))" : "uLamp"};`);
      if (opt.sheen) f = f.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      diffuseColor.rgb *= 1.0 + ${opt.sheen.toFixed(2)} * 3.0 * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);`);
      if (opt.water) f = f.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      { vec2 p = vWorldP.xz * 7.0; float t = uTime; vec2 g = vec2(sin(p.x * 1.3 + p.y * 0.7 + t * 1.7) + 0.7 * sin(p.x * 2.9 - p.y * 2.1 - t * 2.3) + 0.5 * sin(p.y * 5.1 + p.x * 3.7 + t * 3.1), cos(p.y * 1.5 - p.x * 0.6 + t * 1.9) + 0.7 * sin(p.y * 3.1 + p.x * 1.9 - t * 2.1)); vec3 wn = normalize(vec3(g.x * 0.045, 1.0, g.y * 0.045)); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }`);
      s2.fragmentShader = f;
    };
    const key = JSON.stringify(opt);
    material.customProgramCacheKey = () => key;
    return material;
  }
  var SKY_VERT = "varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }";
  var SKY_FRAG = `${COMMON}
varying vec3 vD; uniform vec3 uZenith, uHorizon, uSunDir, uSunCol; uniform float uStars, uSunOn;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
void main() { vec3 d = normalize(vD); float y = max(d.y, 0.0), k = pow(1.0 - y, 4.0); vec3 c = mix(uZenith, uHorizon, k);
  float s = max(dot(d, uSunDir), 0.0); c += uSunCol * uSunOn * (0.035 * pow(s, 6.0) + 0.12 * pow(s, 60.0) + 6.0 * smoothstep(0.99985, 0.99995, s));
  if (d.y > 0.02) { vec2 q = d.xz / (d.y + 0.16) * 1.4; float f = smoothstep(0.52, 0.86, fb(q + vec2(3.0, 1.0))); vec3 cl = mix(uHorizon * 1.05, vec3(dot(uHorizon, vec3(0.4))) * 1.4, 0.3) ; c = mix(c, cl, f * 0.55 * smoothstep(0.02, 0.2, d.y)); }
  if (uStars > 0.0 && d.y > 0.0) { vec2 g = vec2(atan(d.x, d.z) * 70.0, asin(d.y) * 110.0), i = floor(g); float r = h2(i); if (r > 0.965) { vec2 o = fract(g) - 0.5; c += uStars * (r - 0.965) * 26.0 * exp(-dot(o, o) * 90.0) * smoothstep(0.0, 0.25, d.y); } }
  gl_FragColor = vec4(villaOut(c), 1.0); }`;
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
  var V3 = (a) => new THREE.Vector3(...a);
  var C3 = (a) => new THREE.Color(...a);
  var YARD = LAMPS.filter((l) => Math.abs(l.pos[0]) > DIM.halfX || Math.abs(l.pos[2]) > DIM.halfZ);
  function lampAt(x, y, z) {
    let s2 = 0;
    for (const l of YARD) {
      const d = (x - l.pos[0]) ** 2 + (y - l.pos[1]) ** 2 + (z - l.pos[2]) ** 2;
      if (d < 90) s2 += 0.45 * l.power / (d + 0.4);
    }
    return Math.min(255, 255 * Math.sqrt(s2 / RANGE.lamp));
  }
  var OUT = /* @__PURE__ */ new Set(["court", "portico", "terrace", "garden", "side", "facade", "roof"]);
  var ENV_AT = { out: [3, 2.2, 19], foyer: [2.75, 1.6, 3.4], landing: [0.6, 5.3, -4.9], living: [-6, 1.6, 4.6], bedroom: [-7, 5.2, 6], bath: [6.6, 5.2, -5.6] };
  var QUALITY = {
    high: { shadow: 4096, dpr: 2, env: 256, tex: 1, bump: true, aniso: 8 },
    eco: { shadow: 2048, dpr: 1, env: 128, tex: 0.5, bump: false, aniso: 2 }
  };
  var Engine = class {
    constructor(canvas, quality2) {
      this.q = QUALITY[quality2];
      this.quality = quality2;
      const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
      r.toneMapping = THREE.NoToneMapping;
      r.outputEncoding = THREE.LinearEncoding;
      r.shadowMap.enabled = true;
      r.shadowMap.type = THREE.PCFSoftShadowMap;
      r.shadowMap.autoUpdate = false;
      r.setClearColor(2761244, 1);
      this.dpr = Math.min(window.devicePixelRatio || 1, this.q.dpr);
      this.scene = new THREE.Scene();
      this.cam = new THREE.PerspectiveCamera(52, 1, 0.08, 700);
      this.cam.rotation.order = "YXZ";
      this.top = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
      this.G = { uTone: { value: 1 }, uExposure: { value: 1 }, uOutK: { value: 1 }, uFog: { value: new THREE.Color() }, uFogDensity: { value: 45e-4 }, uRange: { value: new THREE.Vector3(RANGE.sky, RANGE.sun, RANGE.lamp) }, uSky: { value: new THREE.Vector3(1, 1, 1) }, uBounceC: { value: new THREE.Vector3(1, 1, 1) }, uSunW: { value: new THREE.Vector4() }, uLamp: { value: 0 }, uLampTint: { value: V3(LAMP_TINT) }, uCut: { value: 1e9 }, uCutN: { value: new THREE.Vector3(0, 1, 0) }, uTime: { value: 0 }, uEnvK: { value: 1 } };
      this.envs = /* @__PURE__ */ new Map();
      this.byEnv = /* @__PURE__ */ new Map();
      this.tex = /* @__PURE__ */ new Map();
      this.doors = 0;
      this.doorGoal = 0;
      this.hour = HOURS.day;
      this.air = atmosphere(this.hour);
    }
    /** Загрузка по шагам: progress(доля, подпись) вызывается после действительно сделанной работы. */
    async load(light, progress, pause) {
      const house = this.house = buildHouse();
      progress(0.12, "стены и кровля");
      await pause();
      this.baked = !!(light && light.meta.verts === house.verts && light.meta.signature === signature(house) && light.bytes.length === house.verts * (3 + BAKE_HOURS.length));
      const planes = this.baked ? light.bytes : null, n2 = house.verts;
      if (planes) for (let k2 = 0; k2 < 3 + BAKE_HOURS.length; k2++) {
        let v = 0;
        for (let i = k2 * n2; i < (k2 + 1) * n2; i++) planes[i] = v = v + planes[i] & 255;
      }
      progress(0.2, "свет");
      await pause();
      const need = new Set(house.batches.map((b) => b.mat));
      let k = 0;
      for (const id of need) {
        this.textures(id);
        progress(0.2 + 0.45 * ++k / need.size, "мрамор и паркет");
        await pause();
      }
      for (const b of house.batches) {
        const g = new THREE.BufferGeometry(), c = b.pos.length / 3, L = new Uint8Array(c * 4), Q = new Uint8Array(c * 4), m = MATERIALS[b.mat];
        g.setAttribute("position", new THREE.BufferAttribute(b.pos, 3));
        const N = new Int8Array(c * 4);
        for (let i = 0; i < c; i++) for (let j = 0; j < 3; j++) N[i * 4 + j] = Math.round(b.nor[i * 3 + j] * 127);
        g.setAttribute("normal", new THREE.BufferAttribute(N, 4, true));
        g.setAttribute("uv", new THREE.BufferAttribute(b.uv, 2));
        for (let i = 0; i < c; i++) {
          for (let j = 0; j < 3; j++) L[i * 4 + j] = planes ? planes[j * n2 + b.first + i] : [120, 60, 128][j];
          for (let j = 0; j < 4; j++) Q[i * 4 + j] = planes ? planes[(3 + j) * n2 + b.first + i] : 60;
        }
        if (m.nobake) for (let i = 0; i < c; i++) {
          const y = b.pos[i * 3 + 1], d = m.cut ? 0.62 + 0.3 * Math.min(1, Math.max(0, (y + 0.7) / 6)) : 0.85, inside = !OUT.has(b.zone);
          L[i * 4] = 255 * d * (inside ? 0.35 : 0.66);
          L[i * 4 + 1] = inside ? 110 : lampAt(b.pos[i * 3], y, b.pos[i * 3 + 2]);
          L[i * 4 + 2] = 128;
          for (let j = 0; j < 4; j++) Q[i * 4 + j] = inside ? 60 : 105;
        }
        g.setAttribute("aLight", new THREE.BufferAttribute(L, 4, true));
        g.setAttribute("aSun", new THREE.BufferAttribute(Q, 4, true));
        g.setIndex(new THREE.BufferAttribute(b.idx, 1));
        const env = b.layer === "windows" && b.mat === "glass" || OUT.has(b.zone) ? "out" : b.zone, mesh = new THREE.Mesh(g, this.material(b.mat, env, OUT.has(b.zone) || b.mat === "glass"));
        mesh.name = b.key;
        mesh.matrixAutoUpdate = false;
        mesh.userData = { zone: b.zone, layer: b.layer };
        const solid2 = !m.opacity && b.mat !== "hills" && !m.glow;
        mesh.castShadow = solid2 && b.layer !== "ground";
        mesh.receiveShadow = !m.opacity;
        if (m.cut) mesh.customDepthMaterial = this.cutDepth(b.mat);
        if (m.opacity) mesh.renderOrder = m.water ? 1 : 2;
        this.scene.add(mesh);
      }
      this.zoneMean = {};
      if (planes) for (const z of Object.keys(roomByZone)) {
        const m = new Float64Array(2 + BAKE_HOURS.length);
        let c = 0;
        for (const b of house.batches) if (b.zone === z && b.layer === "shell") for (let i = 0; i < b.pos.length / 3; i += 3) {
          const at = (k2) => (planes[k2 * n2 + b.first + i] / 255) ** 2;
          m[0] += at(0) * RANGE.sky;
          m[1] += at(1) * RANGE.lamp;
          for (let k2 = 0; k2 < BAKE_HOURS.length; k2++) m[2 + k2] += at(3 + k2) * RANGE.sun;
          c++;
        }
        if (c) this.zoneMean[z] = m.map((v) => v / c);
      }
      this.buildDoors();
      this.buildParts();
      this.buildTaps();
      this.buildKeys();
      this.buildLights();
      this.buildSky();
      this.buildWater();
      this.buildFire();
      this.buildSections();
      this.palace = new THREE.Group();
      this.scene.add(this.palace);
      progress(0.72, "материалы");
      await pause();
      const pm = this.pmrem = new THREE.PMREMGenerator(this.renderer);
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
        t.wrapS = t.wrapT = p.canvas ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
        t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding;
        t.generateMipmaps = true;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.magFilter = THREE.LinearFilter;
        t.anisotropy = an;
        t.repeat.set(1 / m.size, 1 / m.size);
        t.needsUpdate = true;
        return t;
      };
      if (p.canvas) out2.map = set(new THREE.CanvasTexture(p.canvas), true);
      else {
        out2.map = set(new THREE.DataTexture(p.data, p.S, p.S, THREE.RGBAFormat), true);
        if (m.bump && this.q.bump) out2.bump = set(new THREE.DataTexture(p.height, p.S, p.S, THREE.RGBAFormat), false);
      }
      this.tex.set(key, out2);
      return out2;
    }
    material(id, env, outdoor, flat3 = null) {
      const key = id + "|" + env + "|" + (flat3 ? "flat" : "");
      this.mats = this.mats || /* @__PURE__ */ new Map();
      if (this.mats.has(key)) return this.mats.get(key);
      const m = MATERIALS[id], t = this.textures(id), o = { color: t.map && !m.cut ? 16777215 : m.color, roughness: m.rough, metalness: m.metal };
      if (t.map) o.map = t.map;
      if (t.bump) {
        o.bumpMap = t.bump;
        o.bumpScale = 7e-3 * m.bump;
      }
      if (m.cut) o.alphaTest = 0.45;
      if (m.double) o.side = THREE.DoubleSide;
      if (m.opacity) {
        o.transparent = true;
        o.opacity = m.opacity;
        o.depthWrite = !!m.water;
      }
      if (m.glow) {
        const k = { lamp: 7, shade: 0.75, fire: 3 }[m.glow];
        o.emissive = m.glow === "fire" ? new THREE.Color(1, 0.22, 0.04) : C3(LAMP_TINT);
        o.emissiveIntensity = k;
      }
      const mat = new THREE.MeshStandardMaterial(o), z = zoneById[env], own = { uBoxOn: { value: 0 }, uBoxMin: { value: new THREE.Vector3() }, uBoxMax: { value: new THREE.Vector3() }, uEnvPos: { value: new THREE.Vector3() }, uFlat: { value: flat3 || new THREE.Vector4(0, 0, 0, 0) }, uCube: { value: null } };
      if (!m.cut) mat.shadowSide = THREE.DoubleSide;
      if (z && z.floor !== null) {
        const hall = env === "foyer" || env === "landing", y0 = hall ? 0 : FLOORS[z.floor].y, y1 = hall ? FLOORS[1].ceiling : FLOORS[z.floor].ceiling, r = hall ? zoneById.landing.rect : z.rect;
        own.uBoxOn.value = 1;
        own.uBoxMin.value.set(r[0], y0, r[1]);
        own.uBoxMax.value.set(r[2], y1, r[3]);
        own.uEnvPos.value.set(...this.envAt(env));
      }
      patch(mat, { ...this.G, ...own }, { mirror: id === "mirror" || void 0, outdoor: outdoor || void 0, glow: m.glow, sheen: m.sheen, water: m.water });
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
      const rt = old ? old.rt : new THREE.WebGLCubeRenderTarget(size, { format: THREE.RGBAFormat, type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      const cc = new THREE.CubeCamera(0.05, 700, rt), g = this.G, keep = [g.uCut.value, this.palace && this.palace.visible];
      cc.position.set(...this.envAt(zone));
      cc.updateMatrixWorld(true);
      if (!this.first) {
        this.first = this.pmrem.fromCubemap(this.blank());
        for (const m of this.mats.values()) {
          m.envMap = this.first.texture;
          m.userData.own.uCube.value = rt.texture;
        }
      }
      g.uTone.value = 0;
      g.uCut.value = 1e9;
      if (this.palace) this.palace.visible = false;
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
      g.uTone.value = 1;
      g.uCut.value = keep[0];
      if (this.palace) this.palace.visible = keep[1];
      const pm = this.pmrem.fromCubemap(rt.texture);
      this.envs.set(zone, { rt, pm });
      if (old) old.pm.dispose();
      for (const m of this.byEnv.get(zone) || []) {
        m.envMap = pm.texture;
        m.userData.own.uCube.value = rt.texture;
      }
      if (zone === "out" || zone === "foyer") {
        for (const [z, list] of this.byEnv) if (z !== "out" && !this.envs.has(z)) for (const m of list) {
          m.envMap = pm.texture;
        }
      }
    }
    blank() {
      const rt = new THREE.WebGLCubeRenderTarget(16, { format: THREE.RGBAFormat, type: THREE.HalfFloatType });
      const cc = new THREE.CubeCamera(0.1, 10, rt), s2 = new THREE.Scene();
      this.renderer.setClearColor(7170658, 1);
      cc.update(this.renderer, s2);
      this.renderer.setClearColor(2761244, 1);
      return rt.texture;
    }
    /** Отражения зоны готовятся при первом входе и после смены света. */
    ready(zone) {
      if (zone && zoneById[zone] && zoneById[zone].floor !== null && !this.stale && this.envMood(zone) !== this.hour) {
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
      const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.textures(id).map, alphaTest: 0.45 });
      m.side = THREE.DoubleSide;
      return m;
    }
    buildDoors() {
      const d = buildDynamic();
      this.leaves = [-1, 1].map((s2) => {
        const g = new THREE.Group();
        g.position.set(s2 * 0.95, 0, 8.96);
        this.scene.add(g);
        return g;
      });
      const flat3 = new THREE.Vector4(0.2, 0.08, 0.22, 1);
      for (const b of d.batches) {
        const g = new THREE.BufferGeometry(), c = b.pos.length / 3;
        g.setAttribute("position", new THREE.BufferAttribute(b.pos, 3));
        g.setAttribute("normal", new THREE.BufferAttribute(b.nor, 3));
        g.setAttribute("uv", new THREE.BufferAttribute(b.uv, 2));
        g.setAttribute("aLight", new THREE.BufferAttribute(new Uint8Array(c * 4), 4, true));
        g.setAttribute("aSun", g.getAttribute("aLight"));
        g.setIndex(new THREE.BufferAttribute(b.idx, 1));
        const m = new THREE.Mesh(g, this.material(b.mat, "foyer", false, flat3));
        m.castShadow = m.receiveShadow = true;
        this.leaves[b.layer === "leafR" ? 1 : 0].add(m);
      }
    }
    buildLights() {
      const s2 = this.sun = new THREE.DirectionalLight(16777215, 1);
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
      const f = this.fire = new THREE.PointLight(16777215, 1, 6.5, 1.6);
      f.color.setRGB(1, 0.42, 0.13);
      f.position.set(-11, 0.55, 4.5);
      this.scene.add(f);
    }
    buildSky() {
      const U = this.skyU = { ...this.G, uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uSunDir: { value: V3(SUN.dir) }, uSunCol: { value: C3(SUN.color) }, uStars: { value: 0 }, uSunOn: { value: 1 } };
      const m = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), new THREE.ShaderMaterial({ uniforms: U, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false }));
      m.renderOrder = -1;
      m.frustumCulled = false;
      this.sky = m;
      this.scene.add(m);
    }
    buildWater() {
      const U = { ...this.G, uJet: { value: new THREE.Color(0.75, 0.82, 0.85) } }, mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: JET_VERT, fragmentShader: JET_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide });
      this.jetU = U;
      const pos = [], uv = [], idx = [], y0 = DIM.ground;
      const ribbon = (f, w, n2 = 14) => {
        for (const turn of [0, Math.PI / 2]) {
          const b = pos.length / 3;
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
            const q = b + i * 2;
            idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3);
          }
        }
      };
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * 2 * Math.PI, c = Math.cos(a), s2 = Math.sin(a);
        ribbon((t) => [FOUNTAIN.x + c * (0.44 + 0.42 * t), y0 + 2.12 + 0.22 * t - 0.84 * t * t, FOUNTAIN.z + s2 * (0.44 + 0.42 * t), -s2, c], 0.012);
      }
      for (let i = 0; i < 16; i++) {
        const a = (i + 0.5) / 16 * 2 * Math.PI, c = Math.cos(a), s2 = Math.sin(a);
        ribbon((t) => [FOUNTAIN.x + c * (1.18 + 0.5 * t), y0 + 1.53 + 0.12 * t - 1.2 * t * t, FOUNTAIN.z + s2 * (1.18 + 0.5 * t), -s2, c], 0.014);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uv), 2));
      g.setIndex(idx);
      this.jets = new THREE.Mesh(g, mat);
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
    /** Свет запечён для открытой створки, и её сторона у стены тёмная. Для закрытой каждая вершина берёт свет лучшей из двух сторон полотна. */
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
      const n2 = hi[0] - lo[0] < hi[1] - lo[1] ? 0 : 1, mid = (lo[n2] + hi[n2]) / 2, key = (u, y, d) => `${Math.round(u * 80)},${Math.round(y * 80)},${d > 0 ? 1 : 0}`, best = /* @__PURE__ */ new Map(), L = (m) => [m.geometry.attributes.aLight, m.geometry.attributes.aSun], mean = new Float64Array(8);
      for (const [m, i, q, y] of P2) {
        const k = key(q[1 - n2], y, q[n2] - mid), v = L(m).flatMap((a) => Array.from(a.array.subarray(i * 4, i * 4 + 4))), w = best.get(k);
        best.set(k, w ? w.map((o, j) => Math.max(o, v[j])) : v);
        v.forEach((o, j) => {
          mean[j] += 1.4 * o / P2.length;
        });
      }
      p.light = p.meshes.map((m) => L(m).map((a) => ({ a, open: a.array.slice(), shut: a.array.slice() })));
      for (const [m, i, q, y] of P2) {
        const w = best.get(key(q[1 - n2], y, mid - q[n2])) || mean, g = p.light[p.meshes.indexOf(m)];
        for (let j = 0; j < 8; j++) {
          const o = g[j >> 2].shut;
          o[i * 4 + (j & 3)] = Math.min(255, Math.max(o[i * 4 + (j & 3)], w[j]));
        }
      }
    }
    turnPart(id, angle) {
      const p = this.parts.get(id);
      if (!p) return;
      p.angle = angle;
      const [x, y, z] = p.def.pivot, M2 = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationAxis(V3(p.def.axis).normalize(), angle)).multiply(new THREE.Matrix4().makeTranslation(-x, -y, -z));
      for (const m of p.meshes) {
        m.matrix.copy(M2);
        m.matrixWorldNeedsUpdate = true;
      }
      if (p.light) {
        const k = Math.min(1, Math.abs(angle / p.def.closed));
        for (const { a, open, shut } of p.light.flat()) {
          for (let i = 0; i < open.length; i++) a.array[i] = open[i] + (shut[i] - open[i]) * k;
          a.needsUpdate = true;
        }
      }
    }
    /** Дверь комнаты: закрыть или открыть обе створки. */
    setDoor(id, shut) {
      shut ? this.shut.add(id) : this.shut.delete(id);
      for (const [k, p] of this.parts) if (p.def.door === id) p.goal = shut ? p.def.closed : 0;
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
        const pos = [], uv = [], idx = [], [x, y, z] = a.from, H2 = y - a.bottom;
        for (let k = 0; k < a.n; k++) {
          const q = k * 2.39996, r = a.spread * Math.sqrt((k + 0.5) / a.n), X = x + (a.n > 1 ? Math.cos(q) * r : 0), Z = z + (a.n > 1 ? Math.sin(q) * r : 0), w = a.n > 1 ? 28e-4 : 85e-4, off = k * 0.37;
          for (const t of [0, Math.PI / 2]) {
            const b = pos.length / 3;
            for (let i = 0; i <= 8; i++) for (const s2 of [-1, 1]) {
              const f = i / 8, ww = w * (1 - 0.25 * f);
              pos.push(X + Math.cos(t) * ww * s2, y - H2 * f, Z + Math.sin(t) * ww * s2);
              uv.push(off + f * H2 * 0.9, (s2 + 1) / 2);
            }
            for (let i = 0; i < 8; i++) {
              const q2 = b + i * 2;
              idx.push(q2, q2 + 1, q2 + 2, q2 + 2, q2 + 1, q2 + 3);
            }
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
        g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uv), 2));
        g.setIndex(idx);
        const U = { ...this.G, uJet: { value: new THREE.Color(0.3, 0.33, 0.34) } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: JET_VERT, fragmentShader: JET_FRAG.replace("* (1.0 - 0.5 * vU.x)", ""), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
        m.visible = false;
        m.renderOrder = 3;
        this.taps.set(a.id, { mesh: m, on: false, U });
        this.scene.add(m);
      }
    }
    setTap(id, on) {
      const t = this.taps.get(id);
      t.on = on;
      t.mesh.visible = on;
    }
    buildKeys() {
      const it = roomByZone.living.items.find((i) => i.id === "piano");
      this.keyLayout = layout(PIANO.width);
      const k = this.keyGeo = keyMesh(this.keyLayout, PIANO.top, PIANO.front), n2 = k.pos.length / 3, P2 = new THREE.BufferAttribute(k.pos, 3), N = new THREE.BufferAttribute(k.nor, 3), uv = new THREE.BufferAttribute(new Float32Array(n2 * 2), 2), Z = new THREE.BufferAttribute(new Uint8Array(n2 * 4), 4, true), flat3 = new THREE.Vector4(0.2, 0.1, 0.32, 1);
      const g = this.keys = new THREE.Group();
      g.position.set(it.x, 0, it.z);
      g.rotation.y = it.ry;
      for (const [c, mat] of [["white", "ivory"], ["black", "ebony"]]) {
        const q = new THREE.BufferGeometry();
        q.setAttribute("position", P2);
        q.setAttribute("normal", N);
        q.setAttribute("uv", uv);
        q.setAttribute("aLight", Z);
        q.setAttribute("aSun", Z);
        q.setIndex(k.idx[c]);
        const m = new THREE.Mesh(q, this.material(mat, "living", false, flat3));
        m.receiveShadow = true;
        m.frustumCulled = false;
        g.add(m);
      }
      this.keyPos = P2;
      this.keyDown = /* @__PURE__ */ new Set();
      this.scene.add(g);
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
      const o = this.camera.position, v = new THREE.Vector3(x / this.w * 2 - 1, 1 - y / this.h * 2, 0.5).unproject(this.camera).sub(o).normalize();
      return { o: [o.x, o.y, o.z], d: [v.x, v.y, v.z] };
    }
    buildFire() {
      this.flames = new THREE.Group();
      const it = roomByZone.living.items.find((i) => i.id === "fireplace");
      this.fireU = [];
      for (let i = 0; i < 4; i++) {
        const U = { ...this.G, uSeed: { value: i * 1.37 }, uPower: { value: 1 } };
        this.fireU.push(U);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(i === 3 ? 0.62 : 0.5, i % 2 ? 0.48 : 0.6), new THREE.ShaderMaterial({ uniforms: U, vertexShader: FIRE_VERT, fragmentShader: FIRE_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
        m.position.set(it.x + 0.06 + [0.02, -0.06, 0.08, -0.12][i], 0.38 + (i % 2 ? -0.03 : 0.02), it.z + [0, 0.1, -0.1, 0][i]);
        m.rotation.y = Math.PI / 2 + [0.1, 0.5, -0.5, 0][i];
        m.renderOrder = 4;
        this.flames.add(m);
      }
      this.scene.add(this.flames);
    }
    /** Заливка разрезанных стен для плана: отрезки стен без проёмов, окна — тонкой линией. */
    buildSections() {
      this.sections = new THREE.Group();
      const ink = new THREE.MeshBasicMaterial({ color: 3089952 }), pane = new THREE.MeshBasicMaterial({ color: 10467003 });
      for (const f of FLOORS) {
        const g = new THREE.Group(), y = f.y + 1.31;
        const add = (w, a, b, t, m) => {
          if (b - a < 0.01) return;
          const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
          q.rotation.x = -Math.PI / 2;
          const mid = (a + b) / 2;
          if (w.axis === "x") {
            q.position.set(mid, y, w.at);
            q.scale.set(b - a, t, 1);
          } else {
            q.position.set(w.at, y, mid);
            q.scale.set(t, b - a, 1);
          }
          g.add(q);
        };
        for (const w of WALLS.filter((q) => q.floor === f.index)) {
          let c = w.from;
          for (const o of OPENINGS.filter((q) => q.wall === w.id).sort((a, b) => a.at - b.at)) {
            add(w, c, o.at - o.w / 2, w.t, ink);
            if (o.type === "window") add(w, o.at - o.w / 2, o.at + o.w / 2, 0.08, pane);
            c = o.at + o.w / 2;
          }
          add(w, c, w.to, w.t, ink);
        }
        const up = f.index === 1, flat3 = new THREE.MeshBasicMaterial({ color: 10127988 }), z0 = STAIR.endZ, z1 = up ? STAIR.startZ : STAIR.startZ - 7 * STAIR.tread, bar = (a, b, m, h) => {
          const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
          q.rotation.x = -Math.PI / 2;
          q.position.set(0, h, (a + b) / 2);
          q.scale.set(2 * STAIR.halfWidth, b - a, 1);
          g.add(q);
        };
        if (!up) {
          bar(z0, z1, flat3, y - 4e-3);
          for (let i = 7; i <= 21; i++) {
            const z = i <= 10 ? STAIR.startZ - i * STAIR.tread : STAIR.landingTo - (i - 11) * STAIR.tread;
            bar(z - 0.015, z + 0.015, ink, y - 2e-3);
          }
        }
        g.userData.floor = f.index;
        this.sections.add(g);
      }
      const tone = { ink, pane, solid: new THREE.MeshBasicMaterial({ color: 7035464 }) }, two = Object.values(tone);
      two.forEach((m) => {
        m.side = THREE.DoubleSide;
      });
      for (const [id, s2] of Object.entries(SECTIONS)) {
        const g = new THREE.Group(), long = s2.axis === "x", e = s2.at - s2.look * 4e-3;
        const put = (a2, y, w, h, m, r = 0) => {
          const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
          if (long) {
            q.position.set(e, y, a2);
            q.rotation.set(0, Math.PI / 2, 0);
            q.rotateZ(-r);
          } else {
            q.position.set(a2, y, e);
            q.rotation.z = r;
          }
          g.add(q);
        };
        for (const r of sectionRects(id)) put((r.a + r.b) / 2, (r.y0 + r.y1) / 2, r.b - r.a, r.y1 - r.y0, tone[r.kind]);
        const k = (DIM.ridge - DIM.eaves) / (DIM.halfZ + DIM.overhang), E2 = (long ? DIM.halfZ : DIM.halfX) + DIM.overhang, flat3 = long ? 0 : Math.min(DIM.ridge, DIM.eaves + k * (DIM.halfZ + DIM.overhang - Math.abs(s2.at))), top2 = long ? DIM.ridge : flat3, run = (top2 - DIM.eaves) / k, a = Math.atan(k), len2 = Math.hypot(run, top2 - DIM.eaves);
        for (const q of [-1, 1]) put(q * (E2 - run / 2), (DIM.eaves + top2) / 2 - 0.08, len2, 0.16, ink, -q * a);
        if (!long) put(0, top2 - 0.08, 2 * (E2 - run), 0.16, ink);
        g.userData.floor = id;
        this.sections.add(g);
      }
      this.sections.visible = false;
      this.scene.add(this.sections);
    }
    /** Перевести часы: солнце, небо, лампы. Отражения обновляет settle() — это дороже. */
    applyHour(hour) {
      const m = this.air = atmosphere(hour), g = this.G;
      this.hour = hour;
      g.uSky.value.set(...m.sky);
      g.uBounceC.value.set(...m.tint.map((v) => v * m.bounce));
      g.uSunW.value.set(...m.weights);
      g.uLamp.value = m.lamp;
      g.uFog.value.setRGB(...m.fog);
      this.fire.userData.k = m.fire * (this.fireOff ? 0 : 1);
      const c = [0, 2, 9];
      this.sun.intensity = m.sun;
      this.sun.color.setRGB(...SUN.color.map((v, i) => v * m.tint[i]));
      if (m.sun > 1e-3) {
        this.sun.position.set(...c.map((v, i) => v + m.dir[i] * 90));
        this.renderer.shadowMap.needsUpdate = true;
      }
      this.turnPart("clock-hour", -hour * Math.PI / 6 + 1.72);
      this.turnPart("clock-minute", -(hour % 1) * 2 * Math.PI - 0.95);
      const S6 = this.skyU;
      S6.uZenith.value.setRGB(...m.zenith);
      S6.uHorizon.value.setRGB(...m.horizon);
      S6.uSunOn.value = m.sun;
      S6.uStars.value = m.stars;
      S6.uSunDir.value.set(...m.dir);
      S6.uSunCol.value.copy(this.sun.color);
      this.jetU.uJet.value.setRGB(...m.jet);
      this.stale = true;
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
      const M2 = this.zoneMean, a = this.air, f = (m) => m ? m[0] * a.sky[1] + m[1] * a.lamp * 0.6 + a.weights.reduce((s2, w, k) => s2 + w * m[2 + k], 0) * a.bounce : 0, x = f(M2[zone]), y = f(M2.living);
      const day = Math.min(1, a.weights.reduce((s2, w) => s2 + w, 0)), eye = 1 + ((roomByZone[zone] || {}).eye - 1 || 0) * day;
      return x > 0 && y > 0 ? Math.min(3, Math.max(0.8, (y / x) ** 0.95)) * eye : 1;
    }
    resize(w, h) {
      this.w = w;
      this.h = h;
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(w, h, false);
      this.cam.aspect = w / h;
      this.cam.updateProjectionMatrix();
    }
    /** Знаки дворца: список { at, emblem, hue, shown, current, label }. */
    setPalace(list) {
      for (const o of [...this.palace.children]) {
        this.palace.remove(o);
        o.traverse((q) => {
          if (q.isSprite) {
            q.material.map.dispose();
            q.material.dispose();
          }
        });
      }
      this.geo = this.geo || /* @__PURE__ */ new Map();
      for (const p of list) {
        const g = new THREE.Group();
        g.position.set(...p.at);
        g.userData.phase = p.at[0] + p.at[2];
        g.userData.at = p.at;
        if (p.shown) {
          if (!this.geo.has(p.emblem)) {
            const b = emblemMesh(p.emblem), q = new THREE.BufferGeometry();
            q.setAttribute("position", new THREE.BufferAttribute(b.pos, 3));
            q.setAttribute("normal", new THREE.BufferAttribute(b.nor, 3));
            q.setAttribute("uv", new THREE.BufferAttribute(b.uv, 2));
            q.setAttribute("aLight", new THREE.BufferAttribute(new Uint8Array(b.pos.length / 3 * 4), 4, true));
            q.setAttribute("aSun", q.getAttribute("aLight"));
            q.setIndex(new THREE.BufferAttribute(b.idx, 1));
            this.geo.set(p.emblem, q);
          }
          const c = new THREE.Color().setHSL(p.hue / 360, 0.7, 0.34), mat = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.1, roughness: 0.35 });
          mat.envMap = this.envs.get("out").pm.texture;
          patch(mat, { ...this.G, uBoxOn: { value: 0 }, uBoxMin: { value: new THREE.Vector3() }, uBoxMax: { value: new THREE.Vector3() }, uEnvPos: { value: new THREE.Vector3() }, uFlat: { value: new THREE.Vector4(0.13, 0.06, 0.3, 1) } }, { emblem: 1 });
          const m = new THREE.Mesh(this.geo.get(p.emblem), mat);
          m.position.y = -0.05;
          m.name = "emblem";
          g.add(m);
        }
        const s2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: plaque(p), transparent: true, depthWrite: false, depthTest: false }));
        const k = p.current ? 1.15 : 0.9;
        s2.scale.set(0.62 * k, 0.186 * k, 1);
        s2.position.y = p.shown ? -0.17 : 0;
        s2.renderOrder = 6;
        g.add(s2);
        this.palace.add(g);
      }
    }
    /** Глаз привыкает к свету: снаружи и внутри разная экспозиция; snap — без привыкания. */
    adapt(pose, zone, dt, snap) {
      const m = this.air, k = pose.mode === "plan" ? "plan" : pose.mode === "visit" && zone && zoneById[zone].floor !== null ? "in" : "out", e = this.G.uExposure;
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
      const set = key ? new Set(this.pvs[key]) : null;
      for (const m of this.scene.children) if (m.isMesh && m.userData.layer) m.visible = !set || set.has(m.userData.zone + "|" + m.userData.layer);
      this.keys.visible = !set || set.has("living|items");
    }
    setView(pose) {
      const S6 = this.sections, plan2 = pose.mode === "plan", cut2 = plan2 ? SECTIONS[pose.floor] : null, floor = plan2 ? pose.floor : -1;
      this.camera = pose.mode === "plan" ? this.top : this.cam;
      S6.visible = plan2;
      if (plan2) S6.children.forEach((g) => {
        g.visible = g.userData.floor === floor;
      });
      this.sky.visible = !plan2;
      this.flames.visible = (!plan2 || !!cut2) && !this.fireOff;
      const N = this.G.uCutN.value;
      if (cut2) {
        N.set(cut2.axis === "x" ? -cut2.look : 0, 0, cut2.axis === "z" ? -cut2.look : 0);
        this.G.uCut.value = -cut2.look * cut2.at;
      } else {
        N.set(0, 1, 0);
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
        const portrait = this.h > this.w ? Math.min(82, pose.fov * 1.28) : pose.fov;
        if (c.fov !== portrait || c.near !== (pose.mode === "orbit" ? 1 : 0.08)) {
          c.fov = portrait;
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
      return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h, front: d < -0.05 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1, dist: -d };
    }
    /** Нужен ли постоянный рендер: видны вода, огонь или движется дверь. */
    live(pose, zone) {
      if (pose.mode === "plan") return !!SECTIONS[pose.floor];
      if (this.doors !== this.doorGoal || this.palace.children.length || [...this.taps.values()].some((t) => t.on)) return true;
      for (const p of this.parts.values()) if (p.spin || p.def.kind === "door" && p.goal !== p.angle) return true;
      if (pose.mode === "orbit") return Math.cos(pose.yaw) > -0.2;
      return zone === "court" || zone === "portico" || zone === "living" || zone === "bath" || zone === "garden" || zone === "terrace" || zone === "side" || zone === "foyer" && pose.pos[0] < 0;
    }
    render(time, dt) {
      this.moveParts(dt);
      this.G.uTime.value = time;
      if (this.doors !== this.doorGoal) {
        const d = Math.sign(this.doorGoal - this.doors) * dt * 0.9;
        this.doors = Math.abs(this.doorGoal - this.doors) <= Math.abs(d) ? this.doorGoal : this.doors + d;
        const a = this.doors * this.doors * (3 - 2 * this.doors) * 1.62;
        this.leaves[0].rotation.y = a;
        this.leaves[1].rotation.y = -a;
        this.renderer.shadowMap.needsUpdate = true;
      }
      const k = this.fire.userData.k;
      this.fire.intensity = k * (1.5 + 0.18 * Math.sin(time * 9.1) + 0.14 * Math.sin(time * 14.7 + 1) + 0.1 * Math.sin(time * 5.3));
      this.palace.children.forEach((g) => {
        g.scale.setScalar(Math.min(2.6, Math.max(1, g.position.distanceTo(this.camera.position) / 3)));
        const e = g.getObjectByName("emblem");
        if (e) {
          e.rotation.y = time * 0.7 + g.userData.phase;
          e.position.y = -0.05 + 0.015 * Math.sin(time * 1.6 + g.userData.phase);
        }
      });
      this.renderer.render(this.scene, this.camera);
    }
    stats() {
      const i = this.renderer.info;
      return { calls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, vertices: this.house.verts, baked: this.baked, quality: this.quality, dpr: this.dpr };
    }
  };
  function plaque(p) {
    const c = document.createElement("canvas");
    c.width = 640;
    c.height = 192;
    const x = c.getContext("2d"), r = 34;
    x.beginPath();
    x.moveTo(r, 6);
    x.arcTo(634, 6, 634, 186, r);
    x.arcTo(634, 186, 6, 186, r);
    x.arcTo(6, 186, 6, 6, r);
    x.arcTo(6, 6, 634, 6, r);
    x.closePath();
    x.fillStyle = p.current ? "rgba(246,236,214,.97)" : "rgba(40,32,26,.84)";
    x.fill();
    x.lineWidth = 6;
    x.strokeStyle = `hsl(${p.hue} 55% ${p.current ? 40 : 58}%)`;
    x.stroke();
    x.fillStyle = p.current ? "#2b211a" : "#f4ead6";
    x.textAlign = "center";
    x.textBaseline = "middle";
    const words = p.label.split(/\s+/), wrap2 = (size) => {
      x.font = `600 ${size}px Cormorant, Georgia, serif`;
      const L = [""];
      for (const w of words) {
        const t = L[L.length - 1] ? L[L.length - 1] + " " + w : w;
        if (x.measureText(t).width <= 570 || !L[L.length - 1]) L[L.length - 1] = t;
        else L.push(w);
      }
      return L;
    };
    let lines = null, s2 = 0;
    for (const [size, max] of [[78, 1], [66, 1], [58, 2], [50, 3]]) {
      const L = wrap2(size);
      if (L.length <= max && L.every((t) => x.measureText(t).width <= 580)) {
        lines = L;
        s2 = size;
        break;
      }
    }
    if (!lines) {
      s2 = 46;
      lines = wrap2(s2);
      if (lines.length > 3) {
        lines = lines.slice(0, 3);
        lines[2] = lines[2].replace(/.{1,2}$/, "") + "…";
      }
    }
    lines.forEach((t, i) => x.fillText(t, 320, 100 + (i - (lines.length - 1) / 2) * s2 * 0.98, 580));
    const q = new THREE.CanvasTexture(c);
    q.anisotropy = 4;
    return q;
  }

  // src/ui/plan.js
  var n = (v) => +v.toFixed(2);
  var rect = (x0, z0, x1, z1, c, a = "") => `<rect class="${c}" x="${n(x0)}" y="${n(z0)}" width="${n(x1 - x0)}" height="${n(z1 - z0)}" ${a}/>`;
  function planSvg(floor, { interactive = true, labels = true } = {}) {
    let s2 = "";
    const zones = ZONES.filter((z) => z.floor === floor || floor === 0 && z.floor === null && z.id !== "garden" && z.id !== "court" && z.id !== "side");
    if (floor === 0) {
      s2 += rect(-9, -12.7, 9, -9.375, "p-out") + rect(-4.7, 9.375, 4.7, 12.4, "p-out");
      for (let i = 0; i < 5; i++) s2 += `<path class="p-step" d="M-3.6 ${12.4 + i * 0.34}H3.6M-2.2 ${-12.7 - i * 0.34}H2.2"/>`;
      for (const x of COLUMNS.xs) s2 += `<circle class="p-ink" cx="${x}" cy="${COLUMNS.z}" r=".34"/>`;
    }
    for (const z of zones) {
      const [x0, z0, x1, z1] = z.rect, r = z.id === "portico" ? [x0, z0, x1, 12.4] : z.id === "terrace" ? [x0, -12.7, x1, z1] : [x0, z0, x1, z1];
      s2 += rect(...r, "p-zone", `data-zone="${z.id}" data-stage="${z.stage}"${interactive ? "" : ""}`);
    }
    if (floor === 1) s2 += rect(VOID.x0, VOID.z0, VOID.x1, VOID.z1, "p-void");
    const st = STAIR;
    for (let i = 0; i <= 21; i++) {
      const z = i <= 10 ? st.startZ - i * st.tread : st.landingTo - (i - 11) * st.tread;
      s2 += `<path class="p-step" d="M-1.2 ${n(z)}H1.2"/>`;
    }
    s2 += `<path class="p-arrow" d="M0 ${st.startZ - 0.2}V${st.endZ + 0.5}m-.35 .5l.35 -.5l.35 .5"/>`;
    for (const w of WALLS.filter((q) => q.floor === floor)) {
      const seg = (a, b, c2, t = w.t) => w.axis === "x" ? rect(a, w.at - t / 2, b, w.at + t / 2, c2) : rect(w.at - t / 2, a, w.at + t / 2, b, c2);
      let c = w.from;
      for (const o of OPENINGS.filter((q) => q.wall === w.id).sort((a, b) => a.at - b.at)) {
        if (o.at - o.w / 2 > c) s2 += seg(c, o.at - o.w / 2, "p-ink");
        if (o.type === "window") s2 += seg(o.at - o.w / 2, o.at + o.w / 2, "p-win", 0.12);
        c = o.at + o.w / 2;
      }
      s2 += seg(c, w.to, "p-ink");
    }
    if (labels) for (const z of zones) {
      if (z.id === "portico" || z.id === "terrace") continue;
      const [x0, z0, x1, z1] = z.rect;
      const y = z.id === "landing" ? -6.4 : z.id === "foyer" ? 7.6 : (z0 + z1) / 2;
      s2 += `<text x="${(x0 + x1) / 2}" y="${y}">${z.title.split(" ").map((w, i, a) => a.length > 1 ? `<tspan x="${(x0 + x1) / 2}" dy="${i ? 1.1 : -0.3}">${w}</tspan>` : w).join("")}</text>`;
    }
    return `<svg class="plan" data-floor="${floor}" viewBox="-13.4 -15 26.8 30" role="img" aria-label="План: ${FLOORS[floor].title}">${s2}<g class="p-you" hidden><path d="M0 0L-1.6 -3.4A3.8 3.8 0 0 1 1.6 -3.4Z"/><circle r=".55"/></g></svg>`;
  }
  function placeYou(svg, pos, yaw, on) {
    const g = svg.querySelector(".p-you");
    if (!g) return;
    g.toggleAttribute("hidden", !on);
    if (on) g.setAttribute("transform", `translate(${n(Math.max(-13, Math.min(13, pos[0])))} ${n(Math.max(-14.5, Math.min(14.5, pos[2])))}) rotate(${n(-yaw * 180 / Math.PI)})`);
  }

  // src/ui/sound.js
  var ctx = null;
  var out = null;
  var wet = null;
  var noise2 = null;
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
    out = ctx.createDynamicsCompressor();
    out.threshold.value = -16;
    out.connect(ctx.destination);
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
    noise2 = ctx.createBuffer(1, sr * 2, sr);
    const d = noise2.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  function pianoSamples(midi, sr) {
    const f0 = 440 * 2 ** ((midi - 69) / 12), T11 = Math.min(7, 1.6 + 5.2 * 2 ** (-(midi - 45) / 18)), n2 = sr * T11 | 0, out2 = new Float32Array(n2), B = 35e-5 * 2 ** ((midi - 60) / 14);
    let peak = 0;
    for (let k = 1; k <= 14; k++) {
      const f = f0 * k * Math.sqrt(1 + B * k * k);
      if (f > sr * 0.42 || f > 11e3) break;
      const a = Math.abs(Math.sin(Math.PI * k * 0.121)) / k ** (0.95 + (midi - 60) * 8e-3), t1 = T11 * 0.42 / (1 + 0.32 * (k - 1)), t2 = t1 * 0.22;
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
      const s3 = pianoSamples(midi, c.sampleRate), b = c.createBuffer(1, s3.length, c.sampleRate);
      b.copyToChannel(s3, 0);
      notes.set(midi, b);
    }
    const s2 = c.createBufferSource(), g = c.createGain();
    s2.buffer = notes.get(midi);
    g.gain.value = 0.5 * vel2;
    s2.connect(g);
    g.connect(out);
    g.connect(wet);
    s2.start();
    return { stop: (soft2 = 0.22) => {
      const t = c.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.exponentialRampToValueAtTime(8e-4, t + soft2);
      s2.stop(t + soft2 + 0.05);
    } };
  }
  function waterOn(id, big = false) {
    const c = start();
    if (!c || water.has(id)) return;
    const s2 = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s2.buffer = noise2;
    s2.loop = true;
    s2.loopStart = Math.random();
    f.type = "bandpass";
    f.frequency.value = big ? 2600 : 1500;
    f.Q.value = 0.5;
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(big ? 0.12 : 0.07, c.currentTime + 0.4);
    s2.connect(f);
    f.connect(g);
    g.connect(out);
    s2.start();
    water.set(id, { s: s2, g, big });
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
    const s2 = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    s2.buffer = noise2;
    f.type = "lowpass";
    f.frequency.value = 260 * k;
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(1e-3, t + 0.16);
    s2.connect(f);
    f.connect(g);
    g.connect(out);
    g.connect(wet);
    s2.start(t, Math.random());
    s2.stop(t + 0.2);
  }
  var quiet = () => {
    for (const id of [...water.keys()]) waterOff(id);
  };

  // src/core/palace.js
  var MAX_ITEMS = 40;
  var EMBLEMS = [["amphora", "амфора"], ["bell", "колокол"], ["crown", "корона"], ["key", "ключ"], ["hourglass", "песочные часы"], ["egg", "яйцо"], ["star", "звезда"], ["anchor", "якорь"], ["chalice", "кубок"], ["ladder", "лесенка"], ["shell", "раковина"], ["torch", "факел"]];
  var parseList = (text) => text.split(/\n|;/).map((s2) => s2.replace(/^\s*(\d+[.)]|[-–—•*])\s*/, "").trim()).filter(Boolean).slice(0, MAX_ITEMS);
  var normal = (s2) => s2.toLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  function distance(a, b) {
    const p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let d = p[0];
      p[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const t = p[j];
        p[j] = Math.min(p[j] + 1, p[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1));
        d = t;
      }
    }
    return p[b.length];
  }
  function matches(answer, text) {
    const a = normal(answer), b = normal(text);
    if (a.length > 0 && distance(a, b) <= Math.floor(b.length / 5)) return true;
    const words = b.split(" "), key = (w) => w.length >= 5;
    return words.length >= 3 && a.split(" ").some((w) => key(w) && words.some((v) => key(v) && distance(w, v) <= Math.floor(v.length / 5)));
  }
  var Palace = class {
    constructor(loci) {
      this.loci = loci;
      this.items = [];
      this.phase = "empty";
      this.index = 0;
      this.order = 1;
    }
    get capacity() {
      return this.loci.length;
    }
    /** Раскладка: по одному образу на место, в порядке обхода. Лишнее возвращается, а не теряется молча. */
    place(texts) {
      const used = texts.slice(0, this.capacity);
      let prev = -1;
      this.items = used.map((text, i) => {
        let h = 7;
        for (const c of text) h = h * 31 + c.codePointAt(0) >>> 0;
        let e = h % EMBLEMS.length;
        if (e === prev) e = (e + 1) % EMBLEMS.length;
        prev = e;
        return { text, locus: this.loci[i], emblem: EMBLEMS[e], hue: (h >>> 5) % 360, state: "hidden", seen: false };
      });
      this.phase = used.length ? "placed" : "empty";
      this.index = 0;
      this.order = 1;
      return texts.slice(this.capacity);
    }
    /** Проверка: order = −1 — обратный обход, с последнего места к первому. */
    recall(order = -1) {
      for (const i of this.items) i.state = "hidden";
      this.phase = "recall";
      this.order = order;
      this.index = order > 0 ? 0 : this.items.length - 1;
    }
    get current() {
      return this.items[this.index] || null;
    }
    step(d = 1) {
      const n2 = this.index + d * (this.phase === "recall" ? this.order : 1);
      if (n2 < 0 || n2 >= this.items.length) return false;
      this.index = n2;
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
    get finished() {
      return this.phase === "recall" && this.items.every((i) => i.state !== "hidden");
    }
    get score() {
      return this.items.filter((i) => i.state === "right").length;
    }
    visible(i) {
      return this.phase === "placed" || this.items[i].state !== "hidden";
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

  // src/ui/palace-panel.js
  var el = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  };
  function mountPalace({ box, loci, viewById: viewById2, goTo: goTo2, engine: engine2, rig: rig2, store: store2, view }) {
    const P2 = new Palace(loci);
    let editing = false, extra = [];
    const draw2 = () => {
      engine2.setPalace(P2.items.map((it, i) => {
        const show = P2.visible(i);
        return { at: it.locus.at, emblem: it.emblem[0], hue: it.hue, shown: show, current: i === P2.index, label: show ? it.text : "?" };
      }));
      rig2.dirty = true;
    };
    const visit2 = () => {
      const c = P2.current;
      if (!c) return;
      if (P2.phase === "placed") c.seen = true;
      const v = viewById2[c.locus.view];
      draw2();
      const s2 = view();
      if (s2.view === v.id && !s2.target && s2.mode === "visit") rig2.turn(c.locus.at, performance.now());
      else goTo2(v.id, c.locus.at);
      render();
    };
    const pick = (i) => {
      if (i < 0 || i >= P2.items.length) return;
      P2.index = i;
      visit2();
    };
    const place = (texts) => {
      extra = P2.place(texts);
      editing = false;
      store2.set("palace", P2.save());
      draw2();
      render();
    };
    const where = (i) => `${zoneById[i.locus.zone].title}, ${i.locus.title.toLowerCase()}`;
    const list = () => {
      const o = el("ol", { className: "loci" });
      P2.items.forEach((it, i) => {
        const show = P2.visible(i), li = el("li", { className: (i === P2.index ? "now " : "") + (P2.phase === "recall" ? it.state : "") }, el("button", { onclick: () => pick(i), title: "Пойти к этому месту" }, el("span", { textContent: i + 1 }), el("div", {}, el("b", { textContent: show ? it.text : "…" }), el("small", { textContent: where(it) + (show && P2.phase === "placed" ? ` — ${it.emblem[1]}` : "") }))));
        o.append(li);
      });
      return o;
    };
    const acts = (...b) => el("div", { className: "acts" }, ...b.filter(Boolean)), btn = (t, f, c = "") => el("button", { textContent: t, onclick: f, className: c });
    function render() {
      paint2();
      box.scrollTop = 0;
    }
    function paint2() {
      box.replaceChildren();
      if (P2.phase === "empty" || editing) {
        const t = el("textarea", { value: P2.items.map((i) => i.text).join("\n"), placeholder: "Например:\nпозвонить в архив\nхлеб\nписьмо Марку\nбилеты на четверг" });
        t.setAttribute("aria-label", "Список, по одному пункту на строку");
        const ol = el("ol", { className: "steps" });
        for (const q of ["Впишите, что хотите запомнить: дела, покупки, тезисы доклада, имена.", `Дом разложит пункты по местам в порядке прогулки, всего мест ${P2.capacity}.`, "Обойдите места. У каждого свяжите пункт с предметом рядом в одну нелепую картину: ёлка торчит из фонтана.", "Пройдите обратно и вспомните. Места напомнят картины, а картины — список."]) ol.append(el("li", { textContent: q }));
        box.append(el("p", { textContent: "Старый приём ораторов: легче запомнить путь по дому, чем список." }), ol, t, acts(btn("Разложить по дому", () => {
          const l = parseList(t.value);
          if (l.length) {
            place(l);
            visit2();
          }
        }, "primary"), P2.items.length ? btn("Отмена", () => {
          editing = false;
          render();
        }) : btn("Подставить пример", () => {
          t.value = "позвонить в архив\nхлеб\nписьмо Марку\nбилеты на четверг\nлампочка в прихожую\nдочитать Спинозу";
          t.focus();
        })));
        return;
      }
      const c = P2.current;
      if (P2.phase === "placed") {
        box.append(el("p", { innerHTML: "" }, el("b", { textContent: c.text }), ` — ${where(c)}. Знак места: ${c.emblem[1]}. Свяжите их в одну яркую, пусть нелепую картину и идите дальше.`), el("p", { className: "fine", textContent: "Нажмите любой пункт ниже или знак в доме, чтобы пойти к нему." }));
        if (extra.length) box.append(el("p", { className: "fine", textContent: `Не поместилось: ${extra.join(", ")}. Мест прибавится, когда будут обставлены остальные комнаты.` }));
        box.append(acts(btn("Назад", () => {
          if (P2.step(-1)) visit2();
        }), P2.index < P2.items.length - 1 ? btn("Следующее место", () => {
          if (P2.step(1)) visit2();
        }, "primary") : null, btn("Проверить себя", () => {
          P2.recall(-1);
          visit2();
        }, P2.index === P2.items.length - 1 ? "primary" : ""), btn("Изменить список", () => {
          editing = true;
          render();
        }), btn("Убрать всё", () => {
          place([]);
        })), list());
        return;
      }
      if (P2.finished) {
        box.append(el("p", {}, el("b", { textContent: `Вспомнено ${P2.score} из ${P2.items.length}.` }), P2.score === P2.items.length ? " Дом держит весь список." : " Вернитесь к местам, которые промолчали, и сделайте их картины резче."), acts(btn("Пройти места заново", () => {
          P2.phase = "placed";
          P2.index = 0;
          visit2();
        }, "primary"), btn("Проверить в прямом порядке", () => {
          P2.recall(1);
          visit2();
        })), list());
        return;
      }
      if (c.state === "hidden") {
        const i = el("input", { type: "text", autocomplete: "off" });
        i.setAttribute("aria-label", "Что лежало на этом месте");
        const go = () => {
          if (!i.value.trim()) return;
          P2.answer(i.value);
          draw2();
          render();
        };
        i.onkeydown = (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            go();
          }
        };
        box.append(el("p", { textContent: `${where(c)}. Что здесь лежало?` }), i, acts(btn("Ответить", go, "primary"), btn("Показать", () => {
          P2.reveal();
          draw2();
          render();
        })), list());
      } else box.append(el("p", {}, c.state === "right" ? "Верно: " : "Здесь было: ", el("b", { textContent: c.text })), acts(btn("Дальше", () => {
        if (P2.step(1)) visit2();
      }, "primary")), list());
    }
    const saved = Palace.texts(store2.get("palace"));
    if (saved.length) place(saved);
    else render();
    return { P: P2, pick, place: (t) => place(parseList(t)), visit: visit2, render, draw: draw2 };
  }

  // src/ui/main.js
  var $ = (id) => document.getElementById(id);
  var D = window.VILLA || {};
  var params = new URLSearchParams(location.search);
  var store = { get(k) {
    try {
      return localStorage.getItem("villa." + k);
    } catch {
      return null;
    }
  }, set(k, v) {
    try {
      localStorage.setItem("villa." + k, v);
    } catch {
    }
  } };
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches || params.has("still");
  var small = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 700;
  var quality = params.get("q") || store.get("quality") || (small ? "eco" : "high");
  var SHEETS = ["rooms", "palace", "light", "help"];
  var S5 = { mode: "orbit", view: null, zone: null, hour: HOURS.day, floor: 0, target: null };
  var rig = new Rig({ reduced });
  var walker = makeWalker(ROOMS, floorOf);
  var engine = null;
  var palace = null;
  var minis = [];
  var MAIN = ["front", "foyer", "living", "dining", "kitchen", "bedroom", "bath", "garden"];
  var now = () => performance.now();
  var lookOf = (v) => v.look;
  var foot = (v) => {
    const e = eyeOf(v, floorOf);
    return [e[0], e[1] - DIM.eye, e[2]];
  };
  function goTo(id, look = null, done = null) {
    const v = viewById[id];
    if (!v) return false;
    if (S5.piano) leavePiano(true);
    const to = foot(v), aimAt = look || lookOf(v), from = S5.mode === "visit" && !rig.fade ? [rig.pos[0], rig.pos[1] - DIM.eye, rig.pos[2]] : null;
    const same = from && Math.hypot(from[0] - to[0], from[2] - to[2]) < 0.15 && Math.abs(from[1] - to[1]) < 0.2, near = from && S5.zone && (zonePath(S5.zone, v.zone) || []).length <= 3;
    S5.target = id;
    const arrive = () => {
      S5.view = id;
      S5.target = null;
      S5.zone = v.zone;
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
    if (S5.mode !== "visit") {
      S5.mode = "visit";
    }
    refresh();
    return true;
  }
  function orbit(name = "front") {
    if (S5.piano) leavePiano(true);
    S5.mode = "orbit";
    S5.view = null;
    S5.zone = null;
    S5.target = null;
    S5.orbit = name;
    rig.toOrbit(name, now());
    refresh();
  }
  function plan(floor = S5.zone && zoneById[S5.zone].floor || 0) {
    if (S5.piano) leavePiano(true);
    if (S5.mode === "visit") S5.back = S5.view || S5.zone && roomByZone[S5.zone].views[0].id;
    S5.mode = "plan";
    S5.floor = floor;
    S5.target = null;
    rig.toPlan(floor, now());
    refresh();
  }
  function visit() {
    if (S5.mode !== "visit") goTo(S5.back || S5.view || ROUTE[0]);
  }
  function step(d) {
    if (S5.mode !== "visit") return goTo(S5.back || ROUTE[0]);
    const cur = S5.target || S5.view;
    let i = ROUTE.indexOf(cur);
    if (i < 0) i = ROUTE.findIndex((r) => viewById[r].zone === (S5.zone || "court")) - (d > 0 ? 1 : 0);
    return goTo(ROUTE[(i + d + ROUTE.length) % ROUTE.length]);
  }
  function reset() {
    if (S5.mode === "orbit") orbit(S5.orbit || "front");
    else if (S5.mode === "plan") {
      rig.mode = "visit";
      rig.toPlan(S5.floor, now());
    } else {
      rig.fov = 60;
      goTo(S5.view || S5.target || S5.zone && roomByZone[S5.zone].views[0].id || ROUTE[0]);
    }
  }
  var settleAt = 0;
  var idleAt = 0;
  function setHour(h, instant = false) {
    h = Math.max(HOURS.min, Math.min(HOURS.max, h));
    engine.applyHour(h);
    S5.hour = h;
    settleAt = instant ? 0 : now() + 260;
    if (instant) engine.settle(S5.zone);
    const e = engine.air.elevation;
    $("b-light").textContent = clockText(h);
    $("hour").value = h;
    $("hour-text").textContent = clockText(h);
    $("hour-sun").textContent = e > 0 ? `солнце на ${Math.round(e)}° над горизонтом` : "солнце зашло";
    document.querySelectorAll("[data-hour]").forEach((b) => b.setAttribute("aria-pressed", Math.abs(+b.dataset.hour - h) < 0.05));
    rig.dirty = true;
  }
  function mood(m = S5.hour > 18 ? "day" : "evening") {
    setHour(HOURS[m], true);
  }
  var el2 = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  };
  function refresh() {
    document.body.dataset.mode = S5.mode;
    for (const b of $("modes").children) b.setAttribute("aria-current", b.dataset.mode === S5.mode);
    const v = viewById[S5.target || S5.view], z = v ? zoneById[v.zone] : S5.mode === "visit" && S5.zone ? zoneById[S5.zone] : null;
    $("where").textContent = S5.mode === "orbit" ? ORBITS[S5.orbit || "front"].title : S5.mode === "plan" ? (SECTIONS[S5.floor] || FLOORS[S5.floor]).title : v ? z.title === v.title || innerWidth <= 860 ? v.title : `${z.title}: ${v.title.toLowerCase()}` : z ? z.title : "";
    const nx = $("next");
    nx.replaceChildren();
    const add = (t, f2, cur) => {
      const b = el2("button", { textContent: t, onclick: f2 });
      if (cur) b.setAttribute("aria-current", "true");
      nx.append(b);
    };
    if (S5.mode === "orbit") for (const [k, o] of Object.entries(ORBITS)) add(o.title, () => orbit(k), k === (S5.orbit || "front"));
    else if (S5.mode === "plan") {
      FLOORS.forEach((f2) => add(f2.title, () => plan(f2.index), f2.index === S5.floor));
      for (const [k, s2] of Object.entries(SECTIONS)) add(s2.title, () => plan(k), k === S5.floor);
    } else if (z) {
      for (const n2 of neighbours(z.id).filter((q, i, a) => a.findIndex((r) => r.zone === q.zone) === i)) add(zoneById[n2.zone].title, () => goTo(roomByZone[n2.zone].views[0].id));
      add("Наружу, к фасаду", () => orbit());
    }
    const on = nx.querySelector('[aria-current="true"]');
    if (on) nx.scrollLeft = on.offsetLeft - nx.offsetLeft - 20;
    edge();
    document.querySelectorAll(".p-zone").forEach((r) => r.classList.toggle("here", !!z && S5.mode === "visit" && r.dataset.zone === z.id));
    const f = z && z.floor !== null ? z.floor : S5.mode === "plan" && !SECTIONS[S5.floor] ? S5.floor : 0;
    minis.forEach((m, i) => {
      m.style.display = i === f ? "" : "none";
    });
    $("mini").style.visibility = S5.mode === "plan" ? "hidden" : "";
    $("rooms").querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-current", b.dataset.view === (S5.target || S5.view) && S5.mode === "visit"));
    if (engine) engine.doorGoal = S5.mode === "visit" && z && ["portico", "foyer", "court"].includes(z.id) && (S5.target || S5.view) !== "court" ? 1 : S5.mode === "visit" && z && zoneById[z.id].floor !== null ? 1 : 0;
    if (S5.mode === "visit" && v) history.replaceState(null, "", "#" + v.id);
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
    if (S5.mode === "plan" && !SECTIONS[S5.floor]) for (const q of ZONES.filter((q2) => q2.floor === S5.floor)) {
      const [x0, z0, x1, z1] = q.rect, b = el2("button", { className: "room", textContent: q.title, onclick: () => goTo(roomByZone[q.id].views[0].id) });
      box.append(b);
      marks.push({ b, at: [(x0 + x1) / 2, FLOORS[S5.floor].y + 1.3, q.id === "landing" ? -6.4 : q.id === "foyer" ? 7.4 : (z0 + z1) / 2 + (z1 > 5 ? 2.2 : -2.2) * (q.id === "gallery" ? 0 : 1)], plan: true });
    }
    if (S5.mode !== "visit" || S5.target || !S5.zone) return;
    const z = S5.zone;
    for (const n2 of neighbours(z)) {
      const fy = n2.link.kind === "stair" ? zoneById[z].floor === 1 ? 4.6 : 1.7 : n2.link.kind === "steps" || n2.link.kind === "path" ? floorOf(z) + 1 : FLOORS[zoneById[z].floor ?? zoneById[n2.zone].floor ?? 0].y + 1.55;
      const at = n2.link.kind === "stair" ? [0, fy, zoneById[z].floor === 1 ? -3.4 : 3.3] : [n2.link.at[0], fy, n2.link.at[1]];
      const b = el2("button", { textContent: zoneById[n2.zone].title, onclick: () => goTo(roomByZone[n2.zone].views[0].id) });
      box.append(b);
      marks.push({ b, at });
    }
    for (const v of VIEWS.filter((q) => q.zone === z)) if (v.id !== S5.view) {
      const p = foot(v), b = el2("button", { className: "dot", onclick: () => goTo(v.id) }, el2("span", { textContent: v.title }));
      b.setAttribute("aria-label", v.title);
      box.append(b);
      marks.push({ b, at: [p[0], p[1] + 0.05, p[2]] });
    }
  }
  function sight(a, b) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n2 = Math.ceil(L / 0.12);
    for (let i = 1; i < n2 - 3; i++) {
      const t = i / n2, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
      for (const s2 of walker.near(x, z)) if ((s2.wall || s2.id === "slab") && y > s2.y0 && y < s2.y1 && Math.abs(x - s2.x) < s2.hx && Math.abs(z - s2.z) < s2.hz) return false;
    }
    return true;
  }
  function placeMarks() {
    const visit2 = S5.mode === "visit";
    for (const g of engine.palace.children) g.visible = !visit2 || sight(rig.pos, g.userData.at);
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
      m.b.style.transform = `translate(-50%, -50%) translate(${p.x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  }
  function sheet2(id, open) {
    queueMicrotask(() => {
      document.body.dataset.sheet = SHEETS.find((s2) => !$(s2).hidden) || "";
      if (engine) {
        engine.shift = document.body.dataset.sheet === "palace" && innerWidth <= 860 && innerHeight > innerWidth ? 0.27 : 0;
        rig.dirty = true;
      }
    });
    for (const s2 of SHEETS) {
      const on = s2 === id ? open ?? $(s2).hidden : false;
      if ($(s2).hidden === !on) continue;
      $(s2).hidden = !on;
      $("b-" + s2).setAttribute("aria-expanded", on);
      if (on) {
        const f = $(s2).querySelector(".body button, .body textarea, .body input") || $(s2).querySelector(".close");
        if (f && !small) f.focus();
      } else if ($(s2).contains(document.activeElement) || document.activeElement === document.body) $("b-" + s2).focus();
    }
  }
  function buildRooms() {
    const col = (title, f, zones, extra) => {
      const c2 = el2("div", {}, el2("h3", { textContent: title }));
      if (f !== null) c2.insertAdjacentHTML("beforeend", planSvg(f));
      const l = el2("div", { className: "places" });
      for (const z of zones) for (const v of roomByZone[z.id].views) {
        const b = el2("button", { onclick: () => {
          sheet2("rooms", false);
          goTo(v.id);
        } }, v.title);
        b.dataset.view = v.id;
        if (z.stage !== "A") b.append(el2("small", { textContent: z.stage === "B" ? "обстановка в работе" : "комната на будущее" }));
        l.append(b);
      }
      c2.append(l);
      if (extra) c2.append(extra);
      return c2;
    };
    const c = el2("div", { className: "cols" }, col("Двор и сад", null, ZONES.filter((z) => z.floor === null)), col("Первый этаж", 0, ZONES.filter((z) => z.floor === 0)), col("Второй этаж", 1, ZONES.filter((z) => z.floor === 1)));
    $("rooms").querySelector(".body").append(c);
    $("mini").innerHTML = planSvg(0, { labels: false }) + planSvg(1, { labels: false });
    minis = [...$("mini").children];
    document.addEventListener("click", (e) => {
      const z = e.target.closest && e.target.closest(".p-zone");
      if (z && !$("fallback").contains(z)) {
        sheet2("rooms", false);
        goTo(roomByZone[z.dataset.zone].views[0].id);
      }
    });
  }
  var MOVE = /* @__PURE__ */ new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight"]);
  var held = /* @__PURE__ */ new Set();
  var vel = [0, 0];
  var was = null;
  function loose() {
    S5.view = null;
    S5.target = null;
    S5.zone = zoneAt(rig.pos[0], rig.pos[1], rig.pos[2]) || S5.zone;
    refresh();
  }
  function roam(dt) {
    const k = (c2) => held.has(c2) ? 1 : 0, f = k("KeyW") - k("KeyS"), r = k("KeyD") - k("KeyA"), L = Math.hypot(f, r) || 1, v = f || r ? k("ShiftLeft") || k("ShiftRight") ? 4.2 : 2.1 : 0, s2 = Math.sin(rig.yaw), c = Math.cos(rig.yaw), a = 1 - Math.exp(-dt * 9);
    vel[0] += ((-s2 * f + c * r) / L * v - vel[0]) * a;
    vel[1] += ((-c * f - s2 * r) / L * v - vel[1]) * a;
    if (v && (rig.busy ? rig.move.kind !== "cut" : true) && (S5.view || S5.target)) {
      rig.stop();
      loose();
    }
    if (Math.hypot(vel[0], vel[1]) > 0.02 && !rig.busy) {
      const y = rig.foot ?? rig.pos[1] - DIM.eye, near = walker.floor(rig.pos[0], rig.pos[2], y, 0.6) ?? y, stuck = walker.blocker(rig.pos[0], near, rig.pos[2]), dx = vel[0] * dt, dz = vel[1] * dt;
      for (const [mx, mz] of [[dx, dz], [dx, 0], [0, dz], [dx * 0.7 - dz * 0.7, dz * 0.7 + dx * 0.7], [dx * 0.7 + dz * 0.7, dz * 0.7 - dx * 0.7]]) {
        if (Math.abs(mx) + Math.abs(mz) < 1e-5) continue;
        const x = rig.pos[0] + mx, z = rig.pos[2] + mz, h = walker.floor(x, z, near, 0.3);
        if (h === null || !stuck && walker.blocker(x, h, z)) continue;
        rig.pos = [x, rig.pos[1], z];
        rig.foot = h;
        break;
      }
      rig.dirty = true;
      const q = zoneAt(rig.pos[0], rig.pos[1], rig.pos[2]);
      if (q && q !== S5.zone) loose();
    } else if (rig.busy) rig.foot = null;
    if (rig.foot !== null && rig.foot !== void 0 && !rig.busy) {
      const g = rig.foot + DIM.eye - rig.pos[1];
      if (Math.abs(g) > 2e-3) {
        rig.pos[1] += g * (1 - Math.exp(-dt * 11));
        rig.dirty = true;
      }
    }
    if (was) {
      const mx = rig.pos[0] - was[0], mz = rig.pos[2] - was[2];
      if (Math.hypot(mx, mz) > 1e-3 && !(rig.busy && rig.move.kind === "cut")) for (const id of engine.shut) {
        const d = ACTIONS.find((q) => q.id === id), ex = d.at[0] - rig.pos[0], ez = d.at[2] - rig.pos[2];
        if (Math.abs(d.at[1] - rig.pos[1]) < 1.2 && Math.hypot(ex, ez) < 1.8 && ex * mx + ez * mz > 0) act(d, false);
      }
    }
    was = rig.pos.slice();
    for (const [id, t] of engine.taps) if (t.on) {
      const p = ACTIONS.find((q) => q.id === id).at;
      waterDistance(id, Math.hypot(p[0] - rig.pos[0], (p[1] - rig.pos[1]) * 2.5, p[2] - rig.pos[2]));
    }
  }
  function tapAt(x, y) {
    if (S5.mode !== "visit" || S5.piano) return;
    const { o, d } = engine.ray(x, y);
    let best = null, bt = 6;
    const along = (p2, r, far) => {
      const q = p2.map((v, i) => v - o[i]), t2 = q[0] * d[0] + q[1] * d[1] + q[2] * d[2];
      return t2 > 0.2 && t2 < far && Math.hypot(q[0] - d[0] * t2, q[1] - d[1] * t2, q[2] - d[2] * t2) < r ? t2 : 1e9;
    };
    for (const g of engine.palace.children) if (g.visible && along(g.userData.at, 0.3 * g.scale.x, 12) < 1e9) {
      palace.pick(engine.palace.children.indexOf(g));
      return;
    }
    for (const a2 of ACTIONS) if (here(a2)) {
      const t2 = along(a2.at, a2.r, 4.2);
      if (t2 < bt && sight(rig.pos, a2.at)) {
        bt = t2;
        best = a2;
      }
    }
    const y0 = rig.pos[1] - DIM.eye, t = d[1] < -0.04 ? (y0 + 0.01 - o[1]) / d[1] : 1e9;
    if (best && (bt < t + 0.4 || best.kind !== "door")) return act(best);
    if (t > 16) return;
    const p = [o[0] + d[0] * t, 0, o[2] + d[2] * t], h = walker.floor(p[0], p[2], y0, 0.8), f = walker.floor(rig.pos[0], rig.pos[2], y0, 0.6);
    if (h === null || f === null || !sight(rig.pos, [p[0], h + 0.05, p[2]])) return;
    p[1] = h;
    if (walker.blocker(...p)) return;
    const path = walker.path([rig.pos[0], f, rig.pos[2]], p, 2e4);
    if (!path) return;
    const T11 = sampleTrack(walker, path), a = path[path.length - 2], L = Math.hypot(p[0] - a[0], p[2] - a[2]) || 1;
    rig.walk(T11.points, T11.length, [p[0] + (p[0] - a[0]) / L * 5, h + DIM.eye - 0.35, p[2] + (p[2] - a[2]) / L * 5], now(), loose);
    S5.view = null;
    rig.foot = null;
    refresh();
  }
  var here = (a) => a.sides ? a.sides.includes(S5.zone) : a.zone === S5.zone;
  var isOn = (a) => a.kind === "door" ? !engine.shut.has(a.id) : a.kind === "tap" ? engine.taps.get(a.id).on : a.kind === "fire" ? !engine.fireOff : false;
  function act(a, sound = true) {
    rig.dirty = true;
    const on = isOn(a);
    if (a.kind === "door") {
      engine.setDoor(a.id, on);
      if (sound) thud(on ? 0.8 : 1.3);
    } else if (a.kind === "tap") {
      engine.setTap(a.id, !on);
      on ? waterOff(a.id) : waterOn(a.id, a.n > 1);
    } else if (a.kind === "spin") engine.spin(a.id);
    else if (a.kind === "fire") {
      engine.fireOff = on;
      engine.fire.userData.k = on ? 0 : engine.air.fire;
    } else if (a.kind === "piano") sitDown();
  }
  var actBtn = /* @__PURE__ */ new Map();
  function placeActs() {
    const show = S5.mode === "visit" && !S5.piano && !rig.fade ? ACTIONS.filter(here).map((a) => ({ a, d: Math.hypot(a.at[0] - rig.pos[0], a.at[2] - rig.pos[2]) })).filter((q) => q.d < (q.a.kind === "piano" ? 3.4 : 2.7)).map((q) => ({ ...q, p: engine.project(q.a.at) })).filter((q) => q.p.front && q.p.x > 70 && q.p.x < innerWidth - 70 && q.p.y > 100 && q.p.y < innerHeight - 110 && sight(rig.pos, q.a.at)).sort((p, q) => Math.abs(p.p.x - innerWidth / 2) - Math.abs(q.p.x - innerWidth / 2)).slice(0, 2) : [];
    S5.near = show[0] ? show[0].a : null;
    const ids = new Set(show.map((q) => q.a.id));
    for (const [id, b] of actBtn) if (!ids.has(id)) {
      b.remove();
      actBtn.delete(id);
    }
    show.forEach((q, i) => {
      let b = actBtn.get(q.a.id);
      const t = isOn(q.a) ? q.a.off : q.a.on, key = t + i;
      if (!b) {
        b = el2("button", { onclick: () => act(q.a) });
        actBtn.set(q.a.id, b);
        $("acts").append(b);
      }
      if (b.dataset.t !== key) {
        b.dataset.t = key;
        b.textContent = t;
        if (!i) b.append(el2("kbd", { textContent: "E" }));
      }
      b.style.transform = `translate(-50%, -50%) translate(${q.p.x.toFixed(1)}px, ${(q.p.y + 50).toFixed(1)}px)`;
    });
  }
  function useNearest() {
    if (S5.near) act(S5.near);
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
  var OCT = ["субконтроктава", "контроктава", "большая октава", "малая октава", "первая октава", "вторая октава", "третья октава", "четвёртая октава", "пятая октава"];
  var base2 = 48;
  function press(m, down) {
    if (m < LOW || m > HIGH) return;
    const b = $("k-board").querySelector(`[data-m="${m}"]`);
    if (b) b.classList.toggle("on", down);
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
      if (S5.piano) board();
    });
  }
  function sitDown() {
    S5.back = rig.pos.slice();
    S5.backLook = [rig.yaw, rig.pitch];
    S5.piano = true;
    S5.view = null;
    held.clear();
    sheet2(null);
    document.body.dataset.piano = "1";
    $("keys").hidden = false;
    board();
    refresh();
    rig.glide(PIANO.seat, PIANO.look, now());
  }
  function leavePiano(now0 = false) {
    for (const m of [...sounding.keys()]) press(m, false);
    S5.piano = false;
    document.body.dataset.piano = "";
    $("keys").hidden = true;
    const p = S5.back;
    S5.back = null;
    if (p && !now0) {
      const [y, q] = S5.backLook;
      rig.glide(p, [p[0] - Math.sin(y) * Math.cos(q), p[1] + Math.sin(q), p[2] - Math.cos(y) * Math.cos(q)], now(), loose);
    } else if (p) rig.pos = p;
    $("stage").focus({ preventScroll: true });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      quiet();
      if (engine && engine.taps) {
        for (const [id, t] of engine.taps) if (t.on) engine.setTap(id, false);
      }
    }
  });
  function bindInput() {
    const c = $("stage"), P2 = /* @__PURE__ */ new Map();
    let pinch = null, moved = 0, downAt = 0;
    const two = () => {
      const [a, b] = [...P2.values()];
      return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };
    c.addEventListener("pointerdown", (e) => {
      c.setPointerCapture(e.pointerId);
      P2.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (P2.size === 2) pinch = two();
      moved = P2.size > 1 ? 99 : 0;
      downAt = now();
      if (S5.piano) {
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
    c.addEventListener("wheel", (e) => {
      e.preventDefault();
      rig.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * 18e-4));
    }, { passive: false });
    c.addEventListener("contextmenu", (e) => e.preventDefault());
    c.addEventListener("dblclick", () => {
      if (S5.mode === "plan") {
      }
    });
    addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (S5.piano && pianoKey(e, true)) return;
      const t = e.target, typing = t.matches && t.matches("input:not([type=range]), textarea");
      if (e.key === "Escape") {
        if (S5.piano) return leavePiano();
        if (SHEETS.some((s2) => !$(s2).hidden)) sheet2(null);
        else if (rig.stop()) loose();
        return;
      }
      if (typing) return;
      if (MOVE.has(e.code) && S5.mode === "visit" && !S5.piano) {
        held.add(e.code);
        rig.dirty = true;
        e.preventDefault();
        return;
      }
      const a = 0.09, K = { ArrowLeft: () => rig.look(a, 0), ArrowRight: () => rig.look(-a, 0), ArrowUp: () => rig.look(0, a * 0.7), ArrowDown: () => rig.look(0, -a * 0.7), "+": () => rig.zoom(0.9), "=": () => rig.zoom(0.9), "-": () => rig.zoom(1.11) };
      if (K[e.key]) {
        if (t.closest && t.closest(".sheet")) return;
        e.preventDefault();
        return K[e.key]();
      }
      if (e.repeat) return;
      const C2 = { KeyN: () => step(1), KeyP: () => step(-1), PageDown: () => step(1), PageUp: () => step(-1), KeyO: () => orbit(), KeyM: () => plan(), KeyV: visit, KeyL: () => mood(), BracketLeft: () => setHour(S5.hour - 1, true), BracketRight: () => setHour(S5.hour + 1, true), KeyK: () => sheet2("rooms"), KeyJ: () => sheet2("palace"), KeyE: useNearest, KeyH: () => sheet2("help"), KeyR: reset };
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
      if (S5.piano) pianoKey(e, false);
    });
    addEventListener("blur", () => held.clear());
    for (const b of $("modes").children) b.onclick = () => ({ orbit, plan: () => plan(), visit })[b.dataset.mode](b.dataset.mode === "orbit" ? void 0 : void 0);
    $("b-prev").onclick = () => step(-1);
    $("b-next").onclick = () => step(1);
    $("b-reset").onclick = reset;
    $("hour").oninput = (e) => setHour(+e.target.value);
    document.querySelectorAll("[data-hour]").forEach((b) => {
      b.onclick = () => setHour(+b.dataset.hour, true);
    });
    for (const s2 of SHEETS) {
      $("b-" + s2).onclick = () => sheet2(s2);
      $(s2).querySelector(".close").onclick = () => sheet2(s2, false);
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
    rig.update(t);
    if (S5.mode === "visit" && !S5.piano) roam(dt);
    const pose = rig.pose();
    if (pose.mode === "visit" && !S5.target) {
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
    for (const s2 of document.querySelectorAll(".plan")) if (s2.offsetParent !== null) placeYou(s2, pose.pos || [0, 0, 0], pose.yaw || 0, you && +s2.dataset.floor === (pose.pos[1] > 3.4 ? 1 : 0));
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
    $("fall-plans").innerHTML = FLOORS.map((f) => `<div><h2>${f.title}</h2>${planSvg(f.index, { interactive: false })}</div>`).join("");
    $("fall-list").replaceChildren(...ROOMS.filter((r) => zoneById[r.zone].stage !== "later").map((r) => {
      const src = (D.stills || {})[r.views[0].id], a = el2("article");
      if (src) a.append(el2("img", { src, alt: zoneById[r.zone].title, loading: "lazy", width: 640, height: 360 }));
      a.append(el2("h2", { textContent: zoneById[r.zone].title }), el2("p", { textContent: r.text }));
      return a;
    }));
  }
  async function readLight() {
    if (!D.light) return null;
    const src = D.light.data ? Uint8Array.from(atob(D.light.data), (c) => c.charCodeAt(0)) : new Uint8Array(await (await fetch(D.light.url)).arrayBuffer());
    const s2 = new Response(new Blob([src]).stream().pipeThrough(new DecompressionStream("gzip")));
    return { meta: D.light.meta, bytes: new Uint8Array(await s2.arrayBuffer()) };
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
      let light = null;
      try {
        light = await readLight();
      } catch (e) {
        console.warn("Запечённый свет не прочитан", e);
      }
      await engine.load(light, bar, pause);
      engine.pvs = D.pvs;
      resize();
      addEventListener("resize", resize);
      bindInput();
      $("next").addEventListener("scroll", edge);
      addEventListener("resize", edge);
      mountKeys();
      palace = mountPalace({ box: $("palace").querySelector(".body"), loci: LOCI, viewById, goTo, engine, rig, store, refresh, view: () => S5 });
      const h = location.hash.slice(1);
      if (viewById[h]) {
        const v = viewById[h], e = eyeOf(v, floorOf);
        rig.mode = "visit";
        rig.pos = e;
        rig.fov = 60;
        Object.assign(rig, { yaw: 0 });
        const d = v.look.map((x, i) => x - e[i]);
        rig.yaw = Math.atan2(-d[0], -d[2]);
        rig.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
        S5.mode = "visit";
        S5.view = h;
        S5.zone = v.zone;
      }
      refresh();
      engine.snapDoors();
      {
        const l = params.get("light");
        if (l) setHour(l in HOURS ? HOURS[l] : +l || HOURS.day, true);
        else setHour(HOURS.day, true);
      }
      draw(now(), 0);
      document.body.dataset.state = "ready";
      if (!params.has("manual")) requestAnimationFrame((t) => {
        last = t;
        frame2(t);
      });
    } catch (e) {
      console.error(e);
      fallback("Дом не удалось собрать: " + e.message + ".");
    }
  }
  window.villa = { ACTIONS, zoneAt, act, tapAt, held, press, leavePiano, S: S5, rig, goTo, orbit, plan, step, mood, setHour, draw, VIEWS, ROUTE, get engine() {
    return engine;
  }, get palace() {
    return palace;
  }, stats: () => ({ ...engine.stats(), rendered: count, frame: pct() }) };
  function pct() {
    const s2 = [...times].sort((a, b) => a - b);
    return s2.length ? { n: s2.length, p50: +s2[s2.length >> 1].toFixed(1), p95: +s2[Math.floor(s2.length * 0.95)].toFixed(1) } : null;
  }
  start2();
})();

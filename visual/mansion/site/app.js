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
    { id: "dining", title: "Столовая", floor: 0, rect: [BAY + P, 0.1, IX, IZ], stage: "B", accent: "стол на оси люстры" },
    { id: "kitchen", title: "Кухня", floor: 0, rect: [BAY + P, -IZ, IX, -0.1], stage: "B", accent: "остров" },
    { id: "library", title: "Библиотека", floor: 0, rect: [-IX, -IZ, -BAY - P, -0.1], stage: "later", accent: "книжные стены" },
    { id: "gallery", title: "Садовая галерея", floor: 0, rect: [-BAY, -IZ, BAY, -4.6], stage: "B", accent: "выход на террасу" },
    { id: "landing", title: "Верхняя галерея", floor: 1, rect: [-BAY, -IZ, BAY, IZ], stage: "A", accent: "взгляд на фойе сверху" },
    { id: "bedroom", title: "Спальня", floor: 1, rect: [-IX, 0.1, -BAY - P, IZ], stage: "B", accent: "кровать у окна" },
    { id: "bath", title: "Ванная", floor: 1, rect: [BAY + P, -IZ, IX, -0.1], stage: "B", accent: "ванна с открытой чашей" },
    { id: "dressing", title: "Гардеробная", floor: 1, rect: [-IX, -IZ, -BAY - P, -0.1], stage: "later", accent: "зеркало" },
    { id: "study", title: "Кабинет", floor: 1, rect: [BAY + P, 0.1, IX, IZ], stage: "later", accent: "стол у окна" },
    { id: "terrace", title: "Терраса", floor: null, rect: [-9, -14.4, 9, -HZ], stage: "B", accent: "балюстрада к саду" },
    { id: "garden", title: "Сад", floor: null, rect: [-27, -40, 27, -14.4], stage: "B", accent: "беседка и бассейн" },
    { id: "side", title: "Боковая дорожка", floor: null, rect: [HX, -14.4, 27, 14.1], stage: "B", accent: "проход между двором и садом" }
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
  var PITS = [];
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
    const s2 = SECTIONS[id], run = s2.axis === "x" ? "x" : "z", out = [], add = (a, b, y0, y1, kind = "ink") => {
      if (b - a > 1e-3 && y1 - y0 > 1e-3) out.push({ a, b, y0, y1, kind });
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
    return out;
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
    const out = [];
    for (let z = to; z; z = prev[z]) out.unshift(z);
    return out;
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
    const out = [];
    for (const w of WALLS) {
      const y = FLOORS[w.floor].y, top = y + S2, holes = OPENINGS.filter((o) => o.wall === w.id && o.type !== "window").sort((a, b) => a.at - b.at);
      const seg = (a, b, y0, y1, id) => {
        if (b - a < 1e-3) return;
        const m = (a + b) / 2, h = (b - a) / 2;
        out.push(w.axis === "x" ? solid(id, m, w.at, h, w.t / 2, y0, y1, 0, { wall: true }) : solid(id, w.at, m, w.t / 2, h, y0, y1, 0, { wall: true }));
      };
      let c = w.from;
      for (const o of holes) {
        seg(c, o.at - o.w / 2, y, top, w.id);
        seg(o.at - o.w / 2, o.at + o.w / 2, y + (o.leafH || o.h), top, w.id);
        c = o.at + o.w / 2;
      }
      seg(c, w.to, y, top, w.id);
    }
    return out;
  }
  function leafSolids() {
    const out = [];
    for (const o of OPENINGS) {
      if (o.type !== "door" && o.type !== "french") continue;
      const w = wallById[o.wall], y = FLOORS[w.floor].y, room = o.main ? "foyer" : w.outer ? o.sides.find((q) => zoneById[q].floor !== null) : o.into, [x0, z0, x1, z1] = zoneById[room].rect;
      const mid = w.axis === "x" ? (z0 + z1) / 2 : (x0 + x1) / 2, sg = Math.sign(mid - w.at), ry = w.axis === "x" ? sg > 0 ? 0 : Math.PI : sg > 0 ? Math.PI / 2 : -Math.PI / 2;
      const pos = w.axis === "x" ? [o.at, w.at] : [w.at, o.at], a = o.w / 2, L = o.w / o.leaves, open = o.main ? 1.62 : OPEN_ANGLE[o.type], tz = w.t / 2 + 0.03, c = Math.cos(ry), s2 = Math.sin(ry);
      for (const q of o.leaves === 2 ? [-1, 1] : [-1]) {
        const an = q < 0 ? -open : open + Math.PI, cx = q * a + Math.cos(an) * L / 2, cz = tz - Math.sin(an) * L / 2;
        out.push(solid("leaf:" + o.id, pos[0] + c * cx + s2 * cz, pos[1] - s2 * cx + c * cz, L / 2, 0.025, y, y + (o.leafH || o.h), ry + an, { leaf: true }));
      }
    }
    return out;
  }
  function itemSolids(items2, floorOf2) {
    return items2.filter((i) => i.solid !== false).map((i) => {
      const y = floorOf2(i.zone) + (i.y || 0);
      return solid(i.id, i.x, i.z, i.w / 2, i.d / 2, y, y + i.h, i.ry || 0, { item: true, zone: i.zone, round: i.round });
    });
  }
  function fixedSolids() {
    const V = VOID, y = S2, h = 1, t = 0.06, o = 0.07, out = [];
    out.push(solid("rail", V.x0 - o, (V.z0 + V.z1) / 2, t, (V.z1 - V.z0) / 2 + o, y, y + h), solid("rail", V.x1 + o, (V.z0 + V.z1) / 2, t, (V.z1 - V.z0) / 2 + o, y, y + h), solid("rail", 0, V.z1 + o, V.x1 + o, t, y, y + h));
    for (const q of [-1, 1]) out.push(solid("rail", q * (V.x1 + 1.2) / 2, V.z0 - o, (V.x1 - 1.2) / 2, t, y, y + h));
    const s2 = STAIR;
    out.push(solid("stair", 0, (s2.startZ + s2.endZ) / 2, s2.halfWidth, (s2.startZ - s2.endZ) / 2, 0, S2 - DIM.slab, 0, { stair: true }));
    for (const x of COLUMNS.xs) out.push(solid("column", x, COLUMNS.z, COLUMNS.r * 1.35, COLUMNS.r * 1.35, 0, 7));
    for (const q of [-1, 1]) {
      out.push(solid("cheek", q * 4.12, 13.3, 0.5, 1, G, 0.05));
      out.push(solid("balustrade", q * 5.6, PLATFORMS[1].z0 + 0.2, 3.4, 0.17, 0, 1));
      out.push(solid("balustrade", q * 8.8, -11.1, 0.17, 1.55, 0, 1));
    }
    for (const q of [-1, 1]) out.push(solid("hedge", q * 26.6, 2.4, 0.5, 42, G, 1));
    out.push(solid("hedge", 0, -39.6, 27, 0.5, G, 1));
    out.push(solid("gate", 0, SITE.z1 - 0.4, 27, 0.5, G, 1));
    return out;
  }
  function slabSolids() {
    const V = VOID, y0 = S2 - DIM.slab, y1 = S2, out = [solid("slab", -(HX2 + V.x1) / 2, 0, (HX2 - V.x1) / 2, HZ2, y0, y1), solid("slab", (HX2 + V.x1) / 2, 0, (HX2 - V.x1) / 2, HZ2, y0, y1)];
    out.push(solid("slab", 0, (V.z1 + HZ2) / 2, V.x1, (HZ2 - V.z1) / 2, y0, y1), solid("slab", 0, (V.z0 - HZ2) / 2, V.x1, (HZ2 + V.z0) / 2, y0, y1), solid("slab", 0, 0, HX2, HZ2, 2 * S2 - DIM.slab, 2 * S2));
    return out;
  }
  function planDistance(b, x, z) {
    const dx = x - b.x, dz = z - b.z;
    if (b.round) return Math.max(0, Math.hypot(dx, dz) - b.hx);
    const u = Math.abs(b.c * dx - b.s * dz) - b.hx, v = Math.abs(b.s * dx + b.c * dz) - b.hz;
    return Math.hypot(Math.max(0, u), Math.max(0, v));
  }
  function supports(x, z) {
    const out = [];
    const st = Math.abs(x) <= STAIR.halfWidth - 0.13 ? stairHeight(z) : null;
    if (st !== null) out.push(st);
    if (Math.abs(x) < HX2 && Math.abs(z) < HZ2) {
      if (!(Math.abs(x) < STAIR.halfWidth + 0.02 && z < STAIR.startZ + STAIR.tread && z > STAIR.endZ)) out.push(0);
      if (!(x > VOID.x0 && x < VOID.x1 && z > VOID.z0 && z < VOID.z1)) out.push(S2);
      return out;
    }
    for (const p of PLATFORMS) if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) {
      out.push(p.y);
      return out;
    }
    for (const s2 of STEPS) {
      const t = (z - s2.zTop) * s2.dir, L = s2.risers * s2.tread;
      if (x >= s2.x0 && x <= s2.x1 && t >= 0 && t <= L) {
        out.push(s2.yTop + (G - s2.yTop) * t / L);
        return out;
      }
    }
    if (PITS.some((p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1)) return out;
    if (x > SITE.x0 && x < SITE.x1 && z > SITE.z0 && z < SITE.z1) out.push(G);
    return out;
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
      const start2 = { i: q(from[0]), j: q(from[2]), y: from[1], g: 0, p: null }, heap = [], seen = /* @__PURE__ */ new Map();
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
      start2.f = H2(start2.i, start2.j, start2.y);
      push(start2);
      seen.set(key(start2.i, start2.j, start2.y), 0);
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
      const out = [raw[0]];
      for (let i = 0; i < raw.length - 1; ) {
        let k = raw.length - 1;
        while (k > i + 1 && !this.clear(raw[i], raw[k])) k--;
        out.push(raw[k]);
        i = k;
      }
      let r = out;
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
    const out = [pts[0].slice()];
    let y = pts[0][1], len2 = 0;
    for (let i = 1; i < pts.length; i++) {
      const A = pts[i - 1], B = pts[i], L = Math.hypot(B[0] - A[0], B[2] - A[2]), n2 = Math.max(1, Math.round(L / ds));
      for (let k = 1; k <= n2; k++) {
        const x = A[0] + (B[0] - A[0]) * k / n2, z = A[2] + (B[2] - A[2]) * k / n2;
        y = walker2.floor(x, z, y, 0.45) ?? y;
        out.push([x, y, z]);
      }
      len2 += L;
    }
    for (let pass = 0; pass < 2; pass++) {
      const h = out.map((p) => p[1]);
      for (let i = 1; i < out.length - 1; i++) {
        let s2 = 0, c = 0;
        for (let k = Math.max(0, i - 2); k <= Math.min(out.length - 1, i + 2); k++) {
          s2 += h[k];
          c++;
        }
        out[i][1] = s2 / c;
      }
    }
    return { points: out, length: len2 };
  }

  // src/core/materials/dining-kitchen.js
  var dining_kitchen_default = (M2) => ({});

  // src/core/materials/bedroom-bath.js
  var bedroom_bath_default = (M2) => ({});

  // src/core/materials/garden.js
  var garden_default = (M2) => ({});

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
    roof: M(10116933, 0.85, { tex: "rooftile", size: 1.2, bump: 1.4 }),
    brick: M(9263685, 0.92, { tex: "brick", size: 1, bump: 1 }),
    soot: M(2761504, 1, { tex: "brick", size: 0.8, bump: 1 }),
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
    const m = Math.round(h * 60 / 5) * 5;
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
  function framed(M2, w, h, mat, frame2 = "gold", fw = 0.09) {
    const b = [[0, 0], [0, 0.035], [fw * 0.3, 0.06], [fw * 0.65, 0.04], [fw * 0.8, 0.045], [fw, 0.018], [fw, 0]];
    M2.mat(frame2);
    const W3 = w / 2 + fw, H2 = h / 2 + fw, ring2 = [[-W3, -H2], [W3, -H2], [W3, H2], [-W3, H2]], sx = [1, -1, -1, 1], sy = [1, 1, -1, -1];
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
  function curtains(M2, w, h, z = 0.13) {
    M2.mat("gold").tube([[-w / 2 - 0.5, h + 0.03, z], [0, h + 0.03, z], [w / 2 + 0.5, h + 0.03, z]], 0.016, 8);
    for (const s2 of [-1, 1]) {
      M2.ball(0.035, 10, s2 * (w / 2 + 0.53), h + 0.03, z);
    }
    M2.mat("curtain");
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
      { id: "foyer-1", title: "Скамья слева", at: [-3.1, 0.95, 2.6], view: "foyer" },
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
      const pts = [a, ...breaks.filter((x) => x > a + 1e-4 && x < b - 1e-4).sort((x, y) => x - y), b], out = [a];
      for (let i = 1; i < pts.length; i++) {
        if (pts[i] - pts[i - 1] < 1e-5) continue;
        const n2 = Math.max(1, Math.ceil((pts[i] - pts[i - 1]) / step2 - 1e-6));
        for (let k = 1; k <= n2; k++) out.push(pts[i - 1] + (pts[i] - pts[i - 1]) * k / n2);
      }
      return out;
    }
    /** Четырёхугольник по углам (обход против часовой стрелки с лица). */
    quad(a, b, c, d, step2 = this.tess) {
      const U = sub(b, a), V = sub(d, a), lu = len(U), lv = len(V);
      if (lu < 1e-5 || lv < 1e-5) return this;
      const W22 = sub(c, a), flat = Math.abs(W22[0] - U[0] - V[0]) + Math.abs(W22[1] - U[1] - V[1]) + Math.abs(W22[2] - U[2] - V[2]) < 1e-5;
      if (flat) return this.grid(a, norm(U), norm(V), this.cuts(0, lu, [], step2), this.cuts(0, lv, [], step2));
      const bt = this.batch(), nu = Math.max(1, Math.ceil(Math.max(lu, len(sub(c, d))) / step2)), nv = Math.max(1, Math.ceil(Math.max(lv, len(sub(c, b))) / step2));
      const n2 = norm(cross(sub(c, a), sub(d, b))), base = bt.pos.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const s2 = i / nu, t = j / nv, p = [0, 1, 2].map((k) => (a[k] * (1 - s2) + b[k] * s2) * (1 - t) + (d[k] * (1 - s2) + c[k] * s2) * t);
        this.v(bt, p, n2, s2 * lu, t * lv);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const k = base + j * (nu + 1) + i;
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
        const s2 = q.start || q.n, e = q.end || q.n, L = Math.hypot(q.r1 - q.r0, q.y1 - q.y0), base = b.pos.length / 3, rm = Math.max(q.r0, q.r1);
        for (let i = 0; i <= seg; i++) {
          const a = a0 + (a1 - a0) * i / seg, c = Math.sin(a), k = Math.cos(a);
          this.v(b, [x + q.r0 * c, y + q.y0, z + q.r0 * k], [s2[0] * c, s2[1], s2[0] * k], (a - a0) * rm, run);
          this.v(b, [x + q.r1 * c, y + q.y1, z + q.r1 * k], [e[0] * c, e[1], e[0] * k], (a - a0) * rm, run + L);
        }
        for (let i = 0; i < seg; i++) {
          const k = base + i * 2;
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
      const b = this.batch(), base = b.pos.length / 3, n2 = pts.length;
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
        const A = base + i * (seg + 1) + k, B = base + (i + 1) % n2 * (seg + 1) + k;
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
        const A = path[i], B = path[(i + 1) % n2], mA = miter(i), mB = miter(i + 1), d = dir[i], r = right(d), cut = this.cuts(0, 1, [], step2 / d[2]);
        let run = 0;
        for (let k = 0; k + 1 < profile.length; k++) {
          const [o0, h0] = profile[k], [o1, h1] = profile[k + 1], L = Math.hypot(o1 - o0, h1 - h0);
          if (L < 1e-6) continue;
          const nn = [(h1 - h0) / L, (o0 - o1) / L], N = [r[0] * nn[0], nn[1], r[1] * nn[0]], base = b.pos.length / 3;
          for (const t of cut) for (const [o, h, w] of [[o0, h0, 0], [o1, h1, L]]) {
            const ax = A[0] + mA[0] * o, az = A[1] + mA[1] * o, bx = B[0] + mB[0] * o, bz = B[1] + mB[1] * o;
            this.v(b, [ax + (bx - ax) * t, y + h, az + (bz - az) * t], N, t * d[2], run + w);
          }
          for (let j = 0; j + 1 < cut.length; j++) {
            const q = base + j * 2;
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
        const us = axis(U), vs = axis(V), base = b.pos.length / 3;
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
          const k = base + j * n2 + i;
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
      const b = this.batch(), base = b.pos.length / 3, e = 1e-3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const s2 = i / nu, t = j / nv, p = f(s2, t), U = sub(f(s2 + e, t), f(s2 - e, t)), V = sub(f(s2, t + e), f(s2, t - e));
        this.v(b, p, norm(cross(U, V)), s2 * uvw, t * uvh);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const k = base + j * (nu + 1) + i;
        b.idx.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1);
      }
      return this;
    }
    finish() {
      const out = [];
      let verts = 0, tris = 0;
      for (const b of this.batches.values()) {
        if (!b.idx.length) continue;
        const q = { key: b.key, zone: b.zone, layer: b.layer, mat: b.mat, first: verts, pos: new Float32Array(b.pos), nor: new Float32Array(b.nor), uv: new Float32Array(b.uv), idx: new Uint32Array(b.idx) };
        verts += q.pos.length / 3;
        tris += q.idx.length / 3;
        out.push(q);
      }
      return { batches: out, verts, tris };
    }
  };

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
        const L = it.d, W3 = it.w, zf = L / 2, y0 = 0.62, y1 = 0.92, out = [];
        const curve = (t) => {
          const u = t, x = W3 / 2 - 0.62 * (3 * u * u - 2 * u * u * u), z = zf - 0.3 - (L - 0.34) * u + 0.05 * Math.sin(Math.PI * 2 * u);
          return [x, z];
        };
        out.push([-W3 / 2, -zf + 0.22], [-W3 / 2, zf - 0.3], [W3 / 2, zf - 0.3]);
        for (let i = 1; i <= 16; i++) out.push(curve(i / 16));
        const e = out[out.length - 1];
        out.push([(e[0] - W3 / 2) / 2 + 0.02, -zf + 0], [-W3 / 2 + 0.12, -zf + 0.06]);
        const n2 = out.length, side = (a, b, h0, h1) => M2.quad([a[0], h0, a[1]], [b[0], h0, b[1]], [b[0], h1, b[1]], [a[0], h1, a[1]], 0.3);
        M2.mat("ebony");
        for (let i = 0; i < n2; i++) side(out[i], out[(i + 1) % n2], y0, y1);
        const c = [-0.2, 0.05], fan = (y, up, k = 1) => {
          for (let i = 0; i < n2; i++) {
            const a = out[i], b = out[(i + 1) % n2], A = [c[0] + (a[0] - c[0]) * k, y, c[1] + (a[1] - c[1]) * k], B = [c[0] + (b[0] - c[0]) * k, y, c[1] + (b[1] - c[1]) * k], C2 = [c[0], y, c[1]];
            up ? M2.tri(C2, A, B) : M2.tri(C2, B, A);
          }
        };
        fan(y0, false);
        M2.mat("gold");
        fan(y1 - 0.07, true, 0.955);
        M2.mat("ebony");
        for (let i = 0; i < n2; i++) {
          const a = out[i], b = out[(i + 1) % n2], q = (p) => [c[0] + (p[0] - c[0]) * 0.955, c[1] + (p[1] - c[1]) * 0.955], A = q(a), B = q(b);
          M2.quad([a[0], y1, a[1]], [b[0], y1, b[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], 0.4);
          M2.quad([B[0], y1 - 0.07, B[1]], [A[0], y1 - 0.07, A[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], 0.4);
        }
        M2.mat("iron");
        for (let i = 0; i < 22; i++) {
          const x = -0.6 + i * 0.05, s2 = Math.max(-zf + 0.2, -zf + 0.25 + Math.max(0, x + 0.05) * 1.35);
          M2.tube([[x, y1 - 0.055, zf - 0.42], [x - 0.02, y1 - 0.055, (zf - 0.42 + s2) / 2], [x - 0.05, y1 - 0.055, s2]], 22e-4, 3);
        }
        M2.mat("ebony").box(W3, 0.1, 0.3, 0, y0, zf - 0.15);
        for (const s2 of [-1, 1]) M2.box(0.09, 0.14, 0.3, s2 * (W3 / 2 - 0.045), y0 + 0.1, zf - 0.15);
        M2.box(W3 - 0.18, 0.13, 0.03, 0, y0 + 0.1, zf - 0.285);
        M2.box(W3 - 0.18, 0.03, 0.025, 0, y0 + 0.1, zf - 0.013);
        const kw = (W3 - 0.18) / 52;
        M2.mat("paper");
        M2.box(W3 - 0.18, 0.022, 0.14, 0, y0 + 0.1, zf - 0.1, "tf", 0.3);
        M2.mat("ebony");
        for (let i = 1; i < 52; i++) {
          const x = -(W3 - 0.18) / 2 + i * kw;
          M2.box(16e-4, 8e-4, 0.14, x, y0 + 0.1218, zf - 0.1, "t", 1);
          if (![2, 6].includes((i + 4) % 7)) M2.box(kw * 0.56, 0.012, 0.088, x, y0 + 0.122, zf - 0.126, "lrtf", 1);
        }
        M2.at(0, y1 + 5e-3, zf - 0.42, 0, () => M2.tilt(0, -0.3, () => {
          M2.box(0.66, 0.23, 0.014);
          M2.mat("paper").box(0.4, 0.27, 4e-3, 0, 0.012, 0.014);
          M2.mat("ebony");
        }));
        const la = 0.62, hx = -W3 / 2, lid = (p, d) => [hx + (p[0] - hx) * Math.cos(la) - Math.sin(la) * d, y1 + 0.012 + (p[0] - hx) * Math.sin(la) + Math.cos(la) * d, p[1]], back = out.filter((p) => p[1] <= zf - 0.3 + 1e-6).map((p) => [p[0], Math.min(p[1], zf - 0.5)]), m = back.length, lc = [-0.2, -0.05];
        for (let i = 0; i < m; i++) {
          const a = back[i], b = back[(i + 1) % m];
          if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-4) continue;
          M2.tri(lid(lc, 0.02), lid(a, 0.02), lid(b, 0.02));
          M2.tri(lid(lc, 0), lid(b, 0), lid(a, 0));
          M2.quad(lid(a, 0), lid(b, 0), lid(b, 0.02), lid(a, 0.02), 1);
        }
        const pr = lid([W3 / 2 - 0.22, 0.12], 0);
        M2.tube([[W3 / 2 - 0.09, y1 - 0.02, 0.2], [(W3 / 2 - 0.09 + pr[0]) / 2, (y1 + pr[1]) / 2, 0.16], pr], 0.011, 6);
        for (const [x, z] of [[-W3 / 2 + 0.16, zf - 0.32], [W3 / 2 - 0.16, zf - 0.32], [-W3 / 2 + 0.34, -zf + 0.32]]) {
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
      globe(M2) {
        M2.mat("woodDark");
        for (let i = 0; i < 3; i++) M2.at(0, 0, 0, i * 2.094, () => M2.tube([[0, 0.42, 0.03], [0, 0.22, 0.09], [0, 0.03, 0.25]], [0.026, 0.02, 0.016], 8));
        M2.lathe([[0.02, 0.2], [0.035, 0.32], [0.028, 0.45], [0.04, 0.5]], 12);
        M2.lathe([[0.268, 0.74], [0.305, 0.74], [0.305, 0.765], [0.268, 0.765], [0.268, 0.74]], 32);
        for (let i = 0; i < 4; i++) {
          const a = i * 1.571 + 0.785;
          M2.tube([[Math.cos(a) * 0.03, 0.47, Math.sin(a) * 0.03], [Math.cos(a) * 0.2, 0.56, Math.sin(a) * 0.2], [Math.cos(a) * 0.285, 0.74, Math.sin(a) * 0.285]], 0.011, 6);
        }
        M2.at(0, 0.755, 0, 0.5, () => M2.tilt(2, 0.41, () => {
          const g = M2.mat("globe").batch(), k = g.uv.length;
          M2.lathe(Array.from({ length: 25 }, (_, i) => {
            const a = -Math.PI / 2 + Math.PI * i / 24;
            return [Math.max(0, Math.cos(a) * 0.245), Math.sin(a) * 0.245];
          }), 40);
          const p = g.pos, base = p.length / 3 - (g.uv.length - k) / 2;
          let q = base;
          for (let i = 0; i < 24; i++) for (let j = 0; j <= 40; j++) for (const d of [0, 1]) {
            g.uv[q * 2] = j / 40;
            g.uv[q * 2 + 1] = (i + d) / 24;
            q++;
          }
          M2.mat("gold").tube(Array.from({ length: 32 }, (_, i) => {
            const a = i / 32 * 2 * Math.PI;
            return [Math.cos(a) * 0.258, Math.sin(a) * 0.258, 0];
          }), 6e-3, 6, true);
        }));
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
        for (const [x, z, ry] of windowsOf) M2.at(x, 0, z, ry, () => curtains(M2, 1.3, 2.94));
      },
      panels(M2) {
        const cols = [[-T, -3.7, (z) => z, [[6.45, 8.8], [0.3, 4.4]]], [T, -12.05, (z) => -z, [[5.75, 8.8], [0.3, 3.25]]]];
        for (const [ry, x, L, runs] of cols) M2.at(x, 0, 0, ry, () => runs.forEach(([a, b]) => wainscot(M2, Math.min(L(a), L(b)), Math.max(L(a), L(b)))));
        M2.at(0, 0, 8.925, Math.PI, () => wainscot(M2, 3.8, 11.95));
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
      const q = rnd() * Math.PI * 2, e = rnd() * 1.4 - 0.7, U = [Math.cos(q), Math.sin(e) * 0.6, Math.sin(q)], V = [-Math.sin(q) * Math.sin(e), Math.cos(e), Math.cos(q) * Math.sin(e)], h = size * (0.7 + 0.6 * rnd()), base = [];
      const nn = [dir[0] / r[0], dir[1] / r[1] + 0.3, dir[2] / r[2]];
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) base.push(M2.v(b, [0, 1, 2].map((j) => p[j] + (U[j] * x + V[j] * y) * h / 2), nn, (x + 1) / 2, (y + 1) / 2));
      b.idx.push(base[0], base[1], base[2], base[0], base[2], base[3]);
    }
  }

  // src/rooms/outdoors.js
  var G2 = DIM.ground;
  var F = FOUNTAIN;
  var TREES = [[-17, 18, 3.4, 11], [17.5, 17.5, 3.1, 12], [-19, 31, 3.6, 13], [19, 32, 3.8, 14], [-18, -24, 3.4, 15], [17, -30, 3.2, 16]];
  var CYPRESS = [];
  for (const s2 of [-1, 1]) for (const z of [35.5, 38.5, 41.5]) CYPRESS.push([s2 * 4.6, z, 6.2 + z % 2]);
  for (const s2 of [-1, 1]) for (const z of [11.2, -12]) CYPRESS.push([s2 * 14.6, z, 8.4]);
  var items = [
    { id: "fountain", title: "Фонтан", type: "fountain", x: F.x, z: F.z, w: 2 * F.r, d: 2 * F.r, h: 2.6, round: true },
    ...TREES.map(([x, z, r], i) => ({ id: "tree-" + i, type: "tree", x, z, w: 0.7, d: 0.7, h: 8, r, seed: TREES[i][3], round: true })),
    ...CYPRESS.map(([x, z, h], i) => ({ id: "cypress-" + i, type: "cypress", x, z, w: 1.3, d: 1.3, h, seed: 40 + i, round: true })),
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
          const t = rnd() ** 1.25, y = 0.3 + t * (it.h - 0.4), rad = 0.72 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84) ** 0.8) ** 0.8 * (1 - t * 0.45) * (0.75 + 0.3 * rnd()), a = rnd() * 6.283, c = Math.cos(a), s2 = Math.sin(a), w = 0.2 + 0.16 * rnd(), q = a + 1.57 + (rnd() - 0.5), N = [c, 0.25, s2], base = [];
          for (const [x, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) base.push(M2.v(b, [c * rad + Math.cos(q) * x * w, y + v * w * 1.6, s2 * rad + Math.sin(q) * x * w], N, (x + 1) / 2, (v + 1) / 2));
          b.idx.push(base[0], base[1], base[2], base[0], base[2], base[3]);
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
      strip(1.2, -17.6, 15.8, -16, y - 4e-3);
      M2.mat("limestone");
      const kerb = (x, z, w, d) => M2.box(w, 0.07, d, x, G2, z, "lrtkf", 0.8);
      for (const s2 of [-1, 1]) {
        kerb(s2 * 2.36, 14.45, 0.12, 1.5);
        kerb(s2 * 2.36, 18.95, 0.12, s2 > 0 ? 4.2 : 4.2);
        kerb(s2 * 2.36, 40, 0.12, 14);
      }
      for (const s2 of [-1, 1]) M2.at(s2 * 26.6, G2, 2.4, 0, () => M2.mat("hedge").rbox(0.9, 1.7, 84, 0.12, 0, 0, 0, 0, 2));
      M2.at(0, G2, -39.6, 0, () => M2.mat("hedge").rbox(54, 1.7, 0.9, 0.12, 0, 0, 0, 0, 2));
      M2.mat("hills");
      for (const [r, h, p, q] of [[190, 13, 0.3, 5], [236, 24, 2.1, 3]]) M2.surface((s2, t) => {
        const a = -s2 * 2 * Math.PI, e = 0.55 + 0.25 * Math.sin(a * q + p) + 0.14 * Math.sin(a * (2 * q + 1) + 2 * p) + 0.06 * Math.sin(a * 23 + p);
        return [Math.sin(a) * (r + 30 * t), G2 - 2 + h * e * t, Math.cos(a) * (r + 30 * t)];
      }, 160, 3, 40, 3);
    });
  }

  // src/rooms/empty.js
  function emptyRoom(r) {
    const z = zoneById[r.zone], f = z.floor === null ? null : FLOORS[z.floor], x = (z.rect[0] + z.rect[2]) / 2, c = (z.rect[1] + z.rect[3]) / 2;
    return { loci: [], build: { lantern(M2) {
      M2.at(0, 1.2, 0, 0, () => chandelier(M2, 0.42, 6, 0.55));
    } }, items: f ? [{ id: r.zone + "-lantern", type: "lantern", x, z: c, y: 2.1, w: 0.9, d: 0.9, h: 1.2, solid: false }] : [], lamps: f ? [{ id: r.zone + "-lantern", pos: [x, f.y + 2.8, c], color: [1, 0.76, 0.48], power: r.zone === "gallery" ? 2.6 : 5.5, r: 0.36 }] : [], ...r };
  }

  // src/rooms/dining.js
  var dining_default = emptyRoom({ zone: "dining", text: "Обстановка появится в следующей фазе.", views: [{ id: "dining", title: "Столовая", at: [5, 6.4], look: [11, 1.3, 2.6], sees: null }] });

  // src/rooms/kitchen.js
  var kitchen_default = emptyRoom({ zone: "kitchen", text: "Обстановка появится в следующей фазе.", views: [{ id: "kitchen", title: "Кухня", at: [5.4, -1.4], look: [11, 1.3, -7], sees: null }] });

  // src/rooms/bedroom.js
  var bedroom_default = emptyRoom({ zone: "bedroom", text: "Обстановка появится в следующей фазе.", views: [{ id: "bedroom", title: "Спальня", at: [-4.8, 3.2], look: [-11, 4.9, 6.5], sees: null }] });

  // src/rooms/bath.js
  var bath_default = emptyRoom({ zone: "bath", text: "Обстановка появится в следующей фазе.", views: [{ id: "bath", title: "Ванная", at: [4.8, -5.2], look: [11, 4.9, -3.4], sees: null }] });

  // src/rooms/gallery.js
  var gallery_default = emptyRoom({ zone: "gallery", text: "Отсюда выход на террасу и служебные двери.", views: [{ id: "gallery", title: "Садовая галерея", at: [1.4, -5.4], look: [-0.4, 1.5, -9.2], sees: "door-terrace" }] });

  // src/rooms/terrace.js
  var terrace_default = emptyRoom({ zone: "terrace", text: "Каменная терраса со ступенями к саду.", views: [{ id: "terrace", title: "Терраса", at: [0, -10.4], look: [0, 0.6, -24], sees: "steps-garden" }] });

  // src/rooms/garden.js
  var garden_default2 = emptyRoom({ zone: "garden", text: "Беседка и бассейн появятся в следующей фазе.", views: [{ id: "garden", title: "Сад", at: [3.6, -23], look: [0, 2.6, -9.4], sees: "door-terrace" }] });

  // src/rooms/side.js
  var side_default = emptyRoom({ zone: "side", text: "Дорожка вдоль восточной стены связывает двор и сад.", views: [{ id: "side", title: "Боковая дорожка", at: [16.6, 9.6], look: [15, 1.2, -6], sees: null }] });

  // src/rooms/index.js
  var later = [
    { zone: "library", text: "Комната для расширения тура.", views: [{ id: "library", title: "Библиотека", at: [-5.2, -1.4], look: [-11, 1.3, -6.5], sees: null }] },
    { zone: "dressing", text: "Комната для расширения тура.", views: [{ id: "dressing", title: "Гардеробная", at: [-4.8, -5.2], look: [-11, 4.9, -3.4], sees: null }] },
    { zone: "study", text: "Комната для расширения тура.", views: [{ id: "study", title: "Кабинет", at: [4.8, 3.2], look: [11, 4.9, 6.5], sees: null }] }
  ].map(emptyRoom);
  var ROOMS = [court, portico, foyer_default, living_default, landing_default, bedroom_default, bath_default, dining_default, kitchen_default, gallery_default, terrace_default, garden_default2, side_default, ...later];
  var roomByZone = Object.fromEntries(ROOMS.map((r) => [r.zone, r]));
  var VIEWS = ROOMS.flatMap((r) => r.views.map((v) => ({ ...v, zone: r.zone })));
  var viewById = Object.fromEntries(VIEWS.map((v) => [v.id, v]));
  var LOCI = ROOMS.flatMap((r) => r.loci.map((l) => ({ ...l, zone: r.zone })));
  var LAMPS = ROOMS.flatMap((r) => r.lamps);
  var ITEMS = ROOMS.flatMap((r) => r.items.map((i) => ({ ...i, zone: r.zone })));
  var ROUTE = ["court", "court-axis", "portico", "foyer", "foyer-west", "living", "living-hearth", "living-window", "foyer-stairfoot", "landing-front", "bedroom", "landing-garden", "bath", "landing", "foyer-east", "dining", "kitchen", "gallery", "terrace", "garden", "side"];

  // src/build/shell.js
  var { halfX: HX3, halfZ: HZ3, wall: W2, storey: S3, ground: G3, cornice: C, eaves: E, overhang: OV, ridge: R } = DIM;
  var FINISH = {
    foyer: ["marbleTile", "wallHall"],
    gallery: ["marbleTile", "wallHall"],
    living: ["parquet", "wallLiving"],
    dining: ["parquet", "plaster"],
    kitchen: ["tile", "plaster"],
    library: ["parquet", "plaster"],
    landing: ["boards", "wallHall"],
    bedroom: ["boards", "plaster"],
    bath: ["tile", "plaster"],
    dressing: ["boards", "plaster"],
    study: ["boards", "plaster"]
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
          M2.mat("trim");
          for (const s2 of [-1, 1]) M2.box(0.1, 0.1, w.t + 0.12, s2 * (a - 0.05), h1 - 0.1, 0);
        } else {
          const lw = o.w / o.leaves, lh = o.leafH || o.h, glazed = o.type === "french";
          if (lh < o.h) {
            M2.mat(o.main ? "woodDark" : "trim").box(o.w, 0.07, 0.12, 0, lh, -t + 0.12);
            sash(M2, o.w, lh + 0.07, h1, -t + 0.12, true);
          }
          if (!o.main) {
            const open = glazed ? 1.62 : 2.85;
            M2.mat("trim");
            if (o.leaves === 2) {
              M2.at(-a, 0, t + 0.03, -open, () => leaf(M2, lw - 4e-3, lh - 0.01, "trim", glazed));
              M2.at(a, 0, t + 0.03, open + Math.PI, () => mirroredLeaf(M2, lw - 4e-3, lh - 0.01, glazed));
            } else M2.at(-a, 0, t + 0.03, -open, () => leaf(M2, lw - 0.01, lh - 0.01, "trim", glazed));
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
      face2("front", 0, HX3, HZ3);
      face2("back", Math.PI, HX3, HZ3);
      face2("east", Math.PI / 2, HZ3, HX3);
      face2("west", -Math.PI / 2, HZ3, HX3);
      const around = (d = 0) => [[-HX3 - d, HZ3 + d], [HX3 + d, HZ3 + d], [HX3 + d, -HZ3 - d], [-HX3 - d, -HZ3 - d]];
      M2.mat("plinth").molding([[0.09, G3], [0.09, -0.1], [0.05, -0.05], [0, -0.05]], around(), 0, true, 0.5);
      M2.mat("limestone").molding([[0, 3.3], [0.05, 3.3], [0.05, 3.4], [0.09, 3.43], [0.09, 3.5], [0, 3.55]], breakPath(), 0, false, 0.6);
      M2.molding([[0, 6.72], [0.05, 6.72], [0.05, 6.86], [0.09, 6.9], [0.09, 7.12], [0.26, 7.14], [0.26, 7.2], [0.46, 7.24], [0.46, 7.38], [0.55, 7.5], [0.55, E]], around(), 0, true, 0.6);
      const t0 = M2.tess;
      M2.tess = 1;
      for (const [ry, half, off] of [[0, HX3, HZ3], [Math.PI, HX3, HZ3], [Math.PI / 2, HZ3, HX3], [-Math.PI / 2, HZ3, HX3]]) M2.at(...ry === 0 ? [0, 0, off] : ry === Math.PI ? [0, 0, -off] : ry > 0 ? [off, 0, 0] : [-off, 0, 0], ry, () => {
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
    return [[4.35, HZ3], [HX3, HZ3], [HX3, -HZ3], [-HX3, -HZ3], [-HX3, HZ3], [-4.35, HZ3]];
  }
  var roofY = (x, z) => {
    const k = (R - E) / (HZ3 + OV), dx = HX3 + OV - Math.abs(x), dz = HZ3 + OV - Math.abs(z);
    return E + k * Math.min(dx, dz);
  };
  function roof(M2) {
    M2.in("roof", "roof", () => {
      const X = HX3 + OV, Z = HZ3 + OV, rx = X - Z, k = (R - E) / Z, st = 0.9;
      M2.mat("roof");
      M2.quad([-X, E, Z], [X, E, Z], [rx, R, 0], [-rx, R, 0], st);
      M2.quad([X, E, -Z], [-X, E, -Z], [-rx, R, 0], [rx, R, 0], st);
      M2.quad([X, E, Z], [X, E, -Z], [rx, R, 0], [rx, R, 1e-4], st);
      M2.quad([-X, E, -Z], [-X, E, Z], [-rx, R, 1e-4], [-rx, R, 0], st);
      M2.tube([[-rx, R + 0.03, 0], [0, R + 0.03, 0], [rx, R + 0.03, 0]], 0.11, 8);
      for (const a of [-1, 1]) for (const b of [-1, 1]) M2.tube([[a * X, E + 0.03, b * Z], [a * (X + rx) / 2, (E + R) / 2 + 0.03, b * Z / 2], [a * rx, R + 0.03, 0]], 0.1, 8);
      M2.mat("iron");
      M2.molding([[-0.02, -0.02], [0.09, -0.02], [0.12, 0.05], [0.12, 0.08]], [[-X, Z], [X, Z], [X, -Z], [-X, -Z]], E - 0.02, true, 2);
      for (const a of [-1, 1]) for (const b of [-1, 1]) M2.tube([[a * (HX3 - 0.85), E - 0.03, b * (Z + 0.02)], [a * (HX3 - 0.85), 6.6, b * (HZ3 + 0.09)], [a * (HX3 - 0.85), 3.4, b * (HZ3 + 0.13)], [a * (HX3 - 0.85), G3 + 0.1, b * (HZ3 + 0.14)]], 0.05, 8);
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
      M2.quad([P2.x0, G3, P2.z1], [P2.x1, G3, P2.z1], [P2.x1, 0, P2.z1], [P2.x0, 0, P2.z1]);
      M2.quad([P2.x1, G3, P2.z1], [P2.x1, G3, P2.z0], [P2.x1, 0, P2.z0], [P2.x1, 0, P2.z1]);
      M2.quad([P2.x0, G3, P2.z0], [P2.x0, G3, P2.z1], [P2.x0, 0, P2.z1], [P2.x0, 0, P2.z0]);
      outerSteps(M2, STEPS[0]);
      for (const s2 of [-1, 1]) {
        M2.mat("limestone").box(0.9, 0.7, 1.9, s2 * 4.12, G3, 13.3);
        M2.box(1, 0.1, 2, s2 * 4.12, G3 + 0.7, 13.3);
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
    const rise = (s2.yTop - G3) / s2.risers;
    M2.mat("limestone");
    for (let i = 0; i < s2.risers - 1; i++) {
      const y = s2.yTop - (i + 1) * rise, z = s2.zTop + s2.dir * (i + 0.5) * s2.tread;
      M2.box(s2.x1 - s2.x0, y - G3, s2.tread, (s2.x0 + s2.x1) / 2, G3, z, s2.dir > 0 ? "lrtf" : "lrtk", 0.5);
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
      M2.quad([P2.x1, G3, P2.z0], [P2.x0, G3, P2.z0], [P2.x0, 0, P2.z0], [P2.x1, 0, P2.z0]);
      M2.quad([P2.x1, G3, P2.z1], [P2.x1, G3, P2.z0], [P2.x1, 0, P2.z0], [P2.x1, 0, P2.z1]);
      M2.quad([P2.x0, G3, P2.z0], [P2.x0, G3, P2.z1], [P2.x0, 0, P2.z1], [P2.x0, 0, P2.z0]);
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

  // src/build/emblems.js
  var T2 = 2 * Math.PI;
  var ring = (r, n2 = 28, y = 0) => Array.from({ length: n2 }, (_, i) => [Math.cos(i / n2 * T2) * r, y, Math.sin(i / n2 * T2) * r]);
  var face = (r, n2 = 24, c = 0) => Array.from({ length: n2 }, (_, i) => [Math.cos(i / n2 * T2) * r, c + Math.sin(i / n2 * T2) * r, 0]);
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
        const a = i / 8 * T2, c = Math.cos(a) * 0.12, s2 = Math.sin(a) * 0.12;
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
      for (let i = 0; i < 3; i++) M2.cyl(7e-3, 7e-3, 0.26, 8, Math.cos(i / 3 * T2) * 0.088, 0.02, Math.sin(i / 3 * T2) * 0.088);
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
        const a = i / 10 * T2 + Math.PI / 2, r = i % 2 ? 0.065 : 0.155;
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
        const t = i / 70, a = t * T2 * 3.1, q = 0.012 + 0.072 * t * t;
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
    const mix3 = (n2) => {
      h = Math.imul(h ^ (n2 | 0), 16777619) >>> 0;
    };
    for (const b of house.batches) {
      for (let i = 0; i < b.key.length; i++) mix3(b.key.charCodeAt(i));
      mix3(b.pos.length);
      mix3(b.idx.length);
      for (let i = 0; i < b.pos.length; i += 303) mix3(Math.round(b.pos[i] * 100));
    }
    return h.toString(16);
  }

  // src/render/textures/dining-kitchen.js
  var dining_kitchen_default2 = (H2) => ({});
  var SIZE = {};

  // src/render/textures/bedroom-bath.js
  var bedroom_bath_default2 = (H2) => ({});
  var SIZE2 = {};

  // src/render/textures/garden.js
  var garden_default3 = (H2) => ({});
  var SIZE3 = {};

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
  var mix2 = (a, b, t) => a + (b - a) * t;
  var clamp2 = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  function noise(u, v, p, q = p, s2 = 0) {
    const x = u * p, y = v * q, i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), m = (k, n2) => (k % n2 + n2) % n2, i0 = m(i, p) + s2 * 17, i1 = m(i + 1, p) + s2 * 17, j0 = m(j, q) + s2 * 31, j1 = m(j + 1, q) + s2 * 31;
    return mix2(mix2(hash(i0, j0), hash(i1, j0), a), mix2(hash(i0, j1), hash(i1, j1), a), b);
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
  var blend = (a, b, t) => [mix2(a[0], b[0], t), mix2(a[1], b[1], t), mix2(a[2], b[2], t)];
  var vein = (u, v, p, s2, w) => {
    const d = fbm(u, v, p, 5, s2) - 0.5;
    return Math.exp(-(d * d) / (w * w));
  };
  function marble(u, v, base, veinC, s2) {
    const a = vein(u, v, 3, s2, 0.014) * 0.55 * smooth(noise(u, v, 4, 4, s2 + 9)) + vein(u, v, 5, s2 + 4, 8e-3) * 0.3;
    return blend(shade(base, 0.94 + 0.12 * fbm(u, v, 4, 3, s2 + 2)), veinC, clamp2(a));
  }
  function courses(u, v, cols, rows, j, shift = 0.5) {
    const y = v * rows, r = Math.floor(y), x = u * cols + (r & 1) * shift, c = Math.floor(x), fx = x - c, fy = y - r, d = Math.min(Math.min(fx, 1 - fx) / cols, Math.min(fy, 1 - fy) / rows);
    return [smooth(clamp2(d / j)), hash((c % cols + cols) % cols + r * 13, r * 7 + 3), fx, fy];
  }
  var T3 = {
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
      return [...shade(c, (0.82 + 0.2 * n2 + 0.12 * (id - 0.5)) * mix2(0.6, 1, m)), m * (0.75 + 0.25 * n2)];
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
      return [...shade(blend(c, [0.72, 0.5, 0.3], 0.35 * id), (0.72 + 0.36 * id + 0.35 * (g - 0.5)) * mix2(0.55, 1, m)), m * 0.8 + 0.2 * g];
    },
    boards: (u, v, c) => {
      const N = 10, y = u * N, r = Math.floor(y), f = y - r, sh = hash(r, 3), a = (v + sh) % 1, e = Math.min(Math.min(f, 1 - f), Math.min(a, 1 - a) * 12), m = smooth(clamp2(e / 0.05)), g = fbm(u, v, 80, 3, r % 5, 4), id = hash(r, 8);
      return [...shade(blend(c, [0.76, 0.58, 0.38], 0.4 * id), (0.78 + 0.25 * id + 0.35 * (g - 0.5)) * mix2(0.5, 1, m)), m * 0.8 + 0.2 * g];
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
      const n2 = noise(u, v, 256, 256, 2), W3 = 4.4, H2 = 3.4, x = u * W3, y = v * H2, e = Math.min(Math.min(x, W3 - x), Math.min(y, H2 - y)), red = [0.5, 0.17, 0.14], navy = [0.13, 0.16, 0.27], sand = [0.83, 0.72, 0.52], och = [0.72, 0.5, 0.24];
      const X = Math.abs(x - W3 / 2), Y = Math.abs(y - H2 / 2);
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
      return [...shade(c, (0.84 + 0.16 * id + 0.22 * (n2 - 0.5)) * mix2(0.55, 1, m)), m * (0.85 + 0.15 * n2)];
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
  var H = { noise, fbm, courses, marble, shade, blend, smooth, clamp: clamp2, mix: mix2, hash };
  Object.assign(T3, dining_kitchen_default2(H), bedroom_bath_default2(H), garden_default3(H));
  function landscape(ctx, W3, H2, dusk) {
    const r = seeded(dusk ? 91 : 17), sky = ctx.createLinearGradient(0, 0, 0, H2 * 0.62);
    (dusk ? ["#33415f", "#8c6a72", "#e2a35e"] : ["#7fa3bd", "#c4d0c8", "#efdcae"]).forEach((c, i) => sky.addColorStop(i / 2, c));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W3, H2);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = dusk ? "#f6d28a" : "#fbf0cd";
    ctx.beginPath();
    ctx.arc(W3 * (dusk ? 0.68 : 0.27), H2 * (dusk ? 0.5 : 0.24), H2 * 0.05, 0, 7);
    ctx.fill();
    ctx.globalAlpha = 1;
    const pal = dusk ? ["#75606f", "#5a5162", "#474a4c", "#343c33", "#232a20"] : ["#9fb0a6", "#8a9f7e", "#79894f", "#6d7434", "#4d5426"];
    pal.forEach((c, k) => {
      const y0 = H2 * (0.5 + 0.1 * k), a = r() * 6, f = 1.2 + k * 0.5;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(0, H2);
      const Y = (x) => y0 + H2 * 0.055 * (Math.sin(x / W3 * f * 5 + a) + 0.5 * Math.sin(x / W3 * f * 11 + a * 2));
      for (let x = 0; x <= W3; x += 4) ctx.lineTo(x, Y(x));
      ctx.lineTo(W3, H2);
      ctx.fill();
      if (k > 0) for (let i = 0; i < 3 + k * 2; i++) {
        const x = r() * W3, h = H2 * (0.035 + 0.045 * k) * (0.7 + 0.6 * r()), w = h * 0.17;
        ctx.fillStyle = dusk ? "#1d2420" : ["#4c5c3c", "#3f5130", "#354526", "#2a381c", "#22301a"][k];
        ctx.beginPath();
        ctx.ellipse(x, Y(x) - h * 0.45, w, h * 0.55, 0, 0, 7);
        ctx.fill();
      }
    });
    for (let i = 0; i < 2600; i++) {
      const x = r() * W3, y = r() * H2, d = ctx.getImageData ? 0 : 0;
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = r() < 0.5 ? "#fff3d0" : "#2a2018";
      ctx.fillRect(x, y, 3 + r() * 14, 1 + r() * 2.4);
    }
    ctx.globalAlpha = 1;
  }
  function leafCard(ctx, S6) {
    ctx.clearRect(0, 0, S6, S6);
    const r = seeded(5);
    for (let i = 0; i < 46; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * S6 * 0.38, x = S6 / 2 + Math.cos(a) * d, y = S6 / 2 + Math.sin(a) * d, k = 0.7 + r() * 0.5, t = 150 + r() * 80;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r() * 6.283);
      ctx.fillStyle = `rgb(${t * k | 0},${(t + 12) * k | 0},${t * 0.82 * k | 0})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, S6 * 0.085, S6 * 0.036, 0, 0, 7);
      ctx.fill();
      ctx.restore();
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
    const f = T3[name], S6 = Math.max(64, (SIZE4[name] || 384) * scale | 0), rgb = [16, 8, 0].map((s2) => (color >> s2 & 255) / 255), out = new Uint8Array(S6 * S6 * 4), h = new Uint8Array(S6 * S6 * 4);
    for (let j = 0, k = 0; j < S6; j++) for (let i = 0; i < S6; i++, k += 4) {
      const p = f(i / S6, j / S6, rgb);
      out[k] = p[0] * 255;
      out[k + 1] = p[1] * 255;
      out[k + 2] = p[2] * 255;
      out[k + 3] = 255;
      h[k] = h[k + 1] = h[k + 2] = clamp2(p[3]) * 255;
      h[k + 3] = 255;
    }
    return { data: out, height: h, S: S6 };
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
  var OUT = /* @__PURE__ */ new Set(["court", "portico", "terrace", "garden", "side", "facade", "roof"]);
  var ENV_AT = { out: [3, 2.2, 19], foyer: [2.75, 1.6, 3.4], landing: [0.6, 5.3, -4.9], living: [-6, 1.6, 4.6] };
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
          L[i * 4 + 1] = inside ? 110 : 0;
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
      const p = paint(m.tex, m.color, this.q.tex), an = Math.min(this.q.aniso, this.renderer.capabilities.getMaxAnisotropy()), out = {};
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
      if (p.canvas) out.map = set(new THREE.CanvasTexture(p.canvas), true);
      else {
        out.map = set(new THREE.DataTexture(p.data, p.S, p.S, THREE.RGBAFormat), true);
        if (m.bump && this.q.bump) out.bump = set(new THREE.DataTexture(p.height, p.S, p.S, THREE.RGBAFormat), false);
      }
      this.tex.set(key, out);
      return out;
    }
    material(id, env, outdoor, flat = null) {
      const key = id + "|" + env + "|" + (flat ? "flat" : "");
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
      const mat = new THREE.MeshStandardMaterial(o), z = zoneById[env], own = { uBoxOn: { value: 0 }, uBoxMin: { value: new THREE.Vector3() }, uBoxMax: { value: new THREE.Vector3() }, uEnvPos: { value: new THREE.Vector3() }, uFlat: { value: flat || new THREE.Vector4(0, 0, 0, 0) }, uCube: { value: null } };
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
      cc.update(this.renderer, this.scene);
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
      if (zone === "out") {
        for (const [z, list] of this.byEnv) if (!this.envs.has(z)) for (const m of list) {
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
      const flat = new THREE.Vector4(0.2, 0.08, 0.22, 1);
      for (const b of d.batches) {
        const g = new THREE.BufferGeometry(), c = b.pos.length / 3;
        g.setAttribute("position", new THREE.BufferAttribute(b.pos, 3));
        g.setAttribute("normal", new THREE.BufferAttribute(b.nor, 3));
        g.setAttribute("uv", new THREE.BufferAttribute(b.uv, 2));
        g.setAttribute("aLight", new THREE.BufferAttribute(new Uint8Array(c * 4), 4, true));
        g.setAttribute("aSun", g.getAttribute("aLight"));
        g.setIndex(new THREE.BufferAttribute(b.idx, 1));
        const m = new THREE.Mesh(g, this.material(b.mat, "foyer", false, flat));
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
        const up = f.index === 1, flat = new THREE.MeshBasicMaterial({ color: 10127988 }), z0 = STAIR.endZ, z1 = up ? STAIR.startZ : STAIR.startZ - 7 * STAIR.tread, bar = (a, b, m, h) => {
          const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
          q.rotation.x = -Math.PI / 2;
          q.position.set(0, h, (a + b) / 2);
          q.scale.set(2 * STAIR.halfWidth, b - a, 1);
          g.add(q);
        };
        if (!up) {
          bar(z0, z1, flat, y - 4e-3);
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
        const k = (DIM.ridge - DIM.eaves) / (DIM.halfZ + DIM.overhang), E2 = (long ? DIM.halfZ : DIM.halfX) + DIM.overhang, flat = long ? 0 : Math.min(DIM.ridge, DIM.eaves + k * (DIM.halfZ + DIM.overhang - Math.abs(s2.at))), top = long ? DIM.ridge : flat, run = (top - DIM.eaves) / k, a = Math.atan(k), len2 = Math.hypot(run, top - DIM.eaves);
        for (const q of [-1, 1]) put(q * (E2 - run / 2), (DIM.eaves + top) / 2 - 0.08, len2, 0.16, ink, -q * a);
        if (!long) put(0, top - 0.08, 2 * (E2 - run), 0.16, ink);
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
      this.fire.userData.k = m.fire;
      const c = [0, 2, 9];
      this.sun.intensity = m.sun;
      this.sun.color.setRGB(...SUN.color.map((v, i) => v * m.tint[i]));
      if (m.sun > 1e-3) {
        this.sun.position.set(...c.map((v, i) => v + m.dir[i] * 90));
        this.renderer.shadowMap.needsUpdate = true;
      }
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
      return x > 0 && y > 0 ? Math.min(3, Math.max(0.8, (y / x) ** 0.95)) : 1;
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
        const s2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: plaque(p), transparent: true, depthWrite: false }));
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
    setView(pose) {
      const S6 = this.sections, plan2 = pose.mode === "plan", cut = plan2 ? SECTIONS[pose.floor] : null, floor = plan2 ? pose.floor : -1;
      this.camera = pose.mode === "plan" ? this.top : this.cam;
      S6.visible = plan2;
      if (plan2) S6.children.forEach((g) => {
        g.visible = g.userData.floor === floor;
      });
      this.sky.visible = !plan2;
      this.flames.visible = !plan2 || !!cut;
      const N = this.G.uCutN.value;
      if (cut) {
        N.set(cut.axis === "x" ? -cut.look : 0, 0, cut.axis === "z" ? -cut.look : 0);
        this.G.uCut.value = -cut.look * cut.at;
      } else {
        N.set(0, 1, 0);
        this.G.uCut.value = plan2 ? FLOORS[floor].y + 1.3 : 1e9;
      }
      if (plan2) {
        const a = this.w / this.h, h = Math.max(pose.size, pose.size * (cut ? 2.15 : 1.22) / a) / 2, t = this.top;
        t.left = -h * a;
        t.right = h * a;
        t.top = h;
        t.bottom = -h;
        if (cut) {
          const c = cut.center, y = c[1] - pose.z;
          if (cut.axis === "x") {
            t.position.set(cut.at - cut.look * 20, y, c[0] - pose.x);
            t.rotation.set(0, Math.PI / 2, 0);
          } else {
            t.position.set(c[0] - pose.x, y, cut.at - cut.look * 20);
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
      if (this.doors !== this.doorGoal || this.palace.children.length) return true;
      if (pose.mode === "orbit") return Math.cos(pose.yaw) > -0.2;
      return zone === "court" || zone === "portico" || zone === "living" || zone === "foyer" && pose.pos[0] < 0;
    }
    render(time, dt) {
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
    let s2 = 78;
    const t = p.label;
    do {
      x.font = `600 ${s2}px Cormorant, Georgia, serif`;
      s2 -= 4;
    } while (x.measureText(t).width > 570 && s2 > 30);
    x.fillText(t, 320, 100, 580);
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
    return a.length > 0 && distance(a, b) <= Math.floor(b.length / 5);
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
        const show = P2.visible(i), li = el("li", { className: (i === P2.index ? "now " : "") + (P2.phase === "recall" ? it.state : "") }, el("span", { textContent: i + 1 }), el("div", {}, el("b", { textContent: show ? it.text : "…" }), el("small", { textContent: where(it) + (show && P2.phase === "placed" ? ` — ${it.emblem[1]}` : "") })));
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
        box.append(el("p", { textContent: `Напишите, что нужно запомнить, — по пункту на строку. Дом разложит их по местам в порядке прогулки: от фонтана до верхней галереи. Сейчас мест ${P2.capacity}.` }), t, acts(btn("Разложить по дому", () => {
          const l = parseList(t.value);
          if (l.length) {
            place(l);
            visit2();
          }
        }, "primary"), P2.items.length ? btn("Отмена", () => {
          editing = false;
          render();
        }) : null));
        return;
      }
      const c = P2.current;
      if (P2.phase === "placed") {
        box.append(el("p", { innerHTML: "" }, el("b", { textContent: c.text }), ` — ${where(c)}. Знак места: ${c.emblem[1]}. Свяжите их в одну яркую, пусть нелепую картину и идите дальше.`));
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
    return { P: P2, place: (t) => place(parseList(t)), visit: visit2, render, draw: draw2 };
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
    const to = foot(v), aimAt = look || lookOf(v), from = S5.mode === "visit" && !rig.fade ? [rig.pos[0], rig.pos[1] - DIM.eye, rig.pos[2]] : null;
    const same = from && Math.hypot(from[0] - to[0], from[2] - to[2]) < 0.15 && Math.abs(from[1] - to[1]) < 0.2, near = from && S5.zone && (zonePath(S5.zone, v.zone) || []).length <= 2;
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
    S5.mode = "orbit";
    S5.view = null;
    S5.zone = null;
    S5.target = null;
    S5.orbit = name;
    rig.toOrbit(name, now());
    refresh();
  }
  function plan(floor = S5.zone && zoneById[S5.zone].floor || 0) {
    if (S5.mode === "visit") S5.back = S5.view;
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
      goTo(S5.view || S5.target || ROUTE[0]);
    }
  }
  var settleAt = 0;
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
    const v = viewById[S5.target || S5.view], z = v ? zoneById[v.zone] : null;
    $("where").textContent = S5.mode === "orbit" ? ORBITS[S5.orbit || "front"].title : S5.mode === "plan" ? (SECTIONS[S5.floor] || FLOORS[S5.floor]).title : v ? z.title === v.title ? v.title : `${z.title}: ${v.title.toLowerCase()}` : "";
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
  var marks = [];
  function buildMarks() {
    const box = $("marks");
    box.replaceChildren();
    marks = [];
    if (S5.mode !== "visit" || S5.target || !S5.view) return;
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
    const used = [];
    for (const m of marks) {
      const p = engine.project(m.at);
      let ok = p.front && p.x > 30 && p.x < innerWidth - 30 && p.y > 110 && p.y < innerHeight - 120 && sight(rig.pos, m.at);
      let y = p.y;
      if (ok) {
        for (const u of used) if (Math.abs(u[0] - p.x) < 130 && Math.abs(u[1] - y) < 46) y = u[1] - 48;
        used.push([p.x, y]);
      }
      m.b.style.visibility = ok && !rig.busy ? "visible" : "hidden";
      m.b.style.transform = `translate(-50%, -50%) translate(${p.x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  }
  function sheet(id, open) {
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
          sheet("rooms", false);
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
        sheet("rooms", false);
        goTo(roomByZone[z.dataset.zone].views[0].id);
      }
    });
  }
  function bindInput() {
    const c = $("stage"), P2 = /* @__PURE__ */ new Map();
    let pinch = null, moved = 0;
    const two = () => {
      const [a, b] = [...P2.values()];
      return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };
    c.addEventListener("pointerdown", (e) => {
      c.setPointerCapture(e.pointerId);
      P2.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (P2.size === 2) pinch = two();
      moved = 0;
    });
    c.addEventListener("pointermove", (e) => {
      const p = P2.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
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
      const t = e.target, typing = t.matches && t.matches("input:not([type=range]), textarea");
      if (e.key === "Escape") {
        if (SHEETS.some((s2) => !$(s2).hidden)) sheet(null);
        else if (rig.stop()) {
          S5.view = null;
          S5.target = null;
          S5.zone = zoneAt(rig.pos[0], rig.pos[1], rig.pos[2]) || S5.zone;
          const v = roomByZone[S5.zone].views[0];
          S5.view = v.id;
          refresh();
        }
        return;
      }
      if (typing) return;
      const a = 0.09, K = { ArrowLeft: () => rig.look(a, 0), ArrowRight: () => rig.look(-a, 0), ArrowUp: () => rig.look(0, a * 0.7), ArrowDown: () => rig.look(0, -a * 0.7), "+": () => rig.zoom(0.9), "=": () => rig.zoom(0.9), "-": () => rig.zoom(1.11) };
      if (K[e.key]) {
        if (t.closest && t.closest(".sheet")) return;
        e.preventDefault();
        return K[e.key]();
      }
      if (e.repeat) return;
      const C2 = { KeyN: () => step(1), KeyP: () => step(-1), PageDown: () => step(1), PageUp: () => step(-1), KeyO: () => orbit(), KeyM: () => plan(), KeyV: visit, KeyL: () => mood(), BracketLeft: () => setHour(S5.hour - 1, true), BracketRight: () => setHour(S5.hour + 1, true), KeyK: () => sheet("rooms"), KeyD: () => sheet("palace"), KeyH: () => sheet("help"), KeyR: reset };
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
    for (const b of $("modes").children) b.onclick = () => ({ orbit, plan: () => plan(), visit })[b.dataset.mode](b.dataset.mode === "orbit" ? void 0 : void 0);
    $("b-prev").onclick = () => step(-1);
    $("b-next").onclick = () => step(1);
    $("b-reset").onclick = reset;
    $("hour").oninput = (e) => setHour(+e.target.value);
    document.querySelectorAll("[data-hour]").forEach((b) => {
      b.onclick = () => setHour(+b.dataset.hour, true);
    });
    for (const s2 of SHEETS) {
      $("b-" + s2).onclick = () => sheet(s2);
      $(s2).querySelector(".close").onclick = () => sheet(s2, false);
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
  function frame(t) {
    requestAnimationFrame(frame);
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
    const pose = rig.pose();
    if (pose.mode === "visit" && !S5.target) {
    }
    const inZone = pose.mode === "visit" ? zoneAt(pose.pos[0], pose.pos[1], pose.pos[2]) : null;
    if (engine.stale && t >= settleAt) {
      engine.settle(inZone);
      rig.dirty = true;
    }
    if (inZone && engine.ready(inZone)) rig.dirty = true;
    const live = engine.live(pose, inZone) && !reduced;
    if (!rig.dirty && !live) return false;
    rig.dirty = false;
    const snap = reduced || rig.busy && rig.move.kind === "cut" || dt === 0;
    if (engine.adapt(pose, inZone, dt, snap)) rig.dirty = true;
    engine.setView(pose);
    const a = now();
    engine.render(reduced ? 1.3 : t / 1e3, dt);
    $("veil").style.opacity = rig.fade;
    placeMarks();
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
  async function start() {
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
      resize();
      addEventListener("resize", resize);
      bindInput();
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
        frame(t);
      });
    } catch (e) {
      console.error(e);
      fallback("Дом не удалось собрать: " + e.message + ".");
    }
  }
  window.villa = { S: S5, rig, goTo, orbit, plan, step, mood, setHour, draw, VIEWS, ROUTE, get engine() {
    return engine;
  }, get palace() {
    return palace;
  }, stats: () => ({ ...engine.stats(), rendered: count, frame: pct() }) };
  function pct() {
    const s2 = [...times].sort((a, b) => a - b);
    return s2.length ? { n: s2.length, p50: +s2[s2.length >> 1].toFixed(1), p95: +s2[Math.floor(s2.length * 0.95)].toFixed(1) } : null;
  }
  start();
})();

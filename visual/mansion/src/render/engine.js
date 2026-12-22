// Рендер на Three.js r128: материалы, свет, отражения, вода и огонь. Знает о сцене, но не об интерфейсе.
import * as THREE from 'three';
import { MATERIALS } from '../core/materials.js';
import { DIM, FLOORS, zoneById, FOUNTAIN, OPENINGS, WALLS, STAIR, SECTIONS, sectionRects, indoor } from '../core/house.js';
import { SUN, RANGE, LAMP_TINT, BAKE_HOURS, HOURS, atmosphere } from '../core/light.js';
import { roomByZone, LAMPS } from '../rooms/index.js';
import { buildHouse, buildDynamic } from '../build/index.js';
import { MOVING } from '../build/parts-moving.js';
import { ACTIONS, PIANO } from '../rooms/actions.js';
import { Games } from './games.js';
import { layout, keyAt, keyMesh } from './keys.js';
import { emblemMesh } from '../build/emblems.js';
import { signature } from '../build/signature.js';
import { paint } from './textures.js';
import { patch, SKY_VERT, SKY_FRAG, FIRE_VERT, FIRE_FRAG, JET_VERT, JET_FRAG } from './shaders.js';
const V3 = a => new THREE.Vector3(...a), C3 = a => new THREE.Color(...a);
/** Свет фонарей на листве, которая не запекается. */
const YARD = LAMPS.filter(l => Math.abs(l.pos[0]) > DIM.halfX || Math.abs(l.pos[2]) > DIM.halfZ);
function lampAt(x, y, z) { let s = 0; for (const l of YARD) { const d = (x - l.pos[0]) ** 2 + (y - l.pos[1]) ** 2 + (z - l.pos[2]) ** 2; if (d < 90) s += 0.45 * l.power / (d + 0.4); } return Math.min(255, 255 * Math.sqrt(s / RANGE.lamp)); }
const OUT = new Set(['court', 'portico', 'terrace', 'garden', 'side', 'facade', 'roof', 'balcony-front', 'balcony-garden']);
const ENV_AT = { out: [3, 2.2, 19], foyer: [2.75, 1.6, 3.4], landing: [0.6, 5.3, -4.9], living: [-6.0, 1.6, 4.6], bedroom: [-7.0, 5.2, 6.0], bath: [6.6, 5.2, -5.6], attic: [0.6, 8.9, 0.4], study: [8.3, 5.3, 6.4] };
export const QUALITY = {
  high: { shadow: 4096, dpr: 2, env: 256, tex: 1, bump: true, aniso: 8 },
  eco: { shadow: 2048, dpr: 1, env: 128, tex: 0.5, bump: false, aniso: 2 },
};

export class Engine {
  constructor(canvas, quality) {
    this.q = QUALITY[quality]; this.quality = quality;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.NoToneMapping; r.outputEncoding = THREE.LinearEncoding; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.setClearColor(0x2a221c, 1);
    this.dpr = Math.min(window.devicePixelRatio || 1, this.q.dpr); this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(52, 1, 0.08, 700); this.cam.rotation.order = 'YXZ'; this.top = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
    this.G = { uTone: { value: 1 }, uExposure: { value: 1 }, uOutK: { value: 1 }, uFog: { value: new THREE.Color() }, uFogDensity: { value: 0.0045 }, uRange: { value: new THREE.Vector3(RANGE.sky, RANGE.sun, RANGE.lamp) }, uSky: { value: new THREE.Vector3(1, 1, 1) }, uBounceC: { value: new THREE.Vector3(1, 1, 1) }, uSunW: { value: new THREE.Vector4() }, uLamp: { value: 0 }, uLampTint: { value: V3(LAMP_TINT) }, uCut: { value: 1e9 }, uCutN: { value: new THREE.Vector3(0, 1, 0) }, uTime: { value: 0 }, uEnvK: { value: 1 } };
    this.envs = new Map(); this.byEnv = new Map(); this.tex = new Map(); this.doors = 0; this.doorGoal = 0; this.hour = HOURS.day; this.air = atmosphere(this.hour);
  }
  /** Загрузка по шагам: progress(доля, подпись) вызывается после действительно сделанной работы. */
  async load(light, progress, pause) {
    const house = this.house = buildHouse(); progress(0.12, 'стены и кровля'); await pause();
    this.baked = !!(light && light.meta.verts === house.verts && light.meta.signature === signature(house) && light.bytes.length === house.verts * (3 + BAKE_HOURS.length));
    const planes = this.baked ? light.bytes : null, n = house.verts;
    if (planes) for (let k = 0; k < 3 + BAKE_HOURS.length; k++) { let v = 0; for (let i = k * n; i < (k + 1) * n; i++) planes[i] = v = (v + planes[i]) & 255; }
    progress(0.2, 'свет'); await pause();
    const need = new Set(house.batches.map(b => b.mat)); let k = 0; for (const id of need) { this.textures(id); progress(0.2 + 0.45 * ++k / need.size, 'мрамор и паркет'); await pause(); }
    for (const b of house.batches) {
      const g = new THREE.BufferGeometry(), c = b.pos.length / 3, L = new Uint8Array(c * 4), Q = new Uint8Array(c * 4), m = MATERIALS[b.mat];
      g.setAttribute('position', new THREE.BufferAttribute(b.pos, 3)); const N = new Int8Array(c * 4); for (let i = 0; i < c; i++) for (let j = 0; j < 3; j++) N[i * 4 + j] = Math.round(b.nor[i * 3 + j] * 127); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(b.uv, 2));
      for (let i = 0; i < c; i++) { for (let j = 0; j < 3; j++) L[i * 4 + j] = planes ? planes[j * n + b.first + i] : [120, 60, 128][j]; for (let j = 0; j < 4; j++) Q[i * 4 + j] = planes ? planes[(3 + j) * n + b.first + i] : 60; }
      if (m.nobake) for (let i = 0; i < c; i++) { const y = b.pos[i * 3 + 1], d = m.cut ? 0.62 + 0.3 * Math.min(1, Math.max(0, (y + 0.7) / 6)) : 0.85, inside = !OUT.has(b.zone); L[i * 4] = 255 * d * (inside ? 0.35 : 0.66); L[i * 4 + 1] = inside ? 110 : lampAt(b.pos[i * 3], y, b.pos[i * 3 + 2]); L[i * 4 + 2] = 128; for (let j = 0; j < 4; j++) Q[i * 4 + j] = inside ? 60 : 105; }
      g.setAttribute('aLight', new THREE.BufferAttribute(L, 4, true)); g.setAttribute('aSun', new THREE.BufferAttribute(Q, 4, true)); g.setIndex(new THREE.BufferAttribute(b.idx, 1));
      const env = (b.layer === 'windows' || b.layer.startsWith('part:sash')) && b.mat === 'glass' || OUT.has(b.zone) ? 'out' : b.zone, mesh = new THREE.Mesh(g, this.material(b.mat, env, OUT.has(b.zone) || b.mat === 'glass'));
      mesh.name = b.key; mesh.matrixAutoUpdate = false; mesh.userData = { zone: b.zone, layer: b.layer }; const solid = !m.opacity && b.mat !== 'hills' && !m.glow; mesh.castShadow = solid && b.layer !== 'ground' && b.layer !== 'loft'; mesh.receiveShadow = !m.opacity;
      if (m.cut) mesh.customDepthMaterial = this.cutDepth(b.mat); if (m.opacity) mesh.renderOrder = m.water ? 1 : 2; this.scene.add(mesh);
    }
    // средний свет комнат: насколько комната темнее гостиной, настолько сильнее привыкает глаз
    this.zoneMean = {}; if (planes) for (const z of Object.keys(roomByZone)) { const m = new Float64Array(2 + BAKE_HOURS.length); let c = 0; for (const b of house.batches) if (b.zone === z && b.layer === 'shell') for (let i = 0; i < b.pos.length / 3; i += 3) { const at = k => (planes[k * n + b.first + i] / 255) ** 2; m[0] += at(0) * RANGE.sky; m[1] += at(1) * RANGE.lamp; for (let k = 0; k < BAKE_HOURS.length; k++) m[2 + k] += at(3 + k) * RANGE.sun; c++; } if (c) this.zoneMean[z] = m.map(v => v / c); }
    this.buildDoors(); this.buildParts(); this.buildTaps(); this.buildKeys(); this.games = new Games(this); this.buildBurner(); this.buildLights(); this.buildSky(); this.buildWater(); this.buildFire(); this.buildSections(); this.palace = new THREE.Group(); this.scene.add(this.palace);
    progress(0.72, 'материалы'); await pause();
    const pm = this.pmrem = new THREE.PMREMGenerator(this.renderer); void pm; this.applyHour(HOURS.day); this.renderer.shadowMap.needsUpdate = true; this.capture('out'); this.envs.get('out').mood = this.hour; this.stale = false; progress(0.86, 'отражения'); await pause();
    for (const z of ['foyer', 'living']) { this.capture(z); await pause(); } progress(0.97, 'первый кадр'); await pause();
  }
  textures(id) {
    const m = MATERIALS[id]; if (!m.tex) return {}; const key = m.tex + (m.cut || m.tex.startsWith('painting') ? '' : m.color); if (this.tex.has(key)) return this.tex.get(key);
    const p = paint(m.tex, m.color, this.q.tex), an = Math.min(this.q.aniso, this.renderer.capabilities.getMaxAnisotropy()), out = {};
    const set = (t, srgb) => { t.wrapS = t.wrapT = p.canvas ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = an; t.repeat.set(1 / m.size, 1 / m.size); t.needsUpdate = true; return t; };
    if (p.canvas) out.map = set(new THREE.CanvasTexture(p.canvas), true); else { out.map = set(new THREE.DataTexture(p.data, p.S, p.S, THREE.RGBAFormat), true); if (m.bump && this.q.bump) out.bump = set(new THREE.DataTexture(p.height, p.S, p.S, THREE.RGBAFormat), false); }
    this.tex.set(key, out); return out;
  }
  material(id, env, outdoor, flat = null, own1 = '') {
    const key = id + '|' + env + '|' + (flat ? 'flat' : '') + own1; this.mats = this.mats || new Map(); if (this.mats.has(key)) return this.mats.get(key);
    const m = MATERIALS[id], t = this.textures(id), o = { color: t.map && !m.cut ? 0xffffff : m.color, roughness: m.rough, metalness: m.metal };
    if (t.map) o.map = t.map; if (t.bump) { o.bumpMap = t.bump; o.bumpScale = 0.007 * m.bump; } if (m.cut) o.alphaTest = 0.45; if (m.double) o.side = THREE.DoubleSide; if (m.opacity) { o.transparent = true; o.opacity = m.opacity; o.depthWrite = !!m.water; }
    if (m.glow) { const k = { lamp: 7, shade: 0.75, fire: 3 }[m.glow]; o.emissive = m.glow === 'fire' ? new THREE.Color(1, 0.22, 0.04) : C3(LAMP_TINT); o.emissiveIntensity = k; }
    const mat = new THREE.MeshStandardMaterial(o), z = zoneById[env], own = { uBoxOn: { value: 0 }, uBoxMin: { value: new THREE.Vector3() }, uBoxMax: { value: new THREE.Vector3() }, uEnvPos: { value: new THREE.Vector3() }, uFlat: { value: flat || new THREE.Vector4(0, 0, 0, 0) }, uCube: { value: null } };
    if (!m.cut) mat.shadowSide = THREE.DoubleSide;
    if (z && z.floor !== null) { const hall = env === 'foyer' || env === 'landing', y0 = hall ? 0 : FLOORS[z.floor].y, y1 = hall ? FLOORS[1].ceiling : FLOORS[z.floor].ceiling, r = hall ? zoneById.landing.rect : z.rect; own.uBoxOn.value = 1; own.uBoxMin.value.set(r[0], y0, r[1]); own.uBoxMax.value.set(r[2], y1, r[3]); own.uEnvPos.value.set(...this.envAt(env)); }
    patch(mat, { ...this.G, ...own }, { mirror: id === 'mirror' || undefined, outdoor: outdoor || undefined, glow: m.glow, sheen: m.sheen, water: m.water }); mat.userData.own = own;
    this.mats.set(key, mat); if (!this.byEnv.has(env)) this.byEnv.set(env, []); this.byEnv.get(env).push(mat); return mat;
  }
  envAt(z) { if (ENV_AT[z]) return ENV_AT[z]; const r = zoneById[z].rect; return [(r[0] + r[2]) / 2, FLOORS[zoneById[z].floor].y + 1.6, (r[1] + r[3]) / 2]; }
  /** Снимок окружения из зоны: одна и та же сцена, тон выключен. */
  capture(zone) {
    const old = this.envs.get(zone), size = zone === 'out' ? 256 : this.q.env; const rt = old ? old.rt : new THREE.WebGLCubeRenderTarget(size, { format: THREE.RGBAFormat, type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const cc = new THREE.CubeCamera(0.05, 700, rt), g = this.G, keep = [g.uCut.value, this.palace && this.palace.visible]; cc.position.set(...this.envAt(zone)); cc.updateMatrixWorld(true);
    if (!this.first) { this.first = this.pmrem.fromCubemap(this.blank()); for (const m of this.mats.values()) { m.envMap = this.first.texture; m.userData.own.uCube.value = rt.texture; } }
    g.uTone.value = 0; g.uCut.value = 1e9; if (this.palace) this.palace.visible = false; this.sections.visible = false; const mirrors = [...this.mats.entries()].filter(([k]) => k.startsWith('mirror')).map(e => e[1]); mirrors.forEach(m => { m.visible = false; });
    const was = this.culled; this.cull(null); cc.update(this.renderer, this.scene); this.cull(was); mirrors.forEach(m => { m.visible = true; }); g.uTone.value = 1; g.uCut.value = keep[0]; if (this.palace) this.palace.visible = keep[1];
    const pm = this.pmrem.fromCubemap(rt.texture); this.envs.set(zone, { rt, pm }); if (old) old.pm.dispose();
    for (const m of this.byEnv.get(zone) || []) { m.envMap = pm.texture; m.userData.own.uCube.value = rt.texture; }
    if (zone === 'out' || zone === 'foyer') for (const [z, list] of this.byEnv) if (z !== 'out' && !this.envs.has(z)) for (const m of list) { m.envMap = pm.texture; }   // пока комната не снята, она отражает фойе, а не улицу
  }
  blank() { const rt = new THREE.WebGLCubeRenderTarget(16, { format: THREE.RGBAFormat, type: THREE.HalfFloatType }); const cc = new THREE.CubeCamera(0.1, 10, rt), s = new THREE.Scene(); this.renderer.setClearColor(0x6d6a62, 1); cc.update(this.renderer, s); this.renderer.setClearColor(0x2a221c, 1); return rt.texture; }
  /** Отражения зоны готовятся при первом входе и после смены света. */
  ready(zone) { if (zone && indoor(zone) && !this.stale && this.envMood(zone) !== this.hour) { this.capture(zone); this.envs.get(zone).mood = this.hour; return true; } return false; }
  /** Снять в свободную минуту одну из комнат, чьи отражения не готовы. Возвращает true, если что-то снято. */
  idleCapture() { if (this.stale) return false; for (const z of this.byEnv.keys()) if (z !== 'out' && this.envMood(z) !== this.hour) return this.ready(z); return false; }
  envMood(z) { const e = this.envs.get(z); return e ? e.mood : null; }
  cutDepth(id) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.textures(id).map, alphaTest: 0.45 }); m.side = THREE.DoubleSide; return m; }
  buildDoors() {
    const d = buildDynamic(); this.leaves = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * 0.95, 0, 8.96); this.scene.add(g); return g; }); const flat = new THREE.Vector4(0.2, 0.08, 0.22, 1);
    for (const b of d.batches) { const g = new THREE.BufferGeometry(), c = b.pos.length / 3; g.setAttribute('position', new THREE.BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(b.nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(b.uv, 2)); g.setAttribute('aLight', new THREE.BufferAttribute(new Uint8Array(c * 4), 4, true)); g.setAttribute('aSun', g.getAttribute('aLight')); g.setIndex(new THREE.BufferAttribute(b.idx, 1)); const m = new THREE.Mesh(g, this.material(b.mat, 'foyer', false, flat)); m.castShadow = m.receiveShadow = true; this.leaves[b.layer === 'leafR' ? 1 : 0].add(m); }
  }
  buildLights() {
    const s = this.sun = new THREE.DirectionalLight(0xffffff, 1); s.color.setRGB(...SUN.color); const c = [0, 2, 9]; s.target.position.set(...c); s.position.set(...c.map((v, i) => v + SUN.dir[i] * 90)); s.castShadow = true; s.shadow.mapSize.set(this.q.shadow, this.q.shadow); Object.assign(s.shadow.camera, { left: -38, right: 38, top: 30, bottom: -30, near: 10, far: 170 }); s.shadow.bias = -0.0003; s.shadow.normalBias = 0.025; s.shadow.radius = 1.2; this.scene.add(s, s.target);
    const f = this.fire = new THREE.PointLight(0xffffff, 1, 6.5, 1.6); f.color.setRGB(1, 0.42, 0.13); f.position.set(-11.0, 0.55, 4.5); this.scene.add(f);
  }
  buildSky() { const U = this.skyU = { ...this.G, uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uSunDir: { value: V3(SUN.dir) }, uSunCol: { value: C3(SUN.color) }, uStars: { value: 0 }, uScope: this.scope = { value: 0 }, uSunOn: { value: 1 } }; const m = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), new THREE.ShaderMaterial({ uniforms: U, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false })); m.renderOrder = -1; m.frustumCulled = false; this.sky = m; this.scene.add(m); }
  buildWater() {
    const U = { ...this.G, uJet: { value: new THREE.Color(0.75, 0.82, 0.85) } }, mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: JET_VERT, fragmentShader: JET_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide }); this.jetU = U; const pos = [], uv = [], idx = [], y0 = DIM.ground;
    const ribbon = (f, w, n = 14) => { for (const turn of [0, Math.PI / 2]) { const b = pos.length / 3; for (let i = 0; i <= n; i++) { const p = f(i / n), k = w * (1 + 0.8 * i / n); for (const s of [-1, 1]) { pos.push(p[0] + Math.cos(turn) * p[3] * k * s, p[1], p[2] + Math.cos(turn) * p[4] * k * s); if (turn) { pos[pos.length - 3] += -p[4] * k * s; pos[pos.length - 1] += p[3] * k * s; } uv.push(i / n, (s + 1) / 2); } } for (let i = 0; i < n; i++) { const q = b + i * 2; idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } } };
    for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); ribbon(t => [FOUNTAIN.x + c * (0.44 + 0.42 * t), y0 + 2.12 + 0.22 * t - 0.84 * t * t, FOUNTAIN.z + s * (0.44 + 0.42 * t), -s, c], 0.012); }
    for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); ribbon(t => [FOUNTAIN.x + c * (1.18 + 0.5 * t), y0 + 1.53 + 0.12 * t - 1.2 * t * t, FOUNTAIN.z + s * (1.18 + 0.5 * t), -s, c], 0.014); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); this.jets = new THREE.Mesh(g, mat); this.jets.renderOrder = 3; this.jets.userData.zone = 'court'; this.scene.add(this.jets);
  }
  /** Подвижные детали: сетки слоя part:<id>, повёрнутые вокруг своей оси. */
  buildParts() { this.parts = new Map(); this.shut = new Set(); for (const m of this.scene.children) { const l = m.userData.layer; if (!l || !l.startsWith('part:')) continue; const id = l.slice(5); if (!this.parts.has(id)) this.parts.set(id, { def: MOVING.get(id), meshes: [], angle: 0, goal: 0, spin: 0 }); this.parts.get(id).meshes.push(m); m.frustumCulled = false; } for (const p of this.parts.values()) if (p.def.kind === 'door' && this.baked) this.twoLights(p); }
  /** Свет запечён для открытой створки, и её сторона у стены тёмная. Для закрытой каждая вершина берёт свет лучшей из двух сторон полотна. */
  twoLights(p) {
    const [px, , pz] = p.def.pivot, c = Math.cos(p.def.closed), s = Math.sin(p.def.closed), P = [], lo = [1e9, 1e9], hi = [-1e9, -1e9]; for (const m of p.meshes) { const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i) - px, z = a.getZ(i) - pz, q = [c * x + s * z, -s * x + c * z]; for (const k of [0, 1]) { lo[k] = Math.min(lo[k], q[k]); hi[k] = Math.max(hi[k], q[k]); } P.push([m, i, q, a.getY(i)]); } }
    const n = hi[0] - lo[0] < hi[1] - lo[1] ? 0 : 1, mid = (lo[n] + hi[n]) / 2, key = (u, y, d) => `${Math.round(u * 80)},${Math.round(y * 80)},${d > 0 ? 1 : 0}`, best = new Map(), L = m => [m.geometry.attributes.aLight, m.geometry.attributes.aSun], mean = new Float64Array(8); for (const [m, i, q, y] of P) { const k = key(q[1 - n], y, q[n] - mid), v = L(m).flatMap(a => Array.from(a.array.subarray(i * 4, i * 4 + 4))), w = best.get(k); best.set(k, w ? w.map((o, j) => Math.max(o, v[j])) : v); v.forEach((o, j) => { mean[j] += 1.4 * o / P.length; }); }
    p.light = p.meshes.map(m => L(m).map(a => ({ a, open: a.array.slice(), shut: a.array.slice() }))); for (const [m, i, q, y] of P) { const w = best.get(key(q[1 - n], y, mid - q[n])) || mean, g = p.light[p.meshes.indexOf(m)]; for (let j = 0; j < 8; j++) { const o = g[j >> 2].shut; o[i * 4 + (j & 3)] = Math.min(255, Math.max(o[i * 4 + (j & 3)], w[j])); } }
  }
  turnPart(id, angle) { const p = this.parts.get(id); if (!p) return; p.angle = angle; if (p.def.kind === 'slide') { for (const m of p.meshes) { m.matrix.makeTranslation(0, angle, 0); m.matrixWorldNeedsUpdate = true; } return; } const [x, y, z] = p.def.pivot, M = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationAxis(V3(p.def.axis).normalize(), angle)).multiply(new THREE.Matrix4().makeTranslation(-x, -y, -z)); for (const m of p.meshes) { m.matrix.copy(M); m.matrixWorldNeedsUpdate = true; }
    if (p.light) { const k = Math.min(1, Math.abs(angle / p.def.closed)); for (const { a, open, shut } of p.light.flat()) { for (let i = 0; i < open.length; i++) a.array[i] = open[i] + (shut[i] - open[i]) * k; a.needsUpdate = true; } } }
  /** Дверь комнаты: закрыть или открыть обе створки. */
  setDoor(id, shut) { shut ? this.shut.add(id) : this.shut.delete(id); for (const [k, p] of this.parts) if (p.def.door === id) p.goal = shut ? p.def.closed : 0; }
  /** Нижняя створка окна: поднять или опустить. */
  setSash(id, open) { const p = this.parts.get(id); p.goal = open ? p.def.open : 0; }
  rock(id) { const p = this.parts.get(id); p.swing = Math.min(0.2, (p.swing || 0) + 0.13); }
  buildBurner() { const a = ACTIONS.find(q => q.id === 'burner').ring, pos = [], uv = [], idx = []; for (let i = 0; i < 14; i++) { const t = i / 14 * 2 * Math.PI, x = a[0] + Math.sin(t) * 0.052, z = a[2] + Math.cos(t) * 0.052, w = 0.009, b = pos.length / 3; for (const [s, h] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(x + Math.cos(t) * w * s + Math.sin(t) * h * 0.012, a[1] + h * 0.03, z - Math.sin(t) * w * s + Math.cos(t) * h * 0.012); uv.push((s + 1) / 2, h); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); this.burner = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; void main() { float a = (1.0 - abs(vU.x * 2.0 - 1.0) - vU.y * 0.75) * 2.0; gl_FragColor = vec4(mix(vec3(0.12, 0.3, 1.0), vec3(0.5, 0.75, 1.0), 1.0 - vU.y) * clamp(a, 0.0, 1.0), 1.0); }' })); this.burner.visible = false; this.burner.renderOrder = 4; this.scene.add(this.burner); }
  spin(id) { const p = this.parts.get(id); if (p) p.spin = Math.min(9, p.spin + 4.5); }
  /** Шаг движения деталей; true — что-то ещё движется. */
  moveParts(dt) {
    let busy = false; for (const [id, p] of this.parts) { if (p.goal !== p.angle && p.def.kind === 'door') { const d = p.goal - p.angle, s = Math.sign(d) * dt * (1.4 + 2.2 * Math.min(1, Math.abs(d))); this.turnPart(id, Math.abs(d) <= Math.abs(s) ? p.goal : p.angle + s); this.renderer.shadowMap.needsUpdate = true; busy = true; } if (p.def.kind === 'slide' && p.goal !== p.angle) { const d = p.goal - p.angle, s = Math.sign(d) * dt * (0.25 + 1.1 * Math.min(1, Math.abs(d) * 2)); this.turnPart(id, Math.abs(d) <= Math.abs(s) ? p.goal : p.angle + s); this.renderer.shadowMap.needsUpdate = true; busy = true; }
      if (p.def.kind === 'disc' && this.playing) { this.turnPart(id, (p.angle - dt * 8.2) % (2 * Math.PI)); busy = true; } if (p.swing) { p.phase = (p.phase || 0) + dt * 3.4; p.swing *= Math.exp(-dt * 0.28); if (p.swing < 0.004) p.swing = 0; this.turnPart(id, p.swing * Math.sin(p.phase)); busy = true; }
      if (p.spin > 0.01) { this.turnPart(id, (p.angle + p.spin * dt) % (2 * Math.PI)); p.spin *= Math.exp(-dt * 0.55); if (p.spin < 0.03) p.spin = 0; busy = true; } }
    return busy;
  }
  /** Струи воды из кранов — скрыты, пока кран закрыт. */
  buildTaps() {
    this.taps = new Map(); for (const a of ACTIONS) { if (a.kind !== 'tap') continue; const pos = [], uv = [], idx = [], [x, y, z] = a.from, H = y - a.bottom;
      for (let k = 0; k < a.n; k++) { const q = k * 2.39996, r = a.spread * Math.sqrt((k + 0.5) / a.n), X = x + (a.n > 1 ? Math.cos(q) * r : 0), Z = z + (a.n > 1 ? Math.sin(q) * r : 0), w = a.n > 1 ? 0.0028 : 0.0085, off = k * 0.37; for (const t of [0, Math.PI / 2]) { const b = pos.length / 3; for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) { const f = i / 8, ww = w * (1 - 0.25 * f); pos.push(X + Math.cos(t) * ww * s, y - H * f, Z + Math.sin(t) * ww * s); uv.push(off + f * H * 0.9, (s + 1) / 2); } for (let i = 0; i < 8; i++) { const q2 = b + i * 2; idx.push(q2, q2 + 1, q2 + 2, q2 + 2, q2 + 1, q2 + 3); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); const U = { ...this.G, uJet: { value: new THREE.Color(0.3, 0.33, 0.34) } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: JET_VERT, fragmentShader: JET_FRAG.replace('* (1.0 - 0.5 * vU.x)', ''), transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; m.renderOrder = 3; this.taps.set(a.id, { mesh: m, on: false, U }); this.scene.add(m); }
  }
  setTap(id, on) { const t = this.taps.get(id); t.on = on; t.mesh.visible = on; }
  buildKeys() {
    const it = roomByZone.living.items.find(i => i.id === 'piano'); this.keyLayout = layout(PIANO.width); const k = this.keyGeo = keyMesh(this.keyLayout, PIANO.top, PIANO.front), n = k.pos.length / 3, P = new THREE.BufferAttribute(k.pos, 3), N = new THREE.BufferAttribute(k.nor, 3), uv = new THREE.BufferAttribute(new Float32Array(n * 2), 2), Z = new THREE.BufferAttribute(new Uint8Array(n * 4), 4, true), flat = new THREE.Vector4(0.2, 0.1, 0.32, 1);
    const g = this.keys = new THREE.Group(); g.position.set(it.x, 0, it.z); g.rotation.y = it.ry; for (const [c, mat] of [['white', 'ivory'], ['black', 'ebony']]) { const q = new THREE.BufferGeometry(); q.setAttribute('position', P); q.setAttribute('normal', N); q.setAttribute('uv', uv); q.setAttribute('aLight', Z); q.setAttribute('aSun', Z); q.setIndex(k.idx[c]); const m = new THREE.Mesh(q, this.material(mat, 'living', false, flat)); m.receiveShadow = true; m.frustumCulled = false; g.add(m); } this.keyPos = P; this.keyDown = new Set(); this.scene.add(g);
  }
  pressKey(midi, down) { const i = this.keyGeo.first.get(midi); if (i === undefined || this.keyDown.has(midi) === down) return; down ? this.keyDown.add(midi) : this.keyDown.delete(midi); const a = this.keyPos.array; for (let k = i; k < i + 16; k++) a[k * 3 + 1] += down ? -0.0085 : 0.0085; this.keyPos.needsUpdate = true; }
  /** Клавиша под точкой экрана. */
  keyUnder(x, y) { const r = this.ray(x, y), it = this.keys, c = Math.cos(-it.rotation.y), s = Math.sin(-it.rotation.y), t = (PIANO.top - r.o[1]) / r.d[1]; if (t <= 0 || t > 4) return null; const dx = r.o[0] + r.d[0] * t - it.position.x, dz = r.o[2] + r.d[2] * t - it.position.z; return keyAt(this.keyLayout, c * dx + s * dz, -s * dx + c * dz, PIANO.front); }
  /** Луч из точки экрана. */
  ray(x, y) { const o = this.camera.position, v = new THREE.Vector3(x / this.w * 2 - 1, 1 - y / this.h * 2, 0.5).unproject(this.camera).sub(o).normalize(); return { o: [o.x, o.y, o.z], d: [v.x, v.y, v.z] }; }
  buildFire() {
    this.flames = new THREE.Group(); const it = roomByZone.living.items.find(i => i.id === 'fireplace'); this.fireU = [];
    for (let i = 0; i < 4; i++) { const U = { ...this.G, uSeed: { value: i * 1.37 }, uPower: { value: 1 } }; this.fireU.push(U); const m = new THREE.Mesh(new THREE.PlaneGeometry(i === 3 ? 0.62 : 0.5, i % 2 ? 0.48 : 0.6), new THREE.ShaderMaterial({ uniforms: U, vertexShader: FIRE_VERT, fragmentShader: FIRE_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.position.set(it.x + 0.06 + [0.02, -0.06, 0.08, -0.12][i], 0.38 + (i % 2 ? -0.03 : 0.02), it.z + [0, 0.1, -0.1, 0][i]); m.rotation.y = Math.PI / 2 + [0.1, 0.5, -0.5, 0][i]; m.renderOrder = 4; this.flames.add(m); }
    this.scene.add(this.flames);
  }
  /** Заливка разрезанных стен для плана: отрезки стен без проёмов, окна — тонкой линией. */
  buildSections() {
    this.sections = new THREE.Group(); const ink = new THREE.MeshBasicMaterial({ color: 0x2f2620 }), pane = new THREE.MeshBasicMaterial({ color: 0x9fb6bb });
    for (const f of FLOORS) { const g = new THREE.Group(), y = f.y + 1.31; const add = (w, a, b, t, m) => { if (b - a < 0.01) return; const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.rotation.x = -Math.PI / 2; const mid = (a + b) / 2; if (w.axis === 'x') { q.position.set(mid, y, w.at); q.scale.set(b - a, t, 1); } else { q.position.set(w.at, y, mid); q.scale.set(t, b - a, 1); } g.add(q); };
      for (const w of WALLS.filter(q => q.floor === f.index)) { let c = w.from; for (const o of OPENINGS.filter(q => q.wall === w.id).sort((a, b) => a.at - b.at)) { add(w, c, o.at - o.w / 2, w.t, ink); if (o.type === 'window') add(w, o.at - o.w / 2, o.at + o.w / 2, 0.08, pane); c = o.at + o.w / 2; } add(w, c, w.to, w.t, ink); }
      // марш за линией разреза: заливка и ступени
      if (f.index === 2) { g.userData.floor = 2; this.sections.add(g); continue; }
      const up = f.index === 1, flat = new THREE.MeshBasicMaterial({ color: 0x9a8a74 }), z0 = STAIR.endZ, z1 = up ? STAIR.startZ : STAIR.startZ - 7 * STAIR.tread, bar = (a, b, m, h) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.rotation.x = -Math.PI / 2; q.position.set(0, h, (a + b) / 2); q.scale.set(2 * STAIR.halfWidth, b - a, 1); g.add(q); };
      if (!up) { bar(z0, z1, flat, y - 0.004); for (let i = 7; i <= 21; i++) { const z = i <= 10 ? STAIR.startZ - i * STAIR.tread : STAIR.landingTo - (i - 11) * STAIR.tread; bar(z - 0.015, z + 0.015, ink, y - 0.002); } }
      g.userData.floor = f.index; this.sections.add(g); }
    // вертикальные разрезы и линия кровли над ними
    const tone = { ink, pane, solid: new THREE.MeshBasicMaterial({ color: 0x6b5a48 }) }, two = Object.values(tone); two.forEach(m => { m.side = THREE.DoubleSide; });
    for (const [id, s] of Object.entries(SECTIONS)) { const g = new THREE.Group(), long = s.axis === 'x', e = s.at - s.look * 0.004; const put = (a, y, w, h, m, r = 0) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); if (long) { q.position.set(e, y, a); q.rotation.set(0, Math.PI / 2, 0); q.rotateZ(-r); } else { q.position.set(a, y, e); q.rotation.z = r; } g.add(q); };
      for (const r of sectionRects(id)) put((r.a + r.b) / 2, (r.y0 + r.y1) / 2, r.b - r.a, r.y1 - r.y0, tone[r.kind]);
      const k = (DIM.ridge - DIM.eaves) / (DIM.halfZ + DIM.overhang), E = (long ? DIM.halfZ : DIM.halfX) + DIM.overhang, flat = long ? 0 : Math.min(DIM.ridge, DIM.eaves + k * (DIM.halfZ + DIM.overhang - Math.abs(s.at))), top = long ? DIM.ridge : flat, run = (top - DIM.eaves) / k, a = Math.atan(k), len = Math.hypot(run, top - DIM.eaves);
      for (const q of [-1, 1]) put(q * (E - run / 2), (DIM.eaves + top) / 2 - 0.08, len, 0.16, ink, -q * a); if (!long) put(0, top - 0.08, 2 * (E - run), 0.16, ink);
      g.userData.floor = id; this.sections.add(g); }
    this.sections.visible = false; this.scene.add(this.sections);
  }
  /** Перевести часы: солнце, небо, лампы. Отражения обновляет settle() — это дороже. */
  applyHour(hour) {
    const m = this.air = atmosphere(hour), g = this.G; this.hour = hour; g.uSky.value.set(...m.sky); g.uBounceC.value.set(...m.tint.map(v => v * m.bounce)); g.uSunW.value.set(...m.weights); g.uLamp.value = m.lamp; g.uFog.value.setRGB(...m.fog); this.fire.userData.k = m.fire * (this.fireOff ? 0 : 1);
    const c = [0, 2, 9]; this.sun.intensity = m.sun; this.sun.color.setRGB(...SUN.color.map((v, i) => v * m.tint[i])); if (m.sun > 0.001) { this.sun.position.set(...c.map((v, i) => v + m.dir[i] * 90)); this.renderer.shadowMap.needsUpdate = true; }
    this.turnPart('clock-hour', -hour * Math.PI / 6 + 1.72); this.turnPart('clock-minute', -(hour % 1) * 2 * Math.PI - 0.95);
    const S = this.skyU; S.uZenith.value.setRGB(...m.zenith); S.uHorizon.value.setRGB(...m.horizon); S.uSunOn.value = m.sun; S.uStars.value = m.stars; S.uSunDir.value.set(...m.dir); S.uSunCol.value.copy(this.sun.color); this.jetU.uJet.value.setRGB(...m.jet); this.stale = true;
  }
  settle(zone) { if (!this.stale) return false; this.stale = false; this.capture('out'); this.envs.get('out').mood = this.hour; this.ready(zone); return true; }
  /** Во сколько раз комната темнее гостиной в этот час. */
  gain(zone) { const M = this.zoneMean, a = this.air, f = m => m ? m[0] * a.sky[1] + m[1] * a.lamp * 0.6 + a.weights.reduce((s, w, k) => s + w * m[2 + k], 0) * a.bounce : 0, x = f(M[zone]), y = f(M.living); const day = Math.min(1, a.weights.reduce((s, w) => s + w, 0)), eye = 1 + ((roomByZone[zone] || {}).eye - 1 || 0) * day;   // тёмные стены днём: глаз привыкает сильнее
    return x > 0 && y > 0 ? Math.min(3, Math.max(0.8, (y / x) ** 0.95)) * eye : 1; }
  resize(w, h) { this.w = w; this.h = h; this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  /** Знаки дворца: список { at, emblem, hue, shown, current, label }. */
  setPalace(list) {
    for (const o of [...this.palace.children]) { this.palace.remove(o); o.traverse(q => { if (q.isSprite) { q.material.map.dispose(); q.material.dispose(); } }); }
    this.geo = this.geo || new Map();
    for (const p of list) {
      const g = new THREE.Group(); g.position.set(...p.at); g.userData.phase = p.at[0] + p.at[2]; g.userData.at = p.at;
      if (p.shown) { if (!this.geo.has(p.emblem)) { const b = emblemMesh(p.emblem), q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(b.pos, 3)); q.setAttribute('normal', new THREE.BufferAttribute(b.nor, 3)); q.setAttribute('uv', new THREE.BufferAttribute(b.uv, 2)); q.setAttribute('aLight', new THREE.BufferAttribute(new Uint8Array(b.pos.length / 3 * 4), 4, true)); q.setAttribute('aSun', q.getAttribute('aLight')); q.setIndex(new THREE.BufferAttribute(b.idx, 1)); this.geo.set(p.emblem, q); }
        const c = new THREE.Color().setHSL(p.hue / 360, 0.7, 0.34), mat = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.1, roughness: 0.35 }); mat.envMap = this.envs.get('out').pm.texture; patch(mat, { ...this.G, uBoxOn: { value: 0 }, uBoxMin: { value: new THREE.Vector3() }, uBoxMax: { value: new THREE.Vector3() }, uEnvPos: { value: new THREE.Vector3() }, uFlat: { value: new THREE.Vector4(0.13, 0.06, 0.3, 1) } }, { emblem: 1 });
        const m = new THREE.Mesh(this.geo.get(p.emblem), mat); m.position.y = -0.05; m.name = 'emblem'; g.add(m); }
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: plaque(p), transparent: true, depthWrite: false, depthTest: false })); const k = p.current ? 1.15 : 0.9; s.scale.set(0.62 * k, 0.186 * k, 1); s.position.y = p.shown ? -0.17 : 0; s.renderOrder = 6; g.add(s); this.palace.add(g);
    }
  }
  /** Глаз привыкает к свету: снаружи и внутри разная экспозиция; snap — без привыкания. */
  adapt(pose, zone, dt, snap) {
    const m = this.air, k = pose.mode === 'plan' ? 'plan' : pose.mode === 'visit' && zone && indoor(zone) ? 'in' : 'out', e = this.G.uExposure; this.G.uOutK.value = k === 'plan' ? m.planOut : 1;
    const goal = m[k] * (k === 'in' ? this.gain(zone) : 1); if (Math.abs(e.value / goal - 1) < 0.004) { e.value = goal; return false; } e.value = snap ? goal : e.value * (goal / e.value) ** (1 - Math.exp(-dt * 2.6)); return true;
  }
  /** Скрыть слои зон, которых из зоны посетителя не видно ни через один проём (bake/pvs.json). */
  cull(zone) { const key = this.pvs && zone && this.pvs[zone] ? zone : null; if (key === this.culled) return; this.culled = key; const set = key ? new Set(this.pvs[key]) : null; for (const m of this.scene.children) if (m.isMesh && m.userData.layer) m.visible = !set || set.has(m.userData.zone + '|' + m.userData.layer); this.keys.visible = !set || set.has('living|items'); this.games.board.visible = this.games.sheet.visible = !set || set.has('study|items'); }
  setView(pose) {
    const S = this.sections, plan = pose.mode === 'plan', cut = plan ? SECTIONS[pose.floor] : null, floor = plan ? pose.floor : -1; this.camera = pose.mode === 'plan' ? this.top : this.cam; S.visible = plan; if (plan) S.children.forEach(g => { g.visible = g.userData.floor === floor; }); this.sky.visible = !plan; this.flames.visible = (!plan || !!cut) && !this.fireOff; const N = this.G.uCutN.value; if (cut) { N.set(cut.axis === 'x' ? -cut.look : 0, 0, cut.axis === 'z' ? -cut.look : 0); this.G.uCut.value = -cut.look * cut.at; } else { N.set(0, 1, 0); this.G.uCut.value = plan ? FLOORS[floor].y + 1.3 : 1e9; }
    if (plan) { const a = this.w / this.h, h = Math.max(pose.size, pose.size * (cut ? 2.15 : 1.22) / a) / 2, t = this.top; t.left = -h * a; t.right = h * a; t.top = h; t.bottom = -h; if (cut) { const c = cut.center, y = c[1] - pose.z; if (cut.axis === 'x') { t.position.set(cut.at - cut.look * 20, y, c[0] - pose.x); t.rotation.set(0, Math.PI / 2, 0); } else { t.position.set(c[0] - pose.x, y, cut.at - cut.look * 20); t.rotation.set(0, Math.PI, 0); } } else { t.position.set(pose.x, 30, pose.z); t.rotation.set(-Math.PI / 2, 0, 0); } t.updateProjectionMatrix(); }
    else { const c = this.cam; c.position.set(...pose.pos); c.rotation.set(pose.pitch, pose.yaw, 0); const portrait = this.h > this.w ? Math.min(82, pose.fov * 1.28) : pose.fov; if (c.fov !== portrait || c.near !== (pose.mode === 'orbit' ? 1 : 0.08)) { c.fov = portrait; c.near = pose.mode === 'orbit' ? 1 : 0.08; c.updateProjectionMatrix(); } this.sky.position.set(...pose.pos); if (this.shift) c.setViewOffset(this.w, this.h, 0, this.h * this.shift, this.w, this.h); else if (c.view) { c.clearViewOffset(); } }
    this.camera.updateMatrixWorld(true);
  }
  snapDoors() { this.doors = this.doorGoal; this.leaves[0].rotation.y = this.doors * 1.62; this.leaves[1].rotation.y = -this.doors * 1.62; this.renderer.shadowMap.needsUpdate = true; }
  /** Экранная точка для метки: { x, y, front }. */
  project(p) { const v = V3(p).project(this.camera), d = V3(p).applyMatrix4(this.camera.matrixWorldInverse).z; return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h, front: d < -0.05 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1, dist: -d }; }
  /** Нужен ли постоянный рендер: видны вода, огонь или движется дверь. */
  live(pose, zone) { if (pose.mode === 'plan') return !!SECTIONS[pose.floor]; if (this.doors !== this.doorGoal || this.palace.children.length || [...this.taps.values()].some(t => t.on)) return true; for (const p of this.parts.values()) if (p.spin || p.swing || p.goal !== p.angle && (p.def.kind === 'door' || p.def.kind === 'slide')) return true; if (this.games.anim.length || this.games.flip || (this.playing && zone === 'attic')) return true; if (pose.mode === 'orbit') return Math.cos(pose.yaw) > -0.2; return zone === 'court' || zone === 'portico' || zone === 'living' || zone === 'bath' || zone === 'garden' || zone === 'terrace' || zone === 'side' || zone === 'balcony-front' || (zone === 'foyer' && pose.pos[0] < 0); }
  render(time, dt) {
    this.moveParts(dt); this.games.step(dt); this.G.uTime.value = time; if (this.doors !== this.doorGoal) { const d = Math.sign(this.doorGoal - this.doors) * dt * 0.9; this.doors = Math.abs(this.doorGoal - this.doors) <= Math.abs(d) ? this.doorGoal : this.doors + d; const a = this.doors * this.doors * (3 - 2 * this.doors) * 1.62; this.leaves[0].rotation.y = a; this.leaves[1].rotation.y = -a; this.renderer.shadowMap.needsUpdate = true; }
    const k = this.fire.userData.k; this.fire.intensity = k * (1.5 + 0.18 * Math.sin(time * 9.1) + 0.14 * Math.sin(time * 14.7 + 1) + 0.1 * Math.sin(time * 5.3)); this.palace.children.forEach(g => { g.scale.setScalar(Math.min(2.6, Math.max(1, g.position.distanceTo(this.camera.position) / 3))); const e = g.getObjectByName('emblem'); if (e) { e.rotation.y = time * 0.7 + g.userData.phase; e.position.y = -0.05 + 0.015 * Math.sin(time * 1.6 + g.userData.phase); } });
    this.renderer.render(this.scene, this.camera);
  }
  stats() { const i = this.renderer.info; return { calls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, vertices: this.house.verts, baked: this.baked, quality: this.quality, dpr: this.dpr }; }
}
function plaque(p) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 192; const x = c.getContext('2d'), r = 34; x.beginPath(); x.moveTo(r, 6); x.arcTo(634, 6, 634, 186, r); x.arcTo(634, 186, 6, 186, r); x.arcTo(6, 186, 6, 6, r); x.arcTo(6, 6, 634, 6, r); x.closePath();
  x.fillStyle = p.current ? 'rgba(246,236,214,.97)' : 'rgba(40,32,26,.84)'; x.fill(); x.lineWidth = 6; x.strokeStyle = `hsl(${p.hue} 55% ${p.current ? 40 : 58}%)`; x.stroke(); x.fillStyle = p.current ? '#2b211a' : '#f4ead6'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const words = p.label.split(/\s+/), wrap = size => { x.font = `600 ${size}px Cormorant, Georgia, serif`; const L = ['']; for (const w of words) { const t = L[L.length - 1] ? L[L.length - 1] + ' ' + w : w; if (x.measureText(t).width <= 570 || !L[L.length - 1]) L[L.length - 1] = t; else L.push(w); } return L; };
  let lines = null, s = 0; for (const [size, max] of [[78, 1], [66, 1], [58, 2], [50, 3]]) { const L = wrap(size); if (L.length <= max && L.every(t => x.measureText(t).width <= 580)) { lines = L; s = size; break; } }
  if (!lines) { s = 46; lines = wrap(s); if (lines.length > 3) { lines = lines.slice(0, 3); lines[2] = lines[2].replace(/.{1,2}$/, '') + '…'; } }
  lines.forEach((t, i) => x.fillText(t, 320, 100 + (i - (lines.length - 1) / 2) * s * 0.98, 580)); const q = new THREE.CanvasTexture(c); q.anisotropy = 4; return q;
}

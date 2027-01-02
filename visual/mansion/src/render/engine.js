// Рендер на Three.js r128: материалы, свет, отражения, вода и огонь. Знает о сцене, но не об интерфейсе.
import * as THREE from 'three';
import { MATERIALS } from '../core/materials.js';
import {
  DIM,
  FLOORS,
  zoneById,
  FOUNTAIN,
  OPENINGS,
  WALLS,
  STAIR,
  SECTIONS,
  sectionRects,
  indoor,
} from '../core/house.js';
import {
  SUN,
  MOON,
  RANGE,
  LAMP_TINT,
  HOURS,
  EQ,
  atmosphere,
  datePair,
  blendHours,
  bakeHours,
  moonPhase,
  clockHour,
} from '../core/light.js';
import { roomByZone, LAMPS, GROUPS, groupOf } from '../rooms/index.js';
import { buildHouse, buildDynamic } from '../build/index.js';
import { seeded } from '../build/mesher.js';
import { MOVING } from '../build/parts-moving.js';
import { ACTIONS, PIANO, world, itemById } from '../rooms/actions.js';
import { Games } from './games.js';
import { LIGHT_ATTRS, IDS, blankLight, lightRecord, shadeLight } from './lightattrs.js';
import { Precip } from './precip.js';
import { weatherAir } from '../core/weather.js';
import { layout, keyAt, keyMesh } from './keys.js';
import { tokenMesh } from '../build/tokens.js';
import { cardMode, cardShape, cardTexture, bounds, noteTexture, noteShape } from './cards.js';
import { cellarRows, rowMark } from '../rooms/cellar.js';
import { belongingMesh } from '../build/belongings.js';
import { VISITOR_MARKS, visitorChalk } from './textures/story.js';
import { signature } from '../build/signature.js';
import { paint, EASEL } from './textures.js';
import { patch, SKY_VERT, SKY_FRAG, FIRE_VERT, FIRE_FRAG, JET_VERT, JET_FRAG } from './shaders.js';
const V3 = a => new THREE.Vector3(...a),
  C3 = a => new THREE.Color(...a);
/** Разности соседних вершин обратно в значения: по плоскостям длиной n. */
function undelta(b, n) {
  const k = b.length / n;
  for (let j = 0; j < k; j++) {
    let v = 0;
    for (let i = j * n; i < (j + 1) * n; i++) b[i] = v = (v + b[i]) & 255;
  }
}
/** Свет фонарей на листве, которая не запекается: две сильнейшие группы. */
const YARD = LAMPS.filter(l => l.group && (Math.abs(l.pos[0]) > DIM.halfX || Math.abs(l.pos[2]) > DIM.halfZ));
function lampAt(x, y, z) {
  const s = new Map();
  for (const l of YARD) {
    const d = (x - l.pos[0]) ** 2 + (y - l.pos[1]) ** 2 + (z - l.pos[2]) ** 2;
    if (d < 90) s.set(l.group, (s.get(l.group) || 0) + (0.45 * l.power) / (d + 0.4));
  }
  return [...s]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([g, v]) => [groupOf(g), Math.min(255, 255 * Math.sqrt(v / RANGE.lamp))]);
}

/** Лиственные: листья опадают зимой. */
const CLOTH = new Set(['curtain', 'clothC', 'clothD', 'bedSilk']),
  DECID = new Set(['leaf', 'leafRose']),
  BLOOM = id => /^(bloom|petal)/.test(id);
const OUT = new Set([
  'court',
  'portico',
  'terrace',
  'garden',
  'side',
  'facade',
  'roof',
  'balcony-front',
  'balcony-garden',
]);
const ENV_AT = {
  out: [3, 2.2, 19],
  foyer: [2.75, 1.6, 3.4],
  landing: [0.6, 5.3, -4.9],
  living: [-6.0, 1.6, 4.6],
  bedroom: [-7.0, 5.2, 6.0],
  bath: [6.6, 5.2, -5.6],
  attic: [0.6, 8.9, 0.4],
  study: [8.3, 5.3, 6.4],
};
export const QUALITY = {
  high: { shadow: 4096, dpr: 2, env: 256, tex: 1, bump: true, aniso: 8 },
  eco: { shadow: 2048, dpr: 1, env: 128, tex: 0.5, bump: false, aniso: 2 },
};

export class Engine {
  constructor(canvas, quality) {
    this.q = QUALITY[quality];
    this.quality = quality;
    const r = (this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    }));
    r.toneMapping = THREE.NoToneMapping;
    r.outputEncoding = THREE.LinearEncoding;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.shadowMap.autoUpdate = false;
    r.setClearColor(0x2a221c, 1);
    this.dpr = Math.min(window.devicePixelRatio || 1, this.q.dpr);
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(52, 1, 0.08, 700);
    this.cam.rotation.order = 'YXZ';
    this.top = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
    this.G = {
      uTone: { value: 1 },
      uExposure: { value: 1 },
      uOutK: { value: 1 },
      uWinK: { value: 1 },
      uFog: { value: new THREE.Color() },
      uFogDensity: { value: 0.0045 },
      uRange: { value: new THREE.Vector3(RANGE.sky, RANGE.sun, RANGE.lamp) },
      uSky: { value: new THREE.Vector3(1, 1, 1) },
      uBounceC: { value: new THREE.Vector3(1, 1, 1) },
      uSunW: { value: new THREE.Vector4() },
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
      uCutN: { value: new THREE.Vector3(0, 1, 0) },
      uTime: { value: 0 },
      uEnvK: { value: 1 },
    };
    this.envs = new Map();
    this.byEnv = new Map();
    this.tex = new Map();
    this.doors = 0;
    this.doorGoal = 0;
    this.hour = HOURS.day;
    this.day = EQ;
    this.phase = moonPhase(new Date());
    this.air = atmosphere(this.hour);
    this.lampOn = new Float32Array(GROUPS.length).fill(1);
    this.lampLvl = new Float32Array(GROUPS.length).fill(1);
    this.glowU = GROUPS.map(() => ({ value: 1 }));
    this.flicker = new Set([groupOf('terrace-candle')]);
    for (const g of this.flicker) this.lampOn[g] = this.lampLvl[g] = 0;
  }
  /** Загрузка по шагам: progress(доля, подпись) вызывается после действительно сделанной работы. */
  async load(light, progress, pause) {
    const house = (this.house = buildHouse());
    progress(0.12, 'стены и кровля');
    await pause();
    const n = house.verts,
      meta = light && light.meta;
    this.baked = !!(
      meta &&
      meta.verts === n &&
      meta.signature === signature(house) &&
      light.chunks &&
      light.chunks.eq &&
      light.chunks.lamp
    );
    this.chunks = this.baked ? light.chunks : {};
    this.lightMeta = meta;
    for (const b of Object.values(this.chunks)) undelta(b, n);
    const planes = this.chunks.eq || null,
      LP = this.chunks.lamp || null,
      SLOTS = LP ? LP.length / n / 2 : 0;
    this.lit = [];
    progress(0.2, 'свет');
    await pause();
    const need = new Set(house.batches.map(b => b.mat));
    let k = 0;
    for (const id of need) {
      this.textures(id);
      progress(0.2 + (0.45 * ++k) / need.size, 'мрамор и паркет');
      await pause();
    }
    for (const b of house.batches) {
      const g = new THREE.BufferGeometry(),
        c = b.pos.length / 3,
        m = MATERIALS[b.mat],
        A = Object.fromEntries(LIGHT_ATTRS.map(k => [k, new Uint8Array(c * 4)])),
        zg = groupOf(b.zone),
        inside = !OUT.has(b.zone);
      g.setAttribute('position', new THREE.BufferAttribute(b.pos, 3));
      const N = new Int8Array(c * 4);
      for (let i = 0; i < c; i++) for (let j = 0; j < 3; j++) N[i * 4 + j] = Math.round(b.nor[i * 3 + j] * 127);
      g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
      g.setAttribute('uv', new THREE.BufferAttribute(b.uv, 2));
      for (let i = 0; i < c; i++) {
        const v = b.first + i;
        if (planes) for (let j = 0; j < 4; j++) A.aSun[i * 4 + j] = planes[(2 + j) * n + v];
        else {
          A.aLight[i * 4] = 120;
          A.aLight[i * 4 + 1] = 128;
          A.aSun.fill(60, i * 4, i * 4 + 4);
        }
        if (planes) {
          A.aLight[i * 4] = planes[v];
          A.aLight[i * 4 + 1] = planes[n + v];
          A.aLight[i * 4 + 2] = planes[6 * n + v];
        }
        if (LP)
          for (let k = 0; k < SLOTS; k++) {
            const at = k < 4 ? ['aLamp', 'aGroup', k] : ['aLamp2', 'aGroup2', k - 4];
            A[at[0]][i * 4 + at[2]] = LP[k * n + v];
            A[at[1]][i * 4 + at[2]] = LP[(SLOTS + k) * n + v];
          }
        else if (zg >= 0) {
          A.aLamp[i * 4] = 60;
          A.aGroup[i * 4] = zg;
        }
      }
      if (m.nobake)
        for (let i = 0; i < c; i++) {
          const y = b.pos[i * 3 + 1],
            d = m.cut ? 0.62 + 0.3 * Math.min(1, Math.max(0, (y + 0.7) / 6)) : 0.85;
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
            lampAt(b.pos[i * 3], y, b.pos[i * 3 + 2]).forEach(([q, val], k) => {
              A.aLamp[i * 4 + k] = val;
              A.aGroup[i * 4 + k] = q;
            });
        }
      for (const k of LIGHT_ATTRS) g.setAttribute(k, new THREE.BufferAttribute(A[k], 4, !IDS.has(k)));
      g.setIndex(new THREE.BufferAttribute(b.idx, 1));
      this.lit.push({
        first: b.first,
        count: c,
        L: g.attributes.aLight,
        Q: g.attributes.aSun,
        nobake: !!m.nobake,
        zone: b.zone,
        shell: b.layer === 'shell',
      });
      const env =
          ((b.layer === 'windows' || b.layer.startsWith('part:sash')) && (b.mat === 'glass' || b.mat === 'pane')) ||
          OUT.has(b.zone)
            ? 'out'
            : b.zone,
        mesh = new THREE.Mesh(
          g,
          this.material(
            b.mat,
            env,
            OUT.has(b.zone) || b.mat === 'glass' || b.mat === 'pane',
            null,
            m.glow && m.glow !== 'fire' ? '|g' + zg : ''
          )
        );
      mesh.name = b.key;
      mesh.matrixAutoUpdate = false;
      mesh.userData = { zone: b.zone, layer: b.layer };
      const solid = !m.opacity && b.mat !== 'hills' && !m.glow && !m.void;
      mesh.castShadow = solid && b.layer !== 'ground' && b.layer !== 'loft';
      mesh.receiveShadow = !m.opacity;
      if (m.cut) mesh.customDepthMaterial = this.cutDepth(b.mat);
      if (m.opacity) mesh.renderOrder = m.water ? 1 : 2;
      if (b.layer === 'ice') {
        mesh.castShadow = false;
        mesh.userData.hidden = true;
        mesh.visible = false;
        (this.ice = this.ice || []).push(mesh);
      }
      this.scene.add(mesh);
    }
    // средний свет комнат: насколько комната темнее гостиной, настолько сильнее привыкает глаз. Лампы — по группам, небо и солнце — в setDate
    this.lampMean = {};
    if (LP)
      for (const r of this.lit)
        if (r.shell && roomByZone[r.zone]) {
          const m = (this.lampMean[r.zone] = this.lampMean[r.zone] || { s: new Float64Array(GROUPS.length), c: 0 });
          for (let i = 0; i < r.count; i += 3) {
            const v = r.first + i;
            for (let k = 0; k < SLOTS; k++) m.s[LP[(SLOTS + k) * n + v]] += (LP[k * n + v] / 255) ** 2 * RANGE.lamp;
            m.c++;
          }
        }
    for (const m of Object.values(this.lampMean)) m.s = m.s.map(x => x / Math.max(1, m.c));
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
    this.palace = new THREE.Group();
    this.palaceTokens = new THREE.Group();
    this.palaceRoot = new THREE.Group();
    this.palaceRoot.add(this.palace, this.palaceTokens);
    this.scene.add(this.palaceRoot);
    progress(0.72, 'материалы');
    await pause();
    const pm = (this.pmrem = new THREE.PMREMGenerator(this.renderer));
    void pm;
    this.setDate(this.day, true);
    this.applyHour(HOURS.day);
    this.renderer.shadowMap.needsUpdate = true;
    this.capture('out');
    this.envs.get('out').mood = this.hour;
    this.stale = false;
    progress(0.86, 'отражения');
    await pause();
    for (const z of ['foyer', 'living']) {
      this.capture(z);
      await pause();
    }
    progress(0.97, 'первый кадр');
    await pause();
  }
  textures(id) {
    const m = MATERIALS[id];
    if (!m.tex) return {};
    const key = m.tex + (m.cut || m.tex.startsWith('painting') ? '' : m.color);
    if (this.tex.has(key)) return this.tex.get(key);
    const p = paint(m.tex, m.color, this.q.tex),
      an = Math.min(this.q.aniso, this.renderer.capabilities.getMaxAnisotropy()),
      out = {};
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
  material(id, env, outdoor, flat = null, own1 = '') {
    const key = id + '|' + env + '|' + (flat ? 'flat' : '') + own1;
    this.mats = this.mats || new Map();
    if (this.mats.has(key)) return this.mats.get(key);
    const m = MATERIALS[id],
      t = this.textures(id),
      o = { color: t.map && !m.cut ? 0xffffff : m.color, roughness: m.rough, metalness: m.metal };
    if (m.void) {
      this.voidMat =
        this.voidMat ||
        new THREE.MeshBasicMaterial({
          map: t.map || null,
          color: t.map ? 0xffffff : m.color,
          fog: false,
          side: THREE.DoubleSide,
          toneMapped: false,
        });
      return this.voidMat;
    } // за краем подвала: ни света, ни тумана
    if (t.map) o.map = t.map;
    if (t.bump) {
      o.bumpMap = t.bump;
      o.bumpScale = 0.007 * m.bump;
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
      o.emissive = m.glow === 'fire' ? new THREE.Color(1, 0.22, 0.04) : C3(LAMP_TINT);
      o.emissiveIntensity = k;
    }
    const gi = own1.startsWith('|g') ? +own1.slice(2) : -1,
      mat = new THREE.MeshStandardMaterial(o),
      z = zoneById[env],
      own = {
        uFireK: { value: env === 'living' ? 1 : 0 },
        uGlow: gi >= 0 ? this.glowU[gi] : this.G.uLamp,
        uFlatG: { value: groupOf(env) >= 0 ? groupOf(env) : 0 },
        uBoxOn: { value: 0 },
        uBoxMin: { value: new THREE.Vector3() },
        uBoxMax: { value: new THREE.Vector3() },
        uEnvPos: { value: new THREE.Vector3() },
        uFlat: { value: flat || new THREE.Vector4(0, 0, 0, 0) },
        uCube: { value: null },
      };
    if (!m.cut) mat.shadowSide = THREE.DoubleSide;
    if (z && z.floor !== null) {
      const hall = env === 'foyer' || env === 'landing',
        y0 = hall ? 0 : FLOORS[z.floor].y,
        y1 = hall ? FLOORS[1].ceiling : FLOORS[z.floor].ceiling,
        r = hall ? zoneById.landing.rect : z.rect;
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
    if (id === 'pane') {
      mat.defines = { USE_UV: '' };
      own.uFrostTex = this.frostTex = this.frostTex || { value: null };
    }
    patch(
      mat,
      { ...this.G, ...own },
      {
        mirror: id === 'mirror' || undefined,
        outdoor: outdoor || undefined,
        glow: m.glow,
        sheen: m.sheen,
        water: m.water,
        pane: id === 'pane' || undefined,
        cloth: !!own.uDraft || undefined,
        sway: (outdoor && m.cut && m.nobake) || undefined,
        decid: DECID.has(id) || undefined,
        bloom: BLOOM(id) || undefined,
        dust: own1.includes('|dust') || undefined,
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
    const old = this.envs.get(zone),
      size = zone === 'out' ? 256 : this.q.env;
    const rt = old
      ? old.rt
      : new THREE.WebGLCubeRenderTarget(size, {
          format: THREE.RGBAFormat,
          type: THREE.HalfFloatType,
          generateMipmaps: true,
          minFilter: THREE.LinearMipmapLinearFilter,
        });
    const cc = new THREE.CubeCamera(0.05, 700, rt),
      g = this.G,
      keep = [g.uCut.value, this.palaceRoot && this.palaceRoot.visible];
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
    if (this.palaceRoot) this.palaceRoot.visible = false;
    this.sections.visible = false;
    const mirrors = [...this.mats.entries()].filter(([k]) => k.startsWith('mirror')).map(e => e[1]);
    mirrors.forEach(m => {
      m.visible = false;
    });
    const was = this.culled;
    this.cull(null);
    cc.update(this.renderer, this.scene);
    this.cull(was);
    mirrors.forEach(m => {
      m.visible = true;
    });
    g.uTone.value = 1;
    g.uCut.value = keep[0];
    if (this.palaceRoot) this.palaceRoot.visible = keep[1];
    const pm = this.pmrem.fromCubemap(rt.texture);
    this.envs.set(zone, { rt, pm });
    if (old) old.pm.dispose();
    for (const m of this.byEnv.get(zone) || []) {
      m.envMap = pm.texture;
      m.userData.own.uCube.value = rt.texture;
    }
    if (zone === 'out' || zone === 'foyer')
      for (const [z, list] of this.byEnv)
        if (z !== 'out' && !this.envs.has(z))
          for (const m of list) {
            m.envMap = pm.texture;
          } // пока комната не снята, она отражает фойе, а не улицу
  }
  blank() {
    const rt = new THREE.WebGLCubeRenderTarget(16, { format: THREE.RGBAFormat, type: THREE.HalfFloatType });
    const cc = new THREE.CubeCamera(0.1, 10, rt),
      s = new THREE.Scene();
    this.renderer.setClearColor(0x6d6a62, 1);
    cc.update(this.renderer, s);
    this.renderer.setClearColor(0x2a221c, 1);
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
    const z = this.envPending()[0];
    return z ? this.ready(z) : false;
  }
  /** Комнаты, чьи отражения ещё не сняты при нынешнем свете (окружения «out», «palace» — не комнаты, их не снимают). */
  envPending() {
    return [...this.byEnv.keys()].filter(z => z !== 'out' && zoneById[z] && indoor(z) && this.envMood(z) !== this.hour);
  }
  envMood(z) {
    const e = this.envs.get(z);
    return e ? e.mood : null;
  }
  cutDepth(id) {
    const m = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: this.textures(id).map,
      alphaTest: 0.45,
    });
    m.side = THREE.DoubleSide;
    if (DECID.has(id)) {
      m.onBeforeCompile = s => {
        s.uniforms.uLeaf = this.G.uLeaf;
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
          .replace(
            '#include <project_vertex>',
            '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;'
          );
        s.fragmentShader = s.fragmentShader
          .replace(
            '#include <common>',
            '#include <common>\nvarying vec3 vWP; uniform float uLeaf; float vh2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }'
          )
          .replace(
            '#include <alphatest_fragment>',
            '#include <alphatest_fragment>\nif (vh2(floor(vWP.xz * 3.0) + floor(vWP.y * 3.0) * 7.13) > uLeaf) discard;'
          );
      };
      m.customProgramCacheKey = () => 'decid-depth';
    }
    return m;
  }
  buildDoors() {
    const d = buildDynamic();
    this.leaves = [-1, 1].map(s => {
      const g = new THREE.Group();
      g.position.set(s * 0.95, 0, 8.96);
      this.scene.add(g);
      return g;
    });
    const flat = new THREE.Vector4(0.2, 0.08, 0.22, 1);
    for (const b of d.batches) {
      const g = new THREE.BufferGeometry(),
        c = b.pos.length / 3;
      g.setAttribute('position', new THREE.BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(b.uv, 2));
      blankLight(g, c);
      g.setIndex(new THREE.BufferAttribute(b.idx, 1));
      const m = new THREE.Mesh(g, this.material(b.mat, 'foyer', false, flat));
      m.castShadow = m.receiveShadow = true;
      this.leaves[b.layer === 'leafR' ? 1 : 0].add(m);
    }
  }
  buildLights() {
    const s = (this.sun = new THREE.DirectionalLight(0xffffff, 1));
    s.color.setRGB(...SUN.color);
    const c = [0, 2, 9];
    s.target.position.set(...c);
    s.position.set(...c.map((v, i) => v + SUN.dir[i] * 90));
    s.castShadow = true;
    s.shadow.mapSize.set(this.q.shadow, this.q.shadow);
    Object.assign(s.shadow.camera, { left: -38, right: 38, top: 30, bottom: -30, near: 10, far: 170 });
    s.shadow.bias = -0.0003;
    s.shadow.normalBias = 0.025;
    s.shadow.radius = 1.2;
    this.scene.add(s, s.target);
    const f = (this.fire = new THREE.PointLight(0xffffff, 1, 6.5, 1.6));
    f.color.setRGB(1, 0.42, 0.13);
    f.position.set(-11.0, 0.55, 4.5);
    this.scene.add(f);
  }
  buildSky() {
    const U = (this.skyU = {
      ...this.G,
      uZenith: { value: new THREE.Color() },
      uHorizon: { value: new THREE.Color() },
      uSunDir: { value: V3(SUN.dir) },
      uSunCol: { value: C3(SUN.color) },
      uMoonDir: { value: new THREE.Vector3(0.2, 0.46, 0.86) },
      uCloud: { value: 0 },
      uFlash: { value: 0 },
      uStars: { value: 0 },
      uScope: (this.scope = { value: 0 }),
      uSunOn: { value: 1 },
    });
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(400, 48, 24),
      new THREE.ShaderMaterial({
        uniforms: U,
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        side: THREE.BackSide,
        depthWrite: false,
      })
    );
    m.renderOrder = -1;
    m.frustumCulled = false;
    this.sky = m;
    this.scene.add(m);
  }
  buildWater() {
    const U = { ...this.G, uJet: { value: new THREE.Color(0.75, 0.82, 0.85) } },
      mat = new THREE.ShaderMaterial({
        uniforms: U,
        vertexShader: JET_VERT,
        fragmentShader: JET_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
    this.jetU = U;
    const pos = [],
      uv = [],
      idx = [],
      y0 = DIM.ground;
    const ribbon = (f, w, n = 14) => {
      for (const turn of [0, Math.PI / 2]) {
        const b = pos.length / 3;
        for (let i = 0; i <= n; i++) {
          const p = f(i / n),
            k = w * (1 + (0.8 * i) / n);
          for (const s of [-1, 1]) {
            pos.push(p[0] + Math.cos(turn) * p[3] * k * s, p[1], p[2] + Math.cos(turn) * p[4] * k * s);
            if (turn) {
              pos[pos.length - 3] += -p[4] * k * s;
              pos[pos.length - 1] += p[3] * k * s;
            }
            uv.push(i / n, (s + 1) / 2);
          }
        }
        for (let i = 0; i < n; i++) {
          const q = b + i * 2;
          idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3);
        }
      }
    };
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * Math.PI,
        c = Math.cos(a),
        s = Math.sin(a);
      ribbon(
        t => [
          FOUNTAIN.x + c * (0.44 + 0.42 * t),
          y0 + 2.12 + 0.22 * t - 0.84 * t * t,
          FOUNTAIN.z + s * (0.44 + 0.42 * t),
          -s,
          c,
        ],
        0.012
      );
    }
    for (let i = 0; i < 16; i++) {
      const a = ((i + 0.5) / 16) * 2 * Math.PI,
        c = Math.cos(a),
        s = Math.sin(a);
      ribbon(
        t => [
          FOUNTAIN.x + c * (1.18 + 0.5 * t),
          y0 + 1.53 + 0.12 * t - 1.2 * t * t,
          FOUNTAIN.z + s * (1.18 + 0.5 * t),
          -s,
          c,
        ],
        0.014
      );
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(idx);
    this.jets = new THREE.Mesh(g, mat);
    this.jets.renderOrder = 3;
    this.jets.userData.zone = 'court';
    this.scene.add(this.jets);
  }
  /** Подвижные детали: сетки слоя part:<id>, повёрнутые вокруг своей оси. */
  buildParts() {
    this.parts = new Map();
    this.shut = new Set();
    for (const m of this.scene.children) {
      const l = m.userData.layer;
      if (!l || !l.startsWith('part:')) continue;
      const id = l.slice(5);
      if (!this.parts.has(id)) this.parts.set(id, { def: MOVING.get(id), meshes: [], angle: 0, goal: 0, spin: 0 });
      this.parts.get(id).meshes.push(m);
      m.frustumCulled = false;
    }
    for (const p of this.parts.values()) if (p.def.kind === 'door' && this.baked) this.twoLights(p);
  }
  /** Свет запечён для открытой створки, и её сторона у стены тёмная. Для закрытой каждая вершина берёт свет той стороны полотна, что светлее. */
  twoLights(p) {
    const [px, , pz] = p.def.pivot,
      c = Math.cos(p.def.closed),
      s = Math.sin(p.def.closed),
      P = [],
      lo = [1e9, 1e9],
      hi = [-1e9, -1e9];
    for (const m of p.meshes) {
      const a = m.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i) - px,
          z = a.getZ(i) - pz,
          q = [c * x + s * z, -s * x + c * z];
        for (const k of [0, 1]) {
          lo[k] = Math.min(lo[k], q[k]);
          hi[k] = Math.max(hi[k], q[k]);
        }
        P.push([m, i, q, a.getY(i)]);
      }
    }
    const n = hi[0] - lo[0] < hi[1] - lo[1] ? 0 : 1,
      mid = (lo[n] + hi[n]) / 2,
      key = (u, y, d) => `${Math.round(u * 80)},${Math.round(y * 80)},${d > 0 ? 1 : 0}`,
      rec = (m, i) => LIGHT_ATTRS.flatMap(k => Array.from(m.geometry.attributes[k].array.subarray(i * 4, i * 4 + 4))),
      lum = r => r.slice(0, 16).reduce((x, y) => x + y, 0),
      best = new Map();
    for (const [m, i, q, y] of P) {
      const k = key(q[1 - n], y, q[n] - mid),
        r = rec(m, i),
        w = best.get(k);
      if (!w || lum(r) > lum(w)) best.set(k, r);
    }
    p.light = p.meshes.map(m =>
      LIGHT_ATTRS.map(k => {
        const a = m.geometry.attributes[k];
        return { a, ids: IDS.has(k), open: a.array.slice(), shut: a.array.slice() };
      })
    );
    for (const [m, i, q, y] of P) {
      const w = best.get(key(q[1 - n], y, mid - q[n])),
        own = rec(m, i);
      if (!w || lum(w) <= lum(own)) continue;
      const g = p.light[p.meshes.indexOf(m)];
      for (let j = 0; j < 24; j++) g[j >> 2].shut[i * 4 + (j & 3)] = w[j];
    }
  }
  turnPart(id, angle) {
    const p = this.parts.get(id);
    if (!p) return;
    p.angle = angle;
    if (p.def.kind === 'slide' || p.def.kind === 'drawer') {
      const [dx, dy, dz] = p.def.kind === 'drawer' ? p.def.dir.map(v => v * angle) : [0, angle, 0];
      for (const m of p.meshes) {
        m.matrix.makeTranslation(dx, dy, dz);
        m.matrixWorldNeedsUpdate = true;
      }
      return;
    }
    const [x, y, z] = p.def.pivot,
      M = new THREE.Matrix4()
        .makeTranslation(x, y, z)
        .multiply(new THREE.Matrix4().makeRotationAxis(V3(p.def.axis).normalize(), angle))
        .multiply(new THREE.Matrix4().makeTranslation(-x, -y, -z));
    for (const m of p.meshes) {
      m.matrix.copy(M);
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
    const r = seeded(4242),
      n = 2600,
      p = new Float32Array(n * 3),
      c = new Float32Array(n * 3);
    const box = [[-11.4, 3.9], [-25.9, -0.56], [-9.1, 9.1]],
      face = () => {
        const k = Math.floor(r() * 5),
          q = [
            box[0][0] + (box[0][1] - box[0][0]) * r(),
            box[1][0] + (box[1][1] - box[1][0]) * r(),
            box[2][0] + (box[2][1] - box[2][0]) * r(),
          ];
        if (k === 0) q[0] = box[0][0] + 0.05;
        else if (k === 1) q[1] = box[1][0] + 0.05;
        else if (k === 2) q[0] = box[0][0] + 0.05 + 2 * r();
        else q[2] = box[2][k === 3 ? 0 : 1] + (k === 3 ? 0.05 : -0.05);
        return q;
      };
    for (let i = 0; i < n; i++) {
      p.set(i % 10 < 7 ? face() : [-11.2 + 14.4 * r(), -25.5 + 24.6 * r(), -9 + 18 * r()], i * 3);
      const b = 0.35 + 0.65 * r() ** 3;
      c.set([b * (0.8 + 0.2 * r()), b * (0.85 + 0.15 * r()), b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const pts = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        size: 2.2,
        sizeAttenuation: false,
        vertexColors: true,
        fog: false,
        toneMapped: false,
        depthWrite: false,
      })
    );
    pts.matrixAutoUpdate = false;
    pts.userData = { zone: 'cellar', layer: 'void' };
    this.scene.add(pts);
    this.voidPts = pts;
  }
  /** Запотевшее зеркало в ванной со словом, написанным пальцем; dryMirror — высыхает от краёв к середине. */
  setMirrorFog(k) {
    if (!this.fog) {
      const it = itemById('bath-mirror'),
        c = document.createElement('canvas');
      c.width = 512;
      c.height = 334;
      const t = new THREE.CanvasTexture(c);
      t.encoding = THREE.sRGBEncoding;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(it.w - 0.2, it.h - 0.2),
        new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false })
      );
      m.position.set(...world('bath-mirror', [0, it.h / 2, -0.0165]));
      m.rotation.y = it.ry || 0;
      m.renderOrder = 2;
      m.userData = { zone: 'bath', layer: 'items' };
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
    const { c, t } = this.fog,
      x = c.getContext('2d'),
      W = c.width,
      H = c.height,
      r = seeded(77);
    x.globalCompositeOperation = 'source-over';
    x.clearRect(0, 0, W, H);
    x.fillStyle = 'rgba(222,226,228,0.66)';
    x.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) {
      x.fillStyle = `rgba(255,255,255,${0.05 + 0.1 * r()})`;
      x.beginPath();
      x.arc(r() * W, r() * H, 1 + 3 * r(), 0, 7);
      x.fill();
    }
    x.globalCompositeOperation = 'destination-out';
    x.font = 'bold 128px "Caveat", "Neucha", cursive';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineWidth = 9;
    x.strokeStyle = x.fillStyle = 'rgba(0,0,0,0.92)';
    x.save();
    x.translate(W / 2, H / 2);
    x.rotate(-0.05);
    x.fillText('ПОМНИ', 0, 0);
    x.strokeText('ПОМНИ', 0, 0);
    x.restore();
    for (let i = 0; i < 7; i++) {
      const X = W * (0.24 + 0.09 * i + 0.02 * r()),
        Y = H * 0.62;
      x.fillStyle = 'rgba(0,0,0,0.85)';
      x.fillRect(X, Y, 3, 24 + 60 * r());
    } // потёки под буквами
    if (dry > 0) {
      x.globalCompositeOperation = 'destination-in';
      const R = Math.hypot(W, H) * 0.62 * (1 - dry),
        g = x.createRadialGradient(W / 2, H / 2, R * 0.55, W / 2, H / 2, Math.max(1, R));
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
    }
    x.globalCompositeOperation = 'source-over';
    t.needsUpdate = true;
  }
  dryMirror() {
    if (this.fog && this.fog.m.visible) this.fog.t0 = performance.now();
  }
  /** Шаг высыхания; true, пока идёт. */
  stepFog() {
    const f = this.fog;
    if (!f || !f.t0 || !f.m.visible) return false;
    const k = Math.min(1, (performance.now() - f.t0) / 9000);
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
  setEaselFigure(on) {
    if (EASEL.figure === on) return;
    EASEL.figure = on;
    const t = this.textures('paintingE').map;
    if (t) {
      t.image = paint('paintingE').canvas;
      t.needsUpdate = true;
    }
  }
  /** Дверцы и ящики шкафов: закрыть или открыть; snap — сразу, без хода. */
  setLid(id, shut, snap = false) {
    this.lids = this.lids || new Set();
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
    const a = ACTIONS.find(q => q.id === 'burner').ring,
      pos = [],
      uv = [],
      idx = [];
    for (let i = 0; i < 14; i++) {
      const t = (i / 14) * 2 * Math.PI,
        x = a[0] + Math.sin(t) * 0.052,
        z = a[2] + Math.cos(t) * 0.052,
        w = 0.009,
        b = pos.length / 3;
      for (const [s, h] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
        pos.push(
          x + Math.cos(t) * w * s + Math.sin(t) * h * 0.012,
          a[1] + h * 0.03,
          z - Math.sin(t) * w * s + Math.cos(t) * h * 0.012
        );
        uv.push((s + 1) / 2, h);
      }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(idx);
    this.burner = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader:
          'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader:
          'varying vec2 vU; void main() { float a = (1.0 - abs(vU.x * 2.0 - 1.0) - vU.y * 0.75) * 2.0; gl_FragColor = vec4(mix(vec3(0.12, 0.3, 1.0), vec3(0.5, 0.75, 1.0), 1.0 - vU.y) * clamp(a, 0.0, 1.0), 1.0); }',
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
      if (p.goal !== p.angle && p.def.kind === 'door') {
        const d = p.goal - p.angle,
          s = Math.sign(d) * dt * (1.4 + 2.2 * Math.min(1, Math.abs(d)));
        this.turnPart(id, Math.abs(d) <= Math.abs(s) ? p.goal : p.angle + s);
        this.renderer.shadowMap.needsUpdate = true;
        busy = true;
      }
      if ((p.def.kind === 'slide' || p.def.kind === 'drawer') && p.goal !== p.angle) {
        const d = p.goal - p.angle,
          s = Math.sign(d) * dt * (0.25 + 1.1 * Math.min(1, Math.abs(d) * 2));
        this.turnPart(id, Math.abs(d) <= Math.abs(s) ? p.goal : p.angle + s);
        this.renderer.shadowMap.needsUpdate = true;
        busy = true;
      }
      if (p.def.kind === 'disc' && this.playing) {
        this.turnPart(id, (p.angle - dt * 8.2) % (2 * Math.PI));
        busy = true;
      }
      if (p.swing) {
        p.phase = (p.phase || 0) + dt * 3.4;
        p.swing *= Math.exp(-dt * 0.28);
        if (p.swing < 0.004) p.swing = 0;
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
    this.taps = new Map();
    for (const a of ACTIONS) {
      if (a.kind !== 'tap') continue;
      const pos = [],
        uv = [],
        idx = [],
        [x, y, z] = a.from,
        H = y - a.bottom;
      for (let k = 0; k < a.n; k++) {
        const q = k * 2.39996,
          r = a.spread * Math.sqrt((k + 0.5) / a.n),
          X = x + (a.n > 1 ? Math.cos(q) * r : 0),
          Z = z + (a.n > 1 ? Math.sin(q) * r : 0),
          w = a.n > 1 ? 0.0028 : 0.0085,
          off = k * 0.37;
        for (const t of [0, Math.PI / 2]) {
          const b = pos.length / 3;
          for (let i = 0; i <= 8; i++)
            for (const s of [-1, 1]) {
              const f = i / 8,
                ww = w * (1 - 0.25 * f);
              pos.push(X + Math.cos(t) * ww * s, y - H * f, Z + Math.sin(t) * ww * s);
              uv.push(off + f * H * 0.9, (s + 1) / 2);
            }
          for (let i = 0; i < 8; i++) {
            const q2 = b + i * 2;
            idx.push(q2, q2 + 1, q2 + 2, q2 + 2, q2 + 1, q2 + 3);
          }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
      g.setIndex(idx);
      const U = { ...this.G, uJet: { value: new THREE.Color(0.3, 0.33, 0.34) } },
        m = new THREE.Mesh(
          g,
          new THREE.ShaderMaterial({
            uniforms: U,
            vertexShader: JET_VERT,
            fragmentShader: JET_FRAG.replace('* (1.0 - 0.5 * vU.x)', ''),
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
          })
        );
      m.visible = false;
      m.renderOrder = 3;
      this.taps.set(a.id, { mesh: m, on: false, U });
      this.scene.add(m);
    }
  }
  /** Капля из закрытого кухонного крана: раз в 2–3 с срывается и падает в мойку. Дом её не чинит. Возвращает true, пока капля в пути. */
  drip(dt, here) {
    const t = this.taps.get('tap-kitchen');
    if (!t) return false;
    const D = this.dropState || (this.dropState = { wait: 1.2, y: null, mesh: null });
    if (!D.mesh) {
      const a = ACTIONS.find(x => x.id === 'tap-kitchen');
      D.from = a.from;
      D.bottom = a.bottom;
      D.mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.0055, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0x9aa6aa, transparent: true, opacity: 0.85 })
      );
      D.mesh.scale.y = 1.35;
      D.mesh.visible = false;
      this.scene.add(D.mesh);
    }
    if (!here || t.on) {
      D.mesh.visible = false;
      D.y = null;
      return false;
    }
    if (D.y === null) {
      D.wait -= dt;
      if (D.wait > 0.35) return false;
      const k = Math.max(0, D.wait / 0.35);
      D.mesh.visible = true;
      D.mesh.scale.setScalar(1 - 0.5 * k);
      D.mesh.scale.y *= 1.35;
      D.mesh.position.set(D.from[0], D.from[1] - 0.004, D.from[2]);
      if (D.wait <= 0) {
        D.y = D.from[1];
        D.v = 0;
      }
      return true;
    }
    D.v += 9.8 * dt;
    D.y -= D.v * dt;
    D.mesh.position.y = D.y;
    if (D.y <= D.bottom + 0.01) {
      D.y = null;
      D.mesh.visible = false;
      D.wait = 2.1 + Math.random() * 1.1;
      if (this.onDrip) this.onDrip();
    }
    return true;
  }
  setTap(id, on) {
    const t = this.taps.get(id);
    t.on = on;
    t.mesh.visible = on;
  }
  buildKeys() {
    const it = roomByZone.living.items.find(i => i.id === 'piano');
    this.keyLayout = layout(PIANO.width);
    const k = (this.keyGeo = keyMesh(this.keyLayout, PIANO.top, PIANO.front)),
      n = k.pos.length / 3,
      P = new THREE.BufferAttribute(k.pos, 3),
      N = new THREE.BufferAttribute(k.nor, 3),
      uv = new THREE.BufferAttribute(new Float32Array(n * 2), 2),
      flat = new THREE.Vector4(0.2, 0.1, 0.32, 1);
    const g = (this.keys = new THREE.Group());
    g.position.set(it.x, 0, it.z);
    g.rotation.y = it.ry;
    for (const [c, mat] of [
      ['white', 'ivory'],
      ['black', 'ebony'],
    ]) {
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', P);
      q.setAttribute('normal', N);
      q.setAttribute('uv', uv);
      blankLight(q, n);
      q.setIndex(k.idx[c]);
      const m = new THREE.Mesh(q, this.material(mat, 'living', false, flat));
      m.receiveShadow = true;
      m.frustumCulled = false;
      g.add(m);
    }
    this.keyPos = P;
    this.keyDown = new Set();
    this.scene.add(g);
  }
  pressKey(midi, down) {
    const i = this.keyGeo.first.get(midi);
    if (i === undefined || this.keyDown.has(midi) === down) return;
    down ? this.keyDown.add(midi) : this.keyDown.delete(midi);
    const a = this.keyPos.array;
    for (let k = i; k < i + 16; k++) a[k * 3 + 1] += down ? -0.0085 : 0.0085;
    this.keyPos.needsUpdate = true;
  }
  /** Клавиша под точкой экрана. */
  keyUnder(x, y) {
    const r = this.ray(x, y),
      it = this.keys,
      c = Math.cos(-it.rotation.y),
      s = Math.sin(-it.rotation.y),
      t = (PIANO.top - r.o[1]) / r.d[1];
    if (t <= 0 || t > 4) return null;
    const dx = r.o[0] + r.d[0] * t - it.position.x,
      dz = r.o[2] + r.d[2] * t - it.position.z;
    return keyAt(this.keyLayout, c * dx + s * dz, -s * dx + c * dz, PIANO.front);
  }
  /** Луч из точки экрана. */
  ray(x, y) {
    const o = this.camera.position,
      v = new THREE.Vector3((x / this.w) * 2 - 1, 1 - (y / this.h) * 2, 0.5).unproject(this.camera).sub(o).normalize();
    return { o: [o.x, o.y, o.z], d: [v.x, v.y, v.z] };
  }
  buildFire() {
    this.flames = new THREE.Group();
    const it = roomByZone.living.items.find(i => i.id === 'fireplace');
    this.fireU = [];
    for (let i = 0; i < 4; i++) {
      const U = { ...this.G, uSeed: { value: i * 1.37 }, uPower: { value: 1 } };
      this.fireU.push(U);
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(i === 3 ? 0.62 : 0.5, i % 2 ? 0.48 : 0.6),
        new THREE.ShaderMaterial({
          uniforms: U,
          vertexShader: FIRE_VERT,
          fragmentShader: FIRE_FRAG,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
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
    this.sections = new THREE.Group();
    const ink = new THREE.MeshBasicMaterial({ color: 0x2f2620 }),
      pane = new THREE.MeshBasicMaterial({ color: 0x9fb6bb });
    for (const f of FLOORS) {
      const g = new THREE.Group(),
        y = f.y + 1.31;
      const add = (w, a, b, t, m) => {
        if (b - a < 0.01) return;
        const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
        q.rotation.x = -Math.PI / 2;
        const mid = (a + b) / 2;
        if (w.axis === 'x') {
          q.position.set(mid, y, w.at);
          q.scale.set(b - a, t, 1);
        } else {
          q.position.set(w.at, y, mid);
          q.scale.set(t, b - a, 1);
        }
        g.add(q);
      };
      for (const w of WALLS.filter(q => q.floor === f.index)) {
        let c = w.from;
        for (const o of OPENINGS.filter(q => q.wall === w.id).sort((a, b) => a.at - b.at)) {
          add(w, c, o.at - o.w / 2, w.t, ink);
          if (o.type === 'window') add(w, o.at - o.w / 2, o.at + o.w / 2, 0.08, pane);
          c = o.at + o.w / 2;
        }
        add(w, c, w.to, w.t, ink);
      }
      // марш за линией разреза: заливка и ступени
      if (f.index === 2) {
        g.userData.floor = 2;
        this.sections.add(g);
        continue;
      }
      const up = f.index === 1,
        flat = new THREE.MeshBasicMaterial({ color: 0x9a8a74 }),
        z0 = STAIR.endZ,
        z1 = up ? STAIR.startZ : STAIR.startZ - 7 * STAIR.tread,
        bar = (a, b, m, h) => {
          const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
          q.rotation.x = -Math.PI / 2;
          q.position.set(0, h, (a + b) / 2);
          q.scale.set(2 * STAIR.halfWidth, b - a, 1);
          g.add(q);
        };
      if (!up) {
        bar(z0, z1, flat, y - 0.004);
        for (let i = 7; i <= 21; i++) {
          const z = i <= 10 ? STAIR.startZ - i * STAIR.tread : STAIR.landingTo - (i - 11) * STAIR.tread;
          bar(z - 0.015, z + 0.015, ink, y - 0.002);
        }
      }
      g.userData.floor = f.index;
      this.sections.add(g);
    }
    // вертикальные разрезы и линия кровли над ними
    const tone = { ink, pane, solid: new THREE.MeshBasicMaterial({ color: 0x6b5a48 }) },
      two = Object.values(tone);
    two.forEach(m => {
      m.side = THREE.DoubleSide;
    });
    for (const [id, s] of Object.entries(SECTIONS)) {
      const g = new THREE.Group(),
        long = s.axis === 'x',
        e = s.at - s.look * 0.004;
      const put = (a, y, w, h, m, r = 0) => {
        const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
        if (long) {
          q.position.set(e, y, a);
          q.rotation.set(0, Math.PI / 2, 0);
          q.rotateZ(-r);
        } else {
          q.position.set(a, y, e);
          q.rotation.z = r;
        }
        g.add(q);
      };
      for (const r of sectionRects(id)) put((r.a + r.b) / 2, (r.y0 + r.y1) / 2, r.b - r.a, r.y1 - r.y0, tone[r.kind]);
      const k = (DIM.ridge - DIM.eaves) / (DIM.halfZ + DIM.overhang),
        E = (long ? DIM.halfZ : DIM.halfX) + DIM.overhang,
        flat = long ? 0 : Math.min(DIM.ridge, DIM.eaves + k * (DIM.halfZ + DIM.overhang - Math.abs(s.at))),
        top = long ? DIM.ridge : flat,
        run = (top - DIM.eaves) / k,
        a = Math.atan(k),
        len = Math.hypot(run, top - DIM.eaves);
      for (const q of [-1, 1]) put(q * (E - run / 2), (DIM.eaves + top) / 2 - 0.08, len, 0.16, ink, -q * a);
      if (!long) put(0, top - 0.08, 2 * (E - run), 0.16, ink);
      g.userData.floor = id;
      this.sections.add(g);
    }
    this.sections.visible = false;
    this.scene.add(this.sections);
  }
  /** Перевести часы: солнце, небо, лампы. Отражения обновляет settle() — это дороже. */
  applyHour(hour) {
    const m = (this.air = atmosphere(hour, this.day, this.phase, this.hours)),
      g = this.G;
    this.hour = hour;
    if (this.wx) {
      weatherAir(m, this.wx);
      m.moon.k *= 1 - 0.92 * this.wx.cloud;
    }
    g.uFogDensity.value = 0.0045 * (m.fogK || 1);
    this.skyBase = m.sky.slice();
    g.uSky.value.set(...m.sky);
    g.uBounceC.value.set(...m.tint.map(v => v * m.bounce));
    g.uSunW.value.set(...m.weights.slice(0, 4));
    g.uSunW5.value = m.weights[4];
    g.uLamp.value = m.lamp;
    this.updateLamps();
    g.uFog.value.setRGB(...m.fog);
    this.fire.userData.k = m.fire * (this.fireOff ? 0 : 1);
    const c = [0, 2, 9],
      moon = m.sun < 0.001 && m.moon.k > 0.001;
    this.sun.intensity = moon ? m.moon.k * MOON.power * 90 : m.sun;
    this.sun.color.setRGB(...(moon ? MOON.color.map(v => (v / 90) * 3.6) : SUN.color.map((v, i) => v * m.tint[i])));
    this.sun.visible = moon || m.sun > 0.001;
    const dir = moon ? m.moon.dir : m.dir;
    if (this.sun.visible) {
      this.sun.position.set(...c.map((v, i) => v + dir[i] * 90));
      this.renderer.shadowMap.needsUpdate = true;
    }
    const own = clockHour(hour, this.day, this.year || new Date().getFullYear());
    this.turnPart('clock-hour', (-own * Math.PI) / 6 + 1.72);
    this.turnPart('clock-minute', -(own % 1) * 2 * Math.PI - 0.95);
    const S = this.skyU;
    S.uZenith.value.setRGB(...m.zenith);
    S.uHorizon.value.setRGB(...m.horizon);
    S.uSunOn.value = m.sun;
    S.uStars.value = m.stars;
    S.uCloud.value = this.wx ? this.wx.cloud : 0;
    S.uSunDir.value.set(...m.dir);
    S.uMoonDir.value.set(...m.moon.dir);
    S.uSunCol.value.copy(this.sun.color);
    this.jetU.uJet.value.setRGB(...m.jet);
    this.stale = true;
    if (this.wx && this.precip) this.precip.set(this.wx, m.sky[1] * 4);
  }
  settle(zone) {
    if (!this.stale) return false;
    this.stale = false;
    this.capture('out');
    this.envs.get('out').mood = this.hour;
    this.ready(zone);
    return true;
  }
  /** Во сколько раз комната темнее гостиной в этот час. */
  /** Сколько в комнате дневного света сейчас (по запечённому небу и солнцу, без ламп): для автоматики света. */
  dayLevel(zone) {
    const M = this.zoneMean,
      a = this.air,
      m = M && M[zone];
    if (!m) return 1;
    return m[0] * a.sky[1] + a.weights.reduce((q, w, k) => q + w * m[1 + k], 0) * a.bounce;
  }
  gain(zone) {
    const M = this.zoneMean,
      a = this.air;
    if (!M) return 1;
    const U = this.G.uGroup.value,
      f = (z, ref) => {
        const m = M[z],
          l = this.lampMean[z];
        if (!m) return 0;
        let s = m[0] * a.sky[1] + a.weights.reduce((q, w, k) => q + w * m[1 + k], 0) * a.bounce;
        if (l) for (let g = 0; g < GROUPS.length; g++) s += 0.6 * (ref ? Math.max(a.lamp, 0.42) : U[g]) * l.s[g];
        if (z === 'living' && !ref && !this.fireOff) s += 0.03 * a.fire;
        return s;
      },
      x = f(zone),
      y = f('living', true);
    const day = Math.min(
        1,
        a.weights.reduce((s, w) => s + w, 0)
      ),
      eye = 1 + ((roomByZone[zone] || {}).eye - 1 || 0) * day; // тёмные стены днём: глаз привыкает сильнее
    return x > 0 && y > 0 ? Math.min(11, Math.max(0.8, (y / x) ** 0.95)) * eye : 1;
  }
  /** Дата: смесь запечённых отскоков двух опорных дат; окна с часами и привыкание глаза — по ней же. */
  setDate(day, quiet = false) {
    this.day = day;
    const pr = datePair(day),
      full = !!(this.chunks[pr.a] && this.chunks[pr.b]);
    this.hours = full ? blendHours(day) : bakeHours(EQ);
    if (!this.baked) {
      if (!quiet) this.applyHour(this.hour);
      return;
    }
    const { a, b, t } = full ? pr : { a: 'eq', b: 'eq', t: 0 },
      A = this.chunks[a],
      B = this.chunks[b],
      n = this.house.verts,
      mx = (k, v) => (A[k * n + v] + (B[k * n + v] - A[k * n + v]) * t + 0.5) | 0;
    const doors = this.parts
      ? [...this.parts]
          .filter(([, p]) => p.light)
          .map(([id, p]) => {
            const k = p.angle;
            for (const g of p.light) for (const q of g) q.a.array.set(q.open);
            return [id, p, k];
          })
      : [];
    this.zoneMean = {};
    const acc = {};
    for (const r of this.lit) {
      if (r.nobake) continue;
      const L = r.L.array,
        Q = r.Q.array,
        z = r.shell && roomByZone[r.zone] ? (acc[r.zone] = acc[r.zone] || { m: new Float64Array(6), c: 0 }) : null;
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
    for (const [zn, o] of Object.entries(acc)) this.zoneMean[zn] = o.m.map(v => v / Math.max(1, o.c));
    for (const [id, p, k] of doors) {
      this.twoLights(p);
      this.turnPart(id, k);
    }
    if (!quiet) {
      this.applyHour(this.hour);
      this.stale = true;
    }
  }
  /** Погода и время года: облака, дождь, снег, иней, листва. w — из core/weather.js плюс wet, cover, frost, leaf, autumn, spring, ice. */
  setWeather(w) {
    this.wx = w;
    const g = this.G;
    g.uRain.value = w.rain;
    g.uWet.value = w.wet;
    g.uSnow.value = w.cover;
    g.uWind.value = w.wind;
    g.uFrost.value = w.frost;
    g.uLeaf.value = w.leaf;
    g.uAutumn.value = w.autumn;
    g.uSpring.value = w.spring;
    g.uBloom.value = w.bloom;
    g.uIce.value = w.ice;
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
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    c.getContext('2d').drawImage(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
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
  setLamp(group, on, instant = false) {
    const g = typeof group === 'number' ? group : groupOf(group);
    if (g < 0) return;
    this.lampOn[g] = on ? 1 : 0;
    if (instant) {
      this.lampLvl[g] = this.lampOn[g];
      this.updateLamps();
    }
    this.lampBusy = true;
  }
  lampState(group) {
    const g = typeof group === 'number' ? group : groupOf(group);
    return g >= 0 && this.lampOn[g] > 0.5;
  }
  updateLamps(time = 0) {
    const U = this.G.uGroup.value,
      k = this.air.lamp;
    for (let g = 0; g < GROUPS.length; g++) {
      const f = this.flicker.has(g) ? 0.88 + 0.12 * Math.sin(time * 11.3 + g) * Math.sin(time * 6.1) : 1;
      U[g] = this.lampLvl[g] * k * f;
      this.glowU[g].value = U[g];
    }
  }
  /** Плавное включение ламп; отражения комнат переснимаются, когда свет в них изменился. */
  stepLamps(dt, time) {
    let busy = false;
    for (let g = 0; g < GROUPS.length; g++) {
      const d = this.lampOn[g] - this.lampLvl[g];
      if (!d) continue;
      const s = (Math.sign(d) * dt) / 0.6;
      this.lampLvl[g] = Math.abs(d) <= Math.abs(s) ? this.lampOn[g] : this.lampLvl[g] + s;
      busy = true;
      if (this.lampLvl[g] === this.lampOn[g]) {
        const e = this.envs.get(GROUPS[g]);
        if (e) e.mood = null;
      }
    }
    this.lampBusy = busy || [...this.flicker].some(g => this.lampLvl[g] > 0);
    this.updateLamps(time);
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
  lightNear(key, p, zone, n) {
    this.nearLight = this.nearLight || new Map();
    if (this.nearLight.has(key)) return this.nearLight.get(key);
    let L = null;
    const up = !n ? [0, 1, 0] : n.length === 3 ? n : [n[0], 0, n[1]],
      // яркость записи: небо, солнце, лампы — только чтобы упорядочить соседей
      lum = r =>
        r[0] * r[0] +
        (r[4] * r[4] + r[5] * r[5] + r[6] * r[6] + r[7] * r[7]) / 4 +
        r.slice(8, 16).reduce((a, x) => a + x * x, 0);
    // дюжина ближайших вершин, смотрящих в ту же сторону: ближайшая бывает случайной — донце полки в глубине, щель под
    // книгами — и вещь выходила чёрной
    for (const reach of [0.9, 3.5]) {
      const near = [];
      for (const m of this.scene.children) {
        if (!m.isMesh || m.userData.zone !== zone || !m.geometry.attributes.aLight) continue;
        const a = m.geometry.attributes.position,
          N = m.geometry.attributes.normal;
        for (let i = 0; i < a.count; i++) {
          const dx = a.getX(i) - p[0],
            dy = a.getY(i) - p[1],
            dz = a.getZ(i) - p[2];
          if (Math.abs(dx) > reach || Math.abs(dz) > reach || Math.abs(dy) > reach) continue;
          if (N.getX(i) * up[0] + N.getY(i) * up[1] + N.getZ(i) * up[2] < 0.7) continue;
          const d = Math.hypot(dx, dy, dz);
          if (d >= reach) continue;
          near.push([d, m.geometry, i]);
        }
      }
      near.sort((x, y) => x[0] - y[0]);
      const cand = [];
      for (const [, g, i] of near) {
        const r = lightRecord(g, i);
        if (r[0] + r[2] + r[4] + r[5] + r[6] + r[7] + r[8] + r[9] + r[10] + r[11] < 24) continue; // изнанка или грань в тени со всех сторон
        cand.push(r);
        if (cand.length === 12) break;
      }
      if (cand.length) {
        // основа — ближайшая; но если она вчетверо темнее середины соседей, она случайна (донце, щель), берём середину
        const nearest = cand[0],
          mid = [...cand].sort((x, y) => lum(x) - lum(y))[cand.length >> 1];
        L = lum(nearest) * 4 < lum(mid) ? mid : nearest;
        break;
      }
    }
    L = L || [120, 128, 60, 0, 60, 60, 60, 60, 60, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    this.nearLight.set(key, L);
    return L;
  }
  /**
   * Свет для вещи на поверхности: ярче из двух — с граней, смотрящих вверх, и с граней, смотрящих к зрителю (dir — вдоль
   * пола, в 15 см перед вещью). Вещь в глубине полки или шкафа видна лицом, а верхние грани там — донца и тени под
   * соседними полками; на открытом столе обычно ярче верх. Так книга на полке не выходит чёрной среди светлых корешков.
   */
  lightFor(key, p, zone, dir) {
    const up = this.lightNear(key, p, zone, null);
    if (!dir) return up;
    const L = Math.hypot(dir[0], dir[1]) || 1,
      d = [dir[0] / L, dir[1] / L],
      front = this.lightNear(key + '|front', [p[0] + d[0] * 0.15, p[1] + 0.08, p[2] + d[1] * 0.15], zone, d),
      lum = r =>
        r[0] * r[0] +
        (r[4] * r[4] + r[5] * r[5] + r[6] * r[6] + r[7] * r[7]) / 4 +
        r.slice(8, 16).reduce((a, x) => a + x * x, 0);
    return lum(front) > lum(up) ? front : up;
  }
  /** Направление от точки к середине комнаты — куда вещь обращена к посетителю. */
  toRoom(p, zone) {
    const z = zoneById[zone];
    if (!z || !z.rect) return null;
    const r = z.rect;
    return [(r[0] + r[2]) / 2 - p[0], (r[1] + r[3]) / 2 - p[2]];
  }
  /** Вещи дворца — экземпляры: одна сетка на тип вещи и материал, у каждого экземпляра свой запечённый свет места.
   * Карточка — бумага в мире рядом с вещью (src/render/cards.js), текст почерком; при вспоминании пуста, у забытого дворца выцветает. */
  setPalace(list, { dust = false, fade = false } = {}) {
    for (const o of [...this.palace.children]) {
      this.palace.remove(o);
      o.traverse(q => {
        if (q.geometry) q.geometry.dispose();
        if (q.isMesh) {
          q.material.map.dispose();
          q.material.dispose();
        }
      });
    }
    for (const m of [...this.palaceTokens.children]) {
      this.palaceTokens.remove(m);
      m.geometry.dispose();
      m.dispose && m.dispose();
    }
    this.tokenGeo = this.tokenGeo || new Map();
    this.tokenBox = this.tokenBox || new Map();
    const Y = new THREE.Vector3(0, 1, 0),
      X = new THREE.Vector3(1, 0, 0);
    const kinds = new Map(),
      add = (token, rec, matrix, out) => {
        const k = token + '|' + (out ? 1 : 0);
        if (!kinds.has(k)) kinds.set(k, { token, out, rec: [], mx: [] });
        const q = kinds.get(k);
        q.rec.push(rec);
        q.mx.push(matrix);
      };
    const place = (pos, yaw, tilt = 0) => {
      const m = new THREE.Matrix4(),
        q = new THREE.Quaternion().setFromAxisAngle(Y, yaw);
      if (tilt) q.multiply(new THREE.Quaternion().setFromAxisAngle(X, tilt));
      return m.compose(new THREE.Vector3(...pos), q, new THREE.Vector3(1, 1, 1));
    };
    const box = token => {
      if (!this.tokenGeo.has(token)) this.tokenGeo.set(token, tokenMesh(token));
      if (!this.tokenBox.has(token)) this.tokenBox.set(token, bounds(this.tokenGeo.get(token)));
      return this.tokenBox.get(token);
    };
    for (const p of list) {
      const a = p.anchor || p.at,
        onWall = !!p.normal,
        out = !zoneById[p.zone] || zoneById[p.zone].floor === null,
        yaw = onWall ? Math.atan2(p.normal[0], p.normal[1]) : p.yaw || 0,
        rec = onWall
          ? this.lightNear(p.id, a, p.zone, p.normal)
          : this.lightFor(p.id, a, p.zone, [Math.sin(yaw), Math.cos(yaw)]),
        g = new THREE.Group();
      if (p.token) add(p.token, rec, place(a, yaw), out);
      if (p.hand) {
        const hp = p.hand.p,
          hn = p.hand.n;
        add(
          'hand',
          this.lightNear(p.id + '|hand', hp, p.zone, hn),
          hn ? place(hp, Math.atan2(hn[0], hn[1]), -Math.PI / 2) : place(hp, (p.yaw || 0) + 0.5),
          out
        );
      }
      // карточка: бумага рядом с вещью — домиком, на кнопке, на воде или на нитке; свет — свет места
      const mode = cardMode(p.surface || (onWall ? 'wall' : 'table')),
        shape = cardShape(mode, box(p.token || 'book'), p.card),
        M = place(a, yaw),
        // свой свет у карточки — там, где она сама: у свисающей с края полки или привязанной он не тот, что у вещи
        cc = new THREE.Vector3(...shape.center).applyMatrix4(M).toArray(),
        crec =
          mode === 'pin'
            ? this.lightNear(p.id + '|card', cc, p.zone, p.normal)
            : mode === 'float'
              ? rec
              : this.lightFor(p.id + '|card', cc, p.zone, [Math.sin(yaw), Math.cos(yaw)]),
        mesh = new THREE.Mesh(
          this.litGeometry(shape.G, crec, p.bright ?? 1),
          this.cardMaterial(
            cardTexture(p.shown ? p.label : '', {
              current: p.current,
              hue: p.hue,
              fade,
              pin: mode === 'pin',
              seed: (a[0] * 131 + a[2] * 71) | 0,
            }),
            out ? 'palaceOut' : p.zone,
            out
          )
        );
      mesh.matrixAutoUpdate = false;
      mesh.matrix.copy(M);
      mesh.matrixWorldNeedsUpdate = true;
      mesh.name = 'card';
      mesh.receiveShadow = true;
      g.add(mesh);
      if (shape.thread) {
        const line = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(shape.thread.map(q => new THREE.Vector3(...q).applyMatrix4(M))),
          this.thread || (this.thread = new THREE.LineBasicMaterial({ color: 0x5a4a38 }))
        );
        line.name = 'thread';
        g.add(line);
      }
      g.userData = { at: cc, zone: p.zone, mode };
      this.palace.add(g);
    }
    const bright = list.length ? (list[0].bright ?? 1) : 1,
      suffix = dust ? '|dust' : '';
    // все вещи сливаются в одну сетку на материал: так дешевле, чем экземпляры по типам (рисунков столько, сколько материалов)
    const merged = new Map(),
      nm = new THREE.Matrix3(),
      v = new THREE.Vector3();
    for (const { token, out, rec, mx } of kinds.values()) {
      box(token);
      for (const b of this.tokenGeo.get(token)) {
        const k = b.mat + '|' + (out ? 1 : 0);
        if (!merged.has(k)) merged.set(k, { mat: b.mat, out, parts: [] });
        for (let i = 0; i < rec.length; i++) merged.get(k).parts.push({ b, rec: rec[i], M: mx[i] });
      }
    }
    this.palaceStats = { tokens: list.filter(p => p.token).length, hands: list.filter(p => p.hand).length };
    for (const { mat, out, parts } of merged.values()) {
      const m = this.mergeLit(parts, mat, out ? 'palaceOut' : 'palace', out, suffix, bright);
      m.name = parts.every(p => p.b.key.includes('|hand|')) ? 'hand' : 'token';
      this.palaceTokens.add(m);
    }
  }
  /** Пачка { pos, nor, uv, idx } в местных осях → геометрия со светом места rec на вершинах (как у вещей дворца). */
  litGeometry(G, rec, bright = 1) {
    const n = G.pos.length / 3,
      q = new THREE.BufferGeometry(),
      A = Object.fromEntries(LIGHT_ATTRS.map(k => [k, new Uint8Array(n * 4)]));
    for (let i = 0; i < n; i++) {
      const f = bright * Math.sqrt(0.62 + 0.38 * (G.nor[i * 3 + 1] * 0.5 + 0.5));
      LIGHT_ATTRS.forEach((name, j) => {
        for (let ch = 0; ch < 4; ch++) {
          const x = rec[j * 4 + ch];
          A[name][i * 4 + ch] = IDS.has(name) || (name === 'aLight' && ch === 1) ? x : Math.min(255, x * f);
        }
      });
    }
    q.setAttribute('position', new THREE.Float32BufferAttribute(G.pos, 3));
    q.setAttribute('normal', new THREE.Float32BufferAttribute(G.nor, 3));
    q.setAttribute('uv', new THREE.Float32BufferAttribute(G.uv, 2));
    q.setIndex(G.idx);
    for (const k of LIGHT_ATTRS) q.setAttribute(k, new THREE.BufferAttribute(A[k], 4, !IDS.has(k)));
    q.computeBoundingSphere();
    return q;
  }
  /** Бумага со своей картинкой (карточка, записка): матовый материал дома с запечённым светом, свой на каждый лист. */
  cardMaterial(map, env, outdoor) {
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.93, metalness: 0 }),
      z = zoneById[env];
    patch(
      m,
      {
        ...this.G,
        uFireK: { value: env === 'living' ? 1 : 0 },
        uGlow: this.G.uLamp,
        uFlatG: { value: groupOf(env) >= 0 ? groupOf(env) : 0 },
        uBoxOn: { value: 0 },
        uBoxMin: { value: new THREE.Vector3() },
        uBoxMax: { value: new THREE.Vector3() },
        uEnvPos: { value: new THREE.Vector3() },
        uFlat: { value: new THREE.Vector4(0, 0, 0, 0) },
        uCube: { value: null },
      },
      { outdoor: outdoor || (z && z.floor === null) || undefined }
    );
    return m;
  }
  /**
   * Записка со списком на леднике: note — { title, lines: [{ text, struck }], back, fade, hue } или null (нет дворца).
   * Лист прижат латунным магнитом к узкой правой дверце-раме, она не открывается — записка не уезжает с дверью.
   */
  setNote(note) {
    if (this.note) {
      this.scene.remove(this.note);
      this.note.geometry.dispose();
      this.note.material.map.dispose();
      this.note.material.dispose();
      this.note = null;
    }
    if (!note) return;
    const it = itemById('kitchen-fridge'),
      at = world('kitchen-fridge', [0.48, 1.46, 0.3235]),
      M = new THREE.Matrix4().compose(
        new THREE.Vector3(...at),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (it.ry || 0) + 0.025),
        new THREE.Vector3(1, 1, 1)
      ),
      rec = this.lightNear('fridge-note', at, 'kitchen', [Math.sin(it.ry || 0), Math.cos(it.ry || 0)]),
      m = new THREE.Mesh(
        this.litGeometry(noteShape(), rec),
        this.cardMaterial(noteTexture(note.title, note.lines, note), 'kitchen', false)
      );
    m.matrixAutoUpdate = false;
    m.matrix.copy(M);
    m.matrixWorldNeedsUpdate = true;
    m.name = 'fridge-note';
    m.receiveShadow = true;
    m.userData = { zone: 'kitchen', at, back: !!note.back, lines: note.lines.length };
    this.note = m;
    this.scene.add(m);
  }
  /** Слить части { b (пачка Mesher), rec (запечённый свет места), M (Matrix4) } одного материала в одну сетку со светом на вершинах. */
  mergeLit(parts, mat, env, out, suffix = '', bright = 1) {
    const nm = new THREE.Matrix3(),
      v = new THREE.Vector3();
    let nv = 0,
      ni = 0;
    for (const { b } of parts) {
      nv += b.pos.length / 3;
      ni += b.idx.length;
    }
    const P = new Float32Array(nv * 3),
      N = new Float32Array(nv * 3),
      U = new Float32Array(nv * 2),
      I = new Uint32Array(ni),
      A = Object.fromEntries(LIGHT_ATTRS.map(k => [k, new Uint8Array(nv * 4)]));
    let o = 0,
      oi = 0;
    for (const { b, rec, M } of parts) {
      nm.getNormalMatrix(M);
      const c = b.pos.length / 3;
      for (let i = 0; i < c; i++) {
        v.set(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]).applyMatrix4(M);
        P.set([v.x, v.y, v.z], (o + i) * 3);
        v.set(b.nor[i * 3], b.nor[i * 3 + 1], b.nor[i * 3 + 2])
          .applyMatrix3(nm)
          .normalize();
        N.set([v.x, v.y, v.z], (o + i) * 3);
        U[(o + i) * 2] = b.uv[i * 2];
        U[(o + i) * 2 + 1] = b.uv[i * 2 + 1];
        const f = bright * Math.sqrt(0.62 + 0.38 * (v.y * 0.5 + 0.5)); // сверху вещь светлее, снизу — в тени своей поверхности
        LIGHT_ATTRS.forEach((name, j) => {
          for (let ch = 0; ch < 4; ch++) {
            const x = rec[j * 4 + ch];
            A[name][(o + i) * 4 + ch] = IDS.has(name) || (name === 'aLight' && ch === 1) ? x : Math.min(255, x * f);
          }
        });
      }
      for (let i = 0; i < b.idx.length; i++) I[oi + i] = b.idx[i] + o;
      o += c;
      oi += b.idx.length;
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.BufferAttribute(P, 3));
    q.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    q.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    q.setIndex(new THREE.BufferAttribute(I, 1));
    for (const k of LIGHT_ATTRS) q.setAttribute(k, new THREE.BufferAttribute(A[k], 4, !IDS.has(k)));
    q.computeBoundingSphere();
    const m = new THREE.Mesh(q, this.material(mat, env, out, null, suffix));
    m.receiveShadow = true;
    return m;
  }
  /**
   * Вещи хранителей: list — { id, zone, kind, opt, M (Matrix4 места), fixture? }. Вещи одной зоны сливаются по материалу;
   * взятая (take) рисуется отдельно и двигается; вещь под курсором подсвечивается (hover). Видимость — по зоне, как вещи дворца.
   */
  setBelongings(list) {
    this.belong = this.belong || { group: new THREE.Group(), geo: new Map(), items: new Map(), zones: new Map() };
    const B = this.belong;
    if (!B.group.parent) this.scene.add(B.group);
    const prev = new Map(B.items);
    B.items.clear();
    for (const it of list) {
      const key = it.kind + JSON.stringify(it.opt || {});
      if (!B.geo.has(key)) B.geo.set(key, belongingMesh(it.kind, it.opt || {}));
      const M =
        it.M ||
        new THREE.Matrix4().compose(
          new THREE.Vector3(...it.pos),
          new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), it.yaw || 0),
          new THREE.Vector3(1, 1, 1)
        );
      // висящую вещь освещает то, что перед ней, а не полки над штангой: свет берём с вертикальных граней в 30 см
      // перед лицевой стороной (иначе пальто на штанге гардеробной выходили почти чёрными, а в окне осмотра — цветными)
      const f = new THREE.Vector3(-M.elements[0], 0, -M.elements[2]).normalize(), // лицо висящей вещи — её −x
        rec = it.hangs
          ? this.lightNear(
              'belong|' + it.id,
              [M.elements[12] + f.x * 0.3, M.elements[13] - 0.5, M.elements[14] + f.z * 0.3],
              it.zone,
              [f.x, f.z]
            )
          : this.lightFor(
              'belong|' + it.id,
              [M.elements[12], M.elements[13] + 0.05, M.elements[14]],
              it.zone,
              this.toRoom([M.elements[12], 0, M.elements[14]], it.zone)
            );
      B.items.set(it.id, {
        ...it,
        M,
        batches: B.geo.get(key),
        rec,
        hidden: prev.get(it.id) ? prev.get(it.id).hidden : !!it.hidden,
      });
    }
    for (const z of new Set(list.map(i => i.zone))) this.rebuildBelongZone(z);
  }
  rebuildBelongZone(zone) {
    const B = this.belong;
    for (const m of B.zones.get(zone) || []) {
      B.group.remove(m);
      m.geometry.dispose();
    }
    const byMat = new Map(),
      out = !zoneById[zone] || zoneById[zone].floor === null;
    for (const it of B.items.values()) {
      if (it.zone !== zone || it.id === B.taken || it.hidden) continue;
      for (const b of it.batches) {
        if (!byMat.has(b.mat)) byMat.set(b.mat, []);
        byMat.get(b.mat).push({ b, rec: it.rec, M: it.M });
      }
    }
    const ms = [];
    // отражения — из куба своей комнаты (как у запечённых вещей рядом); общий «palace» отражал бы фойе или небо
    const env = out ? 'palaceOut' : indoor(zone) ? zone : 'palace';
    for (const [mat, parts] of byMat) {
      const m = this.mergeLit(parts, mat, env, out),
        E = this.envs.get(env);
      if (E) {
        m.material.envMap = E.pm.texture;
        m.material.userData.own.uCube.value = E.rt.texture;
      } else if (this.first && !m.material.envMap) m.material.envMap = this.first.texture;
      m.userData.zone = zone;
      m.name = 'belong';
      B.group.add(m);
      ms.push(m);
    }
    B.zones.set(zone, ms);
  }
  /** Показать или спрятать вещь (вещи, которые открываются по ходу истории). */
  belongHidden(id, hidden) {
    const it = this.belong && this.belong.items.get(id);
    if (!it || !!it.hidden === !!hidden) return;
    it.hidden = hidden;
    this.rebuildBelongZone(it.zone);
  }
  /** Отдельная сетка вещи — для взятой и для окна осмотра. */
  belongGroup(id, bright = 1, studio = false) {
    const it = this.belong.items.get(id),
      g = new THREE.Group(),
      out = !zoneById[it.zone] || zoneById[it.zone].floor === null,
      I = new THREE.Matrix4();
    const byMat = new Map();
    for (const b of it.batches) {
      if (!byMat.has(b.mat)) byMat.set(b.mat, []);
      byMat.get(b.mat).push({ b, rec: studio ? this.studioRec(it.rec) : it.rec, M: I });
    }
    for (const [mat, parts] of byMat) g.add(this.mergeLit(parts, mat, out ? 'palaceOut' : 'palace', out, '', bright));
    return g;
  }
  /** Свет для окна осмотра. */
  studioRec(rec) {
    // ровный «студийный» свет, одинаковый днём и ночью: без солнца и ламп места, рассеянный — постоянный
    const r = Uint8Array.from(rec);
    for (const k of ['aSun', 'aLamp', 'aLamp2']) {
      const j = LIGHT_ATTRS.indexOf(k);
      for (let c = 0; c < 4; c++) r[j * 4 + c] = 0;
    }
    r[LIGHT_ATTRS.indexOf('aLight') * 4] = 85;
    return r;
  }
  /** Взять вещь: снять с места и вести её матрицей M (или вернуть, id = null). */
  belongTake(id) {
    const B = this.belong,
      was = B.taken;
    if (B.takenGroup) {
      this.scene.remove(B.takenGroup);
      B.takenGroup.traverse(q => q.isMesh && q.geometry.dispose());
      B.takenGroup = null;
    }
    B.taken = id;
    if (was && was !== id) this.rebuildBelongZone(B.items.get(was).zone);
    if (!id) return null;
    const it = B.items.get(id);
    this.rebuildBelongZone(it.zone);
    const g = (B.takenGroup = this.belongGroup(id));
    g.matrixAutoUpdate = false;
    g.matrix.copy(it.M);
    this.scene.add(g);
    this.renderer.shadowMap.needsUpdate = true;
    return g;
  }
  /** Подсветка вещи под курсором: полупрозрачная тёплая оболочка поверх. */
  belongHover(id) {
    const B = this.belong;
    if (!B || B.hoverId === id) return;
    if (B.hoverGroup) {
      this.scene.remove(B.hoverGroup);
      B.hoverGroup.traverse(q => q.isMesh && q.geometry.dispose());
      B.hoverGroup = null;
    }
    B.hoverId = id;
    if (!id || id === B.taken) return;
    const it = B.items.get(id),
      g = new THREE.Group();
    this.glowMat =
      this.glowMat ||
      new THREE.MeshBasicMaterial({
        color: 0xfff1cf,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
    for (const b of it.batches) {
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.BufferAttribute(b.pos, 3));
      q.setIndex(new THREE.BufferAttribute(b.idx, 1));
      g.add(new THREE.Mesh(q, this.glowMat));
    }
    g.matrixAutoUpdate = false;
    g.matrix.copy(it.M);
    g.renderOrder = 4;
    B.hoverGroup = g;
    this.scene.add(g);
  }
  /** Окно осмотра: вещь крутится на тёмном фоне со светом своей комнаты; null — закрыть. */
  belongInspect(id) {
    if (this.inspect) {
      this.inspect.group.traverse(q => q.isMesh && q.geometry.dispose());
      for (const [m, k] of this.inspect.env) m.envMap = k;
      this.inspect = null;
    }
    if (!id) {
      this.rigDirty = true;
      return;
    }
    const g = this.belongGroup(id, 1.3, true),
      box = new THREE.Box3().setFromObject(g),
      c = box.getCenter(new THREE.Vector3()),
      r = box.getSize(new THREE.Vector3()).length() / 2 || 0.3;
    g.children.forEach(m => m.position.sub(c));
    const scene = new THREE.Scene(),
      pivot = new THREE.Group();
    pivot.add(g);
    scene.add(pivot);
    scene.background = new THREE.Color(0x231c16);
    // студийный свет: тёплый ключевой сверху слева, холодный заполняющий справа, контровой сзади — объём читается в любой час
    for (const [col, k, x, y, z] of [
      [0xfff0dc, 1.7, -1.3, 2.1, 2.2], [0xc9d6ff, 0.5, 2.2, 0.4, 1.2], [0xfff6ea, 0.9, 0.6, 1.6, -2.6],
    ]) {
      const l = new THREE.DirectionalLight(col, k);
      l.position.set(x, y, z);
      scene.add(l);
    }
    const cam = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.01, 50);
    // в окне осмотра комнаты вокруг нет: отражается ровный серый куб, а не фойе или небо (материалы общие, дом в это время не рисуется)
    const env = new Map();
    g.traverse(q => {
      if (q.isMesh && !env.has(q.material)) {
        env.set(q.material, q.material.envMap);
        if (this.first) q.material.envMap = this.first.texture;
      }
    });
    const sz = box.getSize(new THREE.Vector3()),
      flat = sz.y < 0.35 * Math.max(sz.x, sz.z);
    // плоское (письма, линейка, телефон) — сверху, остальное — чуть сверху и вполоборота
    this.inspect = { scene, pivot, cam, group: g, r, yaw: flat ? 0.25 : 0.45, pitch: flat ? 0.8 : 0.16, zoom: 1, env };
    this.inspectView(0, 0, 1);
  }
  /** Повернуть и приблизить вещь в окне осмотра. */
  inspectView(dyaw, dpitch, zoom) {
    const I = this.inspect;
    if (!I) return;
    I.yaw += dyaw;
    I.pitch = Math.max(-1.2, Math.min(1.2, I.pitch + dpitch));
    I.zoom = Math.max(0.45, Math.min(1.8, zoom == null ? I.zoom : zoom));
    I.pivot.rotation.set(I.pitch, I.yaw, 0, 'XYZ');
    const t = Math.tan((I.cam.fov * Math.PI) / 360),
      aspect = innerWidth / innerHeight,
      wide = innerWidth > 760;
    // на широком экране справа карточка (до 420 px): вещь — посередине оставшейся левой части, на узком — над нижней карточкой
    const free = wide ? Math.max(0.35, (innerWidth - Math.min(420, innerWidth - 28) - 36) / innerWidth) : 1,
      nx = wide ? free - 1 : 0,
      ny = wide ? 0 : 0.42;
    const d = (I.r / t) * 1.15 * I.zoom * Math.max(1, 1 / (free * aspect)) * (wide ? 1 : 1.05),
      sx = -nx * d * t * aspect,
      sy = -ny * d * t;
    I.cam.aspect = aspect;
    I.cam.position.set(sx, sy, d);
    I.cam.lookAt(sx, sy, 0);
    I.cam.updateProjectionMatrix();
  }
  /** Пол подвала вырос на n рядов (дворцы, вспомненные целиком). marks — подписи черт посетителя по рядам.
   * Свет рядов — с последнего запечённого: пол, северная и южная стены, свод; дальше от фонаря — темнее. */
  setCellarRows(n, marks = []) {
    if (this.grown) {
      this.scene.remove(this.grown);
      this.grown.traverse(q => {
        if (q.isMesh) q.geometry.dispose();
      });
      this.grown = null;
    }
    if (n <= 0) return;
    const g = (this.grown = new THREE.Group()),
      fy = FLOORS[3].y,
      x0 = 4.0,
      at = (y, z) => [x0 + 0.35, fy + y, z];
    const ref = { up: at(0, -2.2), down: at(2.9, -2.0), north: at(1.2, -1.02), south: at(1.2, -6.93) },
      L = {
        up: this.lightNear('cellar|up', ref.up, 'cellar', [0, 1, 0]),
        down: this.lightNear('cellar|down', ref.down, 'cellar', [0, -1, 0]),
        north: this.lightNear('cellar|n', ref.north, 'cellar', [0, 0, -1]),
        south: this.lightNear('cellar|s', ref.south, 'cellar', [0, 0, 1]),
      };
    // свет фонаря у стула: запечённая запись — у прежнего края, дальше спадает как от точечного источника
    const lamp = [4.85, fy + 0.3, -2.45],
      dist = p => Math.hypot(p[0] - lamp[0], p[1] - lamp[1], p[2] - lamp[2]),
      fall = (p, r) => Math.min(1, ((dist(r) + 2) / (dist(p) + 2)) ** 2);
    for (const b of cellarRows(n)) {
      const q = new THREE.BufferGeometry(),
        N = b.nor,
        P = b.pos,
        c = P.length / 3;
      q.setAttribute('position', new THREE.BufferAttribute(b.pos, 3));
      q.setAttribute('normal', new THREE.BufferAttribute(b.nor, 3));
      q.setAttribute('uv', new THREE.BufferAttribute(b.uv, 2));
      q.setIndex(new THREE.BufferAttribute(b.idx, 1));
      const A = Object.fromEntries(LIGHT_ATTRS.map(k => [k, new Uint8Array(c * 4)]));
      for (let i = 0; i < c; i++) {
        const ny = N[i * 3 + 1],
          nz = N[i * 3 + 2],
          side = ny > 0.5 ? 'up' : ny < -0.5 ? 'down' : nz < -0.5 ? 'north' : nz > 0.5 ? 'south' : 'up',
          rec = L[side],
          k =
            Math.sqrt(fall([P[i * 3], P[i * 3 + 1] + fy, P[i * 3 + 2]], ref[side])) *
            (side !== 'up' || ny > 0.5 ? 1 : 0.55);
        LIGHT_ATTRS.forEach((a, j) => {
          for (let ch = 0; ch < 4; ch++) {
            const v = rec[j * 4 + ch];
            A[a][i * 4 + ch] = IDS.has(a) || (a === 'aLight' && ch === 1) ? v : Math.min(255, v * k);
          }
        });
      }
      for (const k of LIGHT_ATTRS) q.setAttribute(k, new THREE.BufferAttribute(A[k], 4, !IDS.has(k)));
      const m = new THREE.Mesh(q, this.material(b.mat, 'cellar', false));
      m.position.y = fy;
      m.receiveShadow = true;
      g.add(m);
    }
    for (let k = 0; k < n; k++) {
      VISITOR_MARKS[k] = marks[k] || '';
      const t = this.textures('chalkV' + k);
      if (t.map && t.map.image && t.map.image.getContext) {
        visitorChalk(t.map.image, k);
        t.map.needsUpdate = true;
      }
      const r = rowMark(k),
        w = 0.42,
        q = new THREE.PlaneGeometry(r.z1 - r.z0, w);
      q.rotateX(-Math.PI / 2);
      q.rotateY(Math.PI / 2);
      shadeLight(q, L.up, () => Math.sqrt(fall([r.x, r.y, (r.z0 + r.z1) / 2], ref.up)));
      const m = new THREE.Mesh(q, this.material('chalkV' + k, 'cellar', false));
      m.position.set(r.x, r.y, (r.z0 + r.z1) / 2);
      m.name = 'mark';
      g.add(m);
    }
    this.scene.add(g);
    this.renderer.shadowMap.needsUpdate = true;
  }
  /** Видна ли зона из нынешней (для вещей дворца). */
  sees(zone) {
    return !this.seen || this.seen.has(zone + '|items') || this.seen.has(zone + '|shell');
  }
  /** Пол под точкой: для ладони у настенной вещи. */
  floorUnder(a, zone) {
    const z = zoneById[zone];
    return z && z.floor !== null ? FLOORS[z.floor].y : 0;
  }
  /** Глаз привыкает к свету: снаружи и внутри разная экспозиция; snap — без привыкания. */
  adapt(pose, zone, dt, snap) {
    const m = this.air,
      k = pose.mode === 'plan' ? 'plan' : pose.mode === 'visit' && zone && indoor(zone) ? 'in' : 'out',
      e = this.G.uExposure;
    this.G.uOutK.value = k === 'plan' ? m.planOut : 1;
    // из комнаты вид наружу (и небо, и сад) приглушён, сильнее при снеге — см. weatherAir
    this.G.uWinK.value = k === 'in' ? m.window || 1 : 1;
    const goal = m[k] * (k === 'in' ? this.gain(zone) : 1);
    if (Math.abs(e.value / goal - 1) < 0.004) {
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
    const set = (this.seen = key ? new Set(this.pvs[key]) : null);
    for (const m of this.scene.children)
      if (m.isMesh && m.userData.layer)
        m.visible =
          !m.userData.hidden &&
          (!set || set.has(m.userData.zone + '|' + m.userData.layer) || m.userData.layer === 'ice');
    this.keys.visible = !set || set.has('living|items');
    this.games.board.visible = this.games.sheet.visible = !set || set.has('study|items');
  }
  setView(pose) {
    const S = this.sections,
      plan = pose.mode === 'plan',
      cut = plan ? SECTIONS[pose.floor] : null,
      floor = plan ? pose.floor : -1;
    this.camera = pose.mode === 'plan' ? this.top : this.cam;
    S.visible = plan;
    if (plan)
      S.children.forEach(g => {
        g.visible = g.userData.floor === floor;
      });
    this.sky.visible = !plan;
    this.flames.visible = (!plan || !!cut) && !this.fireOff;
    const N = this.G.uCutN.value;
    if (cut) {
      N.set(cut.axis === 'x' ? -cut.look : 0, 0, cut.axis === 'z' ? -cut.look : 0);
      this.G.uCut.value = -cut.look * cut.at;
    } else {
      N.set(0, 1, 0);
      this.G.uCut.value = plan ? FLOORS[floor].y + 1.3 : 1e9;
    }
    if (plan) {
      const a = this.w / this.h,
        h = Math.max(pose.size, (pose.size * (cut ? 2.15 : 1.22)) / a) / 2,
        t = this.top;
      t.left = -h * a;
      t.right = h * a;
      t.top = h;
      t.bottom = -h;
      if (cut) {
        const c = cut.center,
          y = c[1] - pose.z;
        if (cut.axis === 'x') {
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
      if (c.fov !== portrait || c.near !== (pose.mode === 'orbit' ? 1 : 0.08)) {
        c.fov = portrait;
        c.near = pose.mode === 'orbit' ? 1 : 0.08;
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
    const v = V3(p).project(this.camera),
      d = V3(p).applyMatrix4(this.camera.matrixWorldInverse).z;
    return {
      x: ((v.x + 1) / 2) * this.w,
      y: ((1 - v.y) / 2) * this.h,
      front: d < -0.05 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1,
      dist: -d,
    };
  }
  /** Нужен ли постоянный рендер: видны вода, огонь или движется дверь. */
  live(pose, zone) {
    if (pose.mode === 'plan') return !!SECTIONS[pose.floor] || this.lampBusy;
    if (
      this.lampBusy ||
      Object.values(this.drafts || {}).some(d => d.value > 0) ||
      this.precip.rain.visible ||
      this.precip.snow.visible ||
      (this.wx && (this.wx.storm > 0.3 || this.wx.wind > 0.3))
    )
      return true;
    if (
      this.doors !== this.doorGoal ||
      (this.palaceOn && this.palace.children.length) ||
      [...this.taps.values()].some(t => t.on)
    )
      return true;
    for (const p of this.parts.values())
      if (p.spin || p.swing || (p.goal !== p.angle && (p.def.kind === 'door' || p.def.kind === 'slide'))) return true;
    if (this.games.anim.length || this.games.flip || (this.playing && zone === 'attic')) return true;
    if (pose.mode === 'orbit') return Math.cos(pose.yaw) > -0.2;
    return (
      zone === 'court' ||
      zone === 'portico' ||
      zone === 'living' ||
      zone === 'bath' ||
      zone === 'garden' ||
      zone === 'terrace' ||
      zone === 'side' ||
      zone === 'balcony-front' ||
      (zone === 'foyer' && pose.pos[0] < 0)
    );
  }
  render(time, dt) {
    this.moveParts(dt);
    this.games.step(dt);
    this.G.uTime.value = time;
    if (this.doors !== this.doorGoal) {
      const d = Math.sign(this.doorGoal - this.doors) * dt * 0.9;
      this.doors = Math.abs(this.doorGoal - this.doors) <= Math.abs(d) ? this.doorGoal : this.doors + d;
      const a = this.doors * this.doors * (3 - 2 * this.doors) * 1.62;
      this.leaves[0].rotation.y = a;
      this.leaves[1].rotation.y = -a;
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.stepLamps(dt, time);
    this.stepStorm(dt, time);
    this.precip.step(time, this.camera.position);
    const k = this.fire.userData.k;
    this.fire.intensity =
      k * (1.5 + 0.18 * Math.sin(time * 9.1) + 0.14 * Math.sin(time * 14.7 + 1) + 0.1 * Math.sin(time * 5.3));
    if (this.note) this.note.visible = this.sees('kitchen');
    if (this.belong) for (const m of this.belong.group.children) m.visible = this.sees(m.userData.zone);
    if (this.inspect) {
      // окно осмотра освещено одинаково в любой час: на один кадр — дневное небо и обычная выдержка, потом всё как было
      const G = this.G,
        keep = [G.uSky.value.clone(), G.uExposure.value, G.uTone.value, G.uFogDensity.value, G.uBounceC.value.clone()];
      G.uSky.value.set(1.2, 1.17, 1.12);
      G.uExposure.value = 1;
      G.uTone.value = 1;
      G.uFogDensity.value = 0;
      G.uBounceC.value.set(1, 1, 1);
      this.renderer.render(this.inspect.scene, this.inspect.cam);
      G.uSky.value.copy(keep[0]);
      G.uExposure.value = keep[1];
      G.uTone.value = keep[2];
      G.uFogDensity.value = keep[3];
      G.uBounceC.value.copy(keep[4]);
      return;
    }
    this.renderer.render(this.scene, this.camera);
  }
  /** Гроза: редкие вспышки, небо и комнаты на миг светлеют; onThunder(задержка) — для звука. */
  stepStorm(dt, time) {
    const w = this.wx,
      S = this.skyU;
    if (!w || w.storm < 0.3) {
      if (this.flash) {
        this.flash = 0;
        S.uFlash.value = 0;
        this.G.uSky.value.set(...this.skyBase);
      }
      return;
    }
    if (!this.flash && Math.random() < dt * 0.09 * w.storm) {
      this.flash = 1;
      this.flashT = time;
      if (this.onThunder) this.onThunder(0.8 + Math.random() * 3);
    }
    if (this.flash) {
      const a = time - this.flashT,
        k = a < 0.08 ? 1 : a < 0.16 ? 0.3 : a < 0.24 ? 0.9 : Math.max(0, 1 - (a - 0.24) / 0.25);
      S.uFlash.value = k * 0.9;
      this.G.uSky.value.set(...this.skyBase.map(v => v * (1 + 7 * k)));
      if (a > 0.5) {
        this.flash = 0;
        S.uFlash.value = 0;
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
      dpr: this.dpr,
    };
  }
}

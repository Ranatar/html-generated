// Витрина: изделие и отдельный камень в объёме (план §5). Сцена — на Three.js r128 (лежит в проекте,
// src/vendor): камера и вращение, металл оправ, пластина поля, футляр, тени, освещение.
// Камни — особый материал: каждый камень рисуется своим ограничивающим кубом, а фрагментный шейдер
// трассирует луч в огранке-многограннике (таблицы плоскостей из cuts.js). Внутри камня луч
// преломляется и отражается до шести раз (с полным внутренним отражением), показатель преломления
// свой для R, G и B — отсюда дисперсия; поглощение по Бугеру, у плеохроичных видов — по углу к оси;
// цвет александрита зависит от спектра света. Глубину шейдер пишет сам — камень честно
// перекрывается металлом и перекрывает его.

import { LEX } from '../../data/lexicon.js';
import { layout, hangPoints, PLATE_M } from '../../core/layout.js';
import { hangGeometry } from '../svg/piece.js';
import { planeTable, CUT_KIND, BELOW } from './cuts.js';
import { palette } from '../svg/stone.js';
import { ENAMELS } from '../../data/grammar.js';

const MAXI = 64;
const T3 = () => globalThis.KamenaThree;

// ---------- шейдеры ----------

const ENV_GLSL = `
uniform vec3 uLight;          // спектр источника (день / лампа / свеча)
uniform float uBox;           // яркость софтбоксов: 1 — для отражений, меньше — для фона
vec3 env(vec3 d){
  // «фотостудия»: тёмный купол, три софтбокса и мягкий пол (ось z — вверх)
  vec3 c = mix(vec3(0.10,0.105,0.12), vec3(0.42,0.43,0.46), smoothstep(-0.3,0.9,d.z));
  vec3 L1 = normalize(vec3(-0.5,0.4,0.8)), L2 = normalize(vec3(0.7,-0.2,0.6)), L3 = normalize(vec3(0.1,0.9,0.3));
  c += uBox * vec3(3.2) * smoothstep(0.965,0.985,dot(d,L1));
  c += uBox * vec3(1.8) * smoothstep(0.97,0.99,dot(d,L2));
  c += uBox * vec3(1.1) * smoothstep(0.93,0.97,dot(d,L3));
  c += uBox * vec3(0.5) * smoothstep(0.995,0.999,abs(d.x)) * step(0.,d.z);
  return c * uLight;
}`;

const ENV_VS = `varying vec3 vDir;
void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;
const ENV_FS = `varying vec3 vDir;
${ENV_GLSL}
void main(){ gl_FragColor = vec4(env(normalize(vDir)), 1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`;

const GEM_VS = `varying vec3 vLocal;
void main(){ vLocal = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;

function gemFS(nPlanes) { return `varying vec3 vLocal;
uniform mat4 modelMatrix;
uniform mat4 projectionMatrix;
uniform mat4 uInv;
uniform float uTime;
uniform vec4 uKind;   // тип огранки, -, -, фаза
uniform vec4 uAbsA;   // поглощение (ось a) rgb, непрозрачность
uniform vec4 uAbsB;   // поглощение (ось c) rgb, эффект
uniform vec4 uOpt;    // n, дисперсия, блеск, -
uniform vec3 uBase;   // цвет поверхности
uniform vec4 uPlanes[${nPlanes}];
uniform int uStart[8]; uniform int uCount[8];
${ENV_GLSL}
const float INF = 1e9;

bool hitPoly(int kind, vec3 o, vec3 d, out float tn, out vec3 nn){
  float tin = -INF, tout = INF; vec3 nin = vec3(0.);
  int s = uStart[kind], c = uCount[kind];
  for (int k=0; k<64; k++){
    if (k>=c) break;
    vec4 P = uPlanes[s+k];
    float dn = dot(P.xyz,d), on = dot(P.xyz,o);
    if (abs(dn) < 1e-6){ if (on > P.w) return false; continue; }
    float t = (P.w - on)/dn;
    if (dn < 0.){ if (t > tin){ tin = t; nin = P.xyz; } } else { tout = min(tout, t); }
  }
  if (tin > tout || tout < 0.) return false;
  tn = tin; nn = nin; return tin > 1e-4;
}
float exitPoly(int kind, vec3 o, vec3 d, out vec3 nn){
  float tout = INF; int s = uStart[kind], c = uCount[kind];
  for (int k=0; k<64; k++){
    if (k>=c) break;
    vec4 P = uPlanes[s+k];
    float dn = dot(P.xyz,d);
    if (dn > 1e-6){ float t = (P.w - dot(P.xyz,o))/dn; if (t < tout){ tout = t; nn = P.xyz; } }
  }
  return tout;
}
bool hitCab(vec3 o, vec3 d, float h, out float tn, out vec3 nn){
  float R = (1.+h*h)/(2.*h); vec3 C = vec3(0.,0.,h-R);
  vec3 oc = o - C; float b = dot(oc,d), cc = dot(oc,oc) - R*R, D = b*b - cc;
  if (D < 0.) return false;
  float sq = sqrt(D), t1 = -b - sq;
  if (t1 > 1e-4){ vec3 p = o + d*t1; if (p.z >= 0.){ tn = t1; nn = normalize(p - C); return true; } }
  if (abs(d.z) > 1e-6){ float tb = -o.z/d.z; vec3 p = o + d*tb; if (tb > 1e-4 && dot(p.xy,p.xy) <= 1. && d.z > 0.){ tn = tb; nn = vec3(0.,0.,-1.); return true; } }
  return false;
}
bool hitSphere(vec3 o, vec3 d, vec3 C, float R, out float tn, out vec3 nn){
  vec3 oc = o - C; float b = dot(oc,d), cc = dot(oc,oc)-R*R, D = b*b-cc;
  if (D < 0.) return false; float t = -b - sqrt(D); if (t < 1e-4) return false;
  tn = t; nn = normalize(o + d*t - C); return true;
}
float fresnel(float c, float n){ float r0 = (1.-n)/(1.+n); r0*=r0; return r0 + (1.-r0)*pow(1.-c,5.); }

vec3 shadeSurface(vec3 n, vec3 rd, vec3 base, float lus){
  vec3 L = normalize(vec3(-0.5,0.4,0.8));
  float dif = max(dot(n,L),0.)*0.75 + 0.25;
  float f = fresnel(max(dot(-rd,n),0.), 1.55);
  float sp = lus > 4.5 ? 0.7 : (lus > 3.5 ? 0.35 : (lus > 1.5 ? 0.12 : 0.25));
  return base * dif * uLight + env(reflect(rd,n)) * (f + sp*0.3);
}

// свет, вышедший из камня наружу, для одного канала (ch); F — поворот камня в мир
float inner(vec3 lo, vec3 ld, float n, int kind, int ch, mat3 F){
  float through = 1.; float acc = 0.;
  vec3 o = lo, d = ld;
  for (int b=0; b<6; b++){
    vec3 nn = vec3(0.,0.,1.); float t;
    if (kind >= 8){
      float h = kind == 10 ? 0.22 : (kind == 9 ? 1. : 0.55);
      float R = kind == 9 ? 1. : (1.+h*h)/(2.*h); vec3 C = kind == 9 ? vec3(0.) : vec3(0.,0.,h-R);
      vec3 oc = o - C; float bb = dot(oc,d), cc = dot(oc,oc)-R*R; t = -bb + sqrt(max(bb*bb-cc,0.)); nn = normalize(o + d*t - C);
      if (kind != 9 && (o + d*t).z < 0. && abs(d.z) > 1e-5){ t = -o.z/d.z; nn = vec3(0.,0.,-1.); }
    } else t = exitPoly(kind, o, d, nn);
    float ca = abs(d.z);
    vec3 ab = mix(uAbsA.rgb, uAbsB.rgb, ca*ca);
    float a = ch == 0 ? ab.r : (ch == 1 ? ab.g : ab.b);
    through *= exp(-a * t * 1.1);
    o = o + d*t;
    vec3 r = refract(d, -nn, n);
    if (dot(r,r) < 1e-6){ d = reflect(d, -nn); continue; }
    float fr = fresnel(abs(dot(d,nn)), n);
    vec3 e = env(normalize(F * r));
    acc += through * (1.-fr) * (ch == 0 ? e.r : (ch == 1 ? e.g : e.b));
    through *= fr;
    d = reflect(d, -nn);
  }
  return acc;
}

vec3 playColor(vec3 lp, vec3 rd){
  vec3 q = lp*4.;
  float a = sin(q.x*1.7 + sin(q.y*2.3 + uTime*0.4)) + sin(q.y*1.9 + sin(q.z*2.1)) + sin(q.z*2.5 + dot(rd, vec3(3.,2.,1.)));
  float hue = fract(a*0.21 + dot(rd, vec3(0.6,0.4,0.2)));
  vec3 c = clamp(abs(mod(hue*6.+vec3(0.,4.,2.),6.)-3.)-1., 0., 1.);
  return c * smoothstep(0.6, 1.4, abs(a));
}

void main(){
  int kind = int(uKind.x + 0.5);
  vec3 ro = (uInv * vec4(cameraPosition, 1.)).xyz;
  vec3 ld = normalize(vLocal - ro);
  float t; vec3 n; bool ok;
  if (kind == 8) ok = hitCab(ro, ld, 0.55, t, n);
  else if (kind == 9) ok = hitSphere(ro, ld, vec3(0.), 1., t, n);
  else if (kind == 10) ok = hitCab(ro, ld, 0.22, t, n);
  else ok = hitPoly(kind, ro, ld, t, n);
  if (!ok) discard;
  vec3 lp = ro + ld*t;
  mat3 M = mat3(modelMatrix);
  mat3 F = mat3(normalize(M[0]), normalize(M[1]), normalize(M[2]));
  vec3 rd = normalize(F * ld), nw = normalize(F * n);
  float c = max(dot(-rd,nw),0.);
  vec3 surf = shadeSurface(nw, rd, uBase, uOpt.z);
  vec3 col;
  if (uAbsA.a > 0.5) col = surf;
  else {
    float fr = fresnel(c, uOpt.x);
    vec3 refl = env(reflect(rd,nw)) * fr;
    vec3 tr;
    for (int ch=0; ch<3; ch++){
      float nch = uOpt.x + uOpt.y * (float(ch) - 1.) * 1.6;
      vec3 d = refract(ld, n, 1./nch);
      float v = inner(lp + d*1e-4, d, nch, kind, ch, F);
      if (ch==0) tr.r = v; else if (ch==1) tr.g = v; else tr.b = v;
    }
    col = refl + tr * (1.-fr);
    col = mix(col, surf, uAbsA.a * 1.6);
  }
  int ef = int(uAbsB.a + 0.5);
  if (ef == 1) col += playColor(lp, rd) * 0.65;
  if (ef == 2) col += vec3(0.5,0.65,1.) * pow(max(dot(reflect(rd,nw), vec3(0.,0.,1.)),0.),6.) * 0.9;
  if (ef == 3) col += vec3(0.15,0.55,0.9) * smoothstep(0.75,0.95, dot(reflect(rd,nw), normalize(vec3(0.3,-0.2,0.9))));
  if (ef == 4) col += vec3(1.,0.75,0.45) * step(0.985, fract(sin(dot(floor(lp*40.), vec3(12.9898,78.233,37.719)))*43758.5453)) * 1.5;
  if (ef == 5) col += vec3(1.,0.85,0.95) * pow(1.-c, 3.) * 0.35;
  vec4 clip = projectionMatrix * viewMatrix * modelMatrix * vec4(lp, 1.);
  gl_FragDepth = clamp(clip.z / clip.w * 0.5 + 0.5, 0., 1.);
  gl_FragColor = vec4(col, 1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`; }

// ---------- данные сцены (без Three.js: проверяемо в node) ----------

const LIGHTS = { day: [1, 1, 1], lamp: [1.1, 0.56, 0.3], candle: [1.15, 0.42, 0.17] };
const LUSTER = { adamantine: 5, metallic: 5, vitreous: 4, pearly: 3, silky: 3, waxy: 2, resinous: 2 };
const EFFECT = { play: 1, adularescence: 2, labradorescence: 3, aventurescence: 4 };
const METALC = { Au: '#d9a93a', Ag: '#c8ccd2', Pt: '#b8bcc0', Cu: '#c98a5a', Ni: '#3a3a40', El: '#d6c27a' };
const GROUNDC = { gold: '#c79a38', black: '#0d0d10', nacre: '#e6e1da', crystal: '#9fb3c2', wood: '#5c3a1f', bone: '#e0d6bc', mirror: '#b5bcc4' };

function hexRGB(h) { const v = parseInt(h.slice(1), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; }
function absorbOf(hex, k = 0.75) { return hexRGB(hex).map(c => -Math.log(Math.max(0.03, Math.min(0.99, c * 1.05 + 0.02))) * k); }

function rawKind(code) {
  if (['DIA', 'SPL'].includes(code)) return CUT_KIND.raw_octa;
  if (['PYT', 'FLU'].includes(code)) return CUT_KIND.raw_cube;
  if (['ALM', 'PYR', 'TSA', 'SPE', 'DEM'].includes(code)) return CUT_KIND.raw_dodeca;
  return CUT_KIND.raw_hex;
}

// Один камень: оптика и положение (в единицах сцены, ось z вверх).
function gemOf(st, x, y, r, opts, lift = 0) {
  const e = LEX[st.mat] || {};
  const kind = st.cut === 'raw' ? rawKind(st.mat) : CUT_KIND[st.cut];
  const z = r * (BELOW[kind] != null ? BELOW[kind] : 0.4) + r * 0.08 + lift;
  const pal = palette(st, { light: 'day' });
  let absA = absorbOf(pal.base, 1.3), absB = absA;
  if (e.pleo) {
    const ax = Object.keys(e.pleo);
    const col = (k) => (e.pleo[k] && e.pleo[k].color) || pal.base;
    const chosen = st.orient.axis || 'a';
    absA = absorbOf(col(chosen), 1.3);
    absB = absorbOf(col(ax.find(a => a !== chosen) || chosen), 1.3);
  }
  // Смена цвета александрита спектральная (полоса поглощения в жёлто-зелёном), в трёх каналах RGB её
  // не воспроизвести — кривая поглощения подобрана под источник: днём зелёный, при лампе и свече красный.
  if (e.effect === 'alexandrite') { absA = (opts.light === 'lamp' || opts.light === 'candle') ? [0.22, 1.05, 1.25] : [0.75, 0.32, 0.75]; absB = absA; }
  let effect = EFFECT[e.effect] || 0;
  if (e.luster === 'pearly') effect = 5;
  return {
    id: st.id, x, y, z, r, kind, setting: st.setting,
    flip: st.orient.flip === '↓', axisAngle: st.orient.axis === 'b' ? Math.PI / 2 : st.orient.axis === 'c' ? Math.PI / 4 : 0,
    tremble: !!st.orient.tremble,
    absA: [...absA, e.optic === 'opaque' ? 1 : e.optic === 'translucent' ? 0.35 : 0],
    absB: [...absB, effect],
    opt: [e.ri ? (e.ri[0] + e.ri[1]) / 2 : 1.55, (e.dispersion || 0.01) * 0.6, LUSTER[e.luster] || 4, 0],
    base: hexRGB(pal.base),
  };
}

// Высота верха огранки над рундистом (в радиусах) на расстоянии rho от оси — для гнёзд.
function surfaceHeight(kind, rho) {
  const dome = (h) => { const R = (1 + h * h) / (2 * h); return Math.sqrt(Math.max(0, R * R - rho * rho)) - (R - h); };
  if (kind === 8) return dome(0.55);
  if (kind === 10) return dome(0.22);
  if (kind === 9) return Math.sqrt(Math.max(0, 1 - rho * rho));
  return Math.max(0.02, 0.3 - 0.4 * Math.max(0, rho - 0.55));
}

// Сцена изделия: камни, металл (соединения, ободья, рельсы, ушко, линии деления, щиток), пластина, футляр.
export function buildScene(u, result, opts) {
  const L = layout(u, result.info);
  const S = 1 / 40;
  const out = { gems: [], tubes: [], loops: [], tori: [], boxes: [], shields: [], plate: null, ground: u.frame.ground, groundColor: u.frame.groundColor || null, metal: u.frame.metal, caseKind: u.frame.case || null, motto: u.frame.motto || null, pendant: u.anchor === '↥', bail: null };
  if (opts.view === 'stone') {
    const pick = L.stones.find(s => s.st.id === opts.selected) || L.stones.slice().sort((a, b) => b.r - a.r)[0];
    if (pick) out.gems.push(gemOf(pick.st, 0, 0, 1, opts));
    out.plate = [-2.2, -2.2, 2.2, 2.2];
    out.ground = u.frame.ground; out.caseKind = null; out.motto = null; out.pendant = false;
    if (!u.frame.ground || u.frame.ground === 'none') out.plate = null;
    out.size = 4.4; out.center = [0, 0]; out.box = [-2.2, -2.2, 2.2, 2.2]; out.hang = {}; out.hanging = false;
    return out;
  }
  const inInset = (s) => L.insets.some(ins => s.x >= ins.bbox.x0 && s.x <= ins.bbox.x1 && s.y >= ins.bbox.y0 && s.y <= ins.bbox.y1);
  for (const s of L.stones.slice(0, MAXI)) {
    const r = s.r * S * (s.st.setting === 'bez' || s.st.setting === 'flu' ? 0.9 : 1);
    const g = gemOf(s.st, s.x * S, -s.y * S, r, opts, inInset(s) ? 0.07 : 0);
    if (s.inlayOf) {
      // вставка в гнезде (§5.8): рундист — вровень с поверхностью носителя в этой точке
      const host = out.gems.find(h => h.id === s.inlayOf.st.id);
      if (host) {
        const rho = Math.min(0.98, Math.hypot(g.x - host.x, g.y - host.y) / host.r);
        g.z = host.z + host.r * surfaceHeight(host.kind, rho) - g.r * 0.04;
        g.guest = true; host.tremble = false;   // носитель с гнёздами не дрожит в Витрине: вставки сидят в нём
      }
    }
    out.gems.push(g);
  }
  const byId = (s) => out.gems.find(g => g.id && g.id === s.st.id) || null;
  const near = (x, y) => { let best = null, d = Infinity; for (const g of out.gems) { const q = Math.hypot(g.x - x, g.y - y); if (q < d) { d = q; best = g; } } return best && d < best.r * 2.2 ? best : null; };
  // Соединение в раскладке идёт от края до края камней. В объёме металл должен войти в оправу,
  // иначе пайку и проволоку целиком скрывают обечайки и бусина-медиум: концы заводятся внутрь оправы.
  const intoSetting = (p, q, g) => {
    if (!g) return p;
    const dx = q[0] - g.x, dy = q[1] - g.y, l = Math.hypot(dx, dy) || 1;
    return [g.x + dx / l * g.r * 0.75, g.y + dy / l * g.r * 0.75];
  };
  for (const j of L.joins) {
    const op = j.op || {};
    if (op.kind !== 'join') continue;
    let a = [j.x1 * S, -j.y1 * S], b = [j.x2 * S, -j.y2 * S];
    const ga = (j.sa && byId(j.sa)) || near(...a), gb = (j.sb && byId(j.sb)) || near(...b);
    const zOf = (g) => (g ? Math.max(0.05, Math.min(g.z - g.r * 0.12, g.r * 0.5)) : 0.08);
    const z = Math.min(zOf(ga), zOf(gb));
    if (op.join !== '~') { const a2 = intoSetting(a, b, ga), b2 = intoSetting(b, a, gb); a = a2; b = b2; }
    if (op.join === '~') out.tubes.push({ a: [...a, z], b: [...b, z], r: 0.03, chain: true });
    else if (op.join === '-') { out.tubes.push({ a: [...a, z], b: [...b, z], r: 0.022 }); out.loops.push({ x: (j.x2 * S), y: -j.y2 * S, z, R: 3 * S }); }
    else out.tubes.push({ a: [...a, z], b: [...b, z], r: op.join === '=' || op.join === '=med' ? 0.075 : op.join === '⋈' ? 0.05 : 0.03 });
    if (op.join === '⋈') out.boxes.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z, w: 0.3, h: 0.2, d: 0.14, rot: Math.atan2(b[1] - a[1], b[0] - a[0]) });
    if (op.join === '=med' && op.via && out.gems.length < MAXI) {
      const st = { id: null, mat: op.via, color: null, cut: 'bea', orient: { flip: '↑', axis: null, tremble: false }, setting: 'wir' };
      out.gems.push(gemOf(st, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 7 * S, opts, z - 7 * S * 1.08));
    }
  }
  // Без подложки камни держит только металл: там, где камни лишь соседствуют (·, ⇑, ↝, ось, замыкание
  // кольца), ставится тонкий каркас, а спутники розетки соединяются с её средником спицами.
  const bare = !u.frame.ground || u.frame.ground === 'none';
  if (bare) {
    for (const j of L.joins) {
      const op = j.op || {};
      if (op.kind !== 'geo' && op.kind !== 'axis' && op.kind !== 'ringclose') continue;
      const a = [j.x1 * S, -j.y1 * S], b = [j.x2 * S, -j.y2 * S];
      const ga = (j.sa && byId(j.sa)) || near(...a), gb = (j.sb && byId(j.sb)) || near(...b);
      if (!ga || !gb || ga === gb) continue;
      const z = Math.min(Math.max(0.05, Math.min(ga.z - ga.r * 0.12, ga.r * 0.5)), Math.max(0.05, Math.min(gb.z - gb.r * 0.12, gb.r * 0.5)));
      out.tubes.push({ a: [...intoSetting(a, b, ga), z], b: [...intoSetting(b, a, gb), z], r: 0.022 });
    }
    for (const rg of L.rings) {
      if (rg.kind !== 'rosette') continue;
      const cx = rg.x * S, cy = -rg.y * S, R = rg.R * S;
      const mid = near(cx, cy);
      if (!mid) continue;
      for (const g of out.gems) {
        const d = Math.hypot(g.x - cx, g.y - cy);
        if (g === mid || d < R * 0.4 || d > R * 1.6) continue;
        const z = Math.max(0.05, Math.min(g.z, mid.z) - 0.08);
        out.tubes.push({ a: [...intoSetting([cx, cy], [g.x, g.y], mid), z], b: [...intoSetting([g.x, g.y], [cx, cy], g), z], r: 0.025 });
      }
    }
  }
  for (const rg of L.rings) {
    if (rg.kind !== 'ring' && rg.kind !== 'ringOpen') continue;
    out.tori.push({ x: rg.x * S, y: -rg.y * S, z: 0.06, R: rg.R * S, tube: 0.05, arc: rg.kind === 'ring' ? Math.PI * 2 : rg.span, start: rg.kind === 'ring' ? 0 : -(rg.start + rg.span) });
  }
  for (const g of L.groups) {
    if (g.node.setting !== 'chn') continue;
    const b = g.bbox;
    for (const yy of [b.y0 - 3, b.y1 + 3]) out.boxes.push({ x: (b.x0 + b.x1) / 2 * S, y: -yy * S, z: 0.11, w: (b.x1 - b.x0 + 12) * S, h: 0.1, d: 0.2 });
  }
  for (const d of L.dividers) {
    const len = Math.hypot(d.x2 - d.x1, d.y2 - d.y1) * S;
    out.boxes.push({ x: (d.x1 + d.x2) / 2 * S, y: -(d.y1 + d.y2) / 2 * S, z: 0.04, w: d.x1 === d.x2 ? 0.09 : len, h: d.x1 === d.x2 ? len : 0.09, d: 0.08 });
  }
  for (const ins of L.insets) out.shields.push({ x0: ins.bbox.x0 * S - 0.25, x1: ins.bbox.x1 * S + 0.25, y0: -ins.bbox.y1 * S - 0.25, y1: -ins.bbox.y0 * S + 0.25 });
  const bb = L.bbox, pad = PLATE_M * S;
  out.plate = [bb.x0 * S - pad, -bb.y1 * S - pad, bb.x1 * S + pad, -bb.y0 * S + pad];
  // подвесные элементы — те же точки крепления, что в SVG
  const hg = hangGeometry(u, hangPoints(L, u.frame.ground));
  const P = (p) => [p.x * S, -p.y * S];
  if (!u.frame.ground || u.frame.ground === 'none') out.plate = null;
  out.hang = {
    bail: hg.bail && P(hg.bail), jump: hg.jump && P(hg.jump), claspL: hg.claspL && P(hg.claspL), claspR: hg.claspR && P(hg.claspR),
    drop: hg.drop && P(hg.drop), hook: (hg.chain || hg.hook) ? P(hg.chain || hg.hook) : (hg.bail ? [hg.bail.x * S, -(hg.bail.y - 27) * S] : hg.jump ? [hg.jump.x * S, -(hg.jump.y - 8) * S] : null),
    earrings: !!hg.hook, chain: !!hg.chain,
    necklace: hg.necklace && { a: P(hg.necklace.a), b: P(hg.necklace.b), top: -hg.necklace.top * S },
  };
  if (out.hang.drop && out.gems.length < MAXI) {
    const st = { id: null, mat: 'CRY', color: null, cut: 'bea', orient: { flip: '↑', axis: null, tremble: false }, setting: 'wir' };
    const r = 8 * S;
    out.gems.push(Object.assign(gemOf(st, out.hang.drop[0], out.hang.drop[1] - 18 * S, r, opts, 0.1 - r * 1.08), { dropBead: true }));
  }
  // висит ли изделие: на ушке, на колечке подвески или на швензе серьги
  out.hanging = !!out.hang.hook;
  out.pendant = out.hanging;
  // охват содержимого (сцена, единицы Витрины; y вверх)
  const ext = { x0: bb.x0 * S - pad, x1: bb.x1 * S + pad, y0: -bb.y1 * S - pad, y1: -bb.y0 * S + pad };
  const ex = (x, y) => { ext.x0 = Math.min(ext.x0, x); ext.x1 = Math.max(ext.x1, x); ext.y0 = Math.min(ext.y0, y); ext.y1 = Math.max(ext.y1, y); };
  if (out.hang.drop) ex(out.hang.drop[0], out.hang.drop[1] - 30 * S);
  if (out.hang.hook) ex(out.hang.hook[0], out.hang.hook[1]);
  if (out.hang.claspL) ex(out.hang.claspL[0] - 10 * S, out.hang.claspL[1]);
  if (out.hang.claspR) ex(out.hang.claspR[0] + 10 * S, out.hang.claspR[1]);
  if (out.hang.necklace) ex(out.hang.necklace.a[0], out.hang.necklace.top);
  out.ext = ext;
  out.box = [ext.x0, ext.y0, ext.x1, ext.y1];
  out.size = Math.max(ext.x1 - ext.x0, ext.y1 - ext.y0);
  out.center = [(ext.x0 + ext.x1) / 2, (ext.y0 + ext.y1) / 2];
  return out;
}

// ---------- сборка сцены Three.js ----------

let R = null;   // { renderer, scene, camera, controls, envScene, pmrem, envTex, gemMats, root, raf, ... }
let state = null;
let t0 = 0;

function lin(hex) { return new (T3().Color)(hex).convertSRGBToLinear(); }

function metalMat(metal) {
  const THREE = T3();
  return new THREE.MeshStandardMaterial({ color: lin(METALC[metal] || METALC.Au), metalness: 1, roughness: metal === 'Ni' ? 0.45 : 0.22, side: THREE.DoubleSide });
}

function groundTexture(kind) {
  const THREE = T3();
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = GROUNDC[kind] || '#222'; g.fillRect(0, 0, 256, 256);
  if (kind === 'gold') { for (let y = 0; y < 256; y += 4) { g.strokeStyle = `rgba(255,240,200,${0.08 + 0.08 * Math.sin(y * 0.3)})`; g.beginPath(); for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + 2 * Math.sin(x * 0.05 + y)); g.stroke(); } }
  if (kind === 'wood') { for (let y = 0; y < 256; y += 3) { g.strokeStyle = `rgba(30,15,5,${0.15 + 0.15 * Math.sin(y * 0.21)})`; g.beginPath(); for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + 6 * Math.sin(x * 0.02 + y * 0.05)); g.stroke(); } }
  if (kind === 'nacre') { const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, 'rgba(255,210,230,0.35)'); gr.addColorStop(0.5, 'rgba(200,240,235,0.35)'); gr.addColorStop(1, 'rgba(230,220,255,0.35)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
  if (kind === 'bone') { for (let k = 0; k < 400; k++) { g.fillStyle = 'rgba(120,100,60,0.06)'; g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 6, 1); } }
  if (kind === 'crystal') { g.strokeStyle = 'rgba(255,255,255,0.35)'; for (let k = 0; k <= 256; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); } }
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.encoding = THREE.sRGBEncoding;
  return tx;
}

function textTexture(text, w = 1024, h = 128) {
  const THREE = T3();
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#d8c48e'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#7a6430'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = '#3a2c12'; g.font = `italic ${h * 0.42}px Spectral, Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2, w * 0.94);
  const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding;
  return tx;
}

function tube(a, b, r, mat) {
  const THREE = T3();
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const grp = new THREE.Group();
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14), mat);
  cyl.position.copy(A).add(B).multiplyScalar(0.5);
  cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  grp.add(cyl);
  for (const P of [A, B]) { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat); s.position.copy(P); grp.add(s); }
  return grp;
}

function chain(a, b, r, mat) {
  const THREE = T3();
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A), len = dir.length();
  dir.normalize();
  const k = Math.max(2, Math.round(len / 0.12));
  const grp = new THREE.Group();
  const geo = new THREE.TorusGeometry(len / k * 0.55, r * 0.55, 8, 18);
  const side = new THREE.Vector3(0, 0, 1).cross(dir).normalize();
  for (let i = 0; i < k; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(A).addScaledVector(dir, (i + 0.5) * len / k);
    // звенья по очереди лежат и стоят
    const basis = new THREE.Matrix4().makeBasis(dir, i % 2 ? side : new THREE.Vector3(0, 0, 1), i % 2 ? new THREE.Vector3(0, 0, 1) : side.clone().multiplyScalar(-1));
    m.quaternion.setFromRotationMatrix(basis);
    m.scale.set(1.25, 1, 1);
    grp.add(m);
  }
  return grp;
}

// Оправа камня: глухая (обечайка), заподлицо (гнездо в пластине), крапаны (лапки и галерея), проволока.
function settingMesh(g, mat) {
  const THREE = T3();
  const grp = new THREE.Group();
  const r = g.r, z = g.z;
  if (g.kind === 9 && g.setting !== 'wir') return grp;
  if (g.setting === 'bez' || g.setting === 'pav' || g.setting === 'chn' || g.setting === 'ten' || g.setting === 'flu') {
    const flush = g.setting === 'flu';
    const top = z + r * 0.05, lo = flush ? 0.004 : Math.max(0.004, z - r * 0.34), rr = flush ? r * 0.98 : r * 1.08;
    const prof = [new THREE.Vector2(r * 0.9, top), new THREE.Vector2(rr, top), new THREE.Vector2(rr + r * 0.03, (top + lo) / 2), new THREE.Vector2(rr, lo), new THREE.Vector2(r * 0.6, lo)];
    const lathe = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), mat);
    lathe.rotation.x = Math.PI / 2; lathe.position.set(g.x, g.y, 0);
    grp.add(lathe);
    if (!flush && lo > 0.02) { const post = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.7, lo, 24), mat); post.rotation.x = Math.PI / 2; post.position.set(g.x, g.y, lo / 2); grp.add(post); }
  } else if (g.setting === 'pra') {
    const gal = new THREE.Mesh(new THREE.TorusGeometry(r * 0.78, r * 0.06, 8, 40), mat);
    gal.position.set(g.x, g.y, Math.max(0.03, z - r * 0.32)); grp.add(gal);
    for (let k = 0; k < 6; k++) {
      const a = Math.PI / 6 + k * Math.PI / 3, c = Math.cos(a), s = Math.sin(a);
      const tip = [g.x + c * r * 0.98, g.y + s * r * 0.98, z + r * 0.1];
      const mid = [g.x + c * r * 0.8, g.y + s * r * 0.8, z - r * 0.32];
      const foot = [g.x + c * r * 0.55, g.y + s * r * 0.55, 0];
      grp.add(tube(tip, mid, r * 0.07, mat)); grp.add(tube(mid, foot, r * 0.07, mat));
      const t = new THREE.Mesh(new THREE.SphereGeometry(r * 0.12, 12, 8), mat); t.position.set(...tip); grp.add(t);
    }
  } else if (g.setting === 'wir') {
    for (let k = 0; k < 2; k++) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, r * 0.035, 8, 48), mat);
      w.position.set(g.x, g.y, z); w.rotation.set(k ? 0.5 : -0.5, k ? 0.3 : -0.3, 0); grp.add(w);
    }
  }
  grp.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return grp;
}

function gemMesh(g, planes) {
  const THREE = T3();
  const mat = new THREE.ShaderMaterial({
    vertexShader: GEM_VS, fragmentShader: gemFS(planes.count),
    side: THREE.BackSide,   // задние грани куба: камень виден и когда камера внутри куба
    uniforms: {
      uInv: { value: new THREE.Matrix4() }, uTime: { value: 0 },
      uKind: { value: new THREE.Vector4(g.kind, 0, 0, 0) }, uAbsA: { value: new THREE.Vector4(...g.absA) }, uAbsB: { value: new THREE.Vector4(...g.absB) },
      uOpt: { value: new THREE.Vector4(...g.opt) }, uBase: { value: new THREE.Vector3(...g.base) },
      uPlanes: { value: planes.flat }, uStart: { value: planes.start }, uCount: { value: planes.counts },
      uLight: { value: new THREE.Vector3(1, 1, 1) }, uBox: { value: 1 },
    },
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 2.6), mat);
  m.position.set(g.x, g.y, g.z);
  m.scale.setScalar(g.r);
  m.userData.gem = g;
  m.onBeforeRender = () => { mat.uniforms.uInv.value.copy(m.matrixWorld).invert(); };
  // тень камня: невидимый заместитель-эллипсоид
  const proxy = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 10), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  proxy.scale.set(1, 1, g.kind === 9 ? 1 : 0.55);
  proxy.castShadow = true;
  m.add(proxy);
  return m;
}

function orientGem(m, time) {
  const THREE = T3();
  const g = m.userData.gem;
  const tr = g.tremble ? 0.06 * Math.sin(time * 3.3 + g.x * 7) : 0;
  const q = new THREE.Matrix4().makeRotationZ(g.axisAngle).multiply(new THREE.Matrix4().makeRotationX(tr));
  if (g.flip) q.multiply(new THREE.Matrix4().makeRotationX(Math.PI));
  m.quaternion.setFromRotationMatrix(q);
}

function shieldShape(s) {
  const THREE = T3();
  const sh = new THREE.Shape();
  const mx = (s.x0 + s.x1) / 2, my = (s.y0 + s.y1) / 2;
  sh.moveTo(s.x0, s.y1); sh.lineTo(s.x1, s.y1); sh.lineTo(s.x1, my);
  sh.quadraticCurveTo(s.x1, s.y0, mx, s.y0 - (s.y1 - s.y0) * 0.12);
  sh.quadraticCurveTo(s.x0, s.y0, s.x0, my); sh.lineTo(s.x0, s.y1);
  return sh;
}

function buildThree(sc, opts) {
  const THREE = T3();
  const root = new THREE.Group();          // изделие в собственных координатах (плоскость xy, лицо к +z)
  const metal = metalMat(sc.metal);
  const [bx0, by0, bx1, by1] = sc.box;
  // пластина поля
  if (sc.plate) {
    const [px0, py0, px1, py1] = sc.plate;
    const params = { color: 0xffffff, map: groundTexture(sc.ground), metalness: 0, roughness: 0.55 };
    if (sc.ground === 'gold') Object.assign(params, { metalness: 1, roughness: 0.38, color: lin('#e2b552'), map: null });
    if (sc.ground === 'mirror') Object.assign(params, { metalness: 1, roughness: 0.04, map: null, color: lin('#dfe4ea') });
    if (sc.ground === 'black') Object.assign(params, { roughness: 0.7, envMapIntensity: 0.35 });
    if (sc.ground === 'nacre') Object.assign(params, { roughness: 0.25 });
    if (sc.ground === 'crystal') Object.assign(params, { transparent: true, opacity: 0.45, roughness: 0.05 });
    // эмаль — стекловидное поле тинктуры: гладкое и блестящее
    if (sc.ground === 'enamel') Object.assign(params, { map: null, color: lin((ENAMELS[sc.groundColor] || ENAMELS.blu).fill), roughness: 0.12, metalness: 0, envMapIntensity: 0.8 });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(px1 - px0, py1 - py0, 0.08), new THREE.MeshStandardMaterial(params));
    plate.position.set((px0 + px1) / 2, (py0 + py1) / 2, -0.04);
    root.add(plate);
    const w = px1 - px0, h = py1 - py0;
    for (const [x, y, bw, bh] of [[(px0 + px1) / 2, py0, w + 0.06, 0.06], [(px0 + px1) / 2, py1, w + 0.06, 0.06], [px0, (py0 + py1) / 2, 0.06, h], [px1, (py0 + py1) / 2, 0.06, h]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.1), metal); b.position.set(x, y, -0.03); root.add(b);
    }
    // девиз — гравировка на обороте пластины: видна, если изделие повернуть или оно висит
    if (sc.motto) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * 0.85, 0.16 * sc.motto.length + 0.8), Math.min(w * 0.85, 0.16 * sc.motto.length + 0.8) / 8), new THREE.MeshStandardMaterial({ map: textTexture('«' + sc.motto + '»'), roughness: 0.45, metalness: 0.6 }));
      pl.position.set((px0 + px1) / 2, (py0 + py1) / 2, -0.083); pl.rotation.y = Math.PI;
      root.add(pl);
    }
  }
  // соединения
  for (const t of sc.tubes) root.add(t.chain ? chain(t.a, t.b, t.r, metal) : tube(t.a, t.b, t.r, metal));
  for (const l of sc.loops) { const m = new THREE.Mesh(new THREE.TorusGeometry(Math.max(0.05, l.R), 0.018, 8, 24), metal); m.position.set(l.x, l.y, l.z); m.rotation.x = Math.PI / 2; root.add(m); }
  for (const t of sc.tori) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(t.R, t.tube, 12, 120, t.arc), metal);
    m.position.set(t.x, t.y, t.z); m.rotation.z = t.start; root.add(m);
  }
  for (const b of sc.boxes) { const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), metal); m.position.set(b.x, b.y, b.z); if (b.rot) m.rotation.z = b.rot; root.add(m); }
  for (const s of sc.shields) root.add(new THREE.Mesh(new THREE.ExtrudeGeometry(shieldShape(s), { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), metal));
  // подвесные элементы
  const H = sc.hang || {}, S = 1 / 40, zc = 0.04;
  if (H.bail) {
    const [x, y] = H.bail;
    root.add(tube([x, y - 0.02, zc], [x, y + 7 * S, zc], 0.04, metal));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(8.5 * S, 0.045, 12, 40), metal);
    ring.position.set(x, y + 17 * S, zc); ring.scale.set(0.72, 1, 1); root.add(ring);
  }
  if (H.jump) { const ring = new THREE.Mesh(new THREE.TorusGeometry(4 * S, 0.025, 10, 28), metal); ring.position.set(H.jump[0], H.jump[1] + 4 * S, zc); root.add(ring); }
  for (const [c, side] of [[H.claspL, -1], [H.claspR, 1]]) {
    if (!c) continue;
    root.add(tube([c[0] - side * 7 * S, c[1], zc], [c[0], c[1], zc], 0.03, metal));
    const d = new THREE.Mesh(new THREE.BoxGeometry(10 * S, 10 * S, 0.1), metal); d.position.set(c[0], c[1], zc); d.rotation.z = Math.PI / 4; root.add(d);
  }
  if (H.drop) root.add(tube([H.drop[0], H.drop[1] + 0.02, 0.1], [H.drop[0], H.drop[1] - 10 * S, 0.1], 0.025, metal));
  if (H.earrings && H.hook) {
    // швенза: дуга-крючок над колечком
    const hk = new THREE.Mesh(new THREE.TorusGeometry(10 * S, 0.022, 8, 40, Math.PI * 1.35), metal);
    hk.position.set(H.hook[0] + 10 * S, H.hook[1] + 4 * S, zc); hk.rotation.z = Math.PI * 0.62; root.add(hk);
  }
  if (H.necklace) {
    // цепь ожерелья — от замка к замку поверх изделия (кубическая кривая, как в SVG)
    const { a, b, top } = H.necklace;
    const c1 = [a[0] - 22 * S, top], c2 = [b[0] + 22 * S, top];
    const pt = (k) => { const u = k, v = 1 - u; return [v * v * v * a[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * b[0], v * v * v * a[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * b[1]]; };
    let prev = pt(0);
    for (let k = 1; k <= 36; k++) { const q = pt(k / 36); root.add(chain([...prev, zc], [...q, zc], 0.022, metal)); prev = q; }
  }
  // камни и их оправы
  const gems = [];
  for (const g of sc.gems) {
    if (g.guest) {
      // гнездо: у глухой и крапановой оправы — тонкий ободок по краю гнезда, у «заподлицо» — ничего
      if (g.setting !== 'flu') { const rim = new THREE.Mesh(new THREE.TorusGeometry(g.r * 1.04, g.r * 0.09, 8, 36), metal); rim.position.set(g.x, g.y, g.z + g.r * 0.02); root.add(rim); }
    } else if (!g.dropBead) root.add(settingMesh(g, metal));
    const m = gemMesh(g, R.planes); gems.push(m); root.add(m);
  }
  root.traverse(o => { if (o.isMesh && !o.userData.gem && o.material && !o.material.isShaderMaterial && o.material.colorWrite !== false) { o.castShadow = true; o.receiveShadow = true; } });

  const all = new THREE.Group();
  const pivot = new THREE.Group();
  let tableZ = sc.caseKind ? -0.2 : -0.09, center, size = sc.size;
  if (sc.hanging) {
    // Изделие висит: плоскость изделия встаёт вертикально лицом к зрителю (−y), точка подвеса —
    // наверху, качание — маятником в собственной плоскости. Подставка — перекладина на двух стойках.
    const [hx, hy] = H.hook;
    const lift = 0.35, hookZ = hy - by0 + lift;
    const mount = new THREE.Group(); mount.rotation.x = Math.PI / 2;
    root.position.set(-hx, -hy, 0);
    mount.add(root); pivot.add(mount);
    pivot.position.set(hx, 0, hookZ);
    all.add(pivot);
    const rodZ = H.earrings ? hookZ + 12 * S : hookZ + Math.max(0.8, (bx1 - bx0) * 0.25);
    const halfW = Math.max(0.9, (bx1 - bx0) / 2 + 0.5);
    const wood = new THREE.MeshStandardMaterial({ color: lin('#3a2616'), roughness: 0.55, map: groundTexture('wood') });
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, halfW * 2, 20), wood); rod.rotation.z = Math.PI / 2; rod.position.set(hx, 0, rodZ); all.add(rod);
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, rodZ, 16), wood); post.rotation.x = Math.PI / 2; post.position.set(hx + sx * halfW, 0, rodZ / 2); all.add(post);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.05, 24), wood); foot.rotation.x = Math.PI / 2; foot.position.set(hx + sx * halfW, 0, 0.025); all.add(foot);
    }
    if (!H.earrings) {
      // цепочка: две ветви от точки подвеса к перекладине
      for (const sx of [-1, 1]) all.add(chain([hx, 0, hookZ], [hx + sx * 0.45, 0, rodZ - 0.03], 0.022, metal));
    }
    all.traverse(o => { if (o.isMesh && o.material && !o.material.isShaderMaterial && o.material.colorWrite !== false) { o.castShadow = true; o.receiveShadow = true; } });
    tableZ = 0;
    center = [(bx0 + bx1) / 2, 0, hookZ - hy + (by0 + by1) / 2];
    size = Math.max(bx1 - bx0, rodZ, halfW * 2);
  } else {
    pivot.add(root); all.add(pivot);
    center = [(bx0 + bx1) / 2, (by0 + by1) / 2, 0.2];
    // футляр
    if (sc.caseKind) {
      const m = 0.45, cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2, W = bx1 - bx0 + 2 * m, Hh = by1 - by0 + 2 * m;
      const inner = sc.caseKind === 'velvet' ? new THREE.MeshStandardMaterial({ color: lin('#6a1a2a'), roughness: 1 }) : sc.caseKind === 'casket' ? new THREE.MeshStandardMaterial({ color: lin('#4a2a14'), roughness: 0.6, map: groundTexture('wood') }) : null;
      if (inner) {
        const bed = new THREE.Mesh(new THREE.BoxGeometry(W, Hh, 0.1), inner); bed.position.set(cx, cy, -0.14); bed.receiveShadow = true; all.add(bed);
        const wall = sc.caseKind === 'casket' ? inner : new THREE.MeshStandardMaterial({ color: lin('#3a0d16'), roughness: 0.9 });
        const hgt = sc.caseKind === 'casket' ? 0.55 : 0.3;
        for (const [x, y, bw, bh] of [[cx, cy - Hh / 2, W + 0.16, 0.16], [cx, cy + Hh / 2, W + 0.16, 0.16], [cx - W / 2, cy, 0.16, Hh], [cx + W / 2, cy, 0.16, Hh]]) {
          const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, hgt), wall); b.position.set(x, y, hgt / 2 - 0.19); b.castShadow = b.receiveShadow = true; all.add(b);
        }
        if (sc.caseKind === 'casket') { const lock = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.2), metal); lock.position.set(cx, cy - Hh / 2 - 0.1, 0.12); all.add(lock); }
      } else {
        const glass = new THREE.MeshStandardMaterial({ color: 0xddeeff, transparent: true, opacity: 0.12, roughness: 0.02, metalness: 0, depthWrite: false });
        const hgt = 1.2;
        const box = new THREE.Mesh(new THREE.BoxGeometry(W, Hh, hgt), glass); box.position.set(cx, cy, hgt / 2 - 0.08); box.renderOrder = 2; all.add(box);
        const base = new THREE.Mesh(new THREE.BoxGeometry(W + 0.1, Hh + 0.1, 0.08), new THREE.MeshStandardMaterial({ color: lin('#1c1c22'), roughness: 0.4 })); base.position.set(cx, cy, -0.12); base.receiveShadow = true; all.add(base);
      }
    }
    // лежащее изделие: девиз виден только на обороте, поэтому он повторён табличкой перед изделием
    if (sc.motto && sc.plate) {
      const w = Math.min((bx1 - bx0) * 0.8, 0.16 * sc.motto.length + 0.8), h = w / 8;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: textTexture('«' + sc.motto + '»'), roughness: 0.45, metalness: 0.6 }));
      pl.position.set((bx0 + bx1) / 2, by0 - (sc.caseKind ? 0.24 : h * 0.8), sc.caseKind ? -0.03 : 0.02); pl.rotation.x = 0.5;
      all.add(pl);
    }
  }
  // стол
  const table = new THREE.Mesh(new THREE.CircleGeometry(size * 2.2 + 1.5, 64), new THREE.MeshStandardMaterial({ color: lin('#1a1b20'), roughness: 0.85 }));
  table.position.set(center[0], center[1], tableZ); table.receiveShadow = true;
  all.add(table);
  return { all, pivot, gems, center, size, hanging: !!sc.hanging };
}

function setupRenderer(cv) {
  const THREE = T3();
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
  if (!renderer.capabilities.isWebGL2) { renderer.dispose(); return null; }
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const camera = new THREE.PerspectiveCamera(44, 1, 0.01, 400);
  camera.up.set(0, 0, 1);
  const controls = new THREE.OrbitControls(camera, cv);
  controls.enableDamping = true; controls.dampingFactor = 0.12;
  controls.maxPolarAngle = 1.48; controls.minDistance = 0.4;
  const T = planeTable();
  const planes = { count: T.planes.length, flat: new Float32Array(T.planes.flat()), start: T.start.slice(), counts: T.count.slice() };
  // окружение: та же «фотостудия», что в шейдере камня, — и как фон, и как отражения металла
  const envMat = new THREE.ShaderMaterial({ vertexShader: ENV_VS, fragmentShader: ENV_FS, side: THREE.BackSide, depthWrite: false, uniforms: { uLight: { value: new THREE.Vector3(1, 1, 1) }, uBox: { value: 1 } } });
  // фон — та же студия, но софтбоксы приглушены: в отражениях они нужны, на заднике мешают
  const skyMat = envMat.clone(); skyMat.uniforms.uBox.value = 0.12;
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), envMat));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 24), skyMat);
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.01;
  const fill = new THREE.AmbientLight(0xffffff, 0.08);
  R = { renderer, camera, controls, planes, envMat, skyMat, envScene, pmrem, sky, key, fill, envTex: null, lightKey: null, built: null, scene: null, raf: 0, dirty: true };
  controls.addEventListener('change', () => { R.dirty = true; });
  return R;
}

function applyLight(light) {
  const THREE = T3();
  const L = LIGHTS[light] || LIGHTS.day;
  if (R.lightKey === light) return;
  R.lightKey = light;
  R.envMat.uniforms.uLight.value.set(...L); R.skyMat.uniforms.uLight.value.set(...L);
  if (R.envTex) R.envTex.dispose();
  R.envTex = R.pmrem.fromScene(R.envScene, 0.02).texture;
  R.key.color.setRGB(L[0], L[1], L[2]);
  R.fill.color.setRGB(L[0], L[1], L[2]);
  if (R.scene) R.scene.environment = R.envTex;
  void THREE;
}

export function openVitrine(cv, u, result, opts) {
  if (!T3()) return false;
  if (!R || R.renderer.domElement !== cv) { if (!setupRenderer(cv)) return false; }
  t0 = performance.now();
  vitrineUpdate(u, result, opts);
  loop();
  return true;
}

export function vitrineUpdate(u, result, opts) {
  if (!R) return;
  const THREE = T3();
  const view = opts.view || (state && state.view) || 'piece';
  const keepCam = state && state.view === view && !opts.view;
  state = Object.assign({}, state || {}, opts, { view });
  if (opts.info) state.infoEl = opts.info;
  const sc = buildScene(u, result, Object.assign({}, opts, { view }));
  // новая сцена
  if (R.scene) R.scene.traverse(o => { if (o.isMesh && o !== R.sky) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
  const scene = new THREE.Scene();
  scene.add(R.sky, R.key, R.key.target, R.fill);
  R.scene = scene;
  applyLight(state.light);
  scene.environment = R.envTex;
  R.built = buildThree(sc, opts);
  scene.add(R.built.all);
  R.sc = sc;
  // ключевой свет и тени — по размеру изделия
  const c = R.built.center, s = R.built.size, hanging = R.built.hanging;
  const kd = hanging ? [-0.5, -0.6, 0.75] : [-0.5, 0.4, 0.8];
  R.key.position.set(c[0] + kd[0] * s * 2, c[1] + kd[1] * s * 2, c[2] + kd[2] * s * 2);
  R.key.target.position.set(c[0], c[1], hanging ? 0 : c[2]);
  const sf = s * 3 + 2.5, sh = R.key.shadow.camera; sh.left = -sf; sh.right = sf; sh.top = sf; sh.bottom = -sf; sh.near = 0.01; sh.far = s * 10 + 6; sh.updateProjectionMatrix();
  if (!keepCam) {
    const d = s * (view === 'stone' ? 1.3 : hanging ? 1.45 : 1.25), yaw = hanging ? -Math.PI / 2 + 0.4 : -0.6, pitch = hanging ? 0.22 : 0.95;
    R.camera.position.set(c[0] + Math.cos(yaw) * Math.cos(pitch) * d, c[1] + Math.sin(yaw) * Math.cos(pitch) * d, c[2] + Math.sin(pitch) * d);
    R.controls.target.set(c[0], c[1], c[2]);
    R.controls.maxDistance = s * 5;
    R.controls.maxPolarAngle = hanging ? 1.75 : 1.48;
    R.controls.update();
  }
  R.animated = sc.hanging || sc.gems.some(g => g.tremble || g.absB[3] === 1);
  const n = sc.gems.length;
  if (state.infoEl) state.infoEl.textContent = view === 'stone' ? 'Лупа: один камень. Поверните плеохроичный камень осью (↺) или смените свет — цвет изменится по физике.' : `Изделие: ${n} камн${n % 10 === 1 && n % 100 !== 11 ? 'ень' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'я' : 'ей')}${result.info.stones.length > MAXI ? ` (показаны первые ${MAXI})` : ''}${sc.hanging ? (sc.hang.earrings ? '; серьга висит на швензе' : sc.hang.bail ? '; подвеска висит на ушке' : '; подвеска висит на колечке') + ' и покачивается' : ''}.`;
  R.dirty = true;
}

export function closeVitrine() { if (R) { cancelAnimationFrame(R.raf); R.raf = 0; } }

function loop() {
  cancelAnimationFrame(R.raf);
  const frame = () => {
    R.raf = requestAnimationFrame(frame);
    const cv = R.renderer.domElement;
    if (!state || !cv.isConnected || cv.closest('[hidden]')) return;
    R.controls.update();
    if (!R.dirty && !R.animated) return;
    draw();
    R.dirty = false;
  };
  R.raf = requestAnimationFrame(frame);
}

function draw() {
  const cv = R.renderer.domElement;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = Math.max(2, cv.clientWidth), h = Math.max(2, cv.clientHeight);
  R.renderer.setPixelRatio(dpr);
  const size = R.renderer.getSize(new (T3().Vector2)());
  if (size.x !== w || size.y !== h) { R.renderer.setSize(w, h, false); R.camera.aspect = w / h; R.camera.updateProjectionMatrix(); }
  const time = (performance.now() - t0) / 1000;
  const L = LIGHTS[state.light] || LIGHTS.day;
  for (const m of R.built.gems) {
    orientGem(m, time);
    m.material.uniforms.uTime.value = time;
    m.material.uniforms.uLight.value.set(...L);
  }
  if (R.built.hanging) R.built.pivot.rotation.y = 0.045 * Math.sin(time * 2.1);
  R.renderer.render(R.scene, R.camera);
}

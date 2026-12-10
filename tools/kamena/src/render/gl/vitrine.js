// Витрина: изделие и отдельный камень в объёме (план §5). WebGL2, один полноэкранный проход:
// аналитическая трассировка лучей. Огранка — выпуклый многогранник; внутри камня луч
// преломляется и отражается до шести раз (с полным внутренним отражением), показатель
// преломления свой для R, G и B — отсюда настоящая дисперсия. Поглощение по Бугеру,
// для плеохроичных видов — по углу к оси кристалла; цвет александрита зависит от спектра света.

import { LEX } from '../../data/lexicon.js';
import { layout } from '../../core/layout.js';
import { planeTable, CUT_KIND, BELOW } from './cuts.js';
import { palette } from '../svg/stone.js';

const MAXI = 48;
const MAXC = 160;   // металлические «капсулы»: пайка, цепи, проволока, обод кольца, ушко, рельсы канала
let gl = null, prog = null, canvas = null, raf = 0, state = null, uni = {}, dirty = true, t0 = 0;

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

function fs(nPlanes) { return `#version 300 es
precision highp float;
out vec4 outc;
uniform vec2 uRes; uniform float uTime;
uniform vec3 uEye, uTarget; uniform float uFov;
uniform vec3 uLight;          // спектр источника (день / лампа / свеча)
uniform int uN;
uniform vec4 uPos[${MAXI}];   // центр рундиста xyz, радиус
uniform vec4 uKind[${MAXI}];  // тип огранки, переворот, угол оси, дрожь
uniform vec4 uAbsA[${MAXI}];  // поглощение (ось a) rgb, непрозрачность 0..1
uniform vec4 uAbsB[${MAXI}];  // поглощение (ось c) rgb, эффект
uniform vec4 uOpt[${MAXI}];   // n, дисперсия, блеск, оправа
uniform vec4 uBase[${MAXI}];  // цвет поверхности rgb, металл 0/1
uniform vec4 uPlanes[${nPlanes}];
uniform int uStart[8]; uniform int uCount[8];
uniform vec4 uGround;         // цвет подложки rgb, тип
uniform vec4 uPlate;          // x0 y0 x1 y1 пластины
uniform vec3 uMetal;
uniform int uNC;
uniform vec4 uCapA[${MAXC}];  // начало отрезка xyz, радиус
uniform vec4 uCapB[${MAXC}];  // конец отрезка xyz

const float INF = 1e9;

vec3 env(vec3 d){
  // «фотостудия»: тёмный купол, три софтбокса и мягкий пол
  vec3 c = mix(vec3(0.10,0.105,0.12), vec3(0.42,0.43,0.46), smoothstep(-0.3,0.9,d.z));
  vec3 L1 = normalize(vec3(-0.5,0.4,0.8)), L2 = normalize(vec3(0.7,-0.2,0.6)), L3 = normalize(vec3(0.1,0.9,0.3));
  c += vec3(3.2) * smoothstep(0.965,0.985,dot(d,L1));
  c += vec3(1.8) * smoothstep(0.97,0.99,dot(d,L2));
  c += vec3(1.1) * smoothstep(0.93,0.97,dot(d,L3));
  c += vec3(0.5) * smoothstep(0.995,0.999,abs(d.x)) * step(0.,d.z);
  return c * uLight;
}

mat3 rotZ(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
mat3 rotX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }

// локальная система камня
mat3 frameOf(int i){
  vec4 k = uKind[i];
  float tr = k.w > 0.5 ? 0.06*sin(uTime*3.3 + float(i)) : 0.;
  mat3 m = rotZ(k.z) * rotX(tr);
  if (k.y > 0.5) m = m * rotX(3.14159265);
  return m;
}

// пересечение луча с выпуклым многогранником снаружи: t входа и нормаль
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
// выход изнутри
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
// купол кабошона: сфера через рундист и вершину h, отсечённая плоскостью z=0
bool hitCab(vec3 o, vec3 d, float h, out float tn, out vec3 nn){
  float R = (1.+h*h)/(2.*h); vec3 C = vec3(0.,0.,h-R);
  vec3 oc = o - C; float b = dot(oc,d), cc = dot(oc,oc) - R*R, D = b*b - cc;
  if (D < 0.) return false;
  float sq = sqrt(D), t1 = -b - sq, t2 = -b + sq;
  // вход сверху по сфере
  if (t1 > 1e-4){ vec3 p = o + d*t1; if (p.z >= 0.){ tn = t1; nn = normalize(p - C); return true; } }
  // вход через основание
  if (abs(d.z) > 1e-6){ float tb = -o.z/d.z; vec3 p = o + d*tb; if (tb > 1e-4 && dot(p.xy,p.xy) <= 1. && d.z > 0.){ tn = tb; nn = vec3(0.,0.,-1.); return true; } }
  return false;
}
bool hitSphere(vec3 o, vec3 d, vec3 C, float R, out float tn, out vec3 nn){
  vec3 oc = o - C; float b = dot(oc,d), cc = dot(oc,oc)-R*R, D = b*b-cc;
  if (D < 0.) return false; float t = -b - sqrt(D); if (t < 1e-4) return false;
  tn = t; nn = normalize(o + d*t - C); return true;
}

struct Hit { float t; int id; vec3 n; int part; };

// капсула (отрезок с радиусом) — по И. Квилесу
float capT(vec3 ro, vec3 rd, vec3 pa, vec3 pb, float r){
  vec3 ba = pb - pa, oa = ro - pa;
  float baba = dot(ba,ba), bard = dot(ba,rd), baoa = dot(ba,oa), rdoa = dot(rd,oa), oaoa = dot(oa,oa);
  float a = baba - bard*bard, b = baba*rdoa - baoa*bard, c = baba*oaoa - baoa*baoa - r*r*baba;
  float h = b*b - a*c;
  if (h >= 0.){
    float t = (-b - sqrt(h))/a; float y = baoa + t*bard;
    if (y > 0. && y < baba) return t;
    vec3 oc = (y <= 0.) ? oa : ro - pb;
    b = dot(rd,oc); c = dot(oc,oc) - r*r; h = b*b - c;
    if (h > 0.) return -b - sqrt(h);
  }
  return -1.;
}
vec3 capN(vec3 p, vec3 a, vec3 b){ vec3 ba = b - a, pa = p - a; float h = clamp(dot(pa,ba)/dot(ba,ba), 0., 1.); return normalize(pa - h*ba); }  // part: 0 камень, 1 металл, 2 пластина

Hit trace(vec3 ro, vec3 rd){
  Hit h; h.t = INF; h.id = -1; h.part = -1;
  // пластина z = 0
  if (abs(rd.z) > 1e-6){ float t = -ro.z/rd.z; vec3 p = ro + rd*t; if (t > 1e-4 && p.x>uPlate.x && p.x<uPlate.z && p.y>uPlate.y && p.y<uPlate.w && uGround.w > -0.5){ h.t = t; h.n = vec3(0.,0.,1.); h.part = 2; } }
  for (int c=0; c<${MAXC}; c++){
    if (c>=uNC) break;
    vec4 A = uCapA[c]; vec3 B = uCapB[c].xyz;
    float t = capT(ro, rd, A.xyz, B, A.w);
    if (t > 1e-4 && t < h.t){ h.t = t; h.id = -1; h.part = 1; h.n = capN(ro + rd*t, A.xyz, B); }
  }
  for (int i=0; i<${MAXI}; i++){
    if (i>=uN) break;
    vec4 P = uPos[i];
    vec3 oc = ro - P.xyz; float b = dot(oc,rd), cc = dot(oc,oc) - 2.2*P.w*P.w;
    if (b*b - cc < 0.) continue;
    // металл: подставка-цилиндр под камнем (кроме бусин)
    int kind = int(uKind[i].x + 0.5);
    float set = uOpt[i].w;
    if (set > 0.5 && kind != 9){
      float rr = P.w * (set > 1.5 && set < 2.5 ? 0.9 : 1.08);
      // боковина вертикального цилиндра от 0 до высоты рундиста
      vec2 o2 = ro.xy - P.xy, d2 = rd.xy;
      float a = dot(d2,d2), bb = dot(o2,d2), c2 = dot(o2,o2) - rr*rr, D2 = bb*bb - a*c2;
      if (D2 > 0. && a > 1e-8 && (set < 2.5 || set > 3.5)){
        float t = (-bb - sqrt(D2))/a; vec3 p = ro + rd*t;
        float zlo = set > 1.5 && set < 2.5 ? 0. : P.z - P.w*0.32;
        if (t > 1e-4 && t < h.t && p.z > zlo && p.z < P.z + P.w*0.04){ h.t = t; h.id = i; h.part = 1; h.n = normalize(vec3(p.xy - P.xy, 0.)); }
      }
      if (abs(rd.z) > 1e-6 && (set < 2.5 || set > 3.5)){ float t = (P.z + P.w*0.04 - ro.z)/rd.z; vec3 p = ro + rd*t; float q = length(p.xy - P.xy); if (t > 1e-4 && t < h.t && q < rr && q > P.w*0.9){ h.t = t; h.id = i; h.part = 1; h.n = vec3(0.,0.,1.); } }
      if (set > 2.5 && set < 3.5){ // крапаны: лапки-сферы у рундиста и под ними
        for (int k=0;k<6;k++){ float a2 = 0.5236 + float(k)*1.0472; vec3 C = P.xyz + vec3(cos(a2),sin(a2),0.)*P.w*0.98 + vec3(0.,0.,P.w*0.08); float t; vec3 n; if (hitSphere(ro,rd,C,P.w*0.12,t,n) && t < h.t){ h.t=t; h.id=i; h.part=1; h.n=n; }
          vec3 C2 = P.xyz + vec3(cos(a2),sin(a2),0.)*P.w*0.8 - vec3(0.,0.,P.w*0.3); if (hitSphere(ro,rd,C2,P.w*0.09,t,n) && t < h.t){ h.t=t; h.id=i; h.part=1; h.n=n; } }
      }
    }
    mat3 F = frameOf(i);
    vec3 lo = transpose(F) * ((ro - P.xyz)/P.w), ld = transpose(F) * rd;
    float t; vec3 n; bool ok;
    if (kind == 8) ok = hitCab(lo, ld, 0.55, t, n);
    else if (kind == 9) ok = hitSphere(lo, ld, vec3(0.), 1., t, n);
    else if (kind == 10) ok = hitCab(lo, ld, 0.22, t, n);
    else ok = hitPoly(kind, lo, ld, t, n);
    if (ok && t*P.w < h.t){ h.t = t*P.w; h.id = i; h.part = 0; h.n = F*n; }
  }
  return h;
}

float fresnel(float c, float n){ float r0 = (1.-n)/(1.+n); r0*=r0; return r0 + (1.-r0)*pow(1.-c,5.); }

vec3 groundCol(vec3 p, vec3 rd){
  vec3 c = uGround.rgb;
  int g = int(uGround.w + 0.5);
  if (g == 0){ c *= 0.85 + 0.15*sin(p.x*9.+p.y*9.); }          // золото
  if (g == 3){ c = mix(c, vec3(0.75), step(0.97, fract(p.x*2.))+step(0.97, fract(p.y*2.))); } // хрусталь: сетка
  if (g == 4){ c *= 0.85 + 0.15*sin(p.y*18. + sin(p.x*3.)*2.); } // дерево
  if (g == 6){ c = env(reflect(rd, vec3(0.,0.,1.)))*0.8 + c*0.2; } // зеркало
  return c;
}

vec3 shadeSurface(vec3 p, vec3 n, vec3 rd, vec3 base, float lus, float metal){
  vec3 L = normalize(vec3(-0.5,0.4,0.8));
  float dif = max(dot(n,L),0.)*0.75 + 0.25;
  vec3 r = reflect(rd,n);
  float f = fresnel(max(dot(-rd,n),0.), 1.55);
  float sp = lus > 4.5 ? 0.7 : (lus > 3.5 ? 0.35 : (lus > 1.5 ? 0.12 : 0.25));
  if (metal > 0.5) return base * (env(r)*0.9 + 0.12) ;
  return base * dif * uLight + env(r) * (f + sp*0.3);
}

// преломление внутри камня для одного канала; возвращает свет, вышедший наружу
float inner(int i, vec3 lo, vec3 ld, float n, int kind, vec4 absA, vec4 absB, int ch, mat3 F){
  float through = 1.; float acc = 0.;
  vec3 o = lo, d = ld;
  for (int b=0; b<6; b++){
    vec3 nn = vec3(0.,0.,1.); float t;
    if (kind >= 8){
      // купол: выход по сфере или основанию (приближённо — сферой)
      float h = kind == 10 ? 0.22 : (kind == 9 ? 1. : 0.55);
      float R = kind == 9 ? 1. : (1.+h*h)/(2.*h); vec3 C = kind == 9 ? vec3(0.) : vec3(0.,0.,h-R);
      vec3 oc = o - C; float bb = dot(oc,d), cc = dot(oc,oc)-R*R; t = -bb + sqrt(max(bb*bb-cc,0.)); nn = normalize(o + d*t - C);
      if (kind != 9 && (o + d*t).z < 0. && abs(d.z) > 1e-5){ t = -o.z/d.z; nn = vec3(0.,0.,-1.); }
    } else t = exitPoly(kind, o, d, nn);
    // поглощение: по оси c — плеохроизм
    float ca = abs(d.z);
    vec3 ab = mix(absA.rgb, absB.rgb, ca*ca);
    float a = ch == 0 ? ab.r : (ch == 1 ? ab.g : ab.b);
    through *= exp(-a * t * 1.1);
    o = o + d*t;
    vec3 r = refract(d, -nn, n);
    if (dot(r,r) < 1e-6){ d = reflect(d, -nn); continue; }
    float fr = fresnel(abs(dot(d,nn)), n);
    vec3 wd = F * r;
    vec3 e = env(wd);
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
  vec2 uv = (gl_FragCoord.xy - 0.5*uRes)/uRes.y;
  vec3 fw = normalize(uTarget - uEye), rt = normalize(cross(fw, vec3(0.,0.,1.))), up = cross(rt, fw);
  vec3 rd = normalize(fw + (uv.x*rt + uv.y*up)*uFov);
  vec3 ro = uEye;
  vec3 col;
  Hit h = trace(ro, rd);
  if (h.part < 0){ col = env(rd); }
  else {
    vec3 p = ro + rd*h.t;
    if (h.part == 2){
      col = groundCol(p, rd) * (0.55 + 0.45*max(dot(h.n, normalize(vec3(-0.5,0.4,0.8))),0.)) * uLight;
      // тени камней — грубо: луч к главному софтбоксу
      Hit s = trace(p + h.n*1e-3, normalize(vec3(-0.5,0.4,0.8)));
      if (s.part == 0 || s.part == 1) col *= 0.55;
    } else if (h.part == 1){
      col = shadeSurface(p, h.n, rd, uMetal, 5., 1.);
    } else {
      int i = h.id;
      vec4 P = uPos[i]; vec4 K = uKind[i]; vec4 A = uAbsA[i]; vec4 B = uAbsB[i]; vec4 O = uOpt[i]; vec4 BA = uBase[i];
      int kind = int(K.x + 0.5);
      mat3 F = frameOf(i);
      vec3 n = h.n;
      float c = max(dot(-rd,n),0.);
      vec3 surf = shadeSurface(p, n, rd, BA.rgb, O.z, 0.);
      if (A.a > 0.5){
        col = surf;
      } else {
        vec3 lo = transpose(F) * ((p - P.xyz)/P.w), ld = transpose(F)*rd, ln = transpose(F)*n;
        float fr = fresnel(c, O.x);
        vec3 refl = env(reflect(rd,n)) * fr;
        vec3 tr;
        for (int ch=0; ch<3; ch++){
          float nch = O.x + O.y * (float(ch) - 1.) * 1.6;
          vec3 d = refract(ld, ln, 1./nch);
          float v = inner(i, lo + d*1e-4, d, nch, kind, A, B, ch, F);
          if (ch==0) tr.r = v; else if (ch==1) tr.g = v; else tr.b = v;
        }
        col = refl + tr * (1.-fr);
        // просвечивающие: часть света рассеивается в толще
        col = mix(col, surf, A.a * 1.6);
      }
      // эффекты
      int ef = int(B.a + 0.5);
      vec3 lp = transpose(F) * ((p - P.xyz)/P.w);
      if (ef == 1) col += playColor(lp, rd) * 0.65;                                                     // игра опала
      if (ef == 2) col += vec3(0.5,0.65,1.) * pow(max(dot(reflect(rd,n), vec3(0.,0.,1.)),0.),6.) * 0.9; // адуляресценция
      if (ef == 3) col += vec3(0.15,0.55,0.9) * smoothstep(0.75,0.95, dot(reflect(rd,n), normalize(vec3(0.3,-0.2,0.9))));
      if (ef == 4) col += vec3(1.,0.75,0.45) * step(0.985, fract(sin(dot(floor(lp*40.), vec3(12.9898,78.233,37.719)))*43758.5453)) * 1.5;
      if (ef == 5) col += vec3(1.,0.85,0.95) * pow(1.-c, 3.) * 0.35;                                    // перламутр
    }
  }
  col = col / (1. + col*0.35);
  col = pow(col, vec3(1./2.2));
  outc = vec4(col, 1.);
}`;
}

function compile(type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
  return s;
}

const LIGHTS = { day: [1, 1, 1], lamp: [1.1, 0.56, 0.3], candle: [1.15, 0.42, 0.17] };
const SETCODE = { bez: 1, flu: 2, pra: 3, pav: 1, chn: 1, ten: 1, wir: 0 };
const LUSTER = { adamantine: 5, metallic: 5, vitreous: 4, pearly: 3, silky: 3, waxy: 2, resinous: 2 };
const EFFECT = { play: 1, adularescence: 2, labradorescence: 3, aventurescence: 4 };
const GROUNDC = { gold: [[0.78, 0.6, 0.22], 0], black: [[0.05, 0.05, 0.06], 1], nacre: [[0.9, 0.88, 0.86], 2], crystal: [[0.55, 0.62, 0.68], 3], wood: [[0.36, 0.22, 0.12], 4], bone: [[0.88, 0.84, 0.72], 5], mirror: [[0.7, 0.72, 0.75], 6], none: [[0.1, 0.1, 0.12], -1] };

function hexRGB(h) { const v = parseInt(h.slice(1), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; }
// поглощение из видимого цвета: чем меньше канал, тем сильнее он поглощается
function absorbOf(hex, k = 0.75) { return hexRGB(hex).map(c => -Math.log(Math.max(0.03, Math.min(0.99, c * 1.05 + 0.02))) * k); }

function rawKind(code) {
  const octa = ['DIA', 'SPL'], cube = ['PYT', 'FLU'], dode = ['ALM', 'PYR', 'TSA', 'SPE', 'DEM'];
  if (octa.includes(code)) return CUT_KIND.raw_octa;
  if (cube.includes(code)) return CUT_KIND.raw_cube;
  if (dode.includes(code)) return CUT_KIND.raw_dodeca;
  return CUT_KIND.raw_hex;
}

function buildScene(u, result, opts) {
  const L = layout(u, result.info);
  let items = L.stones;
  if (opts.view === 'stone') {
    const pick = items.find(s => s.st.id === opts.selected) || items.slice().sort((a, b) => b.r - a.r)[0];
    items = pick ? [Object.assign({}, pick, { x: 0, y: 0, r: 40 })] : [];
  }
  items = items.slice(0, MAXI);
  const S = 1 / 40;
  const inst = items.map(s => {
    const st = s.st, e = LEX[st.mat] || {};
    const kind = st.cut === 'raw' ? rawKind(st.mat) : CUT_KIND[st.cut];
    const r = s.r * S * (st.setting === 'bez' || st.setting === 'flu' ? 0.9 : 1);
    const z = r * (BELOW[kind] != null ? BELOW[kind] : 0.4) + r * 0.08;
    const pal = palette(st, { light: 'day' });
    let absA = absorbOf(pal.base, 1.3), absB = absA;
    if (e.pleo) {
      const ax = Object.keys(e.pleo);
      const col = (k) => (e.pleo[k] && e.pleo[k].color) || pal.base;
      const chosen = st.orient.axis || 'a';
      absA = absorbOf(col(chosen), 1.3);
      absB = absorbOf(col(ax.find(a => a !== chosen) || chosen), 1.3);
    }
    // александрит: его смена цвета — спектральная (поглощение в жёлто-зелёной полосе), и в трёх
    // каналах RGB её не воспроизвести. Поэтому кривая поглощения подобрана под источник:
    // при дневном свете камень пропускает зелёное, при лампе и свече — красное.
    if (e.effect === 'alexandrite') { absA = (opts.light === 'lamp' || opts.light === 'candle') ? [0.22, 1.05, 1.25] : [0.75, 0.32, 0.75]; absB = absA; }
    const opaque = e.optic === 'opaque' ? 1 : e.optic === 'translucent' ? 0.35 : 0;
    const axisAngle = st.orient.axis === 'b' ? Math.PI / 2 : st.orient.axis === 'c' ? Math.PI / 4 : 0;
    let effect = EFFECT[e.effect] || 0;
    if (e.luster === 'pearly') effect = 5;
    const n = e.ri ? (e.ri[0] + e.ri[1]) / 2 : 1.55;
    return {
      pos: [s.x * S, -s.y * S, z, r],
      kind: [kind, st.orient.flip === '↓' ? 1 : 0, axisAngle + (opts.view === 'stone' ? 0 : 0), st.orient.tremble ? 1 : 0],
      absA: [...absA, opaque],
      absB: [...absB, effect],
      opt: [n, (e.dispersion || 0.01) * 0.6, LUSTER[e.luster] || 4, SETCODE[st.setting] != null ? SETCODE[st.setting] : 1],
      base: [...hexRGB(pal.base), 0],
    };
  });
  // металл между камнями: соединения, ободья колец, рельсы канала, ушко
  const caps = [];
  const zOf = (x, y) => { let best = null, d = Infinity; for (const s of L.stones) { const q = Math.hypot(s.x - x, s.y - y); if (q < d) { d = q; best = s; } } return best ? best.r * S * 0.5 : 0.3; };
  const cap = (x1, y1, z1, x2, y2, z2, r) => { if (caps.length < MAXC) caps.push([[x1 * S, -y1 * S, z1, r], [x2 * S, -y2 * S, z2, 0]]); };
  if (opts.view !== 'stone') {
    for (const j of L.joins) {
      const op = j.op || {};
      if (op.kind !== 'join') continue;
      const z = Math.min(zOf(j.x1, j.y1), zOf(j.x2, j.y2));
      if (op.join === '~') {
        const k = Math.max(2, Math.round(Math.hypot(j.x2 - j.x1, j.y2 - j.y1) / 7));
        for (let i = 0; i < k; i++) { const a = i / k, b = (i + 0.85) / k; cap(j.x1 + (j.x2 - j.x1) * a, j.y1 + (j.y2 - j.y1) * a, z + (i % 2 ? 0.02 : -0.02), j.x1 + (j.x2 - j.x1) * b, j.y1 + (j.y2 - j.y1) * b, z, 0.035); }
      } else cap(j.x1, j.y1, z, j.x2, j.y2, z, op.join === '=' || op.join === '=med' ? 0.085 : op.join === '⋈' ? 0.07 : 0.03);
    }
    for (const rg of L.rings) {
      if (rg.kind !== 'ring' && rg.kind !== 'ringOpen') continue;
      const span = rg.kind === 'ring' ? Math.PI * 2 : rg.span, a0 = rg.kind === 'ring' ? 0 : rg.start, k = 40;
      for (let i = 0; i < k; i++) { const a = a0 + span * i / k, b = a0 + span * (i + 1) / k; cap(rg.x + Math.cos(a) * rg.R, rg.y + Math.sin(a) * rg.R, 0.06, rg.x + Math.cos(b) * rg.R, rg.y + Math.sin(b) * rg.R, 0.06, 0.06); }
    }
    for (const g of L.groups) {
      if (g.node.setting !== 'chn') continue;
      const b = g.bbox;
      cap(b.x0 - 6, b.y0 - 3, 0.12, b.x1 + 6, b.y0 - 3, 0.12, 0.07); cap(b.x0 - 6, b.y1 + 3, 0.12, b.x1 + 6, b.y1 + 3, 0.12, 0.07);
    }
    if (u.anchor === '↥') {
      const cx = 0, cy = L.bbox.y0 - 18, R = 9;
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, b = (i + 1) / 16 * Math.PI * 2; caps.push([[(cx + Math.sin(a) * R * 0.7) * S, -(cy - Math.cos(a) * R) * S, 0.08, 0.05], [(cx + Math.sin(b) * R * 0.7) * S, -(cy - Math.cos(b) * R) * S, 0.08, 0]]); }
    }
  }
  const bb = L.bbox;
  const pad = 22 * S;
  const plate = opts.view === 'stone' ? [-2.2, -2.2, 2.2, 2.2] : [bb.x0 * S - pad, -bb.y1 * S - pad, bb.x1 * S + pad, -bb.y0 * S + pad];
  const gr = GROUNDC[u.frame.ground] || GROUNDC.none;
  const size = Math.max(plate[2] - plate[0], plate[3] - plate[1]);
  return { inst, caps, plate, ground: [...gr[0], gr[1]], metal: hexRGB(({ Au: '#d9a93a', Ag: '#c8ccd2', Pt: '#b8bcc0', Cu: '#c98a5a', Ni: '#3a3a40', El: '#d6c27a' })[u.frame.metal]), size, center: [(plate[0] + plate[2]) / 2, (plate[1] + plate[3]) / 2], animated: inst.some(i => i.kind[3] || i.absB[3] === 1) };
}

const cam = { yaw: -0.6, pitch: 0.95, dist: 1 };

export function openVitrine(cv, u, result, opts) {
  canvas = cv;
  if (!gl) {
    gl = cv.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
    if (!gl) return false;
    const T = planeTable();
    const v = compile(gl.VERTEX_SHADER, VS), f = compile(gl.FRAGMENT_SHADER, fs(T.planes.length));
    if (!v || !f) { gl = null; return false; }
    prog = gl.createProgram(); gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); gl = null; return false; }
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['uNC', 'uCapA', 'uCapB', 'uRes', 'uTime', 'uEye', 'uTarget', 'uFov', 'uLight', 'uN', 'uPos', 'uKind', 'uAbsA', 'uAbsB', 'uOpt', 'uBase', 'uPlanes', 'uStart', 'uCount', 'uGround', 'uPlate', 'uMetal']) uni[n] = gl.getUniformLocation(prog, n);
    gl.uniform4fv(uni.uPlanes, new Float32Array(T.planes.flat()));
    gl.uniform1iv(uni.uStart, new Int32Array(T.start));
    gl.uniform1iv(uni.uCount, new Int32Array(T.count));
    wireMouse(cv);
  }
  t0 = performance.now();
  vitrineUpdate(u, result, opts);
  loop();
  return true;
}

export function vitrineUpdate(u, result, opts) {
  if (!gl) return;
  const view = opts.view || (state && state.view) || 'piece';
  state = Object.assign({}, opts, { view, scene: buildScene(u, result, Object.assign({}, opts, { view })) });
  if (opts.info) state.infoEl = opts.info;
  const sc = state.scene;
  cam.dist = sc.size * (view === 'stone' ? 1.3 : 1.25);
  if (state.infoEl) state.infoEl.textContent = view === 'stone' ? 'Лупа: один камень. Поверните плеохроичный камень осью (↺) или смените свет — цвет изменится по физике.' : `Изделие: ${sc.inst.length} камн${sc.inst.length % 10 === 1 && sc.inst.length % 100 !== 11 ? 'ень' : (sc.inst.length % 10 >= 2 && sc.inst.length % 10 <= 4 && (sc.inst.length % 100 < 10 || sc.inst.length % 100 >= 20) ? 'я' : 'ей')}${result.info.stones.length > MAXI ? ` (показаны первые ${MAXI})` : ''}.`;
  dirty = true;
}

export function closeVitrine() { cancelAnimationFrame(raf); raf = 0; }

function loop() {
  cancelAnimationFrame(raf);
  const frame = () => {
    raf = requestAnimationFrame(frame);
    if (!state || !canvas.isConnected || canvas.closest('[hidden]')) return;
    if (!dirty && !state.scene.animated) return;
    draw();
    dirty = false;
  };
  raf = requestAnimationFrame(frame);
}

function draw() {
  const sc = state.scene;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = Math.max(2, Math.floor(canvas.clientWidth * dpr * 0.75)), h = Math.max(2, Math.floor(canvas.clientHeight * dpr * 0.75));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, w, h);
  const n = sc.inst.length;
  const pack = (k, len) => { const a = new Float32Array(MAXI * len); sc.inst.forEach((it, i) => a.set(it[k], i * len)); return a; };
  gl.uniform2f(uni.uRes, w, h);
  gl.uniform1f(uni.uTime, (performance.now() - t0) / 1000);
  const c = sc.center;
  const eye = [c[0] + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist, c[1] + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist, Math.sin(cam.pitch) * cam.dist];
  gl.uniform3fv(uni.uEye, eye);
  gl.uniform3fv(uni.uTarget, [c[0], c[1], 0.2]);
  gl.uniform1f(uni.uFov, 0.8);
  gl.uniform3fv(uni.uLight, LIGHTS[state.light] || LIGHTS.day);
  gl.uniform1i(uni.uN, n);
  gl.uniform4fv(uni.uPos, pack('pos', 4));
  gl.uniform4fv(uni.uKind, pack('kind', 4));
  gl.uniform4fv(uni.uAbsA, pack('absA', 4));
  gl.uniform4fv(uni.uAbsB, pack('absB', 4));
  gl.uniform4fv(uni.uOpt, pack('opt', 4));
  gl.uniform4fv(uni.uBase, pack('base', 4));
  gl.uniform4fv(uni.uGround, sc.ground);
  gl.uniform4fv(uni.uPlate, sc.plate);
  gl.uniform3fv(uni.uMetal, sc.metal);
  const ca = new Float32Array(MAXC * 4), cb = new Float32Array(MAXC * 4);
  sc.caps.forEach((c, i) => { ca.set(c[0], i * 4); cb.set(c[1], i * 4); });
  gl.uniform1i(uni.uNC, sc.caps.length);
  gl.uniform4fv(uni.uCapA, ca); gl.uniform4fv(uni.uCapB, cb);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

function wireMouse(cv) {
  let drag = null;
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    cam.yaw -= (e.clientX - drag.x) * 0.008;
    cam.pitch = Math.max(0.12, Math.min(1.52, cam.pitch + (e.clientY - drag.y) * 0.006));
    drag = { x: e.clientX, y: e.clientY }; dirty = true;
  });
  cv.addEventListener('pointerup', () => { drag = null; cv.style.cursor = 'grab'; });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); cam.dist *= Math.exp(e.deltaY * 0.001); dirty = true; }, { passive: false });
}

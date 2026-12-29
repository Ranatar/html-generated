// Вид изнутри: полноэкранный шейдер-трассировщик. Данные дома — ячейки, грани со склейками, приборы — лежат
// в одной текстуре RGBA32F; луч идёт по ячейке до ближайшей грани или примитива, в проёме переносится склейкой.
// Тот же алгоритм на процессоре — core/trace.js; режим ID выводит номер ячейки, вид попадания и число переходов,
// чтобы сверять картинки.
import * as THREE from 'three';
import { HALF } from '../core/rooms.js';
import { MAX_OPENINGS } from '../core/openings.js';

const FS = 8 + 4 * MAX_OPENINGS; // текселей на грань: плоскость, склейка, сосед, затем по 4 на проём

export const INST_IDS = { line: 1, ring: 2, tri: 3, gyro: 4, cols: 5, sphere: 6, meridian: 7, rail: 8, ladder: 9 };
const W = 512;
const hex = (s) => { const c = new THREE.Color(s); return [c.r, c.g, c.b]; };

export function packHouse(H, inst) {
  const M = H.M, nC = M.cells.length;
  const capsBy = Array.from({ length: nC }, () => []), sphBy = Array.from({ length: nC }, () => []);
  inst.caps.forEach((c) => capsBy[c.cell].push(c));
  inst.spheres.forEach((s) => sphBy[s.cell].push(s));
  const nF = M.cells.reduce((s, c) => s + c.faces.length, 0);
  const nK = inst.caps.length, nS = inst.spheres.length;
  const FB = nC * 8, CB = FB + nF * FS, SB = CB + nK * 3, total = SB + nS * 3;
  const rows = Math.ceil(total / W);
  const data = new Float32Array(W * rows * 4);
  const put = (i, a, b, c, d) => { data.set([a, b, c, d], i * 4); };
  let f0 = 0, k0 = 0, s0 = 0;
  M.cells.forEach((c, ci) => {
    const base = ci * 8, col = hex(H.rooms[ci].color);
    put(base, ...c.o);
    c.B.forEach((r, i) => put(base + 1 + i, ...r));
    put(base + 4, ...col, H.rooms[ci].node ? 1 : 0);
    const lamp = H.rooms[ci].lamp || (H.rooms[ci].node ? [0, 0, 0] : [0, HALF - 0.5, 0]);
    put(base + 5, ...lamp, 0);
    put(base + 6, f0, c.faces.length, k0, capsBy[ci].length);
    put(base + 7, s0, sphBy[ci].length, 0, 0);
    c.faces.forEach((f, fi) => {
      const b = FB + (f0 + fi) * FS;
      put(b, ...f.m, f.h);
      f.A.forEach((r, i) => put(b + 1 + i, ...r, f.b[i]));
      const ops = (f.openings || []).slice(0, MAX_OPENINGS);
      put(b + 4, f.nb, f.back, ops.length, 0);
      ops.forEach((o, k) => {
        const q = b + 8 + 4 * k;
        if (o.type === 1) { put(q, 1, o.r, 0, 0); put(q + 1, ...o.C); }
        // у арки радиус скругления верхних углов — в дробной части вида (2 + rr)
        else { put(q, 2 + Math.min(0.99, o.rr || 0), o.w, o.h, o.k || 0); put(q + 1, ...o.M); put(q + 2, ...o.e); put(q + 3, ...o.u); }
      });
    });
    f0 += c.faces.length;
    capsBy[ci].forEach((cp, i) => {
      const b = CB + (k0 + i) * 3;
      put(b, ...cp.a, cp.r); put(b + 1, ...cp.b, INST_IDS[cp.inst] || 0); put(b + 2, ...hex(cp.color), 0);
    });
    k0 += capsBy[ci].length;
    sphBy[ci].forEach((s, i) => {
      const b = SB + (s0 + i) * 3;
      put(b, ...s.c, s.r); put(b + 1, ...hex(s.color), s.shell ? 1 : 0); put(b + 2, INST_IDS[s.inst] || 0, 0, 0, 0);
    });
    s0 += sphBy[ci].length;
  });
  const tex = new THREE.DataTexture(data, W, rows, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return { tex, FB, CB, SB, capsBy, sphBy };
}

const VERT = `varying vec2 vUv; void main(){ vUv = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG = `
precision highp float; precision highp int;
uniform sampler2D uData;
uniform int uFB, uCB, uSB;
uniform int uCamCell; uniform vec3 uCamPos, uCamR, uCamU, uCamF; uniform float uTanF, uAspect;
uniform int uMask, uMaxCross, uIdMode;
uniform int uAvOn, uAvCell; uniform vec3 uAvFeet, uAvUp, uAvFwd;
uniform int uArOn; uniform vec3 uArPos, uArDir;
uniform int uStOn, uStCell; uniform vec3 uStPos, uStDir;
uniform vec3 uFog; uniform vec2 uYR; uniform float uLines, uDraft, uPix, uLineStep, uRayStep; uniform int uShadows, uRays, uRayCross;
varying vec2 vUv;
vec4 tx(int i){ return texelFetch(uData, ivec2(i - (i / ${W}) * ${W}, i / ${W}), 0); }
float capsule(vec3 ro, vec3 rd, vec3 pa, vec3 pb, float r){
  vec3 ba = pb - pa, oa = ro - pa;
  float baba = dot(ba,ba), bard = dot(ba,rd), baoa = dot(ba,oa), rdoa = dot(rd,oa), oaoa = dot(oa,oa);
  float a = baba - bard*bard, b = baba*rdoa - baoa*bard, c = baba*oaoa - baoa*baoa - r*r*baba, h = b*b - a*c;
  if (h >= 0.0 && abs(a) > 1e-9) {
    float t = (-b - sqrt(h)) / a; float y = baoa + t*bard;
    if (y > 0.0 && y < baba) return t;
    vec3 oc = (y <= 0.0) ? oa : ro - pb;
    b = dot(rd, oc); c = dot(oc, oc) - r*r; h = b*b - c;
    if (h > 0.0) return -b - sqrt(h);
  }
  return -1.0;
}
vec3 capNormal(vec3 p, vec3 a, vec3 b, float r){ vec3 ba = b - a; float t = clamp(dot(p - a, ba) / max(dot(ba,ba),1e-9), 0.0, 1.0); return normalize(p - (a + ba*t)); }
bool masked(int id){ return id > 0 && ((uMask >> id) & 1) == 0; }
// Тень: отрезок от точки до лампы своей комнаты (лампа и точка в одной выпуклой ячейке — переходов не нужно).
float shadowF(vec3 p, vec3 lamp, int ks, int kc, int ss, int sc){
  vec3 L = lamp - p; float d = length(L); vec3 rd = L / max(d, 1e-4);
  vec3 ro = p + rd*0.01;
  for (int i = 0; i < 256; i++) {
    if (i >= kc) break;
    int b = uCB + (ks + i) * 3;
    vec4 k0 = tx(b), k1 = tx(b + 1);
    if (masked(int(k1.w))) continue;
    vec3 ba = k1.xyz - k0.xyz; float u = clamp(dot(lamp - k0.xyz, ba) / max(dot(ba, ba), 1e-9), 0.0, 1.0);
    if (length(lamp - k0.xyz - ba*u) < k0.w + 0.05) continue;
    float t = capsule(ro, rd, k0.xyz, k1.xyz, k0.w);
    if (t > 1e-4 && t < d - 0.02) return 0.35;
  }
  for (int i = 0; i < 64; i++) {
    if (i >= sc) break;
    int b = uSB + (ss + i) * 3;
    vec4 s0 = tx(b), s1 = tx(b + 1), s2 = tx(b + 2);
    if (masked(int(s2.x)) || s1.w > 0.5 || length(lamp - s0.xyz) < s0.w) continue;
    vec3 oc = ro - s0.xyz; float bb = dot(oc, rd), cc = dot(oc, oc) - s0.w*s0.w, h = bb*bb - cc;
    if (h < 0.0) continue;
    float t = -bb - sqrt(h);
    if (t > 1e-4 && t < d - 0.02) return 0.35;
  }
  return 1.0;
}
vec3 lit(vec3 col, vec3 n, vec3 p, vec3 lamp, vec3 rd, float sh){
  vec3 L = lamp - p; float d = length(L); L /= max(d, 1e-4);
  float df = sh * max(dot(n, L), 0.0) / (1.0 + 0.035*d*d);
  float hd = 0.5 + 0.5*max(dot(n, -rd), 0.0);
  return col * (0.34 + 0.75*df) * (0.75 + 0.25*hd);
}
// Световая сетка: прямые, где две координаты ℝ⁴ целые (как core/grid.js). Свечение ширины ~1,5 пикселя
// вокруг ближайшей прямой каждого семейства; кандидаты — целые значения «главной» координаты на отрезке.
vec3 axisCol(int k){ return k == 0 ? vec3(0.95, 0.42, 0.36) : (k == 1 ? vec3(0.95, 0.93, 0.85) : (k == 2 ? vec3(0.4, 0.88, 0.55) : vec3(1.0, 0.7, 0.32))); }
vec3 rayGlow(vec4 o4, vec4 B0, vec4 B1, vec4 B2, vec3 ro, vec3 rd, float L, float total){
  vec3 g = vec3(0.0);
  // шаг решётки: координаты делятся на шаг, расстояния до прямых возвращаются в метры
  float rs = uRayStep; o4 /= rs; B0 /= rs; B1 /= rs; B2 /= rs;
  for (int f = 0; f < 6; f++) {
    int i = f < 3 ? 0 : (f < 5 ? 1 : 2);
    int j = f == 0 ? 1 : (f == 1 ? 2 : (f == 2 ? 3 : (f == 3 ? 2 : 3)));
    vec3 a = vec3(B0[i], B1[i], B2[i]), b = vec3(B0[j], B1[j], B2[j]);
    float aa = dot(a, a), bb = dot(b, b), ab = dot(a, b), det = aa*bb - ab*ab;
    if (aa < 1e-6 || bb < 1e-6 || det < 1e-6) continue;
    vec3 Q = vec3(bb, -ab, aa) / det;
    float X0i = o4[i] + dot(a, ro), X0j = o4[j] + dot(b, ro), vi = dot(a, rd), vj = dot(b, rd);
    bool sw = abs(vj) > abs(vi);
    float p0 = sw ? X0j : X0i, q0 = sw ? X0i : X0j, vp = sw ? vj : vi, vq = sw ? vi : vj;
    float lo = min(p0, p0 + vp*L), hi = max(p0, p0 + vp*L);
    float vQv = Q.x*vi*vi + 2.0*Q.y*vi*vj + Q.z*vj*vj;
    int a0 = int(ceil(lo - 0.05)), a1 = int(floor(hi + 0.05));
    vec3 c = 0.5 * (axisCol(i) + axisCol(j));
    for (int s = 0; s < 24; s++) {
      int av = a0 + s; if (av > a1) break;
      float t = abs(vp) > 1e-9 ? clamp((float(av) - p0) / vp, 0.0, L) : 0.0;
      float bc = floor(q0 + vq*t + 0.5);
      for (int m = -1; m <= 1; m++) {
        float A = float(av), Bv = bc + float(m);
        float dx = X0i - (sw ? Bv : A), dy = X0j - (sw ? A : Bv);
        float tt = vQv > 1e-12 ? clamp(-(Q.x*dx*vi + Q.y*(dx*vj + dy*vi) + Q.z*dy*vj) / vQv, 0.0, L) : 0.0;
        float ex = dx + vi*tt, ey = dy + vj*tt;
        float d2 = max(Q.x*ex*ex + 2.0*Q.y*ex*ey + Q.z*ey*ey, 0.0) * rs * rs;
        float dist = total + tt;
        float w = max(dist * uPix * 1.3, 0.003);
        float k = (0.8*exp(-d2 / (w*w)) + 0.08*exp(-d2 / (16.0*w*w))) * exp(-dist / 9.0) * min(1.0, rs*rs); // гуще решётка — тусклее каждая прямая
        g += k * c;
      }
    }
  }
  return g;
}
void main(){
  vec3 ro = uCamPos;
  vec3 rd = normalize(uCamF + (vUv.x*uTanF*uAspect)*uCamR + (vUv.y*uTanF)*uCamU);
  int cell = uCamCell, entry = -1; float total = 0.0;
  vec3 acc = vec3(0.0), rays = vec3(0.0); float trans = 1.0;
  vec3 col = uFog; int kind = 5, hid = 0, crossN = 0;
  for (int cr = 0; cr <= 64; cr++) {
    if (cr > uMaxCross) break;
    crossN = cr;
    int cb = cell * 8;
    vec4 c6 = tx(cb + 6), c7 = tx(cb + 7);
    int fs = int(c6.x), fc = int(c6.y), ks = int(c6.z), kc = int(c6.w), ss = int(c7.x), sc = int(c7.y);
    float tE = 1e9; int fE = -1;
    for (int i = 0; i < 16; i++) {
      if (i >= fc) break;
      if (i == entry) continue;
      vec4 f0 = tx(uFB + (fs + i) * ${FS});
      float den = dot(f0.xyz, rd);
      if (den > 1e-9) { float t = (f0.w - dot(f0.xyz, ro)) / den; if (t < tE) { tE = t; fE = i; } }
    }
    tE = max(tE, 0.0);
    float tH = tE; int hk = 0, hi = 0; vec3 hn = vec3(0.0), hc = vec3(0.0);
    for (int i = 0; i < 256; i++) {
      if (i >= kc) break;
      int b = uCB + (ks + i) * 3;
      vec4 k0 = tx(b), k1 = tx(b + 1);
      if (masked(int(k1.w))) continue;
      float t = capsule(ro, rd, k0.xyz, k1.xyz, k0.w);
      if (t > 1e-5 && t < tH) { tH = t; hk = 2; hi = ks + i; hn = capNormal(ro + rd*t, k0.xyz, k1.xyz, k0.w); hc = tx(b + 2).rgb; }
    }
    for (int i = 0; i < 64; i++) {
      if (i >= sc) break;
      int b = uSB + (ss + i) * 3;
      vec4 s0 = tx(b), s1 = tx(b + 1), s2 = tx(b + 2);
      if (masked(int(s2.x)) || s1.w > 0.5) continue;
      vec3 oc = ro - s0.xyz; float bb = dot(oc, rd), cc = dot(oc, oc) - s0.w*s0.w, h = bb*bb - cc;
      if (h < 0.0) continue;
      float t = -bb - sqrt(h);
      if (t > 1e-5 && t < tH) { tH = t; hk = 3; hi = ss + i; hn = normalize(ro + rd*t - s0.xyz); hc = s1.rgb; }
    }
    if (uAvOn == 1 && cell == uAvCell) {
      vec3 sh = uAvFeet + uAvUp*1.38, hd = uAvFeet + uAvUp*1.68;
      float t = capsule(ro, rd, uAvFeet + uAvUp*0.25, sh, 0.24);
      if (t > 1e-5 && t < tH && total + t > 0.6) { tH = t; hk = 4; hn = capNormal(ro + rd*t, uAvFeet + uAvUp*0.25, sh, 0.24); hc = vec3(0.55, 0.62, 0.78); }
      t = capsule(ro, rd, hd, hd + uAvFwd*0.12, 0.13);
      if (t > 1e-5 && t < tH && total + t > 0.6) { tH = t; hk = 4; hn = capNormal(ro + rd*t, hd, hd + uAvFwd*0.12, 0.13); hc = vec3(0.86, 0.74, 0.62); }
    }
    // стрелка-гироскоп: в руках (в ячейке посетителя) или на подставке (в Юге)
    for (int a = 0; a < 2; a++) {
      bool on = a == 0 ? (uArOn == 1 && cell == uAvCell) : (uStOn == 1 && cell == uStCell);
      if (!on || masked(4)) continue;
      vec3 p0 = a == 0 ? uArPos : uStPos - uStDir*0.29, dr = a == 0 ? uArDir : uStDir;
      float lim = a == 0 ? 0.15 : 0.0;
      float t = capsule(ro, rd, p0, p0 + dr*0.45, 0.025);
      if (t > 1e-5 && t < tH && total + t > lim) { tH = t; hk = 2; hi = -2; hn = capNormal(ro + rd*t, p0, p0 + dr*0.45, 0.025); hc = vec3(1.0, 0.85, 0.45); }
      t = capsule(ro, rd, p0 + dr*0.45, p0 + dr*0.58, 0.05);
      if (t > 1e-5 && t < tH && total + t > lim) { tH = t; hk = 2; hi = -2; hn = capNormal(ro + rd*t, p0 + dr*0.45, p0 + dr*0.58, 0.05); hc = vec3(1.0, 0.55, 0.3); }
    }
    // прозрачные оболочки (сфера у вершины)
    for (int i = 0; i < 64; i++) {
      if (i >= sc) break;
      int b = uSB + (ss + i) * 3;
      vec4 s0 = tx(b), s1 = tx(b + 1), s2 = tx(b + 2);
      if (masked(int(s2.x)) || s1.w < 0.5) continue;
      vec3 oc = ro - s0.xyz; float bb = dot(oc, rd), cc = dot(oc, oc) - s0.w*s0.w, h = bb*bb - cc;
      if (h < 0.0) continue;
      float sq = sqrt(h);
      for (int j = 0; j < 2; j++) {
        float t = -bb + (j == 0 ? -sq : sq);
        if (t > 1e-5 && t < tH) {
          vec3 n = normalize(ro + rd*t - s0.xyz);
          float rim = 1.0 - abs(dot(n, rd));
          acc += trans * s1.rgb * (0.10 + 0.35*rim*rim);
          trans *= 0.9;
        }
      }
    }
    vec4 o4 = tx(cb), B0 = tx(cb + 1), B1 = tx(cb + 2), B2 = tx(cb + 3);
    vec3 lamp = tx(cb + 5).xyz, rc = tx(cb + 4).rgb;
    if (uRays == 1 && cr <= uRayCross) rays += trans * rayGlow(o4, B0, B1, B2, ro, rd, hk > 0 ? tH : tE, total);
    if (hk > 0) {
      vec3 p = ro + rd*tH;
      col = lit(hc, hn, p, lamp, rd, uShadows == 1 ? shadowF(p + hn*0.002, lamp, ks, kc, ss, sc) : 1.0);
      if (hk == 2 || hk == 3) col += hc * 0.25;
      kind = hk; hid = hi; total += tH;
      break;
    }
    vec3 q = ro + rd*tE; total += tE;
    if (fE < 0) { kind = 5; break; }
    int fb = uFB + (fs + fE) * ${FS};
    vec4 f4 = tx(fb + 4), f0 = tx(fb);
    vec4 X = o4 + B0*q.x + B1*q.y + B2*q.z;
    // проёмы грани: круг |X − C| < r или арка |s − k·t| < w, t < h (в координатах ℝ⁴)
    bool pass = false;
    float frame = 9.0;
    for (int k = 0; k < ${MAX_OPENINGS}; k++) {
      if (k >= int(f4.z)) break;
      int ob = fb + 8 + 4*k;
      vec4 oh = tx(ob), oC = tx(ob + 1);
      if (int(oh.x) == 1) {
        float dh = length(X - oC);
        pass = pass || dh < oh.y;
        frame = min(frame, abs(dh - oh.y));
      } else {
        vec4 d = X - oC;
        float tt = dot(d, tx(ob + 3)), a = abs(dot(d, tx(ob + 2)) - oh.w*tt), rr = oh.x - 2.0;
        bool inA = a < oh.y && tt < oh.z;
        if (inA && rr > 0.0 && a > oh.y - rr && tt > oh.z - rr) inA = length(vec2(a - oh.y + rr, tt - oh.z + rr)) < rr;
        pass = pass || inA;
        frame = min(frame, min(abs(a - oh.y) + max(tt - oh.z, 0.0), abs(tt - oh.z) + max(a - oh.y, 0.0)));
      }
    }
    if (!pass || cr == uMaxCross) {
      kind = cr == uMaxCross ? 5 : 1; hid = fE;
      if (kind == 5) break;
      // координатные обои
      float yb = clamp((X.y - uYR.x) / (uYR.y - uYR.x), 0.0, 1.0);
      vec3 base = rc * (0.55 + 0.45*yb);
      if (uDraft > 0.5) base = mix(vec3(0.97, 0.95, 0.9), rc, 0.35) * (0.85 + 0.15*yb);
      vec3 lc[4]; lc[0] = vec3(0.92, 0.38, 0.32); lc[1] = vec3(0.95, 0.92, 0.82); lc[2] = vec3(0.36, 0.82, 0.5);
      lc[3] = X.w > 0.02 ? vec3(1.0, 0.72, 0.28) : (X.w < -0.02 ? vec3(0.42, 0.6, 1.0) : vec3(1.0));
      if (uLines > 0.5) {
        vec3 nf = f0.xyz;
        float wWorld = total * uPix / max(abs(dot(nf, rd)), 0.12);
        for (int k = 0; k < 4; k++) {
          vec3 gk = vec3(B0[k], B1[k], B2[k]);
          float rate = length(gk - dot(gk, nf) * nf);
          if (rate < 1e-4) continue;
          float lw = max(wWorld * rate, 1e-4) / uLineStep;
          float xk = X[k] / uLineStep;
          float d = abs(fract(xk + 0.5) - 0.5);
          float wgt = abs(xk) < 0.02 ? 2.0 : 1.0;
          float line = 1.0 - smoothstep(0.45 * lw * wgt, 1.4 * lw * wgt, d);
          base = mix(base, lc[k], line * 0.85 * clamp(0.3 / lw, 0.0, 1.0));
        }
      }
      if (frame < 0.06) base *= 0.55;
      col = lit(base, -f0.xyz, q, lamp, rd, uShadows == 1 ? shadowF(q - f0.xyz*0.002, lamp, ks, kc, ss, sc) : 1.0);
      break;
    }
    vec4 A0 = tx(fb + 1), A1 = tx(fb + 2), A2 = tx(fb + 3);
    ro = vec3(dot(A0.xyz, q) + A0.w, dot(A1.xyz, q) + A1.w, dot(A2.xyz, q) + A2.w);
    rd = normalize(vec3(dot(A0.xyz, rd), dot(A1.xyz, rd), dot(A2.xyz, rd)));
    cell = int(f4.x); entry = int(f4.y);
  }
  if (uIdMode == 1) {
    gl_FragColor = vec4(float(cell - (cell / 256) * 256) / 255.0, float(kind) / 255.0, float(hid < 0 ? 255 : hid - (hid / 256) * 256) / 255.0, float(crossN) / 255.0);
    return;
  }
  float fogK = 1.0 - exp(-total / 45.0);
  col = mix(col, uFog, fogK);
  col = col * trans + acc;
  if (uRays == 1) { rays = min(rays, vec3(0.9)); col = uDraft > 0.5 ? col * (1.0 - clamp(rays * 0.7, 0.0, 0.85)) : col + rays * (1.0 - 0.45*col); }
  gl_FragColor = vec4(pow(col, vec3(1.0 / 1.1)), 1.0);
}`;

export function createInsideRenderer(canvas, H0, inst0) {
  let H = H0, inst = inst0;
  const gl2 = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
  if (!gl2) throw new Error('Нужен WebGL2');
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl2, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  const pack = packHouse(H, inst);
  const uniforms = {
    uData: { value: pack.tex }, uFB: { value: pack.FB }, uCB: { value: pack.CB }, uSB: { value: pack.SB },
    uCamCell: { value: 0 }, uCamPos: { value: new THREE.Vector3() }, uCamR: { value: new THREE.Vector3() }, uCamU: { value: new THREE.Vector3() }, uCamF: { value: new THREE.Vector3() },
    uTanF: { value: Math.tan(0.6) }, uAspect: { value: 1 },
    uMask: { value: 0x3fe }, uMaxCross: { value: 32 }, uIdMode: { value: 0 },
    uAvOn: { value: 1 }, uAvCell: { value: 0 }, uAvFeet: { value: new THREE.Vector3() }, uAvUp: { value: new THREE.Vector3(0, 1, 0) }, uAvFwd: { value: new THREE.Vector3(1, 0, 0) },
    uArOn: { value: 0 }, uArPos: { value: new THREE.Vector3() }, uArDir: { value: new THREE.Vector3(1, 0, 0) },
    uStOn: { value: 0 }, uStCell: { value: 0 }, uStPos: { value: new THREE.Vector3() }, uStDir: { value: new THREE.Vector3(1, 0, 0) },
    uYR: { value: new THREE.Vector2(...(H.yRange || [-HALF, HALF])) }, uShadows: { value: 1 }, uRays: { value: 0 }, uRayCross: { value: 8 }, uFog: { value: new THREE.Color('#05060d') }, uLines: { value: 1 }, uDraft: { value: 0 }, uPix: { value: 0.002 }, uLineStep: { value: 1 }, uRayStep: { value: 1 },
  };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, depthTest: false, depthWrite: false });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene(); scene.add(mesh);
  const cam = new THREE.Camera();
  let scaleK = 1;
  const set3 = (u, v) => u.value.set(v[0], v[1], v[2]);
  return {
    renderer, uniforms,
    setScale(k) { scaleK = k; },
    // другой дом: новая текстура данных
    setHouse(H1, inst1) {
      H = H1; inst = inst1;
      const p = packHouse(H, inst);
      uniforms.uData.value.dispose();
      uniforms.uData.value = p.tex; uniforms.uFB.value = p.FB; uniforms.uCB.value = p.CB; uniforms.uSB.value = p.SB;
      uniforms.uYR.value.set(...(H.yRange || [-HALF, HALF]));
    },
    setView(camera, avatar, arrow, stand) {
      uniforms.uCamCell.value = camera.cell; set3(uniforms.uCamPos, camera.pos); set3(uniforms.uCamR, camera.right); set3(uniforms.uCamU, camera.up); set3(uniforms.uCamF, camera.fwd);
      uniforms.uTanF.value = Math.tan((camera.fov || 1.2) / 2);
      if (avatar) { uniforms.uAvOn.value = 1; uniforms.uAvCell.value = avatar.cell; set3(uniforms.uAvFeet, avatar.feet); set3(uniforms.uAvUp, avatar.up); set3(uniforms.uAvFwd, avatar.fwd); } else uniforms.uAvOn.value = 0;
      if (arrow) { uniforms.uArOn.value = 1; set3(uniforms.uArPos, arrow.pos); set3(uniforms.uArDir, arrow.dir); } else uniforms.uArOn.value = 0;
      if (stand) { uniforms.uStOn.value = 1; uniforms.uStCell.value = stand.cell; set3(uniforms.uStPos, stand.pos); set3(uniforms.uStDir, stand.dir); } else uniforms.uStOn.value = 0;
    },
    render() {
      const w = Math.max(16, Math.round(canvas.clientWidth * scaleK)), h = Math.max(16, Math.round(canvas.clientHeight * scaleK));
      if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
      uniforms.uAspect.value = w / h;
      uniforms.uPix.value = 2 * uniforms.uTanF.value / h;
      renderer.render(scene, cam);
    },
    // Картинка ID (RGBA8) размера w×h — для сверки с процессорным эталоном.
    renderIds(w, h) {
      const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat });
      uniforms.uIdMode.value = 1; uniforms.uAspect.value = w / h;
      renderer.setRenderTarget(rt); renderer.render(scene, cam);
      const buf = new Uint8Array(w * h * 4);
      renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf);
      renderer.setRenderTarget(null); uniforms.uIdMode.value = 0; rt.dispose();
      return buf;
    },
  };
}

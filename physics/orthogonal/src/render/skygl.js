// Небо на видеокарте. Та же физика, что в core/optics.js и core/sky.js, но целиком в шейдерах:
// каждый отрезок цветового следа (звезда × соседние отсчёты длины волны × корень) — одна вершина пары,
// вершинный шейдер сам решает квадратное уравнение светового конуса, отбирает корень по знаку t,
// считает якобиан яркости и проекцию. Свет копится сложением в буфере RGBA16F, потом тонмэппинг.
// Звёзды — экземпляры (instancing), поэтому кадр — несколько вызовов отрисовки на всё небо.
import { program, target, bindTex, pass, FULL_VS } from './gl.js';
import { rotationTN } from '../core/metric.js';
import { J_MAX } from '../core/sky.js';

const MAXS = 96;

const SEG_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aSeg;      // (номер отрезка, конец 0/1, корень 0/1)
layout(location = 1) in vec4 aX0;       // экземпляр: начальное событие
layout(location = 2) in vec4 aU;        // экземпляр: направление мировой линии
layout(location = 3) in vec2 aLumRev;   // светимость, обращённость
uniform mat4 uRot;
uniform float uV[${MAXS}];
uniform vec4 uSmp[${MAXS}];             // rgb линейного света и вес спектра
uniform int uN;
uniform float uW, uH, uFov, uExposure, uOnlyRev, uPoints;
uniform int uProj;
out vec3 vCol;
out float vOk;

// событие испускания для отсчёта i и корня r; ok = 0, если его нет
bool event(vec4 X0, vec4 U, float v, float root, float rev, out vec3 pos, out float r, out float j) {
  float v2 = v * v;
  float A = dot(U.yzw, U.yzw) - v2 * U.x * U.x;
  float B = 2.0 * (dot(X0.yzw, U.yzw) - v2 * X0.x * U.x);
  float C = dot(X0.yzw, X0.yzw) - v2 * X0.x * X0.x;
  float s;
  if (abs(A) < 1e-9 * (1.0 + abs(B) + abs(C))) {
    if (root > 0.5 || abs(B) < 1e-12) return false;
    s = -C / B;
  } else {
    float D = B * B - 4.0 * A * C;
    if (D < 0.0) return false;
    float sq = sqrt(D);
    float q = -0.5 * (B + (B >= 0.0 ? sq : -sq));
    float r1 = q / A, r2 = abs(q) > 1e-12 ? C / q : r1;
    float lo = min(r1, r2), hi = max(r1, r2);
    if (root > 0.5 && hi - lo < 1e-9) return false;
    s = root > 0.5 ? hi : lo;
  }
  float t = X0.x + U.x * s;
  if (rev > 0.5 ? t <= 1e-9 : t >= -1e-9) return false;
  pos = X0.yzw + U.yzw * s;
  r = length(pos);
  if (r < 1e-9) return false;
  float den = dot(pos, U.yzw) + v * r * U.x;
  j = abs(den) > 1e-12 ? abs(v * r / den) : 1e9;
  return true;
}
bool proj(vec3 d, out vec2 P) {
  if (uProj == 0) {
    if (d.z <= 1e-6) return false;
    float f = (uW * 0.5) / tan(uFov * 0.5);
    P = vec2(uW * 0.5 + f * d.x / d.z, uH * 0.5 - f * d.y / d.z);
    return true;
  }
  float lon = atan(d.x, d.z), lat = asin(clamp(d.y, -1.0, 1.0));
  P = vec2(uW * 0.5 + lon / 3.14159265 * (uW * 0.5), uH * 0.5 - lat / 1.5707963 * (uH * 0.5));
  return true;
}
bool sampleAt(int i, vec4 X0, vec4 U, float lum, float rev, out vec2 P, out vec3 col) {
  vec3 pos; float r, j;
  if (!event(X0, U, uV[i], aSeg.z, rev, pos, r, j)) return false;
  if (!proj(pos / r, P)) return false;
  float amp = uExposure * lum * uSmp[i].w * min(${J_MAX.toFixed(1)}, j) / (r * r);
  col = uSmp[i].rgb * amp;
  return true;
}
void main() {
  vOk = 0.0; vCol = vec3(0.0);
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 1.0;
  if (abs(aLumRev.y - uOnlyRev) > 0.5) return;
  int i = int(aSeg.x);
  if (i + 1 >= uN) return;
  vec4 X0 = uRot * aX0, U = uRot * aU;
  vec2 P0, P1; vec3 c0, c1;
  if (!sampleAt(i, X0, U, aLumRev.x, aLumRev.y, P0, c0)) return;
  if (!sampleAt(i + 1, X0, U, aLumRev.x, aLumRev.y, P1, c1)) return;
  vec2 d = P1 - P0;
  if (abs(d.x) > uW / 3.0 || abs(d.y) > uH / 3.0) return;
  float len = length(d);
  float pix = max(abs(d.x), abs(d.y)); // столько пикселей закрашивает линия: свет делится на них
  vec2 P;
  if (uPoints > 0.5) {
    // короткий отрезок — точкой в середине с полным светом отрезка
    if (len >= 1.5 || aSeg.y > 0.5) return;
    P = 0.5 * (P0 + P1); vCol = 0.5 * (c0 + c1);
  } else {
    if (len < 1.5) return;
    P = aSeg.y > 0.5 ? P1 : P0; vCol = (aSeg.y > 0.5 ? c1 : c0) / max(pix, 1.0);
  }
  vOk = 1.0;
  gl_Position = vec4(P.x / uW * 2.0 - 1.0, 1.0 - P.y / uH * 2.0, 0.0, 1.0);
}`;
const SEG_FS = `#version 300 es
precision highp float;
in vec3 vCol; in float vOk;
out vec4 o;
void main() { if (vOk < 0.999) discard; o = vec4(vCol, 1.0); }`;

const TONE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uImg, uNeg;
uniform float uGain, uBg, uHasNeg, uDraft;
out vec4 o;
float srgb(float u) { return u <= 0.0031308 ? 12.92 * u : 1.055 * pow(u, 1.0 / 2.4) - 0.055; }
void main() {
  vec2 uv = vUv;
  vec3 L = uGain * texture(uImg, uv).rgb;
  if (uHasNeg > 0.5) L += uBg * exp(-20.0 * uGain * texture(uNeg, uv).rgb);
  vec3 u = 1.0 - exp(-L);
  vec3 c = vec3(srgb(u.r), srgb(u.g), srgb(u.b));
  if (uDraft > 0.5) {
    float m = max(c.r, max(c.g, c.b));
    vec3 paper = vec3(251.0, 249.0, 242.0) / 255.0;
    c = m <= 0.0 ? paper : mix(paper, c / m * 0.8, min(1.0, m * 1.3));
  }
  o = vec4(c, 1.0);
}`;

export function createSkyGL(g) {
  const seg = program(g, SEG_VS, SEG_FS), tone = program(g, FULL_VS, TONE_FS);
  const vao = g.createVertexArray(), geo = g.createBuffer(), inst = g.createBuffer();
  let nSeg = 0, nInst = 0, acc = null, neg = null, accW = 0, accH = 0, srcKey = null;
  function geometry(n) {
    // для каждого отрезка i и корня r — две вершины (концы)
    const a = [];
    for (let r = 0; r < 2; r++) for (let i = 0; i < n - 1; i++) { a.push(i, 0, r, i, 1, r); }
    g.bindVertexArray(vao);
    g.bindBuffer(g.ARRAY_BUFFER, geo); g.bufferData(g.ARRAY_BUFFER, new Float32Array(a), g.STATIC_DRAW);
    g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, 12, 0); g.vertexAttribDivisor(0, 0);
    nSeg = n;
  }
  function setSources(sources, key) {
    if (key === srcKey) return;
    srcKey = key;
    const d = new Float32Array(sources.length * 10);
    sources.forEach((s, k) => { d.set(s.X0, k * 10); d.set(s.U, k * 10 + 4); d[k * 10 + 8] = s.lum; d[k * 10 + 9] = s.kind === 'rev' ? 1 : 0; });
    g.bindVertexArray(vao);
    g.bindBuffer(g.ARRAY_BUFFER, inst); g.bufferData(g.ARRAY_BUFFER, d, g.STATIC_DRAW);
    g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 4, g.FLOAT, false, 40, 0); g.vertexAttribDivisor(1, 1);
    g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 4, g.FLOAT, false, 40, 16); g.vertexAttribDivisor(2, 1);
    g.enableVertexAttribArray(3); g.vertexAttribPointer(3, 2, g.FLOAT, false, 40, 32); g.vertexAttribDivisor(3, 1);
    nInst = sources.length;
  }
  // p: { W, H, a (радианы), smp (samples()), proj: 'persp' | 'eq', fov, exposure, gain, bg, rev (есть ли обращённые), draft }
  function render(p) {
    const n = Math.min(MAXS, p.smp.list.length);
    if (n !== nSeg) geometry(n);
    if (!acc || accW !== p.W || accH !== p.H) {
      acc = target(g, p.W, p.H, 'RGBA16F'); neg = target(g, p.W, p.H, 'RGBA16F'); accW = p.W; accH = p.H;
    }
    const rot = rotationTN(p.a, [0, 0, 1]), M = new Float32Array(16);
    for (let c = 0; c < 4; c++) { const e = [0, 0, 0, 0]; e[c] = 1; const v = rot(e); for (let r = 0; r < 4; r++) M[c * 4 + r] = v[r]; }
    const V = new Float32Array(MAXS), S = new Float32Array(MAXS * 4);
    p.smp.list.slice(0, n).forEach((s, i) => { V[i] = s.v; S.set([s.rgb[0], s.rgb[1], s.rgb[2], s.w], i * 4); });
    g.useProgram(seg.p);
    g.uniformMatrix4fv(seg.u.uRot, false, M); g.uniform1fv(seg.u.uV, V); g.uniform4fv(seg.u.uSmp, S); g.uniform1i(seg.u.uN, n);
    g.uniform1f(seg.u.uW, p.W); g.uniform1f(seg.u.uH, p.H); g.uniform1f(seg.u.uFov, p.fov); g.uniform1f(seg.u.uExposure, p.exposure);
    g.uniform1i(seg.u.uProj, p.proj === 'persp' ? 0 : 1);
    g.bindVertexArray(vao);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE);
    for (const [tg, rev] of [[acc, 0], [neg, 1]]) {
      g.bindFramebuffer(g.FRAMEBUFFER, tg.fb); g.viewport(0, 0, p.W, p.H);
      g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
      if (rev && !p.rev) continue;
      g.uniform1f(seg.u.uOnlyRev, rev);
      g.uniform1f(seg.u.uPoints, 0); g.drawArraysInstanced(g.LINES, 0, 4 * (n - 1), nInst);
      g.uniform1f(seg.u.uPoints, 1); g.drawArraysInstanced(g.POINTS, 0, 4 * (n - 1), nInst);
    }
    g.disable(g.BLEND);
    g.bindVertexArray(null);
    const cv = g.canvas; if (cv.width !== p.W || cv.height !== p.H) { cv.width = p.W; cv.height = p.H; }
    pass(g, tone, null, (pr) => {
      bindTex(g, pr, 'uImg', acc, 0); bindTex(g, pr, 'uNeg', neg, 1);
      g.uniform1f(pr.u.uGain, p.gain); g.uniform1f(pr.u.uBg, p.bg); g.uniform1f(pr.u.uHasNeg, p.rev ? 1 : 0); g.uniform1f(pr.u.uDraft, p.draft ? 1 : 0);
    });
    return g.canvas;
  }
  // линейный свет для проверки против процессорного пути
  function readLinear() {
    const out = new Float32Array(accW * accH * 4);
    g.bindFramebuffer(g.FRAMEBUFFER, acc.fb); g.readPixels(0, 0, accW, accH, g.RGBA, g.FLOAT, out); g.bindFramebuffer(g.FRAMEBUFFER, null);
    return { w: accW, h: accH, data: out };
  }
  return { setSources, render, readLinear };
}

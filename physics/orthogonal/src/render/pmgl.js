// Трёхмерная модель «сетка — частицы» на видеокарте: тот же счёт, что core/pm3d.js, но N³ частиц и сетка N³
// живут в текстурах. Объём N³ разложен по плоскому атласу: слой z — плитка N×N, восемь плиток в ряд
// (атлас 8N × N²/8). Частица i (в порядке сетки начальных условий) лежит в текселе i того же размера.
// Шаг: облако в ячейке — точки с аддитивным смешением; прямое БПФ по трём осям (проходы Стокхэма);
// уравнение Пуассона и градиент в спектре; обратное БПФ трёх компонент ускорения (две комплексные в текселе);
// скорости и положения частиц — по проходу на тексель. Фон a(τ) считается на процессоре, как в pm3d.js.
import { program, target, bindTex, pass, FULL_VS } from './gl.js';
import { initial } from '../core/pm3d.js';
import { rhs } from '../core/cosmos.js';

const ATLAS = `
uniform float uN;
ivec3 cellOf(ivec2 p) { int N = int(uN); return ivec3(p.x % N, p.y % N, (p.y / N) * 8 + p.x / N); }
ivec2 pixOf(ivec3 c) { int N = int(uN); return ivec2(c.x + (c.z % 8) * N, c.y + (c.z / 8) * N); }
`;
const HEAD = '#version 300 es\nprecision highp float;\nprecision highp int;\n';
const FFT_FS = HEAD + ATLAS + `
uniform sampler2D uIn; uniform float uSub, uSign; uniform int uAxis; out vec4 o;
vec2 cm(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); ivec3 c = cellOf(p);
  int idx = uAxis == 0 ? c.x : (uAxis == 1 ? c.y : c.z);
  float half_ = uSub * 0.5, fi = float(idx);
  int even = int(floor(fi / uSub) * half_ + mod(fi, half_)), odd = even + int(uN * 0.5);
  ivec3 ce = c, co = c;
  if (uAxis == 0) { ce.x = even; co.x = odd; } else if (uAxis == 1) { ce.y = even; co.y = odd; } else { ce.z = even; co.z = odd; }
  vec4 e = texelFetch(uIn, pixOf(ce), 0), d = texelFetch(uIn, pixOf(co), 0);
  float ang = uSign * 6.283185307179586 * fi / uSub;
  vec2 tw = vec2(cos(ang), sin(ang));
  o = vec4(e.xy + cm(tw, d.xy), e.zw + cm(tw, d.zw));
}`;
const DEP_VS = HEAD + ATLAS + `
uniform sampler2D uPos; uniform vec2 uA; out float vW;
void main() {
  int id = gl_VertexID, pid = id >> 3, k = id & 7, W = int(uA.x);
  vec3 x = texelFetch(uPos, ivec2(pid % W, pid / W), 0).xyz;
  vec3 gp = x * uN - 0.5, i0 = floor(gp), f = gp - i0;
  ivec3 d = ivec3(k & 1, (k >> 1) & 1, (k >> 2) & 1);
  vec3 w3 = mix(1.0 - f, f, vec3(d));
  vW = w3.x * w3.y * w3.z;
  int N = int(uN);
  ivec3 c = (ivec3(i0) + d + N) % N;
  gl_Position = vec4((vec2(pixOf(c)) + 0.5) / uA * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = 1.0;
}`;
const ONE_FS = HEAD + 'in float vW; out vec4 o; void main() { o = vec4(vW, 0.0, 0.0, 0.0); }';
const POISSON_FS = HEAD + ATLAS + `
uniform sampler2D uF; uniform float uG; uniform int uPart; out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); ivec3 c = cellOf(p); int N = int(uN);
  vec3 k = 6.283185307179586 * vec3(c.x < N / 2 ? c.x : c.x - N, c.y < N / 2 ? c.y : c.y - N, c.z < N / 2 ? c.z : c.z - N);
  float k2 = dot(k, k);
  if (k2 == 0.0) { o = vec4(0.0); return; }
  vec2 dk = texelFetch(uF, p, 0).xy;
  float ar = -uG * dk.x / k2, ai = -uG * dk.y / k2;
  o = uPart == 0 ? vec4(k.x * ai, -k.x * ar, k.y * ai, -k.y * ar) : vec4(k.z * ai, -k.z * ar, 0.0, 0.0);
}`;
const VEL_FS = HEAD + ATLAS + `
uniform sampler2D uPos, uVel, uG1, uG2; uniform float uDt, uH, uScale; out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec3 x = texelFetch(uPos, p, 0).xyz, v = texelFetch(uVel, p, 0).xyz;
  vec3 gp = x * uN - 0.5, i0 = floor(gp), f = gp - i0, acc = vec3(0.0);
  int N = int(uN);
  for (int k = 0; k < 8; k++) {
    ivec3 d = ivec3(k & 1, (k >> 1) & 1, (k >> 2) & 1);
    vec3 w3 = mix(1.0 - f, f, vec3(d));
    ivec2 q = pixOf((ivec3(i0) + d + N) % N);
    vec4 a = texelFetch(uG1, q, 0), b = texelFetch(uG2, q, 0);
    acc += w3.x * w3.y * w3.z * vec3(a.x, a.z, b.x);
  }
  o = vec4(v + uDt * (acc * uScale - 2.0 * uH * v), 0.0);
}`;
const POS_FS = HEAD + `
uniform sampler2D uPos, uVel; uniform float uDt; out vec4 o;
void main() { ivec2 p = ivec2(gl_FragCoord.xy); o = vec4(fract(texelFetch(uPos, p, 0).xyz + uDt * texelFetch(uVel, p, 0).xyz), 0.0); }`;
const PROJ_VS = HEAD + `
uniform sampler2D uPos; uniform float uImg, uW;
void main() {
  int id = gl_VertexID, W = int(uW);
  vec3 x = texelFetch(uPos, ivec2(id % W, id / W), 0).xyz;
  vec2 ij = mod(floor(x.xy * uImg), uImg);
  gl_Position = vec4((ij + 0.5) / uImg * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = 1.0;
}`;
const PROJ_FS = HEAD + 'out vec4 o; void main() { o = vec4(1.0, 0.0, 0.0, 0.0); }';
const SQ_FS = HEAD + 'uniform sampler2D uIn; out vec4 o; void main() { float r = texelFetch(uIn, ivec2(gl_FragCoord.xy), 0).x - 1.0; o = vec4(r * r, 0.0, 0.0, 0.0); }';
const SUM_FS = HEAD + `
uniform sampler2D uIn; out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) * 2, s = textureSize(uIn, 0); float a = 0.0;
  for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) { ivec2 q = p + ivec2(i, j); if (q.x < s.x && q.y < s.y) a += texelFetch(uIn, q, 0).x; }
  o = vec4(a, 0.0, 0.0, 0.0);
}`;

export function createPMGL(g, N) {
  if (N < 8 || (N & (N - 1))) throw new Error('N — степень двойки ≥ 8');
  const AW = N * 8, AH = N * N / 8, M = N * N * N;
  const P = {
    fft: program(g, FULL_VS, FFT_FS), dep: program(g, DEP_VS, ONE_FS), poisson: program(g, FULL_VS, POISSON_FS),
    vel: program(g, FULL_VS, VEL_FS), pos: program(g, FULL_VS, POS_FS), proj: program(g, PROJ_VS, PROJ_FS),
    sq: program(g, FULL_VS, SQ_FS), sum: program(g, FULL_VS, SUM_FS),
  };
  const vao = g.createVertexArray();
  const blendFmt = g.floatBlend ? 'RGBA32F' : 'RGBA16F';
  const rho = target(g, AW, AH, blendFmt);
  const A = [target(g, AW, AH), target(g, AW, AH)];          // для прямого БПФ плотности
  const G1 = [target(g, AW, AH), target(g, AW, AH)], G2 = [target(g, AW, AH), target(g, AW, AH)];
  const red = []; { let w = AW, h = AH; while (w > 1 || h > 1) { w = Math.max(1, Math.ceil(w / 2)); h = Math.max(1, Math.ceil(h / 2)); red.push(target(g, w, h)); } }
  const sq = target(g, AW, AH);
  const projs = new Map();
  const at = (pr) => g.uniform1f(pr.u.uN, N);

  // БПФ по трём осям: читает src, пишет попеременно в два буфера bufs (src может быть одним из них).
  function fft3(src, bufs, sign) {
    let a = src, b = src === bufs[0] ? bufs[1] : bufs[0];
    for (const axis of [0, 1, 2]) for (let sub = 2; sub <= N; sub *= 2) {
      pass(g, P.fft, b, (pr) => { bindTex(g, pr, 'uIn', a, 0); at(pr); g.uniform1f(pr.u.uSub, sub); g.uniform1f(pr.u.uSign, sign); g.uniform1i(pr.u.uAxis, axis); });
      a = b; b = a === bufs[0] ? bufs[1] : bufs[0];
    }
    return a;
  }
  function deposit(posT) {
    g.bindFramebuffer(g.FRAMEBUFFER, rho.fb); g.viewport(0, 0, AW, AH);
    g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    g.useProgram(P.dep.p); bindTex(g, P.dep, 'uPos', posT, 0); at(P.dep); g.uniform2f(P.dep.u.uA, AW, AH);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.blendEquation(g.FUNC_ADD);
    g.drawArrays(g.POINTS, 0, 8 * M);
    g.disable(g.BLEND);
  }
  function readOne(t) { const out = new Float32Array(4); g.bindFramebuffer(g.FRAMEBUFFER, t.fb); g.readPixels(0, 0, 1, 1, g.RGBA, g.FLOAT, out); return out[0]; }
  function rms() {
    pass(g, P.sq, sq, (pr) => bindTex(g, pr, 'uIn', rho, 0));
    let src = sq; for (const r of red) { pass(g, P.sum, r, (pr) => bindTex(g, pr, 'uIn', src, 0)); src = r; }
    return Math.sqrt(readOne(src) / M);
  }
  function projection(posT, img) {
    let t = projs.get(img); if (!t) { t = target(g, img, img, blendFmt); projs.set(img, t); }
    g.bindFramebuffer(g.FRAMEBUFFER, t.fb); g.viewport(0, 0, img, img); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    g.useProgram(P.proj.p); bindTex(g, P.proj, 'uPos', posT, 0); g.uniform1f(P.proj.u.uImg, img); g.uniform1f(P.proj.u.uW, AW);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.drawArrays(g.POINTS, 0, M); g.disable(g.BLEND);
    const raw = new Float32Array(4 * img * img); g.readPixels(0, 0, img, img, g.RGBA, g.FLOAT, raw);
    const out = new Float32Array(img * img); for (let i = 0; i < out.length; i++) out[i] = raw[4 * i];
    return out;
  }
  function upload(t, data3) {
    const d = new Float32Array(4 * M); for (let i = 0; i < M; i++) { d[4 * i] = data3[3 * i]; d[4 * i + 1] = data3[3 * i + 1]; d[4 * i + 2] = data3[3 * i + 2]; }
    g.bindTexture(g.TEXTURE_2D, t.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, AW, AH, g.RGBA, g.FLOAT, d);
  }
  function download(t) {
    const raw = new Float32Array(4 * M); g.bindFramebuffer(g.FRAMEBUFFER, t.fb); g.readPixels(0, 0, AW, AH, g.RGBA, g.FLOAT, raw);
    const out = new Float64Array(3 * M); for (let i = 0; i < M; i++) { out[3 * i] = raw[4 * i]; out[3 * i + 1] = raw[4 * i + 1]; out[3 * i + 2] = raw[4 * i + 2]; }
    return out;
  }
  // Один шаг частиц: δ → g → скорости → положения. Возвращает новые индексы буферов.
  function stepParticles(S, dt, Gc, H) {
    deposit(S.pos[S.c]);
    const F = fft3(rho, A, -1);
    pass(g, P.poisson, G1[0], (pr) => { bindTex(g, pr, 'uF', F, 0); at(pr); g.uniform1f(pr.u.uG, Gc); g.uniform1i(pr.u.uPart, 0); });
    pass(g, P.poisson, G2[0], (pr) => { bindTex(g, pr, 'uF', F, 0); at(pr); g.uniform1f(pr.u.uG, Gc); g.uniform1i(pr.u.uPart, 1); });
    const g1 = fft3(G1[0], G1, 1), g2 = fft3(G2[0], G2, 1);
    const nc = 1 - S.c;
    pass(g, P.vel, S.vel[nc], (pr) => { bindTex(g, pr, 'uPos', S.pos[S.c], 0); bindTex(g, pr, 'uVel', S.vel[S.c], 1); bindTex(g, pr, 'uG1', g1, 2); bindTex(g, pr, 'uG2', g2, 3); at(pr); g.uniform1f(pr.u.uDt, dt); g.uniform1f(pr.u.uH, H); g.uniform1f(pr.u.uScale, 1 / M); });
    pass(g, P.pos, S.pos[nc], (pr) => { bindTex(g, pr, 'uPos', S.pos[S.c], 0); bindTex(g, pr, 'uVel', S.vel[nc], 1); g.uniform1f(pr.u.uDt, dt); });
    S.c = nc;
  }
  g.bindVertexArray(vao);

  const self = { N, M, blendFmt };
  self.state = (ini, va) => {
    const S = { pos: [target(g, AW, AH), target(g, AW, AH)], vel: [target(g, AW, AH), target(g, AW, AH)], c: 0 };
    upload(S.pos[0], ini.pos); const v = new Float64Array(3 * M); for (let i = 0; i < 3 * M; i++) v[i] = ini.psi[i] * va; upload(S.vel[0], v);
    return S;
  };
  self.free = (S) => { for (const t of [...S.pos, ...S.vel]) { g.deleteTexture(t.t); g.deleteFramebuffer(t.fb); } };
  self.positions = (S) => download(S.pos[S.c]);
  self.stepParticles = (S, dt, Gc, H) => { g.bindVertexArray(vao); stepParticles(S, dt, Gc, H); };
  self.rms = (S) => { g.bindVertexArray(vao); deposit(S.pos[S.c]); return rms(); };
  self.projection = (S, img) => { g.bindVertexArray(vao); return projection(S.pos[S.c], img); };

  // Прогон — то же, что runPM в pm3d.js: генератор снимков { tau, a, img, rms, size, perCell }.
  self.run = function* (sigma, p, opts = {}) {
    const img = opts.img || 192, mu = p.mu;
    const ini = opts.ini || initial(N, opts.amp || 1, opts.seed || 1, opts.n ?? -1);
    let a = ini.aI, va = Math.sqrt(rhs(sigma, p, a));
    const S = self.state(ini, va);
    try {
      const acc = (x) => { const h = 1e-6 * Math.max(1e-3, x); return (rhs(sigma, p, x + h) - rhs(sigma, p, x - h)) / (4 * h); };
      let tau = Math.pow(a, 1.5) / (1.5 * Math.sqrt(2 * mu)), apex = false, step = 0;
      const snap = () => ({ tau, a, img: self.projection(S, img), rms: self.rms(S), size: img, perCell: M / (img * img) });
      while (step < (opts.maxSteps || 600)) {
        const dt = Math.min(opts.dtMax || 0.05, 0.03 * a / Math.abs(va || 1e-9));
        self.stepParticles(S, dt, 3 * mu / (a * a * a), va / a);
        const am = a + 0.5 * dt * va, vm = va + 0.5 * dt * acc(a);
        a += dt * vm; va += dt * acc(am); tau += dt; step++;
        if (va < 0) apex = true;
        if (step % (opts.every || 4) === 0) yield snap();
        if ((apex && a < (opts.aStop || 0.12)) || a > (opts.aCap || 4) || tau > (opts.tauMax || 14)) break;
      }
      yield snap();
    } finally { self.free(S); }
  };
  return self;
}

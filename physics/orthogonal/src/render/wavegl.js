// Бассейн на видеокарте: та же спектральная схема, что в core/waves.js, но гармоники живут в текстуре RGBA32F
// (a_re, a_im, ȧ_re, ȧ_im), шаг — точный поворот фазы в шейдере, огибающая по окраскам — обратное БПФ
// Стокхэма по строкам и столбцам (2·log₂N проходов, по две комплексные окраски в одной текстуре),
// усиление — максимум через сжатие 2×2 без чтения на процессор. Только с отсечкой высоких частот:
// без неё задача — показать рост шума округления, а float32 видеокарты для этого слишком груб.
import { program, target, texture, bindTex, pass, FULL_VS } from './gl.js';

const COMMON = `#version 300 es
precision highp float;
uniform float uN, uL, uWm, uOrtho;
const float PI = 3.14159265358979;
vec2 kvec(vec2 frag) {
  vec2 i = floor(frag);
  vec2 n = vec2(i.x < uN * 0.5 ? i.x : i.x - uN, i.y < uN * 0.5 ? i.y : i.y - uN);
  return 2.0 * PI * n / uL;
}
// ω, признак роста и угол φ на окружности дисперсии — как в setWorld()
void disp(float k, out float om, out float grow, out float phi) {
  if (uOrtho > 0.5) {
    if (k < uWm) { om = sqrt(uWm * uWm - k * k); grow = 0.0; phi = asin(k / uWm); }
    else { om = sqrt(k * k - uWm * uWm); grow = 1.0; phi = PI * 0.5; }
  } else { om = k; grow = 0.0; phi = k < uWm ? asin(k / uWm) : PI * 0.5; }
}
`;
const STEP_FS = COMMON + `
in vec2 vUv; uniform sampler2D uS; uniform float uDt; out vec4 o;
void main() {
  vec4 s = texelFetch(uS, ivec2(gl_FragCoord.xy), 0);
  float k = length(kvec(gl_FragCoord.xy)), w, gr, ph; disp(k, w, gr, ph);
  if (uOrtho > 0.5 && gr > 0.5) { o = vec4(0.0); return; }          // отсечка
  if (w < 1e-12) { o = vec4(s.xy + s.zw * uDt, s.zw); return; }
  float c = cos(w * uDt), sn = sin(w * uDt);
  o = vec4(s.xy * c + s.zw * sn / w, -s.xy * w * sn + s.zw * c);
}`;
const KICK_FS = COMMON + `
in vec2 vUv; uniform sampler2D uS; uniform vec2 uX0; uniform float uAmp, uMid, uSig; out vec4 o;
void main() {
  vec4 s = texelFetch(uS, ivec2(gl_FragCoord.xy), 0);
  vec2 kv = kvec(gl_FragCoord.xy); float k = length(kv), w, gr, ph; disp(k, w, gr, ph);
  o = s;
  if (uOrtho > 0.5 && gr > 0.5) return;
  float u = (ph - uMid) / uSig;
  if (k >= uWm * 0.995 || abs(u) > 4.5) return;
  float a = -dot(kv, uX0), wt = exp(-0.5 * u * u);
  o.zw += uAmp * wt * vec2(cos(a), sin(a));
}`;
const DRIVE_FS = COMMON + `
in vec2 vUv; uniform sampler2D uS; uniform vec2 uX0; uniform float uF, uW0, uBw; out vec4 o;
void main() {
  vec4 s = texelFetch(uS, ivec2(gl_FragCoord.xy), 0);
  vec2 kv = kvec(gl_FragCoord.xy); float k = length(kv), w, gr, ph; disp(k, w, gr, ph);
  o = s;
  if (uOrtho > 0.5 && gr > 0.5) return;
  float dw = (w - uW0) / uBw;
  if (dw * dw > 16.0) return;
  float a = -dot(kv, uX0);
  o.zw += uF * exp(-0.5 * dw * dw) * vec2(cos(a), sin(a));
}`;
// Окраски: c_k = (a_k − i·ȧ_k/ω)·w_c(φ); первая текстура — окраски 0 и 1, вторая — окраска 2.
const COMPOSE_FS = COMMON + `
in vec2 vUv; uniform sampler2D uS, uLut; uniform float uPart; out vec4 o;
void main() {
  vec4 s = texelFetch(uS, ivec2(gl_FragCoord.xy), 0);
  float k = length(kvec(gl_FragCoord.xy)), w, gr, ph; disp(k, w, gr, ph);
  float q = w > 1e-9 ? 1.0 / w : 0.0;
  vec2 c = vec2(s.x + s.w * q, s.y - s.z * q);
  vec4 wt = texelFetch(uLut, ivec2(int(min(1023.0, floor(ph / (PI * 0.5) * 1023.0))), 0), 0);
  o = uPart < 0.5 ? vec4(c * wt.r, c * wt.g) : vec4(c * wt.b, 0.0, 0.0);
}`;
// Один проход БПФ Стокхэма по оси (0 — x, 1 — y), размер подпреобразования uSub, обратное (знак +).
const FFT_FS = `#version 300 es
precision highp float;
uniform sampler2D uIn; uniform float uN, uSub; uniform int uAxis; out vec4 o;
vec2 cm(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  float idx = float(uAxis == 0 ? p.x : p.y);
  float half_ = uSub * 0.5;
  float even = floor(idx / uSub) * half_ + mod(idx, half_);
  ivec2 pe = p, po = p;
  if (uAxis == 0) { pe.x = int(even); po.x = int(even + uN * 0.5); } else { pe.y = int(even); po.y = int(even + uN * 0.5); }
  vec4 e = texelFetch(uIn, pe, 0), d = texelFetch(uIn, po, 0);
  float ang = 2.0 * 3.14159265358979 * idx / uSub;
  vec2 tw = vec2(cos(ang), sin(ang));
  o = vec4(e.xy + cm(tw, d.xy), e.zw + cm(tw, d.zw));
}`;
const MAG_FS = `#version 300 es
precision highp float;
uniform sampler2D uA, uB; uniform float uScale; out vec4 o;
void main() { ivec2 p = ivec2(gl_FragCoord.xy); vec4 a = texelFetch(uA, p, 0), b = texelFetch(uB, p, 0); o = vec4(length(a.xy), length(a.zw), length(b.xy), 1.0) * uScale; }`;
const MAX_FS = `#version 300 es
precision highp float;
uniform sampler2D uIn; out vec4 o;
void main() { ivec2 p = ivec2(gl_FragCoord.xy) * 2; vec4 a = texelFetch(uIn, p, 0), b = texelFetch(uIn, p + ivec2(1, 0), 0), c = texelFetch(uIn, p + ivec2(0, 1), 0), d = texelFetch(uIn, p + ivec2(1, 1), 0);
  vec4 m = max(max(a, b), max(c, d)); float v = max(m.r, max(m.g, m.b)); o = vec4(v, v, v, 1.0); }`;
const GAIN_FS = `#version 300 es
precision highp float;
uniform sampler2D uOld, uMax; uniform float uReset; out vec4 o;
void main() { float g = texelFetch(uOld, ivec2(0), 0).r, m = texelFetch(uMax, ivec2(0), 0).r; o = vec4(uReset > 0.5 ? max(m, 1e-30) : max(g * 0.97, max(m, 1e-30)), 0.0, 0.0, 1.0); }`;
const SHOW_FS = `#version 300 es
precision highp float;
in vec2 vUv; uniform sampler2D uM, uG; uniform float uDraft; out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); p.y = textureSize(uM, 0).y - 1 - p.y; // строки сверху вниз, как на процессоре
  vec3 m = texelFetch(uM, p, 0).rgb / texelFetch(uG, ivec2(0), 0).r;
  vec3 c = pow(min(vec3(1.0), m * 1.6), vec3(0.8));
  if (uDraft > 0.5) {
    float mx = max(c.r, max(c.g, c.b)), q = min(1.0, mx * 1.2);
    vec3 paper = vec3(251.0, 249.0, 242.0) / 255.0;
    o = vec4(mx <= 0.0 ? paper : paper * (1.0 - q) + 204.0 / 255.0 * c / mx * q, 1.0);
  } else o = vec4((vec3(7.0, 9.0, 20.0) + vec3(248.0, 246.0, 235.0) * c) / 255.0, 1.0);
}`;

export function createWaveGL(g, N, L, wm, world) {
  const P = {
    step: program(g, FULL_VS, STEP_FS), kick: program(g, FULL_VS, KICK_FS), drive: program(g, FULL_VS, DRIVE_FS),
    compose: program(g, FULL_VS, COMPOSE_FS), fft: program(g, FULL_VS, FFT_FS), mag: program(g, FULL_VS, MAG_FS),
    max: program(g, FULL_VS, MAX_FS), gain: program(g, FULL_VS, GAIN_FS), show: program(g, FULL_VS, SHOW_FS),
  };
  const vao = g.createVertexArray();
  let S = [target(g, N, N), target(g, N, N)], cur = 0;
  const C = [target(g, N, N), target(g, N, N)], F = [target(g, N, N), target(g, N, N)], Mg = target(g, N, N);
  const red = []; for (let s = N / 2; s >= 1; s /= 2) red.push(target(g, s, s));
  const G = [target(g, 1, 1), target(g, 1, 1)]; let gcur = 0, resetGain = true;
  let lut = texture(g, 1024, 1, 'RGBA32F', new Float32Array(4096));
  const self = { N, L, wm, world, t: 0 };
  const common = (pr) => { g.uniform1f(pr.u.uN, N); g.uniform1f(pr.u.uL, L); g.uniform1f(pr.u.uWm, wm); g.uniform1f(pr.u.uOrtho, self.world === 'ortho' ? 1 : 0); };
  const run = (prog, setup) => { g.bindVertexArray(vao); const nx = 1 - cur; pass(g, prog, S[nx], (pr) => { bindTex(g, pr, 'uS', S[cur], 0); if (pr.u.uN) common(pr); setup && setup(pr); }); cur = nx; };
  self.setLut = (fn) => { const d = new Float32Array(4096); for (let i = 0; i < 1024; i++) { const rgb = fn(i / 1023 * Math.PI / 2); d.set([rgb[0], rgb[1], rgb[2], 0], i * 4); } g.deleteTexture(lut.t); lut = texture(g, 1024, 1, 'RGBA32F', d); };
  self.clear = () => { for (const s of S) { g.bindFramebuffer(g.FRAMEBUFFER, s.fb); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); } self.t = 0; resetGain = true; };
  self.step = (dt) => { run(P.step, (pr) => g.uniform1f(pr.u.uDt, dt)); self.t += dt; };
  self.kick = (x0, y0, amp, mid, sig) => run(P.kick, (pr) => { g.uniform2f(pr.u.uX0, x0, y0); g.uniform1f(pr.u.uAmp, amp); g.uniform1f(pr.u.uMid, mid); g.uniform1f(pr.u.uSig, sig); });
  self.drive = (x0, y0, amp, w0, bw, dt) => run(P.drive, (pr) => { g.uniform2f(pr.u.uX0, x0, y0); g.uniform1f(pr.u.uF, amp * Math.cos(w0 * self.t) * dt); g.uniform1f(pr.u.uW0, w0); g.uniform1f(pr.u.uBw, bw); });
  function fft2(src, tmp) {
    // по x, затем по y; результат — в src
    let a = src, b = tmp;
    for (const axis of [0, 1]) for (let sub = 2; sub <= N; sub *= 2) {
      pass(g, P.fft, b, (pr) => { bindTex(g, pr, 'uIn', a, 0); g.uniform1f(pr.u.uN, N); g.uniform1f(pr.u.uSub, sub); g.uniform1i(pr.u.uAxis, axis); });
      [a, b] = [b, a];
    }
    return a;
  }
  // Картинка огибающей в холст g.canvas (N×N); возвращает холст.
  self.render = (draft) => {
    g.bindVertexArray(vao);
    for (let part = 0; part < 2; part++) pass(g, P.compose, C[part], (pr) => { bindTex(g, pr, 'uS', S[cur], 0); bindTex(g, pr, 'uLut', lut, 1); common(pr); g.uniform1f(pr.u.uPart, part); });
    const A = fft2(C[0], F[0]), B = fft2(C[1], F[1]);
    pass(g, P.mag, Mg, (pr) => { bindTex(g, pr, 'uA', A, 0); bindTex(g, pr, 'uB', B, 1); g.uniform1f(pr.u.uScale, 1 / (N * N)); });
    let src = Mg; for (const r of red) { pass(g, P.max, r, (pr) => bindTex(g, pr, 'uIn', src, 0)); src = r; }
    const ng = 1 - gcur; pass(g, P.gain, G[ng], (pr) => { bindTex(g, pr, 'uOld', G[gcur], 0); bindTex(g, pr, 'uMax', src, 1); g.uniform1f(pr.u.uReset, resetGain ? 1 : 0); }); gcur = ng; resetGain = false;
    const cv = g.canvas; if (cv.width !== N || cv.height !== N) { cv.width = N; cv.height = N; }
    pass(g, P.show, null, (pr) => { bindTex(g, pr, 'uM', Mg, 0); bindTex(g, pr, 'uG', G[gcur], 1); g.uniform1f(pr.u.uDraft, draft ? 1 : 0); });
    return cv;
  };
  // Состояние на процессор: Float32Array N×N×4 (a_re, a_im, ȧ_re, ȧ_im).
  self.read = () => { const out = new Float32Array(N * N * 4); g.bindFramebuffer(g.FRAMEBUFFER, S[cur].fb); g.readPixels(0, 0, N, N, g.RGBA, g.FLOAT, out); g.bindFramebuffer(g.FRAMEBUFFER, null); return out; };
  // Модули трёх окрасок последнего render() — для сверки с процессором.
  self.readMag = () => { const out = new Float32Array(N * N * 4); g.bindFramebuffer(g.FRAMEBUFFER, Mg.fb); g.readPixels(0, 0, N, N, g.RGBA, g.FLOAT, out); g.bindFramebuffer(g.FRAMEBUFFER, null); return out; };
  self.write = (data) => { g.bindTexture(g.TEXTURE_2D, S[cur].t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, N, N, g.RGBA, g.FLOAT, data); };
  // Энергия и норма растущих гармоник — по прочитанному состоянию (для паспорта, изредка).
  self.stats = () => {
    const d = self.read(); let e = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const kx = 2 * Math.PI * (x < N / 2 ? x : x - N) / L, ky = 2 * Math.PI * (y < N / 2 ? y : y - N) / L, k = Math.hypot(kx, ky);
      if (self.world === 'ortho' && k >= wm) continue;
      const w = self.world === 'ortho' ? Math.sqrt(wm * wm - k * k) : k, i = 4 * (y * N + x);
      e += d[i + 2] ** 2 + d[i + 3] ** 2 + w * w * (d[i] ** 2 + d[i + 1] ** 2);
    }
    return { energy: e, growing: 0 };
  };
  self.dispose = () => { for (const p of Object.values(P)) g.deleteProgram(p.p); };
  return self;
}

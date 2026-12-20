// Плоские волны и волновой пакет «Света» на видеокарте: каждый пиксель плоскости (t, x) — сумма до 64 гармоник
// с весами по окраскам, как в процессорном цикле light.js, но в полном разрешении экрана.
import { program, FULL_VS } from './gl.js';

const MAXC = 64;
const FS = `#version 300 es
precision highp float;
uniform vec4 uC[${MAXC}];   // κ', ν', вес, —
uniform vec3 uRgb[${MAXC}];
uniform int uN, uPacket, uDraft;
uniform float uSum, uDpr, uOx, uOy, uS, uH;
uniform vec3 uBg;
out vec4 o;
vec3 srgb(vec3 u) { u = clamp(u, 0.0, 1.0); return mix(12.92 * u, 1.055 * pow(u, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), u)); }
void main() {
  vec2 css = vec2(gl_FragCoord.x, uH - gl_FragCoord.y) / uDpr;   // CSS-пиксели, y вниз
  float t = (uOy - css.y) / uS, x = (css.x - uOx) / uS;
  vec3 c;
  if (uPacket == 1) {
    vec3 re = vec3(0.0), im = vec3(0.0); float wr = 0.0;
    for (int j = 0; j < ${MAXC}; j++) {
      if (j >= uN) break;
      float ph = uC[j].x * x + uC[j].y * t, co = cos(ph), si = sin(ph), g = uC[j].z;
      re += g * uRgb[j] * co; im += g * uRgb[j] * si; wr += g * co;
    }
    float crest = 0.6 + 0.4 * sign(wr) * min(1.0, abs(wr) / uSum * 3.0);
    float dimPast = t < 0.0 ? 0.35 : 1.0;
    c = sqrt(re * re + im * im) / uSum * 1.3 * crest * dimPast;
  } else {
    float v = 0.5 + 0.5 * cos(uC[0].x * x + uC[0].y * t);
    c = uRgb[0] * v * 0.6;
  }
  c = min(vec3(1.0), c);
  vec3 outc;
  if (uDraft == 1) outc = vec3(1.0) - srgb(min(vec3(1.0), vec3(c.g + c.b, c.r + c.b, c.r + c.g) * 0.5));
  else outc = max(uBg, srgb(c));
  o = vec4(outc, 1.0);
}`;

export function createPacketGL(g) {
  const prog = program(g, FULL_VS, FS), vao = g.createVertexArray();
  const C = new Float32Array(4 * MAXC), RGB = new Float32Array(3 * MAXC);
  return {
    // p: {Wd, Hd (пиксели устройства), dpr, ox, oy, s (CSS-пиксели), comps [{k, n, g, rgb}], packet, draft, bg [0..1]}
    render(p) {
      const cv = g.canvas;
      if (cv.width !== p.Wd || cv.height !== p.Hd) { cv.width = p.Wd; cv.height = p.Hd; }
      const n = Math.min(MAXC, p.comps.length);
      C.fill(0); RGB.fill(0);
      let sum = 0;
      for (let j = 0; j < n; j++) { const c = p.comps[j]; C.set([c.k, c.n, c.g, 0], 4 * j); RGB.set(c.rgb, 3 * j); sum += c.g; }
      g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, p.Wd, p.Hd);
      g.useProgram(prog.p); g.bindVertexArray(vao);
      g.uniform4fv(prog.u.uC, C); g.uniform3fv(prog.u.uRgb, RGB);
      g.uniform1i(prog.u.uN, n); g.uniform1i(prog.u.uPacket, p.packet ? 1 : 0); g.uniform1i(prog.u.uDraft, p.draft ? 1 : 0);
      g.uniform1f(prog.u.uSum, sum || 1); g.uniform1f(prog.u.uDpr, p.dpr); g.uniform1f(prog.u.uOx, p.ox); g.uniform1f(prog.u.uOy, p.oy);
      g.uniform1f(prog.u.uS, p.s); g.uniform1f(prog.u.uH, p.Hd); g.uniform3fv(prog.u.uBg, p.bg);
      g.drawArrays(g.TRIANGLES, 0, 3);
      return cv;
    },
  };
}

// Мелочи WebGL2: контекст, шейдеры, текстуры и кадровые буферы с плавающей точкой.
// Всё, что считается на видеокарте, имеет запасной путь на процессоре: если WebGL2 или рендер в float-текстуры
// недоступны (старые видеокарты, выключенное ускорение), getGL() возвращает null.

let probe = null;
export function glSupport() {
  if (probe) return probe;
  try {
    const c = document.createElement('canvas'), g = c.getContext('webgl2');
    let renderer = '';
    if (g) { const d = g.getExtension('WEBGL_debug_renderer_info'); renderer = d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER); }
    const software = /swiftshader|llvmpipe|software|basic render/i.test(renderer);
    probe = { ok: !!(g && g.getExtension('EXT_color_buffer_float')), renderer, software };
  } catch (e) { probe = { ok: false, renderer: '', software: false }; }
  return probe;
}
// Видеокарта используется, если есть WebGL2 с рендером во float-текстуры и это не программная эмуляция
// (SwiftShader и подобные медленнее рабочего потока). ?cpu в адресе — всегда процессор, ?gpu — всегда видеокарта.
// Видеокарта, отказавшая на ходу (ошибка шейдера, потеря контекста драйвером), выключается до перезагрузки
// страницы: режимы спрашивают gpuAllowed() перед каждым счётом и тихо возвращаются на процессор.
let broken = '';
const brokenListeners = new Set();
export function markGpuBroken(reason) {
  if (broken) return;
  broken = String(reason && reason.message ? reason.message : reason || 'отказ').slice(0, 160);
  try { console.warn('WebGL2 выключен, счёт переходит на процессор:', broken); } catch (e) { /* */ }
  for (const f of brokenListeners) { try { f(broken); } catch (e) { /* */ } }
}
export function gpuBrokenReason() { return broken; }
export function onGpuBroken(f) { brokenListeners.add(f); return () => brokenListeners.delete(f); }
export function gpuAllowed() {
  const q = location.search;
  if (broken) return false;
  if (/[?&]cpu\b/.test(q)) return false;
  const s = glSupport();
  if (!s.ok) return false;
  return /[?&]gpu\b/.test(q) || !s.software;
}
export function gpuName() { const s = glSupport(); return s.renderer || ''; }

// Для проверок: window.MO_loseGL() отнимает контексты у всех холстов — как это делает сбойный драйвер.
const contexts = [];
if (typeof window !== 'undefined') window.MO_loseGL = () => { for (const g of contexts) { const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } return contexts.length; };
export function getGL(canvas, opts = {}) {
  const g = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: true, ...opts });
  if (!g || !g.getExtension('EXT_color_buffer_float')) return null;
  g.floatBlend = !!g.getExtension('EXT_float_blend');
  contexts.push(g);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); markGpuBroken('контекст WebGL2 потерян'); });
  return g;
}

export function program(g, vs, fs) {
  if (g.isContextLost()) throw new Error('контекст WebGL2 потерян');
  const sh = (type, src) => {
    const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error('шейдер: ' + g.getShaderInfoLog(s) + '\n' + src);
    return s;
  };
  const p = g.createProgram();
  g.attachShader(p, sh(g.VERTEX_SHADER, vs)); g.attachShader(p, sh(g.FRAGMENT_SHADER, fs)); g.linkProgram(p);
  if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error('программа: ' + g.getProgramInfoLog(p));
  const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = g.getActiveUniform(p, i); const name = info.name.replace(/\[0\]$/, ''); u[name] = g.getUniformLocation(p, info.name); }
  return { p, u };
}

// Полноэкранный треугольник: вершинный шейдер без атрибутов.
export const FULL_VS = `#version 300 es
out vec2 vUv;
void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

export function texture(g, w, h, internal = 'RGBA32F', data = null) {
  const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t);
  const fmt = { RGBA32F: [g.RGBA32F, g.RGBA, g.FLOAT], RGBA16F: [g.RGBA16F, g.RGBA, g.HALF_FLOAT], R32F: [g.R32F, g.RED, g.FLOAT] }[internal];
  g.texImage2D(g.TEXTURE_2D, 0, fmt[0], w, h, 0, fmt[1], fmt[2], data);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.REPEAT);
  return { t, w, h, internal };
}
export function target(g, w, h, internal = 'RGBA32F') {
  const tex = texture(g, w, h, internal), fb = g.createFramebuffer();
  g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex.t, 0);
  const okFb = g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE;
  g.bindFramebuffer(g.FRAMEBUFFER, null);
  if (!okFb) throw new Error('кадровый буфер ' + internal + ' недоступен');
  return { ...tex, fb };
}
export function bindTex(g, prog, name, tex, unit) {
  g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, tex.t); g.uniform1i(prog.u[name], unit);
}
// Нарисовать полноэкранный проход в цель (или в холст, если target = null).
export function pass(g, prog, tgt, setup) {
  g.bindFramebuffer(g.FRAMEBUFFER, tgt ? tgt.fb : null);
  g.viewport(0, 0, tgt ? tgt.w : g.drawingBufferWidth, tgt ? tgt.h : g.drawingBufferHeight);
  g.useProgram(prog.p);
  setup && setup(prog);
  g.drawArrays(g.TRIANGLES, 0, 3);
}

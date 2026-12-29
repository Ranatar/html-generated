// Сетчатка четырёхмерца на видеокарте: N³ вокселей в атласе N × N² (слой k — полоса строк k·N…k·N+N−1),
// один проход шейдера; и показ сетчатки объёмом (лучевой марш по атласу). Процессорный эталон — core/retina.js.
import * as THREE from 'three';

const W = 256;
export function packPrims(scene) {
  const boxes = scene.prims.filter((p) => p.kind === 'box'), sph = scene.prims.filter((p) => p.kind === 'sphere'), polys = scene.prims.filter((p) => p.kind === 'poly');
  const order = [...boxes, ...sph, ...polys];
  const n = boxes.length * 16 + sph.length * 3 + polys.reduce((s, p) => s + 1 + 2 * p.facets.length, 0);
  const rows = Math.max(1, Math.ceil(n / W));
  const data = new Float32Array(W * rows * 4);
  let o = 0;
  const put = (...v) => { data.set(v, o * 4); o++; };
  const I4 = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
  for (const b of boxes) {
    put(...b.lo); put(...b.hi); put(...(b.center || [0, 0, 0, 0]));
    for (const r of b.R || I4) put(...r);
    put(...b.rgb.map((x) => x / 255), b.faceColors ? 1 : 0);
    for (let k = 0; k < 8; k++) put(...((b.faceColors ? b.faceColors[k] : b.rgb).map((x) => x / 255)), 0);
  }
  for (const s of sph) { put(...s.c); put(s.r, 0, 0, 0); put(...s.rgb.map((x) => x / 255), 0); }
  // политопы: заголовок (число граней) и по две ячейки текстуры на грань — нормаль и (h, цвет)
  for (const p of polys) { put(p.facets.length, 0, 0, 0); for (const F of p.facets) { put(...F.n); put(F.h, ...F.rgb.map((x) => x / 255)); } }
  const tex = new THREE.DataTexture(data, W, rows, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
  // индекс в шейдере → индекс примитива в сцене
  const map = order.map((p) => scene.prims.indexOf(p));
  return { tex, nb: boxes.length, ns: sph.length, np: polys.length, map };
}

const COMPUTE_FRAG = `
precision highp float; precision highp int;
uniform sampler2D uP; uniform int uNB, uNS, uNP, uN;
uniform vec4 uC, uA, uB, uCc, uD; uniform float uTan;
vec4 tx(int i){ return texelFetch(uP, ivec2(i - (i / ${W}) * ${W}, i / ${W}), 0); }
void main(){
  int i = int(gl_FragCoord.x), row = int(gl_FragCoord.y);
  int j = row - (row / uN) * uN, k = row / uN;
  float N = float(uN);
  vec3 q = (vec3(float(i), float(j), float(k)) + 0.5) / N * 2.0 - 1.0;
  vec4 v = normalize(uD + uTan * (q.x * uA + q.y * uB + q.z * uCc));
  float best = 1e9; vec3 col = vec3(0.0); int hit = -1;
  for (int b = 0; b < 128; b++) {
    if (b >= uNB) break;
    int base = b * 16;
    vec4 lo = tx(base), hi = tx(base + 1), cen = tx(base + 2);
    mat4 R = mat4(tx(base + 3), tx(base + 4), tx(base + 5), tx(base + 6)); // столбцы = строки поворота
    vec4 ol = (uC - cen) * R, vl = v * R; // row · vec
    float tn = -1e9, tf = 1e9; int ax = -1; float sg = 0.0; bool miss = false;
    for (int a = 0; a < 4; a++) {
      if (abs(vl[a]) < 1e-12) { if (ol[a] < lo[a] || ol[a] > hi[a]) { miss = true; break; } continue; }
      float t1 = (lo[a] - ol[a]) / vl[a], t2 = (hi[a] - ol[a]) / vl[a]; float s = -1.0;
      if (t1 > t2) { float x = t1; t1 = t2; t2 = x; s = 1.0; }
      if (t1 > tn) { tn = t1; ax = a; sg = s; }
      if (t2 < tf) tf = t2;
      if (tn > tf) { miss = true; break; }
    }
    if (miss || tf < 0.0 || tn < 0.0) continue;
    if (tn < best) {
      best = tn; hit = b;
      vec4 cb = tx(base + 7);
      col = cb.w > 0.5 ? tx(base + 8 + ax * 2 + (sg > 0.0 ? 1 : 0)).rgb : cb.rgb;
    }
  }
  int sb = uNB * 16;
  for (int s = 0; s < 64; s++) {
    if (s >= uNS) break;
    vec4 c = tx(sb + s * 3); float r = tx(sb + s * 3 + 1).x;
    vec4 oc = uC - c; float b2 = dot(oc, v), cc = dot(oc, oc) - r * r, h = b2 * b2 - cc;
    if (h < 0.0) continue;
    float t = -b2 - sqrt(h);
    if (t > 0.0 && t < best) { best = t; hit = uNB + s; col = tx(sb + s * 3 + 2).rgb; }
  }
  int pb = sb + uNS * 3;
  for (int q = 0; q < 4; q++) {
    if (q >= uNP) break;
    int nf = int(tx(pb).x);
    float tn = -1e9, tf = 1e9; int fi = -1; bool miss = false;
    for (int f = 0; f < 1024; f++) {
      if (f >= nf) break;
      vec4 n = tx(pb + 1 + f * 2); float hh = tx(pb + 2 + f * 2).x;
      float dn = dot(n, v), s = hh - dot(n, uC);
      if (abs(dn) < 1e-12) { if (s < 0.0) { miss = true; break; } continue; }
      float t = s / dn;
      if (dn < 0.0) { if (t > tn) { tn = t; fi = f; } } else if (t < tf) tf = t;
      if (tn > tf) { miss = true; break; }
    }
    if (!miss && fi >= 0 && tn > 0.0 && tn < best) { best = tn; hit = uNB + uNS + q; col = tx(pb + 2 + fi * 2).yzw; }
    pb += 1 + nf * 2;
  }
  if (hit < 0) { gl_FragColor = vec4(0.0); return; }
  gl_FragColor = vec4(col * 0.75 + 0.25 * col, float(hit + 1) / 255.0);
}`;

const VOL_VERT = `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const VOL_FRAG = `
precision highp float; precision highp int;
uniform sampler2D uAtlas; uniform int uN; uniform float uOpacity; uniform vec3 uCamLocal; uniform float uCut; uniform int uCutOn;
varying vec3 vPos;
vec4 vox(vec3 p){ // p ∈ [0,1)^3
  float N = float(uN);
  vec3 g = clamp(floor(p * N), 0.0, N - 1.0);
  vec2 uv = vec2((g.x + 0.5) / N, (g.y + g.z * N + 0.5) / (N * N));
  return texture2D(uAtlas, uv);
}
void main(){
  vec3 ro = uCamLocal, rd = normalize(vPos - uCamLocal);
  vec3 t0 = (vec3(-1.0) - ro) / rd, t1 = (vec3(1.0) - ro) / rd;
  vec3 tmin = min(t0, t1), tmax = max(t0, t1);
  float tn = max(max(tmin.x, tmin.y), max(tmin.z, 0.0)), tf = min(min(tmax.x, tmax.y), tmax.z);
  if (tf <= tn) discard;
  float N = float(uN);
  int steps = uN * 3;
  float dt = (tf - tn) / float(steps);
  vec4 acc = vec4(0.0);
  for (int s = 0; s < 384; s++) {
    if (s >= steps || acc.a > 0.97) break;
    vec3 p = ro + rd * (tn + (float(s) + 0.5) * dt);
    if (uCutOn == 1 && p.z > uCut) continue;
    vec4 c = vox(p * 0.5 + 0.5);
    if (c.a > 0.0) {
      float a = uOpacity;
      acc.rgb += (1.0 - acc.a) * a * c.rgb;
      acc.a += (1.0 - acc.a) * a;
    }
  }
  if (acc.a < 0.01) discard;
  gl_FragColor = vec4(acc.rgb / max(acc.a, 1e-3), acc.a);
}`;

export function createRetinaRenderer(canvas) {
  const gl2 = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true });
  if (!gl2) throw new Error('Нужен WebGL2');
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl2, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  // вычисление
  const cu = { uP: { value: null }, uNB: { value: 0 }, uNS: { value: 0 }, uNP: { value: 0 }, uN: { value: 32 }, uC: { value: new THREE.Vector4() }, uA: { value: new THREE.Vector4() }, uB: { value: new THREE.Vector4() }, uCc: { value: new THREE.Vector4() }, uD: { value: new THREE.Vector4() }, uTan: { value: 0.5 } };
  const cmat = new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: COMPUTE_FRAG, uniforms: cu, depthTest: false, depthWrite: false });
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const cmesh = new THREE.Mesh(tri, cmat); cmesh.frustumCulled = false;
  const cscene = new THREE.Scene(); cscene.add(cmesh);
  const ccam = new THREE.Camera();
  let rt = null, rtN = 0;
  // показ объёмом
  const vu = { uAtlas: { value: null }, uN: { value: 32 }, uOpacity: { value: 0.18 }, uCamLocal: { value: new THREE.Vector3() }, uCut: { value: 1 }, uCutOn: { value: 0 } };
  const vmat = new THREE.ShaderMaterial({ vertexShader: VOL_VERT, fragmentShader: VOL_FRAG, uniforms: vu, transparent: true, side: THREE.BackSide, depthWrite: false });
  const vbox = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), vmat);
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2, 2, 2)), new THREE.LineBasicMaterial({ color: 0x5a6290 }));
  const scene = new THREE.Scene(); scene.add(vbox, frame);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 100);
  let packed = null, cpuTex = null;
  const v4 = (u, a) => u.value.set(a[0], a[1], a[2], a[3]);
  return {
    renderer, vu,
    setScene(sc) { packed = packPrims(sc); cu.uP.value = packed.tex; cu.uNB.value = packed.nb; cu.uNS.value = packed.ns; cu.uNP.value = packed.np; },
    // вычислить сетчатку на видеокарте
    compute(cam, N) {
      if (!rt || rtN !== N) { if (rt) rt.dispose(); rt = new THREE.WebGLRenderTarget(N, N * N, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }); rtN = N; }
      cu.uN.value = N; v4(cu.uC, cam.C); v4(cu.uA, cam.frame[0]); v4(cu.uB, cam.frame[1]); v4(cu.uCc, cam.frame[2]); v4(cu.uD, cam.frame[3]); cu.uTan.value = Math.tan(cam.fov / 2);
      renderer.setRenderTarget(rt); renderer.render(cscene, ccam); renderer.setRenderTarget(null);
      vu.uAtlas.value = rt.texture; vu.uN.value = N;
    },
    // показать сетчатку, посчитанную на процессоре (атлас из rgba N³)
    showCpu(rgba, N) {
      const data = new Uint8Array(N * N * N * 4);
      data.set(rgba);
      if (cpuTex) cpuTex.dispose();
      cpuTex = new THREE.DataTexture(data, N, N * N, THREE.RGBAFormat, THREE.UnsignedByteType);
      cpuTex.minFilter = cpuTex.magFilter = THREE.NearestFilter; cpuTex.needsUpdate = true;
      vu.uAtlas.value = cpuTex; vu.uN.value = N;
    },
    readback(N) { const buf = new Uint8Array(N * N * N * 4); renderer.readRenderTargetPixels(rt, 0, 0, N, N * N, buf); return buf; },
    get map() { return packed ? packed.map : []; },
    draw(view, bg) {
      const w = canvas.clientWidth, hh = canvas.clientHeight;
      const sz = renderer.getSize(new THREE.Vector2());
      if (sz.x !== w || sz.y !== hh) renderer.setSize(w, hh, false);
      camera.aspect = w / Math.max(1, hh); camera.updateProjectionMatrix();
      const d = 5.2 / view.zoom;
      camera.position.set(d * Math.cos(view.pitch) * Math.sin(view.yaw), d * Math.sin(view.pitch), d * Math.cos(view.pitch) * Math.cos(view.yaw));
      camera.lookAt(0, 0, 0);
      vu.uCamLocal.value.copy(camera.position);
      scene.background = new THREE.Color(bg);
      renderer.render(scene, camera);
    },
  };
}

// Дождь и снег: частицы в коробке вокруг камеры, падают в шейдере. Внутри дома и под портиком их нет.
import * as THREE from 'three';
import { DIM } from '../core/house.js';
const BOX = [34, 18, 34];
const INSIDE = `bool villaInside(vec3 p) { return (abs(p.x) < ${(DIM.halfX + 0.15).toFixed(2)} && abs(p.z) < ${(DIM.halfZ + 0.15).toFixed(2)} && p.y < 12.6) || (abs(p.x) < 4.4 && p.z > 8.8 && p.z < 12.7 && p.y < 6.5) || p.y < ${DIM.ground.toFixed(2)}; }`;
const VERT = `${INSIDE}
attribute vec4 aSeed; uniform vec3 uCam, uBox; uniform float uTime, uK, uWind, uSnow; varying float vA; varying vec3 vP;
void main() { if (aSeed.w > uK) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vA = 0.0; return; }
  float t = uTime, fall = mix(8.5, 0.9, uSnow); vec3 p = aSeed.xyz * uBox - vec3(uWind * mix(2.2, 0.8, uSnow) * t, t * fall, uWind * 0.6 * t);
  p += uSnow * vec3(0.35 * sin(t * 0.9 + aSeed.x * 40.0), 0.0, 0.35 * cos(t * 0.7 + aSeed.z * 40.0)); p = mod(p - uCam + uBox * 0.5, uBox) + uCam - uBox * 0.5;
  #ifdef RAIN
  p += vec3(uWind * 0.06, -0.34, uWind * 0.02) * position.x;
  #endif
  vP = p; vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; float d = -v.z; vA = smoothstep(0.3, 1.5, d) * (1.0 - smoothstep(10.0, 17.0, d));
  #ifndef RAIN
  gl_PointSize = clamp(42.0 / d, 1.5, 9.0);
  #endif
}`;
const FRAG = `${INSIDE}
uniform vec3 uCol; uniform float uK; varying float vA; varying vec3 vP;
void main() { if (vA <= 0.0 || villaInside(vP)) discard;
  #ifdef RAIN
  gl_FragColor = vec4(uCol, 0.32 * vA);
  #else
  vec2 q = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.2, length(q)); gl_FragColor = vec4(uCol, 0.85 * a * vA);
  #endif
}`;
export class Precip {
  constructor(scene) {
    this.U = {
      uCam: { value: new THREE.Vector3() },
      uBox: { value: new THREE.Vector3(...BOX) },
      uTime: { value: 0 },
      uK: { value: 0 },
      uWind: { value: 0 },
      uSnow: { value: 0 },
      uCol: { value: new THREE.Color(0.7, 0.75, 0.8) },
    };
    const make = (n, rain) => {
      const g = new THREE.BufferGeometry(),
        k = rain ? 2 : 1,
        a = new Float32Array(n * k * 4);
      for (let i = 0; i < n; i++) {
        const s = [Math.random(), Math.random(), Math.random(), Math.random()];
        for (let j = 0; j < k; j++) a.set(s, (i * k + j) * 4);
      }
      const e = new Float32Array(n * k * 3);
      if (rain) for (let i = 0; i < n; i++) e[(i * 2 + 1) * 3] = 1;
      g.setAttribute('aSeed', new THREE.BufferAttribute(a, 4));
      g.setAttribute('position', new THREE.BufferAttribute(e, 3));
      const m = new THREE.ShaderMaterial({
        uniforms: this.U,
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        defines: rain ? { RAIN: '' } : {},
      });
      const o = rain ? new THREE.LineSegments(g, m) : new THREE.Points(g, m);
      o.frustumCulled = false;
      o.renderOrder = 5;
      o.visible = false;
      scene.add(o);
      return o;
    };
    this.rain = make(9000, true);
    this.snow = make(9000, false);
    this.before();
  }
  /** Дождь и снег по погоде; light — яркость неба для цвета капель. */
  set(w, light) {
    const r = w.rain,
      s = w.snow;
    this.rain.visible = r > 0.01;
    this.snow.visible = s > 0.01;
    this.U.uWind.value = w.wind;
    this.rainK = r;
    this.snowK = s;
    const l = Math.min(1, 0.25 + light);
    this.col = [0.55 * l + 0.1, 0.6 * l + 0.1, 0.68 * l + 0.12];
    this.white = [0.95 * l + 0.05, 0.96 * l + 0.05, l];
  }
  step(time, cam) {
    this.U.uTime.value = time;
    this.U.uCam.value.copy(cam);
  }
  /** Перед отрисовкой каждого вида свой множитель числа частиц. */
  before() {
    this.rain.onBeforeRender = () => {
      this.U.uK.value = this.rainK;
      this.U.uSnow.value = 0;
      this.U.uCol.value.setRGB(...this.col);
    };
    this.snow.onBeforeRender = () => {
      this.U.uK.value = this.snowK;
      this.U.uSnow.value = 1;
      this.U.uCol.value.setRGB(...this.white);
    };
  }
}

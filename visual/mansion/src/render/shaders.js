// Правка стандартного материала: запечённый свет, отражения с поправкой на стены комнаты, сечение, туман и тон.
// Тон и гамма считаются здесь же и выключаются одной переменной при съёмке отражений — программы не пересобираются.
export const COMMON = /* glsl */ `
uniform float uTone; uniform float uExposure; uniform vec3 uFog; uniform float uFogDensity;
float vh2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(vh2(i), vh2(i + vec2(1, 0)), f.x), mix(vh2(i + vec2(0, 1)), vh2(i + vec2(1, 1)), f.x), f.y); }
vec3 villaTone(vec3 c) { c *= uExposure; const mat3 A = mat3(0.59719, 0.076, 0.0284, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777), B = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  c = A * c; c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081); return clamp(B * c, 0.0, 1.0); }
vec3 villaOut(vec3 c) { if (uTone < 0.5) return c; c = villaTone(c); return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 villaFog(vec3 c, float d) { return mix(c, uFog, 1.0 - exp(-d * d * uFogDensity * uFogDensity)); }
`;
import { ShaderChunk } from 'three';
// Огонь камина — точечный свет без тени; он светит только на свою комнату (uFireK), иначе прошёл бы сквозь перекрытие.
const LIGHTS_BEGIN = ShaderChunk.lights_fragment_begin.replace(
  'getPointDirectLightIrradiance( pointLight, geometry, directLight );',
  'getPointDirectLightIrradiance( pointLight, geometry, directLight ); directLight.color *= uFireK;'
);
export function patch(material, U, opt) {
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
      attribute vec4 aLight; attribute vec4 aSun; attribute vec4 aLamp; attribute vec4 aLamp2; attribute vec4 aGroup; attribute vec4 aGroup2; uniform vec4 uSunW; uniform float uSunW5; uniform float uGroup[24]; varying vec4 vBake; varying vec3 vWorldP; uniform vec3 uRange; uniform vec4 uFlat; uniform float uFlatG; uniform float uTime, uWind;
      ${opt.dust ? 'varying float vDustUp;' : ''}
      float villaLamp() { vec4 a = aLamp * aLamp, b = aLamp2 * aLamp2; return a.x * uGroup[int(aGroup.x + 0.5)] + a.y * uGroup[int(aGroup.y + 0.5)] + a.z * uGroup[int(aGroup.z + 0.5)] + a.w * uGroup[int(aGroup.w + 0.5)] + b.x * uGroup[int(aGroup2.x + 0.5)] + b.y * uGroup[int(aGroup2.y + 0.5)] + b.z * uGroup[int(aGroup2.z + 0.5)] + b.w * uGroup[int(aGroup2.w + 0.5)]; }`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
      vWorldP = (modelMatrix * vec4(transformed, 1.0)).xyz;
      vBake = uFlat.w > 0.5 ? vec4(uFlat.xy, uFlat.z * uGroup[int(uFlatG + 0.5)], 0.0) : vec4(aLight.x * aLight.x * uRange.x, (dot(aSun * aSun, uSunW) + aLight.z * aLight.z * uSunW5) * uRange.y, villaLamp() * uRange.z, (aLight.y * 255.0 - 128.0) / 64.0);${opt.dust ? '\n      vDustUp = normal.y;' : ''}`
      );
    let f = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
      ${COMMON}
      varying vec4 vBake; varying vec3 vWorldP; uniform vec3 uBounceC, uSky, uLampTint, uCutN, uBoxMin, uBoxMax, uEnvPos; uniform float uOutK, uWinK, uLamp, uGlow, uCut, uTime, uEnvK, uBoxOn, uFireK, uRain, uWet, uSnow, uFrost, uLeaf, uAutumn, uSpring, uBloom, uIce;
      ${opt.pane ? 'uniform sampler2D uFrostTex;' : ''}
      ${opt.mirror ? 'uniform samplerCube uCube;' : ''}
      vec3 villaBox(vec3 d) { if (uBoxOn < 0.5) return d; vec3 a = (uBoxMax - vWorldP) / d, b = (uBoxMin - vWorldP) / d, m = max(a, b); float t = max(min(min(m.x, m.y), m.z), 0.0); return vWorldP + d * t - uEnvPos; }`
      )
      .replace('#include <clipping_planes_fragment>', 'if (dot(vWorldP, uCutN) > uCut) discard;')
      .replace(
        '#include <lights_fragment_begin>',
        `${LIGHTS_BEGIN}
      float bw = exp2(vBake.w * 0.28); vec3 btint = vec3(bw, 1.0, 1.0 / bw); btint /= dot(btint, vec3(0.2126, 0.7152, 0.0722));
      vec3 bakeE = btint * (uSky * vBake.x + uBounceC * vBake.y) + uLampTint * vBake.z;
      irradiance += bakeE * PI;`
      )
      .replace(
        '#include <lights_fragment_maps>',
        `
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
      { vec3 rv = reflect(-geometry.viewDir, geometry.normal); rv = inverseTransformDirection(normalize(mix(rv, geometry.normal, material.specularRoughness * material.specularRoughness)), viewMatrix); rv = villaBox(rv);
        ${opt.mirror ? 'radiance += textureCube(uCube, rv).rgb;' : `float occ = clamp(dot(bakeE, vec3(0.333)) * 3.2 + 0.25, 0.0, 1.0); radiance += textureCubeUV(envMap, normalize(rv), material.specularRoughness).rgb * uEnvK * ${opt.outdoor ? '1.0' : 'mix(1.0, occ, 0.7)'};`} }
      #endif`
      )
      .replace(
        '#include <tonemapping_fragment>',
        opt.outdoor ? 'gl_FragColor.rgb = villaFog(gl_FragColor.rgb, length(vViewPosition)) * uOutK * uWinK;' : ''
      )
      .replace('#include <encodings_fragment>', 'gl_FragColor.rgb = villaOut(gl_FragColor.rgb);');
    // пыль на забытых вещах: серый налёт гуще сверху, крупное зерно, блеска нет
    if (opt.dust) {
      f = f
        .replace('#include <common>', '#include <common>\nvarying float vDustUp;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
      { float g = vh2(floor(vWorldP.xz * 260.0) + floor(vWorldP.y * 260.0) * 3.1), k = 0.35 + 0.5 * smoothstep(-0.3, 0.9, vDustUp) + 0.15 * g, l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(l), vec3(0.6, 0.58, 0.54), 0.55) * (0.85 + 0.3 * g), k * 0.8); }`
        )
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n      roughnessFactor = 1.0;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n      metalnessFactor *= 0.2;');
    }
    if (opt.glow)
      f = f.replace(
        '#include <emissivemap_fragment>',
        `totalEmissiveRadiance *= ${opt.glow === 'fire' ? '(0.75 + 0.25 * sin(uTime * 7.0 + vWorldP.x * 90.0) * sin(uTime * 4.3 + vWorldP.z * 70.0))' : 'uGlow'};`
      );
    if (opt.sheen)
      f = f.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
      diffuseColor.rgb *= 1.0 + ${opt.sheen.toFixed(2)} * 3.0 * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);`
      );
    if (opt.water)
      f = f.replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
      { vec2 p = vWorldP.xz * 7.0; float t = uTime; vec2 g = vec2(sin(p.x * 1.3 + p.y * 0.7 + t * 1.7) + 0.7 * sin(p.x * 2.9 - p.y * 2.1 - t * 2.3) + 0.5 * sin(p.y * 5.1 + p.x * 3.7 + t * 3.1), cos(p.y * 1.5 - p.x * 0.6 + t * 1.9) + 0.7 * sin(p.y * 3.1 + p.x * 1.9 - t * 2.1)); vec3 wn = normalize(vec3(g.x * 0.045 * (1.0 - uIce) * (1.0 + 1.5 * uRain), 1.0, g.y * 0.045 * (1.0 - uIce) * (1.0 + 1.5 * uRain))); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }`
      );
    // листва на ветру: только снаружи
    if (opt.sway)
      s.vertexShader = s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      { float hgt = clamp((position.y + 0.7) / 7.0, 0.0, 1.0); vec3 w = vec3(sin(uTime * 1.9 + position.x * 0.8 + position.z * 0.3) + 0.5 * sin(uTime * 3.7 + position.z * 1.7), 0.15 * sin(uTime * 2.3 + position.x), cos(uTime * 1.4 + position.x * 0.5) + 0.4 * sin(uTime * 4.1 + position.y)); transformed += w * hgt * (0.012 + 0.085 * uWind * uWind); }`
      );
    // занавески у открытого окна: низ колышется, карниз неподвижен
    if (opt.cloth)
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\n uniform float uDraft, uFloorY;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
      { float k = clamp((uFloorY + 2.95 - position.y) / 2.95, 0.0, 1.0); transformed.xz += vec2(sin(uTime * 2.1 + position.x * 3.0 + position.z * 2.0 + position.y * 1.3), cos(uTime * 1.7 + position.z * 3.0 + position.y)) * 0.045 * uDraft * k * k; }`
        );
    // лиственные: листья опадают по одной карточке, осенью желтеют, весной светлее
    if (opt.decid)
      f = f.replace(
        '#include <alphatest_fragment>',
        `#include <alphatest_fragment>
      { float h = vh2(floor(vWorldP.xz * 3.0) + floor(vWorldP.y * 3.0) * 7.13); if (h > uLeaf) discard;
        float k = vh2(floor(vWorldP.xz * 1.3) + 3.1), lum = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); vec3 au = mix(mix(vec3(0.95, 0.62, 0.12), vec3(0.85, 0.3, 0.08), k), vec3(0.55, 0.42, 0.16), step(0.8, k)) * lum * 2.6;
        diffuseColor.rgb = mix(diffuseColor.rgb, au, uAutumn * smoothstep(0.0, 0.6, uAutumn * 1.3 - h * 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.15, 1.25, 0.75), uSpring); }`
      );
    // цветы: цветут с мая по октябрь
    if (opt.bloom)
      f = f.replace(
        '#include <alphatest_fragment>',
        `#include <alphatest_fragment>
      if (vh2(floor(vWorldP.xz * 6.0) + floor(vWorldP.y * 6.0) * 3.7) > uBloom) discard;`
      );
    // снаружи: мокрая земля и снег на всём, что смотрит вверх; под портиком сухо
    if (opt.outdoor && !opt.pane && !opt.water)
      f = f.replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
      { float up = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)); bool cover = abs(vWorldP.x) < 4.4 && vWorldP.z > 8.8 && vWorldP.z < 12.7 && vWorldP.y < 6.5;
        if (!cover) { float wet = uWet * smoothstep(0.3, 0.9, up); diffuseColor.rgb *= 1.0 - 0.42 * wet; roughnessFactor = mix(roughnessFactor, 0.14, wet * 0.85);
          float n = vn2(vWorldP.xz * 1.7 + vWorldP.y) * 0.6 + vn2(vWorldP.xz * 7.0) * 0.4, sn = uSnow * smoothstep(0.2, 0.65, up) * smoothstep(0.3, 0.5, n + uSnow * 0.42);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.92, 0.96), sn); roughnessFactor = mix(roughnessFactor, 0.85, sn); } }`
      );
    // оконное стекло: иней от рамы и снизу, капли и подтёки дождя
    if (opt.pane)
      f = f
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
      { vec2 cell = fract(vUv), id = floor(vUv); float edge = min(min(cell.x, 1.0 - cell.x), min(cell.y, 1.0 - cell.y)) * 2.0, fr = 0.0;
        if (uFrost > 0.0) { float h = vh2(id + floor(vWorldP.xz * 0.5) * 3.1), k = floor(h * 8.0); vec2 c2 = vec2(fract(h * 7.3) > 0.5 ? 1.0 - cell.x : cell.x, cell.y);
          vec2 fq = (vec2(mod(k, 4.0), floor(k / 4.0)) + 0.006 + c2 * 0.988) * vec2(0.25, 0.5); vec4 ft = texture2D(uFrostTex, fq);
          float reach = uFrost * 1.06, haze = uFrost * 1.05 - edge * 0.95 - cell.y * 0.28;
          vec4 fb = texture2D(uFrostTex, fq, 2.5); float grown = smoothstep(0.0, 0.05, reach - ft.g);
          // ветвь — плотная, вокруг неё изморозь светлее стекла (ореол из размытого уровня)
          fr = max(max(pow(ft.r, 0.7) * grown, fb.r * 0.55 * smoothstep(0.0, 0.08, reach - fb.g)), 0.45 * smoothstep(-0.05, 0.25, haze - 0.3) * (0.7 + 0.3 * vn2(vUv * 9.0))); }
        vec2 p = vec2(vWorldP.x + vWorldP.z, vWorldP.y); float d = 0.0;
        if (uRain > 0.0) { const vec2 e = vec2(0.004, 0.0); float h0 = villaDrop(p, uTime), hx = villaDrop(p + e, uTime) - h0, hy = villaDrop(p + e.yx, uTime) - h0; d = h0 * uRain;
          vec3 wn = inverseTransformDirection(normal, viewMatrix), ua = abs(wn.x) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0); wn = normalize(wn - (ua * hx + vec3(0.0, 1.0, 0.0) * hy) * 60.0 * uRain); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }
        diffuseColor.a = mix(diffuseColor.a, 0.2, d); diffuseColor.rgb *= 1.0 - 0.35 * d; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.95, 1.0), fr); diffuseColor.a = mix(diffuseColor.a, 0.82, fr); roughnessFactor = mix(roughnessFactor, 0.75, fr); }`
        )
        .replace(
          'vec3 villaBox(vec3 d)',
          `float villaDrop(vec2 p, float t) { vec2 g = p * vec2(9.0, 3.2), i = floor(g), f = fract(g) - 0.5; float h = vh2(i), y = fract(h * 13.7 - t * (0.12 + h * 0.2)); vec2 c = vec2((h - 0.5) * 0.5, 0.5 - y), q = (f - c) * vec2(1.0, 0.5);
        float drop = smoothstep(0.16, 0.05, length(q)), dy = f.y - c.y, trail = smoothstep(0.05, 0.0, abs(f.x - c.x - 0.03 * sin(dy * 9.0))) * smoothstep(0.0, 0.03, dy) * (1.0 - smoothstep(0.0, 0.6, dy)) * 0.45;
        vec2 g2 = p * 24.0, i2 = floor(g2), f2 = fract(g2) - 0.5; float st = step(0.6, vh2(i2 + 17.0)) * smoothstep(0.3, 0.1, length(f2 - (vec2(vh2(i2), vh2(i2 + 3.0)) - 0.5) * 0.5)) * 0.8; return max(drop, max(trail, st)); }
      vec3 villaBox(vec3 d)`
        );
    if (opt.water)
      f = f.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
      { if (uRain > 0.0 && uIce < 0.5) { vec2 g = vWorldP.xz * 3.0, i = floor(g), q = fract(g) - 0.5 - (vec2(vh2(i + 5.0), vh2(i + 9.0)) - 0.5) * 0.4; float ph = fract(uTime * 0.8 + vh2(i)), r = length(q); diffuseColor.rgb += vec3(0.25) * uRain * smoothstep(0.03, 0.0, abs(r - ph * 0.45)) * (1.0 - ph); }
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.8, 0.84) + 0.08 * vn2(vWorldP.xz * 5.0), uIce); diffuseColor.a = mix(diffuseColor.a, 0.97, uIce);
        float sn = uSnow * uIce * smoothstep(0.35, 0.6, vn2(vWorldP.xz * 2.3) * 0.7 + 0.3 * uSnow); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.92, 0.96), sn); }`
      );
    s.fragmentShader = f;
  };
  const key = JSON.stringify(opt);
  material.customProgramCacheKey = () => key;
  return material;
}
export const SKY_VERT =
  'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }';
export const SKY_FRAG = `${COMMON}
varying vec3 vD; uniform vec3 uZenith, uHorizon, uSunDir, uSunCol, uMoonDir; uniform float uStars, uSunOn, uScope, uCloud, uTime, uFlash, uWinK;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
void main() { vec3 d = normalize(vD); float y = max(d.y, 0.0), k = pow(1.0 - y, 4.0); vec3 c = mix(uZenith, uHorizon, k);
  float s = max(dot(d, uSunDir), 0.0); c += uSunCol * uSunOn * (1.0 - uCloud) * (0.035 * pow(s, 6.0) + 0.12 * pow(s, 60.0) + 6.0 * smoothstep(0.99985, 0.99995, s));
  if (d.y > 0.02) { vec2 q = d.xz / (d.y + 0.16) * 1.4; float f = smoothstep(0.52 - 0.5 * uCloud, 0.86 - 0.36 * uCloud, fb(q + vec2(3.0, 1.0) + vec2(uTime * 0.004, 0.0))); vec3 cl = mix(uHorizon * 1.05, vec3(dot(uHorizon, vec3(0.4))) * 1.4, 0.3) ; c = mix(c, cl * (1.0 - 0.45 * uCloud), f * (0.55 + 0.4 * uCloud) * smoothstep(0.02, 0.2, d.y)); }
  if (uStars > 0.0 && d.y > 0.0) { vec2 g = vec2(atan(d.x, d.z) * 70.0, asin(d.y) * 110.0), i = floor(g); float r = h2(i); if (r > 0.965) { vec2 o = fract(g) - 0.5; c += uStars * (r - 0.965) * 26.0 * exp(-dot(o, o) * 90.0) * smoothstep(0.0, 0.25, d.y); } }
  if (uStars > 0.0 && d.y > 0.0) {
    if (uScope > 0.5) { vec2 g = vec2(atan(d.x, d.z), asin(d.y)) * 420.0, i = floor(g); float r = h2(i + 3.0); if (r > 0.93) { vec2 o = fract(g) - 0.5 - 0.3 * (vec2(h2(i + 9.0), h2(i + 17.0)) - 0.5); c += uStars * (r - 0.93) * 6.0 * mix(vec3(0.75, 0.85, 1.2), vec3(1.2, 1.0, 0.75), h2(i + 5.0)) * exp(-dot(o, o) * 160.0); } }
    // луна: шар с терминатором, моря и кратеры
    vec3 m = normalize(uMoonDir), t = normalize(cross(vec3(0.0, 1.0, 0.0), m)), b = cross(m, t); vec3 sl = vec3(dot(t, uSunDir), dot(b, uSunDir), -dot(m, uSunDir)); float md = dot(d, m); vec2 p = vec2(dot(d, t), dot(d, b)) / 0.0085; float rr = dot(p, p);
    if (md > 0.0) { c += uStars * vec3(0.5, 0.52, 0.5) * 0.10 * (0.5 - 0.5 * dot(m, uSunDir)) * exp(-max(0.0, sqrt(rr) - 1.0) * 0.55);
      if (rr < 1.0) { vec3 n = vec3(p, sqrt(1.0 - rr)); float lit = max(0.0, dot(n, normalize(sl))); vec2 q = n.xy / (0.6 + n.z); float sea = smoothstep(0.46, 0.62, fb(q * 2.1 + 4.0)), k = 1.0; for (int a = 0; a < 3; a++) { float s = a == 0 ? 5.0 : a == 1 ? 11.0 : 23.0; vec2 g = q * s + 3.7, i = floor(g), f = fract(g) - 0.5 - 0.25 * (vec2(h2(i), h2(i + 7.0)) - 0.5); float e = length(f) / (0.16 + 0.2 * h2(i + 13.0)); k += (h2(i + 29.0) > 0.45 ? 1.0 : 0.0) * (0.22 * exp(-(e - 1.0) * (e - 1.0) * 26.0) - 0.2 * smoothstep(1.0, 0.5, e) + 0.25 * smoothstep(1.0, 0.7, e) * dot(normalize(f + 1e-4), vec2(-0.9, -0.2))); } c = mix(c, uStars * vec3(1.05, 1.0, 0.9) * (0.62 - 0.27 * sea) * k * pow(lit, 0.75) * 1.5 + c * 0.85, smoothstep(1.0, 0.97, rr)); } }
    // Сатурн с кольцом: без телескопа — жёлтая звезда
    vec3 sm = normalize(vec3(-0.12, 0.40, 0.91)), st = normalize(cross(vec3(0.0, 1.0, 0.0), sm)), sb = cross(sm, st); vec2 w = vec2(dot(d, st), dot(d, sb)) / 0.0020; if (dot(d, sm) > 0.0) { if (uScope < 0.5) c += uStars * vec3(1.0, 0.85, 0.55) * exp(-dot(w, w) * 1.6) * 0.9; else { w = mat2(0.94, 0.34, -0.34, 0.94) * w; float ring = length(vec2(w.x, w.y / 0.32)), band = smoothstep(1.32, 1.4, ring) * smoothstep(2.3, 2.22, ring) * (1.0 - 0.8 * smoothstep(0.05, 0.02, abs(ring - 1.95))), ball = smoothstep(1.0, 0.94, length(w * vec2(1.0, 1.08))); vec3 col = vec3(1.0, 0.84, 0.56) * (0.55 + 0.45 * sqrt(max(0.0, 1.0 - dot(w, w)))) * (0.92 + 0.08 * sin(w.y * 17.0)); c = mix(c, uStars * 0.62 * vec3(0.95, 0.85, 0.66), band * (w.y < 0.0 ? 1.0 : 1.0 - ball)); c = mix(c, uStars * 0.78 * col, ball * (w.y < 0.0 ? 1.0 - band : 1.0)); } }
    // Юпитер на градус южнее Сатурна — великое соединение 14 сентября 1921 года, только ночью, как его запомнил строитель
    vec3 jm = normalize(sm - sb * 0.0181), jt = normalize(cross(vec3(0.0, 1.0, 0.0), jm)), jb = cross(jm, jt); vec2 jw = vec2(dot(d, jt), dot(d, jb)) / 0.0020; if (dot(d, jm) > 0.0) { if (uScope < 0.5) c += uStars * vec3(1.0, 0.95, 0.86) * exp(-dot(jw, jw) * 1.3) * 1.4; else { jw /= 2.1; float r2 = dot(jw, jw); if (r2 < 1.0) { float band = 0.5 + 0.5 * sin(jw.y * 9.0 + 0.8 * sin(jw.x * 3.0)), limb = sqrt(1.0 - r2); vec3 col = mix(vec3(0.82, 0.68, 0.52), vec3(0.98, 0.94, 0.86), band) * (0.45 + 0.55 * limb); col = mix(col, vec3(0.78, 0.45, 0.32), smoothstep(0.05, 0.0, length(jw - vec2(0.35, -0.38))) * 0.8); c = mix(c, uStars * 0.85 * col, smoothstep(1.0, 0.96, r2)); }
      for (int q = 0; q < 4; q++) { float fq = float(q), xo = (fq < 2.0 ? -1.0 : 1.0) * (1.7 + fq * 1.3); vec2 mo = jw - vec2(xo, 0.02 * fq); c += uStars * vec3(0.95, 0.92, 0.85) * exp(-dot(mo, mo) * 90.0) * 0.8; } } }
  }
  c += uFlash * vec3(0.8, 0.85, 1.0) * (0.6 + 0.4 * d.y); gl_FragColor = vec4(villaOut(c * uWinK), 1.0); }`;
export const FIRE_VERT =
  'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
export const FIRE_FRAG = `${COMMON}
varying vec2 vU; uniform float uTime, uSeed, uPower;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() { float t = uTime * 1.5 + uSeed * 9.0; vec2 p = vec2((vU.x - 0.5) * 2.0, vU.y); float n = n2(vec2(p.x * 3.0 + uSeed * 5.0, p.y * 2.6 - t * 1.7)) * 0.65 + n2(vec2(p.x * 7.0, p.y * 6.0 - t * 3.1)) * 0.35;
  float w = 0.82 * pow(1.0 - p.y, 0.7) * (0.55 + 0.75 * n2(vec2(p.x * 2.4 + uSeed * 3.0, t * 0.8))); float a = smoothstep(0.0, 0.5, w - abs(p.x) - p.y * 0.32 + (n - 0.5) * 0.75) * smoothstep(0.0, 0.08, p.y);
  vec3 c = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.72, 0.28), smoothstep(0.25, 0.95, a)) * a * uPower * 1.6; gl_FragColor = vec4(uTone > 0.5 ? villaOut(c) : c, 1.0); }`;
export const JET_VERT =
  'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
export const JET_FRAG = `${COMMON}
varying vec2 vU; uniform float uTime; uniform vec3 uJet; float h1(float x) { return fract(sin(x * 91.7) * 4375.5); }
void main() { float q = vU.x * 34.0 - uTime * 15.0, i = floor(q), f = fract(q), n = mix(h1(i), h1(i + 1.0), f * f * (3.0 - 2.0 * f)), e = 1.0 - abs(vU.y * 2.0 - 1.0); float a = (0.25 + 0.6 * n) * smoothstep(0.0, 0.5, e) * (1.0 - 0.5 * vU.x); gl_FragColor = vec4(villaOut(uJet), a * 0.7); }`;

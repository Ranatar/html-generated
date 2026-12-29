// Глаз четырёхмерца: перспективная камера с трёхмерной сетчаткой N³. Из каждого вокселя в 4D-сцену идёт луч;
// видимость честная (ближайшее пересечение). Примитивы: гиперпрямоугольники (с поворотом), трёхмерные сферы
// и выпуклые многогранники ℝ⁴, заданные полупространствами (у каждой ячейки-грани свой цвет).
import { dot, sub, add, scale, normalize } from './vecn.js';

const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];

// Камера: позиция C, строки frame = [a, b, c, d]: три оси сетчатки и направление взгляда; fov — полный угол.
export function retinaRay(cam, N, i, j, k) {
  const tf = Math.tan(cam.fov / 2);
  const q = [((i + 0.5) / N) * 2 - 1, ((j + 0.5) / N) * 2 - 1, ((k + 0.5) / N) * 2 - 1];
  const [a, b, c, d] = cam.frame;
  return normalize([0, 1, 2, 3].map((m) => d[m] + tf * (q[0] * a[m] + q[1] * b[m] + q[2] * c[m])));
}

// Луч и гиперпрямоугольник (в локальной рамке: R — строки осей, center): {t, axis, sign} или null.
export function rayBox4(o, v, box) {
  const lo0 = box.lo, hi0 = box.hi;
  const R = box.R, c = box.center || [0, 0, 0, 0];
  const ol = R ? R.map((row) => dot(row, sub(o, c))) : sub(o, c), vl = R ? R.map((row) => dot(row, v)) : v;
  let tn = -Infinity, tf = Infinity, ax = -1, sg = 0;
  for (let k = 0; k < 4; k++) {
    if (Math.abs(vl[k]) < 1e-12) { if (ol[k] < lo0[k] || ol[k] > hi0[k]) return null; continue; }
    let t1 = (lo0[k] - ol[k]) / vl[k], t2 = (hi0[k] - ol[k]) / vl[k];
    let s = -1;
    if (t1 > t2) { const x = t1; t1 = t2; t2 = x; s = 1; }
    if (t1 > tn) { tn = t1; ax = k; sg = s; }
    if (t2 < tf) tf = t2;
    if (tn > tf) return null;
  }
  if (tf < 0) return null;
  if (tn < 0) return null; // камера внутри — не рисуем
  return { t: tn, axis: ax, sign: sg };
}
// Выпуклый политоп {x : n_i·x ≤ h_i}: вход — наибольший из «входных» параметров, выход — наименьший из «выходных».
export function rayPoly4(o, v, p) {
  let tn = -Infinity, tf = Infinity, f = -1;
  for (let i = 0; i < p.facets.length; i++) {
    const F = p.facets[i], dn = dot(F.n, v), s = F.h - dot(F.n, o);
    if (Math.abs(dn) < 1e-12) { if (s < 0) return null; continue; }
    const t = s / dn;
    if (dn < 0) { if (t > tn) { tn = t; f = i; } } else if (t < tf) tf = t;
    if (tn > tf) return null;
  }
  if (tn < 0 || f < 0) return null;
  return { t: tn, facet: f };
}
export function raySphere4(o, v, sph) {
  const oc = sub(o, sph.c);
  const b = dot(oc, v), cc = dot(oc, oc) - sph.r * sph.r, h = b * b - cc;
  if (h < 0) return null;
  const t = -b - Math.sqrt(h);
  return t > 0 ? { t } : null;
}

// Цвет попадания: у ящика — по грани (если заданы faceColors) или его цвет; лёгкое затенение по нормали.
function shade(prim, hit, v) {
  let col = prim.rgb;
  if (prim.kind === 'poly') return prim.facets[hit.facet].rgb.slice();
  if (prim.faceColors && hit.axis >= 0) col = prim.faceColors[hit.axis * 2 + (hit.sign > 0 ? 1 : 0)];
  let nl = 1;
  if (prim.kind === 'sphere') nl = 1;
  return col.map((x) => Math.round(x * (0.75 + 0.25 * nl)));
  void v;
}

/**
 * Сетчатка: N³ вокселей. Возвращает {rgba: Uint8Array(N³·4), id: Int16Array(N³), depth: Float32Array(N³)}.
 * Индекс вокселя (i, j, k) → i + N·(j + N·k).
 */
export function computeRetina(scene, cam, N) {
  const rgba = new Uint8Array(N * N * N * 4), id = new Int16Array(N * N * N).fill(-1), depth = new Float32Array(N * N * N);
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const v = retinaRay(cam, N, i, j, k);
    let best = Infinity, bp = null, bh = null, bi = -1;
    scene.prims.forEach((p, pi) => {
      const hit = p.kind === 'box' ? rayBox4(cam.C, v, p) : p.kind === 'poly' ? rayPoly4(cam.C, v, p) : raySphere4(cam.C, v, p);
      if (hit && hit.t < best) { best = hit.t; bp = p; bh = hit; bi = pi; }
    });
    const o = i + N * (j + N * k);
    if (bp) {
      const c = shade(bp, bh, v);
      rgba[o * 4] = c[0]; rgba[o * 4 + 1] = c[1]; rgba[o * 4 + 2] = c[2]; rgba[o * 4 + 3] = 255;
      id[o] = bi; depth[o] = best;
    }
  }
  return { rgba, id, depth, N };
}

// ── сцены ──
const ROOMC = ['#c8963e', '#4a5aa8', '#bcd8e2', '#5a524c', '#7f9a84', '#b8613f', '#d9b25a', '#a9b0bf'];
// Тессеракт снаружи: восемь ячеек — восемь цветов комнат (порядок граней: x−, x+, y−, y+, z−, z+, w−, w+).
export function sceneTesseract(R = null) {
  const fc = [ROOMC[1], ROOMC[0], ROOMC[3], ROOMC[2], ROOMC[5], ROOMC[4], ROOMC[7], ROOMC[6]].map(hex);
  return { prims: [{ kind: 'box', lo: [-1, -1, -1, -1], hi: [1, 1, 1, 1], R, center: [0, 0, 0, 0], rgb: [200, 200, 200], faceColors: fc, name: 'тессеракт' }] };
}
// Любой из шести правильных политопов снаружи: ячейки — грани-полупространства, цвета — комнат его дома
// (colors[i] — цвет ячейки i, «#rrggbb»). Описанный радиус — 1,9 (как у тессеракта-ящика ±1 — около 2).
export function scenePolytope(P, colors, title) {
  const k = 1.9 / Math.hypot(...P.verts[0]);
  const facets = P.cells.map((c, i) => {
    const n = normalize(c.normal), h = dot(n, P.verts[c.verts[0]]) * k;
    return { n, h, rgb: colors && colors[i] ? hex(colors[i]) : [200, 200, 200] };
  });
  return { prims: [{ kind: 'poly', facets, rgb: [200, 200, 200], name: title }] };
}
// Трёхмерный дом (упрощённый план виллы) в гиперплоскости w = 0: стены и вещи — тонкие по w.
export const VILLA = {
  rooms: [
    { name: 'фойе', x: [-1.5, 1.5], z: [-1, 2], color: '#c9b48a' },
    { name: 'гостиная', x: [1.5, 5], z: [-1, 3], color: '#b8613f' },
    { name: 'библиотека', x: [-5, -1.5], z: [-1, 3], color: '#4a5aa8' },
    { name: 'столовая', x: [1.5, 5], z: [-5, -1], color: '#7f9a84' },
    { name: 'кухня', x: [-5, -1.5], z: [-5, -1], color: '#c8963e' },
    { name: 'галерея', x: [-1.5, 1.5], z: [-5, -1], color: '#a9b0bf' },
  ],
  things: [
    { name: 'рояль', c: [3.4, 0.5, 1.4], s: [0.8, 0.5, 0.6], color: '#2a2a2a' },
    { name: 'глобус', c: [-3.2, 0.6, 1.8], r: 0.45, color: '#5ad1ff' },
    { name: 'стол', c: [3.2, 0.4, -3], s: [1.2, 0.4, 0.6], color: '#8a5a3a' },
    { name: 'плита', c: [-3.8, 0.45, -4.3], s: [0.6, 0.45, 0.4], color: '#e0e0e0' },
    { name: 'часы', c: [0, 1, 1.6], s: [0.25, 1, 0.2], color: '#d9b25a' },
    { name: 'скульптура', c: [0, 0.7, -3], r: 0.5, color: '#ffffff' },
  ],
};
export function sceneVilla() {
  const prims = [], hw = 0.03, H = 2.6, t = 0.2;
  for (const r of VILLA.rooms) {
    prims.push({ kind: 'box', lo: [r.x[0], -0.35, r.z[0], -hw], hi: [r.x[1], 0, r.z[1], hw], rgb: hex(r.color), name: 'пол: ' + r.name, group: r.name });
    // стены по периметру с проёмом посредине каждой стены
    const walls = [[r.x[0], r.x[1], r.z[0], r.z[0]], [r.x[0], r.x[1], r.z[1], r.z[1]], [r.x[0], r.x[0], r.z[0], r.z[1]], [r.x[1], r.x[1], r.z[0], r.z[1]]];
    for (const [x0, x1, z0, z1] of walls) {
      const alongX = z0 === z1;
      const L0 = alongX ? x0 : z0, L1 = alongX ? x1 : z1, mid = (L0 + L1) / 2;
      for (const [a, b] of [[L0, mid - 0.5], [mid + 0.5, L1]]) {
        prims.push({ kind: 'box', lo: alongX ? [a, 0, z0 - t / 2, -hw] : [x0 - t / 2, 0, a, -hw], hi: alongX ? [b, H, z0 + t / 2, hw] : [x0 + t / 2, H, b, hw], rgb: [210, 205, 195], name: 'стена', group: r.name });
      }
    }
  }
  for (const th of VILLA.things) {
    if (th.r) prims.push({ kind: 'sphere', c: [...th.c, 0], r: th.r, rgb: hex(th.color), name: th.name });
    else prims.push({ kind: 'box', lo: [...th.c.map((x, k) => x - th.s[k]), -hw], hi: [...th.c.map((x, k) => x + th.s[k]), hw], rgb: hex(th.color), name: th.name });
  }
  return { prims };
}
// Камера, смотрящая вдоль +w из точки (0, 0, 0, −D) (или с поворотом всей рамки).
export function camAlongW(D, fov = 1.0, R = null) {
  const frame = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
  const C = [0, 0, 0, -D];
  if (!R) return { C, frame, fov };
  return { C: R.map((row) => dot(row, C)), frame: frame.map((f) => R.map((row) => dot(row, f))), fov };
}
// Проверка «всё нутро сразу»: каждый объект трёхмерного дома виден хотя бы одним вокселем и не заслонён.
export function villaVisibility(N = 48) {
  const sc = sceneVilla();
  const cam = { C: [0, 1.2, -1, -9], frame: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]], fov: 1.2 };
  const ret = computeRetina(sc, cam, N);
  const seen = new Set(ret.id);
  const named = sc.prims.map((p, i) => ({ i, name: p.name })).filter((p) => p.name !== 'стена');
  const visible = named.filter((p) => seen.has(p.i));
  return { total: named.length, visible: visible.length, ok: visible.length === named.length, ret, cam, scene: sc };
}
export { add, scale, ROOMC };

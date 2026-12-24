// Атрибуты запечённого света вершины: небо, теплота и пятый опорный час; четыре часа солнца; восемь групп ламп и их номера.
import * as THREE from 'three';
export const LIGHT_ATTRS = ['aLight', 'aSun', 'aLamp', 'aLamp2', 'aGroup', 'aGroup2'];
export const IDS = new Set(['aGroup', 'aGroup2']);
/** Пустые атрибуты света для сетки, свет которой задан иначе. */
export function blankLight(g, n) {
  for (const k of LIGHT_ATTRS) g.setAttribute(k, new THREE.BufferAttribute(new Uint8Array(n * 4), 4, !IDS.has(k)));
}
/** Свет вершины i сетки как плоский список 24 чисел в порядке LIGHT_ATTRS. */
export const lightRecord = (g, i) =>
  LIGHT_ATTRS.flatMap(k => Array.from(g.attributes[k].array.subarray(i * 4, i * 4 + 4)));
/** Свет для сетки по образцу record: яркости умножены на f(i), теплота и номера групп переписаны как есть. */
export function shadeLight(g, record, f) {
  const n = g.attributes.position.count,
    A = Object.fromEntries(LIGHT_ATTRS.map(k => [k, new Uint8Array(n * 4)]));
  for (let i = 0; i < n; i++) {
    const k = f(i);
    LIGHT_ATTRS.forEach((a, j) => {
      for (let c = 0; c < 4; c++) {
        const v = record[j * 4 + c];
        A[a][i * 4 + c] = IDS.has(a) || (a === 'aLight' && c === 1) ? v : Math.min(255, v * k);
      }
    });
  }
  for (const k of LIGHT_ATTRS) g.setAttribute(k, new THREE.BufferAttribute(A[k], 4, !IDS.has(k)));
}

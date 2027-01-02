// Счётчиковый генератор Philox4x32-10 (Salmon et al., 2011). Состояния нет: величина задаётся адресом.
import { sha256Words } from './sha256.js';

const M0 = 0xd2511f53,
  M1 = 0xcd9e8d57,
  W0 = 0x9e3779b9,
  W1 = 0xbb67ae85;

function mulhi(a, b) {
  const ah = a >>> 16,
    al = a & 0xffff,
    bh = b >>> 16,
    bl = b & 0xffff;
  const ll = al * bl,
    lh = al * bh,
    hl = ah * bl;
  const mid = (ll >>> 16) + (lh & 0xffff) + (hl & 0xffff);
  return (ah * bh + (lh >>> 16) + (hl >>> 16) + (mid >>> 16)) >>> 0;
}

/** @returns {[number,number,number,number]} четыре 32-битных слова */
export function philox(c0, c1, c2, c3, k0, k1) {
  for (let i = 0; i < 10; i++) {
    const h0 = mulhi(M0, c0),
      l0 = Math.imul(M0, c0) >>> 0;
    const h1 = mulhi(M1, c2),
      l1 = Math.imul(M1, c2) >>> 0;
    c0 = (h1 ^ c1 ^ k0) >>> 0;
    c1 = l1;
    c2 = (h0 ^ c3 ^ k1) >>> 0;
    c3 = l0;
    k0 = (k0 + W0) >>> 0;
    k1 = (k1 + W1) >>> 0;
  }
  return [c0, c1, c2, c3];
}

const keys = new Map();
function keyOf(seed, system, lineage, kind) {
  const s = JSON.stringify([seed, system, lineage, kind]);
  let k = keys.get(s);
  if (!k) {
    const w = sha256Words(s);
    k = [w[0], w[1]];
    if (keys.size > 20000) keys.clear();
    keys.set(s, k);
  }
  return k;
}

/**
 * Две равномерные величины из [0, 1) по адресу. Номер ветви в адрес не входит намеренно:
 * копии мира получают общий шум.
 */
export function uniform2({ seed, system, lineage, kind, tick, sample = 0 }) {
  const [k0, k1] = keyOf(seed, system, lineage, kind);
  const [a, b, c, d] = philox(tick >>> 0, Math.floor(tick / 0x100000000) >>> 0, sample >>> 0, 0, k0, k1);
  return [((a >>> 5) * 67108864 + (b >>> 6)) / 9007199254740992, ((c >>> 5) * 67108864 + (d >>> 6)) / 9007199254740992];
}

/** Две независимые нормальные величины (Бокс — Мюллер). */
export function normal2(addr) {
  const [u, v] = uniform2(addr);
  const r = Math.sqrt(-2 * Math.log(1 - u));
  return [r * Math.cos(2 * Math.PI * v), r * Math.sin(2 * Math.PI * v)];
}

/** Вероятность хотя бы одного события процесса интенсивности rate за время dt. */
export const hazard = (rate, dt) => (rate > 0 ? -Math.expm1(-rate * dt) : 0);
export const occurs = (addr, rate, dt) => rate > 0 && uniform2(addr)[0] < hazard(rate, dt);

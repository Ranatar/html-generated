// Каноническая запись: порядок ключей, числа, запрет NaN и бесконечности. Основа всех хешей.
import { sha256 } from './sha256.js';

export function canon(v, path = '$') {
  if (v === null || typeof v === 'boolean' || typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new Error(`canon: не конечное число в ${path}`);
    return JSON.stringify(v); // −0 пишется как 0, поэтому шаг обязан не оставлять −0 (см. vec.js, pz)
  }
  if (Array.isArray(v)) return '[' + v.map((x, i) => canon(x, `${path}[${i}]`)).join(',') + ']';
  if (typeof v === 'object') {
    const keys = Object.keys(v)
      .filter(k => v[k] !== undefined)
      .sort();
    return '{' + keys.map(k => JSON.stringify(k) + ':' + canon(v[k], `${path}.${k}`)).join(',') + '}';
  }
  throw new Error(`canon: недопустимый тип ${typeof v} в ${path}`);
}

export const hashOf = v => sha256(canon(v));

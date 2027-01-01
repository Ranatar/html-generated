// Векторы — обычные массивы из трёх чисел; функции ничего не меняют на месте.
/** @typedef {readonly [number, number, number]} Vec3 */
export const pz = (x) => x + 0; // −0 → 0: в файле знак нуля теряется, в мире его быть не должно
export const vec = (x, y, z) => [x + 0, y + 0, z + 0];
export const add = (a, b) => vec(a[0] + b[0], a[1] + b[1], a[2] + b[2]);
export const sub = (a, b) => vec(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const scale = (a, k) => vec(a[0] * k, a[1] * k, a[2] * k);
export const addScaled = (a, b, k) => vec(a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => vec(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]);
export const norm = (a) => Math.sqrt(dot(a, a));
export const unit = (a) => { const n = norm(a); return n > 0 ? scale(a, 1 / n) : vec(0, 0, 0); };
export const isVec3 = (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);

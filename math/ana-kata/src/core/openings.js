// Проёмы в гранях — в координатах ℝ⁴ точки на грани, поэтому с обеих сторон общей грани это одно отверстие.
// Два вида:
//   круг  {type: DISC, C, r}            — проходимо, если |X − C| < r (X и C лежат в плоскости грани);
//   арка  {type: ARCH, M, e, u, w, h, k} — от порога: M — середина ребра-порога, e — направление ребра,
//         u — внутрь грани перпендикулярно ребру; t = (X − M)·u, s = (X − M)·e − k·t; проходимо, если |s| < w и t < h.
//         k — наклон: на скатном полу «верх» посетителя не перпендикулярен порогу, и арка — параллелограмм,
//         косяки которого идут вдоль этого верха (k = 0 — прямоугольник); rr — радиус скругления верхних углов.
// У грани их может быть несколько: точка проходима, если её пропускает хоть один.
import { dot, sub, norm } from './vecn.js';

export const DISC = 1, ARCH = 2;
export const MAX_OPENINGS = 2;            // столько проёмов на грань умеет шейдер

export const disc = (C, r) => ({ type: DISC, C: C.slice(), r });
export const arch = (M, e, u, w, h, k = 0, rr = 0) => ({ type: ARCH, M: M.slice(), e: e.slice(), u: u.slice(), w, h, k, rr });

export function inOpening(o, X, shrink = 0) {
  if (o.type === DISC) return norm(sub(X, o.C)) < o.r - shrink;
  const d = sub(X, o.M), t = dot(d, o.u), a = Math.abs(dot(d, o.e) - (o.k || 0) * t), rr = o.rr || 0;
  if (!(a < o.w - shrink && t < o.h - shrink)) return false;
  // скруглённые верхние углы: в угловом квадрате — внутри дуги радиуса rr
  if (rr > 0 && a > o.w - rr && t > o.h - rr) return Math.hypot(a - (o.w - rr), t - (o.h - rr)) < rr - shrink;
  return true;
}
export const passOpenings = (list, X, shrink = 0) => !!list && list.some((o) => inOpening(o, X, shrink));

// Расстояние до края проёма (для рамки-затемнения в шейдере; здесь — для проверок).
export function openingFrame(o, X) {
  if (o.type === DISC) return Math.abs(norm(sub(X, o.C)) - o.r);
  const d = sub(X, o.M), t = dot(d, o.u), a = Math.abs(dot(d, o.e) - (o.k || 0) * t);
  return Math.min(Math.abs(a - o.w) + Math.max(t - o.h, 0), Math.abs(t - o.h) + Math.max(a - o.w, 0));
}

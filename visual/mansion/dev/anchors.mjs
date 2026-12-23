// Опоры мест памяти: где на месте лежит вещь. Луч вниз от точки места до первой горизонтальной грани;
// если её нет — луч вбок до ближайшей стены. Тип поверхности — по названию места, материалу и высоте.
// Ручные поправки — в OVERRIDE. Результат: src/rooms/anchors.js. Запуск: node dev/anchors.mjs
import fs from 'node:fs';
import { buildHouse } from '../src/build/index.js';
import { LOCI } from '../src/rooms/index.js';
import { FLOORS } from '../src/core/house.js';

const { batches } = buildHouse(), tris = [];
for (const b of Object.values(batches)) { if (b.layer === 'glass') continue; const P = b.pos, I = b.idx; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, c = I[i + 1] * 3, d = I[i + 2] * 3; tris.push([P[a], P[a + 1], P[a + 2], P[c], P[c + 1], P[c + 2], P[d], P[d + 1], P[d + 2], b.mat, b.zone]); const t = tris.at(-1), u = [t[3] - t[0], t[4] - t[1], t[5] - t[2]], w = [t[6] - t[0], t[7] - t[1], t[8] - t[2]]; t.area = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; } }
/** Пересечение луча с треугольником (Мёллер — Трумбор): расстояние и нормаль. */
function hit(o, v, t) {
  const e1 = [t[3] - t[0], t[4] - t[1], t[5] - t[2]], e2 = [t[6] - t[0], t[7] - t[1], t[8] - t[2]], p = [v[1] * e2[2] - v[2] * e2[1], v[2] * e2[0] - v[0] * e2[2], v[0] * e2[1] - v[1] * e2[0]], det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2];
  if (Math.abs(det) < 1e-9) return null; const s = [o[0] - t[0], o[1] - t[1], o[2] - t[2]], u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det; if (u < 0 || u > 1) return null;
  const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], w = (v[0] * q[0] + v[1] * q[1] + v[2] * q[2]) / det; if (w < 0 || u + w > 1) return null;
  const d = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det; if (d < 1e-4) return null;
  const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n); return { d, n: n.map(x => x / l), mat: t[9] };
}
// сетка 0,5 м по плану, чтобы луч перебирал только свои клетки
const CELL = 0.5, grid = new Map(), key = (i, k) => i * 100003 + k;
tris.forEach((t, n) => { const i0 = Math.floor(Math.min(t[0], t[3], t[6]) / CELL), i1 = Math.floor(Math.max(t[0], t[3], t[6]) / CELL), k0 = Math.floor(Math.min(t[2], t[5], t[8]) / CELL), k1 = Math.floor(Math.max(t[2], t[5], t[8]) / CELL);
  if ((i1 - i0 + 1) * (k1 - k0 + 1) > 60000) return; for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) { const g = grid.get(key(i, k)); if (g) g.push(n); else grid.set(key(i, k), [n]); } });
function cast(o, v, max, minArea = 0) {
  let best = null; const seen = new Set(), steps = Math.ceil(max / (CELL / 2)) + 1;
  for (let s = 0; s <= steps; s++) { const d = Math.min(max, s * CELL / 2), i = Math.floor((o[0] + v[0] * d) / CELL), k = Math.floor((o[2] + v[2] * d) / CELL);
    for (const n of grid.get(key(i, k)) || []) { if (seen.has(n)) continue; seen.add(n); const t = tris[n]; if (minArea && t.area < minArea) continue; const h = hit(o, v, t); if (h && h.d <= max && (!best || h.d < best.d)) best = h; } }
  return best;
}

// тип поверхности по названию: первое совпадение
const BY_TITLE = [[/фонтан|бассейн|купальн|ванна/i, 'water'], [/перил|балюстрад/i, 'rail'], [/рояль|граммофон/i, 'instrument'], [/камин/i, 'mantel'], [/дверь|фрамуг|карта|зеркал|часы у двери|колонн/i, 'wall'],
  [/шкаф|полк|стеллаж|горка|витрин|стремянк/i, 'shelf'], [/скамь|диван|кресл|кушетк|канапе|шезлонг|банкетк|изголовье|спинк/i, 'seat'], [/ступен|кольцо|солнечные часы|ваза на|ваза у/i, 'stone'],
  [/под люстрой|пальм|статуя|манекен|конь|сундук|душев|сфера|телескоп|макет|голова/i, 'floor']];
const OVERRIDE = {
  // места, где вещь лучше лежит не там, куда смотрит луч
  'court-1': { p: [0.9, 1.51, 28.6], surface: 'water' }, 'garden-2': { surface: 'stone' }, 'foyer-3': { surface: 'floor' }, 'attic-1': { surface: 'table' }, 'library-4': { surface: 'floor' }, 'gallery-1': { surface: 'stone' }, 'dining-1': { surface: 'wall' },
};
const floorY = l => { const z = { court: 0, portico: 0, garden: 0, side: 0, terrace: 0 }[l.zone]; if (z !== undefined) return z; return FLOORS.reduce((a, f) => !f.hidden && l.at[1] >= f.y - 0.2 && f.y > a ? f.y : a, -9); };
const out = {}, report = [];
for (const l of LOCI) {
  const o = l.at.slice(), fy = floorY(l); let surface = (BY_TITLE.find(([r]) => r.test(l.title)) || [0, 'table'])[1], p, n = null, how;
  // сверху — выше всех горизонтальных граней в круге 0,6 м, не мельче 8×8 см и не ниже 0,25 м над полом (мебель); ближе к центру — лучше
  let top = null; if (surface !== 'wall') for (let r = 0; r <= 0.6; r += 0.12) for (let a = 0; a < (r ? 12 : 1); a++) { const q = [o[0] + r * Math.cos(a * Math.PI / 6), o[1] + 0.3, o[2] + r * Math.sin(a * Math.PI / 6)], h = cast(q, [0, -1, 0], q[1] - fy + 0.05, surface === "rail" ? 0.0008 : 0.0064);
    if (!h || h.n[1] < 0.9) continue; const y = q[1] - h.d, water = /water|Water/.test(h.mat), ok = surface === 'water' ? water : y - fy > 0.25 || ['floor', 'stone'].includes(surface); if (!ok) continue; const score = (surface === 'water' ? 0 : y) - r * 0.8; if (!top || score > top.score) top = { score, y, q, mat: h.mat }; }
  if (top) { p = [+top.q[0].toFixed(3), +top.y.toFixed(3), +top.q[2].toFixed(3)]; how = 'вниз:' + top.mat; }
  else if (surface !== 'wall') { const h = cast([o[0], o[1] + 0.3, o[2]], [0, -1, 0], o[1] - fy + 0.4, 0.0064); p = [o[0], +(h ? o[1] + 0.3 - h.d : fy).toFixed(3), o[2]]; how = 'пол:' + (h ? h.mat : '—'); if (!['water', 'stone', 'rail'].includes(surface)) surface = 'floor'; }
  if (!p) { let best = null; for (let a = 0; a < 16; a++) { const v = [Math.cos(a * Math.PI / 8), 0, Math.sin(a * Math.PI / 8)], h = cast([o[0], o[1] - 0.25, o[2]], v, 1.6, 0.0064); if (h && Math.abs(h.n[1]) < 0.3 && (!best || h.d < best.d)) best = { ...h, v }; }
    if (best) { p = [+(o[0] + best.v[0] * (best.d - 0.02)).toFixed(3), +(o[1] - 0.25).toFixed(3), +(o[2] + best.v[2] * (best.d - 0.02)).toFixed(3)]; n = [-best.v[0], -best.v[2]].map(x => +x.toFixed(3)); how = 'вбок:' + best.mat; }
    else { p = [o[0], fy, o[2]]; how = 'пол по умолчанию'; surface = 'floor'; } }
  Object.assign(out[l.id] = { p, surface }, n ? { n } : {}, OVERRIDE[l.id] || {}); report.push(`${l.id.padEnd(18)} ${out[l.id].surface.padEnd(10)} ${how.padEnd(22)} ${l.title}`);
}
fs.writeFileSync(new URL('../src/rooms/anchors.js', import.meta.url), '// Создано dev/anchors.mjs — опоры мест дворца: точка, где лежит вещь, тип поверхности, нормаль стены.\nexport default ' + JSON.stringify(out).replace(/\},"/g, '},\n"') + ';\n');
console.log(report.join('\n'));

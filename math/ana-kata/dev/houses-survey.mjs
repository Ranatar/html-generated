// Замер ориентаций домов (приложение A плана): для каждой ориентации — невесомые, стоячие и скользкие комнаты
// при угле трения 35° и пешеходные компоненты (объединение по порогам). node dev/houses-survey.mjs
import { orientedPolytope } from '../src/core/house.js';
import { buildManifold } from '../src/core/manifold.js';
import { support, DOWN } from '../src/core/gravity.js';

export function survey(name, orient, frictionDeg = 35) {
  const P = orientedPolytope(name, orient), M = buildManifold(P, { size: 1, gravity: DOWN });
  const mu = Math.tan((frictionDeg * Math.PI) / 180);
  const S = M.cells.map((_, ci) => support(M, ci, DOWN));
  const stand = S.map((s) => !s.weightless && Math.tan(s.slope) <= mu + 1e-12);
  const res = { weightless: S.filter((s) => s.weightless).length, stand: stand.filter(Boolean).length };
  res.slippery = M.cells.length - res.weightless - res.stand;
  // пороги: оба стоят, ни один не стоит на общей грани, опорные гребни и общий гребень делят ребро
  const parent = M.cells.map((_, i) => i), find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  M.cells.forEach((c, a) => c.faces.forEach((f, fi) => {
    const b = f.nb; if (b < a || !stand[a] || !stand[b] || S[a].face === fi || S[b].face === f.back) return;
    const ra = c.faces[S[a].face].vertIds, rb = M.cells[b].faces[S[b].face].vertIds;
    if (f.vertIds.filter((v) => ra.includes(v) && rb.includes(v)).length >= 2) parent[find(a)] = find(b);
  }));
  const comp = {}; M.cells.forEach((_, i) => { if (stand[i]) comp[find(i)] = (comp[find(i)] || 0) + 1; });
  res.walk = Object.values(comp).sort((x, y) => y - x);
  return res;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const plan = { '5-cell': ['vertex', 'cell', 'edge'], tesseract: ['cell'], '16-cell': ['vertex', 'ridge'], '24-cell': ['cell', 'ridge'], '120-cell': ['cell', 'ridge'], '600-cell': ['vertex', 'edge'] };
  for (const [n, os] of Object.entries(plan)) for (const o of os) {
    const r = survey(n, o);
    console.log(n.padEnd(9), o.padEnd(7), 'невесомых', r.weightless, 'стоят', r.stand, 'скользких', r.slippery, 'пешеходные', JSON.stringify(r.walk.slice(0, 9)), r.walk.length + ' компонент');
  }
}

// Перечисление развёрток куба и тессеракта при сборке: node dev/nets.mjs → src/data/nets.json
// (в браузере перечислять не нужно: для тессеракта это 82 944 дерева и около 15 с).
import fs from 'node:fs';
import { enumerateNets, canonicalShape } from '../src/core/nets.js';
const out = {};
for (const name of ['cube', 'tesseract']) {
  const t0 = Date.now();
  const r = enumerateNets(name);
  const d = r.Wd.M.d;
  const dali = d === 3 ? canonicalShape([[0, 0, 0], [0, 1, 0], [0, 2, 0], [0, 3, 0], [1, 2, 0], [-1, 2, 0], [0, 2, 1], [0, 2, -1]]) : canonicalShape([[0, 0], [0, 1], [0, 2], [0, 3], [1, 2], [-1, 2]]);
  const nets = r.nets.map((n) => {
    const mn = n.centers[0].map((_, i) => Math.min(...n.centers.map((c) => c[i])));
    const mx = n.centers[0].map((_, i) => Math.max(...n.centers.map((c) => c[i])));
    const box = mx.map((x, i) => x - mn[i] + 1);
    // наибольшая прямая цепочка ячеек
    let line = 1;
    const set = new Set(n.centers.map((c) => c.join(',')));
    for (const c of n.centers) for (let ax = 0; ax < d; ax++) { let k = 1; const q = c.slice(); for (;;) { q[ax]++; if (!set.has(q.join(','))) break; k++; } line = Math.max(line, k); }
    return { tree: n.tree, trees: n.count, box, volume: box.reduce((a, b) => a * b, 1), line, cross: n.key === dali };
  });
  nets.sort((a, b) => (b.cross - a.cross) || (b.line - a.line) || (a.volume - b.volume));
  out[name] = { trees: r.trees, overlaps: r.overlaps, nets };
  console.log(name, r.trees, 'деревьев,', nets.length, 'развёрток,', r.overlaps, 'перекрытий,', nets.filter((n) => n.cross).length, 'крест;', Date.now() - t0, 'мс');
}
fs.writeFileSync('src/data/nets.js', '// Развёртки тессеракта и куба — считает dev/nets.mjs (npm run nets). Не править руками.\nexport default ' + JSON.stringify(out) + ';\n');

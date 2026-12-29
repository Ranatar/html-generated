// Классы развёрток перебором всех остовных деревьев (dev/netclasses.c, нужен cc; граф до 32 рёбер):
// канонические представители по группе симметрий и честная проверка перекрытий каждого класса.
// node dev/netclasses.mjs  →  src/data/net-counts.js и src/data/nets-16cell.js (не править руками)
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { netWorld, polySymmetries, netOverlaps } from '../src/core/nets.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const tmp = mkdtempSync(path.join(tmpdir(), 'netclasses-'));
const exe = path.join(tmp, 'netclasses');
execFileSync(process.env.CC || 'cc', ['-O2', '-o', exe, path.join(here, 'netclasses.c')]);
const treesOf = (m) => { const t = []; for (let i = 0; i < 32; i++) if (m >>> i & 1) t.push(i); return t; };

function classes(name) {
  const Wd = netWorld(name);
  const S = polySymmetries(Wd.P);
  const input = `${Wd.M.cells.length} ${Wd.edges.length}\n` + Wd.edges.map((e) => e.join(' ')).join('\n') + '\n' + S.length + '\n' + S.map((g) => g.ridges.join(' ')).join('\n') + '\n';
  const t0 = Date.now();
  const out = execFileSync(exe, { input, maxBuffer: 1 << 28, stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim().split('\n');
  const rows = out.map((l) => l.split(' ').map(Number)).sort((a, b) => a[0] - b[0]);
  let trees = 0;
  const overlapIdx = [];
  rows.forEach(([m, stab], i) => { trees += S.length / stab; if (netOverlaps(Wd, treesOf(m), 1).length) overlapIdx.push(i); });
  console.log(`${name}: деревьев ${trees}, группа ${S.length}, классов ${rows.length}, с перекрытиями ${overlapIdx.length} (${((Date.now() - t0) / 1000).toFixed(1)} с)`);
  return { Wd, S, rows, trees, overlapIdx };
}

const counts = {};
for (const name of ['tetrahedron', 'cube', 'octahedron', 'rhombic-dodecahedron', 'dodecahedron', 'icosahedron', '5-cell', 'tesseract', '16-cell']) {
  const r = classes(name);
  counts[name] = { trees: r.trees, group: r.S.length, classes: r.rows.length, overlaps: r.overlapIdx.length };
  if (name === '16-cell') {
    // упаковка: разности масок — varint, затем байт стабилизатора; всё в base64
    const bytes = [];
    let prev = 0;
    for (const [m, stab] of r.rows) { let d = m - prev; prev = m; while (d >= 128) { bytes.push((d & 127) | 128); d = Math.floor(d / 128); } bytes.push(d); bytes.push(stab); }
    const packed = Buffer.from(bytes).toString('base64');
    writeFileSync(path.join(here, '../src/data/nets-16cell.js'),
      '// Классы развёрток 16-ячейника — считает dev/netclasses.mjs. Не править руками.\n' +
      '// packed: base64, для каждого класса по возрастанию маски — varint разности масок (бит i — гребень i в дереве), затем байт стабилизатора.\n' +
      'export default ' + JSON.stringify({ trees: r.trees, group: r.S.length, classes: r.rows.length, overlapIdx: r.overlapIdx, packed }) + ';\n');
  }
}
// у 24-, 120- и 600-ячейника деревьев слишком много для перебора: только число деревьев (теорема Кирхгофа)
for (const name of ['24-cell', '120-cell', '600-cell']) {
  const Wd = netWorld(name);
  counts[name] = { trees: kirchhoff(Wd.M.cells.length, Wd.edges), group: polySymmetries(Wd.P).length };
  console.log(`${name}: деревьев ${counts[name].trees}, группа ${counts[name].group}`);
}
// Число остовных деревьев — определитель лапласиана без строки и столбца, точно (дроби на BigInt, метод Барейса).
function kirchhoff(n, edges) {
  const L = Array.from({ length: n - 1 }, () => new Array(n - 1).fill(0n));
  for (const [a, b] of edges) {
    if (a < n - 1) L[a][a] += 1n; if (b < n - 1) L[b][b] += 1n;
    if (a < n - 1 && b < n - 1) { L[a][b] -= 1n; L[b][a] -= 1n; }
  }
  const m = n - 1; let prev = 1n, sign = 1n;
  for (let k = 0; k < m - 1; k++) {
    if (L[k][k] === 0n) { let p = k + 1; while (p < m && L[p][k] === 0n) p++; if (p === m) return '0'; [L[k], L[p]] = [L[p], L[k]]; sign = -sign; }
    for (let i = k + 1; i < m; i++) for (let j = k + 1; j < m; j++) L[i][j] = (L[i][j] * L[k][k] - L[i][k] * L[k][j]) / prev;
    prev = L[k][k];
  }
  return String(sign * L[m - 1][m - 1]);
}
writeFileSync(path.join(here, '../src/data/net-counts.js'),
  '// Числа развёрток — считает dev/netclasses.mjs. Не править руками.\n' +
  '// trees — остовных деревьев графа смежности ячеек; classes — классов по симметрии; overlaps — классов с перекрытием.\n' +
  'export default ' + JSON.stringify(counts, null, 1) + ';\n');

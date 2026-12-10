// Вердикты всех казусов: node dev/cases.mjs
import { CASES } from '../src/data/cases.js';
import { parseDossier } from '../src/core/dossier.js';
import { analyze } from '../src/core/analyze.js';
import { show } from '../src/core/formula.js';

for (const c of CASES) {
  const t0 = Date.now();
  const a = analyze(parseDossier(c.text));
  console.log('\n## ' + c.title + ' (' + (Date.now() - t0) + ' мс)');
  for (const q of a.queries) {
    const cells = Object.entries(q.verdicts).map(([id, r]) => id + ' ' + (r.na ? '—' : r.valid ? '✓' : '✗'));
    console.log('  ' + show(q.formula) + ':  ' + cells.join('  '));
  }
  if (a.discussion) console.log('  дискуссия: ' + a.discussion.map((x) => x.accepted ? '✓' : '✗').join(' '));
}

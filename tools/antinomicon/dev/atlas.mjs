// Атлас правил в Markdown: node dev/atlas.mjs > atlas.md
import { atlas } from '../src/core/engine.js';
import { LOGIC_ORDER, logicInfo } from '../src/core/logics.js';
import { show } from '../src/core/formula.js';

const rows = atlas(LOGIC_ORDER);
const head = '| схема | ' + LOGIC_ORDER.map((id) => logicInfo(id).short).join(' | ') + ' |';
console.log(head);
console.log('|' + '---|'.repeat(LOGIC_ORDER.length + 1));
for (const r of rows) {
  const cells = LOGIC_ORDER.map((id) => { const c = r.cells[id]; return c.na ? '—' : c.valid ? '✓' : '✗'; });
  console.log('| ' + r.rule.name + ' `' + r.prem.map((f) => show(f)).join(', ') + ' ⊨ ' + show(r.concl) + '` | ' + cells.join(' | ') + ' |');
}

// Замер нейтрализаций по данным языка: сводка в консоль (Приложение A спецификации).
import { ROOTS, ROW_NAMES } from '../src/data/phonology.js';
import { MODS, ROW_KEYS, MARK, verdict, categoryDistance, modalitySteps, stemInLayer, layerMinDistance, cvdBodies, cvdLayers } from '../src/core/neutralize.js';
import { specMerges } from '../src/core/lexicon.js';

const f = (d) => (Math.floor(d * 1000) / 1000).toFixed(3);
for (const row of ROW_KEYS) {
  console.log(`\n${ROW_NAMES[row]} строка — категория (${MODS.join(' ')}) | ступени модальности`);
  for (const r of ROOTS) {
    const cat = MODS.map((m) => { const d = categoryDistance(r.id, row, m); return MARK[verdict(d)] + f(d); }).join(' ');
    const ms = modalitySteps(r.id, row).map((d) => MARK[verdict(d)]).join('');
    console.log(`  ${r.name.padEnd(11)} ${cat} | ${ms}`);
  }
}
console.log('\nступени слоя:');
for (const r of ROOTS) { const s = stemInLayer(r.id); console.log(`  ${r.name.padEnd(11)} 1–2 ${f(s.d12)}  1–3 ${f(s.d13)}  2–3 ${f(s.d23)}`); }
console.log('\nнаименьшее расстояние между слоями:', f(layerMinDistance()));
for (const k of ['protan', 'deutan', 'tritan']) {
  console.log(`${k}: тела —`, cvdBodies(k).map((p) => `${p.a}~${p.b} ${f(p.d)}`).join(', ') || 'нет', '| слои —', cvdLayers(k).map((p) => `${p.a}~${p.b} ${f(p.d)}`).join(', ') || 'нет');
}
const sm = specMerges();
console.log(`\nслияния: в сути ${sm.cte.length} групп, в облике ${sm.csv.length} групп`);

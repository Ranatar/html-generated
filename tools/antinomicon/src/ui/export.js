// Выгрузка: отчёт .md, текст досье, рисунок поля.
import { S, currentText } from './state.js';
import { show } from '../core/formula.js';
import { logicName } from './right.js';
import { download, toast } from './dom.js';
import { dossierAtoms } from '../core/dossier.js';

const fname = (ext) => (S.d.title || 'dossier').replace(/[^0-9A-Za-zА-Яа-яЁё _.-]+/g, '').trim().replace(/\s+/g, '_') + ext;

export function reportMd() {
  const a = S.analysis;
  const out = ['# ' + (S.d.title || 'Досье'), ''];
  if (S.d.intro) out.push(S.d.intro.split('\n').map((l) => '> ' + l).join('\n'), '');
  out.push('Режим: ' + { theory: 'теория', witnesses: 'свидетели', chunks: 'отсеки' }[S.d.mode] + '.', '');
  const atoms = dossierAtoms(S.d).filter((x) => x.text);
  if (atoms.length) { out.push('## Атомы', ''); for (const x of atoms) out.push('- `' + x.n + '` — ' + x.text); out.push(''); }
  out.push('## Утверждения', '');
  for (const s of S.d.statements) if (s.formula) out.push('- ' + (s.role === 'hidden' ? '~~' : '') + '`' + show(s.formula) + '`' + (s.role === 'hidden' ? '~~' : '') + (s.witness ? ' — говорит ' + s.witness : '') + (s.chunk ? ' — в отсеке ' + s.chunk : '') + (s.text ? ' — ' + s.text : ''));
  out.push('');
  if (a && a.queries) {
    const cols = S.logics.slice();
    if (a.mode === 'chunks') cols.unshift('CP');
    out.push('## Вердикты', '');
    out.push('| вопрос | ' + cols.map((c) => c === 'CP' ? 'отсеки' : logicName(c)).join(' | ') + (a.mode === 'witnesses' ? ' | дискуссия | Белнап' : '') + ' |');
    out.push('|' + '---|'.repeat(cols.length + 1 + (a.mode === 'witnesses' ? 2 : 0)));
    a.queries.forEach((q, i) => {
      const cells = cols.map((c) => { const r = q.verdicts[c]; return !r || r.na ? '—' : r.valid ? '✓' : '✗'; });
      if (a.mode === 'witnesses') { const d = a.discussion[i]; cells.push(d.na ? '—' : d.accepted ? '✓' : '✗'); const b = a.belnapQ[i]; cells.push(b.na ? '—' : { 3: 'да', 0: 'нет', 2: 'да и нет', 1: 'не знаю' }[b.value]); }
      out.push('| `' + show(q.formula) + '` | ' + cells.join(' | ') + ' |');
    });
    out.push('');
    for (const q of a.queries) {
      out.push('### `' + show(q.formula) + '`' + (q.text ? ' — ' + q.text : ''), '');
      for (const c of S.logics) for (const l of q.explain[c] || []) out.push('- ' + l);
      out.push('');
    }
  }
  out.push('---', '', 'Досье Антиномикона:', '', '```', currentText().trim(), '```', '');
  return out.join('\n');
}

export function exportReport() { download(fname('.md'), reportMd(), 'text/markdown;charset=utf-8'); }
export function exportText() { download(fname('.txt'), currentText()); }
export function exportSvg() {
  const svg = document.querySelector('#field > svg');
  if (!svg) { toast('На этом виде поля нет рисунка — откройте решётку, небо или отсеки'); return; }
  const clone = svg.cloneNode(true);
  const cs = getComputedStyle(document.body);
  const vars = ['--bg', '--ink', '--dim', '--line', '--accent', '--t', '--fcol', '--fdark', '--panel', '--card', '--warn', '--ok', '--star-off', '--accent-bg'];
  let xml = new XMLSerializer().serializeToString(clone);
  for (const v of vars.concat(['--bhalf'])) xml = xml.split('var(' + v + ')').join(cs.getPropertyValue(v).trim());
  const hatch = '<defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="3" height="3" patternTransform="rotate(45)"><rect width="3" height="3" fill="#fffdf6"/><line x1="0" y1="0" x2="0" y2="3" stroke="#1a1410" stroke-width="1.3"/></pattern></defs>';
  const style = '<style>text{font-family:Georgia,serif;fill:' + cs.getPropertyValue('--ink').trim() + '}.lat-node{fill:' + cs.getPropertyValue('--panel').trim() + ';stroke:' + cs.getPropertyValue('--line').trim() + '}.lat-edge{stroke:' + cs.getPropertyValue('--line').trim() + ';stroke-width:1.4}.star.on{fill:' + cs.getPropertyValue('--accent').trim() + '}.star.off{fill:' + cs.getPropertyValue('--star-off').trim() + '}.atom-chip rect{fill:' + cs.getPropertyValue('--card').trim() + ';stroke:' + cs.getPropertyValue('--line').trim() + '}.box{fill:' + cs.getPropertyValue('--card').trim() + ';stroke:' + cs.getPropertyValue('--line').trim() + '}.ch{stroke:' + cs.getPropertyValue('--dim').trim() + ';fill:none}.tableau text,.tn-f{font-family:monospace;font-size:13px}.tn-rule{font-size:11px;font-style:italic}.tn-x{fill:#c0533a}.tn-o{fill:#4f9a5f}.hide{visibility:hidden}.tn-edge{stroke:' + cs.getPropertyValue('--line').trim() + '}</style>';
  xml = xml.replace(/^<svg([^>]*)>/, (m, attrs) => '<svg' + (attrs.includes('xmlns=') ? attrs : attrs + ' xmlns="http://www.w3.org/2000/svg"') + '><rect width="100%" height="100%" fill="' + cs.getPropertyValue('--bg').trim() + '"/>' + hatch + style);
  download(fname('.svg'), xml, 'image/svg+xml');
}

// Служебный прогон: SVG образцов и галерея «все виды × все огранки» в каталог out/ (вне репо).
import fs from 'node:fs';
import { processText } from '../src/core/index.js';
import { renderPiece } from '../src/render/svg/piece.js';
import { stoneSVG, hatchDefs } from '../src/render/svg/stone.js';
import { SAMPLES, IDIOMS, APOPHATIC } from '../src/data/texts.js';
import { LEXICON } from '../src/data/lexicon.js';

const out = process.argv[2] || '/tmp/kn';
const theme = process.argv[3] || 'night';
fs.mkdirSync(out, { recursive: true });
const bg = theme === 'engraving' ? '#f4efe2' : '#1d2230';
const all = [...SAMPLES, ...IDIOMS, ...APOPHATIC.map(a => ({ id: a.id, text: a.start }))];
for (const s of all) {
  const r = processText(s.text);
  if (!r.ast) { console.log('ERR', s.id, r.errors); continue; }
  const p = renderPiece(r.ast, { theme, issues: r.issues, info: r.info });
  const svg = p.svg.replace('<defs>', `<rect x="${p.viewBox[0]}" y="${p.viewBox[1]}" width="${p.width}" height="${p.height}" fill="${bg}"/><defs>`);
  fs.writeFileSync(`${out}/${s.id}-${theme}.svg`, svg);
}
// галерея
const cuts = ['fac', 'bri', 'stp', 'ros', 'cab', 'bea', 'raw', 'int', 'cam'];
let n = 0, body = '', defs = '';
const cell = 64;
LEXICON.forEach((e, row) => {
  cuts.forEach((c, col) => {
    const st = { id: e.code + c, mat: e.code, color: e.colors ? e.colors[0] : null, cut: c, orient: { flip: '↑', axis: null, tremble: false }, setting: 'bez', rank: 1 };
    const r = stoneSVG(st, 110 + col * cell, 30 + row * cell, 24, { theme, uid: () => 'g' + (++n), light: 'day' });
    body += r.svg; defs += r.defs;
  });
  body += `<text x="8" y="${34 + row * cell}" font-size="12" fill="${theme === 'engraving' ? '#000' : '#ccd'}" font-family="sans-serif">${e.code} ${e.name}</text>`;
});
const W = 110 + cuts.length * cell, H = 30 + LEXICON.length * cell;
fs.writeFileSync(`${out}/gallery-${theme}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${bg}"/><defs>${theme === 'engraving' ? hatchDefs() : ''}${defs}</defs>${body}</svg>`);
console.log('ok', all.length);

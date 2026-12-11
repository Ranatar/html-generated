// Глаз машины: корпус полей, отрисовка на листе, чтение пикселей, сверка с деревом.
import { processText } from '../../src/core/index.js';
import { fieldBox } from '../../src/core/layout.js';
import { drawField, spriteSize, palette, sheetLch } from '../../src/render/canvas/field.js';
import { silhouette } from '../../src/render/canvas/shapes.js';
import { srgbToOklab, hexToSrgb } from '../../src/core/color.js';
import { readField, classify } from './read.js';
import { ROOTS } from '../../src/data/phonology.js';

export function corpus() {
  const C = [];
  for (const r of ROOTS) for (const row of ['abs', 'neu', 'con']) for (const m of ['re', 'pot', 'opt', 'dub', 'irr']) C.push({ set: 'тело', text: `#(${r.id}.cir).${row}.${m}`, truth: { root: r.id, row, mod: m } });
  for (const sil of ['cir', 'drp', 'ray', 'col']) for (const a of [null, 'pf', 'ipf', 'hab', 'prog']) C.push({ set: 'вид', text: `#(red.${sil})` + (a ? '.' + a : ''), truth: { aspect: a || '—' } });
  for (const sil of ['cir', 'rct']) C.push({ set: 'число', text: `#(blu.${sil})`, truth: { sep: 'sg', num: 'sg' } });
  for (const sil of ['cir', 'rct']) for (const n of ['du', 'pc', 'pl']) for (const s of ['apart', 'joint', 'fused']) for (const q of ['same', 'diff', 'fuzzy']) C.push({ set: 'число', text: `#(blu.${sil}).${n}.${s}.${q}`, truth: { sep: s, num: n } });
  for (const p of ['p1', 'p2', 'p3', 'incl']) for (const m of ['re', 'opt']) C.push({ set: 'лицо', text: `#(blu.cir).${m}.${p}`, truth: { person: p } });
  for (const e of ['dir', 'rep', 'inf', 'prsm']) for (const root of ['blu', 'red', 'yel']) for (const m of ['re', 'opt']) C.push({ set: 'явление', text: `#(${root}.cir).${m}.${e}`, truth: { evid: e, root, mod: m } });
  return C;
}

export function readOne(item) {
  const P = processText(item.text);
  const fd = P.realized.fields[0];
  const box = fieldBox(fd);
  const { w, h } = spriteSize(fd, box);
  const sheetHex = palette()(sheetLch());
  const sp = document.createElement('canvas'); sp.width = w; sp.height = h;
  const g = sp.getContext('2d'); g.translate(w / 2, h / 2); drawField(g, fd, box, { still: true });
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); ctx.fillStyle = sheetHex; ctx.fillRect(0, 0, w, h); ctx.drawImage(sp, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  // маска: силуэт (1) и его внутренность без трёх пикселей у края (2)
  const poly = silhouette(fd.word.sil, box.base || box.r);
  const mc = document.createElement('canvas'); mc.width = w; mc.height = h;
  const m = mc.getContext('2d'); m.translate(w / 2, h / 2);
  m.beginPath(); poly.forEach(([x, y], i) => (i ? m.lineTo(x, y) : m.moveTo(x, y))); m.closePath();
  m.fillStyle = '#f00'; m.fill(); m.lineWidth = 7; m.strokeStyle = '#0f0'; m.stroke();
  const md = m.getImageData(0, 0, w, h).data, mask = new Uint8Array(w * h);
  for (let k = 0; k < w * h; k++) mask[k] = md[k * 4] > 200 && md[k * 4 + 1] < 60 ? 2 : md[k * 4 + 3] > 0 ? 1 : 0;
  const f = readField(img, mask, srgbToOklab(hexToSrgb(sheetHex)), poly, box.base || box.r);
  return { ...item, got: classify(f), med: f.med, f: { edge: f.edge, asym: f.asym, gap: f.gap, dark: f.dark, milky: f.milky, sdL: f.sdL, pieces: f.pieces, cv: f.cv, hueSpread: f.hueSpread, grainDark: f.grainDark, grain: f.grain, density: f.density, crisp: f.crisp, rimDrop: f.rimDrop, person: f.person, bookD: f.book.d } };
}
export const runAll = () => corpus().map(readOne);

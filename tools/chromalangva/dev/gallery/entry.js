// Галерея отрисовки (этап 3): таблицы «категории × формы» и каналы грамматики, образцы листом.
import { processText } from '../../src/core/index.js';
import { layout, fieldBox } from '../../src/core/layout.js';
import { drawField, palette, sheetLch, spriteSize } from '../../src/render/canvas/field.js';
import { drawSheet, spriteCache } from '../../src/render/canvas/sheet.js';
import { SAMPLES } from '../../src/data/texts.js';
import { ROOT_IDS } from '../../src/data/phonology.js';
import { SIL_IDS } from '../../src/render/canvas/shapes.js';

let THEME = 'night';
export const setTheme = (t) => { THEME = t; };
const FORMULA = (root, sil) => `#(${root}.${sil})`;

function single(text) {
  const r = processText(text);
  if (r.errors.length || (r.problems.length && !text.startsWith('xyz'))) throw new Error(text + ': ' + [...r.errors, ...r.problems].join('; '));
  return r.realized.fields[0];
}

// Таблица: строки × столбцы, в каждой клетке — поле
function grid(canvas, rows, cols, make, opt = {}) {
  const cell = opt.cell || 118, left = opt.left || 120, top = opt.top || 34;
  canvas.width = left + cols.length * cell; canvas.height = top + rows.length * cell;
  const ctx = canvas.getContext('2d');
  const hex = palette(opt.eye);
  ctx.fillStyle = hex(sheetLch(THEME)); ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = THEME === 'engraving' ? '#1a1410' : '#c8ccd6'; ctx.font = '12px sans-serif'; ctx.textBaseline = 'middle';
  cols.forEach((c, j) => { ctx.textAlign = 'center'; ctx.fillText(c.label, left + j * cell + cell / 2, 16); });
  rows.forEach((rw, i) => {
    ctx.textAlign = 'left'; ctx.fillStyle = THEME === 'engraving' ? '#1a1410' : '#c8ccd6'; ctx.fillText(rw.label, 8, top + i * cell + cell / 2);
    cols.forEach((c, j) => {
      const fd = single(make(rw, c));
      const box = fieldBox(fd);
      const k = Math.min(1, (cell * 0.36) / box.hw);
      const { w, h } = spriteSize(fd, box);
      const sp = document.createElement('canvas');
      sp.width = Math.ceil(w * k * 2); sp.height = Math.ceil(h * k * 2);
      const g = sp.getContext('2d');
      g.setTransform(k * 2, 0, 0, k * 2, sp.width / 2, sp.height / 2);
      drawField(g, fd, box, { still: true, hex, theme: THEME });
      ctx.drawImage(sp, left + j * cell + cell / 2 - (w * k) / 2, top + i * cell + cell / 2 - (h * k) / 2, w * k, h * k);
    });
  });
}
const L = (a) => a.map((x) => ({ id: x, label: x }));

export const GALLERIES = {
  'roots-x-silhouettes': (c) => grid(c, L(ROOT_IDS), L(SIL_IDS), (r, s) => FORMULA(r.id, s.id)),
  'categories-x-modality': (c) => grid(c, ['abs', 'neu', 'con'].flatMap((row) => ROOT_IDS.map((r) => ({ id: r, row, label: `${r} ${row}` }))), L(['re', 'pot', 'opt', 'dub', 'irr']), (r, m) => `${FORMULA(r.id, 'cir')}.${r.row}.${m.id}`, { cell: 72, left: 90 }),
  'aspect-x-phase': (c) => grid(c, L(['—', 'pf', 'ipf', 'hab', 'prog']), L(['—', 'punc', 'iter', 'intm', 'freq', 'fluc']), (a, p) => 'be' + (a.id !== '—' ? '.' + a.id : '') + (p.id !== '—' ? '.' + p.id : '')),
  'configuration': (c) => grid(c, [false, true].flatMap((tree) => ['du', 'pc', 'pl'].flatMap((n) => ['apart', 'joint', 'fused'].map((s) => ({ id: n + '.' + s, tree, label: (tree ? 'tree.' : 'thing.') + n + '.' + s })))), L(['same', 'diff', 'fuzzy']), (r, s) => `${r.tree ? 'tree' : 'thing'}.${r.id}.${s.id}`),
  'person-evid-spec-ext': (c) => grid(c, [{ id: 'man', label: 'лицо' }, { id: 'thing', label: 'явление' }, { id: 'song', label: 'полнота' }, { id: 'go', label: 'протяж.' }],
    [0, 1, 2, 3, 4, 5].map((k) => ({ id: k, label: '' + k })),
    (r, c2) => ({ man: ['man', 'man.p1', 'man.p2', 'man.p3', 'man.incl.pl', 'man.excl.pl'], thing: ['star', 'star.rep', 'star.inf', 'star.prsm', 'star.def', 'star.tr'], song: ['song', 'song.cte', 'song.csv', 'run.csv.pf', 'run.cte', 'song.gen'], go: ['go.part', 'go.onset', 'go.coda', 'go.waxing', 'go.waning', 'go.pf.pst'] })[r.id][c2.id]),
  'layers-derivation': (c) => grid(c, [{ id: 0, label: 'слои' }, { id: 1, label: 'правила' }, { id: 2, label: 'время, отриц.' }],
    [0, 1, 2, 3, 4, 5].map((k) => ({ id: k, label: '' + k })),
    (r, c2) => [['water', 'star', 'always', 'house&stone', 'house&[from]stone', 'sun'], ['friend+ant', 'song+abstr', 'run+agent', 'see+instr', 'tree+dim', 'tree+aug'], ['go.pst', 'go.now', 'go.fut', 'go.pst+', 'go.fut+', 'go.neg']][r.id][c2.id]),
  'essence': (c) => grid(c, [{ id: '', label: 'обычное' }, { id: '.rpv', label: 'представляемое' }], L(SIL_IDS), (r, s) => FORMULA('blu', s.id) + r.id),
  'tense-person': (c) => grid(c, [{ id: 0, label: 'время' }, { id: 1, label: 'лицо' }], [0, 1, 2, 3, 4, 5].map((k) => ({ id: k, label: '' + k })), (r, c2) => [['go', 'go.pst', 'go.now', 'go.fut', 'go.pst+', 'go.fut+'], ['#(blu.cir)', '#(blu.cir).p1', '#(blu.cir).p2', '#(blu.cir).p3', '#(blu.cir).pl.fused.incl', '#(blu.cir).pl.fused.excl']][r.id][c2.id]),
  'numerals': (c) => grid(c, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => ({ id: k, label: k * 10 + '…' })), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => ({ id: k, label: '' + k })), (r, c2) => String(r.id * 10 + c2.id), { cell: 84, left: 50 }),
  'numerals-big': (c) => grid(c, [{ id: 0, label: '' }], L(['100', '365', '2026', '10000', '1000000']), (r, c2) => c2.id, { cell: 260, left: 10 }),
  'misc': (c) => grid(c, [{ id: 0, label: '' }], L(['_', '=red', '"Вена"@place', '"Ио"@being', 'xyz']), (r, c2) => c2.id, { cell: 120, left: 10 }),
};

export function drawSample(canvas, id, opt = {}) {
  const s = SAMPLES.find((x) => x.id === id);
  const t0 = performance.now();
  const r = processText(s.text);
  const Lay = layout(r.realized);
  const tBuild = performance.now() - t0;
  const W = opt.w || Math.min(1600, Math.max(500, (Lay.bbox.x1 - Lay.bbox.x0) * 1.1 + 60)), H = opt.h || Math.min(2200, Math.max(300, (Lay.bbox.y1 - Lay.bbox.y0) * 1.1 + 60));
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const cache = spriteCache();
  const first = drawSheet(ctx, r.realized, Lay, { still: !!opt.still, t: opt.t || 0, cache, eye: opt.eye, theme: THEME });
  // замер кадра: кэш полон, подвижные поля перерисовываются
  const times = [];
  for (let k = 0; k < 30; k++) { const q = drawSheet(ctx, r.realized, Lay, { t: k / 30, cache, eye: opt.eye, view: first.view }); times.push(q.ms); }
  if (opt.still) drawSheet(ctx, r.realized, Lay, { still: true, cache, eye: opt.eye, view: first.view, theme: THEME });
  times.sort((a, b) => a - b);
  return { build: tBuild, first: first.ms, median: times[15], p90: times[27], fields: r.realized.fields.length };
}
export const SAMPLE_IDS = SAMPLES.map((s) => s.id);

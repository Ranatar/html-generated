import * as M from '../core/model.js';
import { makeCamera, freeCamera } from '../core/camera.js';
import { render, DEFAULTS, relight } from '../core/render.js';
import * as IO from '../core/io.js';
import { $, esc, toast, saveFile, canvasFromRGBA, pngBytes, imageRGBA, idb, ls } from './util.js';
import { createEditor, NAMES } from './editor.js';

// ---------- состояние ----------
const S = {
  proj: M.example('chair'), fi: 0, pid: null, layer: 'col', insVal: 2, insA: 0, insB: 8, color: 1, color2: 0, tool: 'pencil', brush: 1, mirror: false, dither: false,
  sel: null, float: null, clip: null, refs: {}, ov: { dead: true, proj: true, guides: true, grid: true, rulers: true }, onion: false,
  R: { ...DEFAULTS }, style: 'game', pvZoom: 1, pvMode: 'orbit', light: null, sliceY: 0, playing: false, pf: 0, projectId: null, name: 'Стул',
  layout: '2x2', bigView: 'front', activeView: 'front', solo: null,
};
S.pid = S.proj.parts[0].id;
const dims = () => M.dimsOf(S.proj);
const part = () => { const meta = S.proj.parts.find(p => p.id === S.pid) || S.proj.parts[0]; S.pid = meta.id; return { meta, d: S.proj.frames[S.fi].data[meta.id] }; };

// ---------- история ----------
let undo = [], redo = [];
function snap(kind) {
  if (kind === 'part') { const { meta, d } = part(); return { kind, fi: S.fi, pid: meta.id, data: M.cloneData(d) }; }
  if (kind === 'edits') return { kind, fi: S.fi, edits: new Map(S.proj.frames[S.fi].edits) };
  return { kind: 'proj', proj: M.cloneProject(S.proj), fi: S.fi, pid: S.pid };
}
function restore(e) {
  if (e.kind === 'part') { const f = S.proj.frames[e.fi]; if (f && f.data[e.pid]) { f.data[e.pid] = e.data; S.fi = e.fi; S.pid = e.pid; } }
  else if (e.kind === 'edits') { const f = S.proj.frames[e.fi]; if (f) { f.edits = e.edits; S.fi = e.fi; } }
  else { const resized = e.proj.W !== S.proj.W || e.proj.H !== S.proj.H || e.proj.D !== S.proj.D; S.proj = e.proj; S.fi = Math.min(e.fi, S.proj.frames.length - 1); S.pid = e.pid; if (resized) ed.fit(); }
}
function pushUndo(kind) { undo.push(snap(kind)); if (undo.length > 150) undo.shift(); redo = []; }
function undoStep(from, to) {
  if (!from.length) return; const e = from.pop(), keep = { fi: S.fi, pid: S.pid };
  S.fi = e.fi ?? S.fi; S.pid = e.pid ?? S.pid; const cur = snap(e.kind); S.fi = keep.fi; S.pid = keep.pid;
  restore(e); to.push(cur); S.float = null; S.sel = null; changed('all');
}
const undoFn = () => undoStep(undo, redo), redoFn = () => undoStep(redo, undo);

// ---------- объём и перерисовка ----------
let ver = 1, vol = null, volVer = 0; const volCache = new Map();
function volFor(fi, solo) {
  const key = fi + ':' + ver + ':' + (solo || '');
  if (fi === S.fi && !solo && vol && volVer === ver && !S.solo) return vol;
  if (volCache.has(key)) return volCache.get(key);
  const v = M.buildVolume(S.proj, fi, solo ? { solo } : {}); volCache.set(key, v);
  if (volCache.size > 40) volCache.delete(volCache.keys().next().value);
  return v;
}
let dirtyEd = true, dirtyPv = true, dirtyPanels = true, dirtyProps = true, dirtyStrip = true;
function changed(kind) {
  ver++; dirtyEd = true; dirtyPv = true; dirtyStrip = true; dirtyProps = true;
  if (kind === 'all' || kind === 'proj') dirtyPanels = true;
  if (kind !== 'view') save();
}

// ---------- редактор ----------
let hoverInfo = null, hoverVox = null;
const ed = createEditor({
  canvas: $('ed'), sheet: $('sheet'), S,
  hooks: {
    part, vol: () => vol, pushUndo, undo: undoFn, toast,
    cancelStroke() { if (!undo.length) return; restore(undo.pop()); changed('part'); },
    changed: k => changed(k), selChanged: () => { renderCtx(); dirtyEd = true; },
    hover: h => { hoverInfo = h; status(); },
    picked: () => { drawPal(); renderCtx(); status(); },
    frameData(delta) { const n = S.proj.frames.length; if (n < 2) return null; let j = S.fi + delta; if (S.proj.loop) j = (j + n) % n; const f = S.proj.frames[j]; return f ? f.data[S.pid] : null; },
    frameOff: () => M.resolveTransform(S.proj, S.fi, S.pid).off,
    setFrameOff(o) { const { d } = part(); if (d.key === false) { const r = M.resolveTransform(S.proj, S.fi, S.pid); d.rot = r.rot.slice(); } d.off = o; d.key = true; changed('part'); },
    layoutChanged() { dirtyEd = true; renderCtx(); },
    orbit(dx, dy, ph) { if (ph === 'start') { orbitBase = { r: S.R.rot, p: S.R.pitch }; lowres = true; return; } if (ph === 'end') { lowres = false; dirtyPv = true; save(); return; } rotateBy(orbitBase, dx, dy); },
    previewImage: () => (lastRes ? off : null),
    hoverVoxel: () => hoverVox,
    activeView: () => S.activeView,
    setActiveView(q) { if (S.activeView !== q) { S.activeView = q; renderCtx(); } },
  },
});
let orbitBase = null;
function rotateBy(base, dx, dy) {
  if (S.R.cam === 'pixel') S.R.rot = ((Math.round((base.r + dx * 0.8) / 45) * 45) % 360 + 360) % 360;
  else { S.R.rot = ((base.r + dx * 0.8) % 360 + 360) % 360; S.R.pitch = Math.max(0, Math.min(90, base.p + dy * 0.4)); }
  syncShow(); dirtyPv = true;
}

// ---------- инструменты ----------
const IC = {
  pencil: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  eraser: '<path d="M8 20h12"/><path d="M4 15l9-9 6 6-7 7H8z"/><path d="M9 10l6 6"/>',
  line: '<path d="M5 19L19 5"/>', rect: '<rect x="4.5" y="6.5" width="15" height="11"/>', rectf: '<rect x="4.5" y="6.5" width="15" height="11" fill="currentColor"/>',
  ell: '<ellipse cx="12" cy="12" rx="8" ry="6"/>', ellf: '<ellipse cx="12" cy="12" rx="8" ry="6" fill="currentColor"/>',
  fill: '<path d="M5 11l7-7 7 7-7 7z"/><path d="M19 15c1.5 2 1.5 3.5 0 4.5"/>',
  replace: '<circle cx="8" cy="8" r="4"/><circle cx="16" cy="16" r="4" fill="currentColor"/><path d="M14 5h4v4M10 19H6v-4"/>',
  shade: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 010 16z" fill="currentColor"/>',
  grad: '<rect x="4.5" y="4.5" width="15" height="15"/><path d="M8 4.5v15M12 4.5v15M16 4.5v15" stroke-opacity=".9"/><path d="M4.5 19.5l15-15"/>',
  picker: '<path d="M14 4l6 6-2 2-6-6z"/><path d="M13 9l-8 8v3h3l8-8"/>',
  move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
  grab: '<rect x="7" y="7" width="10" height="10"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  select: '<rect x="4.5" y="4.5" width="15" height="15" stroke-dasharray="3 2.5"/>',
  lasso: '<path d="M7 17c-3-2-3-7 1-9s10-2 11 2-4 6-8 5" stroke-dasharray="3 2.5"/><path d="M7 17l-1 4"/>',
  wand: '<path d="M4 20L15 9"/><path d="M17 3v4M15 5h4M20 9v3M18.5 10.5h3"/>',
  hand: '<path d="M8 12V6a1.5 1.5 0 013 0v5M11 11V4.5a1.5 1.5 0 013 0V11M14 11V6a1.5 1.5 0 013 0v7c0 4-2.5 7-6 7s-5-2-7-5l-1.5-2.5a1.4 1.4 0 012.3-1.6L8 13"/>',
  undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a5 5 0 010 10h-3"/>', redo: '<path d="M15 7l5 5-5 5"/><path d="M20 12H10a5 5 0 000 10h3"/>',
};
const TOOLS = [['pencil', 'Карандаш', 'B'], ['eraser', 'Ластик', 'E'], ['line', 'Линия', 'L'], ['fill', 'Заливка', 'G'], ['rect', 'Прямоугольник', 'U'], ['rectf', 'Залитый прямоугольник', 'Shift+U'], ['ell', 'Эллипс', 'O'], ['ellf', 'Залитый эллипс', 'Shift+O'], ['shade', 'Тонировка по рампе', 'S'], ['grad', 'Градиент глубины', 'D'], ['replace', 'Замена цвета', 'R'], ['picker', 'Пипетка', 'I'], ['select', 'Выделение', 'M'], ['lasso', 'Лассо', 'Q'], ['wand', 'Волшебная палочка', 'W'], ['move', 'Сдвиг вида или фрагмента', 'V'], ['grab', 'Перемещение части', 'P'], ['hand', 'Рука', 'H']];
const TOOLHINT = {
  pencil: 'Левая кнопка — основной цвет, правая — второй. Alt — пипетка.', eraser: 'Стирает и цвет, и глубину.',
  line: 'Shift — привязка к 0°, 45°, 90° и 2:1.', rect: 'Shift — квадрат, Alt — от центра.', rectf: 'Shift — квадрат, Alt — от центра.', ell: 'Shift — круг, Alt — от центра.', ellf: 'Shift — круг, Alt — от центра.',
  fill: 'Заливает связную область одного цвета.', replace: 'Меняет цвет во всех трёх видах части.',
  shade: 'Левая — на ступень темнее по рампе палитры, правая — светлее.', grad: 'Протяните: глубина плавно меняется от «с» до «до». Действует на выделение или на область под началом.',
  picker: 'Левая — основной цвет, правая — второй.', select: 'Shift — добавить к выделению.', lasso: 'Shift — добавить к выделению.', wand: 'Shift — добавить к выделению.',
  move: 'Тяните вид целиком или выделенный фрагмент.', grab: 'Тяните в любом виде: меняется положение части в этом кадре.', hand: 'Панорама. То же — пробел или средняя кнопка.',
};
const svg = k => '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + '</svg>';
$('tools').innerHTML = TOOLS.map(([k, t, key]) => `<button class="tb" data-tool="${k}" title="${t} · ${key}" aria-label="${t}">${svg(k)}</button>`).join('') +
  `<button class="tb" id="und" title="Отменить · Ctrl+Z" aria-label="Отменить">${svg('undo')}</button><button class="tb" id="red" title="Повторить · Ctrl+Y" aria-label="Повторить">${svg('redo')}</button>`;
function setTool(t) { if (S.float && t !== 'move') ed.commitFloat(); S.tool = t; document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === t)); renderCtx(); status(); }
$('tools').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool); });
$('und').onclick = undoFn; $('red').onclick = redoFn;
const setMirror = v => { S.mirror = v; S.proj.sym = v; renderCtx(); dirtyEd = true; status(); };
function setLayer(v) { S.layer = v; renderCtx(); dirtyEd = true; }

// ---------- контекстная панель инструмента ----------
const toolName = t => (TOOLS.find(x => x[0] === t) || [, ''])[1];
function seg(id, items, cur) { return `<div class="seg" data-ctx="${id}">${items.map(([v, t, tt]) => `<button data-v="${v}" aria-pressed="${String(v) === String(cur)}"${tt ? ` title="${tt}"` : ''}>${t}</button>`).join('')}</div>`; }
function renderCtx() {
  const t = S.tool, h = [`<span class="lbl">${esc(toolName(t))}</span>`];
  if (['pencil', 'eraser', 'line', 'shade'].includes(t)) h.push(seg('brush', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], S.brush), '<span class="note" style="margin:0">кисть</span>');
  if (['pencil', 'eraser', 'line', 'rect', 'rectf', 'ell', 'ellf', 'fill'].includes(t)) h.push(`<button class="mini" data-ctx="mirror" aria-pressed="${S.mirror}" title="Симметрия по X при рисовании">⇋ зеркало</button>`);
  if (t === 'pencil') h.push(`<button class="mini" data-ctx="dither" aria-pressed="${S.dither}" title="Шахматный узор: основной и второй цвет">▚ дизеринг</button>`);
  if (['pencil', 'eraser', 'line', 'rect', 'rectf', 'ell', 'ellf', 'fill', 'picker'].includes(t)) {
    h.push('<span class="sep"></span>', seg('layer', [['col', 'Цвет'], ['ins', 'Глубина', 'Утопленность пикселя от плоскости вида (X)']], S.layer));
    if (S.layer === 'ins') h.push(`<label class="chk" style="margin:0">на <input type="number" data-ctx="insVal" min="0" max="${M.MAXD - 1}" value="${S.insVal}"></label>`);
  }
  if (t === 'grad') h.push(`<label class="chk" style="margin:0">с <input type="number" data-ctx="insA" min="0" max="${M.MAXD - 1}" value="${S.insA}"></label><label class="chk" style="margin:0">до <input type="number" data-ctx="insB" min="0" max="${M.MAXD - 1}" value="${S.insB}"></label>`);
  if (['select', 'lasso', 'wand', 'move'].includes(t) || S.sel || S.float) {
    h.push('<span class="sep"></span>', '<button class="mini" data-tr="cw" title="Повернуть на 90° по часовой">⟳</button><button class="mini" data-tr="ccw" title="Против часовой">⟲</button><button class="mini" data-tr="fh" title="Отразить по горизонтали">⇆</button><button class="mini" data-tr="fv" title="Отразить по вертикали">⇅</button>');
    h.push(`<select data-ctx="floatto" style="height:28px"><option value="">в вид…</option>${M.VIEWS.map(q => `<option value="${q}">${NAMES[q].toLowerCase()}</option>`).join('')}</select>`);
    if (S.float) h.push('<button class="mini" data-ctx="commit">Применить ⏎</button>');
  }
  if (t === 'grab') { const o = M.resolveTransform(S.proj, S.fi, S.pid).off; h.push(`<span class="note" style="margin:0">смещение ${o.join(', ')}</span>`); }
  h.push('<span class="grow"></span>', `<span class="note" style="margin:0">${NAMES[S.activeView]}:</span><button class="mini" data-vop="clear" title="Очистить вид">✕</button><button class="mini" data-vop="fh" title="Отразить вид по горизонтали">⇆</button><button class="mini" data-vop="fv" title="Отразить вид по вертикали">⇅</button>`);
  h.push(`<select data-ctx="copyto" style="height:28px" title="Скопировать вид в другой"><option value="">копия в…</option>${M.VIEWS.filter(q => q !== S.activeView).map(q => `<option value="${q}">${NAMES[q].toLowerCase()}</option>`).join('')}</select>`);
  h.push(seg('layout', [['2x2', '▦', 'Три вида и объём'], ['big', '◧', 'Активный вид крупно']], S.layout), '<button class="mini" data-ctx="fit" title="Вписать (F)">⤢</button>');
  $('ctx').innerHTML = h.join('');
}
$('ctx').addEventListener('click', e => {
  const tr = e.target.closest('[data-tr]'); if (tr) { if (!ed.transform(tr.dataset.tr)) toast('Сначала выделите фрагмент'); renderCtx(); return; }
  const vop = e.target.closest('[data-vop]'); if (vop) { viewOp(vop.dataset.vop); return; }
  const b = e.target.closest('button'); if (!b) return; const sg = b.closest('[data-ctx]'), k = (sg || b).dataset.ctx;
  if (k === 'brush') S.brush = +b.dataset.v; else if (k === 'layer') setLayer(b.dataset.v); else if (k === 'mirror') setMirror(!S.mirror);
  else if (k === 'dither') S.dither = !S.dither; else if (k === 'commit') ed.commitFloat(); else if (k === 'fit') ed.fit();
  else if (k === 'layout') { S.layout = b.dataset.v; S.bigView = S.activeView; ed.fit(); }
  renderCtx();
});
$('ctx').addEventListener('change', e => {
  const k = e.target.dataset.ctx, v = e.target.value;
  if (k === 'insVal' || k === 'insA' || k === 'insB') { S[k] = Math.max(0, Math.min(M.MAXD - 1, +v | 0)); dirtyEd = true; }
  else if (k === 'floatto') { if (!v) return; if (!S.float && !ed.transform('none')) { toast('Сначала выделите фрагмент'); renderCtx(); return; } ed.moveFloatTo(v); renderCtx(); }
  else if (k === 'copyto') { if (!v) return; const s = S.activeView, { d } = part(); if (M.viewSize(dims(), s).join() !== M.viewSize(dims(), v).join()) { toast('Виды разного размера: копия только между видами одной формы'); renderCtx(); return; } pushUndo('part'); d.col[v] = d.col[s].slice(); d.ins[v] = d.ins[s].slice(); changed('part'); renderCtx(); }
});
function viewOp(op) {
  const q = S.activeView, { d, meta } = part(), [w, h] = M.viewSize(dims(), q); if (meta.locked) return toast('Часть заперта');
  pushUndo('part');
  for (const L of [d.col[q], d.ins[q]]) { const B = L.slice(); if (op === 'clear') L.fill(0); else for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) L[y * w + x] = op === 'fh' ? B[y * w + w - 1 - x] : B[(h - 1 - y) * w + x]; }
  changed('part');
}

// ---------- палитра ----------
function drawPal() {
  $('pal').innerHTML = S.proj.palette.map((c, i) => `<button class="sw${i + 1 === S.color2 ? ' c2m' : ''}" data-i="${i + 1}" style="background:${c}" aria-pressed="${i + 1 === S.color}" title="${i + 1}: ${c} · правая кнопка — второй цвет" aria-label="Цвет ${i + 1}"></button>`).join('');
  $('palcol').value = S.proj.palette[S.color - 1] || '#000000';
  $('c1').style.background = S.proj.palette[S.color - 1] || '#000';
  $('c2').classList.toggle('none', !S.color2); $('c2').style.background = S.color2 ? S.proj.palette[S.color2 - 1] : '';
}
$('pal').addEventListener('click', e => { const b = e.target.closest('.sw'); if (!b) return; S.color = +b.dataset.i; drawPal(); });
$('pal').addEventListener('contextmenu', e => { const b = e.target.closest('.sw'); if (!b) return; e.preventDefault(); S.color2 = S.color2 === +b.dataset.i ? 0 : +b.dataset.i; drawPal(); });
$('c2').onclick = $('c1').onclick = () => { if (!S.color2) return toast('Второй цвет: правая кнопка по цвету палитры'); [S.color, S.color2] = [S.color2, S.color]; drawPal(); };
$('palcol').addEventListener('input', e => { S.proj.palette[S.color - 1] = e.target.value; drawPal(); changed('view'); save(); });
$('paladd').onclick = () => { if (S.proj.palette.length >= 64) return toast('В палитре уже 64 цвета'); pushUndo('proj'); S.proj.palette.push(S.proj.palette[S.color - 1] || '#808080'); S.color = S.proj.palette.length; drawPal(); changed('proj'); };
$('palramp').onclick = () => {
  const base = M.hex2rgb(S.proj.palette[S.color - 1]), ramp = M.makeRamp(base, 5, S.R.hue), add = [];
  for (const c of ramp) { const h = M.rgb2hex(...c.map(v => Math.round(v))); if (!S.proj.palette.includes(h) && !add.includes(h)) add.push(h); }
  if (S.proj.palette.length + add.length > 64) return toast('В палитре не хватит места: максимум 64 цвета');
  pushUndo('proj'); const i0 = S.proj.palette.indexOf(S.proj.palette[S.color - 1]);
  S.proj.palette.splice(i0 + 1, 0, ...add);
  remapAfterInsert(i0 + 1, add.length); drawPal(); changed('all'); toast(`Рампа: +${add.length} цвета рядом с выбранным`);
};
// после вставки цветов в середину палитры сдвинуть индексы в данных
function remapAfterInsert(at, n) {
  if (!n) return; const fix = a => { for (let i = 0; i < a.length; i++) if (a[i] > at) a[i] += n; };
  for (const f of S.proj.frames) { for (const id in f.data) for (const q of M.VIEWS) fix(f.data[id].col[q]); for (const [i, v] of f.edits) if (v > at) f.edits.set(i, v + n); }
  for (const m of S.proj.parts) if (m.prim.c > at) m.prim.c += n;
  if (S.color2 > at) S.color2 += n;
}

// ---------- стили ----------
const STYLES = {
  game: { name: 'Игровой спрайт', sub: 'рампы, контур, AO', R: { cam: 'pixel', mode: 'lit', ramp: 'gen', outline: 'ramp', inner: true, rim: true, clean: true, ao: 40, steps: 4, floorShadow: true, dither: false, snapPal: false, shadow: false, nmode: 'face', aa: false } },
  tones: { name: 'Три тона граней', sub: 'верх, свет, тень', R: { cam: 'pixel', mode: 'tones', ramp: 'gen', outline: 'ramp', inner: true, rim: false, clean: true, ao: 0, floorShadow: false, nmode: 'face', aa: false } },
  normal: { name: 'Карта нормалей', sub: 'скаты, без контура', R: { cam: 'pixel', mode: 'normal', nmode: 'slope', outline: 'none', inner: false, floorShadow: false, aa: false } },
  draft: { name: 'Черновик', sub: 'свободная камера', R: { cam: 'free', mode: 'lit', ramp: 'off', outline: 'none', inner: false, rim: false, clean: false, ao: 0, steps: 0, floorShadow: false, ppu: 2, aa: true } },
};
const myStyles = () => { try { return JSON.parse(ls.get('trivid-styles') || '[]'); } catch (e) { return []; } };
function renderStyles() {
  const mine = myStyles();
  $('styles').innerHTML = Object.entries(STYLES).map(([k, s]) => `<button data-st="${k}" aria-pressed="${S.style === k}"><b>${s.name}</b>${s.sub}</button>`).join('') +
    mine.map((s, i) => `<button data-my="${i}" aria-pressed="${S.style === 'my' + i}" title="Правая кнопка — удалить"><b>${esc(s.name)}</b>свой</button>`).join('');
}
function applyStyle(k) {
  if (STYLES[k]) Object.assign(S.R, STYLES[k].R); else { const s = myStyles()[+k.slice(2)]; if (!s) return; Object.assign(S.R, s.R); }
  S.style = k; renderStyles(); syncShow(); dirtyPv = true; dirtyStrip = true; save();
}
$('styles').onclick = e => { const b = e.target.closest('button'); if (!b) return; applyStyle(b.dataset.st || 'my' + b.dataset.my); };
$('styles').oncontextmenu = e => { const b = e.target.closest('[data-my]'); if (!b) return; e.preventDefault(); const m = myStyles(); m.splice(+b.dataset.my, 1); ls.set('trivid-styles', JSON.stringify(m)); renderStyles(); };
$('stsave').onclick = () => { const name = prompt('Название стиля', 'Мой стиль'); if (!name) return; const m = myStyles(); const R = { ...S.R }; delete R.rot; delete R.pitch; m.push({ name: name.slice(0, 30), R }); ls.set('trivid-styles', JSON.stringify(m)); S.style = 'my' + (m.length - 1); renderStyles(); };
const markCustom = () => { if (S.style && !S.style.startsWith('my')) { S.style = ''; renderStyles(); } };

// ---------- настройки показа ----------
const fmt = { rot: v => v + '°', pitch: v => v + '°', laz: v => (v < 0 ? '−' + (-v) : v) + '°', lel: v => v + '°', amb: v => v + '%', ao: v => v + '%', steps: v => v == 0 ? 'нет' : v, srad: v => v, ppu: v => v, k: v => v, hm: v => v + 'k', hue: v => v + '°', xs: v => '×' + v, dirsN: v => v, dir0: v => v + '°', pad: v => v };
const RANGES = ['rot', 'pitch', 'laz', 'lel', 'amb', 'ao', 'steps', 'srad', 'ppu', 'k', 'hm', 'hue'], CHECKS = ['dither', 'snapPal', 'shadow', 'floorShadow', 'inner', 'cleanup', 'flipg', 'rim', 'clean', 'aa'], SEGS = ['cam', 'mode', 'nmode', 'outline', 'ramp'];
for (const k of RANGES) {
  $(k).addEventListener('input', e => { S.R[k] = +e.target.value; $(k + 'v').textContent = fmt[k](S.R[k]); lowres = true; dirtyPv = true; if (k !== 'rot' && k !== 'pitch') markCustom(); });
  $(k).addEventListener('change', () => { lowres = false; dirtyPv = true; dirtyStrip = true; save(); });
}
for (const k of ['xs', 'dirsN', 'dir0', 'pad']) $(k).addEventListener('input', e => { $(k + 'v').textContent = fmt[k](+e.target.value); });
for (const k of ['mat', 'outc']) $(k).addEventListener('input', e => { S.R[k] = e.target.value; dirtyPv = dirtyStrip = true; markCustom(); save(); });
$('cleanMin').addEventListener('change', e => { S.R.cleanMin = Math.max(1, Math.min(6, +e.target.value | 0)); dirtyPv = dirtyStrip = true; markCustom(); save(); });
// бит «dither» в панели стиля — дизеринг рендера; у кисти свой (в контекстной панели)
for (const k of CHECKS) $(k).addEventListener('change', e => { S.R[k] = e.target.checked; dirtyPv = dirtyStrip = true; markCustom(); save(); });
for (const k of SEGS) $(k).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.R[k] = b.dataset.v; syncShow(); dirtyPv = dirtyStrip = true; markCustom(); save(); });
function syncShow() {
  for (const k of SEGS) $(k).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.R[k]));
  $('freebox').classList.toggle('hide', S.R.cam !== 'free'); $('pixbox').classList.toggle('hide', S.R.cam !== 'pixel');
  $('litbox').classList.toggle('hide', !['lit', 'flat', 'shadow', 'tones'].includes(S.R.mode)); $('flipbox').classList.toggle('hide', S.R.mode !== 'normal'); $('srow').classList.toggle('hide', S.R.nmode !== 'slope');
  for (const k of RANGES) { const v = Math.round(S.R[k]); $(k).value = v; $(k + 'v').textContent = fmt[k](v); }
  for (const k of ['mat', 'outc']) $(k).value = S.R[k];
  for (const k of CHECKS) $(k).checked = !!S.R[k];
  $('cleanMin').value = S.R.cleanMin;
  const ang = Math.round(S.R.rot / 45) * 45 % 360; $('strip').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.a === ang));
}

// ---------- кадры ----------
function renderFrames() {
  const id = S.pid;
  $('frames').innerHTML = S.proj.frames.map((f, i) => { const d = f.data[id], key = d && d.key !== false; return `<button class="fr${i === S.fi ? ' cur' : ''}" data-f="${i}" title="Кадр ${i + 1}${key ? ' · ключ' : ''}">${i + 1}<i class="${key ? 'k' : ''}"></i></button>`; }).join('');
  $('fps').value = S.proj.fps; $('fplay').setAttribute('aria-pressed', S.playing); $('fplay').textContent = S.playing ? 'Стоп' : 'Играть';
  const { d } = part(); $('fkey').checked = d.key !== false; $('ease').value = S.proj.ease || 'smooth'; $('loop').checked = S.proj.loop !== false; $('onion').checked = S.onion;
}
const goFrame = i => { ed.commitFloat(); S.sel = null; S.fi = (i + S.proj.frames.length) % S.proj.frames.length; changed('view'); dirtyPanels = true; };
$('frames').onclick = e => { const b = e.target.closest('[data-f]'); if (b) goFrame(+b.dataset.f); };
const addFrame = () => { pushUndo('proj'); S.proj.frames.splice(S.fi + 1, 0, M.cloneFrame(S.proj.frames[S.fi])); S.fi++; changed('all'); };
const delFrame = () => { if (S.proj.frames.length < 2) return toast('Это единственный кадр'); pushUndo('proj'); S.proj.frames.splice(S.fi, 1); S.fi = Math.min(S.fi, S.proj.frames.length - 1); changed('all'); };
const togglePlay = () => { S.playing = !S.playing; S.pf = S.fi; dirtyPanels = true; dirtyPv = true; };
$('fadd').onclick = addFrame; $('fdel').onclick = delFrame; $('fplay').onclick = togglePlay;
$('fps').oninput = e => { S.proj.fps = Math.max(1, Math.min(30, +e.target.value | 0)); save(); };
function toggleKey(v) {
  const { d } = part(); pushUndo('part');
  if (v === undefined) v = d.key === false;
  if (v && d.key === false) { const r = M.resolveTransform(S.proj, S.fi, S.pid); d.off = r.off.slice(); d.rot = r.rot.slice(); }
  d.key = v; changed('part'); dirtyPanels = true;
}
$('fkey').onchange = e => toggleKey(e.target.checked);
$('ease').onchange = e => { pushUndo('proj'); S.proj.ease = e.target.value; changed('all'); };
$('loop').onchange = e => { pushUndo('proj'); S.proj.loop = e.target.checked; changed('all'); };
$('onion').onchange = e => { S.onion = e.target.checked; dirtyEd = true; };

// ---------- части ----------
const KINDN = { views: 'три вида', lathe: 'вращение', extrude: 'выдавливание', prim: 'примитив' }, PRIMN = { box: 'коробка', cylinder: 'цилиндр', sphere: 'шар', cone: 'конус', wedge: 'клин' };
const thumbs = new Map();
function renderParts() {
  $('parts').innerHTML = S.proj.parts.map((m, i) => {
    const t = thumbs.get(m.id);
    return `<div class="part${m.id === S.pid ? ' cur' : ''}" data-id="${esc(m.id)}" role="button" tabindex="0" aria-label="Часть ${esc(m.name)}">
      ${t ? `<img alt="" src="${t.url}">` : '<span class="ph"></span>'}
      <span class="nm"><b>${esc(m.name)}</b><small>${m.mode === 'sub' ? 'вычесть · ' : ''}${KINDN[m.kind]}${m.rep && m.rep.n > 1 ? ' ×' + m.rep.n : ''}${m.mirror ? ' · зеркало' : ''}</small></span>
      <span class="ic"><button data-a="vis" aria-pressed="${m.visible}" title="Показывать">👁</button><button data-a="solo" aria-pressed="${S.solo === m.id}" title="Только эта часть">◎</button><button data-a="lock" aria-pressed="${!!m.locked}" title="Запереть от правки">🔒</button><button data-a="up" title="Выше" ${i ? '' : 'disabled'}>↑</button><button data-a="del" title="Удалить">✕</button></span></div>`;
  }).join('');
}
const selectPart = id => { if (S.pid === id) return; ed.commitFloat(); S.sel = null; S.pid = id; dirtyPanels = dirtyProps = dirtyEd = true; status(); };
$('parts').addEventListener('click', e => {
  const row = e.target.closest('.part'); if (!row) return; const id = row.dataset.id, a = e.target.closest('[data-a]') && e.target.closest('[data-a]').dataset.a, m = S.proj.parts.find(p => p.id === id);
  if (!a) { selectPart(id); return; }
  if (a === 'solo') { S.solo = S.solo === id ? null : id; vol = null; changed('view'); dirtyPanels = true; return; }
  pushUndo('proj'); const i = S.proj.parts.indexOf(m);
  if (a === 'vis') m.visible = !m.visible; else if (a === 'lock') m.locked = !m.locked;
  else if (a === 'up' && i > 0) [S.proj.parts[i - 1], S.proj.parts[i]] = [S.proj.parts[i], S.proj.parts[i - 1]];
  else if (a === 'del') { if (!M.removePart(S.proj, id)) { undo.pop(); return toast('Последнюю часть удалить нельзя'); } if (S.pid === id) S.pid = S.proj.parts[0].id; if (S.solo === id) S.solo = null; }
  changed('all');
});
$('parts').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('part')) selectPart(e.target.dataset.id); });
function newPart(opts) { pushUndo('proj'); const m = M.addPart(S.proj, opts); S.pid = m.id; if (opts && opts.kind === 'prim') m.prim.c = S.color; changed('all'); showTab('parts'); return m; }
$('padd').onclick = () => newPart({});
const dupPart = () => { const cur = part().meta; newPart({ from: cur.id, name: cur.name + ' — копия', kind: cur.kind, mode: cur.mode }); };
$('pdup').onclick = dupPart;

const v3 = (k, v, step = 1) => `<span class="v3">${[0, 1, 2].map(i => `<input type="number" data-p="${k}" data-i="${i}" step="${step}" value="${Math.round(v[i] * 100) / 100}" aria-label="${k} ${'XYZ'[i]}">`).join('')}</span>`;
const opt = (list, cur) => Object.entries(list).map(([k, t]) => `<option value="${k}" ${k === String(cur) ? 'selected' : ''}>${t}</option>`).join('');
function renderProps() {
  if ($('pprops').contains(document.activeElement)) return;
  const { meta: m, d } = part(), tr = M.resolveTransform(S.proj, S.fi, m.id), g = dims(), sizes = Object.fromEntries(M.SIZES.map(s => [s, s]));
  const h = [`<h2>«${esc(m.name)}»</h2><div class="prop">
    <span>Название</span><input type="text" data-p="name" value="${esc(m.name)}">
    <span>Действие</span><select data-p="mode">${opt({ add: 'добавить объём', sub: 'вычесть из собранного' }, m.mode)}</select>
    <span>Форма</span><select data-p="kind">${opt({ views: 'по трём видам', lathe: 'тело вращения', extrude: 'выдавливание вида', prim: 'примитив' }, m.kind)}</select>`];
  if (m.kind === 'lathe') h.push('<span></span><span class="note" style="margin:0">Профиль — вид спереди (правая половина), вид сверху подрезает.</span>');
  if (m.kind === 'extrude') h.push(`<span>Вид</span><select data-p="ext.view">${opt({ front: 'спереди', side: 'сбоку', top: 'сверху' }, m.ext.view)}</select><span>Глубина</span><span class="v3"><input type="number" data-p="ext.from" value="${m.ext.from}" aria-label="от"><input type="number" data-p="ext.to" value="${m.ext.to}" aria-label="до"></span>`);
  if (m.kind === 'prim') h.push(`<span>Примитив</span><select data-p="prim.type">${opt(PRIMN, m.prim.type)}</select><span>Размер</span>${v3('prim.size', m.prim.size)}<span>Центр</span>${v3('prim.pos', m.prim.pos, 0.5)}<span>Цвет</span><select data-p="prim.c">${S.proj.palette.map((c, i) => `<option value="${i + 1}" ${i + 1 === m.prim.c ? 'selected' : ''}>${i + 1} · ${c}</option>`).join('')}</select>`);
  h.push(`<span>Зеркало</span><label class="chk" style="margin:0"><input type="checkbox" data-p="mirror" ${m.mirror ? 'checked' : ''}> отразить по X</label>
    <span>Поворот</span><select data-p="rot90">${opt({ 0: '0°', 1: '90°', 2: '180°', 3: '270°' }, m.rot90 | 0)}</select>
    <span>Фаска</span><select data-p="bevel">${opt({ 0: 'нет', 1: '1', 2: '2', 3: '3' }, m.bevel | 0)}</select>
    <span>Повтор</span><input type="number" data-p="rep.n" min="1" max="64" value="${m.rep.n}">
    <span>Шаг повтора</span>${v3('rep.step', m.rep.step)}
    <span>Ось вращения</span>${v3('pivot', m.pivot, 0.5)}
    </div><h2>В кадре ${S.fi + 1}${d.key === false ? ' · между ключами' : ''}</h2><div class="prop">
    <span>Смещение</span>${v3('off', tr.off)}
    <span>Поворот, °</span>${v3('rot', tr.rot.map(v => Math.round(v)), 5)}
    <span></span><label class="chk" style="margin:0"><input type="checkbox" data-p="key" ${d.key !== false ? 'checked' : ''}> ключевой кадр</label>
    </div><h2>Сетка проекта</h2><div class="prop"><span>Ш × В × Г</span><span class="v3"><select data-g="W">${opt(sizes, g.W)}</select><select data-g="H">${opt(sizes, g.H)}</select><select data-g="D">${opt(sizes, g.D)}</select></span>
    <span></span><span class="note" style="margin:0">Виды пересчитываются под новый размер.</span></div>`);
  $('pprops').innerHTML = h.join('');
}
$('pprops').addEventListener('change', e => {
  const t = e.target, p = t.dataset.p, gk = t.dataset.g;
  if (gk) { const g = dims(); g[gk] = +t.value; pushUndo('proj'); M.resampleProject(S.proj, g.W, g.H, g.D); S.sel = S.float = null; S.sliceY = Math.min(S.sliceY, g.H - 1); ed.fit(); changed('all'); t.blur(); return; }
  if (!p) return;
  const { meta: m, d } = part(), num = +t.value, i = t.dataset.i !== undefined ? +t.dataset.i : -1;
  if (p === 'off' || p === 'rot' || p === 'key') {
    pushUndo('part');
    if (d.key === false) { const r = M.resolveTransform(S.proj, S.fi, m.id); d.off = r.off.slice(); d.rot = r.rot.slice(); }
    if (p === 'key') { d.key = t.checked; dirtyPanels = true; } else { d[p][i] = p === 'off' ? Math.max(-M.MAXD, Math.min(M.MAXD, Math.round(num))) : ((num % 360) + 360) % 360; d.key = true; }
    t.blur(); changed('part'); return;
  }
  pushUndo('proj');
  const [a, b] = p.split('.');
  if (p === 'name') m.name = t.value.slice(0, 60) || 'Часть';
  else if (p === 'mirror') m.mirror = t.checked;
  else if (p === 'mode' || p === 'kind') m[p] = t.value;
  else if (p === 'ext.view' || p === 'prim.type') m[a][b] = t.value;
  else if (i >= 0) { const arr = b ? m[a][b] : m[a]; arr[i] = (a === 'prim' && b === 'size') ? Math.max(1, Math.round(num)) : num; }
  else if (b) m[a][b] = a === 'rep' ? Math.max(1, Math.min(64, num | 0)) : num | 0;
  else m[p] = num | 0;
  if (p === 'kind' && m.kind === 'prim' && !m.prim.c) m.prim.c = S.color;
  t.blur(); changed('all');
});

// ---------- срез ----------
const sl = $('slice'), slx = sl.getContext('2d');
function drawSlice() {
  const { W, H, D } = dims(), c = Math.max(3, Math.floor(512 / Math.max(W, D))); if (sl.width !== W * c || sl.height !== D * c) { sl.width = W * c; sl.height = D * c; }
  sl.style.aspectRatio = W + '/' + D; $('sy').max = H - 1;
  const v = vol; if (!v) return; const pal = S.proj.palette, y = Math.min(S.sliceY, H - 1), ed2 = S.proj.frames[S.fi].edits, WH = W * H;
  slx.fillStyle = '#9a9a9a'; slx.fillRect(0, 0, W * c, D * c);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    if (((x >> 2) + (z >> 2)) & 1) { slx.fillStyle = '#a9a9a9'; slx.fillRect(x * c, z * c, c, c); }
    const below = y > 0 ? v.occ[x + W * (y - 1) + WH * z] : 0, here = v.occ[x + W * y + WH * z];
    if (below && !here) { slx.fillStyle = 'rgba(40,40,60,.22)'; slx.fillRect(x * c, z * c, c, c); }
    if (here) { slx.fillStyle = pal[here - 1] || '#f0f'; slx.fillRect(x * c, z * c, c, c); }
  }
  slx.fillStyle = '#ef6a4c'; let cnt = 0;
  for (const [i, val] of ed2) { cnt++; const x = i % W, yy = (i / W | 0) % H, z = i / WH | 0; if (yy !== y) continue; slx.beginPath(); slx.arc(x * c + c / 2, z * c + c / 2, val ? c / 5 : c / 3.3, 0, 7); slx.fill(); }
  if (c >= 6) { slx.strokeStyle = 'rgba(0,0,0,.15)'; slx.beginPath(); for (let i = 1; i < W; i++) { slx.moveTo(i * c + .5, 0); slx.lineTo(i * c + .5, D * c); } for (let i = 1; i < D; i++) { slx.moveTo(0, i * c + .5); slx.lineTo(W * c, i * c + .5); } slx.stroke(); }
  slx.fillStyle = 'rgba(0,0,0,.55)'; slx.font = '600 13px system-ui'; slx.fillText('перед ↓', 4, D * c - 5);
  $('editinfo').textContent = 'Правок в кадре: ' + cnt;
}
let slDrag = null;
const slCell = e => { const r = sl.getBoundingClientRect(), { W, D } = dims(); return [Math.floor((e.clientX - r.left) / r.width * W), Math.floor((e.clientY - r.top) / r.height * D)]; };
function slApply(e) { const [x, z] = slCell(e), { W, H, D } = dims(); if (x < 0 || z < 0 || x >= W || z >= D) return; const i = x + W * (S.sliceY + H * z); if (slDrag.done.has(i)) return; slDrag.done.add(i); S.proj.frames[S.fi].edits.set(i, slDrag.val); changed('edits'); }
sl.addEventListener('contextmenu', e => e.preventDefault());
sl.addEventListener('pointerdown', e => { sl.setPointerCapture(e.pointerId); pushUndo('edits'); slDrag = { val: e.button === 2 ? 0 : S.color, done: new Set() }; slApply(e); });
sl.addEventListener('pointermove', e => { if (slDrag) slApply(e); });
sl.addEventListener('pointerup', () => { slDrag = null; });
$('sy').oninput = e => { S.sliceY = +e.target.value; $('syv').textContent = S.sliceY; drawSlice(); };
$('clearedits').onclick = () => { pushUndo('edits'); S.proj.frames[S.fi].edits = new Map(); changed('edits'); };

// ---------- рендер: Worker и очередь ----------
let worker = null, busy = null, reqId = 0, lowres = false, lastMs = 0; const sent = new Set(), stripQ = [];
try {
  if (window.TRIVID_WORKER_URL) worker = new Worker(window.TRIVID_WORKER_URL);
  else if (window.TRIVID_WORKER) worker = new Worker(URL.createObjectURL(new Blob([window.TRIVID_WORKER], { type: 'text/javascript' })));
  if (worker) {
    worker.onmessage = e => {
      const m = e.data, job = busy; if (!job || m.req !== job.req) return; busy = null;
      if (m.type === 'miss') { sent.clear(); sendJob(job); return; }
      lastMs = m.ms; job.cb(m); pump();
    };
    worker.onerror = () => { worker = null; const j = busy; busy = null; if (j) sendJob(j); };
  }
} catch (e) { worker = null; }
const volMsg = v => ({ W: v.W, H: v.H, D: v.D, occ: v.occ, cx: v.cx, cy: v.cy, cz: v.cz, pid: v.pid, count: v.count, minY: v.minY, bbox: v.bbox });
function sendJob(job) {
  if (worker) {
    if (!sent.has(job.key)) { worker.postMessage({ type: 'vol', key: job.key, vol: volMsg(job.v) }); sent.add(job.key); if (sent.size > 60) sent.delete(sent.values().next().value); }
    job.req = ++reqId; job.at = performance.now(); busy = job;
    worker.postMessage({ type: 'render', req: job.req, key: job.key, s: job.s, angle: job.angle, palette: S.proj.palette });
  } else {
    const t0 = performance.now(), out = render(job.v, makeCamera(dims(), job.s, job.angle), job.s, S.proj.palette); lastMs = performance.now() - t0; job.cb(out);
  }
}
function pump() {
  if (busy) { if (performance.now() - busy.at > 6000) busy = null; else return; }
  if (dirtyPv) { dirtyPv = false; sendJob(mainJob()); return; }
  if (stripQ.length && !lowres) sendJob(stripQ.shift());
}
function previewSettings() {
  const s = { ...S.R, h: S.R.k * S.R.hm };
  if (lowres) { if (s.cam === 'free') { s.ppu = 1; s.aa = false; } s.nmode = 'face'; s.shadow = false; }
  if (S.pvMode === 'light') s.buffers = true;
  return s;
}
let lastRes = null;
function mainJob() {
  const fi = S.playing ? S.pf : S.fi, v = S.solo ? volFor(fi, S.solo) : volFor(fi), key = fi + ':' + ver + ':' + (S.solo || '');
  const s = previewSettings(), angle = S.R.cam === 'pixel' ? Math.round(S.R.rot / 45) * 45 : S.R.rot;
  return { key, v, s, angle, cb: out => { lastRes = { ...out, s: { ...s, angle, fi }, v }; drawPreviewImage(); dirtyEd = true; status(); } };
}

// ---------- предпросмотр ----------
const pv = $('pv'), pctx = pv.getContext('2d'), pvbg = $('pvbg'), pvov = $('pvov'), octx = pvov.getContext('2d'), off = document.createElement('canvas');
let pvGeo = { k: 1, ox: 0, oy: 0 }, relit = null;
function drawPreviewImage() {
  const r = lastRes; if (!r) return;
  off.width = r.W; off.height = r.H;
  let px = r.rgba;
  if (S.pvMode === 'light' && r.nrm && S.light) { relit = relight(r, r.W, r.H, S.light, S.R.amb / 100, relit && relit.length === r.W * r.H * 4 ? relit : undefined); px = relit; }
  off.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px), r.W, r.H), 0, 0);
  const box = $('pvwrap').getBoundingClientRect(), dpr = window.devicePixelRatio || 1, sz = Math.max(10, Math.floor(box.width * dpr));
  if (pv.width !== sz) { pv.width = pv.height = pvov.width = pvov.height = sz; }
  const kf = Math.max(1, Math.floor(sz / Math.max(r.W, r.H))) * S.pvZoom * (r.s.cam === 'free' && lowres ? (S.R.ppu || 1) : 1);
  const ox = Math.floor((sz - r.W * kf) / 2), oy = Math.floor((sz - r.H * kf) / 2); pvGeo = { k: kf, ox, oy, W: r.W, H: r.H };
  pctx.imageSmoothingEnabled = false; pctx.clearRect(0, 0, sz, sz); pctx.drawImage(off, ox, oy, r.W * kf, r.H * kf);
  if (pvbg.width !== sz) { pvbg.width = pvbg.height = sz; const b = pvbg.getContext('2d'), c = Math.max(8, sz / 12 | 0); for (let y = 0; y < sz; y += c) for (let x = 0; x < sz; x += c) { b.fillStyle = ((x / c + y / c) & 1) ? '#8c8c8c' : '#a8a8a8'; b.fillRect(x, y, c, c); } }
  drawPvOverlay();
}
function drawPvOverlay() {
  octx.clearRect(0, 0, pvov.width, pvov.height);
  const r = lastRes; if (!r) return; const dpr = window.devicePixelRatio || 1, { k, ox, oy } = pvGeo;
  if (S.pvMode === 'light' && S.light) { octx.fillStyle = '#ffd34d'; octx.strokeStyle = '#000'; octx.lineWidth = dpr; octx.beginPath(); octx.arc(ox + S.light[0] * k, oy + S.light[1] * k, 6 * dpr, 0, 7); octx.fill(); octx.stroke(); return; }
  const v = r.v, g = { W: v.W, H: v.H, D: v.D }, cam = makeCamera(g, r.s, r.s.angle);
  const P = p => { const q = cam.project(p); return [ox + q[0] * k, oy + q[1] * k]; }, y0 = v.count ? v.minY : 0;
  octx.lineWidth = dpr; octx.strokeStyle = 'rgba(30,30,40,.5)'; octx.setLineDash([4 * dpr, 4 * dpr]);
  octx.beginPath(); [[0, y0, 0], [g.W, y0, 0], [g.W, y0, g.D], [0, y0, g.D]].map(P).forEach(([x, y], i) => i ? octx.lineTo(x, y) : octx.moveTo(x, y)); octx.closePath(); octx.stroke(); octx.setLineDash([]);
  const a = P([g.W / 2, y0, g.D]), b = P([g.W / 2, y0, g.D * 1.25]);
  octx.strokeStyle = octx.fillStyle = '#c8432b'; octx.lineWidth = 2 * dpr; octx.beginPath(); octx.moveTo(...a); octx.lineTo(...b); octx.stroke();
  octx.font = `600 ${11 * dpr}px "Golos Text",sans-serif`; octx.fillText('перед', b[0] + 5 * dpr, b[1] + 4 * dpr);
  if (hoverVox) { const { x, y, z } = hoverVox, pts = [[x, y + 1, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]].map(P); octx.strokeStyle = '#ffd34d'; octx.lineWidth = 2 * dpr; octx.beginPath(); pts.forEach(([X, Y], i) => i ? octx.lineTo(X, Y) : octx.moveTo(X, Y)); octx.closePath(); octx.stroke(); }
}
const pvXY = e => { const b = pvov.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; return [((e.clientX - b.left) * dpr - pvGeo.ox) / pvGeo.k, ((e.clientY - b.top) * dpr - pvGeo.oy) / pvGeo.k]; };
const pvPick = e => {
  const r = lastRes; if (!r) return null; const [fx, fy] = pvXY(e), x = Math.floor(fx), y = Math.floor(fy);
  if (x < 0 || y < 0 || x >= r.W || y >= r.H) return null; const i = y * r.W + x; return r.hitI[i] >= 0 ? { idx: r.hitI[i], face: r.face[i], pid: r.pid ? r.pid[i] : 0 } : null;
};
function idxXYZ(idx) { const { W, H } = dims(); return { x: idx % W, y: (idx / W | 0) % H, z: idx / (W * H) | 0 }; }
function voxApply(e) {
  const h = pvPick(e); if (!h) return; const { W, H, D } = dims(), ed2 = S.proj.frames[S.fi].edits;
  let idx = h.idx;
  if (S.pvMode === 'add') { const ax = h.face >> 1, sg = (h.face & 1) ? 1 : -1, c = idxXYZ(idx), arr = [c.x, c.y, c.z]; arr[ax] -= sg; if (arr[0] < 0 || arr[1] < 0 || arr[2] < 0 || arr[0] >= W || arr[1] >= H || arr[2] >= D) return; idx = arr[0] + W * (arr[1] + H * arr[2]); }
  const key = idx + ':' + S.pvMode; if (pd.done.has(key)) return; pd.done.add(key);
  ed2.set(idx, S.pvMode === 'del' ? 0 : S.color); changed('edits');
}
let pd = null;
const pvw = $('pvwrap');
pvw.addEventListener('contextmenu', e => e.preventDefault());
pvw.addEventListener('pointerdown', e => {
  pvw.setPointerCapture(e.pointerId);
  if (S.pvMode === 'light') { pd = { light: true }; setLight(e); return; }
  if (S.pvMode !== 'orbit') { pushUndo('edits'); pd = { vox: true, done: new Set() }; voxApply(e); return; }
  pd = { x: e.clientX, y: e.clientY, base: { r: S.R.rot, p: S.R.pitch }, moved: 0 };
});
function setLight(e) { const r = lastRes; if (!r) return; const [x, y] = pvXY(e); S.light = [x, y, Math.max(r.W, r.H) * 0.35, Math.max(r.W, r.H) * 1.2]; drawPreviewImage(); }
pvw.addEventListener('pointermove', e => {
  if (!pd) { // наведение: воксель и часть под курсором
    if (S.pvMode === 'light') return;
    const h = pvPick(e), nv = h ? { ...idxXYZ(h.idx), pid: h.pid } : null;
    if ((nv && nv.x + ',' + nv.y + ',' + nv.z) !== (hoverVox && hoverVox.x + ',' + hoverVox.y + ',' + hoverVox.z)) { hoverVox = nv; dirtyEd = true; drawPvOverlay(); status(); }
    return;
  }
  if (pd.light) { setLight(e); return; }
  if (pd.vox) { voxApply(e); return; }
  const dx = e.clientX - pd.x, dy = e.clientY - pd.y; pd.moved = Math.max(pd.moved, Math.abs(dx) + Math.abs(dy));
  if (pd.moved > 4) { if (!lowres) lowres = true; rotateBy(pd.base, dx, dy); }
});
const pvUp = e => {
  if (pd && !pd.vox && !pd.light) {
    if (pd.moved <= 4) { const h = pvPick(e); if (h && h.pid > 0 && h.pid !== 255) { const m = S.proj.parts[h.pid - 1]; if (m) { selectPart(m.id); toast('Часть: ' + m.name); } } }
    else { lowres = false; dirtyPv = true; dirtyStrip = true; save(); }
  }
  pd = null;
};
pvw.addEventListener('pointerup', pvUp); pvw.addEventListener('pointercancel', pvUp);
pvw.addEventListener('pointerleave', () => { if (hoverVox) { hoverVox = null; dirtyEd = true; drawPvOverlay(); status(); } });
function setPvMode(m) {
  S.pvMode = m; $('pvmode').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === m));
  pvw.classList.toggle('vox', ['add', 'del', 'paint'].includes(m)); pvw.classList.toggle('light', m === 'light');
  if (m === 'light' && !S.light) S.light = null;
  dirtyPv = true;
}
$('pvmode').onclick = e => { const b = e.target.closest('button'); if (b) setPvMode(b.dataset.v); };
const setZoom = z => { S.pvZoom = Math.max(1, Math.min(6, z)); $('zoomv').textContent = S.pvZoom; drawPreviewImage(); };
$('zin').onclick = () => setZoom(S.pvZoom + 1); $('zout').onclick = () => setZoom(S.pvZoom - 1);
pvw.addEventListener('wheel', e => { e.preventDefault(); setZoom(S.pvZoom + (e.deltaY < 0 ? 1 : -1)); }, { passive: false });

// ---------- полоса восьми направлений ----------
const DIRS = [[0, '↓'], [45, '↙'], [90, '←'], [135, '↖'], [180, '↑'], [225, '↗'], [270, '→'], [315, '↘']];
$('strip').innerHTML = DIRS.map(([a, t]) => `<button data-a="${a}" title="${a}°" aria-label="Направление ${a}°"><canvas width="8" height="8"></canvas><span>${t}</span></button>`).join('');
$('strip').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.R.rot = +b.dataset.a; syncShow(); dirtyPv = true; save(); };
function queueStrip() {
  stripQ.length = 0; const fi = S.fi, v = S.solo ? volFor(fi, S.solo) : volFor(fi), key = fi + ':' + ver + ':' + (S.solo || '');
  const s = { ...S.R, h: S.R.k * S.R.hm, ppu: 1, aa: false, buffers: false };
  DIRS.forEach(([a], i) => stripQ.push({ key, v, s, angle: a, cb: out => { const c = $('strip').children[i].querySelector('canvas'); c.width = out.W; c.height = out.H; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(out.rgba), out.W, out.H), 0, 0); } }));
}

// ---------- миниатюры частей ----------
let thumbAt = 0;
function nextThumb() {
  if (document.querySelector('[data-pane=parts].hide')) return;
  const m = S.proj.parts.find(p => { const t = thumbs.get(p.id); return !t || t.ver !== ver; }); if (!m) return;
  const v = M.buildVolume(S.proj, S.fi, { solo: m.id }), g = dims();
  const s = { ...DEFAULTS, ...STYLES.game.R, floorShadow: false, ao: 20, k: 1, h: 2 }, o = render(v, makeCamera(g, s, 45), s, S.proj.palette);
  thumbs.set(m.id, { ver, url: v.count ? cropURL(o) : '' });
  const img = document.querySelector(`.part[data-id="${CSS.escape(m.id)}"] img, .part[data-id="${CSS.escape(m.id)}"] .ph`);
  if (img && v.count) { if (img.tagName === 'IMG') img.src = thumbs.get(m.id).url; else img.outerHTML = `<img alt="" src="${thumbs.get(m.id).url}">`; }
}

function cropURL(o) {
  let x0 = o.W, y0 = o.H, x1 = -1, y1 = -1;
  for (let y = 0; y < o.H; y++) for (let x = 0; x < o.W; x++) if (o.rgba[(y * o.W + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return ''; const w = x1 - x0 + 1, h = y1 - y0 + 1, n = Math.max(w, h), c = document.createElement('canvas'); c.width = c.height = n;
  c.getContext('2d').drawImage(canvasFromRGBA(o.W, o.H, o.rgba), x0, y0, w, h, (n - w) >> 1, (n - h) >> 1, w, h); return c.toDataURL();
}

// ---------- вкладки и панель ----------
function showTab(t) { document.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-selected', x.dataset.tab === t)); document.querySelectorAll('[data-pane]').forEach(p => p.classList.toggle('hide', p.dataset.pane !== t)); if (t === 'vox') drawSlice(); if (t === 'out') renderProjects(); if (t === 'parts') dirtyProps = dirtyPanels = true; }
document.querySelector('.tabs').onclick = e => { const b = e.target.closest('button'); if (b) showTab(b.dataset.tab); };
const toggleSide = () => { $('app').classList.toggle('collapsed'); ls.set('trivid-side', $('app').classList.contains('collapsed') ? '0' : '1'); };
$('sidebtn').onclick = toggleSide;
if (ls.get('trivid-side') === '0') $('app').classList.add('collapsed');

// ---------- статус ----------
function status() {
  const v = vol, g = dims(), { meta } = part(), out = [`<b>${esc(meta.name)}</b>`];
  if (!hoverInfo && !hoverVox) out.push(esc(TOOLHINT[S.tool] || ''));
  if (hoverInfo) { const { d } = part(), [w] = M.viewSize(g, hoverInfo.q), i = hoverInfo.ly * w + hoverInfo.lx; out.push(`${NAMES[hoverInfo.q]} ${hoverInfo.lx}, ${hoverInfo.ly}${d.ins[hoverInfo.q][i] ? ' · глубина ' + d.ins[hoverInfo.q][i] : ''}`); }
  if (hoverVox) { const m = hoverVox.pid === 255 ? { name: 'ручная правка' } : S.proj.parts[hoverVox.pid - 1]; out.push(`воксель ${hoverVox.x}, ${hoverVox.y}, ${hoverVox.z}${m ? ' · ' + esc(m.name) : ''}`); }
  if (v) out.push(`вокселей ${v.count} · ${g.W}×${g.H}×${g.D}`);
  if (S.mirror && v) { const a = M.asymmetry(v); out.push(a ? `асимметрия ${a}` : 'симметрично'); }
  if (S.solo) out.push('только одна часть');
  if (lastMs) out.push(`рендер ${Math.round(lastMs)} мс`);
  out.push(`кадр ${S.fi + 1}/${S.proj.frames.length}`);
  $('status').innerHTML = out.map(s => `<span>${s}</span>`).join('');
}

// ---------- проекты ----------
let saveT = 0, dbOK = true;
function save() { clearTimeout(saveT); saveT = setTimeout(saveNow, 700); }
async function saveNow() {
  const data = IO.serialize(S.proj, { view: { ...S.R, pvZoom: S.pvZoom, style: S.style, layout: S.layout } });
  let thumb = '';
  try { const v = volFor(S.fi), g = dims(), s = { ...S.R, h: S.R.k * S.R.hm, cam: 'free', ppu: Math.min(1, 48 / Math.max(g.W, g.H, g.D)), aa: false }; const o = render(v, freeCamera(g, 45, 30, s.ppu), s, S.proj.palette); thumb = canvasFromRGBA(o.W, o.H, o.rgba).toDataURL(); } catch (e) { /* без миниатюры */ }
  const refs = {}; for (const q in S.refs) if (S.refs[q]) refs[q] = { url: S.refs[q].url, opacity: S.refs[q].opacity };
  if (!S.projectId) S.projectId = M.newId();
  const ok = dbOK && await idb.put({ id: S.projectId, name: S.name, updated: Date.now(), thumb, data, refs });
  if (!ok) { dbOK = false; ls.set('trivid-v3', JSON.stringify(data)); }
  ls.set('trivid-last', S.projectId);
  if (document.querySelector('[data-pane=out]:not(.hide)')) renderProjects();
}
async function renderProjects() {
  const list = await idb.list();
  if (!list) { $('projs').innerHTML = '<p class="note">Хранилище браузера недоступно: работа сохраняется только в этой вкладке.</p>'; return; }
  $('projs').innerHTML = list.map(p => `<button class="proj${p.id === S.projectId ? ' cur' : ''}" data-id="${esc(p.id)}">${p.thumb ? `<img alt="" src="${esc(p.thumb)}">` : '<img alt="">'}<span>${esc(p.name)}</span></button>`).join('') || '<p class="note">Пока нет сохранённых проектов.</p>';
}
async function openRecord(rec) {
  try {
    const { project, view } = IO.parseProject(rec.data);
    loadProject(project, view, rec.name, rec.id);
    S.refs = {};
    for (const q in (rec.refs || {})) { const r = rec.refs[q]; if (!r || !r.url) continue; const img = new Image(); img.onload = async () => { S.refs[q] = { bitmap: await createImageBitmap(img), url: r.url, opacity: r.opacity ?? 0.45 }; dirtyEd = true; }; img.src = r.url; }
  } catch (e) { toast('Не удалось открыть проект: ' + e.message); }
}
function loadProject(project, view, name, id) {
  S.proj = project; S.fi = 0; S.pid = project.parts[0].id; S.sel = S.float = null; S.solo = null; S.name = name || 'Без названия'; S.projectId = id || null;
  if (view) { for (const k in DEFAULTS) if (k in view && typeof view[k] === typeof DEFAULTS[k]) S.R[k] = view[k]; if (typeof view.hm === 'number') S.R.hm = view.hm; if (typeof view.style === 'string') S.style = view.style; if (view.layout === 'big' || view.layout === '2x2') S.layout = view.layout; if (view.pvZoom >= 1 && view.pvZoom <= 6) S.pvZoom = view.pvZoom | 0; }
  $('zoomv').textContent = S.pvZoom; $('pname').value = S.name;
  S.mirror = !!project.sym; S.sliceY = Math.min(S.sliceY, project.H - 1); thumbs.clear();
  S.color = Math.min(S.color, project.palette.length); if (S.color2 > project.palette.length) S.color2 = 0; undo = []; redo = [];
  drawPal(); renderStyles(); syncShow(); renderCtx(); ed.fit(); changed('all');
}
$('projs').onclick = async e => { const b = e.target.closest('.proj'); if (!b || b.dataset.id === S.projectId) return; await saveNow(); const rec = await idb.get(b.dataset.id); if (rec) { await openRecord(rec); ls.set('trivid-last', rec.id); renderProjects(); } };
$('pname').onchange = e => { S.name = e.target.value.slice(0, 80) || 'Без названия'; saveNow(); };
async function newProject(W = 32, H = W, D = W) { await saveNow(); loadProject(M.newProject(W, H, D), null, 'Новый проект', null); await saveNow(); }
async function openExample(k) { await saveNow(); loadProject(M.example(k), null, M.EXAMPLES[k], null); await saveNow(); }
async function delProject() {
  if (!confirm(`Удалить проект «${S.name}»?`)) return;
  await idb.del(S.projectId); const list = await idb.list();
  if (list && list.length) await openRecord(await idb.get(list[0].id)); else { loadProject(M.example('chair'), null, 'Стул', null); await saveNow(); }
  toast('Проект удалён'); renderProjects();
}

// ---------- экспорт ----------
const base = () => (S.name || 'trivid').replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 40) || 'trivid';
const latin = () => IO.latinName(S.name || 'trivid');
const sheetAngles = () => {
  const n = +$('dirsN').value, a0 = +$('dir0').value, out = [];
  for (let i = 0; i < n; i++) { let a = (a0 + i * 360 / n) % 360; if (S.R.cam === 'pixel') a = Math.round(a / 45) * 45 % 360; out.push(a); }
  return out;
};
const exportS = over => ({ ...S.R, h: S.R.k * S.R.hm, flipg: $('preset').value === 'dx', buffers: false, ...over });
function renderAt(fi, angle, over) { const v = volFor(fi), s = exportS(over), cam = makeCamera(dims(), s, angle); return { out: render(v, cam, s, S.proj.palette), cam, v }; }
const zipSave = (name, files) => saveFile(name, new Blob([IO.zip(files)]));
// лист: основной режим и карта нормалей (с AO в альфе по желанию)
async function buildSheets() {
  const angles = sheetAngles(), F = S.proj.frames.length, sc = +$('xs').value, pad = +$('pad').value, layout = $('slayout').value, trim = $('trim').checked;
  const modes = S.R.mode === 'normal' ? ['normal'] : [S.R.mode, 'normal'], aoA = $('aoalpha').checked, cells = {};
  let W = 0, H = 0, piv = [0, 0], bb = [1e9, 1e9, -1, -1];
  for (const m of modes) {
    cells[m] = [];
    for (let d = 0; d < angles.length; d++) for (let f = 0; f < F; f++) {
      const r = renderAt(f, angles[d], { mode: m, ...(m === 'normal' ? { outline: 'none', floorShadow: false } : {}) }), o = r.out;
      if (m === 'normal' && aoA) { const ao = renderAt(f, angles[d], { mode: 'ao', ao: Math.max(40, S.R.ao), outline: 'none', floorShadow: false }).out.rgba, px = o.rgba; for (let i = 0; i < px.length; i += 4) if (px[i + 3]) px[i + 3] = Math.max(1, ao[i]); }
      cells[m].push({ d, f, o }); W = o.W; H = o.H; if (!d && !f) piv = r.cam.project([r.v.W / 2, r.v.minY, r.v.D / 2]).map(Math.round);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (o.rgba[(y * W + x) * 4 + 3]) { if (x < bb[0]) bb[0] = x; if (y < bb[1]) bb[1] = y; if (x > bb[2]) bb[2] = x; if (y > bb[3]) bb[3] = y; }
      await new Promise(res => setTimeout(res, 0));
    }
  }
  // общая рамка для всех клеток: обрезка пустых полей, но одинаково для всех направлений и кадров
  if (!trim || bb[2] < 0) bb = [0, 0, W - 1, H - 1]; else bb = [Math.max(0, bb[0] - 1), Math.max(0, bb[1] - 1), Math.min(W - 1, bb[2] + 1), Math.min(H - 1, bb[3] + 1)];
  const cw = bb[2] - bb[0] + 1, ch = bb[3] - bb[1] + 1, imgs = {};
  for (const m of modes) {
    const sz = IO.sheetSize(layout, angles.length, F, cw * sc, ch * sc, pad), c = document.createElement('canvas'); c.width = sz.w; c.height = sz.h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    for (const { d, f, o } of cells[m]) { const cell = IO.sheetCell(layout, d, f, cw * sc, ch * sc, pad); x.drawImage(canvasFromRGBA(o.W, o.H, o.rgba), bb[0], bb[1], cw, ch, cell.x, cell.y, cell.w, cell.h); }
    imgs[m === 'normal' && modes.length > 1 ? 'normal' : 'main'] = await pngBytes(c);
  }
  if (!imgs.normal) imgs.normal = imgs.main;
  return { angles, F, w: cw * sc, h: ch * sc, pad, layout, pivot: [(piv[0] - bb[0]) * sc, (piv[1] - bb[1]) * sc], imgs };
}
async function exportSheet() {
  toast('Собираю лист…'); const r = await buildSheets(), b = latin();
  zipSave(`${b}_sheet.zip`, [{ name: b + '.png', data: r.imgs.main }, { name: b + '_n.png', data: r.imgs.normal }, { name: b + '.json', data: IO.sheetJSON({ image: b + '.png', w: r.w, h: r.h, dirs: r.angles.length, frames: r.F, fps: S.proj.fps, pivot: r.pivot, angles: r.angles, layout: r.layout, pad: r.pad }) }]);
}
async function exportGodot() {
  toast('Собираю ресурс Godot…'); const r = await buildSheets(), b = latin(); let dir = ($('gdpath').value || 'res://').trim(); if (!dir.endsWith('/')) dir += '/'; if (!dir.startsWith('res://')) dir = 'res://' + dir.replace(/^\/+/, '');
  const tres = IO.godotSpriteFrames({ texPath: dir + b + '.png', normalPath: dir + b + '_n.png', w: r.w, h: r.h, dirs: r.angles.length, frames: r.F, fps: S.proj.fps, angles: r.angles, layout: r.layout, pad: r.pad });
  zipSave(`${b}_godot.zip`, [{ name: b + '.png', data: r.imgs.main }, { name: b + '_n.png', data: r.imgs.normal }, { name: b + '.tres', data: tres }]);
  toast(`Распакуйте в ${dir} — SpriteFrames готов`);
}
async function exportFrame() { const { out } = renderAt(S.fi, S.R.rot); saveFile(`${base()}_${S.R.mode}_${Math.round(S.R.rot)}.png`, new Blob([await pngBytes(canvasFromRGBA(out.W, out.H, out.rgba, +$('xs').value))])); }
async function exportMaps() {
  const files = [], sc = +$('xs').value; let info = {};
  for (const m of ['lit', 'tones', 'flat', 'normal', 'depth', 'ao', 'mask', 'shadow']) { const { out, cam, v } = renderAt(S.fi, S.R.rot, { mode: m, ...(m === 'shadow' ? { shadow: true, floorShadow: true } : {}) }); files.push({ name: `${m}.png`, data: await pngBytes(canvasFromRGBA(out.W, out.H, out.rgba, sc)) }); info = { w: out.W * sc, h: out.H * sc, angle: Math.round(S.R.rot), pivot: cam.project([v.W / 2, v.minY, v.D / 2]).map(c => Math.round(c * sc)), normals: $('preset').value === 'dx' ? 'DirectX Y-' : 'OpenGL Y+' }; }
  files.push({ name: 'maps.json', data: JSON.stringify(info, null, 1) });
  zipSave(`${base()}_maps.zip`, files);
}
function animFrames() { return S.proj.frames.map((_, f) => renderAt(f, S.R.rot).out); }
function exportGif() { const fr = animFrames(); saveFile(`${base()}_anim.gif`, new Blob([IO.gifEncode(fr[0].W, fr[0].H, fr.map(o => ({ data: o.rgba })), Math.max(2, Math.round(100 / S.proj.fps)))])); }
function exportTurn() {
  const angles = S.R.cam === 'pixel' ? [0, 45, 90, 135, 180, 225, 270, 315] : Array.from({ length: 36 }, (_, i) => i * 10);
  const fr = angles.map(a => renderAt(S.fi, a).out);
  saveFile(`${base()}_turn.gif`, new Blob([IO.gifEncode(fr[0].W, fr[0].H, fr.map(o => ({ data: o.rgba })), S.R.cam === 'pixel' ? 25 : 8)]));
}
async function exportWebp() {
  const sc = +$('xs').value, fr = animFrames(), w = fr[0].W * sc, h = fr[0].H * sc, parts = [];
  for (const o of fr) {
    const blob = await new Promise(res => canvasFromRGBA(o.W, o.H, o.rgba, sc).toBlob(res, 'image/webp', 1));
    if (!blob || blob.type !== 'image/webp') { toast('Этот браузер не умеет кодировать WebP — сохраняю GIF'); exportGif(); return; }
    parts.push(new Uint8Array(await blob.arrayBuffer()));
  }
  saveFile(`${base()}_anim.webp`, new Blob([IO.webpAnimate(parts, w, h, Math.round(1000 / S.proj.fps), 0)], { type: 'image/webp' }));
}
function exportModel() { const v = volFor(S.fi), b = base(); zipSave(`${b}_model.zip`, [{ name: b + '.vox', data: IO.voxWrite(v, S.proj.palette) }, { name: b + '.obj', data: IO.objWrite(v, S.proj.palette) }, { name: b + '.gltf', data: IO.gltfWrite(v, S.proj.palette) }]); }
async function exportLayout() { const { meta, d } = part(), img = IO.layoutRGBA(dims(), d, S.proj.palette); saveFile(`${base()}_${meta.name.replace(/[^\p{L}\p{N}_-]+/gu, '_')}_layout.png`, new Blob([await pngBytes(canvasFromRGBA(img.w, img.h, img.data, +$('xs').value))])); }
const exportJson = () => saveFile(`${base()}.json`, new Blob([JSON.stringify(IO.serialize(S.proj, { view: S.R }))], { type: 'application/json' }));
const exportPal = () => zipSave(`${base()}_palette.zip`, [{ name: base() + '.gpl', data: IO.gplWrite(S.proj.palette, S.name) }]);
const wrap = fn => async () => { try { await fn(); } catch (e) { console.error(e); toast('Ошибка: ' + (e.message || e)); } };
for (const [id, fn] of [['xsheet', exportSheet], ['xgodot', exportGodot], ['xframe', exportFrame], ['xmaps', exportMaps], ['xwebp', exportWebp], ['xgif', exportGif], ['xturn', exportTurn], ['xmodel', exportModel]]) $(id).onclick = wrap(fn);

// ---------- импорт ----------
let importKind = '';
const pick = (kind, accept) => { importKind = kind; $('file').accept = accept; $('file').click(); };
async function decompress(u8, fmt) { if (typeof DecompressionStream === 'undefined') throw new Error('Браузер не умеет распаковывать сжатые данные: нужен Chrome 103+, Firefox 113+ или Safari 16.4+'); const ds = new DecompressionStream(fmt), s = new Blob([u8]).stream().pipeThrough(ds); return new Uint8Array(await new Response(s).arrayBuffer()); }
// вписать виды другого размера в текущую сетку (по центру, на пол)
function placeViews(col, g0) {
  const g = dims(); if (g0.W === g.W && g0.H === g.H && g0.D === g.D) return col;
  if (g0.W > g.W || g0.H > g.H || g0.D > g.D) throw new Error(`Чертёж ${g0.W}×${g0.H}×${g0.D} больше сетки ${g.W}×${g.H}×${g.D} — увеличьте сетку во вкладке «Части»`);
  const out = M.emptyViews(g), ox = (g.W - g0.W) >> 1, oz = (g.D - g0.D) >> 1, oy = g.H - g0.H;
  for (let y = 0; y < g0.H; y++) { for (let x = 0; x < g0.W; x++) out.front[(y + oy) * g.W + x + ox] = col.front[y * g0.W + x]; for (let x = 0; x < g0.D; x++) out.side[(y + oy) * g.D + x + oz] = col.side[y * g0.D + x]; }
  for (let z = 0; z < g0.D; z++) for (let x = 0; x < g0.W; x++) out.top[(z + oz) * g.W + x + ox] = col.top[z * g0.W + x];
  return out;
}
function partFromViews(name, colsByFrame) {
  const m = M.addPart(S.proj, { name });
  S.proj.frames.forEach((fr, i) => { const c = colsByFrame[Math.min(i, colsByFrame.length - 1)]; fr.data[m.id].col = M.mapViews(c, a => a.slice()); });
  return m;
}
async function importAseprite(f) {
  const a = await IO.asepriteRead(new Uint8Array(await f.arrayBuffer()), u8 => decompress(u8, 'deflate')), g = dims();
  const blue = a.w === g.W + g.D && a.h === g.D + g.H || (a.w === a.h && a.w % 2 === 0);
  if (!blue) { const flat = flatten(a, 0); return openSilhouette({ w: a.w, h: a.h, data: flat }); }
  pushUndo('proj');
  while (S.proj.frames.length < a.frames.length) S.proj.frames.push(M.cloneFrame(S.proj.frames[S.proj.frames.length - 1]));
  let n = 0;
  a.layers.forEach((L, li) => {
    if (L.group || !L.visible) return;
    const cols = a.frames.map(fr => { const img = fr.images.get(li); if (!img) return M.emptyViews(g); const r = IO.layoutFromRGBA({ w: a.w, h: a.h, data: img }, S.proj.palette, g); return placeViews(r.col, r.dims); });
    if (cols.length) { const m = partFromViews(L.name || 'Слой ' + (li + 1), cols); S.pid = m.id; n++; }
  });
  changed('all'); toast(`Из .aseprite: ${n} частей, ${a.frames.length} кадров`);
}
function flatten(a, fi) { const out = new Uint8ClampedArray(a.w * a.h * 4); a.layers.forEach((L, li) => { if (L.group || !L.visible) return; const img = a.frames[fi].images.get(li); if (!img) return; for (let i = 0; i < out.length; i += 4) if (img[i + 3] > 127) { out[i] = img[i]; out[i + 1] = img[i + 1]; out[i + 2] = img[i + 2]; out[i + 3] = 255; } }); return out; }
async function importZip(f) {
  const ents = IO.unzip(new Uint8Array(await f.arrayBuffer())).filter(e => /\.png$/i.test(e.name) && !/(^|\/)__MACOSX/.test(e.name)); if (!ents.length) throw new Error('В архиве нет PNG');
  pushUndo('proj'); let n = 0;
  for (const e of ents) {
    const raw = e.method === 8 ? await decompress(e.data, 'deflate-raw') : e.data, img = await imageRGBA(new Blob([raw], { type: 'image/png' }));
    const r = IO.layoutFromRGBA(img, S.proj.palette, dims()), m = partFromViews(e.name.replace(/^.*\//, '').replace(/\.png$/i, ''), [placeViews(r.col, r.dims)]); S.pid = m.id; n++;
  }
  changed('all'); toast(`Из архива: ${n} частей`);
}
// силуэт из картинки или буфера обмена
let silImg = null;
function openSilhouette(img) {
  silImg = img; $('silview').value = S.activeView; $('sildlg').showModal(); drawSil();
}
function silArr() { const q = $('silview').value, [w, h] = M.viewSize(dims(), q); return { q, w, h, arr: IO.silhouetteFromRGBA(silImg, w, h, S.proj.palette, { threshold: +$('silthr').value, color: $('silone').checked ? S.color : 0 }) }; }
function drawSil() {
  if (!silImg) return; const { w, h, arr } = silArr(), c = $('silpv'), pal = S.proj.palette.map(M.hex2rgb), px = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) if (arr[i]) { const p = pal[arr[i] - 1]; px.set([p[0], p[1], p[2], 255], i * 4); }
  c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0);
}
for (const id of ['silview', 'silthr', 'silone']) $(id).addEventListener('input', () => { $('silthrv').textContent = $('silthr').value; drawSil(); });
$('sildlg').addEventListener('close', () => { if ($('sildlg').returnValue === 'ok' && silImg) { const { q, arr } = silArr(); if (ed.placeView(q, arr)) toast('Силуэт поставлен в вид «' + NAMES[q] + '»'); } silImg = null; });
document.addEventListener('paste', async e => {
  if (e.target.matches('input,textarea')) return;
  const it = [...(e.clipboardData ? e.clipboardData.items : [])].find(i => i.type.startsWith('image/')); if (!it) return;
  e.preventDefault(); const img = await imageRGBA(it.getAsFile()); openSilhouette(img);
});
$('file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    if (importKind === 'open') {
      if (/\.json$/i.test(f.name) || f.type === 'application/json') { const { project, view } = IO.parseProject(JSON.parse(await f.text())); await saveNow(); loadProject(project, view, f.name.replace(/\.json$/i, ''), null); await saveNow(); toast('Проект открыт'); }
      else { const img = await imageRGBA(f), r = IO.layoutFromRGBA(img, S.proj.palette, dims()), col = placeViews(r.col, r.dims); if (!ed.placeView('front', col.front)) return; const { d } = part(); d.col.side = col.side; d.col.top = col.top; d.ins.side = new Uint8Array(col.side.length); d.ins.top = new Uint8Array(col.top.length); changed('part'); toast(`Чертёж ${r.dims.W}×${r.dims.H}×${r.dims.D} — в часть «${part().meta.name}»`); }
    } else if (importKind === 'ase') await importAseprite(f);
    else if (importKind === 'zip') await importZip(f);
    else if (importKind === 'vox') {
      const r = IO.voxRead(new Uint8Array(await f.arrayBuffer()), S.proj.palette), col = placeViews(r.col, r.dims);
      pushUndo('proj'); const m = partFromViews(f.name.replace(/\.vox$/i, ''), [col]); S.pid = m.id; changed('all'); toast(`Импортировано ${r.count} вокселей как три силуэта`);
    } else if (importKind === 'sil') openSilhouette(await imageRGBA(f));
    else if (importKind === 'pal') {
      const cols = /\.png$/i.test(f.name) ? IO.paletteFromRGBA(await imageRGBA(f)) : IO.gplParse(await f.text());
      if (!cols.length) throw new Error('В файле нет цветов');
      let used = 0; for (const fr of S.proj.frames) for (const id in fr.data) for (const q of M.VIEWS) for (const v of fr.data[id].col[q]) used = Math.max(used, v);
      while (cols.length < used) cols.push(S.proj.palette[cols.length] || '#808080');
      pushUndo('proj'); S.proj.palette = cols.slice(0, 64); S.color = Math.min(S.color, S.proj.palette.length); drawPal(); changed('proj'); toast('Палитра: ' + S.proj.palette.length + ' цветов');
    } else if (importKind === 'ref') {
      const q = S.activeView, url = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); });
      S.refs[q] = { bitmap: await createImageBitmap(f), url, opacity: 0.45 }; dirtyEd = true; save(); toast('Подложка для вида «' + NAMES[q] + '». Прозрачность — в меню «Вид»');
    }
  } catch (err) { console.error(err); toast(err.message || 'Не удалось прочитать файл'); }
};

// ---------- команды: меню, клавиши, палитра команд ----------
const sel = () => ed.transform.bind(ed);
const CMDS = [
  ['Файл', 'new', 'Новый проект 32³', '', () => newProject(32)],
  ['Файл', 'newTall', 'Новый проект 32×48×32 (персонаж)', '', () => newProject(32, 48, 32)],
  ['Файл', 'examples', 'Примеры и первые шаги…', '', () => openWelcome()],
  ['Файл', 'open', 'Открыть проект JSON или чертёж PNG…', 'Ctrl+O', () => pick('open', '.json,.png,application/json,image/png')],
  ['Файл', 'save', 'Сохранить проект JSON', 'Ctrl+S', exportJson],
  ['Файл', 'copyProj', 'Сделать копию проекта', '', async () => { await saveNow(); S.projectId = null; S.name += ' — копия'; $('pname').value = S.name; await saveNow(); toast('Копия создана'); }],
  ['Файл', 'delProj', 'Удалить проект…', '', delProject, true],
  ['Файл', 'iase', 'Импорт .aseprite: слои → части, кадры → кадры…', '', () => pick('ase', '.aseprite,.ase')],
  ['Файл', 'izip', 'Импорт ZIP с PNG-чертежами → части…', '', () => pick('zip', '.zip,application/zip')],
  ['Файл', 'ivox', 'Импорт .vox → новая часть…', '', () => pick('vox', '.vox')],
  ['Файл', 'isil', 'Силуэт из картинки… (или Ctrl+V с картинкой)', '', () => pick('sil', 'image/*')],
  ['Файл', 'ipal', 'Палитра из .gpl или PNG…', '', () => pick('pal', '.gpl,.txt,.png,image/png'), true],
  ['Файл', 'xpal', 'Сохранить палитру .gpl', '', exportPal],
  ['Правка', 'undo', 'Отменить', 'Ctrl+Z', undoFn],
  ['Правка', 'redo', 'Повторить', 'Ctrl+Y', redoFn, true],
  ['Правка', 'copy', 'Копировать', 'Ctrl+C', () => { if (ed.copy(false)) toast('Скопировано'); }],
  ['Правка', 'cut', 'Вырезать', 'Ctrl+X', () => ed.copy(true)],
  ['Правка', 'paste', 'Вставить в вид под курсором', 'Ctrl+V', () => { if (!ed.paste()) toast('Буфер пуст'); else setTool('move'); }],
  ['Правка', 'del', 'Очистить выделенное', 'Delete', () => ed.del()],
  ['Правка', 'selall', 'Выделить весь вид', 'Ctrl+A', () => { ed.selectAll(); renderCtx(); }],
  ['Правка', 'desel', 'Снять выделение', 'Ctrl+D', () => { ed.deselect(); renderCtx(); }, true],
  ['Правка', 'cw', 'Повернуть фрагмент по часовой', '', () => sel()('cw')],
  ['Правка', 'fhs', 'Отразить фрагмент', '', () => sel()('fh')],
  ['Правка', 'clearView', 'Очистить активный вид', '', () => viewOp('clear')],
  ['Правка', 'flipView', 'Отразить активный вид', '', () => viewOp('fh'), true],
  ['Правка', 'ramp', 'Рампа из выбранного цвета → в палитру', '', () => $('palramp').click()],
  ['Правка', 'swap', 'Поменять основной и второй цвет', 'Shift+X', () => $('c1').click()],
  ['Вид', 'fit', 'Вписать холст', 'F', () => ed.fit()],
  ['Вид', 'lay2', 'Раскладка: три вида и объём', '', () => { S.layout = '2x2'; ed.fit(); renderCtx(); }],
  ['Вид', 'layBig', 'Раскладка: активный вид крупно', '', () => { S.layout = 'big'; S.bigView = S.activeView; ed.fit(); renderCtx(); }, true],
  ['Вид', 'grid', 'Сетка пикселей', '', () => { S.ov.grid = !S.ov.grid; dirtyEd = true; }],
  ['Вид', 'rulers', 'Линейки', '', () => { S.ov.rulers = !S.ov.rulers; dirtyEd = true; }],
  ['Вид', 'dead', 'Мёртвые пиксели', '', () => { S.ov.dead = !S.ov.dead; dirtyEd = true; }],
  ['Вид', 'projo', 'Проекция объёма на виды', '', () => { S.ov.proj = !S.ov.proj; dirtyEd = true; }],
  ['Вид', 'guides', 'Направляющие между видами', '', () => { S.ov.guides = !S.ov.guides; dirtyEd = true; }, true],
  ['Вид', 'layer', 'Слой: цвет ↔ глубина', 'X', () => setLayer(S.layer === 'col' ? 'ins' : 'col')],
  ['Вид', 'mirror', 'Симметрия по X при рисовании', '', () => setMirror(!S.mirror)],
  ['Вид', 'iref', 'Подложка для активного вида…', '', () => pick('ref', 'image/*')],
  ['Вид', 'refop', 'Прозрачность подложки: 25 → 45 → 70 %', '', () => { const r = S.refs[S.activeView]; if (!r) return toast('У этого вида нет подложки'); r.opacity = r.opacity < .3 ? .45 : r.opacity < .6 ? .7 : .25; dirtyEd = true; save(); }],
  ['Вид', 'refclear', 'Убрать подложку активного вида', '', () => { delete S.refs[S.activeView]; dirtyEd = true; save(); }, true],
  ['Вид', 'side', 'Свернуть или развернуть правую панель', 'Tab', toggleSide],
  ['Вид', 'theme', 'Тема: светлая / тёмная / как в системе', '', () => { const r = document.documentElement, t = r.dataset.theme, n = !t ? 'dark' : t === 'dark' ? 'light' : ''; if (n) r.dataset.theme = n; else delete r.dataset.theme; ls.set('trivid-theme', n); dirtyEd = true; }],
  ['Часть', 'padd', 'Новая часть по трём видам', '', () => newPart({})],
  ['Часть', 'plathe', 'Новое тело вращения', '', () => newPart({ kind: 'lathe', name: 'Тело вращения' })],
  ['Часть', 'pext', 'Новое выдавливание', '', () => newPart({ kind: 'extrude', name: 'Выдавливание' })],
  ['Часть', 'pbox', 'Новый примитив: коробка', '', () => newPart({ kind: 'prim', name: 'Коробка' })],
  ['Часть', 'pcyl', 'Новый примитив: цилиндр', '', () => { const m = newPart({ kind: 'prim', name: 'Цилиндр' }); m.prim.type = 'cylinder'; changed('all'); }],
  ['Часть', 'psph', 'Новый примитив: шар', '', () => { const m = newPart({ kind: 'prim', name: 'Шар' }); m.prim.type = 'sphere'; changed('all'); }, true],
  ['Часть', 'pdup', 'Дублировать часть', 'Ctrl+J', dupPart],
  ['Часть', 'pmirror', 'Зеркальная копия части (правая ↔ левая)', '', () => { const cur = part().meta, m = newPart({ from: cur.id, name: cur.name + ' — зеркало' }); m.mirror = !cur.mirror; changed('all'); }],
  ['Часть', 'psub', 'Добавить ↔ вычесть', '', () => { pushUndo('proj'); const m = part().meta; m.mode = m.mode === 'sub' ? 'add' : 'sub'; changed('all'); }],
  ['Часть', 'psolo', 'Показывать только эту часть', '', () => { S.solo = S.solo ? null : S.pid; changed('view'); dirtyPanels = true; }],
  ['Часть', 'plock', 'Запереть часть', '', () => { pushUndo('proj'); const m = part().meta; m.locked = !m.locked; changed('all'); }],
  ['Часть', 'grab', 'Перемещать часть мышью', 'P', () => setTool('grab')],
  ['Кадры', 'play', 'Играть или остановить', 'Пробел×2', togglePlay],
  ['Кадры', 'fadd', 'Дублировать кадр', '', addFrame],
  ['Кадры', 'fdel', 'Удалить кадр', '', delFrame],
  ['Кадры', 'fprev', 'Предыдущий кадр', ',', () => goFrame(S.fi - 1)],
  ['Кадры', 'fnext', 'Следующий кадр', '.', () => goFrame(S.fi + 1), true],
  ['Кадры', 'key', 'Ключ части в этом кадре', 'K', () => toggleKey()],
  ['Кадры', 'onion', 'Калька соседних кадров', '', () => { S.onion = !S.onion; dirtyEd = true; dirtyPanels = true; }],
  ['Выход', 'xsheet', 'Лист спрайтов + JSON', 'Ctrl+E', wrap(exportSheet)],
  ['Выход', 'xgodot', 'Godot 4: SpriteFrames с картой нормалей', '', wrap(exportGodot), true],
  ['Выход', 'xframe', 'Кадр PNG', '', wrap(exportFrame)],
  ['Выход', 'xmaps', 'Все карты кадра (ZIP)', '', wrap(exportMaps)],
  ['Выход', 'xwebp', 'WebP анимации', '', wrap(exportWebp)],
  ['Выход', 'xgif', 'GIF анимации', '', wrap(exportGif)],
  ['Выход', 'xturn', 'GIF поворота', '', wrap(exportTurn), true],
  ['Выход', 'xmodel', 'Модель .vox .obj .glTF', '', wrap(exportModel)],
  ['Выход', 'xlay', 'Чертёж части PNG', '', wrap(exportLayout)],
  ['Справка', 'keys', 'Клавиши', '?', () => $('helpdlg').showModal()],
  ['Справка', 'welcome', 'Первые шаги и примеры', '', () => openWelcome()],
  ['Справка', 'cmdk', 'Палитра команд', 'Ctrl+K', () => openCmdk()],
].map(([m, id, t, key, run, sep]) => ({ m, id, t, key, run, sep }));
const CMD = Object.fromEntries(CMDS.map(c => [c.id, c]));
const MENUS = [...new Set(CMDS.map(c => c.m))];
$('menus').innerHTML = MENUS.map(m => `<div style="position:relative"><button class="mb" data-menu="${m}" aria-haspopup="true" aria-expanded="false">${m}</button><div class="drop hide" role="menu">${CMDS.filter(c => c.m === m).map(c => `<button role="menuitem" data-cmd="${c.id}"><span>${esc(c.t)}</span>${c.key ? `<kbd>${esc(c.key)}</kbd>` : ''}</button>${c.sep ? '<hr>' : ''}`).join('')}</div></div>`).join('');
const closeMenus = () => document.querySelectorAll('[data-menu]').forEach(b => { b.setAttribute('aria-expanded', 'false'); b.nextElementSibling.classList.add('hide'); });
$('menus').addEventListener('click', e => {
  const mb = e.target.closest('[data-menu]'), it = e.target.closest('[data-cmd]');
  if (mb) { const open = mb.getAttribute('aria-expanded') === 'true'; closeMenus(); if (!open) { mb.setAttribute('aria-expanded', 'true'); mb.nextElementSibling.classList.remove('hide'); const first = mb.nextElementSibling.querySelector('button'); if (first && e.detail === 0) first.focus(); } return; }
  if (it) { closeMenus(); CMD[it.dataset.cmd].run(); }
});
$('menus').addEventListener('pointerover', e => { const mb = e.target.closest('[data-menu]'); if (mb && document.querySelector('[data-menu][aria-expanded=true]') && mb.getAttribute('aria-expanded') !== 'true') { closeMenus(); mb.setAttribute('aria-expanded', 'true'); mb.nextElementSibling.classList.remove('hide'); } });
document.addEventListener('pointerdown', e => { if (!e.target.closest('#menus')) closeMenus(); });
$('menus').addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeMenus(); return; }
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; const d = e.target.closest('.drop'); if (!d) return; e.preventDefault();
  const bs = [...d.querySelectorAll('button')], i = bs.indexOf(e.target); bs[(i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length].focus();
});
// палитра команд
let cmdSel = 0, cmdHits = [];
function openCmdk() { $('cmdq').value = ''; cmdFilter(); $('cmdk').showModal(); $('cmdq').focus(); }
function cmdFilter() {
  const q = $('cmdq').value.toLowerCase().split(/\s+/).filter(Boolean);
  cmdHits = CMDS.filter(c => q.every(w => (c.t + ' ' + c.m).toLowerCase().includes(w))).slice(0, 40); cmdSel = 0; drawCmd();
}
function drawCmd() { $('cmdlist').innerHTML = cmdHits.map((c, i) => `<button role="option" data-i="${i}" aria-selected="${i === cmdSel}"><span>${esc(c.t)} <small>· ${c.m}</small></span>${c.key ? `<kbd>${esc(c.key)}</kbd>` : ''}</button>`).join('') || '<p class="note" style="padding:8px 10px">Ничего не нашлось</p>'; const b = $('cmdlist').children[cmdSel]; if (b && b.scrollIntoView) b.scrollIntoView({ block: 'nearest' }); }
const runCmd = i => { const c = cmdHits[i]; if (!c) return; $('cmdk').close(); c.run(); };
$('cmdq').addEventListener('input', cmdFilter);
$('cmdq').addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); cmdSel = (cmdSel + (e.key === 'ArrowDown' ? 1 : -1) + cmdHits.length) % Math.max(1, cmdHits.length); drawCmd(); } else if (e.key === 'Enter') { e.preventDefault(); runCmd(cmdSel); } });
$('cmdlist').onclick = e => { const b = e.target.closest('[data-i]'); if (b) runCmd(+b.dataset.i); };
$('cmdbtn').onclick = openCmdk;

// справка по клавишам
const KEYS = [['B · E · L · G', 'карандаш · ластик · линия · заливка'], ['U / Shift+U · O / Shift+O', 'прямоугольник · эллипс (залитые)'], ['S', 'тонировка по рампе'], ['D', 'градиент глубины'], ['R', 'замена цвета'], ['I или Alt+щелчок', 'пипетка'], ['M · Q · W', 'выделение · лассо · палочка (Shift — добавить)'], ['V', 'сдвиг вида или фрагмента'], ['P', 'перемещение части'], ['H, пробел', 'рука'], ['Правая кнопка', 'второй цвет'], ['Shift+X', 'поменять цвета местами'], ['X', 'слой: цвет ↔ глубина'], ['[ ]', 'размер кисти'], ['1–9', 'цвет палитры'], ['Ctrl+C · X · V', 'копировать · вырезать · вставить'], ['Ctrl+V с картинкой', 'силуэт из буфера'], ['Delete', 'очистить выделенное'], ['Ctrl+A · Ctrl+D', 'выделить вид · снять'], ['Enter · Esc', 'применить · отменить фрагмент'], ['Ctrl+Z · Ctrl+Y', 'отменить · повторить'], [', .', 'кадр назад · вперёд'], ['K', 'ключ части в кадре'], ['F', 'вписать холст'], ['Двойной щелчок по виду', 'вид крупно'], ['Tab', 'правая панель'], ['Ctrl+K', 'палитра команд'], ['Ctrl+E', 'лист спрайтов'], ['?', 'эта справка']];
$('keys').innerHTML = KEYS.map(([k, t]) => `<kbd>${esc(k)}</kbd><span>${esc(t)}</span>`).join('');
const anyDialog = () => document.querySelector('dialog[open]');
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (mod && k === 'k') { e.preventDefault(); if ($('cmdk').open) $('cmdk').close(); else if (!anyDialog()) openCmdk(); return; }
  if (e.target.matches('input,select,textarea') || anyDialog()) return;
  if (e.target.closest('button') && (k === 'enter' || k === ' ')) return;
  if (mod) {
    const m = { z: e.shiftKey ? 'redo' : 'undo', y: 'redo', c: 'copy', x: 'cut', v: null, a: 'selall', d: 'desel', s: 'save', o: 'open', e: 'xsheet', j: 'pdup' };
    if (k in m) { if (k === 'v') return; /* вставка — через событие paste */ e.preventDefault(); CMD[m[k]].run(); }
    return;
  }
  if (e.altKey) return;
  if (k === 'delete' || k === 'backspace') { if (ed.del()) e.preventDefault(); return; }
  if (k === 'enter') { ed.commitFloat(); renderCtx(); return; }
  if (k === 'escape') { if (S.float) undoFn(); else ed.deselect(); renderCtx(); return; }
  if (k === 'tab') { e.preventDefault(); toggleSide(); return; }
  if (e.shiftKey && k === 'x') { $('c1').click(); return; }
  const map = { b: 'pencil', e: 'eraser', l: 'line', g: 'fill', r: 'replace', i: 'picker', v: 'move', m: 'select', q: 'lasso', w: 'wand', h: 'hand', s: 'shade', d: 'grad', p: 'grab' };
  if (map[k]) setTool(map[k]);
  else if (k === 'u') setTool(e.shiftKey ? 'rectf' : 'rect'); else if (k === 'o') setTool(e.shiftKey ? 'ellf' : 'ell');
  else if (k === 'x') setLayer(S.layer === 'col' ? 'ins' : 'col');
  else if (k === '[') { S.brush = Math.max(1, S.brush - 1); renderCtx(); } else if (k === ']') { S.brush = Math.min(4, S.brush + 1); renderCtx(); }
  else if (k === ',') goFrame(S.fi - 1); else if (k === '.') goFrame(S.fi + 1);
  else if (k === 'k') toggleKey();
  else if (k === 'f') ed.fit();
  else if (e.key === '?') $('helpdlg').showModal();
  else if (/^[1-9]$/.test(k) && +k <= S.proj.palette.length) { S.color = +k; drawPal(); }
});
// вставка фрагмента (картинки обрабатывает обработчик paste выше)
document.addEventListener('paste', e => { if (e.defaultPrevented || e.target.matches('input,textarea') || anyDialog()) return; e.preventDefault(); CMD.paste.run(); });

// ---------- первое открытие ----------
function openWelcome() {
  const g = $('gal'); g.innerHTML = '';
  for (const [k, name] of Object.entries(M.EXAMPLES)) {
    const b = document.createElement('button'), c = document.createElement('canvas'); b.dataset.ex = k; b.appendChild(c); b.append(name); g.appendChild(b);
    setTimeout(() => { const p = M.example(k), v = M.buildVolume(p, 0), s = { ...DEFAULTS, ...STYLES.game.R, h: 2, k: 1, rot: 45 }, o = render(v, makeCamera(M.dimsOf(p), s, 45), s, p.palette); c.width = o.W; c.height = o.H; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(o.rgba), o.W, o.H), 0, 0); }, 30);
  }
  $('welcome').showModal();
}
$('gal').onclick = e => { const b = e.target.closest('[data-ex]'); if (!b) return; $('welcome').close('ex'); openExample(b.dataset.ex); };
$('welcome').addEventListener('close', () => { ls.set('trivid-seen', '1'); if ($('welcome').returnValue === 'blank') newProject(32); });

// ---------- цикл ----------
let lastT = performance.now(), playAcc = 0, stripAt = 0;
function frame(t) {
  const dt = (t - lastT) / 1000; lastT = t;
  if ($('spin').checked && !pd) {
    if (S.R.cam === 'pixel') { playAcc += dt; if (playAcc > 0.35) { playAcc = 0; S.R.rot = (Math.round(S.R.rot / 45) * 45 + 45) % 360; syncShow(); dirtyPv = true; } }
    else { S.R.rot = (S.R.rot + dt * 60) % 360; $('rot').value = S.R.rot | 0; $('rotv').textContent = (S.R.rot | 0) + '°'; dirtyPv = true; }
  }
  if (S.playing) { S.pt = (S.pt || 0) + dt; if (S.pt > 1 / S.proj.fps) { S.pt = 0; S.pf = (S.pf + 1) % S.proj.frames.length; dirtyPv = true; } }
  if (vol === null || volVer !== ver) { vol = M.buildVolume(S.proj, S.fi); volVer = ver; volCache.set(S.fi + ':' + ver + ':', vol); dirtyEd = true; status(); if (!document.querySelector('[data-pane=vox].hide')) drawSlice(); }
  if (dirtyPanels) { renderParts(); renderFrames(); drawPal(); dirtyPanels = false; dirtyProps = true; }
  if (dirtyProps && !document.querySelector('[data-pane=parts].hide')) { renderProps(); dirtyProps = false; }
  if (S.tool === 'grab' && dirtyProps) renderCtx();
  if (dirtyEd) { ed.draw(); dirtyEd = false; }
  if (dirtyStrip && !lowres && !S.playing && t - stripAt > 250 && !busy) { dirtyStrip = false; stripAt = t; queueStrip(); }
  if (t - thumbAt > 200 && !pd) { thumbAt = t; nextThumb(); }
  pump();
  requestAnimationFrame(frame);
}
const ro = new ResizeObserver(() => { ed.resize(); dirtyEd = true; pvbg.width = 0; drawPreviewImage(); });
ro.observe($('sheet')); ro.observe($('pvwrap'));

// ---------- запуск ----------
(async () => {
  const th = ls.get('trivid-theme'); if (th) document.documentElement.dataset.theme = th;
  ed.resize(); drawPal(); renderStyles(); syncShow(); setTool('pencil'); setLayer('col');
  const last = ls.get('trivid-last'); let rec = last ? await idb.get(last) : null;
  if (!rec) { const list = await idb.list(); if (list && list.length) rec = await idb.get(list[0].id); }
  if (rec) await openRecord(rec);
  else {
    const loc = ls.get('trivid-v3');
    if (loc) { try { const { project, view } = IO.parseProject(JSON.parse(loc)); loadProject(project, view, 'Проект', null); } catch (e) { loadProject(M.example('chair'), null, 'Стул', null); } }
    else loadProject(M.example('chair'), null, 'Стул', null);
  }
  requestAnimationFrame(frame);
  if (!ls.get('trivid-seen')) openWelcome();
})();

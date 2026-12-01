import * as M from '../core/model.js';
import { makeCamera, pixelFrameSize } from '../core/camera.js';
import { render, DEFAULTS } from '../core/render.js';
import * as IO from '../core/io.js';
import { $, esc, toast, saveFile, canvasFromRGBA, pngBytes, imageRGBA, idb, ls } from './util.js';
import { createEditor, NAMES } from './editor.js';
import aseLua from '../../aseprite/trivid.lua';
import asePkg from '../../aseprite/package.json.txt';

// ---------- состояние ----------
const S = {
  proj: M.example('chair'), fi: 0, pid: null, layer: 'col', insVal: 2, color: 1, tool: 'pencil', brush: 1, mirror: false,
  sel: null, float: null, clip: null, refs: {}, ov: { dead: true, proj: true, guides: true, grid: true }, onion: false, focus: null,
  R: { ...DEFAULTS }, pvZoom: 1, voxTool: 'off', sliceY: 0, playing: false, pf: 0, projectId: null, name: 'Стул', floor: true,
};
S.pid = S.proj.parts[0].id;
const part = () => { const meta = S.proj.parts.find(p => p.id === S.pid) || S.proj.parts[0]; S.pid = meta.id; return { meta, d: S.proj.frames[S.fi].data[meta.id] }; };

// ---------- история (по частям, правкам или проекту целиком) ----------
let undo = [], redo = [];
function snap(kind) {
  if (kind === 'part') { const { meta, d } = part(); return { kind, fi: S.fi, pid: meta.id, data: M.cloneData(d) }; }
  if (kind === 'edits') return { kind, fi: S.fi, edits: new Map(S.proj.frames[S.fi].edits) };
  return { kind: 'proj', proj: M.cloneProject(S.proj), fi: S.fi, pid: S.pid };
}
function restore(e) {
  if (e.kind === 'part') { const f = S.proj.frames[e.fi]; if (f && f.data[e.pid]) { f.data[e.pid] = e.data; S.fi = e.fi; S.pid = e.pid; } }
  else if (e.kind === 'edits') { const f = S.proj.frames[e.fi]; if (f) { f.edits = e.edits; S.fi = e.fi; } }
  else { S.proj = e.proj; S.fi = Math.min(e.fi, S.proj.frames.length - 1); S.pid = e.pid; }
}
const sameTarget = e => e.kind === 'part' ? snap('part') : e.kind === 'edits' ? snap('edits') : snap('proj');
function pushUndo(kind) { undo.push(snap(kind)); if (undo.length > 150) undo.shift(); redo = []; }
// корректная пара: перед восстановлением снимаем текущее состояние той же цели
function undoStep(from, to) { if (!from.length) return; const e = from.pop(); const cur = (() => { const keep = { fi: S.fi, pid: S.pid }; S.fi = e.fi ?? S.fi; S.pid = e.pid ?? S.pid; const c = sameTarget(e); S.fi = keep.fi; S.pid = keep.pid; return c; })(); restore(e); to.push(cur); S.float = null; S.sel = null; changed('all'); }
const undoFn = () => undoStep(undo, redo), redoFn = () => undoStep(redo, undo);

// ---------- объём и перерисовка ----------
let ver = 1, vol = null, volVer = 0; const volCache = new Map();
function volFor(fi) {
  const key = fi + ':' + ver;
  if (fi === S.fi && vol && volVer === ver) return vol;
  if (volCache.has(key)) return volCache.get(key);
  const v = M.buildVolume(S.proj, fi); volCache.set(key, v);
  if (volCache.size > 40) volCache.delete(volCache.keys().next().value);
  return v;
}
let dirtyEd = true, dirtyPv = true, dirtyPanels = true;
function changed(kind) {
  ver++; dirtyEd = true; dirtyPv = true;
  if (kind === 'all' || kind === 'proj') dirtyPanels = true;
  if (kind !== 'view') save();
}

// ---------- редактор ----------
const ed = createEditor({
  canvas: $('ed'), sheet: $('sheet'), S,
  hooks: {
    part, vol: () => vol, pushUndo, undo: undoFn,
    cancelStroke() { if (!undo.length) return; restore(undo.pop()); changed('part'); },
    changed: k => changed(k), selChanged: () => { syncSelBar(); dirtyEd = true; },
    hover: h => { hoverInfo = h; status(); },
    picked: () => { drawPal(); $('insval').value = S.insVal; status(); },
    prevData: () => { const f = S.proj.frames[S.fi - 1]; return f ? f.data[S.pid] : null; },
  },
});
let hoverInfo = null;

// ---------- инструменты ----------
const IC = {
  pencil: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  eraser: '<path d="M8 20h12"/><path d="M4 15l9-9 6 6-7 7H8z"/><path d="M9 10l6 6"/>',
  line: '<path d="M5 19L19 5"/>', rect: '<rect x="4.5" y="6.5" width="15" height="11"/>', rectf: '<rect x="4.5" y="6.5" width="15" height="11" fill="currentColor"/>',
  ell: '<ellipse cx="12" cy="12" rx="8" ry="6"/>', ellf: '<ellipse cx="12" cy="12" rx="8" ry="6" fill="currentColor"/>',
  fill: '<path d="M5 11l7-7 7 7-7 7z"/><path d="M19 15c1.5 2 1.5 3.5 0 4.5"/>',
  replace: '<circle cx="8" cy="8" r="4"/><circle cx="16" cy="16" r="4" fill="currentColor"/><path d="M14 5h4v4M10 19H6v-4"/>',
  picker: '<path d="M14 4l6 6-2 2-6-6z"/><path d="M13 9l-8 8v3h3l8-8"/>',
  move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
  select: '<rect x="4.5" y="4.5" width="15" height="15" stroke-dasharray="3 2.5"/>',
  lasso: '<path d="M7 17c-3-2-3-7 1-9s10-2 11 2-4 6-8 5" stroke-dasharray="3 2.5"/><path d="M7 17l-1 4"/>',
  wand: '<path d="M4 20L15 9"/><path d="M17 3v4M15 5h4M20 9v3M18.5 10.5h3"/>',
  hand: '<path d="M8 12V6a1.5 1.5 0 013 0v5M11 11V4.5a1.5 1.5 0 013 0V11M14 11V6a1.5 1.5 0 013 0v7c0 4-2.5 7-6 7s-5-2-7-5l-1.5-2.5a1.4 1.4 0 012.3-1.6L8 13"/>',
  mirror: '<path d="M12 3v18" stroke-dasharray="2 2"/><path d="M9 7L4 12l5 5zM15 7l5 5-5 5z"/>',
  undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a5 5 0 010 10h-3"/>', redo: '<path d="M15 7l5 5-5 5"/><path d="M20 12H10a5 5 0 000 10h3"/>',
};
const TOOLS = [['pencil', 'Карандаш', 'B'], ['eraser', 'Ластик', 'E'], ['line', 'Линия, Shift — 0/45/90° и 2:1', 'L'], ['rect', 'Прямоугольник, Shift — квадрат, Alt — от центра', 'U'], ['rectf', 'Залитый прямоугольник', 'Shift+U'], ['ell', 'Эллипс', 'O'], ['ellf', 'Залитый эллипс', 'Shift+O'], ['fill', 'Заливка', 'G'], ['replace', 'Замена цвета во всех видах части', 'R'], ['picker', 'Пипетка (или Alt + щелчок)', 'I'], ['select', 'Выделение прямоугольником', 'M'], ['lasso', 'Лассо', 'Q'], ['wand', 'Волшебная палочка', 'W'], ['move', 'Сдвиг вида или выделенного', 'V'], ['hand', 'Рука', 'H']];
const svg = k => '<svg viewBox="0 0 24 24">' + IC[k] + '</svg>';
$('tools').innerHTML = TOOLS.map(([k, t, key]) => `<button class="tb" data-tool="${k}" title="${t} (${key})" aria-label="${t}">${svg(k)}</button>`).join('') +
  '<hr><button class="tb" id="bsz" title="Размер кисти ([ и ])">1</button>' +
  `<button class="tb" id="mir" title="Зеркало по X (симметрия)" aria-label="Зеркало">${svg('mirror')}</button><hr>` +
  `<button class="tb" id="und" title="Отменить (Ctrl+Z)" aria-label="Отменить">${svg('undo')}</button>` +
  `<button class="tb" id="red" title="Повторить (Ctrl+Y)" aria-label="Повторить">${svg('redo')}</button>`;
function setTool(t) { if (S.float && t !== 'move') ed.commitFloat(); S.tool = t; document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === t)); }
$('tools').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool); });
$('bsz').onclick = () => { S.brush = S.brush % 4 + 1; $('bsz').textContent = S.brush; };
const setMirror = v => { S.mirror = v; S.proj.sym = v; $('mir').setAttribute('aria-pressed', v); $('sym').checked = v; dirtyPanels = true; };
$('mir').onclick = () => { setMirror(!S.mirror); save(); };
$('und').onclick = undoFn; $('red').onclick = redoFn;

// ---------- палитра ----------
function drawPal() {
  $('pal').innerHTML = S.proj.palette.map((c, i) => `<button class="sw" data-i="${i + 1}" style="background:${c}" aria-pressed="${i + 1 === S.color}" title="${i + 1}: ${c}">${i < 9 ? i + 1 : ''}</button>`).join('');
  $('palcol').value = S.proj.palette[S.color - 1] || '#000000';
}
$('pal').addEventListener('click', e => { const b = e.target.closest('.sw'); if (!b) return; S.color = +b.dataset.i; drawPal(); });
$('palcol').addEventListener('input', e => { S.proj.palette[S.color - 1] = e.target.value; drawPal(); changed('view'); save(); });
$('paladd').onclick = () => { if (S.proj.palette.length >= 64) return toast('В палитре уже 64 цвета'); pushUndo('proj'); S.proj.palette.push(S.proj.palette[S.color - 1] || '#808080'); S.color = S.proj.palette.length; drawPal(); changed('proj'); };

// ---------- слой и операции над видами ----------
function setLayer(v) { S.layer = v; $('layer').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); $('insbox').classList.toggle('hide', v !== 'ins'); dirtyEd = true; }
$('layer').onclick = e => { const b = e.target.closest('button'); if (b) setLayer(b.dataset.v); };
$('insval').oninput = e => { S.insVal = Math.max(0, Math.min(S.proj.N - 1, +e.target.value | 0)); dirtyEd = true; };
document.querySelectorAll('[data-op]').forEach(b => b.onclick = () => {
  const q = $('vsel').value, { d } = part(), n = S.proj.N; pushUndo('part');
  for (const L of [d.col[q], d.ins[q]]) {
    const B = L.slice();
    if (b.dataset.op === 'clear') L.fill(0);
    else for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) L[y * n + x] = b.dataset.op === 'fh' ? B[y * n + n - 1 - x] : B[(n - 1 - y) * n + x];
  }
  changed('part');
});
$('copyto').onchange = e => { const t = e.target.value; e.target.value = ''; const s = $('vsel').value; if (!t || t === s) return; pushUndo('part'); const { d } = part(); d.col[t] = d.col[s].slice(); d.ins[t] = d.ins[s].slice(); changed('part'); };
$('gsize').onchange = e => { const n = +e.target.value; pushUndo('proj'); M.resampleProject(S.proj, n); S.sel = S.float = null; S.sliceY = Math.min(S.sliceY, n - 1); ed.fit(); changed('all'); };
$('fitbtn').onclick = () => ed.fit();
document.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => { if (!ed.transform(b.dataset.tr)) toast('Сначала выделите фрагмент'); syncSelBar(); });
$('floatto').onchange = e => { const q = e.target.value; e.target.value = ''; if (!q) return; if (!S.float && !ed.transform('none')) return toast('Сначала выделите фрагмент'); ed.moveFloatTo(q); syncSelBar(); };
$('commit').onclick = () => { ed.commitFloat(); syncSelBar(); };
function syncSelBar() {
  const on = !!(S.sel || S.float); $('selbar').style.opacity = on ? 1 : 0.55;
  $('selinfo').textContent = S.float ? `плавает в виде «${NAMES[S.float.q]}», ${S.float.w}×${S.float.h} — тяните инструментом сдвига` : S.sel ? `выделено в виде «${NAMES[S.sel.q]}»` : 'нет выделения: M, Q, W';
}
for (const [id, key] of [['ovdead', 'dead'], ['ovproj', 'proj'], ['ovguides', 'guides']]) $(id).onchange = e => { S.ov[key] = e.target.checked; dirtyEd = true; };
$('onion').onchange = e => { S.onion = e.target.checked; dirtyEd = true; };

// ---------- кадры ----------
function renderFrames() { $('finfo').textContent = `Кадр ${S.fi + 1} / ${S.proj.frames.length}`; $('fps').value = S.proj.fps; $('fplay').setAttribute('aria-pressed', S.playing); $('fplay').textContent = S.playing ? 'Стоп' : 'Играть'; }
const goFrame = i => { ed.commitFloat(); S.sel = null; S.fi = (i + S.proj.frames.length) % S.proj.frames.length; changed('view'); dirtyPanels = true; };
$('fprev').onclick = () => goFrame(S.fi - 1); $('fnext').onclick = () => goFrame(S.fi + 1);
$('fadd').onclick = () => { pushUndo('proj'); S.proj.frames.splice(S.fi + 1, 0, M.cloneFrame(S.proj.frames[S.fi])); S.fi++; changed('all'); };
$('fdel').onclick = () => { if (S.proj.frames.length < 2) return toast('Это единственный кадр'); pushUndo('proj'); S.proj.frames.splice(S.fi, 1); S.fi = Math.min(S.fi, S.proj.frames.length - 1); changed('all'); };
$('fplay').onclick = () => { S.playing = !S.playing; S.pf = S.fi; renderFrames(); dirtyPv = true; };
$('fps').oninput = e => { S.proj.fps = Math.max(1, Math.min(30, +e.target.value | 0)); save(); };

// ---------- части ----------
function renderParts() {
  const f = S.proj.frames[S.fi];
  $('parts').innerHTML = S.proj.parts.map((m, i) => {
    const d = f.data[m.id];
    return `<div class="part${m.id === S.pid ? ' cur' : ''}" data-id="${esc(m.id)}">
      <div class="top"><input type="radio" name="pcur" aria-label="Редактировать" ${m.id === S.pid ? 'checked' : ''}><input type="checkbox" data-k="visible" title="Показывать" ${m.visible ? 'checked' : ''}>
      <input type="text" data-k="name" value="${esc(m.name)}" aria-label="Название части">
      <button class="mini" data-a="up" title="Выше" ${i ? '' : 'disabled'}>↑</button><button class="mini" data-a="down" title="Ниже" ${i < S.proj.parts.length - 1 ? '' : 'disabled'}>↓</button><button class="mini" data-a="del" title="Удалить">✕</button></div>
      <div class="mid"><select data-k="mode"><option value="add" ${m.mode === 'add' ? 'selected' : ''}>Добавить</option><option value="sub" ${m.mode === 'sub' ? 'selected' : ''}>Вычесть</option></select>
      <select data-k="kind"><option value="views" ${m.kind === 'views' ? 'selected' : ''}>Три вида</option><option value="lathe" ${m.kind === 'lathe' ? 'selected' : ''}>Тело вращения</option></select></div>
      <div class="off">Смещение X<input type="number" data-o="0" value="${d.off[0]}" aria-label="Смещение по X">Y<input type="number" data-o="1" value="${d.off[1]}" aria-label="Смещение по Y">Z<input type="number" data-o="2" value="${d.off[2]}" aria-label="Смещение по Z"></div></div>`;
  }).join('');
}
$('parts').addEventListener('click', e => {
  const row = e.target.closest('.part'); if (!row) return; const id = row.dataset.id, a = e.target.dataset.a;
  if (a) {
    pushUndo('proj'); const i = S.proj.parts.findIndex(p => p.id === id);
    if (a === 'del') { if (!M.removePart(S.proj, id)) { undo.pop(); return toast('Последнюю часть удалить нельзя'); } if (S.pid === id) S.pid = S.proj.parts[0].id; }
    if (a === 'up' && i > 0) [S.proj.parts[i - 1], S.proj.parts[i]] = [S.proj.parts[i], S.proj.parts[i - 1]];
    if (a === 'down' && i < S.proj.parts.length - 1) [S.proj.parts[i + 1], S.proj.parts[i]] = [S.proj.parts[i], S.proj.parts[i + 1]];
    changed('all'); return;
  }
  if (e.target.type === 'radio' || (e.target === row || e.target.classList.contains('mid') || e.target.classList.contains('top'))) { if (S.pid !== id) { ed.commitFloat(); S.sel = null; S.pid = id; dirtyPanels = true; dirtyEd = true; } }
});
$('parts').addEventListener('change', e => {
  const row = e.target.closest('.part'); if (!row) return; const m = S.proj.parts.find(p => p.id === row.dataset.id); if (!m) return;
  const k = e.target.dataset.k, o = e.target.dataset.o;
  if (o !== undefined) { const prev = S.pid; S.pid = m.id; pushUndo('part'); S.pid = prev; S.proj.frames[S.fi].data[m.id].off[+o] = Math.max(-S.proj.N, Math.min(S.proj.N, +e.target.value | 0)); changed('part'); return; }
  pushUndo('proj');
  if (k === 'visible') m.visible = e.target.checked; else if (k === 'name') m.name = e.target.value.slice(0, 60) || 'Часть'; else if (k) m[k] = e.target.value;
  changed('all');
});
$('padd').onclick = () => { pushUndo('proj'); const m = M.addPart(S.proj); S.pid = m.id; changed('all'); };
$('pdup').onclick = () => { pushUndo('proj'); const cur = part().meta, m = M.addPart(S.proj, { from: cur.id, name: cur.name + ' — копия', kind: cur.kind, mode: cur.mode }); S.pid = m.id; changed('all'); };
$('sym').onchange = e => { setMirror(e.target.checked); save(); };

// ---------- срезы ----------
const sl = $('slice'), slx = sl.getContext('2d');
function drawSlice() {
  const n = S.proj.N, c = 8; if (sl.width !== n * c) { sl.width = sl.height = n * c; }
  const v = vol; if (!v) return; const pal = S.proj.palette, y = S.sliceY, ed2 = S.proj.frames[S.fi].edits;
  slx.fillStyle = '#9a9a9a'; slx.fillRect(0, 0, n * c, n * c);
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
    if (((x >> 2) + (z >> 2)) & 1) { slx.fillStyle = '#a9a9a9'; slx.fillRect(x * c, z * c, c, c); }
    const below = y > 0 ? v.occ[x + n * (y - 1 + n * z)] : 0, here = v.occ[x + n * (y + n * z)];
    if (below && !here) { slx.fillStyle = 'rgba(40,40,60,.22)'; slx.fillRect(x * c, z * c, c, c); }
    if (here) { slx.fillStyle = pal[here - 1] || '#f0f'; slx.fillRect(x * c, z * c, c, c); }
  }
  slx.fillStyle = '#ef6a4c'; let cnt = 0;
  for (const [i, val] of ed2) { cnt++; const x = i % n, yy = (i / n | 0) % n, z = i / (n * n) | 0; if (yy !== y) continue; slx.beginPath(); slx.arc(x * c + c / 2, z * c + c / 2, val ? 1.6 : 2.4, 0, 7); slx.fill(); }
  slx.strokeStyle = 'rgba(0,0,0,.15)'; slx.beginPath(); for (let i = 1; i < n; i++) { slx.moveTo(i * c + .5, 0); slx.lineTo(i * c + .5, n * c); slx.moveTo(0, i * c + .5); slx.lineTo(n * c, i * c + .5); } slx.stroke();
  slx.fillStyle = 'rgba(0,0,0,.55)'; slx.font = '600 12px system-ui'; slx.fillText('перед ↓', 4, n * c - 5);
  $('editinfo').textContent = 'Правок в кадре: ' + cnt;
}
let slDrag = null;
const slCell = e => { const r = sl.getBoundingClientRect(), n = S.proj.N; return [Math.floor((e.clientX - r.left) / r.width * n), Math.floor((e.clientY - r.top) / r.height * n)]; };
function slApply(e) { const [x, z] = slCell(e), n = S.proj.N; if (x < 0 || z < 0 || x >= n || z >= n) return; const i = x + n * (S.sliceY + n * z); if (slDrag.done.has(i)) return; slDrag.done.add(i); S.proj.frames[S.fi].edits.set(i, slDrag.val); changed('edits'); }
sl.addEventListener('contextmenu', e => e.preventDefault());
sl.addEventListener('pointerdown', e => { sl.setPointerCapture(e.pointerId); pushUndo('edits'); slDrag = { val: e.button === 2 ? 0 : S.color, done: new Set() }; slApply(e); });
sl.addEventListener('pointermove', e => { if (slDrag) slApply(e); });
sl.addEventListener('pointerup', () => { slDrag = null; });
$('sy').oninput = e => { S.sliceY = +e.target.value; $('syv').textContent = S.sliceY; drawSlice(); };
$('clearedits').onclick = () => { pushUndo('edits'); S.proj.frames[S.fi].edits = new Map(); changed('edits'); };

// ---------- предпросмотр: Worker, наложения, правка вокселей ----------
const pv = $('pv'), pctx = pv.getContext('2d'), pvbg = $('pvbg'), pvov = $('pvov'), octx = pvov.getContext('2d');
let worker = null, inflight = false, reqId = 0, lastRes = null, lowres = false, inflightAt = 0; const sent = new Set();
try {
  const src = window.TRIVID_WORKER; if (window.TRIVID_WORKER_URL) worker = new Worker(window.TRIVID_WORKER_URL); else if (src) worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
  if (worker) {
    worker.onmessage = e => { const m = e.data; inflight = false; if (m.type === 'done' && m.req === reqId) { lastRes = { ...m, s: pendingS }; drawPreviewImage(); } else if (m.type === 'miss') { sent.clear(); dirtyPv = true; } };
    worker.onerror = () => { worker = null; inflight = false; dirtyPv = true; };
  }
} catch (e) { worker = null; }
let pendingS = null;
function previewSettings() {
  const s = { ...S.R, h: S.R.k * S.R.hm };
  if (lowres) { if (s.cam === 'free') s.ppu = 1; s.cleanup = false; s.nmode = 'face'; s.shadow = false; }
  return s;
}
function requestPreview() {
  const fi = S.playing ? S.pf : S.fi, v = volFor(fi), key = fi + ':' + ver;
  const s = previewSettings(), angle = S.R.cam === 'pixel' ? Math.round(S.R.rot / 45) * 45 : S.R.rot;
  pendingS = { ...s, angle, fi };
  if (worker) {
    if (!sent.has(key)) { worker.postMessage({ type: 'vol', key, vol: { N: v.N, occ: v.occ, cx: v.cx, cy: v.cy, cz: v.cz, pid: v.pid, count: v.count, minY: v.minY } }); sent.add(key); if (sent.size > 60) sent.delete(sent.values().next().value); }
    inflight = true; inflightAt = performance.now(); reqId++;
    worker.postMessage({ type: 'render', req: reqId, key, s, angle, palette: S.proj.palette });
  } else {
    const cam = makeCamera(v.N, s, angle), out = render(v, cam, s, S.proj.palette);
    lastRes = { W: out.W, H: out.H, rgba: out.rgba, hitI: out.hitI, face: out.face, s: pendingS }; drawPreviewImage();
  }
}
const off = document.createElement('canvas');
let pvGeo = { k: 1, ox: 0, oy: 0 };
function drawPreviewImage() {
  const r = lastRes; if (!r) return;
  off.width = r.W; off.height = r.H; off.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.rgba), r.W, r.H), 0, 0);
  const box = $('pvwrap').getBoundingClientRect(), dpr = window.devicePixelRatio || 1, px = Math.max(10, Math.floor(box.width * dpr));
  if (pv.width !== px) { pv.width = pv.height = pvov.width = pvov.height = px; }
  const kf = Math.max(1, Math.floor(px / Math.max(r.W, r.H))) * S.pvZoom * (r.s.cam === 'free' && lowres ? (S.R.ppu || 1) : 1);
  const ox = Math.floor((px - r.W * kf) / 2), oy = Math.floor((px - r.H * kf) / 2); pvGeo = { k: kf, ox, oy, W: r.W, H: r.H };
  pctx.imageSmoothingEnabled = false; pctx.clearRect(0, 0, px, px); pctx.drawImage(off, ox, oy, r.W * kf, r.H * kf);
  if (pvbg.width !== px) { pvbg.width = pvbg.height = px; const b = pvbg.getContext('2d'), c = Math.max(8, px / 12 | 0); for (let y = 0; y < px; y += c) for (let x = 0; x < px; x += c) { b.fillStyle = ((x / c + y / c) & 1) ? '#8c8c8c' : '#a8a8a8'; b.fillRect(x, y, c, c); } }
  drawPvOverlay();
}
function drawPvOverlay() {
  octx.clearRect(0, 0, pvov.width, pvov.height);
  const r = lastRes; if (!r || !S.floor) return;
  const v = volFor(r.s.fi ?? S.fi), n = v.N, cam = makeCamera(n, r.s, r.s.angle), { k, ox, oy } = pvGeo;
  const P = p => { const q = cam.project(p); return [ox + q[0] * k, oy + q[1] * k]; };
  const y0 = v.count ? v.minY : 0, dpr = window.devicePixelRatio || 1;
  octx.lineWidth = dpr; octx.strokeStyle = 'rgba(30,30,40,.55)'; octx.setLineDash([4 * dpr, 4 * dpr]);
  octx.beginPath(); [[0, y0, 0], [n, y0, 0], [n, y0, n], [0, y0, n]].map(P).forEach(([x, y], i) => i ? octx.lineTo(x, y) : octx.moveTo(x, y)); octx.closePath(); octx.stroke(); octx.setLineDash([]);
  const a = P([n / 2, y0, n]), b = P([n / 2, y0, n * 1.3]);
  octx.strokeStyle = '#c8432b'; octx.fillStyle = '#c8432b'; octx.lineWidth = 2 * dpr; octx.beginPath(); octx.moveTo(...a); octx.lineTo(...b); octx.stroke();
  octx.beginPath(); octx.arc(b[0], b[1], 3 * dpr, 0, 7); octx.fill();
  octx.font = `600 ${12 * dpr}px "Golos Text",sans-serif`; octx.fillText('перед', b[0] + 6 * dpr, b[1] + 4 * dpr);
  const xa = P([n * 1.15, y0, 0]); octx.fillStyle = 'rgba(30,30,40,.7)'; octx.fillText('X', xa[0], xa[1]);
}
let pd = null;
const pvPick = e => {
  const r = lastRes; if (!r) return null; const b = pvov.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  const x = Math.floor(((e.clientX - b.left) * dpr - pvGeo.ox) / pvGeo.k), y = Math.floor(((e.clientY - b.top) * dpr - pvGeo.oy) / pvGeo.k);
  if (x < 0 || y < 0 || x >= r.W || y >= r.H) return null; const i = y * r.W + x; return r.hitI[i] >= 0 ? { idx: r.hitI[i], face: r.face[i] } : null;
};
function voxApply(e) {
  const h = pvPick(e); if (!h) return; const n = S.proj.N, ed2 = S.proj.frames[S.fi].edits;
  let idx = h.idx;
  if (S.voxTool === 'add') { const ax = h.face >> 1, sg = (h.face & 1) ? 1 : -1; const c = [idx % n, (idx / n | 0) % n, idx / (n * n) | 0]; c[ax] -= sg; if (c.some(v => v < 0 || v >= n)) return; idx = c[0] + n * (c[1] + n * c[2]); }
  const key = idx + ':' + S.voxTool; if (pd.done.has(key)) return; pd.done.add(key);
  ed2.set(idx, S.voxTool === 'del' ? 0 : S.color); changed('edits');
}
$('pvwrap').addEventListener('contextmenu', e => e.preventDefault());
$('pvwrap').addEventListener('pointerdown', e => {
  $('pvwrap').setPointerCapture(e.pointerId);
  if (S.voxTool !== 'off') { pushUndo('edits'); pd = { vox: true, done: new Set() }; voxApply(e); return; }
  pd = { x: e.clientX, y: e.clientY, r: S.R.rot, p: S.R.pitch }; lowres = true;
});
$('pvwrap').addEventListener('pointermove', e => {
  if (!pd) return; if (pd.vox) { voxApply(e); return; }
  const dx = e.clientX - pd.x;
  if (S.R.cam === 'pixel') S.R.rot = ((Math.round((pd.r + dx * 0.8) / 45) * 45) % 360 + 360) % 360;
  else { S.R.rot = ((pd.r + dx * 0.8) % 360 + 360) % 360; S.R.pitch = Math.max(0, Math.min(90, pd.p + (e.clientY - pd.y) * 0.4)); }
  syncShow(); dirtyPv = true;
});
const pvUp = () => { if (pd && !pd.vox) { lowres = false; dirtyPv = true; save(); } pd = null; };
$('pvwrap').addEventListener('pointerup', pvUp); $('pvwrap').addEventListener('pointercancel', pvUp);
$('voxtool').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.voxTool = b.dataset.v; $('voxtool').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === S.voxTool)); $('pvwrap').classList.toggle('vox', S.voxTool !== 'off'); };
$('zin').onclick = () => { S.pvZoom = Math.min(6, S.pvZoom + 1); $('zoomv').textContent = S.pvZoom; drawPreviewImage(); save(); };
$('zout').onclick = () => { S.pvZoom = Math.max(1, S.pvZoom - 1); $('zoomv').textContent = S.pvZoom; drawPreviewImage(); save(); };
$('pvwrap').addEventListener('wheel', e => { e.preventDefault(); S.pvZoom = Math.max(1, Math.min(6, S.pvZoom + (e.deltaY < 0 ? 1 : -1))); $('zoomv').textContent = S.pvZoom; drawPreviewImage(); }, { passive: false });
$('floor').onchange = e => { S.floor = e.target.checked; drawPvOverlay(); };

// ---------- настройки показа ----------
const fmt = { rot: v => v + '°', pitch: v => v + '°', laz: v => (v < 0 ? '−' + (-v) : v) + '°', lel: v => v + '°', amb: v => v + '%', ao: v => v + '%', steps: v => v == 0 ? 'нет' : v, srad: v => v, ppu: v => v, k: v => v, hm: v => v + 'k', xs: v => '×' + v, dirsN: v => v, dir0: v => v + '°', refop: v => v + '%' };
S.R.hm = 2;
for (const k of ['rot', 'pitch', 'laz', 'lel', 'amb', 'ao', 'steps', 'srad', 'ppu', 'k', 'hm']) {
  $(k).addEventListener('input', e => { S.R[k] = +e.target.value; $(k + 'v').textContent = fmt[k](S.R[k]); lowres = true; dirtyPv = true; });
  $(k).addEventListener('change', () => { lowres = false; dirtyPv = true; save(); });
}
for (const k of ['xs', 'dirsN', 'dir0']) $(k).addEventListener('input', e => { $(k + 'v').textContent = fmt[k](+e.target.value); });
for (const k of ['mat', 'outc']) $(k).addEventListener('input', e => { S.R[k] = e.target.value; dirtyPv = true; save(); });
for (const k of ['dither', 'snapPal', 'shadow', 'floorShadow', 'inner', 'cleanup', 'flipg']) $(k).addEventListener('change', e => { S.R[k] = e.target.checked; dirtyPv = true; save(); });
for (const [id, key] of [['cam', 'cam'], ['mode', 'mode'], ['nmode', 'nmode'], ['outline', 'outline']]) $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.R[key] = b.dataset.v; syncShow(); dirtyPv = true; save(); });
const DIRS = [['↖', 135], ['↑', 180], ['↗', 225], ['←', 90], ['·', -1], ['→', 270], ['↙', 45], ['↓', 0], ['↘', 315]];
$('dirs').innerHTML = DIRS.map(([t, a]) => a < 0 ? '<span></span>' : `<button class="b" data-a="${a}" title="${a}°">${t}</button>`).join('');
$('dirs').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.R.rot = +b.dataset.a; syncShow(); dirtyPv = true; save(); };
function syncShow() {
  for (const [id, key] of [['cam', 'cam'], ['mode', 'mode'], ['nmode', 'nmode'], ['outline', 'outline']]) $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.R[key]));
  $('freebox').classList.toggle('hide', S.R.cam !== 'free'); $('pixbox').classList.toggle('hide', S.R.cam !== 'pixel');
  $('litbox').classList.toggle('hide', !['lit', 'flat', 'shadow'].includes(S.R.mode)); $('flipbox').classList.toggle('hide', S.R.mode !== 'normal'); $('srow').classList.toggle('hide', S.R.nmode !== 'slope');
  for (const k of ['rot', 'pitch', 'laz', 'lel', 'amb', 'ao', 'steps', 'srad', 'ppu', 'k', 'hm']) { const v = Math.round(S.R[k]); $(k).value = v; $(k + 'v').textContent = fmt[k](v); }
  for (const k of ['mat', 'outc']) $(k).value = S.R[k];
  for (const k of ['dither', 'snapPal', 'shadow', 'floorShadow', 'inner', 'cleanup', 'flipg']) $(k).checked = !!S.R[k];
  const ang = Math.round(S.R.rot / 45) * 45 % 360; $('dirs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', S.R.cam === 'pixel' && +b.dataset.a === ang));
}

// ---------- вкладки ----------
document.querySelector('.tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-selected', x === b)); document.querySelectorAll('[data-pane]').forEach(p => p.classList.toggle('hide', p.dataset.pane !== b.dataset.tab)); if (b.dataset.tab === 'vox') drawSlice(); if (b.dataset.tab === 'files') renderProjects(); };

// ---------- статус ----------
function status() {
  const v = vol; let s = v ? 'Вокселей: ' + v.count + ' · ' + S.proj.N + '³' : '';
  if (S.mirror && v) { const a = M.asymmetry(v); s += a ? ` · асимметрия: ${a}` : ' · симметрично'; $('symnote').textContent = a ? `Объём несимметричен по X в ${a} вокселях.` : 'Объём симметричен по X.'; }
  else $('symnote').textContent = '';
  const { meta } = part(); s = meta.name + ' · ' + s;
  if (hoverInfo) { s = NAMES[hoverInfo.q] + ' ' + hoverInfo.lx + ', ' + hoverInfo.ly + ' · ' + s; const { d } = part(), i = hoverInfo.ly * S.proj.N + hoverInfo.lx; if (d.ins[hoverInfo.q][i]) s += ' · глубина ' + d.ins[hoverInfo.q][i]; }
  $('status').textContent = s;
}

// ---------- проекты в IndexedDB ----------
let saveT = 0, dbOK = true;
function save() { clearTimeout(saveT); saveT = setTimeout(saveNow, 700); }
async function saveNow() {
  const data = IO.serialize(S.proj, { view: { ...S.R, pvZoom: S.pvZoom } });
  let thumb = '';
  try { const v = volFor(S.fi), s = { ...S.R, h: S.R.k * S.R.hm, cam: 'free', ppu: 1, rot: 45, pitch: 30, mode: S.R.mode === 'normal' ? 'normal' : 'lit', shadow: false, floorShadow: false }; const o = render(v, makeCamera(v.N, s, 45), s, S.proj.palette); thumb = canvasFromRGBA(o.W, o.H, o.rgba).toDataURL(); } catch (e) { /* без миниатюры */ }
  const refs = {}; for (const q in S.refs) if (S.refs[q]) refs[q] = { url: S.refs[q].url, opacity: S.refs[q].opacity };
  if (!S.projectId) S.projectId = M.newId();
  const ok = dbOK && await idb.put({ id: S.projectId, name: S.name, updated: Date.now(), thumb, data, refs });
  if (!ok) { dbOK = false; ls.set('trivid-v2', JSON.stringify(data)); }
  ls.set('trivid-last', S.projectId);
  if (document.querySelector('[data-pane=files]:not(.hide)')) renderProjects();
}
async function renderProjects() {
  $('pname').value = S.name;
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
  S.proj = project; S.fi = 0; S.pid = project.parts[0].id; S.sel = S.float = null; S.name = name || 'Без названия'; S.projectId = id || null;
  if (view) for (const k in DEFAULTS) if (k in view && typeof view[k] === typeof DEFAULTS[k]) S.R[k] = view[k];
  if (view && typeof view.hm === 'number') S.R.hm = view.hm;
  if (view && view.pvZoom >= 1 && view.pvZoom <= 6) { S.pvZoom = view.pvZoom | 0; $('zoomv').textContent = S.pvZoom; }
  S.mirror = !!project.sym; $('mir').setAttribute('aria-pressed', S.mirror); $('sym').checked = S.mirror;
  $('gsize').value = project.N; if (![...$('gsize').options].some(o => +o.value === project.N)) { const o = document.createElement('option'); o.textContent = project.N; $('gsize').appendChild(o); $('gsize').value = project.N; }
  $('sy').max = project.N - 1; S.sliceY = Math.min(S.sliceY, project.N - 1);
  S.color = Math.min(S.color, project.palette.length); undo = []; redo = [];
  drawPal(); syncShow(); ed.fit(); changed('all');
}
$('projs').onclick = async e => { const b = e.target.closest('.proj'); if (!b || b.dataset.id === S.projectId) return; await saveNow(); const rec = await idb.get(b.dataset.id); if (rec) { await openRecord(rec); ls.set('trivid-last', rec.id); renderProjects(); } };
$('pname').onchange = e => { S.name = e.target.value.slice(0, 80) || 'Без названия'; saveNow(); };
$('pnew').onclick = async () => { await saveNow(); loadProject(M.newProject(32), null, 'Новый проект', null); await saveNow(); renderProjects(); };
$('pcopy').onclick = async () => { await saveNow(); S.projectId = null; S.name += ' — копия'; await saveNow(); renderProjects(); };
$('pdel').onclick = async () => {
  const id = S.projectId; await idb.del(id); const list = await idb.list();
  if (list && list.length) { const rec = await idb.get(list[0].id); await openRecord(rec); } else { loadProject(M.example('chair'), null, 'Стул', null); await saveNow(); }
  toast('Проект удалён'); renderProjects();
};
$('ex').onchange = async e => { const v = e.target.value; e.target.value = ''; if (!v) return; await saveNow(); const names = { chair: 'Стул', rotunda: 'Ротонда', man: 'Человечек' }; const p = M.example(v); loadProject(p, v === 'rotunda' ? { mode: 'lit', ao: 50 } : null, names[v], null); await saveNow(); renderProjects(); };

// ---------- экспорт ----------
const sheetAngles = () => {
  const D = +$('dirsN').value, a0 = +$('dir0').value, out = [];
  for (let i = 0; i < D; i++) { let a = (a0 + i * 360 / D) % 360; if (S.R.cam === 'pixel') a = Math.round(a / 45) * 45 % 360; out.push(a); }
  return out;
};
const exportS = over => ({ ...S.R, h: S.R.k * S.R.hm, flipg: $('preset').value === 'dx', ...over });
function renderAt(fi, angle, over) { const v = volFor(fi), s = exportS(over), cam = makeCamera(v.N, s, angle); return { out: render(v, cam, s, S.proj.palette), cam, v }; }
const base = () => (S.name || 'trivid').replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 40) || 'trivid';
$('xframe').onclick = async () => { const { out } = renderAt(S.fi, S.R.rot); saveFile(`${base()}_${S.R.mode}_${Math.round(S.R.rot)}.png`, new Blob([await pngBytes(canvasFromRGBA(out.W, out.H, out.rgba, +$('xs').value))])); };
$('xsheet').onclick = async () => {
  const angles = sheetAngles(), F = S.proj.frames.length, sc = +$('xs').value, modes = S.R.mode === 'normal' ? ['normal'] : [S.R.mode, 'normal'];
  const files = []; let w = 0, h = 0, piv = [0, 0];
  for (const m of modes) {
    const cells = [];
    for (let d = 0; d < angles.length; d++) for (let f = 0; f < F; f++) { const r = renderAt(f, angles[d], { mode: m }); cells.push({ d, f, o: r.out }); w = r.out.W; h = r.out.H; if (!d && !f) piv = r.cam.project([r.v.N / 2, r.v.minY, r.v.N / 2]).map(Math.round); }
    const c = document.createElement('canvas'); c.width = w * F * sc; c.height = h * angles.length * sc; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    for (const { d, f, o } of cells) x.drawImage(canvasFromRGBA(o.W, o.H, o.rgba), f * w * sc, d * h * sc, w * sc, h * sc);
    files.push({ name: m === 'normal' && modes.length > 1 ? 'sheet_normal.png' : 'sheet.png', data: await pngBytes(c) });
  }
  files.push({ name: 'sheet.json', data: IO.sheetJSON({ image: 'sheet.png', w: w * sc, h: h * sc, dirs: angles.length, frames: F, fps: S.proj.fps, pivot: [piv[0] * sc, piv[1] * sc], angles }) });
  saveFile(`${base()}_sheet.zip`, new Blob([IO.zip(files)]));
};
$('xmaps').onclick = async () => {
  const files = [], sc = +$('xs').value; let info = {};
  for (const m of ['lit', 'flat', 'normal', 'depth', 'ao', 'mask', 'shadow']) { const { out, cam, v } = renderAt(S.fi, S.R.rot, { mode: m, ...(m === 'shadow' ? { shadow: true, floorShadow: true } : {}) }); files.push({ name: `${m}.png`, data: await pngBytes(canvasFromRGBA(out.W, out.H, out.rgba, sc)) }); info = { w: out.W * sc, h: out.H * sc, angle: Math.round(S.R.rot), pivot: cam.project([v.N / 2, v.minY, v.N / 2]).map(c => Math.round(c * sc)), normals: $('preset').value === 'dx' ? 'DirectX Y-' : 'OpenGL Y+' }; }
  files.push({ name: 'maps.json', data: JSON.stringify(info, null, 1) });
  saveFile(`${base()}_maps.zip`, new Blob([IO.zip(files)]));
};
$('xgif').onclick = () => {
  const angles = S.R.cam === 'pixel' ? [0, 45, 90, 135, 180, 225, 270, 315] : Array.from({ length: 36 }, (_, i) => i * 10);
  const frames = angles.map(a => renderAt(S.fi, a).out), w = frames[0].W, h = frames[0].H;
  saveFile(`${base()}_turn.gif`, new Blob([IO.gifEncode(w, h, frames.map(o => ({ data: o.rgba })), S.R.cam === 'pixel' ? 25 : 8)]));
};
$('xanim').onclick = () => {
  const frames = S.proj.frames.map((_, f) => renderAt(f, S.R.rot).out), w = frames[0].W, h = frames[0].H;
  saveFile(`${base()}_anim.gif`, new Blob([IO.gifEncode(w, h, frames.map(o => ({ data: o.rgba })), Math.max(2, Math.round(100 / S.proj.fps)))]));
};
$('xmodel').onclick = () => { const v = volFor(S.fi), b = base(); saveFile(`${b}_model.zip`, new Blob([IO.zip([{ name: b + '.vox', data: IO.voxWrite(v, S.proj.palette) }, { name: b + '.obj', data: IO.objWrite(v, S.proj.palette) }, { name: b + '.gltf', data: IO.gltfWrite(v, S.proj.palette) }])])); };
$('xlay').onclick = async () => { const { meta, d } = part(), img = IO.layoutRGBA(S.proj.N, d, S.proj.palette); saveFile(`${base()}_${meta.name.replace(/[^\p{L}\p{N}_-]+/gu, '_')}_layout.png`, new Blob([await pngBytes(canvasFromRGBA(img.w, img.h, img.data, +$('xs').value))])); };
$('xjson').onclick = () => saveFile(`${base()}.json`, new Blob([JSON.stringify(IO.serialize(S.proj, { view: S.R }))], { type: 'application/json' }));
$('xpal').onclick = () => saveFile(`${base()}_palette.zip`, new Blob([IO.zip([{ name: base() + '.gpl', data: IO.gplWrite(S.proj.palette, S.name) }])]));
$('xase').onclick = () => saveFile('trivid.aseprite-extension.zip', new Blob([IO.zip([{ name: 'package.json', data: asePkg }, { name: 'trivid.lua', data: aseLua }])]));

// ---------- импорт ----------
let importKind = '';
const pick = (kind, accept) => { importKind = kind; $('file').accept = accept; $('file').click(); };
$('iopen').onclick = () => pick('open', '.json,.png,application/json,image/png');
$('ivox').onclick = () => pick('vox', '.vox');
$('ipal').onclick = () => pick('pal', '.gpl,.txt,.png,image/png');
$('iref').onclick = () => pick('ref', 'image/*');
function placeViews(col, n) {
  const P = S.proj.N; if (n === P) return col; if (n > P) throw new Error(`Модель ${n}³ больше сетки ${P}³ — увеличьте сетку`);
  const o = (P - n) >> 1, out = M.emptyViews(P);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { out.front[(y + P - n) * P + x + o] = col.front[y * n + x]; out.side[(y + P - n) * P + x + o] = col.side[y * n + x]; out.top[(y + o) * P + x + o] = col.top[y * n + x]; }
  return out;
}
$('file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    if (importKind === 'open') {
      if (/\.json$/i.test(f.name) || f.type === 'application/json') { const { project, view } = IO.parseProject(JSON.parse(await f.text())); await saveNow(); loadProject(project, view, f.name.replace(/\.json$/i, ''), null); await saveNow(); toast('Проект открыт'); }
      else { const img = await imageRGBA(f), r = IO.layoutFromRGBA(img, S.proj.palette); pushUndo('part'); const { d } = part(); const col = placeViews(r.col, r.N); for (const q of M.VIEWS) { d.col[q] = col[q]; d.ins[q] = new Uint8Array(S.proj.N * S.proj.N); } changed('part'); toast(`Чертёж ${r.N}×${r.N} — в часть «${part().meta.name}»`); }
    } else if (importKind === 'vox') {
      const r = IO.voxRead(new Uint8Array(await f.arrayBuffer()), S.proj.palette), col = placeViews(r.col, r.N);
      pushUndo('proj'); const m = M.addPart(S.proj, { name: f.name.replace(/\.vox$/i, '') }); for (const fr of S.proj.frames) fr.data[m.id].col = M.mapViews(col, a => a.slice()); S.pid = m.id; changed('all'); toast(`Импортировано ${r.count} вокселей как три силуэта`);
    } else if (importKind === 'pal') {
      let cols = /\.png$/i.test(f.name) ? IO.paletteFromRGBA(await imageRGBA(f)) : IO.gplParse(await f.text());
      if (!cols.length) throw new Error('В файле нет цветов');
      let used = 0; for (const fr of S.proj.frames) for (const id in fr.data) for (const q of M.VIEWS) for (const v of fr.data[id].col[q]) used = Math.max(used, v);
      while (cols.length < used) cols.push(S.proj.palette[cols.length] || '#808080');
      pushUndo('proj'); S.proj.palette = cols.slice(0, 64); S.color = Math.min(S.color, S.proj.palette.length); drawPal(); changed('proj'); toast('Палитра: ' + S.proj.palette.length + ' цветов');
    } else if (importKind === 'ref') {
      const q = $('refview').value, url = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); });
      S.refs[q] = { bitmap: await createImageBitmap(f), url, opacity: +$('refop').value / 100 }; dirtyEd = true; save(); toast('Подложка для вида «' + NAMES[q] + '»');
    }
  } catch (err) { toast(err.message || 'Не удалось прочитать файл'); }
};
$('refop').oninput = e => { const v = +e.target.value / 100; $('refopv').textContent = fmt.refop(e.target.value); const r = S.refs[$('refview').value]; if (r) { r.opacity = v; dirtyEd = true; save(); } };
$('refclear').onclick = () => { delete S.refs[$('refview').value]; dirtyEd = true; save(); };

// ---------- клавиши ----------
const KEYS = [['B', 'карандаш'], ['E', 'ластик'], ['L', 'линия (Shift — привязка углов, в т. ч. 2:1)'], ['U / Shift+U', 'прямоугольник / залитый'], ['O / Shift+O', 'эллипс / залитый'], ['G', 'заливка'], ['R', 'замена цвета'], ['I или Alt+щелчок', 'пипетка'], ['M · Q · W', 'выделение · лассо · палочка (Shift — добавить)'], ['V', 'сдвиг вида или выделенного'], ['H, пробел', 'рука'], ['X', 'слой: цвет ↔ глубина'], ['[ ]', 'размер кисти'], ['1–9', 'цвет палитры'], ['Ctrl+C · X · V', 'копировать · вырезать · вставить (в вид под курсором)'], ['Delete', 'очистить выделенное'], ['Ctrl+A · Ctrl+D', 'выделить вид · снять выделение'], ['Enter', 'применить плавающий фрагмент'], ['Ctrl+Z · Ctrl+Y', 'отменить · повторить'], [', .', 'кадр назад · вперёд'], ['F', 'вписать холст'], ['?', 'эта справка']];
$('keys').innerHTML = KEYS.map(([k, t]) => `<kbd>${esc(k)}</kbd><span>${esc(t)}</span>`).join('');
$('help').onclick = () => $('helpdlg').showModal();
document.addEventListener('keydown', e => {
  if (e.target.matches('input,select,textarea') || $('helpdlg').open) return;
  const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (e.target.closest('button') && (k === 'enter' || k === ' ')) return;
  if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redoFn() : undoFn(); return; }
  if (mod && k === 'y') { e.preventDefault(); redoFn(); return; }
  if (mod && k === 'c') { e.preventDefault(); if (ed.copy(false)) toast('Скопировано'); return; }
  if (mod && k === 'x') { e.preventDefault(); ed.copy(true); return; }
  if (mod && k === 'v') { e.preventDefault(); if (!ed.paste()) toast('Буфер пуст'); else { setTool('move'); syncSelBar(); } return; }
  if (mod && k === 'a') { e.preventDefault(); ed.selectAll(); syncSelBar(); return; }
  if (mod && k === 'd') { e.preventDefault(); ed.deselect(); syncSelBar(); return; }
  if (mod || e.altKey) return;
  if (k === 'delete' || k === 'backspace') { if (ed.del()) e.preventDefault(); return; }
  if (k === 'enter') { ed.commitFloat(); syncSelBar(); return; }
  if (k === 'escape') { if (S.float) { undoFn(); } else ed.deselect(); syncSelBar(); return; }
  const map = { b: 'pencil', e: 'eraser', l: 'line', g: 'fill', r: 'replace', i: 'picker', v: 'move', m: 'select', q: 'lasso', w: 'wand', h: 'hand' };
  if (map[k]) setTool(map[k]);
  else if (k === 'u') setTool(e.shiftKey ? 'rectf' : 'rect'); else if (k === 'o') setTool(e.shiftKey ? 'ellf' : 'ell');
  else if (k === 'x') setLayer(S.layer === 'col' ? 'ins' : 'col');
  else if (k === '[') { S.brush = Math.max(1, S.brush - 1); $('bsz').textContent = S.brush; } else if (k === ']') { S.brush = Math.min(4, S.brush + 1); $('bsz').textContent = S.brush; }
  else if (k === ',') goFrame(S.fi - 1); else if (k === '.') goFrame(S.fi + 1);
  else if (k === 'f') ed.fit();
  else if (e.key === '?') $('helpdlg').showModal();
  else if (/^[1-9]$/.test(k) && +k <= S.proj.palette.length) { S.color = +k; drawPal(); }
});

// ---------- цикл ----------
let lastT = performance.now(), playAcc = 0;
function frame(t) {
  const dt = (t - lastT) / 1000; lastT = t;
  if ($('spin').checked && !pd) {
    if (S.R.cam === 'pixel') { playAcc += dt; if (playAcc > 0.35) { playAcc = 0; S.R.rot = (Math.round(S.R.rot / 45) * 45 + 45) % 360; syncShow(); dirtyPv = true; } }
    else { S.R.rot = (S.R.rot + dt * 60) % 360; $('rot').value = S.R.rot | 0; $('rotv').textContent = (S.R.rot | 0) + '°'; dirtyPv = true; }
  }
  if (S.playing) { S.pt = (S.pt || 0) + dt; if (S.pt > 1 / S.proj.fps) { S.pt = 0; S.pf = (S.pf + 1) % S.proj.frames.length; dirtyPv = true; } }
  if (vol === null || volVer !== ver) { vol = M.buildVolume(S.proj, S.fi); volVer = ver; volCache.set(S.fi + ':' + ver, vol); dirtyEd = true; status(); if (!$('slice').closest('.hide')) drawSlice(); }
  if (dirtyPanels) { renderParts(); renderFrames(); drawPal(); dirtyPanels = false; }
  if (dirtyEd) { ed.draw(); dirtyEd = false; }
  if (inflight && performance.now() - inflightAt > 4000) inflight = false;
  if (dirtyPv && !inflight) { dirtyPv = false; requestPreview(); }
  requestAnimationFrame(frame);
}
const ro = new ResizeObserver(() => { ed.resize(); dirtyEd = true; pvbg.width = 0; drawPreviewImage(); });
ro.observe($('sheet')); ro.observe($('pvwrap'));

// ---------- запуск ----------
(async () => {
  ed.resize(); drawPal(); syncShow(); syncSelBar(); setTool('pencil'); setLayer('col');
  const last = ls.get('trivid-last'); let rec = last ? await idb.get(last) : null;
  if (!rec) { const list = await idb.list(); if (list && list.length) rec = await idb.get(list[0].id); }
  if (rec) await openRecord(rec);
  else {
    const loc = ls.get('trivid-v2');
    if (loc) { try { const { project, view } = IO.parseProject(JSON.parse(loc)); loadProject(project, view, 'Проект', null); } catch (e) { loadProject(M.example('chair'), null, 'Стул', null); } }
    else loadProject(M.example('chair'), null, 'Стул', null);
  }
  requestAnimationFrame(frame);
})();

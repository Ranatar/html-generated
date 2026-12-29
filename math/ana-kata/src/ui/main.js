// Ἀνὰ καὶ κατά: шапка, режимы, адрес, темы, «ступенью ниже», экспорт.
import { toast, h } from './dom.js';
import { encodeState, decodeState } from './state.js';
import { createAbout } from './modes/about.js';
import { createNets } from './modes/nets.js';
import { createOutside } from './modes/outside.js';
import { createInside } from './modes/inside.js';
import { createSlice } from './modes/slice.js';
import { createTricks } from './modes/tricks.js';
import { createEye } from './modes/eye.js';

const shared = { lower: false };
const ctx = { shared, onState: () => scheduleHash(), go: (id, st) => go(id, st), toast };
const MODES = [createAbout, createNets, createOutside, createInside, createSlice, createTricks, createEye].map((f) => f(ctx));
const byId = Object.fromEntries(MODES.map((m) => [m.id, m]));
let current = null;

const tabs = document.getElementById('tabs');
for (const m of MODES) tabs.append(h('button', { role: 'tab', 'data-mode': m.id, 'aria-selected': 'false', title: m.hint || '', onclick: () => go(m.id) }, m.title));
const host = document.getElementById('modes');
for (const m of MODES) { m.el.hidden = true; host.append(m.el); }
const lowerBtn = document.getElementById('lowerBtn');

function go(id, st) {
  const m = byId[id] || byId.about;
  if (current && current !== m) { current.deactivate && current.deactivate(); current.el.hidden = true; }
  current = m;
  m.el.hidden = false;
  for (const b of tabs.children) b.setAttribute('aria-selected', String(b.dataset.mode === m.id));
  if (st && m.setState) m.setState(st);
  if (st && 'lo' in st) setLower(st.lo === 1 || st.lo === '1', true);
  m.setLower && m.setLower(shared.lower);
  m.activate && m.activate();
  lowerBtn.disabled = !m.setLower;
  scheduleHash();
}
function setLower(on, silent) {
  shared.lower = !!on;
  lowerBtn.checked = shared.lower;
  if (!silent && current && current.setLower) current.setLower(shared.lower);
  document.body.classList.toggle('lower', shared.lower);
  scheduleHash();
}
lowerBtn.addEventListener('change', () => setLower(lowerBtn.checked));

let hashTimer = 0, writing = false;
function stateOf(m) { const st = m.getState ? m.getState() : {}; if (shared.lower && m.setLower) st.lo = 1; return st; }
// не чаще раза в 300 мс; таймер не сбрасывается, иначе частые сообщения (каждый кадр «Изнутри») его не пускают
function scheduleHash() {
  if (hashTimer) return;
  hashTimer = setTimeout(() => {
    hashTimer = 0;
    if (!current) return;
    const hs = encodeState(current.id, stateOf(current));
    if (location.hash !== hs) { writing = true; history.replaceState(null, '', hs); writing = false; }
  }, 300);
}
window.addEventListener('hashchange', () => { if (writing) return; const d = decodeState(location.hash); go(d.mode || 'about', d.st); });

function setTheme(t) {
  document.body.classList.toggle('theme-night', t === 'night');
  document.body.classList.toggle('theme-draft', t === 'draft');
  try { localStorage.setItem('ak-theme', t); } catch (e) { /* хранилище недоступно — не беда */ }
  document.getElementById('themeBtn').textContent = t === 'night' ? '☾' : '☀';
  for (const m of MODES) m.redraw && m.redraw();
}
document.getElementById('themeBtn').addEventListener('click', () => setTheme(document.body.classList.contains('theme-night') ? 'draft' : 'night'));
document.getElementById('linkBtn').addEventListener('click', async () => {
  const url = location.href.split('#')[0] + encodeState(current.id, stateOf(current));
  try { await navigator.clipboard.writeText(url); toast('Ссылка на опыт скопирована'); } catch (e) { prompt('Ссылка на опыт:', url); }
});
function download(name, blob) {
  const a = document.createElement('a');
  a.download = name; a.href = URL.createObjectURL(blob); a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
document.getElementById('pngBtn').addEventListener('click', () => {
  const c = current && current.exportCanvas && current.exportCanvas();
  if (!c) { toast('В этом режиме нечего снимать'); return; }
  c.toBlob((b) => download('ana-kata-' + current.id + '.png', b), 'image/png');
});
function svgText() {
  // вектор там, где он честный; плоские двойники и растровые сцены — картинкой внутри SVG
  let svg = current && (!shared.lower || current.svgInLower) && current.exportSvg && current.exportSvg();
  if (!svg) {
    const c = current && current.exportCanvas && current.exportCanvas();
    if (!c) return null;
    svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${c.width}" height="${c.height}"><image width="${c.width}" height="${c.height}" xlink:href="${c.toDataURL('image/png')}"/></svg>`;
  }
  return svg;
}
document.getElementById('svgBtn').addEventListener('click', () => {
  const svg = svgText();
  if (!svg) { toast('В этом режиме нечего снимать'); return; }  download('ana-kata-' + current.id + '.svg', new Blob([svg], { type: 'image/svg+xml' }));
});
document.getElementById('stlBtn').addEventListener('click', () => {
  const stl = current && current.exportStl && current.exportStl();
  if (!stl) { toast('STL есть в «Развёртке» и в «Сечении»'); return; }
  download('ana-kata-' + current.id + '.stl', new Blob([stl], { type: 'model/stl' }));
});
const help = document.getElementById('help');
document.getElementById('helpBtn').addEventListener('click', () => (help.hidden = false));
help.addEventListener('click', (e) => { if (e.target === help || e.target.hasAttribute('data-close')) help.hidden = true; });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') help.hidden = true; });
window.addEventListener('resize', () => current && current.redraw && current.redraw());

let theme = 'night';
try { theme = localStorage.getItem('ak-theme') || 'night'; } catch (e) { /* нет хранилища */ }
setTheme(theme);
const d0 = decodeState(location.hash);
go(d0.mode || 'about', d0.st);
// для проверок из оснастки
window.anaKata = { go, modes: byId, shared, svgText, get current() { return current; } };

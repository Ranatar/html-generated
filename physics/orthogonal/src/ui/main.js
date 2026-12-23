// Mundus Orthogonalis: шапка, режимы, адрес, темы, экспорт.
import { h, toast } from './dom.js';
import { encodeState, decodeState } from './state.js';
import { createAbout } from './modes/about.js';
import { createSign } from './modes/sign.js';
import { createLines } from './modes/lines.js';
import { createPath } from './modes/path.js';
import { createLight } from './modes/light.js';
import { createWave } from './modes/wave.js';
import { createSky } from './modes/sky.js';
import { createCollide } from './modes/collide.js';
import { createRiddles } from './modes/riddles.js';
import { createGravity } from './modes/gravity.js';
import { createHeat } from './modes/heat.js';
import { createCosmos } from './modes/cosmos.js';
import { createMatter } from './modes/matter.js';
import { createPolar } from './modes/polar.js';
import { createArrows } from './modes/arrows.js';
import { createParticles } from './modes/particles.js';
import { createLife } from './modes/life.js';
import { SvgContext } from '../render/svgctx.js';

const ctx = { onState: () => scheduleHash(), go: (id, st) => go(id, st) };
const MODES = [createAbout, createSign, createLines, createPath, createLight, createWave, createSky, createCollide, createGravity, createHeat, createCosmos, createMatter, createPolar, createParticles, createArrows, createLife, createRiddles].map((f) => f(ctx));
const byId = Object.fromEntries(MODES.map((m) => [m.id, m]));
let current = null;

const tabs = document.getElementById('tabs');
for (const m of MODES) tabs.append(h('button', { role: 'tab', 'data-mode': m.id, 'aria-selected': 'false', title: m.hint || '', onclick: () => go(m.id) }, m.title));
const host = document.getElementById('modes');
for (const m of MODES) { m.el.hidden = true; host.append(m.el); }

function go(id, st) {
  const m = byId[id] || byId.about;
  if (current && current !== m) { current.deactivate && current.deactivate(); current.el.hidden = true; }
  current = m;
  m.el.hidden = false;
  for (const b of tabs.children) b.setAttribute('aria-selected', String(b.dataset.mode === m.id));
  if (st && m.setState) m.setState(st);
  m.activate && m.activate();
  scheduleHash();
}

let hashTimer = 0, writing = false;
function scheduleHash() {
  clearTimeout(hashTimer);
  hashTimer = setTimeout(() => {
    if (!current) return;
    const hs = encodeState(current.id, current.getState ? current.getState() : {});
    if (location.hash !== hs) { writing = true; history.replaceState(null, '', hs); writing = false; }
  }, 250);
}
window.addEventListener('hashchange', () => { if (writing) return; const d = decodeState(location.hash); go(d.mode || 'about', d.st); });

// Тема: ночь / чертёж.
function setTheme(t) {
  document.body.classList.toggle('theme-night', t === 'night');
  document.body.classList.toggle('theme-draft', t === 'draft');
  try { localStorage.setItem('mo-theme', t); } catch (e) { /* хранилище недоступно — не беда */ }
  document.getElementById('themeBtn').textContent = t === 'night' ? '☾' : '☀';
  for (const m of MODES) m.redraw && m.redraw();
}
document.getElementById('themeBtn').addEventListener('click', () => setTheme(document.body.classList.contains('theme-night') ? 'draft' : 'night'));
document.getElementById('linkBtn').addEventListener('click', async () => {
  const url = location.href.split('#')[0] + encodeState(current.id, current.getState ? current.getState() : {});
  try { await navigator.clipboard.writeText(url); toast('Ссылка на опыт скопирована'); } catch (e) { prompt('Ссылка на опыт:', url); }
});
document.getElementById('svgBtn').addEventListener('click', () => {
  let svg = current && current.exportSvg && current.exportSvg(SvgContext);
  if (!svg && current && current.exportCanvas) {
    // растровая сцена (бассейн) — картинкой внутри SVG
    const c = current.exportCanvas(), s = new SvgContext(c.width, c.height);
    s.drawImage(c, 0, 0, c.width, c.height); svg = s.toString();
  }
  if (!svg) { toast('В этом режиме векторного снимка нет'); return; }
  const a = document.createElement('a');
  a.download = 'mundus-orthogonalis-' + current.id + '.svg';
  a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});
document.getElementById('pngBtn').addEventListener('click', () => {
  const c = current && current.exportCanvas && current.exportCanvas();
  if (!c) { toast('В этом режиме нечего снимать'); return; }
  const a = document.createElement('a');
  a.download = 'mundus-orthogonalis-' + current.id + '.png';
  a.href = c.toDataURL('image/png');
  a.click();
});
const help = document.getElementById('help');
document.getElementById('helpBtn').addEventListener('click', () => (help.hidden = false));
help.addEventListener('click', (e) => { if (e.target === help || e.target.hasAttribute('data-close')) help.hidden = true; });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') help.hidden = true; });
window.addEventListener('resize', () => current && current.redraw && current.redraw());

let theme = 'night';
try { theme = localStorage.getItem('mo-theme') || 'night'; } catch (e) { /* нет хранилища */ }
setTheme(theme);
const d0 = decodeState(location.hash);
go(d0.mode || 'about', d0.st);

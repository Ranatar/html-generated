// Формулы через KaTeX. Строка с $…$ разбирается на текст и формулы; блок формул — div.formula со строками в выключном виде.
// KaTeX встроен в сборку вместе со шрифтами (woff2 в data:URI), поэтому формулы рисуются и без сети.
import katex from 'katex/dist/katex.min.js';

const cache = new Map();
function render(src, display) {
  const key = (display ? 'D' : 'I') + src;
  let html = cache.get(key);
  if (html === undefined) {
    html = katex.renderToString(src, { displayMode: display, throwOnError: false, strict: 'ignore', output: 'html' });
    if (cache.size > 4000) cache.clear();
    cache.set(key, html);
  }
  return html;
}
export function tex(src) { const s = document.createElement('span'); s.className = 'tex'; s.innerHTML = render(src, false); return s; }
// Блок: каждая строка — отдельная выключная формула, выровненная по левому краю.
export function fx(...lines) {
  const d = document.createElement('div'); d.className = 'formula tex-block';
  d.innerHTML = lines.map((l) => render(l, true)).join('');
  return d;
}
// Текст с формулами в $…$ (знак доллара в самом тексте не встречается).
export function md(text) {
  const parts = String(text).split('$');
  if (parts.length < 3) return document.createTextNode(String(text));
  const f = document.createDocumentFragment();
  parts.forEach((p, i) => { if (!p) return; if (i % 2) f.append(tex(p)); else f.append(document.createTextNode(p)); });
  return f;
}
export const hasTex = (s) => typeof s === 'string' && s.indexOf('$') >= 0 && s.indexOf('$') !== s.lastIndexOf('$');
// Число для формулы: запятая как в тексте страницы ({,} — без лишнего пробела), минус — знаком.
export function tn(x, d = 3) {
  if (x === Infinity) return '\\infty';
  if (x === -Infinity) return '-\\infty';
  const a = Math.abs(x); if (a < 1e-9) return '0';
  let s = x.toFixed(d); if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  return s.replace('.', '{,}');
}

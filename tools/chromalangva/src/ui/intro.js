// Вкладка «О языке»: введение (src/data/intro.js) — то же, что открывает спецификацию.
import { processText } from '../core/index.js';
import { sheetCanvas } from './modes.js';
import { INTRO, SPEC_URL } from '../data/intro.js';
import { SPEC_ANCHORS } from '../data/spec-anchors.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
// **полужирный** и `код` — без HTML из данных
export function rich(text) {
  const p = document.createDocumentFragment();
  for (const part of text.split(/(\*\*[^*]+\*\*|`[^`]+`)/)) {
    if (!part) continue;
    if (part.startsWith('**')) p.append(el('b', null, part.slice(2, -2)));
    else if (part.startsWith('`')) p.append(el('code', null, part.slice(1, -1)));
    else p.append(specRefs(part));
  }
  return p;
}
// Ссылка на параграф спецификации: «§3.17» → якорь на GitHub
export function specLink(ref) {
  const n = ref.replace(/^§/, '').trim();
  const a = el('a', 'speclink', ref.trim());
  a.href = SPEC_URL + (SPEC_ANCHORS[n] ? '#' + SPEC_ANCHORS[n] : '');
  a.target = '_blank'; a.rel = 'noopener';
  a.title = 'Открыть параграф спецификации';
  return a;
}
export function specRefs(text) {
  const f = document.createDocumentFragment();
  text.split(/(§\d+(?:\.\d+)*)/).forEach((x) => { if (/^§\d/.test(x)) f.append(specLink(x)); else if (x) f.append(document.createTextNode(x)); });
  return f;
}

export function renderIntro(host, ctx) {
  host.innerHTML = '';
  const box = el('div', 'doc-page intro');
  const head = el('div', 'intro-head');
  head.append(el('h2', null, 'Хромалангва'));
  head.append(el('p', 'dim', 'Язык цветовых полей на плоскости. Введение — то же, что открывает спецификацию.'));
  const bb = el('div', 'btnrow');
  const go = el('button', 'primary', 'Открыть холст'); go.onclick = () => ctx.setMode('canvas');
  const gr = el('button', null, 'Грамматика'); gr.onclick = () => ctx.setMode('grammar');
  const sp = el('a', 'btnlink', 'Спецификация ↗'); sp.href = SPEC_URL + (SPEC_ANCHORS['Введение'] ? '#' + SPEC_ANCHORS['Введение'] : ''); sp.target = '_blank'; sp.rel = 'noopener';
  bb.append(go, gr, sp); head.append(bb);
  box.append(head);
  for (const s of INTRO) {
    const h = el('h3', null, s.title); h.id = 'i-' + s.id; box.append(h);
    for (const p of s.paras || []) { const e = el('p'); e.append(rich(p)); box.append(e); }
    if (s.list) { const ul = el('ul'); for (const x of s.list) { const li = el('li'); li.append(rich(x)); ul.append(li); } box.append(ul); }
    if (s.example) {
      const wrap = el('div', 'intro-ex');
      const c = sheetCanvas(s.example.text, 460, 340, { maxK: 1.2, autoH: true, maxH: 460 });
      c.title = 'Открыть на холсте'; c.style.cursor = 'pointer'; c.onclick = () => ctx.toCanvas(s.example.text, true);
      wrap.append(c);
      const t = el('table', 'gsum');
      t.innerHTML = '<tr><th>Что видно</th><th>Что значит</th></tr>';
      for (const [a, b] of s.example.parts) { const r = el('tr'); r.append(el('td', null, a), el('td', null, b)); t.append(r); }
      const side = el('div'); side.append(el('p', 'mono small', s.example.text), t);
      wrap.append(side); box.append(wrap);
    }
    if (s.cases) {
      for (const cs of s.cases) {
        box.append(el('p', 'case-q', cs.ru));
        const g = el('div', 'samples');
        for (const [text, note] of cs.variants) {
          const c = el('div', 'scard');
          c.append(el('b', null, note));
          const cv = sheetCanvas(text, 300, 150, { maxK: 0.6 });
          cv.style.cursor = 'pointer'; cv.title = 'Открыть на холсте'; cv.onclick = () => ctx.toCanvas(text, true);
          c.append(cv, el('p', 'mono small', text));
          const P = processText(text); if (P.interlinear) c.append(el('p', 'tr small', P.interlinear));
          g.append(c);
        }
        box.append(g);
      }
    }
  }
  host.append(box);
}

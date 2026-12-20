// Element.append и replaceChildren превращают null в текст «null»; здесь пустые места в разметке — обычное дело,
// поэтому они молча пропускают null, undefined и false.
for (const proto of [Element.prototype, DocumentFragment.prototype]) {
  for (const name of ['append', 'prepend', 'replaceChildren']) {
    const native = proto[name];
    if (!native) continue;
    proto[name] = function (...kids) { return native.apply(this, kids.filter((k) => k !== null && k !== undefined && k !== false)); };
  }
}

import { md, hasTex } from './tex.js';

// Мелкие помощники для разметки. Строка-потомок с формулами в $…$ рисуется через KaTeX.
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : hasTex(c) ? md(c) : document.createTextNode(String(c)));
  }
  return el;
}
export const clearEl = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };

// Числа по-русски: запятая, ∞, знак минуса.
export function fmt(x, d = 3) {
  if (x === Infinity) return '∞';
  if (x === -Infinity) return '−∞';
  if (Number.isNaN(x)) return '—';
  const a = Math.abs(x);
  if (a < 1e-9) return '0';
  let s;
  if (a !== 0 && (a >= 1e5 || a < 1e-3)) s = x.toExponential(2).replace('e', '·10^').replace('+', '');
  else { s = x.toFixed(d); if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, ''); }
  if (s === '-0') s = '0';
  return s.replace('.', ',').replace(/^-/, '−');
}
export const deg = (rad, d = 1) => fmt(rad * 180 / Math.PI, d) + '°';

// Ползунок с подписью и значением.
export function slider({ label, min, max, step, value, show, onInput, hint }) {
  const val = h('b', null, show(value));
  const inp = h('input', { type: 'range', min, max, step, value });
  inp.addEventListener('input', () => { const v = parseFloat(inp.value); val.textContent = show(v); onInput(v); });
  const el = h('div', { class: 'ctl' }, h('label', null, h('span', null, label), val), inp, hint ? h('div', { class: 'hint' }, hint) : null);
  el.set = (v) => { inp.value = v; val.textContent = show(v); };
  return el;
}
export function seg(options, value, onPick) {
  const el = h('div', { class: 'seg' });
  const btns = options.map(([v, label]) => {
    const b = h('button', { 'aria-pressed': String(v === value), onclick: () => { el.set(v); onPick(v); } }, label);
    b.dataset.v = v; return b;
  });
  el.append(...btns);
  el.set = (v) => btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
  return el;
}
export function check(label, value, onToggle) {
  const inp = h('input', { type: 'checkbox' });
  inp.checked = !!value;
  inp.addEventListener('change', () => onToggle(inp.checked));
  const el = h('label', { class: 'check' }, inp, label);
  el.set = (v) => { inp.checked = !!v; };
  return el;
}
export function facts(rows) {
  const dl = h('dl', { class: 'facts' });
  for (const row of rows) { if (!row) continue; const [k, v, cls] = row; dl.append(h('dt', null, k), h('dd', { class: cls || null }, v)); }
  return dl;
}

// Циферблат скорости: стрелка — мировая линия, вертикаль — наша ось времени.
export function dial(angle, kind, size = 22) {
  const c = h('canvas', { class: 'dial', width: size * 2, height: size * 2, style: { width: size + 'px', height: size + 'px' } });
  const g = c.getContext('2d');
  const st = getComputedStyle(document.body);
  const r = size - 3;
  g.translate(size, size);
  g.strokeStyle = st.getPropertyValue('--line'); g.lineWidth = 2;
  g.beginPath(); g.arc(0, 0, r, 0, 2 * Math.PI); g.stroke();
  g.strokeStyle = st.getPropertyValue('--dim'); g.beginPath(); g.moveTo(0, r); g.lineTo(0, -r); g.stroke();
  g.strokeStyle = kind === 'reversed' ? st.getPropertyValue('--warn') : st.getPropertyValue('--ortho');
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(r * Math.sin(angle), -r * Math.cos(angle)); g.stroke();
  return c;
}

export function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.tm); toast.tm = setTimeout(() => (t.hidden = true), 1800);
}

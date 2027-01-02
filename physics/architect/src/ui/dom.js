// Мелочи для разметки и чисел. Текст всегда вставляется как текст, не как HTML.
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k in el && k !== 'list' && k !== 'form' && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter(x => x !== null && x !== undefined && x !== false));
  return el;
}
export const $ = (s, root = document) => root.querySelector(s);
/** Заменить текст, только если он изменился: иначе сбивается выделение и чтение с экрана. */
export const text = (el, s) => {
  if (el.textContent !== s) el.textContent = s;
};
export const show = (el, on) => {
  if (el.hidden === on) el.hidden = !on;
};

export function num(x, digits = 4) {
  if (x === null || x === undefined || Number.isNaN(x)) return '—';
  if (!Number.isFinite(x)) return '∞';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a < 1e-4 || a >= 1e7) {
    const [m, p] = x.toExponential(2).split('e');
    return (
      m.replace('.', ',').replace('-', '−') +
      '·10' +
      [...String(Number(p))].map(c => SUP['-0123456789'.indexOf(c)]).join('')
    );
  }
  return String(Number(x.toPrecision(digits)))
    .replace('.', ',')
    .replace('-', '−');
}
/** Круглые деления шкалы между a и b: шаг 1, 2 или 5 на степень десяти; подписи с нужным числом знаков. */
export function ticks(a, b, want = 4) {
  const p = 10 ** Math.floor(Math.log10((b - a) / want)),
    m = (b - a) / want / p,
    st = (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p,
    out = [];
  for (let i = Math.ceil(a / st - 1e-9); i * st <= b + st * 1e-9; i++) out.push(i * st || 0);
  const digits = Math.min(12, Math.max(3, 1 + Math.ceil(Math.log10(Math.max(Math.abs(a), Math.abs(b)) / st))));
  return out.map(v => [v, num(v, digits)]);
}
const SUP = '⁻⁰¹²³⁴⁵⁶⁷⁸⁹';
export const fixed = (x, d) => x.toFixed(d).replace('.', ',').replace('-', '−');
/** Число из поля: запятая или точка, обычный или типографский минус. */
export function parseNum(s) {
  const t = String(s)
    .trim()
    .replace(/\s/g, '')
    .replace(/−/g, '-')
    .replace(',', '.')
    .replace(/·10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/, (_, p) => 'e' + [...p].map(c => '-0123456789'[SUP.indexOf(c)]).join(''));
  return t === '' ? NaN : Number(t);
}
export const plural = (n, one, few, many) => {
  const a = n % 10,
    b = n % 100;
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
};
export const BRANCH_COLORS = ['#e0ad4f', '#66b7dd', '#e57a62', '#9fca72', '#b995e6', '#e9a3c0', '#6fd0b4', '#c9c3ad'];

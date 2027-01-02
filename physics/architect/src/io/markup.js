// Маленький разборщик разметки за один проход: дерево из тегов и текста. Каждый знак просматривается ограниченное число
// раз, поэтому враждебный файл не подвесит расчёт. Незакрытые теги закрываются вместе с родителем.
const VOID = new Set([
    'area',
    'base',
    'br',
    'col',
    'embed',
    'hr',
    'img',
    'input',
    'link',
    'meta',
    'source',
    'track',
    'wbr',
  ]),
  RAW = new Set(['script', 'style', 'textarea', 'title']);
const NAMED = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  laquo: '«',
  raquo: '»',
  mdash: '—',
  ndash: '–',
  hellip: '…',
  times: '×',
};
export const decode = s =>
  s.replace(/&(#x[0-9a-f]{1,8}|#\d{1,8}|[a-z]{1,12});/gi, (m, k) => {
    if (k[0] !== '#') return NAMED[k.toLowerCase()] ?? m;
    const n = /^#x/i.test(k) ? parseInt(k.slice(2), 16) : Number(k.slice(1));
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
  });
const SPACE = /\s/,
  NAME = /[a-zA-Z0-9-]/,
  MAX_DEPTH = 400;

/** Открывающий тег с места i: {tag, attrs, closed, end} либо null, если это не тег. stop — где искать дальше. */
function tagAt(s, i) {
  const n = s.length;
  let k = i + 1;
  while (k < n && NAME.test(s[k])) k++;
  const tag = s.slice(i + 1, k).toLowerCase(),
    attrs = {};
  if (!/^[a-z]/.test(tag)) return { stop: i + 1 };
  for (;;) {
    while (k < n && SPACE.test(s[k])) k++;
    if (k >= n || s[k] === '<') return { stop: k };
    if (s[k] === '>') return { tag, attrs, closed: false, end: k + 1 };
    if (s[k] === '/') {
      k++;
      if (s[k] === '>') return { tag, attrs, closed: true, end: k + 1 };
      continue;
    }
    const a = k;
    while (k < n && !SPACE.test(s[k]) && !'=>/<'.includes(s[k])) k++;
    if (k === a) k++;
    const name = s.slice(a, k).toLowerCase();
    let value = '';
    let j = k;
    while (j < n && SPACE.test(s[j])) j++;
    if (s[j] === '=') {
      j++;
      while (j < n && SPACE.test(s[j])) j++;
      const q = s[j];
      if (q === '"' || q === "'") {
        const e = s.indexOf(q, j + 1);
        if (e < 0) return { stop: n };
        value = s.slice(j + 1, e);
        k = e + 1;
      } else {
        const b = j;
        while (j < n && !SPACE.test(s[j]) && s[j] !== '>' && s[j] !== '<') j++;
        value = s.slice(b, j);
        k = j;
      }
    } else k = j;
    if (name && name !== '__proto__') attrs[name] = decode(value);
  }
}
/** @throws если вложенность глубже разумной */
export function parse(html) {
  const root = { tag: '#root', attrs: {}, kids: [] },
    stack = [root],
    low = html.toLowerCase(),
    text = s => {
      if (s) stack[stack.length - 1].kids.push(decode(s));
    };
  let at = 0,
    from = 0;
  const open = new Map(); // сколько раз тег открыт: закрывающий без пары не перебирает стопку
  while ((at = html.indexOf('<', at)) >= 0) {
    const c = html[at + 1];
    if (c === '!') {
      const end = html.startsWith('<!--', at) ? html.indexOf('-->', at + 4) + 2 : html.indexOf('>', at);
      if (end < at) break;
      text(html.slice(from, at));
      at = from = end + 1;
      continue;
    }
    if (c === '/') {
      let k = at + 2;
      while (k < html.length && NAME.test(html[k])) k++;
      const tag = low.slice(at + 2, k);
      while (k < html.length && SPACE.test(html[k])) k++;
      if (!tag || html[k] !== '>') {
        at = k;
        continue;
      }
      text(html.slice(from, at));
      at = from = k + 1;
      if (open.get(tag))
        while (stack.length > 1) {
          const x = stack.pop().tag;
          open.set(x, open.get(x) - 1);
          if (x === tag) break;
        }
      continue;
    }
    const t = tagAt(html, at);
    if (t.end === undefined) {
      at = Math.max(t.stop, at + 1);
      continue;
    }
    text(html.slice(from, at));
    at = from = t.end;
    const node = { tag: t.tag, attrs: t.attrs, kids: [] };
    stack[stack.length - 1].kids.push(node);
    if (RAW.has(t.tag)) {
      const e = low.indexOf(`</${t.tag}`, at),
        end = e < 0 ? html.length : html.indexOf('>', e);
      node.kids.push(html.slice(at, e < 0 ? html.length : e));
      at = from = end < 0 || e < 0 ? html.length : end + 1;
    } else if (!VOID.has(t.tag) && !t.closed) {
      if (stack.length > MAX_DEPTH) throw new Error('глубина');
      stack.push(node);
      open.set(t.tag, (open.get(t.tag) ?? 0) + 1);
    }
  }
  text(html.slice(from));
  return root;
}

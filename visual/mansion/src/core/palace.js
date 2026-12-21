// Дворец памяти: список посетителя раскладывается по местам дома в твёрдом порядке обхода, потом вспоминается на обратном пути.
export const MAX_ITEMS = 40;
export const EMBLEMS = [['amphora', 'амфора'], ['bell', 'колокол'], ['crown', 'корона'], ['key', 'ключ'], ['hourglass', 'песочные часы'], ['egg', 'яйцо'], ['star', 'звезда'], ['anchor', 'якорь'], ['chalice', 'кубок'], ['ladder', 'лесенка'], ['shell', 'раковина'], ['torch', 'факел']];
export const parseList = text => text.split(/\n|;/).map(s => s.replace(/^\s*(\d+[.)]|[-–—•*])\s*/, '').trim()).filter(Boolean).slice(0, MAX_ITEMS);
/** Сравнение ответа: регистр, ё, знаки препинания и мелкие опечатки не считаются ошибкой. */
export const normal = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export function distance(a, b) { const p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let d = p[0]; p[0] = i; for (let j = 1; j <= b.length; j++) { const t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = t; } } return p[b.length]; }
export function matches(answer, text) { const a = normal(answer), b = normal(text); if (a.length > 0 && distance(a, b) <= Math.floor(b.length / 5)) return true;
  // длинный пункт узнают по опорному слову: «архив» — это «позвонить в архив и узнать часы работы»
  const words = b.split(' '), key = w => w.length >= 5; return words.length >= 3 && a.split(' ').some(w => key(w) && words.some(v => key(v) && distance(w, v) <= Math.floor(v.length / 5)));
}

export class Palace {
  constructor(loci) { this.loci = loci; this.items = []; this.phase = 'empty'; this.index = 0; this.order = 1; }
  get capacity() { return this.loci.length; }
  /** Раскладка: по одному образу на место, в порядке обхода. Лишнее возвращается, а не теряется молча. */
  place(texts) {
    const used = texts.slice(0, this.capacity); let prev = -1;
    this.items = used.map((text, i) => { let h = 7; for (const c of text) h = (h * 31 + c.codePointAt(0)) >>> 0; let e = h % EMBLEMS.length; if (e === prev) e = (e + 1) % EMBLEMS.length; prev = e; return { text, locus: this.loci[i], emblem: EMBLEMS[e], hue: (h >>> 5) % 360, state: 'hidden', seen: false }; });
    this.phase = used.length ? 'placed' : 'empty'; this.index = 0; this.order = 1; return texts.slice(this.capacity);
  }
  /** Проверка: order = −1 — обратный обход, с последнего места к первому. */
  recall(order = -1) { for (const i of this.items) i.state = 'hidden'; this.phase = 'recall'; this.order = order; this.index = order > 0 ? 0 : this.items.length - 1; }
  get current() { return this.items[this.index] || null; }
  step(d = 1) { const n = this.index + d * (this.phase === 'recall' ? this.order : 1); if (n < 0 || n >= this.items.length) return false; this.index = n; return true; }
  answer(text) { const c = this.current; if (!c || c.state !== 'hidden') return null; c.state = matches(text, c.text) ? 'right' : 'wrong'; return c.state === 'right'; }
  reveal() { const c = this.current; if (c && c.state === 'hidden') c.state = 'shown'; }
  get finished() { return this.phase === 'recall' && this.items.every(i => i.state !== 'hidden'); }
  get score() { return this.items.filter(i => i.state === 'right').length; }
  visible(i) { return this.phase === 'placed' || this.items[i].state !== 'hidden'; }
  save() { return JSON.stringify({ v: 1, items: this.items.map(i => i.text) }); }
  static texts(json) { try { const d = JSON.parse(json); return d && d.v === 1 && Array.isArray(d.items) ? d.items.filter(x => typeof x === 'string').slice(0, MAX_ITEMS) : []; } catch { return []; } }
}

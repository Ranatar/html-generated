// Дворец памяти — ремесло хранителя: список посетителя раскладывается вещами по местам дома в порядке обхода,
// потом вспоминается — назад, вперёд, вразбивку или от бронзовой ладони у каждого пятого места.
// Дворцов может быть несколько (Book); в доме разложен один, активный. Повторение — по дням посещений.
export const MAX_ITEMS = 72,
  MAX_PALACES = 12;
/** Ступени повторения в днях посещений. */
export const STAGES = [1, 3, 7, 21, 60];
export const parseList = text =>
  text
    .split(/\n|;/)
    .map(s => s.replace(/^\s*(\d+[.)]|[-–—•*])\s*/, '').trim())
    .filter(Boolean)
    .slice(0, MAX_ITEMS);
/** Сравнение ответа: регистр, ё, знаки препинания и мелкие опечатки не считаются ошибкой. */
export const normal = s =>
  s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
export function distance(a, b) {
  const p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let d = p[0];
    p[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = p[j];
      p[j] = Math.min(p[j] + 1, p[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1));
      d = t;
    }
  }
  return p[b.length];
}
export function matches(answer, text) {
  const a = normal(answer),
    b = normal(text);
  if (a.length > 0 && distance(a, b) <= Math.floor(b.length / 5)) return true;
  // длинный пункт узнают по опорному слову: «архив» — это «позвонить в архив и узнать часы работы»
  const words = b.split(' '),
    key = w => w.length >= 5;
  return (
    words.length >= 3 &&
    a.split(' ').some(w => key(w) && words.some(v => key(v) && distance(w, v) <= Math.floor(v.length / 5)))
  );
}

// ── вещи на местах: что может лежать на какой поверхности
export const TOKENS = {
  book: 'раскрытая книга',
  envelope: 'конверт с сургучом',
  cup: 'чашка на блюдце',
  candle: 'свеча в подсвечнике',
  watch: 'карманные часы',
  glasses: 'очки',
  inkwell: 'чернильница с пером',
  books: 'стопка книг',
  jar: 'банка варенья',
  casket: 'шкатулка',
  figurine: 'фарфоровая фигурка',
  hourglass: 'песочные часы',
  letters: 'пачка писем',
  keys: 'связка ключей',
  clock: 'маленькие часы',
  shell: 'раковина',
  hat: 'шляпа',
  shawl: 'шаль',
  bag: 'саквояж',
  basket: 'корзина яблок',
  umbrella: 'зонт',
  globe: 'маленький глобус',
  hookkey: 'ключ на крючке',
  drawerLetters: 'пачка писем в выдвинутом ящике',
  drawerKeys: 'связка ключей в выдвинутом ящике',
  drawerCase: 'футляр в выдвинутом ящике',
  case: 'футляр',
  cuckoo: 'маленькие часы с кукушкой',
  fork: 'камертон',
  wallGloves: 'перчатки на крючке',
  postcard: 'открытка',
  scarf: 'шарф',
  gloves: 'перчатки',
  boat: 'бумажный кораблик',
  coin: 'медная монета',
  wreath: 'венок',
  score: 'ноты',
  lantern: 'фонарь со свечой',
  wateringCan: 'медная лейка',
  flowerpot: 'горшок с гиацинтом',
  bottle: 'бутылка с запиской',
};
export const SURFACES = {
  table: ['book', 'envelope', 'cup', 'candle', 'watch', 'glasses', 'inkwell', 'letters', 'keys', 'hourglass', 'case'],
  shelf: ['books', 'jar', 'casket', 'figurine', 'hourglass', 'clock', 'shell', 'candle', 'case'],
  drawer: ['drawerLetters', 'drawerKeys', 'drawerCase'],
  bed: ['hat', 'shawl', 'book', 'letters', 'gloves'],
  mantel: ['candle', 'cuckoo', 'clock', 'shell', 'figurine', 'casket', 'hourglass'],
  seat: ['hat', 'shawl', 'book', 'gloves', 'letters'],
  floor: ['bag', 'basket', 'umbrella', 'globe'],
  wall: ['hookkey', 'postcard', 'wallGloves'],
  rail: ['scarf'],
  water: ['boat', 'bottle'],
  stone: ['lantern', 'flowerpot', 'wateringCan'],
  instrument: ['score', 'fork', 'candle', 'watch'],
};
const hash = t => {
  let h = 7;
  for (const c of t) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return h;
};
/** Вещь для места: по поверхности и тексту, не такая же, как на соседнем месте. */
export function pickToken(surface, text, prev) {
  const set = SURFACES[surface] || SURFACES.table;
  let k = set[hash(text) % set.length];
  if (k === prev && set.length > 1) k = set[(set.indexOf(k) + 1) % set.length];
  return k;
}

/** Места маршрута: весь дом, один этаж или выбранные комнаты; порядок — общий порядок обхода. */
export function routeLoci(loci, route = { kind: 'all' }, floorOf = () => 0) {
  if (route.kind === 'floor') return loci.filter(l => floorOf(l.zone) === route.floor);
  if (route.kind === 'rooms') {
    const z = new Set(route.zones || []);
    return loci.filter(l => z.has(l.zone));
  }
  return loci.slice();
}

export class Palace {
  constructor(loci, data = {}) {
    this.loci = loci;
    this.id = data.id || 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
    this.name = data.name || 'Дворец';
    this.route = data.route || { kind: 'all' };
    this.items = [];
    this.phase = 'empty';
    this.index = 0;
    this.order = 1;
    this.seq = [];
    this.pos = 0;
    this.mode = 'back';
    this.level = data.level || 0;
    this.last = data.last ?? null;
    this.due = data.due ?? null;
    this.placed = data.placed || null;
    this.reviews = data.reviews || [];
    this.grew = !!data.grew;
    if (data.items) {
      const byId = new Map(loci.map(l => [l.id, l]));
      this.items = data.items
        .map((x, i) => ({ text: x.text, locus: byId.get(x.locus) || loci[i], token: x.token, own: !!x.own }))
        .filter(x => x.locus);
      this.phase = this.items.length ? 'placed' : 'empty';
    }
  }
  get capacity() {
    return this.loci.length;
  }
  /** Раскладка: по одному пункту на место, в порядке обхода. Лишнее возвращается, а не теряется молча. */
  place(texts, when = null) {
    const used = texts.slice(0, Math.min(this.capacity, MAX_ITEMS));
    let prev = null;
    this.items = used.map((text, i) => {
      const locus = this.loci[i],
        token = pickToken(locus.surface, text, prev);
      prev = token;
      return { text, locus, token };
    });
    this.phase = used.length ? 'placed' : 'empty';
    this.index = 0;
    this.order = 1;
    this.walking = null;
    this.placed = when;
    this.level = 0;
    this.reviews = [];
    this.last = when ? when.day : null;
    this.due = this.last === null ? null : this.last + STAGES[0];
    return texts.slice(used.length);
  }
  /** Сменить вещь на месте i на следующую из подходящих поверхности. */
  retoken(i) {
    const it = this.items[i];
    if (!it) return null;
    const set = SURFACES[it.locus.surface] || SURFACES.table;
    it.token = set[(set.indexOf(it.token) + 1) % set.length];
    it.own = true;
    return it.token;
  }
  /** Вспоминание. mode: 'back' (с последнего места), 'forward', 'random' (вразбивку), 'hand' (от ладони: пятёрка мест с номера start). Число −1/1 — старый вызов. */
  recall(mode = 'back', start = 0) {
    this.walking = null;
    if (mode === -1) mode = 'back';
    if (mode === 1) mode = 'forward';
    const n = this.items.length,
      all = [...Array(n).keys()];
    for (const i of this.items) i.state = 'hidden';
    this.phase = 'recall';
    this.mode = mode;
    this.order = mode === 'back' ? -1 : 1;
    if (mode === 'back') this.seq = all.reverse();
    else if (mode === 'random') {
      this.seq = all;
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.seq[i], this.seq[j]] = [this.seq[j], this.seq[i]];
      }
    } else if (mode === 'hand') {
      const s = Math.max(0, Math.min(n - 1, start));
      this.seq = all.slice(s, s + 5);
      for (const i of this.items.keys()) if (!this.seq.includes(i)) this.items[i].state = 'skip';
    } else this.seq = all;
    this.pos = 0;
    this.index = this.seq[0] ?? 0;
  }
  get current() {
    return this.items[this.index] || null;
  }
  /** Пройти заново только места из списка (ошибки последнего вспоминания), с открытыми пунктами. */
  walk(list) {
    const seq = list.filter(i => i >= 0 && i < this.items.length);
    if (!seq.length) return false;
    this.phase = 'placed';
    this.walking = seq;
    this.pos = 0;
    this.index = seq[0];
    return true;
  }
  /** Места, которые в последнем вспоминании промолчали: ответ неверный или подсмотрен. */
  get missed() {
    return this.items.map((it, i) => (it.state === 'wrong' || it.state === 'shown' ? i : -1)).filter(i => i >= 0);
  }
  step(d = 1) {
    if (this.phase !== 'recall' && this.walking) {
      const p = this.pos + d;
      if (p < 0 || p >= this.walking.length) return false;
      this.pos = p;
      this.index = this.walking[p];
      return true;
    }
    if (this.phase !== 'recall') {
      const n = this.index + d;
      if (n < 0 || n >= this.items.length) return false;
      this.index = n;
      return true;
    }
    const p = this.pos + d;
    if (p < 0 || p >= this.seq.length) return false;
    this.pos = p;
    this.index = this.seq[p];
    return true;
  }
  /** Перейти к месту i (в раскладке — любое; при вспоминании — если оно в нынешнем обходе). */
  go(i) {
    if (this.phase === 'recall') {
      const p = this.seq.indexOf(i);
      if (p < 0) return false;
      this.pos = p;
    }
    this.index = i;
    return true;
  }
  answer(text) {
    const c = this.current;
    if (!c || c.state !== 'hidden') return null;
    c.state = matches(text, c.text) ? 'right' : 'wrong';
    return c.state === 'right';
  }
  reveal() {
    const c = this.current;
    if (c && c.state === 'hidden') c.state = 'shown';
  }
  get asked() {
    return this.items.filter(i => i.state && i.state !== 'skip');
  }
  get finished() {
    return this.phase === 'recall' && this.asked.every(i => i.state !== 'hidden');
  }
  get score() {
    return this.items.filter(i => i.state === 'right').length;
  }
  /** Номер места в маршруте, начиная с единицы; у каждого пятого — бронзовая ладонь. */
  number(i) {
    return i + 1;
  }
  hand(i) {
    return (i + 1) % 5 === 0;
  }
  visible(i) {
    return (
      this.phase === 'placed' ||
      this.items[i].state === 'right' ||
      this.items[i].state === 'wrong' ||
      this.items[i].state === 'shown' ||
      this.items[i].state === 'skip'
    );
  }
  /** Итог вспоминания в день посещения day: ступень выше, если верно не меньше 80 %, иначе ниже. Возвращает true при полном успехе. */
  review(day, date = null) {
    const asked = this.asked,
      right = asked.filter(i => i.state === 'right').length,
      total = asked.length;
    if (!total) return false;
    this.reviews.push({ day, date, mode: this.mode, right, total });
    this.reviews = this.reviews.slice(-40);
    const full = this.mode !== 'hand' && right === total && total === this.items.length;
    if (this.mode !== 'hand') {
      this.level = right / total >= 0.8 ? Math.min(STAGES.length - 1, this.level + 1) : Math.max(0, this.level - 1);
      this.last = day;
      this.due = day + STAGES[this.level];
    }
    return full;
  }
  /** Состояние в день посещения day: свежий, пора повторить, тускнеет (просрочен вдвое и более). */
  state(day) {
    if (this.due === null || this.last === null) return 'fresh';
    if (day < this.due) return 'fresh';
    return day - this.last >= 2 * STAGES[this.level] ? 'dusty' : 'due';
  }
  /** Насколько светлы вещи: 1 — свежий, 0.6 — пора, 0.5 — тускнеет (и в пыли). */
  bright(day) {
    return { fresh: 1, due: 0.6, dusty: 0.5 }[this.state(day)];
  }
  /** Строка для книги хранителей. */
  line() {
    const n = this.items.length,
      r = [...this.reviews].reverse().find(q => q.right === q.total && q.date),
      w =
        n % 10 === 1 && n % 100 !== 11
          ? 'место'
          : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100)
            ? 'места'
            : 'мест';
    return (
      `${this.name} — ${n} ${w}, разложено ${(this.placed && this.placed.date) || '—'}` +
      (r ? `, вспомнено ${r.date}.` : ', ещё не вспомнено.')
    );
  }
  /** Комнаты дворца, где больше всего его мест — первыми. */
  zones() {
    const c = new Map();
    for (const i of this.items) c.set(i.locus.zone, (c.get(i.locus.zone) || 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1]).map(e => e[0]);
  }
  toJSON() {
    return {
      id: this.id,
      name: this.name,
      route: this.route,
      items: this.items.map(i => ({ text: i.text, locus: i.locus.id, token: i.token, own: i.own || undefined })),
      level: this.level,
      last: this.last,
      due: this.due,
      placed: this.placed,
      reviews: this.reviews,
      grew: this.grew || undefined,
    };
  }
  save() {
    return JSON.stringify({ v: 1, items: this.items.map(i => i.text) });
  }
  static texts(json) {
    try {
      const d = JSON.parse(json);
      return d && d.v === 1 && Array.isArray(d.items)
        ? d.items.filter(x => typeof x === 'string').slice(0, MAX_ITEMS)
        : [];
    } catch {
      return [];
    }
  }
}

/** Книга дворцов посетителя: до двенадцати, один активный. Хранится в браузере (формат v2); старый список v1 становится дворцом «Первый». */
export class Book {
  constructor(loci, floorOf) {
    this.all = loci;
    this.floorOf = floorOf;
    this.list = [];
    this.active = null;
  }
  lociOf(route) {
    return routeLoci(this.all, route, this.floorOf);
  }
  get(id) {
    return this.list.find(p => p.id === id) || null;
  }
  get current() {
    return this.get(this.active);
  }
  add(name, route, texts, when) {
    if (this.list.length >= MAX_PALACES) return null;
    const p = new Palace(this.lociOf(route), { name, route });
    const rest = p.place(texts, when);
    this.list.push(p);
    this.active = p.id;
    return { palace: p, rest };
  }
  remove(id) {
    this.list = this.list.filter(p => p.id !== id);
    if (this.active === id) this.active = this.list[0] ? this.list[0].id : null;
  }
  serialize() {
    return JSON.stringify({ v: 2, active: this.active, list: this.list.map(p => p.toJSON()) });
  }
  load(json, legacy, when) {
    try {
      const d = JSON.parse(json || 'null');
      if (d && d.v === 2 && Array.isArray(d.list)) {
        this.list = d.list
          .slice(0, MAX_PALACES)
          .map(x => new Palace(this.lociOf(x.route || { kind: 'all' }), x))
          .filter(p => p.items.length);
        this.active = this.get(d.active) ? d.active : this.list[0] ? this.list[0].id : null;
        return this;
      }
    } catch {
      /* испорченное — как пустое */
    }
    const texts = Palace.texts(legacy);
    if (texts.length) {
      const r = this.add('Первый', { kind: 'all' }, texts, when);
      void r;
    }
    return this;
  }
}

const UNITS = ['', 'первое', 'второе', 'третье', 'четвёртое', 'пятое', 'шестое', 'седьмое', 'восьмое', 'девятое'],
  TEENS = [
    'десятое',
    'одиннадцатое',
    'двенадцатое',
    'тринадцатое',
    'четырнадцатое',
    'пятнадцатое',
    'шестнадцатое',
    'семнадцатое',
    'восемнадцатое',
    'девятнадцатое',
  ];
const TENS = [
    '',
    '',
    'двадцать',
    'тридцать',
    'сорок',
    'пятьдесят',
    'шестьдесят',
    'семьдесят',
    'восемьдесят',
    'девяносто',
  ],
  TENTHS = [
    '',
    '',
    'двадцатое',
    'тридцатое',
    'сороковое',
    'пятидесятое',
    'шестидесятое',
    'семидесятое',
    'восьмидесятое',
    'девяностое',
  ];
/** Порядковое числительное среднего рода: 7 → «седьмое», 42 → «сорок второе». */
export function ordinal(n) {
  if (n < 10) return UNITS[n];
  if (n < 20) return TEENS[n - 10];
  const t = Math.floor(n / 10),
    u = n % 10;
  return u ? TENS[t] + ' ' + UNITS[u] : TENTHS[t];
}

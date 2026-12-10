// Разбор линейной записи Камены 1.1 (§5.5) рекурсивным спуском.
// Результат: { ast, errors }. Ошибки разбора привязаны к позиции в тексте: { at, end, msg }.

import { GROUNDS, GROUND_SYNONYMS, METALS, ITEMS, WEAR, CUTS, SETTINGS, MELODIES, CASES } from '../data/grammar.js';

const GEO_OPS = { '·': 'line', '⇑': 'stack', '↝': 'spiral' };
const JOIN_OPS = ['=', '~', '-', '⋈'];
const TAGS = { _line: 'line', _stack: 'stack', _spiral: 'spiral' };

let uid = 0;
export function newId() { uid += 1; return 'n' + uid; }

class ParseError extends Error {
  constructor(at, end, msg) { super(msg); this.at = at; this.end = end; }
}

export function parse(src) {
  const p = new Parser(String(src || ''));
  try {
    const ast = p.utterance();
    return { ast, errors: [] };
  } catch (e) {
    if (e instanceof ParseError) return { ast: null, errors: [{ at: e.at, end: e.end, msg: e.message }] };
    throw e;
  }
}

class Parser {
  constructor(s) { this.s = s; this.i = 0; }

  ws() { while (this.i < this.s.length && /\s/.test(this.s[this.i])) this.i++; }
  peek(n = 1) { this.ws(); return this.s.substr(this.i, n); }
  eat(str) { this.ws(); if (this.s.startsWith(str, this.i)) { this.i += str.length; return true; } return false; }
  expect(str, what) {
    if (!this.eat(str)) this.fail(`ожидалось ${what || '«' + str + '»'}`);
  }
  fail(msg, at = this.i, end = at + 1) { throw new ParseError(at, Math.min(end, this.s.length), msg); }
  word(re) {
    this.ws();
    const m = re.exec(this.s.slice(this.i));
    if (!m || m.index !== 0) return null;
    this.i += m[0].length;
    return m[0];
  }

  utterance() {
    this.ws();
    const start = this.i;
    const frame = this.frame();
    let anchor = null;
    if (this.eat('↥')) anchor = '↥';
    else if (this.peek() === '⟐') {
      // замок в начале строки — якорь; в конце — терминатор
      this.i += 1; anchor = '⟐';
    }
    const body = this.text();
    let terminator = null;
    if (this.eat('⟐')) terminator = '⟐';
    else if (this.eat('!')) terminator = '!';
    this.ws();
    if (this.i < this.s.length) this.fail('лишний текст после высказывания', this.i, this.s.length);
    return { type: 'utterance', frame, anchor, body, terminator, span: [start, this.i] };
  }

  // Уровень текста (§5.7, с версии 1.2): одно высказывание или сочетание нескольких.
  text() {
    this.ws();
    const start = this.i;
    if (this.eat('⊞{')) {
      const parts = [unwrap(this.seq(false))];
      for (let k = 0; k < 3; k++) { this.expect(';', '«;» между четвертями'); parts.push(unwrap(this.seq(false))); }
      this.expect('}', '«}» в конце четверочастия');
      return { type: 'marshal', id: newId(), mode: 'quarter', parts, span: [start, this.i] };
    }
    const a = unwrap(this.seq(false));
    if (this.eat('‖')) {
      const b = unwrap(this.seq(false));
      return { type: 'marshal', id: newId(), mode: 'impale', parts: [a, b], span: [start, this.i] };
    }
    if (this.eat('⊡(')) {
      const b = unwrap(this.seq(false));
      this.expect(')', '«)» в конце щитка претензии');
      return { type: 'marshal', id: newId(), mode: 'pretence', parts: [a, b], span: [start, this.i] };
    }
    return a;
  }

  frame() {
    this.ws();
    const at = this.i;
    if (!this.eat('⟦')) this.fail('высказывание начинается с рамки ⟦GROUND: …; METAL: …⟧');
    const frame = { ground: null, metal: null, item: null, wear: null, motto: null, case: null };
    for (;;) {
      const key = this.word(/^[A-Za-z]+/);
      if (!key) this.fail('ожидался ключ рамки: GROUND, METAL, ITEM или WEAR');
      this.expect(':', '«:» после ключа рамки');
      this.ws();
      const vAt = this.i;
      if (key.toUpperCase() === 'MOTTO') {
        if (!this.eat('"')) this.fail('девиз пишется в кавычках: MOTTO: "текст"');
        const end = this.s.indexOf('"', this.i);
        if (end < 0) this.fail('нет закрывающей кавычки девиза', vAt, this.s.length);
        frame.motto = this.s.slice(this.i, end);
        this.i = end + 1;
        if (this.eat(';')) continue;
        if (this.eat('⟧')) break;
        this.fail('ожидалось «;» или «⟧»');
      }
      const val = this.word(/^(crystal-plate|[A-Za-z]+|—|-)/);
      if (!val) this.fail('ожидалось значение ключа ' + key);
      const K = key.toUpperCase();
      if (K === 'GROUND') {
        const g = GROUND_SYNONYMS[val] || val;
        if (!GROUNDS[g]) this.fail(`неизвестная подложка «${val}»`, vAt, this.i);
        frame.ground = g;
        // эмаль (§7.2): цвет поля обязателен — enamel[blu]
        if (this.s[this.i] === '[') {
          const cAt = this.i;
          this.i++;
          const c = this.word(/^[a-z]+/);
          if (!c || !MELODIES[c]) this.fail(`неизвестный цвет эмали «${c || ''}»`, cAt, this.i);
          this.expect(']', '«]» после цвета эмали');
          if (g !== 'enamel') this.fail('цвет пишется только у эмалевой подложки: enamel[blu]', cAt, this.i);
          frame.groundColor = c;
        } else if (g === 'enamel') this.fail('у эмали нужен цвет поля: enamel[blu], enamel[red]…', vAt, this.i);
      } else if (K === 'METAL') {
        if (!METALS[val]) this.fail(`неизвестный металл «${val}»`, vAt, this.i);
        frame.metal = val;
      } else if (K === 'ITEM') {
        if (!ITEMS[val]) this.fail(`неизвестное изделие «${val}»`, vAt, this.i);
        frame.item = val;
      } else if (K === 'CASE') {
        if (!CASES[val]) this.fail(`неизвестный футляр «${val}»`, vAt, this.i);
        frame.case = val;
      } else if (K === 'WEAR') {
        if (!WEAR[val]) this.fail(`неизвестное место ношения «${val}»`, vAt, this.i);
        frame.wear = val;
      } else this.fail(`неизвестный ключ рамки «${key}»`, vAt - key.length - 1, vAt);
      if (this.eat(';')) continue;
      if (this.eat('⟧')) break;
      this.fail('ожидалось «;» или «⟧»');
    }
    if (!frame.ground) this.fail('в рамке нет GROUND', at, this.i);
    if (!frame.metal) this.fail('в рамке нет METAL', at, this.i);
    return frame;
  }

  // Последовательность единиц, разделённых операторами.
  // inRing: внутри кольца запятая — синоним «·», разрешена лакуна «__».
  seq(inRing) {
    this.ws();
    const start = this.i;
    const items = [this.unit(inRing)];
    const ops = [];
    for (;;) {
      const op = this.op(inRing);
      if (!op) break;
      ops.push(op);
      items.push(this.unit(inRing));
    }
    const geos = [...new Set(ops.filter(o => o.kind === 'geo').map(o => o.geo))];
    if (geos.length > 1) this.fail('в одной последовательности смешаны разные геометрические операторы (' + geos.map(g => ({ line: '·', stack: '⇑', spiral: '↝' })[g]).join(' ') + ')', start, this.i);
    return { type: 'seq', id: newId(), geo: geos[0] || 'line', items, ops, setting: null, rank: null, group: false, span: [start, this.i] };
  }

  op(inRing) {
    this.ws();
    const c = this.s[this.i];
    if (GEO_OPS[c]) { this.i++; return { kind: 'geo', geo: GEO_OPS[c] }; }
    if (inRing && c === ',') { this.i++; return { kind: 'geo', geo: 'line' }; }
    if (c === '=' && this.s[this.i + 1] === '·') {
      const at = this.i;
      this.i += 2;
      const mat = this.word(/^[A-Z]{3}/);
      if (!mat) this.fail('ожидался код медиума в «=·…·»', at, this.i + 1);
      this.expect('·', '«·» после медиума');
      return { kind: 'join', join: '=med', via: mat };
    }
    if (JOIN_OPS.includes(c)) { this.i++; return { kind: 'join', join: c }; }
    return null;
  }

  unit(inRing) {
    this.ws();
    const start = this.i;
    let node = this.primary(inRing);
    if (this.eat('⊙')) {
      this.expect('{', '«{» после ⊙');
      const rays = [this.unit(false)];
      while (this.eat(',')) rays.push(this.unit(false));
      this.expect('}', '«}» в конце розетки');
      node = { type: 'rosette', id: newId(), center: node, rays, span: [start, this.i] };
    }
    if (this.eat('+')) {
      const st = this.stone();
      node.cadence = st;
      node.span = [start, this.i];
    }
    return node;
  }

  primary(inRing) {
    this.ws();
    const start = this.i;
    const c = this.s[this.i];
    if (c === undefined) this.fail('неожиданный конец записи');
    if (this.s.startsWith('__', this.i)) {
      if (!inRing) this.fail('лакуна «__» возможна только в открытом кольце ◡[…]', start, start + 2);
      this.i += 2;
      return { type: 'gap', id: newId(), span: [start, this.i] };
    }
    if (c === '(') {
      this.i++;
      const inner = this.seq(false);
      this.expect(')', '«)»');
      const tag = this.word(/^_(line|stack|spiral)/);
      if (tag) {
        const g = TAGS[tag];
        const geoOps = inner.ops.filter(o => o.kind === 'geo');
        if (geoOps.length && inner.geo !== g) this.fail(`тег ${tag} противоречит операторам группы`, start, this.i);
        inner.geo = g;
        inner.tagged = true;
      }
      inner.group = true;
      inner.setting = this.optSetting();
      inner.rank = this.optRank();
      inner.span = [start, this.i];
      return inner;
    }
    if (c === '[') {
      this.i++;
      const a = this.seq(false); this.bar();
      const m = this.seq(false); this.bar();
      const b = this.seq(false);
      this.expect(']', '«]» в конце оси');
      const counter = this.s[this.i] === '⇄' ? (this.i++, true) : false;
      return { type: 'axial', id: newId(), a: unwrap(a), m: unwrap(m), b: unwrap(b), counter, span: [start, this.i] };
    }
    if (c === '◯' || c === '◡') {
      this.i++;
      this.expect('[', '«[» после ' + c);
      const inner = this.seq(true);
      this.expect(']', '«]» в конце кольца');
      if (c === '◯' && inner.items.some(x => x.type === 'gap')) this.fail('лакуна в замкнутом кольце; для вопроса нужно открытое ◡[…]', start, this.i);
      return { type: 'ring', id: newId(), open: c === '◡', seq: inner, span: [start, this.i] };
    }
    if (c === '▦') {
      this.i++;
      this.expect('(', '«(» после ▦');
      const st = this.stone();
      if (!this.eat('×') && !this.eat('x')) this.fail('ожидалось «×» в паве');
      const n = this.word(/^\d+/);
      if (!n) this.fail('ожидалось число камней в паве');
      this.expect(')', '«)» в конце паве');
      return { type: 'pave', id: newId(), stone: st, n: Math.max(2, Math.min(200, +n)), span: [start, this.i] };
    }
    if (/[A-Z]/.test(c)) {
      const st = this.stone();
      // гнездо (§5.8): в камне-носителе высверлены гнёзда под вставки
      const save = this.i;
      this.ws();
      if (this.eat('⊚')) {
        this.expect('(', '«(» после ⊚');
        const inlays = [this.stone()];
        for (;;) { this.ws(); if (!this.eat(',')) break; inlays.push(this.stone()); }
        this.ws();
        this.expect(')', '«)» в конце гнёзд');
        st.inlays = inlays;
        st.span = [start, this.i];
      } else this.i = save;
      return st;
    }
    this.fail(`неожиданный знак «${c}»`);
  }

  bar() { if (!this.eat('∣') && !this.eat('|')) this.fail('ожидалась черта «∣» в оси'); }

  stone() {
    this.ws();
    const start = this.i;
    const mat = this.word(/^[A-Z]{3}/);
    if (!mat) this.fail('ожидался код вида (три заглавные латинские буквы)');
    let color = null;
    if (this.s[this.i] === '[' && /[a-z]/.test(this.s[this.i + 1] || '')) {
      this.i++;
      const cAt = this.i;
      color = this.word(/^[a-z]+/);
      if (!MELODIES[color]) this.fail(`неизвестный код цвета «${color}»`, cAt, this.i);
      this.expect(']', '«]» после цвета');
    }
    if (this.s[this.i] !== '.') this.fail('ожидалась огранка: «.cab», «.bri», «.stp»…', this.i);
    this.i++;
    const cAt = this.i;
    const cut = this.word(/^[a-z]{3}/);
    if (!cut || !CUTS[cut]) this.fail(`неизвестная огранка «${cut || ''}»`, cAt, this.i + 1);
    const orient = { flip: '↑', axis: null, tremble: false };
    let seenFlip = false;
    for (;;) {
      const ch = this.s[this.i];
      if (ch === '↑' || ch === '↓') {
        if (seenFlip) this.fail('у камня может быть только одна из ориентаций ↑ или ↓');
        seenFlip = true; orient.flip = ch; this.i++;
      } else if (ch === '≈') { orient.tremble = true; this.i++; }
      else if (ch === '↺') {
        this.i++;
        const ax = this.s[this.i];
        if (!/[abc]/.test(ax || '')) this.fail('после ↺ нужна ось: ↺a, ↺b или ↺c', this.i - 1, this.i + 1);
        orient.axis = ax; this.i++;
      } else break;
    }
    const setting = this.optSetting();
    if (!setting) this.fail('у камня нет оправы: оправа обязательна (§5.5, правило 2)', start, this.i);
    const rank = this.optRank();
    return { type: 'stone', id: newId(), mat, color, cut, orient, setting, rank, span: [start, this.i] };
  }

  optSetting() {
    if (this.s[this.i] !== '{') return null;
    const at = this.i;
    this.i++;
    const set = this.word(/^[a-z]{3}/);
    if (!set || !SETTINGS[set]) this.fail(`неизвестная оправа «${set || ''}»`, at, this.i + 1);
    this.expect('}', '«}» после оправы');
    return set;
  }

  optRank() {
    if (this.s[this.i] !== '[' || !/\d/.test(this.s[this.i + 1] || '')) return null;
    this.i++;
    const n = this.word(/^\d+/);
    this.expect(']', '«]» после ранга');
    return Math.max(1, +n);
  }
}

// Последовательность из одной единицы без групповых признаков — это сама единица.
export function unwrap(seq) {
  if (seq && seq.type === 'seq' && seq.items.length === 1 && !seq.group) return seq.items[0];
  return seq;
}

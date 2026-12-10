(() => {
  // src/ui/dom.js
  for (const proto of [Element.prototype, DocumentFragment.prototype]) {
    for (const name of ["append", "prepend"]) {
      const native = proto[name];
      proto[name] = function(...kids) {
        return native.apply(this, kids.filter((k) => k !== null && k !== void 0 && k !== false));
      };
    }
  }
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v === null || v === void 0 || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "html") el.innerHTML = v;
      else if (v === true) el.setAttribute(k, "");
      else el.setAttribute(k, v);
    }
    for (const c of kids.flat(Infinity)) {
      if (c === null || c === void 0 || c === false) continue;
      el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return el;
  }
  var SVGNS = "http://www.w3.org/2000/svg";
  function s(tag, attrs, ...kids) {
    const el = document.createElementNS(SVGNS, tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v === null || v === void 0 || v === false) continue;
      if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "text") el.textContent = v;
      else el.setAttribute(k, v);
    }
    for (const c of kids.flat(Infinity)) if (c) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    return el;
  }
  function clear(el) {
    while (el.firstChild) el.removeChild(el.firstChild);
    return el;
  }
  var toastTimer = 0;
  function toast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      t.hidden = true;
    }, 2200);
  }
  function download(name, text, type = "text/plain;charset=utf-8") {
    const blob = new Blob([text], { type });
    const a = h("a", { href: URL.createObjectURL(blob), download: name });
    document.body.append(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    fallbackCopy(text);
    return Promise.resolve();
  }
  function fallbackCopy(text) {
    const ta = h("textarea", { style: { position: "fixed", opacity: "0" } });
    ta.value = text;
    document.body.append(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch (e) {
    }
    ta.remove();
  }
  function enc64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function dec64(s2) {
    const b = atob(s2.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) bytes[i] = b.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  // src/core/formula.js
  var OPS = {
    not: { sym: "¬", ascii: "~", arity: 1 },
    cons: { sym: "∘", ascii: "@", arity: 1 },
    and: { sym: "∧", ascii: "&", arity: 2, prec: 4 },
    or: { sym: "∨", ascii: "|", arity: 2, prec: 3 },
    imp: { sym: "⊃", ascii: "->", arity: 2, prec: 2, right: true },
    oimp: { sym: "→", ascii: "=>", arity: 2, prec: 2, right: true },
    iff: { sym: "≡", ascii: "<->", arity: 2, prec: 1 },
    oiff: { sym: "↔", ascii: "<=>", arity: 2, prec: 1 }
  };
  var TOKENS = [
    ["<=>", "oiff"],
    ["<->", "iff"],
    ["=>", "oimp"],
    ["->", "imp"],
    ["↔", "oiff"],
    ["≡", "iff"],
    ["→", "oimp"],
    ["⊃", "imp"],
    ["¬", "not"],
    ["~", "not"],
    ["∘", "cons"],
    ["@", "cons"],
    ["°", "cons"],
    ["∧", "and"],
    ["&", "and"],
    ["∨", "or"],
    ["|", "or"],
    ["⊤", "top"],
    ["⊥", "bot"],
    ["(", "lp"],
    [")", "rp"],
    ["⟩", "rang"],
    [">", "rang"]
  ];
  var FormulaError = class extends Error {
    constructor(msg, pos) {
      super(msg);
      this.pos = pos;
    }
  };
  function tokenize(src) {
    const out = [];
    let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) {
        i++;
        continue;
      }
      const st = /^(Tr|Fa|T|F|B|N|E)(<|⟨)/.exec(src.slice(i));
      if (st && !/^(<-|<=)/.test(src.slice(i + st[1].length))) {
        out.push({ k: "st", s: st[1], pos: i, len: st[0].length });
        i += st[0].length;
        continue;
      }
      let hit = null;
      for (const [s2, k] of TOKENS) if (src.startsWith(s2, i)) {
        hit = [s2, k];
        break;
      }
      if (hit) {
        out.push({ k: hit[1], pos: i, len: hit[0].length });
        i += hit[0].length;
        continue;
      }
      const m = /^[a-z][a-z0-9_]*/.exec(src.slice(i));
      if (m) {
        out.push({ k: "atom", n: m[0], pos: i, len: m[0].length });
        i += m[0].length;
        continue;
      }
      if (c === "T" || c === "F") {
        const next = src[i + 1];
        if (!next || !/[A-Za-z0-9_]/.test(next)) {
          out.push({ k: c === "T" ? "top" : "bot", pos: i, len: 1 });
          i++;
          continue;
        }
      }
      throw new FormulaError(/[A-ZА-Яа-яЁё]/.test(c) ? "Атом пишется строчными латинскими буквами: «" + c + "» здесь не годится" : "Непонятный знак «" + c + "»", i);
    }
    out.push({ k: "end", pos: src.length, len: 0 });
    return out;
  }
  var BIN = ["and", "or", "imp", "oimp", "iff", "oiff"];
  function parseFormula(src) {
    const toks = tokenize(src);
    let p = 0;
    const peek = () => toks[p];
    function primary() {
      const t = peek();
      if (t.k === "not" || t.k === "cons") {
        p++;
        return { t: t.k, a: primary() };
      }
      if (t.k === "st") {
        p++;
        const f2 = expr(0);
        if (peek().k !== "rang") throw new FormulaError("Не хватает закрывающей угловой скобки ⟩ у " + t.s + "⟨…⟩", peek().pos);
        p++;
        return { t: "st", s: t.s, a: f2 };
      }
      if (t.k === "atom") {
        p++;
        return { t: "atom", n: t.n };
      }
      if (t.k === "top" || t.k === "bot") {
        p++;
        return { t: t.k };
      }
      if (t.k === "lp") {
        p++;
        const f2 = expr(0);
        if (peek().k !== "rp") throw new FormulaError("Не хватает закрывающей скобки", peek().pos);
        p++;
        return f2;
      }
      if (t.k === "end") throw new FormulaError("Формула оборвалась: ждали атом или скобку", t.pos);
      throw new FormulaError("Здесь ждали атом, отрицание или скобку, а стоит «" + (OPS[t.k] ? OPS[t.k].sym : t.k === "rp" ? ")" : t.k === "rang" ? "⟩" : t.k) + "»", t.pos);
    }
    function expr(minPrec) {
      let left = primary();
      for (; ; ) {
        const t = peek();
        if (!BIN.includes(t.k)) break;
        const op = OPS[t.k];
        if (op.prec < minPrec) break;
        p++;
        const right = expr(op.right ? op.prec : op.prec + 1);
        left = { t: t.k, a: left, b: right };
      }
      return left;
    }
    const f = expr(0);
    if (peek().k !== "end") {
      const t = peek();
      throw new FormulaError(t.k === "rp" ? "Лишняя закрывающая скобка" : t.k === "rang" ? "Лишняя угловая скобка ⟩" : "Лишнее после конца формулы", t.pos);
    }
    return f;
  }
  function show(f, style = "uni") {
    const sym = (k) => style === "ascii" ? OPS[k].ascii : OPS[k].sym;
    function go(f2, ctx, side) {
      switch (f2.t) {
        case "atom":
          return f2.n;
        case "top":
          return style === "ascii" ? "T" : "⊤";
        case "bot":
          return style === "ascii" ? "F" : "⊥";
        case "not":
        case "cons":
          return sym(f2.t) + go(f2.a, 9);
        case "st":
          return f2.s + (style === "ascii" ? "<" + go(f2.a, 0) + ">" : "⟨" + go(f2.a, 0) + "⟩");
        default: {
          const op = OPS[f2.t];
          const s2 = go(f2.a, op.prec, "l") + " " + sym(f2.t) + " " + go(f2.b, op.prec, "r");
          const need = op.prec < ctx || op.prec === ctx && (side === (op.right ? "l" : "r") || ctx === 1) || f2.t === "and" && ctx === 3;
          return need ? "(" + s2 + ")" : s2;
        }
      }
    }
    return go(f, 0);
  }
  var key = (f) => show(f, "ascii");
  function atomsOf(f, acc = /* @__PURE__ */ new Set()) {
    if (f.t === "atom") acc.add(f.n);
    if (f.a) atomsOf(f.a, acc);
    if (f.b) atomsOf(f.b, acc);
    return acc;
  }
  function atomsOfAll(list) {
    const s2 = /* @__PURE__ */ new Set();
    for (const f of list) atomsOf(f, s2);
    return [...s2].sort();
  }
  function hasCons(f) {
    return f.t === "cons" || (f.a ? hasCons(f.a) : false) || (f.b ? hasCons(f.b) : false);
  }
  function hasStatus(f) {
    return f.t === "st" || (f.a ? hasStatus(f.a) : false) || (f.b ? hasStatus(f.b) : false);
  }
  function connectivesOf(f, acc = /* @__PURE__ */ new Set()) {
    if (f.t !== "atom") acc.add(f.t);
    if (f.a) connectivesOf(f.a, acc);
    if (f.b) connectivesOf(f.b, acc);
    return acc;
  }
  function subformulas(f, acc = /* @__PURE__ */ new Map()) {
    const k = key(f);
    if (acc.has(k)) return acc;
    if (f.a) subformulas(f.a, acc);
    if (f.b) subformulas(f.b, acc);
    acc.set(k, f);
    return acc;
  }
  var A = (n) => ({ t: "atom", n });
  var Not = (a) => ({ t: "not", a });
  var And = (a, b) => ({ t: "and", a, b });
  var Or = (a, b) => ({ t: "or", a, b });
  function toNNFBase(f) {
    switch (f.t) {
      case "atom":
      case "top":
      case "bot":
        return f;
      case "not":
        return Not(toNNFBase(f.a));
      case "and":
      case "or":
        return { t: f.t, a: toNNFBase(f.a), b: toNNFBase(f.b) };
      case "imp":
        return Or(Not(toNNFBase(f.a)), toNNFBase(f.b));
      case "iff": {
        const a = toNNFBase(f.a), b = toNNFBase(f.b);
        return And(Or(Not(a), b), Or(Not(b), a));
      }
      default:
        return { t: f.t, a: f.a && toNNFBase(f.a), b: f.b && toNNFBase(f.b) };
    }
  }
  function parseList(src) {
    const parts = [];
    let depth = 0, cur = "", start = 0;
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (c === "(") depth++;
      if (c === ")") depth--;
      if ((c === "," || c === ";") && depth === 0) {
        parts.push([cur, start]);
        cur = "";
        start = i + 1;
        continue;
      }
      cur += c;
    }
    parts.push([cur, start]);
    const out = [];
    for (const [s2, off] of parts) {
      if (!s2.trim()) continue;
      try {
        out.push(parseFormula(s2));
      } catch (e) {
        if (e instanceof FormulaError) throw new FormulaError(e.message, e.pos + off);
        throw e;
      }
    }
    return out;
  }

  // src/core/dossier.js
  var KW = {
    "название": "title",
    title: "title",
    "режим": "mode",
    mode: "mode",
    "атом": "atom",
    atom: "atom",
    "утв": "assert",
    assert: "assert",
    "скрыто": "hidden",
    hidden: "hidden",
    "вопрос": "ask",
    ask: "ask",
    "свидетель": "witness",
    witness: "witness",
    "говорит": "says",
    says: "says",
    "отсек": "chunk",
    chunk: "chunk",
    "в": "in",
    in: "in",
    "канал": "channel",
    channel: "channel",
    "выход": "output",
    output: "output",
    "логики": "logics",
    logics: "logics",
    "вступление": "intro",
    intro: "intro"
  };
  var MODES = { "теория": "theory", theory: "theory", "свидетели": "witnesses", witnesses: "witnesses", "отсеки": "chunks", chunks: "chunks" };
  var MODE_RU = { theory: "теория", witnesses: "свидетели", chunks: "отсеки" };
  function emptyDossier() {
    return { title: "", mode: "theory", intro: "", atoms: [], statements: [], queries: [], witnesses: [], chunks: [], channels: [], output: null, logics: null, errors: [] };
  }
  function splitComment(s2) {
    const i = s2.indexOf(" --");
    if (i < 0) return [s2.trim(), ""];
    return [s2.slice(0, i).trim(), s2.slice(i + 3).trim()];
  }
  var sid = 0;
  var newId = () => "s" + (++sid).toString(36) + Math.floor(Math.random() * 1296).toString(36);
  function parseFilter(s2, line, errors) {
    const t = s2.trim();
    if (/^(всё|все|all)$/i.test(t)) return { kind: "all" };
    if (/^(литералы|literals)$/i.test(t)) return { kind: "literals" };
    if (/^(атомы|atoms)$/i.test(t)) return { kind: "positive" };
    let m = /^(литералы|literals)\s+(.+)$/i.exec(t);
    if (m) return { kind: "atoms", atoms: m[2].split(/[\s,]+/).filter(Boolean) };
    m = /^(формулы|formulas)\s+(.+)$/i.exec(t);
    if (m) {
      try {
        return { kind: "list", formulas: m[2].split(";").filter((x) => x.trim()).map((x) => parseFormula(x)) };
      } catch (e) {
        errors.push({ line, msg: "Фильтр канала: " + e.message });
        return { kind: "list", formulas: [] };
      }
    }
    errors.push({ line, msg: "Фильтр канала не распознан: «" + t + "» (всё, литералы, атомы, литералы p, q, формулы A; B)" });
    return { kind: "literals" };
  }
  function parseDossier(text) {
    const d = emptyDossier();
    const lines = text.split(/\r?\n/);
    lines.forEach((raw, li) => {
      const line = li + 1;
      const s2 = raw.trim();
      if (!s2 || s2.startsWith("#") || /^антиномикон|^antinomicon/i.test(s2)) return;
      const m = /^([A-Za-zА-Яа-яЁё]+)\s*([^:]*?)\s*:\s?(.*)$/.exec(s2);
      if (!m) {
        d.errors.push({ line, msg: "Строка не распознана: ждали «ключ: значение»" });
        return;
      }
      const kw = KW[m[1].toLowerCase()];
      const arg = m[2].trim(), rest = m[3];
      if (!kw) {
        d.errors.push({ line, msg: "Неизвестное слово «" + m[1] + "»" });
        return;
      }
      const formulaList = (str, extra) => {
        const [body2, comment] = splitComment(str);
        let fs = [];
        try {
          fs = parseList(body2);
        } catch (e) {
          if (e instanceof FormulaError) d.errors.push({ line, msg: e.message, pos: e.pos });
          else throw e;
          return;
        }
        for (const f of fs) d.statements.push({ id: newId(), formula: f, src: show(f), text: comment, ...extra });
      };
      switch (kw) {
        case "title":
          d.title = rest.trim();
          break;
        case "intro":
          d.intro += (d.intro ? "\n" : "") + rest.trim();
          break;
        case "mode": {
          const md = MODES[rest.trim().toLowerCase()];
          if (!md) d.errors.push({ line, msg: "Режим: теория, свидетели или отсеки" });
          else d.mode = md;
          break;
        }
        case "atom":
          if (!/^[a-z][a-z0-9_]*$/.test(arg)) {
            d.errors.push({ line, msg: "Имя атома — строчные латинские буквы и цифры" });
            break;
          }
          d.atoms = d.atoms.filter((a) => a.n !== arg);
          d.atoms.push({ n: arg, text: rest.trim() });
          break;
        case "assert":
          formulaList(rest, { role: "axiom" });
          break;
        case "hidden":
          formulaList(rest, { role: "hidden" });
          break;
        case "ask": {
          const [body2, comment] = splitComment(rest);
          try {
            const f = parseFormula(body2);
            d.queries.push({ id: newId(), formula: f, src: show(f), text: comment });
          } catch (e) {
            if (e instanceof FormulaError) d.errors.push({ line, msg: e.message, pos: e.pos });
            else throw e;
          }
          break;
        }
        case "witness":
          if (!arg) {
            d.errors.push({ line, msg: "У свидетеля нужен короткий знак: «свидетель a: Анна»" });
            break;
          }
          d.witnesses.push({ id: arg, name: rest.trim() || arg });
          break;
        case "says":
          if (!d.witnesses.some((w) => w.id === arg)) d.witnesses.push({ id: arg, name: arg });
          formulaList(rest, { role: "axiom", witness: arg });
          break;
        case "chunk":
          if (!arg) {
            d.errors.push({ line, msg: "У отсека нужен короткий знак: «отсек s: Источник»" });
            break;
          }
          d.chunks.push({ id: arg, name: rest.trim() || arg });
          break;
        case "in":
          if (!d.chunks.some((c) => c.id === arg)) d.chunks.push({ id: arg, name: arg });
          formulaList(rest, { role: "axiom", chunk: arg });
          break;
        case "channel": {
          const mm = /^(\S+)\s*(?:>|→|->)\s*(\S+)$/.exec(arg);
          if (!mm) {
            d.errors.push({ line, msg: "Канал пишется так: «канал s > t: литералы»" });
            break;
          }
          d.channels.push({ from: mm[1], to: mm[2], filter: parseFilter(rest, line, d.errors) });
          break;
        }
        case "output":
          d.output = rest.trim();
          break;
        case "logics":
          d.logics = rest.trim().split(/[\s,]+/).filter(Boolean);
          break;
      }
    });
    if (d.mode === "chunks" && !d.output && d.chunks.length) d.output = d.chunks[d.chunks.length - 1].id;
    return d;
  }
  function filterText(f) {
    switch (f.kind) {
      case "all":
        return "всё";
      case "literals":
        return "литералы";
      case "positive":
        return "атомы";
      case "atoms":
        return "литералы " + f.atoms.join(", ");
      case "list":
        return "формулы " + f.formulas.map((x) => show(x)).join("; ");
    }
    return "литералы";
  }
  function serializeDossier(d) {
    const out = [];
    if (d.title) out.push("название: " + d.title);
    out.push("режим: " + MODE_RU[d.mode]);
    if (d.intro) for (const l of d.intro.split("\n")) out.push("вступление: " + l);
    for (const a of d.atoms) out.push("атом " + a.n + ": " + a.text);
    const cm = (s2) => s2.text ? " -- " + s2.text : "";
    for (const w of d.witnesses) out.push("свидетель " + w.id + ": " + w.name);
    for (const c of d.chunks) out.push("отсек " + c.id + ": " + c.name);
    for (const s2 of d.statements) {
      if (!s2.formula) continue;
      if (s2.witness) out.push("говорит " + s2.witness + ": " + show(s2.formula) + cm(s2));
      else if (s2.chunk) out.push("в " + s2.chunk + ": " + show(s2.formula) + cm(s2));
      else out.push((s2.role === "hidden" ? "скрыто: " : "утв: ") + show(s2.formula) + cm(s2));
    }
    for (const ch of d.channels) out.push("канал " + ch.from + " > " + ch.to + ": " + filterText(ch.filter));
    if (d.output && d.mode === "chunks") out.push("выход: " + d.output);
    for (const q of d.queries) if (q.formula) out.push("вопрос: " + show(q.formula) + cm(q));
    if (d.logics) out.push("логики: " + d.logics.join(" "));
    return out.join("\n") + "\n";
  }
  function dossierAtoms(d) {
    const used = atomsOfAll(d.statements.filter((s2) => s2.formula).map((s2) => s2.formula).concat(d.queries.filter((q) => q.formula).map((q) => q.formula)));
    const named = new Map(d.atoms.map((a) => [a.n, a.text]));
    const all = [...new Set(d.atoms.map((a) => a.n).concat(used))];
    return all.map((n) => ({ n, text: named.get(n) || "", used: used.includes(n) }));
  }
  function premisesOf(d) {
    return d.statements.filter((s2) => s2.role === "axiom" && s2.formula && !s2.chunk).map((s2) => s2.formula);
  }

  // src/data/cases.js
  var CASES = [
    {
      id: "liar",
      title: "Лжец",
      mode: "theory",
      tag: "теория",
      lesson: "В LP у Лжеца ровно одна модель — пресыщение. В K3 модели нет вовсе: лакуна не делает эквиваленцию истинной. В классике — тоже нет, и из Лжеца следует всё.",
      text: `название: Лжец
режим: теория
вступление: «Это предложение ложно». Если оно истинно, то оно ложно; если ложно — истинно.
вступление: Пропозициональный остов: l эквивалентно своему отрицанию.
атом l: Это предложение ложно
атом q: Луна сделана из сыра
утв: l <-> ~l -- предложение говорит о себе, что оно ложно
вопрос: l & ~l -- Лжец и истинен, и ложен
вопрос: q -- взрыв: следует ли всё?
`,
      expect: [["q", "CL", true], ["q", "LP", false], ["l & ~l", "LP", true], ["q", "K3", true], ["l & ~l", "FDE", true], ["q", "LPm", false]]
    },
    {
      id: "russell",
      title: "Наивные множества",
      mode: "theory",
      tag: "теория",
      lesson: "Противоречие Рассела в LP «растекается»: машина уже не уверена ни в чём, что связано с остальной теорией дизъюнктивным силлогизмом. LPm держит противоречие в карантине — пресыщен только r, остальное рассуждение классическое.",
      text: `название: Наивные множества
режим: теория
вступление: Пропозициональный остов парадокса Рассела вместе с безобидной частью теории.
вступление: r — «множество всех множеств, не содержащих себя, содержит себя».
атом r: R ∈ R
атом e: пустое множество существует
атом u: у пустого множества есть объединение с любым множеством
атом q: всякое множество конечно
утв: r <-> ~r -- аксиома свёртки для R = {x : x ∉ x}
утв: e -- аксиома пустого множества
утв: ~e | u -- если пустое есть, есть и объединение
вопрос: u -- нужен дизъюнктивный силлогизм
вопрос: q -- взрыв
`,
      expect: [["u", "LP", false], ["u", "LPm", true], ["q", "LPm", false], ["q", "CL", true], ["r & ~r", "LPm", true]]
    },
    {
      id: "norms",
      title: "Коллизия норм",
      mode: "theory",
      tag: "теория",
      lesson: "Две нормы требуют противоположного. Классика здесь бесполезна — она выводит всё. В LP дизъюнктивный силлогизм ломается ровно там, где ему и следует: «сообщить или подать запрос; не сообщать» не обязывает к запросу, раз «сообщить» само противоречиво.",
      text: `название: Коллизия норм
режим: теория
вступление: Закон обязывает врача сообщить о случае; другой закон обязывает хранить врачебную тайну.
атом c: врач сообщает о случае
атом f: врач подаёт запрос в комиссию
атом w: врач выходит на работу
утв: c -- первый закон: сообщить
утв: ~c -- второй закон: молчать
утв: c | f -- внутренний регламент: сообщить или подать запрос
утв: w -- третья норма, не связанная с первыми
вопрос: f -- обязан ли врач подать запрос?
вопрос: w
вопрос: ~w -- взрыв
`,
      expect: [["f", "LP", false], ["w", "LP", true], ["~w", "LP", false], ["~w", "CL", true], ["w", "LPm", true], ["~w", "LPm", false]]
    },
    {
      id: "motion",
      title: "Движение",
      mode: "theory",
      tag: "теория",
      lesson: "Для Гегеля и для Приста (In Contradiction, гл. 12) движущееся тело в данный момент и находится, и не находится в данной точке. Это не ошибка описания, а само движение. В LP такое описание непротиворечиво в важном смысле: оно не тривиально.",
      text: `название: Движение
режим: теория
вступление: «Движение есть само существующее противоречие» (Гегель). Стрела в момент t и в точке x, и не в ней.
атом a: стрела в момент t находится в точке x
атом m: стрела движется
атом r: стрела покоится
утв: a -- в момент t стрела где-то находится — в x
утв: ~a -- но движущееся тело не находится ни в одной точке
утв: m -- стрела летит
утв: m -> ~r -- движущееся не покоится
вопрос: r -- покоится ли стрела? (апория Зенона)
вопрос: a & ~a
`,
      expect: [["r", "LP", false], ["a & ~a", "LP", true], ["r", "CL", true], ["r", "LPm", false]]
    },
    {
      id: "sorites",
      title: "Граница кучи",
      mode: "theory",
      tag: "теория",
      lesson: "Цепочка «на зерно меньше — тоже куча» несовместна с тем, что одно зерно — не куча. В K3 у такой теории нет моделей. В LPm каждая минимальная модель пресыщает ровно одно звено цепочки — это и есть граница: куча и не куча одновременно. Где именно она проходит, логика не решает.",
      text: `название: Граница кучи
режим: теория
вступление: Сорит: тысяча зёрен — куча; убрав одно зерно, кучу не разрушишь; одно зерно — не куча.
атом h1: 1000 зёрен — куча
атом h2: 999 зёрен — куча
атом h3: 998 зёрен — куча
атом h4: 1 зерно — куча
атом q: всё на свете — куча
утв: h1
утв: h1 -> h2 -- терпимость
утв: h2 -> h3 -- терпимость
утв: h3 -> h4 -- терпимость (сжатая цепочка)
утв: ~h4 -- одно зерно — не куча
вопрос: q
вопрос: (h1 & ~h1) | (h2 & ~h2) | (h3 & ~h3) | (h4 & ~h4) -- где-то на цепочке граница пресыщена
`,
      expect: [["q", "CL", true], ["q", "K3", true], ["q", "LP", false], ["(h1 & ~h1) | (h2 & ~h2) | (h3 & ~h3) | (h4 & ~h4)", "LPm", true], ["(h2 & ~h2) | (h3 & ~h3)", "LPm", false], ["q", "LPm", false]]
    },
    {
      id: "lfi",
      title: "Помеченное непротиворечивое",
      mode: "theory",
      tag: "теория",
      lesson: "Логики формальной противоречивости (LFI1, C1) позволяют сказать о данной формуле: «она непротиворечива» — ∘d. Тогда для неё возвращается классика: дизъюнктивный силлогизм снова работает. А противоречивая теория t по-прежнему не взрывает.",
      text: `название: Помеченное непротиворечивое
режим: теория
вступление: Теория t противоречива, но данные эксперимента d надёжны, и это записано явно.
атом t: теория верна
атом d: данные эксперимента верны
атом r: прибор исправен
атом z: всё что угодно
утв: t -- теорию принимают
утв: ~t -- и отвергают
утв: d
утв: @d -- данные непротиворечивы
утв: ~d | r -- если данные верны, прибор исправен
вопрос: r
вопрос: z
`,
      expect: [["r", "LFI1", true], ["r", "C1", true], ["z", "LFI1", false], ["z", "C1", false]]
    },
    {
      id: "catuskoti",
      title: "Катушкоти",
      mode: "theory",
      tag: "теория",
      logics: ["FDE", "FDEe", "LP", "K3", "CL"],
      lesson: "Четыре угла Нагарджуны — «есть», «нет», «и есть и нет», «ни есть ни нет» — это ровно четыре значения FDE. Отрицание всех четырёх Прист (2010) понимает как пятое значение — пустоту e: она заражает всё, во что входит. Поэтому из «нирвана достигнута» не следует даже «нирвана достигнута или Татхагата существует после смерти». Сами углы выражаются предикатами статуса: T⟨A⟩, F⟨A⟩, B⟨A⟩, N⟨A⟩ и E⟨A⟩ — «пусто».",
      text: `название: Катушкоти
режим: теория
вступление: «Победитель, ушедший в нирвану, не называется ни существующим, ни несуществующим; ни тем и другим, ни ни тем ни другим» (MMK XXV: 17).
атом n: нирвана достигнута
атом s: Татхагата существует после смерти
утв: n
вопрос: n | s -- добавление: в FDE проходит, в FDEφ — нет
вопрос: s | ~s -- исключённое третье
вопрос: T<s> | F<s> | B<s> | N<s> -- четыре угла: в FDE исчерпывают, в FDEφ — нет
вопрос: T<s> | F<s> | B<s> | N<s> | E<s> -- пять статусов исчерпывают и в FDEφ
вопрос: ~(B<s> & N<s>) -- углы исключают друг друга
логики: FDE FDEe LP K3 CL
`,
      expect: [
        ["n | s", "FDE", true],
        ["n | s", "FDEe", false],
        ["s | ~s", "LP", true],
        ["s | ~s", "FDE", false],
        ["T<s> | F<s> | B<s> | N<s>", "FDE", true],
        ["T<s> | F<s> | B<s> | N<s>", "FDEe", false],
        ["T<s> | F<s> | B<s> | N<s> | E<s>", "FDEe", true],
        ["~(B<s> & N<s>)", "FDEe", true]
      ]
    },
    {
      id: "electrum",
      title: "Электрум Камены",
      mode: "theory",
      tag: "теория",
      lesson: "В языке камней металл-электрум задаёт модус «и да и нет». В машине это значение b: высказывание обозначено, и его отрицание тоже, — и ничего лишнего из этого не следует.",
      text: `название: Электрум Камены
режим: теория
вступление: Кольцо в оправе из электрума: сказанное утверждается и отрицается сразу (Камена, §6.3).
атом y: камень говорит «да»
атом x: сказанное — ложь
утв: y -- золото в сплаве
утв: ~y -- серебро в сплаве
вопрос: y & ~y
вопрос: x
`,
      expect: [["x", "LP", false], ["y & ~y", "LP", true], ["x", "CL", true]]
    },
    {
      id: "database",
      title: "Противоречивая база",
      mode: "witnesses",
      tag: "свидетели",
      lesson: "Белнап строил FDE для компьютера, которому разные источники сообщают разное. Машина не выбирает, кому верить, и не впадает в тривиальность: «задержан» получает значение b, о погоде никто не сообщал — n.",
      text: `название: Противоречивая база
режим: свидетели
вступление: Две базы данных о рейсе. Как должен думать компьютер (Belnap 1977)?
атом d: рейс задержан
атом g: посадка у выхода 5
атом w: в пункте назначения туман
атом q: рейс отменён
свидетель a: база аэропорта
свидетель b: база авиакомпании
говорит a: d
говорит a: g
говорит b: ~d
говорит b: g
вопрос: d & ~d
вопрос: g
вопрос: w | ~w
вопрос: q
`
    },
    {
      id: "protocol",
      title: "Протокол свидетелей",
      mode: "witnesses",
      tag: "свидетели",
      lesson: "Яськовский предлагал читать противоречивую дискуссию так, как читал бы её беспристрастный судья: тезис принят, если его держится хотя бы один участник. Тогда «h» и «¬h» оба приняты, но «h ∧ c» не принят: никто не говорил и того, и другого.",
      text: `название: Протокол свидетелей
режим: свидетели
вступление: Трое рассказывают о вечере у Анны.
атом h: Анна была дома
атом c: Анна звонила брату
атом l: в окне горел свет
свидетель a: соседка
свидетель b: брат
свидетель v: почтальон
говорит a: h
говорит a: l
говорит b: ~h
говорит b: c
говорит v: l
говорит v: ~c
вопрос: h & c
вопрос: l
вопрос: h | c
вопрос: h & ~h
`
    },
    {
      id: "calculus",
      title: "Бесконечно малые",
      mode: "chunks",
      tag: "отсеки",
      lesson: "Brown & Priest (2004): в отсеке-источнике ε ≠ 0, и на него можно делить; в отсеке-цели ε = 0, и им можно пренебречь. Наружу просачивается только равенство для производной. Вместе отсеки противоречивы, а рассуждение — нет.",
      text: `название: Бесконечно малые
режим: отсеки
вступление: Производная x² по Лейбницу–Ньютону: ((x+ε)² − x²)/ε = 2x + ε, затем ε = 0.
атом z: ε = 0
атом v: можно делить на ε
атом r: Dx² = 2x + ε
атом d: Dx² = 2x
отсек s: Источник: ε ≠ 0
отсек t: Цель: ε = 0
в s: ~z -- бесконечно малое не равно нулю
в s: ~z -> v
в s: v -> r -- вычисление частного
в t: z -- бесконечно малым пренебрегаем
в t: r & z -> d -- подстановка ε = 0
канал s > t: литералы r
выход: t
вопрос: d
вопрос: v
`
    },
    {
      id: "bohr",
      title: "Атом Бора",
      mode: "chunks",
      tag: "отсеки",
      lesson: "Теория Бора брала у классической электродинамики радиусы орбит, но отрицала главное её следствие — излучение. Классический отсек противоречит квантовому, но в квантовый отсек переходит только радиус. Спектр выводится, коллапс атома — нет.",
      text: `название: Атом Бора
режим: отсеки
вступление: Электрон на круговой орбите по классике обязан излучать и упасть на ядро; Бор это запрещает.
атом m: электрон на круговой орбите
атом o: радиус орбиты задан кулоновской силой
атом e: электрон излучает
атом k: момент импульса квантован
атом n: уровни энергии дискретны
атом s: линии спектра Бальмера
отсек c: Классическая электродинамика
отсек q: Квантовые постулаты Бора
в c: m
в c: m -> o
в c: m -> e -- ускоренный заряд излучает
в q: k
в q: ~e -- на стационарной орбите излучения нет
в q: o & k -> n
в q: n -> s
канал c > q: литералы o
выход: q
вопрос: s
вопрос: e
`
    }
  ];

  // src/core/matrix.js
  function makeMatrix(spec) {
    const k = spec.values.length;
    const m = {
      kind: "matrix",
      id: spec.id,
      name: spec.name,
      short: spec.short || spec.id,
      note: spec.note || "",
      values: spec.values,
      glyph: spec.glyph,
      designated: spec.designated.slice(),
      isD: spec.values.map((_, i) => spec.designated.includes(i)),
      not: spec.not,
      and: spec.and,
      or: spec.or,
      oimp: spec.oimp || null,
      cons: spec.cons || null,
      top: spec.top,
      bot: spec.bot,
      k,
      source: spec.source || "",
      paraconsistent: null,
      ownImpName: spec.ownImpName || ""
    };
    const pri = { f: 0, t: 1, b: 2, n: 3, e: 4 };
    m.order = spec.values.map((_, i) => i).sort((a, b) => (pri[m.glyph[a]] ?? 5) - (pri[m.glyph[b]] ?? 5) || a - b);
    m.imp = [];
    m.iff = [];
    m.oiffT = [];
    for (let a = 0; a < k; a++) {
      m.imp[a] = [];
      m.iff[a] = [];
      m.oiffT[a] = [];
      for (let b = 0; b < k; b++) m.imp[a][b] = m.or[m.not[a]][b];
    }
    const oi = m.oimp || m.imp;
    for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) {
      m.iff[a][b] = m.and[m.imp[a][b]][m.imp[b][a]];
      m.oiffT[a][b] = m.and[oi[a][b]][oi[b][a]];
    }
    return m;
  }
  function checkMatrix(spec) {
    const errs = [];
    const k = spec.values.length;
    if (k < 2) errs.push("Нужно хотя бы два значения");
    if (!spec.designated.length) errs.push("Ни одно значение не обозначено — тогда ничего не следует ни из чего, кроме пустого");
    if (spec.designated.length === k) errs.push("Все значения обозначены — тогда всё следует из всего");
    const inRange = (v) => Number.isInteger(v) && v >= 0 && v < k;
    if (!spec.not || spec.not.length !== k || !spec.not.every(inRange)) errs.push("Таблица ¬ заполнена не до конца");
    for (const op of ["and", "or", "oimp"]) {
      const t = spec[op];
      if (!t) {
        if (op !== "oimp") errs.push("Нет таблицы " + op);
        continue;
      }
      if (t.length !== k || !t.every((r) => r.length === k && r.every(inRange))) errs.push("Таблица " + { and: "∧", or: "∨", oimp: "→" }[op] + " заполнена не до конца");
    }
    if (spec.cons && (spec.cons.length !== k || !spec.cons.every(inRange))) errs.push("Таблица ∘ заполнена не до конца");
    return errs;
  }
  function evalM(m, f, val) {
    switch (f.t) {
      case "atom":
        return val[f.n];
      case "top":
        return m.top;
      case "bot":
        return m.bot;
      case "not":
        return m.not[evalM(m, f.a, val)];
      case "cons":
        return m.cons[evalM(m, f.a, val)];
      case "and":
        return m.and[evalM(m, f.a, val)][evalM(m, f.b, val)];
      case "or":
        return m.or[evalM(m, f.a, val)][evalM(m, f.b, val)];
      case "imp":
        return m.imp[evalM(m, f.a, val)][evalM(m, f.b, val)];
      case "iff":
        return m.iff[evalM(m, f.a, val)][evalM(m, f.b, val)];
      case "oimp":
        return (m.oimp || m.imp)[evalM(m, f.a, val)][evalM(m, f.b, val)];
      case "oiff":
        return m.oiffT[evalM(m, f.a, val)][evalM(m, f.b, val)];
      default:
        throw new Error("неизвестный узел " + f.t);
    }
  }
  function compileM(m, f, index) {
    switch (f.t) {
      case "atom": {
        const i = index[f.n];
        return (v) => v[i];
      }
      case "top": {
        const c = m.top;
        return () => c;
      }
      case "bot": {
        const c = m.bot;
        return () => c;
      }
      case "not": {
        const a = compileM(m, f.a, index), t = m.not;
        return (v) => t[a(v)];
      }
      case "cons": {
        const a = compileM(m, f.a, index), t = m.cons;
        return (v) => t[a(v)];
      }
      default: {
        const a = compileM(m, f.a, index), b = compileM(m, f.b, index);
        const t = f.t === "oimp" ? m.oimp || m.imp : f.t === "oiff" ? m.oiffT : m[f.t];
        return (v) => t[a(v)][b(v)];
      }
    }
  }

  // src/core/logics.js
  var range = (k) => Array.from({ length: k }, (_, i) => i);
  var table = (k, fn) => range(k).map((a) => range(k).map((b) => fn(a, b)));
  var kleene3 = {
    values: ["0", "½", "1"],
    not: [2, 1, 0],
    and: table(3, Math.min),
    or: table(3, Math.max),
    top: 2,
    bot: 0
  };
  var FDE_LE = (a, b) => a === b || a === 0 || b === 3;
  function fdeMeet(a, b) {
    if (FDE_LE(a, b)) return a;
    if (FDE_LE(b, a)) return b;
    return 0;
  }
  function fdeJoin(a, b) {
    if (FDE_LE(a, b)) return b;
    if (FDE_LE(b, a)) return a;
    return 3;
  }
  var fde = {
    values: ["f", "n", "b", "t"],
    glyph: ["f", "n", "b", "t"],
    not: [3, 1, 2, 0],
    and: table(4, fdeMeet),
    or: table(4, fdeJoin),
    top: 3,
    bot: 0
  };
  var SPECS = {
    CL: {
      id: "CL",
      name: "Классическая логика",
      short: "CL",
      values: ["0", "1"],
      glyph: ["f", "t"],
      designated: [1],
      not: [1, 0],
      and: table(2, Math.min),
      or: table(2, Math.max),
      top: 1,
      bot: 0,
      note: "Эталон. Из противоречия здесь следует всё."
    },
    K3: {
      id: "K3",
      name: "K3 Клини",
      short: "K3",
      ...kleene3,
      glyph: ["f", "n", "t"],
      designated: [2],
      note: "Третье значение — лакуна: ни истинно, ни ложно. Взрыв остаётся, пропадает исключённое третье.",
      source: "Priest 2008, 7.3"
    },
    LP: {
      id: "LP",
      name: "LP Приста",
      short: "LP",
      ...kleene3,
      glyph: ["f", "b", "t"],
      designated: [1, 2],
      note: "Те же таблицы, что у K3, но третье значение — пресыщение: и истинно, и ложно. Взрыва нет.",
      source: "Priest 1979; 2008, 7.4"
    },
    FDE: {
      id: "FDE",
      name: "FDE Белнапа–Данна",
      short: "FDE",
      ...fde,
      designated: [2, 3],
      note: "Четыре значения: только истинно, только ложно, и то и другое, ни то ни другое. Тавтологий нет.",
      source: "Belnap 1977; Priest 2008, гл. 8; предикаты статуса — Priest 2010, §3.2"
    },
    RM3: {
      id: "RM3",
      name: "RM3",
      short: "RM3",
      ...kleene3,
      glyph: ["f", "b", "t"],
      designated: [1, 2],
      oimp: [[2, 2, 2], [0, 1, 2], [0, 0, 2]],
      ownImpName: "импликация RM3",
      note: "LP со своей импликацией →, для которой modus ponens верен.",
      source: "Priest 2008, 7.4.6"
    },
    L3: {
      id: "L3",
      name: "Ł3 Лукасевича",
      short: "Ł3",
      ...kleene3,
      glyph: ["f", "n", "t"],
      designated: [2],
      oimp: [[2, 2, 2], [1, 2, 2], [0, 1, 2]],
      ownImpName: "импликация Лукасевича",
      note: "Контраст: «третье» здесь не «оба», и противоречие по-прежнему взрывает.",
      source: "Priest 2008, 7.3.8"
    },
    LFI1: {
      id: "LFI1",
      name: "LFI1",
      short: "LFI1",
      ...kleene3,
      glyph: ["f", "b", "t"],
      designated: [1, 2],
      oimp: [[2, 2, 2], [0, 1, 2], [0, 1, 2]],
      cons: [2, 0, 2],
      ownImpName: "импликация LFI1",
      note: "Логика формальной противоречивости с табличным ∘: ∘A истинно, когда A не пресыщено. Из A, ¬A, ∘A следует всё.",
      source: "Carnielli, Marcos, de Amo 2000, §2–3 (∘ = ¬•)"
    },
    FDEe: {
      id: "FDEe",
      name: "Катушкоти: FDE с пустотой",
      short: "FDEφ",
      values: ["f", "n", "b", "t", "e"],
      glyph: ["f", "n", "b", "t", "e"],
      designated: [2, 3],
      not: [3, 1, 2, 0, 4],
      and: table(5, (a, b) => a === 4 || b === 4 ? 4 : fdeMeet(a, b)),
      or: table(5, (a, b) => a === 4 || b === 4 ? 4 : fdeJoin(a, b)),
      top: 3,
      bot: 0,
      note: "Пятое значение e — «ни один из четырёх углов» (пустота): входит e — выходит e. Углы выражаются предикатами статуса T⟨A⟩, F⟨A⟩, B⟨A⟩, N⟨A⟩, E⟨A⟩.",
      source: "Priest 2010, 4.2"
    }
  };
  var MATRIX = {};
  for (const id in SPECS) MATRIX[id] = makeMatrix(SPECS[id]);
  var LOGIC_ORDER = ["CL", "K3", "LP", "FDE", "RM3", "L3", "LPm", "LFI1", "C1", "D2", "FDEe"];
  var EXTRA = {
    LPm: {
      id: "LPm",
      name: "LPm — минимально противоречивое LP",
      short: "LPm",
      kind: "lpm",
      note: "Берутся только модели LP с наименьшим (по включению) набором пресыщенных атомов: противоречие держится в карантине, вне его — классика.",
      source: "Priest 1991",
      values: ["0", "½", "1"],
      glyph: ["f", "b", "t"]
    },
    C1: {
      id: "C1",
      name: "C1 да Косты",
      short: "C1",
      kind: "c1",
      note: "Двузначные оценки с особыми условиями для ¬: ¬A может быть истинно вместе с A. ∘A — сокращение ¬(A ∧ ¬A); при ∘A противоречие взрывает.",
      source: "da Costa 1974; семантика и квазиматрицы — da Costa & Alves 1977",
      values: ["0", "1", "1, ¬1"],
      glyph: ["f", "t", "b"],
      ownImpName: "импликация C1 (классическая позитивная)"
    },
    D2: {
      id: "D2",
      name: "D2 Яськовского",
      short: "D2",
      kind: "d2",
      note: "Дискуссивная логика: тезис принят, если его держится хотя бы один участник. Своя импликация — дискуссивная: «если кто-то утверждает A, то B».",
      source: "Jaśkowski 1948",
      values: ["0", "1"],
      glyph: ["f", "t"],
      ownImpName: "дискуссивная импликация Cd"
    }
  };
  function logicInfo(id) {
    return MATRIX[id] || EXTRA[id] || null;
  }

  // src/core/entail.js
  var LIMIT = 2e7;
  var TooBig = class extends Error {
    constructor(n, k) {
      super("Слишком много атомов: " + n + " (оценок " + k + "^" + n + ")");
      this.n = n;
      this.k = k;
    }
  };
  function lowerStatus(m, formulas) {
    const pseudo = [];
    const byName = /* @__PURE__ */ new Map();
    const prim = (s2, a) => {
      const node = { t: "st", s: s2, a };
      const name = show(node);
      if (!byName.has(name)) {
        byName.set(name, true);
        pseudo.push({ name, s: s2, arg: a });
      }
      return { t: "atom", n: name };
    };
    const go = (f) => {
      if (f.t === "st") {
        const a = go(f.a);
        const tr = () => prim("Tr", a), fa = () => prim("Tr", Not(a));
        switch (f.s) {
          case "Tr":
            return tr();
          case "Fa":
            return fa();
          case "T":
            return And(tr(), Not(fa()));
          case "F":
            return And(Not(tr()), fa());
          case "B":
            return And(tr(), fa());
          case "N":
            return m.glyph.includes("e") ? And(And(Not(tr()), Not(fa())), Not(prim("E", a))) : And(Not(tr()), Not(fa()));
          case "E":
            return prim("E", a);
        }
      }
      if (!f.a) return f;
      return { ...f, a: go(f.a), b: f.b && go(f.b) };
    };
    const out = formulas.map((f) => f && hasStatus(f) ? go(f) : f);
    return { formulas: out, pseudo };
  }
  function prepare(m, premises0, conclusion0) {
    const low = lowerStatus(m, conclusion0 ? premises0.concat([conclusion0]) : premises0);
    const premises = conclusion0 ? low.formulas.slice(0, -1) : low.formulas;
    const conclusion = conclusion0 ? low.formulas[low.formulas.length - 1] : null;
    const pseudoNames = new Set(low.pseudo.map((x) => x.name));
    const all = conclusion ? premises.concat([conclusion]) : premises.slice();
    const freq = /* @__PURE__ */ new Map();
    for (const f of all) for (const a of atomsOf(f)) freq.set(a, (freq.get(a) || 0) + 1);
    const real = atomsOfAll(all.concat(low.pseudo.map((x) => x.arg))).filter((a) => !pseudoNames.has(a)).sort((x, y) => (freq.get(y) || 0) - (freq.get(x) || 0) || (x < y ? -1 : 1));
    const atoms = real.concat(low.pseudo.map((x) => x.name));
    if (Math.pow(m.k, real.length) * Math.pow(2, low.pseudo.length) > LIMIT) throw new TooBig(atoms.length, m.k);
    const index = Object.fromEntries(atoms.map((a, i) => [a, i]));
    const domains = atoms.map(() => null);
    const g = (x) => m.glyph.indexOf(x);
    low.pseudo.forEach((ps) => {
      const fn = compileM(m, ps.arg, index);
      const d = index[ps.name];
      if (ps.s === "Tr") {
        const yes = [g("t"), g("b")].filter((x) => x >= 0), no = [g("f")];
        domains[d] = (v) => m.isD[fn(v)] ? yes : no;
      } else {
        const isE = [g("t")], notE = [g("f"), g("b")].filter((x) => x >= 0);
        domains[d] = (v) => m.glyph[fn(v)] === "e" ? isE : notE;
      }
    });
    const at = (f) => {
      let d = -1;
      for (const a of atomsOf(f)) d = Math.max(d, index[a]);
      return d;
    };
    const checks = atoms.map(() => []);
    const ground = [];
    premises.forEach((f, i) => {
      const item = { fn: compileM(m, f, index), premise: true, i };
      const d = at(f);
      if (d < 0) ground.push(item);
      else checks[d].push(item);
    });
    if (conclusion) {
      const item = { fn: compileM(m, conclusion, index), premise: false };
      const d = at(conclusion);
      if (d < 0) ground.push(item);
      else checks[d].push(item);
    }
    return { atoms, index, checks, ground, domains };
  }
  function search(m, premises, conclusion, visit) {
    const { atoms, checks, ground, domains } = prepare(m, premises, conclusion);
    const ok = (item, v2) => m.isD[item.fn(v2)] === item.premise;
    const v = new Array(atoms.length).fill(0);
    for (const it of ground) if (!ok(it, v)) return { atoms, stopped: false };
    const n = atoms.length;
    let stopped = false;
    function rec(d) {
      if (d === n) {
        if (visit(v)) stopped = true;
        return;
      }
      const dom = domains[d] ? domains[d](v) : null;
      const count = dom ? dom.length : m.k;
      for (let j = 0; j < count && !stopped; j++) {
        v[d] = dom ? dom[j] : m.order[j];
        let good = true;
        for (const it of checks[d]) if (!ok(it, v)) {
          good = false;
          break;
        }
        if (good) rec(d + 1);
      }
    }
    rec(0);
    return { atoms, stopped };
  }
  var toVal = (atoms, arr) => Object.fromEntries(atoms.map((a, i) => [a, arr[i]]));
  function unsupported(m, formulas) {
    const used = /* @__PURE__ */ new Set();
    for (const f of formulas) connectivesOf(f, used);
    if (used.has("cons") && !m.cons) return "в " + m.short + " нет связки ∘";
    if (used.has("st") && !(m.glyph.includes("b") && m.glyph.includes("n"))) return "предикаты статуса определены только в FDE и FDEφ (Priest 2010)";
    return null;
  }
  function entailsM(m, premises, conclusion) {
    const bad = unsupported(m, conclusion ? premises.concat([conclusion]) : premises);
    if (bad) return { na: bad };
    let counter = null;
    const { atoms } = search(m, premises, conclusion, (v) => {
      counter = v.slice();
      return true;
    });
    return counter ? { valid: false, counter: toVal(atoms, counter) } : { valid: true };
  }
  function satisfiable(m, formulas) {
    let found = null;
    const { atoms } = search(m, formulas, null, (v) => {
      found = v.slice();
      return true;
    });
    return found ? toVal(atoms, found) : null;
  }

  // src/core/lpm.js
  var LP = MATRIX.LP;
  var GLUT = 1;
  function minimalModels(premises, extraAtoms) {
    const pad = extraAtoms.map((a) => Or(A(a), Not(A(a))));
    const models = [];
    const { atoms } = search(LP, premises.concat(pad), null, (v) => {
      models.push(v.slice());
      return false;
    });
    const masks = models.map((v) => v.reduce((m, x, i) => x === GLUT ? m | 1 << i : m, 0));
    const uniq = [...new Set(masks)];
    const minimal = uniq.filter((m) => !uniq.some((o) => o !== m && (o & m) === o));
    const minSet = new Set(minimal);
    return { atoms, models, masks, minimal, minSet };
  }
  function entailsLPm(premises, conclusion) {
    const bad = unsupported(LP, premises.concat(conclusion ? [conclusion] : []));
    if (bad) return { na: bad };
    const extra = atomsOfAll(conclusion ? [conclusion] : []);
    const mm = minimalModels(premises, extra);
    if (mm.atoms.length > 24) return { na: "слишком много атомов для LPm" };
    const index = Object.fromEntries(mm.atoms.map((a, i) => [a, i]));
    const fn = conclusion ? compileM(LP, conclusion, index) : null;
    for (let i = 0; i < mm.models.length; i++) {
      if (!mm.minSet.has(mm.masks[i])) continue;
      if (fn && !LP.isD[fn(mm.models[i])]) {
        return { valid: false, counter: Object.fromEntries(mm.atoms.map((a, j) => [a, mm.models[i][j]])), quarantine: quarantine(mm) };
      }
    }
    return { valid: true, quarantine: quarantine(mm) };
  }
  function quarantine(mm) {
    return mm.minimal.map((m) => mm.atoms.filter((_, i) => m & 1 << i));
  }
  function lpmModels(premises, extraAtoms = []) {
    const mm = minimalModels(premises, extraAtoms);
    const list = [];
    for (let i = 0; i < mm.models.length; i++) if (mm.minSet.has(mm.masks[i])) list.push(mm.models[i]);
    return { atoms: mm.atoms, list, quarantine: quarantine(mm) };
  }

  // src/core/c1.js
  var TOP_ATOM = "__top";
  var TOP = { t: "cimp", a: { t: "atom", n: TOP_ATOM }, b: { t: "atom", n: TOP_ATOM } };
  var circ = (a) => Not(And(a, Not(a)));
  function toC1(f) {
    switch (f.t) {
      case "atom":
        return f;
      case "top":
        return TOP;
      case "bot":
        return And(Not(TOP), circ(TOP));
      case "not":
        return Not(toC1(f.a));
      case "and":
      case "or":
        return { t: f.t, a: toC1(f.a), b: toC1(f.b) };
      case "cons":
        return circ(toC1(f.a));
      case "imp":
        return Or(Not(toC1(f.a)), toC1(f.b));
      case "iff": {
        const a = toC1(f.a), b = toC1(f.b);
        return And(Or(Not(a), b), Or(Not(b), a));
      }
      case "oimp":
        return { t: "cimp", a: toC1(f.a), b: toC1(f.b) };
      case "oiff": {
        const a = toC1(f.a), b = toC1(f.b);
        return And({ t: "cimp", a, b }, { t: "cimp", a: b, b: a });
      }
      default:
        throw new Error("C1: связка " + f.t + " не определена");
    }
  }
  var k1 = (f) => f.t === "cimp" ? "(" + k1(f.a) + " => " + k1(f.b) + ")" : f.t === "atom" ? f.n : f.t === "not" ? "~" + k1(f.a) : "(" + k1(f.a) + (f.t === "and" ? " & " : " | ") + k1(f.b) + ")";
  var sizeOf = (f) => 1 + (f.a ? sizeOf(f.a) : 0) + (f.b ? sizeOf(f.b) : 0);
  function quasiNodes(F) {
    const map = /* @__PURE__ */ new Map();
    const add = (f) => {
      const k = k1(f);
      if (!map.has(k)) map.set(k, { f, k });
      return map.get(k);
    };
    (function walk(f) {
      add(f);
      if (f.a) walk(f.a);
      if (f.b) walk(f.b);
    })(F);
    const rootK = k1(F);
    for (const n of [...map.values()]) if (n.k !== rootK) add(Not(n.f));
    const nodes = [...map.values()].sort((x, y) => sizeOf(x.f) - sizeOf(y.f));
    nodes.forEach((n, i) => {
      n.i = i;
    });
    const idx2 = (f) => {
      const n = map.get(k1(f));
      return n ? n.i : -1;
    };
    for (const n of nodes) {
      const f = n.f;
      if (f.a) n.ia = idx2(f.a);
      if (f.b) n.ib = idx2(f.b);
      if (f.t === "not") {
        const x = f.a;
        if (x.t === "not") {
          n.kind = "nn";
          n.iB = idx2(x.a);
          n.iNB = idx2(x);
        } else if (x.t === "atom") n.kind = "na";
        else {
          const contra = x.t === "and" && (x.b.t === "not" && k1(x.b.a) === k1(x.a) || x.a.t === "not" && k1(x.a.a) === k1(x.b));
          n.kind = contra ? "ncontra" : "nbin";
          n.iB = idx2(x.a);
          n.iNB = idx2(Not(x.a));
          n.iC = idx2(x.b);
          n.iNC = idx2(Not(x.b));
        }
      }
    }
    return { nodes, root: map.get(rootK).i };
  }
  function quasiLines(F, wantRoot, visit) {
    const { nodes, root } = quasiNodes(F);
    const v = new Array(nodes.length).fill(-1);
    let stopped = false;
    const glut = (i, j) => i >= 0 && j >= 0 && v[i] === 1 && v[j] === 1;
    function choices(n) {
      const f = n.f;
      switch (f.t) {
        case "atom":
          return f.n === TOP_ATOM ? [0, 1] : [0, 1];
        case "and":
          return [v[n.ia] & v[n.ib]];
        case "or":
          return [v[n.ia] | v[n.ib]];
        case "cimp":
          return [v[n.ia] === 0 || v[n.ib] === 1 ? 1 : 0];
        case "not": {
          if (v[n.ia] === 0) return [1];
          if (n.kind === "na") return [0, 1];
          if (n.kind === "nn") return v[n.iB] === v[n.iNB] ? [0, 1] : [0];
          if (n.kind === "ncontra") return [0];
          return glut(n.iB, n.iNB) || glut(n.iC, n.iNC) ? [0, 1] : [0];
        }
        default:
          throw new Error(f.t);
      }
    }
    function rec(d) {
      if (stopped) return;
      if (d === nodes.length) {
        if (wantRoot === null || v[root] === wantRoot) {
          if (visit(v, nodes)) stopped = true;
        }
        return;
      }
      for (const x of choices(nodes[d])) {
        v[d] = x;
        rec(d + 1);
        if (stopped) return;
      }
      v[d] = -1;
    }
    rec(0);
    return { nodes, root };
  }
  var conj = (list) => list.length ? list.reduce((a, b) => And(a, b)) : TOP;
  function c1Search(premises, conclusion, visit) {
    const P = premises.map(toC1);
    if (conclusion) return quasiLines({ t: "cimp", a: conj(P), b: toC1(conclusion) }, 0, visit);
    return quasiLines(conj(P), 1, visit);
  }
  function entailsC1(premises, conclusion) {
    let counter = null;
    c1Search(premises, conclusion, (v, nodes) => {
      counter = c1Display(v, nodes);
      return true;
    });
    return counter ? { valid: false, counter } : { valid: true };
  }
  function c1Display(v, nodes) {
    const val = {}, neg = {};
    for (const n of nodes) {
      if (n.f.t === "atom" && n.f.n !== TOP_ATOM) val[n.f.n] = v[n.i];
      if (n.f.t === "not" && n.f.a.t === "atom") neg[n.f.a.n] = v[n.i];
    }
    const out = {};
    for (const a in val) out[a] = val[a] === 0 ? 0 : neg[a] === 1 ? 2 : 1;
    return out;
  }

  // src/core/d2.js
  var D2_ATOM_LIMIT = 14;
  function modalArgs(f, acc = /* @__PURE__ */ new Map()) {
    if (f.t === "oimp") acc.set(key(f.a), f.a);
    if (f.t === "oiff") {
      acc.set(key(f.a), f.a);
      acc.set(key(f.b), f.b);
    }
    if (f.a) modalArgs(f.a, acc);
    if (f.b) modalArgs(f.b, acc);
    return acc;
  }
  function evalD2(f, v, g) {
    switch (f.t) {
      case "atom":
        return v[f.n];
      case "top":
        return 1;
      case "bot":
        return 0;
      case "not":
        return 1 - evalD2(f.a, v, g);
      case "and":
        return evalD2(f.a, v, g) & evalD2(f.b, v, g);
      case "or":
        return evalD2(f.a, v, g) | evalD2(f.b, v, g);
      case "imp":
        return 1 - evalD2(f.a, v, g) | evalD2(f.b, v, g);
      case "iff":
        return evalD2(f.a, v, g) === evalD2(f.b, v, g) ? 1 : 0;
      case "oimp":
        return 1 - g.get(key(f.a)) | evalD2(f.b, v, g);
      case "oiff": {
        const pa = g.get(key(f.a)), pb = g.get(key(f.b));
        return (1 - pa | evalD2(f.b, v, g)) & (1 - pb | pa);
      }
      default:
        throw new Error("D2: связка " + f.t + " не определена");
    }
  }
  function hasCons2(f) {
    return f.t === "cons" || f.a && hasCons2(f.a) || f.b && hasCons2(f.b);
  }
  function valuations(atoms) {
    const out = [];
    const n = atoms.length;
    for (let m = 0; m < 1 << n; m++) {
      const v = {};
      atoms.forEach((a, i) => {
        v[a] = m >> i & 1;
      });
      out.push(v);
    }
    return out;
  }
  function guesses(M) {
    const keys = [...M.keys()];
    const out = [];
    for (let m = 0; m < 1 << keys.length; m++) {
      const g = /* @__PURE__ */ new Map();
      keys.forEach((k, i) => g.set(k, m >> i & 1));
      out.push(g);
    }
    return out;
  }
  function entailsD2(premises, conclusion) {
    const all = conclusion ? premises.concat([conclusion]) : premises;
    if (all.some(hasCons2)) return { na: "в D2 нет связки ∘" };
    const atoms = atomsOfAll(all);
    if (atoms.length > D2_ATOM_LIMIT) return { na: "слишком много атомов для D2" };
    const M = /* @__PURE__ */ new Map();
    for (const f of all) modalArgs(f, M);
    if (M.size > 10) return { na: "слишком много дискуссивных импликаций" };
    const V = valuations(atoms);
    for (const g of guesses(M)) {
      const zeros = [...M].filter(([k]) => g.get(k) === 0).map(([, f]) => f);
      const ones = [...M].filter(([k]) => g.get(k) === 1).map(([, f]) => f);
      const Vg = V.filter((v) => zeros.every((f) => evalD2(f, v, g) === 0) && (!conclusion || evalD2(conclusion, v, g) === 0));
      if (!Vg.length) continue;
      const worlds = [];
      let ok = true;
      for (const f of ones.concat(premises)) {
        const w = Vg.find((v) => evalD2(f, v, g) === 1);
        if (!w) {
          ok = false;
          break;
        }
        if (!worlds.includes(w)) worlds.push(w);
      }
      if (!ok) continue;
      if (!worlds.length) worlds.push(Vg[0]);
      return { valid: false, worlds, atoms };
    }
    return { valid: true };
  }
  function discussionAccepts(witnessSets2, query) {
    const all = witnessSets2.flat().concat([query]);
    if (all.some(hasCons2)) return { na: "в D2 нет связки ∘" };
    const atoms = atomsOfAll(all);
    if (atoms.length > D2_ATOM_LIMIT) return { na: "слишком много атомов" };
    const M = /* @__PURE__ */ new Map();
    for (const f of all) modalArgs(f, M);
    const V = valuations(atoms);
    const Mk = [...M];
    for (const g of guesses(M)) {
      const zeros = Mk.filter(([k]) => g.get(k) === 0).map(([, f]) => f);
      const ones = Mk.filter(([k]) => g.get(k) === 1).map(([, f]) => f);
      const opts = witnessSets2.map((S2) => {
        const byMask = /* @__PURE__ */ new Map();
        for (const v of V) {
          if (!S2.every((f) => evalD2(f, v, g) === 1)) continue;
          if (evalD2(query, v, g) === 1) continue;
          if (!zeros.every((f) => evalD2(f, v, g) === 0)) continue;
          let mask = 0;
          ones.forEach((f, i) => {
            if (evalD2(f, v, g) === 1) mask |= 1 << i;
          });
          if (!byMask.has(mask)) byMask.set(mask, v);
        }
        return [...byMask];
      });
      if (opts.some((o) => !o.length)) continue;
      const full = (1 << ones.length) - 1;
      const pick = [];
      const rec = (i, acc) => {
        if (i === opts.length) return acc === full;
        for (const [mask, v] of opts[i]) {
          pick[i] = v;
          if (rec(i + 1, acc | mask)) return true;
        }
        return false;
      };
      if (rec(0, 0)) return { accepted: false, worlds: pick.slice(), atoms };
    }
    return { accepted: true };
  }
  function witnessConsistent(S2) {
    const atoms = atomsOfAll(S2);
    if (atoms.length > 20) return null;
    const g = /* @__PURE__ */ new Map();
    const M = /* @__PURE__ */ new Map();
    for (const f of S2) modalArgs(f, M);
    for (const k of M.keys()) g.set(k, 1);
    return valuations(atoms).some((v) => S2.every((f) => evalD2(f, v, g) === 1));
  }

  // src/data/rules.js
  var RULES = [
    { id: "explosion", name: "Взрыв", latin: "ex contradictione quodlibet", prem: ["p", "~p"], concl: "q", note: "Из противоречия следует что угодно." },
    { id: "explosion1", name: "Взрыв из конъюнкции", prem: ["p & ~p"], concl: "q", note: "То же, но противоречие одной формулой." },
    { id: "lem", name: "Исключённое третье", prem: [], concl: "p | ~p", note: "Тавтология классики." },
    { id: "lnc", name: "Закон противоречия", prem: [], concl: "~(p & ~p)", note: "Не бывает A и не-A — как теорема." },
    { id: "id", name: "Тождество", prem: [], concl: "p -> p", note: "Материальная импликация A ⊃ A." },
    { id: "oid", name: "Тождество своей импликации", prem: [], concl: "p => p", note: "A → A для своей импликации логики." },
    { id: "mp", name: "Modus ponens", prem: ["p", "p -> q"], concl: "q", note: "Для материальной импликации." },
    { id: "omp", name: "Modus ponens своей импликации", prem: ["p", "p => q"], concl: "q", note: "Для своей импликации логики." },
    { id: "mt", name: "Modus tollens", prem: ["p -> q", "~q"], concl: "~p" },
    { id: "ds", name: "Дизъюнктивный силлогизм", prem: ["p | q", "~p"], concl: "q", note: "Главная жертва параконсистентности." },
    { id: "dne", name: "Снятие двойного отрицания", prem: ["~~p"], concl: "p" },
    { id: "dni", name: "Введение двойного отрицания", prem: ["p"], concl: "~~p" },
    { id: "dm1", name: "Де Морган (¬∧)", prem: ["~(p & q)"], concl: "~p | ~q" },
    { id: "dm2", name: "Де Морган (¬∨)", prem: ["~(p | q)"], concl: "~p & ~q" },
    { id: "contra", name: "Контрапозиция", prem: ["p -> q"], concl: "~q -> ~p" },
    { id: "add", name: "Добавление", prem: ["p"], concl: "p | q", note: "В катушкоти не проходит: пустота заразна." },
    { id: "simp", name: "Упрощение", prem: ["p & q"], concl: "p" },
    { id: "adj", name: "Соединение", prem: ["p", "q"], concl: "p & q", note: "В D2 не проходит: разные участники." },
    { id: "trans", name: "Транзитивность", prem: ["p -> q", "q -> r"], concl: "p -> r" },
    { id: "otrans", name: "Транзитивность своей импликации", prem: ["p => q", "q => r"], concl: "p => r" },
    { id: "vq", name: "Verum ex quodlibet", prem: ["q"], concl: "p | ~p", note: "Тавтология следует из чего угодно." },
    { id: "cexp", name: "Взрыв при непротиворечивости", prem: ["p", "~p", "@p"], concl: "q", note: "Логики формальной противоречивости: взрыв возвращается, если A помечено как непротиворечивое." },
    { id: "koti4", name: "Четыре угла исчерпывают", prem: [], concl: "T<p> | F<p> | B<p> | N<p>", note: "Катушкоти: C1 у Приста (2010). В FDEφ — нет: есть ещё пустота." },
    { id: "koti5", name: "Пять статусов исчерпывают", prem: [], concl: "T<p> | F<p> | B<p> | N<p> | E<p>", note: "E1 у Приста (2010)." },
    { id: "tschema", name: "T-схема", prem: ["p"], concl: "Tr<p>", note: "Из A следует «A истинно»." },
    { id: "tcontra", name: "Контрапозиция T-схемы", prem: ["~p"], concl: "~Tr<p>", note: "Прист её не принимает: иначе углы сливаются." },
    { id: "dsc", name: "Силлогизм при непротиворечивости", prem: ["p | q", "~p", "@p"], concl: "q", note: "Восстановление классики через ∘." }
  ];

  // src/core/tableau.js
  var TABLEAU_LOGICS = ["FDE", "K3", "LP"];
  function rewrite(f) {
    switch (f.t) {
      case "oimp":
        return { t: "imp", a: rewrite(f.a), b: rewrite(f.b) };
      case "oiff":
        return { t: "iff", a: rewrite(f.a), b: rewrite(f.b) };
      default:
        return f.a ? { ...f, a: rewrite(f.a), b: f.b && rewrite(f.b) } : f;
    }
  }
  function rule(f, s2) {
    const pos = s2 === "+";
    if (f.t === "and") return pos ? { kind: "seq", out: [[f.a, "+"], [f.b, "+"]], name: "∧+" } : { kind: "split", out: [[[f.a, "−"]], [[f.b, "−"]]], name: "∧−" };
    if (f.t === "or") return pos ? { kind: "split", out: [[[f.a, "+"]], [[f.b, "+"]]], name: "∨+" } : { kind: "seq", out: [[f.a, "−"], [f.b, "−"]], name: "∨−" };
    if (f.t === "not") {
      const g = f.a;
      if (g.t === "not") return { kind: "seq", out: [[g.a, s2]], name: "¬¬" };
      if (g.t === "and") return { kind: "seq", out: [[Or(Not(g.a), Not(g.b)), s2]], name: "¬∧" };
      if (g.t === "or") return { kind: "seq", out: [[And(Not(g.a), Not(g.b)), s2]], name: "¬∨" };
    }
    return null;
  }
  function closes(logic, branchLits, f, s2) {
    const k = key(f);
    const e = branchLits.get(k) || {};
    if (s2 === "+" && e.minus) return "A+ / A−";
    if (s2 === "−" && e.plus) return "A+ / A−";
    if (f.t === "top" && s2 === "−") return "⊤−";
    if (f.t === "bot" && s2 === "+") return "⊥+";
    if (f.t === "not" && f.a.t === "top" && s2 === "+") return "¬⊤+";
    if (f.t === "not" && f.a.t === "bot" && s2 === "−") return "¬⊥−";
    if (logic === "K3" && s2 === "+") {
      const other = f.t === "not" ? key(f.a) : key(Not(f));
      if ((branchLits.get(other) || {}).plus) return "A+ / ¬A+ (K3)";
    }
    if (logic === "LP" && s2 === "−") {
      const other = f.t === "not" ? key(f.a) : key(Not(f));
      if ((branchLits.get(other) || {}).minus) return "A− / ¬A− (LP)";
    }
    return null;
  }
  var nid = 0;
  function buildTableau(logic, premises, conclusion, maxNodes = 600, stopOnOpen = false) {
    nid = 0;
    const init2 = premises.map((p) => [rewrite(toNNFBase(rewrite(p))), "+"]);
    if (conclusion) init2.push([rewrite(toNNFBase(rewrite(conclusion))), "−"]);
    const root = { id: nid++, f: null, s: null, children: [] };
    let count = 0;
    let overflow = false;
    function addChain(parent, items, branch, ruleName2, fromId) {
      let tip = parent;
      for (const [f, s2] of items) {
        const node = { id: nid++, f, s: s2, rule: ruleName2, from: fromId, children: [], closed: null };
        count++;
        tip.children.push(node);
        tip = node;
        const reason = closes(logic, branch.lits, f, s2);
        const k = key(f);
        const e = branch.lits.get(k) || {};
        branch.lits.set(k, s2 === "+" ? { ...e, plus: true } : { ...e, minus: true });
        if (rule(f, s2)) branch.todo.push([f, s2, node.id]);
        if (reason) {
          node.closed = reason;
          return { tip, closed: true };
        }
      }
      return { tip, closed: false };
    }
    const branches = [];
    const start = { todo: [], lits: /* @__PURE__ */ new Map() };
    const r0 = addChain(root, init2, start, "посылка", null);
    const work = r0.closed ? [] : [{ ...start, tip: r0.tip }];
    while (work.length) {
      if (count > maxNodes) {
        overflow = true;
        break;
      }
      const b = work.pop();
      let idx2 = b.todo.findIndex(([f2, s3]) => rule(f2, s3).kind === "seq");
      if (idx2 < 0) idx2 = 0;
      if (!b.todo.length) {
        b.tip.open = true;
        branches.push(b);
        if (stopOnOpen) break;
        continue;
      }
      const [f, s2, id] = b.todo.splice(idx2, 1)[0];
      const r = rule(f, s2);
      if (r.kind === "seq") {
        const res = addChain(b.tip, r.out, b, r.name, id);
        if (!res.closed) work.push({ ...b, tip: res.tip });
      } else {
        for (let i = r.out.length - 1; i >= 0; i--) {
          const nb = { todo: b.todo.slice(), lits: new Map(b.lits) };
          const res = addChain(b.tip, r.out[i], nb, r.name, id);
          if (!res.closed) work.push({ ...nb, tip: res.tip });
        }
      }
    }
    const openBranches = branches.map((b) => counterFromLits(b.lits));
    const model = openBranches.length ? concreteModel(logic, openBranches, premises, conclusion) : null;
    return { root, open: openBranches, model, valid: !overflow && openBranches.length === 0, overflow: overflow && openBranches.length === 0, size: count };
  }
  function counterFromLits(lits) {
    const tr = /* @__PURE__ */ new Set(), fa = /* @__PURE__ */ new Set(), seen = /* @__PURE__ */ new Set();
    for (const [k, e] of lits) {
      if (/^[a-z][a-z0-9_]*$/.test(k)) {
        seen.add(k);
        if (e.plus) tr.add(k);
      }
      const m = /^~([a-z][a-z0-9_]*)$/.exec(k);
      if (m) {
        seen.add(m[1]);
        if (e.plus) fa.add(m[1]);
      }
    }
    const out = {};
    for (const a of seen) out[a] = tr.has(a) && fa.has(a) ? "b" : tr.has(a) ? "t" : fa.has(a) ? "f" : "n";
    return out;
  }
  var GLYPH_TO_VAL = { FDE: { f: 0, n: 1, b: 2, t: 3 }, K3: { f: 0, n: 1, t: 2 }, LP: { f: 0, b: 1, t: 2 } };
  function concreteModel(logic, open, premises, conclusion) {
    const m = MATRIX[logic], map = GLYPH_TO_VAL[logic];
    const atoms = atomsOfAll(conclusion ? premises.concat([conclusion]) : premises);
    const good = (val) => premises.every((f) => m.isD[evalM(m, f, val)]) && (!conclusion || !m.isD[evalM(m, conclusion, val)]);
    for (const o of open) {
      const val = {}, loose = [];
      for (const a of atoms) {
        const g = o[a] || "n";
        if (map[g] === void 0) loose.push(a);
        else val[a] = map[g];
      }
      const opts = Object.values(map);
      const rec = (i) => {
        if (i === loose.length) return good(val);
        for (const x of opts) {
          val[loose[i]] = x;
          if (rec(i + 1)) return true;
        }
        return false;
      };
      if (loose.length <= 8 && rec(0)) return { ...val };
    }
    return null;
  }

  // src/core/engine.js
  function entails(id, premises, conclusion, userLogics = {}) {
    try {
      const m = MATRIX[id] || userLogics[id];
      if (m) return entailsM(m, premises, conclusion);
      if (id === "LPm") return entailsLPm(premises, conclusion);
      if ((id === "C1" || id === "D2") && premises.concat(conclusion ? [conclusion] : []).some(hasStatus)) return { na: "предикаты статуса определены только в FDE и FDEφ (Priest 2010)" };
      if (id === "C1") return entailsC1(premises, conclusion);
      if (id === "D2") {
        const r = entailsD2(premises, conclusion);
        return r;
      }
      return { na: "неизвестная логика " + id };
    } catch (e) {
      if (!(e instanceof TooBig)) throw e;
      const all = conclusion ? premises.concat([conclusion]) : premises;
      if (TABLEAU_LOGICS.includes(id) && conclusion && !all.some(hasCons) && !all.some(hasStatus)) {
        const t = buildTableau(id, premises, conclusion, 4e4, true);
        if (!t.overflow) return t.valid ? { valid: true, via: "tableau" } : { valid: false, counter: t.model || void 0, via: "tableau" };
      }
      return { na: "слишком много атомов (" + e.n + ")" + (TABLEAU_LOGICS.includes(id) ? ", и дерево таблиц тоже слишком велико" : "; сузьте вопрос или проверьте его в FDE, K3, LP — там решают таблицы"), big: true };
    }
  }
  function modelsOf(id, formulas, extraAtoms = [], max = 400, userLogics = {}) {
    const pad = extraAtoms.filter((a) => !atomsOfAll(formulas).includes(a)).map((a) => Or(A(a), Not(A(a))));
    try {
      const m = MATRIX[id] || userLogics[id];
      if (m) {
        const bad = unsupported(m, formulas);
        if (bad) return { na: bad };
        const list = [];
        const { atoms } = search(m, formulas, null, (v) => {
          list.push(v.slice());
          return list.length >= max;
        });
        const free = extraAtoms.filter((a) => !atoms.includes(a));
        const vals = list.map((v) => Object.fromEntries(atoms.map((a, i) => [a, v[i]])));
        return { atoms: atoms.concat(free), free, list: vals, truncated: list.length >= max };
      }
      if (id === "LPm") {
        const r = lpmModels(formulas.concat(pad), []);
        return { atoms: r.atoms, free: [], list: r.list.slice(0, max).map((v) => Object.fromEntries(r.atoms.map((a, i) => [a, v[i]]))), quarantine: r.quarantine, truncated: r.list.length > max };
      }
      if (id === "C1" && formulas.some(hasStatus)) return { na: "предикаты статуса определены только в FDE и FDEφ" };
      if (id === "C1") {
        const list = [];
        const seen = /* @__PURE__ */ new Set();
        c1Search(formulas.concat(pad), null, (v, nodes) => {
          const d = c1Display(v, nodes);
          const k = JSON.stringify(d);
          if (!seen.has(k)) {
            seen.add(k);
            list.push(d);
          }
          return list.length >= max;
        });
        const atoms = atomsOfAll(formulas.concat(pad));
        return { atoms, free: [], list, truncated: list.length >= max };
      }
      return { na: "для этой логики модели показываются мирами (см. D2)" };
    } catch (e) {
      if (e instanceof TooBig) return { na: "слишком много атомов (" + e.n + ")" };
      throw e;
    }
  }
  function atlas(ids, userLogics = {}) {
    const rows = [];
    for (const r of RULES) {
      const prem = r.prem.map(parseFormula), concl = parseFormula(r.concl);
      const cells = {};
      for (const id of ids) cells[id] = entails(id, prem, concl, userLogics);
      rows.push({ rule: r, prem, concl, cells });
    }
    return rows;
  }
  function profile(id, userLogics = {}) {
    const P = (s2) => parseFormula(s2);
    const ent = (pr, c) => entails(id, pr.map(P), P(c), userLogics);
    const explosion = ent(["p", "~p"], "q");
    const lem = ent([], "p | ~p");
    const mp = ent(["p", "p -> q"], "q");
    const omp = ent(["p", "p => q"], "q");
    const ds = ent(["p | q", "~p"], "q");
    return {
      paraconsistent: explosion.na ? null : !explosion.valid,
      lem: lem.na ? null : lem.valid,
      mp: mp.na ? null : mp.valid,
      omp: omp.na ? null : omp.valid,
      ds: ds.na ? null : ds.valid,
      explosion,
      lemR: lem,
      mpR: mp
    };
  }
  function candidateLanguage(formulas, queries = []) {
    const atoms = atomsOfAll(formulas.concat(queries));
    const map = /* @__PURE__ */ new Map();
    const put = (f, group, kind) => {
      const k = key(f);
      if (!map.has(k)) map.set(k, { f, k, group, kind });
    };
    for (const a of atoms) {
      put(A(a), a, "lit");
      put(Not(A(a)), a, "lit");
    }
    for (const f of formulas.concat(queries)) for (const [, g] of subformulas(f)) put(g, firstAtom(g) || "·", "sub");
    for (const a of atoms) put(And(A(a), Not(A(a))), a, "contra");
    if (atoms.length <= 10) {
      for (let i = 0; i < atoms.length; i++) for (let j = i + 1; j < atoms.length; j++) {
        for (const x of [A(atoms[i]), Not(A(atoms[i]))]) for (const y of [A(atoms[j]), Not(A(atoms[j]))]) put(And(x, y), atoms[i], "pair");
      }
    }
    return { atoms, stars: [...map.values()] };
  }
  function firstAtom(f) {
    const s2 = atomsOfAll([f]);
    return s2[0];
  }
  var SKY_LIMITS = { C1: 8, LPm: 11, D2: 12 };
  function sky(ids, formulas, queries = [], userLogics = {}, budgetMs = 6e3) {
    const lang = candidateLanguage(formulas, queries);
    const lit = {};
    const t0 = Date.now();
    for (const id of ids) {
      const m = MATRIX[id] || userLogics[id];
      if (SKY_LIMITS[id] && lang.atoms.length > SKY_LIMITS[id]) {
        lit[id] = { na: "небо " + id + " считается до " + SKY_LIMITS[id] + " атомов" };
        continue;
      }
      if (Date.now() - t0 > budgetMs) {
        lit[id] = { na: "не успели посчитать — слишком большое досье" };
        continue;
      }
      try {
        const statusInside = formulas.concat(lang.stars.map((st) => st.f)).some(hasStatus);
        if (m && statusInside && !unsupported(m, formulas)) {
          const res = {};
          for (const st of lang.stars) {
            const r = entails(id, formulas, st.f, userLogics);
            res[st.k] = r.na ? null : r.valid;
          }
          lit[id] = { stars: res };
        } else if (m && !unsupported(m, formulas.concat(lang.stars.map((s2) => s2.f)))) {
          const allAtoms = lang.atoms;
          const pad = allAtoms.filter((a) => !atomsOfAll(formulas).includes(a));
          const models = [];
          const base = [];
          const { atoms } = search(m, formulas, null, (v) => {
            base.push(v.slice());
            return base.length > 2e5;
          });
          if (base.length > 2e5) {
            lit[id] = { na: "слишком много моделей" };
            continue;
          }
          for (const v of base) {
            let vs = [Object.fromEntries(atoms.map((a, i) => [a, v[i]]))];
            for (const a of pad) vs = vs.flatMap((o) => Array.from({ length: m.k }, (_, x) => ({ ...o, [a]: x })));
            models.push(...vs);
            if (models.length > 4e5) break;
          }
          const res = {};
          const consistent = models.length > 0;
          for (const s2 of lang.stars) res[s2.k] = models.every((val) => m.isD[evalAt(m, s2.f, val)]);
          lit[id] = { stars: res, trivial: !consistent };
        } else if (!m) {
          const res = {};
          for (const s2 of lang.stars) {
            const r = entails(id, formulas, s2.f, userLogics);
            res[s2.k] = r.na ? null : r.valid;
          }
          lit[id] = { stars: res };
        } else lit[id] = { na: "связка ∘ не определена" };
      } catch (e) {
        if (e instanceof TooBig) lit[id] = { na: "слишком много атомов" };
        else throw e;
      }
    }
    return { ...lang, lit };
  }
  function evalAt(m, f, val) {
    return evalM(m, f, val);
  }

  // src/core/explain.js
  function brokenRule(logicId, premises, conclusion, r, userLogics = {}) {
    if (!conclusion || !r || r.valid !== false) return null;
    const pk = new Set(premises.map(key));
    const has = (f) => pk.has(key(f));
    const m = MATRIX[logicId === "LPm" ? "LP" : logicId] || userLogics[logicId];
    const val = r.counter && m && !premises.concat([conclusion]).some(hasStatus) ? r.counter : null;
    const des = (f) => {
      try {
        return val ? m.isD[evalM(m, f, val)] : null;
      } catch (e) {
        return null;
      }
    };
    const gl = (f) => {
      try {
        return val ? m.glyph[evalM(m, f, val)] : null;
      } catch (e) {
        return null;
      }
    };
    const notOf = (f) => ({ t: "not", a: f });
    for (const p of premises) {
      if (p.t === "not" && has(p.a)) return "explosion";
      if (p.t === "and" && (p.b.t === "not" && key(p.b.a) === key(p.a) || p.a.t === "not" && key(p.a.a) === key(p.b))) return "explosion1";
    }
    for (const p of premises) {
      if (p.t === "imp" && has(p.a) && key(p.b) === key(conclusion)) return "mp";
      if (p.t === "oimp" && has(p.a) && key(p.b) === key(conclusion)) return "omp";
      if (p.t === "imp" && has(notOf(p.b)) && key(conclusion) === key(notOf(p.a))) return "mt";
      if (p.t === "or" && (has(notOf(p.a)) && key(p.b) === key(conclusion) || has(notOf(p.b)) && key(p.a) === key(conclusion))) return "ds";
      if (p.t === "or" && p.a.t === "not" && has(p.a.a) && key(p.b) === key(conclusion)) return "ds";
    }
    if (conclusion.t === "or" && conclusion.b.t === "not" && key(conclusion.b.a) === key(conclusion.a)) return "lem";
    if (conclusion.t === "not" && conclusion.a.t === "and" && conclusion.a.b.t === "not" && key(conclusion.a.b.a) === key(conclusion.a.a)) return "lnc";
    if (conclusion.t === "and" && has(conclusion.a) && has(conclusion.b)) return "adj";
    if (conclusion.t === "or" && (has(conclusion.a) || has(conclusion.b)) && (gl(conclusion.a) === "e" || gl(conclusion.b) === "e")) return "add";
    if (conclusion.t === "imp" && premises.some((p) => p.t === "imp" && key(p.a) === key(conclusion.a)) && premises.some((p) => p.t === "imp" && key(p.b) === key(conclusion.b))) return "trans";
    return null;
  }
  function ruleName(id) {
    const r = RULES.find((x) => x.id === id);
    return r ? r.name : id;
  }
  function glyphOf(logicId, v, userLogics = {}) {
    const L2 = logicInfo(logicId) || userLogics[logicId];
    return L2 && L2.glyph ? L2.glyph[v] : "?";
  }
  function counterText(logicId, counter, userLogics) {
    return Object.keys(counter).filter((a) => !a.startsWith("__")).sort().map((a) => a + " = " + glyphOf(logicId, counter[a], userLogics)).join(", ");
  }
  function explain(logicId, premises, conclusion, r, opts = {}) {
    const L2 = logicInfo(logicId) || (opts.userLogics || {})[logicId];
    const name = L2 ? L2.short || L2.id : logicId;
    const lines = [];
    if (!r) return [];
    if (r.na) return [name + ": " + r.na + "."];
    if (logicId === "D2") {
      if (r.valid) {
        lines.push("В " + name + " принимается: в любой дискуссии, где каждая посылка держится хотя бы одним участником, кто-то держится и вывода.");
      } else {
        const ws = r.worlds.map((w, i) => "участник " + (i + 1) + ": " + Object.keys(w).sort().map((a) => (w[a] ? "" : "¬") + a).join(" "));
        lines.push("В " + name + " не принимается. Дискуссия-контрпример — " + ws.join("; ") + ".");
        lines.push("Каждая посылка держится кем-то, но вывода не держится никто.");
        if (opts.clValid) {
          const rule2 = brokenRule(logicId, premises, conclusion, r, opts.userLogics);
          lines.push(rule2 ? "В классике это следует. Здесь не работает правило «" + ruleName(rule2) + "» — см. атлас правил." : "В классике это следует: расходятся участники, а не логика внутри каждого.");
        }
      }
      return lines;
    }
    if (r.valid) {
      if (opts.trivial) lines.push("Посылки не имеют ни одной модели в " + name + ": теория тривиальна, из неё следует всё.");
      else if (!conclusion) lines.push("Модели есть.");
      else lines.push("Следует в " + name + ": нет оценки, где все посылки обозначены, а вывод — нет.");
      if (r.via === "tableau") lines.push("Перебор оценок здесь слишком велик — ответ дали таблицы Приста: все ветви закрыты.");
      if (logicId === "LPm" && r.quarantine && r.quarantine.length) lines.push(quarantineText(r.quarantine));
      return lines;
    }
    const c = r.counter || {};
    lines.push("Не следует в " + name + ". Контрпример: " + (counterText(logicId, c, opts.userLogics) || "любая оценка") + ".");
    const gl = Object.keys(c).filter((a) => !a.startsWith("__")).map((a) => [a, glyphOf(logicId, c[a], opts.userLogics)]);
    const gluts = gl.filter(([, g]) => g === "b").map(([a]) => a);
    const gaps = gl.filter(([, g]) => g === "n").map(([a]) => a);
    const empt = gl.filter(([, g]) => g === "e").map(([a]) => a);
    if (gluts.length) lines.push("Контрпример держится на пресыщении: " + gluts.join(", ") + (gluts.length > 1 ? " — и истинны, и ложны." : " — и истинно, и ложно.") + (logicId === "C1" ? " (В C1 это значит: истинны и само утверждение, и его отрицание.)" : ""));
    if (gaps.length) lines.push("…и на лакуне: " + gaps.join(", ") + " — ни истинно, ни ложно.");
    if (empt.length) lines.push("…и на пустоте: " + empt.join(", ") + " — значение e заражает всё, во что входит.");
    if (conclusion) lines.push("Посылки здесь обозначены, а вывод «" + show(conclusion) + "» — нет.");
    if (logicId === "LPm" && r.quarantine) lines.push(quarantineText(r.quarantine));
    if (opts.clValid && logicId !== "CL") {
      const rule2 = brokenRule(logicId, premises, conclusion, r, opts.userLogics);
      lines.push(rule2 ? "В классике это следует. Здесь не работает правило «" + ruleName(rule2) + "» — см. атлас правил." : "В классике это следует; расхождение держится на значениях контрпримера.");
    }
    if (r.via === "tableau") lines.push("Перебор оценок здесь слишком велик — ответ дали таблицы Приста.");
    return lines;
  }
  function quarantineText(q) {
    if (!q.length) return "";
    const sets = q.map((s2) => s2.length ? "{" + s2.join(", ") + "}" : "∅");
    if (sets.length === 1 && sets[0] === "∅") return "Минимальные модели классические: противоречия нет.";
    return "Карантин (минимальные наборы пресыщенных атомов): " + sets.join(" или ") + ".";
  }

  // src/core/witnesses.js
  var FDE = MATRIX.FDE;
  function belnapValues(atoms, reports) {
    const out = {};
    for (const a of atoms) {
      const yes = reports.filter((r) => r.atom === a && r.say === "yes").map((r) => r.witness);
      const no = reports.filter((r) => r.atom === a && r.say === "no").map((r) => r.witness);
      const v = yes.length && no.length ? 2 : yes.length ? 3 : no.length ? 0 : 1;
      out[a] = { value: v, yes, no };
    }
    return out;
  }
  function witnessSets(witnesses, reports, extra = []) {
    return witnesses.map((w) => {
      const S2 = [];
      for (const r of reports) if (r.witness === w.id) S2.push(r.say === "yes" ? A(r.atom) : Not(A(r.atom)));
      for (const e of extra) if (e.witness === w.id) S2.push(e.formula);
      return S2;
    });
  }
  function belnapAnswer(told, q) {
    const yes = entailsM(FDE, told, q), no = entailsM(FDE, told, Not(q));
    if (yes.na || no.na) return { na: yes.na || no.na };
    return { value: yes.valid && no.valid ? 2 : yes.valid ? 3 : no.valid ? 0 : 1, yes: yes.valid, no: no.valid };
  }
  function silencingSets(sources, q, limit = 10) {
    const n = sources.length;
    if (n > limit) return null;
    const found = [];
    for (let size = 1; size <= n; size++) {
      const rec = (start, chosen) => {
        if (chosen.length === size) {
          if (found.some((f) => f.every((x) => chosen.includes(x)))) return;
          const told = sources.filter((_, i) => !chosen.includes(i)).flatMap((x) => x.formulas);
          const r = belnapAnswer(told, q);
          if (!r.na && r.value !== 2) found.push(chosen.slice());
          return;
        }
        for (let i = start; i < n; i++) {
          chosen.push(i);
          rec(i + 1, chosen);
          chosen.pop();
        }
      };
      rec(0, []);
    }
    return found.map((f) => f.map((i) => sources[i].id));
  }

  // src/core/chunks.js
  var CL = MATRIX.CL;
  function candidates(filter, atomsAll) {
    if (filter.kind === "literals") return atomsAll.flatMap((a) => [A(a), Not(A(a))]);
    if (filter.kind === "atoms") return filter.atoms.flatMap((a) => [A(a), Not(A(a))]);
    if (filter.kind === "list") return filter.formulas;
    if (filter.kind === "positive") return atomsAll.map(A);
    return null;
  }
  function filterLabel(filter) {
    switch (filter.kind) {
      case "all":
        return "всё";
      case "literals":
        return "литералы";
      case "positive":
        return "атомы";
      case "atoms":
        return "литералы " + filter.atoms.join(", ");
      case "list":
        return filter.formulas.map((f) => show(f)).join("; ");
      default:
        return "?";
    }
  }
  function permeate(chunks, channels, maxRounds = 50) {
    const atomsAll = atomsOfAll(chunks.flatMap((c) => c.formulas).concat(channels.flatMap((ch) => ch.filter.kind === "list" ? ch.filter.formulas : [])));
    const G = new Map(chunks.map((c) => [c.id, new Map(c.formulas.map((f) => [key(f), f]))]));
    const origin = new Map(chunks.map((c) => [c.id, new Map(c.formulas.map((f) => [key(f), "своё"]))]));
    const rounds = [];
    const consistent = (id) => satisfiable(CL, [...G.get(id).values()]) !== null;
    for (let r = 0; r < maxRounds; r++) {
      const flows = [];
      const snapshot = new Map([...G].map(([id, m]) => [id, [...m.values()]]));
      const incons = new Map([...G.keys()].map((id) => [id, satisfiable(CL, snapshot.get(id)) === null]));
      for (const ch of channels) {
        const src = snapshot.get(ch.from), dst = G.get(ch.to);
        if (!src || !dst) continue;
        const cand = candidates(ch.filter, atomsAll);
        const pass = cand === null ? src : cand.filter((f) => incons.get(ch.from) || entailsM(CL, src, f).valid);
        for (const f of pass) {
          const k = key(f);
          if (!dst.has(k)) {
            dst.set(k, f);
            origin.get(ch.to).set(k, ch.from);
            flows.push({ from: ch.from, to: ch.to, formula: f });
          }
        }
      }
      rounds.push(flows);
      if (!flows.length) break;
    }
    const state = chunks.map((c) => ({
      id: c.id,
      name: c.name,
      formulas: [...G.get(c.id).values()],
      origin: Object.fromEntries(origin.get(c.id)),
      broken: !consistent(c.id),
      initiallyBroken: satisfiable(CL, c.formulas) === null
    }));
    return { rounds: rounds.filter((r) => r.length), state };
  }
  function chunkEntails(result, chunkId, query) {
    const st = result.state.find((s2) => s2.id === chunkId);
    if (!st) return { na: "нет такого отсека" };
    const r = entailsM(CL, st.formulas, query);
    return { ...r, broken: st.broken };
  }

  // src/core/analyze.js
  var DEFAULT_LOGICS = LOGIC_ORDER;
  function userLogicsFrom(specs = []) {
    const out = {};
    for (const s2 of specs) out[s2.id] = makeMatrix(s2);
    return out;
  }
  function analyze(d, opts = {}) {
    const userLogics = userLogicsFrom(opts.userSpecs);
    const logics = (opts.logics || d.logics || DEFAULT_LOGICS).filter((id) => LOGIC_ORDER.includes(id) || userLogics[id]);
    const atoms = dossierAtoms(d);
    const out = { mode: d.mode, logics, atoms };
    if (d.mode === "theory" || d.mode === "witnesses") {
      const prem = premisesOf(d);
      out.premises = prem;
      out.trivial = {};
      for (const id of logics) {
        const r = entails(id === "LPm" ? "LP" : id, prem, null, userLogics);
        out.trivial[id] = r.na ? null : r.valid === true;
      }
      out.queries = d.queries.filter((q) => q.formula).map((q) => {
        const v = {};
        const ex = {};
        const cl = entails("CL", prem, q.formula);
        const clValid = !cl.na && cl.valid && !out.trivial.CL;
        for (const id of logics) {
          v[id] = id === "CL" ? cl : entails(id, prem, q.formula, userLogics);
          ex[id] = explain(id, prem, q.formula, v[id], { userLogics, trivial: out.trivial[id], clValid });
        }
        return { id: q.id, formula: q.formula, text: q.text, verdicts: v, explain: ex };
      });
    }
    if (d.mode === "witnesses") {
      const reports = [];
      const extra = [];
      for (const s2 of d.statements) {
        if (!s2.witness || s2.role !== "axiom" || !s2.formula) continue;
        const f = s2.formula;
        if (f.t === "atom") reports.push({ witness: s2.witness, atom: f.n, say: "yes" });
        else if (f.t === "not" && f.a.t === "atom") reports.push({ witness: s2.witness, atom: f.a.n, say: "no" });
        else extra.push({ witness: s2.witness, formula: f });
      }
      const atomNames = atoms.map((a) => a.n);
      const bv = belnapValues(atomNames, reports);
      const sets = witnessSets(d.witnesses, reports, extra);
      const loose = d.statements.filter((s2) => !s2.witness && !s2.chunk && s2.role === "axiom" && s2.formula).map((s2) => s2.formula);
      const sources = d.witnesses.map((w, i) => ({ id: w.id, formulas: sets[i] })).filter((x) => x.formulas.length);
      if (loose.length) sources.push({ id: "без свидетеля", formulas: loose });
      const told = sources.flatMap((x) => x.formulas);
      for (const a of atomNames) {
        const r = belnapAnswer(told, A(a));
        if (!r.na) bv[a].value = r.value;
      }
      out.belnap = bv;
      out.culprits = atomNames.filter((a) => bv[a].value === 2).map((a) => ({ atom: a, yes: bv[a].yes, no: bv[a].no, sets: silencingSets(sources, A(a)) }));
      out.belnapQ = d.queries.filter((q) => q.formula).map((q) => {
        const r = belnapAnswer(told, q.formula);
        return r.na ? r : { ...r, sets: r.value === 2 ? silencingSets(sources, q.formula) : null };
      });
      out.extra = extra;
      out.perWitness = d.witnesses.map((w, i) => ({ id: w.id, name: w.name, consistent: witnessConsistent(sets[i]), count: sets[i].length }));
      out.discussion = d.queries.filter((q) => q.formula).map((q) => discussionAccepts(sets.filter((s2) => s2.length), q.formula));
    }
    if (d.mode === "chunks") {
      const chunks = d.chunks.map((c) => ({ id: c.id, name: c.name, formulas: d.statements.filter((s2) => s2.chunk === c.id && s2.role === "axiom" && s2.formula).map((s2) => s2.formula) }));
      const res = permeate(chunks, d.channels);
      out.chunks = res;
      const union = chunks.flatMap((c) => c.formulas);
      out.premises = union;
      out.queries = d.queries.filter((q) => q.formula).map((q) => {
        const cp = d.output ? chunkEntails(res, d.output, q.formula) : { na: "не указан выходной отсек" };
        const v = { CP: cp };
        const ex = {};
        for (const id of logics) {
          v[id] = entails(id, union, q.formula, userLogics);
          ex[id] = explain(id, union, q.formula, v[id], { userLogics });
        }
        return { id: q.id, formula: q.formula, text: q.text, verdicts: v, explain: ex };
      });
    }
    return out;
  }
  function modelsFor(d, logicId, opts = {}) {
    const userLogics = userLogicsFrom(opts.userSpecs);
    const prem = d.mode === "chunks" ? d.statements.filter((s2) => (opts.chunk ? s2.chunk === opts.chunk : true) && s2.role === "axiom" && s2.formula).map((s2) => s2.formula) : premisesOf(d);
    const extra = atomsOfAll(d.queries.filter((q) => q.formula).map((q) => q.formula).concat(prem)).concat(d.atoms.map((a) => a.n));
    return modelsOf(logicId, prem, [...new Set(extra)], opts.max || 300, userLogics);
  }
  function skyFor(d, logics, opts = {}) {
    const userLogics = userLogicsFrom(opts.userSpecs);
    const prem = d.mode === "chunks" ? d.statements.filter((s2) => s2.role === "axiom" && s2.formula).map((s2) => s2.formula) : premisesOf(d);
    return sky(logics, prem, d.queries.filter((q) => q.formula).map((q) => q.formula), userLogics);
  }

  // src/ui/state.js
  var S = {
    d: null,
    sel: { query: null, logic: "LP" },
    view: "lattice",
    modelIdx: 0,
    latticeSource: "models",
    // models | counter
    logics: DEFAULT_LOGICS.slice(),
    userSpecs: [],
    analysis: null,
    theme: "night",
    past: [],
    future: [],
    tab: "dossier",
    restoring: false
    // фокус возвращается после перерисовки — это не новая правка
  };
  var listeners = /* @__PURE__ */ new Set();
  function onChange(fn) {
    listeners.add(fn);
  }
  function emit(kind = "all") {
    for (const fn of listeners) fn(kind);
  }
  function loadText(text, opts = {}) {
    const d = parseDossier(text);
    if (!opts.keepHistory && S.d) pushHistory();
    S.d = d;
    S.logics = (d.logics && d.logics.length ? d.logics : DEFAULT_LOGICS).slice();
    for (const u of S.userSpecs) if (!S.logics.includes(u.id) && opts.keepUser) S.logics.push(u.id);
    S.sel.query = d.queries.length ? d.queries[0].id : null;
    if (!S.logics.includes(S.sel.logic)) S.sel.logic = S.logics.includes("LP") ? "LP" : S.logics[0];
    if (d.mode === "chunks") S.sel.logic = "CP";
    else if (d.mode === "witnesses") S.sel.logic = "BEL";
    else if (S.sel.logic === "CP" || S.sel.logic === "DISC" || S.sel.logic === "BEL") S.sel.logic = S.logics.includes("LP") ? "LP" : S.logics[0];
    S.modelIdx = 0;
    S.latticeSource = "models";
    if (d.mode === "chunks") S.view = "chunks";
    else if (d.mode === "witnesses") S.view = "witness";
    else if (S.view === "chunks" || S.view === "witness") S.view = "lattice";
    return d;
  }
  function currentText() {
    const d = { ...S.d, logics: sameAsDefault(S.logics) ? null : S.logics };
    return serializeDossier(d);
  }
  function sameAsDefault(list) {
    return list.length === DEFAULT_LOGICS.length && list.every((x, i) => x === DEFAULT_LOGICS[i]);
  }
  function pushHistory() {
    if (!S.d || S.restoring) return;
    const t = currentText();
    if (S.past[S.past.length - 1] !== t) S.past.push(t);
    if (S.past.length > 80) S.past.shift();
    S.future = [];
  }
  function undo() {
    if (!S.past.length) return false;
    S.future.push(currentText());
    const t = S.past.pop();
    loadText(t, { keepHistory: true });
    return true;
  }
  function redo() {
    if (!S.future.length) return false;
    S.past.push(currentText());
    loadText(S.future.pop(), { keepHistory: true });
    return true;
  }
  function setSrc(item, src) {
    item.src = src;
    try {
      item.formula = parseFormula(src);
      item.err = null;
    } catch (e) {
      if (e instanceof FormulaError) {
        item.formula = null;
        item.err = { msg: e.message, pos: e.pos };
      } else throw e;
    }
  }
  function addStatement(src, extra = {}) {
    pushHistory();
    const st = { id: newId(), src: "", formula: null, text: "", role: "axiom", ...extra };
    setSrc(st, src);
    S.d.statements.push(st);
    return st;
  }
  function addQuery(src) {
    pushHistory();
    const q = { id: newId(), src: "", formula: null, text: "" };
    setSrc(q, src);
    S.d.queries.push(q);
    S.sel.query = q.id;
    return q;
  }
  function saveHash() {
    const parts = ["d=" + enc64(currentText())];
    if (S.userSpecs.length) parts.push("u=" + enc64(JSON.stringify(S.userSpecs)));
    const h2 = "#" + parts.join("&");
    if (location.hash !== h2) history.replaceState(null, "", h2);
  }
  function loadHash() {
    const m = /[#&]u=([^&]+)/.exec(location.hash);
    if (m) {
      try {
        S.userSpecs = JSON.parse(dec64(m[1]));
      } catch (e) {
        S.userSpecs = [];
      }
    }
    const d = /[#&]d=([^&]+)/.exec(location.hash);
    if (d) {
      try {
        loadText(dec64(d[1]), { keepHistory: true, keepUser: true });
        return true;
      } catch (e) {
      }
    }
    const c = /[#&]case=([^&]+)/.exec(location.hash);
    if (c) {
      const cs = CASES.find((x) => x.id === c[1]);
      if (cs) {
        loadText(cs.text, { keepHistory: true });
        return true;
      }
    }
    return false;
  }
  function shareLink() {
    saveHash();
    return location.href;
  }

  // src/ui/glyph.js
  var GLYPH_TITLE = { t: "только истинно", f: "только ложно", b: "и истинно, и ложно", n: "ни истинно, ни ложно", e: "пусто (ни один из четырёх)" };
  function glyphSvg(g, r = 7, cx = 0, cy = 0) {
    const grp = s("g", { class: "gl gl-" + g, transform: "translate(" + cx + "," + cy + ")" });
    const t = s("title", { text: GLYPH_TITLE[g] || g });
    grp.append(t);
    switch (g) {
      case "t":
        grp.append(s("circle", { r, fill: "var(--t)", stroke: "var(--t)", "stroke-width": 1.2 }));
        break;
      case "f":
        grp.append(s("circle", { r, fill: "var(--fdark)", stroke: "var(--fcol)", "stroke-width": 2 }));
        break;
      case "b":
        grp.append(s("path", { d: `M0,${-r}A${r},${r} 0 0 0 0,${r}Z`, style: "fill: var(--bhalf)" }));
        grp.append(s("path", { d: `M0,${-r}A${r},${r} 0 0 1 0,${r}Z`, fill: "var(--fdark)" }));
        grp.append(s("circle", { r, fill: "none", stroke: "var(--fcol)", "stroke-width": 1.4 }));
        grp.append(s("line", { x1: 0, y1: -r, x2: 0, y2: r, stroke: "var(--t)", "stroke-width": 1 }));
        break;
      case "n":
        grp.append(s("circle", { r, fill: "none", stroke: "var(--dim)", "stroke-width": 1.6, "stroke-dasharray": "2.6 2.2" }));
        break;
      case "e":
        grp.append(s("circle", { r, fill: "none", stroke: "var(--dim)", "stroke-width": 1.4 }));
        grp.append(s("line", { x1: -r * 0.75, y1: r * 0.75, x2: r * 0.75, y2: -r * 0.75, stroke: "var(--dim)", "stroke-width": 1.4 }));
        break;
      default:
        grp.append(s("circle", { r, fill: "none", stroke: "var(--warn)" }));
    }
    return grp;
  }
  function glyphEl(g, size = 14) {
    const svg = s("svg", { class: "glyph", width: size, height: size, viewBox: `-${size / 2} -${size / 2} ${size} ${size}` });
    svg.append(glyphSvg(g, size / 2 - 1.5));
    return svg;
  }

  // src/ui/left.js
  var lastFx = null;
  var PALETTE = [
    ["¬", "¬"],
    ["∧", " ∧ "],
    ["∨", " ∨ "],
    ["⊃", " ⊃ "],
    ["≡", " ≡ "],
    ["→", " → "],
    ["↔", " ↔ "],
    ["∘", "∘"],
    ["(", "("],
    [")", ")"],
    ["⊤", "⊤"],
    ["⊥", "⊥"],
    ["Tr⟨", "Tr⟨"],
    ["T⟨", "T⟨"],
    ["F⟨", "F⟨"],
    ["B⟨", "B⟨"],
    ["N⟨", "N⟨"],
    ["E⟨", "E⟨"],
    ["⟩", "⟩"]
  ];
  var PAL_TITLE = { "¬": "не (~)", "∧": "и (&)", "∨": "или (|)", "⊃": "материальная импликация ¬A ∨ B (->)", "≡": "материальная эквиваленция (<->)", "→": "своя импликация логики (=>)", "↔": "своя эквиваленция (<=>)", "∘": "A непротиворечиво (@) — LFI1, C1", "⊤": "истина", "⊥": "ложь", "Tr⟨": "Tr⟨A⟩ — «A истинно» (FDE, FDEφ)", "T⟨": "T⟨A⟩ — угол «только истинно»", "F⟨": "F⟨A⟩ — угол «только ложно»", "B⟨": "B⟨A⟩ — угол «и то и другое»", "N⟨": "N⟨A⟩ — угол «ни то ни другое»", "E⟨": "E⟨A⟩ — «пусто» (FDEφ)", "⟩": "закрыть предикат статуса" };
  function insertAtCursor(text) {
    const el = lastFx;
    if (!el || !document.body.contains(el)) return;
    const a = el.selectionStart ?? el.value.length, b = el.selectionEnd ?? el.value.length;
    el.value = el.value.slice(0, a) + text + el.value.slice(b);
    el.focus();
    el.selectionStart = el.selectionEnd = a + text.length;
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function palette() {
    return h(
      "div",
      { class: "palette", role: "group", "aria-label": "Связки" },
      PALETTE.map(([lab, ins]) => h("button", { type: "button", title: PAL_TITLE[lab] || lab, onmousedown: (e) => {
        e.preventDefault();
        insertAtCursor(ins);
      } }, lab)),
      h("small", null, "вставить в поле")
    );
  }
  function atomChips(f) {
    if (!f) return null;
    const named = new Map(S.d.atoms.map((a) => [a.n, a.text]));
    const atoms = atomsOfAll([f]).filter((a) => named.get(a));
    if (!atoms.length) return null;
    return h("div", { class: "chips" }, atoms.map((a) => h("span", { class: "chip", title: named.get(a) }, h("b", null, a), named.get(a))));
  }
  function fxInput(item, onCommit, placeholder) {
    const inp = h("input", { class: "fx" + (item.err ? " bad" : ""), value: item.src || "", spellcheck: "false", placeholder: placeholder || "формула, напр. p & ~q", "aria-label": "формула", "data-key": "fx-" + item.id });
    inp.addEventListener("focus", () => {
      lastFx = inp;
      pushHistory();
    });
    inp.addEventListener("input", () => {
      setSrc(item, inp.value);
      inp.classList.toggle("bad", !!item.err);
      onCommit && onCommit(item);
      emit("compute");
    });
    return inp;
  }
  function statementRow(st) {
    const row = h("div", { class: "st" + (st.role === "hidden" ? " hidden-st" : "") });
    const tog = h("input", { type: "checkbox", class: "tog", title: "учитывать в расчёте", "aria-label": "учитывать" });
    tog.checked = st.role !== "hidden";
    tog.addEventListener("change", () => {
      pushHistory();
      st.role = tog.checked ? "axiom" : "hidden";
      row.classList.toggle("hidden-st", !tog.checked);
      emit("compute");
    });
    const err = h("div", { class: "ferr" });
    const chipsBox = h("div", { class: "chips-box", style: { gridColumn: "2" } });
    const refresh = () => {
      err.textContent = st.err ? st.err.msg + (st.err.pos !== void 0 ? " (знак " + (st.err.pos + 1) + ")" : "") : "";
      clear(chipsBox);
      const c = atomChips(st.formula);
      if (c) chipsBox.append(c);
    };
    const inp = fxInput(st, refresh);
    const del = h("button", { class: "x", title: "убрать утверждение", "aria-label": "убрать", onclick: () => {
      pushHistory();
      S.d.statements = S.d.statements.filter((x) => x !== st);
      emit("all");
    } }, "×");
    const cm = h("input", { class: "cm", value: st.text || "", placeholder: "комментарий", "aria-label": "комментарий" });
    cm.addEventListener("focus", pushHistory);
    cm.addEventListener("input", () => {
      st.text = cm.value;
      emit("save");
    });
    row.append(tog, inp, del, h("span"), err, h("span"), h("span"), chipsBox, h("span"), h("span"), cm);
    refresh();
    return row;
  }
  function addRow(extra, placeholder) {
    const inp = h("input", { class: "fx", placeholder: placeholder || "новое утверждение…", spellcheck: "false" });
    inp.addEventListener("focus", () => {
      lastFx = inp;
    });
    const go = () => {
      const v = inp.value.trim();
      if (!v) return;
      try {
        parseFormula(v);
      } catch (e) {
        inp.classList.add("bad");
        inp.title = e.message;
        return;
      }
      addStatement(v, extra);
      emit("all");
    };
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") go();
    });
    return h("div", { class: "add-row" }, inp, h("button", { class: "btn small", onclick: go }, "+"));
  }
  function atomsSection() {
    const atoms = dossierAtoms(S.d);
    const grid = h("div", { class: "atoms" });
    for (const a of atoms) {
      const inp = h("input", { value: a.text, placeholder: "что значит " + a.n + "?", "aria-label": "смысл атома " + a.n });
      inp.addEventListener("focus", pushHistory);
      inp.addEventListener("input", () => {
        const ex = S.d.atoms.find((x) => x.n === a.n);
        if (ex) ex.text = inp.value;
        else S.d.atoms.push({ n: a.n, text: inp.value });
        emit("save-soft");
      });
      inp.addEventListener("change", () => emit("all"));
      grid.append(
        h("span", { class: "an" + (a.used ? "" : " unused") }, a.n),
        inp,
        h("button", { class: "x", title: a.used ? "атом используется" : "убрать атом", disabled: a.used, onclick: () => {
          pushHistory();
          S.d.atoms = S.d.atoms.filter((x) => x.n !== a.n);
          emit("all");
        } }, a.used ? "" : "×")
      );
    }
    const nameIn = h("input", { class: "fx", placeholder: "имя", style: { width: "70px" } });
    const textIn = h("input", { class: "fx", placeholder: "смысл по-русски", style: { flex: "1" } });
    const add = () => {
      const n = nameIn.value.trim();
      if (!/^[a-z][a-z0-9_]*$/.test(n)) {
        nameIn.classList.add("bad");
        nameIn.title = "строчные латинские буквы и цифры";
        return;
      }
      pushHistory();
      S.d.atoms = S.d.atoms.filter((x) => x.n !== n);
      S.d.atoms.push({ n, text: textIn.value.trim() });
      emit("all");
    };
    textIn.addEventListener("keydown", (e) => {
      if (e.key === "Enter") add();
    });
    return h(
      "section",
      null,
      h("h3", null, "Атомы"),
      grid,
      h("div", { class: "add-row" }, nameIn, textIn, h("button", { class: "btn small", onclick: add }, "+"))
    );
  }
  function theorySection() {
    const list = S.d.statements.filter((s2) => !s2.chunk);
    return h(
      "section",
      null,
      h("h3", null, "Утверждения теории"),
      list.map(statementRow),
      addRow({})
    );
  }
  var CYCLE = { none: "yes", yes: "no", no: "none" };
  function witnessesSection() {
    const atoms = dossierAtoms(S.d).map((a) => a.n);
    const ws = S.d.witnesses;
    const says = (w, a) => {
      const yes = S.d.statements.find((s2) => s2.witness === w && s2.formula && s2.formula.t === "atom" && s2.formula.n === a);
      const no = S.d.statements.find((s2) => s2.witness === w && s2.formula && s2.formula.t === "not" && s2.formula.a.t === "atom" && s2.formula.a.n === a);
      return { yes, no, state: yes && no ? "both" : yes ? "yes" : no ? "no" : "none" };
    };
    const bv = S.analysis && S.analysis.belnap;
    const table2 = h(
      "table",
      { class: "tell" },
      h("thead", null, h("tr", null, h("th", { class: "atom" }, "утверждение"), ws.map((w) => h("th", { title: w.name }, w.id)), h("th", { title: "значение FDE по Белнапу" }, "итог"))),
      h("tbody", null, atoms.map((a) => {
        const text = (S.d.atoms.find((x) => x.n === a) || {}).text || "";
        return h(
          "tr",
          null,
          h("th", { class: "atom", title: text }, h("b", null, a), text.length > 26 ? text.slice(0, 25) + "…" : text),
          ws.map((w) => {
            const st = says(w.id, a);
            const label = { yes: "да", no: "нет", none: "·", both: "да+нет" }[st.state];
            const btn = h("button", { class: st.state, title: "щелчок: да → нет → молчит", onclick: () => {
              pushHistory();
              const next = st.state === "both" ? "none" : CYCLE[st.state];
              S.d.statements = S.d.statements.filter((s2) => s2 !== st.yes && s2 !== st.no);
              if (next === "yes") S.d.statements.push(mkSt(a, w.id, false));
              if (next === "no") S.d.statements.push(mkSt(a, w.id, true));
              emit("all");
            } }, label);
            return h("td", null, btn);
          }),
          h("td", { class: "agg" }, bv && bv[a] ? glyphEl(["f", "n", "b", "t"][bv[a].value], 15) : "")
        );
      }))
    );
    const groups = ws.map((w) => {
      const compound = S.d.statements.filter((s2) => s2.witness === w.id && !(s2.formula && (s2.formula.t === "atom" || s2.formula.t === "not" && s2.formula.a.t === "atom")));
      const name = h("input", { value: w.name, "aria-label": "имя свидетеля" });
      name.addEventListener("focus", pushHistory);
      name.addEventListener("input", () => {
        w.name = name.value;
        emit("save");
      });
      const pw = S.analysis && S.analysis.perWitness ? S.analysis.perWitness.find((x) => x.id === w.id) : null;
      return h(
        "div",
        { class: "group" },
        h(
          "div",
          { class: "group-h" },
          h("span", { class: "gid" }, w.id),
          name,
          pw && pw.consistent === false ? h("span", { class: "trivial", title: "по Яськовскому дискуссия с таким участником «сверхполна»" }, "сам себе противоречит") : null,
          h("button", { class: "x", title: "убрать свидетеля", onclick: () => {
            pushHistory();
            S.d.witnesses = S.d.witnesses.filter((x) => x !== w);
            S.d.statements = S.d.statements.filter((s2) => s2.witness !== w.id);
            emit("all");
          } }, "×")
        ),
        compound.map(statementRow),
        addRow({ witness: w.id }, "составное утверждение " + w.id + "…")
      );
    });
    const wid = h("input", { class: "fx", placeholder: "знак", style: { width: "60px" } });
    const wname = h("input", { class: "fx", placeholder: "кто это", style: { flex: "1" } });
    const addW = () => {
      const id = wid.value.trim() || "w" + (ws.length + 1);
      if (ws.some((x) => x.id === id)) {
        wid.classList.add("bad");
        return;
      }
      pushHistory();
      S.d.witnesses.push({ id, name: wname.value.trim() || id });
      emit("all");
    };
    const loose = S.d.statements.filter((s2) => !s2.witness && !s2.chunk);
    return h(
      "section",
      null,
      h("h3", null, "Что сказали свидетели"),
      h("p", { class: "lede" }, "Щелчок по клетке: да → нет → молчит. Справа — значение по Белнапу."),
      atoms.length ? table2 : h("p", { class: "lede" }, "Сначала заведите атомы."),
      h("h3", null, "Свидетели и их составные утверждения"),
      groups,
      h("div", { class: "add-row" }, wid, wname, h("button", { class: "btn small", onclick: addW }, "+ свидетель")),
      loose.length ? h("div", null, h("h3", null, "Утверждения без свидетеля"), loose.map(statementRow)) : null
    );
  }
  function mkSt(a, w, neg) {
    const st = { id: "s" + Math.random().toString(36).slice(2, 8), src: "", formula: null, text: "", role: "axiom", witness: w };
    setSrc(st, neg ? "¬" + a : a);
    return st;
  }
  function chunksSection() {
    const groups = S.d.chunks.map((c) => {
      const name = h("input", { value: c.name, "aria-label": "название отсека" });
      name.addEventListener("focus", pushHistory);
      name.addEventListener("input", () => {
        c.name = name.value;
        emit("save");
      });
      const st = S.analysis && S.analysis.chunks ? S.analysis.chunks.state.find((x) => x.id === c.id) : null;
      return h(
        "div",
        { class: "group" },
        h(
          "div",
          { class: "group-h" },
          h("span", { class: "gid" }, c.id),
          name,
          st && st.initiallyBroken ? h("span", { class: "trivial", title: "отсек должен быть классически непротиворечив" }, "противоречив сам") : st && st.broken ? h("span", { class: "trivial" }, "прорван") : null,
          h(
            "label",
            { title: "выходной отсек — здесь читается ответ", style: { fontSize: "12px", color: "var(--dim)" } },
            h("input", { type: "radio", name: "outChunk", checked: S.d.output === c.id, onchange: () => {
              pushHistory();
              S.d.output = c.id;
              emit("all");
            } }),
            " выход"
          ),
          h("button", { class: "x", title: "убрать отсек", onclick: () => {
            pushHistory();
            S.d.chunks = S.d.chunks.filter((x) => x !== c);
            S.d.statements = S.d.statements.filter((s2) => s2.chunk !== c.id);
            S.d.channels = S.d.channels.filter((ch) => ch.from !== c.id && ch.to !== c.id);
            if (S.d.output === c.id) S.d.output = S.d.chunks.length ? S.d.chunks[0].id : null;
            emit("all");
          } }, "×")
        ),
        S.d.statements.filter((s2) => s2.chunk === c.id).map(statementRow),
        addRow({ chunk: c.id }, "в отсек " + c.id + "…")
      );
    });
    const cid = h("input", { class: "fx", placeholder: "знак", style: { width: "60px" } });
    const cname = h("input", { class: "fx", placeholder: "название", style: { flex: "1" } });
    const addC = () => {
      const id = cid.value.trim() || "c" + (S.d.chunks.length + 1);
      if (S.d.chunks.some((x) => x.id === id) || !/^[A-Za-z0-9_]+$/.test(id)) {
        cid.classList.add("bad");
        return;
      }
      pushHistory();
      S.d.chunks.push({ id, name: cname.value.trim() || id });
      if (!S.d.output) S.d.output = id;
      emit("all");
    };
    const chans = S.d.channels.map((ch) => channelRow(ch));
    const ids = S.d.chunks.map((c) => c.id);
    const addCh = () => {
      if (ids.length < 2) return;
      pushHistory();
      S.d.channels.push({ from: ids[0], to: ids[1], filter: { kind: "literals" } });
      emit("all");
    };
    return h(
      "section",
      null,
      h("h3", null, "Отсеки"),
      h("p", { class: "lede" }, "Каждый отсек сам по себе непротиворечив; внутри — классическая логика."),
      groups,
      h("div", { class: "add-row" }, cid, cname, h("button", { class: "btn small", onclick: addC }, "+ отсек")),
      h("h3", null, "Каналы"),
      h("p", { class: "lede" }, "Канал пропускает из отсека в отсек только то, что задано фильтром."),
      chans,
      h("button", { class: "btn small", onclick: addCh, disabled: ids.length < 2 }, "+ канал")
    );
  }
  function channelRow(ch) {
    const ids = S.d.chunks.map((c) => c.id);
    const sel = (val, on) => {
      const e = h("select", null, ids.map((id) => h("option", { value: id, selected: id === val }, id)));
      e.addEventListener("change", () => {
        pushHistory();
        on(e.value);
        emit("all");
      });
      return e;
    };
    const kind = h("select", null, [["literals", "литералы"], ["positive", "атомы"], ["atoms", "литералы атомов…"], ["list", "формулы…"], ["all", "всё"]].map(([k, l]) => h("option", { value: k, selected: ch.filter.kind === k }, l)));
    const param = h("input", { spellcheck: "false", placeholder: ch.filter.kind === "list" ? "A; B" : "p, q", value: ch.filter.kind === "atoms" ? ch.filter.atoms.join(", ") : ch.filter.kind === "list" ? ch.filter.formulas.map((f) => show(f)).join("; ") : "" });
    param.hidden = !(ch.filter.kind === "atoms" || ch.filter.kind === "list");
    kind.addEventListener("change", () => {
      pushHistory();
      ch.filter = kind.value === "atoms" ? { kind: "atoms", atoms: [] } : kind.value === "list" ? { kind: "list", formulas: [] } : { kind: kind.value };
      emit("all");
    });
    param.addEventListener("focus", () => {
      lastFx = param;
      pushHistory();
    });
    param.addEventListener("change", () => {
      if (ch.filter.kind === "atoms") ch.filter.atoms = param.value.split(/[\s,]+/).filter((x) => /^[a-z][a-z0-9_]*$/.test(x));
      else {
        try {
          ch.filter.formulas = param.value.split(";").filter((x) => x.trim()).map((x) => parseFormula(x));
          param.classList.remove("bad");
        } catch (e) {
          param.classList.add("bad");
          param.title = e.message;
          return;
        }
      }
      emit("all");
    });
    return h(
      "div",
      { class: "channel" },
      sel(ch.from, (v) => {
        ch.from = v;
      }),
      "→",
      sel(ch.to, (v) => {
        ch.to = v;
      }),
      kind,
      param,
      h("button", { class: "x", title: "убрать канал", onclick: () => {
        pushHistory();
        S.d.channels = S.d.channels.filter((x) => x !== ch);
        emit("all");
      } }, "×")
    );
  }
  function rawSection() {
    const ta = h("textarea", { class: "text", spellcheck: "false", "aria-label": "текст досье" });
    ta.value = currentText();
    const err = h("div", { class: "perr" });
    const apply = () => {
      const keepLogics = S.logics.slice();
      const d = loadText(ta.value);
      if (!d.logics) S.logics = keepLogics.filter((x) => x);
      err.textContent = d.errors.map((e) => "строка " + e.line + ": " + e.msg).join("\n");
      emit("all");
    };
    const det = h(
      "details",
      { class: "raw" },
      h("summary", null, "Текст досье"),
      h("p", { class: "lede" }, "Всё досье одним текстом: его можно скопировать, поправить и применить."),
      ta,
      h("div", { class: "add-row" }, h("button", { class: "btn small", onclick: apply }, "применить"), h("button", { class: "btn small", onclick: () => {
        ta.value = currentText();
      } }, "обновить из досье")),
      err
    );
    det.addEventListener("toggle", () => {
      if (det.open) ta.value = currentText();
    });
    return det;
  }
  function renderLeft(root) {
    const open = root.querySelector("details.raw") ? root.querySelector("details.raw").open : false;
    const scroll = root.scrollTop;
    clear(root);
    const d = S.d;
    const title = h("input", { class: "title-in", value: d.title, placeholder: "название досье", "aria-label": "название досье" });
    title.addEventListener("focus", pushHistory);
    title.addEventListener("input", () => {
      d.title = title.value;
      emit("save");
    });
    const modeSeg = h(
      "div",
      { class: "seg mode-seg", role: "group", "aria-label": "Откуда противоречие" },
      [["theory", "теория", "противоречие утверждает сама теория"], ["witnesses", "свидетели", "источники говорят разное"], ["chunks", "отсеки", "теория собрана из непротиворечивых частей"]].map(([m, l, t]) => h("button", { "aria-pressed": d.mode === m ? "true" : "false", title: t, onclick: () => {
        if (d.mode === m) return;
        pushHistory();
        d.mode = m;
        if (m === "chunks" && !d.chunks.length) {
          d.chunks.push({ id: "s", name: "Источник" }, { id: "t", name: "Цель" });
          d.output = "t";
        }
        if (m === "witnesses" && !d.witnesses.length) d.witnesses.push({ id: "a", name: "первый" }, { id: "b", name: "второй" });
        S.view = m === "chunks" ? "chunks" : m === "witnesses" ? "witness" : "lattice";
        emit("all");
      } }, l))
    );
    root.append(
      h("div", { class: "panel-h" }, h("h2", null, "Досье")),
      title,
      d.intro ? h("p", { class: "intro" }, d.intro) : null,
      h("h3", null, "Откуда противоречие"),
      modeSeg,
      atomsSection(),
      palette(),
      d.mode === "theory" ? theorySection() : d.mode === "witnesses" ? witnessesSection() : chunksSection(),
      rawSection()
    );
    if (open) root.querySelector("details.raw").open = true;
    root.scrollTop = scroll;
  }

  // src/ui/right.js
  function logicName(id) {
    const L2 = logicInfo(id) || S.userSpecs.find((u) => u.id === id);
    return L2 ? L2.short || L2.id : id;
  }
  function cell(id, r, q, extra = {}) {
    const cls = ["v"];
    let mark = "—", title = logicName(id) + ": ";
    if (!r || r.na) {
      cls.push("na");
      title += r ? r.na : "нет данных";
    } else if (r.valid) {
      cls.push("yes");
      mark = "✓";
      title += S.analysis.trivial && S.analysis.trivial[id] ? "следует (теория тривиальна)" : "следует";
    } else if (r.accepted === true) {
      cls.push("yes");
      mark = "✓";
      title += "принято";
    } else if (r.accepted === false) {
      cls.push("no");
      mark = "✗";
      title += "не принято";
    } else {
      cls.push("no");
      mark = "✗";
      title += "не следует";
    }
    if (extra.diff) cls.push("diff");
    if (extra.cp) cls.push("cp");
    if (S.sel.query === q.id && S.sel.logic === id) cls.push("on");
    const triv = S.analysis.trivial && S.analysis.trivial[id];
    return h(
      "button",
      { class: cls.join(" "), title, onclick: (e) => {
        e.stopPropagation();
        S.sel.query = q.id;
        S.sel.logic = id;
        S.latticeSource = r && r.valid === false && !r.na ? "counter" : "models";
        S.modelIdx = 0;
        emit("select");
      } },
      h("b", null, mark),
      extra.label || logicName(id) + (triv ? "·" : "")
    );
  }
  var ANS = { 3: "да", 0: "нет", 2: "да и нет", 1: "не знаю" };
  var GL = ["f", "n", "b", "t"];
  function belnapCell(r, q) {
    const cls = ["v", "cp"];
    if (S.sel.query === q.id && S.sel.logic === "BEL") cls.push("on");
    const title = r.na ? "Белнап: " + r.na : "Белнап: компьютеру сказано — «" + ANS[r.value] + "»";
    return h(
      "button",
      { class: cls.join(" "), title, onclick: (e) => {
        e.stopPropagation();
        S.sel.query = q.id;
        S.sel.logic = "BEL";
        emit("select");
      } },
      r.na ? h("b", null, "—") : h("b", null, glyphEl(GL[r.value], 13)),
      "Белнап"
    );
  }
  function queryCard(q) {
    const a = S.analysis;
    const res = a.queries.find((x) => x.id === q.id);
    const sel = S.sel.query === q.id;
    const card = h("div", { class: "q" + (sel ? " sel" : ""), onclick: () => {
      if (S.sel.query !== q.id) {
        S.sel.query = q.id;
        S.latticeSource = "models";
        emit("select");
      }
    } });
    const inp = fxInput(q, null, "вопрос: что следует?");
    inp.addEventListener("click", (e) => e.stopPropagation());
    const del = h("button", { class: "x", title: "убрать вопрос", onclick: (e) => {
      e.stopPropagation();
      pushHistory();
      S.d.queries = S.d.queries.filter((x) => x !== q);
      if (S.sel.query === q.id) S.sel.query = S.d.queries.length ? S.d.queries[0].id : null;
      emit("all");
    } }, "×");
    card.append(h("div", { class: "q-head" }, inp, del));
    if (q.text) card.append(h("div", { class: "q-c" }, q.text));
    if (q.err) card.append(h("div", { class: "ferr" }, q.err.msg));
    if (res) {
      const row = h("div", { class: "vrow" });
      const cl = res.verdicts.CL;
      if (a.mode === "chunks") row.append(cell("CP", res.verdicts.CP, q, { cp: true, label: "отсеки" }));
      if (a.mode === "witnesses") {
        row.append(belnapCell(a.belnapQ[a.queries.indexOf(res)], q));
        const disc = a.discussion[a.queries.indexOf(res)];
        row.append(cell("DISC", disc, q, { cp: true, label: "дискуссия" }));
      }
      for (const id of S.logics) {
        const r = res.verdicts[id];
        const diff = cl && !cl.na && r && !r.na && r.valid !== cl.valid;
        row.append(cell(id, r, q, { diff }));
      }
      card.append(row);
    }
    return card;
  }
  function detail() {
    const a = S.analysis;
    const q = S.d.queries.find((x) => x.id === S.sel.query);
    if (!q || !q.formula) return null;
    const res = a.queries.find((x) => x.id === q.id);
    if (!res) return null;
    const id = S.sel.logic;
    const box = h("div", { class: "verdict-detail" });
    if (id === "CP") {
      const r2 = res.verdicts.CP;
      const out = S.d.chunks.find((c) => c.id === S.d.output);
      box.append(h("h3", null, "Порция и просачивание"));
      if (r2.na) box.append(h("p", null, r2.na));
      else {
        box.append(h("p", null, (r2.valid ? "Следует" : "Не следует") + " в выходном отсеке «" + (out ? out.name : S.d.output) + "» после всех просачиваний."));
        if (r2.broken) box.append(h("p", { class: "trivial" }, "Выходной отсек прорван: в него просочилось противоречие, и он тривиален. Сузьте фильтры каналов."));
        const cl = res.verdicts.CL;
        if (cl && cl.valid && !r2.broken) box.append(h("p", { class: "lede" }, "Классическая логика на всей теории сразу тоже «выводит» это — но вместе с чем угодно: теория в целом противоречива."));
      }
      return box;
    }
    if (id === "BEL") {
      const r2 = a.belnapQ[a.queries.indexOf(res)];
      box.append(h("h3", null, "Как должен думать компьютер (Белнап)"));
      if (r2.na) {
        box.append(h("p", null, r2.na));
        return box;
      }
      box.append(h("p", null, glyphEl(GL[r2.value], 15), " Ответ: «" + ANS[r2.value] + "». " + {
        3: "Из сказанного следует «" + show(q.formula) + "», а его отрицание — нет.",
        0: "Из сказанного следует отрицание «" + show(q.formula) + "», а оно само — нет.",
        2: "Из сказанного следует и «" + show(q.formula) + "», и его отрицание. Машина сообщает о противоречии, но не выводит из него ничего лишнего.",
        1: "Из сказанного не следует ни «" + show(q.formula) + "», ни его отрицание: об этом машине ничего не сказали."
      }[r2.value]));
      if (r2.value === 2 && r2.sets && r2.sets.length) box.append(h("p", null, "Противоречие уходит, если не слушать " + r2.sets.map((set) => set.join(" и ")).join(", или ") + "."));
      if (r2.value === 2 && r2.sets === null) box.append(h("p", { class: "lede" }, "Источников больше десяти — наборы виноватых не перебираются."));
      box.append(h("p", { class: "lede" }, "Ответ — нижняя грань по информации во всех установках, совместимых со сказанным: «да» — если вопрос сказан истинным во всех, «нет» — если ложным, оба — если и то и другое. Сводится к двум проверкам FDE: следует ли вопрос и следует ли его отрицание."));
      const disc = a.discussion[a.queries.indexOf(res)];
      if (disc && !disc.na && r2.value === 2 && disc.accepted === false) box.append(h("p", { class: "lede" }, "Сравните с дискуссией Яськовского: там этот вопрос не принят — никто из свидетелей не держится его целиком."));
      return box;
    }
    if (id === "DISC") {
      const disc = a.discussion[a.queries.indexOf(res)];
      box.append(h("h3", null, "Дискуссия по Яськовскому"));
      if (disc.na) box.append(h("p", null, disc.na));
      else if (disc.accepted) box.append(h("p", null, "Принято: при любом доопределении молчания хотя бы один свидетель держится «" + show(q.formula) + "»."));
      else {
        const ws = S.d.witnesses.filter((w) => S.d.statements.some((s2) => s2.witness === w.id));
        box.append(h("p", null, "Не принято. Пример доопределения: " + disc.worlds.map((w, i) => (ws[i] ? ws[i].id : "?") + " — " + Object.keys(w).sort().map((x) => (w[x] ? "" : "¬") + x).join(" ")).join("; ") + ". Никто здесь не держится вывода."));
      }
      box.append(h("p", { class: "lede" }, "Тезис дискуссии принимается, если его держится кто-то из участников (Pos). Противоречащие друг другу участники не делают дискуссию тривиальной; тривиальна она, только если кто-то противоречит сам себе."));
      return box;
    }
    const L2 = logicInfo(id) || S.userSpecs.find((u) => u.id === id);
    box.append(h("h3", null, L2 ? L2.name : id));
    for (const line of res.explain[id] || []) {
      const m = /правило «([^»]+)»/.exec(line);
      box.append(h("p", null, line, m ? h("button", { class: "btn small", style: { marginLeft: "6px" }, onclick: () => {
        S.atlasFocus = m[1];
        S.tab = "atlas";
        emit("tab");
      } }, "в атлас") : null));
    }
    const r = res.verdicts[id];
    const tools = h("div", { class: "tools" });
    if (r && r.valid === false && r.counter) tools.append(h("button", { class: "btn small", onclick: () => {
      S.view = "lattice";
      S.latticeSource = "counter";
      emit("view");
    } }, "контрпример на решётке"));
    if (["FDE", "K3", "LP"].includes(id)) tools.append(h("button", { class: "btn small", onclick: () => {
      S.view = "tableau";
      S.tabLogic = id;
      emit("view");
    } }, "дерево таблиц"));
    if (r && r.worlds) tools.append(h("button", { class: "btn small", onclick: () => {
      S.view = "lattice";
      S.latticeSource = "counter";
      emit("view");
    } }, "миры на поле"));
    if (tools.childNodes.length) box.append(tools);
    if (L2 && L2.note) box.append(h("p", { class: "lede" }, L2.note));
    return box;
  }
  function logicPicker() {
    const all = LOGIC_ORDER.concat(S.userSpecs.map((u) => u.id));
    return h(
      "details",
      { class: "raw" },
      h("summary", null, "Какие логики сравнивать"),
      h("div", { class: "logic-pick" }, all.map((id) => {
        const cb = h("input", { type: "checkbox", checked: S.logics.includes(id) });
        cb.addEventListener("change", () => {
          if (cb.checked && !S.logics.includes(id)) S.logics = all.filter((x) => x === id || S.logics.includes(x));
          if (!cb.checked) S.logics = S.logics.filter((x) => x !== id);
          if (!S.logics.length) S.logics = ["LP"];
          emit("all");
        });
        const L2 = logicInfo(id) || S.userSpecs.find((u) => u.id === id);
        return h("label", { title: L2 ? L2.name : id }, cb, logicName(id));
      }))
    );
  }
  function renderRight(root) {
    const scroll = root.scrollTop;
    clear(root);
    const a = S.analysis;
    root.append(h("div", { class: "panel-h" }, h("h2", null, "Паспорт вопроса")));
    if (!a) return;
    const triv = Object.entries(a.trivial || {}).filter(([id, v]) => v && S.logics.includes(id)).map(([id]) => logicName(id));
    root.append(h("p", { class: "lede" }, "Столбики — логики. ✓ следует, ✗ не следует, — не определено. Рамка — расходится с классикой. Щелчок — объяснение."));
    if (triv.length && a.mode !== "chunks") root.append(h("p", { class: "trivial" }, "Теория тривиальна (нет моделей) в: " + triv.join(", ") + " — там следует всё. Помечено точкой."));
    for (const q of S.d.queries) root.append(queryCard(q));
    const add = h("input", { class: "fx", placeholder: "новый вопрос…", spellcheck: "false" });
    const go = () => {
      const v = add.value.trim();
      if (!v) return;
      try {
        parseFormula(v);
      } catch (e) {
        add.classList.add("bad");
        add.title = e.message;
        return;
      }
      addQuery(v);
      emit("all");
    };
    add.addEventListener("keydown", (e) => {
      if (e.key === "Enter") go();
    });
    root.append(h("div", { class: "add-row" }, add, h("button", { class: "btn small", onclick: go }, "+")));
    const det = detail();
    if (det) root.append(det);
    root.append(logicPicker());
    root.append(h(
      "div",
      { class: "legend" },
      ["t", "f", "b", "n", "e"].map((g) => h("span", null, glyphEl(g, 14), { t: "истинно", f: "ложно", b: "пресыщение", n: "лакуна", e: "пустота" }[g]))
    ));
    root.scrollTop = scroll;
  }

  // src/ui/compute.js
  var worker = null;
  var failed = false;
  var seq = 0;
  var pending = /* @__PURE__ */ new Map();
  function getWorker() {
    if (worker || failed) return worker;
    try {
      const src = true ? '(()=>{var ot={not:{sym:"¬",ascii:"~",arity:1},cons:{sym:"∘",ascii:"@",arity:1},and:{sym:"∧",ascii:"&",arity:2,prec:4},or:{sym:"∨",ascii:"|",arity:2,prec:3},imp:{sym:"⊃",ascii:"->",arity:2,prec:2,right:!0},oimp:{sym:"→",ascii:"=>",arity:2,prec:2,right:!0},iff:{sym:"≡",ascii:"<->",arity:2,prec:1},oiff:{sym:"↔",ascii:"<=>",arity:2,prec:1}};function I(t,n="uni"){let e=a=>n==="ascii"?ot[a].ascii:ot[a].sym;function r(a,o,s){switch(a.t){case"atom":return a.n;case"top":return n==="ascii"?"T":"⊤";case"bot":return n==="ascii"?"F":"⊥";case"not":case"cons":return e(a.t)+r(a.a,9);case"st":return a.s+(n==="ascii"?"<"+r(a.a,0)+">":"⟨"+r(a.a,0)+"⟩");default:{let i=ot[a.t],c=r(a.a,i.prec,"l")+" "+e(a.t)+" "+r(a.b,i.prec,"r");return i.prec<o||i.prec===o&&(s===(i.right?"l":"r")||o===1)||a.t==="and"&&o===3?"("+c+")":c}}}return r(t,0)}var w=t=>I(t,"ascii");function K(t,n=new Set){return t.t==="atom"&&n.add(t.n),t.a&&K(t.a,n),t.b&&K(t.b,n),n}function v(t){let n=new Set;for(let e of t)K(e,n);return[...n].sort()}function U(t){return t.t==="cons"||(t.a?U(t.a):!1)||(t.b?U(t.b):!1)}function R(t){return t.t==="st"||(t.a?R(t.a):!1)||(t.b?R(t.b):!1)}function X(t,n=new Set){return t.t!=="atom"&&n.add(t.t),t.a&&X(t.a,n),t.b&&X(t.b,n),n}function Y(t,n=new Map){let e=w(t);return n.has(e)||(t.a&&Y(t.a,n),t.b&&Y(t.b,n),n.set(e,t)),n}var D=t=>({t:"atom",n:t}),m=t=>({t:"not",a:t}),L=(t,n)=>({t:"and",a:t,b:n}),F=(t,n)=>({t:"or",a:t,b:n});function S(t){switch(t.t){case"atom":case"top":case"bot":return t;case"not":return m(S(t.a));case"and":case"or":return{t:t.t,a:S(t.a),b:S(t.b)};case"imp":return F(m(S(t.a)),S(t.b));case"iff":{let n=S(t.a),e=S(t.b);return L(F(m(n),e),F(m(e),n))}default:return{t:t.t,a:t.a&&S(t.a),b:t.b&&S(t.b)}}}function ht(t){return t.statements.filter(n=>n.role==="axiom"&&n.formula&&!n.chunk).map(n=>n.formula)}function H(t){let n=t.values.length,e={kind:"matrix",id:t.id,name:t.name,short:t.short||t.id,note:t.note||"",values:t.values,glyph:t.glyph,designated:t.designated.slice(),isD:t.values.map((o,s)=>t.designated.includes(s)),not:t.not,and:t.and,or:t.or,oimp:t.oimp||null,cons:t.cons||null,top:t.top,bot:t.bot,k:n,source:t.source||"",paraconsistent:null,ownImpName:t.ownImpName||""},r={f:0,t:1,b:2,n:3,e:4};e.order=t.values.map((o,s)=>s).sort((o,s)=>(r[e.glyph[o]]??5)-(r[e.glyph[s]]??5)||o-s),e.imp=[],e.iff=[],e.oiffT=[];for(let o=0;o<n;o++){e.imp[o]=[],e.iff[o]=[],e.oiffT[o]=[];for(let s=0;s<n;s++)e.imp[o][s]=e.or[e.not[o]][s]}let a=e.oimp||e.imp;for(let o=0;o<n;o++)for(let s=0;s<n;s++)e.iff[o][s]=e.and[e.imp[o][s]][e.imp[s][o]],e.oiffT[o][s]=e.and[a[o][s]][a[s][o]];return e}function y(t,n,e){switch(n.t){case"atom":return e[n.n];case"top":return t.top;case"bot":return t.bot;case"not":return t.not[y(t,n.a,e)];case"cons":return t.cons[y(t,n.a,e)];case"and":return t.and[y(t,n.a,e)][y(t,n.b,e)];case"or":return t.or[y(t,n.a,e)][y(t,n.b,e)];case"imp":return t.imp[y(t,n.a,e)][y(t,n.b,e)];case"iff":return t.iff[y(t,n.a,e)][y(t,n.b,e)];case"oimp":return(t.oimp||t.imp)[y(t,n.a,e)][y(t,n.b,e)];case"oiff":return t.oiffT[y(t,n.a,e)][y(t,n.b,e)];default:throw new Error("неизвестный узел "+n.t)}}function N(t,n,e){switch(n.t){case"atom":{let r=e[n.n];return a=>a[r]}case"top":{let r=t.top;return()=>r}case"bot":{let r=t.bot;return()=>r}case"not":{let r=N(t,n.a,e),a=t.not;return o=>a[r(o)]}case"cons":{let r=N(t,n.a,e),a=t.cons;return o=>a[r(o)]}default:{let r=N(t,n.a,e),a=N(t,n.b,e),o=n.t==="oimp"?t.oimp||t.imp:n.t==="oiff"?t.oiffT:t[n.t];return s=>o[r(s)][a(s)]}}}var dt=t=>Array.from({length:t},(n,e)=>e),B=(t,n)=>dt(t).map(e=>dt(t).map(r=>n(e,r))),W={values:["0","½","1"],not:[2,1,0],and:B(3,Math.min),or:B(3,Math.max),top:2,bot:0},J=(t,n)=>t===n||t===0||n===3;function bt(t,n){return J(t,n)?t:J(n,t)?n:0}function kt(t,n){return J(t,n)?n:J(n,t)?t:3}var St={values:["f","n","b","t"],glyph:["f","n","b","t"],not:[3,1,2,0],and:B(4,bt),or:B(4,kt),top:3,bot:0},gt={CL:{id:"CL",name:"Классическая логика",short:"CL",values:["0","1"],glyph:["f","t"],designated:[1],not:[1,0],and:B(2,Math.min),or:B(2,Math.max),top:1,bot:0,note:"Эталон. Из противоречия здесь следует всё."},K3:{id:"K3",name:"K3 Клини",short:"K3",...W,glyph:["f","n","t"],designated:[2],note:"Третье значение — лакуна: ни истинно, ни ложно. Взрыв остаётся, пропадает исключённое третье.",source:"Priest 2008, 7.3"},LP:{id:"LP",name:"LP Приста",short:"LP",...W,glyph:["f","b","t"],designated:[1,2],note:"Те же таблицы, что у K3, но третье значение — пресыщение: и истинно, и ложно. Взрыва нет.",source:"Priest 1979; 2008, 7.4"},FDE:{id:"FDE",name:"FDE Белнапа–Данна",short:"FDE",...St,designated:[2,3],note:"Четыре значения: только истинно, только ложно, и то и другое, ни то ни другое. Тавтологий нет.",source:"Belnap 1977; Priest 2008, гл. 8; предикаты статуса — Priest 2010, §3.2"},RM3:{id:"RM3",name:"RM3",short:"RM3",...W,glyph:["f","b","t"],designated:[1,2],oimp:[[2,2,2],[0,1,2],[0,0,2]],ownImpName:"импликация RM3",note:"LP со своей импликацией →, для которой modus ponens верен.",source:"Priest 2008, 7.4.6"},L3:{id:"L3",name:"Ł3 Лукасевича",short:"Ł3",...W,glyph:["f","n","t"],designated:[2],oimp:[[2,2,2],[1,2,2],[0,1,2]],ownImpName:"импликация Лукасевича",note:"Контраст: «третье» здесь не «оба», и противоречие по-прежнему взрывает.",source:"Priest 2008, 7.3.8"},LFI1:{id:"LFI1",name:"LFI1",short:"LFI1",...W,glyph:["f","b","t"],designated:[1,2],oimp:[[2,2,2],[0,1,2],[0,1,2]],cons:[2,0,2],ownImpName:"импликация LFI1",note:"Логика формальной противоречивости с табличным ∘: ∘A истинно, когда A не пресыщено. Из A, ¬A, ∘A следует всё.",source:"Carnielli, Marcos, de Amo 2000, §2–3 (∘ = ¬•)"},FDEe:{id:"FDEe",name:"Катушкоти: FDE с пустотой",short:"FDEφ",values:["f","n","b","t","e"],glyph:["f","n","b","t","e"],designated:[2,3],not:[3,1,2,0,4],and:B(5,(t,n)=>t===4||n===4?4:bt(t,n)),or:B(5,(t,n)=>t===4||n===4?4:kt(t,n)),top:3,bot:0,note:"Пятое значение e — «ни один из четырёх углов» (пустота): входит e — выходит e. Углы выражаются предикатами статуса T⟨A⟩, F⟨A⟩, B⟨A⟩, N⟨A⟩, E⟨A⟩.",source:"Priest 2010, 4.2"}},q={};for(let t in gt)q[t]=H(gt[t]);var Ft=2e7,G=class extends Error{constructor(n,e){super("Слишком много атомов: "+n+" (оценок "+e+"^"+n+")"),this.n=n,this.k=e}};function Pt(t,n){let e=[],r=new Map,a=(i,c)=>{let u=I({t:"st",s:i,a:c});return r.has(u)||(r.set(u,!0),e.push({name:u,s:i,arg:c})),{t:"atom",n:u}},o=i=>{if(i.t==="st"){let c=o(i.a),l=()=>a("Tr",c),u=()=>a("Tr",m(c));switch(i.s){case"Tr":return l();case"Fa":return u();case"T":return L(l(),m(u()));case"F":return L(m(l()),u());case"B":return L(l(),u());case"N":return t.glyph.includes("e")?L(L(m(l()),m(u())),m(a("E",c))):L(m(l()),m(u()));case"E":return a("E",c)}}return i.a?{...i,a:o(i.a),b:i.b&&o(i.b)}:i};return{formulas:n.map(i=>i&&R(i)?o(i):i),pseudo:e}}function Nt(t,n,e){let r=Pt(t,e?n.concat([e]):n),a=e?r.formulas.slice(0,-1):r.formulas,o=e?r.formulas[r.formulas.length-1]:null,s=new Set(r.pseudo.map(h=>h.name)),i=o?a.concat([o]):a.slice(),c=new Map;for(let h of i)for(let d of K(h))c.set(d,(c.get(d)||0)+1);let l=v(i.concat(r.pseudo.map(h=>h.arg))).filter(h=>!s.has(h)).sort((h,d)=>(c.get(d)||0)-(c.get(h)||0)||(h<d?-1:1)),u=l.concat(r.pseudo.map(h=>h.name));if(Math.pow(t.k,l.length)*Math.pow(2,r.pseudo.length)>Ft)throw new G(u.length,t.k);let p=Object.fromEntries(u.map((h,d)=>[h,d])),g=u.map(()=>null),f=h=>t.glyph.indexOf(h);r.pseudo.forEach(h=>{let d=N(t,h.arg,p),M=p[h.name];if(h.s==="Tr"){let E=[f("t"),f("b")].filter(x=>x>=0),A=[f("f")];g[M]=x=>t.isD[d(x)]?E:A}else{let E=[f("t")],A=[f("f"),f("b")].filter(x=>x>=0);g[M]=x=>t.glyph[d(x)]==="e"?E:A}});let k=h=>{let d=-1;for(let M of K(h))d=Math.max(d,p[M]);return d},j=u.map(()=>[]),b=[];if(a.forEach((h,d)=>{let M={fn:N(t,h,p),premise:!0,i:d},E=k(h);E<0?b.push(M):j[E].push(M)}),o){let h={fn:N(t,o,p),premise:!1},d=k(o);d<0?b.push(h):j[d].push(h)}return{atoms:u,index:p,checks:j,ground:b,domains:g}}function $(t,n,e,r){let{atoms:a,checks:o,ground:s,domains:i}=Nt(t,n,e),c=(f,k)=>t.isD[f.fn(k)]===f.premise,l=new Array(a.length).fill(0);for(let f of s)if(!c(f,l))return{atoms:a,stopped:!1};let u=a.length,p=!1;function g(f){if(f===u){r(l)&&(p=!0);return}let k=i[f]?i[f](l):null,j=k?k.length:t.k;for(let b=0;b<j&&!p;b++){l[f]=k?k[b]:t.order[b];let h=!0;for(let d of o[f])if(!c(d,l)){h=!1;break}h&&g(f+1)}}return g(0),{atoms:a,stopped:p}}var _t=(t,n)=>Object.fromEntries(t.map((e,r)=>[e,n[r]]));function V(t,n){let e=new Set;for(let r of n)X(r,e);return e.has("cons")&&!t.cons?"в "+t.short+" нет связки ∘":e.has("st")&&!(t.glyph.includes("b")&&t.glyph.includes("n"))?"предикаты статуса определены только в FDE и FDEφ (Priest 2010)":null}function Z(t,n,e){let r=V(t,e?n.concat([e]):n);if(r)return{na:r};let a=null,{atoms:o}=$(t,n,e,s=>(a=s.slice(),!0));return a?{valid:!1,counter:_t(o,a)}:{valid:!0}}var Q=q.LP,jt=1;function Rt(t,n){let e=n.map(l=>F(D(l),m(D(l)))),r=[],{atoms:a}=$(Q,t.concat(e),null,l=>(r.push(l.slice()),!1)),o=r.map(l=>l.reduce((u,p,g)=>p===jt?u|1<<g:u,0)),s=[...new Set(o)],i=s.filter(l=>!s.some(u=>u!==l&&(u&l)===u)),c=new Set(i);return{atoms:a,models:r,masks:o,minimal:i,minSet:c}}function wt(t,n){let e=V(Q,t.concat(n?[n]:[]));if(e)return{na:e};let r=v(n?[n]:[]),a=Rt(t,r);if(a.atoms.length>24)return{na:"слишком много атомов для LPm"};let o=Object.fromEntries(a.atoms.map((i,c)=>[i,c])),s=n?N(Q,n,o):null;for(let i=0;i<a.models.length;i++)if(a.minSet.has(a.masks[i])&&s&&!Q.isD[s(a.models[i])])return{valid:!1,counter:Object.fromEntries(a.atoms.map((c,l)=>[c,a.models[i][l]])),quarantine:xt(a)};return{valid:!0,quarantine:xt(a)}}function xt(t){return t.minimal.map(n=>t.atoms.filter((e,r)=>n&1<<r))}var nt="__top",tt={t:"cimp",a:{t:"atom",n:nt},b:{t:"atom",n:nt}},yt=t=>m(L(t,m(t)));function O(t){switch(t.t){case"atom":return t;case"top":return tt;case"bot":return L(m(tt),yt(tt));case"not":return m(O(t.a));case"and":case"or":return{t:t.t,a:O(t.a),b:O(t.b)};case"cons":return yt(O(t.a));case"imp":return F(m(O(t.a)),O(t.b));case"iff":{let n=O(t.a),e=O(t.b);return L(F(m(n),e),F(m(e),n))}case"oimp":return{t:"cimp",a:O(t.a),b:O(t.b)};case"oiff":{let n=O(t.a),e=O(t.b);return L({t:"cimp",a:n,b:e},{t:"cimp",a:e,b:n})}default:throw new Error("C1: связка "+t.t+" не определена")}}var P=t=>t.t==="cimp"?"("+P(t.a)+" => "+P(t.b)+")":t.t==="atom"?t.n:t.t==="not"?"~"+P(t.a):"("+P(t.a)+(t.t==="and"?" & ":" | ")+P(t.b)+")",et=t=>1+(t.a?et(t.a):0)+(t.b?et(t.b):0);function It(t){let n=new Map,e=s=>{let i=P(s);return n.has(i)||n.set(i,{f:s,k:i}),n.get(i)};(function s(i){e(i),i.a&&s(i.a),i.b&&s(i.b)})(t);let r=P(t);for(let s of[...n.values()])s.k!==r&&e(m(s.f));let a=[...n.values()].sort((s,i)=>et(s.f)-et(i.f));a.forEach((s,i)=>{s.i=i});let o=s=>{let i=n.get(P(s));return i?i.i:-1};for(let s of a){let i=s.f;if(i.a&&(s.ia=o(i.a)),i.b&&(s.ib=o(i.b)),i.t==="not"){let c=i.a;if(c.t==="not")s.kind="nn",s.iB=o(c.a),s.iNB=o(c);else if(c.t==="atom")s.kind="na";else{let l=c.t==="and"&&(c.b.t==="not"&&P(c.b.a)===P(c.a)||c.a.t==="not"&&P(c.a.a)===P(c.b));s.kind=l?"ncontra":"nbin",s.iB=o(c.a),s.iNB=o(m(c.a)),s.iC=o(c.b),s.iNC=o(m(c.b))}}}return{nodes:a,root:n.get(r).i}}function At(t,n,e){let{nodes:r,root:a}=It(t),o=new Array(r.length).fill(-1),s=!1,i=(u,p)=>u>=0&&p>=0&&o[u]===1&&o[p]===1;function c(u){let p=u.f;switch(p.t){case"atom":return p.n===nt?[0,1]:[0,1];case"and":return[o[u.ia]&o[u.ib]];case"or":return[o[u.ia]|o[u.ib]];case"cimp":return[o[u.ia]===0||o[u.ib]===1?1:0];case"not":return o[u.ia]===0?[1]:u.kind==="na"?[0,1]:u.kind==="nn"?o[u.iB]===o[u.iNB]?[0,1]:[0]:u.kind==="ncontra"?[0]:i(u.iB,u.iNB)||i(u.iC,u.iNC)?[0,1]:[0];default:throw new Error(p.t)}}function l(u){if(!s){if(u===r.length){(n===null||o[a]===n)&&e(o,r)&&(s=!0);return}for(let p of c(r[u]))if(o[u]=p,l(u+1),s)return;o[u]=-1}}return l(0),{nodes:r,root:a}}var Lt=t=>t.length?t.reduce((n,e)=>L(n,e)):tt;function Mt(t,n,e){let r=t.map(O);return n?At({t:"cimp",a:Lt(r),b:O(n)},0,e):At(Lt(r),1,e)}function vt(t,n){let e=null;return Mt(t,n,(r,a)=>(e=Et(r,a),!0)),e?{valid:!1,counter:e}:{valid:!0}}function Et(t,n){let e={},r={};for(let o of n)o.f.t==="atom"&&o.f.n!==nt&&(e[o.f.n]=t[o.i]),o.f.t==="not"&&o.f.a.t==="atom"&&(r[o.f.a.n]=t[o.i]);let a={};for(let o in e)a[o]=e[o]===0?0:r[o]===1?2:1;return a}var Bt=14;function rt(t,n=new Map){return t.t==="oimp"&&n.set(w(t.a),t.a),t.t==="oiff"&&(n.set(w(t.a),t.a),n.set(w(t.b),t.b)),t.a&&rt(t.a,n),t.b&&rt(t.b,n),n}function C(t,n,e){switch(t.t){case"atom":return n[t.n];case"top":return 1;case"bot":return 0;case"not":return 1-C(t.a,n,e);case"and":return C(t.a,n,e)&C(t.b,n,e);case"or":return C(t.a,n,e)|C(t.b,n,e);case"imp":return 1-C(t.a,n,e)|C(t.b,n,e);case"iff":return C(t.a,n,e)===C(t.b,n,e)?1:0;case"oimp":return 1-e.get(w(t.a))|C(t.b,n,e);case"oiff":{let r=e.get(w(t.a)),a=e.get(w(t.b));return(1-r|C(t.b,n,e))&(1-a|r)}default:throw new Error("D2: связка "+t.t+" не определена")}}function st(t){return t.t==="cons"||t.a&&st(t.a)||t.b&&st(t.b)}function zt(t){let n=[],e=t.length;for(let r=0;r<1<<e;r++){let a={};t.forEach((o,s)=>{a[o]=r>>s&1}),n.push(a)}return n}function Kt(t){let n=[...t.keys()],e=[];for(let r=0;r<1<<n.length;r++){let a=new Map;n.forEach((o,s)=>a.set(o,r>>s&1)),e.push(a)}return e}function Dt(t,n){let e=n?t.concat([n]):t;if(e.some(st))return{na:"в D2 нет связки ∘"};let r=v(e);if(r.length>Bt)return{na:"слишком много атомов для D2"};let a=new Map;for(let s of e)rt(s,a);if(a.size>10)return{na:"слишком много дискуссивных импликаций"};let o=zt(r);for(let s of Kt(a)){let i=[...a].filter(([g])=>s.get(g)===0).map(([,g])=>g),c=[...a].filter(([g])=>s.get(g)===1).map(([,g])=>g),l=o.filter(g=>i.every(f=>C(f,g,s)===0)&&(!n||C(n,g,s)===0));if(!l.length)continue;let u=[],p=!0;for(let g of c.concat(t)){let f=l.find(k=>C(g,k,s)===1);if(!f){p=!1;break}u.includes(f)||u.push(f)}if(p)return u.length||u.push(l[0]),{valid:!1,worlds:u,atoms:r}}return{valid:!0}}var ct=["FDE","K3","LP"];function _(t){switch(t.t){case"oimp":return{t:"imp",a:_(t.a),b:_(t.b)};case"oiff":return{t:"iff",a:_(t.a),b:_(t.b)};default:return t.a?{...t,a:_(t.a),b:t.b&&_(t.b)}:t}}function at(t,n){let e=n==="+";if(t.t==="and")return e?{kind:"seq",out:[[t.a,"+"],[t.b,"+"]],name:"∧+"}:{kind:"split",out:[[[t.a,"−"]],[[t.b,"−"]]],name:"∧−"};if(t.t==="or")return e?{kind:"split",out:[[[t.a,"+"]],[[t.b,"+"]]],name:"∨+"}:{kind:"seq",out:[[t.a,"−"],[t.b,"−"]],name:"∨−"};if(t.t==="not"){let r=t.a;if(r.t==="not")return{kind:"seq",out:[[r.a,n]],name:"¬¬"};if(r.t==="and")return{kind:"seq",out:[[F(m(r.a),m(r.b)),n]],name:"¬∧"};if(r.t==="or")return{kind:"seq",out:[[L(m(r.a),m(r.b)),n]],name:"¬∨"}}return null}function Gt(t,n,e,r){let a=w(e),o=n.get(a)||{};if(r==="+"&&o.minus||r==="−"&&o.plus)return"A+ / A−";if(e.t==="top"&&r==="−")return"⊤−";if(e.t==="bot"&&r==="+")return"⊥+";if(e.t==="not"&&e.a.t==="top"&&r==="+")return"¬⊤+";if(e.t==="not"&&e.a.t==="bot"&&r==="−")return"¬⊥−";if(t==="K3"&&r==="+"){let s=e.t==="not"?w(e.a):w(m(e));if((n.get(s)||{}).plus)return"A+ / ¬A+ (K3)"}if(t==="LP"&&r==="−"){let s=e.t==="not"?w(e.a):w(m(e));if((n.get(s)||{}).minus)return"A− / ¬A− (LP)"}return null}var it=0;function Ot(t,n,e,r=600,a=!1){it=0;let o=n.map(b=>[_(S(_(b))),"+"]);e&&o.push([_(S(_(e))),"−"]);let s={id:it++,f:null,s:null,children:[]},i=0,c=!1;function l(b,h,d,M,E){let A=b;for(let[x,T]of h){let z={id:it++,f:x,s:T,rule:M,from:E,children:[],closed:null};i++,A.children.push(z),A=z;let ft=Gt(t,d.lits,x,T),pt=w(x),mt=d.lits.get(pt)||{};if(d.lits.set(pt,T==="+"?{...mt,plus:!0}:{...mt,minus:!0}),at(x,T)&&d.todo.push([x,T,z.id]),ft)return z.closed=ft,{tip:A,closed:!0}}return{tip:A,closed:!1}}let u=[],p={todo:[],lits:new Map},g=l(s,o,p,"посылка",null),f=g.closed?[]:[{...p,tip:g.tip}];for(;f.length;){if(i>r){c=!0;break}let b=f.pop(),h=b.todo.findIndex(([x,T])=>at(x,T).kind==="seq");if(h<0&&(h=0),!b.todo.length){if(b.tip.open=!0,u.push(b),a)break;continue}let[d,M,E]=b.todo.splice(h,1)[0],A=at(d,M);if(A.kind==="seq"){let x=l(b.tip,A.out,b,A.name,E);x.closed||f.push({...b,tip:x.tip})}else for(let x=A.out.length-1;x>=0;x--){let T={todo:b.todo.slice(),lits:new Map(b.lits)},z=l(b.tip,A.out[x],T,A.name,E);z.closed||f.push({...T,tip:z.tip})}}let k=u.map(b=>Vt(b.lits)),j=k.length?$t(t,k,n,e):null;return{root:s,open:k,model:j,valid:!c&&k.length===0,overflow:c&&k.length===0,size:i}}function Vt(t){let n=new Set,e=new Set,r=new Set;for(let[o,s]of t){/^[a-z][a-z0-9_]*$/.test(o)&&(r.add(o),s.plus&&n.add(o));let i=/^~([a-z][a-z0-9_]*)$/.exec(o);i&&(r.add(i[1]),s.plus&&e.add(i[1]))}let a={};for(let o of r)a[o]=n.has(o)&&e.has(o)?"b":n.has(o)?"t":e.has(o)?"f":"n";return a}var Wt={FDE:{f:0,n:1,b:2,t:3},K3:{f:0,n:1,t:2},LP:{f:0,b:1,t:2}};function $t(t,n,e,r){let a=q[t],o=Wt[t],s=v(r?e.concat([r]):e),i=c=>e.every(l=>a.isD[y(a,l,c)])&&(!r||!a.isD[y(a,r,c)]);for(let c of n){let l={},u=[];for(let f of s){let k=c[f]||"n";o[k]===void 0?u.push(f):l[f]=o[k]}let p=Object.values(o),g=f=>{if(f===u.length)return i(l);for(let k of p)if(l[u[f]]=k,g(f+1))return!0;return!1};if(u.length<=8&&g(0))return{...l}}return null}function lt(t,n,e,r={}){try{let a=q[t]||r[t];return a?Z(a,n,e):t==="LPm"?wt(n,e):(t==="C1"||t==="D2")&&n.concat(e?[e]:[]).some(R)?{na:"предикаты статуса определены только в FDE и FDEφ (Priest 2010)"}:t==="C1"?vt(n,e):t==="D2"?Dt(n,e):{na:"неизвестная логика "+t}}catch(a){if(!(a instanceof G))throw a;let o=e?n.concat([e]):n;if(ct.includes(t)&&e&&!o.some(U)&&!o.some(R)){let s=Ot(t,n,e,4e4,!0);if(!s.overflow)return s.valid?{valid:!0,via:"tableau"}:{valid:!1,counter:s.model||void 0,via:"tableau"}}return{na:"слишком много атомов ("+a.n+")"+(ct.includes(t)?", и дерево таблиц тоже слишком велико":"; сузьте вопрос или проверьте его в FDE, K3, LP — там решают таблицы"),big:!0}}}function Ht(t,n=[]){let e=v(t.concat(n)),r=new Map,a=(o,s,i)=>{let c=w(o);r.has(c)||r.set(c,{f:o,k:c,group:s,kind:i})};for(let o of e)a(D(o),o,"lit"),a(m(D(o)),o,"lit");for(let o of t.concat(n))for(let[,s]of Y(o))a(s,Jt(s)||"·","sub");for(let o of e)a(L(D(o),m(D(o))),o,"contra");if(e.length<=10)for(let o=0;o<e.length;o++)for(let s=o+1;s<e.length;s++)for(let i of[D(e[o]),m(D(e[o]))])for(let c of[D(e[s]),m(D(e[s]))])a(L(i,c),e[o],"pair");return{atoms:e,stars:[...r.values()]}}function Jt(t){return v([t])[0]}var ut={C1:8,LPm:11,D2:12};function Ct(t,n,e=[],r={},a=6e3){let o=Ht(n,e),s={},i=Date.now();for(let c of t){let l=q[c]||r[c];if(ut[c]&&o.atoms.length>ut[c]){s[c]={na:"небо "+c+" считается до "+ut[c]+" атомов"};continue}if(Date.now()-i>a){s[c]={na:"не успели посчитать — слишком большое досье"};continue}try{let u=n.concat(o.stars.map(p=>p.f)).some(R);if(l&&u&&!V(l,n)){let p={};for(let g of o.stars){let f=lt(c,n,g.f,r);p[g.k]=f.na?null:f.valid}s[c]={stars:p}}else if(l&&!V(l,n.concat(o.stars.map(p=>p.f)))){let g=o.atoms.filter(d=>!v(n).includes(d)),f=[],k=[],{atoms:j}=$(l,n,null,d=>(k.push(d.slice()),k.length>2e5));if(k.length>2e5){s[c]={na:"слишком много моделей"};continue}for(let d of k){let M=[Object.fromEntries(j.map((E,A)=>[E,d[A]]))];for(let E of g)M=M.flatMap(A=>Array.from({length:l.k},(x,T)=>({...A,[E]:T})));if(f.push(...M),f.length>4e5)break}let b={},h=f.length>0;for(let d of o.stars)b[d.k]=f.every(M=>l.isD[Zt(l,d.f,M)]);s[c]={stars:b,trivial:!h}}else if(l)s[c]={na:"связка ∘ не определена"};else{let p={};for(let g of o.stars){let f=lt(c,n,g.f,r);p[g.k]=f.na?null:f.valid}s[c]={stars:p}}}catch(u){if(u instanceof G)s[c]={na:"слишком много атомов"};else throw u}}return{...o,lit:s}}function Zt(t,n,e){return y(t,n,e)}var Hn=q.FDE;var ee=q.CL;function nn(t=[]){let n={};for(let e of t)n[e.id]=H(e);return n}function qt(t,n,e={}){let r=nn(e.userSpecs),a=t.mode==="chunks"?t.statements.filter(o=>o.role==="axiom"&&o.formula).map(o=>o.formula):ht(t);return Ct(n,a,t.queries.filter(o=>o.formula).map(o=>o.formula),r)}self.onmessage=t=>{let{id:n,task:e,d:r,logics:a,userSpecs:o}=t.data;try{e==="sky"?self.postMessage({id:n,ok:qt(r,a,{userSpecs:o})}):self.postMessage({id:n,error:"неизвестная задача "+e})}catch(s){self.postMessage({id:n,error:String(s&&s.message||s)})}};})();\n' : null;
      if (!src || typeof Worker === "undefined") {
        failed = true;
        return null;
      }
      const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
      worker = new Worker(url);
      worker.onmessage = (e) => {
        const p = pending.get(e.data.id);
        if (!p) return;
        pending.delete(e.data.id);
        if (e.data.error) p.reject(new Error(e.data.error));
        else p.resolve(e.data.ok);
      };
      worker.onerror = () => {
        failed = true;
        worker = null;
        for (const [, p] of pending) p.fallback();
        pending.clear();
      };
    } catch (e) {
      failed = true;
      worker = null;
    }
    return worker;
  }
  function computeSky(d, logics, userSpecs) {
    const sync = () => skyFor(d, logics, { userSpecs });
    const w = getWorker();
    if (!w) return Promise.resolve().then(sync);
    return new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject, fallback: () => {
        try {
          resolve(sync());
        } catch (e) {
          reject(e);
        }
      } });
      w.postMessage({ id, task: "sky", d, logics, userSpecs });
    });
  }
  var workerState = () => worker ? "поток" : failed ? "главный поток" : "ещё не запущен";

  // src/ui/field.js
  var W = 820;
  var H = 520;
  function L(id) {
    return logicInfo(id) || userLogicsFrom(S.userSpecs)[id] || S.userSpecs.find((u) => u.id === id);
  }
  function positions(glyphs) {
    const base = { f: [190, 270], t: [630, 270], b: [410, 110], n: [410, 430], e: [700, 450] };
    const out = [];
    const used = {};
    glyphs.forEach((g, i) => {
      let p = base[g] ? base[g].slice() : [140 + i * 110, 270];
      used[g] = (used[g] || 0) + 1;
      if (used[g] > 1) p = [p[0] + (used[g] - 1) * 60, p[1] + (used[g] - 1) * 50];
      out.push(p);
    });
    return out;
  }
  function latticeEdges(glyphs) {
    const has = (g) => glyphs.includes(g);
    const idx2 = (g) => glyphs.indexOf(g);
    const e = [];
    if (has("b")) {
      e.push([idx2("f"), idx2("b")], [idx2("b"), idx2("t")]);
    }
    if (has("n")) {
      e.push([idx2("f"), idx2("n")], [idx2("n"), idx2("t")]);
    }
    if (!has("b") && !has("n") && has("f") && has("t")) e.push([idx2("f"), idx2("t")]);
    return e.filter(([a, b]) => a >= 0 && b >= 0);
  }
  function drawLattice(svg, logicId, valuation, opts = {}) {
    const info = L(logicId);
    const glyphs = info.glyph;
    const pos = positions(glyphs);
    svg.append(s("defs", null, s("filter", { id: "glow", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 2.2, result: "b" }), s("feMerge", null, s("feMergeNode", { in: "b" }), s("feMergeNode", { in: "SourceGraphic" })))));
    svg.append(s("text", { x: 60, y: 500, class: "lat-axis", text: "ложь ← истинность → истина" }));
    svg.append(s("text", { x: 20, y: 30, class: "lat-axis", text: "↑ информация: больше сказано" }));
    svg.append(s("text", { x: W - 20, y: 30, "text-anchor": "end", class: "lat-cap", text: (info.name || logicId) + (info.designated ? " · обозначены: " + info.designated.map((i) => info.values[i]).join(", ") : "") }));
    for (const [a, b] of latticeEdges(glyphs)) svg.append(s("line", { class: "lat-edge", x1: pos[a][0], y1: pos[a][1], x2: pos[b][0], y2: pos[b][1] }));
    const des = info.designated || [];
    glyphs.forEach((g, i) => {
      const [x, y] = pos[i];
      if (des.includes(i)) svg.append(s("circle", { cx: x, cy: y, r: 30, fill: "none", stroke: "var(--accent)", "stroke-width": 1, "stroke-dasharray": "3 3", opacity: 0.7 }, s("title", { text: "обозначенное значение" })));
      svg.append(s("circle", { class: "lat-node", cx: x, cy: y, r: 24 }));
      svg.append(glyphSvg(g, 15, x, y));
      svg.append(s("text", { x, y: y + 44, "text-anchor": "middle", class: "lat-axis", text: info.values[i] + " — " + (GLYPH_TITLE[g] || "") }));
    });
    if (!valuation) return;
    const groups = {};
    for (const a of Object.keys(valuation).sort()) {
      const v = valuation[a];
      (groups[v] = groups[v] || []).push(a);
    }
    const texts = new Map(S.d.atoms.map((a) => [a.n, a.text]).concat(Object.entries(opts.labels || {})));
    const t0 = (a) => {
      const t = texts.get(a) || "";
      return t.length > 30 ? t.slice(0, 29) + "…" : t;
    };
    for (const v in groups) {
      const [x, y] = pos[v] || [W / 2, H / 2];
      const list = groups[v];
      const right = x < W / 2 ? 1 : x > W / 2 + 10 ? -1 : 1;
      list.forEach((a, k) => {
        const col = Math.floor(k / 6), row = k % 6;
        const tt = t0(a);
        const wdt = Math.min(230, 22 + a.length * 7.5 + tt.length * 5.6);
        const cx = x + right * (44 + col * 238) + (right < 0 ? -wdt : 0);
        const cy = y - 50 + row * 22 + (y > 300 ? -40 : 0);
        const t = texts.get(a) || "";
        const g = s(
          "g",
          { class: "atom-chip" + (opts.focus && opts.focus.includes(a) ? " focus" : ""), transform: `translate(${cx},${cy})` },
          s("title", { text: a + (t ? " — " + t : "") + " : " + info.values[v] }),
          s("rect", { x: 0, y: -12, rx: 9, width: wdt, height: 19 }),
          s("text", { x: 8, y: 2, text: a }),
          s("text", { x: 8 + a.length * 7.5 + 6, y: 2, class: "sub", text: tt })
        );
        svg.append(g);
      });
    }
  }
  function svgRoot() {
    return s("svg", { viewBox: `0 0 ${W} ${H}`, class: "lattice", role: "img" });
  }
  function latticeView(field, note) {
    const id = ["CP", "DISC", "BEL"].includes(S.sel.logic) ? "LP" : S.sel.logic;
    const info = L(id);
    const a = S.analysis;
    const q = a.queries && a.queries.find((x) => x.id === S.sel.query);
    const r = q ? q.verdicts[id] : null;
    const bar = h("div", { class: "navbar" });
    if (id === "D2") {
      clear(field);
      const worlds = r && r.worlds ? r.worlds : null;
      field.append(h(
        "div",
        { class: "field-msg" },
        h("h3", null, "D2: модели — это дискуссии, наборы миров-участников"),
        worlds ? h(
          "div",
          null,
          h("p", null, "Контрпример к «" + show(q.formula) + "»:"),
          h(
            "table",
            { class: "tell", style: { maxWidth: "520px", margin: "0 auto" } },
            h("thead", null, h("tr", null, h("th", null, "участник"), Object.keys(worlds[0]).sort().map((x) => h("th", null, x)))),
            h("tbody", null, worlds.map((w, i) => h("tr", null, h("td", null, i + 1), Object.keys(w).sort().map((x) => h("td", null, glyphEl(w[x] ? "t" : "f", 14))))))
          )
        ) : h("p", null, r && r.valid ? "Вывод принимается во всякой дискуссии, где приняты посылки." : "Выберите вопрос, чтобы увидеть дискуссию-контрпример.")
      ));
      note.textContent = "Каждый участник рассуждает классически; тезис принят, если его держится хотя бы один.";
      return;
    }
    let list = [], focus = [], caption = "";
    if (S.latticeSource === "counter" && r && r.counter) {
      const val2 = {};
      for (const k in r.counter) if (!k.startsWith("__")) val2[k] = r.counter[k];
      list = [val2];
      caption = "контрпример: посылки обозначены, «" + show(q.formula) + "» — нет";
    } else {
      const m = modelsFor(S.d, id, { userSpecs: S.userSpecs, max: 300 });
      if (m.na) {
        clear(field);
        field.append(h("div", { class: "field-msg" }, logicName(id) + ": " + m.na));
        note.textContent = "";
        return;
      }
      list = m.list.map((v) => {
        const o = { ...v };
        return o;
      });
      caption = list.length ? "модели досье" + (m.truncated ? " (первые " + list.length + ")" : "") : "у досье нет моделей — теория тривиальна";
      if (m.free && m.free.length) caption += "; свободны: " + m.free.join(", ");
      if (id === "LPm" && m.quarantine) caption += ". " + quarantineText(m.quarantine);
    }
    if (S.modelIdx >= list.length) S.modelIdx = 0;
    const val = list[S.modelIdx] || null;
    if (val) focus = Object.keys(val).filter((a2) => ["b", "n", "e"].includes(info.glyph[val[a2]]));
    clear(field);
    const svg = svgRoot();
    drawLattice(svg, id, val, { focus });
    field.append(svg);
    bar.append(
      h("button", { title: "модели досье", "aria-pressed": S.latticeSource === "models", onclick: () => {
        S.latticeSource = "models";
        S.modelIdx = 0;
        emit("view");
      }, style: { fontWeight: S.latticeSource === "models" ? "600" : "400" } }, "модели"),
      r && r.counter ? h("button", { title: "контрпример к выбранному вопросу", onclick: () => {
        S.latticeSource = "counter";
        emit("view");
      }, style: { fontWeight: S.latticeSource === "counter" ? "600" : "400" } }, "контрпример") : null,
      list.length > 1 ? h("span", null, h("button", { "aria-label": "предыдущая", onclick: () => {
        S.modelIdx = (S.modelIdx - 1 + list.length) % list.length;
        emit("view");
      } }, "◀"), S.modelIdx + 1 + " / " + list.length, h("button", { "aria-label": "следующая", onclick: () => {
        S.modelIdx = (S.modelIdx + 1) % list.length;
        emit("view");
      } }, "▶")) : null
    );
    field.append(bar);
    note.textContent = logicName(id) + ": " + caption + ".";
  }
  var skyCache = { key: "", data: null };
  function skyView(field, note) {
    const ids = S.logics.filter((x) => !["CP", "DISC", "BEL"].includes(x));
    const ck = JSON.stringify([S.d.statements.map((x) => x.role + x.src + (x.chunk || "")), S.d.queries.map((x) => x.src), ids, S.d.mode]);
    if (skyCache.key !== ck) {
      skyCache = { key: ck, data: null, err: null };
      const myKey = ck;
      computeSky(S.d, ids, S.userSpecs).then((data2) => {
        if (skyCache.key !== myKey) return;
        skyCache.data = data2;
        if (S.view === "sky") emit("view");
      }).catch((e) => {
        if (skyCache.key === myKey) {
          skyCache.err = e.message;
          if (S.view === "sky") emit("view");
        }
      });
    }
    if (!skyCache.data) {
      clear(field);
      field.append(h("div", { class: "field-msg" }, skyCache.err ? "Небо не посчиталось: " + skyCache.err : "Небо считается…"));
      note.textContent = "";
      return;
    }
    const data = skyCache.data;
    const id = ids.includes(S.sel.logic) ? S.sel.logic : ids[0];
    const lit = data.lit[id];
    clear(field);
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "sky", role: "img" });
    svg.append(s("defs", null, s("filter", { id: "glow", x: "-80%", y: "-80%", width: "260%", height: "260%" }, s("feGaussianBlur", { stdDeviation: 2.4, result: "b" }), s("feMerge", null, s("feMergeNode", { in: "b" }), s("feMergeNode", { in: "SourceGraphic" })))));
    const atoms = data.atoms;
    const cx = W / 2, cy = H / 2 + 10, R = Math.min(190, 70 + atoms.length * 18);
    const centers = {};
    atoms.forEach((a, i) => {
      const ang = -Math.PI / 2 + i / Math.max(1, atoms.length) * Math.PI * 2;
      centers[a] = [cx + R * Math.cos(ang) * 1.45, cy + R * Math.sin(ang)];
    });
    const counts = {};
    const pos = {};
    for (const st of data.stars) {
      const ats = [...new Set(st.k.match(/[a-z][a-z0-9_]*/g) || [])];
      let p;
      if (st.kind === "pair" && ats.length >= 2) {
        const a = centers[ats[0]], b = centers[ats[1]];
        const k = counts[st.k.slice(0, 1) + ats.join()] = (counts[st.k.slice(0, 1) + ats.join()] || 0) + 1;
        const t = 0.35 + 0.1 * (k % 4);
        p = [a[0] * (1 - t) + b[0] * t + (k % 2 ? 8 : -8), a[1] * (1 - t) + b[1] * t + (k > 2 ? 8 : -8)];
      } else {
        const c = centers[st.group] || [cx, cy];
        const k = counts[st.group] = (counts[st.group] || 0) + 1;
        const ang = k * 2.39996, rr = 7 + Math.sqrt(k) * 11;
        p = [c[0] + rr * Math.cos(ang), c[1] + rr * Math.sin(ang)];
      }
      pos[st.k] = p;
    }
    for (const a of atoms) {
      const [x, y] = centers[a];
      const t = (S.d.atoms.find((z) => z.n === a) || {}).text || "";
      svg.append(s("text", { x, y: y - 46, "text-anchor": "middle", class: "const-label", text: a + (t ? " · " + (t.length > 22 ? t.slice(0, 21) + "…" : t) : "") }));
    }
    const tip = h("div", { class: "sky-tip", hidden: true });
    let litCount = 0;
    const contra = data.stars.filter((st) => st.kind === "contra" && lit && lit.stars && lit.stars[st.k]).map((st) => pos[st.k]);
    const origin = contra[0] || [cx, cy];
    for (const st of data.stars) {
      const [x, y] = pos[st.k];
      const on = lit && lit.stars ? lit.stars[st.k] : null;
      if (on) litCount++;
      const dist = Math.hypot(x - origin[0], y - origin[1]);
      const qf = S.d.queries.find((q) => q.id === S.sel.query);
      const isQ = qf && qf.formula && key(qf.formula) === st.k;
      const c = s("circle", { class: "star " + (on ? "on" : "off") + (isQ ? " focus" : ""), cx: x, cy: y, r: st.kind === "lit" ? 4.2 : st.kind === "contra" ? 4.6 : 3, style: "transition-delay:" + (on ? Math.round(dist * 1.6) : 0) + "ms" });
      const f = data.stars.find((z) => z.k === st.k).f;
      c.addEventListener("mouseenter", () => {
        tip.hidden = false;
        tip.textContent = show(f) + (on ? "  — следует" : on === false ? "  — не следует" : "");
        tip.style.left = x / W * field.clientWidth + 10 + "px";
        tip.style.top = y / H * field.clientHeight + 6 + "px";
      });
      c.addEventListener("mouseleave", () => {
        tip.hidden = true;
      });
      svg.append(c);
    }
    svg.append(s("text", { x: 16, y: 26, class: "lat-cap", text: "Небо следствий · " + (L(id) ? L(id).name : id) }));
    svg.append(s("text", { x: 16, y: H - 14, class: "lat-axis", text: lit && lit.na ? lit.na : "горит " + litCount + " из " + data.stars.length + (lit && lit.trivial ? " — моделей нет, взрыв" : "") }));
    field.append(svg, tip);
    const bar = h("div", { class: "navbar" }, ids.map((x) => h("button", { style: { fontWeight: x === id ? "700" : "400", color: x === id ? "var(--accent)" : "" }, onclick: () => {
      S.sel.logic = x;
      emit("view");
    } }, logicName(x))));
    field.append(bar);
    note.textContent = "Звезда — формула конечного языка-кандидата: атомы и их отрицания, подформулы досье, A ∧ ¬A, пары литералов. Горит — следует из досье в выбранной логике. Замыкание взято в этом конечном языке, не во всём.";
  }
  var tabStep = Infinity;
  function tableauView(field, note) {
    const id = ["FDE", "K3", "LP"].includes(S.tabLogic) ? S.tabLogic : "LP";
    const q = S.d.queries.find((x) => x.id === S.sel.query);
    clear(field);
    const bar = h(
      "div",
      { class: "tab-bar" },
      h("span", null, "Таблицы Приста:"),
      h("div", { class: "seg" }, ["FDE", "K3", "LP"].map((x) => h("button", { "aria-pressed": x === id, onclick: () => {
        S.tabLogic = x;
        tabStep = Infinity;
        emit("view");
      } }, x))),
      h("button", { class: "btn small", onclick: () => {
        tabStep = tabStep === Infinity ? 1 : tabStep + 1;
        emit("view");
      } }, "шаг ▸"),
      h("button", { class: "btn small", onclick: () => {
        tabStep = Infinity;
        emit("view");
      } }, "всё")
    );
    field.append(bar);
    if (!q || !q.formula) {
      field.append(h("div", { class: "field-msg" }, "Выберите вопрос справа."));
      note.textContent = "";
      return;
    }
    const prem = S.d.mode === "chunks" ? S.d.statements.filter((x) => x.role === "axiom" && x.formula).map((x) => x.formula) : premisesOf(S.d);
    if (prem.concat([q.formula]).some(hasCons3)) {
      field.append(h("div", { class: "field-msg" }, "В FDE, K3 и LP нет связки ∘."));
      return;
    }
    if (prem.concat([q.formula]).some(hasStatus)) {
      field.append(h("div", { class: "field-msg" }, "Для предикатов статуса таблиц нет: Прист (2010) даёт для них систему правил, а не таблицы. Вердикт — справа, контрпример — на решётке."));
      return;
    }
    const t = buildTableau(id, prem, q.formula, 900);
    field.append(tableauSvg(t.root));
    const info = t.overflow ? "Дерево слишком велико (больше 900 узлов) — вердикт смотрите справа." : t.valid ? "Все ветви закрыты: следует в " + id + "." : "Есть открытая ветвь: не следует в " + id + ". Контрмодель с ветви: " + Object.entries(t.model || {}).map(([a, v]) => a + " = " + L(id).glyph[v]).join(", ") + ".";
    note.textContent = info + " Знак «+» — формула истинна, «−» — не истинна. Ветвь закрывается, если на ней A+ и A−" + (id === "K3" ? ", или A+ и ¬A+" : id === "LP" ? ", или A− и ¬A−" : "") + ".";
  }
  var CH = 7.7;
  var LH = 21;
  var GAP = 26;
  function blocks(n) {
    const b = { lines: [], kids: [] };
    let cur = n;
    for (; ; ) {
      if (cur.f) b.lines.push(cur);
      if (cur.children.length === 1) {
        cur = cur.children[0];
        continue;
      }
      if (cur.children.length > 1) b.kids = cur.children.map(blocks);
      break;
    }
    return b;
  }
  var lineText = (n) => show(n.f) + " , " + n.s;
  function measure(b) {
    const own = Math.max(60, ...b.lines.map((n) => (lineText(n).length + (n.rule && n.rule !== "посылка" ? n.rule.length + 2 : 0)) * CH + 20));
    const kidsW = b.kids.reduce((a, k) => a + measure(k), 0) + GAP * Math.max(0, b.kids.length - 1);
    b.w = Math.max(own, kidsW);
    b.ownH = b.lines.length * LH + (b.lines.some((n) => n.closed || n.open) ? LH : 0);
    return b.w;
  }
  function height(b) {
    return b.ownH + (b.kids.length ? 18 + Math.max(...b.kids.map(height)) : 0);
  }
  function tableauSvg(root) {
    const b = blocks(root);
    measure(b);
    const Wt = b.w + 40, Ht = height(b) + 40;
    const svg = s("svg", { viewBox: `0 0 ${Wt} ${Ht}`, class: "tableau", role: "img", style: `width:${Math.max(Wt, 300)}px;height:${Ht}px` });
    let order = 0;
    const draw = (b2, x, y) => {
      const cx = x + b2.w / 2;
      let yy = y;
      for (const n of b2.lines) {
        order++;
        const hide = order > tabStep;
        const g = s("g", { class: "tn" + (hide ? " hide" : "") + (n.closed ? " closed" : "") });
        g.append(s("text", { x: cx, y: yy + 14, "text-anchor": "middle", class: "tn-f", text: lineText(n) }));
        if (n.rule && n.rule !== "посылка") g.append(s("text", { x: cx + lineText(n).length * CH / 2 + 8, y: yy + 14, class: "tn-rule", text: n.rule }));
        svg.append(g);
        yy += LH;
        if (!hide && n.closed) {
          svg.append(s("text", { x: cx, y: yy + 14, "text-anchor": "middle", class: "tn-x", text: "× " + n.closed }));
          yy += LH;
        }
        if (!hide && n.open) {
          svg.append(s("text", { x: cx, y: yy + 14, "text-anchor": "middle", class: "tn-o", text: "○ открыта" }));
          yy += LH;
        }
      }
      if (!b2.kids.length) return;
      const top = y + b2.ownH + 4;
      const total = b2.kids.reduce((a, k) => a + k.w, 0) + GAP * (b2.kids.length - 1);
      let kx = cx - total / 2;
      const centers = b2.kids.map((k) => {
        const c = kx + k.w / 2;
        kx += k.w + GAP;
        return c;
      });
      svg.append(s("line", { class: "tn-edge", x1: centers[0], y1: top + 6, x2: centers[centers.length - 1], y2: top + 6 }));
      svg.append(s("line", { class: "tn-edge", x1: cx, y1: top - 2, x2: cx, y2: top + 6 }));
      kx = cx - total / 2;
      for (const k of b2.kids) {
        draw(k, kx, top + 14);
        kx += k.w + GAP;
      }
    };
    draw(b, 20, 16);
    return svg;
  }
  function hasCons3(f) {
    return f.t === "cons" || f.a && hasCons3(f.a) || f.b && hasCons3(f.b);
  }
  var cpRound = Infinity;
  function chunksView(field, note) {
    const a = S.analysis;
    clear(field);
    if (!a.chunks || !S.d.chunks.length) {
      field.append(h("div", { class: "field-msg" }, "Заведите отсеки слева."));
      return;
    }
    const st = a.chunks.state;
    const rounds = a.chunks.rounds;
    const arrival = {};
    rounds.forEach((r, i) => r.forEach((fl) => {
      arrival[fl.to + "|" + key(fl.formula)] = i + 1;
    }));
    const n = st.length;
    const bw = Math.min(260, (W - 40) / n - 30), gap = (W - n * bw) / (n + 1);
    const lineH = 18;
    const maxLines = Math.max(...st.map((c) => c.formulas.length), 3);
    const bh = 60 + maxLines * lineH;
    const HH = Math.max(H, bh + 180);
    const svg = s("svg", { viewBox: `0 0 ${W} ${HH}`, class: "chunkmap", role: "img" });
    svg.append(s("defs", null, s("marker", { id: "arr", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, s("path", { d: "M0,0L10,5L0,10Z", fill: "var(--dim)" }))));
    const X = {};
    st.forEach((c, i) => {
      X[c.id] = gap + i * (bw + gap);
    });
    const top = 110;
    S.d.channels.forEach((ch, k) => {
      if (X[ch.from] === void 0 || X[ch.to] === void 0) return;
      const x1 = X[ch.from] + bw / 2, x2 = X[ch.to] + bw / 2;
      const lift = 40 + k % 3 * 18;
      const forward = x2 > x1;
      const y = forward ? top : top + bh;
      const dy = forward ? -lift : lift;
      svg.append(s("path", { class: "ch", d: `M${x1},${y} C${x1},${y + dy} ${x2},${y + dy} ${x2},${y}`, "marker-end": "url(#arr)" }));
      svg.append(s("text", { class: "ch-label", x: (x1 + x2) / 2, y: y + dy + (forward ? -6 : 16), "text-anchor": "middle", text: ch.from + " → " + ch.to + ": " + filterLabel(ch.filter) }));
    });
    st.forEach((c) => {
      const x = X[c.id];
      const out = S.d.output === c.id;
      svg.append(s("rect", { class: "box" + (out ? " out" : "") + (c.broken ? " broken" : ""), x, y: top, width: bw, height: bh, rx: 10 }));
      svg.append(s("text", { class: "cname", x: x + 12, y: top + 24, text: c.id + " · " + (c.name.length > 24 ? c.name.slice(0, 23) + "…" : c.name) }));
      if (out) svg.append(s("text", { class: "ch-label", x: x + bw - 10, y: top + 24, "text-anchor": "end", text: "выход" }));
      if (c.broken) svg.append(s("text", { class: "ch-label", x: x + 12, y: top + bh - 10, text: c.initiallyBroken ? "противоречив сам по себе" : "прорван: просочилось противоречие", style: "fill:var(--warn)" }));
      let row = 0;
      c.formulas.forEach((f) => {
        const k = key(f);
        const arr = arrival[c.id + "|" + k];
        if (arr && arr > cpRound) return;
        const from = c.origin[k];
        const t = show(f) + (from && from !== "своё" ? "   ← " + from : "");
        svg.append(s("text", { class: "cf" + (from && from !== "своё" ? " in" : ""), x: x + 14, y: top + 48 + row * lineH, text: t.length > 34 ? t.slice(0, 33) + "…" : t }, s("title", { text: show(f) })));
        row++;
      });
    });
    const q = a.queries.find((x) => x.id === S.sel.query);
    if (q) {
      const r = q.verdicts.CP;
      svg.append(s("text", { class: "lat-cap", x: 16, y: HH - 20, text: "Вопрос «" + show(q.formula) + "» в выходном отсеке: " + (r.na ? r.na : r.valid ? "следует" : "не следует") + (r.broken ? " (отсек прорван)" : "") }));
    }
    svg.append(s("text", { class: "lat-cap", x: 16, y: 28, text: "Порция и просачивание · " + (rounds.length ? "просачиваний: " + rounds.length + (cpRound !== Infinity ? " (показано " + Math.min(cpRound, rounds.length) + ")" : "") : "ничего не просочилось") }));
    field.append(svg);
    const bar = h(
      "div",
      { class: "navbar" },
      h("button", { onclick: () => {
        cpRound = 0;
        emit("view");
      } }, "⏮"),
      h("button", { onclick: () => {
        cpRound = Math.min((cpRound === Infinity ? rounds.length : cpRound) + 1, rounds.length);
        if (cpRound >= rounds.length) cpRound = Infinity;
        emit("view");
      } }, "шаг ▸"),
      h("button", { onclick: () => {
        cpRound = Infinity;
        emit("view");
      } }, "всё")
    );
    field.append(bar);
    note.textContent = "Внутри отсека — классическая логика. По каналам переходят только формулы, пропущенные фильтром и выводимые в отсеке-источнике (Brown & Priest 2004). Золотом — просочившееся.";
  }
  function witnessView(field, note) {
    const a = S.analysis;
    clear(field);
    if (!a.belnap) return;
    const val = {}, labels = {};
    for (const k in a.belnap) val[k] = a.belnap[k].value;
    a.queries.forEach((q, i) => {
      const r = a.belnapQ[i];
      if (!r || r.na || q.formula.t === "atom" && val[q.formula.n] !== void 0) return;
      const name = "? " + show(q.formula);
      val[name] = r.value;
      labels[name] = q.text || "вопрос";
    });
    const svg = svgRoot();
    drawLattice(svg, "FDE", val, { focus: Object.keys(val).filter((k) => val[k] === 2), labels });
    field.append(svg);
    const fmt = (sets) => sets && sets.length ? sets.map((x) => x.join(" и ")).join(", или ") : "";
    const lines = a.culprits.map((c) => c.atom + " — не слушать " + (fmt(c.sets) || c.yes.join(", ") + " или " + c.no.join(", ")));
    const silent = Object.keys(a.belnap).filter((k) => a.belnap[k].value === 1);
    note.textContent = "Белнап: атомы и вопросы стоят у ответа компьютера — «да» (t), «нет» (f), «да и нет» (b), «не знаю» (n); учитываются и составные сообщения. " + (lines.length ? "Противоречие уходит, если " + lines.join("; ") + ". " : "Противоречий нет. ") + (silent.length ? "Ничего не сказано о: " + silent.join(", ") + "." : "");
  }
  function renderField() {
    const bar = document.getElementById("viewBar");
    const field = document.getElementById("field");
    const note = document.getElementById("fieldNote");
    const views = [["lattice", "Решётка"], ["sky", "Небо следствий"], ["tableau", "Дерево таблиц"]];
    if (S.d.mode === "witnesses") views.unshift(["witness", "Свидетели"]);
    if (S.d.mode === "chunks") views.unshift(["chunks", "Отсеки"]);
    if (!views.some(([v]) => v === S.view)) S.view = views[0][0];
    clear(bar);
    bar.append(h("div", { class: "seg", role: "tablist" }, views.map(([v, l]) => h("button", { "aria-pressed": S.view === v, onclick: () => {
      S.view = v;
      emit("view");
    } }, l))));
    if (S.view === "lattice") {
      const ids = S.logics.filter((x) => L(x));
      const sel = h("select", { class: "tool", "aria-label": "логика решётки" }, ids.map((x) => h("option", { value: x, selected: x === S.sel.logic }, logicName(x))));
      sel.addEventListener("change", () => {
        S.sel.logic = sel.value;
        S.modelIdx = 0;
        emit("select");
      });
      bar.append(sel);
    }
    try {
      if (S.view === "lattice") latticeView(field, note);
      else if (S.view === "sky") skyView(field, note);
      else if (S.view === "tableau") tableauView(field, note);
      else if (S.view === "chunks") chunksView(field, note);
      else if (S.view === "witness") witnessView(field, note);
    } catch (e) {
      clear(field);
      field.append(h("div", { class: "field-msg" }, "Не удалось нарисовать: " + e.message));
      console.error(e);
    }
  }
  function resetFieldCaches() {
    skyCache = { key: "", data: null };
    cpRound = Infinity;
    tabStep = Infinity;
  }

  // src/ui/docs.js
  var atlasCache = null;
  function renderAtlas(root) {
    clear(root);
    const ids = LOGIC_ORDER.concat(S.userSpecs.map((u) => u.id));
    const userLogics = userLogicsFrom(S.userSpecs);
    const ck = JSON.stringify(S.userSpecs);
    if (!atlasCache || atlasCache.key !== ck) atlasCache = { key: ck, rows: atlas(ids, userLogics) };
    const rows = atlasCache.rows;
    const pop = h("div", { class: "pop", hidden: true });
    const table2 = h(
      "table",
      { class: "atlas" },
      h("thead", null, h("tr", null, h("th", null, "Схема"), ids.map((id) => h("th", { title: (logicInfo(id) || {}).name || id }, logicName(id))))),
      h("tbody", null, rows.map((row) => h(
        "tr",
        { class: S.atlasFocus === row.rule.name ? "focus-row" : null, id: "rule-" + row.rule.id },
        h("td", { class: "r" }, h("span", null, row.rule.name), h("span", { class: "f" }, (row.prem.length ? row.prem.map((f) => show(f)).join(", ") : "") + " ⊨ " + show(row.concl))),
        ids.map((id) => {
          const r = row.cells[id];
          const cls = r.na ? "na" : r.valid ? "yes" : "no";
          return h("td", { class: "c " + cls, title: r.na || "", onclick: () => {
            pop.hidden = false;
            clear(pop);
            pop.append(h("h3", null, row.rule.name + " в " + logicName(id)));
            for (const l of explain(id, row.prem, row.concl, r, { userLogics })) pop.append(h("p", null, l));
            if (row.rule.note) pop.append(h("p", { class: "lede" }, row.rule.note));
            pop.scrollIntoView({ block: "nearest" });
          } }, r.na ? "—" : r.valid ? "✓" : "✗");
        })
      )))
    );
    root.append(
      h("h2", null, "Атлас правил"),
      h("p", { class: "lede" }, "Классические схемы вывода в каждой логике. ✓ — выполняется, ✗ — нет (щелчок покажет контрпример), — — связка в логике не определена. Своя импликация «→» у каждой логики своя; «⊃» везде материальная: ¬A ∨ B."),
      pop,
      h("div", { class: "atlas-wrap" }, table2),
      h("h2", { style: { marginTop: "22px" } }, "Логики"),
      h("div", { class: "cards" }, ids.map((id) => logicCard(id, userLogics)))
    );
    if (S.atlasFocus) {
      const row = root.querySelector("tr.focus-row");
      if (row) setTimeout(() => row.scrollIntoView({ block: "center" }), 30);
      S.atlasFocus = null;
    }
  }
  function logicCard(id, userLogics) {
    const L2 = logicInfo(id) || S.userSpecs.find((u) => u.id === id);
    const p = profile(id, userLogics);
    const mark = (v, yes, no) => v === null ? h("span", null, "—") : h("span", { class: v ? "yes" : "no" }, v ? yes : no);
    return h(
      "div",
      { class: "card" },
      h("h3", null, L2.name || id),
      L2.glyph ? h("div", { class: "prof" }, L2.glyph.map((g, i) => h("span", null, glyphEl(g, 14), " ", L2.values[i], (L2.designated || []).includes(i) ? " *" : ""))) : null,
      h("p", null, L2.note || ""),
      h("div", { class: "prof" }, mark(p.paraconsistent, "без взрыва", "взрыв"), mark(p.lem, "A ∨ ¬A", "нет A ∨ ¬A"), mark(p.mp, "MP для ⊃", "нет MP для ⊃"), mark(p.omp, "MP для →", "нет MP для →"), mark(p.ds, "дизъюнктивный силлогизм", "нет дизъюнктивного силлогизма")),
      L2.source ? h("p", { class: "src" }, L2.source) : null,
      L2.designated ? h("p", { class: "src" }, "* — обозначенные значения") : null
    );
  }
  function renderCases(root) {
    clear(root);
    root.append(
      h("h2", null, "Казусы"),
      h("p", { class: "lede" }, "Готовые досье: откуда в теории противоречие, каким способом его вводить и чему учит разбор. Открытый казус можно править — это обычное досье."),
      h("div", { class: "cards" }, CASES.map((c) => h(
        "div",
        { class: "card" },
        h("span", { class: "tag" }, c.tag),
        h("h3", null, c.title),
        h("p", null, c.lesson),
        h("div", { class: "actions" }, h("button", { class: "btn primary", onclick: () => {
          loadText(c.text);
          S.tab = "dossier";
          emit("tab");
        } }, "открыть в досье"))
      )))
    );
  }
  function helpBody() {
    const box = h("div");
    box.append(
      h("p", null, "Классическая логика взрывается: из A и ¬A следует что угодно. Антиномикон показывает, как рассуждать дальше, когда противоречие уже есть, — и сравнивает это рассуждение в одиннадцати логиках сразу."),
      h("h3", null, "Значения"),
      h("div", { class: "legend" }, ["t", "f", "b", "n", "e"].map((g) => h("span", null, glyphEl(g, 16), { t: "t — только истинно", f: "f — только ложно", b: "b — и истинно, и ложно (пресыщение)", n: "n — ни истинно, ни ложно (лакуна)", e: "e — пусто: ни один из четырёх (катушкоти)" }[g]))),
      h("p", null, "В LP и RM3 третье значение — пресыщение (b), в K3 и Ł3 — лакуна (n), хотя таблицы у LP и K3 одни и те же. Различие — только в том, какие значения обозначены, то есть годятся в посылки и выводы."),
      h("h3", null, "Три способа ввода"),
      h("p", null, "Теория — противоречие утверждает сама теория (Лжец, движение). Свидетели — разные источники говорят разное: компьютер Белнапа отвечает на вопрос «да», «нет», «да и нет» или «не знаю» и называет, кого не слушать, чтобы противоречие ушло; дискуссия Яськовского принимает то, чего держится хотя бы один. Отсеки — теория собрана из непротиворечивых частей, между которыми по каналам переходит только разрешённое (Браун и Прист)."),
      h("h3", null, "Связки"),
      h("p", null, "¬ (~) не; ∧ (&) и; ∨ (|) или; ⊃ (->) материальная импликация ¬A ∨ B; ≡ (<->) материальная эквиваленция; → (=>) своя импликация логики (в RM3, Ł3, LFI1, C1 и D2 она своя, в остальных совпадает с ⊃); ↔ (<=>) своя эквиваленция; ∘ (@) «непротиворечиво» — только в LFI1 и C1; ⊤ и ⊥ — истина и ложь. В FDE и FDEφ есть предикаты статуса катушкоти: Tr⟨A⟩ «A истинно», T⟨A⟩ «только истинно», F⟨A⟩ «только ложно», B⟨A⟩ «и то и другое», N⟨A⟩ «ни то ни другое», E⟨A⟩ «пусто» (в ASCII — T<A> и т. п., буква вплотную к скобке). Атомы — строчные латинские буквы и цифры."),
      h("h3", null, "Что на поле"),
      h("p", null, "Решётка значений — по горизонтали истинность, по вертикали информация (сколько сказано); атомы стоят у своих значений в выбранной модели или контрпримере. Небо следствий — формулы конечного языка-кандидата: горит то, что следует. Дерево таблиц — таблицы Приста для FDE, K3 и LP. Отсеки — граф отсеков и каналов."),
      h("h3", null, "Логики"),
      h("p", null, LOGIC_ORDER.map((id) => {
        const L2 = SPECS[id] || EXTRA[id];
        return (L2.short || id) + " — " + L2.name;
      }).join("; ") + ". Подробности — во вкладке «Атлас правил»."),
      h("h3", null, "Сохранение"),
      h("p", null, "Досье целиком хранится в адресе страницы: ссылка на него и есть сохранение. Текст досье можно скопировать из левой колонки. Отменить правку — Ctrl+Z."),
      h("p", { class: "lede" }, "Полная спецификация и эссе о диалетеизме — essays/antinomicon.md в репозитории Synthesises-of-concepts.")
    );
    return box;
  }

  // src/ui/matrix-editor.js
  var GL2 = ["t", "f", "b", "n", "e"];
  var draft = null;
  var report = null;
  function linear(k) {
    const r = (n) => Array.from({ length: n }, (_, i) => i);
    return {
      id: "U" + (S.userSpecs.length + 1),
      name: "Своя логика " + (S.userSpecs.length + 1),
      values: r(k).map((i) => k === 2 ? ["0", "1"][i] : String(i)),
      glyph: r(k).map((i) => i === 0 ? "f" : i === k - 1 ? "t" : k === 3 ? "b" : i % 2 ? "b" : "n"),
      designated: [k - 1],
      not: r(k).map((i) => k - 1 - i),
      and: r(k).map((a) => r(k).map((b) => Math.min(a, b))),
      or: r(k).map((a) => r(k).map((b) => Math.max(a, b))),
      oimp: null,
      cons: null,
      top: k - 1,
      bot: 0
    };
  }
  function clone(spec) {
    return JSON.parse(JSON.stringify(spec));
  }
  function resize(k) {
    const old = draft;
    const nd = linear(k);
    nd.id = old.id;
    nd.name = old.name;
    const keep = (t, fn) => t ? fn() : null;
    for (let i = 0; i < Math.min(k, old.values.length); i++) {
      nd.values[i] = old.values[i];
      nd.glyph[i] = old.glyph[i];
      if (old.not[i] < k) nd.not[i] = old.not[i];
      for (let j = 0; j < Math.min(k, old.values.length); j++) {
        if (old.and[i][j] < k) nd.and[i][j] = old.and[i][j];
        if (old.or[i][j] < k) nd.or[i][j] = old.or[i][j];
      }
    }
    nd.designated = old.designated.filter((x) => x < k);
    if (!nd.designated.length) nd.designated = [k - 1];
    nd.oimp = keep(old.oimp, () => nd.and.map((row, a) => row.map((_, b) => old.oimp[a] && old.oimp[a][b] < k ? old.oimp[a][b] : k - 1)));
    nd.cons = keep(old.cons, () => nd.values.map((_, i) => old.cons[i] !== void 0 && old.cons[i] < k ? old.cons[i] : k - 1));
    draft = nd;
  }
  function cellBtn(get, set, k) {
    return h("button", { title: "щелчок — следующее значение, Shift+щелчок — предыдущее", onclick: (e) => {
      const v = get();
      set(e.shiftKey ? (v - 1 + k) % k : (v + 1) % k);
      report = null;
      renderMatrix(document.getElementById("matrix"));
    } }, draft.values[get()]);
  }
  function unaryTable(name, arr) {
    const k = draft.values.length;
    return h(
      "table",
      null,
      h("caption", null, name),
      h("thead", null, h("tr", null, h("th", null, "A"), h("th", null, name + "A"))),
      h("tbody", null, draft.values.map((v, i) => h("tr", null, h("th", null, v), h("td", null, cellBtn(() => arr[i], (x) => {
        arr[i] = x;
      }, k)))))
    );
  }
  function binTable(name, t) {
    const k = draft.values.length;
    return h(
      "table",
      null,
      h("caption", null, "A " + name + " B"),
      h("thead", null, h("tr", null, h("th", null, "A \\ B"), draft.values.map((v) => h("th", null, v)))),
      h("tbody", null, draft.values.map((v, a) => h("tr", null, h("th", null, v), draft.values.map((_, b) => h("td", null, cellBtn(() => t[a][b], (x) => {
        t[a][b] = x;
      }, k))))))
    );
  }
  function renderMatrix(root) {
    if (!draft) draft = linear(3);
    clear(root);
    const k = draft.values.length;
    const preset = h("select", null, h("option", { value: "" }, "начать с готовой…"), Object.values(SPECS).map((sp) => h("option", { value: sp.id }, sp.name)));
    preset.addEventListener("change", () => {
      if (!preset.value) return;
      const sp = clone(SPECS[preset.value]);
      draft = { id: "U" + (S.userSpecs.length + 1), name: sp.name + " (правка)", values: sp.values, glyph: sp.glyph, designated: sp.designated, not: sp.not, and: sp.and, or: sp.or, oimp: sp.oimp || null, cons: sp.cons || null, top: sp.top, bot: sp.bot };
      report = null;
      renderMatrix(root);
    });
    const kSel = h("select", null, [2, 3, 4, 5, 6].map((n) => h("option", { value: n, selected: n === k }, n)));
    kSel.addEventListener("change", () => {
      resize(+kSel.value);
      report = null;
      renderMatrix(root);
    });
    const name = h("input", { type: "text", value: draft.name, style: { width: "260px" } });
    name.addEventListener("input", () => {
      draft.name = name.value;
    });
    const vals = h(
      "div",
      { class: "mx-vals" },
      h("b", null, "значение"),
      h("b", null, "облик"),
      h("b", null, "обозначено"),
      h("b", null, ""),
      draft.values.map((v, i) => {
        const inp = h("input", { type: "text", value: v, "aria-label": "имя значения" });
        inp.addEventListener("change", () => {
          draft.values[i] = inp.value.trim() || String(i);
          renderMatrix(root);
        });
        const gs = h("select", { "aria-label": "облик значения" }, GL2.map((g) => h("option", { value: g, selected: draft.glyph[i] === g }, g)));
        gs.addEventListener("change", () => {
          draft.glyph[i] = gs.value;
          renderMatrix(root);
        });
        const cb = h("input", { type: "checkbox", checked: draft.designated.includes(i) });
        cb.addEventListener("change", () => {
          draft.designated = cb.checked ? [...new Set(draft.designated.concat([i]))].sort() : draft.designated.filter((x) => x !== i);
          report = null;
          renderMatrix(root);
        });
        return [inp, h("span", null, gs, " ", glyphEl(draft.glyph[i], 14)), cb, h("span")];
      })
    );
    const ownCb = h("input", { type: "checkbox", checked: !!draft.oimp });
    ownCb.addEventListener("change", () => {
      draft.oimp = ownCb.checked ? draft.and.map((row, a) => row.map((_, b) => draft.or[draft.not[a]][b])) : null;
      renderMatrix(root);
    });
    const consCb = h("input", { type: "checkbox", checked: !!draft.cons });
    consCb.addEventListener("change", () => {
      draft.cons = consCb.checked ? draft.values.map(() => k - 1) : null;
      renderMatrix(root);
    });
    const errs = checkMatrix(draft);
    const check = () => {
      const e = checkMatrix(draft);
      if (e.length) {
        report = { errs: e };
        renderMatrix(root);
        return;
      }
      const m = makeMatrix(draft);
      const ul = { [draft.id]: m };
      report = { profile: profile(draft.id, ul), rows: atlas([draft.id], ul), ul };
      renderMatrix(root);
    };
    const save = () => {
      const e = checkMatrix(draft);
      if (e.length) {
        report = { errs: e };
        renderMatrix(root);
        return;
      }
      S.userSpecs = S.userSpecs.filter((u) => u.id !== draft.id).concat([clone(draft)]);
      if (!S.logics.includes(draft.id)) S.logics.push(draft.id);
      emit("all");
      report = { saved: true };
      renderMatrix(root);
    };
    root.append(
      h("h2", null, "Своя логика"),
      h("p", { class: "lede" }, "Задайте значения, какие из них обозначены, и таблицы связок. Машина скажет, взрывается ли логика, держит ли исключённое третье, modus ponens и остальные схемы атласа. Сохранённая логика становится столбцом в досье. Материальные ⊃ и ≡ выводятся из ¬ и ∨ сами."),
      h("div", { class: "mx-row" }, preset, h("span", null, "значений:"), kSel, h("span", null, "название:"), name),
      vals,
      h("div", { class: "mx-row" }, h("label", null, ownCb, " своя импликация →"), h("label", null, consCb, " связка ∘")),
      h("div", { class: "mx" }, unaryTable("¬", draft.not), binTable("∧", draft.and), binTable("∨", draft.or), draft.oimp ? binTable("→", draft.oimp) : null, draft.cons ? unaryTable("∘", draft.cons) : null),
      errs.length ? h("p", { class: "errs" }, errs.join(". ") + ".") : null,
      h("div", { class: "mx-row" }, h("button", { class: "btn", onclick: check }, "что эта логика умеет"), h("button", { class: "btn primary", onclick: save }, "добавить в столбцы досье"), h("button", { class: "btn", onclick: () => {
        draft = linear(k);
        report = null;
        renderMatrix(root);
      } }, "сбросить")),
      report ? reportBox() : null,
      S.userSpecs.length ? h(
        "div",
        null,
        h("h2", { style: { marginTop: "20px" } }, "Сохранённые"),
        S.userSpecs.map((u) => h(
          "div",
          { class: "mx-row" },
          h("b", null, u.id),
          u.name,
          h("button", { class: "btn small", onclick: () => {
            draft = clone(u);
            report = null;
            renderMatrix(root);
          } }, "править"),
          h("button", { class: "btn small", onclick: () => {
            S.userSpecs = S.userSpecs.filter((x) => x !== u);
            S.logics = S.logics.filter((x) => x !== u.id);
            emit("all");
            renderMatrix(root);
          } }, "удалить")
        ))
      ) : null
    );
  }
  function reportBox() {
    if (report.errs) return h("p", { class: "errs" }, report.errs.join(". ") + ".");
    if (report.saved) return h("p", { class: "lede" }, "Логика добавлена в столбцы досье и в атлас.");
    const p = report.profile;
    const say = (v, yes, no) => v === null ? "" : v ? yes : no;
    return h(
      "div",
      { class: "pop" },
      h("p", null, [say(p.paraconsistent, "Параконсистентна: из p, ¬p не следует q.", "Взрывается: из p, ¬p следует q."), say(p.lem, "Исключённое третье выполняется.", "Исключённого третьего нет."), say(p.mp, "Modus ponens для ⊃ выполняется.", "Modus ponens для ⊃ не выполняется."), say(p.omp, "Для своей → — выполняется.", "Для своей → — нет.")].filter(Boolean).join(" ")),
      h("table", { class: "atlas" }, h("tbody", null, report.rows.map((row) => {
        const r = row.cells[draft.id];
        return h(
          "tr",
          null,
          h("td", { class: "r" }, row.rule.name, h("span", { class: "f" }, row.prem.map((f) => show(f)).join(", ") + " ⊨ " + show(row.concl))),
          h("td", { class: "c " + (r.na ? "na" : r.valid ? "yes" : "no"), title: r.na ? r.na : explain(draft.id, row.prem, row.concl, r, { userLogics: report.ul }).join(" ") }, r.na ? "—" : r.valid ? "✓" : "✗")
        );
      })))
    );
  }

  // src/data/puzzles.js
  var PUZZLES = [
    // «Найдите контрмодель»: расставьте значения так, чтобы посылки были обозначены, а вывод — нет.
    { id: "c1", kind: "counter", logic: "LP", prem: ["p", "~p"], concl: "q", hint: "Пресыщение не обязано распространяться." },
    { id: "c2", kind: "counter", logic: "LP", prem: ["p", "p -> q"], concl: "q", hint: "Материальная импликация обозначена, если обозначено ¬p." },
    { id: "c3", kind: "counter", logic: "K3", prem: [], concl: "p | ~p", hint: "Ни истинно, ни ложно." },
    { id: "c4", kind: "counter", logic: "FDE", prem: ["p & ~p"], concl: "q | ~q", hint: "В FDE есть и пресыщение, и лакуна." },
    { id: "c5", kind: "counter", logic: "LP", prem: ["p | q", "~p"], concl: "q", hint: "Дизъюнктивный силлогизм." },
    { id: "c6", kind: "counter", logic: "FDEe", prem: ["p"], concl: "p | q", hint: "Пустота заразна." },
    { id: "c7", kind: "counter", logic: "RM3", prem: ["q"], concl: "p => q", hint: "Своя импликация RM3 ложна, когда антецедент «выше» консеквента." },
    { id: "c8", kind: "counter", logic: "LP", prem: ["p -> q", "q -> r"], concl: "p -> r", hint: "Транзитивность материальной импликации ломается на среднем звене." },
    // «Какая это логика?»: по профилю правил узнать логику
    { id: "w1", kind: "which", options: ["CL", "K3", "LP", "FDE"], answer: "K3", rules: ["explosion", "lem", "mp", "ds"] },
    { id: "w2", kind: "which", options: ["LP", "RM3", "FDE", "LFI1"], answer: "FDE", rules: ["explosion", "lem", "vq", "dm1"] },
    { id: "w3", kind: "which", options: ["LP", "RM3", "L3", "K3"], answer: "RM3", rules: ["explosion", "omp", "mp", "lem"] },
    { id: "w4", kind: "which", options: ["FDE", "FDEe", "LP", "D2"], answer: "FDEe", rules: ["add", "simp", "explosion", "lem"] },
    { id: "w5", kind: "which", options: ["LP", "D2", "C1", "LPm"], answer: "D2", rules: ["adj", "explosion", "explosion1", "mp"] },
    { id: "w6", kind: "which", options: ["LP", "LFI1", "K3", "CL"], answer: "LFI1", rules: ["explosion", "cexp", "omp", "lem"] },
    // «Обезвредьте взрыв»: скройте как можно меньше утверждений, чтобы q перестало следовать в классике
    { id: "d1", kind: "defuse", logic: "CL", prem: ["p", "~p", "p -> r", "s"], concl: "q", note: "Одного утверждения хватит." },
    { id: "d2", kind: "defuse", logic: "CL", prem: ["a", "a -> b", "~b", "c", "c -> ~a"], concl: "q", note: "Противоречие собирается двумя путями." },
    { id: "d3", kind: "defuse", logic: "CL", prem: ["h1", "h1 -> h2", "h2 -> h3", "~h3"], concl: "q", note: "Сорит: где резать цепочку?" },
    // «Докажите»: добавьте одну посылку, чтобы вывод стал следовать (и без старых посылок — не следовал)
    { id: "p1", kind: "prove", logic: "RM3", prem: ["p"], concl: "q", note: "Материальная импликация не поможет: modus ponens для неё в RM3 не работает.", ref: "p => q" },
    { id: "p2", kind: "prove", logic: "C1", prem: ["p", "~p | q"], concl: "q", note: "Дизъюнктивный силлогизм в C1 не работает, пока p может быть противоречиво.", ref: "@p" },
    { id: "p3", kind: "prove", logic: "LFI1", prem: ["p", "~p | q"], concl: "q", note: "В LFI1 есть средство сказать, что p непротиворечиво.", ref: "@p" },
    { id: "p4", kind: "prove", logic: "LFI1", prem: ["p", "~p"], concl: "q", note: "Верните взрыв: противоречие о p должно снова давать всё.", ref: "@p" }
  ];

  // src/ui/puzzles.js
  var KIND = { counter: "Найдите контрмодель", which: "Какая это логика?", defuse: "Обезвредьте взрыв", prove: "Докажите" };
  var idx = 0;
  var solved = /* @__PURE__ */ new Set();
  var local = {};
  function renderPuzzles(root) {
    clear(root);
    const z = PUZZLES[idx];
    root.append(
      h("h2", null, "Загадки"),
      h("p", { class: "lede" }, "Ответ проверяется вычислением, а не сравнением с заготовкой: верно любое решение, которое делает то, что просят."),
      h(
        "div",
        { class: "pz-nav" },
        h("button", { class: "btn", onclick: () => {
          idx = (idx - 1 + PUZZLES.length) % PUZZLES.length;
          renderPuzzles(root);
        } }, "◀"),
        h("span", { class: "score" }, idx + 1 + " из " + PUZZLES.length + " · решено " + solved.size),
        h("button", { class: "btn", onclick: () => {
          idx = (idx + 1) % PUZZLES.length;
          renderPuzzles(root);
        } }, "▶"),
        Object.entries(KIND).map(([k, l]) => h("button", { class: "btn small", onclick: () => {
          idx = PUZZLES.findIndex((p) => p.kind === k);
          renderPuzzles(root);
        } }, l))
      ),
      h("div", { class: "pz" }, h("h3", null, KIND[z.kind] + (solved.has(z.id) ? " ✓" : "")), body(z, root))
    );
  }
  function body(z, root) {
    const st = local[z.id] = local[z.id] || {};
    const res = h("div", { class: "res" });
    const ok = (msg) => {
      res.className = "res ok";
      res.textContent = msg;
      solved.add(z.id);
    };
    const bad = (msg) => {
      res.className = "res bad";
      res.textContent = msg;
    };
    if (z.kind === "counter") {
      const m = MATRIX[z.logic];
      const prem = z.prem.map(parseFormula), concl = parseFormula(z.concl);
      const atoms = atomsOfAll(prem.concat([concl]));
      st.val = st.val || Object.fromEntries(atoms.map((a) => [a, m.k - 1]));
      const box = h("div", { class: "vals" }, atoms.map((a) => h("button", { onclick: () => {
        st.val[a] = (st.val[a] + 1) % m.k;
        renderPuzzles(root);
      } }, h("b", { class: "f" }, a), glyphEl(m.glyph[st.val[a]], 14), m.values[st.val[a]])));
      const check = () => {
        const pd = prem.map((f) => m.isD[evalM(m, f, st.val)]);
        const cd = m.isD[evalM(m, concl, st.val)];
        if (pd.every(Boolean) && !cd) ok("Верно: посылки обозначены, а вывод — нет. Значит, в " + z.logic + " это не следует.");
        else if (!pd.every(Boolean)) bad("Не все посылки обозначены: " + prem.filter((_, i) => !pd[i]).map((f) => show(f)).join(", ") + ".");
        else bad("Вывод тоже обозначен. Попробуйте другие значения.");
      };
      return h(
        "div",
        null,
        h("p", null, "Логика ", h("b", null, logicInfo(z.logic).name), ". Расставьте значения атомов так, чтобы посылки были обозначены, а вывод — нет."),
        h("p", { class: "f" }, (prem.length ? prem.map((f) => show(f)).join(", ") : "∅") + "  ⊭  " + show(concl)),
        h("p", { class: "lede" }, "Обозначены: " + m.designated.map((i) => m.values[i]).join(", ") + ". Щелчок по атому меняет значение."),
        box,
        h("button", { class: "btn primary", onclick: check }, "проверить"),
        h("button", { class: "btn", onclick: () => {
          res.className = "res";
          res.textContent = "Подсказка: " + z.hint;
        } }, "подсказка"),
        res
      );
    }
    if (z.kind === "which") {
      const rows = z.rules.map((rid) => RULES.find((r) => r.id === rid));
      const truth = rows.map((r) => entails(z.answer, r.prem.map(parseFormula), parseFormula(r.concl)).valid);
      return h(
        "div",
        null,
        h("p", null, "Вот как неизвестная логика ведёт себя на четырёх схемах. Что это за логика?"),
        h("table", { class: "atlas" }, h("tbody", null, rows.map((r, i) => h("tr", null, h("td", { class: "r" }, r.name, h("span", { class: "f" }, (r.prem.length ? r.prem.join(", ") : "") + " ⊨ " + r.concl)), h("td", { class: "c " + (truth[i] ? "yes" : "no") }, truth[i] ? "✓" : "✗"))))),
        h("div", { class: "pz-nav" }, z.options.map((o) => h("button", { class: "btn", onclick: () => {
          const prof = rows.map((r) => entails(o, r.prem.map(parseFormula), parseFormula(r.concl)).valid);
          if (prof.every((v, i) => v === truth[i])) ok("Да, это " + logicInfo(o).name + ".");
          else bad(logicName(o) + " ведёт себя иначе: " + rows.map((r, i) => r.name + " " + (prof[i] ? "✓" : "✗")).join(", ") + ".");
        } }, logicName(o)))),
        res
      );
    }
    if (z.kind === "defuse") {
      const prem = z.prem.map(parseFormula), concl = parseFormula(z.concl);
      st.off = st.off || /* @__PURE__ */ new Set();
      const min = minimalCut(z.logic, prem, concl);
      const list = h("div", { class: "stl" }, prem.map((f, i) => {
        const cb = h("input", { type: "checkbox", checked: !st.off.has(i) });
        cb.addEventListener("change", () => {
          if (cb.checked) st.off.delete(i);
          else st.off.add(i);
        });
        return h("label", null, cb, show(f));
      }));
      const check = () => {
        const kept = prem.filter((_, i) => !st.off.has(i));
        const r = entails(z.logic, kept, concl);
        if (r.valid) bad("«" + show(concl) + "» всё ещё следует: противоречие осталось.");
        else if (st.off.size > min) bad("Взрыв обезврежен, но убрано " + st.off.size + ". Можно обойтись " + min + ".");
        else ok("Обезврежено минимальным вмешательством: убрано " + st.off.size + ".");
      };
      return h(
        "div",
        null,
        h("p", null, "В классике из этих утверждений следует «" + show(concl) + "» — как и всё остальное. Снимите как можно меньше утверждений, чтобы это прекратилось. " + (z.note || "")),
        list,
        h("button", { class: "btn primary", onclick: check }, "проверить"),
        res
      );
    }
    if (z.kind === "prove") {
      const prem = z.prem.map(parseFormula), concl = parseFormula(z.concl);
      const inp = h("input", { class: "fx", placeholder: "ещё одна посылка", value: st.ans || "", style: { maxWidth: "320px" } });
      inp.addEventListener("input", () => {
        st.ans = inp.value;
      });
      const check = () => {
        let f;
        try {
          f = parseFormula(inp.value);
        } catch (e) {
          bad(e.message);
          return;
        }
        const r = entails(z.logic, prem.concat([f]), concl);
        if (r.na) {
          bad(r.na);
          return;
        }
        if (!r.valid) {
          bad("Не следует и с ней. " + (r.counter ? "Контрпример: " + Object.entries(r.counter).filter(([k]) => !k.startsWith("__")).map(([a, v]) => a + " = " + (logicInfo(z.logic).glyph || [])[v]).join(", ") + "." : ""));
          return;
        }
        if (entails(z.logic, [f], concl).valid) {
          bad("Эта посылка одна уже даёт вывод — старые посылки не понадобились. Нужна такая, что работает вместе с ними.");
          return;
        }
        ok("Да: с «" + show(f) + "» вывод следует в " + z.logic + ", а сама по себе она его не даёт.");
      };
      return h(
        "div",
        null,
        h("p", null, "Логика ", h("b", null, logicInfo(z.logic).name), ". Добавьте одну посылку, чтобы «" + show(concl) + "» стало следовать. " + (z.note || "")),
        h("p", { class: "f" }, prem.map((f) => show(f)).join(", ") + ", ?  ⊨  " + show(concl)),
        inp,
        " ",
        h("button", { class: "btn primary", onclick: check }, "проверить"),
        res
      );
    }
    return h("p", null, "?");
  }
  function minimalCut(logic, prem, concl) {
    const n = prem.length;
    for (let size = 0; size <= n; size++) {
      const rec = (start, chosen) => {
        if (chosen.length === size) return !entails(logic, prem.filter((_, i) => !chosen.includes(i)), concl).valid;
        for (let i = start; i < n; i++) if (rec(i + 1, chosen.concat([i]))) return true;
        return false;
      };
      if (rec(0, [])) return size;
    }
    return n;
  }

  // src/ui/export.js
  var fname = (ext) => (S.d.title || "dossier").replace(/[^0-9A-Za-zА-Яа-яЁё _.-]+/g, "").trim().replace(/\s+/g, "_") + ext;
  function reportMd() {
    const a = S.analysis;
    const out = ["# " + (S.d.title || "Досье"), ""];
    if (S.d.intro) out.push(S.d.intro.split("\n").map((l) => "> " + l).join("\n"), "");
    out.push("Режим: " + { theory: "теория", witnesses: "свидетели", chunks: "отсеки" }[S.d.mode] + ".", "");
    const atoms = dossierAtoms(S.d).filter((x) => x.text);
    if (atoms.length) {
      out.push("## Атомы", "");
      for (const x of atoms) out.push("- `" + x.n + "` — " + x.text);
      out.push("");
    }
    out.push("## Утверждения", "");
    for (const s2 of S.d.statements) if (s2.formula) out.push("- " + (s2.role === "hidden" ? "~~" : "") + "`" + show(s2.formula) + "`" + (s2.role === "hidden" ? "~~" : "") + (s2.witness ? " — говорит " + s2.witness : "") + (s2.chunk ? " — в отсеке " + s2.chunk : "") + (s2.text ? " — " + s2.text : ""));
    out.push("");
    if (a && a.queries) {
      const cols = S.logics.slice();
      if (a.mode === "chunks") cols.unshift("CP");
      out.push("## Вердикты", "");
      out.push("| вопрос | " + cols.map((c) => c === "CP" ? "отсеки" : logicName(c)).join(" | ") + (a.mode === "witnesses" ? " | дискуссия | Белнап" : "") + " |");
      out.push("|" + "---|".repeat(cols.length + 1 + (a.mode === "witnesses" ? 2 : 0)));
      a.queries.forEach((q, i) => {
        const cells = cols.map((c) => {
          const r = q.verdicts[c];
          return !r || r.na ? "—" : r.valid ? "✓" : "✗";
        });
        if (a.mode === "witnesses") {
          const d = a.discussion[i];
          cells.push(d.na ? "—" : d.accepted ? "✓" : "✗");
          const b = a.belnapQ[i];
          cells.push(b.na ? "—" : { 3: "да", 0: "нет", 2: "да и нет", 1: "не знаю" }[b.value]);
        }
        out.push("| `" + show(q.formula) + "` | " + cells.join(" | ") + " |");
      });
      out.push("");
      for (const q of a.queries) {
        out.push("### `" + show(q.formula) + "`" + (q.text ? " — " + q.text : ""), "");
        for (const c of S.logics) for (const l of q.explain[c] || []) out.push("- " + l);
        out.push("");
      }
    }
    out.push("---", "", "Досье Антиномикона:", "", "```", currentText().trim(), "```", "");
    return out.join("\n");
  }
  function exportReport() {
    download(fname(".md"), reportMd(), "text/markdown;charset=utf-8");
  }
  function exportText() {
    download(fname(".txt"), currentText());
  }
  function exportSvg() {
    const svg = document.querySelector("#field > svg");
    if (!svg) {
      toast("На этом виде поля нет рисунка — откройте решётку, небо или отсеки");
      return;
    }
    const clone2 = svg.cloneNode(true);
    const cs = getComputedStyle(document.body);
    const vars = ["--bg", "--ink", "--dim", "--line", "--accent", "--t", "--fcol", "--fdark", "--panel", "--card", "--warn", "--ok", "--star-off", "--accent-bg"];
    let xml = new XMLSerializer().serializeToString(clone2);
    for (const v of vars.concat(["--bhalf"])) xml = xml.split("var(" + v + ")").join(cs.getPropertyValue(v).trim());
    const hatch = '<defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="3" height="3" patternTransform="rotate(45)"><rect width="3" height="3" fill="#fffdf6"/><line x1="0" y1="0" x2="0" y2="3" stroke="#1a1410" stroke-width="1.3"/></pattern></defs>';
    const style = "<style>text{font-family:Georgia,serif;fill:" + cs.getPropertyValue("--ink").trim() + "}.lat-node{fill:" + cs.getPropertyValue("--panel").trim() + ";stroke:" + cs.getPropertyValue("--line").trim() + "}.lat-edge{stroke:" + cs.getPropertyValue("--line").trim() + ";stroke-width:1.4}.star.on{fill:" + cs.getPropertyValue("--accent").trim() + "}.star.off{fill:" + cs.getPropertyValue("--star-off").trim() + "}.atom-chip rect{fill:" + cs.getPropertyValue("--card").trim() + ";stroke:" + cs.getPropertyValue("--line").trim() + "}.box{fill:" + cs.getPropertyValue("--card").trim() + ";stroke:" + cs.getPropertyValue("--line").trim() + "}.ch{stroke:" + cs.getPropertyValue("--dim").trim() + ";fill:none}.tableau text,.tn-f{font-family:monospace;font-size:13px}.tn-rule{font-size:11px;font-style:italic}.tn-x{fill:#c0533a}.tn-o{fill:#4f9a5f}.hide{visibility:hidden}.tn-edge{stroke:" + cs.getPropertyValue("--line").trim() + "}</style>";
    xml = xml.replace(/^<svg([^>]*)>/, (m, attrs) => "<svg" + (attrs.includes("xmlns=") ? attrs : attrs + ' xmlns="http://www.w3.org/2000/svg"') + '><rect width="100%" height="100%" fill="' + cs.getPropertyValue("--bg").trim() + '"/>' + hatch + style);
    download(fname(".svg"), xml, "image/svg+xml");
  }

  // src/ui/main.js
  var $ = (id) => document.getElementById(id);
  function compute() {
    try {
      S.analysis = analyze(S.d, { logics: S.logics, userSpecs: S.userSpecs });
    } catch (e) {
      console.error(e);
      S.analysis = { mode: S.d.mode, queries: [], trivial: {}, error: e.message };
    }
  }
  function withFocus(fn) {
    const el = document.activeElement;
    const k = el && el.dataset ? el.dataset.key : null;
    const a = el && "selectionStart" in el ? el.selectionStart : null, b = el && "selectionEnd" in el ? el.selectionEnd : null;
    fn();
    if (k) {
      const n = document.querySelector('[data-key="' + k + '"]');
      if (n && n !== document.activeElement) {
        S.restoring = true;
        n.focus();
        S.restoring = false;
        if (a !== null) try {
          n.setSelectionRange(a, b);
        } catch (e) {
        }
      }
    }
  }
  function exportBar() {
    const bar = $("viewBar");
    bar.append(h(
      "span",
      { style: { marginLeft: "auto", display: "flex", gap: "6px" } },
      h("button", { class: "tool", title: "Рисунок поля в SVG", onclick: exportSvg }, "⤓ SVG"),
      h("button", { class: "tool", title: "Отчёт: досье, вердикты, объяснения", onclick: exportReport }, "⤓ отчёт .md"),
      h("button", { class: "tool", title: "Текст досье", onclick: exportText }, "⤓ досье")
    ));
  }
  var timer = 0;
  function schedule(fn, ms = 140) {
    clearTimeout(timer);
    timer = setTimeout(fn, ms);
  }
  function renderDossier(kind) {
    if (kind === "all" || kind === "tab") {
      compute();
      withFocus(() => {
        renderLeft($("left"));
        renderRight($("right"));
      });
      resetFieldCaches();
      renderField();
      exportBar();
    } else if (kind === "compute") {
      compute();
      withFocus(() => renderRight($("right")));
      resetFieldCaches();
      renderField();
      exportBar();
    } else if (kind === "select") {
      withFocus(() => renderRight($("right")));
      renderField();
      exportBar();
    } else if (kind === "view") {
      renderField();
      exportBar();
    }
  }
  function showTab() {
    for (const b of document.querySelectorAll(".tabs button")) b.setAttribute("aria-selected", b.dataset.mode === S.tab ? "true" : "false");
    for (const m of document.querySelectorAll("main.mode")) m.hidden = m.id !== S.tab;
    if (S.tab === "atlas") renderAtlas($("atlas"));
    if (S.tab === "matrix") renderMatrix($("matrix"));
    if (S.tab === "cases") renderCases($("cases"));
    if (S.tab === "puzzles") renderPuzzles($("puzzles"));
  }
  onChange((kind) => {
    if (kind === "save" || kind === "save-soft") {
      schedule(saveHash, 300);
      if (kind === "save-soft") schedule(() => {
        compute();
        withFocus(() => renderRight($("right")));
        renderField();
        exportBar();
        saveHash();
      }, 400);
      return;
    }
    if (kind === "compute") {
      schedule(() => {
        renderDossier("compute");
        saveHash();
      });
      return;
    }
    if (kind === "tab") {
      showTab();
      if (S.tab === "dossier") renderDossier("all");
      saveHash();
      return;
    }
    if (S.tab !== "dossier" && kind === "all") {
      compute();
    }
    renderDossier(kind);
    if (kind === "all") saveHash();
  });
  function init() {
    window.antinomiconWorker = workerState;
    const stored = (() => {
      try {
        return localStorage.getItem("antinomicon-theme");
      } catch (e) {
        return null;
      }
    })();
    if (stored === "engraving") {
      document.body.className = "theme-engraving";
      S.theme = "engraving";
    }
    if (!loadHash()) loadText(CASES[0].text, { keepHistory: true });
    for (const b of document.querySelectorAll(".tabs button")) b.addEventListener("click", () => {
      S.tab = b.dataset.mode;
      emit("tab");
    });
    $("themeBtn").addEventListener("click", () => {
      S.theme = S.theme === "night" ? "engraving" : "night";
      document.body.className = "theme-" + S.theme;
      $("themeBtn").textContent = S.theme === "night" ? "☾" : "☀";
      try {
        localStorage.setItem("antinomicon-theme", S.theme);
      } catch (e) {
      }
    });
    $("themeBtn").textContent = S.theme === "night" ? "☾" : "☀";
    $("linkBtn").addEventListener("click", () => {
      copyText(shareLink()).then(() => toast("Ссылка на досье скопирована"));
    });
    $("helpBtn").addEventListener("click", () => {
      const b = $("helpBody");
      b.replaceChildren(helpBody());
      $("help").hidden = false;
    });
    $("help").addEventListener("click", (e) => {
      if (e.target === $("help") || e.target.hasAttribute("data-close")) $("help").hidden = true;
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") $("help").hidden = true;
      const t = e.target;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA");
      if ((e.ctrlKey || e.metaKey) && !typing && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey ? redo() : undo()) emit("all");
      }
      if ((e.ctrlKey || e.metaKey) && !typing && e.key.toLowerCase() === "y") {
        e.preventDefault();
        if (redo()) emit("all");
      }
    });
    window.addEventListener("hashchange", () => {
      if (loadHash()) emit("all");
    });
    showTab();
    renderDossier("all");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

(() => {
  // src/data/grammar.js
  var MELODIES = {
    red: { name: "красный", melody: "vita", meaning: "жизнь, агенс, 1-е лицо", hatch: "vertical" },
    orn: { name: "оранжевый", melody: "limen", meaning: "порог, заря, переход", hatch: "vertical-dots" },
    yel: { name: "жёлтый", melody: "lumen", meaning: "ум, свет-манифестация", hatch: "dots" },
    grn: { name: "зелёный", melody: "fio", meaning: "становление, будущее", hatch: "diag-dexter" },
    blu: { name: "синий", melody: "lex", meaning: "закон, даль, 3-е лицо", hatch: "horizontal" },
    vio: { name: "фиолетовый", melody: "modus", meaning: "медиация, воздержность", hatch: "diag-sinister" },
    wht: { name: "бесцветный", melody: "esse", meaning: "связка, бытие, истина", hatch: "none" },
    blk: { name: "чёрный", melody: "non", meaning: "отрицание, ночь, апофатика", hatch: "grid" },
    pnk: { name: "розовый", melody: "incip", meaning: "нежность, зачаток", hatch: "vertical-dashed" },
    brn: { name: "коричневый", melody: "humus", meaning: "хтоника, память, прошлое", hatch: "diag-cross" },
    smk: { name: "дымчатый", melody: "umbra", meaning: "затенённое, полусон", hatch: "horizontal-dots" },
    irid: { name: "иризирующий", melody: "labi", meaning: "многозначность, ирреалис", hatch: "wavy" }
  };
  var CUTS = {
    cab: { name: "кабошон", pos: "имя", aspect: "стативный", gloss: "СТАТ", describe: "кабошоном" },
    bri: { name: "бриллиантовая", pos: "предикат", aspect: "событийный", gloss: "СОБ", describe: "бриллиантовой огранки" },
    stp: { name: "ступенчатая", pos: "пропозиция", aspect: "аорист", gloss: "ПРОП", describe: "ступенчатой огранки" },
    ros: { name: "«роза»", pos: "цитата", aspect: "ретроспективный", gloss: "ЦИТ", describe: "огранки «роза»" },
    raw: { name: "необработанный", pos: "инфинитив / звательное", aspect: "—", gloss: "ВОК", describe: "необработанный" },
    int: { name: "интальо", pos: "металанг −", aspect: "—", gloss: "МЕТА−", describe: "с врезанным знаком" },
    cam: { name: "камея", pos: "металанг +", aspect: "—", gloss: "МЕТА+", describe: "с выпуклым знаком" },
    bea: { name: "бусина", pos: "клитика", aspect: "—", gloss: "КЛИТ", describe: "бусиной" },
    fac: { name: "фасет", pos: "предикат (немарк.)", aspect: "—", gloss: "ПРЕД", describe: "фасетом" }
  };
  var SETTINGS = {
    bez: { name: "глухая", meaning: "определённость, тема, номинатив", gloss: "ОПРЕД", describe: "в глухой оправе", case: "nom" },
    pra: { name: "крапановая", meaning: "неопределённость, рема, фокус", gloss: "ФОК", describe: "в крапанах", case: "nom" },
    pav: { name: "паве", meaning: "фон, данное, множественность", gloss: "ФОН", describe: "утопленный паве", case: "nom" },
    chn: { name: "канальная", meaning: "связанный составляющий, именная группа", gloss: "ГР", describe: "в канале", case: "acc" },
    ten: { name: "напряжённая", meaning: "спорное, парадокс", gloss: "ПАРАД", describe: "в напряжённой оправе", case: "nom" },
    flu: { name: "заглублённая", meaning: "пресуппозиция, пациенс", gloss: "АКК", describe: "заглублённый вровень", case: "acc" },
    wir: { name: "проволочная обмотка", meaning: "квалификация, атрибут, генитив", gloss: "ГЕН", describe: "в проволочной обмотке", case: "gen" }
  };
  var JOINS = {
    "=": { name: "жёсткая пайка", meaning: "«и», необходимость", gloss: "НЕОБХ", word: "и необходимо", describe: "спаянный с" },
    "~": { name: "гибкая цепь", meaning: "«или», контингентность", gloss: "СОЧ", word: "или", describe: "на цепочке с" },
    "-": { name: "проволочная привязка", meaning: "подчинение, «который»", gloss: "ПОДЧ", word: "которое", describe: "привязанный проволокой к" },
    "⋈": { name: "шарнир", meaning: "уступка, «хотя»", gloss: "УСТ", word: "хотя", describe: "на шарнире с" },
    "=med": { name: "пайка через медиум", meaning: "«посредством»", gloss: "ИНС", word: "посредством", describe: "спаянный через бусину с" }
  };
  var METALS = {
    Au: { name: "золото", mood: "индикатив", voice: "актив", gloss: "ИНД", tone: "gold", describe: "в золоте", color: "#d9a93a", hi: "#ffe38a", deep: "#8a6414" },
    Ag: { name: "серебро", mood: "сослагательное", voice: "медий", gloss: "СОСЛ", tone: "white", describe: "в серебре", color: "#c8ccd2", hi: "#ffffff", deep: "#7a8088" },
    Pt: { name: "платина", mood: "аналитический нейтралитет", voice: "безличный", gloss: "НЕЙТР", tone: "white", describe: "в платине", color: "#b8bcc0", hi: "#f2f4f6", deep: "#70747a" },
    Cu: { name: "красное золото", mood: "эмфатический индикатив", voice: "актив", gloss: "ЭМФ", tone: "gold", describe: "в красном золоте", color: "#c98a5a", hi: "#f2c09a", deep: "#7a4a28" },
    Ni: { name: "чернь", mood: "ирреалис-отрицательный", voice: "страдательный траур", gloss: "НЕГ", tone: "black", describe: "в черни", color: "#3a3a40", hi: "#8a8a94", deep: "#141418" },
    El: { name: "электрум", mood: "двусмысленный", voice: "смешанный", gloss: "ДВУСМ", tone: "gold", describe: "в электруме", color: "#d6c27a", hi: "#f6eab8", deep: "#8a7a3a" }
  };
  var GROUNDS = {
    gold: { name: "золотой фон", world: "sub specie aeternitatis", gloss: "ГНОМ", tone: "gold", time: "none", describe: "На золотом поле" },
    black: { name: "чёрная подложка", world: "апофатика, тайное, контрфактическое", gloss: "ИРР", tone: "black", describe: "На чёрном поле" },
    nacre: { name: "перламутр", world: "наивный феноменальный индикатив", gloss: "ФЕН", tone: "white", describe: "На перламутровом поле" },
    crystal: { name: "хрустальная пластина", world: "саморефлексия, металанг, ирония", gloss: "РЕФЛ", tone: "clear", describe: "На хрустальной пластине" },
    none: { name: "без подложки", world: "модус возможного, сомнение, сон", gloss: "ПОТ", tone: "none", describe: "Без подложки, в воздухе" },
    wood: { name: "дерево", world: "смертное, тварное", gloss: "ТВАР", tone: "brown", describe: "На деревянном поле" },
    bone: { name: "кость", world: "смертное, тварное", gloss: "ТВАР", tone: "white", describe: "На костяном поле" },
    mirror: { name: "зеркало", world: "обращение к адресату, второе лицо", gloss: "2", tone: "mirror", describe: "На зеркале" },
    enamel: { name: "эмаль", world: "по цвету эмали (§7.2)", gloss: "ЭМ", tone: "color", describe: "На эмалевом поле" }
  };
  var ENAMELS = {
    red: { fem: "красная", gen: "красной", world: "страстное, жертвенное: сказано кровью", gloss: "СТРАСТ", prefix: "Всем сердцем: ", fill: "#9a2230" },
    orn: { fem: "оранжевая", gen: "оранжевой", world: "рассветное, пороговое: накануне", gloss: "КАНУН", prefix: "Накануне: ", fill: "#c8641e" },
    yel: { fem: "жёлтая", gen: "жёлтой", world: "просвещённое: явленное уму", gloss: "ЯВЛ", prefix: "Ясно: ", fill: "#d8a422", tone: "gold" },
    grn: { fem: "зелёная", gen: "зелёной", world: "чаемое: надежда, обетование", gloss: "ЧАЯН", prefix: "Чаемо: ", fill: "#1f7a50" },
    blu: { fem: "синяя", gen: "синей", world: "должное: норма, «как должно быть» (деонтический мир)", gloss: "ДОЛЖ", prefix: "Как должно: ", fill: "#1b2b64" },
    vio: { fem: "фиолетовая", gen: "фиолетовой", world: "обрядовое: литургическое, воздержное", gloss: "ОБРЯД", prefix: "По обряду: ", fill: "#4e2470" },
    wht: { fem: "белая", gen: "белой", world: "чистое: невинное, нетронутое", gloss: "ЧИСТ", prefix: "Чисто: ", fill: "#ece8e0", tone: "white" },
    blk: { fem: "чёрная", gen: "чёрной", world: "траурное: скорбь", gloss: "СКОРБ", prefix: "Скорбно: ", fill: "#141418", tone: "black" },
    pnk: { fem: "розовая", gen: "розовой", world: "нежное: интимное, детское", gloss: "НЕЖ", prefix: "Нежно: ", fill: "#e3a0b2" },
    brn: { fem: "коричневая", gen: "коричневой", world: "родовое: земля, память рода", gloss: "РОД", prefix: "По роду: ", fill: "#6b4528" },
    smk: { fem: "дымчатая", gen: "дымчатой", world: "сумеречное: полусон", gloss: "СУМ", prefix: "В сумерках: ", fill: "#6a6460" },
    irid: { fem: "переливчатая", gen: "переливчатой", world: "многозначное: переливается смыслами", gloss: "ПЕРЕЛ", prefix: "Двояко: ", fill: "#5a7aa8" }
  };
  function groundOf(f3) {
    const g = GROUNDS[f3.ground];
    if (f3.ground !== "enamel") return g;
    const e = ENAMELS[f3.groundColor] || ENAMELS.blu;
    return Object.assign({}, g, { name: e.fem + " эмаль", world: e.world, gloss: e.gloss, tone: e.tone || "color", describe: `На поле ${e.gen} эмали`, prefix: e.prefix });
  }
  var GROUND_SYNONYMS = { jet: "black", "—": "none", "-": "none", "crystal-plate": "crystal" };
  function dissolves(metal, ground, groundColor) {
    const m = METALS[metal], g = ground === "enamel" ? groundOf({ ground, groundColor }) : GROUNDS[ground];
    if (!m || !g) return false;
    if (m.tone === "white" && g.tone === "white") return true;
    if (ground === "enamel" && m.tone === "gold" && g.tone === "gold") return true;
    if (m.tone === "black" && g.tone === "black") return true;
    return false;
  }
  var GEOMETRIES = {
    line: { name: "линия", op: "·", construction: "предложение, последовательность" },
    stack: { name: "вертикаль", op: "⇑", construction: "иерархия от имманентного к трансцендентному" },
    spiral: { name: "спираль", op: "↝", construction: "генезис, разворачивание" },
    rosette: { name: "розетка", op: "⊙", construction: "определение" },
    axial: { name: "ось", op: "∣", construction: "оппозиция и синтез" },
    ring: { name: "замкнутое кольцо", op: "◯", construction: "максима, цикл" },
    ringOpen: { name: "открытое кольцо", op: "◡", construction: "незавершённое; вопрос" },
    pave: { name: "паве", op: "▦", construction: "множественное" },
    inlay: { name: "гнездо", op: "⊚", construction: "вмещение: вставка внутри носителя" }
  };
  var ITEMS = {
    pendant: { name: "подвеска", illoc: "утверждение, носимое при себе" },
    ring: { name: "кольцо", illoc: "перформатив: обет, «да», связывание" },
    signet: { name: "перстень-печатка", illoc: "юридический акт, удостоверение" },
    crown: { name: "корона / диадема", illoc: "декрет, суверенное установление" },
    reliquary: { name: "реликварий", illoc: "цитата сакрального" },
    brooch: { name: "брошь", illoc: "элегия, поминовение" },
    necklace: { name: "ожерелье", illoc: "развёрнутое высказывание, период" },
    fibula: { name: "фибула", illoc: "скрепление, договор, «итак»" },
    earrings: { name: "серьги", illoc: "диалог, антифон, двойственное" }
  };
  var WEAR = {
    chest: { name: "на груди", meaning: "исповедальное, 1-е лицо" },
    brow: { name: "на лбу", meaning: "ноэтическое, надличное" },
    finger: { name: "на пальце", meaning: "актовое" },
    wrist: { name: "на запястье", meaning: "деятельное, инструментальное" },
    nape: { name: "на шее сзади", meaning: "служебное, пунктуационное" }
  };
  var CASES = {
    velvet: { name: "бархатный футляр", meaning: "сокровенное: для одного, хранимое", describe: "в бархатном футляре" },
    casket: { name: "ларец", meaning: "завещаемое: для потомков, наследуемое", describe: "в ларце" },
    vitrine: { name: "витрина", meaning: "выставленное: для всех, показываемое", describe: "под стеклом витрины" }
  };
  var MARSHAL = {
    impale: { name: "рассечение", sign: "‖", meaning: "союз, договор: два высказывания равного права" },
    quarter: { name: "четверочастие", sign: "⊞", meaning: "родословная формул: первая четверть наследует остальные" },
    pretence: { name: "щиток претензии", sign: "⊡", meaning: "высказывание внутри высказывания: притязание" }
  };
  var DIALECTS = {
    north: { name: "Северная", note: "элегическое и апофатическое" },
    east: { name: "Восточная", note: "космологическое, орнаментально-письменное" },
    south: { name: "Южная", note: "аподиктическое, торжественное" },
    mainland: { name: "Материковая (кварцевая)", note: "обыденный регистр, паратаксис" }
  };
  var LUSTER_REGISTER = {
    adamantine: "высокий, аподиктический",
    vitreous: "нейтральный",
    silky: "лирический",
    waxy: "смиренный, обыденный",
    pearly: "интимный, элегический",
    metallic: "резкий, императивный",
    resinous: "смиренный, обыденный"
  };
  var GLOSS_ABBR = {
    ВНУТР: "вставка в гнезде камня-носителя (⊚, §5.8)",
    СТАТ: "стативный вид",
    СОБ: "событийный (перфектив)",
    ПРОП: "пропозициональный аорист",
    ЦИТ: "цитатный",
    ОПРЕД: "определённость",
    НЕОПР: "неопределённость",
    ФОК: "фокус/рема",
    ТЕМА: "тема",
    НЕГ: "отрицание",
    Q: "вопрос",
    ИРР: "ирреалис",
    ГНОМ: "гномический/вечностный",
    ПРОШ: "прошедшее",
    НАСТ: "настоящее",
    БУД: "будущее",
    КОНТ: "континуальный",
    ИНД: "индикатив",
    СОСЛ: "сослагательное",
    НЕОБХ: "необходимость",
    СОЧ: "сочинение",
    ПОДЧ: "подчинение",
    МН: "множественное",
    ДВ: "двойственное",
    ИТЕР: "итератив",
    ВОК: "вокатив",
    НОМ: "номинатив",
    АКК: "аккузатив",
    ГЕН: "генитив",
    ДАТ: "датив",
    АБЛ: "аблатив",
    ИНС: "инструменталис",
    МЕДИ: "медиатор/порог",
    ФОН: "фон, данное",
    ГР: "именная группа",
    ПАРАД: "спорное, парадокс",
    ИРОН: "ирония/вопрос",
    ПОТ: "потенциалис",
    УСТ: "уступка",
    "МЕТА+": "металанг утверждающий",
    "МЕТА−": "металанг отрицающий",
    КЛИТ: "клитика",
    ПРЕД: "немаркированный предикат",
    ЭМФ: "эмфаза",
    НЕЙТР: "аналитический нейтралитет",
    ДВУСМ: "двусмысленный модус",
    ФЕН: "феноменальный индикатив",
    РЕФЛ: "саморефлексия",
    ТВАР: "тварный регистр",
    "2": "второе лицо",
    "Q-ЗАГ": "изделие для расспросов",
    АНАФ: "анафора",
    ЦИКЛ: "цикл",
    ХИАЗМ: "перемена цветов: корень в огласовке противоположного края"
  };
  for (const e of Object.values(ENAMELS)) GLOSS_ABBR[e.gloss] = "эмалевое поле: " + e.world;
  GLOSS_ABBR.ЭМ = "эмалевое поле (§7.2)";

  // src/core/parse.js
  var GEO_OPS = { "·": "line", "⇑": "stack", "↝": "spiral" };
  var JOIN_OPS = ["=", "~", "-", "⋈"];
  var TAGS = { _line: "line", _stack: "stack", _spiral: "spiral" };
  var uid = 0;
  function newId() {
    uid += 1;
    return "n" + uid;
  }
  var ParseError = class extends Error {
    constructor(at, end, msg) {
      super(msg);
      this.at = at;
      this.end = end;
    }
  };
  function parse(src) {
    const p = new Parser(String(src || ""));
    try {
      const ast = p.utterance();
      return { ast, errors: [] };
    } catch (e) {
      if (e instanceof ParseError) return { ast: null, errors: [{ at: e.at, end: e.end, msg: e.message }] };
      throw e;
    }
  }
  var Parser = class {
    constructor(s) {
      this.s = s;
      this.i = 0;
    }
    ws() {
      while (this.i < this.s.length && /\s/.test(this.s[this.i])) this.i++;
    }
    peek(n = 1) {
      this.ws();
      return this.s.substr(this.i, n);
    }
    eat(str) {
      this.ws();
      if (this.s.startsWith(str, this.i)) {
        this.i += str.length;
        return true;
      }
      return false;
    }
    expect(str, what) {
      if (!this.eat(str)) this.fail(`ожидалось ${what || "«" + str + "»"}`);
    }
    fail(msg, at = this.i, end = at + 1) {
      throw new ParseError(at, Math.min(end, this.s.length), msg);
    }
    word(re) {
      this.ws();
      const m = re.exec(this.s.slice(this.i));
      if (!m || m.index !== 0) return null;
      this.i += m[0].length;
      return m[0];
    }
    utterance() {
      this.ws();
      const start2 = this.i;
      const frame = this.frame();
      let anchor = null;
      if (this.eat("↥")) anchor = "↥";
      else if (this.peek() === "⟐") {
        this.i += 1;
        anchor = "⟐";
      }
      const body = this.text();
      let terminator = null;
      if (this.eat("⟐")) terminator = "⟐";
      else if (this.eat("!")) terminator = "!";
      this.ws();
      if (this.i < this.s.length) this.fail("лишний текст после высказывания", this.i, this.s.length);
      return { type: "utterance", frame, anchor, body, terminator, span: [start2, this.i] };
    }
    // Уровень текста (§5.7, с версии 1.2): одно высказывание или сочетание нескольких.
    text() {
      this.ws();
      const start2 = this.i;
      if (this.eat("⊞{")) {
        const parts = [unwrap(this.seq(false))];
        for (let k = 0; k < 3; k++) {
          this.expect(";", "«;» между четвертями");
          parts.push(unwrap(this.seq(false)));
        }
        this.expect("}", "«}» в конце четверочастия");
        return { type: "marshal", id: newId(), mode: "quarter", parts, span: [start2, this.i] };
      }
      const a = unwrap(this.seq(false));
      if (this.eat("‖")) {
        const b = unwrap(this.seq(false));
        return { type: "marshal", id: newId(), mode: "impale", parts: [a, b], span: [start2, this.i] };
      }
      if (this.eat("⊡(")) {
        const b = unwrap(this.seq(false));
        this.expect(")", "«)» в конце щитка претензии");
        return { type: "marshal", id: newId(), mode: "pretence", parts: [a, b], span: [start2, this.i] };
      }
      return a;
    }
    frame() {
      this.ws();
      const at = this.i;
      if (!this.eat("⟦")) this.fail("высказывание начинается с рамки ⟦GROUND: …; METAL: …⟧");
      const frame = { ground: null, metal: null, item: null, wear: null, motto: null, case: null };
      for (; ; ) {
        const key = this.word(/^[A-Za-z]+/);
        if (!key) this.fail("ожидался ключ рамки: GROUND, METAL, ITEM или WEAR");
        this.expect(":", "«:» после ключа рамки");
        this.ws();
        const vAt = this.i;
        if (key.toUpperCase() === "MOTTO") {
          if (!this.eat('"')) this.fail('девиз пишется в кавычках: MOTTO: "текст"');
          const end = this.s.indexOf('"', this.i);
          if (end < 0) this.fail("нет закрывающей кавычки девиза", vAt, this.s.length);
          frame.motto = this.s.slice(this.i, end);
          this.i = end + 1;
          if (this.eat(";")) continue;
          if (this.eat("⟧")) break;
          this.fail("ожидалось «;» или «⟧»");
        }
        const val = this.word(/^(crystal-plate|[A-Za-z]+|—|-)/);
        if (!val) this.fail("ожидалось значение ключа " + key);
        const K = key.toUpperCase();
        if (K === "GROUND") {
          const g = GROUND_SYNONYMS[val] || val;
          if (!GROUNDS[g]) this.fail(`неизвестная подложка «${val}»`, vAt, this.i);
          frame.ground = g;
          if (this.s[this.i] === "[") {
            const cAt = this.i;
            this.i++;
            const c = this.word(/^[a-z]+/);
            if (!c || !MELODIES[c]) this.fail(`неизвестный цвет эмали «${c || ""}»`, cAt, this.i);
            this.expect("]", "«]» после цвета эмали");
            if (g !== "enamel") this.fail("цвет пишется только у эмалевой подложки: enamel[blu]", cAt, this.i);
            frame.groundColor = c;
          } else if (g === "enamel") this.fail("у эмали нужен цвет поля: enamel[blu], enamel[red]…", vAt, this.i);
        } else if (K === "METAL") {
          if (!METALS[val]) this.fail(`неизвестный металл «${val}»`, vAt, this.i);
          frame.metal = val;
        } else if (K === "ITEM") {
          if (!ITEMS[val]) this.fail(`неизвестное изделие «${val}»`, vAt, this.i);
          frame.item = val;
        } else if (K === "CASE") {
          if (!CASES[val]) this.fail(`неизвестный футляр «${val}»`, vAt, this.i);
          frame.case = val;
        } else if (K === "WEAR") {
          if (!WEAR[val]) this.fail(`неизвестное место ношения «${val}»`, vAt, this.i);
          frame.wear = val;
        } else this.fail(`неизвестный ключ рамки «${key}»`, vAt - key.length - 1, vAt);
        if (this.eat(";")) continue;
        if (this.eat("⟧")) break;
        this.fail("ожидалось «;» или «⟧»");
      }
      if (!frame.ground) this.fail("в рамке нет GROUND", at, this.i);
      if (!frame.metal) this.fail("в рамке нет METAL", at, this.i);
      return frame;
    }
    // Последовательность единиц, разделённых операторами.
    // inRing: внутри кольца запятая — синоним «·», разрешена лакуна «__».
    seq(inRing) {
      this.ws();
      const start2 = this.i;
      const items = [this.unit(inRing)];
      const ops = [];
      for (; ; ) {
        const op = this.op(inRing);
        if (!op) break;
        ops.push(op);
        items.push(this.unit(inRing));
      }
      const geos = [...new Set(ops.filter((o) => o.kind === "geo").map((o) => o.geo))];
      if (geos.length > 1) this.fail("в одной последовательности смешаны разные геометрические операторы (" + geos.map((g) => ({ line: "·", stack: "⇑", spiral: "↝" })[g]).join(" ") + ")", start2, this.i);
      return { type: "seq", id: newId(), geo: geos[0] || "line", items, ops, setting: null, rank: null, group: false, span: [start2, this.i] };
    }
    op(inRing) {
      this.ws();
      const c = this.s[this.i];
      if (GEO_OPS[c]) {
        this.i++;
        return { kind: "geo", geo: GEO_OPS[c] };
      }
      if (inRing && c === ",") {
        this.i++;
        return { kind: "geo", geo: "line" };
      }
      if (c === "=" && this.s[this.i + 1] === "·") {
        const at = this.i;
        this.i += 2;
        const mat = this.word(/^[A-Z]{3}/);
        if (!mat) this.fail("ожидался код медиума в «=·…·»", at, this.i + 1);
        this.expect("·", "«·» после медиума");
        return { kind: "join", join: "=med", via: mat };
      }
      if (JOIN_OPS.includes(c)) {
        this.i++;
        return { kind: "join", join: c };
      }
      return null;
    }
    unit(inRing) {
      this.ws();
      const start2 = this.i;
      let node2 = this.primary(inRing);
      if (this.eat("⊙")) {
        this.expect("{", "«{» после ⊙");
        const rays = [this.unit(false)];
        while (this.eat(",")) rays.push(this.unit(false));
        this.expect("}", "«}» в конце розетки");
        node2 = { type: "rosette", id: newId(), center: node2, rays, span: [start2, this.i] };
      }
      if (this.eat("+")) {
        const st2 = this.stone();
        node2.cadence = st2;
        node2.span = [start2, this.i];
      }
      return node2;
    }
    primary(inRing) {
      this.ws();
      const start2 = this.i;
      const c = this.s[this.i];
      if (c === void 0) this.fail("неожиданный конец записи");
      if (this.s.startsWith("__", this.i)) {
        if (!inRing) this.fail("лакуна «__» возможна только в открытом кольце ◡[…]", start2, start2 + 2);
        this.i += 2;
        return { type: "gap", id: newId(), span: [start2, this.i] };
      }
      if (c === "(") {
        this.i++;
        const inner = this.seq(false);
        this.expect(")", "«)»");
        const tag = this.word(/^_(line|stack|spiral)/);
        if (tag) {
          const g = TAGS[tag];
          const geoOps = inner.ops.filter((o) => o.kind === "geo");
          if (geoOps.length && inner.geo !== g) this.fail(`тег ${tag} противоречит операторам группы`, start2, this.i);
          inner.geo = g;
          inner.tagged = true;
        }
        inner.group = true;
        inner.setting = this.optSetting();
        inner.rank = this.optRank();
        inner.span = [start2, this.i];
        return inner;
      }
      if (c === "[") {
        this.i++;
        const a = this.seq(false);
        this.bar();
        const m = this.seq(false);
        this.bar();
        const b = this.seq(false);
        this.expect("]", "«]» в конце оси");
        const counter = this.s[this.i] === "⇄" ? (this.i++, true) : false;
        return { type: "axial", id: newId(), a: unwrap(a), m: unwrap(m), b: unwrap(b), counter, span: [start2, this.i] };
      }
      if (c === "◯" || c === "◡") {
        this.i++;
        this.expect("[", "«[» после " + c);
        const inner = this.seq(true);
        this.expect("]", "«]» в конце кольца");
        if (c === "◯" && inner.items.some((x) => x.type === "gap")) this.fail("лакуна в замкнутом кольце; для вопроса нужно открытое ◡[…]", start2, this.i);
        return { type: "ring", id: newId(), open: c === "◡", seq: inner, span: [start2, this.i] };
      }
      if (c === "▦") {
        this.i++;
        this.expect("(", "«(» после ▦");
        const st2 = this.stone();
        if (!this.eat("×") && !this.eat("x")) this.fail("ожидалось «×» в паве");
        const n = this.word(/^\d+/);
        if (!n) this.fail("ожидалось число камней в паве");
        this.expect(")", "«)» в конце паве");
        return { type: "pave", id: newId(), stone: st2, n: Math.max(2, Math.min(200, +n)), span: [start2, this.i] };
      }
      if (/[A-Z]/.test(c)) {
        const st2 = this.stone();
        const save = this.i;
        this.ws();
        if (this.eat("⊚")) {
          this.expect("(", "«(» после ⊚");
          const inlays = [this.stone()];
          for (; ; ) {
            this.ws();
            if (!this.eat(",")) break;
            inlays.push(this.stone());
          }
          this.ws();
          this.expect(")", "«)» в конце гнёзд");
          st2.inlays = inlays;
          st2.span = [start2, this.i];
        } else this.i = save;
        return st2;
      }
      this.fail(`неожиданный знак «${c}»`);
    }
    bar() {
      if (!this.eat("∣") && !this.eat("|")) this.fail("ожидалась черта «∣» в оси");
    }
    stone() {
      this.ws();
      const start2 = this.i;
      const mat = this.word(/^[A-Z]{3}/);
      if (!mat) this.fail("ожидался код вида (три заглавные латинские буквы)");
      let color = null;
      if (this.s[this.i] === "[" && /[a-z]/.test(this.s[this.i + 1] || "")) {
        this.i++;
        const cAt2 = this.i;
        color = this.word(/^[a-z]+/);
        if (!MELODIES[color]) this.fail(`неизвестный код цвета «${color}»`, cAt2, this.i);
        this.expect("]", "«]» после цвета");
      }
      if (this.s[this.i] !== ".") this.fail("ожидалась огранка: «.cab», «.bri», «.stp»…", this.i);
      this.i++;
      const cAt = this.i;
      const cut2 = this.word(/^[a-z]{3}/);
      if (!cut2 || !CUTS[cut2]) this.fail(`неизвестная огранка «${cut2 || ""}»`, cAt, this.i + 1);
      const orient = { flip: "↑", axis: null, tremble: false };
      let seenFlip = false;
      for (; ; ) {
        const ch = this.s[this.i];
        if (ch === "↑" || ch === "↓") {
          if (seenFlip) this.fail("у камня может быть только одна из ориентаций ↑ или ↓");
          seenFlip = true;
          orient.flip = ch;
          this.i++;
        } else if (ch === "≈") {
          orient.tremble = true;
          this.i++;
        } else if (ch === "↺") {
          this.i++;
          const ax = this.s[this.i];
          if (!/[abc]/.test(ax || "")) this.fail("после ↺ нужна ось: ↺a, ↺b или ↺c", this.i - 1, this.i + 1);
          orient.axis = ax;
          this.i++;
        } else break;
      }
      const setting = this.optSetting();
      if (!setting) this.fail("у камня нет оправы: оправа обязательна (§5.5, правило 2)", start2, this.i);
      const rank = this.optRank();
      return { type: "stone", id: newId(), mat, color, cut: cut2, orient, setting, rank, span: [start2, this.i] };
    }
    optSetting() {
      if (this.s[this.i] !== "{") return null;
      const at = this.i;
      this.i++;
      const set = this.word(/^[a-z]{3}/);
      if (!set || !SETTINGS[set]) this.fail(`неизвестная оправа «${set || ""}»`, at, this.i + 1);
      this.expect("}", "«}» после оправы");
      return set;
    }
    optRank() {
      if (this.s[this.i] !== "[" || !/\d/.test(this.s[this.i + 1] || "")) return null;
      this.i++;
      const n = this.word(/^\d+/);
      this.expect("]", "«]» после ранга");
      return Math.max(1, +n);
    }
  };
  function unwrap(seq) {
    if (seq && seq.type === "seq" && seq.items.length === 1 && !seq.group) return seq.items[0];
    return seq;
  }

  // src/core/serialize.js
  var GEO_SIGN = { line: "·", stack: "⇑", spiral: "↝" };
  function serialize(u) {
    const f3 = u.frame;
    let s = `⟦GROUND: ${f3.ground}${f3.groundColor ? "[" + f3.groundColor + "]" : ""}; METAL: ${f3.metal}`;
    if (f3.item) s += `; ITEM: ${f3.item}`;
    if (f3.wear) s += `; WEAR: ${f3.wear}`;
    if (f3.motto) s += `; MOTTO: "${f3.motto.replace(/"/g, "'")}"`;
    if (f3.case) s += `; CASE: ${f3.case}`;
    s += "⟧";
    if (u.anchor) s += " " + u.anchor;
    s += " " + node(u.body, false);
    if (u.terminator) s += " " + u.terminator;
    return s;
  }
  function stoneText(st2) {
    let s = st2.mat;
    if (st2.color) s += `[${st2.color}]`;
    s += "." + st2.cut;
    const o = st2.orient || {};
    if (o.flip === "↓") s += "↓";
    if (o.axis) s += "↺" + o.axis;
    if (o.tremble) s += "≈";
    s += `{${st2.setting}}`;
    if (st2.rank != null) s += `[${st2.rank}]`;
    return s;
  }
  function opText(op, geo) {
    if (op.kind === "geo") return GEO_SIGN[geo];
    if (op.join === "=med") return `=·${op.via}·`;
    return op.join;
  }
  function seqText(q) {
    let s = node(q.items[0], true);
    for (let k = 0; k < q.ops.length; k++) s += " " + opText(q.ops[k], q.geo) + " " + node(q.items[k + 1], true);
    return s;
  }
  function node(n, nested) {
    let s;
    switch (n.type) {
      case "stone":
        s = stoneText(n) + (n.inlays && n.inlays.length ? " ⊚(" + n.inlays.map(stoneText).join(", ") + ")" : "");
        break;
      case "gap":
        s = "__";
        break;
      case "pave":
        s = `▦(${stoneText(n.stone)}×${n.n})`;
        break;
      case "ring":
        s = (n.open ? "◡[" : "◯[") + seqText(n.seq) + "]";
        break;
      case "axial":
        s = `[${node(n.a, false)} ∣ ${node(n.m, false)} ∣ ${node(n.b, false)}]` + (n.counter ? "⇄" : "");
        break;
      case "marshal":
        if (n.mode === "quarter") s = "⊞{" + n.parts.map((p) => node(p, false)).join(" ; ") + "}";
        else if (n.mode === "impale") s = node(n.parts[0], false) + " ‖ " + node(n.parts[1], false);
        else s = node(n.parts[0], false) + " ⊡(" + node(n.parts[1], false) + ")";
        break;
      case "rosette":
        s = `${node(n.center, true)} ⊙ {${n.rays.map((r) => node(r, false)).join(", ")}}`;
        break;
      case "seq": {
        const body = seqText(n);
        const hasGeoOp = n.ops.some((o) => o.kind === "geo");
        const needTag = !hasGeoOp && n.geo !== "line";
        if (n.group || needTag || nested && n.items.length > 1) {
          s = `(${body})` + (needTag ? "_" + n.geo : "");
          if (n.setting) s += `{${n.setting}}`;
          if (n.rank != null) s += `[${n.rank}]`;
        } else s = body;
        break;
      }
      default:
        throw new Error("неизвестный узел " + n.type);
    }
    if (n.cadence) s += " +" + stoneText(n.cadence);
    return s;
  }

  // src/data/lexicon.js
  var CUTS_ALL = ["fac", "bri", "stp", "ros", "raw", "int", "cam", "bea", "cab"];
  var CUTS_ORNAMENTAL = ["cab", "bea", "cam", "int", "raw"];
  var CUTS_PHENOMENAL = ["cab", "bea", "cam", "raw"];
  function L(code, o) {
    return Object.assign({
      code,
      colors: null,
      // для многоцветных видов — допустимые мелодии
      melody: null,
      // лексикализованная мелодия
      cuts: CUTS_ALL,
      defaultCut: "fac",
      cleavage: "none",
      // none | poor | distinct | perfect
      optic: "transparent",
      // transparent | translucent | opaque
      luster: "vitreous",
      // adamantine | vitreous | silky | waxy | pearly | metallic | resinous
      dispersion: 0,
      ri: null,
      effect: null,
      // play | labradorescence | adularescence | aventurescence | alexandrite | chatoyancy | pleo
      pleo: null,
      // { a:{color,gloss,tr}, b:…, c:… }
      organic: false,
      heatSensitive: false,
      // не выносит пайки «=»
      service: false,
      // служебный минерал без лексического значения
      dialect: null
    }, o);
  }
  var LEXICON = [
    // ── Бытие / связка ──
    L("DIA", {
      name: "Алмаз",
      family: "diamond",
      field: "being",
      gloss: "бытие",
      melody: "wht",
      tr: ["бытие", "бытия", "бытию", "бытие", "бытием", "бытии"],
      mohs: [10, 10],
      cleavage: "perfect",
      luster: "adamantine",
      dispersion: 0.044,
      ri: [2.417, 2.417],
      dialect: "south",
      render: { base: "#eef3f7", deep: "#b9c8d6", hi: "#ffffff" }
    }),
    // ── Корунд ──
    L("RUB", {
      name: "Рубин",
      family: "corundum",
      field: "subject",
      gloss: "жизнь",
      melody: "red",
      tr: ["живая душа", "живой души", "живой душе", "живую душу", "живой душой", "живой душе"],
      mohs: [9, 9],
      ri: [1.762, 1.77],
      dispersion: 0.018,
      dialect: "south",
      render: { base: "#b3202f", deep: "#6f0d18", hi: "#ef6a74" }
    }),
    L("SAP", {
      name: "Сапфир",
      family: "corundum",
      field: "law",
      gloss: "закон",
      melody: "blu",
      tr: ["закон", "закона", "закону", "закон", "законом", "законе"],
      mohs: [9, 9],
      ri: [1.762, 1.77],
      dispersion: 0.018,
      dialect: "south",
      render: { base: "#2f5aa8", deep: "#16306e", hi: "#7fa4e6" }
    }),
    L("WSA", {
      name: "Белый сапфир",
      family: "corundum",
      field: "being",
      gloss: "связка",
      melody: "wht",
      tr: ["воплощённая истина", "воплощённой истины", "воплощённой истине", "воплощённую истину", "воплощённой истиной", "воплощённой истине"],
      mohs: [9, 9],
      ri: [1.762, 1.77],
      dispersion: 0.018,
      render: { base: "#e7ecf0", deep: "#aab6c2", hi: "#ffffff" }
    }),
    L("PAD", {
      name: "Падпараджа",
      family: "corundum",
      field: "threshold",
      gloss: "заря",
      melody: "orn",
      tr: ["живой порог", "живого порога", "живому порогу", "живой порог", "живым порогом", "живом пороге"],
      mohs: [9, 9],
      ri: [1.762, 1.77],
      dispersion: 0.018,
      render: { base: "#f08a6a", deep: "#b8503a", hi: "#ffc2a8" }
    }),
    L("YSA", {
      name: "Жёлтый сапфир",
      family: "corundum",
      field: "law",
      gloss: "мудрость-закона",
      melody: "yel",
      tr: ["мудрость закона", "мудрости закона", "мудрости закона", "мудрость закона", "мудростью закона", "мудрости закона"],
      mohs: [9, 9],
      ri: [1.762, 1.77],
      dispersion: 0.018,
      render: { base: "#e8b21e", deep: "#a8730a", hi: "#ffe07a" }
    }),
    // ── Берилл ──
    L("EME", {
      name: "Изумруд",
      family: "beryl",
      field: "becoming",
      gloss: "становление",
      melody: "grn",
      tr: ["становление", "становления", "становлению", "становление", "становлением", "становлении"],
      mohs: [7.5, 8],
      cleavage: "poor",
      optic: "transparent",
      ri: [1.565, 1.602],
      dispersion: 0.014,
      defaultCut: "stp",
      render: { base: "#23865a", deep: "#0f5235", hi: "#5cc08f" }
    }),
    L("AQU", {
      name: "Аквамарин",
      family: "beryl",
      field: "law",
      gloss: "даль",
      melody: "blu",
      tr: ["даль", "дали", "дали", "даль", "далью", "дали"],
      mohs: [7.5, 8],
      cleavage: "poor",
      ri: [1.567, 1.59],
      dispersion: 0.014,
      render: { base: "#2e8a9e", deep: "#17596a", hi: "#7cc4d4" }
    }),
    L("MOR", {
      name: "Морганит",
      family: "beryl",
      field: "becoming",
      gloss: "зарождение",
      melody: "pnk",
      tr: ["нежное зарождение", "нежного зарождения", "нежному зарождению", "нежное зарождение", "нежным зарождением", "нежном зарождении"],
      mohs: [7.5, 8],
      cleavage: "poor",
      ri: [1.572, 1.6],
      dispersion: 0.014,
      render: { base: "#e7a9b6", deep: "#b8737f", hi: "#fbd7de" }
    }),
    L("HEL", {
      name: "Гелиодор",
      family: "beryl",
      field: "becoming",
      gloss: "созревание",
      melody: "yel",
      tr: ["созревание", "созревания", "созреванию", "созревание", "созреванием", "созревании"],
      mohs: [7.5, 8],
      cleavage: "poor",
      ri: [1.57, 1.58],
      dispersion: 0.014,
      render: { base: "#e5c13a", deep: "#a5851a", hi: "#fbe58a" }
    }),
    L("GOS", {
      name: "Гошенит",
      family: "beryl",
      field: "medium",
      gloss: "вместилище",
      melody: "wht",
      tr: ["чистое вместилище", "чистого вместилища", "чистому вместилищу", "чистое вместилище", "чистым вместилищем", "чистом вместилище"],
      mohs: [7.5, 8],
      cleavage: "poor",
      ri: [1.566, 1.58],
      dispersion: 0.014,
      render: { base: "#e4eef0", deep: "#a9bec2", hi: "#ffffff" }
    }),
    // ── Кварц ──
    L("CRY", {
      name: "Горный хрусталь",
      family: "quartz",
      field: "medium",
      gloss: "медиум",
      melody: "wht",
      tr: ["прозрачная среда", "прозрачной среды", "прозрачной среде", "прозрачную среду", "прозрачной средой", "прозрачной среде"],
      mohs: [7, 7],
      ri: [1.544, 1.553],
      dispersion: 0.013,
      dialect: "mainland",
      render: { base: "#e6eef4", deep: "#b4c4d2", hi: "#ffffff" }
    }),
    L("AME", {
      name: "Аметист",
      family: "quartz",
      field: "threshold",
      gloss: "порог",
      melody: "vio",
      tr: ["порог", "порога", "порогу", "порог", "порогом", "пороге"],
      mohs: [7, 7],
      ri: [1.544, 1.553],
      dispersion: 0.013,
      dialect: "mainland",
      render: { base: "#8e3a8a", deep: "#561f55", hi: "#c07abb" }
    }),
    L("CIT", {
      name: "Цитрин",
      family: "quartz",
      field: "manifest",
      gloss: "явленность",
      melody: "yel",
      tr: ["обыденная явленность", "обыденной явленности", "обыденной явленности", "обыденную явленность", "обыденной явленностью", "обыденной явленности"],
      mohs: [7, 7],
      ri: [1.544, 1.553],
      dispersion: 0.013,
      dialect: "mainland",
      render: { base: "#e2a028", deep: "#a46512", hi: "#f8d27a" }
    }),
    L("SMK", {
      name: "Дымчатый кварц",
      family: "quartz",
      field: "medium",
      gloss: "полусон",
      melody: "smk",
      tr: ["затенённое", "затенённого", "затенённому", "затенённое", "затенённым", "затенённом"],
      mohs: [7, 7],
      ri: [1.544, 1.553],
      dispersion: 0.013,
      dialect: "north",
      render: { base: "#8a7a6a", deep: "#4f4338", hi: "#c4b6a6" }
    }),
    L("MRN", {
      name: "Морион",
      family: "quartz",
      field: "negation",
      gloss: "затенённая-передача",
      melody: "blk",
      tr: ["молчание обыденного", "молчания обыденного", "молчанию обыденного", "молчание обыденного", "молчанием обыденного", "молчании обыденного"],
      mohs: [7, 7],
      optic: "translucent",
      ri: [1.544, 1.553],
      dispersion: 0.013,
      dialect: "north",
      render: { base: "#2b2622", deep: "#121010", hi: "#6a5d52" }
    }),
    L("RQZ", {
      name: "Розовый кварц",
      family: "quartz",
      field: "tenderness",
      gloss: "нежность",
      melody: "pnk",
      tr: ["простая нежность", "простой нежности", "простой нежности", "простую нежность", "простой нежностью", "простой нежности"],
      mohs: [7, 7],
      optic: "translucent",
      ri: [1.544, 1.553],
      dispersion: 0.013,
      defaultCut: "cab",
      dialect: "mainland",
      render: { base: "#e9b7c2", deep: "#bb8591", hi: "#fadde3" }
    }),
    // ── Халцедоны ──
    L("CAR", {
      name: "Сердолик",
      family: "chalcedony",
      field: "subject",
      gloss: "речь",
      melody: "red",
      tr: ["слово", "слова", "слову", "слово", "словом", "слове"],
      mohs: [6.5, 7],
      optic: "translucent",
      luster: "waxy",
      cuts: CUTS_ORNAMENTAL,
      defaultCut: "cab",
      render: { base: "#c4502a", deep: "#7e2b12", hi: "#ec9a6e" }
    }),
    L("ONX", {
      name: "Оникс",
      family: "chalcedony",
      field: "negation",
      gloss: "отрицание",
      melody: "blk",
      tr: ["небытие", "небытия", "небытию", "небытие", "небытием", "небытии"],
      mohs: [6.5, 7],
      optic: "opaque",
      luster: "waxy",
      cuts: CUTS_ORNAMENTAL,
      defaultCut: "cab",
      render: { base: "#1b1b20", deep: "#060608", hi: "#4a4a55" }
    }),
    L("AGT", {
      name: "Агат",
      family: "chalcedony",
      field: "memory",
      gloss: "повесть",
      melody: "brn",
      tr: ["слоистая повесть", "слоистой повести", "слоистой повести", "слоистую повесть", "слоистой повестью", "слоистой повести"],
      mohs: [6.5, 7],
      optic: "translucent",
      luster: "waxy",
      cuts: CUTS_ORNAMENTAL,
      defaultCut: "cab",
      render: { base: "#a06a46", deep: "#5e3a22", hi: "#d9b291" }
    }),
    L("CHA", {
      name: "Халцедон",
      family: "chalcedony",
      field: "speech",
      gloss: "ясная-речь",
      melody: "wht",
      tr: ["сказанное ясно", "сказанного ясно", "сказанному ясно", "сказанное ясно", "сказанным ясно", "сказанном ясно"],
      mohs: [6.5, 7],
      optic: "translucent",
      luster: "waxy",
      cuts: CUTS_ORNAMENTAL,
      defaultCut: "cab",
      render: { base: "#c9d3dc", deep: "#8e9aa6", hi: "#eef3f7" }
    }),
    L("CHR", {
      name: "Хризопраз",
      family: "chalcedony",
      field: "becoming",
      gloss: "тихая-надежда",
      melody: "grn",
      tr: ["тихая надежда", "тихой надежды", "тихой надежде", "тихую надежду", "тихой надеждой", "тихой надежде"],
      mohs: [6.5, 7],
      optic: "translucent",
      luster: "waxy",
      cuts: CUTS_ORNAMENTAL,
      defaultCut: "cab",
      render: { base: "#6cc49a", deep: "#3a8a64", hi: "#b2e6cc" }
    }),
    // ── Гранат ──
    L("ALM", {
      name: "Альмандин",
      family: "garnet",
      field: "memory",
      gloss: "память",
      melody: "red",
      tr: ["память", "памяти", "памяти", "память", "памятью", "памяти"],
      mohs: [7, 7.5],
      ri: [1.79, 1.79],
      dispersion: 0.024,
      render: { base: "#7a1424", deep: "#400811", hi: "#c0505f" }
    }),
    L("PYR", {
      name: "Пироп",
      family: "garnet",
      field: "memory",
      gloss: "кровь-предков",
      melody: "red",
      tr: ["кровь предков", "крови предков", "крови предков", "кровь предков", "кровью предков", "крови предков"],
      mohs: [7, 7.5],
      ri: [1.74, 1.74],
      dispersion: 0.022,
      render: { base: "#9a1a22", deep: "#550a10", hi: "#dd5a62" }
    }),
    L("TSA", {
      name: "Цаворит",
      family: "garnet",
      field: "becoming",
      gloss: "подземный-рост",
      melody: "grn",
      tr: ["подземный рост", "подземного роста", "подземному росту", "подземный рост", "подземным ростом", "подземном росте"],
      mohs: [7, 7.5],
      ri: [1.74, 1.74],
      dispersion: 0.028,
      render: { base: "#2e9a4a", deep: "#145a26", hi: "#7ad690" }
    }),
    L("SPE", {
      name: "Спессартин",
      family: "garnet",
      field: "threshold",
      gloss: "восход-из-глубины",
      melody: "orn",
      tr: ["восход из глубины", "восхода из глубины", "восходу из глубины", "восход из глубины", "восходом из глубины", "восходе из глубины"],
      mohs: [7, 7.5],
      ri: [1.8, 1.8],
      dispersion: 0.027,
      render: { base: "#e2661a", deep: "#9a3a08", hi: "#f8a866" }
    }),
    L("DEM", {
      name: "Демантоид",
      family: "garnet",
      field: "becoming",
      gloss: "прорастание-с-огнём",
      melody: "grn",
      tr: ["прорастание с огнём", "прорастания с огнём", "прорастанию с огнём", "прорастание с огнём", "прорастанием с огнём", "прорастании с огнём"],
      mohs: [6.5, 7],
      luster: "adamantine",
      ri: [1.88, 1.89],
      dispersion: 0.057,
      render: { base: "#5aa62a", deep: "#2d6410", hi: "#a6e07a" }
    }),
    // ── Полевые шпаты ──
    L("MOO", {
      name: "Лунный камень",
      family: "feldspar",
      field: "irrealis",
      gloss: "сон",
      melody: "irid",
      tr: ["возможное", "возможного", "возможному", "возможное", "возможным", "возможном"],
      mohs: [6, 6.5],
      cleavage: "perfect",
      optic: "translucent",
      luster: "pearly",
      effect: "adularescence",
      cuts: CUTS_PHENOMENAL,
      defaultCut: "cab",
      render: { base: "#dfe4ec", deep: "#a8b2c2", hi: "#9fc4ef" }
    }),
    L("LAB", {
      name: "Лабрадор",
      family: "feldspar",
      field: "irrealis",
      gloss: "откровение-из-тьмы",
      melody: "irid",
      tr: ["откровение из тьмы", "откровения из тьмы", "откровению из тьмы", "откровение из тьмы", "откровением из тьмы", "откровении из тьмы"],
      mohs: [6, 6.5],
      cleavage: "perfect",
      optic: "opaque",
      effect: "labradorescence",
      cuts: CUTS_PHENOMENAL,
      defaultCut: "cab",
      render: { base: "#3d4650", deep: "#1c2228", hi: "#5aa8d8" }
    }),
    L("SUN", {
      name: "Солнечный камень",
      family: "feldspar",
      field: "manifest",
      gloss: "явленная-радость",
      melody: "orn",
      tr: ["явленная радость", "явленной радости", "явленной радости", "явленную радость", "явленной радостью", "явленной радости"],
      mohs: [6, 6.5],
      cleavage: "perfect",
      optic: "translucent",
      effect: "aventurescence",
      ri: [1.54, 1.55],
      dispersion: 0.012,
      render: { base: "#e07a3a", deep: "#a0441a", hi: "#ffc48a" }
    }),
    L("AMZ", {
      name: "Амазонит",
      family: "feldspar",
      field: "silence",
      gloss: "умолчание",
      melody: "grn",
      tr: ["спокойное умолчание", "спокойного умолчания", "спокойному умолчанию", "спокойное умолчание", "спокойным умолчанием", "спокойном умолчании"],
      mohs: [6, 6.5],
      cleavage: "perfect",
      optic: "opaque",
      cuts: CUTS_ORNAMENTAL,
      defaultCut: "cab",
      render: { base: "#5fb8a8", deep: "#2f7a6c", hi: "#a6e0d4" }
    }),
    // ── Опал и космос ──
    L("OPA", {
      name: "Опал",
      family: "opal",
      field: "irrealis",
      gloss: "неразрешимость",
      melody: "irid",
      tr: ["неразрешимое", "неразрешимого", "неразрешимому", "неразрешимое", "неразрешимым", "неразрешимом"],
      mohs: [5.5, 6.5],
      optic: "translucent",
      effect: "play",
      heatSensitive: true,
      cuts: CUTS_PHENOMENAL,
      defaultCut: "cab",
      render: { base: "#dfe6ea", deep: "#a9b7bf", hi: "#ffffff" }
    }),
    L("LAP", {
      name: "Лазурит",
      family: "lazurite",
      field: "cosmos",
      gloss: "космос-писание",
      melody: "blu",
      tr: ["звёздное писание", "звёздного писания", "звёздному писанию", "звёздное писание", "звёздным писанием", "звёздном писании"],
      mohs: [5, 5.5],
      optic: "opaque",
      luster: "waxy",
      cuts: CUTS_ORNAMENTAL,
      defaultCut: "cab",
      dialect: "east",
      render: { base: "#1f3f9a", deep: "#0e215a", hi: "#5a7ad0" }
    }),
    L("TRQ", {
      name: "Бирюза",
      family: "turquoise",
      field: "cosmos",
      gloss: "небесное",
      melody: "blu",
      tr: ["небесное", "небесного", "небесному", "небесное", "небесным", "небесном"],
      mohs: [5, 6],
      optic: "opaque",
      luster: "waxy",
      cuts: CUTS_ORNAMENTAL,
      defaultCut: "cab",
      dialect: "east",
      render: { base: "#3bb3b0", deep: "#1f7472", hi: "#90dcd8" }
    }),
    L("SOD", {
      name: "Содалит",
      family: "sodalite",
      field: "cosmos",
      gloss: "тихий-космос",
      melody: "blu",
      tr: ["тихий космос", "тихого космоса", "тихому космосу", "тихий космос", "тихим космосом", "тихом космосе"],
      mohs: [5.5, 6],
      cleavage: "poor",
      optic: "opaque",
      cuts: CUTS_ORNAMENTAL,
      defaultCut: "cab",
      render: { base: "#2a3c8a", deep: "#141f50", hi: "#6a7ac4" }
    }),
    L("AZU", {
      name: "Азурит",
      family: "azurite",
      field: "cosmos",
      gloss: "глубина-неба",
      melody: "blu",
      tr: ["глубина неба", "глубины неба", "глубине неба", "глубину неба", "глубиной неба", "глубине неба"],
      mohs: [3.5, 4],
      cleavage: "perfect",
      optic: "opaque",
      cuts: CUTS_ORNAMENTAL,
      defaultCut: "cab",
      render: { base: "#1a3a8e", deep: "#0a1c52", hi: "#4a72cc" }
    }),
    L("MAL", {
      name: "Малахит",
      family: "malachite",
      field: "memory",
      gloss: "земной-узор",
      melody: "grn",
      tr: ["земной узор", "земного узора", "земному узору", "земной узор", "земным узором", "земном узоре"],
      mohs: [3.5, 4],
      cleavage: "perfect",
      optic: "opaque",
      luster: "silky",
      cuts: CUTS_ORNAMENTAL,
      defaultCut: "cab",
      render: { base: "#1e8a5a", deep: "#0a4a2c", hi: "#5ed09a" }
    }),
    // ── Отрицание / ночь ──
    L("OBS", {
      name: "Обсидиан",
      family: "obsidian",
      field: "negation",
      gloss: "тёмное-зеркало",
      melody: "blk",
      tr: ["тёмное зеркало", "тёмного зеркала", "тёмному зеркалу", "тёмное зеркало", "тёмным зеркалом", "тёмном зеркале"],
      mohs: [5, 5.5],
      optic: "opaque",
      cuts: ["cab", "bea", "fac", "cam", "int", "raw"],
      defaultCut: "cab",
      render: { base: "#18181c", deep: "#050507", hi: "#5a5a66" }
    }),
    L("JET", {
      name: "Гагат",
      family: "jet",
      field: "mourning",
      gloss: "траур",
      melody: "blk",
      organic: true,
      heatSensitive: true,
      tr: ["траур", "траура", "трауру", "траур", "трауром", "трауре"],
      mohs: [2.5, 4],
      optic: "opaque",
      luster: "resinous",
      cuts: ["cab", "bea", "cam", "int", "fac"],
      defaultCut: "cab",
      dialect: "north",
      render: { base: "#141414", deep: "#030303", hi: "#55555c" }
    }),
    L("HEM", {
      name: "Гематит",
      family: "hematite",
      field: "memory",
      gloss: "тяжесть",
      melody: "red",
      tr: ["тяжесть", "тяжести", "тяжести", "тяжесть", "тяжестью", "тяжести"],
      mohs: [5.5, 6.5],
      optic: "opaque",
      luster: "metallic",
      cuts: ["cab", "bea", "cam", "int", "fac", "raw"],
      defaultCut: "cab",
      render: { base: "#3c3c44", deep: "#18181c", hi: "#c8c8d4" }
    }),
    L("SPL", {
      name: "Шпинель",
      family: "spinel",
      field: "assertion",
      gloss: "плотное-утверждение",
      colors: ["red", "blk", "pnk", "blu", "vio"],
      tr: ["плотное утверждение", "плотного утверждения", "плотному утверждению", "плотное утверждение", "плотным утверждением", "плотном утверждении"],
      trBlk: ["плотное «нет»", "плотного «нет»", "плотному «нет»", "плотное «нет»", "плотным «нет»", "плотном «нет»"],
      mohs: [8, 8],
      ri: [1.718, 1.718],
      dispersion: 0.02,
      dialect: "south",
      render: { base: "#c02a4a", deep: "#7a1028", hi: "#f07a92" }
    }),
    // ── Членимые ──
    L("TOP", {
      name: "Топаз",
      family: "topaz",
      field: "clarity",
      gloss: "членимая-ясность",
      colors: ["yel", "blu", "wht", "orn", "pnk"],
      tr: ["членимая ясность", "членимой ясности", "членимой ясности", "членимую ясность", "членимой ясностью", "членимой ясности"],
      mohs: [8, 8],
      cleavage: "perfect",
      ri: [1.61, 1.62],
      dispersion: 0.014,
      render: { base: "#e8a64a", deep: "#a8661c", hi: "#ffd69a" }
    }),
    L("ZIR", {
      name: "Циркон",
      family: "zircon",
      field: "semblance",
      gloss: "искристое-подобие",
      colors: ["wht", "blu", "yel", "brn", "red"],
      tr: ["искристое подобие", "искристого подобия", "искристому подобию", "искристое подобие", "искристым подобием", "искристом подобии"],
      mohs: [7.5, 7.5],
      luster: "adamantine",
      ri: [1.92, 1.98],
      dispersion: 0.039,
      render: { base: "#9ad0e0", deep: "#5a93a6", hi: "#e2f4fa" }
    }),
    L("PDT", {
      name: "Перидот",
      family: "olivine",
      field: "becoming",
      gloss: "ровное-становление",
      melody: "grn",
      tr: ["ровное становление", "ровного становления", "ровному становлению", "ровное становление", "ровным становлением", "ровном становлении"],
      mohs: [6.5, 7],
      cleavage: "poor",
      ri: [1.65, 1.69],
      dispersion: 0.02,
      render: { base: "#9ac02a", deep: "#5e7a10", hi: "#d4ea7a" }
    }),
    // ── Плеохроичные и индексикалы ──
    L("TAN", {
      name: "Танзанит",
      family: "zoisite",
      field: "multireading",
      gloss: "многопрочтение",
      melody: "blu",
      effect: "pleo",
      pleo: {
        a: { color: "#3a4aa8", gloss: "закон", tr: ["должное", "должного", "должному", "должное", "должным", "должном"] },
        b: { color: "#7a3aa0", gloss: "порог", tr: ["порог", "порога", "порогу", "порог", "порогом", "пороге"] },
        c: { color: "#8a5a3a", gloss: "память", tr: ["память", "памяти", "памяти", "память", "памятью", "памяти"] }
      },
      tr: ["многопрочтение", "многопрочтения", "многопрочтению", "многопрочтение", "многопрочтением", "многопрочтении"],
      mohs: [6, 7],
      cleavage: "perfect",
      ri: [1.69, 1.7],
      dispersion: 0.021,
      render: { base: "#4a3aa8", deep: "#241a66", hi: "#9488e0" }
    }),
    L("IOL", {
      name: "Иолит",
      family: "cordierite",
      field: "multireading",
      gloss: "двойное-зрение",
      melody: "vio",
      effect: "pleo",
      pleo: {
        a: { color: "#4a4aa0", gloss: "видеть-далёкое", tr: ["далёкое", "далёкого", "далёкому", "далёкое", "далёким", "далёком"] },
        b: { color: "#d8d0a0", gloss: "видеть-явное", tr: ["явное", "явного", "явному", "явное", "явным", "явном"] }
      },
      tr: ["двойное зрение", "двойного зрения", "двойному зрению", "двойное зрение", "двойным зрением", "двойном зрении"],
      mohs: [7, 7.5],
      cleavage: "distinct",
      ri: [1.54, 1.55],
      dispersion: 0.017,
      render: { base: "#5a5ab0", deep: "#2a2a6a", hi: "#a4a4e0" }
    }),
    L("TUR", {
      name: "Турмалин",
      family: "tourmaline",
      field: "polarity",
      gloss: "полярность",
      colors: ["grn", "pnk", "red", "blu", "blk", "yel", "brn"],
      effect: "pleo",
      pleo: {
        a: { color: null, gloss: "заряд", tr: ["заряд", "заряда", "заряду", "заряд", "зарядом", "заряде"] },
        b: { color: null, gloss: "градиент", tr: ["переход", "перехода", "переходу", "переход", "переходом", "переходе"] }
      },
      tr: ["направленное", "направленного", "направленному", "направленное", "направленным", "направленном"],
      mohs: [7, 7.5],
      ri: [1.62, 1.64],
      dispersion: 0.017,
      render: { base: "#2a8a5a", deep: "#10502e", hi: "#7ad0a2" }
    }),
    L("TUW", {
      name: "Турмалин полихромный",
      family: "tourmaline",
      field: "polarity",
      gloss: "переключаемая-полярность",
      melody: null,
      tr: ["переключаемая полярность", "переключаемой полярности", "переключаемой полярности", "переключаемую полярность", "переключаемой полярностью", "переключаемой полярности"],
      mohs: [7, 7.5],
      ri: [1.62, 1.64],
      dispersion: 0.017,
      defaultCut: "stp",
      render: { base: "#e0607a", deep: "#2a8a4a", hi: "#f8b0c0" }
    }),
    L("ALX", {
      name: "Александрит",
      family: "chrysoberyl",
      field: "index",
      gloss: "я-здесь-сейчас",
      melody: null,
      effect: "alexandrite",
      tr: ["это «здесь и сейчас»", "этого «здесь и сейчас»", "этому «здесь и сейчас»", "это «здесь и сейчас»", "этим «здесь и сейчас»", "этом «здесь и сейчас»"],
      alex: {
        day: { color: "#2e7a5a", gloss: "здесь-днём", tr: ["здешнее", "здешнего", "здешнему", "здешнее", "здешним", "здешнем"] },
        lamp: { color: "#9a2a5a", gloss: "здесь-ночью", tr: ["сокровенное", "сокровенного", "сокровенному", "сокровенное", "сокровенным", "сокровенном"] }
      },
      mohs: [8.5, 8.5],
      cleavage: "poor",
      ri: [1.746, 1.755],
      dispersion: 0.015,
      render: { base: "#2e7a5a", deep: "#14402e", hi: "#8ad0aa" }
    }),
    L("AND", {
      name: "Андалузит",
      family: "andalusite",
      field: "multireading",
      gloss: "перемена-точки-зрения",
      melody: null,
      effect: "pleo",
      pleo: {
        a: { color: "#6a8a3a", gloss: "изнутри", tr: ["своё", "своего", "своему", "своё", "своим", "своём"] },
        b: { color: "#b08a4a", gloss: "со-стороны", tr: ["чужое", "чужого", "чужому", "чужое", "чужим", "чужом"] },
        c: { color: "#8a3a2a", gloss: "от-другого", tr: ["обращённое", "обращённого", "обращённому", "обращённое", "обращённым", "обращённом"] }
      },
      tr: ["перемена точки зрения", "перемены точки зрения", "перемене точки зрения", "перемену точки зрения", "переменой точки зрения", "перемене точки зрения"],
      mohs: [6.5, 7.5],
      cleavage: "distinct",
      ri: [1.63, 1.64],
      dispersion: 0.016,
      render: { base: "#7a6a3a", deep: "#3e341a", hi: "#c4b07a" }
    }),
    // ── Заимствования (органика и артефакт) ──
    L("PER", {
      name: "Жемчуг",
      family: "pearl",
      field: "time",
      gloss: "прожитое",
      melody: "wht",
      organic: true,
      heatSensitive: true,
      tr: ["прожитое", "прожитого", "прожитому", "прожитое", "прожитым", "прожитом"],
      mohs: [2.5, 4.5],
      optic: "opaque",
      luster: "pearly",
      cuts: ["cab", "bea"],
      defaultCut: "cab",
      render: { base: "#f1ece2", deep: "#c8bfae", hi: "#ffffff" }
    }),
    L("AMB", {
      name: "Янтарь",
      family: "amber",
      field: "time",
      gloss: "прошлое-в-смоле",
      melody: "orn",
      organic: true,
      heatSensitive: true,
      tr: ["законсервированное прошлое", "законсервированного прошлого", "законсервированному прошлому", "законсервированное прошлое", "законсервированным прошлым", "законсервированном прошлом"],
      mohs: [2, 2.5],
      optic: "translucent",
      luster: "resinous",
      cuts: ["cab", "bea", "raw", "cam"],
      defaultCut: "cab",
      dialect: "north",
      render: { base: "#d98a1e", deep: "#8a4a08", hi: "#ffc866" }
    }),
    L("CRL", {
      name: "Коралл",
      family: "coral",
      field: "kinship",
      gloss: "родство",
      melody: "red",
      organic: true,
      heatSensitive: true,
      tr: ["живая сеть родства", "живой сети родства", "живой сети родства", "живую сеть родства", "живой сетью родства", "живой сети родства"],
      mohs: [3, 4],
      optic: "opaque",
      luster: "waxy",
      cuts: ["cab", "bea", "raw", "cam"],
      defaultCut: "cab",
      dialect: "east",
      render: { base: "#e2604a", deep: "#a03020", hi: "#f8a490" }
    }),
    L("BON", {
      name: "Кость",
      family: "bone",
      field: "flesh",
      gloss: "плоть",
      melody: "wht",
      organic: true,
      heatSensitive: true,
      tr: ["смертная плоть", "смертной плоти", "смертной плоти", "смертную плоть", "смертной плотью", "смертной плоти"],
      mohs: [2.5, 2.5],
      optic: "opaque",
      luster: "waxy",
      cuts: ["cab", "bea", "raw", "cam", "int"],
      defaultCut: "cab",
      render: { base: "#ece2c8", deep: "#bfb08c", hi: "#fbf6e8" }
    }),
    L("GLS", {
      name: "Стекло",
      family: "glass",
      field: "semblance",
      gloss: "симулякр",
      colors: ["red", "orn", "yel", "grn", "blu", "vio", "wht", "blk", "pnk", "brn"],
      tr: ["подобие", "подобия", "подобию", "подобие", "подобием", "подобии"],
      mohs: [5, 6],
      ri: [1.5, 1.6],
      dispersion: 0.01,
      render: { base: "#9ac4d8", deep: "#5a8aa0", hi: "#e4f2f8" }
    }),
    L("ENA", {
      name: "Эмаль",
      family: "enamel",
      field: "epithet",
      gloss: "эпитет",
      colors: ["red", "orn", "yel", "grn", "blu", "vio", "wht", "blk", "pnk"],
      tr: ["раскрашенное", "раскрашенного", "раскрашенному", "раскрашенное", "раскрашенным", "раскрашенном"],
      mohs: [5, 6],
      optic: "opaque",
      cuts: ["cab"],
      defaultCut: "cab",
      render: { base: "#2a6ac0", deep: "#143e7a", hi: "#7aa8e6" }
    }),
    // ── Металлические и редкие ──
    L("PYT", {
      name: "Пирит",
      family: "pyrite",
      field: "command",
      gloss: "искра-веление",
      melody: "yel",
      tr: ["веление", "веления", "велению", "веление", "велением", "велении"],
      mohs: [6, 6.5],
      optic: "opaque",
      luster: "metallic",
      cuts: ["ros", "fac", "raw", "cab"],
      defaultCut: "ros",
      render: { base: "#b8a060", deep: "#6e5e30", hi: "#f4e8b0" }
    }),
    L("SPH", {
      name: "Сфен",
      family: "titanite",
      field: "manifest",
      gloss: "вспышка",
      melody: "yel",
      tr: ["внезапная явленность", "внезапной явленности", "внезапной явленности", "внезапную явленность", "внезапной явленностью", "внезапной явленности"],
      mohs: [5, 5.5],
      cleavage: "distinct",
      luster: "adamantine",
      ri: [1.84, 2.03],
      dispersion: 0.051,
      render: { base: "#b8c03a", deep: "#6e7a14", hi: "#eef08a" }
    }),
    // ── Служебные (без лексического значения) ──
    L("FLU", {
      name: "Флюорит",
      family: "fluorite",
      field: "service",
      gloss: "(служебный)",
      service: true,
      tr: ["—", "—", "—", "—", "—", "—"],
      colors: ["vio", "grn", "blu", "yel", "wht"],
      mohs: [4, 4],
      cleavage: "perfect",
      ri: [1.434, 1.434],
      dispersion: 7e-3,
      render: { base: "#8a6ac0", deep: "#4e3a80", hi: "#c8b4ec" }
    }),
    L("CAL", {
      name: "Кальцит",
      family: "calcite",
      field: "service",
      gloss: "(служебный)",
      service: true,
      tr: ["—", "—", "—", "—", "—", "—"],
      melody: "wht",
      mohs: [3, 3],
      cleavage: "perfect",
      ri: [1.486, 1.658],
      dispersion: 0.017,
      render: { base: "#eef0e6", deep: "#b8bca8", hi: "#ffffff" }
    })
  ];
  var LEX = Object.fromEntries(LEXICON.map((e) => [e.code, e]));
  var FIELDS = {
    being: "Бытие / истина / связка",
    subject: "Субъект / жизнь / агенс",
    law: "Закон / норма / трансцендентное",
    becoming: "Становление / будущее / рост",
    threshold: "Медиация / порог / воздержность",
    memory: "Хтоника / память / прошлое / рана",
    negation: "Отрицание / ночь / немота",
    time: "Время",
    cosmos: "Космос / письмо / сакральное",
    irrealis: "Возможное / сон / ирреалис",
    medium: "Среда / медиум / передача",
    index: "Индексикалы",
    multireading: "Многопрочтение",
    polarity: "Полярность",
    manifest: "Явленность / радость",
    tenderness: "Нежность",
    speech: "Речь",
    silence: "Умолчание",
    mourning: "Траур",
    assertion: "Утверждение",
    clarity: "Ясность",
    semblance: "Подобие / цитата",
    kinship: "Родство",
    flesh: "Плоть",
    epithet: "Эпитет",
    command: "Веление",
    service: "Служебные минералы"
  };
  var FAMILIES = {
    diamond: "Алмаз",
    corundum: "Корунд",
    beryl: "Берилл",
    quartz: "Кварц",
    chalcedony: "Халцедон",
    garnet: "Гранат",
    feldspar: "Полевой шпат",
    opal: "Опал",
    lazurite: "Лазурит",
    turquoise: "Бирюза",
    sodalite: "Содалит",
    azurite: "Азурит",
    malachite: "Малахит",
    obsidian: "Обсидиан",
    jet: "Гагат",
    hematite: "Гематит",
    spinel: "Шпинель",
    topaz: "Топаз",
    zircon: "Циркон",
    olivine: "Оливин",
    zoisite: "Цоизит",
    cordierite: "Кордиерит",
    tourmaline: "Турмалин",
    chrysoberyl: "Хризоберилл",
    andalusite: "Андалузит",
    pearl: "Жемчуг",
    amber: "Янтарь",
    coral: "Коралл",
    bone: "Кость",
    glass: "Стекло",
    enamel: "Эмаль",
    pyrite: "Пирит",
    titanite: "Титанит",
    fluorite: "Флюорит",
    calcite: "Кальцит"
  };
  function hardnessClass(e) {
    const m = e.mohs[0];
    if (m >= 9) return "bearing";
    if (m >= 7) return "full";
    if (m >= 5) return "limited";
    return "peripheral";
  }

  // src/core/analyze.js
  function headStones(n, info) {
    switch (n.type) {
      case "stone":
        return [n];
      case "pave":
        return [n.stone];
      case "gap":
        return [];
      case "rosette":
        return headStones(n.center, info);
      case "axial":
        return headStones(n.m, info);
      case "marshal":
        return n.mode === "impale" ? n.parts.flatMap((p) => headStones(p, info)) : headStones(n.parts[0], info);
      case "ring":
        return seqHeads(n.seq, info);
      case "seq":
        return seqHeads(n, info);
      default:
        return [];
    }
  }
  function seqHeads(q, info) {
    const h = info.seqHead.get(q.id);
    if (h != null) return headStones(q.items[h], info);
    return q.items.flatMap((x) => headStones(x, info));
  }
  function ownRank(n) {
    if (n.type === "stone") return n.rank;
    if (n.type === "seq" && n.group) return n.rank;
    if (n.type === "pave") return n.stone.rank;
    if (n.type === "rosette") return ownRank(n.center);
    return null;
  }
  function analyze(u) {
    const info = {
      stones: [],
      // { stone, path, parent, role, depth }
      byId: /* @__PURE__ */ new Map(),
      // id камня → запись
      seqHead: /* @__PURE__ */ new Map(),
      // id последовательности → индекс вершины (или нет — паратаксис)
      effRank: /* @__PURE__ */ new Map(),
      // id единицы → действующий ранг
      ties: [],
      // последовательности с двумя вершинами
      deps: /* @__PURE__ */ new Map(),
      // id камня → число зависимых
      joins: [],
      // { op, left, right, seqId, geo }
      order: [],
      // камни в порядке чтения
      readingDirection: null,
      constructions: []
      // { node, kind }
    };
    function addDep(headNode, count) {
      for (const st2 of headStones(headNode, info)) info.deps.set(st2.id, (info.deps.get(st2.id) || 0) + count);
    }
    function walk(n, ctx) {
      switch (n.type) {
        case "stone": {
          const rec = { stone: n, ctx, path: ctx.path };
          info.stones.push(rec);
          info.byId.set(n.id, rec);
          if (n.inlays && n.inlays.length) {
            info.constructions.push({ node: n, kind: "inlay" });
            const hostRank = info.effRank.get(n.id) || n.rank || 1;
            n.inlays.forEach((g, k) => {
              info.effRank.set(g.id, g.rank != null ? g.rank : hostRank + 1);
              const grec = { stone: g, ctx: Object.assign({}, ctx, { role: "inlay", host: n, index: k, path: ctx.path + "⊚" + k }), path: ctx.path + "⊚" + k };
              info.stones.push(grec);
              info.byId.set(g.id, grec);
            });
            addDep(n, n.inlays.length);
          }
          if (n.cadence) walkCadence(n);
          return;
        }
        case "gap":
          return;
        case "pave": {
          info.constructions.push({ node: n, kind: "pave" });
          const rec = { stone: n.stone, ctx: Object.assign({}, ctx, { pave: n }), path: ctx.path };
          info.stones.push(rec);
          info.byId.set(n.stone.id, rec);
          if (n.cadence) walkCadence(n);
          return;
        }
        case "rosette":
          info.constructions.push({ node: n, kind: "rosette" });
          walk(n.center, Object.assign({}, ctx, { role: "center", path: ctx.path + "⊙" }));
          n.rays.forEach((r, k) => walk(r, Object.assign({}, ctx, { role: "ray", path: ctx.path + "⊙" + k })));
          addDep(n.center, n.rays.length);
          if (n.cadence) walkCadence(n);
          return;
        case "marshal":
          info.constructions.push({ node: n, kind: n.mode });
          n.parts.forEach((p, k) => walk(p, Object.assign({}, ctx, { role: "part", part: k, path: ctx.path + "§" + k })));
          return;
        case "axial":
          info.constructions.push({ node: n, kind: "axial" });
          walk(n.a, Object.assign({}, ctx, { role: "thesis", axial: n, side: "a", path: ctx.path + "∣a" }));
          walk(n.m, Object.assign({}, ctx, { role: "mediator", path: ctx.path + "∣m" }));
          walk(n.b, Object.assign({}, ctx, { role: "antithesis", axial: n, side: "b", path: ctx.path + "∣b" }));
          addDep(n.m, 2);
          if (n.cadence) walkCadence(n);
          return;
        case "ring":
          info.constructions.push({ node: n, kind: n.open ? "ringOpen" : "ring" });
          walkSeq(n.seq, Object.assign({}, ctx, { ring: n }));
          if (n.cadence) walkCadence(n);
          return;
        case "seq":
          walkSeq(n, ctx);
          if (n.cadence) walkCadence(n);
          return;
      }
    }
    function walkCadence(n) {
      const rec = { stone: n.cadence, ctx: { role: "cadence", of: n, path: "cad" }, path: "cad" };
      info.stones.push(rec);
      info.byId.set(n.cadence.id, rec);
    }
    function walkSeq(q, ctx) {
      if (!ctx.ring) info.constructions.push({ node: q, kind: q.geo });
      const own = q.items.map(ownRank);
      const firstExplicit = own.find((r) => r != null);
      const eff = [];
      for (let k = 0; k < own.length; k++) eff[k] = own[k] != null ? own[k] : k > 0 ? eff[k - 1] : firstExplicit != null ? firstExplicit : 1;
      q.items.forEach((it, k) => info.effRank.set(it.id, eff[k]));
      const real = q.items.map((it, k) => it.type === "gap" ? null : eff[k]).filter((r) => r != null);
      const allEqual = real.every((r) => r === real[0]);
      if (!allEqual) {
        const min = Math.min(...real);
        const idx = q.items.map((it, k) => it.type !== "gap" && eff[k] === min ? k : -1).filter((k) => k >= 0);
        if (idx.length > 1) info.ties.push({ seq: q, rank: min, idx });
        info.seqHead.set(q.id, idx[0]);
      }
      q.items.forEach((it, k) => walk(it, Object.assign({}, ctx, {
        role: ctx.ring ? "ring" : q.geo,
        seq: q,
        index: k,
        path: ctx.path + "/" + k,
        ring: void 0,
        inRing: ctx.ring || ctx.inRing
      })));
      if (info.seqHead.has(q.id)) {
        const h = info.seqHead.get(q.id);
        addDep(q.items[h], q.items.filter((it, k) => k !== h && it.type !== "gap").length);
      }
      q.ops.forEach((op, k) => {
        if (op.kind !== "join") return;
        const L2 = q.items[k], R2 = q.items[k + 1];
        info.joins.push({ op, left: L2, right: R2, seq: q });
        if (op.join === "-") {
          const rl = eff[k], rr = eff[k + 1];
          const head = rr < rl ? R2 : L2;
          addDep(head, 1);
        }
      });
    }
    walk(u.body, { path: "", role: "root" });
    info.order = info.stones.filter((r) => r.ctx.role !== "cadence").map((r) => r.stone);
    info.readingDirection = u.anchor === "↥" ? "from-bail" : u.anchor === "⟐" ? "from-clasp" : "timeless";
    for (const rec of info.stones) {
      const d = info.deps.get(rec.stone.id) || 0;
      rec.dependents = d;
      rec.load = d > 0;
    }
    info.vertex = headStones(u.body, info);
    info.hypotactic = info.seqHead.size > 0 || info.constructions.some((c) => c.kind === "rosette" || c.kind === "axial");
    info.marshal = u.body.type === "marshal" ? u.body.mode : null;
    return info;
  }

  // src/data/texts.js
  var SAMPLES = [
    {
      id: "s1",
      title: "Подвеска «Восхождение души»",
      ref: "§11.1",
      text: "⟦GROUND: gold; METAL: Au; ITEM: pendant⟧ ↥ ONX.cab{bez}[3] ⇑ AME.fac{bez}[3] =·CRY· RUB.bri{pra}[1] ⇑ SAP.stp{bez}[2]",
      translation: "Живая душа, умеряясь, восходит от смерти к вечному закону."
    },
    {
      id: "s2",
      title: "Перстень-печатка «Заверяю»",
      ref: "§11.2",
      text: "⟦GROUND: none; METAL: Pt; ITEM: signet⟧ CAR.int{flu}[1]",
      translation: "Сим удостоверяю своим словом."
    },
    {
      id: "s3",
      title: "Траурная брошь «Помню»",
      ref: "§11.3",
      text: "⟦GROUND: black; METAL: Ni; ITEM: brooch⟧ PER.cab{bez}[1] ~ PER.cab{bez}[1] ~ PER.cab{bez}[1]",
      translation: "Тебя нет — и я помню, помню, помню."
    },
    {
      id: "s4",
      title: "Ожерелье-максима «Вечное возвращение»",
      ref: "§11.4",
      text: "⟦GROUND: gold; METAL: Au; ITEM: necklace⟧ ◯[ALM.cab{bez} · EME.stp{bez} · SAP.stp{bez} · AME.fac{bez} · ALM.cab{bez}]",
      translation: "Из памяти — становление, из становления — закон, из закона — порог, и вновь память."
    },
    {
      id: "s5",
      title: "«Квантовая» подвеска",
      ref: "§11.5",
      text: "⟦GROUND: crystal; METAL: Ag; ITEM: pendant⟧ ↥ CRY.raw{wir}[2] - OPA.cab≈{pra}[1] ↝ (AMB.bea{chn} ↝ AMB.bea{chn} ↝ AMB.bea{chn}){chn}[3]",
      translation: "По стеклянному канату, что сам ещё не сказан, скользит возможная мышь — а следом, спиралью, тянется янтарная колония минувших полудней."
    },
    {
      id: "herb",
      title: "Герб Mírë Nolmeo",
      ref: "образец, §5.8 (1.3), §7.2 (1.4)",
      note: "Центр — опал в дрожащей оправе ≈ («возможное неразрешимое»): цветной витраж вокруг алмаза — это игра опала-арлекина, а не огонь алмаза. В опале высверлены гнёзда (§5.8): в средине алмаз («бытие»), а в трёх точках, где сходятся все цвета (нули фазового портрета), — трёхцветные триллианты полихромного турмалина («переключаемая полярность»). Мягкий опал несёт и вставки, и весь герб — это законно только в ≈. Восемь коротких лучей — горный хрусталь без огранки в младшем ранге [3]: лучи не доходят до края, как и отказ от притязаний на королевский ранг. Восемь самоцветов ранга [2] стоят парами противоположностей: сапфир — солнечный камень (должное и явленная радость), аметист — изумруд (воздержность и рост), морион — хрусталь (затенённая и прозрачная передача), рубин — аквамарин («я» и даль). По краю — восемь лунных кабошонов [4] («возможное», сон). Орбиты розетки идут изнутри наружу в порядке записи. Поле — синяя эмаль (§7.2, версия 1.4): мир должного, «как должно быть»; металл — серебро (сослагательное, рефлексия): «как должно бы быть». Чёрный ромб вокруг круглого поля — с верёвочной каймой и звёздами по углам — оформление вне поля, не словокамни.",
      text: "⟦GROUND: enamel[blu]; METAL: Ag⟧ OPA.cab≈{bez}[1] ⊚(DIA.bri{bez}[3], TUW.fac{flu}[4], TUW.fac{flu}[4], TUW.fac{flu}[4]) ⊙ {" + [
        ...Array(8).fill("CRY.raw{flu}[3]"),
        "SAP.fac{bez}[2]",
        "AME.fac{bez}[2]",
        "MRN.fac{bez}[2]",
        "RUB.fac{bez}[2]",
        "SUN.fac{bez}[2]",
        "EME.fac{bez}[2]",
        "CRY.fac{bez}[2]",
        "AQU.fac{bez}[2]",
        ...Array(8).fill("MOO.cab{bez}[4]")
      ].join(", ") + "}",
      translation: "Как должно бы быть: есть неразрешимое — может быть, — и в нём бытие и три точки, где переключается полярность; от него, не достигая края, прозрачные лучи; вокруг — должное и радость, воздержность и рост, тень и прозрачность, я и даль; а по самому краю — восемь возможных снов."
    },
    // Образцы версии 1.2 (§5.6, §5.7, §7.1)
    {
      id: "s6",
      title: "Брошь-хиазм «Закон и жизнь»",
      ref: "§5.6, §7.1 (1.2)",
      text: '⟦GROUND: nacre; METAL: Au; ITEM: brooch; MOTTO: "Всё течёт"; CASE: velvet⟧ [SAP.fac{bez}[2] ∣ DIA.bri{bez}[1] ∣ RUB.fac{bez}[2]]⇄',
      translation: "Закон оживает, жизнь становится законом — и оба сходятся в том, что есть. А на обороте, для одного владельца: «всё течёт»."
    },
    {
      id: "s7",
      title: "Обручальная пара «Союз»",
      ref: "§5.7 (1.2)",
      text: "⟦GROUND: none; METAL: Au; ITEM: ring⟧ ◯[DIA.bri{pra}[1]] ‖ ◯[RUB.bri{pra}[1]]",
      translation: "«Да» бытия — и «да» живой души: две клятвы равного права."
    },
    {
      id: "s8",
      title: "Родовой знак «Наследие»",
      ref: "§5.7 (1.2)",
      text: "⟦GROUND: black; METAL: Ag; CASE: casket⟧ ⊞{ONX.cab{bez}[1] ; PER.cab{bez}[1] ; AMB.cab{bez}[1] ; JET.cab{bez}[1]}",
      translation: "Молчание наследует прожитое, прошлое в смоле и траур — и всё это ляжет в ларец для потомков."
    },
    {
      id: "s9",
      title: "Медальон «Притязание»",
      ref: "§5.7 (1.2)",
      text: "⟦GROUND: gold; METAL: Au; ITEM: pendant⟧ ↥ SAP.stp{bez}[1] ⊙ {RUB.fac{pra}[2], EME.fac{pra}[2]} ⊡(CAR.int{flu}[1])",
      translation: "Закон, определяемый жизнью и становлением, притязает на то, чтобы стать словом."
    }
  ];
  var IDIOMS = [
    {
      id: "i1",
      title: "Алмаз-солитер в кольце",
      meaning: "«Клянусь / да» (брачный перформатив)",
      text: "⟦GROUND: none; METAL: Au; ITEM: ring⟧ ◯[DIA.bri{pra}[1]]"
    },
    {
      id: "i2",
      title: "Печатка-интальо на сердолике",
      meaning: "«Заверено моим словом»",
      text: "⟦GROUND: none; METAL: Pt; ITEM: signet⟧ CAR.int{flu}[1]"
    },
    {
      id: "i3",
      title: "Три жемчужины в ряд на серебре",
      meaning: "«Помню» (элегическая формула)",
      text: "⟦GROUND: none; METAL: Ag⟧ PER.cab{bez} · PER.cab{bez} · PER.cab{bez}"
    },
    {
      id: "i4",
      title: "Крест из лазурита на золоте",
      meaning: "Сакральная цитата, «во имя»",
      text: "⟦GROUND: gold; METAL: Au⟧ LAP.cab{bez} ⇑ (LAP.cab{bez} · LAP.cab{bez} · LAP.cab{bez}) ⇑ LAP.cab{bez}"
    },
    {
      id: "i5",
      title: "Оникс в чернёной оправе, один",
      meaning: "Категорическое «нет / никогда»",
      text: "⟦GROUND: black; METAL: Ni⟧ ONX.cab{bez}[1]"
    }
  ];
  var APOPHATIC = [
    {
      id: "d1",
      ref: "D.1",
      title: "Сделать слёзы субъектом",
      aim: "Поставить жемчуг вершиной, от которой зависит другое слово.",
      start: "⟦GROUND: gold; METAL: Au⟧ PER.cab{bez}[1] - CRY.fac{wir}[2]",
      hint: "Переставьте жемчуг в дрожащую оправу (≈): в модусе возможного преходящее может стать вершиной.",
      fix: "⟦GROUND: gold; METAL: Au⟧ PER.cab≈{bez}[1] - CRY.fac{wir}[2]",
      lesson: "Язык не умеет сделать преходящее субъектом в индикативе: мягкий корень не держит нагрузки. Но помыслить его субъектом можно — на пружине, в модусе возможного."
    },
    {
      id: "d2",
      ref: "D.2",
      title: "Сказать «время необходимо»",
      aim: "Спаять янтарь и жемчуг жёсткой пайкой «=».",
      start: "⟦GROUND: gold; METAL: Au⟧ AMB.cab{bez}[1] = PER.cab{bez}[1]",
      hint: "Замените пайку цепью «~»: органическое соединяется только контингентно.",
      fix: "⟦GROUND: gold; METAL: Au⟧ AMB.cab{bez}[1] ~ PER.cab{bez}[1]",
      lesson: "Органика плавится под пайкой. Нет высказывания «время необходимо» — есть только «время, или…»."
    },
    {
      id: "d3",
      ref: "D.3",
      title: "Вечная истина, прозрачно доказанная",
      aim: "Поставить прозрачный алмаз на золотой фон — утвердить вечное и сделать его явным.",
      start: "⟦GROUND: gold; METAL: Au⟧ DIA.bri{bez}[1]",
      hint: "Посмотрите сквозь камень: за ним только золото. Исправить это нельзя — можно лишь сменить фон, и тогда истина перестанет быть вечной.",
      fix: "⟦GROUND: crystal; METAL: Au⟧ DIA.bri{bez}[1]",
      lesson: "Золотой фон догматичен и непрозрачен: сквозь прозрачный камень видно лишь золото. Высшая истина остаётся запечатанной — её нельзя одновременно утвердить как вечную и сделать доказанной."
    },
    {
      id: "d4",
      ref: "D.4",
      title: "Обратиться к «ты» без зеркала",
      aim: "Сказать что-то адресату на любой подложке, кроме зеркала.",
      start: "⟦GROUND: nacre; METAL: Au⟧ RUB.cab{bez}[1] - SAP.fac{wir}[2]",
      hint: "Смените подложку на зеркало: только оно делает изделие обращённым.",
      fix: "⟦GROUND: mirror; METAL: Au⟧ RUB.cab{bez}[1] - SAP.fac{wir}[2]",
      lesson: "Второе лицо кодируется лишь зеркалом. Без него монолог тяготеет к «я» и «он»."
    },
    {
      id: "d5",
      ref: "D.5",
      title: "Сделать прошлое событием",
      aim: "Огранить жемчуг бриллиантом.",
      start: "⟦GROUND: black; METAL: Ag⟧ PER.bri{bez}[1]",
      hint: "Верните жемчугу кабошон или нанижите его бусиной.",
      fix: "⟦GROUND: black; METAL: Ag⟧ PER.cab{bez}[1]",
      lesson: "Жемчуг не гранят. У прошлого нет событийного вида: оно не «действует», а лежит."
    }
  ];

  // src/core/idiom.js
  function signature(u) {
    return node(u.body, false).replace(/\[\d+\]/g, "") + " @" + u.frame.metal;
  }
  var cache = null;
  function idiomSigs() {
    if (!cache) cache = IDIOMS.map((i) => ({ idiom: i, sig: signature(parse(i.text).ast) }));
    return cache;
  }
  function matchIdiom(u) {
    if (!u || !u.body) return null;
    const sig = signature(u);
    const hit = idiomSigs().find((x) => x.sig === sig);
    return hit ? hit.idiom : null;
  }

  // src/core/validate.js
  var LEVELS = {
    assemble: "не собирается",
    grammar: "не читается",
    apophatic: "апофатика",
    marked: "маркировано"
  };
  function validate(u, info = analyze(u)) {
    const out = [];
    const add = (level, code, msg, ids, ref) => out.push({ level, code, msg, ids: ids || [], ref: ref || null });
    for (const rec of info.stones) {
      const st2 = rec.stone, e = LEX[st2.mat];
      if (!e) {
        add("grammar", "unknown-mat", `неизвестный вид «${st2.mat}»`, [st2.id], "Прил. A");
        continue;
      }
      if (e.colors) {
        if (!st2.color) add("grammar", "color-missing", `${e.name}: вид многоцветен, нужен цвет — ${e.colors.map((c) => "[" + c + "]").join(" ")}`, [st2.id], "§10.1");
        else if (!e.colors.includes(st2.color)) add("grammar", "color-bad", `${e.name} не бывает цвета [${st2.color}]`, [st2.id], "§10.1");
      } else if (st2.color) {
        add("grammar", "color-lexicalized", `${e.name}: цвет лексикализован, [${st2.color}] писать нельзя` + hintForColor(st2.mat, st2.color), [st2.id], "§5.5, правило 3");
      }
      if (!e.cuts.includes(st2.cut)) {
        add("assemble", "cut", `${e.name} не режут огранкой «${CUTS[st2.cut].name}»; допустимы: ${e.cuts.map((c) => CUTS[c].name).join(", ")}`, [st2.id], "§4.5");
        if (e.organic && (st2.cut === "bri" || st2.cut === "fac" || st2.cut === "stp")) add("apophatic", "D5", "Прошлое не может быть событием: оно лежит или нанизано (Прил. D.5)", [st2.id], "Прил. D.5");
      }
      if (st2.orient.axis) {
        if (!e.pleo) add("grammar", "axis-nonpleo", `${e.name} не плеохроичен: поворот ↺${st2.orient.axis} ничего не выбирает`, [st2.id], "§1.3");
        else if (!e.pleo[st2.orient.axis]) add("grammar", "axis-missing", `у вида ${e.name} нет оси ${st2.orient.axis}`, [st2.id], "Прил. A.1");
      }
      if (st2.inlays && st2.inlays.length) {
        if (e.cleavage === "perfect") add("assemble", "inlay-cleavage", `${e.name} с совершенной спайностью: под сверлом расколется — гнезда в нём не высверлить`, [st2.id], "§5.8");
        if (st2.cut === "raw") add("assemble", "inlay-raw", `${e.name} без огранки: гнездо сверлят в обработанном камне`, [st2.id], "§5.8");
      }
      if (rec.ctx.role === "inlay") {
        const host = rec.ctx.host, hr = info.effRank.get(host.id) || host.rank || 1, gr = info.effRank.get(st2.id);
        if (gr <= hr) add("grammar", "inlay-rank", `вставка (ранг ${gr}) не может быть старше носителя (ранг ${hr}) или равна ему: вмещённое подчинено вмещающему`, [st2.id, host.id], "§5.8");
        if (!["flu", "bez", "pra"].includes(st2.setting)) add("assemble", "inlay-setting", `в гнезде камня — только заподлицо {flu}, глухая {bez} или крапановая {pra} оправа`, [st2.id], "§5.8");
      }
      if (st2.setting === "ten" && e.mohs[0] < 9) add("assemble", "tension", `${e.name} (твёрдость ${fmtMohs(e)}) раскрошится в напряжённой оправе: нужна твёрдость 9–10`, [st2.id], "§1.1.1");
      if (rec.load && e.mohs[0] < 7 && !st2.orient.tremble) {
        add("apophatic", "D1", `${e.name} (твёрдость ${fmtMohs(e)}) несёт ${rec.dependents} зависим${plural(rec.dependents, "ое", "ых", "ых")} в индикативе. Мягкий корень не держит нагрузки — кроме как в дрожащей оправе ≈`, [st2.id], "§1.1.1, Прил. D.1");
      }
      if (e.service) add("marked", "service", `${e.name} — служебный минерал без лексического значения`, [st2.id], "Прил. A");
    }
    for (const t of info.ties) {
      const ids = t.idx.map((k) => t.seq.items[k].id);
      add("grammar", "two-heads", `две вершины ранга [${t.rank}] в одной гипотактической конструкции`, ids, "§5.5, правило 4");
    }
    for (const j of info.joins) {
      if (j.op.join !== "=" && j.op.join !== "=med") continue;
      for (const side of [j.left, j.right]) {
        for (const st2 of headStones(side, info)) {
          const e = LEX[st2.mat];
          if (e && e.heatSensitive) {
            add("assemble", "heat", `${e.name} ${e.organic ? "плавится" : "растрескается"} под пайкой «${j.op.join === "=med" ? "=·" + j.op.via + "·" : "="}»; органика и опал соединяются только цепью «~»`, [st2.id], "§1.8, Прил. D.2");
            if (e.organic && !out.some((x) => x.code === "D2" && x.join === j)) {
              add("apophatic", "D2", "Нет высказывания «время необходимо» — только «время, или…»", [st2.id], "Прил. D.2");
              out[out.length - 1].join = j;
            }
          }
        }
      }
      if (j.op.join === "=med" && !LEX[j.op.via]) add("grammar", "medium", `неизвестный медиум «${j.op.via}»`, [], "§6.2");
    }
    if (u.terminator === "!") {
      const last = lastStone(u.body, info);
      if (last) {
        const e = LEX[last.mat];
        if (e && e.cleavage === "perfect") add("assemble", "drop-cleavage", `${e.name} со спайностью расколется под каплей «!»`, [last.id], "§1.8");
      }
    }
    if (dissolves(u.frame.metal, u.frame.ground, u.frame.groundColor)) {
      const vids = info.vertex.map((s) => s.id);
      if (vids.length && info.hypotactic) add("marked", "enquerre", `Оправа вершины растворяется: ${METALS[u.frame.metal].name} на поле «${groundOf(u.frame).name}». Изделие для расспросов — оно спрашивает адресата «почему?»`, vids, "§6.5");
      else add("marked", "dissolve", `${cap(METALS[u.frame.metal].name)} сливается с полем «${groundOf(u.frame).name}»: оправы немы, падеж и тема-рема читаются как намёк`, [], "§6.5");
    }
    if (u.frame.ground === "gold") {
      const v = info.vertex.find((s) => LEX[s.mat] && LEX[s.mat].optic === "transparent" && LEX[s.mat].melody === "wht");
      if (v) add("apophatic", "D3", "Сквозь прозрачную вершину видно лишь золото: на догматическом фоне явное запечатано", [v.id], "Прил. D.3");
    }
    const lusters = new Set(info.stones.map((r) => LEX[r.stone.mat] && LEX[r.stone.mat].luster));
    if (lusters.has("metallic") && lusters.has("pearly")) add("marked", "register", "Резкий металлический блеск рядом с интимным перламутровым: столкновение регистров", [], "§1.5");
    const dcount = {};
    for (const r of info.stones) {
      const d = LEX[r.stone.mat] && LEX[r.stone.mat].dialect;
      if (d && d !== "mainland") dcount[d] = (dcount[d] || 0) + 1;
    }
    const dialects = new Set(Object.keys(dcount).filter((d) => dcount[d] >= 2));
    if (dialects.size > 1) add("marked", "dialect", "Смешение диалектов: " + [...dialects].map((d) => ({ north: "северный", east: "восточный", south: "южный", mainland: "материковый" })[d]).join(", "), [], "§9.4");
    for (const rec of info.stones.filter((r) => r.ctx.role === "cadence")) {
      const st2 = rec.stone, of = rec.ctx.of;
      if (st2.setting !== "flu" && st2.setting !== "wir") add("grammar", "cadence-setting", "Каденционный знак ставится в заглублённую {flu} или проволочную {wir} оправу", [st2.id], "§9.6");
      const idiom = matchIdiom({ frame: u.frame, body: stripCadence(of) });
      if (!idiom) add("marked", "cadence-no-idiom", "Каденционный знак при неидиоматической композиции: различать нечего", [st2.id], "§9.6");
    }
    for (const c of info.constructions) {
      if (c.kind !== "axial" || !c.node.counter) continue;
      const ha = headStones(c.node.a, info)[0], hb = headStones(c.node.b, info)[0];
      const ma = ha && (ha.color || LEX[ha.mat] && LEX[ha.mat].melody), mb = hb && (hb.color || LEX[hb.mat] && LEX[hb.mat].melody);
      if (ma && ma === mb) add("marked", "counter-same", "Перемена цветов без различия: у краёв оси одна мелодия, хиазм ничего не меняет", [ha.id, hb.id], "§5.6");
    }
    const order = { assemble: 0, grammar: 1, apophatic: 2, marked: 3 };
    out.sort((a, b) => order[a.level] - order[b.level]);
    return out;
  }
  function stripCadence(n) {
    const c = Object.assign({}, n);
    delete c.cadence;
    return c;
  }
  function lastStone(n, info) {
    const all = info.stones.filter((r) => r.ctx.role !== "cadence");
    return all.length ? all[all.length - 1].stone : null;
  }
  function hintForColor(mat, color) {
    const hints = { "ONX:red": "сердолик", "RUB:blu": "сапфир", "SAP:red": "рубин", "SAP:yel": "жёлтый сапфир (YSA)", "SAP:wht": "белый сапфир (WSA)", "CRY:vio": "аметист", "CRY:blk": "морион (MRN)", "CRY:yel": "цитрин", "EME:blu": "аквамарин" };
    const h = hints[mat + ":" + color];
    return h ? `; вероятно, нужен ${h}` : "";
  }
  function fmtMohs(e) {
    return e.mohs[0] === e.mohs[1] ? String(e.mohs[0]).replace(".", ",") : `${String(e.mohs[0]).replace(".", ",")}–${String(e.mohs[1]).replace(".", ",")}`;
  }
  function plural(n, one, few, many) {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
    return many;
  }
  function cap(s) {
    return s[0].toUpperCase() + s.slice(1);
  }

  // src/core/read.js
  function lexeme(st2, opts2 = {}) {
    const e = LEX[st2.mat];
    if (!e) return { gloss: st2.mat, tr: [st2.mat, st2.mat, st2.mat, st2.mat, st2.mat, st2.mat], color: "#888" };
    if (st2.orient && st2.orient.axis && e.pleo && e.pleo[st2.orient.axis]) {
      const p = e.pleo[st2.orient.axis];
      return { gloss: p.gloss, tr: p.tr, color: p.color || e.render.base, axis: st2.orient.axis };
    }
    if (e.alex) {
      const a = opts2.light === "lamp" || opts2.light === "candle" ? e.alex.lamp : e.alex.day;
      return { gloss: a.gloss, tr: a.tr, color: a.color };
    }
    if (st2.mat === "SPL" && st2.color === "blk" && e.trBlk) return { gloss: "плотное-«нет»", tr: e.trBlk, color: "#151518" };
    return { gloss: e.gloss, tr: e.tr, color: e.render.base };
  }
  function melodyOf(st2) {
    const e = LEX[st2.mat];
    if (!e) return null;
    return st2.color || e.melody;
  }
  var PAST = /* @__PURE__ */ new Set(["PER", "AMB", "ALM", "PYR", "AGT", "JET"]);
  var FUTURE = /* @__PURE__ */ new Set(["EME", "TSA", "DEM", "CHR", "PDT", "MOR"]);
  var POSSIBLE = /* @__PURE__ */ new Set(["MOO", "OPA", "LAB"]);
  function read(u, opts2 = {}) {
    const info = opts2.info || analyze(u);
    const f3 = u.frame;
    const G2 = groundOf(f3), M = METALS[f3.metal];
    const steps = [];
    const stones = info.stones.filter((r) => r.ctx.role !== "cadence");
    steps.push({
      n: 1,
      title: "Рамка",
      ids: [],
      text: `Подложка — ${G2.name}: ${G2.world}. Металл — ${M.name}: наклонение ${M.mood}, залог ${M.voice}.` + (f3.item ? ` Изделие — ${ITEMS[f3.item].name}: ${ITEMS[f3.item].illoc}.` : "") + (f3.wear ? ` Носится ${WEAR[f3.wear].name}: ${WEAR[f3.wear].meaning}.` : "") + (f3.case ? ` Хранится: ${CASES[f3.case].name} — ${CASES[f3.case].meaning}.` : "") + (f3.motto ? ` На обороте гравирован девиз «${f3.motto}» — словесная речь рядом с каменной.` : "")
    });
    const hasStack = info.constructions.some((c) => c.kind === "stack");
    let anchorText;
    if (u.anchor === "↥") anchorText = "Ушко задаёт верх" + (hasStack ? ": вертикаль читается снизу вверх, от имманентного к трансцендентному." : ".");
    else if (u.anchor === "⟐") anchorText = "Замок задаёт начало строки: читать от замка.";
    else anchorText = "Якоря нет: высказывание вневременно́е, читается в копулятивном модусе.";
    steps.push({ n: 2, title: "Якорь", ids: [], text: anchorText });
    const vNames = info.vertex.map((s) => nameOf(s));
    steps.push({
      n: 3,
      title: "Вершина",
      ids: info.vertex.map((s) => s.id),
      text: info.hypotactic && info.vertex.length ? `Вершина — ${vNames.join(", ")}: синтаксический корень, управляет остальными.` : `Вершины нет: все камни равны — паратаксис${vNames.length ? " (" + vNames.join(", ") + ")" : ""}.`
    });
    const kinds = info.constructions.map((c) => c.kind);
    const geoText = kinds.length ? [...new Set(kinds)].map((k) => MARSHAL[k] ? `уровень текста: ${MARSHAL[k].name} — ${MARSHAL[k].meaning}` : `${GEOMETRIES[k].name} — ${GEOMETRIES[k].construction}`).join("; ") + "." + (info.constructions.some((c) => c.kind === "axial" && c.node.counter) ? " Ось с переменой цветов: хиазм — каждый край читается в огласовке другого." : "") : "Одиночный камень: высказывание из одного слова.";
    steps.push({ n: 4, title: "Геометрия", ids: [], text: cap2(geoText) });
    steps.push({
      n: 5,
      title: "Соединения",
      ids: info.joins.flatMap((j) => [j.left.id, j.right.id]),
      text: info.joins.length ? info.joins.map((j) => `${JOINS[j.op.join].name} (${j.op.join === "=med" ? "=·" + j.op.via + "·" : j.op.join}) — ${JOINS[j.op.join].meaning}`).join("; ") + "." : "Соединений нет: камни соседствуют без скрепы."
    });
    const setTexts = stones.map((r) => {
      const s = r.stone, S = SETTINGS[s.setting];
      let t = `${nameOf(s)} — ${S.name}: ${S.meaning}`;
      if (s.orient.flip === "↓") t += "; перевёрнут — ирония или вопрос";
      if (s.orient.tremble) t += "; дрожит — модус возможного";
      if (s.orient.axis) t += `; повёрнут по оси ${s.orient.axis}`;
      return t;
    });
    steps.push({ n: 6, title: "Оправы и ориентации", ids: stones.map((r) => r.stone.id), text: setTexts.join(". ") + "." });
    const cutTexts = stones.map((r) => {
      const s = r.stone, C2 = CUTS[s.cut], mel = melodyOf(s);
      return `${nameOf(s)} — ${C2.name}: ${C2.pos}` + (C2.aspect !== "—" ? `, ${C2.aspect}` : "") + (mel ? `; мелодия ${MELODIES[mel].melody} (${MELODIES[mel].meaning})` : "");
    });
    steps.push({ n: 7, title: "Огранки и цвета", ids: stones.map((r) => r.stone.id), text: cutTexts.join(". ") + "." });
    const gloss = stones.map((r) => glossStone(r, info, opts2, u));
    const dir = u.anchor === "↥" && hasStack ? "читать снизу вверх" : u.anchor ? "читать от якоря" : "вне времени";
    const frameGloss = `GROUND=${f3.ground}${f3.groundColor ? "[" + f3.groundColor + "]" : ""} → ${G2.gloss} ; METAL=${f3.metal} → ${M.gloss} ; ${dir}`;
    steps.push({ n: 8, title: "Глосс", ids: [], text: gloss.map((g) => g.gloss).join("  ") });
    const prag = pragmatics(u, info, opts2);
    const cadRec = info.stones.find((r) => r.ctx.role === "cadence");
    let idiom = matchIdiom(u);
    let cadence = null;
    if (!idiom && cadRec) {
      const of = cadRec.ctx.of;
      const stripped = Object.assign({}, of);
      delete stripped.cadence;
      const base = matchIdiom({ frame: u.frame, body: stripped });
      if (base) {
        idiom = base;
        cadence = { stone: cadRec.stone, owner: cadenceOwner(cadRec.stone) };
      }
    }
    return { steps, gloss, frameGloss, pragmatics: prag, idiom, cadence, info };
  }
  function cadenceOwner(st2) {
    const m = { RUB: "моя", CAR: "моим словом", SAP: "по закону, ничья лично", PER: "памятная", ALX: "здешняя, сейчас", AQU: "издалека", JET: "траурная" };
    return m[st2.mat] || "«" + (LEX[st2.mat] ? LEX[st2.mat].gloss : st2.mat) + "»";
  }
  function glossStone(rec, info, opts2, u) {
    const s = rec.stone, L2 = lexeme(s, opts2);
    const parts = [L2.gloss];
    let mel = s.color ? MELODIES[s.color].melody : null;
    let chiasm = false;
    if (rec.ctx.axial && rec.ctx.axial.counter) {
      const other = rec.ctx.side === "a" ? rec.ctx.axial.b : rec.ctx.axial.a;
      const os = other && other.type === "stone" ? other : null;
      const om = os && (os.color || LEX[os.mat] && LEX[os.mat].melody);
      if (om) {
        mel = MELODIES[om].melody;
        chiasm = true;
      }
    }
    if (mel) parts[0] += "." + mel;
    parts.push(CUTS[s.cut].gloss);
    parts.push(SETTINGS[s.setting].gloss);
    if (s.orient.flip === "↓") parts.push("ИРОН");
    if (s.orient.tremble) parts.push("ПОТ");
    if (s.orient.axis) parts.push("↺" + s.orient.axis);
    if (chiasm) parts.push("ХИАЗМ");
    if (rec.ctx.role === "inlay") parts.push("ВНУТР");
    const idx = info.stones.indexOf(rec);
    const earlier = info.stones.slice(0, idx).find((r) => r.stone.mat === s.mat && r.ctx.role !== "cadence");
    if (earlier && rec.ctx.role !== "cadence") {
      const rNow = info.effRank.get(s.id) || s.rank || 1, rThen = info.effRank.get(earlier.stone.id) || earlier.stone.rank || 1;
      if (rec.ctx.inRing && !rec.ctx.inRing.open && rNow === rThen) parts.push("ЦИКЛ");
      else if (rNow > rThen) parts.push("АНАФ");
      else parts.push("ИТЕР");
    }
    let g = parts.filter(Boolean).join("-");
    const medJ = info.joins.find((j) => j.op.join === "=med" && containsStone(j.left, s.id));
    if (medJ) g += "=ИНС";
    if (rec.ctx.role === "cadence") g = "+" + g;
    return { id: s.id, notation: s.mat + "." + s.cut, gloss: g, word: L2.tr[0], color: L2.color };
  }
  function containsStone(n, id) {
    if (!n) return false;
    if (n.type === "stone") return n.id === id;
    if (n.type === "seq") return n.items.some((x) => containsStone(x, id));
    if (n.type === "ring") return containsStone(n.seq, id);
    if (n.type === "rosette") return containsStone(n.center, id) || n.rays.some((x) => containsStone(x, id));
    if (n.type === "axial") return [n.a, n.m, n.b].some((x) => containsStone(x, id));
    if (n.type === "pave") return n.stone.id === id;
    return false;
  }
  function pragmatics(u, info, opts2 = {}) {
    const f3 = u.frame, stones = info.stones.filter((r) => r.ctx.role !== "cadence").map((r) => r.stone);
    const G2 = groundOf(f3), M = METALS[f3.metal];
    const persons = /* @__PURE__ */ new Set();
    if (f3.ground === "mirror") persons.add(2);
    for (const s of stones) {
      const mel = melodyOf(s);
      if (mel === "red") persons.add(1);
      if (mel === "blu") persons.add(3);
      if (s.mat === "ALX") persons.add("индексикал");
    }
    let time;
    if (f3.ground === "gold") time = "снято: гномический аорист, вне времени";
    else {
      const t = [];
      if (stones.some((s) => PAST.has(s.mat) || s.cut === "ros" || melodyOf(s) === "brn")) t.push("прошедшее");
      if (stones.some((s) => FUTURE.has(s.mat) || melodyOf(s) === "grn")) t.push("будущее");
      if (stones.some((s) => POSSIBLE.has(s.mat)) || f3.ground === "none") t.push("возможное");
      if (stones.some((s) => ["DIA", "CRY", "WSA", "GOS"].includes(s.mat))) t.push("настоящее вневременно́е");
      time = t.length ? t.join(", ") : "немаркированное";
    }
    let mood = M.mood;
    if (stones.some((s) => s.setting === "ten")) mood += "; спорная, парадоксальная модальность";
    if (f3.ground === "none") mood += "; потенциалис";
    const ill = [];
    if (f3.item) ill.push(ITEMS[f3.item].illoc);
    if (stones.some((s) => s.setting === "ten" && s.orient.flip === "↓")) ill.push("полярный вопрос");
    else if (stones.some((s) => s.orient.flip === "↓")) ill.push("ирония");
    if (info.constructions.some((c) => c.kind === "ringOpen" && c.node.seq.items.some((x) => x.type === "gap"))) ill.push("содержательный вопрос");
    if (u.terminator === "!" || stones.some((s) => LEX[s.mat] && LEX[s.mat].dispersion >= 0.039)) ill.push("восклицание");
    if (stones.some((s) => LEX[s.mat] && LEX[s.mat].luster === "metallic") && stones.some((s) => melodyOf(s) === "red") && stones.some((s) => s.setting === "pra")) ill.push("императив");
    if (!ill.length) ill.push("утверждение");
    const cnt = {};
    for (const s of stones) {
      const l = LEX[s.mat] && LEX[s.mat].luster;
      if (l) cnt[l] = (cnt[l] || 0) + 1;
    }
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
    const register = top ? LUSTER_REGISTER[top[0]] : "—";
    const dcnt = {};
    for (const s of stones) {
      const d = LEX[s.mat] && LEX[s.mat].dialect;
      if (d) dcnt[d] = (dcnt[d] || 0) + 1;
    }
    const dtop = Object.entries(dcnt).sort((a, b) => b[1] - a[1])[0];
    return {
      keeping: f3.case ? CASES[f3.case].meaning : f3.wear ? "носится " + WEAR[f3.wear].name : "носится",
      motto: f3.motto || null,
      text: u.body.type === "marshal" ? MARSHAL[u.body.mode].name + ": " + MARSHAL[u.body.mode].meaning : null,
      persons: [...persons].map((p) => typeof p === "number" ? p + "-е лицо" : p),
      time,
      mood,
      voice: M.voice,
      illocution: ill,
      register,
      dialect: dtop ? DIALECTS[dtop[0]].name + " (" + DIALECTS[dtop[0]].note + ")" : "—",
      world: G2.world
    };
  }
  function nameOf(st2) {
    const e = LEX[st2.mat];
    if (!e) return st2.mat;
    let n = e.name.toLowerCase();
    if (st2.color && e.colors) n += " " + MELODIES[st2.color].name.replace(/ый$/, "ый");
    return n;
  }
  function cap2(s) {
    return s ? s[0].toUpperCase() + s.slice(1) : s;
  }

  // src/core/describe.js
  var JOIN_WORD = { "=": "пайкой", "~": "на цепочке", "-": "на проволоке", "⋈": "на шарнире" };
  function describe(u, info = analyze(u)) {
    const f3 = u.frame;
    const head = [];
    head.push(`${groundOf(f3).describe}, ${METALS[f3.metal].describe}`);
    if (f3.item) head.push(ITEMS[f3.item].name);
    if (f3.wear) head.push("носится " + WEAR[f3.wear].name);
    if (f3.case) head.push(CASES[f3.case].describe);
    if (u.anchor === "↥") head.push("ушком вверх");
    if (u.anchor === "⟐") head.push("от замка");
    let s = head.join("; ") + ". " + cap3(nodeText(u.body, info)) + ".";
    if (u.terminator === "!") s += " Внизу — капля.";
    if (u.terminator === "⟐") s += " В конце — замок.";
    if (f3.motto) s += ` На обороте гравировка: «${f3.motto}».`;
    return s.replace(/\s+/g, " ").replace(/ ,/g, ",");
  }
  function stoneDescribe(st2, info) {
    const e = LEX[st2.mat];
    let t = e ? e.name.toLowerCase() : st2.mat;
    if (st2.color && e && e.colors) t = MELODIES[st2.color].name + " " + t;
    t += " " + CUTS[st2.cut].describe + " " + SETTINGS[st2.setting].describe;
    if (st2.orient.flip === "↓") t += ", перевёрнутый калеттой вверх";
    if (st2.orient.axis) t += `, повёрнутый по оси ${st2.orient.axis}`;
    if (st2.orient.tremble) t += ", на дрожащем штифте";
    if (info && info.vertex && info.vertex.includes(st2) && info.hypotactic) t += " — вершина";
    else if (st2.rank != null) t += ` (ранг ${st2.rank})`;
    return t;
  }
  function nodeText(n, info) {
    let t;
    switch (n.type) {
      case "stone":
        t = stoneDescribe(n, info);
        if (n.inlays && n.inlays.length) t += `; в гнёздах, высверленных в нём, — ${n.inlays.map((g) => stoneDescribe(g, info)).join("; ")}`;
        break;
      case "gap":
        t = "пустой крапан";
        break;
      case "pave":
        t = `поле паве из ${n.n}: ${stoneDescribe(n.stone, info)}`;
        break;
      case "rosette":
        t = `в центре ${nodeText(n.center, info)}; вокруг лучами — ${n.rays.map((r) => nodeText(r, info)).join("; ")}`;
        break;
      case "axial":
        t = `по оси${n.counter ? " с переменой цветов" : ""}: слева ${nodeText(n.a, info)}; в средине ${nodeText(n.m, info)}; справа ${nodeText(n.b, info)}`;
        break;
      case "marshal":
        if (n.mode === "impale") t = `рассечено надвое: слева — ${nodeText(n.parts[0], info)}; справа — ${nodeText(n.parts[1], info)}`;
        else if (n.mode === "quarter") t = `четверочастно: ${n.parts.map((p, k) => `${["в первой", "во второй", "в третьей", "в четвёртой"][k]} четверти — ${nodeText(p, info)}`).join("; ")}`;
        else t = `${nodeText(n.parts[0], info)}; поверх — щиток претензии: ${nodeText(n.parts[1], info)}`;
        break;
      case "ring":
        t = (n.open ? "разомкнутым кольцом: " : "замкнутым кольцом: ") + seqText2(n.seq, info);
        break;
      case "seq": {
        const pre = { line: "в ряд: ", stack: "снизу вверх: ", spiral: "спиралью: " }[n.geo];
        t = n.group ? `(группа ${pre}${seqText2(n, info)}${n.setting ? ", " + SETTINGS[n.setting].describe : ""}${n.rank != null ? ", ранг " + n.rank : ""})` : pre + seqText2(n, info);
        break;
      }
      default:
        t = "";
    }
    if (n.cadence) t += "; и малый каденционный знак — " + stoneDescribe(n.cadence, info);
    return t;
  }
  function seqText2(q, info) {
    let t = nodeText(q.items[0], info);
    q.ops.forEach((op, k) => {
      const next = nodeText(q.items[k + 1], info);
      if (op.kind === "geo") t += "; " + next;
      else if (op.join === "=med") t += `; пайкой через бусину (${LEX[op.via] ? LEX[op.via].name.toLowerCase() : op.via}) — ` + next;
      else t += `; ${JOIN_WORD[op.join]} — ` + next;
    });
    return t;
  }
  function cap3(s) {
    return s ? s[0].toUpperCase() + s.slice(1) : s;
  }

  // src/core/translate.js
  var C = { nom: 0, gen: 1, dat: 2, acc: 3, ins: 4, prep: 5 };
  var GROUND_PREFIX = { gold: "Вечно: ", black: "Втайне: ", none: "Быть может, ", mirror: "Тебе: ", crystal: "О самом себе: ", wood: "Смертно: ", bone: "Смертно: ", nacre: "" };
  var METAL_PREFIX = { Au: "", Ag: "было бы так: ", Pt: "объективно: ", Cu: "", Ni: "неверно, что ", El: "и да и нет: " };
  function translate(u, opts2 = {}) {
    const info = opts2.info || analyze(u);
    const ctx = { info, opts: opts2 };
    let body = T(u.body, "nom", ctx);
    let pre = (u.frame.ground === "enamel" ? groundOf(u.frame).prefix : GROUND_PREFIX[u.frame.ground]) + METAL_PREFIX[u.frame.metal];
    let s = pre ? pre + body : cap4(body);
    s = cap4(s);
    const question = /\?$/.test(s);
    if (!question) s += u.terminator === "!" || u.frame.metal === "Cu" ? "!" : ".";
    if (u.frame.motto) s += ` На обороте: «${u.frame.motto}».`;
    return s.replace(/\s+/g, " ").replace(/ ,/g, ",");
  }
  function word(st2, kase, ctx) {
    const L2 = lexeme(st2, ctx.opts);
    let w = L2.tr[C[kase]];
    if (st2.orient.flip === "↓") w = "«" + w + "»";
    if (st2.orient.tremble) w = "возможное " + w;
    if (LEX[st2.mat] && LEX[st2.mat].service) w = "(служебный " + LEX[st2.mat].name.toLowerCase() + ")";
    return w;
  }
  function T(n, kase, ctx) {
    let t;
    switch (n.type) {
      case "stone":
        t = word(n, kase, ctx);
        if (n.inlays && n.inlays.length) t += ", а внутри — " + listAnd(countSame(n.inlays.map((g) => word(g, "nom", ctx))));
        break;
      case "gap":
        t = "что?";
        break;
      case "pave":
        t = "множество — " + word(n.stone, "nom", ctx);
        break;
      case "rosette":
        t = `${T(n.center, "nom", ctx)} — это ${listAnd(countSame(n.rays.map((r) => T(r, "nom", ctx))))}`;
        break;
      case "axial":
        t = n.counter ? `${T(n.a, "nom", ctx)}, обернувшись подобием ${T(n.b, "gen", ctx)}, и ${T(n.b, "nom", ctx)}, обернувшись подобием ${T(n.a, "gen", ctx)}, примиряются в ${T(n.m, "prep", ctx)}` : `${T(n.a, "nom", ctx)} и ${T(n.b, "nom", ctx)}, примирённые в ${T(n.m, "prep", ctx)}`;
        break;
      case "marshal":
        if (n.mode === "impale") t = `${T(n.parts[0], "nom", ctx)}; и в союзе с этим — ${T(n.parts[1], "nom", ctx)}`;
        else if (n.mode === "quarter") t = `${T(n.parts[0], "nom", ctx)} — наследуя ${T(n.parts[1], "acc", ctx)}, ${T(n.parts[2], "acc", ctx)} и ${T(n.parts[3], "acc", ctx)}`;
        else t = `${T(n.parts[0], "nom", ctx)} — притязая на «${T(n.parts[1], "nom", ctx)}»`;
        break;
      case "ring":
        t = ringText(n, ctx);
        break;
      case "seq":
        t = seqText3(n, kase, ctx);
        break;
      default:
        t = "";
    }
    if (n.cadence) t += " (" + cadWord(n.cadence) + ")";
    return t;
  }
  function cadWord(st2) {
    const m = { RUB: "моё", CAR: "моим словом", SAP: "по закону", PER: "на память", ALX: "здесь и сейчас", AQU: "издалека", JET: "в трауре" };
    return m[st2.mat] || "по-своему";
  }
  function units(q, ctx) {
    const info = ctx.info;
    const eff = q.items.map((it) => info.effRank.get(it.id) || 1);
    const out = q.items.map((it, k) => ({ node: it, k, deps: [], dependentOf: null }));
    q.ops.forEach((op, k) => {
      if (op.kind === "join" && op.join === "-") {
        const L2 = out[k], R2 = out[k + 1];
        if (eff[k + 1] < eff[k]) {
          R2.deps.push(L2);
          L2.dependentOf = R2;
        } else {
          L2.deps.push(R2);
          R2.dependentOf = L2;
        }
      }
    });
    return { out, eff };
  }
  function phrase(u, kase, ctx) {
    let t = T(u.node, kase, ctx);
    for (const d of u.deps) t += " " + T(d.node, "gen", ctx);
    return t;
  }
  function joinWord(op, ctx) {
    if (op.kind === "geo") return ", ";
    switch (op.join) {
      case "~":
        return " или ";
      case "=":
        return " и необходимо ";
      case "⋈":
        return ", хотя ";
      case "=med": {
        const e = LEX[op.via];
        return " — посредством " + (e ? e.tr[C.gen] : op.via) + " — ";
      }
      default:
        return " ";
    }
  }
  function seqText3(q, kase, ctx) {
    const info = ctx.info;
    const { out } = units(q, ctx);
    const visible = out.filter((u) => !u.dependentOf);
    const headIdx = info.seqHead.has(q.id) ? info.seqHead.get(q.id) : null;
    const headUnit = headIdx != null ? out[headIdx] : null;
    const head = headUnit && headUnit.dependentOf ? headUnit.dependentOf : headUnit;
    const sep = (a, b) => {
      const k = b.k - 1;
      const op = q.ops[k];
      return op ? joinWord(op, ctx) : ", ";
    };
    if (q.geo === "stack") {
      if (head) {
        const before = visible.filter((u) => u.k < head.k), after = visible.filter((u) => u.k > head.k);
        let t2 = phrase(head, "nom", ctx);
        const parts = [];
        if (before.length) parts.push("от " + phrase(before[0], "gen", ctx) + (before.length > 1 ? " через " + before.slice(1).map((u) => phrase(u, "acc", ctx)).join(", ") : ""));
        if (after.length) parts.push("к " + listAnd(after.map((u) => phrase(u, "dat", ctx))));
        const med = medNote(q, head, before, after, ctx);
        return t2 + (parts.length ? " — " + parts.join(" ") : "") + med;
      }
      if (visible.length === 1) return phrase(visible[0], kase, ctx);
      const first = visible[0], last = visible[visible.length - 1], mid = visible.slice(1, -1);
      return "от " + phrase(first, "gen", ctx) + (mid.length ? " через " + mid.map((u) => phrase(u, "acc", ctx)).join(", ") : "") + " к " + phrase(last, "dat", ctx);
    }
    if (q.geo === "spiral") {
      if (head) {
        const others = visible.filter((u) => u !== head);
        return phrase(head, kase, ctx) + (others.length ? ", а спиралью за ним — " + others.map((u) => phrase(u, "nom", ctx)).join(", ") : "");
      }
      let t2 = "";
      for (let k = 1; k < visible.length; k++) t2 += (k > 1 ? ", " : "") + "из " + phrase(visible[k - 1], "gen", ctx) + " — " + phrase(visible[k], "nom", ctx);
      return t2 || phrase(visible[0], kase, ctx);
    }
    if (head && visible.length > 1) {
      const others = visible.filter((u) => u !== head);
      return phrase(head, kase, ctx) + ": " + others.map((u) => phrase(u, "nom", ctx)).join(", ");
    }
    let t = phrase(visible[0], kase, ctx);
    for (let k = 1; k < visible.length; k++) t += sep(visible[k - 1], visible[k]) + phrase(visible[k], kase, ctx);
    return t;
  }
  function medNote(q, head, before, after, ctx) {
    const j = q.ops.find((o) => o.kind === "join" && o.join === "=med");
    if (!j) return "";
    const e = LEX[j.via];
    return ", посредством " + (e ? e.tr[C.gen] : j.via);
  }
  function ringText(r, ctx) {
    const items = r.seq.items;
    if (r.open) {
      const parts = items.map((it) => it.type === "gap" ? "…" : T(it, "nom", ctx));
      const gi = items.findIndex((it) => it.type === "gap");
      if (gi >= 0) {
        const L2 = items[gi - 1], R2 = items[gi + 1];
        const between = [L2, R2].filter((x) => x && x.type !== "gap").map((x) => T(x, "ins", ctx));
        return parts.filter((p) => p !== "…").join(", ") + (between.length === 2 ? ` — а что между ${between[0]} и ${between[1]}?` : " — а что ещё?");
      }
      return parts.join(", ") + " — и круг не замкнут";
    }
    if (items.length === 1) return T(items[0], "nom", ctx) + " в замкнутом круге";
    const firstMat = items[0].type === "stone" ? items[0].mat : null;
    const lastMat = items[items.length - 1].type === "stone" ? items[items.length - 1].mat : null;
    let t = "";
    const n = firstMat && firstMat === lastMat ? items.length - 1 : items.length;
    for (let k = 1; k < n; k++) t += (k > 1 ? ", " : "") + "из " + T(items[k - 1], "gen", ctx) + " — " + T(items[k], "nom", ctx);
    if (firstMat && firstMat === lastMat) t += ", и вновь " + T(items[items.length - 1], "nom", ctx);
    else t += ", и из " + T(items[items.length - 1], "gen", ctx) + " — снова " + T(items[0], "nom", ctx);
    return t;
  }
  function countSame(words) {
    const out = [];
    for (const w of words) {
      const last = out[out.length - 1];
      if (last && last.w === w) last.n++;
      else out.push({ w, n: 1 });
    }
    const ADV = { 2: "дважды", 3: "трижды", 4: "четырежды", 5: "пятикратно", 6: "шестикратно", 7: "семикратно", 8: "восьмикратно" };
    return out.map((x) => x.n > 1 ? (ADV[x.n] || x.n + " раз") + " " + x.w : x.w);
  }
  function listAnd(a) {
    return a.length <= 1 ? a[0] || "" : a.slice(0, -1).join(", ") + " и " + a[a.length - 1];
  }
  function cap4(s) {
    return s ? s[0].toUpperCase() + s.slice(1) : s;
  }

  // src/core/index.js
  function processText(text, opts2 = {}) {
    const { ast, errors } = parse(text);
    if (!ast) return { ast: null, errors, issues: [], reading: null, description: "", translation: "", canonical: "" };
    return processAst(ast, opts2);
  }
  function processAst(ast, opts2 = {}) {
    const info = analyze(ast);
    const issues = validate(ast, info);
    const reading = read(ast, Object.assign({}, opts2, { info }));
    return {
      ast,
      errors: [],
      issues,
      reading,
      info,
      description: describe(ast, info),
      translation: translate(ast, Object.assign({}, opts2, { info })),
      canonical: serialize(ast)
    };
  }

  // src/core/edit.js
  function clone(u) {
    return JSON.parse(JSON.stringify(u));
  }
  function find(u, id) {
    let hit = null;
    const visit = (n, parent, key, index) => {
      if (!n || hit) return;
      if (n.id === id) {
        hit = { node: n, parent, key, index };
        return;
      }
      if (n.cadence) visit(n.cadence, n, "cadence", null);
      if (n.inlays) n.inlays.forEach((x, i) => visit(x, n, "inlays", i));
      switch (n.type) {
        case "seq":
          n.items.forEach((x, i) => visit(x, n, "items", i));
          break;
        case "ring":
          visit(n.seq, n, "seq", null);
          break;
        case "rosette":
          visit(n.center, n, "center", null);
          n.rays.forEach((x, i) => visit(x, n, "rays", i));
          break;
        case "axial":
          visit(n.a, n, "a", null);
          visit(n.m, n, "m", null);
          visit(n.b, n, "b", null);
          break;
        case "pave":
          visit(n.stone, n, "stone", null);
          break;
        case "marshal":
          n.parts.forEach((x, i) => visit(x, n, "parts", i));
          break;
      }
    };
    visit(u.body, u, "body", null);
    return hit;
  }
  function setChild(parent, key, index, value) {
    if (index != null) parent[key][index] = value;
    else parent[key] = value;
  }
  function makeStone(mat, over = {}) {
    const e = LEX[mat];
    return Object.assign({
      type: "stone",
      id: newId(),
      mat,
      color: e && e.colors ? e.colors[0] : null,
      cut: e ? e.defaultCut : "cab",
      orient: { flip: "↑", axis: null, tremble: false },
      setting: "bez",
      rank: null
    }, over);
  }
  function setMaterial(u, id, mat) {
    const v = clone(u), h = find(v, id);
    if (!h || h.node.type !== "stone") return v;
    const st2 = h.node, e = LEX[mat];
    st2.mat = mat;
    if (e) {
      if (!e.cuts.includes(st2.cut)) st2.cut = e.defaultCut;
      if (e.colors) {
        if (!e.colors.includes(st2.color)) st2.color = e.colors[0];
      } else st2.color = null;
      if (st2.orient.axis && (!e.pleo || !e.pleo[st2.orient.axis])) st2.orient.axis = null;
    }
    return v;
  }
  function setStone(u, id, patch) {
    const v = clone(u), h = find(v, id);
    if (!h) return v;
    const st2 = h.node.type === "pave" ? h.node.stone : h.node;
    for (const k of Object.keys(patch)) {
      if (k === "orient") st2.orient = Object.assign({}, st2.orient, patch.orient);
      else st2[k] = patch[k];
    }
    return v;
  }
  function setNode(u, id, patch) {
    const v = clone(u), h = find(v, id);
    if (h) Object.assign(h.node, patch);
    return v;
  }
  function setFrame(u, patch) {
    const v = clone(u);
    Object.assign(v.frame, patch);
    return v;
  }
  function setAnchor(u, anchor) {
    const v = clone(u);
    v.anchor = anchor || null;
    return v;
  }
  function setTerminator(u, t) {
    const v = clone(u);
    v.terminator = t || null;
    return v;
  }
  function setGeo(u, seqId, geo) {
    const v = clone(u), h = find(v, seqId);
    if (!h || h.node.type !== "seq") return v;
    h.node.geo = geo;
    return v;
  }
  function setOp(u, seqId, k, op) {
    const v = clone(u), h = find(v, seqId);
    const q = h && (h.node.type === "seq" ? h.node : h.node.type === "ring" ? h.node.seq : null);
    if (!q || !q.ops[k]) return v;
    q.ops[k] = op;
    return v;
  }
  function insertAfter(u, id, node2, op = { kind: "geo", geo: "line" }) {
    const v = clone(u);
    const h = id ? find(v, id) : null;
    if (!h) {
      return appendTop(v, node2, op);
    }
    if (h.key === "items") {
      h.parent.items.splice(h.index + 1, 0, node2);
      h.parent.ops.splice(h.index, 0, opFor(h.parent, op));
      return v;
    }
    if (h.key === "cadence") return v;
    if (h.key === "inlays") {
      if (node2.type !== "stone") return v;
      if (!["flu", "bez", "pra"].includes(node2.setting)) node2.setting = "flu";
      h.parent.inlays.splice(h.index + 1, 0, node2);
      return v;
    }
    const seq = { type: "seq", id: newId(), geo: "line", items: [h.node, node2], ops: [opFor({ geo: "line" }, op)], setting: null, rank: null, group: h.key !== "body" };
    setChild(h.parent, h.key, h.index, seq);
    return v;
  }
  function opFor(seq, op) {
    return op.kind === "geo" ? { kind: "geo", geo: seq.geo || "line" } : op;
  }
  function appendTop(v, node2, op) {
    const b = v.body;
    if (b.type === "seq" && !b.group) {
      b.items.push(node2);
      b.ops.push(opFor(b, op));
      return v;
    }
    if (b.type === "ring") {
      b.seq.items.push(node2);
      b.seq.ops.push({ kind: "geo", geo: "line" });
      return v;
    }
    if (b.type === "rosette") {
      b.rays.push(node2);
      return v;
    }
    v.body = { type: "seq", id: newId(), geo: "line", items: [b, node2], ops: [opFor({ geo: "line" }, op)], setting: null, rank: null, group: false };
    return v;
  }
  function remove(u, id) {
    const v = clone(u), h = find(v, id);
    if (!h) return v;
    const { parent, key, index } = h;
    if (key === "cadence") {
      delete parent.cadence;
      return v;
    }
    if (key === "inlays") {
      parent.inlays.splice(index, 1);
      if (!parent.inlays.length) delete parent.inlays;
      return v;
    }
    if (key === "body") return v;
    if (key === "stone") return remove(v, parent.id);
    if (key === "items") {
      parent.items.splice(index, 1);
      parent.ops.splice(Math.max(0, index - 1), 1);
      if (parent.items.length === 0) return remove(v, parent.id);
      if (parent.items.length === 1 && !parent.group) replace(v, parent.id, parent.items[0]);
      return v;
    }
    if (key === "rays") {
      parent.rays.splice(index, 1);
      if (!parent.rays.length) replace(v, parent.id, parent.center);
      return v;
    }
    if (key === "center") {
      replace(v, parent.id, parent.rays.length === 1 ? parent.rays[0] : lineOf(parent.rays));
      return v;
    }
    if (key === "a" || key === "b" || key === "m") {
      const rest = ["a", "m", "b"].filter((k) => k !== key).map((k) => parent[k]);
      replace(v, parent.id, lineOf(rest));
      return v;
    }
    if (key === "seq") return remove(v, parent.id);
    if (key === "parts") {
      parent.parts.splice(index, 1);
      if (parent.parts.length === 1 || parent.mode !== "quarter") replace(v, parent.id, parent.parts[0]);
      return v;
    }
    return v;
  }
  function lineOf(nodes) {
    return { type: "seq", id: newId(), geo: "line", items: nodes, ops: nodes.slice(1).map(() => ({ kind: "geo", geo: "line" })), setting: null, rank: null, group: true };
  }
  function replace(v, id, node2) {
    const h = find(v, id);
    if (!h) return;
    if (h.node.cadence && !node2.cadence) node2.cadence = h.node.cadence;
    setChild(h.parent, h.key, h.index, node2);
    if (h.key === "body" && node2.type === "seq") node2.group = false;
  }
  function addInlay(u, id, mat = "CRY") {
    const v = clone(u), h = find(v, id);
    if (!h || h.node.type !== "stone" || h.key === "inlays" || h.key === "cadence") return v;
    const host = h.node;
    const g = makeStone(mat, { setting: "flu", cut: LEX[mat] && LEX[mat].cuts.includes("bri") ? "bri" : LEX[mat] ? LEX[mat].defaultCut : "cab", rank: null });
    host.inlays = (host.inlays || []).concat([g]);
    return v;
  }
  function wrap(u, id, kind) {
    const v = clone(u), h = find(v, id);
    if (!h || h.key === "inlays" || h.key === "cadence") return v;
    const n = h.node;
    const copy = () => {
      const c = clone(n);
      renew(c);
      return c;
    };
    let w;
    switch (kind) {
      case "group":
        w = { type: "seq", id: newId(), geo: "line", items: [n], ops: [], setting: null, rank: null, group: true };
        break;
      case "ring":
        w = { type: "ring", id: newId(), open: false, seq: { type: "seq", id: newId(), geo: "line", items: [n], ops: [], setting: null, rank: null, group: false } };
        break;
      case "ringOpen":
        w = { type: "ring", id: newId(), open: true, seq: { type: "seq", id: newId(), geo: "line", items: [n, { type: "gap", id: newId() }], ops: [{ kind: "geo", geo: "line" }], setting: null, rank: null, group: false } };
        break;
      case "rosette": {
        const ray = copy();
        if (ray.type === "stone") ray.rank = 2;
        w = { type: "rosette", id: newId(), center: n, rays: [ray] };
        if (n.type === "stone" && n.rank == null) n.rank = 1;
        break;
      }
      case "axial":
        w = { type: "axial", id: newId(), a: copy(), m: n, b: copy() };
        break;
      case "pave":
        if (n.type !== "stone") return v;
        w = { type: "pave", id: newId(), stone: n, n: 7 };
        break;
      default:
        return v;
    }
    setChild(h.parent, h.key, h.index, w);
    return v;
  }
  function marshal(u, mode2) {
    const v = clone(u);
    let b = v.body;
    if (b.type === "marshal") b = b.parts[0];
    const copy = () => {
      const c = clone(b);
      renew(c);
      return c;
    };
    const parts = mode2 === "quarter" ? [b, copy(), copy(), copy()] : [b, copy()];
    v.body = { type: "marshal", id: newId(), mode: mode2, parts };
    return v;
  }
  function unmarshal(u) {
    const v = clone(u);
    if (v.body.type === "marshal") v.body = v.body.parts[0];
    return v;
  }
  function setPaveCount(u, id, count) {
    return setNode(u, id, { n: Math.max(2, Math.min(60, count | 0)) });
  }
  function addCadence(u, id, mat = "RUB") {
    const v = clone(u), h = find(v, id);
    if (!h) return v;
    const target = h.key === "body" ? h.node : h.parent && h.parent.type !== "utterance" ? topOf(v, h) : h.node;
    target.cadence = makeStone(mat, { setting: "flu", cut: LEX[mat] && LEX[mat].cuts.includes("cab") ? "cab" : LEX[mat].defaultCut, rank: 9 });
    return v;
  }
  function topOf(v, h) {
    return v.body;
  }
  function addGap(u, ringId) {
    const v = clone(u), h = find(v, ringId);
    if (!h || h.node.type !== "ring" || !h.node.open) return v;
    h.node.seq.items.push({ type: "gap", id: newId() });
    h.node.seq.ops.push({ kind: "geo", geo: "line" });
    return v;
  }
  function fillGap(u, gapId, mat) {
    const v = clone(u), h = find(v, gapId);
    if (!h || h.node.type !== "gap") return v;
    setChild(h.parent, h.key, h.index, makeStone(mat));
    return v;
  }
  function move(u, id, dir) {
    const v = clone(u), h = find(v, id);
    if (!h) return v;
    const arr = h.key === "items" ? h.parent.items : h.key === "rays" ? h.parent.rays : h.key === "inlays" ? h.parent.inlays : null;
    if (!arr) return v;
    const j = h.index + dir;
    if (j < 0 || j >= arr.length) return v;
    [arr[h.index], arr[j]] = [arr[j], arr[h.index]];
    return v;
  }
  function renew(n) {
    if (!n || typeof n !== "object") return;
    if (n.id) n.id = newId();
    for (const k of Object.keys(n)) if (n[k] && typeof n[k] === "object") {
      if (Array.isArray(n[k])) n[k].forEach(renew);
      else renew(n[k]);
    }
  }
  function duplicate(u, id) {
    const h = find(u, id);
    if (!h) return u;
    const c = clone(h.node);
    renew(c);
    delete c.cadence;
    return insertAfter(u, id, c);
  }
  function ancestors(u, id) {
    const chain2 = [];
    let cur = find(u, id);
    while (cur && cur.parent && cur.parent.type !== "utterance") {
      chain2.push(cur.parent);
      cur = find(u, cur.parent.id);
    }
    return chain2;
  }

  // src/core/layout.js
  var R0 = 40;
  var GAP = 14;
  var PHI = 0.618;
  var PLATE_M = 24;
  function hangPoints(L2, ground) {
    const bb = L2.bbox, cx2 = (bb.x0 + bb.x1) / 2, cy2 = (bb.y0 + bb.y1) / 2;
    if (ground && ground !== "none" || !L2.stones.length) {
      const m = ground && ground !== "none" ? PLATE_M : 0;
      return { top: { x: cx2, y: bb.y0 - m }, bottom: { x: cx2, y: bb.y1 + m }, left: { x: bb.x0 - m, y: cy2 }, right: { x: bb.x1 + m, y: cy2 }, onPlate: m > 0 };
    }
    const pick2 = (score2) => L2.stones.reduce((b2, s) => {
      if (!b2) return s;
      const d = score2(s) - score2(b2);
      return d < -0.5 || Math.abs(d) <= 0.5 && Math.abs(s.x - cx2) < Math.abs(b2.x - cx2) - 0.5 ? s : b2;
    }, null);
    const t = pick2((s) => s.y - s.r), b = pick2((s) => -(s.y + s.r)), l = pick2((s) => s.x - s.r), r = pick2((s) => -(s.x + s.r));
    const e = 1.08;
    return { top: { x: t.x, y: t.y - t.r * e }, bottom: { x: b.x, y: b.y + b.r * e }, left: { x: l.x - l.r * e, y: l.y }, right: { x: r.x + r.r * e, y: r.y }, onPlate: false };
  }
  function rankScale(rank) {
    return Math.max(0.3, Math.pow(PHI, Math.max(0, (rank || 1) - 1)) * (rank > 1 ? 0.92 : 1));
  }
  function layout(u, info = analyze(u)) {
    const L2 = { stones: [], gaps: [], joins: [], groups: [], rings: [], paves: [], dividers: [], insets: [], counters: [] };
    const res = place(u.body, 1, info, L2, 0);
    shift(res, -cx(res.bbox), -cy(res.bbox));
    L2.bbox = res.bbox;
    pinJoins(L2);
    return L2;
  }
  function stonesOf(p) {
    return p.st ? [p] : (p.members || []).filter((m) => m.st);
  }
  function pinJoins(L2) {
    for (const j of L2.joins) {
      const pair = j.__pair || j.refs;
      if (!pair) continue;
      const A = stonesOf(pair[0]), B = stonesOf(pair[1]);
      let best = null, bd = Infinity;
      for (const a2 of A) for (const b2 of B) {
        if (a2 === b2) continue;
        const d = Math.hypot(b2.x - a2.x, b2.y - a2.y) - a2.r - b2.r;
        if (d < bd) {
          bd = d;
          best = [a2, b2];
        }
      }
      if (!best) continue;
      const [a, b] = best, l = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / l, uy = (b.y - a.y) / l;
      j.x1 = a.x + ux * a.r;
      j.y1 = a.y + uy * a.r;
      j.x2 = b.x - ux * b.r;
      j.y2 = b.y - uy * b.r;
      j.sa = a;
      j.sb = b;
    }
  }
  function placeInlays(n, o, info, L2, out) {
    const gs = n.inlays.map((g) => ({ g, rank: info.effRank.get(g.id) || g.rank || o.rank + 1 }));
    const top = Math.min(...gs.map((x) => x.rank));
    const centre = gs.filter((x) => x.rank === top).length === 1 && gs.length > 1 ? gs.find((x) => x.rank === top) : gs.length === 1 ? gs[0] : null;
    const ring2 = gs.filter((x) => x !== centre);
    const scaleOf = (rk) => Math.min(1, rankScale(rk) / rankScale(o.rank));
    if (centre) {
      const s = { st: centre.g, x: 0, y: 0, r: o.r * 0.26 * Math.max(0.6, scaleOf(centre.rank) / scaleOf(top)), rank: centre.rank, inlayOf: o };
      L2.stones.push(s);
      out.members.push(s);
    }
    ring2.forEach((x, k) => {
      const a = -Math.PI / 2 + k * 2 * Math.PI / ring2.length;
      const rr = o.r * (centre ? 0.5 : ring2.length > 1 ? 0.42 : 0);
      const s = { st: x.g, x: Math.cos(a) * rr, y: Math.sin(a) * rr, r: o.r * (centre ? 0.15 : 0.2) * Math.max(0.6, Math.min(1.4, scaleOf(x.rank) / scaleOf(top))), rank: x.rank, inlayOf: o };
      L2.stones.push(s);
      out.members.push(s);
    });
  }
  function place(n, scale, info, L2, depth) {
    switch (n.type) {
      case "stone": {
        const rank = info.effRank.get(n.id) || n.rank || 1;
        const r = R0 * scale;
        const o = { st: n, x: 0, y: 0, r, rank };
        L2.stones.push(o);
        const out = { bbox: { x0: -r, y0: -r, x1: r, y1: r }, members: [o], anchor: o };
        if (n.inlays && n.inlays.length) placeInlays(n, o, info, L2, out);
        return withCadence(n, out, scale, info, L2, depth);
      }
      case "gap": {
        const o = { id: n.id, x: 0, y: 0, r: R0 * scale * 0.8 };
        L2.gaps.push(o);
        return { bbox: { x0: -o.r, y0: -o.r, x1: o.r, y1: o.r }, members: [o], anchor: o };
      }
      case "pave": {
        const r = R0 * scale * 0.34;
        const cells = hexCells(n.n, r * 2.15);
        const objs = cells.map(([x, y], k) => ({ st: n.stone, x, y, r, rank: n.stone.rank || 1, paveIndex: k, pave: n }));
        L2.stones.push(...objs);
        const ext = Math.max(...cells.map(([x, y]) => Math.hypot(x, y))) + r;
        const frame = { node: n, x: 0, y: 0, r: ext + 6 };
        L2.paves.push(frame);
        const out = { bbox: { x0: -ext, y0: -ext, x1: ext, y1: ext }, members: objs.concat([frame]), anchor: { x: 0, y: 0, r: ext } };
        return withCadence(n, out, scale, info, L2, depth);
      }
      case "rosette": {
        const c = place(n.center, scale, info, L2, depth + 1);
        const rankOf = (ray) => info.effRank.get(ray.id) || ownRankOf(ray) || 2;
        const rays = n.rays.map((ray) => place(ray, scale * rankScale(rankOf(ray)), info, L2, depth + 1));
        const rc = half(c.bbox);
        const orbitRanks = [...new Set(n.rays.map(rankOf))];
        let inner = rc + GAP * 1.6, R2 = 0, ext = rc;
        const orbits = orbitRanks.map((rk) => ({ rk, idx: n.rays.map((r, i) => rankOf(r) === rk ? i : -1).filter((i) => i >= 0) }));
        orbits.forEach((ob, oi) => {
          const k = ob.idx.length;
          const rmax = Math.max(...ob.idx.map((i) => half(rays[i].bbox)));
          const Ro = Math.max(inner + rmax, k > 1 ? (rmax * 2 + GAP) / (2 * Math.sin(Math.PI / k)) : 0);
          ob.R = Ro;
          ob.k = k;
          inner = Ro + rmax + GAP * 1.4;
          ext = Math.max(ext, Ro + rmax);
          R2 = Ro;
        });
        let base = null;
        for (let oi = orbits.length - 1; oi >= 0; oi--) {
          const ob = orbits[oi];
          const step2 = 2 * Math.PI / ob.k;
          const start2 = base == null ? -Math.PI / 2 - (ob.k % 2 === 0 ? Math.PI / ob.k : 0) : base + Math.PI / ob.k;
          base = start2;
          ob.idx.forEach((ri, j) => {
            const a = start2 + j * step2;
            shift(rays[ri], Math.cos(a) * ob.R - cx(rays[ri].bbox), Math.sin(a) * ob.R - cy(rays[ri].bbox));
            for (const m of rays[ri].members) if (m.st && m.st.cut === "raw") m.rot = a * 180 / Math.PI + 90;
          });
        }
        shift(c, -cx(c.bbox), -cy(c.bbox));
        const out = { bbox: { x0: -ext, y0: -ext, x1: ext, y1: ext }, members: c.members.concat(...rays.map((x) => x.members)), anchor: c.anchor };
        L2.rings.push({ kind: "rosette", node: n, x: 0, y: 0, R: R2, member: out });
        out.members.push(L2.rings[L2.rings.length - 1]);
        return withCadence(n, out, scale, info, L2, depth);
      }
      case "axial": {
        const parts = [n.a, n.m, n.b].map((p) => place(p, scale * (p === n.m ? 1 : 0.85), info, L2, depth + 1));
        const w = parts.map((p) => p.bbox.x1 - p.bbox.x0);
        const half0 = Math.max(w[0], w[2]);
        const xs = [-(w[1] / 2 + GAP * 1.6 + half0 / 2), 0, w[1] / 2 + GAP * 1.6 + half0 / 2];
        parts.forEach((p, i) => shift(p, xs[i] - cx(p.bbox), -cy(p.bbox)));
        for (let i = 0; i < 2; i++) {
          const j = Object.assign({ op: { kind: "axis" } }, edgeLine(parts[i], parts[i + 1]));
          L2.joins.push(j);
          parts[i].members.push(j);
          j.__pair = [parts[i], parts[i + 1]];
        }
        if (n.counter) {
          const k = { x1: cx(parts[0].bbox), y1: parts[0].bbox.y0 - 6, x2: cx(parts[2].bbox), y2: parts[2].bbox.y0 - 6, peak: Math.min(parts[0].bbox.y0, parts[1].bbox.y0, parts[2].bbox.y0) - 26 };
          L2.counters.push(k);
          parts[0].members.push(k);
        }
        const out = merge(parts);
        if (n.counter) out.bbox.y0 = Math.min(out.bbox.y0, L2.counters[L2.counters.length - 1].peak - 16);
        out.anchor = parts[1].anchor;
        return withCadence(n, out, scale, info, L2, depth);
      }
      case "marshal": {
        const parts = n.parts.map((p, k) => place(p, n.mode === "pretence" && k === 1 ? scale * 0.5 : scale, info, L2, depth + 1));
        if (n.mode === "impale") {
          const g = GAP * 3;
          shift(parts[0], -parts[0].bbox.x1 - g / 2, -cy(parts[0].bbox));
          shift(parts[1], -parts[1].bbox.x0 + g / 2, -cy(parts[1].bbox));
          const h = Math.max(parts[0].bbox.y1 - parts[0].bbox.y0, parts[1].bbox.y1 - parts[1].bbox.y0) / 2 + GAP;
          const d = { x1: 0, y1: -h, x2: 0, y2: h };
          L2.dividers.push(d);
        } else if (n.mode === "quarter") {
          const w = Math.max(...parts.map((p) => p.bbox.x1 - p.bbox.x0)) + GAP * 3, h = Math.max(...parts.map((p) => p.bbox.y1 - p.bbox.y0)) + GAP * 3;
          parts.forEach((p, k) => shift(p, (k % 2 ? w / 2 : -w / 2) - cx(p.bbox), (k < 2 ? -h / 2 : h / 2) - cy(p.bbox)));
          L2.dividers.push({ x1: 0, y1: -h, x2: 0, y2: h }, { x1: -w, y1: 0, x2: w, y2: 0 });
        } else {
          shift(parts[0], -cx(parts[0].bbox), -cy(parts[0].bbox));
          const ih = parts[1].bbox.y1 - parts[1].bbox.y0;
          shift(parts[1], -cx(parts[1].bbox), parts[0].bbox.y1 - ih * 0.35 - cy(parts[1].bbox));
          const ins = { node: n.parts[1], bbox: Object.assign({}, parts[1].bbox), x: 0, y: 0 };
          L2.insets.push(ins);
          parts[1].members.push(ins);
        }
        const out = merge(parts);
        out.anchor = parts[0].anchor;
        return out;
      }
      case "ring": {
        const items = n.seq.items.map((it) => place(it, scale * rankScale(info.effRank.get(it.id) || 1) / rankScale(minRank(n.seq, info)), info, L2, depth + 1));
        const sizes = items.map((it) => half(it.bbox));
        const circ = sizes.reduce((s, x) => s + 2.3 * x + GAP * 1.6, 0);
        const span = n.open ? Math.PI * 2 * (300 / 360) : Math.PI * 2;
        const R2 = Math.max(R0 * scale * 1.2, circ / span);
        const k = items.length;
        const step2 = n.open ? span / Math.max(1, k - 1) : span / k;
        const start2 = n.open ? -Math.PI / 2 - span / 2 + Math.PI : -Math.PI / 2;
        items.forEach((it, i) => {
          const a = start2 + i * step2;
          shift(it, Math.cos(a) * R2 - cx(it.bbox), Math.sin(a) * R2 - cy(it.bbox));
        });
        for (let i = 0; i < k - 1; i++) pushJoin(L2, n.seq.ops[i], items[i], items[i + 1], "ring", n.seq.id, i);
        if (!n.open && k > 2) {
          const j = Object.assign({ op: { kind: "ringclose" } }, edgeLine(items[k - 1], items[0]));
          L2.joins.push(j);
          items[k - 1].members.push(j);
          j.__pair = [items[k - 1], items[0]];
        }
        const ext = R2 + Math.max(...sizes);
        const ring2 = { kind: n.open ? "ringOpen" : "ring", node: n, x: 0, y: 0, R: R2, span, start: start2 };
        L2.rings.push(ring2);
        const out = { bbox: { x0: -ext, y0: -ext, x1: ext, y1: ext }, members: [].concat(...items.map((x) => x.members), [ring2]), anchor: { x: 0, y: 0, r: ext } };
        return withCadence(n, out, scale, info, L2, depth);
      }
      case "seq": {
        const mr = rankScale(minRank(n, info));
        const inner = n.items.map((it) => place(it, scale * rankScale(info.effRank.get(it.id) || 1) / mr, info, L2, depth + 1));
        if (n.geo === "stack") {
          let y = 0;
          inner.forEach((it, i) => {
            const h2 = it.bbox.y1 - it.bbox.y0;
            shift(it, -cx(it.bbox), y - it.bbox.y1);
            y -= h2 + GAP;
          });
        } else if (n.geo === "spiral") {
          let theta = 0;
          const a = R0 * scale * 0.55;
          let prev = null;
          inner.forEach((it, i) => {
            if (i === 0) {
              shift(it, -cx(it.bbox), -cy(it.bbox));
              prev = it;
              return;
            }
            const need = half(prev.bbox) + half(it.bbox) + GAP;
            let x, y, guard = 0;
            do {
              theta += 0.08;
              const r = a * (1.6 + theta);
              x = Math.cos(theta - Math.PI / 2) * r;
              y = Math.sin(theta - Math.PI / 2) * r;
              guard++;
            } while (Math.hypot(x - cx(prev.bbox), y - cy(prev.bbox)) < need && guard < 2e3);
            shift(it, x - cx(it.bbox), y - cy(it.bbox));
            prev = it;
          });
        } else {
          let x = 0;
          inner.forEach((it) => {
            const w = it.bbox.x1 - it.bbox.x0;
            shift(it, x - it.bbox.x0, -cy(it.bbox));
            x += w + GAP;
          });
        }
        for (let i = 0; i < inner.length - 1; i++) pushJoin(L2, n.ops[i], inner[i], inner[i + 1], n.geo, n.id, i);
        const out = merge(inner);
        const h = info.seqHead.get(n.id);
        out.anchor = h != null ? inner[h].anchor : inner[0].anchor;
        if (n.group) {
          const g = { node: n, bbox: Object.assign({}, out.bbox), x: 0, y: 0 };
          L2.groups.push(g);
          out.members.push(g);
        }
        return withCadence(n, out, scale, info, L2, depth);
      }
    }
    return { bbox: { x0: 0, y0: 0, x1: 0, y1: 0 }, members: [], anchor: { x: 0, y: 0, r: 0 } };
  }
  function withCadence(n, out, scale, info, L2, depth) {
    if (!n.cadence) return out;
    const r = R0 * scale * 0.28;
    const o = { st: n.cadence, x: out.bbox.x1 + r * 0.2, y: out.bbox.y1 + r * 0.2, r, rank: 9, cadence: true };
    L2.stones.push(o);
    L2.joins.push({ op: { kind: "join", join: "-" }, x1: out.bbox.x1 - r * 0.6, y1: out.bbox.y1 - r * 0.6, x2: o.x - r * 0.7, y2: o.y - r * 0.7, refs: [out, o] });
    const j = L2.joins[L2.joins.length - 1];
    out.members.push(o, j);
    out.bbox = { x0: out.bbox.x0, y0: out.bbox.y0, x1: o.x + r, y1: o.y + r };
    return out;
  }
  function pushJoin(L2, op, A, B, geo, seqId, k) {
    if (!op) return;
    const line = edgeLine(A, B);
    const j = Object.assign({ op, geo, seqId, k }, line);
    L2.joins.push(j);
    A.members.push(j);
    j.__pair = [A, B];
  }
  function ownRankOf(n) {
    return n.rank != null ? n.rank : n.type === "stone" ? n.rank : null;
  }
  function minRank(q, info) {
    const rs = q.items.filter((x) => x.type !== "gap").map((it) => info.effRank.get(it.id) || 1);
    return rs.length ? Math.min(...rs) : 1;
  }
  function edgeLine(A, B) {
    const a = A.anchor, b = B.anchor;
    const ax = cx(A.bbox), ay = cy(A.bbox), bx = cx(B.bbox), by = cy(B.bbox);
    const d = Math.hypot(bx - ax, by - ay) || 1;
    const ux = (bx - ax) / d, uy = (by - ay) / d;
    const ra = rayExit(A.bbox, ux, uy), rb = rayExit(B.bbox, -ux, -uy);
    return { x1: ax + ux * ra, y1: ay + uy * ra, x2: bx - ux * rb, y2: by - uy * rb };
  }
  function rayExit(b, ux, uy) {
    const hw = (b.x1 - b.x0) / 2, hh = (b.y1 - b.y0) / 2;
    const tx = Math.abs(ux) > 1e-6 ? hw / Math.abs(ux) : Infinity;
    const ty = Math.abs(uy) > 1e-6 ? hh / Math.abs(uy) : Infinity;
    return Math.min(tx, ty, Math.hypot(hw, hh)) * (Math.min(hw, hh) / Math.max(hw, hh) > 0.8 ? 0.98 : 1);
  }
  function hexCells(n, d) {
    const out = [[0, 0]];
    for (let ring2 = 1; out.length < n; ring2++) {
      for (let side = 0; side < 6 && out.length < n; side++) {
        for (let k = 0; k < ring2 && out.length < n; k++) {
          const a0 = Math.PI / 3 * side, a1 = Math.PI / 3 * (side + 1);
          const x0 = Math.cos(a0) * ring2 * d, y0 = Math.sin(a0) * ring2 * d;
          const x1 = Math.cos(a1) * ring2 * d, y1 = Math.sin(a1) * ring2 * d;
          out.push([x0 + (x1 - x0) * k / ring2, y0 + (y1 - y0) * k / ring2]);
        }
      }
    }
    return out;
  }
  function merge(parts) {
    const bb = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (const p of parts) {
      bb.x0 = Math.min(bb.x0, p.bbox.x0);
      bb.y0 = Math.min(bb.y0, p.bbox.y0);
      bb.x1 = Math.max(bb.x1, p.bbox.x1);
      bb.y1 = Math.max(bb.y1, p.bbox.y1);
    }
    return { bbox: bb, members: [].concat(...parts.map((p) => p.members)) };
  }
  function shift(o, dx, dy) {
    if (!dx && !dy) return;
    const seen = /* @__PURE__ */ new Set();
    for (const m of o.members) {
      if (seen.has(m)) continue;
      seen.add(m);
      if (m.x != null && m.x1 == null) {
        m.x += dx;
        m.y += dy;
      }
      if (m.x1 != null) {
        m.x1 += dx;
        m.y1 += dy;
        m.x2 += dx;
        m.y2 += dy;
      }
      if (m.bbox && !m.members) {
        m.bbox.x0 += dx;
        m.bbox.x1 += dx;
        m.bbox.y0 += dy;
        m.bbox.y1 += dy;
      }
    }
    o.bbox.x0 += dx;
    o.bbox.x1 += dx;
    o.bbox.y0 += dy;
    o.bbox.y1 += dy;
    if (o.anchor && !o.members.includes(o.anchor)) {
      o.anchor.x += dx;
      o.anchor.y += dy;
    }
  }
  function cx(b) {
    return (b.x0 + b.x1) / 2;
  }
  function cy(b) {
    return (b.y0 + b.y1) / 2;
  }
  function half(b) {
    return Math.max(b.x1 - b.x0, b.y1 - b.y0) / 2;
  }

  // src/render/svg/stone.js
  var f = (n) => Math.round(n * 100) / 100;
  var pt = (x, y) => f(x) + "," + f(y);
  var poly = (pts) => "M" + pts.map((p) => pt(p[0], p[1])).join("L") + "Z";
  var ring = (n, r, off = 0) => Array.from({ length: n }, (_, i) => {
    const a = off + i * 2 * Math.PI / n;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function rand(seed) {
    let s = seed || 1;
    return () => (s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296;
  }
  function mix(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = (p, sh) => p >> sh & 255;
    const c = (sh) => Math.round(ch(pa, sh) * (1 - t) + ch(pb, sh) * t);
    return "#" + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1);
  }
  var COLOR_OF_MELODY = {
    red: "#b3202f",
    orn: "#e2701e",
    yel: "#e8b21e",
    grn: "#23865a",
    blu: "#2f5aa8",
    vio: "#8e3a8a",
    wht: "#e9eef2",
    blk: "#1b1b20",
    pnk: "#e7a9b6",
    brn: "#8a5a3a",
    smk: "#8a7a6a",
    irid: "#dfe6ea"
  };
  function palette(st2, opts2) {
    const e = LEX[st2.mat];
    const lx = lexeme(st2, opts2);
    let base = e ? e.render.base : "#888888", deep = e ? e.render.deep : "#444444", hi = e ? e.render.hi : "#cccccc";
    const override = st2.color && e && e.colors ? COLOR_OF_MELODY[st2.color] : lx.color && lx.color !== base ? lx.color : null;
    if (override) {
      base = override;
      deep = mix(override, "#000000", 0.45);
      hi = mix(override, "#ffffff", 0.45);
    }
    if (opts2.light === "lamp") {
      base = mix(base, "#ffb060", 0.08);
      hi = mix(hi, "#ffd8a0", 0.1);
    }
    if (opts2.light === "candle") {
      base = mix(base, "#ff9040", 0.16);
      hi = mix(hi, "#ffc080", 0.2);
      deep = mix(deep, "#301000", 0.15);
    }
    return { base, deep, hi };
  }
  function outlinePath(st2, r) {
    const e = LEX[st2.mat];
    switch (st2.cut) {
      case "fac":
        return poly(ring(8, r, Math.PI / 8));
      case "stp":
        return poly(stepOutline(r, 1));
      case "int":
      case "cam":
        return ellipsePath(r, r * 0.8);
      case "raw":
        return poly(rawShape(e, r, st2.id));
      default:
        return ellipsePath(r, r);
    }
  }
  function ellipsePath(rx, ry) {
    return `M${f(-rx)},0A${f(rx)},${f(ry)} 0 1,0 ${f(rx)},0A${f(rx)},${f(ry)} 0 1,0 ${f(-rx)},0Z`;
  }
  function stepOutline(r, k) {
    const w = r * 0.92 * k, h = r * 0.74 * k, c = Math.min(w, h) * 0.3;
    return [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]];
  }
  var HABIT = {
    DIA: "octa",
    SPL: "octa",
    ALM: "dodeca",
    PYR: "dodeca",
    TSA: "dodeca",
    SPE: "dodeca",
    DEM: "dodeca",
    PYT: "cube",
    FLU: "cube",
    CRY: "hex",
    AME: "hex",
    CIT: "hex",
    SMK: "hex",
    MRN: "hex",
    RQZ: "hex",
    EME: "hex",
    AQU: "hex",
    MOR: "hex",
    HEL: "hex",
    GOS: "hex",
    RUB: "hex",
    SAP: "hex",
    WSA: "hex",
    PAD: "hex",
    YSA: "hex",
    TUR: "hex",
    TUW: "hex",
    CAL: "rhomb"
  };
  function rawShape(e, r, id) {
    const habit = e ? HABIT[e.code] : null;
    if (habit === "octa") return [[0, -r], [r * 0.82, 0], [0, r], [-r * 0.82, 0]];
    if (habit === "cube") return [[-r * 0.72, -r * 0.72], [r * 0.72, -r * 0.72], [r * 0.72, r * 0.72], [-r * 0.72, r * 0.72]];
    if (habit === "dodeca") return ring(6, r * 0.95, 0);
    if (habit === "hex") return [[-r * 0.42, r * 0.95], [-r * 0.42, -r * 0.35], [0, -r], [r * 0.42, -r * 0.35], [r * 0.42, r * 0.95]];
    if (habit === "rhomb") return [[-r * 0.9, -r * 0.3], [r * 0.3, -r * 0.8], [r * 0.9, r * 0.3], [-r * 0.3, r * 0.8]];
    const rnd2 = rand(hash(id || "x"));
    return ring(7, r, 0).map(([x, y]) => {
      const k = 0.72 + rnd2() * 0.28;
      return [x * k, y * k];
    });
  }
  function stoneSVG(st2, x, y, r, opts2) {
    const e = LEX[st2.mat];
    const P = palette(st2, opts2);
    const uid2 = opts2.uid();
    const eng = opts2.theme === "engraving";
    const mel = melodyOf(st2) || (st2.mat === "ALX" ? opts2.light === "lamp" || opts2.light === "candle" ? "red" : "grn" : st2.mat === "TUW" ? "tuw" : "irid");
    const fill = (c) => eng ? `url(#${opts2.hatch || "kn-h"}-${MELODIES[mel] ? MELODIES[mel].hatch : mel === "tuw" ? "split" : "none"})` : c;
    const line = eng ? "#1a1410" : e && e.optic === "opaque" && P.base < "#606060" ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.82)";
    const lw = f(Math.max(0.6, r * 0.035));
    const flip = st2.orient.flip === "↓";
    const opa = eng ? 1 : e && e.optic === "transparent" ? 0.84 : e && e.optic === "translucent" ? 0.94 : 1;
    const clip = `kn-c${uid2}`;
    const out = [];
    const defs = [];
    const cls = ["kn-stone"];
    if (st2.orient.tremble) cls.push("kn-tremble");
    if (opts2.flags && opts2.flags.assemble) cls.push("kn-broken");
    if (opts2.flags && opts2.flags.apophatic) cls.push("kn-sag");
    if (opts2.selected) cls.push("kn-sel");
    out.push(`<g class="${cls.join(" ")}" data-id="${st2.id}" transform="translate(${f(x)},${f(y)})${opts2.rot ? ` rotate(${f(opts2.rot)})` : ""}">`);
    out.push(`<g class="kn-body">`);
    const outline = outlinePath(st2, r);
    defs.push(`<clipPath id="${clip}"><path d="${outline}"/></clipPath>`);
    if (!eng) out.push(`<path d="${outline}" transform="translate(${f(r * 0.06)},${f(r * 0.09)})" fill="rgba(0,0,0,0.35)"/>`);
    const g = [];
    const L2 = (d) => g.push(`<path d="${d}" fill="none" stroke="${line}" stroke-width="${lw}" stroke-linejoin="round"/>`);
    const F = (d, c, o = 1) => g.push(`<path d="${d}" fill="${fill(c)}"${o < 1 ? ` fill-opacity="${o}"` : ""}/>`);
    const faceted = ["fac", "bri", "stp", "ros"].includes(st2.cut);
    if (faceted && flip) {
      const out8 = st2.cut === "stp" ? stepOutline(r, 1) : ring(st2.cut === "fac" ? 8 : 16, r, st2.cut === "fac" ? Math.PI / 8 : 0);
      out8.forEach((p, i) => {
        const q = out8[(i + 1) % out8.length];
        F(poly([[0, 0], p, q]), i % 2 ? P.deep : mix(P.base, P.deep, 0.35), opa);
      });
      F(outline, P.base, 1e-4);
      out8.forEach((p) => L2(`M0,0L${pt(p[0], p[1])}`));
      L2(outline);
    } else if (st2.cut === "fac") {
      const O = ring(8, r, Math.PI / 8), T2 = ring(8, r * 0.56, Math.PI / 8);
      O.forEach((p, i) => {
        const q = O[(i + 1) % 8];
        F(poly([p, q, T2[(i + 1) % 8], T2[i]]), i % 2 ? mix(P.base, P.deep, 0.22) : P.base, opa);
      });
      F(poly(T2), mix(P.base, P.hi, 0.55), opa);
      L2(poly(O));
      L2(poly(T2));
      O.forEach((p, i) => L2(`M${pt(p[0], p[1])}L${pt(T2[i][0], T2[i][1])}`));
    } else if (st2.cut === "bri") {
      const T2 = ring(8, r * 0.5, Math.PI / 8), S = ring(8, r * 0.76, 0), G2 = ring(8, r, Math.PI / 8), H = ring(8, r, 0);
      F(ellipsePath(r, r), P.deep, opa);
      for (let i = 0; i < 8; i++) {
        const s = S[(i + 1) % 8];
        F(poly([T2[i], T2[(i + 1) % 8], s]), mix(P.base, P.hi, 0.3), opa);
        F(poly([T2[i], S[i], G2[i], s]), i % 2 ? P.base : mix(P.base, P.deep, 0.18), opa);
        F(poly([s, G2[i], H[(i + 1) % 8]]), mix(P.deep, P.base, 0.3), opa);
        F(poly([s, H[(i + 1) % 8], G2[(i + 1) % 8]]), mix(P.deep, P.base, 0.5), opa);
      }
      F(poly(T2), mix(P.base, P.hi, 0.6), opa);
      L2(ellipsePath(r, r));
      L2(poly(T2));
      for (let i = 0; i < 8; i++) {
        const s = S[(i + 1) % 8];
        L2(`M${pt(T2[i][0], T2[i][1])}L${pt(s[0], s[1])}L${pt(T2[(i + 1) % 8][0], T2[(i + 1) % 8][1])}`);
        L2(`M${pt(S[i][0], S[i][1])}L${pt(G2[i][0], G2[i][1])}L${pt(s[0], s[1])}`);
        L2(`M${pt(s[0], s[1])}L${pt(H[(i + 1) % 8][0], H[(i + 1) % 8][1])}`);
      }
    } else if (st2.cut === "stp") {
      const A = stepOutline(r, 1), B = stepOutline(r, 0.78), C2 = stepOutline(r, 0.56);
      F(poly(A), P.deep, opa);
      F(poly(B), P.base, opa);
      F(poly(C2), mix(P.base, P.hi, 0.5), opa);
      L2(poly(A));
      L2(poly(B));
      L2(poly(C2));
      A.forEach((p, i) => L2(`M${pt(p[0], p[1])}L${pt(C2[i][0], C2[i][1])}`));
    } else if (st2.cut === "ros") {
      const Hx = ring(6, r * 0.55, -Math.PI / 2), Ox = ring(12, r, -Math.PI / 2);
      F(ellipsePath(r, r), P.deep, opa);
      Hx.forEach((p, i) => F(poly([[0, 0], p, Hx[(i + 1) % 6]]), i % 2 ? mix(P.base, P.hi, 0.45) : P.base, opa));
      Hx.forEach((p, i) => F(poly([p, Ox[i * 2 + 1], Hx[(i + 1) % 6]]), mix(P.base, P.deep, 0.3), opa));
      L2(ellipsePath(r, r));
      L2(poly(Hx));
      Hx.forEach((p, i) => {
        L2(`M0,0L${pt(p[0], p[1])}`);
        L2(`M${pt(p[0], p[1])}L${pt(Ox[i * 2 + 1][0], Ox[i * 2 + 1][1])}L${pt(Hx[(i + 1) % 6][0], Hx[(i + 1) % 6][1])}`);
        L2(`M${pt(p[0], p[1])}L${pt(Ox[i * 2][0], Ox[i * 2][1])}`);
      });
    } else if (st2.cut === "cab" || st2.cut === "bea") {
      const gid = `kn-g${uid2}`;
      if (!eng) defs.push(`<radialGradient id="${gid}" cx="0.38" cy="0.34" r="0.72"><stop offset="0" stop-color="${P.hi}"/><stop offset="0.55" stop-color="${P.base}"/><stop offset="1" stop-color="${P.deep}"/></radialGradient>`);
      if (flip && st2.cut === "cab") {
        F(ellipsePath(r, r), mix(P.base, P.deep, 0.3), opa);
        L2(ellipsePath(r * 0.82, r * 0.82));
      } else {
        g.push(`<path d="${ellipsePath(r, r)}" fill="${eng ? fill(P.base) : "url(#" + gid + ")"}"${opa < 1 ? ` fill-opacity="${opa}"` : ""}/>`);
      }
      if (st2.cut === "bea") {
        g.push(`<circle r="${f(r * 0.13)}" fill="${eng ? "#fff" : "rgba(0,0,0,0.55)"}" stroke="${eng ? "#1a1410" : "none"}" stroke-width="${lw}"/>`);
      }
      if (eng) L2(ellipsePath(r, r));
    } else if (st2.cut === "raw") {
      const pts = rawShape(e, r, st2.id);
      F(poly(pts), P.base, opa);
      F(poly([pts[0], pts[1], [0, 0]]), mix(P.base, P.hi, 0.4), opa);
      F(poly([pts[pts.length - 1], pts[0], [0, 0]]), mix(P.base, P.deep, 0.3), opa);
      L2(poly(pts));
      pts.forEach((p) => L2(`M0,0L${pt(p[0] * 0.55, p[1] * 0.55)}`));
    } else if (st2.cut === "int" || st2.cut === "cam") {
      F(ellipsePath(r, r * 0.8), P.base, opa);
      if (!eng) F(ellipsePath(r * 0.86, r * 0.68), mix(P.base, P.hi, 0.15), opa);
      const gl = glyph(e, r * 0.55);
      if (st2.cut === "int") {
        g.push(`<path d="${gl}" fill="none" stroke="${eng ? "#1a1410" : mix(P.deep, "#000000", 0.3)}" stroke-width="${f(r * 0.13)}" stroke-linecap="round" stroke-linejoin="round"/>`);
        if (!eng) g.push(`<path d="${gl}" transform="translate(${f(-r * 0.03)},${f(-r * 0.03)})" fill="none" stroke="${mix(P.deep, "#000", 0.55)}" stroke-width="${f(r * 0.06)}" stroke-linecap="round"/>`);
      } else {
        if (!eng) g.push(`<path d="${gl}" transform="translate(${f(r * 0.04)},${f(r * 0.05)})" fill="none" stroke="rgba(0,0,0,0.45)" stroke-width="${f(r * 0.14)}" stroke-linecap="round" stroke-linejoin="round"/>`);
        g.push(`<path d="${gl}" fill="none" stroke="${eng ? "#1a1410" : mix(P.hi, "#ffffff", 0.4)}" stroke-width="${f(r * 0.13)}" stroke-linecap="round" stroke-linejoin="round"/>`);
      }
      L2(ellipsePath(r, r * 0.8));
    }
    out.push(`<g clip-path="url(#${clip})">`);
    out.push(...g);
    if (!eng) {
      out.push(effectSVG(st2, e, r, P, opts2));
      out.push(lusterSVG(e, r, flip, st2.cut));
    }
    out.push("</g>");
    if (!eng) out.push(sparkSVG(st2, e, r));
    out.push("</g>");
    out.push(`<path class="kn-hit" d="${outline}" fill="transparent"/>`);
    out.push("</g>");
    return { svg: out.join(""), defs: defs.join("") };
  }
  function glyph(e, s) {
    const fam = e ? e.family : "";
    switch (fam) {
      case "corundum":
        return `M0,${f(-s)}L0,${f(s)}M${f(-s * 0.5)},${f(-s * 0.2)}L0,${f(-s * 0.7)}L${f(s * 0.5)},${f(-s * 0.2)}`;
      case "beryl":
        return poly(ring(6, s * 0.8, -Math.PI / 2));
      case "quartz":
        return `M0,${f(s)}L0,${f(-s)}M0,${f(-s * 0.4)}L${f(-s * 0.5)},${f(-s * 0.8)}M0,${f(-s * 0.4)}L${f(s * 0.5)},${f(-s * 0.8)}M0,${f(s * 0.1)}L${f(-s * 0.5)},${f(-s * 0.3)}M0,${f(s * 0.1)}L${f(s * 0.5)},${f(-s * 0.3)}`;
      case "chalcedony":
        return `M${f(-s * 0.7)},${f(s * 0.5)}Q0,${f(-s * 1.2)} ${f(s * 0.7)},${f(s * 0.5)}M${f(-s * 0.35)},${f(s * 0.5)}L${f(-s * 0.35)},${f(s * 0.05)}M${f(s * 0.35)},${f(s * 0.5)}L${f(s * 0.35)},${f(s * 0.05)}`;
      case "garnet":
        return `M${f(-s * 0.7)},0A${f(s * 0.7)},${f(s * 0.7)} 0 1,0 ${f(s * 0.7)},0A${f(s * 0.7)},${f(s * 0.7)} 0 1,0 ${f(-s * 0.7)},0M0,${f(-s * 0.7)}L0,${f(s * 0.7)}`;
      case "pearl":
      case "opal":
      case "feldspar":
        return `M${f(s * 0.3)},${f(-s * 0.8)}A${f(s * 0.8)},${f(s * 0.8)} 0 1,0 ${f(s * 0.3)},${f(s * 0.8)}A${f(s * 0.55)},${f(s * 0.55)} 0 1,1 ${f(s * 0.3)},${f(-s * 0.8)}`;
      case "jet":
      case "obsidian":
      case "bone":
        return `M${f(-s * 0.7)},${f(-s * 0.7)}L${f(s * 0.7)},${f(s * 0.7)}M${f(s * 0.7)},${f(-s * 0.7)}L${f(-s * 0.7)},${f(s * 0.7)}`;
      default:
        return ring(8, s * 0.85, -Math.PI / 2).map((p, i) => (i ? "L" : "M") + pt(p[0] * (i % 2 ? 0.45 : 1), p[1] * (i % 2 ? 0.45 : 1))).join("") + "Z";
    }
  }
  function lusterSVG(e, r, flip, cut2) {
    if (!e) return "";
    const k = flip ? 0.6 : 1;
    switch (e.luster) {
      case "adamantine":
        return star(-r * 0.3, -r * 0.34, r * 0.24 * k) + star(r * 0.26, r * 0.12, r * 0.12 * k);
      case "vitreous":
        return `<path d="${poly([[-r * 0.44, -r * 0.5], [-r * 0.08, -r * 0.56], [-r * 0.18, -r * 0.3], [-r * 0.5, -r * 0.25]].map(([x, y]) => [x * k, y * k]))}" fill="#fff" fill-opacity="0.42"/>`;
      case "silky":
        return `<ellipse rx="${f(r * 0.95)}" ry="${f(r * 0.09)}" transform="rotate(-28)" fill="#fff" fill-opacity="0.38"/>`;
      case "waxy":
      case "resinous":
        return `<ellipse cx="${f(-r * 0.12)}" cy="${f(-r * 0.42)}" rx="${f(r * 0.5)}" ry="${f(r * 0.2)}" fill="#fff" fill-opacity="0.24"/>`;
      case "pearly":
        return `<ellipse cx="${f(-r * 0.22)}" cy="${f(-r * 0.3)}" rx="${f(r * 0.3)}" ry="${f(r * 0.2)}" fill="#fff" fill-opacity="0.55"/><path d="M${f(-r * 0.85)},${f(r * 0.35)}A${f(r * 0.92)},${f(r * 0.92)} 0 0,0 ${f(r * 0.35)},${f(r * 0.85)}" fill="none" stroke="#f4b8d0" stroke-opacity="0.6" stroke-width="${f(r * 0.08)}"/><path d="M${f(r * 0.85)},${f(-r * 0.35)}A${f(r * 0.92)},${f(r * 0.92)} 0 0,0 ${f(-r * 0.35)},${f(-r * 0.85)}" fill="none" stroke="#b8f0dc" stroke-opacity="0.5" stroke-width="${f(r * 0.07)}"/>`;
      case "metallic":
        return `<path d="M${f(-r * 0.9)},${f(-r * 0.1)}A${f(r * 0.92)},${f(r * 0.92)} 0 0,1 ${f(-r * 0.1)},${f(-r * 0.9)}" fill="none" stroke="#fff" stroke-opacity="0.85" stroke-width="${f(r * 0.1)}" stroke-linecap="round"/>`;
      default:
        return "";
    }
  }
  function star(x, y, s) {
    const p = [[0, -s], [s * 0.22, -s * 0.22], [s, 0], [s * 0.22, s * 0.22], [0, s], [-s * 0.22, s * 0.22], [-s, 0], [-s * 0.22, -s * 0.22]];
    return `<path d="${poly(p.map(([a, b]) => [a + x, b + y]))}" fill="#fff" fill-opacity="0.92"/>`;
  }
  var SPECTRUM = ["#ff4a4a", "#ffb02a", "#f6f04a", "#4ae07a", "#4ab0ff", "#9a6aff"];
  function sparkSVG(st2, e, r) {
    if (!e || !e.dispersion || e.optic === "opaque" || !["fac", "bri", "stp", "ros"].includes(st2.cut)) return "";
    const n = Math.round(e.dispersion * 190);
    if (n < 1) return "";
    const rnd2 = rand(hash(st2.id + "s"));
    let s = "";
    for (let i = 0; i < n; i++) {
      const a = rnd2() * Math.PI * 2, d = Math.sqrt(rnd2()) * r * 0.8;
      s += `<circle class="kn-spark" style="animation-delay:${f(rnd2() * 3)}s" cx="${f(Math.cos(a) * d)}" cy="${f(Math.sin(a) * d)}" r="${f(Math.max(0.8, r * 0.045))}" fill="${SPECTRUM[i % SPECTRUM.length]}"/>`;
    }
    return s;
  }
  function effectSVG(st2, e, r, P, opts2) {
    if (!e) return "";
    const rnd2 = rand(hash(st2.id + "e"));
    switch (e.effect) {
      case "play": {
        const cols = ["#4ad6a0", "#5aa0ff", "#ff6a8a", "#ffd24a", "#b07aff"];
        let s = "";
        for (let i = 0; i < 5; i++) s += `<ellipse class="kn-drift" style="animation-delay:${f(-i * 1.7)}s" cx="${f((rnd2() - 0.5) * r)}" cy="${f((rnd2() - 0.5) * r)}" rx="${f(r * (0.22 + rnd2() * 0.2))}" ry="${f(r * (0.12 + rnd2() * 0.12))}" transform="rotate(${Math.round(rnd2() * 180)})" fill="${cols[i]}" fill-opacity="0.55"/>`;
        return s;
      }
      case "adularescence":
        return `<ellipse class="kn-drift" cx="${f(-r * 0.1)}" cy="${f(-r * 0.15)}" rx="${f(r * 0.55)}" ry="${f(r * 0.32)}" fill="#a8ccff" fill-opacity="0.55"/>`;
      case "labradorescence":
        return `<path class="kn-drift" d="M${f(-r * 0.7)},${f(-r * 0.1)}Q${f(-r * 0.1)},${f(-r * 0.7)} ${f(r * 0.6)},${f(-r * 0.2)}Q${f(r * 0.2)},${f(r * 0.4)} ${f(-r * 0.7)},${f(-r * 0.1)}Z" fill="#38a8f0" fill-opacity="0.7"/><path class="kn-drift" style="animation-delay:-2s" d="M${f(-r * 0.4)},${f(r * 0.3)}Q${f(r * 0.1)},${f(r * 0.05)} ${f(r * 0.5)},${f(r * 0.4)}" fill="none" stroke="#5ae0a0" stroke-opacity="0.7" stroke-width="${f(r * 0.14)}"/>`;
      case "aventurescence": {
        let s = "";
        for (let i = 0; i < 18; i++) {
          const a = rnd2() * 6.28, d = Math.sqrt(rnd2()) * r * 0.85;
          s += `<rect x="${f(Math.cos(a) * d)}" y="${f(Math.sin(a) * d)}" width="${f(r * 0.06)}" height="${f(r * 0.03)}" transform="rotate(${Math.round(rnd2() * 180)} ${f(Math.cos(a) * d)} ${f(Math.sin(a) * d)})" fill="#ffe0b0" fill-opacity="0.9"/>`;
        }
        return s;
      }
      default:
        return "";
    }
  }
  function hatchDefs(prefix = "kn-h") {
    const P = (id, body, w = 6, h = 6) => `<pattern id="${prefix}-${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#fbf7ee"/>${body}</pattern>`;
    const s = 'stroke="#1a1410" stroke-width="0.7"';
    return [
      P("vertical", `<path d="M3,0V6" ${s}/>`),
      P("horizontal", `<path d="M0,3H6" ${s}/>`),
      P("diag-dexter", `<path d="M0,0L6,6M-3,3L3,9M3,-3L9,3" ${s}/>`),
      P("diag-sinister", `<path d="M6,0L0,6M3,-3L-3,3M9,3L3,9" ${s}/>`),
      P("grid", `<path d="M3,0V6M0,3H6" ${s}/>`),
      P("dots", `<circle cx="3" cy="3" r="0.8" fill="#1a1410"/>`),
      P("none", ""),
      P("vertical-dots", `<path d="M1.5,0V6" ${s}/><circle cx="4.5" cy="3" r="0.7" fill="#1a1410"/>`),
      P("vertical-dashed", `<path d="M3,0V2.2M3,3.6V6" ${s}/>`),
      P("split", `<path d="M0,0L6,6M-3,3L3,9M3,-3L9,3" ${s}/><path d="M1.5,0V1.5M4.5,3V4.5" ${s}/>`),
      P("crosses", `<path d="M2,3H4M3,2V4" stroke="#1a1410" stroke-width="0.6"/>`),
      P("dots-sparse", `<circle cx="5" cy="5" r="0.8" fill="#1a1410"/>`, 10, 10),
      P("copper", `<path d="M1.5,0V2M4.5,3V5" ${s}/><circle cx="1.5" cy="4.2" r="0.55" fill="#1a1410"/><circle cx="4.5" cy="1.2" r="0.55" fill="#1a1410"/>`),
      P("grid-dots", `<path d="M3,0V6M0,3H6" ${s}/><circle cx="0.8" cy="0.8" r="0.55" fill="#1a1410"/>`),
      P("nacre", `<path d="M0,5Q2.5,3 5,5T10,5" fill="none" ${s}/>`, 10, 10),
      P("crystal", `<path d="M0,0L2,2M5,5L7,7" ${s}/>`, 10, 10),
      P("bone", `<path d="M1,5H4" ${s}/>`, 10, 10),
      P("mirror", `<path d="M0,3H10M0,4.4H10" stroke="#1a1410" stroke-width="0.45"/>`, 10, 10),
      P("diag-cross", `<path d="M0,0L6,6M6,0L0,6" ${s}/>`),
      P("horizontal-dots", `<path d="M0,1.5H6" ${s}/><circle cx="3" cy="4.5" r="0.7" fill="#1a1410"/>`),
      P("wavy", `<path d="M0,3Q1.5,1 3,3T6,3" fill="none" ${s}/>`)
    ].join("");
  }

  // src/render/svg/piece.js
  var f2 = (n) => Math.round(n * 100) / 100;
  var METAL_HATCH = { Au: "dots", Ag: "none", Pt: "crosses", Cu: "copper", Ni: "grid-dots", El: "dots-sparse" };
  var GROUND_HATCH = { gold: "dots", black: "grid", nacre: "nacre", crystal: "crystal", none: null, wood: "diag-cross", bone: "bone", mirror: "mirror" };
  function renderPiece(u, opts2 = {}) {
    const info = opts2.info || analyze(u);
    const L2 = layout(u, info);
    const eng = opts2.theme === "engraving";
    let n = 0;
    const pre = opts2.idPrefix || "k";
    const uid2 = () => pre + ++n;
    const hp = pre + "h";
    const ro = Object.assign({}, opts2, { uid: uid2, hatch: hp });
    const M = metalPaint(u.frame.metal, eng, hp);
    const mute = dissolves(u.frame.metal, u.frame.ground, u.frame.groundColor);
    const issueIds = { assemble: /* @__PURE__ */ new Set(), apophatic: /* @__PURE__ */ new Set() };
    for (const is of opts2.issues || []) if (issueIds[is.level]) is.ids.forEach((id) => issueIds[is.level].add(id));
    const bb = L2.bbox;
    const HP = hangPoints(L2, u.frame.ground);
    const hang = hangGeometry(u, HP);
    const pm = PLATE_M;
    const cb = { x0: Math.min(bb.x0 - pm, hang.x0), y0: Math.min(bb.y0 - pm, hang.y0), x1: Math.max(bb.x1 + pm, hang.x1), y1: Math.max(bb.y1 + pm, hang.y1) };
    const caseM = u.frame.case ? 12 : 0;
    const mottoH = u.frame.motto ? 34 : 0;
    const x0 = cb.x0 - 10 - caseM, y0 = cb.y0 - 10 - caseM, x1 = cb.x1 + 10 + caseM, y1 = cb.y1 + 10 + caseM + mottoH;
    const W = x1 - x0, H = y1 - y0;
    const defs = [eng ? hatchDefs(hp) : ""];
    const layers = { ground: [], item: [], guides: [], under: [], joins: [], stones: [], over: [], marks: [] };
    layers.ground.push(groundSVG(u.frame.ground === "enamel" ? "enamel:" + (u.frame.groundColor || "blu") : u.frame.ground, bb.x0 - pm, bb.y0 - pm, bb.x1 + pm, bb.y1 + pm, eng, defs, uid2, hp));
    if (u.body.type !== "marshal") layers.item.push(itemSVG(u.frame.item, bb, M, eng, hang));
    for (const rg of L2.rings) {
      if (rg.kind === "ring") layers.under.push(`<circle cx="${f2(rg.x)}" cy="${f2(rg.y)}" r="${f2(rg.R)}" fill="none" stroke="${M.fill}" stroke-width="3.2"/><circle cx="${f2(rg.x)}" cy="${f2(rg.y)}" r="${f2(rg.R)}" fill="none" stroke="${M.hi}" stroke-width="0.8" stroke-opacity="0.8"/>`);
      else if (rg.kind === "ringOpen") {
        const a0 = rg.start, a1 = rg.start + rg.span;
        const p0 = [rg.x + Math.cos(a0) * rg.R, rg.y + Math.sin(a0) * rg.R], p1 = [rg.x + Math.cos(a1) * rg.R, rg.y + Math.sin(a1) * rg.R];
        layers.under.push(`<path d="M${f2(p0[0])},${f2(p0[1])}A${f2(rg.R)},${f2(rg.R)} 0 1,1 ${f2(p1[0])},${f2(p1[1])}" fill="none" stroke="${M.fill}" stroke-width="3.2" stroke-linecap="round"/>`);
      } else if (rg.kind === "rosette" && opts2.showGuides !== false) {
        layers.guides.push(`<circle cx="${f2(rg.x)}" cy="${f2(rg.y)}" r="${f2(rg.R)}" fill="none" stroke="${eng ? "#1a1410" : M.hi}" stroke-opacity="${eng ? 0.5 : 0.28}" stroke-width="1" stroke-dasharray="2 5"/>`);
      }
    }
    for (const d of L2.dividers) layers.under.push(`<path d="M${f2(d.x1)},${f2(d.y1)}L${f2(d.x2)},${f2(d.y2)}" stroke="${M.fill}" stroke-width="4" stroke-linecap="round"/><path d="M${f2(d.x1)},${f2(d.y1)}L${f2(d.x2)},${f2(d.y2)}" stroke="${M.hi}" stroke-width="1" stroke-opacity="0.6"/>`);
    for (const ins of L2.insets) {
      const b = ins.bbox, m = 10;
      layers.under.push(`<path d="M${f2(b.x0 - m)},${f2(b.y0 - m)}H${f2(b.x1 + m)}V${f2((b.y0 + b.y1) / 2)}Q${f2(b.x1 + m)},${f2(b.y1 + m)} ${f2((b.x0 + b.x1) / 2)},${f2(b.y1 + m * 1.6)}Q${f2(b.x0 - m)},${f2(b.y1 + m)} ${f2(b.x0 - m)},${f2((b.y0 + b.y1) / 2)}Z" fill="${eng ? "#fbf7ee" : u.frame.ground === "enamel" ? (ENAMELS[u.frame.groundColor] || ENAMELS.blu).fill : groundTint(u.frame.ground)}" stroke="${M.fill}" stroke-width="3"/>`);
    }
    for (const k of L2.counters) {
      const mx = (k.x1 + k.x2) / 2;
      layers.over.push(`<path d="M${f2(k.x1)},${f2(k.y1)}Q${f2(mx)},${f2(k.peak)} ${f2(k.x2)},${f2(k.y2)}" fill="none" stroke="${eng ? "#1a1410" : M.hi}" stroke-width="1.6" stroke-dasharray="5 3"/><text x="${f2(mx)}" y="${f2(k.peak + 4)}" text-anchor="middle" font-size="16" fill="${eng ? "#1a1410" : M.hi}">⇄</text>`);
    }
    for (const p of L2.paves) layers.under.push(`<circle cx="${f2(p.x)}" cy="${f2(p.y)}" r="${f2(p.r)}" fill="${M.fill}"${mute ? ' fill-opacity="0.45"' : ""}/><circle cx="${f2(p.x)}" cy="${f2(p.y)}" r="${f2(p.r)}" fill="none" stroke="${M.hi}" stroke-width="1"/>`);
    for (const g of L2.groups) {
      const b = g.bbox, m = 7;
      if (g.node.setting === "chn") {
        layers.under.push(`<path d="M${f2(b.x0 - m)},${f2(b.y0 - 3)}H${f2(b.x1 + m)}M${f2(b.x0 - m)},${f2(b.y1 + 3)}H${f2(b.x1 + m)}" stroke="${M.fill}" stroke-width="4" stroke-linecap="round"${mute ? ' stroke-opacity="0.45"' : ""}/>`);
      } else if (opts2.showGuides !== false) {
        layers.guides.push(`<rect x="${f2(b.x0 - m)}" y="${f2(b.y0 - m)}" width="${f2(b.x1 - b.x0 + 2 * m)}" height="${f2(b.y1 - b.y0 + 2 * m)}" rx="12" fill="none" stroke="${eng ? "#1a1410" : "#ffffff"}" stroke-opacity="${eng ? 0.45 : 0.16}" stroke-dasharray="3 5"/>`);
      }
    }
    for (const j of L2.joins) {
      const s = joinSVG(j, M, eng, uid2, ro);
      if (j.seqId != null) layers.joins.push(`<g class="kn-join" data-seq="${j.seqId}" data-k="${j.k}">${s}<path d="M${f2(j.x1)},${f2(j.y1)}L${f2(j.x2)},${f2(j.y2)}" stroke="transparent" stroke-width="12" class="kn-hit"/></g>`);
      else layers.joins.push(s);
    }
    for (const s of L2.stones) {
      const set = settingSVG(s, M, mute, eng);
      layers.under.push(set.under);
      const flags = { assemble: issueIds.assemble.has(s.st.id), apophatic: issueIds.apophatic.has(s.st.id) };
      const r = stoneSVG(s.st, s.x, s.y, s.r * stoneInset(s.st.setting), Object.assign({}, ro, { selected: opts2.selectedId === s.st.id, flags, rot: s.rot }));
      defs.push(r.defs);
      layers.stones.push(r.svg);
      layers.over.push(set.over);
      if (flags.assemble) layers.marks.push(crackSVG(s));
      if (opts2.selectedId === s.st.id) layers.marks.push(`<path d="${outlinePath(s.st, s.r * 1.28)}" transform="translate(${f2(s.x)},${f2(s.y)})" fill="none" stroke="${eng ? "#a01010" : "#ffd88a"}" stroke-width="1.6" stroke-dasharray="4 3" class="kn-selring"/>`);
    }
    for (const g of L2.gaps) {
      layers.stones.push(`<g class="kn-gap" data-id="${g.id}" transform="translate(${f2(g.x)},${f2(g.y)})"><circle r="${f2(g.r)}" fill="${eng ? "#fbf7ee" : "rgba(0,0,0,0.35)"}" stroke="${M.fill}" stroke-width="2" stroke-dasharray="3 3"/>` + [0, 1, 2, 3].map((i) => {
        const a = Math.PI / 4 + i * Math.PI / 2;
        return `<circle cx="${f2(Math.cos(a) * g.r)}" cy="${f2(Math.sin(a) * g.r)}" r="${f2(Math.max(2, g.r * 0.12))}" fill="${M.fill}"/>`;
      }).join("") + `<text y="${f2(g.r * 0.3)}" text-anchor="middle" font-size="${f2(g.r * 0.9)}" fill="${eng ? "#1a1410" : M.hi}" font-family="serif">?</text></g>`);
    }
    if (hang.bail) layers.over.push(bailSVG(hang.bail.x, hang.bail.y, M));
    if (hang.jump) layers.over.push(`<circle cx="${f2(hang.jump.x)}" cy="${f2(hang.jump.y - 4)}" r="4" fill="none" stroke="${M.fill}" stroke-width="1.8"/>`);
    if (hang.claspL) layers.over.push(claspSVG(hang.claspL.x, hang.claspL.y, M, -1));
    if (hang.claspR) layers.over.push(claspSVG(hang.claspR.x, hang.claspR.y, M, 1));
    if (hang.drop) layers.over.push(dropSVG(hang.drop.x, hang.drop.y, M, eng));
    if (u.frame.motto) {
      const y = cb.y1 + caseM + 26, mx = (cb.x0 + cb.x1) / 2, hw = Math.max(80, u.frame.motto.length * 4.2);
      layers.marks.push(`<g class="kn-motto"><path d="M${f2(mx - hw)},${f2(y - 11)}h${f2(2 * hw)}l-8,10l8,10h${f2(-2 * hw)}l8,-10z" fill="${eng ? "#fbf7ee" : "#2a2418"}" stroke="${eng ? "#1a1410" : M.fill}" stroke-width="1"/><text x="${f2(mx)}" y="${f2(y + 4)}" text-anchor="middle" font-size="12" font-style="italic" font-family="Spectral, Georgia, serif" fill="${eng ? "#1a1410" : M.hi}">на обороте: «${escText(u.frame.motto)}»</text></g>`);
    }
    if (u.frame.case) {
      const c = u.frame.case, gx0 = cb.x0 - 8, gy0 = cb.y0 - 8, gx1 = cb.x1 + 8, gy1 = cb.y1 + 8;
      const col = eng ? "#1a1410" : c === "velvet" ? "#6a1a2a" : c === "casket" ? "#6b4528" : "#cfe2ef";
      const w = c === "vitrine" ? 2 : 8;
      layers.ground.unshift(`<rect x="${f2(gx0)}" y="${f2(gy0)}" width="${f2(gx1 - gx0)}" height="${f2(gy1 - gy0)}" rx="18" fill="none" stroke="${col}" stroke-width="${w}"${c === "vitrine" ? ' stroke-opacity="0.7"' : ""}/>` + (c === "casket" ? `<rect x="${f2((gx0 + gx1) / 2 - 10)}" y="${f2(gy1 - 4)}" width="20" height="10" rx="2" fill="${eng ? "#fff" : "#c9a24a"}" stroke="${col}"/>` : "") + (c === "vitrine" ? `<path d="M${f2(gx0 + 14)},${f2(gy0 + 6)}L${f2(gx0 + 60)},${f2(gy0 + 6)}" stroke="#fff" stroke-opacity="0.6" stroke-width="2"/>` : ""));
    }
    const tint = opts2.light === "candle" ? `<rect x="${f2(x0)}" y="${f2(y0)}" width="${f2(W)}" height="${f2(H)}" fill="#ff9a40" fill-opacity="0.09" pointer-events="none"/>` : opts2.light === "lamp" ? `<rect x="${f2(x0)}" y="${f2(y0)}" width="${f2(W)}" height="${f2(H)}" fill="#ffc070" fill-opacity="0.05" pointer-events="none"/>` : "";
    let reflection = "";
    if (u.frame.ground === "mirror" && !eng) {
      const gx0 = bb.x0 - pm, gy0 = bb.y0 - pm, gx1 = bb.x1 + pm, gy1 = bb.y1 + pm;
      const cid = pre + "mclip";
      defs.push(`<clipPath id="${cid}"><rect x="${f2(gx0)}" y="${f2(gy0)}" width="${f2(gx1 - gx0)}" height="${f2(gy1 - gy0)}" rx="14"/></clipPath>`);
      reflection = `<g clip-path="url(#${cid})" opacity="0.22" pointer-events="none"><g transform="translate(${f2(R0 * 0.35)},${f2(R0 * 0.5)})">${layers.under.join("")}${layers.stones.join("").replace(/data-id="[^"]*"/g, "")}</g></g>`;
    }
    const body = [
      `<defs>${defs.join("")}</defs>`,
      `<g class="kn-ground">${layers.ground.join("")}</g>`,
      reflection,
      `<g class="kn-item">${layers.item.join("")}</g>`,
      `<g class="kn-guides">${layers.guides.join("")}</g>`,
      `<g class="kn-under">${layers.under.join("")}</g>`,
      `<g class="kn-joins">${layers.joins.join("")}</g>`,
      `<g class="kn-stones">${layers.stones.join("")}</g>`,
      `<g class="kn-over">${layers.over.join("")}</g>`,
      `<g class="kn-marks">${layers.marks.join("")}</g>`,
      tint
    ].join("");
    return {
      svg: `<svg xmlns="http://www.w3.org/2000/svg" class="kn-piece ${eng ? "kn-eng" : "kn-night"}" viewBox="${f2(x0)} ${f2(y0)} ${f2(W)} ${f2(H)}" width="${f2(W)}" height="${f2(H)}">${body}</svg>`,
      layout: L2,
      width: W,
      height: H,
      viewBox: [x0, y0, W, H]
    };
  }
  function escText(s) {
    return String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  }
  function groundTint(g) {
    return { gold: "#c9962e", black: "#141416", nacre: "#eee8e0", crystal: "rgba(210,232,248,0.25)", wood: "#6b4528", bone: "#ece2c8", mirror: "#c9d0d6", none: "rgba(0,0,0,0.35)" }[g] || "#141416";
  }
  function metalPaint(metal, eng, hp) {
    const m = METALS[metal];
    if (eng) return { fill: `url(#${hp}-${METAL_HATCH[metal]})`, hi: "#1a1410", deep: "#1a1410", stroke: "#1a1410", plain: "#1a1410" };
    return { fill: m.color, hi: m.hi, deep: m.deep, stroke: m.deep, plain: m.color };
  }
  function stoneInset(setting) {
    return setting === "flu" ? 0.9 : setting === "pav" ? 0.86 : setting === "bez" ? 0.9 : 1;
  }
  function settingSVG(s, M, mute, eng) {
    const { x, y, r } = s;
    const op = mute ? ' opacity="0.38"' : "";
    const T2 = `transform="translate(${f2(x)},${f2(y)})${s.rot ? ` rotate(${f2(s.rot)})` : ""}"`;
    const line = eng ? ' stroke="#1a1410" stroke-width="0.8"' : "";
    let under = "", over = "";
    switch (s.st.setting) {
      case "bez": {
        const d = outlinePath(s.st, r * 1.02);
        under = `<g ${T2}${op}><path d="${d}" fill="${M.fill}"${line}/><path d="${d}" fill="none" stroke="${M.hi}" stroke-width="${f2(r * 0.05)}" stroke-opacity="0.7" transform="scale(0.97)"/></g>`;
        break;
      }
      case "pra": {
        const k = s.st.cut === "stp" ? 4 : 6;
        let p = "";
        for (let i = 0; i < k; i++) {
          const a = (k === 4 ? Math.PI / 4 : Math.PI / 6) + i * 2 * Math.PI / k;
          const rr = s.st.cut === "stp" ? r * 1.08 : r * 0.98;
          p += `<circle cx="${f2(Math.cos(a) * rr)}" cy="${f2(Math.sin(a) * rr * (s.st.cut === "stp" ? 0.82 : 1))}" r="${f2(r * 0.12)}" fill="${M.fill}"${line}/><circle cx="${f2(Math.cos(a) * rr - r * 0.03)}" cy="${f2(Math.sin(a) * rr * (s.st.cut === "stp" ? 0.82 : 1) - r * 0.03)}" r="${f2(r * 0.04)}" fill="${M.hi}"/>`;
        }
        under = `<g ${T2}${op}><circle r="${f2(r * 0.86)}" fill="none" stroke="${M.fill}" stroke-width="${f2(r * 0.07)}"/></g>`;
        over = `<g ${T2}${op}>${p}</g>`;
        break;
      }
      case "pav": {
        let p = `<circle r="${f2(r * 1.08)}" fill="${M.fill}"${line}/>`;
        const k = Math.max(10, Math.round(r / 3));
        for (let i = 0; i < k; i++) {
          const a = i * 2 * Math.PI / k;
          p += `<circle cx="${f2(Math.cos(a) * r * 0.98)}" cy="${f2(Math.sin(a) * r * 0.98)}" r="${f2(r * 0.07)}" fill="${eng ? "#fff" : "#f4f8fc"}"${line}/>`;
        }
        under = `<g ${T2}${op}>${p}</g>`;
        break;
      }
      case "chn":
        under = `<g ${T2}${op}><path d="M${f2(-r * 1.15)},${f2(-r * 0.9)}H${f2(r * 1.15)}M${f2(-r * 1.15)},${f2(r * 0.9)}H${f2(r * 1.15)}" stroke="${M.fill}" stroke-width="${f2(r * 0.16)}" stroke-linecap="round"/></g>`;
        break;
      case "ten":
        under = `<g ${T2}${op}><path d="M${f2(-r * 1.32)},${f2(-r * 0.55)}L${f2(-r * 0.78)},${f2(-r * 0.55)}A${f2(r * 0.9)},${f2(r * 0.9)} 0 0,0 ${f2(-r * 0.78)},${f2(r * 0.55)}L${f2(-r * 1.32)},${f2(r * 0.55)}Z" fill="${M.fill}"${line}/><path d="M${f2(r * 1.32)},${f2(-r * 0.55)}L${f2(r * 0.78)},${f2(-r * 0.55)}A${f2(r * 0.9)},${f2(r * 0.9)} 0 0,1 ${f2(r * 0.78)},${f2(r * 0.55)}L${f2(r * 1.32)},${f2(r * 0.55)}Z" fill="${M.fill}"${line}/></g>`;
        break;
      case "flu": {
        const d = outlinePath(s.st, r * 1.38);
        under = `<g ${T2}${op}><path d="${d}" fill="${M.fill}"${line}/><path d="${outlinePath(s.st, r * 0.95)}" fill="${eng ? "#fff" : "rgba(0,0,0,0.45)"}"/></g>`;
        break;
      }
      case "wir":
        over = `<g ${T2}${op} fill="none" stroke="${M.fill}" stroke-width="${f2(Math.max(1.2, r * 0.07))}" stroke-linecap="round">` + [-0.45, 0, 0.45].map((k) => `<path d="M${f2(-r * 1.05)},${f2(r * (k - 0.35))}Q0,${f2(r * (k + 0.05))} ${f2(r * 1.05)},${f2(r * (k + 0.35))}"/>`).join("") + `<path d="M${f2(r * 1.05)},${f2(r * 0.8)}q${f2(r * 0.25)},${f2(r * 0.05)} ${f2(r * 0.12)},${f2(r * 0.28)}"/></g>`;
        break;
    }
    return { under, over };
  }
  function joinSVG(j, M, eng, uid2, ro) {
    const { x1, y1, x2, y2 } = j;
    const len = Math.hypot(x2 - x1, y2 - y1);
    const ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const op = j.op || {};
    if (op.kind === "geo" || op.kind === "axis") {
      return `<path d="M${f2(x1)},${f2(y1)}L${f2(x2)},${f2(y2)}" stroke="${eng ? "#1a1410" : M.hi}" stroke-opacity="${eng ? 0.5 : 0.3}" stroke-width="1" stroke-dasharray="1.5 4"/>`;
    }
    if (op.kind === "ringclose") return "";
    switch (op.join) {
      case "=":
        return `<path d="M${f2(x1)},${f2(y1)}L${f2(x2)},${f2(y2)}" stroke="${M.fill}" stroke-width="7" stroke-linecap="round"/><path d="M${f2(x1)},${f2(y1)}L${f2(x2)},${f2(y2)}" stroke="${M.hi}" stroke-width="1.4" stroke-opacity="0.8" transform="translate(-1,-1.5)"/>`;
      case "=med": {
        const bead = stoneSVG({ id: "med" + uid2(), mat: op.via, color: null, cut: "bea", orient: { flip: "↑", axis: null, tremble: false }, setting: "bez" }, mx, my, 7, ro);
        return `<path d="M${f2(x1)},${f2(y1)}L${f2(x2)},${f2(y2)}" stroke="${M.fill}" stroke-width="7" stroke-linecap="round"/><defs>${bead.defs}</defs>` + bead.svg.replace(/class="kn-stone[^"]*"/, 'class="kn-medbead"').replace(/data-id="[^"]*"/, "");
      }
      case "~": {
        const k = Math.max(2, Math.floor(len / 8));
        let s = "";
        for (let i = 0; i < k; i++) {
          const t = (i + 0.5) / k;
          s += `<ellipse cx="${f2(x1 + (x2 - x1) * t)}" cy="${f2(y1 + (y2 - y1) * t)}" rx="${f2(len / k * 0.62)}" ry="${i % 2 ? 1.6 : 3.2}" transform="rotate(${f2(ang)} ${f2(x1 + (x2 - x1) * t)} ${f2(y1 + (y2 - y1) * t)})" fill="none" stroke="${M.fill}" stroke-width="1.8"/>`;
        }
        return s;
      }
      case "-":
        return `<path d="M${f2(x1)},${f2(y1)}L${f2(x2)},${f2(y2)}" stroke="${M.fill}" stroke-width="1.8"/><circle cx="${f2(x2)}" cy="${f2(y2)}" r="3" fill="none" stroke="${M.fill}" stroke-width="1.6"/>`;
      case "⋈":
        return `<path d="M${f2(x1)},${f2(y1)}L${f2(x2)},${f2(y2)}" stroke="${M.fill}" stroke-width="3"/><rect x="${f2(mx - 6)}" y="${f2(my - 4)}" width="12" height="8" rx="2" fill="${M.fill}" transform="rotate(${f2(ang)} ${f2(mx)} ${f2(my)})"/><circle cx="${f2(mx)}" cy="${f2(my)}" r="1.8" fill="${M.hi}"/>`;
    }
    return "";
  }
  function crackSVG(s) {
    const r = s.r;
    return `<path class="kn-crack" transform="translate(${f2(s.x)},${f2(s.y)})" d="M${f2(-r * 0.7)},${f2(-r * 0.5)}L${f2(-r * 0.2)},${f2(-r * 0.15)}L${f2(-r * 0.32)},${f2(r * 0.1)}L${f2(r * 0.15)},${f2(r * 0.25)}L${f2(r * 0.05)},${f2(r * 0.5)}L${f2(r * 0.6)},${f2(r * 0.75)}" fill="none" stroke="#0a0a0a" stroke-width="${f2(Math.max(1.5, r * 0.07))}" stroke-linejoin="round"/><path transform="translate(${f2(s.x)},${f2(s.y)})" d="M${f2(-r * 0.7)},${f2(-r * 0.5)}L${f2(-r * 0.2)},${f2(-r * 0.15)}L${f2(-r * 0.32)},${f2(r * 0.1)}L${f2(r * 0.15)},${f2(r * 0.25)}L${f2(r * 0.05)},${f2(r * 0.5)}L${f2(r * 0.6)},${f2(r * 0.75)}" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="${f2(Math.max(0.6, r * 0.02))}" transform-origin="0 0"/>`;
  }
  function bailSVG(x, y, M) {
    return `<g transform="translate(${f2(x)},${f2(y)})"><path d="M0,0L0,-8" stroke="${M.fill}" stroke-width="3"/><ellipse cy="-17" rx="7" ry="10" fill="none" stroke="${M.fill}" stroke-width="3.4"/><ellipse cy="-17" rx="7" ry="10" fill="none" stroke="${M.hi}" stroke-width="0.8" stroke-opacity="0.7"/></g>`;
  }
  function hangGeometry(u, HP) {
    const g = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    const grow = (x0, y0, x1, y1) => {
      g.x0 = Math.min(g.x0, x0);
      g.y0 = Math.min(g.y0, y0);
      g.x1 = Math.max(g.x1, x1);
      g.y1 = Math.max(g.y1, y1);
    };
    const item = u.frame.item;
    let hook = null;
    if (u.anchor === "↥") {
      g.bail = { x: HP.top.x, y: HP.top.y };
      hook = { x: HP.top.x, y: HP.top.y - 27 };
      grow(HP.top.x - 8, HP.top.y - 28, HP.top.x + 8, HP.top.y);
    } else if (item === "pendant" || item === "earrings") {
      g.jump = { x: HP.top.x, y: HP.top.y };
      hook = { x: HP.top.x, y: HP.top.y - 8 };
      grow(HP.top.x - 5, HP.top.y - 9, HP.top.x + 5, HP.top.y);
    }
    if (u.anchor === "⟐") {
      g.claspL = { x: HP.left.x - 8, y: HP.left.y };
      grow(HP.left.x - 23, HP.left.y - 10, HP.left.x, HP.left.y + 10);
    }
    if (u.terminator === "⟐") {
      g.claspR = { x: HP.right.x + 8, y: HP.right.y };
      grow(HP.right.x, HP.right.y - 10, HP.right.x + 23, HP.right.y + 10);
    }
    if (u.terminator === "!") {
      g.drop = { x: HP.bottom.x, y: HP.bottom.y };
      grow(HP.bottom.x - 9, HP.bottom.y, HP.bottom.x + 9, HP.bottom.y + 30);
    }
    if (hook && item === "pendant") {
      g.chain = { x: hook.x, y: hook.y };
      grow(hook.x - 42, hook.y - 30, hook.x + 42, hook.y);
    }
    if (hook && item === "earrings") {
      g.hook = { x: hook.x, y: hook.y };
      grow(hook.x - 4, hook.y - 24, hook.x + 22, hook.y);
    }
    if (item === "necklace") {
      const a = g.claspL ? { x: g.claspL.x - 7, y: g.claspL.y } : HP.left, b = g.claspR ? { x: g.claspR.x + 7, y: g.claspR.y } : HP.right;
      const top = Math.min(HP.top.y, a.y, b.y) - 46;
      g.necklace = { a, b, top };
      grow(Math.min(a.x, b.x) - 22, top + 8, Math.max(a.x, b.x) + 22, Math.max(a.y, b.y));
    }
    if (!isFinite(g.x0)) {
      g.x0 = g.y0 = Infinity;
      g.x1 = g.y1 = -Infinity;
    }
    return g;
  }
  function claspSVG(x, y, M, side = -1) {
    return `<g transform="translate(${f2(x)},${f2(y)})"><path d="M${f2(-side * 7)},0H0" stroke="${M.fill}" stroke-width="2"/><path d="M0,-9L7,0L0,9L-7,0Z" fill="${M.fill}" stroke="${M.hi}" stroke-width="0.8"/><circle r="2" fill="${M.hi}"/></g>`;
  }
  function dropSVG(x, y, M, eng) {
    return `<g transform="translate(${f2(x)},${f2(y)})"><path d="M0,0L0,6" stroke="${M.fill}" stroke-width="2"/><path d="M0,6C7,16 8,24 0,28C-8,24 -7,16 0,6Z" fill="${eng ? "#fff" : "#cfe2ef"}" stroke="${eng ? "#1a1410" : M.fill}" stroke-width="1.6"/><path d="M-2,14Q-4,19 -2,23" stroke="#fff" stroke-opacity="0.8" fill="none"/></g>`;
  }
  function itemSVG(item, bb, M, eng, hang) {
    if (!item) return "";
    const cx2 = (bb.x0 + bb.x1) / 2, cy2 = (bb.y0 + bb.y1) / 2;
    const w = bb.x1 - bb.x0, h = bb.y1 - bb.y0;
    const st2 = `stroke="${eng ? "#1a1410" : M.fill}" fill="none" stroke-opacity="${eng ? 0.7 : 0.55}"`;
    switch (item) {
      case "ring": {
        const R2 = Math.max(w, h) / 2 + 18;
        return `<circle cx="${f2(cx2)}" cy="${f2(cy2)}" r="${f2(R2)}" ${st2} stroke-width="9"/><circle cx="${f2(cx2)}" cy="${f2(cy2)}" r="${f2(R2)}" stroke="${M.hi}" stroke-opacity="0.35" fill="none" stroke-width="1.4"/>`;
      }
      case "signet":
        return `<ellipse cx="${f2(cx2)}" cy="${f2(cy2)}" rx="${f2(w / 2 + 20)}" ry="${f2(h / 2 + 16)}" fill="${eng ? "none" : M.deep}" fill-opacity="0.35" ${st2.replace('fill="none" ', "")} stroke-width="3"/>`;
      case "pendant": {
        const c = hang.chain;
        return c ? `<path d="M${f2(c.x - 40)},${f2(c.y - 28)}L${f2(c.x)},${f2(c.y)}L${f2(c.x + 40)},${f2(c.y - 28)}" ${st2} stroke-width="1.6" stroke-dasharray="3 2"/>` : "";
      }
      case "necklace": {
        const n = hang.necklace;
        return `<path d="M${f2(n.a.x)},${f2(n.a.y)}C${f2(n.a.x - 22)},${f2(n.top)} ${f2(n.b.x + 22)},${f2(n.top)} ${f2(n.b.x)},${f2(n.b.y)}" ${st2} stroke-width="1.6" stroke-dasharray="3 2"/>`;
      }
      case "brooch":
        return `<path d="M${f2(bb.x0 - 14)},${f2(cy2 + h * 0.18)}L${f2(bb.x1 + 14)},${f2(cy2 + h * 0.18)}" ${st2} stroke-width="3"/><circle cx="${f2(bb.x1 + 14)}" cy="${f2(cy2 + h * 0.18)}" r="3" fill="${eng ? "#1a1410" : M.fill}"/>`;
      case "crown": {
        let p = `M${f2(bb.x0 - 10)},${f2(bb.y0 - 8)}`;
        const k = 5;
        for (let i = 0; i <= k; i++) {
          const xx = bb.x0 - 10 + (w + 20) * i / k;
          p += `L${f2(xx)},${f2(bb.y0 - (i % 2 ? 8 : 30))}`;
        }
        return `<path d="${p}" ${st2} stroke-width="2.4"/>`;
      }
      case "earrings": {
        const k = hang.hook;
        return k ? `<path d="M${f2(k.x)},${f2(k.y)}C${f2(k.x)},${f2(k.y - 26)} ${f2(k.x + 20)},${f2(k.y - 26)} ${f2(k.x + 16)},${f2(k.y - 10)}" ${st2} stroke-width="2.4"/>` : "";
      }
      case "fibula":
        return `<path d="M${f2(bb.x0 - 18)},${f2(bb.y1 + 8)}Q${f2(cx2)},${f2(bb.y1 + 26)} ${f2(bb.x1 + 18)},${f2(bb.y1 + 8)}" ${st2} stroke-width="3"/>`;
      case "reliquary":
        return `<path d="M${f2(bb.x0 - 16)},${f2(bb.y1 + 14)}V${f2(cy2)}A${f2(w / 2 + 16)},${f2(w / 2 + 16)} 0 0,1 ${f2(bb.x1 + 16)},${f2(cy2)}V${f2(bb.y1 + 14)}Z" ${st2} stroke-width="3"/>`;
    }
    return "";
  }
  function groundSVG(g, x0, y0, x1, y1, eng, defs, uid2, hp) {
    if (g === "none") return "";
    const w = x1 - x0, h = y1 - y0, rx = 14;
    const R2 = (fill, extra = "") => `<rect x="${f2(x0)}" y="${f2(y0)}" width="${f2(w)}" height="${f2(h)}" rx="${rx}" fill="${fill}" ${extra}/>`;
    if (g.startsWith("enamel:")) {
      const c = g.slice(7);
      if (eng) {
        const h2 = MELODIES[c] && MELODIES[c].hatch;
        return R2(h2 && h2 !== "none" ? `url(#${hp}-${h2})` : "#fbf7ee", 'stroke="#1a1410" stroke-width="1.2"');
      }
      const id2 = "kn-gr" + uid2(), fill = (ENAMELS[c] || ENAMELS.blu).fill;
      defs.push(`<radialGradient id="${id2}" cx="0.45" cy="0.4" r="0.8"><stop offset="0" stop-color="#ffffff" stop-opacity="0.16"/><stop offset="0.6" stop-color="#ffffff" stop-opacity="0.03"/><stop offset="1" stop-color="#000000" stop-opacity="0.18"/></radialGradient>`);
      return R2(fill, 'stroke="rgba(0,0,0,0.35)" stroke-width="1"') + R2(`url(#${id2})`) + `<path d="M${f2(x0 + 12)},${f2(y0 + 9)}L${f2(x0 + w * 0.35)},${f2(y0 + 9)}" stroke="#fff" stroke-opacity="0.35" stroke-width="2" stroke-linecap="round"/>`;
    }
    if (eng) {
      const hatch = GROUND_HATCH[g];
      return R2(hatch ? `url(#${hp}-${hatch})` : "#fbf7ee", 'stroke="#1a1410" stroke-width="1.2"');
    }
    const id = "kn-gr" + uid2();
    switch (g) {
      case "gold":
        defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8892a"/><stop offset="0.45" stop-color="#e6c066"/><stop offset="1" stop-color="#a87a1e"/></linearGradient>`);
        defs.push(`<pattern id="${id}p" patternUnits="userSpaceOnUse" width="9" height="9"><path d="M0,9L9,0" stroke="#7a5a10" stroke-opacity="0.18" stroke-width="0.8"/></pattern>`);
        return R2(`url(#${id})`) + R2(`url(#${id}p)`);
      case "black":
        defs.push(`<radialGradient id="${id}" cx="0.5" cy="0.45" r="0.7"><stop offset="0" stop-color="#26262c"/><stop offset="1" stop-color="#0c0c0e"/></radialGradient>`);
        return R2(`url(#${id})`, 'stroke="#000" stroke-width="1"');
      case "nacre":
        defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0.6"><stop offset="0" stop-color="#f4eee6"/><stop offset="0.35" stop-color="#e4eef4"/><stop offset="0.7" stop-color="#f3e4ee"/><stop offset="1" stop-color="#eaf2e6"/></linearGradient>`);
        return R2(`url(#${id})`, 'stroke="#d8d0c4" stroke-width="1"');
      case "crystal":
        defs.push(`<pattern id="${id}" patternUnits="userSpaceOnUse" width="16" height="16"><path d="M16,0H0V16" fill="none" stroke="#9fc4dc" stroke-opacity="0.35" stroke-width="0.6"/></pattern>`);
        return R2(`url(#${id})`) + R2("rgba(210,232,248,0.16)", 'stroke="rgba(255,255,255,0.65)" stroke-width="1.4"') + `<path d="M${f2(x0 + 10)},${f2(y0 + 8)}L${f2(x0 + w * 0.4)},${f2(y0 + 8)}" stroke="#fff" stroke-opacity="0.5" stroke-width="2" stroke-linecap="round"/>`;
      case "wood": {
        let s = R2("#6b4528");
        for (let i = 0; i < 9; i++) s += `<path d="M${f2(x0)},${f2(y0 + h * (i + 0.5) / 9)}Q${f2(x0 + w / 2)},${f2(y0 + h * (i + 0.5) / 9 + (i % 2 ? 6 : -6))} ${f2(x1)},${f2(y0 + h * (i + 0.5) / 9)}" stroke="#4a2e18" stroke-opacity="0.5" fill="none"/>`;
        return s;
      }
      case "bone": {
        let s = R2("#ece2c8", 'stroke="#c8bb98" stroke-width="1"');
        for (let i = 0; i < 6; i++) s += `<path d="M${f2(x0 + 6)},${f2(y0 + h * (i + 0.5) / 6)}H${f2(x1 - 6)}" stroke="#d6caa8" stroke-opacity="0.6"/>`;
        return s;
      }
      case "mirror":
        defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#aeb6bd"/><stop offset="0.5" stop-color="#eef2f5"/><stop offset="1" stop-color="#9aa3ab"/></linearGradient>`);
        return R2(`url(#${id})`, 'stroke="#7a838a" stroke-width="1.5"') + `<path d="M${f2(x0 + w * 0.15)},${f2(y1 - 8)}L${f2(x0 + w * 0.45)},${f2(y0 + 8)}M${f2(x0 + w * 0.3)},${f2(y1 - 8)}L${f2(x0 + w * 0.55)},${f2(y0 + 8)}" stroke="#fff" stroke-opacity="0.55" stroke-width="5"/>`;
    }
    return "";
  }

  // src/ui/state.js
  var state = {
    ast: null,
    selected: null,
    light: "day",
    theme: "night",
    trans: {},
    // свои переводы по редакциям: каноническая нотация → текст
    trPrev: null,
    // перевод прежней редакции, если у новой своего нет
    note: null,
    // пояснение к загруженному образцу (например, черновик герба)
    past: [],
    future: [],
    listeners: []
  };
  var MAX_HISTORY = 200;
  function onChange(fn) {
    state.listeners.push(fn);
  }
  function emit(reason) {
    for (const fn of state.listeners) fn(reason);
  }
  function commit(ast, opts2 = {}) {
    if (!ast) return;
    if (state.ast) {
      const oldKey = serialize(state.ast), newKey = serialize(ast);
      if (oldKey !== newKey) {
        if (state.trans[oldKey] && !state.trans[newKey]) state.trPrev = state.trans[oldKey];
        else if (state.trans[newKey]) state.trPrev = null;
      }
    }
    if (state.ast && !opts2.noHistory) {
      state.past.push(serialize(state.ast));
      if (state.past.length > MAX_HISTORY) state.past.shift();
      state.future.length = 0;
    }
    state.ast = ast;
    if (opts2.select !== void 0) state.selected = opts2.select;
    if (opts2.note !== void 0) state.note = opts2.note;
    writeHash();
    emit(opts2.reason || "edit");
  }
  function loadText(text, opts2 = {}) {
    const r = parse(text);
    if (!r.ast) return r.errors;
    commit(r.ast, Object.assign({ select: null }, opts2));
    return null;
  }
  function undo() {
    if (!state.past.length) return;
    state.future.push(serialize(state.ast));
    state.ast = parse(state.past.pop()).ast;
    state.selected = null;
    writeHash();
    emit("undo");
  }
  function redo() {
    if (!state.future.length) return;
    state.past.push(serialize(state.ast));
    state.ast = parse(state.future.pop()).ast;
    state.selected = null;
    writeHash();
    emit("redo");
  }
  function select(id) {
    state.selected = id;
    emit("select");
  }
  function setLight(l) {
    state.light = l;
    savePref("light", l);
    emit("light");
  }
  function setTheme(t) {
    state.theme = t;
    savePref("theme", t);
    emit("theme");
  }
  function currentTr() {
    return state.ast ? state.trans[serialize(state.ast)] || "" : "";
  }
  function setUserTr(t, ast = state.ast) {
    if (!ast) return;
    const k = serialize(ast);
    if (t) state.trans[k] = t;
    else delete state.trans[k];
    if (t) state.trPrev = null;
    writeHash();
  }
  var hashTimer = null;
  function writeHash() {
    clearTimeout(hashTimer);
    hashTimer = setTimeout(() => {
      if (!state.ast) return;
      let h = "n=" + encodeURIComponent(serialize(state.ast));
      const tr = state.trans[serialize(state.ast)];
      if (tr) h += "&tr=" + encodeURIComponent(tr);
      try {
        history.replaceState(null, "", "#" + h);
      } catch (e) {
        location.hash = h;
      }
    }, 250);
  }
  function readHash() {
    const h = decodeURIComponent((location.hash || "").slice(1).replace(/\+/g, "%20"));
    if (!h) return null;
    const out = { text: null, tr: "" };
    if (h.startsWith("n=") || h.includes("&tr=")) {
      const raw = (location.hash || "").slice(1);
      for (const part of raw.split("&")) {
        const [k, ...v] = part.split("=");
        const val = decodeURIComponent(v.join("="));
        if (k === "n") out.text = val;
        if (k === "tr") out.tr = val;
      }
    } else out.text = h;
    return out;
  }
  function loadPref(k, d) {
    try {
      const v = localStorage.getItem("kamena." + k);
      return v == null ? d : v;
    } catch (e) {
      return d;
    }
  }
  function savePref(k, v) {
    try {
      localStorage.setItem("kamena." + k, v);
    } catch (e) {
    }
  }

  // src/ui/panels.js
  var esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  var mini = 0;
  function miniStone(mat, opts2 = {}, size = 20, extra = {}) {
    const e = LEX[mat];
    const st2 = Object.assign({ id: "m" + mat + ++mini, mat, color: e && e.colors ? e.colors[0] : null, cut: e ? e.defaultCut : "cab", orient: { flip: "↑", axis: null, tremble: false }, setting: "bez" }, extra);
    const r = stoneSVG(st2, size / 2, size / 2, size * 0.42, { theme: opts2.theme, light: opts2.light, uid: () => "mi" + ++mini });
    return `<svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><defs>${r.defs}</defs>${r.svg}</svg>`;
  }
  var HC = { bearing: "9–10", full: "7–8", limited: "5–7", peripheral: "<5" };
  function trayHTML(group, query, opts2) {
    const q = (query || "").trim().toLowerCase().replace(/ё/g, "е");
    const match = (e) => !q || [e.code, e.name, e.gloss, FIELDS[e.field], FAMILIES[e.family]].join(" ").toLowerCase().replace(/ё/g, "е").includes(q);
    const groups = {};
    for (const e of LEXICON) {
      if (!match(e)) continue;
      const k = group === "family" ? FAMILIES[e.family] : FIELDS[e.field];
      (groups[k] = groups[k] || []).push(e);
    }
    const keys = Object.keys(groups);
    if (!keys.length) return '<p class="empty">Ничего не нашлось.</p>';
    return keys.map((k) => `<div class="tray-group"><h4>${esc(k)}</h4><div class="chips">` + groups[k].map((e) => `<span class="chip h-${hardnessClass(e)}" draggable="true" data-mat="${e.code}" title="${esc(e.name)} — ${esc(e.gloss.replace(/-/g, " "))}; твёрдость ${e.mohs.join("–")}${e.organic ? "; органика" : ""}; огранки: ${esc(e.cuts.map((c) => CUTS[c].name).join(", "))}">${miniStone(e.code, opts2)}${esc(e.name)}<span class="hc">${HC[hardnessClass(e)]}</span></span>`).join("") + "</div></div>").join("");
  }
  function frameBarHTML(u) {
    const f3 = u.frame;
    const sel = (name, val, entries, empty) => `<select data-frame="${name}">${empty ? `<option value="">${empty}</option>` : ""}${entries.map(([k, v]) => `<option value="${k}"${k === val ? " selected" : ""}>${esc(v)}</option>`).join("")}</select>`;
    return [
      `<label>подложка ${sel("ground", f3.ground, Object.entries(GROUNDS).map(([k, g]) => [k, g.name]))}</label>` + (f3.ground === "enamel" ? ` <label>цвет эмали ${sel("groundColor", f3.groundColor || "blu", Object.entries(ENAMELS).map(([k, e]) => [k, `${e.fem} — ${e.world.split(":")[0]}`]))}</label>` : ""),
      `<label>металл ${sel("metal", f3.metal, Object.entries(METALS).map(([k, m]) => [k, `${m.name} — ${m.mood}`]))}</label>`,
      `<label>изделие ${sel("item", f3.item || "", Object.entries(ITEMS).map(([k, i]) => [k, i.name]), "—")}</label>`,
      `<label>носить ${sel("wear", f3.wear || "", Object.entries(WEAR).map(([k, w]) => [k, w.name]), "—")}</label>`,
      `<label>якорь ${sel("anchor", u.anchor || "", [["↥", "ушко ↥"], ["⟐", "замок ⟐"]], "нет")}</label>`,
      `<label>конец ${sel("terminator", u.terminator || "", [["⟐", "замок ⟐"], ["!", "капля !"]], "нет")}</label>`,
      `<label>футляр ${sel("case", f3.case || "", Object.entries(CASES).map(([k, c]) => [k, c.name]), "—")}</label>`,
      `<label>девиз <input data-frame="motto" type="text" value="${esc(f3.motto || "")}" placeholder="гравировка на обороте" style="width:170px"></label>`
    ].join("");
  }
  function inspectorHTML(u, id, opts2, issues) {
    if (!u) return "";
    const h = id ? find(u, id) : null;
    if (!h || h.node.type !== "stone" && h.node.type !== "pave") {
      return `<h2>Камень</h2><p class="empty">Выберите камень на верстаке, чтобы задать огранку, ориентацию, оправу и ранг. Нового — возьмите из лотка.</p>`;
    }
    const st2 = h.node.type === "pave" ? h.node.stone : h.node;
    const e = LEX[st2.mat];
    if (!e) return `<p class="empty">Неизвестный вид ${esc(st2.mat)}</p>`;
    const myIssues = (issues || []).filter((i) => i.ids.includes(st2.id));
    const btn = (attr, val, label, on, dis, title) => `<button data-${attr}="${esc(val)}"${on ? ' class="on"' : ""}${dis ? " disabled" : ""}${title ? ` title="${esc(title)}"` : ""}>${label}</button>`;
    const cutBtns = Object.keys(CUTS).map((c) => btn("cut", c, CUTS[c].name, st2.cut === c, !e.cuts.includes(c), e.cuts.includes(c) ? `${CUTS[c].pos}; ${CUTS[c].aspect}` : `${e.name} так не режут (§4.5)`)).join("");
    const guest = h.key === "inlays", cadence = h.key === "cadence";
    const GUEST_SETTINGS = ["flu", "bez", "pra"];
    const setBtns = Object.keys(SETTINGS).map((s) => btn("setting", s, SETTINGS[s].name, st2.setting === s, guest && !GUEST_SETTINGS.includes(s), guest && !GUEST_SETTINGS.includes(s) ? "в гнезде камня — только заподлицо, глухая или крапановая оправа (§5.8)" : SETTINGS[s].meaning)).join("");
    const role = guest ? `<div class="mean">Вставка в гнезде: ${esc((LEX[h.parent.mat] || {}).name || h.parent.mat)} — носитель (§5.8)</div>` : cadence ? '<div class="mean">Каденционный знак (§9.6)</div>' : "";
    const pleo = e.pleo ? ["a", "b", "c"].filter((a) => e.pleo[a]).map((a) => btn("axis", a, "↺" + a, st2.orient.axis === a, false, e.pleo[a].gloss.replace(/-/g, " "))).join("") + btn("axis", "", "нет", !st2.orient.axis) : "";
    const colors = e.colors ? e.colors.map((c) => btn("color", c, `<i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${colorDot(c)}"></i> ${MELODIES[c].name}`, st2.color === c, false, MELODIES[c].melody + ": " + MELODIES[c].meaning)).join("") : "";
    const rankOpts = ["", 1, 2, 3, 4, 5].map((r) => `<option value="${r}"${(st2.rank == null ? "" : st2.rank) === r ? " selected" : ""}>${r === "" ? "по соседям" : r}</option>`).join("");
    const parentKinds = ancestors(u, h.node.id).map((a) => a.type);
    return `
  <div class="insp-title">${miniStone(st2.mat, opts2, 40, { cut: st2.cut, color: st2.color, orient: st2.orient })}<div><b>${esc(e.name)}</b> <code>${e.code}</code><small>${esc(FIELDS[e.field])} · «${esc(e.gloss.replace(/-/g, " "))}» · ${esc(FAMILIES[e.family])}</small>
  <small>Моос ${e.mohs[0] === e.mohs[1] ? e.mohs[0] : e.mohs.join("–")}${e.cleavage === "perfect" ? " · совершенная спайность" : ""} · ${{ transparent: "прозрачный", translucent: "просвечивает", opaque: "непрозрачный" }[e.optic]}${e.organic ? " · органика" : ""}</small></div></div>
  ${role}
  <div class="row"><span>вид</span><select data-mat>${LEXICON.map((x) => `<option value="${x.code}"${x.code === st2.mat ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select></div>
  ${e.colors ? `<div class="row"><span>цвет</span><div class="opts">${colors}</div></div>` : ""}
  <div class="row"><span>огранка</span><div class="opts">${cutBtns}</div></div>
  <div class="mean">${esc(CUTS[st2.cut].pos)}${CUTS[st2.cut].aspect !== "—" ? ", " + esc(CUTS[st2.cut].aspect) : ""}</div>
  <div class="row"><span>ориентация</span><div class="opts">${btn("flip", "↑", "↑ площадкой", st2.orient.flip === "↑", false, "утверждение")}${btn("flip", "↓", "↓ калеттой", st2.orient.flip === "↓", false, "ирония или вопрос")}${btn("tremble", st2.orient.tremble ? "0" : "1", "≈ дрожит", st2.orient.tremble, false, "модус возможного; снимает нагрузку")}</div></div>
  ${e.pleo ? `<div class="row"><span>ось</span><div class="opts">${pleo}</div></div>` : ""}
  <div class="row"><span>оправа</span><div class="opts">${setBtns}</div></div>
  <div class="mean">${esc(SETTINGS[st2.setting].meaning)}</div>
  <div class="row"><span>ранг</span><select data-rank>${rankOpts}</select></div>
  ${myIssues.length ? `<ul class="issues">${myIssues.map((i) => `<li class="lv-${i.level}"><span class="lv lv-${i.level}">${LEVELS[i.level]}</span>${esc(i.msg)}</li>`).join("")}</ul>` : ""}
  <div class="btnrow">
    ${cadence ? "" : '<button data-act="left" title="Переставить влево (←)">←</button><button data-act="right" title="Переставить вправо (→)">→</button><button data-act="dup">дублировать</button>'}<button data-act="remove" title="Delete">убрать</button>
  </div>
  ${guest || cadence ? "" : `<div class="btnrow">
    <button data-wrap="group">в группу</button><button data-wrap="ring">в кольцо</button><button data-wrap="ringOpen">в открытое кольцо</button>
    <button data-wrap="rosette">центр розетки</button><button data-wrap="axial">медиатор оси</button>${h.node.type === "stone" ? '<button data-wrap="pave">паве</button>' : ""}
    <button data-act="cadence" title="Малый знак, делающий идиому своей (§9.6)">+ каденция</button>
    ${h.node.type === "stone" ? '<button data-act="inlay" title="Высверлить в камне гнездо и вставить в него камень (§5.8); затем смените вид вставки в лотке">+ гнездо ⊚</button>' : ""}
  </div>`}`;
  }
  function colorDot(c) {
    return { red: "#b3202f", orn: "#e2701e", yel: "#e8b21e", grn: "#23865a", blu: "#2f5aa8", vio: "#8e3a8a", wht: "#e9eef2", blk: "#1b1b20", pnk: "#e7a9b6", brn: "#8a5a3a", smk: "#8a7a6a", irid: "linear-gradient(90deg,#4ad6a0,#5aa0ff,#ff6a8a)" }[c];
  }
  function structBarHTML(u, id) {
    const chain2 = id ? ancestors(u, id) : [];
    const nodes = chain2.length ? chain2 : [u.body];
    const parts = [];
    for (const n of nodes) {
      if (n.type === "seq") {
        parts.push(`<label>${n.group ? "группа" : "последовательность"} <select data-geo="${n.id}">${["line", "stack", "spiral"].map((g) => `<option value="${g}"${n.geo === g ? " selected" : ""}>${GEOMETRIES[g].name} ${GEOMETRIES[g].op}</option>`).join("")}</select></label>`);
        if (n.group) {
          parts.push(`<label>оправа группы <select data-gset="${n.id}"><option value="">—</option>${Object.keys(SETTINGS).map((s) => `<option value="${s}"${n.setting === s ? " selected" : ""}>${SETTINGS[s].name}</option>`).join("")}</select></label>`);
          parts.push(`<label>ранг группы <select data-grank="${n.id}">${["", 1, 2, 3, 4].map((r) => `<option value="${r}"${(n.rank == null ? "" : n.rank) === r ? " selected" : ""}>${r === "" ? "—" : r}</option>`).join("")}</select></label>`);
        }
      } else if (n.type === "ring") {
        parts.push(`<label>кольцо <select data-ringopen="${n.id}"><option value="0"${!n.open ? " selected" : ""}>замкнутое ◯</option><option value="1"${n.open ? " selected" : ""}>открытое ◡</option></select></label>`);
        if (n.open) parts.push(`<button class="mini" data-addgap="${n.id}">+ лакуна</button>`);
      } else if (n.type === "pave") {
        parts.push(`<label>паве: камней <input type="number" min="2" max="60" value="${n.n}" data-pave="${n.id}" style="width:64px"></label>`);
      } else if (n.type === "rosette") {
        parts.push(`<span>розетка</span><button class="mini" data-addray="${n.id}">+ луч</button>`);
      } else if (n.type === "axial") {
        parts.push(`<label><input type="checkbox" data-counter="${n.id}"${n.counter ? " checked" : ""}> ось с переменой цветов ⇄</label>`);
      } else if (n.type === "marshal") {
        parts.push(`<span>текст: ${esc(MARSHAL[n.mode].name)}</span>`);
      }
      if (!chain2.length) break;
    }
    parts.push(`<button class="mini" data-act="add" title="Добавить горный хрусталь после выбранного камня — затем смените вид в лотке">+ камень</button>`);
    parts.push(`<span class="sep">текст:</span>` + Object.entries(MARSHAL).map(([k, m]) => `<button class="mini${u.body.type === "marshal" && u.body.mode === k ? " on" : ""}" data-marshal="${k}" title="${esc(m.meaning)}">${m.sign} ${esc(m.name)}</button>`).join("") + (u.body.type === "marshal" ? '<button class="mini" data-marshal="">одно высказывание</button>' : ""));
    return parts.join("");
  }
  function treeHTML(u, sel) {
    const lab = (n) => {
      switch (n.type) {
        case "stone":
          return `<span class="tnode${n.id === sel ? " sel" : ""}" data-id="${n.id}">${esc(nameOf(n))} <code>${esc(serStone(n))}</code></span>`;
        case "gap":
          return `<span class="tnode" data-id="${n.id}">лакуна __</span>`;
        case "pave":
          return `<span class="tnode${n.stone.id === sel ? " sel" : ""}" data-id="${n.stone.id}">паве ×${n.n}: ${esc(nameOf(n.stone))}</span>`;
        default:
          return "";
      }
    };
    const walk = (n) => {
      const cad = n.cadence ? `<li>+ каденция: ${lab(n.cadence)}</li>` : "";
      switch (n.type) {
        case "stone":
          return `<li>${lab(n)}${n.inlays && n.inlays.length ? `<ul>${n.inlays.map((g) => `<li>⊚ ${lab(g)}</li>`).join("")}</ul>` : ""}</li>${cad}`;
        case "gap":
        case "pave":
          return `<li>${lab(n)}</li>${cad}`;
        case "seq":
          return `<li>${n.group ? "группа" : ""} ${GEOMETRIES[n.geo].name}${n.setting ? " {" + n.setting + "}" : ""}${n.rank != null ? " [" + n.rank + "]" : ""}<ul>${n.items.map((it, k) => (k ? `<li class="op">${opLabel(n.ops[k - 1], n.geo)}</li>` : "") + walk(it)).join("")}</ul></li>${cad}`;
        case "ring":
          return `<li>${n.open ? "открытое кольцо ◡" : "кольцо ◯"}<ul>${n.seq.items.map((it, k) => (k ? `<li class="op">${opLabel(n.seq.ops[k - 1], "line")}</li>` : "") + walk(it)).join("")}</ul></li>${cad}`;
        case "rosette":
          return `<li>розетка ⊙<ul><li>центр<ul>${walk(n.center)}</ul></li><li>лучи<ul>${n.rays.map(walk).join("")}</ul></li></ul></li>${cad}`;
        case "marshal":
          return `<li>${esc(MARSHAL[n.mode].name)} ${MARSHAL[n.mode].sign}<ul>${n.parts.map((p, k) => `<li>часть ${k + 1}<ul>${walk(p)}</ul></li>`).join("")}</ul></li>`;
        case "axial":
          return `<li>ось ∣${n.counter ? " ⇄" : ""}<ul><li>A<ul>${walk(n.a)}</ul></li><li>M<ul>${walk(n.m)}</ul></li><li>B<ul>${walk(n.b)}</ul></li></ul></li>${cad}`;
      }
      return "";
    };
    return `<ul>${walk(u.body)}</ul>`;
  }
  function serStone(n) {
    let s = n.mat + (n.color ? `[${n.color}]` : "") + "." + n.cut;
    if (n.orient.flip === "↓") s += "↓";
    if (n.orient.axis) s += "↺" + n.orient.axis;
    if (n.orient.tremble) s += "≈";
    return s + `{${n.setting}}` + (n.rank != null ? `[${n.rank}]` : "");
  }
  function opLabel(op, geo) {
    if (op.kind === "geo") return { line: "·", stack: "⇑", spiral: "↝" }[geo];
    return op.join === "=med" ? `=·${op.via}·` : op.join + " " + JOINS[op.join].name;
  }
  function glossHTML(reading) {
    const g = reading.gloss;
    const abbrd = (s) => esc(s).replace(/([А-ЯЁA-Z0-9+−-]{1,7})/g, (m) => GLOSS_ABBR[m] ? `<abbr title="${esc(GLOSS_ABBR[m])}">${m}</abbr>` : m);
    return `<div class="gcols">${g.map((x) => `<div class="gcol" data-id="${x.id}"><span class="gn">${esc(x.notation)}</span><span class="gg">${abbrd(x.gloss)}</span><span class="gw">${esc(x.word)}</span></div>`).join("")}</div><div class="fg">${esc(reading.frameGloss)}</div>`;
  }
  function pragHTML(p) {
    const row = (k, v) => `<dt>${k}</dt><dd>${esc(v)}</dd>`;
    return (p.text ? row("текст", p.text) : "") + row("иллокуция", p.illocution.join(", ")) + row("хранение", p.keeping) + (p.motto ? row("девиз", "«" + p.motto + "» — на обороте, для владельца") : "") + row("мир", p.world) + row("наклонение", p.mood) + row("залог", p.voice) + row("время", p.time) + row("лицо", p.persons.length ? p.persons.join(", ") : "нет — монолог без адресата") + row("регистр", p.register) + row("строй", p.dialect);
  }
  function issuesHTML(issues) {
    if (!issues.length) return '<li class="ok">Изделие собирается и читается без замечаний.</li>';
    return issues.map((i, k) => `<li class="lv-${i.level}" data-issue="${k}"><span class="lv lv-${i.level}">${LEVELS[i.level]}</span>${esc(i.msg)}${i.ref ? ` <small>${esc(i.ref)}</small>` : ""}</li>`).join("");
  }
  function stepsHTML(steps, cur) {
    return steps.map((s, k) => `<li data-step="${k}"${k === cur ? ' class="cur"' : ""}><b>${esc(s.title)}.</b> ${esc(s.text)}</li>`).join("");
  }
  function abbrHTML() {
    return Object.entries(GLOSS_ABBR).sort((a, b) => a[0].localeCompare(b[0], "ru")).map(([k, v]) => `<div><code>${esc(k)}</code> — ${esc(v)}</div>`).join("");
  }

  // src/ui/modes.js
  var MEL_ORDER = ["red", "orn", "yel", "grn", "blu", "vio", "pnk", "wht", "smk", "blk", "brn", "irid"];
  function dictHTML(opts2) {
    const fams = [...new Set(LEXICON.map((e) => e.family))];
    const cellsOf = (fam, mel) => LEXICON.filter((e) => e.family === fam && (e.melody === mel && !e.colors || e.colors && e.colors.includes(mel)));
    const rows = fams.map((fam) => {
      const tds = MEL_ORDER.map((mel) => {
        const list = cellsOf(fam, mel);
        if (!list.length) return '<td class="lac" title="лакуна: такого слова нет — нет такого минерала"></td>';
        return `<td>${list.map((e) => `<span class="cell" data-mat="${e.code}" data-color="${e.colors ? mel : ""}" title="${esc(e.name)}: ${esc(e.gloss.replace(/-/g, " "))}">${miniStone(e.code, opts2, 30, e.colors ? { color: mel } : {})}<b>${esc(e.name)}${e.colors ? " <small>[" + mel + "]</small>" : ""}</b><i>${esc(e.gloss.replace(/-/g, " "))}</i></span>`).join("")}</td>`;
      }).join("");
      return `<tr><th class="fam">${esc(FAMILIES[fam])}</th>${tds}</tr>`;
    }).join("");
    const special = LEXICON.filter((e) => !e.colors && !e.melody);
    const head = `<tr><th class="fam"></th>${MEL_ORDER.map((m) => `<th title="${esc(MELODIES[m].meaning)}">${esc(MELODIES[m].name)}<br><i>${MELODIES[m].melody}</i></th>`).join("")}</tr>`;
    const idx = LEXICON.map((e) => `<tr data-mat="${e.code}"><td><code>${e.code}</code></td><td>${esc(e.name)}</td><td>${esc(e.gloss.replace(/-/g, " "))}</td><td>${esc(FIELDS[e.field])}</td><td>${e.mohs[0] === e.mohs[1] ? e.mohs[0] : e.mohs.join("–")}</td><td>${{ none: "—", poor: "несоверш.", distinct: "ясная", perfect: "совершенная" }[e.cleavage]}</td><td>${{ transparent: "прозрачный", translucent: "просвечивает", opaque: "непрозрачный" }[e.optic]}</td><td>${e.cuts.map((c) => CUTS[c].name).join(", ")}</td></tr>`).join("");
    return `<h2>Словарь: корень × мелодия</h2>
  <p class="lead">Строки — минеральные семьи (консонантные корни), столбцы — мелодии (огласовки). Заполненная клетка — лексема; заштрихованная — лакуна языка: такого слова нет, потому что нет такого минерала. Щелчок по камню кладёт его на верстак.</p>
  <div style="overflow:auto"><table class="matrix">${head}${rows}</table></div>
  ${special.length ? `<p class="lead" style="margin-top:12px">Вне матрицы — лексемы, цвет которых зависит от света или выбирается поворотом: ${special.map((e) => `<a href="#" data-mat="${e.code}">${esc(e.name)}</a>`).join(", ")}.</p>` : ""}
  <h2 style="margin-top:20px">По смысловым полям</h2>
  <p class="lead">Лексикон §3: одно поле собирает камни разных корней — так видно, чем «закон» сапфира отличается от «дали» аквамарина.</p>
  <div class="fields">${Object.keys(FIELDS).filter((f3) => LEXICON.some((e) => e.field === f3)).map((f3) => `<div class="field"><h4>${esc(FIELDS[f3])}</h4>${LEXICON.filter((e) => e.field === f3).map((e) => `<a href="#" class="fchip" data-mat="${e.code}">${miniStone(e.code, opts2, 22)}<span><b>${esc(e.name)}</b> — ${esc(e.gloss.replace(/-/g, " "))}</span></a>`).join("")}</div>`).join("")}</div>
  <h2 style="margin-top:20px">Индекс корней и физика</h2>
  <table class="idx"><tr><th>код</th><th>вид</th><th>значение</th><th>поле</th><th>Моос</th><th>спайность</th><th>оптика</th><th>допустимые огранки</th></tr>${idx}</table>`;
  }
  function card(item, opts2, extra) {
    const r = processText(item.text, { light: opts2.light });
    if (!r.ast) return `<div class="card"><h3>${esc(item.title)}</h3><p>Ошибка разбора: ${esc(r.errors[0].msg)}</p></div>`;
    const p = renderPiece(r.ast, { theme: opts2.theme, light: opts2.light, issues: r.issues, info: r.info, idPrefix: "c" + item.id + "_" });
    return `<div class="card" data-id="${item.id}">
    <div class="art">${p.svg}</div>
    <h3>${esc(item.title)}</h3>${item.ref ? `<span class="ref">${esc(item.ref)}</span>` : ""}
    ${extra(r)}
    <div class="actions"><button data-load="${item.id}">на верстак</button></div>
  </div>`;
  }
  function samplesHTML(opts2, idiomMode2) {
    const samples = SAMPLES.map((s) => card(s, opts2, (r) => `
    ${s.translation ? `<p class="tr">«${esc(s.translation)}»</p>` : ""}
    ${s.note ? `<p class="ref">${esc(s.note)}</p>` : ""}
    <p class="ref">Подстрочник: ${esc(r.translation)}</p>`)).join("");
    const idioms = IDIOMS.map((i) => card(i, opts2, (r) => `
    <p class="tr">${idiomMode2[i.id] === "literal" ? "Пословно: " + esc(r.translation) : esc(i.meaning)}</p>
    <div class="seg small" role="group"><button data-idiom="${i.id}" data-way="idiom" aria-pressed="${idiomMode2[i.id] !== "literal"}">идиоматически</button><button data-idiom="${i.id}" data-way="literal" aria-pressed="${idiomMode2[i.id] === "literal"}">пословно</button></div>`)).join("");
    return `<h2>Образцовые тексты</h2><p class="lead">Пять текстов спецификации (§11), герб Mírë Nolmeo и четыре образца версии 1.2 (хиазм, союз, родословная, притязание) — по грамматике Camena 1.4; в гербе центр — опал с гнёздами (§5.8), поле — синяя эмаль (§7.2).</p><div class="cards">${samples}</div>
  <h2 style="margin-top:22px">Идиомы</h2><p class="lead">Застывшие композиции (§9.5): их значение не складывается из значений камней. Малый каденционный знак делает идиому «своей», не разрушая её (§9.6).</p><div class="cards">${idioms}</div>`;
  }
  function apoHTML(opts2, opened) {
    const cards = APOPHATIC.map((a) => {
      const r = processText(a.start, { light: opts2.light });
      const p = renderPiece(r.ast, { theme: opts2.theme, light: opts2.light, issues: r.issues, info: r.info, idPrefix: "a" + a.id + "_" });
      const bad = r.issues.filter((i) => i.level !== "marked");
      const verdict2 = bad.length ? bad.map((i) => `<span class="lv lv-${i.level}">${LEVELS[i.level]}</span>${esc(i.msg)}`).join("<br>") : "Изделие собирается — но посмотрите, что оно на самом деле говорит.";
      let fixPart = "";
      if (opened[a.id] && a.fix) {
        const rf = processText(a.fix, { light: opts2.light });
        const pf = renderPiece(rf.ast, { theme: opts2.theme, light: opts2.light, issues: rf.issues, info: rf.info, idPrefix: "af" + a.id + "_" });
        fixPart = `<p class="ref">${esc(a.hint)}</p><div class="art">${pf.svg}</div><p class="ref">Подстрочник: ${esc(rf.translation)}</p><p class="lesson">${esc(a.lesson)}</p>`;
      }
      return `<div class="card" data-id="${a.id}">
      <div class="art">${p.svg}</div>
      <h3>${esc(a.title)}</h3><span class="ref">Прил. ${esc(a.ref)}</span>
      <p>${esc(a.aim)}</p>
      <p class="verdict">${verdict2}</p>
      <p class="ref">Подстрочник: ${esc(r.translation)}</p>
      ${fixPart}
      <div class="actions"><button data-load="${a.id}">попробовать на верстаке</button>${opened[a.id] ? "" : `<button data-open="${a.id}">что говорит материя</button>`}</div>
    </div>`;
    }).join("");
    return `<h2>Апофатика</h2><p class="lead">То, что Камена структурно сказать не может, — её выразительный предел (Прил. D). Здесь можно попробовать сказать невозможное и увидеть, в каком месте материя отказывается.</p><div class="cards">${cards}</div>`;
  }

  // src/ui/riddles.js
  var POOL = LEXICON.filter((e) => !e.service && !e.colors && e.mohs[0] >= 7 && !e.pleo && e.code !== "ALX").map((e) => e.code);
  var FRAMES = ["⟦GROUND: nacre; METAL: Au⟧", "⟦GROUND: gold; METAL: Au⟧", "⟦GROUND: black; METAL: Ag⟧", "⟦GROUND: none; METAL: Pt⟧", "⟦GROUND: mirror; METAL: Au⟧", "⟦GROUND: wood; METAL: Cu⟧"];
  function rnd(n) {
    return Math.floor(Math.random() * n);
  }
  function pick(a) {
    return a[rnd(a.length)];
  }
  function distinct(k) {
    const s = /* @__PURE__ */ new Set();
    while (s.size < k) s.add(pick(POOL));
    return [...s];
  }
  var cut = (m) => ["CAR", "ONX", "AGT", "CHA", "CHR", "RQZ"].includes(m) ? "cab" : "fac";
  var st = (m, set, rank) => `${m}.${cut(m)}{${set}}` + (rank ? `[${rank}]` : "");
  var TEMPLATES = [
    () => {
      const [c, a, b] = distinct(3);
      return `${st(c, "bez", 1)} ⊙ {${st(a, "pra", 2)}, ${st(b, "pra", 2)}}`;
    },
    () => {
      const [a, b, c] = distinct(3);
      return `${st(a, "bez")} ⇑ ${st(b, "bez")} ⇑ ${st(c, "bez")}`;
    },
    () => {
      const [a, b] = distinct(2);
      return `${st(a, "bez", 1)} - ${st(b, "wir", 2)}`;
    },
    () => {
      const [a, b, c] = distinct(3);
      return `◯[${st(a, "bez")} · ${st(b, "bez")} · ${st(c, "bez")} · ${st(a, "bez")}]`;
    },
    () => {
      const [a, m, b] = distinct(3);
      return `[${st(a, "bez", 2)} ∣ ${st(m, "bez", 1)} ∣ ${st(b, "bez", 2)}]`;
    },
    () => {
      const [a, b] = distinct(2);
      return `${st(a, "bez")} ~ ${st(b, "bez")}`;
    },
    () => {
      const [a, b, c] = distinct(3);
      return `${st(a, "bez")} ↝ ${st(b, "bez")} ↝ ${st(c, "bez")}`;
    }
  ];
  function makePiece() {
    for (let k = 0; k < 20; k++) {
      const text = pick(FRAMES) + " " + pick(TEMPLATES)();
      const r = processText(text);
      if (r.ast && !r.issues.some((i) => i.level !== "marked")) return { text, translation: r.translation, r };
    }
    return null;
  }
  function triple() {
    const out = [];
    let guard = 0;
    while (out.length < 3 && guard++ < 60) {
      const p = makePiece();
      if (p && !out.some((o) => o.translation === p.translation)) out.push(p);
    }
    return out;
  }
  function newRiddle(kind) {
    const ps = triple();
    const answer = rnd(ps.length);
    return { kind: kind || pick(["what", "which", "build"]), ps, answer, chosen: null };
  }
  function art(p, opts2, prefix) {
    const svg = renderPiece(p.r.ast, { theme: opts2.theme, light: opts2.light, issues: p.r.issues, info: p.r.info, idPrefix: prefix, showGuides: false }).svg;
    return `<div class="art">${svg}</div>`;
  }
  function riddlesHTML(rd, score2, opts2) {
    const head = `<h2>Загадки</h2><p class="lead">Ответ проверяется чтением: верно любое изделие, которое говорит то же самое. Счёт: <b>${score2.ok}</b> из <b>${score2.all}</b>.</p>
    <div class="seg" role="group" style="margin-bottom:12px"><button data-rkind="what" aria-pressed="${rd.kind === "what"}">что сказано?</button><button data-rkind="which" aria-pressed="${rd.kind === "which"}">какое изделие?</button><button data-rkind="build" aria-pressed="${rd.kind === "build"}">соберите</button></div>`;
    const target = rd.ps[rd.answer];
    if (rd.kind === "what") {
      return head + `<div class="riddle"><div class="card">${art(target, opts2, "rq")}<p>Что говорит это изделие?</p>
      <div class="ropts">${rd.ps.map((p, k) => `<button data-rans="${k}" class="${rd.chosen == null ? "" : k === rd.answer ? "right" : k === rd.chosen ? "wrong" : ""}">${esc(p.translation)}</button>`).join("")}</div>
      ${verdict(rd)}</div></div>`;
    }
    if (rd.kind === "which") {
      return head + `<div class="riddle"><p class="tr big">«${esc(target.translation)}»</p><p>Какое изделие это говорит?</p>
      <div class="cards">${rd.ps.map((p, k) => `<div class="card ${rd.chosen == null ? "" : k === rd.answer ? "right" : k === rd.chosen ? "wrong" : ""}">${art(p, opts2, "rw" + k)}<div class="actions"><button data-rans="${k}">это</button></div></div>`).join("")}</div>
      ${verdict(rd)}</div>`;
    }
    return head + `<div class="riddle"><p>Соберите на верстаке изделие, которое скажет:</p><p class="tr big">«${esc(target.translation)}»</p>
    <p class="ref">Подойдёт любое изделие с таким подстрочником — не обязательно задуманное. Подсказка: в задуманном ${target.r.info.stones.length} камн${target.r.info.stones.length < 5 ? "я" : "ей"}.</p>
    <div class="actions"><button data-rbuild="1">собрать на верстаке</button><button data-rshow="1">показать задуманное</button></div>
    ${rd.shown ? `<div class="card" style="max-width:420px">${art(target, opts2, "rs")}<p class="ref mono">${esc(target.text)}</p></div>` : ""}</div>`;
  }
  function verdict(rd) {
    if (rd.chosen == null) return "";
    const ok = rd.chosen === rd.answer;
    return `<p class="verdict ${ok ? "right" : "wrong"}">${ok ? "Верно." : "Неверно — верный ответ отмечен."} <button data-rnext="1">следующая</button></p>`;
  }
  function checkBuild(rd, translation) {
    return rd && rd.kind === "build" && translation === rd.ps[rd.answer].translation;
  }

  // src/ui/export.js
  function download(name, blob) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1e3);
  }
  function fileBase(result2) {
    const g = result2.reading && result2.reading.gloss && result2.reading.gloss[0];
    return "kamena-" + (g ? g.notation.replace(/[^A-Za-z0-9]+/g, "-") : "izdelie").toLowerCase();
  }
  function standalone(u, result2, opts2) {
    const p = renderPiece(u, { theme: opts2.theme, light: opts2.light, issues: result2.issues, info: result2.info, showGuides: false, idPrefix: "x" });
    const bg = opts2.theme === "engraving" ? "#f8f4ea" : "#1a1f2c";
    const [x0, y0, W, H] = p.viewBox;
    return { svg: p.svg.replace("<defs>", `<rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="${bg}"/><defs>`), W, H };
  }
  function exportSVG(u, result2, opts2) {
    const s = standalone(u, result2, opts2);
    download(fileBase(result2) + ".svg", new Blob([s.svg], { type: "image/svg+xml" }));
  }
  function exportPNG(u, result2, opts2) {
    const s = standalone(u, result2, opts2);
    const scale = 3;
    const img = new Image();
    const url = URL.createObjectURL(new Blob([s.svg], { type: "image/svg+xml" }));
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = Math.round(s.W * scale);
      c.height = Math.round(s.H * scale);
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => download(fileBase(result2) + ".png", b), "image/png");
    };
    img.src = url;
  }
  var MM = 0.25;
  function stlTriangles(u, result2) {
    const L2 = layout(u, result2.info);
    const tris = [];
    const T2 = (a, b, c) => tris.push([a, b, c]);
    const bb = L2.bbox;
    const pad = 20;
    const plate = u.frame.ground === "none" ? 0.8 : 2;
    box(T2, (bb.x0 - pad) * MM, -(bb.y1 + pad) * MM, 0, (bb.x1 + pad) * MM, -(bb.y0 - pad) * MM, plate);
    for (const rg of L2.rings) if (rg.kind === "ring" || rg.kind === "ringOpen") torusFlat(T2, rg.x * MM, -rg.y * MM, plate, rg.R * MM, 0.9, 0.7, rg.kind === "ringOpen" ? rg.span : Math.PI * 2, rg.kind === "ringOpen" ? -rg.start - rg.span : 0);
    for (const j of L2.joins) {
      const op = j.op || {};
      if (op.kind !== "join") continue;
      const w = op.join === "=" || op.join === "=med" ? 1.6 : op.join === "⋈" ? 1.2 : 0.6;
      bar(T2, j.x1 * MM, -j.y1 * MM, j.x2 * MM, -j.y2 * MM, plate, w, op.join === "~" ? 0.6 : 0.9);
    }
    for (const s of L2.stones) {
      const x = s.x * MM, y = -s.y * MM, r = s.r * MM;
      const e = LEX[s.st.mat];
      const set = s.st.setting;
      if (set === "bez" || set === "flu" || set === "pav") annulus(T2, x, y, plate, r * 0.9, r * (set === "flu" ? 1.38 : 1.08), set === "flu" ? r * 0.25 : r * 0.35, 32);
      if (set === "pra") for (let i = 0; i < 6; i++) {
        const a = Math.PI / 6 + i * Math.PI / 3;
        cyl(T2, x + Math.cos(a) * r * 0.98, y + Math.sin(a) * r * 0.98, plate, r * 0.12, r * 0.55, 10);
      }
      stoneSolid(T2, s.st, e, x, y, plate + (set === "flu" ? 0 : r * 0.12), r * (set === "bez" || set === "flu" ? 0.9 : 1));
    }
    return tris;
  }
  function exportSTL(u, result2) {
    const tris = stlTriangles(u, result2);
    const buf = new ArrayBuffer(84 + tris.length * 50);
    const dv = new DataView(buf);
    const head = "Kamena relief (Camena 1.4)";
    for (let i = 0; i < 80; i++) dv.setUint8(i, i < head.length ? head.charCodeAt(i) : 32);
    dv.setUint32(80, tris.length, true);
    let o = 84;
    for (const [a, b, c] of tris) {
      const n = normal(a, b, c);
      for (const v of [n, a, b, c]) {
        dv.setFloat32(o, v[0], true);
        dv.setFloat32(o + 4, v[1], true);
        dv.setFloat32(o + 8, v[2], true);
        o += 12;
      }
      dv.setUint16(o, 0, true);
      o += 2;
    }
    download(fileBase(result2) + "-relief.stl", new Blob([buf], { type: "model/stl" }));
  }
  function normal(a, b, c) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    return [n[0] / l, n[1] / l, n[2] / l];
  }
  function quad(T2, a, b, c, d) {
    T2(a, b, c);
    T2(a, c, d);
  }
  function box(T2, x0, y0, z0, x1, y1, z1) {
    const p = (x, y, z) => [x, y, z];
    const A = p(x0, y0, z0), B = p(x1, y0, z0), C2 = p(x1, y1, z0), D = p(x0, y1, z0), E = p(x0, y0, z1), F = p(x1, y0, z1), G2 = p(x1, y1, z1), H = p(x0, y1, z1);
    quad(T2, A, D, C2, B);
    quad(T2, E, F, G2, H);
    quad(T2, A, B, F, E);
    quad(T2, B, C2, G2, F);
    quad(T2, C2, D, H, G2);
    quad(T2, D, A, E, H);
  }
  function loft(T2, bottom, top) {
    const n = bottom.length;
    const cb = centroid(bottom), ct = centroid(top);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(T2, bottom[i], bottom[j], top[j], top[i]);
      T2(cb, bottom[j], bottom[i]);
      T2(ct, top[i], top[j]);
    }
  }
  function centroid(ps) {
    const c = [0, 0, 0];
    ps.forEach((p) => {
      c[0] += p[0];
      c[1] += p[1];
      c[2] += p[2];
    });
    return c.map((v) => v / ps.length);
  }
  function circle(x, y, z, r, n, off = 0) {
    return Array.from({ length: n }, (_, i) => {
      const a = off + i * 2 * Math.PI / n;
      return [x + Math.cos(a) * r, y + Math.sin(a) * r, z];
    });
  }
  function cyl(T2, x, y, z, r, h, n) {
    loft(T2, circle(x, y, z, r, n), circle(x, y, z + h, r, n));
  }
  function annulus(T2, x, y, z, r0, r1, h, n) {
    const a0 = circle(x, y, z, r0, n), a1 = circle(x, y, z, r1, n), b0 = circle(x, y, z + h, r0, n), b1 = circle(x, y, z + h, r1, n);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(T2, a1[i], a1[j], b1[j], b1[i]);
      quad(T2, a0[j], a0[i], b0[i], b0[j]);
      quad(T2, b0[i], b1[i], b1[j], b0[j]);
      quad(T2, a0[i], a0[j], a1[j], a1[i]);
    }
  }
  function torusFlat(T2, x, y, z, R2, w, h, span, off) {
    const n = 64;
    const k = Math.max(3, Math.round(n * span / (Math.PI * 2)));
    for (let i = 0; i < k; i++) {
      const a0 = off + span * i / k, a1 = off + span * (i + 1) / k;
      const P = (a, rr, zz) => [x + Math.cos(a) * rr, y + Math.sin(a) * rr, zz];
      const lo = [P(a0, R2 - w / 2, z), P(a0, R2 + w / 2, z), P(a0, R2 + w / 2, z + h), P(a0, R2 - w / 2, z + h)];
      const hi = [P(a1, R2 - w / 2, z), P(a1, R2 + w / 2, z), P(a1, R2 + w / 2, z + h), P(a1, R2 - w / 2, z + h)];
      for (let q = 0; q < 4; q++) quad(T2, lo[q], lo[(q + 1) % 4], hi[(q + 1) % 4], hi[q]);
      if (i === 0) quad(T2, lo[3], lo[2], lo[1], lo[0]);
      if (i === k - 1) quad(T2, hi[0], hi[1], hi[2], hi[3]);
    }
  }
  function bar(T2, x1, y1, x2, y2, z, w, h) {
    const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l * w / 2, ny = dx / l * w / 2;
    const b = [[x1 + nx, y1 + ny, z], [x2 + nx, y2 + ny, z], [x2 - nx, y2 - ny, z], [x1 - nx, y1 - ny, z]];
    loft(T2, b, b.map((p) => [p[0], p[1], z + h]));
  }
  function stoneSolid(T2, st2, e, x, y, z, r) {
    const flip = st2.orient && st2.orient.flip === "↓";
    const n = st2.cut === "fac" ? 8 : st2.cut === "bri" ? 16 : st2.cut === "ros" ? 12 : 32;
    const off = st2.cut === "fac" ? Math.PI / 8 : 0;
    switch (st2.cut) {
      case "cab":
      case "bea":
      case "int":
      case "cam": {
        const ry = st2.cut === "int" || st2.cut === "cam" ? 0.8 : 1;
        const hgt = st2.cut === "bea" ? r : st2.cut === "int" || st2.cut === "cam" ? r * 0.3 : r * 0.55;
        const rings = 6;
        let prev = circle(x, y, z, r, 32).map((p) => [x + (p[0] - x), y + (p[1] - y) * ry, p[2]]);
        for (let i = 0; i < 32; i++) T2([x, y, z], prev[(i + 1) % 32], prev[i]);
        for (let k = 1; k <= rings; k++) {
          const t = k / rings, a = t * Math.PI / 2;
          const rr = Math.cos(a) * r, zz = z + Math.sin(a) * hgt;
          if (k === rings) {
            const top = [x, y, zz];
            for (let i = 0; i < 32; i++) T2(prev[i], prev[(i + 1) % 32], top);
            break;
          }
          const cur = circle(x, y, zz, rr, 32).map((p) => [p[0], y + (p[1] - y) * ry, p[2]]);
          for (let i = 0; i < 32; i++) quad(T2, prev[i], prev[(i + 1) % 32], cur[(i + 1) % 32], cur[i]);
          prev = cur;
        }
        return;
      }
      case "stp": {
        const sq = (k, zz) => {
          const w = r * 0.92 * k, h = r * 0.74 * k, c = Math.min(w, h) * 0.3;
          return [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]].map(([a, b]) => [x + a, y + b, zz]);
        };
        const g0 = sq(1, z), g1 = sq(1, z + r * 0.1), t = sq(0.6, z + r * (flip ? 0.75 : 0.42));
        loft(T2, g0, g1);
        loft(T2, g1, flip ? sq(0.08, z + r * 0.75) : t);
        return;
      }
      default: {
        const g0 = circle(x, y, z, r, n, off), g1 = circle(x, y, z + r * 0.08, r, n, off);
        const top = flip ? circle(x, y, z + r * 0.85, r * 0.05, n, off) : circle(x, y, z + r * 0.38, r * (st2.cut === "ros" ? 0.05 : 0.55), n, off);
        loft(T2, g0, g1);
        loft(T2, g1, top);
      }
    }
  }

  // src/render/gl/cuts.js
  var G = 0.02;
  function plane(n, p) {
    const l = Math.hypot(n[0], n[1], n[2]);
    const u = [n[0] / l, n[1] / l, n[2] / l];
    return [u[0], u[1], u[2], u[0] * p[0] + u[1] * p[1] + u[2] * p[2]];
  }
  var rad = (d) => d * Math.PI / 180;
  function inclined(az, inc, p, down = false) {
    const s = Math.sin(rad(inc)), c = Math.cos(rad(inc));
    return plane([s * Math.cos(az), s * Math.sin(az), down ? -c : c], p);
  }
  function octagonal() {
    const P = [];
    const e = Math.cos(Math.PI / 8);
    for (let i = 0; i < 8; i++) {
      const az = i * Math.PI / 4;
      const m = [Math.cos(az) * e, Math.sin(az) * e];
      P.push(plane([Math.cos(az), Math.sin(az), 0], [m[0], m[1], 0]));
      P.push(inclined(az, 38, [m[0], m[1], G]));
      P.push(inclined(az, 41, [m[0], m[1], -G], true));
    }
    P.push([0, 0, 1, 0.3]);
    return P;
  }
  function brilliant() {
    const P = [];
    const e16 = Math.cos(Math.PI / 16);
    for (let j = 0; j < 16; j++) {
      const az = j * Math.PI / 8;
      P.push(plane([Math.cos(az), Math.sin(az), 0], [Math.cos(az) * e16, Math.sin(az) * e16, 0]));
    }
    for (let i = 0; i < 8; i++) {
      const az = i * Math.PI / 4, az2 = az + Math.PI / 8;
      P.push(inclined(az, 34.5, [Math.cos(az), Math.sin(az), G]));
      P.push(inclined(az2, 22, [Math.cos(az2) * 0.56, Math.sin(az2) * 0.56, 0.33]));
      P.push(inclined(az2 - Math.PI / 16, 40, [Math.cos(az2 - Math.PI / 16), Math.sin(az2 - Math.PI / 16), G]));
      P.push(inclined(az2 + Math.PI / 16, 40, [Math.cos(az2 + Math.PI / 16), Math.sin(az2 + Math.PI / 16), G]));
      P.push(inclined(az, 40.75, [Math.cos(az), Math.sin(az), -G], true));
      P.push(inclined(az2 - Math.PI / 16, 42.5, [Math.cos(az2 - Math.PI / 16), Math.sin(az2 - Math.PI / 16), -G], true));
      P.push(inclined(az2 + Math.PI / 16, 42.5, [Math.cos(az2 + Math.PI / 16), Math.sin(az2 + Math.PI / 16), -G], true));
    }
    P.push([0, 0, 1, 0.33]);
    return P;
  }
  function step() {
    const P = [];
    const W = 0.92, H = 0.74, C2 = Math.min(W, H) * 0.3;
    const sides = [[1, 0, W], [-1, 0, W], [0, 1, H], [0, -1, H]];
    const k = Math.SQRT1_2;
    const cd = (W + H - C2) * k;
    sides.push([k, k, cd], [-k, k, cd], [k, -k, cd], [-k, -k, cd]);
    for (const [nx, ny, D] of sides) {
      P.push(plane([nx, ny, 0], [nx * D, ny * D, 0]));
      let z = G, s = 1;
      for (const [inc, ds] of [[50, 0.12], [34, 0.12], [20, 0.12]]) {
        P.push(inclined(Math.atan2(ny, nx), inc, [nx * D * s, ny * D * s, z]));
        z += ds * D * Math.tan(rad(inc));
        s -= ds;
      }
      z = -G;
      s = 1;
      for (const [inc, ds] of [[40, 0.2], [48, 0.25], [56, 0.3]]) {
        P.push(inclined(Math.atan2(ny, nx), inc, [nx * D * s, ny * D * s, z], true));
        z -= ds * D * Math.tan(rad(inc));
        s -= ds;
      }
    }
    P.push([0, 0, 1, 0.3]);
    return P;
  }
  function rose() {
    const P = [];
    const e = Math.cos(Math.PI / 12);
    for (let j = 0; j < 12; j++) {
      const az = j * Math.PI / 6;
      P.push(plane([Math.cos(az), Math.sin(az), 0], [Math.cos(az) * e, Math.sin(az) * e, 0]));
    }
    for (let i = 0; i < 6; i++) {
      const az = i * Math.PI / 3 + Math.PI / 6;
      P.push(inclined(az, 30, [0, 0, 0.5]));
      P.push(inclined(az - Math.PI / 6, 58, [Math.cos(az - Math.PI / 6), Math.sin(az - Math.PI / 6), G]));
      P.push(inclined(az + Math.PI / 6, 58, [Math.cos(az + Math.PI / 6), Math.sin(az + Math.PI / 6), G]));
    }
    P.push([0, 0, -1, G]);
    return P;
  }
  function hexPrism() {
    const P = [];
    for (let i = 0; i < 6; i++) {
      const az = i * Math.PI / 3;
      P.push(plane([Math.cos(az), Math.sin(az), 0], [Math.cos(az) * 0.45, Math.sin(az) * 0.45, 0]));
    }
    for (let i = 0; i < 6; i++) {
      const az = i * Math.PI / 3;
      P.push(inclined(az, 52, [Math.cos(az) * 0.45, Math.sin(az) * 0.45, 0.55]));
    }
    P.push([0, 0, -1, 0.4]);
    return P;
  }
  function octahedron() {
    const P = [];
    for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) {
      const n = [sx, sy, sz * 1.25], l = Math.hypot(n[0], n[1], n[2]);
      P.push([n[0] / l, n[1] / l, n[2] / l, 0.6]);
    }
    return P;
  }
  function cube() {
    return [[1, 0, 0, 0.7], [-1, 0, 0, 0.7], [0, 1, 0, 0.7], [0, -1, 0, 0.7], [0, 0, 1, 0.55], [0, 0, -1, 0.55]];
  }
  function dodeca() {
    const P = [];
    const d = 0.68;
    for (const [a, b, c] of [[1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0], [1, 0, 1], [1, 0, -1], [-1, 0, 1], [-1, 0, -1], [0, 1, 1], [0, 1, -1], [0, -1, 1], [0, -1, -1]]) {
      const l = Math.hypot(a, b, c);
      P.push([a / l, b / l, c / l, d]);
    }
    return P;
  }
  var CUT_KIND = { fac: 0, bri: 1, stp: 2, ros: 3, raw_hex: 4, raw_octa: 5, raw_cube: 6, raw_dodeca: 7, cab: 8, bea: 9, int: 10, cam: 10 };
  function planeTable() {
    const sets = [octagonal(), brilliant(), step(), rose(), hexPrism(), octahedron(), cube(), dodeca()];
    const flat = [], start2 = [], count = [];
    for (const s of sets) {
      start2.push(flat.length);
      count.push(s.length);
      flat.push(...s);
    }
    return { planes: flat, start: start2, count };
  }
  var BELOW = { 0: 0.44, 1: 0.45, 2: 0.42, 3: 0.03, 4: 0.4, 5: 0.6, 6: 0.55, 7: 0.68, 8: 0, 9: 1, 10: 0 };

  // src/render/gl/vitrine.js
  var MAXI = 64;
  var T3 = () => globalThis.KamenaThree;
  var ENV_GLSL = `
uniform vec3 uLight;          // спектр источника (день / лампа / свеча)
uniform float uBox;           // яркость софтбоксов: 1 — для отражений, меньше — для фона
vec3 env(vec3 d){
  // «фотостудия»: тёмный купол, три софтбокса и мягкий пол (ось z — вверх)
  vec3 c = mix(vec3(0.10,0.105,0.12), vec3(0.42,0.43,0.46), smoothstep(-0.3,0.9,d.z));
  vec3 L1 = normalize(vec3(-0.5,0.4,0.8)), L2 = normalize(vec3(0.7,-0.2,0.6)), L3 = normalize(vec3(0.1,0.9,0.3));
  c += uBox * vec3(3.2) * smoothstep(0.965,0.985,dot(d,L1));
  c += uBox * vec3(1.8) * smoothstep(0.97,0.99,dot(d,L2));
  c += uBox * vec3(1.1) * smoothstep(0.93,0.97,dot(d,L3));
  c += uBox * vec3(0.5) * smoothstep(0.995,0.999,abs(d.x)) * step(0.,d.z);
  return c * uLight;
}`;
  var ENV_VS = `varying vec3 vDir;
void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;
  var ENV_FS = `varying vec3 vDir;
${ENV_GLSL}
void main(){ gl_FragColor = vec4(env(normalize(vDir)), 1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`;
  var GEM_VS = `varying vec3 vLocal;
void main(){ vLocal = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;
  function gemFS(nPlanes) {
    return `varying vec3 vLocal;
uniform mat4 modelMatrix;
uniform mat4 projectionMatrix;
uniform mat4 uInv;
uniform float uTime;
uniform vec4 uKind;   // тип огранки, -, -, фаза
uniform vec4 uAbsA;   // поглощение (ось a) rgb, непрозрачность
uniform vec4 uAbsB;   // поглощение (ось c) rgb, эффект
uniform vec4 uOpt;    // n, дисперсия, блеск, -
uniform vec3 uBase;   // цвет поверхности
uniform vec4 uPlanes[${nPlanes}];
uniform int uStart[8]; uniform int uCount[8];
${ENV_GLSL}
const float INF = 1e9;

bool hitPoly(int kind, vec3 o, vec3 d, out float tn, out vec3 nn){
  float tin = -INF, tout = INF; vec3 nin = vec3(0.);
  int s = uStart[kind], c = uCount[kind];
  for (int k=0; k<64; k++){
    if (k>=c) break;
    vec4 P = uPlanes[s+k];
    float dn = dot(P.xyz,d), on = dot(P.xyz,o);
    if (abs(dn) < 1e-6){ if (on > P.w) return false; continue; }
    float t = (P.w - on)/dn;
    if (dn < 0.){ if (t > tin){ tin = t; nin = P.xyz; } } else { tout = min(tout, t); }
  }
  if (tin > tout || tout < 0.) return false;
  tn = tin; nn = nin; return tin > 1e-4;
}
float exitPoly(int kind, vec3 o, vec3 d, out vec3 nn){
  float tout = INF; int s = uStart[kind], c = uCount[kind];
  for (int k=0; k<64; k++){
    if (k>=c) break;
    vec4 P = uPlanes[s+k];
    float dn = dot(P.xyz,d);
    if (dn > 1e-6){ float t = (P.w - dot(P.xyz,o))/dn; if (t < tout){ tout = t; nn = P.xyz; } }
  }
  return tout;
}
bool hitCab(vec3 o, vec3 d, float h, out float tn, out vec3 nn){
  float R = (1.+h*h)/(2.*h); vec3 C = vec3(0.,0.,h-R);
  vec3 oc = o - C; float b = dot(oc,d), cc = dot(oc,oc) - R*R, D = b*b - cc;
  if (D < 0.) return false;
  float sq = sqrt(D), t1 = -b - sq;
  if (t1 > 1e-4){ vec3 p = o + d*t1; if (p.z >= 0.){ tn = t1; nn = normalize(p - C); return true; } }
  if (abs(d.z) > 1e-6){ float tb = -o.z/d.z; vec3 p = o + d*tb; if (tb > 1e-4 && dot(p.xy,p.xy) <= 1. && d.z > 0.){ tn = tb; nn = vec3(0.,0.,-1.); return true; } }
  return false;
}
bool hitSphere(vec3 o, vec3 d, vec3 C, float R, out float tn, out vec3 nn){
  vec3 oc = o - C; float b = dot(oc,d), cc = dot(oc,oc)-R*R, D = b*b-cc;
  if (D < 0.) return false; float t = -b - sqrt(D); if (t < 1e-4) return false;
  tn = t; nn = normalize(o + d*t - C); return true;
}
float fresnel(float c, float n){ float r0 = (1.-n)/(1.+n); r0*=r0; return r0 + (1.-r0)*pow(1.-c,5.); }

vec3 shadeSurface(vec3 n, vec3 rd, vec3 base, float lus){
  vec3 L = normalize(vec3(-0.5,0.4,0.8));
  float dif = max(dot(n,L),0.)*0.75 + 0.25;
  float f = fresnel(max(dot(-rd,n),0.), 1.55);
  float sp = lus > 4.5 ? 0.7 : (lus > 3.5 ? 0.35 : (lus > 1.5 ? 0.12 : 0.25));
  return base * dif * uLight + env(reflect(rd,n)) * (f + sp*0.3);
}

// свет, вышедший из камня наружу, для одного канала (ch); F — поворот камня в мир
float inner(vec3 lo, vec3 ld, float n, int kind, int ch, mat3 F){
  float through = 1.; float acc = 0.;
  vec3 o = lo, d = ld;
  for (int b=0; b<6; b++){
    vec3 nn = vec3(0.,0.,1.); float t;
    if (kind >= 8){
      float h = kind == 10 ? 0.22 : (kind == 9 ? 1. : 0.55);
      float R = kind == 9 ? 1. : (1.+h*h)/(2.*h); vec3 C = kind == 9 ? vec3(0.) : vec3(0.,0.,h-R);
      vec3 oc = o - C; float bb = dot(oc,d), cc = dot(oc,oc)-R*R; t = -bb + sqrt(max(bb*bb-cc,0.)); nn = normalize(o + d*t - C);
      if (kind != 9 && (o + d*t).z < 0. && abs(d.z) > 1e-5){ t = -o.z/d.z; nn = vec3(0.,0.,-1.); }
    } else t = exitPoly(kind, o, d, nn);
    float ca = abs(d.z);
    vec3 ab = mix(uAbsA.rgb, uAbsB.rgb, ca*ca);
    float a = ch == 0 ? ab.r : (ch == 1 ? ab.g : ab.b);
    through *= exp(-a * t * 1.1);
    o = o + d*t;
    vec3 r = refract(d, -nn, n);
    if (dot(r,r) < 1e-6){ d = reflect(d, -nn); continue; }
    float fr = fresnel(abs(dot(d,nn)), n);
    vec3 e = env(normalize(F * r));
    acc += through * (1.-fr) * (ch == 0 ? e.r : (ch == 1 ? e.g : e.b));
    through *= fr;
    d = reflect(d, -nn);
  }
  return acc;
}

vec3 playColor(vec3 lp, vec3 rd){
  vec3 q = lp*4.;
  float a = sin(q.x*1.7 + sin(q.y*2.3 + uTime*0.4)) + sin(q.y*1.9 + sin(q.z*2.1)) + sin(q.z*2.5 + dot(rd, vec3(3.,2.,1.)));
  float hue = fract(a*0.21 + dot(rd, vec3(0.6,0.4,0.2)));
  vec3 c = clamp(abs(mod(hue*6.+vec3(0.,4.,2.),6.)-3.)-1., 0., 1.);
  return c * smoothstep(0.6, 1.4, abs(a));
}

void main(){
  int kind = int(uKind.x + 0.5);
  vec3 ro = (uInv * vec4(cameraPosition, 1.)).xyz;
  vec3 ld = normalize(vLocal - ro);
  float t; vec3 n; bool ok;
  if (kind == 8) ok = hitCab(ro, ld, 0.55, t, n);
  else if (kind == 9) ok = hitSphere(ro, ld, vec3(0.), 1., t, n);
  else if (kind == 10) ok = hitCab(ro, ld, 0.22, t, n);
  else ok = hitPoly(kind, ro, ld, t, n);
  if (!ok) discard;
  vec3 lp = ro + ld*t;
  mat3 M = mat3(modelMatrix);
  mat3 F = mat3(normalize(M[0]), normalize(M[1]), normalize(M[2]));
  vec3 rd = normalize(F * ld), nw = normalize(F * n);
  float c = max(dot(-rd,nw),0.);
  vec3 surf = shadeSurface(nw, rd, uBase, uOpt.z);
  vec3 col;
  if (uAbsA.a > 0.5) col = surf;
  else {
    float fr = fresnel(c, uOpt.x);
    vec3 refl = env(reflect(rd,nw)) * fr;
    vec3 tr;
    for (int ch=0; ch<3; ch++){
      float nch = uOpt.x + uOpt.y * (float(ch) - 1.) * 1.6;
      vec3 d = refract(ld, n, 1./nch);
      float v = inner(lp + d*1e-4, d, nch, kind, ch, F);
      if (ch==0) tr.r = v; else if (ch==1) tr.g = v; else tr.b = v;
    }
    col = refl + tr * (1.-fr);
    col = mix(col, surf, uAbsA.a * 1.6);
  }
  int ef = int(uAbsB.a + 0.5);
  if (ef == 1) col += playColor(lp, rd) * 0.65;
  if (ef == 2) col += vec3(0.5,0.65,1.) * pow(max(dot(reflect(rd,nw), vec3(0.,0.,1.)),0.),6.) * 0.9;
  if (ef == 3) col += vec3(0.15,0.55,0.9) * smoothstep(0.75,0.95, dot(reflect(rd,nw), normalize(vec3(0.3,-0.2,0.9))));
  if (ef == 4) col += vec3(1.,0.75,0.45) * step(0.985, fract(sin(dot(floor(lp*40.), vec3(12.9898,78.233,37.719)))*43758.5453)) * 1.5;
  if (ef == 5) col += vec3(1.,0.85,0.95) * pow(1.-c, 3.) * 0.35;
  vec4 clip = projectionMatrix * viewMatrix * modelMatrix * vec4(lp, 1.);
  gl_FragDepth = clamp(clip.z / clip.w * 0.5 + 0.5, 0., 1.);
  gl_FragColor = vec4(col, 1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`;
  }
  var LIGHTS = { day: [1, 1, 1], lamp: [1.1, 0.56, 0.3], candle: [1.15, 0.42, 0.17] };
  var LUSTER = { adamantine: 5, metallic: 5, vitreous: 4, pearly: 3, silky: 3, waxy: 2, resinous: 2 };
  var EFFECT = { play: 1, adularescence: 2, labradorescence: 3, aventurescence: 4 };
  var METALC = { Au: "#d9a93a", Ag: "#c8ccd2", Pt: "#b8bcc0", Cu: "#c98a5a", Ni: "#3a3a40", El: "#d6c27a" };
  var GROUNDC = { gold: "#c79a38", black: "#0d0d10", nacre: "#e6e1da", crystal: "#9fb3c2", wood: "#5c3a1f", bone: "#e0d6bc", mirror: "#b5bcc4" };
  function hexRGB(h) {
    const v = parseInt(h.slice(1), 16);
    return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255];
  }
  function absorbOf(hex, k = 0.75) {
    return hexRGB(hex).map((c) => -Math.log(Math.max(0.03, Math.min(0.99, c * 1.05 + 0.02))) * k);
  }
  function rawKind(code) {
    if (["DIA", "SPL"].includes(code)) return CUT_KIND.raw_octa;
    if (["PYT", "FLU"].includes(code)) return CUT_KIND.raw_cube;
    if (["ALM", "PYR", "TSA", "SPE", "DEM"].includes(code)) return CUT_KIND.raw_dodeca;
    return CUT_KIND.raw_hex;
  }
  function gemOf(st2, x, y, r, opts2, lift = 0) {
    const e = LEX[st2.mat] || {};
    const kind = st2.cut === "raw" ? rawKind(st2.mat) : CUT_KIND[st2.cut];
    const z = r * (BELOW[kind] != null ? BELOW[kind] : 0.4) + r * 0.08 + lift;
    const pal = palette(st2, { light: "day" });
    let absA = absorbOf(pal.base, 1.3), absB = absA;
    if (e.pleo) {
      const ax = Object.keys(e.pleo);
      const col = (k) => e.pleo[k] && e.pleo[k].color || pal.base;
      const chosen = st2.orient.axis || "a";
      absA = absorbOf(col(chosen), 1.3);
      absB = absorbOf(col(ax.find((a) => a !== chosen) || chosen), 1.3);
    }
    if (e.effect === "alexandrite") {
      absA = opts2.light === "lamp" || opts2.light === "candle" ? [0.22, 1.05, 1.25] : [0.75, 0.32, 0.75];
      absB = absA;
    }
    let effect = EFFECT[e.effect] || 0;
    if (e.luster === "pearly") effect = 5;
    return {
      id: st2.id,
      x,
      y,
      z,
      r,
      kind,
      setting: st2.setting,
      flip: st2.orient.flip === "↓",
      axisAngle: st2.orient.axis === "b" ? Math.PI / 2 : st2.orient.axis === "c" ? Math.PI / 4 : 0,
      tremble: !!st2.orient.tremble,
      absA: [...absA, e.optic === "opaque" ? 1 : e.optic === "translucent" ? 0.35 : 0],
      absB: [...absB, effect],
      opt: [e.ri ? (e.ri[0] + e.ri[1]) / 2 : 1.55, (e.dispersion || 0.01) * 0.6, LUSTER[e.luster] || 4, 0],
      base: hexRGB(pal.base)
    };
  }
  function surfaceHeight(kind, rho) {
    const dome = (h) => {
      const R2 = (1 + h * h) / (2 * h);
      return Math.sqrt(Math.max(0, R2 * R2 - rho * rho)) - (R2 - h);
    };
    if (kind === 8) return dome(0.55);
    if (kind === 10) return dome(0.22);
    if (kind === 9) return Math.sqrt(Math.max(0, 1 - rho * rho));
    return Math.max(0.02, 0.3 - 0.4 * Math.max(0, rho - 0.55));
  }
  function buildScene(u, result2, opts2) {
    const L2 = layout(u, result2.info);
    const S = 1 / 40;
    const out = { gems: [], tubes: [], loops: [], tori: [], boxes: [], shields: [], plate: null, ground: u.frame.ground, groundColor: u.frame.groundColor || null, metal: u.frame.metal, caseKind: u.frame.case || null, motto: u.frame.motto || null, pendant: u.anchor === "↥", bail: null };
    if (opts2.view === "stone") {
      const pick2 = L2.stones.find((s) => s.st.id === opts2.selected) || L2.stones.slice().sort((a, b) => b.r - a.r)[0];
      if (pick2) out.gems.push(gemOf(pick2.st, 0, 0, 1, opts2));
      out.plate = [-2.2, -2.2, 2.2, 2.2];
      out.ground = u.frame.ground;
      out.caseKind = null;
      out.motto = null;
      out.pendant = false;
      if (!u.frame.ground || u.frame.ground === "none") out.plate = null;
      out.size = 4.4;
      out.center = [0, 0];
      out.box = [-2.2, -2.2, 2.2, 2.2];
      out.hang = {};
      out.hanging = false;
      return out;
    }
    const inInset = (s) => L2.insets.some((ins) => s.x >= ins.bbox.x0 && s.x <= ins.bbox.x1 && s.y >= ins.bbox.y0 && s.y <= ins.bbox.y1);
    for (const s of L2.stones.slice(0, MAXI)) {
      const r = s.r * S * (s.st.setting === "bez" || s.st.setting === "flu" ? 0.9 : 1);
      const g = gemOf(s.st, s.x * S, -s.y * S, r, opts2, inInset(s) ? 0.07 : 0);
      if (s.inlayOf) {
        const host = out.gems.find((h) => h.id === s.inlayOf.st.id);
        if (host) {
          const rho = Math.min(0.98, Math.hypot(g.x - host.x, g.y - host.y) / host.r);
          g.z = host.z + host.r * surfaceHeight(host.kind, rho) - g.r * 0.04;
          g.guest = true;
          host.tremble = false;
        }
      }
      out.gems.push(g);
    }
    const byId = (s) => out.gems.find((g) => g.id && g.id === s.st.id) || null;
    const near = (x, y) => {
      let best = null, d = Infinity;
      for (const g of out.gems) {
        const q = Math.hypot(g.x - x, g.y - y);
        if (q < d) {
          d = q;
          best = g;
        }
      }
      return best && d < best.r * 2.2 ? best : null;
    };
    const intoSetting = (p, q, g) => {
      if (!g) return p;
      const dx = q[0] - g.x, dy = q[1] - g.y, l = Math.hypot(dx, dy) || 1;
      return [g.x + dx / l * g.r * 0.75, g.y + dy / l * g.r * 0.75];
    };
    for (const j of L2.joins) {
      const op = j.op || {};
      if (op.kind !== "join") continue;
      let a = [j.x1 * S, -j.y1 * S], b = [j.x2 * S, -j.y2 * S];
      const ga = j.sa && byId(j.sa) || near(...a), gb = j.sb && byId(j.sb) || near(...b);
      const zOf = (g) => g ? Math.max(0.05, Math.min(g.z - g.r * 0.12, g.r * 0.5)) : 0.08;
      const z = Math.min(zOf(ga), zOf(gb));
      if (op.join !== "~") {
        const a2 = intoSetting(a, b, ga), b2 = intoSetting(b, a, gb);
        a = a2;
        b = b2;
      }
      if (op.join === "~") out.tubes.push({ a: [...a, z], b: [...b, z], r: 0.03, chain: true });
      else if (op.join === "-") {
        out.tubes.push({ a: [...a, z], b: [...b, z], r: 0.022 });
        out.loops.push({ x: j.x2 * S, y: -j.y2 * S, z, R: 3 * S });
      } else out.tubes.push({ a: [...a, z], b: [...b, z], r: op.join === "=" || op.join === "=med" ? 0.075 : op.join === "⋈" ? 0.05 : 0.03 });
      if (op.join === "⋈") out.boxes.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z, w: 0.3, h: 0.2, d: 0.14, rot: Math.atan2(b[1] - a[1], b[0] - a[0]) });
      if (op.join === "=med" && op.via && out.gems.length < MAXI) {
        const st2 = { id: null, mat: op.via, color: null, cut: "bea", orient: { flip: "↑", axis: null, tremble: false }, setting: "wir" };
        out.gems.push(gemOf(st2, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 7 * S, opts2, z - 7 * S * 1.08));
      }
    }
    const bare = !u.frame.ground || u.frame.ground === "none";
    if (bare) {
      for (const j of L2.joins) {
        const op = j.op || {};
        if (op.kind !== "geo" && op.kind !== "axis" && op.kind !== "ringclose") continue;
        const a = [j.x1 * S, -j.y1 * S], b = [j.x2 * S, -j.y2 * S];
        const ga = j.sa && byId(j.sa) || near(...a), gb = j.sb && byId(j.sb) || near(...b);
        if (!ga || !gb || ga === gb) continue;
        const z = Math.min(Math.max(0.05, Math.min(ga.z - ga.r * 0.12, ga.r * 0.5)), Math.max(0.05, Math.min(gb.z - gb.r * 0.12, gb.r * 0.5)));
        out.tubes.push({ a: [...intoSetting(a, b, ga), z], b: [...intoSetting(b, a, gb), z], r: 0.022 });
      }
      for (const rg of L2.rings) {
        if (rg.kind !== "rosette") continue;
        const cx2 = rg.x * S, cy2 = -rg.y * S, R2 = rg.R * S;
        const mid = near(cx2, cy2);
        if (!mid) continue;
        for (const g of out.gems) {
          const d = Math.hypot(g.x - cx2, g.y - cy2);
          if (g === mid || d < R2 * 0.4 || d > R2 * 1.6) continue;
          const z = Math.max(0.05, Math.min(g.z, mid.z) - 0.08);
          out.tubes.push({ a: [...intoSetting([cx2, cy2], [g.x, g.y], mid), z], b: [...intoSetting([g.x, g.y], [cx2, cy2], g), z], r: 0.025 });
        }
      }
    }
    for (const rg of L2.rings) {
      if (rg.kind !== "ring" && rg.kind !== "ringOpen") continue;
      out.tori.push({ x: rg.x * S, y: -rg.y * S, z: 0.06, R: rg.R * S, tube: 0.05, arc: rg.kind === "ring" ? Math.PI * 2 : rg.span, start: rg.kind === "ring" ? 0 : -(rg.start + rg.span) });
    }
    for (const g of L2.groups) {
      if (g.node.setting !== "chn") continue;
      const b = g.bbox;
      for (const yy of [b.y0 - 3, b.y1 + 3]) out.boxes.push({ x: (b.x0 + b.x1) / 2 * S, y: -yy * S, z: 0.11, w: (b.x1 - b.x0 + 12) * S, h: 0.1, d: 0.2 });
    }
    for (const d of L2.dividers) {
      const len = Math.hypot(d.x2 - d.x1, d.y2 - d.y1) * S;
      out.boxes.push({ x: (d.x1 + d.x2) / 2 * S, y: -(d.y1 + d.y2) / 2 * S, z: 0.04, w: d.x1 === d.x2 ? 0.09 : len, h: d.x1 === d.x2 ? len : 0.09, d: 0.08 });
    }
    for (const ins of L2.insets) out.shields.push({ x0: ins.bbox.x0 * S - 0.25, x1: ins.bbox.x1 * S + 0.25, y0: -ins.bbox.y1 * S - 0.25, y1: -ins.bbox.y0 * S + 0.25 });
    const bb = L2.bbox, pad = PLATE_M * S;
    out.plate = [bb.x0 * S - pad, -bb.y1 * S - pad, bb.x1 * S + pad, -bb.y0 * S + pad];
    const hg = hangGeometry(u, hangPoints(L2, u.frame.ground));
    const P = (p) => [p.x * S, -p.y * S];
    if (!u.frame.ground || u.frame.ground === "none") out.plate = null;
    out.hang = {
      bail: hg.bail && P(hg.bail),
      jump: hg.jump && P(hg.jump),
      claspL: hg.claspL && P(hg.claspL),
      claspR: hg.claspR && P(hg.claspR),
      drop: hg.drop && P(hg.drop),
      hook: hg.chain || hg.hook ? P(hg.chain || hg.hook) : hg.bail ? [hg.bail.x * S, -(hg.bail.y - 27) * S] : hg.jump ? [hg.jump.x * S, -(hg.jump.y - 8) * S] : null,
      earrings: !!hg.hook,
      chain: !!hg.chain,
      necklace: hg.necklace && { a: P(hg.necklace.a), b: P(hg.necklace.b), top: -hg.necklace.top * S }
    };
    if (out.hang.drop && out.gems.length < MAXI) {
      const st2 = { id: null, mat: "CRY", color: null, cut: "bea", orient: { flip: "↑", axis: null, tremble: false }, setting: "wir" };
      const r = 8 * S;
      out.gems.push(Object.assign(gemOf(st2, out.hang.drop[0], out.hang.drop[1] - 18 * S, r, opts2, 0.1 - r * 1.08), { dropBead: true }));
    }
    out.hanging = !!out.hang.hook;
    out.pendant = out.hanging;
    const ext = { x0: bb.x0 * S - pad, x1: bb.x1 * S + pad, y0: -bb.y1 * S - pad, y1: -bb.y0 * S + pad };
    const ex = (x, y) => {
      ext.x0 = Math.min(ext.x0, x);
      ext.x1 = Math.max(ext.x1, x);
      ext.y0 = Math.min(ext.y0, y);
      ext.y1 = Math.max(ext.y1, y);
    };
    if (out.hang.drop) ex(out.hang.drop[0], out.hang.drop[1] - 30 * S);
    if (out.hang.hook) ex(out.hang.hook[0], out.hang.hook[1]);
    if (out.hang.claspL) ex(out.hang.claspL[0] - 10 * S, out.hang.claspL[1]);
    if (out.hang.claspR) ex(out.hang.claspR[0] + 10 * S, out.hang.claspR[1]);
    if (out.hang.necklace) ex(out.hang.necklace.a[0], out.hang.necklace.top);
    out.ext = ext;
    out.box = [ext.x0, ext.y0, ext.x1, ext.y1];
    out.size = Math.max(ext.x1 - ext.x0, ext.y1 - ext.y0);
    out.center = [(ext.x0 + ext.x1) / 2, (ext.y0 + ext.y1) / 2];
    return out;
  }
  var R = null;
  var state2 = null;
  var t0 = 0;
  function lin(hex) {
    return new (T3()).Color(hex).convertSRGBToLinear();
  }
  function metalMat(metal) {
    const THREE = T3();
    return new THREE.MeshStandardMaterial({ color: lin(METALC[metal] || METALC.Au), metalness: 1, roughness: metal === "Ni" ? 0.45 : 0.22, side: THREE.DoubleSide });
  }
  function groundTexture(kind) {
    const THREE = T3();
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = GROUNDC[kind] || "#222";
    g.fillRect(0, 0, 256, 256);
    if (kind === "gold") {
      for (let y = 0; y < 256; y += 4) {
        g.strokeStyle = `rgba(255,240,200,${0.08 + 0.08 * Math.sin(y * 0.3)})`;
        g.beginPath();
        for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + 2 * Math.sin(x * 0.05 + y));
        g.stroke();
      }
    }
    if (kind === "wood") {
      for (let y = 0; y < 256; y += 3) {
        g.strokeStyle = `rgba(30,15,5,${0.15 + 0.15 * Math.sin(y * 0.21)})`;
        g.beginPath();
        for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + 6 * Math.sin(x * 0.02 + y * 0.05));
        g.stroke();
      }
    }
    if (kind === "nacre") {
      const gr = g.createLinearGradient(0, 0, 256, 256);
      gr.addColorStop(0, "rgba(255,210,230,0.35)");
      gr.addColorStop(0.5, "rgba(200,240,235,0.35)");
      gr.addColorStop(1, "rgba(230,220,255,0.35)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 256, 256);
    }
    if (kind === "bone") {
      for (let k = 0; k < 400; k++) {
        g.fillStyle = "rgba(120,100,60,0.06)";
        g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 6, 1);
      }
    }
    if (kind === "crystal") {
      g.strokeStyle = "rgba(255,255,255,0.35)";
      for (let k = 0; k <= 256; k += 32) {
        g.beginPath();
        g.moveTo(k, 0);
        g.lineTo(k, 256);
        g.moveTo(0, k);
        g.lineTo(256, k);
        g.stroke();
      }
    }
    const tx = new THREE.CanvasTexture(c);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.encoding = THREE.sRGBEncoding;
    return tx;
  }
  function textTexture(text, w = 1024, h = 128) {
    const THREE = T3();
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    g.fillStyle = "#d8c48e";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#7a6430";
    g.lineWidth = 6;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = "#3a2c12";
    g.font = `italic ${h * 0.42}px Spectral, Georgia, serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2, w * 0.94);
    const tx = new THREE.CanvasTexture(c);
    tx.encoding = THREE.sRGBEncoding;
    return tx;
  }
  function tube(a, b, r, mat) {
    const THREE = T3();
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
    const grp = new THREE.Group();
    const cyl2 = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14), mat);
    cyl2.position.copy(A).add(B).multiplyScalar(0.5);
    cyl2.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    grp.add(cyl2);
    for (const P of [A, B]) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat);
      s.position.copy(P);
      grp.add(s);
    }
    return grp;
  }
  function chain(a, b, r, mat) {
    const THREE = T3();
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A), len = dir.length();
    dir.normalize();
    const k = Math.max(2, Math.round(len / 0.12));
    const grp = new THREE.Group();
    const geo = new THREE.TorusGeometry(len / k * 0.55, r * 0.55, 8, 18);
    const side = new THREE.Vector3(0, 0, 1).cross(dir).normalize();
    for (let i = 0; i < k; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(A).addScaledVector(dir, (i + 0.5) * len / k);
      const basis = new THREE.Matrix4().makeBasis(dir, i % 2 ? side : new THREE.Vector3(0, 0, 1), i % 2 ? new THREE.Vector3(0, 0, 1) : side.clone().multiplyScalar(-1));
      m.quaternion.setFromRotationMatrix(basis);
      m.scale.set(1.25, 1, 1);
      grp.add(m);
    }
    return grp;
  }
  function settingMesh(g, mat) {
    const THREE = T3();
    const grp = new THREE.Group();
    const r = g.r, z = g.z;
    if (g.kind === 9 && g.setting !== "wir") return grp;
    if (g.setting === "bez" || g.setting === "pav" || g.setting === "chn" || g.setting === "ten" || g.setting === "flu") {
      const flush = g.setting === "flu";
      const top = z + r * 0.05, lo = flush ? 4e-3 : Math.max(4e-3, z - r * 0.34), rr = flush ? r * 0.98 : r * 1.08;
      const prof = [new THREE.Vector2(r * 0.9, top), new THREE.Vector2(rr, top), new THREE.Vector2(rr + r * 0.03, (top + lo) / 2), new THREE.Vector2(rr, lo), new THREE.Vector2(r * 0.6, lo)];
      const lathe = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), mat);
      lathe.rotation.x = Math.PI / 2;
      lathe.position.set(g.x, g.y, 0);
      grp.add(lathe);
      if (!flush && lo > 0.02) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.7, lo, 24), mat);
        post.rotation.x = Math.PI / 2;
        post.position.set(g.x, g.y, lo / 2);
        grp.add(post);
      }
    } else if (g.setting === "pra") {
      const gal = new THREE.Mesh(new THREE.TorusGeometry(r * 0.78, r * 0.06, 8, 40), mat);
      gal.position.set(g.x, g.y, Math.max(0.03, z - r * 0.32));
      grp.add(gal);
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 6 + k * Math.PI / 3, c = Math.cos(a), s = Math.sin(a);
        const tip = [g.x + c * r * 0.98, g.y + s * r * 0.98, z + r * 0.1];
        const mid = [g.x + c * r * 0.8, g.y + s * r * 0.8, z - r * 0.32];
        const foot = [g.x + c * r * 0.55, g.y + s * r * 0.55, 0];
        grp.add(tube(tip, mid, r * 0.07, mat));
        grp.add(tube(mid, foot, r * 0.07, mat));
        const t = new THREE.Mesh(new THREE.SphereGeometry(r * 0.12, 12, 8), mat);
        t.position.set(...tip);
        grp.add(t);
      }
    } else if (g.setting === "wir") {
      for (let k = 0; k < 2; k++) {
        const w = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, r * 0.035, 8, 48), mat);
        w.position.set(g.x, g.y, z);
        w.rotation.set(k ? 0.5 : -0.5, k ? 0.3 : -0.3, 0);
        grp.add(w);
      }
    }
    grp.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return grp;
  }
  function gemMesh(g, planes) {
    const THREE = T3();
    const mat = new THREE.ShaderMaterial({
      vertexShader: GEM_VS,
      fragmentShader: gemFS(planes.count),
      side: THREE.BackSide,
      // задние грани куба: камень виден и когда камера внутри куба
      uniforms: {
        uInv: { value: new THREE.Matrix4() },
        uTime: { value: 0 },
        uKind: { value: new THREE.Vector4(g.kind, 0, 0, 0) },
        uAbsA: { value: new THREE.Vector4(...g.absA) },
        uAbsB: { value: new THREE.Vector4(...g.absB) },
        uOpt: { value: new THREE.Vector4(...g.opt) },
        uBase: { value: new THREE.Vector3(...g.base) },
        uPlanes: { value: planes.flat },
        uStart: { value: planes.start },
        uCount: { value: planes.counts },
        uLight: { value: new THREE.Vector3(1, 1, 1) },
        uBox: { value: 1 }
      }
    });
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 2.6), mat);
    m.position.set(g.x, g.y, g.z);
    m.scale.setScalar(g.r);
    m.userData.gem = g;
    m.onBeforeRender = () => {
      mat.uniforms.uInv.value.copy(m.matrixWorld).invert();
    };
    const proxy = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 10), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    proxy.scale.set(1, 1, g.kind === 9 ? 1 : 0.55);
    proxy.castShadow = true;
    m.add(proxy);
    return m;
  }
  function orientGem(m, time) {
    const THREE = T3();
    const g = m.userData.gem;
    const tr = g.tremble ? 0.06 * Math.sin(time * 3.3 + g.x * 7) : 0;
    const q = new THREE.Matrix4().makeRotationZ(g.axisAngle).multiply(new THREE.Matrix4().makeRotationX(tr));
    if (g.flip) q.multiply(new THREE.Matrix4().makeRotationX(Math.PI));
    m.quaternion.setFromRotationMatrix(q);
  }
  function shieldShape(s) {
    const THREE = T3();
    const sh = new THREE.Shape();
    const mx = (s.x0 + s.x1) / 2, my = (s.y0 + s.y1) / 2;
    sh.moveTo(s.x0, s.y1);
    sh.lineTo(s.x1, s.y1);
    sh.lineTo(s.x1, my);
    sh.quadraticCurveTo(s.x1, s.y0, mx, s.y0 - (s.y1 - s.y0) * 0.12);
    sh.quadraticCurveTo(s.x0, s.y0, s.x0, my);
    sh.lineTo(s.x0, s.y1);
    return sh;
  }
  function buildThree(sc, opts2) {
    const THREE = T3();
    const root = new THREE.Group();
    const metal = metalMat(sc.metal);
    const [bx0, by0, bx1, by1] = sc.box;
    if (sc.plate) {
      const [px0, py0, px1, py1] = sc.plate;
      const params = { color: 16777215, map: groundTexture(sc.ground), metalness: 0, roughness: 0.55 };
      if (sc.ground === "gold") Object.assign(params, { metalness: 1, roughness: 0.38, color: lin("#e2b552"), map: null });
      if (sc.ground === "mirror") Object.assign(params, { metalness: 1, roughness: 0.04, map: null, color: lin("#dfe4ea") });
      if (sc.ground === "black") Object.assign(params, { roughness: 0.7, envMapIntensity: 0.35 });
      if (sc.ground === "nacre") Object.assign(params, { roughness: 0.25 });
      if (sc.ground === "crystal") Object.assign(params, { transparent: true, opacity: 0.45, roughness: 0.05 });
      if (sc.ground === "enamel") Object.assign(params, { map: null, color: lin((ENAMELS[sc.groundColor] || ENAMELS.blu).fill), roughness: 0.12, metalness: 0, envMapIntensity: 0.8 });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(px1 - px0, py1 - py0, 0.08), new THREE.MeshStandardMaterial(params));
      plate.position.set((px0 + px1) / 2, (py0 + py1) / 2, -0.04);
      root.add(plate);
      const w = px1 - px0, h = py1 - py0;
      for (const [x, y, bw, bh] of [[(px0 + px1) / 2, py0, w + 0.06, 0.06], [(px0 + px1) / 2, py1, w + 0.06, 0.06], [px0, (py0 + py1) / 2, 0.06, h], [px1, (py0 + py1) / 2, 0.06, h]]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.1), metal);
        b.position.set(x, y, -0.03);
        root.add(b);
      }
      if (sc.motto) {
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * 0.85, 0.16 * sc.motto.length + 0.8), Math.min(w * 0.85, 0.16 * sc.motto.length + 0.8) / 8), new THREE.MeshStandardMaterial({ map: textTexture("«" + sc.motto + "»"), roughness: 0.45, metalness: 0.6 }));
        pl.position.set((px0 + px1) / 2, (py0 + py1) / 2, -0.083);
        pl.rotation.y = Math.PI;
        root.add(pl);
      }
    }
    for (const t of sc.tubes) root.add(t.chain ? chain(t.a, t.b, t.r, metal) : tube(t.a, t.b, t.r, metal));
    for (const l of sc.loops) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(Math.max(0.05, l.R), 0.018, 8, 24), metal);
      m.position.set(l.x, l.y, l.z);
      m.rotation.x = Math.PI / 2;
      root.add(m);
    }
    for (const t of sc.tori) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(t.R, t.tube, 12, 120, t.arc), metal);
      m.position.set(t.x, t.y, t.z);
      m.rotation.z = t.start;
      root.add(m);
    }
    for (const b of sc.boxes) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), metal);
      m.position.set(b.x, b.y, b.z);
      if (b.rot) m.rotation.z = b.rot;
      root.add(m);
    }
    for (const s of sc.shields) root.add(new THREE.Mesh(new THREE.ExtrudeGeometry(shieldShape(s), { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), metal));
    const H = sc.hang || {}, S = 1 / 40, zc = 0.04;
    if (H.bail) {
      const [x, y] = H.bail;
      root.add(tube([x, y - 0.02, zc], [x, y + 7 * S, zc], 0.04, metal));
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(8.5 * S, 0.045, 12, 40), metal);
      ring2.position.set(x, y + 17 * S, zc);
      ring2.scale.set(0.72, 1, 1);
      root.add(ring2);
    }
    if (H.jump) {
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(4 * S, 0.025, 10, 28), metal);
      ring2.position.set(H.jump[0], H.jump[1] + 4 * S, zc);
      root.add(ring2);
    }
    for (const [c, side] of [[H.claspL, -1], [H.claspR, 1]]) {
      if (!c) continue;
      root.add(tube([c[0] - side * 7 * S, c[1], zc], [c[0], c[1], zc], 0.03, metal));
      const d = new THREE.Mesh(new THREE.BoxGeometry(10 * S, 10 * S, 0.1), metal);
      d.position.set(c[0], c[1], zc);
      d.rotation.z = Math.PI / 4;
      root.add(d);
    }
    if (H.drop) root.add(tube([H.drop[0], H.drop[1] + 0.02, 0.1], [H.drop[0], H.drop[1] - 10 * S, 0.1], 0.025, metal));
    if (H.earrings && H.hook) {
      const hk = new THREE.Mesh(new THREE.TorusGeometry(10 * S, 0.022, 8, 40, Math.PI * 1.35), metal);
      hk.position.set(H.hook[0] + 10 * S, H.hook[1] + 4 * S, zc);
      hk.rotation.z = Math.PI * 0.62;
      root.add(hk);
    }
    if (H.necklace) {
      const { a, b, top } = H.necklace;
      const c1 = [a[0] - 22 * S, top], c2 = [b[0] + 22 * S, top];
      const pt2 = (k) => {
        const u = k, v = 1 - u;
        return [v * v * v * a[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * b[0], v * v * v * a[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * b[1]];
      };
      let prev = pt2(0);
      for (let k = 1; k <= 36; k++) {
        const q = pt2(k / 36);
        root.add(chain([...prev, zc], [...q, zc], 0.022, metal));
        prev = q;
      }
    }
    const gems = [];
    for (const g of sc.gems) {
      if (g.guest) {
        if (g.setting !== "flu") {
          const rim = new THREE.Mesh(new THREE.TorusGeometry(g.r * 1.04, g.r * 0.09, 8, 36), metal);
          rim.position.set(g.x, g.y, g.z + g.r * 0.02);
          root.add(rim);
        }
      } else if (!g.dropBead) root.add(settingMesh(g, metal));
      const m = gemMesh(g, R.planes);
      gems.push(m);
      root.add(m);
    }
    root.traverse((o) => {
      if (o.isMesh && !o.userData.gem && o.material && !o.material.isShaderMaterial && o.material.colorWrite !== false) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    const all = new THREE.Group();
    const pivot = new THREE.Group();
    let tableZ = sc.caseKind ? -0.2 : -0.09, center, size = sc.size;
    if (sc.hanging) {
      const [hx, hy] = H.hook;
      const lift = 0.35, hookZ = hy - by0 + lift;
      const mount = new THREE.Group();
      mount.rotation.x = Math.PI / 2;
      root.position.set(-hx, -hy, 0);
      mount.add(root);
      pivot.add(mount);
      pivot.position.set(hx, 0, hookZ);
      all.add(pivot);
      const rodZ = H.earrings ? hookZ + 12 * S : hookZ + Math.max(0.8, (bx1 - bx0) * 0.25);
      const halfW = Math.max(0.9, (bx1 - bx0) / 2 + 0.5);
      const wood = new THREE.MeshStandardMaterial({ color: lin("#3a2616"), roughness: 0.55, map: groundTexture("wood") });
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, halfW * 2, 20), wood);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(hx, 0, rodZ);
      all.add(rod);
      for (const sx of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, rodZ, 16), wood);
        post.rotation.x = Math.PI / 2;
        post.position.set(hx + sx * halfW, 0, rodZ / 2);
        all.add(post);
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.05, 24), wood);
        foot.rotation.x = Math.PI / 2;
        foot.position.set(hx + sx * halfW, 0, 0.025);
        all.add(foot);
      }
      if (!H.earrings) {
        for (const sx of [-1, 1]) all.add(chain([hx, 0, hookZ], [hx + sx * 0.45, 0, rodZ - 0.03], 0.022, metal));
      }
      all.traverse((o) => {
        if (o.isMesh && o.material && !o.material.isShaderMaterial && o.material.colorWrite !== false) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      tableZ = 0;
      center = [(bx0 + bx1) / 2, 0, hookZ - hy + (by0 + by1) / 2];
      size = Math.max(bx1 - bx0, rodZ, halfW * 2);
    } else {
      pivot.add(root);
      all.add(pivot);
      center = [(bx0 + bx1) / 2, (by0 + by1) / 2, 0.2];
      if (sc.caseKind) {
        const m = 0.45, cx2 = (bx0 + bx1) / 2, cy2 = (by0 + by1) / 2, W = bx1 - bx0 + 2 * m, Hh = by1 - by0 + 2 * m;
        const inner = sc.caseKind === "velvet" ? new THREE.MeshStandardMaterial({ color: lin("#6a1a2a"), roughness: 1 }) : sc.caseKind === "casket" ? new THREE.MeshStandardMaterial({ color: lin("#4a2a14"), roughness: 0.6, map: groundTexture("wood") }) : null;
        if (inner) {
          const bed = new THREE.Mesh(new THREE.BoxGeometry(W, Hh, 0.1), inner);
          bed.position.set(cx2, cy2, -0.14);
          bed.receiveShadow = true;
          all.add(bed);
          const wall = sc.caseKind === "casket" ? inner : new THREE.MeshStandardMaterial({ color: lin("#3a0d16"), roughness: 0.9 });
          const hgt = sc.caseKind === "casket" ? 0.55 : 0.3;
          for (const [x, y, bw, bh] of [[cx2, cy2 - Hh / 2, W + 0.16, 0.16], [cx2, cy2 + Hh / 2, W + 0.16, 0.16], [cx2 - W / 2, cy2, 0.16, Hh], [cx2 + W / 2, cy2, 0.16, Hh]]) {
            const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, hgt), wall);
            b.position.set(x, y, hgt / 2 - 0.19);
            b.castShadow = b.receiveShadow = true;
            all.add(b);
          }
          if (sc.caseKind === "casket") {
            const lock = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.2), metal);
            lock.position.set(cx2, cy2 - Hh / 2 - 0.1, 0.12);
            all.add(lock);
          }
        } else {
          const glass = new THREE.MeshStandardMaterial({ color: 14544639, transparent: true, opacity: 0.12, roughness: 0.02, metalness: 0, depthWrite: false });
          const hgt = 1.2;
          const box2 = new THREE.Mesh(new THREE.BoxGeometry(W, Hh, hgt), glass);
          box2.position.set(cx2, cy2, hgt / 2 - 0.08);
          box2.renderOrder = 2;
          all.add(box2);
          const base = new THREE.Mesh(new THREE.BoxGeometry(W + 0.1, Hh + 0.1, 0.08), new THREE.MeshStandardMaterial({ color: lin("#1c1c22"), roughness: 0.4 }));
          base.position.set(cx2, cy2, -0.12);
          base.receiveShadow = true;
          all.add(base);
        }
      }
      if (sc.motto && sc.plate) {
        const w = Math.min((bx1 - bx0) * 0.8, 0.16 * sc.motto.length + 0.8), h = w / 8;
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: textTexture("«" + sc.motto + "»"), roughness: 0.45, metalness: 0.6 }));
        pl.position.set((bx0 + bx1) / 2, by0 - (sc.caseKind ? 0.24 : h * 0.8), sc.caseKind ? -0.03 : 0.02);
        pl.rotation.x = 0.5;
        all.add(pl);
      }
    }
    const table = new THREE.Mesh(new THREE.CircleGeometry(size * 2.2 + 1.5, 64), new THREE.MeshStandardMaterial({ color: lin("#1a1b20"), roughness: 0.85 }));
    table.position.set(center[0], center[1], tableZ);
    table.receiveShadow = true;
    all.add(table);
    return { all, pivot, gems, center, size, hanging: !!sc.hanging };
  }
  function setupRenderer(cv) {
    const THREE = T3();
    const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
    if (!renderer.capabilities.isWebGL2) {
      renderer.dispose();
      return null;
    }
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const camera = new THREE.PerspectiveCamera(44, 1, 0.01, 400);
    camera.up.set(0, 0, 1);
    const controls = new THREE.OrbitControls(camera, cv);
    controls.enableDamping = true;
    controls.dampingFactor = 0.12;
    controls.maxPolarAngle = 1.48;
    controls.minDistance = 0.4;
    const T2 = planeTable();
    const planes = { count: T2.planes.length, flat: new Float32Array(T2.planes.flat()), start: T2.start.slice(), counts: T2.count.slice() };
    const envMat = new THREE.ShaderMaterial({ vertexShader: ENV_VS, fragmentShader: ENV_FS, side: THREE.BackSide, depthWrite: false, uniforms: { uLight: { value: new THREE.Vector3(1, 1, 1) }, uBox: { value: 1 } } });
    const skyMat = envMat.clone();
    skyMat.uniforms.uBox.value = 0.12;
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), envMat));
    const pmrem = new THREE.PMREMGenerator(renderer);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 24), skyMat);
    const key = new THREE.DirectionalLight(16777215, 1.6);
    key.castShadow = true;
    key.shadow.mapSize.set(4096, 4096);
    key.shadow.bias = -4e-4;
    key.shadow.normalBias = 0.01;
    const fill = new THREE.AmbientLight(16777215, 0.08);
    R = { renderer, camera, controls, planes, envMat, skyMat, envScene, pmrem, sky, key, fill, envTex: null, lightKey: null, built: null, scene: null, raf: 0, dirty: true };
    controls.addEventListener("change", () => {
      R.dirty = true;
    });
    return R;
  }
  function applyLight(light) {
    const THREE = T3();
    const L2 = LIGHTS[light] || LIGHTS.day;
    if (R.lightKey === light) return;
    R.lightKey = light;
    R.envMat.uniforms.uLight.value.set(...L2);
    R.skyMat.uniforms.uLight.value.set(...L2);
    if (R.envTex) R.envTex.dispose();
    R.envTex = R.pmrem.fromScene(R.envScene, 0.02).texture;
    R.key.color.setRGB(L2[0], L2[1], L2[2]);
    R.fill.color.setRGB(L2[0], L2[1], L2[2]);
    if (R.scene) R.scene.environment = R.envTex;
  }
  function openVitrine(cv, u, result2, opts2) {
    if (!T3()) return false;
    if (!R || R.renderer.domElement !== cv) {
      if (!setupRenderer(cv)) return false;
    }
    t0 = performance.now();
    vitrineUpdate(u, result2, opts2);
    loop();
    return true;
  }
  function vitrineUpdate(u, result2, opts2) {
    if (!R) return;
    const THREE = T3();
    const view = opts2.view || state2 && state2.view || "piece";
    const keepCam = state2 && state2.view === view && !opts2.view;
    state2 = Object.assign({}, state2 || {}, opts2, { view });
    if (opts2.info) state2.infoEl = opts2.info;
    const sc = buildScene(u, result2, Object.assign({}, opts2, { view }));
    if (R.scene) R.scene.traverse((o) => {
      if (o.isMesh && o !== R.sky) {
        o.geometry.dispose();
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
    const scene = new THREE.Scene();
    scene.add(R.sky, R.key, R.key.target, R.fill);
    R.scene = scene;
    applyLight(state2.light);
    scene.environment = R.envTex;
    R.built = buildThree(sc, opts2);
    scene.add(R.built.all);
    R.sc = sc;
    const c = R.built.center, s = R.built.size, hanging = R.built.hanging;
    const kd = hanging ? [-0.5, -0.6, 0.75] : [-0.5, 0.4, 0.8];
    R.key.position.set(c[0] + kd[0] * s * 2, c[1] + kd[1] * s * 2, c[2] + kd[2] * s * 2);
    R.key.target.position.set(c[0], c[1], hanging ? 0 : c[2]);
    const sf = s * 3 + 2.5, sh = R.key.shadow.camera;
    sh.left = -sf;
    sh.right = sf;
    sh.top = sf;
    sh.bottom = -sf;
    sh.near = 0.01;
    sh.far = s * 10 + 6;
    sh.updateProjectionMatrix();
    if (!keepCam) {
      const d = s * (view === "stone" ? 1.3 : hanging ? 1.45 : 1.25), yaw = hanging ? -Math.PI / 2 + 0.4 : -0.6, pitch = hanging ? 0.22 : 0.95;
      R.camera.position.set(c[0] + Math.cos(yaw) * Math.cos(pitch) * d, c[1] + Math.sin(yaw) * Math.cos(pitch) * d, c[2] + Math.sin(pitch) * d);
      R.controls.target.set(c[0], c[1], c[2]);
      R.controls.maxDistance = s * 5;
      R.controls.maxPolarAngle = hanging ? 1.75 : 1.48;
      R.controls.update();
    }
    R.animated = sc.hanging || sc.gems.some((g) => g.tremble || g.absB[3] === 1);
    const n = sc.gems.length;
    if (state2.infoEl) state2.infoEl.textContent = view === "stone" ? "Лупа: один камень. Поверните плеохроичный камень осью (↺) или смените свет — цвет изменится по физике." : `Изделие: ${n} камн${n % 10 === 1 && n % 100 !== 11 ? "ень" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "я" : "ей"}${result2.info.stones.length > MAXI ? ` (показаны первые ${MAXI})` : ""}${sc.hanging ? (sc.hang.earrings ? "; серьга висит на швензе" : sc.hang.bail ? "; подвеска висит на ушке" : "; подвеска висит на колечке") + " и покачивается" : ""}.`;
    R.dirty = true;
  }
  function closeVitrine() {
    if (R) {
      cancelAnimationFrame(R.raf);
      R.raf = 0;
    }
  }
  function loop() {
    cancelAnimationFrame(R.raf);
    const frame = () => {
      R.raf = requestAnimationFrame(frame);
      const cv = R.renderer.domElement;
      if (!state2 || !cv.isConnected || cv.closest("[hidden]")) return;
      R.controls.update();
      if (!R.dirty && !R.animated) return;
      draw();
      R.dirty = false;
    };
    R.raf = requestAnimationFrame(frame);
  }
  function draw() {
    const cv = R.renderer.domElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(2, cv.clientWidth), h = Math.max(2, cv.clientHeight);
    R.renderer.setPixelRatio(dpr);
    const size = R.renderer.getSize(new (T3()).Vector2());
    if (size.x !== w || size.y !== h) {
      R.renderer.setSize(w, h, false);
      R.camera.aspect = w / h;
      R.camera.updateProjectionMatrix();
    }
    const time = (performance.now() - t0) / 1e3;
    const L2 = LIGHTS[state2.light] || LIGHTS.day;
    for (const m of R.built.gems) {
      orientGem(m, time);
      m.material.uniforms.uTime.value = time;
      m.material.uniforms.uLight.value.set(...L2);
    }
    if (R.built.hanging) R.built.pivot.rotation.y = 0.045 * Math.sin(time * 2.1);
    R.renderer.render(R.scene, R.camera);
  }

  // src/ui/main.js
  var $ = (s, r = document) => r.querySelector(s);
  var $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  var DEFAULT = SAMPLES[0].text;
  var mode = "bench";
  var result = null;
  var stepCur = -1;
  var trayGroup = "field";
  var trayQuery = "";
  var idiomMode = {};
  var apoOpened = {};
  var riddle = null;
  var score = { ok: 0, all: 0 };
  var buildRiddle = null;
  function opts() {
    return { theme: state.theme, light: state.light };
  }
  function renderAll(reason) {
    document.body.className = "theme-" + state.theme;
    $("#themeBtn").textContent = state.theme === "night" ? "☾" : "✎";
    $$("[data-light]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.light === state.light)));
    if (reason !== "select") {
      result = processAst(state.ast, { light: state.light });
      if (reason !== "tr" && stepCur >= 0) {
        stepCur = -1;
        $("#stepBtn").textContent = "по шагам ▸";
      }
    }
    renderBench(reason);
    if (mode !== "bench") renderMode();
    if (!$("#vitrine").hidden) vitrineUpdate(state.ast, result, { light: state.light, selected: state.selected });
  }
  function renderBench(reason) {
    const u = state.ast;
    const p = renderPiece(u, { theme: state.theme, light: state.light, selectedId: state.selected, issues: result.issues, info: result.info });
    $("#piece").innerHTML = p.svg;
    fitPiece(p.width, p.height);
    $("#frameBar").innerHTML = frameBarHTML(u);
    $("#inspector").innerHTML = inspectorHTML(u, state.selected, opts(), result.issues);
    $("#structBar").innerHTML = structBarHTML(u, state.selected);
    $("#tree").innerHTML = treeHTML(u, state.selected);
    const ta = $("#notation");
    if (document.activeElement !== ta || reason !== "text") ta.value = result.canonical;
    $("#parseError").hidden = true;
    $("#describe").textContent = result.description;
    $("#gloss").innerHTML = glossHTML(result.reading);
    $("#translate").textContent = result.translation;
    if (document.activeElement !== $("#userTr")) $("#userTr").value = currentTr();
    const prev = !currentTr() && state.trPrev;
    $("#trPrev").hidden = !prev;
    if (prev) $("#trPrev").innerHTML = `Перевод прежней редакции: «${esc(state.trPrev)}». Изделие изменилось — перевод мог перестать ему соответствовать. <button class="mini" id="trKeep">перенести сюда</button>`;
    $("#prag").innerHTML = pragHTML(result.reading.pragmatics);
    $("#issues").innerHTML = issuesHTML(result.issues);
    $("#steps").innerHTML = stepsHTML(result.reading.steps, stepCur);
    let idiom = "";
    if (result.reading.idiom) {
      idiom = `<div class="idiom"><b>Идиома:</b> ${esc(result.reading.idiom.meaning)}` + (result.reading.cadence ? ` — с каденционным знаком: «${esc(result.reading.cadence.owner)}»` : "") + "</div>";
    }
    if (state.note) idiom += `<div class="draftnote">${esc(state.note)}</div>`;
    $("#idiomBox").innerHTML = idiom;
    renderRiddleBar();
    $("#undoBtn").disabled = !state.past.length;
    $("#redoBtn").disabled = !state.future.length;
  }
  function renderRiddleBar() {
    const bar2 = $("#riddleBar");
    if (!buildRiddle) {
      bar2.hidden = true;
      return;
    }
    bar2.hidden = false;
    const solved = checkBuild(buildRiddle, result.translation);
    bar2.className = "riddle-bar" + (solved ? " solved" : "");
    bar2.innerHTML = `<b>Загадка:</b> соберите изделие, которое скажет «${esc(buildRiddle.ps[buildRiddle.answer].translation)}» ` + (solved ? '<span class="ok">— получилось!</span> <button class="mini" data-rdone="1">к загадкам</button>' : '<button class="mini" data-rdone="0">сдаться</button>');
    if (solved && !buildRiddle.counted) {
      buildRiddle.counted = true;
      score.ok++;
      score.all++;
    }
  }
  function renderMode() {
    const m = $("#" + mode);
    if (mode === "dict") m.innerHTML = dictHTML(opts());
    if (mode === "samples") m.innerHTML = samplesHTML(opts(), idiomMode);
    if (mode === "apo") m.innerHTML = apoHTML(opts(), apoOpened);
    if (mode === "riddles") {
      if (!riddle) riddle = newRiddle();
      m.innerHTML = riddlesHTML(riddle, score, opts());
    }
  }
  function setMode(m) {
    if (m !== mode && !$("#vitrine").hidden) closeV();
    mode = m;
    $$(".tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.mode === m)));
    ["bench", "dict", "samples", "apo", "riddles"].forEach((id) => {
      $("#" + id).hidden = id !== m;
    });
    if (m !== "bench") renderMode();
  }
  function renderTray() {
    $("#tray").innerHTML = trayHTML(trayGroup, trayQuery, opts());
  }
  var edit = (fn, sel) => {
    const v = fn(state.ast);
    commit(v, sel !== void 0 ? { select: sel } : {});
  };
  function putMaterial(mat, targetId) {
    const id = targetId || state.selected;
    const h = id ? find(state.ast, id) : null;
    if (h && h.node.type === "stone") return edit((u) => setMaterial(u, id, mat), id);
    if (h && h.node.type === "gap") return edit((u) => fillGap(u, id, mat));
    const st2 = makeStone(mat);
    edit((u) => insertAfter(u, null, st2), st2.id);
  }
  function badTargets(mat) {
    const bad = /* @__PURE__ */ new Set();
    for (const rec of result.info.stones) {
      const v = setMaterial(state.ast, rec.stone.id, mat);
      const r = processAst(v, { light: state.light });
      if (r.issues.some((i) => (i.level === "assemble" || i.level === "apophatic" || i.level === "grammar") && i.ids.includes(rec.stone.id))) bad.add(rec.stone.id);
    }
    return bad;
  }
  function wire() {
    $$(".tabs button").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
    $(".tabs").addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const tabs = $$(".tabs button"), i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      e.stopPropagation();
      const nb = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      nb.focus();
      setMode(nb.dataset.mode);
    });
    $$("[data-light]").forEach((b) => b.addEventListener("click", () => setLight(b.dataset.light)));
    $("#themeBtn").addEventListener("click", () => {
      setTheme(state.theme === "night" ? "engraving" : "night");
      renderTray();
    });
    $("#helpBtn").addEventListener("click", () => {
      $("#abbr").innerHTML = abbrHTML();
      $("#help").hidden = false;
    });
    $("#helpClose").addEventListener("click", () => {
      $("#help").hidden = true;
    });
    $("#help").addEventListener("click", (e) => {
      if (e.target.id === "help") $("#help").hidden = true;
    });
    $("#traySearch").addEventListener("input", (e) => {
      trayQuery = e.target.value;
      renderTray();
    });
    $$("[data-group]").forEach((b) => b.addEventListener("click", () => {
      trayGroup = b.dataset.group;
      $$("[data-group]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      renderTray();
    }));
    $("#tray").addEventListener("click", (e) => {
      const c = e.target.closest(".chip");
      if (c) putMaterial(c.dataset.mat);
    });
    $("#tray").addEventListener("dragstart", (e) => {
      const c = e.target.closest(".chip");
      if (!c) return;
      e.dataTransfer.setData("text/plain", "kamena:" + c.dataset.mat);
      e.dataTransfer.effectAllowed = "copy";
      const bad = badTargets(c.dataset.mat);
      $$("#piece .kn-stone").forEach((g) => g.classList.toggle("dim", bad.has(g.dataset.id)));
    });
    $("#tray").addEventListener("dragend", () => {
      $$("#piece .kn-stone").forEach((g) => g.classList.remove("dim"));
      $("#board").classList.remove("drop");
    });
    const board = $("#board");
    board.addEventListener("dragover", (e) => {
      e.preventDefault();
      board.classList.add("drop");
    });
    board.addEventListener("dragleave", () => board.classList.remove("drop"));
    board.addEventListener("drop", (e) => {
      e.preventDefault();
      board.classList.remove("drop");
      const d = e.dataTransfer.getData("text/plain");
      if (!d.startsWith("kamena:")) return;
      const mat = d.slice(7);
      const t = e.target.closest(".kn-stone, .kn-gap");
      putMaterial(mat, t ? t.dataset.id : "__none__");
    });
    $("#piece").addEventListener("click", (e) => {
      const s = e.target.closest(".kn-stone");
      if (s) {
        select(s.dataset.id === state.selected ? null : s.dataset.id);
        return;
      }
      const g = e.target.closest(".kn-gap");
      if (g) {
        select(g.dataset.id);
        return;
      }
      const j = e.target.closest(".kn-join");
      if (j) {
        cycleJoin(j.dataset.seq, +j.dataset.k);
        return;
      }
      select(null);
    });
    $("#piece").addEventListener("mouseover", (e) => {
      const s = e.target.closest(".kn-stone");
      hlGloss(s ? s.dataset.id : null);
    });
    $("#frameBar").addEventListener("change", (e) => {
      const k = e.target.dataset.frame;
      if (!k) return;
      const v = k === "motto" ? e.target.value.replace(/"/g, "'").trim() || null : e.target.value || null;
      if (k === "anchor") edit((u) => setAnchor(u, v));
      else if (k === "terminator") edit((u) => setTerminator(u, v));
      else if (k === "ground") edit((u) => setFrame(u, v === "enamel" ? { ground: v, groundColor: u.frame.groundColor || "blu" } : { ground: v, groundColor: null }));
      else edit((u) => setFrame(u, { [k]: v }));
    });
    $("#inspector").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || b.disabled) return;
      const id = state.selected;
      if (!id) return;
      const d = b.dataset;
      if (d.cut) edit((u) => setStone(u, id, { cut: d.cut }));
      else if (d.setting) edit((u) => setStone(u, id, { setting: d.setting }));
      else if (d.color) edit((u) => setStone(u, id, { color: d.color }));
      else if (d.flip) edit((u) => setStone(u, id, { orient: { flip: d.flip } }));
      else if (d.tremble) edit((u) => setStone(u, id, { orient: { tremble: d.tremble === "1" } }));
      else if (d.axis !== void 0) edit((u) => setStone(u, id, { orient: { axis: d.axis || null } }));
      else if (d.wrap) edit((u) => wrap(u, idForWrap(id), d.wrap), id);
      else if (d.act) act(d.act);
    });
    $("#inspector").addEventListener("change", (e) => {
      const id = state.selected;
      if (!id) return;
      if (e.target.matches("[data-mat]")) edit((u) => setMaterial(u, id, e.target.value), id);
      if (e.target.matches("[data-rank]")) edit((u) => setStone(u, id, { rank: e.target.value === "" ? null : +e.target.value }));
    });
    $("#structBar").addEventListener("change", (e) => {
      const t = e.target, d = t.dataset;
      if (d.geo) edit((u) => setGeo(u, d.geo, t.value));
      if (d.gset !== void 0) edit((u) => setNode(u, d.gset, { setting: t.value || null }));
      if (d.grank !== void 0) edit((u) => setNode(u, d.grank, { rank: t.value === "" ? null : +t.value }));
      if (d.ringopen) edit((u) => setNode(u, d.ringopen, { open: t.value === "1" }));
      if (d.pave) edit((u) => setPaveCount(u, d.pave, +t.value));
      if (d.counter) edit((u) => setNode(u, d.counter, { counter: t.checked }));
    });
    $("#structBar").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.addgap) edit((u) => addGap(u, b.dataset.addgap));
      if (b.dataset.addray) {
        const st2 = makeStone("CRY", { rank: 2, setting: "pra" });
        edit((u) => {
          const v = clone(u);
          const h = find(v, b.dataset.addray);
          h.node.rays.push(st2);
          return v;
        }, st2.id);
      }
      if (b.dataset.act === "add") act("add");
      if (b.dataset.marshal !== void 0) edit((u) => b.dataset.marshal ? marshal(u, b.dataset.marshal) : unmarshal(u), null);
    });
    $("#tree").addEventListener("click", (e) => {
      const n = e.target.closest(".tnode");
      if (n) select(n.dataset.id);
    });
    let tTimer = null;
    $("#notation").addEventListener("input", (e) => {
      clearTimeout(tTimer);
      const text = e.target.value;
      tTimer = setTimeout(() => {
        const r = parse(text);
        if (!r.ast) {
          const er = r.errors[0];
          const pe = $("#parseError");
          pe.hidden = false;
          pe.innerHTML = `${esc(er.msg)} — позиция ${er.at + 1}: <code>${esc(text.slice(Math.max(0, er.at - 12), er.at))}<u>${esc(text.slice(er.at, Math.max(er.end, er.at + 1)) || "␣")}</u>${esc(text.slice(Math.max(er.end, er.at + 1), er.at + 14))}</code>`;
          return;
        }
        commit(r.ast, { select: null, reason: "text", note: null });
      }, 450);
    });
    $("#userTr").addEventListener("input", (e) => {
      setUserTr(e.target.value);
      $("#trPrev").hidden = true;
    });
    $("#trPrev").addEventListener("click", (e) => {
      if (e.target.id === "trKeep") {
        setUserTr(state.trPrev);
        renderBench("tr");
      }
    });
    $("#undoBtn").addEventListener("click", undo);
    $("#redoBtn").addEventListener("click", redo);
    $("#linkBtn").addEventListener("click", async () => {
      const url = location.href;
      try {
        await navigator.clipboard.writeText(url);
        flash("#linkBtn", "скопировано");
      } catch (e) {
        prompt("Ссылка на изделие:", url);
      }
    });
    $("#svgBtn").addEventListener("click", () => exportSVG(state.ast, result, opts()));
    $("#pngBtn").addEventListener("click", () => exportPNG(state.ast, result, opts()));
    $("#stlBtn").addEventListener("click", () => exportSTL(state.ast, result));
    $("#issues").addEventListener("click", (e) => {
      const li = e.target.closest("[data-issue]");
      if (!li) return;
      const is = result.issues[+li.dataset.issue];
      if (is && is.ids[0]) select(is.ids[0]);
    });
    $("#gloss").addEventListener("mouseover", (e) => {
      const td = e.target.closest(".gcol[data-id]");
      hlStone(td ? td.dataset.id : null);
    });
    $("#gloss").addEventListener("mouseleave", () => hlStone(null));
    $("#stepBtn").addEventListener("click", () => {
      stepCur = (stepCur + 1) % (result.reading.steps.length + 1);
      if (stepCur === result.reading.steps.length) stepCur = -1;
      $("#steps").innerHTML = stepsHTML(result.reading.steps, stepCur);
      const s = result.reading.steps[stepCur];
      hlStones(s ? s.ids : []);
      $("#stepBtn").textContent = stepCur < 0 ? "по шагам ▸" : `шаг ${stepCur + 1} из 8 ▸`;
    });
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-load]");
      if (b) {
        const id = b.dataset.load;
        const item = SAMPLES.find((s) => s.id === id) || IDIOMS.find((s) => s.id === id) || APOPHATIC.find((s) => s.id === id);
        if (item) {
          buildRiddle = null;
          const r0 = parse(item.text || item.start);
          if (r0.ast && item.translation) setUserTr(item.translation, r0.ast);
          loadText(item.text || item.start, { note: item.note || (item.aim ? `Опыт апофатики: ${item.aim} ${item.hint}` : null) });
          setMode("bench");
        }
        return;
      }
      const rk = e.target.closest("[data-rkind]");
      if (rk) {
        riddle = newRiddle(rk.dataset.rkind);
        renderMode();
        return;
      }
      const ra = e.target.closest("[data-rans]");
      if (ra && riddle && riddle.chosen == null) {
        riddle.chosen = +ra.dataset.rans;
        score.all++;
        if (riddle.chosen === riddle.answer) score.ok++;
        renderMode();
        return;
      }
      if (e.target.closest("[data-rnext]")) {
        riddle = newRiddle(riddle && riddle.kind);
        renderMode();
        return;
      }
      if (e.target.closest("[data-rshow]")) {
        riddle.shown = true;
        renderMode();
        return;
      }
      if (e.target.closest("[data-rbuild]")) {
        buildRiddle = riddle;
        loadText("⟦GROUND: nacre; METAL: Au⟧ CRY.fac{bez}", { note: null });
        setMode("bench");
        return;
      }
      const rdn = e.target.closest("[data-rdone]");
      if (rdn) {
        if (rdn.dataset.rdone === "0" && !buildRiddle.counted) {
          score.all++;
          buildRiddle.counted = true;
        }
        buildRiddle = null;
        riddle = newRiddle("build");
        renderBench();
        setMode("riddles");
        return;
      }
      const o = e.target.closest("[data-open]");
      if (o) {
        apoOpened[o.dataset.open] = true;
        renderMode();
        return;
      }
      const i = e.target.closest("[data-idiom]");
      if (i) {
        idiomMode[i.dataset.idiom] = i.dataset.way;
        renderMode();
        return;
      }
      const c = e.target.closest("#dict [data-mat]");
      if (c) {
        e.preventDefault();
        const mat = c.dataset.mat, color = c.dataset.color;
        const st2 = makeStone(mat, color ? { color } : {});
        setMode("bench");
        if (state.selected) {
          putMaterial(mat);
          if (color) edit((u) => setStone(u, state.selected, { color }));
        } else edit((u) => insertAfter(u, null, st2), st2.id);
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.target.matches("textarea, input, select") || e.target.closest(".tabs")) return;
      if (!$("#vitrine").hidden) {
        if (e.key === "Escape") closeV();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      } else if (mode === "bench" && state.selected && (e.key === "Delete" || e.key === "Backspace")) {
        e.preventDefault();
        act("remove");
      } else if (mode === "bench" && state.selected && e.key === "ArrowLeft") act("left");
      else if (mode === "bench" && state.selected && e.key === "ArrowRight") act("right");
      else if (e.key === "Escape") {
        if (!$("#vitrine").hidden) closeV();
        else if (!$("#help").hidden) $("#help").hidden = true;
        else select(null);
      }
    });
    $("#vitrineBtn").addEventListener("click", () => {
      if (!$("#vitrine").hidden) {
        closeV();
        return;
      }
      if (mode !== "bench") setMode("bench");
      placeVitrine();
      $("#vitrine").hidden = false;
      $("#vitrineBtn").setAttribute("aria-pressed", "true");
      const ok = openVitrine($("#vitCanvas"), state.ast, result, { light: state.light, selected: state.selected, info: $("#vitInfo") });
      if (!ok) {
        $("#vitInfo").textContent = "WebGL недоступен в этом браузере — Витрина не может показать изделие. Наборщик работает и без неё.";
      }
    });
    $("#vitClose").addEventListener("click", closeV);
    $$("[data-vview]").forEach((b) => b.addEventListener("click", () => {
      $$("[data-vview]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      vitrineUpdate(state.ast, result, { light: state.light, selected: state.selected, view: b.dataset.vview });
    }));
  }
  function closeV() {
    $("#vitrine").hidden = true;
    $("#vitrineBtn").setAttribute("aria-pressed", "false");
    closeVitrine();
  }
  function placeVitrine() {
    $("#vitrine").style.top = $("header.top").offsetHeight + "px";
  }
  window.addEventListener("resize", () => {
    if (!$("#vitrine").hidden) placeVitrine();
  });
  function idForWrap(id) {
    const h = find(state.ast, id);
    return h && h.key === "stone" ? h.parent.id : id;
  }
  function act(a) {
    const id = state.selected;
    switch (a) {
      case "remove":
        if (id) edit((u) => remove(u, idForWrap(id)), null);
        break;
      case "left":
        if (id) edit((u) => move(u, idForWrap(id), -1), id);
        break;
      case "right":
        if (id) edit((u) => move(u, idForWrap(id), 1), id);
        break;
      case "dup":
        if (id) edit((u) => duplicate(u, idForWrap(id)));
        break;
      case "cadence":
        if (id) edit((u) => addCadence(u, id, "RUB"));
        break;
      case "inlay":
        if (id) {
          const before = state.ast;
          edit((u) => addInlay(u, id, "CRY"));
          const h = find(state.ast, id);
          if (h && h.node.inlays && state.ast !== before) select(h.node.inlays[h.node.inlays.length - 1].id);
        }
        break;
      case "add": {
        const st2 = makeStone("CRY");
        edit((u) => insertAfter(u, id ? idForWrap(id) : null, st2), st2.id);
        break;
      }
    }
  }
  var JOIN_CYCLE = [{ kind: "geo" }, { kind: "join", join: "=" }, { kind: "join", join: "~" }, { kind: "join", join: "-" }, { kind: "join", join: "⋈" }, { kind: "join", join: "=med", via: "CRY" }];
  function cycleJoin(seqId, k) {
    const h = find(state.ast, seqId);
    const q = h && (h.node.type === "seq" ? h.node : h.node.type === "ring" ? h.node.seq : null);
    if (!q) return;
    const cur = q.ops[k];
    const idx = JOIN_CYCLE.findIndex((o) => o.kind === cur.kind && (o.kind === "geo" || o.join === cur.join));
    const next = Object.assign({}, JOIN_CYCLE[(idx + 1) % JOIN_CYCLE.length]);
    if (next.kind === "geo") next.geo = q.geo;
    edit((u) => setOp(u, seqId, k, next));
  }
  function fitPiece(W, H) {
    const svg = $("#piece svg");
    if (!svg) return;
    const box2 = $("#board");
    const aw = Math.max(200, box2.clientWidth - 40), ah = Math.max(200, Math.min(box2.clientHeight, window.innerHeight - 220) - 40);
    const k = Math.min(2.6, aw / W, ah / H);
    svg.setAttribute("width", Math.round(W * k));
    svg.setAttribute("height", Math.round(H * k));
  }
  window.addEventListener("resize", () => {
    const s = $("#piece svg");
    if (s && result) {
      const vb = s.viewBox.baseVal;
      fitPiece(vb.width, vb.height);
    }
  });
  function hlStone(id) {
    $$("#piece .kn-stone").forEach((g) => g.classList.toggle("hl", g.dataset.id === id));
  }
  function hlStones(ids) {
    const s = new Set(ids);
    $$("#piece .kn-stone").forEach((g) => g.classList.toggle("hl", s.has(g.dataset.id)));
  }
  function hlGloss(id) {
    $$("#gloss .gcol[data-id]").forEach((td) => td.classList.toggle("hl", td.dataset.id === id));
  }
  function flash(sel, text) {
    const b = $(sel), t = b.textContent;
    b.textContent = text;
    setTimeout(() => {
      b.textContent = t;
    }, 1200);
  }
  function start() {
    state.theme = loadPref("theme", "night");
    state.light = loadPref("light", "day");
    $("#ver").textContent = "Camena 1.4";
    wire();
    renderTray();
    onChange(renderAll);
    const h = readHash();
    let ok = false;
    if (h && h.text) {
      const r0 = parse(h.text);
      if (r0.ast && h.tr) setUserTr(h.tr, r0.ast);
      ok = !loadText(h.text, { noHistory: true });
    }
    if (!ok) {
      setUserTr(SAMPLES[0].translation, parse(DEFAULT).ast);
      loadText(DEFAULT, { noHistory: true });
    }
    try {
      const saved = JSON.parse(localStorage.getItem("kamena.trans") || "{}");
      for (const k of Object.keys(saved)) if (!state.trans[k]) state.trans[k] = saved[k];
      renderBench("tr");
    } catch (e) {
    }
    window.addEventListener("beforeunload", () => {
      try {
        localStorage.setItem("kamena.trans", JSON.stringify(state.trans));
      } catch (e) {
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();

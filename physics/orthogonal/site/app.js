(() => {
  // src/ui/dom.js
  for (const proto of [Element.prototype, DocumentFragment.prototype]) {
    for (const name of ["append", "prepend", "replaceChildren"]) {
      const native = proto[name];
      if (!native) continue;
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
  function fmt(x, d = 3) {
    if (x === Infinity) return "∞";
    if (x === -Infinity) return "−∞";
    if (Number.isNaN(x)) return "—";
    const a = Math.abs(x);
    if (a < 1e-9) return "0";
    let s;
    if (a !== 0 && (a >= 1e5 || a < 1e-3)) s = x.toExponential(2).replace("e", "·10^").replace("+", "");
    else {
      s = x.toFixed(d);
      if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
    }
    if (s === "-0") s = "0";
    return s.replace(".", ",").replace(/^-/, "−");
  }
  var deg = (rad, d = 1) => fmt(rad * 180 / Math.PI, d) + "°";
  function slider({ label: label2, min, max, step: step2, value, show, onInput, hint }) {
    const val = h("b", null, show(value));
    const inp = h("input", { type: "range", min, max, step: step2, value });
    inp.addEventListener("input", () => {
      const v = parseFloat(inp.value);
      val.textContent = show(v);
      onInput(v);
    });
    const el = h("div", { class: "ctl" }, h("label", null, h("span", null, label2), val), inp, hint ? h("div", { class: "hint" }, hint) : null);
    el.set = (v) => {
      inp.value = v;
      val.textContent = show(v);
    };
    return el;
  }
  function seg(options, value, onPick) {
    const el = h("div", { class: "seg" });
    const btns = options.map(([v, label2]) => {
      const b = h("button", { "aria-pressed": String(v === value), onclick: () => {
        el.set(v);
        onPick(v);
      } }, label2);
      b.dataset.v = v;
      return b;
    });
    el.append(...btns);
    el.set = (v) => btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === String(v))));
    return el;
  }
  function check(label2, value, onToggle) {
    const inp = h("input", { type: "checkbox" });
    inp.checked = !!value;
    inp.addEventListener("change", () => onToggle(inp.checked));
    const el = h("label", { class: "check" }, inp, label2);
    el.set = (v) => {
      inp.checked = !!v;
    };
    return el;
  }
  function facts(rows) {
    const dl = h("dl", { class: "facts" });
    for (const row of rows) {
      if (!row) continue;
      const [k, v, cls] = row;
      dl.append(h("dt", null, k), h("dd", { class: cls || null }, v));
    }
    return dl;
  }
  function dial(angle, kind, size = 22) {
    const c = h("canvas", { class: "dial", width: size * 2, height: size * 2, style: { width: size + "px", height: size + "px" } });
    const g2 = c.getContext("2d");
    const st = getComputedStyle(document.body);
    const r = size - 3;
    g2.translate(size, size);
    g2.strokeStyle = st.getPropertyValue("--line");
    g2.lineWidth = 2;
    g2.beginPath();
    g2.arc(0, 0, r, 0, 2 * Math.PI);
    g2.stroke();
    g2.strokeStyle = st.getPropertyValue("--dim");
    g2.beginPath();
    g2.moveTo(0, r);
    g2.lineTo(0, -r);
    g2.stroke();
    g2.strokeStyle = kind === "reversed" ? st.getPropertyValue("--warn") : st.getPropertyValue("--ortho");
    g2.lineWidth = 3;
    g2.beginPath();
    g2.moveTo(0, 0);
    g2.lineTo(r * Math.sin(angle), -r * Math.cos(angle));
    g2.stroke();
    return c;
  }
  function toast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast.tm);
    toast.tm = setTimeout(() => t.hidden = true, 1800);
  }

  // src/ui/state.js
  function encodeState(mode, st) {
    const p = new URLSearchParams();
    p.set("m", mode);
    for (const [k, v] of Object.entries(st || {})) {
      if (v === void 0 || v === null) continue;
      if (typeof v === "number") p.set(k, String(Math.round(v * 1e5) / 1e5));
      else if (typeof v === "boolean") p.set(k, v ? "1" : "0");
      else p.set(k, String(v));
    }
    return "#" + p.toString();
  }
  function decodeState(hash) {
    const p = new URLSearchParams((hash || "").replace(/^#/, ""));
    const mode = p.get("m");
    const st = {};
    for (const [k, v] of p.entries()) {
      if (k === "m") continue;
      st[k] = v !== "" && !isNaN(Number(v)) ? Number(v) : v;
    }
    return { mode, st };
  }
  function merge(defaults, st) {
    const out = { ...defaults };
    for (const k of Object.keys(defaults)) {
      if (!(k in st)) continue;
      const d = defaults[k], v = st[k];
      if (typeof d === "number" && typeof v === "number" && isFinite(v)) out[k] = v;
      else if (typeof d === "boolean") out[k] = v === 1 || v === "1" || v === true;
      else if (typeof d === "string") out[k] = String(v);
    }
    return out;
  }

  // src/ui/modes/about.js
  var ROWS = [
    ["Смена системы отсчёта", "гиперболический поворот (буст)", "обычный поворот на угол θ; скорость v = tg θ"],
    ["Предельная скорость", "есть: c", "нет; при θ = 90° скорость бесконечна, за 90° тело идёт назад по нашему времени"],
    ["Сложение скоростей", "(v₁ + v₂)/(1 + v₁v₂)", "(v₁ + v₂)/(1 − v₁v₂): при v₁v₂ = 1 — бесконечность"],
    ["Движущиеся часы", "отстают: τ = √(Δt² − Δx²) ≤ Δt", "спешат: τ = √(Δt² + Δx²) ≥ Δt"],
    ["Близнец-путешественник", "моложе домоседа", "старше: 5 св. лет за 4 года — 6,4 года на борту"],
    ["Движущийся стержень", "короче: L√(1 − v²)", "длиннее: L√(1 + v²)"],
    ["Энергия", "E = m/√(1 − v²), растёт без предела", "E = m/√(1 + v²) = m cos θ: падает с ростом скорости; K = m − E ≤ m"],
    ["Свет", "одна скорость для всех длин волн", "v = tg φ на окружности κ² + ν² = ν²_max: красный медленнее фиолетового"],
    ["Распад M → m₁ + m₂", "если M ≥ m₁ + m₂", "если m₁ + m₂ ≥ M (неравенство треугольника)"],
    ["Связанная система", "легче частей", "тяжелее частей"],
    ["Испускание света", "тормозит излучателя", "разгоняет излучателя: создание света порождает энергию"],
    ["Тяготение", "горизонт r = 2M; часы у массы отстают", "горизонта нет; часы у массы спешат; связанная частица энергичнее свободной"],
    ["Свет у звезды", "отклоняется к массе на 4M/b", "красный — к массе, фиолетовый — от неё: гравитационная радуга"],
    ["Температура", "растёт с энергией, всегда > 0", "медленное вещество — при T < 0; на скорости 1 T проходит через ±∞"],
    ["Обращённая звезда", "нет", "стрела времени обратная; видна провалом, связь — через наше будущее"],
    ["Космос", "Большой взрыв в прошлом", "вероятно, без взрыва: a = 0 — полюс выбранной оси; при большой Λ мир — четырёхсфера"],
    ["Одноимённые заряды", "отталкиваются: q²/(4πr)", "вблизи притягиваются: −q²cos(ω_m r)/(4πr)"],
    ["Устойчивость вещества", "основное состояние — дно: ниже излучать некуда", "держит зазор уровней больше m_ph: фотон не может унести порцию"],
    ["Поляризации света", "две поперечные", "три: две поперечные и продольная; скрещённые поляроиды пропускают треть"],
    ["Античастица", "отдельная ветвь: буст её не даёт", "частица, повёрнутая за 90°: кто частица, а кто античастица — зависит от наблюдателя"],
    ["Спин", "SL(2, ℂ): буст не поворачивает спинор", "SU(2) × SU(2): поворот мировой линии на 360° меняет знак спинора"],
    ["Условия в прошлом и будущем", "некорректны для волнового уравнения", "естественны: уравнение эллиптическое, резонансов конечное число"]
  ];
  function createAbout(ctx2) {
    const go2 = (id) => h("a", { href: "#m=" + id, onclick: (e) => {
      e.preventDefault();
      ctx2.go(id);
    } }, "→");
    const tbl = h(
      "table",
      { class: "compare" },
      h("tr", null, h("th", null, ""), h("th", null, "наш мир (σ = −1)"), h("th", null, "ортогональный (σ = +1)")),
      ...ROWS.map(([a, b, c]) => h("tr", null, h("th", { style: { textAlign: "left" } }, a), h("td", { class: "ours" }, b), h("td", { class: "ortho" }, c)))
    );
    const body = h(
      "div",
      { class: "doc-body" },
      h("h2", null, "Mundus Orthogonalis"),
      h("p", null, "В нашем мире квадрат интервала между событиями — dt² − dx² − dy² − dz². Время отличается от пространства одним знаком, и из этого минуса растёт вся теория относительности: предельная скорость, сокращение длин, отставание часов. Здесь минус заменён плюсом:"),
      h("div", { class: "formula", style: { fontSize: "16px", textAlign: "center" } }, "ds² = dt² + dx² + dy² + dz²"),
      h("p", null, "Время становится таким же направлением, как три пространственных. Пространство-время — обычное четырёхмерное евклидово пространство, и всё, что в нём можно делать с линейкой и транспортиром, становится физикой. Эта страница — не повесть, а прибор: одна перемена знака доведена до видимых следствий, и каждое следствие можно потрогать."),
      h("p", null, "Посылка взята у Грега Игана — трилогия «Orthogonal» («The Clockwork Rocket», «The Eternal Flame», «The Arrows of Time», 2011–2013) и подробные физические заметки к ней на gregegan.net. Термины на странице свои; иганские даны в скобках при первом упоминании."),
      h("h3", null, "Окружность вместо гиперболы"),
      h("p", null, "Главный образ этого мира — окружность. У нас всё, что сохраняется при смене отсчёта, лежит на гиперболах: событие, отстоящее на год собственного времени, точка на массовой оболочке, частота и длина волны света. У них те же величины лежат на окружностях. Отсюда:"),
      tbl,
      h("h3", null, "Режимы"),
      h(
        "ul",
        null,
        h("li", null, h("b", null, "Знак "), go2("sign"), " — слайдер знака метрики: гипербола через пару прямых (мир Галилея) переходит в окружность."),
        h("li", null, h("b", null, "Линии "), go2("lines"), " — мировые линии тел, переход в отсчёт тела (поворот), сложение скоростей до бесконечности, удлинение стержня, спорная одновременность."),
        h("li", null, h("b", null, "Путь "), go2("path"), " — маршрут на плоскости (t, x), часы дома и на борту, близнецы, «ракета вечности» с участком бесконечной скорости."),
        h("li", null, h("b", null, "Свет "), go2("light"), " — окружность дисперсии, плоская волна, расплывающийся пакет, доплер как поворот по окружности."),
        h("li", null, h("b", null, "Волна "), go2("wave"), " — двумерный бассейн: импульс расслаивается в радугу; снятие отсечки показывает некорректность задачи Коши."),
        h("li", null, h("b", null, "Небо "), go2("sky"), " — звёзды с цветовыми следами, ортогональные тела (Hurtlers) с тёмной серединой, обращённые звёзды, разгон наблюдателя."),
        h("li", null, h("b", null, "Удары "), go2("collide"), " — законы сохранения как многоугольники: испускание разгоняет, распады наоборот, свет освобождает связанную пару, рассеяние, яма."),
        h("li", null, h("b", null, "Тяготение "), go2("gravity"), " — орбиты у массы (без горизонта, с отталкиванием близких пролётов), гравитационная радуга, ход часов у массы."),
        h("li", null, h("b", null, "Тепло "), go2("heat"), " — температура одной частицы и газа, контакт двух газов, свечение нагретого тела."),
        h("li", null, h("b", null, "Космос "), go2("cosmos"), " — форма четырёхмерия, «начало времени» как полюс оси, пыль и особенность, рост комков, приливы и фокусировка у полюсов."),
        h("li", null, h("b", null, "Вещество "), go2("matter"), " — потенциал заряда, кристалл с резонансным шагом, квантовая лестница, которая запирает испускание."),
        h("li", null, h("b", null, "Поляризация "), go2("polar"), " — три моды света, поляроиды в трёх измерениях, поля E и B."),
        h("li", null, h("b", null, "Частицы "), go2("particles"), " — одна вершина «частица + фотон» в рассказах разных наблюдателей: испускание, поглощение, рождение пары, аннигиляция; спин и SO(4)."),
        h("li", null, h("b", null, "Две стрелы "), go2("arrows"), " — вещество с противоположными стрелами времени (кольца Каца) и поле с условиями в прошлом и будущем."),
        h("li", null, h("b", null, "Загадки "), go2("riddles"), " — посчитать самому.")
      ),
      h("h3", null, "Единицы и условности"),
      h("p", null, "Время и длина измеряются одинаково; скорость синего света равна 1 (у Игана — так же). Частота света нормирована: ν_max = 1. Видимая полоса — дуга окружности дисперсии вокруг синего (угол 45°); по умолчанию ±10°, так что красный край идёт со скоростью ≈ 0,70, фиолетовый ≈ 1,43. Ширину полосы можно менять в «Свете», «Волне» и «Небе»."),
      h("p", null, "Цвета привязаны к нашей шкале нанометров условно: красный край — 700 нм, фиолетовый — 400. Это соглашение о показе, а не физика ортогонального мира."),
      h("p", null, "Вычислено: положения, углы, скорости, цвета, времена, импульсы, число изображений, орбиты, столкновения в газе. Модели: спектр излучения звёзд (sin² 2φ), их яркость (якобиан / r²), «радиационное» трение в яме, температура газа в «контакте» по средней энергии. Модели помечены там, где используются."),
      h("h3", null, "Одно неудобство"),
      h("p", null, "Волновое уравнение этого мира, ∂²ₓA + ∂²ᵧA + ∂²_zA + ∂²ₜA + ω²ₘA = 0, — эллиптическое. Гармоники с длиной волны короче 1/ν_max не колеблются, а растут экспоненциально, и задача «по начальным данным» некорректна. В «Волне» бассейн считается в спектре с отсечкой таких гармоник; её можно снять и посмотреть на взрыв. У Игана исправление этой беды входит в сюжет."),
      h("h3", null, "Обращённые источники"),
      h("p", null, "Тело, чья мировая линия повёрнута больше чем на 90°, живёт со стрелой времени, обратной нашей: оно испускает свет в своё будущее — в наше прошлое. Поэтому с нами его связывают события на нашем будущем световом конусе. По нашей стреле не оно светит нам, а наш приёмник испускает свет, который оно поглотит. На «Небе» такие звёзды видны провалами на подсвеченном фоне, а их цветовой след показывает не прошлое, а будущее звезды. На этом у Игана построена связь с будущим."),
      h("h3", null, "Что пока не вошло"),
      h(
        "ul",
        null,
        h("li", null, "Амплитуды квантовой теории поля: в «Частицах» вершина показана по кинематике, без вероятностей процессов."),
        h("li", null, "Нелинейное образование структур: комки в «Космосе» — сферическая модель до схлопывания."),
        h("li", null, "Двувременные условия для газа с римановыми столкновениями: точно решаются только линейные модели (кольца Каца, поле).")
      ),
      h("h3", null, "Словарь"),
      h(
        "ul",
        null,
        h("li", null, h("b", null, "Отсчёт"), " (frame) — система координат наблюдателя; здесь переход между отсчётами — поворот."),
        h("li", null, h("b", null, "Ортогональное тело"), " (Hurtler) — тело, чья мировая линия перпендикулярна нашей оси времени: бесконечная скорость относительно нас."),
        h("li", null, h("b", null, "Обращённое"), " (time-reversed) — тело или луч, чья мировая линия наклонена больше чем на 90°: идёт назад по нашему времени."),
        h("li", null, h("b", null, "Частица вещества"), " (luxagen) — частица, из которой состоит обычное вещество и которая испускает свет."),
        h("li", null, h("b", null, "Цветовой след"), " — спектр, в который растягивается изображение движущейся звезды."),
        h("li", null, h("b", null, "Продольная мода"), " (longitudinal polarisation) — свет, поле которого колеблется вдоль луча."),
        h("li", null, h("b", null, "Пыль"), " (dust) — вещество, мировые линии которого смотрят в одну сторону; изотропное вещество — во все.")
      ),
      h("h3", null, "Источники"),
      h(
        "ul",
        null,
        h("li", null, "Greg Egan, «Plus, Minus: A Gentle Introduction to the Physics of Orthogonal» — ", h("a", { href: "https://gregegan.net/ORTHOGONAL/00/PM.html", target: "_blank", rel: "noopener" }, "gregegan.net")),
        h("li", null, "Greg Egan, «Geometry and Motion» — ", h("a", { href: "https://gregegan.net/ORTHOGONAL/02/Motion.html", target: "_blank", rel: "noopener" }, "gregegan.net")),
        h("li", null, "Greg Egan, «Geometry and Waves» — ", h("a", { href: "https://gregegan.net/ORTHOGONAL/03/Waves.html", target: "_blank", rel: "noopener" }, "gregegan.net")),
        h("li", null, "Greg Egan, «Riemannian Electromagnetism» — ", h("a", { href: "https://gregegan.net/ORTHOGONAL/04/EM.html", target: "_blank", rel: "noopener" }, "gregegan.net")),
        h("li", null, "Greg Egan, «Riemannian Thermodynamics» и «[Extra]» — ", h("a", { href: "https://gregegan.net/ORTHOGONAL/05/Thermodynamics.html", target: "_blank", rel: "noopener" }, "gregegan.net")),
        h("li", null, "Greg Egan, «Riemannian General Relativity» и «[Extra]» — ", h("a", { href: "https://gregegan.net/ORTHOGONAL/06/GR.html", target: "_blank", rel: "noopener" }, "gregegan.net")),
        h("li", null, "Greg Egan, «Riemannian Quantum Mechanics» и «[Extra]» — ", h("a", { href: "https://gregegan.net/ORTHOGONAL/07/QM.html", target: "_blank", rel: "noopener" }, "gregegan.net")),
        h("li", null, "L. S. Schulman, «Opposite thermodynamic arrows of time», Physical Review Letters 83 (1999)."),
        h("li", null, "M. Wildon, «Collisions in Greg Egan’s Orthogonal physics» (2021)."),
        h("li", null, "Цвета спектра: Wyman, Sloan, Shirley, «Simple Analytic Approximations to the CIE XYZ Color Matching Functions», JCGT, 2013.")
      ),
      h("p", { class: "lede" }, "Сопроводительное эссе с философской частью и полным техническим изложением — «Mundus Orthogonalis» в Synthesises-of-concepts (essays/mundus-orthogonalis.md).")
    );
    const el = h("main", { class: "mode doc", id: "mode-about" }, body);
    return { id: "about", title: "О мире", hint: "Введение", el, getState: () => ({}) };
  }

  // src/ui/layout.js
  function instrument(id) {
    const left = h("aside", { class: "left" });
    const right = h("aside", { class: "right" });
    const bar = h("div", { class: "stage-bar" });
    const stage = h("div", { class: "stage" });
    const note = h("p", { class: "stage-note" });
    const center = h("section", { class: "center" }, bar, stage, note);
    const el = h("main", { class: "mode instrument", id: "mode-" + id }, left, center, right);
    return { el, left, right, bar, stage, note, center };
  }
  function canvasIn(parent) {
    const c = h("canvas");
    parent.append(c);
    return c;
  }
  function rafThrottle(fn) {
    let q = false;
    return () => {
      if (q) return;
      q = true;
      requestAnimationFrame(() => {
        q = false;
        fn();
      });
    };
  }

  // src/render/svgctx.js
  var esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  var r3 = (x) => Math.round(x * 100) / 100;
  var SvgContext = class {
    constructor(W, H) {
      this.W = W;
      this.H = H;
      this.out = [];
      this.m = [1, 0, 0, 1, 0, 0];
      this.stack = [];
      this.path = [];
      this.strokeStyle = "#000";
      this.fillStyle = "#000";
      this.lineWidth = 1;
      this.font = "13px serif";
      this.textAlign = "left";
      this.globalAlpha = 1;
      this.dash = [];
      this.imageSmoothingEnabled = true;
      this._probe = null;
    }
    // ── состояние ──
    save() {
      this.stack.push({ m: this.m.slice(), s: this.strokeStyle, f: this.fillStyle, w: this.lineWidth, font: this.font, ta: this.textAlign, ga: this.globalAlpha, d: this.dash.slice() });
    }
    restore() {
      const s = this.stack.pop();
      if (!s) return;
      this.m = s.m;
      this.strokeStyle = s.s;
      this.fillStyle = s.f;
      this.lineWidth = s.w;
      this.font = s.font;
      this.textAlign = s.ta;
      this.globalAlpha = s.ga;
      this.dash = s.d;
    }
    setTransform(a, b, c, d, e, f2) {
      this.m = [a, b, c, d, e, f2];
    }
    translate(x, y) {
      const m = this.m;
      m[4] += m[0] * x + m[2] * y;
      m[5] += m[1] * x + m[3] * y;
    }
    scale(x, y) {
      const m = this.m;
      m[0] *= x;
      m[1] *= x;
      m[2] *= y;
      m[3] *= y;
    }
    setLineDash(d) {
      this.dash = (d || []).slice();
    }
    tp(x, y) {
      const m = this.m;
      return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    }
    get k() {
      return Math.sqrt(Math.abs(this.m[0] * this.m[3] - this.m[1] * this.m[2])) || 1;
    }
    // ── пути ──
    beginPath() {
      this.path = [];
    }
    moveTo(x, y) {
      const [X, Y] = this.tp(x, y);
      this.path.push("M" + r3(X) + " " + r3(Y));
    }
    lineTo(x, y) {
      const [X, Y] = this.tp(x, y);
      this.path.push((this.path.length ? "L" : "M") + r3(X) + " " + r3(Y));
    }
    closePath() {
      this.path.push("Z");
    }
    arc(cx, cy, r, a0, a1, ccw = false) {
      let da = a1 - a0;
      if (ccw) {
        while (da > 0) da -= 2 * Math.PI;
      } else {
        while (da < 0) da += 2 * Math.PI;
      }
      if (Math.abs(a1 - a0) >= 2 * Math.PI - 1e-9) da = ccw ? -2 * Math.PI : 2 * Math.PI;
      const n = Math.max(8, Math.ceil(Math.abs(da) / (Math.PI / 48)));
      for (let i = 0; i <= n; i++) {
        const a = a0 + da * i / n, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
        if (i === 0 && this.path.length) this.lineTo(x, y);
        else if (i === 0) this.moveTo(x, y);
        else this.lineTo(x, y);
      }
    }
    common() {
      const a = this.globalAlpha < 1 ? ` opacity="${r3(this.globalAlpha)}"` : "";
      return a;
    }
    stroke() {
      if (!this.path.length) return;
      const dash = this.dash.length ? ` stroke-dasharray="${this.dash.map((x) => r3(x * this.k)).join(" ")}"` : "";
      this.out.push(`<path d="${this.path.join("")}" fill="none" stroke="${esc(this.strokeStyle)}" stroke-width="${r3(this.lineWidth * this.k)}"${dash}${this.common()}/>`);
    }
    fill() {
      if (!this.path.length) return;
      this.out.push(`<path d="${this.path.join("")}" fill="${esc(this.fillStyle)}"${this.common()}/>`);
    }
    rectPath(x, y, w, h2) {
      const p = [this.tp(x, y), this.tp(x + w, y), this.tp(x + w, y + h2), this.tp(x, y + h2)];
      return "M" + p.map(([X, Y]) => r3(X) + " " + r3(Y)).join("L") + "Z";
    }
    fillRect(x, y, w, h2) {
      this.out.push(`<path d="${this.rectPath(x, y, w, h2)}" fill="${esc(this.fillStyle)}"${this.common()}/>`);
    }
    strokeRect(x, y, w, h2) {
      this.out.push(`<path d="${this.rectPath(x, y, w, h2)}" fill="none" stroke="${esc(this.strokeStyle)}" stroke-width="${r3(this.lineWidth * this.k)}"${this.common()}/>`);
    }
    // ── текст ──
    fontParts() {
      const m = /^\s*(italic\s+)?(bold\s+)?(\d+(?:\.\d+)?)px\s+(.+)$/.exec(this.font) || [];
      return { italic: !!m[1], bold: !!m[2], size: parseFloat(m[3] || 13), family: (m[4] || "serif").replace(/"/g, "'") };
    }
    measureText(s) {
      if (!this._probe) this._probe = document.createElement("canvas").getContext("2d");
      this._probe.font = this.font;
      return this._probe.measureText(s);
    }
    fillText(s, x, y) {
      const [X, Y] = this.tp(x, y), f2 = this.fontParts();
      const anchor = this.textAlign === "right" || this.textAlign === "end" ? "end" : this.textAlign === "center" ? "middle" : "start";
      this.out.push(`<text x="${r3(X)}" y="${r3(Y)}" font-family="${esc(f2.family)}" font-size="${r3(f2.size * this.k)}"${f2.italic ? ' font-style="italic"' : ""}${f2.bold ? ' font-weight="bold"' : ""} text-anchor="${anchor}" fill="${esc(this.fillStyle)}"${this.common()}>${esc(s)}</text>`);
    }
    // ── растровые вставки ──
    drawImage(img, x, y, w, h2) {
      const W = w ?? img.width, H = h2 ?? img.height;
      const [X, Y] = this.tp(x, y), k = this.k;
      let url = "";
      try {
        url = img.toDataURL("image/png");
      } catch (e) {
        return;
      }
      this.out.push(`<image x="${r3(X)}" y="${r3(Y)}" width="${r3(W * k)}" height="${r3(H * k)}" href="${url}" preserveAspectRatio="none"${this.common()}/>`);
    }
    putImageData() {
    }
    inner() {
      return this.out.join("\n");
    }
    toString() {
      return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${this.W}" height="${this.H}" viewBox="0 0 ${this.W} ${this.H}">
${this.out.join("\n")}
</svg>
`;
    }
  };
  function planeSvg(plane, draw) {
    const g0 = plane.g;
    const s = new SvgContext(plane.c.width, plane.c.height);
    plane.g = s;
    try {
      draw();
    } finally {
      plane.g = g0;
    }
    draw();
    return s.toString();
  }
  function joinSvg(parts) {
    let x = 0;
    const H = Math.max(...parts.map((p) => p.H));
    const body = parts.map((p) => {
      const g2 = `<g transform="translate(${x},0)">${p.inner()}</g>`;
      x += p.W;
      return g2;
    }).join("\n");
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${x}" height="${H}" viewBox="0 0 ${x} ${H}">
${body}
</svg>
`;
  }

  // src/render/plane.js
  function themeColors() {
    const st = getComputedStyle(document.body);
    const g2 = (n) => st.getPropertyValue(n).trim();
    return {
      bg: g2("--board"),
      ink: g2("--ink"),
      dim: g2("--dim"),
      line: g2("--line"),
      grid: g2("--grid"),
      axis: g2("--axis"),
      ortho: g2("--ortho"),
      ours: g2("--ours"),
      accent: g2("--accent"),
      warn: g2("--warn"),
      ok: g2("--ok"),
      tick: g2("--tick"),
      draft: document.body.classList.contains("theme-draft")
    };
  }
  var Plane = class {
    constructor(canvas, opts = {}) {
      this.c = canvas;
      this.g = canvas.getContext("2d");
      this.scale = opts.scale || 60;
      this.ox = 0.5;
      this.oy = opts.oy ?? 0.8;
      this.dpr = 1;
      this.W = 0;
      this.H = 0;
    }
    fit() {
      const r = this.c.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
      if (W !== this.W || H !== this.H || dpr !== this.dpr) {
        this.W = W;
        this.H = H;
        this.dpr = dpr;
        this.c.width = Math.round(W * dpr);
        this.c.height = Math.round(H * dpr);
      }
      this.g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      return this;
    }
    sx(x) {
      return this.W * this.ox + x * this.scale;
    }
    sy(t) {
      return this.H * this.oy - t * this.scale;
    }
    toWorld(px, py) {
      return { x: (px - this.W * this.ox) / this.scale, t: (this.H * this.oy - py) / this.scale };
    }
    bounds() {
      const a = this.toWorld(0, this.H), b = this.toWorld(this.W, 0);
      return { x0: a.x, x1: b.x, t0: a.t, t1: b.t };
    }
    clear(col) {
      const g2 = this.g;
      g2.save();
      g2.setTransform(1, 0, 0, 1, 0, 0);
      g2.fillStyle = col;
      g2.fillRect(0, 0, this.c.width, this.c.height);
      g2.restore();
    }
    grid(col, step2 = 1) {
      const g2 = this.g, b = this.bounds();
      g2.strokeStyle = col;
      g2.lineWidth = 1;
      g2.beginPath();
      for (let x = Math.ceil(b.x0 / step2) * step2; x <= b.x1; x += step2) {
        g2.moveTo(this.sx(x), 0);
        g2.lineTo(this.sx(x), this.H);
      }
      for (let t = Math.ceil(b.t0 / step2) * step2; t <= b.t1; t += step2) {
        g2.moveTo(0, this.sy(t));
        g2.lineTo(this.W, this.sy(t));
      }
      g2.stroke();
    }
    axes(col, labelCol, tLabel = "t", xLabel = "x") {
      const g2 = this.g;
      g2.strokeStyle = col;
      g2.lineWidth = 1.2;
      g2.beginPath();
      g2.moveTo(0, this.sy(0));
      g2.lineTo(this.W, this.sy(0));
      g2.moveTo(this.sx(0), 0);
      g2.lineTo(this.sx(0), this.H);
      g2.stroke();
      g2.fillStyle = labelCol;
      g2.font = "italic 14px Spectral, Georgia, serif";
      g2.fillText(tLabel, this.sx(0) + 6, 16);
      g2.fillText(xLabel, this.W - 14, this.sy(0) - 6);
    }
    line(t1, x1, t2, x2, col, w = 1.5, dash = null) {
      const g2 = this.g;
      g2.strokeStyle = col;
      g2.lineWidth = w;
      g2.setLineDash(dash || []);
      g2.beginPath();
      g2.moveTo(this.sx(x1), this.sy(t1));
      g2.lineTo(this.sx(x2), this.sy(t2));
      g2.stroke();
      g2.setLineDash([]);
    }
    // Прямая через событие (t, x) в направлении (dt, dx) во весь кадр.
    infLine(t, x, dt, dx, col, w = 1, dash = null) {
      const L = 4 * Math.max(this.W, this.H) / this.scale, n = Math.hypot(dt, dx) || 1;
      this.line(t - dt / n * L, x - dx / n * L, t + dt / n * L, x + dx / n * L, col, w, dash);
    }
    poly(pts, col, w = 1.5, dash = null) {
      if (!pts.length) return;
      const g2 = this.g;
      g2.strokeStyle = col;
      g2.lineWidth = w;
      g2.setLineDash(dash || []);
      g2.beginPath();
      let pen = false;
      for (const p of pts) {
        if (!p || !isFinite(p.t) || !isFinite(p.x)) {
          pen = false;
          continue;
        }
        const X = this.sx(p.x), Y = this.sy(p.t);
        if (pen) g2.lineTo(X, Y);
        else {
          g2.moveTo(X, Y);
          pen = true;
        }
      }
      g2.stroke();
      g2.setLineDash([]);
    }
    dot(t, x, col, r = 4, ring = false) {
      const g2 = this.g;
      g2.beginPath();
      g2.arc(this.sx(x), this.sy(t), r, 0, 2 * Math.PI);
      if (ring) {
        g2.strokeStyle = col;
        g2.lineWidth = 2;
        g2.stroke();
      } else {
        g2.fillStyle = col;
        g2.fill();
      }
    }
    tick(t, x, dt, dx, col, len = 5) {
      const g2 = this.g, X = this.sx(x), Y = this.sy(t);
      const n = Math.hypot(dt, dx) || 1;
      const ux = -dt / n, uy = -dx / n;
      g2.strokeStyle = col;
      g2.lineWidth = 1.4;
      g2.beginPath();
      g2.moveTo(X - ux * len, Y - uy * len);
      g2.lineTo(X + ux * len, Y + uy * len);
      g2.stroke();
    }
    text(s, t, x, col, dx = 6, dy = -6, font = "13px Spectral, Georgia, serif") {
      const g2 = this.g;
      g2.fillStyle = col;
      g2.font = font;
      g2.fillText(s, this.sx(x) + dx, this.sy(t) + dy);
    }
  };
  function attachDrag(plane, { hit, drag, end, wheel }) {
    const c = plane.c;
    let cur = null;
    const pos = (e) => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    c.addEventListener("pointerdown", (e) => {
      const [px, py] = pos(e);
      const id = hit(px, py);
      if (id !== null && id !== void 0) {
        cur = id;
        c.setPointerCapture(e.pointerId);
        drag(cur, plane.toWorld(px, py), e);
        e.preventDefault();
      }
    });
    c.addEventListener("pointermove", (e) => {
      const [px, py] = pos(e);
      if (cur !== null) {
        drag(cur, plane.toWorld(px, py), e);
        return;
      }
      c.style.cursor = hit(px, py) !== null && hit(px, py) !== void 0 ? "grab" : "default";
    });
    const up = () => {
      if (cur !== null) {
        cur = null;
        end && end();
      }
    };
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    if (wheel) c.addEventListener("wheel", (e) => {
      e.preventDefault();
      wheel(e.deltaY < 0 ? 1.15 : 1 / 1.15);
    }, { passive: false });
  }

  // src/core/metric.js
  var HALF_PI = Math.PI / 2;
  function C(sigma, a) {
    if (sigma > 0) return Math.cos(Math.sqrt(sigma) * a);
    if (sigma < 0) return Math.cosh(Math.sqrt(-sigma) * a);
    return 1;
  }
  function S(sigma, a) {
    if (sigma > 0) {
      const r = Math.sqrt(sigma);
      return Math.sin(r * a) / r;
    }
    if (sigma < 0) {
      const r = Math.sqrt(-sigma);
      return Math.sinh(r * a) / r;
    }
    return a;
  }
  function angleFromV(sigma, v) {
    if (sigma > 0) {
      if (v === Infinity) return HALF_PI;
      if (v === -Infinity) return -HALF_PI;
      return Math.atan(v * Math.sqrt(sigma)) / Math.sqrt(sigma);
    }
    if (sigma < 0) {
      const r = Math.sqrt(-sigma);
      const u = Math.max(-0.999999999, Math.min(0.999999999, v * r));
      return Math.atanh(u) / r;
    }
    return v;
  }
  function vFromAngle(sigma, a) {
    const c = C(sigma, a);
    if (sigma > 0 && Math.abs(c) < 1e-12) return a > 0 ? Infinity : -Infinity;
    return S(sigma, a) / c;
  }
  function toFrame(sigma, a, t, x) {
    const c = C(sigma, a), s = S(sigma, a);
    return [c * t + sigma * s * x, -s * t + c * x];
  }
  function addVelocities(sigma, v1, v2) {
    if (sigma > 0) return vFromAngle(sigma, angleFromV(sigma, v1) + angleFromV(sigma, v2));
    return (v1 + v2) / (1 - sigma * v1 * v2);
  }
  function motionKind(sigma, a) {
    if (sigma <= 0) return "normal";
    const d = Math.abs(a) - HALF_PI;
    if (Math.abs(d) < 1e-9) return "infinite";
    return d > 0 ? "reversed" : "normal";
  }
  function rotationTN(a, n) {
    const c = Math.cos(a), s = Math.sin(a);
    return (v) => {
      const xn = v[1] * n[0] + v[2] * n[1] + v[3] * n[2];
      const t2 = c * v[0] + s * xn;
      const xn2 = -s * v[0] + c * xn;
      const d = xn2 - xn;
      return [t2, v[1] + d * n[0], v[2] + d * n[1], v[3] + d * n[2]];
    };
  }

  // src/ui/modes/sign.js
  var DEF = { sg: 1, a: 0.5 };
  function createSign(ctx2) {
    const L = instrument("sign");
    let st = { ...DEF };
    const plane = new Plane(canvasIn(L.stage), { scale: 55, oy: 0.55 });
    const redraw = rafThrottle(draw);
    const sSigma = slider({
      label: "Знак метрики σ",
      min: -1,
      max: 1,
      step: 0.01,
      value: st.sg,
      show: (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + fmt(Math.abs(v), 2),
      onInput: (v) => {
        st.sg = Math.abs(v) < 0.015 ? 0 : v;
        fixAngle();
        changed();
      },
      hint: "ds² = dt² + σ·dx². Слева наш мир (σ = −1), справа ортогональный (σ = +1)."
    });
    L.left.append(
      h("h2", null, "Один знак"),
      h("p", { class: "lede" }, "Весь этот мир получается из нашего переменой одного знака в формуле интервала. Тяните ползунок и следите за кривой «единица собственного времени»: у нас это гипербола, у них — окружность."),
      sSigma,
      h(
        "div",
        { class: "row" },
        h("button", { class: "btn small", onclick: () => {
          st.sg = -1;
          sSigma.set(-1);
          fixAngle();
          changed();
        } }, "наш мир"),
        h("button", { class: "btn small", onclick: () => {
          st.sg = 0;
          sSigma.set(0);
          changed();
        } }, "Галилей"),
        h("button", { class: "btn small", onclick: () => {
          st.sg = 1;
          sSigma.set(1);
          changed();
        } }, "ортогональный")
      ),
      h("p", { class: "lede" }, "Тело (золотая или серебряная линия) можно поворачивать за ручку. Засечки на нём — годы его собственных часов: они всегда лежат на калибровочных кривых.")
    );
    L.note.textContent = "Пунктир — линия одновременности тела. При σ < 0 тонкие диагонали — предел скорости (у нас это свет).";
    function fixAngle() {
      if (st.sg < 0) {
        const vmax = 1 / Math.sqrt(-st.sg);
        const v = vFromAngle(st.sg, st.a);
        if (!(Math.abs(v) < vmax * 0.98)) st.a = angleFromV(st.sg, Math.sign(v || 1) * vmax * 0.9);
      }
    }
    function changed() {
      redraw();
      passport();
      ctx2.onState();
    }
    attachDrag(plane, {
      hit: (px, py) => {
        const a = st.a;
        const tip = [C(st.sg, a) * 3, S(st.sg, a) * 3];
        return Math.hypot(plane.sx(tip[1]) - px, plane.sy(tip[0]) - py) < 14 ? "tip" : null;
      },
      drag: (_, w) => {
        if (st.sg > 0) st.a = Math.atan2(Math.sqrt(st.sg) * w.x, w.t) / Math.sqrt(st.sg);
        else if (st.sg < 0) {
          if (w.t > 0.05) st.a = angleFromV(st.sg, w.x / w.t);
          fixAngle();
        } else if (w.t > 0.05) st.a = w.x / w.t;
        changed();
      },
      wheel: (k) => {
        plane.scale = Math.max(15, Math.min(200, plane.scale * k));
        redraw();
      }
    });
    function curve2(sg, R) {
      const pts = [];
      if (sg > 0) {
        const r = Math.sqrt(sg);
        for (let i = 0; i <= 240; i++) {
          const u = i / 240 * 2 * Math.PI;
          pts.push({ t: R * Math.cos(u), x: R * Math.sin(u) / r });
        }
        return [pts];
      }
      if (sg < 0) {
        const r = Math.sqrt(-sg), up = [], dn = [];
        for (let i = -120; i <= 120; i++) {
          const u = i / 30;
          up.push({ t: R * Math.cosh(u), x: R * Math.sinh(u) / r });
          dn.push({ t: -R * Math.cosh(u), x: R * Math.sinh(u) / r });
        }
        return [up, dn];
      }
      return [[{ t: R, x: -100 }, { t: R, x: 100 }], [{ t: -R, x: -100 }, { t: -R, x: 100 }]];
    }
    function draw() {
      const T = themeColors();
      plane.fit();
      plane.clear(T.bg);
      plane.grid(T.grid, 1);
      plane.axes(T.axis, T.dim);
      const sg = st.sg;
      const col = sg > 0 ? T.ortho : sg < 0 ? T.ours : T.dim;
      for (let R = 1; R <= 6; R++) for (const c2 of curve2(sg, R)) plane.poly(c2, col, R === 1 ? 2 : 1, R === 1 ? null : [3, 4]);
      if (sg < 0) {
        const r = Math.sqrt(-sg);
        plane.infLine(0, 0, r, 1, T.dim, 0.8, [2, 5]);
        plane.infLine(0, 0, r, -1, T.dim, 0.8, [2, 5]);
      }
      const a = st.a, c = C(sg, a), s = S(sg, a);
      plane.infLine(0, 0, c, s, col, 2.2);
      const sd = [-sg * s, c];
      plane.infLine(0, 0, sd[0], sd[1], col, 1, [6, 5]);
      for (let k = -8; k <= 8; k++) if (k) {
        plane.dot(c * k, s * k, col, 3);
        plane.tick(c * k, s * k, c, s, col, 6);
      }
      plane.dot(c * 3, s * 3, T.accent, 7, true);
      plane.text("1 год тела", c, s, col);
    }
    function passport() {
      const sg = st.sg, a = st.a, kind = motionKind(sg, a), v = vFromAngle(sg, a);
      const world = sg > 0.99 ? "ортогональный" : sg < -0.99 ? "наш" : sg === 0 ? "галилеев (вырожденный)" : "промежуточный";
      const curveName = sg > 0 ? "окружность (эллипс)" : sg < 0 ? "гипербола" : "пара прямых";
      L.right.replaceChildren(
        h("h2", null, "Паспорт"),
        facts([
          ["мир", world, sg > 0 ? "ortho" : sg < 0 ? "ours" : ""],
          ["единица времени", curveName],
          ["скорость тела", h("span", null, fmt(Math.abs(v), 3), " ", dial(sg > 0 ? a * Math.sqrt(sg) : Math.atan(v), kind))],
          ["угол / быстрота", sg > 0 ? deg(a * Math.sqrt(sg)) : fmt(a, 3)],
          ["часы тела: дома за его год", fmt(C(sg, a), 3) + " г."],
          ["стержень 1 в движении", fmt(1 / C(sg, a), 3)],
          ["предел скорости", sg < 0 ? fmt(1 / Math.sqrt(-sg), 3) : "нет"]
        ]),
        kind !== "normal" ? h("p", null, h("span", { class: "tag " + (kind === "infinite" ? "inf" : "rev") }, kind === "infinite" ? "бесконечная скорость" : "обращённое: идёт назад по нашему времени")) : null,
        h("div", { class: "formula" }, `ds² = dt² ${sg >= 0 ? "+" : "−"} ${fmt(Math.abs(sg), 2)}·dx²`),
        h(
          "div",
          { class: "explain" },
          h("p", null, sg > 0 ? "При σ > 0 пространство-время евклидово: смена отсчёта — обычный поворот, скорость — тангенс угла. Повернуть мировую линию на 90° можно — это бесконечная скорость; дальше линия идёт назад по нашему времени." : sg < 0 ? "При σ < 0 смена отсчёта — гиперболический поворот, буст. Мировая линия не может наклониться за диагональ: есть предельная скорость, и все наблюдатели с ней согласны." : "При σ = 0 время абсолютно: единица собственного времени — горизонталь, любые скорости допустимы, но одновременность у всех одна. Это мир Галилея — граница между двумя геометриями."),
          h(
            "table",
            { class: "compare" },
            h("tr", null, h("th", null, ""), h("th", null, "наш (σ < 0)"), h("th", null, "Галилей (σ = 0)"), h("th", null, "ортогональный (σ > 0)")),
            h("tr", null, h("th", null, "отсчёт"), h("td", { class: "ours" }, "буст: гиперболический поворот"), h("td", null, "сдвиг: t′ = t, x′ = x − vt"), h("td", { class: "ortho" }, "поворот")),
            h("tr", null, h("th", null, "скорость"), h("td", { class: "ours" }, "th быстроты"), h("td", null, "наклон линии"), h("td", { class: "ortho" }, "tg угла")),
            h("tr", null, h("th", null, "предел"), h("td", { class: "ours" }, "1/√|σ|, общий для всех"), h("td", null, "нет; время абсолютно"), h("td", { class: "ortho" }, "нет; за 90° — обращение"))
          ),
          h("p", null, "Засечки собственного времени ложатся на калибровочные кривые. У нас засечки движущихся часов уходят выше по нашей оси времени, чем засечки домашних, — часы отстают. У них засечки ниже — движущиеся часы спешат.")
        )
      );
    }
    return {
      id: "sign",
      title: "Знак",
      hint: "Один знак в формуле интервала",
      el: L.el,
      activate() {
        draw();
        passport();
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF, s);
        sSigma.set(st.sg);
      },
      exportCanvas: () => plane.c,
      exportSvg: () => planeSvg(plane, draw)
    };
  }

  // src/ui/modes/lines.js
  var DEF2 = { sg: 1, n: 2, a1: 0.6, a2: -0.4, a3: 1.2, f: 0, rod: false, ev: true, pr: "" };
  var NAMES = ["дом", "А", "Б", "В"];
  function createLines(ctx2) {
    const L = instrument("lines");
    let st = { ...DEF2 };
    let frameA = 0;
    let anim = null;
    const plane = new Plane(canvasIn(L.stage), { scale: 48, oy: 0.55 });
    const redraw = rafThrottle(draw);
    const ang = (i) => i === 0 ? 0 : st["a" + i];
    const targetFrame = () => ang(st.f);
    const world = seg([[1, "ортогональный"], [-1, "наш"]], st.sg, (v) => {
      switchWorld(v);
    });
    const nSeg = seg([[1, "одно тело"], [2, "два"], [3, "три"]], st.n, (v) => {
      st.n = v;
      if (st.f > v) st.f = 0;
      changed();
    });
    const frameBox = h("div", { class: "row" });
    const rodChk = check("стержень длины 2, покоящийся в отсчёте А", st.rod, (v) => {
      st.rod = v;
      changed();
    });
    const evChk = check("события P и Q", st.ev, (v) => {
      st.ev = v;
      changed();
    });
    const presetBox = h("div", { class: "presets" });
    const PRESETS = [
      ["add", "Сложение до бесконечности", () => {
        st.n = 2;
        st.a1 = angleFromV(st.sg, st.sg > 0 ? 1 : 0.6);
        st.a2 = 2 * st.a1;
        st.f = 0;
        st.rod = false;
      }],
      ["rod", "Стержень в движении длиннее", () => {
        st.n = 1;
        st.a1 = angleFromV(st.sg, 0.75);
        st.rod = true;
        st.f = 0;
      }],
      ["beyond", "Тело за девяносто градусов", () => {
        st.n = 2;
        st.a1 = st.sg > 0 ? 2.1 : angleFromV(-1, 0.95);
        st.a2 = st.sg > 0 ? Math.PI / 2 : angleFromV(-1, 0.6);
        st.f = 0;
        st.rod = false;
      }],
      ["simult", "Спорная одновременность", () => {
        st.n = 2;
        st.a1 = angleFromV(st.sg, 0.5);
        st.a2 = -angleFromV(st.sg, 0.5);
        st.ev = true;
        st.f = 0;
        st.rod = false;
      }]
    ];
    for (const [id, title, fn] of PRESETS) presetBox.append(h("button", { "data-p": id, onclick: () => {
      fn();
      st.pr = id;
      frameA = targetFrame();
      syncUi();
      changed();
    } }, title));
    L.left.append(
      h("h2", null, "Мировые линии"),
      h("p", { class: "lede" }, "Каждое тело — прямая на плоскости (t, x). Тяните ручки на концах; засечки — годы собственных часов, пунктир — линия одновременности тела."),
      world,
      h("div", { class: "ctl" }, nSeg),
      h("h3", null, "Смотреть из отсчёта"),
      frameBox,
      rodChk,
      evChk,
      h("h3", null, "Опыты"),
      presetBox
    );
    L.note.textContent = "Переход в отсчёт тела у них — поворот всей картинки, у нас — буст: гиперболы остаются на месте, прямые скользят по ним.";
    function syncUi() {
      world.set(st.sg);
      nSeg.set(st.n);
      rodChk.set(st.rod);
      evChk.set(st.ev);
      frameBox.replaceChildren(...[0, 1, 2, 3].slice(0, st.n + 1).map((i) => h("button", { class: "btn small" + (st.f === i ? " primary" : ""), onclick: () => goFrame(i) }, NAMES[i])));
      for (const b of presetBox.children) b.classList.toggle("on", b.dataset.p === st.pr);
    }
    function switchWorld(v) {
      for (const i of [1, 2, 3]) {
        let vel = vFromAngle(st.sg, st["a" + i]);
        if (v < 0) {
          if (!(Math.abs(vel) < 1) || motionKind(st.sg, st["a" + i]) !== "normal") vel = Math.sign(vel || 1) * 0.9;
        }
        st["a" + i] = angleFromV(v, vel);
      }
      st.sg = v;
      frameA = targetFrame();
      st.pr = "";
      syncUi();
      changed();
    }
    function goFrame(i) {
      st.f = i;
      syncUi();
      const from = frameA, to = targetFrame(), t0 = performance.now();
      cancelAnimationFrame(anim);
      const tick = (now) => {
        const u = Math.min(1, (now - t0) / 700), e = u * u * (3 - 2 * u);
        frameA = from + (to - from) * e;
        draw();
        if (u < 1) anim = requestAnimationFrame(tick);
        else {
          passport();
          ctx2.onState();
        }
      };
      anim = requestAnimationFrame(tick);
    }
    function changed() {
      syncUi();
      redraw();
      passport();
      ctx2.onState();
    }
    const tipT = 4;
    const rel = (i) => ang(i) - frameA;
    attachDrag(plane, {
      hit: (px, py) => {
        for (let i = 1; i <= st.n; i++) {
          const r = rel(i);
          if (Math.hypot(plane.sx(S(st.sg, r) * tipT) - px, plane.sy(C(st.sg, r) * tipT) - py) < 14) return i;
        }
        return null;
      },
      drag: (i, w) => {
        let r;
        if (st.sg > 0) r = Math.atan2(w.x, w.t);
        else {
          if (w.t < 0.1) return;
          r = angleFromV(-1, Math.max(-0.97, Math.min(0.97, w.x / w.t)));
        }
        st["a" + i] = r + frameA;
        st.pr = "";
        if (st.f === i) frameA = st["a" + i];
        syncUi();
        redraw();
        passport();
        ctx2.onState();
      },
      wheel: (k) => {
        plane.scale = Math.max(15, Math.min(160, plane.scale * k));
        redraw();
      }
    });
    const EV = [{ id: "P", t: 1.5, x: -2.5 }, { id: "Q", t: 1.5, x: 2.5 }];
    function draw() {
      const T = themeColors(), sg = st.sg, col = sg > 0 ? T.ortho : T.ours;
      plane.fit();
      plane.clear(T.bg);
      plane.grid(T.grid, 1);
      plane.axes(T.axis, T.dim, "t′", "x′");
      for (let R = 1; R <= 8; R++) {
        const pts = [];
        if (sg > 0) for (let k = 0; k <= 200; k++) {
          const u = k / 200 * 2 * Math.PI;
          pts.push({ t: R * Math.cos(u), x: R * Math.sin(u) });
        }
        else for (let k = -100; k <= 100; k++) {
          const u = k / 25;
          pts.push({ t: R * Math.cosh(u), x: R * Math.sinh(u) });
        }
        plane.poly(pts, T.grid === T.line ? T.dim : col, 0.6, [2, 6]);
      }
      if (sg < 0) {
        plane.infLine(0, 0, 1, 1, T.dim, 0.8, [2, 5]);
        plane.infLine(0, 0, 1, -1, T.dim, 0.8, [2, 5]);
      }
      const palette = [T.dim, col, T.accent, T.ok];
      for (let i = 0; i <= st.n; i++) {
        const r = rel(i), c = C(sg, r), s = S(sg, r);
        const ccol = palette[i];
        plane.infLine(0, 0, c, s, ccol, i === 0 ? 1.4 : 2.2);
        for (let k = -10; k <= 10; k++) if (k) plane.tick(c * k, s * k, c, s, ccol, 5);
        if (i === st.f) plane.infLine(0, 0, -sg * s, c, ccol, 1, [6, 5]);
        if (i > 0) {
          plane.dot(c * tipT, s * tipT, ccol, 7, true);
          plane.text(NAMES[i], c * tipT, s * tipT, ccol, 10, -4, "bold 14px Spectral, serif");
        } else plane.text("дом", c * 6.5, s * 6.5, ccol, 6, 0);
      }
      if (st.rod && st.n >= 1) {
        const r = rel(1), c = C(sg, r), s = S(sg, r);
        const [t2, x2] = toFrame(sg, -r, 0, 2);
        plane.infLine(t2, x2, c, s, T.accent, 1.6, [8, 3]);
        const xr = 2 / c;
        plane.line(0, 0, 0, xr, T.warn, 4);
        plane.text("длина сейчас " + fmt(Math.abs(xr), 3), 0, xr / 2, T.warn, -40, 22);
      }
      if (st.ev) for (const e of EV) {
        const [t, x] = toFrame(sg, frameA, e.t, e.x);
        plane.dot(t, x, T.ink, 4);
        plane.text(e.id, t, x, T.ink, 6, -6, "bold 13px Spectral, serif");
      }
    }
    function passport() {
      const sg = st.sg, rows = [];
      for (let i = 1; i <= st.n; i++) {
        const a = ang(i) - ang(st.f), kind = motionKind(sg, a), v = vFromAngle(sg, a);
        rows.push([
          "скорость " + NAMES[i] + " от " + (st.f ? NAMES[st.f] : "дома"),
          h("span", null, i === st.f ? "покоится" : fmt(v, 3), " ", dial(sg > 0 ? a : Math.atan(Math.tanh(a)), kind)),
          sg > 0 ? "ortho" : "ours"
        ]);
      }
      if (st.f !== 0) {
        const a = -ang(st.f);
        rows.push(["скорость дома", fmt(vFromAngle(sg, a), 3)]);
      }
      const kids = [h("h2", null, "Паспорт"), facts(rows)];
      if (st.n >= 2) {
        const v1 = vFromAngle(sg, ang(1)), v2r = vFromAngle(sg, ang(2) - ang(1)), v2 = vFromAngle(sg, ang(2));
        kids.push(
          h("h3", null, "Сложение скоростей"),
          h("div", { class: "formula" }, `v(Б от дома) = (v₁ + v₂)/(1 ${sg > 0 ? "−" : "+"} v₁v₂)
= (${fmt(v1, 3)} + ${fmt(v2r, 3)})/(1 ${sg > 0 ? "−" : "+"} ${fmt(Math.abs(v1 * v2r), 3)}) = ${fmt(v2, 3)}`),
          h("p", { class: "explain" }, sg > 0 ? "Углы просто складываются. Если произведение скоростей равно 1 (два раза по 45°), сумма бесконечна; больше 1 — тело уже обращено." : "Складываются быстроты; сумма никогда не достигает 1 — предела скорости.")
        );
      }
      if (st.ev) {
        const tt = EV.map((e) => toFrame(sg, frameA, e.t, e.x)[0]);
        kids.push(h("h3", null, "События P и Q"), facts([
          ["время P", fmt(tt[0], 3)],
          ["время Q", fmt(tt[1], 3)],
          ["одновременны?", Math.abs(tt[0] - tt[1]) < 1e-6 ? "да" : "нет: " + (tt[0] < tt[1] ? "P раньше" : "Q раньше")]
        ]));
      }
      if (st.rod && st.n >= 1) {
        const a = ang(1) - frameA;
        kids.push(
          h("h3", null, "Стержень"),
          facts([["собственная длина", "2"], ["в этом отсчёте", fmt(2 / Math.abs(C(sg, a)), 3)]]),
          h("p", { class: "explain" }, sg > 0 ? "Сечение наклонённой полосы горизонталью длиннее её ширины: L′ = L/cos θ = L·√(1 + v²). В движении предметы удлиняются." : "У нас сечение полосы короче: L′ = L·√(1 − v²) — лоренцево сокращение.")
        );
      }
      kids.push(h("div", { class: "explain" }, h("p", null, sg > 0 ? "Ортогональный мир: отсчёт — поворот. Угол тела можно довести до 90° (бесконечная скорость) и дальше — тогда его линия идёт вниз, в наше прошлое, а засечки его часов отсчитываются против нашего времени." : "Наш мир: отсчёт — буст. Линии тел зажаты между диагоналями света.")));
      L.right.replaceChildren(...kids);
    }
    return {
      id: "lines",
      title: "Линии",
      hint: "Мировые линии и отсчёты",
      el: L.el,
      activate() {
        frameA = targetFrame();
        syncUi();
        draw();
        passport();
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF2, s);
        st.sg = st.sg < 0 ? -1 : 1;
        st.n = Math.max(1, Math.min(3, Math.round(st.n)));
        st.f = Math.max(0, Math.min(st.n, Math.round(st.f)));
      },
      exportCanvas: () => plane.c,
      exportSvg: () => planeSvg(plane, draw)
    };
  }

  // src/core/kinematics.js
  function tracePath(sigma, legs, opts = {}) {
    const step2 = opts.step || 0.02;
    let t = 0, x = 0, a = opts.angle0 || 0, tau = 0;
    const pts = [{ t, x, a, tau }];
    const ticks = [];
    let nextTick = opts.tick || 1;
    const tickEvery = opts.tick || 1;
    let valid = true;
    const addTicksUntil = (tauEnd, at) => {
      while (nextTick <= tauEnd + 1e-12) {
        ticks.push(at(nextTick));
        nextTick += tickEvery;
      }
    };
    for (const leg of legs) {
      if (leg.kind === "set") {
        a = leg.angle;
        pts.push({ t, x, a, tau });
        continue;
      }
      if (leg.kind === "coast") {
        const c = C(sigma, a), s = S(sigma, a);
        const t0 = t, x0 = x, tau0 = tau;
        addTicksUntil(tau0 + leg.tau, (q) => {
          const d = q - tau0;
          return { t: t0 + c * d, x: x0 + s * d, tau: q };
        });
        t += c * leg.tau;
        x += s * leg.tau;
        tau += leg.tau;
        pts.push({ t, x, a, tau });
        if (sigma < 0 && !isFinite(c)) valid = false;
        continue;
      }
      if (leg.kind === "turn") {
        const n = Math.max(2, Math.ceil(leg.tau / step2));
        const a0 = a, t0 = t, x0 = x, tau0 = tau;
        const at = (q) => {
          const d = q - tau0;
          if (Math.abs(leg.acc) < 1e-12) return { t: t0 + C(sigma, a0) * d, x: x0 + S(sigma, a0) * d, a: a0, tau: q };
          const a1 = a0 + leg.acc * d;
          return { t: t0 + (S(sigma, a1) - S(sigma, a0)) / leg.acc, x: x0 - sigma * (C(sigma, a1) - C(sigma, a0)) / leg.acc, a: a1, tau: q };
        };
        for (let i = 1; i <= n; i++) pts.push(at(tau0 + leg.tau * i / n));
        addTicksUntil(tau0 + leg.tau, at);
        const e = at(tau0 + leg.tau);
        t = e.t;
        x = e.x;
        a = e.a;
        tau = e.tau;
        continue;
      }
    }
    return { pts, ticks, end: { t, x, a, tau }, valid };
  }
  function presetJourneys(sigma) {
    const tri = (v) => sigma > 0 ? Math.atan(v) : Math.atanh(Math.min(0.999, v));
    return {
      // 5 св. лет туда за 4 года по домашним часам (v = 1,25): на борту √(4² + 5²) ≈ 6,4 года.
      five: { title: "Пять световых лет за четыре года", legs: [{ kind: "set", angle: tri(1.25) }, { kind: "coast", tau: sigma > 0 ? Math.hypot(4, 5) : 4 / Math.cosh(tri(1.25)) }] },
      // Близнецы: туда и обратно с v = 0,6 по 5 лет домашнего времени.
      twins: {
        title: "Близнецы: туда и обратно",
        legs: [
          { kind: "set", angle: tri(0.6) },
          { kind: "coast", tau: 5 / C(sigma, tri(0.6)) },
          { kind: "set", angle: -tri(0.6) },
          { kind: "coast", tau: 5 / C(sigma, tri(0.6)) }
        ]
      },
      // Плавный разгон до бесконечной скорости, полёт поперёк времени, плавный возврат.
      eternity: {
        title: "Ракета вечности",
        legs: sigma > 0 ? [
          { kind: "coast", tau: 1 },
          { kind: "turn", acc: 1, tau: HALF_PI },
          { kind: "coast", tau: 6 },
          { kind: "turn", acc: -2, tau: HALF_PI },
          { kind: "coast", tau: 6 },
          { kind: "turn", acc: 1, tau: HALF_PI },
          { kind: "coast", tau: 1 }
        ] : [
          { kind: "coast", tau: 1 },
          { kind: "turn", acc: 1, tau: 2 },
          { kind: "coast", tau: 2 },
          { kind: "turn", acc: -2, tau: 2 },
          { kind: "coast", tau: 2 },
          { kind: "turn", acc: 1, tau: 2 },
          { kind: "coast", tau: 1 }
        ]
      },
      // Разворот за 90°: мировая линия уходит в прошлое по домашнему времени.
      beyond: {
        title: "Поворот за девяносто градусов",
        legs: sigma > 0 ? [{ kind: "coast", tau: 1.5 }, { kind: "turn", acc: 0.8, tau: 2.6 }, { kind: "coast", tau: 3 }] : [{ kind: "coast", tau: 1.5 }, { kind: "turn", acc: 0.8, tau: 2.6 }, { kind: "coast", tau: 3 }]
      }
    };
  }

  // src/ui/modes/path.js
  var DEF3 = { sg: 1, pr: "five", legs: "", u: 1, fr: "home" };
  function encodeLegs(legs, sg) {
    return legs.map((l) => l.kind === "coast" ? "c" + r4(l.tau) : l.kind === "turn" ? "t" + r4(l.acc) + ":" + r4(l.tau) : "s" + r4(sg > 0 ? l.angle * 180 / Math.PI : vFromAngle(-1, l.angle))).join("_");
  }
  var r4 = (x) => Math.round(x * 1e4) / 1e4;
  function decodeLegs(s, sg) {
    const out = [];
    for (const p of String(s || "").split("_")) {
      if (!p) continue;
      const k = p[0], a = p.slice(1).split(":").map(Number);
      if (k === "c" && isFinite(a[0])) out.push({ kind: "coast", tau: Math.max(0, a[0]) });
      else if (k === "t" && isFinite(a[0]) && isFinite(a[1])) out.push({ kind: "turn", acc: a[0], tau: Math.max(0, a[1]) });
      else if (k === "s" && isFinite(a[0])) out.push({ kind: "set", angle: sg > 0 ? a[0] * Math.PI / 180 : angleFromV(-1, Math.max(-0.999, Math.min(0.999, a[0]))) });
    }
    return out;
  }
  function createPath(ctx2) {
    const L = instrument("path");
    let st = { ...DEF3 };
    let legs = presetJourneys(1).five.legs;
    let res = null;
    const plane = new Plane(canvasIn(L.stage), { scale: 32, oy: 0.9 });
    plane.ox = 0.35;
    const redraw = rafThrottle(draw);
    const world = seg([[1, "ортогональный"], [-1, "наш"]], st.sg, (v) => {
      st.sg = v;
      loadPreset(st.pr || "twins");
    });
    const presetBox = h("div", { class: "presets" });
    const legBox = h("div");
    const frSeg = seg([["home", "дом"], ["ship", "корабль в этой точке"]], st.fr, (v) => goFrame(v));
    const uSl = slider({ label: "Где корабль", min: 0, max: 1, step: 1e-3, value: st.u, show: (v) => fmt(v * 100, 0) + " % пути", onInput: (v) => {
      st.u = v;
      redraw();
      passport();
      ctx2.onState();
    } });
    L.left.append(
      h("h2", null, "Путешествия"),
      h("p", { class: "lede" }, "Собственное время — длина мировой линии. В ортогональном мире длина ломаной всегда больше её тени на оси времени: путешественник стареет быстрее домоседа."),
      world,
      h("h3", null, "Маршруты"),
      presetBox,
      h("h3", null, "Участки"),
      legBox,
      uSl,
      h("h3", null, "Смотреть из отсчёта"),
      frSeg,
      h("p", { class: "lede" }, "Мгновенный отсчёт корабля: вся картина поворачивается (у нас — бустится) вокруг выбранной точки пути. Линия одновременности корабля становится горизонталью.")
    );
    L.note.textContent = "Засечки — годы: на корабле золотые, дома серые. Пунктир — линия одновременности корабля в выбранной точке пути.";
    function loadPreset(id) {
      const P = presetJourneys(st.sg);
      st.pr = P[id] ? id : "twins";
      legs = P[st.pr].legs.map((l) => ({ ...l }));
      changed();
    }
    function changed() {
      res = tracePath(st.sg, legs, { tick: 1 });
      st.legs = encodeLegs(legs, st.sg);
      syncUi();
      redraw();
      passport();
      ctx2.onState();
    }
    function syncUi() {
      world.set(st.sg);
      const P = presetJourneys(st.sg);
      presetBox.replaceChildren(...Object.entries(P).map(([id, p]) => h("button", { class: st.pr === id ? "on" : "", onclick: () => loadPreset(id) }, p.title)));
      const rows = legs.map((l, i) => {
        const num = (val, on, w = "64px") => {
          const inp = h("input", { type: "number", step: "0.1", value: r4(val), style: { width: w } });
          inp.addEventListener("change", () => {
            const v = parseFloat(inp.value);
            if (isFinite(v)) {
              on(v);
              st.pr = "";
              changed();
            }
          });
          return inp;
        };
        const kindSel = h("select", null, ...[["coast", "идти"], ["turn", "поворот"], ["set", "удар"]].map(([k, t]) => h("option", { value: k, selected: l.kind === k }, t)));
        kindSel.addEventListener("change", () => {
          const k = kindSel.value;
          legs[i] = k === "coast" ? { kind: k, tau: 1 } : k === "turn" ? { kind: k, acc: 0.5, tau: 1 } : { kind: k, angle: 0 };
          st.pr = "";
          changed();
        });
        let params;
        if (l.kind === "coast") params = [h("span", null, "τ "), num(l.tau, (v) => l.tau = Math.max(0, v))];
        else if (l.kind === "turn") params = [h("span", null, "g "), num(l.acc, (v) => l.acc = v, "52px"), h("span", null, " τ "), num(l.tau, (v) => l.tau = Math.max(0, v), "52px")];
        else params = st.sg > 0 ? [h("span", null, "угол° "), num(l.angle * 180 / Math.PI, (v) => l.angle = v * Math.PI / 180)] : [h("span", null, "v "), num(vFromAngle(-1, l.angle), (v) => l.angle = angleFromV(-1, Math.max(-0.999, Math.min(0.999, v))))];
        return h("tr", null, h("td", null, kindSel), h("td", null, ...params), h("td", null, h("button", { class: "x", title: "убрать", onclick: () => {
          legs.splice(i, 1);
          st.pr = "";
          changed();
        } }, "×")));
      });
      legBox.replaceChildren(
        h("table", { class: "legs" }, ...rows),
        h("div", { class: "row" }, h("button", { class: "btn small", onclick: () => {
          legs.push({ kind: "coast", tau: 1 });
          st.pr = "";
          changed();
        } }, "+ участок")),
        h("div", { class: "hint lede" }, "«Идти» — τ лет по часам корабля без ускорения; «поворот» — ускорение g (радиан угла в год собственного времени) в течение τ; «удар» — мгновенно задать " + (st.sg > 0 ? "угол мировой линии к оси времени дома." : "скорость."))
      );
    }
    function at(u) {
      const tau = u * res.end.tau, pts = res.pts;
      for (let i = 1; i < pts.length; i++) if (pts[i].tau >= tau - 1e-12 && pts[i].tau > pts[i - 1].tau) {
        const a = pts[i - 1], b = pts[i], k = (tau - a.tau) / (b.tau - a.tau);
        return { t: a.t + (b.t - a.t) * k, x: a.x + (b.x - a.x) * k, a: a.a + (b.a - a.a) * k, tau };
      }
      return pts[pts.length - 1];
    }
    let fk = 0, animRaf = 0;
    function frameXf() {
      const P = at(st.u), A = P.a * fk, T0 = P.t * fk, X0 = P.x * fk, sg = st.sg;
      const pt = (t, x) => {
        const [a, b] = toFrame(sg, A, t - T0, x - X0);
        return { t: a, x: b };
      };
      const dir = (dt, dx) => toFrame(sg, A, dt, dx);
      return { pt, dir };
    }
    function goFrame(f2) {
      st.fr = f2;
      frSeg.set(f2);
      ctx2.onState();
      const from = fk, to = f2 === "ship" ? 1 : 0, t0 = performance.now();
      cancelAnimationFrame(animRaf);
      const tick = (now) => {
        const u = Math.min(1, (now - t0) / 700), e = u * u * (3 - 2 * u);
        fk = from + (to - from) * e;
        draw();
        if (u < 1) animRaf = requestAnimationFrame(tick);
        else passport();
      };
      animRaf = requestAnimationFrame(tick);
    }
    function fitView(pts) {
      const b = { t0: 0, t1: 1, x0: -1, x1: 1 };
      for (const p of pts) {
        b.t0 = Math.min(b.t0, p.t);
        b.t1 = Math.max(b.t1, p.t);
        b.x0 = Math.min(b.x0, p.x);
        b.x1 = Math.max(b.x1, p.x);
      }
      plane.fit();
      const sc = Math.min((plane.W - 80) / (b.x1 - b.x0 + 2), (plane.H - 60) / (b.t1 - b.t0 + 2));
      plane.scale = Math.max(6, Math.min(80, sc));
      plane.ox = (40 + (1 - b.x0) * plane.scale) / plane.W;
      plane.oy = (plane.H - 30 - (1 - b.t0) * plane.scale) / plane.H;
    }
    function draw() {
      if (!res) res = tracePath(st.sg, legs, { tick: 1 });
      const T = themeColors(), sg = st.sg, col = sg > 0 ? T.ortho : T.ours;
      const F = frameXf();
      const pts = res.pts.map((q) => F.pt(q.t, q.x));
      const homeTop = Math.max(res.end.t, ...res.pts.map((q) => q.t)) + 1, homeBot = Math.min(0, ...res.pts.map((q) => q.t)) - 1;
      const homeLine = [F.pt(homeBot, 0), F.pt(homeTop, 0)];
      fitView(pts.concat(homeLine));
      plane.clear(T.bg);
      plane.grid(T.grid, 1);
      plane.axes(T.axis, T.dim, fk > 0.5 ? "t′ (корабль)" : "t (дом)", fk > 0.5 ? "x′" : "x");
      const hd = F.dir(1, 0);
      plane.infLine(homeLine[0].t, homeLine[0].x, hd[0], hd[1], T.dim, 1.4);
      for (let k = Math.ceil(homeBot); k <= homeTop; k++) {
        const q = F.pt(k, 0);
        plane.tick(q.t, q.x, hd[0], hd[1], T.dim, 4);
        if (k && k % 5 === 0) plane.text(String(k), q.t, q.x, T.dim, -22, 4);
      }
      if (sg < 0) {
        const o = F.pt(0, 0), d1 = F.dir(1, 1), d2 = F.dir(1, -1);
        plane.infLine(o.t, o.x, d1[0], d1[1], T.dim, 0.7, [2, 5]);
        plane.infLine(o.t, o.x, d2[0], d2[1], T.dim, 0.7, [2, 5]);
      }
      plane.poly(pts, col, 2.4);
      for (const tk of res.ticks) {
        const p2 = at(tk.tau / res.end.tau), q = F.pt(tk.t, tk.x), d = F.dir(C(sg, p2.a), S(sg, p2.a));
        plane.tick(q.t, q.x, d[0], d[1], col, 6);
      }
      const p = at(st.u);
      const c = C(sg, p.a), s = S(sg, p.a);
      const pq = F.pt(p.t, p.x), sd = F.dir(-sg * s, c);
      plane.infLine(pq.t, pq.x, sd[0], sd[1], col, 1, [6, 5]);
      const lam = Math.abs(c) > 1e-9 ? -p.x / c : NaN;
      const tHome = p.t + lam * (-sg * s);
      if (isFinite(tHome)) {
        const q = F.pt(tHome, 0);
        plane.dot(q.t, q.x, T.dim, 4, true);
      }
      plane.dot(pq.t, pq.x, T.accent, 6);
      const e = F.pt(res.end.t, res.end.x);
      plane.dot(e.t, e.x, col, 4);
    }
    function passport() {
      if (!res) return;
      const sg = st.sg, p = at(st.u), kind = motionKind(sg, p.a), v = vFromAngle(sg, p.a);
      const back = Math.abs(res.end.x) < 1e-6;
      const c = C(sg, p.a), s = S(sg, p.a);
      const tHome = Math.abs(c) > 1e-9 ? p.t + -p.x / c * (-sg * s) : NaN;
      const kids = [
        h("h2", null, "Паспорт"),
        facts([
          ["на борту прошло", fmt(p.tau, 2) + " г.", sg > 0 ? "ortho" : "ours"],
          ["время дома (координатное)", fmt(p.t, 2) + " г."],
          ["дома «сейчас» по кораблю", fmt(tHome, 2) + " г."],
          ["расстояние от дома", fmt(p.x, 2) + " св. г."],
          ["скорость", h("span", null, fmt(Math.abs(v), 3), " ", dial(sg > 0 ? p.a : Math.atan(Math.tanh(p.a)), kind))]
        ]),
        kind !== "normal" ? h("p", null, h("span", { class: "tag " + (kind === "infinite" ? "inf" : "rev") }, kind === "infinite" ? "бесконечная скорость: дома время стоит" : "обращённое движение: корабль идёт в прошлое дома")) : null,
        h("h3", null, "Итог маршрута"),
        facts([
          ["на борту", fmt(res.end.tau, 2) + " г.", sg > 0 ? "ortho" : "ours"],
          ["дома", fmt(res.end.t, 2) + " г."],
          ["конец пути", back ? "дома" : fmt(res.end.x, 2) + " св. г. от дома"]
        ]),
        back && res.end.t > 0 ? h("p", { class: "explain" }, sg > 0 ? `Путешественник вернулся старше домоседа на ${fmt(res.end.tau - res.end.t, 2)} г. В евклидовой геометрии прямая — кратчайший путь, так что домосед, стоявший на месте, прожил меньше всех.` : `Путешественник вернулся моложе домоседа на ${fmt(res.end.t - res.end.tau, 2)} г.: у нас прямая мировая линия — самая долгая.`) : null,
        res.end.t < -1e-9 ? h("p", { class: "explain" }, "Конец маршрута — в прошлом дома. Что значит «вернуться» туда, откуда ты ещё не уходил? В ортогональном мире ответ даёт стрела времени: у обращённого тела энтропия растёт навстречу нашей.") : null,
        st.pr === "five" && sg < 0 ? h("p", { class: "model" }, "У нас пять световых лет за четыре года пройти нельзя: скорость 1,25 выше предела. Маршрут сжат до почти световой скорости.") : null,
        st.pr === "eternity" ? h("p", { class: "explain" }, sg > 0 ? "На участке поперёк времени корабль летит с бесконечной скоростью относительно дома: на борту идут годы, а дома не проходит ничего. Так у Игана беглецы выигрывают поколения, чтобы успеть до катастрофы." : "У нас та же схема даёт обратное: чем быстрее летишь, тем меньше стареешь.") : null
      ];
      L.right.replaceChildren(...kids);
    }
    return {
      id: "path",
      title: "Путь",
      hint: "Близнецы и ракета вечности",
      el: L.el,
      activate() {
        if (!res) changed();
        else {
          syncUi();
          draw();
          passport();
        }
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ sg: st.sg, pr: st.pr, legs: st.pr ? "" : st.legs, u: st.u, fr: st.fr }),
      setState(s) {
        st = merge(DEF3, s);
        st.sg = st.sg < 0 ? -1 : 1;
        const P = presetJourneys(st.sg);
        if (st.legs) {
          legs = decodeLegs(st.legs, st.sg);
          st.pr = "";
        } else legs = (P[st.pr] || P.twins).legs.map((l) => ({ ...l }));
        uSl.set(st.u);
        res = null;
        if (st.fr !== "ship") st.fr = "home";
        frSeg.set(st.fr);
        fk = st.fr === "ship" ? 1 : 0;
        res = tracePath(st.sg, legs, { tick: 1 });
      },
      exportCanvas: () => plane.c,
      exportSvg: () => planeSvg(plane, draw)
    };
  }

  // src/core/light.js
  var DEG = Math.PI / 180;
  var BLUE_PHI = Math.PI / 4;
  var DEFAULT_HALF_WIDTH = 10 * DEG;
  function band(halfWidth = DEFAULT_HALF_WIDTH) {
    const w = Math.max(0.5 * DEG, Math.min(44 * DEG, halfWidth));
    return { red: BLUE_PHI - w, violet: BLUE_PHI + w, w };
  }
  function ray(phi) {
    const k = Math.sin(phi), nu = Math.cos(phi);
    return {
      phi,
      kappa: k,
      nu,
      v: nu < 1e-12 ? Infinity : k / nu,
      lambda: k < 1e-12 ? Infinity : 1 / k,
      // длина волны в единицах 1/ν_max
      period: nu < 1e-12 ? Infinity : 1 / nu,
      E: nu,
      // энергия ∝ временно́й частоте (в долях массы фотона)
      p: k
      // импульс ∝ пространственной
    };
  }
  function bandPos(phi, b) {
    return (phi - b.red) / (b.violet - b.red);
  }
  function isVisible(phi, b) {
    const u = bandPos(phi, b);
    return u >= 0 && u <= 1;
  }
  function nmOfPhi(phi, b) {
    return 700 - 300 * bandPos(phi, b);
  }
  function dopplerRay(psi, a) {
    let q = psi - a;
    while (q > Math.PI) q -= 2 * Math.PI;
    while (q <= -Math.PI) q += 2 * Math.PI;
    const c = Math.cos(q);
    const kind = Math.abs(c) < 1e-9 ? "infinite" : c < 0 ? "reversed" : "normal";
    const phiEff = Math.min(Math.abs(q), Math.PI - Math.abs(q));
    return { psi: q, dir: Math.sign(Math.sin(q)) || 0, kind, phi: phiEff, v: kind === "infinite" ? Infinity : Math.abs(Math.tan(q)) };
  }
  function emissionWeight(phi) {
    if (phi <= 0 || phi >= HALF_PI) return 0;
    const s = Math.sin(2 * phi);
    return s * s;
  }

  // src/core/color.js
  var g = (x, mu, s1, s2) => {
    const t = (x - mu) / (x < mu ? s1 : s2);
    return Math.exp(-0.5 * t * t);
  };
  function xyzOfNm(nm) {
    const X = 1.056 * g(nm, 599.8, 37.9, 31) + 0.362 * g(nm, 442, 16, 26.7) - 0.065 * g(nm, 501.1, 20.4, 26.2);
    const Y = 0.821 * g(nm, 568.8, 46.9, 40.5) + 0.286 * g(nm, 530.9, 16.3, 31.1);
    const Z = 1.217 * g(nm, 437, 11.8, 36) + 0.681 * g(nm, 459, 26, 13.8);
    return [X, Y, Z];
  }
  function linRgbOfXyz([X, Y, Z]) {
    return [
      3.2406 * X - 1.5372 * Y - 0.4986 * Z,
      -0.9689 * X + 1.8758 * Y + 0.0415 * Z,
      0.0557 * X - 0.204 * Y + 1.057 * Z
    ];
  }
  var gamma = (u) => u <= 31308e-7 ? 12.92 * u : 1.055 * Math.pow(u, 1 / 2.4) - 0.055;
  function displayRgbOfNm(nm) {
    let [r, gg, b] = linRgbOfXyz(xyzOfNm(nm));
    const m = Math.min(r, gg, b);
    if (m < 0) {
      r -= m;
      gg -= m;
      b -= m;
    }
    const M2 = Math.max(r, gg, b) || 1;
    return [r / M2, gg / M2, b / M2];
  }
  function linearLightOfNm(nm) {
    let [r, gg, b] = linRgbOfXyz(xyzOfNm(nm));
    const m = Math.min(r, gg, b);
    if (m < 0) {
      r -= m;
      gg -= m;
      b -= m;
    }
    return [r, gg, b];
  }
  function toByte(u) {
    return Math.max(0, Math.min(255, Math.round(255 * gamma(Math.max(0, Math.min(1, u))))));
  }
  function cssOfNm(nm, alpha = 1) {
    const [r, gg, b] = displayRgbOfNm(nm);
    return alpha === 1 ? `rgb(${toByte(r)},${toByte(gg)},${toByte(b)})` : `rgba(${toByte(r)},${toByte(gg)},${toByte(b)},${alpha})`;
  }

  // src/ui/modes/light.js
  var DEF4 = { sub: "ray", ph: 45, w: 10, a: 0, sp: 1 };
  function createLight(ctx2) {
    const L = instrument("light");
    let st = { ...DEF4 };
    const split = h("div", { class: "split" });
    const cc = h("canvas"), wc = h("canvas");
    split.append(h("div", null, cc), h("div", null, wc));
    L.stage.append(split);
    const redraw = rafThrottle(draw);
    let dragging = false;
    const over = /* @__PURE__ */ new Map();
    const subSeg = seg([["ray", "луч"], ["packet", "пакет"], ["doppler", "доплер"]], st.sub, (v) => {
      st.sub = v;
      changed();
    });
    const phSl = slider({ label: "Угол луча φ на окружности", min: 0.5, max: 89.5, step: 0.1, value: st.ph, show: (v) => fmt(v, 1) + "°", onInput: (v) => {
      st.ph = v;
      changed();
    } });
    const wSl = slider({
      label: "Ширина видимой полосы ±",
      min: 2,
      max: 30,
      step: 0.5,
      value: st.w,
      show: (v) => fmt(v, 1) + "°",
      onInput: (v) => {
        st.w = v;
        changed();
      },
      hint: "Видимый свет — дуга вокруг синего (45°, скорость 1). По умолчанию ±10°: красный v ≈ 0,70, фиолетовый v ≈ 1,43."
    });
    const aSl = slider({ label: "Наблюдатель: угол мировой линии", min: -120, max: 120, step: 0.5, value: st.a, show: (v) => fmt(v, 1) + "°", onInput: (v) => {
      st.a = v;
      changed();
    } });
    const spSl = slider({ label: "Пакет: ширина спектра", min: 0.2, max: 3, step: 0.05, value: st.sp, show: (v) => "×" + fmt(v, 2), onInput: (v) => {
      st.sp = v;
      changed();
    } });
    L.left.append(
      h("h2", null, "Свет без единой скорости"),
      h("p", { class: "lede" }, "Плоская волна этого мира задаётся точкой на окружности κ² + ν² = 1: κ — пространственная частота, ν — временна́я. Скорость пакета — тангенс угла точки: v = κ/ν. Свет идёт вдоль своего волнового вектора, как тело вдоль мировой линии."),
      subSeg,
      phSl,
      wSl,
      aSl,
      spSl
    );
    function changed() {
      aSl.hidden = st.sub !== "doppler";
      spSl.hidden = st.sub !== "packet";
      subSeg.set(st.sub);
      redraw();
      passport();
      if (!dragging) ctx2.onState();
    }
    function fitCanvas2(c) {
      const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
      if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
        c.width = Math.round(W * dpr);
        c.height = Math.round(H * dpr);
      }
      const g2 = over.get(c) || c.getContext("2d");
      g2.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { g: g2, W, H, dpr };
    }
    const geo = () => {
      const r = cc.getBoundingClientRect();
      const full = st.sub === "doppler";
      const R = full ? Math.min(r.width * 0.36, r.height * 0.36) : Math.min(r.width * 0.66, r.height * 0.62);
      return full ? { cx: r.width * 0.5, cy: r.height * 0.5, R } : { cx: r.width * 0.16, cy: r.height * 0.5 + R * 0.5, R };
    };
    function drawCircle() {
      const { g: g2, W, H } = fitCanvas2(cc), T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      const { cx, cy, R } = geo(), b = band(st.w * DEG);
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.moveTo(cx - R * 1.15, cy);
      g2.lineTo(cx + R * 1.2, cy);
      g2.moveTo(cx, cy + R * 1.15);
      g2.lineTo(cx, cy - R * 1.2);
      g2.stroke();
      g2.fillStyle = T.dim;
      g2.font = "italic 14px Spectral, serif";
      g2.fillText("κ — простр. частота", cx + R * 0.45, cy + 18);
      g2.fillText("ν — врем. частота", cx + 8, cy - R * 1.12 - 14);
      g2.lineWidth = 2;
      g2.strokeStyle = T.dim;
      g2.setLineDash([3, 4]);
      g2.beginPath();
      g2.arc(cx, cy, R, 0, 2 * Math.PI);
      g2.stroke();
      g2.setLineDash([]);
      for (let i = 0; i < 300; i++) {
        const p0 = i / 300 * Math.PI / 2, p1 = (i + 1) / 300 * Math.PI / 2;
        const mid = (p0 + p1) / 2;
        g2.strokeStyle = isVisible(mid, b) ? cssOfNm(nmOfPhi(mid, b)) : T.ortho;
        g2.lineWidth = isVisible(mid, b) ? 7 : 2.5;
        g2.beginPath();
        g2.arc(cx, cy, R, -Math.PI / 2 + p0, -Math.PI / 2 + p1);
        g2.stroke();
      }
      g2.fillStyle = T.dim;
      g2.font = "12.5px Spectral, serif";
      g2.fillText("инфракрасный предел: v = 0", cx + 6, cy - R - 8);
      g2.textAlign = "right";
      g2.fillText("фиолетовый предел: v = ∞", cx + R - 6, cy - 8);
      g2.textAlign = "left";
      const point = (phi2, col2, big) => {
        const x = cx + R * Math.sin(phi2), y = cy - R * Math.cos(phi2);
        g2.strokeStyle = col2;
        g2.lineWidth = big ? 2 : 1.4;
        g2.beginPath();
        g2.moveTo(cx, cy);
        g2.lineTo(x, y);
        g2.stroke();
        g2.beginPath();
        g2.arc(x, y, big ? 7 : 5, 0, 2 * Math.PI);
        g2.fillStyle = col2;
        g2.fill();
        return [x, y];
      };
      const phi = st.ph * DEG;
      const col = isVisible(phi, b) ? cssOfNm(nmOfPhi(phi, b)) : T.ink;
      g2.strokeStyle = T.grid;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.moveTo(cx, cy - R);
      g2.lineTo(cx + R * 2, cy - R);
      g2.stroke();
      const tv = Math.tan(phi);
      if (tv < 2) {
        g2.setLineDash([2, 3]);
        g2.strokeStyle = col;
        g2.beginPath();
        g2.moveTo(cx + R * Math.sin(phi), cy - R * Math.cos(phi));
        g2.lineTo(cx + R * tv, cy - R);
        g2.stroke();
        g2.setLineDash([]);
        g2.fillStyle = col;
        g2.fillText("v = " + fmt(tv, 2), cx + R * tv + 4, cy - R - 4);
      }
      point(phi, col, true);
      if (st.sub === "doppler") {
        const d = dopplerRay(phi, st.a * DEG);
        const q = d.psi;
        const x = cx + R * Math.sin(q), y = cy - R * Math.cos(q);
        const c2 = d.kind === "normal" && isVisible(d.phi, b) ? cssOfNm(nmOfPhi(d.phi, b)) : d.kind === "reversed" ? T.warn : T.ink;
        g2.strokeStyle = c2;
        g2.lineWidth = 2;
        g2.setLineDash([5, 4]);
        g2.beginPath();
        g2.moveTo(cx, cy);
        g2.lineTo(x, y);
        g2.stroke();
        g2.setLineDash([]);
        g2.beginPath();
        g2.arc(x, y, 7, 0, 2 * Math.PI);
        g2.strokeStyle = c2;
        g2.lineWidth = 2.5;
        g2.stroke();
        g2.fillStyle = c2;
        g2.fillText("у наблюдателя", x + 10, y + 4);
        g2.strokeStyle = T.accent;
        g2.lineWidth = 1.2;
        g2.beginPath();
        g2.arc(cx, cy, R * 0.28, -Math.PI / 2 + phi, -Math.PI / 2 + q, q < phi);
        g2.stroke();
      }
    }
    let img = null;
    function drawWave() {
      const { g: g2, W, H, dpr } = fitCanvas2(wc), T = themeColors();
      const b = band(st.w * DEG);
      const s = Math.min(W, H) / 9;
      const ox = st.sub === "doppler" ? W * 0.5 : W * 0.12, oy = st.sub === "doppler" ? H * 0.55 : H * 0.88;
      const lw = Math.max(1, Math.round(W / 2)), lh = Math.max(1, Math.round(H / 2));
      if (!img || img.width !== lw || img.height !== lh) img = new ImageData(lw, lh);
      const data = img.data;
      const bg = T.draft ? [251, 249, 242] : [7, 9, 20];
      const phi0 = st.ph * DEG;
      let comps;
      if (st.sub === "packet") {
        comps = [];
        const n = 61, half = 10 * DEG * st.sp;
        for (let j = 0; j < n; j++) {
          const ph2 = phi0 + (j / (n - 1) - 0.5) * 2 * half;
          if (ph2 <= 1e-3 || ph2 >= Math.PI / 2 - 1e-3) continue;
          const r = ray(ph2), gw = Math.exp(-0.5 * ((ph2 - phi0) / (half / 2.2)) ** 2);
          const rgb = isVisible(ph2, b) ? displayRgbOfNm(nmOfPhi(ph2, b)) : [0.55, 0.55, 0.55];
          comps.push({ k: 2 * Math.PI * r.kappa * 2.5, n: 2 * Math.PI * r.nu * 2.5, g: gw, rgb });
        }
      } else {
        let ph2 = phi0;
        if (st.sub === "doppler") {
          const d = dopplerRay(phi0, st.a * DEG);
          ph2 = d.psi;
        }
        const rgb0 = (() => {
          const p = Math.min(Math.abs(ph2), Math.PI - Math.abs(ph2));
          return isVisible(p, b) ? displayRgbOfNm(nmOfPhi(p, b)) : [0.6, 0.6, 0.6];
        })();
        comps = [{ k: 2 * Math.PI * Math.sin(ph2) * 1.2, n: 2 * Math.PI * Math.cos(ph2) * 1.2, g: 1, rgb: rgb0 }];
      }
      const sum = comps.reduce((a, c) => a + c.g, 0) || 1;
      for (let py = 0; py < lh; py++) {
        const t = (oy - (py + 0.5) * 2) / s;
        for (let px = 0; px < lw; px++) {
          const x = ((px + 0.5) * 2 - ox) / s;
          let r = 0, gg = 0, bb = 0;
          if (st.sub === "packet") {
            let rr = 0, ri = 0, gr = 0, gi = 0, br = 0, bi = 0, wr = 0;
            for (const c of comps) {
              const ph2 = c.k * x + c.n * t, co = Math.cos(ph2), si = Math.sin(ph2);
              rr += c.g * c.rgb[0] * co;
              ri += c.g * c.rgb[0] * si;
              gr += c.g * c.rgb[1] * co;
              gi += c.g * c.rgb[1] * si;
              br += c.g * c.rgb[2] * co;
              bi += c.g * c.rgb[2] * si;
              wr += c.g * co;
            }
            const crest = 0.6 + 0.4 * Math.sign(wr) * Math.min(1, Math.abs(wr) / sum * 3);
            const dimPast = t < 0 ? 0.35 : 1;
            r = Math.hypot(rr, ri) / sum * 1.3 * crest * dimPast;
            gg = Math.hypot(gr, gi) / sum * 1.3 * crest * dimPast;
            bb = Math.hypot(br, bi) / sum * 1.3 * crest * dimPast;
          } else {
            const c = comps[0], v = 0.5 + 0.5 * Math.cos(c.k * x + c.n * t);
            r = c.rgb[0] * v * 0.6;
            gg = c.rgb[1] * v * 0.6;
            bb = c.rgb[2] * v * 0.6;
          }
          const k = (py * lw + px) * 4;
          if (T.draft) {
            data[k] = 255 - toByte(Math.min(1, gg * 0.5 + bb * 0.5));
            data[k + 1] = 255 - toByte(Math.min(1, r * 0.5 + bb * 0.5));
            data[k + 2] = 255 - toByte(Math.min(1, r * 0.5 + gg * 0.5));
          } else {
            data[k] = Math.max(bg[0], toByte(Math.min(1, r)));
            data[k + 1] = Math.max(bg[1], toByte(Math.min(1, gg)));
            data[k + 2] = Math.max(bg[2], toByte(Math.min(1, bb)));
          }
          data[k + 3] = 255;
        }
      }
      g2.save();
      g2.setTransform(1, 0, 0, 1, 0, 0);
      const tmp = document.createElement("canvas");
      tmp.width = lw;
      tmp.height = lh;
      tmp.getContext("2d").putImageData(img, 0, 0);
      g2.imageSmoothingEnabled = true;
      g2.drawImage(tmp, 0, 0, W * dpr, H * dpr);
      g2.restore();
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.moveTo(0, oy);
      g2.lineTo(W, oy);
      g2.moveTo(ox, 0);
      g2.lineTo(ox, H);
      g2.stroke();
      g2.fillStyle = T.dim;
      g2.font = "italic 14px Spectral, serif";
      g2.fillText(st.sub === "doppler" ? "t′ наблюдателя" : "t", ox + 6, 16);
      g2.fillText(st.sub === "doppler" ? "x′" : "x", W - 16, oy - 6);
      let ph = phi0;
      if (st.sub === "doppler") ph = dopplerRay(phi0, st.a * DEG).psi;
      g2.strokeStyle = T.accent;
      g2.lineWidth = 1.6;
      g2.setLineDash([7, 5]);
      g2.beginPath();
      g2.moveTo(ox, oy);
      g2.lineTo(ox + Math.sin(ph) * s * 20, oy - Math.cos(ph) * s * 20);
      g2.stroke();
      g2.setLineDash([]);
      g2.fillStyle = T.accent;
      g2.font = "13px Spectral, serif";
      g2.fillText("мировая линия пакета", ox + Math.sin(ph) * s * 3.2 + 8, oy - Math.cos(ph) * s * 3.2);
    }
    function draw() {
      drawCircle();
      drawWave();
    }
    cc.addEventListener("pointerdown", (e) => {
      dragging = true;
      cc.setPointerCapture(e.pointerId);
      moveTo(e);
    });
    cc.addEventListener("pointermove", (e) => {
      if (dragging) moveTo(e);
    });
    const up = () => {
      if (dragging) {
        dragging = false;
        ctx2.onState();
      }
    };
    cc.addEventListener("pointerup", up);
    cc.addEventListener("pointercancel", up);
    function moveTo(e) {
      const r = cc.getBoundingClientRect(), { cx, cy } = geo();
      const x = e.clientX - r.left - cx, y = cy - (e.clientY - r.top);
      let phi = Math.atan2(x, y) / DEG;
      phi = Math.max(0.5, Math.min(89.5, phi));
      st.ph = phi;
      phSl.set(phi);
      changed();
    }
    function passport() {
      const b = band(st.w * DEG), phi = st.ph * DEG, r = ray(phi);
      const vis = isVisible(phi, b);
      const kids = [
        h("h2", null, "Паспорт луча"),
        facts([
          ["угол φ", deg(phi)],
          ["скорость пакета v = tg φ", fmt(r.v, 3), "ortho"],
          ["длина волны λ = 1/κ", fmt(r.lambda, 3)],
          ["период 1/ν", fmt(r.period, 3)],
          ["энергия (доля массы фотона)", fmt(r.E, 3)],
          ["цвет", vis ? h("span", { style: { color: cssOfNm(nmOfPhi(phi, b)) } }, "■ " + fmt(nmOfPhi(phi, b), 0) + " нм нашей шкалы") : phi < b.red ? "инфракрасный (медленнее красного)" : "ультрафиолет (быстрее фиолетового)"]
        ])
      ];
      if (st.sub === "doppler") {
        const d = dopplerRay(phi, st.a * DEG);
        kids.push(
          h("h3", null, "У наблюдателя"),
          facts([
            ["угол наблюдателя", deg(st.a * DEG)],
            ["угол луча", deg(d.psi)],
            ["скорость луча", h("span", null, fmt(d.v, 3), " ", d.dir < 0 ? "(навстречу)" : "(вдогонку)")],
            ["цвет", d.kind === "normal" && isVisible(d.phi, b) ? h("span", { style: { color: cssOfNm(nmOfPhi(d.phi, b)) } }, "■ " + fmt(nmOfPhi(d.phi, b), 0) + " нм") : d.kind === "normal" ? "вне видимой полосы" : "—"]
          ]),
          d.kind !== "normal" ? h("p", null, h("span", { class: "tag " + (d.kind === "infinite" ? "inf" : "rev") }, d.kind === "infinite" ? "для этого наблюдателя луч бесконечно быстр" : "луч идёт из будущего наблюдателя: испускание и поглощение поменялись ролями")) : null,
          h("p", { class: "explain" }, "Смена отсчёта поворачивает волновой вектор: точка едет по той же окружности. Поэтому доплер меняет у света сразу и цвет, и скорость. Догоняющий наблюдатель видит свет медленнее и краснее, встречный — быстрее и синее.")
        );
      }
      if (st.sub === "packet") kids.push(h("p", { class: "explain" }, "Пакет из 61 плоской волны. Каждая доля спектра идёт со своей скоростью: красная медленнее, фиолетовая быстрее, и пакет расплывается веером. В евклидовом пространстве-времени расплывание пакета — то же, что дифракция пучка: пакет — это луч в плоскости (t, x), и чем уже его спектр, тем дольше он держится узким. Гребни внутри бегут назад, навстречу пакету: фазовая скорость противоположна групповой. Прошлое (t < 0) притемнено."));
      else kids.push(h("p", { class: "explain" }, "Гребни волны в плоскости (t, x) перпендикулярны мировой линии пакета: в евклидовой геометрии волновой вектор и направление распространения — одна прямая. Сами гребни смещаются назад, со скоростью ν/κ = 1/v."));
      const tbl = h("table", { class: "compare" }, h("tr", null, h("th", null, "цвет"), h("th", null, "φ"), h("th", null, "v"), h("th", null, "λ")));
      for (const nm of [700, 620, 580, 530, 470, 420, 400]) {
        const p = b.red + (700 - nm) / 300 * (b.violet - b.red), rr = ray(p);
        tbl.append(h("tr", null, h("td", { style: { color: cssOfNm(nm) } }, "■ " + nm), h("td", null, deg(p)), h("td", null, fmt(rr.v, 3)), h("td", null, fmt(rr.lambda, 3))));
      }
      kids.push(h("h3", null, "Пределы окружности"), h(
        "table",
        { class: "compare" },
        h("tr", null, h("th", null, ""), h("th", null, "φ → 0°"), h("th", null, "φ = 45°"), h("th", null, "φ → 90°")),
        h("tr", null, h("th", null, "скорость"), h("td", null, "0"), h("td", null, "1"), h("td", null, "∞")),
        h("tr", null, h("th", null, "длина волны"), h("td", null, "∞"), h("td", null, "√2"), h("td", null, "1 (наименьшая)")),
        h("tr", null, h("th", null, "временна́я частота"), h("td", null, "1 (наибольшая)"), h("td", null, "1/√2"), h("td", null, "0")),
        h("tr", null, h("th", null, "энергия"), h("td", null, "вся масса"), h("td", null, "0,707"), h("td", null, "0")),
        h("tr", null, h("th", null, "название"), h("td", null, "инфракрасный предел"), h("td", null, "синий"), h("td", null, "фиолетовый предел"))
      ));
      kids.push(
        h("h3", null, "Видимая полоса"),
        tbl,
        h("p", { class: "model" }, "Нанометры — условная привязка к нашей шкале цветов: у ортогонального мира свои единицы. Спектр излучения в других режимах — модель.")
      );
      L.right.replaceChildren(...kids);
    }
    return {
      id: "light",
      title: "Свет",
      hint: "Окружность дисперсии, пакет, доплер",
      el: L.el,
      activate() {
        changed();
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF4, s);
        if (!["ray", "packet", "doppler"].includes(st.sub)) st.sub = "ray";
        phSl.set(st.ph);
        wSl.set(st.w);
        aSl.set(st.a);
        spSl.set(st.sp);
      },
      exportSvg: () => {
        const a = new SvgContext(cc.width, cc.height), b = new SvgContext(wc.width, wc.height);
        over.set(cc, a);
        over.set(wc, b);
        try {
          draw();
        } finally {
          over.clear();
        }
        draw();
        return joinSvg([a, b]);
      },
      exportCanvas: () => {
        const c = document.createElement("canvas");
        c.width = cc.width + wc.width;
        c.height = Math.max(cc.height, wc.height);
        const g2 = c.getContext("2d");
        g2.drawImage(cc, 0, 0);
        g2.drawImage(wc, cc.width, 0);
        return c;
      }
    };
  }

  // src/core/waves.js
  function fft1(re, im, inverse) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        let t = re[i];
        re[i] = re[j];
        re[j] = t;
        t = im[i];
        im[i] = im[j];
        im[j] = t;
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = (inverse ? 2 : -2) * Math.PI / len;
      const wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let k = 0; k < len / 2; k++) {
          const a = i + k, b = a + len / 2;
          const xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
          re[b] = re[a] - xr;
          im[b] = im[a] - xi;
          re[a] += xr;
          im[a] += xi;
          const ncr = cr * wr - ci * wi;
          ci = cr * wi + ci * wr;
          cr = ncr;
        }
      }
    }
    if (inverse) for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
  }
  function fft2(re, im, N2, inverse, rowRe, rowIm) {
    const r = rowRe || new Float64Array(N2), m = rowIm || new Float64Array(N2);
    for (let y = 0; y < N2; y++) {
      for (let x = 0; x < N2; x++) {
        r[x] = re[y * N2 + x];
        m[x] = im[y * N2 + x];
      }
      fft1(r, m, inverse);
      for (let x = 0; x < N2; x++) {
        re[y * N2 + x] = r[x];
        im[y * N2 + x] = m[x];
      }
    }
    for (let x = 0; x < N2; x++) {
      for (let y = 0; y < N2; y++) {
        r[y] = re[y * N2 + x];
        m[y] = im[y * N2 + x];
      }
      fft1(r, m, inverse);
      for (let y = 0; y < N2; y++) {
        re[y * N2 + x] = r[y];
        im[y * N2 + x] = m[y];
      }
    }
  }
  function makePool(N2, L, wm, world = "ortho") {
    const M2 = N2 * N2;
    const pool = {
      N: N2,
      L,
      wm,
      world,
      cutoff: true,
      t: 0,
      aRe: new Float64Array(M2),
      aIm: new Float64Array(M2),
      // гармоники поля
      bRe: new Float64Array(M2),
      bIm: new Float64Array(M2),
      // гармоники ∂A/∂t
      k: new Float64Array(M2),
      omega: new Float64Array(M2),
      grow: new Uint8Array(M2),
      phi: new Float64Array(M2),
      // угол на окружности дисперсии (для окраски): sin φ = k/ω_m
      rowRe: new Float64Array(N2),
      rowIm: new Float64Array(N2)
    };
    setWorld(pool, world, wm);
    return pool;
  }
  function kOfIndex(i, N2, L) {
    const n = i < N2 / 2 ? i : i - N2;
    return 2 * Math.PI * n / L;
  }
  function setWorld(pool, world, wm = pool.wm) {
    const { N: N2, L } = pool;
    pool.world = world;
    pool.wm = wm;
    for (let y = 0; y < N2; y++) for (let x = 0; x < N2; x++) {
      const i = y * N2 + x;
      const kk = Math.hypot(kOfIndex(x, N2, L), kOfIndex(y, N2, L));
      pool.k[i] = kk;
      if (world === "ortho") {
        if (kk < wm) {
          pool.omega[i] = Math.sqrt(wm * wm - kk * kk);
          pool.grow[i] = 0;
          pool.phi[i] = Math.asin(kk / wm);
        } else {
          pool.omega[i] = Math.sqrt(kk * kk - wm * wm);
          pool.grow[i] = 1;
          pool.phi[i] = Math.PI / 2;
        }
      } else {
        pool.omega[i] = kk;
        pool.grow[i] = 0;
        pool.phi[i] = kk < wm ? Math.asin(kk / wm) : Math.PI / 2;
      }
    }
  }
  function clear(pool) {
    for (const a of [pool.aRe, pool.aIm, pool.bRe, pool.bIm]) a.fill(0);
    pool.t = 0;
  }
  function step(pool, dt) {
    const { aRe, aIm, bRe, bIm, omega, grow } = pool;
    const ortho = pool.world === "ortho";
    for (let i = 0; i < aRe.length; i++) {
      const w = omega[i];
      if (ortho && grow[i]) {
        if (pool.cutoff) {
          aRe[i] = aIm[i] = bRe[i] = bIm[i] = 0;
          continue;
        }
        const ch = Math.cosh(w * dt), sh = Math.sinh(w * dt);
        const ar2 = aRe[i], ai2 = aIm[i], br2 = bRe[i], bi2 = bIm[i];
        aRe[i] = ar2 * ch + br2 * sh / w;
        aIm[i] = ai2 * ch + bi2 * sh / w;
        bRe[i] = ar2 * w * sh + br2 * ch;
        bIm[i] = ai2 * w * sh + bi2 * ch;
        continue;
      }
      if (w < 1e-12) {
        aRe[i] += bRe[i] * dt;
        aIm[i] += bIm[i] * dt;
        continue;
      }
      const c = Math.cos(w * dt), s = Math.sin(w * dt);
      const ar = aRe[i], ai = aIm[i], br = bRe[i], bi = bIm[i];
      aRe[i] = ar * c + br * s / w;
      aIm[i] = ai * c + bi * s / w;
      bRe[i] = -ar * w * s + br * c;
      bIm[i] = -ai * w * s + bi * c;
    }
    pool.t += dt;
  }
  function energy(pool) {
    let e = 0;
    for (let i = 0; i < pool.aRe.length; i++) {
      if (pool.world === "ortho" && pool.grow[i]) continue;
      const w = pool.omega[i];
      e += pool.bRe[i] ** 2 + pool.bIm[i] ** 2 + w * w * (pool.aRe[i] ** 2 + pool.aIm[i] ** 2);
    }
    return e;
  }
  function growingNorm(pool) {
    let e = 0;
    for (let i = 0; i < pool.aRe.length; i++) if (pool.grow[i]) e += pool.aRe[i] ** 2 + pool.aIm[i] ** 2;
    return Math.sqrt(e);
  }
  function kick(pool, x0, y0, amp, weightOfPhi) {
    const { N: N2, L } = pool;
    for (let y = 0; y < N2; y++) for (let x = 0; x < N2; x++) {
      const i = y * N2 + x;
      if (pool.world === "ortho" && pool.grow[i]) continue;
      const kx = kOfIndex(x, N2, L), ky = kOfIndex(y, N2, L);
      const w = weightOfPhi ? weightOfPhi(pool.phi[i], pool.k[i]) : 1;
      if (!w) continue;
      const ph = -(kx * x0 + ky * y0);
      pool.bRe[i] += amp * w * Math.cos(ph);
      pool.bIm[i] += amp * w * Math.sin(ph);
    }
  }
  function drive(pool, x0, y0, amp, w0, bandWidth, dt) {
    const { N: N2, L } = pool;
    const f2 = amp * Math.cos(w0 * pool.t) * dt;
    for (let y = 0; y < N2; y++) for (let x = 0; x < N2; x++) {
      const i = y * N2 + x;
      if (pool.world === "ortho" && pool.grow[i]) continue;
      const dw = (pool.omega[i] - w0) / bandWidth;
      if (dw * dw > 16) continue;
      const g2 = Math.exp(-0.5 * dw * dw);
      const kx = kOfIndex(x, N2, L), ky = kOfIndex(y, N2, L);
      const ph = -(kx * x0 + ky * y0);
      pool.bRe[i] += f2 * g2 * Math.cos(ph);
      pool.bIm[i] += f2 * g2 * Math.sin(ph);
    }
  }
  function seedNoise(pool, level = 1e-12, seed = 7) {
    let s = seed >>> 0;
    const R = () => {
      s = s * 1664525 + 1013904223 >>> 0;
      return s / 4294967296 - 0.5;
    };
    for (let i = 0; i < pool.aRe.length; i++) if (pool.grow[i]) {
      pool.aRe[i] += level * R();
      pool.aIm[i] += level * R();
    }
  }
  function fieldChannels(pool, weights, out, scratchRe, scratchIm) {
    const { N: N2 } = pool;
    const M2 = N2 * N2;
    for (let c = 0; c < weights.length; c++) {
      const w = weights[c];
      for (let i = 0; i < M2; i++) {
        const om = pool.omega[i], wi = w[i];
        if (!wi) {
          scratchRe[i] = 0;
          scratchIm[i] = 0;
          continue;
        }
        const q = om > 1e-9 ? 1 / om : 0;
        scratchRe[i] = (pool.aRe[i] + pool.bIm[i] * q) * wi;
        scratchIm[i] = (pool.aIm[i] - pool.bRe[i] * q) * wi;
      }
      fft2(scratchRe, scratchIm, N2, true, pool.rowRe, pool.rowIm);
      const o = out[c];
      for (let i = 0; i < M2; i++) o[i] = Math.hypot(scratchRe[i], scratchIm[i]);
    }
    return out;
  }

  // src/ui/modes/wave.js
  var N = 256;
  var LEN = 256;
  var WM = 0.42 * Math.PI;
  var DEF5 = { wd: "ortho", src: "kick", w: 10, cut: true, sp: 1, col: "true", ph: 45, mv: 0.5 };
  function createWave(ctx2) {
    const L = instrument("wave");
    let st = { ...DEF5 };
    const canvas = canvasIn(L.stage);
    let pool = null, chans = null, wts = null, scrRe = null, scrIm = null, img = null, tmp = null;
    let running = false, raf = 0, gain = 1, lastE = 0, frame2 = 0, srcPos = { x: N / 2, y: N / 2 };
    const worldSeg = seg([["ortho", "ортогональный"], ["ours", "наш"]], st.wd, (v) => {
      st.wd = v;
      rebuild();
    });
    const srcSeg = seg([["kick", "импульс"], ["emit", "излучатель"], ["move", "бегущий излучатель"]], st.src, (v) => {
      st.src = v;
      restart();
    });
    const wSl = slider({ label: "Ширина видимой полосы ±", min: 2, max: 30, step: 0.5, value: st.w, show: (v) => fmt(v, 1) + "°", onInput: (v) => {
      st.w = v;
      weights();
      ctx2.onState();
    } });
    const phSl = slider({ label: "Цвет излучателя φ", min: 20, max: 70, step: 0.5, value: st.ph, show: (v) => fmt(v, 1) + "° · v = " + fmt(Math.tan(v * DEG), 2), onInput: (v) => {
      st.ph = v;
      ctx2.onState();
    } });
    const mvSl = slider({ label: "Скорость излучателя", min: 0, max: 1.5, step: 0.05, value: st.mv, show: (v) => fmt(v, 2), onInput: (v) => {
      st.mv = v;
      ctx2.onState();
    } });
    const spSl = slider({ label: "Темп", min: 0.25, max: 3, step: 0.05, value: st.sp, show: (v) => "×" + fmt(v, 2), onInput: (v) => {
      st.sp = v;
      ctx2.onState();
    } });
    const colSeg = seg([["true", "видимое"], ["all", "весь диапазон (условно)"]], st.col, (v) => {
      st.col = v;
      weights();
      ctx2.onState();
    });
    const cutChk = check("отсечка высоких частот (k > ωₘ)", st.cut, (v) => {
      st.cut = v;
      if (pool) {
        pool.cutoff = v;
        if (!v) seedNoise(pool, 1e-13);
        else for (let i = 0; i < pool.aRe.length; i++) if (pool.grow[i]) pool.aRe[i] = pool.aIm[i] = pool.bRe[i] = pool.bIm[i] = 0;
      }
      ctx2.onState();
    });
    const playBtn = h("button", { class: "btn", onclick: () => running ? stop() : start() }, "❚❚ пауза");
    L.left.append(
      h("h2", null, "Бассейн"),
      h("p", { class: "lede" }, "Поле на плоскости, уравнение ортогонального мира. Каждая гармоника считается точно: поворот фазы с частотой ω = √(ω²ₘ − k²). Щелчок по бассейну — новый импульс в этом месте."),
      worldSeg,
      h("div", { class: "ctl" }, srcSeg),
      phSl,
      mvSl,
      wSl,
      spSl,
      h("h3", null, "Окраска"),
      colSeg,
      cutChk,
      h("div", { class: "row" }, playBtn, h("button", { class: "btn", onclick: () => restart() }, "↺ заново"))
    );
    L.note.textContent = "Цвет — длина волны: красное — длинные медленные волны, фиолетовое — короткие быстрые. В нашем мире все длины идут вместе, и кольцо белое.";
    function rebuild() {
      pool = makePool(N, LEN, WM, st.wd);
      pool.cutoff = st.cut;
      chans = [0, 1, 2].map(() => new Float64Array(N * N));
      scrRe = new Float64Array(N * N);
      scrIm = new Float64Array(N * N);
      weights();
      restart();
    }
    function weights() {
      if (!pool) return;
      const b = band(st.w * DEG);
      wts = [0, 1, 2].map(() => new Float64Array(N * N));
      for (let i = 0; i < N * N; i++) {
        const phi = pool.phi[i];
        let rgb;
        if (st.col === "all") rgb = phi >= Math.PI / 2 ? [0, 0, 0] : displayRgbOfNm(700 - 300 * phi / (Math.PI / 2));
        else rgb = isVisible(phi, b) ? displayRgbOfNm(nmOfPhi(phi, b)) : phi < Math.PI / 2 ? [0.12, 0.12, 0.12] : [0, 0, 0];
        for (let c = 0; c < 3; c++) wts[c][i] = rgb[c];
      }
    }
    function whiteKick(x, y) {
      const b = band(st.w * DEG);
      const mid = (b.red + b.violet) / 2, sig = (b.violet - b.red) * 0.35;
      kick(pool, x, y, 30, (phi, k) => {
        const u = (phi - mid) / sig;
        if (k >= WM * 0.995 || Math.abs(u) > 4.5) return 0;
        return Math.exp(-0.5 * u * u);
      });
    }
    function restart() {
      if (!pool) return;
      clear(pool);
      gain = 1;
      frame2 = 0;
      srcPos = { x: st.src === "move" ? N * 0.2 : N / 2, y: N / 2 };
      if (st.src === "kick") whiteKick(N / 2, N / 2);
      if (!st.cut) seedNoise(pool, 1e-13);
      lastE = energy(pool);
      phSl.hidden = st.src === "kick";
      mvSl.hidden = st.src !== "move";
      srcSeg.set(st.src);
      worldSeg.set(st.wd);
      cutChk.set(st.cut);
      colSeg.set(st.col);
      render();
      passport();
      ctx2.onState();
    }
    function stepFrame() {
      const dt = 0.6 * st.sp;
      if (st.src !== "kick") {
        const sub = 3, dd = dt / sub;
        for (let k = 0; k < sub; k++) {
          if (st.src === "move") srcPos.x = N * 0.2 + st.mv * pool.t;
          if (srcPos.x > N * 0.95) srcPos.x = N * 0.95;
          const w0 = st.wd === "ortho" ? WM * Math.cos(st.ph * DEG) : WM * Math.sin(st.ph * DEG);
          drive(pool, srcPos.x, srcPos.y, 4, w0, WM * 0.025, dd);
          step(pool, dd);
        }
      } else {
        step(pool, dt);
        const vv = Math.tan(band(st.w * DEG).violet) * (st.wd === "ortho" ? 1 : 0) || 1;
        if (pool.t * vv > N * 0.46) {
          clear(pool);
          if (!st.cut) seedNoise(pool, 1e-13);
          whiteKick(N / 2, N / 2);
          gain = 1;
        }
      }
      frame2++;
    }
    function render() {
      const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      const g2 = canvas.getContext("2d");
      const T = themeColors();
      fieldChannels(pool, wts, chans, scrRe, scrIm);
      let mx = 1e-30;
      for (let c = 0; c < 3; c++) {
        const a = chans[c];
        for (let i = 0; i < a.length; i += 7) {
          const v = Math.abs(a[i]);
          if (v > mx) mx = v;
        }
      }
      gain = Math.max(gain * 0.97, mx);
      if (!img) {
        img = new ImageData(N, N);
        tmp = document.createElement("canvas");
        tmp.width = N;
        tmp.height = N;
      }
      const d = img.data, inv = 1 / gain;
      const draft = T.draft;
      for (let i = 0; i < N * N; i++) {
        let rr = Math.min(1, chans[0][i] * inv * 1.6), gg = Math.min(1, chans[1][i] * inv * 1.6), bb = Math.min(1, chans[2][i] * inv * 1.6);
        rr = Math.pow(rr, 0.8);
        gg = Math.pow(gg, 0.8);
        bb = Math.pow(bb, 0.8);
        const k = i * 4;
        if (draft) {
          const m = Math.max(rr, gg, bb), q = Math.min(1, m * 1.2);
          if (m <= 0) {
            d[k] = 251;
            d[k + 1] = 249;
            d[k + 2] = 242;
          } else {
            d[k] = 251 * (1 - q) + 204 * rr / m * q;
            d[k + 1] = 249 * (1 - q) + 204 * gg / m * q;
            d[k + 2] = 242 * (1 - q) + 204 * bb / m * q;
          }
        } else {
          d[k] = 7 + 248 * rr;
          d[k + 1] = 9 + 246 * gg;
          d[k + 2] = 20 + 235 * bb;
        }
        d[k + 3] = 255;
      }
      tmp.getContext("2d").putImageData(img, 0, 0);
      g2.setTransform(1, 0, 0, 1, 0, 0);
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, canvas.width, canvas.height);
      const side = Math.min(canvas.width, canvas.height);
      const ox = (canvas.width - side) / 2, oy = (canvas.height - side) / 2;
      g2.imageSmoothingEnabled = true;
      g2.drawImage(tmp, ox, oy, side, side);
      canvas._map = { ox: ox / dpr, oy: oy / dpr, side: side / dpr };
      if (st.src !== "kick") {
        g2.strokeStyle = T.accent;
        g2.lineWidth = 2 * dpr;
        g2.beginPath();
        g2.arc(ox + srcPos.x / N * side, oy + srcPos.y / N * side, 5 * dpr, 0, 2 * Math.PI);
        g2.stroke();
      }
    }
    function loop() {
      if (!running) return;
      stepFrame();
      render();
      if (frame2 % 10 === 0) passport();
      raf = requestAnimationFrame(loop);
    }
    function start() {
      if (running) return;
      running = true;
      playBtn.textContent = "❚❚ пауза";
      raf = requestAnimationFrame(loop);
    }
    function stop() {
      running = false;
      cancelAnimationFrame(raf);
      playBtn.textContent = "▶ пуск";
    }
    canvas.addEventListener("pointerdown", (e) => {
      const m = canvas._map;
      if (!m) return;
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left - m.ox) / m.side * N, y = (e.clientY - r.top - m.oy) / m.side * N;
      if (x < 0 || y < 0 || x > N || y > N) return;
      whiteKick(x, y);
      render();
    });
    function passport() {
      if (!pool) return;
      const E = energy(pool), gr = growingNorm(pool);
      const b = band(st.w * DEG);
      const kids = [
        h("h2", null, "Паспорт"),
        facts([
          ["мир", st.wd === "ortho" ? "ортогональный" : "наш", st.wd === "ortho" ? "ortho" : "ours"],
          ["время", fmt(pool.t, 1)],
          ["энергия колебаний", fmt(E, 4)],
          st.wd === "ortho" ? ["растущие гармоники", fmt(gr, 3)] : null
        ].filter(Boolean))
      ];
      if (st.wd === "ortho") {
        kids.push(h("div", { class: "formula" }, "ä = (k² − ω²ₘ)·a\nk < ωₘ: ω = √(ω²ₘ − k²) — свет\nk > ωₘ: рост ~ e^{√(k² − ω²ₘ)·t}"));
        kids.push(h(
          "div",
          { class: "explain" },
          h("p", null, "Скорость кольца данного цвета — tg φ: красное (v ≈ " + fmt(ray(b.red).v, 2) + ") отстаёт, фиолетовое (v ≈ " + fmt(ray(b.violet).v, 2) + ") убегает. Импульс расслаивается в радугу, а не расходится одним фронтом."),
          h("p", null, st.cut ? "Отсечка включена: гармоники с k > ωₘ выброшены. Это не уловка, а следствие самой физики: уравнение эллиптическое, и задача «по начальным данным» корректна только для света." : "Отсечка снята. Гармоники с k > ωₘ не колеблются, а растут экспоненциально; их запускает шум округления порядка 10⁻¹³ — и через десяток единиц времени он затопляет бассейн. У Игана исправление этой беды входит в сюжет; здесь его заменяет отсечка.")
        ));
        if (st.src === "move") kids.push(h("p", { class: "explain" }, "Бегущий излучатель: впереди волны сжаты (короче, быстрее, синее), позади растянуты (длиннее, медленнее, краснее). Излучатель может обогнать собственный красный свет."));
      } else kids.push(h("p", { class: "explain" }, "Наш мир: ä = −k²a, все длины волн идут со скоростью 1, импульс расходится одним белым фронтом. Экспоненциальных гармоник нет."));
      L.right.replaceChildren(...kids);
      lastE = E;
    }
    return {
      id: "wave",
      title: "Волна",
      hint: "Бассейн и отсечка высоких частот",
      el: L.el,
      activate() {
        if (!pool) rebuild();
        else {
          render();
          passport();
        }
        start();
      },
      deactivate() {
        stop();
      },
      redraw() {
        if (!L.el.hidden && pool) {
          render();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF5, s);
        if (!["ortho", "ours"].includes(st.wd)) st.wd = "ortho";
        if (!["kick", "emit", "move"].includes(st.src)) st.src = "kick";
        wSl.set(st.w);
        phSl.set(st.ph);
        mvSl.set(st.mv);
        spSl.set(st.sp);
        pool = null;
      },
      exportCanvas: () => canvas
    };
  }

  // src/core/optics.js
  var EPS = 1e-12;
  function emissionEvents(X0, U, v, future = false) {
    const [t0, x0, y0, z0] = X0, [ut, ux, uy, uz] = U;
    const v2 = v * v;
    const A = ux * ux + uy * uy + uz * uz - v2 * ut * ut;
    const B = 2 * (x0 * ux + y0 * uy + z0 * uz - v2 * t0 * ut);
    const Cc = x0 * x0 + y0 * y0 + z0 * z0 - v2 * t0 * t0;
    const roots = [];
    if (Math.abs(A) < EPS * (1 + Math.abs(B) + Math.abs(Cc))) {
      if (Math.abs(B) > EPS) roots.push(-Cc / B);
    } else {
      const D = B * B - 4 * A * Cc;
      if (D >= 0) {
        const sq = Math.sqrt(D);
        const q = -0.5 * (B + (B >= 0 ? sq : -sq));
        const r1 = q / A, r22 = Math.abs(q) > EPS ? Cc / q : r1;
        roots.push(r1);
        if (D > 0 && Math.abs(r22 - r1) > 1e-12) roots.push(r22);
      }
    }
    const out = [];
    for (const s of roots.sort((a, b) => a - b)) {
      const t = t0 + ut * s;
      if (future ? t <= 1e-12 : t >= -1e-12) continue;
      const x = x0 + ux * s, y = y0 + uy * s, z = z0 + uz * s;
      const r = Math.hypot(x, y, z);
      if (r < 1e-12) continue;
      const den = x * ux + y * uy + z * uz + v * r * ut;
      const j = Math.abs(den) > 1e-12 ? Math.abs(v * r / den) : Infinity;
      out.push({ s, t, x, y, z, r, j, dir: [x / r, y / r, z / r] });
    }
    return out;
  }
  function transverseSpeedFromTrail(alpha, vRed, vViolet) {
    return alpha / (1 / vRed - 1 / vViolet);
  }

  // src/core/sky.js
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function randUnit(R) {
    const z = 2 * R() - 1, f2 = 2 * Math.PI * R(), r = Math.sqrt(1 - z * z);
    return [r * Math.cos(f2), r * Math.sin(f2), z];
  }
  function perp(n, R) {
    const a = randUnit(R);
    const d = a[0] * n[0] + a[1] * n[1] + a[2] * n[2];
    const p = [a[0] - d * n[0], a[1] - d * n[1], a[2] - d * n[2]];
    const l = Math.hypot(...p) || 1;
    return [p[0] / l, p[1] / l, p[2] / l];
  }
  function makeSky(p) {
    const R = rng(p.seed || 1);
    const sources = [];
    for (let i = 0; i < p.stars; i++) {
      const n = randUnit(R);
      const r = p.rMin + (p.rMax - p.rMin) * Math.pow(R(), 0.6);
      const vt = p.vSpread * Math.sqrt(-2 * Math.log(1 - R() * 0.999)) * 0.7;
      const m = perp(n, R);
      const vr = p.vSpread * 0.3 * (2 * R() - 1);
      const th = Math.atan(Math.hypot(vt, vr));
      const vx = vt * m[0] + vr * n[0], vy = vt * m[1] + vr * n[1], vz = vt * m[2] + vr * n[2];
      const sp = Math.hypot(vx, vy, vz) || 1;
      const U = [Math.cos(th), Math.sin(th) * vx / sp, Math.sin(th) * vy / sp, Math.sin(th) * vz / sp];
      const lum = 0.4 + 1.6 * Math.pow(R(), 3);
      sources.push({ kind: "star", id: i, X0: [0, n[0] * r, n[1] * r, n[2] * r], U, lum, vTrue: Math.tan(th), vt, r });
    }
    const dir0 = randUnit(R);
    for (let j = 0; j < (p.bodies || 0); j++) {
      const d = p.parallel ? dir0 : randUnit(R);
      const off = perp(d, R);
      const dist = 2 + 6 * R();
      const t0 = -(dist / 0.6) * (1.2 + 2.5 * R());
      const s0 = (R() - 0.5) * 4;
      const X0 = [t0, off[0] * dist + d[0] * s0, off[1] * dist + d[1] * s0, off[2] * dist + d[2] * s0];
      const th = p.exact ? HALF_PI : HALF_PI - 2e-3;
      const U = [Math.cos(th), Math.sin(th) * d[0], Math.sin(th) * d[1], Math.sin(th) * d[2]];
      sources.push({ kind: "body", id: 1e4 + j, X0, U, lum: 3, dist, t0, dir: d });
    }
    for (let k = 0; k < (p.reversed || 0); k++) {
      const n = randUnit(R);
      const r = p.rMin + (p.rMax - p.rMin) * Math.pow(R(), 0.6);
      const vt = p.vSpread * Math.sqrt(-2 * Math.log(1 - R() * 0.999)) * 0.7;
      const m = perp(n, R);
      const th = Math.atan(vt);
      const U = [-Math.cos(th), -Math.sin(th) * m[0], -Math.sin(th) * m[1], -Math.sin(th) * m[2]];
      const lum = 0.6 + 1.6 * Math.pow(R(), 3);
      sources.push({ kind: "rev", id: 2e4 + k, X0: [0, n[0] * r, n[1] * r, n[2] * r], U, lum, vTrue: Math.tan(th), vt, r, moveDir: m });
    }
    return sources;
  }
  function boostSources(sources, a, n = [0, 0, 1]) {
    if (!a) return sources;
    const rot = rotationTN(a, n);
    return sources.map((s) => ({ ...s, X0: rot(s.X0), U: rot(s.U) }));
  }
  function samples(halfWidth, n) {
    const b = band(halfWidth);
    const out = [];
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const phi = b.red + u * (b.violet - b.red);
      const r = ray(phi);
      const nm = nmOfPhi(phi, b);
      out.push({ phi, v: r.v, nm, rgb: linearLightOfNm(nm), w: emissionWeight(phi) });
    }
    return { band: b, list: out };
  }
  function project(dir, proj2, W, H, fov) {
    const [x, y, z] = dir;
    if (proj2 === "persp") {
      if (z <= 1e-6) return null;
      const f2 = W / 2 / Math.tan(fov / 2);
      return [W / 2 + f2 * x / z, H / 2 - f2 * y / z];
    }
    const lon = Math.atan2(x, z), lat = Math.asin(Math.max(-1, Math.min(1, y)));
    return [W / 2 + lon / Math.PI * (W / 2), H / 2 - lat / HALF_PI * (H / 2)];
  }
  function traceSky(sources, smp, opts = {}) {
    const threads = [];
    for (const src of sources) {
      let branches = [[], []];
      for (let i = 0; i < smp.list.length; i++) {
        const s = smp.list[i];
        const ev = emissionEvents(src.X0, src.U, s.v, src.kind === "rev");
        const hits = ev.map((e) => ({ e, sm: s, i }));
        if (hits.length === 2) {
          branches[0].push(hits[0]);
          branches[1].push(hits[1]);
        } else if (hits.length === 1) {
          const h2 = hits[0];
          const near = (br) => br.length ? Math.abs(br[br.length - 1].e.s - h2.e.s) : Infinity;
          (near(branches[0]) <= near(branches[1]) ? branches[0] : branches[1]).push(h2);
        }
      }
      for (const br of branches) if (br.length) threads.push({ src, pts: br });
      if (opts.limit && threads.length > opts.limit) break;
    }
    return threads;
  }
  var J_MAX = 30;
  function rasterize(threads, W, H, proj2, fov, exposure = 1, buf = null, only = null) {
    const img = buf || new Float32Array(W * H * 3);
    img.fill(0);
    const splat = (x, y, r, g2, b) => {
      const xi = Math.floor(x), yi = Math.floor(y);
      const fx = x - xi, fy = y - yi;
      const put = (X, Y, w) => {
        if (X < 0 || Y < 0 || X >= W || Y >= H || w <= 0) return;
        const k = (Y * W + X) * 3;
        img[k] += r * w;
        img[k + 1] += g2 * w;
        img[k + 2] += b * w;
      };
      put(xi, yi, (1 - fx) * (1 - fy));
      put(xi + 1, yi, fx * (1 - fy));
      put(xi, yi + 1, (1 - fx) * fy);
      put(xi + 1, yi + 1, fx * fy);
    };
    for (const th of threads) {
      if (only && !only(th.src)) continue;
      let prev = null;
      for (const h2 of th.pts) {
        const P = project(h2.e.dir, proj2, W, H, fov);
        const amp = exposure * th.src.lum * h2.sm.w * Math.min(J_MAX, h2.e.j) / (h2.e.r * h2.e.r);
        const col = [h2.sm.rgb[0] * amp, h2.sm.rgb[1] * amp, h2.sm.rgb[2] * amp];
        if (!P) {
          prev = null;
          continue;
        }
        if (prev && Math.abs(prev.P[0] - P[0]) < W / 3 && Math.abs(prev.P[1] - P[1]) < H / 3) {
          const dx = P[0] - prev.P[0], dy = P[1] - prev.P[1];
          const n = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
          for (let k = 0; k < n; k++) {
            const u = (k + 0.5) / n;
            splat(
              prev.P[0] + dx * u,
              prev.P[1] + dy * u,
              (prev.col[0] * (1 - u) + col[0] * u) / n,
              (prev.col[1] * (1 - u) + col[1] * u) / n,
              (prev.col[2] * (1 - u) + col[2] * u) / n
            );
          }
        } else splat(P[0], P[1], col[0], col[1], col[2]);
        prev = { P, col };
      }
    }
    return img;
  }
  function tonemap(img, out, gain = 1, neg = null, bg = 0) {
    const n = img.length / 3;
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < 3; c++) {
        let L = gain * img[i * 3 + c];
        if (neg) L += bg * Math.exp(-20 * gain * neg[i * 3 + c]);
        const u = 1 - Math.exp(-L);
        out[i * 4 + c] = u <= 31308e-7 ? 255 * 12.92 * u : 255 * (1.055 * Math.pow(u, 1 / 2.4) - 0.055);
      }
      out[i * 4 + 3] = 255;
    }
    return out;
  }
  function renderSky(p, cache = {}) {
    const key = [p.n, p.vs, p.hb, p.par, p.seed, p.rev || 0].join("|");
    if (cache.key !== key) {
      cache.sources = makeSky({ stars: p.n, rMin: 3, rMax: 60, vSpread: p.vs, bodies: p.hb, parallel: p.par, seed: p.seed, reversed: p.rev || 0 });
      cache.key = key;
    }
    const smp = samples(p.halfWidth, p.fast ? 20 : 48);
    const boosted = boostSources(cache.sources, p.a, [0, 0, 1]);
    const threads = traceSky(boosted, smp);
    const img = rasterize(threads, p.w, p.h, p.pj, p.fov, 40, null, (s) => s.kind !== "rev");
    const neg = p.rev ? rasterize(threads, p.w, p.h, p.pj, p.fov, 40, null, (s) => s.kind === "rev") : null;
    const xy = [], ids = [];
    const seen = /* @__PURE__ */ new Map();
    for (const th of threads) {
      seen.set(th.src.id, (seen.get(th.src.id) || 0) + 1);
      const n = th.pts.length;
      for (let i = 0; i < n; i++) {
        if (i % 5 && i !== n - 1) continue;
        const P = project(th.pts[i].e.dir, p.pj, p.w, p.h, p.fov);
        if (!P) continue;
        xy.push(P[0], P[1]);
        ids.push(th.src.id);
      }
    }
    let doubles = 0;
    for (const c of seen.values()) if (c > 1) doubles++;
    return {
      img,
      neg,
      pickXY: new Float32Array(xy),
      pickId: new Int32Array(ids),
      stats: { sources: cache.sources.length, threads: threads.length, doubles, reversed: threads.filter((t) => t.src.kind === "rev").length, vRed: smp.list[0].v, vViolet: smp.list[smp.list.length - 1].v }
    };
  }

  // src/ui/modes/sky.js
  var DEF6 = { n: 1500, vs: 0.15, hb: 0, rv: 0, bg: 0.45, par: true, a: 0, w: 10, ex: 0, pj: "eq", fov: 100, seed: 7, pr: "calm" };
  var RIDDLE_DT = 20;
  function createSky(ctx2) {
    const L = instrument("sky");
    let st = { ...DEF6 };
    const canvas = canvasIn(L.stage);
    let frame2 = null, view = null, picked = null, img = null, fast = false, fineTimer = 0;
    let localCache = {}, localSources = null, localKey = "";
    let riddle = null;
    let worker = null, workerFailed = false, seq = 0, busy = false, pending = null;
    function getWorker() {
      if (worker || workerFailed) return worker;
      try {
        const src = true ? '(()=>{function E(t,n,o,s=!1){let[r,e,i,f]=t,[h,u,M,c]=n,a=o*o,x=u*u+M*M+c*c-a*h*h,p=2*(e*u+i*M+f*c-a*r*h),l=e*e+i*i+f*f-a*r*r,y=[];if(Math.abs(x)<1e-12*(1+Math.abs(p)+Math.abs(l)))Math.abs(p)>1e-12&&y.push(-l/p);else{let m=p*p-4*x*l;if(m>=0){let b=Math.sqrt(m),d=-.5*(p+(p>=0?b:-b)),v=d/x,P=Math.abs(d)>1e-12?l/d:v;y.push(v),m>0&&Math.abs(P-v)>1e-12&&y.push(P)}}let g=[];for(let m of y.sort((b,d)=>b-d)){let b=r+h*m;if(s?b<=1e-12:b>=-1e-12)continue;let d=e+u*m,v=i+M*m,P=f+c*m,I=Math.hypot(d,v,P);if(I<1e-12)continue;let O=d*u+v*M+P*c+o*I*h,U=Math.abs(O)>1e-12?Math.abs(o*I/O):1/0;g.push({s:m,t:b,x:d,y:v,z:P,r:I,j:U,dir:[d/I,v/I,P/I]})}return g}var q=Math.PI/2;function N(t,n){let o=Math.cos(t),s=Math.sin(t);return r=>{let e=r[1]*n[0]+r[2]*n[1]+r[3]*n[2],i=o*r[0]+s*e,h=-s*r[0]+o*e-e;return[i,r[1]+h*n[0],r[2]+h*n[1],r[3]+h*n[2]]}}var w=Math.PI/180,A=Math.PI/4,R=10*w;function L(t=R){let n=Math.max(.5*w,Math.min(44*w,t));return{red:A-n,violet:A+n,w:n}}function T(t){let n=Math.sin(t),o=Math.cos(t);return{phi:t,kappa:n,nu:o,v:o<1e-12?1/0:n/o,lambda:n<1e-12?1/0:1/n,period:o<1e-12?1/0:1/o,E:o,p:n}}function V(t,n){return(t-n.red)/(n.violet-n.red)}function j(t,n){return 700-300*V(t,n)}function z(t){if(t<=0||t>=q)return 0;let n=Math.sin(2*t);return n*n}var k=(t,n,o,s)=>{let r=(t-n)/(t<n?o:s);return Math.exp(-.5*r*r)};function X(t){let n=1.056*k(t,599.8,37.9,31)+.362*k(t,442,16,26.7)-.065*k(t,501.1,20.4,26.2),o=.821*k(t,568.8,46.9,40.5)+.286*k(t,530.9,16.3,31.1),s=1.217*k(t,437,11.8,36)+.681*k(t,459,26,13.8);return[n,o,s]}function C([t,n,o]){return[3.2406*t-1.5372*n-.4986*o,-.9689*t+1.8758*n+.0415*o,.0557*t-.204*n+1.057*o]}function D(t){let[n,o,s]=C(X(t)),r=Math.min(n,o,s);return r<0&&(n-=r,o-=r,s-=r),[n,o,s]}function H(t){let n=t>>>0;return()=>{n|=0,n=n+1831565813|0;let o=Math.imul(n^n>>>15,1|n);return o=o+Math.imul(o^o>>>7,61|o)^o,((o^o>>>14)>>>0)/4294967296}}function S(t){let n=2*t()-1,o=2*Math.PI*t(),s=Math.sqrt(1-n*n);return[s*Math.cos(o),s*Math.sin(o),n]}function F(t,n){let o=S(n),s=o[0]*t[0]+o[1]*t[1]+o[2]*t[2],r=[o[0]-s*t[0],o[1]-s*t[1],o[2]-s*t[2]],e=Math.hypot(...r)||1;return[r[0]/e,r[1]/e,r[2]/e]}function G(t){let n=H(t.seed||1),o=[];for(let r=0;r<t.stars;r++){let e=S(n),i=t.rMin+(t.rMax-t.rMin)*Math.pow(n(),.6),f=t.vSpread*Math.sqrt(-2*Math.log(1-n()*.999))*.7,h=F(e,n),u=t.vSpread*.3*(2*n()-1),M=Math.atan(Math.hypot(f,u)),c=f*h[0]+u*e[0],a=f*h[1]+u*e[1],x=f*h[2]+u*e[2],p=Math.hypot(c,a,x)||1,l=[Math.cos(M),Math.sin(M)*c/p,Math.sin(M)*a/p,Math.sin(M)*x/p],y=.4+1.6*Math.pow(n(),3);o.push({kind:"star",id:r,X0:[0,e[0]*i,e[1]*i,e[2]*i],U:l,lum:y,vTrue:Math.tan(M),vt:f,r:i})}let s=S(n);for(let r=0;r<(t.bodies||0);r++){let e=t.parallel?s:S(n),i=F(e,n),f=2+6*n(),h=-(f/.6)*(1.2+2.5*n()),u=(n()-.5)*4,M=[h,i[0]*f+e[0]*u,i[1]*f+e[1]*u,i[2]*f+e[2]*u],c=t.exact?q:q-.002,a=[Math.cos(c),Math.sin(c)*e[0],Math.sin(c)*e[1],Math.sin(c)*e[2]];o.push({kind:"body",id:1e4+r,X0:M,U:a,lum:3,dist:f,t0:h,dir:e})}for(let r=0;r<(t.reversed||0);r++){let e=S(n),i=t.rMin+(t.rMax-t.rMin)*Math.pow(n(),.6),f=t.vSpread*Math.sqrt(-2*Math.log(1-n()*.999))*.7,h=F(e,n),u=Math.atan(f),M=[-Math.cos(u),-Math.sin(u)*h[0],-Math.sin(u)*h[1],-Math.sin(u)*h[2]],c=.6+1.6*Math.pow(n(),3);o.push({kind:"rev",id:2e4+r,X0:[0,e[0]*i,e[1]*i,e[2]*i],U:M,lum:c,vTrue:Math.tan(u),vt:f,r:i,moveDir:h})}return o}function J(t,n,o=[0,0,1]){if(!n)return t;let s=N(n,o);return t.map(r=>({...r,X0:s(r.X0),U:s(r.U)}))}function K(t,n){let o=L(t),s=[];for(let r=0;r<n;r++){let e=(r+.5)/n,i=o.red+e*(o.violet-o.red),f=T(i),h=j(i,o);s.push({phi:i,v:f.v,nm:h,rgb:D(h),w:z(i)})}return{band:o,list:s}}function $(t,n,o,s,r){let[e,i,f]=t;if(n==="persp"){if(f<=1e-6)return null;let M=o/2/Math.tan(r/2);return[o/2+M*e/f,s/2-M*i/f]}let h=Math.atan2(e,f),u=Math.asin(Math.max(-1,Math.min(1,i)));return[o/2+h/Math.PI*(o/2),s/2-u/q*(s/2)]}function Q(t,n,o={}){let s=[];for(let r of t){let e=[[],[]];for(let i=0;i<n.list.length;i++){let f=n.list[i],u=E(r.X0,r.U,f.v,r.kind==="rev").map(M=>({e:M,sm:f,i}));if(u.length===2)e[0].push(u[0]),e[1].push(u[1]);else if(u.length===1){let M=u[0],c=a=>a.length?Math.abs(a[a.length-1].e.s-M.e.s):1/0;(c(e[0])<=c(e[1])?e[0]:e[1]).push(M)}}for(let i of e)i.length&&s.push({src:r,pts:i});if(o.limit&&s.length>o.limit)break}return s}var Y=30;function _(t,n,o,s,r,e=1,i=null,f=null){let h=i||new Float32Array(n*o*3);h.fill(0);let u=(M,c,a,x,p)=>{let l=Math.floor(M),y=Math.floor(c),g=M-l,m=c-y,b=(d,v,P)=>{if(d<0||v<0||d>=n||v>=o||P<=0)return;let I=(v*n+d)*3;h[I]+=a*P,h[I+1]+=x*P,h[I+2]+=p*P};b(l,y,(1-g)*(1-m)),b(l+1,y,g*(1-m)),b(l,y+1,(1-g)*m),b(l+1,y+1,g*m)};for(let M of t){if(f&&!f(M.src))continue;let c=null;for(let a of M.pts){let x=$(a.e.dir,s,n,o,r),p=e*M.src.lum*a.sm.w*Math.min(Y,a.e.j)/(a.e.r*a.e.r),l=[a.sm.rgb[0]*p,a.sm.rgb[1]*p,a.sm.rgb[2]*p];if(!x){c=null;continue}if(c&&Math.abs(c.P[0]-x[0])<n/3&&Math.abs(c.P[1]-x[1])<o/3){let y=x[0]-c.P[0],g=x[1]-c.P[1],m=Math.max(1,Math.ceil(Math.hypot(y,g)));for(let b=0;b<m;b++){let d=(b+.5)/m;u(c.P[0]+y*d,c.P[1]+g*d,(c.col[0]*(1-d)+l[0]*d)/m,(c.col[1]*(1-d)+l[1]*d)/m,(c.col[2]*(1-d)+l[2]*d)/m)}}else u(x[0],x[1],l[0],l[1],l[2]);c={P:x,col:l}}}return h}function B(t,n={}){let o=[t.n,t.vs,t.hb,t.par,t.seed,t.rev||0].join("|");n.key!==o&&(n.sources=G({stars:t.n,rMin:3,rMax:60,vSpread:t.vs,bodies:t.hb,parallel:t.par,seed:t.seed,reversed:t.rev||0}),n.key=o);let s=K(t.halfWidth,t.fast?20:48),r=J(n.sources,t.a,[0,0,1]),e=Q(r,s),i=_(e,t.w,t.h,t.pj,t.fov,40,null,a=>a.kind!=="rev"),f=t.rev?_(e,t.w,t.h,t.pj,t.fov,40,null,a=>a.kind==="rev"):null,h=[],u=[],M=new Map;for(let a of e){M.set(a.src.id,(M.get(a.src.id)||0)+1);let x=a.pts.length;for(let p=0;p<x;p++){if(p%5&&p!==x-1)continue;let l=$(a.pts[p].e.dir,t.pj,t.w,t.h,t.fov);l&&(h.push(l[0],l[1]),u.push(a.src.id))}}let c=0;for(let a of M.values())a>1&&c++;return{img:i,neg:f,pickXY:new Float32Array(h),pickId:new Int32Array(u),stats:{sources:n.sources.length,threads:e.length,doubles:c,reversed:e.filter(a=>a.src.kind==="rev").length,vRed:s.list[0].v,vViolet:s.list[s.list.length-1].v}}}var Z={};self.onmessage=t=>{let{seq:n,p:o}=t.data,s=B(o,Z);self.postMessage({seq:n,...s},[s.img.buffer,s.pickXY.buffer,s.pickId.buffer].concat(s.neg?[s.neg.buffer]:[]))};})();\n' : "";
        if (!src || typeof Worker === "undefined") {
          workerFailed = true;
          return null;
        }
        worker = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
        worker.onmessage = (e) => {
          busy = false;
          if (e.data.seq >= seq - 0) accept(e.data);
          if (pending) {
            const p = pending;
            pending = null;
            send(p);
          }
        };
        worker.onerror = () => {
          workerFailed = true;
          worker = null;
          busy = false;
          request();
        };
      } catch (e) {
        workerFailed = true;
        worker = null;
      }
      return worker;
    }
    function params() {
      view = geometry();
      return {
        n: st.n,
        vs: st.vs,
        hb: st.hb,
        rev: st.rv,
        par: st.par,
        seed: st.seed,
        a: st.a * DEG,
        halfWidth: st.w * DEG,
        fast,
        w: view.w,
        h: view.h,
        pj: st.pj,
        fov: st.fov * DEG
      };
    }
    function send(p) {
      const w = getWorker();
      if (!w) {
        accept({ seq: ++seq, ...renderSky(p, localCache) });
        return;
      }
      if (busy) {
        pending = p;
        return;
      }
      busy = true;
      w.postMessage({ seq: ++seq, p });
    }
    function request() {
      send(params());
    }
    function accept(r) {
      frame2 = { ...r, w: view.w, h: view.h, pj: st.pj, fov: st.fov };
      paint();
      passport();
    }
    const redraw = rafThrottle(() => {
      request();
    });
    const quick = () => {
      fast = true;
      redraw();
      clearTimeout(fineTimer);
      fineTimer = setTimeout(() => {
        fast = false;
        request();
      }, 220);
    };
    const PRESETS = {
      calm: ["Спокойное небо", { n: 1500, vs: 0.15, hb: 0, rv: 0, a: 0 }],
      fast: ["Быстрые звёзды", { n: 1200, vs: 0.6, hb: 0, rv: 0, a: 0 }],
      swarm: ["Рой ортогональных тел", { n: 900, vs: 0.12, hb: 7, rv: 0, par: true, a: 0 }],
      accel: ["Наблюдатель разгоняется", { n: 1500, vs: 0.12, hb: 0, rv: 0, a: 55 }],
      rev: ["Обращённые звёзды", { n: 600, vs: 0.25, hb: 0, rv: 250, a: 0 }]
    };
    const presetBox = h("div", { class: "presets" });
    for (const [id, [title, p]] of Object.entries(PRESETS)) presetBox.append(h("button", { "data-p": id, onclick: () => {
      Object.assign(st, p);
      st.pr = id;
      riddle = null;
      syncUi();
      redraw();
      ctx2.onState();
    } }, title));
    const nSl = slider({ label: "Звёзд", min: 100, max: 4e3, step: 50, value: st.n, show: (v) => String(v), onInput: (v) => {
      st.n = v;
      st.pr = "";
      riddle = null;
      quick();
      ctx2.onState();
    } });
    const vsSl = slider({ label: "Разброс поперечных скоростей", min: 0, max: 1.5, step: 0.01, value: st.vs, show: (v) => fmt(v, 2), onInput: (v) => {
      st.vs = v;
      st.pr = "";
      riddle = null;
      quick();
      ctx2.onState();
    } });
    const hbSl = slider({ label: "Ортогональных тел", min: 0, max: 12, step: 1, value: st.hb, show: (v) => String(v), onInput: (v) => {
      st.hb = v;
      st.pr = "";
      quick();
      ctx2.onState();
    } });
    const rvSl = slider({
      label: "Обращённых звёзд",
      min: 0,
      max: 800,
      step: 10,
      value: st.rv,
      show: (v) => String(v),
      onInput: (v) => {
        st.rv = v;
        st.pr = "";
        riddle = null;
        quick();
        ctx2.onState();
      },
      hint: "Их стрела времени противоположна нашей: на подсвеченном небе они видны провалами."
    });
    const bgSl = slider({ label: "Подсветка неба (для провалов)", min: 0, max: 1, step: 0.01, value: st.bg, show: (v) => fmt(v, 2), onInput: (v) => {
      st.bg = v;
      paint();
      ctx2.onState();
    } });
    const parChk = check("летят одним направлением", st.par, (v) => {
      st.par = v;
      redraw();
      ctx2.onState();
    });
    const aSl = slider({ label: "Наблюдатель: угол мировой линии (вперёд — центр кадра)", min: 0, max: 89.9, step: 0.1, value: st.a, show: (v) => fmt(v, 1) + "° · v = " + fmt(Math.tan(v * DEG), 2), onInput: (v) => {
      st.a = v;
      st.pr = "";
      if (v) riddle = null;
      quick();
      ctx2.onState();
    } });
    const wSl = slider({ label: "Ширина видимой полосы ±", min: 2, max: 30, step: 0.5, value: st.w, show: (v) => fmt(v, 1) + "°", onInput: (v) => {
      st.w = v;
      quick();
      ctx2.onState();
    } });
    const exSl = slider({ label: "Выдержка", min: -3, max: 3, step: 0.05, value: st.ex, show: (v) => "×" + fmt(Math.pow(10, v), 2), onInput: (v) => {
      st.ex = v;
      paint();
      ctx2.onState();
    } });
    const fovSl = slider({ label: "Поле зрения", min: 30, max: 160, step: 1, value: st.fov, show: (v) => fmt(v, 0) + "°", onInput: (v) => {
      st.fov = v;
      quick();
      ctx2.onState();
    } });
    const pjSeg = seg([["eq", "всё небо"], ["persp", "вперёд"]], st.pj, (v) => {
      st.pj = v;
      fovSl.hidden = v !== "persp";
      redraw();
      ctx2.onState();
    });
    const seedBtn = h("button", { class: "btn small", onclick: () => {
      st.seed = (st.seed * 7919 + 13) % 1e5;
      riddle = null;
      redraw();
      ctx2.onState();
    } }, "⟳ другое небо");
    const riddleBtn = h("button", { class: "btn", onclick: () => newRiddle() }, "? Загадка: скорость и расстояние");
    L.left.append(
      h("h2", null, "Небо"),
      h("p", { class: "lede" }, "Красный свет медленнее фиолетового и приходит от более раннего положения звезды. Движущаяся вбок звезда растягивается в спектр — цветовой след; его угол измеряет её скорость."),
      presetBox,
      nSl,
      vsSl,
      hbSl,
      parChk,
      rvSl,
      bgSl,
      aSl,
      wSl,
      exSl,
      h("div", { class: "row" }, pjSeg, seedBtn),
      fovSl,
      h("h3", null, "Загадка"),
      riddleBtn
    );
    L.note.textContent = "Щёлкните по звезде или полосе — справа её паспорт. Положения и цвета вычислены; яркости — модель (спектр × якобиан / r²).";
    function syncUi() {
      nSl.set(st.n);
      vsSl.set(st.vs);
      hbSl.set(st.hb);
      rvSl.set(st.rv);
      bgSl.set(st.bg);
      bgSl.hidden = !st.rv;
      parChk.set(st.par);
      aSl.set(st.a);
      wSl.set(st.w);
      exSl.set(st.ex);
      pjSeg.set(st.pj);
      fovSl.set(st.fov);
      fovSl.hidden = st.pj !== "persp";
      for (const b of presetBox.children) b.classList.toggle("on", b.dataset.p === st.pr);
    }
    function geometry() {
      const r = canvas.getBoundingClientRect();
      const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
      let w = W, hgt = H;
      if (st.pj === "eq") {
        if (W / H > 2) w = H * 2;
        else hgt = W / 2;
      }
      return { W, H, w: Math.round(w), h: Math.round(hgt), ox: Math.round((W - w) / 2), oy: Math.round((H - hgt) / 2) };
    }
    function sourcesHere() {
      const key = [st.n, st.vs, st.hb, st.par, st.seed, st.rv].join("|");
      if (key !== localKey) {
        localSources = makeSky({ stars: st.n, rMin: 3, rMax: 60, vSpread: st.vs, bodies: st.hb, parallel: st.par, seed: st.seed, reversed: st.rv });
        localKey = key;
      }
      return localSources;
    }
    function threadsOf(src, shiftT = 0, nSamples = 48) {
      let s = boostSources([src], st.a * DEG, [0, 0, 1])[0];
      if (shiftT) s = { ...s, X0: [s.X0[0] - shiftT, s.X0[1], s.X0[2], s.X0[3]] };
      return traceSky([s], samples(st.w * DEG, nSamples));
    }
    function paint() {
      if (!frame2 || !view) return;
      const { W, H, ox, oy } = view, w = frame2.w, hh = frame2.h;
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
      const g2 = canvas.getContext("2d");
      drawSky(g2, W, H, ox, oy, w, hh);
    }
    function drawSky(g2, W, H, ox, oy, w, hh) {
      const T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      if (!img || img.width !== w || img.height !== hh) img = new ImageData(w, hh);
      tonemap(frame2.img, img.data, Math.pow(10, st.ex), frame2.neg, frame2.neg ? st.bg : 0);
      if (T.draft) {
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          const m = Math.max(d[i], d[i + 1], d[i + 2]) / 255;
          if (m <= 0) {
            d[i] = 251;
            d[i + 1] = 249;
            d[i + 2] = 242;
            continue;
          }
          const k = Math.min(1, m * 1.3);
          for (let c = 0; c < 3; c++) d[i + c] = [251, 249, 242][c] * (1 - k) + d[i + c] / m * 0.8 * k;
        }
      }
      if (g2.putImageData && !g2.out) g2.putImageData(img, ox, oy);
      else {
        const tmp = document.createElement("canvas");
        tmp.width = w;
        tmp.height = hh;
        tmp.getContext("2d").putImageData(img, 0, 0);
        g2.drawImage(tmp, ox, oy, w, hh);
      }
      g2.strokeStyle = T.grid;
      g2.lineWidth = 1;
      g2.globalAlpha = 0.35;
      if (st.pj === "eq") {
        g2.beginPath();
        for (let k = 0; k <= 12; k++) {
          const x = ox + w * k / 12;
          g2.moveTo(x, oy);
          g2.lineTo(x, oy + hh);
        }
        for (let k = 0; k <= 6; k++) {
          const y = oy + hh * k / 6;
          g2.moveTo(ox, y);
          g2.lineTo(ox + w, y);
        }
        g2.stroke();
        g2.globalAlpha = 1;
        g2.fillStyle = T.dim;
        g2.font = "12px Spectral, serif";
        g2.fillText("вперёд", ox + w / 2 + 4, oy + hh / 2 - 4);
        g2.fillText("назад", ox + 4, oy + hh / 2 - 4);
      }
      g2.globalAlpha = 1;
      const ring = (src, col, shift = 0) => {
        for (const th of threadsOf(src, shift)) {
          const pts = th.pts.map((p) => project(p.e.dir, st.pj, w, hh, st.fov * DEG)).filter(Boolean);
          if (!pts.length) continue;
          let cx = 0, cy = 0;
          for (const P of pts) {
            cx += P[0];
            cy += P[1];
          }
          cx /= pts.length;
          cy /= pts.length;
          let rad = 9;
          for (const P of pts) rad = Math.max(rad, Math.hypot(P[0] - cx, P[1] - cy) + 6);
          g2.strokeStyle = col;
          g2.lineWidth = 1.5;
          g2.beginPath();
          g2.arc(ox + cx, oy + cy, Math.min(rad, 60), 0, 2 * Math.PI);
          g2.stroke();
        }
      };
      if (picked) ring(picked, T.accent);
      if (riddle) {
        ring(riddle.src, T.accent);
        for (const th of threadsOf(riddle.src, RIDDLE_DT)) {
          g2.strokeStyle = T.ok;
          g2.lineWidth = 2;
          g2.beginPath();
          th.pts.forEach((p, i) => {
            const P = project(p.e.dir, st.pj, w, hh, st.fov * DEG);
            if (!P) return;
            if (i) g2.lineTo(ox + P[0], oy + P[1]);
            else g2.moveTo(ox + P[0], oy + P[1]);
          });
          g2.stroke();
        }
      }
    }
    canvas.addEventListener("pointerdown", (e) => {
      if (!frame2 || !view) return;
      const r = canvas.getBoundingClientRect();
      const px = e.clientX - r.left - view.ox, py = e.clientY - r.top - view.oy;
      let best = -1, bd = 12;
      const xy = frame2.pickXY;
      for (let i = 0; i < frame2.pickId.length; i++) {
        const d = Math.hypot(xy[2 * i] - px, xy[2 * i + 1] - py);
        if (d < bd) {
          bd = d;
          best = frame2.pickId[i];
        }
      }
      picked = best >= 0 ? sourcesHere().find((s) => s.id === best) || null : null;
      paint();
      passport();
    });
    function trailStats(src, shift = 0) {
      const th = threadsOf(src, shift)[0];
      if (!th || th.pts.length < 2) return null;
      const a = th.pts[0], b = th.pts[th.pts.length - 1];
      const ang = Math.acos(Math.max(-1, Math.min(1, a.e.dir[0] * b.e.dir[0] + a.e.dir[1] * b.e.dir[1] + a.e.dir[2] * b.e.dir[2])));
      const mid = th.pts[Math.floor(th.pts.length / 2)].e.dir;
      return { ang, mid, vr: a.sm.v, vv: b.sm.v };
    }
    function newRiddle() {
      if (st.a) {
        st.a = 0;
        aSl.set(0);
      }
      const R = rng((Date.now() & 65535) + st.seed);
      const cands = sourcesHere().filter((s) => s.kind === "star" && s.r < 30 && s.vt > 0.05 && s.vt < 0.6);
      if (!cands.length) {
        toast("На этом небе нет подходящей звезды — возьмите другое небо");
        return;
      }
      const src = cands[Math.floor(R() * cands.length)];
      const now = trailStats(src), later = trailStats(src, RIDDLE_DT);
      if (!now || !later) {
        newRiddle();
        return;
      }
      const shift = Math.acos(Math.max(-1, Math.min(1, now.mid[0] * later.mid[0] + now.mid[1] * later.mid[1] + now.mid[2] * later.mid[2])));
      riddle = { src, now, shift, answered: null };
      picked = null;
      paint();
      passport();
      request();
    }
    function riddlePanel() {
      const r = riddle, vEst = transverseSpeedFromTrail(r.now.ang, r.now.vr, r.now.vv);
      const inV = h("input", { type: "text", placeholder: "v⊥", style: { width: "90px" } }), inR = h("input", { type: "text", placeholder: "r", style: { width: "90px" } });
      const verdict = h("p", { class: "explain" }), how = h(
        "div",
        { class: "explain", hidden: true },
        h("p", null, `v⊥ = α/(1/v_кр − 1/v_фиол) = ${fmt(r.now.ang, 5)}/(${fmt(1 / r.now.vr, 3)} − ${fmt(1 / r.now.vv, 3)}) = ${fmt(vEst, 3)}.`),
        h("p", null, `За ${RIDDLE_DT} лет звезда сместилась на угол δ ≈ v⊥·Δt/r, откуда r ≈ v⊥·Δt/δ = ${fmt(vEst, 3)}·${RIDDLE_DT}/${fmt(r.shift, 4)} = ${fmt(vEst * RIDDLE_DT / r.shift, 2)}.`),
        h("p", null, `Истинные значения: v⊥ = ${fmt(r.src.vt, 3)}, r = ${fmt(r.src.r, 2)} (малые расхождения — от лучевой скорости звезды и малых углов).`)
      );
      const num = (inp) => parseFloat(inp.value.replace(",", "."));
      const check2 = () => {
        const v = num(inV), rr = num(inR);
        const okV = Math.abs(v - r.src.vt) <= 0.06 * r.src.vt, okR = Math.abs(rr - r.src.r) <= 0.1 * r.src.r;
        verdict.textContent = (okV ? "Скорость верна. " : "Скорость неверна. ") + (isFinite(rr) ? okR ? "Расстояние верно." : "Расстояние неверно." : "");
        verdict.style.color = okV && (!isFinite(rr) || okR) ? "var(--ok)" : "var(--warn)";
      };
      return [
        h("h3", null, "Загадка"),
        h("p", { class: "explain" }, "Обведённая звезда оставила цветовой след; зелёная линия — тот же след через " + RIDDLE_DT + " лет. Найдите её поперечную скорость и расстояние."),
        facts([
          ["длина следа α", fmt(r.now.ang / DEG, 3) + "°"],
          ["красный край", "v = " + fmt(r.now.vr, 3)],
          ["фиолетовый край", "v = " + fmt(r.now.vv, 3)],
          ["смещение за " + RIDDLE_DT + " лет δ", fmt(r.shift / DEG, 3) + "°"]
        ]),
        h("div", { class: "row" }, inV, inR, h("button", { class: "btn small", onclick: check2 }, "проверить")),
        verdict,
        h("button", { class: "btn small", onclick: () => {
          how.hidden = !how.hidden;
        } }, "решение"),
        how,
        h("p", { class: "model" }, "Допуск: 6 % для скорости, 10 % для расстояния.")
      ];
    }
    function srcPassport(src) {
      const th = threadsOf(src);
      const imgs = th.length;
      const kids = [h("h3", null, src.kind === "body" ? "Ортогональное тело (Hurtler)" : src.kind === "rev" ? "Обращённая звезда №" + (src.id - 19999) : "Звезда №" + (src.id + 1))];
      const rows = [["изображений", String(imgs)]];
      if (src.kind === "rev") {
        rows.push(["расстояние", fmt(src.r, 2) + " св. г."], ["поперечная скорость", fmt(src.vt, 3), "ortho"], ["стрела времени", "обратная нашей"]);
      } else if (src.kind === "star") {
        rows.push(["расстояние", fmt(src.r, 2) + " св. г."], ["поперечная скорость", fmt(src.vt, 3), "ortho"]);
        if (th[0] && th[0].pts.length > 1 && st.a === 0) {
          const p0 = th[0].pts[0], p1 = th[0].pts[th[0].pts.length - 1];
          const ang = Math.acos(Math.max(-1, Math.min(1, p0.e.dir[0] * p1.e.dir[0] + p0.e.dir[1] * p1.e.dir[1] + p0.e.dir[2] * p1.e.dir[2])));
          rows.push(["длина следа", fmt(ang / DEG, 3) + "°"], ["скорость по следу", fmt(transverseSpeedFromTrail(ang, p0.sm.v, p1.sm.v), 3)]);
        }
      } else {
        rows.push(
          ["ближайшее расстояние", fmt(src.dist, 2)],
          ["наше время его жизни", "t₀ = " + fmt(src.t0, 2)],
          ["тёмный центр: не доходят v <", fmt(src.dist / Math.abs(src.t0), 3)]
        );
      }
      kids.push(facts(rows));
      for (const [k, t] of th.entries()) {
        const a = t.pts[0], b = t.pts[t.pts.length - 1];
        kids.push(h(
          "p",
          { class: "explain" },
          imgs > 1 ? `Изображение ${k + 1}: ` : "",
          h("span", { style: { color: cssOfNm(a.sm.nm) } }, "■"),
          src.kind === "rev" ? ` свет будет поглощён при t = +${fmt(a.e.t, 2)}, ` : ` свет испущен при t = ${fmt(a.e.t, 2)}, `,
          h("span", { style: { color: cssOfNm(b.sm.nm) } }, "■"),
          ` при t = ${src.kind === "rev" ? "+" : ""}${fmt(b.e.t, 2)}`
        ));
      }
      kids.push(miniDiagram(src, th));
      if (src.kind === "rev") kids.push(
        h("p", { class: "explain" }, "Стрела времени этой звезды противоположна нашей: свет она испускает в своё будущее — в наше прошлое. Поэтому с нами её связывают события на нашем будущем конусе. По нашей стреле не она светит нам, а наш приёмник испускает свет, который она поглотит: на подсвеченном небе она видна провалом в том цвете, который отдаёт приёмник."),
        h("p", { class: "explain" }, "Её цветовой след показывает не прошлое, а будущее: красный (медленный) конец — место, где звезда будет позже всего, и след вытянут вперёд по её движению. У Игана на этом построена связь с будущим: камеры, глядящие на обращённые звёзды, принимают свет из будущего.")
      );
      if (src.kind === "body") kids.push(h("p", { class: "explain" }, "Его мировая линия перпендикулярна нашей оси времени: вся его история уместилась в одно наше мгновение t₀. До нас доходят только цвета, достаточно быстрые, чтобы покрыть расстояние за |t₀|; медленные застревают — отсюда тёмная середина. Справа и слева от неё изображения зеркальны."));
      else if (st.a === 0) kids.push(h("p", { class: "explain" }, "Угол между красным и фиолетовым концами α ≈ v⊥·(1/v_кр − 1/v_фиол) — от расстояния не зависит. Так в ортогональном мире меряют скорости звёзд, не зная расстояний."));
      return kids;
    }
    function miniDiagram(src0, th) {
      const src = boostSources([src0], st.a * DEG, [0, 0, 1])[0];
      const c = h("canvas", { width: 600, height: 360, style: { width: "100%", height: "180px", border: "1px solid var(--line)", borderRadius: "8px", background: "var(--board)" } });
      const g2 = c.getContext("2d"), T = themeColors();
      const U = src.U, sp = Math.hypot(U[1], U[2], U[3]) || 1, n = [U[1] / sp, U[2] / sp, U[3] / sp];
      const evs = th.flatMap((t) => t.pts);
      let t0 = -1, t1 = 1, u0 = -1, u1 = 1;
      const pr = (X2) => [X2[0], X2[1] * n[0] + X2[2] * n[1] + X2[3] * n[2]];
      for (const p of evs) {
        const [t, u] = pr([p.e.t, p.e.x, p.e.y, p.e.z]);
        t0 = Math.min(t0, t);
        t1 = Math.max(t1, t);
        u0 = Math.min(u0, u);
        u1 = Math.max(u1, u);
      }
      const [ts, us] = pr(src.X0);
      t0 = Math.min(t0, ts);
      t1 = Math.max(t1, ts);
      u0 = Math.min(u0, us);
      u1 = Math.max(u1, us);
      const pad = 0.15, sx = 600 / ((u1 - u0) * (1 + 2 * pad) || 1), sy = 360 / ((t1 - t0) * (1 + 2 * pad) || 1), s = Math.min(sx, sy);
      const cxp = 300 - (u0 + u1) / 2 * s, cyp = 180 + (t0 + t1) / 2 * s;
      const X = (u) => cxp + u * s, Y = (t) => cyp - t * s;
      g2.strokeStyle = T.axis;
      g2.beginPath();
      g2.moveTo(0, Y(0));
      g2.lineTo(600, Y(0));
      g2.moveTo(X(0), 0);
      g2.lineTo(X(0), 360);
      g2.stroke();
      g2.strokeStyle = T.ortho;
      g2.lineWidth = 3;
      g2.beginPath();
      for (let k = -1; k <= 1; k += 2) {
        const L2 = 1e4;
        const a = pr([src.X0[0] + U[0] * L2 * k, src.X0[1] + U[1] * L2 * k, src.X0[2] + U[2] * L2 * k, src.X0[3] + U[3] * L2 * k]);
        if (k < 0) g2.moveTo(X(a[1]), Y(a[0]));
        else g2.lineTo(X(a[1]), Y(a[0]));
      }
      g2.stroke();
      for (const p of evs) {
        const [t, u] = pr([p.e.t, p.e.x, p.e.y, p.e.z]);
        g2.fillStyle = cssOfNm(p.sm.nm);
        g2.beginPath();
        g2.arc(X(u), Y(t), 5, 0, 2 * Math.PI);
        g2.fill();
        g2.strokeStyle = cssOfNm(p.sm.nm, 0.25);
        g2.lineWidth = 1;
        g2.beginPath();
        g2.moveTo(X(u), Y(t));
        g2.lineTo(X(0), Y(0));
        g2.stroke();
      }
      g2.fillStyle = T.ink;
      g2.beginPath();
      g2.arc(X(0), Y(0), 6, 0, 2 * Math.PI);
      g2.fill();
      g2.font = "22px Spectral, serif";
      g2.fillText("наблюдатель", X(0) + 10, Y(0) - 10);
      return h("div", null, c, h("div", { class: "lede" }, "Мировая линия источника в проекции на плоскость (t, направление его движения): цветные точки — события испускания, лучи к наблюдателю."));
    }
    function passport() {
      const S2 = frame2 ? frame2.stats : { sources: 0, threads: 0, doubles: 0, vRed: 0, vViolet: 0 };
      const kids = [
        h("h2", null, "Паспорт неба"),
        facts([
          ["источников", String(S2.sources)],
          ["нитей-изображений", String(S2.threads)],
          ["источников с двумя изображениями", String(S2.doubles)],
          S2.reversed ? ["изображений обращённых", String(S2.reversed)] : null,
          ["скорость наблюдателя", fmt(Math.tan(st.a * DEG), 3), "ortho"],
          ["красный край", "v = " + fmt(S2.vRed, 3)],
          ["фиолетовый край", "v = " + fmt(S2.vViolet, 3)],
          ["счёт", workerFailed ? "на странице" : "в рабочем потоке"]
        ])
      ];
      if (riddle) kids.push(...riddlePanel());
      else if (picked) kids.push(...srcPassport(picked));
      else kids.push(h(
        "div",
        { class: "explain" },
        h("p", null, st.a > 0 ? "Наблюдатель летит вперёд (к центру кадра). Переход в его отсчёт — поворот всей сцены в четырёхмерном евклидовом пространстве: аберрация и доплер получаются сами, без отдельных формул. При большой скорости источники позади начинают давать второе изображение, а цвета перестраиваются." : "Каждая звезда — не точка, а короткий спектр: красный конец там, где звезда была давно, фиолетовый — где недавно."),
        st.rv ? h("p", null, "Тёмные провалы на подсвеченном небе — обращённые звёзды: их стрела времени противоположна нашей, и связь с ними идёт через наше будущее. Цвет провала — дополнительный к тому, что они поглощают.") : null,
        st.hb ? h("p", null, "Яркие зеркальные полосы — ортогональные тела. У Игана это Hurtlers: камни, летящие относительно нас с бесконечной скоростью.") : null,
        h("p", { class: "model" }, "Модель яркости: спектр излучения sin²2φ × якобиан ds/dT (сколько собственного времени источника приходит в единицу нашего: приближающиеся ярче, на слиянии изображений — каустика) / r². Положения, цвета и число изображений — расчёт.")
      ));
      L.right.replaceChildren(...kids);
    }
    return {
      id: "sky",
      title: "Небо",
      hint: "Цветовые следы и ортогональные тела",
      el: L.el,
      activate() {
        syncUi();
        redraw();
      },
      redraw() {
        if (!L.el.hidden) redraw();
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF6, s);
        if (!["eq", "persp"].includes(st.pj)) st.pj = "eq";
        picked = null;
        riddle = null;
        syncUi();
      },
      exportCanvas: () => canvas,
      exportSvg(SvgContext2) {
        if (!frame2 || !view) return null;
        const s = new SvgContext2(view.W, view.H);
        drawSky(s, view.W, view.H, view.ox, view.oy, frame2.w, frame2.h);
        return s.toString();
      },
      _debug: { riddle: () => riddle, newRiddle }
    };
  }

  // src/core/momentum.js
  function decay(sigma, M2, m1, m2) {
    const E1 = (M2 * M2 + m1 * m1 - m2 * m2) / (2 * M2);
    const E2 = M2 - E1;
    const p2 = sigma > 0 ? m1 * m1 - E1 * E1 : E1 * E1 - m1 * m1;
    let reason = null;
    if (sigma > 0) {
      if (m1 + m2 < M2 - 1e-12) reason = "sum";
      else if (Math.abs(m1 - m2) > M2 + 1e-12) reason = "diff";
      else if (E1 <= 0 || E2 <= 0) reason = "reversed";
    } else if (M2 < m1 + m2 - 1e-12) reason = "sum";
    const possible = !reason && p2 >= -1e-12;
    const p = possible ? Math.sqrt(Math.max(0, p2)) : NaN;
    const v1 = possible ? p / E1 : NaN, v2 = possible ? p / E2 : NaN;
    return {
      possible,
      reason,
      E1,
      E2,
      p,
      v1,
      v2,
      P1: possible ? [p, E1] : null,
      P2: possible ? [-p, E2] : null
    };
  }
  function emission(sigma, M2, m, mu) {
    const d = decay(sigma, M2, m, mu);
    if (!d.possible) return { ...d };
    const phiGamma = sigma > 0 ? Math.acos(Math.max(-1, Math.min(1, d.E2 / mu))) : NaN;
    const K = sigma > 0 ? m - d.E1 : d.E1 - m;
    return { ...d, phiGamma, emitterSpeed: d.v1, emitterK: K };
  }
  function decayWithPhoton(M2, m1, m2, mu, phiG) {
    const Pg = [-mu * Math.sin(phiG), mu * Math.cos(phiG)];
    const Rv = [0 - Pg[0], M2 - Pg[1]];
    const Mr = Math.hypot(Rv[0], Rv[1]);
    if (Rv[1] <= 0) return { possible: false, reason: "reversed", Pg, Mr };
    const d = decay(1, Mr, m1, m2);
    if (!d.possible) return { possible: false, reason: d.reason, Pg, Mr };
    const ang = Math.atan2(Rv[0], Rv[1]);
    const rot = ([p, E]) => [p * Math.cos(ang) + E * Math.sin(ang), -p * Math.sin(ang) + E * Math.cos(ang)];
    return { possible: true, Pg, Mr, P1: rot(d.P1), P2: rot(d.P2) };
  }
  function scatter(mu, m, phi, chi) {
    const A = mu * (mu * Math.cos(phi) + m), B = mu * mu * Math.sin(phi) * Math.cos(chi), K = mu * (mu + m * Math.cos(phi));
    const R = Math.hypot(A, B), del = Math.atan2(B, A);
    const sols = [];
    if (Math.abs(K) <= R) {
      const c = Math.acos(Math.max(-1, Math.min(1, K / R)));
      for (const ph of [del + c, del - c]) {
        if (ph <= 1e-9 || ph >= Math.PI / 2 - 1e-9) continue;
        const Pg = [mu * Math.cos(ph), mu * Math.sin(ph) * Math.cos(chi), mu * Math.sin(ph) * Math.sin(chi)];
        const Pm = [mu * Math.cos(phi) + m - Pg[0], mu * Math.sin(phi) - Pg[1], -Pg[2]];
        if (Pm[0] <= 0) continue;
        if (sols.some((s) => Math.abs(s.phi - ph) < 1e-9)) continue;
        sols.push({ phi: ph, Pg, Pm, vm: Math.hypot(Pm[1], Pm[2]) / Pm[0] });
      }
    }
    return sols;
  }
  function wellTrajectory(sigma, { V0 = 1, w = 1, gamma: gamma2 = 0.1, x0 = 0.3, v0 = 0, T = 60, dt = 0.01 } = {}) {
    const acc = (x2, v2) => -(V0 * x2 / (w * w)) * Math.exp(-x2 * x2 / (2 * w * w)) + (sigma > 0 ? 1 : -1) * gamma2 * v2;
    const xs = [], vs = [], ts = [];
    let x = x0, v = v0;
    let escaped = -1;
    for (let i = 0, n = Math.round(T / dt); i <= n; i++) {
      ts.push(i * dt);
      xs.push(x);
      vs.push(v);
      const E = 0.5 * v * v - V0 * Math.exp(-x * x / (2 * w * w));
      if (escaped < 0 && E > 0) escaped = i * dt;
      const k1x = v, k1v = acc(x, v);
      const k2x = v + k1v * dt / 2, k2v = acc(x + k1x * dt / 2, v + k1v * dt / 2);
      const k3x = v + k2v * dt / 2, k3v = acc(x + k2x * dt / 2, v + k2v * dt / 2);
      const k4x = v + k3v * dt, k4v = acc(x + k3x * dt, v + k3v * dt);
      x += dt * (k1x + 2 * k2x + 2 * k3x + k4x) / 6;
      v += dt * (k1v + 2 * k2v + 2 * k3v + k4v) / 6;
      if (Math.abs(x) > 50) break;
    }
    return { ts, xs, vs, escaped };
  }

  // src/ui/modes/collide.js
  var DEF7 = { sub: "emit", M: 1.15, m: 1, m1: 0.6, m2: 0.7, mu: 0.8, pg: 40, ph: 50, chi: 60, sm: 0.6 };
  function createCollide(ctx2) {
    const L = instrument("collide");
    let st = { ...DEF7 };
    const canvas = canvasIn(L.stage);
    const redraw = rafThrottle(() => {
      draw();
      passport();
    });
    let svgOver = null;
    let sceneRaf = 0;
    const subSeg = seg([["emit", "испускание"], ["decay", "распад"], ["bound", "пара и фотон"], ["scatter", "рассеяние"], ["well", "яма"]], st.sub, (v) => {
      st.sub = v;
      const k = { emit: 0, decay: 0, bound: 1, scatter: 0 }[v];
      if (k !== void 0) Object.assign(st, PRE[v][k][1]);
      sync();
      redraw();
      ctx2.onState();
    });
    const mk = (key, label2, min, max, stp, show) => slider({ label: label2, min, max, step: stp, value: st[key], show: show || ((v) => fmt(v, 2)), onInput: (v) => {
      st[key] = v;
      redraw();
      ctx2.onState();
    } });
    const sl = {
      M: mk("M", "Масса до (M)", 0.2, 2.5, 0.01),
      m: mk("m", "Масса излучателя после (m)", 0.2, 2.5, 0.01),
      m1: mk("m1", "Масса продукта 1 (m₁)", 0.05, 2, 0.01),
      m2: mk("m2", "Масса продукта 2 (m₂)", 0.05, 2, 0.01),
      mu: mk("mu", "Масса фотона (μ)", 0.05, 2, 0.01),
      pg: mk("pg", "Угол фотона φ_γ", 1, 89, 0.5, (v) => fmt(v, 1) + "°"),
      ph: mk("ph", "Угол налетающего фотона φ", 1, 89, 0.5, (v) => fmt(v, 1) + "°"),
      chi: mk("chi", "Отклонение фотона χ", 0, 180, 0.5, (v) => fmt(v, 1) + "°"),
      sm: mk("sm", "Масса частицы вещества (m)", 0.1, 3, 0.01)
    };
    const USE = { emit: ["M", "m", "mu"], decay: ["M", "m1", "m2"], bound: ["M", "m1", "m2", "mu", "pg"], scatter: ["mu", "sm", "ph", "chi"], well: [] };
    const presetBox = h("div", { class: "presets" });
    L.left.append(
      h("h2", null, "Удары и распады"),
      h("p", { class: "lede" }, "Вектор энергии-импульса тела — стрелка длины m вдоль его мировой линии: E = m cos θ, p = m sin θ. Законы сохранения — замыкание многоугольника стрелок. В евклидовой геометрии это обычные треугольники."),
      subSeg,
      ...Object.values(sl),
      h("h3", null, "Готовые случаи"),
      presetBox
    );
    const PRE = {
      emit: [["Излучение разгоняет", { M: 1, m: 1, mu: 0.8 }], ["Возбуждённая частица", { M: 1.2, m: 1, mu: 0.6 }]],
      decay: [["Возможен у них, невозможен у нас", { M: 1, m1: 0.6, m2: 0.7 }], ["Возможен у нас, невозможен у них", { M: 1, m1: 0.3, m2: 0.4 }], ["На грани", { M: 1, m1: 0.5, m2: 0.5 }]],
      bound: [["Слишком лёгкий фотон не помогает", { M: 1.15, m1: 0.5, m2: 0.5, mu: 0.1, pg: 40 }], ["Свет освобождает", { M: 1.15, m1: 0.5, m2: 0.5, mu: 0.6, pg: 40 }]],
      scatter: [["Фотон тяжелее частицы", { mu: 1, sm: 0.6, ph: 50 }], ["Фотон легче частицы", { mu: 0.5, sm: 2, ph: 50 }]],
      well: []
    };
    function sync() {
      subSeg.set(st.sub);
      for (const [k, el] of Object.entries(sl)) {
        el.hidden = !USE[st.sub].includes(k);
        el.set(st[k]);
      }
      presetBox.replaceChildren(...PRE[st.sub].map(([t, p]) => h("button", { onclick: () => {
        Object.assign(st, p);
        sync();
        redraw();
        ctx2.onState();
      } }, t)));
    }
    function fit() {
      const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      const g2 = svgOver || canvas.getContext("2d");
      g2.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { g: g2, W, H };
    }
    function arrow2(g2, x0, y0, x1, y1, col, w = 2.5, label2 = "") {
      g2.strokeStyle = col;
      g2.fillStyle = col;
      g2.lineWidth = w;
      g2.beginPath();
      g2.moveTo(x0, y0);
      g2.lineTo(x1, y1);
      g2.stroke();
      const a = Math.atan2(y1 - y0, x1 - x0), L2 = 10;
      g2.beginPath();
      g2.moveTo(x1, y1);
      g2.lineTo(x1 - L2 * Math.cos(a - 0.35), y1 - L2 * Math.sin(a - 0.35));
      g2.lineTo(x1 - L2 * Math.cos(a + 0.35), y1 - L2 * Math.sin(a + 0.35));
      g2.closePath();
      g2.fill();
      if (label2) {
        g2.font = "14px Spectral, serif";
        g2.fillText(label2, (x0 + x1) / 2 + 8, (y0 + y1) / 2);
      }
    }
    function polygon(g2, box, vecs, total, T, world, title) {
      const { x, y, w, h: hh } = box;
      let maxE = total[1], minP = 0, maxP = 0, cur = [0, 0];
      for (const v of vecs) {
        cur = [cur[0] + v.P[0], cur[1] + v.P[1]];
        minP = Math.min(minP, cur[0]);
        maxP = Math.max(maxP, cur[0]);
        maxE = Math.max(maxE, cur[1]);
      }
      const s = Math.min((hh - 60) / (maxE * 1.15 || 1), (w - 40) / ((maxP - minP) * 1.4 + 0.6));
      const ox = x + w / 2 - (minP + maxP) / 2 * s, oy = y + hh - 30;
      const X = (p) => ox + p * s, Y = (e) => oy - e * s;
      g2.fillStyle = T.dim;
      g2.font = "13px Spectral SC, Spectral, serif";
      g2.fillText(title, x + 8, y + 18);
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.moveTo(x + 10, oy);
      g2.lineTo(x + w - 10, oy);
      g2.moveTo(ox, oy + 10);
      g2.lineTo(ox, y + 26);
      g2.stroke();
      g2.fillStyle = T.dim;
      g2.font = "italic 13px Spectral, serif";
      g2.fillText("p", x + w - 20, oy - 4);
      g2.fillText("E", ox + 4, y + 34);
      const col = world > 0 ? T.ortho : T.ours;
      arrow2(g2, X(0), Y(0), X(total[0]), Y(total[1]), T.dim, 1.6, "M");
      cur = [0, 0];
      for (const v of vecs) {
        const a = [cur[0], cur[1]], b = [cur[0] + v.P[0], cur[1] + v.P[1]];
        g2.setLineDash([2, 4]);
        g2.strokeStyle = v.col || col;
        g2.lineWidth = 0.8;
        g2.beginPath();
        if (world > 0) g2.arc(X(a[0]), Y(a[1]), v.m * s, -Math.PI, 0);
        else for (let k = -40; k <= 40; k++) {
          const u = k / 20, px = X(a[0] + v.m * Math.sinh(u)), py = Y(a[1] + v.m * Math.cosh(u));
          if (k === -40) g2.moveTo(px, py);
          else g2.lineTo(px, py);
        }
        g2.stroke();
        g2.setLineDash([]);
        arrow2(g2, X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), v.col || col, 3, v.label);
        cur = b;
      }
    }
    const STRIP = 110;
    function draw() {
      const { g: g2, W, H: Hfull } = fit(), T = themeColors();
      const H = st.sub === "well" ? Hfull : Hfull - STRIP;
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, Hfull);
      const b = band(10 * DEG);
      const photonCol = (phi) => isVisible(phi, b) ? cssOfNm(nmOfPhi(phi, b)) : T.ink;
      if (st.sub === "emit") {
        const e = emission(1, st.M, st.m, st.mu);
        if (e.possible) polygon(g2, { x: 0, y: 0, w: W * 0.55, h: H }, [{ P: e.P1, m: st.m, label: "излучатель" }, { P: e.P2, m: st.mu, label: "фотон", col: photonCol(e.phiGamma) }], [0, st.M], T, 1, "Ортогональный мир");
        else msg(g2, 0, 0, W * 0.55, H, T, "Испускание невозможно: " + reasonText(e.reason, 1));
        const o = emission(-1, st.M, st.m, st.mu);
        if (o.possible) polygon(g2, { x: W * 0.55, y: 0, w: W * 0.45, h: H }, [{ P: o.P1, m: st.m, label: "излучатель" }, { P: o.P2, m: st.mu, label: "частица μ" }], [0, st.M], T, -1, "Наш мир (для сравнения)");
        else msg(g2, W * 0.55, 0, W * 0.45, H, T, "У нас невозможно: " + reasonText(o.reason, -1));
      } else if (st.sub === "decay") {
        for (const [k, wd] of [[0, 1], [1, -1]]) {
          const d = decay(wd, st.M, st.m1, st.m2), box = { x: k * W / 2, y: 0, w: W / 2, h: H };
          if (d.possible) polygon(g2, box, [{ P: d.P1, m: st.m1, label: "m₁" }, { P: d.P2, m: st.m2, label: "m₂" }], [0, st.M], T, wd, wd > 0 ? "Ортогональный мир" : "Наш мир");
          else msg(g2, box.x, 0, box.w, H, T, (wd > 0 ? "Ортогональный: " : "Наш: ") + reasonText(d.reason, wd));
        }
        g2.strokeStyle = T.line;
        g2.beginPath();
        g2.moveTo(W / 2, 10);
        g2.lineTo(W / 2, H - 10);
        g2.stroke();
      } else if (st.sub === "bound") {
        const two = decay(1, st.M, st.m1, st.m2);
        const t = decayWithPhoton(st.M, st.m1, st.m2, st.mu, st.pg * DEG);
        const box1 = { x: 0, y: 0, w: W / 2, h: H }, box2 = { x: W / 2, y: 0, w: W / 2, h: H };
        if (two.possible) polygon(g2, box1, [{ P: two.P1, m: st.m1, label: "m₁" }, { P: two.P2, m: st.m2, label: "m₂" }], [0, st.M], T, 1, "Распад на две части");
        else msg(g2, 0, 0, W / 2, H, T, "На две части не распадается: " + reasonText(two.reason, 1));
        if (t.possible) polygon(g2, box2, [{ P: t.Pg, m: st.mu, label: "фотон", col: photonCol(st.pg * DEG) }, { P: t.P1, m: st.m1, label: "m₁" }, { P: t.P2, m: st.m2, label: "m₂" }], [0, st.M], T, 1, "С испусканием фотона");
        else msg(g2, W / 2, 0, W / 2, H, T, "С фотоном такого цвета невозможно: " + reasonText(t.reason, 1));
        g2.strokeStyle = T.line;
        g2.beginPath();
        g2.moveTo(W / 2, 10);
        g2.lineTo(W / 2, H - 10);
        g2.stroke();
      } else if (st.sub === "scatter") drawScatter(g2, W, H, T, photonCol);
      else drawWell(g2, W, H, T);
      if (st.sub !== "well") drawScene(g2, 0, H, W, Hfull - H, T, photonCol);
    }
    const vel = (P) => P.length === 2 ? [P[0] / P[1], 0] : [P[1] / P[0], P[2] / P[0]];
    function sceneObjects(photonCol, T) {
      const b = { before: [], after: [], note: "" };
      const body = (P, m, col, label2) => ({ v: vel(P), m, col, label: label2 });
      if (st.sub === "emit") {
        const e = emission(1, st.M, st.m, st.mu);
        b.before.push({ v: [0, 0], m: st.M, col: T.ortho, label: "M" });
        if (e.possible) b.after.push(body(e.P1, st.m, T.ortho, "излучатель"), { ...body(e.P2, st.mu, photonCol(e.phiGamma), "фотон"), photon: true });
        else b.note = "испускания нет";
      } else if (st.sub === "decay") {
        const d = decay(1, st.M, st.m1, st.m2);
        b.before.push({ v: [0, 0], m: st.M, col: T.ortho, label: "M" });
        if (d.possible) b.after.push(body(d.P1, st.m1, T.ortho, "m₁"), body(d.P2, st.m2, T.accent, "m₂"));
        else b.note = "у них не распадается";
      } else if (st.sub === "bound") {
        const t = decayWithPhoton(st.M, st.m1, st.m2, st.mu, st.pg * DEG);
        b.before.push({ v: [0, 0], m: st.M, col: T.ortho, label: "пара" });
        if (t.possible) b.after.push(body(t.P1, st.m1, T.ortho, "m₁"), body(t.P2, st.m2, T.accent, "m₂"), { ...body(t.Pg, st.mu, photonCol(st.pg * DEG), "фотон"), photon: true });
        else b.note = "пара держится";
      } else if (st.sub === "scatter") {
        const sols = scatter(st.mu, st.sm, st.ph * DEG, st.chi * DEG);
        b.before.push({ v: [Math.tan(st.ph * DEG), 0], m: st.mu, col: photonCol(st.ph * DEG), label: "фотон", photon: true }, { v: [0, 0], m: st.sm, col: T.ortho, label: "частица" });
        if (sols.length) {
          const so = sols[0];
          b.after.push({ ...body(so.Pg, st.mu, photonCol(so.phi), "фотон"), photon: true }, body(so.Pm, st.sm, T.ortho, "частица"));
        } else {
          b.after.push(...b.before);
          b.note = "такого отклонения нет — фотон летит мимо";
        }
      }
      return b;
    }
    let phaseT = 0;
    function drawScene(g2, x, y, w, hh, T, photonCol) {
      const sc = sceneObjects(photonCol, T);
      g2.strokeStyle = T.line;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.moveTo(x + 8, y + 4);
      g2.lineTo(x + w - 8, y + 4);
      g2.stroke();
      g2.fillStyle = T.dim;
      g2.font = "13px Spectral SC, Spectral, serif";
      g2.fillText("В пространстве: до и после", x + 10, y + 22);
      const u = phaseT % 4 / 2 - 1;
      const all = sc.before.concat(sc.after);
      let vmax = 1;
      for (const o of all) vmax = Math.max(vmax, Math.hypot(o.v[0], o.v[1]));
      const k = w * 0.42 / vmax, cx = x + w / 2, cy = y + hh / 2 + 8;
      const list = u < 0 ? sc.before : sc.after;
      for (const o of list) {
        const px = cx + o.v[0] * u * k, py = cy - o.v[1] * u * k * 0.6;
        const r = o.photon ? 4 : 4 + 6 * Math.sqrt(o.m);
        if (o.photon) {
          g2.globalAlpha = 0.35;
          g2.fillStyle = o.col;
          g2.beginPath();
          g2.arc(px, py, r * 2.6, 0, 2 * Math.PI);
          g2.fill();
          g2.globalAlpha = 1;
        }
        g2.fillStyle = o.col;
        g2.beginPath();
        g2.arc(px, py, r, 0, 2 * Math.PI);
        g2.fill();
        g2.fillStyle = T.dim;
        g2.font = "12px Spectral, serif";
        g2.fillText(o.label, px + r + 3, py - r);
      }
      g2.fillStyle = T.dim;
      g2.font = "12px Spectral, serif";
      g2.fillText(u < 0 ? "до" : "после" + (sc.note ? ": " + sc.note : ""), x + w - 220, y + 22);
    }
    function msg(g2, x, y, w, hh, T, text) {
      g2.fillStyle = T.warn;
      g2.font = "15px Spectral, serif";
      const words = text.split(" ");
      let line = "", yy = y + hh / 2 - 20;
      for (const wd of words) {
        const t2 = line ? line + " " + wd : wd;
        if (g2.measureText(t2).width > w - 40) {
          g2.fillText(line, x + 20, yy);
          line = wd;
          yy += 20;
        } else line = t2;
      }
      g2.fillText(line, x + 20, yy);
    }
    function reasonText(r, wd) {
      if (r === "sum") return wd > 0 ? "продукты в сумме легче целого — треугольник не замыкается (m₁ + m₂ < M)." : "продукты в сумме тяжелее целого (m₁ + m₂ > M).";
      if (r === "diff") return "одна часть слишком тяжела: |m₁ − m₂| > M.";
      if (r === "reversed") return "один из продуктов ушёл бы назад во времени (E < 0).";
      return "законы сохранения не выполняются.";
    }
    function drawScatter(g2, W, H, T, photonCol) {
      const sols = scatter(st.mu, st.sm, st.ph * DEG, st.chi * DEG);
      const box = { x: 0, y: 0, w: W * 0.5, h: H };
      g2.fillStyle = T.dim;
      g2.font = "13px Spectral SC, Spectral, serif";
      g2.fillText("Импульсы (pₓ, p_y)", 10, 18);
      const s = Math.min(box.w, H) / (3.2 * Math.max(st.mu, 0.3));
      const ox = box.w * 0.25, oy = H * 0.55;
      const pin = [st.mu * Math.sin(st.ph * DEG), 0];
      arrow2(g2, ox, oy, ox + pin[0] * s, oy, photonCol(st.ph * DEG), 3, "фотон до");
      for (const so of sols) {
        const pg = [so.Pg[1], so.Pg[2]], pm = [so.Pm[1], so.Pm[2]];
        arrow2(g2, ox, oy, ox + pg[0] * s, oy - pg[1] * s, photonCol(so.phi), 2.5, "фотон после");
        arrow2(g2, ox + pg[0] * s, oy - pg[1] * s, ox + (pg[0] + pm[0]) * s, oy - (pg[1] + pm[1]) * s, T.ortho, 2.5, "частица");
      }
      if (!sols.length) msg(g2, 0, 0, box.w, H * 0.6, T, "Отклонение на " + fmt(st.chi, 1) + "° невозможно при этих массах.");
      const bx = W * 0.52, bw = W * 0.45, by = 30, bh = H - 80;
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.strokeRect(bx, by, bw, bh);
      g2.fillStyle = T.dim;
      g2.font = "13px Spectral SC, Spectral, serif";
      g2.fillText("Цвет рассеянного фотона φ′ от угла χ", bx, by - 10);
      g2.font = "12px Spectral, serif";
      g2.fillText("χ: 0° … 180°", bx + bw - 80, by + bh + 16);
      g2.fillText("φ′: 0° … 90°", bx + 4, by + 14);
      for (let k = 0; k <= 360; k++) {
        const chi = k / 2;
        for (const so of scatter(st.mu, st.sm, st.ph * DEG, chi * DEG)) {
          g2.fillStyle = photonCol(so.phi);
          g2.fillRect(bx + chi / 180 * bw - 1, by + bh - so.phi / (Math.PI / 2) * bh - 1, 2.5, 2.5);
        }
      }
      g2.strokeStyle = T.accent;
      g2.beginPath();
      g2.moveTo(bx + st.chi / 180 * bw, by);
      g2.lineTo(bx + st.chi / 180 * bw, by + bh);
      g2.stroke();
    }
    function drawWell(g2, W, H, T) {
      const a = wellTrajectory(1), o = wellTrajectory(-1);
      const bx = 50, bw = W - 70, by = 30, bh = H - 70;
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.moveTo(bx, by + bh / 2);
      g2.lineTo(bx + bw, by + bh / 2);
      g2.moveTo(bx, by);
      g2.lineTo(bx, by + bh);
      g2.stroke();
      g2.fillStyle = T.dim;
      g2.font = "13px Spectral, serif";
      g2.fillText("x (положение)", bx + 4, by + 12);
      g2.fillText("время →", bx + bw - 60, by + bh / 2 - 6);
      const xr = 3.5;
      g2.setLineDash([3, 5]);
      g2.strokeStyle = T.line;
      for (const yy of [1, -1]) {
        g2.beginPath();
        g2.moveTo(bx, by + bh / 2 - yy / xr * bh / 2);
        g2.lineTo(bx + bw, by + bh / 2 - yy / xr * bh / 2);
        g2.stroke();
      }
      g2.setLineDash([]);
      const plot = (tr2, col) => {
        g2.strokeStyle = col;
        g2.lineWidth = 1.8;
        g2.beginPath();
        const T0 = tr2.ts[tr2.ts.length - 1] || 1;
        tr2.xs.forEach((x, i) => {
          const X = bx + tr2.ts[i] / 60 * bw, Y = by + bh / 2 - Math.max(-xr, Math.min(xr, x)) / xr * bh / 2;
          if (i === 0) g2.moveTo(X, Y);
          else g2.lineTo(X, Y);
        });
        g2.stroke();
        return T0;
      };
      plot(o, T.ours);
      plot(a, T.ortho);
      if (a.escaped > 0) {
        const X = bx + a.escaped / 60 * bw;
        g2.strokeStyle = T.ortho;
        g2.setLineDash([2, 4]);
        g2.beginPath();
        g2.moveTo(X, by);
        g2.lineTo(X, by + bh);
        g2.stroke();
        g2.setLineDash([]);
        g2.fillStyle = T.ortho;
        g2.textAlign = "right";
        g2.fillText("энергия > 0: вылет", X - 6, by + 30);
        g2.textAlign = "left";
      }
      g2.font = "14px Spectral, serif";
      g2.fillStyle = T.ortho;
      g2.fillText("— ортогональный мир: излучение разгоняет", bx + 12, by + bh - 28);
      g2.fillStyle = T.ours;
      g2.fillText("— наш мир: излучение тормозит", bx + 12, by + bh - 8);
    }
    function passport() {
      const kids = [h("h2", null, "Паспорт")];
      if (st.sub === "emit") {
        const e = emission(1, st.M, st.m, st.mu);
        kids.push(
          e.possible ? facts([
            ["энергия излучателя после", fmt(e.E1, 3), "ortho"],
            ["его скорость", fmt(e.emitterSpeed, 3)],
            ["его кинетическая энергия K = m − E", fmt(e.emitterK, 3)],
            ["энергия фотона", fmt(e.E2, 3)],
            ["угол фотона φ_γ", deg(e.phiGamma)],
            ["скорость фотона", fmt(ray(e.phiGamma).v, 3)]
          ]) : h("p", { class: "model" }, "Невозможно: " + reasonText(e.reason, 1)),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Покоящаяся частица массы M испускает фотон массы μ и остаётся частицей массы m. Её энергия падает — а в этом мире энергия падает с ростом скорости. Излучатель не тормозит отдачей, а разгоняется: создание света порождает энергию движения."),
            h("p", null, "Цвет фотона здесь не выбирается: его задаёт кинематика (cos φ_γ = E_γ/μ). У нас частица из покоя ничего испустить без потери массы не может.")
          )
        );
      } else if (st.sub === "decay") {
        const o = decay(1, st.M, st.m1, st.m2), u = decay(-1, st.M, st.m1, st.m2);
        kids.push(
          facts([
            ["m₁ + m₂", fmt(st.m1 + st.m2, 3)],
            ["M", fmt(st.M, 3)],
            ["у них", o.possible ? "возможен, v₁ = " + fmt(o.v1, 3) : "невозможен", "ortho"],
            ["у нас", u.possible ? "возможен, v₁ = " + fmt(u.v1, 3) : "невозможен", "ours"]
          ]),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Энергии продуктов в обоих мирах одни и те же: E₁ = (M² + m₁² − m₂²)/2M. Разница — в импульсе: у них p² = m₁² − E₁², у нас p² = E₁² − m₁². Поэтому у них распад требует, чтобы продукты были в сумме тяжелее целого, а у нас — легче."),
            h("p", null, "Следствие: связанная система в ортогональном мире тяжелее своих частей, дефект массы работает наоборот.")
          )
        );
      } else if (st.sub === "bound") {
        const t = decayWithPhoton(st.M, st.m1, st.m2, st.mu, st.pg * DEG);
        kids.push(
          facts([["M", fmt(st.M, 3)], ["m₁ + m₂", fmt(st.m1 + st.m2, 3)], ["масса остатка после фотона", fmt(t.Mr, 3)], ["распад с фотоном", t.possible ? "возможен" : "невозможен", "ortho"]]),
          h("div", { class: "explain" }, h("p", null, "Пара тяжелее суммы частей, и на две части сама не распадётся: треугольник не замыкается. Но если она испустит фотон, многоугольник из трёх сторон может замкнуться — свет освобождает связанные части. Так в этом мире вещество, способное светиться, рискует развалиться."))
        );
      } else if (st.sub === "scatter") {
        const sols = scatter(st.mu, st.sm, st.ph * DEG, st.chi * DEG);
        kids.push(
          facts([["решений при этом χ", String(sols.length)], ...sols.map((s2, i) => ["φ′ решения " + (i + 1), deg(s2.phi) + " · v = " + fmt(ray(s2.phi).v, 2)]), ...sols.map((s2, i) => ["скорость частицы " + (i + 1), fmt(s2.vm, 3)])]),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Фотон (масса μ) налетает на покоящуюся частицу вещества (у Игана — luxagen, масса m) и отклоняется на угол χ. Векторы (E, pₓ, p_y) евклидовы, и условие сохранения сводится к A cos φ′ + B sin φ′ = K. Справа — какие отклонения возможны и какого цвета будет рассеянный свет."),
            h("p", null, "Если фотон тяжелее частицы, у отклонения есть предел — как у тяжёлого шара, налетевшего на лёгкий, — и под малыми углами два решения. Если легче, возможен любой угол, вплоть до отражения назад. В романах Игана наблюдаемый предел отклонения означает, что фотон тяжелее частицы вещества (разбор — у М. Уилдона, 2021).")
          )
        );
      } else {
        const a = wellTrajectory(1);
        kids.push(
          facts([["у них частица вылетела при t", a.escaped > 0 ? fmt(a.escaped, 1) : "нет", "ortho"], ["у нас", "оседает на дно", "ours"]]),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Классическая частица качается в потенциальной яме и излучает. У нас излучение уносит энергию — колебания затухают. У них испускание света увеличивает кинетическую энергию — размах растёт, и частица вылетает из ямы."),
            h("p", { class: "model" }, "Модель: «радиационный» член ±γ·ẋ вместо настоящей теории излучения. У Игана твёрдое вещество спасает квантовая механика; классика этого не исправляет.")
          )
        );
      }
      L.right.replaceChildren(...kids);
    }
    return {
      id: "collide",
      title: "Удары",
      hint: "Законы сохранения как многоугольники",
      el: L.el,
      activate() {
        sync();
        draw();
        passport();
        cancelAnimationFrame(sceneRaf);
        const loop = (now) => {
          phaseT = now / 1e3;
          if (st.sub !== "well") draw();
          sceneRaf = requestAnimationFrame(loop);
        };
        sceneRaf = requestAnimationFrame(loop);
      },
      deactivate() {
        cancelAnimationFrame(sceneRaf);
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF7, s);
        if (!USE[st.sub]) st.sub = "emit";
      },
      exportCanvas: () => canvas,
      exportSvg: () => {
        const s = new SvgContext(canvas.width, canvas.height);
        svgOver = s;
        try {
          draw();
        } finally {
          svgOver = null;
        }
        draw();
        return s.toString();
      }
    };
  }

  // src/core/gravity.js
  var f = (sigma, M2, r) => sigma > 0 ? 1 + 2 * M2 / r : 1 - 2 * M2 / r;
  function accelR(sigma, M2, L, r) {
    if (sigma > 0) return L * L * (r + 3 * M2) / r ** 4 - M2 / (r * r);
    return L * L / r ** 3 - 3 * M2 * L * L / r ** 4 - M2 / (r * r);
  }
  function initial(sigma, M2, r, v, alpha) {
    const F = f(sigma, M2, r);
    if (sigma > 0) {
      const th = Math.atan(v), c2 = Math.cos(th), s2 = Math.sin(th);
      return { r, phi: 0, t: 0, rd: Math.sqrt(F) * s2 * Math.cos(alpha), E: Math.sqrt(F) * c2, L: r * s2 * Math.sin(alpha) };
    }
    const eta = Math.atanh(Math.min(0.999999, v)), c = Math.cosh(eta), s = Math.sinh(eta);
    return { r, phi: 0, t: 0, rd: Math.sqrt(Math.max(F, 0)) * s * Math.cos(alpha), E: Math.sqrt(Math.max(F, 0)) * c, L: r * s * Math.sin(alpha) };
  }
  function orbit(sigma, M2, st0, opts = {}) {
    const maxTau = opts.maxTau || 400, rMax = opts.rMax || 200, maxSteps = opts.maxSteps || 6e4;
    let { r, phi, t, rd } = st0;
    const { E, L } = st0;
    const pts = [{ r, phi, t, tau: 0 }];
    let tau = 0, end = "time", minR = r, steps = 0;
    const deriv = (r_, rd_) => ({ dr: rd_, drd: accelR(sigma, M2, L, r_), dphi: L / (r_ * r_), dt: E / f(sigma, M2, r_) });
    while (tau < maxTau && steps < maxSteps) {
      const h2 = Math.min(opts.step || 0.05, 0.02 * r * r / (Math.abs(L) + 1e-9 + r * Math.abs(rd) + r), 0.05 * r);
      const k1 = deriv(r, rd);
      const k2 = deriv(r + k1.dr * h2 / 2, rd + k1.drd * h2 / 2);
      const k3 = deriv(r + k2.dr * h2 / 2, rd + k2.drd * h2 / 2);
      const k4 = deriv(r + k3.dr * h2, rd + k3.drd * h2);
      r += h2 * (k1.dr + 2 * k2.dr + 2 * k3.dr + k4.dr) / 6;
      rd += h2 * (k1.drd + 2 * k2.drd + 2 * k3.drd + k4.drd) / 6;
      phi += h2 * (k1.dphi + 2 * k2.dphi + 2 * k3.dphi + k4.dphi) / 6;
      t += h2 * (k1.dt + 2 * k2.dt + 2 * k3.dt + k4.dt) / 6;
      tau += h2;
      steps++;
      minR = Math.min(minR, r);
      if (sigma < 0 && r <= 2 * M2 * 1.0005) {
        end = "horizon";
        pts.push({ r: 2 * M2, phi, t, tau });
        break;
      }
      if (r > rMax) {
        end = "escape";
        pts.push({ r, phi, t, tau });
        break;
      }
      if (r < 1e-3) {
        end = "center";
        break;
      }
      if (steps % (opts.every || 4) === 0) pts.push({ r, phi, t, tau });
    }
    return { pts, end, minR, tau, t, E, L };
  }
  function circularSpeed(sigma, M2, R) {
    if (sigma > 0) return Math.sqrt(M2 / (R + 2 * M2));
    return R > 3 * M2 ? Math.sqrt(M2 / (R - 2 * M2)) : NaN;
  }
  var escapeSpeed = (M2, r) => Math.sqrt(2 * M2 / r);
  var clockRate = (sigma, M2, r) => Math.sqrt(Math.max(0, f(sigma, M2, r)));
  function flyby(sigma, M2, vInf, b, r0 = 120) {
    let E, L;
    if (sigma > 0) {
      const th = Math.atan(vInf);
      E = Math.cos(th);
      L = b * Math.sin(th);
    } else {
      const eta = Math.atanh(Math.min(0.999999, vInf));
      E = Math.cosh(eta);
      L = b * Math.sinh(eta);
    }
    const F = f(sigma, M2, r0);
    const q = sigma > 0 ? (1 - L * L / (r0 * r0)) * F - E * E : E * E - (1 + L * L / (r0 * r0)) * F;
    const rd = -Math.sqrt(Math.max(0, q));
    const phi0 = Math.PI + Math.asin(Math.min(1, b / r0));
    const res = orbit(sigma, M2, { r: r0, phi: phi0, t: 0, rd, E, L }, { maxTau: 4e3, rMax: r0 * 1.05, every: 2, step: 0.2 });
    const n = res.pts.length;
    let defl = NaN;
    if (res.end === "escape" && n > 2) {
      const a = res.pts[n - 2], z = res.pts[n - 1];
      const dx = z.r * Math.cos(z.phi) - a.r * Math.cos(a.phi), dy = z.r * Math.sin(z.phi) - a.r * Math.sin(a.phi);
      defl = Math.atan2(dy, dx);
    }
    return { ...res, deflection: defl, E, L };
  }

  // src/core/thermo.js
  function particleT(sigma, E, m = 1) {
    if (sigma > 0) return E * (m * m - E * E) / (m * m - 2 * E * E);
    return E * (E * E - m * m) / (2 * E * E - m * m);
  }
  var NQ = 400;
  function gasMeanEnergy(beta, m = 1) {
    let num = 0, den = 0, mx = -Infinity;
    const vals = [];
    for (let i = 0; i < NQ; i++) {
      const u = (i + 0.5) / NQ * Math.PI / 2, s = Math.sin(u), c = Math.cos(u);
      const lw = -beta * m * c;
      vals.push([s, c, lw]);
      if (lw > mx) mx = lw;
    }
    for (const [s, c, lw] of vals) {
      const w = s * s * c * Math.exp(lw - mx);
      num += w * c;
      den += w;
    }
    return m * num / den;
  }
  function betaOfEnergy(e, m = 1) {
    const x = e / m;
    if (x <= 0) return Infinity;
    if (x >= 1) return -Infinity;
    let lo = -2e3, hi = 2e3;
    for (let k = 0; k < 200; k++) {
      const mid = (lo + hi) / 2;
      if (gasMeanEnergy(mid, m) > e) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }
  var ZERO_BETA_ENERGY = 3 * Math.PI / 16;
  function planckI(omega, T, wm = 1) {
    if (omega <= 0 || omega >= wm || T <= 0) return 0;
    return omega * (wm * wm - omega * omega) / Math.expm1(omega / T);
  }
  function classicalI(omega, T, wm = 1) {
    return omega >= wm || T <= 0 ? 0 : T * (wm * wm - omega * omega);
  }
  function gaussRand(R) {
    let u = 0, v = 0;
    while (u === 0) u = R();
    while (v === 0) v = R();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function makeGas(n, speed, R, spread = 0.15) {
    const g2 = new Float64Array(n * 4);
    for (let i = 0; i < n; i++) {
      const v = Math.max(0, speed * (1 + spread * gaussRand(R)));
      const th = Math.atan(v);
      let x = gaussRand(R), y = gaussRand(R), z = gaussRand(R);
      const l = Math.hypot(x, y, z) || 1;
      g2[4 * i] = Math.cos(th);
      g2[4 * i + 1] = Math.sin(th) * x / l;
      g2[4 * i + 2] = Math.sin(th) * y / l;
      g2[4 * i + 3] = Math.sin(th) * z / l;
    }
    return g2;
  }
  function collide(a, i, b, j, R) {
    if (a === b && i === j) return false;
    const P = [a[4 * i] + b[4 * j], a[4 * i + 1] + b[4 * j + 1], a[4 * i + 2] + b[4 * j + 2], a[4 * i + 3] + b[4 * j + 3]];
    const D = [(a[4 * i] - b[4 * j]) / 2, (a[4 * i + 1] - b[4 * j + 1]) / 2, (a[4 * i + 2] - b[4 * j + 2]) / 2, (a[4 * i + 3] - b[4 * j + 3]) / 2];
    const dl = Math.hypot(...D);
    const pl = Math.hypot(...P);
    if (pl < 1e-12 || dl < 1e-15) return false;
    const ph = P.map((x) => x / pl);
    for (let tries = 0; tries < 6; tries++) {
      const w = [gaussRand(R), gaussRand(R), gaussRand(R), gaussRand(R)];
      const d = w[0] * ph[0] + w[1] * ph[1] + w[2] * ph[2] + w[3] * ph[3];
      for (let k = 0; k < 4; k++) w[k] -= d * ph[k];
      const wl = Math.hypot(...w);
      if (wl < 1e-12) continue;
      const Dn = w.map((x) => x / wl * dl);
      const e1 = P[0] / 2 + Dn[0], e2 = P[0] / 2 - Dn[0];
      if (e1 <= 0 || e2 <= 0) continue;
      for (let k = 0; k < 4; k++) {
        a[4 * i + k] = P[k] / 2 + Dn[k];
        b[4 * j + k] = P[k] / 2 - Dn[k];
      }
      return true;
    }
    return false;
  }
  function meanEnergy(g2) {
    let s = 0;
    const n = g2.length / 4;
    for (let i = 0; i < n; i++) s += g2[4 * i];
    return s / n;
  }
  function stepGases(A, B, R, nIn, nX) {
    const na = A.length / 4, nb = B.length / 4;
    for (let k = 0; k < nIn; k++) {
      collide(A, Math.floor(R() * na), A, Math.floor(R() * na), R);
      collide(B, Math.floor(R() * nb), B, Math.floor(R() * nb), R);
    }
    for (let k = 0; k < nX; k++) collide(A, Math.floor(R() * na), B, Math.floor(R() * nb), R);
  }

  // src/core/solids.js
  var TWO_PI = 2 * Math.PI;
  var BEST_SPACING = Math.sqrt(1.5);
  function pairU(sigma, r) {
    return sigma > 0 ? -Math.cos(TWO_PI * r) / r / TWO_PI : 1 / r / TWO_PI;
  }
  var EDGE = 0.35;
  function fccRadii(d, R) {
    const a = d * Math.SQRT2, half = a / 2, n = Math.ceil(R / half) + 1, out = [];
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) {
      if ((i + j + k & 1) !== 0) continue;
      if (!i && !j && !k) continue;
      const r = half * Math.sqrt(i * i + j * j + k * k);
      if (r <= R + 8 * EDGE) out.push(r);
    }
    return out;
  }
  function clusterDepth(d, R, sigma = 1) {
    let s = 0;
    for (const r of fccRadii(d, R)) s += pairU(sigma, r) / (1 + Math.exp((r - R) / EDGE));
    return -s;
  }
  function scanSpacing(R, d02 = 0.7, d1 = 2, n = 120) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const d = d02 + (d1 - d02) * i / n;
      out.push([d, clusterDepth(d, R)]);
    }
    return out;
  }
  var CREST_X = 4.493409;
  var WELL_TOP = -Math.sin(CREST_X) / CREST_X;
  var omegaOsc = (D, m) => Math.sqrt(D / (3 * m));
  var wellU = (D, r) => r < CREST_X ? r < 1e-9 ? -D : -D * Math.sin(r) / r : WELL_TOP * D;
  function radial(D, m, l, n, rmax) {
    const h2 = rmax / (n + 1), d = new Float64Array(n), off = -1 / (2 * m * h2 * h2);
    for (let i = 0; i < n; i++) {
      const r = (i + 1) * h2;
      d[i] = 1 / (m * h2 * h2) + l * (l + 1) / (2 * m * r * r) + wellU(D, r);
    }
    return { d, off, off2: off * off, h: h2 };
  }
  function countBelow(T, x) {
    let c = 0, q = T.d[0] - x;
    if (q < 0) c++;
    for (let i = 1; i < T.d.length; i++) {
      q = T.d[i] - x - T.off2 / (Math.abs(q) < 1e-300 ? 1e-300 : q);
      if (q < 0) c++;
    }
    return c;
  }
  function kth(T, k, lo, hi) {
    for (let i = 0; i < 60; i++) {
      const m = (lo + hi) / 2;
      if (countBelow(T, m) > k) hi = m;
      else lo = m;
    }
    return (lo + hi) / 2;
  }
  var RMAX = (D, m) => CREST_X + 8 / Math.sqrt(Math.max(1e-3, 2 * m * 0.05 * D));
  function classify(D, m, n = 160) {
    const rmax = RMAX(D, m), top = WELL_TOP * D;
    const T0 = radial(D, m, 0, n, rmax);
    if (countBelow(T0, top) === 0) return 0;
    const E0 = kth(T0, 0, -D - 1, top);
    if (top - E0 <= 1) return 1;
    const T1 = radial(D, m, 1, n, rmax);
    const c = countBelow(T1, Math.min(top, E0 + 1)) - countBelow(T1, E0);
    return c > 0 ? 1 : 2;
  }
  function eigvec(T, E) {
    const n = T.d.length, off = T.off, sh = E + 1e-9 * Math.max(1, Math.abs(E));
    let x = new Float64Array(n).fill(1), y = new Float64Array(n);
    const c = new Float64Array(n), dd = new Float64Array(n);
    for (let it = 0; it < 3; it++) {
      let b = T.d[0] - sh;
      if (Math.abs(b) < 1e-300) b = 1e-300;
      c[0] = off / b;
      dd[0] = x[0] / b;
      for (let i = 1; i < n; i++) {
        let bi = T.d[i] - sh - off * c[i - 1];
        if (Math.abs(bi) < 1e-300) bi = 1e-300;
        c[i] = off / bi;
        dd[i] = (x[i] - off * dd[i - 1]) / bi;
      }
      y[n - 1] = dd[n - 1];
      for (let i = n - 2; i >= 0; i--) y[i] = dd[i] - c[i] * y[i + 1];
      let nr = 0;
      for (let i = 0; i < n; i++) nr += y[i] * y[i];
      nr = Math.sqrt(nr * T.h) || 1;
      for (let i = 0; i < n; i++) x[i] = y[i] / nr;
    }
    return x;
  }
  function spectrumFull(D, m, lMax = 80, n = 640) {
    const rmax = Math.max(RMAX(D, m), 24), top = WELL_TOP * D, out = [];
    let h2 = 0;
    for (let l = 0; l <= lMax; l++) {
      const T = radial(D, m, l, n, rmax);
      h2 = T.h;
      const cb = countBelow(T, top), cc = countBelow(T, top + 1);
      if (!cb) break;
      for (let k = 0; k < cc; k++) {
        const E = kth(T, k, -D - 1, top + 1);
        out.push({ n: k, l, E, free: k >= cb, u: eigvec(T, E) });
      }
    }
    out.sort((a, b) => a.E - b.E);
    return { states: out, h: h2, top, D, m };
  }
  var photonFactor = (eps) => eps <= 0 || eps > 1 ? 0 : Math.sqrt(1 - eps * eps) * (2 * eps * eps + 1) / 3;
  var angular = (l, l2) => l2 === l + 1 ? (l + 1) / (2 * l + 1) : l / (2 * l + 1);
  function radialDipole(a, b, h2) {
    let s = 0;
    const ua = a.u, ub = b.u;
    for (let i = 0; i < ua.length; i++) s += ua[i] * ub[i] * (i + 1) * h2;
    return s * h2;
  }
  function transitionRates(full) {
    const S2 = full.states, out = /* @__PURE__ */ new Map();
    for (let i = 0; i < S2.length; i++) {
      const a = S2[i];
      if (a.free) continue;
      const list = [];
      for (let j = i + 1; j < S2.length; j++) {
        const b = S2[j], eps = b.E - a.E;
        if (eps > 1) break;
        if (eps <= 0 || b.l !== a.l + 1 && b.l !== a.l - 1) continue;
        const d = radialDipole(a, b, full.h), g2 = d * d * angular(a.l, b.l) * photonFactor(eps);
        if (g2 > 0) list.push({ j, rate: g2, eps });
      }
      out.set(i, list);
    }
    return out;
  }
  function escapeStats(full, rates) {
    const S2 = full.states, P = new Float64Array(S2.length), Nph = new Float64Array(S2.length), tot = new Float64Array(S2.length);
    for (let i = S2.length - 1; i >= 0; i--) {
      if (S2[i].free) {
        P[i] = 1;
        continue;
      }
      const list = rates.get(i) || [];
      let G = 0;
      for (const t of list) G += t.rate;
      tot[i] = G;
      if (G <= 0) {
        P[i] = 0;
        continue;
      }
      let p = 0, nn = 0;
      for (const t of list) {
        p += t.rate / G * P[t.j];
        nn += t.rate / G * (1 + Nph[t.j]);
      }
      P[i] = p;
      Nph[i] = nn;
    }
    return { P, Nph, total: tot };
  }
  function climbWeighted(full, rates, R, start = 0) {
    const S2 = full.states;
    let i = Math.min(start, S2.length - 1);
    while (i > 0 && S2[i].free) i--;
    const path = [i], photons = [];
    for (let k = 0; k < 4e3; k++) {
      const list = rates.get(i) || [];
      let G = 0;
      for (const t of list) G += t.rate;
      if (G <= 0) return { path, end: "stuck", photons };
      let r = R() * G, pick = list[list.length - 1];
      for (const t of list) {
        r -= t.rate;
        if (r <= 0) {
          pick = t;
          break;
        }
      }
      photons.push(pick.eps);
      i = pick.j;
      path.push(i);
      if (S2[i].free) return { path, end: "free", photons };
    }
    return { path, end: "stuck", photons };
  }

  // src/core/arrows.js
  function makeRings(N2, mu, g2, R) {
    const mA = new Uint8Array(N2), mB = new Uint8Array(N2), br = new Uint8Array(N2);
    for (let i = 0; i < N2; i++) {
      mA[i] = R() < mu ? 1 : 0;
      mB[i] = R() < mu ? 1 : 0;
      br[i] = R() < g2 ? 1 : 0;
    }
    return { N: N2, mA, mB, br };
  }
  function stepBall(rg, ring, site) {
    const flip = (ring ? rg.mB : rg.mA)[site];
    const r22 = rg.br[site] ? 1 - ring : ring;
    return { ring: r22, site: (site + 1) % rg.N, flip };
  }
  function trajectories(rg, T) {
    const n = 2 * rg.N, ring = [], site = [], par = [];
    let r = new Uint8Array(n), s = new Int32Array(n), p = new Uint8Array(n);
    for (let b = 0; b < n; b++) {
      r[b] = b < rg.N ? 0 : 1;
      s[b] = b % rg.N;
    }
    ring.push(r);
    site.push(s);
    par.push(p);
    for (let t = 0; t < T; t++) {
      const r22 = new Uint8Array(n), s2 = new Int32Array(n), p2 = new Uint8Array(n);
      for (let b = 0; b < n; b++) {
        const o = stepBall(rg, r[b], s[b]);
        r22[b] = o.ring;
        s2[b] = o.site;
        p2[b] = p[b] ^ o.flip;
      }
      ring.push(r22);
      site.push(s2);
      par.push(p2);
      r = r22;
      s = s2;
      p = p2;
    }
    return { ring, site, par, T };
  }
  function solve(tr2, N2, cond, R) {
    const n = 2 * N2, c0 = new Uint8Array(n), T = tr2.T;
    let conflicts = 0, both = 0;
    for (let b = 0; b < n; b++) {
      const wantA = (cond === "A" || cond === "AB") && tr2.ring[0][b] === 0;
      const wantB = (cond === "B" || cond === "AB") && tr2.ring[T][b] === 1;
      const pB = tr2.par[T][b];
      if (wantA && wantB) {
        both++;
        if (pB) {
          conflicts++;
          c0[b] = R() < 0.5 ? 0 : 1;
        } else c0[b] = 0;
      } else if (wantA) c0[b] = 0;
      else if (wantB) c0[b] = pB;
      else c0[b] = R() < 0.5 ? 1 : 0;
    }
    return { c0, conflicts, both };
  }
  var H2 = (w) => w <= 0 || w >= 1 ? 0 : -(w * Math.log2(w) + (1 - w) * Math.log2(1 - w));
  function series(tr2, c0, N2) {
    const out = [];
    for (let t = 0; t <= tr2.T; t++) {
      let wa = 0, na = 0, wb = 0, nb = 0;
      const r = tr2.ring[t], p = tr2.par[t];
      for (let b = 0; b < 2 * N2; b++) {
        const white = (c0[b] ^ p[b]) === 0;
        if (r[b]) {
          nb++;
          if (white) wb++;
        } else {
          na++;
          if (white) wa++;
        }
      }
      const A = na ? wa / na : 0.5, B = nb ? wb / nb : 0.5;
      out.push({ t, A, B, HA: H2(A), HB: H2(B), nA: na });
    }
    return out;
  }
  var kacWhite = (mu, t) => (1 + Math.pow(1 - 2 * mu, t)) / 2;
  var expectedConflicts = (g2, T) => 0.25 * (1 - Math.pow(1 - 2 * g2, T));

  // src/core/bvp.js
  function modeLaw(sigma, k, T) {
    const q = sigma > 0 ? 1 - k * k : -(k * k + 1);
    if (q > 1e-12) {
      const nu = Math.sqrt(q), d = Math.sin(nu * T);
      return { kind: "osc", nu, div: d, f: (s) => Math.sin(nu * s) / d, amp: 1 / Math.abs(d) };
    }
    if (q < -1e-12) {
      const ka = Math.sqrt(-q), d = Math.sinh(ka * T);
      return { kind: "exp", nu: ka, div: d, f: (s) => ka * T > 700 ? Math.exp(ka * (s - T)) : Math.sinh(ka * s) / d, amp: 1 };
    }
    return { kind: "lin", nu: 0, div: T, f: (s) => s / T, amp: 1 };
  }
  function modeLawOurs(k, T) {
    const nu = Math.sqrt(k * k + 1), d = Math.sin(nu * T);
    return { kind: "osc", nu, div: d, f: (s) => Math.sin(nu * s) / d, amp: 1 / Math.abs(d) };
  }
  var law = (sigma, k, T) => sigma > 0 ? modeLaw(1, k, T) : modeLawOurs(k, T);
  function solve2(sigma, a0, aT, L, T, nt) {
    const N2 = a0.length;
    const r0 = Float64Array.from(a0), i0 = new Float64Array(N2), rT = Float64Array.from(aT), iT = new Float64Array(N2);
    fft1(r0, i0, false);
    fft1(rT, iT, false);
    const laws = [];
    for (let j = 0; j < N2; j++) {
      const n = j < N2 / 2 ? j : j - N2;
      laws.push(law(sigma, 2 * Math.PI * n / L, T));
    }
    const rows = [], re = new Float64Array(N2), im = new Float64Array(N2);
    for (let it = 0; it <= nt; it++) {
      const t = T * it / nt;
      for (let j = 0; j < N2; j++) {
        const a = laws[j].f(T - t), b = laws[j].f(t);
        re[j] = r0[j] * a + rT[j] * b;
        im[j] = i0[j] * a + iT[j] * b;
      }
      fft1(re, im, true);
      rows.push(Float64Array.from(re));
    }
    let ampMax = 0;
    for (const l of laws) ampMax = Math.max(ampMax, l.amp);
    return { rows, laws, ampMax };
  }
  function packet(N2, L, x0, w, k0, amp = 1) {
    const out = new Float64Array(N2);
    for (let i = 0; i < N2; i++) {
      let d = i * L / N2 - x0;
      d -= L * Math.round(d / L);
      out[i] = amp * Math.exp(-d * d / (2 * w * w)) * Math.cos(k0 * d);
    }
    return out;
  }
  function noise(N2, R, amp = 1) {
    const out = new Float64Array(N2);
    for (let i = 0; i < N2; i++) out[i] = amp * (2 * R() - 1);
    return out;
  }
  function maxAmp(sigma, N2, L, T) {
    let m = 0;
    for (let j = 0; j <= N2 / 2; j++) {
      const k = 2 * Math.PI * j / L;
      m = Math.max(m, (sigma > 0 ? modeLaw(1, k, T) : modeLawOurs(k, T)).amp);
    }
    return m;
  }

  // src/ui/modes/riddles.js
  var r2 = (x) => Math.round(x * 100) / 100;
  function makeRiddles(seed) {
    const R = rng(seed);
    const pick = (a, b2) => r2(a + (b2 - a) * R());
    const b = band();
    const vr = ray(b.red).v, vv = ray(b.violet).v;
    const list = [];
    {
      const vt = pick(0.05, 0.4), alpha = vt * (1 / vr - 1 / vv);
      list.push({
        id: "trail",
        mode: "Небо",
        q: `Звезда оставила на небе цветовой след длиной ${fmt(alpha / DEG, 2)}°. Красный край полосы идёт со скоростью ${fmt(vr, 3)}, фиолетовый — ${fmt(vv, 3)}. Какова поперечная скорость звезды?`,
        ans: vt,
        tol: 0.02,
        how: `α ≈ v⊥·(1/v_кр − 1/v_фиол), откуда v⊥ = ${fmt(alpha, 4)}/(${fmt(1 / vr, 3)} − ${fmt(1 / vv, 3)}) = ${fmt(vt, 3)}. Расстояние не нужно.`,
        trail: { alpha, vr, vv }
      });
    }
    {
      const v1 = pick(0.3, 0.9), v2 = pick(0.3, 0.9), v = addVelocities(1, v1, v2);
      list.push({
        id: "add",
        mode: "Линии",
        q: `Корабль А летит от дома со скоростью ${fmt(v1, 2)}. С него вперёд запускают зонд Б со скоростью ${fmt(v2, 2)} относительно А. С какой скоростью Б удаляется от дома? (Если бесконечно — введите 0; если обращён — отрицательное число.)`,
        ans: v === Infinity ? 0 : v,
        tol: 0.02,
        how: `v = (v₁ + v₂)/(1 − v₁v₂) = ${fmt(v1 + v2, 3)}/${fmt(1 - v1 * v2, 3)} = ${fmt(v, 3)}. Углы мировых линий складываются: arctg ${fmt(v1, 2)} + arctg ${fmt(v2, 2)} = ${fmt((Math.atan(v1) + Math.atan(v2)) / DEG, 1)}°.`
      });
    }
    {
      const v = pick(0.4, 2), T = Math.round(4 + 8 * R()), tau = T * Math.sqrt(1 + v * v);
      list.push({
        id: "twins",
        mode: "Путь",
        q: `Близнец улетает со скоростью ${fmt(v, 2)} и тут же возвращается с той же скоростью; дома за это проходит ${T} лет. Сколько лет прошло на борту?`,
        ans: tau,
        tol: 0.02,
        how: `Каждый участок — гипотенуза: на борту T·√(1 + v²) = ${T}·${fmt(Math.sqrt(1 + v * v), 3)} = ${fmt(tau, 2)} г. Путешественник старше домоседа.`
      });
    }
    {
      const Lr = pick(1, 5), v = pick(0.3, 3), L2 = Lr * Math.sqrt(1 + v * v);
      list.push({
        id: "rod",
        mode: "Линии",
        q: `Стержень собственной длины ${fmt(Lr, 2)} летит вдоль себя со скоростью ${fmt(v, 2)}. Какой длины он в нашем отсчёте?`,
        ans: L2,
        tol: 0.02,
        how: `Сечение наклонённой полосы: L/cos θ = L·√(1 + v²) = ${fmt(L2, 3)}. В движении предметы длиннее.`
      });
    }
    {
      const d = pick(1, 4), t0 = -pick(3, 8), vmin = d / Math.abs(t0);
      list.push({
        id: "dark",
        mode: "Небо",
        q: `Ортогональное тело пролетело в наше мгновение t₀ = ${fmt(t0, 2)} на ближайшем расстоянии ${fmt(d, 2)}. Свет со скоростью ниже какой не дойдёт до нас вовсе (тёмный центр полосы)?`,
        ans: vmin,
        tol: 0.02,
        how: `Изображения стоят в x = ±√(v²t₀² − d²); при v < d/|t₀| = ${fmt(vmin, 3)} корня нет. ${vmin > vr ? "Это быстрее красного края: часть видимых цветов пропадёт." : "Это медленнее красного края: видимы все цвета."}`
      });
    }
    {
      const M2 = 1, m1 = pick(0.2, 0.8), m2 = pick(0.2, 0.8), ok = decay(1, M2, m1, m2).possible;
      list.push({
        id: "decay",
        mode: "Удары",
        q: `Покоящаяся частица массы 1 в ортогональном мире хочет распасться на частицы масс ${fmt(m1, 2)} и ${fmt(m2, 2)}. Возможно ли это?`,
        yesno: true,
        ans: ok,
        how: `Векторы энергии-импульса должны составить треугольник со сторонами 1, ${fmt(m1, 2)}, ${fmt(m2, 2)}: нужно m₁ + m₂ ≥ M. ${fmt(m1 + m2, 2)} ${ok ? "≥" : "<"} 1 — ${ok ? "возможно" : "невозможно"}. У нас условие обратное: M ≥ m₁ + m₂ — распад идёт, только если продукты легче целого.`
      });
    }
    {
      const mu = pick(0.2, 1.4), e = emission(1, 1, 1, mu);
      list.push({
        id: "emit",
        mode: "Удары",
        q: `Покоящаяся частица массы 1 испускает фотон массы ${fmt(mu, 2)} и остаётся частицей массы 1. С какой скоростью она отлетит?`,
        ans: e.emitterSpeed,
        tol: 0.02,
        how: `E₁ = (M² + m² − μ²)/2M = 1 − μ²/2 = ${fmt(e.E1, 3)}, p = √(1 − E₁²) = ${fmt(e.p, 3)}, v = p/E = ${fmt(e.emitterSpeed, 3)}. Энергия упала — скорость выросла.`
      });
    }
    {
      const dt = pick(1, 6), dx = pick(1, 6), tau = Math.hypot(dt, dx);
      list.push({
        id: "sign",
        mode: "Знак",
        q: `Между двумя событиями на мировой линии тела прошло Δt = ${fmt(dt, 2)} года по нашим часам, тело сместилось на Δx = ${fmt(dx, 2)} св. г. Сколько лет прошло по часам тела в ортогональном мире?`,
        ans: tau,
        tol: 0.02,
        how: `Собственное время — длина отрезка: √(Δt² + Δx²) = ${fmt(tau, 3)}. У нас было бы √(Δt² − Δx²)${dx < dt ? " = " + fmt(Math.sqrt(dt * dt - dx * dx), 3) : " — а здесь такой отрезок у нас вообще пространственноподобен"}.`
      });
    }
    {
      const lam = pick(1.15, 2.2), v = 1 / Math.sqrt(lam * lam - 1);
      list.push({
        id: "lambda",
        mode: "Свет",
        q: `Свет имеет длину волны λ = ${fmt(lam, 2)} (в единицах 1/ν_max). С какой скоростью он летит?`,
        ans: v,
        tol: 0.02,
        how: `κ = 1/λ = ${fmt(1 / lam, 3)}, ν = √(1 − κ²) = ${fmt(Math.sqrt(1 - 1 / lam / lam), 3)}, v = κ/ν = 1/√(λ² − 1) = ${fmt(v, 3)}. Чем короче волна, тем быстрее свет.`
      });
    }
    {
      const ph = Math.round(pick(35, 55)), a = Math.round(pick(5, 25)), v = Math.tan((ph - a) * DEG);
      list.push({
        id: "doppler",
        mode: "Свет",
        q: `Луч с углом ${ph}° на окружности дисперсии летит по +x. Наблюдатель догоняет его, двигаясь по +x с углом мировой линии ${a}°. Какую скорость луча он измерит?`,
        ans: v,
        tol: 0.02,
        how: `Смена отсчёта поворачивает волновой вектор: угол становится ${ph}° − ${a}° = ${ph - a}°, скорость tg ${ph - a}° = ${fmt(v, 3)}. Свет стал медленнее и краснее.`
      });
    }
    {
      const ph = Math.round(pick(36, 54)), T = Math.round(10 + 40 * R()), r = T * Math.tan(ph * DEG);
      list.push({
        id: "ring",
        mode: "Волна",
        q: `В бассейне вспыхнул импульс. Где будет кольцо цвета с углом ${ph}° через ${T} единиц времени (радиус)?`,
        ans: r,
        tol: 0.02,
        how: `Кольцо каждого цвета расходится со своей скоростью tg φ: r = T·tg ${ph}° = ${fmt(r, 2)}.`
      });
    }
    {
      const kk = pick(1.1, 2.5), tauE = 1 / Math.sqrt(kk * kk - 1);
      list.push({
        id: "grow",
        mode: "Волна",
        q: `Отсечку сняли. Гармоника с волновым числом k = ${fmt(kk, 2)}·ωₘ растёт экспоненциально. За какое время (в единицах 1/ωₘ) она вырастает в e раз?`,
        ans: tauE,
        tol: 0.02,
        how: `Показатель роста √(k² − ω²ₘ) = ωₘ·√(${fmt(kk, 2)}² − 1) = ${fmt(1 / tauE, 3)}·ωₘ; время e-кратного роста ${fmt(tauE, 3)}/ωₘ.`
      });
    }
    {
      const R0 = Math.round(pick(3, 30)), v = circularSpeed(1, 1, R0);
      list.push({
        id: "circ",
        mode: "Тяготение",
        q: `Какова скорость круговой орбиты на радиусе r = ${R0}M вокруг массы M (её измеряет неподвижный наблюдатель на этом радиусе)?`,
        ans: v,
        tol: 0.02,
        how: `v² = M/(r + 2M) = 1/${R0 + 2}, v = ${fmt(v, 4)}. Ни на каком радиусе не быстрее 1/√2 ≈ 0,707; у нас было бы M/(r − 2M).`
      });
    }
    {
      const rr = pick(0.5, 6), T = Math.round(pick(5, 40)), far = T / clockRate(1, 1, rr);
      list.push({
        id: "clock",
        mode: "Тяготение",
        q: `Путешественник прожил ${T} лет, неподвижно вися на радиусе r = ${fmt(rr, 2)}M у массы M. Сколько лет за это время прошло вдали от массы?`,
        ans: far,
        tol: 0.02,
        how: `Часы у массы идут в √(1 + 2M/r) = ${fmt(clockRate(1, 1, rr), 4)} раза быстрее: вдали прошло ${T}/${fmt(clockRate(1, 1, rr), 4)} = ${fmt(far, 3)} г. — меньше, чем у путешественника.`
      });
    }
    {
      const v = pick(0.1, 3), E = 1 / Math.sqrt(1 + v * v), T = particleT(1, E);
      list.push({
        id: "ptemp",
        mode: "Тепло",
        q: `Частица массы 1 летит со скоростью ${fmt(v, 2)}. Какова температура её оболочки энергии T = Ω/(dΩ/dE)? (Со знаком.)`,
        ans: T,
        tol: 0.03,
        how: `E = 1/√(1 + v²) = ${fmt(E, 4)}, T = E(1 − E²)/(1 − 2E²) = ${fmt(T, 4)}. ${v < 1 ? "Медленнее 1 — температура отрицательна." : "Быстрее 1 — температура положительна."}`
      });
    }
    {
      const slowFirst = R() < 0.5;
      list.push({
        id: "flow",
        mode: "Тепло",
        yesno: true,
        yes: "разгоняется",
        no: "тормозится",
        q: `Газ медленных частиц (скорость около 0,2) привели в контакт с газом очень быстрых (около 3). Что будет с частицами ${slowFirst ? "медленного" : "быстрого"} газа?`,
        ans: slowFirst,
        how: "Медленный газ имеет отрицательную температуру, быстрый — положительную. Отрицательная «горячее»: полная энергия течёт от медленного газа к быстрому. Полная энергия противоположна кинетической, поэтому частицы медленного газа разгоняются, а быстрого — тормозятся. Проверьте во вкладке «Тепло → контакт двух газов»."
      });
    }
    {
      const lam = pick(0.05, 0.8), Rr = 1 / Math.sqrt(lam), life = Math.PI * Rr;
      list.push({
        id: "sphere",
        mode: "Космос",
        q: `Мир без пыли, с космологической постоянной λ = Λ/3 = ${fmt(lam, 2)} и без изотропного вещества. Какое время τ отделяет «начало времени» от «конца» вдоль выбранной оси?`,
        ans: life,
        tol: 0.02,
        how: `a′² = 1 − λa²: четырёхсфера радиуса R = 1/√λ = ${fmt(Rr, 3)}, a = R·sin(τ/R). От полюса до полюса πR = ${fmt(life, 3)}. Оба «конца» — полюса выбранной оси, а не особенности.`
      });
    }
    {
      const Dd = Math.round(pick(3, 60)), mm = pick(0.3, 3), w = omegaOsc(Dd, mm);
      list.push({
        id: "osc",
        mode: "Вещество",
        q: `Частица массы ${fmt(mm, 2)}·m_ph сидит на дне ямы глубины D = ${Dd}·m_ph формы −D·sin(ω_m r)/(ω_m r). Каков шаг уровней ħω у дна в единицах m_ph?`,
        ans: w,
        tol: 0.02,
        how: `У дна U ≈ D[(ω_m r)²/6 − 1], жёсткость Dω²_m/3, ħω/m_ph = √(D/(3m)) = √(${Dd}/${fmt(3 * mm, 2)}) = ${fmt(w, 3)}. ${w > 1 ? "Больше 1: фотон не может унести такую порцию — основное состояние заперто." : "Меньше 1: основное состояние может излучить и подняться — вещество неустойчиво."}`
      });
    }
    {
      const chi = Math.round(pick(10, 80)), c2 = Math.cos(chi * DEG) ** 2, f2 = (1 + c2) / 3;
      list.push({
        id: "malus3",
        mode: "Поляризация",
        q: `Неполяризованный свет проходит два поперечных поляроида, проволоки которых повёрнуты друг относительно друга на ${chi}°. Какая доля фотонов пройдёт в ортогональном мире?`,
        ans: f2,
        tol: 0.02,
        how: `Неполяризованный свет — три моды поровну, ρ = I/3. Первый поляроид оставляет 2/3, второй гасит ещё долю: (1 + cos²χ)/3 = (1 + ${fmt(c2, 3)})/3 = ${fmt(f2, 3)}. У нас было бы ½·cos²χ = ${fmt(c2 / 2, 3)}: продольная мода у них проходит всегда.`
      });
    }
    {
      const mu = pick(0.02, 0.2), t = Math.round(pick(2, 12)), w = kacWhite(mu, t);
      list.push({
        id: "kac",
        mode: "Две стрелы",
        q: `Кольцо Каца без мостов: все шары белые, доля меток μ = ${fmt(mu, 2)}. Какая доля шаров будет белой через ${t} тактов (ожидаемая)?`,
        ans: w,
        tol: 0.02,
        how: `За такт шар перекрашивается с вероятностью μ; после t тактов белых в среднем ½(1 + (1 − 2μ)^t) = ½(1 + ${fmt(Math.pow(1 - 2 * mu, t), 4)}) = ${fmt(w, 4)}. Порядок забывается за ~1/(2μ) тактов — в любую сторону времени.`
      });
    }
    {
      const M2 = pick(0.8, 2.4), mmin = M2 / 2;
      list.push({
        id: "pair",
        mode: "Частицы",
        q: `Фотон массы M = ${fmt(M2, 2)} (в единицах m_ph) в ортогональном мире превращается в пару заряженных частиц одной массы m. При какой наименьшей m это возможно?`,
        ans: mmin,
        tol: 0.02,
        how: `Четырёхвекторы k = p_out − p_in образуют евклидов треугольник со сторонами m, m, M: нужно M ≤ 2m, m ≥ M/2 = ${fmt(mmin, 3)}. У нас наоборот: пара из одного массивного фотона рождается при M ≥ 2m — продукты должны быть легче.`
      });
    }
    {
      list.push({
        id: "spinor",
        mode: "Частицы",
        q: "Мировую линию частицы поворачивают в плоскости (t, x): она разгоняется до бесконечной скорости, обращается и возвращается. На какой наименьший угол (в градусах) надо повернуть, чтобы спинор частицы вернулся к себе без смены знака?",
        ans: 720,
        tol: 1e-3,
        how: "Поворот на α в (t, x) поворачивает левый и правый спиноры на ±α/2. При α = 360° вектор возвращается, а спинор умножается на e^{iπ} = −1. Без смены знака — только при 720°. У нас «смена скорости» — буст, его не довести до полного круга."
      });
    }
    {
      const kk = Math.round(pick(1, 9)) * 2 * Math.PI / 64, nu = Math.sqrt(1 - kk * kk), n = Math.round(pick(1, 4)), Tn = n * Math.PI / nu;
      list.push({
        id: "resonance",
        mode: "Две стрелы",
        q: `Поле ортогонального мира задано в моменты 0 и T. Гармоника с k = ${fmt(kk, 4)}·ω_m колеблется. При какой длине истории T (ближайшей к ${fmt(Tn * 1.03, 2)}) условия в прошлом и будущем для неё противоречат друг другу?`,
        ans: Tn,
        tol: 0.01,
        how: `Решение гармоники делится на sin(νT), ν = √(ω²ₘ − k²) = ${fmt(nu, 4)}. Резонанс при νT = nπ: T = ${n}π/${fmt(nu, 4)} = ${fmt(Tn, 3)}. Гармоники с k > ω_m резонансов не имеют — они затухают от концов внутрь (${modeLaw(1, 2, 5).kind === "exp" ? "sh" : ""}).`
      });
    }
    return list;
  }
  function createRiddles() {
    const body = h("div", { class: "doc-body" });
    const el = h("main", { class: "mode doc", id: "mode-riddles" }, body);
    let seed = 1;
    function drawTrail(c, tr2) {
      const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      c.width = Math.round(r.width * dpr) || 600;
      c.height = Math.round(220 * dpr);
      const g2 = c.getContext("2d"), T = themeColors();
      g2.setTransform(dpr, 0, 0, dpr, 0, 0);
      const W = c.width / dpr, H = 220;
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      const b = band(), len = Math.min(W * 0.7, Math.max(40, tr2.alpha / DEG * 60));
      for (let i = 0; i <= 100; i++) {
        const u = i / 100, phi = b.red + u * (b.violet - b.red);
        g2.fillStyle = cssOfNm(nmOfPhi(phi, b));
        g2.fillRect(W / 2 - len / 2 + u * len, H / 2 - 3, len / 100 + 1, 6);
      }
      g2.fillStyle = T.dim;
      g2.font = "13px Spectral, serif";
      g2.fillText("красный край", W / 2 - len / 2 - 20, H / 2 + 24);
      g2.fillText("фиолетовый край", W / 2 + len / 2 - 70, H / 2 - 14);
      g2.fillText("(масштаб условный)", 10, H - 10);
    }
    function render() {
      const list = makeRiddles(seed);
      body.replaceChildren(
        h("h2", null, "Загадки"),
        h("p", null, "По одной-две задачи на каждый прибор. Числа подставляются случайно; ответ проверяется тем же расчётом, что и в приборах (допуск 2 %). Единицы: скорость синего света — 1."),
        h("div", { class: "row" }, h("button", { class: "btn", onclick: () => {
          seed = seed * 48271 % 2147483647;
          render();
        } }, "⟳ новые числа")),
        ...list.map((r, i) => {
          const verdict = h("div", { class: "verdict" });
          const how = h("p", { class: "explain", hidden: true }, r.how);
          let ctl;
          const judge = (ok) => {
            verdict.className = "verdict " + (ok ? "ok" : "bad");
            verdict.textContent = ok ? "Верно." : "Неверно — попробуйте ещё или посмотрите решение.";
          };
          if (r.yesno) ctl = h("div", { class: "row" }, h("button", { class: "btn", onclick: () => judge(r.ans === true) }, r.yes || "возможно"), h("button", { class: "btn", onclick: () => judge(r.ans === false) }, r.no || "невозможно"));
          else {
            const inp = h("input", { type: "text", inputmode: "decimal", placeholder: "ответ" });
            const go2 = () => {
              const v = parseFloat(inp.value.replace(",", ".").replace("−", "-"));
              if (!isFinite(v)) {
                verdict.textContent = "Нужно число.";
                return;
              }
              judge(Math.abs(v - r.ans) <= r.tol * Math.max(1, Math.abs(r.ans)));
            };
            inp.addEventListener("keydown", (e) => {
              if (e.key === "Enter") go2();
            });
            ctl = h("div", { class: "row" }, inp, h("button", { class: "btn", onclick: go2 }, "проверить"));
          }
          const card = h("div", { class: "riddle" }, h("div", { class: "q" }, h("b", null, i + 1 + ". "), r.mode ? h("span", { class: "tag" }, r.mode) : null, " ", r.q));
          if (r.trail) {
            const c = h("canvas");
            card.append(c);
            requestAnimationFrame(() => drawTrail(c, r.trail));
          }
          card.append(ctl, verdict, h("button", { class: "btn small", onclick: () => {
            how.hidden = !how.hidden;
          } }, "решение"), how);
          return card;
        })
      );
    }
    return {
      id: "riddles",
      title: "Загадки",
      hint: "Посчитать самому",
      el,
      activate() {
        render();
      },
      redraw() {
        if (!el.hidden) render();
      },
      getState: () => ({ s: seed }),
      setState(s) {
        if (s && typeof s.s === "number" && s.s > 0) seed = s.s;
      }
    };
  }

  // src/ui/modes/gravity.js
  var M = 1;
  var DEF8 = { sub: "orbit", r0: 10, v: 0.25, al: 90, cmp: true, b: 12, w: 10, cr: 3, view: 30, pr: "ellipse" };
  function createGravity(ctx2) {
    const L = instrument("gravity");
    let st = { ...DEF8 };
    const canvas = canvasIn(L.stage);
    let svgOver = null, cache = null;
    const redraw = rafThrottle(() => {
      compute();
      draw();
      passport();
    });
    const subSeg = seg([["orbit", "орбиты"], ["rays", "гравитационная радуга"], ["clocks", "часы у массы"]], st.sub, (v) => {
      st.sub = v;
      sync();
      redraw();
      ctx2.onState();
    });
    const sl = {
      r0: slider({ label: "Начальный радиус r₀ (в M)", min: 0.3, max: 40, step: 0.1, value: st.r0, show: (v) => fmt(v, 1), onInput: (v) => {
        st.r0 = v;
        st.pr = "";
        redraw();
        ctx2.onState();
      } }),
      v: slider({
        label: "Местная скорость v",
        min: 0,
        max: 3,
        step: 5e-3,
        value: st.v,
        show: (v) => fmt(v, 3),
        onInput: (v) => {
          st.v = v;
          st.pr = "";
          redraw();
          ctx2.onState();
        },
        hint: "Скорость, которую измеряет неподвижный наблюдатель на радиусе r₀. В нашем мире она обрезается до 0,999."
      }),
      al: slider({ label: "Направление от радиуса наружу", min: 0, max: 180, step: 1, value: st.al, show: (v) => fmt(v, 0) + "°", onInput: (v) => {
        st.al = v;
        st.pr = "";
        redraw();
        ctx2.onState();
      } }),
      b: slider({ label: "Прицельный параметр b (в M)", min: 1, max: 40, step: 0.1, value: st.b, show: (v) => fmt(v, 1), onInput: (v) => {
        st.b = v;
        redraw();
        ctx2.onState();
      } }),
      w: slider({ label: "Ширина видимой полосы ±", min: 2, max: 30, step: 0.5, value: st.w, show: (v) => fmt(v, 1) + "°", onInput: (v) => {
        st.w = v;
        redraw();
        ctx2.onState();
      } }),
      cr: slider({ label: "Радиус часов r (в M)", min: 0.2, max: 30, step: 0.1, value: st.cr, show: (v) => fmt(v, 1), onInput: (v) => {
        st.cr = v;
        redraw();
        ctx2.onState();
      } }),
      view: slider({ label: "Поле зрения (радиус, в M)", min: 5, max: 120, step: 1, value: st.view, show: (v) => fmt(v, 0), onInput: (v) => {
        st.view = v;
        redraw();
        ctx2.onState();
      } })
    };
    const cmpChk = check("показать наш мир рядом (серебром)", st.cmp, (v) => {
      st.cmp = v;
      redraw();
      ctx2.onState();
    });
    const presetBox = h("div", { class: "presets" });
    const PRE = {
      circle: ["Круговая орбита", () => ({ r0: 10, v: circularSpeed(1, M, 10), al: 90, view: 16 })],
      ellipse: ["Связанная, не круговая", () => ({ r0: 10, v: 0.25, al: 90, view: 30 })],
      flyby: ["Быстрый близкий пролёт", () => ({ r0: 20, v: 1, al: 172, view: 30 })],
      escape: ["На скорости убегания", () => ({ r0: 6, v: escapeSpeed(M, 6), al: 60, view: 60 })],
      nohole: ["Нет чёрных дыр: старт у самой массы", () => ({ r0: 0.4, v: 2.4, al: 10, view: 20 })]
    };
    for (const [id, [t, fn]] of Object.entries(PRE)) presetBox.append(h("button", { "data-p": id, onclick: () => {
      Object.assign(st, fn());
      st.pr = id;
      sync();
      redraw();
      ctx2.onState();
    } }, t));
    L.left.append(
      h("h2", null, "Тяготение"),
      h("p", { class: "lede" }, "Риманово решение Шварцшильда: g = (1 + 2M/r)dt² + dr²/(1 + 2M/r) + r²dΩ². От нашего оно отличается знаком при 2M/r и тем, что предела скорости нет — а значит, нет и горизонта."),
      subSeg,
      h("div", { class: "presets-wrap" }, presetBox),
      ...Object.values(sl),
      cmpChk
    );
    L.note.textContent = "Плоскость орбиты, масса в центре. Расстояния — в единицах M (G = 1). У нашего мира пунктиром — горизонт r = 2M.";
    function sync() {
      subSeg.set(st.sub);
      const use = { orbit: ["r0", "v", "al", "view"], rays: ["b", "w", "view"], clocks: ["cr"] }[st.sub];
      for (const [k, el] of Object.entries(sl)) {
        el.hidden = !use.includes(k);
        el.set(st[k]);
      }
      presetBox.hidden = st.sub !== "orbit";
      cmpChk.hidden = st.sub !== "orbit";
      cmpChk.set(st.cmp);
      for (const b of presetBox.children) b.classList.toggle("on", b.dataset.p === st.pr);
    }
    function compute() {
      if (st.sub === "orbit") {
        const ia = initial(1, M, st.r0, st.v, st.al * DEG);
        const a = orbit(1, M, ia, ia.E > 1 ? { maxTau: 600, rMax: 400 } : { maxTau: 3e3, rMax: 400, maxSteps: 12e4 });
        const vo = Math.min(0.999, st.v);
        const ok = st.r0 > 2 * M;
        const o = st.cmp && ok ? orbit(-1, M, initial(-1, M, st.r0, vo, st.al * DEG), { maxTau: 3e3, rMax: 400, maxSteps: 12e4 }) : null;
        cache = { a, o };
      } else if (st.sub === "rays") {
        const b = band(st.w * DEG), rays = [];
        const n = 9;
        for (let i = 0; i < n; i++) {
          const phi = b.red + (b.violet - b.red) * i / (n - 1);
          const v = ray(phi).v;
          rays.push({ v, nm: nmOfPhi(phi, b), res: flyby(1, M, v, st.b, Math.max(60, st.view * 1.5)) });
        }
        const slow = [0.3, 0.5].map((v) => ({ v, nm: null, res: flyby(1, M, v, st.b, Math.max(60, st.view * 1.5)) }));
        cache = { rays, slow };
      } else cache = null;
    }
    function fit() {
      const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      const g2 = svgOver || canvas.getContext("2d");
      g2.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { g: g2, W, H };
    }
    function draw() {
      const { g: g2, W, H } = fit(), T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      if (st.sub === "clocks") return drawClocks(g2, W, H, T);
      const R = st.view, s = Math.min(W, H) / (2.1 * R), cx = W / 2, cy = H / 2;
      const X = (x) => cx + x * s, Y = (y) => cy - y * s;
      g2.strokeStyle = T.grid;
      g2.lineWidth = 1;
      for (let k = 5; k <= R * 1.5; k += k < 20 ? 5 : 10) {
        g2.beginPath();
        g2.arc(cx, cy, k * s, 0, 2 * Math.PI);
        g2.stroke();
      }
      g2.fillStyle = T.ink;
      g2.beginPath();
      g2.arc(cx, cy, Math.max(3, 0.25 * s), 0, 2 * Math.PI);
      g2.fill();
      if (st.sub === "orbit" && st.cmp) {
        g2.strokeStyle = T.ours;
        g2.setLineDash([4, 4]);
        g2.beginPath();
        g2.arc(cx, cy, 2 * M * s, 0, 2 * Math.PI);
        g2.stroke();
        g2.setLineDash([]);
      }
      const path = (pts, col, w = 2) => {
        g2.strokeStyle = col;
        g2.lineWidth = w;
        g2.beginPath();
        pts.forEach((p, i) => {
          const x = X(p.r * Math.cos(p.phi)), y = Y(p.r * Math.sin(p.phi));
          if (i) g2.lineTo(x, y);
          else g2.moveTo(x, y);
        });
        g2.stroke();
      };
      if (st.sub === "orbit" && cache) {
        if (cache.o) path(cache.o.pts, T.ours, 1.6);
        path(cache.a.pts, T.ortho, 2.2);
        const p0 = cache.a.pts[0];
        g2.fillStyle = T.accent;
        g2.beginPath();
        g2.arc(X(p0.r * Math.cos(p0.phi)), Y(p0.r * Math.sin(p0.phi)), 5, 0, 2 * Math.PI);
        g2.fill();
        if (cache.o && cache.o.end === "horizon") {
          const z = cache.o.pts[cache.o.pts.length - 1];
          g2.fillStyle = T.ours;
          g2.font = "13px Spectral, serif";
          g2.fillText("под горизонт", X(z.r * Math.cos(z.phi)) + 6, Y(z.r * Math.sin(z.phi)) - 6);
        }
      } else if (st.sub === "rays" && cache) {
        g2.strokeStyle = T.axis;
        g2.setLineDash([3, 5]);
        g2.beginPath();
        g2.moveTo(X(-R * 1.2), Y(-st.b));
        g2.lineTo(X(R * 1.2), Y(-st.b));
        g2.stroke();
        g2.setLineDash([]);
        for (const r of cache.slow) path(r.res.pts, T.dim, 1.2);
        for (const r of cache.rays) path(r.res.pts, cssOfNm(r.nm), 2);
        g2.fillStyle = T.dim;
        g2.font = "13px Spectral, serif";
        g2.fillText("пунктир — путь без тяготения; серые — медленные тела v = 0,3 и 0,5", 12, H - 12);
      }
    }
    function drawClocks(g2, W, H, T) {
      const bx = 60, bw = W - 90, by = 30, bh = H - 90, rMax = 30, yMax = 2.2;
      const X = (r) => bx + r / rMax * bw, Y = (q) => by + bh - q / yMax * bh;
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.strokeRect(bx, by, bw, bh);
      g2.fillStyle = T.dim;
      g2.font = "13px Spectral, serif";
      g2.fillText("r (в M)", bx + bw - 50, by + bh + 18);
      g2.fillText("ход часов на радиусе r относительно часов вдали", bx, by - 10);
      for (let q = 0; q <= 2; q += 0.5) {
        g2.fillText(fmt(q, 1), bx - 30, Y(q) + 4);
        g2.strokeStyle = T.grid;
        g2.beginPath();
        g2.moveTo(bx, Y(q));
        g2.lineTo(bx + bw, Y(q));
        g2.stroke();
      }
      for (let r = 0; r <= rMax; r += 5) g2.fillText(String(r), X(r) - 4, by + bh + 18);
      const curve2 = (sg, col) => {
        g2.strokeStyle = col;
        g2.lineWidth = 2.2;
        g2.beginPath();
        let pen = false;
        for (let i = 1; i <= 600; i++) {
          const r = i / 600 * rMax;
          const q = clockRate(sg, M, r);
          if (sg < 0 && r < 2) {
            pen = false;
            continue;
          }
          if (q > yMax) {
            pen = false;
            continue;
          }
          const x = X(r), y = Y(q);
          if (pen) g2.lineTo(x, y);
          else {
            g2.moveTo(x, y);
            pen = true;
          }
        }
        g2.stroke();
      };
      curve2(1, T.ortho);
      curve2(-1, T.ours);
      g2.strokeStyle = T.ours;
      g2.setLineDash([4, 4]);
      g2.beginPath();
      g2.moveTo(X(2), by);
      g2.lineTo(X(2), by + bh);
      g2.stroke();
      g2.setLineDash([]);
      g2.fillStyle = T.ours;
      g2.fillText("горизонт (наш мир)", X(2) + 4, by + 16);
      g2.strokeStyle = T.accent;
      g2.beginPath();
      g2.moveTo(X(st.cr), by);
      g2.lineTo(X(st.cr), by + bh);
      g2.stroke();
      g2.fillStyle = T.ortho;
      g2.fillText("√(1 + 2M/r) — у них", X(12), Y(clockRate(1, M, 12)) - 8);
      g2.fillStyle = T.ours;
      g2.fillText("√(1 − 2M/r) — у нас", X(12), Y(clockRate(-1, M, 12)) + 18);
    }
    function passport() {
      const kids = [h("h2", null, "Паспорт")];
      if (st.sub === "orbit" && cache) {
        const a = cache.a, o = cache.o;
        const name = (r, sg) => r.end === "escape" ? "уходит на бесконечность" : r.end === "horizon" ? "падает под горизонт" : sg > 0 ? r.E > 1 ? "связана (E > 1)" : "свободна" : r.E < 1 ? "связана (E < 1)" : "свободна";
        kids.push(facts([
          ["E (энергия на массу)", fmt(a.E, 4), "ortho"],
          ["L (момент на массу)", fmt(a.L, 3), "ortho"],
          ["судьба", name(a, 1), "ortho"],
          ["ближе всего к массе", fmt(a.minR, 3)],
          ["круговая скорость на r₀", fmt(circularSpeed(1, M, st.r0), 4)],
          ["скорость убегания на r₀", fmt(escapeSpeed(M, st.r0), 4)],
          ["часы на r₀ относительно дали", "×" + fmt(clockRate(1, M, st.r0), 4)],
          o ? ["у нас", name(o, -1), "ours"] : st.cmp ? ["у нас", "r₀ ≤ 2M — внутри горизонта", "ours"] : null
        ]));
        kids.push(h("div", { class: "formula" }, "ṙ² = (1 − L²/r²)(1 + 2M/r) − E²\nr̈ = L²(r + 3M)/r⁴ − M/r²\nу нас: r̈ = L²/r³ − 3ML²/r⁴ − M/r²"));
        kids.push(h(
          "div",
          { class: "explain" },
          h("p", null, "Связанная частица в ортогональном мире имеет большую энергию, чем свободная (E > 1): энергия падает с ростом скорости, и чтобы уйти на бесконечность, нужно её отдать. У нас наоборот."),
          h("p", null, "Член 3ML²/r⁴ у нас притягивает, и близкий пролёт кончается под горизонтом. У них тот же член отталкивает: быстрая частица, пролетая близко, отбрасывается прочь. Скорость убегания √(2M/r) конечна на любом радиусе, а предела скорости нет — из любой ямы можно вылететь, и горизонта не бывает. (Наивный ньютонов счёт с кинетической энергией, не превышающей m, обещал бы ловушку при r < M; точное уравнение её не даёт.)"),
          h("p", null, "Круговые орбиты не бывают быстрее 1/√2: v² = M/(r + 2M). Гравитационных волн нет, поэтому орбиты не тают: вечные часы.")
        ));
      } else if (st.sub === "rays" && cache) {
        const rows = cache.rays.map((r) => [h("span", { style: { color: cssOfNm(r.nm) } }, "■ v = " + fmt(r.v, 2)), isFinite(r.res.deflection) ? fmt(r.res.deflection / DEG, 3) + "°" : "не вылетел"]);
        for (const r of cache.slow) rows.push(["тело v = " + fmt(r.v, 1), fmt(r.res.deflection / DEG, 2) + "°"]);
        kids.push(h("h3", null, "Отклонение (+ к массе, − от массы)"), facts(rows));
        kids.push(h(
          "div",
          { class: "explain" },
          h("p", null, "Свет здесь — массивные пакеты разных скоростей, и каждый цвет идёт своей геодезической. Медленный красный свет масса притягивает, быстрый фиолетовый — отталкивает: член, который у нас усиливает отклонение света вдвое, у них его гасит и переворачивает. Пучок белого света, прошедший мимо звезды, расходится радугой."),
          h("p", null, "В слабом поле приближённо δ ≈ 2M(1 − v²)/(b·v²): ноль — у синего света (v = 1), у нас для сравнения δ = 2M(1 + v²)/(b·v²), у света 4M/b.")
        ));
      } else {
        const r = st.cr;
        kids.push(facts([
          ["у них: часы на r", "×" + fmt(clockRate(1, M, r), 4), "ortho"],
          ["у нас", r > 2 ? "×" + fmt(clockRate(-1, M, r), 4) : "внутри горизонта", "ours"],
          ["10 лет у массы — вдали проходит", fmt(10 / clockRate(1, M, r), 3) + " г.", "ortho"]
        ]));
        kids.push(h(
          "div",
          { class: "explain" },
          h("p", null, "Неподвижные часы на радиусе r идут в √(1 + 2M/r) раз быстрее часов вдали. Кто пожил у массы и вернулся, прожил больше домоседа — как и в любом путешествии этого мира. У нас часы у массы отстают и на горизонте останавливаются."),
          h("p", null, "Свет, упавший к массе, становится быстрее и короче, а его период растёт: τ(r) = τ∞·√(1 + 2M/r).")
        ));
      }
      kids.push(h("p", { class: "model" }, "Метрика и уравнения — из заметок Игана «Riemannian General Relativity»; интегрирование — RK4 по собственному времени."));
      L.right.replaceChildren(...kids);
    }
    return {
      id: "gravity",
      title: "Тяготение",
      hint: "Орбиты, радуга, часы у массы",
      el: L.el,
      activate() {
        sync();
        compute();
        draw();
        passport();
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF8, s);
        if (!["orbit", "rays", "clocks"].includes(st.sub)) st.sub = "orbit";
      },
      exportCanvas: () => canvas,
      exportSvg: () => {
        const s = new SvgContext(canvas.width, canvas.height);
        svgOver = s;
        try {
          draw();
        } finally {
          svgOver = null;
        }
        draw();
        return s.toString();
      }
    };
  }

  // src/ui/modes/heat.js
  var DEF9 = { sub: "particle", va: 0.15, vb: 2.5, rate: 1, T: 0.15, w: 10, seed: 3 };
  function createHeat(ctx2) {
    const L = instrument("heat");
    let st = { ...DEF9 };
    const canvas = canvasIn(L.stage);
    let svgOver = null;
    let gas = null, hist = [], running = false, raf = 0;
    const redraw = rafThrottle(() => {
      draw();
      passport();
    });
    const subSeg = seg([["particle", "одна частица"], ["gas", "газ"], ["contact", "контакт двух газов"], ["glow", "свечение"]], st.sub, (v) => {
      st.sub = v;
      sync();
      if (v === "contact") restartGas();
      redraw();
      ctx2.onState();
    });
    const sl = {
      va: slider({ label: "Газ А: средняя скорость частиц", min: 0.02, max: 4, step: 0.01, value: st.va, show: (v) => fmt(v, 2), onInput: (v) => {
        st.va = v;
        restartGas();
        ctx2.onState();
      } }),
      vb: slider({ label: "Газ Б: средняя скорость частиц", min: 0.02, max: 4, step: 0.01, value: st.vb, show: (v) => fmt(v, 2), onInput: (v) => {
        st.vb = v;
        restartGas();
        ctx2.onState();
      } }),
      rate: slider({ label: "Темп обмена между газами", min: 0.1, max: 3, step: 0.05, value: st.rate, show: (v) => "×" + fmt(v, 2), onInput: (v) => {
        st.rate = v;
        ctx2.onState();
      } }),
      T: slider({ label: "Температура тела T (в ħω_m/k)", min: 0.02, max: 3, step: 5e-3, value: st.T, show: (v) => fmt(v, 3), onInput: (v) => {
        st.T = v;
        redraw();
        ctx2.onState();
      } }),
      w: slider({ label: "Ширина видимой полосы ±", min: 2, max: 30, step: 0.5, value: st.w, show: (v) => fmt(v, 1) + "°", onInput: (v) => {
        st.w = v;
        redraw();
        ctx2.onState();
      } })
    };
    const playBtn = h("button", { class: "btn", onclick: () => running ? stop() : start() }, "❚❚ пауза");
    const againBtn = h("button", { class: "btn", onclick: () => restartGas() }, "↺ заново");
    const ctlRow = h("div", { class: "row" }, playBtn, againBtn);
    const presetBox = h("div", { class: "presets" });
    const PRE = [
      ["Медленный и быстрый", { va: 0.15, vb: 2.5 }],
      ["Оба медленные (оба T < 0)", { va: 0.1, vb: 0.5 }],
      ["Оба быстрые (оба T > 0)", { va: 2, vb: 3.5 }]
    ];
    for (const [t, p] of PRE) presetBox.append(h("button", { onclick: () => {
      Object.assign(st, p);
      sl.va.set(st.va);
      sl.vb.set(st.vb);
      restartGas();
      ctx2.onState();
    } }, t));
    L.left.append(
      h("h2", null, "Тепло"),
      h("p", { class: "lede" }, "Температура — это то, как быстро растёт число доступных состояний с энергией: T = Ω/(dΩ/dE). Энергия частицы E = m cos θ падает с ростом скорости, и у числа состояний есть максимум — при скорости 1. За ним температура меняет знак."),
      subSeg,
      sl.va,
      sl.vb,
      sl.rate,
      ctlRow,
      presetBox,
      sl.T,
      sl.w
    );
    function sync() {
      subSeg.set(st.sub);
      const c = st.sub === "contact";
      sl.va.hidden = sl.vb.hidden = sl.rate.hidden = !c;
      ctlRow.hidden = !c;
      presetBox.hidden = !c;
      sl.T.hidden = sl.w.hidden = st.sub !== "glow";
      L.note.textContent = {
        particle: "Одна частица массы 1: температура оболочки энергии как функция скорости. Золото — ортогональный мир, серебро — наш.",
        gas: "Разреженный идеальный газ: средняя энергия частицы при температуре T. Ось — обратная температура β = 1/T, чтобы уместить и плюс, и минус бесконечность.",
        contact: "Два газа по 400 частиц сталкиваются внутри себя и друг с другом. Столкновение сохраняет вектор энергии-импульса пары и массы; новое направление выбирается случайно и равновероятно.",
        glow: "Излучение нагретого тела по формулам Игана. Ось — угол φ на окружности дисперсии: слева медленный свет, справа бесконечно быстрый."
      }[st.sub];
      if (c && !running) start();
      else if (!c) stop();
    }
    function restartGas() {
      const R = rng(st.seed + Math.round(st.va * 100) * 7 + Math.round(st.vb * 100) * 13);
      gas = { A: makeGas(400, st.va, R), B: makeGas(400, st.vb, R), R, step: 0 };
      hist = [{ a: meanEnergy(gas.A), b: meanEnergy(gas.B) }];
      draw();
      passport();
    }
    function loop() {
      if (!running) return;
      if (gas && hist.length < 400) {
        stepGases(gas.A, gas.B, gas.R, 150, Math.round(25 * st.rate));
        gas.step++;
        hist.push({ a: meanEnergy(gas.A), b: meanEnergy(gas.B) });
        draw();
        if (gas.step % 8 === 0) passport();
      }
      raf = requestAnimationFrame(loop);
    }
    function start() {
      if (running) return;
      running = true;
      playBtn.textContent = "❚❚ пауза";
      if (!gas) restartGas();
      raf = requestAnimationFrame(loop);
    }
    function stop() {
      running = false;
      cancelAnimationFrame(raf);
      playBtn.textContent = "▶ пуск";
    }
    function fit() {
      const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      const g2 = svgOver || canvas.getContext("2d");
      g2.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { g: g2, W, H };
    }
    function frame2(g2, T, box, xr, yr, xl, yl, xt, yt) {
      const { x, y, w, h: hh } = box;
      const X = (v) => x + (v - xr[0]) / (xr[1] - xr[0]) * w, Y = (v) => y + hh - (v - yr[0]) / (yr[1] - yr[0]) * hh;
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.strokeRect(x, y, w, hh);
      g2.fillStyle = T.dim;
      g2.font = "12.5px Spectral, serif";
      for (const v of xt) {
        g2.strokeStyle = T.grid;
        g2.beginPath();
        g2.moveTo(X(v[0]), y);
        g2.lineTo(X(v[0]), y + hh);
        g2.stroke();
        g2.fillText(v[1], X(v[0]) - 8, y + hh + 16);
      }
      for (const v of yt) {
        g2.strokeStyle = T.grid;
        g2.beginPath();
        g2.moveTo(x, Y(v[0]));
        g2.lineTo(x + w, Y(v[0]));
        g2.stroke();
        g2.fillText(v[1], x - 36, Y(v[0]) + 4);
      }
      g2.fillText(xl, x + w - g2.measureText(xl).width, y + hh + 32);
      g2.fillText(yl, x, y - 8);
      return { X, Y };
    }
    function curve2(g2, pts, col, w = 2.2) {
      g2.strokeStyle = col;
      g2.lineWidth = w;
      g2.beginPath();
      let pen = false;
      for (const p of pts) {
        if (!p || !isFinite(p[0]) || !isFinite(p[1])) {
          pen = false;
          continue;
        }
        if (pen) g2.lineTo(p[0], p[1]);
        else {
          g2.moveTo(p[0], p[1]);
          pen = true;
        }
      }
      g2.stroke();
    }
    function draw() {
      const { g: g2, W, H } = fit(), T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      const box = { x: 70, y: 36, w: W - 100, h: H - 100 };
      if (st.sub === "particle") {
        const { X, Y } = frame2(
          g2,
          T,
          box,
          [0, 90],
          [-3, 3],
          "угол мировой линии θ (скорость v = tg θ)",
          "температура T (в долях m)",
          [[0, "0"], [30, "30° v=0,58"], [45, "45° v=1"], [60, "60° v=1,73"], [90, "90° v=∞"]],
          [[-3, "−3"], [-2, "−2"], [-1, "−1"], [0, "0"], [1, "1"], [2, "2"], [3, "3"]]
        );
        const pts = [], ours = [];
        for (let i = 1; i < 900; i++) {
          const th = i / 900 * 90 * DEG, E = Math.cos(th);
          const t = particleT(1, E);
          pts.push(Math.abs(t) < 3.2 && Math.abs(th / DEG - 45) > 0.15 ? [X(th / DEG), Y(t)] : null);
          const v = Math.tan(th);
          if (v < 0.999) {
            const Eo = 1 / Math.sqrt(1 - v * v);
            const to = particleT(-1, Eo);
            ours.push(to < 3.2 ? [X(th / DEG), Y(to)] : null);
          }
        }
        curve2(g2, ours, T.ours, 1.8);
        curve2(g2, pts, T.ortho);
        g2.strokeStyle = T.accent;
        g2.setLineDash([4, 4]);
        g2.beginPath();
        g2.moveTo(X(45), box.y);
        g2.lineTo(X(45), box.y + box.h);
        g2.stroke();
        g2.setLineDash([]);
        g2.fillStyle = T.ortho;
        g2.fillText("медленные: T чуть ниже нуля", X(4), Y(-0.35));
        g2.fillText("быстрые: T > 0", X(62), Y(0.6));
        g2.fillStyle = T.ours;
        g2.fillText("наш мир: T растёт со скоростью", X(18), Y(1.6));
      } else if (st.sub === "gas") {
        const { X, Y } = frame2(
          g2,
          T,
          box,
          [-10, 10],
          [0, 1],
          "β = 1/T",
          "средняя энергия частицы ⟨E⟩ (в долях m)",
          [[-10, "−10"], [-5, "−5"], [0, "0 (T = ±∞)"], [5, "5"], [10, "10"]],
          [[0, "0"], [0.25, "0,25"], [0.5, "0,5"], [ZERO_BETA_ENERGY, "0,589"], [0.75, "0,75"], [1, "1"]]
        );
        const pts = [];
        for (let i = 0; i <= 400; i++) {
          const b = -10 + 20 * i / 400;
          pts.push([X(b), Y(gasMeanEnergy(b))]);
        }
        curve2(g2, pts, T.ortho);
        g2.fillStyle = T.dim;
        g2.fillText("T < 0: медленное вещество", X(-9.5), Y(0.95) + 18);
        g2.fillText("T > 0: быстрый газ", X(4), Y(0.15));
        g2.fillText("T → 0⁻: всё покоится, ⟨E⟩ → m", X(-9.5), Y(1) - 6);
        g2.fillText("T → 0⁺: всё бесконечно быстро, ⟨E⟩ → 0", X(1.5), Y(0.03) - 4);
      } else if (st.sub === "contact") {
        const half = { x: box.x, y: box.y, w: box.w * 0.62, h: box.h };
        const n = Math.max(2, hist.length);
        const { X, Y } = frame2(g2, T, half, [0, Math.max(60, n)], [0, 1], "шаги обмена", "⟨E⟩ частицы (в долях m)", [[0, "0"]], [[0, "0"], [ZERO_BETA_ENERGY, "0,589 (T = ±∞)"], [1, "1"]]);
        g2.strokeStyle = T.accent;
        g2.setLineDash([3, 4]);
        g2.beginPath();
        g2.moveTo(half.x, Y(ZERO_BETA_ENERGY));
        g2.lineTo(half.x + half.w, Y(ZERO_BETA_ENERGY));
        g2.stroke();
        g2.setLineDash([]);
        curve2(g2, hist.map((p, i) => [X(i), Y(p.a)]), T.ortho);
        curve2(g2, hist.map((p, i) => [X(i), Y(p.b)]), T.ok);
        g2.fillStyle = T.ortho;
        g2.fillText("газ А", X(1) + 4, Y(hist[0].a) - 6);
        g2.fillStyle = T.ok;
        g2.fillText("газ Б", X(1) + 4, Y(hist[0].b) - 6);
        const hb = { x: box.x + box.w * 0.7, y: box.y, w: box.w * 0.3, h: box.h };
        g2.strokeStyle = T.axis;
        g2.strokeRect(hb.x, hb.y, hb.w, hb.h);
        g2.fillStyle = T.dim;
        g2.fillText("угол θ частиц (0° … 90°)", hb.x, hb.y - 8);
        if (gas) for (const [arr, col, k] of [[gas.A, T.ortho, 0], [gas.B, T.ok, 1]]) {
          const bins = new Array(30).fill(0);
          for (let i = 0; i < arr.length / 4; i++) {
            const th = Math.acos(Math.max(-1, Math.min(1, arr[4 * i])));
            bins[Math.min(29, Math.floor(th / (Math.PI / 2) * 30))]++;
          }
          const mx = Math.max(...bins) || 1;
          g2.fillStyle = col;
          g2.globalAlpha = 0.6;
          bins.forEach((c, i) => {
            const bw = hb.w / 30;
            const hh2 = c / mx * (hb.h / 2 - 8);
            g2.fillRect(hb.x + i * bw, hb.y + (k + 1) * hb.h / 2 - hh2, bw - 1, hh2);
          });
          g2.globalAlpha = 1;
        }
      } else {
        const b = band(st.w * DEG);
        const { X, Y } = frame2(
          g2,
          T,
          box,
          [0, 90],
          [0, 1.05],
          "угол φ на окружности дисперсии: 0° — медленный свет, 90° — бесконечно быстрый",
          "мощность излучения (норм.)",
          [[0, "0°"], [b.red / DEG, "кр."], [45, "45°"], [b.violet / DEG, "фиол."], [90, "90°"]],
          [[0, "0"], [0.5, "0,5"], [1, "1"]]
        );
        for (let i = 0; i < 300; i++) {
          const ph = (i + 0.5) / 300 * Math.PI / 2;
          if (isVisible(ph, b)) {
            g2.fillStyle = cssOfNm(nmOfPhi(ph, b), 0.18);
            g2.fillRect(X(ph / DEG), box.y, box.w / 300 + 1, box.h);
          }
        }
        const spec = (fn) => {
          const arr = [];
          let mx = 0;
          for (let i = 1; i < 600; i++) {
            const ph = i / 600 * Math.PI / 2;
            const v = fn(Math.cos(ph), st.T) * Math.sin(ph);
            arr.push([ph, v]);
            mx = Math.max(mx, v);
          }
          return arr.map(([ph, v]) => [X(ph / DEG), Y(v / (mx || 1))]);
        };
        curve2(g2, spec(classicalI), T.dim, 1.4);
        curve2(g2, spec(planckI), T.ortho, 2.4);
        g2.fillStyle = T.dim;
        g2.fillText("классический предел (серый)", box.x + 10, box.y + 18);
        const c = glowColor();
        g2.fillStyle = c.css;
        g2.beginPath();
        g2.arc(box.x + box.w - 40, box.y + 40, 26, 0, 2 * Math.PI);
        g2.fill();
        g2.strokeStyle = T.line;
        g2.stroke();
        g2.fillStyle = T.dim;
        g2.fillText("цвет тела", box.x + box.w - 70, box.y + 84);
      }
    }
    function glowColor() {
      const b = band(st.w * DEG);
      let r = 0, gg = 0, bb = 0, vis = 0, tot = 0;
      for (let i = 1; i < 600; i++) {
        const ph = i / 600 * Math.PI / 2, p = planckI(Math.cos(ph), st.T) * Math.sin(ph);
        tot += p;
        if (isVisible(ph, b)) {
          const c = linearLightOfNm(nmOfPhi(ph, b));
          r += c[0] * p;
          gg += c[1] * p;
          bb += c[2] * p;
          vis += p;
        }
      }
      const M2 = Math.max(r, gg, bb) || 1;
      const k = Math.min(1, vis / (tot || 1) * 6);
      return { css: `rgb(${toByte(r / M2 * k)},${toByte(gg / M2 * k)},${toByte(bb / M2 * k)})`, visFrac: vis / (tot || 1) };
    }
    function tempText(e) {
      const b = betaOfEnergy(e);
      if (!isFinite(b)) return b > 0 ? "0⁺" : "0⁻";
      if (Math.abs(b) < 1e-3) return "±∞";
      return fmt(1 / b, 3);
    }
    function passport() {
      const kids = [h("h2", null, "Паспорт")];
      if (st.sub === "particle") {
        kids.push(
          facts([["Ω(E) у них", "∝ E·√(m² − E²)"], ["Ω(E) у нас", "∝ E·√(E² − m²)"], ["максимум Ω у них", "E = m/√2, v = 1"], ["T у них", "E(m² − E²)/(m² − 2E²)"]]),
          h(
            "div",
            { class: "explain" },
            h("p", null, "У нас с ростом энергии число состояний растёт всегда, и температура положительна. У них оболочка энергии — окружность радиуса √(m² − E²) в импульсном пространстве: она растёт, пока частица медленнее 1, и сжимается, когда быстрее."),
            h("p", null, "Поэтому медленная частица имеет температуру чуть ниже нуля, на скорости 1 температура проходит через ±∞, а очень быстрая — к нулю сверху. Отрицательная температура «горячее бесконечной»: энергия всегда течёт от T < 0 к T > 0.")
          )
        );
      } else if (st.sub === "gas") {
        kids.push(
          facts([["⟨E⟩ при T = ±∞", "3π/16·m ≈ 0,589m"], ["T → 0⁻", "⟨E⟩ → m (покой)"], ["T → 0⁺", "⟨E⟩ → 0 (бесконечные скорости)"]]),
          h("div", { class: "formula" }, "Z ∝ ∫₀¹ exp(−βm√(1 − s²))·s² ds,  s = p/m\n⟨E⟩ = m·⟨√(1 − s²)⟩"),
          h("div", { class: "explain" }, h("p", null, "Обычное, медленное вещество ортогонального мира живёт при небольшой отрицательной температуре. Нагреть его — значит разогнать частицы, то есть отнять у него энергию: β растёт от −∞ к 0 и дальше, а энергия падает."))
        );
      } else if (st.sub === "contact" && hist.length) {
        const a = hist[hist.length - 1].a, b = hist[hist.length - 1].b, a0 = hist[0].a, b0 = hist[0].b;
        kids.push(
          facts([
            ["газ А: ⟨E⟩", fmt(a, 4) + " (было " + fmt(a0, 3) + ")", "ortho"],
            ["газ А: T (по ⟨E⟩)", tempText(a), "ortho"],
            ["газ Б: ⟨E⟩", fmt(b, 4) + " (было " + fmt(b0, 3) + ")"],
            ["газ Б: T (по ⟨E⟩)", tempText(b)],
            ["сумма энергий", fmt(a + b, 6)],
            ["шагов", String(gas ? gas.step : 0)]
          ]),
          h(
            "div",
            { class: "explain" },
            h("p", null, a0 > b0 + 0.02 ? "Полная энергия течёт от А к Б: " + (betaOfEnergy(a0) < 0 && betaOfEnergy(b0) > 0 ? "от отрицательной температуры к положительной — отрицательная горячее." : "от горячего к холодному в смысле T = Ω/Ω′.") + " Но полная энергия здесь противоположна кинетической: у А она падает — его частицы разгоняются; у Б растёт — частицы тормозятся." : b0 > a0 + 0.02 ? "Полная энергия течёт от Б к А, кинетическая — наоборот: частицы Б разгоняются, частицы А тормозятся." : "Газы почти в равновесии."),
            h("p", null, "У Игана это сказано так: система с отрицательной температурой получает кинетическую энергию от системы с положительной. Температуры — оценка по средней энергии, как если бы каждый газ был в равновесии.")
          )
        );
      } else if (st.sub === "glow") {
        const c = glowColor();
        kids.push(
          facts([["T", fmt(st.T, 3)], ["доля видимого света", fmt(c.visFrac * 100, 2) + " %"], ["цвет", h("span", { style: { color: c.css } }, "■■■")]]),
          h("div", { class: "formula" }, "u(ω) ∝ ω²√(ω²_m − ω²)/(e^{ω/T} − 1)\nI(ω) ∝ ω(ω²_m − ω²)/(e^{ω/T} − 1)\nω = ω_m cos φ"),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Испускаемая мощность сильнее всего у ω → 0, то есть у бесконечно быстрого света за фиолетовым краем. Классический предел — перевёрнутая парабола с пиком там же. Ультрафиолетовой катастрофы нет: частоты ограничены сверху ω_m."),
            h("p", null, "Газ фотонов всегда имеет положительную температуру: свет, рождаясь, открывает новые состояния. Обычное вещество при T < 0 «горячее» любого света — энергия течёт от вещества к свету, вещество теряет полную энергию и разгоняется. Если рождение света не сдержано, оно кончается разлётом вещества в релятивистский газ; у Игана от этого спасают квантовые законы твёрдого тела и управляемое, неравновесное свечение — так светятся растения его мира.")
          )
        );
      }
      kids.push(h("p", { class: "model" }, "Формулы — из заметок Игана «Riemannian Thermodynamics» и «[Extra]». Газ в «контакте» — расчёт столкновений; «температура» по средней энергии — оценка."));
      L.right.replaceChildren(...kids);
    }
    return {
      id: "heat",
      title: "Тепло",
      hint: "Температура, газ, свечение",
      el: L.el,
      activate() {
        sync();
        if (st.sub === "contact" && !gas) restartGas();
        draw();
        passport();
      },
      deactivate() {
        stop();
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF9, s);
        if (!["particle", "gas", "contact", "glow"].includes(st.sub)) st.sub = "particle";
        for (const k of Object.keys(sl)) sl[k].set(st[k]);
        gas = null;
      },
      exportCanvas: () => canvas,
      exportSvg: () => {
        const s = new SvgContext(canvas.width, canvas.height);
        svgOver = s;
        try {
          draw();
        } finally {
          svgOver = null;
        }
        draw();
        return s.toString();
      }
    };
  }

  // src/ui/chart.js
  function fitCanvas(canvas, over) {
    const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    const g2 = over || canvas.getContext("2d");
    g2.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { g: g2, W, H };
  }
  function frame(g2, T, box, xr, yr, xl, yl, xt, yt, log = {}) {
    const { x, y, w, h: h2 } = box;
    const tx = log.x ? Math.log10 : (v) => v, ty = log.y ? Math.log10 : (v) => v;
    const X = (v) => x + (tx(v) - tx(xr[0])) / (tx(xr[1]) - tx(xr[0])) * w;
    const Y = (v) => y + h2 - (ty(v) - ty(yr[0])) / (ty(yr[1]) - ty(yr[0])) * h2;
    g2.strokeStyle = T.axis;
    g2.lineWidth = 1;
    g2.strokeRect(x, y, w, h2);
    g2.fillStyle = T.dim;
    g2.font = "12.5px Spectral, serif";
    for (const v of xt || []) {
      g2.strokeStyle = T.grid;
      g2.beginPath();
      g2.moveTo(X(v[0]), y);
      g2.lineTo(X(v[0]), y + h2);
      g2.stroke();
      g2.fillText(v[1], X(v[0]) - 8, y + h2 + 16);
    }
    for (const v of yt || []) {
      g2.strokeStyle = T.grid;
      g2.beginPath();
      g2.moveTo(x, Y(v[0]));
      g2.lineTo(x + w, Y(v[0]));
      g2.stroke();
      g2.fillText(v[1], x - 6 - g2.measureText(v[1]).width, Y(v[0]) + 4);
    }
    if (xl) g2.fillText(xl, x + w - g2.measureText(xl).width, y + h2 + 32);
    if (yl) g2.fillText(yl, x, y - 8);
    return { X, Y };
  }
  function curve(g2, pts, col, w = 2.2, dash) {
    g2.strokeStyle = col;
    g2.lineWidth = w;
    if (dash) g2.setLineDash(dash);
    g2.beginPath();
    let pen = false;
    for (const p of pts) {
      if (!p || !isFinite(p[0]) || !isFinite(p[1])) {
        pen = false;
        continue;
      }
      if (pen) g2.lineTo(p[0], p[1]);
      else {
        g2.moveTo(p[0], p[1]);
        pen = true;
      }
    }
    g2.stroke();
    if (dash) g2.setLineDash([]);
  }
  function arrow(g2, x0, y0, x1, y1, col, w = 2, head = 8) {
    g2.strokeStyle = col;
    g2.fillStyle = col;
    g2.lineWidth = w;
    g2.beginPath();
    g2.moveTo(x0, y0);
    g2.lineTo(x1, y1);
    g2.stroke();
    const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
    if (L < 2) return;
    const hh = Math.min(head, L * 0.5);
    g2.beginPath();
    g2.moveTo(x1, y1);
    g2.lineTo(x1 - hh * Math.cos(a - 0.4), y1 - hh * Math.sin(a - 0.4));
    g2.lineTo(x1 - hh * Math.cos(a + 0.4), y1 - hh * Math.sin(a + 0.4));
    g2.closePath();
    g2.fill();
  }
  function label(g2, T, s, x, y, col) {
    g2.fillStyle = col || T.dim;
    g2.font = "12.5px Spectral, serif";
    g2.fillText(s, x, y);
  }

  // src/core/cosmos.js
  function rhs(sigma, p, a) {
    const k = p.k, mu = p.mu || 0, L = p.lam || 0, rh = p.rh || 0;
    if (sigma > 0) return k + 2 * mu / a + (rh - L) * a * a;
    return -k + 2 * mu / a + (rh + L) * a * a;
  }
  var dF = (sigma, p, a) => {
    const h2 = 1e-6 * Math.max(1e-3, a);
    return (rhs(sigma, p, a + h2) - rhs(sigma, p, a - h2)) / (2 * h2);
  };
  function vacuumShape(p) {
    const s = (p.rh || 0) - (p.lam || 0);
    if (Math.abs(s) < 1e-9) return "R4";
    return s < 0 ? "S4" : "H4";
  }
  function history2(sigma, p, opts = {}) {
    const tauMax = opts.tauMax || 12, aCap = opts.aCap || 8, maxSteps = opts.maxSteps || 2e4;
    let a = opts.a0 || ((p.mu || 0) > 0 ? 1e-4 : 1e-6);
    let F0 = rhs(sigma, p, a), v, tau, pts, bounce = false;
    if (F0 > 0) {
      v = Math.sqrt(F0);
      tau = (p.mu || 0) > 0 ? Math.pow(a, 1.5) / (1.5 * Math.sqrt(2 * p.mu)) : a;
      pts = [[0, 0], [tau, a]];
    } else {
      let x = a;
      while (x < aCap && rhs(sigma, p, x) <= 0) x *= 1.02;
      if (x >= aCap) return { pts: [[0, a]], end: "none" };
      let lo = x / 1.02;
      for (let i = 0; i < 80; i++) {
        const m = (lo + x) / 2;
        if (rhs(sigma, p, m) > 0) x = m;
        else lo = m;
      }
      a = x;
      v = 1e-9;
      tau = 0;
      pts = [[0, a]];
      bounce = true;
    }
    let end = "time", apex = null;
    const acc = (x) => dF(sigma, p, x) / 2;
    for (let i = 0; i < maxSteps && tau < tauMax; i++) {
      const dt = Math.min(0.01, 0.02 * a / (Math.abs(v) + 1e-9));
      const k1a = v, k1v = acc(a);
      const k2a = v + 0.5 * dt * k1v, k2v = acc(Math.max(1e-9, a + 0.5 * dt * k1a));
      const k3a = v + 0.5 * dt * k2v, k3v = acc(Math.max(1e-9, a + 0.5 * dt * k2a));
      const k4a = v + dt * k3v, k4v = acc(Math.max(1e-9, a + dt * k3a));
      const an = a + dt / 6 * (k1a + 2 * k2a + 2 * k3a + k4a), vn = v + dt / 6 * (k1v + 2 * k2v + 2 * k3v + k4v);
      if (v > 0 && vn <= 0 && !apex) apex = [tau + dt, an];
      tau += dt;
      a = an;
      v = vn;
      const F = rhs(sigma, p, Math.max(a, 1e-9));
      if (F > 0 && Math.abs(v) > 1e-3) v = Math.sign(v) * Math.sqrt(F);
      if (v < 0 && a <= 1e-4 || !isFinite(a)) {
        pts.push([tau, 0]);
        end = "crunch";
        break;
      }
      pts.push([tau, a]);
      if (a > aCap) {
        end = "open";
        break;
      }
    }
    return { pts, end, apex, bounce };
  }
  function aMax(sigma, p) {
    let lo = (p.mu || 0) > 0 ? 1e-6 : 1e-9, hi = lo;
    if (!(rhs(sigma, p, lo) > 0)) return 0;
    for (let i = 0; i < 200; i++) {
      hi *= 1.5;
      if (hi > 1e7) return Infinity;
      if (rhs(sigma, p, hi) <= 0) break;
    }
    if (rhs(sigma, p, hi) > 0) return Infinity;
    for (let i = 0; i < 100; i++) {
      const m = (lo + hi) / 2;
      if (rhs(sigma, p, m) > 0) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  }
  function lifetime(sigma, p) {
    const A = aMax(sigma, p);
    if (!isFinite(A) || A <= 0) return Infinity;
    const n = 4e3;
    let s = 0;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n * Math.PI / 2, a = A * Math.sin(u) ** 2, da = A * 2 * Math.sin(u) * Math.cos(u) * (Math.PI / 2 / n);
      const F = rhs(sigma, p, a);
      if (F > 0) s += da / Math.sqrt(F);
    }
    return 2 * s;
  }
  function sphereRadius(p) {
    const s = (p.lam || 0) - (p.rh || 0);
    return s > 0 ? 1 / Math.sqrt(s) : Infinity;
  }
  function growth(sigma, p, opts = {}) {
    const tauMax = opts.tauMax || 14, aCap = opts.aCap || 6, mu = p.mu || 0;
    const acc = (a2) => dF(sigma, p, a2) / 2;
    let a = 1e-3, v = Math.sqrt(rhs(sigma, p, a)), tau = Math.pow(a, 1.5) / (1.5 * Math.sqrt(2 * mu));
    let d = a, dv = v;
    const pts = [[tau, a, d]];
    const f2 = (y) => {
      const [A, V, Dd, DV] = y;
      return [V, acc(A), DV, -2 * V / A * DV + 3 * mu / (A * A * A) * Dd];
    };
    let end = "time";
    for (let i = 0; i < 4e4 && tau < tauMax; i++) {
      const dt = Math.min(5e-3, 0.01 * a / (Math.abs(v) + 1e-9));
      const y = [a, v, d, dv];
      const k1 = f2(y), k2 = f2(y.map((q, j) => q + 0.5 * dt * k1[j])), k3 = f2(y.map((q, j) => q + 0.5 * dt * k2[j])), k4 = f2(y.map((q, j) => q + dt * k3[j]));
      [a, v, d, dv] = y.map((q, j) => q + dt / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
      tau += dt;
      if (!(a > 2e-3) && v < 0) {
        end = "crunch";
        break;
      }
      if (a > aCap) {
        end = "open";
        break;
      }
      pts.push([tau, a, d]);
    }
    return { pts, end };
  }
  function topHat(sigma, p, deltaI, aI = 0.02) {
    const mu = p.mu || 0, muL = mu * (1 + deltaI);
    const v2 = rhs(sigma, p, aI);
    const kL = sigma > 0 ? v2 - 2 * muL / aI + (p.lam || 0) * aI * aI : -(v2 - 2 * muL / aI - (p.lam || 0) * aI * aI);
    const pl = { k: kL, mu: muL, lam: p.lam || 0, rh: 0 };
    const lump = history2(sigma, pl, { tauMax: 60, aCap: 60 });
    const bg = history2(sigma, { ...p, rh: 0 }, { tauMax: 60, aCap: 60 });
    const tEnd = (h2) => h2.end === "crunch" ? h2.pts[h2.pts.length - 1][0] : Infinity;
    return { lump: lump.pts, bg: bg.pts, tLump: tEnd(lump), tBg: tEnd(bg), kL };
  }
  function tides(p, a) {
    const F = rhs(1, p, a), app = dF(1, p, a) / 2;
    return { Kt: -app / a, Ks: (p.k - F) / (a * a) };
  }
  var tideAt = (t, theta) => Math.cos(theta) ** 2 * t.Kt + Math.sin(theta) ** 2 * t.Ks;

  // src/ui/modes/cosmos.js
  var DEF10 = { sub: "shape", k: 1, mu: 0.3, lam: 0.25, rh: 0, pole: 0, d0: 0.5, when: 0.15 };
  var SUBS = ["shape", "dust", "growth", "tides"];
  var SHAPE = { S4: "четырёхсфера S⁴", R4: "плоское четырёхмерие R⁴", H4: "гиперболическое четырёхмерие H⁴" };
  function createCosmos(ctx2) {
    const L = instrument("cosmos");
    let st = { ...DEF10 };
    const canvas = canvasIn(L.stage);
    let svgOver = null;
    const redraw = rafThrottle(() => {
      draw();
      passport();
    });
    const changed = () => {
      redraw();
      ctx2.onState();
    };
    const subSeg = seg([["shape", "форма и ось времени"], ["dust", "пыль и Большой взрыв"], ["growth", "рост комков"], ["tides", "приливы и полюса"]], st.sub, (v) => {
      st.sub = v;
      sync();
      changed();
    });
    const kSeg = seg([["1", "k = +1"], ["0", "k = 0"], ["-1", "k = −1"]], String(st.k), (v) => {
      st.k = Number(v);
      changed();
    });
    const sl = {
      lam: slider({ label: "Космологическая постоянная λ = Λ/3", min: -0.5, max: 1, step: 5e-3, value: st.lam, show: (v) => fmt(v, 3), onInput: (v) => {
        st.lam = v;
        changed();
      } }),
      rh: slider({ label: "Изотропное вещество (8π/3)ρ_h", min: 0, max: 1, step: 5e-3, value: st.rh, show: (v) => fmt(v, 3), onInput: (v) => {
        st.rh = v;
        changed();
      } }),
      mu: slider({ label: "Выстроенная пыль μ = (4π/3)ρ₀", min: 0, max: 1.5, step: 5e-3, value: st.mu, show: (v) => fmt(v, 3), onInput: (v) => {
        st.mu = v;
        changed();
      } }),
      d0: slider({ label: "Начальный контраст комка δ₀ (линейно при a = 1)", min: 0.02, max: 3, step: 0.01, value: st.d0, show: (v) => fmt(v, 2), onInput: (v) => {
        st.d0 = v;
        changed();
      } }),
      when: slider({ label: "Момент истории (доля пути)", min: 0.02, max: 0.98, step: 0.01, value: st.when, show: (v) => fmt(v * 100, 0) + " %", onInput: (v) => {
        st.when = v;
        changed();
      } }),
      pole: slider({ label: "Где выбран «полюс» — ось времени", min: -90, max: 90, step: 1, value: st.pole, show: (v) => fmt(v, 0) + "°", onInput: (v) => {
        st.pole = v;
        changed();
      } })
    };
    const presetBox = h("div", { class: "presets" });
    const PRE = [
      ["Четырёхсфера", { sub: "shape", lam: 0.25, rh: 0 }],
      ["Вещество гасит λ: плоско", { sub: "shape", lam: 0.25, rh: 0.25 }],
      ["Гиперболический мир", { sub: "shape", lam: 0, rh: 0.2 }],
      ["Пыль: взрыв и сжатие", { sub: "dust", k: 1, mu: 0.3, lam: 0.25 }],
      ["Пыль без λ: вечный разлёт", { sub: "dust", k: 1, mu: 0.3, lam: 0 }],
      ["Комки в мире с пылью", { sub: "growth", k: 1, mu: 0.3, lam: 0.25, d0: 0.5 }],
      ["Приливы: пыль и λ", { sub: "tides", k: 1, mu: 0.3, lam: 0.25, when: 0.15 }],
      ["Приливы в четырёхсфере", { sub: "tides", k: 1, mu: 0, lam: 0.25, when: 0.5 }]
    ];
    for (const [t, p] of PRE) presetBox.append(h("button", { onclick: () => {
      st = { ...st, ...p };
      pushControls();
      sync();
      changed();
    } }, t));
    L.left.append(
      h("h2", null, "Космос"),
      h("p", { class: "lede" }, "Однородный мир: ds² = dτ² + a(τ)²·dΣ². У Игана уравнение Фридмана то же, что у нас, но знаки при кривизне k и при Λ обратные: a′² = k + (8π/3)ρa² − (Λ/3)a²."),
      subSeg,
      presetBox,
      kSeg,
      sl.lam,
      sl.rh,
      sl.mu,
      sl.d0,
      sl.when,
      sl.pole
    );
    function pushControls() {
      subSeg.set(st.sub);
      kSeg.set(String(st.k));
      for (const k of Object.keys(sl)) sl[k].set(st[k]);
    }
    const params = () => st.sub === "shape" ? { k: 1, mu: 0, lam: st.lam, rh: st.rh } : { k: st.k, mu: st.mu, lam: st.lam, rh: 0 };
    const needDust = () => st.sub === "growth" && !(st.mu > 0);
    function sync() {
      subSeg.set(st.sub);
      const shape = st.sub === "shape";
      kSeg.hidden = shape;
      sl.mu.hidden = shape;
      sl.rh.hidden = !shape;
      sl.pole.hidden = !shape;
      sl.d0.hidden = st.sub !== "growth";
      sl.when.hidden = st.sub !== "tides";
      if (st.sub === "growth") {
        L.note.textContent = "Вверху — линейный рост малого контраста плотности δ (логарифмически) на фоне a(τ): золото — у них, серебро — у нас. Внизу — сферический комок с начальным контрастом δ₀: его радиус R(τ) (сплошная) и размер мира a(τ) (пунктир). Комок схлопывается раньше мира — так рождается структура.";
        return;
      }
      if (st.sub === "tides") {
        L.note.textContent = "Приливная кривизна K для частицы, летящей под углом θ к пыли: K > 0 — соседи сближаются (фокусировка), K < 0 — расходятся. Слева — K(θ) в выбранный момент, справа — K для покоящихся (θ = 0) и бесконечно быстрых (θ = 90°) частиц по всей истории мира у них.";
        return;
      }
      L.note.textContent = shape ? "Без выстроенной пыли. Золото — график a(τ) и его зеркало; для четырёхсферы это большой круг, и «начало времени» — просто полюс выбранной оси. Поверните ось ползунком: сечения «пространство в момент τ» поворачиваются вместе с ней. Серебро — наш мир при тех же числах." : "Пыль — вещество, мировые линии которого смотрят в одну сторону. Тогда ось времени выделена, и у a = 0 плотность бесконечна: настоящая особенность. Золото — у них, серебро — у нас при тех же k, μ, λ.";
    }
    function draw() {
      const { g: g2, W, H } = fitCanvas(canvas, svgOver), T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      const p = params();
      const isSphere = st.sub === "shape" && vacuumShape(p) === "S4";
      if (isSphere) {
        drawSphere(g2, T, W, H, p);
        return;
      }
      if (st.sub === "growth") {
        if (needDust()) {
          label(g2, T, "Для комков нужна пыль: поставьте μ > 0.", 30, 40, T.warn);
          return;
        }
        drawGrowth(g2, T, W, H, p);
        return;
      }
      if (st.sub === "tides") {
        drawTides(g2, T, W, H, p);
        return;
      }
      const ho = history2(1, p, { tauMax: 14, aCap: 6 }), hu = history2(-1, p, { tauMax: 14, aCap: 6 });
      let tmax = 0;
      for (const q of ho.pts) tmax = Math.max(tmax, q[0]);
      tmax = Math.min(14, Math.max(4, tmax * 1.08));
      let amax = 1;
      for (const q of ho.pts) amax = Math.max(amax, q[1]);
      for (const q of hu.pts) if (q[0] <= tmax) amax = Math.max(amax, q[1]);
      amax = Math.min(6, amax * 1.15);
      const bw = W - 110, bh = H - 90, s = Math.min(bw / tmax, bh / (2 * amax));
      const box = { x: 70, y: 40 + (bh - 2 * amax * s) / 2, w: tmax * s, h: 2 * amax * s };
      const ticks = [];
      for (let t = 0; t <= tmax + 1e-9; t += tmax > 8 ? 2 : 1) ticks.push([t, fmt(t, 0)]);
      const { X, Y } = frame(
        g2,
        T,
        box,
        [0, tmax],
        [-amax, amax],
        "τ — время вдоль выбранной оси",
        "a — размер пространства (и зеркально −a)",
        ticks,
        [[-amax, fmt(-amax, 1)], [0, "0"], [amax, fmt(amax, 1)]]
      );
      g2.strokeStyle = T.grid;
      g2.lineWidth = 1;
      for (let t = 0.5; t < tmax; t += 0.5) {
        let a = null;
        for (const q of ho.pts) if (q[0] >= t) {
          a = q[1];
          break;
        }
        if (a === null || a <= 0) continue;
        g2.beginPath();
        g2.moveTo(X(t), Y(-a));
        g2.lineTo(X(t), Y(a));
        g2.stroke();
      }
      if (st.sub === "dust" && st.mu > 0) {
        g2.strokeStyle = T.dim;
        g2.lineWidth = 1;
        for (let j = -4; j <= 4; j++) {
          if (!j) continue;
          curve(g2, ho.pts.map((q) => [X(q[0]), Y(q[1] * j / 4.5)]), T.dim, 0.8);
        }
      }
      curve(g2, hu.pts.filter((q) => q[0] <= tmax).map((q) => [X(q[0]), Y(q[1])]), T.ours, 1.8);
      curve(g2, hu.pts.filter((q) => q[0] <= tmax).map((q) => [X(q[0]), Y(-q[1])]), T.ours, 1.8);
      curve(g2, ho.pts.map((q) => [X(q[0]), Y(q[1])]), T.ortho, 2.6);
      curve(g2, ho.pts.map((q) => [X(q[0]), Y(-q[1])]), T.ortho, 2.6);
      if (st.sub === "dust" && st.mu > 0) {
        g2.fillStyle = T.warn;
        g2.beginPath();
        g2.arc(X(0), Y(0), 5, 0, 2 * Math.PI);
        g2.fill();
        if (ho.end === "crunch") {
          const q = ho.pts[ho.pts.length - 1];
          g2.beginPath();
          g2.arc(X(q[0]), Y(0), 5, 0, 2 * Math.PI);
          g2.fill();
        }
        label(g2, T, "особенность: ρ = ∞", X(0) + 8, Y(0) - 10, T.warn);
      }
      label(g2, T, "у них", box.x + box.w - 60, box.y + 16, T.ortho);
      label(g2, T, "у нас", box.x + box.w - 60, box.y + 32, T.ours);
      if (hu.bounce) label(g2, T, "наш мир начинается не с точки: отскок", box.x + 8, box.y + box.h - 10, T.ours);
    }
    function drawSphere(g2, T, W, H, p) {
      const R = sphereRadius(p);
      const s = Math.min((W - 140) / (2.2 * R), (H - 110) / (2.2 * R));
      const cx = W / 2, cy = H / 2 + 10, rr = R * s, ang = st.pole * Math.PI / 180;
      g2.strokeStyle = T.ortho;
      g2.lineWidth = 2.6;
      g2.beginPath();
      g2.arc(cx, cy, rr, 0, 2 * Math.PI);
      g2.stroke();
      const ux = Math.cos(ang), uy = -Math.sin(ang);
      g2.strokeStyle = T.grid;
      g2.lineWidth = 1;
      for (let i = 1; i < 12; i++) {
        const d = -rr + 2 * rr * i / 12, half = Math.sqrt(Math.max(0, rr * rr - d * d));
        const mx = cx + ux * d, my = cy + uy * d;
        g2.beginPath();
        g2.moveTo(mx - uy * half, my + ux * half);
        g2.lineTo(mx + uy * half, my - ux * half);
        g2.stroke();
      }
      g2.strokeStyle = T.accent;
      g2.setLineDash([5, 4]);
      g2.beginPath();
      g2.moveTo(cx - ux * rr * 1.12, cy - uy * rr * 1.12);
      g2.lineTo(cx + ux * rr * 1.12, cy + uy * rr * 1.12);
      g2.stroke();
      g2.setLineDash([]);
      label(g2, T, "ось времени", cx + ux * rr * 1.12 + 6, cy + uy * rr * 1.12, T.accent);
      g2.fillStyle = T.warn;
      for (const sg of [-1, 1]) {
        g2.beginPath();
        g2.arc(cx + sg * ux * rr, cy + sg * uy * rr, 5, 0, 2 * Math.PI);
        g2.fill();
      }
      label(g2, T, "a = 0: полюс, а не начало мира", cx - ux * rr + 8, cy - uy * rr - 10, T.warn);
      const Rn = mulberry(7);
      g2.strokeStyle = T.dim;
      g2.lineWidth = 1;
      for (let i = 0; i < 110; i++) {
        const rad = Math.sqrt(Rn()) * rr * 0.93, th = Rn() * 2 * Math.PI, dir = Rn() * Math.PI;
        const px = cx + rad * Math.cos(th), py = cy + rad * Math.sin(th);
        g2.beginPath();
        g2.moveTo(px - 6 * Math.cos(dir), py - 6 * Math.sin(dir));
        g2.lineTo(px + 6 * Math.cos(dir), py + 6 * Math.sin(dir));
        g2.stroke();
      }
      label(g2, T, "Сечение четырёхсферы радиуса R = " + fmt(R, 3) + " плоскостью через ось времени.", 20, 24);
      label(g2, T, "Серые линии — «пространство в момент τ»; чёрточки — мировые линии изотропного вещества.", 20, 42);
      label(g2, T, "τ — длина дуги от полюса: a = R·sin(τ/R); от полюса до полюса πR = " + fmt(Math.PI * R, 3) + ".", 20, 60);
    }
    function drawGrowth(g2, T, W, H, p) {
      const go2 = growth(1, p, { tauMax: 14, aCap: 8 }), gu = growth(-1, p, { tauMax: 14, aCap: 8 });
      let tmax = 1;
      for (const q of go2.pts) tmax = Math.max(tmax, q[0]);
      for (const q of gu.pts) tmax = Math.max(tmax, q[0]);
      tmax = Math.min(14, tmax * 1.05);
      const top = { x: 70, y: 34, w: W - 100, h: (H - 120) * 0.45 };
      const { X, Y } = frame(
        g2,
        T,
        top,
        [0, tmax],
        [1e-3, 1e4],
        "τ",
        "линейный контраст δ (растущая мода, δ = a у начала)",
        [[0, "0"], [tmax, fmt(tmax, 1)]],
        [[1e-3, "0,001"], [1, "1"], [1e4, "10⁴"]],
        { y: true }
      );
      const clipY = (v) => Y(Math.min(1e4, Math.max(1e-3, v)));
      curve(g2, gu.pts.map((q) => [X(q[0]), clipY(q[2])]), T.ours, 1.8);
      curve(g2, go2.pts.map((q) => [X(q[0]), clipY(q[2])]), T.ortho, 2.4);
      g2.strokeStyle = T.accent;
      g2.setLineDash([3, 4]);
      g2.beginPath();
      g2.moveTo(top.x, Y(1));
      g2.lineTo(top.x + top.w, Y(1));
      g2.stroke();
      g2.setLineDash([]);
      label(g2, T, "δ = 1: линейная теория кончается", top.x + 6, Y(1) - 5, T.accent);
      const th = { o: topHat(1, p, st.d0 * 0.02), u: topHat(-1, p, st.d0 * 0.02) };
      const bot = { x: 70, y: top.y + top.h + 60, w: W - 100, h: (H - 120) * 0.45 };
      let am = 0.5;
      for (const q of th.o.bg) if (q[0] <= tmax) am = Math.max(am, q[1]);
      for (const q of th.u.bg) if (q[0] <= tmax) am = Math.max(am, q[1]);
      am = Math.min(8, am * 1.1);
      const fr = frame(g2, T, bot, [0, tmax], [0, am], "τ", "размер: комок R (сплошная) и мир a (пунктир); радиус комка в тех же единицах", [[0, "0"], [tmax, fmt(tmax, 1)]], [[0, "0"], [am, fmt(am, 1)]]);
      const cut = (pts) => pts.filter((q) => q[0] <= tmax).map((q) => [fr.X(q[0]), fr.Y(Math.min(am, q[1]))]);
      curve(g2, cut(th.u.bg), T.ours, 1.4, [5, 4]);
      curve(g2, cut(th.o.bg), T.ortho, 1.4, [5, 4]);
      curve(g2, cut(th.u.lump), T.ours, 2);
      curve(g2, cut(th.o.lump), T.ortho, 2.4);
      for (const [t, col] of [[th.o.tLump, T.ortho], [th.u.tLump, T.ours]]) if (isFinite(t) && t <= tmax) {
        g2.fillStyle = col;
        g2.beginPath();
        g2.arc(fr.X(t), fr.Y(0), 5, 0, 2 * Math.PI);
        g2.fill();
      }
    }
    function tideSeries(p) {
      const h2 = history2(1, p, { tauMax: 14, aCap: 6 }), out = [];
      for (const [t, a] of h2.pts) if (a > 0.15) {
        const k = tides(p, a);
        out.push([t, k.Kt, k.Ks, a]);
      }
      return { h: h2, out };
    }
    function drawTides(g2, T, W, H, p) {
      const { h: h2, out } = tideSeries(p);
      if (!out.length) {
        label(g2, T, "У них такой мир не существует при этих числах.", 30, 40, T.warn);
        return;
      }
      const pick = out[Math.min(out.length - 1, Math.floor(st.when * out.length))];
      const t = { Kt: pick[1], Ks: pick[2] };
      const mags = out.map((q) => Math.max(Math.abs(q[1]), Math.abs(q[2]))).sort((x, y) => x - y);
      const km = Math.max(0.3, 3 * mags[Math.floor(mags.length / 2)]);
      const kl = Math.max(0.05, 1.6 * Math.max(Math.abs(t.Kt), Math.abs(t.Ks)));
      const left = { x: 70, y: 40, w: (W - 140) * 0.42, h: H - 110 };
      const { X, Y } = frame(
        g2,
        T,
        left,
        [0, 90],
        [-kl, kl],
        "угол θ к пыли (90° — бесконечная скорость)",
        "K(θ) в момент τ = " + fmt(pick[0], 2) + ", a = " + fmt(pick[3], 2),
        [[0, "0°"], [45, "45°"], [90, "90°"]],
        [[-kl, fmt(-kl, 2)], [0, "0"], [kl, fmt(kl, 2)]]
      );
      g2.strokeStyle = T.axis;
      g2.beginPath();
      g2.moveTo(left.x, Y(0));
      g2.lineTo(left.x + left.w, Y(0));
      g2.stroke();
      const pts = [];
      for (let i = 0; i <= 90; i++) pts.push([X(i), Y(tideAt(t, i * Math.PI / 180))]);
      curve(g2, pts, T.ortho, 2.4);
      if (t.Kt * t.Ks < 0) {
        const th = Math.atan(Math.sqrt(-t.Kt / t.Ks)) * 180 / Math.PI;
        g2.fillStyle = T.accent;
        g2.beginPath();
        g2.arc(X(th), Y(0), 5, 0, 2 * Math.PI);
        g2.fill();
        label(g2, T, "прилива нет: v = " + fmt(Math.tan(th * Math.PI / 180), 2), X(th) + 8, Y(0) - 8, T.accent);
      }
      label(g2, T, "сжимает", left.x + 6, Y(kl) + 16, T.ok);
      label(g2, T, "растягивает", left.x + 6, Y(-kl) - 6, T.warn);
      const right = { x: left.x + left.w + 70, y: 40, w: (W - 140) * 0.5, h: H - 110 };
      let tm = 0;
      for (const q of h2.pts) tm = Math.max(tm, q[0]);
      const fr = frame(g2, T, right, [0, tm], [-km, km], "τ", "K по истории мира", [[0, "0"], [tm, fmt(tm, 1)]], [[-km, fmt(-km, 2)], [0, "0"], [km, fmt(km, 2)]]);
      g2.strokeStyle = T.axis;
      g2.beginPath();
      g2.moveTo(right.x, fr.Y(0));
      g2.lineTo(right.x + right.w, fr.Y(0));
      g2.stroke();
      curve(g2, out.map((q) => [fr.X(q[0]), fr.Y(Math.max(-km, Math.min(km, q[1])))]), T.ortho, 2.2);
      curve(g2, out.map((q) => [fr.X(q[0]), fr.Y(Math.max(-km, Math.min(km, q[2])))]), T.ok, 2.2, [6, 4]);
      g2.strokeStyle = T.accent;
      g2.setLineDash([3, 4]);
      g2.beginPath();
      g2.moveTo(fr.X(pick[0]), right.y);
      g2.lineTo(fr.X(pick[0]), right.y + right.h);
      g2.stroke();
      g2.setLineDash([]);
      label(g2, T, "θ = 0 (с пылью)", right.x + 6, right.y + 16, T.ortho);
      label(g2, T, "θ = 90° (бесконечно быстрые)", right.x + 6, right.y + 32, T.ok);
    }
    function mulberry(a) {
      return () => {
        a |= 0;
        a = a + 1831565813 | 0;
        let t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }
    function passport() {
      const p = params(), kids = [h("h2", null, "Паспорт")];
      const ho = history2(1, p, { tauMax: 40, aCap: 50 }), hu = history2(-1, p, { tauMax: 40, aCap: 50 });
      const endTxt = (e) => ({ crunch: "сжимается обратно в точку", open: "расширяется без предела", time: "не кончается за 40 единиц τ", none: "не существует при таких числах" })[e];
      if (st.sub === "shape") {
        const sh = vacuumShape(p), R = sphereRadius(p);
        kids.push(
          facts([
            ["8π/3·ρ_h − λ", fmt(st.rh - st.lam, 3)],
            ["форма четырёхмерия", SHAPE[sh], "ortho"],
            sh === "S4" ? ["радиус R", fmt(R, 3)] : null,
            sh === "S4" ? ["от полюса до полюса", "πR = " + fmt(Math.PI * R, 3)] : null,
            ["наш мир при тех же числах", endTxt(hu.end) + (hu.bounce ? " (после отскока)" : "")]
          ]),
          h("div", { class: "formula" }, "a′² = 1 − K²a²,  K² = λ − (8π/3)ρ_h\nS⁴: a = R·sin(τ/R)   R⁴: a = τ   H⁴: a = R·sh(τ/R)"),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Если мировые линии вещества смотрят во все стороны (вещество с высокой энтропией), оно не выделяет никакого направления, а его плотность постоянна — оно действует как космологическая постоянная с обратным знаком. Тогда весь мир — однородное четырёхмерие: сфера, плоскость или гиперболическое пространство."),
            h("p", null, "Точка a = 0 — не событие творения, а полюс системы координат: так сходятся к полюсу круги широты. Поверните ось ползунком — «начало времени» переедет в другую точку, а мир останется тем же. Иган поэтому пишет, что Большого взрыва, вероятно, нет."),
            sh === "S4" ? h("p", null, "Четырёхсфера получается только при достаточно большой положительной Λ (у Игана это большая отрицательная энергия вакуума). Мир конечен во всех четырёх направлениях: у него нет ни края, ни первого мгновения.") : null
          )
        );
      } else if (st.sub === "growth") {
        if (needDust()) kids.push(h("p", null, "Для комков нужна пыль: поставьте μ > 0."));
        else {
          const th = { o: topHat(1, p, st.d0 * 0.02), u: topHat(-1, p, st.d0 * 0.02) };
          const tt = (x) => isFinite(x) ? fmt(x, 3) : "не сжимается";
          kids.push(
            facts([
              ["комок у них схлопывается при τ", tt(th.o.tLump), "ortho"],
              ["мир у них сжимается при τ", tt(th.o.tBg)],
              ["комок у нас", tt(th.u.tLump)],
              ["мир у нас", tt(th.u.tBg)]
            ]),
            h("div", { class: "formula" }, "δ″ + 2(a′/a)δ′ − 4πρ·δ = 0,  4πρ = 3μ/a³\nкомок: R″ = −μ(1+δᵢ)/R² − λR  (у нас + λR)"),
            h(
              "div",
              { class: "explain" },
              h("p", null, "В медленном пределе тяготение у Игана ньютоново, поэтому уравнение роста малых комков то же, что у нас. Разница — в фоне: у них λ при положительном знаке тормозит расширение, у нас ускоряет. Где у нас Λ замораживает рост структур, у них мир с пылью сам поворачивает к сжатию, и комки продолжают расти до конца."),
              h("p", null, "Сферический комок живёт как отдельный маленький мир с той же начальной скоростью расширения, но с большей плотностью. Он раньше доходит до наибольшего размера и раньше схлопывается — это и есть рождение структуры. Схлопывание здесь условно: в настоящем веществе комок остановится, превратив падение в движение частиц.")
            )
          );
        }
      } else if (st.sub === "tides") {
        const { out } = tideSeries(p);
        if (out.length) {
          const pick = out[Math.min(out.length - 1, Math.floor(st.when * out.length))], t = { Kt: pick[1], Ks: pick[2] };
          const R = sphereRadius(p), pure = !(st.mu > 0) && vacuumShape(p) === "S4";
          kids.push(
            facts([
              ["момент", "τ = " + fmt(pick[0], 3) + ", a = " + fmt(pick[3], 3)],
              ["K для покоящихся (с пылью)", fmt(t.Kt, 4), "ortho"],
              ["K для бесконечно быстрых", fmt(t.Ks, 4), "ok"],
              t.Kt * t.Ks < 0 ? ["без прилива летит частица со скоростью", fmt(Math.sqrt(-t.Kt / t.Ks), 3)] : null,
              pure ? ["параллельный поток сходится в точку через", "πR/2 = " + fmt(Math.PI * R / 2, 3)] : null
            ]),
            h("div", { class: "formula" }, "J″ = −K(θ)·J,  K(θ) = cos²θ·K_вр + sin²θ·K_пр\nK_вр = −a″/a = μ/a³ + λ\nK_пр = (k − a′²)/a² = λ − 2μ/a³"),
            h(
              "div",
              { class: "explain" },
              h("p", null, "Иган описывает это так: в мире с пылью и космологической постоянной кривизна положительна в направлении времени и отрицательна в трёх других. Свободно падающие частицы, летящие вместе с пылью, сжимаются, а летящие с бесконечной скоростью относительно неё — расходятся. Между ними есть скорость, при которой прилива нет."),
              h("p", null, pure ? "В пустой четырёхсфере кривизна одна во всех плоскостях. Любой параллельный поток частиц сходится в точку через четверть большого круга, а все пути, вышедшие из полюса, снова встречаются на противоположном. Так выглядит судьба вещества у полюсов: оно не исчезает в особенности, а фокусируется и проходит само сквозь себя." : "Приливы отвечают на вопрос о «полюсах» мира с пылью: у a → 0 кривизна вдоль пыли растёт как μ/a³ — это особенность, и поток пыли сходится в неё. Быстрые относительно пыли частицы, наоборот, разносит: для них «конец мира» выглядит иначе.")
            )
          );
        }
      } else {
        const A = aMax(1, p), life = lifetime(1, p), Au = aMax(-1, p);
        kids.push(
          facts([
            ["наибольший размер у них", isFinite(A) ? fmt(A, 4) : "∞", "ortho"],
            ["время жизни у них", isFinite(life) ? fmt(life, 4) : "∞", "ortho"],
            ["у них", endTxt(ho.end)],
            ["у нас", endTxt(hu.end) + (hu.bounce ? " (после отскока)" : "")],
            ["наибольший размер у нас", isFinite(Au) ? fmt(Au, 4) : "∞"]
          ]),
          h("div", { class: "formula" }, "у них: a′² = k + 2μ/a − λa²\nу нас: ȧ² = −k + 2μ/a + λa²\nу a → 0: a ∝ τ^{2/3} — особенность"),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Пыль — вещество с низкой энтропией: все её мировые линии смотрят примерно в одну сторону. Её плотность растёт как 1/a³, и у a = 0 она бесконечна. Это настоящий Большой взрыв: здесь отказывает сама теория."),
            h("p", null, "Иган считает такую картину возможной, но «искусственной и надуманной»: мировые линии всего вещества должны быть выстроены. При λ > 0 и k = 1 мир с пылью конечен во времени: взрыв, наибольший размер, сжатие. В нашем мире те же числа дают другой ход — сравните серебро."),
            h("p", null, "Отсюда связь со стрелой времени: в конечном мире энтропия не может расти «вечно». Если у одного полюса порядок, то к другому она обязана идти навстречу — две стрелы времени встречаются (вкладка «Две стрелы»).")
          )
        );
      }
      kids.push(h("p", { class: "model" }, "Уравнения — из заметок Игана «Riemannian General Relativity [Extra]», раздел о космологии; G = 1. Графики — численное решение."));
      L.right.replaceChildren(...kids);
    }
    return {
      id: "cosmos",
      title: "Космос",
      hint: "Форма мира, ось времени, Большой взрыв",
      el: L.el,
      activate() {
        sync();
        draw();
        passport();
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF10, s);
        if (!SUBS.includes(st.sub)) st.sub = "shape";
        if (![1, 0, -1].includes(st.k)) st.k = 1;
        pushControls();
      },
      exportCanvas: () => canvas,
      exportSvg: () => {
        const s = new SvgContext(canvas.width, canvas.height);
        svgOver = s;
        try {
          draw();
        } finally {
          svgOver = null;
        }
        draw();
        return s.toString();
      }
    };
  }

  // src/ui/modes/matter.js
  var DEF11 = { sub: "pot", R: 8, lD: 2, lm: 0, ex: 0, seed: 1 };
  var subs = ["pot", "levels", "map"];
  function createMatter(ctx2) {
    const L = instrument("matter");
    let st = { ...DEF11 };
    const canvas = canvasIn(L.stage);
    let svgOver = null;
    let scanCache = null, specCache = null, mapCache = null, climbCache = null;
    const redraw = rafThrottle(() => {
      draw();
      passport();
    });
    const changed = () => {
      redraw();
      ctx2.onState();
    };
    const D = () => Math.pow(10, st.lD), m = () => Math.pow(10, st.lm);
    const subSeg = seg([["pot", "заряд и кристалл"], ["levels", "лестница уровней"], ["map", "карта устойчивости"]], st.sub, (v) => {
      st.sub = v;
      sync();
      changed();
    });
    const sl = {
      R: slider({ label: "Радиус кластера R (в λ_min)", min: 3, max: 12, step: 0.5, value: st.R, show: (v) => fmt(v, 1), onInput: (v) => {
        st.R = v;
        scanCache = null;
        changed();
      } }),
      lD: slider({ label: "Глубина ямы D (в m_ph = ħω_m)", min: -0.3, max: 3, step: 0.01, value: st.lD, show: (u) => fmt(Math.pow(10, u), 3), onInput: (v) => {
        st.lD = v;
        specCache = climbCache = null;
        changed();
      } }),
      lm: slider({ label: "Масса частицы m (в m_ph)", min: -1.3, max: 1.3, step: 0.01, value: st.lm, show: (u) => fmt(Math.pow(10, u), 3), onInput: (v) => {
        st.lm = v;
        specCache = climbCache = null;
        changed();
      } }),
      ex: slider({ label: "Начальное возбуждение (номер уровня снизу)", min: 0, max: 400, step: 1, value: st.ex, show: (v) => String(v), onInput: (v) => {
        st.ex = v;
        climbCache = null;
        changed();
      } })
    };
    const againBtn = h("button", { class: "btn", onclick: () => {
      st.seed = st.seed * 48271 % 2147483647;
      climbCache = null;
      changed();
    } }, "⟳ другой путь");
    const presetBox = h("div", { class: "presets" });
    const PRE = [
      ["Мелкая яма: вылет", { lD: Math.log10(2), lm: 0, ex: 0 }],
      ["Глубокая яма: заперто", { lD: 2, lm: 0, ex: 0 }],
      ["Глубокая, но возбуждена", { lD: 2, lm: 0, ex: 168 }],
      ["Тяжёлая частица", { lD: Math.log10(50), lm: Math.log10(5), ex: 0 }]
    ];
    for (const [t, p] of PRE) presetBox.append(h("button", { onclick: () => {
      Object.assign(st, p);
      if (st.sub === "pot") st.sub = "levels";
      pushControls();
      specCache = climbCache = null;
      sync();
      changed();
    } }, t));
    L.left.append(
      h("h2", null, "Вещество"),
      h("p", { class: "lede" }, "Испускание света разгоняет излучателя, и классическая частица в яме, излучая, раскачивается и вылетает. Иган спасает вещество квантовой механикой: энергия фотона не больше m_ph, а уровни в глубокой яме отстоят дальше."),
      subSeg,
      sl.R,
      presetBox,
      sl.lD,
      sl.lm,
      sl.ex,
      againBtn
    );
    function pushControls() {
      subSeg.set(st.sub);
      for (const k of Object.keys(sl)) sl[k].set(st[k]);
    }
    function sync() {
      subSeg.set(st.sub);
      sl.R.hidden = st.sub !== "pot";
      sl.lD.hidden = sl.lm.hidden = st.sub === "pot";
      sl.ex.hidden = againBtn.hidden = st.sub !== "levels";
      presetBox.hidden = st.sub === "pot";
      L.note.textContent = {
        pot: "Вверху — энергия двух одноимённых зарядов: у нас отталкивание 1/r, у них −cos(ω_m r)/r — вблизи притяжение, дальше чередуются гребни и впадины через λ_min. Внизу — глубина ямы в центре кластера решётки A3 (как уложены апельсины) радиуса R в зависимости от расстояния между соседями.",
        levels: "Уровни частицы в яме U = −D·sin(x)/x: по горизонтали — момент l, по вертикали — энергия; цвет — вероятность вылета. Стрелки — один путь испусканий, выбранный по скоростям переходов: каждое испускание поднимает частицу на ε ≤ m_ph. Скобка — окно, куда может попасть следующий переход.",
        map: "Что происходит с основным состоянием при разных массе частицы m и глубине ямы D. Пунктир — ħω = m_ph для гармонической ямы (D = 3m): выше и левее основное состояние уже не может излучить."
      }[st.sub];
    }
    function full() {
      if (!specCache) {
        const f2 = spectrumFull(D(), m()), R = transitionRates(f2), e = escapeStats(f2, R);
        const bound = f2.states.filter((q) => !q.free).length;
        specCache = { f: f2, R, e, bound };
        sl.ex.querySelector("input").max = String(Math.max(0, bound - 1));
      }
      return specCache;
    }
    const startIndex = () => Math.min(st.ex, Math.max(0, full().bound - 1));
    function getClimb() {
      if (!climbCache) {
        const F = full();
        climbCache = climbWeighted(F.f, F.R, rng(st.seed * 7919 + 13), startIndex());
      }
      return climbCache;
    }
    function draw() {
      const { g: g2, W, H } = fitCanvas(canvas, svgOver), T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      if (st.sub === "pot") drawPot(g2, T, W, H);
      else if (st.sub === "levels") drawLevels(g2, T, W, H);
      else drawMap(g2, T, W, H);
    }
    function drawPot(g2, T, W, H) {
      const top = { x: 70, y: 34, w: W - 100, h: (H - 120) * 0.42 };
      const { X, Y } = frame(
        g2,
        T,
        top,
        [0, 4],
        [-1.2, 1.2],
        "r (в λ_min)",
        "энергия пары одноимённых зарядов (в α·m_ph)",
        [[0, "0"], [1, "1"], [2, "2"], [3, "3"], [4, "4"]],
        [[-1, "−1"], [0, "0"], [1, "1"]]
      );
      const po = [], pu = [];
      for (let i = 1; i <= 600; i++) {
        const r = 4 * i / 600;
        po.push([X(r), Y(Math.max(-1.3, pairU(1, r)))]);
        pu.push([X(r), Y(Math.min(1.3, pairU(-1, r)))]);
      }
      curve(g2, pu, T.ours, 1.8);
      curve(g2, po, T.ortho, 2.4);
      label(g2, T, "у нас: отталкивание", X(0.25), Y(1.05), T.ours);
      label(g2, T, "у них: вблизи притяжение", X(0.25), Y(-1.05), T.ortho);
      const bot = { x: 70, y: top.y + top.h + 60, w: W - 100, h: (H - 120) * 0.42 };
      if (!scanCache || scanCache.R !== st.R) scanCache = { R: st.R, pts: scanSpacing(st.R, 0.7, 2, 130) };
      let mx = 1, mn = 0;
      for (const [, d] of scanCache.pts) {
        mx = Math.max(mx, d);
        mn = Math.min(mn, d);
      }
      const fr = frame(
        g2,
        T,
        bot,
        [0.7, 2],
        [mn * 1.1, mx * 1.1],
        "расстояние между соседями d (в λ_min)",
        "глубина ямы в центре кластера D (в α·m_ph)",
        [[0.75, "0,75"], [1, "1"], [BEST_SPACING, "√(3/2)"], [1.5, "1,5"], [2, "2"]],
        [[0, "0"], [mx, fmt(mx, 1)]]
      );
      g2.strokeStyle = T.accent;
      g2.setLineDash([4, 4]);
      g2.beginPath();
      g2.moveTo(fr.X(BEST_SPACING), bot.y);
      g2.lineTo(fr.X(BEST_SPACING), bot.y + bot.h);
      g2.stroke();
      g2.setLineDash([]);
      curve(g2, scanCache.pts.map(([d, v]) => [fr.X(d), fr.Y(v)]), T.ortho, 2.2);
    }
    function drawLevels(g2, T, W, H) {
      const F = full(), Dv = D(), top = WELL_TOP * Dv, ST = F.f.states;
      if (!F.bound) {
        label(g2, T, "В такой яме нет ни одного связанного уровня: частица не удерживается вовсе.", 30, 40, T.warn);
        return;
      }
      const cl = getClimb();
      let lMax = 4;
      for (const q of ST) if (!q.free) lMax = Math.max(lMax, q.l);
      const eLo = ST[0].E, eHi = top;
      const box = { x: 70, y: 30, w: W - 160, h: H - 80 };
      const { X, Y } = frame(
        g2,
        T,
        box,
        [-0.5, lMax + 0.5],
        [eLo - (eHi - eLo) * 0.03, eHi + (eHi - eLo) * 0.06],
        "момент l",
        "энергия (в m_ph)",
        [[0, "0"], [Math.round(lMax / 2), String(Math.round(lMax / 2))], [lMax, String(lMax)]],
        [[eLo, fmt(eLo, 1)], [top, fmt(top, 1)]]
      );
      g2.strokeStyle = T.warn;
      g2.setLineDash([5, 4]);
      g2.beginPath();
      g2.moveTo(box.x, Y(top));
      g2.lineTo(box.x + box.w, Y(top));
      g2.stroke();
      g2.setLineDash([]);
      label(g2, T, "гребень ямы", box.x + 6, Y(top) - 6, T.warn);
      const tw = Math.max(2, Math.min(14, box.w / (lMax + 1) * 0.7));
      for (let i = 0; i < ST.length; i++) {
        const q = ST[i];
        if (q.free || q.l > lMax) continue;
        const P2 = F.e.P[i];
        g2.strokeStyle = P2 < 0.01 ? T.ok : P2 > 0.99 ? T.warn : T.accent;
        g2.globalAlpha = P2 < 0.01 ? 0.55 : 0.95;
        g2.lineWidth = P2 < 0.01 ? 1.2 : 2;
        g2.beginPath();
        g2.moveTo(X(q.l) - tw / 2, Y(q.E));
        g2.lineTo(X(q.l) + tw / 2, Y(q.E));
        g2.stroke();
      }
      g2.globalAlpha = 1;
      const P = cl.path.map((i) => ST[i]);
      for (let i = 1; i < P.length; i++) {
        const b = P[i];
        if (b.free) {
          arrow(g2, X(P[i - 1].l), Y(P[i - 1].E), X(P[i - 1].l), Y(top) - 18, T.warn, 2, 8);
          label(g2, T, "вылет", X(P[i - 1].l) + 8, Y(top) - 20, T.warn);
        } else arrow(g2, X(P[i - 1].l), Y(P[i - 1].E), X(b.l), Y(b.E), T.ortho, 1.6, 6);
      }
      const last = P[P.length - 1].free ? P[P.length - 2] : P[P.length - 1];
      g2.fillStyle = T.accent;
      g2.beginPath();
      g2.arc(X(P[0].l), Y(P[0].E), 4, 0, 2 * Math.PI);
      g2.fill();
      g2.fillStyle = cl.end === "free" ? T.warn : T.ok;
      g2.beginPath();
      g2.arc(X(last.l), Y(last.E), 5, 0, 2 * Math.PI);
      g2.fill();
      const xw = X(last.l) + tw / 2 + 8, eTop = Math.min(last.E + 1, top + (top - eLo) * 0.05);
      g2.strokeStyle = T.accent;
      g2.lineWidth = 2;
      g2.beginPath();
      g2.moveTo(xw, Y(last.E));
      g2.lineTo(xw + 6, Y(last.E));
      g2.lineTo(xw + 6, Y(eTop));
      g2.lineTo(xw, Y(eTop));
      g2.stroke();
      label(g2, T, "ε ≤ m_ph", xw + 10, Y((last.E + eTop) / 2) + 4, T.accent);
      const lx = box.x + box.w + 10;
      label(g2, T, "— заперт", lx, box.y + 14, T.ok);
      label(g2, T, "— может", lx, box.y + 30, T.accent);
      label(g2, T, "  выбраться", lx, box.y + 44, T.accent);
      label(g2, T, "— выберется", lx, box.y + 60, T.warn);
    }
    function drawMap(g2, T, W, H) {
      const box = { x: 80, y: 30, w: W - 120, h: H - 80 };
      const mR = [0.05, 20], dR = [0.5, 2e3];
      const { X, Y } = frame(
        g2,
        T,
        box,
        mR,
        dR,
        "масса частицы m (в m_ph), логарифм",
        "глубина ямы D (в m_ph)",
        [[0.1, "0,1"], [1, "1"], [10, "10"]],
        [[1, "1"], [10, "10"], [100, "100"], [1e3, "1000"]],
        { x: true, y: true }
      );
      const nx = 70, ny = 50;
      if (!mapCache) {
        mapCache = new Uint8Array(nx * ny);
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const mm = mR[0] * Math.pow(mR[1] / mR[0], (i + 0.5) / nx), dd = dR[0] * Math.pow(dR[1] / dR[0], (j + 0.5) / ny);
          mapCache[j * nx + i] = classify(dd, mm);
        }
      }
      const cw = box.w / nx, ch = box.h / ny, col = [T.grid, T.warn, T.ok];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        g2.fillStyle = col[mapCache[j * nx + i]];
        g2.globalAlpha = 0.45;
        g2.fillRect(box.x + i * cw, box.y + box.h - (j + 1) * ch, cw + 0.5, ch + 0.5);
      }
      g2.globalAlpha = 1;
      const m0 = Math.max(mR[0], dR[0] / 3), m1 = Math.min(mR[1], dR[1] / 3);
      curve(g2, [[X(m0), Y(3 * m0)], [X(m1), Y(3 * m1)]], T.accent, 1.5, [5, 4]);
      g2.fillStyle = T.ortho;
      g2.beginPath();
      g2.arc(X(m()), Y(D()), 6, 0, 2 * Math.PI);
      g2.fill();
      g2.strokeStyle = T.line;
      g2.stroke();
      label(g2, T, "■ устойчиво", box.x + 10, box.y + 18, T.ok);
      label(g2, T, "■ основное состояние излучает", box.x + 10, box.y + 34, T.warn);
      label(g2, T, "■ уровня нет", box.x + 10, box.y + 50, T.dim);
    }
    function passport() {
      const kids = [h("h2", null, "Паспорт")];
      if (st.sub === "pot") {
        let best = null;
        if (scanCache) {
          for (const p of scanCache.pts) if (!best || p[1] > best[1]) best = p;
        }
        kids.push(
          facts([
            ["потенциал заряда у них", "φ = −q·cos(ω_m r)/(4πr)"],
            ["у нас", "φ = q/(4πr)"],
            best ? ["самая глубокая яма при R = " + fmt(st.R, 1), "d ≈ " + fmt(best[0], 3) + ", D ≈ " + fmt(best[1], 2) + " α·m_ph", "ortho"] : null,
            ["предел больших кластеров (Иган)", "d = √(3/2)·λ_min ≈ 1,2247"]
          ]),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Свет у Игана — волна с наименьшей длиной λ_min = 2π/ω_m, и поле заряда тоже колеблется с этим шагом. Поэтому одноимённые заряды вблизи притягиваются, а на расстоянии чередуются притяжение и отталкивание. Вещество может состоять из частиц одного знака."),
            h("p", null, "Если заряды уложены в решётку, их вклады в центре складываются в фазе, когда шаг решётки «попадает» в λ_min: самый короткий вектор обратной решётки A3 равен ω_m при d = √(3/2)·λ_min. Тогда глубина ямы растёт пропорционально радиусу кластера — большие кристаллы держат крепче. На конечном кластере резонанс размыт (край кластера взят мягким); с ростом R пик сужается и подходит к √(3/2).")
          )
        );
      } else if (st.sub === "levels") {
        const F = full(), Dv = D(), mv = m(), ST = F.f.states, i0 = startIndex();
        const cl = F.bound ? getClimb() : null;
        let firstLeak = -1;
        for (let i = 0; i < ST.length; i++) if (!ST[i].free && F.e.P[i] > 0) {
          firstLeak = i;
          break;
        }
        let gmax = 0;
        for (const v of F.e.total) gmax = Math.max(gmax, v);
        const g0 = F.bound ? F.e.total[i0] : 0;
        kids.push(
          facts([
            ["D", fmt(Dv, 3) + " m_ph"],
            ["m", fmt(mv, 3) + " m_ph"],
            ["ħω у дна / m_ph", fmt(omegaOsc(Dv, mv), 3), "ortho"],
            ["связанных уровней", String(F.bound)],
            F.bound ? ["основное состояние", fmt(ST[0].E, 3) + " (гармонически " + fmt(-Dv + 1.5 * omegaOsc(Dv, mv), 3) + ")"] : null,
            F.bound ? ["выбраться можно", firstLeak < 0 ? "ни с какого уровня" : "с " + firstLeak + "-го снизу и выше"] : null,
            F.bound ? ["старт", i0 + "-й уровень: n = " + ST[i0].n + ", l = " + ST[i0].l] : null,
            F.bound ? ["вероятность вылета со старта", fmt(F.e.P[i0] * 100, 2) + " %", F.e.P[i0] > 0.5 ? "warn" : "ok"] : null,
            F.bound && F.e.P[i0] > 0 ? ["ожидаемо фотонов до конца", fmt(F.e.Nph[i0], 2)] : null,
            F.bound ? ["темп испускания со старта", g0 > 0 ? fmt(g0 / gmax, 3) + " от самого быстрого" : "нуль — состояние заперто"] : null,
            cl ? ["этот путь", cl.end === "free" ? "вылет после " + cl.photons.length + " фотонов" : "заперто после " + cl.photons.length + " фотонов", cl.end === "free" ? "warn" : "ok"] : null
          ]),
          h("div", { class: "formula" }, "−(1/2m)(u″ − l(l+1)u/r²) − D·sin(r)/r·u = E u\nΓ(a→b) ∝ |∫u_a r u_b dr|²·A(l→l′)·κ(2ε² + 1)/3\nκ = √(1 − ε²),  0 < ε ≤ m_ph,  переход вверх"),
          h(
            "div",
            { class: "explain" },
            h("p", null, "У них испускание фотона идёт вместе с переходом частицы вверх. Переход возможен, только если выше есть уровень с моментом l ± 1 не дальше чем на m_ph, а как часто он идёт, решает дипольный матричный элемент и плотность состояний риманова света. Уровни окрашены вероятностью вылета: из зелёных подняться нельзя вовсе, из красных частица выберется наверняка."),
            h("p", null, "В глубокой яме у дна уровни отстоят на ħω > m_ph, и основное состояние заперто. Выше уровни сгущаются, и с некоторой высоты частица снова может излучать и взбираться до гребня. Устойчивому веществу нужен запас — множитель надёжности S у Игана: иначе тепловое возбуждение поднимет частицу туда, откуда она выбирается сама."),
            h("p", null, "Множитель κ(2ε² + 1)/3: медленный свет (ε → m_ph) почти не испускается — у него нет фазового объёма; мягкие фотоны уносятся в основном продольной модой, поле которой не слабеет с частотой.")
          )
        );
      } else {
        const c = classify(D(), m());
        kids.push(
          facts([["D", fmt(D(), 3)], ["m", fmt(m(), 3)], ["основное состояние", ["уровня нет", "излучает", "устойчиво"][c], ["", "warn", "ok"][c]]]),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Граница проходит около ħω = m_ph, то есть D ≈ 3m: лёгкой частице нужна более глубокая яма. А глубина ямы растёт с размером кристалла (вкладка «заряд и кристалл»): маленькие скопления вещества у Игана неустойчивы, большие кристаллы — устойчивы."),
            h("p", null, "Карта считает только основное состояние и переходы из него (l = 0 → l = 1); точку можно перетащить ползунками и посмотреть лестницу целиком.")
          )
        );
      }
      kids.push(h("p", { class: "model" }, "Потенциал заряда — Иган, «Riemannian Electromagnetism [Extra]»; кластер — прямая сумма по узлам. Форма ямы −D·sin(x)/x и критерий «зазор ≤ m_ph» — по «Riemannian Quantum Mechanics»; уровни и функции — численное решение радиального уравнения Шрёдингера; скорости переходов — золотое правило с дипольным элементом и плотностью состояний риманова света (модель, относительные единицы)."));
      L.right.replaceChildren(...kids);
    }
    return {
      id: "matter",
      title: "Вещество",
      hint: "Заряд, кристалл, квантовая устойчивость",
      el: L.el,
      activate() {
        sync();
        draw();
        passport();
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF11, s);
        if (!subs.includes(st.sub)) st.sub = "pot";
        specCache = climbCache = scanCache = null;
        pushControls();
      },
      exportCanvas: () => canvas,
      exportSvg: () => {
        const s = new SvgContext(canvas.width, canvas.height);
        svgOver = s;
        try {
          draw();
        } finally {
          svgOver = null;
        }
        draw();
        return s.toString();
      }
    };
  }

  // src/core/polar.js
  var kOf = (phi) => [Math.cos(phi), Math.sin(phi), 0, 0];
  function polVec(mode, phi) {
    if (mode === "y") return [0, 0, 1, 0];
    if (mode === "z") return [0, 0, 0, 1];
    return [-Math.sin(phi), Math.cos(phi), 0, 0];
  }
  function fields(k, A) {
    const F = (a, b) => k[a] * A[b] - k[b] * A[a];
    return { E: [F(0, 1), F(0, 2), F(0, 3)], B: [F(2, 3), F(3, 1), F(1, 2)], At: A[0], As: [A[1], A[2], A[3]] };
  }
  var norm3 = (v) => Math.hypot(v[0], v[1], v[2]);
  function modeFields(mode, phi) {
    return fields(kOf(phi), polVec(mode, phi));
  }
  function dirOf(theta, psi) {
    return [Math.cos(theta), Math.sin(theta) * Math.cos(psi), Math.sin(theta) * Math.sin(psi)];
  }
  var proj = (w) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? 1 : 0) - w[i] * w[j]));
  var mul = (A, B) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j]));
  var tr = (A) => A[0][0] + A[1][1] + A[2][2];
  function rhoUnpolarized(sigma) {
    return sigma > 0 ? [[1 / 3, 0, 0], [0, 1 / 3, 0], [0, 0, 1 / 3]] : [[0, 0, 0], [0, 0.5, 0], [0, 0, 0.5]];
  }
  function rhoPure(e) {
    const n = norm3(e) || 1, u = e.map((x) => x / n);
    return [0, 1, 2].map((i) => [0, 1, 2].map((j) => u[i] * u[j]));
  }
  function through(rho, wires) {
    let r = rho;
    const out = [];
    for (const w of wires) {
      const P = proj(w);
      r = mul(mul(P, r), P);
      out.push(tr(r));
    }
    return { fractions: out, rho: r };
  }
  function eDir(mode) {
    return mode === "y" ? [0, 1, 0] : mode === "z" ? [0, 0, 1] : [1, 0, 0];
  }

  // src/ui/modes/polar.js
  var DEF12 = { sub: "modes", ph: 45, a: 0, mode: "L", inp: "u", n: 2, t1: 90, p1: 0, t2: 90, p2: 90, t3: 0, p3: 0 };
  var MODE_NAME = { y: "поперечная y", z: "поперечная z", L: "продольная" };
  function createPolar(ctx2) {
    const L = instrument("polar");
    let st = { ...DEF12 };
    const canvas = canvasIn(L.stage);
    let svgOver = null, raf = 0, phase = 0, running = false;
    const redraw = rafThrottle(() => {
      draw();
      passport();
    });
    const changed = () => {
      redraw();
      ctx2.onState();
    };
    const subSeg = seg([["modes", "три моды"], ["filters", "поляроиды"], ["fields", "поля E и B"]], st.sub, (v) => {
      st.sub = v;
      sync();
      changed();
    });
    const modeSeg = seg([["y", "y"], ["z", "z"], ["L", "продольная"]], st.mode, (v) => {
      st.mode = v;
      changed();
    });
    const inpSeg = seg([["u", "неполяризованный"], ["y", "мода y"], ["z", "мода z"], ["L", "продольная"]], st.inp, (v) => {
      st.inp = v;
      changed();
    });
    const nSeg = seg([["1", "один"], ["2", "два"], ["3", "три"]], String(st.n), (v) => {
      st.n = Number(v);
      sync();
      changed();
    });
    const S2 = (key, label2, min, max) => slider({ label: label2, min, max, step: 1, value: st[key], show: (v) => fmt(v, 0) + "°", onInput: (v) => {
      st[key] = v;
      changed();
    } });
    const sl = {
      ph: S2("ph", "Угол φ на окружности дисперсии (v = tg φ)", 0, 89),
      a: S2("a", "Отсчёт наблюдателя: поворот на угол", -60, 60),
      t1: S2("t1", "1-й поляроид: проволоки под углом к лучу", 0, 90),
      p1: S2("p1", "1-й: азимут вокруг луча (от y)", 0, 180),
      t2: S2("t2", "2-й: угол к лучу", 0, 90),
      p2: S2("p2", "2-й: азимут", 0, 180),
      t3: S2("t3", "3-й: угол к лучу", 0, 90),
      p3: S2("p3", "3-й: азимут", 0, 180)
    };
    const anim = check("волна бежит", true, (v) => {
      running = v;
      if (v) loop();
    });
    running = true;
    const presetBox = h("div", { class: "presets" });
    const PRE = [
      ["Скрещённые поляроиды", { sub: "filters", inp: "u", n: 2, t1: 90, p1: 0, t2: 90, p2: 90 }],
      ["…и третий вдоль луча", { sub: "filters", inp: "u", n: 3, t1: 90, p1: 0, t2: 90, p2: 90, t3: 0, p3: 0 }],
      ["Поляроид вдоль луча", { sub: "filters", inp: "u", n: 1, t1: 0, p1: 0 }],
      ["Бесконечно быстрый свет", { sub: "modes", ph: 89, mode: "y", a: 0 }]
    ];
    for (const [t, p] of PRE) presetBox.append(h("button", { onclick: () => {
      st = { ...st, ...p };
      pushControls();
      sync();
      changed();
    } }, t));
    L.left.append(
      h("h2", null, "Поляризация"),
      h("p", { class: "lede" }, "Свет у них — векторная волна с |k| = ω_m, и вектор поляризации A₀ перпендикулярен k в четырёхмерии. Перпендикуляров три: два видны поперечными, третий — продольным. В самом четырёхмерии все три равноправны."),
      subSeg,
      presetBox,
      sl.ph,
      modeSeg,
      sl.a,
      anim,
      inpSeg,
      nSeg,
      sl.t1,
      sl.p1,
      sl.t2,
      sl.p2,
      sl.t3,
      sl.p3
    );
    function pushControls() {
      subSeg.set(st.sub);
      modeSeg.set(st.mode);
      inpSeg.set(st.inp);
      nSeg.set(String(st.n));
      for (const k of Object.keys(sl)) sl[k].set(st[k]);
    }
    function sync() {
      subSeg.set(st.sub);
      const m = st.sub === "modes", f2 = st.sub === "filters";
      sl.ph.hidden = st.sub === "fields" ? false : !m;
      modeSeg.hidden = !m;
      sl.a.hidden = !m;
      anim.hidden = !m;
      inpSeg.hidden = nSeg.hidden = !f2;
      sl.t1.hidden = sl.p1.hidden = !f2;
      sl.t2.hidden = sl.p2.hidden = !(f2 && st.n >= 2);
      sl.t3.hidden = sl.p3.hidden = !(f2 && st.n >= 3);
      L.note.textContent = {
        modes: "Слева — плоскость (t, x): волновой вектор k и продольный вектор поляризации, перпендикулярный k. Справа — луч вдоль x в пространстве: золотые стрелки — электрическое поле, серебряные — магнитное. Поворот отсчёта меняет φ, но не меняет вид моды.",
        filters: "Свет проходит цепочку поляроидов — сеток проволок, гасящих электрическое поле вдоль проволок. Столбики — доля прошедших фотонов: золото — у них (три моды), серебро — у нас (две). Поляроид с проволоками вдоль луча у нас ничего не делает.",
        fields: "Амплитуды электрического и магнитного полей моды при единичной амплитуде A₀, в зависимости от скорости света. У нас для света E = B при любой частоте и продольной моды нет."
      }[st.sub];
      if (m && running) loop();
      else cancelAnimationFrame(raf);
    }
    function loop() {
      cancelAnimationFrame(raf);
      if (!running || st.sub !== "modes" || L.el.hidden) return;
      phase += 0.02;
      draw();
      raf = requestAnimationFrame(loop);
    }
    const wires = () => [[st.t1, st.p1], [st.t2, st.p2], [st.t3, st.p3]].slice(0, st.n).map(([t, p]) => dirOf(t * DEG, p * DEG));
    function rhoIn(sigma) {
      if (st.inp === "u") return rhoUnpolarized(sigma);
      if (st.inp === "L" && sigma < 0) return null;
      return rhoPure(eDir(st.inp));
    }
    function draw() {
      const { g: g2, W, H } = fitCanvas(canvas, svgOver), T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      if (st.sub === "modes") drawModes(g2, T, W, H);
      else if (st.sub === "filters") drawFilters(g2, T, W, H);
      else drawFields(g2, T, W, H);
    }
    const proj2 = (cx, cy, s) => (v) => [cx + s * (v[0] + 0.45 * v[2]), cy - s * (v[1] + 0.3 * v[2])];
    function drawModes(g2, T, W, H) {
      const phi = (st.ph - st.a) * DEG;
      const R0 = Math.min(W * 0.16, H * 0.3), cx = 40 + R0 * 1.3, cy = H * 0.5;
      g2.strokeStyle = T.grid;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.arc(cx, cy, R0, 0, 2 * Math.PI);
      g2.stroke();
      arrow(g2, cx, cy + R0 * 1.25, cx, cy - R0 * 1.25, T.axis, 1, 6);
      arrow(g2, cx - R0 * 1.25, cy, cx + R0 * 1.25, cy, T.axis, 1, 6);
      label(g2, T, "t", cx + 6, cy - R0 * 1.2);
      label(g2, T, "x", cx + R0 * 1.2, cy - 8);
      const k = kOf(phi), eL = polVec("L", phi);
      arrow(g2, cx, cy, cx + R0 * k[1], cy - R0 * k[0], T.accent, 2.4, 9);
      label(g2, T, "k", cx + R0 * k[1] + 6, cy - R0 * k[0] - 4, T.accent);
      arrow(g2, cx, cy, cx + R0 * 0.8 * eL[1], cy - R0 * 0.8 * eL[0], T.ortho, 2.4, 9);
      label(g2, T, "A₀ продольной", cx + R0 * 0.8 * eL[1] + 6, cy - R0 * 0.8 * eL[0] + 14, T.ortho);
      g2.strokeStyle = T.ortho;
      g2.setLineDash([3, 3]);
      g2.lineWidth = 1;
      g2.beginPath();
      g2.moveTo(cx + R0 * 0.8 * eL[1], cy - R0 * 0.8 * eL[0]);
      g2.lineTo(cx + R0 * 0.8 * eL[1], cy);
      g2.stroke();
      g2.beginPath();
      g2.moveTo(cx + R0 * 0.8 * eL[1], cy - R0 * 0.8 * eL[0]);
      g2.lineTo(cx, cy - R0 * 0.8 * eL[0]);
      g2.stroke();
      g2.setLineDash([]);
      label(g2, T, "v = tg φ = " + (Math.abs(Math.cos(phi)) < 1e-3 ? "∞" : fmt(Math.tan(phi), 3)), cx - R0, cy + R0 * 1.25 + 22);
      label(g2, T, "A₀ = (−sin φ, cos φ) в (t, x): пространственная часть ∥ лучу", cx - R0, cy + R0 * 1.25 + 40);
      const x0 = cx + R0 * 1.6, x1 = W - 40, mid = H * 0.5, sc = Math.min(70, H * 0.16);
      const pr = proj2(0, 0, 1), len = (x1 - x0) / sc;
      const toS = (v) => {
        const p = pr(v);
        return [x0 + p[0] * sc, mid + p[1] * sc];
      };
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      const a0 = toS([0, 0, 0]), a1 = toS([len - 0.5, 0, 0]);
      arrow(g2, a0[0], a0[1], a1[0], a1[1], T.axis, 1, 6);
      label(g2, T, "луч (x)", a1[0] - 40, a1[1] + 18);
      const f2 = modeFields(st.mode, phi), K = 2.5 * Math.sin(phi), Om = 2.5 * Math.cos(phi);
      const n = 34;
      for (let i = 0; i <= n; i++) {
        const x = (len - 1) * i / n, c = Math.cos(K * x - Om * phase * 3);
        const base = toS([x, 0, 0]);
        const E = f2.E.map((q) => q * c), B = f2.B.map((q) => q * c);
        if (st.mode === "L") {
          const xs = x + 0.12 * E[0], s0 = toS([xs, -0.8, 0]), s1 = toS([xs, 0.8, 0]);
          g2.strokeStyle = T.ortho;
          g2.globalAlpha = 0.35 + 0.3 * Math.abs(c);
          g2.lineWidth = 1;
          g2.beginPath();
          g2.moveTo(s0[0], s0[1]);
          g2.lineTo(s1[0], s1[1]);
          g2.stroke();
          g2.globalAlpha = 1;
          const e2 = toS([x + 0.45 * E[0], 0, 0]);
          arrow(g2, base[0], base[1], e2[0], e2[1], T.ortho, 1.8, 5);
        } else {
          const e = toS([x + 0, E[1], E[2]]);
          arrow(g2, base[0], base[1], e[0], e[1], T.ortho, 1.8, 5);
        }
        const bb = toS([x, B[1] * 0.85, B[2] * 0.85]);
        if (Math.hypot(B[1], B[2]) > 0.02) arrow(g2, base[0], base[1], bb[0], bb[1], T.ours, 1.2, 4);
      }
      label(g2, T, "мода: " + MODE_NAME[st.mode] + ";  |E| = " + fmt(norm3(f2.E), 3) + ",  |B| = " + fmt(norm3(f2.B), 3), x0, 30, T.ortho);
    }
    function drawFilters(g2, T, W, H) {
      const ws = wires(), ro = rhoIn(1), ru = rhoIn(-1);
      const fo = ro ? through(ro, ws).fractions : [], fu = ru ? through(ru, ws).fractions : [];
      const n = ws.length, x0 = 70, span = W - 140, cy = H * 0.34, sc = Math.min(60, H * 0.12);
      const pr = proj2(0, 0, 1);
      const pos = (i) => x0 + span * (i + 1) / (n + 1.5);
      g2.strokeStyle = T.axis;
      arrow(g2, x0 - 20, cy, W - 30, cy, T.axis, 1.2, 7);
      label(g2, T, "луч", W - 60, cy + 18);
      label(g2, T, "вход: " + (st.inp === "u" ? "неполяризованный" : MODE_NAME[st.inp]), x0 - 20, cy - sc * 1.3);
      ws.forEach((w, i) => {
        const x = pos(i);
        const c = [[0, -1, -1], [0, 1, -1], [0, 1, 1], [0, -1, 1]].map((v) => {
          const p = pr(v);
          return [x + p[0] * sc * 0.8, cy + p[1] * sc * 0.8];
        });
        g2.strokeStyle = T.line;
        g2.lineWidth = 1.2;
        g2.beginPath();
        g2.moveTo(c[0][0], c[0][1]);
        for (const q of c.slice(1)) g2.lineTo(q[0], q[1]);
        g2.closePath();
        g2.stroke();
        for (let j = -2; j <= 2; j++) {
          const perp2 = Math.abs(w[0]) > 0.9 ? [0, 1, 0] : [0, -w[2], w[1]];
          const pn = Math.hypot(...perp2) || 1;
          const o = perp2.map((q) => q / pn * j * 0.3);
          const p0 = pr([o[0] - w[0] * 0.9, o[1] - w[1] * 0.9, o[2] - w[2] * 0.9]), p1 = pr([o[0] + w[0] * 0.9, o[1] + w[1] * 0.9, o[2] + w[2] * 0.9]);
          g2.strokeStyle = T.accent;
          g2.lineWidth = 1.6;
          g2.beginPath();
          g2.moveTo(x + p0[0] * sc * 0.8, cy + p0[1] * sc * 0.8);
          g2.lineTo(x + p1[0] * sc * 0.8, cy + p1[1] * sc * 0.8);
          g2.stroke();
        }
        label(g2, T, i + 1 + "-й", x - 10, cy + sc * 1.3);
      });
      const bb = { x: x0, y: H * 0.58, w: span, h: H * 0.32 };
      const { X, Y } = frame(g2, T, bb, [0, n + 1], [0, 1], "", "доля прошедших фотонов", [], [[0, "0"], [1 / 3, "1/3"], [0.5, "1/2"], [2 / 3, "2/3"], [1, "1"]]);
      const bw = Math.min(28, bb.w / (n + 1) / 3);
      const all = (arr) => [1].concat(arr);
      [[all(fo), T.ortho, -1, ro], [all(fu), T.ours, 1, ru]].forEach(([arr, col, side, ok]) => {
        if (!ok) return;
        arr.forEach((v, i) => {
          g2.fillStyle = col;
          g2.fillRect(X(i + 0.5) + side * bw * 0.55 - bw / 2, Y(v), bw, Y(0) - Y(v));
          label(g2, T, fmt(v, 3), X(i + 0.5) + side * bw * 0.55 - bw / 2, Y(v) - 4, col);
        });
      });
      for (let i = 0; i <= n; i++) label(g2, T, i === 0 ? "вход" : "после " + i + "-го", X(i + 0.5) - 24, bb.y + bb.h + 16);
      if (!ru) label(g2, T, "у нас продольной моды нет", bb.x + 10, bb.y + 16, T.ours);
    }
    function drawFields(g2, T, W, H) {
      const box = { x: 70, y: 36, w: W - 100, h: H - 100 };
      const { X, Y } = frame(
        g2,
        T,
        box,
        [0, 90],
        [0, 1.1],
        "угол φ: 0° — медленный свет, 45° — синий (v = 1), 90° — бесконечно быстрый",
        "амплитуда поля при |A₀| = 1",
        [[0, "0°"], [45, "45°"], [90, "90°"]],
        [[0, "0"], [0.5, "0,5"], [1, "1"]]
      );
      const pts = (fn) => {
        const a = [];
        for (let i = 0; i <= 180; i++) {
          const ph = i / 2 * DEG;
          a.push([X(i / 2), Y(fn(ph))]);
        }
        return a;
      };
      curve(g2, pts(() => 1), T.ortho, 3);
      curve(g2, pts((ph) => norm3(modeFields("y", ph).E)), T.ortho, 2, [6, 4]);
      curve(g2, pts((ph) => norm3(modeFields("y", ph).B)), T.ours, 2, [6, 4]);
      g2.strokeStyle = T.accent;
      g2.setLineDash([3, 4]);
      g2.beginPath();
      g2.moveTo(X(st.ph), box.y);
      g2.lineTo(X(st.ph), box.y + box.h);
      g2.stroke();
      g2.setLineDash([]);
      label(g2, T, "продольная: |E| = ω_m, B = 0", X(2), Y(1) - 8, T.ortho);
      label(g2, T, "поперечные: |E| = ν = cos φ", X(4), Y(0.85), T.ortho);
      label(g2, T, "поперечные: |B| = κ = sin φ", X(55), Y(0.62), T.ours);
    }
    function passport() {
      const kids = [h("h2", null, "Паспорт")];
      if (st.sub === "modes") {
        const phi = (st.ph - st.a) * DEG, f2 = modeFields(st.mode, phi), A = polVec(st.mode, phi);
        kids.push(
          facts([
            ["φ в этом отсчёте", fmt(st.ph - st.a, 0) + "°"],
            ["скорость v", Math.abs(Math.cos(phi)) < 1e-3 ? "∞" : fmt(Math.tan(phi), 3)],
            ["мода", MODE_NAME[st.mode], "ortho"],
            ["A₀ (t; x, y, z)", A.map((q) => fmt(q, 3)).join("; ")],
            ["E", f2.E.map((q) => fmt(q, 3)).join("; ")],
            ["B", f2.B.map((q) => fmt(q, 3)).join("; ")]
          ]),
          h("div", { class: "formula" }, "A = A₀·sin(k·x),  |k| = ω_m,  A₀·k = 0\nF = k ∧ A₀:  E_i = k_t A_i − k_i A_t"),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Для луча вдоль x вектор k лежит в плоскости (t, x). Перпендикулярные ему направления — y, z и одно направление в самой плоскости (t, x). Последнее, спроецированное в пространство, смотрит вдоль луча: это продольная мода. У неё есть и временная составляющая A_t = −sin φ."),
            h("p", null, "Электрическое поле продольной моды всегда направлено вдоль луча и равно ω_m, магнитного нет. У поперечных E = cos φ, B = sin φ: медленный свет почти чисто электрический, бесконечно быстрый — чисто магнитный. Поверните отсчёт: φ меняется, вид моды — нет.")
          )
        );
      } else if (st.sub === "filters") {
        const ws = wires(), ro = rhoIn(1), ru = rhoIn(-1);
        const fo = ro ? through(ro, ws).fractions : [], fu = ru ? through(ru, ws).fractions : [];
        kids.push(
          facts([["поляроидов", String(ws.length)], ["прошло у них", fmt(fo[fo.length - 1], 4), "ortho"], ["прошло у нас", ru ? fmt(fu[fu.length - 1], 4) : "— (такой моды нет)"]]),
          h("div", { class: "formula" }, "ρ_неполяр = I/3 (у них),  (ŷŷ + ẑẑ)/2 (у нас)\nпоглощение сеткой: P = I − ŵŵ\nдоля = Tr(P…P ρ P…P)"),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Неполяризованный свет поровну делится между тремя модами: каждая — фотон той же энергии. Один поперечный поляроид пропускает 2/3, два скрещённых — 1/3: проходит продольная мода, которой поперечные проволоки не касаются. У нас скрещённые поляроиды тёмные."),
            h("p", null, "Чтобы погасить продольную моду, нужны проволоки вдоль луча (стопка пластин по ходу света). У нас такой поляроид ничего не делает. Два поперечных поляроида под углом χ: у них (1 + cos²χ)/3, у нас ½·cos²χ.")
          )
        );
      } else {
        const ph = st.ph * DEG;
        kids.push(
          facts([["φ", fmt(st.ph, 0) + "°"], ["поперечная: |E|", fmt(Math.cos(ph), 3)], ["поперечная: |B|", fmt(Math.sin(ph), 3)], ["продольная: |E|", "1"], ["продольная: |B|", "0"]]),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Средняя энергия плоской волны у Игана ½·A₀²·ω² одна для всех трёх мод: они отличаются только тем, как четырёхмерный вектор A₀ ложится на пространство и время наблюдателя."),
            h("p", null, "Плотность энергии поля у них — ½(|E|² − |B|² + ω²_m(|A|² − φ²)): магнитное поле входит с минусом, и мгновенная плотность бывает отрицательной.")
          )
        );
      }
      kids.push(h("p", { class: "model" }, "Моды и поля — по Игану, «Riemannian Electromagnetism» и «[Extra]». Поляроид — идеальная сетка, гасящая составляющую E вдоль проволок (модель)."));
      L.right.replaceChildren(...kids);
    }
    return {
      id: "polar",
      title: "Поляризация",
      hint: "Три моды света, поляроиды",
      el: L.el,
      activate() {
        sync();
        draw();
        passport();
      },
      deactivate() {
        cancelAnimationFrame(raf);
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF12, s);
        if (!["modes", "filters", "fields"].includes(st.sub)) st.sub = "modes";
        if (!["y", "z", "L"].includes(st.mode)) st.mode = "L";
        if (!["u", "y", "z", "L"].includes(st.inp)) st.inp = "u";
        st.n = Math.max(1, Math.min(3, Math.round(st.n)));
        pushControls();
      },
      exportCanvas: () => canvas,
      exportSvg: () => {
        const s = new SvgContext(canvas.width, canvas.height);
        svgOver = s;
        try {
          draw();
        } finally {
          svgOver = null;
        }
        draw();
        return s.toString();
      }
    };
  }

  // src/ui/modes/arrows.js
  var DEF13 = { sub: "kac", N: 240, mu: 0.08, g: 2e-3, T: 80, cond: "AB", t: 0, seed: 1, fT: 12, fn: -3, fd: "pulses" };
  var FN = 256;
  var FL = 64;
  var FNT = 150;
  function createArrows(ctx2) {
    const L = instrument("arrows");
    let st = { ...DEF13 };
    const canvas = canvasIn(L.stage);
    let svgOver = null, model = null, raf = 0, playing = false, field = null;
    const redraw = rafThrottle(() => {
      draw();
      passport();
    });
    const rebuild = () => {
      model = null;
      redraw();
      ctx2.onState();
    };
    const refield = () => {
      field = null;
      redraw();
      ctx2.onState();
    };
    function buildField() {
      const R = rng(st.seed * 31 + 5), eps = Math.pow(10, st.fn);
      let a0, aT;
      if (st.fd === "pulses") {
        a0 = packet(FN, FL, FL * 0.3, 1.6, 0.6);
        aT = packet(FN, FL, FL * 0.7, 1.6, 0.6, -1);
      } else {
        a0 = packet(FN, FL, FL * 0.5, 1.6, 0.6);
        aT = noise(FN, R, 0.5);
      }
      for (let i = 0; i < FN; i++) {
        a0[i] += eps * (2 * R() - 1);
        aT[i] += eps * (2 * R() - 1);
      }
      field = { o: solve2(1, a0, aT, FL, st.fT, FNT), u: solve2(-1, a0, aT, FL, st.fT, FNT) };
    }
    const getField = () => {
      if (!field) buildField();
      return field;
    };
    function build() {
      const R = rng(st.seed * 2654435761 % 2147483647 + 7);
      const rg = makeRings(st.N, st.mu, st.g, R);
      const tr2 = trajectories(rg, st.T);
      const sol = solve(tr2, st.N, st.cond, R);
      model = { rg, tr: tr2, sol, ser: series(tr2, sol.c0, st.N) };
    }
    const get = () => {
      if (!model) build();
      return model;
    };
    const subSeg = seg([["kac", "кольца Каца"], ["field", "поле с условиями в прошлом и будущем"]], st.sub, (v) => {
      st.sub = v;
      stop();
      sync();
      redraw();
      ctx2.onState();
    });
    const fdSeg = seg([["pulses", "порядок в начале и в конце"], ["noise", "порядок в начале, хаос в конце"]], st.fd, (v) => {
      st.fd = v;
      refield();
    });
    const fsl = {
      fT: slider({ label: "Длина истории T (в 1/ω_m)", min: 2, max: 40, step: 0.01, value: st.fT, show: (v) => fmt(v, 2), onInput: (v) => {
        st.fT = v;
        refield();
      } }),
      fn: slider({ label: "Неточность данных (логарифм)", min: -8, max: 0, step: 0.1, value: st.fn, show: (u) => "10^" + fmt(u, 1), onInput: (v) => {
        st.fn = v;
        refield();
      } })
    };
    const condSeg = seg([["A", "порядок только в начале (A)"], ["B", "только в конце (B)"], ["AB", "оба условия"]], st.cond, (v) => {
      st.cond = v;
      rebuild();
    });
    const sl = {
      N: slider({ label: "Шаров на кольце N", min: 60, max: 400, step: 10, value: st.N, show: (v) => String(v), onInput: (v) => {
        st.N = v;
        rebuild();
      } }),
      mu: slider({ label: "Доля меток μ (перекрашивают шар)", min: 0.01, max: 0.5, step: 5e-3, value: st.mu, show: (v) => fmt(v, 3), onInput: (v) => {
        st.mu = v;
        rebuild();
      } }),
      g: slider({ label: "Связь колец: доля мостов g", min: 0, max: 0.1, step: 5e-4, value: st.g, show: (v) => fmt(v, 4), onInput: (v) => {
        st.g = v;
        rebuild();
      } }),
      T: slider({ label: "Длина истории T (тактов)", min: 10, max: 200, step: 1, value: st.T, show: (v) => String(v), onInput: (v) => {
        st.T = v;
        st.t = Math.min(st.t, v);
        sl.t.querySelector("input").max = String(v);
        rebuild();
      } }),
      t: slider({ label: "Момент t", min: 0, max: st.T, step: 1, value: st.t, show: (v) => String(v), onInput: (v) => {
        st.t = v;
        redraw();
        ctx2.onState();
      } })
    };
    const playBtn = h("button", { class: "btn", onclick: () => playing ? stop() : play() }, "▶ прокрутить");
    const againBtn = h("button", { class: "btn", onclick: () => {
      st.seed = st.seed * 48271 % 2147483647;
      rebuild();
    } }, "⟳ другие кольца");
    const presetBox = h("div", { class: "presets" });
    const PRE = [
      ["Одна стрела", { cond: "A", g: 0.01 }],
      ["Две стрелы, слабая связь", { cond: "AB", g: 1e-3 }],
      ["Две стрелы, сильная связь", { cond: "AB", g: 0.05 }],
      ["Без связи", { cond: "AB", g: 0 }]
    ];
    for (const [t, p] of PRE) presetBox.append(h("button", { onclick: () => {
      Object.assign(st, p);
      pushControls();
      rebuild();
    } }, t));
    L.left.append(
      h("h2", null, "Две стрелы"),
      h("p", { class: "lede" }, "Стрела времени — не геометрия, а граничное условие: порядок задан с одной стороны истории. Здесь у системы A порядок в начале, у системы B — в конце, и они обмениваются шарами. Можно ли выполнить оба условия сразу?"),
      subSeg,
      presetBox,
      condSeg,
      sl.g,
      sl.mu,
      sl.T,
      sl.N,
      sl.t,
      h("div", { class: "row" }, playBtn, againBtn),
      fdSeg,
      fsl.fT,
      fsl.fn
    );
    const kacEls = [presetBox, condSeg, sl.g, sl.mu, sl.T, sl.N, sl.t, playBtn.parentNode], fieldEls = [fdSeg, fsl.fT, fsl.fn];
    function sync() {
      subSeg.set(st.sub);
      for (const e of kacEls) e.hidden = st.sub !== "kac";
      for (const e of fieldEls) e.hidden = st.sub !== "field";
      L.note.textContent = st.sub === "kac" ? "" : "Поле ψ(t, x) на отрезке времени [0, T] (по вертикали, время вверх) и по кругу x (по горизонтали): данные заданы внизу (в начале) и вверху (в конце). Слева — ортогональный мир, справа — наш. Внизу — во сколько раз решение усиливает неточность данных в каждой гармонике.";
    }
    function pushControls() {
      subSeg.set(st.sub);
      fdSeg.set(st.fd);
      for (const k of Object.keys(fsl)) fsl[k].set(st[k]);
      condSeg.set(st.cond);
      sl.t.querySelector("input").max = String(st.T);
      for (const k of Object.keys(sl)) sl[k].set(st[k]);
    }
    function play() {
      playing = true;
      playBtn.textContent = "❚❚ стоп";
      if (st.t >= st.T) st.t = 0;
      let last = 0;
      const step2 = (ts) => {
        if (!playing) return;
        if (ts - last > 60) {
          last = ts;
          st.t++;
          sl.t.set(st.t);
          draw();
          if (st.t >= st.T) {
            stop();
            passport();
            ctx2.onState();
            return;
          }
        }
        raf = requestAnimationFrame(step2);
      };
      raf = requestAnimationFrame(step2);
    }
    function stop() {
      playing = false;
      cancelAnimationFrame(raf);
      playBtn.textContent = "▶ прокрутить";
    }
    function draw() {
      const { g: g2, W, H } = fitCanvas(canvas, svgOver), T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      if (st.sub === "field") {
        drawField(g2, T, W, H);
        return;
      }
      const M2 = get(), N2 = st.N, t = Math.min(st.t, st.T);
      const cx = W * 0.27, cy = H * 0.5, Ro = Math.min(W * 0.24, H * 0.42), Ri = Ro * 0.72;
      const at = (r, s) => {
        const a = -Math.PI / 2 + 2 * Math.PI * s / N2;
        const rr = r ? Ri : Ro;
        return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
      };
      for (let s = 0; s < N2; s++) {
        const mid = s + 0.5;
        if (M2.rg.br[s]) {
          const p0 = at(0, mid), p1 = at(1, mid);
          g2.strokeStyle = T.accent;
          g2.lineWidth = 1.5;
          g2.beginPath();
          g2.moveTo(p0[0], p0[1]);
          g2.lineTo(p1[0], p1[1]);
          g2.stroke();
        }
        for (const r of [0, 1]) if ((r ? M2.rg.mB : M2.rg.mA)[s]) {
          const p = at(r, mid), q = p;
          const ang = -Math.PI / 2 + 2 * Math.PI * mid / N2;
          g2.strokeStyle = T.dim;
          g2.lineWidth = 1;
          g2.beginPath();
          g2.moveTo(p[0] - 4 * Math.cos(ang), p[1] - 4 * Math.sin(ang));
          g2.lineTo(q[0] + 4 * Math.cos(ang), q[1] + 4 * Math.sin(ang));
          g2.stroke();
        }
      }
      const rad = Math.max(1.5, Math.min(4, Math.PI * Ri / N2 * 0.8));
      const ring = M2.tr.ring[t], site = M2.tr.site[t], par = M2.tr.par[t];
      for (let b = 0; b < 2 * N2; b++) {
        const white = (M2.sol.c0[b] ^ par[b]) === 0;
        const p = at(ring[b], site[b]);
        g2.fillStyle = white ? T.ink : T.bg;
        g2.strokeStyle = T.line;
        g2.lineWidth = 0.8;
        g2.beginPath();
        g2.arc(p[0], p[1], rad, 0, 2 * Math.PI);
        g2.fill();
        g2.stroke();
      }
      label(g2, T, "A — внешнее кольцо", 14, 22, T.ortho);
      label(g2, T, "B — внутреннее", 14, 40, T.ok);
      label(g2, T, "t = " + t + " из " + st.T, cx - 30, cy + 4);
      const box = { x: W * 0.56, y: 40, w: W * 0.41, h: H - 110 };
      const { X, Y } = frame(
        g2,
        T,
        box,
        [0, st.T],
        [0, 1],
        "такт t",
        "энтропия на шар H (бит); 0 — порядок, 1 — хаос",
        [[0, "0"], [st.T, String(st.T)]],
        [[0, "0"], [0.5, "0,5"], [1, "1"]]
      );
      curve(g2, M2.ser.map((q) => [X(q.t), Y(q.HA)]), T.ortho, 2.2);
      curve(g2, M2.ser.map((q) => [X(q.t), Y(q.HB)]), T.ok, 2.2);
      g2.strokeStyle = T.accent;
      g2.setLineDash([3, 4]);
      g2.beginPath();
      g2.moveTo(X(t), box.y);
      g2.lineTo(X(t), box.y + box.h);
      g2.stroke();
      g2.setLineDash([]);
      label(g2, T, "A", X(1) + 4, Y(M2.ser[0].HA) + (M2.ser[0].HA < 0.5 ? -6 : 16), T.ortho);
      label(g2, T, "B", X(st.T) - 14, Y(M2.ser[st.T].HB) + (M2.ser[st.T].HB < 0.5 ? -6 : 16), T.ok);
    }
    function rgbOf(css) {
      const m = /#([0-9a-f]{6})/i.exec(css);
      if (m) {
        const n = parseInt(m[1], 16);
        return [n >> 16, n >> 8 & 255, n & 255];
      }
      const r = /rgba?\(([^)]+)\)/.exec(css);
      if (r) return r[1].split(",").slice(0, 3).map(Number);
      return [200, 200, 200];
    }
    function heat(g2, T, rows, x, y, w, hgt, scale) {
      const nt = rows.length, n = rows[0].length, c = document.createElement("canvas");
      c.width = n;
      c.height = nt;
      const cg = c.getContext("2d"), img = cg.createImageData(n, nt), bg = rgbOf(T.bg), pos = rgbOf(T.ortho), neg = rgbOf(T.ours);
      for (let it = 0; it < nt; it++) {
        const row = rows[it], yy = nt - 1 - it;
        for (let i = 0; i < n; i++) {
          const v = Math.max(-1, Math.min(1, row[i] / scale)), a = Math.abs(v), col = v >= 0 ? pos : neg, o = 4 * (yy * n + i);
          img.data[o] = bg[0] + (col[0] - bg[0]) * a;
          img.data[o + 1] = bg[1] + (col[1] - bg[1]) * a;
          img.data[o + 2] = bg[2] + (col[2] - bg[2]) * a;
          img.data[o + 3] = 255;
        }
      }
      cg.putImageData(img, 0, 0);
      g2.drawImage(c, x, y, w, hgt);
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.strokeRect(x, y, w, hgt);
    }
    function drawField(g2, T, W, H) {
      const F = getField();
      const pw = (W - 120) / 2, ph = (H - 70) * 0.6;
      const scale = 1;
      heat(g2, T, F.o.rows, 50, 34, pw, ph, scale);
      heat(g2, T, F.u.rows, 90 + pw, 34, pw, ph, scale);
      label(g2, T, "ортогональный мир: ∂²ₜψ + ∂²ₓψ + ω²ₘψ = 0", 50, 24, T.ortho);
      label(g2, T, "наш мир: ∂²ₜψ − ∂²ₓψ + ω²ₘψ = 0", 90 + pw, 24, T.ours);
      for (const x0 of [50, 90 + pw]) {
        label(g2, T, "t = 0 (данные)", x0, 34 + ph + 16);
        label(g2, T, "t = T (данные)", x0 + pw - 88, 30);
      }
      const box = { x: 70, y: 34 + ph + 50, w: W - 100, h: H - (34 + ph + 50) - 40 };
      const ks = [], ao = [], au = [];
      for (let j = 0; j <= FN / 2; j++) {
        const k = 2 * Math.PI * j / FL;
        ks.push(k);
        ao.push(F.o.laws[j].amp);
        au.push(F.u.laws[j].amp);
      }
      const kmax = ks[ks.length - 1];
      const { X, Y } = frame(g2, T, box, [0, kmax], [0.5, 1e6], "волновое число k (в ω_m)", "усиление неточности 1/|sin νT| (log)", [[0, "0"], [1, "ω_m"], [5, "5"], [10, "10"]], [[1, "1"], [1e3, "10³"], [1e6, "10⁶"]], { y: true });
      const bar = (arr, col, dx) => {
        g2.fillStyle = col;
        arr.forEach((a, j) => {
          const yv = Math.min(1e6, Math.max(0.5, a));
          g2.fillRect(X(ks[j]) + dx, Y(yv), 2, Y(0.5) - Y(yv));
        });
      };
      bar(au, T.ours, 1);
      bar(ao, T.ortho, -2);
      g2.strokeStyle = T.accent;
      g2.setLineDash([3, 4]);
      g2.beginPath();
      g2.moveTo(X(1), box.y);
      g2.lineTo(X(1), box.y + box.h);
      g2.stroke();
      g2.setLineDash([]);
    }
    function passport() {
      if (st.sub === "field") {
        passportField();
        return;
      }
      const M2 = get(), s0 = M2.ser[0], sT = M2.ser[st.T], N2 = st.N;
      const kids = [
        h("h2", null, "Паспорт"),
        facts([
          ["условия", { A: "A упорядочено при t = 0", B: "B упорядочено при t = T", AB: "A при t = 0 и B при t = T" }[st.cond]],
          ["A: белых при t = 0", fmt(s0.A * 100, 1) + " %", "ortho"],
          ["A: белых при t = T", fmt(sT.A * 100, 1) + " %"],
          ["B: белых при t = 0", fmt(s0.B * 100, 1) + " %"],
          ["B: белых при t = T", fmt(sT.B * 100, 1) + " %", "ok"],
          ["мостов между кольцами", String(M2.rg.br.reduce((x, y) => x + y, 0))],
          st.cond === "AB" ? ["шаров под двумя условиями", String(M2.sol.both)] : null,
          st.cond === "AB" ? ["из них в конфликте", String(M2.sol.conflicts) + " (ожидается ≈ " + fmt(expectedConflicts(st.g, st.T) * N2, 0) + ")", M2.sol.conflicts ? "warn" : "ok"] : null,
          ["время забывания 1/(2μ)", fmt(1 / (2 * st.mu), 1) + " тактов"]
        ]),
        h("div", { class: "formula" }, "без мостов: доля белых через t тактов\n  ½(1 + (1 − 2μ)^t)\nконфликт: шар начал в A, кончил в B,\n  а по дороге перекрасился нечётное число раз"),
        h(
          "div",
          { class: "explain" },
          h("p", null, "Динамика колец обратима: по состоянию в любой момент восстанавливается вся история в обе стороны. Стрелу задаёт только условие — с какой стороны истории назначен порядок. У A энтропия растёт от начала, у B — убывает к концу: для обитателя B его время течёт справа налево."),
          h("p", null, "Траектории шаров от цветов не зависят, поэтому цвет каждого шара — один бит, а условия — уравнения на этот бит. Шар, перешедший из A в B, несёт оба условия; если по дороге он перекрасился нечётное число раз, их не выполнить вместе. Без связи конфликтов нет: две стрелы живут рядом, не мешая. При слабой связи конфликтов мало — стрелы сосуществуют. При сильной обе стрелы стираются: порядок A в начале и порядок B в конце не могут быть выполнены одной историей."),
          h("p", null, "Шульман показал, что при слабой связи стрелы уживаются; Це возражал, что для сильно перемешанного вещества — нет. Модель показывает обе области. Для мира Игана: обращённые звёзды и их свет — слабая связь, и она возможна; тесное смешение вещества двух стрел — сильная, и такой истории может просто не найтись.")
        ),
        h("p", { class: "model" }, "Модель: кольца Каца с двувременными граничными условиями. Постановка — Л. Шульман, «Opposite thermodynamic arrows of time» (1999; у него — связанные «отображения кота»). Выбор истории равновероятен среди всех, удовлетворяющих условиям; конфликтный бит выполняет одно условие из двух наугад.")
      ];
      L.right.replaceChildren(...kids);
    }
    function passportField() {
      const F = getField(), eps = Math.pow(10, st.fn);
      let res = null;
      for (let j = 0; j <= FN / 2; j++) {
        const l = F.o.laws[j];
        if (l.kind === "osc" && (!res || l.amp > res.amp)) res = { j, ...l };
      }
      let maxU = 0, maxO = 0;
      for (const r of F.u.rows) for (const v of r) maxU = Math.max(maxU, Math.abs(v));
      for (const r of F.o.rows) for (const v of r) maxO = Math.max(maxO, Math.abs(v));
      const nOsc = F.o.laws.filter((l) => l.kind === "osc").length;
      const nextRes = res ? Math.PI * Math.max(1, Math.round(res.nu * st.fT / Math.PI)) / res.nu : null;
      L.right.replaceChildren(
        h("h2", null, "Паспорт"),
        facts([
          ["T", fmt(st.fT, 3)],
          ["неточность данных", "10^" + fmt(st.fn, 1)],
          ["у них: колеблющихся гармоник", String(nOsc) + " из " + FN, "ortho"],
          ["у них: наибольшее усиление", fmt(F.o.ampMax, 3), F.o.ampMax > 100 ? "warn" : "ortho"],
          ["у нас: наибольшее усиление", fmt(F.u.ampMax, 3), F.u.ampMax > 100 ? "warn" : null],
          ["|ψ| max у них / у нас", fmt(maxO, 3) + " / " + fmt(maxU, 3)],
          ["у них при 256 / 4096 / 65536 гармониках", [256, 4096, 65536].map((n) => fmt(maxAmp(1, n, FL, st.fT), 3)).join(" / "), "ortho"],
          ["у нас при 256 / 4096 / 65536 гармониках", [256, 4096, 65536].map((n) => fmt(maxAmp(-1, n, FL, st.fT), 3)).join(" / ")],
          res ? ["ближайший резонанс у них", "k = " + fmt(2 * Math.PI * res.j / FL, 3) + ": T = " + fmt(nextRes, 3)] : null
        ]),
        h("div", { class: "formula" }, "ψ_k(t) = ψ_k(0)·f(T − t) + ψ_k(T)·f(t)\nу них: k < ω_m — f = sin(νs)/sin(νT),  ν = √(ω²ₘ − k²)\n       k > ω_m — f = sh(κs)/sh(κT) ≤ 1\nу нас: все k — f = sin(νs)/sin(νT),  ν = √(k² + ω²ₘ)"),
        h(
          "div",
          { class: "explain" },
          h("p", null, "Волновое уравнение ортогонального мира эллиптическое. Задать поле и его скорость в начале и считать вперёд нельзя: короткие гармоники растут как e^{κt} (см. «Волну»). Зато естественна задача с данными на всей границе области — в том числе в будущем. Короткие гармоники тогда затухают от обоих концов внутрь: середина истории «забывает» и начало, и конец."),
          h("p", null, "Колеблющихся гармоник — только k < ω_m, их конечное число. Условия в двух моментах противоречат друг другу лишь в резонансе sin(νT) = 0 — и то для одной гармоники. Подведите T к резонансу: усиление растёт, и порядок в начале и в конце перестаёт помещаться в одну историю. Это поле — сплошная версия конфликта из колец Каца."),
          h("p", null, "У нас уравнение гиперболическое, и у каждой из бесконечного числа гармоник свой делитель sin(νT); при большом k найдутся сколь угодно малые. Поэтому у нас условия «в прошлом и в будущем» вообще некорректны: малейшая неточность данных раздувается. Ортогональный мир, наоборот, для таких условий создан: две стрелы времени здесь — не экзотика, а то, чего требует уравнение.")
        ),
        h("p", { class: "model" }, "Одно измерение пространства, круг длиной " + FL + "/ω_m, " + FN + " гармоник. Решение точное по гармоникам; «неточность» — равномерный шум в данных обоих концов. Цвет: золото — ψ > 0, серебро — ψ < 0, насыщение при |ψ| ≥ 1.")
      );
    }
    return {
      id: "arrows",
      title: "Две стрелы",
      hint: "Вещество с противоположными стрелами времени",
      el: L.el,
      activate() {
        sync();
        draw();
        passport();
      },
      deactivate() {
        stop();
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF13, s);
        if (!["kac", "field"].includes(st.sub)) st.sub = "kac";
        if (!["pulses", "noise"].includes(st.fd)) st.fd = "pulses";
        field = null;
        if (!["A", "B", "AB"].includes(st.cond)) st.cond = "AB";
        st.N = Math.round(Math.max(60, Math.min(400, st.N)));
        st.T = Math.round(Math.max(10, Math.min(200, st.T)));
        st.t = Math.max(0, Math.min(st.T, Math.round(st.t)));
        model = null;
        pushControls();
      },
      exportCanvas: () => canvas,
      exportSvg: () => {
        const s = new SvgContext(canvas.width, canvas.height);
        svgOver = s;
        try {
          draw();
        } finally {
          svgOver = null;
        }
        draw();
        return s.toString();
      }
    };
  }

  // src/core/particles.js
  function vertex(m, M2, orient) {
    if (M2 > 2 * m) return null;
    const half = Math.asin(M2 / (2 * m));
    const pin = [m * Math.cos(orient - half), m * Math.sin(orient - half)];
    const pout = [m * Math.cos(orient + half), m * Math.sin(orient + half)];
    const k = [pout[0] - pin[0], pout[1] - pin[1]];
    return { pin, pout, k, opening: 2 * half };
  }
  var inFrame = (v, a) => [v[0] * Math.cos(a) + v[1] * Math.sin(a), -v[0] * Math.sin(a) + v[1] * Math.cos(a)];
  function story(vx, a) {
    const tin = inFrame(vx.pin, a)[0], tout = inFrame(vx.pout, a)[0], tk = inFrame(vx.k, a)[0];
    const before = [], after = [];
    (tin >= 0 ? before : after).push(tin >= 0 ? "частица" : "античастица");
    (tout >= 0 ? after : before).push(tout >= 0 ? "частица" : "античастица");
    (tk >= 0 ? before : after).push("фотон");
    let name;
    const nb = before.length, hasAnti = before.includes("античастица") || after.includes("античастица");
    if (before.length === 1 && before[0] === "фотон") name = "рождение пары";
    else if (after.length === 1 && after[0] === "фотон") name = "аннигиляция";
    else if (before.includes("фотон")) name = hasAnti ? "античастица поглощает фотон" : "частица поглощает фотон";
    else name = hasAnti ? "античастица испускает фотон" : "частица испускает фотон";
    return { before, after, name, t: { pin: tin, pout: tout, k: tk }, n: nb };
  }
  function isoclinic(alpha, beta) {
    return { thL: (alpha + beta) / 2, thR: (beta - alpha) / 2 };
  }

  // src/ui/modes/particles.js
  var DEF14 = { sub: "vertex", m: 0.8, or: 20, a: 0, al: 0, be: 0 };
  var D2R = Math.PI / 180;
  function createParticles(ctx2) {
    const L = instrument("particles");
    let st = { ...DEF14 };
    const canvas = canvasIn(L.stage);
    let svgOver = null, raf = 0, playing = false;
    const redraw = rafThrottle(() => {
      draw();
      passport();
    });
    const changed = () => {
      redraw();
      ctx2.onState();
    };
    const subSeg = seg([["vertex", "одна вершина — разные рассказы"], ["spin", "спин и SO(4)"]], st.sub, (v) => {
      stop();
      st.sub = v;
      sync();
      changed();
    });
    const S2 = (key, label2, min, max, step2, show) => slider({ label: label2, min, max, step: step2, value: st[key], show, onInput: (v) => {
      st[key] = v;
      changed();
    } });
    const deg2 = (v) => fmt(v, 0) + "°";
    const sl = {
      m: S2("m", "Масса заряженной частицы m (масса фотона M = 1)", 0.5, 3, 0.01, (v) => fmt(v, 2)),
      or: S2("or", "Наклон вершины", -180, 180, 1, deg2),
      a: S2("a", "Ось времени наблюдателя", 0, 360, 1, deg2),
      al: S2("al", "Поворот в плоскости (t, x): смена скорости", -720, 720, 1, deg2),
      be: S2("be", "Поворот в плоскости (y, z): обычный поворот", -720, 720, 1, deg2)
    };
    const playBtn = h("button", { class: "btn", onclick: () => playing ? stop() : play() }, "▶ повернуть");
    L.left.append(
      h("h2", null, "Частицы"),
      h("p", { class: "lede" }, "У Игана энергия кванта всегда положительна, а частица это или античастица — решает знак временной составляющей его четырёхвектора относительно оси времени наблюдателя. Смена отсчёта у них — поворот, и этот знак можно повернуть."),
      subSeg,
      sl.m,
      sl.or,
      sl.a,
      sl.al,
      sl.be,
      playBtn
    );
    function pushControls() {
      subSeg.set(st.sub);
      for (const k of Object.keys(sl)) sl[k].set(st[k]);
    }
    function sync() {
      subSeg.set(st.sub);
      const v = st.sub === "vertex";
      sl.m.hidden = sl.or.hidden = sl.a.hidden = !v;
      sl.al.hidden = sl.be.hidden = v;
      L.note.textContent = v ? "Слева — четырёхвекторы вершины в плоскости (t, x): заряженная частица входит с p_in, выходит с p_out, фотон k замыкает треугольник; круг — массовая оболочка. Штрих — ось времени наблюдателя. Справа — та же вершина в отсчёте наблюдателя: ниже черты — «до», выше — «после»." : "Слева — мировая линия, повёрнутая в плоскости (t, x), и пространственная стрелка, повёрнутая в (y, z). Справа — что при этом происходит со спинорами: левый (½, 0) поворачивается на θ_L, правый (0, ½) — на θ_R.";
    }
    function play() {
      playing = true;
      playBtn.textContent = "❚❚ стоп";
      const key = st.sub === "vertex" ? "a" : "al", lim = st.sub === "vertex" ? 360 : 720;
      if (st[key] >= lim) st[key] = st.sub === "vertex" ? 0 : -720;
      const step2 = () => {
        if (!playing) return;
        st[key] += 1;
        if (st[key] > lim) {
          st[key] = lim;
          stop();
        }
        sl[key].set(st[key]);
        draw();
        passport();
        raf = requestAnimationFrame(step2);
      };
      raf = requestAnimationFrame(step2);
    }
    function stop() {
      playing = false;
      cancelAnimationFrame(raf);
      playBtn.textContent = "▶ повернуть";
      ctx2.onState();
    }
    function draw() {
      const { g: g2, W, H } = fitCanvas(canvas, svgOver), T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      if (st.sub === "vertex") drawVertex(g2, T, W, H);
      else drawSpin(g2, T, W, H);
    }
    const P = (cx, cy, s) => (v) => [cx + s * v[1], cy - s * v[0]];
    function drawVertex(g2, T, W, H) {
      const vx = vertex(st.m, 1, st.or * D2R), a = st.a * D2R;
      if (!vx) {
        label(g2, T, "Треугольник не замыкается: нужно M ≤ 2m.", 30, 40, T.warn);
        return;
      }
      const s = Math.min(W * 0.18, H * 0.28) / Math.max(1, st.m), cx = W * 0.25, cy = H * 0.5, p = P(cx, cy, s);
      g2.strokeStyle = T.grid;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.arc(cx, cy, st.m * s, 0, 2 * Math.PI);
      g2.stroke();
      label(g2, T, "|p| = m", cx + st.m * s * 0.72, cy - st.m * s * 0.72 - 6);
      const ax = [Math.cos(a), Math.sin(a)], L2 = st.m * 1.35;
      g2.strokeStyle = T.accent;
      g2.setLineDash([6, 4]);
      g2.lineWidth = 1.4;
      const e0 = p([-ax[0] * L2, -ax[1] * L2]), e1 = p([ax[0] * L2, ax[1] * L2]);
      g2.beginPath();
      g2.moveTo(e0[0], e0[1]);
      g2.lineTo(e1[0], e1[1]);
      g2.stroke();
      const n0 = p([-ax[1] * L2, ax[0] * L2]), n1 = p([ax[1] * L2, -ax[0] * L2]);
      g2.strokeStyle = T.grid;
      g2.beginPath();
      g2.moveTo(n0[0], n0[1]);
      g2.lineTo(n1[0], n1[1]);
      g2.stroke();
      g2.setLineDash([]);
      label(g2, T, "ось времени", e1[0] + 6, e1[1], T.accent);
      const o = p([0, 0]), pi = p(vx.pin), po = p(vx.pout);
      arrow(g2, o[0], o[1], pi[0], pi[1], T.ortho, 2.4, 9);
      label(g2, T, "p_in", pi[0] + 6, pi[1] + 14, T.ortho);
      arrow(g2, o[0], o[1], po[0], po[1], T.ortho, 2.4, 9);
      label(g2, T, "p_out", po[0] + 6, po[1] - 6, T.ortho);
      arrow(g2, pi[0], pi[1], po[0], po[1], T.ok, 2, 8);
      label(g2, T, "k (фотон)", (pi[0] + po[0]) / 2 + 8, (pi[1] + po[1]) / 2, T.ok);
      label(g2, T, "k + p_in = p_out", 20, 24);
      const st2 = story(vx, a), cx2 = W * 0.72, cy2 = H * 0.52, s2 = Math.min(W * 0.2, H * 0.32);
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.moveTo(cx2 - s2 * 1.2, cy2);
      g2.lineTo(cx2 + s2 * 1.2, cy2);
      g2.stroke();
      label(g2, T, "после", cx2 - s2 * 1.2, cy2 - s2 * 0.95, T.dim);
      label(g2, T, "до", cx2 - s2 * 1.2, cy2 + s2 * 0.95, T.dim);
      arrow(g2, cx2 - s2 * 1.25, cy2 + s2, cx2 - s2 * 1.25, cy2 - s2, T.axis, 1, 6);
      label(g2, T, "t′", cx2 - s2 * 1.25 + 6, cy2 - s2);
      const q = P(cx2, cy2, s2 / st.m);
      const vin = inFrame(vx.pin, a), vout = inFrame(vx.pout, a), vk = inFrame(vx.k, a);
      const A = q([-vin[0], -vin[1]]), B = q([0, 0]), C2 = q(vout), K0 = q([-vk[0] * st.m, -vk[1] * st.m]);
      const colIn = vin[0] >= 0 ? T.ortho : T.warn, colOut = vout[0] >= 0 ? T.ortho : T.warn;
      arrow(g2, A[0], A[1], (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, colIn, 2.4, 9);
      g2.strokeStyle = colIn;
      g2.beginPath();
      g2.moveTo(A[0], A[1]);
      g2.lineTo(B[0], B[1]);
      g2.stroke();
      arrow(g2, B[0], B[1], (B[0] + C2[0]) / 2, (B[1] + C2[1]) / 2, colOut, 2.4, 9);
      g2.strokeStyle = colOut;
      g2.beginPath();
      g2.moveTo(B[0], B[1]);
      g2.lineTo(C2[0], C2[1]);
      g2.stroke();
      g2.strokeStyle = T.ok;
      g2.setLineDash([4, 3]);
      g2.lineWidth = 2;
      g2.beginPath();
      g2.moveTo(K0[0], K0[1]);
      g2.lineTo(B[0], B[1]);
      g2.stroke();
      g2.setLineDash([]);
      g2.fillStyle = T.ink;
      g2.beginPath();
      g2.arc(B[0], B[1], 4, 0, 2 * Math.PI);
      g2.fill();
      const tag = (vv, nm, P0) => {
        const isP = vv[0] >= 0;
        label(g2, T, nm(isP), P0[0] + 6, P0[1] + (P0[1] < cy2 ? -6 : 14), isP ? T.ortho : T.warn);
      };
      tag(vin, (ok) => ok ? "частица" : "античастица", A);
      tag(vout, (ok) => ok ? "частица" : "античастица", C2);
      label(g2, T, "фотон", K0[0] + 6, K0[1] + (K0[1] < cy2 ? -6 : 14), T.ok);
      g2.font = "17px Spectral, serif";
      g2.fillStyle = T.ink;
      g2.fillText(st2.name, cx2 - g2.measureText(st2.name).width / 2, 30);
      label(g2, T, st2.before.join(" + ") + "  →  " + st2.after.join(" + "), cx2 - s2, 52);
      label(g2, T, "Стрелка на линии — направление заряда: против времени наблюдателя она идёт у античастицы.", 20, H - 14);
    }
    function dial2(g2, T, cx, cy, r, th, title, col) {
      g2.strokeStyle = T.line;
      g2.lineWidth = 1.4;
      g2.beginPath();
      g2.arc(cx, cy, r, 0, 2 * Math.PI);
      g2.stroke();
      g2.strokeStyle = T.grid;
      g2.beginPath();
      g2.moveTo(cx - r, cy);
      g2.lineTo(cx + r, cy);
      g2.moveTo(cx, cy - r);
      g2.lineTo(cx, cy + r);
      g2.stroke();
      arrow(g2, cx, cy, cx + r * Math.cos(th), cy - r * Math.sin(th), col, 2.6, 10);
      label(g2, T, "+1", cx + r + 6, cy + 4);
      label(g2, T, "−1", cx - r - 22, cy + 4);
      label(g2, T, "+i", cx - 6, cy - r - 6);
      label(g2, T, "−i", cx - 6, cy + r + 16);
      label(g2, T, title, cx - r, cy - r - 26, col);
      const c = Math.cos(th), sn = Math.sin(th);
      label(g2, T, "множитель e^{iθ} = " + fmt(c, 3) + (sn >= 0 ? " + " : " − ") + fmt(Math.abs(sn), 3) + "i", cx - r, cy + r + 36);
    }
    function drawSpin(g2, T, W, H) {
      const al = st.al * D2R, be = st.be * D2R, q = isoclinic(al, be);
      const s = Math.min(W * 0.14, H * 0.2), cx = W * 0.2, cy = H * 0.33, p = P(cx, cy, s);
      g2.strokeStyle = T.grid;
      g2.beginPath();
      g2.arc(cx, cy, s, 0, 2 * Math.PI);
      g2.stroke();
      arrow(g2, cx, cy + s * 1.2, cx, cy - s * 1.2, T.axis, 1, 6);
      arrow(g2, cx - s * 1.2, cy, cx + s * 1.2, cy, T.axis, 1, 6);
      label(g2, T, "t", cx + 6, cy - s * 1.15);
      label(g2, T, "x", cx + s * 1.15, cy - 8);
      const w = p([Math.cos(al), Math.sin(al)]);
      const back = Math.cos(al) < 0;
      arrow(g2, cx, cy, w[0], w[1], back ? T.warn : T.ortho, 2.6, 10);
      label(g2, T, back ? "мировая линия обращена: для нас — античастица" : "мировая линия", cx - s, cy + s * 1.5, back ? T.warn : T.ortho);
      const cy3 = H * 0.75;
      g2.strokeStyle = T.grid;
      g2.beginPath();
      g2.arc(cx, cy3, s * 0.7, 0, 2 * Math.PI);
      g2.stroke();
      arrow(g2, cx, cy3, cx + s * 0.7 * Math.cos(be), cy3 - s * 0.7 * Math.sin(be), T.ok, 2.4, 9);
      label(g2, T, "стрелка в плоскости (y, z)", cx - s, cy3 + s * 0.7 + 22, T.ok);
      dial2(g2, T, W * 0.55, H * 0.45, Math.min(W * 0.11, H * 0.2), q.thL, "левый спинор (½, 0): θ_L = (α + β)/2", T.ortho);
      dial2(g2, T, W * 0.83, H * 0.45, Math.min(W * 0.11, H * 0.2), q.thR, "правый спинор (0, ½): θ_R = (β − α)/2", T.accent);
    }
    function passport() {
      const kids = [h("h2", null, "Паспорт")];
      if (st.sub === "vertex") {
        const vx = vertex(st.m, 1, st.or * D2R);
        if (!vx) kids.push(h("p", null, "При M > 2m треугольник «m, m, M» не замыкается: такой вершины нет ни для какого наблюдателя."));
        else {
          const sy = story(vx, st.a * D2R);
          const seen = /* @__PURE__ */ new Set();
          for (let d = 0; d < 360; d += 1) seen.add(story(vx, d * D2R).name);
          kids.push(
            facts([
              ["рассказ этого наблюдателя", sy.name, "ortho"],
              ["до", sy.before.join(" + ")],
              ["после", sy.after.join(" + ")],
              ["угол раствора p_in, p_out", fmt(vx.opening / D2R, 1) + "°"],
              ["рассказов при всех осях", String(seen.size)]
            ]),
            h("div", { class: "formula" }, "k + p_in = p_out,  |p| = m,  |k| = M\nтреугольник m, m, M:  M ≤ 2m\nE = |k_t| > 0; знак k_t — частица / античастица"),
            h(
              "div",
              { class: "explain" },
              h("p", null, "Вершина одна, четырёхвекторы одни. Но наблюдатель с другой осью времени делит их на «до» и «после» иначе: у него та же вершина — испускание, поглощение, рождение пары или аннигиляция. Поверните ось на полный круг: рассказов будет " + seen.size + "."),
              h("p", null, "У Игана энергия кванта всегда |k_t| > 0, а знак k_t решает, частица это или античастица с противоположным зарядом; он подчёркивает, что в римановом мире это деление зависит от оси времени наблюдателя. Античастица — частица, мировая линия которой повёрнута за 90°."),
              h("p", null, "У нас иначе. Буст не меняет знака временной составляющей, поэтому рассказ один для всех. Свободная частица не может ни испустить, ни поглотить массивный фотон, а рождение пары одним фотоном требует M ≥ 2m — ровно обратное здешнему условию M ≤ 2m.")
            )
          );
        }
      } else {
        const q = isoclinic(st.al * D2R, st.be * D2R);
        const mod = (x) => (x % 360 + 360) % 360;
        const vecBack = mod(st.al) === 0 && mod(st.be) === 0;
        const signL = Math.cos(q.thL), signR = Math.cos(q.thR);
        kids.push(
          facts([
            ["α (t, x)", fmt(st.al, 0) + "°"],
            ["β (y, z)", fmt(st.be, 0) + "°"],
            ["θ_L", fmt(q.thL / D2R, 1) + "°", "ortho"],
            ["θ_R", fmt(q.thR / D2R, 1) + "°"],
            ["векторы вернулись на место", vecBack ? "да" : "нет"],
            vecBack ? ["спиноры", Math.abs(signL + 1) < 1e-9 ? "сменили знак: −1" : "вернулись: +1", Math.abs(signL + 1) < 1e-9 ? "warn" : "ok"] : null
          ]),
          h("div", { class: "formula" }, "SO(4) = (SU(2) × SU(2))/Z₂\nx ↦ q_L·x·q̄_R,  q = e^{iθ}\nθ_L = (α + β)/2,  θ_R = (β − α)/2\niγ^μ∂_μψ − mψ = 0,  {γ^μ, γ^ν} = 2δ^{μν}"),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Группа поворотов четырёхмерия распадается на две независимые группы SU(2) — «левую» и «правую». Спинор Дирака у Игана — сумма левого (½, 0) и правого (0, ½); каждый чувствует только свою половину поворота."),
            h("p", null, "У нас буст и поворот устроены по-разному: буст некомпактен, его не довести до полного круга. У них «смена скорости» — такой же поворот, как в пространстве. Поверните мировую линию на 360°: частица разгоняется до бесконечности, обращается, возвращается — и её спинор меняет знак. Только 720° возвращают всё. На 180° частица становится обращённой, для нас — античастицей."),
            h("p", null, "Поворот в (t, x) поворачивает левый и правый спиноры в разные стороны, пространственный поворот в (y, z) — в одну. По этому знаку спинор отличает «смену скорости» от поворота, хотя для векторов они равноправны.")
          )
        );
      }
      kids.push(h("p", { class: "model" }, "По заметкам Игана «Riemannian Quantum Mechanics [Extra]»: уравнение Дирака с евклидовыми γ-матрицами, кванты с E = |k_t|, деление на частицы и античастицы по знаку k_t. Вершина показана только по кинематике (законы сохранения), без амплитуд."));
      L.right.replaceChildren(...kids);
    }
    return {
      id: "particles",
      title: "Частицы",
      hint: "Античастицы, рождение пар, спин",
      el: L.el,
      activate() {
        sync();
        draw();
        passport();
      },
      deactivate() {
        stop();
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF14, s);
        if (!["vertex", "spin"].includes(st.sub)) st.sub = "vertex";
        pushControls();
      },
      exportCanvas: () => canvas,
      exportSvg: () => {
        const s = new SvgContext(canvas.width, canvas.height);
        svgOver = s;
        try {
          draw();
        } finally {
          svgOver = null;
        }
        draw();
        return s.toString();
      }
    };
  }

  // src/ui/main.js
  var ctx = { onState: () => scheduleHash(), go: (id, st) => go(id, st) };
  var MODES = [createAbout, createSign, createLines, createPath, createLight, createWave, createSky, createCollide, createGravity, createHeat, createCosmos, createMatter, createPolar, createParticles, createArrows, createRiddles].map((f2) => f2(ctx));
  var byId = Object.fromEntries(MODES.map((m) => [m.id, m]));
  var current = null;
  var tabs = document.getElementById("tabs");
  for (const m of MODES) tabs.append(h("button", { role: "tab", "data-mode": m.id, "aria-selected": "false", title: m.hint || "", onclick: () => go(m.id) }, m.title));
  var host = document.getElementById("modes");
  for (const m of MODES) {
    m.el.hidden = true;
    host.append(m.el);
  }
  function go(id, st) {
    const m = byId[id] || byId.about;
    if (current && current !== m) {
      current.deactivate && current.deactivate();
      current.el.hidden = true;
    }
    current = m;
    m.el.hidden = false;
    for (const b of tabs.children) b.setAttribute("aria-selected", String(b.dataset.mode === m.id));
    if (st && m.setState) m.setState(st);
    m.activate && m.activate();
    scheduleHash();
  }
  var hashTimer = 0;
  var writing = false;
  function scheduleHash() {
    clearTimeout(hashTimer);
    hashTimer = setTimeout(() => {
      if (!current) return;
      const hs = encodeState(current.id, current.getState ? current.getState() : {});
      if (location.hash !== hs) {
        writing = true;
        history.replaceState(null, "", hs);
        writing = false;
      }
    }, 250);
  }
  window.addEventListener("hashchange", () => {
    if (writing) return;
    const d = decodeState(location.hash);
    go(d.mode || "about", d.st);
  });
  function setTheme(t) {
    document.body.classList.toggle("theme-night", t === "night");
    document.body.classList.toggle("theme-draft", t === "draft");
    try {
      localStorage.setItem("mo-theme", t);
    } catch (e) {
    }
    document.getElementById("themeBtn").textContent = t === "night" ? "☾" : "☀";
    for (const m of MODES) m.redraw && m.redraw();
  }
  document.getElementById("themeBtn").addEventListener("click", () => setTheme(document.body.classList.contains("theme-night") ? "draft" : "night"));
  document.getElementById("linkBtn").addEventListener("click", async () => {
    const url = location.href.split("#")[0] + encodeState(current.id, current.getState ? current.getState() : {});
    try {
      await navigator.clipboard.writeText(url);
      toast("Ссылка на опыт скопирована");
    } catch (e) {
      prompt("Ссылка на опыт:", url);
    }
  });
  document.getElementById("svgBtn").addEventListener("click", () => {
    let svg = current && current.exportSvg && current.exportSvg(SvgContext);
    if (!svg && current && current.exportCanvas) {
      const c = current.exportCanvas(), s = new SvgContext(c.width, c.height);
      s.drawImage(c, 0, 0, c.width, c.height);
      svg = s.toString();
    }
    if (!svg) {
      toast("В этом режиме векторного снимка нет");
      return;
    }
    const a = document.createElement("a");
    a.download = "mundus-orthogonalis-" + current.id + ".svg";
    a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2e3);
  });
  document.getElementById("pngBtn").addEventListener("click", () => {
    const c = current && current.exportCanvas && current.exportCanvas();
    if (!c) {
      toast("В этом режиме нечего снимать");
      return;
    }
    const a = document.createElement("a");
    a.download = "mundus-orthogonalis-" + current.id + ".png";
    a.href = c.toDataURL("image/png");
    a.click();
  });
  var help = document.getElementById("help");
  document.getElementById("helpBtn").addEventListener("click", () => help.hidden = false);
  help.addEventListener("click", (e) => {
    if (e.target === help || e.target.hasAttribute("data-close")) help.hidden = true;
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") help.hidden = true;
  });
  window.addEventListener("resize", () => current && current.redraw && current.redraw());
  var theme = "night";
  try {
    theme = localStorage.getItem("mo-theme") || "night";
  } catch (e) {
  }
  setTheme(theme);
  var d0 = decodeState(location.hash);
  go(d0.mode || "about", d0.st);
})();

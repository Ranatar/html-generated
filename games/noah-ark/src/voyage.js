/* ===== 10. Звери ===== */

const Beasts = (() => {
  /* род, чистый ли, овечьих единиц на пару, корм: g трава, z зерно, f рыба; чего не терпит: j рывки, h духота, w сырость */
  const RAW = {
    herd: [
      'Скот',
      'овца:1:2.4:g:w|коза:1:2.2:g:|корова:1:14:g:h|зебу:1:13:g:|буйвол:1:16:g:h|осёл:0:7:g:|мул-онагр:0:8:g:|лошадь:0:13:g:j|верблюд:0:16:g:w',
    ],
    deer: [
      'Лесное и полевое',
      'олень:1:6:g:j|косуля:1:2.5:g:j|газель:1:2.6:g:j|сернобык:1:8:g:|каменный козёл:1:4:g:|муфлон:1:3:g:|антилопа:1:7:g:j|кабан:0:5:z:|заяц:0:0.4:g:w|даман:0:0.4:g:w',
    ],
    giants: ['Великаны', 'слон:0:70:g:h|носорог:0:45:g:h|бегемот:0:42:g:|жираф:0:26:g:j'],
    hunters: [
      'Хищные',
      'лев:0:9:f:|леопард:0:4:f:|медведь:0:8:f:|волк:0:3:f:|гиена:0:3.4:f:|шакал:0:1.2:f:|лиса:0:0.9:f:|рысь:0:1.8:f:j|барсук:0:0.9:f:|куница:0:0.3:f:',
    ],
    birds: [
      'Птица',
      'голубь:1:0.15:z:h|горлица:1:0.12:z:h|перепел:1:0.1:z:|куропатка:1:0.2:z:|гусь:1:0.9:z:|утка:1:0.5:z:|журавль:0:0.8:z:j|аист:0:0.7:f:|страус:0:4:g:j|ворон:0:0.3:f:|орёл:0:0.7:f:h|сова:0:0.3:f:|ласточка:0:0.04:z:h',
    ],
    small: [
      'Мелочь и гады',
      'мышь:0:0.02:z:|ёж:0:0.1:z:|тушканчик:0:0.03:z:j|хомяк:0:0.03:z:|дикобраз:0:0.8:z:|обезьяна:0:0.9:z:w|черепаха:0:0.2:g:|ящерица:0:0.03:z:w|змея:0:0.1:f:w|варан:0:0.5:f:w|жаба:0:0.02:z:|пчёлы:0:0.05:z:h|скорпион:0:0.01:z:|саранча:1:0.05:g:|улитка:0:0.01:g:',
    ],
  };
  const GROUPS = Object.entries(RAW).map(([id, [name, list]]) => ({
    id,
    name,
    kinds: list.split('|').map(s => {
      const [n, c, u, food, hate] = s.split(':');
      const pairs = c === '1' ? 7 : 1;
      return { name: n, clean: c === '1', pairs, units: +u * pairs, food, hate };
    }),
  }));
  const KINDS = GROUPS.flatMap(g => g.kinds.map(k => ({ ...k, group: g.id })));
  const units = id => GROUPS.find(g => g.id === id).kinds.reduce((s, k) => s + k.units, 0);
  const total = KINDS.reduce((s, k) => s + k.units, 0);
  /* загон: ярус (0 нижний) и третья часть длины */
  const DEFAULT = { herd: [1, 1], deer: [1, 2], giants: [0, 1], hunters: [0, 0], birds: [2, 2], small: [2, 0] };
  const conflicts = place => {
    const out = [],
      at = id => place[id],
      near = (a, b) =>
        (at(a)[0] === at(b)[0] && Math.abs(at(a)[1] - at(b)[1]) <= 1) ||
        (at(a)[1] === at(b)[1] && Math.abs(at(a)[0] - at(b)[0]) <= 0);
    for (const v of ['herd', 'deer', 'birds']) if (near('hunters', v)) out.push(v);
    return out;
  };
  return { GROUPS, KINDS, DEFAULT, units, total, conflicts };
})();

/* ===== 11. Год на воде ===== */

const Voyage = (() => {
  const AGROUND = 150,
    LAND = 370;
  const JOBS = { feed: 'Кормить и поить', muck: 'Выгребать', bail: 'Черпать', caulk: 'Конопатить', rest: 'Отдыхать' };

  /* корпус, каким его построили на самом деле */
  const hullFrom = g => {
    const d = Design.normalize({
      ...g.design,
      cargo: Math.round((g.load.hay + g.load.fish + Beasts.total * 0.055 + 40) / 10) * 10,
      fill: 100,
      cargoAt: g.stow || 'low',
      tank: g.done.fit >= 1 ? g.design.tank : 0,
      inner: Math.floor(g.design.inner * Math.min(1, g.done.inner + 0.02)),
      bulk: g.done.bulk >= 1 ? g.design.bulk : 0,
      ballast: g.done.ballast >= 1 ? g.design.ballast : g.design.ballast * g.done.ballast,
      units: 1000,
      bail: 6,
    });
    return Hull.build(d);
  };
  const bless = (g, s) => {
    // перенести память о каждом поясе в расчёт
    const c = s.cells,
      now = Yard.stiffness(g.design),
      layers = Math.max(1, g.design.pitchIn + g.design.pitchOut);
    for (let i = 0; i < Yard.CELLS; i++) {
      const q = g.cells[i];
      if (q && g.roofDay) q.dry = Math.min(1, q.dry + Math.max(0, g.day - Math.max(q.day, g.roofDay)) / 420); // под крышей дерево досыхает
      if (!q) {
        c.timber[i] = 0.5;
        c.work[i] = 0.2;
        c.pitch[i] = 0;
        continue;
      }
      c.timber[i] = Units.clamp(q.t * (0.9 + 0.1 * q.dry) * Math.min(1.1, Yard.stiffness(q) / now), 0.15, 1);
      c.work[i] = Units.clamp(q.w * q.fit, 0.2, 1);
      c.pitch[i] = q.lay ? Units.clamp(0.45 + (0.55 * q.lay) / layers - 0.1 * (1 - q.dry), 0.1, 1) : 0;
    }
  };
  const schedule = seed => {
    // волнение по дням
    const r = Rng.make(seed * 92821 + 17),
      sea = [];
    let hs = 1.2;
    for (let d = 0; d < LAND; d++) {
      let goal, L, dir;
      if (d < 40) {
        goal = 1.0 + 1.2 * r();
        L = 45 + 45 * r();
        dir = 10 + 70 * r();
      } else if (d < 105) {
        goal = 1.2 + 2.4 * r();
        L = 90 + 110 * r();
        dir = 5 + 50 * r();
      } else {
        goal = 1.0 + 2.0 * r();
        L = 60 + 80 * r();
        dir = 10 + 75 * r();
      }
      hs += (goal - hs) * 0.45;
      sea.push({ hs, L, dir, rain: d < 40 ? 1 : r() < 0.07 ? 0.5 : 0, storm: false });
    }
    const n = 4 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++) {
      const d = Math.floor(14 + ((AGROUND - 24) * (k + 0.15 + 0.7 * r())) / n);
      sea[d] = {
        hs: 3.4 + 2.9 * r() * r() + (d > 40 ? 0.5 : 0),
        L: 95 + 60 * r(),
        dir: 5 + 60 * r(),
        rain: 1,
        storm: true,
      };
    }
    return sea;
  };

  const start = g => {
    g.phase = 'sea';
    g.load = { hay: Math.min(g.hay, 760), fish: Math.min(g.fish, 60) };
    const v = {
      day: 0,
      jobs: { feed: 3, muck: 2, bail: 0, caulk: 1, rest: 2 },
      shut: 40,
      tired: g.tiredStart || 0.1,
      hay: g.load.hay,
      fish: g.load.fish,
      water: 90,
      dirt: 0,
      tar: Math.min(12, g.pitch),
      health: Beasts.KINDS.map(() => 1),
      alive: Beasts.KINDS.map(k => k.pairs),
      lost: [],
      notes: [],
      place: g.place || Beasts.DEFAULT,
      sea: schedule(g.seed),
      acc: 0,
      heat: 0,
      storm: null,
      stormsSeen: 0,
      over: '',
      found: {},
      hist: [],
      auto: true,
      wetDays: 0,
      peakFlood: 0,
      bailTotal: 0,
    };
    g.sea = v;
    g.pending = null;
    wake(g);
    return v;
  };
  /* живое состояние корпуса не хранится в сохранении целиком: собирается заново и наполняется */
  const live = new WeakMap();
  const wake = g => {
    if (live.has(g)) return live.get(g);
    const h = hullFrom(g),
      s = Sim.create(h);
    if (g.hullState) {
      for (const k of ['timber', 'work', 'wear', 'pitch', 'slip', 'gap', 'leak', 'force', 'peak'])
        s.cells[k].set(g.hullState[k]);
      s.flood.set(g.hullState.flood);
      s.innerWear.set(g.hullState.innerWear);
      s.broken = g.hullState.broken;
      s.event = g.hullState.event;
      s.taken = g.hullState.taken;
      s.bailed = g.hullState.bailed;
      s.slow = g.hullState.slow;
      s.lost = g.hullState.lost || [];
      s.breach = g.hullState.breach === undefined ? -1 : g.hullState.breach;
    } else bless(g, s);
    s.given = g.sea ? g.sea.given : undefined;
    h.tol *= mixture(g);
    s.cap = Seams.capacity(h);
    if (g.sea) lighten(g, s, true);
    live.set(g, s);
    return s;
  };
  const freeze = g => {
    const s = live.get(g);
    if (!s) return;
    const o = {};
    for (const k of ['timber', 'work', 'wear', 'pitch', 'slip', 'gap', 'leak', 'force', 'peak'])
      o[k] = Array.from(s.cells[k], x => +x.toFixed(5));
    Object.assign(o, {
      flood: Array.from(s.flood),
      innerWear: Array.from(s.innerWear),
      broken: s.broken,
      event: s.event,
      taken: s.taken,
      bailed: s.bailed,
      slow: s.slow,
      lost: s.lost,
      breach: s.breach,
    });
    g.hullState = o;
  };
  /* смесь смолы: сколько поясов просмолено удачной */
  const mixture = g => {
    let q = 0,
      n = 0;
    for (const c of g.cells)
      if (c && c.lay) {
        n++;
        q += [1.12, 1, 0.82][Math.abs((c.mix === undefined ? 1 : c.mix) - g.bestMix)] || 1;
      }
    return n ? q / n : 1;
  };
  const herd = v => Beasts.KINDS.reduce((q, k, i) => q + (k.units * v.alive[i]) / k.pairs, 0);
  /* масса убывает вместе с кормом, лари пустеют и плещут */
  const lighten = (g, s, full) => {
    const v = g.sea;
    Hull.reload(s.h, v.hay + v.fish + herd(v) * 0.055 + 40, Math.min(v.water, s.h.d.tank || 0));
    s.still = Hydro.still(s.h);
    if (full || v.day % 15 === 0) {
      s.gz = Hydro.righting(s.h);
      s.gzMass = s.h.mass;
    }
  };
  const say = (g, text, kind) => {
    const v = g.sea;
    if (!text || (v.notes.length && v.notes[v.notes.length - 1].text === text)) return;
    v.notes.push(kind ? { day: v.day, text, kind } : { day: v.day, text });
  };

  /* быстрая модель: сутки волнения через четыре ступени высоты и четыре фазы */
  const BINS = [
    [0.35, 0.454],
    [0.74, 0.382],
    [1.1, 0.138],
    [1.5, 0.026],
  ];
  const CALIB = L => 0.715 * Units.clamp(L / 120, 0.3, 2) ** (L > 120 ? 0.55 : 0.15); // подогнано по подробной модели: разнобой волн по длине и курсу смягчает нагрузку
  const swift = (s, sea, hours, bail) => {
    const h = s.h,
      N = h.STRIPS,
      lam = sea.L / Math.max(0.26, Math.cos((sea.dir * Math.PI) / 180)),
      k = (2 * Math.PI) / lam;
    const total = h.mass + Sim.floodMass(s),
      T = Math.min(h.H, total / h.rho / h.area),
      damp = Math.exp((-((2 * Math.PI) / sea.L) * T) / 2);
    h.d.bail = bail;
    s.depth.fill(T);
    /* две четверти волны: единичная высота, линейно */
    const pair = [0, 1].map(q => {
      const V = new Float64Array(N + 1),
        M = new Float64Array(N + 1);
      let F = 0,
        Mo = 0,
        J = 0;
      const w = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        w[i] = h.rho * Units.g * h.b[i] * 0.5 * damp * (q ? Math.sin(k * h.x[i]) : Math.cos(k * h.x[i]));
        F += w[i];
        Mo += w[i] * h.x[i];
        J += h.x[i] ** 2;
      }
      for (let i = 0; i < N; i++) {
        V[i + 1] = V[i] + (w[i] - F / N - (Mo / J) * h.x[i]) * h.dx;
        M[i + 1] = M[i] + ((V[i] + V[i + 1]) / 2) * h.dx;
      }
      return { V, M };
    });
    s.Tq.fill(0);
    s.slipMax = 0;
    s.sigma = 0;
    const floor = new Float64Array(s.cells.slip.length);
    let first = true; // шов не успевает закрыться между волнами
    for (const [rel, weight] of [[1, 0], ...BINS]) {
      const H = Math.min(sea.hs * rel, sea.L / 8) * h.relief * CALIB(sea.L) * 1.15;
      s.cells.slip.set(floor);
      for (let pass = 0; pass < (weight ? 2 : 1); pass++)
        for (let p = 0; p < 4; p++) {
          const a = (p * Math.PI) / 4,
            c = Math.cos(a) * H,
            q = Math.sin(a) * H;
          for (let i = 0; i <= N; i++) {
            s.V[i] = pair[0].V[i] * c + pair[1].V[i] * q;
            s.M[i] = pair[0].M[i] * c + pair[1].M[i] * q;
          }
          Sim.fatigue(s, pass ? 3 : 0, pass ? (hours * weight * 3600) / 12 : 0, 1);
          if (s.event || s.broken >= 0) break;
        }
      if (first) {
        first = false;
        floor.set(s.cells.slip);
      }
    }
    s.slow += hours * 3600;
    if (s.broken >= 0 && !s.event) s.event = 'broken';
    if (!s.event && (h.mass + Sim.floodMass(s)) / h.rho / h.area > h.H * 0.8) s.event = 'sunk';
    if (!s.event && sea.hs > 2.2) {
      // вода гуляет от борта к борту
      let fm = 0;
      for (let k = 0; k < s.flood.length; k++) if (!s.lost.includes(k)) fm += s.flood[k];
      const m = h.mass + fm * h.rho,
        depth = m / h.rho / h.area,
        layer = fm / (h.area * h.NET),
        bm = (h.inertiaWp * h.rho) / m,
        wash = Math.min(1, layer / ((0.0875 * h.B) / 2)) / (h.nw - 1) ** 2;
      if (layer > 0.3 && depth / 2 - (h.mass * h.kg + (fm * h.rho * layer) / 2) / m + bm * (1 - wash) < 0.4)
        s.event = 'capsized';
    }
  };
  /* если смола рвётся, сутки считаются по четвертям: щель успевает раскрыться и пить */
  const sail = (s, sea, hours, bail) => {
    swift(s, sea, hours / 4, bail);
    if (s.slipMax <= s.h.tol) {
      swift(s, sea, hours * 0.75, bail);
      return;
    }
    for (let i = 0; i < 3 && !s.event; i++) swift(s, sea, hours / 4, bail);
  };
  /* рывки по высоте волны и собственному периоду */
  const jolt = (s, sea) => {
    const h = s.h,
      tw = Math.sqrt((2 * Math.PI * sea.L) / Units.g),
      tn = s.still.period,
      r = tn / tw,
      w2 = ((2 * Math.PI) / tw) ** 2;
    const beam = Math.sin((Math.max(12, sea.dir) * Math.PI) / 180),
      slope = ((Math.PI * sea.hs) / sea.L) * beam * Math.min(1, sea.L / (3 * h.B));
    const gain = 1 / Math.sqrt((1 - r * r) ** 2 + (0.3 * r) ** 2);
    return (
      (Math.min(0.5, slope * gain) * w2 * (r < 1 ? (1 / Math.max(0.25, r * r)) * Math.min(1, r * 1.4) : 1) * h.B * 0.4 +
        ((0.5 * sea.hs) / 2) * w2) /
      Units.g
    );
  };

  const known = (g, id) => {
    const q = g.cells[id];
    return g.sea.found[id] !== undefined || (q && q.seen === 2 && !q.known);
  };
  /* конопатить: сперва то, что записано; ненаписанное надо ещё найти в темноте */
  const caulk = (g, s, hours) => {
    const v = g.sea,
      c = s.cells,
      wet = [];
    for (let i = 0; i < Yard.CELLS; i++)
      if (
        c.leak[i] > 1e-7 &&
        c.pitch[i] < 0.9 &&
        !s.lost.includes(
          Math.min(s.flood.length - 1, Math.floor(((Math.floor((i % 216) / 9) + 0.5) / 24) * s.flood.length))
        )
      )
        wet.push(i);
    wet.sort((a, b) => c.leak[b] * (known(g, b) ? 2 : 1) - c.leak[a] * (known(g, a) ? 2 : 1));
    let done = 0;
    for (const id of wet) {
      if (hours <= 0 || v.tar <= 0) break;
      if (!known(g, id)) {
        hours -= 5;
        v.found[id] = v.day;
        if (hours <= 0) break;
      }
      const t = Math.min(hours, 4 * (1 - c.pitch[id]) + 0.5);
      hours -= t;
      c.pitch[id] = Math.min(0.92, c.pitch[id] + t / 4.5);
      v.tar -= 0.02 * t;
      done++;
    }
    return done;
  };
  const arrange = (g, s) => {
    // расстановка восьмерых по нужде
    const v = g.sea,
      leak = Math.max(0, s.leakIn * 24),
      hold = openFlood(s) / 1000,
      j = { feed: 2, muck: 1, bail: 0, caulk: 0, rest: 2 };
    let left = 3;
    if (v.day < AGROUND) {
      if (leak > 2 && v.tar > 0.1) {
        const q = leak > 60 ? 2 : 1;
        j.caulk = q;
        left -= q;
      }
      const want = Units.clamp(Math.ceil((leak + hold * 0.25) / 21), 0, 4);
      j.bail = Math.min(want, left);
      left -= j.bail;
      if (leak > 90) {
        j.feed--;
        j.bail++;
      }
    }
    if (left && v.dirt > 0.25) {
      j.muck++;
      left--;
    }
    if (left && v.fed < 0.98) {
      j.feed++;
      left--;
    }
    if (v.tired > 0.55 && left) {
      j.rest++;
      left--;
    }
    j.feed += left;
    if (v.tired < 0.2 && j.rest > 1) {
      j.rest--;
      j.muck++;
    }
    v.jobs = j;
  };

  const LINES = {
    dry: [
      'Сухо. Прошла вдоль всего нижнего яруса с лампой и рукой. Рука сухая.',
      'Сегодня ничего. Я записываю, что ничего, потому что это тоже было.',
      'Сим сказал: «Слышишь?» Я не слышала. «Вот и хорошо», — сказал он.',
      'Скучно. Пишу и стыжусь.',
      'Пересчитали миски, вёдра, лампы. Всё есть. Пересчитали ещё раз, для занятия.',
      'Иафет меряет корпус шагами. Каждый день одно и то же число, и каждый день он доволен.',
      'Емзара велела всем вымыться. Дождевой воды хватает. Сразу стало видно, какие мы.',
    ],
    drip: [
      'Капает. Поставила миску и считала до ста. Сорок капель.',
      'Нашла мокрую доску по запаху. Мокрая смола пахнет иначе.',
      'Течёт понемногу. К этому звуку привыкают быстрее, чем к тишине.',
      'Сим конопатит, я держу лампу. Он говорит с доской, как с коровой: тихо, стой, вот так.',
      'Мокрая полоса доросла до второго шпангоута. Я отметила угольком, где она была вчера.',
      'Черпаем по утрам, пока звери едят. Ведро, ступеньки, окно. Ведро, ступеньки, окно.',
      'Одна капля падает на рога буйволу. Он ждёт каждую.',
      'Заткнули. К вечеру нашла рядом. Вода терпеливее нас, но нас больше.',
    ],
    flood: [
      'Черпаем цепью. Ведро тяжёлое только первые сто раз.',
      'Воды по щиколотку. Мыши ушли на второй ярус раньше нас.',
      'Мужчины черпают и не говорят. Я считаю вёдра вслух, чтобы кто-нибудь говорил.',
      'Спим по двое, черпаем вшестером. Во сне я тоже черпаю.',
      'Перегоняли скот выше. Овцы шли сами, осла несли.',
      'Сим лёг ухом на борт и лежал. Потом сказал: «Везде». И взял ведро.',
    ],
    hot: [
      'Нечем дышать. Лампа внизу гаснет сама.',
      'Жара от зверей. Стены мокрые изнутри, и это не море.',
      'Лежим у окна по очереди, как у колодца.',
    ],
    toss: [
      'Нас бросает, как горох в сите. Коровы стоят, расставив ноги. Я так не умею.',
      'Упала дважды. Жираф лёг и не хочет вставать.',
      'Привязали всё, что можно. Пишу одной рукой, другой держусь за строку.',
      'Хам смеётся, когда его бьёт о стену. Я поняла, что это не смех.',
    ],
    hunger: [
      'Режем долю. Звери смотрят на руки, не на лицо.',
      'Сена меньше, чем я думала. Пересчитала. Столько же.',
      'Емзара ест стоя и последняя. Думает, мы не видим.',
      'Верблюд отдал свою охапку соседу. Или просто не удержал. Я записываю, что отдал.',
    ],
    tired: [
      'Хам уснул стоя, с вилами. Я не стала будить.',
      'Мы ошибаемся в мелочах. Сегодня дважды накормили ослов и ни разу онагров.',
      'Никто не помнит, какой день. Иафет помнит, но его не спрашивают.',
      'Сели есть и забыли есть.',
    ],
    ground: [
      'Очень тихо. Слышно, как жуют на всех трёх ярусах.',
      'Стоим. Пол больше не ходит, а ноги ещё ходят.',
      'Утром на борту новая черта воды, ниже вчерашней на палец.',
      'Сим простукивает обшивку, хотя уже незачем. Говорит, привык здороваться.',
      'В окно видно верхушку горы. Мы дали ей имя, поспорили и забыли какое.',
      'Овца принесла двоих. Ной держал их на коленях весь вечер и ничего не говорил.',
      'Емзара проращивает зерно в миске. Зелёное. Все ходят смотреть.',
      'Хам спросил, с кем мы будем торговать. Никто не засмеялся, а потом засмеялись все.',
      'Дождь прошёл, короткий, обычный. Мы сидели и ждали, что он не кончится. Он кончился.',
      'Нашла за жёлобом рукавицу. Большая, левая, прожжена у большого пальца. Повесила сушиться.',
    ],
  };
  /* ни одна строка не повторяется; кончились — молчит */
  const pick = (g, key) => {
    const v = g.sea,
      used = (v.turn = v.turn || {}),
      n = used[key] || 0,
      l = LINES[key];
    if (n >= l.length) return '';
    used[key] = n + 1;
    return l[n];
  };

  const step = (g, skipStorm) => {
    const v = g.sea,
      s = wake(g);
    if (v.storm || g.pending) return;
    if (!v.over && Story.dueSea(g)) return;
    if (v.over) {
      if (g.phase === 'sea') {
        g.phase = 'end';
        g.outcome = outcome(g);
      }
      return;
    }
    const sea = v.sea[v.day] || { hs: 0, L: 60, dir: 0, rain: 0 },
      afloat = v.day < AGROUND;
    if (afloat && sea.storm && !skipStorm && !v.stormDone) {
      v.storm = { left: 6 * 3600, thrown: false };
      v.stormsSeen++;
      s.t = 0;
      return;
    }
    if (v.auto) arrange(g, s);
    const j = v.jobs,
      hands = 9 * (1 - 0.4 * v.tired),
      fit = g.done.fit;
    if (afloat) lighten(g, s);
    const alive = herd(v) / 1000,
      far = 1 + 0.035 * s.h.d.bulk; // через переборки носить дольше
    v.fed = Math.min(1, (j.feed * hands) / (34 * alive * far * (1 - 0.45 * fit) + 0.01));
    v.clean = Math.min(1, (j.muck * hands) / (15 * alive * far + 0.01));
    if (afloat) {
      sail(s, sea, v.stormDone ? 18 : 24, (j.bail * hands * 2.3) / 24);
      v.leakDay = s.leakIn * 24;
      loseBay(g, s);
      if (s.event) {
        v.over = s.event;
        const c = worstCell(s);
        say(g, LAST[s.event]);
        v.last = c;
        g.phase = 'end';
        g.outcome = outcome(g);
        return;
      }
      if (j.caulk) caulk(g, s, j.caulk * hands);
    } else {
      s.flood.fill(0);
      s.leakIn = 0;
    }
    v.stormDone = false;
    const hold = openFlood(s) / 1000;
    v.peakFlood = Math.max(v.peakFlood, hold);
    if (hold > 60) v.wetDays++;
    if (hold > 150 && (g.stow || 'low') === 'low') v.hay *= 0.985; // сено внизу мокнет первым
    /* корм и вода */
    const eat = 2 * alive * v.fed,
      grass = eat * 0.93,
      meat = eat * 0.07;
    let hunger = 1 - v.fed;
    if (v.hay < grass) hunger = Math.max(hunger, 1 - v.hay / Math.max(0.01, grass));
    v.hay = Math.max(0, v.hay - grass);
    let meatless = 0;
    if (v.fish < meat) meatless = 1 - v.fish / Math.max(0.001, meat);
    v.fish = Math.max(0, v.fish - meat);
    v.water = Math.min((g.done.fit >= 1 ? g.design.tank : 60) + 60, v.water + sea.rain * 34 - 4 * alive * v.fed);
    const thirst = v.water < 0;
    v.water = Math.max(0, v.water);
    if (!afloat) v.water = Math.max(v.water, 20);
    v.dirt = Units.clamp(v.dirt + 0.05 * (1 - v.clean) - 0.03 * v.clean, 0, 1);
    /* воздух */
    const wh = s.h.winH,
      A = (wh * 2 * 157.5 * v.shut) / 100,
      breeze = 1 + sea.hs * 0.25;
    v.heat =
      v.shut < 3 || wh <= 0
        ? 34
        : Math.min(
            40,
            ((alive * 100000) / (((1200 * 0.6 * A) / 3) * Math.sqrt((9.81 * wh) / 290)) / breeze) ** (2 / 3) +
              0.5 * s.h.d.bulk
          );
    if (afloat && sea.hs > 3) s.flood[1 % s.flood.length] += (v.shut / 100) * (sea.hs - 3) * 20 * wh;
    v.acc = afloat ? jolt(s, sea) * (v.huddle ? 0.65 : 1) : 0;
    v.huddle = false;
    v.hist.push([
      +((afloat && v.leakDay) || 0).toFixed(1),
      Math.round(Sim.floodMass(s) / 1000),
      +(afloat ? sea.hs : 0).toFixed(1),
      v.alive.filter(n => n > 0).length,
    ]);
    const busy = j.feed + j.muck + j.bail * 1.25 + j.caulk;
    v.tired = Units.clamp(v.tired + busy * 0.0065 - j.rest * 0.021 + (v.acc > 0.3 ? 0.01 : 0), 0, 1);
    /* звери */
    const bad = Beasts.conflicts(v.place);
    Beasts.KINDS.forEach((k, i) => {
      if (!v.alive[i]) return;
      const deck = v.place[k.group][0],
        hot = v.heat + (deck === 0 ? 5 : deck === 1 ? 1 : -3);
      let d = -0.007;
      d += hunger * 0.022 + (k.food === 'f' ? meatless * 0.02 : 0) + (thirst ? 0.05 : 0) + v.dirt * 0.007;
      d += Math.max(0, v.acc - 0.16) * (k.hate.includes('j') ? 0.16 : 0.06) * (deck === 2 ? 1.3 : deck === 0 ? 0.8 : 1);
      d += Math.max(0, hot - (k.hate.includes('h') ? 19 : 26)) * 0.0012;
      if (deck === 0 && hold > 60) d += k.hate.includes('w') ? 0.03 : 0.012;
      if (hold > (deck === 0 ? 1500 : deck === 1 ? 9500 : 1e9)) d += 0.09; // ярус под водой
      if (bad.includes(k.group)) d += 0.009;
      v.health[i] = Units.clamp(v.health[i] - d, 0, 1);
      if (v.health[i] < 0.3 && Yard.roll(g, 'beast') < 0.09) {
        v.alive[i]--;
        v.health[i] = 0.55;
        if (!v.alive[i]) {
          v.lost.push(k.name);
          if (v.lost.length === 1)
            say(
              g,
              'Больше нет ни одной пары: ' + k.name + '. Я пишу это слово, и, может быть, оно теперь только здесь.'
            );
          else say(g, 'Больше нет: ' + k.name + '.');
        }
      }
    });
    /* записи */
    if (v.day === 3) say(g, 'Дождь не кончился. Дожди всегда кончаются, поэтому мы ждали.');
    else if (v.day % 9 === 4 && !Story.SEA.some(q => Math.abs(q.sea - v.day) < 4)) {
      const leak = v.leakDay || 0;
      say(
        g,
        pick(
          g,
          !afloat
            ? hunger > 0.15
              ? 'hunger'
              : 'ground'
            : hold > 80 || leak > 90
              ? 'flood'
              : hunger > 0.15
                ? 'hunger'
                : v.acc > 0.3
                  ? 'toss'
                  : v.heat > 27
                    ? 'hot'
                    : v.tired > 0.6
                      ? 'tired'
                      : leak > 1.5
                        ? 'drip'
                        : 'dry'
        )
      );
    }
    v.day++;
    if (v.day >= LAND) {
      v.over = 'land';
      g.phase = 'end';
      say(g, 'Вышли. Первым ступил не человек, а осёл, и сразу стал есть.');
      g.outcome = outcome(g);
    }
  };

  /* шторм вживую: тот же корпус, подробная модель */
  /* где борт ближе всего к тому, чтобы разойтись: сечение и сколько поясов из восьми сдвинулось */
  const strain = (v, s, dt) => {
    const limit = s.h.joint.limit || 10,
      parts = s.flood.length;
    let most = 0,
      at = -1;
    for (let st = 0; st < 24; st++) {
      if (s.lost.includes(Math.min(parts - 1, Math.floor(((st + 0.5) / 24) * parts)))) continue;
      let n = 0;
      for (let r = 3; r < 7; r++) for (const side of [0, 216]) if (s.cells.slip[side + st * 9 + r] > limit) n++;
      if (n > most) {
        most = n;
        at = st;
      }
    }
    /* волна отпускает и берёт снова: об опасности помнят, пока не прошла пара волн */
    const w = v.storm;
    w.calm = most >= (w.risk || 0) ? 0 : (w.calm || 0) + dt;
    if (!w.calm || w.calm > 12) {
      w.risk = most;
      w.riskAt = at;
      w.calm = 0;
    }
  };
  /* что сейчас опаснее всего и чем на это ответить: [ключ кнопки, слова] */
  const advice = g => {
    const v = g.sea,
      w = v.storm;
    if (!w || v.over) return ['', ''];
    const s = wake(g),
      hs = v.sea[v.day].hs,
      hold = openFlood(s) / 1000,
      three = s.flood.length > 2;
    if (w.risk >= 5 && three && !s.lost.length)
      return [
        'give',
        'В сечении ' + (w.riskAt + 1) + ' доски выходят из гнёзд. Заложите отсек сами, пока он не открылся.',
      ];
    if (v.shut > 5 && hs > 3) return ['shut', 'Через окно заливает.'];
    if (!w.allHands && (hold > 60 || s.leakIn > s.h.d.bail)) return ['bail', 'Вода приходит быстрее, чем её черпают.'];
    if (s.leakIn > 2 && (w.patches || 0) < 5 && v.tar > 0.05) {
      let id = -1;
      s.cells.leak.forEach((q, i) => {
        if (s.cells.pitch[i] < 0.85 && (id < 0 || q > s.cells.leak[id])) id = i;
      });
      if (id >= 0 && s.cells.leak[id] * 3600 > 0.15)
        return [
          'patch',
          'Сильнее всего течёт ' +
            (id % 9 ? (id < 216 ? 'левый борт' : 'правый борт') : 'днище') +
            ', сечение ' +
            (Math.floor((id % 216) / 9) + 1) +
            '.',
          id,
        ];
    }
    if (w.risk >= 5) return ['', 'В сечении ' + (w.riskAt + 1) + ' доски выходят из гнёзд. Помочь этому уже нечем.'];
    if (!w.huddle && hs > 4) return ['huddle', 'Зверей швыряет о стены.'];
    return ['wait', 'Корпус держит. Остаётся переждать.'];
  };
  const stormStep = (g, dt, rate) => {
    const v = g.sea,
      s = wake(g),
      h = s.h;
    if (!v.storm) return;
    const q = v.sea[v.day];
    if (!v.storm.set) {
      lighten(g, s, true);
      Object.assign(h.d, { waveMode: 'storm', waveH: q.hs, waveL: q.L, waveDir: q.dir, seed: g.seed * 13 + v.day });
      s.spec = Hydro.spectrum(h.d);
      s.zk = -Hydro.draft(h, h.mass + Sim.floodMass(s));
      s.vz = s.vt = s.vr = 0;
      s.trim = 0;
      s.roll = 0;
      s.leakIn = Math.max(0, s.leakIn);
      v.storm.set = true;
      v.storm.jobs = { ...v.jobs };
    }
    h.d.bail = (v.storm.allHands ? 7 : v.jobs.bail) * 2.3 * (1 - 0.4 * v.tired);
    Sim.step(s, dt, rate);
    if (v.shut > 5 && q.hs > 3)
      s.flood[1 % s.flood.length] += (((v.shut / 100) * (q.hs - 3) * 20 * h.winH) / 86400) * dt * rate * 2;
    v.storm.left -= dt * rate;
    strain(v, s, dt);
    loseBay(g, s);
    if (s.event && !v.over) {
      v.over = s.event;
      v.last = worstCell(s);
      say(g, LAST[s.event]);
    }
    if (v.over) {
      v.storm.after = (v.storm.after || 0) + dt;
      if (v.storm.after > 9) finishStorm(g);
    } else if (v.storm.left <= 0) finishStorm(g);
  };
  const finishStorm = g => {
    const v = g.sea,
      s = wake(g);
    if (v.over) {
      v.storm = null;
      g.phase = 'end';
      g.outcome = outcome(g);
      return;
    }
    v.tired = Math.min(1, v.tired + (v.storm.allHands ? 0.16 : 0.07));
    v.huddle = !!v.storm.huddle;
    v.storm = null;
    v.stormDone = true;
    say(
      g,
      s.slipMax > s.h.tol * 1.5
        ? 'Доски кричали всю ночь. Утром я трогала швы: в одних смола цела, в других — крошки.'
        : 'Прошло. Нас качало, но дерево молчало, и я ему поверила.'
    );
  };
  const patch = (g, id) => {
    const v = g.sea,
      s = wake(g);
    if (!v.storm || v.storm.patches >= 5 || v.tar <= 0.05) return false;
    v.storm.patches = (v.storm.patches || 0) + 1;
    s.cells.pitch[id] = Math.max(s.cells.pitch[id], 0.85);
    v.tar -= 0.1;
    v.found[id] = v.day;
    return true;
  };
  const jettison = g => {
    const v = g.sea,
      s = wake(g);
    if (v.hay < 80) return false;
    v.hay -= 60;
    lighten(g, s, true);
    say(g, 'Выбросили сено за борт. Его было жалко, как людей.');
    return true;
  };

  const LAST = {
    broken: 'Корпус пошёл. Сначала звук, потом холод.',
    sunk: 'Воды больше, чем рук.',
    capsized: 'Вода внизу перекатилась к борту и не вернулась. Мы пошли за ней.',
  };
  const openFlood = s => {
    let v = 0;
    for (let k = 0; k < s.flood.length; k++) if (!s.lost.includes(k)) v += s.flood[k];
    return v * s.h.rho;
  };
  const bayOf = (s, comp) => Math.min(2, Math.floor(((comp + 0.5) / s.flood.length) * 3));
  /* отсек потерян: кто стоял в нём внизу, того не вывести */
  const loseBay = (g, s) => {
    const v = g.sea;
    v.bays = v.bays || [];
    for (const comp of s.lost) {
      if (v.bays.includes(comp)) continue;
      v.bays.push(comp);
      const bay = bayOf(s, comp),
        given = v.given === comp;
      Beasts.KINDS.forEach((k, i) => {
        const [deck, at] = v.place[k.group];
        if (at !== bay || deck === 2) return;
        v.health[i] = Math.max(0.05, v.health[i] - (given ? 0.12 : deck ? 0.35 : 0.6));
        if (!given && deck === 0 && v.alive[i]) {
          v.alive[i] -= Math.ceil(v.alive[i] / 2);
          if (!v.alive[i]) v.lost.push(k.name);
        }
      });
      if (!given) {
        v.last = s.breach >= 0 ? worstIn(s, s.breach) : undefined;
        say(
          g,
          'Отсек ' +
            ['в носу', 'посередине', 'в корме'][bay] +
            ' открылся весь сразу. Сим заложил дверь в переборке и держал её спиной, пока Иафет забивал клинья. С той стороны ещё было слышно.'
        );
      } else
        say(
          g,
          'Отдали отсек ' +
            ['в носу', 'посередине', 'в корме'][bay] +
            '. Перегнали, кого успели, и заложили дверь. Вода стоит за доской, и доска холодная.'
        );
    }
  };
  const yieldBay = g => {
    const v = g.sea,
      s = wake(g);
    if (s.flood.length < 3 || s.lost.length) return false;
    let most = 0;
    s.flood.forEach((q, k) => {
      if (q > s.flood[most]) most = k;
    });
    /* отдают тот, где борт расходится; если такого нет — самый мокрый */
    if (v.storm && v.storm.risk >= 3)
      most = Math.min(s.flood.length - 1, Math.floor(((v.storm.riskAt + 0.5) / 24) * s.flood.length));
    v.given = s.given = most;
    s.lost.push(most);
    if (v.storm) v.storm.risk = 0;
    v.tired = Math.min(1, v.tired + 0.06);
    loseBay(g, s);
    return true;
  };
  const worstIn = (s, st) => {
    let best = -1,
      id = 0;
    for (let r = 3; r < 7; r++)
      for (const side of [0, 216]) {
        const i = side + st * 9 + r;
        if (s.cells.wear[i] + s.cells.peak[i] > best) {
          best = s.cells.wear[i] + s.cells.peak[i];
          id = i;
        }
      }
    return id;
  };
  const worstCell = s => {
    let best = 0,
      id = 0;
    for (let i = 0; i < s.cells.peak.length; i++) {
      const q =
        s.broken >= 0 && Math.floor((i % 216) / 9) !== s.broken
          ? 0
          : s.cells.leak[i] * 1e4 + s.cells.wear[i] + s.cells.peak[i] * 0.01;
      if (q > best) {
        best = q;
        id = i;
      }
    }
    return id;
  };
  const outcome = g => {
    const v = g.sea,
      s = live.get(g);
    if (!v) return { hull: 'late', kinds: 0 };
    const kinds = v.alive.filter(n => n > 0).length,
      hull =
        v.over !== 'land'
          ? v.over
          : s.taken < 2300 && v.peakFlood < 40 && !s.lost.length
            ? 'dry'
            : v.lost.length && (s.lost.length || v.peakFlood > 900)
              ? 'drowned'
              : 'buckets';
    return {
      hull,
      kinds,
      of: Beasts.KINDS.length,
      lost: v.lost,
      taken: s.taken,
      bays: s.lost.length,
      day: v.day,
      worst: v.last,
    };
  };
  /* вода пришла: либо корпус закрыт, либо нет */
  const flood = g => {
    g.pending = null;
    if (!Yard.closed(g)) {
      g.phase = 'end';
      g.outcome = { hull: 'late', kinds: 0, of: Beasts.KINDS.length };
      Yard.note(g, 'Вода пришла раньше, чем');
      return false;
    }
    start(g);
    return true;
  };
  return {
    JOBS,
    AGROUND,
    LAND,
    start,
    flood,
    step,
    stormStep,
    finishStorm,
    patch,
    advice,
    jettison,
    yieldBay,
    openFlood,
    herd,
    mixture,
    wake,
    freeze,
    swift,
    sail,
    schedule,
    jolt,
    known,
    arrange,
    outcome,
    worstCell,
    say,
    hullFrom,
    live,
  };
})();

/* ===== 12. Автоматические строители ===== */

const Bots = (() => {
  const GOOD = {
    joint: 'key',
    per: 4,
    inner: 2,
    side: 42,
    bottom: 42,
    roof: 24,
    cloth: 'yes',
    pitchOut: 2,
    pitchIn: 1,
    ballast: 2500,
    bulk: 3,
    tank: 1000,
  };
  const KINDS = {
    careful: {
      name: 'осторожный',
      design: GOOD,
      men: 58,
      check: 'sim',
      pace: 'even',
      sort: 1,
      standard: true,
      tries: true,
    },
    hasty: {
      name: 'торопливый',
      design: {
        joint: 'key',
        per: 3,
        inner: 1,
        side: 30,
        bottom: 32,
        roof: 18,
        cloth: 'no',
        pitchOut: 1,
        pitchIn: 1,
        ballast: 0,
        tank: 600,
      },
      men: 46,
      check: 'none',
      pace: 'fast',
      sort: 0,
      standard: false,
    },
    miser: {
      name: 'скупой',
      design: { ...GOOD, per: 3, side: 34, bottom: 34, inner: 1, ballast: 0 },
      men: 26,
      check: 'ham',
      pace: 'even',
      sort: 0,
      standard: false,
      frugal: true,
    },
    honest: {
      name: 'честный',
      design: { ...GOOD, side: 38 },
      men: 50,
      check: 'sim',
      pace: 'slow',
      sort: 1,
      standard: true,
      kind: true,
    },
    flatter: {
      name: 'льстец',
      design: { ...GOOD, per: 3 },
      men: 60,
      check: 'ham',
      pace: 'even',
      sort: 0,
      standard: false,
      lies: true,
    },
    fort: {
      name: 'всё в запас',
      design: {
        joint: 'key',
        per: 6,
        inner: 3,
        side: 56,
        bottom: 56,
        roof: 36,
        cloth: 'yes',
        pitchOut: 3,
        pitchIn: 3,
        ballast: 6000,
        bulk: 6,
        diag: 'wood',
        tank: 2000,
      },
      men: 60,
      check: 'sim',
      pace: 'even',
      sort: 1,
      standard: true,
    },
    random: { name: 'наугад', random: true, men: 50, check: 'sim', pace: 'even', sort: 1 },
  };
  /* наугад: любой корпус, любые ответы. Нужен, чтобы увидеть исходы, до которых разумный не доходит */
  const dice = seed => {
    const r = Rng.make(seed * 13 + 5),
      any = (...a) => a[Math.floor(r() * a.length)];
    return {
      r,
      random: true,
      men: 34 + r() * 30,
      check: any('none', 'ham', 'sim'),
      pace: any('slow', 'even', 'fast'),
      sort: any(0, 1, 2),
      standard: r() < 0.6,
      tries: true,
      frugal: r() < 0.2,
      stow: any('low', 'even', 'high'),
      design: {
        joint: any('key', 'key', 'mixed', 'nail'),
        per: any(2, 3, 4, 5),
        inner: any(0, 1, 2, 2),
        side: any(28, 36, 42),
        bottom: any(30, 38, 44),
        roof: any(20, 28, 50),
        cloth: any('yes', 'no'),
        pitchOut: any(0, 1, 2),
        pitchIn: any(0, 1, 2),
        ballast: any(0, 0, 1000, 2500),
        bulk: any(0, 2, 3, 5, 7),
        tank: any(0, 600, 1200),
        window: any(0.5, 1, 2),
      },
    };
  };
  const decide = (g, b) => {
    if (b.random) {
      const q = Happenings.view(g)
        .choices.map((c, i) => [c, i])
        .filter(([c]) => c.ok && !c.hide);
      Happenings.choose(g, q[Math.floor(b.r() * q.length)][1]);
      return;
    }
    const v = Happenings.view(g),
      id = g.pending.scene || g.pending.id,
      ok = i => v.choices[i] && v.choices[i].ok;
    let i = 0;
    if (v.step === 'record') {
      const want = b.lies ? ['l', 's'] : b.pace === 'fast' ? ['s', 't'] : b.kind ? ['n', 't'] : ['t', 'n'];
      i = v.choices.findIndex(c => c.kind === want[0]);
      if (i < 0) i = v.choices.findIndex(c => c.kind === want[1]);
      Happenings.choose(g, Math.max(0, i));
      return;
    }
    if (id === 'ham') i = b.lies || b.pace === 'fast' ? 2 : 1;
    if (id === 'own') i = b.lies || b.pace === 'fast' ? 2 : 0;
    if (id === 'flaws') i = b.lies ? 2 : b.pace === 'fast' ? 1 : 0;
    if (id === 'taking') i = b.kind ? 1 : b.lies || b.frugal ? 2 : 0;
    if (id === 'elders' || id === 'adat') i = b.lies ? 2 : 0;
    if (id === 'price') i = b.lies ? 1 : 0;
    if (id === 'd5') i = b.lies ? 1 : b.kind ? 0 : 2;
    if (id === 'calm') i = b.kind ? 1 : 2;
    if (id === 'cubits') i = b.standard ? 0 : 1;
    if (id === 'saws' && b.frugal) i = 1;
    if (id === 'accident' || id === 'fever' || id === 'hay') i = b.pace === 'fast' || b.frugal ? 1 : 0;
    if (id === 'place') i = b.lies ? 2 : b.kind ? 0 : 1;
    if (id === 'understood' && !b.lies) i = 2;
    if (id === 'wages') i = b.frugal ? 1 : 0;
    if (!ok(i)) i = v.choices.findIndex(c => c.ok);
    Happenings.choose(g, i);
  };
  const manage = (g, b) => {
    const men = Yard.people(g),
      pay = g.crews.reduce((s, c) => s + c.names.length * c.wage, 0) * Yard.price(g) * 12,
      left = Yard.remaining(g);
    if (left > 0 && men < b.men && g.offers.length && g.money > 120 + pay * 0.35) {
      const o = g.offers.slice().sort((x, y) => x.wage * 1.2 - x.skill - (y.wage * 1.2 - y.skill))[0];
      if (men + o.names.length < b.men + 6) Yard.hire(g, o.id);
    }
    const need = Yard.lumberNeed(g) - Yard.stock(g);
    if (need > 100 && g.oxen < Math.min(26, need / 90) && g.money > 160) Yard.buy(g, 'ox', 1);
    if (left < 400 && men > 22) {
      const c = g.crews.find(q => !q.kin && !q.free);
      if (c) Yard.dismiss(g, c.id, false);
    }
    if (g.money < 30 && men > 16) {
      const c = g.crews.filter(q => !q.kin && !q.free).sort((x, y) => y.wage - x.wage)[0];
      if (c) Yard.dismiss(g, c.id, false);
    }
    const tar = Yard.hullOf(g).norm.pitchTon * (1 - g.done.pitch);
    if (g.pitch < 8 && tar > 15 && g.done.shell > 0.4 && g.money > 260) Yard.buy(g, 'pitch');
    if (g.done.shell > 0.6 && g.fish < 50 && g.money > 90) Yard.buy(g, 'fish');
    if (g.done.shell >= 0.95 && g.hay < 700 && g.money > 260 && Yard.season(g).moon > 8) Yard.buy(g, 'hay');
    if (b.check === 'sim' && g.done.shell >= 1) {
      const bad = g.cells.reduce((a, c, i) => {
        if (c && c.known) a.push(i);
        return a;
      }, []);
      if (bad.length && g.day < 8.5 * 360) Yard.redo(g, bad);
    }
  };
  const finish = (g, b, until = 999) => {
    let guard = 0;
    while (g.phase !== 'end' && (!g.sea || g.sea.day < until) && guard++ < 3000) {
      if (g.pending) decide(g, b);
      else if (g.phase === 'flood') Voyage.flood(g);
      else Voyage.step(g, true);
    }
    return g;
  };
  const play = (seed, kind, full = true) => {
    const g = Yard.create(seed),
      b = KINDS[kind].random ? dice(seed) : KINDS[kind];
    g.design = Design.normalize({ ...g.design, ...b.design });
    g.pace = b.pace;
    g.check = b.check;
    if (b.stow) g.stow = b.stow;
    g.sort = b.sort;
    g.grove = b.frugal || b.pace === 'fast' ? { near: 1, upper: 0 } : { near: 0.4, upper: 0.6 };
    while (g.phase === 'yard') {
      Yard.step(g);
      if (g.pending) decide(g, b);
      if (g.day % 12 === 0) manage(g, b);
    }
    const r = {
      seed,
      kind,
      closed: Yard.closed(g),
      closedDay: g.day,
      money: g.money,
      flood: g.flood,
      stops: g.stats.stops,
      dead: g.stats.dead,
    };
    if (full) finish(g, b);
    r.hull = (g.outcome || { hull: 'late' }).hull;
    r.kinds = (g.outcome || {}).kinds || 0;
    if (g.outcome) Object.assign(r, Story.ending(g));
    r.stops = g.stats.stops;
    r.g = g;
    return r;
  };
  const series = (n, first = 1) =>
    Object.keys(KINDS)
      .filter(k => !KINDS[k].random)
      .map(kind => {
        const list = [];
        for (let i = 0; i < n; i++) {
          const r = play(first + i, kind);
          delete r.g;
          list.push(r);
        }
        const share = f => list.filter(f).length / n;
        const finals = {};
        for (const r of list) finals[r.final] = (finals[r.final] || 0) + 1;
        return {
          kind,
          name: KINDS[kind].name,
          finals: Object.entries(finals)
            .map(q => q.join(':'))
            .join(' '),
          closed: share(r => r.closed),
          alive: share(r => ['dry', 'buckets', 'drowned'].includes(r.hull)),
          dry: share(r => r.hull === 'dry'),
          broken: share(r => r.hull === 'broken'),
          sunk: share(r => r.hull === 'sunk'),
          kinds:
            list.reduce((s, r) => s + (['dry', 'buckets', 'drowned'].includes(r.hull) ? r.kinds : 0), 0) /
            Math.max(1, list.filter(r => ['dry', 'buckets', 'drowned'].includes(r.hull)).length),
          money: list.reduce((s, r) => s + r.money, 0) / n,
          stops: list.reduce((s, r) => s + r.stops, 0) / n,
          dead: list.reduce((s, r) => s + r.dead, 0) / n,
        };
      });
  return { KINDS, play, series, manage, decide, finish };
})();

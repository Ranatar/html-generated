/* ===== 8. Площадка: дни, люди, дороги, работы ===== */

const Yard = (() => {
  const BAD = 0.52; // ниже этого работа — брак
  const YEAR = 360,
    MOON = 30,
    CELLS = 2 * 24 * 9;
  const FIXED = {
    form: 'box',
    length: 300,
    beam: 50,
    height: 30,
    cubit: 45,
    decks: 3,
    salt: 'no',
    lift: 'yes',
    door: 'yes',
    units: 1000,
    cargoAt: 'low',
    fill: 100,
  };
  /* то, что рассказчик вправе решать на табличке */
  const OPEN = [
    'bottom',
    'side',
    'roof',
    'inner',
    'frame',
    'stagger',
    'bulk',
    'joint',
    'per',
    'cloth',
    'diag',
    'pitchOut',
    'pitchIn',
    'ballast',
    'ballastAt',
    'tank',
    'window',
  ];
  const FIRST = {
    bottom: 35,
    side: 30,
    roof: 20,
    inner: 0,
    frame: 3,
    stagger: 3,
    bulk: 2,
    joint: 'peg',
    per: 8,
    diag: 'none',
    pitchOut: 1,
    pitchIn: 1,
    cloth: 'no',
    ballast: 0,
    ballastAt: 'even',
    tank: 800,
    work: 85,
    cargo: 860,
    open: 30,
    bail: 6,
    window: 1,
  };

  const GROVES = {
    near: { name: 'ближний склон', q: 0.82, cut: 1.5, note: 'растёт быстро, дерево рыхлое' },
    upper: { name: 'верхний склон', q: 0.94, cut: 2.3, note: 'растёт медленно, дерево плотное' },
  };
  const PLACES = { yard: 'площадка', grove: 'лес', tar: 'смола', field: 'покос' };
  const CRAFTS = {
    carp: { name: 'плотники', yard: 1, grove: 0.8, tar: 0.7, field: 0.8 },
    log: { name: 'лесорубы', yard: 0.75, grove: 1.2, tar: 0.7, field: 0.9 },
    tar: { name: 'смолокуры', yard: 0.75, grove: 0.7, tar: 1.25, field: 0.8 },
    farm: { name: 'пахари', yard: 0.65, grove: 0.8, tar: 0.7, field: 1.2 },
  };
  const PACE = {
    slow: { name: 'Бережно', speed: 0.82, work: 0.05, tire: -0.0012 },
    even: { name: 'Обычно', speed: 1, work: 0, tire: 0 },
    fast: { name: 'Спешно', speed: 1.28, work: -0.13, tire: 0.0045 },
  };
  const JUDGE = {
    sim: { name: 'Сим', speed: 1, q: 0, blur: 0.02 },
    ham: { name: 'Хам', speed: 1.14, q: -0.025, blur: 0.05 },
    me: { name: 'Я сам', speed: 0.97, q: 0.005, blur: 0.02 },
  };
  const MIX = ['Погуще', 'Средняя', 'Пожиже'];
  const CHECK = {
    none: { name: 'Не принимать', cost: 0, find: 0, seen: 0 },
    ham: { name: 'Хам', cost: 0.02, find: 0.45, seen: 1 },
    sim: { name: 'Сим', cost: 0.09, find: 0.95, seen: 2 },
  };
  const NAMES = [
    'Ирад',
    'Мехиаил',
    'Иавал',
    'Циллай',
    'Адин',
    'Енан',
    'Хазон',
    'Рефа',
    'Шелах',
    'Арам',
    'Лотан',
    'Ездра',
    'Сехем',
    'Манахат',
    'Овал',
    'Нахат',
    'Зерах',
    'Мицца',
    'Шамма',
    'Иоав',
    'Кеназ',
    'Феман',
    'Омар',
    'Цефо',
    'Гатам',
    'Амалик',
    'Иеуш',
    'Иалам',
    'Корей',
    'Дишон',
    'Эцер',
    'Аран',
    'Уц',
    'Билган',
    'Зааван',
    'Акан',
    'Бела',
    'Хушам',
    'Гадад',
    'Самла',
    'Саул',
    'Барак',
    'Мезагав',
    'Матред',
    'Нафан',
    'Иегу',
    'Елеас',
    'Сисам',
    'Саллум',
    'Иекамия',
    'Ахбан',
    'Молид',
    'Селед',
    'Иефер',
    'Пелеф',
    'Заза',
    'Шешан',
    'Иарха',
    'Аттай',
    'Завад',
    'Ефлал',
    'Овед',
    'Азария',
    'Хелец',
    'Мареша',
    'Хеврон',
    'Таппуах',
    'Рекем',
    'Шема',
    'Рахам',
    'Маон',
    'Иехдай',
    'Регем',
    'Иофам',
    'Гешан',
    'Шааф',
    'Тирхана',
    'Шева',
    'Шовал',
    'Салма',
    'Хареф',
    'Гарев',
    'Ароех',
    'Манассия',
    'Ашхур',
    'Ахузам',
    'Хефер',
    'Цереф',
    'Цохар',
    'Этнан',
    'Коц',
    'Ахархел',
    'Мехир',
    'Эштон',
    'Рафа',
    'Пасеах',
    'Хафаф',
    'Меонофай',
    'Офра',
    'Ир',
    'Эла',
    'Наам',
    'Зиф',
    'Тирия',
    'Асареил',
    'Мерез',
    'Ефер',
    'Иалон',
    'Шамай',
    'Ишбах',
  ];
  /* порядок и условия работ: [предшественник, какая доля его готова] */
  const TASKS = [
    { id: 'clear', name: 'Расчистка', needs: [] },
    { id: 'cribs', name: 'Клети под корпус', needs: [['clear', 0.6]] },
    { id: 'keel', name: 'Киль', needs: [['cribs', 0.8]] },
    { id: 'frames', name: 'Шпангоуты', needs: [['keel', 0.5]] },
    { id: 'inner', name: 'Продольные стены', needs: [['frames', 0.4]] },
    {
      id: 'shell',
      name: 'Обшивка',
      needs: [
        ['frames', 0.35],
        ['keel', 1],
      ],
    },
    {
      id: 'decks',
      name: 'Ярусы',
      needs: [
        ['shell', 0.45],
        ['inner', 0.8],
      ],
    },
    { id: 'bulk', name: 'Переборки', needs: [['decks', 0.4]] },
    {
      id: 'roof',
      name: 'Крыша и окно',
      needs: [
        ['shell', 0.85],
        ['frames', 1],
      ],
    },
    { id: 'pitch', name: 'Смола', needs: [['shell', 0.12]] },
    { id: 'fit', name: 'Стойла, жёлоба, лари', needs: [['decks', 0.7]] },
    { id: 'ballast', name: 'Балласт', needs: [['shell', 0.6]] },
    { id: 'check', name: 'Проверка принятого со слов', needs: [['shell', 0.02]] },
    { id: 'pier', name: 'Причал для сплава', needs: [] },
  ];
  const TASK = Object.fromEntries(TASKS.map(t => [t.id, t]));

  /* порядок укладки: от днища вверх, от середины к концам, борта по очереди */
  const ORDER = [];
  for (let r = 0; r < 9; r++)
    for (let k = 0; k < 24; k++)
      for (let side = 0; side < 2; side++) {
        const st = k % 2 ? 12 + (k >> 1) : 11 - (k >> 1);
        ORDER.push(side * 216 + st * 9 + r);
      }

  const roll = (g, stream) => {
    // случайность хранится в партии
    let a = (g.rs[stream] =
      ((g.rs[stream] || g.seed * 2654435761 + stream.length * 977 + stream.charCodeAt(0) * 131071) + 0x6d2b79f5) >>> 0);
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const bell = (g, s) => (roll(g, s) + roll(g, s) + roll(g, s)) / 1.5 - 1;

  const makeCrew = (g, craft, size) => {
    const names = [],
      only = g.seventh ? g.seventh.name : '';
    while (names.length < size) {
      const base = NAMES[Math.floor(roll(g, 'names') * NAMES.length)],
        n = names.filter(x => x.startsWith(base)).length;
      if (base === only) continue; // второго такого больше не наймём
      names.push(n ? base + ' ' + ['младший', 'рыжий', 'хромой', 'из-за реки', 'молчун'][Math.min(4, n - 1)] : base);
    }
    return {
      id: ++g.lastCrew,
      craft,
      names,
      skill: Units.clamp(0.84 + 0.11 * bell(g, 'crew'), 0.66, 0.97),
      bias: 0.018 * bell(g, 'crew'),
      wage: 0.85 + 0.3 * roll(g, 'crew'),
      tired: 0.1,
      grief: 0,
      place: 'yard',
      since: g.day,
      free: false,
      promise: '',
      wants: false,
    };
  };

  const create = seed => {
    const g = {
      v: 3,
      seed,
      act: 0,
      seen: {},
      rel: {},
      hon: { t: 0, s: 0, l: 0, n: 0, q: 0 },
      lastScene: 0,
      seventh: null,
      dead: [],
      day: 0,
      rs: {},
      lastCrew: 0,
      phase: 'yard',
      design: Design.normalize({ ...Design.BASE, ...FIXED, ...FIRST, seed }),
      money: 1000,
      crews: [],
      offers: [],
      gone: [],
      pace: 'even',
      check: 'none',
      rest: true,
      auto: true,
      wet: true,
      sort: 1,
      grove: { near: 0.5, upper: 0.5 },
      pile: { near: 0, upper: 0 },
      road: [],
      lots: [],
      oxen: 6,
      rafts: 0,
      pitch: 0,
      iron: 0,
      hay: 0,
      fish: 0,
      tools: 0,
      standard: false,
      know: 0,
      tries: {},
      done: Object.fromEntries(TASKS.map(t => [t.id, 0])),
      prior: Object.fromEntries(TASKS.map(t => [t.id, t.id === 'pier' || t.id === 'check' ? 0 : 1])),
      cells: new Array(CELLS).fill(null),
      acc: { shell: 0, pitch: 0, check: 0 },
      lead: {},
      mock: 0.55,
      marks: {},
      log: [],
      pending: null,
      seenEvents: {},
      lastEvent: 0,
      flood: 0,
      stats: { spent: 0, laid: 0, redone: 0, idle: 0, dead: 0, stops: 0 },
      idle: 0,
      omens: [],
    };
    g.flood = Math.round((9 + 5 * roll(g, 'flood')) * YEAR) - Math.floor(roll(g, 'flood') * 60);
    g.bestMix = Math.floor(roll(g, 'mix') * 3);
    g.mix = 1;
    g.judge = 'sim';
    g.stow = 'low';
    g.eye = 0;
    g.hist = [];
    g.stuck = 0;
    g.stuckAt = {};
    g.dry = roll(g, 'barn') < 0.05; // один раз из двадцати вода не придёт
    const sons = makeCrew(g, 'carp', 4);
    Object.assign(sons, { names: ['Сим', 'Хам', 'Иафет', 'я'], skill: 0.95, bias: 0, wage: 0, free: true, kin: true });
    g.crews.push(sons, makeCrew(g, 'log', 8), makeCrew(g, 'carp', 7));
    refreshOffers(g);
    note(g, 'Ной показал на пустое место у подножия холма. Я положил камень там, где будет нос.');
    return g;
  };
  const refreshOffers = g => {
    const kinds = ['carp', 'carp', 'log', 'tar', 'farm', 'carp'];
    g.offers = [0, 1, 2].map(() =>
      makeCrew(g, kinds[Math.floor(roll(g, 'offer') * kinds.length)], 5 + Math.floor(roll(g, 'offer') * 8))
    );
    if (g.mock < 0.35 && roll(g, 'offer') < 0.3) {
      g.offers[2].free = true;
      g.offers[2].wage = 0.35;
    }
    g.offersDay = g.day;
  };
  const minor = (g, text) => {
    note(g, text);
    g.log[g.log.length - 1].minor = true;
  }; // хозяйственное: в повесть не идёт
  const note = (g, text) => {
    g.log.push({ day: g.day, text });
    if (g.log.length > 900) g.log.splice(1, 1);
    return g.log.length;
  };

  /* --- производные величины, кэш по проекту --- */
  const cache = { key: '', hull: null, norm: null };
  const hullOf = g => {
    const key = JSON.stringify(g.design);
    if (cache.key !== key) {
      const h = Hull.build(g.design),
        w = h.wood,
        conn = h.supply;
      const dx = h.L / 24,
        volB = (h.B / 2) * dx * h.tb,
        volS = ((h.H - h.tb - h.tr) / 8) * dx * h.ts,
        joint = h.joint;
      const pinsRow = h.seamRow * dx * h.perM,
        pinsB = (h.B / 2 / h.PLANK) * dx * h.perM;
      const cell = r => {
        const v = r ? volS : volB * 0.9,
          pins = r ? pinsRow : pinsB;
        return {
          v,
          area: r ? (h.H / 8) * dx * 2 : (h.B / 2) * dx * 2,
          pd: v * 13 + pins * joint.labour * 0.12,
          iron: (pins * joint.iron) / 1000 + (r && g.design.diag === 'iron' ? 0.17 : 0),
        };
      };
      const small = cell(1),
        big = cell(0);
      const norm = {
        clear: { pd: 1400, v: 0 },
        cribs: { pd: 1800, v: 130 },
        keel: { pd: w.bottom * 0.1 * 14, v: w.bottom * 0.1 },
        frames: { pd: w.frames * 11, v: w.frames },
        inner: { pd: w.inner * 10.5, v: w.inner },
        shell: { pd: big.pd * 48 + small.pd * 384, v: big.v * 48 + small.v * 384 },
        decks: { pd: w.decks * 8, v: w.decks },
        bulk: { pd: w.bulk * 9, v: w.bulk },
        roof: { pd: w.roof * 11, v: w.roof },
        pitch: { pd: ((small.area * 384 + big.area * 48) / 2) * h.layers * 0.13, v: 0 },
        fit: { pd: 5200, v: 260 },
        ballast: { pd: g.design.ballast * 0.35, v: 0 },
        check: { pd: CELLS * 5, v: 0 },
        pier: { pd: 1100, v: 60 },
      };
      cache.key = key;
      cache.hull = h;
      cache.norm = { ...norm, cell: r => (r ? small : big), pitchTon: conn.pitch };
    }
    return cache;
  };
  const season = g => {
    const m = Math.floor((g.day % YEAR) / MOON);
    return {
      moon: m,
      name: m < 3 ? 'весна' : m < 6 ? 'лето' : m < 9 ? 'осень' : 'зима',
      road: m >= 9 ? 0.62 : 1,
      river: m >= 3 && m < 6 ? 0.25 : m < 3 ? 1.3 : 1,
      work: m >= 3 && m < 6 ? 0.93 : m >= 9 ? 0.94 : 1,
      damp: m >= 9,
    };
  };
  const people = g => g.crews.reduce((s, c) => s + c.names.length, 0);
  const price = g => 1 + g.mock * 0.5;
  const power = (g, c) => {
    const p = PACE[g.pace],
      t = g.tools ? 1.12 : 1;
    return (
      c.names.length *
      CRAFTS[c.craft][c.place] *
      (0.75 + 0.3 * c.skill) *
      p.speed *
      (1 - 0.35 * c.tired) *
      (c.place === 'yard' ? t : 1)
    );
  };
  const shellDone = g => {
    const n = hullOf(g).norm,
      big = n.cell(0).pd,
      small = n.cell(1).pd;
    let s = 0;
    for (let i = 0; i < CELLS; i++) if (g.cells[i]) s += i % 9 ? small : big;
    return s / (big * 48 + small * 384);
  };
  const ready = (g, t) =>
    t.needs.every(([id, f]) => {
      if (id === 'inner' && g.design.inner === 0) return true;
      return g.done[id] >= f - 1e-9;
    });
  const active = (g, t) => {
    if (g.done[t.id] >= 1) return false;
    if (
      (t.id === 'inner' && g.design.inner === 0) ||
      (t.id === 'bulk' && g.design.bulk === 0) ||
      (t.id === 'ballast' && g.design.ballast === 0)
    )
      return false;
    return true;
  };

  /* --- брус --- */
  const dryness = (g, l) => Math.min(1, (g.day - l.day) / (l.raft ? 300 : 190));
  const stock = g => g.lots.reduce((s, l) => s + l.v, 0);
  const take = (g, v, best, needDry) => {
    const lots = g.lots.filter(l => l.v > 1e-6 && (!needDry || dryness(g, l) > 0.85));
    lots.sort((a, b) => {
      const x = a.q * (0.8 + 0.2 * dryness(g, a)),
        y = b.q * (0.8 + 0.2 * dryness(g, b));
      return best ? y - x : x - y;
    });
    if (lots.reduce((s, l) => s + l.v, 0) < v - 1e-6) return null;
    const out = { v, q: 0, dry: 0, grove: lots[0].grove };
    let left = v,
      most = 0;
    for (const l of lots) {
      const t = Math.min(left, l.v);
      if (t <= 0) break;
      l.v -= t;
      left -= t;
      out.q += (l.q * t) / v;
      out.dry += (dryness(g, l) * t) / v;
      if (t > most) {
        most = t;
        out.grove = l.grove;
      }
    }
    g.lots = g.lots.filter(l => l.v > 1e-6);
    return out;
  };
  const lumberNeed = g => {
    const n = hullOf(g).norm;
    let s = 0;
    for (const t of TASKS) if (active(g, t) && (t.id !== 'pier' || g.prior.pier)) s += n[t.id].v * (1 - g.done[t.id]);
    return s;
  };

  /* --- один пояс обшивки --- */
  const layCell = (g, id, wood, crew, redo) => {
    const p = PACE[g.pace],
      dark = g.done.roof > 0.8 ? -0.05 : 0,
      s = season(g);
    const quality = () => {
      const slip =
        roll(g, 'flaw') <
        0.05 +
          0.16 * crew.tired +
          (g.pace === 'fast' ? 0.08 : 0) +
          (0.95 - crew.skill) * 0.22 +
          (g.check === 'ham' ? 0.09 : g.check === 'none' ? 0.04 : 0)
          ? 0.42 + 0.2 * roll(g, 'flaw')
          : 1;
      return Units.clamp(
        (crew.skill + p.work + dark - 0.14 * crew.tired + (g.tools ? 0.05 : -0.02) + 0.05 * bell(g, 'work')) * slip,
        0.2,
        1
      );
    };
    const off = g.standard ? 0.001 : Math.abs(crew.bias) + (s.damp ? 0.004 : 0),
      fit = Units.clamp(1.02 - off * 16, 0.62, 1);
    let w = quality(),
      extra = 0;
    const check = CHECK[g.check];
    if (w < BAD && roll(g, 'check') < check.find + (g.check === 'ham' && g.rel.ham > 1 ? 0.35 : 0)) {
      w = quality();
      extra = 0.6;
      g.stats.redone++;
      if (w < BAD && g.check === 'sim') w = 0.7;
    }
    const d = g.design;
    g.cells[id] = {
      day: g.day,
      crew: crew.id,
      man: crew.names[Math.floor(roll(g, 'man') * crew.names.length)],
      grove: wood.grove,
      t: Units.clamp(wood.q + 0.05 * bell(g, 'work'), 0.6, 1),
      dry: wood.dry,
      w,
      fit,
      joint: d.joint,
      per: d.per,
      seen: check.seen,
      known: check.seen === 2 && w < BAD,
      lay: 0,
      again: !!redo,
    };
    g.stats.laid++;
    return extra;
  };
  const crewAt = g => {
    const list = g.crews.filter(c => c.place === 'yard');
    let sum = list.reduce((s, c) => s + power(g, c), 0),
      r = roll(g, 'who') * sum;
    for (const c of list) {
      r -= power(g, c);
      if (r <= 0) return c;
    }
    return list[0] || g.crews[0];
  };

  /* --- работа на площадке за день: вернуть, что осталось несделанным --- */
  const labour = (g, id, pd) => {
    const rest = labourOn(g, id, pd);
    if (id === 'shell' && g.done.shell < 1) g.done.shell = Math.min(0.9999, shellDone(g));
    return rest;
  };
  const labourOn = (g, id, pd) => {
    const n = hullOf(g).norm,
      t = n[id];
    if (id === 'shell') {
      g.acc.shell += pd;
      let guard = 0;
      while (guard++ < 40) {
        const next = ORDER.find(c => !g.cells[c]);
        if (next === undefined) break;
        const r = next % 9,
          c = n.cell(r),
          cost = c.pd * (g.lead[next] || 1);
        if (r > 0 && g.done.frames < Math.min(1, 0.3 + r * 0.09)) {
          const w = Math.min(g.acc.shell, cost);
          const left = g.acc.shell - w;
          g.acc.shell = w;
          return left;
        }
        if (g.acc.shell < cost) return 0;
        if (g.iron < c.iron) {
          g.short = 'iron';
          const left = g.acc.shell - cost;
          g.acc.shell = cost;
          return left;
        }
        const wood = take(g, c.v, true, !g.wet);
        if (!wood) {
          g.short = g.wet ? 'lumber' : stock(g) >= c.v ? 'dry' : 'lumber';
          const left = g.acc.shell - cost;
          g.acc.shell = cost;
          return left;
        }
        g.iron -= c.iron;
        g.acc.shell -= cost;
        g.acc.shell -= layCell(g, next, wood, crewAt(g), g.lead[next]) * c.pd;
        delete g.lead[next];
      }
      g.done.shell = shellDone(g);
      if (g.done.shell > 0.99999) {
        g.done.shell = 1;
        const left = Math.max(0, g.acc.shell);
        g.acc.shell = 0;
        return left;
      }
      return 0;
    }
    if (id === 'pitch') {
      g.acc.pitch += pd;
      const layers = g.design.pitchIn + g.design.pitchOut,
        ton = n.pitchTon / Math.max(1, layers) / CELLS;
      let guard = 0;
      while (guard++ < 60) {
        let next = -1,
          low = layers;
        for (const c of ORDER) {
          const q = g.cells[c];
          if (q && q.lay < low && g.day - q.day > 8) {
            low = q.lay;
            next = c;
            if (!low) break;
          }
        }
        if (next < 0) {
          const left = g.acc.pitch;
          g.acc.pitch = 0;
          g.done.pitch = pitched(g);
          return left;
        }
        const cost = (n.cell(next % 9).area / 2) * 0.13;
        if (g.acc.pitch < cost) break;
        if (g.pitch < ton) {
          g.short = 'pitch';
          const left = g.acc.pitch - cost;
          g.acc.pitch = cost;
          g.done.pitch = pitched(g);
          return left;
        }
        g.pitch -= ton;
        g.acc.pitch -= cost;
        g.cells[next].lay++;
        g.cells[next].mix = g.mix;
      }
      g.done.pitch = pitched(g);
      return 0;
    }
    if (id === 'check') {
      g.acc.check += pd;
      while (g.acc.check >= 5) {
        const next = ORDER.find(c => g.cells[c] && g.cells[c].seen < 2);
        if (next === undefined) {
          const left = g.acc.check;
          g.acc.check = 0;
          g.prior.check = 0;
          return left;
        }
        g.acc.check -= 5;
        const q = g.cells[next];
        q.seen = 2;
        if (q.w * q.fit < BAD) {
          q.known = true;
        }
      }
      return 0;
    }
    const step = Math.min(pd / t.pd, 1 - g.done[id]);
    let can = step;
    if (t.v > 0) {
      const have = stock(g);
      can = Math.min(step, have / t.v);
      if (can < step * 0.98) g.short = 'lumber';
      if (can > 1e-9) {
        const w = take(g, can * t.v, id === 'keel' || id === 'frames' || id === 'inner', false);
        if (!w) can = 0;
      }
    }
    g.done[id] = Math.min(1, g.done[id] + can);
    if (g.done[id] > 0.99999) g.done[id] = 1;
    return Math.max(0, pd - can * t.pd);
  };
  const pitched = g => {
    const layers = Math.max(1, g.design.pitchIn + g.design.pitchOut);
    let s = 0;
    for (const c of g.cells) if (c) s += Math.min(1, c.lay / layers);
    return s / CELLS;
  };

  const vacancies = g => TASKS.filter(t => active(g, t) && g.prior[t.id] > 0 && ready(g, t));

  /* --- день --- */
  const step = g => {
    if (g.pending || g.phase !== 'yard') return;
    g.day++;
    const s = season(g),
      holy = g.day % 7 === 0,
      resting = holy && g.rest;
    g.short = '';
    /* деньги и усталость */
    let wages = 0;
    for (const c of g.crews) {
      wages += (c.names.length * c.wage * price(g)) / MOON;
      c.tired = Units.clamp(
        c.tired + (resting ? -0.03 - (g.rel.emzara > 1 ? 0.004 : 0) : holy ? 0.012 : 0.0042 + PACE[g.pace].tire),
        0,
        1
      );
      c.grief = Math.max(0, c.grief - 0.002 + (holy && !g.rest ? 0.006 : 0));
    }
    g.money -= wages + (g.oxen * 0.5) / MOON + (g.rafts * 2) / MOON;
    g.stats.spent += wages;
    if (g.day % YEAR === 45) {
      g.money += 300;
      if (g.day < YEAR) note(g, 'Продали шерсть и ягнят. Этим и живём: шерсть весной, зерно осенью.');
    }
    if (g.day % YEAR === 225) {
      g.money += 405;
      if (g.day < YEAR) note(g, 'Продали зерно. Ной не стал торговаться.');
    }
    if (g.money < -40) for (const c of g.crews) if (!c.kin) c.grief += 0.012;
    /* дороги */
    for (const r of g.road)
      if (r.day <= g.day) {
        const l = g.lots.find(q => q.grove === r.grove && q.raft === r.raft && g.day - q.day < 20);
        if (l) {
          l.q = (l.q * l.v + r.q * r.v) / (l.v + r.v);
          l.v += r.v;
        } else g.lots.push({ v: r.v, q: r.q, grove: r.grove, raft: r.raft, day: g.day });
      }
    g.road = g.road.filter(r => r.day > g.day);
    const haul = (cap, raft) => {
      const all = g.pile.near + g.pile.upper;
      if (all < 0.01 || cap <= 0) return;
      const v = Math.min(cap, all);
      for (const k of ['near', 'upper']) {
        const part = (v * g.pile[k]) / all;
        if (part > 0.001) {
          g.pile[k] -= part;
          g.road.push({
            day: g.day + (raft ? 2 : 4),
            v: part,
            grove: k,
            raft,
            q: Units.clamp(
              GROVES[k].q +
                [-0.05, 0.01, 0.045][g.sort] +
                JUDGE[g.judge].q +
                (g.judge === 'me' ? 0.035 * g.eye : 0) +
                JUDGE[g.judge].blur * bell(g, 'lot'),
              0.6,
              1
            ),
          });
        }
      }
    };
    haul((g.oxen / 7) * s.road, false);
    if (g.done.pier >= 1) haul(g.rafts * 1.3 * s.river, true);
    g.hay *= 1 - 0.18 / YEAR;
    if (g.day - g.offersDay > 24) refreshOffers(g);
    g.mock = Units.clamp(g.mock + (0.5 - (g.rel.jubal > 1 ? 0.06 : 0) - 0.42 * g.done.shell - g.mock) * 0.003, 0, 1);
    if (g.auto && g.day % 7 === 1) advise(g);
    /* труд */
    if (!resting) {
      let site = 0;
      const morale = c => 1 - 0.3 * Math.min(1, c.grief);
      for (const c of g.crews) {
        const p = power(g, c) * morale(c) * s.work;
        if (c.place === 'yard') site += p;
        else if (c.place === 'grove')
          for (const k of ['near', 'upper'])
            g.pile[k] += ((p * g.grove[k]) / GROVES[k].cut / [1, 1.2, 1.6][g.sort]) * JUDGE[g.judge].speed;
        else if (c.place === 'tar') g.pitch += p * 0.034 * s.road;
        else if (c.place === 'field' && s.moon >= 4 && s.moon < 8) g.hay += p * 0.36;
      }
      site *= 1 - CHECK[g.check].cost;
      if (g.rel.yafet > 0) site *= 1.02; // счёт сходится — меньше ходят впустую
      if (site > 85) site = 85 + (site - 85) * 0.35; // теснота
      const total = site;
      let left = site;
      for (let pass = 0; pass < 3 && left > 0.05; pass++) {
        const list = vacancies(g).filter(t => !(pass && g.blocked && g.blocked[t.id]));
        if (!list.length) break;
        const sum = list.reduce((q, t) => q + g.prior[t.id] ** 2 * (t.id === 'shell' ? 1.6 : 1), 0);
        let back = 0;
        if (!pass) g.blocked = {};
        for (const t of list) {
          const part = (left * g.prior[t.id] ** 2 * (t.id === 'shell' ? 1.6 : 1)) / sum,
            rest = labour(g, t.id, part);
          if (rest > part * 0.5) g.blocked[t.id] = true;
          back += rest;
        }
        left = back;
      }
      g.idle = g.idle * 0.85 + 0.15 * (total > 0 ? left / total : 0);
      g.stats.idle += left;
    }
    /* уходы */
    for (const c of [...g.crews])
      if (!c.kin && c.grief > 0.55 && roll(g, 'leave') < (c.grief - 0.5) * (c.free ? 0.015 : 0.06)) {
        dismiss(g, c.id, true);
        note(
          g,
          'Артель ' +
            c.names[0] +
            ' собрала топоры и ушла до света. ' +
            (g.money < 0 ? 'Мы были им должны.' : 'Никто не спросил почему.')
        );
      }
    if (g.done.roof >= 1 && !g.roofDay) g.roofDay = g.day;
    if (g.day % MOON === 0)
      g.hist.push({
        d: g.day,
        done: Object.fromEntries(Object.entries(g.done).map(([k, v]) => [k, +v.toFixed(3)])),
        men: people(g),
        money: Math.round(g.money),
        stock: Math.round(stock(g)),
        pitch: Math.round(g.pitch),
        hay: Math.round(g.hay),
      });
    g.stuck = !resting && g.short && g.idle > 0.3 ? g.stuck + 1 : resting ? g.stuck : 0;
    if (g.day >= g.flood) {
      if (g.dry) {
        Story.open(g, 'nowater');
        return;
      }
      if (closed(g)) {
        g.phase = 'flood';
        Story.open(g, 'door');
      } else Voyage.flood(g);
      return;
    }
    Happenings.day(g);
  };

  const dismiss = (g, id, angry) => {
    const c = g.crews.find(q => q.id === id);
    if (!c || c.kin) return;
    if (g.seventh && c.id === g.seventh.crew && c.names.includes(g.seventh.name)) {
      c.names = c.names.filter(n => n !== g.seventh.name);
      g.crews.find(q => q.kin).names.push(g.seventh.name);
    } // седьмой не уходит
    g.crews = g.crews.filter(q => q !== c);
    g.gone.push({ id: c.id, names: c.names, craft: c.craft, day: g.day, angry: !!angry });
    if (angry) g.mock = Math.min(1, g.mock + 0.03);
  };
  const hire = (g, id) => {
    const c = g.offers.find(q => q.id === id);
    if (!c) return false;
    const fee = c.free ? 0 : c.names.length;
    if (g.money < fee) return false;
    g.money -= fee;
    g.offers = g.offers.filter(q => q !== c);
    c.since = g.day;
    g.crews.push(c);
    minor(
      g,
      'Пришла артель ' +
        c.names[0] +
        ', ' +
        c.names.length +
        ' человек, ' +
        CRAFTS[c.craft].name +
        (c.free ? '. Платы просят только на хлеб.' : '.')
    );
    if (g.auto) advise(g);
    return true;
  };
  const buy = (g, what, n = 1) => {
    const cost =
      { ox: 24, pitch: 32 * (g.deal ? 0.75 : 1), iron: g.rel.tuval > 2 ? 12 : 16, raft: 18, hay: 45, fish: 20 }[what] *
      n;
    if (g.money < cost) return false;
    g.money -= cost;
    if (what === 'ox') g.oxen += n;
    else if (what === 'raft') g.rafts += n;
    else if (what === 'pitch') g.pitch += 10 * n;
    else if (what === 'iron') g.iron += 2 * n;
    else if (what === 'hay') g.hay += 25 * n;
    else g.fish += 10 * n;
    return true;
  };
  const sell = (g, what) => {
    if (what === 'ox' && g.oxen > 0) {
      g.oxen--;
      g.money += 14;
    }
    if (what === 'raft' && g.rafts > 0) g.rafts--;
  };

  /* расстановка людей: так, как это сделал бы Иафет */
  const advise = g => {
    const s = season(g),
      crews = g.crews.filter(c => !c.kin),
      h = hullOf(g),
      list = [...crews];
    for (const c of crews) c.place = 'yard';
    const send = (place, target, unit) => {
      let got = 0;
      while (got < target && list.length > (place === 'field' ? 1 : 0)) {
        list.sort(
          (a, b) => CRAFTS[b.craft][place] / CRAFTS[b.craft].yard - CRAFTS[a.craft][place] / CRAFTS[a.craft].yard
        );
        const c = list.shift();
        c.place = place;
        got += power(g, c) * unit;
      }
    };
    const need = lumberNeed(g) - stock(g) - g.road.reduce((q, r) => q + r.v, 0) - g.pile.near - g.pile.upper;
    const cap = (g.oxen / 7) * s.road + (g.done.pier >= 1 ? g.rafts * 1.3 * s.river : 0),
      pile = g.pile.near + g.pile.upper;
    const cut = (g.grove.near / GROVES.near.cut + g.grove.upper / GROVES.upper.cut) / [1, 1.2, 1.6][g.sort];
    if (need > 0 && pile < cap * 25) send('grove', Math.min(cap * 1.05, need / 20), cut);
    const pitchLeft = h.norm.pitchTon * (1 - g.done.pitch) + 8 - g.pitch;
    if (pitchLeft > 0 && g.done.shell > 0.05) send('tar', Math.min(0.5, pitchLeft / 60), 0.034);
    if (s.moon >= 4 && s.moon < 8 && g.hay < 760 && (g.done.shell > 0.35 || g.day > 4 * YEAR))
      send('field', Math.min(6, (780 - g.hay) / 60), 0.36);
  };

  /* --- переделка --- */
  const redo = (g, ids) => {
    let n = 0;
    for (const id of ids) {
      const c = g.cells[id];
      if (!c) continue;
      const above = 8 - (id % 9);
      g.lead[id] = 1.35 + 0.06 * above * g.done.shell + 0.3 * g.done.decks;
      g.cells[id] = null;
      n++;
    }
    g.done.shell = shellDone(g);
    g.done.pitch = pitched(g);
    if (n)
      note(
        g,
        'Вскрыли ' +
          n +
          ' ' +
          Units.plural(n, 'пояс', 'пояса', 'поясов') +
          '. Доски сложили отдельно, чтобы никто не взял их снова.'
      );
    return n;
  };
  const weaker = g => {
    const now = stiffness(g.design);
    return g.cells.reduce((a, c, i) => {
      if (c && stiffness(c) < now * 0.8) a.push(i);
      return a;
    }, []);
  };
  const stiffness = q => {
    const j = Design.JOINTS[q.joint],
      perM = q.per / 0.45;
    return (perM / Math.sqrt(1 + (perM / j.nMax) ** 2)) * j.K;
  };

  /* --- знание: опыты сужают промежуток --- */
  const TRIES = {
    sample: {
      name: 'Сломать образец',
      text: 'Зажать брус между камнями и вешать мешки с песком, пока не треснет.',
      pay: 25,
    },
    seam: {
      name: 'Нагрузить шов',
      text: 'Сбить две доски и тянуть волами вдоль шва, меряя палочкой, на сколько ушли.',
      pay: 45,
    },
    tar: {
      name: 'Сварить три смеси',
      text: 'Залить смолой три одинаковых шва и гнуть их над водой, утром и в полдень.',
      pay: 20,
    },
    model: {
      name: 'Спустить малый ковчег',
      text: 'Тридцать локтей в длину, на Реке, с грузом. Качать, пока не потечёт.',
      pay: 110,
    },
  };
  const experiment = (g, id) => {
    if (g.tries[id] || g.money < TRIES[id].pay) return false;
    g.money -= TRIES[id].pay;
    g.tries[id] = g.day;
    if (id !== 'tar') g.know++;
    note(
      g,
      {
        tar: [
          'Густая держит. Жидкая к полудню сползла, как кожа с молока.',
          'Густая потрескалась на рассвете, жидкая потекла в полдень. Средняя промолчала.',
          'Густая лопнула с первого сгиба. Жидкая тянется и не рвётся.',
        ][g.bestMix],
        sample: 'Брус держал двадцать два мешка. На двадцать третьем он сказал «хватит», и мы все отошли.',
        seam: 'Дерево цело, а шов ушёл на полпальца. Значит, бояться надо не за брус.',
        model: 'Малый ковчег плавал три дня. Потёк посередине борта, у концов сухо.',
      }[id]
    );
    return true;
  };
  const range = (g, v, stream = 0) => {
    const wide = [0.42, 0.26, 0.13, 0.05][g.know],
      lean = (Rng.make(g.seed * 31 + stream)() - 0.5) * wide;
    return [v * (1 + lean - wide / 2), v * (1 + lean + wide / 2)];
  };
  /* какую волну терпят швы: высота зыби длиной в корпус */
  const holds = h => {
    const e = Hydro.envelope(h, { ...h.d, waveMode: 'swell', waveH: 1, waveL: h.L, waveDir: 0 });
    return Seams.capacity(h) / Math.max(1, e.vMax);
  };

  /* --- что держит работу --- */
  /* партии, начатые раньше: чего в них не было */
  const refit = g => {
    for (const [k, v] of Object.entries({
      bestMix: 1,
      mix: 1,
      judge: 'sim',
      stow: 'low',
      eye: 0,
      hist: [],
      stuck: 0,
      stuckAt: {},
    }))
      if (g[k] === undefined) g[k] = v;
    if (g.sea && !g.sea.hist) g.sea.hist = [];
    return g;
  };
  const stamp = (g, id) => {
    const r = Rng.make(g.seed * 31 + id * 7),
      a = Math.floor(r() * 5),
      b = Math.floor(r() * 5);
    return (
      [
        'M4 4H16V16H4Z',
        'M10 3L17 16H3Z',
        'M10 3A7 7 0 1 0 10 17A7 7 0 1 0 10 3',
        'M4 4L16 16M16 4L4 16',
        'M3 13C6 5 8 17 11 9S15 8 17 6',
      ][a] + ['M10 6V14', 'M6 10H14', 'M8 8L12 12', 'M10 9V11', 'M7 13L13 7'][b]
    );
  };
  /* во сколько дней встанет переделка: вскрыть, поднять верхние, уложить и просмолить заново */
  const redoDays = (g, ids) => {
    const n = hullOf(g).norm;
    let pd = 0;
    for (const id of ids) {
      const c = g.cells[id];
      if (!c) continue;
      pd +=
        n.cell(id % 9).pd * (1.35 + 0.06 * (8 - (id % 9)) * g.done.shell + 0.3 * g.done.decks) +
        ((c.lay * n.cell(id % 9).area) / 2) * 0.13;
    }
    const men = g.crews.filter(c => c.place === 'yard').reduce((q, c) => q + c.names.length * c.skill, 0);
    return { pd, days: pd / Math.max(1, men * 0.8) };
  };
  /* заголовок, пояснение, вкладка, где это чинится, и надпись на кнопке */
  const reason = g => {
    const v = vacancies(g),
      n = hullOf(g).norm,
      f = Units.fmt,
      road = g.road.reduce((s, r) => s + r.v, 0),
      pile = g.pile.near + g.pile.upper;
    if (g.money < -40)
      return [
        'Нечем платить.',
        'Долг ' + f(-g.money) + ' сиклей. Артели ещё ждут, но считают дни.',
        'people',
        'К людям',
      ];
    if (g.done.shell >= 1 && g.done.roof >= 1 && g.done.pitch >= 0.999 && g.done.fit >= 1 && !v.length)
      return [
        'Работы нет: корпус закрыт.',
        'Можно вскрывать слабые места, запасать сено и ждать.',
        'skin',
        'К обшивке',
      ];
    if (g.short === 'iron')
      return ['Обшивка ждёт железа.', 'Тувал продаёт его по 8 сиклей за талант-воз.', 'roads', 'Купить железо'];
    if (g.short === 'dry')
      return [
        'Брус на площадке ещё сырой.',
        'Ты велел класть только сухой. Сушка занимает больше полугода.',
        'roads',
        'К дорогам',
      ];
    if (g.short === 'lumber') {
      if (road > 0.5 || pile > 5)
        return pile > 30 || road <= 0.5
          ? [
              'Площадка ждёт бруса.',
              'В лесу лежит ' + f(pile) + ' м³, а везти не на чем: не хватает волов.',
              'roads',
              'Купить волов',
            ]
          : ['Площадка ждёт бруса.', 'В пути ' + f(road) + ' м³. Не хватает рук в лесу.', 'people', 'К людям'];
      return ['Нет бруса.', 'В лесу никто не рубит.', 'people', 'К людям'];
    }
    if (g.short === 'pitch' && g.idle > 0.05)
      return ['Смола кончилась.', 'Борт стоит сухой, и щели видны на просвет.', 'roads', 'Купить смолу'];
    if (g.idle > 0.25)
      return ['Рук больше, чем дела.', 'Следующее нельзя начать, пока не готово предыдущее.', 'yard', 'К списку работ'];
    const big = v.slice().sort((a, b) => n[b.id].pd * (1 - g.done[b.id]) - n[a.id].pd * (1 - g.done[a.id]))[0];
    if (!big) return ['Все работы стоят.', 'Ни одна не разрешена.', 'yard', 'К списку работ'];
    const left = big.name.toLowerCase() + ', ' + f(n[big.id].pd * (1 - g.done[big.id])) + ' человеко-дней';
    if (
      people(g) < 55 &&
      remaining(g) > 4000 &&
      g.money > 250 &&
      (outgo(g) < INCOME || g.money > 3 * (outgo(g) - INCOME))
    )
      return [
        'Не хватает рук, а серебро лежит.',
        'Осталось: ' +
          left +
          '. ' +
          (g.offers.length ? 'У ворот ждут артели.' : 'Скоро у ворот появятся новые артели.'),
        'people',
        'Нанять людей',
      ];
    return ['Держат только руки.', 'Больше всего осталось: ' + left + '.', '', ''];
  };
  const remaining = g => {
    const n = hullOf(g).norm;
    return TASKS.reduce(
      (s, t) => s + (active(g, t) && t.id !== 'check' && t.id !== 'pier' ? n[t.id].pd * (1 - g.done[t.id]) : 0),
      0
    );
  };
  const closed = g => g.done.shell >= 1 && g.done.roof >= 1;

  const date = day => {
    const y = Math.floor(day / YEAR),
      m = Math.floor((day % YEAR) / MOON);
    const Y = [
        'первый',
        'второй',
        'третий',
        'четвёртый',
        'пятый',
        'шестой',
        'седьмой',
        'восьмой',
        'девятый',
        'десятый',
        'одиннадцатый',
        'двенадцатый',
        'тринадцатый',
        'четырнадцатый',
        'пятнадцатый',
      ],
      M = [
        'первая',
        'вторая',
        'третья',
        'четвёртая',
        'пятая',
        'шестая',
        'седьмая',
        'восьмая',
        'девятая',
        'десятая',
        'одиннадцатая',
        'двенадцатая',
      ];
    return 'Год ' + (Y[y] || y + 1) + ', луна ' + M[m] + ', день ' + ((day % MOON) + 1);
  };
  const crewName = (g, id) => {
    const c = g.crews.find(q => q.id === id) || g.gone.find(q => q.id === id);
    return !c ? 'неизвестная артель' : c.kin ? 'сыновья Ноя' : 'артель ' + c.names[0];
  };

  /* проект меняют на ходу: что уже сделано, пересчитывается или запирает размер */
  const locked = (g, key) => {
    if ((key === 'bottom' || key === 'side' || key === 'stagger') && g.done.keel > 0.3)
      return 'Киль уже лежит под этот размер.';
    if (key === 'frame' && g.done.frames > 0.1) return 'Шпангоуты уже стоят.';
    if ((key === 'roof' || key === 'window') && g.done.roof > 0.05) return 'Крышу уже кладут.';
    if (key === 'cloth' && g.done.pitch > 0.3) return 'Треть корпуса уже просмолена.';
    if (key === 'tank' && g.done.fit > 0.5) return 'Лари уже сбиты.';
    return '';
  };
  const adopt = (g, design) => {
    const was = g.design,
      now = Design.normalize({ ...design, ...FIXED });
    for (const k of OPEN) if (locked(g, k)) now[k] = was[k];
    for (const k of ['inner', 'bulk', 'ballast'])
      if (now[k] !== was[k] && was[k] > 0) g.done[k] = now[k] ? Math.min(1, (g.done[k] * was[k]) / now[k]) : 0;
    g.design = now;
    g.done.pitch = pitched(g);
    note(g, 'Стёрли старый счёт и процарапали новый.');
  };
  const INCOME = 705,
    outgo = g =>
      12 * (g.crews.reduce((s, c) => s + c.names.length * c.wage, 0) * price(g) + g.oxen * 0.5 + g.rafts * 2);
  return {
    JUDGE,
    MIX,
    refit,
    stamp,
    redoDays,
    minor,
    BAD,
    INCOME,
    outgo,
    locked,
    adopt,
    YEAR,
    MOON,
    CELLS,
    FIXED,
    OPEN,
    GROVES,
    PLACES,
    CRAFTS,
    PACE,
    CHECK,
    TASKS,
    TASK,
    ORDER,
    TRIES,
    roll,
    create,
    step,
    note,
    hire,
    dismiss,
    buy,
    sell,
    advise,
    redo,
    weaker,
    stiffness,
    experiment,
    range,
    holds,
    reason,
    remaining,
    closed,
    date,
    crewName,
    hullOf,
    season,
    people,
    price,
    power,
    stock,
    lumberNeed,
    vacancies,
    ready,
    active,
    pitched,
    refreshOffers,
    makeCrew,
    dryness,
  };
})();

/* ===== 9. Случаи на стройке ===== */

const Happenings = (() => {
  const anyone = g => {
    const list = g.crews.filter(c => !c.kin && c.names.length > 3);
    return list.length ? list[Math.floor(Yard.roll(g, 'event') * list.length)] : null;
  };
  const grief = (g, v, only) => {
    for (const c of g.crews) if (!c.kin && (!only || c === only)) c.grief = Units.clamp(c.grief + v, 0, 1);
  };
  const rest = (g, days) => {
    g.day += days;
    for (const c of g.crews) c.tired = Math.max(0, c.tired - days * 0.03);
    g.money -= (g.crews.reduce((s, c) => s + c.names.length * c.wage, 0) * Yard.price(g) * days) / 30;
  };
  /* p — вероятность в день, пока выполнено условие; once — один раз за партию */
  const LIST = [
    {
      id: 'saws',
      once: true,
      p: 0.09,
      when: g => g.day > 12,
      text: () => [
        'Тувал разложил на верстаке три пилы и не дал дотронуться.',
        '«Зубья через один отогнуты. Поперёк гофера пойдёт, как по сыру. Цена тройная, и не торгуйся: я их уже сделал, мне их просто жалко отдавать».',
      ],
      choices: () => [
        {
          text: 'Заплатить 120 сиклей',
          when: g => g.money >= 120,
          apply: g => {
            g.money -= 120;
            g.tools = 1;
          },
          rec: 'Купили пилы Тувала втридорога. Он стоял на дороге, пока мы не скрылись.',
        },
        { text: 'Обойтись своими', apply: () => {}, rec: 'Пилы у Тувала не взяли. Свои дерут, но идут.' },
      ],
    },
    {
      id: 'cubits',
      once: true,
      p: 0.08,
      when: g => g.done.frames > 0.2 && !g.standard,
      text: () => [
        'Сим положил две мерные верёвки рядом. Обе в сто локтей. Одна длиннее другой на локоть с ладонью.',
        '«У каждой артели локоть от своего деда, — сказал он. — Мы строим четыре корабля сразу».',
      ],
      choices: () => [
        {
          text: 'Вырубить локоть в камне и перемерить всё (60 сиклей, 6 дней)',
          when: g => g.money >= 60,
          apply: g => {
            g.money -= 60;
            g.standard = true;
            rest(g, 6);
          },
          rec: 'Вырубили локоть в плите у входа. Теперь каждый прикладывает к нему руку и молчит.',
        },
        {
          text: 'Подгонять клиньями по месту',
          apply: () => {},
          after: () => ['Клинья входят легко. Если не знать, где они, не найдёшь.'],
          record: [
            ['t', 'Локти у всех разные. Велено забивать клинья. На вид ровно.'],
            ['s', 'Подогнали рёбра по месту.'],
          ],
        },
      ],
    },
    {
      id: 'deal',
      once: true,
      p: 0.02,
      when: g => g.done.shell > 0.08 && g.money > 120,
      text: () => [
        'Махалалеил приехал сам, на двух телегах.',
        '«Возьмёшь сразу тридцать возов — дальше буду отдавать дешевле на четверть. Я не верю в твою воду. Но я верю, что ты будешь брать».',
      ],
      choices: () => [
        {
          text: 'Взять 30 т за 100 сиклей',
          when: g => g.money >= 100,
          apply: g => {
            g.money -= 100;
            g.pitch += 30;
            g.deal = true;
          },
          rec: 'Взяли у Махалалеила тридцать возов. Ударили по рукам, руки потом не отмыть.',
        },
        { text: 'Отказаться', apply: () => {}, rec: 'Махалалеил уехал с полными телегами и, кажется, не обиделся.' },
      ],
    },
    {
      id: 'song',
      p: 0.0022,
      gap: 500,
      when: g => g.done.shell < 0.3 && (g.marks.songs || 0) < 2,
      enter: g => {
        g.marks.songs = (g.marks.songs || 0) + 1;
      },
      text: g => [
        [
          'Иувал сложил новую песню. В ней старик зовёт рыб в гости и ставит им скамейки.',
          'У Иувала новая песня: старик женит щепку на гвозде, и вся стройка гуляет на свадьбе.',
          'Иувал поёт про лодку, которая ждёт моря, как невеста. Смеются, но в конце почему-то замолкают.',
        ][Math.min(2, g.marks.songs - 1)],
        g.crews.length > 3
          ? 'К вечеру её напевали и у нас: мелодия хорошая, руки сами попадают в лад.'
          : 'Её поют у ворот, когда мы проходим.',
      ],
      choices: () => [
        {
          text: 'Не отвечать',
          apply: g => {
            g.mock = Math.min(1, g.mock + 0.1);
          },
          rec: 'Новая песня Иувала. Дороже стало нанимать.',
        },
        {
          text: 'Позвать Иувала на площадку',
          apply: g => {
            if (Yard.roll(g, 'event') < 0.3 + 0.6 * g.done.shell) {
              g.mock = Math.max(0, g.mock - 0.16);
              g.marks.jubal = 1;
            } else g.mock = Math.min(1, g.mock + 0.05);
          },
          rec: 'Иувал пришёл, походил под корпусом, постучал по борту. Ничего не спел.',
        },
      ],
    },
    {
      id: 'accident',
      p: 0.0013,
      gap: 420,
      when: g => Yard.vacancies(g).some(t => ['frames', 'shell', 'roof', 'inner'].includes(t.id)),
      boost: g => (g.pace === 'fast' ? 3 : 1) * (g.rest ? 1 : 1.8),
      ctx: g => {
        const c = anyone(g);
        return c
          ? {
              crew: c.id,
              man: c.names.slice(1).filter(n => !g.seventh || n !== g.seventh.name)[
                Math.floor(Yard.roll(g, 'event') * (c.names.length - 2))
              ],
            }
          : null;
      },
      text: (g, x) => [
        'Лопнула верёвка. Брус пошёл вбок и придавил человека: ' + x.man + ', ' + Yard.crewName(g, x.crew) + '.',
        'Его вынесли на доске, которую он сам утром строгал.',
      ],
      enter: (g, x) => {
        const c = g.crews.find(q => q.id === x.crew);
        if (c) c.names = c.names.filter(n => n !== x.man);
        g.stats.dead++;
        g.dead.push(x.man);
      },
      choices: (g, x) => [
        {
          text: 'Три дня не работать, семье отдать 40 сиклей',
          when: q => q.money >= 40,
          apply: q => {
            q.money -= 40;
            rest(q, 3);
            grief(q, -0.12);
          },
          after: () => ['Копали все вместе. Земля там сухая, лопаты звенели.'],
          record: [
            ['n', x.man + '. Похоронили на склоне, лицом к корпусу. Семье отдали сорок сиклей.'],
            ['t', 'Погиб человек. Три дня не работали.'],
            ['s', 'Три дня стояли из-за верёвки.'],
          ],
        },
        {
          text: 'Похоронить и выйти на работу',
          apply: q => grief(q, 0.2),
          after: () => ['К полудню стучали снова. Стучали тише, чем обычно, и от этого было слышнее.'],
          record: [
            ['n', 'Похоронили ' + x.man + '. К полудню снова стучали.'],
            ['t', 'Погиб человек. Работу не остановили.'],
            ['l', 'День прошёл без происшествий.'],
          ],
        },
      ],
    },
    {
      id: 'fever',
      once: true,
      p: 0.0012,
      boost: g => (g.rel.emzara > 1 ? 0.5 : 1),
      gap: 700,
      when: g => Yard.people(g) > 25,
      text: () => [
        'Емзара пришла на площадку, чего не делала никогда.',
        '«У меня в тени лежат одиннадцать человек, и все горят. Дай им десять дней. Или я приду завтра и скажу, сколько лежит завтра».',
      ],
      choices: () => [
        {
          text: 'Остановить стройку на десять дней',
          apply: g => rest(g, 10),
          rec: 'Десять дней не стучали. Слышно было птиц. Все одиннадцать встали.',
        },
        {
          text: 'Пусть лежат только больные',
          apply: g => {
            for (const c of g.crews) c.tired = Math.min(1, c.tired + 0.22);
            grief(g, 0.1);
          },
          after: () => ['Емзара кивнула и ушла. Назавтра она пришла, как обещала, и сказала: девятнадцать.'],
          record: [
            ['t', 'Стройку не остановили. Лежат уже девятнадцать.'],
            ['s', 'В лагере болеют, но работа идёт.'],
          ],
        },
      ],
    },
    {
      id: 'wages',
      p: 0.0012,
      gap: 900,
      when: g => g.crews.length > 2 && g.day > 300,
      ctx: g => {
        const c = anyone(g);
        return c && c.wage > 0 ? { crew: c.id } : null;
      },
      text: (g, x) => [
        'Старший, ' + g.crews.find(c => c.id === x.crew).names[0] + ', подошёл после работы и долго отряхивал руки.',
        '«В Шинаре на башне платят на треть больше. Я не грожу. Я говорю, чтобы ты услышал от меня».',
      ],
      choices: (g, x) => [
        {
          text: 'Прибавить этой артели треть',
          apply: q => {
            const c = q.crews.find(v => v.id === x.crew);
            if (c) {
              c.wage *= 1.33;
              c.grief = 0;
            }
          },
          rec:
            'Прибавили ' + Yard.crewName(g, x.crew).replace('артель', 'артели') + ' треть. Остальные узнали к вечеру.',
        },
        {
          text: 'Сказать правду: больше нет',
          apply: q => {
            const c = q.crews.find(v => v.id === x.crew);
            if (c) c.grief += Yard.roll(q, 'event') < 0.5 ? 0.45 : 0.05;
          },
          rec: 'Сказал, что больше нет. Он кивнул, будто я ответил на другой вопрос.',
        },
      ],
    },
    {
      id: 'giant',
      once: true,
      p: 0.006,
      when: g => g.done.keel > 0.1 && g.day > 200,
      text: () => [
        'Исполин пришёл один и сел на бревно. Бревно просело.',
        '«Мне нужно железо, — сказал он. — Или скажи, зачем оно тебе, чтобы я решил, кому из нас нужнее».',
      ],
      choices: () => [
        {
          text: 'Отдать железа на 60 сиклей',
          when: g => g.money >= 60 || g.iron >= 4,
          apply: g => {
            g.marks.giant = 'iron';
            if (g.iron >= 4) g.iron -= 4;
            else g.money -= 60;
          },
          rec: 'Отдали исполину железо. Он унёс его под мышкой, как хлеб.',
        },
        {
          text: 'Попросить его помочь с тяжёлым брусом',
          apply: g => {
            if (Yard.roll(g, 'event') < 0.55) {
              g.done.keel = Math.min(1, g.done.keel + 0.35);
              g.done.frames = Math.min(1, g.done.frames + 0.06);
              g.marks.giant = 'help';
            } else {
              g.money -= 70;
              g.pitch = Math.max(0, g.pitch - 8);
              g.mock = Math.min(1, g.mock + 0.08);
              g.marks.giant = 'wrath';
            }
          },
          rec: 'Я попросил исполина помочь. Он посмотрел на меня так, будто с ним давно не говорили просто.',
        },
        {
          text: 'Отказать',
          apply: g => {
            g.marks.giant = 'refused';
            if (Yard.roll(g, 'event') < 0.6) {
              const lost = Math.min(60, Yard.stock(g) * 0.3);
              let left = lost;
              for (const l of g.lots) {
                const t = Math.min(l.v, left);
                l.v -= t;
                left -= t;
              }
              g.lots = g.lots.filter(l => l.v > 1e-6);
            }
          },
          rec: 'Отказали исполину. Ночью горел штабель. Никто ничего не видел.',
        },
      ],
    },
    {
      id: 'flaws',
      p: 0.03,
      gap: 420,
      when: g => g.cells.filter(c => c && c.known && !c.noted).length >= 4,
      text: g => {
        const n = g.cells.filter(c => c && c.known && !c.noted).length;
        return [
          'Сим положил передо мной дощечку. На ней ' +
            n +
            ' ' +
            Units.plural(n, 'метка', 'метки', 'меток') +
            ': места, где швы плохи.',
          '— Переложим или нет — это как решишь, — сказал он. — Но запиши, где они. Не для нас.',
        ];
      },
      choices: () => [
        {
          text: 'Записать каждое место',
          apply: g => {
            let n = 0;
            for (const c of g.cells)
              if (c && c.known) {
                if (!c.noted) n++;
                c.noted = true;
              }
            g.marks.noted = (g.marks.noted || 0) + n;
          },
          after: () => ['Это скучно и занимает полдня: борт, пояс, сечение. Сим сидел рядом и проверял.'],
          record: [
            ['t', 'Плохие швы записаны поимённо: борт, пояс, сечение. Кто будет искать, найдёт.'],
            ['s', 'Сверили с Симом обшивку.'],
          ],
        },
        {
          text: 'Записать коротко: «есть слабые места»',
          after: () => [
            '— Это всё равно что ничего, — сказал Сим.',
            '— Это правда, — сказал я.',
            '— Я и не говорю, что неправда.',
          ],
          record: [
            ['s', 'На обшивке есть слабые места.'],
            ['t', 'Сим просил записать, где плохие швы. Я записал только, что они есть.'],
          ],
        },
        {
          text: 'Не портить хронику',
          apply: g => {
            g.marks.hid = 1;
          },
          after: () => ['Сим забрал дощечку. Потом я видел её в костре, наполовину.'],
          record: [
            ['l', 'Обшивка чистая, без изъяна.'],
            ['t', 'Есть плохие швы. Где, не записываю.'],
          ],
        },
      ],
    },
    {
      id: 'logs',
      p: 0.02,
      gap: 170,
      when: g => g.judge === 'me' && Yard.lumberNeed(g) > 200,
      ctx: g => {
        const kinds = ['good', 'wide', ['bent', 'knot', 'crack'][Math.floor(Yard.roll(g, 'logs') * 3)]],
          out = [];
        while (kinds.length) out.push(kinds.splice(Math.floor(Yard.roll(g, 'logs') * kinds.length), 1)[0]);
        return { kinds: out, art: 'logs' };
      },
      text: () => [
        'Погонщик ждёт. Три комля, три торца, и надо сказать, какой везти, а остальные такие же пойдут на дрова.',
        'Какой везти?',
      ],
      choices: (g, x) =>
        [0, 1, 2].map(i => ({
          text: ['Левый', 'Средний', 'Правый'][i],
          apply: q => {
            q.eye = { good: 1, wide: -0.6, bent: -0.3, knot: -0.4, crack: -1 }[x.kinds[i]];
          },
          after: () => [
            {
              good: 'Сим провёл ногтем по кольцам и ничего не сказал. От него это похвала.',
              wide: '«Быстрый, — сказал Сим. — Красивый. Как все быстрые».',
              bent: '«Он всю жизнь стоял криво, — сказал Сим. — Вспомнит». Партию уже грузили.',
              knot: '«Сучья, — сказал Сим. — Каждый сучок — это место, где он передумал».',
              crack: 'Сим вставил ноготь в трещину. Ноготь вошёл весь.',
            }[x.kinds[i]],
          ],
        })),
    },
    {
      id: 'hay',
      once: true,
      p: 0.004,
      gap: 330,
      when: g => g.hay > 220 && Yard.season(g).moon >= 6 && Yard.season(g).moon < 10,
      text: () => ['Над стогом стоит тонкий пар, хотя утро холодное. Я сунул руку внутрь и сразу вынул.'],
      choices: () => [
        {
          text: 'Разметать стога и сушить заново (4 дня)',
          apply: g => {
            rest(g, 4);
            g.hay *= 0.93;
          },
          rec: 'Сено грелось изнутри. Разметали, пересушили.',
        },
        {
          text: 'Оставить',
          apply: g => {
            g.hayRisk = 1;
            if (Yard.roll(g, 'event') < 0.4) g.hay *= 0.5;
          },
          rec: 'Сено грелось. Решили, что обойдётся.',
        },
      ],
    },
    {
      id: 'volunteers',
      once: true,
      p: 0.01,
      when: g => g.done.shell > 0.3 && g.mock < 0.45,
      text: () => [
        'Пришли шестеро, с дороги, в пыли. Старшая — женщина, руки в старых ожогах от смолы.',
        '«Нам сказали, вы строите. Нам не сказали, что вы платите, и мы не спрашиваем».',
      ],
      choices: () => [
        {
          text: 'Принять',
          apply: g => {
            const c = Yard.makeCrew(g, 'tar', 6);
            Object.assign(c, { free: true, wage: 0.35, skill: 0.93 });
            g.crews.push(c);
          },
          rec: 'Приняли шестерых. Просят только хлеба и чтобы им дали дело потруднее.',
        },
        {
          text: 'Предупредить, что внутрь их, может быть, не возьмут',
          apply: g => {
            g.marks.warned = 1;
            const c = Yard.makeCrew(g, 'tar', 6);
            Object.assign(c, { free: true, wage: 0.35, skill: 0.95 });
            g.crews.push(c);
          },
          rec: 'Сказал им про дверь. Старшая ответила: «Мы слышали, что вы строите», — и пошла к котлам.',
        },
      ],
    },
  ];
  /* приметы: до воды в днях, надёжность — в самих словах */
  const OMENS = [
    {
      id: 'mist',
      before: 1500,
      text: 'Туман встал от самой земли и держался до полудня. Старики говорят: так было, пока воды не разделили.',
    },
    { id: 'wells', before: 800, text: 'Колодец у ворот поднялся на четыре локтя. Вода тёплая и пахнет железом.' },
    { id: 'birds', before: 330, text: 'Журавли прошли на юг весной. Летели низко и молчали.' },
    {
      id: 'beasts',
      before: 45,
      text: 'На рассвете у холма стояли два онагра. Не дикие и не ручные. Они смотрели на дверь.',
    },
    { id: 'death', before: 7, text: 'Умер Мафусаил. Плакальщиц наняли на семь дней.' },
  ];
  const day = g => {
    for (const o of OMENS)
      if (g.day >= g.flood - o.before && !g.omens.includes(o.id)) {
        g.omens.push(o.id);
        if (g.dry && o.id === 'beasts') continue; // в сухом исходе звери не приходят
        if (o.id !== 'beasts' && o.id !== 'death') Yard.note(g, o.text);
        if (o.id === 'beasts' || o.id === 'death') {
          g.pending = { id: 'omen', omen: o.id, step: 'choice' };
          g.stats.stops++;
          if (o.id === 'beasts') g.mock = 0.1;
        }
        return;
      }
    /* ложные прорицания с рынка */
    if (Yard.roll(g, 'prophet') < 0.0011 && (g.marks.prophets || 0) < 4) {
      Yard.note(
        g,
        [
          'Прорицатель на рынке назвал день. День был ясный, с ветром.',
          'На рынке кричали, что небо упадёт в новолуние. Новолуние прошло.',
          'Опять считали дни до конца. Сошлось на праздник стрижки.',
          'Прорицатель вернулся, назвал другой день и собрал больше, чем в прошлый раз.',
        ][g.marks.prophets || 0]
      );
      g.marks.prophets = (g.marks.prophets || 0) + 1;
    }
    if (Story.due(g)) return;
    if (g.day - g.lastEvent < 16 || g.omens.includes('death')) return;
    for (const e of LIST) {
      if (
        (e.once && g.seenEvents[e.id]) ||
        (e.gap && g.seenEvents[e.id] && g.day - g.seenEvents[e.id] < e.gap) ||
        !e.when(g)
      )
        continue;
      if (Yard.roll(g, 'event') > e.p * (e.boost ? e.boost(g) : 1)) continue;
      const ctx = e.ctx ? e.ctx(g) : {};
      if (!ctx) continue;
      g.seenEvents[e.id] = g.day;
      g.lastEvent = g.day;
      if (e.enter) e.enter(g, ctx);
      g.pending = { id: e.id, ctx, step: 'choice' };
      g.stats.stops++;
      return;
    }
  };
  /* --- показ и выбор: общий путь для сцен, случаев и примет --- */
  const source = g => {
    const p = g.pending;
    if (!p) return null;
    if (p.id === 'scene') return Story.BY[p.scene];
    if (p.id === 'omen') {
      const o = OMENS.find(q => q.id === p.omen),
        beasts = p.omen === 'beasts';
      return {
        text: () =>
          beasts
            ? [
                o.text,
                'К полудню их было шестеро, к вечеру я сбился. Они приходили по двое и садились в траву, не глядя друг на друга, как люди в приёмной у судьи.',
                'Город вышел смотреть. Никто не смеялся.',
              ]
            : [
                o.text,
                g.marks.name
                  ? '«Когда умрёт, будет послано».'
                  : 'Старик говорил, что его имя что-то значит. Я так и не спросил как следует.',
              ],
        choices: [
          {
            text: beasts ? 'Открыть загоны' : 'Вернуться к работе',
            record: beasts
              ? [
                  ['t', 'Звери идут по двое, и никто их не гонит. Этого я объяснить не могу и не пробую.'],
                  ['s', 'Пригнали зверей.'],
                ]
              : [
                  ['t', 'Умер Мафусаил. Семь дней траура. Ной с похорон сразу спросил, сколько осталось смолы.'],
                  ['s', 'Умер Мафусаил.'],
                ],
          },
        ],
      };
    }
    const e = LIST.find(q => q.id === p.id);
    return { ...e, choices: e.choices(g, p.ctx), text: () => e.text(g, p.ctx) };
  };
  const say = (g, v) => (typeof v === 'function' ? v(g) : v);
  const lines = (g, c) => (c.record || (c.rec ? [['t', c.rec]] : [])).map(([kind, text]) => [kind, say(g, text)]);
  const view = g => {
    const p = g.pending,
      e = source(g);
    if (!e) return null;
    if (p.step === 'record') {
      const c = e.choices[p.pick],
        rec = lines(g, c),
        list = rec.map(([kind, text]) => ({ text, kind, ok: true, write: true }));
      if (rec.length > 1) list.push({ text: 'Не записывать', ok: true, quiet: true });
      if (!rec.length) list.push({ text: 'Дальше', ok: true });
      return {
        step: 'record',
        text: p.after || [],
        ask: g.phase === 'sea' ? '' : rec.length > 1 ? 'Как это записать?' : '',
        choices: list,
      };
    }
    return {
      step: 'choice',
      text: e.text(g),
      choices: e.choices.map(c => ({
        text: c.text,
        ok: !c.when || !!c.when(g),
        hide: p.id === 'scene' && c.when && !c.when(g),
      })),
    };
  };
  const write = (g, kind, text) => {
    g.hon[kind] = (g.hon[kind] || 0) + 1;
    if (kind === 'n' && g.phase === 'yard')
      for (const c of g.crews)
        if (!c.kin) c.grief = Math.max(0, c.grief - (c.names.some(n => text.includes(n)) ? 0.25 : 0.05));
    if (g.phase === 'sea') Voyage.say(g, text, kind);
    else {
      Yard.note(g, text);
      g.log[g.log.length - 1].kind = kind;
    }
  };
  const close = (g, e) => {
    g.pending = null;
    if (e.next) Story.open(g, e.next);
    else if (e.done) e.done(g);
  };
  const choose = (g, i) => {
    const p = g.pending,
      e = source(g);
    if (!e) return false;
    if (p.step === 'record') {
      const rec = lines(g, e.choices[p.pick]);
      if (i < rec.length) write(g, rec[i][0], rec[i][1]);
      else if (rec.length > 1 && i === rec.length) g.hon.q++;
      else if (rec.length) return false;
      close(g, e);
      return true;
    }
    const c = e.choices[i];
    if (!c || (c.when && !c.when(g))) return false;
    if (c.apply) c.apply(g);
    const rec = lines(g, c),
      after = c.after ? c.after(g) : null;
    if (c.rec && !after) {
      g.pending = null;
      write(g, 't', rec[0][1]);
      return true;
    }
    if (!rec.length && !after) {
      close(g, e);
      return true;
    }
    if (!rec.length) {
      p.step = 'record';
      p.pick = i;
      p.after = after;
      p.plain = true;
      return true;
    }
    p.step = 'record';
    p.pick = i;
    p.after = after || [];
    return true;
  };
  return { LIST, OMENS, day, view, choose };
})();

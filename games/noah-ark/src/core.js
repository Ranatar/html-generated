'use strict';

/* ===== 1. Случайность и меры ===== */

const Rng = {
  make(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },
};

const Units = {
  g: 9.81,
  clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
  fmt(v, digits = 0) {
    if (!isFinite(v)) return '—';
    return v.toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  },
  plural(n, one, few, many) {
    const a = Math.abs(n) % 100,
      b = a % 10;
    if (n % 1) return few;
    if (a > 10 && a < 20) return many;
    return b === 1 ? one : b > 1 && b < 5 ? few : many;
  },
};

/* ===== 2. Проект корпуса: параметры и готовые корпуса ===== */

const Design = (() => {
  /* K — жёсткость одного соединения (Н/м), Fy — нагрузка, при которой оно начинает мяться (Н),
     nMax — теснота: сколько соединений на метр ещё работают порознь. Допущения, калибруются. */
  const JOINTS = {
    peg: { name: 'Шип', K: 6e6, Fy: 12e3, nMax: 30, tol: 0, labour: 0.15, iron: 0 },
    nail: { name: 'Гвоздь', K: 9e6, Fy: 9e3, nMax: 40, tol: 0, labour: 0.06, iron: 0.35 },
    key: { name: 'Шпонка', K: 45e6, Fy: 60e3, nMax: 14, tol: 0, labour: 0.45, iron: 0 },
    mixed: { name: 'Смешанное', K: 30e6, Fy: 40e3, nMax: 18, tol: 0, labour: 0.32, iron: 0.2 },
    sewn: { name: 'Канат', K: 2e6, Fy: 25e3, nMax: 40, tol: 2.2, labour: 0.05, iron: 0, limit: 40 },
  };
  /* EA — жёсткость полосы, step — шаг, eta — доля, которую пропускают её собственные крепления */
  const DIAGONALS = {
    none: { name: 'Нет', EA: 0, step: 1, eta: 0 },
    wood: { name: 'Дерево', EA: 8.1e8, step: 3, eta: 0.12 },
    iron: { name: 'Железо', EA: 5.8e8, step: 1.1, eta: 0.3 },
  };
  const FORMS = { box: 'Короб', ship: 'Судно', round: 'Круг' };
  const SPREAD = { even: 'Ровно', mid: 'В середине', ends: 'По концам' };

  /* порядок строк — часть кода корпуса, новые добавлять только в конец */
  const PARAMS = [
    { key: 'form', group: 'size', label: 'Обвод', options: FORMS },
    { key: 'length', group: 'size', label: 'Длина', unit: ['локоть', 'локтя', 'локтей'], min: 20, max: 400, step: 1 },
    { key: 'beam', group: 'size', label: 'Ширина', unit: ['локоть', 'локтя', 'локтей'], min: 6, max: 160, step: 1 },
    { key: 'height', group: 'size', label: 'Высота', unit: ['локоть', 'локтя', 'локтей'], min: 3, max: 130, step: 1 },
    { key: 'cubit', group: 'size', label: 'Локоть', unit: 'см', min: 44, max: 53, step: 0.5 },
    { key: 'bottom', group: 'wood', label: 'Днище', unit: 'см', min: 5, max: 100, step: 1 },
    { key: 'side', group: 'wood', label: 'Борт', unit: 'см', min: 5, max: 100, step: 1 },
    { key: 'roof', group: 'wood', label: 'Крыша', unit: 'см', min: 5, max: 100, step: 1 },
    { key: 'inner', group: 'wood', label: 'Продольные стены', unit: 'внутри', min: 0, max: 4, step: 1 },
    {
      key: 'frame',
      group: 'wood',
      label: 'Шаг шпангоутов',
      unit: ['локоть', 'локтя', 'локтей'],
      min: 1,
      max: 6,
      step: 0.5,
    },
    {
      key: 'stagger',
      group: 'wood',
      label: 'Стыки вразбежку',
      unit: ['ряд', 'ряда', 'рядов'],
      min: 1,
      max: 5,
      step: 1,
    },
    { key: 'decks', group: 'wood', label: 'Ярусы', unit: '', min: 1, max: 7, step: 1 },
    { key: 'bulk', group: 'wood', label: 'Переборки', unit: '', min: 0, max: 9, step: 1 },
    { key: 'joint', group: 'seam', label: 'Чем скреплены пояса', options: JOINTS },
    { key: 'per', group: 'seam', label: 'Соединений', unit: 'на локоть', min: 1, max: 20, step: 1 },
    { key: 'diag', group: 'seam', label: 'Диагонали', options: DIAGONALS },
    {
      key: 'pitchOut',
      group: 'seam',
      label: 'Смола снаружи',
      unit: ['слой', 'слоя', 'слоёв'],
      min: 0,
      max: 3,
      step: 1,
    },
    { key: 'pitchIn', group: 'seam', label: 'Смола внутри', unit: ['слой', 'слоя', 'слоёв'], min: 0, max: 3, step: 1 },
    { key: 'cloth', group: 'seam', label: 'Ткань под смолой', options: { no: { name: 'Нет' }, yes: { name: 'Есть' } } },
    { key: 'work', group: 'seam', label: 'Чистота работы', unit: '%', min: 40, max: 100, step: 1 },
    { key: 'cargo', group: 'load', label: 'Звери и корм', unit: 'т', min: 0, max: 8000, step: 10 },
    {
      key: 'cargoAt',
      group: 'load',
      label: 'Тяжёлое',
      options: { low: { name: 'Внизу' }, even: { name: 'Поровну' }, high: { name: 'Наверху' } },
    },
    { key: 'ballast', group: 'load', label: 'Балласт', unit: 'т', min: 0, max: 16000, step: 50 },
    { key: 'ballastAt', group: 'load', label: 'Балласт вдоль', options: SPREAD },
    { key: 'tank', group: 'load', label: 'Водяные лари', unit: 'т', min: 0, max: 3000, step: 50 },
    { key: 'fill', group: 'load', label: 'Лари полны на', unit: '%', min: 0, max: 100, step: 5 },
    {
      key: 'window',
      group: 'load',
      label: 'Окно под крышей',
      unit: ['локоть', 'локтя', 'локтей'],
      min: 0,
      max: 3,
      step: 0.5,
    },
    { key: 'open', group: 'load', label: 'Открыто окна', unit: '%', min: 0, max: 100, step: 5 },
    { key: 'units', group: 'load', label: 'Овечьих единиц', unit: '', min: 0, max: 3000, step: 50 },
    { key: 'bail', group: 'load', label: 'Вычерпывают', unit: 'м³/ч', min: 0, max: 400, step: 1 },
    { key: 'salt', group: 'load', label: 'Вода', options: { no: { name: 'Пресная' }, yes: { name: 'Морская' } } },
    { key: 'seed', group: 'none', label: 'Зерно', min: 1, max: 9999, step: 1 },
    {
      key: 'waveMode',
      group: 'wave',
      label: 'Волна',
      options: { swell: { name: 'Ровная зыбь' }, storm: { name: 'Шторм' } },
    },
    { key: 'waveH', group: 'wave', label: 'Высота', full: 'Высота волны', unit: 'м', min: 0, max: 12, step: 0.5 },
    { key: 'waveL', group: 'wave', label: 'Длина', full: 'Длина волны', unit: 'м', min: 10, max: 300, step: 5 },
    { key: 'waveDir', group: 'wave', label: 'Идёт', unit: '° от носа', min: 0, max: 90, step: 5 },
    { key: 'lift', group: 'faith', label: 'Всплыл ровно', options: { yes: { name: 'Да' }, no: { name: 'Нет' } } },
    {
      key: 'door',
      group: 'faith',
      label: 'Дверь закрыта наглухо',
      options: { yes: { name: 'Да' }, no: { name: 'Нет' } },
    },
  ];
  const BY_KEY = Object.fromEntries(PARAMS.map(p => [p.key, p]));

  const BASE = {
    form: 'box',
    length: 300,
    beam: 50,
    height: 30,
    cubit: 45,
    bottom: 35,
    side: 30,
    roof: 20,
    inner: 0,
    frame: 3,
    stagger: 3,
    decks: 3,
    bulk: 2,
    joint: 'peg',
    per: 8,
    diag: 'none',
    pitchOut: 1,
    pitchIn: 1,
    cloth: 'no',
    work: 85,
    cargo: 1500,
    cargoAt: 'low',
    ballast: 0,
    ballastAt: 'even',
    tank: 1000,
    fill: 100,
    window: 1,
    open: 30,
    units: 1000,
    bail: 6,
    salt: 'no',
    seed: 7,
    waveMode: 'swell',
    waveH: 5,
    waveL: 135,
    waveDir: 20,
    lift: 'yes',
    door: 'yes',
  };
  const PRESETS = [
    {
      id: 'genesis',
      name: 'Ковчег Бытия',
      note: '300 × 50 × 30 локтей. Первый счёт на табличке: шипы, без внутренних стен.',
      set: {},
    },
    {
      id: 'tablet',
      name: 'Круглая ладья',
      note: 'По «Табличке ковчега»: 65 метров в поперечнике, борт шесть метров, канат и битум.',
      set: {
        form: 'round',
        length: 144,
        beam: 144,
        height: 13,
        bottom: 30,
        side: 30,
        roof: 10,
        inner: 4,
        frame: 1,
        decks: 2,
        bulk: 0,
        joint: 'sewn',
        per: 12,
        pitchOut: 3,
        pitchIn: 3,
        window: 0,
        open: 0,
        cargo: 1200,
        tank: 300,
        waveL: 65,
        waveH: 2,
      },
    },
    {
      id: 'cube',
      name: 'Куб Гильгамеша',
      note: '120 локтей по каждому ребру, семь ярусов. Балласт, чтобы он вообще сел в воду.',
      set: {
        length: 120,
        beam: 120,
        height: 120,
        bottom: 60,
        side: 50,
        roof: 30,
        inner: 1,
        frame: 2,
        decks: 7,
        bulk: 2,
        joint: 'key',
        per: 4,
        pitchOut: 2,
        pitchIn: 2,
        cargo: 5000,
        cargoAt: 'even',
        ballast: 16000,
        tank: 1500,
        window: 0,
        open: 0,
        waveL: 175,
        waveH: 5,
        waveDir: 90,
      },
    },
    {
      id: 'wyoming',
      name: 'Шхуна «Вайоминг»',
      note: '1909 год, корпус 100 метров, железные диагонали. В жизни текла всегда и жила на насосах.',
      set: {
        form: 'ship',
        length: 223,
        beam: 34,
        height: 21,
        bottom: 60,
        side: 45,
        roof: 20,
        frame: 1,
        stagger: 4,
        decks: 2,
        bulk: 0,
        joint: 'nail',
        per: 7,
        diag: 'iron',
        pitchOut: 1,
        pitchIn: 0,
        cloth: 'no',
        work: 90,
        cargo: 6000,
        cargoAt: 'low',
        tank: 0,
        units: 0,
        window: 0,
        open: 0,
        bail: 200,
        salt: 'yes',
        waveL: 100,
        waveH: 4,
        waveMode: 'storm',
      },
    },
    {
      id: 'river',
      name: 'Речная ладья',
      note: 'Пятьдесят локтей, груз камня. Длиннее в этих краях не строят.',
      set: {
        form: 'ship',
        length: 50,
        beam: 13,
        height: 6,
        bottom: 10,
        side: 8,
        roof: 5,
        frame: 2,
        decks: 1,
        bulk: 0,
        per: 5,
        cargo: 40,
        tank: 0,
        units: 0,
        window: 0,
        open: 0,
        bail: 1,
        waveL: 25,
        waveH: 0.5,
      },
    },
  ];

  const normalize = raw => {
    const d = {};
    for (const p of PARAMS) {
      let v = raw[p.key];
      if (p.options) d[p.key] = Object.prototype.hasOwnProperty.call(p.options, v) ? v : BASE[p.key];
      else {
        v = Number(v);
        if (!isFinite(v)) v = BASE[p.key];
        d[p.key] = Math.round(Units.clamp(v, p.min, p.max) / p.step) * p.step;
      }
    }
    if (d.form === 'round') ((d.beam = Units.clamp(d.length, BY_KEY.beam.min, BY_KEY.beam.max)), (d.length = d.beam));
    return d;
  };
  const preset = id => normalize({ ...BASE, ...PRESETS.find(p => p.id === id).set });

  const encode = d =>
    'a1.' +
    PARAMS.map(p =>
      p.options
        ? Object.keys(p.options).indexOf(d[p.key]).toString(36)
        : Math.round((d[p.key] - p.min) / p.step).toString(36)
    ).join('-');
  const decode = code => {
    if (typeof code !== 'string' || !/^a1\.[0-9a-z-]+$/.test(code)) return null;
    const cells = code.slice(3).split('-');
    if (cells.length !== PARAMS.length) return null;
    const raw = {};
    for (let i = 0; i < PARAMS.length; i++) {
      const p = PARAMS[i],
        n = parseInt(cells[i], 36);
      if (!isFinite(n)) return null;
      raw[p.key] = p.options ? Object.keys(p.options)[n] : p.min + n * p.step;
    }
    return normalize(raw);
  };
  return { JOINTS, DIAGONALS, PARAMS, BY_KEY, PRESETS, BASE, normalize, preset, encode, decode };
})();

/* ===== 3. Корпус: геометрия, масса, сечение ===== */

const Hull = (() => {
  const STRIPS = 72,
    STATIONS = 24,
    ROWS = 9; // ряд 0 — половина днища, 1..8 — пояса борта снизу вверх
  const E_WOOD = 9e9,
    G_WOOD = 6e8,
    WOOD = 650,
    PLANK = 0.3;
  const NET = 0.7; // доля объёма трюма, доступная воде

  const breadth = (form, u) => {
    // u от -1 до 1
    if (form === 'round') return Math.sqrt(Math.max(0, 1 - u * u));
    if (form === 'ship') return Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 3.2)), 0.6);
    return 1;
  };

  /* составное сечение: стены работают целиком, полки — в меру податливости швов (gamma) */
  const section = o => {
    const hw = o.H - o.tb - o.tr;
    const parts = [
      { A: o.b * o.tb * o.gb, z: o.tb / 2, I: (o.b * o.tb ** 3) / 12 },
      { A: o.nw * o.ts * hw, z: o.tb + hw / 2, I: (o.nw * o.ts * hw ** 3) / 12 },
      { A: o.b * o.tr * o.gr, z: o.H - o.tr / 2, I: (o.b * o.tr ** 3) / 12 },
    ];
    const A = parts.reduce((s, p) => s + p.A, 0);
    const na = parts.reduce((s, p) => s + p.A * p.z, 0) / A;
    const I = parts.reduce((s, p) => s + p.I + p.A * (p.z - na) ** 2, 0);
    const Q = z => {
      // статический момент выше уровня z
      const zz = Units.clamp(z, o.tb, o.H - o.tr),
        top = o.H - o.tr;
      return parts[2].A * (parts[2].z - na) + o.nw * o.ts * (top - zz) * ((top + zz) / 2 - na);
    };
    return { A, na, I, Q, hw };
  };

  const weigh = (loads, b, area, ballastLine) => {
    const mass = loads.reduce((s, l) => s + l.m, 0),
      rest = (mass - loads[2].m) / area;
    return {
      mass,
      kg: loads.reduce((s, l) => s + l.m * l.z, 0) / mass,
      line: Float64Array.from(b, (v, i) => rest * v + ballastLine[i]),
    }; // кг на метр длины
  };
  /* корм съеден, лари пустеют: та же посудина, другой груз (тонны) */
  const reload = (h, cargo, water) => {
    h.loads[1].m = cargo * 1000;
    h.loads[3].m = water * 1000;
    h.d.fill = h.d.tank > 0 ? Units.clamp((water / h.d.tank) * 100, 0, 100) : 0;
    h.loads[3].z = h.tb + (Math.min(h.deckH, 1.2) * h.d.fill) / 200 + 0.05;
    Object.assign(h, weigh(h.loads, h.b, h.area, h.ballastLine));
  };

  const build = d => {
    const c = d.cubit / 100,
      L = d.length * c,
      B = d.beam * c,
      H = d.height * c;
    const cap = Math.min(H, B) * 0.2;
    const tb = Math.min(d.bottom / 100, cap),
      ts = Math.min(d.side / 100, cap),
      tr = Math.min(d.roof / 100, cap);
    const nw = 2 + d.inner,
      joint = Design.JOINTS[d.joint],
      diag = Design.DIAGONALS[d.diag];
    const rho = d.salt === 'yes' ? 1025 : 1000;
    const dx = L / STRIPS;
    const x = new Float64Array(STRIPS),
      b = new Float64Array(STRIPS);
    for (let i = 0; i < STRIPS; i++) {
      x[i] = (i + 0.5) * dx - L / 2;
      b[i] = Math.max(0.12 * B, B * breadth(d.form, x[i] / (L / 2)));
    }
    if (d.form === 'box') b.fill(B);

    /* соединения */
    const perM = d.per / c;
    const pegs = perM / Math.sqrt(1 + (perM / joint.nMax) ** 2);
    const fromFrames = (4 / (d.frame * c)) * (6e6 / joint.K);
    const nEq = pegs + fromFrames;
    const kLine = nEq * joint.K; // Н/м на метр длины шва
    const kDiag = (((diag.EA * 0.354) / diag.step) * diag.eta) / PLANK;
    const butt = d.stagger / (d.stagger + 1);
    const winH = Math.min(d.window * c, H * 0.3);
    const roofLink = winH > 0 ? 1 - (0.7 * d.open) / 100 : 1;
    const gamma = t => 1 / (1 + (Math.PI ** 2 * E_WOOD * ((B * t) / nw)) / (L * L * kLine));
    const gb = gamma(tb),
      gr = gamma(tr) * roofLink;

    const inertia = new Float64Array(STRIPS),
      qRow = [],
      sigmaK = new Float64Array(STRIPS);
    for (let r = 0; r < ROWS; r++) qRow.push(new Float64Array(STRIPS));
    let mid = null;
    for (let i = 0; i < STRIPS; i++) {
      const s = section({ b: b[i], H, tb, ts, tr, nw, gb, gr });
      inertia[i] = s.I;
      sigmaK[i] = Math.max(s.na, H - s.na) / s.I / butt;
      for (let r = 1; r < ROWS; r++) qRow[r][i] = Math.max(0, s.Q(tb + (s.hw * (r - 0.5)) / 8)) / s.I;
      qRow[0][i] = (0.5 * Math.max(0, s.Q(tb))) / s.I;
      if (i === STRIPS >> 1) mid = s;
    }

    /* масса */
    let area = 0,
      girth = 0,
      inertiaWp = 0,
      bMax = 0;
    for (let i = 0; i < STRIPS; i++) {
      area += b[i] * dx;
      girth += 2 * dx;
      inertiaWp += (b[i] ** 3 / 12) * dx;
      bMax = Math.max(bMax, b[i]);
    }
    const perimeter = d.form === 'round' ? Math.PI * L : d.form === 'ship' ? girth * 1.06 : 2 * (L + B);
    const frameSide = Math.min(0.4, 0.8 * Math.max(ts, 0.1)),
      deckT = Math.min(0.12, tb);
    const wood = {
      bottom: area * tb,
      side: perimeter * ts * (H - tb - tr),
      roof: area * tr,
      inner: d.inner * L * ts * (H - tb - tr) * (area / (L * B)),
      frames: (L / (d.frame * c)) * frameSide ** 2 * 2 * (H + (B * area) / (L * B)),
      decks: (d.decks - 1) * area * deckT,
      bulk: d.bulk * B * H * Math.min(0.12, ts),
    };
    const volume = Object.values(wood).reduce((s, v) => s + v, 0);
    const water = (d.tank * d.fill) / 100;
    const deckH = (H - tb - tr) / d.decks;
    const cargoZ = tb + (d.cargoAt === 'low' ? 0.28 : d.cargoAt === 'even' ? 0.45 : 0.68) * (H - tb - tr);
    const loads = [
      { name: 'дерево', m: volume * WOOD, z: 0 },
      { name: 'звери и корм', m: d.cargo * 1000, z: cargoZ },
      { name: 'балласт', m: d.ballast * 1000, z: tb + Math.min(deckH / 2, d.ballast / 1.8 / area / 2) },
      { name: 'вода в ларях', m: water * 1000, z: tb + (Math.min(deckH, 1.2) * d.fill) / 200 + 0.05 },
    ];
    loads[0].z =
      ((wood.bottom * tb) / 2 +
        ((wood.side + wood.inner + wood.frames + wood.bulk + wood.decks) * H) / 2 +
        wood.roof * (H - tr / 2)) /
      volume;
    let ballastNorm = 0;
    const spread = u =>
      d.ballastAt === 'mid'
        ? Math.exp(-((u / 0.3) ** 2))
        : d.ballastAt === 'ends'
          ? Math.exp(-(((Math.abs(u) - 0.9) / 0.25) ** 2))
          : 1;
    for (let i = 0; i < STRIPS; i++) ballastNorm += spread(x[i] / (L / 2)) * b[i] * dx;
    const ballastLine = Float64Array.from(b, (v, i) => (loads[2].m * spread(x[i] / (L / 2)) * v) / ballastNorm);
    const { mass, kg, line } = weigh(loads, b, area, ballastLine);
    /* между шпангоутами доска гнётся сама и чуть отходит от соседней: мм щели на метр напора */
    const span = d.frame * c,
      flex = t => ((5 * rho * Units.g * span ** 4) / ((384 * E_WOOD * t ** 3) / 12)) * 1000 * 0.03;

    /* податливый корпус отчасти следует за волной, и нагрузка на него меньше */
    const kWave = (2 * Math.PI) / L,
      shearLine = nw * kLine + 2 * kDiag;
    const rigid = (H * 0.85) / (1 / (G_WOOD * ts * nw) + 1 / (shearLine * PLANK));
    const relief =
      1 / (1 + ((rho * Units.g * area) / L) * (1 / (E_WOOD * mid.I * kWave ** 4) + 1 / (rigid * kWave ** 2)));

    const skin = 2 * area + perimeter * H;
    const layers = d.pitchOut + d.pitchIn;
    const tol = 0.1 + 0.14 * d.pitchOut + 0.08 * d.pitchIn + (d.cloth === 'yes' ? 0.35 : 0) + joint.tol; // мм
    const seamRow = (H - tb - tr) / 8 / PLANK; // швов в одном поясе развёртки
    const connectors = (seamRow * 8 * (perimeter + d.inner * L) + (2 * area) / PLANK) * perM;

    return {
      d,
      c,
      L,
      B,
      H,
      tb,
      ts,
      tr,
      nw,
      dx,
      x,
      b,
      bMax,
      area,
      inertiaWp,
      rho,
      joint,
      diag,
      perM,
      pegs,
      nEq,
      kLine,
      kDiag,
      butt,
      gb,
      gr,
      rigid,
      relief,
      inertia,
      qRow,
      sigmaK,
      mid,
      wood,
      volume,
      loads,
      mass,
      kg,
      line,
      ballastLine,
      span,
      flexB: flex(tb),
      flexS: flex(ts),
      winH,
      tol,
      layers,
      seamRow,
      skin,
      connectors,
      deckH,
      STRIPS,
      STATIONS,
      ROWS,
      PLANK,
      E_WOOD,
      G_WOOD,
      NET,
      supply: {
        trees: volume / 2,
        beams: volume / 0.5,
        pitch: skin * 0.005 * layers * 1.1,
        labour: volume * 11 + ((connectors * joint.labour) / 10) * 0.5 + skin * layers * 0.06,
        iron: (connectors * joint.iron + (d.diag === 'iron' ? ((2 * L) / 1.1) * H * 1.41 * 0.0029 * 7800 : 0)) / 1000,
      },
    };
  };
  return { build, reload, section, breadth, STRIPS, STATIONS, ROWS };
})();

/* ===== 4. Вода: плавучесть, остойчивость, волна ===== */

const Hydro = (() => {
  const displaced = (h, zk) => {
    // объём при киле на высоте zk (zk < 0 — под водой)
    const depth = Units.clamp(-zk, 0, h.H);
    return depth * h.area;
  };
  const draft = (h, mass = h.mass) => mass / h.rho / h.area;

  /* площадь и плечо подводной части прямоугольника при крене */
  const clipSlab = (b, H, sin, cos, level) => {
    const src = [
      [-b / 2, 0],
      [b / 2, 0],
      [b / 2, H],
      [-b / 2, H],
    ].map(([px, py]) => [px * cos + py * sin, py * cos - px * sin]);
    const out = [];
    for (let i = 0; i < 4; i++) {
      const p = src[i],
        q = src[(i + 1) % 4],
        a = p[1] <= level,
        e = q[1] <= level;
      if (a) out.push(p);
      if (a !== e) {
        const t = (level - p[1]) / (q[1] - p[1]);
        out.push([p[0] + t * (q[0] - p[0]), level]);
      }
    }
    let A = 0,
      M = 0;
    for (let i = 0; i < out.length; i++) {
      const p = out[i],
        q = out[(i + 1) % out.length],
        w = p[0] * q[1] - q[0] * p[1];
      A += w;
      M += (p[0] + q[0]) * w;
    }
    return [Math.abs(A) / 2, A ? M / (3 * A) : 0];
  };
  /* диаграмма остойчивости: плечи через 3 градуса от 0 до 90 */
  const righting = (h, mass = h.mass, kg = h.kg) => {
    const groups = new Map();
    const quant = h.d.form === 'box' ? h.B : h.B / 10;
    for (const v of h.b) {
      const k = Math.max(1, Math.round(v / quant)) * quant;
      groups.set(k, (groups.get(k) || 0) + h.dx);
    }
    const list = [...groups],
      full = list.reduce((s, [b, l]) => s + b * l * h.H, 0);
    const vol = ((mass / h.rho) * full) / (h.area * h.H),
      gz = new Float64Array(31);
    if (vol >= full) return gz;
    for (let n = 1; n <= 30; n++) {
      const a = (n * 3 * Math.PI) / 180,
        sin = Math.sin(a),
        cos = Math.cos(a);
      let lo = -h.B,
        hi = h.B + h.H;
      for (let k = 0; k < 28; k++) {
        const m = (lo + hi) / 2;
        let v = 0;
        for (const [b, l] of list) v += clipSlab(b, h.H, sin, cos, m)[0] * l;
        if (v < vol) lo = m;
        else hi = m;
      }
      let v = 0,
        mo = 0;
      for (const [b, l] of list) {
        const [A, X] = clipSlab(b, h.H, sin, cos, lo);
        v += A * l;
        mo += A * X * l;
      }
      gz[n] = mo / v - kg * sin;
    }
    return gz;
  };
  const still = h => {
    const T = draft(h),
      vol = h.mass / h.rho;
    const bm = h.inertiaWp / vol;
    const d = h.d,
      f = d.fill;
    const tankArea = d.tank > 0 && f > 4 && f < 96 ? Math.min(h.area * 0.6, d.tank / 1.2) : 0;
    const cell = h.B / (h.nw - 1);
    const slosh = (tankArea * cell * cell) / 12 / vol;
    const gm = T / 2 + bm - h.kg - slosh;
    const k = 0.38 * h.B;
    return {
      T,
      freeboard: h.H - T,
      bm,
      gm,
      slosh,
      k,
      period: gm > 0 ? (2 * Math.PI * k) / Math.sqrt(Units.g * gm) : Infinity,
      sinks: T >= h.H,
    };
  };

  const spectrum = d => {
    const maxH = d.waveL / 8,
      H = Math.min(d.waveH, maxH),
      dir = (d.waveDir * Math.PI) / 180;
    const rnd = Rng.make(d.seed * 7919 + 13),
      waves = [];
    const w0 = Math.sqrt((Units.g * 2 * Math.PI) / d.waveL);
    if (d.waveMode === 'swell') {
      waves.push({ a: H / 2, w: w0, e: 0, dir });
    } else {
      const n = 14;
      let sum = 0;
      for (let i = 0; i < n; i++) {
        const w = w0 * (0.6 + (1.5 * (i + 0.2 + 0.6 * rnd())) / n),
          r = w0 / w;
        const sg = w < w0 ? 0.07 : 0.09;
        const S = r ** 5 * Math.exp(-1.25 * r ** 4) * 3.3 ** Math.exp(-((w / w0 - 1) ** 2) / (2 * sg * sg));
        waves.push({
          a: Math.sqrt(S),
          w,
          e: rnd() * 2 * Math.PI,
          dir: Units.clamp(dir + (rnd() - 0.5) * 0.7, -0.3, Math.PI / 2 + 0.3),
        });
        sum += S / 2;
      }
      const scale = H / 4 / Math.sqrt(sum); // значительная высота = 4 среднеквадратичных отклонения
      for (const v of waves) v.a *= scale;
    }
    for (const v of waves) {
      v.k = (v.w * v.w) / Units.g;
      v.kx = v.k * Math.cos(v.dir);
      v.ky = v.k * Math.sin(v.dir);
    }
    return { waves, H, limited: d.waveH > maxH };
  };

  /* корпус, поставленный на неподвижную волну длиной lambda */
  const poised = (h, lambda, height, crest, smith = true) => {
    const N = h.STRIPS,
      k = (2 * Math.PI) / lambda,
      T0 = draft(h);
    const amp = (height / 2) * (smith ? Math.exp((-k * Math.min(T0, h.H)) / 2) : 1) * crest;
    const dep = (T, i) => Units.clamp(T + amp * Math.cos(k * h.x[i]), 0, h.H);
    let lo = 0,
      hi = h.H + height;
    for (let n = 0; n < 50; n++) {
      const T = (lo + hi) / 2;
      let v = 0;
      for (let i = 0; i < N; i++) v += dep(T, i) * h.b[i] * h.dx;
      if (v * h.rho < h.mass) lo = T;
      else hi = T;
    }
    const V = new Float64Array(N + 1),
      M = new Float64Array(N + 1);
    for (let i = 0; i < N; i++) {
      V[i + 1] = V[i] + Units.g * (h.rho * h.b[i] * dep(lo, i) - h.line[i]) * h.dx;
      M[i + 1] = M[i] + ((V[i] + V[i + 1]) / 2) * h.dx;
    }
    return { V, M, T: lo };
  };
  /* наихудшее из «на гребне» и «на впадине» */
  const envelope = (h, d = h.d, smith = true) => {
    const H = Math.min(d.waveH, d.waveL / 8),
      lam = d.waveL / Math.max(0.26, Math.cos((d.waveDir * Math.PI) / 180));
    const factor = d.waveMode === 'storm' ? 1.6 : 1.15; // шторм: отдельные волны выше значительной; зыбь: раскачка
    const a = poised(h, lam, H * factor, 1, smith),
      b = poised(h, lam, H * factor, -1, smith);
    const N = h.STRIPS,
      V = new Float64Array(N + 1),
      M = new Float64Array(N + 1);
    let vm = 0,
      mm = 0;
    for (let i = 0; i <= N; i++) {
      V[i] = h.relief * Math.max(Math.abs(a.V[i]), Math.abs(b.V[i]));
      M[i] = h.relief * Math.max(Math.abs(a.M[i]), Math.abs(b.M[i]));
      vm = Math.max(vm, V[i]);
      mm = Math.max(mm, M[i]);
    }
    return { V, M, vMax: vm, mMax: mm, lam };
  };
  /* всплытие с клетей на уклоне: корма уже на плаву, нос ещё лежит */
  const liftOff = (h, slope = 0.005) => {
    const T = draft(h),
      react = Units.clamp((slope * h.L) / (6 * T), 0, 0.33) * h.mass * Units.g;
    return { react, slip: Seams.worst(h, new Float64Array(h.STRIPS + 1).fill(react)).slip };
  };
  return { draft, displaced, liftOff, righting, still, spectrum, poised, envelope };
})();

/* ===== 5. Швы: сдвиг, смола, щель, течь ===== */

const Seams = (() => {
  const NU = 1e-3;
  /* взаимное смещение поясов, мм. force — на одно соединение, Н */
  const slip = (force, joint, quality = 1) => {
    const r = force / (joint.Fy * quality);
    return (force / (joint.K * quality)) * (1 + r * r * r) * 1000;
  };
  /* расход через метр шва, м³/с: вязкий закон, на широких щелях — закон отверстия */
  const flow = (gapMm, head, thick) => {
    if (gapMm <= 0 || head <= 0) return 0;
    const g = gapMm / 1000;
    const viscous = (g ** 3 * 1000 * Units.g * head) / (12 * NU * thick);
    const orifice = 0.6 * g * Math.sqrt(2 * Units.g * head);
    return (viscous * orifice) / (viscous + orifice);
  };
  /* смещение в худшем шве при заданных перерезывающих силах, стены одинаковы */
  const worst = (h, V, nEq = h.nEq) => {
    const kWall = nEq * h.joint.K,
      share = kWall / (h.nw * kWall + 2 * h.kDiag);
    let best = { slip: 0, force: 0, q: 0, row: 4, strip: 0 };
    for (let i = 0; i < h.STRIPS; i++) {
      const v = (V[i] + V[i + 1]) / 2;
      for (let r = 0; r < h.ROWS; r++) {
        const q = Math.abs(v) * h.qRow[r][i] * share,
          f = q / nEq;
        if (f > best.force) best = { slip: 0, force: f, q, row: r, strip: i };
      }
    }
    best.slip = slip(best.force, h.joint);
    return best;
  };
  /* сколько соединений на локоть нужно, чтобы смола терпела */
  const needed = (h, V) => {
    for (let n = 1; n <= 60; n++) {
      const perM = n / h.c,
        pegs = perM / Math.sqrt(1 + (perM / h.joint.nMax) ** 2);
      if (worst(h, V, pegs + h.nEq - h.pegs).slip <= h.tol) return n;
    }
    return Infinity;
  };
  /* сила, которую корпус держит, не раскрывая швов */
  const capacity = h => {
    const one = new Float64Array(h.STRIPS + 1).fill(1),
      w = worst(h, one);
    let lo = 0,
      hi = 1e9;
    for (let n = 0; n < 50; n++) {
      const m = (lo + hi) / 2;
      if (slip(w.force * m, h.joint) < h.tol) lo = m;
      else hi = m;
    }
    return lo;
  };
  return { slip, flow, worst, needed, capacity };
})();

/* ===== 6. Корпус на волне: подробная модель ===== */

const Sim = (() => {
  const create = h => {
    const d = h.d,
      S = h.STATIONS,
      R = h.ROWS,
      n = 2 * S * R;
    const rnd = Rng.make(d.seed * 104729 + 71);
    const cells = {
      timber: new Float64Array(n),
      work: new Float64Array(n),
      wear: new Float64Array(n),
      pitch: new Float64Array(n).fill(1),
      slip: new Float64Array(n),
      gap: new Float64Array(n),
      leak: new Float64Array(n),
      force: new Float64Array(n),
      peak: new Float64Array(n),
    };
    for (let i = 0; i < n; i++) {
      cells.timber[i] = 0.8 + 0.2 * rnd();
      const flaw = rnd() < (1 - d.work / 100) * 0.35 ? 0.45 : 1; // изредка — честный брак
      cells.work[i] = Units.clamp((d.work / 100 + (rnd() - 0.5) * 0.12) * flaw, 0.25, 1);
    }
    const still = Hydro.still(h),
      N = h.STRIPS;
    const ks = 0.38 * h.B;
    const s = {
      h,
      cells,
      still,
      spec: Hydro.spectrum(d),
      t: 0,
      slow: 0,
      zk: -Math.min(still.T, h.H),
      vz: 0,
      trim: 0,
      vt: 0,
      roll: 0,
      vr: 0,
      wave: new Float64Array(N),
      depth: new Float64Array(N).fill(Math.min(still.T, h.H)),
      V: new Float64Array(N + 1),
      M: new Float64Array(N + 1),
      Tq: new Float64Array(N + 1),
      bend: new Float64Array(N + 1),
      vEnv: new Float64Array(N + 1),
      mEnv: new Float64Array(N + 1),
      flood: new Float64Array(d.bulk + 1),
      innerWear: new Float64Array(S * R),
      leakIn: 0,
      taken: 0,
      bailed: 0,
      gz: Hydro.righting(h),
      gzMass: h.mass,
      lost: [],
      breach: -1,
      ks,
      sag: 0,
      acc: 0,
      slipMax: 0,
      sigma: 0,
      angle: 0,
      event: null,
      broken: -1,
      kink: 0,
      log: [],
    };
    if (still.sinks) s.event = 'sunk';
    else if (still.gm < 0) s.roll = 0.02;
    return s;
  };

  const gzAt = (s, a) => {
    const u = Math.min((Math.abs(a) * 180) / Math.PI / 3, 29.999),
      i = Math.floor(u),
      f = u - i;
    return Math.sign(a) * (s.gz[i] * (1 - f) + s.gz[i + 1] * f);
  };
  const floodMass = s => {
    let v = 0;
    for (const f of s.flood) v += f;
    return v * s.h.rho;
  };
  const compAt = (s, i) => Math.min(s.flood.length - 1, Math.floor(((i + 0.5) / s.h.STRIPS) * s.flood.length));

  const mark = (s, event, text) => {
    if (!s.log.some(l => l.event === event)) s.log.push({ event, at: s.slow, text });
  };

  const step = (s, dt, rate) => {
    const h = s.h,
      N = h.STRIPS,
      g = Units.g,
      rho = h.rho,
      dx = h.dx;
    s.t += dt;
    s.slow += dt * rate;
    const ramp = Math.min(1, s.t / 8);
    const T = Units.clamp(-s.zk, 0.01, h.H);

    /* поверхность воды по длине и средний поперечный уклон */
    const slopeY = s.slope || (s.slope = new Float64Array(N));
    s.wave.fill(0);
    slopeY.fill(0);
    for (const w of s.spec.waves) {
      const a = w.a * ramp,
        damp = Math.exp((-w.k * T) / 2),
        u = (w.ky * h.B) / 2;
      const avg = Math.abs(u) < 0.05 ? 1 : Math.sin(u) / u;
      const avgS = Math.abs(u) < 0.05 ? 1 : (3 * (Math.sin(u) - u * Math.cos(u))) / u ** 3;
      const ph = w.w * s.t + w.e;
      for (let i = 0; i < N; i++) {
        const p = w.kx * h.x[i] - ph;
        s.wave[i] += a * damp * avg * Math.cos(p);
        slopeY[i] -= a * damp * avgS * w.ky * Math.sin(p);
      }
    }

    /* силы по полосам */
    let F = 0,
      Mo = 0,
      a11 = 0,
      a12 = 0,
      a22 = 0,
      heelW = 0,
      heelS = 0;
    const load = s.load || (s.load = new Float64Array(N)),
      inert = s.inert || (s.inert = new Float64Array(N));
    const total = h.mass + floodMass(s),
      comps = s.flood.length,
      compStrips = N / comps;
    for (let i = 0; i < N; i++) {
      const raw = s.wave[i] - s.zk - h.x[i] * s.trim,
        dep = Units.clamp(raw, 0, h.H),
        was = s.depth[i];
      const rise = (dep - was) / dt;
      const mBody = h.line[i] + (s.flood[compAt(s, i)] * rho) / (compStrips * dx);
      const full = ((rho * Math.PI) / 8) * h.b[i] ** 2,
        ramped = Math.min(1, dep / (0.07 * h.b[i])),
        mAdd = full * ramped;
      const crit = 0.6 * Math.sqrt(rho * g * h.b[i] * (mBody + full)); // 30 % критического затухания
      const v = s.vz + h.x[i] * s.vt;
      let f = rho * g * h.b[i] * dep - mBody * g - crit * ramped * v;
      if (ramped < 1 && rise > 0 && dep > 0)
        f += Math.min((full / (0.07 * h.b[i])) * rise * rise, 6 * rho * g * h.b[i]); // удар днищем
      s.depth[i] = dep;
      load[i] = f;
      inert[i] = mBody + mAdd;
      F += f * dx;
      Mo += f * h.x[i] * dx;
      a11 += inert[i] * dx;
      a12 += inert[i] * h.x[i] * dx;
      a22 += inert[i] * h.x[i] ** 2 * dx;
      heelW += h.b[i] ** 3;
      heelS += h.b[i] ** 3 * slopeY[i];
    }
    const det = a11 * a22 - a12 * a12;
    const az = (F * a22 - Mo * a12) / det,
      at = (Mo * a11 - F * a12) / det;
    s.vz += az * dt;
    s.vt += at * dt;
    s.zk += s.vz * dt;
    s.trim += s.vt * dt;
    s.trim = Units.clamp(s.trim, -0.5, 0.5);

    /* эпюры: концы замыкаются сами, потому что нагрузка уравновешена инерцией */
    const heel = heelS / heelW;
    s.heel = heel;
    for (let i = 0; i < N; i++) {
      s.V[i + 1] = s.V[i] + (load[i] - inert[i] * (az + at * h.x[i])) * dx;
      s.M[i + 1] = s.M[i] + ((s.V[i] + s.V[i + 1]) / 2) * dx;
      s.Tq[i + 1] = s.Tq[i] + ((rho * g * h.b[i] ** 3) / 12) * (slopeY[i] - heel) * dx;
    }
    for (let i = 0; i <= N; i++) {
      s.V[i] *= h.relief;
      s.M[i] *= h.relief;
    }
    s.closure = Math.max(Math.abs(s.V[N]), Math.abs(s.M[N]) / h.L);

    /* бортовая качка */
    const fm = floodMass(s),
      layer = fm / rho / (h.area * h.NET);
    const free =
      fm > 0 ? ((h.inertiaWp * rho) / total / (h.nw - 1) ** 2) * Math.min(1, layer / ((0.0875 * h.B) / 2)) : 0;
    const rel = s.roll - heel;
    const moment = -total * g * (gzAt(s, rel) - (free + s.still.slosh) * Math.sin(rel));
    const ixx = total * s.ks ** 2 * 1.15;
    const wr = Math.sqrt(Math.max(0.02, g * Math.abs(s.still.gm)) / (s.ks ** 2 * 1.15));
    const ar = moment / ixx - 2 * 0.07 * wr * s.vr - 0.35 * s.vr * Math.abs(s.vr);
    s.vr += ar * dt;
    s.roll = Units.clamp(s.roll + s.vr * dt, -2.2, 2.2);
    s.gzClock = (s.gzClock || 0) + dt;
    if (s.gzClock > 2 && Math.abs(total - s.gzMass) > 0.04 * h.mass) {
      s.gzClock = 0;
      s.gzMass = total;
      const kg = (h.mass * h.kg + fm * (h.tb + layer / 2)) / total;
      s.gz = Hydro.righting(h, total, kg);
    }

    const acc = (Math.abs(az) + Math.abs(ar) * h.B * 0.45 + Math.abs(at) * h.L * 0.25) / g;
    const fade = Math.exp(-dt / 40);
    s.acc = Math.max(acc, s.acc * fade);
    s.angle = Math.max(Math.abs(s.roll), s.angle * fade);

    fatigue(s, dt, rate, fade);
    deflect(s);

    if (!s.event && rate > 0) {
      if (Math.abs(s.roll) > 1.25) {
        s.event = 'capsized';
        mark(s, 'capsized', 'Опрокинулся.');
      } else if (s.broken >= 0) {
        s.event = 'broken';
        mark(s, 'broken', 'Корпус разошёлся в ' + (s.broken + 1) + '-м сечении из ' + h.STATIONS + '.');
      } else if (total / rho / h.area > h.H * 0.97) {
        s.event = 'sunk';
        mark(s, 'sunk', 'Вода дошла до крыши.');
      }
    } else if (s.event === 'broken' && total / rho / h.area > h.H * 0.97) mark(s, 'sunk', 'Вода дошла до крыши.');
  };

  /* износ, смола, щели, течь; rate — во сколько раз медленное время быстрее волны */
  const fatigue = (s, dt, rate, fade) => {
    const h = s.h,
      c = s.cells,
      S = h.STATIONS,
      R = h.ROWS,
      per = h.STRIPS / S,
      N = h.STRIPS,
      hours = (dt * rate) / 3600;
    const inner = h.nw - 2,
      layered = h.layers > 0 ? 1 : 0;
    const dxS = h.L / S,
      hStrake = (h.H - h.tb - h.tr) / 8;
    let leak = 0,
      slipMax = 0,
      sigma = 0;
    for (let i = 0; i <= N; i++) {
      s.vEnv[i] = Math.max(Math.abs(s.V[i]), s.vEnv[i] * fade);
      s.mEnv[i] = Math.max(Math.abs(s.M[i]), s.mEnv[i] * fade);
    }
    const compVol = s.flood.length,
      torn = () => s.lost.filter(k => k !== s.given); // отданный заранее отсек заложен как следует и корпус не ослабляет
    for (let st = 0; st < S; st++) {
      const i = Math.floor((st + 0.5) * per),
        V = (s.V[i] + s.V[i + 1]) / 2,
        qt = (s.Tq[i] + s.Tq[i + 1]) / 2 / (2 * h.b[i] * h.H);
      sigma = Math.max(sigma, Math.abs(s.M[i]) * h.sigmaK[i]);
      let open = 0;
      for (let r = 0; r < R; r++) {
        const ip = st * R + r,
          is = S * R + ip,
          iw = ip;
        const qp = (c.timber[ip] * (0.4 + 0.6 * c.work[ip])) / (1 + 4 * c.wear[ip]),
          qs = (c.timber[is] * (0.4 + 0.6 * c.work[is])) / (1 + 4 * c.wear[is]);
        const qi = 0.85 / (1 + 4 * s.innerWear[iw]),
          kd = r ? h.kDiag : 0;
        const sum = h.kLine * (qp + qs + inner * qi) + 2 * kd;
        const q = V * h.qRow[r][i];
        for (let side = 0; side < 2; side++) {
          const id = side ? is : ip,
            ql = side ? qs : qp;
          const f = Math.abs((q * h.kLine * ql) / sum + (side ? -qt : qt)) / h.nEq;
          const sl = Math.min(60, Seams.slip(f, h.joint, ql));
          c.force[id] = Math.max(f, c.force[id] * fade);
          c.slip[id] = Math.max(sl, c.slip[id] * fade);
          c.peak[id] = Math.max(c.peak[id], sl);
          const over = sl / h.tol - 1;
          if (over > 0) c.pitch[id] = Math.max(0, c.pitch[id] - (Math.min(over, 6) ** 1.5 * hours) / 6);
          c.wear[id] = Math.min(8, c.wear[id] + (Math.min((f / (h.joint.Fy * ql)) ** 4, 400) * hours) / 200);
          const p = c.pitch[id] * layered;
          c.gap[id] =
            (0.012 + 0.05 * (1 - c.work[id])) * (1 - 0.5 * p) +
            0.1 * (1 - p) +
            0.05 * Math.max(0, c.slip[id] - h.tol) +
            (s.broken === st || s.breach === st ? 15 : 0) +
            (r ? h.flexS : h.flexB) * Math.max(0, s.depth[i] - (r ? h.tb + hStrake * (r - 0.5) : 0));
          /* напор снаружи минус вода внутри */
          const z = r ? h.tb + hStrake * (r - 0.5) : 0,
            comp = Math.min(compVol - 1, Math.floor(((st + 0.5) / S) * compVol));
          const inside = s.flood[comp] / ((h.area / compVol) * h.NET);
          const outer = s.depth[i] - z,
            head = outer - Math.max(0, inside - z);
          const len = r ? h.seamRow * dxS : (h.b[i] / 2 / h.PLANK) * dxS;
          const fl = head > 0 ? Seams.flow(c.gap[id], head, r ? h.ts : h.tb) * len : 0;
          c.leak[id] += (fl - c.leak[id]) * Math.min(1, dt / 3);
          leak += fl;
          s.flood[comp] += fl * dt * rate;
          slipMax = Math.max(slipMax, sl);
          if (r > 2 && r < 7 && sl > (h.joint.limit || 10)) open++;
        }
        const fi = (Math.abs(q) * h.kLine * qi) / sum / h.nEq;
        if (inner)
          s.innerWear[iw] = Math.min(8, s.innerWear[iw] + (Math.min((fi / (h.joint.Fy * qi)) ** 4, 400) * hours) / 200);
      }
      const own = Math.min(compVol - 1, Math.floor(((st + 0.5) / S) * compVol));
      if (s.broken < 0 && rate > 0 && !s.lost.includes(own)) {
        /* переборки спасают один раз: разошёлся отсек, остальные держат */
        if (
          Math.abs(s.M[i]) * h.sigmaK[i] > 28e6 ||
          (open >= 7 && (compVol < 3 || torn().some(k => Math.abs(k - own) < 2)))
        )
          s.broken = st; // соседние отсеки — уже перелом
        else if (open >= 7 && torn().length) {
          s.breach = st;
          s.event = s.event || 'sunk';
        } // второй отсек вдали от первого: спина цела, но всплыть нечем
        else if (open >= 7) {
          s.lost.push(own);
          s.breach = st;
          mark(s, 'breach', 'Разошёлся отсек ' + (own + 1) + ' из ' + compVol + '. Переборки держат.');
        }
      }
    }
    if (h.d.door === 'no') {
      // дверь в борту: полоса у ватерлинии
      const fl = Seams.flow(0.35, Math.max(0, s.depth[N >> 1] - h.H * 0.12), h.ts) * 14;
      leak += fl;
      s.flood[Math.floor(s.flood.length / 2)] += fl * dt * rate;
      s.doorLeak = fl;
    }
    if (s.broken >= 0) s.kink = Math.min(0.12, s.kink + dt * 0.02);
    /* черпают там, где воды больше */
    let budget = (h.d.bail / 3600) * dt * rate,
      most = -1;
    for (let k = 0; k < s.flood.length; k++)
      if (!s.lost.includes(k) && (most < 0 || s.flood[k] > s.flood[most])) most = k;
    const took = most < 0 ? 0 : Math.min(budget, s.flood[most]);
    if (most >= 0) s.flood[most] -= took;
    s.bailed += took;
    s.taken += leak * dt * rate;
    s.leakIn += (leak * 3600 - s.leakIn) * Math.min(1, dt / 6);
    s.slipMax = Math.max(slipMax, s.slipMax * fade);
    s.sigma = Math.max(sigma, s.sigma * fade);
    if (s.slipMax > h.tol) mark(s, 'slip', 'Пояса поползли, смола начала рваться.');
    if (s.leakIn > h.d.bail && s.t > 12) mark(s, 'behind', 'Воды приходит больше, чем вычерпывают.');
  };

  /* прогиб: изгиб плюс сдвиг по податливым швам */
  const deflect = s => {
    const h = s.h,
      N = h.STRIPS,
      rigid = h.rigid;
    let rot = 0,
      w = 0;
    s.bend[0] = 0;
    for (let i = 0; i < N; i++) {
      rot += ((s.M[i] + s.M[i + 1]) / 2 / (h.E_WOOD * h.inertia[i])) * h.dx;
      w += rot * h.dx - ((s.V[i] + s.V[i + 1]) / 2 / rigid) * h.dx;
      s.bend[i + 1] = w;
    }
    let lo = 0,
      hi = 0;
    for (let i = 0; i <= N; i++) {
      s.bend[i] -= (w * i) / N;
      lo = Math.min(lo, s.bend[i]);
      hi = Math.max(hi, s.bend[i]);
    }
    s.sag = Math.abs(hi) > Math.abs(lo) ? hi : lo;
  };
  const run = (h, hours, rate = 1800, dt = 1 / 30) => {
    const s = create(h),
      n = Math.ceil((hours * 3600) / rate / dt);
    for (let i = 0; i < n && !(s.event && s.log.some(l => l.event === 'sunk')); i++) step(s, dt, rate);
    return s;
  };
  return { create, step, run, floodMass, fatigue };
})();

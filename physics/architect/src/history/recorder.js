// Ряды для графиков. Записываются такты, кратные шагу прореживания, поэтому ряд не зависит от частоты кадров.
import { detect } from '../roles/detect.js';
import { elements, hostOrbit } from '../systems/orbit.js';
import { knownPotential, knownSubsteps } from '../core/step.js';
import { luminosity } from '../laws/stellar.js';
import { bodyOf, quantities, timeOf } from '../core/world.js';
import { norm, sub } from '../core/vec.js';
import { aliveIn, population } from '../systems/life.js';
import { sameAsBefore } from '../systems/minds.js';
import { measures } from '../core/cosmos.js';
import { netMeasures } from '../paradigms/index.js';
import { NET_METRICS } from './metrics-net.js';

const CAPACITY = 2048,
  TAIL = 1500,
  TAIL_STRIDE = 4,
  MAX_TRACKED = 24;
/** span — наименьший размах шкалы графика: иначе ошибка счёта рисуется как событие. */
export const METRICS = {
  distance: { label: 'Расстояние', unit: 'L', span: 0.02 },
  e: { label: 'Эксцентриситет', unit: '', span: 0.02 },
  speed: { label: 'Относительная скорость', unit: 'L/T', span: 0.02 },
  orbitEnergy: { label: 'Удельная энергия орбиты', unit: 'L²/T²', span: 0.02 },
  period: { label: 'Период орбиты', unit: 'T', span: 0 },
  drift: { label: 'Дрейф энергии', unit: 'доля', span: 0 },
  driftP: { label: 'Дрейф импульса', unit: 'M·L/T', span: 0, whole: true },
  substeps: { label: 'Подшагов в такте', unit: '', span: 1, whole: true },
  rollbacks: { label: 'Откатов такта', unit: '', span: 1, whole: true },
  remnants: { label: 'Остатков звёзд', unit: '', span: 1, whole: true },
  // величины выбранного тела: own — ключ в s.own[id]
  temperature: { label: 'Температура планеты', unit: 'K', span: 2, own: 'T' },
  spread: { label: 'Разница полушарий', unit: 'K', span: 2, own: 'S' },
  flux: { label: 'Поток света', unit: 'L☉/(4π·L²)', span: 0, own: 'F' },
  luminosity: { label: 'Светимость', unit: 'L☉', span: 0, own: 'L' },
  fuel: { label: 'Запас топлива', unit: 'M', span: 0, own: 'Q' },
  mass: { label: 'Масса тела', unit: 'M', span: 0, own: 'M' },
  gas: { label: 'Масса газа', unit: 'M', span: 0, own: 'G' },
  population: { label: 'Численность жизни', unit: 'особей', span: 1, own: 'P' },
  lines: { label: 'Активные линии', unit: '', span: 1, own: 'N' },
  diversity: { label: 'Разнообразие линий', unit: 'равных линий', span: 0.1, own: 'V' },
  births: { label: 'Рождений с начала', unit: 'особей', span: 1, own: 'B' },
  vanished: { label: 'Исчезло линий', unit: '', span: 1, own: 'X' },
  lifeEnergy: { label: 'Доступная энергия среды', unit: 'энергии', span: 0, own: 'E' },
  waste: { label: 'Отходы', unit: 'сырья', span: 0, own: 'W' },
  people: { label: 'Людей на планете', unit: 'человек', span: 1, own: 'H' },
  axis: { label: 'Большая полуось орбиты', unit: 'L', span: 0, own: 'A' },
  // величины обществ и субъектов: относятся ко всему миру
  records: { label: 'Записей сделано: измерения и прогнозы', unit: '', span: 1, whole: true },
  claimsTested: { label: 'Подтверждённых гипотез', unit: '', span: 1, whole: true },
  claimsRefuted: { label: 'Опровергнутых гипотез', unit: '', span: 1, whole: true },
  claimsOpen: { label: 'Гипотез на проверке', unit: '', span: 1, whole: true },
  missPrediction: { label: 'Ошибка предсказаний', unit: 'доля', span: 0.01, whole: true },
  knowledgeDelay: { label: 'Задержка сведений', unit: 'T', span: 0, whole: true },
  handActs: { label: 'Вмешательств автора', unit: '', span: 1, whole: true },
  handSpent: { label: 'Потрачено запаса', unit: '', span: 1, whole: true },
  handEnergy: { label: 'Энергия, внесённая извне', unit: 'M·L²/T²', span: 0, whole: true },
  handTrace: { label: 'Заметность следа', unit: 'σ', span: 1, whole: true },
  subjects: { label: 'Субъектов', unit: '', span: 1, whole: true },
  sameBody: { label: 'Тех же по носителям', unit: '', span: 1, whole: true },
  sameCause: { label: 'Тех же по процессу', unit: '', span: 1, whole: true },
  sameMemory: { label: 'Тех же по памяти', unit: '', span: 1, whole: true },
  mindChanges: { label: 'Слияний и распадов', unit: '', span: 1, whole: true },
  mindMerges: { label: 'Слияний субъектов', unit: '', span: 1, whole: true },
  mindParts: { label: 'Распадов субъектов', unit: '', span: 1, whole: true },
  nestTime: { label: 'Время дочернего мира', unit: 'T', span: 0, whole: true },
  nestEnergy: { label: 'Запас хоста', unit: 'энергии', span: 0, whole: true },
  nestPaid: { label: 'Потрачено на вложенный мир', unit: 'энергии', span: 0, whole: true },
  nestFlow: { label: 'Оплаченная доля темпа', unit: 'доля', span: 0.01, whole: true },
  formsAlive: { label: 'Форм на других носителях', unit: '', span: 1, whole: true },
  formsOrder: { label: 'Средний порядок форм', unit: 'доля', span: 0.01, whole: true },
  formsCharge: { label: 'Запас форм', unit: 'заряда', span: 0, whole: true },
  gauge: { label: 'Прибор из файла', unit: '', span: 0, whole: true },
  ...NET_METRICS,
  // величины космоса: есть только у космологического профиля
  braneGap: { label: 'Расстояние между слоями', unit: 'L', span: 0, cosmic: true },
  braneA: { label: 'Запас слоя A', unit: 'M', span: 0.01, cosmic: true },
  braneB: { label: 'Запас слоя B', unit: 'M', span: 0.01, cosmic: true },
  braneTouches: { label: 'Касаний слоёв', unit: '', span: 1, cosmic: true },
  quantumState: { label: 'Состояние геометрии', unit: 'номер', span: 1, cosmic: true },
  quantumSpread: { label: 'Разброс ансамбля геометрий', unit: 'доля', span: 0.01, cosmic: true },
  quantumJumps: { label: 'Переходов геометрии', unit: '', span: 1, cosmic: true },
  lnScale: { label: 'Логарифм масштаба ln a', unit: '', span: 0.1, cosmic: true },
  hubble: { label: 'Темп расширения H', unit: '1/T', span: 0, cosmic: true },
  shareM: { label: 'Доля вещества', unit: 'доля', span: 0.01, cosmic: true },
  shareR: { label: 'Доля излучения', unit: 'доля', span: 0.01, cosmic: true },
  shareL: { label: 'Доля Λ', unit: 'доля', span: 0.01, cosmic: true },
  separation: { label: 'Расстояние между областями или метками', unit: 'L', span: 0, cosmic: true },
  density: { label: 'Средняя плотность', unit: 'M/L³', span: 0, cosmic: true },
  background: { label: 'Температура фона', unit: 'K', span: 0, cosmic: true },
  comoving: { label: 'Вещество в сопутствующем объёме', unit: 'M', span: 0, cosmic: true },
  contrast: { label: 'Плотность: наибольшая к средней', unit: '', span: 0.1, cosmic: true },
  entropy: { label: 'Энтропия распределения', unit: '', span: 0.01, cosmic: true },
  haloes: { label: 'Число гало', unit: '', span: 1, cosmic: true },
  starsBorn: { label: 'Родилось звёзд', unit: '', span: 1, cosmic: true },
  planetMass: { label: 'Масса планет', unit: 'M', span: 0, cosmic: true },
  bound: { label: 'Доля связанного вещества', unit: 'доля', span: 0.01, cosmic: true },
};

/**
 * Паспорт каждой величины: agg — как отсчёты сводятся в одно число для таблицы и серии, every — когда снимается,
 * access — кто её видит. Закрытой роли ряды мира не выдаются вовсе: у неё свои записи и измерения.
 */
export const EVERY = 'после каждого события и не реже раза в несколько тактов; чем длиннее ряд, тем он реже';
for (const [k, m] of Object.entries(METRICS)) METRICS[k] = { agg: 'last', every: EVERY, access: 'open', ...m };
/** Пара, за которой следят графики: из задания, иначе два самых тяжёлых тела. */
export function watchedPair(w) {
  const t = [...w.tasks].reverse().find(x => x.args?.primary);
  if (t && bodyOf(w, t.args.primary) && bodyOf(w, t.args.secondary)) return [t.args.primary, t.args.secondary];
  const top = [...w.entities].sort((a, b) => b.m - a.m || (a.id < b.id ? -1 : 1)).slice(0, 2);
  return top.length === 2 && top[0].m > 0 ? top.map(b => b.id) : null;
}

/** Значение величины в отсчёте: общей или относящейся к телу. */
export const valueOf = (s, metric, body) => {
  const m = METRICS[metric];
  return m.own ? (s.own?.[body]?.[m.own] ?? null) : (s[metric] ?? null);
};

/** Отклонение от опорных значений законов сохранения за вычетом внесённого извне. */
export function drift(w) {
  const q = quantities(w, knownPotential(w)),
    ref = w.reference,
    ext = w.ledger.external,
    e0 = ref.external;
  const back = (a, b, c, d) => norm(sub(sub(a, b), sub(c, d)));
  const scaleE = Math.max(Math.abs(ref.energy), ref.scale * 1e-3, 1e-12);
  return {
    ...q,
    energyError: (q.energy - ref.energy - (ext.energy - e0.energy) - (w.ledger.exchange - ref.exchange)) / scaleE,
    momentumError: back(q.momentum, ref.momentum, ext.momentum, e0.momentum),
    angularError: back(q.angular, ref.angular, ext.angular, e0.angular),
  };
}

/** Тела, за которыми ведутся следы и ряды: все, у кого есть масса, но не больше предела. */
const tracked = w => {
  const list = w.entities.filter(b => b.m > 0);
  return list.length <= MAX_TRACKED
    ? list
    : [...list].sort((a, b) => b.m - a.m || (a.id < b.id ? -1 : 1)).slice(0, MAX_TRACKED);
};
/** Положения тел для следов на сцене: {id: [x, y, z]}. Без массивных тел — первые трассеры. */
const places = w =>
  Object.fromEntries((w.entities.length <= MAX_TRACKED ? w.entities : tracked(w)).map(b => [b.id, b.x]));
function own(w) {
  const out = {};
  for (const b of tracked(w)) {
    const s = { M: b.m },
      L = luminosity(b, w.params);
    if (L > 0) s.L = L;
    if (b.climate && w.params.climate === 'on') {
      s.T = (b.climate.north + b.climate.south) / 2;
      s.S = b.climate.north - b.climate.south;
      s.F = b.climate.flux;
    }
    if (w.entities.length <= 16) {
      const way = hostOrbit(w.entities, b, w.params.G);
      if (way) s.A = way.axis;
    } // меняется только от возмущений: у одинокой пары постоянна
    if (b.star) s.Q = b.star.fuel;
    if (b.galaxy || b.quasar) s.G = (b.galaxy ?? b.quasar).gas;
    const h = w.life?.list.find(q => q.body === b.id);
    if (h) {
      const n = h.lines.map(aliveIn),
        all = population(h);
      Object.assign(s, {
        P: all,
        N: n.filter(x => x > 0).length,
        V: all ? Math.exp(-n.reduce((q, x) => (x ? q + (x / all) * Math.log(x / all) : q), 0)) : 0,
        B: h.births,
        X: h.gone,
        E: h.cells.reduce((q, c) => q + c.energy, 0),
        W: h.cells.reduce((q, c) => q + c.waste, 0),
      });
    }
    if (w.society && b.climate) s.H = w.society.groups.reduce((q, g) => (g.body === b.id ? q + g.people : q), 0);
    out[b.id] = s;
  }
  return out;
}

/** Численная устойчивость счёта. */
const REMNANTS = new Set(['whitedwarf', 'neutronstar', 'blackhole']);
function steady(w) {
  const d = drift(w);
  return {
    drift: d.energyError,
    driftP: d.momentumError,
    substeps: knownSubsteps(w),
    rollbacks: w.halted ? 1 : 0,
    remnants: w.params.evolution === 'on' ? w.entities.filter(b => REMNANTS.has(b.kind)).length : null,
  };
}
export function measure(w) {
  if (w.net)
    return {
      tick: w.tick,
      t: timeOf(w),
      distance: null,
      e: null,
      speed: null,
      orbitEnergy: null,
      drift: null,
      at: {},
      own: {},
      ...netMeasures(w),
    };
  if (w.cosmos)
    return {
      tick: w.tick,
      t: timeOf(w),
      distance: null,
      e: null,
      speed: null,
      orbitEnergy: null,
      drift: null,
      at: {},
      own: {},
      ...measures(w),
      dom: Object.fromEntries(w.cosmos.domains.map(d => [d.id, measure(d.world)])),
    };
  const s = {
    tick: w.tick,
    t: timeOf(w),
    distance: null,
    e: null,
    speed: null,
    orbitEnergy: null,
    ...steady(w),
    at: places(w),
    own: own(w),
  };
  const pair = watchedPair(w);
  if (pair) {
    const a = bodyOf(w, pair[0]),
      b = bodyOf(w, pair[1]),
      el = elements(a, b, w.params.G);
    Object.assign(s, {
      distance: el.distance,
      e: Number.isFinite(el.e) ? el.e : null,
      speed: el.speed,
      orbitEnergy: el.energy,
      period: el.bound && Number.isFinite(el.period) ? el.period : null,
    });
  }
  if (w.society) {
    const claims = w.society.groups.flatMap(g => g.hypotheses),
      miss = claims.map(c => c.last).filter(x => x !== null),
      late = w.society.groups
        .flatMap(g => g.archive.slice(-40))
        .filter(r => r.topic !== 'end' && r.topic !== 'claim')
        .map(r => r.received - r.event);
    const mean = a => (a.length ? a.reduce((q, x) => q + x, 0) / a.length : null);
    Object.assign(s, {
      records: w.society.counters.record,
      claimsTested: claims.filter(c => c.status === 'confirmed').length,
      claimsRefuted: claims.filter(c => c.status === 'refuted').length,
      claimsOpen: claims.filter(c => c.status === 'open').length,
      missPrediction: mean(miss),
      knowledgeDelay: mean(late),
    });
  }
  // действия автора (§12.4): только там, где их считают или где они что-то внесли
  if (w.party.acts !== undefined || w.party.role === 'demiurge')
    Object.assign(s, {
      handActs: w.party.acts ?? 0,
      ...(w.party.budget !== undefined ? { handSpent: w.party.spent ?? 0 } : {}),
    });
  if (w.ledger.external.energy !== 0 || w.party.role === 'demiurge') s.handEnergy = w.ledger.external.energy;
  if (w.society && w.params.orbitSurvey === 'on') s.handTrace = detect(w.society).sigma;
  // вложенный мир — самый длинный из живых; его часы — собственные
  if (w.nested) {
    const q = w.nested.sims.filter(x => x.world).sort((a, b) => b.ticks - a.ticks || (a.id < b.id ? -1 : 1))[0],
      host = q && w.society?.groups.find(g => g.id === q.host);
    Object.assign(s, {
      nestTime: q ? timeOf(q.world) : null,
      nestEnergy: host?.energy ?? null,
      nestPaid: w.nested.sims.reduce((a, x) => a + x.paid, 0),
      nestFlow: q?.flow ?? null,
    });
  }
  if (w.exotic) {
    const l = w.exotic.list;
    Object.assign(s, {
      formsAlive: l.length,
      formsOrder: l.length ? l.reduce((a, f) => a + f.order, 0) / l.length : 0,
      formsCharge: l.reduce((a, f) => a + f.charge, 0),
    });
  }
  if (w.gauges?.length) {
    const g = w.gauges[0];
    s.gauge = g.log[g.log.length - 1]?.value ?? null;
  }
  if (w.nested) {
    const live = w.nested.sims.filter(q => q.world);
    if (live.length) s.dom = Object.fromEntries(live.map(q => [q.id, measure(q.world)]));
  }
  if (w.minds) {
    const r = w.minds.subjects.map(q => sameAsBefore(q, w.minds.past));
    Object.assign(s, {
      subjects: r.length,
      sameBody: r.filter(q => q.body).length,
      sameCause: r.filter(q => q.cause).length,
      sameMemory: r.filter(q => q.memory).length,
      mindChanges: w.minds.past.filter(q => q.why === 'распад' || q.why === 'объединение').length,
      mindMerges: w.minds.past.filter(q => q.why === 'объединение').length,
      mindParts: w.minds.past.filter(q => q.why === 'распад').length,
    });
  }
  return s;
}

/** Следы внутри областей. */
const inner = w => {
  const list = w.cosmos?.domains ?? w.nested?.sims.filter(q => q.world) ?? [];
  return list.length
    ? { dom: Object.fromEntries(list.map(d => [d.id, { at: places(d.world), ...inner(d.world) }])) }
    : {};
};
/** Ряд одной области или вложенного мира (путь через /): те же отсчёты, её величины; время остаётся общим. */
const within = (s, path) => path.split('/').reduce((x, k) => x?.dom?.[k], s);
export const seriesIn = (list, path) =>
  list.filter(s => within(s, path)).map(s => ({ ...within(s, path), tick: s.tick, t: s.t }));

/**
 * Два ряда: list — вся история с растущим прореживанием (графики), tail — последние такты подробно (следы).
 */
export function createRecorder(root) {
  let stride = TAIL_STRIDE,
    list = [measure(root)],
    tail = [{ tick: root.tick, t: timeOf(root), at: list[0].at, ...inner(root) }];
  const put = (arr, s) => {
    if (arr.length && arr[arr.length - 1].tick === s.tick) arr.pop();
    arr.push(s);
  };
  return {
    sample(w, force = false) {
      if (!force && w.tick % TAIL_STRIDE) return;
      if (force || w.tick % stride === 0) {
        put(list, measure(w));
        if (list.length > CAPACITY) {
          stride *= 2;
          list = list.filter((s, i) => i === 0 || s.tick % stride === 0);
        }
      }
      put(tail, { tick: w.tick, t: timeOf(w), at: places(w), ...inner(w) });
      if (tail.length > TAIL * 1.25) tail = tail.slice(-TAIL);
    },
    list: () => list,
    /** Добавка к тому, что у интерфейса уже есть: have = {stride, tick} или ничего. */
    since(have) {
      const full = !have || have.stride !== stride;
      const from = have?.tick ?? -1;
      return {
        stride,
        full,
        list: full ? list : list.filter(s => s.tick >= from),
        tail: full ? tail : tail.filter(s => s.tick >= from),
      };
    },
  };
}

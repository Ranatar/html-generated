// Жизнь (§9.1–9.2): популяции в ячейках среды. Численности целые, вещество планеты не появляется и не исчезает,
// свет приходит и тратится по счёту. Все заявки экологического шага считаются по общему снимку, поэтому порядок линий не важен.
import { COEFFICIENTS } from '../laws/coefficients.js';
import { uniform2, hazard } from '../core/philox.js';
import { cmpId } from '../core/ids.js';

export const LIFE_RULES = { 'life.cells': 1, 'life.origin': 1, 'life.line': 1 };
export const LIFE_LIMITS = { lines: 24, people: 1e9, habitats: 64 };
/** Роли в обмене: кто за счёт чего живёт. */
export const GUILDS = {
  producer: { label: 'светоядные', text: 'Живут светом, строят тело из сырья и оставляют отходы.' },
  decomposer: { label: 'разлагатели', text: 'Живут отходами и возвращают сырьё: остальным это выгодно.' },
  consumer: { label: 'хищники', text: 'Живут чужими особями.' },
  parasite: { label: 'паразиты', text: 'Забирают часть энергии, которую хозяева получили на размножение.' },
};
export const CELLS = [
  ['north', 'sea'],
  ['north', 'land'],
  ['south', 'sea'],
  ['south', 'land'],
];
export const CELL_NAMES = ['север, вода', 'север, суша', 'юг, вода', 'юг, суша'];
/** Признаки линии: [название, единица, нижняя граница, верхняя граница, значение первой жизни]. */
export const TRAITS = {
  tOpt: ['Лучшая температура', 'K', 1, 5000, 290],
  tWidth: ['Переносимый разброс', 'K', 1, 500, 25],
  upkeep: ['Цена жизни', 'энергии на особь за T', 0.01, 100, 0.5],
  copyE: ['Цена копии, энергия', '', 0.01, 1000, 1],
  copyM: ['Цена копии, сырьё', '', 0.01, 1000, 1],
  rate: ['Темп размножения', '1/T', 0.01, 100, 2],
  eff: ['Умение добывать', '', 0.01, 100, 1],
  mut: ['Изменчивость', 'доля копий', 0, 1, 0.01],
  spores: ['Покой', 'доля', 0, 1, 0.3],
  complexity: ['Сложность', '', 0, 20, 0],
};
const clip = (x, k) => Math.min(TRAITS[k][3], Math.max(TRAITS[k][2], x));
export const baseTraits = (more = {}) => ({
  guild: 'producer',
  medium: 'sea',
  ...Object.fromEntries(Object.entries(TRAITS).map(([k, t]) => [k, t[4]])),
  ...more,
});

const K = COEFFICIENTS.life;
const MIXING = K.mixing; // 1/T
/** Сколько ошибок копирования на одну ступень сложности ещё терпимо. */
export const COPY_ERROR = K.copyError;
/** Фактор не ниже этого считается подходящим: выдержка до зарождения идёт, только пока подходят все четыре. */
export const SUITABLE = K.suitable;
/** Время привыкания к свету и время, за которое забывается пережитая вспышка, в T. */
const CALM_TIME = K.calmTime,
  BURN_TIME = K.burnTime;
const SUN = K.sun; // поток, при котором ячейка получает единицу энергии на единицу ёмкости за единицу времени
const sum = a => {
  let s = 0;
  for (const x of a) s += x;
  return s;
};
/** Доля жидкой воды: от 263 до 283 K тает, от 363 до 393 K выкипает. */
export const liquid = T => Math.max(0, Math.min(1, (T - 263) / 20, (393 - T) / 30));
export function fitness(line, T, medium) {
  const s = Math.exp(-(((T - line.tOpt) / line.tWidth) ** 2));
  return (s < 1e-3 ? 0 : s) * (line.medium === medium ? 1 : 0.2);
}

const freshAcc = () => ({ light: 0, peak: 0, time: 0, min: 1e9, max: 0, heat: 0 });
/** Среда планеты. water — доля поверхности под водой, material — свободное сырьё. */
export function makeHabitat(body, { water = 0.7, material = 800 } = {}) {
  const area = CELLS.map(([, m]) => (m === 'sea' ? water : 1 - water) / 2);
  return {
    body,
    water,
    air: 0,
    made: 0,
    births: 0,
    deaths: 0,
    gone: 0,
    age: 0,
    split: 0,
    cells: area.map(a => ({
      area: a,
      energy: 0,
      material: material * a,
      waste: 0,
      ready: 0,
      charge: 0,
      acc: freshAcc(),
    })),
    lines: [],
    past: [],
  };
}
export const aliveIn = line => sum(line.n) + sum(line.rest);
export const population = h => h.lines.reduce((s, l) => s + aliveIn(l), 0);
/** Всё вещество планеты: сырьё, отходы и тела. */
export const matterOf = h =>
  sum(h.cells.map(c => c.material + c.waste)) + h.lines.reduce((s, l) => s + aliveIn(l) * l.copyM, 0);

/** Копить условия между экологическими шагами: короткая вспышка остаётся в peak, даже если в среднем незаметна. */
export function sense(h, planet, dt, light) {
  const c = planet.climate,
    f = light ?? { north: c.flux, south: c.flux };
  return {
    ...h,
    cells: h.cells.map((q, i) => {
      const side = CELLS[i][0],
        T = c[side],
        F = f[side] * c.transmission,
        a = q.acc;
      return {
        ...q,
        calm: q.calm ?? (c.flux > 0 ? c.flux * c.transmission : SUN),
        acc: {
          light: a.light + F * dt,
          peak: Math.max(a.peak, F),
          time: a.time + dt,
          min: Math.min(a.min, T),
          max: Math.max(a.max, T),
          heat: a.heat + T * dt,
        },
      };
    }),
  };
}

/** Раздать запас по взвешенным заявкам: никто не получает больше, чем просил, остаток делится снова. */
export function share(pool, asks, weights) {
  const out = asks.map(() => 0);
  let left = Math.max(0, pool),
    open = asks.map((a, i) => i).filter(i => asks[i] > 0 && weights[i] > 0);
  while (open.length && left > 1e-12 * pool) {
    const W = open.reduce((s, i) => s + asks[i] * weights[i], 0),
      full = open.filter(i => (left * asks[i] * weights[i]) / W >= asks[i] - out[i] - 1e-15 * asks[i]);
    if (!full.length) {
      for (const i of open) out[i] += (left * asks[i] * weights[i]) / W;
      break;
    }
    for (const i of full) {
      left -= asks[i] - out[i];
      out[i] = asks[i];
    }
    open = open.filter(i => !full.includes(i));
  }
  return out;
}

/**
 * Экологический шаг одной планеты.
 * @param ctx {{seed, step: номер шага, p: параметры, newLine: () => id, planet, t}}
 * @returns {{habitat, events, minds: [{line, cell}]}}
 */
export function liveStep(h0, ctx) {
  const { p, planet } = ctx,
    events = [],
    minds = [],
    sure = p.originMode === 'threshold';
  const dice = (who, kind, k = 0) =>
    uniform2({ seed: ctx.seed, system: 'life', lineage: `${planet.line}:${who}`, kind, tick: ctx.step, sample: k });
  const round = (x, who, kind) => Math.floor(x + (sure ? 0.5 : dice(who, kind)[0]));
  let births = 0,
    deaths = 0,
    burnt0 = 0;
  const alive0 = Math.max(1, population(h0));
  // порядок строк в списке — случайность записи; считаем всегда по ID
  const lines = [...h0.lines]
      .sort((a, b) => cmpId(a.id, b.id))
      .map(l => ({ ...l, n: [...l.n], rest: [...l.rest], balance: 0 })),
    cells = [],
    losses = new Map(lines.map(l => [l.id, {}])),
    born = [];
  const blame = (l, why, x) => {
    const q = losses.get(l.id);
    if (q && x > 0) q[why] = (q[why] ?? 0) + x;
  };
  let dt = 0;

  h0.cells.forEach((c0, i) => {
    const a = c0.acc,
      [, medium] = CELLS[i];
    dt = a.time;
    const T = a.time > 0 ? a.heat / a.time : 0,
      room0 = c0.area * p.lifeCapacity,
      mean = a.time > 0 ? a.light / a.time : 0;
    const income = (a.light / SUN) * room0,
      flash = a.peak > 0 ? Math.max(0, a.peak / Math.max(c0.calm ?? SUN, SUN / 5) / p.flashLimit - 1) : 0,
      burn = c0.burn ?? 0;
    // вред — от вспышки целиком, как бы её ни разрезали экологические шаги: второй раз за ту же яркость не платят
    const damage = flash > burn ? -Math.expm1(burn - flash) : 0;
    const c = {
        ...c0,
        acc: freshAcc(),
        energy: c0.energy + income,
        calm: (c0.calm ?? SUN) * Math.pow(Math.max(mean, 1e-6 * SUN) / (c0.calm ?? SUN), -Math.expm1(-dt / CALM_TIME)),
        burn: Math.max(flash, burn * Math.exp(-dt / BURN_TIME)),
      },
      here = lines.filter(l => l.n[i] + l.rest[i] > 0),
      n0 = here.map(l => l.n[i]);
    const fit = here.map(l => fitness(l, T, medium)),
      hard = here.map(l => a.min < l.tOpt - 3 * l.tWidth || a.max > l.tOpt + 3 * l.tWidth);

    // поддержание оплачивается первым: светоядные — светом, разлагатели — отходами, хищники — добычей, паразиты — хозяевами
    const cost = here.map((l, k) => n0[k] * l.upkeep * (1 + 0.1 * l.complexity) * (2 - fit[k]) * dt),
      eff = here.map(l => l.eff),
      paid = here.map(() => 0),
      spare = here.map(() => 0),
      is = g => here.map(l => l.guild === g);
    const wish = here.map((l, k) => n0[k] * Math.expm1(l.rate * fit[k] * (1 - 0.04 * l.complexity) * dt));
    const P = is('producer'),
      D = is('decomposer'),
      C = is('consumer'),
      S = is('parasite'),
      only = (mask, v) => v.map((x, k) => (mask[k] ? x : 0));
    const own = here.map(() => 0); // сырьё, которое разлагатель добыл сам: на своё тело он тратит его первым
    let used = 0,
      spoiled = 0,
      freed = 0;
    {
      const got = share(c.energy, only(P, cost), eff);
      got.forEach((x, k) => {
        paid[k] += x;
        used += x;
      });
      const more = share(
        c.energy - used,
        only(
          P,
          wish.map((w, k) => w * here[k].copyE)
        ),
        eff
      );
      more.forEach((x, k) => {
        spare[k] += x;
        used += x;
      });
    }
    {
      const need = only(
          D,
          cost.map((x, k) => x + wish[k] * here[k].copyE)
        ),
        got = share(c.waste, need, eff);
      got.forEach((x, k) => {
        const up = Math.min(x, cost[k]);
        paid[k] += up;
        spare[k] += x - up;
        own[k] = x;
        freed += x;
      });
    }
    const eaten = here.map(() => 0);
    if (C.some(Boolean)) {
      const prey = here.map((l, k) => (C[k] || S[k] ? 0 : n0[k])),
        all = sum(prey),
        need = only(
          C,
          cost.map((x, k) => (x + wish[k] * here[k].copyE) / 0.5)
        );
      if (all > 0) {
        const value = here.reduce((s, l, k) => s + prey[k] * l.copyE, 0) / all,
          got = share(all * value * -Math.expm1(-1.5 * dt), need, eff),
          take = sum(got) / value;
        got.forEach((x, k) => {
          const e = x * 0.5,
            up = Math.min(e, cost[k]);
          paid[k] += up;
          spare[k] += e - up;
        });
        prey.forEach((x, k) => {
          eaten[k] = (take * x) / all;
        });
      }
    }
    if (S.some(Boolean)) {
      // хозяева теряют часть того, что получили на размножение
      const purse = sum(spare.map((x, k) => (S[k] ? 0 : x))),
        need = only(
          S,
          cost.map((x, k) => x + wish[k] * here[k].copyE)
        ),
        got = share(purse * 0.6, need, eff),
        part = purse > 0 ? sum(got) / purse : 0;
      spare.forEach((x, k) => {
        if (!S[k]) spare[k] = x * (1 - part);
      });
      got.forEach((x, k) => {
        const up = Math.min(x, cost[k]);
        paid[k] += up;
        spare[k] += x - up;
      });
    }

    here.forEach((l, k) => {
      l.balance += paid[k] + spare[k] - cost[k];
    }); // доход линии за шаг сверх содержания

    // смертность складывается из названных причин; часть гибнущих уходит в покой, если умеет
    const toxic = room0 > 0 ? c.waste / (room0 * p.wasteLimit) : 0;
    here.forEach((l, k) => {
      const hunger = cost[k] > 0 ? 1 - paid[k] / cost[k] : 0;
      const why = {
          age: 0.15,
          cold: T < l.tOpt ? 3 * (1 - fit[k]) ** 2 : 0,
          heat: T >= l.tOpt ? 3 * (1 - fit[k]) ** 2 : 0,
          hunger: 4 * hunger,
          toxin: toxic > 1 ? 2 * (toxic - 1) : 0,
          extremes: hard[k] ? 2 : 0,
        },
        m = sum(Object.values(why));
      const prey = Math.min(n0[k], round(eaten[k], `${l.id}:${i}`, 'eaten')),
        struck = round((n0[k] - prey) * damage, `${l.id}:${i}`, 'flash'),
        left = n0[k] - prey - struck,
        gone = Math.min(left, round(left * -Math.expm1(-m * dt), `${l.id}:${i}`, 'death'));
      const stress = fit[k] < 0.3 || hunger > 0.5,
        sleep = stress ? Math.min(gone, round(gone * l.spores, `${l.id}:${i}`, 'sleep')) : 0,
        dead = gone - sleep;
      for (const [w, x] of Object.entries(why)) blame(l, w, (dead * x) / m);
      blame(l, 'eaten', prey);
      blame(l, 'flash', struck);
      burnt0 += struck;
      const wakes = !stress ? Math.min(l.rest[i], round(l.rest[i] * -Math.expm1(-2 * dt), `${l.id}:${i}`, 'wake')) : 0,
        lost = Math.min(
          l.rest[i] - wakes,
          round((l.rest[i] - wakes) * -Math.expm1(-0.02 * dt * (1 + 20 * damage)), `${l.id}:${i}`, 'decay')
        );
      l.n[i] += wakes - prey - struck - gone;
      l.rest[i] += sleep - wakes - lost;
      spoiled += (prey + struck + dead + lost) * l.copyM;
      deaths += prey + struck + dead + lost;
    });

    // рождения: не больше, чем позволяют место, энергия и сырьё в цене копии
    const want = here.map((l, k) => Math.min(wish[k], spare[k] / l.copyE)),
      place = Math.max(0, room0 - sum(here.map(l => l.n[i]))),
      seats = share(place, want, eff),
      stock = c.material + freed,
      mine = seats.map((x, k) => Math.min(own[k], x * here[k].copyM)),
      pool = share(
        c.material,
        seats.map((x, k) => x * here[k].copyM - mine[k]),
        eff
      ),
      bricks = pool.map((x, k) => x + mine[k]);
    let built = 0,
      free = Math.floor(place);
    here.forEach((l, k) => {
      let b = Math.min(free, round(bricks[k] / l.copyM, `${l.id}:${i}`, 'birth'));
      while (b > 0 && built + b * l.copyM > stock) b--;
      if (!(b > 0)) return;
      built += b * l.copyM;
      free -= b;
      const odd = Math.min(b, round(b * l.mut * p.mutation, `${l.id}:${i}`, 'mutate'));
      l.n[i] += b;
      l.births += b;
      births += b;
      l.gen += b / Math.max(1, n0[k]);
      if (odd > 0) born.push({ from: l, cell: i, n: odd });
    });
    // обмен веществ: оплаченная энергия превращает сырьё в отходы, разлагатели — обратно
    const burnt = Math.min(Math.max(0, stock - built), p.wasteRate * sum(paid.map((x, k) => (D[k] ? 0 : x))));
    const weather = (c.waste - freed) * -Math.expm1(-p.recycle * dt); // медленное разложение без участия жизни
    c.material = Math.max(0, c.material + freed + weather - built - burnt);
    c.waste = Math.max(0, c.waste + spoiled + burnt - freed - weather); // ноль, а не −10⁻¹⁷ от округления
    c.energy = Math.max(0, c.energy - used);
    c.energy *= Math.exp(-2 * dt); // неиспользованный свет рассеивается

    // зарождение: только в пустой ячейке, при всех ненулевых факторах и не раньше заданной выдержки
    const empty = !lines.some(l => l.n[i] + l.rest[i] > 0),
      first = baseTraits({ tOpt: clip(T, 'tOpt') }),
      START = 10;
    const f = {
      energy: room0 > 0 ? Math.min(1, income / dt / (0.5 * room0)) : 0,
      material: Math.min(1, c.material / (4 * START * first.copyM)),
      stability: Math.exp(-(((a.max - a.min) / 40) ** 2)) * (1 - damage),
      medium: medium === 'sea' && c.area > 0 ? liquid(T) : 0,
    };
    const scripted = p.life === 'script',
      rate = scripted ? 0 : p.lambda0 * f.energy * f.material * f.stability * f.medium,
      fits = Object.values(f).every(x => x > SUITABLE);
    c.ready = fits && empty ? c.ready + dt : 0;
    c.charge = fits && empty ? c.charge + rate * dt : 0;
    const time = c.ready >= p.originTime - 1e-9,
      now = scripted
        ? h0.age + dt >= p.originTime && i === 0 && !h0.lines.length && !h0.past.length
        : time && (sure ? c.charge >= 1 : rate > 0 && dice(`cell${i}`, 'origin')[0] < hazard(rate, dt));
    if (
      empty &&
      now &&
      c.material >= START * first.copyM &&
      (c.energy >= START * first.copyE || scripted) &&
      lines.length < LIFE_LIMITS.lines
    ) {
      c.material -= START * first.copyM;
      c.energy = Math.max(0, c.energy - START * first.copyE);
      const l = {
        id: ctx.newLine(),
        parent: null,
        root: null,
        origin: scripted ? 'script' : 'genesis',
        born: ctx.t,
        gen: 0,
        births: 0,
        balance: 0,
        ...first,
        n: [0, 0, 0, 0],
        rest: [0, 0, 0, 0],
      };
      l.root = l.id;
      l.n[i] = START;
      lines.push(l);
      losses.set(l.id, {});
      events.push({
        kind: 'life.origin',
        participants: [planet.id],
        ruleId: 'life.origin',
        facts: {
          line: l.id,
          cell: i,
          temperature: T,
          rate,
          waited: c.ready,
          energy: f.energy,
          material: f.material,
          stability: f.stability,
          medium: f.medium,
          scripted,
        },
      });
      c.ready = 0;
      c.charge = 0;
    }
    cells.push(c);
  });

  // реки и ветер выравнивают запасы между ячейками: без этого сырьё копилось бы там, где никто не живёт
  for (const k of ['material', 'waste']) {
    const all = sum(cells.map(c => c[k])),
      mix = -Math.expm1(-MIXING * dt);
    for (const c of cells) c[k] = Math.max(0, c[k] + (all * c.area - c[k]) * mix);
  }
  // расселение внутри планеты
  for (const l of lines)
    for (let i = 0; i < 4; i++)
      for (const j of [i ^ 1, i ^ 2]) {
        if (!(l.n[i] > 1) || !(cells[j].area > 0)) continue;
        const go = Math.min(l.n[i] - 1, round(l.n[i] * 0.02 * dt, `${l.id}:${i}${j}`, 'spread'));
        if (!(go > 0)) continue;
        const room = Math.floor(cells[j].area * p.lifeCapacity - sum(lines.map(x => x.n[j]))),
          k = Math.max(0, Math.min(go, room));
        l.n[i] -= k;
        l.n[j] += k;
      }
  // мутации: потомок наследует признаки и платит за новые
  // разделение функций: роли делят одну ячейку и кормят друг друга; порознь они друг о друге не знают
  const tied = [0, 1, 2, 3].some(i => new Set(lines.filter(l => l.n[i] > 20).map(l => l.guild)).size >= 2),
    split = tied ? h0.split + dt : 0;
  for (const { from, cell, n } of born) {
    const at = k => dice(`${from.id}:${cell}`, 'trait', k);
    if (lines.length >= LIFE_LIMITS.lines || from.n[cell] < n) continue;
    const t = Object.fromEntries(Object.keys(TRAITS).map(k => [k, from[k]])),
      [u, v] = at(0),
      [w] = at(1);
    t.tOpt = clip(t.tOpt + (u - 0.5) * t.tWidth, 'tOpt');
    t.eff = clip(t.eff * Math.exp((v - 0.5) * 0.5), 'eff');
    t.upkeep = clip(t.upkeep * Math.exp((v - 0.5) * 0.3), 'upkeep');
    t.tWidth = clip(t.tWidth * Math.exp((w - 0.5) * 0.3), 'tWidth');
    const turn = at(2)[0],
      guild = turn < 0.5 ? Object.keys(GUILDS)[Math.floor(at(2)[1] * 4)] : from.guild,
      medium = at(3)[0] < 0.3 ? CELLS[cell][1] : from.medium;
    // усложнение открывается, только когда функции уже разделены между ролями и держатся
    // и передача сведений: чем сложнее устройство, тем точнее его надо копировать, иначе оно не удержится
    if (split > p.divisionTime && from.mut * p.mutation * (from.complexity + 1) <= COPY_ERROR && at(3)[1] < 0.3)
      t.complexity = clip(t.complexity + 1, 'complexity');
    const l = {
      id: ctx.newLine(),
      parent: from.id,
      root: from.root,
      origin: 'mutation',
      born: ctx.t,
      gen: from.gen,
      births: 0,
      balance: 0,
      ...t,
      guild,
      medium,
      n: [0, 0, 0, 0],
      rest: [0, 0, 0, 0],
    };
    from.n[cell] -= n;
    l.n[cell] = n;
    lines.push(l);
    losses.set(l.id, {});
    events.push({
      kind: 'life.line',
      participants: [planet.id],
      ruleId: 'life.line',
      facts: {
        line: l.id,
        parent: from.id,
        cell,
        count: n,
        guild,
        was: from.guild,
        optimum: t.tOpt,
        complexity: t.complexity,
      },
    });
  }
  // исчезновения
  const past = [...h0.past],
    alive = [];
  for (const l of lines) {
    if (aliveIn(l) > 0) {
      alive.push(l);
      continue;
    }
    const why = Object.entries(losses.get(l.id)).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1))[0]?.[0] ?? 'age';
    past.push({ id: l.id, parent: l.parent, origin: l.origin, born: l.born, gone: ctx.t, why, guild: l.guild });
    events.push({
      kind: 'life.vanished',
      participants: [planet.id],
      ruleId: 'life.line',
      facts: { line: l.id, why, lived: ctx.t - l.born, births: l.births, generations: l.gen },
    });
  }
  if (h0.lines.length && !alive.length)
    events.push({
      kind: 'life.extinct',
      participants: [planet.id],
      ruleId: 'life.line',
      because: [planet.climate?.source],
      facts: {
        why: past[past.length - 1].why,
        temperature: cells[0] ? h0.cells[0].acc.heat / Math.max(1e-12, h0.cells[0].acc.time) : 0,
      },
    });
  // разум: порог сложности лишь открывает возможность
  if (p.life === 'script') {
    const top = [...alive].sort((a, b) => aliveIn(b) - aliveIn(a))[0];
    if (top && h0.age < 3 * p.originTime && h0.age + dt >= 3 * p.originTime)
      minds.push({ line: top.id, scripted: true });
  } else
    for (const l of alive) {
      if (l.complexity < p.mindLevel || sum(l.n) < 50) continue;
      if (sure ? false : dice(l.id, 'mind')[0] < hazard(p.mindRate, dt)) minds.push({ line: l.id, scripted: false });
    }
  const air = (p.airFeedback * sum(cells.map(c => c.waste))) / p.lifeCapacity + 0;
  // вспышка, унёсшая заметную часть жизни, — отдельное событие, даже если никто не вымер до конца
  if (burnt0 > 0 && burnt0 >= 0.1 * alive0)
    events.unshift({
      kind: 'life.struck',
      participants: [planet.id],
      ruleId: 'life.line',
      facts: { dead: burnt0, share: burnt0 / alive0, by: 'flash' },
    });
  return {
    habitat: {
      ...h0,
      births: h0.births + births,
      deaths: h0.deaths + deaths,
      gone: h0.gone + lines.length - alive.length,
      cells,
      lines: alive,
      past: past.slice(-200),
      age: h0.age + dt,
      split,
      air,
    },
    events,
    minds,
  };
}

/** Мгновенная гибель доли особей: тела становятся отходами своих ячеек. */
export function cull(h, share) {
  let dead = 0;
  const spoil = [0, 0, 0, 0],
    cut = l => a =>
      a.map((n, i) => {
        const k = Math.min(n, Math.ceil(n * share - 1e-9));
        dead += k;
        spoil[i] += k * l.copyM;
        return n - k;
      });
  const lines = h.lines.map(l => ({ ...l, n: cut(l)(l.n), rest: cut(l)(l.rest) }));
  return { dead, habitat: { ...h, lines, cells: h.cells.map((c, i) => ({ ...c, waste: c.waste + spoil[i] })) } };
}
/** Занести особей извне: это перенос, а не зарождение. traits — признаки, n — сколько. Сырьё приезжает вместе с телами. */
export function settleLine(h, { traits, n, cell, origin, id, parent = null, root = null, t }) {
  const l = {
    id,
    parent,
    root: root ?? id,
    origin,
    born: t,
    gen: 0,
    births: 0,
    balance: 0,
    ...baseTraits(traits),
    n: [0, 0, 0, 0],
    rest: [0, 0, 0, 0],
  };
  l.n[cell] = n;
  return { ...h, lines: [...h.lines, l] };
}
export function checkTraits(t) {
  if (!t || typeof t !== 'object' || Array.isArray(t)) return 'Признаки — набор полей.';
  for (const [k, v] of Object.entries(t)) {
    if (k === 'guild') {
      if (!Object.hasOwn(GUILDS, String(v))) return `Неизвестная роль «${v}».`;
    } else if (k === 'medium') {
      if (!['sea', 'land'].includes(v)) return 'Среда — sea или land.';
    } else if (!Object.hasOwn(TRAITS, k)) return `Нет признака «${k}».`;
    else if (!(Number.isFinite(v) && v >= TRAITS[k][2] && v <= TRAITS[k][3]))
      return `«${TRAITS[k][0]}»: от ${TRAITS[k][2]} до ${TRAITS[k][3]}.`;
  }
  return null;
}
export const validHabitat = h => {
  const nn = x => Number.isFinite(x) && x >= 0 && x <= 1e15,
    four = (a, ok) => Array.isArray(a) && a.length === 4 && a.every(ok),
    int = x => Number.isSafeInteger(x) && x >= 0,
    id = x => typeof x === 'string' && /^l\d{4,}$/.test(x);
  return (
    h &&
    typeof h === 'object' &&
    typeof h.body === 'string' &&
    nn(h.water) &&
    h.water <= 1 &&
    ['age', 'split'].every(k => nn(h[k])) &&
    ['births', 'deaths', 'gone'].every(k => int(h[k])) &&
    Number.isFinite(h.air) &&
    Math.abs(h.air) <= 1e6 &&
    h.cells?.every?.(c => c?.area <= 1) &&
    Number.isFinite(h.made) &&
    Math.abs(h.made) <= 0.5 &&
    four(
      h.cells,
      c =>
        c &&
        ['area', 'energy', 'material', 'waste', 'ready', 'charge'].every(k => nn(c[k])) &&
        ['calm', 'burn'].every(k => c[k] === undefined || nn(c[k])) &&
        c.acc &&
        ['light', 'peak', 'time', 'min', 'max', 'heat'].every(k => nn(c.acc[k]))
    ) &&
    Array.isArray(h.lines) &&
    h.lines.length <= LIFE_LIMITS.lines &&
    h.lines.every(
      l =>
        l &&
        id(l.id) &&
        (l.parent === null || id(l.parent)) &&
        id(l.root) &&
        ['genesis', 'mutation', 'migration', 'implant', 'script'].includes(l.origin) &&
        ['born', 'gen', 'births'].every(k => nn(l[k])) &&
        Number.isFinite(l.balance) &&
        four(l.n, int) &&
        four(l.rest, int) &&
        checkTraits(Object.fromEntries([...Object.keys(TRAITS), 'guild', 'medium'].map(k => [k, l[k]]))) === null
    ) &&
    new Set(h.lines.map(l => l.id)).size === h.lines.length &&
    Array.isArray(h.past) &&
    h.past.length <= 200 &&
    h.past.every(
      x =>
        x &&
        id(x.id) &&
        nn(x.born) &&
        nn(x.gone) &&
        typeof x.why === 'string' &&
        (x.parent === null || id(x.parent)) &&
        typeof x.origin === 'string' &&
        Object.hasOwn(GUILDS, String(x.guild))
    )
  );
};
